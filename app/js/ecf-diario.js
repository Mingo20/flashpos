/* FácilPOS · Modo de emision e-CF
   Dos formas de facturar, elegidas en Fiscal:
   - "venta": cada cobro emite su comprobante (comportamiento de siempre).
   - "diaria": los cobros del dia se guardan y a las 10:00 p.m. se emite UNA
     factura unica que los agrupa. Si la caja estaba apagada a esa hora, la
     factura pendiente sale la proxima vez que se abra la app.
   Este modulo no cambia la emision: usa PPFiscal.emitir, el mismo camino. */
(function (g) {
  "use strict";
  var HORA = 22;               /* 10:00 p.m. hora local */
  var timer = null;

  function db() { return (g.PPStore && g.PPStore.db) || {}; }
  function guardar() { try { g.PPStore.save(); } catch (e) {} }
  function cfg() { try { return (g.PPFiscal && g.PPFiscal.cfg()) || db().fiscal || {}; } catch (e) { return {}; } }

  function modo() { return cfg().modoEmision === "diaria" ? "diaria" : "venta"; }
  function setModo(m) {
    var c = cfg();
    c.modoEmision = (m === "diaria") ? "diaria" : "venta";
    guardar();
    return c.modoEmision;
  }

  function esHoy(iso) {
    var d = new Date(iso), h = new Date();
    return d.getFullYear() === h.getFullYear() && d.getMonth() === h.getMonth() && d.getDate() === h.getDate();
  }

  /* ventas del dia que aun no tienen comprobante */
  function pendientesDeHoy() {
    return (db().sales || []).filter(function (s) { return s && s.ecf_diario && !s.ecf_consolidado; });
  }

  /* arma una sola venta con la suma de las pendientes */
  function consolidarLista(lista) {
    var porProducto = {}, subtotal = 0, itbis = 0, total = 0;
    lista.forEach(function (s) {
      subtotal += Number(s.subtotal) || 0;
      itbis += Number(s.itbis) || 0;
      total += Number(s.total) || 0;
      (s.lineas || []).forEach(function (l) {
        var k = l.pid || l.nombre;
        if (!porProducto[k]) porProducto[k] = { pid: l.pid, nombre: l.nombre, cant: 0, precio: l.precio, unidad: l.unidad };
        porProducto[k].cant += Number(l.cant) || 0;
      });
    });
    var r2 = function (n) { return Math.round(n * 100) / 100; };
    return {
      vid: "V-DIA-" + Date.now(),
      fecha: new Date().toISOString(),
      lineas: Object.keys(porProducto).map(function (k) {
        var l = porProducto[k];
        return { pid: l.pid, nombre: l.nombre, cant: r2(l.cant), precio: l.precio, unidad: l.unidad };
      }),
      subtotal: r2(subtotal), itbis: r2(itbis), total: r2(total),
      aplica_itbis: true, metodo: "efectivo", cajero: "Cierre del dia",
      recibido: r2(total), cambio: 0, fecha_pago: "", cliente_id: "", cliente: "",
      consolidada: true, tickets: lista.length
    };
  }

  /* emite la factura unica del dia. Devuelve {ok, error} */
  function consolidar(forzar) {
    var lista = pendientesDeHoy();
    if (!lista.length) return Promise.resolve({ ok: false, error: "no hay ventas pendientes" });
    if (!forzar) {
      var h = new Date();
      if (h.getHours() < HORA) return Promise.resolve({ ok: false, error: "aun no es la hora del cierre" });
    }
    if (!g.PPFiscal || !g.PPFiscal.emitir) return Promise.resolve({ ok: false, error: "fiscal no disponible" });
    var sale = consolidarLista(lista);
    var marca = sale.vid;
    return Promise.resolve(g.PPFiscal.emitir(sale, { forzar: true })).then(function (r) {
      if (r && r.ok) {
        lista.forEach(function (s) { s.ecf_consolidado = marca; });
        guardar();
        try { if (g.toast) g.toast("Factura unica del dia emitida: " + lista.length + " ventas"); } catch (e) {}
      } else {
        try { if (g.toast) g.toast((r && r.error) || "No se pudo emitir la factura del dia"); } catch (e) {}
      }
      return r || { ok: false };
    }).catch(function (e) { return { ok: false, error: String(e && e.message || e) }; });
  }

  /* a las 22:00 emite y se reprograma para el dia siguiente */
  function programar() {
    if (timer) clearTimeout(timer);
    if (modo() !== "diaria") return;
    var ahora = new Date();
    var meta = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate(), HORA, 0, 5, 0);
    if (meta.getTime() <= ahora.getTime()) meta.setDate(meta.getDate() + 1);
    timer = setTimeout(function () {
      consolidar(false).finally(function () { programar(); });
    }, Math.min(meta.getTime() - ahora.getTime(), 2147483000));
  }

  /* al abrir: si ya paso la hora y quedaron ventas sin factura, se emite */
  function recuperar() {
    if (modo() !== "diaria") return;
    var h = new Date();
    if (h.getHours() >= HORA && pendientesDeHoy().length) consolidar(false);
  }

  function arrancar() {
    try { recuperar(); } catch (e) {}
    try { programar(); } catch (e) {}
    g.addEventListener("online", function () { setTimeout(function () { try { recuperar(); } catch (e) {} }, 3000); });
  }

  g.PPEcfDiario = {
    modo: modo, setModo: setModo, consolidar: consolidar, programar: programar,
    pendientes: pendientesDeHoy, arrancar: arrancar, HORA: HORA
  };
})(window);
