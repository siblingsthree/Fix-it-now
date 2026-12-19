/* Fix It Now — servicios: mejoras por vídeo, capa de anuncios y partida en la nube */
(function () {
  'use strict';
  const G = window.G;

  /* ---------- mejoras que solo se consiguen viendo vídeos ---------- */
  G.perks = [
    { id: 'mat', name: 'Alfombrilla magnética', desc: 'Los tornillos entran y salen un 40 % más rápido.', ads: 1 },
    { id: 'flux', name: 'Flux de calidad', desc: 'Ensancha la zona verde al soldar: menos soldaduras frías y pads quemados.', ads: 2 },
    { id: 'esd', name: 'Pulsera antiestática', desc: 'Perdona el primer error de cada encargo.', ads: 3 }
  ];
  G.perkById = (id) => G.perks.find((p) => p.id === id);
  G.applyPerks = function () {
    const flux = G.hasPerk('flux');
    G.SOLDER.lo = flux ? 0.42 : 0.5; G.SOLDER.hi = flux ? 0.9 : 0.8;
  };
  // devuelve true si con este vídeo se ha completado la mejora
  G.perkProgress = function (id) {
    const s = G.state, p = G.perkById(id); if (!p || G.hasPerk(id)) return false;
    s.adProg = s.adProg || {}; s.adProg[id] = (s.adProg[id] || 0) + 1;
    const done = s.adProg[id] >= p.ads;
    if (done) { s.perks = (s.perks || []).concat([id]); G.applyPerks(); }
    G.saveState(); return done;
  };

  /* ---------- anuncios con recompensa ----------
     El juego solo llama a G.ads.showRewarded(lugar) → Promise<boolean> (true = vídeo visto entero).
     Proveedores, por orden de preferencia:
       1. AdMob nativo, si el juego va empaquetado con Capacitor y el plugin @capacitor-community/admob
          (los identificadores de los bloques de anuncios están en js/config.js).
       2. Google H5 Games Ads (Ad Placement API de AdSense), si la página ha cargado adsbygoogle.js y define adBreak().
       3. Versión web sin red publicitaria: una pausa de unos segundos en lugar del vídeo.
     En la app de las tiendas solo existe el primero: si AdMob no responde, no hay recompensa.
     Además, G.ads.betweenDays() enseña un anuncio a pantalla completa (intersticial) al pasar de un día al siguiente,
     con las reglas de G.ads.interDue(). La web sin red publicitaria no enseña ninguno. */
  const sim = {
    name: 'sim',
    showInterstitial() { return Promise.resolve(false); },
    showRewarded() {
      return new Promise((resolve) => {
        const el = document.createElement('div'); el.id = 'adSim';
        let left = G.ads.simSeconds;
        const paint = () => {
          el.innerHTML = '<div class="adbox"><small>VERSIÓN WEB · SIN ANUNCIOS</small><b>En la app aquí verías un vídeo</b><p>' +
            (left > 0 ? 'Recompensa en ' + left + ' s' : '¡Recompensa lista!') + '</p>' +
            '<button class="big' + (left > 0 ? ' alt' : '') + '" data-ad="' + (left > 0 ? 'skip' : 'done') + '">' + (left > 0 ? 'Cerrar sin recompensa' : 'Recoger recompensa') + '</button></div>';
        };
        const iv = setInterval(() => { left--; paint(); if (left <= 0) clearInterval(iv); }, 1000);
        el.addEventListener('click', (e) => {
          const b = e.target.closest('[data-ad]'); if (!b) return;
          e.stopPropagation(); clearInterval(iv); el.remove(); resolve(b.dataset.ad === 'done');
        });
        paint(); document.body.appendChild(el);
      });
    }
  };
  const h5 = {
    name: 'h5',
    showInterstitial(placement) {
      return new Promise((resolve) => {
        let shown = false;
        window.adBreak({ type: 'next', name: String(placement || 'next').replace(/[^\w]/g, '_'),
          beforeAd() { shown = true; G.muted = true; }, afterAd() { G.muted = false; }, adBreakDone() { resolve(shown); } });
      });
    },
    showRewarded(placement) {
      return new Promise((resolve) => {
        let ok = false;
        window.adBreak({
          type: 'reward', name: String(placement || 'reward').replace(/[^\w]/g, '_'),
          beforeAd() { G.muted = true; }, afterAd() { G.muted = false; },
          beforeReward(showAdFn) { showAdFn(); },
          adViewed() { ok = true; }, adDismissed() { ok = false; },
          adBreakDone() { resolve(ok); }
        });
      });
    }
  };
  // AdMob nativo a través de Capacitor (iOS y Android)
  const native = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  let AdMob = null, adReady = null;
  const plugin = () => {
    if (AdMob) return AdMob;
    const reg = (window.capacitorExports && window.capacitorExports.registerPlugin) || (window.Capacitor && window.Capacitor.registerPlugin);
    AdMob = reg ? reg('AdMob') : null; return AdMob;
  };
  const adUnit = (kind) => ((G.config.admob || {})[window.Capacitor.getPlatform()] || {})[kind || 'rewarded'] || '';
  const late = (ms) => new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms));
  let interLoad = null; // intersticial ya pedido mientras el jugador lee el resumen del día
  // consentimiento (RGPD), permiso de seguimiento de iOS y arranque del SDK, una sola vez
  function adInit() {
    if (!adReady) {
      adReady = (async () => {
        const P = plugin();
        try { const info = await P.requestConsentInfo(); if (info.isConsentFormAvailable && info.status === 'REQUIRED') await P.showConsentForm(); } catch (e) { /* sin formulario configurado */ }
        try { await P.requestTrackingAuthorization(); } catch (e) { /* solo iOS */ }
        // juego para todos los públicos, no dirigido a niños: se limita la clasificación de los anuncios
        await P.initialize({ tagForChildDirectedTreatment: false, maxAdContentRating: (G.config.admob || {}).maxRating || 'ParentalGuidance' });
      })().catch((e) => { adReady = null; throw e; });
    }
    return adReady;
  }
  const waitBox = (on) => {
    let el = document.getElementById('adWait');
    if (on && !el) { el = document.createElement('div'); el.id = 'adWait'; el.innerHTML = '<div class="adbox"><small>ANUNCIO</small><b>Cargando vídeo…</b></div>'; document.body.appendChild(el); }
    if (!on && el) el.remove();
  };
  const admob = {
    name: 'admob',
    preloadInterstitial() {
      const P = plugin(), id = adUnit('interstitial'); if (!P || !id || interLoad) return;
      interLoad = adInit().then(() => P.prepareInterstitial({ adId: id }));
      interLoad.catch(() => { interLoad = null; });
    },
    async showInterstitial() {
      const P = plugin(), id = adUnit('interstitial'); if (!P || !id) return false;
      const subs = [];
      try {
        await adInit();
        const load = interLoad || P.prepareInterstitial({ adId: id }); interLoad = null;
        await Promise.race([load, late(5000)]); // si no hay anuncio enseguida, el día empieza sin él
        const done = new Promise((resolve) => {
          subs.push(P.addListener('interstitialAdDismissed', () => resolve(true)));
          subs.push(P.addListener('interstitialAdFailedToShow', () => resolve(false)));
          setTimeout(() => resolve(false), 180000); // red de seguridad: nunca deja el juego parado
        });
        await Promise.all(subs);
        P.showInterstitial().catch(() => { /* el resultado llega por los eventos */ });
        return await done;
      } catch (e) { interLoad = null; return false; }
      finally { subs.forEach((s) => Promise.resolve(s).then((h) => h && h.remove && h.remove()).catch(() => {})); }
    },
    async showRewarded() {
      const P = plugin(), id = adUnit(); if (!P || !id) return false;
      waitBox(true);
      const subs = [];
      try {
        await adInit();
        await Promise.race([P.prepareRewardVideoAd({ adId: id }), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 15000))]);
        let earned = false;
        const done = new Promise((resolve) => {
          subs.push(P.addListener('onRewardedVideoAdReward', () => { earned = true; }));
          subs.push(P.addListener('onRewardedVideoAdDismissed', () => resolve(true)));
          subs.push(P.addListener('onRewardedVideoAdFailedToShow', () => resolve(false)));
        });
        await Promise.all(subs);
        waitBox(false);
        P.showRewardVideoAd().catch(() => { /* el resultado llega por los eventos */ });
        const shown = await done;
        return shown && earned;
      } catch (e) { return false; }
      finally { waitBox(false); subs.forEach((s) => Promise.resolve(s).then((h) => h && h.remove && h.remove()).catch(() => {})); }
    }
  };
  // en la app de las tiendas no existe el anuncio de prueba: si AdMob no está, no hay vídeo ni recompensa
  const none = { name: 'none', showRewarded() { return Promise.resolve(false); }, showInterstitial() { return Promise.resolve(false); } };
  let lastInter = Date.now(); // al abrir la app no sale ninguno hasta pasado el intervalo
  G.ads = {
    simSeconds: 5,
    provider() {
      if (native()) return plugin() && adUnit() ? admob : none;
      if (typeof window.adBreak === 'function') return h5;
      return sim;
    },
    isSim() { return this.provider() === sim; },
    // hay vídeos con recompensa de verdad o simulados (en la app sin AdMob, no)
    canReward() { return this.provider() !== none; },
    /* anuncio entre días: desde el final del día INTER.fromDay, como mucho uno cada INTER.gapMs de juego,
       nunca con la compra «Sin anuncios», en el tutorial ni el día en que el jugador ya vio un vídeo voluntario */
    INTER: { fromDay: 3, gapMs: 240000 },
    interDue(s) {
      s = s || G.state; const p = this.provider();
      if (!s || (G.iap && G.iap.owned()) || !p.showInterstitial || p === sim || p === none) return false;
      if (s.tutorial || s.day < this.INTER.fromDay || s.rwDay === s.day) return false;
      return Date.now() - lastInter >= this.INTER.gapMs;
    },
    // se pide el anuncio mientras se lee el resumen del día, para que salga al instante al pulsar «Abrir mañana»
    preload() { const p = this.provider(); if (this.interDue() && p.preloadInterstitial) try { p.preloadInterstitial(); } catch (e) { /* sin anuncio */ } },
    betweenDays() {
      if (!this.interDue()) return Promise.resolve(false);
      lastInter = Date.now();
      let p; try { p = this.provider().showInterstitial('next_day'); } catch (e) { p = Promise.resolve(false); }
      return Promise.resolve(p).catch(() => false).then((ok) => { if (ok) { G.state.interN = (G.state.interN || 0) + 1; lastInter = Date.now(); } return ok; });
    },
    isNative: native,
    // el RGPD obliga a dejar cambiar el consentimiento de anuncios desde dentro de la app
    privacy() { const P = native() && plugin(); return P ? adInit().then(() => P.showPrivacyOptionsForm()).catch(() => {}) : Promise.resolve(); },
    showRewarded(placement) {
      let p; try { p = this.provider().showRewarded(placement); } catch (e) { p = Promise.resolve(false); }
      // el día en que el jugador ve un vídeo por su cuenta ya no le sale el anuncio entre días
      return Promise.resolve(p).catch(() => false).then((ok) => { if (ok && G.state) G.state.rwDay = G.state.day; return ok; });
    }
  };

  /* ---------- puente con la app nativa: botón «atrás» de Android, segundo plano y vibración ----------
     Usa los plugins @capacitor/app y @capacitor/haptics. En la web no hacen nada, salvo la vibración en Android. */
  const plugs = {};
  const nat = (name) => {
    if (!native()) return null;
    if (!(name in plugs)) { const reg = (window.capacitorExports && window.capacitorExports.registerPlugin) || (window.Capacitor && window.Capacitor.registerPlugin); try { plugs[name] = reg ? reg(name) : null; } catch (e) { plugs[name] = null; } }
    return plugs[name];
  };
  const quiet = (p) => { try { Promise.resolve(p).catch(() => {}); } catch (e) { /* sin plugin */ } };
  // qué se nota en la mano con cada sonido del taller (lo demás, nada: vibrar por todo cansa)
  const FEEL = { screw: 'LIGHT', plug: 'LIGHT', lift: 'LIGHT', coin: 'LIGHT', buy: 'LIGHT', pop: 'MEDIUM', crack: 'HEAVY', ok: 'SUCCESS', err: 'WARNING', fail: 'ERROR' };
  const BUZZ = { LIGHT: 8, MEDIUM: 16, HEAVY: 28, SUCCESS: [10, 50, 14], WARNING: [22], ERROR: [30, 50, 30] };
  let lastFeel = 0;
  G.native = {
    is: native,
    onBack(fn) { const P = nat('App'); if (P) try { quiet(P.addListener('backButton', fn)); } catch (e) { /* sin plugin */ } },
    minimize() { const P = nat('App'); if (P) try { quiet(P.minimizeApp()); } catch (e) { /* sin plugin */ } },
    canFeel() { return native() ? !!nat('Haptics') : typeof navigator.vibrate === 'function'; },
    feel(sound) {
      const k = FEEL[sound]; if (!k || G.state.haptic === false) return;
      const t = Date.now(); if (t - lastFeel < 45) return; lastFeel = t;
      const P = nat('Haptics');
      try {
        if (P) quiet(Array.isArray(BUZZ[k]) ? P.notification({ type: k }) : P.impact({ style: k }));
        else if (!native() && navigator.vibrate) navigator.vibrate(BUZZ[k]);
      } catch (e) { /* sin vibración */ }
    }
  };

  /* ---------- compra única «Sin anuncios» ----------
     Plugin @capgo/native-purchases (StoreKit 2 en iOS, Google Play Billing en Android), sin servidor propio.
     Quita el anuncio entre días, da ya las mejoras con vídeo y deja calmar a un cliente sin vídeo.
     Se recuerda aparte de la partida (borrarla o cambiar de cuenta del juego no la pierde) y se vuelve a
     preguntar a la tienda al abrir la app: así vale también en otro móvil con la misma cuenta de Apple o Google. */
  const NK = 'fixitnow.noads';
  let noAds = false, product = null, iapBusy = false;
  try { noAds = window.localStorage.getItem(NK) === '1'; } catch (e) { noAds = false; }
  const pid = () => (G.config.iap || {}).noAds || '';
  const ownIt = (v) => {
    noAds = !!v;
    try { if (noAds) window.localStorage.setItem(NK, '1'); else window.localStorage.removeItem(NK); } catch (e) { /* sin almacenamiento */ }
    if (G.SOLDER) G.applyPerks();
  };
  // compra válida: la nuestra, sin reembolso y (en Android) pagada, no pendiente
  const valid = (t) => !!t && t.productIdentifier === pid() && !t.revocationDate && (t.purchaseState == null || String(t.purchaseState) === '1' || /purchased/i.test(String(t.purchaseState)));
  const IAPERR = { off: 'Las compras solo funcionan en la app de App Store o Google Play.', cancel: 'Compra cancelada: no se te ha cobrado nada.',
    pending: 'El pago está pendiente. Cuando se confirme, los anuncios desaparecerán solos.', fail: 'La tienda no responde. Inténtalo más tarde.', none: 'Esta cuenta de la tienda no tiene la compra «Sin anuncios».' };
  G.iap = {
    owned: () => noAds,
    // en la web no hay compras: los botones no se enseñan
    available: () => native() && !!nat('NativePurchases') && !!pid(),
    price: () => (product && product.priceString) || null,
    async load() {
      const P = this.available() && nat('NativePurchases'); if (!P) return;
      try { P.addListener('transactionUpdated', (t) => { if (valid(t)) ownIt(true); }).catch(() => {}); } catch (e) { /* sin eventos */ }
      try { const r = await P.getProducts({ productIdentifiers: [pid()], productType: 'inapp' }); product = ((r && r.products) || []).find((x) => x.identifier === pid()) || null; } catch (e) { product = null; }
      try { const r = await P.getPurchases({ productType: 'inapp', onlyCurrentEntitlements: true }); if (((r && r.purchases) || []).some(valid)) ownIt(true); } catch (e) { /* sin conexión: vale lo recordado */ }
    },
    // → { ok, msg }
    async buy() {
      const P = this.available() && nat('NativePurchases'); if (!P) return { ok: false, msg: IAPERR.off };
      if (noAds) return { ok: true }; if (iapBusy) return { ok: false, msg: '' }; iapBusy = true;
      try {
        const t = await P.purchaseProduct({ productIdentifier: pid(), productType: 'inapp', quantity: 1 });
        if (valid(t)) { ownIt(true); return { ok: true }; }
        return { ok: false, msg: t && String(t.purchaseState) === '0' ? IAPERR.pending : IAPERR.fail };
      } catch (e) {
        return { ok: false, msg: /cancel/i.test(String((e && (e.code || e.message)) || e)) ? IAPERR.cancel : IAPERR.fail };
      } finally { iapBusy = false; }
    },
    async restore() {
      const P = this.available() && nat('NativePurchases'); if (!P) return { ok: false, msg: IAPERR.off };
      try {
        try { await P.restorePurchases(); } catch (e) { /* algunas tiendas no lo necesitan */ }
        const r = await P.getPurchases({ productType: 'inapp', onlyCurrentEntitlements: true });
        if (((r && r.purchases) || []).some(valid)) { ownIt(true); return { ok: true }; }
        return { ok: false, msg: IAPERR.none };
      } catch (e) { return { ok: false, msg: IAPERR.fail }; }
    }
  };
  if (native()) setTimeout(() => { G.iap.load().catch(() => {}); }, 1200);

  /* ---------- partida en la nube (apodo + contraseña, sin correo) ----------
     La API vive en el mismo dominio que el juego (/api/…). Si no existe (versión de archivo,
     vista previa), las llamadas fallan y el juego sigue guardando solo en el dispositivo. */
  const CK = 'fixitnow.cloud';
  let sess = null, lastPush = 0, timer = null;
  try { sess = JSON.parse(window.localStorage.getItem(CK) || 'null'); } catch (e) { sess = null; }
  const keep = () => { try { if (sess) window.localStorage.setItem(CK, JSON.stringify(sess)); else window.localStorage.removeItem(CK); } catch (e) { /* ignorar */ } };
  async function call(path, body) {
    let r;
    try { r = await fetch(G.cloud.base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); }
    catch (e) { return { ok: false, error: 'offline' }; }
    let j = null; try { j = await r.json(); } catch (e) { /* respuesta no JSON: la API no existe aquí */ }
    if (!j) return { ok: false, error: r.status === 404 || r.status === 405 ? 'unavailable' : 'server' };
    return j;
  }
  G.cloud = {
    base: native() ? G.config.apiBase : '',
    get user() { return sess ? sess.user : null; },
    get lastSync() { return sess ? sess.at || 0 : 0; },
    ERR: {
      offline: 'Sin conexión. Inténtalo de nuevo cuando tengas internet.', unavailable: 'El guardado en la nube no está disponible en esta versión del juego.',
      server: 'El servidor no responde. Inténtalo más tarde.', user: 'El apodo debe tener de 3 a 20 letras, números, punto, guion o guion bajo.',
      pass: 'La contraseña debe tener al menos 6 caracteres.', taken: 'Ese apodo ya está cogido.', auth: 'Apodo o contraseña incorrectos.',
      locked: 'Demasiados intentos. Espera un cuarto de hora.', big: 'La partida es demasiado grande para guardarla.', session: 'La sesión ha caducado: vuelve a entrar.'
    },
    async register(user, pass) {
      const r = await call('/api/register', { user, pass, save: G.state });
      if (r.ok) { sess = { user: r.user, token: r.token, at: Date.now() }; keep(); }
      return r;
    },
    async login(user, pass) {
      const r = await call('/api/login', { user, pass });
      if (r.ok) { sess = { user: r.user, token: r.token, at: 0 }; keep(); }
      return r; // r.save = partida guardada en la nube (o null)
    },
    logout() { sess = null; keep(); },
    async remove(pass) { // borra la cuenta y su partida del servidor
      if (!sess) return { ok: false, error: 'session' };
      const r = await call('/api/delete', { user: sess.user, pass });
      if (r.ok) { sess = null; keep(); }
      return r;
    },
    async push() {
      if (!sess) return { ok: false, error: 'session' };
      const r = await call('/api/save', { user: sess.user, token: sess.token, save: G.state });
      if (r.ok) { sess.at = Date.now(); lastPush = sess.at; keep(); }
      else if (r.error === 'session') { sess = null; keep(); }
      return r;
    },
    // subida perezosa: como mucho una cada dos minutos
    touch() {
      if (!sess || timer) return;
      const wait = Math.max(0, 120000 - (Date.now() - lastPush));
      timer = setTimeout(() => { timer = null; G.cloud.push(); }, wait);
    },
    adopt(save) { // sustituye la partida local por la de la nube
      G.state = G.adoptSave(save);
      G.saveState(); G.applyPerks(); if (sess) { sess.at = Date.now(); keep(); }
    }
  };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && sess && Date.now() - lastPush > 20000) G.cloud.push(); });
  G.applyPerks();
})();
