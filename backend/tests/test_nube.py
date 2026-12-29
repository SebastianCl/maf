import asyncio
import sqlite3
from collections import Counter
from contextlib import closing
from pathlib import Path
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

from maf import app as maf
from maf import fuentes, nube, verificador


class SentenciaD1:
    def __init__(self, conn, consulta):
        self.conn = conn
        self.consulta = consulta

    def bind(self, *parametros):
        self.parametros = parametros
        return self

    def ejecutar(self):
        return self.conn.execute(self.consulta, self.parametros).fetchall()

    async def raw(self):
        with self.conn:
            return self.ejecutar()


class D1DePrueba:
    def __init__(self, conn):
        self.conn = conn

    def prepare(self, consulta):
        return SentenciaD1(self.conn, consulta)

    async def batch(self, sentencias):
        with self.conn:
            for sentencia in sentencias:
                sentencia.ejecutar()


@pytest.fixture
def base_d1():
    migraciones = Path(__file__).resolve().parents[1] / "migraciones"
    with closing(sqlite3.connect(":memory:", check_same_thread=False)) as conn:
        for migracion in sorted(migraciones.glob("*.sql")):
            conn.executescript(migracion.read_text(encoding="utf-8"))
        yield D1DePrueba(conn)


@pytest.fixture
def worker(monkeypatch, base_d1):
    cupos = Counter()
    llamadas = []
    entorno = SimpleNamespace(LIMITE_VERIFICACIONES=object(), FUENTES=base_d1, PERPLEXITY_API_KEY="prueba")

    async def aplicacion(alcance, recibir, enviar):
        await maf.app({**alcance, "env": entorno}, recibir, enviar)

    async def admite(limite, ip):
        assert limite is entorno.LIMITE_VERIFICACIONES
        cupos[ip] += 1
        return cupos[ip] <= 5

    async def verificar(clave, **datos):
        assert clave == "prueba"
        llamadas.append(datos)
        return {
            "afirmacion": "A", "resumen": "B", "fuentes": [
                {"url": "https://chequeado.com/a", "postura": "respalda"},
                {"url": "https://medio-nuevo.cl/a", "postura": "respalda"},
            ],
        }

    monkeypatch.setattr(nube, "admite", admite)
    monkeypatch.setattr(nube, "verificar", verificar)
    with TestClient(aplicacion) as cliente:
        yield cliente, cupos, llamadas


def test_limite_worker_comparte_cupo_entre_enlaces_e_imagenes(worker):
    cliente, cupos, llamadas = worker
    ruta = "/api/verificar"
    ip = "2001:db8::1"
    cabeceras = {"CF-Connecting-IP": ip}
    enlace = {"url": "https://noticia.cl/a"}
    png = {"imagen": ("a.png", b"\x89PNG\r\n\x1a\n", "image/png")}

    assert cliente.post(ruta, data={"url": "ftp://noticia.cl"}, headers=cabeceras).status_code == 400
    assert not cupos
    for numero in range(4):
        assert cliente.post(ruta, data={"url": f"https://noticia.cl/{numero}"}, headers=cabeceras).status_code == 200
    assert cliente.post(ruta, files=png, headers=cabeceras).status_code == 200
    assert llamadas[-1]["mime"] == "image/png"

    # Otra representación textual de IPv6 cuenta como la misma dirección.
    respuesta = cliente.post(ruta, data=enlace, headers={"CF-Connecting-IP": "2001:0db8::1"})
    assert respuesta.status_code == 429
    assert "límite de verificaciones" in respuesta.json()["detail"]
    assert len(llamadas) == 5

    assert cliente.post(ruta, data=enlace, headers={"CF-Connecting-IP": "2001:db8::2"}).status_code == 200
    cupos.clear()  # El binding de Workers renueva la ventana.
    assert cliente.post(ruta, data=enlace, headers=cabeceras).status_code == 200


def test_worker_no_llama_al_proveedor_cuando_no_puede_comprobar_el_cupo(worker, monkeypatch):
    cliente, _, llamadas = worker
    enlace = {"url": "https://noticia.cl/a"}

    async def falla(limite, ip):
        raise RuntimeError("binding indisponible")

    monkeypatch.setattr(nube, "admite", falla)
    assert cliente.post("/api/verificar", data=enlace).status_code == 503
    assert cliente.post(
        "/api/verificar", data=enlace, headers={"CF-Connecting-IP": "192.0.2.3"},
    ).status_code == 503
    assert not llamadas


def test_worker_reutiliza_cache_en_d1(worker, base_d1):
    cliente, cupos, llamadas = worker
    enlace = {"url": "https://noticia.cl/a"}
    cabeceras = {"CF-Connecting-IP": "192.0.2.3"}

    primera = cliente.post("/api/verificar", data=enlace, headers=cabeceras)
    repetida = cliente.post("/api/verificar", data=enlace, headers=cabeceras)
    assert primera.status_code == repetida.status_code == 200
    assert primera.json() == repetida.json()
    assert llamadas == [enlace]
    assert base_d1.conn.execute("SELECT consultas FROM uso_perplexity").fetchone() == (1,)
    assert cupos["192.0.2.3"] == 2
    assert base_d1.conn.execute("SELECT apariciones FROM fuentes WHERE dominio = 'medio-nuevo.cl'").fetchone() == (1,)


def test_worker_guarda_resultado_de_medium_en_d1(worker, base_d1, monkeypatch):
    cliente, cupos, llamadas = worker

    async def consultar(clave, url, *, esfuerzo=verificador.ESFUERZO):
        llamadas.append(esfuerzo)
        if esfuerzo == "low":
            referencias = [{"url": "https://fuente-inicial.cl/a", "postura": "respalda"}]
        else:
            referencias = [
                {"url": "https://chequeado.com/a", "postura": "respalda"},
                {"url": "https://medio-nuevo.cl/a", "postura": "respalda"},
            ]
        return {"afirmacion": "A", "resumen": esfuerzo, "fuentes": referencias}

    monkeypatch.setattr(nube, "verificar", consultar)
    enlace = {"url": "https://noticia.cl/a"}
    cabeceras = {"CF-Connecting-IP": "192.0.2.3"}
    primera = cliente.post("/api/verificar", data=enlace, headers=cabeceras)
    repetida = cliente.post("/api/verificar", data=enlace, headers=cabeceras)

    assert primera.status_code == repetida.status_code == 200
    assert primera.json() == repetida.json()
    assert primera.json()["veredicto"] == "Respaldada"
    assert primera.json()["resumen"] == "medium"
    assert llamadas == ["low", "medium"]
    assert base_d1.conn.execute("SELECT consultas FROM uso_perplexity").fetchone() == (2,)
    assert cupos["192.0.2.3"] == 2
    assert base_d1.conn.execute("SELECT apariciones FROM fuentes WHERE dominio = 'medio-nuevo.cl'").fetchone() == (1,)


def test_worker_historial_reutiliza_actualiza_y_aprende_una_vez(worker, base_d1):
    cliente, _, llamadas = worker
    cabeceras = {"CF-Connecting-IP": "192.0.2.3"}
    enlace = {"url": "https://noticia.cl/historial", "historial": "true"}

    primera = cliente.post("/api/verificar", data=enlace, headers=cabeceras)
    repetida = cliente.post("/api/verificar", data=enlace, headers=cabeceras)
    assert primera.status_code == repetida.status_code == 200
    assert primera.json() == repetida.json()
    assert primera.json()["revision"]
    assert primera.json()["fecha_analisis"]
    assert len(llamadas) == 1

    actualizada = cliente.post(
        "/api/verificar", data={**enlace, "revision": primera.json()["revision"]}, headers=cabeceras,
    )
    assert actualizada.status_code == 200
    assert actualizada.json()["revision"] != primera.json()["revision"]
    assert len(llamadas) == 2
    assert cliente.post("/api/verificar", data=enlace, headers=cabeceras).json() == actualizada.json()
    assert len(llamadas) == 2
    assert base_d1.conn.execute("SELECT aporto FROM verificaciones_web").fetchone() == (1,)
    assert base_d1.conn.execute("SELECT consultas FROM uso_perplexity").fetchone() == (2,)
    assert base_d1.conn.execute("SELECT apariciones FROM fuentes WHERE dominio = 'medio-nuevo.cl'").fetchone() == (1,)


def test_worker_conserva_historial_si_falla_actualizacion(worker, monkeypatch):
    cliente, _, llamadas = worker
    cabeceras = {"CF-Connecting-IP": "192.0.2.4"}
    enlace = {"url": "https://noticia.cl/fallo", "historial": "true"}
    anterior = cliente.post("/api/verificar", data=enlace, headers=cabeceras).json()

    async def falla(clave, **datos):
        raise verificador.ErrorVerificacion("Fallo simulado")

    monkeypatch.setattr(nube, "verificar", falla)
    respuesta = cliente.post(
        "/api/verificar", data={**enlace, "revision": anterior["revision"]}, headers=cabeceras,
    )
    assert respuesta.status_code == 502
    assert cliente.post("/api/verificar", data=enlace, headers=cabeceras).json() == anterior
    assert len(llamadas) == 1


def test_worker_no_aprende_si_vence_la_reserva_web(base_d1):
    _, reserva = asyncio.run(nube.buscar_web_o_reservar(base_d1, "https://noticia.cl/vence", ""))
    with base_d1.conn:
        base_d1.conn.execute("UPDATE cache_verificaciones SET vence = 0 WHERE clave = ?", (reserva.clave,))
    resultado = {"consenso": 1.0}
    votos = [{"dominio": "chequeado.com", "puntaje": 0.9, "postura": "respalda"}]

    assert asyncio.run(nube.publicar_web(base_d1, reserva, resultado, votos)) is None
    assert base_d1.conn.execute("SELECT COUNT(*) FROM verificaciones_web").fetchone() == (0,)
    assert base_d1.conn.execute("SELECT apariciones FROM fuentes WHERE dominio = 'chequeado.com'").fetchone() == (0,)


def test_migracion_d1_conserva_la_semilla_local():
    migracion = Path(__file__).resolve().parents[1] / "migraciones" / "0001_fuentes.sql"
    with closing(sqlite3.connect(":memory:")) as db:
        db.executescript(migracion.read_text(encoding="utf-8"))
        puntajes = dict(db.execute("SELECT dominio, puntaje FROM fuentes"))
    assert puntajes == fuentes.SEMILLA


def test_d1_busca_puntajes_dentro_del_dominio_registrable(base_d1):
    with base_d1.conn:
        base_d1.conn.execute(
            "INSERT INTO fuentes (dominio, prior, puntaje) VALUES ('co.uk', 0.95, 0.95), ('medio.co.uk', 0.7, 0.7)"
        )
    referencias = [
        {"url": "https://prensa.medio.co.uk/nota", "postura": "respalda"},
        {"url": "https://otro.co.uk/nota", "postura": "neutral"},
    ]
    resultado = {"fuentes": referencias}
    assert asyncio.run(nube.calificar(base_d1, resultado)) == []
    assert resultado["veredicto"] == "Sin evidencia suficiente"
    assert [referencia["puntaje"] for referencia in referencias] == [0.7, 0.5]
