import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";

async function audit(page: Page) {
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    result.violations.map((v) => [
      v.id,
      v.nodes.map((n) => [n.target, n.failureSummary]),
    ]),
  ).toEqual([]);
}

test("Navegación por teclado, foco, datos locales y lectura sin movimiento", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (
      r.url().includes("/api/") ||
      (/^https?:/.test(r.url()) && new URL(r.url()).hostname !== "127.0.0.1")
    )
      errors.push(r.url());
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#noticia");
  await expect(page.locator(".bdg")).toBeVisible();
  const canvas = page.locator(".asc-canvas");
  const pixels = () =>
    canvas.evaluate((el: HTMLCanvasElement) => el.toDataURL());
  const initial = await pixels();
  await canvas.hover();
  await page.waitForTimeout(160);
  expect((await pixels()) === initial).toBeTruthy();
  for (const hash of ["fuente", "contexto", "verificacion", "relacion"]) {
    const link = page.locator('.links a[href="#' + hash + '"]');
    await link.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("#" + hash)).toBeFocused();
    await expect(page.locator("#" + hash)).toBeInViewport();
  }
  const chart = page.locator(".bdg");
  await chart.getByText("Plano").click();
  await chart.getByText("Contradicen").click();
  await expect(page.locator(".comparison [role=status]")).toContainText(
    "Junta local",
  );
  await expect(chart.locator(".bdg-fig")).toHaveText("3");
  await chart.getByText("Contradicen").click();
  await expect(chart.locator(".bdg-fig")).toHaveText("5");
  await page.locator(".car-track").focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".extract")).toContainText("Junta local");
  await page.getByRole("button", { name: "Fuente anterior" }).click();
  await expect(page.locator(".extract")).toContainText("Radio del Río");
  expect(errors).toEqual([]);
});

test("Galería, extremos de datos y controles de lente", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Galería" }).click();
  await expect(page.locator(".portraits svg")).toHaveCount(3);
  const imagen = page.locator(".bordado img");
  for (const nombre of ["Medio cuerpo", "Retrato", "Figura completa"]) {
    const boton = page.getByRole("button", { name: new RegExp(nombre) });
    await boton.focus();
    await boton.press("Enter");
    await expect(boton).toHaveAttribute("aria-pressed", "true");
    await expect(imagen).toHaveAttribute("src", (await boton.locator("img").getAttribute("src"))!);
    await imagen.evaluate((img: HTMLImageElement) => img.decode());
  }
  await page.getByText("Una fuente", { exact: true }).click();
  await expect(page.locator(".pager")).toHaveCount(0);
  await expect(page.locator(".bdg-key")).toHaveCount(1);
  await page.getByText("Sin datos", { exact: true }).click();
  await expect(page.getByText("Sin fuentes para mostrar.")).toBeVisible();
  await expect(page.locator(".empty")).toBeVisible();
  await page.getByText("Texto largo", { exact: true }).click();
  await expect(page.locator(".extract")).toContainText(
    "la revisión del tablero",
  );
  await page.locator(".lqg").scrollIntoViewIfNeeded();
  const lens = page.locator(".lqg-canvas");
  if (await lens.evaluate((c: HTMLCanvasElement) => !!c.getContext("webgl"))) {
    const button = page.getByRole("button", { name: "Mover lente izquierda" });
    await expect(button).toBeVisible();
    await page.mouse.move(0, 0);
    const before = await lens.screenshot();
    await button.focus();
    await page.keyboard.press("Enter");
    await page.waitForTimeout(380);
    expect((await lens.screenshot()).equals(before)).toBe(false);
  }
  await page.getByLabel("Simular imagen ausente").check();
  await expect(page.getByText("Aviso sin imagen")).toBeVisible();
  await expect(page.locator(".lens figcaption")).toContainText("Solo peatones");
});

test("Contenido alternativo sin WebGL y con colores forzados", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const context = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value: function (kind: string, options: unknown) {
        return kind === "webgl"
          ? null
          : Reflect.apply(context, this, [kind, options]);
      },
    });
  });
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/#noticia");
  await expect(page.locator(".lens img")).toBeVisible();
  await expect(page.locator(".lens figcaption")).toContainText("Solo peatones");
  await expect(page.locator(".tools")).toHaveCount(0);
  await expect(page.locator(".links a")).toHaveCount(4);
});

test("Anchos de pantalla, tres vistas y ambos temas", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  for (const vista of ["Verificar", "Noticia", "Galería"]) {
    await page.getByRole("button", { name: vista, exact: true }).click();
    if (vista === "Verificar") {
      await expect(page.getByRole("heading", {
        name: "Antes de compartir, mejor asegura las fuentes.", exact: true, level: 1,
      })).toBeVisible();
    } else {
      await expect(page.locator(".bdg")).toBeVisible();
    }
    for (const width of [320, 375, 640, 768, 851, 940, 960, 1101, 1280, 1440]) {
      await page.setViewportSize({ width, height: 860 });
      await page.waitForTimeout(100);
      const size = await page.evaluate(
        () => document.documentElement.scrollWidth,
      );
      expect
        .soft(
          size,
          "Ancho " + width + " en " + vista,
        )
        .toBe(width);
    }
    await audit(page);
    await page.locator(".theme").click();
    await audit(page);
  }
});

test("Gestos táctiles y carrusel circular", async ({ browser }) => {
  const page = await browser.newPage({
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  await page.goto("/#noticia");
  await page.locator(".links a").first().tap();
  await expect(page.locator("#fuente")).toBeInViewport();
  await page.getByLabel("Fuente anterior").tap();
  await expect(page.locator(".extract")).toContainText("Ruta vecinal");
  await page.getByLabel("Fuente siguiente").tap();
  await expect(page.locator(".extract")).toContainText("Radio del Río");
  await page.close();
});

test("Verificar valida el enlace y abre solo el caso ficticio", async ({ page }) => {
  const salidas: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/") || r.url().includes("ejemplo.test") || r.method() !== "GET") salidas.push(r.url());
  });
  await page.goto("/");
  const campo = page.getByLabel("Enlace de la noticia");
  await campo.fill("sin enlace");
  await campo.press("Enter");
  await expect(page.getByRole("alert")).toBeVisible();
  await campo.fill("https://ejemplo.test/noticia");
  await campo.press("Enter");
  await expect(page.locator(".recorrido")).toBeVisible();
  const escenario = page.getByLabel("Escenario ficticio");
  await escenario.selectOption({ label: "Sin evidencia suficiente" });
  await expect(page.getByRole("status")).toContainText("faltan fuentes");
  await escenario.selectOption({ label: "En disputa" });
  await page.getByText("Explorar las cinco fuentes").click();
  await expect(page.locator(".car-track")).toBeVisible();
  await page.getByRole("button", { name: "Volver al resultado" }).click();
  await expect(page.getByRole("heading", { name: "En disputa" })).toBeVisible();
  await page.getByText("Verificar otra noticia").click();
  await expect(campo).toHaveValue("");
  expect(salidas).toEqual([]);
});

test("La captura se previsualiza y se descarta al cancelar", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "Captura" }).click();
  const archivo = page.getByLabel("Elegir captura");
  await archivo.setInputFiles({ name: "error.png", mimeType: "image/png", buffer: Buffer.from("error") });
  await expect(page.getByRole("alert")).toBeVisible();
  await archivo.setInputFiles("src/assets/maf-retrato.webp");
  await expect(page.getByAltText("Vista previa de la captura")).toBeVisible();
  const enviar = page.getByRole("button", { name: "Verificar noticia" });
  await enviar.click();
  await expect(page.locator(".silueta")).toBeVisible();
  expect(await page.locator(".portada").evaluate((el) =>
    el.getAnimations({ subtree: true }).length,
  )).toBe(0);
  await page.getByText("Cancelar").click();
  await expect(enviar).toBeDisabled();
  await expect(page.locator(".captura img")).toHaveCount(0);
});

test("La guía se puede cerrar y permite probar los escenarios sin datos propios", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/");
  const ayuda = page.getByRole("button", { name: "¿Cómo funciona MAF?" });
  const guia = page.getByRole("dialog");
  await ayuda.click();
  await guia.getByText("Siguiente").click();
  await page.keyboard.press("Escape");
  await expect(ayuda).toBeFocused();
  await ayuda.press("Enter");
  await expect(guia).toContainText("Paso 1 de 3");
  await guia.getByText("Siguiente").click();
  await guia.getByText("Siguiente").click();
  await audit(page);
  await guia.getByText("Probar ejemplo").click();
  await expect(guia).not.toBeVisible();
  for (const titulo of ["Respaldada", "Desmentida"]) {
    await page.getByLabel("Escenario ficticio").selectOption({ label: titulo });
    await expect(page.getByRole("status")).toContainText(titulo);
    await expect(page.getByText("Explorar las cinco fuentes")).toHaveCount(0);
  }
});

test("La ficha descargada corresponde al escenario y no al enlace introducido", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  const campo = page.getByLabel("Enlace de la noticia");
  await campo.fill("https://ejemplo.test/noticia");
  await campo.press("Enter");
  const ficha = page.getByRole("dialog", { name: "Ficha de verificación" });
  for (const titulo of ["En disputa", "Respaldada", "Desmentida", "Sin evidencia suficiente"]) {
    await page.getByLabel("Escenario ficticio").selectOption({ label: titulo });
    await page.getByRole("button", { name: "Compartir ficha" }).click();
    const imagen = ficha.getByRole("img");
    await expect(imagen).toHaveAccessibleName(new RegExp(`Caso ficticio.*${titulo}`));
    await expect(imagen).not.toHaveAccessibleName(/ejemplo\.test/);
    await expect(imagen).toHaveJSProperty("naturalWidth", 1080);
    await expect(imagen).toHaveJSProperty("naturalHeight", 1350);
    const descarga = page.waitForEvent("download");
    await ficha.getByText("Descargar PNG").click();
    const archivo = await descarga;
    expect(await archivo.failure()).toBeNull();
    expect(archivo.suggestedFilename()).toMatch(/^maf-ejemplo-.*\.png$/);
    await page.keyboard.press("Escape");
    await expect(ficha).not.toBeVisible();
  }
});

test("Compartir desde el artículo entrega el PNG al menú del dispositivo", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.canShare = (datos) => datos?.files?.[0]?.type === "image/png";
    navigator.share = async (datos) => {
      document.body.dataset.compartido = datos?.files?.[0]?.name;
    };
  });
  await page.goto("/#noticia");
  await page.getByRole("button", { name: "Compartir ficha" }).click();
  await page.getByRole("button", { name: "Compartir", exact: true }).click();
  await expect(page.locator("body")).toHaveAttribute("data-compartido", "maf-ejemplo-disputa.png");
});

test("El formato elegido coincide con las dimensiones del PNG descargado", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/#noticia");
  await page.getByRole("button", { name: "Compartir ficha" }).click();
  const ficha = page.getByRole("dialog", { name: "Ficha de verificación" });
  for (const [nombre, alto] of [["Cuadrada", 1080], ["Historia", 1920], ["Vertical", 1350]] as const) {
    const opcion = ficha.getByRole("radio", { name: new RegExp(nombre) });
    if (nombre === "Cuadrada") await opcion.click();
    else await ficha.getByRole("radio", { checked: true }).press("ArrowRight");
    await expect(opcion).toBeChecked();
    await expect(opcion).toBeFocused();
    await expect(ficha.getByRole("img")).toHaveJSProperty("naturalHeight", alto);
    const descarga = page.waitForEvent("download");
    await ficha.getByText("Descargar PNG").click();
    const archivo = await descarga;
    const png = await readFile(await archivo.path());
    // Ancho y alto del bloque IHDR del archivo, independientes del tamaño de la vista previa.
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1080, alto]);
  }
});
