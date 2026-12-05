/* Clientes — Brandgo
   Directorio único de clientes (reemplaza al CRM). Usa la misma tabla `clientes` de Finanzas, la misma
   sesión (sesion.js) y el mismo acceso: solo las cuentas de `miembros`.
   Cada cliente tiene su ficha con contacto, etapa, seguimiento, cobros y guiones.
   Los datos de contacto, la etapa y el seguimiento requieren correr supabase/clientes.sql una vez. */
(function () {
  'use strict';
  const { A, PALETTES, h, fmtMoney, toast } = window.BG;
  const $ = s => document.querySelector(s);
  const app = $('#app');
  const CFG = window.FINANZAS_CONFIG || {};
  const INACTIVITY_MS = 20 * 60 * 1000;

  /* ---------------- Catálogos ---------------- */
  const CAT = {
    mensual:  { label: 'Marketing mensual', abbr: 'MM', color: 'azul' },
    campana:  { label: 'Campaña', abbr: 'CP', color: 'rosa' },
    servicio: { label: 'Servicio', abbr: 'SV', color: 'naranja' }
  };
  const ETAPAS = {
    prospecto: { label: 'Prospecto', color: 'violeta' },
    activo:    { label: 'Activo', color: 'verde' },
    pausado:   { label: 'Pausado', color: 'amarillo' },
    perdido:   { label: 'Perdido', color: 'rosa' }
  };
  const EXTRA = ['contacto', 'telefono', 'correo', 'ciudad', 'instagram', 'etapa', 'seguimiento'];
  const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

  const pad = n => String(n).padStart(2, '0');
  const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const mesActual = () => todayISO().slice(0, 7) + '-01';
  const monthLabel = mes => { const [y, m] = mes.split('-').map(Number); return MESES[m - 1] + ' ' + y; };
  const dateShort = iso => { if (!iso) return '—'; const [y, m, d] = iso.slice(0, 10).split('-').map(Number); return `${d} ${MESES[m - 1].slice(0, 3).toLowerCase()} ${y}`; };
  const money = n => '$' + fmtMoney(n);
  const num = v => Number(String(v == null ? '' : v).replace(/[^\d]/g, '')) || 0;
  const norm = s => String(s || '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const pv = color => { const p = PALETTES[color] || PALETTES.violeta; return { '--c': p.ac, '--c-bg': p.bg, '--c-bd': p.bd }; };

  const pagado = p => (p.abonos || []).reduce((s, a) => s + (Number(a.valor) || 0), 0);
  const estado = p => { const pg = pagado(p); if (pg <= 0) return 'pendiente'; if (pg >= Number(p.valor)) return 'pagado'; return 'proceso'; };
  const ESTADOS = { pagado: { label: 'Pagado', cls: 'ok' }, proceso: { label: 'En proceso', cls: 'mid' }, pendiente: { label: 'Pendiente', cls: 'no' } };
  const etapaDe = c => (c.etapa && ETAPAS[c.etapa]) ? c.etapa : (c.activo === false ? 'pausado' : 'activo');

  /* =====================================================================
     DATOS: Supabase (producción) o memoria local (solo localhost con ?demo)
     ===================================================================== */
  const isDemo = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).has('demo');

  function supabaseStore() {
    const sb = window.BGSesion.cliente();
    const ok = r => { if (r.error) throw r.error; return r.data; };
    return {
      async session() { return ok(await sb.auth.getSession()).session; },
      async signIn(email, password) { return ok(await sb.auth.signInWithPassword({ email, password })).session; },
      async signOut() { await sb.auth.signOut(); },
      async isMember(uid) { return !!ok(await sb.from('miembros').select('user_id').eq('user_id', uid).maybeSingle()); },
      async clientes() { return ok(await sb.from('clientes').select('*').order('nombre')); },
      async pagos() { return ok(await sb.from('pagos').select('id,cliente_id,mes,concepto,categoria,valor,abonos,cuentas').order('mes', { ascending: false })); },
      async cuentasGuion() {
        try {
          const [c, g] = await Promise.all([sb.from('guion_cuentas').select('id,nombre,color').eq('archivada', false), sb.from('guiones').select('id,cuenta_id,titulo,updated_at').eq('archivado', false).order('updated_at', { ascending: false })]);
          return { cuentas: ok(c), guiones: ok(g) };
        } catch (e) { return { cuentas: [], guiones: [] }; }
      },
      async insert(row) { return ok(await sb.from('clientes').insert(row).select().single()); },
      async update(id, patch) { return ok(await sb.from('clientes').update(patch).eq('id', id).select().single()); }
    };
  }

  function demoStore() {
    let db = { clientes: [], pagos: [] }; let session = null;
    const ready = fetch('/__scratch/demo-data.json').then(r => r.ok ? r.json() : db).then(d => { db = Object.assign({ clientes: [], pagos: [] }, d); }).catch(() => {});
    const id = () => 'd' + Math.random().toString(36).slice(2, 10);
    return {
      async session() { await ready; return session; },
      async signIn(email) { await ready; session = { user: { id: 'demo', email } }; return session; },
      async signOut() { session = null; },
      async isMember() { return true; },
      async clientes() { return db.clientes.slice().sort((a, b) => a.nombre.localeCompare(b.nombre)); },
      async pagos() { return db.pagos.slice().sort((a, b) => b.mes.localeCompare(a.mes)); },
      async cuentasGuion() { return { cuentas: [{ id: 'c-demo', nombre: 'Florentino', color: 'azul' }], guiones: [{ id: 'g-demo', cuenta_id: 'c-demo', titulo: 'Disciplina, el lujo de cuidarte', updated_at: new Date().toISOString() }] }; },
      async insert(row) { const now = new Date().toISOString(); const r = Object.assign({ id: id(), created_at: now, updated_at: now }, row); db.clientes.push(r); return r; },
      async update(rid, patch) { const r = db.clientes.find(x => x.id === rid); Object.assign(r, patch, { updated_at: new Date().toISOString() }); return r; }
    };
  }

  const configured = !!(CFG.supabaseUrl && CFG.supabaseAnonKey && window.supabase);
  const store = isDemo ? demoStore() : (configured ? supabaseStore() : null);

  const S = { user: null, clientes: [], pagos: [], cuentas: [], guiones: [], faltaSQL: false, filtro: 'todos', buscar: '' };

  async function load() {
    const [clientes, pagos, g] = await Promise.all([store.clientes(), store.pagos(), store.cuentasGuion()]);
    Object.assign(S, { clientes, pagos, cuentas: g.cuentas, guiones: g.guiones });
    S.faltaSQL = !isDemo && clientes.length > 0 && !('etapa' in clientes[0]);
  }

  /* ---------------- Cálculos por cliente ---------------- */
  const pagosDe = c => S.pagos.filter(p => p.cliente_id === c.id);
  function cuentaDe(c) {
    const pg = pagosDe(c);
    const facturado = pg.reduce((s, p) => s + Number(p.valor || 0), 0);
    const recibido = pg.reduce((s, p) => s + pagado(p), 0);
    const ultimo = pg.flatMap(p => (p.abonos || []).map(a => a.fecha)).filter(Boolean).sort().pop() || '';
    return { pagos: pg, facturado, recibido, porCobrar: Math.max(0, facturado - recibido), ultimo };
  }
  const guionesDe = c => { const cu = S.cuentas.find(x => norm(x.nombre) === norm(c.nombre)); return cu ? { cuenta: cu, guiones: S.guiones.filter(g => g.cuenta_id === cu.id) } : { cuenta: null, guiones: [] }; };

  /* ---------------- Piezas de interfaz ---------------- */
  const ICONS = {
    mas: '<path d="M12 5.5v13M5.5 12h13"/>',
    tel: '<path d="M6.6 3.8h2.6l1.4 3.9-1.9 1.3a11 11 0 0 0 6.3 6.3l1.3-1.9 3.9 1.4v2.6a2 2 0 0 1-2.2 2A16.6 16.6 0 0 1 4.6 6a2 2 0 0 1 2-2.2z"/>',
    wa: '<path d="M4.2 19.8l1.2-4A8.3 8.3 0 1 1 8.6 19z"/><path d="M9.2 8.6c.3 2.7 2.6 5 5.4 5.4l1-1.3-1.8-.9-.8.8a4.4 4.4 0 0 1-2.4-2.4l.8-.8-.9-1.8z"/>',
    mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="M4 7l8 6 8-6"/>',
    ig: '<rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.6"/><circle cx="16.8" cy="7.2" r=".9" fill="currentColor"/>',
    doc: '<path d="M14 3.5H7.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8z"/><path d="M14 3.5V8h4.5M9 12.5h6M9 16h4"/>',
    cobro: '<rect x="3" y="6" width="18" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.4"/><path d="M6.5 9.5v5M17.5 9.5v5"/>',
    pago: '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.3v8.6M8.4 12.6 12 16.2l3.6-3.6"/>',
    video: '<rect x="3" y="6.5" width="12.5" height="11" rx="2.2"/><path d="M15.5 10.5l5-3v9l-5-3"/>',
    lapiz: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    buscar: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3"/>',
    flecha: '<path d="M9 6l6 6-6 6"/>',
    nota: '<path d="M5 4.5h14v11l-4 4H5z"/><path d="M15 19.5v-4h4M8.5 9h7M8.5 12.5h5"/>'
  };
  function icon(name, cls) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', cls || 'fin-ico'); s.setAttribute('aria-hidden', 'true');
    s.innerHTML = ICONS[name] || '';
    return s;
  }
  function ini(c, size) {
    const t = (c.nombre || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
    const cat = CAT[c.categoria] || CAT.servicio;
    return h('span', { class: 'cli-av', style: Object.assign({ width: size + 'px', height: size + 'px', fontSize: Math.round(size * 0.36) + 'px' }, pv(cat.color)) }, t);
  }
  const etapaPill = e => h('span', { class: 'cli-etapa', style: pv(ETAPAS[e].color) }, h('i'), ETAPAS[e].label);
  const catChip = k => { const c = CAT[k] || CAT.servicio; return h('span', { class: 'fin-chip', style: pv(c.color) }, h('b', null, c.abbr), c.label); };
  const estadoChip = e => h('span', { class: 'fin-st ' + ESTADOS[e].cls }, h('i'), ESTADOS[e].label);

  /* =====================================================================
     ACCESO
     ===================================================================== */
  function screenSetup() {
    app.innerHTML = '';
    app.append(h('section', { class: 'fin-lock' }, h('p', { class: 'eyebrow' }, 'Clientes'), h('h1', { class: 'q' }, 'Falta la conexión'),
      h('p', { class: 'help' }, 'Clientes usa la misma base de datos de Finanzas. Revisa finanzas-config.js.')));
  }
  function screenLogin(msg) {
    app.innerHTML = '';
    const email = h('input', { class: 'field', type: 'email', id: 'cli-email', autocomplete: 'username', required: true, placeholder: 'correo@brandgo.co' });
    const pass = h('input', { class: 'field', type: 'password', id: 'cli-pass', autocomplete: 'current-password', required: true, minlength: 4 });
    const err = h('div', { class: 'fin-err', role: 'alert' }, msg || '');
    const btn = h('button', { class: 'btn primary huge', type: 'submit' }, 'Entrar');
    const form = h('form', { class: 'block fin-login', onsubmit: async e => {
      e.preventDefault(); err.textContent = ''; btn.disabled = true; btn.textContent = 'Verificando…';
      try { const s = await store.signIn(email.value.trim(), pass.value); pass.value = ''; await enter(s); }
      catch (x) { err.textContent = /invalid|credentials/i.test(x.message || '') ? 'Correo o contraseña incorrectos.' : 'No se pudo iniciar sesión. Revisa tu conexión e intenta de nuevo.'; btn.disabled = false; btn.textContent = 'Entrar'; }
    } },
      h('div', null, h('label', { class: 'label', for: 'cli-email' }, 'Correo'), email),
      h('div', null, h('label', { class: 'label', for: 'cli-pass' }, 'Contraseña'), pass), err, btn);
    app.append(h('section', { class: 'fin-lock' },
      h('img', { src: A.logo, alt: '', class: 'fin-lock-logo' }),
      h('p', { class: 'eyebrow' }, isDemo ? 'Modo de prueba local · datos de ejemplo' : 'Clientes · Acceso restringido'),
      h('h1', { class: 'q' }, 'Entra con tu cuenta'),
      h('p', { class: 'help' }, 'Es la misma cuenta de Finanzas: los clientes incluyen lo que te pagan y lo que deben.'),
      form));
    setTimeout(() => email.focus(), 30);
  }
  async function enter(session) {
    if (!session) return screenLogin();
    let member = false;
    try { member = await store.isMember(session.user.id); } catch (e) { member = false; }
    if (!member) { await store.signOut(); return screenLogin('Tu cuenta no tiene acceso. Pide a un administrador que te agregue.'); }
    S.user = session.user;
    $('#topUser').textContent = session.user.email || 'Sesión activa';
    $('#logoutBtn').hidden = false;
    armInactivity();
    await refresh();
  }
  async function logout(msg) {
    try { await store.signOut(); } catch (e) { /* noop */ }
    Object.assign(S, { user: null, clientes: [], pagos: [] });
    $('#topUser').textContent = 'Acceso restringido';
    $('#logoutBtn').hidden = true;
    closeSheet(); screenLogin(msg);
  }
  $('#logoutBtn').addEventListener('click', () => logout());
  let idleT;
  function armInactivity() {
    const reset = () => { clearTimeout(idleT); if (S.user) idleT = setTimeout(() => logout('Cerramos tu sesión por inactividad. Vuelve a entrar.'), INACTIVITY_MS); };
    ['pointerdown', 'keydown', 'scroll'].forEach(ev => window.addEventListener(ev, reset, { passive: true }));
    reset();
  }

  async function refresh() {
    try { await load(); } catch (e) { console.error(e); toast('No se pudieron cargar los clientes'); }
    render();
  }

  /* ---------------- Navegación (lista ↔ ficha) ---------------- */
  const qid = () => new URLSearchParams(location.search).get('id');
  function go(id) {
    const q = new URLSearchParams(location.search);
    if (id) q.set('id', id); else q.delete('id');
    const s = q.toString().replace(/=(&|$)/g, '$1');
    history.pushState(null, '', location.pathname + (s ? '?' + s : ''));
    render(); window.scrollTo(0, 0);
  }
  window.addEventListener('popstate', () => { if (S.user) render(); });

  function render() {
    if (!S.user) return;
    app.innerHTML = '';
    const id = qid();
    const c = id && S.clientes.find(x => x.id === id);
    if (c) viewFicha(c); else viewLista();
  }

  function avisoSQL() {
    return S.faltaSQL ? h('div', { class: 'cli-aviso' }, h('b', null, 'Falta un paso para guardar contacto, etapa y seguimiento.'),
      h('span', null, ' Corre el archivo supabase/clientes.sql en Supabase (SQL Editor). Mientras tanto puedes ver y editar lo básico.')) : null;
  }

  /* =====================================================================
     LISTA
     ===================================================================== */
  function viewLista() {
    const mes = mesActual();
    const cuentaMes = S.pagos.filter(p => p.mes === mes);
    const porCobrarMes = cuentaMes.reduce((s, p) => s + Math.max(0, Number(p.valor) - pagado(p)), 0);
    const cuenta = k => S.clientes.filter(c => etapaDe(c) === k).length;

    app.append(h('div', { class: 'cli-head' },
      h('div', null, h('p', { class: 'eyebrow' }, 'Clientes'), h('h1', { class: 'q' }, 'Tus clientes'),
        h('p', { class: 'help' }, 'Contacto, etapa, cobros y guiones de cada cliente en un solo lugar.')),
      h('button', { type: 'button', class: 'btn primary', onclick: () => openEditor() }, icon('mas'), 'Nuevo cliente')));
    const aviso = avisoSQL(); if (aviso) app.append(aviso);

    app.append(h('div', { class: 'cli-stats' },
      stat('Activos', cuenta('activo'), 'verde'),
      stat('Prospectos', cuenta('prospecto'), 'violeta'),
      stat('Por cobrar en ' + MESES[Number(mes.slice(5, 7)) - 1].toLowerCase(), money(porCobrarMes), 'naranja'),
      stat('Clientes', S.clientes.length, 'azul')));

    const search = h('input', { class: 'fin-search cli-search', type: 'search', placeholder: 'Buscar por nombre, contacto o ciudad', 'aria-label': 'Buscar cliente', oninput: e => { S.buscar = e.target.value; drawList(); } });
    search.value = S.buscar;
    const filtros = h('div', { class: 'seg cli-seg', role: 'group', 'aria-label': 'Filtrar por etapa' }, [['todos', 'Todos'], ...Object.entries(ETAPAS).map(([k, v]) => [k, v.label])].map(([k, l]) =>
      h('button', { type: 'button', 'aria-pressed': S.filtro === k ? 'true' : 'false', onclick: () => { S.filtro = k; render(); } }, l)));
    app.append(h('div', { class: 'cli-tools' }, h('div', { class: 'cli-search-w' }, icon('buscar', 'fin-ico cli-search-ico'), search), filtros));

    const list = h('div', { class: 'cli-list' });
    app.append(list);
    function drawList() {
      list.innerHTML = '';
      const q = norm(S.buscar);
      const rows = S.clientes.filter(c => (S.filtro === 'todos' || etapaDe(c) === S.filtro) &&
        (!q || [c.nombre, c.contacto, c.ciudad, c.correo].some(v => norm(v).includes(q))));
      if (!S.clientes.length) { list.append(h('div', { class: 'block cli-empty' }, h('h3', null, 'Aún no hay clientes'), h('p', { class: 'help' }, 'Crea el primero con «Nuevo cliente». También aparecen aquí los clientes que ya tienes en Finanzas.'))); return; }
      if (!rows.length) { list.append(h('div', { class: 'block cli-empty' }, h('h3', null, 'Nada coincide'), h('p', { class: 'help' }, 'Prueba con otro nombre o cambia el filtro.'))); return; }
      rows.forEach(c => {
        const k = cuentaDe(c), e = etapaDe(c);
        const sub = [c.contacto, c.ciudad].filter(Boolean).join(' · ') || (CAT[c.categoria] || CAT.servicio).label;
        list.append(h('button', { type: 'button', class: 'cli-row', onclick: () => go(c.id) },
          ini(c, 40),
          h('span', { class: 'cli-row-n' }, h('b', null, c.nombre), h('small', null, sub)),
          h('span', { class: 'cli-row-e' }, etapaPill(e)),
          h('span', { class: 'cli-row-v' }, h('small', null, 'Valor'), h('b', null, money(c.valor))),
          h('span', { class: 'cli-row-d' + (k.porCobrar ? ' debe' : '') }, h('small', null, 'Por cobrar'), h('b', null, k.porCobrar ? money(k.porCobrar) : 'Al día')),
          icon('flecha', 'fin-ico cli-row-go')));
      });
    }
    drawList();
  }
  function stat(label, value, color) {
    return h('div', { class: 'cli-stat', style: pv(color) }, h('small', null, label), h('b', null, value));
  }

  /* =====================================================================
     FICHA
     ===================================================================== */
  function viewFicha(c) {
    const e = etapaDe(c), k = cuentaDe(c), g = guionesDe(c);
    const tel = String(c.telefono || '').replace(/[^\d+]/g, '');
    const wa = tel ? 'https://wa.me/' + (tel.startsWith('+') ? tel.slice(1) : (tel.length === 10 ? '57' + tel : tel)) : null;
    const ig = c.instagram ? 'https://instagram.com/' + String(c.instagram).replace(/^@/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//, '') : null;

    app.append(h('button', { type: 'button', class: 'gui-back', onclick: () => go(null) }, '‹ Clientes'));
    const aviso = avisoSQL(); if (aviso) app.append(aviso);

    app.append(h('section', { class: 'cli-hero' },
      ini(c, 64),
      h('div', { class: 'cli-hero-t' },
        h('div', { class: 'cli-hero-tags' }, etapaPill(e), catChip(c.categoria)),
        h('h1', { class: 'q' }, c.nombre),
        h('p', { class: 'help' }, [c.contacto, c.ciudad].filter(Boolean).join(' · ') || 'Sin datos de contacto todavía')),
      h('button', { type: 'button', class: 'btn', onclick: () => openEditor(c) }, icon('lapiz'), 'Editar')));

    // Acciones rápidas
    const act = (ic, label, attrs) => h(attrs.href ? 'a' : 'button', Object.assign({ class: 'cli-act' + (attrs.off ? ' off' : '') }, attrs.href ? { href: attrs.href, target: attrs.blank ? '_blank' : null, rel: attrs.blank ? 'noopener' : null } : { type: 'button', onclick: attrs.onclick }), h('span', { class: 'cli-act-i' }, icon(ic)), h('small', null, label));
    app.append(h('nav', { class: 'cli-acts', 'aria-label': 'Acciones' },
      wa ? act('wa', 'WhatsApp', { href: wa, blank: true }) : null,
      tel ? act('tel', 'Llamar', { href: 'tel:' + tel }) : null,
      c.correo ? act('mail', 'Correo', { href: 'mailto:' + c.correo }) : null,
      act('doc', 'Cotizar', { onclick: () => handoff('brandgo-cliente-cotizar', { v: 1, nombre: c.nombre }, 'cotizador.html') }),
      act('cobro', 'Cobrar', { onclick: () => handoff('brandgo-cliente-cobro', { v: 1, nombre: c.nombre, tipoId: c.tipo_id || 'NIT', id: c.num_id || '', direccion: c.direccion || '', contacto: c.contacto || '' }, 'cuenta-de-cobro.html') }),
      act('pago', 'Registrar pago', { onclick: () => handoff('brandgo-handoff-pago', { v: 1, cliente_id: c.id }, 'finanzas.html' + (isDemo ? '?demo' : '')) }),
      act('video', 'Guiones', { href: g.cuenta ? 'guiones.html?cuenta=' + g.cuenta.id + (isDemo ? '&demo' : '') : 'guiones.html' + (isDemo ? '?demo' : '') })));

    const grid = h('div', { class: 'cli-grid' });
    app.append(grid);

    // Columna izquierda: datos y seguimiento
    const dato = (label, value, href) => value ? h('div', { class: 'cli-dato' }, h('small', null, label), href ? h('a', { href, target: href.startsWith('http') ? '_blank' : null, rel: 'noopener' }, value) : h('span', null, value)) : null;
    const datos = [
      dato('Contacto', c.contacto),
      dato('Teléfono', c.telefono, tel ? 'tel:' + tel : null),
      dato('Correo', c.correo, c.correo ? 'mailto:' + c.correo : null),
      dato('Ciudad', c.ciudad),
      dato('Instagram', c.instagram ? '@' + String(c.instagram).replace(/^@/, '') : null, ig),
      dato('Documento', c.num_id ? (c.tipo_id || 'NIT') + ' ' + c.num_id : null),
      dato('Dirección', c.direccion),
      dato('Plan', c.plan),
      dato('Día de pago', c.dia_pago ? 'Día ' + c.dia_pago + ' de cada mes' : null),
      dato('Valor que representa', money(c.valor)),
      dato('Nota', c.notas)
    ].filter(Boolean);
    const left = h('div', { class: 'cli-col' },
      h('section', { class: 'block cli-card' }, h('div', { class: 'cli-card-h' }, h('h2', null, 'Datos'), h('button', { type: 'button', class: 'btn small ghost', onclick: () => openEditor(c) }, 'Editar')),
        h('div', { class: 'cli-datos' }, datos)),
      seguimiento(c));

    // Columna derecha: cuenta, cobros y guiones
    const cobros = k.pagos.slice(0, 12);
    const right = h('div', { class: 'cli-col' },
      h('section', { class: 'cli-money' },
        stat('Facturado', money(k.facturado), 'azul'),
        stat('Recibido', money(k.recibido), 'verde'),
        stat('Por cobrar', money(k.porCobrar), k.porCobrar ? 'naranja' : 'verde')),
      h('section', { class: 'block cli-card' }, h('div', { class: 'cli-card-h' }, h('h2', null, 'Cobros'), h('small', { class: 'fin-muted' }, k.ultimo ? 'Último pago: ' + dateShort(k.ultimo) : 'Sin pagos registrados')),
        cobros.length ? h('div', { class: 'cli-lines' }, cobros.map(p => h('div', { class: 'cli-line' },
          h('span', { class: 'cli-line-t' }, h('b', null, monthLabel(p.mes)), h('small', null, [p.concepto, ...(p.cuentas || []).map(x => x.numero)].filter(Boolean).join(' · ') || (CAT[p.categoria] || CAT.servicio).label)),
          h('span', { class: 'cli-line-v' }, h('b', null, money(p.valor)), estadoChip(estado(p))))))
          : h('p', { class: 'help cli-none' }, 'Todavía no hay cobros para este cliente. Usa «Registrar pago».')),
      h('section', { class: 'block cli-card' }, h('div', { class: 'cli-card-h' }, h('h2', null, 'Guiones'), g.cuenta ? h('a', { class: 'btn small ghost', href: 'guiones.html?cuenta=' + g.cuenta.id + (isDemo ? '&demo' : '') }, 'Abrir') : null),
        g.guiones.length ? h('div', { class: 'cli-lines' }, g.guiones.slice(0, 6).map(x => h('a', { class: 'cli-line link', href: 'guiones.html?g=' + x.id + (isDemo ? '&demo' : '') },
          h('span', { class: 'cli-line-t' }, h('b', null, x.titulo), h('small', null, 'Editado ' + dateShort(x.updated_at))), icon('flecha', 'fin-ico cli-row-go'))))
          : h('p', { class: 'help cli-none' }, g.cuenta ? 'Esta cuenta aún no tiene guiones.' : 'No hay una cuenta de guiones con este nombre. Créala en Guiones con el mismo nombre y aparecerá aquí.')));
    grid.append(left, right);
  }

  function seguimiento(c) {
    const notas = Array.isArray(c.seguimiento) ? c.seguimiento.slice().sort((a, b) => (b.fecha || '').localeCompare(a.fecha || '') || (b.id || '').localeCompare(a.id || '')) : [];
    const ta = h('textarea', { class: 'area cli-nota-in', rows: 2, placeholder: 'Escribe una nota: llamada, reunión, acuerdo…', 'aria-label': 'Nueva nota' });
    const add = h('button', { type: 'button', class: 'btn primary small', onclick: async () => {
      const t = ta.value.trim(); if (!t) { ta.focus(); return; }
      if (S.faltaSQL) { toast('Corre supabase/clientes.sql para guardar notas'); return; }
      add.disabled = true;
      const nueva = { id: Date.now().toString(36), fecha: todayISO(), texto: t.slice(0, 1000), autor: S.user.email || '' };
      try { await store.update(c.id, { seguimiento: [...(c.seguimiento || []), nueva] }); toast('Nota guardada'); await refresh(); }
      catch (e) { console.error(e); toast('No se pudo guardar la nota'); add.disabled = false; }
    } }, 'Agregar nota');
    const borrar = async n => {
      try { await store.update(c.id, { seguimiento: (c.seguimiento || []).filter(x => x.id !== n.id) }); toast('Nota eliminada'); await refresh(); }
      catch (e) { toast('No se pudo eliminar'); }
    };
    return h('section', { class: 'block cli-card' },
      h('div', { class: 'cli-card-h' }, h('h2', null, 'Seguimiento'), h('small', { class: 'fin-muted' }, notas.length ? notas.length + (notas.length === 1 ? ' nota' : ' notas') : '')),
      h('div', { class: 'cli-nota-new' }, ta, add),
      notas.length ? h('ol', { class: 'cli-notas' }, notas.map(n => h('li', null,
        h('span', { class: 'cli-nota-dot' }),
        h('div', null, h('small', null, dateShort(n.fecha) + (n.autor ? ' · ' + n.autor.split('@')[0] : '')), h('p', null, n.texto)),
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Eliminar nota', title: 'Eliminar nota', onclick: () => borrar(n) }, '✕'))))
        : h('p', { class: 'help cli-none' }, 'Anota aquí cada llamada, reunión o acuerdo con el cliente.'));
  }

  function handoff(key, payload, url) {
    try { sessionStorage.setItem(key, JSON.stringify(payload)); } catch (e) { /* sigue sin datos */ }
    location.href = url;
  }

  /* =====================================================================
     HOJA: crear / editar cliente
     ===================================================================== */
  let sheetEl = null;
  function openSheet(title, sub, content, actions) {
    closeSheet();
    const card = h('div', { class: 'fin-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': title, style: pv('violeta') },
      h('div', { class: 'fin-sheet-h' }, h('div', null, h('h2', null, title), sub ? h('p', { class: 'help' }, sub) : null),
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Cerrar', onclick: closeSheet }, '✕')),
      h('div', { class: 'fin-sheet-b' }, content),
      h('div', { class: 'fin-sheet-f' }, actions));
    sheetEl = h('div', { class: 'fin-overlay', onclick: e => { if (e.target === sheetEl) closeSheet(); } }, card);
    document.body.append(sheetEl);
    document.body.style.overflow = 'hidden';
    const first = card.querySelector('input'); if (first) setTimeout(() => first.focus(), 40);
  }
  function closeSheet() { if (sheetEl) { sheetEl.remove(); sheetEl = null; document.body.style.overflow = ''; } }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

  function openEditor(c) {
    const edit = !!c;
    const f = Object.assign({ nombre: '', categoria: 'mensual', valor: 0, dia_pago: '', notas: '', etapa: c ? etapaDe(c) : 'prospecto', tipo_id: 'NIT' }, c || {});
    if (c) f.etapa = etapaDe(c);
    const err = h('div', { class: 'fin-err', role: 'alert' });
    const inp = (key, id, attrs) => { const el = h('input', Object.assign({ class: 'field', id, oninput: e => { f[key] = e.target.value; } }, attrs || {})); el.value = f[key] == null ? '' : f[key]; return el; };
    const lbl = (text, id, el, opt) => h('div', null, h('label', { class: 'label', for: id }, text, opt ? h('span', { class: 'fin-muted' }, ' · opcional') : null), el);
    const picker = (map, key) => h('div', { class: 'fin-cats', role: 'radiogroup' }, Object.entries(map).map(([k, v]) =>
      h('button', { type: 'button', role: 'radio', 'aria-checked': f[key] === k ? 'true' : 'false', class: 'fin-cat', style: pv(v.color), onclick: ev => { f[key] = k; ev.currentTarget.parentNode.querySelectorAll('.fin-cat').forEach(b => b.setAttribute('aria-checked', b === ev.currentTarget ? 'true' : 'false')); } }, v.abbr ? h('b', null, v.abbr) : null, v.label)));
    const valor = inp('valor', 'ce-valor', { inputmode: 'numeric', placeholder: '0', oninput: e => { f.valor = num(e.target.value); e.target.value = f.valor ? fmtMoney(f.valor) : ''; } });
    valor.value = f.valor ? fmtMoney(f.valor) : '';
    const sinSQL = S.faltaSQL;

    const content = h('div', { class: 'stack' },
      lbl('Nombre del cliente o marca', 'ce-nombre', inp('nombre', 'ce-nombre', { placeholder: 'Ej. Florentino', class: 'field big' })),
      sinSQL ? null : h('div', null, h('span', { class: 'label' }, 'Etapa'), picker(ETAPAS, 'etapa')),
      h('div', null, h('span', { class: 'label' }, 'Tipo de cliente'), picker(CAT, 'categoria')),
      h('div', { class: 'grid2' }, lbl('Valor que representa', 'ce-valor', h('div', { class: 'money small' }, h('span', null, '$'), valor, h('span', { style: { fontSize: '15px', fontWeight: 700 } }, 'COP'))),
        lbl('Día de pago', 'ce-dia', inp('dia_pago', 'ce-dia', { type: 'number', min: 1, max: 31, placeholder: 'Ej. 15' }), true)),
      sinSQL ? null : h('div', { class: 'fin-subhead' }, 'Contacto'),
      sinSQL ? null : h('div', { class: 'grid2' }, lbl('Persona de contacto', 'ce-contacto', inp('contacto', 'ce-contacto', { placeholder: 'Ej. Valentina Gómez', autocomplete: 'off' }), true),
        lbl('Ciudad', 'ce-ciudad', inp('ciudad', 'ce-ciudad', { placeholder: 'Ej. Medellín' }), true)),
      sinSQL ? null : h('div', { class: 'grid2' }, lbl('Teléfono o WhatsApp', 'ce-tel', inp('telefono', 'ce-tel', { type: 'tel', placeholder: 'Ej. 300 123 4567' }), true),
        lbl('Correo', 'ce-correo', inp('correo', 'ce-correo', { type: 'email', placeholder: 'nombre@empresa.com' }), true)),
      sinSQL ? null : lbl('Instagram', 'ce-ig', inp('instagram', 'ce-ig', { placeholder: '@marca' }), true),
      h('div', { class: 'fin-subhead' }, 'Para la cuenta de cobro'),
      h('div', null, h('span', { class: 'label' }, 'Tipo de documento'), picker({ NIT: { label: 'NIT', color: 'azul' }, 'C.C.': { label: 'C.C.', color: 'azul' }, 'C.E.': { label: 'C.E.', color: 'azul' } }, 'tipo_id')),
      h('div', { class: 'grid2' }, lbl('Número de documento', 'ce-numid', inp('num_id', 'ce-numid', { placeholder: 'Ej. 900.123.456-7' }), true),
        lbl('Plan que tiene', 'ce-plan', inp('plan', 'ce-plan', { placeholder: 'Ej. Plan Crecimiento' }), true)),
      lbl('Dirección', 'ce-dir', inp('direccion', 'ce-dir', { placeholder: 'Dirección del cliente' }), true),
      lbl('Nota', 'ce-notas', inp('notas', 'ce-notas', { placeholder: 'Ej. Paga 50% al inicio y 50% a los 15 días' }), true),
      err);

    const save = h('button', { type: 'button', class: 'btn primary huge', onclick: async () => {
      if (!String(f.nombre).trim()) { err.textContent = 'Escribe el nombre del cliente.'; return; }
      save.disabled = true; save.textContent = 'Guardando…';
      const t = v => { const s = String(v == null ? '' : v).trim(); return s || null; };
      const row = { nombre: f.nombre.trim(), categoria: f.categoria, valor: f.valor || 0, dia_pago: f.dia_pago ? Number(f.dia_pago) : null, notas: t(f.notas) };
      ['num_id', 'direccion', 'plan'].forEach(k => { const v = t(f[k]); if (v || (c && c[k])) row[k] = v; });
      if (row.num_id || (c && c.tipo_id)) row.tipo_id = f.tipo_id || 'NIT';
      if (!sinSQL) {
        Object.assign(row, { contacto: t(f.contacto), telefono: t(f.telefono), correo: t(f.correo), ciudad: t(f.ciudad), instagram: t(f.instagram), etapa: f.etapa });
        row.activo = f.etapa === 'activo';
      }
      try {
        let r;
        try { r = edit ? await store.update(c.id, row) : await store.insert(row); }
        catch (x) {
          // La base aún no tiene las columnas nuevas: guarda lo básico y avisa
          if (!/column|schema cache/i.test(x.message || '')) throw x;
          EXTRA.forEach(k => delete row[k]); delete row.activo;
          r = edit ? await store.update(c.id, row) : await store.insert(row);
          S.faltaSQL = true;
        }
        closeSheet(); toast(edit ? 'Cliente actualizado' : 'Cliente creado');
        await refresh();
        if (!edit && r && r.id) go(r.id);
      } catch (x) { console.error(x); err.textContent = 'No se pudo guardar. Revisa tu conexión.'; save.disabled = false; save.textContent = edit ? 'Guardar cambios' : 'Crear cliente'; }
    } }, edit ? 'Guardar cambios' : 'Crear cliente');
    openSheet(edit ? 'Editar cliente' : 'Nuevo cliente', 'Es el mismo cliente que ves en Finanzas.', content, [h('button', { type: 'button', class: 'btn', onclick: closeSheet }, 'Cancelar'), save]);
  }

  /* ---------------- Arranque ---------------- */
  document.getElementById('brandLogo').src = A.logo;
  (async function boot() {
    if (!store) return screenSetup();
    let s = null;
    try { s = await store.session(); } catch (e) { s = null; }
    enter(s);
  })();
})();
