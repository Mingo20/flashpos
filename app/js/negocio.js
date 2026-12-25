/* FácilPOS · perfil del negocio
   Un solo punto de verdad para adaptar la app a cada tipo de comercio:
   que venden (productos, servicios o ambos), que unidades y categorias sugerir
   y que campos mostrar. No impone nada a otros tipos de negocio: todo es sugerencia
   editable, y los datos existentes no cambian. */
(function (g) {
  "use strict";

  /* Cada ítem es "producto" (fisico, con existencias) o "servicio" (sin inventario). */
  var UNIDADES_PRODUCTO = ["unidad", "libra", "kilogramo", "onza", "litro", "galón", "funda", "caja", "docena", "porción", "paquete"];
  var UNIDADES_SERVICIO = ["servicio", "hora", "sesión", "cita", "día", "visita", "unidad"];

  /* Perfiles. 'vende' dice que ofrece el negocio por defecto; el usuario puede cambiarlo. */
  var PERFILES = {
    "Colmado":           { vende: "productos", unidades: UNIDADES_PRODUCTO, cats: ["Víveres", "Lácteos", "Bebidas", "Limpieza", "Snacks", "Carnes", "Frutas", "Cigarrillos"] },
    "Mini Market":       { vende: "productos", unidades: UNIDADES_PRODUCTO, cats: ["Bebidas", "Snacks", "Lácteos", "Limpieza", "Cuidado personal", "Congelados"] },
    "Almacén":           { vende: "productos", unidades: UNIDADES_PRODUCTO, cats: ["Granos", "Aceites", "Enlatados", "Bebidas", "Limpieza", "Embutidos"] },
    "Ventorrillo":       { vende: "productos", unidades: UNIDADES_PRODUCTO, cats: ["Frutas", "Vegetales", "Víveres", "Bebidas", "Fritos"] },
    "Cafetería":         { vende: "ambos",     unidades: ["unidad", "porción", "taza", "vaso", "litro", "servicio"], cats: ["Cafés", "Bebidas frías", "Desayunos", "Postres", "Sándwiches", "Jugos"] },
    "Restaurante":       { vende: "ambos",     unidades: ["porción", "plato", "unidad", "botella", "litro", "servicio"], cats: ["Entradas", "Platos fuertes", "Acompañantes", "Bebidas", "Postres", "Menú del día"] },
    "Centro de belleza": { vende: "ambos",     unidades: ["servicio", "sesión", "hora", "unidad"], cats: ["Cabello", "Uñas", "Maquillaje", "Pestañas", "Depilación", "Tratamientos", "Productos"] },
    "Peluquería":        { vende: "ambos",     unidades: ["servicio", "sesión", "hora", "unidad"], cats: ["Cortes", "Peinados", "Color", "Tratamientos", "Barba", "Productos"] },
    "Barbería":          { vende: "ambos",     unidades: ["servicio", "sesión", "unidad"], cats: ["Cortes", "Barba", "Cejas", "Tratamientos", "Productos"] },
    "Taller":            { vende: "ambos",     unidades: ["servicio", "hora", "unidad", "juego", "litro"], cats: ["Mano de obra", "Repuestos", "Aceites", "Diagnóstico", "Mantenimiento", "Accesorios"] },
    "Centro de tatuajes":{ vende: "servicios", unidades: ["servicio", "sesión", "hora", "unidad"], cats: ["Tatuajes", "Piercing", "Retoques", "Diseños", "Cuidado"] },
    "Consultorio":       { vende: "servicios", unidades: ["consulta", "sesión", "servicio", "hora"], cats: ["Consultas", "Procedimientos", "Estudios", "Seguimiento"] },
    "Otros servicios":   { vende: "servicios", unidades: UNIDADES_SERVICIO, cats: ["Servicios", "Paquetes", "Extras"] },
    "Otro negocio":      { vende: "ambos",     unidades: UNIDADES_PRODUCTO.concat(["servicio", "hora", "sesión"]), cats: [] }
  };

  /* Aliases para que el selector de onboarding y los nombres antiguos sigan funcionando */
  var ALIAS = { "Peluqueria": "Peluquería", "Cafeteria": "Cafetería", "Almacen": "Almacén", "Barberia": "Barbería" };

  function db() { return (g.PPStore && g.PPStore.db) || {}; }
  function ajustes() { var d = db(); d.settings = d.settings || {}; return d.settings; }
  function guardar() { try { g.PPStore.save(); } catch (e) {} }

  function tipo() {
    var t = ajustes().tipo_negocio || ajustes().tipoNegocio || ajustes().tipo || "";
    return ALIAS[t] || t;
  }
  function perfil(t) {
    t = ALIAS[t] || t || tipo();
    return PERFILES[t] || PERFILES["Otro negocio"];
  }
  /* 'productos' | 'servicios' | 'ambos'. El usuario puede forzarlo; si no, manda el tipo de negocio. */
  function vende() {
    var v = ajustes().vende;
    if (v === "productos" || v === "servicios" || v === "ambos") return v;
    return perfil().vende;
  }
  function setVende(v) { ajustes().vende = v; guardar(); return v; }
  function setTipo(t) {
    var a = ajustes(); a.tipo_negocio = t; if (!a.vendeFijo) delete a.vende; guardar(); return t;
  }

  /* Un ítem es servicio si lo marca asi; por defecto producto (no cambia lo que ya existe) */
  function esServicio(p) { return !!p && p.tipo === "servicio"; }

  /* Unidades disponibles para un ítem: las del perfil, mas las que el usuario haya creado */
  function unidades(esServ) {
    var base = esServ ? UNIDADES_SERVICIO.slice() : perfil().unidades.filter(function (u) { return UNIDADES_SERVICIO.indexOf(u) < 0 || UNIDADES_PRODUCTO.indexOf(u) >= 0 || perfil().vende !== "productos"; });
    var propias = ajustes().unidadesPropias || [];
    var out = [];
    base.concat(propias).forEach(function (u) { if (u && out.indexOf(u) < 0) out.push(u); });
    return out;
  }
  function agregarUnidad(u) {
    u = String(u || "").trim().toLowerCase(); if (!u) return false;
    var a = ajustes(); a.unidadesPropias = a.unidadesPropias || [];
    if (a.unidadesPropias.indexOf(u) < 0) { a.unidadesPropias.push(u); guardar(); }
    return true;
  }
  function unidadPorDefecto(esServ) { return esServ ? "servicio" : (perfil().unidades[0] || "unidad"); }

  /* Categorias sugeridas: las del perfil que aun no existan en el negocio */
  function categoriasSugeridas() {
    var existentes = {};
    (db().products || []).forEach(function (p) { if (p.categoria) existentes[p.categoria] = 1; });
    var propias = ajustes().categoriasPropias || [];
    return perfil().cats.concat(propias).filter(function (c, i, a) { return a.indexOf(c) === i && !existentes[c]; });
  }
  function agregarCategoria(c) {
    c = String(c || "").trim(); if (!c) return false;
    var a = ajustes(); a.categoriasPropias = a.categoriasPropias || [];
    if (a.categoriasPropias.indexOf(c) < 0) { a.categoriasPropias.push(c); guardar(); }
    return true;
  }

  /* Que campos mostrar en el editor segun el tipo de ítem */
  function campos(esServ) {
    return esServ
      ? { stock: false, stockMin: false, costo: true, duracion: true, unidad: true }
      : { stock: true, stockMin: true, costo: true, duracion: false, unidad: true };
  }

  g.PPNegocio = {
    PERFILES: PERFILES, tipos: function () { return Object.keys(PERFILES); },
    tipo: tipo, setTipo: setTipo, perfil: perfil, vende: vende, setVende: setVende,
    esServicio: esServicio, unidades: unidades, agregarUnidad: agregarUnidad, unidadPorDefecto: unidadPorDefecto,
    categoriasSugeridas: categoriasSugeridas, agregarCategoria: agregarCategoria, campos: campos
  };
})(window);
