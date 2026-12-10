/* PDF: html2canvas 1.4.1 no entiende los colores modernos (oklch, oklab, color-mix…) de la línea gráfica v2
   y aborta con «unsupported color function». Antes de dibujar, en la copia que hace html2canvas, cada color
   calculado se pasa a rgb()/rgba() y se fija en línea. La página original no se toca.
   Uso: html2canvas(el, { …, onclone: BGPdfColores }) */
(function () {
  const RE = /\b(?:oklch|oklab|lab|lch|color-mix|color)\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/gi;
  const PROPS = ['color', 'background-color', 'background-image', 'border-top-color', 'border-right-color', 'border-bottom-color',
    'border-left-color', 'outline-color', 'text-decoration-color', 'box-shadow', 'text-shadow', 'fill', 'stroke', 'caret-color',
    'column-rule-color', '-webkit-text-fill-color', '-webkit-text-stroke-color'];
  const cache = new Map();
  let ctx = null;

  function toRgb(c) {
    if (cache.has(c)) return cache.get(c);
    if (!ctx) { const cv = document.createElement('canvas'); cv.width = cv.height = 1; ctx = cv.getContext('2d', { willReadFrequently: true }); }
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = 'rgba(0,0,0,0)';
    ctx.fillStyle = c;            // el navegador sí entiende oklch: lo pinta y se lee el píxel en sRGB
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    const out = a === 255 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${+(a / 255).toFixed(3)})`;
    cache.set(c, out);
    return out;
  }

  function fix(el, win) {
    const cs = win.getComputedStyle(el);
    for (const p of PROPS) {
      const v = cs.getPropertyValue(p);
      if (v && RE.test(v)) { RE.lastIndex = 0; el.style.setProperty(p, v.replace(RE, toRgb), 'important'); }
      RE.lastIndex = 0;
    }
  }

  window.BGPdfColores = function (doc, root) {
    const win = doc.defaultView || window;
    const start = root || doc.body;
    for (let n = start; n && n.nodeType === 1; n = n.parentElement) fix(n, win);   // el elemento y sus ancestros
    start.querySelectorAll('*').forEach(el => fix(el, win));
  };
})();
