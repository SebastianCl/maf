import figura from "../assets/maf-figura.webp";
import cenefa from "../assets/cenefa.svg";
import tejido from "../assets/lienzo.webp";
import trama from "../assets/trama.svg";
import remate from "../assets/remate.svg";
import { insignia } from "./Dictamen";
import type { Resultado } from "../api";
import { puntadas } from "./Insignia";
import { letras } from "./Logotipo";

const papel = "#fff4e0";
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

// Medir también palabras largas sin espacios para no cortar nombres ni negaciones.
function lineas(ctx: CanvasRenderingContext2D, texto: string, ancho: number) {
  const filas: string[] = [];
  let fila = "";
  for (const palabra of texto.trim().split(/\s+/)) {
    const candidata = fila ? fila + " " + palabra : palabra;
    if (ctx.measureText(candidata).width <= ancho) {
      fila = candidata;
      continue;
    }
    if (fila) filas.push(fila);
    fila = "";
    for (const letra of palabra) {
      if (ctx.measureText(fila + letra).width > ancho) {
        filas.push(fila);
        fila = "";
      }
      fila += letra;
    }
  }
  return [...filas, fila];
}

function titular(ctx: CanvasRenderingContext2D, texto: string, alto: number, figura: HTMLImageElement) {
  for (let tam = 84; tam >= 24; tam -= 2) {
    const conFigura = tam >= 38;
    ctx.font = "650 " + tam + "px Newsreader";
    const filas = lineas(ctx, texto, conFigura ? 650 : 928);
    const paso = tam * 1.14;
    if (filas.length * paso > alto) continue;
    if (conFigura) {
      const h = Math.min(480, alto);
      ctx.drawImage(figura, 760, 245 + (alto - h) / 2, h * 444 / 936, h);
    }
    const inicio = 245 + (alto - filas.length * paso) / 2 + tam * .85;
    filas.forEach((fila, i) => ctx.fillText(fila, 72, inicio + paso * i));
    return;
  }
  throw new RangeError("La afirmación es demasiado larga para esta ficha. Prueba el formato vertical o copia el texto completo.");
}

export async function crearFicha(r: Resultado, formato: Formato) {
  const [reportera, ojo, cinta, tela, rombos, adorno] = await Promise.all([
    imagen(figura), imagen("./marca.svg"), imagen(cenefa), imagen(tejido), imagen(trama), imagen(remate),
    document.fonts.load("650 84px Newsreader"), document.fonts.load('700 34px "DM Sans"'),
  ]);
  const lienzo = document.createElement("canvas");
  lienzo.width = 1080;
  lienzo.height = formatos[formato].alto;
  const ctx = lienzo.getContext("2d");
  if (!ctx) throw new Error("No se pudo crear la ficha.");
  const margen = formato === "historia" ? 285 : 0;
  const alto = lienzo.height - margen * 2;
  ctx.fillStyle = tinta;
  ctx.fillRect(0, 0, 1080, lienzo.height);
  ctx.fillStyle = ctx.createPattern(rombos, "repeat") ?? tinta;
  ctx.fillRect(0, 0, 1080, margen);
  ctx.fillRect(0, margen + alto, 1080, margen);
  ctx.fillStyle = ctx.createPattern(tela, "repeat") ?? tinta;
  ctx.fillRect(0, 0, 1080, lienzo.height);
  ctx.translate(0, margen);
  ctx.drawImage(ojo, 70, 60, 108, 94);
  rotulo(ctx);
  ctx.fillStyle = papel;
  ctx.font = '700 32px "DM Sans"';
  ctx.fillText("VERIFICACIÓN", 760, 122);
  for (let x = 0; x < 1080; x += 180) {
    ctx.drawImage(cinta, x, 180, 180, 23);
    ctx.drawImage(cinta, x, alto - 23, 180, 23);
  }
  const { bordado, color } = insignia(r.veredicto);
  ctx.font = '500 34px "DM Sans"';
  const resumen = r.resumen && lineas(ctx, r.resumen, 890);
  const incluir = resumen && resumen.length <= (alto === 1080 ? 3 : 5) && r.afirmacion.length < 250;
  const caja = 176 + (incluir ? resumen.length * 43 + 18 : 0);
  const y = alto - caja - 165;
  titular(ctx, r.afirmacion || "Afirmación no disponible", y - 285, reportera);
  ctx.save();
  ctx.translate(0, y);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.setLineDash([9, 8]);
  ctx.beginPath();
  ctx.roundRect(52, 0, 976, caja, 36);
  ctx.stroke();
  ctx.fillStyle = tinta;
  ctx.fillRect(444, -5, 192, 10);
  ctx.drawImage(adorno, 444, -21, 192, 42);
  ctx.save();
  ctx.translate(88, 40);
  ctx.scale(2, 2);
  ctx.lineJoin = ctx.lineCap = "round";
  for (const p of puntadas(bordado.contorno, bordado.detalle, color)) {
    ctx.strokeStyle = p.color;
    ctx.lineWidth = p.grosor;
    ctx.setLineDash(p.guiones ?? []);
    ctx.stroke(new Path2D(p.trazo));
  }
  ctx.restore();
  ctx.fillStyle = color;
  ctx.font = "650 72px Newsreader";
  ctx.fillText(r.veredicto, 210, 114, 782);
  ctx.fillStyle = papel;
  ctx.font = '500 34px "DM Sans"';
  if (incluir) resumen.forEach((fila, i) => ctx.fillText(fila, 88, 184 + 43 * i));
  ctx.restore();
  const n = r.fuentes.length;
  ctx.font = '700 32px "DM Sans"';
  const dominios = [...new Set(r.fuentes.map(f => f.dominio))].join(" · ");
  const rotuloFuentes = n ? n === 1 ? "1 fuente" : n + " fuentes" : "Sin fuentes verificables";
  const pie = dominios ? rotuloFuentes + "   /   " + dominios : rotuloFuentes;
  ctx.fillText(ctx.measureText(pie).width <= 932 ? pie : rotuloFuentes, 72, alto - 80);
  const png = await new Promise<Blob>((resolver, rechazar) => {
    lienzo.toBlob(datos => datos ? resolver(datos) : rechazar(new Error("No se pudo generar el PNG.")));
  });
  return new File([png], "maf-" + formato + ".png", { type: "image/png" });
}

