import { StrictMode, lazy, Suspense, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { ArrowUp, ChartNoAxesColumn, Moon, ScanSearch, Sun } from "lucide-react";
import "./styles/base.css";
import "./styles/portada.css";
import { Logotipo } from "./components/Logotipo";
import { Portada } from "./Portada";
import { Ranking } from "./Ranking";
import type { Resultado } from "./api";
import "./styles/aplicacion.css";

const Exploracion = lazy(() => import("./Exploracion"));

function Aplicacion() {
  const [resultado, guardar] = useState<Resultado>();
  const [ruta, navegar] = useState(location.hash === "#ranking" ? "#ranking" : "");
  const [oscuro, cambiarTema] = useState(() => matchMedia("(prefers-color-scheme: dark)").matches);
  const principal = useRef<HTMLElement>(null);
  const ranking = ruta === "#ranking";
  const detalle = ruta === "#evidencia" && resultado;
  useEffect(() => {
    document.documentElement.dataset.theme = oscuro ? "dark" : "light";
  }, [oscuro]);
  useEffect(() => {
    function actualizar() {
      navegar(location.hash === "#evidencia" && !resultado ? "" : location.hash);
      if (!["#inicio", "#lectura"].includes(location.hash)) {
        principal.current?.focus({ preventScroll: true });
        window.scrollTo(0, 0);
      }
    }
    window.addEventListener("hashchange", actualizar);
    return () => window.removeEventListener("hashchange", actualizar);
    if (location.hash === "#evidencia" && !resultado) history.replaceState(null, "", "#verificar");
  }, [resultado]);
  useEffect(() => {
    document.title = (ranking ? "Ranking de fuentes" : detalle ? "Evidencias" : "Verificar") + " · MAF";
  }, [ranking, detalle]);

  const ir = (destino: string) => {
    if (location.hash === "#" + destino) navegar(location.hash);
    else location.hash = destino;
  };
  return <>
    <a className="skip" href="#lectura" onClick={e => {
      e.preventDefault();
      principal.current?.focus();
    }}>Saltar al contenido</a>
    <header id="inicio">
      <div className="wrap bar">
        <button className="brand" onClick={() => ir("verificar")} title="Ir al inicio">
          <img src="./marca.svg" width="52" height="45" alt="" />
          <Logotipo /><span>Mejor Asegurar <br />Fuentes</span>
        </button>
        <nav aria-label="Principal">
          <button aria-current={!ranking ? "page" : undefined} onClick={() => ir("verificar")}>
            <ScanSearch />Verificar
          </button>
          <button aria-current={ranking ? "page" : undefined} onClick={() => ir("ranking")}>
            <ChartNoAxesColumn />Ranking de fuentes
          </button>
        </nav>
        <button className="theme" aria-label={oscuro ? "Activar tema claro" : "Activar tema oscuro"}
          onClick={() => cambiarTema(!oscuro)}>{oscuro ? <Sun /> : <Moon />}</button>
      </div>
    </header>
    <main className="wrap" id="lectura" ref={principal} tabIndex={-1}>
      {/* La entrada, la confirmación y el resultado viven solo en esta pestaña. */}
      <div hidden={ranking || !!detalle}>
        <Portada resultado={resultado} guardar={guardar} explorar={() => ir("evidencia")} />
      </div>
      {ranking && <Ranking />}
      {detalle && <Suspense fallback={<p role="status">Abriendo evidencias…</p>}>
        <Exploracion resultado={detalle} volver={() => ir("verificar")} />
      </Suspense>}
    </main>
    <footer className="wrap">
      <span>MAF · Mejor Asegurar Fuentes</span>
      <a href="#inicio" onClick={e => {
        e.preventDefault();
        window.scrollTo(0, 0);
        document.querySelector<HTMLButtonElement>(".brand")?.focus();
      }}>Volver arriba <ArrowUp size={17} /></a>
    </footer>
  </>;
}

createRoot(document.getElementById("root")!).render(<StrictMode><Aplicacion /></StrictMode>);
