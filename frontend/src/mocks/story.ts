import type { Item } from "../components/Carousel";
import type { NewsNode } from "../components/ASCIIWake";
import notice from "../assets/aviso.svg";

export const nodes = [
  { id: "fuente", label: "Fuente", target: "fuente" },
  { id: "contexto", label: "Contexto", target: "contexto" },
  { id: "verificacion", label: "Verificación", target: "verificacion" },
  { id: "relacion", label: "Relación", target: "relacion" },
] as const satisfies readonly NewsNode[];

export const positions = [
  { id: "respalda", name: "Respaldan", hue: "#0b8c81" },
  { id: "contradice", name: "Contradicen", hue: "#e64b30" },
  { id: "neutral", name: "Neutrales", hue: "#dba32b" },
] as const;
export type Source = Item & { stance: (typeof positions)[number]["id"] };
export const story = {
  title: "El puente del pueblo vuelve a abrir",
  intro:
    "Después de tres meses de obras, los vecinos de El Remanso vuelven a cruzar el río. ¿Qué cambió y quiénes pueden pasar?",
  claim: "El puente del pueblo volvió a abrir para todos.",
  context:
    "A las seis de la mañana, los primeros vecinos cruzaron a pie. En la entrada del puente, un aviso de la junta local precisaba el alcance de la apertura.",
  notice: {
    src: notice,
    alt: "Boletín 18 de El Remanso, del 14 de mayo de 2026",
    detail: "«Solo peatones. Continúa el cierre para vehículos.»",
  },
  verdict: "En disputa",
  explanation:
    "La apertura es parcial. Quienes van a pie ya pueden cruzar. Los vehículos tendrán que seguir por el desvío hasta que termine la revisión del tablero.",
  sources: [
    {
      id: "radio",
      name: "Radio del Río",
      kind: "radio",
      type: "Emisora",
      color: "#a72e20",
      stance: "respalda",
      excerpt:
        "«El puente ya está abierto para todos», anunció el informativo de la mañana.",
    },
    {
      id: "junta",
      name: "Junta local",
      kind: "document",
      type: "Boletín",
      color: "#00665e",
      stance: "contradice",
      excerpt:
        "El boletín de reapertura limita el paso a quienes crucen a pie.",
    },
    {
      id: "vecina",
      name: "Elena Ríos",
      kind: "mic",
      type: "Testimonio",
      color: "#55375d",
      stance: "contradice",
      excerpt:
        "«Pasé caminando a las siete. La barrera seguía bajada para los carros.»",
    },
    {
      id: "archivo",
      name: "Archivo local",
      kind: "photo",
      type: "Fotografía",
      color: "#85401b",
      stance: "neutral",
      excerpt:
        "La imagen de la obra muestra el puente reparado. La fecha de apertura no aparece en el registro.",
    },
    {
      id: "ruta",
      name: "Ruta vecinal",
      kind: "mic",
      type: "Transporte",
      color: "#234a64",
      stance: "contradice",
      excerpt:
        "La cooperativa mantiene el desvío de los buses hasta que se habilite el tránsito de vehículos.",
    },
  ] satisfies Source[],
};
