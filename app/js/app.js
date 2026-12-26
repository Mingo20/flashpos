/* ProduPOS: interfaz. Lee siempre del espejo local; la red solo sincroniza. */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const S = window.PPStore, db = () => S.db;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (n) => "RD$" + Math.round(Number(n) || 0).toLocaleString("es-DO");
  const money2 = (n) => "RD$" + (Number(n) || 0).toLocaleString("es-DO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const num = (n) => (Math.round(n * 100) / 100).toString();

  /* Las ventas pueden venir con las lineas como lista o como texto JSON (al bajar de la nube). */
  function lineasDe(s) {
    let L = s && s.lineas;
    if (typeof L === "string") { try { L = JSON.parse(L); } catch (_) { L = []; } }
    return Array.isArray(L) ? L : [];
  }

  const I = {
    shield: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v6c0 4.4-3 7.6-7 9-4-1.4-7-4.6-7-9V6l7-3z"/><path d="M9 12l2 2 4-4"/></svg>',
    bell: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10.3 20a1.9 1.9 0 0 0 3.4 0"/></svg>',
    alert: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5L2.8 19.5h18.4L12 3.5z"/><path d="M12 9.5v4.2"/><circle cx="12" cy="16.6" r=".9" fill="currentColor" stroke="none"/></svg>',
    histo: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1"/><path d="M3.5 4.5v4.4h4.4"/><path d="M12 7.5V12l3 2"/></svg>',
    bolsaVenta: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 8h13l-1 12h-11l-1-12z"/><path d="M9 10.5V7a3 3 0 0 1 6 0v3.5"/></svg>',
    todas: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
    menu: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h16M4 12h11M4 17h16"/></svg>',
    search: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
    list: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/></svg>',
    logout: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 8l4 4-4 4"/><path d="M14 12H3"/></svg>',
    plus: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    mic: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    pausa: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1.500"/><rect x="14" y="5" width="4" height="14" rx="1.500"/></svg>',
    seguir: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M8 5.500v13a1 1 0 0 0 1.500.860l10.500-6.500a1 1 0 0 0 0-1.720L9.500 4.640A1 1 0 0 0 8 5.500z"/></svg>',
    trash: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>',
    lock: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    trashAnim: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 7.5l.85 11.6A2 2 0 0 0 9.34 21h5.32a2 2 0 0 0 1.99-1.9l.85-11.6"/><g class="tapa"><path d="M4.4 7.2h15.2"/><path d="M9.4 7.2V4.9h5.2v2.3"/></g></svg>',
    lockAnim: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10.6" width="14" height="9.4" rx="2.6"/><path class="arco" d="M8.2 10.6V7.9a3.8 3.8 0 0 1 7.6 0v2.7"/></svg>',
    share: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3"/><path d="M8.5 6.5 12 3l3.5 3.5"/><path d="M6 11H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-1"/></svg>',
    eraser: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7.4 21h12.4"/><path d="M17.4 3.6 20.6 6.8a1.7 1.7 0 0 1 0 2.4l-8.5 8.5a1.7 1.7 0 0 1-2.4 0l-3.2-3.2a1.7 1.7 0 0 1 0-2.4z"/><path d="M9.7 6.2 16 12.5"/></svg>',
    sendarrow: '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M3.4 20.4 21 12 3.4 3.6 3.4 10l12 2-12 2z"/></svg>',
    bag: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8h12l1 12H5L6 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
    x: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    xDown: '<svg class="chev-down" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9.5l6 6 6-6"/></svg>',
    back: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
    spark: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"/><path d="M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2z"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/></svg>',
    box: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z"/><path d="M4 7.5L12 12l8-4.5M12 12v9"/></svg>',
    back: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 19l-7-7 7-7"/></svg>',
    compass: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5 13.6 13.6 8.5 15.5 10.4 10.4z"/></svg>',
    stop: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="3"/></svg>',
    filtro: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16"/><path d="M7 12h10"/><path d="M10 18h4"/></svg>',
    chev: '<svg class="chev" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
    down: '<svg class="chev" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
    ticket: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3v2h6V3M9 10h6M9 14h6"/></svg>',
    bike: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="17" r="3.2"/><circle cx="18" cy="17" r="3.2"/><path d="M6 17l4-8h5l3 8M10 9l-1-3h3"/></svg>',
    book: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5.5C5 4 8.500 4 12 6c3.500-2 7-2 10-.5V19c-3-1.500-6.500-1.500-10.500.500C8.500 17.500 5 17.500 2 19V5.500zM12 6v13.500"/></svg>',
    chart: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 21V10M12 21V3M19 21v-7"/></svg>',
    wa: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51l-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347M12.05 21.785h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413"/></svg>',
    mail: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>',
    globe: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg>',
    help: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.400-1 1-1 1.700M12 17h.01"/></svg>',
    bulb: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900c.6.500 1 1.200 1 2.100h5c0-.9.400-1.600 1-2.100A6 6 0 0 0 12 3z"/></svg>',
    bolt: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 3L5 14h6l-1 7 8-11h-6l1-7z"/></svg>',
    cart: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="20" r="1.500"/><circle cx="18" cy="20" r="1.500"/><path d="M2 3h3l2.500 12h11l2-8H6"/></svg>',
    users: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.500"/><path d="M2.500 20a6.500 6.500 0 0 1 13 0M16 4.500a3.500 3.500 0 0 1 0 7M18 14.500a6.500 6.500 0 0 1 3.500 5.500"/></svg>',
    cam: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 8h3l2-2h8l2 2h3v11H3z"/><circle cx="12" cy="13" r="3.2"/></svg>',
    image: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="18" height="15" rx="3"/><circle cx="8.6" cy="10" r="1.7"/><path d="M3.5 17.5l4.6-4.2a2 2 0 0 1 2.7 0l2.2 2 2.1-1.9a2 2 0 0 1 2.7 0l2.7 2.4"/></svg>',
    card: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="14" rx="2.500"/><path d="M3 10h18"/></svg>',
    truck: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6h11v10H2zM13 9h4l3 3v4h-7"/><circle cx="6.500" cy="18" r="1.800"/><circle cx="16.500" cy="18" r="1.800"/></svg>',
    server: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3.5" width="18" height="7" rx="2"/><rect x="3" y="13.5" width="18" height="7" rx="2"/><path d="M7 7h.01M7 17h.01"/></svg>',
    account: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20.5c1.2-3.6 4-5.4 7.5-5.4s6.3 1.8 7.5 5.4"/></svg>',
    gear: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.400 15a1.700 1.700 0 0 0 .3 1.800l.1.1a2 2 0 1 1-2.800 2.800l-.1-.1a1.700 1.700 0 0 0-1.800-.3 1.700 1.700 0 0 0-1 1.500V21a2 2 0 1 1-4 0v-.1a1.700 1.700 0 0 0-1.100-1.500 1.700 1.700 0 0 0-1.800.3l-.1.1a2 2 0 1 1-2.800-2.800l.1-.1a1.700 1.700 0 0 0 .3-1.800 1.700 1.700 0 0 0-1.500-1H3a2 2 0 1 1 0-4h.1a1.700 1.700 0 0 0 1.500-1.100 1.700 1.700 0 0 0-.3-1.800l-.1-.1a2 2 0 1 1 2.800-2.800l.1.1a1.700 1.700 0 0 0 1.800.3H9a1.700 1.700 0 0 0 1-1.500V3a2 2 0 1 1 4 0v.1a1.700 1.700 0 0 0 1 1.500 1.700 1.700 0 0 0 1.800-.3l.1-.1a2 2 0 1 1 2.800 2.800l-.1.1a1.700 1.700 0 0 0-.3 1.800V9a1.700 1.700 0 0 0 1.500 1H21a2 2 0 1 1 0 4h-.1a1.700 1.700 0 0 0-1.500 1z"/></svg>',
    flash: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4.5 13.5H11l-1 8.5 8.5-11.5H12z"/></svg>',
    pos: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10h16v8.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5z"/><path d="M7.5 10V6.5A2.5 2.5 0 0 1 10 4h4a2.5 2.5 0 0 1 2.5 2.5V10"/><path d="M8 13.5h3.5M8 16.5h8"/><circle cx="16.5" cy="13.8" r=".9"/></svg>',
    print: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9V3h12v6M6 18H4v-7h16v7h-2"/><rect x="6" y="14" width="12" height="7"/></svg>',
    clock: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    ok: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/></svg>',
    truck2: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 7h12v9H2zM14 10h4l3 3v3h-7"/><circle cx="6.5" cy="18" r="1.8"/><circle cx="17.5" cy="18" r="1.8"/></svg>',
    group: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.6"/><path d="M16.5 14.2A5 5 0 0 1 21.5 20"/></svg>',
    bagnav: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8h12l1 12H5L6 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
    checkdone_unused: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4.5" width="14" height="16.5" rx="2.6"/><path d="M9.5 4.5V3.4h5v1.1"/><path d="M9 12.6l2.2 2.2 4-4.2"/></svg>',
    items: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/></svg>',
    userplus: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="8" r="3.5"/><path d="M3 20a7 7 0 0 1 14 0M19 8v6M16 11h6"/></svg>',
    home: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10"/></svg>',
    order: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8h12l1 12H5L6 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
    edit: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/></svg>',
    wallet: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h13v4"/><rect x="3" y="7" width="18" height="13" rx="2"/><circle cx="16.5" cy="13.5" r="1.2"/></svg>',
    tag: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12V4h8l10 10-8 8L3 12z"/><circle cx="7.500" cy="8.500" r="1.200"/></svg>',
  };

  /* ---------- Estado de interfaz ---------- */
  let tab = "panel";
  let voice = { phase: "idle", text: "" };
  const cart = () => db().cart;

  function toast(msg, accion) {
    const t = $("#toast");
    clearTimeout(toast._t); t.onclick = null;
    /* Aviso con boton: se toca el aviso para actuar (por ejemplo, ensenar una palabra).
       El resto de los avisos sigue igual: solo texto y se va solo. */
    if (accion && accion.fn) {
      t.className = "toast accion";
      t.innerHTML = `<span>${esc(msg)}</span><button type="button">${esc(accion.texto || "Ver")}</button>`;
      const cerrar = () => { t.hidden = true; t.onclick = null; t.className = "toast"; t.innerHTML = ""; };
      t.onclick = () => { cerrar(); try { accion.fn(); } catch (_) {} };
      t.hidden = false;
      toast._t = setTimeout(cerrar, 6000);
      return;
    }
    t.className = "toast"; t.textContent = msg; t.hidden = false;
    toast._t = setTimeout(() => (t.hidden = true), 2600);
  }
  const rate = () => db().settings.itbisRate;
  const tot = () => S.totals(cart(), rate());

  /* ---------- Confirmacion tactil: solo vibracion ----------
     v150: sin sonido. No se crea ningun contexto de audio en ninguna parte de la app. */
  function beep() {}
  function vibrar(ms) { try { navigator.vibrate && navigator.vibrate(ms || 14); } catch (_) {} }
  /* toque normal: solo vibracion, sin sonido */
  function tap() {
    try { if (window.PPSound && window.PPSound.tock) { window.PPSound.tock(); vibrar(14); return; } } catch (_) {}
    beep(); vibrar(14);
  }
  /* confirmacion con vibracion fuerte al agregar al talonario */
  function tapFuerte() { beep(); try { navigator.vibrate && navigator.vibrate([55, 40, 90]); } catch (_) {} }

  /* ---------- Boton flotante (vive fuera del area con scroll: queda fijo) ---------- */
  function setFab(icon, onclick, label) {
    const f = $("#float"); if (!f) return;
    f.innerHTML = `<button class="fab" id="fabMain" aria-label="${label || ""}">${icon}</button>`;
    $("#fabMain").onclick = onclick;
  }
  function clearFab() { const f = $("#float"); if (f) f.innerHTML = ""; }

  /* ---------- Contacto por WhatsApp ---------- */
  function waLink(tel, txt) {
    const d = String(tel || "").replace(/\D/g, "");
    if (!d) return null;
    const num = d.length === 10 ? "1" + d : d;   /* RD: 809... se antepone el 1 */
    return "https://wa.me/" + num + (txt ? "?text=" + encodeURIComponent(txt) : "");
  }
  function chatear(tel, txt) {
    const u = waLink(tel, txt);
    if (!u) return toast("Ese contacto no tiene WhatsApp registrado");
    window.open(u, "_blank");
  }

  /* ---------- Tarjeta de producto (catalogo y agregar producto) ---------- */
  /* Imagenes del catalogo: las primeras tarjetas (las que se ven al abrir) cargan con prioridad alta y sin diferir;
     el resto se difiere hasta acercarse a la pantalla. Cada imagen tiene reintento automatico (ver reintentarImagenes). */
  let _fotoN = 0;
  function atrFoto() { return (_fotoN++ < 12) ? 'loading="eager" fetchpriority="high"' : 'loading="lazy" fetchpriority="auto"'; }
  function fotoDe(p) {
    if (p && p.img) return `<img src="${esc(p.img)}" alt="" ${atrFoto()} decoding="async" data-src="${esc(p.img)}">`;
    /* sin foto propia: la de su categoria, para que ninguna tarjeta quede vacia */
    const f = fotoCategoria(p && p.categoria) ||
      ((window.PPCatalogoDR && window.PPCatalogoDR.fotoCat) ? window.PPCatalogoDR.fotoCat(p && p.categoria) : "");
    if (f) return `<img src="${esc(f)}" alt="" ${atrFoto()} decoding="async" data-src="${esc(f)}">`;
    return `<img src="${imagenDeTipo(p)}" alt="" ${atrFoto()} decoding="async">`;
  }
  /* Ilustracion de respaldo por tipo de ítem: mismo estilo para todas, sin iconos genericos sueltos. */
  const TIPO_IMG = [
    [/corte|barba|peinad|peluquer|barber|cabello|tinte|color|keratina|secado/i, "belleza"],
    [/uña|unas|manicur|pedicur|pestañ|pestan|maquill|depil|cejas|facial|spa|masaje/i, "belleza"],
    [/tatu|piercing|tattoo/i, "tatuaje"],
    [/cafe|café|capuchino|latte|espresso|jugo|batida|smoothie|te |té /i, "cafe"],
    [/plato|comida|menu|menú|almuerzo|desayuno|cena|postre|sandwich|sándwich|pollo|arroz|pasta|ensalada|pizza|hamburg/i, "comida"],
    [/taller|mecanic|mecánic|repuesto|aceite|frenos|alineaci|llanta|bateria|batería|diagnost|mantenimiento|mano de obra|reparaci/i, "taller"],
    [/consulta|cita|procedimiento|estudio|terapia|salud|dental|laboratorio/i, "salud"]
  ];
  function imagenDeTipo(p) {
    const base = "img/tipos/";
    const txt = ((p && p.nombre) || "") + " " + ((p && p.categoria) || "");
    for (const [re, k] of TIPO_IMG) if (re.test(txt)) return base + k + ".svg";
    return base + (p && p.tipo === "servicio" ? "servicio" : "producto") + ".svg";
  }
  /* Reintento de imagenes que fallan (senal que se corta un instante): hasta 3 intentos con espera creciente.
     Un solo escuchador sobre el documento (el evento error no burbujea, por eso se usa captura). */
  (function () {
    document.addEventListener("error", (e) => {
      const im = e.target; if (!im || im.tagName !== "IMG" || !im.dataset || !im.dataset.src) return;
      const n = (+im.dataset.reint || 0) + 1; if (n > 3) { im.classList.add("sin-foto"); return; }
      im.dataset.reint = n;
      setTimeout(() => { im.src = im.dataset.src + (im.dataset.src.indexOf("?") < 0 ? "?r=" : "&r=") + n; }, 700 * n);
    }, true);
    /* al terminar de cargar, la imagen se muestra con un desvanecido suave */
    document.addEventListener("load", (e) => { const im = e.target; if (im && im.tagName === "IMG" && im.dataset && im.dataset.src) im.classList.add("listo"); }, true);
    /* imagenes que ya estaban en cache y terminaron antes de que existiera el escuchador, o que se crean ya completas */
    new MutationObserver((ms) => {
      for (const m of ms) for (const nd of m.addedNodes) {
        if (nd.nodeType !== 1) continue;
        const ims = nd.tagName === "IMG" ? [nd] : (nd.querySelectorAll ? nd.querySelectorAll("img[data-src]") : []);
        for (const im of ims) { if (im.complete && im.naturalWidth > 0) im.classList.add("listo"); }
      }
    }).observe(document.documentElement, { childList: true, subtree: true });
  })();

  /* Subtotal de la tarjeta en vivo: se recalcula con el talonario, no al reiniciar. */
  function refrescarSub(el) {
    try {
      const pid = el && el.dataset ? el.dataset.p : "";
      if (!pid) return;
      const ls = (cart().lines || []).filter((l) => l.pid === pid);
      const cant = ls.reduce((a, l) => a + (Number(l.cant) || 0), 0);
      const imp = ls.reduce((a, l) => a + (Number(l.cant) || 0) * (Number(l.precio) || 0), 0);
      let sb = el.querySelector(".sbadge");
      if (cant > 0) {
        if (!sb) { sb = document.createElement("i"); sb.className = "sbadge"; el.insertBefore(sb, el.firstChild); }
        sb.textContent = money(S.round2(imp));
      } else if (sb) sb.remove();
    } catch (_) {}
  }

  function pcard(p, extra) {
    return `<button class="pcard" data-p="${esc(p.pid)}" ${extra || ""}>
      <span class="ph">${fotoDe(p)}</span>
      <b class="nm">${esc(p.nombre)}</b>
      <span class="prow"><span class="pr">${money(p.precio)}</span><span class="un">${stockEtiqueta(p)}${esc(p.unidad || "unidad")}</span></span>
    </button>`;
  }

  /* Tarjeta del catalogo del panel: si el producto ya esta en el talonario se resalta
     y lleva un circulo con la cantidad elegida en la esquina superior derecha. */
  let _mapaTal = null, _mapaTalDe = null;
  function cantEnTalonario(pid) {
    const ls = cart().lines;
    /* mapa pid->cantidad: se rehace solo si cambio el talonario (antes: un find() por cada tarjeta) */
    let firma = ls.length + ":"; for (const l of ls) firma += l.pid + "=" + l.cant + ",";   /* incluye cada pid: nunca confunde dos talonarios distintos */
    if (!_mapaTal || _mapaTalDe !== firma) {
      _mapaTal = new Map();
      for (const l of ls) _mapaTal.set(l.pid, (_mapaTal.get(l.pid) || 0) + (Number(l.cant) || 0));
      _mapaTalDe = firma;
    }
    return _mapaTal.get(pid) || 0;
  }
  function pcardCS(p) {
    const cant = cantEnTalonario(p.pid);
    const sel = cant > 0;
    return `<button class="pcard${sel ? " sel" : ""}${p.tipo === "servicio" ? " es-servicio" : ""}" data-p="${esc(p.pid)}" aria-pressed="${sel ? "true" : "false"}">
      ${sel ? `<i class="sbadge">${money(cant * (Number(p.precio) || 0))}</i><i class="qbadge">${num(cant)}</i>` : ""}
      <span class="ph">${fotoDe(p)}</span>
      <b class="nm">${esc(p.nombre)}</b>
      <span class="prow"><span class="pr">${money(p.precio)}</span><span class="un">${stockEtiqueta(p)}${esc(p.unidad || "unidad")}</span></span>
    </button>`;
  }

  /* Existencias junto a la unidad, solo cuando el descuento de stock esta activo. */
  function stockEtiqueta(p) {
    try {
      if (p && p.tipo === "servicio") return "";            /* un servicio no maneja existencias */
      if (!stockVisible()) return "";                        /* visualizacion apagada: se oculta sin tocar el control */
      var cc = (typeof cart === "function" ? cart() : db().cart) || {};
      if (cc.stock === false) return "";
      var st = p.stock;
      if (typeof st === "string" && st.trim() !== "" && !isNaN(Number(st))) st = Number(st);
      if (typeof st !== "number" || !isFinite(st)) return "";
      return "(" + (Math.round(st * 100) / 100) + ") ";
    } catch (e) { return ""; }
  }
  /* ---------- Pantalla grande (PC horizontal) ---------- */
  const esPC = () => (window.PPVista ? window.PPVista.panorama() : window.matchMedia("(min-width:1024px)").matches);
  let panelQ = "";
  let panelCat = "";
  let panelHover = null;
  /* orden de toque en PC: el ultimo producto agregado va primero */
  const panelToque = new Map();
  const catPanel = () => (panelHover !== null ? panelHover : panelCat);

  /* ---------- Dock ---------- */
  /* Infraestructura vive en el menu lateral y en la barra del PC, no en la del
     telefono: ahi quedaba un rayo suelto debajo de Clientes. */
  const TABS = [["clientes", "Clientes", "group"], ["proveedores", "Suplidores", "truck2"], ["panel", "Talonario", "pos"], ["historial", "Tickets", "ticket"], ["catalogo", "Ítems", "items"]];
  function drawDock() {
    const d = $("#dock");
    try { if (localStorage.getItem("produpos.nav.mini") === "1") document.body.classList.add("nav-mini"); } catch (e) {}
    if (tab !== "panel") document.body.classList.remove("panel-view");
    if (tab !== "config") { document.body.classList.remove("config-view"); document.body.classList.remove("config-sub"); }
    if (tab !== "avisos") document.body.classList.remove("avisos-view");
    const pc = esPC();
    /* en el telefono el panel de venta usa su propia barra; en PC la navegacion vive a la izquierda */
    if (tab === "panel" && !pc) { d.classList.add("hide"); d.innerHTML = ""; document.body.classList.remove("has-dock"); return; }
    d.classList.remove("hide");
    document.body.classList.add("has-dock");
    const marca = pc ? `<div class="dock-brand"><b>FácilPOS</b><img src="img/logo-96.png" alt="FácilPOS"></div>` : "";
    const contraer = pc ? `<button class="dock-fold" id="dockFold" title="Contraer barra" aria-label="Contraer barra"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg><span>Contraer</span></button>` : "";
    /* Menu lateral agrupado por secciones desplegables (Cuenta vive dentro de Ajustes) */
    const GRUPOS = [
      { n: "Venta", items: [["panel", "Panel", "pos"], ["fiscal", "Fiscal", "shield"], ["analitica", "Analitica", "chart"]] },
      { n: "Gestión", items: [["clientes", "Clientes", "group"], ["proveedores", "Suplidores", "truck2"], ["historial", "Tickets", "ticket"]] },
      { n: "Ítems", items: [["catalogo", "Ítems", "items"]] },
      { n: "Sistema", items: [["drive", "Drive", "drive"], ["avisos", "Avisos", "bell"], ["soporte", "Soporte", "help"], ["config", "Ajustes", "gear"]] }
    ];
    const boton = (k, lb, ic) => k === "panel"
      ? `<button data-t="${k}" class="mid ${tab === k ? "on" : ""}" aria-label="${lb}" title="${lb}"><span class="orb">${I[ic]}</span>${pc ? "<small>Venta</small>" : ""}</button>`
      : `<button data-t="${k}" class="${tab === k ? "on" : ""}" aria-label="${lb}" title="${lb}">${I[ic]}<small>${lb}</small></button>`;
    /* En PC la barra va sin cabeceras de seccion: solo iconos y el nombre de cada enlace. */
    d.innerHTML = marca + (pc
      ? `<div class="dk-sub dk-plano">${GRUPOS.flatMap((g) => g.items).map(([k, lb, ic]) => boton(k, lb, ic)).join("")}</div>`
      : TABS.map(([k, lb, ic]) => boton(k, lb, ic)).join("") + `<button class="dock-salir" id="dockSalir" aria-label="Cerrar sesi\u00f3n" title="Cerrar sesi\u00f3n">${I.logout}<small>Salir</small></button>`) + contraer;
    $$("#dock button").forEach((b) => (b.onclick = () => {
      if (b.id === "dockSalir") { cerrarSesion(); return; }
      if (b.id === "dockFold") { const on = document.body.classList.toggle("nav-mini"); try { localStorage.setItem("produpos.nav.mini", on ? "1" : "0"); } catch (e) {} return; }
      /* cabecera de seccion: solo abre o cierra el grupo */
      if (!b.dataset.t) {
        const g = b.parentNode;
        if (g && g.classList.contains("dk-grupo")) {
          g.classList.toggle("abierto");
          b.setAttribute("aria-expanded", g.classList.contains("abierto") ? "true" : "false");
        }
        return;
      }
      /* el menu lateral no hace ruido */
      /* el icono central abre el panel de venta con una animacion breve */
      if (b.dataset.t === "panel" && window.animarTal) {
        if (tab === "panel") return;
        window.animarTal({ ms: 1000, titulo: "Panel de venta", texto: "Abriendo el talonario...", abrir: () => go("panel") });
        return;
      }
      go(b.dataset.t);
    }));
  }
  const TITULOS = { fiscal: "FACTURACION", rechazos: "RECHAZOS", certificacion: "CERTIFICACION DGII", cuenta: "CUENTA", panel: "PANEL", catalogo: "INVENTARIO", avisos: "NOTIFICACIONES", soporte: "SOPORTE", analitica: "ANALITICA", historial: "PEDIDOS", config: "AJUSTES", clientes: "CLIENTES", proveedores: "SUPLIDORES", drive: "DRIVE" };
  /* ----- Avisos de pagos a credito ----- */
  const DIAS = 86400000;
  function avisosPago() {
    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    const out = [];
    for (const s of db().sales || []) {
      if (s.metodo !== "credito" || s.pagada || !s.fecha_pago) continue;
      const f = new Date(String(s.fecha_pago) + "T00:00:00");
      if (isNaN(f)) continue;
      const dias = Math.round((f - hoy) / DIAS);
      if (dias > 2) continue;
      out.push({ clave: s.vid + ":" + (dias <= 0 ? "v" : "p"), tipo: dias <= 0 ? "vencido" : "proximo", dias, s });
    }
    return out.sort((a, b) => a.dias - b.dias);
  }
  /* Burbuja roja con el numero de avisos SIN LEER; desaparece al tocar la campana. */
  function sinLeer() {
    const leidos = ((db().avisos = db().avisos || { vistos: [] }).leidos = db().avisos.leidos || []);
    return avisosPago().filter((a) => !leidos.includes(a.clave));
  }
  function pintarBurbuja() {
    const dot = $("#bellDot");
    if (!dot) return;
    const n = sinLeer().length;
    dot.hidden = !n;
    dot.textContent = n > 9 ? "9+" : String(n || "");
    if (n) { dot.classList.remove("pop"); void dot.offsetWidth; dot.classList.add("pop"); }
  }
  function marcarLeidos() {
    const a = (db().avisos = db().avisos || { vistos: [] });
    a.leidos = a.leidos || [];
    for (const x of avisosPago()) if (!a.leidos.includes(x.clave)) a.leidos.push(x.clave);
    S.save(); pintarBurbuja();
  }
  /* suena y vibra solo cuando aparece un aviso nuevo */
  function revisarAvisos() {
    const av = avisosPago();
    const vista = (db().avisos = db().avisos || { vistos: [] });
    const nuevos = av.filter((a) => !vista.vistos.includes(a.clave));
    pintarBurbuja();
    if (!nuevos.length) return;
    for (const a of nuevos) vista.vistos.push(a.clave);
    S.save();
    /* aviso sonoro y vibracion de notificacion */
    try { beep(); setTimeout(() => beep(), 240); } catch (_) {}
    try { navigator.vibrate && navigator.vibrate([120, 70, 120, 70, 220]); } catch (_) {}
    toast(nuevos.length === 1
      ? (nuevos[0].tipo === "vencido" ? "Tienes un pago vencido" : "Un pago vence en 2 dias")
      : nuevos.length + " avisos de pago");
  }
  function renderAvisos() {
    document.body.classList.add("avisos-view");
    const av = avisosPago();
    const fila = (a) => {
      const s = a.s;
      const nombre = s.cliente || "Sin cliente";
      const fecha = new Date(String(s.fecha_pago) + "T00:00:00");
      const cuando = a.tipo === "vencido"
        ? (a.dias === 0 ? "Vence hoy" : "Vencido hace " + Math.abs(a.dias) + " dia" + (Math.abs(a.dias) === 1 ? "" : "s"))
        : (a.dias === 1 ? "Falta 1 dia" : "Faltan " + a.dias + " dias");
      return `<button class="aviso ${a.tipo}" data-v="${esc(s.vid)}">
        <span class="av-ic">${a.tipo === "vencido" ? I.clock : I.card}</span>
        <span class="av-tx"><b>${a.tipo === "vencido" ? "Pago vencido" : "Pago proximo a vencer"}</b>
          <span>${esc(nombre)} &middot; ${money(s.total)}</span>
          <span>${fecha.toLocaleDateString("es-DO")} &middot; ${cuando}</span></span>
        <span class="av-go">${I.chev}</span>
      </button>`;
    };
    let avFiltro = "";
    $("#view").innerHTML = `
      <div class="stickbar">
        <div class="searchrow">
          <div class="search">${I.search}<input id="avq" placeholder="Buscar notificación…" autocomplete="off"></div>
          <button class="fbtn" id="avf" aria-label="Filtrar notificaciones">${I.filtro}</button>
        </div>
        <div class="filtro-pop" id="avfp" hidden>
          <button class="fopt on" data-e="">Todos los estados ${I.check}</button>
          <button class="fopt" data-e="vencido">Vencidas ${I.check}</button>
          <button class="fopt" data-e="proximo">Por vencer ${I.check}</button>
        </div>
      </div>
      <div class="lista-scroll"><div id="avLista"></div></div>`;
    document.body.classList.add("barra-fija");
    const pinta = (q) => {
      const t = String(q || "").toLowerCase().trim();
      const lista = av.filter((a) => (!avFiltro || a.tipo === avFiltro) &&
        (!t || String(a.s.cliente || "sin cliente").toLowerCase().includes(t)))
        .slice().sort((x, y) => String(y.s.fecha_pago || "").localeCompare(String(x.s.fecha_pago || "")));
      $("#avLista").innerHTML = lista.length ? lista.map(fila).join("")
        : '<div class="card"><div class="cnt" style="text-align:center;padding:26px 10px">No hay notificaciones que coincidan.</div></div>';
      $$(".aviso", $("#avLista")).forEach((b) => (b.onclick = () => {
        const s = (db().sales || []).find((x) => x.vid === b.dataset.v);
        if (s) openDetalle(s);
      }));
    };
    pinta("");
    const inpA = $("#avq");
    if (inpA) inpA.oninput = () => pinta(inpA.value);
    const fb = $("#avf"), fp = $("#avfp");
    if (fb && fp) {
      fb.onclick = (e) => { e.stopPropagation(); fp.hidden = !fp.hidden; };
      $$("[data-e]", fp).forEach((b) => (b.onclick = () => {
        avFiltro = b.dataset.e || "";
        fb.classList.toggle("on", !!avFiltro);
        $$("[data-e]", fp).forEach((x) => x.classList.toggle("on", x === b));
        fp.hidden = true;
        pinta(inpA ? inpA.value : "");
      }));
    }
  }

  function go(t) {
    document.body.classList.remove("barra-fija");
    const cambio = t !== tab;
    tab = t;
    if (cambio && window.PPRuta) window.PPRuta.alIr(t);
    $("#title").textContent = "FácilPOS";   /* el encabezado ya no cambia con la pantalla */
    drawDock(); render(); $("#view").scrollTop = 0;
    if (cambio) {
      const v = $("#view"); v.classList.remove("vin"); void v.offsetWidth; v.classList.add("vin");
      /* la clase se quita al terminar: si no, cada redibujo reiniciaba la animacion (el "pestaneo") */
      clearTimeout(v._vt); v._vt = setTimeout(() => v.classList.remove("vin"), 420);
    }
  }

  /* ---------- Panel ---------- */
  let manual = false;
  function manualRow() {
    return `<div class="row man" id="mrow"><input class="nm" id="mnm" placeholder="Ítem" autocomplete="off" enterkeyhint="next"><input id="mq" inputmode="decimal" placeholder="Cant." value="1" enterkeyhint="next"><input id="mp" inputmode="decimal" placeholder="Precio" enterkeyhint="done"><span class="t" id="mt">RD$0</span></div>`;
  }
  /* La seccion manual tambien se elimina deslizandola a la izquierda, igual que un producto. */
  function bindSwipeManual() {
    const row = $("#mrow");
    if (!row) return;
    let x0 = 0, y0 = 0, dx = 0, activo = false, vertical = false;
    row.addEventListener("touchstart", (e) => {
      if (e.touches.length !== 1) return;
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; activo = true; vertical = false;
      row.classList.add("drag");
    }, { passive: true });
    row.addEventListener("touchmove", (e) => {
      if (!activo) return;
      const mx = e.touches[0].clientX - x0, my = e.touches[0].clientY - y0;
      if (!vertical && Math.abs(my) > Math.abs(mx) && Math.abs(my) > 12) {
        vertical = true; activo = false; row.classList.remove("drag");
        row.style.transform = ""; row.style.opacity = ""; return;
      }
      if (vertical) return;
      dx = Math.min(0, mx);
      if (dx > 0) { row.style.transform = ""; row.style.opacity = ""; return; }
      row.style.transform = `translateX(${dx}px)`;
      row.style.opacity = String(Math.max(0.3, 1 + dx / 220));
    }, { passive: true });
    const soltar = () => {
      if (!activo) return;
      activo = false; row.classList.remove("drag");
      if (dx < -70) {
        row.style.transition = "transform .18s ease, opacity .18s ease";
        row.style.transform = "translateX(-110%)"; row.style.opacity = "0";
        vibrar(26);
        setTimeout(() => { manual = false; render(); }, 190);
      } else { row.style.transform = ""; row.style.opacity = ""; }
      dx = 0;
    };
    row.addEventListener("touchend", soltar); row.addEventListener("touchcancel", soltar);
    /* con raton tambien se puede quitar */
    row.addEventListener("mousedown", (e) => {
      if (e.target.tagName === "INPUT") return;
      inicio: { x0 = e.clientX; dx = 0; activo = true; }
    });
    row.addEventListener("mousemove", (e) => { if (!activo) return; dx = Math.min(0, e.clientX - x0); if (dx < 0) row.style.transform = `translateX(${dx}px)`; });
    row.addEventListener("mouseup", () => { if (!activo) return; activo = false; if (dx < -70) { manual = false; render(); } else row.style.transform = ""; });
  }

  /* Guarda el producto escrito a mano: entra al talonario y, si no existe, al catalogo como disponible. */
  function commitManual() {
    const nom = ($("#mnm").value || "").trim();
    const q = parseFloat(String($("#mq").value).replace(",", ".")) || 0;
    const p = parseFloat(String($("#mp").value).replace(",", ".")) || 0;
    if (!nom && !($("#mp").value || "").trim()) { manual = false; render(); return; }
    if (!nom) { toast("Escribe el nombre del ítem"); $("#mnm").focus(); return; }
    if (!(q > 0)) { toast("Pon la cantidad"); $("#mq").focus(); return; }
    if (!(p >= 0) || !(($("#mp").value || "").trim())) { toast("Pon el precio"); $("#mp").focus(); return; }
    const key = window.PPVoice.norm(nom);
    let prod = db().products.find((x) => window.PPVoice.norm(x.nombre) === key);
    if (!prod) {
      /* sin stock declarado: no se descuenta inventario en la venta */
      prod = { pid: S.uid("P"), nombre: nom, precio: p, unidad: "unidad", categoria: "General", itbis: true, activo: true, manual: true };
      db().products.push(prod); window.PPSync.saveProduct(prod);
    } else if (prod.activo === false) { prod.activo = true; window.PPSync.saveProduct(prod); }
    /* el precio escrito manda en esta venta, sin alterar el precio guardado del catalogo */
    const ex = cart().lines.find((l) => l.pid === prod.pid && l.precio === p);
    if (ex) ex.cant = S.round2(ex.cant + q);
    else cart().lines.push({ pid: prod.pid, nombre: prod.nombre, precio: p, unidad: prod.unidad, cant: q });
    manual = false; S.save(); render();
    toast(prod.manual && !ex ? nom + " agregado al catalogo" : nom + " agregado");
  }
  function bindManual() {
    const f = ["#mnm", "#mq", "#mp"].map((s) => $(s));
    const upd = () => { const q = parseFloat(String(f[1].value).replace(",", ".")) || 0, p = parseFloat(String(f[2].value).replace(",", ".")) || 0; $("#mt").textContent = money(q * p); };
    /* si el nombre escrito ya existe en el catalogo, se toma su precio y su unidad:
       asi no se crean productos duplicados ni se escribe el precio dos veces */
    const buscar = (texto) => {
      const t = window.PPVoice.norm(texto);
      if (!t) return null;
      const prods = (db().products || []).filter((p) => p.activo !== false);
      const exacto = prods.find((p) => window.PPVoice.norm(p.nombre) === t);
      if (exacto) return exacto;
      if (t.length < 3) return null;
      const empieza = prods.filter((p) => window.PPVoice.norm(p.nombre).startsWith(t));
      return empieza.length === 1 ? empieza[0] : null;
    };
    const sugerir = () => {
      const p = buscar(f[0].value || "");
      const et = $("#mnm").parentElement && $("#mnm").parentElement.querySelector(".auto-p");
      if (!p) { if (et) et.remove(); return; }
      const precio = String(Number(p.precio) || 0);
      const yaTiene = ($("#mp").value || "").trim();
      if (!yaTiene || yaTiene !== precio) { $("#mp").value = precio; upd(); }
      if (!et) {
        const s = document.createElement("span");
        s.className = "auto-p";
        s.textContent = "Precio del catalogo";
        f[0].parentElement && f[0].parentElement.appendChild(s);
      }
    };
    f[0].addEventListener("input", sugerir);
    /* al salir del nombre se confirma la coincidencia */
    f[0].addEventListener("blur", () => setTimeout(() => {
      /* la fila pudo desaparecer (item agregado): no se toca nada */
      const mp = $("#mp");
      if (!mp) return;
      const p = buscar(f[0].value || "");
      if (p && !(mp.value || "").trim()) { mp.value = String(Number(p.precio) || 0); upd(); }
    }, 120));
    f.forEach((el, i) => {
      el.oninput = upd;
      el.onkeydown = (e) => { if (e.key !== "Enter") return; e.preventDefault(); if (i < 2) f[i + 1].focus(); else commitManual(); };
    });
    /* al salir de toda la fila se guarda solo (si hay datos) */
    $("#mrow").addEventListener("focusout", () => setTimeout(() => {
      if (!manual || !$("#mrow") || $("#mrow").contains(document.activeElement)) return;
      if (($("#mnm").value || "").trim() && ($("#mp").value || "").trim()) commitManual();
    }, 180));
    upd();
  }
  /* Barra de filtro: abre/cierra con animacion, gira el icono y se cierra al tocar fuera */
  function alternarFiltro(btn, pop) {
    const abrir = pop.hidden;
    $$(".filtro-pop:not([hidden]), .inv-filtro:not([hidden])").forEach((p) => { if (p !== pop) p.hidden = true; });
    $$(".fbtn.abierto, .inv-b.rnd.abierto").forEach((b) => { if (b !== btn) b.classList.remove("abierto"); });
    pop.hidden = !abrir;
    btn.classList.toggle("abierto", abrir);
    if (abrir) {
      /* El filtro se coloca fijo bajo su boton: la hoja que lo contiene no lo
         recorta y la lista completa de categorias se puede deslizar. */
      if (pop.classList && pop.classList.contains("inv-filtro")) {
        const r = btn.getBoundingClientRect();
        pop.style.position = "fixed";
        pop.style.left = "auto";
        pop.style.right = Math.max(10, Math.round(window.innerWidth - r.right)) + "px";
        pop.style.top = Math.round(r.bottom + 6) + "px";
        pop.style.maxHeight = Math.max(180, Math.min(window.innerHeight - r.bottom - 24, 460)) + "px";
        pop.style.overflowY = "auto";
        pop.style.zIndex = "80";
      }
      const fuera = (ev) => {
        if (pop.contains(ev.target) || btn.contains(ev.target)) return;
        pop.hidden = true; btn.classList.remove("abierto");
        document.removeEventListener("pointerdown", fuera, true);
      };
      setTimeout(() => document.addEventListener("pointerdown", fuera, true), 0);
    }
  }
  window.PPUI_alternarFiltro = alternarFiltro;

  /* Dialogo de confirmacion propio (reemplaza al confirm() generico del navegador) */
  function confirmar(o, onOk) {
    const prev = document.getElementById("dlg"); prev && prev.remove();
    const d = document.createElement("div"); d.id = "dlg"; d.className = "dlg";
    d.innerHTML = `<div class="dlg-m"></div>
      <div class="dlg-c" role="alertdialog" aria-modal="true">
        <div class="dlg-i ${o.peligro ? "red" : ""}">${o.icono || I.help}</div>
        <h3>${esc(o.titulo)}</h3>
        <p>${esc(o.texto || "")}</p>
        <div class="dlg-b">
          <button class="dlg-no" id="dlgNo">${esc(o.cancelar || "Cancelar")}</button>
          <button class="dlg-ok ${o.peligro ? "red" : ""}" id="dlgOk">${esc(o.ok || "Aceptar")}</button>
        </div>
      </div>`;
    document.body.append(d);
    requestAnimationFrame(() => d.classList.add("on"));
    const cerrar = (cb) => { d.classList.remove("on"); setTimeout(() => { d.remove(); cb && cb(); }, 200); };
    $("#dlgNo", d).onclick = () => cerrar();
    $(".dlg-m", d).onclick = () => cerrar();
    $("#dlgOk", d).onclick = () => { vibrar(18); cerrar(onOk); };
  }
  const MAX_FILAS = 5;
  function lineRow(l, i) {
    /* la foto del producto solo se ve en tablet vertical: la muestra el CSS.
       Va dentro del nombre para no alterar las cuatro columnas del talonario. */
    const pr = (db().products || []).find((x) => x.pid === l.pid);
    const foto = (pr && pr.img) ? `<img class="row-im" src="${esc(pr.img)}" alt="" loading="lazy" decoding="async">` : '<span class="row-im sin" aria-hidden="true"></span>';
    return `<div class="row" data-i="${i}"><b class="rn">${foto}<span>${esc(l.nombre)}</span></b><input class="q" data-i="${i}" inputmode="decimal" value="${num(l.cant)}" aria-label="Cantidad"><input class="p" data-i="${i}" inputmode="decimal" value="${num(l.precio)}" aria-label="Precio"><span class="t">${money(l.cant * l.precio)}</span></div>`;
  }

  /* Deslizar una fila del talonario a cualquier lado para eliminarla. */
  /* El talonario muestra de 4 a 5 secciones; el resto se desliza. */
  /* Cuatro filas como tope, y nunca mas alto que el hueco real de la pantalla:
     asi el talonario completo se ve y la barra inferior no tapa los totales. */
  function ajustarAltoTalonario() {
    const b = $("#tickb");
    if (!b) return;
    const f = b.querySelector(".row");
    if (!f) { b.style.maxHeight = ""; return; }
    const h = Math.ceil(f.getBoundingClientRect().height) || 52;
    const tope = Math.round(h * 5);                         /* hasta 5 productos a la vez; con mas, la lista se desplaza */
    const tick = b.closest(".tick");
    let disponible = tope;
    if (tick) {
      const r = tick.getBoundingClientRect();
      const cuerpo = b.getBoundingClientRect().height;
      const resto = Math.max(120, r.height - cuerpo);      /* cabecera + totales + herramientas */
      const barra = 76;                                     /* barra NUEVA / COBRAR */
      const aire = 10;
      /* el espacio libre se mide hasta el borde de la pantalla (no desde la parte alta actual de la ventana),
         asi la ventana puede crecer hacia arriba y mostrar de 4 a 5 filas */
      disponible = Math.max(h * 3, Math.floor(window.innerHeight * 0.80 - resto - barra - aire + 76));
    }
    b.style.maxHeight = Math.min(tope, disponible) + "px";
    b.style.overflowY = "auto";
  }

  function bindSwipeRows() {
    $$("#tickb .row[data-i]").forEach((row) => {
      let x0 = 0, y0 = 0, dx = 0, activo = false, vertical = false;
      row.addEventListener("touchstart", (e) => {
        if (e.touches.length !== 1) return;
        x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; activo = true; vertical = false;
        row.classList.add("drag");
      }, { passive: true });
      row.addEventListener("touchmove", (e) => {
        if (!activo) return;
        const mx = e.touches[0].clientX - x0, my = e.touches[0].clientY - y0;
        if (!vertical && Math.abs(my) > Math.abs(mx) && Math.abs(my) > 12) { vertical = true; activo = false; row.classList.remove("drag"); row.style.transform = ""; row.style.opacity = ""; return; }
        if (vertical) return;
        /* dos gestos: a la izquierda elimina, a la derecha abre el editor */
        if (Math.abs(mx) < 6) return;
        dx = Math.max(-140, Math.min(140, mx));
        row.style.transform = `translateX(${dx}px)`;
        row.style.opacity = dx < 0 ? String(Math.max(0.3, 1 + dx / 220)) : "1";
        row.classList.toggle("sw-edit", dx > 24);
      }, { passive: true });
      const soltar = () => {
        if (!activo) return;
        activo = false; row.classList.remove("drag");
        if (Math.abs(dx) > 8) row._swiped = Date.now();
        if (dx < -70) {
          /* deslizar a la izquierda elimina el producto de inmediato */
          const i = +row.dataset.i;
          row.style.transition = "transform .18s ease, opacity .18s ease, max-height .2s ease .08s";
          row.style.transform = "translateX(-110%)"; row.style.opacity = "0";
          vibrar(26);
          setTimeout(() => { if (cart().lines[i]) cart().lines.splice(i, 1); S.save(); render(); }, 200);
        } else if (dx > 70) {
          /* deslizar a la derecha: se abre el editor de esa linea, sin salir del Panel */
          row.style.transition = "transform .18s ease";
          row.style.transform = ""; row.style.opacity = ""; row.classList.remove("sw-edit");
          vibrar(18);
          abrirEditorFila(+row.dataset.i);
        } else {
          row.style.transform = ""; row.style.opacity = ""; row.classList.remove("sw-edit");
        }
        dx = 0;
      };
      /* tocar la fila tambien abre el editor */
      row.addEventListener("click", (e) => {
        if (e.target.tagName === "INPUT") return;
        if (row._swiped && Date.now() - row._swiped < 450) return;   /* el click fantasma tras deslizar no abre nada */
        abrirEditorFila(+row.dataset.i);
      });
      row.addEventListener("touchend", soltar);
      row.addEventListener("touchcancel", soltar);
    });
  }
  /* Filtro en tiempo real: al escribir el nombre, se despliegan las tarjetas que coinciden.
     La lista FLOTA por encima del talonario: vive fuera de el, se coloca bajo la fila
     manual y nunca queda tapada por los productos ya cargados. */
  function bindSugerencias() {
    const inp = $("#mnm"), row = $("#mrow");
    if (!inp || !row) return;
    let box = document.getElementById("msug");
    if (!box) {
      box = document.createElement("div");
      box.id = "msug"; box.className = "sug"; box.hidden = true;
      /* fuera de la hoja y del talonario: asi ningun contenedor con scroll la recorta */
      document.body.appendChild(box);
    }
    const norm = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
    const cant = () => { const v = parseFloat(String(($("#mq") || {}).value || "1").replace(",", ".")); return v > 0 ? v : 1; };
    const meter = (p) => {
      addLine(p, cant()); S.save(); manual = false; render();
      toast(p.nombre + " agregado");
    };
    const ocultar = () => { box.hidden = true; box.innerHTML = ""; box.style.left = ""; box.style.top = ""; };
    /* coloca la lista justo debajo de la fila manual, sin salirse de la pantalla */
    const colocar = () => {
      if (box.hidden || !box.isConnected) return;
      const r = row.getBoundingClientRect();
      if (!r.width || r.bottom < 0 || r.top > window.innerHeight) { ocultar(); return; }
      const vw = window.innerWidth, vh = window.innerHeight, aire = 8;
      const ancho = Math.min(Math.max(r.width, 232), vw - aire * 2);
      const alto = Math.min(box.scrollHeight || 260, Math.round(vh * 0.56));
      let top = r.bottom + 6;
      if (top + alto > vh - aire) top = Math.max(aire, r.top - alto - 6);
      box.style.width = ancho + "px";
      box.style.left = Math.max(aire, Math.min(r.left, vw - ancho - aire)) + "px";
      box.style.top = Math.round(top) + "px";
      box.style.maxHeight = alto + "px";
    };
    const pintar = () => {
      const q = norm(inp.value);
      if (q.length < 2) { ocultar(); return; }
      const hits = (db().products || []).filter((p) => p.activo !== false && norm(p.nombre).includes(q)).slice(0, 6);
      if (!hits.length) { ocultar(); return; }
      box.innerHTML = hits.map((p) => {
        const im = p.img
          ? `<img src="${esc(p.img)}" alt="" loading="lazy" decoding="async">`
          : `<b>${esc(String(p.nombre || "?").trim().slice(0, 1).toUpperCase())}</b>`;
        return `<button type="button" class="sug-i" data-p="${p.pid}">
          <span class="sug-im">${im}</span>
          <span class="sug-tx"><span class="sug-n">${esc(p.nombre)}</span><span class="sug-m">${money(p.precio)} &middot; ${esc(p.unidad || "unidad")}</span></span>
          <span class="sug-go" aria-hidden="true">${I.plus}</span></button>`;
      }).join("");
      box.hidden = false;
      colocar();
      box.querySelectorAll(".sug-i").forEach((b) => {
        b.onmousedown = (e) => e.preventDefault();
        b.onclick = () => { const p = (db().products || []).find((x) => x.pid === b.dataset.p); if (p) meter(p); };
      });
    };
    inp.addEventListener("input", pintar);
    inp.addEventListener("blur", () => setTimeout(() => { if (!box.contains(document.activeElement)) ocultar(); }, 220));
    inp.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      const q = norm(inp.value);
      const exacto = (db().products || []).find((p) => norm(p.nombre) === q);
      if (exacto) { e.preventDefault(); meter(exacto); }
    });
    /* si la fila se mueve (scroll del talonario, teclado, giro) la lista la acompana */
    if (!window.__sugMov) {
      window.__sugMov = true;
      const mover = () => { const b2 = document.getElementById("msug"); if (b2 && !b2.hidden && window.__sugColocar) window.__sugColocar(); };
      window.addEventListener("resize", mover, { passive: true });
      window.addEventListener("scroll", mover, true);
    }
    window.__sugColocar = colocar;
  }

  /* Editor completo de un item del talonario: se edita sin salir de la venta. */
  function abrirEditorFila(i) {
    const l = cart().lines[i];
    if (!l) return;
    const prod = (db().products || []).find((p) => p.pid === l.pid);
    const costo = l.costo != null ? l.costo : (prod && prod.costo != null ? prod.costo : "");
    const s = sheet(`<div class="sh-h"><h2>Editar item</h2><button class="sh-x" id="x">${I.xDown}</button></div>
      <label class="field"><span>Nombre</span><input id="en" value="${esc(l.nombre)}" autocomplete="off"></label>
      <div class="duo">
        <label class="field"><span>Cantidad</span><input id="eq" inputmode="decimal" value="${num(l.cant)}"></label>
        <label class="field"><span>Precio (RD$)</span><input id="ep" inputmode="decimal" value="${num(l.precio)}"></label>
      </div>
      <div class="duo">
        <label class="field"><span>Costo (RD$)</span><input id="ec" inputmode="decimal" value="${costo === "" ? "" : num(costo)}"></label>
        <label class="field"><span>Unidad</span><select id="eu">${["unidad", "libra", "onza", "litro", "funda", "caja", "docena", "hora", "servicio"].map((u) => `<option ${u === (l.unidad || "unidad") ? "selected" : ""}>${u}</option>`).join("")}</select></label>
      </div>
      <label class="field"><span>Categoria</span><input id="ek" value="${esc((prod && prod.categoria) || l.categoria || "")}" placeholder="Ej. Bebidas, Corte, Consulta"></label>
      <div class="sh-f solo"><button class="big" id="eok">${I.check} <span class="bl">Guardar cambios</span></button></div>`);
    $("#x", s).onclick = closeSheet;
    const en = $("#en", s);
    setTimeout(() => { en.focus(); en.select(); }, 240);
    const num2 = (v) => parseFloat(String(v || "").replace(",", "."));
    const guardar = () => {
      const nom = en.value.trim();
      if (!nom) return toast("Escribe el nombre del item");
      const cant = num2($("#eq", s).value), pr = num2($("#ep", s).value), co = num2($("#ec", s).value);
      if (!(cant > 0)) return toast("La cantidad debe ser mayor que cero");
      if (!(pr >= 0)) return toast("El precio no es valido");
      const linea = cart().lines[i];
      linea.nombre = nom; linea.cant = cant; linea.precio = pr;
      linea.unidad = $("#eu", s).value;
      if (isNaN(co)) delete linea.costo; else linea.costo = co;
      /* si el item viene del catalogo, se actualiza tambien alli */
      if (prod) {
        prod.nombre = nom; prod.precio = pr; prod.unidad = linea.unidad;
        const cat = $("#ek", s).value.trim(); if (cat) prod.categoria = cat;
        if (!isNaN(co)) prod.costo = co;
        try { window.PPSync.saveProduct(prod); } catch (_) {}
      }
      S.save(); closeSheet(); render(); toast("Ítem actualizado");
    };
    $("#eok", s).onclick = guardar;
    en.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); guardar(); } };
  }

  /* ---------- Catalogo del panel: hoja inferior arrastrable (movil vertical) ----------
     Siempre queda a la vista su encabezado y la fila de categorias. Se sube arrastrando
     para recorrer las tarjetas y se baja igual; no se desvanece ni necesita botones. */
  let csCat = "", csQ = "", csFull = false, csScroll = 0;
  let csHover = null;
  const catCs = () => (csHover !== null ? csHover : csCat);

  const catsPanel = () => [...new Set((db().products || []).filter((p) => p.activo !== false)
    .map((p) => p.categoria).filter(Boolean))].sort();

  /* ---------- Que tan vendido es cada producto ----------
     Se cuenta todo lo vendido en el historial del negocio y se reparte en cinco
     escalones: mas vendidos, medianos, ocasionales, pocos y sin ventas. */
  let _vppFirma = null, _vppCache = null;
  function ventasPorProducto() {
    const ss = db().sales || [];
    const firma = ss.length + "|" + (ss.length ? (ss[ss.length - 1].id || ss[ss.length - 1].fecha || "") : "");
    if (_vppCache && _vppFirma === firma) return _vppCache;
    const u = {};
    for (const s of ss) {
      const ls = s.lines || s.items || [];
      for (const l of ls) {
        const pid = l.pid || l.producto_id || l.id;
        if (!pid) continue;
        u[pid] = (u[pid] || 0) + (Number(l.cant || l.qty || l.cantidad || 1) || 1);
      }
    }
    _vppFirma = firma; _vppCache = u;
    return u;
  }
  /* escalon 0 = mas vendido ... 4 = sin ventas */
  function escalonDe(n, max) {
    if (!n || !max) return 4;
    const k = n / max;
    if (k >= 0.55) return 0;
    if (k >= 0.28) return 1;
    if (k >= 0.12) return 2;
    return 3;
  }
  function csLista() {
    const enTalonario = new Set(cart().lines.map((l) => l.pid));
    const vendidos = ventasPorProducto();
    const max = Object.values(vendidos).reduce((a, b) => Math.max(a, b), 0);
    return (db().products || [])
      .filter((p) => p.activo !== false && (!catCs() || p.categoria === catCs()))
      .map((p) => ({ p, n: vendidos[p.pid] || 0, e: escalonDe(vendidos[p.pid] || 0, max) }))
      /* primero el escalon de ventas; dentro del escalon, lo que ya esta en el
         talonario y despues lo mas vendido */
      .sort((a, b) => (a.e - b.e) || (b.n - a.n) ||
        ((enTalonario.has(a.p.pid) ? 0 : 1) - (enTalonario.has(b.p.pid) ? 0 : 1)))
      .map((x) => x.p);
  }

  /* Entrada escalonada de las tarjetas: al cambiar de categoria o al buscar. */
  function animarTarjetas(g) {
    if (!g) return;
    const cards = g.querySelectorAll(".pcard");
    cards.forEach((c, i) => {
      c.classList.add("entra");
      c.style.animationDelay = Math.min(i * 24, 300) + "ms";
    });
    const limpia = () => cards.forEach((c) => { c.classList.remove("entra"); c.style.animationDelay = ""; });
    clearTimeout(g._tAnim);
    g._tAnim = setTimeout(limpia, 700 + Math.min(cards.length, 14) * 24);
  }
  function pintarGrid(animar) {
    const sh = document.getElementById("catsheet");
    const g = sh && sh.querySelector("#csGrid");
    if (!g) return;
    g.innerHTML = csGridHTML();
    g.dataset.firma = firmaCatalogo();
    csVigilarFinal();
    if (animar) animarTarjetas(g);
  }
  /* icono de la categoria: la foto de uno de sus productos */
  function fotoCategoria(cat) {
    const m = db().catFotos || {};
    return m[cat] || "";
  }
  function ponerFotoCategoria(cat, dataUrl) {
    cat = String(cat || "").trim();
    if (!cat) return;
    db().catFotos = db().catFotos || {};
    if (dataUrl) db().catFotos[cat] = dataUrl;
    else delete db().catFotos[cat];
    /* la foto viaja dentro de los productos de la categoria (campo catImg):
       asi llega a los demas equipos del negocio sin cambiar el contrato del servidor */
    (db().products || []).forEach((p) => {
      if (p.categoria !== cat) return;
      if (dataUrl) p.catImg = dataUrl;
      else delete p.catImg;
      try { if (window.PPSync && window.PPSync.saveProduct) window.PPSync.saveProduct(p); } catch (_) {}
    });
    S.save();
    /* la fila de categorias del catalogo se repinta en el acto */
    try {
      const fila = document.getElementById("csCats");
      if (fila) fila.innerHTML = csCatsHTML();
    } catch (_) {}
  }

  function iconoCat(cat) {
    const propia = fotoCategoria(cat);
    if (propia) return `<img src="${esc(propia)}" alt="">`;
    const p = (db().products || []).find((x) => x.categoria === cat && x.img && x.activo !== false);
    if (p) return `<img src="${esc(p.img)}" alt="">`;
    const f = (window.PPCatalogoDR && window.PPCatalogoDR.fotoCat) ? window.PPCatalogoDR.fotoCat(cat) : "";
    return `<img src="${esc(f || imagenDeTipo({ nombre: cat, categoria: cat }))}" alt="">`;
  }
  /* Carga progresiva: se dibuja un primer lote al instante y el resto entra al acercarse al final.
     La lista completa y ordenada vive en memoria; el orden y los filtros no cambian. */
  const LOTE_CS = 60;
  let _csRestante = [];
  function csGridHTML() {
    _fotoN = 0;
    const lista = csLista();
    if (!lista.length) { _csRestante = []; return '<p class="cnt" style="padding:22px 4px;text-align:center">Sin ítems.</p>'; }
    _csRestante = lista.slice(LOTE_CS);
    return lista.slice(0, LOTE_CS).map((p) => pcardCS(p)).join("") + (_csRestante.length ? '<i class="cs-mas" id="csMas" aria-hidden="true"></i>' : "");
  }
  /* agrega el siguiente lote (lo llama el observador cuando el centinela entra en vista) */
  function csCargarMas() {
    const g = document.getElementById("csGrid"); if (!g || !_csRestante.length) return;
    const centinela = g.querySelector("#csMas");
    const lote = _csRestante.splice(0, LOTE_CS);
    const tmp = document.createElement("div"); tmp.innerHTML = lote.map((p) => pcardCS(p)).join("");
    const frag = document.createDocumentFragment(); while (tmp.firstChild) frag.appendChild(tmp.firstChild);
    if (centinela) g.insertBefore(frag, centinela); else g.appendChild(frag);
    if (!_csRestante.length && centinela) { if (g._obsMas) g._obsMas.disconnect(); centinela.remove(); }
  }
  function csVigilarFinal() {
    const g = document.getElementById("csGrid"), body = document.getElementById("csBody");
    if (!g || !body) return;
    if (g._obsMas) { g._obsMas.disconnect(); g._obsMas = null; }
    const c = g.querySelector("#csMas"); if (!c || !("IntersectionObserver" in window)) { while (_csRestante.length) csCargarMas(); return; }
    /* margen de 900 px: el lote siguiente ya esta listo antes de que el usuario llegue */
    g._obsMas = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { csCargarMas(); const n = g.querySelector("#csMas"); if (n && g._obsMas) { g._obsMas.disconnect(); g._obsMas.observe(n); } } }, { root: body, rootMargin: "0px 0px 900px 0px" });
    g._obsMas.observe(c);
  }
  function csCatsHTML() {
    return `<button class="cs-cat${csCat ? "" : " on"}${csHover === "" ? " hover" : ""}" data-cat=""><i><img src="img/categorias/todos.jpg" alt="" loading="lazy" decoding="async"></i><span>Todos</span></button>` +
      catsPanel().map((c) => `<button class="cs-cat${csCat === c ? " on" : ""}${csHover === c ? " hover" : ""}" data-cat="${esc(c)}"><i>${iconoCat(c)}</i><span>${esc(c)}</span></button>`).join("");
  }

  /* La hoja se crea una sola vez: al repintar el panel solo se actualiza su contenido,
     asi no se pierde el arrastre ni el scroll del catalogo. */
  /* v203: el boton del talonario se puede arrastrar y recuerda su posicion */
  function hacerArrastrableFab() {
    const f = document.getElementById("csTal");
    if (!f || f._arrFab) return;
    f._arrFab = true;
    const KEY = "produpos.fab.pos";
    const dentro = (x, y) => {
      const r = f.getBoundingClientRect();
      const mx = Math.max(8, innerWidth - r.width - 8), my = Math.max(8, innerHeight - r.height - 8);
      return { x: Math.max(8, Math.min(mx, x)), y: Math.max(8, Math.min(my, y)) };
    };
    const poner = (x, y) => {
      const q = dentro(x, y);
      f.style.left = q.x + "px"; f.style.top = q.y + "px";
      f.style.right = "auto"; f.style.bottom = "auto";
      return q;
    };
    try {
      const g = JSON.parse(localStorage.getItem(KEY) || "null");
      if (g && typeof g.x === "number" && typeof g.y === "number") poner(g.x, g.y);
    } catch (_) {}
    let sx = 0, sy = 0, ox = 0, oy = 0, movido = false, activo = false;
    const ini = (e) => {
      const t = e.touches ? e.touches[0] : e;
      const r = f.getBoundingClientRect();
      activo = true; movido = false; ox = r.left; oy = r.top; sx = t.clientX; sy = t.clientY;
    };
    const mueve = (e) => {
      if (!activo) return;
      const t = e.touches ? e.touches[0] : e;
      const dx = t.clientX - sx, dy = t.clientY - sy;
      if (!movido && Math.abs(dx) < 7 && Math.abs(dy) < 7) return;
      movido = true;
      if (e.cancelable) e.preventDefault();
      poner(ox + dx, oy + dy);
    };
    const fin = () => {
      if (!activo) return;
      activo = false;
      if (movido) {
        const r = f.getBoundingClientRect();
        try { localStorage.setItem(KEY, JSON.stringify({ x: r.left, y: r.top })); } catch (_) {}
      }
    };
    f.addEventListener("touchstart", ini, { passive: true });
    f.addEventListener("touchmove", mueve, { passive: false });
    f.addEventListener("touchend", fin);
    f.addEventListener("mousedown", (e) => {
      ini(e);
      const mv = (ev) => mueve(ev);
      const up = () => { fin(); removeEventListener("mousemove", mv); removeEventListener("mouseup", up); };
      addEventListener("mousemove", mv); addEventListener("mouseup", up);
    });
    /* si hubo arrastre, el clic que sigue no abre el talonario */
    f.addEventListener("click", (e) => {
      if (movido) { e.stopPropagation(); e.preventDefault(); movido = false; }
    }, true);
    addEventListener("resize", () => { const r = f.getBoundingClientRect(); poner(r.left, r.top); });
  }

  function asegurarCatalogo() {
    let sh = document.getElementById("catsheet");
    if (sh) return sh;
    sh = document.createElement("section");
    sh.className = "catsheet";
    sh.id = "catsheet";
    sh.innerHTML = `<div class="cs-head" id="csHead">
        <div class="cs-cats" id="csCats">${csCatsHTML()}</div>
      </div>
      <div class="cs-body" id="csBody"><div class="pgrid cs-grid" id="csGrid">${csGridHTML()}</div></div>
      <div class="cs-foot" id="csFoot">
        <span class="csr-lock" id="csRecLock" hidden aria-hidden="true">${I.lockAnim}</span>
        <span class="csr-arrow csr-arrow-u" id="csRecArrowU" hidden aria-hidden="true"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V6"/><path d="M7 11l5-5 5 5"/></svg></span>
        <div class="cs-search cs-order" id="csOrder">
          <textarea id="csQ" class="cs-ta" rows="1" placeholder="Pega tu Lista.." autocomplete="off" spellcheck="false"></textarea>
          <div class="csr-hold" id="csrHold" hidden>
            <button class="csr-x" id="csRecX" type="button" aria-label="Cancelar grabación">${I.trashAnim}</button>
            <span class="csr-dot" aria-hidden="true"></span><b id="csRecSeg">0:00</b>
            <span class="csr-arrow csr-arrow-l" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H6"/><path d="M11 7l-5 5 5 5"/></svg></span>
          </div>
          <div class="csr-free" id="csrFree" hidden>
            <button class="rd-btn rd-del" id="csRecDel" type="button" aria-label="Eliminar grabación">${I.trash}</button>
            <div class="rwave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
            <b id="csRecSeg2">0:00</b>
            <button class="rd-btn rd-pause" id="csRecP" type="button" aria-label="Pausar">${I.pausa}</button>
            <button class="rd-btn rd-send" id="csRecSend" type="button" aria-label="Enviar pedido">${I.sendarrow}</button>
          </div>
          <button class="cs-mic" id="csMic" data-mic="1" aria-label="Pedido por voz">${I.mic}</button>
          <button class="cs-mic cs-send" id="csSend" type="button" aria-label="Procesar lista" hidden>${I.sendarrow}</button>
          <div class="cs-sws" id="csSws">
            <button type="button" class="cs-vb-sw cs-sw-abre" id="csSwImp" title="Opciones de impresora" aria-label="Impresora"><span>${I.print}Imprimir</span><i class="sw${(autoPrintActivo() || impresionManualActiva()) ? " on" : ""}"></i></button>
            <button type="button" class="cs-vb-sw cs-sw-abre" id="csSwFlash" title="Opciones de Venta Flash" aria-label="Venta Flash"><span>${I.flash}Flash</span><i class="sw${(flashActivo() || flashMultiple()) ? " on" : ""}"></i></button>
            <button type="button" class="cs-vb-sw cs-sw-abre" id="csSwStock" title="Opciones de stock" aria-label="Stock"><span>${I.items}Stock</span><i class="sw${(stockActivo() || !stockVisible()) ? " on" : ""}"></i></button>
            <button type="button" class="cs-vb-sw cs-sw-abre" id="csSwEcf" title="Opciones de e-CF" aria-label="e-CF"><span>${I.ticket}e-CF</span><i class="sw${(ecfEnvio() || itbisActivo()) ? " on" : ""}"></i></button>
          </div>
        </div>
      </div>`;
    document.body.append(sh);
    if (!document.getElementById("csTal")) {
      const f = document.createElement("button");
      f.type = "button"; f.id = "csTal"; f.className = "cs-fab"; f.setAttribute("aria-label", "Abrir talonario");
      f.innerHTML = `${I.ticket}<i id="csTalN" hidden>0</i>`;
      document.body.append(f);
      try { localStorage.removeItem("produpos.fab.pos"); } catch (_) {}   /* boton fijo: se olvida cualquier posicion arrastrada antes */
    }
    if (!document.getElementById("csCF")) {
      const cf = document.createElement("div");
      cf.id = "csCF"; cf.className = "cs-cf"; cf.hidden = true;
      cf.innerHTML = `<input id="csCFr" class="cf-in" type="number" inputmode="decimal" step="0.01" min="0" placeholder="Recibido" aria-label="Monto recibido del cliente"><button type="button" id="csCFp" class="cf-pay" aria-label="Cobrar con Cobro Flash"><span class="cf-lbl">Cobrar</span><b id="csCFt">RD$0.00</b><em id="csCFd" class="cf-dev" hidden></em></button>`;
      const inp = cf.querySelector("#csCFr");
      inp.addEventListener("input", pintarCobroFlash);
      inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); cobroFlash(); } });
      cf.querySelector("#csCFp").onclick = () => cobroFlash();
      document.body.append(cf);
    }
    engancharCatalogo(sh);
    try { engancharBarraVoz(sh); } catch (e) {}
    return sh;
  }

  /* Barra secundaria del campo de voz: TALONARIO e ITBIS.
     Una sola fuente de verdad del ITBIS: cart().itbis, la misma que usa el talonario y el cobro. */
  function engancharBarraVoz(sh) {
    const tal = document.getElementById("csTal");
    const n = document.getElementById("csTalN");
    const c = (typeof cart === "function" ? cart() : (db().cart || {})) || {};
    const lineas = (c.lines || []).length;
    if (n) { n.textContent = String(lineas); n.hidden = !lineas; }
    /* Los cuatro interruptores abren su hoja de opciones; ya no cambian nada al tocarlos. */
    const abre = (id, titulo, filas) => { const b = sh.querySelector("#" + id); if (b) b.onclick = () => { tap(); hojaAjuste(titulo, filas); }; };
    abre("csSwImp", "Impresora", [
      { titulo: "Imprimir", detalle: "Permite imprimir desde los botones Imprimir de la app.", get: impresionManualActiva, set: setImpresionManual },
      { titulo: "Impresión automática", detalle: "El ticket sale solo al confirmar una venta.", get: autoPrintActivo, set: setAutoPrint },
    ]);
    abre("csSwFlash", "Venta Flash", [
      { titulo: "Venta Flash", detalle: "Mantén pulsada una tarjeta para venderla de una vez.", get: flashActivo, set: setFlashActivo },
      { titulo: "Venta Flash múltiple", detalle: "Cobra varios ítems del talonario con un solo botón.", get: flashMultiple, set: setFlashMultiple },
    ]);
    abre("csSwStock", "Stock", [
      { titulo: "Stock", detalle: "Controla y descuenta existencias en cada venta.", get: stockActivo, set: (v) => { const cc = (typeof cart === "function" ? cart() : db().cart) || (db().cart = { lines: [], itbis: false }); cc.stock = !!v; S.save(); } },
      { titulo: "Visualización de stock", detalle: "Muestra las existencias en las tarjetas del catálogo.", get: stockVisible, set: setStockVisible },
    ]);
    abre("csSwEcf", "e-CF", [
      { titulo: "Envío de e-CF", detalle: "Genera y envía el comprobante electrónico a la DGII.", get: ecfEnvio, set: setEcfEnvio },
      { titulo: "Cobro del ITBIS (18 %)", detalle: "Calcula y cobra el impuesto sin emitir e-CF por eso.", get: itbisActivo, set: setItbisActivo },
    ]);
    pintarSwitchesPanel();
    /* STOCK: activa/desactiva el descuento automatico de existencias en cada venta.
       Apagado, se vende libremente sin tocar el inventario. Por defecto esta ENCENDIDO (comportamiento de siempre). */
    if (tal) tal.onclick = () => abrirTalonario();
  }
  /* El descuento de existencias esta activo salvo que el usuario lo apague (cart().stock === false). */
  /* Contador del boton TALONARIO: cuantos productos hay en la venta, siempre al dia, con un pequeno rebote al cambiar. */
  function pintarContadorTalonario(sh) {
    try { pintarSwitchesPanel(); } catch (_) {}
    sh = sh || document.getElementById("catsheet"); if (!sh) return;
    const el = document.getElementById("csTalN"); if (!el) return;
    const c = (typeof cart === "function" ? cart() : (db().cart || {})) || {};
    const n = (c.lines || []).length;
    const ant = el.textContent;
    el.hidden = !n;
    if (String(n) !== ant) {
      el.textContent = String(n);
      if (n) { el.classList.remove("rebota"); void el.offsetWidth; el.classList.add("rebota"); }
    }
  }
  function stockActivo() { const c = (typeof cart === "function" ? cart() : (db().cart || {})) || {}; return c.stock !== false; }

  /* Mide el alto real del pie del catalogo (campo de lista) para que el boton flotante quede justo encima y nunca lo tape. */
  function medirPie() {
    const f = document.getElementById("csFoot"); if (!f) return;
    const h = Math.round(f.getBoundingClientRect().height);
    if (h > 0) document.documentElement.style.setProperty("--cs-foot-h", h + "px");
  }
  function medirCatalogo(sh) {
    const head = sh.querySelector("#csHead");
    if (!head) return 0;
    const h = Math.round(head.getBoundingClientRect().height) + 8;
    document.documentElement.style.setProperty("--cs-peek", h + "px");
    return h;
  }

  function irA(full, animar) {
    const sh = document.getElementById("catsheet");
    if (!sh) return;
    const peek = medirCatalogo(sh);
    const oculto = Math.max(0, Math.round(sh.getBoundingClientRect().height) - peek);
    csFull = !!full;
    sh.style.transition = animar === false ? "none" : "";
    sh.style.transform = "none";           /* catalogo fijo: nunca se desplaza */
    sh.classList.add("full");
    document.body.classList.toggle("cat-abierto", !!full);
    const hint = sh.querySelector("#csHint");
    if (hint) hint.textContent = "";
  }

  function abrirCatalogo(full) {
    const sh = asegurarCatalogo();
    sh.classList.add("on");
    medirCatalogo(sh);
    requestAnimationFrame(() => irA(full !== false, true));
    try { engancharBarraVoz(sh); } catch (e) {}
    if (full) {
      const q = sh.querySelector("#csQ");
      if (q && !esPC()) setTimeout(() => { try { q.focus({ preventScroll: true }); } catch (_) {} }, 320);
    }
  }
  /* El talonario vive en la misma pantalla que el catalogo, pero como hoja inferior:
     arranca oculto y solo sube cuando se invoca. */
  function abrirTalonario() {
    const t = document.querySelector("section.tick");
    if (!t) return;
    window.__talT0 = Date.now();
    if (document.body.classList.contains("tal-open") && !t._cerrando) return;
    clearTimeout(t._tmr); t._cerrando = false;
    /* arranca fuera de pantalla, sin transicion, y en el siguiente cuadro sube con la misma curva de las demas ventanas */
    t.style.transition = "none"; t.style.opacity = "1"; t.style.visibility = "visible";
    t.style.transform = "translateY(" + Math.round((t.getBoundingClientRect().height || 420) + 40) + "px)";
    document.body.classList.add("tal-prep");
    void t.offsetHeight;                          /* fija el punto de partida antes de animar */
    requestAnimationFrame(() => {
      t.style.transition = "transform .26s cubic-bezier(.22,.9,.3,1), opacity .16s ease";
      t.style.transform = "translateY(0)";
      document.body.classList.add("tal-open");
      document.body.classList.remove("tal-prep");
      document.body.style.setProperty("--tal-vel", "1");
      t._tmr = setTimeout(() => { t.style.transition = ""; t.style.transform = ""; t.style.opacity = ""; t.style.visibility = ""; }, 300);
    });
  }
  /* Cierra con salida suave: la hoja baja, el fondo se aclara a la vez y solo al terminar se oculta del todo. */
  function cerrarTalonario(ya) {
    const t = document.querySelector("section.tick");
    if (!document.body.classList.contains("tal-open")) return;
    if (!t || ya === true || window.matchMedia("(min-width:1024px)").matches) {
      if (t) { t.style.transition = ""; t.style.transform = ""; t.style.opacity = ""; t.style.visibility = ""; }
      document.body.classList.remove("tal-open"); document.body.style.removeProperty("--tal-vel"); return;
    }
    if (t._cerrando) return;
    t._cerrando = true; clearTimeout(t._tmr);
    const desde = (() => { const m = /translateY\((-?[\d.]+)px\)/.exec(t.style.transform || ""); return m ? parseFloat(m[1]) : 0; })();
    t.style.visibility = "visible"; t.style.opacity = "1";
    /* la hoja conserva su opacidad mientras baja y se desvanece solo al llegar al borde (como las demas ventanas) */
    t.style.transition = "transform .22s cubic-bezier(.4,0,.75,.35), opacity .1s ease .14s";
    document.body.style.setProperty("--tal-vel", "0");
    t.style.transform = "translateY(" + Math.round((t.getBoundingClientRect().height || 420) + 48) + "px)";
    t.style.opacity = "0";
    t._tmr = setTimeout(() => {
      document.body.classList.remove("tal-open");
      t.style.transition = ""; t.style.transform = ""; t.style.opacity = ""; t.style.visibility = "";
      document.body.style.removeProperty("--tal-vel"); t._cerrando = false;
    }, 230);
  }
  /* Arrastrar la hoja hacia abajo la cierra (desde el asa, el encabezado de columnas o un espacio vacio);
     si no se arrastra lo suficiente, vuelve a su sitio con un rebote suave. Misma logica que las demas ventanas. */
  function engancharArrastreTalonario() {
    const t = document.querySelector("section.tick");
    if (!t || t._arr) return;
    t._arr = true;
    const g = t.querySelector("#talGrip");
    let y0 = 0, dy = 0, act = false, ign = false, t0 = 0, alto = 0, movio = false;
    /* no se arrastra desde controles ni desde las filas (ahi el deslizar lateral borra la fila y el vertical desplaza la lista) */
    const esControl = (el) => !!(el && el.closest && el.closest("input,textarea,select,button,.act,.row,.tick-b,.ec-f,a"));
    t.addEventListener("touchstart", (e) => {
      if (e.touches.length !== 1 || t._cerrando) return;
      if (esControl(e.target) && !(e.target.closest && e.target.closest("#talGrip"))) { act = false; ign = true; return; }
      ign = false; act = true; movio = false;
      y0 = e.touches[0].clientY; dy = 0; t0 = Date.now(); alto = t.getBoundingClientRect().height || 420;
    }, { passive: true });
    t.addEventListener("touchmove", (e) => {
      if (!act || ign) return;
      const my = e.touches[0].clientY - y0;
      if (my <= 0) { dy = 0; t.style.transform = ""; document.body.style.setProperty("--tal-vel", "1"); return; }
      if (my > 6) movio = true;
      dy = my;
      const k = dy < 140 ? dy : 140 + (dy - 140) * 0.55;          /* resistencia suave */
      t.style.transition = "none";
      t.style.transform = "translateY(" + k + "px)";
      document.body.style.setProperty("--tal-vel", String(Math.max(0.1, 1 - k / (alto * 1.05))));
      if (e.cancelable) e.preventDefault();
    }, { passive: false });
    const fin = () => {
      if (!act || ign) { act = false; return; }
      act = false;
      const v = dy / Math.max(1, Date.now() - t0);
      const cerrar = dy > alto * 0.28 || (v > 0.55 && dy > 36);
      if (cerrar) {
        t.style.transition = "transform .22s cubic-bezier(.4,0,.75,.35), opacity .2s ease";
        t._cerrando = false; document.body.style.setProperty("--tal-vel", "0");
        cerrarTalonario();
      } else {
        t.style.transition = "transform .34s cubic-bezier(.22,1,.3,1)";
        t.style.transform = "translateY(0)";
        document.body.style.setProperty("--tal-vel", "1");
        setTimeout(() => { t.style.transition = ""; t.style.transform = ""; }, 360);
      }
      dy = 0;
    };
    t.addEventListener("touchend", fin);
    t.addEventListener("touchcancel", fin);
    /* un toque en el asa tambien la cierra, pero solo si no fue un arrastre */
    if (g) g.addEventListener("click", () => { if (!movio) cerrarTalonario(); movio = false; });
    /* tocar directamente el encabezado (asa o fila de columnas) tambien cierra, siempre que no haya sido un arrastre.
       Se delega en la hoja entera: el talonario se repinta con cada cambio del carrito y un manejador puesto
       sobre .tick-h se perderia en el primer repintado. */
    t.addEventListener("click", (e) => {
      if (!e.target.closest || !e.target.closest(".tick-h")) return;
      if (!movio) cerrarTalonario();
      movio = false;
    });
  }
  /* Tocar cualquier zona fuera del talonario lo oculta (el fondo oscuro es un pseudo-elemento: se detecta por la posicion del toque). */
  (function () {
    const fuera = (e) => {
      if (!document.body.classList.contains("tal-open")) return;
      const t = document.querySelector("section.tick"); if (!t || t._cerrando) return;
      if (Date.now() - (window.__talT0 || 0) < 380) return;   /* el mismo toque que abre la hoja no la cierra */
      const p = e.changedTouches ? e.changedTouches[0] : e;
      const r = t.getBoundingClientRect();
      if (p.clientY >= r.top - 2) return;                   /* dentro de la hoja */
      e.preventDefault && e.cancelable && e.preventDefault();
      e.stopPropagation && e.stopPropagation();
      cerrarTalonario();
    };
    /* Ya no se cierra al tocar fuera: el fondo solo absorbe el toque. Se cierra arrastrando hacia abajo o tocando el encabezado. */
    document.addEventListener("click", (e) => {
      if (!document.body.classList.contains("tal-open")) return;
      const t = document.querySelector("section.tick"); if (!t || t._cerrando) return;
      const p = e.changedTouches ? e.changedTouches[0] : e;
      if (p.clientY < t.getBoundingClientRect().top - 2) { e.preventDefault(); e.stopPropagation(); }
    }, true);
  })();
  function ocultarCatalogo() {
    const sh = document.getElementById("catsheet");
    if (sh) { sh.classList.remove("on"); irA(false, false); }
    document.body.classList.remove("cat-abierto");
    pasarControlesAlDock();
  }

  /* Si la hoja del catalogo sale de la pantalla mientras se graba a manos libres,
     los controles (pausar, cancelar, enviar) pasan a la barra flotante, para que
     la grabacion nunca se quede sin salida. */
  function pasarControlesAlDock() {
    if (MIC.fase !== "bloqueado" || MIC.donde !== "catalogo") return;
    const p = piezasCatalogo();
    if (p) {
      p.foot.classList.remove("rec", "free");
      if (p.lock) p.lock.hidden = true;
      if (p.mic) p.mic.style.transform = "";
    }
    MIC.donde = "dock";
    const d = asegurarDock();
    d.className = "recdock on libre";
    const grab = d.querySelector("#rdGrab"), free = d.querySelector("#recF");
    if (grab) grab.hidden = true;
    if (free) free.hidden = false;
    const onda = d.querySelector(".rwave"); if (onda) onda.classList.remove("quieta");
    pintarSeg();
  }

  /* Arrastre vertical: sigue el dedo y, al soltar, se acomoda arriba o abajo. */
  function engancharCatalogo(sh) {
    /* el microfono queda listo desde que se abre el catalogo: grabar arranca al instante */
    try { if (window.PPVoice && window.PPVoice.preparar) window.PPVoice.preparar(); } catch (_) {}
    const head = sh.querySelector("#csHead");
    const body = sh.querySelector("#csBody");
    const cats = sh.querySelector("#csCats");
    let y0 = 0, base = 0, dy = 0, activo = false, decidido = false, t0 = 0;
    const alto = () => Math.round(sh.getBoundingClientRect().height);
    const oculto = () => Math.max(0, alto() - medirCatalogo(sh));
    const actual = () => {
      const m = /translateY\((-?[\d.]+)px\)/.exec(sh.style.transform || "");
      return m ? parseFloat(m[1]) : (csFull ? 0 : oculto());
    };
    const poner = (y) => {
      const tope = oculto();
      const v = y < 0 ? y * 0.35 : (y > tope ? tope + (y - tope) * 0.35 : y);
      sh.style.transition = "none";
      sh.style.transform = "translateY(" + v.toFixed(1) + "px)";
    };
    const soltar = () => {
      if (!activo) return;
      activo = false;
      if (!decidido) return;
      const y = actual(), tope = oculto();
      const rapido = Date.now() - t0 < 240;
      const sube = dy < -14, baja = dy > 14;
      const abrir = rapido && sube ? true : (rapido && baja ? false : y < tope * 0.55);
      irA(abrir, true);
    };
    head.addEventListener("touchstart", (e) => {
      if (e.touches.length !== 1) return;
      if (MIC.fase !== "libre") return;   /* grabando, la barra no se mueve de sitio */
      activo = true; decidido = false; dy = 0; t0 = Date.now();
      y0 = e.touches[0].clientY; base = actual();
    }, { passive: true });
    head.addEventListener("touchmove", (e) => {
      if (!activo) return;
      dy = e.touches[0].clientY - y0;
      if (!decidido) {
        if (Math.abs(dy) < 5) return;
        decidido = true;
      }
      if (e.cancelable) e.preventDefault();
      poner(base + dy);
    }, { passive: false });
    head.addEventListener("touchend", soltar);
    head.addEventListener("touchcancel", () => { activo = false; irA(csFull, true); });
    /* raton: mismo gesto para probar en computadora */
    head.addEventListener("mousedown", (e) => {
      if (e.target.closest(".cs-cat")) return;
      if (MIC.fase !== "libre") return;
      activo = true; decidido = false; dy = 0; t0 = Date.now();
      y0 = e.clientY; base = actual();
      const mm = (ev) => { if (!activo) return; dy = ev.clientY - y0; if (!decidido) { if (Math.abs(dy) < 5) return; decidido = true; } poner(base + dy); };
      const up = () => { document.removeEventListener("mousemove", mm); document.removeEventListener("mouseup", up); soltar(); };
      document.addEventListener("mousemove", mm); document.addEventListener("mouseup", up);
    });
    /* un toque corto en el encabezado (sin arrastrar) abre o cierra */
    head.addEventListener("click", (e) => {
      if (e.target.closest(".cs-cat")) return;
      if (MIC.fase !== "libre") return;
      if (decidido) { decidido = false; return; }
      irA(true, true);   /* el catalogo no se colapsa: es la pantalla principal */
    });
    /* categorias: filtran sin cerrar la hoja */
    cats.addEventListener("click", (e) => {
      const b = e.target.closest(".cs-cat");
      if (!b) return;
      csCat = b.dataset.cat || "";
      csHover = null;
      cats.innerHTML = csCatsHTML();
      pintarGrid(true);
      if (body) body.scrollTop = 0;
      tap();
    const conPuntero2 = window.matchMedia && window.matchMedia("(hover:hover)").matches;
    if (conPuntero2) {
      let pend2 = null;
      const pintarSuave = () => {
        const g = sh.querySelector("#csGrid");
        if (g) g.classList.add("suave");
        pintarGrid(false);
        const g2 = sh.querySelector("#csGrid");
        if (g2) setTimeout(() => g2.classList.remove("suave"), 220);
      };
      cats.addEventListener("mouseover", (e) => {
        const b = e.target.closest(".cs-cat");
        if (!b) return;
        const c = b.dataset.cat || "";
        if (c === (csHover !== null ? csHover : csCat)) return;
        csHover = c;
        cats.querySelectorAll(".cs-cat").forEach((x) => x.classList.toggle("hover", x === b));
        clearTimeout(pend2);
        pend2 = setTimeout(pintarSuave, 55);
      });
      cats.addEventListener("mouseleave", () => {
        if (csHover === null) return;
        csHover = null;
        cats.querySelectorAll(".cs-cat").forEach((x) => x.classList.remove("hover"));
        clearTimeout(pend2);
        pend2 = setTimeout(pintarSuave, 40);
      });
    }
    cats.addEventListener("wheel", (e) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      if (cats.scrollWidth - cats.clientWidth <= 0) return;
      e.preventDefault();
      cats.scrollLeft += e.deltaY;
    }, { passive: false });
    });
    /* Lista de pedido: campo de texto libre que crece hacia arriba.
       Mientras tenga contenido, el microfono se convierte en enviar. */
    const q = sh.querySelector("#csQ");
    const bMic = sh.querySelector("#csMic");
    const bSend = sh.querySelector("#csSend");
    const pintarBoton = () => {
      const hay = !!(q && q.value.trim());
      if (bMic) bMic.hidden = hay;
      if (bSend) bSend.hidden = !hay;
    };
    /* el campo arranca con una linea pegada abajo y crece hacia arriba */
    const crecer = () => {
      if (!q) return;
      q.style.height = "auto";
      const alto = Math.min(q.scrollHeight, 132);
      q.style.height = alto + "px";
      q.style.overflowY = q.scrollHeight > 132 ? "auto" : "hidden";
    };
    window.PPListaCampo = { pintar: pintarBoton, crecer: () => { crecer(); medirPie(); } };
    if (q) {
      q.addEventListener("input", () => { csQ = q.value; pintarBoton(); crecer(); medirPie(); });
      q.addEventListener("paste", () => setTimeout(() => { csQ = q.value; pintarBoton(); crecer(); }, 0));
      q.addEventListener("focus", () => { if (!csFull) irA(true, true); });
      /* Ctrl/Cmd + Enter tambien procesa; Enter normal hace salto de linea */
      q.addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); procesarListaCatalogo(); } });
      crecer();
    }
    if (bSend) bSend.addEventListener("click", (e) => { e.preventDefault(); procesarListaCatalogo(); });
    /* La misma barra se transforma en grabadora: cancelar, pausar y enviar
       viven dentro de ella, sin una segunda barra flotante. */
    const enl = (el, fn) => {
      if (!el) return;
      let usado = 0;
      const ir = (e) => {
        e.preventDefault(); e.stopPropagation();
        if (Date.now() - usado < 400) return;
        usado = Date.now(); fn();
      };
      el.addEventListener("click", ir);
      el.addEventListener("touchend", ir, { passive: false });
    };
    enl(sh.querySelector("#csRecX"), () => cancelarGrabacionGesto(true));
    enl(sh.querySelector("#csRecDel"), () => cancelarGrabacionGesto(true));
    enl(sh.querySelector("#csRecSend"), () => terminarGrabacionGesto());
    enl(sh.querySelector("#csRecP"), alternarPausa);
    pintarBoton();
    /* tarjetas: agregan al talonario, se resaltan y suben al principio */
    /* El microfono oculta el icono de WhatsApp mientras se dicta */
    const micCat = sh.querySelector("#csMic");
    if (micCat) {
      micCat.addEventListener("pointerdown", () => {
        const w = sh.querySelector("#csWa"); if (w) w.hidden = true;
      }, true);
      micCat.addEventListener("click", () => {
        const w = sh.querySelector("#csWa"); if (w) w.hidden = true;
      }, true);
    }
    /* Tarjetas: el producto entra al instante y el repintado va despues */
    /* Venta Flash: el gesto vive en activarVentaFlash(), una sola vez para toda la app */
    sh.querySelector("#csGrid").addEventListener("click", (e) => {
      const b = e.target.closest(".pcard");
      if (!b) return;
      const p = productoDeTarjeta(b);
      if (!p) { render(); return; }        /* lista desincronizada: se repinta y queda al dia */
      panelToque.set(p.pid, Date.now());
      addLine(p, 1); S.save();
      csScroll = 0;
      /* Confirmacion inmediata en la propia tarjeta */
      const ya = Number(b.querySelector(".qbadge") ? b.querySelector(".qbadge").textContent : 0) || 0;
      const pintarSub = () => {
        const q = Number(String((b.querySelector(".qbadge") || {}).textContent || 0).replace(/[^0-9.]/g, "")) || 0;
        let sb = b.querySelector(".sbadge");
        if (!q) { if (sb) sb.remove(); return; }
        if (!sb) { sb = document.createElement("i"); sb.className = "sbadge"; b.insertBefore(sb, b.firstChild); }
        const pr = Number(p.precio) || 0;
        sb.textContent = money(S.round2(q * pr));
      };
      b.classList.add("sel");
      let badge = b.querySelector(".qbadge");
      if (!badge) { badge = document.createElement("i"); badge.className = "qbadge"; b.insertBefore(badge, b.firstChild); }
      badge.textContent = ya + 1;
      refrescarSub(b);
      b.setAttribute("aria-pressed", "true");
      requestAnimationFrame(() => { try { render(); } catch (err) {} });
    });
    if (body) body.addEventListener("scroll", () => { csScroll = body.scrollTop; }, { passive: true });
    if (body) encabezadoInteligente(body);
    const _ta = document.getElementById("csQ");
    if (_ta && !_ta._ag) {
      _ta._ag = true;
      const crecer = () => { _ta.style.height = "auto"; _ta.style.height = Math.min(_ta.scrollHeight, 132) + "px"; };
      _ta.addEventListener("input", crecer);
      crecer();
    }
  }

  /* Encabezado inteligente: al deslizar la lista hacia ARRIBA el encabezado se oculta suavemente y las categorias
     circulares quedan fijas arriba; al deslizar hacia ABAJO el encabezado reaparece. Solo en telefono. */
  function encabezadoInteligente(body) {
    if (body._ei) return; body._ei = true;
    const top = document.getElementById("top");
    if (!top) return;
    let ultimo = body.scrollTop, acum = 0, objetivo = 0, actual = 0, animando = false;
    const alto = () => Math.round(top.getBoundingClientRect().height) || 66;
    /* Se mueve por interpolacion continua: el encabezado sigue el dedo y se detiene
       sin salto. Nada de clases que cambien de golpe. */
    const pintar = () => {
      const h = alto(), y = -(h * actual);
      top.style.transform = "translate3d(0," + y.toFixed(2) + "px,0)";
      document.documentElement.style.setProperty("--pp-top", Math.max(0, Math.round(h * (1 - actual))) + "px");
    };
    const animar = () => {
      if (animando) return; animando = true;
      const paso = () => {
        const dif = objetivo - actual;
        if (Math.abs(dif) < 0.002) { actual = objetivo; pintar(); animando = false; return; }
        actual += dif * 0.6;
        pintar();
        requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    };
    /* Reinicio coherente: si la lista vuelve arriba por un repintado (cambio de categoria, STOCK, busqueda) sin pasar por un
       scroll normal, el encabezado vuelve a su sitio de inmediato. Asi nunca queda a medias con un hueco en blanco debajo. */
    const reiniciar = () => { acum = 0; objetivo = 0; actual = 0; animando = false; ultimo = body.scrollTop; pintar(); };
    window.PPEncReiniciar = reiniciar;
    /* red de seguridad: si por cualquier motivo el encabezado y el catalogo se desincronizan, se corrige solo */
    setInterval(() => {
      if (esPC() || animando) return;
      const h = alto(), esperado = Math.max(0, Math.round(h * (1 - actual)));
      const css = parseInt(getComputedStyle(document.documentElement).getPropertyValue("--pp-top")) || 0;
      if (Math.abs(css - esperado) > 1) pintar();
      if (body.scrollTop <= 4 && (actual !== 0 || objetivo !== 0)) reiniciar();
    }, 400);
    body.addEventListener("scroll", () => {
      if (esPC()) return;
      const y = body.scrollTop, d = y - ultimo; ultimo = y;
      if (y <= 4) { acum = 0; if (objetivo !== 0 || actual !== 0) { objetivo = 0; animar(); } return; }
      if (Math.abs(d) < 0.5) return;
      acum = (d > 0) === (acum > 0) ? acum + d : d;
      const nuevo = acum > 7 ? 1 : (acum < -4 ? 0 : objetivo);
      if (nuevo !== objetivo) { objetivo = nuevo; animar(); }
    }, { passive: true });
    pintar();
  }

  /* Repinta la cuadricula del catalogo SOLO lo necesario.
     - Si cambio el filtro, la busqueda o el catalogo: se reconstruye (una vez, por lotes).
     - Si solo cambio el talonario (agregar/quitar/cambiar cantidad): se actualizan unicamente
       las tarjetas afectadas, sin destruir ni recrear las demas (antes: todas, en cada toque). */
  let _gFirma = "", _gCant = new Map();
  function firmaCatalogo() {
    const ps = db().products || [];
    let ult = "";
    if (ps.length) { const p = ps[ps.length - 1]; ult = p.pid + p.precio + (p.activo === false ? "x" : ""); }
    return [catCs(), csQ, ps.length, ult, (db().sales || []).length, cart().stock === false ? "s0" : "s1"].join("|");
  }
  function pintarGridInteligente(g) {
    const firma = firmaCatalogo();
    const tal = new Map(); for (const l of cart().lines) tal.set(l.pid, (tal.get(l.pid) || 0) + (Number(l.cant) || 0));
    if (g.dataset.firma === firma && g.childElementCount > 0) {
      /* mismo catalogo: solo las tarjetas cuya cantidad cambio */
      const cambian = new Set();
      let entraOSale = false;          /* un producto entro o salio del talonario: el orden puede cambiar */
      for (const [pid, c] of tal) { if (_gCant.get(pid) !== c) cambian.add(pid); if (!_gCant.has(pid)) entraOSale = true; }
      for (const [pid] of _gCant) if (!tal.has(pid)) { cambian.add(pid); entraOSale = true; }
      if (!cambian.size) return;
      let fuera = false;
      /* si entra o sale un producto se repinta completo (respeta el orden); si solo cambio una cantidad, se retoca la tarjeta */
      for (const pid of (entraOSale ? [] : cambian)) {
        const el = g.querySelector('.pcard[data-p="' + (window.CSS && CSS.escape ? CSS.escape(pid) : pid) + '"]');
        if (!el) { fuera = true; continue; }
        const c = tal.get(pid) || 0, sel = c > 0;
        el.classList.toggle("sel", sel); el.setAttribute("aria-pressed", sel ? "true" : "false");
        let b = el.querySelector(".qbadge");
        if (sel) { if (!b) { b = document.createElement("i"); b.className = "qbadge"; el.insertBefore(b, el.firstChild); } b.textContent = num(c); }
        else if (b) b.remove();
        refrescarSub(el);
      }
      if (!entraOSale && !fuera) { _gCant = tal; return; }   /* solo cantidades: listo */
    }
    g.innerHTML = csGridHTML();
    g.dataset.firma = firma; _gCant = tal;
    csVigilarFinal();
  }

  /* Al repintar el panel: contenido al dia y posicion recordada. */
  function sincronizarCatalogo() {
    if (esPC()) { ocultarCatalogo(); return; }
    const sh = asegurarCatalogo();
    sh.classList.add("on");
    /* el catalogo es la pantalla principal: siempre desplegado, nunca en modo "peek" */
    requestAnimationFrame(() => { try { irA(true, false); } catch (_) {} });
    const cats = sh.querySelector("#csCats");
    if (cats) cats.innerHTML = csCatsHTML();
    const g = sh.querySelector("#csGrid");
    if (g) pintarGridInteligente(g);
    const q = sh.querySelector("#csQ");
    if (q && q.value !== csQ) q.value = csQ;
    if (window.PPListaCampo) { window.PPListaCampo.pintar(); if (q && q.value !== q._altoPara) { q._altoPara = q.value; window.PPListaCampo.crecer(); } }
    medirCatalogo(sh);
    medirPie();
    try { aplicarRecien(); } catch (_) {}
    try { if (window.PPEncReiniciar && (document.getElementById("csBody") || {}).scrollTop <= 4) window.PPEncReiniciar(); } catch (_) {}
    pintarContadorTalonario(sh);
    irA(csFull, false);
    const body = sh.querySelector("#csBody");
    if (body) body.scrollTop = csScroll;
    bindMicGestos();
  }

  /* Orden de la lista de productos del Panel en PC. Mismo criterio que csLista() (movil y tablet):
     primero el escalon de ventas, luego lo mas vendido y, como desempate, lo que ya esta en el talonario.
     Asi un producto recien agregado queda a la vista arriba, igual que en movil. */
  function ordenarPanel(lista) {
    const enTalonario = new Set(cart().lines.map((l) => l.pid));
    if (!enTalonario.size) return lista;
    const vendidos = ventasPorProducto();
    const max = Object.values(vendidos).reduce((a, b) => Math.max(a, b), 0);
    return lista
      .map((p, i) => ({ p, i, n: vendidos[p.pid] || 0, e: escalonDe(vendidos[p.pid] || 0, max), t: enTalonario.has(p.pid) ? 0 : 1, q: panelToque.get(p.pid) || 0 }))
      .sort((a, b) => (a.t - b.t) || (b.q - a.q) || (a.e - b.e) || (b.n - a.n) || (a.i - b.i))
      .map((x) => x.p);
  }

  /* Firma barata de la lista visible: si no cambia, el grid se reutiliza tal cual
     en vez de reconstruir cientos de tarjetas (eso causaba los 4-5 segundos). */
  function firmaGrid() {
    const ps = db().products || [];
    let h = 0;
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      h = ((h * 31) + (p.pid ? p.pid.length : 0) + (Number(p.precio) | 0) + (Number(p.stock) | 0) + (p.activo === false ? 7 : 0)) | 0;
    }
    /* los productos que estan en el talonario van arriba: si entra o sale uno, el orden cambia y la lista se rehace.
       (cambiar solo una cantidad no altera el orden, asi que no cuesta nada) */
    const tal = cart().lines.map((l) => l.pid).join(",");
    return panelCat + "|" + panelQ + "|" + ps.length + "|" + h + "|" + tal + "|st" + (cart().stock === false ? 0 : 1);
  }

  function renderPanel() {
    const c = cart(), t = tot(), n = c.lines.length;
    document.body.classList.add("panel-view");
    /* la lista flotante de sugerencias pertenece a la fila manual anterior */
    const sugVieja = document.getElementById("msug");
    if (sugVieja) { sugVieja.hidden = true; sugVieja.innerHTML = ""; }
    const q = window.PPVoice ? window.PPVoice.norm(panelQ) : String(panelQ || "").toLowerCase();
    const listaProd = ordenarPanel((db().products || []).filter((p) => p.activo !== false && (!catPanel() || p.categoria === catPanel()) && (!q ||
      (window.PPVoice ? window.PPVoice.norm(p.nombre + " " + (p.categoria || "")).includes(q) : String(p.nombre).toLowerCase().includes(q)))));
    const firma = firmaGrid();
    const gridViejo = (firma === window.__firmaPanel) ? $("#pwGrid") : null;
    const actHTML = `<div class="act ${n ? "hay" : ""}" id="actbar">
        <button class="n ${n ? "on" : ""}" id="bNew">LIMPIAR</button>
        <button class="act-plus" id="bPlus" aria-label="Agregar ítem a mano" title="Agregar ítem a mano">${I.plus}<i class="pin ${manual ? "" : "off"}"></i></button>
        <button class="c" id="bPay" ${n ? "" : "disabled"}>COBRAR</button>
      </div>`;
    $("#view").innerHTML = `
      <div class="panel-work">
        <div class="pw-bar">
          <button class="fbtn ${panelCat ? "on" : ""}" id="pwFil" aria-label="Filtrar por categoría" title="Filtrar por categoría" hidden>${I.filtro}</button>
          <div class="pw-cats" id="pwCats">${[...new Set((db().products || []).map((p) => p.categoria).filter(Boolean))].sort().map((c) => {
            const pr = (db().products || []).find((x) => x.categoria === c && x.img);
            const im = pr ? pr.img : "";
            return `<button class="pw-cat ${panelCat === c ? "on" : ""}${panelHover === c ? " hover" : ""}" data-cat="${esc(c)}" title="${esc(c)}">
              <span class="pw-cat-im">${im ? `<img src="${esc(im)}" alt="" loading="lazy">` : `<b>${esc(c.slice(0,2).toUpperCase())}</b>`}</span>
              <em>${esc(c)}</em></button>`;
          }).join("")}<button class="pw-cat ${panelCat === "" ? "on" : ""}${panelHover === "" ? " hover" : ""}" data-cat="" title="Todas"><span class="pw-cat-im pw-cat-todas">${I.items}</span><em>Todas</em></button></div>
          <div class="filtro-pop" id="pwfp" hidden>
            <button class="fopt ${panelCat === "" ? "on" : ""}" data-cat="">Todas las categorías ${I.check}</button>
            ${[...new Set((db().products || []).map((p) => p.categoria).filter(Boolean))].sort().map((c) => `<button class="fopt ${panelCat === c ? "on" : ""}" data-cat="${esc(c)}">${esc(c)} ${I.check}</button>`).join("")}
          </div>
        </div>
        <div class="pgrid pw-grid" id="pwGrid">${listaProd.length ? "" : '<p class="cnt" style="padding:18px">Sin ítems que coincidan.</p>'}</div>
      </div>
      <section class="tick">
        <div class="tal-grip" id="talGrip"><span></span></div>
        <div class="tick-h"><span>ÍTEM</span><span>CANTIDAD</span><span>PRECIO</span><span>TOTAL</span></div>
        <div class="tick-b" id="tickb">${n ? c.lines.map(lineRow).join("") : (manual ? "" : '<div class="tick-empty">Toca + para agregar items</div>')}${manual ? manualRow() : ""}</div>
        <div class="tick-f">
          <div class="line"><span>Subtotal</span><span id="vSub">${money(t.subtotal)}</span></div>
          ${c.itbis ? `<div class="line it"><span>ITBIS (${Math.round(rate() * 100)}%)</span><span id="vIt">+${money(t.itbis)}</span></div>` : ""}
          <div class="tot"><span>TOTAL A COBRAR</span><b id="vTot">${money(t.total)}</b></div>
        </div>
      <div class="pc-sw">
        <label class="pc-sw-it"><span>e-CF</span><button type="button" class="sw ${(window.PPFiscal && window.PPFiscal.activo()) ? "on" : ""}" id="pcEcf" aria-label="Facturacion electronica"></button></label>
        <label class="pc-sw-it"><span>STOCK</span><button type="button" class="sw ${stockActivo() ? "on" : ""}" id="pcStock" aria-label="Descontar existencias"></button></label>
        <button class="pp-voz-pc" id="vozPC" type="button" data-mic="1" aria-label="Venta por voz">
          <span class="pvm">${I.mic}</span><em>Vender por voz</em>
        </button>
      </div>
        ${actHTML}
      </section>`;
    engancharArrastreTalonario();
    const pcEcf = $("#pcEcf");
    if (pcEcf) pcEcf.onclick = () => {
      if (!window.PPFiscal) return;
      window.PPFiscal.setActivo(!window.PPFiscal.activo());
      pcEcf.classList.toggle("on", !!window.PPFiscal.activo());
      toast(window.PPFiscal.activo() ? "e-CF activo: la venta emite comprobante" : "e-CF apagado");
      tap(); render();
    };
    const pcStock = $("#pcStock");
    if (pcStock) pcStock.onclick = () => {
      const cc = (typeof cart === "function" ? cart() : db().cart) || (db().cart = { lines: [], itbis: false });
      cc.stock = !stockActivo(); window.PPStore.save();
      pcStock.classList.toggle("on", stockActivo());
      toast(cc.stock ? "Stock activo: cada venta descuenta existencias" : "Stock apagado: la venta no descuenta inventario");
      tap(); render();
    };
    const pwq = $("#pwq");
    if (pwq) pwq.oninput = (e) => {
      panelQ = e.target.value;
      const qq = window.PPVoice ? window.PPVoice.norm(panelQ) : panelQ.toLowerCase();
      const prod = ordenarPanel((db().products || []).filter((p) => p.activo !== false && (!panelCat || p.categoria === panelCat) && (!qq ||
        (window.PPVoice ? window.PPVoice.norm(p.nombre + " " + (p.categoria || "")).includes(qq) : String(p.nombre).toLowerCase().includes(qq)))));
      const g = $("#pwGrid");
      if (g) g.innerHTML = prod.length ? prod.map((p) => pcardCS(p)).join("") : '<p class="cnt" style="padding:18px">Sin ítems que coincidan.</p>';
    };
    /* en PC la lista muestra 5 productos de un vistazo, sin tener que deslizar */
    if (esPC()) {
      const tb = $("#tickb");
      if (tb) requestAnimationFrame(() => {
        const t = $("#tickb"); if (!t) return;
        const r0 = t.querySelector(".row");
        const h0 = r0 ? r0.getBoundingClientRect().height : 0;   /* una sola lectura de diseno por repintado */
        const hFila = h0 > 20 ? h0 : 42;
        t.style.maxHeight = Math.round(hFila * 5 + 4) + "px";
      });
    }
    const pwFil = $("#pwFil"), pwfp = $("#pwfp");
    if (pwFil && pwfp) {
      pwFil.onclick = () => alternarFiltro(pwFil, pwfp);
      $$("[data-cat]", pwfp).forEach((b) => (b.onclick = () => {
        panelCat = b.dataset.cat; pwfp.hidden = true; pwFil.classList.remove("abierto");
        pwFil.classList.toggle("on", !!panelCat); renderPanel();
      }));
    }
    /* categorias circulares (PC): filtran igual que el popover */
    const pwCats = $("#pwCats");
    if (pwCats) {
      const pintarPanelSuave = () => {
        const g = $("#pwGrid");
        if (!g) return;
        const q2 = window.PPVoice ? window.PPVoice.norm(panelQ) : String(panelQ || "").toLowerCase();
        const ce = catPanel();
        const L = ordenarPanel((db().products || []).filter((p) => p.activo !== false && (!ce || p.categoria === ce) &&
          (!q2 || (window.PPVoice ? window.PPVoice.norm(p.nombre + " " + (p.categoria || "")).includes(q2)
            : String(p.nombre).toLowerCase().includes(q2)))));
        g.innerHTML = L.map(pcardCS).join("");
        g.classList.add("suave");
        setTimeout(() => g.classList.remove("suave"), 220);
      };
      pwCats.onclick = (e) => {
        const b = e.target.closest(".pw-cat");
        if (!b) return;
        panelCat = b.dataset.cat || "";
        panelHover = null;
        renderPanel();
      };
      const conPuntero = window.matchMedia && window.matchMedia("(hover:hover)").matches;
      if (conPuntero) {
        let pend = null;
        pwCats.onmouseover = (e) => {
          const b = e.target.closest(".pw-cat");
          if (!b) return;
          const c = b.dataset.cat || "";
          if (c === (panelHover !== null ? panelHover : panelCat)) return;
          panelHover = c;
          pwCats.querySelectorAll(".pw-cat").forEach((x) => x.classList.toggle("hover", x === b));
          clearTimeout(pend);
          pend = setTimeout(pintarPanelSuave, 55);
        };
        pwCats.onmouseleave = () => {
          if (panelHover === null) return;
          panelHover = null;
          pwCats.querySelectorAll(".pw-cat").forEach((x) => x.classList.remove("hover"));
          clearTimeout(pend);
          pend = setTimeout(pintarPanelSuave, 40);
        };
      }
    }
    /* Se reutiliza el grid anterior: mismo contenido, cero reconstruccion */
    if (gridViejo) {
      const nuevoG = $("#pwGrid");
      if (nuevoG && gridViejo.isConnected === false) {
        nuevoG.replaceWith(gridViejo);
      }
    }
    window.__firmaPanel = firma;
    (function llenarPorLotes() {
      const g = $("#pwGrid");
      if (!g || g.children.length || !listaProd.length) return;
      const LOTE = 60;
      let i = 0;
      const pintar = () => {
        const fin = Math.min(i + LOTE, listaProd.length);
        const tpl = document.createElement("template");
        tpl.innerHTML = listaProd.slice(i, fin).map((p) => pcardCS(p)).join("");
        g.appendChild(tpl.content);
        i = fin;
        if (i >= listaProd.length) window.__masPanel = null;
      };
      pintar();
      window.__masPanel = pintar;
      const v = $("#view");
      if (v && !v.__lotePanel) {
        v.__lotePanel = true;
        v.addEventListener("scroll", () => {
          if (window.__masPanel && v.scrollTop + v.clientHeight > v.scrollHeight - 700) window.__masPanel();
        }, { passive: true });
      }
    })();
    /* Distintivos del talonario: solo se toca la clase de cada tarjeta, sin repintar */
    (function refrescarBadges() {
      const g = $("#pwGrid"); if (!g) return;
      const lineas = cart().lines || [];
      const mapa = {};
      lineas.forEach((l) => { mapa[l.pid] = l.cant; });
      g.querySelectorAll(".pcard").forEach((el) => {
        const cant = mapa[el.dataset.p] || 0;
        const sel = cant > 0;
        if (el.classList.contains("sel") !== sel) el.classList.toggle("sel", sel);
        let b = el.querySelector(".qbadge");
        if (sel) {
          if (!b) { b = document.createElement("i"); b.className = "qbadge"; el.insertBefore(b, el.firstChild); }
          if (b.textContent !== String(cant)) b.textContent = cant;
        } else if (b) b.remove();
        refrescarSub(el);
        const aria = sel ? "true" : "false";
        if (el.getAttribute("aria-pressed") !== aria) el.setAttribute("aria-pressed", aria);
      });
    })();
    const grid = $("#pwGrid");
    if (grid) grid.onclick = (e) => {
      const b = e.target.closest(".pcard");
      if (!b) return;
      const p = productoDeTarjeta(b);
      if (!p) { render(); return; }
      panelToque.set(p.pid, Date.now());     /* el ultimo producto tocado va primero, igual que en movil */
      addLine(p, 1); S.save();
      const pos = pwq ? pwq.selectionStart : 0;
      requestAnimationFrame(render);
      const n2 = $("#pwq"); if (n2) { n2.focus(); n2.setSelectionRange(pos, pos); }
    };
    if (window.PPUI && window.PPUI.alDock) window.PPUI.alDock();
    const bBuscar = $("#bSearch");
    if (bBuscar) bBuscar.onclick = () => { if (esPC()) return openSearch(); abrirCatalogo(true); };
    const bLista = $("#bList");
    if (bLista) bLista.onclick = () => openOrder("");
    $("#bPlus").onclick = () => {
      /* siempre se puede agregar a mano: el talonario muestra 5 y el resto se desliza */
      manual = true; render(); const f = $("#mnm"); f && f.focus();
    };
    if (manual) { bindManual(); bindSugerencias(); }
    /* El control de ITBIS vive ahora en el catalogo (#csItbis); el talonario ya no muestra la etiqueta FISCAL. */
    /* LIMPIAR: vacia el talonario y reinicia los valores de la venta actual (productos, fila manual, busqueda y texto de la lista).
       Los ajustes ITBIS y STOCK se conservan porque son preferencias del comercio, no datos de esta venta. El talonario sigue abierto, ya vacio. */
    $("#bNew").onclick = () => {
      const limpiar = () => {
        cart().lines = []; manual = false; panelToque.clear && panelToque.clear();
        try { csQ = ""; const q = document.getElementById("csQ"); if (q) { q.value = ""; q.style.height = ""; } guardarOrderTexto(""); if (window.PPListaCampo) { window.PPListaCampo.pintar(); window.PPListaCampo.crecer(); } } catch (_) {}
        S.save(); render(); tap();
        toast("Talonario limpio");
      };
      if (!cart().lines.length && !manual) return;
      if (!cart().lines.length) return limpiar();
      confirmar({ titulo: "Limpiar el talonario", texto: "Se quitaran todos los ítems del talonario. Esta accion no se puede deshacer.", ok: "Limpiar", cancelar: "Cancelar", peligro: true, icono: I.trash }, limpiar);
    };
    $("#bPay").onclick = openPay;
    bindMicGestos();
    sincronizarCatalogo();
    $$(".row .q").forEach((inp) => (inp.onchange = () => {
      const v = parseFloat(String(inp.value).replace(",", "."));
      const i = +inp.dataset.i;
      if (!(v > 0)) cart().lines.splice(i, 1); else cart().lines[i].cant = v;
      S.save(); render();
    }));
    /* el precio tambien se puede corregir en la misma fila */
    $$(".row .p").forEach((inp) => (inp.onchange = () => {
      const v = parseFloat(String(inp.value).replace(",", "."));
      const i = +inp.dataset.i;
      if (!(v >= 0)) { render(); return toast("Precio no valido"); }
      cart().lines[i].precio = v; S.save(); render();
    }));
    bindSwipeRows(); bindSwipeManual(); ajustarAltoTalonario();
    renderListen();
    bindAbrirInventario();
  }

  /* Deslizar desde el borde izquierdo abre la barra de inventario. */
  let abriendoInv = false;
  function bindAbrirInventario() {
    const v = $("#view");
    if (!v || abriendoInv) return;
    abriendoInv = true;
    let x0 = 0, y0 = 0, activo = false, borde = "";
    v.addEventListener("touchstart", (e) => {
      if (e.touches.length !== 1) return;
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
      const w = window.innerWidth;
      borde = x0 < 26 ? "izq" : x0 > w - 26 ? "der" : "";
      activo = !!borde;
    }, { passive: true });
    v.addEventListener("touchmove", (e) => {
      if (!activo) return;
      const dx = e.touches[0].clientX - x0, dy = e.touches[0].clientY - y0;
      if (Math.abs(dy) > Math.abs(dx)) { activo = false; return; }
      /* desde el borde izquierdo se abre arrastrando a la derecha; desde el derecho, a la izquierda */
      if ((borde === "izq" && dx > 66) || (borde === "der" && dx < -66)) { activo = false; openSearch(); }
    }, { passive: true });
    v.addEventListener("touchend", () => { activo = false; });
  }

  /* --- v203: control de existencias --- */
  function stockActivo() { try { const c = cart(); return !(c && c.stock === false); } catch (_) { return false; } }
  function faltaStock(p, extra) {
    try {
      if (!stockActivo() || !p || p.tipo === "servicio" || typeof p.stock !== "number") return false;
      const c = cart();
      const ya = (c.lines.find((l) => l.pid === p.pid) || {}).cant || 0;
      return (p.stock - ya - (extra || 0)) < 0;
    } catch (_) { return false; }
  }
  function addLine(p, cant) {
    if (faltaStock(p, cant)) { toast("Ítem agotado. No hay existencias disponibles"); return false; }
    const c = cart();
    const ex = c.lines.find((l) => l.pid === p.pid);
    if (ex) ex.cant = S.round2(ex.cant + cant);
    else c.lines.push({ pid: p.pid, nombre: p.nombre, precio: p.precio, unidad: p.unidad, cant, ...(p.tipo === "servicio" ? { tipo: "servicio" } : {}) });
    S.save();
  }

  /* ---------- Hojas ---------- */
  /* Icono segun el titulo de cada ventana (tambien aplica a las hojas de extra.js). */
  const ICONO_HOJA = [
    [/^agregar producto|^buscar|^inventario|^catalogo/i, "box"], [/^men/i, "compass"], [/^categor|^filtrar/i, "filtro"], [/lista de pedido/i, "list"], [/confirmar pedido/i, "check"],
    [/^cobrar/i, "wallet"], [/venta registrada/i, "ok"], [/detalle del pedido/i, "order"],
    [/nuevo cliente|editar cliente/i, "userplus"], [/abono/i, "wallet"], [/proveedor/i, "truck2"],
    [/crear producto|editar producto/i, "box"], [/entrar a la caja/i, "users"],
  ];
  function iconoDe(t) { for (const [re, k] of ICONO_HOJA) if (re.test(t)) return k; return null; }
  function decorar(s) {
    $$(".sh-h h2", s).forEach((h) => {
      if (h.querySelector(".hi")) return;
      /* el menu lateral ya lleva su logo: no se le pone la casita */
      if (h.closest(".mnu-head")) return;
      const k = iconoDe(h.textContent.trim()) || (/^[A-Za-z]/.test(h.textContent) ? "home" : null);
      if (k && I[k]) h.insertAdjacentHTML("afterbegin", `<span class="hi">${I[k]}</span>`);
    });
    /* el boton cerrar de cualquier hoja usa el cierre animado */
    $$(".sh-x", s).forEach((b) => {
      if (/✕/.test(b.textContent) || b.id === "x") b.addEventListener("click", (e) => { e.stopImmediatePropagation(); closeSheet(); }, true);
    });
  }
  function sheet(html, onClose, opts) {
    closeSheet(true);
    const lado = opts && opts.lado;
    const m = document.createElement("div"); m.className = "mask"; m.id = "mask";
    const alto = opts && opts.alto;
    const s = document.createElement("section"); s.className = "sheet" + (lado ? " side" : "") + (alto ? " alto" : ""); s.id = "sheet";
    s.innerHTML = '<div class="grip"></div>' + html;
    $("#layer").append(m, s);
    decorar(s);
    if (lado) bindCerrarLado(s);
    else if (!alto) bindCerrarAbajo(s);
    const t0 = Date.now();
    /* el mismo toque que abre la hoja no debe cerrarla */
    m.onclick = () => { if (Date.now() - t0 < 320) return; closeSheet(); onClose && onClose(); };
    /* boton atras de Android: primero cierra esta hoja, luego vuelve a la pantalla anterior */
    if (window.PPRuta) {
      s._capa = true;
      /* el atras ya saco la capa del historial: se marca antes de cerrar para no pedir otro atras */
      window.PPRuta.abrirCapa(() => { s._capa = false; closeSheet(); onClose && onClose(); }, "sheet");
    }
    return s;
  }
  /* La barra lateral se oculta deslizandola hacia la derecha. */
  /* El panel de productos se cierra arrastrandolo hacia la derecha: sigue el dedo
     y, si no se completa, vuelve a su sitio con una curva suave. */
  /* El panel de productos se cierra arrastrandolo hacia la derecha desde cualquier
     punto: sigue el dedo, se atenua mientras sale y, si no se completa, vuelve. */
  function bindCerrarPanel(s) {
    let x0 = 0, y0 = 0, dx = 0, dy = 0;
    let activo = false, decidido = false, horizontal = false;
    const ancho = () => s.getBoundingClientRect().width || 360;

    s.addEventListener("touchstart", (e) => {
      if (e.touches.length !== 1) return;
      const t = e.target;
      if (t && t.closest && t.closest("input,textarea")) { activo = false; return; }
      activo = true; decidido = false; horizontal = false;
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; dy = 0;
    }, { passive: true });

    s.addEventListener("touchmove", (e) => {
      if (!activo) return;
      const t = e.touches[0];
      const mx = t.clientX - x0, my = t.clientY - y0;
      if (!decidido) {
        if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
        decidido = true;
        horizontal = Math.abs(mx) > Math.abs(my) * 1.25 && mx > 0;
        if (!horizontal) { activo = false; return; }   /* es un scroll: se deja pasar */
      }
      if (!horizontal) return;
      e.preventDefault();
      dx = Math.max(0, mx);
      const k = dx < 140 ? dx : 140 + (dx - 140) * 0.45;
      s.style.transition = "none";
      s.classList.add("arrastrando");
      s.style.transform = "translateX(" + k + "px)";
      s.style.opacity = String(Math.max(0.4, 1 - k / (ancho() * 1.1)));
    }, { passive: false });

    const soltar = () => {
      if (!activo) { return; }
      activo = false;
      if (!horizontal) return;
      horizontal = false;
      s.classList.remove("arrastrando");
      if (dx > Math.min(150, ancho() * 0.26)) {
        s.style.transition = "transform .3s cubic-bezier(.4,0,.7,.3), opacity .26s ease";
        s.style.transform = "translateX(106%)";
        s.style.opacity = "0";
        setTimeout(() => closeSheet(), 260);
      } else {
        s.style.transition = "transform .34s cubic-bezier(.22,1,.3,1), opacity .22s ease";
        s.style.transform = ""; s.style.opacity = "";
      }
      dx = 0;
    };
    s.addEventListener("touchend", soltar);
    s.addEventListener("touchcancel", soltar);
  }

  function bindCerrarLado(s) {
    let x0 = 0, dx = 0, activo = false;
    s.addEventListener("touchstart", (e) => {
      if (e.touches.length !== 1) return;
      x0 = e.touches[0].clientX; dx = 0; activo = true;
      s.classList.add("arrastrando");
    }, { passive: true });
    s.addEventListener("touchmove", (e) => {
      if (!activo) return;
      dx = Math.max(0, e.touches[0].clientX - x0);
      s.style.transform = "translateX(" + dx + "px)";
      /* se difumina a la par que se corre, para que no salte al soltar */
      const ancho = s.offsetWidth || 300;
      const k = Math.min(1, dx / ancho);
      s.style.opacity = String(1 - k * 0.35);
      const m = document.getElementById("mask");
      if (m) m.style.opacity = String(1 - k);
      /* la flecha avisa: a la derecha se oculta, al arrastrar apunta a la izquierda */
      const fl = s.querySelector(".flecha-lado svg");
      if (fl) fl.style.transform = "rotate(" + Math.min(180, Math.round(dx * 1.8)) + "deg)";
    }, { passive: true });
    const soltar = () => {
      if (!activo) return;
      activo = false; s.classList.remove("arrastrando");
      const fl = s.querySelector(".flecha-lado svg");
      if (fl) fl.style.transform = "";
      const ancho = s.offsetWidth || 300;
      const m = document.getElementById("mask");
      if (dx > ancho * 0.3) {
        /* termina el recorrido hasta fuera, con la misma suavidad del dedo */
        s.style.transition = "transform .24s cubic-bezier(.4,0,.8,.4),opacity .24s ease";
        s.style.transform = "translateX(" + (ancho + 12) + "px)";
        s.style.opacity = "0";
        if (m) { m.style.transition = "opacity .24s ease"; m.style.opacity = "0"; }
        setTimeout(() => { s.style.transition = ""; s.style.opacity = ""; if (m) { m.style.transition = ""; m.style.opacity = ""; } closeSheet(true); }, 240);
      } else {
        s.style.transition = "transform .22s cubic-bezier(.22,1,.3,1),opacity .22s ease";
        s.style.transform = "translateX(0)";
        s.style.opacity = "";
        if (m) { m.style.transition = "opacity .22s ease"; m.style.opacity = ""; }
        setTimeout(() => { s.style.transition = ""; if (m) m.style.transition = ""; }, 230);
      }
      dx = 0;
    };
    s.addEventListener("touchend", soltar);
    s.addEventListener("touchcancel", soltar);
  }

  /* Cerrar una hoja deslizandola hacia la derecha (solo gestos horizontales). */
  /* Cerrar la hoja deslizando hacia abajo: sigue el dedo y, al soltar, se decide
     si vuelve a su sitio o se cierra, con una curva suave. Se puede tomar desde
     el asa o desde cualquier parte de la hoja que no sea un campo o un boton. */
  function bindCerrarAbajo(s) {
    let y0 = 0, dy = 0, activo = false, ignorar = false, alto = 0;
    const esControl = (el) => !!(el && el.closest && el.closest("input,textarea,select,button,.fopt,.pcard,.ec-f,.dl,.aviso,img,a"));
    s.addEventListener("touchstart", (e) => {
      if (e.touches.length !== 1) return;
      if (esControl(e.target)) { activo = false; ignorar = true; return; }
      ignorar = false; activo = true;
      y0 = e.touches[0].clientY; dy = 0;
      alto = s.getBoundingClientRect().height || 420;
    }, { passive: true });
    s.addEventListener("touchmove", (e) => {
      if (!activo || ignorar) return;
      const my = e.touches[0].clientY - y0;
      /* si sube por encima del punto inicial, la hoja vuelve sola a su sitio */
      if (my <= 0) { dy = 0; s.style.transform = ""; s.style.opacity = ""; return; }
      dy = my;
      const k = dy < 140 ? dy : 140 + (dy - 140) * 0.5;   /* resistencia suave */
      s.style.transition = "none";
      s.classList.add("arrastrando");
      s.style.transform = "translate(-50%," + k + "px)";
      s.style.opacity = String(Math.max(0.45, 1 - k / (alto * 1.15)));
    }, { passive: true });
    const soltar = () => {
      if (!activo || ignorar) { activo = false; return; }
      activo = false;
      s.classList.remove("arrastrando");
      /* solo se cierra si se arrastro casi hasta el final */
      if (dy > alto * 0.45) {
        s.style.transition = "transform .26s cubic-bezier(.4,0,.75,.35), opacity .22s ease";
        s.style.transform = "translate(-50%," + (alto + 40) + "px)";
        s.style.opacity = "0";
        const capa = $("#layer");
        setTimeout(() => { if (capa && $("#sheet") === s) capa.innerHTML = ""; }, 250);
      } else {
        s.style.transition = "transform .34s cubic-bezier(.22,1,.3,1), opacity .24s ease";
        s.style.transform = ""; s.style.opacity = "";
      }
      dy = 0;
    };
    s.addEventListener("touchend", soltar);
    s.addEventListener("touchcancel", soltar);
  }

  function bindCerrarDerecha(s, handle) {
    const zona = handle || s;
    let x0 = 0, y0 = 0, dx = 0, activo = false, vertical = false;
    zona.addEventListener("touchstart", (e) => {
      if (e.touches.length !== 1) return;
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; activo = true; vertical = false;
      s.classList.add("arrastrando");
    }, { passive: true });
    zona.addEventListener("touchmove", (e) => {
      if (!activo) return;
      const mx = e.touches[0].clientX - x0, my = e.touches[0].clientY - y0;
      if (!vertical && Math.abs(my) > Math.abs(mx) && Math.abs(my) > 12) { vertical = true; activo = false; s.style.transform = ""; s.classList.remove("arrastrando"); return; }
      if (vertical) return;
      dx = Math.max(0, mx);
      s.style.transform = "translateX(" + dx + "px)";
    }, { passive: true });
    const soltar = () => {
      if (!activo) return;
      activo = false; s.classList.remove("arrastrando");
      s.style.transform = "";
      if (dx > 70) closeSheet();
      dx = 0;
    };
    zona.addEventListener("touchend", soltar);
    zona.addEventListener("touchcancel", soltar);
  }

  /* Cierre con desvanecimiento. closeSheet(true) cierra de golpe (cuando se reemplaza por otra hoja). */
  function closeSheet(ya) {
    const layer = $("#layer");
    { const sh0 = $("#sheet");
      if (sh0 && sh0._capa && window.PPRuta) {
        sh0._capa = false;
        /* limpieza interna (ya === true, al abrir otra hoja encima): la capa se retira sin pedir atras */
        if (ya === true) window.PPRuta.retirar(); else window.PPRuta.cerroSola();
      } }
    if (ya === true || !layer.firstChild) { layer.innerHTML = ""; return; }
    const sh = $("#sheet"), mk = $("#mask");
    if (!sh || sh.classList.contains("out")) return;
    /* si viene de un arrastre, ya salio de la pantalla: no se vuelve a animar */
    if (sh.classList.contains("arrastrando") || (sh.style.transform || "").includes("-50%,")) {
      layer.innerHTML = ""; return;
    }
    sh.classList.add("out"); mk && mk.classList.add("out");
    /* solo se limpia si esa hoja sigue siendo la actual: asi una hoja nueva no desaparece */
    setTimeout(() => { if ($("#sheet") === sh) layer.innerHTML = ""; }, 230);
  }

  /* ----- Buscar producto: tarjetas en dos columnas ----- */
  /* ---------- Barra de inventario (pantalla completa) ---------- */
  let invCat = "";
  const invToque = new Map();   /* pid -> momento del ultimo toque (para subir los recientes) */
  let invRec = false;
  let invGrabando = false;

  function openSearch() {
    const s = sheet(`<div class="inv">
      <div class="inv-h">
        <div class="inv-tt"><span class="hi">${I.cart}</span><h2>Catalogo</h2></div>
        <button class="inv-b rnd" id="x" aria-label="Cerrar">${I.chev}</button>
      </div>
      <div class="inv-c">
        <div class="invrow">
          <div class="search inv-search">
            ${I.search}<input id="q" placeholder="Buscar" autocomplete="off">
          </div>
          <button class="inv-b rnd" id="invFil" aria-label="Filtrar por categoria">${I.filtro}</button>
        </div>
        <div class="inv-filtro" id="invCatList" hidden></div>
      </div>
      <div class="inv-lista"><div class="pgrid" id="res"></div></div>

    </div>`, () => { window.PPVoice.stopDictation(); invRec = false; }, { alto: true });
    decorar(s);
    bindCerrarPanel(s);

    const q = $("#q", s), res = $("#res", s);
    const cats = () => [...new Set(db().products.map((p) => p.categoria).filter(Boolean))].sort();

    const enCarrito = (pid) => cart().lines.filter((l) => l.pid === pid).reduce((x, l) => x + l.cant, 0);

    /* lista ordenada: primero lo que esta en el talonario, lo mas reciente arriba */
    const ordenar = (list) => list.slice().sort((a, b) => {
      const ca = enCarrito(a.pid) > 0 ? 1 : 0, cb = enCarrito(b.pid) > 0 ? 1 : 0;
      if (ca !== cb) return cb - ca;
      if (ca && cb) return (invToque.get(b.pid) || 0) - (invToque.get(a.pid) || 0);
      return 0;
    });

    const filtrar = () => {
      const t = window.PPVoice.norm(q.value);
      return db().products.filter((p) => p.activo !== false
        && (!invCat || p.categoria === invCat)
        && (!t || window.PPVoice.norm(p.nombre).includes(t)));
    };

    const marcar = () => {
      $$(".pcard", res).forEach((el) => {
        const n = enCarrito(el.dataset.p);
        let b = el.querySelector(".cntb");
        if (n > 0) {
          if (!b) { b = document.createElement("i"); b.className = "cntb"; el.append(b); }
          b.textContent = num(n); el.classList.add("in");
        } else { if (b) b.remove(); el.classList.remove("in"); }
      });
    };

    const pintar = (animar) => {
      const antes = new Map();
      if (animar) $$(".pcard", res).forEach((el) => antes.set(el.dataset.p, el.getBoundingClientRect()));
      const list = ordenar(filtrar());
      res.innerHTML = list.length ? list.map((p) => pcard(p)).join("") : '<div class="empty">Sin ítems con ese filtro.</div>';
      $$(".pcard", res).forEach((el) => (el.onclick = () => {
        const p = db().products.find((x) => x.pid === el.dataset.p);
        if (!p) return;
        addLine(p, 1);
        invToque.set(p.pid, Date.now());
        tap();
        el.classList.remove("hit"); void el.offsetWidth; el.classList.add("hit");
        render();
        pintar(true);   /* el producto sube solo hacia la parte superior */
      }));
      /* cada tarjeta viaja de su posicion anterior a la nueva */
      if (animar) $$(".pcard", res).forEach((el) => {
        const a = antes.get(el.dataset.p);
        if (!a) return;
        const b = el.getBoundingClientRect();
        const dx = a.left - b.left, dy = a.top - b.top;
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
        el.style.transition = "none";
        el.style.transform = `translate(${dx}px,${dy}px)`;
        requestAnimationFrame(() => {
          el.style.transition = "transform .38s cubic-bezier(.22,.9,.3,1)";
          el.style.transform = "";
        });
      });
      marcar();
    };

    /* filtro por categoria, dentro de la misma barra */
    const panel = $("#invCatList", s);
    const pintarCats = () => {
      panel.innerHTML = [["", "Todas las categorias"], ...cats().map((c) => [c, c])]
        .map(([v, t]) => `<button class="fopt ${invCat === v ? "on" : ""}" data-cat="${esc(v)}">${esc(t)} ${I.check}</button>`).join("");
      $$("[data-cat]", panel).forEach((b) => (b.onclick = () => {
        invCat = b.dataset.cat;
        $("#invFil", s).classList.toggle("on", !!invCat);
        panel.hidden = true; $("#invFil", s).classList.remove("abierto");
        pintar(false);
      }));
    };
    pintarCats();
    $("#invFil", s).classList.toggle("on", !!invCat);
    $("#invFil", s).onclick = () => alternarFiltro($("#invFil", s), panel);
    q.oninput = () => pintar(false);
    $("#x", s).onclick = () => closeSheet();
    pintar(false);



  }

  /* ---------- Bolsa por voz: se mantiene pulsada 0.5 s, se habla y al soltar se agrega ----------
     Soltar  -> procesa el pedido.
     Deslizar hacia arriba mientras se mantiene -> queda grabando a manos libres (se puede
     recorrer el catalogo). Un toque despues termina y agrega. */
  function bindBolsa(sheetEl, refrescar, ids) {
    ids = ids || {};
    const idFab = ids.fab || "bagFab", idInd = ids.ind || "bagInd", idTx = ids.tx || "bagIndTx";
    const fab = $("#" + idFab, sheetEl);
    if (!fab) return;
    let down = false, largo = false, libre = false, x0 = 0, y0 = 0, tmr = null;

    const pintar = (modo) => {
      fab.classList.toggle("rec", modo === "rec");
      fab.classList.toggle("libre", modo === "libre");
      const i = fab.querySelector("i");
      if (i) i.innerHTML = modo === "rec" ? I.sendarrow : (modo === "libre" ? I.check : I.bag);
      if (i && modo === "rec") centrarIconoEnCirculo(i);
      const ind = $("#" + idInd, sheetEl);
      const tx = $("#" + idTx, sheetEl);
      if (ind) {
        ind.hidden = !modo;
        ind.className = "bag-ind " + (modo || "");
      }
      const hint = $("#bagIndHint", sheetEl);
      if (tx) tx.textContent = modo === "libre" ? "Manos libres, toca para terminar" : "Escuchando el pedido";
      if (hint) hint.textContent = modo === "libre" ? "Suelta y toca la bolsa para terminar" : "Desliza hacia arriba para manos libres";
    };

    const iniciar = () => {
      largo = true;
      micVibra([35, 25, 60]);
      pintar("rec");
      (async () => {
        try {
          if (window.PPVoice.canRecord()) await window.PPVoice.startRecording();
        } catch (_) { toast("Sin acceso al microfono"); }
      })();
    };

    const terminar = async (manualTap) => {
      if (!largo) return;
      largo = false; libre = false;
      pintar("");
      const icono = fab.querySelector("i");
      if (icono) icono.innerHTML = I.clock;
      fab.classList.add("wait");
      let texto = "";
      try {
        texto = await window.PPVoice.recordAndTranscribe();
      } catch (_) { texto = ""; }
      fab.classList.remove("wait");
      if (icono) icono.innerHTML = I.bag;
      if (!texto) { if (manualTap) toast("No se pudo transcribir el pedido"); return; }
      showProc();
      let r = { lines: [] };
      try { r = await window.PPVoice.interpret(texto, db().products); } catch (_) {}
      const p = $("#proc"); if (p) p.remove();
      const lines = (r && r.lines) || [];
      if (!lines.length) { toast("No se reconocio ningun ítem"); return; }
      const antes = cart().lines.length;
    agregarDirecto(r, { cobrar: false });
    if (cart().lines.length > antes) { setTimeout(abrirTalonario, 260); }
      lines.forEach((l) => invToque.set(l.pid, Date.now()));
      micVibra(45);
      toast("Agregado a la bolsa");
      if (refrescar) refrescar();
    };

    const soltar = () => {
      if (!down) return;
      down = false; clearTimeout(tmr);
      if (!largo) return;                 /* fue un toque corto: nada */
      if (libre) { tap(); return; }       /* en manos libres un toque termina */
      terminar(false);
    };

    fab.addEventListener("touchstart", (e) => {
      e.preventDefault();
      if (largo && libre) { terminar(true); return; }   /* toque para cerrar en manos libres */
      const t = e.touches[0];
      down = true; largo = false; libre = false; x0 = t.clientX; y0 = t.clientY;
      micVibra(12);
      tmr = setTimeout(() => { if (down) iniciar(); }, 500);
    }, { passive: false });

    fab.addEventListener("touchmove", (e) => {
      if (!down || !largo) return;
      const t = e.touches[0];
      const dy = t.clientY - y0;
      if (!libre && dy < -50) {           /* deslizar arriba = manos libres */
        libre = true; micVibra([30, 20, 40]);
        pintar("libre");
      }
    }, { passive: true });

    fab.addEventListener("touchend", (e) => { e.preventDefault(); soltar(); });
    fab.addEventListener("touchcancel", () => { down = false; clearTimeout(tmr); });

    /* con raton: mantener tambien graba */
    fab.addEventListener("mousedown", () => {
      if (largo && libre) { terminar(true); return; }
      down = true; largo = false; libre = false; micVibra(12);
      tmr = setTimeout(() => { if (down) iniciar(); }, 500);
    });
    fab.addEventListener("mouseup", () => soltar());
  }

  /* Dictado dentro del inventario: agrega al talonario sin salir de la barra. */
  async function vozInventario(btn, refrescar) {
    const listo = (on) => { btn.classList.toggle("on", on); btn.innerHTML = on ? I.stop : I.mic; };
    const aplicar = async (text) => {
      const t = String(text || "").trim();
      if (!t) { toast("No se escucho nada"); return; }
      showProc();
      const r = await window.PPVoice.interpret(t, db().products);
      $("#proc") && $("#proc").remove();
      agregarDirecto(r, { cobrar: true });
      (r.lines || []).forEach((l) => invToque.set(l.pid, Date.now()));
      if (refrescar) refrescar();
    };
    if (invRec) { invRec = false; listo(false); window.PPVoice.stopDictation(); return; }

    if (window.PPVoice.usarNavegador()) {
      invRec = window.PPVoice.startDictation(() => {}, (txt) => { invRec = false; listo(false); aplicar(txt); },
        () => { invRec = false; listo(false); toast("El dictado no esta disponible aqui"); },
        async () => {          /* el navegador no pudo: se graba y transcribe con el telefono o la nube */
          invRec = false;
          if (!window.PPVoice.canRecord()) { listo(false); toast("El dictado no esta disponible aqui"); return; }
          try { await window.PPVoice.startRecording(); invGrabando = true; listo(true); toast("Grabando. Toca el cuadro para terminar."); }
          catch (_) { listo(false); toast("Sin acceso al microfono"); }
        });
      if (invRec) listo(true);
      return;
    }
    /* sin dictado del navegador: se graba y al tocar otra vez se transcribe */
    if (!window.PPVoice.canRecord()) return toast("Este navegador no permite dictar");
    if (invGrabando) {
      invGrabando = false; listo(false);
      try { aplicar(await window.PPVoice.recordAndTranscribe()); }
      catch (_) { toast("No se pudo transcribir"); }
      return;
    }
    try {
      await window.PPVoice.startRecording();
      invGrabando = true; listo(true); toast("Grabando. Toca el cuadro para terminar.");
    } catch (_) { listo(false); toast("Sin acceso al microfono"); }
  }

  /* ----- Lista de pedido con IA ----- */
  let orderRec = false;
  /* El texto de la lista vive aparte: sobrevive a cerrar la hoja, salir o recargar la app.
     Solo se borra al confirmar el cobro o si el usuario lo vacia a mano. */
  const ORDER_KEY = "pedipos.listaPedido";
  const orderTexto = () => { try { return localStorage.getItem(ORDER_KEY) || ""; } catch (_) { return ""; } };
  const guardarOrderTexto = (v) => { try { localStorage.setItem(ORDER_KEY, v == null ? "" : v); } catch (_) {} };
  window.PPOrder = { leer: orderTexto, borrar: () => guardarOrderTexto("") };

  /* Los tres avisos del talonario: lista pendiente, fila manual y numero de productos. */
  function pintarIndicadores() {
    const pinL = document.querySelector("#bList .pin");
    if (pinL) pinL.classList.toggle("off", !orderTexto().trim());
    const pinM = document.querySelector("#bPlus .pin");
    if (pinM) pinM.classList.toggle("off", !manual);
    const bub = document.querySelector("#bSearch .bub");
    if (bub) { const n = cart().lines.length; bub.textContent = String(n); bub.classList.toggle("off", !n); }
  }
  window.PPIndicadores = pintarIndicadores;

  function openOrder(initial) {
    const arranque = (initial != null && initial !== "") ? initial : orderTexto();
    const s = sheet(`<div class="sh-h"><h2>Lista de pedido</h2><button class="sh-x" id="x">${I.xDown}</button></div>
      <textarea class="ta baja" id="ta" placeholder="Escribe el pedido: dos leches, media libra de arroz...">${esc(arranque)}</textarea>
      <div class="sh-f solo"><button class="big" id="go">${I.spark} <span class="bl">Procesar pedido</span></button></div>`);
    $("#x", s).onclick = () => { window.PPVoice.stopDictation(); closeSheet(); pintarIndicadores(); };
    const ta = $("#ta", s), go = $("#go", s);
    ta.value = arranque;
    ta.oninput = () => guardarOrderTexto(ta.value);
    setTimeout(() => ta.focus(), 220);
    go.onclick = async () => {
      const text = ta.value.trim();
      if (!text) return toast("Escribe el pedido");
      guardarOrderTexto(ta.value);
      go.disabled = true; go.innerHTML = '<span class="bar" id="bar" style="width:4%"></span><span class="spin" style="border-color:#fff;border-top-color:transparent"></span><span id="pc">Procesando... 4%</span>';
      let r = null;
      try {
        r = await window.PPVoice.interpret(text, db().products, (p) => { const b2 = $("#bar"), c = $("#pc"); if (b2) b2.style.width = p + "%"; if (c) c.textContent = "Procesando... " + p + "%"; });
      } catch (_) { r = null; }
      closeSheet();
      if (!r) return toast("No se pudo procesar la lista. Intenta de nuevo.");
      setTimeout(() => agregarDirecto(r), 180);
    };
  }

  /* Procesa la lista escrita o pegada en la hoja del catalogo: interpreta el texto,
     agrega los productos al talonario y contrae la hoja. */
  async function procesarListaCatalogo() {
    const sh = document.getElementById("catsheet");
    const ta = sh && sh.querySelector("#csQ");
    const texto = ta ? String(ta.value || "").trim() : "";
    if (!texto) { toast("Escribe o pega la lista del pedido"); return; }
    if (!window.PPVoice || !window.PPVoice.interpret) { toast("No se pudo procesar la lista"); return; }
    const bSend = sh.querySelector("#csSend");
    if (bSend) { bSend.disabled = true; bSend.classList.add("cargando"); }
    showProc();
    let r = null;
    try { r = await window.PPVoice.interpret(texto, db().products); } catch (_) { r = null; }
    const pr = document.getElementById("proc"); if (pr) pr.remove();
    if (bSend) { bSend.disabled = false; bSend.classList.remove("cargando"); }
    if (!r || !r.lines || !r.lines.length) {
      toast("No reconocí ítems en la lista");
      if (r && r.missing && r.missing.length) setTimeout(() => avisoNoRegistrados(r.missing), 900);
      return;
    }
    csQ = "";
    if (ta) { ta.value = ""; ta.style.height = ""; }
    if (window.PPListaCampo) { window.PPListaCampo.pintar(); window.PPListaCampo.crecer(); }
    agregarDirecto(r);      /* agrega al talonario y repinta */
    irA(false, true);       /* contrae la hoja del catalogo */
  }

  function confirmOrder(r) {
    const lines = r.lines.map((l) => ({ ...l }));
    const s = sheet(`<div class="sh-h compacta"><button class="sh-x" id="b">${I.back}</button><h2>Confirmar pedido</h2><button class="sh-x" id="x">${I.xDown}</button></div>
      <div class="cnt">${lines.length} ítem${lines.length === 1 ? "" : "s"} detectado${lines.length === 1 ? "" : "s"}</div>
      ${lines.map((l, i) => `<div class="item"><div class="nm"><b>${esc(l.nombre)}</b><span>${money(l.precio)} c/u &middot; ${esc(l.unidad)}</span></div><input class="qty" data-i="${i}" inputmode="decimal" value="${num(l.cant)}"></div>`).join("")}
      ${r.missing && r.missing.length ? `<div class="miss">No encontre: ${r.missing.map(esc).join(", ")}. Agregalo desde Catalogo.</div>` : ""}
      <button class="big" id="ok" ${lines.length ? "" : "disabled"} style="width:100%;margin-top:6px">Agregar al talonario</button>`);
    $("#x", s).onclick = closeSheet; $("#b", s).onclick = () => openOrder("");
    $$(".qty", s).forEach((i) => (i.onchange = () => { const v = parseFloat(String(i.value).replace(",", ".")); if (v > 0) lines[+i.dataset.i].cant = v; }));
    $("#ok", s).onclick = () => {
      for (const l of lines) { const p = db().products.find((x) => x.pid === l.pid); if (p) addLine(p, l.cant); }
      closeSheet(); toast(lines.length + " ítem" + (lines.length === 1 ? "" : "s") + " agregado" + (lines.length === 1 ? "" : "s")); render();
    };
  }

  /* Cuenta animada: los montos se deslizan al nuevo valor en vez de saltar. */
  function cuenta(sel, desde, hasta, signo) {
    const el = $(sel);
    if (!el) return;
    if (Math.abs(hasta - desde) < 0.005) { el.textContent = (signo ? "+" : "") + money(hasta); return; }
    el.classList.add("cambiando");
    const t0 = performance.now(), dur = 320;
    const paso = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      const e = 1 - Math.pow(1 - k, 3);           /* salida suave */
      const v = desde + (hasta - desde) * e;
      el.textContent = (signo ? "+" : "") + money(v);
      if (k < 1) requestAnimationFrame(paso);
      else { el.textContent = (signo ? "+" : "") + money(hasta); el.classList.remove("cambiando"); }
    };
    requestAnimationFrame(paso);
  }

  /* ----- Voz: los productos entran directo al talonario ----- */
  /* Marca en el catalogo los productos que acaban de entrar por voz, con la cantidad. */
  /* Resaltado de lo agregado por voz: se recuerdan los productos y su cantidad durante 7 s y se reaplica la marca cada vez que
     el catalogo se repinta (al agregar, los productos suben al inicio y sus tarjetas se vuelven a crear). */
  const _recien = new Map();   /* pid -> { cant, hasta } */
  function aplicarRecien() {
    const ahora = Date.now();
    document.querySelectorAll("#csGrid .pcard, .pcard").forEach((card) => {
      const pid = card.dataset.p, r = _recien.get(pid);
      if (!r || r.hasta < ahora) { if (r) _recien.delete(pid); if (card.classList.contains("recien")) { card.classList.remove("recien"); const q0 = card.querySelector(".recien-q"); if (q0) q0.remove(); } return; }
      card.classList.add("recien");
      let q = card.querySelector(".recien-q");
      if (!q) { q = document.createElement("span"); q.className = "recien-q"; card.appendChild(q); }
      q.textContent = "+" + (Math.round(Number(r.cant) * 100) / 100);
    });
  }
  function marcarRecien(lines) {
    const hasta = Date.now() + 7000;
    (lines || []).forEach((l) => { if (l && l.pid) _recien.set(l.pid, { cant: l.cant || 1, hasta }); });
    clearTimeout(marcarRecien._t); marcarRecien._t = setTimeout(aplicarRecien, 7100);
    /* varias pasadas: el catalogo se repinta justo despues de agregar */
    [0, 60, 250, 600].forEach((ms) => setTimeout(aplicarRecien, ms));
  }

  /* Agrega al talonario lo que se reconocio del pedido. Lo que NO esta en el catalogo del negocio
     no se agrega, no se crea ningun producto y no se pide precio: solo se avisa cual no esta registrado. */
  function avisoNoRegistrados(missing) {
    const lista = [...new Set((missing || []).map((t) => String(t || "").replace(/[.,;:]+$/g, "").trim()).filter(Boolean))];
    if (!lista.length) return;
    const msg = lista.length === 1
      ? "\u00AB" + lista[0] + "\u00BB no est\u00E1 registrado en tu cat\u00E1logo"
      : "No est\u00E1n registrados en tu cat\u00E1logo: " + lista.join(", ");
    /* Se aprende cuando el comerciante lo confirma, nunca solo: el aviso lleva a ensenarlo. */
    if (window.PPMemoria) toast(msg, { texto: "Enseñar", fn: () => ensenarProducto(lista[0], lista.slice(1)) });
    else toast(msg);
  }

  /* ---------- Memoria del negocio ----------
     El comerciante confirma que "manteca" es "Aceite Manicero" y FácilPOS lo recuerda:
     solo en este equipo, solo para este negocio, sin tocar precios ni existencias. */
  let aprenderFrase = "";

  function ensenarProducto(frase, resto) {
    const f = String(frase || "").trim();
    if (!f) return;
    if (!window.PPMemoria) { toast("La memoria no est\u00E1 disponible en este equipo"); return; }
    const ps = (db().products || []).filter((p) => p && p.activo !== false);
    const s = sheet(`<div class="sh-h"><h2>Ense\u00F1ar a FácilPOS</h2><button class="sh-x" id="x">${I.xDown}</button></div>
      <p class="cnt">Cuando dices \u00AB${esc(f)}\u00BB, \u00BFa cu\u00E1l ítem te refieres? Se aprende solo en tu negocio y en este equipo.</p>
      <label class="field"><span>Buscar en tu cat\u00E1logo</span><input id="mb" placeholder="Escribe el nombre" autocomplete="off"></label>
      <div class="mem-lista" id="ml"></div>
      <button class="btn gris" id="mn" style="margin-top:10px">${I.plus}<span>No existe: registrarlo</span></button>`);
    $("#x", s).onclick = closeSheet;
    const inp = $("#mb", s), cont = $("#ml", s);
    const pintar = () => {
      const q = window.PPMemoria.norm(inp.value);
      const lista = ps.filter((p) => !q || window.PPMemoria.norm(p.nombre).indexOf(q) >= 0).slice(0, 12);
      cont.innerHTML = lista.length
        ? lista.map((p) => `<button class="mem-fila" data-p="${esc(p.pid)}"><b>${esc(p.nombre)}</b><span>${money(p.precio)} &middot; ${esc(p.unidad || "unidad")}</span></button>`).join("")
        : `<p class="cnt">No encontr\u00E9 ese nombre. Puedes registrarlo abajo.</p>`;
      $$(".mem-fila", cont).forEach((b) => { b.onclick = () => elegir(b.dataset.p); });
    };
    const elegir = (pid) => {
      const p = ps.find((x) => x.pid === pid);
      if (!p) return;
      window.PPMemoria.recordar(f, p.pid, p.nombre);
      closeSheet(); tap();
      toast("Listo. Cuando digas \u00AB" + f + "\u00BB entender\u00E9 " + p.nombre);
      if (resto && resto.length) setTimeout(() => ensenarProducto(resto[0], resto.slice(1)), 1400);
    };
    inp.oninput = pintar;
    pintar();
    $("#mn", s).onclick = () => {
      aprenderFrase = f;
      closeSheet();
      setTimeout(() => editProduct(null, f), 260);
    };
  }

  /* Lo aprendido, para revisarlo o deshacerlo cuando quiera. */
  function memoriaDelNegocio() {
    if (!window.PPMemoria) { toast("La memoria no est\u00E1 disponible en este equipo"); return; }
    const s = sheet(`<div class="sh-h"><h2>Lo que ya aprend\u00ED</h2><button class="sh-x" id="x">${I.xDown}</button></div>
      <p class="cnt">Palabras de tu negocio que FácilPOS ya entiende. Se guardan solo en este equipo y no se comparten con otros negocios.</p>
      <div class="mem-lista" id="ml"><p class="cnt">Cargando...</p></div>`);
    $("#x", s).onclick = closeSheet;
    const cont = $("#ml", s);
    const pintar = () => window.PPMemoria.lista().then((ls) => {
      cont.innerHTML = ls.length
        ? ls.map((r) => `<div class="mem-fila"><b>${esc(r.exp)}</b><span>${esc(r.nombre || "")}</span><button class="mem-x" data-f="${esc(r.exp)}">${I.xDown}</button></div>`).join("")
        : `<p class="cnt">Todav\u00EDa no le has ense\u00F1ado ninguna palabra. Cuando dictes algo que no reconozco, toca el aviso y elige el ítem.</p>`;
      $$(".mem-x", cont).forEach((b) => { b.onclick = () => { window.PPMemoria.olvidar(b.dataset.f).then(() => { tap(); pintar(); }); }; });
    });
    pintar();
  }

  function agregarDirecto(r, opts) {
    const lines = (r && r.lines) || [];
    if (!lines.length) {
      if (r && r.missing && r.missing.length) { avisoNoRegistrados(r.missing); return; }
      toast("No reconoci ítems en el pedido");
      return;
    }
    const antes = cart().lines.length;
    let n = 0;
    marcarRecien(lines);
    for (const l of lines) {
      const p = db().products.find((x) => x.pid === l.pid);
      if (!p) continue;
      panelToque.set(p.pid, Date.now());   /* igual que el toque manual: el producto sube al inicio del catalogo */
      addLine(p, l.cant || 1);
      n++;
    }
    csScroll = 0;                          /* y el catalogo se desplaza arriba para que se vean los seleccionados */
    S.save(); render();
    try { const cb = document.getElementById("csBody"); if (cb && !esPC()) cb.scrollTo({ top: 0, behavior: "smooth" }); } catch (_) {}
    animarNuevas(antes, n);
    tap();
    if (n) toast(n + " ítem" + (n === 1 ? "" : "s") + " agregado" + (n === 1 ? "" : "s") + " al talonario");
    /* Venta por voz: el producto se agrega al talonario y se resalta en el catalogo; el talonario NO se abre ni se desplaza. */
    /* los demas productos ya quedaron en el talonario; el que no existe solo se avisa */
    if (r.missing && r.missing.length) setTimeout(() => avisoNoRegistrados(r.missing), 900);
  }
  /* Entrada escalonada de las filas recien agregadas. */
  function animarNuevas(desde, cuantas) {
    const rows = $$("#tickb .row[data-i]");
    if (!rows.length) return;
    const inicio = Math.max(0, Math.min(desde, rows.length) - 0);
    const ultimas = rows.slice(rows.length - Math.max(cuantas, 1));
    ultimas.forEach((row, i) => {
      row.classList.add("fila-nueva");
      row.style.animationDelay = (i * 70) + "ms";
    });
    const caja = $("#tickb");
    if (caja) { caja.classList.add("brillo"); setTimeout(() => caja.classList.remove("brillo"), 1100); }
  }

  /* ----- Voz directa desde el boton negro ----- */
  /* ====== Microfono estilo nota de voz de WhatsApp ======
     Modo 1 (mantener): se mantiene pulsado el microfono mientras se habla y se suelta para enviar.
     Modo 2 (manos libres): sin soltar, se desliza hacia la derecha y la grabacion queda sola.
     Deslizar hacia la izquierda y soltar cancela.

     MAQUINA DE ESTADOS (una sola fuente de verdad, solo avanza en este orden):
       libre -> arrancando -> grabando -> bloqueado -> cerrando -> libre
     - "arrancando": se pidio el microfono y el navegador todavia no responde. Si el dedo se
       suelta aqui, el gesto NO se pierde: queda anotado en MIC.pendiente y se resuelve en cuanto
       el microfono responde (antes la barra quedaba en rojo, con el microfono vivo y sin dueño).
     - Todo cierre limpia PRIMERO la interfaz y libera el microfono sin esperar a nadie.
     - Hay un salvavidas: si el estado no coincide con la realidad, la interfaz se restablece sola. */
  const MIC = { fase: "libre", activo: false, bloqueado: false, dx: 0, dy: 0, seg: 0, tick: null, pausado: false,
                pendiente: null, dedo: false, token: 0, freno: null, donde: "dock", dictado: false };
  /* dictado del navegador en curso (ver arrancarDictadoGesto) */
  let DIC = null;

  function micVibra(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (_) {} }
  const UMBRAL = 64;        /* px hacia arriba para bloquear en manos libres */
  const UMBRAL_X = 72;      /* px hacia la izquierda para cancelar */

  /* ====== Barra de grabacion unica (estilo nota de voz) ======
     Vive flotando sobre el borde inferior, la dispare el microfono del talonario o el del catalogo.
     Estados visuales: grabando (pildora con punto rojo y tiempo), bloqueado (papelera, onda,
     pausa y enviar) y cancelando (papelera roja). */
  let dockEl = null;
  function dockHTML() {
    /* Orden definitivo: zafacon en el extremo izquierdo, candado en el extremo derecho
       y el microfono abajo a la derecha, alineado con el candado: se desliza hacia arriba
       hasta el candado, igual que una nota de voz de WhatsApp. */
    return `<div class="rd-grab" id="rdGrab">
        <button class="rd-trash" id="recX" type="button" aria-label="Cancelar grabación">${I.trashAnim}</button>
        <div class="rd-pill">
          <span class="rd-dot"></span><b id="recSeg">0:00</b>
        </div>
        <span class="rd-lock" id="recLock" aria-hidden="true">${I.lockAnim}<small>Bloquear</small></span>
        <span class="rd-mic" id="rdMic" aria-hidden="true">${I.mic}</span>
      </div>
      <div class="rd-free" id="recF" hidden>
        <button class="rd-btn rd-del" id="recDel" aria-label="Eliminar audio">${I.trash}</button>
        <div class="rwave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
        <b id="recSeg2">0:00</b>
        <button class="rd-btn rd-pause" id="recP" aria-label="Pausar">${I.pausa}</button>
        <button class="rd-btn rd-send" id="recSend" aria-label="Enviar pedido">${I.sendarrow}</button>
      </div>`;
  }
  function asegurarDock() {
    if (dockEl && document.body.contains(dockEl)) return dockEl;
    dockEl = document.createElement("div");
    dockEl.id = "recdock"; dockEl.className = "recdock";
    dockEl.innerHTML = dockHTML();
    document.body.append(dockEl);
    const enl = (el, fn) => {
      if (!el) return; let usado = 0;
      const ir = (e) => { e.preventDefault(); e.stopPropagation(); if (Date.now() - usado < 400) return; usado = Date.now(); fn(); };
      el.addEventListener("click", ir); el.addEventListener("touchend", ir, { passive: false });
    };
    enl(dockEl.querySelector("#recDel"), () => cancelarGrabacionGesto(true));
    enl(dockEl.querySelector("#recX"), () => cancelarGrabacionGesto(true));
    enl(dockEl.querySelector("#recSend"), () => terminarGrabacionGesto());
    enl(dockEl.querySelector("#recP"), alternarPausa);
    return dockEl;
  }

  /* Todos los microfonos de la app comparten el mismo gesto: mantener para hablar,
     subir para manos libres, a la izquierda para cancelar y soltar para enviar. */
  function bindMicGestos() {
    $$("[data-mic]").forEach((mic) => {
      if (mic.dataset.micListo) return;
      mic.dataset.micListo = "1";
      let x0 = 0, y0 = 0, t0 = 0;
      const inicio = (x, y) => {
        if (MIC.fase !== "libre") return;
        /* el microfono del catalogo graba dentro de su propia barra; los demas usan la flotante */
        MIC.donde = (mic.id === "csMic") ? "catalogo" : "dock";
        MIC.dedo = true; MIC.dx = 0; MIC.dy = 0; MIC.pendiente = null;
        x0 = x; y0 = y; t0 = Date.now();
        micVibra([28, 18, 50]);
        iniciarGrabacionGesto();
      };
      const mueve = (x, y) => {
        if (!MIC.dedo || MIC.fase === "bloqueado" || MIC.fase === "cerrando") return;
        MIC.dx = x - x0; MIC.dy = y - y0;
        if (MIC.fase === "grabando") actualizarArrastre();
      };
      const fin = () => {
        if (!MIC.dedo) return;
        MIC.dedo = false;
        const dur = Date.now() - t0, dx = MIC.dx, dy = MIC.dy;
        if (MIC.fase === "bloqueado" || MIC.fase === "cerrando" || MIC.fase === "libre") return;
        if (MIC.fase === "arrancando") { MIC.pendiente = { dur, dx, dy }; return; }
        resolverSoltar(dur, dx, dy);
      };
      mic.addEventListener("touchstart", (e) => { e.preventDefault(); const t = e.touches[0]; if (t) inicio(t.clientX, t.clientY); }, { passive: false });
      mic.addEventListener("touchmove", (e) => { const t = e.touches[0]; if (t) mueve(t.clientX, t.clientY); }, { passive: true });
      mic.addEventListener("touchend", (e) => { e.preventDefault(); fin(); });
      mic.addEventListener("touchcancel", () => {
        if (!MIC.dedo) return;
        MIC.dedo = false;
        if (MIC.fase === "arrancando") MIC.pendiente = { dur: 0, dx: 0, dy: 0, cancelar: true };
        else if (MIC.fase === "grabando") cancelarGrabacionGesto(false);
      });
      mic.addEventListener("mousedown", (e) => {
        e.preventDefault();
        inicio(e.clientX, e.clientY);
        const mm = (ev) => mueve(ev.clientX, ev.clientY);
        const up = () => { document.removeEventListener("mousemove", mm); document.removeEventListener("mouseup", up); fin(); };
        document.addEventListener("mousemove", mm); document.addEventListener("mouseup", up);
      });
    });
  }

  /* La decision unica de que hacer cuando el dedo se suelta. */
  function resolverSoltar(dur, dx, dy) {
    if (dur < 350) { micVibra(10); return cancelarGrabacionGesto(false, true); }   /* roce: no es un pedido */
    /* arriba: la grabacion queda sola (manos libres). Izquierda: se cancela. */
    if (dy < -UMBRAL) return bloquearGrabacionGesto();
    if (dx < -UMBRAL_X) { micVibra([30, 20, 45]); return cancelarGrabacionGesto(true); }
    return terminarGrabacionGesto();                                                /* soltar: enviar */
  }
  MIC.resolver = resolverSoltar;

  const fmtSeg = (s) => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  /* El tiempo se pinta en la barra que este en uso: la del catalogo o la flotante. */
  function pintarSeg() {
    const t = fmtSeg(MIC.seg);
    ["recSeg", "recSeg2", "csRecSeg", "csRecSeg2"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.textContent = t;
    });
  }

  async function iniciarGrabacionGesto() {
    if (MIC.fase !== "libre") return;
    if (voice.phase !== "idle" && voice.phase !== undefined) { try { window.PPVoice.stopDictation(); } catch (_) {} voice = { phase: "idle", text: "" }; renderListen(); }
    /* Si eligio "Dictado del navegador" no hace falta la grabadora: el texto lo pone el navegador. */
    const puedeDictar = !!(window.PPVoice.usarNavegador && window.PPVoice.usarNavegador());
    if (!puedeDictar && !window.PPVoice.canRecord()) { toast("Este telefono no permite grabar audio"); MIC.dedo = false; return; }
    /* el teclado tiene que irse: si el campo de la lista estaba enfocado, la barra de grabacion
       quedaba encima del teclado y todo se veia amontonado */
    try { const a = document.activeElement; if (a && a.blur && a !== document.body) a.blur(); } catch (_) {}
    MIC.fase = "arrancando"; MIC.activo = true; MIC.bloqueado = false; MIC.seg = 0; MIC.pausado = false;
    const mi = ++MIC.token;
    /* dictado del navegador: mismo gesto, sin grabar. Si no arranca, se sigue a grabar. */
    if (puedeDictar && arrancarDictadoGesto(mi)) return;
    /* salvavidas: si el microfono no responde en 4 s se libera todo, nunca queda en rojo */
    clearTimeout(MIC.freno);
    MIC.freno = setTimeout(() => {
      if (MIC.token === mi && MIC.fase === "arrancando") { limpiarGrabacionGesto(); toast("El microfono no respondio. Intenta de nuevo."); }
    }, 4000);
    try { await window.PPVoice.startRecording(); }
    catch (_) {
      if (MIC.token === mi) { limpiarGrabacionGesto(); toast("Permite el microfono para grabar"); }
      else { try { window.PPVoice.resetRecording(); } catch (__) {} }
      return;
    }
    clearTimeout(MIC.freno);
    /* durante la espera el gesto pudo cancelarse o la pantalla cambiar: no se enciende nada huerfano */
    if (MIC.token !== mi || MIC.fase !== "arrancando") { try { window.PPVoice.resetRecording(); } catch (_) {} return; }
    MIC.fase = "grabando";
    mostrarDock();
    /* confirmacion clara de que la grabacion arranco: sonido fuerte y vibracion */
    micVibra([45, 55, 45]);
    try { window.PPSound && window.PPSound.grabar && window.PPSound.grabar(); } catch (_) {}
    MIC.tick = setInterval(() => { MIC.seg++; pintarSeg(); }, 1000);
    /* el dedo ya se habia soltado mientras arrancaba: se resuelve ahora */
    const pen = MIC.pendiente; MIC.pendiente = null;
    if (pen) {
      if (pen.cancelar) return cancelarGrabacionGesto(false);
      if (!MIC.dedo) return MIC.resolver(Math.max(pen.dur, 0), pen.dx, pen.dy || 0);
    }
    if (MIC.dedo) actualizarArrastre();
  }

  /* Enciende la barra de grabacion flotante. */
  /* Centra un icono dentro de su circulo por su CENTRO DE MASA visual, no por su caja.
     Lo usa la bolsa por voz del inventario para que el avion de enviar quede al centro. */
  function centrarIconoEnCirculo(contenedor) {
    try {
      const svg = contenedor && contenedor.querySelector("svg");
      if (!svg) return;
      const vb = (svg.getAttribute("viewBox") || "0 0 24 24").split(/\s+/).map(Number);
      const N = 96, k = N / Math.max(vb[2], vb[3]);
      const cv = document.createElement("canvas"); cv.width = N; cv.height = N;
      const cx = cv.getContext("2d");
      const clon = svg.cloneNode(true);
      clon.setAttribute("width", N); clon.setAttribute("height", N);
      clon.setAttribute("fill", "#000"); clon.style.cssText = "";
      const xml = new XMLSerializer().serializeToString(clon).replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
      const img = new Image();
      img.onload = () => {
        cx.clearRect(0, 0, N, N); cx.drawImage(img, 0, 0, N, N);
        const d = cx.getImageData(0, 0, N, N).data;
        let sx = 0, sy = 0, n = 0;
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (d[(y * N + x) * 4 + 3] > 40) { sx += x; sy += y; n++; } }
        if (!n) return;
        /* diferencia entre el centro del icono y su centro de masa, en unidades del viewBox */
        const dx = (N / 2 - sx / n) / k, dy = (N / 2 - sy / n) / k;
        const w = svg.getBoundingClientRect().width || 22;
        const px = (dx * w / Math.max(vb[2], vb[3])), py = (dy * w / Math.max(vb[2], vb[3]));
        svg.style.setProperty("transform", "translate(" + px.toFixed(2) + "px," + py.toFixed(2) + "px)", "important");
        svg.dataset.centrado = px.toFixed(2) + "," + py.toFixed(2);
      };
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(xml);
    } catch (_) { /* si falla, queda el centrado por caja */ }
  }

  /* La barra del catalogo, ya transformada en grabadora, o la flotante si el
     microfono viene de otra pantalla. Nunca las dos a la vez. */
  function mostrarDock() {
    if (MIC.donde === "catalogo") return mostrarGrabCatalogo();
    const d = asegurarDock();
    d.className = "recdock on";
    const grab = d.querySelector("#rdGrab"), free = d.querySelector("#recF");
    if (grab) grab.hidden = false;
    if (free) free.hidden = true;
    const m = d.querySelector("#rdMic"); if (m) m.style.transform = "scale(1.12)";
    const X = d.querySelector("#recX"), L = d.querySelector("#recLock");
    if (X) { X.style.opacity = "1"; X.style.transform = "none"; X.classList.remove("on"); }
    if (L) { L.style.opacity = "0.45"; L.style.transform = "none"; L.classList.remove("on"); }
    document.body.classList.add("grabando");
    const tip = d.querySelector("#recTip"); if (tip) { tip.textContent = "Desliza arriba al candado"; tip.classList.remove("warn"); }
  }

  /* Mientras el dedo se mueve: el microfono sube con el y el aviso elegido se enciende. */
  /* Piezas de la barra del catalogo mientras graba. */
  function piezasCatalogo() {
    const sh = document.getElementById("catsheet");
    const foot = sh && sh.querySelector("#csFoot");
    if (!foot) return null;
    return {
      foot,
      hold: foot.querySelector("#csrHold"),
      free: foot.querySelector("#csrFree"),
      mic: foot.querySelector("#csMic"),
      lock: foot.querySelector("#csRecLock"),
      onda: foot.querySelector(".rwave"),
      pausa: foot.querySelector("#csRecP"),
    };
  }

  /* La barra inferior del catalogo se transforma en grabadora: mismo lugar, mismos
     bordes, sin una segunda barra encima. */
  function mostrarGrabCatalogo() {
    const p = piezasCatalogo();
    if (!p) { MIC.donde = "dock"; return mostrarDock(); }
    p.foot.classList.add("rec");
    p.foot.classList.remove("free");
    if (p.hold) p.hold.hidden = false;
    if (p.free) p.free.hidden = true;
    if (p.mic) p.mic.style.transform = "scale(1.12)";
    if (p.lock) { p.lock.hidden = false; p.lock.classList.remove("on"); p.lock.style.transform = ""; }
    document.body.classList.add("grabando");
    pintarSeg();
  }

  function actualizarArrastre() {
    if (MIC.fase !== "grabando") return;
    if (MIC.donde === "catalogo") return arrastreCatalogo();
    const d = dockEl; if (!d) return;
    const subir = Math.max(0, -MIC.dy), izq = Math.max(0, -MIC.dx);
    const kSub = Math.min(1, subir / UMBRAL), kIzq = Math.min(1, izq / UMBRAL_X);
    const m = d.querySelector("#rdMic");
    /* sube y se corre un poco a la derecha: el candado esta arriba a la derecha */
    if (m) m.style.transform = "translate(" + (kSub * 8).toFixed(1) + "px," + (-subir * 0.5).toFixed(1) + "px) scale(" + (1 + 0.08 * kSub).toFixed(2) + ")";
    const L = d.querySelector("#recLock"), X = d.querySelector("#recX");
    if (L) {
      L.style.opacity = kIzq > 0.3 ? "0" : String(0.45 + 0.55 * kSub);
      L.style.transform = "translateY(" + (-5 * kSub).toFixed(1) + "px) scale(" + (0.9 + 0.2 * kSub).toFixed(2) + ")";
      L.classList.toggle("on", kSub > 0.55);
    }
    if (X) {
      X.style.opacity = String(1 - 0.8 * kSub);
      X.style.transform = "scale(" + (1 - 0.12 * kIzq).toFixed(2) + ")";
      X.classList.toggle("on", kIzq > 0.5);
    }
    const tip = d.querySelector("#recTip");
    if (tip) {
      tip.classList.toggle("warn", kIzq > 0.5);
      tip.textContent = kIzq > 0.5 ? "Suelta para cancelar" : (kSub > 0.55 ? "Suelta para manos libres" : "Desliza arriba al candado");
    }
  }

  /* Arrastre sobre la barra del catalogo: el microfono sube con el dedo y el
     candado de manos libres se enciende cuando el gesto ya cuenta. */
  function arrastreCatalogo() {
    const p = piezasCatalogo(); if (!p) return;
    const subir = Math.max(0, -MIC.dy), izq = Math.max(0, -MIC.dx);
    const kSub = Math.min(1, subir / UMBRAL), kIzq = Math.min(1, izq / UMBRAL_X);
    /* el microfono solo se mueve en dos direcciones: arriba (manos libres) e izquierda (cancelar) */
    if (p.mic) {
      const dx = Math.max(-140, Math.min(0, MIC.dx));
      const dy = Math.max(-140, Math.min(0, MIC.dy));
      p.mic.style.transform = "translate(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px) scale(" + (1.12 + 0.1 * kSub).toFixed(2) + ")";
    }
    /* arriba: se enciende el candado (manos libres) */
    if (p.lock) {
      p.lock.classList.toggle("on", kSub > 0.55);
      p.lock.style.transform = "scale(" + (0.94 + 0.1 * kSub).toFixed(2) + ")";
    }
    /* izquierda: el zafacon se intensifica (cancelar) */
    const x = p.foot.querySelector("#csRecX");
    if (x) x.classList.toggle("on", kIzq > 0.5);
  }

  /* pausar / continuar la grabacion a manos libres */
  function alternarPausa() {
    if (MIC.fase !== "bloqueado") return;
    if (MIC.dictado) return;          /* el dictado no se pausa: el boton no hace nada */
    const cat = MIC.donde === "catalogo" ? piezasCatalogo() : null;
    const d = cat ? cat.foot : dockEl;
    const b = cat ? cat.pausa : (d && d.querySelector("#recP"));
    const onda = cat ? cat.onda : (d && d.querySelector(".rwave"));
    if (!MIC.pausado) {
      if (!window.PPVoice.pauseRecording()) return;
      MIC.pausado = true; clearInterval(MIC.tick); MIC.tick = null;
      micVibra(20);
      if (b) { b.innerHTML = I.seguir; b.setAttribute("aria-label", "Continuar"); b.classList.add("on"); }
      onda && onda.classList.add("quieta");
    } else {
      if (!window.PPVoice.resumeRecording()) return;
      MIC.pausado = false; micVibra(20);
      clearInterval(MIC.tick);
      MIC.tick = setInterval(() => { MIC.seg++; pintarSeg(); }, 1000);
      if (b) { b.innerHTML = I.pausa; b.setAttribute("aria-label", "Pausar"); b.classList.remove("on"); }
      onda && onda.classList.remove("quieta");
    }
  }

  function activarManosLibres() { document.body.classList.add("manos-libres"); }
  function desactivarManosLibres() { document.body.classList.remove("manos-libres"); }

  /* Cierre total e INMEDIATO: libera el microfono, apaga la barra y deja el boton listo.
     No espera ninguna promesa, asi nunca puede quedarse a medias. Es seguro llamarlo varias veces. */
  /* El icono de WhatsApp del campo de lista vive y muere con la grabacion:
     si hay texto o se esta grabando se oculta, y en cualquier otro momento vuelve. */
  function sincronizarWa() {
    const sh = document.getElementById("catsheet");
    if (!sh) return;
    const w = sh.querySelector("#csWa"), q = sh.querySelector("#csQ");
    if (!w) return;
    const grabando = !!(sh.querySelector(".cs-foot.rec") || sh.querySelector(".cs-foot.free"));
    w.hidden = grabando || !!(q && String(q.value || "").length);
  }

  function limpiarGrabacionGesto() {
    MIC.token++;
    clearTimeout(MIC.freno); MIC.freno = null;
    clearInterval(MIC.tick); MIC.tick = null;
    MIC.fase = "libre"; MIC.activo = false; MIC.bloqueado = false; MIC.dx = 0; MIC.dy = 0; MIC.pausado = false;
    MIC.seg = 0; MIC.pendiente = null; MIC.dedo = false;
    /* el dictado tambien se cierra aqui: cancelar, cambiar de pantalla o perder el foco */
    MIC.dictado = false; DIC = null;
    try { window.PPVoice && window.PPVoice.stopDictation && window.PPVoice.stopDictation(); } catch (_) {}
    try { window.PPVoice && window.PPVoice.resetRecording && window.PPVoice.resetRecording(); } catch (_) {}
    document.body.classList.remove("grabando", "manos-libres");
    if (dockEl) {
      dockEl.className = "recdock";
      const grab = dockEl.querySelector("#rdGrab"), free = dockEl.querySelector("#recF");
      if (grab) grab.hidden = false;
      if (free) free.hidden = true;
      const onda = dockEl.querySelector(".rwave"); onda && onda.classList.remove("quieta");
      const p = dockEl.querySelector("#recP");
      if (p) { p.innerHTML = I.pausa; p.classList.remove("on"); }
      const m = dockEl.querySelector("#rdMic"); if (m) m.style.transform = "";
    }
    /* la barra del catalogo vuelve a ser la de la lista de pedido */
    const cat = piezasCatalogo();
    if (cat) {
      cat.foot.classList.remove("rec", "free");
      if (cat.hold) cat.hold.hidden = true;
      if (cat.free) cat.free.hidden = true;
      if (cat.mic) cat.mic.style.transform = "";
      if (cat.lock) { cat.lock.hidden = true; cat.lock.classList.remove("on"); cat.lock.style.transform = ""; }
      if (cat.onda) cat.onda.classList.remove("quieta");
      if (cat.pausa) { cat.pausa.innerHTML = I.pausa; cat.pausa.classList.remove("on"); cat.pausa.setAttribute("aria-label", "Pausar"); }
    }
    /* la etiqueta y el icono vuelven a su estado inicial, sin recargar nada */
    sincronizarWa();
    setTimeout(sincronizarWa, 60);
  }

  /* Cancelar: primero se limpia todo (sin esperar), el audio simplemente se descarta. */
  function cancelarGrabacionGesto(vibra, silencio) {
    if (vibra) micVibra([30, 40, 30]);
    const habia = MIC.fase !== "libre";
    limpiarGrabacionGesto();
    if (habia && !silencio) toast("Grabacion cancelada");
    else if (habia && silencio) toast("Manten presionado para grabar");
  }

  /* Red de seguridad: si el gesto se pierde (llamada, cambio de app, puntero cancelado) no queda en rojo. */
  function rescatarGrabacion() {
    /* a manos libres la grabacion solo la cierran cancelar o enviar: tocar el catalogo,
       deslizar las tarjetas o cambiar de pantalla no la puede tumbar */
    if (MIC.fase === "bloqueado") return;
    if (MIC.fase === "libre" && !document.body.classList.contains("grabando")) return;
    if (MIC.fase === "cerrando") return;
    limpiarGrabacionGesto();
  }
  window.addEventListener("pointercancel", rescatarGrabacion, true);
  window.addEventListener("blur", rescatarGrabacion);
  document.addEventListener("visibilitychange", () => { if (document.hidden) rescatarGrabacion(); });

  /* Salvavidas de coherencia: cada 1.5 s comprueba que lo que se ve coincida con el estado real. */
  setInterval(() => {
    const rojo = document.body.classList.contains("grabando");
    const viva = !!(window.PPVoice && window.PPVoice.recording) || !!MIC.dictado;
    if (MIC.fase === "libre" && (rojo || viva)) limpiarGrabacionGesto();
    else if (MIC.fase === "grabando" && !viva && !MIC.dedo) limpiarGrabacionGesto();
    else if (MIC.fase === "bloqueado" && !viva) limpiarGrabacionGesto();
  }, 1500);

  /* Manos libres: la grabacion queda sola y se puede recorrer el catalogo mientras se habla.
     La barra cambia a: eliminar, onda, tiempo, pausar y enviar. */
  function bloquearGrabacionGesto() {
    if (MIC.fase !== "grabando") return;
    MIC.fase = "bloqueado"; MIC.bloqueado = true; MIC.dx = 0; MIC.dy = 0; MIC.dedo = false;
    micVibra(40);
    /* En el catalogo la barra se queda donde esta y cambia de contenido: fuera el
       campo de la lista, dentro pausar, cancelar y enviar. La barra principal no
       reaparece hasta cancelar o enviar. */
    if (MIC.donde === "catalogo") {
      const p = piezasCatalogo();
      if (p) {
        p.foot.classList.remove("rec");
        p.foot.classList.add("free");
        if (p.hold) p.hold.hidden = true;
        if (p.free) p.free.hidden = false;
        if (p.mic) p.mic.style.transform = "";
        if (p.lock) { p.lock.hidden = true; p.lock.classList.remove("on"); p.lock.style.transform = ""; }
            if (p.onda) p.onda.classList.remove("quieta");
        pintarSeg();
        return;
      }
      MIC.donde = "dock";
    }
    activarManosLibres();
    const d = dockEl;
    if (d) {
      d.classList.add("libre");
      const grab = d.querySelector("#rdGrab"), free = d.querySelector("#recF");
      if (grab) grab.hidden = true;
      if (free) free.hidden = false;
      const m = d.querySelector("#rdMic"); if (m) m.style.transform = "";
      const X = d.querySelector("#recX"); if (X) { X.style.opacity = "0"; X.style.transform = "none"; X.classList.remove("on"); }
      const L = d.querySelector("#recLock"); if (L) { L.style.opacity = "0"; L.style.transform = "none"; L.classList.remove("on"); }
    }
    const seg = document.getElementById("recSeg2"); if (seg) seg.textContent = fmtSeg(MIC.seg);
  }


  /* ---------- Dictado del navegador dentro del gesto del microfono ----------
     El gesto es el mismo (mantener, subir a manos libres, soltar para enviar), pero el texto
     lo entrega el reconocimiento del navegador en vez de grabar y transcribir. Si el navegador
     falla o no oye nada, se cae a la grabacion de siempre: nunca se queda sin voz. */
  function arrancarDictadoGesto(mi) {
    DIC = { texto: "", listo: false, error: null, fallback: null, espera: null };
    const ok = window.PPVoice.startDictation(
      (t) => { if (DIC) DIC.texto = t; },
      (t) => { if (!DIC) return; DIC.texto = (t || DIC.texto || "").trim(); DIC.listo = true; if (DIC.espera) DIC.espera(); },
      (e) => { if (!DIC) return; DIC.error = e; DIC.listo = true; if (DIC.espera) DIC.espera(); },
      (c) => {
        if (!DIC) return;
        DIC.fallback = c; DIC.listo = true;
        if (DIC.espera) return DIC.espera();
        /* el navegador no pudo dictar y el dedo sigue abajo: se graba y se sigue el pedido */
        if (MIC.fase === "grabando" && MIC.dictado && MIC.dedo) pasarAGrabarGesto();
      }
    );
    if (!ok) { DIC = null; return false; }
    clearTimeout(MIC.freno); MIC.freno = null;
    if (MIC.token !== mi || MIC.fase !== "arrancando") { try { window.PPVoice.stopDictation(); } catch (_) {} DIC = null; return false; }
    MIC.fase = "grabando"; MIC.dictado = true;
    mostrarDock();
    micVibra([45, 55, 45]);
    try { window.PPSound && window.PPSound.grabar && window.PPSound.grabar(); } catch (_) {}
    MIC.tick = setInterval(() => { MIC.seg++; pintarSeg(); }, 1000);
    const pen = MIC.pendiente; MIC.pendiente = null;
    if (pen) {
      if (pen.cancelar) { cancelarGrabacionGesto(false); return true; }
      if (!MIC.dedo) { MIC.resolver(Math.max(pen.dur, 0), pen.dx, pen.dy || 0); return true; }
    }
    if (MIC.dedo) actualizarArrastre();
    return true;
  }

  /* El navegador no pudo dictar: se pasa a grabar sin levantar el dedo. */
  async function pasarAGrabarGesto() {
    if (MIC.fase !== "grabando" || !window.PPVoice.canRecord()) { limpiarGrabacionGesto(); toast("El dictado no esta disponible. Escribe el pedido."); return; }
    MIC.dictado = false; DIC = null;
    clearInterval(MIC.tick); MIC.tick = null; MIC.seg = 0; pintarSeg();
    try { await window.PPVoice.startRecording(); }
    catch (_) { limpiarGrabacionGesto(); toast("Sin acceso al microfono"); return; }
    if (MIC.fase !== "grabando") { try { window.PPVoice.resetRecording(); } catch (_) {} return; }
    MIC.tick = setInterval(() => { MIC.seg++; pintarSeg(); }, 1000);
  }

  /* Cierra el dictado y devuelve lo que el navegador alcanzo a entender. */
  function cerrarDictadoGesto() {
    return new Promise((resolve) => {
      const d = DIC;
      if (!d) return resolve({ texto: "", error: "sin-dictado", fallback: null });
      const fin = () => resolve({ texto: String(d.texto || "").trim(), error: d.error, fallback: d.fallback });
      if (d.listo) return fin();
      d.espera = fin;
      try { window.PPVoice.stopDictation(); } catch (_) {}
      /* si el navegador nunca avisa el cierre, no se queda colgado esperando */
      setTimeout(() => { if (DIC === d && !d.listo) { d.listo = true; fin(); } }, 1600);
    });
  }

  /* Termina la grabacion: PRIMERO se captura el audio y DESPUES se limpia la interfaz.
     Si la captura se cuelga, el tope de 2.5 s de stopRecording la libera igual. */
  async function terminarGrabacionGesto() {
    if (MIC.fase !== "grabando" && MIC.fase !== "bloqueado") return;
    MIC.fase = "cerrando";
    /* dictado: no hay audio, solo texto */
    if (MIC.dictado) {
      micVibra(30);
      const d = await cerrarDictadoGesto();
      const seg = MIC.seg;
      limpiarGrabacionGesto();
      const texto = String(d.texto || "").trim();
      if (!texto) {
        if (d.fallback || d.error) toast("El dictado no respondio. Intenta otra vez o escribe el pedido.");
        else if (seg < 1) toast("Manten presionado un poco mas para dictar");
        else toast("No se escucho nada. Acerca el telefono y habla mas fuerte.");
        return;
      }
      voice = { phase: "wait", text: "" }; render(); showProc();
      let r = null;
      try { r = await window.PPVoice.interpret(texto, db().products); } catch (_) { r = null; }
      $("#proc") && $("#proc").remove();
      voice = { phase: "idle", text: "" }; render();
      if (!r) { toast("No se pudo procesar el pedido."); return; }
      agregarDirecto(r, { cobrar: true });
      irA(false, true);
      return;
    }
    try { if (MIC.pausado) window.PPVoice.resumeRecording(); } catch (_) {}
    const seg = MIC.seg;
    micVibra(30);
    /* 1) capturar el audio con la grabadora todavia viva */
    let blob = null;
    try { blob = await window.PPVoice.stopRecording(); } catch (_) { blob = null; }
    /* 2) ahora si, limpiar la interfaz (suceda lo que suceda con el audio) */
    limpiarGrabacionGesto();
    if (seg < 1 && !blob) { toast("Manten presionado mas tiempo para grabar"); return; }
    if (!blob) { toast("No se escucho nada. Acerca el telefono y habla mas fuerte."); return; }
    voice = { phase: "wait", text: "" }; render(); showProc();
    let text = "";
    let errVoz = null;
    try { text = await window.PPVoice.transcribeBlob(blob); } catch (e) { text = ""; errVoz = e; }
    $("#proc") && $("#proc").remove();
    voice = { phase: "idle", text: "" }; render();
    if (!text) { toast(mensajeFalloVoz(errVoz)); return; }
    showProc();
    let r = null;
    try { r = await window.PPVoice.interpret(text, db().products); } catch (_) { r = null; }
    $("#proc") && $("#proc").remove();
    if (!r) { toast("No se pudo procesar el pedido."); return; }
    agregarDirecto(r, { cobrar: true });
    irA(false, true);      /* la hoja del catalogo se contrae sola */
  }

  /* Mensaje de fallo segun el motor: con Whisper mediante Puter se explica la causa real y la salida; los otros motores no cambian. */
  function mensajeFalloVoz(e) {
    const modo = window.PPVoice && window.PPVoice.modoEscucha ? window.PPVoice.modoEscucha() : "";
    if (modo === "puter") {
      if (e && (e.codigo === "sin-internet" || /sin-internet/.test(e.message || ""))) return "Sin internet: Whisper mediante Puter lo necesita. Cambia el motor en Ajustes > Voz.";
      if (e) return "Whisper mediante Puter no respondio. Revisa tu sesion de Puter o cambia el motor en Ajustes > Voz.";
    }
    return "No se entendio el audio. Intenta de nuevo.";
  }
  function toggleVoice() {
    if (voice.phase === "listening") { window.PPVoice.stopDictation(); return; }
    if (!window.PPVoice.usarNavegador()) return whisperMode();
    voice = { phase: "listening", text: "" }; renderListen(); render();
    window.PPVoice.startDictation((t) => { voice.text = t; renderListen(); },
      async (finalText) => {
        const text = (finalText || voice.text || "").trim();
        voice = { phase: "idle", text: "" };
        if (!text) { render(); return; }
        voice.phase = "wait"; render(); showProc();
        const r = await window.PPVoice.interpret(text, db().products);
        voice = { phase: "idle", text: "" }; $("#proc") && $("#proc").remove(); render(); agregarDirecto(r, { cobrar: true });
      },
      (e) => { voice = { phase: "idle", text: "" }; render(); toast(e === "not-allowed" ? "Permite el microfono para dictar" : "No se pudo escuchar. Prueba escribiendo."); openOrder(""); },
      () => { voice = { phase: "idle", text: "" }; render(); whisperMode(); });   /* el navegador no pudo: se graba */
  }
  /* Graba con el movil y transcribe con Whisper de Puter (se usa cuando el navegador no dicta). */
  async function whisperMode() {
    if (!window.PPVoice.canRecord()) return openOrder("");
    if (voice.phase === "recording") { voice.phase = "wait"; render(); showProc(); return finishWhisper(); }
    try {
      await window.PPVoice.startRecording();
      voice = { phase: "recording", text: "" }; renderListen(); render();
    } catch (e) {
      voice = { phase: "idle", text: "" }; render(); openOrder("");
      toast("Sin acceso al microfono. Escribe el pedido.");
    }
  }
  async function finishWhisper() {
    voice.phase = "wait"; render(); showProc();
    let text = "";
    try { text = await window.PPVoice.recordAndTranscribe(); } catch (_) { text = ""; }
    $("#proc") && $("#proc").remove();
    voice = { phase: "idle", text: "" }; render();
    if (!text) return toast("No se pudo transcribir. Escribe el pedido.");
    showProc();
    const r = await window.PPVoice.interpret(text, db().products);
    $("#proc") && $("#proc").remove();
    agregarDirecto(r, { cobrar: true });
  }

  function renderListen() {
    let el = $("#listen");
    if (voice.phase !== "listening" && voice.phase !== "recording") { el && el.remove(); return; }
    const rec = voice.phase === "recording";
    const lab = rec ? "GRABANDO" : "ESCUCHANDO";
    const txt = voice.text || (rec ? "Habla y toca detener al terminar" : "Dicta: \"dos leches, media libra de arroz\"");
    if (!el) {
      el = document.createElement("div"); el.id = "listen"; el.className = "listen";
      el.innerHTML = '<div class="wave"><i></i><i></i><i></i><i></i><i></i></div><div class="tx"><b></b><span></span></div><button class="stop" id="stp" aria-label="Detener"><i></i></button>';
      document.body.append(el);
      $("#stp").onclick = () => { if (voice.phase === "recording") { voice.phase = "wait"; finishWhisper(); } else window.PPVoice.stopDictation(); };
    }
    /* se actualiza solo el texto: la tarjeta no parpadea mientras se dicta */
    el.querySelector(".tx b").textContent = lab;
    const sp = el.querySelector(".tx span"); sp.textContent = txt; sp.style.color = voice.text ? "#14171c" : "";
  }
  function showProc() {
    const d = document.createElement("div"); d.id = "proc"; d.className = "proc"; d.innerHTML = '<span class="spin"></span> Procesando...'; document.body.append(d);
  }

  /* ----- Cobro ----- */
  function clientOpts(sel) {
    return (db().clients || []).filter((c) => c.activo !== false).map((c) => `<option value="${esc(c.cid)}" ${c.cid === sel ? "selected" : ""}>${esc(c.nombre)}${window.PPExtra && window.PPExtra.deudaDe(c.cid) > 0 ? " · debe " + money(window.PPExtra.deudaDe(c.cid)) : ""}</option>`).join("");
  }
  function openPay() {
    const t = tot();
    const s = sheet(`<div class="sh-h"><h2>Cobrar</h2><button class="sh-x" id="x">${I.xDown}</button></div>
      <div class="receipt"><div class="r"><span>Subtotal</span><span>${money2(t.subtotal)}</span></div><div class="r"><span>ITBIS</span><span>${money2(t.itbis)}</span></div><div class="r t"><span>TOTAL</span><span>${money2(t.total)}</span></div></div>
      <label class="field"><span>Metodo de pago</span><select id="met"><option value="efectivo">Efectivo</option><option value="credito">Credito</option><option value="tarjeta">Tarjeta</option><option value="transferencia">Transferencia</option></select></label>
      <label class="field" id="recw"><span>Efectivo recibido</span><input id="rec" inputmode="decimal" placeholder="${num(t.total)}"></label>
      <div class="field"><span id="clilbl">Cliente (opcional)</span>
        <div class="cliwrap"><select id="cli2"><option value="">Sin cliente</option>${clientOpts("")}</select>
        <button type="button" class="cliplus" id="cliplus" aria-label="Nuevo cliente">${I.userplus}</button></div>
        <div id="newcli" hidden style="margin-top:10px;display:none">
          <input id="ncn" placeholder="Nombre del cliente" autocomplete="off" style="width:100%;height:46px;border:1.5px solid var(--g-line);border-radius:14px;padding:0 14px;font-size:15px;margin-bottom:8px;outline:none">
          <input id="nct" inputmode="tel" placeholder="Telefono (opcional)" style="width:100%;height:46px;border:1.5px solid var(--g-line);border-radius:14px;padding:0 14px;font-size:15px;margin-bottom:8px;outline:none">
          <input id="ncd" placeholder="Direccion (opcional)" style="width:100%;height:46px;border:1.5px solid var(--g-line);border-radius:14px;padding:0 14px;font-size:15px;margin-bottom:8px;outline:none">
          <div style="display:flex;gap:10px"><button type="button" class="btn sec" id="ncx" style="flex:1">Cancelar</button><button type="button" class="btn" id="ncs" style="flex:1">Guardar y vincular</button></div>
        </div></div>
      <label class="field" id="fpw" style="display:none"><span>Fecha de pago (obligatoria)</span><input type="date" id="fpago"></label>
      <div id="chg" class="cnt"></div>
      <button class="big" id="done" style="width:100%">${I.check} Confirmar cobro</button>`);
    $("#x", s).onclick = () => closeSheet();
    const met = $("#met", s), rec = $("#rec", s), chg = $("#chg", s), cli = $("#cli2", s), done = $("#done", s);
    /* A credito exige cliente: sin cliente el boton queda inhabilitado. */
    const upd = () => {
      const cred = met.value === "credito";
      $("#recw", s).style.display = met.value === "efectivo" ? "block" : "none";
      const r = parseFloat(String(rec.value).replace(",", "."));
      chg.textContent = met.value === "efectivo" && r >= t.total ? "Devuelta: " + money2(r - t.total) : "";
      $("#clilbl", s).textContent = cred ? "Cliente (obligatorio para fiar)" : "Cliente (opcional)";
      $("#fpw", s).style.display = cred ? "block" : "none";
      const sinCliente = cred && !cli.value;
      const sinFecha = cred && !$("#fpago", s).value;
      done.disabled = sinCliente || sinFecha;
      let h = $("#credhint", s);
      let msg = "";
      if (sinCliente) msg = "Para vender a credito, elige o crea un cliente con el (+).";
      else if (sinFecha) msg = "Elige la fecha de pago para despachar el pedido a credito.";
      if (msg) {
        if (!h) { h = document.createElement("div"); h.id = "credhint"; h.className = "hint"; done.before(h); }
        h.textContent = msg;
      } else if (h) h.remove();
    };
    met.onchange = upd; rec.oninput = upd; cli.onchange = upd; $("#fpago", s).onchange = upd;
    /* (+) crea un cliente nuevo y lo vincula a esta venta sin salir del cobro */
    const nb = $("#newcli", s);
    const showNew = (v) => { nb.style.display = v ? "block" : "none"; if (v) setTimeout(() => $("#ncn", s).focus(), 60); };
    $("#cliplus", s).onclick = () => showNew(nb.style.display === "none");
    $("#ncx", s).onclick = () => showNew(false);
    $("#ncs", s).onclick = () => {
      const nom = $("#ncn", s).value.trim();
      if (!nom) { toast("Escribe el nombre del cliente"); $("#ncn", s).focus(); return; }
      const dup = (db().clients || []).find((c) => window.PPVoice.norm(c.nombre) === window.PPVoice.norm(nom));
      let c = dup;
      if (!c) {
        c = { cid: S.uid("C"), nombre: nom, telefono: $("#nct", s).value.trim(), direccion: $("#ncd", s).value.trim(), nota: "", limite_credito: 0, activo: true };
        (db().clients = db().clients || []).push(c); S.save(); window.PPSync.saveCliente(c);
      }
      cli.innerHTML = '<option value="">Sin cliente</option>' + clientOpts(c.cid);
      cli.value = c.cid; showNew(false); $("#ncn", s).value = ""; $("#nct", s).value = ""; $("#ncd", s).value = "";
      toast(dup ? "Cliente existente vinculado" : "Cliente creado y vinculado"); upd();
    };
    upd();
    $("#done", s).onclick = () => {
      if (met.value === "credito" && !$("#cli2", s).value && !(($("#ncn", s) || {}).value || "").trim()) return toast("Elige el cliente para fiar");
      /* la venta queda a nombre del cliente aunque se escriba sin elegirlo en la lista:
         se busca por nombre y, si no existe, se crea, para que aparezca en su detalle */
      const cliSel = $("#cli2", s).value || "";
      const cliNom = ((($("#ncn", s) || {}).value) || "").trim();
      let clienteF = (db().clients || []).find((x) => x.cid === cliSel) || null;
      if (!clienteF && cliNom) {
        clienteF = (db().clients || []).find((x) => x.nombre && x.nombre.trim().toLowerCase() === cliNom.toLowerCase()) || null;
        if (!clienteF) {
          clienteF = { cid: S.uid("C"), nombre: cliNom, telefono: ((($("#nct", s) || {}).value) || "").trim(),
            direccion: ((($("#ncd", s) || {}).value) || "").trim(), nota: "", limite_credito: 0, activo: true };
          db().clients.push(clienteF); window.PPSync.saveClient && window.PPSync.saveClient(clienteF);
        }
        const sel = $("#cli2", s);
        if (sel) { sel.innerHTML = '<option value="">Sin cliente</option>' + (window.PPClientOpts ? window.PPClientOpts(clienteF.cid) : ""); sel.value = clienteF.cid; }
      }
      const sale = {
        vid: S.uid("V"), fecha: new Date().toISOString(),
        lineas: cart().lines.map((l) => ({ ...l })),
        subtotal: t.subtotal, itbis: t.itbis, total: t.total, aplica_itbis: cart().itbis,
        metodo: met.value, cajero: (db().session && db().session.nombre) || "Caja",
        recibido: (() => { const r = parseFloat(String(rec.value || "").replace(",", ".")); return isFinite(r) ? r : 0; })(),
        cambio: (() => { const r = parseFloat(String(rec.value || "").replace(",", ".")); return isFinite(r) && r >= t.total ? S.round2(r - t.total) : 0; })(),
        fecha_pago: met.value === "credito" ? $("#fpago", s).value : "",
        cliente_id: clienteF ? clienteF.cid : "", cliente: clienteF ? clienteF.nombre : "",
      };
      registrarCobro(sale);
    };
  }
  /* WhatsApp del cliente de la venta: para abrir el chat directo */
  function waDeVenta(s) {
    if (!s) return "";
    if (s.cliente_whatsapp) return s.cliente_whatsapp;
    const c = (db().clients || []).find((x) => x.cid === s.cliente_id) ||
      (db().clients || []).find((x) => x.nombre && s.cliente && x.nombre.toLowerCase() === String(s.cliente).toLowerCase());
    return c ? (c.whatsapp || c.telefono || "") : "";
  }

  /* ticket en texto para WhatsApp: abre el chat directo, nunca el menu de Android */
  function enviarTicketWa(v, telefono) {
    const texto = window.PPTicket.waTicket(v);
    const r = window.PPTicket.enviarWhatsApp(texto, telefono);
    toast(r === "chat" ? "Abriendo el chat del cliente" : "Elige el contacto en WhatsApp");
  }

  /* pinta el resultado del comprobante en el recibo abierto */
  function pintarEcf(texto, tipo) {
    const el = $("#ecfRes");
    if (!el) return;
    el.className = "ecf-res " + (tipo || "");
    el.textContent = texto;
  }

  /* al cobrar: si el ITBIS esta encendido y hay emisor configurado, la factura sale sola */
  async function emitirAlCobrar(sale) {
    if (!window.PPFiscal || !window.PPFiscal.activo) return;
    if (!window.PPFiscal.activo()) { pintarEcf("Venta informal: sin comprobante electronico", "off"); return; }
    /* modo diario: la venta se guarda y entra en la factura unica de las 10:00 p.m. */
    if (window.PPEcfDiario && window.PPEcfDiario.modo() === "diaria") {
      try { sale.ecf_diario = true; S.save(); } catch (_) {}
      pintarEcf("Se incluira en la factura unica del dia (10:00 p.m.)", "work");
      return;
    }
    const c = window.PPFiscal.cfg();
    if (!c.rnc || !c.ncf) { pintarEcf("Falta configurar el emisor en Fiscal", "warn"); return; }
    pintarEcf("Emitiendo comprobante electronico...", "work");
    try {
      const r = await window.PPFiscal.emitir(sale, {});
      if (r && r.reg && r.reg.ncf) pintarEcf(r.reg.ncf + " - " + (r.reg.estado || ""), r.ok ? "ok" : "warn");
      else if (r && r.sinNumeros) pintarEcf("Venta guardada como ticket normal: esta caja no tiene numeros e-NCF. Conecta a internet para pedirlos.", "warn");
      else pintarEcf((r && r.error) || "No se pudo emitir el comprobante", "warn");
    } catch (e) { pintarEcf("No se pudo emitir: " + (e.message || e), "warn"); }
  }


  /* Registro unico de una venta ya armada. Lo usan el cobro normal y Venta Flash,
     para que exista un solo camino de almacenamiento, stock, sincronizacion y recibo. */
  /* ---------------- Venta Flash ----------------
     Mantener 0.5 s una tarjeta vende ese producto de una sola vez: no abre el
     talonario ni pide pulsar COBRAR. Solo con un producto en la venta. */
  let flashLock = 0;
  function ventaFlash(pid) {
    if (!flashActivo()) return false;          /* apagada desde el rayo */
    const ahora = Date.now();
    if (ahora - flashLock < 1200) return false;          /* un gesto, una venta */
    let p = (db().products || []).find((x) => x.pid === pid);
    if (!p && window.PPCatalogoDR && window.PPCatalogoDR.PRODUCTOS) {
      /* la tarjeta puede venir del catalogo global aun sin sembrar en este negocio */
      const g = window.PPCatalogoDR.PRODUCTOS.find((x) => x.pid === pid || x.gid === pid);
      if (g) {
        try { window.PPCatalogoDR.sembrar(); } catch (_) {}
        p = (db().products || []).find((x) => x.pid === pid) ||
            (db().products || []).find((x) => x.gid === g.gid);
      }
    }
    if (!p) { toast("Ese ítem aun no esta en tu inventario. Abrelo y guardalo primero."); return false; }
    const lineas = (cart().lines || []);
    /* solo un producto: vacio, o exactamente este */
    if (lineas.length > 1 || (lineas.length === 1 && lineas[0].pid !== pid)) {
      toast("Venta Flash es solo para un ítem. Termina o limpia esta venta.");
      return false;
    }
    let linea = lineas[0];
    if (!linea) {
      addLine(p, 1);                    /* respeta unidad y precio configurados */
      linea = (cart().lines || [])[0];
    }
    if (!linea) return false;
    flashLock = ahora;
    const t = tot();
    const sale = {
      vid: S.uid("V"), fecha: new Date().toISOString(),
      lineas: (cart().lines || []).map((l) => ({ ...l })),
      subtotal: t.subtotal, itbis: t.itbis, total: t.total, aplica_itbis: cart().itbis,
      metodo: "efectivo", cajero: (db().session && db().session.nombre) || "Caja",
      recibido: t.total, cambio: 0, fecha_pago: "", cliente_id: "", cliente: ""
    };
    try {
      registrarCobro(sale);             /* mismo camino que COBRAR */
    } catch (e) {
      flashLock = 0;
      toast("No se pudo registrar la venta. Intenta de nuevo.");
      return false;
    }
    return true;
  }

  /* Un solo gesto para toda la app: cualquier tarjeta de producto, en la rejilla del
     panel o en la hoja del catalogo, vende al mantenerla 0.5 s. */
  let flashGestoListo = false;
  /* Venta Flash solo existe donde se vende: la rejilla del panel y el catalogo modal.
     El inventario (#cl) es para crear y editar productos, ahi nunca se vende. */
  /* Una tarjeta puede quedar con el identificador de antes de una resiembra del
     catalogo. Se resuelve por pid y, si ya no existe, por nombre exacto. */
  function productoDeTarjeta(el) {
    if (!el) return null;
    const lista = db().products || [];
    const porId = lista.find((x) => x.pid === el.dataset.p);
    if (porId) return porId;
    const nom = String(el.getAttribute("data-n") || el.getAttribute("aria-label") || (el.innerText || "").split("\n")[0] || "").trim();
    if (!nom) return null;
    const bajo = nom.toLowerCase();
    return lista.find((x) => x.nombre && x.nombre.trim().toLowerCase() === bajo) || null;
  }

  /* Venta Flash se puede apagar desde el rayo de la barra de lista. */
  /* Impresion automatica: el ticket sale solo al confirmar el cobro. */
  function autoPrintActivo() { try { const s = db().settings || {}; return s.autoPrint === true; } catch (_) { return false; } }
  function setAutoPrint(v) { try { const d = db(); d.settings = d.settings || {}; d.settings.autoPrint = !!v; S.save(); } catch (_) {} }

  /* Adaptacion por tipo de negocio: cada comercio ve solo lo que usa.
     No borra funciones: las esconde cuando no aplican y las devuelve al cambiar de tipo. */
  function aplicarPerfilUI() {
    try {
      const N = window.PPNegocio; if (!N) return;
      const v = N.vende();
      document.body.dataset.vende = v;
      document.body.classList.toggle("solo-servicios", v === "servicios");
      document.body.classList.toggle("solo-productos", v === "productos");
      /* sin existencias no tiene sentido el switch de stock */
      const ocultar = v === "servicios";
      ["csStock", "pcStock"].forEach((id) => {
        const b = document.getElementById(id);
        if (!b) return;
        const caja = b.closest("label, .pc-sw") || b;
        caja.style.display = ocultar ? "none" : "";
      });
      /* titulos: en un negocio de servicios no se habla de inventario */
      $$("[data-etiq-inv]").forEach((e) => { e.textContent = ocultar ? "Ítems" : "Inventario"; });
    } catch (_) {}
  }
  window.PPAplicarPerfil = aplicarPerfilUI;

  function flashActivo() { try { const s = db().settings || {}; return s.flash !== false; } catch (_) { return true; } }
  function setFlashActivo(v) { try { const d = db(); d.settings = d.settings || {}; d.settings.flash = !!v; S.save(); } catch (_) {} }

  /* ---------- Ajustes de los interruptores del Panel ----------
     Cada switch abre una hoja con opciones independientes. Todas viven en
     db().settings para que sobrevivan al cierre y a la sincronizacion. */
  function ajustesApp() { try { const d = db(); d.settings = d.settings || {}; return d.settings; } catch (_) { return {}; } }
  function impresionManualActiva() { return ajustesApp().printManual !== false; }
  function setImpresionManual(v) { ajustesApp().printManual = !!v; S.save(); }
  function stockVisible() { return ajustesApp().stockVisible !== false; }
  function setStockVisible(v) { ajustesApp().stockVisible = !!v; S.save(); }
  function flashMultiple() { return ajustesApp().flashMultiple === true; }
  function setFlashMultiple(v) { ajustesApp().flashMultiple = !!v; S.save(); }
  function ecfEnvio() { try { return !!(window.PPFiscal && window.PPFiscal.activo && window.PPFiscal.activo()); } catch (_) { return false; } }
  function setEcfEnvio(v) { try { window.PPFiscal.setActivo(!!v); } catch (_) {} }
  function itbisActivo() { try { return !!(cart() && cart().itbis); } catch (_) { return false; } }
  function setItbisActivo(v) { try { const c = cart(); c.itbis = !!v; S.save(); } catch (_) {} }

  /* Hoja inferior con filas de interruptor. Cada fila guarda sola y repinta el Panel. */
  function hojaAjuste(titulo, filas) {
    const s = sheet(`<div class="sh-h"><h2>${esc(titulo)}</h2><button class="sh-x" id="x">${I.xDown}</button></div>
      <div class="aj-lista">${filas.map((f, i) => `<div class="aj-fila"><div class="aj-txt"><b>${esc(f.titulo)}</b><span>${esc(f.detalle || "")}</span></div><button type="button" class="sw ${f.get() ? "on" : ""}" data-aj="${i}" aria-pressed="${f.get() ? "true" : "false"}"></button></div>`).join("")}</div>`);
    s.querySelectorAll("[data-aj]").forEach((b) => {
      b.onclick = () => {
        const f = filas[Number(b.dataset.aj)];
        const v = !f.get();
        try { f.set(v); } catch (_) {}
        b.classList.toggle("on", v);
        b.setAttribute("aria-pressed", v ? "true" : "false");
        try { if (f.tras) f.tras(v); } catch (_) {}
        try { pintarSwitchesPanel(); } catch (_) {}
        try { render(); } catch (_) {}
        tap();
      };
    });
    return s;
  }

  /* Estado visual de los cuatro interruptores del Panel. */
  function pintarSwitchesPanel() {
    const pinta = (id, on) => { const b = document.getElementById(id); if (b) { b.classList.toggle("on", !!on); b.setAttribute("aria-pressed", on ? "true" : "false"); } };
    pinta("csSwImp", autoPrintActivo() || impresionManualActiva());
    pinta("csSwFlash", flashActivo() || flashMultiple());
    pinta("csSwStock", stockActivo() || !stockVisible());
    pinta("csSwEcf", ecfEnvio() || itbisActivo());
    pintarCobroFlash();
  }

  /* Cobro Flash: varios items del talonario en un solo clic.
     Valida existencias, calcula, registra, imprime si toca y emite e-CF si esta activo. */

  /* ---- Cobro Flash: barra de cobro rapido junto al talonario ----
     Muestra lo recibido a la izquierda, el total a la derecha y la devolucion en vivo. */
  function hayHojaAbierta() {
    try {
      const hs = document.querySelectorAll(".sheet, .hoja, .sh, .sheet-bg");
      for (const h of hs) {
        const r = h.getBoundingClientRect();
        const e = getComputedStyle(h);
        if (r.height > 8 && e.display !== "none" && e.visibility !== "hidden" && Number(e.opacity) > 0.05) return true;
      }
    } catch (_) {}
    return false;
  }
  function pintarCobroFlash() {
    const cf = document.getElementById("csCF");
    if (!cf) return;
    const n = ((cart() && cart().lines) || []).length;
    const soloPanel = document.body.classList.contains("panel-view");
    const tapado = document.body.classList.contains("tal-open") || document.body.classList.contains("tal-prep") || hayHojaAbierta();
    cf.hidden = !(flashMultiple() && n >= 1 && soloPanel && !tapado);
    if (cf.hidden) return;
    const t = tot().total;
    const tb = document.getElementById("csCFt");
    if (tb) tb.textContent = money(t);
    const inp = document.getElementById("csCFr");
    const dev = document.getElementById("csCFd");
    const rec = inp ? Number(String(inp.value || "").replace(",", ".")) : 0;
    if (dev) {
      if (rec > 0 && rec >= t) { dev.hidden = false; dev.textContent = "Devuelta " + money(S.round2(rec - t)); dev.classList.add("ok"); }
      else if (rec > 0) { dev.hidden = false; dev.textContent = "Faltan " + money(S.round2(t - rec)); dev.classList.remove("ok"); }
      else { dev.hidden = true; }
    }
  }

  function cobroFlash() {
    if (Date.now() - (window.__cfLock || 0) < 1500) return;      /* un clic, una venta */
    const lineas = (cart().lines || []).slice();
    if (lineas.length < 1) { toast("Agrega al menos un ítem para cobrar"); return; }
    for (const l of lineas) {
      const p = db().products.find((x) => x.pid === l.pid);
      if (p && faltaStock(p, l.cant)) { toast("Sin existencias: " + p.nombre); return; }
      if (!(l.cant > 0)) { toast("Cantidad no valida en " + (l.nombre || "un item")); return; }
    }
    const inpR = document.getElementById("csCFr");
    const recibido = inpR ? Number(String(inpR.value || "").replace(",", ".")) : 0;
    const t = tot();
    if (recibido > 0 && recibido < t.total) {
      toast("Faltan " + money(S.round2(t.total - recibido)) + " para cubrir el total");
      return;
    }
    window.__cfLock = Date.now();
    const sale = {
      vid: S.uid("V"), fecha: new Date().toISOString(),
      lineas: lineas.map((l) => ({ ...l })),
      subtotal: t.subtotal, itbis: t.itbis, total: t.total, aplica_itbis: cart().itbis,
      metodo: "efectivo", cajero: (db().session && db().session.nombre) || "Caja",
      recibido: t.total, cambio: 0, fecha_pago: "", cliente_id: "", cliente: "", flash: "multiple",
    };
    try {
      registrarCobro(sale);                    /* mismo camino que COBRAR: stock, ticket, e-CF */
      try { cerrarTalonario(); } catch (_) {}
      toast("Cobro Flash: venta registrada por " + money2(sale.total));
    } catch (e) {
      window.__cfLock = 0;
      toast("No se pudo registrar la venta. Intenta de nuevo.");
    }
  }

  function zonaDeVenta(el) {
    if (!el || !el.closest) return false;
    if (el.closest("#cl")) return false;
    return !!el.closest("#pwGrid, #csGrid");
  }

  function activarVentaFlash() {
    if (flashGestoListo) return;
    flashGestoListo = true;
    let tm = null, card = null, x0 = 0, y0 = 0, anillo = null, ultimo = 0, s0 = 0, caja0 = null;
    let listo = false, movido = false, pidListo = "";
    /* si la lista se desplaza, el gesto no es una pulsacion larga: se cancela */
    const cajaDe = (el) => { let n = el; while (n && n !== document.body) { const st = getComputedStyle(n); if (/(auto|scroll)/.test(st.overflowY) && n.scrollHeight > n.clientHeight + 4) return n; n = n.parentElement; } return null; };
    const seMovio = () => (caja0 && Math.abs(caja0.scrollTop - s0) > 6);
    const limpiar = () => {
      clearTimeout(tm); tm = null;
      if (anillo) { anillo.remove(); anillo = null; }
      if (card) card.classList.remove("flash-hold");
      card = null;
    };
    document.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "touch") return;      /* el dedo lo maneja touchstart */
      if (e.button && e.button !== 0) return;
      const b = e.target && e.target.closest ? e.target.closest(".pcard") : null;
      if (!b || !b.dataset.p || !zonaDeVenta(b)) return;
      limpiar(); listo = false; movido = false; card = b; x0 = e.clientX; y0 = e.clientY; caja0 = cajaDe(b); s0 = caja0 ? caja0.scrollTop : 0;
      b.classList.add("flash-hold");
      anillo = document.createElement("i"); anillo.className = "ph-anillo"; b.appendChild(anillo);
      const pid = (productoDeTarjeta(b) || {}).pid || b.dataset.p;
      pidListo = pid;
      tm = setTimeout(() => {
        if (movido || seMovio()) return limpiar();
        listo = true;                        /* armado: se confirma al soltar */
        if (navigator.vibrate) { try { navigator.vibrate(18); } catch (_) {} }
        if (card) card.classList.add("flash-listo");
      }, 500);
    }, { passive: true });
    document.addEventListener("pointermove", (e) => {
      if (!tm || e.pointerType === "touch") return;     /* el dedo lo mide touchmove */
      if (Math.abs(e.clientX - x0) > 6 || Math.abs(e.clientY - y0) > 6 || seMovio()) { movido = true; limpiar(); }
    }, { passive: true });
    ["pointerup", "pointercancel"].forEach((ev) => document.addEventListener(ev, (e) => {
      if (e.pointerType === "touch") return;            /* el dedo lo cierra touchend */
      const vender = listo && !movido && pidListo;
      listo = false; movido = false; pidListo = "";
      limpiar();
      if (vender) { ultimo = Date.now(); ventaFlash(vender); }
    }, { passive: true }));

    /* dedo: touchstart no se cancela al mantener pulsado como si pasa con pointer */
    document.addEventListener("touchstart", (e) => {
      if (e.touches.length !== 1) return limpiar();
      const b = e.target && e.target.closest ? e.target.closest(".pcard") : null;
      if (!b || !b.dataset.p || !zonaDeVenta(b)) return;
      /* sin preventDefault: el dedo sigue pudiendo deslizar la lista con normalidad */
      limpiar(); listo = false; movido = false; card = b; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; caja0 = cajaDe(b); s0 = caja0 ? caja0.scrollTop : 0;
      b.classList.add("flash-hold");
      anillo = document.createElement("i"); anillo.className = "ph-anillo"; b.appendChild(anillo);
      const pid = (productoDeTarjeta(b) || {}).pid || b.dataset.p;
      pidListo = pid;
      tm = setTimeout(() => {
        if (movido || seMovio()) return limpiar();
        listo = true;
        if (navigator.vibrate) { try { navigator.vibrate(18); } catch (_) {} }
        if (card) card.classList.add("flash-listo");
      }, 500);
    }, { passive: true });
    /* el menu de pulsacion larga del sistema es lo unico que hay que evitar:
       se apaga el menu contextual en las tarjetas sin tocar el desplazamiento */
    document.addEventListener("contextmenu", (e) => {
      const b = e.target && e.target.closest ? e.target.closest(".pcard") : null;
      if (b && zonaDeVenta(b)) e.preventDefault();
    }, { passive: false });
    document.addEventListener("touchmove", (e) => {
      if (!tm || !e.touches.length) return;
      const t = e.touches[0];
      if (Math.abs(t.clientX - x0) > 6 || Math.abs(t.clientY - y0) > 6 || seMovio()) { movido = true; limpiar(); }
    }, { passive: true });
    const cerrarGesto = () => {
      const vender = listo && !movido && pidListo;
      listo = false; movido = false;
      limpiar();
      if (vender) { ultimo = Date.now(); ventaFlash(vender); }
      pidListo = "";
    };
    document.addEventListener("touchend", (e) => {
      /* si el dedo termino lejos de donde empezo, fue un deslizamiento */
      try {
        const t = e.changedTouches && e.changedTouches[0];
        if (t && (Math.abs(t.clientX - x0) > 6 || Math.abs(t.clientY - y0) > 6)) movido = true;
      } catch (_) {}
      if (caja0 && Math.abs(caja0.scrollTop - s0) > 6) movido = true;
      cerrarGesto();
    }, { passive: true });
    document.addEventListener("touchcancel", () => { listo = false; movido = false; pidListo = ""; limpiar(); }, { passive: true });
    /* cualquier desplazamiento cancela el gesto, sin depender de encontrar el contenedor */
    document.addEventListener("scroll", () => { if (tm) { movido = true; limpiar(); } }, true);
    /* el toque que sigue al gesto no suma otra unidad ni abre otra cosa */
    document.addEventListener("click", (e) => {
      const al = e.target && e.target.closest ? e.target.closest(".pcard") : null;
      if (Date.now() - ultimo < 800 && al && zonaDeVenta(al)) {
        e.stopImmediatePropagation(); e.preventDefault();
      }
    }, true);
  }

  function registrarCobro(sale) {
    sale.descuenta_stock = stockActivo();          /* queda registrado si esta venta movio el inventario */
    db().sales.push(sale);
    if (sale.descuenta_stock) {
      for (const l of lineasDe(sale)) { const p = db().products.find((x) => x.pid === l.pid); if (p && p.tipo !== "servicio" && typeof p.stock === "number") { p.stock = S.round2(p.stock - l.cant); window.PPSync.saveProduct(p); } }
    }
    /* v203: aviso cuando el producto toca su stock minimo (una vez, hasta que se reponga) */
    try {
      let avisados = {};
      try { avisados = JSON.parse(localStorage.getItem("produpos.avisos.stock") || "{}") || {}; } catch (_) {}
      for (const l of lineasDe(sale)) {
        const p = db().products.find((x) => x.pid === l.pid);
        if (!p || p.tipo === "servicio" || typeof p.stock !== "number") continue;
        const min = Number(p.stockMin) || 0;
        if (min > 0 && p.stock <= min && !avisados[p.pid]) {
          avisados[p.pid] = Date.now();
          const txt = "Stock mínimo alcanzado: " + p.nombre + ". Existencias actuales: " + p.stock;
          try {
            if (window.Notification && Notification.permission === "granted") new Notification("FácilPOS", { body: txt });
            else toast(txt);
          } catch (_) { toast(txt); }
        }
      }
      for (const pid of Object.keys(avisados)) {
        const p = db().products.find((x) => x.pid === pid);
        if (p && typeof p.stock === "number" && p.stock > (Number(p.stockMin) || 0)) delete avisados[pid];
      }
      localStorage.setItem("produpos.avisos.stock", JSON.stringify(avisados));
    } catch (_) {}
    cart().lines = []; S.save(); window.PPSync.saveSale(sale);
    /* impresion automatica: una sola vez por venta, y nunca antes de estar registrada */
    try {
      if (autoPrintActivo() && !sale.__impreso && window.PPTicket) {
        sale.__impreso = true;
        setTimeout(() => {
          try {
            window.PPTicket.imprimirConVentana(
              window.PPTicket.lineasVenta(sale, db().settings.negocio || "Mi negocio", db().settings.direccion || "", db().settings.telefono || ""),
              "ticket");
          } catch (_) {}
        }, 400);
      }
    } catch (_) {}
    if (window.PPIdentidad) window.PPIdentidad.registrarVenta(sale);   /* identidad + cola idempotente */
    guardarOrderTexto("");   /* el cobro confirmado limpia la lista de pedido */
    receipt(sale);
    emitirAlCobrar(sale);    /* con el ITBIS encendido la factura sale sola */
    return sale;
  }

  function receipt(sale) {
    try { cerrarTalonario(); } catch (_) {}
    const s = sheet(`<div class="ok-big"><div class="tk">${I.ok}</div><h2>Venta registrada</h2><div class="cnt">${new Date(sale.fecha).toLocaleString("es-DO")}</div></div>
      <div class="receipt">${lineasDe(sale).map((l) => `<div class="r"><span>${num(l.cant)} x ${esc(l.nombre)}</span><span>${money(l.cant * l.precio)}</span></div>`).join("")}
      <div class="r"><span>Subtotal</span><span>${money2(sale.subtotal)}</span></div><div class="r"><span>ITBIS</span><span>${money2(sale.itbis)}</span></div><div class="r t"><span>TOTAL</span><span>${money2(sale.total)}</span></div></div>
      <div class="ecf-res" id="ecfRes"></div>
      <div class="sh-f rcp"><button class="big miniwa" id="wa">${I.wa} <span class="bl">Enviar ticket</span></button><button class="m negro ancho" id="pr" aria-label="Imprimir por Bluetooth">${I.print}<span class="bl">Imprimir</span></button><button class="m" id="img" aria-label="Ticket en imagen" hidden style="display:none">${I.ticket}</button></div>
      <button class="btn sec" id="nw" style="margin-top:14px">Nueva venta</button>`);
    $("#pr", s).onclick = () => {
      if (!impresionManualActiva()) { toast("La impresión manual está apagada. Actívala en el Panel, en Imprimir."); return; }
      window.PPTicket.imprimirConVentana(window.PPTicket.lineasVenta(sale, db().settings.negocio || "Mi negocio", db().settings.direccion || "", db().settings.telefono || ""), "ticket");
    };
    $("#wa", s).onclick = () => enviarTicketWa(sale, waDeVenta(sale));
    const im = $("#img", s);
    if (im) im.onclick = async () => {
      try {
        const neg = db().settings.negocio || "Mi negocio";
        const c = window.PPTicket.lienzoVenta(sale, { negocio: neg, direccion: db().settings.direccion || "", telefono: db().settings.telefono || "" });
        const r = await window.PPTicket.compartir(c, "ticket-" + (sale.vid || "pedido") + ".png");
        if (r === "descargado") toast("Imagen guardada. Adjuntala en WhatsApp");
        else if (r === "compartido") toast("Ticket compartido");
      } catch (e) { toast("No se pudo generar la imagen"); }
    };
    $("#nw", s).onclick = () => { closeSheet(); render(); };
  }

  /* ---------- Catalogo ---------- */
  let catQ = "", catCat = "";
  function renderCatalogo() {
    const todos = db().products || [];
    const activos = todos.filter((p) => p.activo !== false);
    const inactivos = todos.length - activos.length;
    const compartidos = (window.PPCatalogoDR && window.PPCatalogoDR.PRODUCTOS.length) || 0;
    const cats = [...new Set(todos.map((p) => p.categoria).filter(Boolean))].sort();
    $("#view").innerHTML = `<div class="stickbar">
        <div class="searchrow">
          <div class="search">${I.search}<input id="cq" placeholder="Buscar ítem…" value="${esc(catQ)}" autocomplete="off"></div>
          <button class="fbtn ${catCat ? "on" : ""}" id="cfil" aria-label="Filtrar ítems">${I.filtro}</button>
        </div>
        <div class="filtro-pop" id="cfp" hidden>
          <button class="fopt ${catCat === "" ? "on" : ""}" data-cat="">Todas las categorías ${I.check}</button>
          ${cats.map((c) => `<button class="fopt ${catCat === c ? "on" : ""}" data-cat="${esc(c)}">${esc(c)} ${I.check}</button>`).join("")}
        </div>
      </div>
      <div class="lista-scroll">
      <p class="cnt cat-filtro" id="catFiltro"></p>
      <div class="pgrid" id="cl"></div>
      </div>
      `;
    document.body.classList.add("barra-fija");
    /* Pintado por lotes: la pantalla responde al instante aunque haya cientos de
       productos, y el resto se añade al bajar. Antes se creaban todas las tarjetas
       de golpe, con su foto, y eso trababa la lista al deslizar. */
    const draw = () => {
      const t = window.PPVoice.norm(catQ);
      const l = db().products.filter((p) => p.activo !== false && (!catCat || p.categoria === catCat) && (!t || window.PPVoice.norm(p.nombre).includes(t)));
      const cont = $("#cl");
      if (!cont) return;

      const fil = $("#catFiltro");
      if (fil) fil.textContent = (catCat || t) ? l.length + " de " + activos.length + " ítems con este filtro" : "";

      const firma = catCat + "|" + catQ + "|" + l.length + "|" + (l[0] ? l[0].pid : "") + "|" + l.reduce((a, p) => a + (Number(p.precio) | 0) + (Number(p.stock) | 0), 0);
      if (firma === window.__firmaCat && cont.dataset.pintado === "1") return;   /* nada cambio: no se repinta */
      window.__firmaCat = firma;
      cont.dataset.pintado = "1";

      cont.innerHTML = "";
      if (!l.length) { cont.innerHTML = '<div class="empty">Sin ítems con ese filtro.</div>'; window.__masInv = null; return; }

      const LOTE = 60;
      let i = 0;
      const pintarLote = () => {
        const fin = Math.min(i + LOTE, l.length);
        const tpl = document.createElement("template");
        tpl.innerHTML = l.slice(i, fin).map((p) => pcard(p, `title="${esc(p.categoria || "General")}"`)).join("");
        cont.appendChild(tpl.content);
        i = fin;
        if (i >= l.length) window.__masInv = null;
      };
      pintarLote();
      window.__masInv = pintarLote;

      /* Un solo manejador para todas las tarjetas (antes era uno por tarjeta) */
      cont.onclick = (e) => {
        const b = e.target.closest(".pcard");
        if (!b) return;
        const p = db().products.find((x) => x.pid === b.dataset.p);
        if (p) editProduct(p);
      };

      /* Al acercarse al final se pinta el siguiente lote */
      const v = $("#view");
      if (v && !v.__loteInv) {
        v.__loteInv = true;
        v.addEventListener("scroll", () => {
          if (window.__masInv && v.scrollTop + v.clientHeight > v.scrollHeight - 700) window.__masInv();
        }, { passive: true });
      }
    };
    const inpC = $("#cq");
    if (inpC) inpC.oninput = (e) => {
      catQ = e.target.value;
      const pos = e.target.selectionStart;
      draw();
      const n2 = $("#cq"); if (n2) { n2.focus(); n2.setSelectionRange(pos, pos); }
    };
    const popC = $("#cfp"), btnC = $("#cfil");
    if (btnC && popC) {
      btnC.onclick = () => alternarFiltro(btnC, popC);
      $$("[data-cat]", popC).forEach((b) => (b.onclick = () => { catCat = b.dataset.cat; popC.hidden = true; btnC.classList.toggle("on", !!catCat); renderCatalogo(); }));
    }
    setFab(I.plus, () => editProduct(null), "Crear ítem");
    draw();
  }
  /* Hoja con las categorias para elegir con un toque. */
  function abrirFiltroCategorias(cats) {
    const s = sheet(`<div class="sh-h compacta"><h2>Categorias</h2><button class="sh-x" id="x">${I.xDown}</button></div>
      <div class="fopts">
        <button class="fopt ${catCat ? "" : "on"}" data-cat="">Todas las categorias ${I.check}</button>
        ${cats.map((c) => `<button class="fopt ${catCat === c ? "on" : ""}" data-cat="${esc(c)}">${esc(c)} ${I.check}</button>`).join("")}
      </div>`);
    $("#x", s).onclick = closeSheet;
    $$("[data-cat]", s).forEach((b) => (b.onclick = () => { catCat = b.dataset.cat; closeSheet(true); renderCatalogo(); }));
  }

  /* Opciones de unidad segun el perfil del negocio y el tipo de ítem; siempre incluye la actual */
  function unidadesOpciones(p) {
    const N = window.PPNegocio;
    const lista = N ? N.unidades(p.tipo === "servicio") : ["unidad", "libra", "onza", "litro", "funda", "caja", "docena"];
    const todas = lista.slice();
    if (p.unidad && todas.indexOf(p.unidad) < 0) todas.push(p.unidad);
    return todas.map((u) => `<option${u === p.unidad ? " selected" : ""}>${esc(u)}</option>`).join("") + '<option value="__nueva">+ Otra unidad…</option>';
  }
  /* Alterna el formulario entre producto (con inventario) y servicio (sin inventario) */
  function aplicarTipoItem(s, servicio) {
    $$(".campo-inv", s).forEach((e) => { e.hidden = servicio; });
    $$(".campo-serv", s).forEach((e) => { e.hidden = !servicio; });
  }

  function editProduct(p, nombreSugerido) {
    const n = !p; p = p || { pid: S.uid("P"), nombre: String(nombreSugerido || ""), precio: 0, unidad: (window.PPNegocio && window.PPNegocio.vende() === "servicios") ? "servicio" : "unidad", categoria: "", stock: 0, itbis: true, activo: true, tipo: (window.PPNegocio && window.PPNegocio.vende() === "servicios") ? "servicio" : "producto" };
    const s = sheet(`<div class="sh-h"><h2>${n ? "Crear ítem" : "Editar ítem"}</h2><button class="sh-x" id="x">${I.xDown}</button></div>
      ${p.gid ? `<div class="nota-global">${I.globe}<span>Del catálogo global: el nombre, la categoría y la foto son compartidos. El precio, el costo y el stock son solo de tu negocio.</span></div>` : ""}
      ${(window.PPNegocio && window.PPNegocio.vende() === "ambos") ? `<div class="tipo-item" id="tipoItem" role="group" aria-label="Tipo de ítem"><button type="button" class="ti-b${p.tipo === "servicio" ? "" : " on"}" data-t="producto">Producto</button><button type="button" class="ti-b${p.tipo === "servicio" ? " on" : ""}" data-t="servicio">Servicio</button></div>` : ""}
      <label class="field"><span>Nombre</span><input id="fn" value="${esc(p.nombre)}"></label>
      <div class="duo">
        <label class="field"><span>Precio (RD$)</span><input id="fp" inputmode="decimal" value="${p.precio || ""}"></label>
        <label class="field campo-inv"><span>Stock</span><input id="fs" inputmode="decimal" value="${p.stock || 0}"></label>
        <label class="field campo-serv" hidden><span>Duración (min)</span><input id="fdur" inputmode="numeric" value="${p.duracion || ""}" placeholder="Opcional"></label>
      </div>
      <label class="field campo-inv"><span>Stock mínimo</span><input id="fmin" inputmode="decimal" value="${p.stockMin || 0}" placeholder="0"></label>
      <div class="duo">
        <label class="field"><span>Costo (RD$)</span><input id="fco" inputmode="decimal" value="${p.costo || ""}" placeholder="Para calcular tus ganancias"></label>
        <label class="field"><span>Categoría</span><input id="fc" list="fcatList" value="${esc(p.categoria)}" placeholder="Elige o escribe">
          <datalist id="fcatList">${catsPanel().map((c) => `<option value="${esc(c)}"></option>`).join("")}</datalist></label>
      </div>
      <div class="cat-foto" id="cfBox">
        <span class="cf-prev" id="cfPrev">${(p.categoria && fotoCategoria(p.categoria)) ? `<img src="${esc(fotoCategoria(p.categoria))}" alt="">` : I.image}</span>
        <div class="cf-tx"><b>Foto de la categoría</b><small id="cfHint">${p.categoria ? "Toca para cambiarla" : "Escribe la categoría y sube su foto"}</small></div>
        <input type="file" accept="image/*" id="cfFile" hidden>
      </div>
      <label class="field"><span>Unidad</span><select id="fu">${unidadesOpciones(p)}</select></label>
      <div class="field"><span>Foto del ítem</span>
        <div class="upimg"><span class="pv" id="pv">${fotoDe(p)}</span>
          <label class="btn gris fbtn2" style="margin:0">${I.image}<span>Subir</span><input type="file" accept="image/*" id="fi" hidden></label>
          <label class="btn gris fbtn2" style="margin:0">${I.cam}<span>Tomar</span><input type="file" accept="image/*" capture="environment" id="fcam" hidden></label>
        </div>
      </div>
      ${p.gid ? `<button class="btn-global" id="fres">${I.check}<span>Restaurar nombre, categoría y foto del catálogo</span></button>` : ""}
      <button class="btn" id="sv" style="margin-top:12px">Guardar</button>${n ? "" : '<button class="btn red" id="dl" style="margin-top:10px">Eliminar</button>'}`);
    $("#x", s).onclick = closeSheet;
    /* tipo de ítem: producto con inventario o servicio sin inventario */
    aplicarTipoItem(s, p.tipo === "servicio");
    $$("#tipoItem .ti-b", s).forEach((b) => (b.onclick = () => {
      const serv = b.dataset.t === "servicio";
      p.tipo = serv ? "servicio" : "producto";
      $$("#tipoItem .ti-b", s).forEach((x) => x.classList.toggle("on", x === b));
      aplicarTipoItem(s, serv);
      /* las unidades se vuelven a ofrecer segun el tipo, conservando la actual si cabe */
      const fu = $("#fu", s); const actual = fu.value;
      p.unidad = (actual && actual !== "__nueva") ? actual : (window.PPNegocio ? window.PPNegocio.unidadPorDefecto(serv) : "unidad");
      fu.innerHTML = unidadesOpciones(p);
      if (serv && [...fu.options].some((o) => o.value === "servicio") && (actual === "unidad" || !actual)) fu.value = "servicio";
    }));
    /* unidad propia: se pide una vez y queda disponible para todo el negocio */
    $("#fu", s).onchange = () => {
      const fu = $("#fu", s);
      if (fu.value !== "__nueva") return;
      const nueva = (window.prompt("Nombre de la unidad (ej. bandeja, metro, minuto)") || "").trim().toLowerCase();
      if (!nueva) { fu.value = p.unidad || "unidad"; return; }
      if (window.PPNegocio) window.PPNegocio.agregarUnidad(nueva);
      p.unidad = nueva; fu.innerHTML = unidadesOpciones(p); fu.value = nueva;
    };
    /* foto de la categoria: se comprime y se guarda con el nombre de la categoria,
       asi la ficha del catalogo muestra esa imagen en la fila de categorias */
    const cfBox = $("#cfBox", s), cfFile = $("#cfFile", s);
    if (cfBox && cfFile) {
      cfBox.onclick = () => {
        if (!$("#fc").value.trim()) { toast("Escribe primero la categoría"); return; }
        cfFile.click();
      };
      cfFile.onchange = () => {
        const f = cfFile.files && cfFile.files[0]; if (!f) return;
        const rd = new FileReader();
        rd.onload = () => {
          const im = new Image();
          im.onload = () => {
            const cv = document.createElement("canvas");
            const lado = 300, k = Math.min(1, lado / Math.max(im.width, im.height));
            cv.width = Math.max(1, Math.round(im.width * k));
            cv.height = Math.max(1, Math.round(im.height * k));
            cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
            const url = cv.toDataURL("image/jpeg", 0.82);
            const cat = $("#fc").value.trim();
            ponerFotoCategoria(cat, url);
            $("#cfPrev").innerHTML = `<img src="${url}" alt="">`;
            $("#cfHint").textContent = "Foto guardada en " + cat;
            tap();
          };
          im.src = rd.result;
        };
        rd.readAsDataURL(f);
      };
    }
    /* foto opcional: se guarda comprimida y se usa en las tarjetas */
    let img = p.img || "";
    const procesar = (input) => {
      const f = input.files && input.files[0];
      if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        const im = new Image();
        im.onload = () => {
          /* se guarda liviana para que la foto viaje y quede guardada en la nube */
          const max = 320, k = Math.min(1, max / Math.max(im.width, im.height));
          const cv = document.createElement("canvas");
          cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
          cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
          img = cv.toDataURL("image/jpeg", 0.62);
          $("#pv", s).innerHTML = `<img src="${img}" alt="">`;
        };
        im.src = rd.result;
      };
      rd.readAsDataURL(f);
    };
    $("#fi", s).onchange = () => procesar($("#fi", s));
    $("#fcam", s).onchange = () => procesar($("#fcam", s));
    /* tocar la vista previa quita la foto */
    $("#pv", s).onclick = () => { if (!img) return; img = ""; $("#pv", s).innerHTML = I.box; toast("Foto quitada"); };
    $("#sv", s).onclick = () => {
      const nom = $("#fn", s).value.trim(), pr = parseFloat(String($("#fp", s).value).replace(",", "."));
      if (!nom || !(pr >= 0)) return toast("Falta el nombre o el precio");
      const co = parseFloat(String(($("#fco", s) || {}).value || "").replace(",", "."));
      Object.assign(p, { nombre: nom, precio: pr, unidad: $("#fu", s).value, categoria: $("#fc", s).value.trim(), stock: parseFloat($("#fs", s).value) || 0, stockMin: parseFloat($("#fmin", s).value) || 0, img });
      if (isNaN(co)) delete p.costo; else p.costo = co;
      /* un servicio no maneja existencias; guarda su duracion si se indico */
      if (p.tipo === "servicio") {
        p.stock = 0; p.stockMin = 0;
        const du = parseInt(($("#fdur", s) || {}).value, 10);
        if (du > 0) p.duracion = du; else delete p.duracion;
      } else { p.tipo = "producto"; delete p.duracion; }
      if (p.unidad === "__nueva") p.unidad = "unidad";
      /* si le cambia el nombre a un producto del catalogo global, deja de ser compartido */
      if (p.gid && window.PPCatalogoDR && window.PPCatalogoDR.porGid) {
        const ref = window.PPCatalogoDR.porGid(p.gid);
        if (ref && window.PPCatalogoDR.norm(ref.nombre) !== window.PPCatalogoDR.norm(nom)) delete p.gid;
      }
      if (n) db().products.push(p);
      /* si venia de "Ense\u00F1ar", el producto nuevo aprende la palabra que el comerciante dicto */
      if (n && aprenderFrase && window.PPMemoria) {
        window.PPMemoria.recordar(aprenderFrase, p.pid, p.nombre);
        aprenderFrase = "";
      }
      S.save(); window.PPSync.saveProduct(p); closeSheet(); toast("Ítem guardado"); render();
    };
    const fres = $("#fres", s);
    if (fres) fres.onclick = () => {
      const ref = window.PPCatalogoDR && window.PPCatalogoDR.porGid ? window.PPCatalogoDR.porGid(p.gid) : null;
      if (!ref) return toast("Ese ítem ya no está en el catálogo");
      Object.assign(p, { nombre: ref.nombre, categoria: ref.categoria, unidad: ref.unidad, img: ref.img });
      S.save(); if (window.PPSync) window.PPSync.saveProduct(p);
      closeSheet(); toast("Datos del catálogo restaurados"); render();
    };
    const dl = $("#dl", s);
    if (dl) dl.onclick = () => {
      db().products = db().products.filter((x) => x.pid !== p.pid);
      S.save(); window.PPSync.deleteProduct(p.pid); closeSheet(); toast("Ítem eliminado"); render();
      /* la memoria del negocio nunca queda apuntando a un producto que ya no existe */
      try { if (window.PPMemoria) window.PPMemoria.borrarProducto(p.pid); } catch (_) {}
    };
  }

  /* ---------- Analitica ---------- */
  function renderAnalitica() {
    if (window.PPAnalitica) return window.PPAnalitica.render($("#view"));
    $("#view").innerHTML = '<p class="cnt">Analitica no disponible.</p>';
  }


  /* ---------- Soporte ---------- */
  const DOC = [
    ["book", "Introduccion a FácilPOS", ["Que es FácilPOS?", "Requisitos del sistema", "Planes y precios"]],
    ["bolt", "Primeros pasos", ["Crear tu cuenta", "Configurar tu negocio", "Navegacion principal"]],
    ["cart", "Flujo completo de una venta", ["Venta manual", "Venta desde catalogo", "Venta por voz", "Lista de Pedido IA", "Cobro en efectivo", "Cobro a credito"]],
    ["users", "Gestion de clientes", ["Registrar clientes", "Historial de compras", "Registrar pagos", "Enviar WhatsApp"]],
    ["card", "Gestion de creditos", ["Crear credito", "Fecha de cobro", "Avisos de vencimiento", "Cobrar deuda"]],
    ["truck", "Gestion de proveedores", ["Registrar proveedores", "Pagos y cargos", "Historial de movimientos"]],
    ["box", "Gestion del catalogo", ["Mis ítems (favoritos)", "Catalogo global", "Mi Precio", "Crear ítems"]],
    ["chart", "Analitica", ["KPIs en tiempo real", "Ítems mas vendidos", "Deuda con proveedores"]],
    ["gear", "Configuracion", ["Datos del negocio", "Logo", "Ubicacion", "ITBIS"]],
    ["wa", "Integracion con WhatsApp", ["Facturas por WhatsApp", "Recordatorios de cobro"]],
    ["print", "Impresion Bluetooth", ["Impresoras compatibles", "Configurar conexion", "Imprimir ticket"]],
    ["mic", "Venta por voz", ["Dictado del navegador", "Motor local", "Cache inteligente"]],
    ["spark", "Lista de Pedido con IA", ["Texto a ítems", "Cache de intenciones", "Ítems no encontrados"]],
    ["bulb", "Buenas practicas", ["Organizar favoritos", "Registrar clientes", "Revisar analitica diaria"]],
    ["help", "Solucion de problemas", ["No conecta microfono", "No imprime", "No descarga el motor"]],
    ["shield", "Administracion", ["Comercios registrados", "Panel del dueno"]],
  ];
  const TIPS = [["bolt", "Vende mas rapido", "Usa favoritos para acceder a tus ítems mas vendidos con un solo toque."], ["box", "Organiza tu catalogo", "Marca los ítems frecuentes; apareceran en 'Mis ítems' al instante."], ["list", "Uso de Lista de Pedido", "Escribe varios ítems en texto libre y la IA los agrega todos a la vez."], ["mic", "Uso de venta por voz", "Dicta el pedido en lenguaje natural. La IA transcribe e interpreta automaticamente."], ["users", "Gestion de clientes", "Registra cada cliente con WhatsApp para enviar facturas y recordar cobros."], ["card", "Organizacion de creditos", "Asigna fecha de cobro y recibe avisos antes del vencimiento."], ["globe", "Portal Global de Suplidores", "Usa el catalogo global compartido para mantener precios consistentes."]];
  const FAQ = [["Como hago una venta manual?", "Toca + en el Panel, busca el ítem, ajusta la cantidad y toca Cobrar."], ["Como vendo desde el catalogo?", "Abre Catalogo, toca el ítem y se agrega al talonario."], ["Como funciona la venta por voz?", "Toca el microfono negro y dicta, por ejemplo: dos libras y media de arroz. La IA interpreta y te pide confirmar."], ["Que es la Lista de Pedido con IA?", "Una caja de texto donde escribes o dictas varios ítems a la vez. La IA los cruza con tu catalogo."], ["Como comparto una factura por WhatsApp?", "Al cobrar toca Enviar por WhatsApp. Se abre el chat con el detalle de la venta."], ["Puedo enviar facturas en texto?", "Si. El detalle se envia como mensaje de texto ordenado."], ["Puedo enviar facturas en imagen?", "Puedes imprimir o guardar el ticket como imagen desde el boton de impresion."], ["Como funcionan los creditos?", "Elige A credito al cobrar, asigna cliente y fecha de cobro."], ["Como activo el ITBIS?", "En el Panel, el interruptor ITBIS 18% aplica o quita el impuesto de la venta."], ["Como registro un cliente?", "Al cobrar escribe el nombre del cliente. En Gestion de clientes guardas su WhatsApp."], ["Funciona sin internet?", "Si. Todo se guarda en tu telefono y sube solo cuando vuelve la conexion."]];
  const QUICK = [["cart", "Crear una venta", "Agrega ítems y cobra en segundos."], ["users", "Registrar un cliente", "Guarda nombre, WhatsApp y direccion."], ["truck", "Registrar un proveedor", "Agrega proveedores con saldo inicial."], ["box", "Registrar una compra", "Registra movimientos de proveedor."], ["list", "Compartir una factura", "Envia facturas por WhatsApp."], ["print", "Imprimir factura", "Conecta tu impresora Bluetooth."], ["card", "Registrar credito", "Vende a credito con fecha de cobro."], ["tag", "Cobrar una deuda", "Registra pagos de clientes."], ["wa", "Configurar WhatsApp", "Conecta tu numero de WhatsApp."], ["print", "Configurar impresion", "Configura impresora termica ESC/POS."]];
  function renderSoporte() {
    /* Si hay un tema abierto, manda la subpantalla de la guia */
    if (window.PPGuia && window.PPGuia.activa() && window.PPGuia.render($("#view"), DOC)) return;
    $("#view").innerHTML = `
      <div class="hx-hero">
        <div class="hx-tt"><div class="hx-ic">${I.help}</div><div><h2>Centro de ayuda</h2><p>Todo lo que necesitas para operar FácilPOS</p></div></div>
        <div class="hx-srch">${I.search}<input id="sq" placeholder="Buscar en la ayuda" autocomplete="off"></div>
        <div class="hx-st" hidden><span class="dot" id="svcdot"></span><span id="svc">Operativo</span></div>
      </div>

      <h3 class="hx-h">Accesos rapidos</h3>
      <div class="hx-grid" id="hxq">${QUICK.map(([ic, t, p], i) => `<button class="hx-card" data-q="${i}"><span class="hx-ib">${I[ic]}</span><b>${t}</b><span>${p}</span></button>`).join("")}</div>

      <h3 class="hx-h">Guias por tema</h3>
      <div class="hx-list" id="hxd">${DOC.map(([ic, t, items], i) => `<div class="hx-acc" data-tema="${esc(t + " " + items.join(" "))}"><button class="hx-acc-b"><span class="hx-ib sm">${I[ic]}</span><b>${t}</b><i class="hx-n">${items.length}</i>${I.chev}</button><ul>${items.map((x, j) => `<li><button class="hx-lnk" data-gt="${i}" data-gi="${j}"><span>${x}</span>${I.chev}</button></li>`).join("")}</ul></div>`).join("")}</div>

      <h3 class="hx-h">Preguntas frecuentes</h3>
      <div class="hx-list" id="hxf">${FAQ.map(([q, r], i) => `<div class="hx-faq" data-tema="${esc(q + " " + r)}"><button class="hx-faq-b"><span>${q}</span>${I.down}</button><div class="hx-a">${r}</div></div>`).join("")}</div>

      <h3 class="hx-h">Soporte directo</h3>
      <div class="hx-contact">
        <div class="hx-btns"><a href="https://wa.me/18296469885" target="_blank" rel="noopener" class="hx-b1">${I.wa} Escribir WhatsApp</a><a href="mailto:domingoguerra688@gmail.com" class="hx-b2">${I.mail} Enviar correo</a></div>
      </div>
      <p class="hx-foot">FácilPOS &middot; Sistema de gestion de pedidos para colmados, mini markets y almacenes. Hecho para el comercio dominicano.</p>`;

    /* acordeones */
    $$(".hx-acc-b").forEach((b) => (b.onclick = () => b.parentElement.classList.toggle("open")));
    /* cada enlace abre su subpantalla de la guia */
    window.PPSoporteRefrescar = renderSoporte;
    $$(".hx-lnk").forEach((b) => (b.onclick = (e) => {
      e.stopPropagation();
      if (!window.PPGuia) return;
      window.PPGuia.abrir(b.dataset.gt, b.dataset.gi);
      renderSoporte();
      const v = $("#view"); if (v) v.scrollTop = 0;
    }));
    $$(".hx-faq-b").forEach((b) => (b.onclick = () => b.parentElement.classList.toggle("open")));

    /* accesos rapidos */
    const GUIA = {
      "Crear una venta": () => go("panel"),
      "Registrar un cliente": () => go("clientes"),
      "Registrar un proveedor": () => go("proveedores"),
      "Registrar una compra": () => go("proveedores"),
      "Compartir una factura": () => go("historial"),
      "Imprimir factura": () => go("config"),
      "Registrar credito": () => go("clientes"),
      "Cobrar una deuda": () => go("clientes"),
      "Configurar WhatsApp": () => go("config"),
      "Configurar impresion": () => go("config"),
    };
    $$(".hx-card").forEach((b) => (b.onclick = () => {
      const t = QUICK[+b.dataset.q][1], f = GUIA[t];
      if (f) f(); else toast("Esta guia llega pronto");
    }));

    /* buscador: filtra temas y preguntas */
    const sq = $("#sq");
    sq.oninput = () => {
      const q = window.PPVoice.norm(sq.value);
      let sede = 0;
      $$("#hxd .hx-acc").forEach((el) => {
        const hit = !q || window.PPVoice.norm(el.dataset.tema).includes(q);
        el.style.display = hit ? "" : "none";
        if (hit && q) { el.classList.add("open"); sede++; }
        if (!q) el.classList.remove("open");
      });
      $$("#hxf .hx-faq").forEach((el) => {
        const hit = !q || window.PPVoice.norm(el.dataset.tema).includes(q);
        el.style.display = hit ? "" : "none";
        if (hit && q) { el.classList.add("open"); sede++; }
        if (!q) el.classList.remove("open");
      });
      $$("#hxq .hx-card").forEach((el) => {
        const t = window.PPVoice.norm(el.querySelector("b").textContent + " " + el.querySelector("span:last-child").textContent);
        el.style.display = !q || t.includes(q) ? "" : "none";
      });
      let vacio = $("#hxnone");
      if (q && !sede) {
        if (!vacio) { vacio = document.createElement("div"); vacio.id = "hxnone"; vacio.className = "empty"; vacio.textContent = "No encontramos resultados. Escribenos por WhatsApp."; $("#hxd").after(vacio); }
      } else if (vacio) vacio.remove();
    };

    /* estado real del servicio */
    const on = window.PPSync.state.online;
    $("#svc").textContent = on ? "Servicio operativo" : "Sin conexion (modo local)";
    $("#svcdot").classList.toggle("off", !on);
  }

  /* ---------- Menu lateral ---------- */
  function openMenu() {
    /* Inventario va justo debajo de Pedidos */
    /* En tablet y movil vertical el Panel se abre desde el icono central de la barra
       inferior: aqui no se repite. En PC la barra lateral izquierda lo conserva. */
    const items = (esPC() ? [["panel", "Panel", "pos"]] : []).concat([
      ["clientes", "Clientes", "group"], ["proveedores", "Suplidores", "truck2"],
      ["historial", "Tickets", "ticket"], ["catalogo", "Ítems", "items"], ["analitica", "Analitica", "chart"],
      ["drive", "Drive", "drive"], ["soporte", "Soporte", "help"], ["config", "Ajustes", "gear"]]);
    const s = sheet(`<div class="sh-h mnu-head"><img class="mnu-logo" src="img/logo-96.png" alt="FácilPOS" width="34" height="34"><h2>FácilPOS</h2><button class="sh-x flecha-lado" id="x" aria-label="Cerrar menu">${I.chev}</button></div>
      <div class="mnu-lista">${items.map(([k, t, ic]) => `<button class="mnu" data-g="${k}"><span class="mi">${I[ic]}</span><span>${t}</span>${I.chev}</button>`).join("")}</div>
      <div class="mnu-pie">
        <button class="mnu-salir" id="mnuSalir"><span class="mi">${I.logout || I.chev}</span><span>Cerrar sesi\u00f3n</span></button>
        <small class="mnu-firma">FácilPOS &middot; ${esc((db().settings && db().settings.negocio) || "Tu negocio")}</small>
      </div>`, null, { lado: true });
    $("#x", s).onclick = () => closeSheet();
    $$("[data-g]", s).forEach((b) => (b.onclick = () => { closeSheet(true); go(b.dataset.g); }));
    const bs = $("#mnuSalir", s);
    if (bs) bs.onclick = () => cerrarSesion();
  }

  /* Cerrar sesion desde el menu: pide confirmacion y deja la caja lista para entrar. */
  function cerrarSesion() {
    confirmar({
      titulo: "Cerrar sesi\u00f3n", texto: "Se cierra la sesi\u00f3n en este dispositivo. Los ítems, clientes y pedidos guardados no se borran.",
      ok: "Cerrar sesi\u00f3n", cancelar: "Cancelar", peligro: true,
    }, () => {
      try {
        const d = db(); d.session = null; S.save();
        if (window.PPTenant && window.PPTenant.salir) { try { window.PPTenant.salir(); } catch (e) {} }
        if (window.PPIdentidad && window.PPIdentidad.salir) { try { window.PPIdentidad.salir(); } catch (e) {} }
      } catch (e) {}
      closeSheet(true);
      toast("Sesi\u00f3n cerrada");
      setTimeout(() => { try { render(); } catch (e) {} if (typeof loginScreen === "function") loginScreen(); }, 260);
    });
  }
  /* ---------- Pedidos: listado con filtros ---------- */
  let pedFiltro = 9999;   /* rango: 4, 8 o todos */
  let pedTipo = "";       /* "", "pagado" o "credito" */
  let pedQ = "";
  function renderHistorial() {
    const q = window.PPVoice.norm(pedQ);
    const conFiltro = !!pedTipo;
    const esCredito = (s) => s.metodo === "credito";
    let L = db().sales.slice().reverse().filter((s) => {
      if (pedTipo === "credito" && !esCredito(s)) return false;
      if (pedTipo === "pagado" && esCredito(s)) return false;
      if (!q) return true;
      const f = new Date(s.fecha);
      const mes = f.toLocaleDateString("es-DO", { month: "long" });
      const anio = String(f.getFullYear());
      const tipo = esCredito(s) ? "a credito credito fiado pendiente" : "pagado contado efectivo";
      return window.PPVoice.norm([s.cliente || "sin cliente", mes, anio, tipo].join(" ")).includes(q);
    });

    $("#view").innerHTML = `<div class="stickbar">
        <div class="searchrow">
          <div class="search">${I.search}<input id="pq2" placeholder="Buscar pedidos…" value="${esc(pedQ)}" autocomplete="off"></div>
          <button class="fbtn ${conFiltro ? "on" : ""}" id="pfil" aria-label="Filtrar pedidos">${I.filtro}</button>
        </div>
        <div class="filtro-pop" id="pfp" hidden>
          <button class="fopt ${pedTipo === "" ? "on" : ""}" data-t="">Todos los estados ${I.check}</button>
          <button class="fopt ${pedTipo === "pagado" ? "on" : ""}" data-t="pagado">Pagados ${I.check}</button>
          <button class="fopt ${pedTipo === "credito" ? "on" : ""}" data-t="credito">A crédito ${I.check}</button>
        </div>
      </div>` +
      '<div class="lista-scroll"><div class="ordlist">' + (L.length ? L.map((s) => {
        const est = esCredito(s) ? "A credito" : "Pagado";
        return `<button class="ord" data-v="${esc(s.vid)}">
          <div class="ord-t"><b>${esc(s.cliente || "Sin cliente")}</b><span class="badge ${esCredito(s) ? "cred" : ""}">${est}</span></div>
          <div class="ord-b"><span>${new Date(s.fecha).toLocaleString("es-DO", { day: "numeric", month: "long", hour: "numeric", minute: "2-digit" })}</span><b>${money(s.total)}</b></div>
        </button>`;
      }).join("") : '<div class="card"><div class="cnt">No hay pedidos que coincidan con esa busqueda.</div></div>') + '</div></div>';
    document.body.classList.add("barra-fija");

    const inp = $("#pq2");
    const inpP = $("#pq2");
    if (inpP) inpP.oninput = (e) => {
      pedQ = e.target.value;
      const pos = e.target.selectionStart;
      renderHistorial();
      const n2 = $("#pq2"); if (n2) { n2.focus(); n2.setSelectionRange(pos, pos); }
    };
    const ppP = $("#pfp"), btnP = $("#pfil");
    if (btnP && ppP) {
      btnP.onclick = () => alternarFiltro(btnP, ppP);
      $$("[data-t]", ppP).forEach((b) => (b.onclick = () => { pedTipo = b.dataset.t; renderHistorial(); }));
    }
    $$(".ord", $("#view")).forEach((b) => (b.onclick = () => openDetalle(db().sales.find((x) => x.vid === b.dataset.v))));
  }

  /* Hoja de filtros: tipo de venta y rango. */
  function abrirFiltroPedidos() {
    const s = sheet(`<div class="sh-h compacta"><h2>Filtrar pedidos</h2><button class="sh-x" id="x">${I.xDown}</button></div>
      <p class="lbl" style="margin:2px 2px 8px">TIPO DE VENTA</p>
      <div class="fopts">
        <button class="fopt ${pedTipo === "" ? "on" : ""}" data-t="">Todos ${I.check}</button>
        <button class="fopt ${pedTipo === "pagado" ? "on" : ""}" data-t="pagado">Pagados ${I.check}</button>
        <button class="fopt ${pedTipo === "credito" ? "on" : ""}" data-t="credito">A credito ${I.check}</button>
      </div>
      <p class="lbl" style="margin:14px 2px 8px">CANTIDAD</p>
      <div class="fopts">
        <button class="fopt ${pedFiltro === 4 ? "on" : ""}" data-r="4">Ultimos 4 ${I.check}</button>
        <button class="fopt ${pedFiltro === 8 ? "on" : ""}" data-r="8">Ultimos 8 ${I.check}</button>
        <button class="fopt ${pedFiltro >= 9000 ? "on" : ""}" data-r="9999">Todo el historial ${I.check}</button>
      </div>
      <button class="btn sec" id="plimpia" style="margin-top:14px">Quitar filtros</button>`);
    $("#x", s).onclick = closeSheet;
    $$("[data-t]", s).forEach((b) => (b.onclick = () => { pedTipo = b.dataset.t; closeSheet(true); renderHistorial(); }));
    $$("[data-r]", s).forEach((b) => (b.onclick = () => { pedFiltro = parseInt(b.dataset.r, 10); closeSheet(true); renderHistorial(); }));
    $("#plimpia", s).onclick = () => { pedTipo = ""; pedFiltro = 9999; closeSheet(true); renderHistorial(); };
  }

  /* ---------- Detalle del pedido ---------- */
  /* 5/11/2026 - 11:39 a. m. */
  function fechaCorta(f) {
    const d = new Date(f);
    if (isNaN(d)) return "";
    return d.toLocaleDateString("es-DO") + " - " + d.toLocaleTimeString("es-DO", { hour: "numeric", minute: "2-digit" });
  }

  /* Un solo camino para imprimir el ticket: si algo falla se ve el motivo. */
  let ventaTicket = null;
  function imprimirTicket() {
    const s = ventaTicket;
    if (!s) return toast("Abre un pedido para imprimir");
    try {
      const lineas = window.PPTicket.lineasVenta(s, db().settings.negocio || "Mi negocio", db().settings.direccion || "", db().settings.telefono || "");
      window.PPTicket.imprimirConVentana(lineas, "ticket");
    } catch (e) {
      toast("No se pudo abrir la impresion");
    }
  }
  window.PPImprimirTicket = imprimirTicket;

  function openDetalle(s) {
    if (!s) return;
    ventaTicket = s;              /* queda lista para el boton de imprimir */
    const st = db().settings;
    const lineas = lineasDe(s).map((l) => `<div class="dl"><div><b>${esc(l.nombre)}</b><span>${num(l.cant)} ${esc(l.unidad || "unid.")} &middot; ${money(l.precio)} c/u</span></div><b>${money(l.cant * l.precio)}</b></div>`).join("");
    const pagado = s.metodo !== "credito";
    const sh = sheet(`<div class="sh-h"><h2><span class="hi">${I.ticket}</span>Ticket del pedido</h2><button class="sh-x" id="x">${I.xDown}</button></div>
      <div class="tk-body">
      <div class="mch grande"><b>${esc(st.negocio || "Mi negocio")}</b><span>${esc(st.direccion || "Sin direccion registrada")}</span><span>${esc(st.telefono || "")}</span></div>
      <div class="strow"><span class="stt ${pagado ? "" : "cred"}">${pagado ? I.ok : I.card} ${pagado ? "PAGADO" : "A CREDITO"}</span><span class="cnt">${fechaCorta(s.fecha)}</span></div>
      <div class="dsum"><div class="r"><span>CLIENTE</span><span>${esc(s.cliente || "Sin cliente")}</span></div></div>
      <div class="dlh"><span>ÍTEM</span><span>TOTAL</span></div>
      <div class="dls">${lineas}</div>
      <div class="dsum">
        <div class="r"><span>Subtotal</span><span>${money2(s.subtotal)}</span></div>
        <div class="r it"><span>ITBIS (${Math.round((s.aplica_itbis ? rate() : 0) * 100)}%)</span><span>${money2(s.itbis)}</span></div>
        <div class="r tot"><span>TOTAL</span><span>${money2(s.total)}</span></div>
        ${s.fecha_pago ? `<div class="r"><span>Pago prometido</span><span>${new Date(s.fecha_pago + "T12:00:00").toLocaleDateString("es-DO", { day: "numeric", month: "long", year: "numeric" })}</span></div>` : ""}
        ${s.recibido ? `<div class="r"><span>Recibido</span><span>${money2(s.recibido)}</span></div><div class="r chg"><span>Cambio</span><span>${money2(s.cambio || 0)}</span></div>` : ""}
      </div>
      ${s.foto ? `<img class="comp" src="${s.foto}" alt="Comprobante">` : ""}
      </div>
      <div class="sh-f fijo"><button class="big slim miniwa" id="send">${I.wa} <span class="bl">Enviar Ticket</span></button>
        <button class="m negro ancho" id="prt" aria-label="Imprimir ticket">${I.print}<span class="bl">Imprimir</span></button>
        </div>`);
    $("#x", sh).onclick = closeSheet;
    $("#send", sh).onclick = () => enviarTicketWa(s, waDeVenta(s));
    const bImg = $("#img", sh);           /* puede no existir: nunca debe cortar lo de abajo */
    if (bImg) bImg.onclick = async () => {
      try {
        const c = window.PPTicket.lienzoVenta(s, { negocio: db().settings.negocio || "Mi negocio", direccion: db().settings.direccion || "", telefono: db().settings.telefono || "" });
        const r = await window.PPTicket.compartir(c, "ticket-" + (s.vid || "pedido") + ".png");
        if (r === "descargado") toast("Imagen guardada. Adjuntala en WhatsApp");
        else if (r === "compartido") toast("Ticket compartido");
      } catch (e) { toast("No se pudo generar la imagen"); }
    };
    const bPrt = $("#prt", sh);
    if (bPrt) bPrt.onclick = (ev) => { ev.preventDefault(); imprimirTicket(); };

  }
  /* ============================================================
     v2.7.0 · Configuracion en tarjetas con subpantallas
     Cada tarjeta abre su propio modulo. "Administracion" solo la ve
     el administrador (el respaldo usa el Drive del comerciante, por
     eso no puede vivir en admin.html, que es del operador DGTech).
     ============================================================ */
  let cfgSub = null;                                  /* null = menu de tarjetas */
  function esAdminSesion() {
    const s = db().session;
    return !!(s && String(s.rol || "").toLowerCase().indexOf("admin") === 0);
  }
  const CFG_ICONO = { drive: "globe", "@fiscal": "shield", "@cuenta": "account", negocio: "home", caja: "wallet", ia: "bolt", sync: "globe", admin: "shield", impresora: "print", nube: "globe", voz: "mic" };

  function cfgCabecera(titulo, sub) {
    return `<div class="subv-h cfg-top">
      <button class="subv-back" id="cfgBack" aria-label="Volver a ajustes">${I.back}</button>
      <div class="subv-tt"><b>${esc(titulo)}</b>${sub ? `<span>${esc(sub)}</span>` : ""}</div>
    </div>`;
  }
  function cfgPie() {
    return `<div class="cfg-foot">FácilPOS · ${esc("2.7.0")}</div>`;
  }

  /* Drive: las facturas electronicas del negocio se consultan dentro de FácilPOS,
     sin abrir Google Drive. Tambien sirve para restaurar en un equipo nuevo. */
  const ICO_DRIVE = '<svg viewBox="0 0 87.3 78" width="26" height="26" aria-hidden="true"><path d="m6.6 66.85 3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8H0c0 1.55.4 3.1 1.2 4.5z" fill="#0066da"/><path d="m43.65 25-13.75-23.8c-1.35.8-2.5 1.9-3.3 3.3l-25.4 44a9.06 9.06 0 0 0-1.2 4.5h27.5z" fill="#00ac47"/><path d="m73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75L86.1 57.5c.8-1.4 1.2-2.95 1.2-4.5H59.798l5.852 11.5z" fill="#ea4335"/><path d="m43.65 25 13.75-23.8c-1.35-.8-2.9-1.2-4.5-1.2H34.4c-1.6 0-3.15.45-4.5 1.2z" fill="#00832d"/><path d="m59.8 53H27.5L13.75 76.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2z" fill="#2684fc"/><path d="m73.4 26.5-12.7-22c-.8-1.4-1.95-2.5-3.3-3.3L43.65 25 59.8 53h27.45c0-1.55-.4-3.1-1.2-4.5z" fill="#ffba00"/></svg>';
  I.drive = ICO_DRIVE;
  function renderDrive() {
    document.body.classList.remove("config-view", "config-sub");
    const v = $("#view");
    const R = window.PPRespaldo;
    const e = R && R.estado ? R.estado() : null;
    const on = !!(e && e.conectado);
    v.innerHTML = `<div class="cfg-panel">
      <div class="card dr-card">
        <div class="dr-top">${ICO_DRIVE}<div class="dr-id"><b>Google Drive</b><span class="cnt">${on ? esc(e.email || "Conectado") : "Sin conectar"}</span></div></div>
        <p class="cnt">${on ? "Tus facturas electronicas viven en tu Drive. Aqui las consultas y respaldas sin salir de FácilPOS." : "Conecta tu cuenta de Google para guardar y consultar tus facturas electronicas desde FácilPOS."}</p>
        <div class="em-nums">
          <div><small>Respaldadas</small><b>${e ? e.respaldados : 0}</b></div>
          <div><small>Pendientes</small><b class="${e && e.pendientes ? "mal" : ""}">${e ? e.pendientes : 0}</b></div>
          <div><small>Total</small><b>${e ? e.total : 0}</b></div>
        </div>
        <div class="em-acc">
          <button class="btn" id="drvGo">${on ? "Respaldar ahora" : "Conectar Drive"}</button>
          ${on ? '<button class="btn ghost" id="drvRes">Restaurar en este equipo</button>' : ""}
        </div>
        ${e && e.ultimo ? '<p class="em-pie">Ultimo respaldo: ' + esc(String(e.ultimo).slice(0, 10)) + "</p>" : ""}
      </div>
    </div>`;
    const b = $("#drvGo");
    if (b) b.onclick = () => {
      if (!R) return;
      if (!on) { b.textContent = "Conectando..."; R.conectar().then(() => renderDrive()); return; }
      b.textContent = "Respaldando...";
      R.respaldarAhora(false).then((r) => { toast(r && r.ok ? "Facturas respaldadas" : "No se pudo respaldar"); renderDrive(); });
    };
    const r = $("#drvRes");
    if (r) r.onclick = () => { r.textContent = "Restaurando..."; R.restaurar().then(() => { toast("Restaurado"); renderDrive(); }).catch(() => { r.textContent = "Restaurar en este equipo"; }); };
  }

  let origenAjustes = false;
  function renderConfig() {
    document.body.classList.add("config-view");
    document.body.classList.toggle("config-sub", !!cfgSub);
    if (cfgSub) return pintarCfgSub(cfgSub);
    const st = db().settings, ses = db().session;
    const online = !!(window.PPSync && window.PPSync.state && window.PPSync.state.online);
    const tarjetas = [
      ["negocio", "Mi negocio", st.negocio || "Sin nombre", "Nombre, direccion, ITBIS y ubicacion"],
      ["caja", "Caja y acceso", ses ? (ses.nombre + " · " + ses.rol) : "Sin sesion iniciada", "PIN, avisos, impresora y sesion"],
      ["impresora", "Ajustes de impresora", "Tickets y stickers termicos", "Texto, papel y ticket de prueba"],
      ["voz", "Voz", (window.PPVoice && window.PPVoice.modoEscucha ? ({ navegador: "Dictado del navegador", puter: "Whisper mediante Puter" }[window.PPVoice.modoEscucha()] || "Dictado del navegador") : "En la nube"), "Como entiende FácilPOS lo que dictas"],
      ["@fiscal", "Fiscal", "Facturacion electronica e-CF", "Comprobantes, certificado y DGII"]
    ];
    const _rp = (window.PPRespaldo && window.PPRespaldo.estado) ? window.PPRespaldo.estado() : null;
    tarjetas.splice(6, 0, ["drive", "Google Drive",
      _rp ? (_rp.conectado ? ("Conectado" + (_rp.email ? ": " + _rp.email : "")) : "Sin conectar") : "Respaldo de facturas",
      "Tus facturas en el Drive del negocio"]);
    if (esAdminSesion()) tarjetas.push(["admin", "Administracion", "Solo administrador", "Respaldo en Drive y comercios"]);
    /* Ajustes agrupado por temas: se entiende de un vistazo donde esta cada cosa. */
    const GRUPOS = [
      ["Mi negocio", ["negocio", "caja", "impresora"]],
      ["Voz y dictado", ["voz"]],
      ["Facturacion electronica", ["@fiscal", "drive"]],
    ];
    const porClave = {};
    tarjetas.forEach((t) => { porClave[t[0]] = t; });
    const vistos = {};
    let html = ``;
    GRUPOS.forEach(([titulo, claves]) => {
      const items = claves.map((k) => porClave[k]).filter(Boolean);
      if (!items.length) return;
      items.forEach((t) => { vistos[t[0]] = true; });
      html += `<div class="cfg-sec"><h2>${esc(titulo)}</h2>` + items.map((t) => `<button class="cfg-card" data-s="${t[0]}">
        <span class="cfg-ic">${I[CFG_ICONO[t[0]]] || I.gear}</span>
        <span class="cfg-tt"><b>${esc(t[1])}</b><span>${esc(t[2])}</span></span>
        <span class="cfg-go">${I.chev}</span>
      </button>`).join("") + `</div>`;
    });
    const sueltas = tarjetas.filter((t) => !vistos[t[0]]);
    if (sueltas.length) html += `<div class="cfg-sec"><h2>Mas opciones</h2>` + sueltas.map((t) => `<button class="cfg-card" data-s="${t[0]}">
        <span class="cfg-ic">${I[CFG_ICONO[t[0]]] || I.gear}</span>
        <span class="cfg-tt"><b>${esc(t[1])}</b><span>${esc(t[2])}</span></span>
        <span class="cfg-go">${I.chev}</span>
      </button>`).join("") + `</div>`;
    $("#view").innerHTML = `<div class="cfg-hub">${html}</div>${cfgPie()}`;
    $$(".cfg-card").forEach((b) => (b.onclick = () => {
      const d = b.dataset.s;
      /* Fiscal y Cuenta viven aqui como accesos directos a sus pantallas completas */
      if (d && d.charAt(0) === "@") { origenAjustes = true; go(d.slice(1)); return; }
      cfgSub = d; renderConfig();
    }));
  }

  function pintarCfgSub(tipo) {
    const st = db().settings;
    const geo = (window.PPOnboarding && window.PPOnboarding.geo) || { PROVINCIAS: [], MUNIS: {}, TIPOS: [], TAMANOS: [] };
    const munisDe = (prov) => (geo.MUNIS || {})[prov] || [];
    const volver = () => { cfgSub = null; renderConfig(); };

    if (tipo === "voz") {
      const V = window.PPVoice || {};
      const modo = (V.modoEscucha && V.modoEscucha()) || "navegador";
      const hayNav = !!(V.supportsDictation && V.supportsDictation());
      const estado = (V.estadoMotor && V.estadoMotor()) || "sin";
      const yaInstalado = !!(V.motorInstalado && V.motorInstalado());
      const etiqueta = estado === "listo" ? "Descargado"
        : estado === "descargando" ? "Descargando"
        : estado === "error" ? "No se pudo"
        : yaInstalado ? "Instalado · listo para usar"
        : "Sin descargar";
      $("#view").innerHTML = `<div class="cfg-panel">
        ${cfgCabecera("Voz", "Como escucha FácilPOS lo que dictas")}
        <div class="card">
          <p class="cnt">Elige como escucha FácilPOS tus ventas. Puedes cambiarlo cuando quieras. Si una opcion falla, la app prueba otra para que no te quedes sin voz.</p>
          <button class="voz-opt ${modo === "navegador" ? "on" : ""}" id="vNav" ${hayNav ? "" : "disabled"}>
            <span class="voz-ic">${I.mic}</span>
            <span class="voz-tt"><b>Dictado del navegador</b><span>${hayNav ? "El mas rapido. Usa el reconocimiento de tu navegador y aprende los nombres de tus ítems. Necesita internet." : "Este navegador no tiene dictado. Usa una de las otras dos."}</span></span>
            <span class="voz-st">${modo === "navegador" ? "En uso" : ""}</span>
          </button>
          <button class="voz-opt ${modo === "puter" ? "on" : ""}" id="vPuter">
            <span class="voz-ic">${I.mic}</span>
            <span class="voz-tt"><b>Whisper mediante Puter</b><span>Reconocimiento de voz en la nube con Whisper. Necesita internet. El audio se env\u00EDa a Puter y el consumo va a tu cuenta de Puter.</span>
              <span class="voz-red" id="vPuterRed" hidden>Sin conexi\u00F3n a internet: Whisper no est\u00E1 disponible ahora</span></span>
            <span class="voz-st" id="vPuterSt">${modo === "puter" ? "En uso" : ""}</span>
          </button>
          <button class="voz-opt" id="vMem">
            <span class="voz-ic">${I.book}</span>
            <span class="voz-tt"><b>Lo que ya aprend\u00ED</b><span id="vMemT">Palabras de tu negocio</span></span>
            <span class="voz-st">Ver</span>
          </button>
          <p class="cnt" id="vMotor" style="margin-top:8px"></p>
          <div class="voz-prog" id="vProg" hidden><div class="voz-bar"><i id="vBarra"></i></div><p class="cnt" id="vTxt">Preparando…</p></div>
        </div>
        ${cfgPie()}
      </div>`;
      const repintar = () => { cfgSub = "voz"; renderConfig(); };
      {
        const el = $("#vMotor");
        const m = (V.motorActivo && V.motorActivo()) || "";
        if (el && modo === "puter") el.textContent = "Motor de voz: Whisper mediante Puter (en la nube)";
        else if (el) el.textContent = m
          ? "Motor de voz: " + (/cactus|whistle/i.test(m) ? "Cactus Whistle (en el telefono)" : "respaldo local (Whisper)")
          : "Motor de voz: el dictado del navegador";
      }
      const bVolver = $("#cfgBack"); if (bVolver) bVolver.onclick = volver;
      const bNav = $("#vNav");
      if (bNav && hayNav) bNav.onclick = () => { if (V.elegirEscucha) V.elegirEscucha("navegador"); repintar(); };
      /* Whisper mediante Puter: solo cambia el modo de escucha; no toca la configuracion de los otros motores. */
      const bPuter = $("#vPuter");
      if (bPuter) {
        const pintaRed = () => {
          const sin = !(V.hayRed ? V.hayRed() : navigator.onLine !== false);
          const av = $("#vPuterRed"); if (av) av.hidden = !sin;
          bPuter.classList.toggle("sin-red", sin);
        };
        pintaRed();
        const alRed = () => { if (document.body.contains(bPuter)) pintaRed(); };
        window.addEventListener("online", alRed); window.addEventListener("offline", alRed);
        bPuter.onclick = () => {
          const sin = !(V.hayRed ? V.hayRed() : navigator.onLine !== false);
          if (sin) { toast("Sin conexi\u00F3n a internet: Whisper mediante Puter necesita internet"); pintaRed(); return; }
          if (V.elegirEscucha) V.elegirEscucha("puter");
          tap(); toast("Whisper mediante Puter activado"); repintar();
        };
      }
      const bMem = $("#vMem");
      if (bMem) bMem.onclick = () => { tap(); memoriaDelNegocio(); };
      if (window.PPMemoria) window.PPMemoria.contar().then((n) => {
        const el = $("#vMemT");
        if (el) el.textContent = n ? n + (n === 1 ? " palabra de tu negocio" : " palabras de tu negocio") : "Todav\u00EDa no le has ense\u00F1ado ninguna";
      });
      const bLocal = $("#vLocal");
      if (bLocal) bLocal.onclick = () => {
        if (!V.cargarMotorLocal) { toast("La voz en el telefono no esta disponible en este equipo"); return; }
        if (V.elegirEscucha) V.elegirEscucha("local");
        const prog = $("#vProg"), barra = $("#vBarra"), txt = $("#vTxt");
        if (prog) prog.hidden = false;
        if (txt) txt.textContent = "Preparando la voz en tu telefono…";
        V.cargarMotorLocal((pc) => {
          const n = Math.max(0, Math.min(100, Math.round(pc || 0)));
          if (barra) barra.style.width = Math.max(2, n) + "%";
          if (txt) txt.textContent = n >= 100 ? "Listo. Ya puedes dictar sin internet." : "Descargando " + n + "%";
        }).then(() => {
          if (txt) txt.textContent = "Listo. Ya puedes dictar sin internet.";
          setTimeout(repintar, 900);
        }).catch(() => {
          if (txt) txt.textContent = "No se pudo descargar. Seguimos con el dictado del navegador.";
          if (V.elegirEscucha) V.elegirEscucha("navegador");
          setTimeout(repintar, 1500);
        });
      };
      return;
    }


    if (tipo === "negocio") {
      $("#view").innerHTML = `<div class="cfg-panel">
        ${cfgCabecera("Mi negocio", "Datos del comercio")}
        <div class="card"><label class="field"><span>Nombre del negocio</span><input id="cn" value="${esc(st.negocio)}"></label>
          <label class="field"><span>Direccion del negocio</span><input id="cd" value="${esc(st.direccion || "")}" placeholder="Calle, numero, sector"></label>
          <label class="field"><span>Telefono del negocio</span><input id="ct2" value="${esc(st.telefono || "")}" placeholder="8090000000"></label>
          <label class="field"><span>ITBIS (%)</span><input id="ci" inputmode="decimal" value="${Math.round(st.itbisRate * 100)}"></label>
          <label class="field"><span>Tipo de negocio</span><select id="cTipo">${(geo.TIPOS || []).map((t) => `<option ${st.tipo_negocio === t ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label>
          <div class="field vende-box"><span>Qué vendes</span>
            <div class="tipo-item" id="cVende" role="group" aria-label="Qué vendes">
              ${[["productos", "Productos"], ["servicios", "Servicios"], ["ambos", "Ambos"]].map(([k, t]) => `<button type="button" class="ti-b${(window.PPNegocio ? window.PPNegocio.vende() : "productos") === k ? " on" : ""}" data-v="${k}">${t}</button>`).join("")}
            </div>
            <small class="cnt" id="cVendeHint">Se adapta solo al elegir el tipo de negocio. Puedes cambiarlo cuando quieras.</small>
          </div>
          <div class="field"><span>Categorías de tu negocio</span>
            <div class="chips-cat" id="cCats"></div>
            <div class="add-cat"><input id="cCatNueva" placeholder="Nueva categoría" autocomplete="off"><button type="button" class="btn gris" id="cCatAdd">Agregar</button></div>
          </div>
          <label class="field"><span>Tamaño del negocio</span><select id="cTam">${(geo.TAMANOS || []).map((t) => `<option ${st.tamano_negocio === t ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label>
          <label class="field"><span>Ciudad / Provincia</span><select id="cProv"><option value="">Seleccionar provincia...</option>${(geo.PROVINCIAS || []).map((t) => `<option ${st.provincia === t ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label>
          <label class="field"><span>Municipio</span><select id="cMuni"><option value="">Seleccionar municipio...</option>${munisDe(st.provincia).map((t) => `<option ${st.municipio === t ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label>
          <button class="btn" id="cs">Guardar</button>
          <button class="btn sec" id="cob" style="margin-top:8px">Volver a configurar mi negocio</button></div>
        ${cfgPie()}</div>`;
      /* que vende: se adapta al tipo, pero el dueño manda */
      const pintarCats = () => {
        const N = window.PPNegocio; const box = $("#cCats"); if (!box || !N) return;
        const usadas = [...new Set((db().products || []).filter((p) => p.activo !== false && p.categoria).map((p) => p.categoria))];
        const sug = N.categoriasSugeridas();
        box.innerHTML = usadas.map((x) => `<span class="chip-c on">${esc(x)}</span>`).join("") +
          sug.map((x) => `<button type="button" class="chip-c" data-add="${esc(x)}">+ ${esc(x)}</button>`).join("");
        $$("[data-add]", box).forEach((b) => (b.onclick = () => { N.agregarCategoria(b.dataset.add); toast("Categoría agregada: " + b.dataset.add); pintarCats(); }));
      };
      $$("#cVende .ti-b").forEach((b) => (b.onclick = () => {
        if (!window.PPNegocio) return;
        window.PPNegocio.setVende(b.dataset.v); st.vendeFijo = true; S.save();
        $$("#cVende .ti-b").forEach((x) => x.classList.toggle("on", x === b));
        toast(b.dataset.v === "ambos" ? "Productos y servicios" : (b.dataset.v === "servicios" ? "Solo servicios" : "Solo productos"));
      }));
      const cTipo = $("#cTipo");
      if (cTipo) cTipo.addEventListener("change", () => {
        if (!window.PPNegocio) return;
        window.PPNegocio.setTipo(cTipo.value);
        if (!st.vendeFijo) {
          const v = window.PPNegocio.vende();
          $$("#cVende .ti-b").forEach((x) => x.classList.toggle("on", x.dataset.v === v));
        }
        pintarCats();
      });
      const add = $("#cCatAdd"), nuevaCat = $("#cCatNueva");
      if (add && nuevaCat) add.onclick = () => {
        const v = nuevaCat.value.trim(); if (!v) return;
        if (window.PPNegocio) window.PPNegocio.agregarCategoria(v);
        nuevaCat.value = ""; toast("Categoría agregada"); pintarCats();
      };
      pintarCats();
      const prov2 = $("#cProv"), muni2 = $("#cMuni");
      if (prov2 && muni2) prov2.onchange = () => {
        const lista = (geo.MUNIS || {})[prov2.value] || [];
        muni2.innerHTML = '<option value="">Seleccionar municipio...</option>' + lista.map((t) => `<option>${esc(t)}</option>`).join("");
      };
      $("#cfgBack").onclick = volver;
      const cob = $("#cob"); if (cob) cob.onclick = () => { if (window.PPOnboarding) window.PPOnboarding.abrir(true); };
      $("#cs").onclick = () => {
        st.negocio = $("#cn").value.trim() || "Mi negocio";
        st.direccion = ($("#cd") ? $("#cd").value.trim() : "");
        st.telefono = ($("#ct2") ? $("#ct2").value.trim() : "");
        st.tipo_negocio = $("#cTipo") ? $("#cTipo").value : st.tipo_negocio;
        st.tamano_negocio = $("#cTam") ? $("#cTam").value : st.tamano_negocio;
        st.provincia = prov2 ? prov2.value : st.provincia;
        st.municipio = muni2 ? muni2.value : st.municipio;
        const r = parseFloat($("#ci").value); if (r >= 0 && r <= 100) st.itbisRate = r / 100;
        S.save(); toast("Guardado");
      };
      return;
    }

    if (tipo === "caja") {
      $("#view").innerHTML = `<div class="cfg-panel">
        ${cfgCabecera("Caja y acceso", "Sesion, PIN y equipos")}
        <div class="card"><h3>Caja y acceso</h3>
          <div class="line" style="font-size:13px"><span>Sesion</span><b>${db().session ? esc(db().session.nombre + " · " + db().session.rol) : "sin iniciar"}</b></div>
          <label class="field" style="margin-top:8px"><span>Pedir PIN al abrir</span><select id="cr"><option value="0" ${st.pinReq ? "" : "selected"}>No</option><option value="1" ${st.pinReq ? "selected" : ""}>Si</option></select></label>
          <button class="btn sec" id="cses">${db().session ? "Cerrar sesion" : "Iniciar sesion"}</button>
          <button class="btn sec" id="cCom" style="margin-top:8px">Comercios de este equipo</button>
          <div class="line" style="font-size:13px;margin-top:10px"><span>Avisos del telefono</span><b>${window.PPAvisos ? (window.PPAvisos.permiso() === "granted" ? "activados" : "apagados") : "no disponible"}</b></div>
          <button class="btn sec" id="cavisos" style="margin-top:8px">${window.PPAvisos && window.PPAvisos.permiso() === "granted" ? "Probar un aviso" : "Activar avisos"}</button>
          <button class="btn sec" id="cbm" style="margin-top:8px">Emparejar impresora Bluetooth</button>
          <div class="cnt" style="font-size:11.5px;margin-top:6px" id="bti">${localStorage.getItem("pedipos.printer") ? "Impresora: " + esc(localStorage.getItem("pedipos.printer")) : "Sin impresora emparejada"}</div>
        </div>${cfgPie()}</div>`;
      $("#cfgBack").onclick = volver;
      $("#cr").onchange = (e) => { st.pinReq = e.target.value === "1"; S.save(); toast(st.pinReq ? "Se pedira PIN al abrir" : "Sin PIN al abrir"); };
      const cav = $("#cavisos");
      if (cav) cav.onclick = async () => {
        if (!window.PPAvisos) return toast("Avisos no disponibles en este navegador");
        const p = await window.PPAvisos.pedirPermiso();
        if (p !== "granted") return toast("El telefono no autorizo los avisos");
        toast("Avisos activados"); window.PPAvisos.revisar(); renderConfig();
      };
      $("#cCom").onclick = () => hojaComercios();
      $("#cses").onclick = () => { if (db().session) { db().session = null; S.save(); toast("Sesion cerrada"); render(); } else loginScreen(); };
      $("#cbm").onclick = async () => {
        try { const n = await window.PPExtra.btConectar(); toast("Impresora: " + n); renderConfig(); }
        catch (e) { toast(String(e.message || e)); }
      };
      return;
    }


    if (tipo === "drive") {
      $("#view").innerHTML = `<div class="cfg-panel">
        ${cfgCabecera("Google Drive", "Respaldo de tus facturas")}
        <div class="card"><p class="cnt" style="font-size:12.5px;margin:0 0 8px">Cada factura aceptada se guarda en una carpeta FácilPOS dentro del Drive de este negocio. El servidor de la app nunca toca esos archivos.</p>
        <p class="cnt" style="font-size:12px;margin:0">Solo hay que autorizar la cuenta de Google del comercio. El ID de cliente ya viene configurado.</p></div>
        <div id="cfgRespaldo"></div>${cfgPie()}</div>`;
      $("#cfgBack").onclick = volver;
      if (window.PPEmisores && window.PPEmisores.pintarRespaldo) window.PPEmisores.pintarRespaldo($("#cfgRespaldo"));
      return;
    }
    if (tipo === "admin") {
      if (!esAdminSesion()) { cfgSub = null; return renderConfig(); }
      $("#view").innerHTML = `<div class="cfg-panel">
        ${cfgCabecera("Administracion", "Solo administrador")}
        <div id="cfgRespaldo"></div>
        <div class="card"><h3>Comercios</h3>
          <p class="cnt" style="font-size:12.5px">Panel del operador DGTech para revisar los comercios registrados.</p>
          <a class="btn sec" id="cadm" href="admin.html" target="_blank" rel="noopener" style="display:block;text-align:center;margin-top:8px;text-decoration:none">Abrir administracion de comercios</a>
        </div>${cfgPie()}</div>`;
      $("#cfgBack").onclick = volver;
      if (window.PPEmisores && window.PPEmisores.pintarRespaldo) window.PPEmisores.pintarRespaldo($("#cfgRespaldo"));
      return;
    }

    if (tipo === "impresora") { pintarImpresora(); return; }

    cfgSub = null; renderConfig();
  }

  /* ---------- Uso de IA: consumo real desde la cuenta Puter ---------- */
  const MC_A_USD = 1e8;                       /* 1,000,000 microcentavos = 0.01 USD */
  const usd = (mc) => "$" + (Number(mc || 0) / MC_A_USD).toFixed(2);
  /* ---------- Comercios: cada uno con su propio espacio ---------- */
  function hojaComercios() {
    const T = window.PPTenant;
    if (!T) return toast("Comercios no disponible");
    const lista = T.todos();
    const s = sheet(`<div class="sh-h"><h2>Comercios</h2><button class="sh-x" data-x aria-label="Cerrar">${I.xDown || I.x}</button></div>
      <div class="cmp-list">${lista.length ? lista.map((c) => `<button class="cmp-i ${c.id === T.actual() ? "on" : ""}" data-c="${c.id}">
        <b>${esc(c.nombre)}</b><small>${c.id === T.actual() ? "En uso en este equipo" : "Toca para entrar con tu PIN"}</small></button>`).join("")
        : '<p class="cnt">Aun no hay comercios. Crea el primero abajo.</p>'}</div>
      <div class="cmp-nuevo"><input id="cmpN" placeholder="Nombre del comercio" autocomplete="off">
        <input id="cmpP" placeholder="PIN de 4 numeros" inputmode="numeric" autocomplete="off">
        <button class="btn" id="cmpA">Crear comercio</button></div>`);
    $$("[data-x]", s).forEach((b) => (b.onclick = () => closeSheet()));
    $$(".cmp-i", s).forEach((b) => (b.onclick = () => {
      const id = b.dataset.c;
      if (id === T.actual()) return closeSheet();
      const pin = prompt("PIN del comercio " + (T.todos().filter((x) => x.id === id)[0] || {}).nombre);
      if (!pin) return;
      try { T.entrar(id, pin); toast("Entrando a " + T.comercioActual().nombre); setTimeout(() => location.reload(), 500); }
      catch (e) { toast(e.message); }
    }));
    $("#cmpA", s).onclick = () => {
      try {
        T.registrar({ nombre: $("#cmpN", s).value, pin: $("#cmpP", s).value });
        toast("Comercio creado");
        setTimeout(() => location.reload(), 500);
      } catch (e) { toast(e.message); }
    };
  }

  function pintarImpresora() {
    const st = db().settings;
    st.printer = Object.assign({ fuente: "normal", negrita: true, papel: "58", alineacion: "centro", cabecera: "", pie: "Gracias por su compra" }, st.printer || {});
    const pr = st.printer;
    const opt = (v, t, sel) => `<option value="${v}"${sel === v ? " selected" : ""}>${t}</option>`;
    $("#view").innerHTML = `<div class="cfg-panel">
      ${cfgCabecera("Ajustes de impresora", "Tickets y stickers termicos")}
      <div class="imp-grid">
        <div class="card"><h3>Texto</h3>
          <label class="field"><span>Tamano</span><select id="ipF">${opt("pequena", "Pequena", pr.fuente)}${opt("normal", "Normal", pr.fuente)}${opt("grande", "Grande", pr.fuente)}</select></label>
          <label class="field"><span>Ubicacion</span><select id="ipA">${opt("izquierda", "Izquierda", pr.alineacion)}${opt("centro", "Centro", pr.alineacion)}</select></label>
          <label class="field"><span>Negrita</span><select id="ipN">${opt("1", "Si", pr.negrita ? "1" : "0")}${opt("0", "No", pr.negrita ? "1" : "0")}</select></label>
        </div>
        <div class="card"><h3>Papel y contenido</h3>
          <label class="field"><span>Ancho del papel</span><select id="ipP">${opt("58", "58 mm", pr.papel)}${opt("80", "80 mm", pr.papel)}</select></label>
          <label class="field"><span>Cabecera</span><input id="ipC" value="${esc(pr.cabecera || "")}" placeholder="Nombre del negocio"></label>
          <label class="field"><span>Pie</span><input id="ipE" value="${esc(pr.pie || "")}" placeholder="Gracias por su compra"></label>
        </div>
      </div>
      <div class="card"><h3>Vista previa</h3><div id="ipPrev" class="imp-prev"></div>
        <button class="btn sec" id="ipTest" style="margin-top:10px">Imprimir ticket de prueba</button>
      </div>
      ${cfgPie()}</div>`;
    $("#cfgBack").onclick = () => { cfgSub = null; renderConfig(); };
    const leer = () => ({ fuente: $("#ipF").value, alineacion: $("#ipA").value, negrita: $("#ipN").value === "1", papel: $("#ipP").value, cabecera: $("#ipC").value, pie: $("#ipE").value });
    const pintar = () => { const v = leer(); st.printer = v; S.save(); $("#ipPrev").innerHTML = ticketPruebaHTML(v); };
    ["#ipF", "#ipA", "#ipN", "#ipP", "#ipC", "#ipE"].forEach((k) => { $(k).onchange = pintar; $(k).oninput = pintar; });
    pintar();
    $("#ipTest").onclick = () => imprimirPrueba(leer());
  }

  function ticketPruebaHTML(v) {
    const mm = v.papel === "80" ? 302 : 219;
    const fs = v.fuente === "grande" ? 13 : v.fuente === "pequena" ? 9.5 : 11.5;
    const al = v.alineacion === "centro" ? "center" : "left";
    const fw = v.negrita ? 700 : 400;
    return `<div class="imp-tk" style="width:${mm}px;font-size:${fs}px;font-weight:${fw};text-align:${al}">
      <div class="imp-neg">${esc(v.cabecera || "MI NEGOCIO")}</div>
      <div>TICKET DE PRUEBA</div><div>${new Date().toLocaleString("es-DO")}</div>
      <div class="imp-ln"></div>
      <div>Ítem de ejemplo ......... RD$ 100.00</div>
      <div>Otro ítem ............... RD$ 250.00</div>
      <div class="imp-ln"></div>
      <div class="imp-neg">TOTAL ................. RD$ 350.00</div>
      <div class="imp-ln"></div>
      <div>${esc(v.pie || "")}</div></div>`;
  }

  function imprimirPrueba(v) {
    const w = v.papel === "80" ? 80 : 58;
    const html = `<html><head><meta charset="utf-8"><style>
      @page{size:${w}mm auto;margin:0}
      body{margin:0;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}
      .imp-tk{width:100%!important;padding:4mm 3mm}
    </style></head><body>${ticketPruebaHTML(v)}</body></html>`;
    const f = document.createElement("iframe");
    f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
    document.body.appendChild(f);
    f.contentDocument.open(); f.contentDocument.write(html); f.contentDocument.close();
    setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { toast("No se pudo abrir la impresion"); } setTimeout(() => f.remove(), 1500); }, 250);
  }



  /* Arranque estable: durante el primer segundo y medio se descartan los redibujos
     repetidos con el mismo estado, que eran los que hacian "pestanear" la pantalla. */
  /* Arranque estable: descarta redibujos repetidos del mismo estado durante
     el primer segundo y medio. Nunca deja la pantalla vacia: si la vista no
     tiene contenido, siempre dibuja. */
  var _arranque = 0, _arranqueClave = "";
  function render() {
    try { if (window.PPAplicarPerfil) window.PPAplicarPerfil(); } catch (_) {}
    var ahora = Date.now();
    if (!_arranque) _arranque = ahora;
    var vv = document.getElementById("view");
    if (ahora - _arranque < 1500 && vv && vv.children.length) {
      var kk = tab + "|" + String((window.PPUI && window.PPUI.subId) || "") + "|" + JSON.stringify(db()).length;
      if (kk === _arranqueClave) return;
      _arranqueClave = kk;
    }
    clearFab();
    /* la lista flotante de sugerencias solo vive mientras se escribe a mano */
    const sugFlotante = document.getElementById("msug");
    if (sugFlotante) { sugFlotante.hidden = true; sugFlotante.innerHTML = ""; }
    /* el alto del encabezado se mide primero: el talonario arranca justo debajo */
    const tp0 = document.getElementById("top");
    if (tp0) document.documentElement.style.setProperty("--pp-top", Math.max(0, Math.round(tp0.getBoundingClientRect().height) + Math.min(0, Math.round(tp0.getBoundingClientRect().top)) ) + "px");
    if (tab === "panel") renderPanel();
    else if (tab === "catalogo") renderCatalogo();
    else if (tab === "soporte") renderSoporte();
    /* al salir de Soporte la guia vuelve a su lista de temas */
    if (tab !== "soporte" && window.PPGuia && window.PPGuia.activa()) window.PPGuia.cerrar();
    else if (tab === "analitica") renderAnalitica();
    else if (tab === "clientes") renderClientes();
    else if (tab === "proveedores") renderProveedores();
    else if (tab === "historial") renderHistorial();
    else if (tab === "drive") renderDrive();
    else if (tab === "config") renderConfig();
    else if (tab === "avisos") renderAvisos();
    else if (tab === "fiscal") { if (window.PPFiscal) window.PPFiscal.render($("#view")); }
    else if (tab === "rechazos") { if (window.PPRechazos) window.PPRechazos.render($("#view")); }
    else if (tab === "certificacion") { if (window.PPCertificacion) window.PPCertificacion.render($("#view")); }
    else if (tab === "cuenta") { if (window.PPIdentidad) window.PPIdentidad.render($("#view")); }
    if (tab !== "panel") ocultarCatalogo();
    drawDock();   /* la navegacion se rehace en cada pantalla y al cambiar de tamano */
    /* volver a Ajustes: solo cuando la pantalla se abrio desde una tarjeta de Ajustes */
    if (origenAjustes && (tab === "fiscal" || tab === "cuenta")) {
      origenAjustes = false;
      const vv = $("#view");
      if (vv && !vv.querySelector(".cfg-volver")) {
        const bVol = document.createElement("button");
        bVol.className = "cfg-volver";
        bVol.type = "button";
        bVol.innerHTML = (I.back || "") + "<span>Ajustes</span>";
        bVol.onclick = () => go("config");
        vv.insertBefore(bVol, vv.firstChild);
      }
    }
    const h1t = document.getElementById("title");
    if (h1t && esPC()) h1t.textContent = TITULOS[tab] || "FácilPOS";
    /* alto real del encabezado: el talonario arranca justo debajo, sin taparlo */
    const tp = document.getElementById("top");
    if (tp) document.documentElement.style.setProperty("--pp-top", Math.max(0, Math.round(tp.getBoundingClientRect().height) + Math.min(0, Math.round(tp.getBoundingClientRect().top)) ) + "px");
  }

  /* ---------- Acceso con PIN ---------- */
  function loginScreen() {
    const users = db().users || [];
    const s = sheet(`<div class="sh-h"><h2>Entrar a la caja</h2></div>
      <p class="cnt" style="margin:0 0 10px">Elige tu usuario y escribe el PIN.</p>
      <label class="field"><span>Usuario</span><select id="lu">${users.map((u) => `<option value="${esc(u.uid)}">${esc(u.nombre)} · ${esc(u.rol)}</option>`).join("")}</select></label>
      <label class="field"><span>PIN</span><input id="lp" inputmode="numeric" type="password" maxlength="6" placeholder="••••"></label>
      <button class="btn" id="lin">Entrar</button>
      <p class="cnt" style="margin-top:10px;font-size:11.5px">PIN inicial: 1234 (administrador) o 0000 (caja). Cambialo en Configuracion.</p>`);
    const go2 = () => {
      const uid = s.querySelector("#lu").value, pin = s.querySelector("#lp").value.trim();
      const u = users.find((x) => x.uid === uid);
      if (!u || String(u.pin || "") !== pin) return toast("PIN incorrecto");
      if (u.activo === false) return toast("Usuario inactivo");
      db().session = { uid: u.uid, nombre: u.nombre, rol: u.rol };
      S.save(); closeSheet(); toast("Bienvenido, " + u.nombre); render();
    };
    s.querySelector("#lin").onclick = go2;
    s.querySelector("#lp").oninput = (e) => { if (e.target.value.length >= 4) go2(); };
  }

  /* ---------- Tarjeta de instalacion (fija arriba hasta deslizarla o descargar) ---------- */
  const INS_OFF = "pedipos.install.off", INS_DONE = "pedipos.install.done";
  const esStandalone = () => matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches || navigator.standalone === true;
  function esIOS() { return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1); }
  function esAndroid() { return /android/i.test(navigator.userAgent); }

  function initInstall() {
    const bar = $("#instbar");
    if (!bar) return;
    /* ya instalada, o descartada hace poco: no se muestra */
    if (esStandalone() || localStorage.getItem(INS_DONE)) return;
    if (Number(localStorage.getItem(INS_OFF) || 0) > Date.now() - 7 * 864e5) return;

    const sub = $("#instsub");
    if (sub && esIOS() && !window.__ppInstallPrompt) sub.textContent = "Toca Descargar y sigue 2 pasos";

    const cerrar = (anim) => {
      if (anim === false) { bar.hidden = true; return; }
      bar.classList.add("out");
      setTimeout(() => { bar.hidden = true; bar.classList.remove("out"); }, 230);
    };
    const descartar = () => { localStorage.setItem(INS_OFF, String(Date.now())); cerrar(); };

    /* --- deslizar a los lados para ocultarla --- */
    let x0 = 0, y0 = 0, dx = 0, arrastrando = false;
    bar.addEventListener("touchstart", (e) => {
      if (e.touches.length !== 1) return;
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; arrastrando = true;
      bar.classList.add("drag");
    }, { passive: true });
    bar.addEventListener("touchmove", (e) => {
      if (!arrastrando) return;
      const mx = e.touches[0].clientX - x0, my = e.touches[0].clientY - y0;
      if (Math.abs(my) > Math.abs(mx) && Math.abs(my) > 12) { arrastrando = false; bar.classList.remove("drag"); bar.style.transform = ""; return; }
      dx = mx;
      bar.style.transform = "translateX(" + dx + "px)";
      bar.style.opacity = String(Math.max(.25, 1 - Math.abs(dx) / 260));
    }, { passive: true });
    const soltar = () => {
      if (!arrastrando) return;
      arrastrando = false; bar.classList.remove("drag");
      if (Math.abs(dx) > 70) { bar.style.transform = ""; bar.style.opacity = ""; descartar(); }
      else { bar.style.transform = ""; bar.style.opacity = ""; }
      dx = 0;
    };
    bar.addEventListener("touchend", soltar);
    bar.addEventListener("touchcancel", soltar);

    /* --- boton Descargar --- */
    $("#instbtn").onclick = async () => {
      const p = window.__ppInstallPrompt;
      if (!p) return guiaInstalar();
      let r = null;
      try {
        p.prompt();
        /* si el navegador no responde (o cancela en silencio), a los 2.5 s se muestran los pasos */
        r = await Promise.race([p.userChoice, new Promise((ok) => setTimeout(() => ok(null), 2500))]);
      } catch (_) { r = null; }
      if (r && r.outcome === "accepted") {
        window.__ppInstallPrompt = null; localStorage.setItem(INS_DONE, "1");
        cerrar(); toast("Instalando FácilPOS..."); return;
      }
      if (r && r.outcome === "dismissed") { toast("Toca Descargar cuando quieras instalarla"); return; }
      guiaInstalar();
    };

    /* aparece sola, sin empujar el contenido de golpe */
    bar.hidden = false;
    bar.classList.add("vin");
    setTimeout(() => bar.classList.remove("vin"), 400);
  }

  /* Instrucciones cuando el telefono no ofrece el aviso automatico (iPhone, o Chrome sin aviso). */
  function guiaInstalar() {
    const pasos = esIOS()
      ? ["Abre esta pagina en Safari.", "Toca el boton Compartir (el cuadro con la flecha hacia arriba).", "Elige Anadir a pantalla de inicio y confirma con Anadir."]
      : esAndroid()
        ? ["Abre el menu del navegador (los tres puntos arriba a la derecha).", "Toca Instalar aplicacion o Anadir a pantalla principal.", "Confirma con Instalar."]
        : ["Abre el menu del navegador.", "Busca Instalar aplicacion o Anadir a pantalla principal.", "Confirma con Instalar."];
    const s = sheet(`<div class="sh-h"><h2>Instalar FácilPOS</h2><button class="sh-x" id="x">${I.xDown}</button></div>
      <p class="cnt" style="margin:0 0 12px">Queda como una app en tu telefono y abre sin internet.</p>
      <div class="iguide">${pasos.map((t, i) => `<div class="st"><span class="n">${i + 1}</span><p>${esc(t)}</p></div>`).join("")}</div>
      <button class="big" id="iok" style="width:100%;margin-top:16px">${I.check} Entendido</button>`);
    $("#x", s).onclick = () => closeSheet();
    /* cerrar la guia no borra la tarjeta: sigue arriba hasta deslizarla o instalar */
    $("#iok", s).onclick = () => closeSheet();
  }

  /* ---------- Conexion y arranque ---------- */
  function netbar() {
    const b = $("#netbar"), st = window.PPSync.state;
    if (!st.online) { b.hidden = true; b.textContent = ""; }
    else if (st.pending) { b.hidden = false; b.className = "netbar ok"; b.textContent = "Enviando " + st.pending + " pendiente(s)..."; }
    else b.hidden = true;
  }
  window.addEventListener("pp:sync", () => { netbar(); revisarAvisos(); });
  /* Solo se redibuja si los datos de la nube realmente cambiaron: antes cada sincronizacion
     (cada 30 s) repintaba la pantalla y la animacion de entrada parecia "parpadear". */
  let huella = "";
  const firma = () => {
    const d = db();
    return [d.products.length, d.sales.length, (d.clients || []).length, (d.providers || []).length,
      d.sales.map((s) => s.vid + (s.pagada ? "1" : "0")).join(","),
      (d.clients || []).map((c) => c.cid + c.nombre + (c.direccion || "")).join(","),
      (d.providers || []).map((p) => p.prid + p.nombre + (p.compras || []).length + (p.pagos || []).length).join(","),
      d.products.map((p) => p.pid + p.nombre + p.precio + p.stock + (p.img ? p.img.length : 0)).join(",")].join("|");
  };
  huella = firma();
  window.addEventListener("pp:data", () => {
    const nueva = firma();
    if (nueva === huella) return;            /* nada cambio: no se toca la pantalla */
    huella = nueva;
    pintarBurbuja();
    if (document.getElementById("sheet") || voice.phase !== "idle" || tab === "panel" || MIC.activo) return;
    if (document.body.classList.contains("focus")) return;          /* no interrumpir un detalle abierto */
    const pop = document.querySelector(".filtro-pop:not([hidden])");
    if (pop) return;                                                  /* ni un filtro desplegado */
    const act = document.activeElement;
    if (act && /INPUT|TEXTAREA|SELECT/.test(act.tagName)) return;     /* ni mientras se escribe */
    render();
  });
  window.addEventListener("resize", () => ajustarAltoTalonario());
  window.addEventListener("pp:quota", () => toast("Espacio casi lleno en el navegador. Tus ventas ya estan a salvo."));
  window.render = render; window.toast = toast; window.go = go;
  window.PPMic = { bloquear: bloquearGrabacionGesto, activar: activarManosLibres, desactivar: desactivarManosLibres, estado: () => ({ ...MIC }) };
  /* Al volver de una subpantalla la lista entra desde la izquierda, como en una app movil. */
  function volverAnimado() {
    const v = document.getElementById("view");
    if (!v) return;
    v.classList.remove("atras");
    void v.offsetWidth;
    v.classList.add("atras");
    clearTimeout(v._atr);
    v._atr = setTimeout(() => v.classList.remove("atras"), 340);
  }
  window.PPUI = { volverAnimado, volverConfig: () => { cfgSub = null; renderConfig(); }, sheet, closeSheet, toast, render, go, I, money, money2, esc, cart, tot, rate, db, initInstall, guiaInstalar, waLink, chatear, tap, setFab, clearFab, detalle: openDetalle, animarTal: window.animarTal, ensenarProducto, memoriaDelNegocio, avisoNoRegistrados };

  /* Sonido del sistema en toda accion: botones, tarjetas, iconos y accesos. */
  (function sonidoGlobal() {
    var ultimo = 0;
    var SEL = "button, [role=button], a, .cfg-card, .clrow, .cx, .kpi, .aviso, .fbtn, .subv-back, .sh-x, .fopt, .pcard, .tile, .an-kpi, .dock button";
    document.addEventListener("click", function (e) {
      var t = e.target && e.target.closest ? e.target.closest(SEL) : null;
      if (!t || t.disabled) return;
      var ahora = Date.now();
      if (ahora - ultimo < 70) return;
      ultimo = ahora;
      try { if (window.PPSound && window.PPSound.tock) window.PPSound.tock(); } catch (_) {}
    }, true);
  })();
  /* rutas y boton atras: se activan cuando PPUI ya existe */
  if (window.PPRuta) window.PPRuta.arrancar();
  if (window.PPIdentidad) setTimeout(() => window.PPIdentidad.arrancar(), 1200);
  $("#btnMenu").onclick = openMenu;
  $("#btnBell").onclick = () => { marcarLeidos(); go("avisos"); };
  /* respaldo del boton imprimir: funciona aunque el modal se haya vuelto a dibujar */
  document.addEventListener("click", (e) => {
    const b = e.target && e.target.closest ? e.target.closest("#prt") : null;
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();          /* evita que el mismo toque cuente dos veces */
    window.PPImprimirTicket();
  }, true);
  /* catalogo base dominicano: entra una sola vez por equipo, sin tocar lo que ya existe */
  try { if (window.PPCatalogoDR) window.PPCatalogoDR.auto(); } catch (_) {}
  /* imagenes: cache local en IndexedDB y respaldo sin conexion */
  try { if (window.PPImg) window.PPImg.auto(); } catch (_) {}
  try { if (window.PPEcfDiario) window.PPEcfDiario.arrancar(); } catch (_) {}
  try { aplicarPerfilUI(); } catch (_) {}
  try { activarVentaFlash(); } catch (_) {}
  /* el catalogo se sembro o se reparo: la lista en pantalla se vuelve a pintar */
  try {
    let repintar = null;
    window.addEventListener("pp:data", () => {
      clearTimeout(repintar);
      repintar = setTimeout(() => { try { if (tab === "panel" || tab === "catalogo") render(); } catch (_) {} }, 120);
    });
  } catch (_) {}
  try { window.PPVentaFlash = ventaFlash; } catch (_) {}
  go("panel"); netbar(); revisarAvisos(); window.PPSync.start(); initInstall();
  try { cerrarTalonario(); } catch (_) {}
  /* las ventas viven en IndexedDB: se cargan al arrancar y se repinta con ellas */
  if (window.PPStore && window.PPStore.hydrate) window.PPStore.hydrate().then(() => {
    if (window.PPCuentas) return window.PPCuentas.init().then(() => render());
    render();
  });
  if (window.PPAvisos && window.PPAvisos.arrancar) setTimeout(() => window.PPAvisos.arrancar(), 2500);
  try {
    const ir = new URLSearchParams(location.search).get("ir");
    if (ir) { history.replaceState(null, "", location.pathname); setTimeout(() => go(ir), 400); }
  } catch (_) {}
  if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("message", (e) => {
    if (e.data && e.data.aviso) go(e.data.aviso);
  });
  addEventListener("pp:installable", () => { const b = $("#instbar"); if (b && b.hidden && !localStorage.getItem(INS_DONE)) { localStorage.removeItem(INS_OFF); b.hidden = false; } });
  addEventListener("pp:installed", () => { localStorage.setItem(INS_DONE, "1"); const b = $("#instbar"); if (b) { b.hidden = true; } toast("FácilPOS instalada"); });
  /* Realce al pasar el puntero o el dedo: en PC con raton y en pantallas tactiles.
     Se usa una clase (.alza) para que el efecto sea identico en todos los modos. */
  (function realceAlPasar() {
    const SEL = ".act .n, .act .c, .pw-cat, .cs-cat, .mnu-salir";
    const objetivo = (n) => (n && n.closest ? n.closest(SEL) : null);
    document.addEventListener("pointerover", (e) => {
      const el = objetivo(e.target);
      if (el) el.classList.add("alza");
    }, true);
    document.addEventListener("pointerout", (e) => {
      const el = objetivo(e.target);
      if (el && !(e.relatedTarget && el.contains(e.relatedTarget))) el.classList.remove("alza");
    }, true);
    /* al soltar el dedo o cambiar de pantalla no queda nada realzado */
    const limpiar = () => document.querySelectorAll(".alza").forEach((n) => n.classList.remove("alza"));
    document.addEventListener("pointercancel", limpiar, true);
    window.addEventListener("scroll", limpiar, { passive: true, capture: true });
    window.addEventListener("hashchange", limpiar);
  })();

  if (db().settings.pinReq && !db().session) setTimeout(loginScreen, 260);
})();

/* ===== v84 · Sin sonido al deslizar tarjetas (catalogo e inventario) =====
   El "tock" se dispara al iniciar el gesto; aqui se silencia mientras
   el usuario esta desplazandose y se restablece al soltar. */
(function () {
  var deslizando = false, t = 0;
  function marcar() { deslizando = true; clearTimeout(t); t = setTimeout(function () { deslizando = false; }, 220); }
  function soltar() { clearTimeout(t); t = setTimeout(function () { deslizando = false; }, 60); }
  ['touchmove', 'pointermove', 'wheel', 'scroll'].forEach(function (ev) {
    document.addEventListener(ev, marcar, { passive: true, capture: true });
  });
  ['touchend', 'pointerup', 'mouseup'].forEach(function (ev) {
    document.addEventListener(ev, soltar, { passive: true, capture: true });
  });
  function envolver() {
    var P = window.PPSound;
    if (!P || !P.tock || P.__v84) return;
    var orig = P.tock;
    P.tock = function () { if (deslizando) return; return orig.apply(P, arguments); };
    P.__v84 = 1;
  }
  envolver();
  /* reintentos cortos en vez de un intervalo permanente */
  [300, 1200, 3000].forEach(function (ms) { setTimeout(envolver, ms); });

  /* ---------- Limpieza de duplicados ----------
     Se considera duplicado solo el nombre IDENTICO: se respetan acentos,
     puntos y mayusculas. Se conserva el primero y se retiran los repetidos. */
  /* Compara nombres sin acentos, sin mayusculas y sin espacios de mas:
     asi "Arroz", "arroz " y "ARROZ" cuentan como el mismo producto. */
  function nombreClave(s) {
    return String(s == null ? "" : s)
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9\u00f1 ]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }
  window.PPNombreClave = nombreClave;

  function limpiarDuplicados() {
    const d = (window.PPStore && window.PPStore.db) ? window.PPStore.db : null;
    if (!d || !Array.isArray(d.products)) return 0;
    const mapa = new Map();     /* clave -> producto que se conserva */
    const fuera = [];
    const limpios = [];
    d.products.forEach(function (p) {
      const crudo = String(p && p.nombre != null ? p.nombre : "");
      if (!crudo.trim()) { limpios.push(p); return; }
      const clave = nombreClave(crudo);
      const previo = mapa.get(clave);
      if (!previo) { mapa.set(clave, p); limpios.push(p); return; }
      /* Es duplicado. Antes de retirarlo, se rescatan los datos que le falten
         al que se conserva, para no perder precio, foto, categoria ni stock. */
      ["precio", "img", "categoria", "unidad", "stock", "codigo", "codigoBarra"].forEach(function (k) {
        const falta = previo[k] === undefined || previo[k] === null || previo[k] === "";
        const tiene = p[k] !== undefined && p[k] !== null && p[k] !== "";
        if (falta && tiene) previo[k] = p[k];
      });
      fuera.push(p);
    });
    if (fuera.length) {
      d.products = limpios;
      try { window.PPStore.save(); } catch (e) {}
      /* Tambien se borran de la nube. Antes solo se quitaban de la memoria del equipo y, al iniciar sesion,
         la nube las devolvia: por eso el aviso salia en cada inicio. Se borran por identificador y solo las
         copias retiradas (nunca el producto que se conserva). */
      try {
        const S = window.PPSync;
        if (S && S.deleteProduct) {
          const vivos = new Set(limpios.map((x) => x && x.pid));
          fuera.forEach(function (x) { if (x && x.pid && !vivos.has(x.pid)) S.deleteProduct(x.pid); });
        }
      } catch (e) {}
    }
    return fuera.length;
  }
  window.PPLimpiarDuplicados = limpiarDuplicados;

  /* Se ejecuta una vez al abrir, sin retrasar el arranque */
  setTimeout(function () {
    try {
      const n = limpiarDuplicados();
      if (n > 0) {
        const aviso = document.createElement("div");
        aviso.textContent = n + (n === 1 ? " ítem duplicado retirado" : " ítems duplicados retirados");
        aviso.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);bottom:96px;z-index:9999;background:#0B2545;color:#fff;padding:12px 18px;border-radius:14px;font:600 13px/1.3 Sora,sans-serif;box-shadow:0 10px 24px #0003";
        document.body.appendChild(aviso);
        setTimeout(function () { aviso.remove(); }, 3800);
      }
    } catch (e) {}
  }, 2600);

})();

/* El icono de WhatsApp del campo de lista se oculta en cuanto hay texto.
   Se registra a nivel de documento para que funcione en cualquier dispositivo. */
document.addEventListener("input", function (e) {
  var t = e.target;
  if (!t || t.id !== "csQ") return;
  var w = document.getElementById("csWa");
  if (w) w.hidden = String(t.value || "").length > 0;
}, true);

/* ===== Sin sonido "Tock" en tarjetas de producto y barra lateral =====
   Solo se silencia cuando el gesto nace en el inventario, en el catalogo del
   panel, en una tarjeta de producto o en el menu de navegacion. El resto de
   la app conserva sus sonidos. */
(function () {
  var silencioHasta = 0;
  function marcar(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest("#cl, #catsheet, .pcard, .pw-grid, .cs-grid, .dock, #dock, .side, .rail")) {
      silencioHasta = Date.now() + 400;
    }
  }
  ["pointerdown", "touchstart", "mousedown", "wheel", "touchmove", "scroll"].forEach(function (ev) {
    document.addEventListener(ev, marcar, { capture: true, passive: true });
  });
  function aplicar() {
    var P = window.PPSound;
    if (!P || P.__sinTock) return;
    Object.keys(P).forEach(function (k) {
      if (typeof P[k] !== "function" || P[k].__envuelto) return;
      var orig = P[k];
      var env = function () {
        if (Date.now() < silencioHasta) return;
        return orig.apply(P, arguments);
      };
      env.__envuelto = 1;
      P[k] = env;
    });
    P.__sinTock = 1;
  }
  aplicar();
  [200, 800, 2000, 4000].forEach(function (ms) { setTimeout(aplicar, ms); });
})();

/* ===== Barra de busqueda sin rendija =====
   El area de scroll (#view) cambia su relleno segun el dispositivo y el menu
   lateral. La barra pegajosa necesita sangrar exactamente ese relleno para que su
   fondo cubra toda la franja. Se lee el valor real y se publica como variable, asi
   coincide en movil, tablet y PC, vertical u horizontal, y tras cualquier giro. */
(function () {
  function ajusteBarra() {
    var v = document.getElementById("view");
    if (!v) return;
    var cs = getComputedStyle(v);
    var t = cs.paddingTop, l = cs.paddingLeft, r = cs.paddingRight;
    if (v.__vp === t + l + r) return;
    v.__vp = t + l + r;
    v.style.setProperty("--vpt", t);
    v.style.setProperty("--vpl", l);
    v.style.setProperty("--vpr", r);
  }
  window.PPAjusteBarra = ajusteBarra;
  var pend = 0;
  function pronto() { if (pend) return; pend = requestAnimationFrame(function () { pend = 0; ajusteBarra(); }); }
  window.addEventListener("resize", pronto, { passive: true });
  window.addEventListener("orientationchange", pronto, { passive: true });
  window.addEventListener("hashchange", function () { setTimeout(ajusteBarra, 30); setTimeout(ajusteBarra, 260); });
  document.addEventListener("click", function () { setTimeout(ajusteBarra, 60); }, true);
  [200, 700, 1600].forEach(function (ms) { setTimeout(ajusteBarra, ms); });
  var vv = document.getElementById("view");
  if (vv && window.MutationObserver) {
    /* solo mira cuando se reemplaza el contenido de la pantalla, no cada cambio interno */
    new MutationObserver(pronto).observe(vv, { childList: true });
  }
})();
