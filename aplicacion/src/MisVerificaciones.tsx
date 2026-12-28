import { ArrowRight } from "lucide-react";
import { mostrarFecha, type EntradaHistorial } from "./historial";

function etiquetaOrigen({ url, resultado }: EntradaHistorial) {
  if (!url) return "Captura";
  if (resultado.procedencia) return "Instagram";
  return new URL(url).hostname;
}

export function MisVerificaciones({ entradas, abrir }: {
  entradas: EntradaHistorial[];
  abrir: (entrada: EntradaHistorial) => void;
}) {
  const grupos = new Map<string, EntradaHistorial[]>();
  for (const entrada of entradas) {
    const clave = entrada.resultado.revision && entrada.url ? entrada.url : entrada.id;
    const grupo = grupos.get(clave);
    if (grupo) grupo.push(entrada);
    else grupos.set(clave, [entrada]);
  }

  return <section className="historial" aria-labelledby="titulo-historial">
    <h1 id="titulo-historial">Mis <em>verificaciones</em></h1>
    <p>Resultados guardados en este navegador.</p>
    {!grupos.size ? <p className="historial-vacio">Las noticias que verifiques aparecerán aquí.</p> :
      <ul className="historial-lista">{Array.from(grupos, ([clave, [ultima, ...anteriores]]) =>
        <li key={clave} className="historial-fila">
          <button className="historial-abrir" onClick={() => abrir(ultima)}>
            <span>
              <small>{etiquetaOrigen(ultima)} · {ultima.resultado.veredicto} · <time dateTime={ultima.fecha}>{mostrarFecha(ultima.fecha)}</time></small>
              <strong>{ultima.resultado.afirmacion || "Verificación sin afirmación"}</strong>
            </span>
            <ArrowRight aria-hidden="true" />
          </button>
          {anteriores.length > 0 && <details>
            <summary>Análisis anteriores ({anteriores.length})</summary>
            <ul>{anteriores.map(entrada => <li key={entrada.id}>
              <button className="secundaria" onClick={() => abrir(entrada)}>
                <time dateTime={entrada.fecha}>{mostrarFecha(entrada.fecha)}</time> · {entrada.resultado.veredicto}
              </button>
            </li>)}</ul>
          </details>}
        </li>)}</ul>}
  </section>;
}
