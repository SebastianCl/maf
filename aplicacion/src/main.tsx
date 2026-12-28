import { StrictMode, lazy, Suspense, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { ArrowUp, ChartNoAxesColumn, History, Moon, ScanSearch, Sun } from "lucide-react";
import "./styles/base.css";
import "./styles/portada.css";
import { Logotipo } from "./components/Logotipo";
import { Portada } from "./Portada";
import { Ranking } from "./Ranking";
import { MisVerificaciones } from "./MisVerificaciones";
import { guardarEntrada, leerHistorial, prefijoHistorial, registrar, type EntradaHistorial } from "./historial";
import type { Resultado } from "./api";
import "./styles/aplicacion.css";
import "./styles/historial.css";

const Exploracion = lazy(() => import("./Exploracion"));

function Aplicacion() {
  const [entrada, seleccionar] = useState<EntradaHistorial>();
  const [entradas, cargarHistorial] = useState(leerHistorial);
  const [desdeHistorial, marcarOrigen] = useState(false);
  const [apertura, contarApertura] = useState(0);
  const [errorHistorial, avisarHistorial] = useState(false);
  const [ruta, navegar] = useState(() => ["#ranking", "#historial"].includes(location.hash) ? location.hash : "");
  const [oscuro, cambiarTema] = useState(() => matchMedia("(prefers-color-scheme: dark)").matches);
  const principal = useRef<HTMLElement>(null);
  const ranking = ruta === "#ranking";
  const historial = ruta === "#historial";
  const resultado = entrada?.resultado;
  const actualizarEnlace = !!entrada?.resultado.revision && !entradas.some(guardada =>
    guardada.url === entrada.url && guardada.fecha > entrada.fecha && guardada.resultado.revision);
  const detalle = ruta === "#evidencia" && resultado;
  useEffect(() => {
    document.documentElement.dataset.theme = oscuro ? "dark" : "light";
  }, [oscuro]);
  useEffect(() => {
    const actualizar = (e: StorageEvent) => {
      if (!e.key || e.key.startsWith(prefijoHistorial)) cargarHistorial(leerHistorial());
    };
    window.addEventListener("storage", actualizar);
    return () => window.removeEventListener("storage", actualizar);
  }, []);
  useEffect(() => {
    if (location.hash === "#evidencia" && !resultado) history.replaceState(null, "", "#verificar");
    function actualizar() {
      navegar(location.hash === "#evidencia" && !resultado ? "" : location.hash);
      if (!["#inicio", "#lectura"].includes(location.hash)) {
        principal.current?.focus({ preventScroll: true });
        window.scrollTo(0, 0);
      }
    }
    window.addEventListener("hashchange", actualizar);
    return () => window.removeEventListener("hashchange", actualizar);
  }, [resultado]);
  useEffect(() => {
    document.title = (ranking ? "Ranking de fuentes" : historial ? "Mis verificaciones" : detalle ? "Evidencias" : "Verificar") + " · MAF";
  }, [ranking, historial, detalle]);

  const ir = (destino: string) => {
    if (location.hash === "#" + destino) navegar(location.hash);
    else location.hash = destino;
  };

  function guardar(resultado?: Resultado, url?: string) {
    if (!resultado) {
      seleccionar(undefined);
      marcarOrigen(false);
      return;
    }
    const nueva = registrar(resultado, url);
    seleccionar(nueva);
    try {
      guardarEntrada(nueva);
      cargarHistorial(leerHistorial());
      avisarHistorial(false);
    } catch {
      avisarHistorial(true);
    }
  }

  function abrir(guardada: EntradaHistorial) {
    contarApertura(valor => valor + 1);
    seleccionar(guardada);
    marcarOrigen(true);
    ir("verificar");
  }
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
          <button aria-current={!ranking && !historial ? "page" : undefined} onClick={() => ir("verificar")}>
            <ScanSearch />Verificar
          </button>
          <button aria-current={historial ? "page" : undefined} onClick={() => ir("historial")}>
            <History />Mis verificaciones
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
      {errorHistorial && <p className="aviso-historial" role="status">El navegador no pudo guardar este resultado en el historial.</p>}
      <div hidden={ranking || historial || !!detalle}>
        <Portada key={apertura} entrada={entrada} guardar={guardar} explorar={() => ir("evidencia")} actualizarEnlace={actualizarEnlace}
          volverHistorial={desdeHistorial ? () => ir("historial") : undefined} />
      </div>
      {ranking && <Ranking />}
      {historial && <MisVerificaciones entradas={entradas} abrir={abrir} />}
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
