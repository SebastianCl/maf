import { test, expect } from "@playwright/test";

test("repro descargas blob", async ({ page }) => {
  await page.goto("/");

  // Control 1: blob de texto SIN diálogo modal (página limpia).
  const c1 = page.waitForEvent("download", { timeout: 5000 }).catch(() => null);
  await page.evaluate(() => {
    const u = URL.createObjectURL(new Blob(["hola"], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = u; a.download = "control.txt";
    document.body.appendChild(a); a.click();
  });
  const r1 = await c1;
  console.log("CONTROL-sin-dialogo:", r1 ? await r1.failure() : "sin evento");

  // Flujo de la ficha.
  const campo = page.getByLabel("Enlace de la noticia");
  await campo.fill("https://ejemplo.test/noticia");
  await campo.press("Enter");
  const ficha = page.getByRole("dialog", { name: "Ficha de verificación" });
  await page.getByRole("button", { name: "Compartir ficha" }).click();
  await expect(ficha.getByRole("img")).toHaveJSProperty("naturalHeight", 1350);

  // Control 2: blob de texto pero con el diálogo modal abierto.
  const c2 = page.waitForEvent("download", { timeout: 5000 }).catch(() => null);
  await page.evaluate(() => {
    const u = URL.createObjectURL(new Blob(["hola"], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = u; a.download = "control2.txt";
    document.querySelector("dialog")?.appendChild(a); a.click();
  });
  const r2 = await c2;
  console.log("CONTROL-con-dialogo:", r2 ? await r2.failure() : "sin evento");

  // Descarga real de la ficha.
  const d = page.waitForEvent("download", { timeout: 5000 }).catch(() => null);
  await ficha.getByText("Descargar PNG").click();
  const r = await d;
  console.log("FICHA:", r ? await r.failure() : "sin evento");
});