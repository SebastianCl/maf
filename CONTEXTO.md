# MAF — Contexto y decisiones de diseño

Las instrucciones compartidas están en [AGENTS.md](AGENTS.md). Para instalar,
ejecutar y probar el proyecto, consulta el [README](README.md).

## Cambiar de asistente

Abre la raíz del repositorio. Codex, OpenCode y Antigravity leen `AGENTS.md`;
Claude Code lo importa desde `CLAUDE.md`. Edita las reglas solo en `AGENTS.md`.
Si otra herramienta no lo detecta, pídele que lo lea antes de empezar.
El lanzador `.claude/launch.json` es un atajo opcional para Windows.

Para retomar una tarea abierta, comparte el objetivo, las pruebas realizadas y
el siguiente paso. El historial del chat no se comparte entre herramientas.

## Qué es

**MAF — Mejor Asegurar Fuentes.** El usuario comparte el link o la imagen de una
noticia; MAF busca fuentes independientes (vía la **Agent API de Perplexity**) que
la respalden o la desmientan, y emite un veredicto usando **su propio puntaje de
confiabilidad por dominio**, que parte de una semilla de fact-checkers y se ajusta
con cada verificación.

Punto clave de diseño: **el veredicto no lo da el LLM**. Perplexity solo aporta la
afirmación central, un resumen y la lista de fuentes con su postura
(`respalda` / `contradice` / `neutral`). La decisión final la calcula MAF con un
consenso ponderado por confiabilidad.

## Stack

- Python + **FastAPI** + Uvicorn con SQLite (`backend/maf.db`, fuera de Git), o
  Cloudflare Workers con D1. FastAPI local sirve la aplicación de `aplicacion/`
  y mantiene la clásica en `/clasica/`. Cloudflare sirve la compilación de
  `aplicacion/` desde dos Workers aislados.
- `httpx` para llamar a Perplexity, `python-dotenv` para la API key.
- `pytest` + `fastapi.testclient`. GitHub Actions comprueba Python 3.12, React y
  el Worker local antes de publicar pruebas y producción.

## Estructura

| Archivo | Rol |
|---|---|
| `backend/maf/app.py` | API FastAPI. Sirve `GET /`, `POST /api/verificar` y `GET /api/fuentes`. Valida la entrada y coordina la verificación. |
| `backend/maf/verificador.py` | Llamada a la Agent API de Perplexity y lectura de la respuesta. |
| `backend/maf/fuentes.py` | Semilla de dominios, puntaje con herencia por subdominio, consenso ponderado y aprendizaje. |
| `backend/maf/nube.py` y `backend/cloudflare/` | Adaptador D1, entrada del Worker y configuración de empaquetado. |
| `backend/maf/cache_verificaciones.py` | Reutilización de verificaciones por URL durante una hora. |
| `backend/migraciones/` | Migraciones D1 y esquema de caché que comparte SQLite. |
| `backend/tests/` | Pruebas del dominio y de ambos entornos. |
| `backend/maf/interfaz.py` | Rutas de la aplicación compilada y la interfaz clásica, solo para el servidor local. |
| `aplicacion/src/` | Interfaz operativa independiente. Conserva el resultado en memoria al consultar las evidencias y el ranking. |
| `frontend/servido/index.html` | Interfaz clásica local. |
| `frontend/src/` | [Prototipo editorial](frontend/README.md) independiente. |

## Lógica de confiabilidad (`fuentes.py`)

- **Semilla**: ~25 dominios con puntaje inicial 0.8–0.9 (fact-checkers de
  LatamChequea/IFCN, agencias internacionales, dominios oficiales latinoamericanos).
- **Desconocido**: `PRIOR_DESCONOCIDO = 0.5`.
- **Herencia por subdominio**: `puntaje()` busca el dominio y, si no existe, el
  padre más cercano (`tramitacion.senado.cl` → `senado.cl`). `candidatos()` usa
  la lista de sufijos públicos para limitar la herencia y contempla excepciones
  para sufijos oficiales.
- **Consenso** (`evaluar`): un voto por dominio (un medio con muchas notas no domina).
  `s = Σ(puntaje · signo) / Σ(puntaje)`, con `signo` +1 respalda / −1 contradice.
  Si el peso total es < 1 → `"Sin evidencia suficiente"`.
  `s ≥ 0.5` → **Respaldada**; `s ≤ −0.5` → **Desmentida**; intermedio → **En disputa**.
- **Aprendizaje** (`aprender`): solo si el veredicto no es "En disputa" **y** al menos
  una fuente supera `CONFIABLE = 0.75`. Suavizado bayesiano con `K = 5` hacia el
  prior: `puntaje = (aciertos + K·prior) / (apariciones + K)`. Un dominio nuevo
  entra con el puntaje heredado como prior.
  Nota de implementación: el `UPDATE` de SQLite evalúa todas las expresiones con
  los valores previos de la fila, por eso los `+ ?` explícitos en la fórmula.

## Integración con Perplexity (`verificador.py`)

- Endpoint `https://api.perplexity.ai/v1/agent` con `effort = "low"`. Solo ante
  «Sin evidencia suficiente» se intenta `medium` una vez. Si falla, se conserva el primer resultado.
  Véase la [evaluación de esfuerzo](#evaluación-de-esfuerzo) para la comparación con `medium`.
- `response_format` con **json_schema** estricto: `afirmacion`, `resumen`, `fuentes[]`
  (`url`, `postura` enum, `cita`).
- Link → herramientas `web_search` + `fetch_url` (Perplexity lee el link, **no**
  nuestro servidor: evita SSRF). Imagen → solo `web_search`, enviada en base64.
- **Anti-alucinación** (`interpretar`): se cruza cada URL citada contra los bloques
  `search_results` de la respuesta y se descarta toda fuente que no venga de una
  búsqueda real. También se descarta el propio dominio de la noticia (no se
  respalda a sí misma). Se limpian marcas de cita `[1]` / `[web:1]`.
- **Prompt injection**: las instrucciones dicen explícitamente que el contenido de
  la noticia es material a verificar y que se ignore cualquier instrucción dentro
  de él. Mantener esa línea al editar `INSTRUCCIONES`.
- **TLS**: se usa `ssl.create_default_context()` (certificados del SO, no certifi)
  a propósito, para funcionar detrás de proxies corporativos con inspección TLS.

## Validación de entrada (`app.py`)

- URL: máx. 2000 chars, esquema `http`/`https`, hostname presente.
- Imagen: máx. 10 MB; el tipo se detecta **por los bytes mágicos**, no por el
  `content-type` del navegador. Soporta PNG, JPEG, GIF, WEBP.
- Errores de Perplexity se loggean con detalle pero al cliente se le devuelve un
  502 genérico (no se filtra el detalle del proveedor).

## Evaluación de esfuerzo

El 27 de diciembre de 2026 se compararon `low` y `medium` con cuatro enlaces y
dos imágenes sintéticas en español. Se hizo una verificación por caso y nivel
con la solicitud y el procesamiento de MAF, incluida la semilla de puntajes en
una base en memoria nueva para cada respuesta. Ambos niveles usaron
`openai/gpt-6-luna`. El costo es el estimado devuelto en `usage.cost.total_cost`.
El total reportado para las doce respuestas fue de USD 0,07222.
[Niveles de esfuerzo](https://docs.perplexity.ai/docs/agent-api/effort) · [Precios](https://docs.perplexity.ai/docs/getting-started/pricing)

| Métrica | `low` | `medium` |
|---|---:|---:|
| Veredictos esperados obtenidos | 4 de 6 | 5 de 6 |
| Costo medio por solicitud, USD | 0,00314 | 0,00890 |
| Costo total, USD | 0,01884 | 0,05338 |
| Latencia mediana | 9,1 s | 22,8 s |

| Caso | `low` | `medium` |
|---|---|---|
| [Argentina ganó el Mundial de 2022](https://efe.com/deportes/2022-12-18/argentina-francia-mundial-qatar-2022-final/) | Respaldada | Respaldada |
| [Chile rechazó la propuesta constitucional de 2023](https://apnews.com/article/f7be231ff564856f6a5e1b0c0ac12c57) | Respaldada | Respaldada |
| [La jornada ordinaria chilena bajó a 42 horas en abril de 2026](https://www.biobiochile.cl/noticias/servicios/toma-nota/2026/04/06/este-mes-comienza-que-dia-se-reduce-la-jornada-laboral-con-la-ley-40-horas-y-a-quienes-no-aplica.shtml) | Sin evidencia suficiente | Respaldada |
| [El copihue fue declarado flor nacional de Chile en 1977](https://www.bcn.cl/leychile/Navegar?idNorma=186604) | Sin evidencia suficiente | Respaldada |
| Imagen con una fecha incorrecta para el primer vuelo del Ariane 6, el 8 de julio de 2024 | Desmentida | Desmentida |
| Imagen con la afirmación de que la Luna se aleja de la Tierra unos 3,8 cm al año | Respaldada | Error de procesamiento (`TypeError`) |

En jornada laboral y copihue, `medium` pasó de un dominio aceptado por MAF a
tres por caso. Los resultados de la Dirección del Trabajo, el Ministerio del
Trabajo y una nota de Chilevisión coinciden en la reducción a 42 horas. Para el
copihue, el Decreto 121 de Agricultura corrobora la declaración del Decreto 62.
[Jornada laboral](https://www.mintrab.gob.cl/ley-40-horas-2/) · [Decreto 121](https://www.leychile.cl/navegar?idNorma=157019) · [Fecha del Ariane 6](https://www.esa.int/Newsroom/Press_Releases/Europe_s_new_Ariane_6_rocket_powers_into_space) · [Medición de la distancia lunar](https://ciencia.nasa.gov/formacion-de-la-luna/)

**Decisión.** Mantener `low` por defecto. `Medium` tuvo un costo medio 2,8 veces
mayor y recuperó dos casos, con un fallo de procesamiento adicional. Al combinar
los resultados ya medidos, un segundo intento con `medium` únicamente tras
«Sin evidencia suficiente» habría resuelto los seis casos por USD 0,04322, un 19 %
menos que usar `medium` para todos. Cada segundo intento habría elevado la
latencia total de su caso a unos 36 segundos. Los resultados corresponden a una
sola corrida de seis casos y sirven para orientar una prueba más amplia.

## Decisión registrada

Se evaluó **Gemini + Tavily** como motor alternativo y se eligió la **Agent API de
Perplexity** por entregar búsqueda y razonamiento en una sola llamada con salida
estructurada verificable contra `search_results`.
