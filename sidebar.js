/* Barra lateral de navegación (todas las páginas).
   Se carga en el <head> ANTES de theme.js: marca el documento de inmediato para que no salte
   el diseño, y construye la barra al cargar la página (antes de que theme.js arme sus interruptores).
   En computador se puede ocultar (se recuerda en este navegador); en el celular se abre como cajón. */
(function () {
  'use strict';
  const KEY = 'brandgo-barra';
  const root = document.documentElement;
  let closed = false;
  try { closed = localStorage.getItem(KEY) === 'cerrada'; } catch (e) { /* sin almacenamiento */ }
  root.classList.add('has-sb');
  if (closed) root.classList.add('sb-closed');

  const svg = (d, cls) => `<svg viewBox="0 0 24 24" class="${cls || 'sb-ico'}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I = {
    panel: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M9.5 4.5v15"/>',
    home: '<path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-5.5H9v5.5H5.5A1.5 1.5 0 0 1 4 19z"/>',
    chev: '<path d="M7 10l5 5 5-5"/>',
    lock: '<rect x="5" y="11" width="14" height="9.5" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    // Íconos de línea, sin color (como Attio)
    cotizar: '<path d="M14 3.5H7.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8z"/><path d="M14 3.5V8h4.5M9 12.5h6M9 16h4"/>',
    cobro: '<rect x="3" y="6" width="18" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.4"/><path d="M6.5 9.5v5M17.5 9.5v5"/>',
    finanzas: '<path d="M4 20h16"/><path d="M6.5 16.5V12M11 16.5V7.5M15.5 16.5v-6M20 16.5V9.5"/>',
    guiones: '<rect x="3" y="6.5" width="12.5" height="11" rx="2.2"/><path d="M15.5 10.5l5-3v9l-5-3"/>',
    crm: '<circle cx="9" cy="7.5" r="3.5"/><path d="M3 20a6 6 0 0 1 12 0M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.2a6 6 0 0 1 3 5.8"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    gasto: '<path d="M4 7.5h16v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M4 7.5 6.5 3.5h11L20 7.5M9.5 12h5"/>',
    updown: '<path d="M8 9.5 12 5.5l4 4M8 14.5l4 4 4-4"/>',
    dots: '<circle cx="5.5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18.5" cy="12" r="1.2"/>',
    logout: '<path d="M15 4.5h3a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-3M10 16.5 14.5 12 10 7.5M14.5 12H4"/>'
  };
  const TOOLS = [
    ['cotizador.html', 'Cotizar una campaña', 'cotizar'],
    ['cuenta-de-cobro.html', 'Cuentas de cobro', 'cobro'],
    ['finanzas.html', 'Finanzas', 'finanzas', true],
    ['guiones.html', 'Guiones de rodaje', 'guiones']
  ];

  const FIN = [
    ['meses', 'Meses', 'var(--blue)'],
    ['resumen', 'Resumen', 'var(--purple)'],
    ['pagos', 'Pagos', 'var(--green)'],
    ['gastos', 'Gastos', 'var(--orange)'],
    ['nomina', 'Nómina', 'var(--pink)'],
    ['clientes', 'Clientes', 'var(--teal)']
  ];

  function current() {
    const p = location.pathname.split('/').pop();
    return p === '' || p === 'index.html' ? 'inicio' : p;
  }
  function setClosed(v) {
    closed = v; root.classList.toggle('sb-closed', v);
    try { localStorage.setItem(KEY, v ? 'cerrada' : 'abierta'); } catch (e) { /* noop */ }
  }
  const isMobile = () => window.matchMedia('(max-width: 899px)').matches;
  function openMobile(v) { root.classList.toggle('sb-open', v); }

  function build() {
    if (document.getElementById('sb')) return;
    const here = current();
    const aside = document.createElement('aside');
    aside.className = 'sb'; aside.id = 'sb'; aside.setAttribute('aria-label', 'Navegación');
    const item = (href, label, ic, extra) => `<a class="sb-item${here === href ? ' on' : ''}" href="${href === 'inicio' ? './' : href}"${here === href ? ' aria-current="page"' : ''}>${svg(I[ic])}<span>${label}</span>${extra || ''}</a>`;
    aside.innerHTML = `
      <a class="sb-ws" href="./" aria-label="Brandgo, ir al inicio">
        <span class="sb-mark"><img alt="" id="sbLogo"></span>
        <span class="sb-ws-t"><b>Brandgo</b><small>Documentos del equipo</small></span>
        ${svg(I.updown, 'sb-updown')}
      </a>
      <nav class="sb-nav" aria-label="Herramientas">
        ${item('inicio', 'Inicio', 'home')}
        ${TOOLS.map(([href, label, ic, lock]) => item(href, label, ic, lock ? `<span class="sb-count sb-lockc">${svg(I.lock, 'sb-lock')}</span>` : '')).join('')}
        <div class="sb-label">Finanzas</div>
        ${FIN.map(([k, label, c]) => `<a class="sb-item sb-dot-i" href="finanzas.html?tab=${k}" data-tab="${k}" style="--c:${c}"><i class="sb-dot" aria-hidden="true"></i><span>${label}</span><span class="sb-count" data-n="${k}"></span></a>`).join('')}
      </nav>
      <div class="sb-foot">
        <div class="sb-acct">
          <span class="sb-av" id="sbAv" aria-hidden="true">B</span>
          <span class="sb-acct-t"><b id="sbWho">Equipo Brandgo</b><small id="sbMail">Sin sesión</small></span>
          <button type="button" class="sb-btn sb-more" aria-label="Opciones de la cuenta" aria-haspopup="true" aria-expanded="false">${svg(I.dots)}</button>
          <div class="sb-menu" role="menu" hidden>
            <div class="sb-menu-row"><span>Apariencia</span><div class="theme-switch"></div></div>
            <button type="button" class="sb-menu-i sb-out" role="menuitem" hidden>${svg(I.logout)}Cerrar sesión</button>
          </div>
        </div>
      </div>`;
    document.body.prepend(aside);
    const scrim = document.createElement('div'); scrim.className = 'sb-scrim'; scrim.addEventListener('click', () => openMobile(false));
    document.body.prepend(scrim);

    const logo = aside.querySelector('#sbLogo');
    const setLogo = () => { const A = (window.BG && window.BG.A) || window.ASSETS; if (A && A.logo) logo.src = A.logo; };
    let tries = 0; const t = setInterval(() => { setLogo(); if (logo.getAttribute('src') || ++tries > 40) clearInterval(t); }, 50); setLogo();
    window.addEventListener('load', setLogo);

    const more = aside.querySelector('.sb-more'), menu = aside.querySelector('.sb-menu');
    const showMenu = v => { menu.hidden = !v; more.setAttribute('aria-expanded', String(v)); };
    more.addEventListener('click', e => { e.stopPropagation(); showMenu(menu.hidden); });
    document.addEventListener('click', e => { if (!menu.hidden && !menu.contains(e.target)) showMenu(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') showMenu(false); });
    aside.querySelector('.sb-out').addEventListener('click', salir);
    aside.querySelectorAll('.sb-dot-i').forEach(a => a.addEventListener('click', e => {
      if (typeof window.BGFinTab === 'function' && window.BGFinTab(a.dataset.tab)) { e.preventDefault(); openMobile(false); }
    }));
    if (here === 'finanzas.html') marca(new URLSearchParams(location.search).get('tab'));
    aside.querySelectorAll('a.sb-item').forEach(a => a.addEventListener('click', () => openMobile(false)));

    // Botón para abrir la barra desde la barra superior
    const bar = document.querySelector('.topbar-in');
    if (bar) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'sb-btn sb-show'; b.setAttribute('aria-label', 'Barra lateral'); b.title = 'Mostrar u ocultar la barra lateral';
      b.innerHTML = svg(I.panel);
      b.addEventListener('click', () => { if (isMobile()) openMobile(true); else setClosed(!closed); });
      bar.prepend(b);
    }

    // Celular (línea gráfica v2, §9): barra de pestañas blanca, solo iconos, con el «+» de brillo azul en el centro.
    // Inicio · Cotizar · + · Cobros · Finanzas. Guiones vive en el menú (botón de la cabecera) y en la hoja «Crear».
    // Solo se ve en pantallas angostas; en las páginas con su propia barra inferior se oculta (holgura.css).
    const MN = [['./', 'Inicio', 'home', 'inicio'], ['cotizador.html', 'Cotizar', 'cotizar'], null, ['cuenta-de-cobro.html', 'Cobros', 'cobro'],
      ['finanzas.html', 'Finanzas', 'finanzas']];
    const mnav = document.createElement('div');
    mnav.className = 'mnav';
    mnav.innerHTML = `<nav class="mnav-pill" aria-label="Herramientas">${MN.map(it => {
      if (!it) return `<button type="button" class="mnav-add" aria-label="Crear">${svg(I.plus, 'mnav-ico')}</button>`;
      const [href, label, ic, key] = it;
      const on = here === (key || href);
      return `<a href="${href}" class="mnav-i${on ? ' on' : ''}"${on ? ' aria-current="page"' : ''} aria-label="${label}">${svg(I[ic], 'mnav-ico')}<span>${label}</span></a>`;
    }).join('')}</nav>`;
    mnav.querySelector('.mnav-add').addEventListener('click', () => crear(true));
    document.body.append(mnav);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { openMobile(false); crear(false); } });
  }

  // ---- Hoja «Crear» (el «+» de la barra móvil). Cada página puede atender una opción sin recargar
  // registrando window.BGCrear = { pago: fn, gasto: fn, … }; si no, la opción lleva a la herramienta.
  const CREAR = [
    ['cotizacion', 'cotizador.html', 'Cotización de campaña', 'Propuesta comercial en PDF 16:9', 'cotizar', 'var(--purple)'],
    ['cobro', 'cuenta-de-cobro.html', 'Cuenta de cobro', 'Carta o A4, lista para firmar', 'cobro', 'var(--orange)'],
    ['pago', 'finanzas.html?tab=pagos&nuevo=pago', 'Registrar un pago', 'Lo que entra de un cliente', 'finanzas', 'var(--green)'],
    ['gasto', 'finanzas.html?tab=gastos&nuevo=gasto', 'Registrar un gasto', 'Recursos, servicios o préstamos', 'gasto', 'var(--gray)'],
    ['cliente', 'finanzas.html?tab=clientes&nuevo=cliente', 'Nuevo cliente', 'Al tablero, como prospecto', 'crm', 'var(--blue)'],
    ['guion', 'guiones.html', 'Guion de rodaje', 'Checklist técnico por ubicación', 'guiones', 'var(--pink)']
  ];
  let crearEl = null;
  function crear(open) {
    if (open && !crearEl) {
      const scrim = document.createElement('div'); scrim.className = 'crear-scrim'; scrim.addEventListener('click', () => crear(false));
      crearEl = document.createElement('div');
      crearEl.className = 'crear'; crearEl.setAttribute('role', 'dialog'); crearEl.setAttribute('aria-modal', 'true'); crearEl.setAttribute('aria-label', 'Crear');
      crearEl.innerHTML = `<div class="crear-grab" aria-hidden="true"></div><div class="crear-h"><b>Crear</b><button type="button" class="crear-x" aria-label="Cerrar">${svg('<path d="M6 6l12 12M18 6 6 18"/>')}</button></div>` +
        CREAR.map(([k, href, t, d, ic, c]) => `<a class="crear-i" href="${href}" data-k="${k}"><i class="tile" style="--c:${c}">${svg(I[ic])}</i><span><b>${t}</b><small>${d}</small></span></a>`).join('');
      crearEl.querySelector('.crear-x').addEventListener('click', () => crear(false));
      crearEl.querySelectorAll('.crear-i').forEach(a => a.addEventListener('click', e => {
        const fn = window.BGCrear && window.BGCrear[a.dataset.k];
        if (typeof fn === 'function') { e.preventDefault(); crear(false); fn(); }
      }));
      document.body.append(scrim, crearEl);
      crearEl.getBoundingClientRect();
    }
    if (!crearEl) return;
    root.classList.toggle('crear-open', !!open);
    if (open) setTimeout(() => { const f = crearEl.querySelector('.crear-i'); if (f) f.focus(); }, 60);
  }
  // ---- Cuenta de la sesión única (cookie sb-<proyecto>-auth-token, ver sesion.js). Igual que el pie del CRM.
  const COOKIE = 'sb-diwpxgrouvjyadtqjhpq-auth-token';
  function cookies() {
    const out = {};
    document.cookie.split(';').forEach(p => { const i = p.indexOf('='); if (i > 0) out[p.slice(0, i).trim()] = p.slice(i + 1).trim(); });
    return out;
  }
  function sessionEmail() {
    try {
      const c = cookies();
      let raw = c[COOKIE];
      if (!raw) { const ch = []; for (let i = 0; c[COOKIE + '.' + i]; i++) ch.push(c[COOKIE + '.' + i]); raw = ch.join(''); }
      if (!raw) return null;
      raw = decodeURIComponent(raw);
      if (raw.indexOf('base64-') === 0) {
        const b = raw.slice(7).replace(/-/g, '+').replace(/_/g, '/');
        const bin = atob(b + '==='.slice((b.length + 3) % 4));
        raw = new TextDecoder().decode(Uint8Array.from(bin, ch => ch.charCodeAt(0)));
      }
      const s = JSON.parse(raw);
      return (s.user && s.user.email) || null;
    } catch (e) { return null; }
  }
  async function salir() {
    try { if (window.BGSesion && window.BGSesion.cliente()) await window.BGSesion.cliente().auth.signOut(); } catch (e) { /* sigue: se borra la cookie igual */ }
    const secure = location.protocol === 'https:' ? '; Secure' : '';
    Object.keys(cookies()).filter(n => n === COOKIE || n.indexOf(COOKIE + '.') === 0)
      .forEach(n => { document.cookie = n + '=; Path=/; Max-Age=0; SameSite=Lax' + secure; });
    location.reload();
  }
  function renderUser() {
    const av = document.getElementById('sbAv');
    if (!av) return;
    const email = sessionEmail();
    av.textContent = email ? email.slice(0, 2).toUpperCase() : 'B';
    document.getElementById('sbWho').textContent = email ? 'Tu cuenta' : 'Equipo Brandgo';
    document.getElementById('sbMail').textContent = email || 'Sin sesión';
    document.querySelector('.sb-out').hidden = !email;
  }
  // Finanzas avisa qué pestaña está abierta y cuántos registros hay en cada una
  function marca(tab, counts) {
    const sb = document.getElementById('sb');
    if (!sb) return;
    const fin = sb.querySelector('a.sb-item[href="finanzas.html"]');
    let any = false;
    sb.querySelectorAll('.sb-dot-i').forEach(a => {
      const on = !!tab && a.dataset.tab === tab; any = any || on;
      a.classList.toggle('on', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    if (fin) fin.classList.toggle('on', current() === 'finanzas.html' && !any);
    if (counts) Object.keys(counts).forEach(k => { const el = sb.querySelector('[data-n="' + k + '"]'); if (el) el.textContent = counts[k] ? String(counts[k]) : ''; });
  }
  window.BGBarra = { cuenta: renderUser, crear: v => crear(v !== false), marca };   // las herramientas la llaman al entrar o salir

  function start() { build(); renderUser(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.addEventListener('focus', renderUser);
})();
