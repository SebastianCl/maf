import json

import pytest
from fastapi.testclient import TestClient

import app as maf
import fuentes
import verificador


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


def test_dominio_normaliza():
    assert fuentes.dominio("https://www.Chequeado.com/nota?x=1") == "chequeado.com"
    assert fuentes.dominio("no es url") == ""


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
    llamado = {}

    def falso(**kw):
        llamado.update(kw)
        return {"afirmacion": "A", "resumen": "B", "fuentes": [{"url": "https://chequeado.com/a", "postura": "respalda", "cita": "c"}]}

    monkeypatch.setattr(verificador, "verificar", falso)
    r = cliente.post("/api/verificar", files={"imagen": ("a.webp", b"RIFF\x00\x00\x00\x00WEBPVP8 ", "application/octet-stream")})
    assert r.status_code == 200
    assert llamado["mime"] == "image/webp"
    assert r.json()["veredicto"] == "Sin evidencia suficiente"  # una sola fuente (0.9) no alcanza peso 1


def test_error_de_perplexity_es_generico(monkeypatch):
    def falla(**_):
        raise verificador.ErrorVerificacion("detalle interno")

    monkeypatch.setattr(verificador, "verificar", falla)
    r = cliente.post("/api/verificar", data={"url": "https://noticia.cl/a"})
    assert r.status_code == 502 and "detalle interno" not in r.text


def test_sin_api_key(monkeypatch):
    monkeypatch.delenv("PERPLEXITY_API_KEY", raising=False)
    with pytest.raises(verificador.ErrorVerificacion, match="PERPLEXITY_API_KEY"):
        verificador.verificar(url="https://noticia.cl/a")
