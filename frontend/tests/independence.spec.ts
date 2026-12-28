import { test, expect } from "@playwright/test";
import { createServer } from "vite";

test("Dos instancias no comparten selección ni destinos", async ({ page }) => {
  const server = await createServer({ server: { host: "127.0.0.1", port: 0 } });
  try {
    await server.listen();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(
      new URL("tests/instances.html", server.resolvedUrls!.local[0]).href,
    );
    const [a, b] = ["A", "B"].map((name) =>
      page.getByRole("region", { name, exact: true }),
    );
    await expect(page.locator(".bdg")).toHaveCount(2);
    await a.getByLabel("Fuente siguiente").click();
    await expect(a.locator(".extract")).toContainText("Junta local");
    await expect(b.locator(".extract")).toContainText("Radio del Río");
    await a.getByText("Contradicen").click();
    await expect(a.locator(".bdg-fig")).toHaveText("3");
    await expect(b.locator(".bdg-fig")).toHaveText("5");
    await b.locator(".links a").nth(1).click();
    await expect(page).toHaveURL(/#Bcontexto$/);
    await expect(page.locator(".lqg-canvas")).toHaveCount(2);
  } finally {
    await page.close();
    await server.close();
  }
});

test("El cubo responde y se detiene cuando sale de la vista", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const clear = CanvasRenderingContext2D.prototype.clearRect;
    CanvasRenderingContext2D.prototype.clearRect = function (...args) {
      const canvas = this.canvas;
      if (canvas.matches(".asc-canvas"))
        canvas.dataset.draws = String(Number(canvas.dataset.draws ?? 0) + 1);
      return clear.apply(this, args);
    };
  });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/#noticia");
  const field = page.locator(".asc-canvas");
  const frames = async () => Number(await field.getAttribute("data-draws"));
  await expect(field).toBeInViewport();
  await page.waitForTimeout(350);
  const base = await frames();
  await page.waitForTimeout(300);
  expect(await frames()).toBe(base);
  await field.hover();
  await expect.poll(frames).toBeGreaterThan(base + 2);
  await page.evaluate(() =>
    window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }),
  );
  await expect(field).not.toBeInViewport();
  await page.waitForTimeout(250);
  const last = await frames();
  await page.waitForTimeout(400);
  expect(await frames()).toBe(last);
});

test("Reflujo equivalente al 200 % en 1280 × 900", async ({ browser }) => {
  const page = await browser.newPage({
    viewport: { width: 640, height: 450 },
    deviceScaleFactor: 2,
  });
  await page.goto("/#noticia");
  await expect(page.locator(".bdg")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    640,
  );
  await page.getByText("Galería", { exact: true }).click();
  await expect(page.locator(".portraits")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    640,
  );
  await page.close();
});
