/* FácilPOS service worker: red primero para tener siempre la ultima version, cache como respaldo sin internet. */
const V = "flashpos-v218";
const ASSETS = [
  "./",
  "index.html",
  "landing.html",
  "manifest.json",
  "img/logo-96.png",
  "img/logo-192.png",
  "img/logo-512.png",
  "img/logo-maskable-512.png",
  "css/app.css?v=219", "css/pulido.css?v=219",
  "css/fiscal.css?v=219",
  "css/analitica.css?v=219",
  "js/tenant.js?v=219",
  "js/vista.js?v=219",
  "js/store.js?v=219",
  "js/vendor/forge.min.js",
  "js/vendor/qrcode.js",
  "js/ecf.js?v=219",
  "js/certificacion.js?v=219",
  "js/rechazos.js?v=219",
  "js/lote.js?v=219",
  "js/fiscal.js?v=219", "js/ecf-diario.js?v=219",
  "js/avisos.js?v=219",
  "js/cuentas.js?v=219",
  "js/ventas.js?v=219",
  "js/respaldo.js?v=219",
  "js/comprobantes.js?v=219",
  "js/analitica.js?v=219",
  "js/emisores.js?v=219",
  "js/sync.js?v=219",
  "js/catalogo-dr.js?v=219",
  "js/inventario-local.js?v=219",
  "js/memoria.js?v=219",
  "js/interprete.js?v=219",
  "js/voice.js?v=219",
  "js/ticket.js?v=219",
  "js/nubeperfil.js?v=219",
  "js/nubecert.js?v=219",
  "js/nubecert-ui.js?v=219",
  "js/extra.js?v=219",
  "js/nube.js?v=219",
  "js/dispositivo.js?v=219",
  "js/sound.js?v=219",
  "js/onboarding.js?v=219",
  "js/ruta.js?v=219",
  "js/identidad.js?v=219",
  "js/app.js?v=219", "js/imgcache.js?v=219", "js/negocio.js?v=219",
  "js/guia.js?v=219"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(V).then((c) => Promise.all(ASSETS.map((u) => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
/* la pagina puede pedir activar de inmediato una version que esta esperando */
self.addEventListener("message", (e) => { if (e.data === "activar") self.skipWaiting(); });

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      /* Solo se borran las caches de la APP (produpos-...). Las del modelo de voz
         (Cactus/Whistle y transformers) se conservan: si se borran, hay que descargar otra vez. */
      .then((ks) => Promise.all(ks.filter((k) => /^(produpos|flashpos)-v/i.test(k) && k !== V).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  /* Estrategia por tipo de recurso:
     - Archivos con ?v=N son INMUTABLES (si cambian, cambia N): salen de la cache al instante y
       solo van a la red si no estan. Esto elimina el blanco de varios segundos con red lenta.
     - index.html, version.json y sw.js: red primero, para detectar siempre la version nueva.
     - Todo lo demas (imagenes, iconos): cache primero y se refresca en segundo plano. */
  const versionado = url.searchParams.has("v");
  const critico = /(^|\/)(index\.html|version\.json|sw\.js)$/.test(url.pathname) || url.pathname.endsWith("/");

  if (critico) {
    e.respondWith(
      fetch(req, { cache: "no-store" })
        .then((res) => { const copy = res.clone(); caches.open(V).then((c) => c.put(req, copy)).catch(() => {}); return res; })
        .catch(() =>
        caches.match(req).then((r) => r ||
          (req.mode === "navigate" ? caches.match("index.html").then((h) => h || caches.match("./")) : null)
        )
      )
    );
    return;
  }

  e.respondWith(
    caches.match(req).then((guardado) => {
      if (guardado) {
        /* los no versionados se actualizan sin que el usuario espere */
        if (!versionado) fetch(req).then((res) => { if (res && res.ok) caches.open(V).then((c) => c.put(req, res)).catch(() => {}); }).catch(() => {});
        return guardado;
      }
      return fetch(req).then((res) => {
        if (res && res.ok) { const copy = res.clone(); caches.open(V).then((c) => c.put(req, copy)).catch(() => {}); }
        return res;
      }).catch(() => caches.match("index.html"));
    })
  );
});


self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  var ir = (e.notification.data && e.notification.data.ir) || "";
  var url = ir ? "./?ir=" + encodeURIComponent(ir) : "./";
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (lista) {
    for (var i = 0; i < lista.length; i++) {
      if ("focus" in lista[i]) { lista[i].postMessage({ aviso: ir }); return lista[i].focus(); }
    }
    return clients.openWindow(url);
  }));
});
