// Lógica pura: moldes, lectura de ingredientes y escalado. Sin DOM.
(function (root) {
  const SHAPES = {
    redondo: { name: 'Redondo', fields: [['d', 'Diámetro']] },
    cuadrado: { name: 'Cuadrado', fields: [['l', 'Lado']] },
    rectangular: { name: 'Rectangular', fields: [['l', 'Largo'], ['w', 'Ancho']] },
    corona: { name: 'Corona (con tubo)', fields: [['d', 'Diámetro de afuera'], ['t', 'Diámetro del tubo']] },
    muffin: { name: 'Muffins', fields: [['d', 'Diámetro de arriba']] },
  };
  const DEFAULTS = {
    redondo: { d: 20, h: 5, n: 1 }, cuadrado: { l: 20, h: 5, n: 1 },
    rectangular: { l: 30, w: 20, h: 5, n: 1 }, corona: { d: 24, t: 7, h: 7, n: 1 },
    muffin: { d: 7, h: 4, n: 12 },
  };
  const MUFFIN_TAPER = 0.75; // base ≈ 75 % del diámetro superior

  // Volumen (cm³) de UNA torta terminada
  function unitVolume(p) {
    const a = {
      redondo: () => Math.PI * p.d * p.d / 4,
      cuadrado: () => p.l * p.l,
      rectangular: () => p.l * p.w,
      corona: () => Math.PI * (p.d * p.d - p.t * p.t) / 4,
      muffin: () => Math.PI * p.d * p.d * (1 + MUFFIN_TAPER + MUFFIN_TAPER ** 2) / 12,
    }[p.shape]();
    return a * p.h;
  }
  const volume = p => unitVolume(p) * p.n;

  function panError(p) {
    for (const [k, label] of [...SHAPES[p.shape].fields, ['h', 'Altura'], ['n', 'Cantidad']])
      if (!(p[k] > 0)) return `Falta: ${label.toLowerCase()}`;
    if (!Number.isInteger(p.n)) return 'La cantidad debe ser un número entero';
    if (p.shape === 'corona' && p.t >= p.d) return 'El tubo debe ser más angosto que el molde';
    return null;
  }

  const FR = { '½': .5, '¼': .25, '¾': .75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': .125, '⅜': .375, '⅝': .625, '⅞': .875 };
  const G = '[½¼¾⅓⅔⅛⅜⅝⅞]';
  const NUM = `(?:\\d+\\s+\\d+\\/\\d+|\\d+\\/\\d+|\\d+\\s*${G}|${G}|\\d+(?:[.,]\\d+)?)`;
  function parseNum(s) {
    s = String(s).trim();
    let m;
    if ((m = s.match(/^(?:(\d+)\s+)?(\d+)\/(\d+)$/))) return +m[3] ? (+m[1] || 0) + m[2] / m[3] : NaN;
    if ((m = s.match(new RegExp(`^(\\d*)\\s*(${G})$`)))) return (+m[1] || 0) + FR[m[2]];
    if (/^[1-9]\d{0,2}\.\d{3}$/.test(s)) return +s.replace('.', ''); // 1.000 = mil
    return /^\d+([.,]\d*)?$/.test(s) ? +s.replace(',', '.') : NaN;
  }

  const UNITS = [
    ['g', 1, 'g|grs?|gramos?'], ['g', 1000, 'kgs?|kilos?|kilogramos?'],
    ['ml', 1, 'ml|cc|mililitros?'], ['ml', 1000, 'l|lts?|litros?'],
    ['cdta', 1, 'cdtas?|cditas?|cucharaditas?'], ['cdta', 3, 'cdas?|cucharadas?'],
    ['cdta', 48, 'tazas?|tzs?'], ['oz', 1, 'oz|onzas?'], ['lb', 1, 'lbs?|libras?'],
  ];
  const UNIT_RE = UNITS.map(u => u[2]).join('|');
  function toUnit(q, u) {
    if (!u) return { qty: q, unit: '' };
    const x = UNITS.find(x => new RegExp(`^(?:${x[2]})$`, 'i').test(u));
    return { qty: q * x[1], unit: x[0] };
  }
  function parseLine(raw) {
    const text = raw.trim().replace(/^[-•*–]\s*/, '');
    if (!text) return null;
    const fixed = { text, qty: null, unit: '', name: text };
    let m = text.match(new RegExp(`^(${NUM})\\s*(?:(${UNIT_RE})(?![\\p{L}])\\.?)?\\s*(.*)$`, 'iu'));
    if (m) {
      if (/^([-–]|[ao]\s*\d|[\/.,]?\d|%)/.test(m[3])) return fixed; // rangos: "2-3 manzanas"
      const q = parseNum(m[1]);
      if (!(q > 0) || (!m[2] && !m[3])) return fixed;
      return { text, ...toUnit(q, m[2]), name: m[3].replace(/^de\s+/i, '') };
    }
    m = text.match(new RegExp(`^([^\\d½¼¾⅓⅔⅛⅜⅝⅞]+?)[\\s:–-]+(${NUM})\\s*(?:(${UNIT_RE})\\.?)?$`, 'iu'));
    const q = m && parseNum(m[2]);
    return q > 0 ? { text, ...toUnit(q, m[3]), name: m[1] } : fixed;
  }
  const parseIngredients = t => t.split('\n').map(parseLine).filter(Boolean);

  const dec = (x, d = 0) => x.toLocaleString('es', { maximumFractionDigits: d, useGrouping: false });
  const GLYPHS = [[0, ''], [.125, '⅛'], [.25, '¼'], [1 / 3, '⅓'], [.5, '½'], [2 / 3, '⅔'], [.75, '¾'], [1, '']];
  function frac(x, allowed) {
    const w = Math.floor(x + 1e-9), r = x - w;
    const opts = GLYPHS.filter(g => g[0] === 0 || g[0] === 1 || allowed.includes(g[1]));
    const b = opts.reduce((a, g) => Math.abs(g[0] - r) < Math.abs(a[0] - r) ? g : a);
    const whole = b[0] === 1 ? w + 1 : w;
    return { v: whole + (b[0] === 1 ? 0 : b[0]), s: (whole || (b[1] ? '' : '0')) + b[1] };
  }
  function weight(x) {
    if (x < 1) return dec(Math.max(x, .1), 1);
    if (x < 10) return dec(Math.round(x * 2) / 2, 1);
    return dec(x < 200 ? Math.round(x) : Math.round(x / 5) * 5);
  }
  function spoons(t) {
    if (t < .1) return 'una pizca';
    if (t < 2.9) { const f = frac(t, '⅛¼½¾'); return `${f.s} ${f.v > 1 ? 'cucharaditas' : 'cucharadita'}`; }
    if (t < 11.5) { const f = frac(t / 3, '½'); return `${f.s} ${f.v > 1 ? 'cucharadas' : 'cucharada'}`; }
    const f = frac(t / 48, '¼⅓½⅔¾'); return `${f.s} ${f.v > 1 ? 'tazas' : 'taza'}`;
  }
  const EGG = [[/^huevos?\b/i, 50, 'sin cáscara'], [/^claras?\b/i, 33, ''], [/^yemas?\b/i, 18, '']];
  const PL = { limón: 'limones', unidad: 'unidades' };
  for (const w of 'huevo clara yema lata sobre paquete barra pizca manzana banana naranja zanahoria cambur plátano vaso'.split(' ')) PL[w] = w + 's';
  function agree(name, v) {
    return name.replace(/^\p{L}+/u, w => {
      const l = w.toLowerCase();
      if (v > 1) return PL[l] || w;
      const s = Object.keys(PL).find(k => PL[k] === l);
      return s || w;
    });
  }
  // → { qty, name, note }
  function scaleIngredient(i, k) {
    if (i.qty == null) return { qty: '', name: i.name, note: '' };
    const x = i.qty * k;
    if (i.unit === 'g' || i.unit === 'ml') return { qty: `${weight(x)} ${i.unit}`, name: i.name, note: '' };
    if (i.unit === 'cdta') return { qty: spoons(x), name: i.name, note: '' };
    if (i.unit) return { qty: `${dec(x, x < 10 ? 2 : 1)} ${i.unit}`, name: i.name, note: '' };
    const egg = EGG.find(e => e[0].test(i.name));
    let f = frac(x, egg ? '½' : '¼½¾');
    if (/^pizcas?\b/i.test(i.name)) f = frac(Math.max(1, Math.round(x)), '');
    if (!f.v) f = { v: .25, s: egg ? 'menos de ½' : '¼' };
    const off = egg && Math.abs(f.v - x) > .03 || egg && f.v % 1;
    return { qty: f.s, name: agree(i.name, f.v), note: off ? `pesa ${dec(x * egg[1])} g ${egg[2]}`.trim() : '' };
  }
  function describe(p) {
    const c = x => dec(x, 1);
    const s = {
      redondo: () => `redondo de ${c(p.d)} cm`, cuadrado: () => `cuadrado de ${c(p.l)} cm`,
      rectangular: () => `rectangular de ${c(p.l)} × ${c(p.w)} cm`,
      corona: () => `corona de ${c(p.d)} cm (tubo de ${c(p.t)})`, muffin: () => `muffins de ${c(p.d)} cm`,
    }[p.shape]();
    return `${p.shape === 'muffin' ? p.n + ' ' : p.n > 1 ? p.n + ' × ' : ''}${s}, ${c(p.h)} cm de alto`;
  }
  const api = { SHAPES, DEFAULTS, unitVolume, volume, panError, parseNum, parseIngredients, scaleIngredient, describe, dec };
  if (typeof module !== 'undefined') module.exports = api; else root.Calc = api;
})(this);
