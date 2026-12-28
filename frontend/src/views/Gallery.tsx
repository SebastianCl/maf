import { useState } from "react";
import { ASCIIWake } from "../components/ASCIIWake";
import { Carousel } from "../components/Carousel";
import { Reporter } from "../components/Reporter";
import { story } from "../mocks/story";
import { Notice, Comparison } from "./Article";

const targets = [
  { id: "cards", label: "Carrusel", target: "ejemplo-fuente" },
  { id: "glass", label: "Lente", target: "ejemplo-contexto" },
  { id: "portrait", label: "Reportera", target: "ejemplo-verificacion" },
  { id: "chart", label: "Gráfico", target: "ejemplo-relacion" },
] as const;
const cases = ["Completo", "Una fuente", "Sin datos", "Texto largo"] as const;
const captions = [
  "Escucha · Encabezado",
  "Concentración · Estado vacío",
  "Firma · Cierre",
];

export function Gallery() {
  const [mode, select] = useState<(typeof cases)[number]>("Completo");
  const [missing, setMissing] = useState(false);
  const items =
    mode === "Sin datos"
      ? []
      : mode === "Una fuente"
        ? story.sources.slice(0, 1)
        : mode === "Texto largo"
          ? story.sources.map((s) => ({
              ...s,
              excerpt:
                s.excerpt + " " + story.context + " " + story.explanation,
            }))
          : story.sources;
  return (
    <div className="gallery">
      <div className="kicker">
        <i />
        Sistema visual MAF
      </div>
      <h1>Galería de componentes</h1>
      <div className="filters" role="group" aria-label="Datos de prueba">
        {cases.map((c) => (
          <button key={c} aria-pressed={mode === c} onClick={() => select(c)}>
            {c}
          </button>
        ))}
      </div>
      <h2>ASCII wake</h2>
      <ASCIIWake nodes={targets} title="Explora la galería" />
      <div className="samples">
        <section>
          <h2 id="ejemplo-fuente" tabIndex={-1}>
            Carousel
          </h2>
          <Carousel items={items} label="Ejemplo de carrusel" />
        </section>
        <section>
          <h2 id="ejemplo-contexto" tabIndex={-1}>
            Glass bubble
          </h2>
          <Notice missing={missing} />
          <label>
            <input
              type="checkbox"
              checked={missing}
              onChange={(e) => setMissing(e.target.checked)}
            />{" "}
            Simular imagen ausente
          </label>
        </section>
        <section>
          <h2 id="ejemplo-verificacion" tabIndex={-1}>
            La reportera
          </h2>
          <div className="portraits">
            {(["listen", "notes", "signature"] as const).map((variant, i) => (
              <figure key={variant}>
                <Reporter
                  variant={variant}
                  label={captions[i].split(" · ")[0]}
                />
                <figcaption>{captions[i]}</figcaption>
              </figure>
            ))}
          </div>
        </section>
        <section>
          <h2 id="ejemplo-relacion" tabIndex={-1}>
            Budget donut
          </h2>
          <Comparison sources={items} key={mode} />
        </section>
      </div>
    </div>
  );
}
