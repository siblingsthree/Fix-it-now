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
          (rellena G.ads.config.admobRewardedId con el identificador del bloque de anuncios).
       2. Google H5 Games Ads (Ad Placement API de AdSense), si la página ha cargado adsbygoogle.js y define adBreak().
       3. Simulador: un «anuncio» de prueba de unos segundos, para desarrollar sin cuenta publicitaria. */
  const sim = {
    name: 'sim',
    showRewarded() {
      return new Promise((resolve) => {
        const el = document.createElement('div'); el.id = 'adSim';
        let left = G.ads.simSeconds;
        const paint = () => {
          el.innerHTML = '<div class="adbox"><small>ANUNCIO DE PRUEBA</small><b>Aquí irá el vídeo</b><p>' +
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
  const admob = {
    name: 'admob',
    async showRewarded() {
      const AdMob = window.Capacitor.Plugins.AdMob;
      if (!admob.init) { await AdMob.initialize({}); admob.init = true; }
      await AdMob.prepareRewardVideoAd({ adId: G.ads.config.admobRewardedId });
      const reward = await AdMob.showRewardVideoAd();
      return !!reward;
    }
  };
  G.ads = {
    config: { admobRewardedId: '' },
    simSeconds: 5,
    provider() {
      const cap = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob;
      if (cap && this.config.admobRewardedId) return admob;
      if (typeof window.adBreak === 'function') return h5;
      return sim;
    },
    isSim() { return this.provider() === sim; },
    showRewarded(placement) {
      let p; try { p = this.provider().showRewarded(placement); } catch (e) { p = Promise.resolve(false); }
      return Promise.resolve(p).catch(() => false);
    }
  };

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
    base: '',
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
      G.state = Object.assign(G.defaultState(), save);
      if (!Array.isArray(G.state.tools) || !G.state.tools.includes('hand')) G.state.tools = ['hand', 'ph'];
      G.saveState(); G.applyPerks(); if (sess) { sess.at = Date.now(); keep(); }
    }
  };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && sess && Date.now() - lastPush > 20000) G.cloud.push(); });
  G.applyPerks();
})();
