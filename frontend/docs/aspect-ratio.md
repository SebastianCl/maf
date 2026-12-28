# Guía de instalación · AspectRatio

Adaptación del componente **Aspect ratio** de Bencho (© 2026 Lorenzo Cabra,
[MIT](../../public/Bencho-LICENSE.txt)). Muestra la ficha de verificación dentro
de un marco que cambia de forma al elegir su proporción: el escenario queda fijo
y solo el recorte se transforma, de modo que el selector no se mueve bajo el
puntero. Vive en la sección «Ficha de verificación» del diálogo `Compartir`.

## Requisitos

- React 19 (el prototipo ya lo incluye). No necesita dependencias nuevas.
- Lee las proporciones de [ficha.ts](../src/components/ficha.ts) (`formatos` y
  el tipo `Formato`), así que va acoplado a la ficha de 1080 px de ancho.
- Las clases CSS usan los tokens de [base.css](../src/styles/base.css)
  (`--font-ui`, `--paper`, `--panel`, `--rule`, `--ink`, `--indigo`, `--oro`,
  `--focus`) y medidas de contenedor (`cqw`/`cqh`), por lo que el escenario debe
  tener `container-type`.

## Archivos

| Archivo | Contenido |
| --- | --- |
| [AspectRatio.tsx](../src/components/AspectRatio.tsx) | El componente: escenario, selector y pestañas de radio. |
| [Aspectratio.css](../src/components/Aspectratio.css) | Transiciones del marco, indicador y estados; `forced-colors` y `prefers-reduced-motion`. |

## Instalación

1. Copie los dos archivos a `src/components/`.
2. Importe la hoja de estilo desde el componente (`import "./Aspectratio.css";`),
   como hacen el resto de componentes Bencho.
3. Renderícelo rodeando la imagen de la ficha. El componente no conoce la imagen:
   la recibe como `children` y solo dibuja el marco y el selector.

```tsx
import { AspectRatio } from "./AspectRatio";

<AspectRatio formato={formato} elegir={setFormato}>
  <img src={url} alt={descripcion} />
</AspectRatio>
```

## Propiedades

| Prop | Tipo | Descripción |
| --- | --- | --- |
| `formato` | `Formato` | Proporción seleccionada (`vertical`, `cuadrada` o `historia`). Controla el marco y qué radio queda marcado. |
| `elegir` | `(formato: Formato) => void` | Se llama al cambiar de pestaña. El consumidor decide qué hacer (en la ficha, regenerar el PNG). |
| `children` | `ReactNode` | La imagen (o el aviso «Preparando la imagen…») que ocupa el marco. |

El componente es controlado: no guarda estado propio salvo el `id` del grupo para
los radios. quien renderice `AspectRatio` conserva el formato en su estado.

## Uso en la Ficha de verificación

[Compartir.tsx](../src/components/Compartir.tsx) monta `AspectRatio` dentro de
`VistaPrevia`. Cada formato genera su propio PNG con [ficha.ts](../src/components/ficha.ts)
(1080 × 1350, 1080 × 1080 y 1080 × 1920); al elegir una pestaña se compone la
ficha de ese formato y el marco se anima a su proporción. El ancho del marco se
deriva de la razón `1080 / alto`, así que la imagen entra con `object-fit:
contain` sin un segundo recorte sobre el texto ya compuesto.

## Imágenes y licencia

El componente original de Bencho usaba un placeholder `SHEEP` con fotos del autor,
que no están licenciadas para viajar. MAF no las copia: la imagen llega por
`children` y, en la ficha, es la vista previa PNG que `ficha.ts` genera con datos
ficticios. Conserve el encabezado de atribución y el aviso
[MIT](../../public/Bencho-LICENSE.txt).

## Accesibilidad y movimiento

- El selector es un `radiogroup` con entradas `radio` nativas; cada una lleva
  `aria-label` con el nombre y la proporción («Vertical 4:5»). Tab llega al grupo
  y las flechas eligen dentro.
- En `forced-colors: active` la pestaña marcada recibe un borde `Highlight`.
- Con `prefers-reduced-motion: reduce` se anulan la transición del marco, la del
  indicador y el `scale` activo.