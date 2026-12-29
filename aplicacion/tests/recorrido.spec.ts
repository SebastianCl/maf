import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";

const enlace = (page: Page) => page.getByRole("textbox", { name: "Enlace de la noticia" });
const boton = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
async function confirmarAccion(page: Page, nombre: string) {
  await boton(page, nombre).click();
  await page.getByRole("dialog").getByRole("button", { name: nombre, exact: true }).click();
}
async function enviar(page: Page, ruta: string) {
  await enlace(page).fill("https://medio.example/" + ruta);
  await boton(page, "Verificar noticia").click();
}
async function sinDesborde(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(enlace(page)).toBeVisible();
});

test("la interfaz clásica usa la misma API y conserva sus controles", async ({ page }) => {
  const ranking = page.waitForResponse(r => r.url().endsWith("/api/fuentes"));
  await page.goto("/clasica/");
  expect((await ranking).ok()).toBe(true);
  await expect(page.locator("#tabla-ranking")).toBeVisible();
  await expect(page.locator("#boton")).toBeVisible();
});

test("el formulario espera al servidor, evita duplicados y permite volver a intentar", async ({ page }) => {
  let solicitudes = 0;
  page.on("request", r => { if (r.url().endsWith("/api/verificar")) solicitudes++; });
  await enlace(page).fill("mal");
  await boton(page, "Verificar noticia").click();
  await expect(page.getByRole("alert")).toContainText("enlace completo");
  expect(solicitudes).toBe(0);
  await enlace(page).fill("https://medio.example/lenta");
  await boton(page, "Verificar noticia").dblclick();
  await expect(page.getByText("Siguiendo el hilo…")).toBeVisible();
  await expect(page.getByRole("heading", { name: "En disputa" })).toBeVisible({ timeout: 9000 });
  expect(solicitudes).toBe(1);
  await boton(page, "Verificar otra noticia").click();
  await page.getByRole("dialog").getByRole("button", { name: "Cancelar" }).click();
  await expect(page.getByRole("heading", { name: "En disputa" })).toBeVisible();
  await confirmarAccion(page, "Verificar otra noticia");
  await enviar(page, "fallo");
  await expect(page.getByRole("alert")).toContainText("No pudimos verificar");
  await expect(enlace(page)).toHaveValue(/fallo/);
  await enviar(page, "respaldo");
  await expect(page.getByRole("heading", { name: "Respaldada" })).toBeVisible();
});

test("cancelar la espera descarta la respuesta tardía", async ({ page }) => {
  await enviar(page, "lenta-cancelada");
  await boton(page, "Cancelar").click();
  await enviar(page, "rechazo");
  await expect(page.getByRole("heading", { name: "Desmentida" })).toBeVisible();
  await page.waitForTimeout(3400);
  await expect(page.getByRole("heading", { name: "Desmentida" })).toBeVisible();
});

test("el veredicto precede a una noticia extensa en escritorio y móvil", async ({ page }) => {
  for (const ancho of [1280, 320]) {
    await page.setViewportSize({ width: ancho, height: 850 });
    await enviar(page, "larga");
    const veredicto = page.locator(".resultado .dictamen");
    const noticia = page.locator(".afirmacion-resultado");
    await expect(veredicto).toBeVisible();
    await expect(page.getByRole("heading", { name: "Resultado de la verificación" })).toBeFocused();
    const posicionVeredicto = await veredicto.boundingBox();
    const posicionNoticia = await noticia.boundingBox();
    expect(posicionVeredicto!.y).toBeLessThan(850);
    expect(posicionVeredicto!.y).toBeLessThan(posicionNoticia!.y);
    await expect(boton(page, "Explorar las 3 fuentes")).toBeVisible();
    await expect(boton(page, "Compartir")).toBeVisible();
    await sinDesborde(page);
    await confirmarAccion(page, "Verificar otra noticia");
  }
});

test("evidencias y ranking conservan la verificación", async ({ page }) => {
  let solicitudes = 0;
  page.on("request", r => { if (r.url().endsWith("/api/verificar")) solicitudes++; });
  // El aprendizaje previo puede cambiar los puntajes de la base temporal.
  const respuesta = page.waitForResponse(r => r.url().endsWith("/api/verificar"));
  await enviar(page, "noticia");
  const { consenso, fuentes } = await (await respuesta).json();
  await boton(page, "Explorar las 3 fuentes").click();
  await page.getByRole("link", { name: "Fuentes", exact: true }).click();
  await expect(page.locator("#fuentes")).toBeFocused();
  const detalle = page.locator(".detalle-fuente");
  await expect(detalle).toContainText("chequeado.com · Respalda");
  await expect(detalle).toContainText("«Abre desde las nueve.»");
  await expect(page.locator(".valor strong")).toHaveText(
    consenso.toLocaleString("es-CO", { signDisplay: "exceptZero" }));
  await boton(page, "Fuente siguiente").click();
  await expect(boton(page, "Fuente siguiente")).toBeFocused();
  await expect(detalle).toContainText("reuters.com · Contradice");
  await expect(detalle).toContainText("«Los domingos cierra.»");
  await expect(detalle).toContainText(String(Math.round(fuentes[1].puntaje * 100)) + " %");
  await expect(detalle.getByRole("link", { name: "Abrir fuente" })).toHaveAttribute("href", "https://reuters.com/domingos");
  await page.getByRole("group", { name: /Fichas de fuentes/ }).press("ArrowLeft");
  await expect(detalle).toContainText("«Abre desde las nueve.»");
  await page.getByRole("button", { name: /Neutrales/ }).click();
  await expect(page.locator(".comparison [role=status]")).toHaveText("chequeado.com");
  await boton(page, "Volver al resultado").click();
  await boton(page, "Ranking de fuentes").click();
  await expect(page.getByRole("rowheader", { name: "reuters.com" })).toBeVisible();
  await boton(page, "Verificar").click();
  await expect(boton(page, "Explorar las 3 fuentes")).toBeVisible();
  expect(solicitudes).toBe(1);
});

test("las citas de distinta longitud conservan la altura de la ficha", async ({ page }) => {
  for (const width of [1280, 320]) {
    await page.setViewportSize({ width, height: 850 });
    await enviar(page, "citas-variables");
    await boton(page, "Explorar las 3 fuentes").click();
    const detalle = page.locator(".detalle-fuente");
    await expect(detalle).toBeVisible();
    const leer = boton(page, "Leer cita completa");
    const posiciones = () => page.evaluate(() =>
      [".detalle-fuente", ".enlace-fuente", ".capitulo-fuentes + .capitulo"].map(selector => {
        const { top, height } = document.querySelector(selector)!.getBoundingClientRect();
        return [top + scrollY, height];
      }));
    await page.evaluate(() => document.fonts.ready);
    const renglones = await detalle.locator(".vista-cita").evaluate(cita => {
      const estilo = getComputedStyle(cita);
      return parseFloat(estilo.height) / parseFloat(estilo.lineHeight);
    });
    expect(renglones).toBeCloseTo(5);
    await expect(leer).toBeHidden();
    const iniciales = await posiciones();
    await boton(page, "Fuente siguiente").click();
    await expect(leer).toBeVisible();
    expect(await posiciones()).toEqual(iniciales);
    await leer.click();
    const dialogo = page.getByRole("dialog", { name: "Cita completa" });
    await expect(dialogo.locator("blockquote")).toHaveText(
      "«" + "La biblioteca publica el horario de cada sede y avisa de los cambios por festivos. ".repeat(8).trim() + "»");
    await page.keyboard.press("Escape");
    await expect(dialogo).toBeHidden();
    await expect(leer).toBeFocused();
    await boton(page, "Fuente siguiente").click();
    await expect(detalle).toContainText("Esta fuente no incluye una cita.");
    await expect(leer).toBeHidden();
    expect(await posiciones()).toEqual(iniciales);
    await sinDesborde(page);
    await boton(page, "Volver al resultado").click();
    await confirmarAccion(page, "Verificar otra noticia");
  }
});

test("el donut comparte los colores de las tarjetas en ambas vistas y temas", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await enviar(page, "noticia");
  await boton(page, "Explorar las 3 fuentes").click();
  const colores = ["rgb(7, 92, 87)", "rgb(167, 46, 32)", "rgb(73, 51, 106)"];
  const tarjetas = page.locator(".car-card");
  const superficies = page.locator(".bdg-top");
  const leyenda = page.locator(".bdg-key");

  for (const tema of ["oscuro", "claro"]) {
    await boton(page, "Activar tema " + tema).click();
    for (const vista of ["3D", "Plano"]) {
      await boton(page, vista).click();
      for (let i = 0; i < colores.length; i++) {
        await expect(tarjetas.nth(i)).toHaveCSS("background-color", colores[i]);
        await expect(superficies.nth(i)).toHaveCSS("fill", colores[i]);
        await expect(leyenda.nth(i).locator(".bdg-dot")).toHaveCSS("background-color", colores[i]);
      }
      if (vista === "3D") {
        expect(await page.locator(".bdg-wall").count()).toBeGreaterThan(0);
        expect(await page.locator(".bdg-wall").first().evaluate(el => getComputedStyle(el).fill))
          .not.toBe(await superficies.first().evaluate(el => getComputedStyle(el).fill));
      }
      await leyenda.nth(2).click();
      await expect(leyenda.nth(2)).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator(".bdg-top[data-dim]")).toHaveCount(2);
      await leyenda.nth(2).click();
      await expect(page.locator(".bdg-top[data-dim]")).toHaveCount(0);
    }
  }
});

test("la evidencia comienza sin repetir la noticia ni la ficha del resultado", async ({ page }) => {
  await enviar(page, "larga");
  await boton(page, "Explorar las 3 fuentes").click();
  const evidencia = page.locator(".evidencias");
  await expect(evidencia.getByRole("heading", { name: "Evidencia de la verificación" })).toBeVisible();
  await expect(evidencia.getByText(/La biblioteca abrirá también/)).toHaveCount(0);
  await expect(evidencia.locator(".dictamen")).toHaveCount(0);
  await expect(evidencia.getByRole("button", { name: "Compartir" })).toBeVisible();
  await expect(evidencia.getByRole("link", { name: "Fuentes", exact: true })).toBeVisible();
  await boton(page, "Volver al resultado").click();
  await expect(page.locator(".afirmacion-resultado")).toContainText("La biblioteca abrirá también");
  await expect(page.locator(".resultado .dictamen")).toBeVisible();
});

test("la cabecera y las fuentes conservan su distribución en escritorio y móvil", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await enviar(page, "noticia");
  await boton(page, "Explorar las 3 fuentes").click();
  const titulo = page.getByRole("heading", { name: "Evidencia de la verificación" });
  const compartir = page.locator(".evidencias").getByRole("button", { name: "Compartir" });
  const indice = page.locator(".evidencias .index");
  const textoFuentes = page.locator(".capitulo-fuentes > div:first-child");
  const tarjetas = page.locator(".capitulo-fuentes .fuentes");
  const detalle = page.locator(".detalle-fuente");
  const [t, c, i, f, tarjeta, d] = await Promise.all([titulo, compartir, indice, textoFuentes, tarjetas, detalle].map(e => e.boundingBox()));
  expect(c!.x).toBeGreaterThan(t!.x + t!.width);
  expect(Math.abs(c!.y - t!.y)).toBeLessThan(25);
  expect(i!.y - (t!.y + t!.height)).toBeGreaterThan(30);
  expect(tarjeta!.y + tarjeta!.height / 2).toBeCloseTo((f!.y + d!.y + d!.height) / 2, 0);
  expect(d!.x).toBe(f!.x);
  expect(d!.x + d!.width).toBeLessThan(tarjeta!.x);
  await page.setViewportSize({ width: 320, height: 850 });
  await sinDesborde(page);
  await expect(titulo).toBeVisible();
  await expect(compartir).toBeVisible();
  await expect(indice).toBeVisible();
  const paginacion = await boton(page, "Fuente siguiente").boundingBox();
  const detalleMovil = await detalle.boundingBox();
  expect(detalleMovil!.y).toBeGreaterThan(paginacion!.y + paginacion!.height);
});

test("ranking vacío y error recuperable", async ({page}) => {
  let intento = 0;
  await page.route("**/api/fuentes", r => r.fulfill(++intento === 1 ? {status: 503} : {json: []}));
  await boton(page, "Ranking de fuentes").click();
  await boton(page, "Volver a cargar").click();
  await expect(page.getByRole("status")).toContainText("Todavía no hay");
});

test("el historial recupera el análisis original y agrupa sus revisiones", async ({ page, browser }) => {
  await page.setViewportSize({ width: 320, height: 850 });
  let consultas = 0;
  page.on("request", r => { if (r.url().endsWith("/api/verificar")) consultas++; });
  const esperarResultado = () => page.waitForResponse(r => r.url().endsWith("/api/verificar"));
  const inicial = esperarResultado();
  await enviar(page, "historial-respaldo");
  const primero = await (await inicial).json();
  await expect(page.locator(".resultado time")).toHaveAttribute("datetime", primero.fecha_analisis);

  await boton(page, "Mis verificaciones").click();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Mis verificaciones" })).toBeVisible();
  await sinDesborde(page);
  const fila = page.locator(".historial-fila");
  await expect(fila).toHaveCount(1);
  await fila.getByRole("button").click();
  await boton(page, "Explorar las 3 fuentes").click();
  await expect(page.locator(".detalle-fuente")).toContainText("Abre desde las nueve.");
  await boton(page, "Volver al resultado").click();
  expect(consultas).toBe(1);

  const otraVentana = await browser.newPage({ baseURL: new URL(page.url()).origin });
  try {
    await otraVentana.goto("/#historial");
    await expect(otraVentana.getByText("Las noticias que verifiques aparecerán aquí.")).toBeVisible();
    await boton(otraVentana, "Verificar").click();
    const guardado = otraVentana.waitForResponse(r => r.url().endsWith("/api/verificar"));
    await enviar(otraVentana, "historial-respaldo");
    expect(await (await guardado).json()).toEqual(primero);
  } finally {
    await otraVentana.close();
  }

  await boton(page, "Verificar de nuevo").click();
  await expect(page.getByRole("dialog", { name: "¿Verificar de nuevo?" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.locator(".resultado time")).toHaveAttribute("datetime", primero.fecha_analisis);
  expect(consultas).toBe(1);

  const nuevo = esperarResultado();
  await confirmarAccion(page, "Verificar de nuevo");
  const segundo = await (await nuevo).json();
  expect(segundo.revision).not.toBe(primero.revision);
  await expect(page.locator(".resultado time")).toHaveAttribute("datetime", segundo.fecha_analisis);
  await boton(page, "Volver a mis verificaciones").click();
  await expect(fila).toHaveCount(1);
  await fila.getByText("Análisis anteriores (1)").click();
  await fila.locator("details").getByRole("button").click();
  await expect(page.locator(".resultado time")).toHaveAttribute("datetime", primero.fecha_analisis);
  expect(consultas).toBe(2);
});

test("Instagram solicita material y permite corregir antes de verificar", async ({page}) => {
  await enlace(page).fill("https://www.instagram.com/reel/prueba/");
  await boton(page, "Leer publicación").click();
  await page.getByLabel("Texto o transcripción").fill("La biblioteca abre los domingos.");
  await boton(page, "Preparar afirmación").click();
  const campo = page.getByLabel("Afirmación de Instagram");
  await expect(campo).toHaveValue("La biblioteca abre los domingos.");
  await campo.fill("La sede norte abre los domingos.");
  await boton(page, "Buscar fuentes").click();
  await expect(page.getByText("La sede norte abre los domingos.")).toBeVisible();
  await expect(page.getByText(/afirmación que editaste/)).toBeVisible();
});

test("Instagram recupera la entrada si vence la confirmación", async ({page}) => {
  await enlace(page).fill("https://instagram.com/p/prueba/");
  await boton(page, "Leer publicación").click();
  await expect(page.getByLabel("Afirmación de Instagram")).toBeVisible();
  await page.route("**/api/verificar", r => r.fulfill({ status:410, json:{detail:"Confirmación vencida."} }));
  await boton(page, "Buscar fuentes").click();
  await expect(page.getByRole("alert")).toContainText("vencida");
  await expect(boton(page, "Leer publicación")).toBeVisible();
});

test("capturas, validación y cambio de noticia", async ({page}) => {
  await boton(page, "Captura").click();
  const campo = page.getByLabel("Elegir captura");
  await campo.setInputFiles({name:"ejemplo.txt", mimeType:"text/plain", buffer:Buffer.from("hola")});
  await expect(page.getByRole("alert")).toContainText("PNG");
  await campo.setInputFiles({name:"grande.jpg", mimeType:"image/jpeg", buffer:Buffer.alloc(10485761)});
  await expect(page.getByRole("alert")).toContainText("10 MB");
  await campo.setInputFiles("src/assets/maf-figura.webp");
  await expect(page.getByAltText("Vista previa de la captura")).toBeVisible();
  await boton(page, "Verificar noticia").click();
  await expect(page.getByText("El museo amplía su horario.")).toBeVisible();
  await confirmarAccion(page, "Verificar otra noticia");
  await boton(page, "Enlace").click();
  await enviar(page, "sin-datos");
  await expect(page.getByText(/No se encontraron fuentes verificables/)).toContainText("Consenso de MAF · 0");
  await expect(page.getByText(/Explorar la/)).toHaveCount(0);
});

test("compartir envía únicamente la ficha seleccionada al navegador", async ({ page }) => {
  await page.evaluate(() => {
    navigator.canShare = datos => datos?.files?.[0]?.type === "image/png";
    navigator.share = async datos => { document.body.dataset.archivo = datos?.files?.[0]?.name; };
  });
  await enviar(page,"enviar");
  await boton(page,"Compartir").click();
  const dialogo = page.getByRole("dialog");
  await dialogo.getByRole("radio", { name: /Historia/ }).check({force: true});
  await dialogo.getByRole("button", { name: "Compartir", exact: true }).click();
  await expect(page.locator("body")).toHaveAttribute("data-archivo", "maf-historia.png");
});

test("fichas y texto usan los datos actuales", async ({page, context}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await enviar(page, "compartir");
  await boton(page, "Compartir").click();
  const dialogo = page.getByRole("dialog");
  for (const [formato, alto] of [["Vertical",1350],["Cuadrada",1080],["Historia",1920]] as const) {
    await dialogo.getByRole("radio",{name:new RegExp(formato)}).check({force:true});
    const descarga = page.waitForEvent("download");
    await dialogo.getByText("Descargar PNG").click();
    const png = await readFile(await (await descarga).path());
    expect([png.readUInt32BE(16),png.readUInt32BE(20)]).toEqual([1080,alto]);
    await descarga.then(d => d.saveAs(test.info().outputPath(formato + ".png")));
  }
  await boton(page, "Copiar texto con fuentes").click();
  await expect(dialogo.getByText("Texto copiado")).toBeVisible();
  const texto = await page.evaluate(() => navigator.clipboard.readText());
  expect(texto).toContain("En disputa");
  expect(texto).toContain("https://reuters.com/domingos");
  expect(texto).not.toContain("Remanso");
  await page.keyboard.press("Escape");
  await confirmarAccion(page, "Verificar otra noticia");
  await enviar(page, "larga");
  await boton(page, "Compartir").click();
  await dialogo.getByRole("radio", {name:/Cuadrada/}).check({force:true});
  await expect(dialogo.getByText("Descargar PNG")).toBeVisible();
});

for (const ancho of [320, 1280]) {
  test("teclado, diseño y contraste a " + ancho, async ({page}) => {
    await page.setViewportSize({width:ancho, height:850});
    await page.emulateMedia({reducedMotion:"reduce"});
    await expect(page.getByRole("heading", {
      name: "Antes de compartir, mejor asegura las fuentes.", exact: true, level: 1,
    })).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(page.getByText("Saltar al contenido")).toBeFocused();
    for (const tema of ["oscuro","claro"]) {
      await boton(page, "Activar tema " + tema).click();
      await sinDesborde(page);
      await page.screenshot({path:test.info().outputPath("portada-"+tema+".png"),fullPage:true});
      const problemas = (await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa"]).analyze()).violations;
      expect(problemas.map(p => p.id)).toEqual([]);
    }
    await enviar(page, "una-fuente-sin-cita");
    await expect(page.getByText("Sin evidencia suficiente")).toBeVisible();
    await sinDesborde(page);
    await boton(page, "Explorar la fuente").click();
    await expect(page.getByRole("link", {name:"Abrir fuente"})).toBeVisible();
    await expect(page.locator(".detalle-fuente")).toContainText("Esta fuente no incluye una cita.");
    await expect(boton(page, "Fuente siguiente")).toHaveCount(0);
    await sinDesborde(page);
    await page.screenshot({path:test.info().outputPath("exploracion.png"),fullPage:true});
    await boton(page,"Ranking de fuentes").click();
    await expect(page.getByRole("table")).toBeVisible();
    await sinDesborde(page);
  });
}
