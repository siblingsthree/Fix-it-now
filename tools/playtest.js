// Prueba automática: node tools/playtest.js [carpeta-capturas]
// 1) resuelve todas las averías con el solucionador (sin atascos, sin errores)
// 2) juega el encargo tutorial con toques reales y hace capturas de cada aparato
// 3) repara cada avería con toques reales; 4) encargos con segunda avería oculta; 5) tienda, local y compradores
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), out = process.argv[2] || path.join(root, '.shots');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(root, p), (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
(async () => {
  fs.mkdirSync(out, { recursive: true });
  await new Promise((r) => server.listen(0, r));
  const url = 'http://localhost:' + server.address().port + '/' + (process.env.PAGE || 'index.html');
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.goto(url); await page.waitForTimeout(400);
  let fail = 0;
  const shot = (n) => page.screenshot({ path: path.join(out, n + '.png') });
  // SHARD=i/n reparte las secciones lentas (3 y 4) entre n procesos en paralelo
  const [si, sn] = (process.env.SHARD || '0/1').split('/').map(Number), mine = (x, i) => i % sn === si;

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

  // ---------- 2. flujo real con toques ----------
  await shot('01-intro');
  await page.click('[data-act="start"]'); await page.waitForTimeout(1300); await shot('02-cliente');
  await page.click('[data-act="examine"]'); await page.waitForTimeout(350); await shot('03-presupuesto');
  await page.click('[data-act="quote"][data-arg="low"]'); await page.waitForTimeout(300);
  await page.click('[data-act="bench"]'); await page.waitForTimeout(400); await shot('04-taller');
  const stepInfo = () => page.evaluate(() => {
    const G = window.G, B = G.ui.B, job = B.job, st = job.solve(); let pt = null;
    if (st.part) {
      const p = job.P[st.part], v = B.view; let x, y;
      if (st.pad != null) { x = p.pads[st.pad].x; y = p.pads[st.pad].y; } else if (p.shape.r != null || p.shape.rx != null) { x = p.shape.cx; y = p.shape.cy; } else { x = p.shape.x + p.shape.w / 2; y = p.shape.y + p.shape.h / 2; }
      // si el centro lo tapa otra pieza, busca un punto libre dentro de la forma
      const free = (px, py) => { const h = G.ui.hitTest(px, py, st.tool); return h && h.id === st.part && (st.pad == null || h.pad === st.pad); };
      if (!free(x, y) && p.shape.rx != null) { outer: for (const k of [0.45, 0.7, 0.9]) for (let a = 0; a < 6.3; a += 0.3) { const px = p.shape.cx + Math.cos(a) * p.shape.rx * k, py = p.shape.cy + Math.sin(a) * p.shape.ry * k; if (free(px, py)) { x = px; y = py; break outer; } } }
      if (!free(x, y) && p.shape.r == null && p.shape.rx == null) { outer: for (let i = 1; i < 10; i++) for (let j = 1; j < 10; j++) { const px = p.shape.x + p.shape.w * i / 10, py = p.shape.y + p.shape.h * j / 10; if (free(px, py)) { x = px; y = py; break outer; } } }
      if (!free(x, y) && p.shape.r != null) { for (let a = 0; a < 6.3; a += 0.4) { const px = p.shape.cx + Math.cos(a) * p.shape.r * 0.8, py = p.shape.cy + Math.sin(a) * p.shape.r * 0.8; if (free(px, py)) { x = px; y = py; break; } } }
      const r = document.querySelector('#cv').getBoundingClientRect();
      pt = { x: r.left + v.ox + x * v.s, y: r.top + v.oy + y * v.s, free: free(x, y) };
    }
    return { st, pt, text: job.stepText(st) };
  });
  async function playJob(label, shots, how) {
    let n = 0;
    await page.evaluate(() => { window.G.ui.C.result = null; });
    while (n++ < 400) {
      // la hoja de la segunda avería salta en cuanto se ve la pieza, aunque la reparación principal siga a medias
      if (await page.locator('[data-act="extra"]').first().isVisible().catch(() => false)) { await page.click('[data-act="extra"][data-arg="' + (how || 'gift') + '"]'); await page.waitForTimeout(120); continue; }
      const { st, pt, text } = await stepInfo();
      if (st.tool) { const sel = '.tool[data-arg="' + st.tool + '"]'; if (!(await page.$(sel))) { console.log('FALLO UI: falta herramienta', st.tool); fail++; return; } await page.click(sel); }
      if (st.a === 'buy') { await page.click('#btnParts'); await page.waitForTimeout(150); await page.click('[data-act="buypart"][data-arg="' + st.part + '"]'); }
      else if (st.a === 'install') await page.click('.chip[data-arg="' + st.item + '"]');
      else if (st.a === 'test') await page.click('#btnTest');
      else if (st.a === 'decide') { await page.click('[data-act="extra"][data-arg="' + (how || 'gift') + '"]'); await page.waitForTimeout(120); }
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
    else console.log('UI ok: ' + label + ' en ' + n + ' pasos, beneficio ' + res.net + ' €');
    if (shots) await shot(label + '-resultado');
  }
  await playJob('05-tutorial', true);

  // ---------- 3. cada avería con toques reales, con todas las herramientas ----------
  // con alfombrilla y atornillador eléctrico los tornillos van más rápido: la prueba dura la mitad
  const ids = await page.evaluate(() => { const s = window.G.state; s.tools = window.G.tools.map((t) => t.id); s.tutorial = false; s.perks = ['mat']; s.ups = ['edriver']; return window.G.faults.map((f) => f.id); });
  for (const id of ids.filter(mine)) {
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
    if (!mine(0, i)) continue;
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

  const ferr = await page.evaluate(() => { const e = window.G.ui.frameError(); return e ? String(e.stack || e) : null; });
  if (ferr) { fail++; console.log('ERROR de dibujo:', ferr); }
  if (errors.length) { fail += errors.length; console.log(errors.join('\n')); }
  console.log(fail ? 'RESULTADO: ' + fail + ' fallos' : 'RESULTADO: todo correcto');
  await browser.close(); server.close(); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
