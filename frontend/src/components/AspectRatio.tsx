// Aspect ratio de Bencho · Lorenzo Cabra · MIT (public/Bencho-LICENSE.txt)
import { useId, type ReactNode } from "react";
import { formatos, type Formato } from "./ficha";
import "./Aspectratio.css";

const opciones = Object.keys(formatos) as Formato[];

type Propiedades = {
  formato: Formato;
  elegir: (formato: Formato) => void;
  children: ReactNode;
};

export function AspectRatio({ formato, elegir, children }: Propiedades) {
  const grupo = useId();
  const razon = 1080 / formatos[formato].alto;
  // Cada ficha ya viene compuesta para el formato. Aprovechamos todo el
  // espacio disponible sin hacer un segundo recorte sobre el texto.
  const marco = {
    width: `min(100cqw, ${100 * razon}cqh)`,
    height: `min(100cqh, ${100 / razon}cqw)`,
  };

  return (
    <div className="asp">
      <div className="asp-stage">
        <div className="asp-pic" style={marco}>{children}</div>
      </div>
      <div className="asp-selector">
        <strong>{formatos[formato].nombre}</strong>
        <div className="asp-tabs" role="radiogroup" aria-label="Formato de la ficha">
          <span className="asp-thumb" aria-hidden="true"
            style={{ transform: `translateX(${opciones.indexOf(formato) * 100}%)` }} />
          {opciones.map((id) => {
            const { nombre, proporcion, alto } = formatos[id];
            // La silueta es la proporción real, con la misma área para los tres iconos.
            const anchoIcono = 14 * Math.sqrt(1080 / alto);
            return (
              <label className="asp-tab" key={id} title={nombre}>
                <input type="radio" name={grupo} aria-label={`${nombre} ${proporcion}`}
                  checked={formato === id} onChange={() => elegir(id)} />
                <span aria-hidden="true" style={{ width: anchoIcono, height: 196 / anchoIcono }} />
                {proporcion}
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}
