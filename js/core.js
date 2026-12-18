/* Fix It Now — núcleo: utilidades, guardado y sonido */
(function () {
  'use strict';
  const G = (window.G = {});

  G.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  G.lerp = (a, b, t) => a + (b - a) * t;
  G.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  G.hash = function (s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  };
  G.pick = (arr, r) => arr[Math.floor((r || Math.random)() * arr.length)];
  G.cents = (n) => Math.round(n * 100) / 100;
  G.eur = (n) => { const v = G.cents(Math.abs(n)); return (n < -0.004 ? '−' : '') + (Number.isInteger(v) ? String(v) : v.toFixed(2).replace('.', ',')) + ' €'; };

  /* ---------- guardado ---------- */
  const KEY = 'fixitnow.save.v1';
  G.defaultState = () => ({
    money: 0, tools: ['hand', 'ph'], rep: 0, day: 1, served: 0, dayServed: 0, dayEarned: 0,
    done: 0, perfect: 0, reviews: [], pending: [], dayCap: 4, lastFault: '', tutorial: true, sound: true, won: false, seed: (Date.now() & 0xffff), bal: G.BAL
  });
  // Partidas guardadas con un equilibrio anterior. `from` es la versión con la que se guardó (sin dato: la 1).
  G.BAL = 3;
  G.migrate = function (s, from) {
    if ((from || 1) < 2) { // v2: los niveles de fama piden más. Nadie pierde el nivel (ni los encargos) que ya tenía.
      const old = [0, 4, 10, 18, 28].filter((v) => (s.rep || 0) >= v).length;
      s.rep = Math.max(s.rep || 0, G.TIERS[old - 1]);
    }
    // v3: la placa base y la gráfica ya no llegan sueltas, vienen dentro del PC (js/devices7.js)
    if ((from || 1) < 3 && G.nestMigrate) G.nestMigrate(s);
    s.bal = G.BAL;
    return s;
  };
  // Mezcla una partida guardada (del dispositivo o de la nube) con los valores por defecto y la pone al día
  G.adoptSave = function (save) {
    const s = Object.assign(G.defaultState(), save);
    if (!Array.isArray(s.tools) || !s.tools.includes('hand')) s.tools = ['hand', 'ph'];
    if ((save.bal || 1) < G.BAL) G.migrate(s, save.bal);
    return s;
  };
  G.loadState = function () {
    let s = G.defaultState();
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) s = G.adoptSave(JSON.parse(raw));
    } catch (e) { /* sin almacenamiento: partida en memoria */ }
    G.state = s;
    return s;
  };
  G.saveState = function () {
    try { window.localStorage.setItem(KEY, JSON.stringify(G.state)); } catch (e) { /* ignorar */ }
  };
  G.resetState = function () {
    try { window.localStorage.removeItem(KEY); } catch (e) { /* ignorar */ }
    G.state = G.defaultState();
  };

  /* ---------- sonido (WebAudio sintetizado, sin ficheros) ---------- */
  let ac = null, master = null;
  G.audioUnlock = function () {
    try {
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ac = new AC();
        master = ac.createGain(); master.gain.value = 0.5; master.connect(ac.destination);
      }
      if (ac.state !== 'running') ac.resume(); // iOS lo deja en «interrupted» tras un anuncio o una llamada
    } catch (e) { ac = null; }
  };
  function tone(f, dur, type, vol, f2, delay) {
    if (!ac || !G.state.sound) return;
    const t = ac.currentTime + (delay || 0);
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, freq, q, delay) {
    if (!ac || !G.state.sound) return;
    const t = ac.currentTime + (delay || 0);
    const n = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource(); s.buffer = buf;
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 2000; f.Q.value = q || 1;
    const g = ac.createGain();
    g.gain.setValueAtTime(vol || 0.2, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t);
  }
  const SFX = {
    tap: () => tone(900, 0.04, 'square', 0.05),
    screw: () => { for (let i = 0; i < 6; i++) noise(0.03, 0.16, 2600 + i * 120, 6, i * 0.055); },
    pop: () => { tone(160, 0.12, 'sine', 0.35, 70); noise(0.05, 0.15, 900, 1); },
    plug: () => { noise(0.02, 0.3, 3500, 3); tone(1300, 0.03, 'square', 0.06, 900, 0.02); },
    lift: () => noise(0.09, 0.12, 1200, 0.8),
    sizzle: () => noise(0.5, 0.12, 5200, 0.7),
    air: () => noise(0.7, 0.1, 900, 0.4),
    beep: () => tone(2100, 0.16, 'square', 0.07),
    blip: () => tone(1200, 0.05, 'square', 0.05),
    err: () => { tone(170, 0.18, 'sawtooth', 0.14, 110); },
    crack: () => { noise(0.08, 0.4, 1800, 2); tone(240, 0.1, 'square', 0.1, 90); },
    ok: () => { tone(660, 0.1, 'sine', 0.18); tone(880, 0.1, 'sine', 0.18, null, 0.09); tone(1320, 0.2, 'sine', 0.18, null, 0.18); },
    fail: () => { tone(330, 0.16, 'triangle', 0.2, 220); tone(220, 0.3, 'triangle', 0.2, 140, 0.15); },
    coin: () => { tone(1250, 0.07, 'square', 0.09); tone(1880, 0.25, 'square', 0.09, null, 0.07); },
    bell: () => { tone(1568, 0.5, 'sine', 0.16); tone(1244, 0.7, 'sine', 0.14, null, 0.16); },
    buy: () => { tone(520, 0.08, 'triangle', 0.2); tone(780, 0.16, 'triangle', 0.2, null, 0.08); },
    spin: () => { tone(90, 1.1, 'sawtooth', 0.05, 420); noise(1.1, 0.07, 700, 0.6); }
  };
  G.sfx = function (name) {
    try { if (SFX[name]) SFX[name](); } catch (e) { /* ignorar */ }
    if (G.native) G.native.feel(name); // la vibración no depende de que el sonido esté activado
  };
})();
