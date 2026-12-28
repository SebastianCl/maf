import figura from "../assets/maf-figura.webp";
import libreta from "../assets/maf-libreta.webp";
import retrato from "../assets/maf-retrato.webp";

const encuadres = {
  figura: { src: figura, width: 444, height: 936 },
  libreta: { src: libreta, width: 296, height: 432 },
  retrato: { src: retrato, width: 192, height: 175 },
};

export function Personaje({
  encuadre,
  descripcion = "",
}: {
  encuadre: keyof typeof encuadres;
  descripcion?: string;
}) {
  return (
    <img
      className={`personaje personaje-${encuadre}`}
      {...encuadres[encuadre]}
      alt={descripcion}
    />
  );
}
