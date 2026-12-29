import { useEffect, useRef, useState } from "react";
import { ArrowRight, ImagePlus, Link2, ScanSearch, X } from "lucide-react";
import { Dictamen, ejemplos } from "../components/Dictamen";
import { Guia } from "../components/Guia";
import { Compartir } from "../components/Compartir";
import { Personaje } from "../components/Personaje";
import { Recorrido } from "../components/Hilos";
import { story } from "../mocks/story";
import "../styles/portada.css";

// Contorno simplificado del canal alfa de maf-figura.webp a escala 1:4.
const silueta = `M50,1 76,3 88,9 98,19 98,27 86,39 98,37 101,39 102,52 100,60
  107,64 108,74 99,80 98,94 91,97 95,100 95,105 106,116 110,127 108,143
  102,152 99,153 102,157 102,175 99,178 92,179 92,190 85,196 85,207 97,215
  99,219 98,227 92,231 80,231 72,227 62,226 61,216 64,212 64,207 62,198
  59,197 58,193 54,199 52,211 55,217 55,224 53,226 43,226 36,230 21,230
  16,227 16,216 32,207 32,199 25,194 24,181 16,180 11,176 14,157 18,154
  20,138 8,137 1,129 1,120 4,113 18,101 20,91 30,90 34,86 43,86 34,82
  24,89 14,89 12,77 14,72 6,66 6,59 9,55 16,52 17,37 20,34 25,34 18,27 20,17 30,8Z`;

function Captura({ validar }: { validar: (valida: boolean) => void }) {
  const [archivo, seleccionar] = useState<File | null>(null);
  const [error, avisar] = useState("");
  const [url, mostrar] = useState("");
  useEffect(() => {
    if (!archivo) return;
    const local = URL.createObjectURL(archivo);
    mostrar(local);
    return () => URL.revokeObjectURL(local);
  }, [archivo]);

  function cargar(imagen?: File) {
    validar(false);
    mostrar("");
    const valida = imagen && ["image/png", "image/jpeg", "image/webp"].includes(imagen.type);
    avisar(imagen && !valida ? "Elige una imagen PNG, JPG o WebP." : "");
    seleccionar(valida ? imagen : null);
  }

  return (
    <div>
      <label className="captura" onDragOver={(e) => e.preventDefault()} onDrop={(e) => {
        e.preventDefault();
        cargar(e.dataTransfer.files[0]);
      }}>
        <input type="file" aria-label="Elegir captura" accept="image/png,image/jpeg,image/webp"
          onChange={(e) => {
            cargar(e.target.files?.[0]);
            e.target.value = "";
          }} />
        {url ? (
          <img src={url} alt="Vista previa de la captura" onLoad={() => validar(true)}
            onError={() => { cargar(); avisar("No se pudo abrir la imagen. Prueba con otra captura."); }} />
        ) : <ImagePlus />}
        <span>{archivo?.name ?? "Elige o arrastra una captura"}<small>{archivo ? "Cambiar imagen" : "PNG, JPG o WebP"}</small></span>
      </label>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

export function Portada({ abrirNoticia, recuperar }: { abrirNoticia: () => void; recuperar: boolean }) {
  const [fase, cambiar] = useState<"entrada" | "consulta" | "resultado">(recuperar ? "resultado" : "entrada");
  const [imagen, usarImagen] = useState(false);
  const [capturaLista, validar] = useState(false);
  const [enlace, escribir] = useState("");
  const [error, avisar] = useState("");
  const [indice, seleccionar] = useState(0);
  const ejemplo = ejemplos[indice];
  const titulo = useRef<HTMLHeadingElement>(null);
  const iniciado = useRef(false);

  useEffect(() => {
    if (iniciado.current) titulo.current?.focus();
    if (fase !== "consulta") return;
    const fin = window.setTimeout(() => cambiar("resultado"), 2600);
    return () => window.clearTimeout(fin);
  }, [fase]);

  function investigar() {
    escribir("");
    iniciado.current = true;
    cambiar("consulta");
  }

  function reiniciar() {
    if (recuperar) history.replaceState(null, "");
    escribir("");
    validar(false);
    seleccionar(0);
    cambiar("entrada");
  }

  return (
    <div className="portada" data-fase={fase} data-modo={imagen ? "captura" : "enlace"}>
      <div className="estampa" aria-hidden="true">
        <Personaje encuadre="figura" />
        {fase === "consulta" && (
          <svg className="silueta" viewBox="0 0 111 234" fill="none">
            <path d={silueta} pathLength="1" />
          </svg>
        )}
      </div>
      <div className="presentacion">
        <h1 ref={titulo} tabIndex={-1}>
          {fase === "entrada" ? <>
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
          </> :
            fase === "consulta" ? <>Siguiendo <em>el hilo…</em></> : story.title}
        </h1>
      </div>
      {fase === "entrada" && (
        <form className="consulta" noValidate onSubmit={(e) => {
          e.preventDefault();
          if (!imagen && (!URL.canParse(enlace) || !/^https?:\/\//i.test(enlace.trim()))) {
            avisar("Escribe un enlace completo que empiece por https:// o http://.");
            return;
          }
          if (imagen && !capturaLista) return;
          investigar();
        }}>
          <p>Pega el enlace de una noticia o sube una captura para explorar cómo MAF contrasta las fuentes.</p>
          <div className="modos" role="group" aria-label="Tipo de entrada">
            {[false, true].map((foto) => (
              <button key={String(foto)} type="button" aria-pressed={imagen === foto} onClick={() => {
                if (imagen === foto) return;
                usarImagen(foto);
                validar(false);
                avisar("");
              }}>
                {foto ? <ImagePlus /> : <Link2 />} {foto ? "Captura" : "Enlace"}
              </button>
            ))}
          </div>
          {imagen ? <Captura validar={validar} /> : (
            <>
              <input className="enlace" aria-label="Enlace de la noticia" type="url" placeholder="https://…" value={enlace}
                aria-invalid={!!error} aria-describedby={error ? "error-enlace" : undefined}
                onChange={(e) => { escribir(e.target.value); avisar(""); }} />
              {error && <p role="alert" id="error-enlace">{error}</p>}
            </>
          )}
          <button className="cosido" disabled={imagen && !capturaLista}><ScanSearch />Verificar noticia</button>
          <small>Simulación con una noticia ficticia. Tu enlace o captura no se envía.</small>
          <Guia probar={investigar} />
        </form>
      )}
      {fase === "consulta" && (
        <div className="consulta">
          <p>Simulación con las fuentes de El Remanso.</p>
          <Recorrido />
          <button className="secundaria" onClick={reiniciar}><X /> Cancelar</button>
        </div>
      )}
      {fase === "resultado" && (
        <div className="consulta resultado">
          <div role="status"><Dictamen ejemplo={ejemplo} /></div>
          <label>Escenario ficticio
            <select value={indice} onChange={(e) => seleccionar(Number(e.target.value))}>
              {ejemplos.map((ejemplo, i) => <option key={i} value={i}>{ejemplo.titulo}</option>)}
            </select>
          </label>
          {ejemplo.estilo === "disputa" && <button className="cosido" onClick={abrirNoticia}>Explorar las cinco fuentes <ArrowRight /></button>}
          <div className="acciones-resultado">
            <Compartir key={ejemplo.estilo} ejemplo={ejemplo} />
            <button className="secundaria" onClick={reiniciar}>Verificar otra noticia</button>
          </div>
        </div>
      )}
    </div>
  );
}
