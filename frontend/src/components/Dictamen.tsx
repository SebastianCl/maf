import { BadgeCheck, BadgeX, FileQuestion, Scale } from "lucide-react";
import { story } from "../mocks/story";

export const ejemplos = [
  {
    titulo: story.verdict,
    texto: story.explanation,
    Icono: Scale,
    estilo: "disputa",
    color: "#a02e1b",
    fuentes: story.sources.map((fuente) => fuente.name).join(" · "),
  },
  {
    titulo: "Respaldada",
    texto: "En este ejemplo, la junta local y dos medios independientes confirman que el puente se abrió al paso de peatones y vehículos.",
    Icono: BadgeCheck,
    estilo: "respaldo",
    color: "#286334",
    fuentes: "Junta local · Dos medios independientes",
  },
  {
    titulo: "Desmentida",
    texto: "En este ejemplo, el boletín de obras y los reportes desde el puente coinciden: el paso sigue cerrado para todos.",
    Icono: BadgeX,
    estilo: "rechazo",
    color: "#a60938",
    fuentes: "Boletín de obras · Reportes desde el puente",
  },
  {
    titulo: "Sin evidencia suficiente",
    texto: "En este escenario faltan fuentes independientes para confirmar quién puede cruzar el puente.",
    Icono: FileQuestion,
    estilo: "pendiente",
    color: "#00665e",
    fuentes: "No hay suficientes fuentes independientes.",
  },
];

export type Ejemplo = (typeof ejemplos)[number];

export function Dictamen({ ejemplo }: { ejemplo: Ejemplo }) {
  const { Icono, estilo, titulo, texto } = ejemplo;
  return (
    <div className={`dictamen ${estilo}`}>
      <h2><Icono aria-hidden="true" />{titulo}</h2>
      <p>{texto}</p>
    </div>
  );
}
