/* Clientes — Brandgo
   Módulo que se dibuja dentro de la pestaña «Clientes» de Finanzas (finanzas.js lo llama con
   BGClientes.view(body, ctx)). Dos vistas: tablero (kanban por etapa, se arrastra la tarjeta para
   cambiarla de etapa) y lista con búsqueda; y la ficha de cada cliente con contacto, seguimiento,
   cobros y guiones. Desde un cliente se arma la cuenta de cobro eligiendo los servicios.
   Usa la tabla `clientes` y la sesión de Finanzas.
   Contacto, etapa y seguimiento requieren correr supabase/clientes.sql una vez. */
(function () {
  'use strict';
  const { PALETTES, h, fmtMoney, toast } = window.BG;

  /* ---------------- Catálogos ---------------- */
  const CAT = {
    mensual:  { label: 'Marketing mensual', abbr: 'MM', color: 'azul' },
    campana:  { label: 'Campaña', abbr: 'CP', color: 'rosa' },
    servicio: { label: 'Servicio', abbr: 'SV', color: 'naranja' }
  };
  // En orden del embudo. col/hint: el título y la ayuda de su columna en el tablero.
  const ETAPAS = {
    prospecto: { label: 'Prospecto', color: 'violeta', hint: 'Primer contacto' },
    propuesta: { label: 'Propuesta', color: 'azul', hint: 'Cotización enviada' },
    cierre:    { label: 'Por cerrar', color: 'naranja', hint: 'A punto de cerrar' },
    activo:    { label: 'Activo', col: 'Cerrado', color: 'verde', hint: 'Ya es cliente' },
    pausado:   { label: 'Pausado', color: 'amarillo', hint: 'Sin trabajo por ahora' },
    perdido:   { label: 'Perdido', color: 'rosa', hint: 'No se cerró' }
  };
  const EMBUDO = ['prospecto', 'propuesta', 'cierre'];
  // Tipos de servicio de la cuenta de cobro (los mismos de cobro.js) y el que toca según el tipo de cliente
  const SERV = {
    marketing:  { label: 'Marketing mensual', color: 'azul' },
    campana:    { label: 'Campaña', color: 'rosa' },
    diseno:     { label: 'Diseño', color: 'verde' },
    produccion: { label: 'Producción', color: 'naranja' },
    otro:       { label: 'Otro', color: 'violeta' }
  };
  const SERV_DE = { mensual: 'marketing', campana: 'campana', servicio: 'otro' };
  const EXTRA = ['contacto', 'telefono', 'correo', 'ciudad', 'instagram', 'etapa', 'seguimiento', 'servicios'];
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

  /* ---------------- Contexto que entrega Finanzas ---------------- */
  // ctx: { clientes, pagos, store, user, isDemo, refresh(), rerender(), openPago(pre), openSheet(), closeSheet() }
  let X = null;
  const S = { get clientes() { return X.clientes; }, get pagos() { return X.pagos; }, get user() { return X.user; }, cuentas: [], guiones: [], faltaSQL: false, filtro: 'todos', buscar: '', vista: leerVista() };
  function leerVista() { try { return localStorage.getItem('brandgo-clientes-vista') === 'lista' ? 'lista' : 'tablero'; } catch (e) { return 'tablero'; } }
  function ponerVista(v) { S.vista = v; try { localStorage.setItem('brandgo-clientes-vista', v); } catch (e) { /* sin almacenamiento */ } }
  const isDemo = () => X.isDemo;
  let guionesP = null;
  function cargarGuiones() {
    if (guionesP) return guionesP;
    guionesP = (async () => {
      if (X.isDemo) return { cuentas: [{ id: 'c-demo', nombre: 'Florentino', color: 'azul' }], guiones: [{ id: 'g-demo', cuenta_id: 'c-demo', titulo: 'Disciplina, el lujo de cuidarte', updated_at: new Date().toISOString() }] };
      try {
        const sb = window.BGSesion && window.BGSesion.cliente(); if (!sb) return { cuentas: [], guiones: [] };
        const [c, g] = await Promise.all([sb.from('guion_cuentas').select('id,nombre,color').eq('archivada', false), sb.from('guiones').select('id,cuenta_id,titulo,updated_at').eq('archivado', false).order('updated_at', { ascending: false })]);
        return { cuentas: c.data || [], guiones: g.data || [] };
      } catch (e) { return { cuentas: [], guiones: [] }; }
    })().then(r => { S.cuentas = r.cuentas; S.guiones = r.guiones; return r; });
    return guionesP;
  }
  const upd = (id, patch) => X.store.update('clientes', id, patch);
  const ins = row => X.store.insert('clientes', row);
  async function refresh() { await X.refresh(); }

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
    tablero: '<rect x="3.5" y="4.5" width="5" height="15" rx="1.6"/><rect x="9.5" y="4.5" width="5" height="10" rx="1.6"/><rect x="15.5" y="4.5" width="5" height="12.5" rx="1.6"/>',
    lista: '<path d="M8.5 6.5h11M8.5 12h11M8.5 17.5h11"/><circle cx="4.8" cy="6.5" r=".9" fill="currentColor"/><circle cx="4.8" cy="12" r=".9" fill="currentColor"/><circle cx="4.8" cy="17.5" r=".9" fill="currentColor"/>',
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

  /* ---------------- Navegación (lista ↔ ficha) dentro de la pestaña ---------------- */
  const qid = () => new URLSearchParams(location.search).get('cliente');
  function go(id) {
    const q = new URLSearchParams(location.search);
    q.set('tab', 'clientes');
    if (id) q.set('cliente', id); else q.delete('cliente');
    history.pushState(null, '', location.pathname + '?' + q.toString().replace(/=(&|$)/g, '$1'));
    X.rerender(); window.scrollTo(0, 0);
  }

  function view(body, ctx) {
    X = ctx;
    S.faltaSQL = !X.isDemo && X.clientes.length > 0 && !('etapa' in X.clientes[0]);
    const root = h('div', { class: 'cli' });
    body.append(root);
    const id = qid();
    const c = id && X.clientes.find(x => x.id === id);
    const app = root;
    if (c) viewFicha(c, app); else viewLista(app);
    if (!S.cuentas.length && !S.guiones.length) cargarGuiones().then(() => { if (c && root.isConnected) { root.innerHTML = ''; viewFicha(c, root); } });
  }
  window.BGClientes = { view, reset() { guionesP = null; }, nuevo: () => openEditor() };

  function avisoSQL() {
    return S.faltaSQL ? h('div', { class: 'cli-aviso' }, h('b', null, 'Falta un paso para guardar contacto, etapa y seguimiento.'),
      h('span', null, ' Corre el archivo supabase/clientes.sql en Supabase (SQL Editor). Mientras tanto puedes ver y editar lo básico.')) : null;
  }

  /* =====================================================================
     LISTA
     ===================================================================== */
  function viewLista(app) {
    const mes = mesActual();
    const cuentaMes = S.pagos.filter(p => p.mes === mes);
    const porCobrarMes = cuentaMes.reduce((s, p) => s + Math.max(0, Number(p.valor) - pagado(p)), 0);
    const cuenta = k => S.clientes.filter(c => etapaDe(c) === k).length;

    app.append(h('div', { class: 'fin-tools cli-head' }, h('h2', { class: 'fin-h2' }, 'Clientes'),
      h('button', { type: 'button', class: 'btn primary', onclick: () => openEditor() }, icon('mas'), 'Nuevo cliente')));
    const aviso = avisoSQL(); if (aviso) app.append(aviso);

    const enJuego = S.clientes.filter(c => EMBUDO.includes(etapaDe(c))).reduce((s, c) => s + (Number(c.valor) || 0), 0);
    app.append(h('div', { class: 'cli-stats' },
      stat('Activos', cuenta('activo'), 'verde'),
      stat('En proceso', EMBUDO.reduce((s, k) => s + cuenta(k), 0), 'violeta'),
      stat('Valor en proceso', money(enJuego), 'azul'),
      stat('Por cobrar en ' + MESES[Number(mes.slice(5, 7)) - 1].toLowerCase(), money(porCobrarMes), 'naranja')));

    const search = h('input', { class: 'fin-search cli-search', type: 'search', placeholder: 'Buscar por nombre, contacto o ciudad', 'aria-label': 'Buscar cliente', oninput: e => { S.buscar = e.target.value; drawList(); } });
    search.value = S.buscar;
    const filtros = h('div', { class: 'seg cli-seg', role: 'group', 'aria-label': 'Filtrar por etapa' }, [['todos', 'Todos'], ...Object.entries(ETAPAS).map(([k, v]) => [k, v.label])].map(([k, l]) =>
      h('button', { type: 'button', 'aria-pressed': S.filtro === k ? 'true' : 'false', onclick: () => { S.filtro = k; X.rerender(); } }, l)));
    const vistas = h('div', { class: 'seg cli-vista', role: 'group', 'aria-label': 'Vista' }, [['tablero', 'Tablero'], ['lista', 'Lista']].map(([k, l]) =>
      h('button', { type: 'button', 'aria-pressed': S.vista === k ? 'true' : 'false', onclick: () => { if (S.vista !== k) { ponerVista(k); X.rerender(); } } }, icon(k === 'tablero' ? 'tablero' : 'lista'), l)));
    app.append(h('div', { class: 'cli-tools' }, vistas, h('div', { class: 'cli-search-w' }, icon('buscar', 'fin-ico cli-search-ico'), search), S.vista === 'lista' ? filtros : null));

    const list = h('div', { class: S.vista === 'tablero' ? 'cli-board-w' : 'cli-list' });
    app.append(list);
    function drawList() {
      list.innerHTML = '';
      if (S.vista === 'tablero') { tablero(list); return; }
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
  function viewFicha(c, app) {
    const e = etapaDe(c), k = cuentaDe(c), g = guionesDe(c);
    const tel = String(c.telefono || '').replace(/[^\d+]/g, '');
    const wa = tel ? 'https://wa.me/' + (tel.startsWith('+') ? tel.slice(1) : (tel.length === 10 ? '57' + tel : tel)) : null;
    const ig = c.instagram ? 'https://instagram.com/' + String(c.instagram).replace(/^@/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//, '') : null;

    app.append(h('button', { type: 'button', class: 'gui-back', onclick: () => go(null) }, '‹ Clientes'));
    const aviso = avisoSQL(); if (aviso) app.append(aviso);

    app.append(h('section', { class: 'cli-hero' },
      ini(c, 64),
      h('div', { class: 'cli-hero-t' },
        h('div', { class: 'cli-hero-tags' }, etapaPill(e), catChip(c.categoria), (Array.isArray(c.servicios) ? c.servicios : []).filter(x => SERV[x]).map(x => h('span', { class: 'cli-ktag', style: pv(SERV[x].color) }, SERV[x].label))),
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
      act('cobro', 'Cobrar', { onclick: () => openCobro(c) }),
      act('pago', 'Registrar pago', { onclick: () => X.openPago({ cliente_id: c.id }) }),
      act('video', 'Guiones', { href: g.cuenta ? 'guiones.html?cuenta=' + g.cuenta.id + (isDemo() ? '&demo' : '') : 'guiones.html' + (isDemo() ? '?demo' : '') })));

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
      h('section', { class: 'block cli-card' }, h('div', { class: 'cli-card-h' }, h('h2', null, 'Guiones'), g.cuenta ? h('a', { class: 'btn small ghost', href: 'guiones.html?cuenta=' + g.cuenta.id + (isDemo() ? '&demo' : '') }, 'Abrir') : null),
        g.guiones.length ? h('div', { class: 'cli-lines' }, g.guiones.slice(0, 6).map(x => h('a', { class: 'cli-line link', href: 'guiones.html?g=' + x.id + (isDemo() ? '&demo' : '') },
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
      try { await upd(c.id, { seguimiento: [...(c.seguimiento || []), nueva] }); toast('Nota guardada'); await refresh(); }
      catch (e) { console.error(e); toast('No se pudo guardar la nota'); add.disabled = false; }
    } }, 'Agregar nota');
    const borrar = async n => {
      try { await upd(c.id, { seguimiento: (c.seguimiento || []).filter(x => x.id !== n.id) }); toast('Nota eliminada'); await refresh(); }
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

  /* =====================================================================
     TABLERO (kanban por etapa)
     Se arrastra la tarjeta a otra columna para cambiar la etapa. Con el mouse arranca al moverla;
     con el dedo, al dejarla presionada un momento (así deslizar sigue moviendo el tablero).
     ===================================================================== */
  function tablero(wrap) {
    const q = norm(S.buscar);
    const visibles = S.clientes.filter(c => !q || [c.nombre, c.contacto, c.ciudad, c.correo].some(v => norm(v).includes(q)));
    const board = h('div', { class: 'cli-board', role: 'list', 'aria-label': 'Clientes por etapa' });
    const cols = {};
    Object.entries(ETAPAS).forEach(([k, e]) => {
      const count = h('span', { class: 'cli-colk-n' });
      const total = h('small', { class: 'cli-colk-v' });
      const body = h('div', { class: 'cli-colk-b' });
      const col = h('section', { class: 'cli-colk', 'data-etapa': k, style: pv(e.color), role: 'listitem', 'aria-label': e.col || e.label },
        h('header', { class: 'cli-colk-h' },
          h('div', { class: 'cli-colk-t' }, h('i'), h('b', null, e.col || e.label), count),
          h('div', { class: 'cli-colk-s' }, h('small', null, e.hint), total)),
        body);
      cols[k] = { col, body, count, total };
      board.append(col);
    });
    visibles.slice().sort((a, b) => (Number(b.valor) || 0) - (Number(a.valor) || 0) || a.nombre.localeCompare(b.nombre))
      .forEach(c => cols[etapaDe(c)].body.append(kcard(c)));
    const totales = () => Object.entries(cols).forEach(([k, x]) => {
      const cs = [...x.body.children].map(el => S.clientes.find(c => c.id === el.dataset.id)).filter(Boolean);
      x.count.textContent = cs.length;
      const v = cs.reduce((s, c) => s + (Number(c.valor) || 0), 0);
      x.total.textContent = v ? (EMBUDO.includes(k) ? '≈ ' : '') + money(v) : '';
      x.col.classList.toggle('vacia', !cs.length);
    });
    totales();
    if (!S.clientes.length) wrap.append(h('div', { class: 'block cli-empty' }, h('h3', null, 'Aún no hay clientes'), h('p', { class: 'help' }, 'Crea el primero con «Nuevo cliente» y aparecerá en su columna.')));
    wrap.append(board);
    if (!S.clientes.length) return;
    wrap.prepend(h('p', { class: 'help cli-board-help' }, 'Arrastra cada cliente a su etapa. En el celular, déjalo presionado y luego muévelo.'));
    arrastre(board, cols, totales);
  }

  // Notas abiertas en el tablero (sobreviven a que la tarjeta se vuelva a dibujar)
  const notasAbiertas = new Set();
  const notasDe = c => Array.isArray(c.seguimiento) ? c.seguimiento.slice().sort((a, b) => (b.fecha || '').localeCompare(a.fecha || '') || (b.id || '').localeCompare(a.id || '')) : [];

  /* Tarjeta del tablero: quién es → qué se le cotiza → cuánto vale → lo que toca hacer.
     Las notas se abren dentro de la tarjeta, sin salir del tablero. */
  function kcard(c) {
    const e = etapaDe(c), k = cuentaDe(c);
    const notas = notasDe(c);
    const abierta = notasAbiertas.has(c.id);
    const sub = [c.contacto, c.ciudad].filter(Boolean).join(' · ') || (CAT[c.categoria] || CAT.servicio).label;
    const servs = (Array.isArray(c.servicios) ? c.servicios : []).filter(x => SERV[x]);
    const tags = servs.length ? servs.map(x => h('span', { class: 'cli-ktag', style: pv(SERV[x].color) }, SERV[x].label))
      : [h('span', { class: 'cli-ktag', style: pv((CAT[c.categoria] || CAT.servicio).color) }, (CAT[c.categoria] || CAT.servicio).label)];
    const notasBtn = h('button', { type: 'button', class: 'cli-knotas-btn', 'aria-expanded': String(abierta), 'aria-label': (notas.length ? notas.length + ' notas' : 'Sin notas') + ' · ' + (abierta ? 'ocultar' : 'ver'),
      title: abierta ? 'Ocultar notas' : 'Ver notas',
      onclick: () => { if (abierta) notasAbiertas.delete(c.id); else notasAbiertas.add(c.id); card.replaceWith(kcard(c)); } },
      icon('nota'), notas.length ? h('span', null, notas.length) : null);

    let panel = null;
    if (abierta) {
      const ta = h('input', { class: 'cli-knota-in', placeholder: 'Escribe una nota y Enter', 'aria-label': 'Nueva nota para ' + c.nombre, maxlength: 1000,
        onkeydown: ev => { if (ev.key === 'Enter') { ev.preventDefault(); guardar(); } } });
      const guardar = async () => {
        const t = ta.value.trim(); if (!t) { ta.focus(); return; }
        if (S.faltaSQL) { toast('Corre supabase/clientes.sql para guardar notas'); return; }
        ta.disabled = true;
        const nueva = { id: Date.now().toString(36), fecha: todayISO(), texto: t.slice(0, 1000), autor: S.user.email || '' };
        try {
          const r = await upd(c.id, { seguimiento: [...(c.seguimiento || []), nueva] });
          Object.assign(c, r && r.id ? r : { seguimiento: [...(c.seguimiento || []), nueva] });
          const n = kcard(c); card.replaceWith(n); const i = n.querySelector('.cli-knota-in'); if (i) i.focus();
        } catch (x) { console.error(x); toast('No se pudo guardar la nota'); ta.disabled = false; }
      };
      panel = h('div', { class: 'cli-knotas' },
        notas.length ? h('ol', null, notas.slice(0, 4).map(n => h('li', null, h('small', null, dateShort(n.fecha) + (n.autor ? ' · ' + n.autor.split('@')[0] : '')), h('p', null, n.texto))))
          : h('p', { class: 'cli-knotas-vacio' }, 'Aún no hay notas.'),
        notas.length > 4 ? h('button', { type: 'button', class: 'cli-knotas-mas', onclick: () => go(c.id) }, 'Ver las ' + notas.length + ' notas en la ficha') : null,
        h('div', { class: 'cli-knota-new' }, ta, h('button', { type: 'button', class: 'btn small primary', onclick: guardar }, 'Agregar')));
    }

    const card = h('div', { class: 'cli-kcard' + (abierta ? ' con-notas' : ''), tabindex: 0, role: 'button', 'data-id': c.id, 'aria-label': c.nombre + ' · ' + ETAPAS[e].label,
      onclick: ev => { if (ev.target.closest('button, input, .cli-knotas') || card.dataset.dragged) return; go(c.id); },
      onkeydown: ev => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target === card) { ev.preventDefault(); go(c.id); } } },
      h('div', { class: 'cli-kcard-t' }, ini(c, 32), h('span', { class: 'cli-kcard-n' }, h('b', null, c.nombre), h('small', null, sub)), notasBtn),
      h('div', { class: 'cli-ktags' }, tags),
      h('div', { class: 'cli-kcard-v' },
        h('span', { class: 'cli-kcard-m' }, h('small', null, EMBUDO.includes(e) ? 'Valor aprox.' : 'Valor'), h('b', null, money(c.valor))),
        k.porCobrar ? h('span', { class: 'cli-kcard-debe' }, h('small', null, 'Debe'), h('b', null, money(k.porCobrar))) : null),
      panel,
      e === 'cierre' ? h('button', { type: 'button', class: 'btn small primary cli-kcard-cc', onclick: () => openCobro(c) }, icon('cobro'), 'Generar cuenta de cobro') : null);
    return card;
  }

  /* Arrastre del tablero, pensado para ir a 60 fps:
     · El movimiento del puntero solo guarda la posición. Todo se dibuja una vez por cuadro, en
       requestAnimationFrame, aunque el mouse mande cientos de eventos por segundo.
     · En cada cuadro solo se escribe (transform de la copia flotante) y nunca se mide nada del
       DOM. Las medidas de las columnas se toman al empezar y solo se vuelven a tomar si el
       tablero o la página se desplazaron. Así se evita recalcular el diseño en cada cuadro.
     · Qué columna está debajo se calcula con esas medidas, no con elementFromPoint.
     · Al soltar, la copia vuela con transform hasta su lugar en la columna nueva. */
  let arrastreAC = null; // los oyentes de la ventana del tablero anterior se quitan al dibujar otro
  function arrastre(board, cols, totales) {
    if (arrastreAC) arrastreAC.abort();
    arrastreAC = new AbortController();
    const sig = { signal: arrastreAC.signal };
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let st = null, raf = 0;

    function medir() {
      st.bRect = board.getBoundingClientRect();
      st.rects = [...board.querySelectorAll('.cli-colk')].map(el => { const r = el.getBoundingClientRect(); return { el, l: r.left, r: r.right }; });
      st.sl = board.scrollLeft; st.sy = window.scrollY;
    }
    const colEn = x => { for (const c of st.rects) if (x >= c.l - 6 && x <= c.r + 6) return c.el; return null; };

    function start() {
      clearTimeout(st.timer);
      const r = st.card.getBoundingClientRect();
      st.on = true; st.dx = st.x0 - r.left; st.dy = st.y0 - r.top; st.w = r.width;
      const g = st.card.cloneNode(true);
      g.classList.add('cli-kghost');
      g.removeAttribute('tabindex');
      g.style.width = r.width + 'px';
      g.style.transform = 'translate3d(' + r.left + 'px,' + r.top + 'px,0)';
      document.body.append(g);
      st.ghost = g;
      st.card.classList.add('levantada');
      document.body.classList.add('cli-arrastrando');
      if (navigator.vibrate && st.type !== 'mouse') navigator.vibrate(12);
      medir();
      st.dirty = true;
      raf = requestAnimationFrame(frame);
      // la copia "se levanta" con una inclinación pequeña (clase aparte: solo transform y opacidad)
      requestAnimationFrame(() => { if (st && st.ghost === g) g.classList.add('arriba'); });
    }

    function frame() {
      if (!st || !st.on) return;
      // Desplazamiento automático cerca de los bordes (con la medida guardada del tablero)
      const b = st.bRect, edge = 64;
      let sx = 0, sy = 0;
      if (st.x < b.left + edge) sx = -Math.ceil((b.left + edge - st.x) / 5); else if (st.x > b.right - edge) sx = Math.ceil((st.x - (b.right - edge)) / 5);
      if (st.y < 90) sy = -10; else if (st.y > window.innerHeight - 100) sy = 10;
      if (sx) board.scrollLeft += sx;
      if (sy) window.scrollBy(0, sy);
      if (sx || sy) { st.medirPend = true; st.dirty = true; }
      if (st.dirty) {
        st.dirty = false;
        st.ghost.style.transform = 'translate3d(' + (st.x - st.dx) + 'px,' + (st.y - st.dy) + 'px,0) rotate(1.5deg)';
        if (st.medirPend) { st.medirPend = false; medir(); }
        const col = colEn(st.x);
        if (col !== st.over) { if (st.over) st.over.classList.remove('sobre'); st.over = col; if (col) col.classList.add('sobre'); }
      }
      raf = requestAnimationFrame(frame);
    }

    function soltar(s, to) {
      const g = s.ghost;
      // la tarjeta real (puede haberse vuelto a dibujar al guardar la etapa)
      const real = () => board.querySelector('.cli-kcard[data-id="' + s.id + '"]') || s.card;
      const limpiar = () => {
        g.remove();
        s.card.classList.remove('levantada', 'esperando');
        real().classList.remove('levantada', 'esperando');
        document.body.classList.remove('cli-arrastrando');
      };
      // Cae en su sitio: la copia vuela hasta donde queda la tarjeta y luego desaparece
      const destino = () => {
        if (reduce || !g.isConnected) { limpiar(); return; }
        const t = real();
        t.classList.add('esperando'); // el hueco queda vacío mientras la copia aterriza
        const r = t.getBoundingClientRect();
        g.classList.remove('arriba');
        g.classList.add('cayendo');
        g.style.transform = 'translate3d(' + r.left + 'px,' + r.top + 'px,0)';
        let hecho = false;
        const fin = () => { if (hecho) return; hecho = true; limpiar(); };
        g.addEventListener('transitionend', e => { if (e.propertyName === 'transform') fin(); });
        setTimeout(fin, 320);
      };
      if (to) { s.card.classList.add('levantada'); mover(s.c, to, s.card, cols, totales); }
      requestAnimationFrame(destino);
    }

    function end(drop) {
      if (!st) return;
      const s = st; st = null;
      clearTimeout(s.timer); cancelAnimationFrame(raf);
      if (!s.on) return;
      if (s.over) s.over.classList.remove('sobre');
      s.card.dataset.dragged = '1'; setTimeout(() => { delete s.card.dataset.dragged; }, 50);
      const to = drop && s.over && s.over.dataset.etapa;
      s.c = S.clientes.find(x => x.id === s.id);
      soltar(s, to && s.c && to !== etapaDe(s.c) ? to : null);
    }

    board.addEventListener('pointerdown', e => {
      const card = e.target.closest('.cli-kcard');
      if (!card || e.button !== 0 || e.target.closest('button, a, input, .cli-knotas')) return;
      st = { card, id: card.dataset.id, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, type: e.pointerType, on: false, over: null };
      if (e.pointerType !== 'mouse') st.timer = setTimeout(() => { if (st && !st.on) start(); }, 260);
    });
    window.addEventListener('pointermove', e => {
      if (!st) return;
      if (!board.isConnected) { st = null; return; }
      st.x = e.clientX; st.y = e.clientY;
      if (!st.on) {
        const d = Math.hypot(e.clientX - st.x0, e.clientY - st.y0);
        if (st.type === 'mouse') { if (d > 6) start(); }
        else if (d > 10) end(false); // se movió antes de tiempo: era un desplazamiento
        return;
      }
      st.dirty = true; // se dibuja en el próximo cuadro, no aquí
    }, sig);
    window.addEventListener('pointerup', () => end(true), sig);
    window.addEventListener('pointercancel', () => end(false), sig);
    // si el usuario desplaza el tablero o la página a mano, las medidas cambian
    board.addEventListener('scroll', () => { if (st && st.on) { st.medirPend = true; st.dirty = true; } }, { passive: true, signal: arrastreAC.signal });
    window.addEventListener('scroll', () => { if (st && st.on) { st.medirPend = true; st.dirty = true; } }, { passive: true, signal: arrastreAC.signal });
    // Con el dedo, una vez levantada la tarjeta, que el navegador no desplace la página
    window.addEventListener('touchmove', e => { if (st && st.on) e.preventDefault(); }, { passive: false, signal: arrastreAC.signal });
    board.addEventListener('contextmenu', e => { if (st) e.preventDefault(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') end(false); }, sig);
  }

  async function mover(c, to, card, cols, totales) {
    if (S.faltaSQL) { toast('Corre supabase/clientes.sql para poder cambiar la etapa'); return; }
    const from = etapaDe(c);
    // Se mueve de una vez; si no se puede guardar, vuelve a su columna
    cols[to].body.prepend(card);
    totales();
    try {
      const r = await upd(c.id, { etapa: to, activo: to === 'activo' });
      Object.assign(c, r && r.id ? r : { etapa: to, activo: to === 'activo' });
      const nueva = kcard(c);
      // si la copia flotante aún está cayendo, la tarjeta nueva espera oculta y aparece cuando aterriza
      if (document.body.classList.contains('cli-arrastrando')) {
        nueva.classList.add('esperando');
        const ver = () => nueva.classList.remove('esperando');
        const obs = new MutationObserver(() => { if (!document.body.classList.contains('cli-arrastrando')) { obs.disconnect(); ver(); } });
        obs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
        setTimeout(() => { obs.disconnect(); ver(); }, 600);
      }
      card.replaceWith(nueva);
      toast(to === 'cierre' ? c.nombre + ' está por cerrar: ya puedes generar su cuenta de cobro' : c.nombre + ' pasó a ' + (ETAPAS[to].col || ETAPAS[to].label).toLowerCase());
    } catch (x) {
      console.error(x);
      cols[from].body.prepend(card); totales();
      toast(/check|etapa/i.test(x.message || '') ? 'Corre otra vez supabase/clientes.sql: faltan las etapas nuevas' : 'No se pudo cambiar la etapa');
    }
  }

  /* =====================================================================
     HOJA: cuenta de cobro con los servicios elegidos
     ===================================================================== */
  function openCobro(c) {
    // Una línea por servicio cotizado (el valor aproximado va en la primera); si no hay, la del tipo de cliente
    const cot = (Array.isArray(c.servicios) ? c.servicios : []).filter(k => SERV[k]);
    const lineas = (cot.length ? cot : [SERV_DE[c.categoria] || 'otro']).map((k, i) => ({ tipo: k, titulo: i === 0 && k === 'marketing' ? (c.plan || '') : '', precio: i === 0 ? (Number(c.valor) || 0) : 0 }));
    let cerrar = EMBUDO.includes(etapaDe(c));
    const box = h('div', { class: 'cli-cc-lines' });
    const totalEl = h('b');
    const pintarTotal = () => { totalEl.textContent = money(lineas.reduce((s, l) => s + (Number(l.precio) || 0), 0)); };
    function draw() {
      box.innerHTML = '';
      lineas.forEach((l, i) => {
        const tit = h('input', { class: 'field', placeholder: l.tipo === 'marketing' ? 'Ej. Plan Crecimiento' : 'Ej. Sesión de fotos de producto', 'aria-label': 'Servicio', oninput: e => { l.titulo = e.target.value; } });
        tit.value = l.titulo;
        const pre = h('input', { class: 'field', inputmode: 'numeric', placeholder: '0', 'aria-label': 'Precio', oninput: e => { l.precio = num(e.target.value); e.target.value = l.precio ? fmtMoney(l.precio) : ''; pintarTotal(); } });
        pre.value = l.precio ? fmtMoney(l.precio) : '';
        box.append(h('div', { class: 'cli-cc-line' },
          h('div', { class: 'fin-cats cli-cc-tipos', role: 'radiogroup', 'aria-label': 'Tipo de servicio' }, Object.entries(SERV).map(([k, v]) =>
            h('button', { type: 'button', role: 'radio', 'aria-checked': l.tipo === k ? 'true' : 'false', class: 'fin-cat', style: pv(v.color), onclick: () => { l.tipo = k; draw(); } }, v.label))),
          h('div', { class: 'cli-cc-row' }, tit, h('div', { class: 'money small' }, h('span', null, '$'), pre),
            lineas.length > 1 ? h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Quitar servicio', title: 'Quitar servicio', onclick: () => { lineas.splice(i, 1); draw(); } }, '✕') : null)));
      });
      pintarTotal();
    }
    draw();
    const chk = h('button', { type: 'button', role: 'switch', class: 'cli-cc-switch', 'aria-checked': String(cerrar), onclick: () => { cerrar = !cerrar; chk.setAttribute('aria-checked', String(cerrar)); } }, h('i'), 'Pasar a «Cerrado» al crearla');
    const err = h('div', { class: 'fin-err', role: 'alert' });
    const content = h('div', { class: 'stack' },
      h('p', { class: 'help', style: { margin: 0 } }, 'Elige los servicios que se cobran. Abre «Cuentas de cobro» con el cliente y estos servicios ya puestos; ahí completas el detalle y descargas el PDF.'),
      box,
      h('button', { type: 'button', class: 'add-line', onclick: () => { lineas.push({ tipo: 'otro', titulo: '', precio: 0 }); draw(); } }, '+ Agregar servicio'),
      h('div', { class: 'cli-cc-total' }, h('span', null, 'Total'), totalEl),
      EMBUDO.includes(etapaDe(c)) && !S.faltaSQL ? chk : null,
      err);
    const go2 = h('button', { type: 'button', class: 'btn primary huge', onclick: async () => {
      const items = lineas.filter(l => l.titulo.trim() || l.precio);
      if (!items.length) { err.textContent = 'Agrega al menos un servicio con nombre o precio.'; return; }
      go2.disabled = true;
      if (cerrar && EMBUDO.includes(etapaDe(c)) && !S.faltaSQL) {
        try { await upd(c.id, { etapa: 'activo', activo: true }); } catch (x) { console.error(x); toast('No se pudo pasar a «Cerrado»; sigue la cuenta de cobro'); }
      }
      handoff('brandgo-cliente-cobro', { v: 1, nombre: c.nombre, tipoId: c.tipo_id || 'NIT', id: c.num_id || '', direccion: c.direccion || '', contacto: c.contacto || '',
        items: items.map(l => ({ tipo: l.tipo, titulo: l.titulo.trim() || SERV[l.tipo].label, precio: l.precio })) }, 'cuenta-de-cobro.html');
    } }, 'Crear cuenta de cobro');
    openSheet('Cuenta de cobro · ' + c.nombre, 'Con los servicios que se van a cobrar.', content, [h('button', { type: 'button', class: 'btn', onclick: closeSheet }, 'Cancelar'), go2]);
  }

  function handoff(key, payload, url) {
    try { sessionStorage.setItem(key, JSON.stringify(payload)); } catch (e) { /* sigue sin datos */ }
    location.href = url;
  }

  /* =====================================================================
     HOJA: crear / editar cliente
     ===================================================================== */
  const openSheet = (t, sub, content, actions) => X.openSheet(t, sub, content, actions, 'violeta');
  const closeSheet = () => X.closeSheet();

  function openEditor(c) {
    const edit = !!c;
    const f = Object.assign({ nombre: '', categoria: 'mensual', valor: 0, dia_pago: '', notas: '', etapa: c ? etapaDe(c) : 'prospecto', tipo_id: 'NIT' }, c || {});
    if (c) f.etapa = etapaDe(c);
    const err = h('div', { class: 'fin-err', role: 'alert' });
    const inp = (key, id, attrs) => { const el = h('input', Object.assign({ class: 'field', id, oninput: e => { f[key] = e.target.value; } }, attrs || {})); el.value = f[key] == null ? '' : f[key]; return el; };
    // Un campo: rótulo arriba, control y, si hace falta, una ayuda corta debajo
    const lbl = (text, id, el, opt, ayuda) => h('div', null, h('label', { class: 'label', for: id }, text, opt ? h('span', { class: 'fin-muted' }, 'opcional') : null), el, ayuda ? h('small', { class: 'fhelp' }, ayuda) : null);
    const grupo = (text, el, ayuda) => h('div', null, h('span', { class: 'label' }, text), el, ayuda ? h('small', { class: 'fhelp' }, ayuda) : null);
    const picker = (map, key) => h('div', { class: 'fin-cats', role: 'radiogroup' }, Object.entries(map).map(([k, v]) =>
      h('button', { type: 'button', role: 'radio', 'aria-checked': f[key] === k ? 'true' : 'false', class: 'fin-cat', style: pv(v.color), onclick: ev => { f[key] = k; if (key === 'etapa') valorLbl.textContent = valorTxt(); ev.currentTarget.parentNode.querySelectorAll('.fin-cat').forEach(b => b.setAttribute('aria-checked', b === ev.currentTarget ? 'true' : 'false')); } }, v.abbr ? h('b', null, v.abbr) : null, v.label)));
    const valor = inp('valor', 'ce-valor', { inputmode: 'numeric', placeholder: '0', oninput: e => { f.valor = num(e.target.value); e.target.value = f.valor ? fmtMoney(f.valor) : ''; } });
    valor.value = f.valor ? fmtMoney(f.valor) : '';
    const sinSQL = S.faltaSQL;
    // Mientras está en el embudo, el valor es un cálculo: lo que representaría si se cierra
    const valorTxt = () => EMBUDO.includes(f.etapa) ? 'Valor aproximado si se cierra' : 'Valor que representa';
    const valorLbl = h('label', { class: 'label', for: 'ce-valor' }, valorTxt());
    // Servicios que se le cotizan: varias opciones a la vez
    f.servicios = Array.isArray(f.servicios) ? f.servicios.filter(k => SERV[k]) : [];
    const servBox = h('div', { class: 'fsel-tags', role: 'group', 'aria-label': 'Servicios que se cotizan' });
    const drawServ = () => {
      servBox.innerHTML = '';
      Object.entries(SERV).forEach(([k, v]) => {
        const on = f.servicios.includes(k);
        servBox.append(h('button', { type: 'button', class: 'fsel-tag', 'aria-pressed': String(on), style: pv(v.color), 'aria-label': (on ? 'Quitar ' : 'Agregar ') + v.label,
          onclick: () => { f.servicios = on ? f.servicios.filter(x => x !== k) : [...f.servicios, k]; drawServ(); } }, on ? null : '+ ', v.label, on ? h('span', { class: 'x', 'aria-hidden': 'true' }, '✕') : null));
      });
    };
    drawServ();
    const notaEl = h('textarea', { class: 'area', id: 'ce-notas', rows: 3, maxlength: 500, placeholder: 'Ej. Paga 50% al inicio y 50% a los 15 días', oninput: e => { f.notas = e.target.value; } });
    notaEl.value = f.notas || '';

    const content = h('div', { class: 'stack' },
      lbl('Nombre del cliente o marca', 'ce-nombre', inp('nombre', 'ce-nombre', { placeholder: 'Ej. Florentino', class: 'field big' }), false, 'Así aparece en cotizaciones y cuentas de cobro.'),
      sinSQL ? null : grupo('Etapa', picker(ETAPAS, 'etapa'), 'En qué punto va. Se cambia también arrastrando la tarjeta en el tablero.'),
      grupo('Tipo de cliente', picker(CAT, 'categoria')),
      sinSQL ? null : grupo('Servicios que se cotizan', servBox, 'Se ven como etiquetas en el tablero y llenan la cuenta de cobro.'),
      h('div', { class: 'grid2' }, h('div', null, valorLbl, h('div', { class: 'money small' }, h('span', null, '$'), valor, h('span', null, 'COP')), h('small', { class: 'fhelp' }, 'Al mes si es marketing mensual.')),
        lbl('Día de pago', 'ce-dia', inp('dia_pago', 'ce-dia', { type: 'number', min: 1, max: 31, placeholder: 'Ej. 15' }), true, 'Del 1 al 31.')),
      lbl('Nota', 'ce-notas', notaEl, true, 'Máximo 500 caracteres. Las notas de cada reunión van en Seguimiento.'),
      sinSQL ? null : h('div', { class: 'fin-subhead' }, 'Contacto'),
      sinSQL ? null : h('div', { class: 'grid2' }, lbl('Persona de contacto', 'ce-contacto', inp('contacto', 'ce-contacto', { placeholder: 'Ej. Valentina Gómez', autocomplete: 'off' }), true),
        lbl('Ciudad', 'ce-ciudad', inp('ciudad', 'ce-ciudad', { placeholder: 'Ej. Medellín' }), true)),
      sinSQL ? null : h('div', { class: 'grid2' }, lbl('Teléfono o WhatsApp', 'ce-tel', inp('telefono', 'ce-tel', { type: 'tel', placeholder: 'Ej. 300 123 4567' }), true),
        lbl('Correo', 'ce-correo', inp('correo', 'ce-correo', { type: 'email', placeholder: 'nombre@empresa.com' }), true)),
      sinSQL ? null : lbl('Instagram', 'ce-ig', inp('instagram', 'ce-ig', { placeholder: '@marca' }), true),
      h('div', { class: 'fin-subhead' }, 'Para la cuenta de cobro'),
      grupo('Tipo de documento', picker({ NIT: { label: 'NIT', color: 'azul' }, 'C.C.': { label: 'C.C.', color: 'azul' }, 'C.E.': { label: 'C.E.', color: 'azul' } }, 'tipo_id')),
      h('div', { class: 'grid2' }, lbl('Número de documento', 'ce-numid', inp('num_id', 'ce-numid', { placeholder: 'Ej. 900.123.456-7' }), true),
        lbl('Plan que tiene', 'ce-plan', inp('plan', 'ce-plan', { placeholder: 'Ej. Plan Crecimiento' }), true)),
      lbl('Dirección', 'ce-dir', inp('direccion', 'ce-dir', { placeholder: 'Dirección del cliente' }), true),
      err);

    const save = h('button', { type: 'button', class: 'btn primary huge', onclick: async () => {
      if (!String(f.nombre).trim()) { err.textContent = 'Escribe el nombre del cliente.'; return; }
      save.disabled = true; save.textContent = 'Guardando…';
      const t = v => { const s = String(v == null ? '' : v).trim(); return s || null; };
      const row = { nombre: f.nombre.trim(), categoria: f.categoria, valor: f.valor || 0, dia_pago: f.dia_pago ? Number(f.dia_pago) : null, notas: t(f.notas) };
      ['num_id', 'direccion', 'plan'].forEach(k => { const v = t(f[k]); if (v || (c && c[k])) row[k] = v; });
      if (row.num_id || (c && c.tipo_id)) row.tipo_id = f.tipo_id || 'NIT';
      if (!sinSQL) {
        Object.assign(row, { contacto: t(f.contacto), telefono: t(f.telefono), correo: t(f.correo), ciudad: t(f.ciudad), instagram: t(f.instagram), etapa: f.etapa, servicios: f.servicios });
        row.activo = f.etapa === 'activo';
      }
      try {
        let r;
        try { r = edit ? await upd(c.id, row) : await ins(row); }
        catch (x) {
          // La base aún no tiene las columnas nuevas: guarda lo básico y avisa
          if (!/column|schema cache/i.test(x.message || '')) throw x;
          if (/servicios/i.test(x.message || '')) {
            // Solo falta la columna nueva de servicios: guarda lo demás y avisa
            delete row.servicios;
            r = edit ? await upd(c.id, row) : await ins(row);
            toast('Para guardar los servicios, corre otra vez supabase/clientes.sql');
          } else {
            EXTRA.forEach(k => delete row[k]); delete row.activo;
            r = edit ? await upd(c.id, row) : await ins(row);
            S.faltaSQL = true;
          }
        }
        closeSheet(); toast(edit ? 'Cliente actualizado' : 'Cliente creado');
        await refresh();
        if (!edit && r && r.id) go(r.id);
      } catch (x) { console.error(x); err.textContent = 'No se pudo guardar. Revisa tu conexión.'; save.disabled = false; save.textContent = edit ? 'Guardar cambios' : 'Crear cliente'; }
    } }, edit ? 'Guardar cambios' : 'Crear cliente');
    openSheet(edit ? 'Editar cliente' : 'Nuevo cliente', 'Es el mismo cliente que ves en Finanzas.', content, [h('button', { type: 'button', class: 'btn', onclick: closeSheet }, 'Cancelar'), save]);
  }

})();
