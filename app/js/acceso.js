/* FácilPOS · acceso.
   Pantalla de entrada real: las credenciales se verifican en /api/auth (servidor),
   nunca aquí. Sin sesión válida no se entra al entorno de trabajo. */
(function () {
  "use strict";

  var CLAVE_TOKEN = "facilpos.sesion";
  var CLAVE_CUENTA = "facilpos.cuenta";
  var API = "/api/auth";

  var estado = { modo: "entrar", ocupado: false };

  function leer(k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }
  function guardar(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function borrar(k) { try { localStorage.removeItem(k); } catch (e) {} }

  function pedir(datos) {
    return fetch(API, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(datos)
    }).then(function (r) {
      return r.json().catch(function () { return { ok: false, error: "Respuesta inválida del servidor." }; });
    }).catch(function () {
      return { ok: false, error: "No hay conexión. Revisa tu internet e inténtalo otra vez." };
    });
  }

  var CSS = ''
    + '.ac-fondo{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;'
    + 'padding:20px;background:radial-gradient(120% 120% at 20% 0%,#0B3322 0%,#04170E 60%,#020d08 100%);'
    + 'font-family:inherit;overflow:auto}'
    + '.ac-caja{width:100%;max-width:400px;background:#fff;border-radius:26px;padding:26px 22px 22px;'
    + 'box-shadow:0 30px 80px rgba(0,0,0,.45)}'
    + '.ac-logo{display:block;width:64px;height:64px;border-radius:50%;margin:0 auto 12px}'
    + '.ac-t{font-size:22px;font-weight:800;text-align:center;color:#0d1b14;letter-spacing:-.02em;margin:0 0 4px}'
    + '.ac-s{text-align:center;color:#6b7d74;font-size:13.5px;line-height:1.5;margin:0 0 18px}'
    + '.ac-campo{margin-bottom:12px}'
    + '.ac-campo label{display:block;font-size:12.5px;font-weight:700;color:#41544a;margin-bottom:6px}'
    + '.ac-campo input{width:100%;box-sizing:border-box;height:48px;border-radius:14px;border:1.5px solid #e2e9e5;'
    + 'background:#f7faf8;padding:0 14px;font-size:16px;color:#0d1b14;outline:none}'
    + '.ac-campo input:focus{border-color:#1F9D5C;background:#fff}'
    + '.ac-btn{width:100%;height:50px;border:0;border-radius:16px;font-size:15.5px;font-weight:800;cursor:pointer;'
    + 'background:linear-gradient(135deg,#0B8F5F,#1F9D5C);color:#fff;margin-top:4px}'
    + '.ac-btn[disabled]{opacity:.6;cursor:default}'
    + '.ac-links{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:16px}'
    + '.ac-links button{border:0;background:none;color:#0B8F5F;font-size:13px;font-weight:700;cursor:pointer;padding:6px 8px}'
    + '.ac-err{background:#fdecec;color:#a12b2b;border-radius:12px;padding:10px 12px;font-size:13px;margin-bottom:12px;display:none}'
    + '.ac-codigo{font-size:24px;font-weight:800;letter-spacing:.12em;text-align:center;color:#0d1b14;'
    + 'background:#f1f5f3;border-radius:14px;padding:14px;margin:10px 0}'
    + '.ac-pie{text-align:center;font-size:11.5px;color:#8a9a92;margin-top:14px;line-height:1.5}';

  function montarEstilos() {
    if (document.getElementById("ac-estilos")) return;
    var s = document.createElement("style");
    s.id = "ac-estilos";
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function campo(id, etiqueta, tipo, extra) {
    return '<div class="ac-campo"><label for="' + id + '">' + etiqueta + '</label>'
      + '<input id="' + id + '" type="' + tipo + '" ' + (extra || "") + '></div>';
  }

  function vista() {
    var v = "";
    if (estado.modo === "entrar") {
      v += '<h1 class="ac-t">Entra a tu negocio</h1>'
        + '<p class="ac-s">Con tu número de WhatsApp y tu clave.</p>'
        + campo("acWa", "Número de WhatsApp", "tel", 'inputmode="tel" autocomplete="tel" placeholder="809-000-0000"')
        + campo("acClave", "Clave", "password", 'autocomplete="current-password" placeholder="Tu clave"');
    } else if (estado.modo === "crear") {
      v += '<h1 class="ac-t">Crea tu cuenta</h1>'
        + '<p class="ac-s">Tu WhatsApp será tu usuario. Después configuras tu negocio.</p>'
        + campo("acNombre", "Tu nombre", "text", 'autocomplete="name" placeholder="Nombre y apellido"')
        + campo("acWa", "Número de WhatsApp", "tel", 'inputmode="tel" autocomplete="tel" placeholder="809-000-0000"')
        + campo("acClave", "Clave (mínimo 6)", "password", 'autocomplete="new-password" placeholder="Al menos 6 caracteres"');
    } else if (estado.modo === "recuperar") {
      v += '<h1 class="ac-t">Recupera tu acceso</h1>'
        + '<p class="ac-s">Usa el código que te dimos al crear la cuenta y elige una clave nueva.</p>'
        + campo("acWa", "Número de WhatsApp", "tel", 'inputmode="tel" placeholder="809-000-0000"')
        + campo("acCodigo", "Código de recuperación", "text", 'placeholder="XXXX-XXXX" autocapitalize="characters"')
        + campo("acClave", "Clave nueva", "password", 'autocomplete="new-password" placeholder="Al menos 6 caracteres"');
    } else {
      v += '<h1 class="ac-t">Entrar como cajero</h1>'
        + '<p class="ac-s">Necesitas el código de invitación del dueño del negocio.</p>'
        + campo("acNombre", "Tu nombre", "text", 'placeholder="Tu nombre"')
        + campo("acWa", "Tu WhatsApp", "tel", 'inputmode="tel" placeholder="809-000-0000"')
        + campo("acClave", "Clave (mínimo 6)", "password", 'autocomplete="new-password" placeholder="Al menos 6 caracteres"')
        + campo("acInv", "Código de invitación", "text", 'placeholder="XXXX-XXXX" autocapitalize="characters"');
    }

    var etiqueta = estado.modo === "entrar" ? "Entrar" : estado.modo === "crear" ? "Crear cuenta"
      : estado.modo === "recuperar" ? "Cambiar mi clave" : "Entrar";

    v += '<div class="ac-err" id="acErr"></div>'
      + '<button class="ac-btn" id="acGo">' + etiqueta + '</button>'
      + '<div class="ac-links">'
      + (estado.modo !== "entrar" ? '<button data-modo="entrar">Ya tengo cuenta</button>' : '')
      + (estado.modo !== "crear" ? '<button data-modo="crear">Crear cuenta</button>' : '')
      + (estado.modo !== "recuperar" ? '<button data-modo="recuperar">Olvidé mi clave</button>' : '')
      + (estado.modo !== "cajero" ? '<button data-modo="cajero">Soy cajero</button>' : '')
      + '</div>'
      + '<p class="ac-pie">FácilPOS · tus datos son de tu negocio</p>';

    return '<div class="ac-caja"><img class="ac-logo" src="img/logo-192.png" alt="FácilPOS">' + v + '</div>';
  }

  function error(t) {
    var e = document.getElementById("acErr");
    if (!e) return;
    e.textContent = t;
    e.style.display = t ? "block" : "none";
  }

  function ocupado(si) {
    estado.ocupado = si;
    var b = document.getElementById("acGo");
    if (b) {
      if (si) { b.dataset.etq = b.textContent; b.disabled = true; b.textContent = "Un momento…"; }
      else { b.disabled = false; if (b.dataset.etq) b.textContent = b.dataset.etq; }
    }
  }

  function entrarAlApp(cuenta) {
    guardar(CLAVE_CUENTA, JSON.stringify(cuenta || {}));
    try {
      if (window.PP && PP.tenant && typeof PP.tenant.activar === "function") PP.tenant.activar(cuenta.empresa_id);
    } catch (e) {}
    var f = document.getElementById("acFondo");
    if (f) f.remove();
    document.documentElement.classList.remove("ac-bloqueado");
  }

  function guardarSesion(r) {
    guardar(CLAVE_TOKEN, r.token);
    guardar(CLAVE_CUENTA, JSON.stringify(r.cuenta));
  }

  function mostrarCodigo(codigo) {
    var caja = document.querySelector(".ac-caja");
    if (!caja) return;
    caja.innerHTML = '<img class="ac-logo" src="img/logo-192.png" alt="FácilPOS">'
      + '<h1 class="ac-t">Guarda este código</h1>'
      + '<p class="ac-s">Es tu código de recuperación. Es la única forma de volver a entrar si olvidas tu clave. No lo compartas.</p>'
      + '<div class="ac-codigo">' + codigo + '</div>'
      + '<button class="ac-btn" id="acSigo">Ya lo guardé, continuar</button>';
    document.getElementById("acSigo").onclick = function () {
      entrarAlApp(JSON.parse(leer(CLAVE_CUENTA) || "{}"));
    };
  }

  function enviar() {
    if (estado.ocupado) return;
    var val = function (id) { var e = document.getElementById(id); return e ? e.value.trim() : ""; };
    var datos = { accion: estado.modo === "crear" ? "registro" : estado.modo };
    if (estado.modo !== "crear") datos.whatsapp = val("acWa");
    if (estado.modo === "crear") { datos.whatsapp = val("acWa"); datos.nombre = val("acNombre"); }
    if (estado.modo === "cajero") datos.nombre = val("acNombre");
    datos.clave = val("acClave");
    if (estado.modo === "recuperar") datos.codigo = val("acCodigo");
    if (estado.modo === "cajero") datos.invitacion = val("acInv");

    if (!datos.whatsapp) { error("Escribe tu número de WhatsApp."); return; }
    if (estado.modo === "crear" && !datos.nombre) { error("Escribe tu nombre."); return; }
    if (!datos.clave || datos.clave.length < 6) { error("La clave debe tener al menos 6 caracteres."); return; }
    if (estado.modo === "recuperar" && !datos.codigo) { error("Escribe tu código de recuperación."); return; }
    if (estado.modo === "cajero" && !datos.invitacion) { error("Escribe el código de invitación."); return; }

    error("");
    ocupado(true);
    pedir(datos).then(function (r) {
      ocupado(false);
      if (!r.ok) { error(r.error || "No se pudo completar."); return; }
      guardarSesion(r);
      if (r.codigoRecuperacion) { mostrarCodigo(r.codigoRecuperacion); return; }
      entrarAlApp(r.cuenta);
    });
  }

  function pintar() {
    var fondo = document.getElementById("acFondo");
    if (!fondo) {
      fondo = document.createElement("div");
      fondo.id = "acFondo";
      fondo.className = "ac-fondo";
      document.body.appendChild(fondo);
    }
    fondo.innerHTML = vista();
    document.documentElement.classList.add("ac-bloqueado");
    var b = document.getElementById("acGo");
    if (b) b.onclick = enviar;
    Array.prototype.forEach.call(fondo.querySelectorAll("[data-modo]"), function (x) {
      x.onclick = function () { estado.modo = x.getAttribute("data-modo"); pintar(); };
    });
  }

  function abrir() { montarEstilos(); pintar(); }

  function iniciar() {
    montarEstilos();
    var token = leer(CLAVE_TOKEN);
    if (!token) { abrir(); return; }
    pedir({ accion: "sesion", token: token }).then(function (r) {
      if (r && r.ok && r.cuenta) {
        guardar(CLAVE_CUENTA, JSON.stringify(r.cuenta));
        try { if (window.PP && PP.tenant && typeof PP.tenant.activar === "function") PP.tenant.activar(r.cuenta.empresa_id); } catch (e) {}
        return;
      }
      borrar(CLAVE_TOKEN);
      abrir();
    });
  }

  window.FacilAcceso = {
    abrir: abrir,
    salir: function () {
      var token = leer(CLAVE_TOKEN);
      if (token) pedir({ accion: "salir", token: token });
      borrar(CLAVE_TOKEN);
      borrar(CLAVE_CUENTA);
      estado.modo = "entrar";
      abrir();
    },
    cuenta: function () { try { return JSON.parse(leer(CLAVE_CUENTA) || "null"); } catch (e) { return null; } }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar);
  } else {
    iniciar();
  }
})();
