# Validación de la entrega visual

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
