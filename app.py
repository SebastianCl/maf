"""MAF — Mejor Asegurar Fuentes."""
import logging
from contextlib import closing
from functools import partial
from ipaddress import ip_address
from pathlib import Path
from sys import platform
from urllib.parse import urlsplit

from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse

import cache_verificaciones
import fuentes
import nube
import verificador

if platform != "emscripten":
    from dotenv import load_dotenv

    load_dotenv()

app = FastAPI(title="MAF")
log = logging.getLogger("maf")

MAX_IMAGEN = 10 * 1024 * 1024
FIRMAS = {b"\x89PNG\r\n\x1a\n": "image/png", b"\xff\xd8\xff": "image/jpeg", b"GIF87a": "image/gif", b"GIF89a": "image/gif"}


def tipo_imagen(datos):
    """Tipo real según los bytes del archivo (no se confía en el content-type del navegador)."""
    if datos[:4] == b"RIFF" and datos[8:12] == b"WEBP":
        return "image/webp"
    return next((mime for firma, mime in FIRMAS.items() if datos.startswith(firma)), None)


@app.get("/")
async def inicio():
    return FileResponse(Path(__file__).parent / "static" / "index.html")


@app.post("/api/verificar")
async def verificar(peticion: Request, url: str = Form(""), imagen: UploadFile | None = File(None)):
    url = url.strip()
    if url:
        partes = urlsplit(url)
        if len(url) > 2000 or partes.scheme not in ("http", "https") or not partes.hostname:
            raise HTTPException(400, "Ingresa un link que empiece con http:// o https://")
        args = {"url": url}
    elif imagen and imagen.filename:
        datos = await imagen.read(MAX_IMAGEN + 1)
        if len(datos) > MAX_IMAGEN:
            raise HTTPException(413, "La imagen supera los 10 MB.")
        mime = tipo_imagen(datos)
        if not mime:
            raise HTTPException(400, "Formato no soportado: usa PNG, JPEG, WEBP o GIF.")
        args = {"imagen": datos, "mime": mime}
    else:
        raise HTTPException(400, "Comparte un link o una imagen de la noticia.")

    entorno = peticion.scope.get("env")
    if entorno is not None:
        await comprobar_cupo(entorno, peticion)

    reserva = None
    ejecutar = partial(consultar_cache, entorno)
    if url:
        guardado, reserva = await cache_verificaciones.buscar_o_reservar(ejecutar, url)
        if guardado is not None:
            return guardado
        if reserva is None:
            raise HTTPException(409, "Ya se está verificando este enlace. Intenta de nuevo en unos momentos.")

    try:
        return await consultar_y_completar(entorno, args, reserva)
    except Exception:
        if reserva is not None:
            try:
                await ejecutar(cache_verificaciones.LIBERAR, reserva.clave, reserva.token)
            except Exception:
                log.exception("No se pudo liberar la reserva de la verificación")
        raise


async def consultar_cache(entorno, consulta, *parametros):
    if entorno is None:
        return await run_in_threadpool(cache_verificaciones.ejecutar_local, fuentes.DB, consulta, parametros)
    return await entorno.FUENTES.prepare(consulta).bind(*parametros).raw()


async def consultar_y_completar(entorno, args, reserva):
    try:
        resultado = await consultar_proveedor(entorno, **args)
    except verificador.ErrorVerificacion as e:
        log.error("Falló la verificación: %s", e)
        raise HTTPException(502, "No pudimos verificar la noticia en este momento. Intenta de nuevo.")

    votos = await calificar_resultado(entorno, resultado)
    if resultado["veredicto"] == fuentes.SIN_EVIDENCIA:
        try:
            ampliado = await consultar_proveedor(entorno, **args, esfuerzo="medium")
        except verificador.ErrorVerificacion as e:
            log.warning("Falló el segundo intento de verificación: %s", e)
        else:
            resultado = ampliado
            votos = await calificar_resultado(entorno, resultado)

    cambios = list(fuentes.cambios_resultado(resultado, votos, reserva))
    if cambios:
        if entorno is None:
            await run_in_threadpool(guardar_resultado_local, cambios)
        else:
            await nube.guardar_resultado(entorno.FUENTES, cambios)
    return resultado


async def consultar_proveedor(entorno, **args):
    if entorno is None:
        return await run_in_threadpool(verificador.verificar, **args)
    return await nube.verificar(getattr(entorno, "PERPLEXITY_API_KEY", None), **args)


async def calificar_resultado(entorno, resultado):
    if entorno is None:
        return await run_in_threadpool(calificar_local, resultado)
    return await nube.calificar(entorno.FUENTES, resultado)


async def comprobar_cupo(entorno, peticion):
    try:
        # El Worker recibe esta cabecera de Cloudflare. El servidor local no la usa.
        ip = str(ip_address(peticion.headers.get("CF-Connecting-IP", "")))
        admitida = await nube.admite(entorno.LIMITE_VERIFICACIONES, ip)
    except Exception:
        log.exception("No se pudo comprobar el límite de verificaciones")
        raise HTTPException(503, "No pudimos comprobar el cupo de verificaciones. Intenta de nuevo.")

    if not admitida:
        raise HTTPException(429, "Alcanzaste el límite de verificaciones. Espera un momento e intenta de nuevo.")


def calificar_local(resultado):
    with closing(fuentes.conectar()) as conn:
        return fuentes.calificar(resultado, lambda dom: fuentes.puntaje(conn, dom))


def guardar_resultado_local(cambios):
    with closing(fuentes.conectar()) as conn, conn:
        for consulta, parametros in cambios:
            conn.execute(consulta, parametros)


@app.get("/api/fuentes")
async def ranking(peticion: Request):
    entorno = peticion.scope.get("env")
    if entorno is not None:
        return await nube.ranking(entorno.FUENTES)
    return await run_in_threadpool(ranking_local)


def ranking_local():
    conn = fuentes.conectar()
    try:
        return fuentes.ranking(conn)
    finally:
        conn.close()
