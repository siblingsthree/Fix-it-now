// Comprueba el comportamiento de la app nativa sin compilarla: carga el juego con un puente de Capacitor falso
// que apunta cada llamada (botón «atrás» de Android, vibración, reloj en segundo plano y vídeos de AdMob).
//   node tools/native-check.js
const { chromium, devices } = require('playwright');
const SAVE = { money: 300, tools: ['hand', 'ph', 'spudger', 'brush'], rep: 30, day: 4, served: 12, dayServed: 0, dayEarned: 0, done: 10, perfect: 9, reviews: [], pending: [], dayCap: 6, tutorial: false, sound: false, won: false, seed: 7, stock: {}, regulars: [],
  rentDay: 3, dayRent: 0, svc: [], cons: { iso: 6 }, kinds: {}, devsDone: {}, local: 0, goods: {}, ups: [], claimed: [], bal: 2, perks: [], adProg: {}, tut: { did: {}, paid: {}, seen: {}, off: true } };
(async () => {
  let bad = 0; const ok = (c, m) => { console.log((c ? '  ok  ' : '  FALLO ') + m); if (!c) bad++; };
  const http = require('http'), fs = require('fs'), path = require('path'), root = path.resolve(__dirname, '..');
  const server = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(root, p), (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : p.endsWith('.png') ? 'image/png' : 'text/html' }); res.end(d); }); });
  await new Promise((r) => server.listen(0, r));
  const browser = await chromium.launch(), ctx = await browser.newContext({ ...devices['Pixel 7'] }), pg = await ctx.newPage(); const e2 = [];
  pg.on('pageerror', (e) => e2.push(String(e))); pg.on('console', (m) => { if (m.type() === 'error') e2.push(m.text()); });
  await pg.addInitScript((sv) => {
    localStorage.setItem('fixitnow.save.v1', JSON.stringify(sv));
    const calls = (window.__calls = []), ls = (window.__ls = {}), adMode = (window.__ad = { mode: 'ok' });
    const mk = (name) => new Proxy({}, { get: (t, m) => (...a) => {
      calls.push(name + '.' + m + (a.length && typeof a[0] !== 'function' ? ':' + JSON.stringify(a[0]) : a.length ? ':' + a[0] : ''));
      if (m === 'addListener') { ls[name + '.' + a[0]] = a[1]; return Promise.resolve({ remove() { delete ls[name + '.' + a[0]]; } }); }
      if (name === 'AdMob' && m === 'requestConsentInfo') return Promise.resolve({ isConsentFormAvailable: true, status: 'REQUIRED' });
      if (name === 'AdMob' && m === 'prepareRewardVideoAd' && adMode.mode === 'nofill') return Promise.reject(new Error('no fill'));
      if (name === 'AdMob' && m === 'showRewardVideoAd') { setTimeout(() => { if (adMode.mode === 'ok') ls['AdMob.onRewardedVideoAdReward']({ type: 'x', amount: 1 }); ls['AdMob.onRewardedVideoAdDismissed'](); }, 60); return Promise.resolve({}); }
      return Promise.resolve({});
    } });
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', registerPlugin: mk };
  }, SAVE);
  await pg.goto('http://localhost:' + server.address().port + '/index.html'); await pg.waitForTimeout(800);
  const calls = () => pg.evaluate(() => window.__calls.splice(0));
  let c = await calls();
  ok(c.some((x) => x === 'App.addListener:"backButton"'), 'la app escucha el botón atrás');
  ok(await pg.evaluate(() => window.G.ads.provider().name) === 'admob', 'anuncios: AdMob (' + (await pg.evaluate(() => window.G.ads.provider().name)) + ')');
  ok(await pg.evaluate(() => window.G.cloud.base) === 'https://fix-it-now.tiny-field-1173.workers.dev', 'la nube usa la dirección completa');
  // vibración
  await pg.evaluate(() => { window.G.sfx('pop'); }); await pg.waitForTimeout(60); await pg.evaluate(() => { window.G.sfx('ok'); }); await pg.waitForTimeout(60); await pg.evaluate(() => { window.G.sfx('tap'); });
  c = await calls(); ok(c.join('|') === 'Haptics.impact:{"style":"MEDIUM"}|Haptics.notification:{"type":"SUCCESS"}', 'vibración: ' + c.join(' | '));
  await pg.click('#btnMenu'); await pg.waitForTimeout(150); ok(!!(await pg.$('[data-act="haptic"]')), 'el menú deja apagar la vibración');
  await pg.click('[data-act="haptic"]'); await pg.evaluate(() => { window.G.sfx('pop'); }); c = await calls(); ok(!c.some((x) => x.startsWith('Haptics')), 'vibración apagada: nada (' + c.join('|') + ')');
  await pg.click('[data-act="haptic"]'); await calls();
  // atrás
  const back = () => pg.evaluate(() => window.__ls['App.backButton']({ canGoBack: false }));
  await back(); await pg.waitForTimeout(100); ok(await pg.evaluate(() => document.querySelector('#modal').classList.contains('hidden')), 'atrás cierra el menú');
  await back(); c = await calls(); ok(c.includes('App.minimizeApp'), 'atrás en el mostrador: a segundo plano (' + c.join('|') + ')');
  await pg.evaluate(() => { const G = window.G; G.ui.C.cust = G.ui.C.cust || { name: 'Test', look: {}, gen: 0 }; G.ui.C.fault = G.faultById('laptop-dust'); G.ui.C.level = 'fair'; G.ui.enterBench(new G.Job(G.faultById('laptop-dust'))); });
  await pg.waitForTimeout(300); await back(); await pg.waitForTimeout(100);
  ok((await pg.textContent('#sheet')).includes('Abandonar'), 'atrás en el taller pregunta antes de abandonar'); c = await calls(); ok(!c.includes('App.minimizeApp'), 'y no saca de la app');
  await back(); await pg.waitForTimeout(100); ok(await pg.evaluate(() => document.querySelector('#modal').classList.contains('hidden') && window.G.ui.view().scene === 'bench'), 'atrás otra vez = seguir trabajando');

  // reloj urgente en pausa
  const t = await pg.evaluate(async () => { const G = window.G, j = G.ui.B.job; j.urgent = { limit: 100, t0: performance.now(), late: false }; const before = j.urgent.t0;
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); await new Promise((r) => setTimeout(r, 400));
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange')); const d = j.urgent.t0 - before; delete j.urgent; return d; });
  ok(t > 350 && t < 600, 'el reloj urgente se para en segundo plano (' + Math.round(t) + ' ms devueltos)');
  // al pasar a segundo plano se guarda; al cerrar o recargar, no (no debe resucitar una partida borrada)
  const sv = await pg.evaluate(() => { const G = window.G, KEY = 'fixitnow.save.v1', hide = () => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); };
    const show = () => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange')); };
    localStorage.removeItem(KEY); hide(); const bg = !!localStorage.getItem(KEY); show();
    localStorage.removeItem(KEY); window.dispatchEvent(new Event('pagehide')); hide(); const closing = !!localStorage.getItem(KEY); window.dispatchEvent(new Event('pageshow')); show(); G.saveState();
    return { bg, closing }; });
  ok(sv.bg, 'al pasar a segundo plano guarda la partida'); ok(!sv.closing, 'al cerrar o recargar no reescribe una partida borrada');
  // anuncio con recompensa
  let r = await pg.evaluate(() => window.G.ads.showRewarded('perk_mat')); c = await calls();
  ok(r === true, 'vídeo visto entero → recompensa'); ok(c.some((x) => x === 'AdMob.showConsentForm') && c.some((x) => x.startsWith('AdMob.initialize:') && x.includes('ParentalGuidance')), 'consentimiento y tope de clasificación antes del primer anuncio');
  ok(c.some((x) => x.includes('ca-app-pub-') && x.startsWith('AdMob.prepareRewardVideoAd')), 'pide el bloque de Android');
  await pg.evaluate(() => { window.__ad.mode = 'closed'; }); r = await pg.evaluate(() => window.G.ads.showRewarded('perk_mat')); ok(r === false, 'vídeo cerrado antes de tiempo → sin recompensa');
  await pg.evaluate(() => { window.__ad.mode = 'nofill'; }); r = await pg.evaluate(() => window.G.ads.showRewarded('perk_mat')); ok(r === false, 'sin anuncios disponibles → sin recompensa'); ok(!(await pg.$('#adWait')) && !(await pg.$('#adSim')), 'y no queda ninguna pantalla de espera ni anuncio simulado');
  if (e2.length) { bad += e2.length; console.log(e2.join('\n')); }
  console.log(bad ? 'RESULTADO: ' + bad + ' fallos' : 'RESULTADO: app nativa simulada, todo correcto');
  await browser.close(); server.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
