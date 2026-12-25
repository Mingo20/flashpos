/* FácilPOS · dominio oficial.
   - /landing   -> página comercial (archivos estáticos de este proyecto)
   - /api/auth  -> cuentas, sesiones y recuperación (KV, Deno-style Web Crypto)
   - resto      -> la aplicación, servida desde este proyecto (app/); el origen
                   produpos.pages.dev queda solo como respaldo si falta un archivo.
   Nota: "FlashPOS Comprobantes" es la carpeta real en el Drive del comerciante
   y NO se renombra, para que el respaldo existente siga encontrándose. */

const ORIGEN = 'https://produpos.pages.dev';

const VIEJO = 'FlashPOS';
const NUEVO = 'F\u00E1cilPOS';
const PROTEGIDO = 'FlashPOS Comprobantes';
const SALVAVIDAS = '\u0000CARPETA_DRIVE\u0000';

const TIPOS = /text\/html|javascript|ecmascript|application\/json|text\/css|webmanifest|text\/plain/i;

function rebautizar(texto) {
  if (texto.indexOf(VIEJO) === -1) return texto;
  return texto.split(PROTEGIDO).join(SALVAVIDAS)
    .split(VIEJO).join(NUEVO)
    .split(SALVAVIDAS).join(PROTEGIDO);
}

/* =====================  CUENTAS  ===================== */

const ITER = 100000;
const DIAS_SESION = 30;
const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function jd(datos, estado = 200) {
  return new Response(JSON.stringify(datos), {
    status: estado,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

function b64(bytes) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

function desdeB64(t) {
  const bin = atob(t);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function azar(n = 24) {
  return b64(crypto.getRandomValues(new Uint8Array(n)));
}

async function sha256(t) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return b64(new Uint8Array(h));
}

async function hashClave(clave, sal) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(clave), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: desdeB64(sal), iterations: ITER, hash: 'SHA-256' },
    key, 256,
  );
  return b64(new Uint8Array(bits));
}

function iguales(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let dif = 0;
  for (let i = 0; i < a.length; i++) dif |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return dif === 0;
}

function normalizarWa(v) {
  return String(v ?? '').replace(/\D/g, '');
}

function codigoLegible() {
  const b = crypto.getRandomValues(new Uint8Array(8));
  let s = '';
  for (const x of b) s += ALFABETO[x % ALFABETO.length];
  return s.slice(0, 4) + '-' + s.slice(4);
}

function empresaNueva() {
  return 'emp_' + b64(crypto.getRandomValues(new Uint8Array(9))).replace(/[^A-Za-z0-9]/g, '');
}

function validarClave(clave) {
  const c = String(clave ?? '');
  if (c.length < 6) return 'La clave debe tener al menos 6 caracteres.';
  if (c.length > 72) return 'La clave es demasiado larga.';
  return '';
}

function publica(c) {
  return { id: c.id, nombre: c.nombre, whatsapp: c.whatsapp, empresa_id: c.empresa_id, rol: c.rol };
}

async function abrirSesion(kv, cuenta) {
  const token = azar(32);
  const expira = new Date(Date.now() + DIAS_SESION * 86400000).toISOString();
  await kv.put('sesion:' + await sha256(token), JSON.stringify({
    cuenta_id: cuenta.id, whatsapp: cuenta.whatsapp, empresa_id: cuenta.empresa_id,
    rol: cuenta.rol, expira,
  }), { expirationTtl: DIAS_SESION * 86400 });
  cuenta.ultimo_acceso = new Date().toISOString();
  await kv.put('cuenta:' + cuenta.whatsapp, JSON.stringify(cuenta));
  return { token, expira };
}

async function sesionValida(kv, token) {
  if (!token) return null;
  const crudo = await kv.get('sesion:' + await sha256(String(token)));
  if (!crudo) return null;
  const s = JSON.parse(crudo);
  if (new Date(s.expira).getTime() < Date.now()) return null;
  return s;
}

async function manejarAuth(request, env) {
  const kv = env.FACILPOS_KV;
  if (!kv) return jd({ ok: false, error: 'Almacenamiento no disponible.' }, 503);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204 });
  if (request.method !== 'POST') return jd({ ok: false, error: 'Método no permitido.' }, 405);

  let cuerpo = {};
  try { cuerpo = await request.json(); } catch { return jd({ ok: false, error: 'Cuerpo inválido.' }, 400); }
  const accion = String(cuerpo.accion || '');

  /* ---- registro ---- */
  if (accion === 'registro') {
    const nombre = String(cuerpo.nombre ?? '').trim();
    const whatsapp = normalizarWa(cuerpo.whatsapp);
    const clave = String(cuerpo.clave ?? '');
    if (nombre.length < 2) return jd({ ok: false, error: 'Escribe tu nombre.' }, 400);
    if (whatsapp.length < 10 || whatsapp.length > 15) return jd({ ok: false, error: 'El número de WhatsApp no es válido.' }, 400);
    const mal = validarClave(clave);
    if (mal) return jd({ ok: false, error: mal }, 400);
    if (await kv.get('cuenta:' + whatsapp)) return jd({ ok: false, error: 'Ese WhatsApp ya tiene una cuenta. Inicia sesión.' }, 409);

    const sal = azar(16);
    const codigo = codigoLegible();
    const cuenta = {
      id: 'cta_' + azar(9).replace(/[^A-Za-z0-9]/g, ''),
      nombre, whatsapp,
      clave_hash: await hashClave(clave, sal), clave_salt: sal,
      rec_hash: await sha256(codigo),
      empresa_id: empresaNueva(), rol: 'dueno', activo: true,
      creado: new Date().toISOString(),
    };
    await kv.put('cuenta:' + whatsapp, JSON.stringify(cuenta));
    const ses = await abrirSesion(kv, cuenta);
    return jd({ ok: true, ...ses, cuenta: publica(cuenta), codigoRecuperacion: codigo });
  }

  /* ---- entrar ---- */
  if (accion === 'entrar') {
    const whatsapp = normalizarWa(cuerpo.whatsapp);
    const clave = String(cuerpo.clave ?? '');
    const crudo = await kv.get('cuenta:' + whatsapp);
    if (!crudo) return jd({ ok: false, error: 'No hay cuenta con ese WhatsApp.' }, 404);
    const cuenta = JSON.parse(crudo);
    if (cuenta.activo === false) return jd({ ok: false, error: 'La cuenta está desactivada.' }, 403);
    if (!iguales(await hashClave(clave, cuenta.clave_salt), cuenta.clave_hash)) {
      return jd({ ok: false, error: 'La clave no es correcta.' }, 401);
    }
    const ses = await abrirSesion(kv, cuenta);
    return jd({ ok: true, ...ses, cuenta: publica(cuenta) });
  }

  /* ---- recuperar con código ---- */
  if (accion === 'recuperar') {
    const whatsapp = normalizarWa(cuerpo.whatsapp);
    const codigo = String(cuerpo.codigo ?? '').trim().toUpperCase();
    const nueva = String(cuerpo.clave ?? '');
    const mal = validarClave(nueva);
    if (mal) return jd({ ok: false, error: mal }, 400);
    const crudo = await kv.get('cuenta:' + whatsapp);
    if (!crudo) return jd({ ok: false, error: 'No hay cuenta con ese WhatsApp.' }, 404);
    const cuenta = JSON.parse(crudo);
    if (!iguales(await sha256(codigo), cuenta.rec_hash || '')) {
      return jd({ ok: false, error: 'El código de recuperación no es válido.' }, 401);
    }
    const sal = azar(16);
    const nuevoCodigo = codigoLegible();
    cuenta.clave_salt = sal;
    cuenta.clave_hash = await hashClave(nueva, sal);
    cuenta.rec_hash = await sha256(nuevoCodigo);
    await kv.put('cuenta:' + whatsapp, JSON.stringify(cuenta));
    const ses = await abrirSesion(kv, cuenta);
    return jd({ ok: true, ...ses, cuenta: publica(cuenta), codigoRecuperacion: nuevoCodigo });
  }

  /* ---- cajero con invitación ---- */
  if (accion === 'cajero') {
    const whatsapp = normalizarWa(cuerpo.whatsapp);
    const nombre = String(cuerpo.nombre ?? '').trim() || 'Cajero';
    const clave = String(cuerpo.clave ?? '');
    const codigo = String(cuerpo.invitacion ?? '').trim().toUpperCase();
    if (whatsapp.length < 10 || whatsapp.length > 15) return jd({ ok: false, error: 'El número de WhatsApp no es válido.' }, 400);
    const mal = validarClave(clave);
    if (mal) return jd({ ok: false, error: mal }, 400);
    const invCrudo = await kv.get('inv:' + await sha256(codigo));
    if (!invCrudo) return jd({ ok: false, error: 'El código de invitación no es válido.' }, 404);
    const inv = JSON.parse(invCrudo);
    if (inv.usada) return jd({ ok: false, error: 'Ese código ya fue usado.' }, 409);
    if (inv.expira && new Date(inv.expira).getTime() < Date.now()) return jd({ ok: false, error: 'Ese código ya venció.' }, 410);
    if (await kv.get('cuenta:' + whatsapp)) return jd({ ok: false, error: 'Ese WhatsApp ya tiene una cuenta.' }, 409);

    const sal = azar(16);
    const cuenta = {
      id: 'cta_' + azar(9).replace(/[^A-Za-z0-9]/g, ''),
      nombre, whatsapp,
      clave_hash: await hashClave(clave, sal), clave_salt: sal,
      rec_hash: '',
      empresa_id: inv.empresa_id, rol: 'cajero', activo: true,
      creado: new Date().toISOString(),
    };
    await kv.put('cuenta:' + whatsapp, JSON.stringify(cuenta));
    inv.usada = true;
    await kv.put('inv:' + await sha256(codigo), JSON.stringify(inv));
    const ses = await abrirSesion(kv, cuenta);
    return jd({ ok: true, ...ses, cuenta: publica(cuenta) });
  }

  /* ---- invitar (solo dueño) ---- */
  if (accion === 'invitar') {
    const s = await sesionValida(kv, cuerpo.token);
    if (!s) return jd({ ok: false, error: 'Sesión vencida.' }, 401);
    if (s.rol !== 'dueno') return jd({ ok: false, error: 'Solo el dueño invita.' }, 403);
    const codigo = codigoLegible();
    const expira = new Date(Date.now() + 7 * 86400000).toISOString();
    await kv.put('inv:' + await sha256(codigo), JSON.stringify({
      empresa_id: s.empresa_id, rol: 'cajero', usada: false, expira, creada_por: s.cuenta_id,
    }), { expirationTtl: 7 * 86400 });
    return jd({ ok: true, invitacion: codigo, expira_dias: 7 });
  }

  /* ---- validar sesión ---- */
  if (accion === 'sesion') {
    const s = await sesionValida(kv, cuerpo.token);
    if (!s) return jd({ ok: false, error: 'Sesión vencida.' }, 401);
    const crudo = s.whatsapp ? await kv.get('cuenta:' + s.whatsapp) : null;
    const cuenta = crudo ? JSON.parse(crudo) : null;
    if (!cuenta || cuenta.activo === false) return jd({ ok: false, error: 'Cuenta no disponible.' }, 401);
    return jd({ ok: true, cuenta: publica(cuenta), expira: s.expira });
  }

  /* ---- salir ---- */
  if (accion === 'salir') {
    if (cuerpo.token) await kv.delete('sesion:' + await sha256(String(cuerpo.token)));
    return jd({ ok: true });
  }

  return jd({ ok: false, error: 'Acción desconocida.' }, 400);
}

/* =====================  SERVIDOR  ===================== */

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const ruta = url.pathname;

    if (ruta === '/api/auth') {
      try { return await manejarAuth(request, env); }
      catch (e) { return jd({ ok: false, error: 'Error del servidor: ' + String(e?.message || e) }, 500); }
    }

    if (ruta === '/landing') return Response.redirect(url.origin + '/landing/', 301);
    if (ruta.startsWith('/landing/')) return env.ASSETS.fetch(request);

    /* la app se sirve desde este proyecto */
    if (request.method === 'GET' || request.method === 'HEAD') {
      const interno = ruta === '/' ? '/app/index.html' : '/app' + ruta;
      const r = await env.ASSETS.fetch(new Request(url.origin + interno, { method: request.method }));
      if (r.status === 200) {
        const h = new Headers(r.headers);
        h.set('x-facilpos', 'local');
        if (/\.(html)$/i.test(interno) || interno === '/app/index.html') {
          h.set('cache-control', 'public, max-age=0, must-revalidate');
        }
        return new Response(r.body, { status: 200, headers: h });
      }
    }

    /* respaldo: el origen */
    const cabeceras = new Headers(request.headers);
    cabeceras.set('host', 'produpos.pages.dev');
    cabeceras.delete('cf-connecting-ip');
    const init = { method: request.method, headers: cabeceras, redirect: 'manual' };
    if (request.method !== 'GET' && request.method !== 'HEAD') init.body = request.body;

    const r = await fetch(ORIGEN + ruta + url.search, init);
    const tipo = r.headers.get('content-type') || '';
    const salida = new Headers(r.headers);
    salida.set('x-facilpos', '1');

    if (!TIPOS.test(tipo) || r.status !== 200) {
      return new Response(r.body, { status: r.status, statusText: r.statusText, headers: salida });
    }

    const texto = await r.text();
    const nuevo = rebautizar(texto);
    salida.delete('content-length');
    salida.delete('content-encoding');
    return new Response(nuevo, { status: r.status, headers: salida });
  },
};
