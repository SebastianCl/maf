# Validación de la entrega visual

## Escenas de la reportera

Compilación y exportación aprobadas. Se revisaron las cinco composiciones, la comparación a la misma escala en escritorio y la vista oscura a 320 px. `tests/escenas.spec.ts` recorre los cinco gestos por teclado y comprueba que se mantiene la referencia sin desbordar el contenedor.

Con Chromium de Playwright revisión 1260 pasó la nueva prueba, pero se cancelaron dos descargas de fichas. Con la revisión 1243 y un solo proceso pasaron las 16 pruebas locales, incluido el diagnóstico local `zz-repro.spec.ts`. La causa de la diferencia entre navegadores está pendiente.

## Textura, insignias y formatos sociales

Compilación y exportación aprobadas. Pasaron las 14 pruebas en Chromium con `npm test -- --workers=1`. Se revisaron las insignias, el carrusel con y sin fuentes, la estampa y el diagrama. A 320 px de ancho los botones de formato conservaron la misma posición vertical. La prueba de descarga lee el bloque IHDR de los tres PNG del artículo para confirmar 1080 × 1080, 1080 × 1920 y 1080 × 1350 px.

## Fichas de verificación y trama de portada

Compilación y exportación aprobadas. Las 13 pruebas de Chromium pasaron con `npm test -- --workers=1`. En la ejecución con dos procesos, la prueba de independencia superó los 30 segundos al iniciar la vista de desarrollo.

Se inspeccionó la portada a 1160 y 360 px. En el servidor de desarrollo se abrieron las cuatro vistas previas y se descargaron los cuatro PNG seguidos en Chromium a 360 px con movimiento reducido. Se comprobaron las dimensiones de los archivos (1080 × 1350 px) y la correspondencia de los textos, colores y fuentes con cada escenario. El envío de archivos mediante Web Share se prueba con un menú simulado; falta comprobar el envío a una aplicación en un teléfono físico.

## Logotipo, guía y cuatro veredictos

Compilación, exportación y once pruebas Playwright aprobadas en Chromium sobre Linux. Se inspeccionaron la cabecera, las muestras clara y oscura del logotipo y las cuatro fichas. La prueba de la guía a 320 px comprueba Escape, devolución del foco, reapertura en el primer paso, axe en el último paso y acceso al ejemplo sin enlace ni captura. Las variantes «Respaldada» y «Desmentida» no ofrecen el artículo de «En disputa».

## Movimiento y regreso al resultado

Compilación, exportación y diez pruebas de Chromium aprobadas. Se comprobó el retorno desde el artículo al resultado y el reinicio con el enlace vacío. En movimiento reducido se verificó que la silueta está visible sin animaciones activas. Se revisó el trazado y la ficha «En disputa» a 1100 px, y «Sin evidencia suficiente» en tema oscuro a 320 px.

## Portada de verificación simulada

Compilación, exportación y diez pruebas Playwright aprobadas en Chromium sobre Linux. Se probaron las tres vistas entre 320 y 1440 px y se ejecutó axe en ambos temas a 1440 px. Las pruebas de portada cubren URL inválida, simulación sin enviar el enlace, cambio de escenario, apertura del artículo, imagen ilegible, vista previa y cancelación. Tras ajustar la liberación de los datos de entrada se repitieron las tres pruebas de portada y reflujo.

## Cenefa, fichas e hilos

Revisión visual en Chromium a 1080 px de ancho: cabecera, primer capítulo y diagrama con los tres hilos completos. Se comprobó que al activar movimiento reducido se oculta el control de reproducción. Compilación y prueba de exportación aprobadas.

## Integración del personaje definitivo

Compilación, prueba de exportación y ocho pruebas Playwright aprobadas en Chromium sobre Linux. La prueba de galería recorre los tres encuadres con teclado y comprueba que la imagen seleccionada se decodifica. Se revisaron capturas del encabezado y del muestrario a 1150 px y del encuadre de medio cuerpo a 360 px.

## Entrega anterior

Se usó Node 22.13.0 con npm 10.9.2. La instalación limpia con `npm ci`, el chequeo de TypeScript y la compilación de Vite terminaron correctamente. Se revisó la salida en Chrome y Edge con Playwright. Cada navegador superó las ocho pruebas.

| Prueba | Resultado observado |
| --- | --- |
| Teclado y movimiento reducido | Los cuatro enlaces llevan el foco al encabezado correcto. El cubo queda inmóvil al pasar el puntero. La lectura no llama a la API. |
| Galería | La ficha única y la colección vacía se presentan sin flechas sobrantes. Se probaron texto largo, lente e imagen ausente. |
| Colores forzados y WebGL desactivado | Se conservan el aviso, la transcripción y los cuatro destinos. |
| Reflujo y axe | Sin desbordamiento horizontal a 320, 375, 640, 768, 851, 940, 960, 1101, 1280 y 1440 px. Axe no detectó infracciones en las reglas WCAG A y AA seleccionadas para ambas vistas, en ambos temas a 1440 px. |
| Tacto | Se pudo saltar a Fuente y recorrer el carrusel circular en emulación táctil. |
| Dos instancias | La selección del gráfico y del carrusel se mantiene local. Los destinos del segundo cubo pertenecen a la segunda instancia. |
| Trabajo de dibujo | Se contaron las limpiezas del lienzo. El contador permaneció estable durante 300 ms en reposo, avanzó con el puntero y volvió a quedar estable durante 400 ms fuera de pantalla. |
| Escala | Se probó el reflujo equivalente al 200 % de una ventana de 1280 × 900 con 640 × 450 píxeles CSS y escala 2. |

La prueba adicional de exportación comprobó que el índice original se conserva y que la aplicación se sirve por HTTP bajo una carpeta independiente. Se inspeccionó el contenido de la compilación. No contiene las seis fotos de referencia. No se exportó al directorio real de Wrangler ni se publicó la demostración.

## Límites

Las comprobaciones se hicieron en dos navegadores basados en Chromium. El tacto y el reflujo al 200 % se simularon. Queda pendiente la revisión manual con un lector de pantalla, dispositivo táctil físico y otros motores de navegador. Los resultados de axe no constituyen una certificación de accesibilidad.
