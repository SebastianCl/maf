import { chromium } from "playwright-core";

const browser = await chromium.launch({ channel: "chromium" });
const page = await browser.newPage({ locale: "es-CO" });
page.on("pageerror", (e) => console.log("[pageerror]", e.message));
page.on("console", (m) => { if (m.type() === "error") console.log("[console.error]", m.text()); });

// Registra cada revokeObjectURL con su pila, para saber quién libera el blob.
await page.addInitScript(() => {
  const original = URL.revokeObjectURL.bind(URL);
  URL.revokeObjectURL = (url) => {
    console.log("REVOKE", url, "\n" + new Error().stack);
    original(url);
  };
});

await page.goto("http://127.0.0.1:4173/#noticia");
await page.getByRole("button", { name: "Compartir ficha" }).click();
const ficha = page.getByRole("dialog", { name: "Ficha de verificación" });
await ficha.waitFor();

const radios = await ficha.getByRole("radio").evaluateAll((els) =>
  els.map((el) => ({ label: el.getAttribute("aria-label"), checked: el.getAttribute("aria-checked") })),
);
console.log("RADIOS:", JSON.stringify(radios, null, 2));

const imgs = await ficha.getByRole("img").count();
console.log("IMGS role=img:", imgs);

// intenta la descarga y observa
const descarga = page.waitForEvent("download", { timeout: 8000 }).catch(() => null);
await ficha.getByText("Descargar PNG").click();
const archivo = await descarga;
if (!archivo) console.log("SIN EVENTO download");
else {
  await page.waitForTimeout(1200);
  console.log("download failure:", await archivo.failure());
}
await browser.close();