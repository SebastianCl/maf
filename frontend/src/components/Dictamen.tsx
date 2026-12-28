import { Bordado } from "./Insignia";
import { story } from "../mocks/story";

const sello = "M24 4 30 8 37 8 40 15 44 20 42 27 42 33 35 37 31 42 24 41 17 42 13 37 6 33 6 27 4 20 8 15 11 8 18 8Z";

export const ejemplos = [
  {
    titulo: story.verdict,
    texto: story.explanation,
    bordado: {
      contorno: "M24 5V42M15 42H33M6 13 24 9 42 13",
      detalle: "M10 14 3 28H17L10 14M3 28Q10 37 17 28M38 14 31 28H45L38 14M31 28Q38 37 45 28",
    },
    estilo: "disputa",
    color: "#ff9066",
    fuentes: story.sources.map((fuente) => fuente.name).join(" · "),
  },
  {
    titulo: "Respaldada",
    texto: "En este ejemplo, la junta local y dos medios independientes confirman que el puente se abrió al paso de peatones y vehículos.",
    bordado: { contorno: sello, detalle: "M14 24 21 31 34 17" },
    estilo: "respaldo",
    color: "#a4db8a",
    fuentes: "Junta local · Dos medios independientes",
  },
  {
    titulo: "Desmentida",
    texto: "En este ejemplo, el boletín de obras y los reportes desde el puente coinciden: el paso sigue cerrado para todos.",
    bordado: { contorno: sello, detalle: "M16 16 32 32M32 16 16 32" },
    estilo: "rechazo",
    color: "#ff92b0",
    fuentes: "Boletín de obras · Reportes desde el puente",
  },
  {
    titulo: "Sin evidencia suficiente",
    texto: "En este escenario faltan fuentes independientes para confirmar quién puede cruzar el puente.",
    bordado: {
      contorno: "M9 5H29L39 15V43H9ZM29 5V15H39",
      detalle: "M18 21C18 14 30 14 30 21 30 26 24 25 24 30M24 35V36",
    },
    estilo: "pendiente",
    color: "#75ebe4",
    fuentes: "No hay suficientes fuentes independientes.",
  },
];

export type Ejemplo = (typeof ejemplos)[number];

export function Dictamen({ ejemplo }: { ejemplo: Ejemplo }) {
  const { bordado, estilo, titulo, texto } = ejemplo;
  return (
    <div className={`dictamen ${estilo}`} style={{ "--ribete": ejemplo.color } as React.CSSProperties}>
      <h2><Bordado {...bordado} lado={68} hilo="currentColor" />{titulo}</h2>
      <p>{texto}</p>
    </div>
  );
}
