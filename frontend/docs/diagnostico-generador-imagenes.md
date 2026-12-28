# Generador de imágenes: comparar OpenCode y Codex de escritorio

**Estado:** Codex de escritorio pasó A y B en Windows y permite continuar el diseño. En OpenCode queda pendiente ejecutar A y B en Linux tras el error inicial `Invalid credential`. Siguen abiertas las hipótesis de integración del agente, sesión del proveedor y manejo de referencias.

## Instrucción para pegar en Codex

Abre la raíz de `maf` en Codex de escritorio y pega este mensaje:

> Lee `AGENTS.md` y `frontend/docs/diagnostico-generador-imagenes.md`. Ejecuta las pruebas A y B de la guía con tu herramienta nativa de imágenes, respetando los criterios de parada. Usa `codex` como cliente. No sustituyas el generador por SVG, código, llamadas directas a una API ni imágenes existentes. Si no tienes la herramienta, indícalo. Verifica los archivos resultantes, añade tus resultados a la tabla de la guía y explica qué hipótesis siguen abiertas. No modifiques la aplicación, las ilustraciones originales ni la configuración de autenticación. No leas ni muestres secretos.

## Evidencia inicial

- OpenCode v2.5.1 en Linux, repositorio bajo `/mnt/c/`. `opencode service status` informó una dirección local. Esto no valida la autenticación del generador.
- El último trabajo de `generate_image` se inició con `opencode/muse-image-2.0` y terminó con `Invalid credential`. No se recibió un código HTTP ni se identificó qué componente rechazó la credencial. El chat sí funcionaba.
- Se solicitaron cinco escenas en una lámina usando `frontend/src/assets/maf-libreta.webp` y `frontend/.review/reportera-escenas.png`. La segunda referencia es local y no viaja con Git. Las composiciones SVG existentes no cuentan como generaciones exitosas.

## Prueba controlada

Ejecuta primero en Codex y después en OpenCode, en un intervalo corto y sin cambiar la configuración entre pruebas. En OpenCode pega la misma instrucción sustituyendo `codex` por `opencode`. Usa la misma red y cuenta si están disponibles. Anota si un cliente usa Windows y el otro Linux/WSL. No copies credenciales entre entornos.

1. Registra versión, entorno, herramienta, proveedor y modelo **de imagen** visibles. Si un dato no se muestra, escribe «desconocido». Si no hay herramienta de imágenes, registra «no disponible» y detente.
2. Solicita una imagen por prueba. Guarda cada resultado nuevo en `frontend/.review/diagnostico/<cliente>-<prueba>.<extensión real>`. Si ya existe, añade un sufijo. Espera el resultado final: un identificador de trabajo no basta. Abre la imagen y anota dimensiones y formato. Si solo aparece en la interfaz, registra «generada, sin archivo local» y separa el problema de guardado.
3. **A · Solo texto.** Sin adjuntos ni contexto visual adicional:

   > Genera una imagen cuadrada de una lupa turquesa bordada con hilo grueso sobre tela morada lisa. Sin letras ni personajes.

   Si falla la autenticación, detente en ese cliente. Ya se reprodujo el fallo sin archivos. Si aparece otro error, registra la etapa y resuélvelo antes de B.

4. **B · Una referencia.** Adjunta [maf.png](design/personaje/maf.png), PNG RGBA de 832 × 1248 incluido en Git. Comprueba que la herramienta recibió la imagen, no solo su ruta. Si no admite adjuntos, registra esa limitación.

   > Conserva el rostro, el tocado, los colores y el bordado de la reportera de referencia. Muéstrala de frente sosteniendo una lupa turquesa sobre tela morada lisa. Expresión neutral, composición cuadrada, sin letras.

5. **Solo si A y B funcionan en ambos clientes:** para aislar el caso inicial, repite B primero con el WebP de la evidencia inicial en lugar del PNG y luego añade la lámina local como segunda referencia. Conserva el texto. Si falta la lámina, anótalo y omite ese paso. No cambies formato, cantidad de adjuntos y texto a la vez.

## Registro

Añade filas sin borrar intentos anteriores. Anota fecha y hora con zona horaria. No incluyas identificadores de cuenta, tokens, cabeceras ni registros completos.

| Fecha y hora | Cliente / versión / entorno | Herramienta y modelo de imagen | Prueba | Resultado final o error exacto | Archivo y dimensiones |
| --- | --- | --- | --- | --- | --- |
| Sesión inicial | OpenCode 2.5.1 / Linux | `generate_image` · `opencode/muse-image-2.0` | Dos referencias | `Invalid credential` | Sin imagen |
| 2026-12-28 01:15:20 UTC−05:00 | codex / versión desconocida / Windows | `image_gen` · proveedor y modelo desconocidos | A · Solo texto | Generada y verificada, sin adjuntos | `frontend/.review/diagnostico/codex-a.png` · PNG 1254 × 1254 |
| 2026-12-28 01:15:56 UTC−05:00 | codex / versión desconocida / Windows | `image_gen` · proveedor y modelo desconocidos | B · Una referencia | Generada y verificada con `maf.png` adjunto | `frontend/.review/diagnostico/codex-b.png` · PNG 1254 × 1254 |

En B se adjuntó el PNG de 832 × 1248 mediante `referenced_image_paths`. El resultado conserva detalles ausentes del texto, como la libreta con espiral turquesa y el lazo azul. Ambos archivos son locales y Git los ignora. Las pruebas con WebP y dos referencias quedan pendientes hasta que OpenCode pase A y B.

## Interpretación y corrección

| Resultado | Siguiente paso |
| --- | --- |
| Codex pasa A y OpenCode falla A | Revisar primero la conexión del proveedor de imágenes de OpenCode. Si difieren proveedor, modelo, cuenta o entorno, todavía no se ha aislado el *harness*. |
| Ambos fallan A | Comparar errores y comprobar acceso a imágenes en cada proveedor. Solo investigar una causa común si comparten servicio o cuenta. |
| A pasa y B falla | Revisar si el cliente adjuntó el PNG y si el proveedor admite edición con referencias. Si devuelve `Invalid credential`, comprobar también la autenticación de la ruta de edición. |
| A y B pasan en ambos | El fallo inicial no se reprodujo en el caso mínimo. Comparar WebP y múltiples adjuntos antes de cerrar el diagnóstico. |
| Codex no ofrece la herramienta | La comparación queda inconclusa. Comprobar las capacidades de la versión y sesión abiertas. |

### Si falla OpenCode

1. En el entorno donde corre OpenCode, comprueba `opencode --version`, `opencode service status` y `opencode api get /api/info`. El último comando puede iniciar el servicio. Registra solo versión y estado.
2. Si la versión lo admite, abre `opencode --standalone` desde la misma raíz y repite la primera prueba fallida con el mismo proveedor y modelo. Si solo funciona en modo independiente, revisa el entorno y la sesión del servicio compartido. El servicio no necesariamente hereda las variables de la terminal.
3. Identifica la conexión que proporciona **imágenes**. Si requiere iniciar sesión, renuévala desde la interfaz oficial del proveedor y repite únicamente la prueba fallida. Registra el antes y el después. No cambies las claves de Perplexity de MAF ni edites `.env`, `.dev.vars` o la base de datos de OpenCode.
4. Si persiste, revisa localmente `~/.local/share/opencode/log/opencode.log` en la hora del intento, buscando `role=server`. Para soporte, resume la etapa, el error depurado, la versión y si se reproduce en modo independiente. No publiques el registro completo.

**Criterio de cierre:** distinguir «Codex permite continuar» de «OpenCode recuperado». Para confirmar la recuperación, OpenCode debe generar una imagen nueva con las referencias del caso inicial. Si no puede repetirse ese caso, indica exactamente qué prueba pasó y qué falta.

Referencia: [diagnóstico oficial de OpenCode](https://opencode.ai/docs/troubleshooting).
