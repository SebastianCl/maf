export interface Fuente {
  dominio: string;
  url: string;
  cita: string;
  postura: "respalda" | "contradice" | "neutral";
  puntaje: number;
}

export interface Resultado {
  estado?: "verificado";
  procedencia?: "enlace" | "material_aportado" | "editada";
  revision?: string;
  fecha_analisis?: string;
  afirmacion: string;
  resumen: string;
  veredicto: string;
  consenso: number;
  fuentes: Fuente[];
}

export type PasoInstagram =
  | { estado: "requiere_material"; mensaje: string }
  | { estado: "requiere_confirmacion"; confirmacion: string; afirmacion: string; procedencia: string };

export interface Dominio {
  dominio: string;
  puntaje: number;
  apariciones: number;
  aciertos: number;
}

export function enlaceWeb(valor: string) {
  try {
    const url = new URL(valor);
    return /^https?:\/\//i.test(valor) && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function porcentaje(valor: number) {
  return Math.round(valor * 100) + " %";
}

export class ErrorConsulta extends Error {
  constructor(mensaje: string, readonly codigo: number) { super(mensaje); }
}

async function consultar(ruta: string, signal: AbortSignal, body?: FormData) {
  const respuesta = await fetch(ruta, { method: body ? "POST" : "GET", body, signal });
  const datos = await respuesta.json().catch(() => null);
  if (!respuesta.ok || !datos) {
    throw new ErrorConsulta(typeof datos?.detail === "string" ? datos.detail :
      "No se pudo completar la consulta. Comprueba que el servidor esté disponible.", respuesta.status);
  }
  return datos;
}

export async function verificar(datos: FormData, signal: AbortSignal): Promise<Resultado | PasoInstagram> {
  const r = await consultar("/api/verificar", signal, datos);
  if (r.estado === "requiere_material" || r.estado === "requiere_confirmacion") return r;
  if (!Array.isArray(r.fuentes) || typeof r.veredicto !== "string" ||
      typeof r.afirmacion !== "string" || typeof r.resumen !== "string" || !Number.isFinite(r.consenso)) {
    throw new ErrorConsulta("MAF recibió un resultado incompleto. Intenta de nuevo.", 502);
  }
  return r;
}

export async function clasificacion(signal: AbortSignal): Promise<Dominio[]> {
  const datos = await consultar("/api/fuentes", signal);
  if (!Array.isArray(datos)) throw new Error("No se pudo leer el ranking.");
  return datos;
}
