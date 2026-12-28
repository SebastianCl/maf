export const letras = [
  { trazo: "M10 50V10L31 37 52 10V50", hilo: "#ff715a" },
  { trazo: "M73 50L92 10H98L117 50M82 36H108", hilo: "#ffb626" },
  { trazo: "M138 50V10H174M138 31H166", hilo: "#18bbc7" },
];

export function Logotipo() {
  return (
    <svg className="logotipo" role="img" aria-label="MAF" viewBox="0 0 184 60"
      fill="none" strokeLinecap="round" strokeLinejoin="round">
      {letras.map(({ trazo, hilo }) => (
        <g key={trazo}>
          <path d={trazo} stroke="currentColor" strokeWidth="18" />
          <path d={trazo} stroke={hilo} strokeWidth="8" />
          <path d={trazo} stroke="#211933" strokeWidth="3" strokeDasharray="4 6" />
        </g>
      ))}
    </svg>
  );
}
