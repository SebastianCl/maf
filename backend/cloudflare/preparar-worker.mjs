import { copyFile, mkdir } from 'node:fs/promises';

// Wrangler busca módulos Python junto al punto de entrada. Limita esa búsqueda a MAF.
const destino = new URL('./.wrangler/codigo/maf/', import.meta.url);
await mkdir(destino, { recursive: true });

const fuentes = new URL('../maf/', import.meta.url);
const modulos = ['__init__.py', 'app.py', 'cache_verificaciones.py', 'fuentes.py', 'instagram.py', 'nube.py', 'verificador.py'];
await Promise.all([
  copyFile(new URL('./worker.py', import.meta.url), new URL('../worker.py', destino)),
  ...modulos.map((nombre) => copyFile(new URL(nombre, fuentes), new URL(nombre, destino))),
]);
