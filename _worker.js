/* FácilPOS · dominio oficial.
   - /landing  -> pagina comercial propia (archivos estaticos de este proyecto)
   - todo lo demas -> la aplicacion publicada, con la marca cambiada al vuelo
   La app v218 se publica desde otro proyecto; aqui se entrega ya rebautizada.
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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const ruta = url.pathname;

    if (ruta === '/landing') return Response.redirect(url.origin + '/landing/', 301);
    if (ruta.startsWith('/landing/')) return env.ASSETS.fetch(request);

    const cabeceras = new Headers(request.headers);
    cabeceras.set('host', 'produpos.pages.dev');
    cabeceras.delete('cf-connecting-ip');
    const init = { method: request.method, headers: cabeceras, redirect: 'manual' };
    if (request.method !== 'GET' && request.method !== 'HEAD') init.body = request.body;

    const r = await fetch(ORIGEN + ruta + url.search, init);
    const tipo = r.headers.get('content-type') || '';
    const salida = new Headers(r.headers);
    salida.set('x-facilpos', '1');

    if (!TIPOS.test(tipo) || r.status !== 200) {
      return new Response(r.body, { status: r.status, statusText: r.statusText, headers: salida });
    }

    const texto = await r.text();
    const nuevo = rebautizar(texto);
    /* el cuerpo ya viene descomprimido: no heredar la compresion del origen */
    salida.delete('content-length');
    salida.delete('content-encoding');
    salida.delete('etag');
    salida.delete('transfer-encoding');
    return new Response(nuevo, { status: r.status, statusText: r.statusText, headers: salida });
  },
};
