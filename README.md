# MAF — Mejor Asegurar Fuentes
Comparte el link o la imagen de una noticia y MAF busca fuentes (vía la Agent API de Perplexity) que la respalden o la desmientan. El veredicto lo decide MAF con su propio puntaje de confiabilidad por dominio, que parte de una semilla de verificadores y se ajusta con cada verificación.

## Backend con FastAPI

Desde la raíz del repositorio, con Python 3.12:

```powershell
python -m venv .venv
.venv\Scripts\python -m pip install -r backend/requirements.txt
Copy-Item backend/.env.example backend/.env   # luego pega tu token en PERPLEXITY_API_KEY
.venv\Scripts\python -m uvicorn --app-dir backend maf.app:app --reload
```

Abre http://127.0.0.1:8000. La aplicación sirve
`frontend/servido/index.html`. El [prototipo React](frontend/README.md) se ejecuta
desde `frontend/`.

SQLite usa `backend/maf.db`. Si ya tienes `maf.db` o `.env` en la raíz, MAF
seguirá usando cada archivo anterior mientras no exista su equivalente en
`backend/`. Puedes moverlos a `backend/` con Uvicorn detenido. Si SQLite dejó
archivos auxiliares `maf.db-wal`, `maf.db-shm` o `maf.db-journal`, muévelos
junto a la base.

Para ejecutar las pruebas desde la raíz:

```powershell
.venv\Scripts\python -m pytest
```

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

Para probar el Worker localmente, usa Node.js y `uv`. El Worker usa D1 y carga
la semilla desde `backend/migraciones/`. `backend/cloudflare/` contiene
`wrangler.toml`, el manifiesto de dependencias que lee `pywrangler` 1.17.10 y
el script de empaquetado. Ejecuta desde la raíz:

```powershell
cd backend/cloudflare
uvx --from workers-py==1.17.10 pywrangler d1 migrations apply FUENTES --local
uvx --from workers-py==1.17.10 pywrangler dev
```

Si ya tenías datos locales de D1, añade `--persist-to` con la ruta de su
directorio de estado a ambos comandos. Para reutilizar el estado por defecto
del proyecto anterior, usa `--persist-to ../../.wrangler/state` desde
`backend/cloudflare/`. Si antes elegiste otro directorio, apunta a ese mismo.
[Persistencia local en Wrangler](https://developers.cloudflare.com/workers/local-development/local-data/).

Abre http://127.0.0.1:8787. Para hacer verificaciones reales desde el Worker local,
guarda `PERPLEXITY_API_KEY` en `backend/cloudflare/.dev.vars`. Si ya tienes
`.dev.vars` en la raíz, muévelo a esa carpeta. En Cloudflare, configura la clave
como secreto del Worker.

El Worker admite aproximadamente cinco solicitudes por IP cada 60 segundos en
cada ubicación de Cloudflare. Ajusta `simple.limit` y `simple.period` en
`backend/cloudflare/wrangler.toml`.
En Instagram, la lectura y la confirmación consumen una solicitud cada una.
Una solicitud rechazada recibe `429` antes de contactar a Perplexity.
