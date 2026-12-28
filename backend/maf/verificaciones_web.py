"""Último análisis de cada enlace web para la aplicación local."""
import asyncio
import json
import sqlite3
import time
from contextlib import closing
from datetime import datetime, timezone
from uuid import uuid4

from fastapi.concurrency import run_in_threadpool

from maf import cache_verificaciones as cache, fuentes


def fecha_analisis(segundos):
    return datetime.fromtimestamp(segundos, timezone.utc).isoformat()


def leer_o_reservar(clave, clave_anterior, revision):
    with closing(sqlite3.connect(fuentes.DB)) as conn, conn:
        conn.executescript(cache.esquema_local())
        # La lectura de la revisión y la toma de la reserva deben ser indivisibles.
        conn.execute("BEGIN IMMEDIATE")
        ahora = int(time.time())
        fila = conn.execute("SELECT respuesta FROM verificaciones_web WHERE clave = ?", (clave,)).fetchone()
        if fila:
            resultado = json.loads(fila[0])
            if not revision or resultado["revision"] != revision:
                return resultado, None
        elif not revision:
            anterior = conn.execute(
                "SELECT respuesta, vence FROM cache_verificaciones WHERE clave = ? AND vence > ?",
                (clave_anterior, ahora),
            ).fetchone()
            if anterior and anterior[0]:
                respuesta, vence = anterior
                return {**json.loads(respuesta), "revision": f"anterior-{vence}",
                        "fecha_analisis": fecha_analisis(vence - cache.VIGENCIA_SEGUNDOS)}, None

        token = uuid4().hex
        reserva = conn.execute(cache.RESERVAR, (clave, token, ahora + cache.RESERVA_SEGUNDOS, ahora)).fetchone()
        return None, cache.Reserva(clave, token) if reserva else None


async def buscar_o_reservar(url, revision):
    clave = "web:" + cache.clave_de(url)
    clave_anterior = cache.clave_de(url)
    for espera in cache.ESPERAS:
        if espera:
            await asyncio.sleep(espera)
        resultado, reserva = await run_in_threadpool(leer_o_reservar, clave, clave_anterior, revision)
        if resultado is not None or reserva is not None:
            return resultado, reserva
    return None, None


def publicar(reserva, resultado, votos):
    with closing(sqlite3.connect(fuentes.DB)) as conn, conn:
        conn.execute("BEGIN IMMEDIATE")
        ahora = time.time()
        activa = conn.execute(
            "SELECT 1 FROM cache_verificaciones WHERE clave = ? AND token = ? AND vence > ?",
            (reserva.clave, reserva.token, ahora),
        ).fetchone()
        if not activa:
            return None

        fila = conn.execute("SELECT aporto FROM verificaciones_web WHERE clave = ?", (reserva.clave,)).fetchone()
        aporto = bool(fila and fila[0])
        if votos and not aporto:
            signo = 1 if resultado["consenso"] > 0 else -1
            for sql, parametros in fuentes.cambios_aprendizaje(votos, signo):
                conn.execute(sql, parametros)
            aporto = True

        publicado = {**resultado, "revision": reserva.token, "fecha_analisis": fecha_analisis(ahora)}
        conn.execute(
            "INSERT INTO verificaciones_web (clave, respuesta, aporto) VALUES (?, ?, ?)"
            " ON CONFLICT(clave) DO UPDATE SET respuesta = excluded.respuesta, aporto = excluded.aporto",
            (reserva.clave, json.dumps(publicado), aporto),
        )
        conn.execute(cache.LIBERAR, (reserva.clave, reserva.token))
        return publicado
