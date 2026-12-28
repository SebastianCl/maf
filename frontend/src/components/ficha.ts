import figura from "../assets/maf-figura.webp";
import cenefa from "../assets/cenefa.svg";
import tejido from "../assets/lienzo.webp";
import trama from "../assets/trama.svg";
import type { Ejemplo } from "./Dictamen";
import { letras } from "./Logotipo";

const papel = "#fbf7ee";
const tinta = "#211933";

export const formatos = {
  vertical: { nombre: "Vertical", proporcion: "4:5", alto: 1350 },
  cuadrada: { nombre: "Cuadrada", proporcion: "1:1", alto: 1080 },
  historia: { nombre: "Historia", proporcion: "9:16", alto: 1920 },
};
export type Formato = keyof typeof formatos;

async function imagen(src: string) {
  const recurso = new Image();
  recurso.src = src;
  await recurso.decode();
  return recurso;
}

function rotulo(ctx: CanvasRenderingContext2D) {
  ctx.save();
  ctx.translate(195, 70);
  ctx.scale(1.42, 1.42);
  ctx.lineJoin = ctx.lineCap = "round";
  for (const { trazo, hilo } of letras) {
    const ruta = new Path2D(trazo);
    ctx.setLineDash([]);
    ctx.strokeStyle = papel;
    ctx.lineWidth = 18;
    ctx.stroke(ruta);
    ctx.strokeStyle = hilo;
    ctx.lineWidth = 8;
    ctx.stroke(ruta);
    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = tinta;
    ctx.lineWidth = 3;
    ctx.stroke(ruta);
  }
  ctx.restore();
}

function parrafo(ctx: CanvasRenderingContext2D, texto: string, y: number, alto: number) {
  let linea = "";
  for (const palabra of texto.split(" ")) {
    const siguiente = linea ? `${linea} ${palabra}` : palabra;
    if (ctx.measureText(siguiente).width > 904) {
      ctx.fillText(linea, 88, y);
      y += alto;
      linea = palabra;
    } else linea = siguiente;
  }
  ctx.fillText(linea, 88, y);
}

// La ficha se compone con datos de muestra, sin capturar el formulario del usuario.
export async function crearFicha(ejemplo: Ejemplo, formato: Formato) {
  const [reportera, ojo, cinta, tela, rombos] = await Promise.all([
    imagen(figura), imagen("./marca.svg"), imagen(cenefa),
    imagen(tejido), imagen(trama),
    document.fonts.load('650 88px Newsreader'),
    document.fonts.load('italic 550 88px Newsreader'),
    document.fonts.load('700 34px "DM Sans"'),
  ]);
  const lienzo = document.createElement("canvas");
  lienzo.width = 1080;
  lienzo.height = formatos[formato].alto;
  const ctx = lienzo.getContext("2d");
  if (!ctx) throw new Error("No se pudo crear la ficha.");
  const cuadrada = formato === "cuadrada";
  // En historias, los controles de la aplicación pueden tapar los extremos.
  const margen = formato === "historia" ? 285 : 0;
  const alto = lienzo.height - margen * 2;
  ctx.fillStyle = tinta;
  ctx.fillRect(0, 0, 1080, lienzo.height);
  if (margen) {
    ctx.fillStyle = ctx.createPattern(rombos, "repeat") ?? tinta;
    ctx.fillRect(0, 0, 1080, lienzo.height);
  }
  ctx.fillStyle = ctx.createPattern(tela, "repeat") ?? tinta;
  ctx.fillRect(0, 0, 1080, lienzo.height);
  ctx.translate(0, margen);
  const cabecera = cuadrada ? 154 : 192;
  ctx.fillStyle = papel;
  ctx.fillRect(0, cabecera, 1080, alto - cabecera);
  ctx.save();
  if (cuadrada) ctx.translate(0, -30);
  ctx.drawImage(ojo, 70, 66, 108, 94);
  rotulo(ctx);
  ctx.fillStyle = papel;
  ctx.font = '750 34px "DM Sans"';
  ctx.textAlign = "right";
  ctx.fillText("CASO FICTICIO", 1000, 126);
  ctx.restore();
  for (let x = 0; x < 1080; x += 180) {
    ctx.drawImage(cinta, x, cabecera, 180, 23);
    ctx.drawImage(cinta, x, alto - 23, 180, 23);
  }
  if (cuadrada) ctx.drawImage(reportera, 795, 190, 160, 337);
  else ctx.drawImage(reportera, 760, 242, 226, 476);
  ctx.fillStyle = ejemplo.color;
  ctx.font = '750 31px "DM Sans"';
  ctx.fillText("EL REMANSO   /   VERIFICACIÓN", 88, cuadrada ? 247 : 329);
  ctx.fillStyle = tinta;
  const cuerpo = cuadrada ? 80 : 96;
  const inicio = cuadrada ? 342 : 463;
  ctx.font = `650 ${cuerpo}px Newsreader`;
  ctx.fillText("¿El puente", 84, inicio);
  ctx.fillText("volvió a abrir", 84, inicio + cuerpo);
  ctx.font = `italic 550 ${cuerpo}px Newsreader`;
  ctx.fillText("para todos?", 84, inicio + 2 * cuerpo);
  ctx.translate(0, cuadrada ? 544 : 748);
  ctx.fillStyle = ejemplo.color;
  ctx.beginPath();
  ctx.roundRect(66, 0, 948, 130, 32);
  ctx.fill();
  ctx.fillStyle = ctx.createPattern(tela, "repeat") ?? ejemplo.color;
  ctx.fill();
  ctx.strokeStyle = papel;
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 9]);
  ctx.beginPath();
  ctx.roundRect(79, 13, 922, 104, 22);
  ctx.stroke();
  ctx.fillStyle = papel;
  ctx.textAlign = "center";
  ctx.font = "650 72px Newsreader";
  ctx.fillText(ejemplo.titulo, 540, 91, 875);
  ctx.textAlign = "left";
  ctx.fillStyle = tinta;
  ctx.font = cuadrada ? '500 34px "DM Sans"' : '500 37px "DM Sans"';
  parrafo(ctx, ejemplo.texto, cuadrada ? 182 : 203, cuadrada ? 42 : 48);
  const pie = cuadrada ? 364 : 430;
  ctx.fillStyle = ejemplo.color;
  ctx.font = '750 28px "DM Sans"';
  ctx.fillText("FUENTES DEL EJEMPLO", 88, pie);
  ctx.fillStyle = tinta;
  ctx.font = '550 34px "DM Sans"';
  const fuentes = ejemplo.fuentes.split(" · ");
  ctx.fillText(fuentes.slice(0, 3).join(" · "), 88, pie + 53, 904);
  ctx.fillText(fuentes.slice(3).join(" · "), 88, pie + 97, 904);
  // Con tamaño fijo, codificar al pulsar evita que Chromium posponga toBlob
  // hasta la siguiente interacción al descargar varias fichas seguidas.
  const base64 = lienzo.toDataURL("image/png").split(",")[1];
  if (!base64) throw new Error("No se pudo generar el PNG.");
  const png = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  const sufijo = formato === "vertical" ? "" : `-${formato}`;
  return new File([png], `maf-ejemplo-${ejemplo.estilo}${sufijo}.png`, { type: "image/png" });
}
