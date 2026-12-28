# Lenguaje visual de MAF

La lectura continua es el punto de partida. El titular cuenta la novedad y la bajada introduce la pregunta que se investigará. La portada ilustra el territorio. El índice lleva a las cuatro secciones sin ocultar el artículo.

## Capas y color

Los valores base están en [base.css](../src/styles/base.css). La composición está en [story.css](../src/styles/story.css). Las relaciones de contraste siguientes se calcularon sobre el fondo de lectura de cada tema, con luminancia relativa sRGB.

| Función | Variable | Claro | Contraste | Oscuro | Contraste |
| --- | --- | --- | --- | --- | --- |
| Fondo de lectura | `--paper` | #fbf7ee | — | #181716 | — |
| Superficie elevada | `--panel` | #fffcf6 | — | #272321 | — |
| Texto principal | `--ink` | #221f1c | 15,34 a 1 | #fff4e0 | 16,43 a 1 |
| Texto de apoyo | `--muted` | #5f5a53 | 6,39 a 1 | #d5cbbc | 11,17 a 1 |
| Énfasis editorial | `--accent` | #b32f1c | 5,88 a 1 | #ff8165 | 7,31 a 1 |
| Foco | `--focus` | #006d65 | 5,82 a 1 | #65ded4 | 11,04 a 1 |
| Separador decorativo | `--rule` | #dad4c8 | — | #534840 | — |

La mola inspira la relación entre planos. El papel deja respirar el texto, el filete separa escenas y el pespunte interior identifica las fichas y el resultado. La sombra y el solapamiento pertenecen al carrusel. Los cortes concéntricos de la marca y los remates romboidales se mantienen fuera de los párrafos.

El índice usa un fondo #201e1d. Fuente, Contexto, Verificación y Relación tienen un punto coral, amarillo, turquesa y lila, respectivamente. Cada enlace lleva nombre, icono y foco visible. El contraste del color de los nodos supera 6 a 1 sobre ese fondo. En el gráfico las cantidades se leen en la leyenda y el contorno marca la selección.

## Jerarquía y movimiento

Newsreader da forma a títulos, citas y texto largo. La cursiva roja subraya la acción del titular. DM Sans identifica controles y metadatos. La trama del cubo usa la monoespaciada del dispositivo. La lectura se organiza en dos columnas en escritorio y una a partir de 850 píxeles hacia abajo.

Aplicar Modern Web Guidance de Google al extender la interfaz. Objetivos mínimos de 4,5 a 1 para texto normal y 3 a 1 para texto grande, iconos esenciales y foco. Conservar los elementos HTML nativos, el orden de tabulación y los destinos visibles. Los calados y las sombras no deben ser la única señal de estado.

Con movimiento reducido se mantiene el cubo estático, se omite el desplazamiento suave y se resuelven los cambios de perspectiva sin interpolación espacial. Las acciones por teclado y tacto continúan disponibles. El observador de visibilidad y el estado de la pestaña suspenden el trabajo de animación de las piezas ocultas.

## La reportera de campo

El homenaje se centra en el oficio de escuchar y documentar. La portada es una ilustración editorial original creada con Imagegen. Las tres versiones compactas en SVG comparten perfil, cabello oscuro, aro dorado, rojo y detalles de costura. El rostro es simbólico. La periodista real no firma ni protagoniza una noticia inventada.

| Variante | Uso | Gesto y escala |
| --- | --- | --- |
| `listen` | Encabezado compacto o presentación | Mirada atenta sobre la libreta. En la portada amplia se usa la escena completa del puente. |
| `notes` | Estado vacío | Mirada baja y libreta abierta, junto a una frase que explique qué falta. Tamaño de referencia de 112 px. |
| `signature` | Cierre | Perfil sin libreta para mantener legibilidad entre 58 y 74 px. Acompaña la firma de Redacción MAF. |

Mantener las proporciones y el contraste entre silueta y fondo. Evitar disfraces, exageraciones faciales, símbolos copiados y gestos que confirmen o desmientan una afirmación. Describir la escena cuando aporte contexto. Si repite la información de la firma o el mensaje de estado, ocultar el SVG a los lectores de pantalla.
