# Inventario de referencias y licencias

El material de consulta vive en `docs/design/` en la raíz de MAF. Se revisaron los cinco Markdown y las seis imágenes. Los originales siguen sin cambios. No se necesitan para instalar, compilar o servir el frontend.

## Personaje definitivo

Sebastián aportó [maf.png](../../docs/design/personaje/maf.png) (832 × 1248 px). Los tres WebP locales conservan la transparencia, los colores y la postura. Los recortes, en píxeles desde la esquina superior izquierda (izquierda, arriba, derecha exclusiva, abajo exclusivo), son figura `(104, 0, 696, 1248)`, libreta `(104, 0, 696, 864)` y retrato `(136, 4, 680, 500)`. Se redujeron con Lanczos a 444, 296 y 192 px de ancho, respectivamente, con calidad WebP 93.

Los cuatro motivos de `Insignia.tsx` y el separador `remate.svg` son trazos originales para MAF. `lienzo.webp` es un mosaico sintético transparente de 192 × 192 px, generado con ondas periódicas cruzadas y ruido de baja intensidad. No utiliza recortes de las fotografías de referencia.

`Escenas.tsx` combina objetos SVG con la mano que sostiene el lápiz en `maf.png`. El recorte `maf-mano.webp` (190, 620, 320, 730) conserva los hilos originales con una máscara de silueta y se muestra a media escala. La mano abierta del saludo es vectorial. `Cordon` superpone puntadas de luz y sombra a los contornos. La textura `hilo-escenas.webp` es un mosaico sintético de 228 × 228 px de puntadas cortas con luz y sombra. Se aplica mediante una máscara para conservar la transparencia de la figura.

## Bencho

Los cinco archivos contienen un encargo, TSX y CSS. Los comentarios técnicos de los algoritmos adaptados se conservan en el código. Algunos describen las demos de origen, por ejemplo el presupuesto en dólares y el sonido. La experiencia de MAF usa fuentes ficticias y es silenciosa.

- [x] **ASCII wake.md**. La cabecera pide `ASCIIWake` y el ejemplo exporta `AsciiWake`. Se adoptó el primer nombre. El original incluye lienzo, máscara isométrica, estela térmica y ondas. MAF vincula cuatro nodos y añade pausa fuera de la vista y movimiento reducido.
- [x] **Budget donut.md**. Gráfico de cinco cantidades fijas con leyenda, perspectiva y `framer-motion`. Los segmentos pasan por propiedades. Se sustituyeron las cantidades monetarias por el recuento de posturas y se evitó la caída inicial.
- [x] **Carousel.md**. La colección `SHOTS` está vacía. Las fotos quedan excluidas por el autor. Las fichas locales usan iconos, extractos y colores de la edición. La variable adicional `--shadow-rgb` se proporciona localmente. Se conserva la geometría circular y se desactiva el giro continuo.
- [x] **Glass bubble.md**. La cabecera pide `GlassBubble` y el bloque exporta `LiquidGlass`. El campo `COW` era una cadena vacía. Se usa el [aviso ilustrado](../src/assets/aviso.svg) creado para MAF. Si falla la lente, el lector conserva el texto.
- [x] **Aspect ratio.md**. La cabecera pide `AspectRatio` y se adoptó ese nombre. El componente es controlado (`formato`, `elegir`) y recibe la imagen de la ficha como `children`; las proporciones salen de `ficha.ts`. El marco anima entre tres formas de igual área y el selector usa radios nativos con `aria-label`. El placeholder `SHEEP` no se copia: la imagen es la vista previa PNG generada. Detalle en la [guía de instalación](aspect-ratio.md).
- [x] **Avisos**. La [licencia de Bencho](https://github.com/cabralorenzo/bencho/blob/main/LICENSE) identifica a Lorenzo Cabra, © 2026. Se incluyó el [aviso MIT](../public/Bencho-LICENSE.txt) en el frontend y en la salida. No se distribuyen el logotipo ni las fotos de Bencho.
- [x] **Tipografías y dependencias**. Newsreader y DM Sans se sirven localmente con los textos SIL OFL de sus paquetes. Vite genera `third-party.md` en la compilación para las dependencias incluidas, entre ellas React, Lucide y Framer Motion.

## Molas Gunadule

Referencias de Guna Yala, Urabá y Darién. Los nombres de archivo siguen el formato `istockphoto-ID-1024x1024.jpg`. Las observaciones son formales. No se atribuyen significados a los símbolos.

| ID | Observación que orienta el diseño |
| --- | --- |
| 458588999 | Ancla del homenaje. Figura serena, puntadas y marco envolvente. |
| 1472928806 | Arcos concéntricos y calados verticales. |
| 155247317 | Simetría y meandros en torno a las siluetas. |
| 458576227 | Bandas dobles y alternancia de colores. |
| 488764816 | Silueta oscura y contorno claro legible a pequeña escala. |
| 516219780 | Líneas continuas amarillas y claras sobre vino. |

- [x] Las seis imágenes llevan marca de agua. Los archivos 458588999 y 458576227 indican además «Editorial use only». Solo se usaron como referencias visuales internas.
- [x] La portada WebP es una ilustración original del caso ficticio. La marca, la reportera compacta y el aviso son dibujos SVG propios. La compilación no importa fotos ni archivos de la carpeta de referencias.
- [ ] Si se decide publicar alguna fotografía de iStock en el futuro, faltan el original autorizado y la constancia de licencia para el uso elegido. La entrega actual no depende de ellos.
