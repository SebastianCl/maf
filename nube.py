"""Servicios de Cloudflare que usa MAF cuando corre en un Worker."""
import json

import fuentes
import verificador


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


async def verificar(clave, url=None, imagen=None, mime=None, *, esfuerzo=verificador.ESFUERZO):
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
            body=json.dumps(verificador.solicitud(url, imagen, mime, esfuerzo=esfuerzo)),
            redirect="manual",
            signal=AbortSignal.timeout(180_000),
        )
        if not respuesta.ok:
            raise verificador.ErrorVerificacion(f"Perplexity respondió {respuesta.status}")
        return verificador.interpretar(await respuesta.json(), url)
    except (JsException, OSError, ValueError, KeyError, TypeError) as e:
        raise verificador.ErrorVerificacion(f"Respuesta inválida de Perplexity: {e!r}") from e
