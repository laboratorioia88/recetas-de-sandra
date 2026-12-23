const { SHAPES, DEFAULTS, unitVolume, volume, panError, parseNum, parseIngredients, scaleIngredient, describe, dec } = Calc;
const { TYPES, guide } = Pro;
const typeOf = r => Object.hasOwn(TYPES, r.type || '') ? r.type : 'otra';
const KEY = 'recetas-v1';
const EXAMPLE = {
  id: 'ejemplo', type: 'mantequilla', title: 'Torta de vainilla (ejemplo)',
  ingredients: '200 g de harina leudante\n200 g de azúcar\n200 g de mantequilla\n4 huevos\n1 cucharadita de vainilla\n1 pizca de sal',
  steps: 'Batir la mantequilla con el azúcar hasta que esté cremosa.\nAgregar los huevos de a uno y la vainilla.\nIncorporar la harina con la sal, sin batir de más.\nHornear hasta que un palillo salga limpio.',
  bake: '180 °C, 35 a 40 minutos', pan: { shape: 'redondo', d: 20, h: 5, n: 1 },
};
const app = document.getElementById('app');
let recipes, storageOk = true;
try { recipes = JSON.parse(localStorage.getItem(KEY)); } catch { storageOk = false; }
if (!Array.isArray(recipes)) recipes = [EXAMPLE];

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(recipes)); storageOk = true; } catch { storageOk = false; }
  navigator.storage?.persist?.().catch(() => {});
}
function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k === 'value') e.value = v;
    else if (v != null) e.setAttribute(k, v);
  }
  e.append(...kids.flat().filter(k => k != null));
  return e;
}
function show(...kids) { app.replaceChildren(...kids.filter(Boolean)); scrollTo(0, 0); }
// Botón que pide un segundo toque antes de borrar algo
function armed(label, ask, cls, fn, needs = () => true) {
  let on = false;
  const b = h('button', { type: 'button', class: cls, onclick() {
    if (on || !needs()) return fn();
    on = true; b.textContent = ask;
    setTimeout(() => { on = false; b.textContent = label; }, 4000);
  } }, label);
  return b;
}

// ---- Dibujos ----
const svg = (box, inner, cls, label) => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', box); if (cls) s.setAttribute('class', cls);
  if (label) { s.setAttribute('role', 'img'); s.setAttribute('aria-label', label); } else s.setAttribute('aria-hidden', 'true');
  s.innerHTML = inner; return s; // inner solo lleva números y clases fijas
};
const width = p => p.shape === 'cuadrado' || p.shape === 'rectangular' ? p.l : p.d;
const depth = p => p.shape === 'rectangular' ? p.w : width(p);
function topView(p, x, y, c) {
  if (p.shape === 'cuadrado' || p.shape === 'rectangular')
    return `<rect class="${c}" x="${x - p.l / 2}" y="${y - depth(p) / 2}" width="${p.l}" height="${depth(p)}" rx="${p.l / 25}"/>`;
  const ring = r => `M${x - r},${y}a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0`;
  return `<path class="${c}" fill-rule="evenodd" d="${ring(p.d / 2)}${p.shape === 'corona' ? ring(p.t / 2) : ''}"/>`;
}
const ICONS = { redondo: { d: 22 }, cuadrado: { l: 21 }, rectangular: { l: 24, w: 15 }, corona: { d: 23, t: 8 } };
const icon = s => svg('-1 -1 26 26', s === 'muffin'
  ? [[6, 6], [18, 6], [6, 18], [18, 18]].map(([x, y]) => topView({ shape: s, d: 10 }, x, y, 'c')).join('')
  : topView({ shape: s, ...ICONS[s] }, 12, 12, 'c'));
// Molde nuevo (lleno) sobre el original (punteado), a escala: desde arriba y de lado
function figure(from, to) {
  const W = Math.max(width(from), width(to)), D = Math.max(depth(from), depth(to)), H = Math.max(from.h, to.h);
  const gap = W * .18, tall = Math.max(D, H);
  const side = (p, c) => {
    const w = width(p), b = p.shape === 'muffin' ? w * .75 : w, x = W * 1.5 + gap, y = tall / 2 + H / 2;
    return `<path class="${c}" d="M${x - w / 2},${y - p.h}H${x + w / 2}L${x + b / 2},${y}H${x - b / 2}Z"/>`;
  };
  const m = W * .03;
  return svg(`${-m} ${-m} ${W * 2 + gap + 2 * m} ${tall + 2 * m}`,
    topView(to, W / 2, tall / 2, 'c') + topView(from, W / 2, tall / 2, 'o') + side(to, 'c') + side(from, 'o'),
    'fig', 'Tu molde comparado con el original, desde arriba y de lado');
}

// ---- Selector de molde ----
function panPicker(pan, onchange) {
  const box = h('div');
  const field = (k, label, unit) => {
    const i = h('input', { inputmode: unit ? 'decimal' : 'numeric', autocomplete: 'off', value: pan[k] > 0 ? dec(pan[k], 2) : '',
      onfocus() { i.select(); }, oninput() { pan[k] = parseNum(i.value); onchange(); } });
    return h('label', {}, label, h('span', { class: 'unit' }, i, unit ? h('i', {}, unit) : null));
  };
  const draw = () => {
    box.replaceChildren(
      h('div', { class: 'shapes', role: 'group', 'aria-label': 'Forma del molde' }, Object.keys(SHAPES).map(s =>
        h('button', { type: 'button', 'aria-pressed': String(pan.shape === s), onclick() {
          if (pan.shape === s) return;
          const height = pan.h, muffin = s === 'muffin' || pan.shape === 'muffin';
          for (const k of Object.keys(pan)) delete pan[k];
          Object.assign(pan, { shape: s }, DEFAULTS[s], !muffin && height > 0 ? { h: height } : {});
          draw(); onchange();
          box.querySelector('[aria-pressed=true]').focus({ preventScroll: true });
        } }, icon(s), SHAPES[s].name))),
      h('div', { class: 'sizes' },
        SHAPES[pan.shape].fields.map(([k, l]) => field(k, l, 'cm')),
        field('h', pan.shape === 'muffin' ? 'Altura del muffin' : 'Altura de la torta', 'cm'),
        field('n', pan.shape === 'muffin' ? '¿Cuántos muffins?' : '¿Cuántos moldes?')));
  };
  draw();
  return { el: box, draw };
}

// ---- Pantallas ----
function home() {
  const list = h('div', { class: 'index' });
  const fill = q => {
    const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const hits = recipes.filter(r => norm(r.title + ' ' + TYPES[typeOf(r)] + ' ' + r.ingredients).includes(norm(q))).sort((a, b) => a.title.localeCompare(b.title, 'es'));
    list.replaceChildren(...Object.keys(TYPES).flatMap(t => {
      const group = hits.filter(r => typeOf(r) === t);
      return group.length ? [h('h2', {}, TYPES[t] + ' ', h('span', { class: 'soft' }, String(group.length))),
        h('ul', { class: 'list' }, group.map(r => h('li', {}, h('button', { onclick: () => view(r) }, h('strong', {}, r.title), h('span', { class: 'soft' }, 'Molde ' + describe(r.pan))))))] : [];
    }));
    if (!hits.length) list.append(h('p', { class: 'soft' }, recipes.length ? 'Ninguna receta coincide con la búsqueda.' : 'Todavía no hay recetas. Agrega la primera con el botón de arriba.'));
  };
  fill('');
  const msg = h('p', { class: 'soft', role: 'status' }, 'Las recetas se guardan solo en este teléfono. Guarda una copia de vez en cuando.');
  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: '', async onchange() {
    try {
      const ok = r => r && typeof r.id === 'string' && ['title', 'ingredients', 'steps', 'bake'].every(k => typeof r[k] === 'string') && r.pan && Object.hasOwn(SHAPES, r.pan.shape) && !panError(r.pan);
      const data = JSON.parse(await file.files[0].text());
      if (!Array.isArray(data) || !data.every(ok)) throw 0;
      // Nunca pisa una receta distinta: si el contenido cambió, entra como copia
      let added = 0;
      for (const r of data) {
        const mine = recipes.find(x => x.id === r.id);
        if (mine && JSON.stringify(mine) === JSON.stringify(r)) continue;
        recipes.push(mine ? { ...r, id: newId(), title: r.title + ' (copia)' } : r); added++;
      }
      save(); fill(''); msg.textContent = added ? `Recetas agregadas: ${added}.` : 'Ya tenías todas esas recetas.';
    } catch { msg.textContent = 'Ese archivo no es una copia de recetas válida. No se cambió nada.'; }
    file.value = '';
  } });
  show(h('h1', {}, 'Índice de recetas'),
    storageOk ? null : h('p', { class: 'err' }, 'Este navegador no permite guardar: las recetas se perderán al cerrar.'),
    h('button', { class: 'main', onclick: () => edit() }, 'Nueva receta'),
    recipes.length > 5 ? h('label', {}, 'Buscar', h('input', { type: 'search', oninput: e => fill(e.target.value) })) : null,
    list, h('h2', {}, 'Copia de seguridad'), msg,
    h('div', { class: 'row' }, h('button', { onclick: () => backup(msg) }, 'Guardar copia'), h('button', { onclick: () => file.click() }, 'Cargar copia'), file));
}
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
async function backup(msg) {
  const f = new File([JSON.stringify(recipes, null, 1)], `recetas-${new Date().toISOString().slice(0, 10)}.json`, { type: 'application/json' });
  if (navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = h('a', { href: URL.createObjectURL(f), download: f.name });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  msg.textContent = 'Copia descargada.';
}

function view(r) {
  const pan = { ...r.pan }, items = parseIngredients(r.ingredients);
  const result = h('section', { class: 'result' });
  const pro = h('section');
  const update = () => {
    pro.replaceChildren();
    const err = panError(pan);
    if (err) return result.replaceChildren(h('p', { class: 'err' }, err));
    const k = volume(pan) / volume(r.pan), same = Math.abs(k - 1) < .005;
    const tips = [];
    if (pan.shape === 'muffin') {
      const fit = Math.floor(volume(r.pan) / unitVolume(pan) + 1e-6);
      if (fit > 0 && fit !== pan.n) tips.push(h('div', { class: 'tip' }, `La receta sin cambios alcanza para unos ${fit} muffins de este tamaño. `,
        h('button', { class: 'plain', onclick() { pan.n = fit; picker.draw(); update(); } }, `Hacer ${fit}`)));
    } else tips.push(h('p', { class: 'soft' }, `Usa un molde con paredes de al menos ${dec(Math.ceil(pan.h + 1))} cm para que no se derrame.`));
    let time = '';
    if (pan.shape !== r.pan.shape || Math.abs(pan.h / r.pan.h - 1) > .1 || Math.abs(width(pan) / width(r.pan) - 1) > .1) {
      if (pan.shape === 'muffin' && r.pan.shape !== 'muffin') time = 'Los muffins se hornean bastante más rápido que una torta: empieza a revisar temprano.';
      else if (pan.h > r.pan.h * 1.1 || (r.pan.shape === 'muffin' && pan.shape !== 'muffin')) time = 'Va a tardar más que la original. Si se dora antes de cocinarse por dentro, cúbrela con papel aluminio.';
      else if (pan.h < r.pan.h * .9) time = 'Al ser más baja se cocina más rápido: empieza a revisar antes.';
      else time = 'Con otro molde el tiempo puede cambiar: revisa con un palillo.';
    }
    result.replaceChildren(
      h('h2', {}, 'Para tu molde'),
      h('p', { class: 'factor' }, same ? 'La receta tal cual' : `${dec(k, 2)} veces la receta`),
      h('p', { class: 'soft' }, 'Molde ' + describe(pan)),
      figure(r.pan, pan),
      h('p', { class: 'soft' }, 'Relleno: tu molde. Punteado: el original.'),
      ...tips,
      h('ul', { class: 'ing' }, items.map(i => {
        const s = same ? null : scaleIngredient(i, k);
        if (!s || !s.qty) return h('li', {}, h('span', { class: 'full' }, i.text));
        return h('li', {}, h('b', {}, s.qty), h('span', {}, s.name, s.note ? h('small', {}, s.note) : null));
      })),
      ...(r.bake || time ? [h('h2', { style: 'margin-top:24px' }, 'Horno')] : []),
      r.bake ? h('p', {}, same ? r.bake : 'Receta original: ' + r.bake) : '',
      time ? h('p', { class: 'tip' }, time) : '');
    pro.replaceChildren(h('h2', {}, 'Guía profesional para este molde'),
      h('p', { class: 'soft' }, 'Técnica para acompañar tu receta. Si algo no coincide con ella, manda la receta.'),
      h('ol', { class: 'pro' }, guide(typeOf(r), items, pan, k).map(([stage, tips]) =>
        h('li', {}, h('h3', {}, stage), h('ul', {}, tips.map(t => h('li', {}, t)))))));
  };
  const picker = panPicker(pan, update);
  update();
  show(h('div', { class: 'top' }, h('button', { class: 'plain', onclick: home }, '‹ Recetas'), h('button', { class: 'plain', onclick: () => edit(r) }, 'Editar')),
    h('h1', {}, r.title), h('p', { class: 'soft' }, 'Receta original: molde ' + describe(r.pan)),
    h('h2', {}, '¿Qué molde vas a usar?'), picker.el, result,
    r.steps ? h('h2', {}, 'Preparación') : null, r.steps ? h('ol', { class: 'steps' }, r.steps.split('\n').map(s => s.trim().replace(/^(\d+[.)-]+\s+|[-•*]\s*)/, '')).filter(Boolean).map(s => h('li', {}, s))) : null,
    /[\d½¼¾⅓⅔]\s*(g|gr|kg|ml|l|tazas?|cdas?|cdtas?|cucharad\w*|huevos?|claras?|yemas?)\b/i.test(r.steps) ? h('p', { class: 'tip' }, 'Ojo: las cantidades escritas dentro de los pasos son las originales. Usa las de la lista de arriba.') : null,
    pro);
}

function edit(r) {
  const pan = r ? { ...r.pan } : { shape: 'redondo', ...DEFAULTS.redondo };
  const title = h('input', { value: r?.title || '', autocomplete: 'off' });
  const ing = h('textarea', { rows: 8, placeholder: '200 g de harina\n1/2 taza de leche\n3 huevos', oninput: () => preview() }); ing.value = r?.ingredients || '';
  const type = h('select', {}, Object.entries(TYPES).map(([k, v]) => h('option', { value: k }, v)));
  type.value = r ? typeOf(r) : 'mantequilla';
  const steps = h('textarea', { rows: 7 }); steps.value = r?.steps || '';
  const bake = h('input', { value: r?.bake || '', placeholder: '180 °C, 40 minutos', autocomplete: 'off' });
  const err = h('p', { class: 'err', role: 'alert' });
  const prev = h('p', { class: 'soft' });
  function preview() {
    const bad = parseIngredients(ing.value).filter(i => i.qty == null).map(i => `“${i.text}”`);
    prev.textContent = bad.length ? `Sin una cantidad clara, quedará igual en todos los moldes: ${bad.join(', ')}` : '';
  }
  preview();
  const state = () => JSON.stringify([title.value, type.value, ing.value, steps.value, bake.value, pan]);
  const start = state(), leave = () => r ? view(r) : home();
  const picker = panPicker(pan, () => {});
  show(h('div', { class: 'top' }, armed('‹ Volver', 'Se pierden los cambios. ¿Salir?', 'plain', leave, () => state() !== start)),
    h('h1', {}, r ? 'Editar receta' : 'Nueva receta'),
    h('label', {}, 'Nombre', title),
    h('label', {}, 'Tipo (ordena el índice y define los consejos)', type),
    h('label', {}, 'Ingredientes, uno por línea', ing), prev,
    h('label', {}, 'Preparación, un paso por línea', steps),
    h('label', {}, 'Horno: temperatura y tiempo', bake),
    h('h2', {}, '¿Para qué molde es esta receta?'),
    h('p', { class: 'soft' }, 'Pon la altura que alcanza la torta ya horneada. Si no la sabes, 5 cm es un buen punto de partida.'),
    picker.el, err,
    h('div', { class: 'row' }, h('button', { class: 'main', onclick() {
      const e = !title.value.trim() ? 'Falta el nombre' : !parseIngredients(ing.value).length ? 'Faltan los ingredientes' : panError(pan);
      if (e) { err.textContent = e; return; }
      const n = { id: r?.id || newId(), title: title.value.trim(), type: type.value, ingredients: ing.value.trim(), steps: steps.value.trim(), bake: bake.value.trim(), pan };
      if (r) recipes[recipes.indexOf(r)] = n; else recipes.push(n);
      save(); storageOk ? view(n) : home();
    } }, 'Guardar receta'),
    r ? armed('Borrar receta', 'Toca otra vez para borrar', 'danger', () => { recipes.splice(recipes.indexOf(r), 1); save(); home(); }) : null));
}

home();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
