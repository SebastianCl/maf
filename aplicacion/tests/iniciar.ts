import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { once } from "node:events";
import { resolve } from "node:path";

export default async function iniciar() {
  const python = resolve(process.platform === "win32" ? "../.venv/Scripts/python.exe" : "../.venv/bin/python");
  const proceso = spawn(existsSync(python) ? python : "python", ["tests/servidor.py"], {
    stdio: ["pipe", "pipe", "inherit"], windowsHide: true,
  });
  const salida = once(proceso, "exit");
  const url = await Promise.race([once(proceso.stdout, "data").then(([datos]) => datos.toString().trim()),
    salida.then(() => null)]);
  if (!url) throw new Error("No se pudo iniciar FastAPI para las pruebas.");
  process.env.PLAYWRIGHT_TEST_BASE_URL = url;
  return async () => {
    proceso.stdin.end();
    await salida;
  };
}
