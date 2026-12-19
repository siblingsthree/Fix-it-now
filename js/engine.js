/* Fix It Now — motor de reparación: estado del encargo, acciones, comprobación y solucionador */
(function () {
  'use strict';
  const G = window.G;
  const GOOD = (s) => s === 'ok' || s === 'burnt';
  // una soldadura fría conduce… de momento: el aparato pasa la prueba, pero puede volver
  const HOLDS = (s) => GOOD(s) || s === 'cold';
  const DRIVER = { ph: 'ph', ph0: 'precision', torx: 'precision', tri: 'precision', sec: 'security' };
  const HEADNAME = { ph: 'Phillips', ph0: 'Phillips de precisión', torx: 'Torx', tri: 'tri‑punta', sec: 'de seguridad' };
  // cómo va soldada cada pieza: con qué se calienta y qué se le dice a quien se equivoca de herramienta
  const HEAT = {
    iron: { name: 'soldador', wrong: 'Esto se trabaja con el soldador, punto a punto.', stuck: 'Desuelda todos sus puntos con el soldador.', off: 850 },
    hotair: { name: 'aire caliente', wrong: 'Componente SMD: necesita aire caliente.', stuck: 'Caliéntalo con aire caliente.', off: 1300 },
    bga: { name: 'estación de reballing', wrong: 'Es un chip BGA: las bolas de estaño van debajo. Necesita la estación de reballing.', stuck: 'Caliéntalo con la estación de reballing.', off: 2100 }
  };
  const toolName = (id) => (G.toolById(id) || { name: id }).name;
  const plugTools = (p) => (p.tiny ? ['tweezers', 'spudger'] : ['hand', 'tweezers', 'spudger']);
  G.SOLDER = { lo: 0.5, hi: 0.8, dur: 1700, max: 1.2 };
  // las mejoras con vídeo vienen incluidas con la compra «Sin anuncios»
  G.hasPerk = (id) => !!((G.iap && G.iap.owned() && G.perkById && G.perkById(id)) || (G.state && G.state.perks && G.state.perks.includes(id)));
  G.hasUp = (id) => !!(G.state && G.state.ups && G.state.ups.includes(id));
  const partsOf = (f) => [].concat(f.part);
  /* Segunda avería que puede esconder un aparato: otra del mismo aparato, en otra pieza, que puedas
     reparar con lo que tienes y que se pueda descubrir (suciedad o daño a la vista, o midiendo). */
  G.extraFor = function (fault, own, tier) {
    const dev = G.devices[fault.dev], mine = partsOf(fault);
    const seen = (f) => f.fix === 'clean' || partsOf(f).every((id) => dev.byId[id].defectLevel === 0 || (dev.byId[id].meter && own.includes('multimeter')));
    return G.faults.filter((f) => f.dev === fault.dev && (f.view || '') === (fault.view || '') && f.id !== fault.id && f.fix !== 'reflow' && f.tier <= tier && f.tools.every((t) => own.includes(t)) &&
      !partsOf(f).some((id) => mine.includes(id)) && seen(f));
  };

  /* ---------- aparato manoseado: llega ya abierto por alguien que no sabía (el cliente, su cuñado u otro taller) ----------
     Una lista de estropicios. Todos quedan a la vista al hacer la reparación normal (sea cual sea la pieza
     averiada) y se arreglan con tus herramientas:
       screws    faltan tornillos (se han perdido: salen nuevos de tu caja)
       stripped  tornillos pasados de rosca: cuesta sacarlos y salen para tirar
       plug      un conector se quedó sin enchufar
       loose     una pieza viene desmontada, en una bolsita, con sus tornillos
       cover     falta una tapa (y sus tornillos): hay que pedir otra
       solder    un pegote de estaño: soldadura fría en una pieza que no es la averiada
       flux      una placa pringada de flux o pegamento: no funciona hasta limpiarla
       junk      algo suelto dentro (un tornillo ajeno, una moneda…): si se queda, acabará en cortocircuito
     Y los que piden herramientas de rescate:
       chewed    tornillos con la cabeza comida: el destornillador patina. Con el extractor salen limpios;
                 sin él, solo a lo bruto y marcando la carcasa
       scratch   una tapa rayada de abrirla haciendo palanca con un cuchillo: se pule con el kit de pulido
       trace     una pista de la placa sulfatada, cortada por un tornillo largo o arrancada al desoldar:
                 se rasca con el kit de pistas y se le tiende un puente con el soldador */
  const BOTCH = { // recargo mínimo · parte del precio · peso si lo abrió el cliente · peso si viene de otro taller
    screws: [3, 0.08, 5, 3], stripped: [3, 0.08, 2, 4], plug: [4, 0.1, 4, 3], junk: [3, 0.08, 3, 2],
    solder: [5, 0.14, 3, 1], flux: [4, 0.1, 1, 3], loose: [6, 0.16, 2, 3], cover: [5, 0.1, 0.5, 4],
    chewed: [4, 0.1, 1.5, 3], scratch: [4, 0.1, 3, 2], trace: [8, 0.2, 1, 2.5]
  };
  const BLOCKS = { plug: 1, loose: 1, flux: 1, trace: 1 }; // sin arreglarlo, el aparato no funciona
  const KEEPS = { screws: 1, cover: 1, solder: 1, junk: 1, scratch: 1 }; // si el cliente no lo paga, se queda como vino
  const TRACE = { sulfate: 'sulfatada', screw: 'cortada por un tornillo largo', pad: 'arrancada al desoldar' }; // cómo se estropeó la pista
  G.TRACE = TRACE;
  const JUNK = { screw: 'un tornillo que no es de este aparato', coin: 'una moneda de 5 céntimos', clip: 'un clip doblado', pick: 'un trozo de púa de plástico' };
  G.JUNK = JUNK;
  const shapeArea = (sh) => (sh.r != null ? Math.PI * sh.r * sh.r : sh.rx != null ? Math.PI * sh.rx * sh.ry : sh.w * sh.h);
  // lo que cuesta pedir una tapa que no venía (las tapas no se venden como recambio de avería)
  G.coverPrice = (p) => (p.price != null ? p.price : Math.max(2, Math.round(shapeArea(p.shape) / 40000)));
  const botchCache = {};
  // qué queda a la vista, qué tornillos se quitan y qué piezas salen al reparar la avería, valga para cualquiera de sus piezas posibles
  function botchScan(fault) {
    if (botchCache[fault.id]) return botchCache[fault.id];
    const all = G.tools.map((t) => t.id), dev = G.devices[fault.dev], targets = partsOf(fault);
    const both = (a, b) => { if (!a) return b; Object.keys(a).forEach((id) => { if (!b[id]) delete a[id]; }); return a; };
    let seen = null, undone = null, removed = null, start = null;
    targets.forEach((tg, k) => {
      const job = new Job(fault, { rnd: () => (k + 0.01) / targets.length }), sh = {}, un = {}, rm = {}, st0 = {};
      const look = () => dev.parts.forEach((p) => { if (job.shown(p.id)) sh[p.id] = 1; });
      dev.parts.forEach((p) => { if (job.shown(p.id) && job.st[p.id].on) st0[p.id] = 1; }); // a la vista nada más llegar
      look();
      for (let n = 0; n < 300; n++) { const st = job.solve(all); if (st.a === 'unscrew') un[st.part] = 1; if (st.a === 'remove') rm[st.part] = 1; const r = G.runStep(job, st); look(); if (r.done) break; }
      seen = both(seen, sh); undone = both(undone, un); removed = both(removed, rm); start = both(start, st0);
    });
    return (botchCache[fault.id] = { seen: seen || {}, undone: undone || {}, removed: removed || {}, start: start || {} });
  }
  /* Estropicios posibles en este encargo: {kind, pool, n, pads?, touch}. «touch» es lo que ocupa cada uno,
     para que dos a la vez no pisen la misma pieza. */
  G.botchOptions = function (fault, own) {
    const dev = G.devices[fault.dev], P = dev.byId, sc = botchScan(fault), targets = partsOf(fault), out = [];
    const can = (id) => { const p = P[id]; return p.kind === 'screw' ? own.includes(DRIVER[p.head]) : p.kind === 'plug' ? plugTools(p).some((t) => own.includes(t)) : true; };
    const hangs = (id) => dev.parts.some((q) => q.kind !== 'screw' && (q.rides === id || q.needs.includes(id))); // otra pieza depende de esta
    // tornillos que la reparación quita de todos modos: el hueco se ve seguro. De cada tapa o pieza faltan (o están pasados) uno o dos
    const byHold = {};
    dev.parts.forEach((p) => { if (p.kind === 'screw' && sc.undone[p.id] && can(p.id)) (byHold[p.holds] = byHold[p.holds] || []).push(p.id); });
    Object.keys(byHold).forEach((h) => {
      const l = byHold[h];
      if (l.length >= 2) out.push({ kind: 'screws', pool: l, n: l.length >= 4 ? 2 : 1, touch: [h] });
      out.push({ kind: 'stripped', pool: l, n: l.length >= 3 ? 2 : 1, touch: [h] });
      out.push({ kind: 'chewed', pool: l, n: 1, touch: [h] }); // sin extractor también sale, a lo bruto
    });
    dev.parts.forEach((p) => {
      if (p.kind === 'plug' && sc.seen[p.id] && can(p.id) && !targets.includes(p.of)) out.push({ kind: 'plug', pool: [p.id], n: 1, touch: [p.id] });
      if (p.kind === 'module' && sc.seen[p.id] && !targets.includes(p.id) && !p.pads && !p.fixed && !p.nest && p.tool && p.tool.some((t) => own.includes(t)) && p.locks.every(can) &&
        !dev.parts.some((q) => q.rides === p.id || (q.needs.includes(p.id) && (q.kind === 'plug' ? !can(q.id) : q.kind !== 'screw')))) {
        out.push({ kind: 'loose', pool: [p.id], n: 1, touch: [p.id].concat(dev.parts.filter((q) => q.kind === 'plug' && q.needs.includes(p.id)).map((q) => q.id)) });
      }
      if (p.pads && p.heat === 'iron' && p.kind !== 'board' && sc.seen[p.id] && !targets.includes(p.id) && own.includes('iron')) out.push({ kind: 'solder', pool: [p.id], n: 1, pads: Math.min(2, p.pads.length), touch: [p.id] });
      // una tapa que la reparación quita de todos modos y de la que no cuelga nada: puede no venir
      if (p.kind === 'cover' && sc.removed[p.id] && !hangs(p.id) && p.locks.every((l) => P[l].kind === 'screw' && can(l))) out.push({ kind: 'cover', pool: [p.id], n: 1, touch: [p.id] });
      // la tapa que se ve desde fuera, rayada de abrirla con lo que hubiera a mano
      if (p.kind === 'cover' && sc.start[p.id] && own.includes('polish')) out.push({ kind: 'scratch', pool: [p.id], n: 1, touch: [p.id] });
      if (p.kind === 'board' && sc.seen[p.id] && !sc.removed[p.id]) {
        out.push({ kind: 'junk', pool: [p.id], n: 1, touch: ['junk', 'spot:' + p.id] });
        if (!targets.includes(p.id) && own.includes('brush')) out.push({ kind: 'flux', pool: [p.id], n: 1, touch: ['flux'] });
        if (!targets.includes(p.id) && own.includes('trace') && own.includes('iron') && traceSpots(G.vdev(dev, p.id), p.id).length) out.push({ kind: 'trace', pool: [p.id], n: 1, touch: ['trace', 'spot:' + p.id] });
      }
    });
    return out;
  };
  /* Sitios de la placa donde puede estar la pista dañada: a la vista cuando la placa lo está (fuera de cualquier
     otra pieza que la tape) y lejos de tornillos, conectores y puntos de soldadura. [x, y, radio, distancia] */
  const spotCache = {};
  /* Qué parte de un trozo de la placa ya dibujada es máscara de placa (el color que más se repite en ella).
     Pegatinas, chips, blindajes y disipadores forman parte del dibujo de la placa, no son piezas: solo se
     distinguen mirando el dibujo. Una pista dañada va donde casi todo es máscara lisa. */
  function boardLook(dev, id) {
    if (typeof document === 'undefined') return null;
    try {
      const p = dev.byId[id], sh = p.shape, k = 0.5, cv = document.createElement('canvas'); cv.width = Math.ceil(dev.w * k); cv.height = Math.ceil(dev.h * k);
      const c = cv.getContext('2d'); c.scale(k, k);
      p.draw(c, { on: true, plugged: true, faulty: false, pads: p.pads ? p.pads.map(() => 'ok') : null }, { fine: 0, powered: false, on: () => true });
      const px = c.getImageData(0, 0, cv.width, cv.height).data, W = cv.width, H = cv.height, hist = {};
      for (let y = Math.round(sh.y * k); y < Math.min(H, (sh.y + sh.h) * k); y += 2) for (let x = Math.round(sh.x * k); x < Math.min(W, (sh.x + sh.w) * k); x += 2) {
        const i = (y * W + x) * 4; if (px[i + 3] < 200) continue; const q = (px[i] >> 4) * 256 + (px[i + 1] >> 4) * 16 + (px[i + 2] >> 4); hist[q] = (hist[q] || 0) + 1;
      }
      const mode = +Object.keys(hist).reduce((a, q) => (hist[q] > (hist[a] || 0) ? q : a), 0), mr = ((mode >> 8) & 15) * 16 + 8, mg = ((mode >> 4) & 15) * 16 + 8, mb = (mode & 15) * 16 + 8;
      const ml = 0.3 * mr + 0.59 * mg + 0.11 * mb;
      return (x, y, r) => {
        let n = 0, ok = 0, lum = 0; const x0 = Math.max(0, Math.round((x - r) * k)), x1 = Math.min(W - 1, Math.round((x + r) * k)), y0 = Math.max(0, Math.round((y - r) * k)), y1 = Math.min(H - 1, Math.round((y + r) * k));
        for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) { const i = (yy * W + xx) * 4; n++; lum += 0.3 * px[i] + 0.59 * px[i + 1] + 0.11 * px[i + 2]; if (px[i + 3] > 200 && Math.hypot(px[i] - mr, px[i + 1] - mg, px[i + 2] - mb) < G.TRACE_DIST) ok++; }
        // un chip oscuro sobre una placa oscura se parece en color, pero es más oscuro de media
        return n && Math.abs(lum / n - ml) < G.TRACE_LUM ? ok / n : 0;
      };
    } catch (e) { return null; }
  }
  function traceSpots(dev, id) {
    const key = dev.id + ':' + id; if (spotCache[key]) return spotCache[key];
    const sh = dev.byId[id].shape, pts = [], out = [];
    if (sh.r != null || sh.rx != null) return (spotCache[key] = out);
    const r = Math.min(G.clamp(Math.min(dev.w, dev.h) * 0.04, 12, 22), Math.max(8, Math.min(sh.w, sh.h) * 0.09)); // en placas pequeñas, más pequeña
    dev.parts.forEach((q) => { if (q.pads) q.pads.forEach((pd) => pts.push([pd.x, pd.y])); if (q.kind === 'screw' || q.kind === 'plug') { const c = q.shape; pts.push(c.cx != null ? [c.cx, c.cy] : [c.x + c.w / 2, c.y + c.h / 2]); } });
    const inside = (q, x, y) => { const c = q.shape, m = r * 1.3; return c.r != null ? Math.hypot(x - c.cx, y - c.cy) < c.r + m : c.rx != null ? Math.hypot((x - c.cx) / (c.rx + m), (y - c.cy) / (c.ry + m)) < 1 : x > c.x - m && x < c.x + c.w + m && y > c.y - m && y < c.y + c.h + m; };
    // lo que va encima de la placa mientras está a la vista (lo que la tapa del todo ya se ha quitado para verla)
    const others = dev.parts.filter((q) => q.id !== id && (q.kind === 'module' || q.kind === 'board') && !dev.byId[id].under.includes(q.id));
    if (G.TRACE_SKIP[key]) return (spotCache[key] = out);
    const look = boardLook(dev, id), N = 14;
    for (let i = 1; i < N; i++) for (let j = 1; j < N; j++) {
      const x = sh.x + sh.w * i / N, y = sh.y + sh.h * j / N;
      if (x - r * 2 < sh.x || x + r * 2 > sh.x + sh.w || y - r * 2 < sh.y || y + r * 2 > sh.y + sh.h) continue;
      if (others.some((q) => inside(q, x, y))) continue;
      const dmin = pts.reduce((m, q) => Math.min(m, Math.hypot(q[0] - x, q[1] - y)), 1e9);
      if (dmin <= r * 2.2) continue;
      const mask = look ? look(x, y, r * 1.8) : 1; // en un trozo liso de placa, no encima de una pegatina, un chip o un blindaje
      if (mask < G.TRACE_MASK) continue;
      out.push([Math.round(x), Math.round(y), Math.round(r), dmin * mask]);
    }
    return (spotCache[key] = out);
  }
  G.TRACE_MASK = 0.8; G.TRACE_DIST = 40; G.TRACE_LUM = 12;
  // placas donde lo liso del dibujo engaña (un chip que ocupa casi toda la placa, una placa diminuta llena de piezas)
  G.TRACE_SKIP = { 'drone:pcb': 1, 'capsule:pcb': 1, 'vacuum:pcb': 1, 'retro:pcb': 1 };
  G.traceSpots = traceSpots;
  // concreta una opción: qué tornillos, qué puntos de soldadura, dónde ha caído el trasto
  G.botchMake = function (fault, o, rnd) {
    rnd = rnd || Math.random;
    const dev = G.devices[fault.dev], pool = o.pool.slice(), items = [];
    while (items.length < o.n && pool.length) items.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
    const d = { kind: o.kind, items };
    if (o.kind === 'solder') { const n = dev.byId[items[0]].pads.length, idx = []; for (let i = 0; i < n; i++) idx.push(i); d.pads = []; while (d.pads.length < o.pads) d.pads.push(idx.splice(Math.floor(rnd() * idx.length), 1)[0]); }
    if (o.kind === 'junk') {
      // sobre la placa, lo más lejos posible de tornillos, conectores y puntos de soldadura: que no estorbe a nada
      const vd = G.vdev(dev, items[0]), sh = dev.byId[items[0]].shape, r = G.clamp(Math.min(vd.w, vd.h) * 0.042, 12, 24), pts = [];
      vd.parts.forEach((q) => { if (q.pads) q.pads.forEach((pd) => pts.push([pd.x, pd.y])); if (q.kind === 'screw' || q.kind === 'plug') { const c = q.shape; pts.push(c.cx != null ? [c.cx, c.cy] : [c.x + c.w / 2, c.y + c.h / 2]); } });
      let best = null, bd = -1;
      for (let k = 0; k < 14; k++) {
        const u = 0.16 + 0.68 * rnd(), v = 0.16 + 0.68 * rnd();
        const x = sh.r != null ? sh.cx + (u - 0.5) * sh.r * 1.2 : sh.rx != null ? sh.cx + (u - 0.5) * sh.rx * 1.2 : sh.x + sh.w * u;
        const y = sh.r != null ? sh.cy + (v - 0.5) * sh.r * 1.2 : sh.rx != null ? sh.cy + (v - 0.5) * sh.ry * 1.2 : sh.y + sh.h * v;
        const dmin = pts.reduce((m, q) => Math.min(m, Math.hypot(q[0] - x, q[1] - y)), 1e9);
        if (dmin > bd) { bd = dmin; best = [Math.round(x), Math.round(y), Math.round(r)]; }
      }
      d.at = best; d.what = G.pick(Object.keys(JUNK), rnd);
    }
    if (o.kind === 'trace') {
      const sp = traceSpots(G.vdev(dev, items[0]), items[0]).slice().sort((a, b) => b[3] - a[3]), pick = sp[Math.floor(rnd() * Math.min(sp.length, 6))];
      d.at = pick.slice(0, 3); d.what = G.pick(Object.keys(TRACE), rnd); d.ang = Math.round(rnd() * 4) * 0.5 - 1; // pistas rectas o a 45°
    }
    return d;
  };
  /* Elige cómo llega manoseado este encargo (o null si el aparato no da para ello). Quien lo abrió en casa deja
     uno o dos estropicios; lo que vuelve de otro taller, dos o tres. */
  G.botchFor = function (fault, own, src, rnd) {
    rnd = rnd || Math.random; src = src === 'shop' ? 'shop' : 'self';
    let opts = G.botchOptions(fault, own); if (!opts.length) return null;
    const want = src === 'shop' ? (rnd() < 0.55 ? 2 : 3) : (rnd() < 0.65 ? 1 : 2), wi = src === 'shop' ? 3 : 2, used = {}, list = [];
    while (list.length < want && opts.length) {
      const kinds = Object.keys(BOTCH).filter((k) => opts.some((o) => o.kind === k)), total = kinds.reduce((t, k) => t + BOTCH[k][wi], 0);
      let x = rnd() * total, kind = kinds[kinds.length - 1];
      for (const k of kinds) { x -= BOTCH[k][wi]; if (x < 0) { kind = k; break; } }
      const o = G.pick(opts.filter((q) => q.kind === kind), rnd);
      list.push(G.botchMake(fault, o, rnd));
      o.touch.forEach((t) => { used[t] = 1; });
      opts = opts.filter((q) => q.kind !== kind && !q.touch.some((t) => used[t]));
    }
    return { src, list };
  };
  const defPrice = (fault, d) => Math.max(BOTCH[d.kind][0], Math.round(fault.price * BOTCH[d.kind][1])) + (d.kind === 'cover' ? G.coverPrice(G.devices[fault.dev].byId[d.items[0]]) : 0);
  // recargo justo por dejarlo como debe: la suma de todo lo que trae
  G.botchPrice = (fault, b) => G.cents(b.list.reduce((t, d) => t + defPrice(fault, d), 0));
  G.botchBlocks = (kind) => !!BLOCKS[kind];
  G.botchKeeps = (kind) => !!KEEPS[kind];
  // cada estropicio, dicho en una frase
  G.botchText = function (dev, d) {
    const P = dev.byId, nm = (id) => '«' + P[id].name + '»', n = d.items.length;
    switch (d.kind) {
      case 'screws': return (n > 1 ? 'faltan ' + n + ' tornillos' : 'falta un tornillo') + ' de ' + nm(P[d.items[0]].holds);
      case 'stripped': return (n > 1 ? n + ' tornillos pasados de rosca' : 'un tornillo pasado de rosca') + ' en ' + nm(P[d.items[0]].holds);
      case 'plug': return 'el conector ' + nm(d.items[0]) + ' está sin enchufar';
      case 'loose': return nm(d.items[0]) + ' viene sin montar, en una bolsita';
      case 'cover': return 'no viene ' + nm(d.items[0]) + ', ni sus tornillos';
      case 'flux': return nm(d.items[0]) + ' está pringada de flux pegajoso';
      case 'junk': return 'hay algo suelto dentro: ' + JUNK[d.what];
      case 'chewed': return (n > 1 ? n + ' tornillos con la cabeza comida' : 'un tornillo con la cabeza comida') + ' en ' + nm(P[d.items[0]].holds) + ': el destornillador patina';
      case 'scratch': return nm(d.items[0]) + ' rayada: marcas de abrirla haciendo palanca con un cuchillo';
      case 'trace': return 'una pista ' + TRACE[d.what] + ' en ' + nm(d.items[0]) + (d.what === 'sulfate' ? ' (la lavaron con agua)' : '');
      default: return 'un pegote de estaño en ' + nm(d.items[0]) + ' (soldadura fría)';
    }
  };

  class Job {
    constructor(fault, opts) {
      opts = opts || {};
      this.fault = fault; this.dev = G.devices[fault.dev]; this.P = this.dev.byId;
      this.view = this.dev.id; // con la placa base o la gráfica fuera del PC, se puede ver ella sola sobre la alfombrilla
      this.quote = opts.quote == null ? fault.price : opts.quote;
      this.target = Array.isArray(fault.part) ? G.pick(fault.part, opts.rnd) : fault.part;
      this.st = {};
      this.dev.parts.forEach((p) => { this.st[p.id] = { on: true, plugged: true, faulty: false, pads: p.pads ? p.pads.map(() => 'ok') : null }; });
      this.inflict(fault, this.target);
      this.tray = []; this.mistakes = []; this.spent = 0; this.testedOk = false; this.tests = 0; this.hints = 0; this.forced = {};
      this.bought = []; this.used = {}; this.rushLeft = {}; this.rush = []; // para el desglose de costes
      this.extra = null;
      this.wrong = null; // presupuesto hecho para otra avería: {from, q0, state: hidden|found|accepted|declined|kept|cheaper, paid}
      if (opts.extra) { const ex = opts.extra, part = Array.isArray(ex.part) ? G.pick(ex.part, opts.rnd) : ex.part; this.inflict(ex, part); this.extra = { fault: ex, part, state: 'hidden', skip: false, paid: 0 }; }
      this.botch = null; // aparato manoseado: {src, told, list: [{kind, items, pads, at, what, seen, out}], state: hidden|found|accepted|gift|declined|left|quoted, skip, paid, gone}
      if (opts.botch) this.tamper(opts.botch);
    }
    /* Deja el aparato como lo trae quien ya lo abrió */
    tamper(b) {
      const S = this.st;
      const bt = this.botch = { src: b.src || 'self', told: b.told || '', state: 'hidden', skip: false, paid: 0, gone: {},
        list: b.list.map((d) => ({ kind: d.kind, items: d.items.slice(), pads: (d.pads || []).slice(), at: d.at || null, what: d.what || '', ang: d.ang || 0, step: 0, seen: false, out: false })) };
      bt.list.forEach((d) => {
        const id = d.items[0];
        if (d.kind === 'screws') d.items.forEach((x) => { S[x].on = false; S[x].lost = true; bt.gone[x] = 1; });
        else if (d.kind === 'stripped') d.items.forEach((x) => { S[x].stripped = true; });
        else if (d.kind === 'chewed') d.items.forEach((x) => { S[x].chewed = true; });
        else if (d.kind === 'scratch') S[id].scratch = true;
        else if (d.kind === 'plug') S[id].plugged = false;
        else if (d.kind === 'solder') d.pads.forEach((i) => { S[id].pads[i] = 'cold'; });
        else if (d.kind === 'flux') S[id].dirty = 'flux';
        else if (d.kind === 'loose') {
          S[id].on = false; this.tray.push({ part: id, faulty: false, isNew: false, dirty: false, bag: true });
          this.dev.parts.forEach((q) => { if (q.kind === 'screw' && q.holds === id) S[q.id].on = false; if (q.kind === 'plug' && q.needs.includes(id)) S[q.id].plugged = false; });
        } else if (d.kind === 'cover') {
          S[id].on = false;
          this.dev.parts.forEach((q) => { if (q.kind === 'screw' && q.holds === id) { S[q.id].on = false; S[q.id].lost = true; bt.gone[q.id] = 1; } });
        }
      });
    }
    // cuánto de un estropicio sigue sin arreglar
    defLeft(d) {
      const S = this.st, id = d.items[0];
      switch (d.kind) {
        case 'screws': return d.items.filter((x) => !S[x].on).length;
        case 'stripped': return d.items.filter((x) => S[x].stripped || !S[x].on).length;
        case 'plug': return S[id].plugged ? 0 : 1;
        case 'loose': return S[id].on ? 0 : 1;
        case 'flux': return S[id].dirty === 'flux' ? 1 : 0;
        case 'cover': return (S[id].on ? 0 : 1) + this.dev.parts.filter((q) => q.kind === 'screw' && q.holds === id && !S[q.id].on).length;
        case 'junk': return d.out ? 0 : 1;
        case 'chewed': return d.items.filter((x) => S[x].chewed || !S[x].on).length;
        case 'scratch': return S[id].scratch ? 1 : 0;
        case 'trace': return d.step >= 2 ? 0 : 1;
        default: return S[id].on ? d.pads.filter((i) => S[id].pads[i] === 'cold').length : 0;
      }
    }
    // lo que queda sin arreglar: todo, o solo lo que se queda como vino porque el cliente no lo paga
    botchLeft(kept) { const b = this.botch; return b ? b.list.reduce((t, d) => t + (kept == null || kept === this.keeps(d) ? this.defLeft(d) : 0), 0) : 0; }
    // el cliente no lo paga (o ni se lo dices) y no impide funcionar: se queda como vino y no es fallo tuyo
    keeps(d) { return !!this.botch && this.botch.skip && !!KEEPS[d.kind]; }
    // la tapa que no venía y nadie va a pagar
    gapOk(id) { const b = this.botch; return !!b && b.skip && b.list.some((d) => d.kind === 'cover' && d.items[0] === id); }
    // tapa que no venía, ya has visto que falta y aún no has pedido (o null)
    gapCover() {
      const b = this.botch; if (!b || b.skip) return null;
      const d = b.list.find((x) => x.kind === 'cover' && x.seen && !this.st[x.items[0]].on && !this.tray.some((it) => it.part === x.items[0]));
      return d ? d.items[0] : null;
    }
    isGap(id) { const b = this.botch; return !!b && b.list.some((d) => d.kind === 'cover' && d.items[0] === id); }
    // ¿este punto es un pegote de quien lo abrió antes?
    blob(id, i) { const b = this.botch; return !!b && this.st[id].pads[i] === 'cold' && b.list.some((d) => d.kind === 'solder' && d.items[0] === id && d.pads.includes(i)); }
    /* ¿Se ve ya? La pieza de la bolsita, desde el principio; el hueco de la tapa, al quedar al aire; lo demás, al destaparlo */
    defSeen(d) {
      const id = d.items[0];
      if (d.kind === 'loose') return true;
      if (d.kind === 'cover') return this.visible(id);
      if (d.kind === 'junk' || d.kind === 'trace') return this.shown(id) && this.st[id].on;
      if (d.kind === 'scratch') return this.shown(id) && this.st[id].on;
      return d.items.some((x) => this.shown(x));
    }
    spotBotch() {
      const b = this.botch; if (!b) return false; let n = 0;
      b.list.forEach((d) => { if (!d.seen && this.defSeen(d)) { d.seen = true; n++; } });
      if (n && b.state === 'hidden') b.state = 'found';
      return n > 0;
    }
    // accepted (paga el recargo), gift (gratis), quoted (entra en el presupuesto), declined (no paga) o left (ni se lo dices):
    // en esos dos últimos, lo que no impide funcionar se queda como vino y no cuenta como fallo tuyo
    decideBotch(how, price) {
      const b = this.botch; if (!b) return;
      b.state = how; b.skip = how === 'declined' || how === 'left';
      if (how === 'accepted') { b.paid = price || 0; this.quote = G.cents(this.quote + b.paid); }
    }
    // lo que anda suelto dentro y sigue ahí (o null); junkShown, si ahora mismo está a la vista
    junk() { const b = this.botch; return (b && b.list.find((d) => d.kind === 'junk' && !d.out)) || null; }
    junkShown() { const d = this.junk(); return d && this.shown(d.items[0]) && this.st[d.items[0]].on ? d : null; }
    // pistas dañadas de esta placa (para dibujarlas, arregladas o no) y la que está a la vista por arreglar
    traces(id) { const b = this.botch; return b ? b.list.filter((d) => d.kind === 'trace' && d.items[0] === id) : []; }
    traceShown() { const b = this.botch, d = b && b.list.find((x) => x.kind === 'trace' && x.step < 2); return d && this.shown(d.items[0]) && this.st[d.items[0]].on ? d : null; }
    /* Pista dañada: se rasca con el kit de pistas hasta el cobre limpio y se le tiende un puente de hilo con el soldador */
    traceAct(tool) {
      const d = this.traceShown(); if (!d) return { ok: false };
      const J = this, id = d.items[0], p = this.P[id];
      if (tool === 'trace') {
        if (d.step >= 1) return { ok: false, msg: 'Ya está rascada hasta el cobre: ahora tiende el puente con el soldador.' };
        return { hold: { dur: 1500, mode: 'auto', sfx: 'air', dust: 'scrape', at: d.at, commit() {
          d.step = 1; J.touch();
          return { ok: true, sfx: 'blip', msg: (d.what === 'sulfate' ? 'Fuera el sulfato' : 'Bordes limpios') + ': el cobre ya brilla. Ahora tiende un puente con el soldador (suelta en la zona verde).' };
        } } };
      }
      if (tool === 'iron') {
        if (d.step < 1) return { ok: false, msg: d.what === 'sulfate' ? 'El estaño no agarra encima del sulfato: rasca antes la pista con el kit de pistas.' : 'Antes de soldar, rasca la pista con el kit de pistas hasta ver el cobre.' };
        return { hold: { dur: G.SOLDER.dur, mode: 'gauge', sfx: 'sizzle', heat: true, uses: 'tin', at: d.at, commit(frac) {
          J.touch(); const consumed = 'tin';
          if (frac < G.SOLDER.lo) return { ok: false, sfx: 'err', consumed, msg: 'El puente no ha agarrado: le faltó calor. Otra vez.' };
          if (frac <= G.SOLDER.hi) { d.step = 2; return { ok: true, sfx: 'blip', consumed, msg: 'Puente soldado: la pista vuelve a conducir.' }; }
          d.step = 0; J.mistake('trace:' + id, 'Levantaste más pista en ' + p.name + ' por pasarte de calor');
          return { ok: false, sfx: 'crack', consumed, msg: '¡Demasiado calor! Se ha levantado más pista: rasca otra vez.' };
        } } };
      }
      return { ok: false, msg: 'Pista ' + TRACE[d.what] + ': ráscala con el kit de pistas y tiéndele un puente con el soldador.' };
    }
    junkOut(tool) {
      const d = this.junkShown(); if (!d) return { ok: false };
      if (tool !== 'hand' && tool !== 'tweezers') return { ok: false, msg: 'Hay algo suelto ahí dentro: sácalo con la mano o con las pinzas.' };
      d.out = true;
      return { ok: true, sfx: 'lift', junk: d.what, msg: 'Fuera: ' + JUNK[d.what] + '. Suelto ahí dentro habría acabado en cortocircuito.' };
    }
    inflict(f, part) {
      const s = this.st[part];
      if (f.fix === 'reflow') { s.pads[0] = 'cracked'; s.pads[s.pads.length - 1] = 'cracked'; }
      else if (f.fix === 'clean') s.dirty = f.cleanTool === 'ultra' ? 'wet' : true;
      else s.faulty = true;
    }
    // ¿la segunda avería ya no está en el aparato? (recambio montado, soldaduras repasadas o pieza limpia)
    extraGone() {
      const ex = this.extra; if (!ex) return false;
      const s = this.st[ex.part], f = ex.fault;
      if (f.fix === 'reflow') return s.on && !!s.pads && s.pads.every(HOLDS);
      if (f.fix === 'clean') return s.on ? !s.dirty : this.tray.some((it) => it.part === ex.part && !it.isNew && !it.dirty);
      return s.on && !s.faulty;
    }
    /* Segunda avería: ¿queda a la vista? (suciedad o daño evidente en una pieza destapada) */
    spot() {
      const ex = this.extra; if (!ex || ex.state !== 'hidden') return false;
      const p = this.P[ex.part];
      if (this.extraGone()) { ex.state = 'found'; ex.blind = true; return true; } // la ha arreglado a ciegas: que al menos pueda decidir si la cobra
      if (ex.fault.fix !== 'clean' && p.defectLevel !== 0) return false;
      // a la vista en el aparato, o en la mano al sacar la pieza
      if ((this.visible(ex.part) && this.st[ex.part].on) || this.tray.some((it) => it.part === ex.part && !it.isNew)) { ex.state = 'found'; return true; }
      return false;
    }
    /* Presupuesto equivocado: ¿ya se ve cuál era la avería de verdad? (a la vista, o en la mano al sacar la pieza;
       midiendo o con la cámara térmica lo descubre act()) */
    spotWrong() {
      const wr = this.wrong; if (!wr || wr.state !== 'hidden') return false;
      const id = this.target, p = this.P[id], pd = this.st[id].pads, cracked = pd ? pd.filter((x) => x === 'cracked').length : 0;
      if (this.fault.fix === 'reflow') { // al repasar una soldadura agrietada ya sabes que la avería era esa
        if (wr.cracked0 == null) wr.cracked0 = cracked;
        if (cracked < wr.cracked0) { wr.state = 'found'; return true; }
        return false;
      }
      if (this.fault.fix !== 'clean' && p.defectLevel !== 0) return false;
      if ((this.visible(id) && this.st[id].on) || this.tray.some((it) => it.part === id && !it.isNew)) { wr.state = 'found'; return true; }
      return false;
    }
    // qué se hace con ella: accepted (el cliente paga más), gift (gratis), declined / ignored (se queda como está), quoted (entra en el presupuesto)
    decide(how, price) {
      const ex = this.extra; if (!ex) return;
      ex.state = how; ex.skip = how === 'declined' || how === 'ignored';
      if (how === 'accepted') { ex.paid = price || 0; this.quote = G.cents(this.quote + ex.paid); }
      this.touch();
    }
    /* Vistas: el PC entero o, con la placa base o la gráfica fuera, esa pieza abierta sobre la alfombrilla */
    get vd() { const v = this.dev.views; return v ? v[this.view] : this.dev; }
    viewOf(id) { const p = this.P[id]; return (p && p.view) || this.dev.id; }
    canView(v) { const vs = this.dev.views; return !!vs && !!vs[v] && !(vs[v].host && this.st[vs[v].host].on); }
    setView(v) { if (v === this.view || !this.canView(v)) return false; this.view = v; return true; }
    // las vistas que se pueden abrir ahora (null si solo está el aparato entero)
    views() { const vs = this.dev.views; if (!vs) return null; const l = [this.dev.id].concat(Object.keys(vs).filter((v) => v !== this.dev.id && this.canView(v))); return l.length > 1 ? l.map((v) => vs[v]) : null; }
    // los dibujos de una vista de dentro piden sus piezas por su nombre de siempre (sin prefijo)
    on(id) { const v = this.vd; if (v.pre && v.byId[v.pre + id]) id = v.pre + id; return this.st[id].on; }
    // lo que falta para volver a meter una placa o una tarjeta en el PC (o null): una pieza, un conector, una tapa o un tornillo
    innerLeft(id) {
      const p = this.P[id]; if (!p.nest) return null;
      const b = this.botch, S = this.st, list = this.dev.views[p.nest].sorted;
      return list.find((q) => (q.kind === 'module' || q.kind === 'board') && !S[q.id].on) ||
        list.find((q) => q.kind === 'plug' && !S[q.id].plugged) ||
        list.find((q) => q.kind === 'cover' && !S[q.id].on && !this.gapOk(q.id)) ||
        list.find((q) => q.kind === 'screw' && !S[q.id].on && S[q.holds].on && !(b && b.skip && b.gone[q.id] && S[q.id].lost)) || null;
    }
    lockOpen(id) { const p = this.P[id], s = this.st[id]; return p.kind === 'screw' ? !s.on : p.kind === 'plug' ? !s.plugged : !s.on; }
    visible(id) { return this.P[id].under.every((u) => !this.st[u].on); }
    // va soldada a una placa que ahora mismo está fuera del aparato: se ha ido con ella
    gone(id) { const r = this.P[id].rides; return !!r && !this.st[r].on; }
    // ¿se dibuja / se puede tocar?
    shown(id) {
      const p = this.P[id];
      if (!this.visible(id) || this.gone(id)) return false;
      if (p.kind === 'screw') return this.st[p.holds].on;
      if (p.kind === 'plug') return true;
      return this.st[id].on || !!p.pads || !!p.footprint;
    }
    // tornillos sin poner (los que ya faltaban y el cliente no quiso pagar no cuentan)
    screwsOut() { const b = this.botch, skip = b && b.skip; return this.dev.parts.filter((p) => p.kind === 'screw' && !this.st[p.id].on && !(skip && b.gone[p.id] && this.st[p.id].lost)).length; }
    touch() { this.testedOk = false; }
    coldJoints() {
      let n = 0; for (const id in this.st) { const pd = this.st[id].pads; if (pd && this.st[id].on) n += pd.filter((x) => x === 'cold').length; }
      const b = this.botch; if (b && b.skip) b.list.forEach((d) => { if (d.kind === 'solder') n -= this.defLeft(d); });
      return n;
    }
    // riesgo de que el aparato vuelva en garantía con una avería mayor
    risks() {
      const screws = this.screwsOut(), cold = this.coldJoints(), damage = Object.keys(this.forced).length;
      const b = this.botch, junk = b && !b.skip ? b.list.filter((d) => d.kind === 'junk' && d.seen && !d.out).length : 0; // lo viste suelto y ahí se quedó
      let q = 1;
      if (screws) q *= 1 - Math.min(0.85, 0.5 + 0.12 * (screws - 1));
      for (let i = 0; i < cold; i++) q *= 0.45;
      for (let i = 0; i < junk; i++) q *= 0.45;
      for (let i = 0; i < damage; i++) q *= 0.85;
      const cause = cold ? 'cold' : screws ? 'screws' : junk ? 'junk' : damage ? 'damage' : null;
      return { screws, cold, junk, damage, cause, p: Math.min(0.92, 1 - q) };
    }
    mistake(key, text) { if (this.forced[key]) return; this.forced[key] = 1; this.mistakes.push(text); }

    works(noExtra) {
      const ex = this.extra, skip = ex && (ex.skip || noExtra) ? ex.part : null;
      for (const p of this.dev.parts) {
        const s = this.st[p.id];
        if (p.kind === 'screw' || p.kind === 'cover') continue;
        if (p.kind === 'plug') { if (!s.plugged) return { ok: false, why: 'unplugged', part: p.id }; continue; }
        if (!s.on) return { ok: false, why: 'missing', part: p.id };
        if (p.id === skip) continue; // avería que el cliente no quiso reparar: se entrega como vino
        if (s.pads && !s.pads.every(HOLDS)) return { ok: false, why: 'joint', part: p.id };
        if (s.faulty) return { ok: false, why: 'fault', part: p.id };
        if (s.dirty) return { ok: false, why: 'dirt', part: p.id };
      }
      const tr = this.botch && this.botch.list.find((d) => d.kind === 'trace' && d.step < 2);
      if (tr) return { ok: false, why: 'trace', part: tr.items[0] };
      return { ok: true };
    }
    assembled() { return this.dev.parts.every((p) => p.kind === 'screw' || this.st[p.id].on || this.gapOk(p.id)); }

    meter(id) {
      const p = this.P[id], s = this.st[id];
      if (!p.meter) return null;
      if (!s.on) return { label: p.meter.label, value: '— — —', bad: false, none: true };
      const bad = s.faulty || (s.pads && !s.pads.every(HOLDS));
      return { label: p.meter.label, value: bad ? p.meter.bad : p.meter.ok, bad };
    }

    /* Acción con herramienta sobre una pieza. Devuelve {ok,msg,sfx} o {hold:{dur,mode,sfx,commit(frac)}} */
    act(tool, id, padIdx) {
      const p = this.P[id], s = this.st[id], J = this;
      const ex = this.extra, wr = this.wrong, reveal = (bad) => {
        if (bad && ex && ex.state === 'hidden' && ex.part === id) ex.state = 'found';
        if (bad && wr && wr.state === 'hidden' && id === J.target) wr.state = 'found'; // no era lo presupuestado: aquí está la avería de verdad
      };
      if (tool === 'multimeter') {
        const m = this.meter(id);
        if (m) reveal(m.bad);
        return m ? { ok: true, meter: m, sfx: m.bad ? 'err' : 'beep' } : { ok: false, msg: 'Aquí no hay nada que medir.' };
      }
      if (tool === 'thermal') { // cámara térmica: cualquier pieza averiada o atascada de polvo se ve caliente
        if (p.kind === 'screw' || p.kind === 'cover' || p.kind === 'plug' || !s.on) return { ok: false, msg: 'Apunta a un componente.' };
        const hot = !!(s.faulty || s.dirty || (s.pads && !s.pads.every(HOLDS)));
        reveal(hot);
        return { ok: true, meter: { label: 'TÉRMICA · ' + p.name, value: hot ? (62 + (G.hash(id) % 30)) + ' °C — punto caliente' : (27 + (G.hash(id) % 8)) + ' °C — normal', bad: hot }, sfx: hot ? 'err' : 'beep' };
      }
      if (tool === 'polish') {
        if (!s.scratch) return { ok: false, msg: p.kind === 'screw' ? 'El kit de pulido es para las rayas de la carcasa, no para los tornillos.' : p.name + ': no tiene rayas que pulir.' };
        if (!s.on) return { ok: false, msg: 'Coloca «' + p.name + '» en su sitio para pulirla.' };
        return { hold: { dur: 1600, mode: 'auto', sfx: 'air', dust: 'shine', commit() { s.scratch = false; return { ok: true, sfx: 'blip', msg: p.name + ': ni una raya. Como recién sacada de la caja.' }; } } };
      }
      if (tool === 'trace') return { ok: false, msg: 'El kit de pistas es para las pistas dañadas de la placa: toca la marca naranja.' };
      if (p.kind === 'screw') {
        const need = DRIVER[p.head], base = (G.hasPerk('mat') ? 370 : 620);
        if (tool === 'extract') { // brocas de rosca inversa: muerden el tornillo comido y lo sacan girando al revés
          if (!s.on) return { ok: false, msg: 'Para poner tornillos, el destornillador: el extractor solo saca.' };
          if (!s.chewed && !s.stripped) return { ok: false, msg: 'Este sale con su destornillador (' + toolName(need) + '). El extractor es para los comidos o pasados de rosca.' };
          return { hold: { dur: base * 1.3, mode: 'auto', sfx: 'screw', spin: -1, commit() {
            s.on = false; s.chewed = false; s.stripped = false; s.lost = true;
            return { ok: true, sfx: 'lift', msg: 'Extractor: sale entero a la primera, sin tocar la carcasa. Al cerrar pondrás uno nuevo.' };
          } } };
        }
        if (tool !== 'ph' && tool !== 'precision' && tool !== 'security') return { ok: false, msg: 'Es un tornillo ' + HEADNAME[p.head] + ': usa un destornillador.' };
        if (tool !== need) return { ok: false, msg: 'Esta punta no encaja: es un tornillo ' + HEADNAME[p.head] + ' (' + toolName(need) + ').' };
        if (s.on && s.chewed) { // cabeza comida y sin extractor: solo sale a lo bruto
          return { hold: { dur: base * (G.hasUp('edriver') ? 0.5 : 1) * 3.6, mode: 'auto', sfx: 'screw', spin: -1, commit() {
            s.on = false; s.chewed = false; s.lost = true; J.mistake('chew:' + id, 'Sacaste a lo bruto un tornillo comido y marcaste la carcasa');
            return { ok: true, cls: 'bad', sfx: 'crack', msg: 'Sale a lo bruto: la punta ha patinado y ha marcado la carcasa. Con el extractor de tornillos habría salido limpio.' };
          } } };
        }
        const strip = s.on && !!s.stripped; // pasado de rosca: sale a la tercera y ya no vale
        return { hold: { dur: base * (G.hasUp('edriver') ? 0.5 : 1) * (strip ? 3.2 : 1), mode: 'auto', sfx: 'screw', spin: s.on ? -1 : 1, commit() {
          if (strip) { s.on = false; s.stripped = false; s.lost = true; return { ok: true, sfx: 'lift', msg: 'Tornillo pasado de rosca: sale hecho polvo. Al cerrar pondrás uno nuevo.' }; }
          const lost = !s.on && s.lost; s.on = !s.on; s.lost = false;
          return lost ? { ok: true, sfx: 'tap', screw: id, msg: 'Tornillo nuevo, de tu caja de tornillos.' } : { ok: true, sfx: 'tap', screw: id };
        } } };
      }
      if (p.kind === 'plug') {
        const tl = plugTools(p);
        if (!tl.includes(tool)) return { ok: false, msg: p.tiny ? 'Conector diminuto: usa pinzas o la palanca.' : 'Usa las manos, las pinzas o la palanca.' };
        if (s.plugged) { s.plugged = false; this.touch(); return { ok: true, sfx: 'plug', msg: p.name + ': desconectado.' }; }
        const miss = p.needs.find((n) => !this.st[n].on);
        if (miss) return { ok: false, msg: 'Primero coloca: ' + this.P[miss].name + '.' };
        s.plugged = true; this.touch(); return { ok: true, sfx: 'plug', msg: p.name + ': conectado.' };
      }
      if (tool === 'brush' || tool === 'air' || tool === 'ultra') {
        if (!s.on) return { ok: false, msg: 'Ahí no hay nada que limpiar.' };
        if (!s.dirty) return { ok: false, msg: p.name + ': está limpio. La suciedad se ve a simple vista.' };
        // la corrosión por líquido no sale con la pieza montada: hay que sacarla entera y sumergirla
        if (s.dirty === 'wet') return { ok: false, msg: tool === 'ultra' ? 'La cubeta no cabe dentro del aparato: saca «' + p.name + '» entera y tócala en la bandeja para bañarla.' : 'Es corrosión por líquido: así no sale. Saca «' + p.name + '» entera y báñala en la cubeta de ultrasonidos.' };
        const flux = s.dirty === 'flux';
        if (flux && tool !== 'brush') return { ok: false, msg: 'Esto es pringue pegajoso: así no sale. Brocha e isopropílico.' };
        if (tool === 'ultra') return { ok: false, msg: 'Esto es polvo: con la brocha o aire comprimido basta.' };
        const uses = tool === 'air' ? 'air' : 'iso'; // fungible que gasta (lo descuenta la interfaz)
        return { hold: { dur: tool === 'air' ? 450 : 1500, mode: 'auto', sfx: 'air', dust: 'dust', uses,
          commit() { s.dirty = false; J.touch(); return { ok: true, sfx: 'blip', consumed: uses, msg: p.name + (flux ? ': ni rastro del pringue.' : ': como nuevo. Pruébalo.') }; } } };
      }
      // soldador / aire caliente sobre pads
      if (HEAT[tool]) {
        if (!p.pads) return { ok: false, msg: 'Esto no va soldado.' };
        if (p.heat !== tool) return { ok: false, msg: HEAT[p.heat].wrong };
        const i = padIdx == null ? 0 : padIdx, state = s.pads[i];
        const air = tool !== 'iron';
        if (s.on && GOOD(state)) {
          return { hold: { dur: HEAT[tool].off, mode: 'auto', sfx: air ? 'air' : 'sizzle', heat: true, commit() { s.pads[i] = 'open'; J.touch(); return { ok: true, sfx: 'lift', msg: air ? 'Estaño fundido: ya puedes levantarlo con las pinzas.' : 'Punto desoldado.' }; } } };
        }
        if (!s.on) return { ok: false, msg: 'No hay componente que soldar. Coloca la pieza primero.' };
        return {
          hold: {
            dur: G.SOLDER.dur, mode: 'gauge', sfx: air ? 'air' : 'sizzle', heat: true, uses: air ? 'paste' : 'tin',
            commit(frac) {
              J.touch(); const consumed = air ? 'paste' : 'tin'; // salga bien o mal, el estaño se gasta
              if (frac < G.SOLDER.lo) { s.pads[i] = 'cold'; return { ok: false, sfx: 'err', consumed, msg: 'Soldadura fría: le faltó calor. Hace contacto, pero no durará: repásala.' }; }
              if (frac <= G.SOLDER.hi) { s.pads[i] = 'ok'; return { ok: true, sfx: 'blip', consumed, msg: 'Soldadura perfecta.' }; }
              s.pads[i] = 'burnt'; J.mistake('burn:' + id + i, 'Pad quemado en ' + p.name);
              return { ok: false, sfx: 'crack', consumed, msg: '¡Demasiado calor! Has quemado el pad.' };
            }
          }
        };
      }
      if (p.fixed) return { ok: false, msg: p.name + '.' };
      if (!s.on) return { ok: false, msg: 'Hueco de: ' + p.name + '. Colócala desde la bandeja.' };
      // una placa solo se saca del aparato si hay que bañarla; tocarla sin querer no rompe nada
      if (p.kind === 'board' && s.dirty !== 'wet' && !p.nest) return { ok: false, msg: p.name + '.' };
      // retirar tapa o módulo
      if (!p.tool.includes(tool)) return { ok: false, msg: p.name + ': usa ' + p.tool.map(toolName).join(' o ') + '.' };
      for (const l of p.locks) {
        if (this.lockOpen(l)) continue;
        const lp = this.P[l];
        if (p.kind === 'board') return { ok: false, msg: p.name + ': sigue sujeta. Antes ' + (lp.kind === 'screw' ? 'quita sus tornillos' : lp.kind === 'plug' ? 'desconecta «' + lp.name + '»' : 'retira «' + lp.name + '»') + '.' };
        if (lp.kind === 'screw') { this.mistake('force:' + id, 'Forzaste ' + p.name + ' con tornillos puestos'); return { ok: false, sfx: 'crack', msg: '¡Crac! Aún quedan tornillos. Has marcado la pieza.' }; }
        if (lp.kind === 'plug') { this.mistake('pull:' + id, 'Tiraste de ' + p.name + ' sin desconectar'); return { ok: false, sfx: 'crack', msg: '¡Cuidado! Sigue conectado: ' + lp.name + '.' }; }
        return { ok: false, msg: 'Antes retira: ' + lp.name + '.' };
      }
      if (s.pads && s.pads.some((x) => x !== 'open')) return { ok: false, msg: 'Sigue soldado. ' + HEAT[p.heat].stuck };
      const wet = s.dirty === 'wet';
      s.on = false; this.tray.push({ part: id, faulty: s.faulty, isNew: !!s.isNew, dirty: s.dirty || false }); s.faulty = false; s.isNew = false; s.dirty = false; this.touch();
      if (p.nest) { this.view = p.nest; return { ok: true, sfx: 'lift', removed: id, view: p.nest, msg: p.name + ': fuera de la caja, abierta sobre la alfombrilla. Para volver al resto del PC, toca «PC» arriba.' }; }
      return { ok: true, sfx: p.kind === 'cover' ? 'pop' : 'lift', removed: id, msg: p.name + (wet ? ': fuera. Ahora tócala en la bandeja para meterla en la cubeta.' : ': retirado.') };
    }

    canBuy(id) { return this.P[id].price != null || this.isGap(id); }
    buy(id, free) { // free: sale del almacén del taller
      const p = this.P[id], price = G.coverPrice(p);
      if (!free) this.spent = G.cents(this.spent + price);
      this.bought.push({ part: id, price: free ? 0 : price, free: !!free });
      this.tray.push({ part: id, faulty: false, isNew: true });
      if (this.wrong && this.wrong.state === 'hidden' && id === this.target) this.wrong.state = 'found'; // pides el recambio de la avería real: ya sabes que era otra
      if (this.extra && this.extra.state === 'hidden' && id === this.extra.part) { this.extra.state = 'found'; this.extra.blind = true; } // pides el recambio de la segunda avería: ya la has encontrado, toca decidir si se cobra
      return { ok: true, sfx: 'buy', msg: free ? 'Del almacén: ' + p.name + '.' : 'Recambio pedido: ' + p.name + ' (' + G.eur(price) + ').' };
    }
    /* Fungibles: lo pedido con urgencia en este encargo ya se ha cobrado entero, así que se gasta primero
       y no se vuelve a contar; lo demás sale del cajón (pagado antes en la Tienda). */
    useCons(id) { if (this.rushLeft[id] > 0) this.rushLeft[id]--; else this.used[id] = (this.used[id] || 0) + 1; }
    rushCons(id, units, cost) { this.rushLeft[id] = (this.rushLeft[id] || 0) + units; this.rush.push({ id, cost }); this.spent = G.cents(this.spent + cost); }
    /* Desglose de lo que ha costado el encargo. partsVal + rushVal = spent (lo que se descuenta del cobro);
       consVal es lo gastado del cajón, que ya se pagó en la Tienda. */
    costs() {
      const parts = [], stock = [];
      this.bought.forEach((b) => {
        const list = b.free ? stock : parts, name = this.P[b.part].name, g = list.find((x) => x.name === name);
        if (g) { g.n++; g.price = G.cents(g.price + b.price); } else list.push({ name, n: 1, price: b.price });
      });
      const rush = this.rush.map((x) => ({ name: G.consById(x.id).name, cost: x.cost }));
      const sum = (a, k) => G.cents(a.reduce((t, x) => t + x[k], 0));
      return { parts, stock, rush, partsVal: sum(parts, 'price'), rushVal: sum(rush, 'cost'), used: Object.assign({}, this.used), consVal: G.consValue(this.used) };
    }
    leftovers() { return this.tray.filter((it) => it.isNew).map((it) => it.part); }
    install(idx) {
      const it = this.tray[idx]; if (!it) return { ok: false };
      const p = this.P[it.part], s = this.st[it.part];
      if (s.on) return { ok: false, msg: 'Ya hay una pieza montada ahí. Retírala primero.' };
      const miss = p.needs.find((n) => !this.st[n].on);
      if (miss) return { ok: false, msg: 'Primero coloca: ' + this.P[miss].name + '.' };
      const cov = p.under.find((u) => this.st[u].on);
      if (cov) return { ok: false, msg: 'No hay acceso: lo tapa ' + this.P[cov].name + '.' };
      const left = this.innerLeft(it.part);
      if (left) return { ok: false, msg: 'Antes de meter «' + p.name + '» en el PC, ' + (left.kind === 'plug' ? 'conecta «' + left.name + '»' : left.kind === 'screw' ? 'pon sus tornillos' : 'coloca «' + left.name + '»') + '.' };
      if (p.nest) this.view = this.dev.id;
      s.on = true; s.faulty = it.faulty; s.isNew = !!it.isNew; s.dirty = it.dirty || false; if (s.pads) s.pads = s.pads.map(() => 'open');
      this.tray.splice(idx, 1); this.touch();
      if (p.nest) return { ok: true, sfx: 'plug', installed: it.part, view: this.view, msg: p.name + ': otra vez en su sitio, dentro del PC.' };
      return { ok: true, sfx: p.kind === 'cover' ? 'pop' : 'plug', installed: it.part, msg: p.name + ': colocado.' + (s.pads ? ' Ahora suéldalo.' : '') };
    }
    /* Cubeta de ultrasonidos: solo admite la pieza suelta, ya fuera del aparato (posición en la bandeja) */
    bath(idx) {
      const it = this.tray[idx]; if (!it) return { ok: false };
      const p = this.P[it.part];
      if (it.dirty !== 'wet') return { ok: false, msg: it.dirty ? p.name + ': es polvo, se quita con la brocha una vez montada.' : p.name + ': no necesita baño.' };
      it.dirty = false; this.touch();
      return { ok: true, sfx: 'blip', consumed: 'bath', bathed: it.part, msg: p.name + ': ni rastro de corrosión. Vuelve a montarla.' };
    }
    test() {
      this.tests++;
      const r = this.works(); this.testedOk = r.ok;
      const ex = this.extra;
      if (!r.ok && ex && !ex.skip && this.works(true).ok) { // lo presupuestado ya está; falla por la segunda avería
        ex.hinted = true;
        return { ok: false, sfx: 'fail', why: 'extra', msg: ex.state === 'hidden' ? 'Lo presupuestado ya está bien, pero sigue fallando: hay OTRA avería. Mira y mide.'
          : 'Falta la segunda avería: ' + G.causeName(ex.fault) + '.' + (ex.state === 'accepted' || ex.state === 'quoted' ? ' El cliente ya la paga: va dentro de los ' + G.eur(this.quote) + '.' : ex.state === 'gift' ? ' Quedaste en arreglarla gratis.' : '') };
      }
      if (r.ok && ex && ex.skip && !this.coldJoints()) return { ok: true, sfx: 'ok', msg: 'Funciona lo presupuestado. La otra avería se queda como vino.' };
      if (r.ok && this.coldJoints()) return { ok: true, warn: true, sfx: 'ok', msg: 'Funciona… por ahora: hay ' + this.coldJoints() + ' soldadura(s) fría(s). Repásalas o volverá.' };
      if (r.ok) return { ok: true, sfx: 'ok', msg: '¡Funciona! Ciérralo y entrégalo.' };
      const msg = r.why === 'missing' ? 'Sin respuesta: falta ' + this.P[r.part].name + '.'
        : r.why === 'unplugged' ? 'Sin respuesta. ¿Está todo conectado?'
        : r.why === 'joint' ? 'Falla a ratos: hay una soldadura mala o sin hacer.'
        : r.why === 'dirt' && this.st[r.part].dirty === 'flux' ? 'Hace cosas raras: «' + this.P[r.part].name + '» sigue pringada. Límpiala con la brocha.'
        : r.why === 'trace' ? 'Ni rastro de vida: hay una pista ' + TRACE[this.botch.list.find((d) => d.kind === 'trace' && d.step < 2).what] + ' en «' + this.P[r.part].name + '». Ráscala con el kit de pistas y tiéndele un puente con el soldador.'
        : 'Sigue igual: «' + this.fault.sym + '». El fallo no está resuelto.';
      return { ok: false, sfx: 'fail', msg, why: r.why };
    }
    result() {
      const works = this.works().ok, miss = this.screwsOut();
      const need = this.fault.fix === 'reflow' || this.fault.fix === 'clean' ? null : this.target;
      const need2 = this.extra && this.extra.fault.fix !== 'clean' ? this.extra.part : null;
      const extra = this.dev.parts.filter((p) => this.st[p.id].on && this.st[p.id].isNew && p.id !== need && p.id !== need2 && !this.isGap(p.id)).map((p) => 'Cambiaste una pieza que estaba bien: ' + p.name);
      const b = this.botch, left = this.botchLeft(), charged = b && (b.state === 'accepted' || b.state === 'quoted');
      if (charged && left && works) extra.push('Cobraste el estropicio que traía y lo dejaste a medias');
      const mistakes = this.mistakes.concat(extra);
      const forgiven = G.hasPerk('esd') && mistakes.length ? 1 : 0; // pulsera antiestática
      let stars = 5 - Math.min(3, mistakes.length - forgiven) - (miss ? 1 : 0);
      stars = Math.max(1, stars);
      if (!works) stars = 1;
      const pay = !works ? 0 : stars <= 2 ? Math.round(this.quote * 0.6) : this.quote;
      const tip = works && stars === 5 && !this.hints ? Math.max(1, Math.round(this.quote * (G.tipRate ? G.tipRate() : 0.15))) : 0;
      const ex = this.extra, second = ex ? { state: ex.state, name: G.causeName(ex.fault), paid: ex.paid, fault: ex.fault.id } : null;
      return { works, stars, missingScrews: miss, mistakes, forgiven, hinted: this.hints > 0, risk: this.risks(), pay, tip, spent: this.spent, net: G.cents(pay + tip - this.spent), rep: !works ? -2 : stars - 3, second,
        botch: b ? { src: b.src, state: b.state, left, kept: this.botchLeft(true), paid: b.paid, told: b.told, n: b.list.length, seen: b.list.filter((d) => d.seen).length,
          texts: b.list.filter((d) => d.seen).map((d) => G.botchText(this.dev, d)),
          holes: this.dev.parts.filter((p) => p.kind === 'screw' && !this.st[p.id].on && this.st[p.id].lost && !(b.skip && b.gone[p.id])).length } : null };
    }

    /* Siguiente paso recomendado (pistas y pruebas automáticas). Si toca una pieza de otra vista, antes se cambia de vista */
    solve(own) {
      const st = this.solveRaw(own);
      if (!this.dev.views || st.a === 'buy' || st.a === 'test' || st.a === 'deliver' || st.a === 'decide' || st.a === 'botch') return st;
      const jk = st.a === 'junk' && this.junk(), id = jk ? jk.items[0] : st.part; if (!id) return st;
      const v = this.viewOf(id);
      return v !== this.view && this.canView(v) ? { a: 'view', view: v, then: st } : st;
    }
    solveRaw(own) {
      const J = this, P = this.P, S = this.st;
      own = own || G.state.tools;
      const pickTool = (list) => list.find((t) => own.includes(t)) || list[0];
      const access = (id) => { for (const u of P[id].under) if (S[u].on) return remove(u); return null; };
      function remove(id) {
        const p = P[id], a = access(id); if (a) return a;
        for (const l of p.locks) {
          if (J.lockOpen(l)) continue;
          const lp = P[l], a2 = access(l); if (a2) return a2;
          if (lp.kind === 'screw') return { a: 'unscrew', part: l, tool: (S[l].chewed || S[l].stripped) && own.includes('extract') ? 'extract' : DRIVER[lp.head] };
          if (lp.kind === 'plug') return { a: 'unplug', part: l, tool: pickTool(plugTools(lp)) };
          return remove(l);
        }
        if (p.pads) { const i = S[id].pads.findIndex((x) => x !== 'open'); if (i >= 0) return { a: 'desolder', part: id, pad: i, tool: p.heat }; }
        return { a: 'remove', part: id, tool: pickTool(p.tool) };
      }
      function install(id) {
        const p = P[id];
        for (const n of p.needs) if (!S[n].on) return install(n);
        const a = access(id); if (a) return a;
        let idx = J.tray.findIndex((it) => it.part === id && !it.faulty);
        if (idx < 0) idx = J.tray.findIndex((it) => it.part === id);
        return { a: 'install', part: id, item: idx };
      }
      const mend = (T) => {
        const ts = S[T];
        if (ts.dirty === 'wet' && ts.on) return remove(T); // corrosión: la pieza sale entera…
        const wi = J.tray.findIndex((it) => it.part === T && it.dirty === 'wet');
        if (wi >= 0) return { a: 'bath', part: T, item: wi, tool: 'ultra' }; // …y va a la cubeta
        if (ts.dirty && ts.on) return access(T) || { a: 'clean', part: T, tool: 'brush' };
        if (ts.faulty && ts.on) return remove(T);
        if (!ts.on && !J.tray.some((it) => it.part === T && !it.faulty)) return { a: 'buy', part: T };
        return null;
      };
      const bt = this.botch;
      if (bt) {
        this.spotBotch();
        if (bt.state === 'found') return { a: 'botch' };
        // lo que anda suelto se saca en cuanto se ve; la placa pringada se limpia antes de seguir
        const jk = this.junk();
        if (jk && jk.seen && !bt.skip) return access(jk.items[0]) || { a: 'junk', at: jk.at, tool: 'hand' };
        for (const d of bt.list) if (d.kind === 'flux' && d.seen && S[d.items[0]].dirty === 'flux' && S[d.items[0]].on) return access(d.items[0]) || { a: 'clean', part: d.items[0], tool: 'brush' };
        // la pista dañada: sin ella no funciona, la pague o no
        for (const d of bt.list) if (d.kind === 'trace' && d.seen && d.step < 2 && S[d.items[0]].on) return access(d.items[0]) || { a: d.step ? 'bridge' : 'scrape', part: d.items[0], at: d.at, tool: d.step ? 'iron' : 'trace' };
      }
      const skipPad = (id, i) => !!bt && bt.skip && this.blob(id, i);
      const skipScrew = (id) => !!bt && bt.skip && !!bt.gone[id] && !!S[id].lost;
      let m = mend(this.target); if (m) return m;
      const ex = this.extra;
      if (ex && !ex.skip) {
        if (ex.state === 'hidden' && this.spot()) return { a: 'decide' };
        if (ex.state === 'hidden' && !S[ex.part].on) return install(ex.part); // salió del aparato sin delatarse: se mide montada
        if (ex.state === 'hidden') return access(ex.part) || { a: 'inspect', part: ex.part, tool: 'multimeter' };
        if (ex.state === 'found') return { a: 'decide' };
        m = mend(ex.part); if (m) return m;
      }
      const needsCover = (p) => p.needs.some((n) => P[n].kind === 'cover' && !S[n].on);
      for (const p of this.dev.sorted) if (p.pads && S[p.id].on) {
        const i = S[p.id].pads.findIndex((x, k) => !GOOD(x) && !skipPad(p.id, k));
        if (i >= 0) return access(p.id) || { a: 'solder', part: p.id, pad: i, tool: p.heat };
      }
      const loose = (p) => (p.kind === 'module' || p.kind === 'board') && !S[p.id].on; // pieza o placa fuera de su sitio
      // no tapes un conector que sigue suelto: primero se enchufa lo que queda debajo
      const hides = (p) => this.dev.parts.some((q) => q.kind === 'plug' && !S[q.id].plugged && q.under.includes(p.id));
      // montar: piezas, conectores, (probar), tapas con los tornillos que quedan debajo y, al final, los tornillos
      const close = (list, test) => {
        for (const p of list) if (loose(p) && !needsCover(p) && !hides(p)) return install(p.id);
        for (const p of list) if (p.kind === 'plug' && !S[p.id].plugged && !needsCover(p)) return access(p.id) || { a: 'plug', part: p.id, tool: pickTool(plugTools(p)) };
        for (const p of list) if (loose(p) && !hides(p)) return install(p.id);
        for (const p of list) if (p.kind === 'plug' && !S[p.id].plugged) return access(p.id) || { a: 'plug', part: p.id, tool: pickTool(plugTools(p)) };
        if (test && !this.testedOk) return { a: 'test' };
        for (const p of list) if (p.kind === 'cover' && !S[p.id].on) {
          if (this.gapOk(p.id)) continue; // no venía y el cliente no la paga: se queda sin ella
          // antes de tapar, pon los tornillos que quedarían debajo
          const q = list.find((x) => x.kind === 'screw' && !S[x.id].on && !skipScrew(x.id) && x.under.includes(p.id) && S[x.holds].on && !access(x.id));
          if (q) return { a: 'screw', part: q.id, tool: DRIVER[q.head] };
          if (!J.tray.some((it) => it.part === p.id)) return { a: 'buy', part: p.id }; // la tapa no venía: hay que pedir otra
          return install(p.id);
        }
        for (const p of list) if (p.kind === 'screw' && !S[p.id].on && !skipScrew(p.id)) return access(p.id) || (S[p.holds].on ? { a: 'screw', part: p.id, tool: DRIVER[p.head] } : install(p.holds));
        return null;
      };
      // la placa base o la gráfica que está fuera del PC se deja montada del todo antes de volver a meterla
      const vs = this.dev.views;
      if (vs) for (const h of this.dev.sorted) if (h.nest && !S[h.id].on) { const a = close(vs[h.nest].sorted, false); if (a) return a; }
      const a = close(this.dev.sorted, true); if (a) return a;
      // lo último, ya cerrado: pulir la carcasa rayada (si no la paga, se queda como vino)
      if (bt && !bt.skip) for (const d of bt.list) if (d.kind === 'scratch' && S[d.items[0]].scratch && S[d.items[0]].on) return access(d.items[0]) || { a: 'polish', part: d.items[0], tool: 'polish' };
      return { a: 'deliver' };
    }
    stepText(st) {
      const n = st.part ? this.P[st.part].name : '', t = st.tool ? toolName(st.tool) : '';
      switch (st.a) {
        case 'view': return 'Toca «' + this.dev.views[st.view].tab + '» encima del banco. Luego: ' + this.stepText(st.then);
        case 'unscrew': {
          const ss = this.st[st.part];
          if (st.tool === 'extract') return (ss.chewed ? 'Tornillo con la cabeza comida' : 'Tornillo pasado de rosca') + ': sácalo con el extractor (mantén pulsado).';
          if (ss.chewed) return 'Tornillo con la cabeza comida: sin extractor, solo sale a lo bruto con: ' + t + ' (marcarás la carcasa).';
          return ss.stripped ? 'Tornillo pasado de rosca: sácalo con: ' + t + ' (mantén pulsado, tarda el triple).' : 'Quita el tornillo marcado con: ' + t + ' (mantén pulsado).';
        }
        case 'scrape': return 'Pista dañada en «' + n + '»: rasca la marca con el kit de pistas (mantén pulsado).';
        case 'bridge': return 'Tiende un puente sobre la pista de «' + n + '» con el soldador: mantén pulsado y suelta en la zona verde.';
        case 'polish': return 'Pule las rayas de «' + n + '» con el kit de pulido (mantén pulsado).';
        case 'screw': return (this.st[st.part].lost ? 'Aquí falta un tornillo: pon uno nuevo con: ' : 'Vuelve a poner el tornillo con: ') + t + ' (mantén pulsado).';
        case 'botch': return 'Esto ya lo han abierto: decide qué haces con el estropicio.';
        case 'junk': return 'Hay algo suelto dentro: sácalo con la mano o las pinzas.';
        case 'unplug': return 'Desconecta «' + n + '» con: ' + t + '.';
        case 'plug': return 'Conecta «' + n + '» con: ' + t + '.';
        case 'remove': return 'Retira «' + n + '» con: ' + t + '.';
        case 'desolder': return (st.tool !== 'iron' ? 'Calienta «' : 'Desuelda el punto marcado de «') + n + '» con: ' + t + ' (mantén pulsado).';
        case 'solder': return 'Suelda «' + n + '» con: ' + t + '. Mantén pulsado y suelta en la zona verde.';
        case 'clean': return 'Limpia «' + n + '» con: ' + t + ' (mantén pulsado).';
        case 'bath': return 'Mete «' + n + '» en la cubeta de ultrasonidos: tócala en la bandeja.';
        case 'inspect': return 'Algo más falla: mide «' + n + '» con: ' + t + '.';
        case 'decide': return 'Has encontrado otra avería: decide qué hacer con ella.';
        case 'buy': return this.P[st.part].kind === 'cover' ? 'No venía «' + n + '»: pide una nueva en Recambios.' : 'Pide el recambio «' + n + '» en Recambios.';
        case 'install': return 'Coloca «' + n + '» tocándolo en la bandeja.';
        case 'test': return 'Pulsa Probar para comprobar que funciona.';
        default: return 'Todo listo: pulsa Entregar.';
      }
    }
  }
  G.Job = Job;
  G.plugTools = plugTools;
  G.DRIVER = DRIVER; G.HEADNAME = HEADNAME; G.HEAT = HEAT;

  /* Ejecuta un paso del solucionador (para pruebas automáticas) */
  G.runStep = function (job, st) {
    if (st.a === 'view') return { ok: job.setView(st.view) };
    if (st.a === 'buy') return job.buy(st.part);
    if (st.a === 'install') return job.install(st.item);
    if (st.a === 'bath') return job.bath(st.item);
    if (st.a === 'test') return job.test();
    if (st.a === 'deliver') return { ok: true, done: true };
    if (st.a === 'decide') { job.decide('accepted', job.extra.fault.price); return { ok: true }; }
    if (st.a === 'botch') { job.decideBotch('accepted', G.botchPrice(job.fault, job.botch)); return { ok: true }; }
    if (st.a === 'junk') return job.junkOut(st.tool);
    let r = st.a === 'scrape' || st.a === 'bridge' ? job.traceAct(st.tool) : job.act(st.tool, st.part, st.pad);
    if (r.hold) r = r.hold.commit((G.SOLDER.lo + G.SOLDER.hi) / 2);
    job.spot(); job.spotBotch();
    return r;
  };
})();
