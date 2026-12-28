import { Bordado } from "./Insignia";

const sello = "M24 4 30 8 37 8 40 15 44 20 42 27 42 33 35 37 31 42 24 41 17 42 13 37 6 33 6 27 4 20 8 15 11 8 18 8Z";

const insignias = [
  {
    titulo: "En disputa",
    bordado: {
      contorno: "M24 5V42M15 42H33M6 13 24 9 42 13",
      detalle: "M10 14 3 28H17L10 14M3 28Q10 37 17 28M38 14 31 28H45L38 14M31 28Q38 37 45 28",
    },
    estilo: "disputa",
    color: "#ff9066",
  },
  {
    titulo: "Respaldada",
    bordado: { contorno: sello, detalle: "M14 24 21 31 34 17" },
    estilo: "respaldo",
    color: "#a4db8a",
  },
  {
    titulo: "Desmentida",
    bordado: { contorno: sello, detalle: "M16 16 32 32M32 16 16 32" },
    estilo: "rechazo",
    color: "#ff92b0",
  },
  {
    titulo: "Sin evidencia suficiente",
    bordado: {
      contorno: "M9 5H29L39 15V43H9ZM29 5V15H39",
      detalle: "M18 21C18 14 30 14 30 21 30 26 24 25 24 30M24 35V36",
    },
    estilo: "pendiente",
    color: "#75ebe4",
  },
] as const;

export function insignia(veredicto: string) {
  return insignias.find(i => i.titulo === veredicto) ?? insignias[3];
}

export function Dictamen({ veredicto, resumen }: { veredicto: string; resumen: string }) {
  const { bordado, color } = insignia(veredicto);
  return (
    <div className="dictamen" style={{ "--ribete": color } as React.CSSProperties}>
      <h2><Bordado {...bordado} lado={68} hilo="currentColor" />{veredicto}</h2>
      {resumen && <p>{resumen}</p>}
    </div>
  );
}
