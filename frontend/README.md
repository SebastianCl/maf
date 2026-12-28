# MAF · Interfaz editorial

Prototipo independiente en React, TypeScript y Vite. **Verificar** abre la portada. Acepta una URL HTTP(S) o una captura PNG, JPG o WebP para simular el recorrido sin enviar el contenido. También se puede abrir **¿Cómo funciona MAF?** y elegir **Probar ejemplo** al final de la guía. Tras la animación se pueden comparar cuatro escenarios ficticios. **Noticia** (`#noticia`) abre el caso del puente y **Galería** (`#galeria`) reúne los componentes. El Remanso, el aviso y las cinco fuentes son ficticios. Los datos del artículo residen en [story.ts](src/mocks/story.ts). No se consulta ni se reproduce la lógica del verificador.

### Comparar escenas de la reportera

En **Galería → La reportera en acción**, selecciona Bienvenida, Investigación, Observación, Consulta o Sin evidencia. Activa **Comparar con el original** para mantener el encuadre de referencia al lado de cada propuesta.

### Compartir el caso de ejemplo

En el resultado o en el capítulo Verificación de la noticia, pulsa **Compartir ficha**. Elige **Vertical** (1080 × 1350), **Cuadrada** (1080 × 1080) o **Historia** (1080 × 1920) y pulsa **Descargar PNG**. Si el navegador admite el envío de archivos con Web Share, también aparece **Compartir** para elegir una aplicación. La imagen lleva la leyenda «Caso ficticio» y se genera localmente con los datos del escenario seleccionado.

## Ver la interfaz

Usar Node 22.13 y npm 10.9 o versiones compatibles con el [entorno de Vite](https://vite.dev/guide/). Desde la raíz del repositorio, en PowerShell:

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run dev
```

Abrir la dirección local indicada por Vite. Si el lanzador de NVM informa que no hay versión activa, elegir una instalación de Node compatible en esa sesión. El servidor de Python sigue entregando la portada anterior.

## Comprobar la entrega

Ejecutar desde `frontend/` con Chrome instalado. Para usar Edge en PowerShell, establecer `$env:MAF_BROWSER="msedge"` antes de las pruebas.

```powershell
npm.cmd run build
npm.cmd run test:export
npm.cmd test
npm.cmd run preview
```

- La compilación comprueba los tipos de la aplicación y escribe en `dist/`. Los recursos se sirven con direcciones relativas. Usar HTTP para abrir los módulos.
- La prueba de exportación crea una carpeta temporal con una copia del índice de MAF. Comprueba dos exportaciones sucesivas, los recursos por HTTP y el rechazo de colisiones. No escribe en la carpeta estática real.
- Playwright inicia su servidor de prueba. Comprueba navegación, foco, gestos táctiles, datos vacíos, WebGL, movimiento reducido, reflujo y contraste con axe. La página de dos instancias en `tests/` se sirve solo durante la prueba con Vite.
- La revisión manual incluye recorrer las cuatro secciones con Tab y Enter, probar la lente con y sin arrastre y comprobar con un lector de pantalla los cambios de fuente y las cifras del anillo.

## Exportación intencional

`npm.cmd run build:static` compila y copia a `../static/maf-ui/`. Es una carpeta nueva y exclusiva para esta salida. El comando no despliega ni modifica `static/index.html`. El flujo existente de Wrangler toma todo el contenido de `static/`, por lo que una exportación allí puede quedar incluida en el siguiente despliegue. Para pruebas locales usar `preview`.

El archivo `maf-build.json` registra el contenido exportado. La siguiente exportación se detiene si el destino carece de inventario, contiene enlaces o cambió desde la última copia. Se conservan los recursos versionados anteriores. No editar manualmente la salida. Si se detecta una colisión, revisar el directorio antes de volver a exportar.

## Componentes

| Pieza | Entrada | Comportamiento |
| --- | --- | --- |
| [ASCIIWake](src/components/ASCIIWake.tsx) | Cuatro nodos con identificador, etiqueta y destino, título y sección activa opcionales | Los puntos y los enlaces comparten destino. El foco real va al encabezado. La estela en Canvas 2D se activa con el puntero. |
| [Carousel](src/components/Carousel.tsx) | Fichas tipadas, nombre accesible y notificación opcional de cambio | Anillo de tarjetas con arrastre horizontal, flechas y botones. El texto de la ficha activa aparece en una región de aviso. |
| [GlassBubble](src/components/GlassBubble.tsx) | Recurso local, texto alternativo, detalle y parámetros ópticos | Lente WebGL y cinco controles. Sin aceleración queda el aviso legible. La transcripción sobrevive a la falta de imagen. |
| [BudgetDonut](src/components/BudgetDonut.tsx) | Segmentos con cantidades, selección y función de cambio | El consumidor controla la postura seleccionada. El SVG y la leyenda comparten datos. Se omiten cantidades nulas y se trata el total cero. |
| [Reporter](src/components/Reporter.tsx) | Variante y descripción opcional | Retrato SVG reutilizable en tres tamaños y contextos editoriales. |
| [AspectRatio](src/components/AspectRatio.tsx) | Formato seleccionado, callback de cambio y la ficha como `children` | Marco que anima entre tres proporciones de igual área. Selector de radios nativos; la imagen entra con `contain` sin recortar el texto. |

La galería permite alternar entre cinco fuentes, una, ninguna y extractos largos. También simula un aviso ausente. La marca de lectura dura mientras se muestra la noticia. El botón de enlace copia la dirección local sin el fragmento. El tema se inicia con la preferencia del sistema.

[Guía visual y del personaje](docs/visual.md) · [Inventario y licencias](docs/referencias.md) · [Resultados y límites de la validación](docs/validacion.md) · [Instalación de AspectRatio](docs/aspect-ratio.md)
