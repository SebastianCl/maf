import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronUp, ChevronsUpDown, RefreshCw } from "lucide-react";
import { clasificacion, porcentaje, type Dominio } from "./api";
import { Personaje } from "./components/Personaje";
import { Search } from "./components/Search";

export function Ranking() {
  const [filas, mostrar] = useState<Dominio[]>();
  const [error, avisar] = useState(false);
  const [intento, reintentar] = useState(0);
  const [busqueda, buscar] = useState("");
  const [orden, ordenar] = useState<{ campo: keyof Dominio; direccion: "asc" | "desc" }>({ campo: "puntaje", direccion: "desc" });
  const [porPagina, cambiarPorPagina] = useState(10);
  const [pagina, cambiarPagina] = useState(1);
  useEffect(() => {
    const control = new AbortController();
    avisar(false);
    clasificacion(control.signal).then(datos => {
      if (!control.signal.aborted) mostrar(datos);
    }).catch(() => { if (!control.signal.aborted) avisar(true); });
    return () => control.abort();
  }, [intento]);
  const visibles = useMemo(() => {
    const consulta = busqueda.trim().toLocaleLowerCase("es");
    return [...(filas ?? [])]
      .filter(f => f.dominio.toLocaleLowerCase("es").includes(consulta))
      .sort((a, b) => {
        const comparacion = typeof a[orden.campo] === "string"
          ? String(a[orden.campo]).localeCompare(String(b[orden.campo]), "es")
          : Number(a[orden.campo]) - Number(b[orden.campo]);
        return (orden.direccion === "asc" ? 1 : -1) * comparacion;
      });
  }, [filas, busqueda, orden]);
  const paginas = Math.max(1, Math.ceil(visibles.length / porPagina));
  const paginaActual = Math.min(pagina, paginas);
  const paginaFilas = visibles.slice((paginaActual - 1) * porPagina, paginaActual * porPagina);
  function cambiarOrden(campo: keyof Dominio) {
    ordenar(actual => ({ campo, direccion: actual.campo === campo && actual.direccion === "asc" ? "desc" : "asc" }));
    cambiarPagina(1);
  }
  function encabezado(etiqueta: string, campo: keyof Dominio) {
    const activo = orden.campo === campo;
    const Icono = activo ? orden.direccion === "asc" ? ChevronUp : ChevronDown : ChevronsUpDown;
    return <th scope="col" aria-sort={activo ? orden.direccion === "asc" ? "ascending" : "descending" : "none"}>
      <button type="button" className="orden-ranking" onClick={() => cambiarOrden(campo)}>
        {etiqueta}<Icono size={15} aria-hidden="true" />
      </button>
    </th>;
  }
  return <section className="ranking">
    <div className="kicker"><Personaje encuadre="retrato" />Confiabilidad por dominio</div>
    <h1>Ranking de <em>fuentes</em></h1>
    <p>MAF asigna un puntaje inicial a cada dominio y lo ajusta según su coincidencia con el consenso en las verificaciones que cuentan para el aprendizaje.</p>
    {error ? <div role="alert">
      <p>No se pudo cargar el ranking.</p>
      <button className="secundaria" onClick={() => reintentar(intento + 1)}>
        <RefreshCw size={16} /> Volver a cargar
      </button>
    </div> : !filas ? <p role="status">Cargando fuentes…</p> :
      !filas.length ? <p role="status">Todavía no hay fuentes en el ranking.</p> :
        <>
        <div className="controles-ranking">
          <Search label="Buscar dominio" placeholder="Buscar dominio…"
            onValueChange={valor => { buscar(valor); cambiarPagina(1); }} />
          <span role="status">{visibles.length} {visibles.length === 1 ? "fuente" : "fuentes"}</span>
        </div>
        <div className="tabla-ranking-wrap">
        <table id="tabla-ranking" aria-label="Ranking de fuentes por confiabilidad">
          <thead><tr>
            {encabezado("Dominio", "dominio")}{encabezado("Puntaje", "puntaje")}
            {encabezado("Apariciones", "apariciones")}{encabezado("Aciertos", "aciertos")}
          </tr></thead>
          <tbody>{paginaFilas.map(f => <tr key={f.dominio}>
            <th scope="row">{f.dominio}</th>
            <td data-etiqueta="Puntaje"><strong>{porcentaje(f.puntaje)}</strong></td>
            <td data-etiqueta="Apariciones">{f.apariciones}</td>
            <td data-etiqueta="Aciertos">{f.aciertos}</td>
          </tr>)}</tbody>
        </table>
        </div>
        {visibles.length === 0 ? <p role="status">No hay dominios que coincidan con la búsqueda.</p> : <div className="paginacion-ranking">
          <label htmlFor="filas-ranking">Filas por página</label>
          <select id="filas-ranking" value={porPagina} onChange={evento => { cambiarPorPagina(Number(evento.target.value)); cambiarPagina(1); }}>
            {[10, 25, 50].map(cantidad => <option key={cantidad} value={cantidad}>{cantidad}</option>)}
          </select>
          <span aria-live="polite">{(paginaActual - 1) * porPagina + 1}–{Math.min(paginaActual * porPagina, visibles.length)} de {visibles.length}</span>
          <button type="button" className="secundaria" onClick={() => cambiarPagina(Math.max(1, paginaActual - 1))} disabled={paginaActual === 1}>Anterior</button>
          <button type="button" className="secundaria" onClick={() => cambiarPagina(Math.min(paginas, paginaActual + 1))} disabled={paginaActual === paginas}>Siguiente</button>
        </div>}
        </>}
  </section>;
}
