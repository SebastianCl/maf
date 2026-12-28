import { useId, useState } from "react";
import libreta from "../assets/maf-libreta.webp";
import mano from "../assets/maf-mano.webp";
import tejido from "../assets/hilo-escenas.webp";
import "./Escenas.css";

const escenas = [
  { id: "saludo", titulo: "Bienvenida", texto: "Saluda con la mano mientras sostiene su libreta." },
  { id: "notas", titulo: "Investigación", texto: "Anota los detalles de la noticia con un lápiz rojo." },
  { id: "lupa", titulo: "Observación", texto: "Examina una línea del boletín con una lupa." },
  { id: "contraste", titulo: "Consulta", texto: "Compara dos documentos, uno en cada mano." },
  { id: "espera", titulo: "Sin evidencia", texto: "Descansa las manos sobre la libreta cerrada mientras espera más información." },
] as const;
type Escena = (typeof escenas)[number]["id"];

const rosa = "#ffb7da";
const rojo = "#a30036";
const oro = "#ffbd25";
const azul = "#211933";
const agua = "#1ec7ca";
const crema = "#fff1cc";

function Brazo({ ruta }: { ruta: string }) {
  return (
    <g fill="none">
      <path d={ruta} stroke={azul} strokeWidth="58" />
      <path d={ruta} stroke={rosa} strokeWidth="53" />
      <path d={ruta} stroke="#bb426d" strokeWidth="51" strokeDasharray="1 3" strokeLinecap="butt" opacity=".38" />
      <path d={ruta} stroke={rojo} strokeWidth="43" />
      {[-9, 8].map((y) => (
        <path key={y} d={ruta} transform={`translate(0 ${y})`} stroke={rosa}
          strokeWidth="5" strokeDasharray="1 15" />
      ))}
    </g>
  );
}

function Mano({ posicion }: { posicion: string }) {
  return <image transform={posicion} href={mano} x="-32.5" y="-27.5" width="65" height="55" />;
}

// Los puntos transversales siguen la curva de cada cordón.
function Cordon({ ruta, color, ancho = 7 }: { ruta: string; color: string; ancho?: number }) {
  return (
    <g fill="none">
      <path d={ruta} stroke="#250718" strokeWidth={ancho + 3} opacity=".75" />
      <path d={ruta} stroke={color} strokeWidth={ancho} />
      <path d={ruta} stroke="#460921" strokeWidth={ancho} strokeLinecap="butt" strokeDasharray=".8 2.5" opacity=".32" />
      <path d={ruta} stroke="#fff6da" strokeWidth={ancho * .55} strokeLinecap="butt" strokeDasharray="1 2.3" strokeDashoffset="-1" opacity=".34" />
    </g>
  );
}

function Documento({ posicion, color }: { posicion: string; color: string }) {
  return (
    <g transform={posicion}>
      <rect width="112" height="126" rx="9" fill={crema} />
      <Cordon ruta="M9 0H103Q112 0 112 9V117Q112 126 103 126H9Q0 126 0 117V9Q0 0 9 0Z" color={color} />
      <path d="M10 10H102V116H10Z" fill="none" stroke={azul} strokeWidth="2" strokeDasharray="3 5" />
      <Cordon ruta="M23 28H88" color={color} ancho={9} />
      <path d="M23 48H90M23 65H74M23 82H90M23 99H60" stroke={azul} strokeWidth="5" />
    </g>
  );
}

function Cuaderno({ posicion }: { posicion: string }) {
  return (
    <g transform={posicion} stroke="#ff8208" strokeWidth="8" fill="none">
      <rect width="101" height="122" rx="9" fill={azul} />
      <Cordon ruta="M23 45V22H79L23 98H79V75M32 38H54L25 77M69 82H49L79 43" color="#ff8208" ancho={6} />
      <path d="M9 9H92V113H9Z" stroke={oro} strokeWidth="2" strokeDasharray="3 5" />
      {[17, 38, 59, 80, 101].map((y) => (
        <ellipse key={y} cx="0" cy={y} rx="9" ry="4" stroke={agua} strokeWidth="4" fill={azul} />
      ))}
    </g>
  );
}

function Gesto({ escena }: { escena: Escena }) {
  switch (escena) {
    case "saludo":
      return (
        <>
          <Brazo ruta="M169 295Q83 393 60 259" />
          <g transform="translate(57 237) rotate(-15)" stroke={rosa} strokeWidth="5" fill={rojo}>
            <path d="M-23 10L-28-25Q-25-38-17-28L-12-10V-41Q-7-54 0-42L2-14L7-43Q15-54 19-39L14-9L24-29Q36-34 34-20L25 4Q44-12 45 3L26 27Q-9 45-23 10Z" />
            <path d="M-12 1Q6-4 17 15M25 5Q16 8 15 22" fill="none" strokeWidth="3" />
            <path d="M-15 13L-7 20L3 23" strokeDasharray="1 9" />
          </g>
          <path d="M15 181L5 165M39 171L37 153M64 176L73 161" stroke={oro} strokeWidth="6" />
          <Cuaderno posicion="translate(229 302) rotate(7)" />
          <Mano posicion="translate(312 384) scale(-1 1)" />
        </>
      );
    case "notas":
      return (
        <>
          <path d="M132 306Q190 291 248 315Q302 290 363 306V418Q302 403 248 427Q191 404 132 418Z" fill={crema} stroke={agua} strokeWidth="7"/>
          <Cordon ruta="M132 306Q190 291 248 315Q302 290 363 306V418Q302 403 248 427Q191 404 132 418Z" color={agua} />
          <path d="M248 319V420" stroke="#bf722d" strokeWidth="4" strokeDasharray="5 6" />
          <path d="M143 408Q191 397 237 416M259 416Q302 398 352 408" stroke="#ab5521" strokeWidth="2" strokeDasharray="3 5" fill="none" />
          <path d="M156 333Q186 326 226 339M156 353Q179 348 205 354M274 338Q300 327 340 332M274 358Q304 347 340 352M274 378L302 372" fill="none" stroke={azul} strokeWidth="5" />
          <path d="M100 248L119 233L229 371L235 394L212 383Z" fill={rojo} stroke={oro} strokeWidth="5" />
          <path d="M212 383L230 371M108 258L127 244" stroke={oro} strokeWidth="3" />
          <path d="M123 259L213 372" stroke={oro} strokeWidth="3" strokeDasharray="2 6" />
          <Mano posicion="translate(169 331) rotate(-38)" />
          <Mano posicion="translate(349 386) scale(-1 1)" />
        </>
      );
    case "lupa":
      return (
        <>
          <Documento posicion="translate(212 303) rotate(-4)" color="#f67b14" />
          <Mano posicion="translate(319 386) scale(-1 1)" />
          <path d="M207 355L131 414" stroke={azul} strokeWidth="27" />
          <Cordon ruta="M207 355L131 414" color={oro} ancho={16} />
          <circle cx="237" cy="333" r="51" fill="#ffefd1" stroke={azul} strokeWidth="17" />
          <Cordon ruta="M237 282a51 51 0 1 1 0 102a51 51 0 1 1 0-102Z" color={agua} ancho={10} />
          <path d="M208 324H264M208 341H247" stroke={azul} strokeWidth="8" />
          <path d="M210 310Q224 294 243 297" stroke="#fff" fill="none" strokeWidth="6" />
          <Mano posicion="translate(164 388) rotate(42)" />
        </>
      );
    case "contraste":
      return (
        <>
          <Documento posicion="translate(101 275) rotate(-12)" color={agua} />
          <Documento posicion="translate(286 251) rotate(12)" color="#f67b14" />
          <Mano posicion="translate(132 364) rotate(-15)" />
          <Mano posicion="translate(365 364) scale(-1 1) rotate(-15)" />
        </>
      );
    case "espera":
      return (
        <>
          <rect x="132" y="359" width="232" height="53" rx="12" fill={azul} stroke="#f67b14" strokeWidth="7" />
          <path d="M150 386H344" stroke={crema} strokeWidth="15" />
          <path d="M164 374V398M182 374V398M200 374V398" stroke={agua} strokeWidth="6" />
          <path d="M214 386H347" stroke="#ad612f" strokeWidth="2" strokeDasharray="4 4" />
          <Cordon ruta="M144 359H352Q364 359 364 371V400Q364 412 352 412H144Q132 412 132 400V371Q132 359 144 359Z" color="#f67b14" />
          <Mano posicion="translate(212 349) rotate(-4)" />
          <Mano posicion="translate(284 349) scale(-1 1) rotate(-4)" />
          <Cordon ruta="M85 422H411" color={oro} ancho={9} />
        </>
      );
  }
}

function Ilustracion({ escena }: { escena: Escena }) {
  const id = useId();
  const espera = escena === "espera";
  return (
    <svg viewBox="0 0 496 448" aria-hidden="true" strokeLinecap="round" strokeLinejoin="round">
      <defs>
        <clipPath id={`${id}-corte`}>
          <path d="M100 0H396V267L345 277Q256 317 181 281L178 253L187 243L100 231Z" />
        </clipPath>
        <pattern id={`${id}-hilo`} width="114" height="114" patternUnits="userSpaceOnUse">
          <image href={tejido} width="114" height="114" />
        </pattern>
        <mask id={`${id}-mascara`} style={{ maskType: "alpha" }}>
          <use href={`#${id}-dibujo`} />
        </mask>
      </defs>
      <g id={`${id}-dibujo`}>
        <path d="M153 300L184 261H312L343 300L335 413Q249 436 161 413Z" fill="#06421e" stroke="#46ae43" strokeWidth="7" />
        <path d="M178 321L247 395L316 321M180 345L247 419L316 345" stroke={oro} strokeWidth="6" fill="none" />
        {escena !== "saludo" && <Brazo ruta={espera ? "M169 295Q75 373 217 353" : "M169 295Q80 354 157 384"} />}
        <Brazo ruta={espera ? "M327 295Q421 373 279 353" : "M327 295Q413 372 315 388"} />
        <image href={libreta} x="100" width="296" height="432" clipPath={`url(#${id}-corte)`} />
        <Gesto escena={escena} />
      </g>
      <path d="M0 145H97L145 246H426V440H0Z" mask={`url(#${id}-mascara)`} fill={`url(#${id}-hilo)`} style={{ mixBlendMode: "overlay" }} />
    </svg>
  );
}

export function Escenas() {
  const [actual, elegir] = useState<(typeof escenas)[number]>(escenas[0]);
  const [comparar, alternar] = useState(false);
  return (
    <section className="escenas" aria-label="Escenas de la reportera">
      <div className="kicker"><i />Estudio de personaje</div>
      <h2>La reportera en acción</h2>
      <div className="laminas" data-comparar={comparar}>
        {comparar && (
          <figure>
            <svg viewBox="0 0 496 448" role="img" aria-label="Reportera con lápiz y libreta de espiral">
              <image href={libreta} x="100" width="296" height="432" />
            </svg>
            <figcaption>Original</figcaption>
          </figure>
        )}
        <figure>
          <Ilustracion escena={actual.id} />
          <figcaption>{actual.titulo}</figcaption>
        </figure>
      </div>
      <div className="opciones-escena" role="group" aria-label="Escena">
        {escenas.map((escena) => (
          <button key={escena.id} aria-pressed={actual === escena} onClick={() => elegir(escena)}>
            {escena.titulo}
          </button>
        ))}
      </div>
      <div className="pie-escena">
        <p aria-live="polite">{actual.texto}</p>
        <label>
          <input type="checkbox" checked={comparar} onChange={(e) => alternar(e.target.checked)} />
          Comparar con el original
        </label>
      </div>
    </section>
  );
}
