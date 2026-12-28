# MAF — Mejor Asegurar Fuentes

Comparte el link o la imagen de una noticia y MAF busca fuentes (vía la Agent API de Perplexity) que la respalden o la desmientan. El veredicto lo decide MAF con su propio puntaje de confiabilidad por dominio, que parte de una semilla de verificadores y se ajusta con cada verificación.

```powershell
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
copy .env.example .env   # luego pega tu token en PERPLEXITY_API_KEY
.venv\Scripts\python -m uvicorn app:app --reload
```

Abre http://127.0.0.1:8000. Tests: `.venv\Scripts\python -m pytest`.

- `fuentes.py`: semilla, consenso ponderado y aprendizaje de puntajes (SQLite `maf.db`).
- `verificador.py`: llamada a Perplexity; descarta fuentes que no vinieron de la búsqueda real.

## Verificar una publicación de Instagram

Pega el enlace directo de una publicación (`/p/…`) o reel (`/reel/…`) y elige
**Leer publicación**. Si MAF no logra leer la afirmación, añade el texto, una
captura o una transcripción. Si Instagram compartió un enlace abreviado,
ábrelo y copia la dirección de la publicación.

Revisa la afirmación y elige **Buscar fuentes**. El resultado indica si el
material vino del enlace, si lo aportaste o si editaste la afirmación. Una
captura o transcripción permite comprobar lo que dice sin confirmar quién
publicó el contenido. La cobertura de lectura automática depende de lo que
Perplexity pueda recuperar.

MAF guarda el resultado de cada enlace durante una hora. Si vuelves a verificar la
misma URL en ese plazo, reutiliza el veredicto y las fuentes consultadas. La caché
se guarda en SQLite con Uvicorn y en D1 con Cloudflare Workers. Para Instagram,
el resultado también depende de la afirmación que se confirmó.

Cada verificación nueva comienza con `effort: low`. MAF consulta con `medium` una
sola vez si el primer veredicto es «Sin evidencia suficiente». Si la segunda
consulta falla, devuelve el resultado de `low`.

## Desarrollo en Cloudflare Workers

Para probar el Worker localmente, usa Node.js y `uv`. El entorno usa D1 para persistir
los puntajes. La primera migración carga la semilla en D1. La instalación local con
Uvicorn sigue usando `maf.db`.

`pywrangler` 1.17.10 toma las dependencias de `pyproject.toml` y rechaza la presencia
de `requirements.txt` al iniciar el Worker. Ejecuta estos comandos desde una copia
local del proyecto que conserve `pyproject.toml` y `pylock.toml` y omita
`requirements.txt`, que usa la instalación de FastAPI.

```powershell
uvx --from workers-py==1.17.10 pywrangler d1 migrations apply FUENTES --local
uvx --from workers-py==1.17.10 pywrangler dev
```

Abre http://127.0.0.1:8787. Para hacer verificaciones reales desde el Worker local,
guarda `PERPLEXITY_API_KEY` en `.dev.vars`. En Cloudflare, configúrala como secreto del Worker.

El Worker admite aproximadamente cinco solicitudes por IP cada 60 segundos en
cada ubicación de Cloudflare. Ajusta `simple.limit` y `simple.period` en `wrangler.toml`.
En Instagram, la lectura y la confirmación consumen una solicitud cada una.
Una solicitud rechazada recibe `429` antes de contactar a Perplexity.
