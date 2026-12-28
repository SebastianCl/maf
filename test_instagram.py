import json
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from threading import Event
from types import SimpleNamespace
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

import app as maf
import cache_verificaciones
import fuentes
import instagram
import nube
import verificador
from test_nube import base_d1  # Fixture compartido con las pruebas de migraciones del Worker.


RUTA = "/api/verificar"
REEL = "https://www.instagram.com/reel/abc_D/"
TEXTO = "Se suspenden las clases en Santiago el 15 de marzo."
ARCHIVO = {"imagen": ("a.png", b"\x89PNG\r\n\x1a\n", "image/png")}


def mensaje(**campos):
    return {"type": "message", "content": [{"type": "output_text", "text": json.dumps(campos)}]}


def lectura(url=REEL, extracto=TEXTO, afirmacion=TEXTO, fragmento=TEXTO):
    return {"output": [
        {"type": "fetch_url_results", "contents": [{"url": url, "snippet": extracto}]},
        mensaje(afirmacion=afirmacion, fragmento=fragmento),
    ]}


def evidencia(postura="respalda"):
    dominios = ["chequeado.com", "medio-local.cl", "instagram.com", "inventada.cl"]
    return {"output": [
        {"type": "search_results", "results": [{"url": f"https://{dominio}/nota"} for dominio in dominios[:3]]},
        mensaje(afirmacion="El proveedor reformuló la afirmación.", resumen="Fuentes consultadas.", fuentes=[
            {"url": f"https://{dominio}/nota", "postura": postura, "cita": "Cita"} for dominio in dominios
        ]),
    ]}


@pytest.fixture(params=["sqlite", "d1"])
def entorno(request, tmp_path, monkeypatch, base_d1):
    llamadas, respuestas, cupo = [], [], Counter()

    def proveedor(datos, *, segundos=180):
        llamadas.append(datos)
        respuesta = respuestas.pop(0)
        if isinstance(respuesta, Exception):
            raise respuesta
        return respuesta

    async def proveedor_nube(clave, datos, *, segundos=180):
        assert clave == "simulada"
        return proveedor(datos, segundos=segundos)

    async def admite(limite, ip):
        cupo[ip] += 1
        return cupo[ip] <= 5

    async def aplicacion(alcance, recibir, enviar):
        await maf.app({**alcance, "env": vinculaciones}, recibir, enviar)

    if request.param == "d1":
        vinculaciones = SimpleNamespace(PERPLEXITY_API_KEY="simulada", LIMITE_VERIFICACIONES=object(), FUENTES=base_d1)
        monkeypatch.setattr(nube, "consultar", proveedor_nube)
        monkeypatch.setattr(nube, "admite", admite)
        db = base_d1.conn
        cliente = TestClient(aplicacion, headers={"CF-Connecting-IP": "192.0.2.12"})
    else:
        monkeypatch.setattr(fuentes, "DB", tmp_path / "test.db")
        monkeypatch.setattr(verificador, "consultar", proveedor)
        db = fuentes.conectar()
        cliente = TestClient(maf.app)
    with cliente:
        yield cliente, db, llamadas, respuestas, cupo
    if request.param == "sqlite":
        db.close()


def test_leer_confirmar_corregir_y_reutilizar(entorno):
    cliente, db, llamadas, respuestas, _ = entorno
    respuestas.extend([lectura(), evidencia(), evidencia("contradice")])
    preparada = cliente.post(RUTA, data={"url": "https://instagram.com/reel/abc_D?igsh=abc"}).json()
    assert preparada["estado"] == "requiere_confirmacion"
    assert preparada["procedencia"] == "enlace"
    assert preparada["afirmacion"] == TEXTO
    assert llamadas[0]["tools"] == [{"type": "fetch_url", "max_urls": 1}]
    assert llamadas[0]["max_tool_calls"] == 1
    assert db.execute("SELECT apariciones FROM fuentes WHERE dominio = 'medio-local.cl'").fetchone() is None

    confirmada = {"url": REEL, "afirmacion": TEXTO, "confirmacion": preparada["confirmacion"]}
    primera = cliente.post(RUTA, data=confirmada).json()
    assert primera["estado"] == "verificado"
    assert primera["afirmacion"] == TEXTO
    assert primera["procedencia"] == "enlace"
    assert primera["veredicto"] == "Respaldada"
    assert {f["dominio"] for f in primera["fuentes"]} == {"chequeado.com", "medio-local.cl"}
    assert cliente.post(RUTA, data=confirmada).json() == primera
    assert db.execute("SELECT apariciones FROM fuentes WHERE dominio = 'medio-local.cl'").fetchone() == (1,)

    corregida = TEXTO.replace("15", "16")
    segunda = cliente.post(RUTA, data={**confirmada, "afirmacion": corregida}).json()
    assert segunda["afirmacion"] == corregida
    assert segunda["procedencia"] == "editada"
    assert segunda["veredicto"] == "Desmentida"
    assert llamadas[2]["tools"] == [{"type": "web_search"}]
    assert json.loads(llamadas[2]["input"][0]["content"]) == {"afirmacion": corregida}
    assert len(llamadas) == 3


@pytest.mark.parametrize("bloqueo", [
    lectura(extracto=f"Inicia sesión en Instagram. {TEXTO}"),
    lectura(url="https://www.instagram.com/p/otro/"),
    lectura(extracto="Anuncio importante"),
    verificador.ErrorVerificacion("El proveedor no respondió"),
])
def test_lectura_incompleta_solicita_transcripcion(entorno, bloqueo):
    cliente, _, llamadas, respuestas, _ = entorno
    respuestas.extend([bloqueo, {"output": [mensaje(afirmacion=TEXTO, fragmento=TEXTO)]}, evidencia()])
    assert cliente.post(RUTA, data={"url": REEL}).json()["estado"] == "requiere_material"
    preparada = cliente.post(RUTA, data={"url": REEL, "texto": TEXTO}).json()
    assert preparada["estado"] == "requiere_confirmacion"
    assert preparada["procedencia"] == "material_aportado"
    assert llamadas[1]["max_tool_calls"] == 0
    assert len(llamadas) == 2
    final = cliente.post(RUTA, data={"url": REEL, "afirmacion": TEXTO, "confirmacion": preparada["confirmacion"]})
    assert final.json()["procedencia"] == "material_aportado"


def test_captura_y_confirmacion_vencida_o_para_otro_enlace(entorno, monkeypatch):
    cliente, db, llamadas, respuestas, _ = entorno
    respuestas.append({"output": [mensaje(afirmacion=TEXTO, fragmento=TEXTO)]})
    assert cliente.post(RUTA, data={"url": REEL, "afirmacion": TEXTO}).status_code == 400
    preparada = cliente.post(RUTA, data={"url": REEL}, files=ARCHIVO).json()
    assert preparada["estado"] == "requiere_confirmacion"
    assert llamadas[0]["input"][0]["content"][1]["image_url"].startswith("data:image/png;base64,")
    guardado = db.execute("SELECT respuesta FROM cache_verificaciones WHERE clave LIKE 'preparacion:%'").fetchone()[0]
    assert TEXTO not in guardado and "data:image" not in guardado

    confirmada = {"url": REEL, "afirmacion": TEXTO, "confirmacion": preparada["confirmacion"]}
    assert cliente.post(RUTA, data={**confirmada, "url": REEL.replace("abc_D", "xyz")}).status_code == 410
    assert cliente.post(RUTA, data={**confirmada, "confirmacion": uuid4().hex}).status_code == 410
    ahora = cache_verificaciones.time.time()
    monkeypatch.setattr(cache_verificaciones.time, "time", lambda: ahora + cache_verificaciones.VIGENCIA_PREPARACION + 1)
    assert cliente.post(RUTA, data=confirmada).status_code == 410
    assert len(llamadas) == 1


def test_worker_rechaza_sexta_solicitud_sin_consumir_proveedor(entorno):
    cliente, _, llamadas, respuestas, cupo = entorno
    respuestas.extend([lectura()] * 6)
    for _ in range(5):
        assert cliente.post(RUTA, data={"url": REEL}).json()["estado"] == "requiere_confirmacion"
    respuesta = cliente.post(RUTA, data={"url": REEL})
    assert respuesta.status_code == (429 if cupo else 200)
    assert len(llamadas) == (5 if cupo else 6)


def test_reserva_confirmada_coordina_solicitudes_simultaneas(entorno, monkeypatch):
    cliente, db, llamadas, respuestas, _ = entorno
    respuestas.append(lectura())
    preparada = cliente.post(RUTA, data={"url": REEL}).json()
    confirmada = {"url": REEL, "afirmacion": TEXTO, "confirmacion": preparada["confirmacion"]}
    entro, continuar = Event(), Event()

    def consultar(datos, *, segundos=180):
        llamadas.append(datos)
        entro.set()
        assert continuar.wait(5)
        return evidencia()

    async def consultar_nube(clave, datos, *, segundos=180):
        return await maf.run_in_threadpool(consultar, datos, segundos=segundos)

    monkeypatch.setattr(verificador, "consultar", consultar)
    monkeypatch.setattr(nube, "consultar", consultar_nube)
    with ThreadPoolExecutor(max_workers=2) as solicitudes:
        primera = solicitudes.submit(cliente.post, RUTA, data=confirmada)
        try:
            assert entro.wait(5)
            segunda = solicitudes.submit(cliente.post, RUTA, data=confirmada)
        finally:
            continuar.set()
        r1, r2 = primera.result(7), segunda.result(7)
    assert r1.status_code == r2.status_code == 200
    assert r1.json() == r2.json()
    assert len(llamadas) == 2
    assert db.execute("SELECT apariciones FROM fuentes WHERE dominio = 'medio-local.cl'").fetchone() == (1,)


@pytest.mark.parametrize("url", [
    "https://instagram.com.ajeno.cl/reel/abc_D/", "https://instagram.com@ajeno.cl/p/abc_D/",
    "https://cuenta@instagram.com/p/abc_D/", "https://instagram.com:8888/p/abc_D/",
    "https://instagram.com/perfil/", "https://instagram.com/share/reel/abc_D/",
])
def test_canonizar_solo_enlace_directo(url):
    assert instagram.canonizar(url) is None


def test_canonizar_conserva_identificador_y_quita_seguimiento():
    assert instagram.canonizar("http://m.instagram.com/reel/abc_D?igsh=123#parte") == REEL
