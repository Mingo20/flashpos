/* FácilPOS · Guia interactiva de Soporte
   Cada enlace de "Guias por tema" abre una subpantalla con introduccion,
   pasos numerados, una simulacion fiel de la interfaz real y un ejemplo.
   Las simulaciones usan la misma paleta, tipografia y proporciones de la app,
   no imagenes genericas: son reproducciones de los componentes reales. */
(function (global) {
  "use strict";

  var I = (global.PPUI && global.PPUI.I) || {};
  function ic(n, fb) { return I[n] || fb || ""; }
  var CHEV = ic("chev", '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>');

  /* ---------- utilidades de la simulacion ---------- */
  function pin(n, html, extra) {
    return '<span class="gpin' + (extra ? " " + extra : "") + '" data-n="' + n + '">' + html + '</span>';
  }
  function foco(html) { return '<span class="gfoco">' + html + '</span>'; }
  function mk(inner, cls) { return '<div class="gm ' + (cls || "") + '">' + inner + '</div>'; }

  function fila(nombre, cant, precio, total, opts) {
    var o = opts || {};
    return '<div class="gm-row' + (o.sel ? " on" : "") + '">' +
      '<span class="gm-nm">' + (o.foto ? '<i class="gm-im"></i>' : '') + nombre + '</span>' +
      '<span class="gm-q">' + cant + '</span>' +
      '<span class="gm-p">' + precio + '</span>' +
      '<span class="gm-t">' + total + '</span></div>';
  }

  function talonario(pins) {
    pins = pins || {};
    var barra =
      '<div class="gm-act">' +
        (pins.nueva ? pin(pins.nueva, '<span class="gm-n">NUEVA</span>', "gp-l") : '<span class="gm-n">NUEVA</span>') +
        (pins.plus ? pin(pins.plus, '<span class="gm-plus">+</span>', "gp-c") : '<span class="gm-plus">+</span>') +
        (pins.cobrar ? pin(pins.cobrar, '<span class="gm-c">COBRAR</span>', "gp-r") : '<span class="gm-c">COBRAR</span>') +
      '</div>';
    return mk(
      '<div class="gm-card">' +
        '<div class="gm-h"><span>ÍTEM</span><span>CANT.</span><span>PRECIO</span><span>TOTAL</span></div>' +
        fila("Arroz Selecto 5 lb", "2", "280", "560", { foto: true }) +
        fila("Aceite Crisol 1 L", "1", "295", "295", { foto: true }) +
        fila("Habichuelas rojas lb", "3", "95", "285", { foto: true }) +
        '<div class="gm-f"><div class="gm-line"><span>Subtotal</span><span>RD$ 1.140</span></div>' +
        '<div class="gm-line"><span>ITBIS 18%</span><span>+ RD$ 205</span></div>' +
        '<div class="gm-tot"><span>TOTAL A COBRAR</span><b>RD$ 1.345</b></div></div>' +
        barra +
      '</div>', "gm-tick");
  }

  function gridProductos(pins) {
    pins = pins || {};
    function c(nombre, precio, sel, cantidad, p) {
      var inner = '<span class="gm-ph"></span><b class="gm-pn">' + nombre + '</b>' +
        '<span class="gm-pp">RD$ ' + precio + '</span>';
      var card = '<span class="gm-pcard' + (sel ? " on" : "") + '">' + (sel ? '<i class="gm-badge">' + cantidad + '</i>' : '') + inner + '</span>';
      return p ? pin(p, card) : card;
    }
    return mk('<div class="gm-grid">' +
      c("Arroz Selecto", "280", true, "2", pins.uno) +
      c("Aceite Crisol", "295", true, "1", pins.dos) +
      c("Habichuelas", "95", false, "", pins.tres) +
      c("Azucar Crema", "165", false, "") +
      c("Salami Induveca", "245", false, "") +
      c("Cafe Santo Domingo", "310", false, "") +
      '</div>', "gm-g");
  }

  function buscador(ph, pinFiltro) {
    var f = '<span class="gm-fbtn">' + ic("filtro", "") + '</span>';
    return '<div class="gm-srch"><span class="gm-in">' + ic("search", "") + '<i>' + (ph || "Buscar ítem") + '</i></span>' +
      (pinFiltro ? pin(pinFiltro, f) : f) + '</div>';
  }

  function hojaCatalogo(pins) {
    pins = pins || {};
    var barra =
      '<div class="gm-order">' +
        (pins.wa ? pin(pins.wa, '<span class="gm-wa">' + ic("wa", "W") + '</span>', "gp-l") : '<span class="gm-wa">' + ic("wa", "W") + '</span>') +
        '<span class="gm-ta">Pega tu Lista aquí…</span>' +
        (pins.mic ? pin(pins.mic, '<span class="gm-mic">' + ic("mic", "M") + '</span>', "gp-r") : '<span class="gm-mic">' + ic("mic", "M") + '</span>') +
      '</div>';
    return mk('<div class="gm-sheet">' +
      '<span class="gm-grip"></span>' +
      '<p class="gm-hint">Desliza hacia arriba para ver catálogo</p>' +
      '<div class="gm-cats"><span class="gm-cat on"><i></i>Todos</span><span class="gm-cat"><i></i>Granos</span><span class="gm-cat"><i></i>Bebidas</span><span class="gm-cat"><i></i>Limpieza</span></div>' +
      '<div class="gm-sgrid"><span class="gm-sph"></span><span class="gm-sph"></span><span class="gm-sph"></span><span class="gm-sph"></span></div>' +
      barra + '</div>', "gm-cat2");
  }

  function kpis(lista) {
    return '<div class="gm-kpis">' + lista.map(function (k) {
      return '<div class="gm-kpi"><small>' + k[0] + '</small><b>' + k[1] + '</b></div>';
    }).join("") + '</div>';
  }

  function clientes(pins) {
    pins = pins || {};
    function r(nombre, sub, p) {
      var card = '<div class="gm-clrow"><div><b>' + nombre + '</b><span>' + sub + '</span></div><span class="gm-wa2">' + ic("wa", "W") + '</span></div>';
      return p ? pin(p, card) : card;
    }
    return mk(
      buscador("Buscar cliente", pins.filtro) +
      kpis([["Por cobrar", "RD$ 4.250"], ["Clientes", "38"], ["Con deuda", "7"], ["Por vencer", "3"]]) +
      r("Ramon Peña", "Calle Duarte 12 · debe RD$ 1.200", pins.uno) +
      r("Juana Almonte", "Santiago Apostol · al dia", pins.dos) +
      r("Colmado La Fe", "Av. Independencia · debe RD$ 3.050", ""), "gm-cli");
  }

  function cobrar(pins) {
    pins = pins || {};
    function opt(t, s, on, p) {
      var h = '<div class="gm-opt' + (on ? " on" : "") + '"><b>' + t + '</b><span>' + s + '</span></div>';
      return p ? pin(p, h) : h;
    }
    return mk('<div class="gm-sheet2">' +
      '<div class="gm-shead"><b>Cobrar</b><span class="gm-x">×</span></div>' +
      '<div class="gm-total"><small>TOTAL</small><b>RD$ 1.345</b></div>' +
      opt("Efectivo", "Pago completo", true, pins.uno) +
      opt("A credito", "Con fecha de cobro", false, pins.dos) +
      opt("Transferencia", "Banco o popular", false, "") +
      '<div class="gm-field"><span>Cliente (opcional)</span><i>Ramon Peña</i></div>' +
      (pins.tres ? pin(pins.tres, '<span class="gm-big">Cobrar RD$ 1.345</span>', "gp-b") : '<span class="gm-big">Cobrar RD$ 1.345</span>') +
      '</div>', "gm-cob");
  }

  function voz(pins) {
    pins = pins || {};
    return mk('<div class="gm-card gm-voz">' +
      '<div class="gm-rec">' +
        (pins.uno ? pin(pins.uno, '<span class="gm-rd del">' + ic("trash", "×") + '</span>') : '<span class="gm-rd del">' + ic("trash", "×") + '</span>') +
        '<span class="gm-wave"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>' +
        '<b>0:04</b>' +
        '<span class="gm-rd">' + ic("pausa", "II") + '</span>' +
        (pins.dos ? pin(pins.dos, '<span class="gm-rd go">' + ic("sendarrow", ">") + '</span>') : '<span class="gm-rd go">' + ic("sendarrow", ">") + '</span>') +
      '</div>' +
      '<p class="gm-note">Dicta el pedido: «dos libras de arroz y un aceite»</p>' +
      '<div class="gm-proc"><span>Interpretando el pedido…</span><i></i></div>' +
      '</div>', "gm-v");
  }

  function listaIA(pins) {
    pins = pins || {};
    return mk('<div class="gm-card gm-lista">' +
      '<div class="gm-order">' +
        '<span class="gm-wa">' + ic("wa", "W") + '</span>' +
        '<span class="gm-ta">2 arroz, 1 aceite, 3 habichuelas</span>' +
        (pins.uno ? pin(pins.uno, '<span class="gm-mic go">' + ic("sendarrow", ">") + '</span>', "gp-r") : '<span class="gm-mic go">' + ic("sendarrow", ">") + '</span>') +
      '</div>' +
      '<div class="gm-detect"><b>3 ítems detectados</b>' +
        '<div class="gm-line"><span>Arroz Selecto 5 lb × 2</span><span>RD$ 560</span></div>' +
        '<div class="gm-line"><span>Aceite Crisol 1 L × 1</span><span>RD$ 295</span></div>' +
        '<div class="gm-line"><span>Habichuelas rojas × 3</span><span>RD$ 285</span></div>' +
        '<div class="gm-line miss"><span>No encontre: «salami»</span><span>—</span></div>' +
      '</div>' +
      (pins.dos ? pin(pins.dos, '<span class="gm-big">Agregar al talonario</span>', "gp-b") : '<span class="gm-big">Agregar al talonario</span>') +
      '</div>', "gm-l");
  }

  function nav(pins) {
    var items = [["Panel", "ticket"], ["Clientes", "group"], ["Suplidores", "truck2"], ["Completados", "checkdone"], ["Ítems", "items"]];
    return mk('<div class="gm-nav">' +
      '<div class="gm-side">' +
        '<div class="gm-brand"><span class="gm-logo"></span><b>FácilPOS</b></div>' +
        '<small class="gm-grp">Venta</small>' +
        (pins.uno ? pin(pins.uno, '<span class="gm-si on">' + ic("ticket", "") + 'Panel</span>', "gp-l") : '<span class="gm-si on">' + ic("ticket", "") + 'Panel</span>') +
        '<span class="gm-si">' + ic("chart", "") + 'Analitica</span>' +
        '<small class="gm-grp">Gestion</small>' +
        '<span class="gm-si">' + ic("group", "") + 'Clientes</span>' +
        '<span class="gm-si">' + ic("truck2", "") + 'Suplidores</span>' +
        '<span class="gm-si">' + ic("checkdone", "") + 'Completados</span>' +
        '<small class="gm-grp">Ítems</small>' +
        '<span class="gm-si">' + ic("items", "") + 'Ítems</span>' +
      '</div>' +
      '<div class="gm-main"><div class="gm-ph2"></div><div class="gm-ph2 sm"></div></div>' +
      '<div class="gm-dockm">' + items.map(function (it, i) {
        return '<span class="gm-di' + (i === 0 ? " on" : "") + '">' + ic(it[1], "") + '<small>' + it[0] + '</small></span>';
      }).join("") + '</div>' +
      '</div>', "gm-n");
  }

  function onboarding(pins) {
    var ops = ["1 a 5 personas", "6 o más personas"];
    return mk('<div class="gm-card gm-ob">' +
      '<div class="gm-ob-h"><small>PASO 1 DE 3</small><b>¿Cuántas personas trabajan contigo?</b></div>' +
      ops.map(function (t, i) {
        var h = '<div class="gm-ob-o' + (i === 1 ? " on" : "") + '">' + t + '<i class="gm-chk">✓</i></div>';
        return i === 1 && pins.uno ? pin(pins.uno, h) : h;
      }).join("") +
      (pins.dos ? pin(pins.dos, '<span class="gm-big">Continuar</span>', "gp-b") : '<span class="gm-big">Continuar</span>') +
      '</div>', "gm-o");
  }

  function productoForm(pins) {
    return mk('<div class="gm-card gm-form">' +
      '<div class="gm-shead"><b>Editar ítem</b><span class="gm-x">×</span></div>' +
      '<div class="gm-field"><span>Nombre</span><i>Arroz Selecto 5 lb</i></div>' +
      '<div class="gm-field"><span>Precio</span><i>280.00</i></div>' +
      '<div class="gm-field"><span>Costo</span><i>235.00</i></div>' +
      '<div class="gm-field"><span>Stock</span><i>24</i></div>' +
      '<div class="gm-foto">' + ic("box", "") + '<small>Foto del ítem</small></div>' +
      (pins.uno ? pin(pins.uno, '<span class="gm-big">Guardar ítem</span>', "gp-b") : '<span class="gm-big">Guardar ítem</span>') +
      '</div>', "gm-frm");
  }

  function analitica(pins) {
    var bars = [42, 68, 55, 88, 74, 96, 61];
    return mk(
      '<div class="gm-seg"><span>Hoy</span><span class="on">7 dias</span><span>30 dias</span><span>Todo</span></div>' +
      kpis([["Ventas", "RD$ 18.450"], ["Tickets", "47"], ["Promedio", "RD$ 392"], ["ITBIS", "RD$ 2.810"]]) +
      '<div class="gm-card gm-chart">' + bars.map(function (h) {
        return '<i style="height:' + h + '%"></i>';
      }).join("") + '</div>' +
      '<div class="gm-card gm-rank"><b>Mas vendidos</b>' +
        '<div class="gm-line"><span>1. Arroz Selecto</span><span>RD$ 4.200</span></div>' +
        '<div class="gm-line"><span>2. Aceite Crisol</span><span>RD$ 3.540</span></div>' +
        '<div class="gm-line"><span>3. Habichuelas rojas</span><span>RD$ 2.850</span></div>' +
      '</div>', "gm-an");
  }

  function config(pins) {
    function card(t, s, p) {
      var h = '<div class="gm-cfg"><b>' + t + '</b><span>' + s + '</span></div>';
      return p ? pin(p, h) : h;
    }
    return mk(
      card("Datos del negocio", "Nombre, RNC y direccion", pins.uno) +
      card("Logo del negocio", "Aparece en el ticket y la factura", pins.dos) +
      card("Ubicacion", "Para la entrega y el mapa", "") +
      card("ITBIS", "18% activado por defecto", pins.tres), "gm-cf");
  }

  function whatsapp(pins) {
    return mk('<div class="gm-card gm-wa-msg">' +
      '<div class="gm-wa-h">' + ic("wa", "W") + '<b>Colmado La Esquinita</b></div>' +
      '<div class="gm-wa-b">' +
        '<b>PEDIDO #1042</b>' +
        '<div class="gm-line"><span>2 Arroz Selecto 5 lb</span><span>560</span></div>' +
        '<div class="gm-line"><span>1 Aceite Crisol 1 L</span><span>295</span></div>' +
        '<div class="gm-line"><span>3 Habichuelas rojas</span><span>285</span></div>' +
        '<div class="gm-tot"><span>TOTAL</span><b>RD$ 1.345</b></div>' +
      '</div>' +
      (pins.uno ? pin(pins.uno, '<span class="gm-big wa">' + ic("wa", "W") + ' Enviar por WhatsApp</span>', "gp-b") : '<span class="gm-big wa">Enviar por WhatsApp</span>') +
      '</div>', "gm-w");
  }

  function impresora(pins) {
    return mk('<div class="gm-card gm-prn">' +
      '<div class="gm-prn-h">' + ic("print", "") + '<b>Impresoras</b></div>' +
      '<div class="gm-dev on"><b>PT-210</b><span>Bluetooth · conectada</span><i>✓</i></div>' +
      '<div class="gm-dev"><b>XP-58</b><span>Bluetooth · disponible</span></div>' +
      (pins.uno ? pin(pins.uno, '<span class="gm-big">Buscar impresoras</span>', "gp-b") : '<span class="gm-big">Buscar impresoras</span>') +
      '</div>', "gm-p");
  }

  function dispositivos(pins) {
    return mk('<div class="gm-devs">' +
      '<div class="gm-dev1"><span class="gm-scr"></span><small>PC</small></div>' +
      '<div class="gm-dev1 tab"><span class="gm-scr"></span><small>Tablet</small></div>' +
      '<div class="gm-dev1 mov"><span class="gm-scr"></span><small>Movil</small></div>' +
      '</div>', "gm-d");
  }

  function planes(pins) {
    return mk('<div class="gm-pl">' +
      '<div class="gm-plan"><b>Basico</b><small>1 negocio</small><span>RD$ 0</span></div>' +
      '<div class="gm-plan on"><b>Negocio</b><small>Voz + IA + respaldo</small><span>RD$ 950 / mes</span></div>' +
      '<div class="gm-plan"><b>Cadena</b><small>Varios locales</small><span>A medida</span></div>' +
      '</div>', "gm-pl2");
  }

  function cuenta(pins) {
    return mk('<div class="gm-card gm-cuenta">' +
      '<div class="gm-av">D</div>' +
      '<b>Domingo Guerra</b><span>Colmado La Esquinita</span>' +
      '<div class="gm-line"><span>Correo</span><span>domingo@negocio.do</span></div>' +
      '<div class="gm-line"><span>Respaldo en la nube</span><span>Activo</span></div>' +
      (pins.uno ? pin(pins.uno, '<span class="gm-big">Cerrar sesion</span>', "gp-b") : '<span class="gm-big">Cerrar sesion</span>') +
      '</div>', "gm-cu");
  }

  function admin(pins) {
    return mk('<div class="gm-card gm-adm">' +
      '<div class="gm-shead"><b>Comercios</b><span class="gm-x">⟳</span></div>' +
      '<div class="gm-clrow"><div><b>Colmado La Esquinita</b><span>Activo · 3 usuarios</span></div><span class="gm-pill">Ver</span></div>' +
      '<div class="gm-clrow"><div><b>Mini Market El Sol</b><span>Activo · 1 usuario</span></div><span class="gm-pill">Ver</span></div>' +
      '<div class="gm-clrow"><div><b>Almacen Duarte</b><span>Prueba · 1 usuario</span></div><span class="gm-pill">Ver</span></div>' +
      '</div>', "gm-ad");
  }

  function error(pins) {
    return mk('<div class="gm-card gm-err">' +
      '<div class="gm-alert"><b>No se pudo conectar el microfono</b><span>Revisa el permiso del navegador y vuelve a intentar.</span></div>' +
      '<div class="gm-field"><span>Permiso del navegador</span><i class="gm-bad">Bloqueado</i></div>' +
      (pins.uno ? pin(pins.uno, '<span class="gm-big">Volver a intentar</span>', "gp-b") : '<span class="gm-big">Volver a intentar</span>') +
      '</div>', "gm-e");
  }

  function credito(pins) {
    return mk('<div class="gm-card gm-cr">' +
      '<div class="gm-total"><small>A CREDITO</small><b>RD$ 1.200</b></div>' +
      '<div class="gm-field"><span>Cliente</span><i>Ramon Peña</i></div>' +
      '<div class="gm-field"><span>Fecha de cobro</span><i>15 dic 2026</i></div>' +
      '<div class="gm-aviso">' + ic("bell", "") + '<span>Aviso 2 dias antes del vencimiento</span></div>' +
      (pins.uno ? pin(pins.uno, '<span class="gm-big">Registrar credito</span>', "gp-b") : '<span class="gm-big">Registrar credito</span>') +
      '</div>', "gm-crd");
  }

  function proveedores(pins) {
    return mk(
      buscador("Buscar suplidor", pins.filtro) +
      kpis([["Por pagar", "RD$ 12.400"], ["Suplidores", "9"], ["Con deuda", "4"], ["Del mes", "RD$ 8.100"]]) +
      '<div class="gm-clrow"><div><b>Distribuidora Nacional</b><span>Debe RD$ 8.200</span></div><span class="gm-wa2">' + ic("wa", "W") + '</span></div>' +
      '<div class="gm-clrow"><div><b>Lacteos del Cibao</b><span>Al dia</span></div><span class="gm-wa2">' + ic("wa", "W") + '</span></div>', "gm-pv");
  }

  function inventario(pins) {
    return mk(
      buscador("Buscar ítem", pins.filtro) +
      '<div class="gm-cats"><span class="gm-cat on"><i></i>Todos</span><span class="gm-cat"><i></i>Granos</span><span class="gm-cat"><i></i>Bebidas</span></div>' +
      gridProductos(pins), "gm-inv");
  }

  function clienteDetalle(pins) {
    return mk('<div class="gm-card gm-det">' +
      '<div class="gm-det-h"><b>Ramon Peña</b><span>Calle Duarte 12 · 809-555-1234</span></div>' +
      kpis([["Por cobrar", "RD$ 1.200"], ["Comprado", "RD$ 9.800"]]) +
      '<div class="gm-lbl">Movimientos</div>' +
      '<div class="gm-line"><span>12 nov · efectivo</span><span>RD$ 640</span></div>' +
      '<div class="gm-line"><span>28 nov · a credito</span><span>RD$ 1.200</span></div>' +
      (pins.uno ? pin(pins.uno, '<span class="gm-big">Registrar pago</span>', "gp-b") : '<span class="gm-big">Registrar pago</span>') +
      '</div>', "gm-dt");
  }

  function backup(pins) {
    return mk('<div class="gm-card gm-bk">' +
      '<div class="gm-cfg"><b>Respaldo automatico</b><span>Ultima copia: hoy 8:40 a.m.</span></div>' +
      '<div class="gm-cfg"><b>Exportar datos</b><span>Ítems, clientes y pedidos</span></div>' +
      (pins.uno ? pin(pins.uno, '<span class="gm-big">Respaldar ahora</span>', "gp-b") : '<span class="gm-big">Respaldar ahora</span>') +
      '</div>', "gm-b");
  }

  global.PPGuiaMocks = {
    talonario: talonario, gridProductos: gridProductos, hojaCatalogo: hojaCatalogo,
    clientes: clientes, cobrar: cobrar, voz: voz, listaIA: listaIA, nav: nav,
    onboarding: onboarding, productoForm: productoForm, analitica: analitica,
    config: config, whatsapp: whatsapp, impresora: impresora, dispositivos: dispositivos,
    planes: planes, cuenta: cuenta, admin: admin, error: error, credito: credito,
    proveedores: proveedores, inventario: inventario, clienteDetalle: clienteDetalle,
    backup: backup, buscador: buscador, kpis: kpis
  };
})(window);

/* ==========================================================================
   Contenido de las subpantallas: una entrada por cada enlace de la guia.
   Guia[tema][enlace] = { i: introduccion, p: pasos, e: ejemplo, m: simulacion }
   ========================================================================== */
(function (global) {
  "use strict";
  var M = global.PPGuiaMocks;
  var I = (global.PPUI && global.PPUI.I) || {};
  var CHEV = I.chev || '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>';

  function G(i, p, e, m) { return { i: i, p: p, e: e, m: m }; }

  var GUIA = [
    /* 0 · Introduccion a FácilPOS */
    [
      G("FácilPOS es el punto de venta que convierte tu telefono, tablet o PC en la caja del negocio: inventario, pedidos, clientes, creditos y facturas en un solo lugar.",
        ["Al entrar veras el Panel de venta con el talonario y la rejilla de ítems.",
         "Toca una tarjeta de ítem para agregarla al talonario.",
         "Revisa el total y toca COBRAR para registrar la venta.",
         "Desde el menu lateral llegas a Ítems, Clientes, Suplidores, Completados y Analitica."],
        "Un colmado atiende 40 pedidos al dia: cada venta queda registrada, el inventario baja solo y el cliente puede quedar a credito con fecha de cobro.",
        function () { return M.talonario({ plus: 1, cobrar: 2 }); }),
      G("FácilPOS funciona en cualquier navegador moderno y se instala como aplicacion en el dispositivo. No necesita servidor propio ni instalacion tecnica.",
        ["Celular o tablet Android/iOS con navegador actualizado, o PC con Chrome, Edge o Safari.",
         "Conexion a internet para la venta por voz, la nube y WhatsApp (la venta normal funciona sin conexion).",
         "Impresora termica Bluetooth opcional para el ticket.",
         "Microfono del propio dispositivo para dictar pedidos."],
        "Un telefono de gama media con Chrome es suficiente para operar todo el dia; si se va el internet, la caja sigue vendiendo y sincroniza al volver.",
        function () { return M.dispositivos({}); }),
      G("FácilPOS se cobra por negocio, no por usuario, y no cobra comision por venta. El plan se cambia cuando quieras desde Cuenta.",
        ["El plan Basico permite operar la caja sin costo.",
         "El plan Negocio suma voz, lista con IA, respaldo en la nube y WhatsApp.",
         "El plan Cadena agrupa varios locales con catalogos separados.",
         "El cobro se hace por transferencia o tarjeta desde Cuenta."],
        "Un colmado con dos cajeros usa un solo plan Negocio: los dos entran con el mismo negocio y ven la misma informacion.",
        function () { return M.planes({}); })
    ],
    /* 1 · Primeros pasos */
    [
      G("La cuenta se crea en menos de un minuto y queda ligada al negocio. Con ella se guardan los datos en la nube y se pueden recuperar en otro equipo.",
        ["Escribe tu correo y una contrasena segura.",
         "Confirma el correo desde el enlace que llega a tu bandeja.",
         "Vuelve a la app e inicia sesion con esas credenciales.",
         "El negocio queda asociado a tu cuenta: al entrar en otro equipo aparece todo."],
        "Si cambias de telefono, solo inicias sesion con el mismo correo y tus ítems, clientes y pedidos siguen ahi.",
        function () { return M.cuenta({ uno: 1 }); }),
      G("El asistente de configuracion inicial pide lo esencial del negocio en tres pasos cortos. Se puede repetir despues desde Configuracion.",
        ["Paso 1: nombre del negocio, tipo y cuantas personas trabajan contigo.",
         "Paso 2: provincia y direccion para la entrega.",
         "Paso 3: moneda, ITBIS y forma de cobro por defecto.",
         "Cada paso valida antes de dejar continuar y Retroceder conserva lo escrito."],
        "Un mini market elige «6 o mas personas», provincia Santo Domingo e ITBIS activo, y queda listo para vender en el mismo paso final.",
        function () { return M.onboarding({ uno: 1, dos: 2 }); }),
      G("La navegacion cambia segun el tamano de la pantalla, pero los accesos son los mismos. En PC la barra va a la izquierda; en tablet y movil, abajo.",
        ["En PC, la barra lateral agrupa Venta, Gestion, Ítems y Sistema.",
         "En tablet y movil vertical, la barra inferior tiene los accesos principales.",
         "El icono central del talonario abre el Panel de venta.",
         "El menu de tres puntos del encabezado abre el resto de las pantallas."],
        "En el mostrador se usa el movil con la barra inferior; en la oficina, la PC con la barra lateral y el talonario fijo a la derecha.",
        function () { return M.nav({ uno: 1 }); })
    ],
    /* 2 · Flujo completo de una venta */
    [
      G("La venta manual agrega ítems al talonario sin salir del Panel, ideal cuando el cliente dicta y hay que buscar uno por uno.",
        ["Escribe el nombre en el buscador del Panel.",
         "Toca la tarjeta del ítem: se resalta y aparece la cantidad en la esquina.",
         "Ajusta la cantidad tocando el numero en la fila del talonario.",
         "Toca COBRAR cuando el total este correcto."],
        "Un cliente pide dos arroces y un aceite: tres toques y el talonario queda en RD$ 855 antes de cobrar.",
        function () { return M.gridProductos({ uno: 1, dos: 2 }); }),
      G("El catalogo es una hoja que se desliza desde abajo y muestra los ítems con su foto, filtrados por categoria mientras escribes.",
        ["Desliza hacia arriba la hoja del catalogo o toca el buscador.",
         "Elige una categoria circular o escribe para filtrar.",
         "Toca la tarjeta: entra al talonario y queda marcada con la cantidad.",
         "Desliza hacia abajo para volver al talonario."],
        "Con 108 ítems, escribir «ace» deja solo los aceites y el cajero elige sin recorrer toda la lista.",
        function () { return M.hojaCatalogo({ wa: 1, mic: 2 }); }),
      G("La venta por voz dicta el pedido en lenguaje natural: la app transcribe, busca los ítems y los agrega al talonario.",
        ["Toca el microfono del campo de lista.",
         "Dicta el pedido completo, por ejemplo «dos libras de arroz y un aceite».",
         "Al terminar, la app muestra lo que entendio y los ítems detectados.",
         "Confirma para agregarlos al talonario y cobrar."],
        "Mientras se atiende a otro cliente, el dueno dicta el pedido de WhatsApp y queda cargado sin escribir una letra.",
        function () { return M.voz({ uno: 1, dos: 2 }); }),
      G("La Lista de Pedido con IA convierte un texto libre en ítems del catalogo: sirve para pedidos largos escritos o pegados de WhatsApp.",
        ["Pega la lista en el campo de texto del catalogo.",
         "Toca el boton de enviar para procesarla.",
         "Revisa los ítems detectados y los que no se encontraron.",
         "Confirma para agregarlos al talonario."],
        "«2 arroz, 1 aceite, 3 habichuelas» se convierte en tres lineas con precio y cantidad en un solo toque.",
        function () { return M.listaIA({ uno: 1, dos: 2 }); }),
      G("El cobro en efectivo cierra la venta, descuenta el inventario y deja el pedido en el historial.",
        ["Toca COBRAR en la barra del talonario.",
         "Elige Efectivo y escribe el monto recibido si hace falta el cambio.",
         "Toca el boton verde para confirmar el cobro.",
         "El pedido aparece en Completados y se puede imprimir o enviar por WhatsApp."],
        "Cliente paga RD$ 1.500 de un total de RD$ 1.345: la app muestra el cambio de RD$ 155 antes de confirmar.",
        function () { return M.cobrar({ uno: 1, tres: 2 }); }),
      G("El cobro a credito deja la deuda a nombre del cliente con fecha de cobro y aviso antes del vencimiento.",
        ["Toca COBRAR y elige A credito.",
         "Escribe o selecciona el cliente.",
         "Asigna la fecha en que debe pagar.",
         "Confirma: la deuda entra en la cuenta del cliente y en Por cobrar."],
        "Un cliente se lleva RD$ 1.200 hasta el dia 15: el aviso llega dos dias antes y la deuda aparece en su historial.",
        function () { return M.credito({ uno: 1 }); })
    ],
    /* 3 · Gestion de clientes */
    [
      G("Cada cliente guarda nombre, WhatsApp y direccion, y acumula su historial de compras y deudas.",
        ["Abre Clientes desde el menu o la barra inferior.",
         "Toca el boton de agregar y escribe el nombre.",
         "Agrega WhatsApp y direccion para entregas y recordatorios.",
         "Guarda: el cliente queda disponible al cobrar."],
        "Al registrar a Ramon Peña con su WhatsApp, el cobro a credito ya lo encuentra por nombre y la factura le llega directo.",
        function () { return M.clientes({ filtro: 1, uno: 2 }); }),
      G("El historial muestra cada compra del cliente con fecha, monto y forma de pago, y el saldo que tiene pendiente.",
        ["Toca un cliente de la lista para abrir su detalle.",
         "Revisa las tarjetas Por cobrar y Comprado.",
         "Baja a Movimientos para ver compras y abonos en orden.",
         "Toca un movimiento para ver el pedido completo."],
        "Ramon compro RD$ 9.800 en el mes y debe RD$ 1.200: se ve en dos tarjetas al abrir su ficha.",
        function () { return M.clienteDetalle({ uno: 1 }); }),
      G("Los pagos se registran contra la deuda del cliente y quedan como abono en su historial.",
        ["Abre el cliente que va a pagar.",
         "Toca Registrar pago.",
         "Escribe el monto recibido y la forma de pago.",
         "Confirma: el saldo baja al instante."],
        "Ramon abona RD$ 700 de los RD$ 1.200: su saldo queda en RD$ 500 y el abono aparece con la fecha.",
        function () { return M.clienteDetalle({ uno: 1 }); }),
      G("Desde la ficha del cliente se abre WhatsApp con el mensaje ya escrito, sin buscar el numero a mano.",
        ["Toca el icono de WhatsApp en la fila del cliente.",
         "Se abre el chat con el mensaje de saludo del negocio.",
         "Adjunta o escribe el detalle del pedido.",
         "Envia: queda el registro en la conversacion."],
        "Para recordar una deuda, el mensaje sale con el nombre del negocio y el monto pendiente ya redactado.",
        function () { return M.whatsapp({ uno: 1 }); })
    ],
    /* 4 · Gestion de creditos */
    [
      G("Un credito es una venta que se cobra despues. Queda ligado al cliente, con monto y fecha de cobro.",
        ["Agrega los ítems al talonario.",
         "Toca COBRAR y elige A credito.",
         "Selecciona el cliente y la fecha de cobro.",
         "Confirma para registrar la deuda."],
        "Un cliente se lleva la compra de la semana y paga el viernes: la deuda queda en RD$ 1.200 con fecha 15 de diciembre.",
        function () { return M.credito({ uno: 1 }); }),
      G("La fecha de cobro define cuando vence la deuda y cuando se avisa al cliente.",
        ["Al elegir A credito aparece el campo de fecha.",
         "Toca la fecha y elige el dia de pago.",
         "Guarda: la deuda se ordena por vencimiento.",
         "En Clientes, el filtro Por vencer muestra las de los proximos 7 dias."],
        "Las deudas del viernes se agrupan en Por vencer para que el cobrador salga con la lista lista.",
        function () { return M.credito({ uno: 1 }); }),
      G("Los avisos aparecen en Notificaciones dos dias antes del vencimiento y el mismo dia, sin que nadie tenga que revisar la lista.",
        ["La deuda vencida o por vencer genera un aviso automatico.",
         "El aviso muestra cliente, monto y dias restantes.",
         "Toca el aviso para abrir la ficha del cliente.",
         "Desde ahi se registra el pago o se envia el recordatorio."],
        "El sabado vencen tres deudas: el viernes en la manana ya estan las tres en Notificaciones.",
        function () { return M.clientes({ uno: 1 }); }),
      G("Cobrar una deuda registra el abono y actualiza el saldo del cliente en el acto.",
        ["Abre Clientes y filtra Con deuda.",
         "Entra al cliente y toca Registrar pago.",
         "Escribe el monto y la forma de pago.",
         "Confirma: si la deuda se salda, el cliente pasa a Al dia."],
        "De RD$ 3.050 que debia Colmado La Fe, abona RD$ 3.050: la fila cambia a «al dia» sin recargar.",
        function () { return M.clientes({ filtro: 1, dos: 2 }); })
    ],
    /* 5 · Gestion de proveedores */
    [
      G("Los suplidores guardan a quien se le compra y cuanto se le debe, igual que los clientes pero al reves.",
        ["Abre Suplidores desde el menu o la barra inferior.",
         "Toca agregar y escribe el nombre del suplidor.",
         "Agrega contacto y WhatsApp.",
         "Guarda: queda disponible para registrar compras y pagos."],
        "Distribuidora Nacional queda registrada y desde ese momento cada compra suma a su saldo.",
        function () { return M.proveedores({ filtro: 1 }); }),
      G("Cada compra suma a la deuda con el suplidor y cada pago la baja. El saldo se ve siempre en la lista.",
        ["Entra al suplidor y toca Registrar compra.",
         "Escribe el monto y la fecha.",
         "Para pagar, toca Registrar pago con el monto entregado.",
         "El saldo de la tarjeta se actualiza al confirmar."],
        "Se compran RD$ 8.200 a Distribuidora Nacional y se pagan RD$ 4.000: el saldo queda en RD$ 4.200.",
        function () { return M.proveedores({}); }),
      G("El historial del suplidor muestra compras y pagos en orden, con fecha y monto, para cuadrar la cuenta a fin de mes.",
        ["Abre el suplidor y baja a Movimientos.",
         "Revisa compras y pagos intercalados por fecha.",
         "Toca un movimiento para ver el detalle.",
         "Usa las tarjetas Comprado, Este mes y Debe como resumen."],
        "A fin de mes el dueno abre Lacteos del Cibao y ve que compro RD$ 6.400 y pago todo: la fila dice Al dia.",
        function () { return M.proveedores({}); })
    ],
    /* 6 · Gestion del catalogo */
    [
      G("Mis ítems son los favoritos del negocio: aparecen primero y son los que mas se tocan en el mostrador.",
        ["Abre Inventario.",
         "Toca la estrella de un ítem para marcarlo como favorito.",
         "Los favoritos suben al principio de la lista.",
         "Se pueden ordenar por uso para que los mas vendidos queden arriba."],
        "Con 108 ítems, dejar 12 favoritos hace que el 80% de las ventas se resuelva en la primera pantalla.",
        function () { return M.inventario({ uno: 1 }); }),
      G("El catalogo global es la lista compartida de ítems con foto, nombre y categoria. Sirve para no escribir todo desde cero.",
        ["Abre el catalogo global desde Inventario.",
         "Busca el ítem por nombre o categoria.",
         "Tocalo para agregarlo a tu negocio.",
         "Ajusta tu precio y tu stock: el nombre y la foto son compartidos."],
        "Un colmado nuevo carga 80 ítems del catalogo global en una tarde y solo escribe precios y existencias.",
        function () { return M.gridProductos({ uno: 1 }); }),
      G("Mi Precio es el precio propio del negocio para un ítem del catalogo global: cada comercio vende a su manera.",
        ["Abre el ítem del catalogo global.",
         "Escribe tu precio en el campo Precio.",
         "Escribe tu costo para que Analitica calcule la ganancia.",
         "Guarda: solo cambia en tu negocio."],
        "Dos colmados del mismo barrio comparten la foto del arroz pero venden a RD$ 280 y RD$ 295 sin pisarse.",
        function () { return M.productoForm({ uno: 1 }); }),
      G("Crear un ítem toma cuatro campos: nombre, precio, unidad y categoria. La foto es opcional pero ayuda a vender mas rapido.",
        ["Toca el boton de agregar en Inventario.",
         "Escribe nombre, precio, costo y stock.",
         "Elige la categoria y agrega la foto si la tienes.",
         "Guarda: el ítem ya se puede vender."],
        "Un ítem nuevo de la nevera se crea en 20 segundos y aparece en el catalogo del Panel al instante.",
        function () { return M.productoForm({ uno: 1 }); })
    ],
    /* 7 · Analitica */
    [
      G("Analitica resume el negocio en tarjetas: ventas, tickets, ticket promedio, ITBIS, articulos y credito, segun el periodo elegido.",
        ["Abre Analitica desde el menu.",
         "Elige el periodo: Hoy, 7 dias, 30 dias o Todo.",
         "Lee las tarjetas de arriba para el resumen.",
         "Baja al grafico y al ranking para el detalle."],
        "Un lunes se elige 7 dias y se ve que el sabado fue el mejor dia con RD$ 6.200 en ventas.",
        function () { return M.analitica({}); }),
      G("El ranking de ítems muestra que se vende mas y cuanto dinero deja cada uno en el periodo.",
        ["Baja hasta la lista de mas vendidos.",
         "Revisa el orden por monto y por cantidad.",
         "Compara con el periodo anterior cambiando el selector.",
         "Usa el resultado para decidir que reponer primero."],
        "El arroz encabeza la lista con RD$ 4.200 en la semana: se repone antes del fin de semana.",
        function () { return M.analitica({}); }),
      G("La deuda con proveedores tambien aparece en Analitica, para saber cuanto hay que pagar sin abrir cada suplidor.",
        ["Baja a la seccion de proveedores dentro de Analitica.",
         "Revisa el total por pagar del periodo.",
         "Toca el suplidor para abrir su historial.",
         "Registra el pago desde ahi mismo."],
        "Antes de pedir mercancia, el dueno ve que debe RD$ 12.400 repartidos en cuatro suplidores.",
        function () { return M.proveedores({}); })
    ],
    /* 8 · Configuracion */
    [
      G("Los datos del negocio son el nombre, el RNC y la direccion que salen en el ticket y en la factura.",
        ["Abre Configuracion y toca Datos del negocio.",
         "Escribe el nombre comercial como debe salir impreso.",
         "Agrega RNC y telefono si facturas.",
         "Guarda: el ticket usa esos datos de inmediato."],
        "Cambiar el nombre a «Colmado La Esquinita» actualiza el encabezado del ticket en la siguiente venta.",
        function () { return M.config({ uno: 1 }); }),
      G("El logo aparece en el ticket, en la pantalla de entrada y en los mensajes del negocio.",
        ["Entra a Configuracion y toca Logo.",
         "Elige la imagen desde la galeria o la camara.",
         "Ajusta el recorte cuadrado.",
         "Guarda: se aplica al instante."],
        "Un logo cuadrado de 512 px se ve nitido en el ticket de 58 mm y en la pantalla de entrada.",
        function () { return M.config({ dos: 1 }); }),
      G("La ubicacion del negocio se usa para la entrega a domicilio y para el mapa de pedidos.",
        ["Toca Ubicacion en Configuracion.",
         "Permite el acceso a la ubicacion o escribe la direccion.",
         "Confirma el punto en el mapa.",
         "Guarda para usarla en las entregas."],
        "Al confirmar el punto, cada pedido a domicilio sale con la ruta lista desde el negocio.",
        function () { return M.config({}); }),
      G("El ITBIS se activa o se quita por venta con el interruptor del talonario, y el valor por defecto se define en Configuracion.",
        ["Abre Configuracion y toca ITBIS.",
         "Elige la tasa (18% por defecto).",
         "Guarda el valor por defecto.",
         "En el talonario, el interruptor ITBIS aplica o quita el impuesto en esa venta."],
        "Una venta a un cliente sin RNC se cobra con ITBIS; una venta exenta se hace apagando el interruptor.",
        function () { return M.config({ tres: 1 }); })
    ],
    /* 9 · Integracion con WhatsApp */
    [
      G("La factura sale por WhatsApp como mensaje ordenado, con el detalle del pedido y el total.",
        ["Registra la venta y toca Enviar por WhatsApp.",
         "Se abre el chat del cliente con el detalle escrito.",
         "Revisa el texto y envia.",
         "El mensaje queda en la conversacion como comprobante."],
        "El detalle respeta 27 caracteres por linea, asi que se ve ordenado tambien en pantallas pequenas.",
        function () { return M.whatsapp({ uno: 1 }); }),
      G("Los recordatorios de cobro se envian desde la ficha del cliente, con el monto pendiente ya redactado.",
        ["Abre el cliente con deuda.",
         "Toca el icono de WhatsApp.",
         "El mensaje sale con el nombre del negocio y el monto.",
         "Envia y registra el abono cuando pague."],
        "Un recordatorio el dia antes del vencimiento reduce las deudas olvidadas sin una llamada incomoda.",
        function () { return M.whatsapp({}); })
    ],
    /* 10 · Impresion Bluetooth */
    [
      G("FácilPOS imprime en impresoras termicas de 58 mm y 80 mm que hablan ESC/POS por Bluetooth, las mas comunes del mercado.",
        ["Confirma que la impresora es termica ESC/POS.",
         "Cargala y enciendela antes de buscar.",
         "Activa el Bluetooth del telefono o la tablet.",
         "La app la detecta y la deja lista para imprimir."],
        "Modelos como PT-210, XP-58 y similares funcionan sin instalar nada extra.",
        function () { return M.impresora({ uno: 1 }); }),
      G("La conexion se hace una sola vez: la app recuerda la impresora y reconecta sola cuando vuelve a estar cerca.",
        ["Abre Configuracion y toca Impresion.",
         "Toca Buscar impresoras.",
         "Elige la tuya de la lista.",
         "Espera la confirmacion y prueba un ticket."],
        "Al abrir la caja por la manana, la impresora se reconecta sola y la primera venta ya imprime.",
        function () { return M.impresora({ uno: 1 }); }),
      G("El ticket se imprime al confirmar la venta o despues, desde el pedido en el historial.",
        ["Confirma el cobro.",
         "Toca Imprimir en la pantalla de venta registrada.",
         "O abre el pedido en Completados y toca el boton de imprimir.",
         "El ticket sale con negocio, ítems, ITBIS y total."],
        "Si la impresora estaba apagada, el ticket se reimprime despues desde Completados sin rehacer la venta.",
        function () { return M.impresora({}); })
    ],
    /* 11 · Venta por voz */
    [
      G("La voz usa un modelo de transcripcion (Whisper) y uno de interpretacion (DeepSeek) para convertir lo que dices en ítems del catalogo.",
        ["Toca el microfono y dicta el pedido en lenguaje natural.",
         "La app transcribe el audio a texto.",
         "El texto se cruza con tus ítems y cantidades.",
         "Confirma lo detectado para agregarlo al talonario."],
        "«Dos libras y media de arroz» se interpreta como 2.5 del ítem Arroz Selecto, no como dos ítems distintos.",
        function () { return M.voz({ uno: 1, dos: 2 }); }),
      G("La voz de FácilPOS corre en tu propio telefono: el dictado del navegador o el motor local. No hay que conectar ninguna cuenta.",
        ["Abre Configuracion y toca Voz.",
         "Elige Dictado del navegador o En el telefono en Ajustes, Voz.",
         "Autoriza el acceso y vuelve a la app.",
         "El indicador debe quedar en verde."],
        "Sin el motor descargado, la app usa el dictado del navegador y la venta manual sigue funcionando.",
        function () { return M.error({ uno: 1 }); }),
      G("La cache guarda las interpretaciones que ya se usaron, para responder mas rapido y gastar menos datos.",
        ["Dicta el mismo pedido de siempre.",
         "La app busca la interpretacion guardada.",
         "Si coincide, responde sin llamar al modelo.",
         "Si cambia, la actualiza y la guarda de nuevo."],
        "El pedido diario del cliente fijo se resuelve en menos de un segundo porque ya esta en cache.",
        function () { return M.voz({}); })
    ],
    /* 12 · Lista de Pedido con IA */
    [
      G("La lista convierte un texto libre en lineas del talonario: escribes o pegas y la IA busca cada ítem en tu catalogo.",
        ["Pega la lista en el campo del catalogo.",
         "Toca enviar para procesarla.",
         "Revisa lo detectado y los faltantes.",
         "Confirma para agregar todo al talonario."],
        "Un pedido de WhatsApp de seis ítems se carga de una vez en lugar de buscar uno por uno.",
        function () { return M.listaIA({ uno: 1, dos: 2 }); }),
      G("La cache de intenciones recuerda las listas ya procesadas para no repetir el trabajo ni gastar credito de IA.",
        ["Procesa una lista nueva.",
         "La interpretacion queda guardada con su firma.",
         "Al repetir una lista parecida, se reutiliza.",
         "Solo las listas nuevas llaman al modelo."],
        "El pedido del martes del mismo cliente se resuelve al instante porque la lista ya estaba guardada.",
        function () { return M.listaIA({}); }),
      G("Cuando un ítem no se encuentra, la app lo dice con el nombre exacto para que se agregue o se corrija el texto.",
        ["Procesa la lista.",
         "Lee el aviso de ítems no encontrados.",
         "Agrega el ítem en Inventario o corrige la palabra.",
         "Vuelve a procesar la lista."],
        "Si la lista dice «salami» y el catalogo tiene «Salami Induveca», el aviso permite corregir sin perder el resto del pedido.",
        function () { return M.listaIA({ dos: 1 }); })
    ],
    /* 13 · Buenas practicas */
    [
      G("Un catalogo ordenado vende mas rapido: favoritos arriba, categorias claras y fotos en los ítems de rotacion.",
        ["Marca como favoritos los 10 a 15 ítems mas vendidos.",
         "Asigna categoria a todos los ítems.",
         "Agrega foto a los que se preguntan por nombre.",
         "Revisa el orden una vez al mes."],
        "Con favoritos y categorias, una venta de tres ítems baja de 40 segundos a 12.",
        function () { return M.inventario({ uno: 1 }); }),
      G("Registrar al cliente desde la primera compra permite cobrar a credito, enviar facturas y recordar deudas sin buscar el numero.",
        ["Pide el nombre y el WhatsApp al cobrar.",
         "Guardalo como cliente con su direccion.",
         "Registra la venta a su nombre.",
         "Usa su ficha para el historial y los pagos."],
        "Un cliente nuevo queda con dos compras y una deuda en su ficha desde la primera semana.",
        function () { return M.clientes({ uno: 1 }); }),
      G("Revisar Analitica al cerrar el dia toma un minuto y evita sorpresas: ventas, ítems que se agotan y deudas.",
        ["Abre Analitica y elige Hoy.",
         "Revisa ventas y ticket promedio.",
         "Mira el ranking para reponer lo que se agoto.",
         "Confirma las deudas por vencer en Notificaciones."],
        "Cinco minutos al cerrar evitan quedarse sin arroz el sabado, el dia de mas venta.",
        function () { return M.analitica({}); })
    ],
    /* 14 · Solucion de problemas */
    [
      G("Si el microfono no responde, casi siempre es el permiso del navegador o el audio del sistema, no la app.",
        ["Revisa que el navegador tenga permiso de microfono para el sitio.",
         "Comprueba que otro programa no este usando el microfono.",
         "Sube el volumen de entrada del sistema.",
         "Vuelve a intentar o recarga la pagina."],
        "En Android, el permiso se da desde el candado de la barra de direcciones y se aplica al recargar.",
        function () { return M.error({ uno: 1 }); }),
      G("Si no imprime, se revisa en orden: encendida, cargada, cerca y emparejada.",
        ["Verifica que la impresora tenga bateria o corriente.",
         "Acercala a menos de un metro del dispositivo.",
         "Revisa que este emparejada en el Bluetooth del sistema.",
         "Vuelve a buscar impresoras en Configuracion."],
        "El 90% de los casos se resuelve apagando y encendiendo la impresora y volviendo a buscar.",
        function () { return M.impresora({ uno: 1 }); }),
      G("Si el motor local no descarga, la venta por voz usa el dictado del navegador y la caja sigue funcionando.",
        ["Revisa la conexion a internet.",
         "Revisa Ajustes, Voz, y elige otra forma de dictar.",
         "Confirma que el indicador quede en verde.",
         "Prueba dictando una frase corta."],
        "Mientras se resuelve, el pedido se escribe en la lista y la venta no se detiene.",
        function () { return M.error({}); })
    ],
    /* 15 · Administracion */
    [
      G("La administracion lista los comercios registrados con su estado y sus usuarios, para dar soporte sin pedir datos por telefono.",
        ["Abre Administracion desde el menu.",
         "Usa la lista de comercios para ubicar el negocio.",
         "Toca Ver para revisar su estado y sus usuarios.",
         "Refresca con el boton del encabezado si hubo cambios."],
        "Un comercio reporta que no ve sus ítems: se abre su ficha y se confirma que entro con otro correo.",
        function () { return M.admin({}); }),
      G("El panel del dueno concentra el estado del servicio, los comercios activos y los avisos de soporte.",
        ["Entra a Administracion.",
         "Revisa el estado del servicio en la parte superior.",
         "Consulta los comercios activos del dia.",
         "Atiende los avisos pendientes desde la lista."],
        "Con el panel abierto se detecta que un comercio lleva dos dias sin respaldar y se le avisa.",
        function () { return M.admin({}); })
    ]
  ];

  /* ---------- estado y pintado de la subpantalla ---------- */
  var abierta = null;   /* { t: tema, i: enlace } */

  function activa() { return !!abierta; }
  function abrir(t, i) { abierta = { t: +t, i: +i }; }
  function cerrar() { abierta = null; }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function render(view, DOC) {
    if (!abierta || !view) return false;
    var tema = DOC[abierta.t];
    var guia = GUIA[abierta.t] && GUIA[abierta.t][abierta.i];
    if (!tema || !guia) { abierta = null; return false; }
    var titulo = tema[2][abierta.i];
    var otros = tema[2].map(function (x, j) {
      return '<button class="guia-otro" data-tema="' + abierta.t + '" data-item="' + j + '">' + esc(x) + CHEV + '</button>';
    }).join("");
    view.innerHTML =
      '<div class="guia-v">' +
        '<div class="guia-top">' +
          '<button class="guia-back" id="guiaBack" aria-label="Volver a la guía">' +
            '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>' +
          '</button>' +
          '<div class="guia-tt"><small>' + esc(tema[1]) + '</small><b>' + esc(titulo) + '</b></div>' +
        '</div>' +
        '<div class="guia-intro"><span class="guia-ib">' + (I[tema[0]] || I.help || "") + '</span><p>' + esc(guia.i) + '</p></div>' +
        '<div class="guia-mock-wrap"><span class="guia-tag">Así se ve en FácilPOS</span>' + guia.m() + '</div>' +
        '<h3 class="guia-h3">Paso a paso</h3>' +
        '<ol class="guia-pasos">' + guia.p.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join("") + '</ol>' +
        '<div class="guia-ej"><b>Ejemplo práctico</b><p>' + esc(guia.e) + '</p></div>' +
        '<button class="guia-volver" id="guiaVolver">Volver a la guía por temas</button>' +
        '<h3 class="guia-h3">Otros temas de ' + esc(tema[1]) + '</h3>' +
        '<div class="guia-otros">' + otros + '</div>' +
      '</div>';

    var salir = function () {
      cerrar();
      if (global.PPSoporteRefrescar) global.PPSoporteRefrescar();
      var v = document.getElementById("view");
      if (v) v.scrollTop = 0;
    };
    var b1 = document.getElementById("guiaBack"), b2 = document.getElementById("guiaVolver");
    if (b1) b1.onclick = salir;
    if (b2) b2.onclick = salir;
    Array.prototype.forEach.call(view.querySelectorAll(".guia-otro"), function (b) {
      b.onclick = function () {
        abrir(b.dataset.tema, b.dataset.item);
        if (global.PPSoporteRefrescar) global.PPSoporteRefrescar();
        var v = document.getElementById("view");
        if (v) v.scrollTop = 0;
      };
    });
    return true;
  }

  global.PPGuia = {
    activa: activa, abrir: abrir, cerrar: cerrar, render: render,
    total: GUIA.length, temas: GUIA
  };
})(window);
