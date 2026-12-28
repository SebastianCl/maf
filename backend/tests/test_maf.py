import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from threading import Event

import pytest
from fastapi.testclient import TestClient

from maf import app as maf
from maf import cache_verificaciones, fuentes, verificador


@pytest.fixture
def conn(tmp_path, monkeypatch):
    monkeypatch.setattr(fuentes, "DB", tmp_path / "test.db")
    c = fuentes.conectar()
    yield c
    c.close()


def fila(conn, dom):
    return conn.execute("SELECT puntaje, apariciones, aciertos FROM fuentes WHERE dominio = ?", (dom,)).fetchone()


def test_identidad_maf():
    assert maf.app.title == "MAF"
    assert fuentes.DB.name == "maf.db"


def test_clasica_sirve_el_html_de_frontend():
    ruta = Path(__file__).resolve().parents[2] / "frontend" / "servido" / "index.html"
    respuesta = TestClient(maf.app).get("/clasica/")
    assert respuesta.status_code == 200
    assert respuesta.headers["content-type"].startswith("text/html")
    assert respuesta.content == ruta.read_bytes()


def test_dominio_normaliza():
    assert fuentes.dominio("https://www.Chequeado.com/nota?x=1") == "chequeado.com"
    assert fuentes.dominio("no es url") == ""


def test_dominio_conserva_www_si_es_el_registrante():
    assert fuentes.dominio("https://www.ck/nota") == "www.ck"
    assert fuentes.dominio("https://www.github.io/nota") == "www.github.io"
    assert fuentes.dominio("https://www.medio.co.uk/nota") == "medio.co.uk"


def test_respaldada_aprende_con_suavizado(conn):
    fs = [
        {"url": "https://chequeado.com/a", "postura": "respalda"},
        {"url": "https://medio-nuevo.cl/b", "postura": "respalda"},
    ]
    assert fuentes.evaluar(conn, fs) == ("Respaldada", 1.0)
    assert fs[1]["puntaje"] == 0.5  # se muestra el puntaje usado para decidir
    puntaje, apariciones, aciertos = fila(conn, "medio-nuevo.cl")
    assert (apariciones, aciertos) == (1, 1)
    assert puntaje == pytest.approx((1 + 5 * 0.5) / 6)


def test_fuente_que_contradice_el_consenso_baja(conn):
    fs = [
        {"url": "https://chequeado.com/a", "postura": "contradice"},
        {"url": "https://colombiacheck.com/b", "postura": "contradice"},
        {"url": "https://dudoso.net/c", "postura": "respalda"},
    ]
    veredicto, s = fuentes.evaluar(conn, fs)
    assert veredicto == "Desmentida" and s < -0.5
    puntaje, apariciones, aciertos = fila(conn, "dudoso.net")
    assert (apariciones, aciertos) == (1, 0)
    assert puntaje == pytest.approx(5 * 0.5 / 6)


def test_en_disputa_no_aprende(conn):
    fs = [
        {"url": "https://chequeado.com/a", "postura": "respalda"},
        {"url": "https://otro.com/b", "postura": "contradice"},
    ]
    assert fuentes.evaluar(conn, fs)[0] == "En disputa"
    assert fila(conn, "otro.com") is None
    assert fila(conn, "chequeado.com")[1] == 0


def test_sin_fuente_confiable_no_aprende(conn):
    fs = [{"url": f"https://desconocido{i}.com", "postura": "respalda"} for i in range(2)]
    assert fuentes.evaluar(conn, fs)[0] == "Respaldada"
    assert fila(conn, "desconocido0.com") is None


def test_sin_evidencia_y_un_voto_por_dominio(conn):
    assert fuentes.evaluar(conn, [{"url": "https://chequeado.com/a", "postura": "neutral"}])[0] == "Sin evidencia suficiente"
    # tres notas del mismo dominio desconocido pesan como una sola (0.5 < 1)
    fs = [{"url": f"https://spam.com/{i}", "postura": "respalda"} for i in range(3)]
    assert fuentes.evaluar(conn, fs)[0] == "Sin evidencia suficiente"


def test_subdominio_hereda_del_padre_y_activa_aprendizaje(conn):
    assert fuentes.puntaje(conn, "tramitacion.senado.cl") == 0.8
    assert fuentes.puntaje(conn, "senado.cl.falso.com") == 0.5  # el sufijo manda, no el prefijo
    assert fuentes.puntaje(conn, "cl") == 0.5
    fs = [
        {"url": "https://www.mintrab.gob.cl/nota", "postura": "respalda"},
        {"url": "https://cooperativa.cl/b", "postura": "respalda"},
    ]
    assert fuentes.evaluar(conn, fs)[0] == "Respaldada"
    assert fila(conn, "cooperativa.cl")[1:] == (1, 1)
    # el subdominio nace con el prior heredado (0.8), no con 0.5
    assert fila(conn, "mintrab.gob.cl")[0] == pytest.approx((1 + 5 * 0.8) / 6)
    assert fila(conn, "gob.cl")[1] == 0  # el padre no cambia


@pytest.mark.parametrize("sufijo", ["co.uk", "com.ar", "k12.ma.us", "github.io", "sitio.ck"])
def test_herencia_se_detiene_en_el_registrante(conn, sufijo):
    medio = f"medio.{sufijo}"
    conn.executemany(
        "INSERT INTO fuentes (dominio, prior, puntaje) VALUES (?, ?, ?)",
        [(sufijo, 0.95, 0.95), (medio, 0.7, 0.7)],
    )

    assert fuentes.puntaje(conn, sufijo) == 0.95
    assert fuentes.puntaje(conn, f"prensa.{medio}") == 0.7
    assert fuentes.puntaje(conn, f"prensa.otro.{sufijo}") == fuentes.PRIOR_DESCONOCIDO


def test_herencia_en_espacios_oficiales_de_la_semilla(conn):
    for sufijo in ("gob.cl", "gob.mx", "gob.ar", "gov.co", "gob.pe"):
        assert fuentes.puntaje(conn, f"prensa.organismo.{sufijo}") == fuentes.SEMILLA[sufijo]


def test_interpretar_descarta_inventadas_y_propias():
    texto = json.dumps({
        "afirmacion": "X ocurrió",
        "resumen": "Confirmado por agencias [web:1].",
        "fuentes": [
            {"url": "https://reuters.com/nota/", "postura": "respalda", "cita": "Sí ocurrió [1]"},
            {"url": "https://inventada.com/x", "postura": "respalda", "cita": "..."},
            {"url": "https://www.noticia.cl/otra", "postura": "respalda", "cita": "..."},
        ],
    })
    respuesta = {"output": [
        {"type": "search_results", "results": [{"url": "https://reuters.com/nota"}, {"url": "https://noticia.cl/otra"}]},
        {"type": "message", "role": "assistant", "content": [{"type": "output_text", "text": f"```json\n{texto}\n```"}]},
    ]}
    r = verificador.interpretar(respuesta, "https://noticia.cl/original")
    assert [f["url"] for f in r["fuentes"]] == ["https://reuters.com/nota/"]
    assert r["fuentes"][0]["cita"] == "Sí ocurrió"
    assert r["resumen"] == "Confirmado por agencias ."


cliente = TestClient(maf.app)


@pytest.mark.parametrize("datos, archivos, codigo", [
    ({"url": "ftp://x.com/a"}, None, 400),
    ({"url": "javascript:alert(1)"}, None, 400),
    ({}, None, 400),
    ({}, {"imagen": ("a.png", b"no soy imagen", "image/png")}, 400),
    ({}, {"imagen": ("a.png", b"\x89PNG\r\n\x1a\n" + b"0" * maf.MAX_IMAGEN, "image/png")}, 413),
])
def test_rechaza_entradas_invalidas(datos, archivos, codigo, monkeypatch):
    monkeypatch.setattr(verificador, "verificar", lambda **_: pytest.fail("no debe llamar a Perplexity"))
    assert cliente.post("/api/verificar", data=datos, files=archivos).status_code == codigo


def test_verificar_ok(conn, monkeypatch):
    llamadas = []

    def falso(*, mime, esfuerzo=verificador.ESFUERZO, **datos):
        llamadas.append((mime, esfuerzo))
        return {"afirmacion": "A", "resumen": "B", "fuentes": [{"url": "https://chequeado.com/a", "postura": "respalda", "cita": "c"}]}

    monkeypatch.setattr(verificador, "verificar", falso)
    r = cliente.post("/api/verificar", files={"imagen": ("a.webp", b"RIFF\x00\x00\x00\x00WEBPVP8 ", "application/octet-stream")})
    assert r.status_code == 200
    assert llamadas == [("image/webp", "low"), ("image/webp", "medium")]
    assert r.json()["veredicto"] == "Sin evidencia suficiente"  # una sola fuente (0.9) no alcanza peso 1


def test_error_de_perplexity_es_generico(conn, monkeypatch):
    llamadas = []

    def falla(*, esfuerzo=verificador.ESFUERZO, **datos):
        llamadas.append(esfuerzo)
        raise verificador.ErrorVerificacion("detalle interno")

    monkeypatch.setattr(verificador, "verificar", falla)
    r = cliente.post("/api/verificar", data={"url": "https://noticia.cl/a"})
    assert r.status_code == 502 and "detalle interno" not in r.text
    assert llamadas == ["low"]


@pytest.mark.parametrize("posturas, esperado", [
    (("respalda", "respalda"), "Respaldada"),
    (("contradice", "contradice"), "Desmentida"),
    (("respalda", "contradice"), "En disputa"),
])
def test_solo_low_cuando_hay_evidencia_suficiente(conn, monkeypatch, posturas, esperado):
    llamadas = []

    def consultar(url, *, esfuerzo=verificador.ESFUERZO):
        llamadas.append(esfuerzo)
        return {"afirmacion": "A", "resumen": "B", "fuentes": [
            {"url": "https://chequeado.com/a", "postura": posturas[0]},
            {"url": "https://colombiacheck.com/a", "postura": posturas[1]},
        ]}

    monkeypatch.setattr(verificador, "verificar", consultar)
    respuesta = cliente.post("/api/verificar", data={"url": "https://noticia.cl/a"})
    assert respuesta.status_code == 200
    assert respuesta.json()["veredicto"] == esperado
    assert llamadas == ["low"]


def test_medium_fallido_devuelve_y_guarda_el_resultado_de_low(conn, monkeypatch):
    llamadas = []

    def consultar(url, *, esfuerzo=verificador.ESFUERZO):
        llamadas.append(esfuerzo)
        if esfuerzo == "medium":
            raise verificador.ErrorVerificacion("Fallo del segundo intento")
        return {"afirmacion": "A", "resumen": "Resultado de low", "fuentes": []}

    monkeypatch.setattr(verificador, "verificar", consultar)
    datos = {"url": "https://noticia.cl/a"}
    primera = cliente.post("/api/verificar", data=datos)
    repetida = cliente.post("/api/verificar", data=datos)
    assert primera.status_code == repetida.status_code == 200
    assert primera.json() == repetida.json()
    assert primera.json()["veredicto"] == "Sin evidencia suficiente"
    assert primera.json()["resumen"] == "Resultado de low"
    assert llamadas == ["low", "medium"]


def test_cache_reutiliza_veredicto_sin_repetir_aprendizaje(conn, monkeypatch):
    llamadas = []

    def consultar(url):
        llamadas.append(url)
        return {
            "afirmacion": "A", "resumen": "B", "fuentes": [
                {"url": "https://chequeado.com/a", "postura": "respalda"},
                {"url": "https://medio-nuevo.cl/a", "postura": "respalda"},
            ],
        }

    monkeypatch.setattr(verificador, "verificar", consultar)
    enlace = "https://noticia.cl/a?edicion=1"
    primero = cliente.post("/api/verificar", data={"url": enlace})
    repetido = cliente.post("/api/verificar", data={"url": f" {enlace} "})

    assert primero.status_code == repetido.status_code == 200
    assert primero.json() == repetido.json()
    assert llamadas == [enlace]
    assert fila(conn, "medio-nuevo.cl")[1:] == (1, 1)

    otra_edicion = "https://noticia.cl/a?edicion=2"
    assert cliente.post("/api/verificar", data={"url": otra_edicion}).status_code == 200
    assert llamadas == [enlace, otra_edicion]


def test_cache_admite_reintentos_y_expira(conn, monkeypatch):
    llamadas = []

    def consultar(url):
        llamadas.append(url)
        if len(llamadas) == 1:
            raise verificador.ErrorVerificacion("Fallo transitorio")
        return {"afirmacion": "A", "resumen": str(len(llamadas)), "fuentes": [
            {"url": "https://chequeado.com/a", "postura": "respalda"},
            {"url": "https://colombiacheck.com/a", "postura": "respalda"},
        ]}

    monkeypatch.setattr(verificador, "verificar", consultar)
    enlace = {"url": "https://noticia.cl/a"}
    assert cliente.post("/api/verificar", data=enlace).status_code == 502
    assert cliente.post("/api/verificar", data=enlace).json()["resumen"] == "2"
    assert cliente.post("/api/verificar", data=enlace).json()["resumen"] == "2"
    with conn:
        conn.execute("UPDATE cache_verificaciones SET vence = 0")
    assert cliente.post("/api/verificar", data=enlace).json()["resumen"] == "3"
    assert len(llamadas) == 3


def test_cache_coordina_solicitudes_simultaneas_durante_medium(conn, monkeypatch):
    primera_en_curso = Event()
    segunda_en_espera = Event()
    completar = Event()
    llamadas = []
    consultar_cache = maf.consultar_cache

    async def observar(entorno, consulta, *parametros):
        filas = await consultar_cache(entorno, consulta, *parametros)
        if consulta == cache_verificaciones.BUSCAR and filas == [("",)]:
            segunda_en_espera.set()
        return filas

    def consultar(url, *, esfuerzo=verificador.ESFUERZO):
        llamadas.append((url, esfuerzo))
        if esfuerzo == "low":
            return {"afirmacion": "A", "resumen": "Resultado de low", "fuentes": []}
        primera_en_curso.set()
        assert completar.wait(5)
        return {"afirmacion": "A", "resumen": "Resultado de medium", "fuentes": [
            {"url": "https://chequeado.com/a", "postura": "respalda"},
            {"url": "https://medio-nuevo.cl/a", "postura": "respalda"},
        ]}

    monkeypatch.setattr(maf, "consultar_cache", observar)
    monkeypatch.setattr(verificador, "verificar", consultar)
    enlace = {"url": "https://noticia.cl/simultanea"}
    with ThreadPoolExecutor(max_workers=2) as solicitudes:
        primera = solicitudes.submit(cliente.post, "/api/verificar", data=enlace)
        try:
            assert primera_en_curso.wait(5)
            segunda = solicitudes.submit(cliente.post, "/api/verificar", data=enlace)
            assert segunda_en_espera.wait(5)
        finally:
            completar.set()
        respuestas = [primera.result(timeout=5), segunda.result(timeout=5)]

    assert [r.status_code for r in respuestas] == [200, 200]
    assert respuestas[0].json() == respuestas[1].json()
    assert respuestas[0].json()["veredicto"] == "Respaldada"
    assert respuestas[0].json()["resumen"] == "Resultado de medium"
    assert llamadas == [(enlace["url"], "low"), (enlace["url"], "medium")]
    assert fila(conn, "medio-nuevo.cl")[1:] == (1, 1)


def test_cache_revierte_aprendizaje_si_no_puede_guardar_el_resultado(conn, monkeypatch):
    def consultar(url):
        return {
            "afirmacion": "A", "resumen": "B", "fuentes": [
                {"url": "https://chequeado.com/a", "postura": "respalda"},
                {"url": "https://medio-nuevo.cl/a", "postura": "respalda"},
            ],
        }

    monkeypatch.setattr(verificador, "verificar", consultar)
    conn.executescript(cache_verificaciones.esquema_local())
    conn.execute("""
        CREATE TRIGGER bloquear_cache BEFORE UPDATE OF respuesta ON cache_verificaciones
        WHEN NEW.respuesta IS NOT NULL BEGIN SELECT RAISE(ABORT, 'Fallo de almacenamiento'); END
    """)

    enlace = {"url": "https://noticia.cl/a"}
    with TestClient(maf.app, raise_server_exceptions=False) as peticiones:
        assert peticiones.post("/api/verificar", data=enlace).status_code == 500
    assert fila(conn, "medio-nuevo.cl") is None
    assert fila(conn, "chequeado.com")[1:] == (0, 0)
    assert conn.execute("SELECT COUNT(*) FROM cache_verificaciones").fetchone() == (0,)

    conn.execute("DROP TRIGGER bloquear_cache")
    assert cliente.post("/api/verificar", data=enlace).status_code == 200
    assert fila(conn, "medio-nuevo.cl")[1:] == (1, 1)


def test_historial_web_reutiliza_actualiza_y_aprende_solo_una_vez(conn, monkeypatch):
    llamadas = []

    def consultar(url, *, esfuerzo=verificador.ESFUERZO):
        llamadas.append(esfuerzo)
        if len(llamadas) == 4:
            raise verificador.ErrorVerificacion("Fallo simulado")
        evidencia = [] if len(llamadas) <= 2 else [
            {"url": "https://chequeado.com/a", "postura": "respalda"},
            {"url": "https://medio-nuevo.cl/a", "postura": "respalda"},
        ]
        return {"afirmacion": "A", "resumen": str(len(llamadas)), "fuentes": evidencia}

    monkeypatch.setattr(verificador, "verificar", consultar)
    enlace = {"url": "https://noticia.cl/historial", "historial": "true"}
    inicial = cliente.post("/api/verificar", data=enlace).json()
    assert inicial["veredicto"] == fuentes.SIN_EVIDENCIA
    assert fila(conn, "medio-nuevo.cl") is None
    viejo = json.dumps({**inicial, "fecha_analisis": "2025-01-01T00:00:00+00:00"})
    with conn:
        conn.execute("UPDATE verificaciones_web SET respuesta = ?", (viejo,))

    assert cliente.post("/api/verificar", data=enlace).json() == json.loads(viejo)
    segundo = cliente.post("/api/verificar", data={**enlace, "revision": inicial["revision"]}).json()
    assert segundo["veredicto"] == "Respaldada"
    assert segundo["revision"] != inicial["revision"]
    assert fila(conn, "medio-nuevo.cl")[1:] == (1, 1)

    ref = {**enlace, "revision": segundo["revision"]}
    assert cliente.post("/api/verificar", data=ref).status_code == 502
    assert cliente.post("/api/verificar", data=enlace).json() == segundo
    tercero = cliente.post("/api/verificar", data=ref).json()
    assert tercero["resumen"] == "5"
    assert cliente.post("/api/verificar", data=ref).json() == tercero
    assert llamadas == ["low", "medium", "low", "low", "low"]
    assert fila(conn, "medio-nuevo.cl")[1:] == (1, 1)


def test_historial_web_coordina_dos_actualizaciones_de_la_misma_revision(conn, monkeypatch):
    llamadas = []
    en_curso, esperando, completar = Event(), Event(), Event()
    leer = maf.verificaciones_web.leer_o_reservar

    def observar(*args):
        respuesta = leer(*args)
        if respuesta == (None, None):
            esperando.set()
        return respuesta

    def consultar(url):
        llamadas.append(url)
        if len(llamadas) > 1:
            en_curso.set()
            assert completar.wait(5)
        return {"afirmacion": "A", "resumen": str(len(llamadas)), "fuentes": [
            {"url": "https://chequeado.com/a", "postura": "respalda"},
            {"url": "https://medio-nuevo.cl/a", "postura": "respalda"},
        ]}

    monkeypatch.setattr(verificador, "verificar", consultar)
    monkeypatch.setattr(maf.verificaciones_web, "leer_o_reservar", observar)
    enlace = {"url": "https://noticia.cl/actualizar", "historial": "true"}
    original = cliente.post("/api/verificar", data=enlace).json()
    actualizar = {**enlace, "revision": original["revision"]}
    with ThreadPoolExecutor(max_workers=2) as solicitudes:
        primera = solicitudes.submit(cliente.post, "/api/verificar", data=actualizar)
        try:
            assert en_curso.wait(5)
            segunda = solicitudes.submit(cliente.post, "/api/verificar", data=actualizar)
            assert esperando.wait(5)
            assert cliente.post("/api/verificar", data=enlace).json() == original
        finally:
            completar.set()
        respuestas = [primera.result(timeout=5), segunda.result(timeout=5)]

    assert [r.status_code for r in respuestas] == [200, 200]
    assert respuestas[0].json() == respuestas[1].json()
    assert respuestas[0].json()["resumen"] == "2"
    assert llamadas == [enlace["url"]] * 2
    assert fila(conn, "medio-nuevo.cl")[1:] == (1, 1)


def test_sin_api_key(monkeypatch):
    monkeypatch.delenv("PERPLEXITY_API_KEY", raising=False)
    with pytest.raises(verificador.ErrorVerificacion, match="PERPLEXITY_API_KEY"):
        verificador.verificar(url="https://noticia.cl/a")


def test_solicitud_tiene_low_por_defecto_y_permite_medium():
    url = "https://noticia.cl/a"
    inicial = verificador.solicitud(url=url)
    segundo = verificador.solicitud(url=url, esfuerzo="medium")
    assert inicial["effort"] == "low"
    assert segundo == {**inicial, "effort": "medium"}
