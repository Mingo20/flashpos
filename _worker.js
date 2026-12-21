/* FlashPOS · dominio oficial.
   - /landing  -> pagina comercial propia (archivos estaticos de este proyecto)
   - todo lo demas -> la aplicacion publicada (mismo contenido que produpos.pages.dev)
   Cuando el codigo fuente v218 se mueva a este proyecto, el proxy desaparece. */
const ORIGEN = 'https://produpos.pages.dev';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const ruta = url.pathname;

    // la landing se sirve desde los archivos de este proyecto
    if (ruta === '/landing') return Response.redirect(url.origin + '/landing/', 301);
    if (ruta.startsWith('/landing/')) return env.ASSETS.fetch(request);

    const cabeceras = new Headers(request.headers);
    cabeceras.set('host', 'produpos.pages.dev');
    cabeceras.delete('cf-connecting-ip');
    const init = { method: request.method, headers: cabeceras, redirect: 'manual' };
    if (request.method !== 'GET' && request.method !== 'HEAD') init.body = request.body;

    const r = await fetch(ORIGEN + ruta + url.search, init);
    const salida = new Headers(r.headers);
    salida.set('x-flashpos', '1');
    return new Response(r.body, { status: r.status, statusText: r.statusText, headers: salida });
  },
};
