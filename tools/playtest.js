// Prueba automática: node tools/playtest.js [carpeta-capturas]
// 1) resuelve todas las averías con el solucionador (sin atascos, sin errores)
// 2) juega el encargo tutorial con toques reales y hace capturas de cada aparato
// 3) repara cada avería con toques reales; 4) encargos con segunda avería oculta; 5) tienda, local y compradores
// 7) el aprendiz: pasarle un encargo, que no gaste turno, entrega, rotura y chapuza que vuelve en garantía
// 6) manual de taller, cubeta de ultrasonidos con la placa fuera, lecciones de los primeros días, equilibrio y duración (maestría, parte del día, decoración)
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), out = process.argv[2] || path.join(root, '.shots');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  if (process.env.SKIP && new RegExp(process.env.SKIP).test(p)) { res.writeHead(200, { 'Content-Type': 'text/javascript' }); return res.end(''); } // SKIP=regex: sirve vacíos esos ficheros (aparatos en obras)
  fs.readFile(path.join(root, p), (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
(async () => {
  fs.mkdirSync(out, { recursive: true });
  await new Promise((r) => server.listen(0, r));
  const url = 'http://localhost:' + server.address().port + '/' + (process.env.PAGE || 'index.html');
  const browser = await chromium.launch();
  // VIEW=768x1024 prueba el juego en otra pantalla (tableta, móvil pequeño) con los mismos toques
  const view = (process.env.VIEW || '').split('x').map(Number);
  const ctx = await browser.newContext(Object.assign({ ...devices['iPhone 13'] }, view.length === 2 && view[0] ? { viewport: { width: view[0], height: view[1] }, screen: { width: view[0], height: view[1] } } : {}));
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.goto(url); await page.waitForTimeout(400);
  let fail = 0;
  const shot = (n) => page.screenshot({ path: path.join(out, n + '.png') });
  // SHARD=i/n reparte las secciones lentas (3 y 4) entre n procesos en paralelo
  const [si, sn] = (process.env.SHARD || '0/1').split('/').map(Number), mine = (x, i) => i % sn === si;
  const only = process.env.ONLY || ''; // ONLY=mess SHARD=1/3: solo los encargos manoseados con toques reales (todos)

  // ---------- 1. lógica ----------
  const logic = await page.evaluate(() => {
    const G = window.G, res = [];
    for (const f of G.faults) {
      const targets = Array.isArray(f.part) ? f.part : [f.part];
      for (const tg of targets) {
        const own = ['hand'].concat(f.tools);
        const job = new G.Job(f, { rnd: () => (targets.indexOf(tg) + 0.01) / targets.length });
        let steps = 0, done = false, bad = '';
        while (steps++ < 400) {
          const st = job.solve(own);
          if (st.tool && !own.includes(st.tool)) { bad = 'necesita ' + st.tool + ' en ' + st.a + ':' + st.part; break; }
          const r = G.runStep(job, st);
          if (r.done) { done = true; break; }
          if (!r.ok) { bad = 'paso falló ' + st.a + ':' + (st.part || '') + ' → ' + (r.msg || ''); break; }
        }
        const rs = job.result();
        const ok = done && rs.works && job.assembled() && rs.stars === 5 && rs.missingScrews === 0 && job.target === tg;
        res.push({ id: f.id, tg, steps, ok, bad, net: rs.net });
      }
    }
    return res;
  });
  for (const r of logic) { if (!r.ok) { fail++; console.log('FALLO lógica', JSON.stringify(r)); } }
  console.log('lógica: ' + logic.filter((r) => r.ok).length + '/' + logic.length + ' averías resueltas; pasos máx ' + Math.max(...logic.map((r) => r.steps)));

  // ---------- 1b. segunda avería oculta: cada pareja posible con cada decisión ----------
  const pairs = await page.evaluate(() => {
    const G = window.G, all = G.tools.map((t) => t.id), out = { n: 0, bad: [] };
    const run = (job, how) => {
      let n = 0;
      while (n++ < 500) {
        const st = job.solve(all);
        if (st.a === 'decide' && how !== 'accepted') { job.decide(how); continue; }
        const r = G.runStep(job, st);
        if (r.done) return null;
        if (!r.ok) return 'falló ' + st.a + ':' + (st.part || '') + ' → ' + (r.msg || '');
      }
      return 'bucle';
    };
    for (const f of G.faults) for (const ex of G.extraFor(f, all, 9)) for (const how of ['accepted', 'gift', 'declined', 'ignored']) {
      out.n++;
      const job = new G.Job(f, { extra: ex }), q0 = job.quote, bad = run(job, how), r = job.result();
      const ok = !bad && r.works && r.stars === 5 && job.assembled() && r.missingScrews === 0 && r.second.state === how && (how !== 'accepted' || job.quote === q0 + ex.price);
      if (!ok) out.bad.push([f.id, ex.id, how, bad, r.stars, r.works].join(' · '));
    }
    return out;
  });
  pairs.bad.forEach((x) => { fail++; console.log('FALLO segunda avería', x); });
  console.log('segunda avería: ' + (pairs.n - pairs.bad.length) + '/' + pairs.n + ' combinaciones resueltas');

  // ---------- 1b'. segunda avería a ciegas: quien la arregla sin verla ni medirla (pide el recambio y lo monta) también tiene que poder cobrarla ----------
  const blind = await page.evaluate(() => {
    const G = window.G, all = G.tools.map((t) => t.id), out = { n: 0, bad: [] };
    for (const f of G.faults) for (const ex of G.extraFor(f, all, 6)) {
      const parts = [].concat(ex.part);
      for (let k = 0; k < parts.length; k++) {
        out.n++;
        const rnd = () => (k + 0.01) / parts.length;
        const real = new G.Job(f, { extra: ex, rnd, quote: f.price }), shadow = new G.Job(f, { extra: ex, rnd, quote: f.price });
        shadow.decide('gift'); // la sombra sabe lo que hay y da los pasos; al encargo real se le aplican sin medir ni decidir
        let n = 0, asked = false;
        while (n++ < 400) {
          const st = shadow.solve(all); if (!st) break;
          const done = G.runStep(shadow, st).done;
          if (st.a !== 'decide' && st.a !== 'inspect') G.runStep(real, st);
          real.spot(); if (real.extra.state !== 'hidden') { asked = true; break; }
          if (done) break;
        }
        if (!asked) out.bad.push(f.id + ' + ' + ex.id + (real.works().ok ? ': arreglada sin que el juego pregunte' : ': ni pregunta ni queda arreglada'));
        else { // y el aviso al probar dice si ya está cobrada
          real.decide('accepted', ex.price); const t = real.test();
          if (t.why === 'extra' && !/ya la paga/.test(t.msg)) out.bad.push(f.id + ' + ' + ex.id + ': al probar no dice que la segunda ya está cobrada');
        }
      }
    }
    return out;
  });
  blind.bad.slice(0, 20).forEach((x) => { fail++; console.log('FALLO segunda avería a ciegas', x); });
  console.log('segunda avería a ciegas: en ' + (blind.n - blind.bad.length) + '/' + blind.n + ' combinaciones el juego ofrece cobrarla');
  // presupuesto hecho para otra avería del mismo síntoma: al reparar la de verdad, el juego siempre se da cuenta (y te deja avisar)
  const wrongs = await page.evaluate(() => {
    const G = window.G, all = G.tools.map((t) => t.id), out = { n: 0, bad: [] }, grp = {};
    G.faults.forEach((f) => { if (f.grp) (grp[f.grp] = grp[f.grp] || []).push(f); });
    for (const k in grp) for (const real of grp[k]) for (const guess of grp[k]) {
      if (real === guess) continue; out.n++;
      const job = new G.Job(real, { quote: guess.price }); job.wrong = { from: guess, q0: guess.price, state: 'hidden', paid: 0 };
      job.spotWrong(); let found = job.wrong.state === 'found', n = 0, done = false;
      while (!done && n++ < 500) {
        const st = job.solve(all), r = G.runStep(job, st); job.spotWrong();
        if (job.wrong.state === 'found') found = true;
        if (r.done) done = true; else if (!r.ok) break;
      }
      if (!found || !done) out.bad.push([real.id, 'presupuestado como', guess.id, found ? 'detectado' : 'NO detectado', done ? 'resuelto' : 'sin resolver'].join(' · '));
    }
    return out;
  });
  wrongs.bad.forEach((x) => { fail++; console.log('FALLO presupuesto equivocado', x); });
  console.log('presupuesto equivocado: ' + (wrongs.n - wrongs.bad.length) + '/' + wrongs.n + ' casos en los que se descubre la avería real al repararla');

  // ---------- 1c. aparato manoseado: cada estropicio posible de cada avería, de uno en uno, por parejas y en lotes como los reparte el juego ----------
  const botch = await page.evaluate(() => {
    const G = window.G, all = G.tools.map((t) => t.id), bad = [], out = { n: 0, kinds: {}, none: 0 };
    let seed = 12345; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    const inShape = (sh, x, y) => (sh.r != null ? Math.hypot(x - sh.cx, y - sh.cy) <= sh.r : sh.rx != null ? Math.hypot((x - sh.cx) / sh.rx, (y - sh.cy) / sh.ry) <= 1 : x >= sh.x && x <= sh.x + sh.w && y >= sh.y && y <= sh.y + sh.h);
    const run = (job, how) => {
      let n = 0;
      while (n++ < 600) {
        const st = job.solve(all);
        if (st.a === 'botch' && how !== 'accepted') { job.decideBotch(how); continue; }
        const r = G.runStep(job, st);
        if (r.done) return '';
        if (r.ok === false && st.a !== 'test') return 'falló ' + st.a + ':' + (st.part || '') + ' → ' + (r.msg || '');
      }
      return 'bucle';
    };
    const check = (f, list, k, nT, how, tag) => {
      out.n++;
      const bt = { src: 'self', list }, job = new G.Job(f, { rnd: () => (k + 0.01) / nT, botch: bt }), clean = new G.Job(f, { rnd: () => (k + 0.01) / nT }), q0 = job.quote;
      let n = 0; while (n++ < 600 && !G.runStep(clean, clean.solve(all)).done);
      const why = run(job, how); if (why) return bad.push(tag + ': ' + why);
      const r = job.result(), skip = how === 'declined' || how === 'left', price = G.botchPrice(f, bt), cov = list.filter((d) => d.kind === 'cover').reduce((t, d) => t + G.coverPrice(job.P[d.items[0]]), 0);
      if (!r.works || r.stars !== 5 || r.mistakes.length || r.missingScrews || !job.assembled() || r.risk.p > 0) return bad.push(tag + ': ' + r.stars + '★ funciona ' + r.works + ' ' + r.mistakes.join(' | ') + ' riesgo ' + r.risk.cause);
      job.botch.list.forEach((d) => {
        const left = job.defLeft(d), keep = skip && G.botchKeeps(d.kind);
        if (!d.seen) bad.push(tag + ': ' + d.kind + ' no llegó a verse');
        if (keep ? !left : left) bad.push(tag + ': ' + d.kind + (keep ? ' se arregló y se quedaba como vino' : ' sin arreglar'));
        if (d.kind === 'junk' && !inShape(job.P[d.items[0]].shape, d.at[0], d.at[1])) bad.push(tag + ': lo suelto cae fuera de la placa');
      });
      if (job.quote !== (how === 'accepted' ? G.cents(q0 + price) : q0)) bad.push(tag + ': precio ' + q0 + ' → ' + job.quote);
      if (job.spent !== G.cents(clean.spent + (skip ? 0 : cov)) || price <= cov) bad.push(tag + ': gasto ' + job.spent + ' (limpio ' + clean.spent + ', tapa ' + cov + ', recargo ' + price + ')');
      if (job.tray.some((it) => it.isNew)) bad.push(tag + ': sobra un recambio nuevo');
    };
    const variants = (f, o) => (o.pool.length > o.n ? [o.pool.slice(0, o.n), o.pool.slice(-o.n)] : [o.pool.slice()]).map((items) => {
      const d = { kind: o.kind, items }; if (o.kind === 'solder') d.pads = [0, 1].slice(0, o.pads);
      if (o.kind === 'junk') { const m = G.botchMake(f, o, rnd); d.at = m.at; d.what = m.what; }
      return d;
    });
    G.faults.forEach((f) => {
      const opts = G.botchOptions(f, all), targets = [].concat(f.part), nT = targets.length; if (!opts.length) { out.none++; return; }
      opts.forEach((o) => { out.kinds[o.kind] = 1; });
      opts.forEach((o) => variants(f, o).forEach((d) => targets.forEach((tg, k) => ['accepted', 'gift', 'declined', 'left'].forEach((how) => check(f, [d], k, nT, how, f.id + ' [' + o.kind + ' ' + d.items.join('+') + ' ' + how + ' → ' + tg + ']')))));
      for (let i = 0; i < opts.length; i++) for (let j = i + 1; j < opts.length; j++) {
        const A = opts[i], B = opts[j]; if (A.kind === B.kind || A.touch.some((t) => B.touch.includes(t))) continue;
        const da = variants(f, A)[0], db = variants(f, B)[0];
        targets.forEach((tg, k) => ['accepted', 'declined'].forEach((how) => check(f, [da, db], k, nT, how, f.id + ' [' + A.kind + ' ' + da.items + ' + ' + B.kind + ' ' + db.items + ' ' + how + ' → ' + tg + ']')));
      }
      for (let n = 0; n < 16; n++) { const src = n % 2 ? 'shop' : 'self', bt = G.botchFor(f, all, src, rnd); if (bt) check(f, bt.list, n % nT, nT, ['accepted', 'gift', 'declined', 'left'][n % 4], f.id + ' [lote ' + src + ' ' + bt.list.map((d) => d.kind + ' ' + d.items).join(' + ') + ']'); }
      // con las herramientas del primer día no sale nada que no sepas arreglar
      G.botchOptions(f, ['hand', 'ph']).forEach((o) => { if (o.kind === 'solder' || o.kind === 'flux') bad.push(f.id + ': ofrece ' + o.kind + ' sin la herramienta'); });
    });
    out.bad = bad.slice(0, 30); out.nbad = bad.length; out.kinds = Object.keys(out.kinds).length;
    return out;
  });
  botch.bad.forEach((x) => { fail++; console.log('FALLO aparato manoseado', x); });
  if (botch.kinds !== 11) { fail++; console.log('FALLO aparato manoseado: solo salen ' + botch.kinds + ' tipos de estropicio de 11'); }
  console.log('aparato manoseado: ' + (botch.n - botch.nbad) + '/' + botch.n + ' combinaciones resueltas con 5 ★ (11 tipos de estropicio; ' + botch.none + ' averías sin ninguno posible)');

  // el aprendiz: resuelve con sus recambios todo lo que se le puede pasar, nunca pierde dinero en una entrega buena y con oficio falla menos
  const helperChk = await page.evaluate(() => {
    const G = window.G, all = G.tools.map((t) => t.id), out = { n: 0, bad: [] }, at = (n) => ({ tools: all, helperOk: n, local: 2 });
    G.faults.forEach((f) => {
      const lv = [0, 4, 12].map((n) => G.helperCan(f, at(n))), rk = [0, 4, 12].map((n) => G.helperRisk(f, at(n)));
      if (f.tier > 3) { if (lv.some(Boolean)) out.bad.push(f.id + ': nivel ' + f.tier + ' y se le puede pasar'); return; }
      out.n++;
      if (!lv[2] || (f.tier <= 2 && !lv[0]) || (f.tier === 3 && lv[0])) out.bad.push(f.id + ': niveles ' + lv);
      if (!(rk[0] > rk[1] && rk[1] > rk[2] && rk[2] > 0 && rk[0] < 0.5)) out.bad.push(f.id + ': riesgos ' + rk);
      const j = new G.Job(f, {}); let n = 0, done = false; while (n++ < 300 && !(done = G.runStep(j, j.solve(all)).done));
      if (!done) out.bad.push(f.id + ': no lo termina'); else if (j.spent >= Math.round(f.price * 0.8)) out.bad.push(f.id + ': los recambios (' + j.spent + ') se comen el precio de amigo');
    });
    return out;
  });
  helperChk.bad.forEach((x) => { fail++; console.log('FALLO aprendiz', x); });
  console.log('aprendiz: ' + (helperChk.n - helperChk.bad.length) + '/' + helperChk.n + ' averías que se le pueden pasar las resuelve con margen; las de soldadura, nunca');

  // el aprendiz en un taller con fama: mientras tiene un hueco libre entra trabajo de su nivel; sin aprendiz u ocupado, todo sigue como estaba
  const draw = await page.evaluate(() => {
    const G = window.G, s = G.state, keys = ['tools', 'tutorial', 'rep', 'served', 'done', 'local', 'mast', 'ev', 'svc', 'helperJobs', 'helperOk', 'lastFault'], keep = {};
    keys.forEach((k) => { keep[k] = s[k] === undefined ? undefined : JSON.parse(JSON.stringify(s[k])); });
    s.tools = G.tools.map((t) => t.id); s.tutorial = false; s.rep = 300; s.served = 50; s.done = 300; s.local = 2; s.ev = null;
    s.mast = {}; Object.keys(G.devices).forEach((d) => { s.mast[d] = 30; });
    const N = 3000, busy = [{ cust: { name: 'X' }, dev: 'bulb', fault: 'bulb-led', quote: 10, due: 99999 }];
    const run = (svc, jobs, ok) => { s.svc = svc; s.helperJobs = jobs; s.helperOk = ok; let n = 0; for (let i = 0; i < N; i++) { const f = G.ui.pickFault(); s.lastFault = f.id; if (G.helperCan(f, s)) n++; } return n / N; };
    const out = { none: run([], [], 0), free: run(['helper'], [], 0), busy: run(['helper'], busy, 0), free2: run(['helper'], [], 3), none2: run([], [], 3), want: G.HELPER.draw };
    keys.forEach((k) => { if (keep[k] === undefined) delete s[k]; else s[k] = keep[k]; });
    return out;
  });
  const pct = (x) => Math.round(x * 100) + ' %';
  if (!(draw.none < 0.17)) { fail++; console.log('FALLO aprendiz: sin aprendiz, con mucha fama lo básico debería ser raro y es ' + pct(draw.none)); }
  if (!(draw.free > draw.want - 0.05 && draw.free < draw.want + 0.06)) { fail++; console.log('FALLO aprendiz: libre y novato debería tocarle ~' + pct(draw.want) + ' de los clientes y le toca ' + pct(draw.free)); }
  if (Math.abs(draw.busy - draw.none) > 0.04) { fail++; console.log('FALLO aprendiz: ocupado no debería atraer más trabajo básico (' + pct(draw.busy) + ' frente a ' + pct(draw.none) + ')'); }
  if (!(draw.free2 > draw.want - 0.05 && draw.free2 >= draw.none2 - 0.04)) { fail++; console.log('FALLO aprendiz: con soltura y libre le toca ' + pct(draw.free2) + ' (sin aprendiz ' + pct(draw.none2) + ')'); }
  console.log('aprendiz con fama 300: sin él lo básico es el ' + pct(draw.none) + ' de los clientes; libre, le toca el ' + pct(draw.free) + ' (con soltura, el ' + pct(draw.free2) + '); ocupado, el ' + pct(draw.busy));

  // ---------- 2. flujo real con toques ----------
  await shot('01-intro');
  await page.click('[data-act="start"]'); await page.waitForTimeout(1300); await shot('02-cliente');
  await page.click('[data-act="examine"]'); await page.waitForTimeout(350); await shot('03-presupuesto');
  await page.click('[data-act="quote"][data-arg="low"]'); await page.waitForTimeout(300);
  await page.click('[data-act="bench"]'); await page.waitForTimeout(400); await shot('04-taller');
  const stepInfo = () => page.evaluate(() => {
    const G = window.G, B = G.ui.B, job = B.job, st = job.solve(); let pt = null;
    if (st.at) { // lo que anda suelto dentro no es una pieza: es un punto sobre la placa
      const v = B.view, r = document.querySelector('#cv').getBoundingClientRect(), K = G.ui.view().K || 1, h = G.ui.hitTest(st.at[0], st.at[1], st.tool);
      pt = { x: r.left + (v.ox + st.at[0] * v.s) * K, y: r.top + (v.oy + st.at[1] * v.s) * K, free: !!(h && (h.junk || h.trace)) };
    } else if (st.part) {
      const p = job.P[st.part], v = B.view; let x, y;
      if (st.pad != null) { x = p.pads[st.pad].x; y = p.pads[st.pad].y; } else if (p.shape.r != null || p.shape.rx != null) { x = p.shape.cx; y = p.shape.cy; } else { x = p.shape.x + p.shape.w / 2; y = p.shape.y + p.shape.h / 2; }
      // si el centro lo tapa otra pieza, busca un punto libre dentro de la forma
      const free = (px, py) => { const h = G.ui.hitTest(px, py, st.tool); return h && h.id === st.part && (st.pad == null || h.pad === st.pad); };
      if (!free(x, y) && p.shape.rx != null) { outer: for (const k of [0.45, 0.7, 0.9]) for (let a = 0; a < 6.3; a += 0.3) { const px = p.shape.cx + Math.cos(a) * p.shape.rx * k, py = p.shape.cy + Math.sin(a) * p.shape.ry * k; if (free(px, py)) { x = px; y = py; break outer; } } }
      if (!free(x, y) && p.shape.r == null && p.shape.rx == null) { outer: for (let i = 1; i < 10; i++) for (let j = 1; j < 10; j++) { const px = p.shape.x + p.shape.w * i / 10, py = p.shape.y + p.shape.h * j / 10; if (free(px, py)) { x = px; y = py; break outer; } } }
      if (!free(x, y) && p.shape.r != null) { for (let a = 0; a < 6.3; a += 0.4) { const px = p.shape.cx + Math.cos(a) * p.shape.r * 0.8, py = p.shape.cy + Math.sin(a) * p.shape.r * 0.8; if (free(px, py)) { x = px; y = py; break; } } }
      const r = document.querySelector('#cv').getBoundingClientRect();
      const K = G.ui.view().K || 1; // en tableta la interfaz va ampliada
      pt = { x: r.left + (v.ox + x * v.s) * K, y: r.top + (v.oy + y * v.s) * K, free: free(x, y) };
    }
    return { st, pt, text: job.stepText(st) };
  });
  async function playJob(label, shots, how) {
    let n = 0;
    await page.evaluate(() => { window.G.ui.C.result = null; });
    while (n++ < 400) {
      // la hoja de la segunda avería salta en cuanto se ve la pieza, aunque la reparación principal siga a medias
      // presupuestaste otra avería y ya se ve la de verdad: el bot la hace por lo pactado
      if (await page.locator('[data-act="wrong"][data-arg="keep"]').first().isVisible().catch(() => false)) { await page.click('[data-act="wrong"][data-arg="keep"]'); await page.waitForTimeout(120); continue; }
      if (await page.locator('[data-act="extra"]').first().isVisible().catch(() => false)) { await page.click('[data-act="extra"][data-arg="' + (how || 'gift') + '"]'); await page.waitForTimeout(120); continue; }
      // ya lo habían abierto: la hoja salta al ver el primer estropicio
      if (await page.locator('[data-act="botch"]').first().isVisible().catch(() => false)) { await page.click('[data-act="botch"][data-arg="' + (how === 'ignored' ? 'left' : how || 'gift') + '"]'); await page.waitForTimeout(120); continue; }
      const { st, pt, text } = await stepInfo();
      if (st.tool) { const sel = '.tool[data-arg="' + st.tool + '"]'; if (!(await page.$(sel))) { console.log('FALLO UI: falta herramienta', st.tool); fail++; return; } await page.click(sel); }
      if (st.a === 'view') await page.click('#views [data-arg="' + st.view + '"]'); // placa base o gráfica fuera del PC: su pestaña
      else if (st.a === 'buy') { await page.click('#btnParts'); await page.waitForTimeout(150); await page.click('[data-act="buypart"][data-arg="' + st.part + '"]'); }
      else if (st.a === 'install') await page.click('#tray [data-act="install"][data-arg="' + st.item + '"]');
      else if (st.a === 'bath') { await page.click('#tray [data-act="install"][data-arg="' + st.item + '"]'); await page.waitForTimeout(2800); }
      else if (st.a === 'test') await page.click('#btnTest');
      else if (st.a === 'decide') { await page.click('[data-act="extra"][data-arg="' + (how || 'gift') + '"]'); await page.waitForTimeout(120); }
      else if (st.a === 'botch') { await page.click('[data-act="botch"][data-arg="' + (how === 'ignored' ? 'left' : how || 'gift') + '"]'); await page.waitForTimeout(120); }
      else if (st.a === 'deliver') { if (shots) await shot(label + '-listo'); await page.click('#btnDeliver'); break; }
      else {
        if (!pt.free) { console.log('FALLO UI: objetivo tapado', label, JSON.stringify(st)); fail++; return; }
        await page.mouse.move(pt.x, pt.y); await page.mouse.down();
        const hold = await page.evaluate(() => { const h = window.G.ui.B.hold; return h ? { mode: h.h.mode, dur: h.h.dur } : null; });
        if (hold) await page.waitForTimeout(hold.mode === 'gauge' ? hold.dur * 0.65 : hold.dur + 120);
        await page.mouse.up();
      }
      await page.waitForTimeout(60);
      const after = await page.evaluate(() => JSON.stringify(window.G.ui.B.job.solve()));
      if (after === JSON.stringify(st)) { console.log('FALLO UI: sin avance en', label, text); fail++; await shot(label + '-atasco'); return; }
    }
    // paso de cobro: contar el dinero (o negar el fiado) hasta llegar a la hoja de resultado
    const vis = (sel) => page.locator(sel).first().isVisible().catch(() => false);
    for (let i = 0; i < 60 && !(await vis('[data-act="nextcust"]')); i++) {
      for (const sel of ['[data-act="cash"][data-arg="ok"]', '[data-act="fiado"][data-arg="no"]']) if (await vis(sel)) await page.click(sel, { timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(200);
    }
    const res = await page.evaluate(() => window.G.ui.C.result);
    if (!res || !res.works || res.stars !== 5) { fail++; console.log('FALLO UI resultado', label, JSON.stringify(res)); }
    else console.log('UI ok: ' + label + ' en ' + n + ' pasos, beneficio ' + res.net + ' €' + (res.cost && res.cost.consVal ? ' (real ' + res.real + ' €)' : ''));
    // desglose de costes del resumen: cuadra con lo cobrado y se enseña
    const ck = await page.evaluate(() => {
      const G = window.G, r = G.ui.C.result, k = r && r.cost, h = document.querySelector('#sheet').innerHTML;
      if (!k) return 'el resultado no trae desglose de costes';
      if (G.cents(k.partsVal + k.rushVal) !== G.cents(r.spent)) return 'recambios ' + G.cents(k.partsVal + k.rushVal) + ' € ≠ descontados ' + r.spent + ' €';
      if (r.real !== G.cents(r.net - k.consVal)) return 'beneficio real ' + r.real + ' € ≠ ' + r.net + ' − ' + k.consVal;
      if (k.consVal && !(/Beneficio real/.test(h) && /Fungibles del cajón/.test(h))) return 'gastó fungibles y el resumen no los enseña';
      if (k.parts.some((x) => h.indexOf('Recambio: ' + x.name) < 0)) return 'el resumen no nombra el recambio';
      if (k.rush.some((x) => h.indexOf('Pedido urgente: ' + x.name) < 0)) return 'el resumen no enseña el pedido urgente de fungibles';
      // lo pedido con urgencia en el encargo ya va entero en «Pedido urgente»: lo que se gasta de ahí no vuelve a contar como del cajón
      const f = G.ui.B.job && G.ui.B.job.fault, est = f && G.consValue(G.consEstimate(f, G.tools.map((t) => t.id)));
      if (f && !G.ui.B.job.extra && !k.rush.length && est && !k.consVal) return 'el presupuesto estimaba ' + est + ' € de fungibles y no se ha gastado nada';
      return '';
    });
    if (ck) { fail++; console.log('FALLO costes', label + ':', ck); }
    if (shots) await shot(label + '-resultado');
  }
  await playJob('05-tutorial', true);

  // ---------- 3. cada avería con toques reales, con todas las herramientas ----------
  // con alfombrilla y atornillador eléctrico los tornillos van más rápido: la prueba dura la mitad
  const ids = await page.evaluate(() => { const s = window.G.state; s.tools = window.G.tools.map((t) => t.id); s.tutorial = false; s.perks = ['mat']; s.ups = ['edriver']; return window.G.faults.map((f) => f.id); });
  const pick = process.env.FAULTS ? new RegExp(process.env.FAULTS) : null; // FAULTS=regex: solo esas averías
  for (const id of ids.filter((x, i) => !only && mine(x, i) && (!pick || pick.test(x)))) {
    await page.evaluate((fid) => {
      const G = window.G; document.querySelector('#modal').classList.add('hidden'); G.state.cons = {};
      G.ui.C.cust = G.ui.C.cust || { name: 'Test', look: {}, gen: 0 }; G.ui.C.fault = G.faultById(fid); G.ui.C.level = 'fair';
      G.ui.enterBench(new G.Job(G.faultById(fid)));
    }, id);
    await page.waitForTimeout(250);
    await shot('dev-' + id + '-a');
    // abre hasta dejar a la vista la pieza averiada y captura
    await page.evaluate(() => { const G = window.G, job = G.ui.B.job; let n = 0; while (n++ < 60 && !job.visible(job.target)) G.runStep(job, job.solve()); });
    await page.waitForTimeout(350);
    await shot('dev-' + id + '-b');
    await page.evaluate((fid) => { const G = window.G; G.state.cons = {}; G.ui.enterBench(new G.Job(G.faultById(fid))); }, id);
    await playJob(id, false);
    await page.evaluate(() => document.querySelector('#modal').classList.add('hidden'));
  }
  // ---------- 4. encargos con segunda avería, con toques reales ----------
  const duo = await page.evaluate(() => {
    const G = window.G, all = G.tools.map((t) => t.id), seen = {}, out = [];
    for (const f of G.faults) { if (seen[f.dev]) continue; const ex = G.extraFor(f, all, 9)[0]; if (ex) { seen[f.dev] = 1; out.push([f.id, ex.id]); } }
    return out;
  });
  const HOW = ['call', 'gift', 'ignored'];
  for (let i = 0; i < duo.length; i++) {
    if (only || !mine(0, i)) continue;
    await page.evaluate((d) => {
      const G = window.G; document.querySelector('#modal').classList.add('hidden'); G.state.cons = {};
      G.ui.C.cust = G.ui.C.cust || { name: 'Test', look: {}, gen: 0 }; G.ui.C.fault = G.faultById(d[0]); G.ui.C.level = 'fair';
      G.ui.enterBench(new G.Job(G.faultById(d[0]), { extra: G.faultById(d[1]) }));
    }, duo[i]);
    await page.waitForTimeout(250);
    await playJob(duo[i].join('+') + ' (' + HOW[i % 3] + ')', false, HOW[i % 3]);
    const sec = await page.evaluate(() => { const r = window.G.ui.C.result; return r && r.second ? r.second.state : null; });
    const want = { call: ['accepted', 'declined'], gift: ['gift'], ignored: ['ignored'] }[HOW[i % 3]];
    if (!want.includes(sec)) { fail++; console.log('FALLO segunda avería UI', duo[i].join('+'), 'estado', sec); }
    await page.evaluate(() => document.querySelector('#modal').classList.add('hidden'));
  }

  // ---------- 4b. aparatos manoseados, con toques reales: un encargo por aparato, rotando el estropicio principal, el origen y la decisión ----------
  const KINDS = ['screws', 'stripped', 'plug', 'loose', 'cover', 'solder', 'flux', 'junk', 'chewed', 'scratch', 'trace'];
  const mess = await page.evaluate((KINDS) => {
    const G = window.G, all = G.tools.map((t) => t.id), seen = {}, out = [];
    for (const f of G.faults) {
      const want = KINDS[out.length % KINDS.length], opts = G.botchOptions(f, all);
      if (seen[f.dev] || !opts.some((o) => o.kind === want)) continue;
      seen[f.dev] = 1; out.push([f.id, want]);
    }
    return out;
  }, KINDS);
  const BHOW = ['call', 'gift', 'ignored'];
  for (let i = 0; i < mess.length; i++) {
    if (!mess[i] || !(only === 'mess' || mine(0, i))) continue;
    const how = BHOW[i % 3], src = i % 2 ? 'shop' : 'self';
    const made = await page.evaluate(([fid, want, src, i]) => {
      const G = window.G, f = G.faultById(fid), all = G.tools.map((t) => t.id), opts = G.botchOptions(f, all);
      let seed = 77 + i; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
      // el estropicio que toca, más otro que no lo pise (y un tercero si viene de otro taller)
      const first = opts.find((o) => o.kind === want), list = [G.botchMake(f, first, rnd)], used = first.touch.slice(), kinds = [want];
      for (const o of opts) { if (list.length >= (src === 'shop' ? 3 : 2)) break; if (kinds.includes(o.kind) || o.touch.some((t) => used.includes(t))) continue; list.push(G.botchMake(f, o, rnd)); kinds.push(o.kind); used.push.apply(used, o.touch); }
      document.querySelector('#modal').classList.add('hidden'); G.state.cons = {};
      G.ui.C.cust = G.ui.C.cust || { name: 'Test', look: {}, gen: 0 }; G.ui.C.fault = f; G.ui.C.level = 'fair';
      G.ui.enterBench(new G.Job(f, { botch: { src, told: src === 'shop' ? 'shop' : 'yes', list } }));
      return kinds;
    }, [mess[i][0], mess[i][1], src, i]);
    await page.waitForTimeout(250);
    if (i < KINDS.length) await shot('manoseado-' + mess[i][1] + '-a');
    const label = mess[i][0] + ' manoseado [' + made.join('+') + '] (' + how + ')';
    await playJob(label, false, how);
    const rb = await page.evaluate(() => { const r = window.G.ui.C.result; return r ? { st: r.botch && r.botch.state, left: r.botch && r.botch.left, kept: r.botch && r.botch.kept, seen: r.botch && r.botch.seen, n: r.botch && r.botch.n, stars: r.stars, works: r.works, rescue: !!(r.botch && r.botch.rescue), thanks: !!(r.botch && r.botch.thanks), h: document.querySelector('#sheet').textContent } : null; });
    const wantSt = { call: ['accepted', 'declined'], gift: ['gift'], ignored: ['left'] }[how];
    if (!rb || !rb.works || rb.stars !== 5 || !wantSt.includes(rb.st) || rb.seen !== rb.n || rb.left !== rb.kept) { fail++; console.log('FALLO manoseado UI', label, JSON.stringify(rb && { st: rb.st, left: rb.left, kept: rb.kept, seen: rb.seen, n: rb.n, stars: rb.stars, works: rb.works })); }
    else {
      if (!/estropicio/.test(rb.h)) { fail++; console.log('FALLO manoseado UI: el resumen no lo menciona', label); }
      if ((src === 'shop') !== rb.rescue) { fail++; console.log('FALLO manoseado UI: fama por rescatarlo de otro taller', label, rb.rescue); }
      if ((how === 'gift') !== rb.thanks) { fail++; console.log('FALLO manoseado UI: agradecimiento del regalo', label, rb.thanks); }
    }
    await page.evaluate(() => document.querySelector('#modal').classList.add('hidden'));
  }

  // ---------- 5. la tienda: productos, compradores, local, servicios y objetivos ----------
  if (si === 0) {
  const expect = (ok, what) => { if (!ok) { fail++; console.log('FALLO tienda:', what); } };
  const S = () => page.evaluate(() => { const s = window.G.state; return { money: s.money, goods: s.goods || {}, sold: s.sold || 0, local: s.local || 0, svc: s.svc || [], ups: s.ups || [], claimed: (s.claimed || []).length, rent: window.G.rentFor(s).total, cap: window.G.dayCapFor(s), cons: s.cons || {} }; });
  // fungibles: sin alcohol la brocha no limpia; el pedido urgente lo repone, cuesta más y se descuenta del encargo
  await page.evaluate(() => {
    const G = window.G; document.querySelector('#modal').classList.add('hidden'); G.state.cons = { iso: 0 };
    const job = new G.Job(G.faultById('con-dust')); let n = 0; while (n++ < 80 && !job.visible(job.target)) G.runStep(job, job.solve());
    G.ui.C.cust = G.ui.C.cust || { name: 'Test', look: {}, gen: 0 }; G.ui.C.fault = job.fault; G.ui.C.level = 'fair'; G.ui.enterBench(job);
  });
  await page.waitForTimeout(250);
  const J = () => page.evaluate(() => { const j = window.G.ui.B.job; return { dirty: !!j.st[j.target].dirty, spent: j.spent, iso: window.G.consLeft('iso') }; });
  const scrub = async () => { const { st, pt } = await stepInfo(); await page.click('.tool[data-arg="' + st.tool + '"]'); await page.mouse.move(pt.x, pt.y); await page.mouse.down(); await page.waitForTimeout(1750); await page.mouse.up(); await page.waitForTimeout(120); };
  await scrub(); let c1 = await J(); expect(c1.dirty && c1.iso === 0, 'sin alcohol, la brocha no debe limpiar ' + JSON.stringify(c1));
  await shot('fungible-agotado');
  await page.click('#btnParts'); await page.waitForTimeout(150); await shot('fungible-recambios');
  await page.click('[data-act="rushcons"][data-arg="iso"]'); await page.waitForTimeout(150);
  let c2 = await J(); expect(c2.iso === 8 && c2.spent === 6, 'pedido urgente de alcohol: 8 usos y 6 € al encargo ' + JSON.stringify(c2));
  await scrub(); let c3 = await J(); expect(!c3.dirty && c3.iso === 7, 'con alcohol limpia y gasta un uso ' + JSON.stringify(c3));
  await playJob('fungibles', false);
  const rk = await page.evaluate(() => window.G.ui.C.result && window.G.ui.C.result.cost);
  expect(rk && rk.rushVal === 6 && rk.consVal === 0, 'el resumen cuenta el pedido urgente (6 €) y no vuelve a cobrar el alcohol que salió de él ' + JSON.stringify(rk));
  await page.evaluate(() => { const G = window.G, s = G.state; document.querySelector('#modal').classList.add('hidden'); s.money = 5000; s.rep = 40; s.done = Math.max(s.done || 0, 12); s.goods = {}; G.ui.storeSheet('goods'); });
  let a0 = await S();
  await page.click('[data-act="buygood"][data-arg="air"]'); await page.click('[data-act="buygood"][data-arg="cable"]');
  let a1 = await S(); expect(a1.goods.air === 1 && a1.goods.cable === 1 && a1.money < a0.money, 'comprar productos');
  await shot('tienda-productos');
  await page.click('.tab[data-arg="local"]'); await page.waitForTimeout(120); await shot('tienda-local');
  await page.click('[data-act="movelocal"]'); await page.waitForTimeout(150);
  let a2 = await S(); expect(a2.local === 1 && a2.rent > a1.rent && a2.cap > a1.cap, 'mudarse: más alquiler y más clientes ' + JSON.stringify([a1, a2]));
  await page.click('[data-act="svc"][data-arg="pickup"]'); await page.waitForTimeout(120);
  let a3 = await S(); expect(a3.svc.includes('pickup') && a3.rent > a2.rent && a3.cap > a2.cap, 'contratar recogida a domicilio');
  await page.click('.tab[data-arg="tools"]'); await page.waitForTimeout(120);
  await page.click('[data-act="buyup"][data-arg="coffee"]'); await page.waitForTimeout(120);
  let a4 = await S(); expect(a4.ups.includes('coffee'), 'comprar mejora de taller');
  await page.evaluate(() => { window.G.state.cons = { tin: 3 }; window.G.ui.storeSheet('tools'); }); await page.waitForTimeout(120);
  await page.click('[data-act="buycons"][data-arg="tin"]'); await page.waitForTimeout(120);
  let a4b = await S(); expect(a4b.cons.tin === 23 && a4b.money === a4.money - 5, 'reponer estaño en la tienda ' + JSON.stringify(a4b.cons)); await shot('tienda-fungibles');
  a4 = a4b;
  await page.click('.tab[data-arg="goals"]'); await page.waitForTimeout(120); await shot('tienda-objetivos');
  if (await page.$('[data-act="claim"]')) { await page.click('[data-act="claim"]'); await page.waitForTimeout(120); const a5 = await S(); expect(a5.claimed === a4.claimed + 1 && a5.money > a4.money, 'cobrar un objetivo'); }
  else expect(false, 'no hay ningún objetivo cobrable tras las reparaciones de la prueba');
  // un comprador pide algo que NO hay: sales a por ello con él esperando y, al volver, se lo vendes
  await page.evaluate(() => { const G = window.G; document.querySelector('#modal').classList.add('hidden'); G.state.goods = {}; G.ui.C.cust = null; G.ui.C.phase = 'idle'; G.ui.startBuyer(); });
  await page.waitForTimeout(1300); await shot('comprador-sin-genero');
  const want = await page.evaluate(() => window.G.ui.C.buy.id), before = await S();
  expect(!(await page.$('[data-act="sell"]')) && !!(await page.$('[data-act="buyergo"]')), 'sin género: debe ofrecer ir a por él, no venderlo');
  await page.click('[data-act="buyergo"]'); await page.waitForTimeout(150);
  await page.click('[data-act="buygood"][data-arg="' + want + '"]'); await page.waitForTimeout(120);
  await page.click('#sheet [data-act="close"]'); await page.waitForTimeout(150); await shot('comprador');
  if (await page.$('[data-act="sell"]')) { await page.click('[data-act="sell"]'); await page.waitForTimeout(300); const af = await S(); expect(af.sold === before.sold + 1 && !af.goods[want], 'vender lo recién comprado ' + want); }
  else expect(false, 'tras comprar ' + want + ' con el cliente esperando, el botón de vender no aparece');
  await page.waitForTimeout(3400);
  console.log('tienda: fungibles, productos, mudanza, servicio, mejora, objetivo y comprador comprobados');
  }

  // ---------- 6. manual de taller, cubeta fuera del aparato y lecciones de los primeros días ----------
  if (si === sn - 1) {
  const expect = (ok, what) => { if (!ok) { fail++; console.log('FALLO manual/tutorial:', what); } };
  const vis = (sel) => page.locator(sel).first().isVisible().catch(() => false);
  // a) todos los manuales, página a página
  const man = await page.evaluate(() => {
    const G = window.G, A = G.ui.ACT, bad = [], sheet = document.querySelector('#sheet'); let pages = 0;
    document.querySelector('#modal').classList.add('hidden');
    for (const id of ['basics'].concat(Object.keys(G.devices))) {
      A.manopen(id);
      // el PC trae además una página por dentro de la placa base y otra de la gráfica, antes de los síntomas
      const ex = id !== 'basics' && G.devices[id].views ? Object.keys(G.devices[id].views).length - 1 : 0, sy = 2 + ex;
      const n = id === 'basics' ? 3 : 3 + ex + G.faults.filter((f) => f.dev === id).length;
      for (let i = 0; i < n; i++) {
        pages++;
        const t = sheet.querySelector('.mtitle span').textContent;
        if (t.indexOf('Página ' + (i + 1) + ' de ' + n) !== 0) bad.push(id + ': cabecera «' + t + '» en la página ' + (i + 1));
        if (sheet.textContent.length < 250) bad.push(id + ' pág. ' + (i + 1) + ': casi vacía');
        if (/undefined|NaN|\[object/.test(sheet.textContent)) bad.push(id + ' pág. ' + (i + 1) + ': texto roto');
        if (id !== 'basics' && (i === 0 || (i >= 2 && i < sy))) { const cv = sheet.querySelector('#manCv'); if (!cv || cv.width < 200) bad.push(id + ': sin lámina'); if (!sheet.querySelectorAll('.mpart').length) bad.push(id + ': sin lista de piezas'); }
        if (id !== 'basics' && i === sy && sheet.querySelectorAll('.mrow').length !== n - 3 - ex) bad.push(id + ': faltan averías en los síntomas');
        if (id !== 'basics' && i > sy && sheet.querySelectorAll('ol.msteps li').length < 4) bad.push(id + ' pág. ' + (i + 1) + ': sin pasos');
        if (i < n - 1) A.manpage(1);
      }
    }
    for (const f of G.faults) { const st = G.guide.steps(f); if (st[st.length - 1] !== 'Pulsa «Entregar».') bad.push(f.id + ': la reparación del manual no llega a la entrega'); if (!G.guide.why(f)) bad.push(f.id + ': sin explicación'); }
    A.manclose();
    return { pages, bad };
  });
  man.bad.forEach((x) => expect(false, x));
  // b) desde el taller: el libro abre por los síntomas, con lo que encaja marcado, y al cerrar se vuelve al banco
  await page.evaluate(() => { const G = window.G; G.ui.C.cust = G.ui.C.cust || { name: 'Test', look: {}, gen: 0 }; G.ui.C.fault = G.faultById('laptop-dust'); G.ui.C.level = 'fair'; G.ui.enterBench(new G.Job(G.faultById('laptop-dust'))); });
  await page.waitForTimeout(250); await page.click('#btnManual'); await page.waitForTimeout(200); await shot('manual-sintomas');
  expect((await page.locator('.mrow.hit').count()) === 2, 'laptop-dust: deben marcarse las dos averías de sobrecalentamiento');
  await page.click('.mrow.hit'); await page.waitForTimeout(150); await shot('manual-averia');
  expect((await page.locator('ol.msteps li').count()) >= 6, 'la página de la avería enseña la reparación paso a paso');
  await page.click('.mhead [data-act="manpage"][data-arg="-1"]'); await page.waitForTimeout(120);
  await page.evaluate(() => window.G.ui.ACT.manopen('laptop')); await page.waitForTimeout(250); await shot('manual-por-dentro');
  await page.evaluate(() => window.G.ui.ACT.manpage(1)); await page.waitForTimeout(150); await shot('manual-abrir');
  await page.click('[data-act="manclose"]'); await page.waitForTimeout(150);
  expect(!(await vis('#sheet')) && (await page.evaluate(() => window.G.ui.view().scene)) === 'bench', 'cerrar el manual devuelve al taller');
  // c) la cubeta no cabe en el aparato: con la placa montada no limpia; fuera, sí
  const wet = await page.evaluate(() => {
    const G = window.G, out = [];
    for (const id of ['laptop-wet', 'phone-wet', 'watch-wet']) {
      const job = new G.Job(G.faultById(id)), all = G.tools.map((t) => t.id); let n = 0;
      while (n++ < 80 && !job.visible('pcb')) G.runStep(job, job.solve(all));
      const r = job.act('ultra', 'pcb'), r2 = job.act('brush', 'pcb');
      if (r.ok || r.hold || r2.ok || r2.hold || job.st.pcb.dirty !== 'wet') out.push(id + ': la placa se limpia sin sacarla');
      n = 0; while (n++ < 80 && job.st.pcb.on) G.runStep(job, job.solve(all));
      const i = job.tray.findIndex((it) => it.part === 'pcb');
      if (i < 0 || job.tray[i].dirty !== 'wet') out.push(id + ': la placa no llega mojada a la bandeja');
      else { const b = job.bath(i); if (!b.ok || b.consumed !== 'bath' || job.tray[i].dirty) out.push(id + ': el baño en la bandeja no limpia'); }
      if (job.mistakes.length) out.push(id + ': sacar la placa penaliza (' + job.mistakes.join(', ') + ')');
    }
    // una placa seca no se puede sacar ni penaliza al tocarla
    const dry = new G.Job(G.faultById('laptop-ram')); let n = 0; while (n++ < 80 && !dry.visible('pcb')) G.runStep(dry, dry.solve(G.tools.map((t) => t.id)));
    const t = dry.act('hand', 'pcb'); if (t.ok || t.removed || dry.mistakes.length || !dry.st.pcb.on) out.push('una placa seca no debe poder sacarse');
    return out;
  });
  wet.forEach((x) => expect(false, x));
  // d) partida nueva: lecciones de los primeros días
  await page.evaluate(() => { try { localStorage.clear(); } catch (e) { /* */ } }); await page.reload(); await page.waitForTimeout(600);
  expect((await page.locator('#sheet .lesson .task').count()) === 3, 'la portada enseña la lección del día 1'); await shot('tutorial-portada');
  await page.click('[data-act="start"]'); await page.waitForTimeout(1300);
  expect(await vis('#bubTip'), 'el primer cliente trae un consejo en el globo'); await shot('tutorial-cliente');
  // el cliente es aleatorio (puede traer algo para lo que falta herramienta): el encargo se fija para que la prueba sea repetible
  const toBench = async (id) => {
    await page.evaluate((fid) => { const G = window.G, C = G.ui.C; C.fault = G.faultById(fid); C.shown = C.fault; C.extra = null; C.botch = null; C.urgent = false; C.guess = null; C.diag = false; }, id);
    await page.click('[data-act="examine"]'); await page.waitForTimeout(300);
    if (await vis('[data-act="guess"]:not([disabled])')) { await page.click('[data-act="guess"]:not([disabled])'); await page.waitForTimeout(150); }
    await page.click('[data-act="quote"][data-arg="low"]'); await page.waitForTimeout(300);
    await page.click('[data-act="bench"]'); await page.waitForTimeout(400);
  };
  const T = () => page.evaluate(() => { const s = window.G.state, t = s.tut || {}; return { money: s.money, day: s.day, did: t.did || {}, paid: t.paid || {}, seen: Object.keys(t.seen || {}).length, hints: window.G.ui.B.job ? window.G.ui.B.job.hints : -1, phase: window.G.ui.C.phase }; });
  const untilTalk = async () => { for (let i = 0; i < 60 && (await T()).phase !== 'talk'; i++) { if (await vis('[data-act="nosell"]')) await page.click('[data-act="nosell"]'); await page.waitForTimeout(250); } };
  await toBench('bulb-led'); await playJob('tutorial-1', false);
  let t1 = await T(); expect(t1.did.quote && !t1.paid[0], 'tras el primer encargo: presupuesto apuntado, lección aún abierta ' + JSON.stringify(t1));
  await page.click('[data-act="nextcust"]');
  await untilTalk(); await toBench('remote-cells');
  await page.click('#btnHint'); await page.waitForTimeout(150);
  let t2 = await T(); expect(t2.hints === 0, 'el día 1 la pista no cuesta la propina');
  await page.evaluate(() => { window.G.ui.B.job.hinted = false; }); // la pista era solo para comprobar que es gratis
  await playJob('tutorial-2', false); await page.waitForTimeout(200);
  let t3 = await T(); expect(t3.did.cash && t3.paid[0] === 1, 'al cobrar el segundo encargo se completa la lección 1 ' + JSON.stringify(t3));
  await shot('tutorial-leccion-completada');
  await page.evaluate(() => { window.G.state.dayServed = 99; });
  await page.click('[data-act="nextcust"]'); await page.waitForSelector('[data-act="newday"]'); await shot('tutorial-fin-de-dia');
  await page.click('[data-act="newday"]'); await page.waitForTimeout(250);
  expect(await vis('[data-act="tutgo"]'), 'la mañana del día 2 abre con su lección'); await shot('tutorial-dia-2');
  await page.click('[data-act="tutgo"]');
  await untilTalk(); await toBench('bulb-led'); await page.click('#btnHint'); await page.waitForTimeout(150);
  let t4 = await T(); expect(t4.hints === 1, 'desde el día 2 la pista sí cuesta la propina');
  await page.click('#btnManual'); await page.waitForTimeout(200); await page.click('[data-act="manclose"]'); await page.waitForTimeout(150);
  let t5 = await T(); expect(t5.did.manual, 'abrir el manual cuenta para la lección 2');
  // desactivar: ni lecciones ni consejos
  const off = await page.evaluate(() => { const G = window.G; G.ui.ACT.tuttoggle(); const r = { on: G.tut.on(), tip: G.tut.tip('fiado') }; G.ui.ACT.tuttoggle(); document.querySelector('#modal').classList.add('hidden'); return r; });
  expect(!off.on && off.tip === '', 'el tutorial se puede desactivar');
  // e) equilibrio: partidas antiguas, alquiler por local y precio caro con riesgo
  const bal = await page.evaluate(() => {
    const G = window.G, out = [], T = ['hand', 'ph'];
    const a = G.adoptSave({ rep: 12, tools: T }), b = G.adoptSave({ rep: 146, tools: T }), c = G.adoptSave({ rep: 12, bal: G.BAL, tools: T }), d = G.adoptSave({ rep: 0, tools: T });
    if (G.tierOf(a.rep) !== 3 || a.bal !== G.BAL) out.push('una partida antigua con fama 12 (nivel 3) debe conservar el nivel: fama ' + a.rep);
    if (b.rep !== 146 || G.tierOf(b.rep) !== 5) out.push('una partida antigua en el nivel 5 no debe cambiar de fama: ' + b.rep);
    if (c.rep !== 12) out.push('una partida ya puesta al día no se toca');
    if (d.rep !== 0) out.push('una partida antigua recién empezada sigue en fama 0');
    const r = (rep, local) => G.rentFor({ rep, local, svc: [] }).total;
    if (r(0, 0) !== r(999, 0) || r(0, 1) <= r(0, 0)) out.push('el alquiler depende del local, no de la fama');
    for (let i = 1; i < G.TIERS.length; i++) if (G.TIERS[i] <= G.TIERS[i - 1]) out.push('niveles de fama desordenados');
    G.locals.forEach((L, i) => { if (i && (L.price <= G.locals[i - 1].price || L.rent <= G.locals[i - 1].rent || L.fame <= G.locals[i - 1].fame)) out.push('el local ' + i + ' debe pedir más que el anterior'); });
    return out;
  });
  bal.forEach((x) => expect(false, x));
  // f) duración: maestría, parte del día, encargo de empresa, decoración, sucursales y el local a todas horas
  const dur = await page.evaluate(() => {
    const G = window.G, A = G.art, out = [], T = G.tools.map((t) => t.id), keep = G.state;
    const mk = (o) => Object.assign(G.defaultState(), { tools: T, rep: 300, done: 30, tutorial: false, kinds: {}, mast: {} }, o);
    const s = mk({ day: 9 }), dev = Object.keys(G.devices)[0];
    let ups = 0, prize = 0; for (let i = 0; i < 25; i++) { const u = G.mastAdd(dev, s); if (u) { ups++; prize += u.prize; } }
    if (ups !== 3 || G.mastLevel(dev, s) !== 3 || G.mastBonus(dev, s) !== G.MAST[2].bonus || !(prize > 0)) out.push('la maestría sube a bronce, plata y oro con 3, 10 y 25 reparaciones, con premio');
    if (G.mastCount('bulb', { kinds: { 'bulb-led': 1, 'bulb-driver': 1 } }) !== 2) out.push('una partida antigua estrena la maestría con las averías que ya había resuelto');
    Object.keys(G.devices).forEach((id) => { if (!G.hero.has(id)) out.push('sin vista de mostrador: ' + id); if (!G.faults.some((f) => f.dev === id)) out.push('aparato sin averías: ' + id); });
    G.faults.forEach((f) => { f.tools.forEach((t) => { if (!G.toolById(t)) out.push(f.id + ' pide una herramienta que no existe: ' + t); }); if (!(f.lines && f.lines.length >= 2) || !f.sym || !f.diag) out.push(f.id + ': faltan frases, síntoma o diagnóstico'); if (f.tier < 1 || f.tier > G.TIERS.length) out.push(f.id + ': nivel fuera de rango'); });
    for (let t = 1; t <= G.TIERS.length; t++) { if (G.faults.filter((f) => f.tier === t).length < 4) out.push('el nivel ' + t + ' tiene muy pocas averías'); if (!G.TIER_NAMES[t]) out.push('el nivel ' + t + ' no tiene nombre'); }
    G.events.forEach((e) => { if (e.match && G.faults.filter(e.match).length < 3) out.push('el parte «' + e.name + '» casi no tiene averías'); });
    if (G.evRoll(mk({ day: G.EVENT_FROM - 1 }), () => 0)) out.push('no debe haber parte antes del día ' + G.EVENT_FROM);
    if (G.evRoll(mk({ day: 30, tutorial: true }), () => 0)) out.push('no debe haber parte durante el tutorial');
    const s2 = mk({ day: 9 }), seen = {}; let prev = null;
    for (let i = 0; i < 200; i++) { s2.day++; const e = G.evRoll(s2); if (e) { if (prev === e.id) out.push('el parte no se repite dos días seguidos'); seen[e.id] = 1; if (G.evToday(s2) !== e) out.push('el parte de hoy debe quedar guardado'); } prev = e && e.id; }
    if (Object.keys(seen).length < G.events.length) out.push('con el taller completo deben salir todos los partes: ' + Object.keys(seen).join(','));
    const novato = mk({ day: 9, tools: ['hand', 'ph'], rep: 0 }); for (let i = 0; i < 80; i++) { novato.day++; const e = G.evRoll(novato); if (e && e.tool) out.push('sin cubeta no puede salir «' + e.name + '»'); if (e && e.match && !G.faults.some((f) => f.tier <= 1 && f.tools.every((t) => novato.tools.includes(t)) && e.match(f))) out.push('parte sin averías a tu alcance: ' + e.name); }
    const li = G.events.findIndex((e) => e.lote), q = [0, (li + 0.5) / G.events.length, 0.3]; let qi = 0; const s3 = mk({ day: 20 });
    const lot = G.evRoll(s3, () => q[Math.min(qi++, 2)]);
    if (!lot || !lot.lote || !G.devices[s3.ev.dev] || G.loteDev(s3) !== s3.ev.dev || s3.ev.left !== lot.lote) out.push('el encargo de empresa debe fijar aparato y número de encargos');
    else { s3.ev.seen = s3.ev.n + 2; if (G.loteDev(s3)) out.push('si los clientes del lote se van sin acuerdo, el lote no bloquea el día'); if (!/«.+»/.test(G.evName(s3))) out.push('el parte del lote debe nombrar el aparato'); }
    const hs = mk({ day: 20 }); hs.ev = { id: 'heat', day: 20 }; const hot = G.faults.find((f) => G.evMatch(f, hs)), cold = G.faults.find((f) => !G.evMatch(f, hs));
    if (!hot || G.evPay(hot, hs) <= 1 || G.evPay(cold, hs) !== 1) out.push('el parte sube el precio solo de sus averías');
    const b0 = G.branchPrice({ branches: 0 }), b1 = G.branchPrice({ branches: 1 }); if (!(b1 > b0) || G.branchIncome({ branches: 2 }) !== 2 * G.BRANCH.income) out.push('cada sucursal cuesta más que la anterior y todas rinden');
    if (!(G.tipRate({ decor: ['plant', 'cat'] }) > G.tipRate({}))) out.push('la decoración sube la propina');
    const cv = document.createElement('canvas'); cv.width = 390; cv.height = 664; const k = cv.getContext('2d'), deco = G.decor.map((d) => d.id);
    try {
      for (let lv = 0; lv < G.locals.length; lv++) for (let ph = 0; ph < 4; ph++) for (const wx of ['', 'rain', 'heat']) { A.shopLevel = lv; A.shopSky = { ph, wx }; A.shopFill = ph / 3; A.shopDecor = ph % 2 ? deco : []; A.shopScene(k, 390, 664); A.decorLife(k, 390, 664, 1234, deco, ph === 3); }
      A.luckyCat(k, 80, 500, 50, 1234); G.goods.forEach((g) => { if (!/^data:image\/png/.test(A.goodURL(g))) out.push('sin miniatura: ' + g.id); });
    } catch (e) { out.push('el local no se dibuja: ' + e.message); }
    G.state = keep; return out;
  });
  dur.forEach((x) => expect(false, x));
  await playJob('tutorial-3', false);
  const quoteHigh = async (seq) => { // presupuesto caro con los dados trucados: seq son los próximos Math.random()
    await page.click('[data-act="nextcust"]'); await untilTalk();
    await page.evaluate(() => { const G = window.G, C = G.ui.C; C.fault = G.faultById('bulb-led'); C.shown = C.fault; C.extra = null; C.botch = null; C.urgent = false; C.guess = null; C.diag = false; });
    await page.click('[data-act="examine"]'); await page.waitForTimeout(300);
    if (await vis('[data-act="guess"]:not([disabled])')) { await page.click('[data-act="guess"]:not([disabled])'); await page.waitForTimeout(150); }
    const served = await page.evaluate((q) => { const real = Math.random; window.__rnd = real; let i = 0; Math.random = () => (i < q.length ? q[i++] : real()); return window.G.state.served; }, seq);
    await page.click('[data-act="quote"][data-arg="high"]'); await page.waitForTimeout(250);
    await page.evaluate(() => { Math.random = window.__rnd; });
    return served;
  };
  await quoteHigh([0.99, 0.9]);
  expect(await vis('[data-act="haggle"]'), 'precio caro rechazado: lo normal es que regatee'); await shot('caro-regatea');
  await page.click('[data-act="haggle"][data-arg="yes"]'); await page.waitForTimeout(250);
  await page.click('[data-act="bench"]'); await page.waitForTimeout(400); await playJob('tutorial-4', false);
  const sv0 = await quoteHigh([0.99, 0.01]);
  expect(!(await vis('[data-act="haggle"]')), 'precio caro rechazado: a veces se marcha sin regatear'); await shot('caro-se-marcha');
  await page.waitForTimeout(2600);
  expect((await page.evaluate(() => window.G.state.served)) === sv0 + 1, 'el cliente que se marcha gasta el turno');
  console.log('manual: ' + man.pages + ' páginas revisadas · cubeta solo con la placa fuera · lecciones del día 1 y 2 comprobadas · equilibrio y duración comprobados');
  }

  // g) tienda: lo que revisan Apple y Google (política enlazada, borrado de cuenta, versión, anuncios de verdad en la app)
  const shop = await page.evaluate(async () => {
    const G = window.G, out = [], say = (c, m) => { if (!c) out.push(m); }, hrefs = () => [...document.querySelectorAll('#sheet a')].map((a) => a.href + '|' + a.target);
    G.ui.ACT.menu();
    say(!!document.querySelector('#sheet [data-act="legal"]'), 'el menú no lleva a Privacidad y ayuda');
    say(/\d+\.\d+/.test((document.querySelector('#sheet .ver') || {}).textContent || ''), 'el menú no enseña la versión');
    say(!/Pantalla \d/.test(document.querySelector('#sheet').textContent), 'el menú enseña datos de diagnóstico sin pedirlos');
    G.ui.ACT.legal();
    say(hrefs().some((h) => /^https:\/\/[^|]+\/privacy\.html\|_blank$/.test(h)), 'falta el enlace público a la política de privacidad');
    say(hrefs().some((h) => /support\.html\|_blank$/.test(h)), 'falta el enlace de ayuda y contacto');
    if (!G.cloud.user) { G.ui.ACT.account(); say(hrefs().some((h) => /delete-account\.html/.test(h)) && hrefs().some((h) => /privacy\.html/.test(h)), 'la hoja de cuenta no enlaza la política ni el borrado por web'); }
    G.ui.ACT.close();
    const cap = window.Capacitor; window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios' };
    const pv = G.ads.provider(); say(pv.name === 'none' || pv.name === 'admob', 'en la app se cuela el anuncio simulado (' + pv.name + ')');
    if (pv.name === 'none') say((await G.ads.showRewarded('x')) === false, 'sin AdMob la app no debe dar la recompensa');
    window.Capacitor = cap;
    return out;
  });
  shop.forEach((m) => { fail++; console.log('FALLO tienda:', m); });
  for (const f of ['privacy.html', 'support.html', 'delete-account.html']) {
    const t = fs.existsSync(path.join(root, f)) ? fs.readFileSync(path.join(root, f), 'utf8') : '';
    if (!t || !/lang="en"/.test(t) || (f === 'privacy.html' && !(/AdMob/.test(t) && /delete-account\.html/.test(t))) || (f === 'delete-account.html' && !/\/api\/delete/.test(t))) { fail++; console.log('FALLO tienda: página pública incompleta', f); }
  }

  // h) nombres de acción únicos: si dos botones comparten nombre, el segundo deja sin función al primero
  const acts = {};
  for (const f of fs.readdirSync(path.join(root, 'js')).filter((x) => x.endsWith('.js'))) {
    for (const m of fs.readFileSync(path.join(root, 'js', f), 'utf8').matchAll(/\bACT\.(\w+)\s*=(?!=)/g)) (acts[m[1]] = acts[m[1]] || []).push(f);
  }
  Object.keys(acts).filter((k) => acts[k].length > 1).forEach((k) => { fail++; console.log('FALLO acciones: ACT.' + k + ' está definida ' + acts[k].length + ' veces (' + acts[k].join(', ') + ')'); });
  // i) «Abrir y diagnosticar primero» con dos averías posibles: lleva al banco en modo diagnóstico; el número de versión del menú enseña las medidas
  // (solo se ofrece si tienes las herramientas de todas las averías posibles: se prestan todas para la prueba)
  await page.evaluate(() => { const G = window.G, C = G.ui.C; window.__tools = G.state.tools.slice(); G.state.tools = G.tools.map((t) => t.id); G.ui.ACT.close(); C.fault = G.faultById('tower-dust'); C.shown = C.fault; C.extra = null; C.botch = null; C.urgent = false; C.guess = null; C.diag = false; C.job = null;
    C.cust = C.cust || { id: 999, name: 'Prueba', look: {}, pers: Object.keys(G.talk.pers)[0], gen: 0 }; C.phase = 'quote'; G.ui.ACT.examine(); });
  await page.waitForTimeout(200);
  if (!(await page.locator('[data-act="diag"]').first().isVisible().catch(() => false))) { fail++; console.log('FALLO diagnóstico: con dos averías posibles no aparece «Abrir y diagnosticar primero»'); }
  else {
    await page.click('[data-act="diag"]'); await page.waitForTimeout(400);
    const dg = await page.evaluate(() => ({ scene: window.G.ui.view().scene, diag: window.G.ui.C.diag, btn: document.querySelector('#btnDeliver').textContent }));
    if (dg.scene !== 'bench' || !dg.diag || dg.btn !== 'Presupuestar') { fail++; console.log('FALLO diagnóstico: «Abrir y diagnosticar primero» no abre el aparato ' + JSON.stringify(dg)); }
    await page.evaluate(() => { const G = window.G; G.ui.ACT.menu(); }); await page.waitForTimeout(150);
    await page.click('#sheet .ver'); await page.waitForTimeout(150);
    if (!/Pantalla \d/.test(await page.locator('#sheet .ver').textContent())) { fail++; console.log('FALLO diagnóstico: tocar la versión no enseña las medidas de pantalla'); }
    await page.evaluate(() => window.G.ui.ACT.close());
  }
  // j) el presupuesto desglosa el precio justo: recambio + fungibles + mano de obra = precio
  await page.evaluate(() => { const G = window.G, C = G.ui.C; G.ui.ACT.close(); C.fault = G.faultById('pad-usb'); C.shown = C.fault; C.extra = null; C.botch = null; C.urgent = false; C.guess = 'pad-usb'; C.diag = false; C.job = null; C.phase = 'quote'; G.ui.ACT.examine(); });
  await page.waitForTimeout(200);
  const qc = await page.evaluate(() => {
    const G = window.G, box = document.querySelector('#sheet .cost'); if (!box) return 'no hay desglose del precio';
    const rows = [...box.querySelectorAll('.sum')].map((e) => e.lastElementChild.textContent), num = (x) => Number(x.replace(/[^\d,]/g, '').replace(',', '.'));
    if (!/Puerto|USB/i.test(box.textContent) || !/estaño/.test(box.textContent) || !/mano de obra/.test(box.textContent)) return 'faltan partes: ' + box.textContent;
    const fair = num(rows[rows.length - 1]), sum = G.cents(rows.slice(0, -1).reduce((t, x) => t + num(x), 0));
    return Math.abs(sum - fair) > 0.011 ? 'no cuadra: ' + rows.join(' | ') : '';
  });
  if (qc) { fail++; console.log('FALLO presupuesto:', qc); }
  // j2) segunda avería vista al diagnosticar: el presupuesto, la cabecera del banco y «Probar» dicen que el cliente paga las dos
  {
    const bad2 = (m) => { fail++; console.log('FALLO segunda avería (pantalla):', m); };
    const view2 = () => page.evaluate(() => { const G = window.G, j = G.ui.B.job, m = document.querySelector('#modal'); return { ex: j && j.extra && j.extra.state, quote: j && j.quote, title: document.querySelector('#jobTitle').innerText.replace(/\n/g, ' | '), sheet: m.classList.contains('hidden') ? '' : document.querySelector('#sheet').innerText, toast: document.querySelector('#toast').classList.contains('hidden') ? '' : document.querySelector('#toast').innerText }; });
    const sure2 = (src) => page.evaluate((src) => { const r = Math.random; Math.random = () => 0; try { return (0, eval)(src); } finally { Math.random = r; } }, src);
    const setup2 = (fid, xid, guess) => page.evaluate(([fid, xid, guess]) => { const G = window.G, C = G.ui.C; if (G.ui.view().scene === 'bench') { C.diag = true; C.phase = 'quote'; G.ui.ACT.deliver(); } G.ui.ACT.close();
      C.fault = G.faultById(fid); C.shown = C.fault; C.extra = G.faultById(xid); C.botch = null; C.urgent = false; C.guess = guess; C.diag = false; C.job = null; C.phase = 'quote'; G.ui.ACT.examine(); }, [fid, xid, guess]);
    // lo presupuestado, y nada más, arreglado con el motor (el aparato queda abierto)
    const mainOnly = () => page.evaluate(() => { const G = window.G, j = G.ui.B.job, all = G.tools.map((t) => t.id), shadow = new G.Job(j.fault, {}); let n = 0;
      while (n++ < 200 && !shadow.works().ok) { const st = shadow.solve(all); if (!st) break; G.runStep(shadow, st); if (st.a !== 'test' && st.a !== 'deliver') G.runStep(j, st); } });
    await setup2('laptop-bat', 'laptop-fan', null); await page.waitForTimeout(200);
    await page.click('[data-act="diag"]'); await page.waitForTimeout(400);
    // se abre con el motor hasta dejar el ventilador a la vista y se mide con un toque real, que es lo que pasa por la interfaz
    const pf = await page.evaluate(() => { const G = window.G, j = G.ui.B.job, all = G.tools.map((t) => t.id); let n = 0; while (n++ < 60 && !j.visible('fan')) { const st = j.solve(all); if (!st || st.a === 'decide') break; G.runStep(j, st); }
      const sh = j.P.fan.shape, v = G.ui.B.view, r = document.querySelector('#cv').getBoundingClientRect(), K = G.ui.view().K || 1, at = sh.cx != null ? [sh.cx, sh.cy] : [sh.x + sh.w / 2, sh.y + sh.h / 2];
      return { x: r.left + (v.ox + at[0] * v.s) * K, y: r.top + (v.oy + at[1] * v.s) * K }; });
    await page.click('.tool[data-arg="multimeter"]'); await page.mouse.click(pf.x, pf.y); await page.waitForTimeout(400);
    let v2 = await view2();
    if (v2.ex !== 'quoted' || !/2 averías/.test(v2.title) || !/pagará las dos/.test(v2.toast)) bad2('al verla en el diagnóstico no queda claro que entra en el presupuesto ' + JSON.stringify(v2));
    await page.click('#btnDeliver'); await page.waitForTimeout(300);
    v2 = await view2(); if (!/Segunda avería ya vista/.test(v2.sheet)) bad2('la lista de averías no recuerda la segunda ya vista');
    await page.click('[data-act="guess"][data-arg="laptop-bat"]'); await page.waitForTimeout(250);
    v2 = await view2(); if (!/Presupuestas 2 averías/.test(v2.sheet)) bad2('el presupuesto no dice que son dos averías');
    await sure2("window.G.ui.ACT.quote('fair')"); await page.waitForTimeout(300);
    await page.click('[data-act="bench"]'); await page.waitForTimeout(500);
    v2 = await view2();
    if (!/2 averías · \d+/.test(v2.title) || !/por las 2 averías/.test(v2.toast)) bad2('en el banco no se ve que el precio es por las dos ' + JSON.stringify(v2));
    await mainOnly(); await page.evaluate(() => window.G.ui.ACT.test()); await page.waitForTimeout(1600);
    v2 = await view2();
    if (!/Falta la segunda avería/.test(v2.toast) || !/ya la paga/.test(v2.toast)) bad2('«Probar» no dice que la segunda avería ya está cobrada: ' + v2.toast);
    // j3) segunda avería que no se ve (batería): al pedir su recambio sin haberla medido, el juego pregunta igual; y si se cierra la pregunta, vuelve al probar
    await setup2('laptop-fan', 'laptop-bat', 'laptop-fan'); await page.waitForTimeout(200);
    await sure2("window.G.ui.ACT.quote('fair')"); await page.waitForTimeout(300);
    await page.click('[data-act="bench"]'); await page.waitForTimeout(500);
    const q2 = (await view2()).quote;
    await mainOnly(); await page.evaluate(() => window.G.ui.ACT.test()); await page.waitForTimeout(1600);
    v2 = await view2(); if (v2.ex !== 'hidden' || !/OTRA avería/.test(v2.toast)) bad2('con lo presupuestado arreglado, «Probar» no avisa de que hay otra ' + JSON.stringify(v2));
    await page.click('#btnParts'); await page.waitForTimeout(250); await page.click('[data-act="buypart"][data-arg="battery"]'); await page.waitForTimeout(400);
    v2 = await view2(); if (v2.ex !== 'found' || !/otra avería/i.test(v2.sheet)) bad2('al pedir el recambio de la segunda avería no sale la pregunta ' + JSON.stringify({ ex: v2.ex, sheet: v2.sheet.slice(0, 40) }));
    await page.evaluate(() => { document.querySelector('#modal').classList.add('hidden'); window.G.ui.ACT.test(); }); await page.waitForTimeout(1600);
    v2 = await view2(); if (!/otra avería/i.test(v2.sheet)) bad2('con la pregunta sin responder, «Probar» no la vuelve a sacar');
    await sure2("window.G.ui.ACT.extra('call')"); await page.waitForTimeout(300);
    v2 = await view2(); if (v2.ex !== 'accepted' || !(v2.quote > q2) || !/2 averías/.test(v2.title)) bad2('tras aceptar, el presupuesto o la cabecera no lo reflejan ' + JSON.stringify({ ex: v2.ex, quote: v2.quote, q2, title: v2.title }));
  }
  await page.evaluate(() => { window.G.ui.ACT.close(); window.G.state.tools = window.__tools; });
  console.log('acciones: ' + Object.keys(acts).length + ' nombres únicos · diagnóstico desde el presupuesto comprobado · desglose del precio comprobado · segunda avería: se ve que está cobrada y pedir su recambio también pregunta');

  // k) fin del día: nunca corta al cliente que está en el mostrador
  const dayFail = (m) => { fail++; console.log('FALLO fin del día:', m); };
  const dayView = () => page.evaluate(() => { const G = window.G, s = G.state, C = G.ui.C; return { served: s.dayServed, cap: s.dayCap, phase: C.phase, cust: C.cust ? C.cust.id : null, endday: !document.querySelector('#modal').classList.contains('hidden') && /Fin del día/.test(document.querySelector('#sheet').textContent) }; });
  await page.evaluate(() => { const G = window.G, C = G.ui.C; if (G.ui.view().scene === 'bench') { C.diag = true; C.phase = 'quote'; G.ui.ACT.deliver(); } G.ui.ACT.close(); }); // la prueba i) dejó el aparato en el banco
  const lastOfDay = () => page.evaluate(() => { const G = window.G, s = G.state, C = G.ui.C; G.ui.ACT.close(); s.tutorial = false; s.pending = []; s.dayCap = 4; s.dayServed = 3;
    C.cust = null; C.phase = 'idle'; G.ui.startCustomer(); C.phase = 'quote'; G.ui.ACT.examine(); return C.cust.id; });
  // k1) «No puedo repararlo» tocado dos veces: cuenta una sola visita y el día se cierra cuando el cliente se ha ido
  await lastOfDay(); await page.evaluate(() => { window.G.ui.ACT.decline(); window.G.ui.ACT.decline(); }); await page.waitForTimeout(2600);
  let dv = await dayView(); if (dv.served !== 4 || !dv.endday || dv.cust) dayFail('rechazar dos veces el último encargo ' + JSON.stringify(dv));
  // k2) una despedida con retraso no se lleva por delante al cliente siguiente
  const a1 = await lastOfDay();
  const b1 = await page.evaluate(() => { const G = window.G, C = G.ui.C; G.ui.ACT.decline(); G.state.dayServed = 0; C.cust = null; C.phase = 'idle'; G.ui.startCustomer(); return C.cust.id; });
  await page.waitForTimeout(2300); dv = await dayView();
  if (a1 === b1 || dv.cust !== b1 || dv.phase === 'leave' || dv.phase === 'idle' || dv.served !== 0) dayFail('la despedida del cliente anterior ha echado al siguiente ' + JSON.stringify(dv));
  // k3) con el día cerrado no entra nadie más: al abrir la app sale el resumen del día
  await page.evaluate(() => { const G = window.G, s = G.state; G.ui.ACT.close(); G.ui.C.cust = null; G.ui.C.phase = 'idle'; s.dayServed = s.dayCap = 4; s.served = Math.max(s.served, 5); s.done = Math.max(s.done, 3); G.saveState(); });
  await page.reload(); await page.waitForTimeout(1600); dv = await dayView();
  if (!dv.endday || dv.cust) dayFail('al abrir la app con el día terminado entra un cliente ' + JSON.stringify(dv));
  console.log('fin del día: ni dobles toques ni despedidas tardías cortan al cliente; con el día cerrado no entra nadie');

  // l) el aprendiz, en el mostrador: pasarle un encargo no gasta turno; entrega dos clientes después; a veces lo rompe o hace una chapuza que vuelve
  const hFail = (m) => { fail++; console.log('FALLO aprendiz:', m); };
  const hv = () => page.evaluate(() => { const G = window.G, s = G.state, C = G.ui.C, open = !document.querySelector('#modal').classList.contains('hidden');
    return { money: s.money, rep: s.rep, served: s.served, day: s.dayServed, jobs: (s.helperJobs || []).length, ok: s.helperOk || 0, bad: s.helperBad || 0, sum: s.dayHelper || 0, reviews: (s.reviews || []).length, pend: (s.pending || []).map((p) => p.cause), phase: C.phase,
      btns: [...document.querySelectorAll('#counterBtns button')].map((e) => e.dataset.act + (e.disabled ? ':off' : '')), chip: (document.querySelector('#counterBtns .hchip') || {}).textContent || '', h2: open ? (document.querySelector('#sheet h2') || {}).textContent : '', sheet: open ? document.querySelector('#sheet').innerText : '' }; });
  // un cliente con esa avería y el presupuesto justo ya aceptado
  const hCust = (id, more) => page.evaluate(([id, more]) => { const G = window.G, C = G.ui.C; G.ui.ACT.close(); C.cust = null; C.phase = 'idle'; G.ui.startCustomer();
    C.fault = G.faultById(id); C.shown = C.fault; C.extra = null; C.botch = null; C.urgent = !!more.urgent; C.debt = null; C.ret = null; C.guess = id; C.job = null; C.diag = false; C.phase = 'quote';
    const r = Math.random; Math.random = () => 0; G.ui.ACT.quote('fair'); Math.random = r; }, [id, more || {}]);
  const hSheet = () => page.waitForFunction(() => /aprendiz/i.test((document.querySelector('#sheet h2') || {}).textContent || '') && !document.querySelector('#modal').classList.contains('hidden'), null, { timeout: 9000 }).catch(() => hFail('no sale el parte del aprendiz'));
  await page.evaluate(() => { const G = window.G, s = G.state; G.ui.ACT.close(); s.tutorial = false; s.tools = G.tools.map((t) => t.id); s.local = 2; s.rep = 90; s.money = 500; s.svc = []; s.pending = []; s.regulars = []; s.reviews = [];
    s.helperJobs = []; s.helperOk = 0; s.helperBad = 0; s.dayCap = 40; s.dayServed = 0; s.dayBuyers = 99; s.dayHelper = 0; s.dayHelperN = 0; s.ev = null; });
  await hCust('tower-fan'); let h0 = await hv();
  if (h0.btns.join() !== 'bench') hFail('sin aprendiz contratado sale otro botón: ' + h0.btns);
  await page.click('#btnStore'); await page.click('.tab[data-arg="local"]'); await page.waitForTimeout(150); const hm = (await hv()).money;
  await page.click('#sheet [data-act="svc"][data-arg="helper"]'); await page.waitForTimeout(200); h0 = await hv(); await shot('aprendiz-contratado');
  if (!/Aprendiz contratado/.test(h0.h2) || Math.abs(hm - h0.money - 150) > 0.01) hFail('contratarlo no abre su ficha o no cobra 150 € ' + JSON.stringify([h0.h2, hm, h0.money]));
  await page.click('#sheet [data-act="close"]'); await page.waitForTimeout(150); h0 = await hv();
  if (!/Tienda/.test(h0.h2) || !/Aprendiz novato · 0 entregas/.test(h0.sheet)) hFail('tras la ficha no vuelve a la Tienda con su estado');
  // l1) encargo sencillo: aparece el botón con su riesgo; se lo paso con un toque y el cliente no gasta turno
  await hCust('tower-fan'); h0 = await hv(); await shot('aprendiz-boton');
  if (h0.btns.join() !== 'helperinfo,bench,helper' || !/libre/.test(h0.chip)) hFail('botones con el aprendiz libre: ' + h0.btns + ' · ' + h0.chip);
  await page.click('#counterBtns [data-act="helper"]'); await page.waitForFunction((n) => window.G.state.served > n, h0.served, { timeout: 6000 }); let h1 = await hv();
  if (h1.jobs !== 1 || h1.served !== h0.served + 1 || h1.day !== h0.day) hFail('pasarle el encargo: ' + JSON.stringify([h1.jobs, h1.served - h0.served, h1.day - h0.day]));
  // l2) ocupado: el botón sale apagado; lo que no es para él (nivel 3 de novato, urgencias) no se ofrece
  await hCust('laptop-dust'); h1 = await hv(); await shot('aprendiz-ocupado');
  if (!h1.btns.includes('helper:off') || !/en 2 clientes/.test(h1.chip)) hFail('con un encargo entre manos: ' + h1.btns + ' · ' + h1.chip);
  await page.click('#counterBtns [data-act="helperinfo"]'); await page.waitForTimeout(150); let hi = await hv(); await shot('aprendiz-ficha');
  if (!/Tu aprendiz/.test(hi.h2) || !/en 2 clientes/.test(hi.sheet)) hFail('su ficha no enseña el encargo en curso');
  await hCust('phone-battery'); hi = await hv(); if (hi.btns.some((x) => /^helper(:|$)/.test(x))) hFail('de novato se le puede pasar un móvil');
  await page.evaluate(() => { window.G.state.helperJobs[0].due += 50; }); // que no entregue mientras se comprueban los botones
  await page.evaluate(() => { const s = window.G.state, j = s.helperJobs; s.helperJobs = []; window.__hj = j; });
  await hCust('tower-fan', { urgent: true }); hi = await hv(); if (hi.btns.some((x) => /^helper(:|$)/.test(x))) hFail('se le puede pasar una urgencia');
  await page.evaluate(() => { const s = window.G.state; s.helperJobs = window.__hj; s.helperJobs[0].due = s.served; });
  // l3) entrega buena: presupuesto (el que tocase: la maestría del aparato lo sube) menos recambio, sin propina, y cuenta en el resumen del día
  const hq = await page.evaluate(() => window.G.state.helperJobs[0].quote - 8);
  h0 = await hv(); await page.evaluate(() => { const G = window.G, C = G.ui.C; window.__r = Math.random; Math.random = () => 0.99; C.phase = 'quote'; G.ui.ACT.decline(); });
  await hSheet(); await page.evaluate(() => { Math.random = window.__r; }); h1 = await hv(); await shot('aprendiz-entrega');
  if (h1.jobs !== 0 || h1.ok !== 1 || Math.abs(h1.money - h0.money - hq) > 0.01 || h1.sum !== hq || !h1.sheet.includes('+' + hq + ' €')) hFail('entrega buena: presupuesto menos 8 € de recambio = ' + hq + ' → ' + JSON.stringify([h1.jobs, h1.ok, h1.money - h0.money, h1.sum]));
  await page.click('#sheet [data-act="helperok"]'); await page.waitForTimeout(150);
  // l4) lo rompe: no se cobra, se pierde el recambio, −1 de fama y reseña de 1 ★
  const hRoll = (id, x) => page.evaluate(([id, x]) => { const G = window.G, s = G.state, f = G.faultById(id); s.helperJobs = [{ cust: { name: 'Prueba', look: G.ui.CAST[0].look, pers: 'majo', gen: 0 }, dev: f.dev, fault: f.id, quote: f.price, level: 'fair', due: s.served }];
    const r = Math.random; Math.random = () => x; const rows = G.ui.helperDone(false); Math.random = r; return rows.map((q) => [q.out, q.net]); }, [id, x]);
  h0 = await hv(); let hr = await hRoll('tower-fan', 0.01); h1 = await hv();
  if (hr.join() !== 'broken,-8' || h1.bad !== 1 || h1.rep !== h0.rep - 1 || h1.reviews !== h0.reviews + 1 || Math.abs(h0.money - h1.money - 8) > 0.01) hFail('rotura: ' + JSON.stringify([hr, h1.bad, h1.rep - h0.rep, h1.reviews - h0.reviews, h1.money - h0.money]));
  // l5) chapuza: se cobra como buena y el cliente vuelve en garantía culpando al aprendiz
  h0 = await hv(); hr = await hRoll('laptop-dust', 0.2); h1 = await hv();
  if (hr.join() !== 'sloppy,24' || !h1.pend.includes('helper') || h1.reviews !== h0.reviews) hFail('chapuza: ' + JSON.stringify([hr, h1.pend]));
  await page.evaluate(() => { const G = window.G, s = G.state, C = G.ui.C; s.pending.forEach((p) => { p.due = 0; }); C.cust = null; C.phase = 'idle'; G.ui.startCustomer(); });
  await page.waitForFunction(() => window.G.ui.C.phase === 'return', null, { timeout: 5000 }).catch(() => hFail('la chapuza no vuelve')); h1 = await hv(); await shot('aprendiz-vuelve');
  const hb = await page.evaluate(() => document.querySelector('#bubText').textContent);
  if (!/aprendiz|chaval/i.test(hb) || h1.bad !== 2 || !h1.btns.includes('warranty') || !h1.btns.includes('refund')) hFail('la vuelta de la chapuza: ' + hb + ' ' + h1.btns);
  // l7) parte equivocado: el botón no delata el fallo; de novato lo devuelve sin tocar y con oficio arregla la de verdad por lo pactado (si sabe y no pierde)
  const hOffer = await page.evaluate(() => { const G = window.G, s = G.state, C = G.ui.C; s.pending = []; s.helperJobs = []; G.ui.ACT.close(); C.cust = null; C.phase = 'idle'; G.ui.startCustomer();
    C.fault = G.faultById('kb-switch'); C.shown = G.faultById('kb-sticky'); C.extra = null; C.botch = null; C.urgent = false; C.debt = null; C.ret = null; C.guess = 'kb-sticky'; C.job = null; C.diag = false; C.phase = 'quote';
    const r = Math.random; Math.random = () => 0; G.ui.ACT.quote('fair'); Math.random = r; return [...document.querySelectorAll('#counterBtns button')].map((e) => e.dataset.act + (e.disabled ? ':off' : '')).join(); });
  if (hOffer !== 'helperinfo,bench,helper') hFail('con el parte de una avería sencilla (aunque dentro sea soldadura) no sale el botón: ' + hOffer);
  const hWrong = (real, guess, quote, okN) => page.evaluate(([real, guess, quote, okN]) => { const G = window.G, s = G.state, f = G.faultById(real); s.helperOk = okN;
    s.helperJobs = [{ cust: { name: 'Prueba', look: G.ui.CAST[0].look, pers: 'majo', gen: 0 }, dev: f.dev, fault: real, guess, quote, level: 'fair', due: s.served }];
    const m = s.money, rp = s.rep, rv = s.reviews.length, r = Math.random; Math.random = () => 0.99; const q = G.ui.helperDone(false)[0]; Math.random = r; return [q.out, q.net, G.cents(s.money - m), s.rep - rp, s.reviews.length - rv, s.helperOk - okN].join(); }, [real, guess, quote, okN]);
  const hw = [await hWrong('tower-fan', 'tower-dust', 22, 0), await hWrong('tower-fan', 'tower-dust', 22, 4), await hWrong('tower-psu', 'tower-btn', 24, 4), await hWrong('kb-switch', 'kb-sticky', 12, 12)];
  if (hw.join(' ') !== 'wrong,0,0,0,0,0 ok,14,14,0,0,1 wrong,0,0,0,0,0 wrong,0,0,0,0,0') hFail('parte equivocado: ' + hw.join(' '));
  await page.evaluate(() => { const s = window.G.state; s.helperOk = 2; s.dayHelperN = 3; });
  // l6) al cerrar el día entrega lo que tenga y sale en el resumen; con cuatro entregas ya se atreve con móviles
  await page.evaluate(() => { const G = window.G, s = G.state, C = G.ui.C, f = G.faultById('router-dust'); s.pending = []; s.helperJobs = [{ cust: { name: 'Prueba', look: G.ui.CAST[0].look, pers: 'majo', gen: 0 }, dev: f.dev, fault: f.id, quote: f.price, level: 'fair', due: s.served + 9 }];
    window.__r = Math.random; Math.random = () => 0.99; s.dayCap = s.dayServed + 1; C.phase = 'quote'; G.ui.ACT.decline(); });
  await hSheet(); await page.evaluate(() => { Math.random = window.__r; }); await page.click('#sheet [data-act="helperok"]'); await page.waitForSelector('[data-act="newday"]'); h1 = await hv(); await shot('aprendiz-fin-de-dia');
  if (h1.jobs !== 0 || !/Encargos del aprendiz \(4\)/.test(h1.sheet)) hFail('el resumen del día no cuenta sus encargos: ' + h1.sheet.replace(/\n/g, ' | ').slice(0, 200));
  const hl = await page.evaluate(() => { const G = window.G, s = G.state; s.helperOk = 4; return [G.helperLevel(s), G.helperCan(G.faultById('phone-battery'), s), G.helperCan(G.faultById('pad-usb'), s)]; });
  if (hl.join() !== '1,true,false') hFail('con cuatro entregas: ' + hl);
  console.log('aprendiz: se contrata y se explica; pasarle un encargo no gasta turno; entrega, rotura, chapuza que vuelve y cierre del día, comprobados');

  const ferr = await page.evaluate(() => { const e = window.G.ui.frameError(); return e ? String(e.stack || e) : null; });
  if (ferr) { fail++; console.log('ERROR de dibujo:', ferr); }
  if (errors.length) { fail += errors.length; console.log(errors.join('\n')); }
  console.log(fail ? 'RESULTADO: ' + fail + ' fallos' : 'RESULTADO: todo correcto');
  await browser.close(); server.close(); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
