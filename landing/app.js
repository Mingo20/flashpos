/* FlashPOS · landing 4.0 · interacciones con intención (respetan "reducir movimiento") */
(function () {
  "use strict";
  var doc = document;
  var reducido = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* cabecera compacta + barra de progreso de lectura */
  var cab = doc.getElementById("cabecera"), prog = doc.getElementById("progreso"), espera = false;
  function alScroll() {
    if (espera) return; espera = true;
    requestAnimationFrame(function () {
      espera = false;
      var y = window.scrollY || doc.documentElement.scrollTop;
      if (cab) cab.classList.toggle("compacta", y > 24);
      if (prog) {
        var alto = doc.documentElement.scrollHeight - window.innerHeight;
        prog.style.width = (alto > 0 ? Math.min(100, (y / alto) * 100) : 0) + "%";
      }
    });
  }
  window.addEventListener("scroll", alScroll, { passive: true });
  alScroll();

  /* aparición al entrar en pantalla */
  var items = [].slice.call(doc.querySelectorAll(".rv"));
  if (reducido || !("IntersectionObserver" in window)) {
    items.forEach(function (n) { n.classList.add("on"); });
  } else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("on"); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    items.forEach(function (n, i) {
      n.style.transitionDelay = ((i % 3) * 70) + "ms";
      io.observe(n);
    });
  }

  /* las preguntas se cierran entre sí: una abierta a la vez */
  var det = [].slice.call(doc.querySelectorAll("details"));
  det.forEach(function (d) {
    d.addEventListener("toggle", function () {
      if (!d.open) return;
      det.forEach(function (o) { if (o !== d) o.open = false; });
    });
  });

  /* desplazamiento suave con compensación de la cabecera fija */
  [].slice.call(doc.querySelectorAll('a[href^="#"]')).forEach(function (a) {
    a.addEventListener("click", function (ev) {
      var id = a.getAttribute("href");
      if (!id || id.length < 2) return;
      var t = doc.querySelector(id);
      if (!t) return;
      ev.preventDefault();
      var y = t.getBoundingClientRect().top + window.scrollY - 64;
      window.scrollTo({ top: y, behavior: reducido ? "auto" : "smooth" });
    });
  });
})();
