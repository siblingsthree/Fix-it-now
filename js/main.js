/* Fix It Now — escenas, entrada táctil e interfaz */
(function () {
  'use strict';
  const G = window.G, A = G.art, TAU = Math.PI * 2;
  const $ = (s) => document.querySelector(s);
  const S0 = G.loadState(); G.applyPerks();
  const app = $('#app'), cv = $('#cv'), ctx = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1, scene = 'counter';
  let K = 1; // ampliación de toda la interfaz en pantallas anchas (tabletas, escritorio): el juego se dibuja como un móvil de 540 de ancho y se escala
  const now = () => performance.now();
  const ease = (t) => 1 - Math.pow(1 - G.clamp(t, 0, 1), 3);
  const CLOSED = { on: true, plugged: true, faulty: false, pads: null };
  const SHORT = { hand: 'Manos', ph: 'Phillips', spudger: 'Palanca', precision: 'Precisión', tweezers: 'Pinzas', brush: 'Brocha', multimeter: 'Multímetro', lupa: 'Lupa', iron: 'Soldador', hotair: 'Aire caliente', ultra: 'Ultrasonidos', thermal: 'Térmica', microscope: 'Microscopio', air: 'Aire', security: 'Seguridad', bga: 'Reballing', extract: 'Extractor', polish: 'Pulido', trace: 'Pistas' };
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const st = () => G.state;

  /* ================= dibujo de aparatos ================= */
  function drawDevice(c, dev, job, env) {
    A.flat = !!env.wall; dev.base(c, env); A.flat = false; // con canto 3D, la sombra la pone el canto
    for (const p of dev.sorted) {
      const s = job ? job.st[p.id] : CLOSED;
      if (job ? !job.visible(p.id) || job.gone(p.id) : p.under.length > 0) continue;
      if (p.kind === 'screw') {
        if (job && !job.st[p.holds].on) continue;
        if (s.on) { A.screw(c, p.shape.cx, p.shape.cy, p.shape.r, p.head, env.spinId === p.id ? env.spinAng : 0.4); if (s.chewed) A.chewed(c, p.shape.cx, p.shape.cy, p.shape.r); else if (s.stripped) A.stripped(c, p.shape.cx, p.shape.cy, p.shape.r); } // cabeza comida o pasado de rosca
        else { A.hole(c, p.shape.cx, p.shape.cy, p.shape.r * 0.8); if (s.lost) A.scuff(c, p.shape.cx, p.shape.cy, p.shape.r * 0.8); } // el tornillo ya no venía
        continue;
      }
      if (p.kind === 'plug') { p.draw(c, s, env); continue; }
      if (s.on) {
        const loose = p.heat !== 'iron' && s.pads && s.pads[0] === 'open';
        if (loose) { c.save(); c.translate(4, -4); c.rotate(0.02); }
        p.draw(c, s, env);
        if (s.faulty && p.defect && env.fine >= p.defectLevel) p.defect(c, s, env);
        if (s.dirty === 'wet') A.wet(c, p.shape); else if (s.dirty === 'flux') A.flux(c, p.shape); else if (s.dirty && p.kind === 'board') A.grime(c, p.shape);
        if (s.scratch) A.scratch(c, p.shape, p.id); // rayas de palanca
        if (job && p.kind === 'board') job.traces(p.id).forEach((d) => A.trace(c, d.at[0], d.at[1], d.at[2], d.ang, d.step, d.what)); // pista dañada (o ya con su puente)
        if (loose) c.restore();
      } else if (p.footprint) p.footprint(c);
      if (p.pads && p.heat === 'iron') p.pads.forEach((pd, i) => { A.pad(c, pd.x, pd.y, pd.r, s.on ? (s.pads ? s.pads[i] : 'ok') : 'open', env.fine); if (job && s.on && job.blob(p.id, i)) A.blob(c, pd.x, pd.y, pd.r); });
    }
    const jk = job && job.junkShown(); if (jk && dev.byId[jk.items[0]]) A.junk(c, jk.at[0], jk.at[1], jk.at[2], jk.what); // lo que alguien se dejó dentro
    if (env.powered && dev.powered) dev.powered(c, env);
  }
  const closedEnv = { fine: 0, powered: false, closed: true, on: () => true };
  /* Capas en caché: el aparato solo se redibuja cuando cambia su estado. Safari en iOS es lento
     con sombras de canvas, así que cada fotograma se limita a copiar la capa y pintar animaciones. */
  const M = 34;
  function stateSig(job) {
    let s = (job.testedOk ? '1' : '0') + job.view;
    for (const p of job.dev.parts) { const t = job.st[p.id]; s += (t.on ? 'a' : 'b') + (t.plugged ? 'c' : 'd') + (t.faulty ? 'e' : 'f') + (t.dirty ? 'g' : '') + (t.lost ? 'l' : '') + (t.stripped ? 's' : '') + (t.chewed ? 'w' : '') + (t.scratch ? 'k' : '') + (t.pads ? t.pads.map((x) => x[0] + x[1]).join('') : ''); }
    if (job.botch) s += job.botch.list.map((d) => (d.out ? 'o' : 'i') + (d.step || '')).join('');
    return s;
  }
  /* Canto 3D del aparato en el taller: la silueta de la base extruida hacia abajo (proyección oblicua).
     La cara superior no se mueve, así que los toques siguen cayendo donde se ve la pieza. */
  const DEPTH = { router: 26, remote: 16, laptop: 12, pad: 24, handheld: 16, phone: 10, mouse: 24, speaker: 30, console: 30 };
  const WALL = { router: ['#7d828a', '#d3d6db'], remote: ['#08090a', '#2a2c31'], laptop: ['#101113', '#4a4e56'], pad: ['#08090b', '#2c3038'], handheld: ['#08090b', '#2b2e35'], phone: ['#0b1626', '#2f5388'], mouse: ['#08090a', '#34373d'], speaker: ['#090d18', '#2b3854'], console: ['#08090a', '#2c2e33'] };
  const walls = new Map();
  function wall(dev, ppu, w, h) {
    const d = DEPTH[dev.id] || dev.depth; if (!d) return null; // los aparatos de las tandas nuevas traen su canto en la ficha (depth, wall)
    const key = dev.id + ':' + ppu.toFixed(3); if (walls.has(key)) return walls.get(key);
    const mk = () => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; };
    const sil = mk(), ks = sil.getContext('2d');
    ks.setTransform(ppu, 0, 0, ppu, M * ppu, M * ppu); A.flat = true; ks.fillStyle = '#000';
    if (dev.sil) dev.sil(ks); else dev.base(ks, { fine: 0, powered: false, on: () => true });
    A.flat = false;
    const tint = (col) => { const cv = mk(), k = cv.getContext('2d'); k.drawImage(sil, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = col; k.fillRect(0, 0, w, h); return cv; };
    const wl = WALL[dev.id] || dev.wall || ['#0c0d10', '#3a3d45'], lo = tint(wl[0]), hi = tint(wl[1]), out = mk(), k = out.getContext('2d'), n = Math.max(2, Math.round(d * ppu));
    k.save(); k.shadowColor = 'rgba(0,0,0,.6)'; k.shadowBlur = 16 * ppu; k.shadowOffsetY = 7 * ppu; k.drawImage(lo, 0, n); k.restore();
    for (let i = n; i >= 1; i--) { k.globalAlpha = 1; k.drawImage(lo, 0, i); k.globalAlpha = Math.pow(1 - i / n, 0.8); k.drawImage(hi, 0, i); }
    k.globalAlpha = 0.5; k.drawImage(hi, 0, 1); k.globalAlpha = 1;
    [sil, lo, hi].forEach((cv) => { cv.width = cv.height = 0; }); // lienzos de paso: se suelta su memoria ya (Safari tarda en recogerlos)
    if (walls.size > 3) { walls.forEach((cv) => { cv.width = cv.height = 0; }); walls.clear(); }
    walls.set(key, out); return out;
  }
  function layer(L, job, ppu, fine, sig) {
    if (L.sig === sig && L.ppu === ppu && L.job === job && L.fine === fine) return L.cv;
    const dev = job.vd, w = Math.ceil((dev.w + 2 * M) * ppu), h = Math.ceil((dev.h + 2 * M) * ppu);
    if (!L.cv) L.cv = document.createElement('canvas');
    if (L.cv.width !== w || L.cv.height !== h) { L.cv.width = w; L.cv.height = h; }
    const k = L.cv.getContext('2d');
    k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, w, h);
    const wl = wall(dev, ppu, w, h); if (wl) k.drawImage(wl, 0, 0);
    k.setTransform(ppu, 0, 0, ppu, M * ppu, M * ppu);
    drawDevice(k, dev, job, { fine, wall: !!wl, powered: fine ? false : job.testedOk && !B.test, on: (id) => job.on(id) });
    L.sig = sig; L.ppu = ppu; L.job = job; L.fine = fine;
    return L.cv;
  }
  const mainLayer = {}, fineLayer = {};

  /* ================= interfaz común ================= */
  function hud() {
    tutSettle();
    const s = st();
    $('#money').style.color = s.money < 0 ? '#ff8f8f' : '';
    $('#rep').textContent = '★ ' + G.fmtRating(G.rating(s));
    $('#day').textContent = 'Día ' + s.day; $('#day').classList.toggle('ev', !!G.evToday(s));
    const canBuy = G.tools.some((t) => !s.tools.includes(t.id) && t.price <= s.money) || G.goalsReady(s).length > 0;
    $('#btnStore').classList.toggle('ping', canBuy && scene === 'counter');
    fitHud();
    // con una hoja abierta (tienda, resultado) el importe ya se lee en ella: el flotante taparía su título
    if (hud.last != null && Math.abs(s.money - hud.last) >= 0.01 && scene === 'counter' && $('#modal').classList.contains('hidden')) floater(s.money - hud.last);
    hud.last = s.money;
  }
  // la barra de arriba cabe siempre: en pantallas estrechas o con mucho dinero encoge la letra y, si ni así, quita los céntimos
  function fitHud() {
    const el = $('#hud'), m = $('#money'), s = st(), wide = () => el.scrollWidth > el.clientWidth + 0.5; let k = 1;
    el.style.setProperty('--hs', '1'); m.textContent = G.eur(s.money);
    while (wide() && k > 0.76) { k -= 0.04; el.style.setProperty('--hs', k.toFixed(2)); }
    if (wide()) m.textContent = (s.money < 0 ? '−' : '') + Math.floor(Math.abs(s.money)) + ' €';
  }
  // el dinero que entra o sale flota un momento junto a la caja
  function floater(d) {
    const el = document.createElement('div'); el.className = 'float ' + (d > 0 ? 'pos' : 'neg'); el.textContent = (d > 0 ? '+' : '−') + G.eur(Math.abs(d));
    const r = $('#money').getBoundingClientRect(), a = app.getBoundingClientRect(), n = document.querySelectorAll('.float').length; // varios seguidos se apilan
    el.style.left = (r.left - a.left) / K + 'px'; el.style.top = ((r.bottom - a.top) / K + 4 + n * 30) + 'px';
    app.appendChild(el); setTimeout(() => el.remove(), 1500);
  }
  let sheetBack = null;
  function sheet(html, back) {
    $('#sheet').innerHTML = html; $('#sheet').dataset.dismiss = '0'; $('#modal').classList.remove('hidden'); $('#sheet').scrollTop = 0; sheetBack = back || null;
  }
  function closeSheet() { $('#modal').classList.add('hidden'); const b = sheetBack; sheetBack = null; if (b) b(); }
  // redibuja la hoja abierta sin perder por dónde ibas (comprar en la Tienda no debe devolverte arriba)
  const stay = (fn) => { const y = $('#sheet').scrollTop; fn(); $('#sheet').scrollTop = y; };
  const ACT = {};
  let toastT = 0;
  function toast(msg, cls, ms) {
    if (!msg) return;
    const el = $('#toast'); el.textContent = msg; el.className = cls || ''; clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.add('hidden'), ms || 2600);
  }
  // aviso que baja desde arriba en cualquier pantalla (lección completada)
  let bannerT = 0;
  function banner(msg) {
    const el = $('#banner'); el.textContent = msg; el.classList.remove('hidden'); clearTimeout(bannerT);
    bannerT = setTimeout(() => el.classList.add('hidden'), 5200);
  }
  /* ---------- primeros días: lecciones, consejos de primera vez ---------- */
  const TU = G.tut;
  if (TU.veteran(S0)) TU.get(S0).off = true; // partidas empezadas antes de existir el tutorial
  function tutSettle() {
    const got = TU.settle(); if (!got.length) return;
    G.saveState(); G.sfx('coin');
    banner(got.map((L) => 'Lección completada: «' + L.title + '». El gremio de reparadores te premia con ' + G.eur(L.reward) + '.').join(' ') + (TU.finished() ? ' Ya te sabes lo básico: los manuales siguen en el menú ☰.' : ''));
  }
  // algo hecho por primera vez que cuenta para una lección
  function did(id) { if (TU.mark(id)) { G.saveState(); hud(); } }
  const tipBox = (id) => { const t = TU.tip(id); return t ? '<div class="coach">' + esc(t) + '</div>' : ''; };
  function lessonHTML(i, full) {
    const L = G.lessons[i], open = TU.open(i), paid = TU.get().paid[i];
    let h = '<div class="lesson' + (paid ? ' done' : '') + '"><div class="lhead"><b>Día ' + (i + 1) + ' · ' + esc(L.title) + '</b><span>' + (paid ? '✓ +' + G.eur(L.reward) : open ? TU.count(L) + ' / ' + L.tasks.length : 'se abre el día ' + (i + 1)) + '</span></div>';
    if (open) L.tasks.forEach((t, k) => { const ok = TU.taskDone(L, k); h += '<div class="task' + (ok ? ' ok' : '') + '"><i>' + (ok ? '✓' : '') + '</i><div><b>' + esc(t.text) + '</b>' + (ok || !full ? '' : '<span>' + esc(t.help) + '</span>') + '</div></div>'; });
    return h + '</div>';
  }
  // lecciones abiertas y sin terminar (para el cierre del día)
  const lessonsDue = () => G.lessons.map((L, i) => i).filter((i) => TU.open(i) && !TU.get().paid[i]);
  function tutMorning(i) {
    const L = G.lessons[i], late = lessonsDue().filter((j) => j < i);
    sheet('<h2>Lección del día ' + (i + 1) + '</h2><p>' + esc(L.intro) + '</p>' + lessonHTML(i, true) +
      '<p class="muted">Completa las tres y el gremio de reparadores te premia con ' + G.eur(L.reward) + '.</p><p class="pos">' + esc(L.extra) + '</p>' +
      (late.length ? '<h3>Pendiente de días anteriores</h3>' + late.map((j) => lessonHTML(j, true)).join('') : '') +
      '<button class="big" data-act="tutgo">A trabajar</button>');
  }
  ACT.tutgo = () => { sheetBack = null; closeSheet(); startCustomer(); };
  function tutSheet() {
    const on = TU.on();
    sheet('<h2>Primeros días</h2><p class="muted">Una lección corta por día: tres tareas y un pequeño premio. ' + TU.total() + ' de ' + TU.all() + ' tareas hechas.</p>' +
      G.lessons.map((L, i) => lessonHTML(i, true)).join('') +
      '<button class="big alt" data-act="tuttoggle">' + (on ? 'Desactivar lecciones y consejos' : 'Activar lecciones y consejos') + '</button><button class="big" data-act="menu">Volver</button>');
    $('#sheet').dataset.dismiss = '1';
  }
  ACT.tut = () => tutSheet();
  ACT.tuttoggle = () => { const t = TU.get(); t.off = !t.off; G.saveState(); hud(); stay(tutSheet); };
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
    G.audioUnlock(); const fn = ACT[el.dataset.act]; if (fn) { G.sfx('tap'); fn(el.dataset.arg, el); }
  });
  $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal' && $('#sheet').dataset.dismiss === '1') closeSheet(); });

  /* ================= mostrador ================= */
  /* El reparto: 20 clientes fijos del barrio, cada cara con su nombre y su carácter (una misma cara nunca llega con otro nombre).
     pic: tiene retrato pintado en img/cast/<id>-<ánimo>.webp; el resto, y mientras carga, se dibujan por código con su «look». */
  const CAST = [
    ['aitana', 'Aitana', 1, 0, 'majo', 1, '#e9c2a0', '#1c1612', 'bun', null, 0, 'hoodie', '#8e8e94', '#3b2a18'],
    ['iker', 'Íker', 0, 0, 'tecnico', 1, '#f3d6bc', '#6b4a2a', 'curly', null, 0, 'hoodie', '#1d1d22', '#5a3a1c'],
    ['noelia', 'Noelia', 1, 0, 'prisa', 1, '#6d4428', '#1c1612', 'long', null, 0, 'shirt', '#4f6d8f', '#3b2a18'],
    ['dani', 'Dani', 0, 0, 'despistado', 1, '#bb855c', '#1c1612', 'short', 'stubble', 0, 'tee', '#7a2430', '#3b2a18'],
    ['ines', 'Inés', 1, 0, 'despistado', 1, '#f3d6bc', '#a8452a', 'bob', null, 1, 'tee', '#d9d4c8', '#4a7a4a'],
    ['marta', 'Marta', 1, 0, 'prisa', 1, '#d8a67e', '#3a2a1c', 'long', null, 0, 'shirt', '#1f2a3a', '#5a3a1c'],
    ['sergio', 'Sergio', 0, 0, 'tecnico', 1, '#e9c2a0', '#3a2a1c', 'short', 'full', 0, 'shirt', '#8a2d3a', '#5a3a1c'],
    ['lucia', 'Lucía', 1, 0, 'majo', 1, '#f3d6bc', '#7a2e1c', 'curly', null, 1, 'shirt', '#c9a03a', '#4a7a4a'],
    ['javi', 'Javi', 0, 0, 'prisa', 1, '#bb855c', '#1c1612', 'short', null, 0, 'shirt', '#d9d4c8', '#3b2a18'],
    ['sonia', 'Sonia', 1, 0, 'tacano', 1, '#e9c2a0', '#d8b56a', 'long', null, 0, 'shirt', '#d9776a', '#6b5a3a'],
    ['raul', 'Raúl', 0, 0, 'tacano', 1, '#d8a67e', '#8a8680', 'short', null, 0, 'shirt', '#2d5d8a', '#5a3a1c'],
    ['nuria', 'Nuria', 1, 0, 'tecnico', 1, '#bb855c', '#1c1612', 'bun', null, 0, 'shirt', '#2a4a9a', '#3b2a18'],
    ['chema', 'Chema', 0, 0, 'majo', 1, '#e9c2a0', '#3a2a1c', 'bald', 'stubble', 0, 'shirt', '#4a5a6a', '#5a3a1c'],
    ['kike', 'Kike', 0, 0, 'despistado', 1, '#e9c2a0', '#d8b56a', 'short', null, 0, 'tee', '#3a8a8a', '#4a6a8a'],
    ['lola', 'Lola', 1, 0, 'majo', 1, '#6d4428', '#5a5550', 'curly', null, 0, 'shirt', '#b85c2a', '#3b2a18'],
    ['pilar', 'Pilar', 1, 1, 'tacano', 1, '#f3d6bc', '#e8e6e0', 'curly', null, 0, 'shirt', '#8a7a9a', '#4a6a8a'],
    ['antonio', 'Antonio', 0, 1, 'tecnico', 1, '#6d4428', '#c6c6c2', 'bald', 'full', 1, 'shirt', '#1f2a4a', '#3b2a18'],
    ['encarna', 'Encarna', 1, 1, 'despistado', 1, '#d8a67e', '#7a2e1c', 'bun', null, 1, 'shirt', '#6b5a6e', '#5a3a1c'],
    ['eusebio', 'Eusebio', 0, 1, 'tacano', 1, '#e9c2a0', '#dcdcd8', 'short', 'stubble', 0, 'shirt', '#5a6b5a', '#6b5a3a'],
    ['julian', 'Julián', 0, 1, 'prisa', 1, '#f3d6bc', '#e8e6e0', 'short', null, 0, 'shirt', '#7a6a55', '#4a6a8a'],
  ].map(([id, name, fem, old, pers, pic, skin, hairC, hair, beard, glasses, top, shirt, eye]) =>
    ({ id, name, pers, pic: !!pic, look: { fem: !!fem, old: !!old, skin, hairC, hair, beard, glasses: !!glasses, top, shirt, eye } }));
  const CASTBY = Object.fromEntries(CAST.map((c) => [c.id, c]));
  let custSeq = 0;
  const recent = []; // caras de los últimos clientes: que no se repita la misma seguida
  const faceKey = (x) => x.cast || 'n:' + x.name, saw = (x) => { recent.push(faceKey(x)); if (recent.length > 8) recent.shift(); };
  // la misma persona: por su ficha del reparto o, en partidas antiguas, por su nombre
  const samePerson = (a, b) => (a.cast || b.cast ? a.cast === b.cast : a.name === b.name);
  /* Partidas de antes del reparto: sus habituales, y quien tenga una vuelta, una deuda o un encargo del aprendiz pendiente,
     pasan a ser vecinos del reparto (cara, nombre y carácter de la ficha que más se les parece). Conservan lo generosos que eran. */
  function adoptCast(s) {
    const regs = s.regulars || [], rest = (s.pending || []).concat(s.helperJobs || []).map((x) => x && x.cust);
    const old = (x) => x && !CASTBY[x.cast];
    if (!regs.some(old) && !rest.some(old)) return;
    const used = new Set(regs.filter((x) => !old(x)).map((x) => x.cast)), byName = {};
    const put = (x, keep) => {
      if (!old(x)) return;
      let c = byName[x.name];
      if (!c) {
        const lk = x.look || {}, score = (k) => (k.look.fem === !!lk.fem ? 4 : 0) + (k.look.old === !!lk.old ? 2 : 0) + (k.pers === x.pers ? 1 : 0);
        c = byName[x.name] = CAST.filter((k) => !used.has(k.id)).sort((p, q) => score(q) - score(p))[0] || CAST[0];
        if (keep) used.add(c.id);
      }
      x.cast = c.id; x.name = c.name; x.look = c.look; x.pers = c.pers;
    };
    regs.forEach((x) => put(x, true)); rest.forEach((x) => put(x, false));
    G.saveState();
  }
  function makeCustomer(tr) {
    tr = tr || {};
    const regs = st().regulars || [], fits = (c) => (tr.fem == null || c.look.fem === !!tr.fem) && (tr.old == null || c.look.old === !!tr.old);
    let pool = CAST.filter((c) => fits(c) && !regs.some((x) => x.cast === c.id)); // los habituales solo vuelven como habituales
    if (!pool.length) pool = CAST.filter(fits);
    if (!pool.length) pool = CAST;
    const fresh = pool.filter((c) => !recent.includes(c.id)), other = pool.filter((c) => c.id !== recent[recent.length - 1]);
    const c = G.pick(fresh.length ? fresh : other.length ? other : pool); saw({ cast: c.id });
    A.dropCache('person:'); if (c.pic) portrait(c.id);
    const rg = regs.find((x) => x.cast === c.id);
    if (rg) return { id: ++custSeq, cast: c.id, name: c.name, look: c.look, pers: c.pers, gen: rg.gen + 0.15, reg: true };
    return { id: ++custSeq, cast: c.id, name: c.name, look: c.look, pers: c.pers, gen: Math.random() * 0.3 - 0.15 + G.talk.pers[c.pers].gen };
  }
  /* Retratos pintados: se piden cuando entra su cliente y se quedan en memoria (unos 60 KB cada ánimo) */
  const PICS = {};
  function portrait(id) {
    let p = PICS[id];
    if (!p) {
      p = PICS[id] = { ok: 0, bad: false, img: {} };
      ['neutral', 'happy', 'angry'].forEach((m) => { const im = new Image(); im.onload = () => p.ok++; im.onerror = () => { p.bad = true; }; im.src = 'img/cast/' + id + '-' + m + '.webp'; p.img[m] = im; });
    }
    return p;
  }
  // el retrato de este cliente si ya está listo; null si se dibuja por código; 'wait' si aún está cargando
  function custPic(cu) {
    const c = cu && cu.cast && CASTBY[cu.cast]; if (!c || !c.pic) return null;
    const p = portrait(c.id); return p.bad ? null : p.ok === 3 ? p : 'wait';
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
    const lote = G.loteDev(s), lp = lote ? can.filter((f) => f.dev === lote) : [];
    if (lp.length) { s.ev.seen++; pool = lp.filter((f) => f.id !== s.lastFault); if (!pool.length) pool = lp; }
    // lo que pide el parte del día llega más; y lo que aún no has reparado nunca (o casi) asoma antes: así la gama entera pasa por el banco
    const ev = G.evToday(s), fresh = (d) => { const n = G.mastCount(d, s); return n === 0 ? 3 : n < G.MAST[0].n ? 1.6 : 1; };
    const base = (f) => (1 + f.tier * f.tier * 0.5) * (ev && ev.match && ev.match(f) ? ev.w : 1) * fresh(f.dev);
    // con el aprendiz libre entra más trabajo de su nivel (G.HELPER.draw de los clientes): así tiene qué hacer también cuando ya casi todo lo que llega es difícil
    let boost = 1;
    if (G.hasSvc('helper', s) && !s.tutorial && !lp.length && helperJobs(s).length < G.helperCap(s)) {
      let his = 0, rest = 0; pool.forEach((f) => { if (G.helperCan(f, s)) his += base(f); else rest += base(f); });
      if (his > 0 && rest > 0) boost = Math.max(1, G.HELPER.draw / (1 - G.HELPER.draw) * rest / his);
    }
    let tot = 0; const w = pool.map((f) => (tot += base(f) * (boost > 1 && G.helperCan(f, s) ? boost : 1)));
    const x = Math.random() * tot; return pool[w.findIndex((v) => x <= v)] || pool[0];
  }
  const C = { cust: null, fault: null, phase: 'idle', t0: 0, mood: 'neutral', quote: 0, level: '', result: null };
  const MOODS = ['neutral', 'happy', 'angry'];
  function bubble(name, text, tipId) {
    const b = $('#bubble'), tip = tipId && text ? TU.tip(tipId) : '';
    $('#bubTip').textContent = tip; $('#bubTip').classList.toggle('hidden', !tip);
    if (!text) { b.classList.add('hidden'); return; }
    $('#bubName').textContent = name; $('#bubText').textContent = text; b.classList.remove('hidden');
  }
  function btns(list) {
    $('#counterBtns').innerHTML = helperChip() + list.map((b) => '<button class="cbtn' + (b.alt ? ' alt' : '') + '" data-act="' + b.act + '"' + (b.arg != null ? ' data-arg="' + esc(b.arg) + '"' : '') + (b.dis ? ' disabled' : '') + '>' + esc(b.label) + '</button>').join('');
  }
  const TK = G.talk;
  function addReview(stars, text, name) {
    const s = st(), rv = { n: name || C.cust.name, s: stars, t: text, d: s.day };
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
    if (p.cause === 'helper') st().helperBad = (st().helperBad || 0) + 1; // la chapuza del aprendiz da la cara
    C.cust = Object.assign({}, p.cust, { id: ++custSeq }); saw(C.cust); C.ret = p; C.urgent = false; C.extra = null; C.botch = null; C.buy = null; C.fault = (p.ret && G.faultById(p.ret)) || escalate(p); C.shown = C.fault; C.guess = null; C.job = null; C.diag = false; C.level = 'warranty'; C.quote = 0;
    C.phase = 'enter'; C.t0 = now(); C.mood = 'angry'; C.result = null;
    bubble('', ''); btns([]); G.sfx('bell'); hud(); G.saveState();
    const who = C.cust.id; // el saludo es de quien acaba de entrar, no de otro que llegue antes de que salte
    setTimeout(() => {
      if (C.phase !== 'enter' || !C.cust || C.cust.id !== who) return;
      C.phase = 'return';
      bubble(C.cust.name + ' · vuelve', TK.say(TK.back[p.cause] || TK.back.damage, { sym: C.fault.sym }), 'back');
      const miss = missingTools(C.fault);
      btns([miss.length ? { label: 'Garantía: te falta ' + G.toolById(miss[0]).name, act: 'warranty', dis: true } : { label: 'Repararlo en garantía (gratis)', act: 'warranty' },
        { label: 'Devolverle ' + G.eur(p.paid), act: 'refund', alt: true }]);
    }, 900);
  }
  const custData = () => ({ cast: C.cust.cast, name: C.cust.name, look: C.cust.look, pers: C.cust.pers, gen: C.cust.gen });
  function startDebt(p) {
    A.dropCache('person:');
    C.cust = Object.assign({}, p.cust, { id: ++custSeq }); saw(C.cust); C.debt = p; C.ret = null; C.level = ''; C.urgent = false; C.extra = null; C.botch = null; C.buy = null; C.fault = pickFault(); C.shown = C.fault; C.guess = null; C.job = null; C.diag = false; C.line = G.pick(C.fault.lines);
    C.phase = 'enter'; C.t0 = now(); C.mood = 'neutral'; C.result = null;
    bubble('', ''); btns([]); G.sfx('bell'); hud(); G.saveState();
    const who = C.cust.id; // el saludo es de quien acaba de entrar, no de otro que llegue antes de que salte
    setTimeout(() => {
      if (C.phase !== 'enter' || !C.cust || C.cust.id !== who) return;
      C.phase = 'talk';
      bubble(C.cust.name + ' · te debe ' + G.eur(p.owed), G.pick(TK.debtBack) + ' ' + C.line);
      btns([{ label: 'Primero págame los ' + G.eur(p.owed), act: 'debtask' }, { label: 'Examinar y presupuestar', act: 'examine', alt: true }]);
    }, 900);
  }
  ACT.debtask = () => {
    const p = C.debt, s = st(); if (!p) return;
    if (p.honest) {
      s.money = G.cents(s.money + p.owed); s.dayEarned = G.cents(s.dayEarned + p.owed); C.debt = null; G.saveState(); hud(); G.sfx('coin');
      bubble(C.cust.name, G.pick(TK.debtPaysNow)); btns([{ label: 'Examinar y presupuestar', act: 'examine' }]);
    } else {
      bubble(C.cust.name + ' · te debe ' + G.eur(p.owed), G.pick(TK.debtDodge));
      btns([{ label: 'Vale, todo junto al final', act: 'examine' }, { label: 'Sin pagar no hay arreglo', act: 'debtout', alt: true }]);
    }
  };
  ACT.debtout = () => {
    if (!C.debt) return;
    C.debt = null; C.mood = 'angry'; bubble(C.cust.name, G.pick(TK.debtLeaves)); btns([]);
    if (Math.random() < 0.5) addReview(2, G.pick(TK.review.debtout));
    G.saveState(); hud(); C.phase = 'bye'; byeLater(1700);
  };
  ACT.warranty = () => enterBench(new G.Job(C.fault, { quote: 0 }));
  ACT.refund = () => {
    const s = st(), p = C.ret; if (!p) return;
    s.money = G.cents(s.money - p.paid); s.dayEarned = G.cents(s.dayEarned - p.paid); s.rep = Math.max(0, s.rep - 2);
    addReview(1, G.pick(TK.review.back1)); C.ret = null; G.saveState(); hud(); G.sfx('fail');
    bubble(C.cust.name, G.pick(TK.backRefund)); btns([]); C.phase = 'bye'; byeLater(1700);
  };
  /* ---------- aparato manoseado ----------
     A veces alguien lo ha abierto antes: el cliente en su casa (uno o dos estropicios) o, peor, otro taller que no
     pudo con él (dos o tres). Unos lo confiesan al llegar, otros lo callan y alguno jura que nadie lo ha tocado. */
  function rollBotch(s) {
    const f = C.fault, pers = C.cust.pers, x = Math.random();
    const pShop = s.done >= 4 ? 0.04 + 0.02 * f.tier : 0, pSelf = s.done >= 2 ? TK.botchP[pers] || 0.15 : 0;
    const src = x < pShop ? 'shop' : x < pShop + pSelf ? 'self' : ''; if (!src) return null;
    return dressBotch(G.botchFor(f, s.tools, src), pers);
  }
  // lo que cuenta (o calla) el cliente sobre cómo viene
  function dressBotch(b, pers) {
    if (!b) return null;
    const kinds = b.list.map((d) => d.kind), first = TK.botchOrder.find((k) => kinds.includes(k));
    b.fault = C.fault.id;
    if (b.src === 'shop') { const tail = TK.botchOrder.find((k) => kinds.includes(k) && TK.botchShopTail[k]); b.told = 'shop'; b.line = G.pick(TK.botchShop) + (tail ? TK.botchShopTail[tail] : ''); }
    else if (kinds.includes('loose') || kinds.includes('cover') || Math.random() < (TK.botchTellP[pers] || 0.5)) { // sin tapa o con la bolsita, no hay quien lo niegue
      const say = TK.botchTold[first]; b.told = 'yes'; b.line = G.pick(Array.isArray(say) ? say : say[b.list.find((d) => d.kind === first).what]);
    }
    else if (Math.random() < (TK.botchLieP[pers] || 0.2)) { b.told = 'lie'; b.line = G.pick(TK.botchLie); }
    else { b.told = ''; b.line = ''; }
    return b;
  }
  // el manoseo de este encargo (si la avería del mostrador sigue siendo la suya)
  const botchOf = () => (C.botch && C.fault && C.botch.fault === C.fault.id ? C.botch : null);
  function startCustomer() {
    adoptCast(st());
    const s0 = st(), pi = (s0.pending || []).findIndex((p) => s0.served >= p.due);
    if (pi >= 0) { const p = s0.pending.splice(pi, 1)[0]; return p.type === 'debt' ? startDebt(p) : startReturn(p); }
    C.ret = null; C.debt = null; C.level = ''; C.buy = null; C.extra = null; C.botch = null;
    C.fault = pickFault(); C.shown = C.fault; C.guess = null; C.job = null; C.diag = false;
    // a veces el cliente describe una avería y por dentro es otra del mismo grupo
    if (groupOk(C.fault) && Math.random() < 0.3) {
      const others = G.faults.filter((f) => f.grp === C.fault.grp && f.id !== C.fault.id); if (others.length) C.shown = G.pick(others);
    }
    C.line = G.pick(C.shown.lines); C.cust = null;
    const regs = s0.regulars || [];
    if (regs.length && Math.random() < 0.22) { // vuelve un cliente habitual (con una frase que le pegue)
      const notLast = regs.filter((x) => faceKey(x) !== recent[recent.length - 1]), rg = G.pick(notLast.length ? notLast : regs), fits = C.shown.lines.filter((l) => { const tr = TK.traits(C.shown, l); return (tr.old == null || tr.old === !!rg.look.old) && (tr.fem == null || tr.fem === !!rg.look.fem); });
      if (fits.length) { C.line = G.pick(fits); A.dropCache('person:'); C.cust = { id: ++custSeq, cast: rg.cast, name: rg.name, look: rg.look, pers: rg.pers, gen: rg.gen + 0.15, reg: true }; saw(rg); }
    }
    if (!C.cust) C.cust = makeCustomer(TK.traits(C.shown, C.line));
    C.urgent = !s0.tutorial && s0.done >= 3 && !missingTools(C.fault).length && Math.random() < Math.min(0.7, (G.hasSvc('express') ? 0.3 : 0.15) * ((G.evToday(s0) || {}).rush || 1));
    // a veces el aparato esconde una segunda avería que nadie ha mencionado
    if (!s0.tutorial && s0.done >= 4 && !C.urgent && !missingTools(C.fault).length && Math.random() < 0.3) { const ex = G.extraFor(C.fault, s0.tools, G.tierOf(s0.rep)); if (ex.length) C.extra = G.pick(ex); }
    if (!s0.tutorial && !C.urgent && !C.extra && !missingTools(C.fault).length) C.botch = rollBotch(s0);
    C.phase = 'enter'; C.t0 = now(); C.mood = 'neutral'; C.result = null;
    bubble('', ''); btns([]); G.sfx('bell'); hud();
    const who = C.cust.id; // el saludo es de quien acaba de entrar, no de otro que llegue antes de que salte
    setTimeout(() => {
      if (C.phase !== 'enter' || !C.cust || C.cust.id !== who) return;
      C.phase = 'talk';
      const bt = botchOf(), tag = C.urgent ? G.pick(TK.urgent) : bt && bt.line ? bt.line : Math.random() < 0.6 ? G.pick(TK.pers[C.cust.pers].tag) : '';
      bubble(C.cust.name, G.pick(C.cust.reg ? TK.regHello : TK.hello) + C.line + (tag ? ' ' + tag : ''), C.urgent ? 'urgent' : 'hello');
      btns([{ label: 'Examinar y presupuestar', act: 'examine' }]);
    }, 900);
  }
  function leave(then) {
    C.phase = 'leave'; C.t0 = now(); bubble('', ''); btns([]);
    setTimeout(() => { C.cust = null; C.phase = 'idle'; then(); }, 650);
  }
  // qué te traen con tu fama y cuál es la siguiente meta: otro tipo de encargo o, ya arriba del todo, un local mejor
  function fameLine(s) {
    const T = G.tierOf(s.rep), next = G.TIERS[T], N = G.locals[(s.local || 0) + 1];
    return 'Fama ' + s.rep + ': te traen ' + G.TIER_NAMES[T] + (next != null ? '. Con fama ' + next + ' llegarán ' + G.TIER_NAMES[T + 1] + '.'
      : N && s.rep < N.fame ? '. Con fama ' + N.fame + ' podrás mudarte a «' + N.name + '».' : '. Ya te confían lo más difícil.');
  }
  const dayOver = () => st().dayServed >= (st().dayCap || 4);
  function nextOrDay() {
    const s = st();
    if ((C.cust && C.phase !== 'idle') || scene === 'bench') return; // primero se termina con el cliente que está
    const hr = helperDone(dayOver()); if (hr) return helperSheet(hr); // el aprendiz entrega lo que le toca (al cerrar, todo)
    if (dayOver()) {
      const avg = G.rating(s), cap = G.dayCapFor(s), R = G.rentFor(s);
      const rentDue = s.day % G.RENT_DAYS === 0, rentAmt = R.total, left = G.RENT_DAYS - (s.day % G.RENT_DAYS);
      if (s.rentDay !== s.day) {
        s.rentDay = s.day; s.dayRent = rentDue ? rentAmt : 0; s.rentLate = false;
        s.dayBranch = G.branchIncome(s); s.money = G.cents(s.money + s.dayBranch);
        if (rentDue) { s.money = G.cents(s.money - rentAmt); if (s.money < 0) { s.rentLate = true; s.rep = Math.max(0, s.rep - 1); } }
        G.saveState(); hud();
      }
      const rent = s.dayRent || 0, sales = s.daySales || 0, helper = s.dayHelper || 0, branch = s.dayBranch || 0, jobs = G.cents(s.dayEarned - sales), earned = G.cents(s.dayEarned + helper + branch - rent);
      const rentName = 'Alquiler de «' + G.localOf(s).name + '»' + (R.fees ? ' y servicios' : '');
      sheet('<h2>Fin del día ' + s.day + '</h2><p>Has atendido a ' + s.dayServed + ' clientes' + (s.dayBuyers ? ' y a ' + s.dayBuyers + ' comprador' + (s.dayBuyers > 1 ? 'es' : '') : '') + '.</p>' +
        '<div class="sum"><span>Beneficio de los encargos' + (s.dayParts ? '<small>ya descontados ' + G.eur(s.dayParts) + ' de recambios</small>' : '') + '</span><span class="' + (jobs >= 0 ? 'pos' : 'neg') + '">' + G.eur(jobs) + '</span></div>' +
        (s.dayCons ? '<div class="sum"><span>Fungibles gastados<small>ya pagados en la Tienda: no tocan la caja de hoy</small></span><span class="muted">' + G.eur(s.dayCons) + '</span></div>' : '') +
        (sales ? '<div class="sum"><span>Venta de productos</span><span class="pos">+' + G.eur(sales) + '</span></div>' : '') +
        (s.dayHelperN ? '<div class="sum"><span>Encargos del aprendiz (' + s.dayHelperN + ')<small>presupuesto menos recambios</small></span><span class="' + (helper >= 0 ? 'pos">+' : 'neg">') + G.eur(helper) + '</span></div>' : '') +
        (branch ? '<div class="sum"><span>Sucursales (' + s.branches + ')</span><span class="pos">+' + G.eur(branch) + '</span></div>' : '') +
        (rentDue ? '<div class="sum"><span>' + rentName + ' (' + G.RENT_DAYS + ' días)</span><span class="neg">−' + G.eur(rent) + '</span></div>'
          : '<div class="sum"><span>' + rentName + ': ' + G.eur(rentAmt) + ' en ' + left + ' día' + (left > 1 ? 's' : '') + '</span><span class="muted">pendiente</span></div>') +
        (s.rentLate ? '<p class="neg">No llegas al alquiler: quedas en números rojos y el casero lo va contando por el barrio (−1 fama). No podrás comprar herramientas hasta recuperarte.</p>' : '') +
        '<div class="sum total"><span>Caja del día</span><span class="' + (earned >= 0 ? 'pos' : 'neg') + '">' + G.eur(earned) + '</span></div>' +
        '<p class="muted">Valoración ' + (avg == null ? 'sin reseñas aún' : '★ ' + G.fmtRating(avg)) + ': mañana entrarán ' + cap + ' clientes.</p>' +
        '<p class="muted">' + fameLine(s) + '</p>' +
        (rentDue ? '' : tipBox('rent')) + (TU.on() && lessonsDue().length ? '<h3>Primeros días</h3>' + lessonsDue().map((i) => lessonHTML(i, false)).join('') : '') +
        (G.ads.interDue(s) && G.iap.available() ? '<p class="muted adnote">Al abrir mañana puede salir un anuncio. <button class="link" data-act="noads">Quitarlos para siempre</button></p>' : '') +
        '<button class="big" data-act="newday">Abrir mañana</button><button class="big alt" data-act="store">Ir a la tienda</button>');
      G.ads.preload();
      return;
    }
    // partidas que ya tenían aprendiz cuando solo dejaba un ingreso al cerrar: se explica una vez cómo trabaja ahora
    if (G.hasSvc('helper', s) && !s.helperTold) { s.helperTold = 1; G.saveState(); return helperInfo('changed', nextOrDay); }
    if (buyerDue()) startBuyer(); else startCustomer();
  }
  let dayBusy = false;
  ACT.newday = () => {
    if (dayBusy) return;
    if (!G.ads.interDue()) return openDay();
    dayBusy = true; closeSheet();
    G.ads.betweenDays().then(() => { dayBusy = false; openDay(); });
  };
  const openDay = () => { const s = st(); s.day++; s.dayServed = 0; s.dayEarned = 0; s.daySales = 0; s.dayBuyers = 0; s.dayHelper = 0; s.dayHelperN = 0; s.dayBranch = 0; s.dayParts = 0; s.dayCons = 0; const ev = G.evRoll(s); s.dayCap = Math.max(2, G.dayCapFor(s) + ((ev && ev.cap) || 0)); G.saveState(); G.cloud.touch(); closeSheet(); A.dropCache('shop:'); hud();
    // las primeras mañanas, la lección del día antes de abrir
    if (TU.on() && s.day <= G.lessons.length && !TU.get().paid[s.day - 1]) tutMorning(s.day - 1); else if (ev) todaySheet(true); else startCustomer(); };
  // el parte del día: qué pasa hoy en el barrio y cómo va la jornada
  function todaySheet(morning) {
    const s = st(), ev = G.evToday(s), left = G.RENT_DAYS - (s.day % G.RENT_DAYS), R = G.rentFor(s);
    let h = '<h2>Día ' + s.day + '</h2>';
    if (ev) {
      h += '<div class="evbox"><b>' + ev.ico + ' ' + esc(ev.name) + '</b><p>' + esc(G.evName(s)) + '</p>' +
        (ev.lote ? '<p class="muted">' + (s.ev.left > 0 ? 'Encargos del lote entregados: ' + (s.ev.n - s.ev.left) + ' de ' + s.ev.n + (s.ev.ok < s.ev.n - s.ev.left ? ' (alguno con menos de 4 ★: ya no hay prima)' : '') + '.' : s.ev.ok === s.ev.n ? 'Lote entregado sin un fallo.' : 'Lote entregado, pero sin prima.') + '</p>' : '') + '</div>';
    } else h += '<p class="muted">Hoy es un día normal en el barrio. Algunos días pasa algo —una tormenta, un partido, un encargo de empresa— que cambia lo que entra por la puerta.</p>';
    h += '<div class="sum"><span>Clientes atendidos</span><span>' + s.dayServed + ' de ' + (s.dayCap || 4) + '</span></div>' +
      '<div class="sum"><span>Próximo alquiler</span><span>' + G.eur(R.total) + (s.day % G.RENT_DAYS === 0 ? ' al cerrar hoy' : ' en ' + left + ' día' + (left > 1 ? 's' : '')) + '</span></div>' +
      '<p class="muted">' + fameLine(s) + '</p>';
    sheet(h + (morning ? '<button class="big" data-act="evgo">Abrir el taller</button>' : '<button class="big" data-act="close">Cerrar</button>'));
    if (!morning) $('#sheet').dataset.dismiss = '1';
  }
  ACT.today = () => { if (scene === 'counter') todaySheet(false); };
  ACT.evgo = () => { closeSheet(); startCustomer(); };

  /* ---------- compradores: entran a por un producto y no gastan turno de reparación ---------- */
  function buyerDue() {
    const s = st();
    if (C.lastBuyer) { C.lastBuyer = false; return false; }
    if (s.tutorial || s.done < 2 || (s.dayBuyers || 0) >= G.buyersCap(s) + ((G.evToday(s) || {}).buyers || 0)) return false;
    return Math.random() < (G.goodsCount(s) > 0 ? 0.42 : 0.16);
  }
  const stockOf = (id) => (st().goods || {})[id] || 0;
  function takeGood(g) { // sale un producto de la estantería y entra su precio en caja
    const s = st(); s.goods[g.id]--; if (!s.goods[g.id]) delete s.goods[g.id];
    s.money = G.cents(s.money + g.price); s.dayEarned = G.cents(s.dayEarned + g.price); s.daySales = G.cents((s.daySales || 0) + g.price); s.sold = (s.sold || 0) + 1;
  }
  function startBuyer() {
    const s = st(), T = G.tierOf(s.rep), lv = s.local || 0;
    const open = G.goods.filter((g) => g.tier <= T && (g.local || 0) <= lv), have = open.filter((g) => stockOf(g.id) > 0);
    const g = have.length && Math.random() < 0.68 ? G.pick(have) : G.pick(open);
    s.dayBuyers = (s.dayBuyers || 0) + 1; C.lastBuyer = true;
    C.ret = null; C.debt = null; C.level = ''; C.fault = null; C.shown = null; C.extra = null; C.botch = null; C.job = null; C.urgent = false; C.buy = g; C.sold = null;
    C.cust = makeCustomer(); C.phase = 'enter'; C.t0 = now(); C.mood = 'neutral'; C.result = null;
    bubble('', ''); btns([]); G.sfx('bell'); hud(); G.saveState();
    const who = C.cust.id; // el saludo es de quien acaba de entrar, no de otro que llegue antes de que salte
    setTimeout(() => {
      if (C.phase !== 'enter' || !C.cust || C.cust.id !== who) return;
      C.phase = 'shop';
      bubble(C.cust.name + ' · viene a comprar', TK.say(TK.buyAsk, { n: g.ask }), 'buyer');
      buyerBtns();
    }, 900);
  }
  // Los botones dependen de la estantería EN ESTE MOMENTO: si sales a por el producto con el cliente esperando, al volver ya se lo puedes vender
  function buyerBtns() {
    const g = C.buy; if (!g || C.phase !== 'shop') return;
    btns(stockOf(g.id) ? [{ label: 'Vender ' + g.name + ' · ' + G.eur(g.price), act: 'sell' }]
      : [{ label: 'Reponer en la Tienda', act: 'buyergo' }, { label: 'No me queda', act: 'nosell', alt: true }]);
  }
  ACT.buyergo = () => { svcAsk = ''; storeSheet('goods'); };
  ACT.sell = () => {
    const g = C.buy; if (!g || C.phase !== 'shop' || !stockOf(g.id)) return;
    takeGood(g); C.phase = 'sold'; C.mood = 'happy'; C.sold = { t0: now() };
    if (Math.random() < 0.18) addReview(Math.random() < 0.7 ? 5 : 4, G.pick(TK.review.shop));
    bubble(C.cust.name, G.pick(TK.buyThanks)); btns([]); G.sfx('coin'); G.saveState(); hud();
    setTimeout(endBuyer, 1500);
  };
  ACT.nosell = () => {
    const s = st(), g = C.buy; if (!g || C.phase !== 'shop') return;
    s.missed = s.missed || {}; s.missed[g.id] = (s.missed[g.id] || 0) + 1; C.phase = 'sold';
    bubble(C.cust.name, G.pick(TK.buyNone)); btns([]); G.saveState(); setTimeout(endBuyer, 1300);
  };
  function endBuyer() { leave(() => { C.buy = null; C.sold = null; nextOrDay(); }); }

  function missingTools(f) { return f.tools.filter((t) => !st().tools.includes(t)); }
  // solo hay duda razonable si podrías reparar cualquiera de las averías parecidas
  function groupOk(f) { const s = st(); return !!f.grp && !(s.tutorial && s.done === 0) && G.faults.filter((x) => x.grp === f.grp).every((x) => !missingTools(x).length); }
  function candidates() {
    const f = C.fault, sh = C.shown || f, s = st();
    if (!groupOk(f)) return [f];
    return G.faults.filter((x) => x.grp === sh.grp);
  }
  const inDiag = () => !!C.diag && C.phase === 'quote';
  const rush = () => (C.urgent ? G.rushMul() : 1);
  // segunda avería descubierta al diagnosticar: entra en el presupuesto
  const seen2 = () => (C.job && C.job.extra && C.job.extra.state === 'quoted' ? C.job.extra.fault : null);
  // estropicio previo visto al diagnosticar: también entra
  const seenB = () => (C.job && C.job.botch && C.job.botch.state === 'quoted' ? C.job.botch : null);
  const quoteBase = (f) => Math.round((f.price + (seen2() ? seen2().price : 0) + (seenB() ? G.botchPrice(C.job.fault, seenB()) : 0)) * rush() * (1 + G.mastBonus(f.dev)) * G.evPay(f));
  const MANBTN = '<button class="big alt" data-act="manual">Consultar el manual del aparato</button>';
  // medalla de maestría de un aparato (0 = aún ninguna)
  const medal = (lvl) => (lvl ? '<i class="medal" style="background:' + G.MAST[lvl - 1].col + '" title="' + G.MAST[lvl - 1].name + '"></i>' : '');
  function quoteSheet() {
    const sh = C.shown || C.fault, dev = G.devices[sh.dev], cands = candidates();
    if (cands.length === 1) C.guess = cands[0].id;
    const g = C.guess && G.faultById(C.guess);
    let h = '<h2>' + esc(dev.name) + '</h2><p class="muted">Síntoma: «' + esc(sh.sym) + '»</p>' + tipBox(cands.length > 1 && !g ? 'doubt' : 'quote') +
      '<h3>Tu valoración</h3><p>' + esc(C.diag ? 'Lo has abierto: presupuesta lo que has visto dentro.' : sh.diag) + '</p>';
    const bt = botchOf(), bq = seenB();
    if (bq) h += '<p class="pos">Y además el estropicio que traía: ' + esc(bq.list.filter((d) => d.seen).map((d) => G.botchText(dev, d)).join('; ')) + ' (' + G.eur(G.botchPrice(C.job.fault, bq)) + ', ya sumado).</p>';
    else if (bt && (bt.told === 'yes' || bt.told === 'shop')) h += '<p class="muted">⚠ ' + (bt.told === 'shop' ? 'Viene de otro taller' : 'Ya lo han abierto en casa') + ': al destaparlo verás cómo lo han dejado y podrás cobrarlo aparte.</p>';
    const two0 = seen2();
    if (two0) h += '<p class="pos">' + (g ? 'Presupuestas <b>2 averías</b>: ' + esc(G.causeName(g)) + ' (' + g.price + ' €) + ' + esc(G.causeName(two0)) + ' (' + two0.price + ' €). El cliente pagará las dos.'
      : 'Segunda avería ya vista: <b>' + esc(G.causeName(two0)) + '</b> (+' + two0.price + ' €). Se suma a la que elijas: el cliente pagará las dos.') + '</p>';
    if (!g) {
      h += '<h3>¿Qué avería presupuestas?</h3><p class="muted">' + (C.diag ? 'Elige la que has encontrado.' : 'Sin abrirlo no hay certeza. Si era otra avería, tendrás que llamar al cliente (puede negarse) o poner tú la diferencia.') + '</p>';
      cands.forEach((x) => {
        const miss = missingTools(x);
        h += '<div class="row"><div class="txt"><b>' + esc(G.causeName(x)) + '</b><span>Precio justo ' + x.price + ' € · recambio ' + G.eur(G.partCost(x)) +
          (miss.length ? ' · te falta ' + esc(G.toolById(miss[0]).name) : '') + '</span></div><button class="sbtn" data-act="guess" data-arg="' + x.id + '"' + (miss.length ? ' disabled' : '') + '>Elegir</button></div>';
      });
      if (C.urgent) h += '<p class="muted">«' + esc(G.pick(TK.urgentNoDiag)) + '»</p>';
      else if (!C.diag) h += '<button class="big alt" data-act="diag">Abrir y diagnosticar primero</button><p class="muted">Verás la avería real, pero el cliente espera y no siempre acepta el precio después.</p>';
      sheet(h + MANBTN + '<button class="big alt" data-act="decline">No puedo repararlo</button>'); return;
    }
    const miss = missingTools(g), dis = miss.length ? ' disabled' : '';
    const base = quoteBase(g), low = Math.round(base * 0.8), fair = base, high = Math.round(base * 1.35), two = seen2();
    sheet(h + (cands.length > 1 && !two ? '<p>Presupuestas: <b>' + esc(G.causeName(g)) + '</b></p>' : '') +
      '<h3>Herramientas necesarias</h3><div class="tags"><span class="tag">✓ Manos</span>' +
      g.tools.map((t) => '<span class="tag' + (miss.includes(t) ? ' no">✗ ' : '">✓ ') + esc(G.toolById(t).name) + '</span>').join('') + '</div>' +
      (miss.length ? '<p class="neg">Te falta: ' + miss.map((t) => esc(G.toolById(t).name) + ' (' + G.eur(G.toolById(t).price) + ')').join(', ') + '. Cómprala o rechaza el encargo.</p>' : '') +
      '<h3>Presupuesto</h3>' + (C.urgent ? '<p class="pos">⏱ Urgente: paga un ' + Math.round((G.rushMul() - 1) * 100) + ' % más si lo entregas a tiempo.</p>' : '') +
      (G.mastBonus(g.dev) ? '<p class="pos">' + medal(G.mastLevel(g.dev)) + ' Especialista en este aparato: +' + Math.round(G.mastBonus(g.dev) * 100) + ' % (ya incluido).</p>' : '') +
      (G.evPay(g) > 1 ? '<p class="pos">' + G.evToday().ico + ' ' + esc(G.evToday().name) + ': hoy esto se paga un ' + Math.round((G.evPay(g) - 1) * 100) + ' % mejor (ya incluido).</p>' : '') + priceParts(g, two, fair) +
      '<div class="prices">' +
      '<button class="price" data-act="quote" data-arg="low"' + dis + '><b>' + low + ' €</b><span>Precio amigo</span></button>' +
      '<button class="price mid" data-act="quote" data-arg="fair"' + dis + '><b>' + fair + ' €</b><span>Justo</span></button>' +
      '<button class="price" data-act="quote" data-arg="high"' + dis + '><b>' + high + ' €</b><span>Caro</span></button></div>' +
      (miss.length ? '<button class="big" data-act="store">Ir a la tienda</button>' : '') +
      (cands.length > 1 ? '<button class="big alt" data-act="reguess">Cambiar de avería</button>' : '') + MANBTN +
      '<button class="big alt" data-act="decline">No puedo repararlo</button>');
  }
  /* qué hay dentro del precio justo: recambio, fungibles (estimados con un arreglo bien hecho) y lo que queda, tu mano de obra */
  function priceParts(g, two, fair) {
    const list = [g].concat(two ? [two] : []), all = G.tools.map((t) => t.id), used = {};
    list.forEach((x) => { const u = G.consEstimate(x, all); Object.keys(u).forEach((id) => { used[id] = (used[id] || 0) + u[id]; }); });
    const names = list.filter((x) => G.partCost(x) > 0).map((x) => G.devices[x.dev].byId[[].concat(x.part)[0]].name);
    const bq = seenB(), fix = bq ? Math.round(G.botchPrice(C.job.fault, bq) * rush() * (1 + G.mastBonus(g.dev)) * G.evPay(g)) : 0; // el manoseo visto al diagnosticar, en su propia línea
    const part = G.cents(list.reduce((t, x) => t + G.partCost(x), 0)), cons = G.consValue(used), work = G.cents(fair - part - cons - fix);
    const row = (label, val, cls) => '<div class="sum' + (cls || '') + '"><span>' + label + '</span><span>' + val + '</span></div>';
    return '<div class="cost">' + row(names.length ? 'Recambio: ' + esc(names.join(' + ')) + '<small>lo pagas tú al pedirlo</small>' : 'Recambio<small>no hace falta</small>', G.eur(part)) +
      (cons ? row('Fungibles<small>' + esc(G.consText(used)) + ' · salen de tu cajón</small>', '≈ ' + G.eur(cons)) : '') +
      row('Tu mano de obra<small>' + esc(G.workKind(g)) + ' · dificultad ' + g.tier + ' de 6</small>', '<b class="' + (work >= 0 ? 'pos' : 'neg') + '">' + G.eur(work) + '</b>') +
      (fix ? row('Deshacer el estropicio<small>lo que traía de antes</small>', '<b class="pos">' + G.eur(fix) + '</b>') : '') +
      row('Precio justo', fair + ' €', ' total') + '</div>';
  }
  ACT.guess = (id) => { C.guess = id; quoteSheet(); };
  ACT.reguess = () => { C.guess = null; quoteSheet(); };
  ACT.diag = () => {
    sheetBack = null; closeSheet(); C.diag = true; C.guess = null; C.job = new G.Job(C.fault, { quote: 0, extra: C.extra, botch: botchOf() }); C.job.symShown = (C.shown || C.fault).sym;
    bubble(C.cust.name, G.pick(TK.diagWait)); enterBench(C.job);
    if (!(C.job.botch && C.job.botch.state === 'quoted')) toast('Diagnóstico: abre, mira y mide. Cuando lo tengas claro, pulsa «Presupuestar».'); // si ya se ve el manoseo, manda ese aviso
  };
  function backToQuote() {
    scene = 'counter'; $('#benchUI').classList.add('hidden'); $('#counterUI').classList.remove('hidden'); $('#hud').classList.remove('hidden');
    C.guess = null; hud(); quoteSheet();
  }
  ACT.examine = () => { C.phase = 'quote'; quoteSheet(); };
  ACT.quote = (level) => {
    if (!C.cust || C.phase !== 'quote') return;
    const f = G.faultById(C.guess) || C.fault, s = st();
    const base = quoteBase(f), price = level === 'low' ? Math.round(base * 0.8) : level === 'high' ? Math.round(base * 1.35) : base;
    C.fairPrice = base;
    sheetBack = null; closeSheet(); C.level = level; did('quote');
    const avg = G.rating(s), wait = C.diag ? (G.hasUp('coffee') ? 0.3 : 1) : 0; // esperar al diagnóstico cansa, salvo con café
    const p = level === 'low' ? 1 : level === 'fair' ? 0.96 - 0.16 * wait : G.clamp(0.4 + s.rep * G.FAME_PRICE + C.cust.gen + (avg == null ? 0 : (avg - 4) * 0.1) - 0.12 * wait + (G.hasSvc('warranty') ? 0.12 : 0), 0.12, G.CARO_MAX);
    if (Math.random() <= p) {
      C.quote = price; C.mood = level === 'low' ? 'happy' : 'neutral'; C.phase = 'accepted';
      bubble(C.cust.name, TK.say(TK.accept[level], { p: price }));
      acceptBtns();
    } else if (level === 'high' && Math.random() >= G.CARO_WALK) { // la mayoría regatea; alguno se marcha sin más
      C.mood = 'angry'; C.phase = 'haggle';
      bubble(C.cust.name, TK.say(TK.haggle, { p: price, f: base }));
      btns([{ label: 'Vale, ' + base + ' €', act: 'haggle', arg: 'yes' }, { label: 'No bajo el precio', act: 'haggle', arg: 'no', alt: true }]);
    } else {
      C.mood = 'angry'; bubble(C.cust.name, level === 'high' ? TK.say(TK.tooMuch, { p: price }) : G.pick(TK.think)); btns([]);
      C.phase = 'bye'; byeLater(1500);
    }
  };
  ACT.haggle = (a) => {
    if (!C.cust || C.phase !== 'haggle') return;
    if (a === 'yes') { C.quote = C.fairPrice || C.fault.price; C.mood = 'neutral'; C.phase = 'accepted'; bubble(C.cust.name, G.pick(TK.haggleOk)); acceptBtns(); }
    else { C.phase = 'bye'; bubble(C.cust.name, G.pick(TK.walk)); btns([]); byeLater(1400); }
  };
  ACT.decline = () => {
    if (!C.cust || C.phase !== 'quote') return;
    sheetBack = null; closeSheet(); C.mood = 'neutral'; C.phase = 'bye';
    bubble(C.cust.name, G.pick(TK.declined)); btns([]);
    byeLater(1500);
  };
  /* Una visita se cierra una sola vez, y una despedida con retraso solo cierra la visita de quien se despidió:
     si llega tarde (doble toque, otro cliente ya en el mostrador) no se lleva por delante al siguiente ni adelanta el fin del día. */
  function byeLater(ms) { const id = C.cust && C.cust.id; setTimeout(() => { if (C.cust && C.cust.id === id) endVisit(); }, ms); }
  function endVisit() {
    if (!C.cust || C.phase === 'leave' || C.phase === 'idle') return;
    const s = st(); s.served++; if (!C.cust.free) s.dayServed++; // quien deja el encargo al aprendiz no gasta uno de tus turnos
    if (C.debt) { C.debt.due = s.served + 3; s.pending = (s.pending || []).concat([C.debt]); C.debt = null; } // sigue debiendo: ya volverá
    G.saveState();
    leave(nextOrDay);
  }
  /* ---------- el aprendiz ----------
     Con el presupuesto aceptado puedes pasarle el encargo si es de los que ya sabe hacer: ese cliente no gasta uno
     de tus turnos y el aprendiz lo entrega G.HELPER.time clientes después (o al cerrar). Ingresa el presupuesto
     menos los recambios, sin propina. A veces la lía: o lo rompe (no se cobra, reseña de 1 ★ y −1 de fama) o lo
     entrega mal sin que se note y el cliente vuelve en garantía. Con cada entrega aprende.
     Trabaja con lo que pone en el parte: si presupuestaste otra avería del mismo síntoma, de novato lo devuelve sin
     tocar (ni cobras ni pierdes fama); con más oficio arregla la de verdad por lo pactado, si sabe y no pierde dinero. */
  const helperJobs = (s) => (s.helperJobs || []).filter((h) => G.faultById(h.fault) && G.devices[h.dev]);
  function helperOffer() {
    const s = st(), f = G.faultById(C.guess) || C.fault; // lo que pone en el parte: que el botón no delate si has acertado
    if (!G.hasSvc('helper', s) || s.tutorial || C.urgent || C.debt || C.ret || !G.helperCan(f, s)) return null;
    const ev = G.evToday(s); if (ev && ev.lote && s.ev.left > 0 && f.dev === s.ev.dev) return null; // el lote de empresa lo firmas tú
    if (helperJobs(s).length >= G.helperCap(s)) return { ok: false, label: 'El aprendiz está ocupado' };
    return { ok: true, label: 'Al aprendiz · riesgo ' + Math.round(G.helperRisk(f, s) * 100) + ' %' };
  }
  function acceptBtns() {
    const out = [{ label: 'Ir al taller', act: 'bench' }], o = helperOffer();
    if (o) out.push({ label: o.label, act: 'helper', alt: true, dis: !o.ok });
    btns(out);
  }
  ACT.helper = () => {
    if (!C.cust || C.phase !== 'accepted') return;
    const o = helperOffer(), s = st(), f = C.fault; if (!o || !o.ok) return;
    s.helperJobs = helperJobs(s).concat([{ cust: custData(), reg: !!C.cust.reg, dev: f.dev, fault: f.id, guess: C.guess && C.guess !== f.id ? C.guess : '', quote: C.quote, level: C.level, due: s.served + 1 + G.HELPER.time }]);
    s.lastFault = f.id; C.job = null; C.extra = null; C.botch = null; C.cust.free = true; C.phase = 'bye'; C.mood = 'neutral';
    bubble(C.cust.name, G.pick(TK.helperLeave)); btns([]); G.sfx('tap'); G.saveState(); byeLater(1600);
  };
  const helperName = (s) => G.HELPER.levels[G.helperLevel(s)].name, capFirst = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  // lo que le falta para subir de nivel, o '' si ya es oficial
  function helperNext(s) {
    const L = G.helperLevel(s), N = G.HELPER.levels[L + 1]; if (!N) return '';
    const left = N.at - (s.helperOk || 0), more = N.tier > G.HELPER.levels[L].tier;
    return 'Le falta' + (left > 1 ? 'n ' + left + ' entregas' : ' 1 entrega') + ' para ser «' + N.name + '»' + (more ? ': se atreverá con ' + G.TIER_NAMES[N.tier] : ': fallará menos') + '.';
  }
  const helperJobName = (h) => G.devices[h.dev].name + ' de ' + h.cust.name;
  // clientes que te quedan por atender antes de que entregue (el que se lo acaba de dejar aún no ha salido por la puerta)
  const helperLeft = (h) => h.due - st().served - (C.cust && C.cust.free ? 1 : 0);
  // resuelve los encargos que ya tocan (al cerrar, todos) y devuelve el parte; null si no hay ninguno
  function helperDone(all) {
    const s = st(), jobs = helperJobs(s), due = jobs.filter((h) => all || s.served >= h.due); if (!due.length) return null;
    s.helperJobs = jobs.filter((h) => !due.includes(h));
    const L0 = G.helperLevel(s), rows = [];
    due.forEach((h) => {
      const f = G.faultById(h.fault), tk = G.faultById(h.guess);
      const probe = new G.Job(f, {}); let n = 0; while (n < 300 && !G.runStep(probe, probe.solve(G.tools.map((t) => t.id))).done) n++;
      const L = G.helperLevel(s), risk = G.helperRisk(f, s), x = Math.random();
      // el parte decía otra cosa: solo sigue adelante si ya tiene oficio, sabe hacer la de verdad y no pierde dinero
      const lost = tk && !(L > 0 && G.helperCan(f, s) && probe.spent < h.quote), out = lost ? 'wrong' : x < risk / 2 ? 'broken' : x < risk ? 'sloppy' : 'ok';
      const r = { name: h.cust.name, job: helperJobName(h), cause: G.causeName(f), parts: lost ? 0 : probe.spent, out, pay: out === 'broken' || lost ? 0 : h.quote, was: tk ? G.causeName(tk) : '' };
      r.net = G.cents(r.pay - r.parts);
      if (lost) { /* devuelto sin tocar: ni cobro ni queja */ } else if (out === 'broken') {
        s.helperBad = (s.helperBad || 0) + 1; s.rep = Math.max(0, s.rep - 1); addReview(1, G.pick(TK.review.helperBad), r.name);
        if (h.reg && (s.regulars || []).some((x) => samePerson(x, h.cust))) { s.regulars = s.regulars.filter((x) => !samePerson(x, h.cust)); r.lostRegular = true; }
      } else {
        s.helperOk = (s.helperOk || 0) + 1;
        if (out === 'sloppy') { // parece bien hecho: dará la cara cuando el cliente vuelva
          s.pending = (s.pending || []).concat([{ cust: h.cust, dev: f.dev, fault: f.id, ret: f.id, cause: 'helper', due: s.served + 2 + Math.floor(Math.random() * 3), paid: h.quote }]);
        } else {
          const y = Math.random(); let rs = y < 0.12 + 0.12 * L ? 5 : y > 0.85 + 0.05 * L ? 3 : 4;
          rs = G.clamp(rs + (h.level === 'low' ? 1 : h.level === 'high' ? -1 : 0), 2, 5);
          if (rs >= 4) s.rep += 1;
          if (Math.random() < 0.6) { addReview(rs, rs >= 4 && Math.random() < 0.35 ? G.pick(TK.review.helperOk) : G.pick(TK.review[rs]), r.name); r.stars = rs; }
        }
      }
      s.money = G.cents(s.money + r.net); s.dayHelper = G.cents((s.dayHelper || 0) + r.net); s.dayHelperN = (s.dayHelperN || 0) + 1;
      rows.push(r);
    });
    if (G.helperLevel(s) > L0) rows.up = true;
    G.saveState(); G.cloud.touch();
    return rows;
  }
  function helperSheet(rows) {
    const s = st(); let h = '<h2>' + (rows.length > 1 ? 'El aprendiz entrega ' + rows.length + ' encargos' : 'El aprendiz ha terminado') + '</h2>';
    rows.forEach((r) => {
      const bad = r.out === 'broken', wrong = r.out === 'wrong';
      h += '<div class="sum"><span>' + esc(r.job) + '<small>' + esc(r.cause) + (r.parts ? ' · recambios ' + G.eur(r.parts) : '') + '</small></span><span class="' + (wrong ? 'muted">' : r.net >= 0 ? 'pos">+' : 'neg">') + G.eur(r.net) + '</span></div>' +
        '<p class="' + (bad || wrong ? 'neg' : 'muted') + '">«' + esc(TK.say(TK.helperSay[r.out === 'sloppy' ? 'ok' : r.out === 'ok' && r.was ? 'fixed' : r.out], { was: r.was, is: r.cause })) + '»' +
        (bad ? ' ' + esc(r.name) + ' se va sin pagar: −1 de fama y reseña de 1 ★' + (r.lostRegular ? ', y pierdes a un cliente habitual' : '') + '.'
          : wrong ? ' ' + esc(r.name) + ' se lo lleva sin reparar: ni cobras ni pierdes fama. Antes de pasárselo, asegura el diagnóstico.' : r.stars ? ' Reseña de ' + r.stars + ' ★.' : '') + '</p>';
    });
    h += (rows.up ? '<p class="pos">Tu aprendiz ya es «' + helperName(s) + '».</p>' : '') + '<p class="muted">' + helperLine(s) + '</p>' +
      '<button class="big" data-act="helperok">Seguir</button>';
    sheet(h); btns([]); hud();
  }
  ACT.helperok = () => { sheetBack = null; closeSheet(); nextOrDay(); };
  const helperLine = (s) => 'Aprendiz ' + helperName(s) + ' · ' + (s.helperOk || 0) + ' entrega' + ((s.helperOk || 0) === 1 ? '' : 's') + '. ' + helperNext(s);
  // la ficha del aprendiz: qué sabe hacer, cómo va y qué tiene entre manos
  function helperInfo(hired, back) {
    const s = st(), L = G.helperLevel(s), lv = G.HELPER.levels[L], jobs = helperJobs(s), cap = G.helperCap(s);
    let h = '<h2>' + (hired === 'changed' ? 'Tu aprendiz cambia de oficio' : hired ? 'Aprendiz contratado' : 'Tu aprendiz') + '</h2>' +
      (hired === 'changed' ? '<p class="pos">Ya no ingresa dinero por su cuenta al cerrar: ahora los encargos se los pasas tú.</p>' : '') +
      '<p>Cuando un cliente acepte el presupuesto verás un segundo botón, <b>«Al aprendiz»</b>, si el encargo es de los que sabe hacer. Se lo queda, lo entrega ' + G.HELPER.time + ' clientes después y ese cliente <b>no gasta uno de tus turnos</b>.</p>' +
      '<p>Mientras tenga un hueco libre, <b>uno de cada tres clientes</b> traerá algo de su nivel, por mucha fama que tenga ya el taller.</p>' +
      '<p class="muted">Ingresas el presupuesto menos los recambios, sin propina. Si la lía, o lo rompe (no cobras, reseña de 1 ★ y −1 de fama) o lo entrega mal y el cliente vuelve en garantía. Trabaja con lo que pone en el parte: si presupuestaste otra avería, de novato lo devuelve sin tocar. Las urgencias y los lotes de empresa son cosa tuya.</p>' +
      '<h3>Nivel: ' + lv.name + '</h3><div class="sum"><span>Entregas</span><span>' + (s.helperOk || 0) + '</span></div>' +
      '<div class="sum"><span>Rotos o devueltos en garantía</span><span' + (s.helperBad ? ' class="neg"' : '') + '>' + (s.helperBad || 0) + '</span></div>';
    for (let t = 1; t <= lv.tier; t++) h += '<div class="sum"><span>' + capFirst(G.TIER_NAMES[t]) + '</span><span class="muted">riesgo ' + Math.round(G.HELPER.base[t] * G.HELPER.mult[L] * 100) + ' %</span></div>';
    h += '<p class="muted">' + (helperNext(s) || 'Ya es oficial: no va a fallar menos que ahora.') + '</p>' +
      '<h3>Entre manos (' + jobs.length + ' de ' + cap + ')</h3>' +
      (jobs.length ? jobs.map((j) => { const left = helperLeft(j); return '<div class="sum"><span>' + esc(helperJobName(j)) + '<small>' + esc(G.causeName(G.faultById(j.fault))) + ' · ' + G.eur(j.quote) + '</small></span><span class="muted">' + (left > 0 ? 'en ' + left + ' cliente' + (left > 1 ? 's' : '') : 'entrega ya') + '</span></div>'; }).join('')
        : '<p class="muted">Nada: está barriendo el taller. Mientras siga libre, entrará más trabajo de su nivel.</p>') +
      '<button class="big" data-act="close">' + (hired ? 'Entendido' : 'Cerrar') + '</button>';
    sheet(h, back); $('#sheet').dataset.dismiss = '1';
  }
  ACT.helperinfo = () => helperInfo(false);
  // en el mostrador: una línea con lo que tiene entre manos (se toca para ver su ficha)
  function helperChip() {
    const s = st(), jobs = helperJobs(s), j = jobs[0], left = j ? helperLeft(j) : 0; if (!G.hasSvc('helper', s) && !j) return '';
    return '<button class="hchip' + (j ? ' busy' : '') + '" data-act="helperinfo">🔧 Aprendiz · ' + (j ? (left > 0 ? 'en ' + left + ' cliente' + (left > 1 ? 's' : '') : 'entrega ya') + ' · ' + esc(jobs.length > 1 ? jobs.length + ' encargos' : helperJobName(j)) : 'libre') + '</button>';
  }

  ACT.bench = () => { const job = C.job || new G.Job(C.fault, { extra: C.extra, botch: botchOf() }); C.job = null; job.quote = C.quote; job.symShown = (C.shown || C.fault).sym; job.guess = C.guess; C.phase = 'work';
    if (job.guess && job.guess !== job.fault.id && job.quote > 0) job.wrong = { from: G.faultById(job.guess), q0: job.quote, state: 'hidden', paid: 0 };
    if (C.urgent) { const probe = new G.Job(C.fault, {}); let n = 0; while (n < 300 && !G.runStep(probe, probe.solve(G.tools.map((t) => t.id))).done) n++; job.urgent = { limit: 35 + n * 5, t0: now(), late: false }; }
    enterBench(job);
    if (job.extra && job.extra.state === 'quoted') toast('Presupuesto de ' + G.eur(job.quote) + ' por las 2 averías: ' + G.causeName(job.fault) + ' y ' + G.causeName(job.extra.fault) + '.', 'good', 6000); };

  function afterJob(job, abandoned) {
    const returned = abandoned === 'returned'; if (returned) abandoned = false;
    const s = st(), r = returned ? { works: false, stars: 0, mistakes: [], missingScrews: 0, pay: 0, tip: 0, spent: job.spent, net: -job.spent, rep: 0, returned: true }
      : abandoned ? { works: false, stars: 0, mistakes: [], missingScrews: 0, pay: 0, tip: 0, spent: job.spent, net: -job.spent, rep: -1, abandoned: true } : job.result();
    if (r.works && C.level === 'low') r.rep += 1;
    if (job.urgent && r.pay > 0) { const plain = Math.round(r.pay / G.rushMul()); if (job.urgent.late || (now() - job.urgent.t0) / 1000 > job.urgent.limit) { r.late = true; r.pay = plain; r.tip = 0; } else r.rush = r.pay - plain; }
    const ret = C.ret, first = s.tutorial && s.done === 0;
    if (ret) { C.ret = null; r.warranty = true; r.pay = 0; r.tip = 0; if (r.works) r.rep = 0; else { r.refund = ret.paid; r.rep = -3; } } // garantía: no se cobra; si falla, se reembolsa
    scene = 'counter'; $('#benchUI').classList.add('hidden'); $('#counterUI').classList.remove('hidden'); $('#hud').classList.remove('hidden');
    C.phase = 'deliver'; C.result = r; C.mood = r.works ? (r.stars >= 4 ? 'happy' : 'neutral') : returned ? 'neutral' : 'angry'; btns([]);
    C.pay = { job, r, abandoned, first, revAdj: r.late ? -1 : 0 };
    const doneLine = () => (r.warranty ? G.pick(r.works ? TK.backFixed : TK.backRefund)
      : G.pick(returned ? TK.returned : abandoned ? TK.done.abandoned : !r.works ? TK.done.broken : r.late ? TK.late : r.tip ? TK.done.perfect : r.stars >= 3 ? TK.done.good : TK.done.sloppy));
    const debt = C.debt, pers = C.cust.pers;
    if (!r.works || r.warranty || first || r.pay <= 0) { // nada que cobrar (o primer encargo guiado)
      bubble(C.cust.name, doneLine()); G.sfx(r.works ? 'coin' : r.returned ? 'tap' : 'fail'); setTimeout(finishJob, r.returned ? 1600 : 900); return;
    }
    if (debt) { // le fiaste y le has reparado otra cosa: ahora se ve de qué pasta está hecho
      C.debt = null;
      if (debt.honest) { r.debtPaid = debt.owed; r.tip = Math.max(r.tip, Math.max(1, Math.round(r.pay * 0.15))); C.pay.revAdj = 1; C.mood = 'happy'; bubble(C.cust.name, G.pick(TK.debtPays)); cashStep(false); }
      else { r.debtLost = debt.owed; r.unpaid = r.pay - Math.round(r.pay * 0.5); r.pay -= r.unpaid; r.tip = 0; C.mood = 'neutral'; bubble(C.cust.name, TK.say(TK.debtRuns, { p: r.pay })); G.sfx('fail'); setTimeout(finishJob, 2200); }
      return;
    }
    if (G.hasSvc('card') && Math.random() < 0.5) { // paga con tarjeta: importe exacto, sin billetes ni fiados
      r.card = true; bubble(C.cust.name, doneLine() + ' ' + G.pick(TK.cardPay)); G.sfx('coin'); setTimeout(finishJob, 1700); return;
    }
    if (r.pay >= 10 && s.done >= 3 && !C.cust.reg && Math.random() < (TK.fiadoP[pers] || 0.1)) {
      C.phase = 'fiado'; C.mood = 'neutral'; r.tip = 0; bubble(C.cust.name, G.pick(TK.fiadoAsk), 'fiado');
      btns([{ label: 'Vale, te lo apunto', act: 'fiado', arg: 'yes' }, { label: 'Sin pago no sale de aquí', act: 'fiado', arg: 'no', alt: true }]);
      return;
    }
    const short = s.done >= 2 && !C.cust.reg && Math.random() < (TK.shortP[pers] || 0.1);
    if (short) r.tip = 0; // quien paga de menos no deja propina
    bubble(C.cust.name, doneLine()); cashStep(short);
  }
  // billetes y monedas que suman n (a veces con cambio pequeño, para que haya que contar)
  function cashHTML(n) {
    const out = []; let rest = Math.round(n);
    [50, 20, 10, 5, 2, 1].forEach((d) => { while (rest >= d) { rest -= d; out.push(d); } });
    for (let i = 0; i < out.length; i++) { // cambia algún billete por otros más pequeños
      if (out.length < 7 && Math.random() < 0.35) { const d = out[i], sp = d === 50 ? [20, 20, 10] : d === 20 ? [10, 5, 5] : d === 10 ? [5, 5] : d === 5 ? [2, 2, 1] : null; if (sp) { out.splice(i, 1); sp.forEach((x) => out.push(x)); } }
    }
    out.sort(() => Math.random() - 0.5);
    return out.map((d) => (d >= 5 ? '<span class="note n' + d + '">' + d + ' €</span>' : '<span class="coin">' + d + ' €</span>')).join('');
  }
  function cashStep(short) {
    const P = C.pay, r = P.r;
    if (short) { r.tip = 0; P.short = Math.max(1, Math.round(r.pay * (0.08 + Math.random() * 0.17))); }
    const given = r.pay + r.tip + (r.debtPaid || 0) - (P.short || 0);
    C.phase = 'cash';
    setTimeout(() => {
      if (C.phase !== 'cash') return;
      G.sfx('coin');
      sheet('<h2>Cobro</h2>' + tipBox('cash') + '<p>A cobrar: <b>' + G.eur(r.pay) + '</b>' + (r.debtPaid ? ' + <b>' + G.eur(r.debtPaid) + '</b> que te debía' : '') + '.</p>' +
        '<p class="muted">Esto es lo que deja en el mostrador. Cuéntalo antes de cobrar:</p><div class="cash">' + cashHTML(given) + '</div>' +
        (G.hasUp('till') ? '<p class="muted">🧾 La caja registradora marca: <b>' + G.eur(given) + '</b></p>' : '') +
        '<button class="big" data-act="cash" data-arg="ok">Está bien: cobrar</button><button class="big alt" data-act="cash" data-arg="claim">Aquí falta dinero</button>');
    }, 1200);
  }
  ACT.cash = (a) => {
    const P = C.pay; if (!P || C.phase !== 'cash') return;
    const r = P.r; let wait = 350;
    sheetBack = null; closeSheet(); C.phase = 'deliver'; did('cash');
    if (P.short && a === 'ok') { r.shorted = P.short; r.pay -= P.short; }                     // te la ha colado
    else if (P.short) { r.caught = P.short; bubble(C.cust.name, G.pick(TK.shortCaught)); wait = 1700; }
    else if (a === 'claim') { r.falseClaim = true; P.revAdj -= 1; C.mood = 'angry'; bubble(C.cust.name, G.pick(TK.shortFalse)); G.sfx('err'); wait = 1900; }
    setTimeout(finishJob, wait);
  };
  ACT.fiado = (a) => {
    const P = C.pay, s = st(); if (!P || C.phase !== 'fiado') return;
    const r = P.r; btns([]); C.phase = 'deliver';
    if (a === 'yes') {
      r.fiado = r.pay; r.pay = 0; P.revAdj += 1; C.mood = 'happy';
      s.pending = (s.pending || []).concat([{ type: 'debt', cust: custData(), owed: r.fiado, honest: Math.random() < (TK.honestP[C.cust.pers] || 0.65), due: s.served + 2 + Math.floor(Math.random() * 3) }]);
      bubble(C.cust.name, G.pick(TK.fiadoThanks)); setTimeout(finishJob, 1700);
    } else { P.revAdj -= 1; C.mood = 'angry'; bubble(C.cust.name, G.pick(TK.fiadoNo)); cashStep(false); }
  };
  function finishJob() {
    const P = C.pay; if (!P) return; C.pay = null;
    const s = st(), r = P.r, job = P.job, abandoned = P.abandoned, tier0 = G.tierOf(s.rep);
    const sec = r.second;
    if (sec && sec.state === 'gift' && r.works) { P.revAdj += 1; r.rep += 1; } // el detalle de la casa se agradece
    const bt = r.botch;
    if (bt && r.works && !r.warranty && !abandoned) {
      if (bt.state === 'gift' && !bt.left) { P.revAdj += 1; r.rep += 1; bt.thanks = true; } // arreglaste gratis lo que otro estropeó
      if (bt.src === 'shop' && r.stars >= 4) { r.rep += 1; bt.rescue = true; }            // pudiste con lo que otro taller dio por imposible
    }
    r.net = G.cents(r.pay + r.tip - r.spent - (r.refund || 0)); r.dev = job.fault.dev;
    r.cost = job.costs(); r.real = G.cents(r.net - r.cost.consVal); // beneficio real: también cuenta lo gastado del cajón
    s.dayParts = G.cents((s.dayParts || 0) + r.cost.partsVal + r.cost.rushVal); s.dayCons = G.cents((s.dayCons || 0) + r.cost.consVal);
    s.stock = s.stock || {}; r.stocked = job.leftovers().map((id) => { const k = job.dev.id + ':' + id; s.stock[k] = (s.stock[k] || 0) + 1; return job.P[id].name; });
    if (job.guess && job.guess !== job.fault.id) r.misdiag = [G.causeName(G.faultById(job.guess)), G.causeName(job.fault), job.wrong ? job.wrong.state : '', job.wrong ? job.wrong.paid : 0];
    if (r.warranty) r.review = addReview(r.works ? 3 : 1, G.pick(r.works ? TK.review.back3 : TK.review.back1));
    else if (!P.first && !r.returned) {
      let rs = abandoned ? 2 : !r.works ? 1 : r.stars >= 5 ? 5 : Math.max(2, r.stars), txt = null;
      if (r.works && C.level === 'low') { rs = Math.min(5, rs + 1); if (rs === 5 && Math.random() < 0.5) txt = G.pick(TK.review.cheap); }
      if (r.works && C.level === 'high') { rs = Math.max(1, rs - 1); if (rs >= 3 && Math.random() < 0.5) txt = G.pick(TK.review.pricey); }
      rs = G.clamp(rs + P.revAdj, 1, 5);
      if (r.fiado && rs >= 4) txt = G.pick(TK.review.fiado);
      if (sec && sec.state === 'gift' && r.works && rs >= 4) txt = G.pick(TK.review.honest);
      if (bt && bt.rescue && rs >= 4 && !txt) txt = G.pick(TK.review.rescue);
      if (bt && bt.thanks && bt.src !== 'shop' && rs >= 4) txt = G.pick(TK.review.botch);
      if (r.falseClaim) txt = G.pick(TK.review.accused);
      const cu = C.cust; s.regulars = s.regulars || [];
      if (cu && cu.reg) {
        if (rs <= 2) { s.regulars = s.regulars.filter((x) => !samePerson(x, cu)); r.lostRegular = cu.name; }
        else if (rs === 5 && !txt) txt = G.pick(TK.review.regular);
      } else if (cu && rs === 5 && !r.fiado && !r.shorted && s.regulars.length < 6 && !s.regulars.some((x) => samePerson(x, cu)) && Math.random() < 0.5) {
        s.regulars.push({ cast: cu.cast, name: cu.name, look: cu.look, pers: cu.pers, gen: G.cents(cu.gen) }); r.newRegular = cu.name;
      }
      if (rs <= 2 || r.falseClaim || r.fiado || Math.random() < 0.75) r.review = addReview(rs, txt || (abandoned ? TK.review[2][2] : G.pick(TK.review[rs])));
      const k = r.risk, due = s.served + 2 + Math.floor(Math.random() * 3);
      if (r.works && k && k.cause && Math.random() < Math.min(1, k.p * (G.hasSvc('warranty') ? 1.5 : 1))) {
        s.pending = (s.pending || []).concat([{ cust: custData(), dev: job.fault.dev, fault: job.fault.id, cause: k.cause, due, paid: G.cents(r.pay + r.tip) }]);
      } else if (r.works && sec && sec.state === 'ignored' && Math.random() < 0.6) { // la avería que callaste acaba dando la cara
        s.pending = (s.pending || []).concat([{ cust: custData(), dev: job.fault.dev, fault: job.fault.id, ret: sec.fault, cause: 'extra', due, paid: G.cents(r.pay + r.tip) }]);
      }
    }
    const cashIn = G.cents(r.net + (r.debtPaid || 0));
    r.rep0 = s.rep; s.money = G.cents(s.money + cashIn); s.rep = Math.max(0, s.rep + r.rep); s.dayEarned = G.cents(s.dayEarned + cashIn); s.lastFault = job.fault.id;
    if (r.works) {
      s.done++; if (r.stars === 5) s.perfect++;
      if (r.stars === 5 && !job.hinted && !P.first) TU.mark('solo');
      s.kinds = s.kinds || {}; s.kinds[job.fault.id] = 1; s.devsDone = s.devsDone || {}; s.devsDone[job.fault.dev] = 1;
      if (sec && (sec.state === 'accepted' || sec.state === 'gift' || sec.state === 'quoted')) s.kinds[sec.fault] = 1;
      if (r.rush) s.rushOk = (s.rushOk || 0) + 1;
      if (job.fault.tools.includes('bga')) s.bgaDone = 1;
      r.mast = G.mastAdd(job.fault.dev, s); if (r.mast) s.money = G.cents(s.money + r.mast.prize);
      r.mastN = G.mastCount(job.fault.dev, s);
    }
    // encargo de empresa: cada aparato del lote cuenta; con todos a 4 ★ o más, prima
    const ev = G.evToday(s);
    if (ev && ev.lote && s.ev.left > 0 && job.fault.dev === s.ev.dev && !r.warranty) {
      s.ev.left--; s.ev.sum = G.cents(s.ev.sum + (r.works ? r.pay : 0)); if (r.works && r.stars >= 4) s.ev.ok++;
      r.lote = { left: s.ev.left, n: s.ev.n, fine: s.ev.ok === s.ev.n - s.ev.left };
      if (!s.ev.left && s.ev.ok === s.ev.n) { r.lote.bonus = Math.round(s.ev.sum * 0.25); s.money = G.cents(s.money + r.lote.bonus); s.dayEarned = G.cents(s.dayEarned + r.lote.bonus); s.rep += 3; s.lotes = (s.lotes || 0) + 1; }
    }
    if (G.tierOf(s.rep) > tier0) r.tierUp = G.tierOf(s.rep);
    const firstWin = r.works && job.fault.tier >= 5 && !s.won; if (firstWin) s.won = true; r.firstWin = firstWin;
    if (!abandoned) s.tutorial = false;
    G.saveState(); hud(); G.cloud.touch();
    resultSheet(r, firstWin);
  }
  function resultSheet(r, firstWin) {
    const stars = '★'.repeat(r.stars) + '<i>' + '★'.repeat(5 - r.stars) + '</i>';
    let h = '<h2>' + (r.warranty ? (r.works ? 'Garantía resuelta' : 'Garantía fallida') : r.abandoned ? 'Encargo abandonado' : r.returned ? 'Devuelto sin reparar' : r.works ? 'Reparación entregada' : 'Reparación fallida') + '</h2>' + (r.returned ? '' : '<div class="stars">' + stars + '</div>' + tipBox('result'));
    if (r.mistakes.length || r.missingScrews) {
      const holes = Math.min(r.missingScrews, r.botch ? r.botch.holes : 0), spare = r.missingScrews - holes; // agujeros que ya venían vacíos y quedaste en llenar · tornillos tuyos sin poner
      h += '<h3>Fallos</h3>' + r.mistakes.map((m) => '<p class="neg">• ' + esc(m) + '</p>').join('') +
        (spare ? '<p class="neg">• Te han sobrado ' + spare + ' tornillo' + (spare > 1 ? 's' : '') + '</p>' : '') +
        (holes ? '<p class="neg">• Has dejado ' + holes + ' agujero' + (holes > 1 ? 's' : '') + ' sin tornillo</p>' : '');
    } else if (r.works) h += '<p class="pos" style="text-align:center">Trabajo impecable.</p>';
    h += '<h3>Caja</h3><div class="sum"><span>' + (r.warranty ? 'En garantía: no se cobra' : 'Presupuesto cobrado') + '</span><span>' + G.eur(r.pay) + '</span></div>' +
      (r.fiado ? '<div class="sum"><span>Fiado: te lo debe</span><span class="muted">' + G.eur(r.fiado) + '</span></div>' : '') +
      (r.debtPaid ? '<div class="sum"><span>Te paga lo que debía</span><span class="pos">+' + G.eur(r.debtPaid) + '</span></div>' : '') +
      (r.shorted ? '<div class="sum"><span>Te pagó de menos y no lo viste</span><span class="neg">−' + G.eur(r.shorted) + '</span></div>' : '') +
      (r.caught ? '<div class="sum"><span>Faltaba dinero: bien visto</span><span class="pos">+' + G.eur(r.caught) + '</span></div>' : '') +
      (r.debtLost ? '<div class="sum"><span>Fiado que ya no cobrarás</span><span class="neg">−' + G.eur(G.cents(r.debtLost + (r.unpaid || 0))) + '</span></div>' : '') +
      (r.falseClaim ? '<p class="neg">El dinero estaba justo: se ha ofendido.</p>' : '') +
      (r.refund ? '<div class="sum"><span>Dinero devuelto al cliente</span><span class="neg">−' + G.eur(r.refund) + '</span></div>' : '') +
      (r.tip ? '<div class="sum"><span>Propina</span><span class="pos">+' + G.eur(r.tip) + '</span></div>' : r.works && r.stars === 5 && r.hinted ? '<div class="sum"><span>Propina</span><span class="muted">no: usaste la pista</span></div>' : '') +
      costRows(r) +
      '<div class="sum"><span>Fama</span><span class="' + (r.rep >= 0 ? 'pos' : 'neg') + '">' + (r.rep >= 0 ? '+' : '−') + Math.abs(r.rep) + '</span></div>';
    if (r.rush) h += '<p class="pos">⏱ Entregado a tiempo: plus de urgencia de ' + G.eur(r.rush) + ' (ya incluido).</p>';
    if (r.late) h += '<p class="neg">⏱ Entregado tarde: sin plus de urgencia ni propina.</p>';
    if (r.forgiven) h += '<p class="muted">La pulsera antiestática te ha perdonado un error.</p>';
    if (r.newRegular) h += '<p class="pos">' + esc(r.newRegular) + ' se hace cliente habitual: volverá, regatea menos y nunca te la juega al pagar.</p>';
    if (r.lostRegular) h += '<p class="neg">Has perdido a ' + esc(r.lostRegular) + ' como cliente habitual.</p>';
    if (r.misdiag) h += r.misdiag[2] === 'accepted' ? '<p class="pos">Presupuestaste «' + esc(r.misdiag[0]) + '» y era «' + esc(r.misdiag[1]) + '»: avisaste y aceptó pagar ' + G.eur(r.misdiag[3]) + ' más (ya incluido).</p>'
      : r.returned ? '<p class="muted">Presupuestaste «' + esc(r.misdiag[0]) + '» y era «' + esc(r.misdiag[1]) + '». No quiso pagar la diferencia y se lo lleva como vino: no cobras, pero tampoco pierdes fama.</p>'
      : '<p class="muted">Presupuestaste «' + esc(r.misdiag[0]) + '» y era «' + esc(r.misdiag[1]) + '»' + (r.misdiag[2] === 'kept' ? ': lo hiciste por lo pactado.' : '.') + '</p>';
    if (r.card) h += '<p class="muted">Pagó con tarjeta: importe exacto.</p>';
    const sec = r.second;
    if (sec) h += sec.state === 'accepted' ? '<p class="pos">Segunda avería (' + esc(sec.name) + '): el cliente aceptó ampliar ' + G.eur(sec.paid) + ' (ya incluido).</p>'
      : sec.state === 'quoted' ? '<p class="pos">Diagnóstico completo: cobraste las 2 averías. El presupuesto ya incluía «' + esc(sec.name) + '» (' + G.eur(G.faultById(sec.fault).price) + ').</p>'
      : sec.state === 'gift' ? '<p class="pos">Arreglaste gratis «' + esc(sec.name) + '»: +1 de fama y mejor reseña.</p>'
      : sec.state === 'declined' ? '<p class="muted">El cliente no quiso reparar «' + esc(sec.name) + '».</p>'
      : sec.state === 'ignored' ? '<p class="muted">Te callaste «' + esc(sec.name) + '». Si falla en su casa, volverá.</p>'
      : !r.works && !r.abandoned ? '<p class="neg">Había una segunda avería que no encontraste: «' + esc(sec.name) + '».</p>' : '';
    const bt = r.botch;
    if (bt && bt.seen) {
      const what = esc(bt.texts.join('; ')), who = bt.src === 'shop' ? 'del otro taller' : 'que traía';
      h += bt.state === 'accepted' ? '<p class="pos">El estropicio ' + who + ' (' + what + '): el cliente aceptó pagar ' + G.eur(bt.paid) + ' más (ya incluido).</p>'
        : bt.state === 'quoted' ? '<p class="pos">Diagnóstico completo: el presupuesto ya contaba con el estropicio ' + who + ' (' + what + ').</p>'
        : bt.state === 'gift' ? (bt.thanks ? '<p class="pos">Arreglaste gratis el estropicio ' + who + ' (' + what + '): +1 de fama y mejor reseña.</p>' : r.works ? '<p class="muted">Ibas a arreglar gratis el estropicio ' + who + ' (' + what + '), pero quedó a medias.</p>' : '')
        : bt.state === 'declined' ? '<p class="muted">No quiso pagar el estropicio ' + who + ' (' + what + '): lo que no impedía funcionar se queda como vino.</p>'
        : bt.state === 'left' ? '<p class="muted">El estropicio ' + who + ' (' + what + ') se queda como vino: ni lo cobras ni cuenta como fallo tuyo.</p>' : '';
      if (bt.rescue) h += '<p class="pos">Otro taller lo había dado por imposible y tú lo has sacado adelante: +1 de fama.</p>';
    }
    if (r.lote) h += r.lote.bonus ? '<h3>🏢 Encargo de empresa completado</h3><p class="pos">Los ' + r.lote.n + ' aparatos, impecables: prima de +' + G.eur(r.lote.bonus) + ' y +3 de fama.</p>'
      : r.lote.left ? '<p class="' + (r.lote.fine ? 'pos' : 'muted') + '">🏢 Encargo de empresa: ' + (r.lote.n - r.lote.left) + ' de ' + r.lote.n + ' entregados' + (r.lote.fine ? '.' : ', pero ya sin prima (hacían falta 4 ★ en todos).') + '</p>'
      : '<p class="muted">🏢 Encargo de empresa entregado, pero sin prima: hacían falta 4 ★ en todos.</p>';
    if (r.works && r.mastN) h += mastHTML(r.dev, r.mast);
    h += upsellHTML(r);
    if (r.stocked && r.stocked.length) h += '<p class="muted">Al almacén: ' + esc(r.stocked.join(', ')) + '.</p>';
    if (r.review) h += '<h3>Reseña de ' + esc(r.review.n) + '</h3>' + reviewHTML(r.review) + calmHTML(r);
    if (r.tierUp) h += '<h3>Se corre la voz</h3><p>Tu fama ya atrae encargos nuevos: ' + G.TIER_NAMES[r.tierUp] + '. Mira en la Tienda qué herramientas piden.</p>';
    if (firstWin) h += '<h3>¡Hito conseguido!</h3><p>Has reparado una placa base a nivel de componente. Ya eres técnico de microsoldadura: el taller no tiene techo.</p>';
    h += '<button class="big" data-act="nextcust">Siguiente cliente</button>';
    sheet(h);
  }
  /* reseña de 1 o 2 ★: una vez al día, con un vídeo (o sin él, con «Sin anuncios»), el cliente se calma:
     la reseña se queda en 3 ★ y no se pierde la fama de este encargo */
  const calmOk = (r) => { const s = st(); return !!r && !!r.review && r.review.s <= 2 && !r.calmed && !r.falseClaim && s.calmDay !== s.day && (G.iap.owned() || G.ads.canReward()); };
  function calmHTML(r) {
    if (r.calmed) return '<p class="pos">' + esc(r.review.n) + ' se ha calmado: reseña de 3 ★' + (r.repSaved ? ' y no pierdes los ' + r.repSaved + ' de fama' : '') + '.</p>';
    if (!calmOk(r)) return '';
    const who = esc(r.review.n);
    return '<button class="big alt" data-act="calm">' + (G.iap.owned() ? 'Calmar a ' + who : '▶ Calmar a ' + who + ' con un vídeo') + '</button>' +
      '<p class="muted">Una vez al día: la reseña se queda en 3 ★' + (r.rep < 0 ? ' y no pierdes la fama de este encargo' : '') + '.</p>';
  }
  let calmBusy = false;
  ACT.calm = () => {
    const r = C.result; if (calmBusy || !calmOk(r)) return;
    const go = (ok) => {
      calmBusy = false; if (C.result !== r) return;
      if (!ok) { G.sfx('err'); toast('Sin vídeo entero no hay trato: la reseña se queda como está.', 'warn'); return; }
      const s = st(), v = r.review, i = (s.reviews || []).findIndex((x) => x === v || (x.n === v.n && x.t === v.t && x.d === v.d && x.s === v.s));
      v.s = 3; v.t = G.pick(TK.review.calm); if (i >= 0) s.reviews[i] = v;
      if (r.rep < 0) { r.repSaved = -r.rep; s.rep = Math.max(s.rep, r.rep0 || 0); r.rep = 0; }
      r.calmed = true; s.calmDay = s.day; G.saveState(); hud(); G.cloud.touch(); G.sfx('ok');
      resultSheet(r, r.firstWin);
    };
    calmBusy = true;
    if (G.iap.owned()) go(true); else G.ads.showRewarded('calm').then(go);
  };
  /* compra «Sin anuncios»: qué incluye, comprar y restaurar (solo en la app) */
  function noAdsSheet(note) {
    const owned = G.iap.owned(), price = G.iap.price();
    sheet('<h2>Sin anuncios</h2>' + (note || '') +
      (owned ? '<p class="pos">Ya es tuya. Gracias por apoyar el taller.</p>' : '<p>Un solo pago, para siempre con tu cuenta de ' + (window.Capacitor && window.Capacitor.getPlatform() === 'android' ? 'Google Play' : 'App Store') + ':</p>') +
      '<ul class="how"><li>Nunca más anuncios entre un día y otro.</li><li>Las tres mejoras con vídeo, ya: ' + esc(G.perks.map((k) => k.name.toLowerCase()).join(', ')) + '.</li>' +
      '<li>Calmar a un cliente enfadado una vez al día, sin ver nada.</li></ul>' +
      (owned ? '' : '<button class="big" data-act="noadsbuy">' + (price ? 'Comprar por ' + esc(price) : 'Comprar') + '</button>') +
      '<button class="big alt" data-act="noadsrestore">Restaurar compras</button><button class="big alt" data-act="close">' + (owned ? 'Cerrar' : 'Ahora no') + '</button>');
    $('#sheet').dataset.dismiss = '1';
  }
  // desde el resumen del día, al cerrar se vuelve a él
  ACT.noads = () => { const b = sheetBack || (dayOver() && scene !== 'bench' && !(C.cust && C.phase !== 'idle') ? nextOrDay : null); noAdsSheet(); sheetBack = b; };
  const iapDo = (fn, okMsg) => {
    const b = sheetBack; noAdsSheet('<p class="muted">Conectando con la tienda…</p>'); sheetBack = b;
    fn().then((r) => {
      if (r.ok) { G.sfx('ok'); hud(); G.cloud.touch(); noAdsSheet('<p class="pos">' + okMsg + '</p>'); } else noAdsSheet(r.msg ? '<p class="neg">' + esc(r.msg) + '</p>' : '');
      sheetBack = b;
    });
  };
  ACT.noadsbuy = () => iapDo(() => G.iap.buy(), '¡Hecho! Se acabaron los anuncios y ya tienes las mejoras.');
  ACT.noadsrestore = () => iapDo(() => G.iap.restore(), 'Compra recuperada: sin anuncios en este dispositivo.');
  /* desglose de costes del resumen: recambios uno a uno, pedidos urgentes, lo que sale del almacén
     y los fungibles del cajón (ya pagados en la Tienda: no tocan la caja, pero son coste del arreglo) */
  function costRows(r) {
    const k = r.cost || { parts: [], stock: [], rush: [], used: {}, consVal: 0 }, real = r.real != null ? r.real : r.net;
    const row = (label, val, cls) => '<div class="sum' + (cls || '') + '"><span>' + label + '</span>' + val + '</div>';
    const neg = (v) => '<span class="neg">−' + G.eur(v) + '</span>', n = (x) => esc(x.name) + (x.n > 1 ? ' ×' + x.n : '');
    let h = k.parts.map((x) => row('Recambio: ' + n(x), neg(x.price))).join('') + k.rush.map((x) => row('Pedido urgente: ' + esc(x.name), neg(x.cost))).join('');
    if (!h) h = row('Recambios', '<span class="muted">' + G.eur(0) + '</span>');
    h += k.stock.map((x) => row('Del almacén: ' + n(x), '<span class="muted">ya pagado</span>')).join('');
    if (k.consVal) {
      h += row('Entra en caja', '<span>' + G.eur(G.cents(r.net + (r.debtPaid || 0))) + '</span>', ' sub') +
        row('Fungibles del cajón<small>' + esc(G.consText(k.used)) + ' · ya pagados en la Tienda</small>', neg(k.consVal));
    }
    return h + row((k.consVal ? 'Beneficio real' : 'Beneficio') + (k.consVal && r.debtPaid ? '<small>sin la deuda cobrada, que era de otro encargo</small>' : ''),
      '<span class="' + (real >= 0 ? 'pos' : 'neg') + '">' + G.eur(real) + '</span>', ' total');
  }
  // progreso de maestría del aparato recién reparado
  function mastHTML(dev, up) {
    const n = G.mastCount(dev), lvl = G.mastLevel(dev), nx = G.MAST[lvl], name = G.devices[dev].name;
    let h = '<div class="mast">';
    if (up) h += '<p class="pos">' + medal(up.level) + ' <b>Maestría de ' + up.name.toLowerCase() + ' en «' + esc(name) + '»</b>: +' + G.eur(up.prize) + ' y tus presupuestos de este aparato suben un ' + Math.round(up.bonus * 100) + ' %.</p>';
    h += '<div class="mbar"><i style="width:' + Math.round(100 * Math.min(1, nx ? n / nx.n : 1)) + '%' + (lvl ? ';background:' + G.MAST[lvl - 1].col : '') + '"></i></div>' +
      '<p class="muted">' + medal(lvl) + ' ' + esc(name) + ': ' + n + (nx ? ' de ' + nx.n + ' reparaciones para ' + nx.name.toLowerCase() : ' reparaciones · maestría de oro') + '.</p></div>';
    return h;
  }
  /* venta cruzada: tras un buen arreglo puedes ofrecer algo de la estantería que le pegue a su aparato */
  function upsellHTML(r) {
    C.offer = null;
    if (!r.works || r.warranty || r.abandoned || r.stars < 3 || !C.cust) return '';
    const opts = G.goods.filter((g) => stockOf(g.id) > 0 && (g.devs || []).includes(r.dev)); if (!opts.length) return '';
    const g = C.offer = G.pick(opts);
    return '<div id="upsell"><h3>Venta cruzada</h3><p class="muted">Tienes en la estantería algo que le pega. Cuanto mejor el arreglo, más fácil que se lo lleve.</p>' +
      '<button class="big alt" data-act="upsell">Ofrecerle: ' + esc(g.name) + ' · ' + G.eur(g.price) + '</button></div>';
  }
  ACT.upsell = () => {
    const g = C.offer, r = C.result, el = $('#upsell'); if (!g || !r || !el || !stockOf(g.id)) return; C.offer = null;
    const ok = Math.random() < 0.22 + 0.11 * r.stars + ((G.evToday() || {}).upsell || 0);
    if (ok) { takeGood(g); G.sfx('coin'); G.saveState(); hud(); } else G.sfx('tap');
    el.innerHTML = '<h3>Venta cruzada</h3>' + (ok ? '<p class="pos">«' + esc(G.pick(TK.upYes)) + '» Vendido: ' + esc(g.name) + ' (+' + G.eur(g.price) + ').</p>' : '<p class="muted">«' + esc(G.pick(TK.upNo)) + '»</p>');
  };
  function reviewHTML(v) { return '<div class="review"><div class="stars sm">' + '★'.repeat(v.s) + '<i>' + '★'.repeat(5 - v.s) + '</i></div><p>«' + esc(v.t) + '»</p></div>'; }
  ACT.reviews = () => {
    if (scene !== 'counter') return;
    const s = st(), all = (s.reviews || []).slice().reverse(), avg = G.rating(s);
    let h = '<h2>Reseñas del taller</h2><div class="rating"><b>' + G.fmtRating(avg) + '</b><span>★ de media · ' + all.length + ' reseña' + (all.length === 1 ? '' : 's') + '</span></div>' +
      '<p class="muted">La valoración media decide cuántos clientes entran al día (hoy ' + (s.dayCap || 4) + '; mañana ' + G.dayCapFor(s) + ') y cuánto aceptan pagar.</p>' +
      '<p class="muted">' + fameLine(s) + '</p>';
    h += all.length ? all.slice(0, 8).map((v) => '<div class="row rv"><div class="txt"><b>' + esc(v.n) + ' <span class="muted">· día ' + v.d + '</span></b>' + reviewHTML(v) + '</div></div>').join('') : '<p>Aún no tienes reseñas. Los clientes opinan después de cada encargo.</p>';
    sheet(h + '<button class="big alt" data-act="close">Cerrar</button>'); $('#sheet').dataset.dismiss = '1'; did('reviews');
  };
  ACT.nextcust = () => { sheetBack = null; closeSheet(); endVisit(); };

  // lo que se mueve tras el escaparate: gente que pasa, lluvia que cae y el rótulo que late al anochecer
  function streetLife(t, ph, wx) {
    const w = A.shopWindow(W, H);
    ctx.save(); ctx.beginPath(); ctx.rect(w.x, w.y, w.w, w.h); ctx.clip();
    for (let i = 0; i < 2; i++) { // transeúntes desenfocados: cruzan cada tanto, cada uno a su ritmo
      const per = 9000 + i * 5300, dur = 3600 + i * 900, u = ((t + i * 4100) % per) / dur; if (u > 1) continue;
      const dir = i ? -1 : 1, x = w.x + (dir > 0 ? u : 1 - u) * (w.w + 60) - 30, hgt = w.h * (0.36 + i * 0.05), y = w.y + w.h, bob = Math.abs(Math.sin(u * 22)) * 2;
      ctx.fillStyle = ph === 3 ? 'rgba(10,10,20,.5)' : 'rgba(40,45,55,.3)';
      A.rr(ctx, x - hgt * 0.16, y - hgt * 0.78 - bob, hgt * 0.32, hgt, hgt * 0.14); ctx.fill(); A.circle(ctx, x, y - hgt * 0.9 - bob, hgt * 0.1); ctx.fill();
      if (wx === 'rain') { ctx.beginPath(); ctx.ellipse(x, y - hgt * 1.02 - bob, hgt * 0.3, hgt * 0.12, 0, Math.PI, 0); ctx.fill(); } // paraguas
    }
    if (wx === 'rain') {
      ctx.strokeStyle = 'rgba(225,238,250,.45)'; ctx.lineWidth = 1.2; ctx.beginPath();
      for (let i = 0; i < 26; i++) { const x = w.x + ((i * 53.7 + t * 0.03) % (w.w + 20)) - 10, y = w.y + ((i * 91.3 + t * (0.55 + (i % 5) * 0.06)) % (w.h + 30)) - 15; ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 13); }
      ctx.stroke();
    }
    ctx.restore();
    if (ph === 3) { const g = 0.1 + 0.05 * Math.sin(t / 420) + (Math.sin(t / 97) > 0.96 ? -0.07 : 0); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,180,80,' + Math.max(0, g) + ')'; A.rr(ctx, W * 0.39, H * 0.075, W * 0.59, H * 0.082, 12); ctx.fill(); ctx.restore(); }
  }
  function drawCounter(t) {
    const s0 = st(), lv = s0.local || 0, ev = G.evToday(s0), wx = (ev && ev.sky) || '';
    // la luz de la calle avanza con la jornada y la estantería enseña lo que de verdad tienes a la venta
    const ph = Math.min(3, Math.floor((4 * (s0.dayServed || 0)) / Math.max(1, s0.dayCap || 4))), fill = Math.ceil(4 * Math.min(1, G.goodsCount(s0) / Math.max(1, G.shelfCap(s0))));
    const dec = (s0.decor || []).join('');
    const key = 'shop:' + lv + ':' + ph + wx + ':' + fill + ':' + dec + ':' + Math.round(W) + 'x' + Math.round(H);
    if (drawCounter.key !== key) { A.dropCache('shop:'); drawCounter.key = key; }
    const bg = A.cache(key, W, H, (k) => { A.shopLevel = lv; A.shopSky = { ph, wx }; A.shopFill = fill / 4; A.shopDecor = s0.decor || []; A.shopScene(k, W, H); });
    ctx.drawImage(bg, 0, 0, W, H);
    streetLife(t, ph, wx); A.decorLife(ctx, W, H, t, s0.decor || [], ph === 3);
    const cy = H * 0.66;
    if (C.cust) {
      let k = 1, x = W * 0.5;
      if (C.phase === 'enter') { k = ease((t - C.t0) / 800); x = G.lerp(W * 0.16, W * 0.5, k); }
      if (C.phase === 'leave') { k = 1 - ease((t - C.t0) / 600); x = G.lerp(W * 0.16, W * 0.5, k); }
      const sc = (H * 0.46) / 420;
      ctx.save(); ctx.globalAlpha = G.clamp(k * 1.4, 0, 1);
      ctx.translate(x, cy + H * 0.05 + Math.sin(t / 900) * 1.5);
      const pic = custPic(C.cust), seen = C.cust.seen || (C.cust.seen = t);
      if (pic && pic !== 'wait') { // retrato pintado (682×1010, recortado igual para todo el reparto)
        const S = 0.477 * sc; ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(pic.img[C.mood] || pic.img.neutral, -330 * S, -164 * sc - 575 * S, 682 * S, 1010 * S); ctx.restore();
      } else if (pic === 'wait' && t - seen < 1500) ctx.restore(); // su retrato aún carga: entra cuando llegue, sin cambiar de cara a medias
      else {
        const face = (m) => A.cache('person:' + C.cust.id + ':' + m, 480, 490, (k) => { k.translate(240, 450); A.person(k, C.cust.look, m); });
        ctx.drawImage(face(C.mood), -240 * sc, -450 * sc, 480 * sc, 490 * sc); ctx.restore();
        // las otras caras del cliente se dibujan ya, una por fotograma y con él en el mostrador: cambiar de ánimo luego no da tirón
        if (C.phase !== 'enter' && C.phase !== 'leave') { const m = MOODS.find((x) => !A.hasCache('person:' + C.cust.id + ':' + x)); if (m) face(m); }
      }
    }
    A.counter(ctx, W, H);
    if (G.hasDecor('cat')) A.luckyCat(ctx, W * 0.21, cy + (H - cy) * 0.16, H * 0.075, t);
    if (C.cust && C.fault && C.phase !== 'enter' && C.phase !== 'leave') {
      const dev = G.devices[C.fault.dev], hb = A.heroBox, gy = cy + (H - cy) * 0.36;
      const hv = A.cache('hero:' + dev.id, hb.w, hb.h, (k) => { k.translate(hb.ox, hb.oy); A.hero(k, dev.id); });
      const s = Math.min((W * 0.66) / 440, (H * 0.3) / 330), k = ease((t - C.t0 - 880) / 380); // el cliente lo posa en el tapete
      ctx.save(); ctx.globalAlpha = G.clamp(k * 1.6, 0, 1);
      ctx.drawImage(hv, W / 2 - hb.ox * s, gy - hb.oy * s - (1 - k) * H * 0.05, hb.w * s, hb.h * s);
      // lo que delata que ya lo han abierto: la bolsita con lo que sobró y el tique del otro taller
      const bt = botchOf();
      if (bt && bt.list.some((d) => d.kind === 'loose')) { const u = 150 * s, im = A.cache('zipbag', 200, 200, (c) => A.zipBag(c, 100, 100, 118, 148)); ctx.drawImage(im, W / 2 + 150 * s - u / 2, gy - 4 * s - u / 2 - (1 - k) * H * 0.05, u, u); }
      if (bt && bt.src === 'shop') { const u = 150 * s, im = A.cache('slip', 200, 200, (c) => A.slip(c, 100, 100, 104, 150)); ctx.drawImage(im, W / 2 - 158 * s - u / 2, gy - 2 * s - u / 2 - (1 - k) * H * 0.05, u, u); }
      ctx.restore();
    }
    if (C.cust && C.buy && (C.phase === 'shop' || C.phase === 'sold') && (C.sold || stockOf(C.buy.id))) {
      const g = C.buy, hb = A.heroBox, gy = cy + (H - cy) * 0.36, s = Math.min((W * 0.5) / 440, (H * 0.24) / 330);
      const gv = A.cache('good:' + g.id, hb.w, hb.h, (k) => { k.translate(hb.ox, hb.oy); A.good(k, g); });
      const out = C.sold ? ease((t - C.sold.t0) / 700) : 0, k = C.sold ? 1 : ease((t - C.t0 - 880) / 380); // tú lo sacas; al venderlo, se lo lleva
      ctx.save(); ctx.globalAlpha = G.clamp(k * 1.6, 0, 1) * (1 - out);
      ctx.drawImage(gv, W / 2 - hb.ox * s, gy - hb.oy * s + (1 - k) * H * 0.04 - out * H * 0.09, hb.w * s * (1 - out * 0.25), hb.h * s * (1 - out * 0.25)); ctx.restore();
    }
  }

  /* ================= tienda / menú ================= */
  let storeNote = '', storeTab = 'tools', svcAsk = '';
  const TABS = [['tools', 'Taller'], ['goods', 'Productos'], ['local', 'Local'], ['goals', 'Objetivos']];
  function storeSheet(tab) {
    if (tab) storeTab = tab;
    const s = st(), ready = G.goalsReady(s).length;
    let h = '<h2>Tienda</h2><div class="tabs">' + TABS.map((t) => '<button class="tab' + (t[0] === storeTab ? ' on' : '') + '" data-act="stab" data-arg="' + t[0] + '">' + t[1] + (t[0] === 'goals' && ready ? '<i>' + ready + '</i>' : '') + '</button>').join('') + '</div>' +
      (s.money < 0 ? '<p class="neg">Estás en números rojos: primero toca remontar.</p>' : '') + '<p class="muted">Tienes <b>' + G.eur(s.money) + '</b> · fama ' + s.rep + '.</p>' + tipBox('store');
    if (storeTab === 'local') TU.mark('rent');
    h += storeTab === 'goods' ? goodsTab(s) : storeTab === 'local' ? localTab(s) : storeTab === 'goals' ? goalsTab(s) : toolsTab(s);
    h += '<button class="big alt" data-act="close">Cerrar</button>';
    const back = C.phase === 'quote' ? quoteSheet : (st().dayServed >= (st().dayCap || 4) && C.phase === 'idle' ? nextOrDay : null);
    sheet(h, back); $('#sheet').dataset.dismiss = '1';
    if (storeNote) { storeNote = ''; const el = $('#perks'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center' }); }
  }
  const buyBtn = (act, id, price, money, label) => '<button class="sbtn" data-act="' + act + '" data-arg="' + id + '"' + (price > money ? ' disabled' : '') + '>' + (label || G.eur(price)) + '</button>';
  function toolsTab(s) {
    let h = '<p class="muted">Las herramientas te permiten aceptar más encargos; la fama decide cuáles te traen.</p>';
    // herramienta que todavía no pide ningún encargo de tu nivel: fama a la que empezará a hacer falta (0 = ya se usa)
    const early = (t) => { const ts = G.faults.filter((f) => f.tools.includes(t.id)).map((f) => f.tier), mn = ts.length ? Math.min.apply(null, ts) : 0; return mn > G.tierOf(s.rep) ? G.TIERS[mn - 1] : 0; };
    G.tools.forEach((t) => {
      const own = s.tools.includes(t.id);
      if (t.rescue && t === G.tools.find((x) => x.rescue)) h += '<h3>Herramientas de rescate</h3><p class="muted">Para los aparatos que llegan manoseados por el cliente o por otro taller: arreglan lo que otros estropearon y te dejan cobrar el recargo.</p>';
      const unlocks = G.faults.filter((f) => f.tools.includes(t.id)).map((f) => G.devices[f.dev].name).filter((v, i, a) => a.indexOf(v) === i).slice(0, 3);
      h += '<div class="row"><img alt="" src="' + A.toolIconURL(t.id) + '"><div class="txt"><b>' + esc(t.name) + '</b><span>' + esc(t.desc) +
        (!own && unlocks.length ? ' Para: ' + esc(unlocks.join(', ')) + '.' : '') +
        (!own && early(t) ? ' <i class="neg">Aún no te traen nada que la pida: llegará con fama ' + early(t) + '.</i>' : '') + '</span></div>' +
        (own ? '<button class="sbtn own" disabled>Tuya</button>' : buyBtn('buytool', t.id, t.price, s.money)) + '</div>';
    });
    h += consRows(false);
    h += '<h3>Equipamiento del taller</h3><p class="muted">No abre encargos nuevos, pero te hace el día más fácil.</p>';
    G.ups.forEach((u) => {
      h += '<div class="row"><div class="perk">' + u.ico + '</div><div class="txt"><b>' + esc(u.name) + '</b><span>' + esc(u.desc) + '</span></div>' +
        (G.hasUp(u.id) ? '<button class="sbtn own" disabled>Tuyo</button>' : buyBtn('buyup', u.id, u.price, s.money)) + '</div>';
    });
    h += '<h3>Decoración</h3><p class="muted">Se ve en el local y mejora el ambiente: cada pieza sube un punto la propina de los trabajos perfectos (ahora, ' + Math.round(G.tipRate(s) * 100) + ' %).</p>';
    G.decor.forEach((u) => {
      h += '<div class="row"><div class="perk">' + u.ico + '</div><div class="txt"><b>' + esc(u.name) + '</b><span>' + esc(u.desc) + '</span></div>' +
        (G.hasDecor(u.id) ? '<button class="sbtn own" disabled>Tuyo</button>' : buyBtn('buydecor', u.id, u.price, s.money)) + '</div>';
    });
    h += '<h3 id="perks">Mejoras con vídeo</h3>' + storeNote + (G.iap.owned() ? '<p class="muted">Incluidas con «Sin anuncios».</p>'
      : '<p class="muted">Se consiguen viendo vídeos cortos' + (G.ads.isSim() ? ' (en la versión web, una pausa de unos segundos)' : '') + (G.iap.available() ? ', o todas de golpe con «Sin anuncios»' : '') + '.</p>');
    G.perks.forEach((k) => {
      const own = G.hasPerk(k.id), n = (s.adProg || {})[k.id] || 0;
      h += '<div class="row"><div class="perk">▶</div><div class="txt"><b>' + esc(k.name) + '</b><span>' + esc(k.desc) + '</span></div>' +
        (own ? '<button class="sbtn own" disabled>Tuya</button>' : '<button class="sbtn vid" data-act="adperk" data-arg="' + k.id + '">▶ ' + n + '/' + k.ads + '</button>') + '</div>';
    });
    if (G.iap.available()) h += '<div class="row"><div class="perk">🚫</div><div class="txt"><b>Sin anuncios</b><span>Sin anuncios entre días, las tres mejoras ya y calmar clientes sin vídeo. Un solo pago.</span></div>' +
      (G.iap.owned() ? '<button class="sbtn own" disabled>Tuya</button>' : '<button class="sbtn" data-act="noads">' + esc(G.iap.price() || 'Ver') + '</button>') + '</div>';
    const stk = Object.keys(s.stock || {});
    if (stk.length) h += '<h3>Almacén de recambios</h3>' + stk.map((k) => { const a = k.split(':'), d = G.devices[a[0]]; return '<div class="sum"><span>' + esc(d.byId[a[1]].name) + ' <span class="muted">· ' + esc(d.name) + '</span></span><span>×' + s.stock[k] + '</span></div>'; }).join('');
    return h;
  }
  function goodsTab(s) {
    const T = G.tierOf(s.rep), lv = s.local || 0, n = G.goodsCount(s), cap = G.shelfCap(s), miss = s.missed || {};
    let h = '<p class="muted">Compra al por mayor y véndelo en el mostrador. Cada día entran compradores que no gastan turno de reparación y, tras un buen arreglo, puedes ofrecer algo que le pegue al cliente.</p>' +
      '<div class="sum"><span>Estantería</span><span' + (n >= cap ? ' class="neg"' : '') + '>' + n + ' / ' + cap + ' huecos</span></div>' +
      '<div class="sum"><span>Productos vendidos</span><span>' + (s.sold || 0) + '</span></div>';
    G.goods.forEach((g) => {
      const have = (s.goods || {})[g.id] || 0, noFame = g.tier > T, noLocal = (g.local || 0) > lv, lock = noFame || noLocal;
      h += '<div class="row' + (lock ? ' lock' : '') + '"><div class="perk good"><img alt="" src="' + A.goodURL(g) + '"></div><div class="txt"><b>' + esc(g.name) + (have ? ' <span class="pos">×' + have + '</span>' : '') + '</b><span>' +
        (lock ? (noLocal ? 'Necesita el local «' + esc(G.locals[g.local].name) + '».' : 'Te lo piden con fama ' + G.TIERS[g.tier - 1] + '.')
          : 'Te cuesta ' + G.eur(g.cost) + ' · lo vendes a ' + G.eur(g.price) + ' (ganas ' + G.eur(G.cents(g.price - g.cost)) + ').' + (miss[g.id] && !have ? ' Te lo han pedido ' + miss[g.id] + (miss[g.id] > 1 ? ' veces' : ' vez') + ' sin tenerlo.' : '') + (g.note ? ' ' + esc(g.note) : '')) + '</span></div>' +
        (lock ? '<button class="sbtn own" disabled>🔒</button>' : '<button class="sbtn" data-act="buygood" data-arg="' + g.id + '"' + (g.cost > s.money || n >= cap ? ' disabled' : '') + '>' + G.eur(g.cost) + '</button>') + '</div>';
    });
    return h;
  }
  function localTab(s) {
    const lv = s.local || 0, L = G.localOf(s), N = G.locals[lv + 1], R = G.rentFor(s), T = G.tierOf(s.rep);
    let h = '<h3>Tu local: ' + esc(L.name) + '</h3><p class="muted">' + esc(L.desc) + '</p>' +
      '<div class="sum"><span>Alquiler cada ' + G.RENT_DAYS + ' días</span><span>' + G.eur(R.base) + (R.fees ? ' + ' + G.eur(R.fees) + ' de servicios' : '') + '</span></div>' +
      '<div class="sum"><span>Clientes al día (con tu valoración)</span><span>' + G.dayCapFor(s) + '</span></div>' +
      '<div class="sum"><span>Compradores al día, como mucho</span><span>' + G.buyersCap(s) + '</span></div>';
    if (N) {
      const rentN = G.localRent(N), noFame = s.rep < N.fame;
      h += '<h3>Mudarte a: ' + esc(N.name) + '</h3><p>' + esc(N.desc) + '</p>' +
        '<div class="sum"><span>Traspaso (pago único)</span><span>' + G.eur(N.price) + '</span></div>' +
        '<div class="sum"><span>El alquiler pasa de ' + G.eur(R.base) + ' a</span><span class="neg">' + G.eur(rentN) + '</span></div>' +
        '<p class="muted">El alquiler se paga aunque el día vaya mal: si las reseñas bajan, entra menos gente y el local caro se te come la caja.</p>' +
        '<button class="big" data-act="movelocal"' + (noFame || N.price > s.money ? ' disabled' : '') + '>' + (noFame ? 'Necesitas fama ' + N.fame : 'Mudarme · ' + G.eur(N.price)) + '</button>';
    } else {
      const bp = G.branchPrice(s), nb = s.branches || 0;
      h += '<p class="pos">Ya tienes el mejor local de la ciudad.</p><h3>Sucursales</h3><p>Abre talleres con tu nombre en otros barrios. Cada sucursal deja ' + G.eur(G.BRANCH.income) + ' limpios al día; cada una cuesta más que la anterior.</p>' +
        '<div class="sum"><span>Sucursales abiertas</span><span>' + nb + (nb ? ' · +' + G.eur(G.branchIncome(s)) + ' al día' : '') + '</span></div>' +
        '<button class="big" data-act="branch"' + (bp > s.money ? ' disabled' : '') + '>Abrir sucursal · ' + G.eur(bp) + '</button>';
    }
    h += '<h3>Servicios</h3><p class="muted">Se contratan una vez y suman una cuota a cada alquiler. Puedes darlos de baja cuando quieras (sin devolución).</p>';
    G.services.forEach((v) => {
      const on = G.hasSvc(v.id, s), lock = v.local > lv;
      h += '<div class="row' + (lock ? ' lock' : '') + '"><div class="txt"><b>' + esc(v.name) + (on ? ' <span class="pos">· activo</span>' : '') + '</b><span>' + esc(v.desc) + ' Cuota: ' + G.eur(v.fee) + ' por alquiler.' + (on && v.id === 'helper' ? ' <i class="pos">' + esc(helperLine(s)) + '</i>' : '') + (lock ? ' Necesita «' + esc(G.locals[v.local].name) + '».' : '') + '</span></div>' +
        (lock ? '<button class="sbtn own" disabled>🔒</button>' : on ? '<button class="sbtn own" data-act="svc" data-arg="' + v.id + '">' + (svcAsk === v.id ? '¿Seguro?' : 'Baja') + '</button>' : buyBtn('svc', v.id, v.price, s.money)) + '</div>';
    });
    return h;
  }
  function goalsTab(s) {
    const open = G.goalsOpen(s);
    let h = '<p class="muted">Metas a largo plazo. Al cumplirlas, cobra el premio. Conseguidos: ' + G.goalsDone(s) + ' de ' + G.goals.length + '.</p>';
    open.sort((a, b) => (b.get(s) >= b.max) - (a.get(s) >= a.max)).forEach((g) => {
      const v = Math.min(g.max, g.get(s)), done = v >= g.max;
      h += '<div class="row"><div class="txt"><b>' + esc(g.name) + '</b><span>' + esc(g.desc) + '</span><div class="bar"><i style="width:' + Math.round((v / g.max) * 100) + '%"></i></div><span>' + v + ' / ' + g.max + '</span></div>' +
        (done ? '<button class="sbtn" data-act="claim" data-arg="' + g.id + '">Cobrar ' + g.reward + ' €</button>' : '<button class="sbtn own" disabled>' + g.reward + ' €</button>') + '</div>';
    });
    if (!open.length) h += '<p class="pos">Has completado todos los objetivos. El taller es tuyo.</p>';
    return h;
  }
  const again = () => stay(() => { const b = sheetBack; storeSheet(); sheetBack = b; });
  ACT.store = () => { svcAsk = ''; storeSheet(); };
  ACT.stab = (t) => { const b = sheetBack; svcAsk = ''; storeSheet(t); sheetBack = b; };
  ACT.buydecor = (id) => { const s = st(), u = G.decorById(id); if (!u || G.hasDecor(id) || s.money < u.price) return; s.money = G.cents(s.money - u.price); s.decor = (s.decor || []).concat([id]); G.sfx('buy'); G.saveState(); G.cloud.touch(); hud(); storeNote = '¡' + u.name + ', ya en el local!'; storeSheet(); };
  ACT.branch = () => { const s = st(), p = G.branchPrice(s); if ((s.local || 0) < G.BRANCH.local || s.money < p) return; s.money = G.cents(s.money - p); s.branches = (s.branches || 0) + 1; G.sfx('buy'); G.saveState(); G.cloud.touch(); hud(); storeNote = 'Sucursal n.º ' + s.branches + ' abierta: +' + G.eur(G.BRANCH.income) + ' cada día.'; storeSheet(); };
  ACT.buyup = (id) => { const s = st(), u = G.upById(id); if (!u || G.hasUp(id) || s.money < u.price) return; s.money = G.cents(s.money - u.price); s.ups = (s.ups || []).concat([id]); G.saveState(); G.sfx('buy'); hud(); again(); };
  ACT.buygood = (id) => {
    const s = st(), g = G.goodById(id); if (!g || s.money < g.cost || G.goodsCount(s) >= G.shelfCap(s)) return;
    s.money = G.cents(s.money - g.cost); s.goods = s.goods || {}; s.goods[id] = (s.goods[id] || 0) + 1; TU.mark('good'); G.saveState(); G.sfx('buy'); hud(); again(); buyerBtns();
  };
  // fungibles: en la Tienda se pagan de la caja; desde el banco es un pedido urgente, más caro, que se descuenta del encargo
  ACT.buycons = (id) => {
    const s = st(), c = G.consById(id); if (!c || !G.consOwned(c, s) || s.money < c.price || G.consFull(id, s)) return;
    s.money = G.cents(s.money - c.price); G.consAdd(id, s); G.saveState(); G.sfx('buy'); hud(); again();
  };
  const rushPrice = (c) => G.cents(c.price * G.RUSH_CONS);
  ACT.rushcons = (id) => {
    const s = st(), c = G.consById(id), job = B.job; if (!c || !job || G.consFull(id, s)) return;
    job.rushCons(id, c.uses, rushPrice(c)); G.consAdd(id, s); G.saveState(); closeSheet(); renderToolbar(); refreshGuide();
    G.sfx('buy'); toast('Pedido urgente: ' + c.name + ' (' + G.eur(rushPrice(c)) + '). En la Tienda cuesta ' + G.eur(c.price) + '.');
  };
  function consRows(rush) {
    const s = st(), own = G.cons.filter((c) => G.consOwned(c, s)); if (!own.length) return '';
    let h = '<h3>Fungibles</h3><p class="muted">' + (rush ? 'Pedido urgente: llega al momento, cuesta un ' + Math.round((G.RUSH_CONS - 1) * 100) + ' % más que en la Tienda y se descuenta de este encargo.'
      : 'Lo que se gasta al trabajar. Repón aquí: si te quedas sin ello a mitad de un encargo, el pedido urgente sale un ' + Math.round((G.RUSH_CONS - 1) * 100) + ' % más caro.') + '</p>';
    own.forEach((c) => {
      const left = G.consLeft(c.id, s), full = G.consFull(c.id, s), price = rush ? rushPrice(c) : c.price;
      h += '<div class="row"><div class="perk">' + c.ico + '</div><div class="txt"><b>' + esc(c.name) + ' <span class="' + (left <= 2 ? 'neg' : 'pos') + '">· ' + left + '</span></b><span>' + esc(c.desc) + ' Envase: ' + c.uses + ' ' + c.unit + '.</span></div>' +
        (full ? '<button class="sbtn own" disabled>Lleno</button>' : '<button class="sbtn" data-act="' + (rush ? 'rushcons' : 'buycons') + '" data-arg="' + c.id + '"' + (!rush && price > s.money ? ' disabled' : '') + '>' + G.eur(price) + '</button>') + '</div>';
    });
    return h;
  }
  ACT.movelocal = () => {
    const s = st(), N = G.locals[(s.local || 0) + 1]; if (!N || s.rep < N.fame || s.money < N.price) return;
    s.money = G.cents(s.money - N.price); s.local = (s.local || 0) + 1; s.dayCap = Math.max(s.dayCap || 4, G.dayCapFor(s)); G.saveState(); G.sfx('ok'); hud(); G.cloud.touch(); again();
  };
  ACT.svc = (id) => {
    const s = st(), v = G.svcById(id); if (!v || v.local > (s.local || 0)) return;
    if (G.hasSvc(id, s)) { if (svcAsk !== id) { svcAsk = id; return again(); } s.svc = s.svc.filter((x) => x !== id); } // la baja pide un segundo toque
    else { if (s.money < v.price) return; s.money = G.cents(s.money - v.price); s.svc = (s.svc || []).concat([id]); if (id === 'pickup') s.dayCap = Math.max(s.dayCap || 4, G.dayCapFor(s)); G.sfx('buy');
      if (id === 'helper') { svcAsk = ''; s.helperTold = 1; G.saveState(); hud(); if (C.cust && C.phase === 'accepted') acceptBtns(); return helperInfo(true, () => storeSheet('local')); } }
    svcAsk = ''; G.saveState(); hud(); again();
  };
  ACT.claim = (id) => {
    const s = st(), g = G.goals.find((x) => x.id === id); if (!g || (s.claimed || []).includes(id) || g.get(s) < g.max) return;
    s.claimed = (s.claimed || []).concat([id]); s.money = G.cents(s.money + g.reward); G.saveState(); G.sfx('ok'); hud(); G.cloud.touch(); again();
  };
  let adBusy = false;
  ACT.adperk = (id) => {
    if (adBusy) return; adBusy = true; const b = sheetBack;
    G.ads.showRewarded('perk_' + id).then((ok) => {
      adBusy = false;
      let done = false;
      if (ok) { done = G.perkProgress(id); G.sfx(done ? 'ok' : 'coin'); G.cloud.touch(); } else G.sfx('err');
      storeNote = !ok ? '<p class="neg">Sin recompensa: el vídeo no se ha visto entero o no hay anuncios ahora mismo.</p>' : done ? '<p class="pos">¡Conseguido: ' + esc(G.perkById(id).name) + '!</p>' : '<p class="pos">Vídeo visto. Te falta poco.</p>';
      storeSheet('tools'); sheetBack = b;
    });
  };
  ACT.close = () => closeSheet();
  ACT.buytool = (id) => {
    const s = st(), t = G.toolById(id); if (!t || s.tools.includes(id) || s.money < t.price) return;
    s.money = G.cents(s.money - t.price); s.tools = G.tools.map((x) => x.id).filter((x) => s.tools.includes(x) || x === id);
    G.saveState(); G.sfx('buy'); hud(); again();
  };
  // Medidas reales de la pantalla: sirven para diagnosticar recortes en un móvil concreto sin adivinar.
  function screenInfo() {
    const pr = document.createElement('div');
    pr.style.cssText = 'position:fixed;visibility:hidden;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)';
    document.body.appendChild(pr); const cs = getComputedStyle(pr), top = parseFloat(cs.paddingTop) || 0, bot = parseFloat(cs.paddingBottom) || 0; pr.remove();
    const mode = G.ads.isNative() ? 'app' : (navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches)) ? 'icono' : 'navegador';
    const app = $('#app').getBoundingClientRect(), vv = window.visualViewport;
    return 'Pantalla ' + screen.width + '×' + screen.height + ' · ventana ' + window.innerWidth + '×' + window.innerHeight + (vv ? ' (' + Math.round(vv.height) + ')' : '') +
      ' · juego ' + Math.round(app.height) + ' · márgenes ' + Math.round(top) + '/' + Math.round(bot) + ' · ' + mode;
  }
  function menuSheet() {
    const s = st();
    sheet('<h2>Fix It Now</h2><p class="muted">Reparaciones completadas: ' + s.done + ' · Perfectas: ' + s.perfect + ' · Herramientas: ' + s.tools.length + '/' + G.tools.length + '</p>' +
      '<button class="big alt" data-act="manuals">Manuales de taller</button>' +
      '<button class="big alt" data-act="tut">Primeros días: ' + (TU.on() ? TU.total() + ' / ' + TU.all() : 'desactivado') + '</button>' +
      '<button class="big alt" data-act="stab" data-arg="goals">Objetivos: ' + G.goalsDone(s) + ' / ' + G.goals.length + '</button>' +
      '<button class="big alt" data-act="sound">Sonido: ' + (s.sound ? 'activado' : 'silenciado') + '</button>' +
      (G.native.canFeel() ? '<button class="big alt" data-act="haptic">Vibración: ' + (s.haptic === false ? 'desactivada' : 'activada') + '</button>' : '') +
      '<button class="big alt" data-act="account">' + (G.cloud.user ? 'Cuenta: ' + esc(G.cloud.user) : 'Guardar en la nube (iniciar sesión)') + '</button>' +
      '<button class="big alt" data-act="howto">Cómo se juega</button>' +
      (G.iap.available() ? '<button class="big alt" data-act="noads">' + (G.iap.owned() ? 'Sin anuncios: comprada' : 'Quitar anuncios') + '</button>' : '') +
      '<button class="big alt" data-act="legal">Privacidad y ayuda</button>' +
      '<button class="big danger" data-act="reset">Borrar partida</button><button class="big" data-act="close">Volver</button>' +
      '<p class="muted ver" data-act="screen">Fix It Now ' + esc(G.config.version || '') + '</p>');
    $('#sheet').dataset.dismiss = '1';
  }
  ACT.menu = () => menuSheet();
  // datos de pantalla para diagnosticar recortes: solo salen si se toca el número de versión
  // (se llama «screen»: «diag» es el botón «Abrir y diagnosticar primero» del presupuesto)
  ACT.screen = (a, el) => { el.textContent = 'Fix It Now ' + (G.config.version || '') + ' · ' + screenInfo(); };
  /* ---------- privacidad y ayuda: enlaces públicos que piden las tiendas ---------- */
  const webPage = (k) => esc(G.config.apiBase + G.config.pages[k]);
  const extLink = (k, label, cls) => '<a class="' + (cls || 'big alt') + '" href="' + webPage(k) + '" target="_blank" rel="noopener">' + label + '</a>';
  function legalSheet() {
    sheet('<h2>Privacidad y ayuda</h2>' +
      '<p class="muted">Tu partida se guarda en este dispositivo y no sale de él. Solo si creas una cuenta para seguirla en otro, guardamos en nuestro servidor tu apodo, tu contraseña protegida (ni nosotros podemos leerla) y la partida. No pedimos correo, nombre ni teléfono.' +
      (G.ads.isNative() ? ' Los anuncios los sirve Google AdMob: los vídeos con recompensa solo se ven cuando tú los pides y, desde el tercer día, puede salir uno al pasar de un día al siguiente (se quitan con la compra «Sin anuncios»).' : '') + '</p>' +
      extLink('privacy', 'Política de privacidad') + extLink('support', 'Ayuda y contacto') +
      (G.ads.isNative() ? '<button class="big alt" data-act="adprivacy">Privacidad de los anuncios</button>' : '') +
      (G.iap.available() ? '<button class="big alt" data-act="noadsrestore">Restaurar compras</button>' : '') +
      '<button class="big alt" data-act="account">' + (G.cloud.user ? 'Tu cuenta: guardar o borrar tus datos' : 'Cuenta en la nube') + '</button>' +
      '<button class="big" data-act="menu">Volver</button>');
    $('#sheet').dataset.dismiss = '1';
  }
  ACT.legal = () => legalSheet();
  /* ---------- cuenta: partida en la nube ---------- */
  const when = (t) => (t ? new Date(t).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'todavía no');
  function accountSheet(msg, bad) {
    const u = G.cloud.user, note = msg ? '<p class="' + (bad ? 'neg' : 'pos') + '">' + esc(msg) + '</p>' : '';
    if (u) {
      sheet('<h2>Tu cuenta</h2><p>Has entrado como <b>' + esc(u) + '</b>.</p><p class="muted">Última subida: ' + when(G.cloud.lastSync) + '. La partida se sube sola al terminar cada encargo.</p>' + note +
        (acctFrom === 'intro' ? '<button class="big" data-act="start">Abrir el taller</button><button class="big alt" data-act="logout">Cerrar sesión</button>'
          : '<button class="big" data-act="cloudsave">Guardar ahora</button><button class="big alt" data-act="logout">Cerrar sesión</button><button class="big alt" data-act="menu">Volver</button>') +
        '<h3>Borrar la cuenta</h3><p class="muted">Elimina del servidor tu apodo y la partida guardada. La partida de este dispositivo no se toca.</p>' +
        '<input class="field" id="acPass" type="password" placeholder="Tu contraseña, para confirmar" autocomplete="current-password" maxlength="64">' +
        '<button class="big danger" data-act="delaccount">Borrar mi cuenta</button>');
    } else {
      sheet('<h2>Guardar en la nube</h2><p class="muted">Crea una cuenta con un apodo y una contraseña para seguir tu partida en otro dispositivo. No pedimos correo: si olvidas la contraseña no se puede recuperar.</p>' + note +
        '<input class="field" id="acUser" placeholder="Apodo" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="20">' +
        '<input class="field" id="acPass" type="password" placeholder="Contraseña (mínimo 6)" autocomplete="current-password" maxlength="64">' +
        '<button class="big" data-act="login">Entrar</button><button class="big alt" data-act="register">Crear cuenta nueva</button>' +
        (acctFrom === 'intro' ? '<button class="big alt" data-act="intro">Volver</button>' : '<button class="big alt" data-act="menu">Volver</button>') +
        '<p class="muted fine">Al crear la cuenta aceptas la ' + extLink('privacy', 'política de privacidad', 'lnk') + '. Puedes borrarla cuando quieras desde aquí o desde ' + extLink('remove', 'la web', 'lnk') + '.</p>');
    }
    $('#sheet').dataset.dismiss = '1'; if ($('#acUser')) $('#acUser').value = lastUser;
  }
  let lastUser = '', acctFrom = null;
  const creds = () => { const c = { u: ($('#acUser') || {}).value || '', p: ($('#acPass') || {}).value || '' }; lastUser = c.u.trim(); return c; };
  const busy = () => { $('#sheet').querySelectorAll('button').forEach((b) => { b.disabled = true; }); };
  ACT.account = () => { acctFrom = null; accountSheet(); };
  ACT.register = () => { const c = creds(); busy(); G.cloud.register(c.u.trim(), c.p).then((r) => accountSheet(r.ok ? 'Cuenta creada. Tu partida ya está en la nube.' : G.cloud.ERR[r.error] || G.cloud.ERR.server, !r.ok)); };
  let cloudSave = null;
  ACT.login = () => {
    const c = creds(); busy();
    G.cloud.login(c.u.trim(), c.p).then((r) => {
      if (!r.ok) return accountSheet(G.cloud.ERR[r.error] || G.cloud.ERR.server, true);
      cloudSave = r.save; const me = st();
      if (!cloudSave) return ACT.cloudsave();
      if (me.served === 0 && me.done === 0) return ACT.cloudload(); // aquí aún no se ha jugado: elegir solo serviría para perder la partida buena
      sheet('<h2>Hola, ' + esc(r.user) + '</h2><p>Hay dos partidas. ¿Con cuál sigues?</p>' +
        '<div class="sum"><span>En la nube</span><span>Día ' + (cloudSave.day | 0) + ' · ' + G.eur(Number(cloudSave.money) || 0) + ' · ' + ((cloudSave.tools || []).length) + ' herr.</span></div>' +
        '<div class="sum"><span>En este dispositivo</span><span>Día ' + me.day + ' · ' + G.eur(me.money) + ' · ' + me.tools.length + ' herr.</span></div>' +
        '<button class="big" data-act="cloudload">Seguir con la de la nube</button><button class="big alt" data-act="cloudsave">Quedarme con la de este dispositivo</button>');
    });
  };
  ACT.cloudload = () => {
    if (!cloudSave) return; G.cloud.adopt(cloudSave); cloudSave = null; acctFrom = null; sheetBack = null; closeSheet();
    if (scene === 'bench') { scene = 'counter'; $('#benchUI').classList.add('hidden'); $('#counterUI').classList.remove('hidden'); $('#hud').classList.remove('hidden'); }
    C.cust = null; C.phase = 'idle'; bubble('', ''); btns([]); hud(); nextOrDay();
  };
  ACT.cloudsave = () => { busy(); G.cloud.push().then((r) => accountSheet(r.ok ? 'Partida guardada en la nube.' : G.cloud.ERR[r.error] || G.cloud.ERR.server, !r.ok)); };
  ACT.delaccount = () => { const c = creds(); busy(); G.cloud.remove(c.p).then((r) => accountSheet(r.ok ? 'Cuenta borrada del servidor.' : G.cloud.ERR[r.error] || G.cloud.ERR.server, !r.ok)); };
  ACT.adprivacy = () => { G.ads.privacy(); };
  ACT.logout = () => { G.cloud.logout(); accountSheet('Sesión cerrada. La partida sigue en este dispositivo.'); };
  ACT.sound = () => { st().sound = !st().sound; G.saveState(); stay(menuSheet); };
  ACT.haptic = () => { st().haptic = st().haptic === false; G.saveState(); stay(menuSheet); if (st().haptic) G.native.feel('pop'); };
  ACT.reset = () => sheet('<h2>¿Borrar la partida?</h2><p>Perderás el dinero, las herramientas, la fama y las reseñas.</p><button class="big danger" data-act="reset2">Sí, empezar de cero</button><button class="big alt" data-act="menu">Cancelar</button>');
  ACT.reset2 = () => { G.resetState(); G.applyPerks(); sheetBack = null; closeSheet(); if (scene === 'bench') { scene = 'counter'; $('#benchUI').classList.add('hidden'); $('#counterUI').classList.remove('hidden'); $('#hud').classList.remove('hidden'); } hud(); C.cust = null; introSheet(); };
  const HOWTO = '<ul class="how"><li><b>Mostrador:</b> escucha al cliente, examina el aparato y da un presupuesto.</li>' +
    '<li><b>Taller:</b> elige una herramienta abajo y toca la pieza. Los tornillos y las soldaduras se hacen manteniendo pulsado.</li>' +
    '<li><b>Bandeja:</b> arriba queda lo que retiras, cada pieza en su hueco con sus tornillos y numerada por orden. Tócala para volver a montarla: se monta al revés de como salió.</li>' +
    '<li><b>Diagnóstico:</b> mira, mide con el multímetro y usa la lupa. Pide solo el recambio que haga falta: lo pagas tú.</li>' +
    '<li><b>Manual:</b> el libro del taller explica cada aparato por dentro y cada avería, paso a paso. Consultarlo es gratis.</li>' +
    '<li><b>Aparatos mojados:</b> la corrosión solo sale en la cubeta de ultrasonidos, y la cubeta no cabe dentro del aparato: saca la placa entera, báñala y vuelve a montarla.</li>' +
    '<li><b>Entrega:</b> prueba, cierra con todos sus tornillos y entrega. Sin errores ni pistas, hay propina.</li>' +
    '<li><b>Cobro:</b> cuenta los billetes antes de cobrar; hay quien paga de menos y quien pide que le fíes.</li>' +
    '<li><b>Sorpresas:</b> a veces hay una segunda avería que nadie mencionó. Si la encuentras, avisa al cliente y cobra más… o cállatela y arriésgate.</li>' +
    '<li><b>Fungibles:</b> el alcohol, el estaño, la pasta de soldar y el líquido de la cubeta se gastan. Repón en la Tienda: pedirlos a mitad de un encargo sale un 50 % más caro.</li>' +
    '<li><b>Tienda:</b> compra productos y véndelos a quien entra a comprar; múdate a un local mejor (más alquiler, más gente) y contrata servicios.</li>' +
    '<li><b>Negocio:</b> la fama atrae aparatos más caros y las reseñas ★, más clientes al día. Si entregas una chapuza, volverá en garantía.</li></ul>';
  ACT.howto = () => { sheet('<h2>Cómo se juega</h2>' + HOWTO + '<button class="big" data-act="close">Entendido</button>'); $('#sheet').dataset.dismiss = '1'; };
  function introSheet() {
    sheet('<div class="hero"><div class="logo">FIX IT NOW</div><div class="tagline">Tu taller de reparaciones</div></div>' +
      '<p>Acabas de abrir un pequeño taller con un destornillador y muchas ganas. Empieza por lo sencillo, compra herramientas y llega a reparar placas base a nivel de componente.</p>' +
      (TU.on() ? '<h3>Tus primeros días</h3><p class="muted">Cada mañana, una lección corta: tres tareas y un pequeño premio. La de hoy:</p>' + lessonHTML(0, true) + '<p class="pos">' + esc(G.lessons[0].extra) + '</p>' : HOWTO) +
      (G.cloud.user ? '' : '<h3>¿Tienes cuenta?</h3><p class="muted">Si ya jugabas en otro dispositivo, entra y sigues tu partida. Si no, puedes crearla ahora o más tarde desde el menú.</p>' +
        '<button class="big alt" data-act="introacct">Iniciar sesión o crear cuenta</button>') +
      '<button class="big" data-act="start">Abrir el taller</button>');
  }
  ACT.intro = () => { acctFrom = null; introSheet(); };
  // cuenta abierta desde la portada: «Volver» regresa a la portada y, con sesión, se abre el taller desde ahí
  ACT.introacct = () => { acctFrom = 'intro'; accountSheet(); };
  ACT.start = () => { acctFrom = null; sheetBack = null; closeSheet(); startCustomer(); };

  /* ================= manual de taller: un libro por aparato, por páginas =================
     1 por dentro · 2 abrir y desmontar · 3 síntomas · 4… una página por avería. El contenido lo da guide.js. */
  const GD = G.guide, MAN = { id: null, page: 0, ctx: null, back: null };
  const BASICS = [{ k: 'method', t: 'El método' }, { k: 'tools', t: 'Herramientas' }, { k: 'words', t: 'Vocabulario' }];
  // con la placa base o la gráfica dentro (PC de sobremesa), cada una tiene su página «por dentro» tras las del aparato
  const inner = (id) => { const d = G.devices[id], vs = d && d.views; return vs ? Object.keys(vs).filter((v) => vs[v].host).map((v) => ({ k: 'inside', v, open: true, t: vs[v].tab + ' por dentro' })) : []; };
  const manPages = (id) => (id === 'basics' ? BASICS : [{ k: 'inside', t: 'Por dentro' }, { k: 'open', t: 'Abrir y desmontar' }].concat(inner(id), [{ k: 'sym', t: 'Síntomas' }], GD.faults(id).map((f) => ({ k: 'fault', f, t: GD.title(f) }))));
  const pageOf = (id, fid) => manPages(id).findIndex((p) => p.f && p.f.id === fid);
  const symPage = (id) => manPages(id).findIndex((p) => p.k === 'sym');
  // el aparato abierto y sano, con las piezas iguales agrupadas bajo un mismo número (vid: la placa o la gráfica, fuera del PC)
  function manLegend(dev, vid) {
    const vd = dev.views ? dev.views[vid || dev.id] : dev, f0 = G.faults.find((f) => f.dev === dev.id && (f.view || '') === (vid || '')) || G.faults.find((f) => f.dev === dev.id);
    const job = new G.Job(f0, { rnd: () => 0 }), order = { board: 0, module: 1, plug: 2 }, groups = [];
    dev.parts.forEach((p) => { const t = job.st[p.id]; t.faulty = false; t.dirty = false; if (t.pads) t.pads = t.pads.map(() => 'ok'); if (p.kind === 'cover') t.on = false; });
    if (vd.host) { job.st[vd.host].on = false; job.view = vd.id; }
    vd.parts.filter((p) => order[p.kind] != null).sort((a, b) => order[a.kind] - order[b.kind] || partCenter(a)[1] - partCenter(b)[1] || partCenter(a)[0] - partCenter(b)[0]).forEach((p) => {
      const desc = GD.part(dev, p); let g = groups.find((x) => x.desc === desc && x.kind === p.kind);
      if (!g) groups.push(g = { desc, kind: p.kind, parts: [] });
      g.parts.push(p);
    });
    groups.forEach((g, i) => {
      g.n = i + 1; g.name = g.parts[0].name;
      if (g.parts.length > 1) { const nm = g.parts.map((p) => p.name); let k = 0; while (nm.every((x) => x[k] && x[k] === nm[0][k])) k++; g.name = nm[0].slice(0, k).replace(/\s+[A-Z]?$/, '').trim() + ' (×' + nm.length + ')'; }
      g.hidden = g.parts.every((p) => !job.visible(p.id));
    });
    return { job, groups, vd };
  }
  function manPicture(dev0, L) {
    const el = $('#manCv'), dev = L.vd; if (!el) return;
    const pad = 26, k = 2, sc = Math.min(($('#sheet').clientWidth - 32) / (dev.w + pad * 2), 380 / (dev.h + pad * 2));
    el.width = Math.round((dev.w + pad * 2) * sc * k); el.height = Math.round((dev.h + pad * 2) * sc * k);
    el.style.width = Math.round(el.width / k) + 'px'; el.style.height = Math.round(el.height / k) + 'px';
    const c = el.getContext('2d'); c.setTransform(sc * k, 0, 0, sc * k, pad * sc * k, pad * sc * k);
    try { drawDevice(c, dev, L.job, { fine: 0, wall: false, powered: false, on: (id) => L.job.on(id) }); } catch (e) { /* la lámina es un extra */ }
    const R = 11 / sc, pts = [];
    L.groups.forEach((g) => g.parts.forEach((p) => {
      if (!L.job.visible(p.id)) return;
      const q = partCenter(p), sh = p.shape, half = sh.r != null ? sh.r : sh.rx != null ? Math.min(sh.rx, sh.ry) : Math.min(sh.w, sh.h) / 2, a = { n: g.n, x: q[0], y: q[1], x0: q[0], y0: q[1] };
      if (half < R * 1.3) { // pieza pequeña: el número va al lado, para no taparla
        const dx = a.x - dev.w / 2, dy = a.y - dev.h / 2, d = Math.hypot(dx, dy) || 1; a.x += (dx / d) * (half + R * 1.25); a.y += (dy / d) * (half + R * 1.25);
      }
      pts.push(a);
    }));
    for (let it = 0; it < 40; it++) for (let i = 0; i < pts.length; i++) { // los números que se pisan se apartan
      const a = pts[i];
      for (let j = 0; j < i; j++) { const b = pts[j], dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy), min = R * 2.15; if (d < min) { const ux = d ? dx / d : 1, uy = d ? dy / d : 0, m = (min - d) / 2; a.x += ux * m; a.y += uy * m; b.x -= ux * m; b.y -= uy * m; } }
      a.x = G.clamp(a.x, R - pad * 0.6, dev.w - R + pad * 0.6); a.y = G.clamp(a.y, R - pad * 0.6, dev.h - R + pad * 0.6);
    }
    c.lineWidth = 2 / sc; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 ' + (R * 1.25) + 'px -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
    pts.forEach((a) => { if (Math.hypot(a.x - a.x0, a.y - a.y0) > R * 0.7) { c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(a.x0, a.y0); c.lineTo(a.x, a.y); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(a.x0, a.y0, 3 / sc, 0, TAU); c.fill(); } });
    pts.forEach((a) => { c.fillStyle = '#f0a23b'; c.strokeStyle = '#1b1205'; c.beginPath(); c.arc(a.x, a.y, R, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#2b1a05'; c.fillText(String(a.n), a.x, a.y + R * 0.06); });
  }
  function pageInside(dev, L) {
    const cv = GD.covers(L.vd), out = L.vd.host ? 'Fuera del PC' + (cv.length ? ' y con ' : '') : cv.length ? 'Con ' : '';
    let h = '<p>' + esc(GD.intro(L.vd)) + '</p><canvas id="manCv" class="manpic"></canvas><p class="muted" style="text-align:center">' + (out ? out + cv.map((p) => '«' + esc(p.name) + '»').join(' y ') + (cv.length ? ' fuera' : '') : 'Tal cual llega al taller') + '. Cada número es una pieza de la lista.</p><h3>Qué es cada cosa</h3>';
    L.groups.forEach((g) => {
      const p = g.parts[0], over = g.hidden ? p.under.map((u) => dev.byId[u]).filter((u) => u.kind !== 'cover' && u.id !== L.vd.host)[0] : null;
      h += '<div class="mpart"><i>' + g.n + '</i><div><b>' + esc(g.name) + (p.price != null ? ' <small>recambio ' + G.eur(p.price) + '</small>' : '') + '</b><span>' + esc(g.desc) + (over ? ' En la lámina no se ve: está debajo de «' + esc(over.name) + '».' : '') + '</span></div></div>';
    });
    return h;
  }
  function pageOpen(dev, L) {
    const covers = GD.covers(L.vd);
    let h = '<h3>' + (L.vd.host ? 'Qué se quita primero' : 'Cómo se abre') + '</h3><ol class="msteps">' + covers.map((p) => { const held = GD.heldBy(dev, p); return '<li><b>' + esc(p.name) + '.</b> ' + (held.length ? 'La sujetan ' + esc(held.join(', ')) + '. Después sale' : 'No lleva tornillos: sale') + ' con: ' + esc(GD.toolList(p.tool)) + '.</li>'; }).join('') + '</ol>' +
      '<p class="muted">Si tiras de una tapa con algún tornillo puesto, la marcas: una estrella menos.</p><h3>Qué sujeta cada pieza</h3>';
    L.groups.filter((g) => g.kind === 'module' || (g.kind === 'board' && !g.parts[0].fixed)).forEach((g) => {
      const p = g.parts[0], held = GD.heldBy(dev, p);
      h += '<div class="row"><div class="txt"><b>' + esc(g.name) + '</b><span>' + (held.length ? 'La sujetan: ' + esc(held.join(' · ')) : 'No la sujeta nada') + '. Se retira con: ' + esc(GD.toolList(p.tool)) + '.' + (p.nest ? ' Sale entera de la caja y se repara fuera, sobre la alfombrilla: para volver a meterla, antes tiene que quedar montada del todo.' : p.kind === 'board' ? ' Solo hay que sacarla si está mojada, para bañarla en la cubeta.' : '') + '</span></div></div>';
    });
    return h + '<p class="muted">Para montar, el orden inverso: la pieza, su conector, sus tornillos y, al final, la tapa.</p>';
  }
  function pageSym(dev) {
    const fs = GD.faults(dev.id), sym = MAN.ctx && MAN.ctx.dev === dev.id ? MAN.ctx.sym : null, hit = sym ? GD.suspects(dev.id, sym).map((f) => f.id) : [], seen = {};
    let h = '<p class="muted">Busca lo que cuenta el cliente y toca la avería para ver cómo se confirma y cómo se repara.</p>';
    if (hit.length) h += '<div class="coach">Tu cliente dice: «' + esc(sym) + '». ' + (hit.length > 1 ? 'Encajan ' + hit.length + ' averías (en verde): hay que mirar o medir para saber cuál es.' : 'Solo encaja una avería (en verde).') + '</div>';
    const row = (f) => '<button class="mrow' + (hit.includes(f.id) ? ' hit' : '') + '" data-act="manfault" data-arg="' + f.id + '"><div><b>«' + esc(f.sym) + '»</b><span>' + esc(GD.title(f)) + ' · ' + GD.fixName(f).toLowerCase() + ' · ' + GD.howSeen(f) + '</span></div><i>pág. ' + (pageOf(dev.id, f.id) + 1) + ' ›</i></button>';
    // primero lo que encaja con el cliente; las averías que se confunden entre sí van en el mismo recuadro
    fs.slice().sort((a, b) => hit.includes(b.id) - hit.includes(a.id)).forEach((f) => {
      if (seen[f.id]) return;
      const grp = f.grp ? fs.filter((x) => x.grp === f.grp) : [f]; grp.forEach((x) => { seen[x.id] = 1; });
      h += grp.length > 1 ? '<div class="mgrp"><small>Se confunden: a veces el cliente describe una y por dentro es la otra</small>' + grp.map(row).join('') + '</div>' : row(f);
    });
    return h;
  }
  function pageFault(dev, f) {
    const ids = [].concat(f.part), cost = G.partCost(f), twins = f.grp ? G.faults.filter((x) => x.grp === f.grp && x.id !== f.id) : [], cons = f.tools.map((t) => G.consOfTool(t)).filter(Boolean);
    return '<h2>' + esc(GD.title(f)) + '</h2><p class="muted">' + GD.fixName(f) + ' · precio justo ' + f.price + ' € · ' + (cost ? 'recambio ' + G.eur(cost) : 'sin recambio') + '</p>' +
      '<h3>Lo que cuenta el cliente</h3><p>«' + esc(f.sym) + '»</p><h3>Qué está pasando</h3><p>' + esc(GD.why(f)) + '</p>' +
      '<h3>Cómo confirmarlo</h3><ul class="how">' + GD.checks(f).map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
      (twins.length ? '<p class="muted">No lo confundas con ' + twins.map((x) => '<button class="mlink" data-act="manfault" data-arg="' + x.id + '">' + esc(GD.title(x)) + ' (pág. ' + (pageOf(dev.id, x.id) + 1) + ')</button>').join(' ni con ') + ': el cliente lo cuenta casi igual.</p>' : '') +
      '<h3>Herramientas</h3><div class="tags"><span class="tag">✓ Manos</span>' + f.tools.map((t) => '<span class="tag' + (st().tools.includes(t) ? '">✓ ' : ' no">✗ ') + esc(G.toolById(t).name) + '</span>').join('') + '</div>' +
      (cons.length ? '<p class="muted">Gasta fungibles: ' + cons.map((c) => esc(c.name.toLowerCase())).join(', ') + '.</p>' : '') +
      '<h3>Reparación paso a paso</h3>' + (ids.length > 1 ? '<p class="muted">Ejemplo con «' + esc(dev.byId[ids[0]].name) + '». Si la averiada es otra, los pasos son los mismos sobre ella.</p>' : '') +
      '<ol class="msteps">' + GD.steps(f).map((x) => '<li>' + esc(x) + '</li>').join('') + '</ol>' +
      '<h3>Las cuentas</h3><div class="sum"><span>Precio justo</span><span>' + f.price + ' €</span></div><div class="sum"><span>Recambio</span><span class="' + (cost ? 'neg">−' + G.eur(cost) : 'muted">no lleva') + '</span></div>' +
      '<div class="sum total"><span>Te queda</span><span class="pos">' + G.eur(G.cents(f.price - cost)) + '</span></div>';
  }
  const pageMethod = () => '<p>Da igual el aparato: un buen técnico sigue siempre el mismo orden.</p><ol class="msteps">' + GD.method.map((m) => '<li><b>' + esc(m[0]) + '.</b> ' + esc(m[1]) + '</li>').join('') + '</ol>' +
    '<h3>Lo que quita estrellas</h3><ul class="how">' + GD.stars.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul><p class="muted">Con 5 estrellas y sin usar la pista, el cliente deja propina.</p>';
  const pageTools = () => '<p class="muted">Para qué sirve cada herramienta. Las que te faltan se compran en la Tienda.</p>' + G.tools.map((t) => '<div class="row"><img alt="" src="' + A.toolIconURL(t.id) + '"><div class="txt"><b>' + esc(t.name) +
    (st().tools.includes(t.id) ? ' <span class="pos">✓ la tienes</span>' : ' <span class="neg">' + G.eur(t.price) + '</span>') + '</b><span>' + esc(GD.toolUse[t.id] || '') + '</span></div></div>').join('');
  const pageWords = () => '<p class="muted">Lo que verás en el multímetro y en estos manuales, sin tecnicismos.</p>' + GD.words.map((w) => '<div class="row"><div class="txt"><b>' + esc(w[0]) + '</b><span>' + esc(w[1]) + '</span></div></div>').join('');
  const manExit = () => '<button class="big alt" data-act="manclose">' + (MAN.back ? 'Volver al presupuesto' : scene === 'bench' ? 'Volver al taller' : 'Cerrar') + '</button>';
  function manRender() {
    const id = MAN.id, pages = manPages(id), n = pages.length, i = MAN.page = G.clamp(MAN.page, 0, n - 1), pg = pages[i], dev = id === 'basics' ? null : G.devices[id];
    const L = pg.k === 'inside' || pg.k === 'open' ? manLegend(dev, pg.v) : null;
    const h = '<div class="mhead"><button class="hbtn icon" data-act="manpage" data-arg="-1"' + (i ? '' : ' disabled') + ' aria-label="Página anterior">‹</button>' +
      '<div class="mtitle"><b>' + esc(dev ? 'Manual · ' + dev.name : 'Manual del aprendiz') + '</b><span>Página ' + (i + 1) + ' de ' + n + ' · ' + esc(pg.t) + '</span></div>' +
      '<button class="hbtn icon" data-act="manpage" data-arg="1"' + (i < n - 1 ? '' : ' disabled') + ' aria-label="Página siguiente">›</button></div>' +
      (pg.k === 'inside' ? pageInside(dev, L) + (pg.open ? pageOpen(dev, L) : '') : pg.k === 'open' ? pageOpen(dev, L) : pg.k === 'sym' ? pageSym(dev) : pg.k === 'fault' ? pageFault(dev, pg.f) : pg.k === 'method' ? pageMethod() : pg.k === 'tools' ? pageTools() : pageWords()) +
      (i < n - 1 ? '<button class="big" data-act="manpage" data-arg="1">Siguiente: ' + esc(pages[i + 1].t) + ' ›</button>' : '') +
      (pg.k === 'fault' ? '<button class="big alt" data-act="manpage" data-arg="sym">Volver a los síntomas</button>' : '') +
      '<button class="big alt" data-act="manuals" data-arg="keep">Todos los manuales</button>' + manExit();
    sheet(h, MAN.back); $('#sheet').dataset.dismiss = '1';
    if (pg.k === 'inside') manPicture(dev, L);
  }
  function openManual(id, page) { MAN.id = id; MAN.page = page || 0; manRender(); did('manual'); }
  // desde el taller o el presupuesto: el manual del aparato que tienes delante, abierto por los síntomas
  ACT.manual = () => {
    if (scene === 'bench' && B.job) { MAN.back = null; MAN.ctx = { dev: B.job.dev.id, sym: B.job.symShown || B.job.fault.sym }; return openManual(B.job.dev.id, symPage(B.job.dev.id)); }
    const sh = C.shown || C.fault; if (!sh || C.phase !== 'quote') return;
    MAN.back = quoteSheet; MAN.ctx = { dev: sh.dev, sym: sh.sym }; openManual(sh.dev, symPage(sh.dev));
  };
  ACT.manuals = (keep) => {
    if (keep !== 'keep') { MAN.back = null; MAN.ctx = null; }
    const s = st();
    let h = '<h2>Manuales de taller</h2><p class="muted">Un libro por aparato: cómo es por dentro, cómo se abre y cada avería explicada paso a paso. Consultarlos es gratis y no quita la propina.</p>' +
      '<div class="row"><div class="txt"><b>Manual del aprendiz</b><span>El método, para qué sirve cada herramienta y el vocabulario básico</span></div><button class="sbtn" data-act="manopen" data-arg="basics">Abrir</button></div>';
    GD.devs().forEach((d) => {
      const fame = G.TIERS[GD.tier(d) - 1] || 0, n = GD.faults(d.id).length;
      const mn = G.mastCount(d.id), ml = G.mastLevel(d.id), mx = G.MAST[ml];
      h += '<div class="row"><div class="txt"><b>' + medal(ml) + esc(d.name) + '</b><span>' + n + ' averías · ' + (s.rep >= fame ? (mn ? mn + ' reparado' + (mn > 1 ? 's' : '') + (mx ? ' (' + mx.name.toLowerCase() + ' con ' + mx.n + ')' : ' · maestría de oro') : 'ya te lo traen') : 'te lo traerán con fama ' + fame) + '</span></div><button class="sbtn" data-act="manopen" data-arg="' + d.id + '">Abrir</button></div>';
    });
    sheet(h + manExit(), MAN.back); $('#sheet').dataset.dismiss = '1';
  };
  ACT.manopen = (id) => openManual(id, 0);
  ACT.manpage = (d) => { MAN.page = d === 'sym' ? symPage(MAN.id) : MAN.page + (+d); manRender(); };
  ACT.manfault = (fid) => { const f = G.faultById(fid); if (f) openManual(f.dev, pageOf(f.dev, fid)); };
  ACT.manclose = () => closeSheet();

  /* ================= banco de trabajo ================= */
  const B = { job: null, tool: 'hand', view: { s: 1, ox: 0, oy: 0 }, hold: null, lens: null, ghosts: [], smoke: [], hint: null, pid: null, test: null };
  function benchTitle() {
    const job = B.job;
    const ex = job.extra, two = !!ex && (ex.state === 'accepted' || ex.state === 'quoted'), sym = '«' + esc(job.symShown || job.fault.sym) + '»';
    // con la segunda avería ya cobrada, lo primero que se lee es que el precio es por las dos (el síntoma es lo que se recorta si no cabe)
    $('#jobTitle').innerHTML = '<b>' + esc(job.dev.name) + '</b><span>' + (job.urgent ? '<i id="clock"></i>' : '') +
      (inDiag() ? (two ? '<em class="two">2 averías</em> · ' : '') + 'diagnóstico · ' + sym : two ? '<em class="two">2 averías · ' + G.eur(job.quote) + '</em> · ' + sym : sym + ' · ' + G.eur(job.quote)) + '</span>';
  }
  function enterBench(job) {
    B.job = job; B.tool = 'hand'; B.hold = null; B.lens = null; B.ghosts = []; B.smoke = []; B.hint = null; B.test = null; B.bath = null;
    B.steps = new WeakMap(); B.stepN = 0; B.seen = new WeakSet(); B.trayFresh = true; // la bandeja numera los pasos de este encargo
    B.since = now();
    scene = 'bench'; $('#counterUI').classList.add('hidden'); $('#hud').classList.add('hidden'); $('#benchUI').classList.remove('hidden');
    benchTitle();
    $('#btnDeliver').textContent = inDiag() ? 'Presupuestar' : 'Entregar';
    $('#toast').classList.add('hidden'); $('#guide').classList.add('hidden');
    document.querySelectorAll('#benchUI .ping').forEach((e) => e.classList.remove('ping')); // que no herede el aviso de «Entregar» del encargo anterior
    renderToolbar(); renderTray(); layoutBench(); refreshGuide();
    if (st().tutorial) toast('Elige herramienta abajo y toca la pieza. Sigue la guía verde.', '', 5000);
    else { const t = TU.tip(freeHint() ? 'free1' : 'free'); if (t) toast(t, 'tip', 9000); }
    checkExtra();
  }
  /* ---------- segunda avería: al dar con ella, tú decides ---------- */
  function checkExtra() {
    if (checkWrong()) return;
    if (checkBotch()) return;
    const job = B.job, ex = job && job.extra; if (!ex) return;
    job.spot(); if (ex.state !== 'found') return;
    if (!ex.counted) { ex.counted = true; const s = st(); s.found = (s.found || 0) + 1; G.saveState(); }
    G.sfx('bell');
    if (inDiag()) { job.decide('quoted'); benchTitle(); toast('Segunda avería: ' + G.causeName(ex.fault) + '. Se suma al presupuesto: +' + G.eur(ex.fault.price) + '. El cliente pagará las dos.', 'good', 7000); return; }
    if (job.quote <= 0) { job.decide('gift'); toast('Además: ' + G.causeName(ex.fault) + '. En garantía, va incluida.', 'good', 5000); return; }
    extraSheet();
  }
  /* ---------- no era lo presupuestado: al dar con la avería de verdad, avisas o lo asumes ---------- */
  // lo justo por la avería real, en proporción a lo que aceptó por la otra (respeta el precio amigo, el caro o el regateo)
  function wrongPrice() {
    const job = B.job, wr = job.wrong, base = (f) => f.price * (1 + G.mastBonus(f.dev)) * G.evPay(f);
    return Math.max(wr.q0, Math.round(wr.q0 * base(job.fault) / base(wr.from)));
  }
  function checkWrong() {
    const job = B.job, wr = job && job.wrong; if (!wr) return false;
    job.spotWrong(); if (wr.state !== 'found' && wr.state !== 'declined') return false;
    if (wr.state === 'found' && wrongPrice() <= wr.q0) { // la real sale igual o más barata: no hace falta llamar
      wr.state = 'cheaper'; toast('No era «' + G.causeName(wr.from) + '»: es «' + G.causeName(job.fault) + '». Te sale por lo presupuestado.', 'good'); return false;
    }
    if (wr.state === 'found') { G.sfx('bell'); wrongSheet(); } else wrongNoSheet();
    return true;
  }
  function wrongSheet() {
    const job = B.job, wr = job.wrong, price = wrongPrice(), up = price - wr.q0;
    sheet('<h2>No era lo que presupuestaste</h2><p>Presupuestaste <b>' + esc(G.causeName(wr.from)) + '</b>, pero la avería es <b>' + esc(G.causeName(job.fault)) + '</b>.</p>' +
      '<p class="muted">Repararla vale ' + G.eur(price) + ' (recambio: ' + G.eur(G.partCost(job.fault)) + '). El cliente aceptó ' + G.eur(wr.q0) + '.</p>' +
      '<button class="big" data-act="wrong" data-arg="call">Avisar al cliente: subir a ' + G.eur(job.quote + up) + '</button>' +
      '<button class="big alt" data-act="wrong" data-arg="keep">Repararla por lo pactado (la diferencia la pones tú)</button>' +
      '<p class="muted">Si avisas, puede decir que no: entonces eliges entre hacerlo por lo pactado o devolvérselo sin reparar.</p>');
  }
  function wrongNoSheet() {
    sheet('<h2>No quiere pagar más</h2><p>«' + esc(B.job.wrong.no) + '»</p>' +
      '<button class="big" data-act="wrong" data-arg="keep">Repararla por lo pactado (' + G.eur(B.job.wrong.q0) + ')</button>' +
      '<button class="big alt" data-act="wrong" data-arg="return">Devolvérselo sin reparar</button>' +
      '<p class="muted">Si se lo devuelves, no cobras nada pero tampoco pierdes fama. Los recambios que no hayas montado van al almacén.</p>');
  }
  ACT.wrong = (how) => {
    const job = B.job, wr = job && job.wrong; if (!wr || (wr.state !== 'found' && wr.state !== 'declined')) return;
    sheetBack = null; closeSheet();
    if (how === 'call' && wr.state === 'found') {
      const cu = C.cust || {}, up = wrongPrice() - wr.q0;
      const p = G.clamp(0.66 + (cu.gen || 0) + (cu.reg ? 0.15 : 0) + (C.level === 'low' ? 0.1 : C.level === 'high' ? -0.2 : 0), 0.25, 0.95);
      if (Math.random() < p) { wr.state = 'accepted'; wr.paid = up; job.quote = G.cents(job.quote + up); G.sfx('coin'); toast('«' + G.pick(TK.wrongYes) + '» +' + G.eur(up), 'good'); }
      else { wr.state = 'declined'; wr.no = G.pick(TK.wrongNo); G.sfx('err'); wrongNoSheet(); return; }
    } else if (how === 'return' && wr.state === 'declined') { afterJob(job, 'returned'); return; }
    else { wr.state = 'kept'; toast('Lo reparas por lo pactado: la diferencia corre de tu cuenta.'); }
    benchTitle(); renderTray(); refreshGuide(); checkExtra();
  };
  /* ---------- aparato manoseado: al ver el primer estropicio decides qué haces; lo que aparezca después va en el mismo trato ---------- */
  const botchPrice = () => Math.round(G.botchPrice(B.job.fault, B.job.botch) * (B.job.urgent ? G.rushMul() : 1));
  const botchSeen = () => B.job.botch.list.filter((d) => d.seen);
  const botchNames = (list) => list.map((d) => G.botchText(B.job.dev, d)).join('; ');
  let botchT = 0;
  function checkBotch() {
    const job = B.job, b = job && job.botch; if (!b) return false;
    job.spotBotch(); if (b.state === 'hidden') return false;
    const news = botchSeen().filter((d) => !d.noted); news.forEach((d) => { d.noted = true; });
    if (b.state === 'found') {
      if (inDiag()) { job.decideBotch('quoted'); G.sfx('bell'); toast('Esto ya lo han abierto: ' + botchNames(botchSeen()) + '. Entrará en el presupuesto.', 'good', 6000); renderTray(); return false; }
      if (job.quote <= 0) { job.decideBotch('gift'); toast('Esto ya lo han abierto: ' + botchNames(botchSeen()) + '.', '', 6000); renderTray(); return false; }
      if (news.length) G.sfx('bell');
      // recién puesto en el banco: primero que se vea cómo viene, y luego la pregunta
      const wait = 1300 - (now() - B.since);
      if (wait > 0) { clearTimeout(botchT); botchT = setTimeout(() => { if (B.job === job && scene === 'bench' && b.state === 'found' && !B.hold && $('#modal').classList.contains('hidden')) botchSheet(); }, wait); toast(job.botch.src === 'shop' ? 'Así lo dejó el otro taller…' : 'Esto ya lo han abierto…', 'bad', wait + 200); }
      else botchSheet();
      return true;
    }
    if (!news.length) return false;
    // ya decidido: lo que va apareciendo al seguir abriendo
    const keep = news.every((d) => job.keeps(d)), paid = b.state === 'accepted' || b.state === 'quoted';
    G.sfx(keep || paid ? 'tap' : 'err');
    toast('Otra más: ' + botchNames(news) + '. ' + (keep ? 'Se queda como vino.' : paid ? 'Va en el recargo.' : b.skip ? 'Con esto no funciona: te toca arreglarlo igual.' : 'Va en el detalle de la casa.'), paid ? 'good' : keep ? '' : 'bad', 6000);
    renderTray();
    return false;
  }
  function botchSheet() {
    const job = B.job, b = job.botch, price = botchPrice(), shop = b.src === 'shop';
    const said = b.told === 'shop' ? 'Ya te lo dijo: viene de otro taller que no pudo con él.' : b.told === 'yes' ? 'Ya te avisó de que lo habían abierto.' : b.told === 'lie' ? 'Y eso que te juró que ahí no había metido mano nadie.' : 'No te dijo nada de que lo hubieran abierto.';
    sheet('<h2>' + (shop ? 'Así lo dejó el otro taller' : 'Esto ya lo han abierto') + '</h2>' + tipBox('botch') + '<p>' + said + ' De momento ves:</p>' +
      botchSeen().map((d) => '<p class="neg">• ' + esc(capFirst(G.botchText(job.dev, d))) + '</p>').join('') +
      (botchSeen().some((d) => d.kind === 'chewed') && !st().tools.includes('extract') ? '<p class="muted">No tienes extractor de tornillos: el comido solo sale a lo bruto y marcarás la carcasa. Se compra en la Tienda (' + G.eur(G.toolById('extract').price) + ').</p>' : '') +
      '<p class="muted">Dejarlo como debe (esto y lo que aparezca al seguir abriendo) vale ' + G.eur(price) + '. El cliente aceptó ' + G.eur(job.quote) + '.</p>' +
      '<button class="big" data-act="botch" data-arg="call">Avisar al cliente: subir a ' + G.eur(job.quote + price) + '</button>' +
      '<button class="big alt" data-act="botch" data-arg="gift">Arreglarlo sin cobrar (detalle de la casa)</button>' +
      '<button class="big alt" data-act="botch" data-arg="left">Dejarlo como vino</button>' +
      '<p class="muted">Si avisas, puede negarse. Gratis, ganas fama. «Como vino» no te penaliza, pero lo que impida funcionar tendrás que arreglarlo de todos modos.</p>');
  }
  ACT.botch = (how) => {
    const job = B.job, b = job && job.botch; if (!b || b.state !== 'found') return;
    const price = botchPrice(), cu = C.cust || {}, key = b.told || '';
    sheetBack = null; closeSheet();
    if (how === 'call') {
      const must = botchSeen().some((d) => G.botchBlocks(d.kind)); // sin eso no funciona: no le queda otra
      const p = G.clamp((key === 'lie' ? 0.42 : key === '' ? 0.68 : 0.88) + (cu.gen || 0) + (cu.reg ? 0.1 : 0) + (C.level === 'low' ? 0.08 : C.level === 'high' ? -0.15 : 0), 0.2, 0.97);
      if (must || Math.random() < p) { job.decideBotch('accepted', price); G.sfx('coin'); toast('«' + G.pick(must && key !== 'lie' && Math.random() < 0.5 ? TK.botchMust : TK.botchYes[key]) + '» +' + G.eur(price), 'good', 5000); }
      else { job.decideBotch('declined'); G.sfx('err'); toast('«' + G.pick(TK.botchNo[key]) + '»', 'bad', 5000); }
    } else if (how === 'gift') { job.decideBotch('gift'); toast('Detalle de la casa: déjalo como debe y lo notará.', '', 4000); }
    else { job.decideBotch('left'); toast('Se queda como vino. Lo que impida funcionar, te toca arreglarlo igual.', '', 4500); }
    benchTitle(); renderTray(); refreshGuide(); checkExtra();
  };
  const extraPrice = () => Math.round(B.job.extra.fault.price * (B.job.urgent ? G.rushMul() : 1));
  function extraSheet() {
    const job = B.job, f = job.extra.fault, price = extraPrice();
    sheet('<h2>¡Hay otra avería!</h2>' + tipBox('extra') + '<p>Además de lo presupuestado, has encontrado: <b>' + esc(G.causeName(f)) + '</b>.</p>' +
      '<p class="muted">Repararla vale ' + price + ' € (recambio: ' + G.eur(G.partCost(f)) + '). El cliente solo aceptó ' + G.eur(job.quote) + '.</p>' +
      '<button class="big" data-act="extra" data-arg="call">Avisar al cliente: subir a ' + G.eur(job.quote + price) + '</button>' +
      '<button class="big alt" data-act="extra" data-arg="gift">Arreglarla gratis (detalle de la casa)</button>' +
      '<button class="big alt" data-act="extra" data-arg="ignored">No decir nada y dejarla como está</button>' +
      '<p class="muted">Si avisas, puede decir que no. Si la arreglas gratis, ganas fama. Si callas, puede volver enfadado.</p>');
  }
  ACT.extra = (how) => {
    const job = B.job, ex = job && job.extra; if (!ex || ex.state !== 'found') return;
    const price = extraPrice(), cu = C.cust || {};
    sheetBack = null; closeSheet();
    if (how === 'call') {
      const p = G.clamp(0.74 + (cu.gen || 0) + (cu.reg ? 0.15 : 0) + (C.level === 'low' ? 0.1 : C.level === 'high' ? -0.2 : 0), 0.3, 0.97);
      if (Math.random() < p) { job.decide('accepted', price); G.sfx('coin'); toast('«' + G.pick(TK.extraYes) + '» +' + G.eur(price), 'good'); }
      else { job.decide('declined'); toast('«' + G.pick(TK.extraNo) + '»', 'bad'); }
    } else {
      job.decide(how === 'gift' ? 'gift' : 'ignored');
      toast(how === 'gift' ? 'Detalle de la casa: arréglala y el cliente lo notará.' : 'Se queda como está. Si falla en su casa, volverá.');
    }
    benchTitle(); renderTray(); refreshGuide();
  };
  function layoutBench() {
    if (!B.job) return;
    const vb = $('#views'), tr = vb.classList.contains('hidden') ? $('#tray') : vb, top = tr.offsetTop + tr.offsetHeight + 10, bot = $('#benchBottom').offsetHeight + 6, dev = B.job.vd;
    const aw = W - 14, ah = Math.max(120, H - top - bot);
    const dz = DEPTH[dev.id] || dev.depth || 0, s = Math.min(aw / dev.w, ah / (dev.h + dz));
    B.view = { s, ox: (W - dev.w * s) / 2, oy: top + (ah - (dev.h + dz) * s) / 2 };
    B.area = { top: top - 8, bot: H - bot };
  }
  function renderToolbar() {
    const own = st().tools, air = stockOf('air');
    if (B.tool === 'air' && !air) B.tool = 'hand';
    const left = (t) => { const c = G.consOfTool(t.id); if (!c) return ''; const n = G.consLeft(c.id); return '<i class="left' + (n <= 2 ? ' low' : '') + '">' + n + '</i>'; };
    $('#toolbar').innerHTML = G.tools.filter((t) => own.includes(t.id)).map((t) =>
      '<button class="tool' + (t.id === B.tool ? ' sel' : '') + '" data-act="tool" data-arg="' + t.id + '"><img alt="" src="' + A.toolIconURL(t.id) + '"><span>' + SHORT[t.id] + '</span>' + left(t) + '</button>').join('') +
      (air ? '<button class="tool' + (B.tool === 'air' ? ' sel' : '') + '" data-act="tool" data-arg="air"><img alt="" src="' + A.toolIconURL('air') + '"><span>Aire ×' + air + '</span></button>' : '');
    const lcd = $('#lcd'), probe = B.tool === 'multimeter' || B.tool === 'thermal'; lcd.classList.toggle('hidden', !probe);
    if (probe) { lcd.classList.remove('bad'); $('#lcdLabel').textContent = B.tool === 'thermal' ? 'CÁMARA TÉRMICA' : 'MULTÍMETRO'; $('#lcdValue').textContent = B.tool === 'thermal' ? 'lo rojo es lo que falla' : 'toca un componente'; }
  }
  ACT.tool = (id) => {
    B.tool = id; B.hold = null; B.lens = null; renderToolbar(); markGuide();
    if ((id === 'lupa' || id === 'microscope') && !B.lensTip) { B.lensTip = true; toast('Mantén el dedo sobre la placa para ampliar.'); }
    if (id === 'multimeter') { const t = TU.tip('meter'); if (t) toast(t, 'tip', 8000); }
  };
  const thumbs = new Map();
  function partThumb(dev, p, faulty) {
    const key = dev.id + ':' + p.id + ':' + (faulty ? 1 : 0); if (thumbs.has(key)) return thumbs.get(key);
    const sh = p.shape, bb = sh.r != null ? [sh.cx - sh.r, sh.cy - sh.r, sh.r * 2, sh.r * 2] : sh.rx != null ? [sh.cx - sh.rx, sh.cy - sh.ry, sh.rx * 2, sh.ry * 2] : [sh.x, sh.y, sh.w, sh.h];
    const S = 144, k = Math.min(S / (bb[2] + 28), S / (bb[3] + 28));
    const cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d');
    c.translate(S / 2, S / 2); c.scale(k, k); c.translate(-(bb[0] + bb[2] / 2), -(bb[1] + bb[3] / 2));
    const stt = { on: true, plugged: true, faulty: !!faulty, pads: null };
    try { p.draw(c, stt, closedEnv); if (faulty && p.defect && p.defectLevel === 0) p.defect(c, stt, closedEnv); } catch (e) { /* miniatura opcional */ }
    const url = cv.toDataURL(); thumbs.set(key, url); return url;
  }
  function screwThumb(head) {
    const key = 'screw:' + head; if (thumbs.has(key)) return thumbs.get(key);
    const cv = document.createElement('canvas'); cv.width = cv.height = 44; A.screw(cv.getContext('2d'), 22, 22, 15, head, 0.4);
    const url = cv.toDataURL(); thumbs.set(key, url); return url;
  }
  /* Bandeja por pasos, arriba: un hueco por pieza retirada, numerado en el orden en que salió y con los tornillos que la sujetaban.
     Los tornillos fuera cuya pieza sigue montada (o ya ha vuelto) tienen su propio hueco; los recambios nuevos van al final. */
  function stepNo(it) { if (!B.steps.has(it)) B.steps.set(it, ++B.stepN); return B.steps.get(it); }
  function screwPile(list) {
    let h = '<span class="scw">';
    list.slice(0, 6).forEach((sc, k) => { const row = Math.floor(k / 3);
      h += '<img alt="" src="' + screwThumb(sc.head) + '" style="left:' + ((k % 3) * 30 + (row % 2) * 10) + '%;top:' + row * 42 + '%;transform:rotate(' + (G.hash(sc.id) % 360) + 'deg)">'; });
    return h + '</span><b class="cnt">' + list.length + '</b>';
  }
  function renderTray() {
    const job = B.job, P = job.P, vd = job.vd, fresh = B.trayFresh; B.trayFresh = false;
    renderViews();
    // con la placa o la gráfica fuera del PC, cada vista tiene su bandeja
    const items = job.tray.map((it, i) => ({ it, i, scr: [] })).filter((x) => vd.byId[x.it.part]), loose = [];
    vd.parts.forEach((sc) => {
      if (sc.kind !== 'screw' || job.st[sc.id].on || job.st[sc.id].lost) return; // los que ya no venían (o salieron pasados) no están en la bandeja
      const own = items.find((x) => !x.it.isNew && !job.st[x.it.part].on && P[x.it.part].locks.includes(sc.id));
      if (own) { own.scr.push(sc); return; }
      const p = job.dev.parts.find((q) => q.locks && q.locks.includes(sc.id)), k = p ? p.id : '';
      let g = loose.find((x) => x.owner === k); if (!g) loose.push(g = { owner: k, scr: [] }); g.scr.push(sc);
    });
    const ids = (list) => list.map((sc) => sc.id).join(' ');
    // pieza vieja ya sustituida: su hueco en el aparato lo ocupa el recambio, así que no es un paso que montar
    const spent = (it) => !it.isNew && job.st[it.part].on;
    const cell = (x) => {
      const it = x.it, p = P[it.part], wet = it.dirty === 'wet', n = it.isNew || spent(it) ? 0 : stepNo(it), land = !fresh && !B.seen.has(it); B.seen.add(it);
      return '<button class="cell' + (it.isNew ? ' new' : spent(it) ? ' spent' : '') + (wet ? ' wet' : '') + (land ? ' land' : '') + '" data-act="install" data-arg="' + x.i + '" data-part="' + it.part + '" data-scr="' + ids(x.scr) + '">' +
        (n ? '<i>' + n + '</i>' : '') + (wet ? '<span class="tag wet">MOJADA</span>' : it.isNew ? '<span class="tag new">NUEVA</span>' : spent(it) ? '<span class="tag old">VIEJA</span>' : it.bag ? '<span class="tag bag">SUELTA</span>' : '') +
        '<img class="pi" alt="" src="' + partThumb(job.dev, p, it.faulty) + '">' + (x.scr.length ? screwPile(x.scr) : '') + '<span class="nm">' + esc(p.name) + '</span></button>';
    };
    const old = items.filter((x) => !x.it.isNew && !spent(x.it)), nums = old.map((x) => stepNo(x.it)).sort((a, b) => b - a);
    let h = old.map(cell).join('');
    loose.forEach((g) => { h += '<button class="cell loose" data-act="screwhint" data-scr="' + ids(g.scr) + '">' + screwPile(g.scr) + '<span class="nm">' + (g.owner ? 'Tornillos de ' + esc(P[g.owner].name) : 'Tornillos') + '</span></button>'; });
    const gap = job.gapCover(); // la tapa que no venía: su hueco en la bandeja lleva a Recambios
    if (gap) h += '<button class="cell gap" data-act="parts"><span class="tag gap">NO VIENE</span><img class="pi" alt="" src="' + partThumb(job.dev, P[gap], false) + '"><span class="nm">' + esc(P[gap].name) + '</span></button>';
    h += items.filter((x) => x.it.isNew).map(cell).join('') + items.filter((x) => spent(x.it)).map(cell).join('');
    const n = items.length + loose.length + (gap ? 1 : 0);
    for (let k = n; k < 4; k++) h += '<span class="cell empty"></span>';
    if (!n) h += '<span class="hint">Aquí irán las piezas que retires, cada una con sus tornillos</span>';
    const m0 = $('#tray .mat'), sl = m0 ? m0.scrollLeft : 0;
    $('#tray').innerHTML = '<span class="lbl">Bandeja' + (nums.length > 1 ? ' · se monta al revés: ' + nums.join(' → ') : '') + '</span><div class="mat">' + h + '</div>';
    const m = $('#tray .mat'), nw = m.querySelector('.land'); m.scrollLeft = sl;
    if (nw && nw.scrollIntoView) nw.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  /* Pestañas de vista: con la placa base o la gráfica fuera del PC, se elige qué hay sobre la alfombrilla */
  function renderViews() {
    const job = B.job, vl = job.views(), vb = $('#views'), key = vl ? vl.map((v) => v.id).join() + ':' + job.view : '';
    if (vl) vb.innerHTML = vl.map((v) => '<button class="vtab' + (v.id === job.view ? ' sel' : '') + '" data-act="view" data-arg="' + v.id + '">' + esc(v.tab) + '</button>').join('');
    vb.classList.toggle('hidden', !vl);
    if (B.vkey !== key) { B.vkey = key; B.hold = null; B.lens = null; layoutBench(); }
  }
  ACT.view = (v) => {
    const job = B.job; if (!job || !job.setView(v)) return;
    G.sfx('tap'); B.trayFresh = true; renderTray(); benchTitle(); refreshGuide();
  };
  ACT.screwhint = () => toast('Estos tornillos vuelven a su sitio tocando su agujero con el destornillador.');
  function applyResult(r) {
    if (!r) return;
    if (r.sfx) G.sfx(r.sfx);
    if (r.meter) { const lcd = $('#lcd'); lcd.classList.toggle('bad', !!r.meter.bad); $('#lcdLabel').textContent = r.meter.label; $('#lcdValue').textContent = r.meter.value; }
    const note = r.consumed ? useUp(r.consumed) : '';
    if (r.msg) toast(r.msg + note, r.cls || (r.ok ? '' : 'bad'));
    if (r.installed) B.ghosts.push({ type: 'in', id: r.installed, t0: now(), dur: 260 });
    if (r.view) { B.trayFresh = true; benchTitle(); }
    renderTray(); // antes de los vuelos: el tornillo va a su hueco de la bandeja
    if (r.screw) { if (!B.job.st[r.screw].on) B.ghosts.push(Object.assign({ type: 'screw', id: r.screw, t0: now(), dur: 420, rot: 9 }, trayPoint(document.querySelector('#tray [data-scr~="' + r.screw + '"]')))); else B.ghosts.push({ type: 'ring', id: r.screw, t0: now(), dur: 260 }); }
    refreshGuide(); checkExtra();
  }
  // gasta una unidad de un fungible (o un bote de aire de la estantería) y avisa cuando queda poco
  function useUp(id) {
    const s = st(); let note = '';
    if (B.job && B.job.useCons) B.job.useCons(id); // para el desglose de costes del resumen
    if (id === 'air') { if (s.goods && s.goods.air) { s.goods.air--; if (!s.goods.air) delete s.goods.air; } }
    else {
      const c = G.consById(id), n = Math.max(0, G.consLeft(id, s) - 1); s.cons = s.cons || {}; s.cons[id] = n;
      note = n === 0 ? ' Has gastado lo último de «' + c.name + '».' : n === 2 ? ' Queda poco de «' + c.name + '»: 2 ' + c.unit + '.' : '';
    }
    G.saveState(); renderToolbar(); return note;
  }
  function outOf(id) {
    const c = G.consById(id); G.sfx('err'); toast('Te has quedado sin «' + c.name + '». Pídelo en Recambios.', 'bad');
    $('#btnParts').classList.add('ping');
  }
  /* Dónde va el círculo de progreso al mantener pulsado (tornillos, soldar): encima del dedo si cabe
     entre la bandeja y los avisos de abajo; si no, a un lado del dedo (debajo lo taparía la propia mano). */
  function holdSpot(hx, hy, rr) {
    const ar = B.area || { top: 60, bot: H - 200 }, a = cv.getBoundingClientRect(), n = $('#notes').getBoundingClientRect();
    const top = ar.top + 6 + rr, bot = Math.min(ar.bot, n.height ? (n.top - a.top) / K : ar.bot) - 6 - rr;
    let x = G.clamp(hx, rr + 6, W - rr - 6), y = hy - 78;
    if (y < top || y > bot) { y = G.clamp(hy, top, Math.max(top, bot)); x = G.clamp(hx > W / 2 ? hx - 88 : hx + 88, rr + 6, W - rr - 6); }
    return { x, y };
  }
  // dónde cae lo que se retira: el centro de su hueco en la bandeja, en coordenadas del aparato
  function trayPoint(el) {
    const r = (el || $('#tray')).getBoundingClientRect(), a = cv.getBoundingClientRect(), v = B.view;
    return { tx: ((r.left + r.width / 2 - a.left) / K - v.ox) / v.s, ty: ((r.top + r.height / 2 - a.top) / K - v.oy) / v.s };
  }
  ACT.install = (i) => {
    const job = B.job, it = job.tray[+i]; if (!it || B.bath) return;
    if (it.dirty === 'wet') return startBath(+i); // la pieza mojada no se monta: primero, a la cubeta
    applyResult(job.install(+i));
  };
  /* Cubeta de ultrasonidos: la pieza suelta se sumerge unos segundos y sale sin corrosión */
  let bathT = 0;
  function startBath(i) {
    const job = B.job, it = job.tray[i];
    if (!st().tools.includes('ultra')) { G.sfx('err'); toast('Esta pieza tiene corrosión por líquido: necesitas la cubeta de ultrasonidos.', 'bad'); return; }
    if (G.consLeft('bath') <= 0) return outOf('bath');
    B.bath = { t0: now(), dur: 2600, part: it.part }; B.hold = null; G.sfx('spin'); $('#toast').classList.add('hidden');
    clearTimeout(bathT);
    bathT = setTimeout(() => { if (B.job !== job) return; B.bath = null; applyResult(job.bath(job.tray.indexOf(it))); }, 2600);
  }
  ACT.parts = () => {
    const job = B.job, stock = st().stock || {};
    if (inDiag()) { G.sfx('err'); toast('Aún no ha aceptado el presupuesto: no pidas piezas todavía.', 'bad'); return; }
    let h = '<h2>Recambios</h2>' + tipBox('parts') + '<p class="muted">Se descuentan de lo que cobres. Lo que pidas y no montes irá a tu almacén para otro encargo.</p>';
    const gap = job.gapCover(), vs = job.dev.views, groups = vs ? [job.view].concat(Object.keys(vs).filter((v) => v !== job.view)).map((v) => vs[v]) : [job.dev];
    groups.forEach((vd) => vd.parts.filter((p) => p.price != null || p.id === gap).forEach((p, i) => {
      if (!i && groups.length > 1) h += '<h3>' + esc(vd.tab) + '</h3>';
      h += '<div class="row"><div class="txt"><b>' + esc(p.name) + '</b><span>' + (p.id === gap ? 'No venía con el aparato: tapa nueva' : p.pads ? (p.heat === 'bga' ? 'Chip BGA: estación de reballing' : p.heat === 'hotair' ? 'Soldado (SMD): aire caliente' : 'Soldado: requiere soldador') : 'Sustitución directa') + '</span></div>' +
        '<button class="sbtn' + (stock[job.dev.id + ':' + p.id] ? ' own' : '') + '" data-act="buypart" data-arg="' + p.id + '">' + (stock[job.dev.id + ':' + p.id] ? 'Almacén ×' + stock[job.dev.id + ':' + p.id] : G.eur(G.coverPrice(p))) + '</button></div>';
    }));
    h += consRows(true) + '<button class="big alt" data-act="close">Cerrar</button>';
    sheet(h); $('#sheet').dataset.dismiss = '1'; $('#btnParts').classList.remove('ping');
  };
  ACT.buypart = (id) => {
    const s = st(), k = B.job.dev.id + ':' + id, has = s.stock && s.stock[k] > 0;
    if (has) { s.stock[k]--; if (!s.stock[k]) delete s.stock[k]; G.saveState(); }
    const r = B.job.buy(id, has); closeSheet(); applyResult(r);
  };
  /* Probar: el aparato arranca un momento (giran ventiladores y hélices, suena el altavoz) y luego da el veredicto */
  let testT = 0;
  ACT.test = () => {
    const job = B.job, r = job.test(); refreshGuide();
    B.test = { t0: now(), dur: 1250, ok: r.ok }; G.sfx('spin'); $('#toast').classList.add('hidden');
    clearTimeout(testT);
    testT = setTimeout(() => { if (B.job !== job) return; B.test = null; B.flash = { t0: now(), ok: r.ok }; G.sfx(r.sfx); toast(r.msg, r.ok ? 'good' : 'bad', r.why === 'extra' ? 6000 : 0); if (r.why === 'extra') checkExtra(); }, 1250);
  };
  ACT.deliver = () => {
    const job = B.job;
    if (inDiag()) return backToQuote();
    if (job.botch && job.botch.state === 'found') { clearTimeout(botchT); return botchSheet(); } // antes de entregar hay que decidir qué se hace con el estropicio
    const gap = job.gapCover();
    if (!job.assembled()) { G.sfx('err'); toast(gap ? 'No venía «' + job.P[gap].name + '»: pide una nueva en Recambios y móntala.' : 'Antes de entregar, monta todas las piezas y tapas de la bandeja.', 'bad', gap ? 4500 : 0); if (gap) $('#btnParts').classList.add('ping'); return; }
    const k = job.risks(), w = [];
    if (!job.testedOk) w.push('No lo has probado con éxito: si no funciona, el cliente no pagará.');
    if (k.screws) w.push('Falta' + (k.screws > 1 ? 'n ' + k.screws + ' tornillos' : ' 1 tornillo') + ' por poner: lo que sujetan puede soltarse y hacer un cortocircuito.');
    if (k.cold) w.push('Hay ' + k.cold + ' soldadura' + (k.cold > 1 ? 's frías' : ' fría') + ': aguanta ahora, pero fallará con el uso.');
    if (k.junk) w.push('Sigue dentro lo que viste suelto: en cuanto se mueva hará un cortocircuito.');
    if (w.length) {
      sheet('<h2>¿Entregar así?</h2>' + w.map((x) => '<p class="neg">• ' + esc(x) + '</p>').join('') +
        (k.screws || k.cold || k.junk ? '<p class="muted">Si el aparato falla en casa del cliente, volverá enfadado y con una avería mayor: tendrás que repararla gratis o devolverle el dinero, y te dejará una mala reseña.</p>' : '') +
        '<button class="big alt" data-act="close">Seguir trabajando</button><button class="big danger" data-act="deliver2">Entregar igualmente</button>');
      return;
    }
    afterJob(job, false);
  };
  ACT.deliver2 = () => { closeSheet(); afterJob(B.job, false); };
  ACT.quit = () => inDiag() ? backToQuote() : sheet('<h2>¿Abandonar el encargo?</h2><p>Devolverás el aparato sin reparar. Perderás fama, te caerá una mala reseña y no recuperas lo gastado en recambios.</p>' +
    '<button class="big alt" data-act="close">Seguir trabajando</button><button class="big danger" data-act="quit2">Abandonar</button>');
  ACT.quit2 = () => { closeSheet(); afterJob(B.job, true); };
  // el primer día (y en el encargo guiado) la pista no cuesta la propina
  const freeHint = () => st().tutorial || (TU.on() && st().day === 1);
  ACT.hint = () => {
    B.job.hinted = true;
    if (!freeHint()) { if (!B.job.hints) toast('Pista usada: en este encargo no habrá propina.'); B.job.hints++; }
    showHint(6000);
  };

  function showHint(ms) {
    const job = B.job, step = job.solve();
    const c = step.a === 'clean' || step.a === 'solder' ? G.consOfTool(step.tool) : null, dry = c && G.consLeft(c.id) <= 0; // sin fungible, primero hay que reponer
    B.hint = { step: dry ? { a: 'buy' } : step, until: ms ? now() + ms : Infinity };
    const g = $('#guide'); g.textContent = dry ? 'Te has quedado sin «' + c.name + '»: pídelo en Recambios.' : job.stepText(step); g.classList.remove('hidden');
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
    if (s.tool && s.tool !== B.tool && s.a !== 'bath') { const el = document.querySelector('.tool[data-arg="' + s.tool + '"]'); if (el) { el.classList.add('ping'); el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } }
    if (s.a === 'install' || s.a === 'bath') {
      const el = document.querySelector('#tray [data-act="install"][data-arg="' + s.item + '"]'); if (el) { el.classList.add('ping'); el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
      if (B.tool === 'multimeter' || B.tool === 'thermal') { const h = document.querySelector('.tool[data-arg="hand"]'); if (h) h.classList.add('ping'); } // la pantalla del multímetro tapa la bandeja: con las manos se ve
    }
    if (s.a === 'view') { const el = document.querySelector('#views [data-arg="' + s.view + '"]'); if (el) el.classList.add('ping'); }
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
    const job = B.job, dev = job.vd, minR = 24 / B.view.s;
    // la pista dañada: se rasca con el kit de pistas y se suelda el puente
    const tr0 = job.traceShown(), tr = tr0 && dev.byId[tr0.items[0]] ? tr0 : null;
    if (tr && (tool === 'trace' || tool === 'iron') && Math.hypot(lx - tr.at[0], ly - tr.at[1]) <= Math.max(tr.at[2] * 1.6, minR)) return { trace: true, id: tr.items[0] };
    if (G.HEAT[tool]) {
      let best = null, bd = 1e9;
      for (const p of dev.parts) {
        if (!p.pads || !job.visible(p.id) || job.gone(p.id)) continue;
        p.pads.forEach((pd, i) => { const d = Math.hypot(lx - pd.x, ly - pd.y); if (d <= Math.max(pd.r * 1.4, minR) && d < bd) { bd = d; best = { id: p.id, pad: i }; } });
      }
      if (best) return best;
    }
    // lo que anda suelto dentro se coge con la mano o las pinzas, esté encima de lo que esté
    const jk0 = job.junkShown(), jk = jk0 && dev.byId[jk0.items[0]] ? jk0 : null;
    if (jk && (tool === 'hand' || tool === 'tweezers' || tool === 'spudger') && Math.hypot(lx - jk.at[0], ly - jk.at[1]) <= Math.max(jk.at[2] * 1.5, minR)) return { junk: true };
    const driver = tool === 'ph' || tool === 'precision' || tool === 'security' || tool === 'extract', wipe = tool === 'brush' || tool === 'air';
    let best = null, bd = 1e9;
    for (let i = dev.sorted.length - 1; i >= 0; i--) {
      const p = dev.sorted[i]; if (!job.shown(p.id)) continue;
      const sh = p.shape, small = sh.r != null ? sh.r < minR : sh.rx != null ? false : Math.min(sh.w, sh.h) < minR * 2;
      if (!small || p.kind === 'cover' || p.fixed) continue;
      if (p.kind === 'screw' && !driver) continue;
      // el imán de las piezas pequeñas solo atrae a la herramienta que puede hacer algo con ellas:
      // la brocha busca suciedad y el multímetro, un punto de medida; si no, mandaría la placa de debajo
      if (wipe && !job.st[p.id].dirty) continue;
      if (tool === 'multimeter' && !p.meter) continue;
      const d = shapeDist(sh, lx, ly);
      if (d <= minR * 0.9 && d < bd) { bd = d; best = { id: p.id }; }
    }
    if (best) return best;
    for (let i = dev.sorted.length - 1; i >= 0; i--) {
      const p = dev.sorted[i]; if (!job.shown(p.id)) continue;
      if (tool === 'polish' && p.kind === 'screw') continue; // se pule la tapa, no el tornillo que lleva encima
      if (shapeDist(p.shape, lx, ly) === 0) return { id: p.id };
    }
    if (tool === 'trace' && tr) return { trace: true, id: tr.items[0] }; // fuera de la marca: que diga dónde está
    return null;
  }
  function pos(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / K, y: (e.clientY - r.top) / K }; }
  cv.addEventListener('pointerdown', (e) => {
    G.audioUnlock();
    if (scene !== 'bench' || B.pid != null || !B.job || B.bath) return;
    B.pid = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch (_) { /* */ }
    const p = pos(e), tool = B.tool, lx = (p.x - B.view.ox) / B.view.s, ly = (p.y - B.view.oy) / B.view.s;
    e.preventDefault();
    if (tool === 'lupa' || tool === 'microscope') { B.lens = { x: p.x, y: p.y }; return; }
    const hit = hitTest(lx, ly, tool); if (!hit) return;
    if (hit.junk) { applyResult(B.job.junkOut(tool)); return; }
    const r = hit.trace ? B.job.traceAct(tool) : B.job.act(tool, hit.id, hit.pad);
    if (r.hold && r.hold.uses && r.hold.uses !== 'air' && G.consLeft(r.hold.uses) <= 0) return outOf(r.hold.uses);
    if (r.hold) { B.hold = { h: r.hold, t0: now(), x: p.x, y: p.y, id: hit.id, pad: hit.pad }; G.sfx(r.hold.sfx); if (r.hold.mode === 'gauge') { const t = TU.tip('solder'); if (t) toast(t, 'tip', 8000); } return; }
    applyResult(r);
    if (r.removed) { const k = B.job.tray.length - 1; B.ghosts.push(Object.assign({ type: 'out', id: r.removed, t0: now(), dur: 460, faulty: B.job.tray[k].faulty, rot: (Math.random() - 0.5) * 0.7 }, trayPoint(document.querySelector('#tray [data-arg="' + k + '"]')))); }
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
  /* Lo que gira o suena mientras el aparato está encendido: durante la prueba y después si funciona */
  const spins = (p) => p.spin || p.id === 'fan';
  function drawRunning(t, job, env) {
    const T = B.test, k = T ? G.clamp((t - T.t0) / T.dur, 0, 1) : 1;
    if (!T && !job.testedOk) return;
    const dev = job.vd;
    for (const p of dev.sorted) {
      const s = job.st[p.id]; if (!s.on || !job.visible(p.id) || job.gone(p.id)) continue;
      const pl = dev.parts.find((q) => q.kind === 'plug' && q.of === p.id), fed = !pl || job.st[pl.id].plugged, sh = p.shape;
      if (spins(p) && fed) {
        // arranca acelerando; si el aparato no supera la prueba, se para; averiado, solo da tirones; sucio, gira perezoso
        const run = T ? (T.ok ? k * k : k < 0.6 ? (k / 0.6) * (k / 0.6) : Math.max(0, 1 - (k - 0.6) / 0.4)) : 1;
        const ang = s.faulty ? 0.5 + 0.1 * Math.sin(t / 26) * (T ? 1 : 0) : (T ? run * run * 9 + run * 4 : t / 70) * (s.dirty ? 0.25 : 1) + G.hash(p.id) % 6;
        A.spin = ang; A.flat = true; p.draw(ctx, s, env); A.flat = false; A.spin = null; // sin sombras: se repinta en cada fotograma
        const cx = sh.r != null ? sh.cx : sh.x + sh.w / 2, cy = sh.r != null ? sh.cy : sh.y + sh.h / 2, r = sh.r != null ? sh.r * (p.spin ? 2 : 0.85) : Math.min(sh.w, sh.h) * 0.42;
        if (!s.faulty && run > 0.5 && !s.dirty) { ctx.fillStyle = 'rgba(190,195,205,' + 0.1 * run + ')'; A.circle(ctx, cx, cy, r); ctx.fill(); } // barrido de las palas
        if (s.dirty && T && Math.random() < 0.3) B.smoke.push({ x: cx + (Math.random() - 0.5) * r, y: cy, vx: (Math.random() - 0.5) * 2, vy: -1 - Math.random(), t0: t, r: 5 + Math.random() * 6, col: '175,150,115' });
        if (s.faulty && T && Math.random() < 0.12) B.smoke.push({ x: cx, y: cy, vx: (Math.random() - 0.5) * 3, vy: -2 * Math.random(), t0: t, r: 2 + Math.random() * 2, col: '255,210,90' });
      }
      if (p.id === 'drv' && fed && !s.faulty && (T ? T.ok || k < 0.6 : true)) { // el altavoz late
        for (let i = 0; i < 3; i++) { const q = ((t / 420) + i / 3) % 1; ctx.strokeStyle = 'rgba(255,255,255,' + 0.35 * (1 - q) + ')'; ctx.lineWidth = 4; A.circle(ctx, sh.cx, sh.cy, sh.r * (0.3 + 0.75 * q)); ctx.stroke(); }
      }
    }
  }
  /* Cámara térmica: tiñe el aparato de frío y enciende en rojo lo que falla y está a la vista */
  function drawThermal(t, job) {
    const dev = job.vd, pulse = 0.75 + 0.25 * Math.sin(t / 160);
    ctx.fillStyle = 'rgba(20,30,110,.34)'; A.rr(ctx, 0, 0, dev.w, dev.h, 30); ctx.fill();
    for (const p of dev.sorted) {
      const s = job.st[p.id]; if (p.kind === 'screw' || p.kind === 'cover' || p.kind === 'plug' || !s.on || !job.visible(p.id) || job.gone(p.id)) continue;
      if (!(s.faulty || s.dirty || (s.pads && s.pads.some((x) => x === 'cracked' || x === 'cold')))) continue;
      const sh = p.shape, cx = sh.r != null ? sh.cx : sh.x + sh.w / 2, cy = sh.r != null ? sh.cy : sh.y + sh.h / 2, r = (sh.r != null ? sh.r : Math.min(sh.w, sh.h) / 2) * 1.5 + 26;
      ctx.fillStyle = A.rg(ctx, cx, cy, 2, r, [[0, 'rgba(255,250,200,' + 0.95 * pulse + ')'], [0.3, 'rgba(255,170,30,' + 0.85 * pulse + ')'], [0.65, 'rgba(230,40,30,' + 0.6 * pulse + ')'], [1, 'rgba(230,40,30,0)']]);
      A.circle(ctx, cx, cy, r); ctx.fill();
    }
  }
  /* La cubeta de ultrasonidos sobre el banco: acero, líquido, la pieza sumergida y burbujas */
  function drawBath(t) {
    const b = B.bath, p = B.job.P[b.part], k = G.clamp((t - b.t0) / b.dur, 0, 1), ar = B.area || { top: 60, bot: H - 200 };
    const cx = W / 2, cy = (ar.top + 8 + ar.bot) / 2, w = Math.min(W * 0.8, 340), h = w * 0.68, x = cx - w / 2, y = cy - h / 2;
    ctx.save();
    ctx.fillStyle = 'rgba(8,10,14,.66)'; ctx.fillRect(0, 0, W, H); // el aparato espera en segundo plano
    ctx.save(); A.shadow(ctx, 26, 12, 'rgba(0,0,0,.6)');
    ctx.fillStyle = A.lg(ctx, x, y, x, y + h, [[0, '#e6e9ed'], [0.5, '#aeb4bc'], [1, '#737982']]); A.rr(ctx, x, y, w, h, 18); ctx.fill(); ctx.restore();
    const m = w * 0.07, ix = x + m, iy = y + m, iw = w - 2 * m, ih = h - 2 * m - h * 0.15;
    ctx.fillStyle = '#20262d'; A.rr(ctx, ix - 3, iy - 3, iw + 6, ih + 6, 12); ctx.fill();
    ctx.save(); A.rr(ctx, ix, iy, iw, ih, 10); ctx.clip();
    ctx.fillStyle = A.lg(ctx, ix, iy, ix, iy + ih, [[0, '#86c9ea'], [1, '#2f6f96']]); ctx.fillRect(ix, iy, iw, ih);
    // la pieza, sumergida y vibrando; la corrosión se va deshaciendo
    const sh = p.shape, bw = sh.r != null ? sh.r * 2 : sh.w, bh = sh.r != null ? sh.r * 2 : sh.h, bx = sh.r != null ? sh.cx - sh.r : sh.x, by = sh.r != null ? sh.cy - sh.r : sh.y;
    const sc = Math.min(iw * 0.82 / bw, ih * 0.82 / bh);
    ctx.save(); ctx.translate(ix + iw / 2 + Math.sin(t / 23) * 1.3, iy + ih / 2 + Math.cos(t / 19) * 1.3); ctx.scale(sc, sc); ctx.translate(-(bx + bw / 2), -(by + bh / 2));
    A.flat = true;
    try { p.draw(ctx, { on: true, plugged: true, faulty: false, pads: null }, closedEnv); if (k < 0.85) { ctx.globalAlpha = 1 - k / 0.85; A.wet(ctx, sh); } } catch (e) { /* adorno */ }
    A.flat = false; ctx.restore();
    ctx.fillStyle = 'rgba(90,170,215,.30)'; ctx.fillRect(ix, iy, iw, ih);
    for (let i = 0; i < 5; i++) { // ondas
      const yy = iy + ((t / 900 + i / 5) % 1) * ih; ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ix, yy);
      for (let q = 1; q <= 8; q++) ctx.lineTo(ix + iw * q / 8, yy + Math.sin(t / 160 + q + i) * 3); ctx.stroke();
    }
    for (let i = 0; i < 28; i++) { // burbujas
      const ph = (t / (700 + (i % 5) * 160) + i * 0.37) % 1, xx = ix + (((i * 97) % 100) / 100) * iw + Math.sin(t / 200 + i) * 4;
      ctx.fillStyle = 'rgba(255,255,255,' + 0.55 * (1 - ph) + ')'; A.circle(ctx, xx, iy + ih - ph * ih, 2 + (i % 3)); ctx.fill();
    }
    ctx.restore();
    const py = iy + ih + h * 0.035; // panel: rótulo y progreso
    A.text(ctx, 'ULTRASONIDOS · 40 kHz', x + m, py + 12, 11, '#2a2f36', 'left', '800');
    ctx.fillStyle = '#3a4048'; A.rr(ctx, x + w * 0.56, py + 5, w * 0.37, 12, 6); ctx.fill();
    ctx.fillStyle = '#39c26a'; A.rr(ctx, x + w * 0.56, py + 5, Math.max(12, w * 0.37 * k), 12, 6); ctx.fill();
    ctx.restore();
  }
  function drawBench(t) {
    A.bench(ctx, W, H);
    const job = B.job, v = B.view;
    let spinId = null, spinAng = 0;
    if (B.hold) {
      const h = B.hold, frac = (t - h.t0) / h.h.dur;
      if (h.h.spin) { spinId = h.id; spinAng = 0.4 + frac * h.h.spin * TAU * 1.5; }
      if (h.h.heat && Math.random() < 0.5) { const pc = h.h.at || partCenter(job.P[h.id], h.pad); B.smoke.push({ x: pc[0] + (Math.random() - 0.5) * 8, y: pc[1], vx: (Math.random() - 0.5) * 0.4, vy: -0.9 - Math.random() * 0.6, t0: t, r: 5 + Math.random() * 6 }); }
      if (h.h.dust === 'scrape' && h.h.at) { // rascando la pista: polvillo verde del sulfato
        const a = h.h.at; B.smoke.push({ x: a[0] + (Math.random() - 0.5) * a[2] * 2, y: a[1] + (Math.random() - 0.5) * a[2], vx: (Math.random() - 0.5) * 2.4, vy: -0.8 - Math.random() * 1.2, t0: t, r: 2 + Math.random() * 4, col: '170,205,160' });
      } else if (h.h.dust) { // limpiando: sale polvo (o burbujas en la cubeta, o brillo al pulir)
        const sh = job.P[h.id].shape, bub = h.h.dust === 'bubbles', shine = h.h.dust === 'shine', bx = sh.r != null ? sh.cx + (Math.random() - 0.5) * sh.r * 1.6 : sh.x + Math.random() * sh.w, by = sh.r != null ? sh.cy + (Math.random() - 0.5) * sh.r * 1.6 : sh.y + Math.random() * sh.h;
        B.smoke.push({ x: bx, y: by, vx: (Math.random() - 0.5) * (bub ? 0.6 : 3), vy: bub ? -0.5 - Math.random() : -1.2 - Math.random() * 1.6, t0: t, r: bub ? 3 + Math.random() * 4 : shine ? 2 + Math.random() * 5 : 5 + Math.random() * 8, col: bub ? '190,235,255' : shine ? '255,252,236' : '175,150,115' });
      }
      if (h.h.mode === 'auto' && frac >= 1) { B.hold = null; applyResult(h.h.commit(1)); }
      else if (h.h.mode === 'gauge' && frac >= G.SOLDER.max) { B.hold = null; applyResult(h.h.commit(frac)); }
    }
    const env = { fine: 0, powered: job.testedOk, on: (id) => job.on(id) }, dev = job.vd, sig = stateSig(job) + (B.test ? 'T' : '');
    ctx.drawImage(layer(mainLayer, job, v.s * dpr, 0, sig), v.ox - M * v.s, v.oy - M * v.s, (dev.w + 2 * M) * v.s, (dev.h + 2 * M) * v.s);
    ctx.save(); ctx.translate(v.ox, v.oy); ctx.scale(v.s, v.s);
    if (spinId && dev.byId[spinId]) { const sp = job.P[spinId]; A.screw(ctx, sp.shape.cx, sp.shape.cy, sp.shape.r, sp.head, spinAng); }
    drawRunning(t, job, env);
    // piezas que salen hacia la bandeja, piezas que caen en su sitio y tornillos
    B.ghosts = B.ghosts.filter((g) => t - g.t0 < g.dur && dev.byId[g.id]);
    B.ghosts.forEach((g) => {
      const k = (t - g.t0) / g.dur, p = job.P[g.id], pc = partCenter(p);
      if (g.type === 'ring') { ctx.strokeStyle = 'rgba(255,255,255,' + 0.7 * (1 - k) + ')'; ctx.lineWidth = 3 / v.s; A.circle(ctx, pc[0], pc[1], p.shape.r * (1.2 + 1.6 * k)); ctx.stroke(); return; }
      if (g.type === 'in') { // eco de la pieza asentándose
        const e = 1 - ease(k);
        ctx.save(); ctx.globalAlpha = 0.5 * (1 - k); ctx.translate(pc[0], pc[1] - 30 * e); ctx.scale(1 + 0.14 * e, 1 + 0.14 * e); ctx.translate(-pc[0], -pc[1]);
        p.draw(ctx, { on: true, plugged: true, faulty: false, pads: null }, env); ctx.restore(); return;
      }
      // se levanta, gira un poco y vuela encogiéndose hasta la bandeja
      const lift = ease(Math.min(1, k / 0.28)), e = ease(G.clamp((k - 0.22) / 0.78, 0, 1));
      const x = pc[0] + (g.tx - pc[0]) * e, y = pc[1] + (g.ty - pc[1]) * e * e - 40 * lift * (1 - e), sc = (1 + 0.1 * lift) * (1 - 0.74 * e);
      ctx.save(); ctx.globalAlpha = k > 0.86 ? (1 - k) / 0.14 : 1;
      if (g.type === 'screw') { A.screw(ctx, x, y, p.shape.r * (1 + 0.5 * lift) * (1 - 0.4 * e), p.head, 0.4 + k * g.rot); ctx.restore(); return; }
      ctx.fillStyle = 'rgba(0,0,0,' + 0.22 * lift * (1 - e) + ')'; ctx.beginPath(); ctx.ellipse(pc[0], pc[1] + 8, 40, 14, 0, 0, TAU); ctx.fill(); // sombra que deja al despegarse
      ctx.translate(x, y); ctx.rotate(g.rot * e); ctx.scale(sc, sc); ctx.translate(-pc[0], -pc[1]);
      p.draw(ctx, { on: true, plugged: true, faulty: g.faulty, pads: null }, env); ctx.restore();
    });
    // calor y humo
    if (B.hold && B.hold.h.heat) { const pc = B.hold.h.at || partCenter(job.P[B.hold.id], B.hold.pad); A.glow(ctx, pc[0], pc[1], B.tool === 'bga' ? 70 : B.tool === 'hotair' ? 46 : 20, 'rgba(255,150,60,.75)'); }
    B.smoke = B.smoke.filter((s) => t - s.t0 < 900);
    B.smoke.forEach((s) => { const k = (t - s.t0) / 900; s.x += s.vx; s.y += s.vy; ctx.fillStyle = 'rgba(' + (s.col || '210,210,215') + ',' + (s.col ? 0.5 : 0.28) * (1 - k) + ')'; A.circle(ctx, s.x, s.y, s.r * (1 + k * 2)); ctx.fill(); });
    if (B.tool === 'thermal') drawThermal(t, job);
    if (B.flash) { // veredicto de la prueba: un pulso verde o rojo
      const k = (t - B.flash.t0) / 520;
      if (k >= 1) B.flash = null;
      else { ctx.strokeStyle = (B.flash.ok ? 'rgba(90,230,130,' : 'rgba(240,80,70,') + 0.8 * (1 - k) + ')'; ctx.lineWidth = (10 * (1 - k) + 2) / v.s; A.rr(ctx, -14 - 30 * k, -14 - 30 * k, dev.w + 28 + 60 * k, dev.h + 28 + 60 * k, 40); ctx.stroke(); }
    }
    // pista
    if (B.hint && B.hint.until > t && ((B.hint.step.part && dev.byId[B.hint.step.part]) || B.hint.step.at)) {
      const stp = B.hint.step, p = job.P[stp.part], pulse = 0.5 + 0.5 * Math.sin(t / 180);
      ctx.strokeStyle = 'rgba(155,226,143,' + (0.55 + 0.45 * pulse) + ')'; ctx.lineWidth = (3 + pulse * 2) / v.s; ctx.setLineDash([10 / v.s, 7 / v.s]); ctx.lineDashOffset = -t / 40;
      if (stp.at) { A.circle(ctx, stp.at[0], stp.at[1], stp.at[2] + 12 / v.s); ctx.stroke(); }
      else if (stp.pad != null) { const pc = partCenter(p, stp.pad); A.circle(ctx, pc[0], pc[1], pc[2] + 6 / v.s); ctx.stroke(); }
      else if (p.shape.r != null) { A.circle(ctx, p.shape.cx, p.shape.cy, p.shape.r + 10 / v.s); ctx.stroke(); }
      else if (p.shape.rx != null) { ctx.beginPath(); ctx.ellipse(p.shape.cx, p.shape.cy, p.shape.rx + 8, p.shape.ry + 8, 0, 0, Math.PI * 2); ctx.stroke(); }
      else { const sh = p.shape; A.rr(ctx, sh.x - 6, sh.y - 6, sh.w + 12, sh.h + 12, 12); ctx.stroke(); }
      ctx.setLineDash([]);
    } else if (B.hint && B.hint.until <= t) { B.hint = null; $('#guide').classList.add('hidden'); markGuide(); }
    ctx.restore();
    if (B.bath) drawBath(t);
    // indicador de pulsación
    if (B.hold) {
      const h = B.hold, frac = (t - h.t0) / h.h.dur, R = 30, { x, y } = holdSpot(h.x, h.y, R + 9);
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
    // móvil: el juego ocupa la pantalla tal cual. Más ancho que un móvil: se maqueta a 540 de ancho (con una proporción
    // de 3:4 como mucho) y se amplía hasta llenar la tableta, en vez de quedarse en una columna entre franjas negras
    const pw = document.body.clientWidth, ph = document.body.clientHeight;
    K = pw > 560 ? G.clamp(Math.min(pw / 540, ph / 720), 0.75, 3) : 1;
    app.style.width = K === 1 ? '' : '540px'; app.style.height = K === 1 ? '' : (ph / K) + 'px'; app.style.transform = K === 1 ? '' : 'scale(' + K + ')';
    W = Math.max(200, app.clientWidth); H = Math.max(300, app.clientHeight); dpr = Math.min((window.devicePixelRatio || 1) * K, K === 1 ? 2.5 : 3);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    A.dropCache('shop:'); A.dropCache('counter:'); A.dropCache('bench:');
    layoutBench(); fitHud();
  }
  window.addEventListener('resize', resize); window.addEventListener('orientationchange', () => setTimeout(resize, 200));
  function tickUrgent() {
    const u = B.job.urgent, left = Math.ceil(u.limit - (now() - u.t0) / 1000), el = $('#clock'); if (!el) return;
    if (left <= 0 && !u.late) { u.late = true; G.sfx('fail'); toast('Se acabó el tiempo: ya no hay plus de urgencia.', 'bad'); }
    const txt = u.late ? '⏱ tarde' : '⏱ ' + Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
    if (el.textContent !== txt) { el.textContent = txt; el.className = u.late || left <= 20 ? 'hot' : ''; }
  }
  function frame(t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (scene === 'bench' && B.job && B.job.urgent) tickUrgent();
    try { if (scene === 'bench' && B.job) drawBench(t); else drawCounter(t); } catch (err) { if (!frame.err) { frame.err = err; console.error(err); } }
    requestAnimationFrame(frame);
  }
  $('#btnStore').dataset.act = 'store'; $('#btnMenu').dataset.act = 'menu';
  $('#btnQuit').dataset.act = 'quit'; $('#btnHint').dataset.act = 'hint'; $('#btnManual').dataset.act = 'manual';
  $('#btnParts').dataset.act = 'parts'; $('#btnTest').dataset.act = 'test'; $('#btnDeliver').dataset.act = 'deliver';

  resize(); hud();
  if (S0.served === 0 && S0.done === 0) introSheet(); else if (dayOver()) nextOrDay(); else startCustomer();
  requestAnimationFrame(frame);

  // ganchos para pruebas automáticas
  /* ---------- botón «atrás» de Android y paso a segundo plano ---------- */
  // atrás cierra la hoja abierta, en el taller pregunta antes de abandonar y en el mostrador deja la app en segundo plano
  function goBack() {
    if ($('#adSim') || $('#adWait')) return 'ad';
    if (!$('#modal').classList.contains('hidden')) { if ($('#sheet').dataset.dismiss === '1' || $('#sheet [data-act="close"]')) closeSheet(); return 'sheet'; }
    if (scene === 'bench' && B.job) { ACT.quit(); return 'bench'; }
    G.native.minimize(); return 'home';
  }
  G.native.onBack(goBack);
  // al pasar a segundo plano se guarda; el reloj de un encargo urgente no corre mientras el juego no se ve.
  // Si la página se está cerrando o recargando no se guarda: reescribiría una partida recién borrada o sustituida.
  let hiddenAt = 0, leaving = false;
  window.addEventListener('pagehide', () => { leaving = true; });
  window.addEventListener('pageshow', () => { leaving = false; });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { hiddenAt = now(); if (!leaving) G.saveState(); return; }
    if (hiddenAt && B.job && B.job.urgent && !B.job.urgent.late) B.job.urgent.t0 += now() - hiddenAt;
    hiddenAt = 0;
  });
  G.ui = { B, C, ACT, CAST, resultSheet, enterBench, hitTest, drawDevice, startCustomer, pickFault, dressBotch, startBuyer, storeSheet, goBack, helperDone, view: () => ({ W, H, scene, K }), frameError: () => frame.err || null };
})();

/* PWA: caché sin conexión cuando se sirve por HTTPS (en un visor incrustado se ignora) */
(function () {
  try {
    if ('serviceWorker' in navigator && location.protocol === 'https:' && window.top === window && !G.ads.isNative()) navigator.serviceWorker.register('sw.js').catch(function () { });
  } catch (e) { /* ignorar */ }
})();
