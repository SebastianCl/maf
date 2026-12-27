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


@dataclass(frozen=True)
class Reserva:
    clave: str
    token: str


async def buscar_o_reservar(ejecutar, url):
    """Devuelve el resultado vigente o la reserva para consultar al proveedor."""
    clave = sha256(url.encode()).hexdigest()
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


def publicar(reserva, resultado):
    ahora = int(time.time())
    yield (
        "UPDATE cache_verificaciones SET respuesta = ?, vence = ?, token = NULL WHERE clave = ? AND token = ?",
        (json.dumps(resultado), ahora + VIGENCIA_SEGUNDOS, reserva.clave, reserva.token),
    )
    yield (
        "DELETE FROM cache_verificaciones WHERE clave IN ("
        "SELECT clave FROM cache_verificaciones WHERE vence <= ? ORDER BY vence LIMIT 100)",
        (ahora,),
    )


@cache
def esquema_local():
    return (Path(__file__).parent / "migraciones" / "0002_cache_verificaciones.sql").read_text(encoding="utf-8")


def ejecutar_local(ruta, consulta, parametros):
    import sqlite3

    with closing(sqlite3.connect(ruta)) as conn, conn:
        conn.executescript(esquema_local())
        return conn.execute(consulta, parametros).fetchall()
