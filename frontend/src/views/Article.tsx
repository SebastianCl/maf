import { useState, useEffect, lazy, Suspense } from "react";
import {
  ArrowUpRight,
  ArrowDownRight,
  Bookmark,
  Link2,
  Check,
  Clock3,
  CalendarDays,
  ScanSearch,
} from "lucide-react";
import { ASCIIWake } from "../components/ASCIIWake";
import { Carousel } from "../components/Carousel";
import { Personaje } from "../components/Personaje";
import { Compartir } from "../components/Compartir";
import { ejemplos } from "../components/Dictamen";
import { nodes, story, positions, type Source } from "../mocks/story";
import cover from "../assets/puente.webp";
import "../styles/story.css";

const Chart = lazy(async () => ({
  default: (await import("../components/BudgetDonut")).BudgetDonut,
}));
const Lens = lazy(async () => ({
  default: (await import("../components/GlassBubble")).GlassBubble,
}));

export function Comparison({ sources }: { sources: readonly Source[] }) {
  const [selected, setSelected] = useState<string>();
  const segments = positions.map((p) => ({
    ...p,
    amount: sources.filter((s) => s.stance === p.id).length,
  }));
  return (
    <div className="comparison">
      <Suspense fallback={<p>Cargando gráfico…</p>}>
        <Chart
          segments={segments}
          selectedId={selected}
          onSelect={setSelected}
        />
      </Suspense>
      <p role="status">
        {selected
          ? sources
              .filter((s) => s.stance === selected)
              .map((s) => s.name)
              .join(" · ")
          : sources.length > 0
            ? "Elige una postura para identificar sus fuentes."
            : ""}
      </p>
    </div>
  );
}

export function Notice({ missing = false }: { missing?: boolean }) {
  return (
    <Suspense fallback={<p>{story.notice.detail}</p>}>
      <Lens
        key={String(missing)}
        {...story.notice}
        src={missing ? "data:," : story.notice.src}
      />
    </Suspense>
  );
}

function Actions() {
  const [saved, setSaved] = useState(false);
  const [message, say] = useState("");
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => say(""), 2600);
    return () => clearTimeout(timer);
  }, [message]);
  function save() {
    setSaved(!saved);
    say(saved ? "Marcador eliminado" : "Marcada en esta vista");
  }
  async function copy() {
    const url = location.href.split("#")[0] + "#noticia";
    try {
      await navigator.clipboard.writeText(url);
      say("Enlace copiado");
    } catch {
      window.prompt("Copia el enlace de la noticia", url);
    }
  }
  return (
    <div className="actions">
      <button
        title="Marcar noticia"
        aria-label="Marcar noticia"
        aria-pressed={saved}
        onClick={save}
      >
        <Bookmark fill={saved ? "currentColor" : "none"} />
      </button>
      <button title="Copiar enlace" aria-label="Copiar enlace" onClick={copy}>
        {message === "Enlace copiado" ? <Check /> : <Link2 />}
      </button>
      <span className="toast" role="status">
        {message}
      </span>
    </div>
  );
}

function Hero() {
  return (
    <div className="hero">
      <div className="intro">
        <div className="kicker">
          <Personaje encuadre="retrato" />
          Noticia de demostración
        </div>
        <h1>
          El puente del pueblo <em>vuelve a abrir</em>
        </h1>
        <p>{story.intro}</p>
        <div className="metadata">
          <time dateTime="2026-05-14">
            <CalendarDays />
            14 may 2026
          </time>
          <span>
            <Clock3 />3 min de lectura
          </span>
          <Actions />
        </div>
      </div>
      <img
        className="cover"
        width="1536"
        height="1024"
        src={cover}
        alt="Una reportera con libreta y lápiz contempla el puente de El Remanso sobre el río."
        fetchPriority="high"
      />
    </div>
  );
}

const titles = [
  "¿De dónde salió la noticia?",
  "Un aviso a la entrada del puente",
  "¿Se puede cruzar en vehículo?",
  "Qué dicen las fuentes",
];
const copy = [
  <>
    En el primer boletín del día se oyó una frase que pronto recorrió El
    Remanso.<blockquote>«{story.claim}»</blockquote>Comparamos el anuncio con
    cuatro relatos y documentos de la zona.
  </>,
  story.context,
  story.explanation,
  "Agrupamos las cinco fuentes según su postura frente al anuncio de apertura total. El gráfico cuenta fuentes. El peso que pueda tener cada una en la verificación se evalúa aparte.",
];

export function Article() {
  const [active, setActive] = useState<string>();
  useEffect(() => {
    const sections = nodes.map((node) => document.getElementById(node.id)!);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) setActive(entry.target.id);
      },
      { rootMargin: "0px 0px -55% 0px" },
    );
    sections.forEach((el) => observer.observe(el));
    const hash = location.hash.slice(1);
    sections.find((el) => el.id === hash)?.scrollIntoView();
    return () => observer.disconnect();
  }, []);
  const examples = [
    <Carousel label="Fuentes de la noticia" items={story.sources} />,
    <Notice />,
    <div className="finding">
      <ScanSearch size={38} />
      <small>Veredicto de ejemplo</small>
      <strong>{story.verdict}</strong>
      <span>El paso se habilitó solo para peatones.</span>
      <Compartir ejemplo={ejemplos[0]} />
    </div>,
    <Comparison sources={story.sources} />,
  ];
  return (
    <article>
      <Hero />
      <ASCIIWake nodes={nodes} activeId={active} />
      <div className="chapters">
        {nodes.map((node, i) => {
          const next = nodes[i + 1];
          return (
            <section
              key={node.id}
              aria-labelledby={node.id}
              className="chapter"
            >
              <div className="prose">
                <div className="kicker">
                  0{i + 1} <b /> {node.label}
                </div>
                <h2 id={node.id} tabIndex={-1}>
                  {titles[i]}
                </h2>
                <div className="story-text">{copy[i]}</div>
                <a className="jump" href={next ? "#" + next.id : "#inicio"}>
                  {next ? (
                    <>
                      Ir a {next.label}
                      <ArrowDownRight />
                    </>
                  ) : (
                    <>
                      Volver al inicio
                      <ArrowUpRight />
                    </>
                  )}
                </a>
              </div>
              {examples[i]}
            </section>
          );
        })}
      </div>
      <div className="signature">
        <Personaje encuadre="retrato" />
        <div>
          <strong>Redacción MAF</strong>
          <p>
            Historia y fuentes ficticias. Un homenaje al periodismo de campo.
          </p>
        </div>
      </div>
    </article>
  );
}
