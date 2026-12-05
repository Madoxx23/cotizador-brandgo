/* Gráficas — Brandgo
   Dos componentes de Bencho (MIT · bencho.dev/licence) pasados de React + framer-motion a JS sin
   dependencias, porque este sitio no tiene React ni empaquetador:
     · stackedBars  → «Stacked bars»: barras apiladas por categoría y, bajo la línea base, las salidas.
     · contextMeter → «Context meter» (estilo barra): una ventana llena por tipos, con el espacio libre.
   Los comentarios en inglés son los originales de Bencho; los que están en español son de la adaptación.
   Cada uno devuelve su elemento raíz; los estilos están en graficas.css. */
(function () {
  'use strict';

  const reduce = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = (tag, cls, attrs) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (attrs) Object.entries(attrs).forEach(([k, v]) => { if (v != null) n.setAttribute(k, v); });
    return n;
  };
  const sum = a => a.reduce((s, v) => s + v, 0);

  /* Un resorte pequeño en lugar del de framer-motion (stiffness 380, damping 34, masa 1). */
  function spring(apply) {
    let x = 0, v = 0, target = 0, raf = 0, last = 0;
    const K = 380, C = 34;
    function tick(now) {
      const dt = Math.min(0.032, (now - last) / 1000); last = now;
      // dos medios pasos: estable con cualquier frecuencia de pantalla
      for (let s = 0; s < 2; s++) { v += (-K * (x - target) - C * v) * dt / 2; x += v * dt / 2; }
      if (Math.abs(x - target) < 0.05 && Math.abs(v) < 0.05) { x = target; v = 0; raf = 0; apply(x); return; }
      apply(x); raf = requestAnimationFrame(tick);
    }
    return {
      set(t) { cancelAnimationFrame(raf); raf = 0; x = target = t; v = 0; apply(x); },
      to(t) {
        target = t;
        if (reduce()) return this.set(t);
        if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
      }
    };
  }

  /* ══ Stacked bars ═════════════════════════════════════════
     An alert-volume card: a stack of four sources for every day (or
     week), and under the baseline the few that were escalated.

     ── RUN ALONG IT ────────────────────────────────────────
     The column under the pointer gets a ring round its whole stack,
     the rest step back (their colour mixed toward the slab, never
     faded), and one tooltip glides beside it on a spring with the
     date, the total and what made it up.

     ── DAY / WEEK ──────────────────────────────────────────
     Swaps the dataset; every segment eases to its new height and
     offset a beat after its left neighbour. The same transition
     grows the bars out of the baseline the first time the card is
     seen.

     Adaptación: cada columna es un mes, las pilas son las categorías de ingreso y bajo la línea van
     las salidas (nómina + gastos). «Day / Week» pasa a ser el número de meses. El ancho no es fijo
     (300px en el original): se mide el área y se recalcula al cambiar de tamaño.

     opts: { title, caption, unit, cats: [{ name, color }], escName, fmt,
             modes: [{ id, label, bars: [{ vals, esc, label, short }] }], mode, onPick(bar) } */
  function stackedBars(o) {
    const CH = 104; // room above the baseline
    const BH = 22; // room below it for the escalated bars
    const SEG_GAP = 2;
    const LIFT = 2; // air between the baseline and the bars either side of it
    const TIP_W = 168; // solo de respaldo: el ancho real se mide con su contenido (las cifras son pesos)
    const GAP = 6;
    const MAX_BW = 44; // con pocos meses las barras no se vuelven bloques: crece el espacio entre ellas
    const fmt = o.fmt || (v => Math.round(v).toLocaleString('es-CO'));

    let mode = o.mode || o.modes[0].id;
    let at = null, seen = false, was = null, pointer = 'mouse';
    const root = el('div', 'stb', { 'data-colour': 'on' });

    const head = el('div', 'stb-head');
    const titles = el('div', 'stb-titles');
    const title = el('h3', 'stb-title'); title.textContent = o.title;
    titles.append(title);
    if (o.caption) { const c = el('p', 'stb-sub fin-cap'); c.textContent = o.caption; titles.append(c); }
    const seg = el('div', 'stb-seg-ctl', { role: 'tablist', 'aria-label': 'Periodo' });
    seg.append(el('span', 'stb-thumb', { 'aria-hidden': 'true' }));
    const tabs = o.modes.map(m => {
      const b = el('button', 'stb-tab', { type: 'button', role: 'tab' });
      b.textContent = m.label;
      b.addEventListener('click', () => { if (mode !== m.id) { mode = m.id; draw(true); } });
      seg.append(b);
      return b;
    });
    head.append(titles, seg);

    const figure = el('div', 'stb-figure');
    const num = el('span', 'stb-num');
    const unit = el('span', 'stb-unit'); unit.textContent = o.unit || '';
    figure.append(num, unit);

    const plot = el('div', 'stb-plot', { role: 'img' });
    plot.style.height = (CH + 1 + BH) + 'px';
    const base = el('span', 'stb-base'); base.style.top = CH + 'px';
    const cols = el('div', 'stb-cols');
    const ring = el('span', 'stb-ring', { 'aria-hidden': 'true' });
    const tip = el('div', 'stb-tip', { 'aria-hidden': 'true' });
    plot.append(base, cols, ring, tip);

    const axis = el('div', 'stb-axis');
    const a0 = el('span'), a1 = el('span');
    axis.append(a0, a1);
    root.append(head, figure, plot, axis);

    /* ring and tooltip: placed at once when they appear, glide after */
    let rx = 0, ry = 0;
    const ringX = spring(v => { rx = v; ring.style.transform = `translate(${rx}px, ${ry}px)`; });
    const ringY = spring(v => { ry = v; ring.style.transform = `translate(${rx}px, ${ry}px)`; });
    const ringH = spring(v => { ring.style.height = v + 'px'; });
    const tipX = spring(v => { tip.style.transform = `translateX(${v}px)`; });

    const data = () => o.modes.find(m => m.id === mode).bars;
    let L = null; // la geometría de la última vez

    function geometry(bars) {
      const n = bars.length;
      const CW = plot.clientWidth || 300;
      /* geometry: the gap gives way before a bar gets thinner than 3px,
         so 30 bars at the widest gap still draw */
      let g = n > 1 ? Math.max(1, Math.min(GAP, (CW - 3 * n) / (n - 1))) : 0;
      let bw = (CW - g * (n - 1)) / n;
      if (bw > MAX_BW && n > 1) { bw = MAX_BW; g = (CW - bw * n) / (n - 1); }
      const r = Math.min(4, bw / 2); // 2.5 en el original; 4 acompaña las esquinas de la app
      const totals = bars.map(b => sum(b.vals));
      const maxT = Math.max(1, ...totals);
      const maxE = Math.max(1, ...bars.map(b => b.esc));
      const scale = (CH - LIFT - 2 - SEG_GAP * (o.cats.length - 1)) / maxT;
      const layout = bars.map(b => {
        let y = 0;
        // un valor en cero no dibuja segmento (en el original todos medían al menos 2px)
        const segs = b.vals.map(v => {
          const h = v > 0 ? Math.max(2, v * scale) : 0;
          const s = { bottom: y, h };
          if (h) y += h + SEG_GAP;
          return s;
        });
        return { segs, top: Math.max(0, y - SEG_GAP), esc: b.esc > 0 ? Math.max(3, (b.esc / maxE) * (BH - LIFT - 2)) : 0 };
      });
      return { n, CW, g, bw, r, totals, layout };
    }

    let colEls = [];
    const release = () => colEls.forEach(c => c.col.removeAttribute('data-wait'));
    function draw(regrow) {
      const bars = data();
      const G = L = geometry(bars);
      root.style.setProperty('--stb-r', G.r + 'px');
      root.style.setProperty('--stb-rr', (G.r + 3) + 'px');
      root.style.setProperty('--stb-base', (CH + 0.5) + 'px');
      seg.dataset.mode = String(o.modes.findIndex(m => m.id === mode));
      tabs.forEach((b, i) => { const on = o.modes[i].id === mode; b.setAttribute('aria-selected', String(on)); b.toggleAttribute('data-on', on); });

      /* Day / Week cambia el número de columnas: se arman de nuevo y crecen desde la línea base.
         Rendimiento: el original animaba height y bottom de cada segmento, que recalcula el diseño
         de la página en cada cuadro. Aquí cada segmento queda en su sitio y lo que crece es la
         columna entera, con transform: scaleY desde la línea base (lo mueve la tarjeta de video). */
      if (regrow || colEls.length !== G.n) {
        cols.replaceChildren();
        colEls = bars.map((b, i) => {
          const col = el('div', 'stb-col', { 'data-wait': '' }); col.style.setProperty('--i', i);
          const segs = b.vals.map((_, k) => { const s = el('span', 'stb-bar'); s.style.setProperty('--c', `var(--stb-c${k + 1})`); col.append(s); return s; });
          const esc = el('span', 'stb-esc'); esc.style.top = (CH + 1 + LIFT) + 'px'; col.append(esc);
          cols.append(col);
          return { col, segs, esc };
        });
        if (seen) { void cols.offsetHeight; requestAnimationFrame(release); } // que vea la escala 0 antes de crecer
      }
      bars.forEach((b, i) => {
        const c = colEls[i], Li = G.layout[i];
        c.col.style.transform = '';
        c.col.style.left = i * (G.bw + G.g) + 'px';
        c.col.style.width = G.bw + 'px';
        Li.segs.forEach((s, k) => {
          c.segs[k].style.bottom = (BH + 1 + LIFT + s.bottom) + 'px';
          c.segs[k].style.height = s.h + 'px';
          c.segs[k].hidden = !s.h;
        });
        c.esc.style.height = Li.esc + 'px';
        c.esc.hidden = !Li.esc;
      });
      ring.style.width = (G.bw + 6) + 'px';
      a0.textContent = bars[0].short; a1.textContent = bars[G.n - 1].short;
      plot.setAttribute('aria-label', `${o.title}: ${bars.map((b, i) => b.label + ' ' + fmt(G.totals[i])).join(', ')}`);
      setFigure(sum(G.totals));
      place();
    }

    /* the headline pops in on a change, Price flow's way: every
       character is keyed by a generation, so a new total is new
       elements and each plays one short entrance, left to right.
       The first paint does not play it; only a change does. */
    let lastTotal = null;
    function setFigure(total) {
      if (total === lastTotal) return;
      const pop = lastTotal !== null;
      lastTotal = total;
      const text = fmt(total);
      num.setAttribute('aria-label', text);
      num.replaceChildren(...text.split('').map((ch, i) => {
        const d = el('span', 'stb-digit', { 'aria-hidden': 'true' });
        d.textContent = ch; d.style.setProperty('--i', i);
        if (pop) d.setAttribute('data-pop', '');
        return d;
      }));
    }

    function place() {
      const bars = data();
      const G = L;
      colEls.forEach((c, i) => c.col.toggleAttribute('data-on', at === i));
      if (at === null || at >= G.n) { was = null; root.removeAttribute('data-scrub'); return; }
      root.setAttribute('data-scrub', '');
      const Li = G.layout[at];
      const left = at * (G.bw + G.g);
      const x = left - 3;
      const up = seen ? Li.top : 0;
      const down = seen ? Li.esc : 0;
      const y = CH - LIFT - up - 3;
      const hh = up + LIFT + 1 + LIFT + down + 6;
      const cur = bars[at];
      const rows = cur.vals.map((v, k) => ({ v, k })).filter(r => r.v > 0).sort((a, b) => b.v - a.v);
      const headEl = el('div', 'stb-tip-head');
      const hl = el('span'); hl.textContent = cur.label;
      const hb = el('b'); hb.textContent = fmt(G.totals[at]);
      headEl.append(hl, hb);
      const line = (name, val, color, esc) => {
        const r = el('div', 'stb-tip-row'); if (esc) r.setAttribute('data-esc', '');
        const i = el('i'); if (color) i.style.setProperty('--c', color);
        const s = el('span'); s.textContent = name;
        const b = el('b'); b.textContent = val;
        r.append(i, s, b); return r;
      };
      tip.replaceChildren(headEl,
        ...(rows.length ? rows.map(({ v, k }) => line(o.cats[k].name, fmt(v), `var(--stb-c${k + 1})`)) : [line('Sin ingresos', '—')]),
        line(o.escName || 'Salidas', fmt(cur.esc), null, true));

      /* beside the column: right while it fits there, else left
         (el ancho se mide con el contenido ya puesto: con un ancho fijo las cifras largas se salían) */
      const TW = tip.offsetWidth || TIP_W;
      const right = left + G.bw + 8;
      const tx = right + TW <= G.CW || left - 8 - TW < 0
        ? Math.max(0, Math.min(G.CW - TW, right))
        : left - 8 - TW;
      const go = (s, v) => { if (was === null) s.set(v); else s.to(v); };
      go(ringX, x); go(ringY, y); go(ringH, hh); go(tipX, tx);
      was = at;
    }

    const pick = e => {
      const b = plot.getBoundingClientRect();
      if (!b || b.width === 0 || !L) return;
      const i = Math.floor(((e.clientX - b.left) / b.width) * L.n);
      const next = Math.max(0, Math.min(L.n - 1, i));
      if (next !== at) { at = next; place(); }
    };
    plot.addEventListener('pointerdown', e => {
      pointer = e.pointerType;
      try { plot.setPointerCapture(e.pointerId); } catch (err) { /* scripted */ }
      pick(e);
    });
    plot.addEventListener('pointermove', e => { pointer = e.pointerType; pick(e); });
    plot.addEventListener('pointerup', e => {
      try { plot.releasePointerCapture(e.pointerId); } catch (err) { /* scripted */ }
      if (e.pointerType !== 'mouse') { at = null; place(); }
    });
    plot.addEventListener('pointercancel', () => { at = null; place(); });
    plot.addEventListener('pointerleave', () => { at = null; place(); });
    // Con el mouse, un clic abre ese mes (en el celular el dedo solo recorre las barras)
    if (o.onPick) {
      plot.style.cursor = 'pointer';
      plot.addEventListener('click', () => { if (pointer === 'mouse' && at !== null) o.onPick(data()[at]); });
    }

    /* grow in once, the first time the card is on screen */
    function grow() { if (seen) return; seen = true; release(); place(); }
    if (typeof IntersectionObserver === 'undefined') seen = true;
    else {
      const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); requestAnimationFrame(grow); } }, { threshold: 0.3 });
      io.observe(root);
    }
    if (typeof ResizeObserver !== 'undefined') {
      let w = 0;
      new ResizeObserver(() => { const nw = plot.clientWidth; if (nw && nw !== w) { w = nw; draw(false); } }).observe(plot);
    }
    requestAnimationFrame(() => draw(false));
    draw(true);
    return root;
  }

  /* ══ Context meter ════════════════════════════════════════
     A model's context window as a field of dots, one per thousand
     tokens. Each kind of content fills its own band, column by column,
     in its own strength of ink, and the empty room is a faint grid.
     Point at a chip, or at any dot, and that kind lights while the rest
     fall back, and the big number rolls to its share. Compact folds the
     conversation down: its dots go out in a ripple from the far end,
     the bands after it close up, and the count rolls down with them.

     ── THE FIGURE POPS IN ──────────────────────────────────
     The Price flow block's number pop-in, recycled: a digit that
     changes rises a hair out of a 2px blur and lands a touch past
     its mark, left to right 70ms apart — from below when the figure
     grows, from above when it shrinks. Every digit is keyed by its
     place and its value, so one that did not change never moves.

     Adaptación: solo el estilo «Bar». La ventana es la meta del mes (o lo facturado si no hay meta),
     los tipos son las categorías de ingreso y «Compact» pasa a ser «Ver recibido»: cada categoría se
     encoge a lo que ya se cobró, con el mismo apretón.

     opts: { title, caption, window, kinds: [{ id, name, color, k, alt }], fmt, of(window, alt),
             action: { on, off }, altNote } */
  function contextMeter(o) {
    const fmt = o.fmt || (v => String(v));
    const kinds = o.kinds.filter(c => c.k > 0 || c.alt > 0);
    /* biggest first, as it stands before compacting: the order of the
       field, the bar and the chips alike. Fixed, so Compact shrinks the
       chat in place rather than reshuffling the bands */
    const ORDER = kinds.map((_, i) => i).sort((a, b) => kinds[b].k - kinds[a].k);
    const WINDOW = Math.max(o.window || 0, sum(kinds.map(c => c.k)), sum(kinds.map(c => c.alt || 0)), 1);
    // la que más se encoge da el apretón fuerte (el chat en el original)
    let biggest = -1, most = -1;
    kinds.forEach((c, i) => { const d = c.k - (c.alt || 0); if (d > most) { most = d; biggest = i; } });

    let compact = false, hot = null, moved = false;
    const root = el('div', 'ctx');

    /* only what reads at a glance: the name, and the one action */
    const head = el('div', 'ctx-head');
    const titles = el('div', 'ctx-titles');
    const title = el('h3', 'ctx-title'); title.textContent = o.title;
    titles.append(title);
    const cap = el('p', 'fin-cap ctx-cap');
    titles.append(cap);
    head.append(titles);
    let act = null;
    if (o.action) {
      act = el('button', 'ctx-act', { type: 'button' });
      act.addEventListener('click', () => { moved = true; compact = !compact; update(); });
      head.append(act);
    }

    const figure = el('div', 'ctx-figure', { 'aria-live': 'polite' });
    const numEl = el('span', 'ctx-num');
    const sr = el('span', 'ctx-sr');
    const rollEl = el('span', 'ctx-roll', { 'aria-hidden': 'true' });
    numEl.append(sr, rollEl);
    const ofEl = el('span', 'ctx-of');
    figure.append(numEl, ofEl);

    /* the bar: one segment per kind, as wide as its share, and the
       room left as a faint tail. Compact eases the chat's width */
    /* leaving the field, not the card, is what puts the total back */
    /* ── COMPACT SQUEEZES, IT DOES NOT RESHUFFLE ──────────
       The order is the uncompacted one, biggest first, and it
       never changes: re-sorting made the chat and the files
       cross each other mid-move. The widths are real flex-grow
       transitions rather than a layout scale, so the corners
       stay true every frame; the chat gives a squeeze as it
       folds, and a softer one runs down the bar after it.
       `data-wave` flips a/b on every press, which is what
       restarts the keyframes. */
    const bar = el('div', 'ctx-bar', { 'aria-hidden': 'true' });
    /* the bar's corners: OUTER at its two ends, INNER where pieces meet */
    const OUTER = 6, INNER = 2;
    const corners = (s, first, last) => {
      s.style.borderTopLeftRadius = s.style.borderBottomLeftRadius = (first ? OUTER : INNER) + 'px';
      s.style.borderTopRightRadius = s.style.borderBottomRightRadius = (last ? OUTER : INNER) + 'px';
    };
    const segs = ORDER.map((ci, n) => {
      const c = kinds[ci];
      const s = el('i', 'ctx-seg', { 'data-kind': c.id });
      s.style.setProperty('--k', c.color);
      /* the bar is one rounded shape cut into pieces: round at
         its two ends, nearly square where two pieces meet */
      corners(s, n === 0, false);
      s.style.setProperty('--ctx-wave', `${n * 55}ms`);
      s.style.setProperty('--ctx-give', ci === biggest ? 0.78 : 0.93);
      s.addEventListener('pointerenter', () => setHot(c.id));
      bar.append(s);
      return s;
    });
    const room = el('i', 'ctx-seg ctx-seg-room');
    corners(room, segs.length === 0, true);
    room.addEventListener('pointerenter', () => setHot(null));
    bar.append(room);
    bar.addEventListener('pointerleave', () => setHot(null));

    const chips = el('div', 'ctx-chips');
    const chipEls = ORDER.map(ci => {
      const c = kinds[ci];
      const b = el('button', 'ctx-chip', { type: 'button' });
      const sw = el('i', 'ctx-swatch', { 'data-kind': c.id }); sw.style.setProperty('--k', c.color);
      b.append(sw, document.createTextNode(c.name));
      b.addEventListener('pointerenter', () => setHot(c.id));
      b.addEventListener('focus', () => setHot(c.id));
      b.addEventListener('blur', () => setHot(null));
      chips.append(b);
      return b;
    });
    chips.addEventListener('pointerleave', () => setHot(null));
    root.addEventListener('pointerleave', () => setHot(null));
    root.append(head, figure, bar, chips);

    /* the odometer: each digit a wheel. Places counted from the right,
       so a new leading digit does not shift the keys of the ones
       already there */
    let firstRoll = true;
    function roll(text, up) {
      const chars = text.split('');
      const old = new Map([...rollEl.children].map(c => [c.dataset.key, c]));
      const next = chars.map((c, i) => {
        const place = chars.length - 1 - i;
        const digit = /[0-9]/.test(c);
        const key = (digit ? 'p' : 's') + place;
        let w = old.get(key);
        if (!digit) {
          if (!w) { w = el('span', 'ctx-sym'); w.dataset.key = key; }
          w.textContent = c;
          return w;
        }
        if (!w) { w = el('span', 'ctx-wheel'); w.dataset.key = key; }
        const cur = w.querySelector('.ctx-digit:not([data-out])');
        if (!cur || cur.textContent !== c) {
          if (cur) { cur.setAttribute('data-out', ''); setTimeout(() => cur.remove(), 160); }
          const d = el('span', 'ctx-digit'); d.textContent = c;
          if (!firstRoll) { d.dataset.in = up ? 'up' : 'down'; d.style.animationDelay = (i * 70) + 'ms'; }
          w.append(d);
        }
        return w;
      });
      // solo se reordena si cambió la forma del número: mover un nodo reinicia su animación
      const same = next.length === rollEl.children.length && next.every((n, i) => rollEl.children[i] === n);
      if (!same) rollEl.replaceChildren(...next);
      firstRoll = false;
    }

    /* which way the wheels turn: up for more, down for less */
    let lastTarget = null;
    function setHot(id) { if (hot !== id) { hot = id; update(); } }
    function update() {
      const sizes = kinds.map(c => compact ? (c.alt || 0) : c.k);
      const used = sum(sizes);
      const hk = hot ? kinds.findIndex(c => c.id === hot) : -1;
      const target = hk >= 0 ? sizes[hk] : used;
      const up = lastTarget === null || target >= lastTarget;
      lastTarget = target;

      sr.textContent = fmt(target);
      roll(fmt(target), up);
      ofEl.textContent = hk >= 0 ? kinds[hk].name + (compact && o.altNote ? ' · ' + o.altNote : '') : o.of(WINDOW, compact);
      cap.textContent = typeof o.caption === 'function' ? o.caption(compact) : (o.caption || '');
      if (act) { act.textContent = compact ? o.action.off : o.action.on; act.toggleAttribute('data-quiet', compact); }
      root.toggleAttribute('data-hot', !!hot);

      ORDER.forEach((ci, n) => {
        const s = segs[n];
        s.style.flexGrow = sizes[ci];
        s.toggleAttribute('data-dim', hot !== null && kinds[ci].id !== hot);
      });
      room.style.flexGrow = Math.max(0, WINDOW - used);
      room.toggleAttribute('data-dim', hot !== null);
      if (moved) bar.dataset.wave = compact ? 'a' : 'b';
      chipEls.forEach((b, n) => b.toggleAttribute('data-on', hot === kinds[ORDER[n]].id));
    }
    update();
    return root;
  }

  window.BGGraficas = { stackedBars, contextMeter };
})();
