# MAF · Cierre de sesión y continuidad en Codex

**28 de diciembre de 2026 · Próxima tarea: dar volumen a los brazos y las mangas de la reportera.** Empezar por Investigación y Observación. Comparar el bordado generado en Codex con las composiciones SVG antes de extender el tratamiento a las otras tres escenas.

## Punto de partida

Sebastián continuará el diseño en Codex Desktop. En Windows, Codex generó una imagen desde texto y otra con el [PNG maestro](design/personaje/maf.png) como referencia. La segunda, `frontend/.review/diagnostico/codex-b.png`, sirve para revisar cómo interpreta el bordado, pero no es una variante aprobada. El error `Invalid credential` de OpenCode sigue sin causa confirmada. El [diagnóstico](diagnostico-generador-imagenes.md) queda separado del trabajo visual.

La interfaz en evaluación es el prototipo React de `frontend/`, con datos ficticios de El Remanso. En **Galería → La reportera en acción** (`/#galeria`) hay cinco escenas y un control para comparar cada una con el original a la misma escala. La selección funciona con teclado y se adapta a móvil. Las propuestas siguen en la galería hasta que Sebastián las evalúe.

## Qué se hizo y qué falta

Se conservaron el rostro, el tocado y el cuello del personaje de Sebastián. Las manos cerradas ahora reutilizan un recorte del bordado original, `maf-mano.webp`, con distintos ángulos de agarre. La mano abierta sigue siendo vectorial. Se añadieron puntadas de luz y sombra a los objetos, costuras al papel y el motivo geométrico de la libreta original.

La diferencia más visible con el original está en los brazos: el grosor uniforme y los puntos regulares hacen que se vean planos. El siguiente ajuste debe mostrar cómo se dobla la manga y dónde termina la tela al llegar a la muñeca.

| Escena | Lectura actual | Ajuste recomendado |
| --- | --- | --- |
| Investigación | El lápiz y la libreta comunican bien la acción. | **Primera prueba.** Revisar la continuidad entre codo, muñeca y mano al escribir. |
| Observación | La lupa se reconoce a tamaño pequeño. | **Segunda prueba.** Revisar el agarre y el cruce entre manga, mango y boletín. |
| Bienvenida | El saludo es claro. | Acercar la palma y los dedos abiertos al bordado de las manos cerradas. |
| Consulta | Se entiende el contraste entre fuentes. | Trabajar el relieve de ambos documentos sin recargar el texto simulado. |
| Sin evidencia | La espera conserva una expresión neutral. | Dar peso a las mangas y apoyar las manos sobre la libreta sin sugerir un veredicto. |

## Siguiente iteración

1. **Conservar la referencia actual.** Leer [AGENTS.md](../AGENTS.md) y revisar `git status --short` y los cambios existentes. Hay trabajo sin confirmar de varias sesiones. Comprobar que `frontend/src/assets/maf-mano.webp` esté presente: al cierre aún no estaba versionado.
2. **Preparar dos estudios ilustrados.** Adjuntar `docs/design/personaje/maf.png` al generador de Codex. Generar Investigación y Observación por separado. Mantener el encuadre de busto, las proporciones, la paleta y el gesto neutral. Pedir puntadas que sigan la curva del brazo, relieve en los bordes y sombra suave bajo las manos. Guardar las pruebas con nombres nuevos en `frontend/.review/`.
3. **Refinar la versión editable.** En [Escenas.tsx](../frontend/src/components/Escenas.tsx), revisar `Brazo`, `Mano`, `Cordon` y `Gesto`. Probar una manga que se estreche hacia la muñeca y variar la dirección de las puntadas al doblar el codo. Conservar el original y las versiones previas.
4. **Comparar a igual escala:** original, SVG actual, SVG refinado e ilustración generada. Evaluar identidad del personaje, continuidad de las costuras, lectura del objeto y naturalidad del agarre. Revisar escritorio y 320 px, en ambos temas. Si la generación altera el rostro o el tocado, usarla solo como referencia para las mangas.
5. **Presentar las dos comparativas a Sebastián.** Con su elección, aplicar el acabado a las tres escenas restantes. Mantener las variantes en Galería hasta decidir cuáles pasan a otras vistas. No modificar el backend, la lógica de verificación ni `frontend/servido/index.html`.

## Material de revisión y validación

En `frontend/.review/` están `textil-antes-despues.png` (primera versión arriba y refinada abajo), `textil-original.png` (comparación con el personaje maestro) y `diagnostico/codex-b.png`. Son archivos locales ignorados por Git. Si faltan en otra copia, volver a capturar la galería y usar el PNG maestro como referencia de identidad.

La última iteración textil pasó compilación, exportación y tres pruebas específicas de galería, comparación y anchos de pantalla. Las 16 pruebas de la ronda anterior correspondían a otra versión y a Chromium 1243. En Chromium 1260 habían fallado dos descargas de fichas.

Para revisar cambios del prototipo, ejecutar desde `frontend/`:

```sh
npm run dev
```

Abrir la URL que indique Vite y añadir `/#galeria`. Después de modificar los componentes, comprobar en otra terminal:

```sh
npm run build
npm run test:export
npm test -- --workers=1
```

Más contexto: [guía del prototipo](../frontend/README.md), [criterios visuales](../frontend/docs/visual.md) y [procedencia de los recortes](../frontend/docs/referencias.md).

## Mensaje para iniciar la próxima sesión

> Lee `AGENTS.md` y `docs/continuidad-reportera.md`. Retoma el diseño de MAF en la etapa de brazos y mangas. Empieza por Investigación y Observación. Usa el PNG maestro con el generador de Codex, refina las versiones SVG y muéstrame las comparativas a igual escala antes de extender el acabado al resto. Conserva los cambios previos y trabaja solo en el prototipo visual.
