"""Resultados por URL y reservas para coordinar verificaciones simultáneas."""
import asyncio
import json
import time
from contextlib import closing
from dataclasses import dataclass
from functools import cache
from hashlib import sha256
from pathlib import Path
from uuid import uuid4

VIGENCIA_SEGUNDOS = 3600
VIGENCIA_PREPARACION = 900
RESERVA_SEGUNDOS = 420  # Da margen a dos consultas de hasta 180 segundos cada una.
ESPERAS = (0, 0.25, 0.5, 1, 2, 4, 8)

BUSCAR = "SELECT COALESCE(respuesta, '') FROM cache_verificaciones WHERE clave = ? AND vence > ?"
RESERVAR = """
    INSERT INTO cache_verificaciones (clave, token, vence) VALUES (?1, ?2, ?3)
    ON CONFLICT(clave) DO UPDATE SET token = excluded.token, respuesta = NULL, vence = excluded.vence
    WHERE cache_verificaciones.vence <= ?4
    RETURNING token
"""
LIBERAR = "DELETE FROM cache_verificaciones WHERE clave = ? AND token = ?"
RESERVA_ACTIVA = "EXISTS (SELECT 1 FROM cache_verificaciones WHERE clave = ? AND token = ?)"
LIMPIAR = ("DELETE FROM cache_verificaciones WHERE clave IN ("
           "SELECT clave FROM cache_verificaciones WHERE vence <= ? ORDER BY vence LIMIT 100)")


@dataclass(frozen=True)
class Reserva:
    clave: str
    token: str


def clave_de(identificador):
    return sha256(identificador.encode()).hexdigest()


async def buscar_o_reservar(ejecutar, identificador):
    """Devuelve el resultado vigente o la reserva para consultar al proveedor."""
    clave = clave_de(identificador)
    for espera in ESPERAS:
        if espera:
            await asyncio.sleep(espera)
        ahora = int(time.time())
        filas = await ejecutar(BUSCAR, clave, ahora)
        if filas:
            if filas[0][0]:
                return json.loads(filas[0][0]), None
            continue
        token = uuid4().hex
        if await ejecutar(RESERVAR, clave, token, ahora + RESERVA_SEGUNDOS, ahora):
            return None, Reserva(clave, token)
    return None, None


async def guardar_preparacion(ejecutar, url, afirmacion, procedencia):
    referencia = uuid4().hex
    ahora = int(time.time())
    datos = {"url": url, "afirmacion": sha256(afirmacion.encode()).hexdigest(), "procedencia": procedencia}
    # La referencia vence y no guarda la afirmación original ni el material aportado.
    await ejecutar(LIMPIAR, ahora)
    await ejecutar(
        "INSERT INTO cache_verificaciones (clave, respuesta, vence) VALUES (?, ?, ?)",
        f"preparacion:{referencia}", json.dumps(datos), ahora + VIGENCIA_PREPARACION,
    )
    return referencia


async def consultar_preparacion(ejecutar, referencia, url, afirmacion):
    filas = await ejecutar(BUSCAR, f"preparacion:{referencia}", int(time.time()))
    if not filas:
        return None
    datos = json.loads(filas[0][0])
    if datos["url"] != url:
        return None
    return datos["procedencia"] if datos["afirmacion"] == sha256(afirmacion.encode()).hexdigest() else "editada"


def publicar(reserva, resultado):
    ahora = int(time.time())
    yield (
        "UPDATE cache_verificaciones SET respuesta = ?, vence = ?, token = NULL WHERE clave = ? AND token = ?",
        (json.dumps(resultado), ahora + VIGENCIA_SEGUNDOS, reserva.clave, reserva.token),
    )
    yield LIMPIAR, (ahora,)


@cache
def esquema_local():
    migraciones = Path(__file__).resolve().parents[1] / "migraciones"
    return "\n".join((migraciones / nombre).read_text(encoding="utf-8") for nombre in (
        "0002_cache_verificaciones.sql", "0003_verificaciones_web.sql",
    ))


def ejecutar_local(ruta, consulta, parametros):
    import sqlite3

    with closing(sqlite3.connect(ruta)) as conn, conn:
        conn.executescript(esquema_local())
        return conn.execute(consulta, parametros).fetchall()
