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
    { name: 'Centro técnico', price: 4500, fame: 200, rent: 130, cap: 3, shelf: 32, buyers: 6, desc: '+3 clientes al día, muchos más compradores y venta de portátiles.' }
  ];
  G.localRent = (L) => Math.round(L.rent * G.RENT_DAYS); // recibo del local cada G.RENT_DAYS días
  G.localOf = (s) => G.locals[Math.min(G.locals.length - 1, S(s).local || 0)];

  /* ---------- servicios: se contratan una vez y suben la cuota que pagas con el alquiler ---------- */
  G.services = [
    { id: 'pickup', name: 'Recogida a domicilio', price: 40, fee: 9, local: 0, desc: 'Un mensajero trae aparatos de otros barrios: +1 cliente al día.' },
    { id: 'express', name: 'Servicio exprés', price: 30, fee: 6, local: 1, desc: 'Atraes a la gente con prisa: el doble de urgencias, y pagan un 40 % más en vez de un 30 %.' },
    { id: 'card', name: 'Datáfono', price: 60, fee: 5, local: 1, desc: 'La mitad de los clientes paga con tarjeta: cobro exacto, sin billetes que contar ni fiados.' },
    { id: 'warranty', name: 'Garantía de 6 meses', price: 80, fee: 10, local: 1, desc: 'Aceptan mejor los precios caros. A cambio, una chapuza vuelve casi seguro.' },
    { id: 'helper', name: 'Aprendiz', price: 150, fee: 30, local: 2, desc: 'Resuelve encargos sencillos por su cuenta: entre 18 y 30 € al día. Cobra su sueldo con el alquiler.' }
  ];
  G.svcById = (id) => G.services.find((v) => v.id === id);
  G.hasSvc = (id, s) => (S(s).svc || []).includes(id);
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

  /* ---------- fungibles: lo que se gasta al trabajar y hay que reponer ----------
     tool: herramienta que lo usa · uses: usos por envase · price: precio en la Tienda.
     Pedido desde el banco, a mitad de un encargo, cuesta RUSH_CONS veces más. */
  G.cons = [
    { id: 'iso', tool: 'brush', name: 'Alcohol isopropílico', unit: 'limpiezas', uses: 8, price: 4, ico: '🧴', desc: 'La brocha lo gasta en cada limpieza.' },
    { id: 'tin', tool: 'iron', name: 'Estaño', unit: 'soldaduras', uses: 20, price: 5, ico: '🧵', desc: 'Cada punto que sueldas gasta hilo, salga bien o mal.' },
    { id: 'paste', tool: 'hotair', name: 'Pasta de soldar', unit: 'soldaduras', uses: 10, price: 7, ico: '💉', desc: 'El aire caliente la necesita para soldar componentes SMD.' },
    { id: 'bath', tool: 'ultra', name: 'Líquido de ultrasonidos', unit: 'baños', uses: 5, price: 6, ico: '🫧', desc: 'El líquido de la cubeta se ensucia con cada placa.' }
  ];
  G.CONS_MAX = 3;    // envases que caben en el cajón
  G.RUSH_CONS = 1.5; // recargo del pedido urgente desde el banco
  G.consById = (id) => G.cons.find((c) => c.id === id);
  G.consOfTool = (tool) => G.cons.find((c) => c.tool === tool);
  G.consLeft = (id, s) => { const v = (S(s).cons || {})[id]; return v == null ? G.consById(id).uses : v; }; // sin estrenar: envase lleno
  G.consFull = (id, s) => G.consLeft(id, s) + G.consById(id).uses > G.consById(id).uses * G.CONS_MAX;
  G.consAdd = (id, s) => { s = S(s); s.cons = s.cons || {}; s.cons[id] = G.consLeft(id, s) + G.consById(id).uses; };
  G.shelfCap = (s) => G.localOf(s).shelf + ((S(s).ups || []).includes('rack') ? 4 : 0);
  G.buyersCap = (s) => G.localOf(s).buyers + ((S(s).ups || []).includes('neon') ? 1 : 0);

  /* ---------- objetivos: metas largas con premio en caja ---------- */
  const ROMAN = ['I', 'II', 'III', 'IV'];
  const chain = (id, name, desc, get, steps) => steps.map((st, i) => ({ id: id + (i + 1), chain: id, name: name + ' ' + ROMAN[i], desc: desc.replace('{n}', st[0]), get, max: st[0], reward: st[1] }));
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
    one('local', 'El mejor local', 'Múdate al Centro técnico.', (s) => s.local || 0, G.locals.length - 1, 500)
  );
  const claimed = (s, g) => (S(s).claimed || []).includes(g.id);
  // de cada cadena, el primer escalón que queda por cobrar
  G.goalsOpen = (s) => { const seen = {}; return G.goals.filter((g) => !claimed(s, g) && !seen[g.chain] && (seen[g.chain] = 1)); };
  G.goalsReady = (s) => G.goalsOpen(s).filter((g) => g.get(S(s)) >= g.max);
  G.goalsDone = (s) => G.goals.filter((g) => claimed(s, g)).length;
})();
