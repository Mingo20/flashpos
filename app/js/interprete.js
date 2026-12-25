/* ProduPOS: interprete de ventas dictadas en espanol dominicano.
   Funciona 100% en el telefono, sin red. Recibe el TEXTO ya transcrito y el catalogo
   DEL NEGOCIO ACTUAL (nunca mezcla catalogos) y devuelve lineas para el talonario.

   Principios:
   1. No se inventa nada: un producto solo se agrega si su parecido con el catalogo es real.
   2. Se compara por SONIDO (fonetica del espanol dominicano) ademas de por letras, porque el
      reconocedor entrega "arroce electo", "libres", "seite" o "ponofresco".
   3. Monto (pesos), cantidad (libras, unidades) y precio unitario se distinguen por separado.
   4. Lo ambiguo no se resuelve a la fuerza: se pide al negocio una regla (ver REGLAS_UNIDAD). */
(function (global) {
  "use strict";

  /* ---------- Normalizacion y fonetica ---------- */
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s.,/$]/g, " ").replace(/\s+/g, " ").trim();

  /* Clave fonetica del habla dominicana: la "s" final se aspira, "r" y "l" se confunden al final de
     silaba, "h" no suena, "b" y "v" suenan igual, "z/c/s" suenan igual, "ll" e "y" se parecen. */
  function fonetica(palabra) {
    let w = norm(palabra).replace(/[^a-z0-9]/g, "");
    if (!w) return "";
    w = w.replace(/qu(?=[ei])/g, "k").replace(/gu(?=[ei])/g, "g").replace(/ll/g, "y").replace(/ch/g, "x")
      .replace(/c(?=[ei])/g, "s").replace(/z/g, "s").replace(/c/g, "k").replace(/q/g, "k")
      .replace(/v/g, "b").replace(/w/g, "u").replace(/h/g, "").replace(/j/g, "g").replace(/x(?![a-z])/g, "s")
      .replace(/ñ/g, "n").replace(/gue/g, "ge").replace(/gui/g, "gi");
    w = w.replace(/(.)\1+/g, "$1");               /* letras dobles */
    w = w.replace(/[sd]$/, "").replace(/r(?=[bkdfgmnpstxy])/g, "l").replace(/l$|r$/, "l"); /* aspiracion y r/l */
    return w;
  }

  /* Distancia de edicion (Levenshtein) acotada */
  function dist(a, b, tope) {
    if (a === b) return 0;
    if (Math.abs(a.length - b.length) > tope) return tope + 1;
    let prev = []; for (let j = 0; j <= b.length; j++) prev[j] = j;
    for (let i = 1; i <= a.length; i++) {
      const cur = [i]; let min = i;
      for (let j = 1; j <= b.length; j++) {
        const v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        cur[j] = v; if (v < min) min = v;
      }
      if (min > tope) return tope + 1;
      prev = cur;
    }
    return prev[b.length];
  }

  /* Parecido entre dos palabras, de 0 a 1: letras exactas, prefijo, o sonido */
  function parecido(a, b) {
    if (a === b) return 1;
    const fa = fonetica(a), fb = fonetica(b);
    if (!fa || !fb) return 0;
    if (fa === fb) return 0.95;
    const L = Math.max(fa.length, fb.length);
    if (L < 4) return 0;                                   /* palabras cortas: solo exactas */
    const d = dist(fa, fb, 2);
    const corta = Math.min(fa.length, fb.length);
    /* la palabra mas corta debe tener al menos 4 letras y ser casi tan larga como la otra */
    if (d <= 1 && L >= 4 && corta >= L - 1) return 0.85 - d * 0.05;
    /* 2 diferencias solo se toleran en palabras largas (>=11 letras foneticas): 2/11 = 18% */
    if (d <= 2 && L >= 11 && corta >= L - 2) return 0.72;
    /* prefijo fonetico largo: "azuca" vs "azucar" */
    if (L >= 5 && (fa.startsWith(fb) || fb.startsWith(fa)) && corta >= 4 && corta >= L - 2) return 0.8;
    return 0;
  }

  /* ---------- Numeros en palabras (0 a 999 999) ---------- */
  /* Pronunciaciones dominicanas de numeros que el reconocedor escribe tal como suenan (medidas en audio real). */
  const VARIANTE_NUM = { sete: "siete", siete: "siete", bente: "veinte", vente: "veinte", beinte: "veinte", senta: "sesenta", sesenta: "sesenta",
    setenta: "setenta", ochenta: "ochenta", yuna: "una", cuarenta: "cuarenta", cincuenta: "cincuenta", dies: "diez", tres: "tres" };
  const UNI = { cero: 0, un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9,
    diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19,
    veinte: 20, vente: 20, veintiun: 21, veintiuno: 21, veintiuna: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25,
    veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29 };
  const DEC = { treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90 };
  const CEN = { cien: 100, ciento: 100, doscientos: 200, doscientas: 200, trescientos: 300, trescientas: 300, cuatrocientos: 400, cuatrocientas: 400,
    quinientos: 500, quinientas: 500, seiscientos: 600, seiscientas: 600, setecientos: 700, setecientas: 700, ochocientos: 800, ochocientas: 800,
    novecientos: 900, novecientas: 900 };
  const esNum = (w) => /^\d+([.,]\d+)?$/.test(w) || w in UNI || w in DEC || w in CEN || w === "mil";

  /* Lee un numero que empieza en tokens[i]. Devuelve {valor, n} con n = palabras consumidas, o null. */
  function leerNumero(t, i) {
    if (i >= t.length) return null;
    if (/^\d+([.,]\d+)?$/.test(t[i])) {
      let v = parseFloat(t[i].replace(",", "."));
      /* "1 000" o "1.000" no se tratan: el colmado no vende miles de unidades */
      return { valor: v, n: 1 };
    }
    let total = 0, usados = 0, miles = 0, vio = false, j = i;
    const tomar = () => {
      let parcial = 0, ok = false;
      if (j < t.length && t[j] in CEN) { parcial += CEN[t[j]]; j++; ok = true; if (t[j] === "y") { /* "ciento y" no existe */ } }
      if (j < t.length && t[j] in DEC) {
        parcial += DEC[t[j]]; j++; ok = true;
        if (t[j] === "y" && j + 1 < t.length && t[j + 1] in UNI && UNI[t[j + 1]] < 10) { parcial += UNI[t[j + 1]]; j += 2; }
      } else if (j < t.length && t[j] in UNI) { parcial += UNI[t[j]]; j++; ok = true; }
      return ok ? parcial : null;
    };
    let p = tomar();
    if (p !== null && t[j] === "mil") { miles = (p || 1) * 1000; j++; vio = true; p = tomar(); }
    else if (p === null && t[j] === "mil") { miles = 1000; j++; vio = true; p = tomar(); }
    if (p !== null) { total = miles + p; vio = true; } else if (vio) total = miles;
    if (!vio) return null;
    usados = j - i;
    return { valor: total, n: usados };
  }

  /* ---------- Reglas comerciales ---------- */
  /* Equivalencias SEGURAS en peso, verificadas: 1 libra = 16 onzas; "cuarta" = cuarto de libra (4 onzas).
     Lo demas (funda, yaroa, pica, paquete...) NO se convierte sin regla propia del negocio. */
  const ONZAS_POR_LIBRA = 16;
  const FRACCION = { media: 0.5, medio: 0.5, cuarto: 0.25, cuarta: 0.25, "tres cuartos": 0.75, "tres cuartas": 0.75 };
  const DOCENA = 12;

  /* Palabras que NO forman parte del nombre del producto */
  const RELLENO = new Set(["de", "del", "la", "el", "los", "las", "un", "una", "uno", "unos", "unas", "y", "e", "con", "por", "para", "a", "al",
    "libra", "libras", "lb", "lbs", "onza", "onzas", "oz", "unidad", "unidades", "docena", "docenas", "pesos", "peso", "rd", "valor", "monto",
    "dame", "damelo", "ponme", "pon", "agregame", "agrega", "anade", "quiero", "necesito", "mandame", "traeme", "echame", "vendeme", "dime",
    "favor", "porfa", "please", "en", "sin", "mas", "ademas", "tambien", "cuarto", "cuarta", "media", "medio", "cuartos", "cuartas", "tres", "dos",
    "funda", "fundas", "fundita", "bolsa", "paquete", "paquetes", "caja", "cajas", "botella", "botellas", "lata", "latas", "galon", "galones",
    "litro", "litros", "kilo", "kilos", "gramos", "chin", "poco", "poquito", "ese", "esa", "eso", "este", "esta", "pica", "yaroa", "yarda"]);
  /* Calificativos: describen al producto pero por si solos NO lo identifican ("entera" en Leche Entera). */
  const CALIFICATIVO = new Set(["entera", "entero", "blanco", "blanca", "negro", "negra", "rojo", "roja", "rojas", "rojos", "fresco", "fresca",
    "selecto", "selecta", "crema", "natural", "light", "regular", "grande", "pequeno", "pequena", "mediano", "mediana", "nuevo", "nueva",
    "premium", "especial", "clasico", "clasica", "vegetal", "campo", "criolla", "criollo", "dulce", "salado", "salada"]);
  /* Empaques y unidades de venta: al pedir ("una botella de...") son la unidad, no el producto. */
  const EMPAQUE_GLOBAL = new Set(["lata", "latas", "funda", "fundas", "bolsa", "bolsas", "caja", "cajas", "botella", "botellas", "paquete", "paquetes", "galon", "galones", "sobre", "sobres", "cubos", "barra", "hojuelas", "rollos", "litro", "litros"]);
  const MEDIDA = /^(\d+([.,]\d+)?|oz|onza|onzas|ml|l|lt|lts|g|gr|kg|gal|galon|pk|pq|und|u)$/;

  /* Prepara el catalogo UNA vez: tokens utiles y claves foneticas de cada producto */
  function preparar(productos) {
    const lista = (productos || []).filter((p) => p && p.activo !== false);
    /* Palabras como "lata", "funda" o "caja" suelen ser relleno al pedir, pero si aparecen en el nombre de algun
       producto ("Refresco en Lata", "Maiz Dulce en Lata") pasan a ser parte de su identidad. */
    const EMPAQUE = new Set(["lata", "latas", "funda", "fundas", "bolsa", "bolsas", "caja", "cajas", "botella", "botellas", "paquete", "paquetes", "galon", "galones", "sobre", "sobres", "cubos", "barra", "hojuelas", "rollos"]);
    const enNombres = new Set();
    lista.forEach((p) => norm(p.nombre).split(" ").forEach((w) => { if (EMPAQUE.has(w)) enNombres.add(w); }));
    const freq = {};
    lista.forEach((p) => new Set(norm(p.nombre).split(" ")).forEach((w) => { freq[w] = (freq[w] || 0) + 1; }));
    preparar.empaquesEnCatalogo = enNombres;
    return lista.map((p) => {
      const toks = norm(p.nombre).split(" ").filter(Boolean);
      const util = toks.filter((w) => !MEDIDA.test(w) && (!RELLENO.has(w) || enNombres.has(w)) && w.length > 1 && w !== "en" && w !== "de" && w !== "del");
      const u = util.length ? util : toks.filter((w) => !MEDIDA.test(w));
      /* palabra distintiva: la primera del nombre que no sea de las mas repetidas del catalogo ("leche" en "Leche Entera") */
      const ordenadas = u.map((w, i) => ({ w, i, f: freq[w] || 1 })).sort((a, b) => (a.f - b.f) || (a.i - b.i));
      const ident = u.filter((w) => !CALIFICATIVO.has(w));
      const nucleo = ident.length ? ident : u;     /* palabras que identifican al producto */
      return { p, toks, util: u, nucleo, ntok: toks.length };
    });
  }

  /* Puntaje de un fragmento contra un producto. Devuelve {s, cubre}: s de 0 a 1.
     cubre = cuantas palabras del FRAGMENTO se explican con el producto. Un producto solo se acepta si
     explica la parte esencial de lo dicho: asi "lentejas" no cae en "Refresco 2 L". */
  function puntuar(fragPalabras, prod) {
    if (!fragPalabras.length || !prod.util.length) return { s: 0, cubre: 0 };
    let suma = 0, hits = 0, exactas = 0;
    const usadas = new Set();
    for (const w of fragPalabras) {
      let mejor = 0, idx = -1;
      for (let k = 0; k < prod.util.length; k++) {
        if (usadas.has(k)) continue;
        const sc = parecido(w, prod.util[k]);
        if (sc > mejor) { mejor = sc; idx = k; }
      }
      if (mejor >= 0.7) { suma += mejor; hits++; usadas.add(idx); if (mejor >= 0.99 && !EMPAQUE_GLOBAL.has(w)) exactas++; }
    }
    /* palabras unidas por el reconocedor: "ponofresco" = pollo + fresco */
    /* Solo cuando la palabra dicha es UNA sola, el producto tiene 2+ palabras y los largos son casi iguales:
       asi "ponofresco" = "pollo fresco", pero "lentejas" nunca se confunde con "leche entera". */
    let unidaOk = false;
    if (hits < prod.util.length && fragPalabras.length === 1 && prod.util.length >= 2) {
      const unida = fonetica(fragPalabras[0]);
      const nom = fonetica(prod.util.join(""));
      if (unida.length >= 7 && Math.abs(unida.length - nom.length) <= 2 && dist(unida, nom, 2) <= 2) {
        suma = Math.max(suma, 0.8 * prod.util.length); hits = prod.util.length; unidaOk = true;
      }
    }
    let nucleoOk = false;
    for (const w of fragPalabras) { for (const nw of prod.nucleo) if (parecido(w, nw) >= 0.7) { nucleoOk = true; break; } if (nucleoOk) break; }
    if (unidaOk) nucleoOk = true;     /* "ponofresco": la palabra unida explica el nucleo */
    /* cobertura: que parte de lo que IDENTIFICA al producto quedo explicada. "detergente" basta para
       "Detergente en Polvo"; las palabras de relleno o los calificativos no se exigen. */
    let hitsNucleo = 0;
    const usadasN = new Set();
    for (const w of fragPalabras) for (let k = 0; k < prod.nucleo.length; k++) { if (usadasN.has(k)) continue; if (parecido(w, prod.nucleo[k]) >= 0.7) { hitsNucleo++; usadasN.add(k); break; } }
    const cobertura = Math.max(hits / prod.util.length, prod.nucleo.length ? hitsNucleo / prod.nucleo.length : 0);
    const pureza = fragPalabras.length ? hits / fragPalabras.length : 0;  /* que parte de lo dicho es ese producto */
    /* palabras de contenido dichas que el producto NO explica ("molida", "vino"): senal de que es otro producto */
    let sobran = 0;
    for (const w of fragPalabras) {
      if (EMPAQUE_GLOBAL.has(w) || w.length <= 2) continue;
      let explica = false;
      for (const u of prod.util) if (parecido(w, u) >= 0.7) { explica = true; break; }
      if (!explica) sobran++;
    }
    let s = (suma / prod.util.length) * (0.55 + 0.45 * pureza);
    /* una palabra dicha IDENTICA a una del nombre vale mas que un parecido de sonido: asi "sardinas"
       gana a "Sardinas en Lata" frente a un producto de nombre solo parecido */
    s += exactas * 0.12;
    return { s, cubre: cobertura, hits, nucleoOk, sobran };
  }

  /* Elige el mejor producto para un fragmento, o null si ninguno es convincente */
  function mejorProducto(fragPalabras, cat) {
    let best = null, bs = 0, empate = false;
    for (const pr of cat) {
      const r = puntuar(fragPalabras, pr);
      if (!r.hits) continue;
      /* con un producto de varias palabras ("arroz selecto") hace falta explicar lo esencial */
      const minCobertura = pr.util.length >= 2 ? 0.5 : 0.99;
      if (r.cubre < minCobertura) continue;
      /* si el producto tiene 2 o mas palabras, lo dicho debe explicar su palabra principal, no solo un adjetivo ("entera") */
      if (pr.util.length >= 2 && !r.nucleoOk) continue;
      /* si el pedido trae una palabra de contenido que el producto no explica, es probable que sea otro producto no registrado */
      if (r.sobran > 0 && r.cubre < 1) continue;
      if (r.s > bs + 0.001) { bs = r.s; best = pr; empate = false; }
      else if (Math.abs(r.s - bs) <= 0.001 && best) empate = true;
    }
    if (!best || bs < 0.45) return null;
    return { prod: best.p, score: bs, empate };
  }

  /* ---------- Segmentacion de la frase en pedidos ---------- */
  function normalizarTexto(texto) {
    let t = norm(texto);
    /* el reconocedor a veces escribe el monto con "$" o "RD$" */
    t = t.replace(/rd\s*\$?\s*(\d)/g, "rd $1").replace(/\$\s*(\d)/g, "rd $1");
    /* "r decide", "rd siente": el reconocedor rompe "rd cien" */
    t = t.replace(/\br\s+decide\b/g, "rd cien").replace(/\brd\s+siente\b/g, "rd cien").replace(/\brd\s+sien\b/g, "rd cien");
    /* "sin pesos" cuando se dijo "cien pesos": solo se corrige delante de "pesos" */
    t = t.replace(/\b(sin|siempre)\s+(pesos?|esos)\s+de\b/g, "cien pesos de");
    t = t.replace(/\bsiempre esos\b/g, "cien pesos");
    t = t.replace(/\bse senta\b/g, "sesenta").replace(/\bse tenta\b/g, "setenta").replace(/\bochen ta\b/g, "ochenta");
    t = t.replace(/\b(sete|bente|beinte|senta|yuna|dies)\b/g, (m) => VARIANTE_NUM[m] || m);
    /* "R de 200", "r d 200": el reconocedor parte "rd" */
    t = t.replace(/\br\s+de\s+(\d)/g, "rd $1").replace(/\br\s+d\s+(\d)/g, "rd $1");
    /* un punto pegado a una cifra de cantidad ("4. malta") no es decimal */
    t = t.replace(/\b(\d+)\.(?=\s+[a-z])/g, "$1");
    /* abreviaturas y variantes de "libra" */
    t = t.replace(/\blib(?:re|res|ro|ros)\b/g, (m) => (/s$/.test(m) ? "libras" : "libra"));
    t = t.replace(/\blbs?\b/g, "libras");
    return t.replace(/\s+/g, " ").trim();
  }

  const SEPARADORES = /\s*(?:,|;|\n|\bademas\b|\btambien\b|\by tambien\b|\by ademas\b)\s*/;

  /* Cantidad de un trozo suelto ("dos libras", "media libra", "tres cuartas"), sin producto. */
  function baseDe(s) {
    if (!s) return 0;
    if (s.fraccion !== null && s.fraccion !== undefined) {
      if (s.sumaFraccion) return (s.cant === null || s.cant === undefined ? 1 : s.cant) + s.fraccion;
      return s.fraccion * (s.cant !== null && s.cant !== undefined && s.cant > 1 ? s.cant : 1);
    }
    return s.cant === null || s.cant === undefined ? 0 : s.cant;
  }

  /* Interpreta UN fragmento ya aislado. Devuelve {pid..., cant} o {falta: texto} */
  function interpretarFragmento(frag, cat, alias, porPid, previa) {
    const tk = frag.split(" ").filter(Boolean);
    let cant = null, monto = null, precioDicho = null, unidad = null, fraccion = null, sumaFraccion = false;
    const nombreTk = [];
    for (let i = 0; i < tk.length; i++) {
      const w = tk[i];
      /* fracciones: "media", "un cuarto", "tres cuartos", "una cuarta" */
      if (w === "tres" && (tk[i + 1] === "cuartos" || tk[i + 1] === "cuartas" || tk[i + 1] === "cuarta")) { fraccion = 0.75; i++; continue; }
      if (w in FRACCION) {
        /* "una media", "un cuarto": el articulo anterior no es una cantidad aparte */
        if (cant !== null && cant === 1 && (tk[i - 1] === "un" || tk[i - 1] === "una" || tk[i - 1] === "uno") && !sumaFraccion) cant = null;
        fraccion = FRACCION[w]; continue;
      }
      /* "libra y media", "2 y media", "una libra y cuarto": la fraccion se SUMA a la cantidad */
      if (w === "y" && (tk[i + 1] === "media" || tk[i + 1] === "medio")) { fraccion = 0.5; sumaFraccion = true; if (cant === null) cant = 1; i++; continue; }
      if (w === "y" && (tk[i + 1] === "cuarto" || tk[i + 1] === "cuarta")) { fraccion = 0.25; sumaFraccion = true; if (cant === null) cant = 1; i++; continue; }
      if (w === "y" && tk[i + 1] === "tres" && (tk[i + 2] === "cuartos" || tk[i + 2] === "cuartas" || tk[i + 2] === "cuarta")) { fraccion = 0.75; sumaFraccion = true; if (cant === null) cant = 1; i += 2; continue; }

      const num = leerNumero(tk, i);
      if (num) {
        const sig = tk[i + num.n], sig2 = tk[i + num.n + 1], antes = tk[i - 1];
        if (sig === "pesos" || sig === "peso") {
          /* "a 40 pesos la libra" = precio unitario; "40 pesos de arroz" = monto */
          const esPrecio = antes === "a" && (sig2 === "la" || sig2 === "el" || sig2 === "cada" || sig2 === "libra" || sig2 === "unidad" || cant !== null);
          if (esPrecio) precioDicho = num.valor; else monto = num.valor;
          i += num.n; continue;
        }
        if (antes === "rd") { monto = num.valor; i += num.n - 1; continue; }
        if (cant === null || nombreTk.length === 0) cant = num.valor;
        i += num.n - 1; continue;
      }
      if (w === "rd" || w === "pesos" || w === "peso" || w === "valor") continue;
      if (w === "docena" || w === "docenas") { unidad = "docena"; continue; }
      if (w === "libra" || w === "libras") { unidad = unidad || "libra"; continue; }
      if (w === "onza" || w === "onzas" || w === "oz") { unidad = "onza"; continue; }
      nombreTk.push(w);
    }

    const enCat = preparar.empaquesEnCatalogo || new Set();
    const palabras = nombreTk.filter((w) => (!RELLENO.has(w) || enCat.has(w)) && w.length > 1);
    /* Trozo sin nombre de producto: puede ser una cantidad dicha aparte ("dos libras" en
       "dos libras y tres cuartas de arroz"). Se devuelve para sumarla al pedido que sigue. */
    if (!palabras.length) return { falta: null, suelta: { cant, fraccion, sumaFraccion, unidad, monto } };
    /* Memoria del negocio: si el comerciante ya enseno que esta frase es este producto, manda.
       Va antes que el parecido de sonido porque es su propia palabra, no una adivinanza. */
    let p = null, score = 0;
    if (alias && porPid && porPid.size) {
      const clave = palabras.join(" ");
      let ent = alias[clave];
      if (!ent) {
        /* por si la frase guardada trae palabras de relleno ("arroz del bueno"): se compara sin ellas */
        for (const k in alias) {
          const kk = k.split(" ").filter((w) => !RELLENO.has(w) && w.length > 1).join(" ");
          if (kk && kk === clave) { ent = alias[k]; break; }
        }
      }
      const pp = ent && porPid.get(typeof ent === "object" ? ent.pid : ent);
      if (pp) { p = pp; score = 1; }
    }
    if (!p) {
      const m = mejorProducto(palabras, cat);
      if (!m) return { falta: palabras.join(" ") };
      p = m.prod; score = m.score;
    }
    const precio = Number(p.precio) || 0;
    const porPeso = /libra|lb/i.test(String(p.unidad || ""));

    let q;
    if (monto !== null && monto > 0) {
      if (!(precio > 0)) return { falta: p.nombre + " (sin precio en el catalogo)" };
      q = monto / precio;
    } else {
      /* cantidad base: N + fraccion si se dijo "N y media"; solo la fraccion si se dijo "media" / "un cuarto" */
      let base;
      if (fraccion !== null) base = sumaFraccion ? (cant === null ? 1 : cant) + fraccion : fraccion * (cant !== null && cant > 1 ? cant : 1);
      else base = cant === null ? 1 : cant;
      /* Cantidad que venia dicha aparte, antes de nombrar el producto:
         "dos libras y tres cuartas de arroz campo" = 2 + 0.75, no 0.75. */
      if (previa) {
        const pb = baseDe(previa);
        /* Solo se suma si este pedido no trae su propio conteo ("dos libras y tres cuartas de arroz").
           Si trae un conteo entero ("dos libras y un queso"), la cantidad suelta no era de este producto. */
        if (cant === null) base = (fraccion === null ? pb : pb + base);
        if (!unidad && previa.unidad) unidad = previa.unidad;
      }
      if (unidad === "docena") q = base * DOCENA;
      else if (unidad === "onza") q = porPeso ? base / ONZAS_POR_LIBRA : base;
      else q = base;
    }
    q = Math.round(q * 100) / 100;
    if (!(q > 0)) q = 1;
    return { pid: p.pid, nombre: p.nombre, precio: p.precio, unidad: p.unidad, cant: q, score: score, precioDicho };
  }

  /* Corta la frase en pedidos: separadores claros y "y" cuando empieza una cantidad o un producto nuevo */
  function cortar(t, cat) {
    const primeras = [...new Set(cat.map((c) => c.util[0]).filter((w) => w && w.length > 2))];
    let s = t;
    /* "libra y media", "2 y media", "una libra y cuarto" completan una cantidad: se protegen */
    s = s.replace(/\b(libra|libras|docena|docenas|\d+|un|una|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)\s+y\s+(?:un|una|uno)?\s*(media|medio|cuarto|cuarta|tres cuartos|tres cuartas)\b/g, "$1 \u0001 $2");
    /* "y" + cantidad  => corta ("arroz y 2 huevos") */
    const nums = Object.keys(UNI).concat(Object.keys(DEC), Object.keys(CEN)).join("|");
    s = s.replace(new RegExp("\\s+y\\s+(?=(?:\\d|" + nums + "|media|medio|cuarto|una)\\b)", "g"), ", ");
    /* "y" + monto => corta ("40 pesos de arroz y 20 pesos de sal"): el monto empieza por una cifra o numero */
    s = s.replace(new RegExp("\\s+y\\s+(?=(?:\\d+|" + nums + ")\\s+pesos?\\b)", "g"), ", ");
    /* "y" + producto del catalogo => corta ("arroz y azucar") */
    if (primeras.length) s = s.replace(new RegExp("\\s+y\\s+(?=(?:" + primeras.join("|") + ")\\b)", "g"), ", ");
    /* Sin comas (el reconocedor las omite): una cantidad nueva despues de haber nombrado un producto empieza otro pedido.
       "habichuelas rojas media libra de queso" -> "habichuelas rojas", "media libra de queso". */
    const hijos = [];
    for (const parte of s.split(SEPARADORES)) {
      const tk = parte.split(" ").filter(Boolean);
      let ini = 0, vioProducto = false;
      for (let i = 0; i < tk.length; i++) {
        const w = tk[i];
        const esCant = w === "media" || w === "medio" || w === "cuarto" || w === "cuarta" || esNum(w);
        const previoEsDe = tk[i - 1] === "de" || tk[i - 1] === "y" || tk[i - 1] === "a" || tk[i - 1] === "rd" || tk[i - 1] === "valor";
        if (esCant && vioProducto && !previoEsDe && i > ini) {
          /* solo corta si lo anterior contiene una palabra de contenido (no unidad ni numero) */
          hijos.push(tk.slice(ini, i).join(" ")); ini = i; vioProducto = false;
        }
        if (!esCant && !RELLENO.has(w) && !EMPAQUE_GLOBAL.has(w) && w !== "pesos" && w !== "peso" && w.length > 2) vioProducto = true;
      }
      hijos.push(tk.slice(ini).join(" "));
    }
    return hijos.map((x) => x.replace(/\u0001/g, "y").trim()).filter(Boolean);
  }

  /* ---------- API ---------- */
  /* Diminutivos del habla dominicana (huevitos, platanito, pancito): se quitan SOLO si lo que queda
     coincide con una palabra del catalogo. Asi "sopita" (que es parte del nombre) no se daña. */
  function sinDiminutivos(t, cat) {
    const vocab = new Set(); cat.forEach((c) => c.toks.forEach((w) => vocab.add(w)));
    return t.split(" ").map((w) => {
      if (vocab.has(w)) return w;
      const m = w.match(/^([a-z]{3,})(ito|ita|itos|itas)$/);
      if (!m) return w;
      const plural = /s$/.test(w), base = m[1];
      /* se prueba la forma plural Y la singular: "maltitas" -> "maltas" o "malta" */
      const cands = [base + "o", base + "a", base + "e", base, base + "os", base + "as", base + "es"];
      for (const c of cands) if (vocab.has(c)) return c;
      return w;
    }).join(" ");
  }

  function interpretar(texto, productos, opciones) {
    const cat = preparar(productos);
    const t = sinDiminutivos(normalizarTexto(texto), cat);
    const lines = [], missing = [];
    /* Memoria privada del negocio (opcional): frases que el comerciante ya confirmo. */
    const alias = (opciones && opciones.alias) || null;
    const porPid = new Map();
    if (alias) (productos || []).forEach((p) => { if (p && p.activo !== false && p.pid) porPid.set(p.pid, p); });
    const piezas = cortar(t, cat);
    let previa = null;                 /* cantidad dicha antes de nombrar el producto */
    for (const frag of piezas) {
      const r = interpretarFragmento(frag, cat, alias, porPid, previa);
      if (r.falta === null) {
        if (r.suelta && (r.suelta.cant !== null || r.suelta.fraccion !== null || r.suelta.monto !== null)) previa = r.suelta;
        continue;
      }
      if (r.falta !== undefined) { previa = null; if (r.falta) missing.push(r.falta); continue; }
      previa = null;
      /* misma pieza repetida: se suma */
      const ya = lines.find((l) => l.pid === r.pid);
      if (ya) ya.cant = Math.round((ya.cant + r.cant) * 100) / 100;
      else lines.push({ pid: r.pid, nombre: r.nombre, precio: r.precio, unidad: r.unidad, cant: r.cant });
    }
    /* Cantidad suelta al final ("arroz campo y dos libras"): se suma al ultimo pedido
       solo si es del mismo tipo (peso con peso, unidad con unidad). */
    if (previa && lines.length) {
      const ult = lines[lines.length - 1];
      const porPeso = /libra|lb/i.test(String(ult.unidad || ""));
      const u = previa.unidad;
      const suma = baseDe(previa);
      /* solo con una unidad dicha en voz alta ("y dos libras"); "media" suelto no dice de que es */
      if (suma > 0 && u && ((porPeso && u === "libra") || (!porPeso && u === "unidad"))) ult.cant = Math.round((ult.cant + suma) * 100) / 100;
    }
    return { lines, missing };
  }

  global.PPInterprete = { interpretar, fonetica, normalizarTexto, leerNumero, parecido, preparar };
})(typeof window !== "undefined" ? window : globalThis);
