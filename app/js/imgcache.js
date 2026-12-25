/* FácilPOS · imagenes con cache propio en IndexedDB
   Objetivo: que el catalogo abra rapido, no repita descargas y siga mostrando
   fotos sin internet. Si algo falla, la imagen original se queda como estaba:
   este modulo nunca rompe la pantalla. */
(function (g) {
  "use strict";
  var DB = "produpos-img", STORE = "img", VER = 1, LIMITE = 400;
  var db = null, mem = new Map(), enCurso = new Map(), visto = new WeakSet();
  var io = null;

  function abrir() {
    return new Promise(function (res, rej) {
      if (db) return res(db);
      if (!g.indexedDB) return rej(new Error("sin indexeddb"));
      var r = g.indexedDB.open(DB, VER);
      r.onupgradeneeded = function () {
        var d = r.result;
        if (!d.objectStoreNames.contains(STORE)) d.createObjectStore(STORE, { keyPath: "url" });
      };
      r.onsuccess = function () { db = r.result; res(db); };
      r.onerror = function () { rej(r.error); };
    });
  }
  function leer(url) {
    return abrir().then(function (d) {
      return new Promise(function (res) {
        var r = d.transaction(STORE, "readonly").objectStore(STORE).get(url);
        r.onsuccess = function () { res(r.result || null); };
        r.onerror = function () { res(null); };
      });
    });
  }
  /* foto que no existe: la tarjeta muestra su marcador, no un hueco */
  function marcarFalta(img) { try { img.classList.add("sin-foto"); } catch (e) {} }
  function guardar(url, blob) {
    return abrir().then(function (d) {
      return new Promise(function (res) {
        var tx = d.transaction(STORE, "readwrite");
        tx.objectStore(STORE).put({ url: url, blob: blob, ts: Date.now() });
        tx.oncomplete = function () { res(true); };
        tx.onerror = function () { res(false); };
      });
    });
  }
  function contar() {
    return abrir().then(function (d) {
      return new Promise(function (res) {
        var r = d.transaction(STORE, "readonly").objectStore(STORE).count();
        r.onsuccess = function () { res(r.result || 0); };
        r.onerror = function () { res(0); };
      });
    });
  }
  function limpiarViejas() {
    return abrir().then(function (d) {
      return new Promise(function (res) {
        var os = d.transaction(STORE, "readwrite").objectStore(STORE);
        var c = os.count();
        c.onsuccess = function () {
          if ((c.result || 0) <= LIMITE) return res(0);
          var sobra = c.result - LIMITE, borrados = 0;
          var cur = os.openCursor();
          cur.onsuccess = function () {
            var k = cur.result;
            if (!k || borrados >= sobra) return res(borrados);
            os.delete(k.value.url); borrados++; k.continue();
          };
        };
      });
    });
  }

  function esLocal(src) {
    return !!src && !/^(data:|blob:|https?:)/i.test(src) || /^https?:\/\//i.test(src) && src.indexOf(g.location.origin) === 0;
  }

  function aplicar(img) {
    if (!img || visto.has(img)) return;
    var src = img.getAttribute("src") || "";
    if (!src || !esLocal(src)) return;
    if (!img.getAttribute("loading")) img.setAttribute("loading", "lazy");
    if (!img.getAttribute("decoding")) img.setAttribute("decoding", "async");
    if (mem.has(src)) { img.src = mem.get(src); visto.add(img); return; }
    visto.add(img);
    var tarea = function () {
      if (enCurso.has(src)) return enCurso.get(src);
      var p = (g.navigator.onLine ? bajar(src) : desdeCache(src)).catch(function () { return null; })
        .then(function (u) {
          if (u) { mem.set(src, u); img.src = u; img.classList.remove("sin-foto"); }
          else if (img.naturalWidth === 0) marcarFalta(img);   /* sin foto: marcador, no hueco */
          return u;
        })
        .finally(function () { enCurso.delete(src); });
      enCurso.set(src, p); return p;
    };
    /* si ya esta cargada (o no hay observer), se guarda de una vez para el futuro */
    if (!("IntersectionObserver" in g) || (img.complete && img.naturalWidth > 0)) { tarea(); return; }
    if ("IntersectionObserver" in g) {
      if (!io) io = new IntersectionObserver(function (ent) {
        ent.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); tarea(); } });
      }, { rootMargin: "300px" });
      io.observe(img);
    } else tarea();
  }

  function bajar(url) {
    return fetch(url, { cache: "force-cache" }).then(function (r) {
      if (!r.ok) throw new Error("no");
      var tipo = r.headers.get("content-type") || "";
      /* si el servidor devuelve la pagina en vez de la foto, no se guarda basura */
      if (tipo && tipo.indexOf("image/") !== 0) throw new Error("no-es-imagen");
      return r.blob();
    }).then(function (b) { return guardar(url, b).then(function () { return URL.createObjectURL(b); }); })
      .catch(function () { return desdeCache(url); });
  }
  function desdeCache(url) {
    return leer(url).then(function (f) { return f && f.blob ? URL.createObjectURL(f.blob) : null; });
  }

  function recorrer(raiz) {
    try {
      var lista = (raiz || document).querySelectorAll("img:not([data-imgok])");
      Array.prototype.forEach.call(lista, function (im) {
        im.setAttribute("data-imgok", "1");
        aplicar(im);
      });
    } catch (e) {}
  }

  function auto() {
    recorrer(document);
    try {
      new MutationObserver(function (ms) {
        ms.forEach(function (m) {
          Array.prototype.forEach.call(m.addedNodes || [], function (n) {
            if (n.nodeType === 1) { if (n.tagName === "IMG") { n.setAttribute("data-imgok", "1"); aplicar(n); } else recorrer(n); }
          });
        });
      }).observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
    g.addEventListener("online", function () { setTimeout(function () { recorrer(document); limpiarViejas(); }, 800); });
    setTimeout(function () { try { limpiarViejas(); } catch (e) {} }, 6000);
  }

  g.PPImg = { auto: auto, contar: contar, aplicar: aplicar, recorrer: recorrer };
})(window);
