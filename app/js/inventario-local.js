/* FácilPOS · Inventario local en IndexedDB.
   Cada negocio, en cada dispositivo, guarda una copia del catálogo global en
   IndexedDB para poder consultar y vender sin conexión. La siembra es
   idempotente: se identifica cada producto por su gid, así que repetirla no
   duplica nada. Al volver la conexión se pone al día sola. */
(function (global) {
  "use strict";

  var DB_NAME = "pedipos_inventario";
  var DB_VER = 1;
  var STORE = "productos";
  var META = "meta";

  function abrir() {
    return new Promise(function (res, rej) {
      if (!global.indexedDB) { rej(new Error("sin IndexedDB")); return; }
      var r = global.indexedDB.open(DB_NAME, DB_VER);
      r.onupgradeneeded = function () {
        var db = r.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "gid" });
        if (!db.objectStoreNames.contains(META)) db.createObjectStore(META, { keyPath: "k" });
      };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
  }

  function tx(db, store, modo) {
    return db.transaction(store, modo).objectStore(store);
  }

  function dispositivo() {
    try { return (global.PPDispositivo && global.PPDispositivo.id) || "dev"; } catch (e) { return "dev"; }
  }

  function cuenta() {
    try {
      var s = global.PPStore && global.PPStore.db && global.PPStore.db.session;
      return (s && (s.cuenta_id || s.email || s.nombre)) || "sin-cuenta";
    } catch (e) { return "sin-cuenta"; }
  }

  /* Catálogo global tal como lo trae la app */
  function catalogo() {
    var C = global.PPCatalogoDR;
    return (C && Array.isArray(C.PRODUCTOS)) ? C.PRODUCTOS : [];
  }

  function gidDe(nombre) {
    var C = global.PPCatalogoDR;
    if (C && C.gidDe) { try { return C.gidDe(nombre); } catch (e) {} }
    return String(nombre || "").toLowerCase().replace(/\s+/g, "-");
  }

  /* Guarda el catálogo completo. No duplica: put por gid. */
  function sembrar() {
    var lista = catalogo();
    if (!lista.length) return Promise.resolve({ ok: false, motivo: "catálogo vacío", nuevos: 0, total: 0 });
    return abrir().then(function (db) {
      return new Promise(function (res) {
        var t = db.transaction([STORE, META], "readwrite");
        var os = t.objectStore(STORE);
        var meta = t.objectStore(META);
        var nuevos = 0;

        lista.forEach(function (p) {
          var gid = p.gid || gidDe(p.nombre);
          var req = os.get(gid);
          req.onsuccess = function () {
            if (!req.result) nuevos++;
            os.put({
              gid: gid,
              nombre: p.nombre,
              categoria: p.categoria || "",
              unidad: p.unidad || "unidad",
              precio: p.precio || 0,
              stock: p.stock || 0,
              img: p.img || "",
              dispositivo: dispositivo(),
              cuenta: cuenta(),
              actualizado: Date.now()
            });
          };
        });

        meta.put({ k: "ultima", valor: Date.now(), dispositivo: dispositivo(), cuenta: cuenta(), total: lista.length });

        t.oncomplete = function () {
          db.close();
          res({ ok: true, nuevos: nuevos, total: lista.length, dispositivo: dispositivo(), cuenta: cuenta() });
        };
        t.onerror = function () { db.close(); res({ ok: false, motivo: "error de escritura", nuevos: nuevos, total: lista.length }); };
      });
    }).catch(function (e) {
      return { ok: false, motivo: (e && e.message) || "no disponible", nuevos: 0, total: 0 };
    });
  }

  /* Lee lo guardado localmente (útil sin conexión) */
  function leerTodo() {
    return abrir().then(function (db) {
      return new Promise(function (res) {
        var req = tx(db, STORE, "readonly").getAll();
        req.onsuccess = function () { db.close(); res(req.result || []); };
        req.onerror = function () { db.close(); res([]); };
      });
    }).catch(function () { return []; });
  }

  function estado() {
    return abrir().then(function (db) {
      return new Promise(function (res) {
        var req = tx(db, META, "readonly").get("ultima");
        req.onsuccess = function () { db.close(); res(req.result || null); };
        req.onerror = function () { db.close(); res(null); };
      });
    }).catch(function () { return null; });
  }

  /* Al volver la conexión se pone al día */
  global.addEventListener("online", function () {
    setTimeout(function () { sembrar(); }, 800);
  });

  global.PPInvLocal = {
    sembrar: sembrar,
    leerTodo: leerTodo,
    estado: estado,
    catalogo: catalogo
  };

  /* Primera siembra: al arrancar y cuando haya sesión de negocio */
  function arrancar() {
    var d = global.PPStore && global.PPStore.db;
    if (!d) return;
    sembrar();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(arrancar, 1500); });
  } else {
    setTimeout(arrancar, 1500);
  }
  [4000, 9000].forEach(function (ms) { setTimeout(arrancar, ms); });
})(window);
