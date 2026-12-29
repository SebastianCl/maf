"""MAF — Mejor Asegurar Fuentes."""
import json
import logging
from contextlib import closing
from functools import partial
from ipaddress import ip_address
from pathlib import Path
from sys import platform
from urllib.parse import urlsplit
from uuid import UUID

from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.concurrency import run_in_threadpool

from maf import cache_verificaciones, fuentes, instagram, nube, verificador

if platform != "emscripten":
    from dotenv import load_dotenv

    backend = Path(__file__).resolve().parents[1]
    archivo_entorno = backend / ".env"
    load_dotenv(archivo_entorno if archivo_entorno.is_file() else backend.parent / ".env")

app = FastAPI(title="MAF")
log = logging.getLogger("maf")

MAX_IMAGEN = 10 * 1024 * 1024
FIRMAS = {b"\x89PNG\r\n\x1a\n": "image/png", b"\xff\xd8\xff": "image/jpeg", b"GIF87a": "image/gif", b"GIF89a": "image/gif"}


def tipo_imagen(datos):
    """Tipo real según los bytes del archivo (no se confía en el content-type del navegador)."""
    if datos[:4] == b"RIFF" and datos[8:12] == b"WEBP":
        return "image/webp"
    return next((mime for firma, mime in FIRMAS.items() if datos.startswith(firma)), None)


if platform != "emscripten":
    # FastAPI sirve React localmente; Cloudflare entrega los recursos estáticos.
    from maf import verificaciones_web
    from maf.interfaz import registrar_interfaz

    registrar_interfaz(app)


@app.post("/api/verificar")
async def verificar(
    peticion: Request, url: str = Form(""), imagen: UploadFile | None = File(None),
    texto: str = Form(""), afirmacion: str = Form(""), confirmacion: str = Form(""),
    historial: bool = Form(False), revision: str = Form("", max_length=80),
):
    url = url.strip()
    url_instagram = None
    if url:
        try:
            partes = urlsplit(url)
            valida = len(url) <= 2000 and partes.scheme in ("http", "https") and partes.hostname
        except ValueError:
            valida = False
        if not valida:
            raise HTTPException(400, "Ingresa un link que empiece con http:// o https://")
        if instagram.es_instagram(partes):
            url_instagram = instagram.canonizar(url)
            if url_instagram is None:
                raise HTTPException(400, "Abre el enlace en Instagram y copia la URL directa de la publicación o del reel.")
        args = {"url": url}
    elif imagen and imagen.filename:
        datos, mime = await leer_imagen(imagen)
        args = {"imagen": datos, "mime": mime}
    else:
        raise HTTPException(400, "Comparte un link o una imagen de la noticia.")

    entorno = peticion.scope.get("env")
    if entorno is not None:
        await comprobar_cupo(entorno, peticion)

    if url_instagram:
        return await verificar_instagram(entorno, url_instagram, texto, imagen, afirmacion, confirmacion)
    if texto or afirmacion or confirmacion:
        raise HTTPException(400, "El texto y la confirmación requieren un enlace de Instagram.")
    if historial and url:
        return await resolver_web(entorno, url, revision)
    return await resolver_verificacion(entorno, args, url or None)


async def leer_imagen(imagen):
    datos = await imagen.read(MAX_IMAGEN + 1)
    if len(datos) > MAX_IMAGEN:
        raise HTTPException(413, "La imagen supera los 10 MB.")
    mime = tipo_imagen(datos)
    if not mime:
        raise HTTPException(400, "Formato no soportado: usa PNG, JPEG, WEBP o GIF.")
    return datos, mime


async def verificar_instagram(entorno, url, texto, imagen, afirmacion, confirmacion):
    hay_imagen = imagen is not None and bool(imagen.filename)
    if afirmacion or confirmacion:
        if texto or hay_imagen:
            raise HTTPException(400, "Confirma la afirmación o vuelve a preparar el material.")
        return await confirmar_instagram(entorno, url, afirmacion.strip(), confirmacion)
    if len(texto) > instagram.MAX_TEXTO:
        raise HTTPException(400, f"El texto puede tener hasta {instagram.MAX_TEXTO} caracteres.")
    captura = await leer_imagen(imagen) if hay_imagen else None
    return await preparar_instagram(entorno, url, texto.strip(), captura)


async def preparar_instagram(entorno, url, texto, captura):
    datos = instagram.solicitud_lectura(url, texto, captura)
    try:
        if entorno is None:
            respuesta = await run_in_threadpool(verificador.consultar, datos, segundos=45)
        else:
            clave = getattr(entorno, "PERPLEXITY_API_KEY", None)
            if clave:
                await nube.registrar_consulta(entorno.FUENTES)
            respuesta = await nube.consultar(clave, datos, segundos=45)
        afirmacion = instagram.leer_afirmacion(respuesta, url, texto, captura)
    except verificador.ErrorVerificacion as e:
        log.warning("Falló la preparación de Instagram: %s", e)
        if texto or captura:
            raise HTTPException(502, "No pudimos leer el material en este momento. Intenta de nuevo.") from e
        afirmacion = ""

    if not afirmacion:
        mensaje = ("No encontramos una afirmación clara. Comparte el fragmento con los datos que faltan."
                   if texto or captura else "No pudimos leer la afirmación. Comparte el texto, una captura o una transcripción.")
        return {"estado": "requiere_material", "mensaje": mensaje}

    procedencia = "material_aportado" if captura or texto else "enlace"
    ejecutar = partial(consultar_cache, entorno)
    referencia = await cache_verificaciones.guardar_preparacion(ejecutar, url, afirmacion, procedencia)
    return {"estado": "requiere_confirmacion", "afirmacion": afirmacion,
            "confirmacion": referencia, "procedencia": procedencia}


async def confirmar_instagram(entorno, url, afirmacion, confirmacion):
    try:
        referencia = UUID(confirmacion).hex
    except ValueError as e:
        raise HTTPException(400, "Prepara la publicación antes de confirmar la afirmación.") from e
    if not afirmacion or len(afirmacion) > instagram.MAX_AFIRMACION:
        raise HTTPException(400, f"Escribe una afirmación de hasta {instagram.MAX_AFIRMACION} caracteres.")

    ejecutar = partial(consultar_cache, entorno)
    procedencia = await cache_verificaciones.consultar_preparacion(ejecutar, referencia, url, afirmacion)
    if procedencia is None:
        raise HTTPException(410, "La confirmación ya no está disponible. Vuelve a preparar la publicación.")

    codigo = url.split("/")[-2]
    clave_cache = json.dumps(["instagram", codigo, afirmacion])
    resultado = await resolver_verificacion(entorno, {"url": url, "afirmacion": afirmacion}, clave_cache)
    # La procedencia corresponde a esta solicitud, aunque se reutilice la evidencia.
    return {**resultado, "estado": "verificado", "procedencia": procedencia}


async def resolver_verificacion(entorno, args, clave_cache):
    reserva = None
    ejecutar = partial(consultar_cache, entorno)
    if clave_cache:
        guardado, reserva = await cache_verificaciones.buscar_o_reservar(ejecutar, clave_cache)
        if guardado is not None:
            return guardado
        if reserva is None:
            raise HTTPException(409, "Ya se está verificando este enlace. Intenta de nuevo en unos momentos.")

    try:
        return await consultar_y_completar(entorno, args, reserva)
    except Exception:
        if reserva is not None:
            await liberar_reserva(entorno, reserva)
        raise


async def resolver_web(entorno, url, revision):
    if entorno is None:
        guardado, reserva = await verificaciones_web.buscar_o_reservar(url, revision)
    else:
        guardado, reserva = await nube.buscar_web_o_reservar(entorno.FUENTES, url, revision)
    if guardado is not None:
        return guardado
    if reserva is None:
        raise HTTPException(409, "Ya se está verificando este enlace. Intenta de nuevo en unos momentos.")

    try:
        resultado, votos = await consultar_y_calificar(entorno, {"url": url})
        if entorno is None:
            publicado = await run_in_threadpool(verificaciones_web.publicar, reserva, resultado, votos)
        else:
            publicado = await nube.publicar_web(entorno.FUENTES, reserva, resultado, votos)
        if publicado is None:
            raise HTTPException(409, "La consulta perdió su reserva. Vuelve a cargar el resultado del enlace.")
        return publicado
    except Exception:
        await liberar_reserva(entorno, reserva)
        raise


async def liberar_reserva(entorno, reserva):
    try:
        await consultar_cache(entorno, cache_verificaciones.LIBERAR, reserva.clave, reserva.token)
    except Exception:
        log.exception("No se pudo liberar la reserva de la verificación")


async def consultar_cache(entorno, consulta, *parametros):
    if entorno is None:
        return await run_in_threadpool(cache_verificaciones.ejecutar_local, fuentes.DB, consulta, parametros)
    return await entorno.FUENTES.prepare(consulta).bind(*parametros).raw()


async def consultar_y_calificar(entorno, args):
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
    return resultado, votos


async def consultar_y_completar(entorno, args, reserva):
    resultado, votos = await consultar_y_calificar(entorno, args)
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
    clave = getattr(entorno, "PERPLEXITY_API_KEY", None)
    if clave:
        await nube.registrar_consulta(entorno.FUENTES)
    return await nube.verificar(clave, **args)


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
