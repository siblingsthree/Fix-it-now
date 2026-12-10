#!/usr/bin/env node
/* Fix It Now — simulador de economía y ritmo de progreso.

   Carga los datos reales del juego (averías, herramientas, productos, locales, servicios, objetivos) y juega miles de
   partidas con jugadores de distinto nivel. Sirve para ver en qué día se desbloquea cada cosa, cuánto pesa el
   alquiler y cuándo se acaba lo que hay por comprar, antes de tocar un precio.

   node tools/balance.js                  tabla resumida de los tres perfiles
   node tools/balance.js experto 60 400   un perfil, 60 días, 400 partidas
   RAW=1 node tools/balance.js ...        además, la evolución día a día

   Las reglas de flujo (quién entra, qué acepta, cuánto paga) están copiadas de js/main.js: si cambian allí, hay que
   cambiarlas aquí. Los datos, en cambio, se leen directamente de js/*.js. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');

function load(root) {
  const noop = () => {};
  const ctx2d = new Proxy({}, { get: (t, k) => (k === 'canvas' ? { width: 1, height: 1 } : k === 'measureText' ? () => ({ width: 1 }) : /Gradient$/.test(String(k)) ? () => ({ addColorStop: noop }) : noop), set: () => true });
  const el = () => ({ getContext: () => ctx2d, style: {}, classList: { add: noop, remove: noop, toggle: noop }, addEventListener: noop, width: 1, height: 1 });
  const win = { localStorage: { getItem: () => null, setItem: noop, removeItem: noop }, addEventListener: noop, devicePixelRatio: 1, performance: { now: () => 0 }, setTimeout, clearTimeout, navigator: {}, location: { protocol: 'file:', hostname: '' } };
  win.window = win; win.document = { createElement: el, addEventListener: noop, querySelector: () => null, getElementById: () => null, documentElement: { style: {} } };
  const sb = vm.createContext(Object.assign(win, { console }));
  for (const f of ['core', 'config', 'art', 'hero', 'devices', 'devices2', 'devices3', 'devices4', 'devices5', 'devices6', 'devices7', 'talk', 'engine', 'shop']) vm.runInContext(fs.readFileSync(path.join(root, 'js', f + '.js'), 'utf8'), sb, { filename: f + '.js' });
  const G = sb.G; G.hasPerk = G.hasPerk || (() => false); G.hasUp = G.hasUp || (() => false);
  return G;
}

/* ---------- perfiles de jugador ----------
   stars: probabilidad de entregar con 5, 4 y 3 estrellas (el resto, 2) · fail: no consigue repararlo
   price: reparto de presupuestos amigo / justo / caro · hint: usa la pista (sin propina)
   demand: probabilidad de salir a la Tienda a por el producto que le piden · upsell: de ofrecer la venta cruzada
   stock: llena la estantería con lo que cueste hasta ese precio · daily: solo pasa por la Tienda al abrir cada día
   reserve: guarda para el alquiler antes de comprar (0 = se lo gasta todo) · secs: segundos por paso de reparación
   waste: parte del presupuesto que se pierde en diagnósticos equivocados y piezas de más · decline: encargos que rechaza
   toolsFirst: completa el taller antes de mudarse de local */
const PROFILES = {
  // calibrado con una partida real: día 13, fama 146, 71 reparaciones (68 perfectas), 43 ventas
  experto: { stars: [0.955, 0.035, 0.01], fail: 0, price: [0.15, 0.65, 0.2], hint: 0, find: 0.8, rush: 0.9, catchShort: 0.95, demand: 0.5, upsell: 0.3, stock: 150, daily: true, reserve: 0, secs: 4, waste: 0.12, decline: 0.06, toolsFirst: true },
  medio: { stars: [0.72, 0.18, 0.07], fail: 0.03, price: [0.25, 0.65, 0.1], hint: 0.12, find: 0.6, rush: 0.8, catchShort: 0.7, demand: 0.3, upsell: 0.3, stock: 12, daily: true, reserve: 0.6, secs: 3.8, waste: 0.12, decline: 0.08, toolsFirst: true },
  novato: { stars: [0.45, 0.27, 0.16], fail: 0.1, price: [0.4, 0.55, 0.05], hint: 0.4, find: 0.35, rush: 0.55, catchShort: 0.4, demand: 0, upsell: 0.15, stock: 6, daily: true, reserve: 1, secs: 5, waste: 0.18, decline: 0.1, toolsFirst: true },
  // el que exprime las reglas: siempre caro, compra en cuanto puede y vende todo lo que le piden
  avaro: { stars: [0.97, 0.03, 0], fail: 0, price: [0, 0, 1], hint: 0, find: 0.95, rush: 0.95, catchShort: 1, demand: 1, upsell: 1, stock: 30, daily: false, reserve: 0, secs: 2.6, waste: 0, decline: 0, toolsFirst: false }
};

function prep(G) { // pasos y fungibles de cada avería, sacados del solucionador del juego
  const all = G.tools.map((t) => t.id), info = {}, unit = {};
  G.cons.forEach((c) => { unit[c.id] = c.price / c.uses; });
  for (const f of G.faults) {
    G.state = G.defaultState();
    const job = new G.Job(f, { rnd: () => 0 }); let n = 0, cons = 0;
    while (n < 400) {
      const st = job.solve(all);
      if (st.a === 'clean' && st.tool === 'brush') cons += unit.iso;
      if (st.a === 'solder') cons += st.tool === 'iron' ? unit.tin : unit.paste;
      if (st.a === 'bath') cons += unit.bath;
      n++; if (G.runStep(job, st).done) break;
    }
    info[f.id] = { steps: n, cons };
  }
  return info;
}

function run(G, info, prof, seed, days) {
  const R = G.rng(seed), rnd = () => R(), pick = (a) => a[Math.floor(rnd() * a.length)], clamp = G.clamp;
  const s = G.defaultState(); s.tutorial = false; s.goods = {}; s.svc = []; s.ups = []; s.claimed = []; s.kinds = {}; s.devsDone = {}; s.regulars = []; s.local = 0;
  G.state = s; G.hasUp = (id) => s.ups.includes(id);
  const pers = Object.keys(G.talk.pers), own = (t) => s.tools.includes(t);
  const out = { days: [], first: {}, late: 0, goals: 0, lost: 0, mast: 0 };
  let secs = 0, lastBuyer = false, returns = 0, dJobs = 0, dSales = 0, spentAll = 0;
  const mark = (k) => { if (out.first[k] == null) out.first[k] = s.day; };
  const stockOf = (id) => s.goods[id] || 0;
  const reserve = () => { const d = s.day % G.RENT_DAYS || G.RENT_DAYS; return prof.reserve * G.rentFor(s).total * d / G.RENT_DAYS; };
  const pay = (n) => { s.money = G.cents(s.money - n); spentAll += n; };

  function shop() {
    for (const g of G.goalsReady(s)) { s.claimed.push(g.id); s.money = G.cents(s.money + g.reward); out.goals += g.reward; }
    if (s.money < 0) return;
    const T = G.tierOf(s.rep), lv = s.local;
    for (let guard = 0; guard < 40; guard++) {
      const list = [];
      G.tools.filter((t) => !own(t.id) && (G.faults.some((f) => f.tier <= T && f.tools.includes(t.id)) || !G.faults.some((f) => f.tools.includes(t.id)))).forEach((t) => { // la Tienda avisa de las que aún no hacen falta
        const useful = G.faults.some((f) => f.tier <= T && f.tools.includes(t.id) && f.tools.filter((x) => !own(x)).length <= 2);
        list.push({ w: t.price * (useful ? 0.5 : prof.toolsFirst ? 1 : t.id === 'thermal' ? 3 : 2), price: t.price, go: () => { s.tools.push(t.id); mark('tool:' + t.id); if (s.tools.length === G.tools.length) mark('todas las herramientas'); } });
      });
      G.services.filter((v) => !s.svc.includes(v.id) && v.local <= lv).forEach((v) => list.push({ w: v.price * 1.2, price: v.price, go: () => { s.svc.push(v.id); mark('svc:' + v.id); s.dayCap = Math.max(s.dayCap, G.dayCapFor(s)); } }));
      G.ups.filter((u) => !s.ups.includes(u.id)).forEach((u) => list.push({ w: u.price * 1.5, price: u.price, go: () => { s.ups.push(u.id); mark('up:' + u.id); } }));
      G.decor.filter((u) => !(s.decor || []).includes(u.id)).forEach((u) => list.push({ w: u.price * 3, price: u.price, go: () => { s.decor = (s.decor || []).concat([u.id]); if (s.decor.length === G.decor.length) mark('toda la decoración'); } }));
      if (lv >= G.BRANCH.local) { const bp = G.branchPrice(s); list.push({ w: bp * 4, price: bp, go: () => { s.branches = (s.branches || 0) + 1; mark('sucursal ' + s.branches); } }); }
      const N = G.locals[lv + 1];
      if (N && s.rep >= N.fame) list.push({ w: N.price * (prof.toolsFirst ? 2.5 : 0.8), price: N.price, go: () => { s.local++; mark('local ' + s.local); s.dayCap = Math.max(s.dayCap, G.dayCapFor(s)); } });
      list.sort((a, b) => a.w - b.w);
      const it = list[0];
      if (!it) { if (!N) mark('nada más que comprar'); break; }
      if (s.money - it.price < reserve()) break; // ahorra para lo siguiente de la lista
      pay(it.price); it.go();
    }
    // estantería: una unidad de cada producto barato que ya le piden
    const room = () => G.shelfCap(s) - G.goodsCount(s);
    G.goods.filter((g) => g.tier <= T && (g.local || 0) <= lv && g.cost <= prof.stock && !stockOf(g.id)).forEach((g) => { if (room() > 0 && s.money - g.cost >= reserve()) { pay(g.cost); s.goods[g.id] = 1; } });
  }
  const sell = (g) => { s.goods[g.id]--; if (!s.goods[g.id]) delete s.goods[g.id]; s.money = G.cents(s.money + g.price); s.sold = (s.sold || 0) + 1; dSales += g.price - g.cost; };
  const review = (n) => { s.reviews.push({ s: n }); };

  function buyer() {
    const T = G.tierOf(s.rep), open = G.goods.filter((g) => g.tier <= T && (g.local || 0) <= s.local), have = open.filter((g) => stockOf(g.id) > 0);
    const g = have.length && rnd() < 0.68 ? pick(have) : pick(open);
    s.dayBuyers++; lastBuyer = true; secs += 18;
    if (!stockOf(g.id)) { if (rnd() < prof.demand && s.money >= g.cost) { pay(g.cost); s.goods[g.id] = 1; secs += 15; } else return; }
    sell(g); if (rnd() < 0.18) review(rnd() < 0.7 ? 5 : 4);
  }
  function buyerDue() {
    if (lastBuyer) { lastBuyer = false; return false; }
    if (s.done < 2 || s.dayBuyers >= G.buyersCap(s) + ((G.evToday(s) || {}).buyers || 0)) return false;
    return rnd() < (G.goodsCount(s) > 0 ? 0.42 : 0.16);
  }

  function customer() {
    const T = G.tierOf(s.rep), endVisit = () => { s.served++; s.dayServed++; };
    if (returns > 0 && rnd() < 0.35) { returns--; secs += 90; pay(4); review(3); endVisit(); return; } // chapuza que vuelve: se repara gratis
    const can = G.faults.filter((f) => f.tier <= T && f.tools.every(own));
    const tease = G.faults.filter((f) => f.tier <= T && f.tools.filter((t) => !own(t)).length === 1);
    let f;
    if (tease.length && s.served >= 2 && rnd() < 0.2) f = pick(tease);
    else {
      let pool = can.filter((x) => x.id !== s.lastFault); if (!pool.length) pool = can;
      const lote = G.loteDev(s), lp = lote ? can.filter((x) => x.dev === lote) : [];
      if (lp.length) { s.ev.seen++; pool = lp; }
      const ev = G.evToday(s), fresh = (dv) => { const n = G.mastCount(dv, s); return n === 0 ? 3 : n < G.MAST[0].n ? 1.6 : 1; };
      let tot = 0; const w = pool.map((x) => (tot += (1 + x.tier * x.tier * 0.5) * (ev && ev.match && ev.match(x) ? ev.w : 1) * fresh(x.dev))), x = rnd() * tot; f = pool[w.findIndex((v) => x <= v)] || pool[0];
    }
    const miss = f.tools.filter((t) => !own(t));
    if (miss.length) { // le falta una herramienta: la compra con el cliente esperando si le llega
      const t = G.toolById(miss[0]);
      if (s.money >= 0 && s.money - t.price >= reserve()) { pay(t.price); s.tools.push(t.id); mark('tool:' + t.id); if (s.tools.length === G.tools.length) mark('todas las herramientas'); secs += 20; }
      else { out.lost++; secs += 25; endVisit(); return; }
    }
    if (rnd() < prof.decline) { secs += 30; endVisit(); return; } // no se atreve, o el cliente se va sin acuerdo
    const p = pick(pers), reg = s.regulars.length && rnd() < 0.22, gen = rnd() * 0.3 - 0.15 + G.talk.pers[p].gen + (reg ? 0.15 : 0);
    const urgent = s.done >= 3 && rnd() < Math.min(0.7, (G.hasSvc('express', s) ? 0.3 : 0.15) * ((G.evToday(s) || {}).rush || 1));
    let extra = null;
    if (s.done >= 4 && !urgent && rnd() < 0.3) { const ex = G.extraFor(f, s.tools, T); if (ex.length) extra = pick(ex); }
    const base = Math.round(f.price * (urgent ? G.rushMul() : 1) * (1 + G.mastBonus(f.dev, s)) * G.evPay(f, s)), avg = G.rating(s);
    let x = rnd(), level = x < prof.price[0] ? 'low' : x < prof.price[0] + prof.price[1] ? 'fair' : 'high', quote;
    secs += 40;
    if (level === 'low') quote = Math.round(base * 0.8);
    else if (level === 'fair') { if (rnd() > 0.96) { endVisit(); return; } quote = base; }
    else {
      const ph = clamp(0.4 + s.rep * G.FAME_PRICE + gen + (avg == null ? 0 : (avg - 4) * 0.1) + (G.hasSvc('warranty', s) ? 0.12 : 0), 0.12, G.CARO_MAX);
      if (rnd() <= ph) quote = Math.round(base * 1.35);
      else if (rnd() < G.CARO_WALK) { endVisit(); return; } // se marcha sin regatear
      else quote = base;                                    // regatea: se le deja en el precio justo
    }
    x = rnd(); const works = x >= prof.fail; x = rnd();
    const stars = !works ? 1 : x < prof.stars[0] ? 5 : x < prof.stars[0] + prof.stars[1] ? 4 : x < prof.stars[0] + prof.stars[1] + prof.stars[2] ? 3 : 2;
    const hinted = rnd() < prof.hint;
    let cash = !works ? 0 : stars <= 2 ? Math.round(quote * 0.6) : quote, tip = works && stars === 5 && !hinted ? Math.max(1, Math.round(quote * G.tipRate(s))) : 0;
    let spent = G.partCost(f) + info[f.id].cons + quote * prof.waste * rnd() * 2, rep = !works ? -2 : stars - 3, revAdj = 0, st2 = info[f.id].steps;
    if (works && level === 'low') rep += 1;
    if (urgent && cash > 0) { if (rnd() < prof.rush) s.rushOk = (s.rushOk || 0) + 1; else { cash = Math.round(cash / G.rushMul()); tip = 0; revAdj -= 1; } }
    if (extra && works && rnd() < prof.find) {
      s.found = (s.found || 0) + 1;
      if (rnd() < clamp(0.74 + gen + (level === 'low' ? 0.1 : level === 'high' ? -0.2 : 0), 0.3, 0.97)) { cash += extra.price; spent += G.partCost(extra) + info[extra.id].cons; st2 += Math.round(info[extra.id].steps * 0.5); s.kinds[extra.id] = 1; }
    }
    if (!(G.hasSvc('card', s) && rnd() < 0.5) && s.done >= 2 && !reg && rnd() < (G.talk.shortP[p] || 0.1)) { tip = 0; if (rnd() > prof.catchShort) cash -= Math.max(1, Math.round(cash * (0.08 + rnd() * 0.17))); }
    secs += st2 * prof.secs * (works ? 1 : 1.3);
    const net = G.cents(cash + tip - spent);
    s.money = G.cents(s.money + net); s.rep = Math.max(0, s.rep + rep); dJobs += net; s.lastFault = f.id;
    let rs = !works ? 1 : stars >= 5 ? 5 : Math.max(2, stars);
    if (works && level === 'low') rs = Math.min(5, rs + 1);
    if (works && level === 'high') rs = Math.max(1, rs - 1);
    rs = clamp(rs + revAdj, 1, 5);
    if (rs === 5 && !reg && s.regulars.length < 6 && rnd() < 0.5) s.regulars.push(1);
    if (rs <= 2 || rnd() < 0.75) review(rs);
    if (works) {
      s.done++; if (stars === 5) s.perfect++; s.kinds[f.id] = 1; s.devsDone[f.dev] = 1;
      if (stars < 5 && rnd() < 0.3) returns++;
      if (f.tools.includes('bga')) s.bgaDone = 1;
      const up = G.mastAdd(f.dev, s); if (up) { s.money = G.cents(s.money + up.prize); out.mast += up.prize; }
      const opts = G.goods.filter((g) => stockOf(g.id) > 0 && (g.devs || []).includes(f.dev));
      if (stars >= 3 && opts.length && rnd() < prof.upsell && rnd() < 0.22 + 0.11 * stars + ((G.evToday(s) || {}).upsell || 0)) sell(pick(opts));
    }
    const ev = G.evToday(s);
    if (ev && ev.lote && s.ev.left > 0 && f.dev === s.ev.dev) { // encargo de empresa: prima si los tres salen con 4 ★ o más
      s.ev.left--; s.ev.sum += works ? cash : 0; if (works && stars >= 4) s.ev.ok++;
      if (!s.ev.left && s.ev.ok === s.ev.n) { const b = Math.round(s.ev.sum * 0.25); s.money = G.cents(s.money + b); dJobs += b; s.rep += 3; s.lotes = (s.lotes || 0) + 1; }
    }
    for (let i = 1; i <= G.TIERS.length; i++) if (G.tierOf(s.rep) >= i) mark('nivel ' + i);
    if (G.mastTotal(3, s) >= 1) mark('primer oro'); if (G.mastTotal(1, s) === Object.keys(G.devices).length) mark('bronce en todo');
    endVisit();
  }

  for (let d = 1; d <= days; d++) {
    s.day = d; s.dayServed = 0; s.dayBuyers = 0; dJobs = 0; dSales = 0; const evD = G.evRoll(s, rnd); s.dayCap = d === 1 ? 4 : Math.max(2, G.dayCapFor(s) + ((evD && evD.cap) || 0));
    const m0 = s.money, sp0 = spentAll;
    shop();
    while (s.dayServed < s.dayCap) { if (buyerDue()) buyer(); else customer(); if (!prof.daily) shop(); }
    const helper = (G.hasSvc('helper', s) ? (18 + Math.floor(rnd() * 13)) * (G.localOf(s).helper || 1) : 0) + G.branchIncome(s); s.money = G.cents(s.money + helper);
    let rent = 0;
    if (d % G.RENT_DAYS === 0) { rent = G.rentFor(s).total; s.money = G.cents(s.money - rent); if (s.money < 0) { out.late++; s.rep = Math.max(0, s.rep - 1); } }
    secs += 25;
    if (LESSONS[d - 1]) s.money = G.cents(s.money + LESSONS[d - 1]); // premios de «Primeros días»
    out.days.push({ day: d, rep: s.rep, tier: G.tierOf(s.rep), money: s.money, tools: s.tools.length, local: s.local, cap: s.dayCap, jobs: dJobs, sales: dSales, helper, rent, income: dJobs + dSales + helper, bought: spentAll - sp0, hours: secs / 3600, done: s.done, served: s.served, sold: s.sold || 0, claimed: s.claimed.length, svc: s.svc.length, ups: s.ups.length, kinds: Object.keys(s.kinds).length, delta: s.money - m0 });
  }
  out.final = s;
  return out;
}

const LESSONS = [5, 8, 12];
const med = (a) => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : NaN; };
function study(G, info, name, days, n) {
  const runs = []; for (let i = 0; i < n; i++) runs.push(run(G, info, PROFILES[name], 1000 + i * 7919, days));
  const at = (d, k) => med(runs.map((r) => r.days[d - 1][k]));
  const first = (k) => { const v = runs.map((r) => r.first[k]).filter((x) => x != null); return v.length >= n * 0.5 ? med(v) : null; };
  const hoursAt = (d) => (d == null ? null : at(Math.min(days, d), 'hours'));
  return { name, days, n, runs, at, first, hoursAt, late: runs.reduce((a, r) => a + r.late, 0) / n, goals: med(runs.map((r) => r.goals)), lost: med(runs.map((r) => r.lost)) };
}
const f1 = (v) => (v == null || isNaN(v) ? '  –' : (Math.round(v * 10) / 10).toString());
function report(S) {
  const L = [], pad = (s, n) => String(s).padStart(n), days = [1, 2, 3, 5, 7, 10, 13, 16, 20, 25, 30, 40, 50, 60, 80].filter((d) => d <= S.days);
  L.push('\n=== ' + S.name + ' · ' + S.n + ' partidas de ' + S.days + ' días ===');
  L.push(' día  fama niv  caja  herr local clien  ingreso  alquil.  horas  hechas vend. metas');
  for (const d of days) L.push(pad(d, 4) + pad(S.at(d, 'rep'), 6) + pad(S.at(d, 'tier'), 4) + pad(Math.round(S.at(d, 'money')), 6) + pad(S.at(d, 'tools'), 6) + pad(S.at(d, 'local'), 6) + pad(S.at(d, 'cap'), 6) +
    pad(Math.round(S.at(d, 'income')), 9) + pad(Math.round(G_rent(S, d)), 9) + pad(f1(S.at(d, 'hours')), 7) + pad(S.at(d, 'done'), 8) + pad(S.at(d, 'sold'), 6) + pad(S.at(d, 'claimed'), 6));
  const keys = ['nivel 2', 'nivel 3', 'nivel 4', 'nivel 5', 'nivel 6', 'tool:iron', 'tool:hotair', 'tool:microscope', 'tool:bga', 'todas las herramientas', 'local 1', 'local 2', 'local 3', 'local 4', 'toda la decoración', 'sucursal 1', 'sucursal 3', 'primer oro', 'bronce en todo'];
  L.push('hitos (día · hora de juego): ' + keys.map((k) => { const d = S.first(k); return k.replace('tool:', '') + ' ' + (d == null ? '—' : d + ' · ' + f1(S.hoursAt(d)) + ' h'); }).join(' | '));
  L.push('impagos de alquiler por partida: ' + f1(S.late) + ' · premios de objetivos: ' + Math.round(S.goals) + ' € · clientes perdidos por falta de herramienta: ' + S.lost);
  return L.join('\n');
}
// alquiler medio por día (el recibo llega cada RENT_DAYS)
function G_rent(S, d) { const a = Math.max(1, d - 2), v = []; for (let i = a; i <= Math.min(S.days, a + 2); i++) v.push(S.at(i, 'rent')); return v.reduce((x, y) => x + y, 0) / 3; }

if (require.main === module) {
  const G = load(path.join(__dirname, '..')), info = prep(G);
  const who = process.argv[2] && PROFILES[process.argv[2]] ? [process.argv[2]] : ['experto', 'medio', 'novato'];
  const days = +process.argv[3] || 60, n = +process.argv[4] || 300;
  for (const w of who) {
    const S = study(G, info, w, days, n); console.log(report(S));
    if (process.env.RAW) for (let d = 1; d <= days; d++) console.log(d, JSON.stringify(Object.fromEntries(['rep', 'tier', 'money', 'tools', 'local', 'cap', 'jobs', 'sales', 'helper', 'rent', 'bought', 'done', 'served', 'sold', 'claimed', 'svc', 'ups', 'kinds'].map((k) => [k, Math.round(S.at(d, k) * 10) / 10]))));
  }
}
module.exports = { load, prep, run, study, report, PROFILES };
