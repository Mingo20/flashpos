/* ProduPOS: memoria del negocio.
   Aprende, SOLO en este equipo y SOLO para este negocio, como habla el comerciante:
   cuando el confirma que "aceite" es "Aceite Manicero", la proxima vez que lo diga se entiende.
   No toca precios, ni existencias, ni el catalogo. No se comparte con otros negocios y
   funciona sin internet. */
(function (global) {
  "use strict";

  const DB = "produpos-memoria", STORE = "alias", VER = 1;
  let cache = Object.create(null);     /* frase normalizada -> { pid, nombre } */
  let cacheNeg = null;                 /* negocio al que pertenece el cache */
  let abriendo = null;

  function norm(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  }

  /* El negocio manda: dos comercios en el mismo equipo nunca comparten memoria. */
  function negocio() {
    try {
      const t = global.PPTenant && global.PPTenant.actual && global.PPTenant.actual();
      return String((t && (t.id || t.negocioId || t.nombre)) || "local");
    } catch (_) { return "local"; }
  }
  function clave(frase) { return negocio() + "|" + norm(frase); }

  function abrir() {
    if (abriendo) return abriendo;
    abriendo = new Promise((ok, mal) => {
      let req;
      try { req = global.indexedDB.open(DB, VER); } catch (e) { mal(e); return; }
      req.onupgradeneeded = () => {
        const d = req.result;
        if (!d.objectStoreNames.contains(STORE)) {
          const os = d.createObjectStore(STORE, { keyPath: "k" });
          os.createIndex("neg", "neg", { unique: false });
          os.createIndex("pid", "pid", { unique: false });
        }
      };
      req.onsuccess = () => ok(req.result);
      req.onerror = () => mal(req.error || new Error("sin base"));
      req.onblocked = () => mal(new Error("bloqueado"));
    });
    abriendo.catch(() => { abriendo = null; });
    return abriendo;
  }
  function store(modo) { return abrir().then((d) => d.transaction(STORE, modo).objectStore(STORE)); }

  /* Carga en memoria lo aprendido por este negocio (rapido, para el interprete).
     Si mientras carga cambia el negocio, lo leido se descarta: nunca se mezclan memorias. */
  function cargar() {
    const n = negocio();
    return store("readonly").then((os) => new Promise((ok, mal) => {
      const out = Object.create(null);
      let r;
      try { r = os.index("neg").openCursor(global.IDBKeyRange.only(n)); } catch (e) { ok(null); return; }
      r.onsuccess = () => {
        const c = r.result;
        if (!c) { ok(out); return; }
        const v = c.value;
        if (v && v.exp && v.pid) out[norm(v.exp)] = { pid: v.pid, nombre: v.nombre || "" };
        c.continue();
      };
      r.onerror = () => mal(r.error);
    })).then((out) => {
      if (!out || negocio() !== n) return cache;                     /* cambio el negocio: se descarta */
      const previo = cacheNeg === n ? cache : Object.create(null);
      cache = Object.assign(Object.create(null), out, previo);        /* lo confirmado ahora manda */
      cacheNeg = n;
      return cache;
    }).catch(() => cache);
  }

  /* Mapa sincrono frase -> producto, que es lo que consulta el interprete.
     Si cambio el negocio (otro comercio en el mismo equipo) se vacia al instante y se recarga:
     jamas se le devuelve a un negocio la memoria de otro. */
  function alias() {
    const n = negocio();
    if (cacheNeg !== n) {
      cache = Object.create(null);
      cacheNeg = n;
      cargar();
    }
    return cache;
  }

  /* Guarda (o refuerza) una frase confirmada por el comerciante. */
  function recordar(frase, pid, nombre) {
    const exp = String(frase || "").trim();
    const n = norm(exp), neg = negocio();
    if (!n || !pid) return Promise.resolve(false);
    if (cacheNeg !== neg) { cache = Object.create(null); cacheNeg = neg; }
    cache[n] = { pid: pid, nombre: String(nombre || "") };
    const k = neg + "|" + n;
    return store("readwrite").then((os) => new Promise((ok, mal) => {
      const g = os.get(k);
      g.onsuccess = () => {
        const prev = g.result;
        const reg = {
          k: k, neg: neg, exp: exp, pid: pid, nombre: String(nombre || ""),
          veces: ((prev && prev.veces) || 0) + 1,
          creado: (prev && prev.creado) || Date.now(),
          actualizado: Date.now()
        };
        const p = os.put(reg);
        p.onsuccess = () => ok(true);
        p.onerror = () => mal(p.error);
      };
      g.onerror = () => mal(g.error);
    })).catch(() => false);
  }

  /* El comerciante puede deshacer lo aprendido cuando quiera. */
  function olvidar(frase) {
    const k = clave(frase);
    if (cacheNeg === negocio()) delete cache[norm(frase)];
    return store("readwrite").then((os) => new Promise((ok, mal) => {
      const p = os.delete(k);
      p.onsuccess = () => ok(true);
      p.onerror = () => mal(p.error);
    })).catch(() => false);
  }

  /* Si se borra un producto, sus frases se van con el: nunca queda memoria apuntando al vacio. */
  function borrarProducto(pid) {
    if (!pid) return Promise.resolve(false);
    return store("readwrite").then((os) => new Promise((ok, mal) => {
      let r;
      try { r = os.index("pid").openCursor(global.IDBKeyRange.only(pid)); } catch (e) { ok(0); return; }
      r.onsuccess = () => {
        const c = r.result;
        if (!c) { ok(1); return; }
        os.delete(c.value.k);
        c.continue();
      };
      r.onerror = () => mal(r.error);
    })).then(() => {
      /* se vacia y se relee: asi ninguna frase borrada vuelve a aparecer */
      if (cacheNeg === negocio()) cache = Object.create(null);
      return cargar();
    }).catch(() => false);
  }

  /* Lista completa del negocio, lo mas reciente primero. */
  function lista() {
    return cargar().then(() => store("readonly")).then((os) => new Promise((ok, mal) => {
      const out = [];
      let r;
      try { r = os.index("neg").openCursor(global.IDBKeyRange.only(negocio())); } catch (e) { ok(out); return; }
      r.onsuccess = () => {
        const c = r.result;
        if (!c) { out.sort((a, b) => (b.actualizado || 0) - (a.actualizado || 0)); ok(out); return; }
        out.push(c.value);
        c.continue();
      };
      r.onerror = () => mal(r.error);
    })).catch(() => []);
  }

  function contar() { return lista().then((l) => l.length).catch(() => 0); }

  global.PPMemoria = { alias: alias, cargar: cargar, recordar: recordar, olvidar: olvidar, borrarProducto: borrarProducto, lista: lista, contar: contar, norm: norm, negocio: negocio };
})(window);
