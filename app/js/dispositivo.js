/* FácilPOS · Identidad del dispositivo.
   Cada equipo (cada navegador) mantiene su propia cuenta de Puter y su propio
   identificador. La sesión de Puter nunca se comparte entre dispositivos: vive
   en el almacenamiento de este navegador y se puede cambiar cuando haga falta. */
(function (global) {
  "use strict";

  var K = "pedipos.dispositivo.id";
  var id = "";
  try {
    id = localStorage.getItem(K) || "";
    if (!id) {
      id = "dev-" + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
      localStorage.setItem(K, id);
    }
  } catch (e) { id = "dev-temporal"; }

  function puter() { return null; }

  function dentro() { return false; }

  async function usuario() { return null; }

  /* Cambiar de cuenta en este dispositivo, sin afectar a los demás equipos. */
  async function cambiarCuenta() {
    return { ok: false, error: "La cuenta en la nube ya no se usa: todo va en tu Drive" };
  }

  /* Botón para cambiar de cuenta dentro del panel de la nube. */
  function inyectarBoton() {
    var panel = document.querySelector("#ppIn") || document.querySelector(".pp-panel");
    if (!panel) return;
    if (document.querySelector("#ppCambiar")) return;
    var b = document.createElement("button");
    b.id = "ppCambiar";
    b.className = "btn sec";
    b.type = "button";
    b.style.marginTop = "8px";
    b.textContent = "Cambiar cuenta de Puter (este equipo)";
    b.onclick = async function () {
      b.disabled = true;
      b.textContent = "Cambiando…";
      var r = await cambiarCuenta();
      b.disabled = false;
      b.textContent = "Cambiar cuenta de Puter (este equipo)";
      if (!r.ok && global.PPUI && global.PPUI.toast) global.PPUI.toast(r.error);
      else location.reload();
    };
    panel.parentNode.insertBefore(b, panel.nextSibling);
  }

  /* Se inyecta solo cuando el usuario abre el panel de la nube, sin observar
     todo el documento (eso costaba rendimiento en cada redibujo). */
  document.addEventListener("click", function (e) {
    var t = e.target;
    if (t && t.closest && t.closest("[data-n='puter'], #ppPlan, .pp-panel, #ppIn")) {
      setTimeout(inyectarBoton, 250);
    }
  }, true);

  global.PPDispositivo = {
    id: id,
    dentro: dentro,
    usuario: usuario,
    cambiarCuenta: cambiarCuenta,
    inyectarBoton: inyectarBoton
  };
})(window);
