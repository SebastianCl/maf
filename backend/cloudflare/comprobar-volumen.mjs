import { execFileSync } from 'node:child_process';

const salida = execFileSync('node', [
  'node_modules/wrangler/bin/wrangler.js', 'd1', 'execute', 'FUENTES',
  '--remote', '--json', '--command',
  "SELECT dia, consultas FROM uso_perplexity WHERE dia >= date('now', '-1 day') AND consultas > 100 ORDER BY dia",
], { encoding: 'utf8' });

const bloques = JSON.parse(salida);
if (!Array.isArray(bloques) || !Array.isArray(bloques[0]?.results)) {
  throw new Error('D1 no devolvió el recuento esperado.');
}

for (const fila of bloques[0].results) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fila.dia) || !Number.isInteger(fila.consultas)) {
    throw new Error('D1 devolvió una fila de uso inesperada.');
  }
  console.log(`${fila.dia} ${fila.consultas}`);
}
