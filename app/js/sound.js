/* FácilPOS · Interacciones en silencio.
   v150: se retiraron por completo el "tock" y el aviso de grabacion.
   El archivo se mantiene para no romper las llamadas existentes
   (window.PPSound.tock / window.PPSound.grabar): ahora no reproducen nada
   y no se crea ningun contexto de audio, asi que la app no suena nunca. */
(function () {
  "use strict";
  function silencio() {}
  window.PPSound = { tock: silencio, grabar: silencio, silencio: true };
})();
