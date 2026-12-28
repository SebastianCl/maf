import { test, expect, type Page } from "@playwright/test";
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
  await page.goto("/");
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
  await page.goto("/");
  await expect(page.locator(".lens img")).toBeVisible();
  await expect(page.locator(".lens figcaption")).toContainText("Solo peatones");
  await expect(page.locator(".tools")).toHaveCount(0);
  await expect(page.locator(".links a")).toHaveCount(4);
});

test("Anchos de pantalla, ambas vistas y temas", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  for (const gallery of [false, true]) {
    if (gallery) await page.getByText("Galería", { exact: true }).click();
    await expect(page.locator(".bdg")).toBeVisible();
    for (const width of [320, 375, 640, 768, 851, 940, 960, 1101, 1280, 1440]) {
      await page.setViewportSize({ width, height: 860 });
      await page.waitForTimeout(100);
      const size = await page.evaluate(
        () => document.documentElement.scrollWidth,
      );
      expect
        .soft(
          size,
          "Ancho " + width + " en " + (gallery ? "galería" : "noticia"),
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
  await page.goto("/");
  await page.locator(".links a").first().tap();
  await expect(page.locator("#fuente")).toBeInViewport();
  await page.getByLabel("Fuente anterior").tap();
  await expect(page.locator(".extract")).toContainText("Ruta vecinal");
  await page.getByLabel("Fuente siguiente").tap();
  await expect(page.locator(".extract")).toContainText("Radio del Río");
  await page.close();
});
