// Comprueba el comportamiento de la app nativa sin compilarla: carga el juego con un puente de Capacitor falso
// que apunta cada llamada (botón «atrás» de Android, vibración, reloj en segundo plano, anuncios de AdMob y la compra «Sin anuncios»).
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
    const PID = 'net.siblingsthree.fixitnow.noads', iap = (window.__iap = { owned: sessionStorage.getItem('iapOwned') === '1', buy: 'ok' });
    const tx = () => ({ productIdentifier: PID, transactionId: '1', purchaseDate: '2026-12-19T10:00:00Z', purchaseState: '1' });
    const mk = (name) => new Proxy({}, { get: (t, m) => (...a) => {
      calls.push(name + '.' + m + (a.length && typeof a[0] !== 'function' ? ':' + JSON.stringify(a[0]) : a.length ? ':' + a[0] : ''));
      if (m === 'addListener') { ls[name + '.' + a[0]] = a[1]; return Promise.resolve({ remove() { delete ls[name + '.' + a[0]]; } }); }
      if (name === 'AdMob' && m === 'showInterstitial') { setTimeout(() => { const f = ls['AdMob.interstitialAdDismissed']; if (f) f(); }, 60); return Promise.resolve(); }
      if (name === 'NativePurchases' && m === 'getProducts') return Promise.resolve({ products: [{ identifier: PID, title: 'Sin anuncios', price: 3.99, priceString: '3,99 €', currencyCode: 'EUR' }] });
      if (name === 'NativePurchases' && m === 'getPurchases') return Promise.resolve({ purchases: iap.owned ? [tx()] : [] });
      if (name === 'NativePurchases' && m === 'purchaseProduct') { if (iap.buy !== 'ok') return Promise.reject(Object.assign(new Error('User cancelled the purchase'), { code: 'USER_CANCELLED' })); iap.owned = true; return Promise.resolve(tx()); }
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
  // anuncio entre días (intersticial) al pulsar «Abrir mañana»
  const newday = () => pg.evaluate(async () => { const G = window.G, d0 = G.state.day; G.ui.ACT.newday(); await new Promise((r) => setTimeout(r, 450)); return [d0, G.state.day]; });
  await pg.evaluate(() => { const G = window.G; window.__ad.mode = 'ok'; G.ads.INTER.gapMs = 0; G.state.rwDay = 0; }); await calls();
  let d = await newday(); c = await calls();
  ok(c.some((x) => x.startsWith('AdMob.prepareInterstitial') && x.includes('/1033173712')) && c.includes('AdMob.showInterstitial'), 'al abrir mañana sale el intersticial (bloque de Android)');
  ok(d[1] === d[0] + 1, 'y al cerrarlo empieza el día ' + d[1]);
  await pg.evaluate(() => { window.G.ads.INTER.gapMs = 240000; }); d = await newday(); c = await calls();
  ok(!c.includes('AdMob.showInterstitial') && d[1] === d[0] + 1, 'otro día en menos de 4 minutos: sin anuncio');
  await pg.evaluate(() => { const G = window.G; G.ads.INTER.gapMs = 0; G.state.rwDay = G.state.day; }); d = await newday(); c = await calls();
  ok(!c.includes('AdMob.showInterstitial') && d[1] === d[0] + 1, 'el día en que vio un vídeo voluntario: sin anuncio');
  ok(await pg.evaluate(() => { const G = window.G; return !G.ads.interDue(Object.assign({}, G.state, { day: 2, rwDay: 0 })) && !G.ads.interDue(Object.assign({}, G.state, { tutorial: true, rwDay: 0 })); }), 'los dos primeros días y el tutorial, sin anuncios entre días');
  // compra «Sin anuncios»
  ok(await pg.evaluate(() => window.G.iap.available() && window.G.iap.price() === '3,99 €'), 'la compra está disponible y muestra el precio de la tienda (' + (await pg.evaluate(() => window.G.iap.price())) + ')');
  await pg.evaluate(() => { window.__iap.buy = 'cancel'; }); let b = await pg.evaluate(() => window.G.iap.buy());
  ok(!b.ok && /cancelada/.test(b.msg) && !(await pg.evaluate(() => window.G.iap.owned())), 'compra cancelada: sigue con anuncios («' + b.msg + '»)');
  await pg.evaluate(() => { window.__iap.buy = 'ok'; }); b = await pg.evaluate(() => window.G.iap.buy()); c = await calls();
  ok(b.ok && c.some((x) => x.startsWith('NativePurchases.purchaseProduct') && x.includes('net.siblingsthree.fixitnow.noads')), 'compra hecha con el producto de config.js');
  ok(await pg.evaluate(() => { const G = window.G; G.state.rwDay = 0; return G.iap.owned() && localStorage.getItem('fixitnow.noads') === '1' && G.hasPerk('esd') && G.hasPerk('flux') && G.SOLDER.hi === 0.9 && !G.ads.interDue(); }), 'con la compra: sin intersticial y con las tres mejoras de vídeo');
  d = await newday(); c = await calls(); ok(!c.includes('AdMob.showInterstitial') && d[1] === d[0] + 1, 'abrir mañana con la compra: sin anuncio');
  // otro móvil o app reinstalada: al abrir, la tienda devuelve la compra
  await pg.evaluate(() => { localStorage.removeItem('fixitnow.noads'); sessionStorage.setItem('iapOwned', '1'); });
  await pg.reload(); await pg.waitForTimeout(1800);
  ok(await pg.evaluate(() => window.G.iap.owned() && localStorage.getItem('fixitnow.noads') === '1'), 'al abrir la app en otro móvil, la compra se recupera sola');
  await pg.evaluate(() => { localStorage.removeItem('fixitnow.noads'); sessionStorage.removeItem('iapOwned'); });
  await pg.reload(); await pg.waitForTimeout(1800);
  ok(!(await pg.evaluate(() => window.G.iap.owned())), 'sin compra en la cuenta de la tienda: con anuncios');
  b = await pg.evaluate(() => window.G.iap.restore()); ok(!b.ok && /no tiene/.test(b.msg), 'restaurar sin compra lo dice («' + b.msg + '»)');
  await pg.evaluate(() => { window.__iap.owned = true; }); b = await pg.evaluate(() => window.G.iap.restore()); c = await calls();
  ok(b.ok && c.includes('NativePurchases.restorePurchases') && (await pg.evaluate(() => window.G.iap.owned())), 'restaurar compras la recupera');
  await pg.click('#btnMenu'); await pg.waitForTimeout(150); ok((await pg.textContent('#sheet')).includes('Sin anuncios: comprada'), 'el menú dice que ya está comprada');
  if (e2.length) { bad += e2.length; console.log(e2.join('\n')); }
  console.log(bad ? 'RESULTADO: ' + bad + ' fallos' : 'RESULTADO: app nativa simulada, todo correcto');
  await browser.close(); server.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
