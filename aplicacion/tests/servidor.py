"""FastAPI real con SQLite temporal y el proveedor externo simulado."""
import json
import socket
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from time import sleep

import uvicorn

raiz = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(raiz / "backend"))
from maf import fuentes, verificador
from maf.app import app


def simular(datos, **opciones):
    entrada = datos["input"][0]["content"]
    salidas = []
    if datos["response_format"]["json_schema"]["name"] == "lectura":
        frase = "La biblioteca abre los domingos."
        if isinstance(entrada, str):
            url = entrada.split()[-1]
            if "/reel/" not in url:
                salidas.append({"type": "fetch_url_results", "contents": [{"url": url, "snippet": frase}]})
        mensaje = {"afirmacion": frase, "fragmento": frase}
    else:
        if isinstance(entrada, list):
            entrada = "captura"
        if "lenta" in entrada:
            sleep(3.2)
        if "fallo" in entrada:
            raise verificador.ErrorVerificacion("Error simulado")
        lista = [
            {"url": "https://chequeado.com/horario", "postura": "respalda", "cita": "Abre desde las nueve."},
            {"url": "https://reuters.com/domingos", "postura": "contradice", "cita": "Los domingos cierra."},
            {"url": "https://chequeado.com/archivo", "postura": "neutral", "cita": "Hay dos sedes."},
        ]
        if "sin-datos" in entrada:
            lista = []
        elif "citas-variables" in entrada:
            lista[1]["cita"] = ("La biblioteca publica el horario de cada sede y avisa de los cambios por festivos. " * 8).strip()
            lista[2]["cita"] = ""
        elif "una-fuente" in entrada:
            lista = lista[:1]
            if "sin-cita" in entrada:
                lista[0]["cita"] = ""
        elif "respaldo" in entrada or "rechazo" in entrada:
            lista[0]["postura"] = lista[1]["postura"] = "respalda" if "respaldo" in entrada else "contradice"
        titulo = "La biblioteca abre los domingos."
        if "captura" in entrada:
            titulo = "El museo amplía su horario."
        if "larga" in entrada:
            titulo = ("La biblioteca abrirá también los domingos de junio en las sedes del centro. " * 13).strip()
        mensaje = {"afirmacion": titulo, "resumen": "Los horarios cambian según la sede.", "fuentes": lista}
        salidas.append({"type": "search_results", "results": lista})
    salidas.append({"type": "message", "content": [{"type": "output_text", "text": json.dumps(mensaje)}]})
    return {"output": salidas}


if __name__ == "__main__":
    if not (raiz / "aplicacion" / "dist" / "index.html").is_file():
        raise SystemExit("Ejecuta npm run build antes de las pruebas.")
    verificador.consultar = simular
    with TemporaryDirectory() as carpeta:
        fuentes.DB = Path(carpeta) / "prueba.db"
        servidor = uvicorn.Server(uvicorn.Config(app, log_level="error"))

        def terminar():
            sys.stdin.read()
            servidor.should_exit = True

        Thread(target=terminar, daemon=True).start()
        with socket.socket() as local:
            local.bind(("127.0.0.1", 0))
            local.listen()
            print(f"http://127.0.0.1:{local.getsockname()[1]}", flush=True)
            servidor.run(sockets=[local])
