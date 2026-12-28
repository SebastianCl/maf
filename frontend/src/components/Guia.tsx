import { useRef, useState } from "react";
import { ArrowRight, CircleHelp, X } from "lucide-react";
import { Personaje } from "./Personaje";
import { Recorrido } from "./Hilos";
import { Logotipo } from "./Logotipo";
import "./Guia.css";

const pasos = [
  {
    titulo: "¿Qué dice la noticia?",
    texto: "Primero se identifica la afirmación que se puede comprobar. Si un titular anuncia que el puente volvió a abrir, ¿se refiere a peatones, a vehículos o a ambos?",
    imagen: <Personaje encuadre="libreta" />,
  },
  {
    titulo: "¿Quién lo confirma?",
    texto: "MAF contrasta la afirmación con otras fuentes. Si un medio publica varias notas en el mismo dominio, solo cuenta un voto. Cada voto pesa según la confiabilidad de la fuente.",
    imagen: <Recorrido animar={false} />,
  },
  {
    titulo: "¿Qué muestra la evidencia?",
    texto: "La afirmación puede quedar respaldada, desmentida o en disputa. Si falta evidencia, MAF lo indica. Prueba el caso ficticio del puente para comparar los cuatro escenarios.",
    imagen: <Logotipo />,
  },
];

export function Guia({ probar }: { probar: () => void }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [indice, ir] = useState(0);
  const paso = pasos[indice];
  const ultimo = indice === pasos.length - 1;

  return (
    <>
      <button type="button" className="ayuda" onClick={() => dialogo.current?.showModal()}>
        <CircleHelp /> ¿Cómo funciona MAF?
      </button>
      <dialog className="guia" ref={dialogo} aria-label="Cómo funciona MAF" onClose={() => ir(0)}>
        <button type="button" className="cerrar" aria-label="Cerrar guía" onClick={() => dialogo.current?.close()}>
          <X />
        </button>
        <div className="ilustracion-guia" aria-hidden="true">{paso.imagen}</div>
        <div aria-live="polite" aria-atomic="true">
          <div className="kicker"><i />Paso {indice + 1} de {pasos.length}</div>
          <h2>{paso.titulo}</h2>
          <p>{paso.texto}</p>
        </div>
        <div className="pasos-guia">
          <button type="button" className="secundaria" disabled={!indice} onClick={() => ir(indice - 1)}>Anterior</button>
          <button type="button" className="cosido" onClick={() => {
            if (!ultimo) return ir(indice + 1);
            dialogo.current?.close();
            probar();
          }}>
            {ultimo ? "Probar ejemplo" : "Siguiente"} <ArrowRight />
          </button>
        </div>
      </dialog>
    </>
  );
}
