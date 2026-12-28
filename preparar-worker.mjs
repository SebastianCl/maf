import { copyFile, mkdir } from 'node:fs/promises';

// Wrangler busca módulos Python junto al punto de entrada. Limita esa búsqueda a MAF.
const destino = new URL('./.wrangler/codigo/', import.meta.url);
await mkdir(destino, { recursive: true });

const modulos = ['app.py', 'cache_verificaciones.py', 'fuentes.py', 'instagram.py', 'nube.py', 'verificador.py', 'worker.py'];
await Promise.all(modulos.map((nombre) =>
  copyFile(new URL(nombre, import.meta.url), new URL(nombre, destino)),
));
