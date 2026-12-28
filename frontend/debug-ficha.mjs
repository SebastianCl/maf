import { chromium } from "playwright-core";

const browser = await chromium.launch({ channel: "chromium" });
const page = await browser.newPage({ locale: "es-CO", viewport: { width: 360, height: 800 } });
page.on("pageerror", (e) => console.log("[pageerror]", e.message));
page.on("console", (m) => { const t = m.text(); if (t.startsWith("REVOKE") || t.startsWith("ANCHOR") || m.type() === "error") console.log("[c]", t); });

await page.addInitScript(() => {
  const rev = URL.revokeObjectURL.bind(URL);
  URL.revokeObjectURL = (url) => { console.log("REVOKE", url, "\n" + new Error().stack.split("\n").slice(1, 4).join(" | ")); rev(url); };
  const crea = URL.createObjectURL.bind(URL);
  URL.createObjectURL = (b) => { const u = crea(b); console.log("CREATE", u); return u; };
});

await page.goto("http://127.0.0.1:4173/");
const campo = page.getByLabel("Enlace de la noticia");
await campo.fill("https://ejemplo.test/noticia");
await campo.press("Enter");
await page.waitForTimeout(1200);
const ficha = page.getByRole("dialog", { name: "Ficha de verificación" });
await page.getByLabel("Escenario ficticio").selectOption({ label: "En disputa" });
await page.getByRole("button", { name: "Compartir ficha" }).click();
const imagen = ficha.getByRole("img");
await imagen.evaluate((el) => el.decode()).catch(() => {});
await page.waitForTimeout(400);
console.log("ANCHOR href:", await ficha.getByText("Descargar PNG").getAttribute("href"));
const descarga = page.waitForEvent("download", { timeout: 8000 }).catch(() => null);
await ficha.getByText("Descargar PNG").click();
const archivo = await descarga;
if (!archivo) { console.log("SIN EVENTO download"); }
else {
  await page.waitForTimeout(1500);
  console.log("download failure:", await archivo.failure());
}
await browser.close();