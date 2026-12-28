import { createRoot } from "react-dom/client";
import { Carousel } from "../src/components/Carousel";
import { ASCIIWake } from "../src/components/ASCIIWake";
import { Comparison, Notice } from "../src/views/Article";
import { nodes, story } from "../src/mocks/story";
import "../src/styles/base.css";

function Example({ name }: { name: string }) {
  const target = (n: (typeof nodes)[number]) => ({ ...n, target: name + n.id });
  return (
    <section aria-label={name}>
      <ASCIIWake
        nodes={[
          target(nodes[0]),
          target(nodes[1]),
          target(nodes[2]),
          target(nodes[3]),
        ]}
      />
      <div id={name + "fuente"}>
        <Carousel label={name} items={story.sources} />
      </div>
      <div id={name + "contexto"}>
        <Notice />
      </div>
      <p id={name + "verificacion"}>{story.verdict}</p>
      <div id={name + "relacion"}>
        <Comparison sources={story.sources} />
      </div>
    </section>
  );
}
createRoot(document.querySelector("main")!).render(
  <div className="samples">
    <Example name="A" />
    <Example name="B" />
  </div>,
);
