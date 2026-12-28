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

const relieve = { filter: "drop-shadow(0 2px 1.5px #21041999)" };

function Mano({ posicion, sombra = false }: { posicion: string; sombra?: boolean }) {
  return <image transform={posicion} href={mano} x="-32.5" y="-27.5" width="65" height="55"
    style={sombra ? relieve : undefined} />;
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

// Cada hilera gira con el codo y converge hacia el puño.
function Manga({ borde, centro, puntos, puno }: {
  borde: string; centro: string; puntos: string; puno: string;
}) {
  return (
    <g fill="none">
      <path d={borde} fill="#92002e" />
      <path d={centro} stroke="#5f0023" strokeWidth="33" strokeDasharray="1 2" strokeLinecap="butt" opacity=".5" />
      <path d={centro} stroke="#e11b4e" strokeWidth="22" opacity=".28" />
      <path d={borde} stroke="#580326" strokeWidth="11" opacity=".6" />
      <Cordon ruta={borde} color={rosa} ancho={6} />
      <path d={puntos} stroke="#680227" strokeWidth="7" strokeDasharray=".4 15" />
      <path d={puntos} stroke={rosa} strokeWidth="5" strokeDasharray=".4 15" transform="translate(0 -1)" />
      <path d={puntos} stroke="#fff1de" strokeWidth="2" strokeDasharray=".4 15" transform="translate(-1 -2)" />
      <Cordon ruta={puno} color={rosa} ancho={5} />
    </g>
  );
}

function Mangas({ escribe }: { escribe: boolean }) {
  return (
    <>
      {escribe ? (
        <Manga
          borde="M165 269C133 286 91 325 111 355Q125 377 160 365L154 330Q163 318 194 297Z"
          centro="M174 286Q96 345 147 349"
          puntos="M151 293Q94 349 135 357M164 303Q123 334 134 342"
          puno="M154 327Q132 347 149 366"
        />
      ) : (
        <Manga
          borde="M165 269C100 309 76 366 141 400L165 368Q130 348 194 297Z"
          centro="M173 288Q86 350 152 383"
          puntos="M151 294Q82 355 136 381M163 304Q112 348 147 369"
          puno="M126 391Q127 371 154 360"
        />
      )}
      <g transform={escribe ? undefined : "translate(-8 0)"}>
        <Manga
          borde="M338 276C387 310 411 374 351 407L329 374Q361 349 303 295Z"
          centro="M328 295Q394 355 344 390"
          puntos="M347 301Q394 355 366 379M331 307Q363 340 356 363"
          puno="M338 363Q362 370 365 396"
        />
      </g>
    </>
  );
}

// El recorte original incluye el lápiz y la libreta justo debajo del cuello.
function Canesu() {
  return (
    <g>
      <path d="M155 275Q165 258 188 251L309 249Q337 256 348 277C311 317 193 318 155 275Z" fill="#043718" />
      <Cordon ruta="M176 256L155 275C193 318 311 317 348 277L324 257" color="#189f3c" ancho={6} />
      <path d="M173 273C211 301 295 303 333 273" stroke="#6dc646" strokeWidth="5" strokeDasharray="1 14" fill="none" />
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

function Escritura() {
  const paginas = "M155 317Q201 307 250 325Q293 307 345 317L349 416Q296 407 250 426Q200 409 151 416Z";
  return (
    <>
      <g style={relieve}>
        <path d={paginas} fill={crema} />
        <Cordon ruta={paginas} color={agua} />
        <path d="M250 328V422" stroke="#b96425" strokeWidth="4" />
        <path d="M163 326Q202 317 241 332V412Q199 399 162 406ZM260 332Q299 317 336 326L339 406Q298 399 260 412Z"
          stroke="#ad5824" strokeWidth="2.5" strokeDasharray="3 5" fill="none" />
        <Cordon ruta="M177 382Q204 378 229 385M273 349Q300 339 323 343M273 369Q301 359 324 363M273 389Q289 384 302 383"
          color={azul} ancho={3} />
      </g>
      <g transform="translate(184 344) rotate(-32)" style={relieve}>
        <path d="M-10 -91H10V33L0 49L-10 33Z" fill={rojo} />
        <Cordon ruta="M-10 -91H10V33H-10Z" color={oro} ancho={4} />
        <path d="M0 -83V26" stroke={oro} strokeWidth="5" strokeDasharray=".5 10" />
        <path d="M-10 34H10L0 50Z" fill={oro} />
        <path d="M-5 43H5L0 51Z" fill={azul} />
      </g>
      <Mano posicion="translate(175 345) rotate(-21)" sombra />
      <Mano posicion="translate(331 393) scale(-1 1) rotate(-8)" sombra />
    </>
  );
}

function Observacion() {
  return (
    <>
      <Documento posicion="translate(224 303) rotate(-3)" color="#f67b14" />
      <Mano posicion="translate(322 391) scale(-1 1) rotate(-8)" sombra />
      <g style={relieve}>
        <path d="M198 357L136 417" stroke={azul} strokeWidth="25" />
        <Cordon ruta="M198 357L136 417" color={oro} ancho={16} />
        <path d="M172 368L187 384M135 404L149 419" stroke={azul} strokeWidth="6" />
        <circle cx="224" cy="331" r="44" fill={crema} stroke={azul} strokeWidth="17" />
        <Cordon ruta="M224 287a44 44 0 1 1 0 88a44 44 0 1 1 0-88Z" color={agua} ancho={10} />
        <Cordon ruta="M198 333Q222 321 250 321M206 349Q222 341 243 340" color={azul} ancho={7} />
        <path d="M200 316Q208 304 220 303" stroke="#fff" fill="none" strokeWidth="6" />
      </g>
      <Mano posicion="translate(163 388) rotate(26)" sombra />
    </>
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
      return <Escritura />;
    case "lupa":
      return <Observacion />;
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
  const conMangas = escena === "notas" || escena === "lupa";
  return (
    <svg viewBox="0 0 496 448" aria-hidden="true" strokeLinecap="round" strokeLinejoin="round">
      <defs>
        <clipPath id={`${id}-corte`}>
          <path d={conMangas
            ? "M100 0H396V254L325 256C293 307 198 295 176 254L187 243L100 237Z"
            : "M100 0H396V267L345 277Q256 317 181 281L178 253L187 243L100 231Z"} />
        </clipPath>
        <pattern id={`${id}-hilo`} width="114" height="114" patternUnits="userSpaceOnUse">
          <image href={tejido} width="114" height="114" />
        </pattern>
        <mask id={`${id}-mascara`} style={{ maskType: "alpha" }}>
          <use href={`#${id}-dibujo`} />
        </mask>
      </defs>
      <g id={`${id}-dibujo`}>
        <path d={conMangas
          ? "M169 300L184 261H312L326 300L313 400Q249 416 177 400Z"
          : "M153 300L184 261H312L343 300L335 413Q249 436 161 413Z"} fill="#06421e" stroke="#46ae43" strokeWidth="7" />
        {!conMangas && <path d="M178 321L247 395L316 321M180 345L247 419L316 345" stroke={oro} strokeWidth="6" fill="none" />}
        {conMangas ? <Mangas escribe={escena === "notas"} /> : (
          <>
            {escena !== "saludo" && <Brazo ruta={espera ? "M169 295Q75 373 217 353" : "M169 295Q80 354 157 384"} />}
            <Brazo ruta={espera ? "M327 295Q421 373 279 353" : "M327 295Q413 372 315 388"} />
          </>
        )}
        {conMangas && <Canesu />}
        <image href={libreta} x="100" width="296" height="432" clipPath={`url(#${id}-corte)`} />
        <Gesto escena={escena} />
      </g>
      <path d={conMangas
        ? "M95 254H176C198 295 293 307 325 256H400V440H95Z"
        : "M0 145H97L145 246H426V440H0Z"} mask={`url(#${id}-mascara)`} fill={`url(#${id}-hilo)`}
        opacity={conMangas ? .65 : undefined} style={{ mixBlendMode: "overlay" }} />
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
