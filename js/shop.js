/* Fix It Now — negocio: productos en venta, local, servicios, equipamiento y objetivos */
(function () {
  'use strict';
  const G = window.G;
  const S = (s) => s || G.state;

  /* ---------- productos que se venden en el mostrador ----------
     cost: lo que te cuesta al por mayor · price: precio de venta · tier: fama necesaria
     local: nivel de local necesario · devs: aparatos a cuyo dueño le pega (venta cruzada) */
  G.goods = [
    { id: 'air', name: 'Aire comprimido', ask: 'un bote de aire comprimido', cost: 3, price: 7, tier: 1, col: '#2f7fd0', ico: '💨', kind: 'can', devs: ['laptop', 'console', 'handheld', 'mobo', 'router', 'mouse'], note: 'También lo gastas tú en el taller: quita el polvo en un instante.' },
    { id: 'cells', name: 'Pilas AA (pack de 4)', ask: 'pilas AA', cost: 1.5, price: 4, tier: 1, col: '#d9a520', ico: '🔋', devs: ['remote', 'mouse'] },
    { id: 'lamp', name: 'Bombilla LED nueva', ask: 'una bombilla LED', cost: 2, price: 5, tier: 1, col: '#e6dfc4', ico: '💡', devs: ['bulb'] },
    { id: 'cable', name: 'Cable USB‑C trenzado', ask: 'un cable USB‑C que aguante', cost: 2.5, price: 8, tier: 1, col: '#4a5160', ico: '🔌', devs: ['phone', 'pad', 'handheld', 'speaker', 'watch', 'drone'] },
    { id: 'charger', name: 'Cargador rápido 30 W', ask: 'un cargador rápido', cost: 7, price: 17, tier: 2, col: '#dfe2e8', ico: '⚡', devs: ['phone', 'laptop', 'handheld', 'speaker'] },
    { id: 'mouse', name: 'Ratón inalámbrico', ask: 'un ratón inalámbrico', cost: 6, price: 15, tier: 2, col: '#30343b', ico: '🖱️', devs: ['mouse', 'laptop'] },
    { id: 'kb', name: 'Teclado mecánico', ask: 'un teclado mecánico', cost: 16, price: 35, tier: 2, col: '#5a3fa0', ico: '⌨️', devs: ['laptop', 'mobo'] },
    { id: 'case', name: 'Funda y cristal templado', ask: 'una funda con cristal templado', cost: 3, price: 12, tier: 3, col: '#2a9d8f', ico: '📱', devs: ['phone'] },
    { id: 'buds', name: 'Auriculares Bluetooth', ask: 'unos auriculares Bluetooth', cost: 11, price: 27, tier: 3, col: '#eeeeee', ico: '🎧', devs: ['phone', 'speaker', 'watch'] },
    { id: 'pbank', name: 'Batería externa', ask: 'una batería externa', cost: 9, price: 22, tier: 3, col: '#1f2a44', ico: '🔋', devs: ['phone', 'handheld', 'drone', 'watch'] },
    { id: 'gpad', name: 'Mando inalámbrico', ask: 'un mando para la consola', cost: 26, price: 52, tier: 3, col: '#c0392b', ico: '🎮', devs: ['pad', 'console'] },
    { id: 'ssd', name: 'SSD de 1 TB', ask: 'un SSD de un tera', cost: 36, price: 65, tier: 4, col: '#0f6f4f', ico: '💾', devs: ['laptop', 'mobo', 'console'] },
    { id: 'nhh', name: 'Consola portátil nueva', ask: 'una consola portátil nueva', cost: 140, price: 209, tier: 3, local: 2, col: '#e0483c', ico: '🕹️', devs: ['handheld'] },
    { id: 'nphone', name: 'Móvil nuevo', ask: 'un móvil nuevo, algo sencillo', cost: 120, price: 185, tier: 3, local: 2, col: '#2f5388', ico: '📱', devs: ['phone'] },
    { id: 'nlap', name: 'Portátil nuevo de 14″', ask: 'un portátil nuevo para trabajar', cost: 390, price: 549, tier: 4, local: 3, col: '#8d939c', ico: '💻', devs: ['laptop'] }
  ];
  // productos y venta cruzada para la gama ampliada (teclados, torres, tablets, teles, cafeteras, robots…)
  const at = (id) => G.goods.findIndex((g) => g.id === id);
  G.goods.splice(at('cable') + 1, 0,
    { id: 'descal', name: 'Descalcificador de cafeteras', ask: 'descalcificador para la cafetera', cost: 2.5, price: 7, tier: 1, col: '#3f9a8a', ico: '🧴', kind: 'can', devs: ['capsule'] },
    { id: 'hdmi', name: 'Cable HDMI 2.1', ask: 'un cable HDMI bueno', cost: 3, price: 10, tier: 2, col: '#3a3f4a', ico: '📺', devs: ['tv', 'console', 'retro', 'gpu', 'tower'] });
  G.goods.splice(at('kb') + 1, 0,
    { id: 'tpaste', name: 'Pasta térmica', ask: 'una jeringa de pasta térmica', cost: 3, price: 9, tier: 2, col: '#9aa3ad', ico: '🧪', devs: ['tower', 'gpu', 'laptop', 'console'] },
    { id: 'vkit', name: 'Filtros y cepillos de robot', ask: 'recambios para el robot aspirador', cost: 6, price: 15, tier: 2, col: '#5a8f4d', ico: '🧹', devs: ['vacuum'] });
  const ALSO = { air: ['tower', 'gpu', 'keyboard', 'vacuum', 'retro', 'tv'], cells: ['tv', 'retro'], cable: ['tablet', 'headset', 'keyboard'], charger: ['tablet', 'headset'], mouse: ['tower', 'keyboard'],
    kb: ['tower', 'keyboard', 'tablet'], case: ['tablet'], buds: ['tablet', 'headset'], pbank: ['tablet', 'headset'], gpad: ['retro', 'tower'], ssd: ['tower'] };
  Object.keys(ALSO).forEach((id) => { const g = G.goods[at(id)]; if (g) g.devs = (g.devs || []).concat(ALSO[id]); });
  // la placa base y la gráfica vienen dentro del PC de sobremesa (js/devices7.js)
  G.goods.forEach((g) => { if (g.devs) g.devs = g.devs.map((d) => (G.devices[d] ? d : 'tower')).filter((d, i, a) => a.indexOf(d) === i); });
  G.goodById = (id) => G.goods.find((g) => g.id === id);
  G.goodsCount = (s) => Object.values(S(s).goods || {}).reduce((a, b) => a + b, 0);

  /* ---------- el local: más alquiler a cambio de más gente ----------
     price: traspaso (pago único) · fame: fama mínima para que te lo alquilen · rent: alquiler en € por día.
     El alquiler depende del local que TÚ eliges, no de la fama: quien empieza despacio no se ahoga y
     quien va sobrado decide cuándo se complica la vida. */
  G.locals = [
    { name: 'Puesto de barrio', price: 0, fame: 0, rent: 5, cap: 0, shelf: 6, buyers: 2, desc: 'Un local pequeño en una calle tranquila.' },
    { name: 'Local a pie de calle', price: 500, fame: 20, rent: 25, cap: 1, shelf: 12, buyers: 3, desc: 'Pasa más gente por delante: +1 cliente al día, más compradores y sitio para 12 productos.' },
    { name: 'Tienda en la avenida', price: 2000, fame: 70, rent: 60, cap: 2, shelf: 20, buyers: 4, desc: '+2 clientes al día y vitrina con llave: puedes vender móviles y consolas nuevos.' },
    { name: 'Centro técnico', price: 4500, fame: 200, rent: 130, cap: 3, shelf: 32, buyers: 6, desc: '+3 clientes al día, muchos más compradores y venta de portátiles.' },
    { name: 'Gran centro de reparación', price: 9000, fame: 400, rent: 240, cap: 4, shelf: 44, buyers: 8, helper: 2, desc: '+4 clientes al día, escaparate doble y un segundo puesto de trabajo: el aprendiz lleva dos encargos a la vez.' }
  ];
  G.localRent = (L) => Math.round(L.rent * G.RENT_DAYS); // recibo del local cada G.RENT_DAYS días
  G.localOf = (s) => G.locals[Math.min(G.locals.length - 1, S(s).local || 0)];

  /* ---------- servicios: se contratan una vez y suben la cuota que pagas con el alquiler ---------- */
  G.services = [
    { id: 'pickup', name: 'Recogida a domicilio', price: 40, fee: 9, local: 0, desc: 'Un mensajero trae aparatos de otros barrios: +1 cliente al día.' },
    { id: 'express', name: 'Servicio exprés', price: 30, fee: 6, local: 1, desc: 'Atraes a la gente con prisa: el doble de urgencias, y pagan un 40 % más en vez de un 30 %.' },
    { id: 'card', name: 'Datáfono', price: 60, fee: 5, local: 1, desc: 'La mitad de los clientes paga con tarjeta: cobro exacto, sin billetes que contar ni fiados.' },
    { id: 'warranty', name: 'Garantía de 6 meses', price: 80, fee: 10, local: 1, desc: 'Aceptan mejor los precios caros. A cambio, una chapuza vuelve casi seguro.' },
    { id: 'helper', name: 'Aprendiz', price: 150, fee: 30, local: 2, desc: 'Con el presupuesto aceptado, le pasas el encargo en el mostrador: lo hace por su cuenta y ese cliente no gasta uno de tus turnos. Cobra sin propina y a veces la lía; con cada encargo aprende. Mientras está libre, entra más trabajo de su nivel.' }
  ];
  G.svcById = (id) => G.services.find((v) => v.id === id);
  G.hasSvc = (id, s) => (S(s).svc || []).includes(id);
  /* El aprendiz: le pasas encargos con el presupuesto ya aceptado. Empieza con lo fácil y, con cada entrega,
     se atreve con más y falla menos. base: riesgo de liarla según el nivel del encargo; mult: lo que baja con el oficio.
     time: clientes que tarda en entregar.
     En un taller con fama casi todo lo que entra es difícil y el aprendiz se quedaría mirando (de novato, 1 cliente de cada 12).
     Por eso, mientras tiene un hueco libre, uno de cada tres clientes trae algo de su nivel: corre la voz de que lo sencillo sale rápido. */
  G.HELPER = { time: 2, base: [0, 0.15, 0.28, 0.42], mult: [1, 0.68, 0.42], draw: 0.34, // draw: parte de los clientes que trae algo de su nivel mientras está libre
    levels: [{ name: 'novato', at: 0, tier: 2 }, { name: 'con soltura', at: 3, tier: 3 }, { name: 'oficial', at: 10, tier: 3 }] };
  G.helperLevel = (s) => { const n = S(s).helperOk || 0; return G.HELPER.levels.reduce((a, l, i) => (n >= l.at ? i : a), 0); };
  G.helperCap = (s) => G.localOf(s).helper || 1; // encargos que lleva a la vez
  G.helperCan = (f, s) => f.tier <= G.HELPER.levels[G.helperLevel(s)].tier && f.tools.every((t) => S(s).tools.includes(t));
  G.helperRisk = (f, s) => G.cents(G.HELPER.base[Math.min(3, f.tier)] * G.HELPER.mult[G.helperLevel(s)]);
  G.rushMul = () => (G.hasSvc('express') ? 1.4 : 1.3);
  // lo que toca pagar cada G.RENT_DAYS días
  G.rentFor = (s) => {
    s = S(s);
    const base = G.localRent(G.localOf(s));
    const fees = G.services.filter((v) => G.hasSvc(v.id, s)).reduce((a, v) => a + v.fee, 0);
    return { base, fees, total: base + fees };
  };
  const baseCap = G.dayCapFor;
  G.dayCapFor = (s) => baseCap(s) + G.localOf(s).cap + (G.hasSvc('pickup', s) ? 1 : 0);

  /* ---------- equipamiento del taller (compra única) ---------- */
  G.ups = [
    { id: 'edriver', name: 'Atornillador eléctrico', price: 85, ico: '🔩', desc: 'Quita y pone tornillos en la mitad de tiempo.' },
    { id: 'rack', name: 'Expositor de mostrador', price: 45, ico: '🗄️', desc: '+4 huecos para productos en venta.' },
    { id: 'coffee', name: 'Cafetera para clientes', price: 90, ico: '☕', desc: 'Esperan de buen humor mientras diagnosticas: aceptan mejor el precio después de abrir.' },
    { id: 'till', name: 'Caja registradora', price: 110, ico: '🧾', desc: 'Al cobrar, marca cuánto dinero ha dejado el cliente sobre el mostrador.' },
    { id: 'neon', name: 'Rótulo de neón', price: 160, ico: '✨', desc: 'Se te ve desde la otra acera: un comprador más cada día.' }
  ];
  G.upById = (id) => G.ups.find((u) => u.id === id);
  /* decoración: se ve en el local y mejora el ambiente (cada pieza, +1 punto de propina) */
  G.decor = [
    { id: 'plant', name: 'Planta colgante', price: 90, ico: '🪴', desc: 'Un poto en el escaparate. Un local cuidado invita a dejar propina.' },
    { id: 'lights', name: 'Guirnalda de luces', price: 180, ico: '💡', desc: 'Bombillas de colores sobre la puerta: al anochecer el taller se ve desde lejos.' },
    { id: 'cat', name: 'Gato de la suerte', price: 350, ico: '🐱', desc: 'Saluda a los clientes desde el mostrador. Dicen que llama al dinero.' },
    { id: 'trophy', name: 'Trofeo al mejor taller', price: 900, ico: '🏆', desc: 'El premio del gremio, bien a la vista en la estantería.' },
    { id: 'fish', name: 'Acuario', price: 2400, ico: '🐠', desc: 'Nadie tiene prisa mirando peces. El capricho del local.' }
  ];
  G.decorById = (id) => G.decor.find((d) => d.id === id);
  G.hasDecor = (id, s) => (S(s).decor || []).includes(id);
  G.tipRate = (s) => 0.15 + 0.01 * (S(s).decor || []).length; // la propina de un trabajo perfecto
  /* sucursales: con el Gran centro puedes abrir talleres en otros barrios; cada una cuesta más que la anterior */
  G.BRANCH = { base: 6000, mul: 1.5, income: 25, local: 4 };
  G.branchPrice = (s) => Math.round((G.BRANCH.base * Math.pow(G.BRANCH.mul, S(s).branches || 0)) / 500) * 500;
  G.branchIncome = (s) => (S(s).branches || 0) * G.BRANCH.income;

  /* ---------- fungibles: lo que se gasta al trabajar y hay que reponer ----------
     tool: herramienta que lo usa · uses: usos por envase · price: precio en la Tienda.
     Pedido desde el banco, a mitad de un encargo, cuesta RUSH_CONS veces más. */
  G.cons = [
    { id: 'iso', tool: 'brush', name: 'Alcohol isopropílico', short: 'alcohol', unit: 'limpiezas', uses: 8, price: 4, ico: '🧴', desc: 'La brocha lo gasta en cada limpieza.' },
    { id: 'tin', tool: 'iron', name: 'Estaño', short: 'estaño', unit: 'soldaduras', uses: 20, price: 5, ico: '🧵', desc: 'Cada punto que sueldas gasta hilo, salga bien o mal.' },
    { id: 'paste', tool: 'hotair', also: ['bga'], name: 'Pasta de soldar', short: 'pasta de soldar', unit: 'soldaduras', uses: 10, price: 7, ico: '💉', desc: 'El aire caliente y la estación de reballing la necesitan para soldar.' },
    { id: 'bath', tool: 'ultra', name: 'Líquido de ultrasonidos', short: 'líquido de la cubeta', unit: 'baños', uses: 5, price: 6, ico: '🫧', desc: 'El líquido de la cubeta se ensucia con cada placa.' }
  ];
  G.CONS_MAX = 3;    // envases que caben en el cajón
  G.RUSH_CONS = 1.5; // recargo del pedido urgente desde el banco
  G.consById = (id) => G.cons.find((c) => c.id === id);
  G.consOfTool = (tool) => G.cons.find((c) => c.tool === tool || (c.also || []).includes(tool));
  G.consOwned = (c, s) => [c.tool].concat(c.also || []).some((t) => S(s).tools.includes(t)); // tienes alguna herramienta que lo gasta
  G.consLeft = (id, s) => { const v = (S(s).cons || {})[id]; return v == null ? G.consById(id).uses : v; }; // sin estrenar: envase lleno
  G.consFull = (id, s) => G.consLeft(id, s) + G.consById(id).uses > G.consById(id).uses * G.CONS_MAX;
  G.consAdd = (id, s) => { s = S(s); s.cons = s.cons || {}; s.cons[id] = G.consLeft(id, s) + G.consById(id).uses; };
  /* ---------- lo que cuesta de verdad un arreglo ----------
     Cada uso de un fungible vale lo que cuesta el envase entre sus usos; el bote de aire, lo que pagaste por él. */
  G.consUnit = (id) => (id === 'air' ? G.goodById('air').cost : G.cents(G.consById(id).price / G.consById(id).uses));
  G.consValue = (used) => G.cents(Object.keys(used || {}).reduce((t, id) => t + used[id] * G.consUnit(id), 0));
  G.consText = (used) => Object.keys(used || {}).filter((id) => used[id] > 0).map((id) => (id === 'air' ? 'aire comprimido' : G.consById(id).short) + ' ×' + used[id]).join(' · ');
  // fungibles de un arreglo bien hecho: lo juega el solucionador sobre un aparato de prueba (no toca la partida)
  const estCache = {};
  G.consEstimate = (f, own) => {
    own = own || S().tools; const key = f.id + '|' + own.join(',');
    if (!estCache[key]) {
      const job = new G.Job(f, { rnd: () => 0 });
      for (let n = 0; n < 400; n++) { const r = G.runStep(job, job.solve(own)); if (r.consumed) job.useCons(r.consumed); if (r.done) break; }
      estCache[key] = job.used;
    }
    return estCache[key];
  };
  // qué clase de trabajo se cobra en la mano de obra
  G.workKind = (f) => (f.tools.includes('bga') ? 'reballing' : f.tools.includes('hotair') ? 'microsoldadura' : f.fix === 'reflow' ? 'repaso de soldaduras'
    : f.fix === 'clean' ? (f.cleanTool === 'ultra' ? 'limpieza en cubeta' : 'limpieza') : f.tools.includes('iron') ? 'soldadura' : 'cambio de pieza');
  G.shelfCap = (s) => G.localOf(s).shelf + ((S(s).ups || []).includes('rack') ? 4 : 0);
  G.buyersCap = (s) => G.localOf(s).buyers + ((S(s).ups || []).includes('neon') ? 1 : 0);

  /* ---------- maestría: cada aparato que reparas te hace especialista en él ----------
     Con 3, 10 y 25 reparaciones de un mismo aparato subes a bronce, plata y oro: premio en caja y
     un pequeño sobreprecio permanente en sus presupuestos (a quien sabe, se le paga mejor). */
  G.MAST = [{ n: 3, name: 'Bronce', col: '#c98a4b', bonus: 0.04 }, { n: 10, name: 'Plata', col: '#b9c0c9', bonus: 0.08 }, { n: 25, name: 'Oro', col: '#f0b93a', bonus: 0.12 }];
  G.devTier = (id) => Math.min.apply(null, G.faults.filter((f) => f.dev === id).map((f) => f.tier));
  G.mastCount = (id, s) => {
    s = S(s);
    if (!s.mast) { // partida anterior a la maestría: cuenta una reparación por cada tipo de avería ya resuelto
      s.mast = {}; Object.keys(s.kinds || {}).forEach((k) => { const f = G.faultById(k); if (f) s.mast[f.dev] = (s.mast[f.dev] || 0) + 1; });
    }
    return s.mast[id] || 0;
  };
  G.mastLevel = (id, s) => { const n = G.mastCount(id, s); return G.MAST.filter((m) => n >= m.n).length; };
  G.mastBonus = (id, s) => { const l = G.mastLevel(id, s); return l ? G.MAST[l - 1].bonus : 0; };
  G.mastPrize = (id, lvl) => Math.round(([10, 30, 80][lvl - 1] * (0.5 + 0.5 * G.devTier(id))) / 5) * 5;
  G.mastAdd = (id, s) => { // suma una reparación; devuelve el nivel recién alcanzado, si lo hay
    s = S(s); const l0 = G.mastLevel(id, s); s.mast[id] = G.mastCount(id, s) + 1;
    const l1 = G.mastLevel(id, s); return l1 > l0 ? { level: l1, name: G.MAST[l1 - 1].name, prize: G.mastPrize(id, l1), bonus: G.MAST[l1 - 1].bonus } : null;
  };
  G.mastTotal = (lvl, s) => Object.keys(G.devices).filter((id) => G.mastLevel(id, s) >= lvl).length;

  /* ---------- el parte del día: algunos días pasa algo en el barrio ----------
     match(f): averías que ese día llegan más (peso ×w) y se pagan mejor (×pay) · cap: clientes de más o de menos
     buyers: compradores extra · rush: multiplica las urgencias · sky: cómo se ve la calle desde el mostrador */
  const partName = (f) => [].concat(f.part).map((p) => G.devices[f.dev].byId[p].name).join(' ').toLowerCase();
  const devIn = (list) => (f) => list.includes(f.dev);
  G.events = [
    { id: 'heat', name: 'Ola de calor', ico: '🌡️', sky: 'heat', w: 4, pay: 1.2, match: (f) => (f.fix === 'clean' && f.cleanTool !== 'ultra') || /ventilador|disipador|pasta/.test(partName(f)),
      desc: 'Cuarenta grados a la sombra: todo se recalienta. Llegan más aparatos ahogados de polvo o con el ventilador roto, y hoy pagan un 20 % más por tenerlos funcionando.' },
    { id: 'rain', name: 'Tormenta', ico: '🌧️', sky: 'rain', w: 6, pay: 1.15, cap: -1, tool: 'ultra', match: (f) => f.cleanTool === 'ultra',
      desc: 'Llueve a mares: entra un cliente menos, pero los que vienen traen aparatos mojados, que se pagan un 15 % mejor.' },
    { id: 'power', name: 'Apagón de anoche', ico: '⚡', w: 4, pay: 1.15, match: (f) => f.dev === 'bulb' || /fuente|driver|condensador|alimentaci|corriente|regulador|mosfet|fusible/.test(partName(f)),
      desc: 'La luz se fue y volvió con un pico de tensión: hoy llegan fuentes, condensadores y bombillas fundidas, un 15 % mejor pagadas.' },
    { id: 'school', name: 'Vuelta a clase', ico: '🎒', w: 4, pay: 1.1, match: devIn(['laptop', 'tablet', 'keyboard', 'tower', 'mouse', 'router']),
      desc: 'Mañana empiezan las clases y medio barrio descubre que su ordenador no arranca: más portátiles, tablets, teclados y torres (+10 %).' },
    { id: 'games', name: 'Estreno del juego del año', ico: '🎮', w: 4, pay: 1.1, rush: 1.6, match: devIn(['console', 'pad', 'handheld', 'retro', 'headset', 'tower']),
      desc: 'Sale el juego que todos esperaban: consolas, mandos, gráficas y auriculares, y con prisa por jugar esta noche (más urgencias, +10 %).' },
    { id: 'match', name: 'Día de partido', ico: '⚽', w: 5, pay: 1.1, rush: 2, match: devIn(['tv', 'remote', 'router', 'speaker']),
      desc: 'Esta noche hay final: teles, mandos, routers y altavoces… y todos lo quieren antes del pitido inicial (el doble de urgencias, +10 %).' },
    { id: 'fair', name: 'Mercadillo en la calle', ico: '🎪', cap: 2, buyers: 2,
      desc: 'Han cortado la calle para el mercadillo y pasa el doble de gente por la puerta: +2 clientes y +2 compradores.' },
    { id: 'sales', name: 'Rebajas', ico: '🏷️', buyers: 3, upsell: 0.2,
      desc: 'Todo el mundo sale a comprar: +3 compradores y la venta cruzada entra mucho mejor. Buen día para tener la estantería llena.' },
    { id: 'lote', name: 'Encargo de empresa', ico: '🏢', lote: 3,
      desc: 'Una empresa del barrio trae {n} encargos de «{dev}». Si los entregas todos con 4 ★ o más, paga un 25 % extra por el lote y lo cuenta (+3 de fama).' }
  ];
  G.eventById = (id) => G.events.find((e) => e.id === id);
  G.EVENT_FROM = 5;    // primer día en que puede haber parte
  G.EVENT_RATE = 0.5;  // uno de cada dos días pasa algo
  // el parte de hoy (o null): se guarda en la partida para que no cambie al recargar
  G.evToday = (s) => { s = S(s); return s.ev && s.ev.day === s.day ? G.eventById(s.ev.id) : null; };
  G.evName = (s) => { s = S(s); const e = G.evToday(s); return e ? e.desc.replace('{n}', s.ev.n).replace('{dev}', s.ev.dev ? G.devices[s.ev.dev].name : '') : ''; };
  // sortea el parte al abrir el día; rnd permite fijarlo en las pruebas
  G.evRoll = (s, rnd) => {
    s = S(s); rnd = rnd || Math.random; const last = s.ev && s.ev.id; s.ev = null;
    if (s.tutorial || s.day < G.EVENT_FROM || rnd() >= G.EVENT_RATE) return null;
    const T = G.tierOf(s.rep), can = G.faults.filter((f) => f.tier <= T && f.tools.every((t) => s.tools.includes(t)));
    const ok = G.events.filter((e) => e.id !== last && (!e.tool || s.tools.includes(e.tool)) && (!e.match || can.filter(e.match).length >= 3) && (!e.buyers || s.done >= 2));
    if (!ok.length) return null;
    const e = ok[Math.floor(rnd() * ok.length)]; s.ev = { id: e.id, day: s.day };
    if (e.lote) { // un aparato del que sepas reparar al menos dos averías
      const devs = Object.keys(G.devices).filter((d) => can.filter((f) => f.dev === d).length >= 2);
      if (!devs.length) { s.ev = null; return null; }
      s.ev.dev = devs[Math.floor(rnd() * devs.length)]; s.ev.n = e.lote; s.ev.left = e.lote; s.ev.ok = 0; s.ev.sum = 0; s.ev.seen = 0;
    }
    return e;
  };
  G.evMatch = (f, s) => { const e = G.evToday(s); return !!(e && e.match && e.match(f)); };
  G.evPay = (f, s) => (G.evMatch(f, s) ? G.evToday(s).pay || 1 : 1);
  // lote de empresa: mientras queden encargos (y paciencia), el siguiente cliente trae ese aparato
  G.loteDev = (s) => { s = S(s); const e = G.evToday(s); return e && e.lote && s.ev.left > 0 && s.ev.seen < s.ev.n + 2 ? s.ev.dev : null; };

  /* ---------- objetivos: metas largas con premio en caja ---------- */
  const ROMAN = ['I', 'II', 'III', 'IV', 'V'];
  const chain = (id, name, desc, get, steps) => steps.map((st, i) => ({ id: id + (i + 1), chain: id, name: name + ' ' + ROMAN[i], desc: desc.replace('{n}', st[0]).replace(/\{s\}/g, st[0] === 1 ? '' : 's').replace(/\{es\}/g, st[0] === 1 ? '' : 'es'), get, max: st[0], reward: st[1] }));
  const one = (id, name, desc, get, max, reward) => [{ id, chain: id, name, desc, get, max, reward }];
  G.goals = [].concat(
    chain('fix', 'Manitas', 'Completa {n} reparaciones.', (s) => s.done, [[10, 15], [40, 50], [100, 140], [250, 400]]),
    chain('perf', 'Pulso firme', 'Entrega {n} reparaciones perfectas (5★).', (s) => s.perfect, [[5, 15], [25, 60], [75, 200]]),
    chain('sell', 'Vendedor', 'Vende {n} productos.', (s) => s.sold || 0, [[5, 10], [30, 60], [100, 220]]),
    chain('find', 'Ojo clínico', 'Descubre {n} averías ocultas.', (s) => s.found || 0, [[3, 15], [15, 70], [40, 200]]),
    chain('rush', 'Contrarreloj', 'Entrega {n} urgencias a tiempo.', (s) => s.rushOk || 0, [[3, 15], [15, 80]]),
    chain('reg', 'Clientela fiel', 'Ten {n} clientes habituales a la vez.', (s) => (s.regulars || []).length, [[3, 30], [6, 90]]),
    chain('kind', 'Lo he visto todo', 'Repara {n} tipos de avería distintos.', (s) => Object.keys(s.kinds || {}).length, [[10, 25], [25, 80], [G.faults.length, 300]]),
    one('devs', 'De todo un poco', 'Repara al menos una vez cada tipo de aparato.', (s) => Object.keys(s.devsDone || {}).length, Object.keys(G.devices).length, 120),
    one('tools', 'Taller completo', 'Consigue todas las herramientas.', (s) => s.tools.length, G.tools.length, 150),
    one('stars', 'Cinco estrellas', 'Llega a 4,8 ★ de media con 10 reseñas o más.', (s) => ((s.reviews || []).length >= 10 && G.rating(s) >= 4.8 ? 1 : 0), 1, 100),
    one('local', 'El mejor local', 'Múdate al Centro técnico.', (s) => s.local || 0, 3, 500),
    one('local5', 'Imperio del destornillador', 'Múdate al Gran centro de reparación.', (s) => s.local || 0, 4, 1200),
    chain('fame', 'Boca a boca', 'Llega a {n} de fama.', (s) => s.rep, [[60, 30], [130, 80], [260, 200], [500, 450], [900, 1000]]),
    chain('bronze', 'Aprendiz de todo', 'Consigue la maestría de bronce en {n} aparatos.', (s) => G.mastTotal(1, s), [[4, 40], [12, 150], [Object.keys(G.devices).length, 400]]),
    chain('gold', 'Maestro de taller', 'Consigue la maestría de oro en {n} aparato{s}.', (s) => G.mastTotal(3, s), [[1, 60], [5, 250], [12, 700], [Object.keys(G.devices).length, 2000]]),
    chain('lote', 'Proveedor de confianza', 'Completa {n} encargo{s} de empresa sin un fallo.', (s) => s.lotes || 0, [[1, 40], [5, 180], [15, 500]]),
    chain('helper', 'Buen maestro', 'Tu aprendiz entrega {n} encargo{s}.', (s) => s.helperOk || 0, [[5, 30], [25, 120], [80, 400]]),
    chain('branch', 'Franquicia', 'Ten {n} sucursal{es} abierta{s}.', (s) => s.branches || 0, [[1, 300], [3, 1000], [6, 3000]]),
    one('decor', 'Con mucho gusto', 'Compra toda la decoración del local.', (s) => (s.decor || []).length, G.decor.length, 300),
    one('bga', 'Cirugía mayor', 'Completa una reparación de reballing (nivel 6).', (s) => s.bgaDone || 0, 1, 250)
  );
  const claimed = (s, g) => (S(s).claimed || []).includes(g.id);
  // de cada cadena, el primer escalón que queda por cobrar
  G.goalsOpen = (s) => { const seen = {}; return G.goals.filter((g) => !claimed(s, g) && !seen[g.chain] && (seen[g.chain] = 1)); };
  G.goalsReady = (s) => G.goalsOpen(s).filter((g) => g.get(S(s)) >= g.max);
  G.goalsDone = (s) => G.goals.filter((g) => claimed(s, g)).length;
})();
