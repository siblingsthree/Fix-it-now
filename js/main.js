/* Fix It Now — escenas, entrada táctil e interfaz */
(function () {
  'use strict';
  const G = window.G, A = G.art, TAU = Math.PI * 2;
  const $ = (s) => document.querySelector(s);
  const S0 = G.loadState();
  const app = $('#app'), cv = $('#cv'), ctx = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1, scene = 'counter';
  const now = () => performance.now();
  const ease = (t) => 1 - Math.pow(1 - G.clamp(t, 0, 1), 3);
  const CLOSED = { on: true, plugged: true, faulty: false, pads: null };
  const SHORT = { hand: 'Manos', ph: 'Phillips', spudger: 'Palanca', precision: 'Precisión', tweezers: 'Pinzas', multimeter: 'Multímetro', lupa: 'Lupa', iron: 'Soldador', hotair: 'Aire caliente', microscope: 'Microscopio' };
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const st = () => G.state;

  /* ================= dibujo de aparatos ================= */
  function drawDevice(c, dev, job, env) {
    dev.base(c, env);
    for (const p of dev.sorted) {
      const s = job ? job.st[p.id] : CLOSED;
      if (job ? !job.visible(p.id) : p.under.length > 0) continue;
      if (p.kind === 'screw') {
        if (job && !job.st[p.holds].on) continue;
        if (s.on) A.screw(c, p.shape.cx, p.shape.cy, p.shape.r, p.head, env.spinId === p.id ? env.spinAng : 0.4);
        else A.hole(c, p.shape.cx, p.shape.cy, p.shape.r * 0.8);
        continue;
      }
      if (p.kind === 'plug') { p.draw(c, s, env); continue; }
      if (s.on) {
        const loose = p.heat === 'hotair' && s.pads && s.pads[0] === 'open';
        if (loose) { c.save(); c.translate(4, -4); c.rotate(0.02); }
        p.draw(c, s, env);
        if (s.faulty && p.defect && env.fine >= p.defectLevel) p.defect(c, s, env);
        if (loose) c.restore();
      } else if (p.footprint) p.footprint(c);
      if (p.pads && p.heat === 'iron') p.pads.forEach((pd, i) => A.pad(c, pd.x, pd.y, pd.r, s.on ? (s.pads ? s.pads[i] : 'ok') : 'open', env.fine));
    }
    if (env.powered && dev.powered) dev.powered(c, env);
  }
  const closedEnv = { fine: 0, powered: false, on: () => true };
  /* Capas en caché: el aparato solo se redibuja cuando cambia su estado. Safari en iOS es lento
     con sombras de canvas, así que cada fotograma se limita a copiar la capa y pintar animaciones. */
  const M = 34;
  function stateSig(job) {
    let s = job.testedOk ? '1' : '0';
    for (const p of job.dev.parts) { const t = job.st[p.id]; s += (t.on ? 'a' : 'b') + (t.plugged ? 'c' : 'd') + (t.faulty ? 'e' : 'f') + (t.pads ? t.pads.map((x) => x[0] + x[1]).join('') : ''); }
    return s;
  }
  function layer(L, job, ppu, fine, sig) {
    if (L.sig === sig && L.ppu === ppu && L.job === job && L.fine === fine) return L.cv;
    const dev = job.dev, w = Math.ceil((dev.w + 2 * M) * ppu), h = Math.ceil((dev.h + 2 * M) * ppu);
    if (!L.cv) L.cv = document.createElement('canvas');
    if (L.cv.width !== w || L.cv.height !== h) { L.cv.width = w; L.cv.height = h; }
    const k = L.cv.getContext('2d');
    k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, w, h); k.setTransform(ppu, 0, 0, ppu, M * ppu, M * ppu);
    drawDevice(k, dev, job, { fine, powered: fine ? false : job.testedOk, on: (id) => job.st[id].on });
    L.sig = sig; L.ppu = ppu; L.job = job; L.fine = fine;
    return L.cv;
  }
  const mainLayer = {}, fineLayer = {};

  /* ================= interfaz común ================= */
  function hud() {
    const s = st();
    $('#money').textContent = G.eur(s.money);
    $('#rep').textContent = '★ ' + G.fmtRating(G.rating(s));
    $('#day').textContent = 'Día ' + s.day;
    const canBuy = G.tools.some((t) => !s.tools.includes(t.id) && t.price <= s.money);
    $('#btnStore').classList.toggle('ping', canBuy && scene === 'counter');
  }
  let sheetBack = null;
  function sheet(html, back) {
    $('#sheet').innerHTML = html; $('#sheet').dataset.dismiss = '0'; $('#modal').classList.remove('hidden'); $('#sheet').scrollTop = 0; sheetBack = back || null;
  }
  function closeSheet() { $('#modal').classList.add('hidden'); const b = sheetBack; sheetBack = null; if (b) b(); }
  let toastT = 0;
  function toast(msg, cls) {
    if (!msg) return;
    const el = $('#toast'); el.textContent = msg; el.className = cls || ''; clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.add('hidden'), 2600);
  }
  const ACT = {};
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
    G.audioUnlock(); const fn = ACT[el.dataset.act]; if (fn) { G.sfx('tap'); fn(el.dataset.arg, el); }
  });
  $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal' && $('#sheet').dataset.dismiss === '1') closeSheet(); });

  /* ================= mostrador ================= */
  const NAMES_F = ['Carmen', 'Lucía', 'Marta', 'Pilar', 'Noelia', 'Aitana', 'Rosa', 'Lola', 'Amparo', 'Inés', 'Nuria', 'Sonia'];
  const NAMES_M = ['Antonio', 'Manolo', 'Javi', 'Sergio', 'Paco', 'Íker', 'Dani', 'Chema', 'Vicent', 'Raúl', 'Andrés', 'Kike'];
  const SKINS = ['#f3d6bc', '#e9c2a0', '#d8a67e', '#bb855c', '#8f5c3c', '#6d4428'];
  const HAIRC = ['#1c1612', '#3a2a1c', '#6b4a2a', '#a8742a', '#d8b56a', '#7a2e1c'];
  const SHIRTS = ['#2d5d8a', '#8a2d3a', '#2f6b4a', '#4a4a55', '#c9a03a', '#7a4a8a', '#d9d4c8', '#1f2a3a', '#b85c2a', '#3a8a8a'];
  const EYES = ['#5a3a1c', '#3b2a18', '#4a6a8a', '#4a7a4a', '#6b5a3a'];
  let custSeq = 0;
  function makeCustomer() {
    const r = Math.random, fem = r() < 0.5, old = r() < 0.25;
    const look = {
      fem, old, skin: G.pick(SKINS), hairC: old ? G.pick(['#8a8a8a', '#c9c9c9', '#a9a39a']) : G.pick(HAIRC),
      hair: fem ? G.pick(['long', 'bob', 'bun', 'curly', 'long']) : G.pick(['short', 'short', 'curly', 'bald', 'short']),
      beard: !fem && r() < 0.4 ? G.pick(['full', 'stubble']) : null, glasses: r() < 0.3,
      top: G.pick(['tee', 'shirt', 'hoodie']), shirt: G.pick(SHIRTS), eye: G.pick(EYES)
    };
    A.dropCache('person:');
    const pers = G.pick(Object.keys(G.talk.pers));
    return { id: ++custSeq, name: G.pick(fem ? NAMES_F : NAMES_M), look, pers, gen: r() * 0.3 - 0.15 + G.talk.pers[pers].gen };
  }
  function pickFault() {
    const s = st();
    if (s.tutorial && s.done === 0) return G.faultById('bulb-led');
    const own = s.tools;
    const T = G.tierOf(s.rep);
    const can = G.faults.filter((f) => f.tier <= T && f.tools.every((t) => own.includes(t)));
    const tease = G.faults.filter((f) => f.tier <= T && f.tools.filter((t) => !own.includes(t)).length === 1);
    if (tease.length && s.served >= 2 && Math.random() < 0.2) return G.pick(tease);
    let pool = can.filter((f) => f.id !== s.lastFault); if (!pool.length) pool = can;
    let tot = 0; const w = pool.map((f) => (tot += 1 + f.tier * f.tier * 0.5));
    const x = Math.random() * tot; return pool[w.findIndex((v) => x <= v)] || pool[0];
  }
  const C = { cust: null, fault: null, phase: 'idle', t0: 0, mood: 'neutral', quote: 0, level: '', result: null };
  function bubble(name, text) {
    const b = $('#bubble');
    if (!text) { b.classList.add('hidden'); return; }
    $('#bubName').textContent = name; $('#bubText').textContent = text; b.classList.remove('hidden');
  }
  function btns(list) {
    $('#counterBtns').innerHTML = list.map((b) => '<button class="cbtn' + (b.alt ? ' alt' : '') + '" data-act="' + b.act + '"' + (b.arg != null ? ' data-arg="' + esc(b.arg) + '"' : '') + (b.dis ? ' disabled' : '') + '>' + esc(b.label) + '</button>').join('');
  }
  const TK = G.talk;
  function addReview(stars, text) {
    const s = st(), rv = { n: C.cust.name, s: stars, t: text, d: s.day };
    s.reviews = (s.reviews || []).concat([rv]).slice(-20); return rv;
  }
  // avería agravada con la que vuelve un cliente: otra del mismo aparato que puedas reparar
  function escalate(p) {
    const own = st().tools;
    const can = G.faults.filter((f) => f.dev === p.dev && f.id !== p.fault && f.tools.every((t) => own.includes(t))).sort((a, b) => b.price - a.price);
    return can[0] || G.faultById(p.fault);
  }
  function startReturn(p) {
    A.dropCache('person:');
    C.cust = Object.assign({}, p.cust, { id: ++custSeq }); C.ret = p; C.fault = escalate(p); C.level = 'warranty'; C.quote = 0;
    C.phase = 'enter'; C.t0 = now(); C.mood = 'angry'; C.result = null;
    bubble('', ''); btns([]); G.sfx('bell'); hud(); G.saveState();
    setTimeout(() => {
      if (C.phase !== 'enter') return;
      C.phase = 'return';
      bubble(C.cust.name + ' · vuelve', TK.say(TK.back[p.cause] || TK.back.damage, { sym: C.fault.sym }));
      const miss = missingTools(C.fault);
      btns([miss.length ? { label: 'Garantía: te falta ' + G.toolById(miss[0]).name, act: 'warranty', dis: true } : { label: 'Repararlo en garantía (gratis)', act: 'warranty' },
        { label: 'Devolverle ' + G.eur(p.paid), act: 'refund', alt: true }]);
    }, 900);
  }
  ACT.warranty = () => enterBench(new G.Job(C.fault, { quote: 0 }));
  ACT.refund = () => {
    const s = st(), p = C.ret; if (!p) return;
    s.money = G.cents(Math.max(0, s.money - p.paid)); s.dayEarned = G.cents(s.dayEarned - p.paid); s.rep = Math.max(0, s.rep - 2);
    addReview(1, G.pick(TK.review.back1)); C.ret = null; G.saveState(); hud(); G.sfx('fail');
    bubble(C.cust.name, G.pick(TK.backRefund)); btns([]); setTimeout(() => endVisit(), 1700);
  };
  function startCustomer() {
    const s0 = st(), pi = (s0.pending || []).findIndex((p) => s0.served >= p.due);
    if (pi >= 0) return startReturn(s0.pending.splice(pi, 1)[0]);
    C.ret = null; C.level = '';
    C.cust = makeCustomer(); C.fault = pickFault(); C.phase = 'enter'; C.t0 = now(); C.mood = 'neutral'; C.result = null;
    bubble('', ''); btns([]); G.sfx('bell'); hud();
    setTimeout(() => {
      if (C.phase !== 'enter') return;
      C.phase = 'talk';
      const tag = Math.random() < 0.6 ? G.pick(TK.pers[C.cust.pers].tag) : '';
      bubble(C.cust.name, G.pick(TK.hello) + G.pick(C.fault.lines) + (tag ? ' ' + tag : ''));
      btns([{ label: 'Examinar y presupuestar', act: 'examine' }]);
    }, 900);
  }
  function leave(then) {
    C.phase = 'leave'; C.t0 = now(); bubble('', ''); btns([]);
    setTimeout(() => { C.cust = null; C.phase = 'idle'; then(); }, 650);
  }
  function nextOrDay() {
    const s = st();
    if (s.dayServed >= (s.dayCap || 4)) {
      const T = G.tierOf(s.rep), avg = G.rating(s), cap = G.dayCapFor(s);
      if (s.rentDay !== s.day) { s.rentDay = s.day; s.dayRent = s.day > 1 ? G.RENT * T : 0; s.money = G.cents(Math.max(0, s.money - s.dayRent)); G.saveState(); hud(); }
      const rent = s.dayRent || 0, earned = G.cents(s.dayEarned - rent), next = G.TIERS[T];
      sheet('<h2>Fin del día ' + s.day + '</h2><p>Has atendido a ' + s.dayServed + ' clientes.</p>' +
        '<div class="sum"><span>Beneficio de los encargos</span><span class="' + (s.dayEarned >= 0 ? 'pos' : 'neg') + '">' + G.eur(s.dayEarned) + '</span></div>' +
        '<div class="sum"><span>Alquiler, luz y consumibles</span><span class="' + (rent ? 'neg">−' + G.eur(rent) : 'muted">primer día gratis') + '</span></div>' +
        '<div class="sum total"><span>Caja del día</span><span class="' + (earned >= 0 ? 'pos' : 'neg') + '">' + G.eur(earned) + '</span></div>' +
        '<p class="muted">Valoración ' + (avg == null ? 'sin reseñas aún' : '★ ' + G.fmtRating(avg)) + ': mañana entrarán ' + cap + ' clientes.</p>' +
        '<p class="muted">Fama ' + s.rep + ': te traen ' + G.TIER_NAMES[T] + (next != null ? '. Con fama ' + next + ' llegarán ' + G.TIER_NAMES[T + 1] + '.' : '. Ya te confían lo más difícil.') + '</p>' +
        '<button class="big" data-act="newday">Abrir mañana</button><button class="big alt" data-act="store">Ir a la tienda</button>');
      return;
    }
    startCustomer();
  }
  ACT.newday = () => { const s = st(); s.day++; s.dayServed = 0; s.dayEarned = 0; s.dayCap = G.dayCapFor(s); G.saveState(); closeSheet(); hud(); startCustomer(); };

  function missingTools(f) { return f.tools.filter((t) => !st().tools.includes(t)); }
  function quoteSheet() {
    const f = C.fault, dev = G.devices[f.dev], miss = missingTools(f);
    const sib = G.faults.filter((x) => x.dev === f.dev && x.sym === f.sym);
    const costs = sib.map((x) => (x.fix === 'reflow' ? 0 : dev.byId[Array.isArray(x.part) ? x.part[0] : x.part].price));
    const lo = Math.min.apply(null, costs), hi = Math.max.apply(null, costs);
    const low = Math.round(f.price * 0.8), fair = f.price, high = Math.round(f.price * 1.35);
    const dis = miss.length ? ' disabled' : '';
    sheet('<h2>' + esc(dev.name) + '</h2><p class="muted">Síntoma: «' + esc(f.sym) + '»</p>' +
      '<h3>Tu valoración</h3><p>' + esc(f.diag) + '</p>' +
      '<h3>Herramientas necesarias</h3><div class="tags"><span class="tag">✓ Manos</span>' +
      f.tools.map((t) => '<span class="tag' + (miss.includes(t) ? ' no">✗ ' : '">✓ ') + esc(G.toolById(t).name) + '</span>').join('') + '</div>' +
      (miss.length ? '<p class="neg">Te falta: ' + miss.map((t) => esc(G.toolById(t).name) + ' (' + G.eur(G.toolById(t).price) + ')').join(', ') + '. Cómprala o rechaza el encargo.</p>' : '') +
      '<h3>Presupuesto</h3><p class="muted">Recambios estimados: ' + (lo === hi ? G.eur(lo) : 'entre ' + G.eur(lo) + ' y ' + G.eur(hi)) + ' (salen de tu bolsillo).</p>' +
      '<div class="prices">' +
      '<button class="price" data-act="quote" data-arg="low"' + dis + '><b>' + low + ' €</b><span>Precio amigo</span></button>' +
      '<button class="price mid" data-act="quote" data-arg="fair"' + dis + '><b>' + fair + ' €</b><span>Justo</span></button>' +
      '<button class="price" data-act="quote" data-arg="high"' + dis + '><b>' + high + ' €</b><span>Caro</span></button></div>' +
      (miss.length ? '<button class="big" data-act="store">Ir a la tienda</button>' : '') +
      '<button class="big alt" data-act="decline">No puedo repararlo</button>');
  }
  ACT.examine = () => { C.phase = 'quote'; quoteSheet(); };
  ACT.quote = (level) => {
    const f = C.fault, s = st();
    const price = level === 'low' ? Math.round(f.price * 0.8) : level === 'high' ? Math.round(f.price * 1.35) : f.price;
    sheetBack = null; closeSheet(); C.level = level;
    const avg = G.rating(s);
    const p = level === 'low' ? 1 : level === 'fair' ? 0.96 : G.clamp(0.4 + s.rep * 0.012 + C.cust.gen + (avg == null ? 0 : (avg - 4) * 0.1), 0.12, 0.88);
    if (Math.random() <= p) {
      C.quote = price; C.mood = level === 'low' ? 'happy' : 'neutral'; C.phase = 'accepted';
      bubble(C.cust.name, TK.say(TK.accept[level], { p: price }));
      btns([{ label: 'Ir al taller', act: 'bench' }]);
    } else if (level === 'high') {
      C.mood = 'angry'; C.phase = 'haggle';
      bubble(C.cust.name, TK.say(TK.haggle, { p: price, f: f.price }));
      btns([{ label: 'Vale, ' + f.price + ' €', act: 'haggle', arg: 'yes' }, { label: 'No bajo el precio', act: 'haggle', arg: 'no', alt: true }]);
    } else {
      C.mood = 'angry'; bubble(C.cust.name, G.pick(TK.think)); btns([]);
      setTimeout(() => endVisit(), 1500);
    }
  };
  ACT.haggle = (a) => {
    if (a === 'yes') { C.quote = C.fault.price; C.mood = 'neutral'; C.phase = 'accepted'; bubble(C.cust.name, G.pick(TK.haggleOk)); btns([{ label: 'Ir al taller', act: 'bench' }]); }
    else { bubble(C.cust.name, G.pick(TK.walk)); btns([]); setTimeout(() => endVisit(), 1400); }
  };
  ACT.decline = () => {
    sheetBack = null; closeSheet(); C.mood = 'neutral';
    bubble(C.cust.name, G.pick(TK.declined)); btns([]);
    setTimeout(() => endVisit(), 1500);
  };
  function endVisit() {
    const s = st(); s.served++; s.dayServed++; G.saveState();
    leave(nextOrDay);
  }
  ACT.bench = () => enterBench(new G.Job(C.fault, { quote: C.quote }));

  function afterJob(job, abandoned) {
    const s = st(), r = abandoned ? { works: false, stars: 0, mistakes: [], missingScrews: 0, pay: 0, tip: 0, spent: job.spent, net: -job.spent, rep: -1, abandoned: true } : job.result();
    if (r.works && C.level === 'low') r.rep += 1;
    const tier0 = G.tierOf(s.rep), ret = C.ret;
    if (ret) { // reparación en garantía: no se cobra; si falla, se devuelve el dinero
      C.ret = null; r.warranty = true; r.pay = 0; r.tip = 0; r.net = G.cents(-r.spent);
      if (r.works) { r.rep = 0; r.review = addReview(3, G.pick(TK.review.back3)); }
      else { r.refund = ret.paid; r.net = G.cents(r.net - ret.paid); r.rep = -3; r.review = addReview(1, G.pick(TK.review.back1)); }
    } else if (!s.tutorial || s.done > 0) {
      let rs = abandoned ? 2 : !r.works ? 1 : r.stars >= 5 ? 5 : Math.max(2, r.stars), txt = null;
      if (r.works && C.level === 'low') { rs = Math.min(5, rs + 1); if (rs === 5 && Math.random() < 0.5) txt = G.pick(TK.review.cheap); }
      if (r.works && C.level === 'high') { rs = Math.max(1, rs - 1); if (rs >= 3 && Math.random() < 0.5) txt = G.pick(TK.review.pricey); }
      if (rs <= 2 || Math.random() < 0.75) r.review = addReview(rs, txt || (abandoned ? TK.review[2][2] : G.pick(TK.review[rs])));
      const k = r.risk;
      if (r.works && k && k.cause && Math.random() < k.p) {
        s.pending = (s.pending || []).concat([{ cust: { name: C.cust.name, look: C.cust.look, pers: C.cust.pers, gen: C.cust.gen }, dev: job.fault.dev, fault: job.fault.id, cause: k.cause, due: s.served + 2 + Math.floor(Math.random() * 3), paid: G.cents(r.pay + r.tip) }]);
      }
    }
    s.money = G.cents(Math.max(0, s.money + r.net)); s.rep = Math.max(0, s.rep + r.rep); s.dayEarned = G.cents(s.dayEarned + r.net); s.lastFault = job.fault.id;
    if (r.works) { s.done++; if (r.stars === 5) s.perfect++; }
    if (G.tierOf(s.rep) > tier0) r.tierUp = G.tierOf(s.rep);
    const firstWin = r.works && job.fault.tier >= 5 && !s.won; if (firstWin) s.won = true;
    if (!abandoned) s.tutorial = false;
    G.saveState();
    scene = 'counter'; $('#benchUI').classList.add('hidden'); $('#counterUI').classList.remove('hidden'); $('#hud').classList.remove('hidden');
    C.phase = 'deliver'; C.result = r; C.mood = r.works ? (r.stars >= 4 ? 'happy' : 'neutral') : 'angry';
    bubble(C.cust.name, r.warranty ? G.pick(r.works ? TK.backFixed : TK.backRefund)
      : G.pick(abandoned ? TK.done.abandoned : !r.works ? TK.done.broken : r.tip ? TK.done.perfect : r.stars >= 3 ? TK.done.good : TK.done.sloppy));
    btns([]); hud(); G.sfx(r.works ? 'coin' : 'fail');
    setTimeout(() => resultSheet(r, firstWin), 900);
  }
  function resultSheet(r, firstWin) {
    const stars = '★'.repeat(r.stars) + '<i>' + '★'.repeat(5 - r.stars) + '</i>';
    let h = '<h2>' + (r.warranty ? (r.works ? 'Garantía resuelta' : 'Garantía fallida') : r.abandoned ? 'Encargo abandonado' : r.works ? 'Reparación entregada' : 'Reparación fallida') + '</h2><div class="stars">' + stars + '</div>';
    if (r.mistakes.length || r.missingScrews) {
      h += '<h3>Fallos</h3>' + r.mistakes.map((m) => '<p class="neg">• ' + esc(m) + '</p>').join('') +
        (r.missingScrews ? '<p class="neg">• Te han sobrado ' + r.missingScrews + ' tornillo' + (r.missingScrews > 1 ? 's' : '') + '</p>' : '');
    } else if (r.works) h += '<p class="pos" style="text-align:center">Trabajo impecable.</p>';
    h += '<h3>Caja</h3><div class="sum"><span>' + (r.warranty ? 'En garantía: no se cobra' : 'Presupuesto cobrado') + '</span><span>' + G.eur(r.pay) + '</span></div>' +
      (r.refund ? '<div class="sum"><span>Dinero devuelto al cliente</span><span class="neg">−' + G.eur(r.refund) + '</span></div>' : '') +
      (r.tip ? '<div class="sum"><span>Propina</span><span class="pos">+' + G.eur(r.tip) + '</span></div>' : r.works && r.stars === 5 && r.hinted ? '<div class="sum"><span>Propina</span><span class="muted">no: usaste la pista</span></div>' : '') +
      '<div class="sum"><span>Recambios</span><span class="' + (r.spent ? 'neg">−' : 'muted">') + G.eur(r.spent) + '</span></div>' +
      '<div class="sum total"><span>Beneficio</span><span class="' + (r.net >= 0 ? 'pos' : 'neg') + '">' + G.eur(r.net) + '</span></div>' +
      '<div class="sum"><span>Fama</span><span class="' + (r.rep >= 0 ? 'pos' : 'neg') + '">' + (r.rep >= 0 ? '+' : '−') + Math.abs(r.rep) + '</span></div>';
    if (r.review) h += '<h3>Reseña de ' + esc(r.review.n) + '</h3>' + reviewHTML(r.review);
    if (r.tierUp) h += '<h3>Se corre la voz</h3><p>Tu fama ya atrae encargos nuevos: ' + G.TIER_NAMES[r.tierUp] + '. Mira en la Tienda qué herramientas piden.</p>';
    if (firstWin) h += '<h3>¡Hito conseguido!</h3><p>Has reparado una placa base a nivel de componente. Ya eres técnico de microsoldadura: el taller no tiene techo.</p>';
    h += '<button class="big" data-act="nextcust">Siguiente cliente</button>';
    sheet(h);
  }
  function reviewHTML(v) { return '<div class="review"><div class="stars sm">' + '★'.repeat(v.s) + '<i>' + '★'.repeat(5 - v.s) + '</i></div><p>«' + esc(v.t) + '»</p></div>'; }
  ACT.reviews = () => {
    if (scene !== 'counter') return;
    const s = st(), all = (s.reviews || []).slice().reverse(), avg = G.rating(s), T0 = G.tierOf(s.rep), next = G.TIERS[T0];
    let h = '<h2>Reseñas del taller</h2><div class="rating"><b>' + G.fmtRating(avg) + '</b><span>★ de media · ' + all.length + ' reseña' + (all.length === 1 ? '' : 's') + '</span></div>' +
      '<p class="muted">La valoración media decide cuántos clientes entran al día (hoy ' + (s.dayCap || 4) + '; mañana ' + G.dayCapFor(s) + ') y cuánto aceptan pagar.</p>' +
      '<p class="muted">Fama ' + s.rep + ': te traen ' + G.TIER_NAMES[T0] + (next != null ? '. Con fama ' + next + ': ' + G.TIER_NAMES[T0 + 1] + '.' : '.') + '</p>';
    h += all.length ? all.slice(0, 8).map((v) => '<div class="row rv"><div class="txt"><b>' + esc(v.n) + ' <span class="muted">· día ' + v.d + '</span></b>' + reviewHTML(v) + '</div></div>').join('') : '<p>Aún no tienes reseñas. Los clientes opinan después de cada encargo.</p>';
    sheet(h + '<button class="big alt" data-act="close">Cerrar</button>'); $('#sheet').dataset.dismiss = '1';
  };
  ACT.nextcust = () => { sheetBack = null; closeSheet(); endVisit(); };

  function drawCounter(t) {
    const bg = A.cache('shop:' + Math.round(W) + 'x' + Math.round(H), W, H, (k) => A.shopScene(k, W, H));
    ctx.drawImage(bg, 0, 0, W, H);
    const cy = H * 0.66;
    if (C.cust) {
      let k = 1, x = W * 0.5;
      if (C.phase === 'enter') { k = ease((t - C.t0) / 800); x = G.lerp(W * 0.16, W * 0.5, k); }
      if (C.phase === 'leave') { k = 1 - ease((t - C.t0) / 600); x = G.lerp(W * 0.16, W * 0.5, k); }
      const sc = (H * 0.46) / 420;
      ctx.save(); ctx.globalAlpha = G.clamp(k * 1.4, 0, 1);
      ctx.translate(x, cy + H * 0.05 + Math.sin(t / 900) * 1.5);
      const pv = A.cache('person:' + C.cust.id + ':' + C.mood, 480, 490, (k) => { k.translate(240, 450); A.person(k, C.cust.look, C.mood); });
      ctx.drawImage(pv, -240 * sc, -450 * sc, 480 * sc, 490 * sc); ctx.restore();
    }
    A.counter(ctx, W, H);
    if (C.cust && C.fault && C.phase !== 'enter' && C.phase !== 'leave') {
      const dev = G.devices[C.fault.dev], rot = dev.h > dev.w * 1.15;
      const dw = rot ? dev.h : dev.w, dh = rot ? dev.w : dev.h;
      const bw = W * 0.46, bh = (H - cy) * 0.5, sq = 0.6;
      const s = Math.min(bw / dw, bh / (dh * sq));
      ctx.save(); ctx.translate(W / 2, cy + (H - cy) * 0.35); ctx.scale(s, s * sq);
      if (rot) ctx.rotate(-Math.PI / 2);
      ctx.translate(-dev.w / 2, -dev.h / 2);
      const dv = A.cache('closed:' + dev.id, dev.w + 2 * M, dev.h + 2 * M, (k) => { k.translate(M, M); drawDevice(k, dev, null, closedEnv); });
      ctx.drawImage(dv, -M, -M, dev.w + 2 * M, dev.h + 2 * M); ctx.restore();
    }
  }

  /* ================= tienda / menú ================= */
  function storeSheet() {
    const s = st();
    let h = '<h2>Tienda de herramientas</h2><p class="muted">Tienes ' + G.eur(s.money) + '. Las herramientas te permiten aceptar más encargos; la fama (' + s.rep + ') decide cuáles te traen.</p>';
    G.tools.forEach((t) => {
      const own = s.tools.includes(t.id);
      const unlocks = G.faults.filter((f) => f.tools.includes(t.id)).map((f) => G.devices[f.dev].name).filter((v, i, a) => a.indexOf(v) === i).slice(0, 3);
      h += '<div class="row"><img alt="" src="' + A.toolIconURL(t.id) + '"><div class="txt"><b>' + esc(t.name) + '</b><span>' + esc(t.desc) +
        (!own && unlocks.length ? ' Para: ' + esc(unlocks.join(', ')) + '.' : '') + '</span></div>' +
        (own ? '<button class="sbtn own" disabled>Tuya</button>' : '<button class="sbtn" data-act="buytool" data-arg="' + t.id + '"' + (t.price > s.money ? ' disabled' : '') + '>' + t.price + ' €</button>') + '</div>';
    });
    h += '<button class="big alt" data-act="close">Cerrar</button>';
    const back = C.phase === 'quote' ? quoteSheet : (st().dayServed >= (st().dayCap || 4) && C.phase === 'idle' ? nextOrDay : null);
    sheet(h, back); $('#sheet').dataset.dismiss = '1';
  }
  ACT.store = () => storeSheet();
  ACT.close = () => closeSheet();
  ACT.buytool = (id) => {
    const s = st(), t = G.toolById(id); if (!t || s.tools.includes(id) || s.money < t.price) return;
    s.money = G.cents(s.money - t.price); s.tools = G.tools.map((x) => x.id).filter((x) => s.tools.includes(x) || x === id);
    G.saveState(); G.sfx('buy'); hud(); const b = sheetBack; storeSheet(); sheetBack = b;
  };
  function menuSheet() {
    const s = st();
    sheet('<h2>Fix It Now</h2><p class="muted">Reparaciones completadas: ' + s.done + ' · Perfectas: ' + s.perfect + ' · Herramientas: ' + s.tools.length + '/' + G.tools.length + '</p>' +
      '<button class="big alt" data-act="sound">Sonido: ' + (s.sound ? 'activado' : 'silenciado') + '</button>' +
      '<button class="big alt" data-act="howto">Cómo se juega</button>' +
      '<button class="big danger" data-act="reset">Borrar partida</button><button class="big" data-act="close">Volver</button>');
    $('#sheet').dataset.dismiss = '1';
  }
  ACT.menu = () => menuSheet();
  ACT.sound = () => { st().sound = !st().sound; G.saveState(); menuSheet(); };
  ACT.reset = () => sheet('<h2>¿Borrar la partida?</h2><p>Perderás el dinero, las herramientas, la fama y las reseñas.</p><button class="big danger" data-act="reset2">Sí, empezar de cero</button><button class="big alt" data-act="menu">Cancelar</button>');
  ACT.reset2 = () => { G.resetState(); sheetBack = null; closeSheet(); if (scene === 'bench') { scene = 'counter'; $('#benchUI').classList.add('hidden'); $('#counterUI').classList.remove('hidden'); $('#hud').classList.remove('hidden'); } hud(); C.cust = null; introSheet(); };
  const HOWTO = '<ul class="how"><li><b>Mostrador:</b> escucha al cliente, examina el aparato y da un presupuesto.</li>' +
    '<li><b>Taller:</b> elige una herramienta abajo y toca la pieza. Los tornillos y las soldaduras se hacen manteniendo pulsado.</li>' +
    '<li><b>Diagnóstico:</b> mira, mide con el multímetro y usa la lupa. Pide solo el recambio que haga falta: lo pagas tú.</li>' +
    '<li><b>Entrega:</b> prueba, cierra con todos sus tornillos y entrega. Sin errores ni pistas, hay propina.</li>' +
    '<li><b>Negocio:</b> la fama atrae aparatos más caros y las reseñas ★, más clientes al día. Si entregas una chapuza, volverá en garantía.</li></ul>';
  ACT.howto = () => { sheet('<h2>Cómo se juega</h2>' + HOWTO + '<button class="big" data-act="close">Entendido</button>'); $('#sheet').dataset.dismiss = '1'; };
  function introSheet() {
    sheet('<div class="hero"><div class="logo">FIX IT NOW</div><div class="tagline">Tu taller de reparaciones</div></div>' +
      '<p>Acabas de abrir un pequeño taller con un destornillador y muchas ganas. Empieza por lo sencillo, compra herramientas y llega a reparar placas base a nivel de componente.</p>' +
      HOWTO + '<button class="big" data-act="start">Abrir la tienda</button>');
  }
  ACT.start = () => { sheetBack = null; closeSheet(); startCustomer(); };

  /* ================= banco de trabajo ================= */
  const B = { job: null, tool: 'hand', view: { s: 1, ox: 0, oy: 0 }, hold: null, lens: null, ghosts: [], smoke: [], hint: null, pid: null };
  function enterBench(job) {
    B.job = job; B.tool = 'hand'; B.hold = null; B.lens = null; B.ghosts = []; B.smoke = []; B.hint = null;
    scene = 'bench'; $('#counterUI').classList.add('hidden'); $('#hud').classList.add('hidden'); $('#benchUI').classList.remove('hidden');
    $('#jobTitle').innerHTML = '<b>' + esc(job.dev.name) + '</b><span>«' + esc(job.fault.sym) + '» · ' + G.eur(job.quote) + '</span>';
    $('#toast').classList.add('hidden'); $('#guide').classList.add('hidden');
    renderToolbar(); renderTray(); layoutBench(); refreshGuide();
    if (st().tutorial) toast('Elige herramienta abajo y toca la pieza. Sigue la guía verde.');
  }
  function layoutBench() {
    if (!B.job) return;
    const top = $('#benchTop').offsetHeight + 66, bot = $('#benchBottom').offsetHeight + 6, dev = B.job.dev;
    const aw = W - 14, ah = Math.max(120, H - top - bot);
    const s = Math.min(aw / dev.w, ah / dev.h);
    B.view = { s, ox: (W - dev.w * s) / 2, oy: top + (ah - dev.h * s) / 2 };
    B.area = { top: top - 60, bot: H - bot };
  }
  function renderToolbar() {
    const own = st().tools;
    $('#toolbar').innerHTML = G.tools.filter((t) => own.includes(t.id)).map((t) =>
      '<button class="tool' + (t.id === B.tool ? ' sel' : '') + '" data-act="tool" data-arg="' + t.id + '"><img alt="" src="' + A.toolIconURL(t.id) + '"><span>' + SHORT[t.id] + '</span></button>').join('');
    const lcd = $('#lcd'); lcd.classList.toggle('hidden', B.tool !== 'multimeter');
    if (B.tool === 'multimeter') { lcd.classList.remove('bad'); $('#lcdLabel').textContent = 'MULTÍMETRO'; $('#lcdValue').textContent = 'toca un componente'; }
  }
  ACT.tool = (id) => { B.tool = id; B.hold = null; B.lens = null; renderToolbar(); markGuide(); if ((id === 'lupa' || id === 'microscope') && !B.lensTip) { B.lensTip = true; toast('Mantén el dedo sobre la placa para ampliar.'); } };
  function renderTray() {
    const job = B.job; let h = '';
    job.tray.forEach((it, i) => {
      h += '<button class="chip' + (it.isNew ? ' new' : '') + '" data-act="install" data-arg="' + i + '" data-part="' + it.part + '">' + esc(job.P[it.part].name) + '<small>' + (it.isNew ? 'nuevo' : 'retirado') + '</small></button>';
    });
    const n = job.screwsOut();
    if (n) h += '<span class="chip info">Tornillos fuera: ' + n + '</span>';
    if (!h) h = '<span class="chip info">Bandeja vacía: aquí irán las piezas que retires</span>';
    $('#tray').innerHTML = h;
  }
  function applyResult(r) {
    if (!r) return;
    if (r.sfx) G.sfx(r.sfx);
    if (r.meter) { const lcd = $('#lcd'); lcd.classList.toggle('bad', !!r.meter.bad); $('#lcdLabel').textContent = r.meter.label; $('#lcdValue').textContent = r.meter.value; }
    if (r.msg) toast(r.msg, r.ok ? '' : 'bad');
    renderTray(); refreshGuide();
  }
  ACT.install = (i) => {
    const job = B.job, it = job.tray[+i]; if (!it) return;
    applyResult(job.install(+i));
  };
  ACT.parts = () => {
    const job = B.job;
    let h = '<h2>Recambios</h2><p class="muted">Se descuentan de lo que cobres. Pide solo lo que esté averiado.</p>';
    job.dev.parts.filter((p) => p.price != null).forEach((p) => {
      h += '<div class="row"><div class="txt"><b>' + esc(p.name) + '</b><span>' + (p.pads ? (p.heat === 'hotair' ? 'Soldado (SMD): aire caliente' : 'Soldado: requiere soldador') : 'Sustitución directa') + '</span></div>' +
        '<button class="sbtn" data-act="buypart" data-arg="' + p.id + '">' + G.eur(p.price) + '</button></div>';
    });
    h += '<button class="big alt" data-act="close">Cerrar</button>';
    sheet(h); $('#sheet').dataset.dismiss = '1';
  };
  ACT.buypart = (id) => { const r = B.job.buy(id); closeSheet(); applyResult(r); };
  ACT.test = () => {
    const r = B.job.test(); G.sfx(r.sfx); toast(r.msg, r.ok ? 'good' : 'bad'); refreshGuide();
  };
  ACT.deliver = () => {
    const job = B.job;
    if (!job.assembled()) { G.sfx('err'); toast('Antes de entregar, monta todas las piezas y tapas de la bandeja.', 'bad'); return; }
    const k = job.risks(), w = [];
    if (!job.testedOk) w.push('No lo has probado con éxito: si no funciona, el cliente no pagará.');
    if (k.screws) w.push('Falta' + (k.screws > 1 ? 'n ' + k.screws + ' tornillos' : ' 1 tornillo') + ' por poner: lo que sujetan puede soltarse y hacer un cortocircuito.');
    if (k.cold) w.push('Hay ' + k.cold + ' soldadura' + (k.cold > 1 ? 's frías' : ' fría') + ': aguanta ahora, pero fallará con el uso.');
    if (w.length) {
      sheet('<h2>¿Entregar así?</h2>' + w.map((x) => '<p class="neg">• ' + esc(x) + '</p>').join('') +
        (k.screws || k.cold ? '<p class="muted">Si el aparato falla en casa del cliente, volverá enfadado y con una avería mayor: tendrás que repararla gratis o devolverle el dinero, y te dejará una mala reseña.</p>' : '') +
        '<button class="big alt" data-act="close">Seguir trabajando</button><button class="big danger" data-act="deliver2">Entregar igualmente</button>');
      return;
    }
    afterJob(job, false);
  };
  ACT.deliver2 = () => { closeSheet(); afterJob(B.job, false); };
  ACT.quit = () => sheet('<h2>¿Abandonar el encargo?</h2><p>Devolverás el aparato sin reparar. Perderás fama, te caerá una mala reseña y no recuperas lo gastado en recambios.</p>' +
    '<button class="big alt" data-act="close">Seguir trabajando</button><button class="big danger" data-act="quit2">Abandonar</button>');
  ACT.quit2 = () => { closeSheet(); afterJob(B.job, true); };
  ACT.hint = () => {
    if (!st().tutorial) { if (!B.job.hints) toast('Pista usada: en este encargo no habrá propina.'); B.job.hints++; }
    showHint(6000);
  };

  function showHint(ms) {
    const job = B.job, step = job.solve();
    B.hint = { step, until: ms ? now() + ms : Infinity };
    const g = $('#guide'); g.textContent = job.stepText(step); g.classList.remove('hidden');
    markGuide();
  }
  function refreshGuide() {
    if (!B.job) return;
    if (st().tutorial || (B.hint && B.hint.until > now())) showHint(st().tutorial ? 0 : Math.max(1500, B.hint.until - now()));
  }
  function markGuide() {
    document.querySelectorAll('#benchUI .ping').forEach((e) => e.classList.remove('ping'));
    const h = B.hint; if (!h || h.until < now()) return;
    const s = h.step;
    if (s.tool && s.tool !== B.tool) { const el = document.querySelector('.tool[data-arg="' + s.tool + '"]'); if (el) { el.classList.add('ping'); el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } }
    if (s.a === 'install') { const el = document.querySelector('.chip[data-arg="' + s.item + '"]'); if (el) el.classList.add('ping'); }
    if (s.a === 'buy') $('#btnParts').classList.add('ping');
    if (s.a === 'test') $('#btnTest').classList.add('ping');
    if (s.a === 'deliver') $('#btnDeliver').classList.add('ping');
  }

  /* ---------- detección de toques ---------- */
  function shapeDist(sh, x, y) {
    if (sh.r != null) return Math.max(0, Math.hypot(x - sh.cx, y - sh.cy) - sh.r);
    if (sh.rx != null) { const k = Math.hypot((x - sh.cx) / sh.rx, (y - sh.cy) / sh.ry); return k <= 1 ? 0 : (k - 1) * Math.min(sh.rx, sh.ry); }
    const dx = Math.max(sh.x - x, 0, x - (sh.x + sh.w)), dy = Math.max(sh.y - y, 0, y - (sh.y + sh.h));
    return Math.hypot(dx, dy);
  }
  function hitTest(lx, ly, tool) {
    const job = B.job, dev = job.dev, minR = 24 / B.view.s;
    if (tool === 'iron' || tool === 'hotair') {
      let best = null, bd = 1e9;
      for (const p of dev.parts) {
        if (!p.pads || !job.visible(p.id)) continue;
        p.pads.forEach((pd, i) => { const d = Math.hypot(lx - pd.x, ly - pd.y); if (d <= Math.max(pd.r * 1.4, minR) && d < bd) { bd = d; best = { id: p.id, pad: i }; } });
      }
      if (best) return best;
    }
    const driver = tool === 'ph' || tool === 'precision';
    let best = null, bd = 1e9;
    for (let i = dev.sorted.length - 1; i >= 0; i--) {
      const p = dev.sorted[i]; if (!job.shown(p.id)) continue;
      const sh = p.shape, small = sh.r != null ? sh.r < minR : sh.rx != null ? false : Math.min(sh.w, sh.h) < minR * 2;
      if (!small || p.kind === 'cover' || p.fixed) continue;
      if (p.kind === 'screw' && !driver) continue;
      const d = shapeDist(sh, lx, ly);
      if (d <= minR * 0.9 && d < bd) { bd = d; best = { id: p.id }; }
    }
    if (best) return best;
    for (let i = dev.sorted.length - 1; i >= 0; i--) {
      const p = dev.sorted[i]; if (!job.shown(p.id)) continue;
      if (shapeDist(p.shape, lx, ly) === 0) return { id: p.id };
    }
    return null;
  }
  function pos(e) { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  cv.addEventListener('pointerdown', (e) => {
    G.audioUnlock();
    if (scene !== 'bench' || B.pid != null || !B.job) return;
    B.pid = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch (_) { /* */ }
    const p = pos(e), tool = B.tool, lx = (p.x - B.view.ox) / B.view.s, ly = (p.y - B.view.oy) / B.view.s;
    e.preventDefault();
    if (tool === 'lupa' || tool === 'microscope') { B.lens = { x: p.x, y: p.y }; return; }
    const hit = hitTest(lx, ly, tool); if (!hit) return;
    const r = B.job.act(tool, hit.id, hit.pad);
    if (r.hold) { B.hold = { h: r.hold, t0: now(), x: p.x, y: p.y, id: hit.id, pad: hit.pad }; G.sfx(r.hold.sfx); return; }
    if (r.removed) B.ghosts.push({ id: r.removed, t0: now(), faulty: B.job.tray[B.job.tray.length - 1].faulty });
    applyResult(r);
  });
  cv.addEventListener('pointermove', (e) => {
    if (e.pointerId !== B.pid) return;
    const p = pos(e);
    if (B.lens) { B.lens.x = p.x; B.lens.y = p.y; }
    if (B.hold && Math.hypot(p.x - B.hold.x, p.y - B.hold.y) > 30) releaseHold();
  });
  function releaseHold() {
    const h = B.hold; if (!h) return;
    const frac = (now() - h.t0) / h.h.dur;
    B.hold = null;
    if (h.h.mode === 'gauge') applyResult(h.h.commit(frac));
  }
  function endPointer(e) { if (e.pointerId !== B.pid) return; B.pid = null; B.lens = null; releaseHold(); }
  cv.addEventListener('pointerup', endPointer); cv.addEventListener('pointercancel', endPointer); cv.addEventListener('lostpointercapture', endPointer);
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('touchmove', (e) => { if (e.target === cv) e.preventDefault(); }, { passive: false });
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  // iOS solo desbloquea el audio dentro de un gesto que termina (touchend / click)
  document.addEventListener('touchend', () => G.audioUnlock(), { passive: true });

  function partCenter(p, pad) {
    if (pad != null && p.pads) return [p.pads[pad].x, p.pads[pad].y, Math.max(p.pads[pad].r * 1.8, 16)];
    const sh = p.shape;
    return sh.r != null ? [sh.cx, sh.cy, sh.r * 1.25 + 6] : sh.rx != null ? [sh.cx, sh.cy, 0] : [sh.x + sh.w / 2, sh.y + sh.h / 2, 0];
  }
  function drawBench(t) {
    A.bench(ctx, W, H);
    const job = B.job, v = B.view;
    let spinId = null, spinAng = 0;
    if (B.hold) {
      const h = B.hold, frac = (t - h.t0) / h.h.dur;
      if (h.h.spin) { spinId = h.id; spinAng = 0.4 + frac * h.h.spin * TAU * 1.5; }
      if (h.h.heat && Math.random() < 0.5) { const pc = partCenter(job.P[h.id], h.pad); B.smoke.push({ x: pc[0] + (Math.random() - 0.5) * 8, y: pc[1], vx: (Math.random() - 0.5) * 0.4, vy: -0.9 - Math.random() * 0.6, t0: t, r: 5 + Math.random() * 6 }); }
      if (h.h.mode === 'auto' && frac >= 1) { B.hold = null; applyResult(h.h.commit(1)); }
      else if (h.h.mode === 'gauge' && frac >= G.SOLDER.max) { B.hold = null; applyResult(h.h.commit(frac)); }
    }
    const env = { fine: 0, powered: job.testedOk, on: (id) => job.st[id].on }, dev = job.dev, sig = stateSig(job);
    ctx.drawImage(layer(mainLayer, job, v.s * dpr, 0, sig), v.ox - M * v.s, v.oy - M * v.s, (dev.w + 2 * M) * v.s, (dev.h + 2 * M) * v.s);
    ctx.save(); ctx.translate(v.ox, v.oy); ctx.scale(v.s, v.s);
    if (spinId) { const sp = job.P[spinId]; A.screw(ctx, sp.shape.cx, sp.shape.cy, sp.shape.r, sp.head, spinAng); }
    // piezas que salen
    B.ghosts = B.ghosts.filter((g) => t - g.t0 < 300);
    B.ghosts.forEach((g) => {
      const k = (t - g.t0) / 300, p = job.P[g.id];
      ctx.save(); ctx.globalAlpha = 1 - k; ctx.translate(0, -60 * ease(k));
      p.draw(ctx, { on: true, plugged: true, faulty: g.faulty, pads: null }, env); ctx.restore();
    });
    // calor y humo
    if (B.hold && B.hold.h.heat) { const pc = partCenter(job.P[B.hold.id], B.hold.pad); A.glow(ctx, pc[0], pc[1], B.tool === 'hotair' ? 46 : 20, 'rgba(255,150,60,.75)'); }
    B.smoke = B.smoke.filter((s) => t - s.t0 < 900);
    B.smoke.forEach((s) => { const k = (t - s.t0) / 900; s.x += s.vx; s.y += s.vy; ctx.fillStyle = 'rgba(210,210,215,' + 0.28 * (1 - k) + ')'; A.circle(ctx, s.x, s.y, s.r * (1 + k * 2)); ctx.fill(); });
    // pista
    if (B.hint && B.hint.until > t && B.hint.step.part) {
      const stp = B.hint.step, p = job.P[stp.part], pulse = 0.5 + 0.5 * Math.sin(t / 180);
      ctx.strokeStyle = 'rgba(155,226,143,' + (0.55 + 0.45 * pulse) + ')'; ctx.lineWidth = (3 + pulse * 2) / v.s; ctx.setLineDash([10 / v.s, 7 / v.s]); ctx.lineDashOffset = -t / 40;
      if (stp.pad != null) { const pc = partCenter(p, stp.pad); A.circle(ctx, pc[0], pc[1], pc[2] + 6 / v.s); ctx.stroke(); }
      else if (p.shape.r != null) { A.circle(ctx, p.shape.cx, p.shape.cy, p.shape.r + 10 / v.s); ctx.stroke(); }
      else if (p.shape.rx != null) { ctx.beginPath(); ctx.ellipse(p.shape.cx, p.shape.cy, p.shape.rx + 8, p.shape.ry + 8, 0, 0, Math.PI * 2); ctx.stroke(); }
      else { const sh = p.shape; A.rr(ctx, sh.x - 6, sh.y - 6, sh.w + 12, sh.h + 12, 12); ctx.stroke(); }
      ctx.setLineDash([]);
    } else if (B.hint && B.hint.until <= t) { B.hint = null; $('#guide').classList.add('hidden'); markGuide(); }
    ctx.restore();
    // indicador de pulsación
    if (B.hold) {
      const h = B.hold, frac = (t - h.t0) / h.h.dur, R = 30;
      let x = G.clamp(h.x, R + 8, W - R - 8), y = h.y - 78; if (y < 110) y = h.y + 86;
      ctx.save(); ctx.lineCap = 'butt';
      ctx.fillStyle = 'rgba(12,13,16,.85)'; A.circle(ctx, x, y, R + 9); ctx.fill();
      const a0 = -Math.PI / 2, full = TAU;
      ctx.lineWidth = 9;
      if (h.h.mode === 'gauge') {
        const m = G.SOLDER.max, seg = (a, b, col) => { ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(x, y, R, a0 + (a / m) * full, a0 + (b / m) * full); ctx.stroke(); };
        seg(0, G.SOLDER.lo, '#5b6470'); seg(G.SOLDER.lo, G.SOLDER.hi, '#4fd06b'); seg(G.SOLDER.hi, m, '#e0483c');
        const a = a0 + (Math.min(frac, m) / m) * full;
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * (R - 13), y + Math.sin(a) * (R - 13)); ctx.lineTo(x + Math.cos(a) * (R + 7), y + Math.sin(a) * (R + 7)); ctx.stroke();
        A.text(ctx, frac < G.SOLDER.lo ? 'calor' : frac <= G.SOLDER.hi ? '¡suelta!' : '¡quema!', x, y, 10, '#fff', 'center', '700');
      } else {
        ctx.strokeStyle = '#3a3f48'; ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.stroke();
        ctx.strokeStyle = '#f0a23b'; ctx.beginPath(); ctx.arc(x, y, R, a0, a0 + G.clamp(frac, 0, 1) * full); ctx.stroke();
      }
      ctx.restore();
    }
    // lupa / microscopio
    if (B.lens) {
      const ar = B.area || { top: 60, bot: H - 200 }, mag = B.tool === 'lupa' ? 2.3 : 4.4;
      const R = Math.min(W * 0.3, 128, (ar.bot - ar.top) * 0.34);
      // siempre dentro de la zona visible del banco y, si puede, sin quedar bajo el dedo
      let cx = G.clamp(B.lens.x, R + 8, W - R - 8), cy = G.clamp(B.lens.y - R - 40, ar.top + R, ar.bot - R);
      if (Math.hypot(cx - B.lens.x, cy - B.lens.y) < R + 24) cx = G.clamp(B.lens.x > W / 2 ? B.lens.x - R - 46 : B.lens.x + R + 46, R + 8, W - R - 8);
      const lx = (B.lens.x - v.ox) / v.s, ly = (B.lens.y - v.oy) / v.s;
      ctx.save(); A.shadow(ctx, 24, 8, 'rgba(0,0,0,.7)'); ctx.fillStyle = '#1d3140'; A.circle(ctx, cx, cy, R); ctx.fill(); ctx.restore();
      ctx.save(); A.circle(ctx, cx, cy, R); ctx.clip();
      const Sx = v.s * mag, ppu = Math.min(Sx * dpr, Math.sqrt(5e6 / ((dev.w + 2 * M) * (dev.h + 2 * M))));
      ctx.drawImage(layer(fineLayer, job, ppu, B.tool === 'lupa' ? 1 : 2, sig), cx - (lx + M) * Sx, cy - (ly + M) * Sx, (dev.w + 2 * M) * Sx, (dev.h + 2 * M) * Sx);
      ctx.restore();
      ctx.fillStyle = A.rg(ctx, cx, cy, R * 0.2, R, [[0, 'rgba(255,255,255,0)'], [0.8, 'rgba(255,255,255,.04)'], [1, 'rgba(200,230,255,.28)']], cx - R * 0.3, cy - R * 0.4);
      A.circle(ctx, cx, cy, R); ctx.fill();
      ctx.strokeStyle = A.lg(ctx, cx - R, cy - R, cx + R, cy + R, [[0, '#f4f4f4'], [0.5, '#8a8f97'], [1, '#3a3d44']]); ctx.lineWidth = 7; A.circle(ctx, cx, cy, R); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; A.circle(ctx, B.lens.x, B.lens.y, 9); ctx.stroke();
      A.text(ctx, B.tool === 'lupa' ? '×2' : '×40', cx, cy + R - 14, 11, 'rgba(255,255,255,.85)', 'center', '700');
    }
  }

  /* ================= bucle ================= */
  function resize() {
    const r = app.getBoundingClientRect();
    W = Math.max(200, r.width); H = Math.max(300, r.height); dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    A.dropCache('shop:'); A.dropCache('counter:'); A.dropCache('bench:');
    layoutBench();
  }
  window.addEventListener('resize', resize); window.addEventListener('orientationchange', () => setTimeout(resize, 200));
  function frame(t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    try { if (scene === 'bench' && B.job) drawBench(t); else drawCounter(t); } catch (err) { if (!frame.err) { frame.err = err; console.error(err); } }
    requestAnimationFrame(frame);
  }
  $('#btnStore').dataset.act = 'store'; $('#btnMenu').dataset.act = 'menu';
  $('#btnQuit').dataset.act = 'quit'; $('#btnHint').dataset.act = 'hint';
  $('#btnParts').dataset.act = 'parts'; $('#btnTest').dataset.act = 'test'; $('#btnDeliver').dataset.act = 'deliver';

  resize(); hud();
  if (S0.served === 0 && S0.done === 0) introSheet(); else startCustomer();
  requestAnimationFrame(frame);

  // ganchos para pruebas automáticas
  G.ui = { B, C, ACT, enterBench, hitTest, drawDevice, startCustomer, view: () => ({ W, H, scene }), frameError: () => frame.err || null };
})();

/* PWA: caché sin conexión cuando se sirve por HTTPS (en un visor incrustado se ignora) */
(function () {
  try {
    if ('serviceWorker' in navigator && location.protocol === 'https:' && window.top === window) navigator.serviceWorker.register('sw.js').catch(function () { });
  } catch (e) { /* ignorar */ }
})();
