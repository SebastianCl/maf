# MAF — Mejor Asegurar Fuentes
Comparte el link o la imagen de una noticia y MAF busca fuentes (vía la Agent API de Perplexity) que la respalden o la desmientan. El veredicto lo decide MAF con su propio puntaje de confiabilidad por dominio, que parte de una semilla de verificadores y se ajusta con cada verificación.

## Cómo abrir MAF en Windows

1. Abre el Explorador de archivos con **Windows + E**.
2. Pega `C:\Dev\Personal\maf` en la barra de direcciones y pulsa **Enter**. Es la carpeta que contiene este README y las carpetas `aplicacion`, `backend` y `frontend`.
3. Haz doble clic en **`Iniciar-MAF.cmd`**. Si Windows oculta las extensiones, verás **Iniciar-MAF**.
4. Deja abierta la ventana de la consola. Cuando MAF esté lista se abrirá el navegador. Si no se abre, entra en **http://127.0.0.1:8000/**.

**Para detener MAF**, pulsa **Ctrl + C** en la ventana donde se inició. Cerrar la pestaña del navegador deja el servidor en marcha. Para volver a usar MAF, haz doble clic en el mismo archivo.

### Si prefieres usar una terminal

Elige **una** de estas opciones. Puedes ejecutar el comando desde cualquier carpeta en este equipo.

**PowerShell**

```powershell
& "C:\Dev\Personal\maf\Iniciar-MAF.cmd"
```

**Git Bash para Windows**

```bash
bash /c/Dev/Personal/maf/iniciar-maf.sh
```

Si guardaste el proyecto en otra ubicación, sustituye la ruta por la de tu copia. El archivo de doble clic funciona también al mover la carpeta.

### Primera vez en un equipo nuevo

Instala [Git para Windows](https://git-scm.com/download/win) con Git Bash, Python 3.12 con el lanzador `py` y Node.js 22.13 con npm 10.9 o versiones compatibles. Después abre **Iniciar-MAF.cmd**. El script prepara el entorno de Python, instala las dependencias y compila la interfaz cuando hace falta. El primer inicio necesita Internet y puede tardar unos minutos.

Si falta el archivo de configuración y la clave no está en el entorno, se abrirá el Bloc de notas. Escribe tu clave después de `PERPLEXITY_API_KEY=`, guarda con **Ctrl + S** y cierra el Bloc de notas. Si ya tienes una configuración en `backend/.env` o `.env`, el lanzador la conserva. Las consultas nuevas a Perplexity consumen saldo.

### Si algo falla

- **La ventana muestra un error de Python, Git o npm.** Instala el programa indicado, cierra la ventana y vuelve a abrir el lanzador.
- **El puerto 8000 está ocupado.** Si MAF ya está abierta, el lanzador la reutiliza. Si otra aplicación usa el puerto, abre Git Bash y ejecuta `MAF_PUERTO=8001 bash /c/Dev/Personal/maf/iniciar-maf.sh`.
- **MAF abre pero no verifica noticias.** Comprueba Internet y la clave en `backend/.env` o, si ese archivo no existe, en `.env`. Reinicia MAF después de cambiar la clave.

## Uso y datos locales

Abre [MAF](http://127.0.0.1:8000/) para verificar enlaces, capturas o publicaciones
de Instagram. Puedes explorar las fuentes, consultar el ranking, descargar una
ficha o copiar el texto con los enlaces. En **Mis verificaciones** puedes abrir
los análisis vistos en este navegador, incluso después de recargar la página.
Cada enlace web tiene una fila y los análisis anteriores se pueden abrir por
fecha. El historial empieza a llenarse al usar la función y guarda el resultado
de las capturas sin guardar los archivos. Cancelar la espera en el navegador
puede dejar una consulta en curso en el servidor.

En la aplicación React, MAF guarda en SQLite el último análisis de cada enlace
web y lo reutiliza sin vencimiento automático. **Verificar de nuevo** consulta
evidencia actual y conserva el último análisis si falla. Cada enlace puede
aportar al ranking una vez desde que se registra con este sistema.

La [interfaz clásica](http://127.0.0.1:8000/clasica/) sigue disponible incluso
sin compilar React. El [prototipo](frontend/README.md) conserva su propia
demostración y galería. El Worker sigue usando la interfaz clásica.

SQLite usa `backend/maf.db`. Si ya tienes `maf.db` o `.env` en la raíz, MAF
seguirá usando cada archivo anterior mientras no exista su equivalente en
`backend/`. Puedes moverlos a `backend/` con Uvicorn detenido. Si SQLite dejó
archivos auxiliares `maf.db-wal`, `maf.db-shm` o `maf.db-journal`, muévelos
junto a la base.

## Desarrollo y pruebas

Los siguientes pasos son opcionales. Para ejecutar los comandos manualmente, abre PowerShell y sitúate en la carpeta del proyecto. Si el lanzador está activo, detenlo primero con **Ctrl + C**.

```powershell
Set-Location "C:\Dev\Personal\maf"
py -3.12 -m venv .venv
.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
npm.cmd --prefix aplicacion ci
npm.cmd --prefix aplicacion run build
.venv\Scripts\python.exe -m uvicorn --app-dir backend maf.app:app --reload
```

El último comando mantiene la consola ocupada. Para ejecutar las pruebas o iniciar Vite, abre otra ventana de PowerShell y ejecuta `Set-Location "C:\Dev\Personal\maf"`.

Con FastAPI en el puerto 8000, `npm.cmd --prefix aplicacion run dev` inicia
Vite en el puerto 5174 y reenvía las llamadas de `/api/` al backend real.
Después de cambiar la interfaz, vuelve a compilarla para verla desde FastAPI.
No edites `aplicacion/dist/`.

Para probar desde la raíz con Chrome o Edge instalado, ejecuta:

```powershell
.venv\Scripts\python -m pytest backend/tests
npm.cmd --prefix aplicacion run build
npm.cmd --prefix aplicacion test
```

Las pruebas de navegador inician un servidor aislado en un puerto libre, con
SQLite temporal y respuestas simuladas de Perplexity. Para Edge configura
`$env:MAF_BROWSER = "msedge"` antes de ejecutar las pruebas.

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

MAF guarda durante una hora el resultado de la búsqueda de fuentes para una
publicación de Instagram y su afirmación confirmada. La lectura inicial de la
publicación y la confirmación siguen siendo pasos distintos. La interfaz clásica
también reutiliza durante una hora los enlaces web repetidos. Esta caché se
guarda en SQLite con Uvicorn y en D1 con Cloudflare Workers.

Cada verificación nueva comienza con `effort: low`. MAF consulta con `medium` una
sola vez si el primer veredicto es «Sin evidencia suficiente». Si la segunda
consulta falla, devuelve el resultado de `low`.

## Desarrollo en Cloudflare Workers

Para probar el Worker localmente, usa Node.js 22 y `uv`. Compila primero React
con `npm ci --prefix aplicacion` y `npm run build --prefix aplicacion` desde la
raíz. El Worker usa D1 y carga la semilla desde `backend/migraciones/`. `backend/cloudflare/` contiene
`wrangler.toml`, el manifiesto de dependencias que lee `pywrangler` 1.17.10 y
el script de empaquetado. Ejecuta desde la raíz:

```powershell
cd backend/cloudflare
npm ci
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

## Publicación en Cloudflare

`maf-pruebas` y `maf` son Workers públicos en `workers.dev`, con bases D1
independientes y la misma semilla inicial. Ambos sirven la aplicación React de
`aplicacion/`; el prototipo de `frontend/src/` sigue siendo independiente.

La rama `main` ejecuta las pruebas de Python, React y el Worker local. Si pasan,
GitHub Actions migra y publica primero `maf-pruebas`, comprueba la portada,
recursos, ranking y validación de la API, y después repite los pasos en `maf`.
Configura `CLOUDFLARE_API_TOKEN` como secreto del repositorio con permisos de
escritura para Workers, D1 y despliegue de recursos estáticos de esta cuenta.
Configura `PERPLEXITY_API_KEY` como secreto de cada Worker; no va en GitHub ni en
`wrangler.toml`. Para preparar los entornos manualmente desde
`backend/cloudflare/`:

```powershell
uvx --from workers-py==1.17.10 pywrangler d1 migrations apply FUENTES --remote --env pruebas
uvx --from workers-py==1.17.10 pywrangler deploy --env pruebas
uvx --from workers-py==1.17.10 pywrangler secret put PERPLEXITY_API_KEY --env pruebas
node comprobar-despliegue.mjs https://maf-pruebas.cardonaloaizasebastian112.workers.dev
```

Tras comprobar pruebas, usa los mismos comandos sin `--env pruebas` para
producción, con `https://maf.cardonaloaizasebastian112.workers.dev`. No se
importan datos de SQLite: cada D1 empieza con las migraciones y la semilla.

El Worker cuenta en D1 cada intento de consulta a Perplexity, incluidos los
segundos intentos y la lectura de Instagram. El flujo horario
`aviso-volumen.yml` abre un issue si producción supera 100 intentos en un día
UTC. Los resultados reutilizados no incrementan este contador. El aviso
requiere el secreto de Cloudflare y permiso para crear issues. Si falla la
comprobación pública, la publicación se detiene y se abre un issue con el
registro de Actions; revisa el fallo y decide la reversión desde el historial
de versiones del Worker.
