"""Puntaje propio de MAFE: confiabilidad por dominio, guardada en SQLite."""
import sqlite3
from pathlib import Path
from urllib.parse import urlsplit

DB = Path(__file__).parent / "mafe.db"
PRIOR_DESCONOCIDO = 0.5
K = 5  # peso de la semilla en el suavizado: con pocos datos el puntaje no se aleja del prior
CONFIABLE = 0.75  # solo se aprende si al menos una fuente supera este puntaje
SIGNO = {"respalda": 1, "contradice": -1}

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
    return host.removeprefix("www.")


def conectar(ruta=None):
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


def puntaje(conn, dom):
    """Puntaje del dominio o, si no existe, del dominio padre más cercano (a.senado.cl → senado.cl)."""
    partes = dom.split(".")
    # shortcut: no conoce sufijos públicos de 2 niveles (co.uk); un seed "com.ar" afectaría a todos.
    candidatos = [".".join(partes[i:]) for i in range(len(partes) - 1)]
    if not candidatos:
        return PRIOR_DESCONOCIDO
    fila = conn.execute(
        f"SELECT puntaje FROM fuentes WHERE dominio IN ({','.join('?' * len(candidatos))})"
        " ORDER BY length(dominio) DESC LIMIT 1",
        candidatos,
    ).fetchone()
    return fila[0] if fila else PRIOR_DESCONOCIDO


def evaluar(conn, fuentes):
    """Agrega dominio y puntaje a cada fuente, decide el veredicto y aprende. Devuelve (veredicto, consenso)."""
    votos, vistos = [], set()
    for f in fuentes:
        f["dominio"] = dominio(f["url"])
        f["puntaje"] = round(puntaje(conn, f["dominio"]), 2)
        # un voto por dominio: un medio con muchas notas no domina el consenso
        if f["dominio"] and f.get("postura") in SIGNO and f["dominio"] not in vistos:
            vistos.add(f["dominio"])
            votos.append(f)

    peso = sum(f["puntaje"] for f in votos)
    if peso < 1:
        return "Sin evidencia suficiente", 0.0
    s = sum(f["puntaje"] * SIGNO[f["postura"]] for f in votos) / peso
    veredicto = "Respaldada" if s >= 0.5 else "Desmentida" if s <= -0.5 else "En disputa"

    if veredicto != "En disputa" and any(f["puntaje"] >= CONFIABLE for f in votos):
        aprender(conn, votos, 1 if s > 0 else -1)
    return veredicto, round(s, 2)


def aprender(conn, votos, signo):
    with conn:
        for f in votos:
            acierto = int(SIGNO[f["postura"]] == signo)
            # un dominio nuevo parte con el puntaje heredado (del padre o 0.5)
            conn.execute(
                "INSERT OR IGNORE INTO fuentes (dominio, prior, puntaje) VALUES (?, ?, ?)",
                (f["dominio"], f["puntaje"], f["puntaje"]),
            )
            # En UPDATE, SQLite evalúa todas las expresiones con los valores previos de la fila.
            conn.execute(
                "UPDATE fuentes SET apariciones = apariciones + 1, aciertos = aciertos + ?,"
                " puntaje = (aciertos + ? + ? * prior) / (apariciones + 1 + ?) WHERE dominio = ?",
                (acierto, acierto, K, K, f["dominio"]),
            )


def ranking(conn, limite=50):
    filas = conn.execute(
        "SELECT dominio, puntaje, apariciones, aciertos FROM fuentes"
        " ORDER BY puntaje DESC, apariciones DESC LIMIT ?",
        (limite,),
    ).fetchall()
    return [
        {"dominio": d, "puntaje": round(p, 2), "apariciones": a, "aciertos": c}
        for d, p, a, c in filas
    ]
