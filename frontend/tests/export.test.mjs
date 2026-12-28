import test from "node:test";
import assert from "node:assert/strict";
import {
  mkdtemp,
  readFile,
  copyFile,
  writeFile,
  rm,
  mkdir,
} from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { preview } from "vite";
import { exportStatic } from "../scripts/export.mjs";

test("La exportación sirve el subdirectorio y conserva el índice y los archivos ajenos", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "maf-ui-test-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const original = await readFile("../static/index.html");
  await copyFile("../static/index.html", join(root, "index.html"));
  const target = await exportStatic(root);
  await exportStatic(root);
  assert.deepEqual(await readFile(join(root, "index.html")), original);
  const server = await preview({
    configFile: false,
    build: { outDir: root },
    preview: { host: "127.0.0.1", port: 0 },
  });
  try {
    const folder = new URL("maf-ui/", server.resolvedUrls.local[0]);
    const html = await (await fetch(folder)).text();
    assert.match(html, /id="root"/);
    const assets = [...html.matchAll(/(?:src|href)="([^"]+)"/g)];
    assert.ok(assets.length >= 3);
    for (const [, path] of assets) {
      assert.ok(new URL(path, folder).href.startsWith(folder.href));
      const response = await fetch(new URL(path, folder));
      assert.equal(response.status, 200);
      assert.doesNotMatch(response.headers.get("content-type"), /text\/html/);
    }
  } finally {
    await server.close();
  }
  await writeFile(join(target, "index.html"), "ajeno");
  await assert.rejects(exportStatic(root), /ajenos/);
  assert.equal(await readFile(join(target, "index.html"), "utf8"), "ajeno");
  const second = await mkdir(join(root, "prueba", "maf-ui"), {
    recursive: true,
  });
  await assert.rejects(exportStatic(second), /ajenos/);
});
