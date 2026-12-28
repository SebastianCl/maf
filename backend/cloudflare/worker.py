"""Entrada ASGI de MAF en Cloudflare Workers."""
from fastapi import HTTPException
from starlette.formparsers import MultiPartParser
from workers import asgi

from maf.app import MAX_IMAGEN, app


MAX_FORMULARIO = MAX_IMAGEN + 64 * 1024
# Pyodide no puede usar los hilos con los que Starlette vuelca archivos a disco.
MultiPartParser.spool_max_size = MAX_FORMULARIO


async def aplicacion(alcance, recibir, enviar):
    if alcance["type"] != "http" or alcance["method"] != "POST" or alcance["path"] != "/api/verificar":
        await app(alcance, recibir, enviar)
        return

    recibidos = 0

    async def recibir_formulario():
        nonlocal recibidos
        mensaje = await recibir()
        recibidos += len(mensaje.get("body", b""))
        if recibidos > MAX_FORMULARIO:
            raise HTTPException(413, "La solicitud supera el tamaño permitido. La imagen debe pesar hasta 10 MB.")
        return mensaje

    await app(alcance, recibir_formulario, enviar)


Default = asgi.entrypoint(aplicacion)
