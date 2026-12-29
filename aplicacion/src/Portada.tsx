import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, ImagePlus, Link2, ScanSearch, X } from "lucide-react";
import { Dictamen } from "./components/Dictamen";
import { Guia } from "./components/Guia";
import { Recorrido } from "./components/Hilos";
import { Personaje } from "./components/Personaje";
import { Compartir } from "./components/Compartir";
import { verificar, enlaceWeb, ErrorConsulta, type PasoInstagram, type Resultado } from "./api";
import { mostrarFecha, type EntradaHistorial } from "./historial";
import { silueta } from "./silueta";

const procedencias = {
  enlace: "Afirmación leída en la publicación de Instagram.",
  material_aportado: "Se verificó el material que aportaste. Esto no confirma quién lo publicó.",
  editada: "Se verificó la afirmación que editaste. Esto no confirma la autoría de la publicación.",
};

function Captura({ archivo, elegir }: { archivo?: File; elegir: (f?: File) => void }) {
  const [url, mostrar] = useState("");
  useEffect(() => {
    if (!archivo) return mostrar("");
    const local = URL.createObjectURL(archivo);
    mostrar(local);
    return () => URL.revokeObjectURL(local);
  }, [archivo]);
  return <label className="captura" onDragOver={e => e.preventDefault()} onDrop={e => {
    e.preventDefault();
    elegir(e.dataTransfer.files[0]);
  }}>
    <input type="file" aria-label="Elegir captura" accept="image/png,image/jpeg,image/webp,image/gif"
      onChange={e => {
        elegir(e.target.files?.[0]);
        e.target.value = "";
      }} />
    {archivo && url ? <img src={url} alt="Vista previa de la captura" /> : <ImagePlus />}
    <span>{archivo?.name ?? "Elige o arrastra una captura"}
      <small>{archivo ? "Cambiar imagen" : "PNG, JPG, WebP o GIF · Hasta 10 MB"}</small>
    </span>
  </label>;
}

type Propiedades = {
  entrada?: EntradaHistorial;
  guardar: (resultado?: Resultado, url?: string) => void;
  explorar: () => void;
  actualizarEnlace: boolean;
  volverHistorial?: () => void;
};

export function Portada({ entrada, guardar, explorar, actualizarEnlace, volverHistorial }: Propiedades) {
  const resultado = entrada?.resultado;
  const [modo, cambiar] = useState<"enlace" | "captura">("enlace");
  const [url, escribir] = useState("");
  const [archivo, seleccionar] = useState<File>();
  const [texto, transcribir] = useState("");
  const [afirmacion, editar] = useState("");
  const [paso, preparar] = useState<PasoInstagram>();
  const [error, avisar] = useState("");
  const [esperando, esperar] = useState(false);
  const solicitud = useRef<AbortController | null>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const dialogo = useRef<HTMLDialogElement>(null);
  const [confirmacion, pedirConfirmacion] = useState<"actualizar" | "otra">("actualizar");
  const iniciado = useRef(false);
  const captura = modo === "captura";
  const enlace = url.trim();
  const instagram = !captura && enlaceWeb(enlace) && /(^|\.)instagram\.com\.?$/i.test(new URL(enlace).hostname);
  const fase = esperando ? "consulta" : resultado ? "resultado" : paso?.estado ?? "entrada";

  useEffect(() => () => solicitud.current?.abort(), []);
  useEffect(() => {
    if (iniciado.current && titulo.current?.getClientRects().length) {
      titulo.current.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }, [fase]);

  function elegir(f?: File) {
    seleccionar(undefined);
    if (f && !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(f.type)) {
      return avisar("Elige una imagen PNG, JPG, WebP o GIF.");
    }
    if (f && f.size > 10 * 1024 * 1024) return avisar("La imagen supera los 10 MB.");
    avisar("");
    seleccionar(f);
  }

  function limpiar() {
    preparar(undefined);
    editar("");
    transcribir("");
    elegir();
  }

  function cancelar() {
    solicitud.current?.abort();
    solicitud.current = null;
    esperar(false);
  }

  async function investigar(e: FormEvent) {
    e.preventDefault();
    if (solicitud.current) return;
    const datos = new FormData();
    if (!captura) {
      if (!enlaceWeb(enlace)) return avisar("Escribe un enlace completo que empiece por https:// o http://.");
      datos.set("url", enlace);
      if (!instagram) datos.set("historial", "true");
    }
    if (paso?.estado === "requiere_confirmacion") {
      if (!afirmacion.trim()) return avisar("Escribe la afirmación que quieres verificar.");
      datos.set("confirmacion", paso.confirmacion);
      datos.set("afirmacion", afirmacion.trim());
    } else {
      if (archivo) datos.set("imagen", archivo);
      if (captura && !archivo) return avisar("Selecciona una captura para verificar.");
      if (paso && !archivo && !texto.trim()) return avisar("Añade el texto o una captura.");
      if (paso && texto.trim()) datos.set("texto", texto.trim());
    }

    await consultar(datos, captura ? undefined : enlace);
  }

  function actualizar() {
    if (!entrada?.url || !resultado?.revision) return;
    const datos = new FormData();
    datos.set("url", entrada.url);
    datos.set("historial", "true");
    datos.set("revision", resultado.revision);
    void consultar(datos, entrada.url);
  }

  function confirmar(accion: "actualizar" | "otra") {
    pedirConfirmacion(accion);
    dialogo.current?.showModal();
  }

  async function consultar(datos: FormData, origen?: string) {
    if (solicitud.current) return;
    const control = new AbortController();
    solicitud.current = control;
    iniciado.current = true;
    esperar(true);
    avisar("");
    try {
      const respuesta = await verificar(datos, control.signal);
      if (control.signal.aborted) return;
      if (respuesta.estado === "requiere_material") preparar(respuesta);
      else if (respuesta.estado === "requiere_confirmacion") {
        preparar(respuesta);
        editar(respuesta.afirmacion);
      } else {
        guardar(respuesta, origen);
        limpiar();
        escribir("");
      }
    } catch (excepcion) {
      if (control.signal.aborted) return;
      if (excepcion instanceof ErrorConsulta && excepcion.codigo === 410) limpiar();
      avisar(excepcion instanceof ErrorConsulta ? excepcion.message :
        "No se pudo conectar con MAF. Comprueba la conexión y vuelve a intentarlo.");
    } finally {
      // Una respuesta cancelada no debe borrar el estado de la siguiente consulta.
      if (solicitud.current === control) {
        solicitud.current = null;
        esperar(false);
      }
    }
  }

  const accion = paso?.estado === "requiere_confirmacion" ? "Buscar fuentes" :
    paso ? "Preparar afirmación" : instagram ? "Leer publicación" : "Verificar noticia";
  const cantidad = resultado?.fuentes.length ?? 0;
  return <div className="portada" data-fase={fase} data-modo={modo}>
    <div className="estampa" aria-hidden="true">
      <Personaje encuadre="figura" />
      {esperando && <svg className="silueta" viewBox="0 0 111 234" fill="none">
        <path d={silueta} pathLength="1" />
      </svg>}
    </div>
    <div className="presentacion">
      <h1 ref={titulo} tabIndex={-1}>
        {esperando ? <>Siguiendo <em>el hilo…</em></> :
          resultado ? "Resultado de la verificación" :
          paso?.estado === "requiere_confirmacion" ? <>Revisa la <em>afirmación.</em></> :
          paso ? <>Completa la <em>publicación.</em></> : <>
            Antes de compartir,{" "}
            <em className="lema-portada">
              <span className="lema-portada__palabra lema-portada__palabra--coral">
                <span className="lema-portada__inicial">m</span>ejor
              </span>{" "}
              <span className="lema-portada__palabra lema-portada__palabra--oro">
                <span className="lema-portada__inicial">a</span>segura
              </span>{" "}
              <span className="lema-portada__fuentes">
                las <span className="lema-portada__palabra lema-portada__palabra--turquesa">
                  <span className="lema-portada__inicial">f</span>uentes.
                </span>
              </span>
            </em>
          </>}
      </h1>
    </div>
    {esperando ? <div className="consulta">
      <p role="status">{instagram && paso?.estado !== "requiere_confirmacion"
        ? "Leyendo la publicación de Instagram…" : "Contrastando la noticia con otras fuentes. Puede tardar unos minutos."}</p>
      <Recorrido />
      <button className="secundaria" onClick={cancelar}><X /> Cancelar</button>
      <small>Si cancelas, la consulta ya enviada puede continuar en el servidor.</small>
    </div> : resultado ? <div className="consulta resultado">
      <Dictamen {...resultado} />
      {entrada && <small>{resultado.fecha_analisis ? "Fecha del análisis" : "Guardada en el historial"} · <time dateTime={entrada.fecha}>{mostrarFecha(entrada.fecha)}</time></small>}
      {resultado.procedencia && <small>{procedencias[resultado.procedencia]}</small>}
      {error && <p role="alert">{error}</p>}
      {cantidad ? <button className="cosido" onClick={explorar}>
        {cantidad === 1 ? "Explorar la fuente" : "Explorar las " + cantidad + " fuentes"} <ArrowRight />
      </button> : <p>No se encontraron fuentes verificables. Consenso de MAF · {resultado.consenso}</p>}
      <div className="acciones-resultado">
        <Compartir resultado={resultado} />
        {actualizarEnlace && <button className="secundaria" onClick={() => confirmar("actualizar")}>Verificar de nuevo</button>}
        <button className="secundaria" onClick={() => confirmar("otra")}>Verificar otra noticia</button>
        {volverHistorial && <button className="secundaria" onClick={volverHistorial}>Volver a mis verificaciones</button>}
      </div>
    </div> : <form className="consulta" noValidate onSubmit={investigar} onInput={() => avisar("")}>
      {!paso && <>
        <p>Pega el enlace de una noticia o de Instagram, o sube una captura para contrastar la información.</p>
        <div className="modos" role="group" aria-label="Tipo de entrada">
          {(["enlace", "captura"] as const).map(tipo =>
            <button key={tipo} type="button" aria-pressed={modo === tipo} onClick={() => {
              if (tipo !== modo) { cambiar(tipo); limpiar(); }
            }}>{tipo === "captura" ? <ImagePlus /> : <Link2 />}{tipo === "captura" ? "Captura" : "Enlace"}</button>)}
        </div>
        {!captura && <input className="enlace" aria-label="Enlace de la noticia" type="url" placeholder="https://…"
          autoComplete="off" required value={url} onChange={e => escribir(e.target.value)}
          aria-invalid={!!error && !enlaceWeb(enlace)} aria-describedby={error ? "error" : undefined} />}
      </>}
      {paso?.estado === "requiere_material" && <>
        <p>{paso.mensaje}</p>
        <label>Texto o transcripción
          <textarea className="enlace" rows={4} maxLength={6000} value={texto} onChange={e => transcribir(e.target.value)} />
        </label>
      </>}
      {(captura || paso?.estado === "requiere_material") && <>
        <Captura archivo={archivo} elegir={elegir} />
        {archivo && <button className="secundaria" type="button" onClick={() => elegir()}>Quitar captura</button>}
      </>}
      {paso?.estado === "requiere_confirmacion" && <>
        <p>Puedes corregir la afirmación antes de buscar fuentes.</p>
        <label>Afirmación de Instagram
          <textarea className="enlace" required rows={5} maxLength={1000} value={afirmacion} onChange={e => editar(e.target.value)} />
        </label>
        {paso.procedencia === "material_aportado" && <small>Se analizará el contenido aportado, sin confirmar su autoría.</small>}
      </>}
      {error && <p role="alert" id="error">{error}</p>}
      <button className="cosido" type="submit" disabled={captura && !archivo}><ScanSearch />{accion}</button>
      {paso ? <button type="button" className="secundaria" onClick={limpiar}>Volver al enlace</button> :
        <><small>MAF consulta a Perplexity. Las consultas nuevas consumen saldo.</small><Guia /></>}
    </form>}
    <dialog className="ficha confirmacion-noticia" ref={dialogo}
      aria-labelledby="titulo-confirmacion" aria-describedby="texto-confirmacion">
      <h2 id="titulo-confirmacion">{confirmacion === "actualizar" ? "¿Verificar de nuevo?" : "¿Verificar otra noticia?"}</h2>
      <p id="texto-confirmacion">{confirmacion === "actualizar"
        ? "MAF buscará evidencia actual en Perplexity. Esta consulta consume saldo."
        : "Volverás al formulario. Puedes recuperar este resultado desde Mis verificaciones."}</p>
      <form method="dialog" className="ficha-acciones">
        <button className="secundaria" autoFocus>Cancelar</button>
        <button type="button" className="cosido" onClick={() => {
          dialogo.current?.close();
          if (confirmacion === "actualizar") actualizar();
          else guardar();
        }}>{confirmacion === "actualizar" ? "Verificar de nuevo" : "Verificar otra noticia"}</button>
      </form>
    </dialog>
    {resultado && resultado.afirmacion && <section className="afirmacion-resultado" aria-labelledby="titulo-afirmacion">
      <h2 id="titulo-afirmacion">Noticia analizada</h2>
      <p>{resultado.afirmacion}</p>
    </section>}
  </div>;
}
