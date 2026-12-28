import { useEffect, useRef, useState } from "react";
import { Download, Share2, X } from "lucide-react";
import { enlaceWeb, type Resultado } from "../api";
import { AspectRatio } from "./AspectRatio";
import { crearFicha, type Formato } from "./ficha";
import "./Compartir.css";

type Vista = { formato: Formato; imagen: Promise<File> };

function VistaPrevia({ resultado: noticia, vista, elegir }: {
  resultado: Resultado; vista: Vista; elegir: (formato: Formato) => void;
}) {
  const { imagen } = vista;
  const [resultado, guardar] = useState<{ imagen: Promise<File>; archivo: File; url: string }>();
  const [error, avisar] = useState("");
  useEffect(() => {
    avisar("");
    let cerrada = false;
    let url: string | undefined;
    imagen.then((archivo) => {
      if (cerrada) return;
      url = URL.createObjectURL(archivo);
      guardar({ imagen, archivo, url });
    }).catch(error => {
      if (!cerrada) avisar(error instanceof RangeError ? error.message :
        "No se pudo preparar la ficha. Cierra esta ventana y vuelve a intentarlo.");
    });
    return () => {
      cerrada = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [imagen]);

  // Conservamos el marco para animarlo, pero nunca ofrecemos el PNG anterior.
  const ficha = resultado?.imagen === imagen ? resultado : undefined;
  // El archivo ya está listo al pulsar el botón: compartir requiere un gesto del usuario.
  const datos = ficha && { files: [ficha.archivo] };
  async function enviar() {
    avisar("");
    try {
      await navigator.share(datos);
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") return;
      avisar("No se pudo compartir. Descarga el PNG para enviarlo desde tu dispositivo.");
    }
  }
  return (
    <>
      <AspectRatio formato={vista.formato} elegir={elegir}>
        {ficha ? (
          <img src={ficha.url} alt={`MAF · ${noticia.veredicto}. ${noticia.afirmacion}. Fuentes: ${noticia.fuentes.length}`} />
        ) : <span role="status">{error || "Preparando la imagen…"}</span>}
      </AspectRatio>
      <div className="ficha-acciones">
        {ficha && <a href={ficha.url} download={ficha.archivo.name}><Download /> Descargar PNG</a>}
        {datos && typeof navigator.share === "function" && navigator.canShare?.(datos) && (
          <button className="cosido" onClick={enviar}><Share2 /> Compartir</button>
        )}
      </div>
      {ficha && error && <p role="alert">{error}</p>}
    </>
  );
}

function textoConFuentes(r: Resultado) {
  const fuentes = r.fuentes.map(f => enlaceWeb(f.url) ? f.url : f.dominio);
  return ["MAF · " + r.veredicto, r.afirmacion, r.resumen,
    fuentes.length ? "Fuentes\n" + fuentes.join("\n") : "No se encontraron fuentes verificables.",
  ].filter(Boolean).join("\n\n");
}

export function Compartir({ resultado }: { resultado: Resultado }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [vista, preparar] = useState<Vista>();
  const [copia, indicar] = useState<"lista" | "manual">();
  function elegir(formato: Formato) {
    preparar({ formato, imagen: crearFicha(resultado, formato) });
  }
  async function copiar() {
    try {
      await navigator.clipboard.writeText(textoConFuentes(resultado));
      indicar("lista");
    } catch {
      indicar("manual");
    }
  }
  return (
    <>
      <button className="abrir-ficha" onClick={() => {
        elegir("vertical");
        dialogo.current?.showModal();
      }}>
        <Share2 size={18} /> Compartir
      </button>
      <dialog className="ficha" aria-label="Ficha de verificación" ref={dialogo} onClose={(e) => {
        if (!e.currentTarget.open) { preparar(undefined); indicar(undefined); }
      }}>
        <div className="ficha-titulo">
          <strong>Ficha de verificación</strong>
          <button aria-label="Cerrar ficha" onClick={() => dialogo.current?.close()}><X /></button>
        </div>
        {vista && <VistaPrevia resultado={resultado} vista={vista} elegir={elegir} />}
        <button className="secundaria copiar" onClick={copiar}>Copiar texto con fuentes</button>
        <span role="status">{copia === "lista" && "Texto copiado"}</span>
        {copia === "manual" && <label>Selecciona y copia el texto
          <textarea className="enlace" readOnly rows={5} value={textoConFuentes(resultado)}
            onFocus={e => e.target.select()} />
        </label>}
      </dialog>
    </>
  );
}
