const direccion = process.argv[2];
if (!direccion) throw new Error('Indica la dirección workers.dev que quieres comprobar.');

const raiz = new URL(direccion);
if (raiz.protocol !== 'https:' && raiz.hostname !== '127.0.0.1') {
  throw new Error('La dirección debe usar HTTPS.');
}

async function solicitar(ruta, opciones = {}) {
  for (let intento = 0; intento < 19; intento++) {
    const respuesta = await fetch(new URL(ruta, raiz), {
      signal: AbortSignal.timeout(20_000), ...opciones,
    });
    if (respuesta.status !== 404 || intento === 18) return respuesta;
    // workers.dev puede tardar en servir la versión recién publicada.
    await new Promise(resolver => setTimeout(resolver, 5_000));
  }
}

const portada = await solicitar('/');
const html = await portada.text();
if (!portada.ok || !html.includes('id="root"')) {
  throw new Error(`La portada React no respondió correctamente (${portada.status}).`);
}

const recurso = html.match(/(?:src|href)="(\/assets\/[^\"]+)"/);
const archivo = recurso && await solicitar(recurso[1]);
if (!archivo?.ok || archivo.headers.get('content-type')?.includes('text/html')) {
  throw new Error('La portada no pudo cargar sus recursos compilados.');
}

const ranking = await solicitar('/api/fuentes');
const dominios = await ranking.json().catch(() => null);
if (!ranking.ok || !Array.isArray(dominios) || !dominios.some(f => f.dominio === 'chequeado.com')) {
  throw new Error('El ranking no pudo leer la semilla de D1.');
}

const formulario = new FormData();
formulario.set('url', 'ftp://invalida.example');
const invalida = await solicitar('/api/verificar', { method: 'POST', body: formulario });
if (invalida.status !== 400) {
  throw new Error(`La API no validó la solicitud (${invalida.status}).`);
}

console.log(`MAF respondió en ${raiz.origin}: portada, assets, ranking y validación de API.`);
