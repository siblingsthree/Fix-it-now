// Material gráfico de las tiendas, sacado del juego real:
//   node tools/store-shots.js             → store/<tamaño>/NN-escena.jpg + gráficos de Google Play
//   node tools/store-shots.js --raw       → capturas sin rótulo (tal cual se ve la app)
//   node tools/store-shots.js --only ios-6.9   → un solo tamaño
//   node tools/store-shots.js --preview <carpeta>   → vista rápida a baja resolución (para retocar escenas)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), out = path.join(root, 'store');
const arg = (k) => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1] || ''; };
const RAW = process.argv.includes('--raw'), ONLY = arg('--only'), PREVIEW = arg('--preview');

// tamaños que piden las tiendas (px = puntos CSS × densidad)
const SETS = [
  { id: 'ios-6.9', w: 440, h: 956, dpr: 3 },      // 1320 × 2868 · iPhone 6,9" (obligatorio)
  { id: 'ios-6.5', w: 428, h: 926, dpr: 3 },      // 1284 × 2778 · iPhone 6,5"
  { id: 'ipad-13', w: 1032, h: 1376, dpr: 2 },    // 2064 × 2752 · iPad 13" (obligatorio si la app admite iPad); vale también para tabletas en Google Play
  { id: 'android', w: 432, h: 768, dpr: 2.5 },    // 1080 × 1920 · teléfono en Google Play
];

const TOOLS = ['hand', 'ph', 'spudger', 'precision', 'security', 'tweezers', 'brush', 'multimeter', 'lupa', 'iron', 'hotair', 'ultra', 'thermal', 'microscope'];
const SAVE = { money: 1284.5, tools: TOOLS, rep: 212, day: 18, served: 131, dayServed: 3, dayEarned: 186, done: 118, perfect: 109,
  reviews: [5, 5, 4, 5, 5, 5, 5, 4, 5, 5, 5, 5, 5, 5, 4, 5, 5, 5, 5, 5].map((s, i) => ({ n: 'Cliente', s, t: 'Bien.', d: 15 + (i >> 3) })), pending: [], dayCap: 9, lastFault: 'router-cap', tutorial: false, sound: false, won: true, seed: 28122, stock: {}, regulars: [],
  rentDay: 17, dayRent: 0, svc: ['pickup', 'express', 'card', 'warranty'], cons: { tin: 16, bath: 3, iso: 3, paste: 9 }, kinds: {}, devsDone: {}, local: 2, goods: { lamp: 2, cells: 1, air: 2 }, sold: 61, found: 6,
  ups: ['coffee', 'till', 'neon', 'rack', 'edriver'], decor: ['plant', 'lights', 'cat'], claimed: [], bal: 2, tut: { did: {}, paid: {}, seen: {}, off: true } };

// avanza una reparación hasta dejar la pieza averiada a la vista (o `n` pasos) y la pone en el banco
const bench = (fault, more) => async (page) => {
  await page.evaluate(([id, extra]) => {
    const G = window.G, C = G.ui.C, f = G.faultById(id), job = new G.Job(f), all = G.tools.map((t) => t.id);
    let n = 0; while (n++ < 80 && !job.visible(job.target)) G.runStep(job, job.solve(all));
    for (let i = 0; i < extra; i++) G.runStep(job, job.solve(all));
    C.fault = f; C.shown = f; C.level = 'fair'; job.quote = f.price; job.symShown = f.sym; G.ui.enterBench(job);
  }, [fault, more || 0]);
  await page.waitForTimeout(900);
};
const counter = async (page) => { await page.waitForFunction(() => window.G.ui.C.phase === 'talk' && window.G.ui.C.fault, null, { timeout: 15000 }); await page.waitForTimeout(1700); };

const SCENES = [
  { id: 'mostrador', seed: 7, title: 'Tu propio taller de reparaciones', sub: 'Cada cliente llega con un aparato y un problema', run: counter },
  { id: 'presupuesto', seed: 7, title: 'Escucha, diagnostica y pon precio', sub: 'Barato, justo o caro: tú decides', run: async (page) => {
    await counter(page); await page.click('[data-act="examine"]'); await page.waitForTimeout(350);
    const g = await page.$('[data-act="guess"]:not([disabled])'); if (g) { await g.click(); await page.waitForTimeout(350); }
  } },
  { id: 'desmontaje', seed: 3, title: 'Desmonta tornillo a tornillo', sub: 'Cada herramienta abre un tipo de reparación', run: bench('con-apu') },
  { id: 'averia', seed: 4, title: 'Encuentra la avería de verdad', sub: 'Mide, mira con lupa y suelda', run: bench('laptop-chg') },
  { id: 'aparatos', seed: 5, title: '22 aparatos, más de 100 averías', sub: 'Móviles, consolas, portátiles, gráficas…', run: bench('gpu-vram') },
  { id: 'tienda', seed: 6, title: 'Invierte en herramientas y local', sub: 'Del cuartucho al centro técnico', save: { tools: TOOLS.slice(0, 9), money: 1284.5 }, run: async (page) => { await counter(page); await page.click('#btnStore'); await page.waitForTimeout(400); await page.evaluate(() => { const sc = document.querySelector('#sheet .scroll') || document.querySelector('#sheet'); const b = [...document.querySelectorAll('#sheet .row')].find((r) => r.querySelector('button:not([disabled]):not(.own)') && /€/.test(r.textContent)); const K = window.G.ui.view().K || 1; if (b && sc) sc.scrollTop += (b.getBoundingClientRect().top - sc.getBoundingClientRect().top) / K - sc.clientHeight * 0.45; }); await page.waitForTimeout(300); } },
];

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const serve = () => new Promise((ok) => {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    fs.readFile(path.join(root, p), (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
  });
  server.listen(0, () => ok(server));
});

// rótulo + captura enmarcada, todo a tamaño final
const frame = (set, sc, shot) => {
  const tab = set.w > 700, u = set.w / 100, k = tab ? 0.79 : Math.min(0.8, (set.h - 43.2 * u) / set.h); // el rótulo necesita ~40 u de alto
  return '<!doctype html><meta charset="utf-8"><style>' +
    'html,body{margin:0;height:100%;overflow:hidden}body{background:radial-gradient(120% 70% at 50% 0%,#3a2a14 0%,#1c1a18 46%,#101114 100%);font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display","Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:#fff;text-align:center}' +
    'h1{margin:0;padding:' + (tab ? 4.2 : 7.5) * u + 'px ' + 6 * u + 'px 0;font-size:' + (tab ? 4.6 : 7.4) * u + 'px;line-height:1.08;font-weight:800;letter-spacing:-.02em;text-wrap:balance}' +
    'p{margin:' + 1.6 * u + 'px ' + 7 * u + 'px 0;font-size:' + (tab ? 2.5 : 4.1) * u + 'px;line-height:1.25;color:#f0a13a;font-weight:600;text-wrap:balance}' +
    'img{position:absolute;left:50%;bottom:' + (tab ? 2.4 : 3.2) * u + 'px;width:' + set.w * k + 'px;height:' + set.h * k + 'px;transform:translateX(-50%);border-radius:' + (tab ? 2.2 : 5.5) * u + 'px;box-shadow:0 0 0 ' + 0.9 * u + 'px #0b0c0e,0 0 0 ' + 1.15 * u + 'px #4a4d55,0 ' + 3 * u + 'px ' + 9 * u + 'px #000c}' +
    '</style><h1>' + sc.title + '</h1><p>' + sc.sub + '</p><img src="data:image/png;base64,' + shot.toString('base64') + '">';
};

(async () => {
  const server = await serve(), url = 'http://localhost:' + server.address().port + '/index.html';
  const browser = await chromium.launch();
  const sets = PREVIEW ? [{ id: 'preview', w: 440, h: 956, dpr: 1 }] : SETS.filter((s) => !ONLY || s.id === ONLY);
  const errs = []; let hero = null;
  for (const set of sets) {
    const dir = PREVIEW ? path.resolve(PREVIEW) : path.join(out, set.id); fs.mkdirSync(dir, { recursive: true });
    const ctx = await browser.newContext({ viewport: { width: set.w, height: set.h }, screen: { width: set.w, height: set.h }, deviceScaleFactor: set.dpr, isMobile: true, hasTouch: true, locale: 'es-ES',
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
    let n = 0;
    for (const sc of SCENES) {
      const page = await ctx.newPage(); n++;
      page.on('pageerror', (e) => errs.push(set.id + ' ' + sc.id + ': ' + e));
      await page.addInitScript(([sv, seed]) => {
        localStorage.setItem('fixitnow.save.v1', JSON.stringify(sv));
        let a = seed * 2654435761 >>> 0; Math.random = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
      }, [Object.assign({}, SAVE, sc.save || {}), +(arg('--seed') || sc.seed)]);
      await page.goto(url); await page.waitForTimeout(500);
      await sc.run(page);
      await page.evaluate(() => { document.querySelectorAll('.toast').forEach((t) => t.remove()); });
      const shot = await page.screenshot({ type: 'png' }); if (set.id === 'android' && sc.id === 'desmontaje') hero = shot;
      const file = path.join(dir, String(n).padStart(2, '0') + '-' + sc.id + (PREVIEW ? '.png' : '.jpg'));
      if (!RAW) { await page.setContent(frame(set, sc, shot)); await page.waitForTimeout(150); }
      fs.writeFileSync(file, await page.screenshot(PREVIEW ? { type: 'png' } : { type: 'jpeg', quality: 90 }));
      await page.close(); console.log(path.relative(root, file));
    }
    await ctx.close();
  }
  if (!PREVIEW && !ONLY) {
    // Google Play: icono 512 y gráfico de cabecera 1024 × 500 (sin transparencia)
    fs.copyFileSync(path.join(root, 'icons', 'icon-512.png'), path.join(out, 'play-icon-512.png'));
    const page = await browser.newPage({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 });
    const icon = fs.readFileSync(path.join(root, 'icons', 'icon-512.png')).toString('base64');
    await page.setContent('<!doctype html><meta charset="utf-8"><style>html,body{margin:0;height:100%;overflow:hidden}body{background:radial-gradient(90% 130% at 22% 40%,#3a2a14 0%,#1c1a18 55%,#101114 100%);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:#fff}' +
      '.i{position:absolute;left:64px;top:92px;width:132px;height:132px;border-radius:30px;box-shadow:0 12px 36px #000a}h1{position:absolute;left:224px;top:96px;margin:0;font-size:68px;line-height:1;font-weight:800;letter-spacing:-.02em}' +
      'p{position:absolute;left:226px;top:176px;margin:0;font-size:27px;color:#f0a13a;font-weight:600}.t{position:absolute;left:64px;top:282px;width:520px;font-size:30px;line-height:1.3;color:#d6d8dd}' +
      '.s{position:absolute;right:84px;top:38px;width:290px;border-radius:26px;transform:rotate(5deg);box-shadow:0 0 0 5px #0b0c0e,0 0 0 7px #4a4d55,0 24px 60px #000c}</style>' +
      '<img class="i" src="data:image/png;base64,' + icon + '"><h1>Fix It Now</h1><p>Tu taller de reparaciones</p><div class="t">Atiende, presupuesta, desmonta y repara móviles, consolas y ordenadores.</div><img class="s" src="data:image/png;base64,' + hero.toString('base64') + '">');
    await page.waitForTimeout(200);
    fs.writeFileSync(path.join(out, 'play-feature-1024x500.png'), await page.screenshot({ type: 'png' }));
    await page.close(); console.log('store/play-icon-512.png\nstore/play-feature-1024x500.png');
  }
  await browser.close(); server.close();
  if (errs.length) { console.log('ERRORES:\n' + errs.join('\n')); process.exit(1); }
})();
