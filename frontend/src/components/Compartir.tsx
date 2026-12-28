import { useEffect, useRef, useState } from "react";
import { Download, Share2, X } from "lucide-react";
import type { Ejemplo } from "./Dictamen";
import { AspectRatio } from "./AspectRatio";
import { crearFicha, type Formato } from "./ficha";
import "./Compartir.css";

type Vista = { formato: Formato; imagen: Promise<File> };

function VistaPrevia({ ejemplo, vista, elegir }: {
  ejemplo: Ejemplo; vista: Vista; elegir: (formato: Formato) => void;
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
    }).catch(() => {
      if (!cerrada) avisar("No se pudo preparar la ficha. Cierra esta ventana y vuelve a intentarlo.");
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
          <img src={ficha.url} alt={`Caso ficticio de El Remanso. ${ejemplo.titulo}. ${ejemplo.texto} Fuentes: ${ejemplo.fuentes}`} />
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

export function Compartir({ ejemplo }: { ejemplo: Ejemplo }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [vista, preparar] = useState<Vista>();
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
        {vista && <VistaPrevia ejemplo={ejemplo} vista={vista} elegir={elegir} />}
      </dialog>
    </>
  );
}
