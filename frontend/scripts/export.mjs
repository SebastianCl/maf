import {
  cp,
  lstat,
  mkdir,
  readdir,
  readFile,
  writeFile,
} from "node:fs/promises";
import { createHash } from "node:crypto";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const project = fileURLToPath(new URL("../", import.meta.url));
const manifest = "maf-build.json";

async function inventory(root, relative = "") {
  const files = {};
  for (const name of (await readdir(join(root, relative))).sort()) {
    const file = join(relative, name);
    const path = join(root, file);
    const stat = await lstat(path);
    if (stat.isDirectory()) Object.assign(files, await inventory(root, file));
    else if (!stat.isFile())
      throw Error("Enlace o archivo especial en " + file);
    else if (file !== manifest)
      files[file.replaceAll("\\", "/")] = createHash("sha256")
        .update(await readFile(path))
        .digest("hex");
  }
  return files;
}

// Destino fijo, relativo al proyecto. Nunca se vacía el directorio de activos del servidor.
export async function exportStatic(parent) {
  const dist = join(project, "dist");
  const next = await inventory(dist);
  if (!next["index.html"] || !(await lstat(parent)).isDirectory())
    throw Error("Comprueba las carpetas dist y servido");
  const target = join(parent, "maf-ui");
  const marker = join(target, manifest);
  try {
    await mkdir(target);
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    if (!(await lstat(target)).isDirectory()) throw Error("Destino no válido");
    const files = await inventory(target);
    const previous = JSON.parse(
      await readFile(marker, "utf8").catch(() => "null"),
    );
    if (!previous || JSON.stringify(files) !== JSON.stringify(previous))
      throw Error("Destino con archivos ajenos o modificados");
  }
  // Solo se copian ficheros del bundle. Se conservan los recursos versionados anteriores.
  await cp(dist, target, { recursive: true });
  await writeFile(marker, JSON.stringify(await inventory(target), null, 2));
  return target;
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  console.log(
    "Exportación local en",
    await exportStatic(join(project, "servido")),
  );
}
