import { StrictMode, useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import { Newspaper, LayoutGrid, Moon, Sun, ArrowUp } from "lucide-react";
import "./styles/base.css";
import { Article } from "./views/Article";
import { Gallery } from "./views/Gallery";
import { story } from "./mocks/story";

function App() {
  const [gallery, setGallery] = useState(() =>
    location.hash.startsWith("#ejemplo-"),
  );
  const [dark, setDark] = useState(
    () => matchMedia("(prefers-color-scheme: dark)").matches,
  );
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    const follow = () => {
      if (location.hash.startsWith("#ejemplo-")) setGallery(true);
      else if (
        location.hash &&
        location.hash !== "#inicio" &&
        location.hash !== "#lectura"
      )
        setGallery(false);
    };
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, []);
  useEffect(() => {
    if (gallery)
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [gallery]);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);
  useEffect(() => {
    document.title = (gallery ? "Galería" : story.title) + " · MAF";
  }, [gallery]);
  function show(next: boolean) {
    if (location.hash)
      history.replaceState(null, "", location.pathname + location.search);
    setGallery(next);
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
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
            onClick={() => show(false)}
            title="Ir al inicio"
          >
            <img src="./marca.svg" width="52" height="45" alt="" />
            MAF
            <span>
              Mejor Asegurar <br />
              Fuentes
            </span>
          </button>
          <nav aria-label="Principal">
            <button
              onClick={() => show(false)}
              aria-current={!gallery ? "page" : undefined}
            >
              <Newspaper />
              Noticia
            </button>
            <button
              onClick={() => show(true)}
              aria-current={gallery ? "page" : undefined}
            >
              <LayoutGrid />
              Galería
            </button>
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
        {gallery ? <Gallery /> : <Article />}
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
