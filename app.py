"""MAFE — Mejor Asegurar Fuentes de Evidencia."""
import logging
from pathlib import Path
from urllib.parse import urlsplit

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse

import fuentes
import verificador

load_dotenv()
app = FastAPI(title="MAFE")
log = logging.getLogger("mafe")

MAX_IMAGEN = 10 * 1024 * 1024
FIRMAS = {b"\x89PNG\r\n\x1a\n": "image/png", b"\xff\xd8\xff": "image/jpeg", b"GIF87a": "image/gif", b"GIF89a": "image/gif"}


def tipo_imagen(datos):
    """Tipo real según los bytes del archivo (no se confía en el content-type del navegador)."""
    if datos[:4] == b"RIFF" and datos[8:12] == b"WEBP":
        return "image/webp"
    return next((mime for firma, mime in FIRMAS.items() if datos.startswith(firma)), None)


@app.get("/")
def inicio():
    return FileResponse(Path(__file__).parent / "static" / "index.html")


@app.post("/api/verificar")
def verificar(url: str = Form(""), imagen: UploadFile | None = File(None)):
    url = url.strip()
    if url:
        partes = urlsplit(url)
        if len(url) > 2000 or partes.scheme not in ("http", "https") or not partes.hostname:
            raise HTTPException(400, "Ingresa un link que empiece con http:// o https://")
        args = {"url": url}
    elif imagen and imagen.filename:
        datos = imagen.file.read(MAX_IMAGEN + 1)
        if len(datos) > MAX_IMAGEN:
            raise HTTPException(413, "La imagen supera los 10 MB.")
        mime = tipo_imagen(datos)
        if not mime:
            raise HTTPException(400, "Formato no soportado: usa PNG, JPEG, WEBP o GIF.")
        args = {"imagen": datos, "mime": mime}
    else:
        raise HTTPException(400, "Comparte un link o una imagen de la noticia.")

    try:
        resultado = verificador.verificar(**args)
    except verificador.ErrorVerificacion as e:
        log.error("Falló la verificación: %s", e)
        raise HTTPException(502, "No pudimos verificar la noticia en este momento. Intenta de nuevo.")

    conn = fuentes.conectar()
    try:
        resultado["veredicto"], resultado["consenso"] = fuentes.evaluar(conn, resultado["fuentes"])
    finally:
        conn.close()
    return resultado


@app.get("/api/fuentes")
def ranking():
    conn = fuentes.conectar()
    try:
        return fuentes.ranking(conn)
    finally:
        conn.close()
