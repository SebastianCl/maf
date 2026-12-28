import { StrictMode, useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { Newspaper, LayoutGrid, Moon, Sun, ArrowUp, ArrowLeft, ScanSearch } from "lucide-react";
import "./styles/base.css";
import { Article } from "./views/Article";
import { Gallery } from "./views/Gallery";
import { Portada } from "./views/Portada";
import { Logotipo } from "./components/Logotipo";
import { story } from "./mocks/story";

const vistas = {
  verificar: { titulo: "Verificar", Icono: ScanSearch },
  noticia: { titulo: "Noticia", Icono: Newspaper },
  galeria: { titulo: "Galería", Icono: LayoutGrid },
};
type Vista = keyof typeof vistas;

function vistaActual(): Vista {
  const hash = location.hash;
  if (hash.startsWith("#ejemplo-") || hash === "#galeria") return "galeria";
  return ["", "#inicio", "#lectura", "#verificar"].includes(hash) ? "verificar" : "noticia";
}

function App() {
  const [vista, cambiar] = useState(vistaActual);
  const [enRecorrido, conectar] = useState(Boolean(history.state?.recorrido));
  const [dark, setDark] = useState(
    () => matchMedia("(prefers-color-scheme: dark)").matches,
  );
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    const follow = () => {
      if (!["#inicio", "#lectura"].includes(location.hash)) {
        cambiar(vistaActual());
        conectar(Boolean(history.state?.recorrido));
      }
    };
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, []);
  useEffect(() => {
    if (vista === "galeria")
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [vista]);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);
  useEffect(() => {
    document.title = (vista === "noticia" ? story.title : vistas[vista].titulo) + " · MAF";
  }, [vista]);
  function mostrar(destino: Vista, recorrido = false) {
    const hash = destino === "verificar" ? "" : `#${destino}`;
    function navegar() {
      // El historial solo recuerda que se abrió el ejemplo, nunca la entrada.
      if (recorrido && destino === "noticia") history.replaceState({ recorrido }, "");
      if (location.hash !== hash)
        history.pushState({ recorrido }, "", location.pathname + location.search + hash);
      else history.replaceState({ recorrido }, "");
      conectar(recorrido);
      cambiar(destino);
      window.scrollTo({ top: 0, behavior: "instant" });
      main.current?.focus({ preventScroll: true });
    }
    if (recorrido && document.startViewTransition && matchMedia("(prefers-reduced-motion: no-preference)").matches) {
      document.startViewTransition(() => flushSync(navegar));
    } else navegar();
  }
  return (
    <>
      <a className="skip" href="#lectura">
        Saltar al contenido
      </a>
      <header id="inicio">
        <div className="wrap bar">
          <button
            className="brand"
            onClick={() => mostrar("verificar")}
            title="Ir al inicio"
          >
            <img src="./marca.svg" width="52" height="45" alt="" />
            <Logotipo />
            <span>
              Mejor Asegurar <br />
              Fuentes
            </span>
          </button>
          <nav aria-label="Principal">
            {(Object.keys(vistas) as Vista[]).map((id) => {
              const { Icono, titulo } = vistas[id];
              return (
                <button key={id} onClick={() => mostrar(id)} aria-current={vista === id ? "page" : undefined}>
                  <Icono /> {titulo}
                </button>
              );
            })}
          </nav>
          <button
            className="theme"
            aria-label={dark ? "Activar tema claro" : "Activar tema oscuro"}
            onClick={() => setDark(!dark)}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
        </div>
      </header>
      <main className="wrap" id="lectura" ref={main} tabIndex={-1}>
        {vista === "verificar" && (
          <Portada key={String(enRecorrido)} recuperar={enRecorrido} abrirNoticia={() => mostrar("noticia", true)} />
        )}
        {vista === "galeria" && <Gallery />}
        {vista === "noticia" && enRecorrido && (
          <button className="volver-resultado" onClick={() => mostrar("verificar", true)}>
            <ArrowLeft size={17} /> Volver al resultado
          </button>
        )}
        {vista === "noticia" && <Article />}
      </main>
      <footer className="wrap">
        <span>MAF · Mejor Asegurar Fuentes</span>
        <a href="#inicio">
          Volver arriba <ArrowUp size={17} />
        </a>
      </footer>
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
