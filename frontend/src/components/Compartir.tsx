import { useEffect, useRef, useState } from "react";
import { Download, Share2, X } from "lucide-react";
import type { Ejemplo } from "./Dictamen";
import { crearFicha, formatos, type Formato } from "./ficha";
import "./Compartir.css";

function VistaPrevia({ ejemplo, imagen }: { ejemplo: Ejemplo; imagen: Promise<File> }) {
  const [ficha, guardar] = useState<{ archivo: File; url: string }>();
  const [error, avisar] = useState("");
  useEffect(() => {
    let cerrada = false;
    let url: string | undefined;
    imagen.then((archivo) => {
      if (cerrada) return;
      url = URL.createObjectURL(archivo);
      guardar({ archivo, url });
    }).catch(() => {
      if (!cerrada) avisar("No se pudo preparar la ficha. Cierra esta ventana y vuelve a intentarlo.");
    });
    return () => {
      cerrada = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [imagen]);

  if (!ficha) return <div className="marco-ficha" role="status">{error || "Preparando la imagen…"}</div>;
  // El archivo ya está listo al pulsar el botón: compartir requiere un gesto del usuario.
  const datos = { files: [ficha.archivo] };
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
      <div className="marco-ficha">
        <img src={ficha.url} alt={`Caso ficticio de El Remanso. ${ejemplo.titulo}. ${ejemplo.texto} Fuentes: ${ejemplo.fuentes}`} />
      </div>
      <div className="ficha-acciones">
        <a href={ficha.url} download={ficha.archivo.name}><Download /> Descargar PNG</a>
        {typeof navigator.share === "function" && navigator.canShare?.(datos) && (
          <button className="cosido" onClick={enviar}><Share2 /> Compartir</button>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
    </>
  );
}

export function Compartir({ ejemplo }: { ejemplo: Ejemplo }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [vista, preparar] = useState<{ formato: Formato; imagen: Promise<File> }>();
  function elegir(formato: Formato) {
    preparar({ formato, imagen: crearFicha(ejemplo, formato) });
  }
  return (
    <>
      <button className="abrir-ficha" onClick={() => {
        elegir("vertical");
        dialogo.current?.showModal();
      }}>
        <Share2 size={18} /> Compartir ficha
      </button>
      <dialog className="ficha" aria-label="Ficha de verificación" ref={dialogo} onClose={(e) => {
        if (!e.currentTarget.open) preparar(undefined);
      }}>
        <div className="ficha-titulo">
          <strong>Ficha de verificación</strong>
          <button aria-label="Cerrar ficha" onClick={() => dialogo.current?.close()}><X /></button>
        </div>
        {vista && (
          <>
            <div className="formatos" role="group" aria-label="Formato de la ficha">
              {(Object.keys(formatos) as Formato[]).map((id) => (
                <button key={id} aria-pressed={vista.formato === id}
                  onClick={() => { if (id !== vista.formato) elegir(id); }}>
                  {formatos[id].nombre} <span>{formatos[id].proporcion}</span>
                </button>
              ))}
            </div>
            <VistaPrevia key={vista.formato} ejemplo={ejemplo} imagen={vista.imagen} />
          </>
        )}
      </dialog>
    </>
  );
}
