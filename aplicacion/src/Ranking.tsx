import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { clasificacion, porcentaje, type Dominio } from "./api";
import { Personaje } from "./components/Personaje";

export function Ranking() {
  const [filas, mostrar] = useState<Dominio[]>();
  const [error, avisar] = useState(false);
  const [intento, reintentar] = useState(0);
  useEffect(() => {
    const control = new AbortController();
    avisar(false);
    clasificacion(control.signal).then(datos => {
      if (!control.signal.aborted) mostrar(datos);
    }).catch(() => { if (!control.signal.aborted) avisar(true); });
    return () => control.abort();
  }, [intento]);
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
        <table aria-label="Ranking de fuentes por confiabilidad">
          <thead><tr>
            <th scope="col">Dominio</th><th scope="col">Puntaje</th>
            <th scope="col">Apariciones</th><th scope="col">Aciertos</th>
          </tr></thead>
          <tbody>{filas.map(f => <tr key={f.dominio}>
            <th scope="row">{f.dominio}</th>
            <td data-etiqueta="Puntaje"><strong>{porcentaje(f.puntaje)}</strong></td>
            <td data-etiqueta="Apariciones">{f.apariciones}</td>
            <td data-etiqueta="Aciertos">{f.aciertos}</td>
          </tr>)}</tbody>
        </table>}
  </section>;
}
