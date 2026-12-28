import type { Resultado } from "./api";

export type EntradaHistorial = {
  id: string;
  url?: string;
  fecha: string;
  resultado: Resultado;
};

export const prefijoHistorial = "maf:verificacion:";

export function registrar(resultado: Resultado, url?: string): EntradaHistorial {
  const id = url && resultado.revision
    ? JSON.stringify([url, resultado.revision])
    : Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-");
  const fecha = resultado.fecha_analisis ?? new Date().toISOString();
  return { id, fecha, resultado, url };
}

export function leerHistorial(): EntradaHistorial[] {
  try {
    const entradas: EntradaHistorial[] = [];
    for (const clave of Object.keys(localStorage)) {
      if (!clave.startsWith(prefijoHistorial)) continue;
      try {
        const entrada = JSON.parse(localStorage.getItem(clave) ?? "null");
        if (typeof entrada?.id === "string" && Number.isFinite(Date.parse(entrada.fecha)) &&
            Array.isArray(entrada.resultado?.fuentes) && typeof entrada.resultado.veredicto === "string") {
          entradas.push(entrada);
        }
      } catch {
        // Una entrada ilegible no impide recuperar el resto del historial.
      }
    }
    return entradas.sort((a, b) => Date.parse(b.fecha) - Date.parse(a.fecha) || b.fecha.localeCompare(a.fecha));
  } catch {
    return [];
  }
}

export function guardarEntrada(entrada: EntradaHistorial) {
  // Guardar cada revisión por separado evita pisar las incorporaciones de otra pestaña.
  localStorage.setItem(prefijoHistorial + entrada.id, JSON.stringify(entrada));
}

const formatoFecha = new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "medium" });

export function mostrarFecha(fecha: string) {
  return formatoFecha.format(new Date(fecha));
}
