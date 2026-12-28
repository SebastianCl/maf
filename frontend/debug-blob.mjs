import { chromium } from "playwright-core";

const EXEC = "/home/sebas/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome";

async function control(label, launchOpts) {
  const browser = await chromium.launch(launchOpts);
  const page = await browser.newPage();
  await page.goto("about:blank");
  const dl = page.waitForEvent("download", { timeout: 5000 }).catch(() => null);
  await page.evaluate(() => {
    const u = URL.createObjectURL(new Blob(["hola"], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = u; a.download = "control.txt";
    document.body.appendChild(a); a.click();
  });
  const d = await dl;
  console.log(label, "=>", d ? `failure=${await d.failure()}` : "sin evento");
  await browser.close();
}

await control("channel=chromium (headless)", { channel: "chromium" });
await control("executablePath=chromium completo", { executablePath: EXEC });
await control("chromium completo + headless new", { executablePath: EXEC, headless: true });