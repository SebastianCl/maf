import { useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { enlaceWeb, porcentaje, type Resultado } from "./api";
import { Carousel } from "./components/Carousel";
import { BudgetDonut } from "./components/BudgetDonut";
import { Compartir } from "./components/Compartir";
import { ASCIIWake } from "./components/ASCIIWake";
import { Insignia } from "./components/Insignia";

const secciones = [
  { id: "fuentes", label: "Fuentes", target: "fuentes" },
  { id: "consenso", label: "Consenso", target: "consenso" },
  { id: "posturas", label: "Posturas", target: "posturas" },
  { id: "enlaces", label: "Enlaces", target: "enlaces" },
] as const;

const posturas = [
  { id: "respalda", nombre: "Respalda", name: "Respaldan", hue: "#075c57" },
  { id: "contradice", nombre: "Contradice", name: "Contradicen", hue: "#a72e20" },
  { id: "neutral", nombre: "Neutral", name: "Neutrales", hue: "#49336a" },
];

export default function Exploracion({ resultado, volver }: { resultado: Resultado; volver: () => void }) {
  const [seleccion, elegir] = useState<string>();
  const [indice, activar] = useState(0);
  const [citaLarga, marcarCitaLarga] = useState(false);
  const vistaCita = useRef<HTMLParagraphElement>(null);
  const textoCita = useRef<HTMLSpanElement>(null);
  const dialogoCita = useRef<HTMLDialogElement>(null);
  const { fuentes, consenso } = resultado;
  const tarjetas = fuentes.map((f, i) => {
    const postura = posturas.find(p => p.id === f.postura) ?? posturas[2];
    return {
      id: String(i), name: f.dominio || "Fuente " + (i + 1), kind: "document" as const,
      type: postura.nombre, color: postura.hue, postura: postura.id,
    };
  });
  const segmentos = posturas.map(p => ({
    ...p, amount: tarjetas.filter(t => t.postura === p.id).length,
  }));
  const actual = fuentes[indice];
  const tarjetaActual = tarjetas[indice];
  const cita = actual?.cita ? `«${actual.cita}»` : "";
  useLayoutEffect(() => {
    const vista = vistaCita.current;
    const texto = textoCita.current;
    if (!vista || !texto || !cita) {
      marcarCitaLarga(false);
      return;
    }
    const medir = () => marcarCitaLarga(texto.offsetHeight > vista.clientHeight);
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(vista);
    observador.observe(texto);
    return () => observador.disconnect();
  }, [cita]);
  return <>
    <button className="volver-resultado" onClick={volver}><ArrowLeft /> Volver al resultado</button>
    <article className="evidencias">
      <div className="cabecera-evidencias">
        <h1>Evidencia de la verificación</h1>
        <Compartir resultado={resultado} />
      </div>
      <ASCIIWake nodes={secciones} />
      <section className="capitulo capitulo-fuentes">
        <div>
          <div className="kicker"><i />Fuentes</div>
          <h2 id="fuentes" tabIndex={-1}>¿Qué dice cada fuente?</h2>
          <p>Explora las citas que encontró MAF. El puntaje muestra la confiabilidad del dominio al verificar esta noticia.</p>
        </div>
        <div className="fuentes">
          <Carousel label="Fuentes de la noticia" items={tarjetas} onChange={id => activar(Number(id))} />
        </div>
        {actual && <div className="detalle-fuente" data-postura={tarjetaActual.postura}>
          <div aria-live="polite" aria-atomic="true">
            <div className="cabecera-fuente">
              <Insignia motivo={tarjetaActual.kind} lado={36} />
              <strong title={tarjetaActual.name}>{tarjetaActual.name}</strong>{" "}
              <span>· {tarjetaActual.type}</span>
            </div>
            <p className="vista-cita" ref={vistaCita}>
              <span ref={textoCita}>{cita || "Esta fuente no incluye una cita."}</span>
            </p>
          </div>
          <div className="acciones-cita">
            {citaLarga && <button type="button" onClick={() => dialogoCita.current?.showModal()}>
              Leer cita completa
            </button>}
          </div>
          <div className="enlace-fuente">
            <span>Puntaje MAF · {porcentaje(actual.puntaje)}</span>
            {enlaceWeb(actual.url) && <a href={actual.url} target="_blank" rel="noopener noreferrer">
              Abrir fuente <ArrowUpRight size={18} /></a>}
          </div>
          <dialog className="ficha dialogo-cita" ref={dialogoCita} aria-label="Cita completa">
            <h2>Cita completa</h2>
            <strong>{tarjetaActual.name}</strong>
            <blockquote>{cita}</blockquote>
            <button type="button" autoFocus onClick={() => dialogoCita.current?.close()}>Cerrar</button>
          </dialog>
        </div>}
      </section>
      <section className="capitulo">
        <div>
          <div className="kicker"><i />Consenso ponderado</div>
          <h2 id="consenso" tabIndex={-1}>¿Cómo se relacionan las fuentes?</h2>
          <p>El gráfico cuenta fuentes por postura. Para calcular el consenso, MAF toma un voto por dominio, excluye las posturas neutrales y pondera cada voto por su confiabilidad.</p>
          <p className="valor">Consenso de MAF <strong>{consenso.toLocaleString("es-CO", { signDisplay: "exceptZero" })}</strong></p>
          <p>La escala va de −1 (desmentida) a +1 (respaldada). {resultado.veredicto === "Sin evidencia suficiente" && "El peso de la evidencia no alcanzó el mínimo para decidir."}</p>
        </div>
        <div className="comparison" id="posturas" tabIndex={-1}>
          <BudgetDonut segments={segmentos} selectedId={seleccion} onSelect={elegir} />
          <p role="status">{seleccion ? tarjetas.filter(t => t.postura === seleccion).map(t => t.name).join(" · ") :
            "Elige una postura para identificar sus fuentes."}</p>
        </div>
      </section>
      <section className="capitulo">
        <h2 id="enlaces" tabIndex={-1}>Enlaces consultados</h2>
        <ol className="referencias">{fuentes.map((f, i) =>
          <li key={i}>
            {enlaceWeb(f.url) ? <a href={f.url} target="_blank" rel="noopener noreferrer">
              {tarjetas[i].name} <ArrowUpRight size={16} /></a> : tarjetas[i].name}
            <span>{tarjetas[i].type} · {porcentaje(f.puntaje)}</span>
          </li>)}
        </ol>
      </section>
    </article>
  </>;
}
