/* ProduPOS: venta por voz. Dictado -> texto -> interprete local cruza con el catalogo -> lineas del pedido.
   Todo corre en el propio equipo: sin cuentas y sin costo por uso. */
(function () {
  "use strict";

  const NUM = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90, cien: 100, ciento: 100, doscientos: 200, trescientos: 300, cuatrocientos: 400, quinientos: 500, seiscientos: 600, setecientos: 700, ochocientos: 800, novecientos: 900, mil: 1000 };
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9\s.,/]/g, " ").replace(/\s+/g, " ").trim();

  /* ---------- Dictado (reconocimiento del navegador; motor local como respaldo) ---------- */
  /* Ajustes del microfono: se cancela el eco de la nevera y la musica, se filtra el
     ruido de fondo y se sube solo lo que habla la persona. En un colmado esto mejora
     mucho lo que el motor alcanza a oir. */
  const MIC = { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 };
  let rec = null, listening = false;
  function supportsDictation() { return !!(window.SpeechRecognition || window.webkitSpeechRecognition); }

  /* Limpia repeticiones que el reconocedor de Android suele producir
     ("dos leches dos leches", o una frase que reaparece al final de la siguiente). */
  function dedupe(txt) {
    let w = String(txt || "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
    if (w.length < 2) return w.join(" ");
    const k = (x) => x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
    /* 1) palabra repetida seguida: "leches leches" -> "leches" (no toca numeros: "2 2" puede ser real) */
    w = w.filter((x, i) => i === 0 || k(x) !== k(w[i - 1]) || /^\d+$/.test(k(x)));
    /* 2) bloque repetido seguido de n palabras: "a b c a b c" -> "a b c" */
    let changed = true;
    while (changed) {
      changed = false;
      for (let n = Math.floor(w.length / 2); n >= 2; n--) {
        for (let i = 0; i + 2 * n <= w.length; i++) {
          let same = true;
          for (let j = 0; j < n; j++) if (k(w[i + j]) !== k(w[i + n + j])) { same = false; break; }
          if (same) { w.splice(i + n, n); changed = true; break; }
        }
        if (changed) break;
      }
    }
    return w.join(" ");
  }

  /* Idioma del dictado. Se pide espanol dominicano; si el navegador no lo tiene (pasa en algunos
     Android y en Safari), se prueba UNA vez espanol de EE.UU., que es el mas parecido, y se recuerda
     el que funciono para no volver a fallar. Antes, ese rechazo mandaba todo a grabar y el comerciante
     creia que el dictado del navegador no existia. */
  const IDIOMA_KEY = "produpos.voz.idioma";
  function idiomaDictado() {
    try { const v = localStorage.getItem(IDIOMA_KEY); if (v === "es-DO" || v === "es-US" || v === "es-ES") return v; } catch (_) {}
    return "es-DO";
  }
  function guardarIdioma(v) { try { localStorage.setItem(IDIOMA_KEY, v); } catch (_) {} }

  function startDictation(onText, onEnd, onError, onFallback) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { onError && onError("no-soportado"); return false; }
    let committed = "";               /* frases ya cerradas en tandas anteriores */
    let current = "";                 /* lo que lleva la tanda actual */
    let wantStop = false, errored = false, reintentoIdioma = false;
    let lang = idiomaDictado();

    function crear() {
      rec = new SR();
      rec.lang = lang;
      /* Contextual biasing: los nombres de los productos DE ESTE NEGOCIO. Solo si el navegador lo soporta
         (propiedad nueva y de disponibilidad limitada); si no existe o falla, el dictado sigue igual. */
      try {
        if (typeof window.SpeechRecognitionPhrase === "function" && "phrases" in rec) {
          const kw = palabrasDelCatalogo().slice(0, 100);
          if (kw.length) rec.phrases = kw.map((p, i) => new window.SpeechRecognitionPhrase(p, i < 20 ? 6 : 3));
        }
      } catch (_) { /* sin vocabulario: se dicta igual */ }
      rec.interimResults = true;
      rec.continuous = false;          /* una frase por vez: evita que Android re-emita resultados acumulados */
      rec.maxAlternatives = 1;

      rec.onresult = (e) => {
        /* se reconstruye SIEMPRE desde e.results completo (no se suma a lo anterior) */
        let t = "";
        for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript + " ";
        current = t.replace(/\s+/g, " ").trim();
        onText && onText(dedupe((committed + " " + current).trim()));
      };
      rec.onerror = (e) => {
        const code = e.error || "error";
        if (code === "no-speech" || code === "aborted") return;   /* no es fatal: onend decide */
        /* el navegador no tiene espanol dominicano: se reintenta con espanol de EE.UU. */
        if (code === "language-not-supported" && !reintentoIdioma && !committed && !current) {
          reintentoIdioma = true;
          const viejo = rec;
          try { viejo.onend = null; viejo.onerror = null; viejo.onresult = null; viejo.abort(); } catch (_) {}
          lang = "es-US"; guardarIdioma(lang);
          try { crear(); rec.start(); listening = true; return; } catch (_) { /* cae al respaldo */ }
        }
        errored = true; listening = false;
        /* Fallos del servicio del navegador (red, idioma, servicio no disponible) sin texto entregado:
           se pasa a grabar para no dejar al comerciante sin voz. Un permiso denegado NO tiene respaldo. */
        const recuperable = code === "network" || code === "service-not-allowed" || code === "language-not-supported" || code === "audio-capture" || code === "no-iniciado";
        if (recuperable && !committed && !current && onFallback) { onFallback(code); return; }
        onError && onError(code);
      };
      rec.onend = () => {
        if (current) { committed = (committed + " " + current).trim(); current = ""; }
        /* si el usuario no pidio parar, reabre para seguir escuchando sin duplicar lo ya cerrado */
        if (!wantStop && !errored && listening) {
          try { rec.start(); return; } catch (_) { /* cae a cierre */ }
        }
        wantStop = true;
        listening = false;
        if (!errored) onEnd && onEnd(dedupe(committed));
      };
      rec._stop = () => { wantStop = true; };
    }

    crear();
    try { rec.start(); listening = true; return true; }
    catch (e) { if (onFallback) { onFallback("no-iniciado"); return false; } onError && onError("no-iniciado"); return false; }
  }
  function stopDictation() { try { rec && rec._stop && rec._stop(); rec && rec.stop(); } catch (_) {} listening = false; }

  /* ---------- Grabacion + Whisper (respaldo cuando el navegador no dicta) ----------
     Se graba con MediaRecorder y se transcribe en el propio telefono.
     El costo corre en la cuenta Puter del usuario. */
  let mediaRec = null, chunks = [], stopping = false;

  /* Microfono listo de antemano: pedirlo al abrir el catalogo evita el retraso de
     2 o 3 segundos al pulsar el boton. Se suelta solo, a los 20 s sin usarse. */
  let streamListo = null, tListo = null;
  function soltarListo() {
    clearTimeout(tListo); tListo = null;
    if (!streamListo) return;
    try { streamListo.getTracks().forEach((t) => t.stop()); } catch (_) {}
    streamListo = null;
  }
  function mantenerListo() {
    clearTimeout(tListo);
    tListo = setTimeout(soltarListo, 20000);
  }
  async function preparar() {
    if (!canRecord() || streamListo) { mantenerListo(); return !!streamListo; }
    try {
      streamListo = await navigator.mediaDevices.getUserMedia({ audio: MIC });
      mantenerListo();
      return true;
    } catch (_) { streamListo = null; return false; }
  }

  function canRecord() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  }

  async function startRecording() {
    if (!canRecord()) throw new Error("grabadora no disponible");
    /* nunca abrir una grabacion encima de otra: era la causa del microfono pegado en rojo */
    if (mediaRec) { try { resetRecording(); } catch (_) {} }
    let stream;
    /* si el microfono ya estaba caliente, la grabacion arranca en el acto */
    if (streamListo && streamListo.active) { stream = streamListo; }
    else {
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: MIC }); }
      catch (e) { mediaRec = null; listening = false; throw e; }
      streamListo = stream;
    }
    mantenerListo();
    chunks = []; stopping = false;
    /* bitrate explicito: mas calidad para el motor, con respaldo si el navegador no lo acepta */
    try { mediaRec = new MediaRecorder(stream, { audioBitsPerSecond: 128000 }); }
    catch (_) { mediaRec = new MediaRecorder(stream); }
    mediaRec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    mediaRec.start();
    listening = true;
    return stream;
  }

  /* pausa / continua la grabacion en curso (MediaRecorder.pause / resume) */
  function pauseRecording() { try { if (mediaRec && mediaRec.state === "recording") { mediaRec.pause(); return true; } } catch (_) {} return false; }
  function resumeRecording() { try { if (mediaRec && mediaRec.state === "paused") { mediaRec.resume(); return true; } } catch (_) {} return false; }

  function stopRecording() {
    stopping = true; listening = false;
    return new Promise((resolve) => {
      const r = mediaRec;
      if (!r) { mediaRec = null; return resolve(null); }
      let cerrado = false;
      const terminar = () => {
        if (cerrado) return; cerrado = true;
        clearTimeout(freno);
        try { r.stream && r.stream.getTracks().forEach((t) => t.stop()); } catch (_) {}
        const blob = new Blob(chunks, { type: (chunks[0] && chunks[0].type) || "audio/webm" });
        if (mediaRec === r) mediaRec = null;
        resolve(blob && blob.size > 1200 ? blob : null);
      };
      /* si el navegador nunca avisa, se libera igual: antes se quedaba colgado en rojo */
      const freno = setTimeout(terminar, 2500);
      r.onstop = terminar;
      r.onerror = terminar;
      try {
        if (r.state === "inactive") terminar();
        else r.stop();
      } catch (_) { terminar(); }
    });
  }

  /* libera el microfono de inmediato, sin esperar promesas (boton de emergencia) */
  function resetRecording() {
    listening = false; stopping = false;
    try {
      if (mediaRec) {
        try { mediaRec.onstop = null; mediaRec.onerror = null; } catch (_) {}
        try { mediaRec.stream && mediaRec.stream.getTracks().forEach((t) => t.stop()); } catch (_) {}
        try { if (mediaRec.state !== "inactive") mediaRec.stop(); } catch (_) {}
      }
    } catch (_) {}
    mediaRec = null; chunks = [];
    return true;
  }

  async function recordAndTranscribe() {
    const blob = await stopRecording();
    if (!blob) return "";
    return await transcribeBlob(blob);
  }

  /* Whisper por Puter: transcribe un audio grabado cuando el navegador no tiene dictado. */
  /* ---------- Motor de voz: en la nube o en el telefono ----------
     El comerciante lo elige en Configuracion > Voz. Por defecto se queda como
     estaba (nube), asi nadie nota un cambio si no lo pide. El motor local vive
     en /voz/ y solo se descarga cuando se elige, para no gastar datos de nadie
     sin permiso. */
  const MOTOR_KEY = "produpos.voz.motor";
  let motorLocal = null;      /* sesion de voz ya creada */
  let motorCargando = null;   /* descarga en curso, para no bajarla dos veces */
  let motorEstado = "sin";    /* sin | descargando | listo | error */

  /* ---------- Como escucha FácilPOS ----------
     "navegador": dictado del propio navegador (Web Speech, es-DO). Es el mas rapido y se usa por defecto
                  cuando el navegador lo tiene. Si el navegador acepta vocabulario (phrases) se le dan los
                  nombres de los productos del negocio.
     "local":     se graba y Whistle transcribe en el telefono, sin internet.
     "nube":      se graba y se transcribe en la nube.
     Web Speech y la grabacion usan el mismo microfono y no deben abrirse a la vez, por eso se elige UNA vez
     por dictado y, si el navegador falla, se pasa a grabar (no se mezclan). */
  const MODO_KEY = "produpos.voz.escucha";
  /* El dictado del navegador necesita internet. Sin red se graba y se entiende en el
     telefono o en la nube: la venta en modo avion no puede depender de un servicio de red. */
  function hayDictadoAhora() {
    try { if (navigator.onLine === false) return false; } catch (_) {}
    return supportsDictation();
  }
  function modoEscucha() {
    let v = null;
    try { v = localStorage.getItem(MODO_KEY); } catch (_) {}
    if (v === "navegador" || v === "nube" || v === "puter") {
      if (v === "navegador" && !hayDictadoAhora()) return motorElegido();   /* sin dictado disponible: cae al motor de grabacion */
      return v;
    }
    /* sin eleccion guardada: el navegador si lo tiene y hay red; si no, lo que ya estaba (local/nube) */
    return "navegador";   /* Cactus local fuera: sin eleccion, dicta el navegador */
  }
  function elegirEscucha(m) {
    const v = m === "navegador" ? "navegador" : m === "puter" ? "puter" : "nube";
    try { localStorage.setItem(MODO_KEY, v); } catch (_) {}
    /* "puter" NO toca el motor local: cambiar de motor no altera la configuracion de los demas */
    if (v === "local" || v === "nube") elegirMotor(v);   /* el motor de grabacion sigue a la eleccion */
    return v;
  }
  /* true si hay que usar el dictado del navegador en este momento */
  function usarNavegador() { return modoEscucha() === "navegador" && hayDictadoAhora(); }

  function motorElegido() {
    try {
      const v = localStorage.getItem(MOTOR_KEY);
      /* Cactus local desactivado: se usa el dictado del navegador */
      return "navegador";        /* "nube" ya no existe: sin eleccion, dicta el navegador */
    } catch (_) { return "navegador"; }
  }
  function elegirMotor(m) {
    const v = m === "local" ? "local" : "nube";
    try { localStorage.setItem(MOTOR_KEY, v); } catch (_) {}
    return v;
  }
  function estadoMotor() { return motorEstado; }

  /* Un solo contexto de audio: crear uno por grabacion agota el limite del
     navegador y despues falla. */
  let ctxAudio = null;
  function contextoAudio() {
    if (!ctxAudio || ctxAudio.state === "closed") ctxAudio = new (window.AudioContext || window.webkitAudioContext)();
    if (ctxAudio.state === "suspended") ctxAudio.resume().catch(function () {});
    return ctxAudio;
  }

  /* El motor rechaza TODA la grabacion si una sola muestra es NaN, infinita o
     pasa de 1. El remuestreo puede producir picos de 1.02 con voz fuerte, asi
     que se limita el rango y se neutralizan los valores no validos. */
  function sanearMuestras(canal) {
    const out = new Float32Array(canal.length);
    let pico = 0;
    for (let i = 0; i < canal.length; i++) {
      let v = canal[i];
      if (!Number.isFinite(v)) v = 0;
      if (v > 1) v = 1; else if (v < -1) v = -1;
      out[i] = v;
      const a = v < 0 ? -v : v;
      if (a > pico) pico = a;
    }
    if (pico > 0 && pico < 0.2) {
      const g = 0.9 / pico;
      for (let i = 0; i < out.length; i++) out[i] *= g;
    }
    return out;
  }

  /* Audio de la grabacion a 16 kHz mono, que es lo que entiende el motor local. */
  async function a16k(blob) {
    const buf = await blob.arrayBuffer();
    let audio;
    try {
      audio = await contextoAudio().decodeAudioData(buf.slice(0));
    } catch (e) {
      try { await ctxAudio.close(); } catch (_) {}
      ctxAudio = null;
      audio = await contextoAudio().decodeAudioData(buf.slice(0));
    }
    const seg = Math.min(audio.duration, 180);   /* tope de seguridad; el motor se llama por trozos de 30 s */
    const largo = Math.max(1, Math.ceil(seg * 16000));
    const off = new OfflineAudioContext(1, largo, 16000);
    const src = off.createBufferSource();
    src.buffer = audio;
    src.connect(off.destination);
    src.start();
    const r = await off.startRendering();
    return sanearMuestras(r.getChannelData(0));
  }

  /* Carga el motor local una sola vez. onProgress recibe 0..100. */
  /* Motor local de respaldo: Whisper tiny corriendo en el propio telefono con WebAssembly.
     Se usa cuando el paquete de Cactus (/voz/browser/) no esta publicado en el servidor.
     La primera vez descarga el modelo y queda guardado en el navegador: despues funciona sin internet. */
  async function motorWhisper(onProgress) {
    const mod = await import("https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2");
    mod.env.allowLocalModels = false;
    mod.env.useBrowserCache = true;
    const pipe = await mod.pipeline("automatic-speech-recognition", "Xenova/whisper-tiny", {
      quantized: true,
      progress_callback: function (p) {
        if (!onProgress || !p) return;
        if (p.status === "progress" && p.total) onProgress(Math.min(99, Math.round((p.loaded / p.total) * 100)));
      }
    });
    return {
      motor: "whisper-local",
      transcribe: async function (pcm, opt) {
        const r = await pipe(pcm, { language: (opt && opt.language) || "es", task: "transcribe" });
        let t = String((r && r.text) || "").trim();
        t = t.replace(/\[(m[uú]sica|music|aplausos|applause|silencio|silence)\]/gi, " ").replace(/\s+/g, " ").trim();
        return { text: t };
      }
    };
  }

  /* Marca de motor instalado: si ya se descargo y verifico, no se vuelve a pedir. */
  const MOTOR_INST_KEY = "produpos.motor.instalado.v2";
  function motorInstalado() {
    try { const m = JSON.parse(localStorage.getItem(MOTOR_INST_KEY) || "null"); return !!(m && m.ok); } catch (_) { return false; }
  }
  function motorActivo() {
    try { const m = JSON.parse(localStorage.getItem(MOTOR_INST_KEY) || "null"); return (m && m.motor) || ""; } catch (_) { return ""; }
  }
  function marcarInstalado(nombre) {
    try { localStorage.setItem(MOTOR_INST_KEY, JSON.stringify({ ok: true, motor: nombre || "local", fecha: Date.now() })); } catch (_) {}
  }
  async function cacheDelModelo() {
    try {
      const ks = await caches.keys();
      /* Cactus guarda en cactus-needle-<revision>; el respaldo Whisper en transformers-cache */
      return ks.some(function (k) { return /^cactus/i.test(k) || k === "transformers-cache"; });
    } catch (_) { return false; }
  }

  function cargarMotorLocal(onProgress) {
    if (motorLocal) { onProgress && onProgress(100); return Promise.resolve(motorLocal); }
    if (motorCargando) return motorCargando;
    motorEstado = "descargando";
    motorCargando = (async function () {
      let sesion = null;
      try {
        /* primero el paquete oficial de Cactus, si esta publicado */
        const base = new URL("voz/browser/index.js", location.href).href;
        const mod = await import(base);
        sesion = new mod.Whistle({
          wasmUrl: new URL("voz/browser/needle.wasm", location.href),
          onDownloadProgress: function (p) {
            const pc = Number(p && p.percentage);
            onProgress && onProgress(Number.isFinite(pc) ? pc : 0);
          }
        });
      } catch (e) {
        /* el paquete de Cactus no esta en el servidor: se usa el motor local propio */
        sesion = await motorWhisper(onProgress);
      }
      motorLocal = sesion;
      motorEstado = "listo";
      marcarInstalado(sesion && sesion.motor ? sesion.motor : "cactus");
      onProgress && onProgress(100);
      return sesion;
    })();
    motorCargando = motorCargando.catch(function (e) { motorEstado = "error"; motorCargando = null; throw e; });
    return motorCargando;
  }

  /* Palabras que se le dan al motor para que acierte mejor: los nombres de los productos DE ESTE NEGOCIO.
     Whistle acepta como maximo 100. Cuando el catalogo es mayor, van primero los mas vendidos (lo que de
     verdad se dicta) y luego el resto. Solo nombres: probado, mas palabras (numeros, unidades) no mejoran
     y a veces empeoran la transcripcion. El resultado se recuerda mientras el catalogo no cambie, asi no se
     recalcula en cada grabacion. */
  let _kwFirma = "", _kwCache = [];
  function palabrasDelCatalogo() {
    try {
      const db = (window.PPStore && window.PPStore.db) ? window.PPStore.db : null;
      const d = typeof db === "function" ? db() : db;
      const ps = (d && d.products) || [];
      const ss = (d && d.sales) || [];
      const firma = ps.length + "|" + ss.length + "|" + (ps.length ? ps[ps.length - 1].pid : "");
      if (firma === _kwFirma) return _kwCache;
      const vendidos = {};
      for (const s of ss) for (const l of (s.lines || s.items || [])) {
        const pid = l.pid || l.producto_id || l.id;
        if (pid) vendidos[pid] = (vendidos[pid] || 0) + (Number(l.cant || l.qty || l.cantidad || 1) || 1);
      }
      const orden = ps.filter((p) => p && p.activo !== false && String(p.nombre || "").trim())
        .map((p, i) => ({ n: String(p.nombre).trim(), v: vendidos[p.pid] || 0, i }))
        .sort((a, b) => (b.v - a.v) || (a.i - b.i));
      const out = [];
      for (const x of orden) { if (out.length >= 100) break; if (out.indexOf(x.n) < 0) out.push(x.n); }
      _kwFirma = firma; _kwCache = out;
      return out;
    } catch (_) { return []; }
  }

  /* El motor local acepta 30 segundos por vez. Antes se recortaba ahi y TODO lo que el
     comerciante dijera despues del segundo 30 se perdia en silencio (una venta larga a manos
     libres). Ahora se parte en trozos y se unen las transcripciones. */
  const TROZO = 16000 * 28;
  async function transcribirLocal(blob, onProgress) {
    const w = await cargarMotorLocal(onProgress);
    const pcm = await a16k(blob);
    if (!pcm.length) return "";
    const kw = palabrasDelCatalogo();
    const trozos = [];
    for (let i = 0; i < pcm.length; i += TROZO) trozos.push(pcm.slice(i, Math.min(pcm.length, i + TROZO)));
    let out = "";
    for (let k = 0; k < trozos.length; k++) {
      try {
        const r = await w.transcribe(trozos[k], { language: "es", keywords: kw });
        const t = String((r && r.text) || "").trim();
        if (t) out = out ? out + " " + t : t;
      } catch (e) {
        if (k === 0) throw e;        /* si no se pudo nada, que lo intente la nube o el navegador */
      }
    }
    return out.trim();
  }

  /* La venta por voz es 100% local: dictado del navegador o motor en el telefono.
     Nunca se envia el audio a un servicio de la nube. */
  async function transcribeBlob(blob, onProgress) {
    if (modoEscucha() === "puter") return await transcribirPuter(blob);
    return await transcribirLocal(blob, onProgress);
  }

  /* ---------- Whisper mediante Puter (opcional: solo si el comerciante lo elige en Ajustes > Voz) ----------
     Requiere internet. El audio viaja a Puter (cuenta Puter del propio usuario); los demas motores no cambian.
     Si no hay red o Puter falla, se avisa con un error claro y la app prueba el motor del telefono. */
  const PUTER_SRC = "https://js.puter.com/v2/";
  let puterCarga = null;
  function cargarPuter() {
    if (window.puter && window.puter.ai) return Promise.resolve(window.puter);
    if (puterCarga) return puterCarga;
    puterCarga = new Promise((res, rej) => {
      const s = document.createElement("script"); s.src = PUTER_SRC; s.async = true;
      const t = setTimeout(() => { puterCarga = null; rej(new Error("puter-timeout")); }, 12000);
      s.onload = () => { clearTimeout(t); window.puter && window.puter.ai ? res(window.puter) : (puterCarga = null, rej(new Error("puter-vacio"))); };
      s.onerror = () => { clearTimeout(t); puterCarga = null; rej(new Error("puter-red")); };
      document.head.appendChild(s);
    });
    return puterCarga;
  }
  function hayRed() { try { return navigator.onLine !== false; } catch (_) { return true; } }
  async function transcribirPuter(blob) {
    if (!hayRed()) { const e = new Error("sin-internet"); e.codigo = "sin-internet"; throw e; }
    try {
      const pu = await cargarPuter();
      const r = await pu.ai.speech2txt(blob, { provider: "openai", language: "es", response_format: "json" });
      const txt = typeof r === "string" ? r : (r && (r.text || (r.results && r.results.map((x) => x.text).join(" ")))) || "";
      return String(txt).trim();
    } catch (e) {
      if (!hayRed()) { const er = new Error("sin-internet"); er.codigo = "sin-internet"; throw er; }
      /* Puter no respondio (sin sesion, cuota o servicio): se usa el motor del telefono para no dejar al comerciante sin voz */
      try { return await transcribirLocal(blob); } catch (e2) { throw e; }
    }
  }
  function puterDisponible() { return hayRed(); }

  /* ---------- Cache de intenciones: frase ya resuelta = cero costo ---------- */
  const CKEY = "pedipos.intent.v1";
  const cacheGet = (k) => { try { return (JSON.parse(localStorage.getItem(CKEY) || "{}"))[k]; } catch (_) { return null; } };
  const cacheSet = (k, v) => {
    try {
      const c = JSON.parse(localStorage.getItem(CKEY) || "{}");
      const keys = Object.keys(c);
      if (keys.length > 200) delete c[keys[0]];
      c[k] = v;
      localStorage.setItem(CKEY, JSON.stringify(c));
    } catch (_) {}
  };

  /* ---------- Interpretacion local (sin red): cantidades y unidades en lenguaje dominicano ---------- */
  function parseQty(text) {
    let t = norm(text).replace(/\blibras?\b|\blbs?\b|\bunidades?\b|\bde\b/g, " ").replace(/\s+/g, " ").trim();
    t = t.replace(/\btres cuartos\b/g, "0.75").replace(/\bun cuarto\b|\bcuarto\b/g, "0.25");
    /* palabras-numero -> cifras (una, dos, tres...) */
    t = t.split(" ").map((w) => (NUM[w] !== undefined ? String(NUM[w]) : w)).join(" ");
    let m = t.match(/(\d+(?:[.,]\d+)?)\s*y\s*media/);
    if (m) return parseFloat(m[1].replace(",", ".")) + 0.5;
    m = t.match(/(\d+)\s*y\s*(tres cuartos|cuarto)/);
    if (m) return parseInt(m[1], 10) + (m[2] === "cuarto" ? 0.25 : 0.75);
    if (/\b(media|medio)\b/.test(t)) return 0.5;
    if (/\btres cuartos\b/.test(t)) return 0.75;
    if (/\bcuarto\b/.test(t)) return 0.25;
    m = t.match(/(\d+(?:[.,]\d+)?)/);
    if (m) return parseFloat(m[1].replace(",", "."));
    return 1;
  }

  const STOP = new Set(["libra", "libras", "lb", "lbs", "media", "medio", "cuarto", "cuartos", "tres", "dos", "un", "una", "uno", "de", "del", "la", "el", "los", "las", "y", "unidad", "unidades", "quiero", "dame", "ponme", "pon", "peso", "pesos", "cien", "ciento", "doscientos", "trescientos", "cuatrocientos", "quinientos", "seiscientos", "setecientos", "ochocientos", "novecientos", "mil"]);
  const MEDIDA = /^(\d+([.,]\d+)?|oz|onza|onzas|ml|l|lt|lts|g|gr|kg|gal|galon|pk|pq|und|u)$/;
  function scoreName(frag, name) {
    const a = norm(frag).split(" ").filter((w) => w.length > 2 && !STOP.has(w) && !/^\d/.test(w));
    const b = norm(name).split(" ");
    if (!a.length) return 0;
    let hit = 0, exactas = 0;
    for (const w of a) {
      if (b.some((x) => x === w)) { hit++; exactas++; }
      else if (b.some((x) => x.startsWith(w) || w.startsWith(x))) hit++;
    }
    /* Las medidas del producto (2 L, 32 oz) y el relleno (de, del) no cuentan como parte
       del nombre: asi "un refresco" encuentra "Refresco 2 L" y "aceite" a "Aceite Vegetal 32 oz". */
    const nombreUtil = b.filter((x) => !MEDIDA.test(x) && !STOP.has(x));
    /* desempate: una palabra exacta (sal en Sal de Mesa) pesa un poco mas que un prefijo (sal en Salsa) */
    return hit / Math.max(a.length, nombreUtil.length || 1) + exactas * 0.01;
  }

  /* "cien pesos de arroz" o "RD$100 de queso": el cliente pide por monto, no por
     cantidad. Devuelve el monto para luego dividirlo entre el precio del producto. */
  function montoEnPesos(texto) {
    const t = norm(texto);
    let m = t.match(/(\d+(?:[.,]\d+)?)\s*pesos?\b/);
    if (m) { const n = parseFloat(m[1].replace(",", ".")); if (n > 0) return n; }
    m = t.match(/\brd\s+(\d+(?:[.,]\d+)?)/);
    if (m) { const n = parseFloat(m[1].replace(",", ".")); if (n > 0) return n; }
    /* "ciento cincuenta pesos", "doscientos veinte pesos": centena mas decena. */
    const CENT = "cien|ciento|doscientos|trescientos|cuatrocientos|quinientos|seiscientos|setecientos|ochocientos|novecientos|mil";
    const DEC = "diez|once|doce|trece|catorce|quince|dieciseis|diecisiete|dieciocho|diecinueve|veinte|treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa";
    m = t.match(new RegExp("\\b(" + CENT + ")(?:\\s+y)?\\s+(" + DEC + ")\\s+pesos?\\b"));
    if (m) { const n = (NUM[m[1]] || 0) + (NUM[m[2]] || 0); if (n > 0) return n; }
    m = t.match(new RegExp("\\b(" + CENT + ")\\s+pesos?\\b"));
    if (m) { const n = NUM[m[1]]; if (n > 0) return n; }
    return null;
  }

  function localParse(text, products) {
    const numWords = Object.keys(NUM).join("|");
    /* "libra y media", "2 y media", "1 y cuarto" completan una cantidad: se protegen antes de cortar. */
    const PROT = "\u0001";
    const guarded = String(text).replace(
      new RegExp("((?:\\d+(?:[.,]\\d+)?|" + numWords + ")\\s*(?:libras?|lbs?|unidades?)?\\s*)y(\\s+(?:media|medio|cuarto|tres cuartos)\\b)", "gi"),
      "$1" + PROT + "$2");
    /* la lista puede venir pegada en varias lineas o con vineta/numero de lista */
    const splitter = new RegExp("\\s*(?:,|;|\\r?\\n|\\by\\s+(?=\\d|(?:" + numWords + "|media|medio)\\b)|\\bmas\\b|\\bademas\\b|\\btambien\\b)\\s*", "i");
    /* "arroz, pollo y huevos": una "y" tambien separa cuando lo que sigue empieza con un producto del catalogo. */
    const firstWords = [...new Set(products.map((p) => norm(p.nombre).split(" ")[0]).filter((w) => w.length > 2))];
    let cut = guarded;
    if (firstWords.length) cut = cut.replace(new RegExp("\\s+y\\s+(?=(?:" + firstWords.join("|") + ")\\b)", "gi"), ", ");
    const parts = cut.split(splitter).filter(Boolean)
      .map((s) => s.split(PROT).join("y").replace(/^\s*(?:[-*\u2022\u00b7]\s*|\d{1,2}[.)]\s+)/, "").trim())
      .filter(Boolean);
    const lines = [], missing = [];
    for (const part of parts) {
      let best = null, bs = 0;
      for (const p of products) { const s = scoreName(part, p.nombre); if (s > bs) { bs = s; best = p; } }
      if (best && bs >= 0.4) {
        let cant = parseQty(part);
        /* Si el cliente pidio por monto ("cien pesos") y no por cantidad ("dos libras"),
           se calcula la cantidad con el precio del producto. */
        const hayCantidad = /\b(libras?|lbs?|unidades?)\b/.test(norm(part));
        const monto = hayCantidad ? null : montoEnPesos(part);
        const precio = Number(best.precio) || 0;
        if (monto && precio > 0) cant = Math.round((monto / precio) * 100) / 100;
        lines.push({ pid: best.pid, nombre: best.nombre, precio: best.precio, unidad: best.unidad, cant });
      }
      else missing.push(part.trim());
    }
    return { lines, missing };
  }

  /* ---------- Interpretacion semantica con DeepSeek (Puter). Cae a lo local si no hay red/cuenta. ---------- */
  /* La cache es por negocio: dos comercios en el mismo navegador no comparten frases. */
  function claveCache(text) {
    let neg = "local";
    try {
      const t = window.PPTenant && window.PPTenant.actual && window.PPTenant.actual();
      neg = (t && (t.id || t.negocioId || t.nombre)) || "local";
    } catch (_) {}
    return neg + "|" + norm(text);
  }

  /* Una frase cacheada solo sirve si sus productos siguen en el catalogo de ahora.
     El precio, la unidad y el nombre se toman del catalogo actual, nunca del cache:
     asi un cambio de precio o un producto retirado no arma una venta equivocada. */
  function cacheValida(hit, products) {
    if (!hit || !Array.isArray(hit.lines) || !hit.lines.length) return null;
    const porPid = new Map((products || []).map((p) => [p.pid, p]));
    const frescas = [];
    for (const l of hit.lines) {
      const p = porPid.get(l.pid);
      if (!p || p.activo === false) return null;
      frescas.push({ pid: p.pid, nombre: p.nombre, precio: p.precio, unidad: p.unidad, cant: l.cant });
    }
    return { ...hit, lines: frescas };
  }

  /* Interpretacion de la venta dictada.
     1) Siempre primero el interprete local (js/interprete.js): corre en el telefono, sin red y sin costo,
        y entiende el lenguaje comercial dominicano (montos, libras, medias, cuartas, onzas, docenas).
     2) Solo si el local no entendio NADA y el comerciante eligio la nube, se consulta a DeepSeek como respaldo.
     El catalogo que se usa es SIEMPRE el del negocio que vende (el que llega en "products"); nunca se mezclan. */
  async function interpret(text, products, onProgress) {
    const key = claveCache(text);
    const hit = cacheValida(cacheGet(key), products);
    if (hit) { onProgress && onProgress(100); return { ...hit, cached: true }; }

    const activos = (products || []).filter((p) => p && p.activo !== false);
    let loc = { lines: [], missing: [] };
    try {
      /* Memoria del negocio: se relee antes de interpretar para que sea la de ESTE negocio y este al dia.
         Es una lectura pequena en el mismo equipo, sin internet. */
      if (window.PPMemoria) { try { await window.PPMemoria.cargar(); } catch (_) {} }
      const memo = window.PPMemoria ? { alias: window.PPMemoria.alias() } : null;
      loc = (window.PPInterprete ? window.PPInterprete.interpretar(text, activos, memo) : localParse(text, activos));
    } catch (_) { loc = localParse(text, activos); }
    onProgress && onProgress(100);

    /* Interpretacion local con el catalogo del negocio: cero nube. */
    if (loc.lines.length) cacheSet(key, { lines: loc.lines, missing: loc.missing, via: "local" });
    return { ...loc, via: "local" };
  }

  window.PPVoice = { puterDisponible, hayRed, dedupe, palabrasDelCatalogo, modoEscucha, elegirEscucha, usarNavegador, motor: motorElegido, elegirMotor, cargarMotorLocal, estadoMotor, motorInstalado, motorActivo, cacheDelModelo, transcribirLocal, supportsDictation, startDictation, stopDictation, transcribeBlob, canRecord, preparar, soltarListo, startRecording, stopRecording, pauseRecording, resumeRecording, recordAndTranscribe, resetRecording, get recording() { return !!mediaRec; }, interpret, localParse, parseQty, norm, get listening() { return listening; } };
})();
