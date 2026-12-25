/* FácilPOS · dominio oficial.
   - /landing            -> pagina comercial propia (archivos estaticos de este proyecto)
   - todo lo demas       -> la APLICACION, servida desde este mismo proyecto (carpeta /app)
                            y, si algun archivo no existe aqui, se pide al origen publicado.
   La app v218 ya vive en este proyecto: sus archivos estan en app/ con la marca FácilPOS
   aplicada en el codigo, asi que aqui ya no hace falta rebautizar al vuelo.
   El proxy a produpos.pages.dev queda solo como respaldo de archivos no copiados.
   Nota: "FlashPOS Comprobantes" es la carpeta real en el Drive del comerciante
   y NO se renombra, para que el respaldo existente siga encontrandose. */
const ORIGEN = 'https://produpos.pages.dev';

const VIEJO = 'FlashPOS';
const NUEVO = 'F\u00E1cilPOS';
const PROTEGIDO = 'FlashPOS Comprobantes';
const SALVAVIDAS = '\u0000CARPETA_DRIVE\u0000';

const TIPOS = /text\/html|javascript|ecmascript|application\/json|text\/css|webmanifest|text\/plain/i;

function rebautizar(texto) {
  if (texto.indexOf(VIEJO) === -1) return texto;
  return texto.split(PROTEGIDO).join(SALVAVIDAS)
    .split(VIEJO).join(NUEVO)
    .split(SALVAVIDAS).join(PROTEGIDO);
}

/* Ruta del archivo local correspondiente a una URL de la app. */
function rutaLocal(ruta) {
  if (ruta === '/' || ruta === '') return '/app/index.html';
  if (ruta.endsWith('/')) return '/app' + ruta + 'index.html';
  return '/app' + ruta;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const ruta = url.pathname;

    if (ruta === '/landing') return Response.redirect(url.origin + '/landing/', 301);
    if (ruta.startsWith('/landing/')) return env.ASSETS.fetch(request);

    /* 1) La app se sirve desde este proyecto. */
    if (request.method === 'GET' || request.method === 'HEAD') {
      const destino = new URL(rutaLocal(ruta), url.origin);
      const pedido = new Request(destino.toString(), { method: request.method, headers: request.headers });
      const local = await env.ASSETS.fetch(pedido);
      if (local.status === 200) {
        const h = new Headers(local.headers);
        /* el HTML y el service worker deben revalidarse siempre para no servir versiones viejas */
        if (/text\/html|javascript|webmanifest|text\/plain/i.test(h.get('content-type') || '')) {
          h.set('cache-control', 'public, max-age=0, must-revalidate');
        }
        h.set('x-facilpos', 'local');
        return new Response(local.body, { status: 200, headers: h });
      }
    }

    /* 2) Respaldo: archivos que aun no esten copiados se piden al origen. */
    const cabeceras = new Headers(request.headers);
    cabeceras.set('host', 'produpos.pages.dev');
    cabeceras.delete('cf-connecting-ip');
    const init = { method: request.method, headers: cabeceras, redirect: 'manual' };
    if (request.method !== 'GET' && request.method !== 'HEAD') init.body = request.body;

    const r = await fetch(ORIGEN + ruta + url.search, init);
    const tipo = r.headers.get('content-type') || '';
    const salida = new Headers(r.headers);
    salida.set('x-facilpos', 'origen');

    if (!TIPOS.test(tipo) || r.status !== 200) {
      return new Response(r.body, { status: r.status, statusText: r.statusText, headers: salida });
    }

    const texto = await r.text();
    const nuevo = rebautizar(texto);
    salida.delete('content-length');
    salida.delete('content-encoding');
    salida.delete('etag');
    salida.delete('transfer-encoding');
    return new Response(nuevo, { status: r.status, statusText: r.statusText, headers: salida });
  },
};
