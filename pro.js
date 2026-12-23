// Guía profesional: reglas de técnica según tipo de masa, ingredientes, molde y escala.
(function (root) {
  const TYPES = {
    mantequilla: 'Tortas de mantequilla o aceite', esponjosa: 'Bizcochuelos y esponjosas', chocolate: 'Brownies y chocolate',
    queso: 'Tortas de queso horneadas', muffin: 'Muffins y cupcakes', levadura: 'Masas con levadura', otra: 'Otras recetas',
  };
  const BY_TYPE = {
    mantequilla: { mix: ['Agrega la harina en tres partes y apaga la batidora apenas deje de verse. Batir de más endurece la miga.'],
      done: ['Está lista cuando el palillo sale limpio, o a 96–98 °C en el centro.'],
      finish: ['Pincélala tibia con almíbar ligero (mitad agua, mitad azúcar, en peso) para una miga más jugosa.'] },
    esponjosa: { mix: ['Bate los huevos con el azúcar hasta que, al levantar el batidor, la cinta tarde unos segundos en hundirse.', 'Incorpora la harina tamizada con espátula y movimientos envolventes. Hornea enseguida: el aire se pierde al esperar.'],
      done: ['Está lista cuando vuelve a su lugar al tocarla y se despega apenas del borde. No abras el horno antes de los dos tercios del tiempo.'],
      finish: ['Déjala reposar envuelta unas horas antes de cortarla en capas, y humedécelas con almíbar.'] },
    chocolate: { mix: ['Mezcla solo hasta unir los secos. Una pizca de café soluble realza el chocolate sin que se note.'],
      done: ['En brownies, retíralos cuando el palillo salga con migas húmedas. En una torta de chocolate, debe salir limpio.'],
      finish: ['Termina con unas escamas de sal y corta con cuchillo caliente y limpio en cada pasada.'] },
    queso: { mix: ['Usa el queso a temperatura ambiente y bate a velocidad baja: el aire hace que se infle y se agriete.', 'Cuela la mezcla antes de llenar el molde para una textura sedosa.'],
      done: ['Hornea a baño María. Retírala cuando el borde esté firme y el centro tiemble como gelatina.'],
      finish: ['Enfríala dentro del horno apagado con la puerta entreabierta y luego refrigérala toda la noche.'] },
    muffin: { mix: ['Une líquidos y secos con pocas vueltas: unos grumos pequeños están bien.'],
      done: ['Están listos cuando la cúpula vuelve a su lugar al tocarla y el palillo sale limpio.'],
      finish: ['Sácalos del molde a los 5 minutos para que la base no se humedezca.'] },
    levadura: { mix: ['Amasa hasta poder estirar un trozo casi transparente sin que se rompa.', 'Guíate por el volumen y no por el reloj: la masa debe casi duplicarse.'],
      done: ['Está lista a 88–93 °C en el centro.'],
      finish: ['Pincela con mantequilla o almíbar al salir del horno y enfría sobre rejilla antes de cortar.'] },
    otra: { mix: [], done: ['Comprueba el centro, no solo el color de la superficie.'], finish: [] },
  };
  function guide(type, items, pan, factor) {
    const b = BY_TYPE[type] || BY_TYPE.otra, text = items.map(i => i.text).join('\n').toLowerCase(), has = re => re.test(text);
    const muffin = pan.shape === 'muffin', cheese = type === 'queso';
    const prep = ['Pesa todo antes de empezar. Con cantidades escaladas, la balanza es más fiable que las tazas.'];
    if (has(/huevo|clara|yema/)) prep.push('Bate ligeramente los huevos, pésalos y usa los gramos indicados. Tenlos a temperatura ambiente.');
    if (has(/mantequilla|manteca/) && !has(/derretid|fundid/) && type === 'mantequilla') prep.push('La mantequilla debe ceder al dedo sin brillar, a unos 18–20 °C.');
    if (has(/nue(z|ces)|almendra|avellana|pistacho|pecan/)) prep.push('Tuesta los frutos secos unos minutos y enfríalos antes de usarlos.');
    if (has(/ralladura|c[aá]scara de (lim|nar)/)) prep.push('Frota la ralladura con el azúcar entre los dedos: libera los aceites y perfuma toda la masa.');
    if (has(/harina|cacao/)) prep.push('Tamiza juntos los ingredientes secos.');
    const mix = [];
    if (type === 'mantequilla' && has(/mantequilla|manteca/) && !has(/derretid|fundid/)) mix.push('Bate la mantequilla con el azúcar de 4 a 5 minutos, hasta que esté pálida y esponjosa. Agrega el huevo poco a poco para que no se corte.');
    mix.push(...b.mix);
    if (has(/ar[aá]ndano|fresa|frutilla|frambuesa|cereza|mora|pasas|manzana|durazno|melocot/)) mix.push('Seca la fruta, pásala por un poco de la harina de la receta y agrégala al final para que no se vaya al fondo.');
    if (factor > 2) mix.push('Es una cantidad grande: no llenes el tazón de la batidora más de la mitad. Si no cabe, prepárala en dos tandas.');
    if (factor < .6) mix.push('Es una cantidad pequeña: usa un tazón angosto para que el batidor alcance la mezcla, y vigila el batido porque avanza más rápido.');
    const mold = [];
    if (pan.shape === 'corona') mold.push('Engrasa con brocha cada ranura y el tubo con mantequilla blanda, enharina y sacude el exceso. Llena hasta tres cuartos como máximo.');
    else if (muffin) mold.push('Usa capacillos y reparte con cuchara de helado, hasta dos tercios o tres cuartos de cada hueco.');
    else mold.push('Engrasa el molde y forra la base con papel de hornear.');
    if (type === 'esponjosa' && !muffin) mold.push('Si es chiffon o torta de ángel, no engrases el molde: la masa necesita agarrarse para subir. Enfríala boca abajo.');
    if (pan.n > 1 && !muffin) mold.push(`Pesa la mezcla total y divídela entre ${pan.n} para que todas las tortas queden iguales.`);
    if (['cuadrado', 'rectangular'].includes(pan.shape)) mold.push('Lleva la mezcla hacia las esquinas y deja el centro apenas más bajo para que suba pareja.');
    const oven = ['Precalienta al menos 20 minutos y hornea en la rejilla central. Un termómetro de horno evita sorpresas.'];
    if (!muffin && !cheese && pan.shape !== 'corona' && (pan.h >= 8 || Math.max(pan.d || 0, pan.l || 0) >= 28))
      oven.push('Por el tamaño, baja el horno unos 10–15 °C y dale más tiempo. Envolver el molde con una tira de tela húmeda, bien ajustada y lejos de la llama o resistencia, ayuda a que suba plana.');
    if (pan.n > 1 && !muffin) oven.push('Deja espacio entre los moldes y gíralos cuando la masa ya esté firme.');
    oven.push(...b.done);
    const finish = [];
    if (!muffin && !cheese && type !== 'levadura') finish.push(pan.shape === 'corona' ? 'Espera 10–15 minutos y desmolda. Antes se rompe; después se pega.' : 'Espera 10–15 minutos, desmolda y enfría por completo sobre rejilla antes de decorar.');
    finish.push(...(muffin && type !== 'muffin' && !cheese ? ['Sácalos del molde a los 5 minutos y enfríalos sobre rejilla.'] : b.finish));
    finish.push('Para servir como en restaurante, combina tres contrastes: algo cremoso, algo crujiente y algo ácido. Por ejemplo, crema poco dulce, praliné y fruta fresca.');
    return [['Antes de empezar', prep], ['La mezcla', mix], ['El molde', mold], ['El horno', oven], ['El acabado', finish]].filter(s => s[1].length);
  }
  const api = { TYPES, guide };
  if (typeof module !== 'undefined') module.exports = api; else root.Pro = api;
})(this);
