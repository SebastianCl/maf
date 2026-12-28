import { expect, test } from "@playwright/test";

test("La comparación mantiene el original y permite cambiar de gesto con teclado", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/#galeria");
  const estudio = page.getByRole("region", { name: "Escenas de la reportera" });
  const comparar = estudio.getByLabel("Comparar con el original");
  const original = estudio.getByRole("img", { name: /Reportera con lápiz/ });
  await comparar.check();
  for (const nombre of ["Investigación", "Observación", "Consulta", "Sin evidencia", "Bienvenida"]) {
    const opcion = estudio.getByRole("button", { name: nombre });
    await opcion.press("Enter");
    await expect(opcion).toHaveAttribute("aria-pressed", "true");
    await expect(estudio.locator("figcaption")).toHaveText(["Original", nombre]);
    await expect(original).toBeVisible();
    expect(await estudio.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  }
  await comparar.uncheck();
  await expect(original).toHaveCount(0);
  await expect(estudio.locator("figcaption")).toHaveText("Bienvenida");
});
