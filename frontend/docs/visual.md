# Lenguaje visual de MAF

La entrada es **Verificar**. En escritorio, una estampa con arco índigo y trama de rombos enmarca a la reportera. Hasta 760 px, la figura acompaña al titular en un arco compacto y el formulario ocupa el ancho completo. La selección de captura genera una vista previa local que se libera al cambiar la imagen o salir del formulario.

El recorrido de hilos acompaña la simulación durante 2,6 segundos. La guía opcional «¿Cómo funciona MAF?» explica la afirmación, la comparación de fuentes y el veredicto. Su último paso permite probar el caso del puente sin aportar datos. Se puede cerrar con Escape.

`Dictamen` comparte los cuatro escenarios entre portada y galería. La balanza indica «En disputa», los sellos con marca y cruz distinguen «Respaldada» y «Desmentida», y el documento con interrogación señala «Sin evidencia suficiente». Solo «En disputa» enlaza al artículo porque es el escenario que corresponde a sus cinco fuentes ficticias. El selector no calcula un veredicto a partir del contenido introducido.

La reportera respira una vez al entrar. Al elegir Captura se inclina dos grados y vuelve a su posición al elegir Enlace. Durante la consulta, un hilo sigue una silueta simplificada del canal alfa de `maf-figura.webp`. La postura de la reportera es la misma en todos los resultados.

El titular del caso conecta el resultado y la noticia mediante la API View Transitions cuando está disponible. «Volver al resultado» recupera el ejemplo sin repetir la consulta. El historial solo guarda una marca de navegación. Con movimiento reducido se omiten los gestos y las transiciones y se muestra el contorno completo.

En **Noticia**, el titular cuenta la novedad y la bajada introduce la pregunta que se investigará. La ilustración muestra el territorio. El índice lleva a las cuatro secciones sin ocultar el artículo.

## Ficha para compartir

El resultado y la sección Verificación de la noticia usan `Compartir`, cuyo selector de formato es `AspectRatio`: un marco fijo anima entre las tres proporciones de igual área (4:5, 1:1 y 9:16) con un grupo de radios nativo; la ficha entra con `contain` para no recortar el texto ya compuesto. El módulo `ficha.ts` compone un PNG de 1080 px de ancho sobre papel claro. La ficha vertical 4:5 es la predeterminada. La cuadrada 1:1 reduce la figura y recompone el titular. Historia 9:16 reserva 285 px con trama arriba y abajo para los controles de las aplicaciones. La imagen incluye el ojo y los trazos del logotipo, la cenefa, la figura de cuerpo entero, la pregunta del puente, el veredicto y las fuentes del escenario. No captura la pantalla, el enlace ni los archivos del usuario.

La ficha solo representa el caso de El Remanso. La pregunta está compuesta en tres líneas para ese titular y el espacio de fuentes se distribuye en dos renglones. Antes de usar noticias reales habrá que adaptar el ajuste de texto y la cantidad de fuentes. La vista previa y la descarga usan el mismo archivo; la URL temporal se libera al cerrar el diálogo.

## Capas y color

`Logotipo` dibuja las letras en un SVG de 184 × 60 unidades. El contorno hereda el color de texto y cada letra lleva un hilo interior con pespunte: coral para M, dorado para A y turquesa para F. En la cabecera acompaña al ojo de `marca.svg`, que sigue funcionando por separado como icono. La galería presenta los dos fondos de referencia.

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

### Hilos y remates

`lienzo.webp` es una textura transparente generada para MAF que alterna luces y sombras en los cruces de la trama. Se repite sobre el arco, los botones de verificación, las fichas, la muestra de insignias y el diagrama. El fondo de los párrafos permanece liso. `remate.svg` une tres rombos en el centro de los separadores de capítulo.

`Insignia` comparte cuatro dibujos SVG entre el carrusel, el recorrido y la galería: radio, boletín, micrófono y cámara. El borde dorado contiene pespuntes carmesí y el trazo turquesa distingue los detalles. Los textos identifican las fuentes. El estado sin fuentes enmarca a la reportera con libreta en un arco pequeño.

La cenefa de cabecera (`cenefa.svg`) entrelaza dos líneas en un módulo de 96 × 12. La navegación activa lleva un doble subrayado, continuo y punteado. Las fichas de fuentes enmarcan el icono en círculos concéntricos y conservan el color propio de cada fuente.

Los colores del bordado se comparten entre temas: índigo `--indigo`, dorado `--oro`, turquesa `--turquesa` y carmesí `--carmesi`. Son decorativos; no codifican posturas ni veredictos.

En Galería, «El hilo de la investigación» muestra tres recorridos hacia la marca. El botón reinicia la secuencia local de 2,5 segundos. Con movimiento reducido se conserva el diagrama estático sin botón. No representa el avance de una consulta real.

## Jerarquía y movimiento

Newsreader da forma a títulos, citas y texto largo. La cursiva roja subraya la acción del titular. DM Sans identifica controles y metadatos. La trama del cubo usa la monoespaciada del dispositivo. La lectura se organiza en dos columnas en escritorio y una a partir de 850 píxeles hacia abajo.

Aplicar Modern Web Guidance de Google al extender la interfaz. Objetivos mínimos de 4,5 a 1 para texto normal y 3 a 1 para texto grande, iconos esenciales y foco. Conservar los elementos HTML nativos, el orden de tabulación y los destinos visibles. Los calados y las sombras no deben ser la única señal de estado.

Con movimiento reducido se mantiene el cubo estático, se omite el desplazamiento suave y se resuelven los cambios de perspectiva sin interpolación espacial. Las acciones por teclado y tacto continúan disponibles. El observador de visibilidad y el estado de la pestaña suspenden el trabajo de animación de las piezas ocultas.

## La reportera de campo

La identidad principal procede del [bordado aportado por Sebastián](../../docs/design/personaje/maf.png). `Personaje` usa tres recortes WebP transparentes del mismo original. La galería permite compararlos sobre índigo, con capas carmesí, filete dorado y pespunte turquesa. El contorno de selección y `aria-pressed` identifican el encuadre activo.

| Encuadre | Uso | Archivo en `src/assets/` |
| --- | --- | --- |
| Figura completa | Presentación en la galería | `maf-figura.webp` |
| Medio cuerpo | Carrusel sin fuentes, 112 px de ancho | `maf-libreta.webp` |
| Retrato | Encabezado de noticia a 48 px y firma a 58–74 px | `maf-retrato.webp` |

La imagen ampliada lleva una descripción. Los usos junto a textos equivalentes llevan `alt=""`. La inclinación breve al pasar el puntero o enfocar un selector se omite con movimiento reducido.

### Escenas en evaluación

En **Galería → La reportera en acción**, `Escenas.tsx` compone cinco propuestas con el mismo encuadre que el original. El rostro, el tocado y el cuello proceden de `maf-libreta.webp`. Los brazos y objetos son trazos SVG editables. La opción de comparación mantiene la referencia a la izquierda al cambiar de escena.

| Escena | Acción |
| --- | --- |
| Bienvenida | Saluda con la mano abierta y su libreta. |
| Investigación | Escribe en una libreta abierta. |
| Observación | Examina el boletín con una lupa. |
| Consulta | Sostiene dos documentos para contrastarlos. |
| Sin evidencia | Espera con ambas manos sobre la libreta cerrada. |

Investigación y Observación usan mangas que se estrechan en el puño. Las dos hileras de puntos siguen el codo. En Investigación, la muñeca queda delante del borde de la libreta y el lápiz toca el renglón. En Observación, el mango sobresale de la mano y la lente amplía dos trazos del boletín.

Las láminas locales `.review/mangas/comparativa-investigacion.png` y `.review/mangas/comparativa-observacion.png` reúnen el original, el SVG anterior, el SVG refinado y la ilustración generada con el PNG maestro. La carpeta está excluida de Git. Las ilustraciones generadas sirven de referencia textil porque varían ligeramente el rostro y el tocado. La galería conserva los recortes originales.

Estas escenas son pruebas de composición. La selección es local a la galería y no cambia los encuadres usados en la portada, la noticia ni las fichas.

### Archivo de ilustraciones

La portada del puente conserva la ilustración editorial original creada con Imagegen. Las tres versiones compactas SVG de `Reporter` siguen disponibles en la galería como alternativas. La periodista real no firma ni protagoniza una noticia inventada.

| Variante | Uso | Gesto y escala |
| --- | --- | --- |
| `listen` | Encabezado compacto o presentación | Mirada atenta sobre la libreta. En la portada amplia se usa la escena completa del puente. |
| `notes` | Estado vacío | Mirada baja y libreta abierta, junto a una frase que explique qué falta. Tamaño de referencia de 112 px. |
| `signature` | Cierre | Perfil sin libreta para mantener legibilidad entre 58 y 74 px. Acompaña la firma de Redacción MAF. |

Mantener las proporciones y el contraste entre silueta y fondo. Evitar disfraces, exageraciones faciales, símbolos copiados y gestos que confirmen o desmientan una afirmación. Describir la escena cuando aporte contexto. Si repite la información de la firma o el mensaje de estado, ocultar el SVG a los lectores de pantalla.
