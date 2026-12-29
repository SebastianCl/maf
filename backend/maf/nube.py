"""Servicios de Cloudflare que usa MAF cuando corre en un Worker."""
import asyncio
import json
import time
from datetime import datetime, timezone
from uuid import uuid4

from maf import cache_verificaciones as cache, fuentes, verificador


async def admite(limite, ip):
    resultado = await limite.limit({"key": ip})
    return resultado.success


async def calificar(db, resultado):
    dominios = {
        candidato
        for referencia in resultado["fuentes"]
        for candidato in fuentes.candidatos(fuentes.dominio(referencia["url"]))
    }
    # Una consulta con un solo parámetro, aunque se consulten muchos dominios padre.
    filas = await db.prepare(
        "SELECT dominio, puntaje FROM fuentes WHERE dominio IN (SELECT value FROM json_each(?))"
    ).bind(json.dumps(sorted(dominios))).raw()
    puntajes = {dominio: puntaje for dominio, puntaje in filas}

    def puntaje(dominio):
        return next(
            (puntajes[candidato] for candidato in fuentes.candidatos(dominio) if candidato in puntajes),
            fuentes.PRIOR_DESCONOCIDO,
        )

    return fuentes.calificar(resultado, puntaje)


async def guardar_resultado(db, cambios):
    # D1 guarda el resultado y los puntajes juntos.
    await db.batch([db.prepare(sql).bind(*parametros) for sql, parametros in cambios])


async def ranking(db):
    filas = await db.prepare(fuentes.CONSULTA_RANKING).bind(50).raw()
    return fuentes.formatear_ranking(filas)


async def registrar_consulta(db):
    """Cuenta intentos de salida para detectar un volumen inesperado."""
    dia = datetime.now(timezone.utc).date().isoformat()
    await db.prepare(
        "INSERT INTO uso_perplexity (dia, consultas) VALUES (?, 1) "
        "ON CONFLICT(dia) DO UPDATE SET consultas = consultas + 1"
    ).bind(dia).raw()


def fecha_analisis(segundos):
    return datetime.fromtimestamp(segundos, timezone.utc).isoformat()


async def buscar_web_o_reservar(db, url, revision):
    """Coordina D1 sin mantener una transacción abierta durante la consulta externa."""
    clave = "web:" + cache.clave_de(url)
    clave_anterior = cache.clave_de(url)
    for espera in cache.ESPERAS:
        if espera:
            await asyncio.sleep(espera)
        ahora = int(time.time())
        filas = await db.prepare("SELECT respuesta FROM verificaciones_web WHERE clave = ?").bind(clave).raw()
        if filas:
            guardado = json.loads(filas[0][0])
            if not revision or guardado["revision"] != revision:
                return guardado, None
        elif not revision:
            anterior = await db.prepare(
                "SELECT respuesta, vence FROM cache_verificaciones WHERE clave = ? AND vence > ?"
            ).bind(clave_anterior, ahora).raw()
            if anterior and anterior[0][0]:
                respuesta, vence = anterior[0]
                return {**json.loads(respuesta), "revision": f"anterior-{vence}",
                        "fecha_analisis": fecha_analisis(vence - cache.VIGENCIA_SEGUNDOS)}, None

        token = uuid4().hex
        reserva = await db.prepare(cache.RESERVAR).bind(
            clave, token, ahora + cache.RESERVA_SEGUNDOS, ahora,
        ).raw()
        if reserva:
            return None, cache.Reserva(clave, token)
    return None, None


async def publicar_web(db, reserva, resultado, votos):
    ahora = time.time()
    activa = await db.prepare(
        "SELECT 1 FROM cache_verificaciones WHERE clave = ? AND token = ? AND vence > ?"
    ).bind(reserva.clave, reserva.token, ahora).raw()
    if not activa:
        return None

    filas = await db.prepare("SELECT aporto FROM verificaciones_web WHERE clave = ?").bind(reserva.clave).raw()
    aporto = bool(filas and filas[0][0])
    publicado = {**resultado, "revision": reserva.token, "fecha_analisis": fecha_analisis(ahora)}
    cambios = [("DELETE FROM cache_verificaciones WHERE clave = ? AND token = ? AND vence <= ?",
                (reserva.clave, reserva.token, ahora))]
    if votos and not aporto:
        signo = 1 if resultado["consenso"] > 0 else -1
        cambios.extend(fuentes.cambios_aprendizaje(votos, signo, reserva))
    cambios.append((
        "INSERT INTO verificaciones_web (clave, respuesta, aporto) "
        "SELECT ?, ?, ? WHERE EXISTS (SELECT 1 FROM cache_verificaciones WHERE clave = ? AND token = ?) "
        "ON CONFLICT(clave) DO UPDATE SET respuesta = excluded.respuesta, aporto = excluded.aporto "
        "WHERE EXISTS (SELECT 1 FROM cache_verificaciones WHERE clave = ? AND token = ?)",
        (reserva.clave, json.dumps(publicado), int(aporto or bool(votos)),
         reserva.clave, reserva.token, reserva.clave, reserva.token),
    ))
    cambios.append((cache.LIBERAR, (reserva.clave, reserva.token)))
    await db.batch([db.prepare(sql).bind(*parametros) for sql, parametros in cambios])
    filas = await db.prepare("SELECT respuesta FROM verificaciones_web WHERE clave = ?").bind(reserva.clave).raw()
    return publicado if filas and json.loads(filas[0][0])["revision"] == reserva.token else None


async def verificar(clave, url=None, imagen=None, mime=None, *, esfuerzo=verificador.ESFUERZO, afirmacion=None):
    datos = verificador.solicitud(url, imagen, mime, esfuerzo=esfuerzo, afirmacion=afirmacion)
    return verificador.interpretar(await consultar(clave, datos), url, afirmacion)


async def consultar(clave, datos, *, segundos=180):
    from js import AbortSignal
    from pyodide.ffi import JsException
    from workers import fetch

    if not clave:
        raise verificador.ErrorVerificacion("Falta el secreto PERPLEXITY_API_KEY en Workers")

    try:
        respuesta = await fetch(
            verificador.URL_API,
            method="POST",
            headers={"Authorization": f"Bearer {clave}", "Content-Type": "application/json"},
            body=json.dumps(datos),
            redirect="manual",
            signal=AbortSignal.timeout(segundos * 1_000),
        )
        if not respuesta.ok:
            raise verificador.ErrorVerificacion(f"Perplexity respondió {respuesta.status}")
        return await respuesta.json()
    except (JsException, OSError, ValueError, TypeError) as e:
        raise verificador.ErrorVerificacion(f"No se pudo leer la respuesta de Perplexity ({type(e).__name__})") from e
