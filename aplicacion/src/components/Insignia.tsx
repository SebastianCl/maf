export const motivos = {
  radio: {
    nombre: "Emisora",
    contorno: "M6 19Q6 15 10 15H38Q42 15 42 19V36Q42 40 38 40H10Q6 40 6 36ZM11 15 34 5",
    detalle: "M25 27.5A6.5 6.5 0 1 1 12 27.5A6.5 6.5 0 1 1 25 27.5M31 23H36M31 28H36M31 33H34",
  },
  document: {
    nombre: "Boletín",
    contorno: "M11 6H29L38 15V42H11ZM29 6V15H38",
    detalle: "M17 14H22M17 22H31M17 28H31M17 34H26",
  },
  mic: {
    nombre: "Testimonio",
    contorno: "M16 21V13A8 8 0 0 1 32 13V21A8 8 0 0 1 16 21ZM10 21A14 14 0 0 0 38 21M24 35V43H16M24 43H32",
    detalle: "M21 13H27M21 18H27M22 23H26",
  },
  photo: {
    nombre: "Fotografía",
    contorno: "M5 16H14L18 9H30L34 16H43V39H5Z",
    detalle: "M32 26A8 8 0 1 1 16 26A8 8 0 1 1 32 26M10 21H12M23 23 21 26",
  },
};

export type Motivo = keyof typeof motivos;

export function Insignia({ motivo, lado = 62, x, y }: {
  motivo: Motivo; lado?: number; x?: number; y?: number;
}) {
  return <Bordado {...motivos[motivo]} lado={lado} x={x} y={y} />;
}

// El SVG de la interfaz y el lienzo del PNG comparten las mismas puntadas.
export function puntadas(contorno: string, detalle: string, hilo: string) {
  return [
    { trazo: contorno, color: "#ffb626", grosor: 4.5 },
    { trazo: contorno, color: "#941638", grosor: 1.7, guiones: [2, 4] },
    { trazo: detalle, color: hilo, grosor: 2.8 },
  ];
}

export function Bordado({ contorno, detalle, hilo = "#75ebe4", lado, x, y }: {
  contorno: string; detalle: string; hilo?: string; lado: number; x?: number; y?: number;
}) {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" width={lado} height={lado} x={x} y={y}
      strokeLinecap="round" strokeLinejoin="round" fill="none">
      {puntadas(contorno, detalle, hilo).map(({ trazo, color, grosor, guiones }, i) => (
        <path key={i} d={trazo} stroke={color} strokeWidth={grosor} strokeDasharray={guiones?.join(" ")} />
      ))}
    </svg>
  );
}
