// Prueba automática: node tools/playtest.js [carpeta-capturas]
// 1) resuelve todas las averías con el solucionador (sin atascos, sin errores)
// 2) juega el encargo tutorial con toques reales y hace capturas de cada aparato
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
  async function playJob(label, shots) {
    let n = 0;
    await page.evaluate(() => { window.G.ui.C.result = null; });
    while (n++ < 400) {
      const { st, pt, text } = await stepInfo();
      if (st.tool) { const sel = '.tool[data-arg="' + st.tool + '"]'; if (!(await page.$(sel))) { console.log('FALLO UI: falta herramienta', st.tool); fail++; return; } await page.click(sel); }
      if (st.a === 'buy') { await page.click('#btnParts'); await page.waitForTimeout(150); await page.click('[data-act="buypart"][data-arg="' + st.part + '"]'); }
      else if (st.a === 'install') await page.click('.chip[data-arg="' + st.item + '"]');
      else if (st.a === 'test') await page.click('#btnTest');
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
  const ids = await page.evaluate(() => { window.G.state.tools = window.G.tools.map((t) => t.id); window.G.state.tutorial = false; return window.G.faults.map((f) => f.id); });
  for (const id of ids) {
    await page.evaluate((fid) => {
      const G = window.G; document.querySelector('#modal').classList.add('hidden');
      G.ui.C.cust = G.ui.C.cust || { name: 'Test', look: {}, gen: 0 }; G.ui.C.fault = G.faultById(fid); G.ui.C.level = 'fair';
      G.ui.enterBench(new G.Job(G.faultById(fid)));
    }, id);
    await page.waitForTimeout(250);
    await shot('dev-' + id + '-a');
    // abre hasta dejar a la vista la pieza averiada y captura
    await page.evaluate(() => { const G = window.G, job = G.ui.B.job; let n = 0; while (n++ < 60 && !job.visible(job.target)) G.runStep(job, job.solve()); });
    await page.waitForTimeout(350);
    await shot('dev-' + id + '-b');
    await page.evaluate((fid) => { const G = window.G; G.ui.enterBench(new G.Job(G.faultById(fid))); }, id);
    await playJob(id, false);
    await page.evaluate(() => document.querySelector('#modal').classList.add('hidden'));
  }
  const ferr = await page.evaluate(() => { const e = window.G.ui.frameError(); return e ? String(e.stack || e) : null; });
  if (ferr) { fail++; console.log('ERROR de dibujo:', ferr); }
  if (errors.length) { fail += errors.length; console.log(errors.join('\n')); }
  console.log(fail ? 'RESULTADO: ' + fail + ' fallos' : 'RESULTADO: todo correcto');
  await browser.close(); server.close(); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
