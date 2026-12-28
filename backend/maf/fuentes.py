"""Puntaje propio de MAF: confiabilidad por dominio, guardada en SQLite."""
from pathlib import Path
from urllib.parse import urlsplit

from publicsuffixlist import PublicSuffixList

from maf import cache_verificaciones

DB = Path(__file__).resolve().parents[1] / "maf.db"
# Los repositorios existentes pueden seguir abriendo la base anterior a la mudanza.
if not DB.exists() and (DB.parent.parent / DB.name).is_file():
    DB = DB.parent.parent / DB.name
PRIOR_DESCONOCIDO = 0.5
K = 5  # peso de la semilla en el suavizado: con pocos datos el puntaje no se aleja del prior
CONFIABLE = 0.75  # solo se aprende si al menos una fuente supera este puntaje
SIN_EVIDENCIA = "Sin evidencia suficiente"
SIGNO = {"respalda": 1, "contradice": -1}
SUFIJOS_PUBLICOS = PublicSuffixList()

# Estos espacios restringidos comparten la confianza institucional de la semilla.
SUFIJOS_OFICIALES = {"gob.cl", "gob.mx", "gob.ar", "gov.co", "gob.pe"}

# Fact-checkers de la red LatamChequea / IFCN y agencias internacionales.
SEMILLA = {
    "chequeado.com": 0.9,
    "colombiacheck.com": 0.9,
    "fastcheck.cl": 0.9,
    "factual.afp.com": 0.9,
    "maldita.es": 0.9,
    "ecuadorchequea.com": 0.85,
    "lasillavacia.com": 0.85,
    "animalpolitico.com": 0.85,
    "ojo-publico.com": 0.85,
    "aosfatos.org": 0.85,
    "newtral.es": 0.85,
    "reuters.com": 0.85,
    "apnews.com": 0.85,
    "bbc.com": 0.8,
    # Fuentes oficiales: sus subdominios (mintrab.gob.cl, tramitacion.senado.cl) heredan el puntaje.
    "gob.cl": 0.8,
    "senado.cl": 0.8,
    "camara.cl": 0.8,
    "bcn.cl": 0.8,
    "gob.mx": 0.8,
    "gob.ar": 0.8,
    "gov.co": 0.8,
    "gob.pe": 0.8,
    "who.int": 0.8,
    "paho.org": 0.8,
}


def dominio(url):
    host = (urlsplit(url).hostname or "").lower()
    if host.startswith("www."):
        padre = host[4:]
        nombre_padre = padre.removesuffix(".")
        # En www.ck o www.github.io, «www» identifica al propio registrante.
        if nombre_padre in SUFIJOS_OFICIALES or SUFIJOS_PUBLICOS.privatesuffix(nombre_padre):
            return padre
    return host


def conectar(ruta=None):
    import sqlite3

    conn = sqlite3.connect(ruta or DB)
    with conn:
        conn.execute(
            "CREATE TABLE IF NOT EXISTS fuentes (dominio TEXT PRIMARY KEY, prior REAL NOT NULL,"
            " puntaje REAL NOT NULL, apariciones INTEGER NOT NULL DEFAULT 0,"
            " aciertos INTEGER NOT NULL DEFAULT 0)"
        )
        conn.executemany(
            "INSERT OR IGNORE INTO fuentes (dominio, prior, puntaje) VALUES (?, ?, ?)",
            [(d, p, p) for d, p in SEMILLA.items()],
        )
    return conn


def candidatos(dom):
    """Devuelve el dominio y los padres que pueden transmitir su puntaje."""
    nombre = dom.removesuffix(".")
    partes = nombre.split(".")
    if len(partes) < 2 or not all(partes):
        return []

    sufijo = SUFIJOS_PUBLICOS.publicsuffix(nombre) or nombre
    cantidad = len(partes) - len(sufijo.split("."))
    if sufijo in SUFIJOS_OFICIALES:
        cantidad += 1

    # Una fila del sufijo público conserva su puntaje en búsquedas exactas.
    punto_final = dom[len(nombre):]
    return [".".join(partes[i:]) + punto_final for i in range(max(1, cantidad))]


def puntaje(conn, dom):
    """Puntaje del dominio o del padre más cercano (a.senado.cl → senado.cl)."""
    dominios = candidatos(dom)
    if not dominios:
        return PRIOR_DESCONOCIDO
    fila = conn.execute(
        f"SELECT puntaje FROM fuentes WHERE dominio IN ({','.join('?' * len(dominios))})"
        " ORDER BY length(dominio) DESC LIMIT 1",
        dominios,
    ).fetchone()
    return fila[0] if fila else PRIOR_DESCONOCIDO


def evaluar(conn, fuentes):
    """Agrega dominio y puntaje a cada fuente, decide el veredicto y aprende. Devuelve (veredicto, consenso)."""
    veredicto, consenso, votos = decidir(fuentes, lambda dom: puntaje(conn, dom))
    if votos:
        aprender(conn, votos, 1 if consenso > 0 else -1)
    return veredicto, consenso


def decidir(fuentes, obtener_puntaje):
    """Calcula el veredicto y devuelve los votos de los que corresponde aprender."""
    votos, vistos = [], set()
    for f in fuentes:
        f["dominio"] = dominio(f["url"])
        f["puntaje"] = round(obtener_puntaje(f["dominio"]), 2)
        # un voto por dominio: un medio con muchas notas no domina el consenso
        if f["dominio"] and f.get("postura") in SIGNO and f["dominio"] not in vistos:
            vistos.add(f["dominio"])
            votos.append(f)

    peso = sum(f["puntaje"] for f in votos)
    if peso < 1:
        return SIN_EVIDENCIA, 0.0, []
    s = sum(f["puntaje"] * SIGNO[f["postura"]] for f in votos) / peso
    veredicto = "Respaldada" if s >= 0.5 else "Desmentida" if s <= -0.5 else "En disputa"

    if veredicto == "En disputa" or not any(f["puntaje"] >= CONFIABLE for f in votos):
        votos = []
    return veredicto, round(s, 2), votos


def aprender(conn, votos, signo):
    with conn:
        for sql, parametros in cambios_aprendizaje(votos, signo):
            conn.execute(sql, parametros)


def calificar(resultado, obtener_puntaje):
    veredicto, consenso, votos = decidir(resultado["fuentes"], obtener_puntaje)
    resultado.update(veredicto=veredicto, consenso=consenso)
    return votos


def cambios_resultado(resultado, votos, reserva=None):
    """Prepara el aprendizaje y la publicación del resultado final en una transacción."""
    yield from cambios_aprendizaje(votos, 1 if resultado["consenso"] > 0 else -1, reserva)
    if reserva is not None:
        yield from cache_verificaciones.publicar(reserva, resultado)


def cambios_aprendizaje(votos, signo, reserva=None):
    # Una solicitud que perdió su reserva tampoco puede volver a actualizar los puntajes.
    condicion = "1" if reserva is None else cache_verificaciones.RESERVA_ACTIVA
    parametros_reserva = () if reserva is None else (reserva.clave, reserva.token)
    for f in votos:
        acierto = int(SIGNO[f["postura"]] == signo)
        # Un dominio nuevo parte con el puntaje heredado (del padre o 0.5).
        yield (
            f"INSERT OR IGNORE INTO fuentes (dominio, prior, puntaje) SELECT ?, ?, ? WHERE {condicion}",
            (f["dominio"], f["puntaje"], f["puntaje"], *parametros_reserva),
        )
        # SQLite evalúa las expresiones del UPDATE con los valores previos de la fila.
        yield (
            "UPDATE fuentes SET apariciones = apariciones + 1, aciertos = aciertos + ?,"
            f" puntaje = (aciertos + ? + ? * prior) / (apariciones + 1 + ?) WHERE dominio = ? AND {condicion}",
            (acierto, acierto, K, K, f["dominio"], *parametros_reserva),
        )


CONSULTA_RANKING = (
    "SELECT dominio, puntaje, apariciones, aciertos FROM fuentes"
    " ORDER BY puntaje DESC, apariciones DESC LIMIT ?"
)


def ranking(conn, limite=50):
    return formatear_ranking(conn.execute(CONSULTA_RANKING, (limite,)))


def formatear_ranking(filas):
    return [
        {"dominio": d, "puntaje": round(p, 2), "apariciones": a, "aciertos": c}
        for d, p, a, c in filas
    ]
