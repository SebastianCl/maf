from fastapi import FastAPI
from fastapi.testclient import TestClient

from maf.interfaz import CLASICA, registrar_interfaz


def test_sin_compilacion_conserva_la_clasica(tmp_path):
    app = FastAPI()
    registrar_interfaz(app, tmp_path / "ausente")
    cliente = TestClient(app)
    assert "npm run build" in cliente.get("/").text
    assert cliente.get("/clasica/").content == CLASICA.read_bytes()
    assert cliente.get("/assets/ausente.js").status_code == 404


def test_compilacion_local_sirve_solo_recursos_publicos(tmp_path):
    app = FastAPI()
    (tmp_path / "assets").mkdir()
    (tmp_path / "index.html").write_text("Portada nueva")
    (tmp_path / "marca.svg").write_text("<svg/>")
    (tmp_path / "assets" / "maf.js").write_text("export {}")
    (tmp_path / "privado.txt").write_text("interno")
    registrar_interfaz(app, tmp_path)
    cliente = TestClient(app)
    assert cliente.get("/").text == "Portada nueva"
    assert cliente.get("/marca.svg").text == "<svg/>"
    assert cliente.get("/assets/maf.js").text == "export {}"
    assert cliente.get("/privado.txt").status_code == 404
    assert cliente.get("/clasica/").content == CLASICA.read_bytes()
