import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { Insignia } from "./Insignia";
import "./Hilos.css";

const hilos = [
  { motivo: "radio", color: "var(--oro)", recorrido: "M52 32H94C178 32 133 94 236 94" },
  { motivo: "document", color: "var(--turquesa)", recorrido: "M52 100H236" },
  { motivo: "mic", color: "#ff7791", recorrido: "M52 168H94C178 168 133 106 236 106" },
] as const;

export function Hilos() {
  const [repeticion, repetir] = useState(0);
  return (
    <section className="hilos">
      <div>
        <div className="kicker"><i />Demostración</div>
        <h2>El hilo de la investigación</h2>
        <p>Una emisora, un boletín y un testimonio. Cada hilo lleva una fuente al mismo punto de encuentro.</p>
        <button onClick={() => repetir((n) => n + 1)}>
          <RotateCcw size={17} /> Reproducir recorrido
        </button>
      </div>
      <Recorrido key={repeticion} animar={repeticion > 0} />
    </section>
  );
}

export function Recorrido({ animar = true }) {
  return (
      <svg className="recorrido" viewBox="0 0 340 200" aria-hidden="true" fill="none">
        {hilos.map(({ motivo, color, recorrido }, i) => (
          <g key={recorrido} stroke={color} strokeWidth="3">
            <path d={recorrido} strokeDasharray="4 5" opacity="0.5" />
            {animar && (
              <path className="hebra" d={recorrido} pathLength="1" style={{ animationDelay: `${i * 0.55}s` }} />
            )}
            <circle cx="32" cy={32 + i * 68} r="20" />
            <Insignia motivo={motivo} x={18} y={18 + i * 68} lado={28} />
          </g>
        ))}
        <image href="./marca.svg" x="222" y="58" width="96" height="84" />
      </svg>
  );
}
