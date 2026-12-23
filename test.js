// node test.js
const t = require('assert'), C = require('./calc.js');
const near = (a, b, e = .005) => t(Math.abs(a - b) < e, `${a} ≠ ${b}`);
const r = (d, h, n = 1) => ({ shape: 'redondo', d, h, n });
near(C.volume(r(24, 5)) / C.volume(r(20, 5)), 1.44);
near(C.volume(r(20, 10)) / C.volume(r(20, 5)), 2);
near(C.volume({ shape: 'cuadrado', l: 20, h: 5, n: 1 }) / C.volume(r(20, 5)), 4 / Math.PI);
near(C.volume({ shape: 'corona', d: 24, t: 8, h: 7, n: 1 }), Math.PI * (144 - 16) * 7, .01);
near(C.volume({ shape: 'muffin', d: 7, h: 4, n: 1 }), 118.7, .1);
t(C.panError({ shape: 'corona', d: 20, t: 20, h: 5, n: 1 })); t(C.panError(r(NaN, 5))); t(!C.panError(r(20, 5)));
for (const [s, v] of [['1/2', .5], ['1 1/2', 1.5], ['1½', 1.5], ['2,5', 2.5], ['1.000', 1000], ['0.125', .125]]) near(C.parseNum(s), v);
const one = s => C.parseIngredients(s)[0], sc = (s, k) => { const x = C.scaleIngredient(one(s), k); return [x.qty, x.name, x.note].filter(Boolean).join(' '); };
const cases = [
  ['200 g de harina', 1.44, '290 g harina'], ['- 200gr harina', .5, '100 g harina'], ['Harina: 200 g', 2, '400 g Harina'],
  ['1 kg azúcar', .5, '500 g azúcar'], ['1/2 taza de leche', 2, '1 taza leche'], ['1 taza de leche', 1.5, '1½ tazas leche'],
  ['1 taza de aceite', .125, '2 cucharadas aceite'], ['2 cdtas polvo de hornear', 1.5, '1 cucharada polvo de hornear'],
  ['1 cdta. de sal', .5, '½ cucharadita sal'], ['1 cucharadita de vainilla', .05, 'una pizca vainilla'],
  ['4 huevos', 1.5, '6 huevos'], ['4 huevos', 1.44, '6 huevos pesa 288 g sin cáscara'], ['4 huevos', .25, '1 huevo'],
  ['3 huevos', .5, '1½ huevos pesa 75 g sin cáscara'], ['2-3 manzanas', 2, '2-3 manzanas'], ['Sal al gusto', 3, 'Sal al gusto'],
  ['1 limón', 2, '2 limones'], ['2 latas de leche condensada', .5, '1 lata de leche condensada'],
  ['1 pizca de sal', 1.4, '1 pizca de sal'], ['2 limones', 1, '2 limones'], ['1 litro de leche', .25, '250 ml leche'],
];
for (const [s, k, e] of cases) t.strictEqual(sc(s, k), e, s);
const P = require('./pro.js'), its = C.parseIngredients('200 g harina\n4 huevos\n100 g mantequilla');
const txt = (ty, p, k) => P.guide(ty, its, p, k).flat(2).join(' ');
for (const ty of Object.keys(P.TYPES)) for (const s of Object.keys(C.SHAPES)) t(!/undefined|NaN/.test(txt(ty, { shape: s, ...C.DEFAULTS[s] }, 1)));
t(/dos tandas/.test(txt('mantequilla', r(30, 8), 3))); t(/divídela entre 2/.test(txt('mantequilla', r(20, 5, 2), 2)));
t(/ranura/.test(txt('otra', { shape: 'corona', ...C.DEFAULTS.corona }, 1)));
console.log('ok');
