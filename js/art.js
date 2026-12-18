/* Fix It Now — primitivas de dibujo procedural (Canvas 2D) */
(function () {
  'use strict';
  const G = window.G, A = (G.art = {});
  const TAU = Math.PI * 2;
  const RES = 2;
  const caches = new Map();

  /* Caché de lienzos con tope de memoria. Safari en iPhone tiene un límite total para los canvas y, al pasarlo,
     los deja en blanco: lo que lleva más tiempo sin usarse se descarta y se vuelve a dibujar si hace falta. */
  const BUDGET = 22e6; // píxeles guardados como mucho (×4 bytes ≈ 88 MB)
  let tick = 0, total = 0;
  const free = (key) => { const e = caches.get(key); if (!e) return; total -= e.px; e.cv.width = e.cv.height = 0; caches.delete(key); }; // tamaño 0: suelta la memoria ya, sin esperar al recolector
  A.cache = function (key, w, h, fn) {
    let e = caches.get(key);
    if (!e) {
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.ceil(w * RES)); cv.height = Math.max(1, Math.ceil(h * RES));
      const k = cv.getContext('2d'); k.scale(RES, RES); fn(k);
      e = { cv, px: cv.width * cv.height, t: ++tick }; caches.set(key, e); total += e.px;
      if (total > BUDGET) { // fuera lo más antiguo, pero nunca lo usado en los últimos fotogramas
        const old = [...caches.entries()].filter((x) => x[1].t < tick - 240).sort((a, b) => a[1].t - b[1].t);
        for (const x of old) { if (total <= BUDGET * 0.7) break; free(x[0]); }
      }
    }
    e.t = ++tick;
    return e.cv;
  };
  A.hasCache = (key) => caches.has(key);
  A.dropCache = (prefix) => { for (const k of [...caches.keys()]) if (k.startsWith(prefix)) free(k); };
  A.cacheStats = () => { const by = {}; caches.forEach((e, k) => { const g = k.split(':')[0]; by[g] = (by[g] || 0) + e.px; }); return { n: caches.size, mb: Math.round(total * 4 / 1048576), by }; };

  A.rr = function (c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath(); c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  };
  A.circle = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); };
  A.lg = function (c, x0, y0, x1, y1, stops) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    stops.forEach((s) => g.addColorStop(s[0], s[1])); return g;
  };
  A.rg = function (c, x, y, r0, r1, stops, fx, fy) {
    const g = c.createRadialGradient(fx == null ? x : fx, fy == null ? y : fy, r0, x, y, r1);
    stops.forEach((s) => g.addColorStop(s[0], s[1])); return g;
  };
  A.shade = function (hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const f = amt < 0 ? 0 : 255, t = Math.abs(amt);
    r = Math.round(r + (f - r) * t); g = Math.round(g + (f - g) * t); b = Math.round(b + (f - b) * t);
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  };
  A.shadow = (c, blur, oy, col) => { if (A.flat) return; c.shadowColor = col || 'rgba(0,0,0,.5)'; c.shadowBlur = blur; c.shadowOffsetY = oy; c.shadowOffsetX = 0; };
  A.noShadow = (c) => { c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0; };
  A.text = function (c, s, x, y, size, color, align, font) {
    c.font = (font || '600') + ' ' + size + 'px ' + (font && font.indexOf('mono') >= 0 ? '' : '') + 'ui-monospace, Menlo, Consolas, monospace';
    c.fillStyle = color || '#ddd'; c.textAlign = align || 'center'; c.textBaseline = 'middle';
    c.fillText(s, x, y);
  };
  A.silk = (c, s, x, y, size, align) => A.text(c, s, x, y, size || 9, 'rgba(240,240,235,.82)', align || 'center', '500');

  /* ---------- placas ---------- */
  const PCB = {
    green: ['#11703f', '#0a4a29', '#22935a', '#dcc66c'],
    blue: ['#164d92', '#0d3162', '#2a70c8', '#dcc66c'],
    black: ['#23262b', '#121416', '#3a4048', '#cdb65e'],
    white: ['#eeeee8', '#cdcdc6', '#ffffff', '#b9b9b0'],
    red: ['#962424', '#641414', '#c03a3a', '#dcc66c'],
    purple: ['#4d2c80', '#321a56', '#7048b0', '#dcc66c']
  };
  A.pcb = function (c, key, x, y, w, h, o) {
    o = o || {};
    const cv = A.cache('pcb:' + key, w, h, (k) => {
      const P = PCB[o.color || 'green'];
      const path = o.path || ((kk) => A.rr(kk, 0, 0, w, h, o.r == null ? 8 : o.r));
      k.save(); path(k); k.clip();
      k.fillStyle = A.lg(k, 0, 0, w, h, [[0, P[0]], [1, P[1]]]); k.fillRect(0, 0, w, h);
      const rnd = G.rng(G.hash(key));
      k.lineCap = 'round'; k.lineJoin = 'round';
      // buses paralelos
      const buses = o.buses == null ? Math.round((w * h) / 26000) : o.buses;
      k.strokeStyle = P[2]; k.globalAlpha = 0.7;
      for (let b = 0; b < buses; b++) {
        const n = 3 + Math.floor(rnd() * 5), gap = 5 + rnd() * 3;
        const x0 = rnd() * w * 0.8, y0 = rnd() * h * 0.5, y1 = y0 + 40 + rnd() * h * 0.4;
        const dir = rnd() < 0.5 ? 1 : -1, x2 = dir > 0 ? x0 + 60 + rnd() * w * 0.5 : x0 - 60 - rnd() * w * 0.5;
        k.lineWidth = 1.6 + rnd() * 1.2;
        for (let i = 0; i < n; i++) {
          const xi = x0 + i * gap * dir, yi = y1 - i * gap;
          k.beginPath(); k.moveTo(xi, y0); k.lineTo(xi, yi); k.lineTo(xi + 8 * dir, yi + 8); k.lineTo(x2, yi + 8); k.stroke();
        }
      }
      // pistas sueltas con vías
      const n = o.traces == null ? Math.round((w * h) / 2600) : o.traces;
      for (let i = 0; i < n; i++) {
        let px = rnd() * w, py = rnd() * h, horiz = rnd() < 0.5;
        k.lineWidth = 1.4 + rnd() * 2.4; k.strokeStyle = P[2]; k.globalAlpha = 0.7;
        k.beginPath(); k.moveTo(px, py);
        const segs = 2 + Math.floor(rnd() * 3);
        for (let s = 0; s < segs; s++) {
          const len = (18 + rnd() * 80) * (rnd() < 0.5 ? -1 : 1);
          if (horiz) px += len; else py += len;
          k.lineTo(px, py);
          px += (rnd() < 0.5 ? -1 : 1) * 9; py += (rnd() < 0.5 ? -1 : 1) * 9;
          k.lineTo(px, py); horiz = !horiz;
        }
        k.stroke(); k.globalAlpha = 1;
        k.fillStyle = P[3]; A.circle(k, px, py, 3.1); k.fill();
        k.fillStyle = '#0c0c0c'; A.circle(k, px, py, 1.2); k.fill();
      }
      // brillo de máscara
      k.globalAlpha = 1;
      k.fillStyle = A.lg(k, 0, 0, w * 0.8, h, [[0, 'rgba(255,255,255,.13)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,.14)']]);
      k.fillRect(0, 0, w, h);
      k.restore();
      path(k); k.lineWidth = 2; k.strokeStyle = 'rgba(0,0,0,.45)'; k.stroke();
    });
    c.save(); A.shadow(c, 8, 3, 'rgba(0,0,0,.45)'); c.drawImage(cv, x, y, w, h); c.restore();
  };
  A.mhole = function (c, x, y, r) {
    c.fillStyle = '#c9b25a'; A.circle(c, x, y, r); c.fill();
    c.fillStyle = A.rg(c, x, y, 0, r * 0.62, [[0, '#050505'], [1, '#2a2a2a']]); A.circle(c, x, y, r * 0.62); c.fill();
  };

  /* ---------- componentes ---------- */
  A.ic = function (c, x, y, w, h, o) {
    o = o || {};
    const pins = o.pins || 'quad', n = o.n || Math.max(3, Math.round(w / 9)), m = o.m || Math.max(3, Math.round(h / 9));
    c.fillStyle = '#c8ccd2';
    const pl = 5, pw = 3;
    if (pins !== 'none') {
      for (let i = 0; i < n; i++) {
        const px = x + (w * (i + 0.5)) / n - pw / 2;
        c.fillRect(px, y - pl, pw, pl + 2); c.fillRect(px, y + h - 2, pw, pl + 2);
      }
      if (pins === 'quad') for (let i = 0; i < m; i++) {
        const py = y + (h * (i + 0.5)) / m - pw / 2;
        c.fillRect(x - pl, py, pl + 2, pw); c.fillRect(x + w - 2, py, pl + 2, pw);
      }
    }
    c.save(); A.shadow(c, 4, 2, 'rgba(0,0,0,.5)');
    c.fillStyle = A.lg(c, x, y, x + w, y + h, [[0, '#34353a'], [0.5, '#1d1e21'], [1, '#131315']]);
    A.rr(c, x, y, w, h, 2.5); c.fill(); c.restore();
    c.strokeStyle = 'rgba(255,255,255,.08)'; c.lineWidth = 1; A.rr(c, x + 1, y + 1, w - 2, h - 2, 2); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.22)'; A.circle(c, x + 6, y + h - 6, Math.min(2.6, w * 0.06)); c.fill();
    if (o.label && w > 22) {
      const fs = Math.min(h * 0.26, w * 0.17, 13);
      A.text(c, o.label, x + w / 2, y + h / 2 - (o.sub ? fs * 0.55 : 0), fs, 'rgba(210,210,215,.62)', 'center', '500');
      if (o.sub) A.text(c, o.sub, x + w / 2, y + h / 2 + fs * 0.7, fs * 0.8, 'rgba(210,210,215,.45)', 'center', '500');
    }
  };
  // componente pasivo SMD: type r (resistencia), c (cerámico), l (bobina), d (diodo)
  A.smd = function (c, x, y, w, h, type) {
    const horiz = w >= h, cap = (horiz ? w : h) * 0.24;
    const body = { r: '#1a1a1c', c: '#b89163', l: '#4a4d52', d: '#18181a' }[type || 'c'];
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x + 1, y + 2, w, h);
    c.fillStyle = body; c.fillRect(x, y, w, h);
    c.fillStyle = A.lg(c, x, y, x, y + h, [[0, '#f1f3f5'], [1, '#989da5']]);
    if (horiz) { c.fillRect(x, y, cap, h); c.fillRect(x + w - cap, y, cap, h); } else { c.fillRect(x, y, w, cap); c.fillRect(x, y + h - cap, w, cap); }
    if (type === 'c') { c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(x + (horiz ? cap : 0), y + (horiz ? 0 : cap), horiz ? w - 2 * cap : w * 0.4, horiz ? h * 0.35 : h - 2 * cap); }
    if (type === 'd') { c.fillStyle = '#d8d8d8'; if (horiz) c.fillRect(x + cap + 1, y, 2.5, h); else c.fillRect(x, y + cap + 1, w, 2.5); }
    if (type === 'r' && Math.min(w, h) >= 8) A.text(c, '103', x + w / 2, y + h / 2, Math.min(w, h) * 0.55, 'rgba(255,255,255,.75)', 'center', '500');
  };
  A.smdRow = function (c, x, y, n, dx, dy, w, h, types) {
    for (let i = 0; i < n; i++) A.smd(c, x + i * dx, y + i * dy, w, h, types[i % types.length]);
  };
  A.elcap = function (c, x, y, r, o) {
    o = o || {};
    c.save(); A.shadow(c, 6, 3, 'rgba(0,0,0,.55)');
    c.fillStyle = o.sleeve || '#1b1c22'; A.circle(c, x, y, r); c.fill(); c.restore();
    c.strokeStyle = '#d2d2d2'; c.lineWidth = r * 0.14; c.beginPath(); c.arc(x, y, r * 0.92, 0.9, 1.9); c.stroke();
    c.fillStyle = A.rg(c, x, y, r * 0.05, r * 0.84, [[0, '#f7f8fa'], [0.55, '#b9bdc4'], [1, '#7c828a']], x - r * 0.3, y - r * 0.3);
    A.circle(c, x, y, r * 0.82); c.fill();
    c.strokeStyle = 'rgba(80,84,92,.9)'; c.lineWidth = Math.max(1, r * 0.06);
    c.beginPath(); c.moveTo(x - r * 0.55, y); c.lineTo(x + r * 0.55, y); c.moveTo(x, y - r * 0.55); c.lineTo(x, y + r * 0.55); c.stroke();
    if (o.bulged) {
      c.fillStyle = A.rg(c, x, y, 0, r * 0.8, [[0, 'rgba(255,255,255,.85)'], [0.5, 'rgba(255,255,255,.25)'], [1, 'rgba(0,0,0,.25)']], x - r * 0.15, y - r * 0.2);
      A.circle(c, x, y, r * 0.82); c.fill();
      c.fillStyle = 'rgba(122,72,18,.85)';
      c.beginPath(); c.ellipse(x + r * 0.08, y + r * 0.05, r * 0.34, r * 0.22, 0.5, 0, TAU); c.fill();
      c.fillStyle = 'rgba(70,40,10,.8)';
      c.beginPath(); c.ellipse(x - r * 0.1, y - r * 0.08, r * 0.16, r * 0.12, -0.4, 0, TAU); c.fill();
    }
  };
  A.led = function (c, x, y, s, o) {
    o = o || {};
    c.fillStyle = 'rgba(0,0,0,.25)'; A.rr(c, x - s / 2 + 1, y - s / 2 + 2, s, s, s * 0.14); c.fill();
    c.fillStyle = '#f6f6f1'; A.rr(c, x - s / 2, y - s / 2, s, s, s * 0.14); c.fill();
    c.fillStyle = o.lit ? '#fffbe0' : A.rg(c, x, y, 0, s * 0.45, [[0, '#ffe66e'], [1, '#e2b21e']]);
    A.rr(c, x - s * 0.36, y - s * 0.36, s * 0.72, s * 0.72, s * 0.2); c.fill();
    if (o.burnt) {
      c.fillStyle = A.rg(c, x, y, 0, s * 0.75, [[0, 'rgba(10,8,6,1)'], [0.5, 'rgba(30,20,10,.85)'], [1, 'rgba(60,40,20,0)']]);
      A.circle(c, x, y, s * 0.75); c.fill();
    }
  };
  A.glow = function (c, x, y, r, col) {
    c.save(); c.globalCompositeOperation = 'lighter';
    c.fillStyle = A.rg(c, x, y, 0, r, [[0, col || 'rgba(255,244,200,.9)'], [1, 'rgba(255,244,200,0)']]);
    A.circle(c, x, y, r); c.fill(); c.restore();
  };
  A.screw = function (c, x, y, r, head, ang) {
    c.save(); c.translate(x, y);
    c.fillStyle = 'rgba(0,0,0,.55)'; A.circle(c, 0, 1.5, r * 1.14); c.fill();
    c.fillStyle = A.rg(c, 0, 0, r * 0.1, r, [[0, '#fbfbfc'], [0.45, '#bcc0c6'], [1, '#5b6068']], -r * 0.35, -r * 0.4);
    A.circle(c, 0, 0, r); c.fill();
    c.strokeStyle = 'rgba(25,25,30,.85)'; c.lineWidth = Math.max(1, r * 0.08); c.stroke();
    c.rotate(ang || 0); c.fillStyle = '#1f2226'; c.strokeStyle = '#1f2226'; c.lineCap = 'round';
    if (head === 'tri') {
      c.lineWidth = r * 0.26;
      for (let i = 0; i < 3; i++) { const a = (i * TAU) / 3 - Math.PI / 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6); c.stroke(); }
    } else if (head === 'sec') {
      c.beginPath(); for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6; c.lineTo(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62); } c.closePath(); c.fill();
      c.fillStyle = '#d5d8dd'; A.circle(c, 0, 0, r * 0.2); c.fill();
    } else if (head === 'torx') {
      c.beginPath();
      for (let i = 0; i < 12; i++) { const rad = i % 2 ? r * 0.3 : r * 0.64, a = (i * TAU) / 12; c.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); }
      c.closePath(); c.fill();
    } else {
      const a = r * 0.62, b = r * 0.16;
      c.fillRect(-a, -b, 2 * a, 2 * b); c.fillRect(-b, -a, 2 * b, 2 * a);
    }
    c.restore();
  };
  A.hole = function (c, x, y, r) {
    c.fillStyle = A.rg(c, x, y, r * 0.2, r, [[0, '#040404'], [0.7, '#1a1a1a'], [1, '#4a443a']]);
    A.circle(c, x, y, r); c.fill();
    c.strokeStyle = 'rgba(190,160,90,.55)'; c.lineWidth = Math.max(1, r * 0.12); A.circle(c, x, y, r * 0.62); c.stroke();
  };
  A.pad = function (c, x, y, r, state, fine) {
    c.fillStyle = '#a8862f'; A.circle(c, x, y, r * 1.18); c.fill();
    if (state === 'open') {
      c.fillStyle = A.rg(c, x, y, 0, r, [[0, '#f0d98a'], [1, '#c29f43']], x - r * 0.3, y - r * 0.3); A.circle(c, x, y, r); c.fill();
      c.fillStyle = '#2b1f0c'; A.circle(c, x, y, r * 0.3); c.fill();
      return;
    }
    let st;
    if (state === 'cold') st = [[0, '#c4c4c4'], [0.5, '#8f9092'], [1, '#55575a']];
    else if (state === 'burnt') st = [[0, '#7a6753'], [0.5, '#3d2c1f'], [1, '#1c130c']];
    else st = [[0, '#ffffff'], [0.4, '#cdd2d9'], [1, '#6f7680']];
    c.fillStyle = A.rg(c, x, y, r * 0.05, r, st, x - r * 0.35, y - r * 0.4); A.circle(c, x, y, r); c.fill();
    if (state === 'cold') { c.fillStyle = 'rgba(40,40,40,.35)'; A.circle(c, x + r * 0.25, y + r * 0.2, r * 0.3); c.fill(); A.circle(c, x - r * 0.3, y + r * 0.1, r * 0.2); c.fill(); }
    if (state === 'burnt') { c.strokeStyle = 'rgba(20,10,5,.5)'; c.lineWidth = r * 0.5; A.circle(c, x, y, r * 1.4); c.stroke(); }
    if (state === 'cracked' && fine >= 1) {
      c.strokeStyle = 'rgba(15,15,15,.9)'; c.lineWidth = Math.max(0.8, r * 0.14);
      c.beginPath(); c.arc(x, y, r * 0.55, 0.3, 4.6); c.stroke();
      c.beginPath(); c.moveTo(x + r * 0.5, y + r * 0.2); c.lineTo(x + r * 0.95, y + r * 0.5); c.stroke();
    }
  };
  /* ---------- huellas de quien lo abrió antes ---------- */
  // todas llevan el mismo aro ámbar discontinuo: «esto no venía así de fábrica»
  A.tamper = function (c, x, y, r) {
    const R = Math.max(r * 1.9, 13);
    c.save(); c.lineCap = 'butt';
    c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = Math.max(3, R * 0.2); A.circle(c, x, y, R); c.stroke();
    c.strokeStyle = '#f0a53c'; c.lineWidth = Math.max(1.8, R * 0.13); c.setLineDash([R * 0.42, R * 0.3]); A.circle(c, x, y, R); c.stroke(); c.setLineDash([]);
    c.restore();
  };
  // arañazos de destornillador alrededor de un agujero al que le falta el tornillo
  A.scuff = function (c, x, y, r) {
    const rnd = G.rng(Math.round(x * 7 + y * 13));
    c.save(); c.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const a = rnd() * TAU, d0 = r * (1.05 + rnd() * 0.3), d1 = d0 + Math.max(r, 6) * (1 + rnd() * 1.5), w = a + (rnd() - 0.5) * 0.7;
      c.strokeStyle = 'rgba(238,240,244,' + (0.5 + rnd() * 0.35) + ')'; c.lineWidth = Math.max(0.9, r * (0.09 + rnd() * 0.09));
      c.beginPath(); c.moveTo(x + Math.cos(a) * d0, y + Math.sin(a) * d0); c.lineTo(x + Math.cos(w) * d1, y + Math.sin(w) * d1); c.stroke();
      c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = Math.max(0.6, r * 0.05);
      c.beginPath(); c.moveTo(x + Math.cos(a) * d0 + 1, y + Math.sin(a) * d0 + 1.2); c.lineTo(x + Math.cos(w) * d1 + 1, y + Math.sin(w) * d1 + 1.2); c.stroke();
    }
    c.restore(); A.tamper(c, x, y, r);
  };
  // tornillo pasado de rosca: la cabeza comida, hecha un cráter redondo, y virutas brillantes
  A.stripped = function (c, x, y, r) {
    const rnd = G.rng(Math.round(x * 11 + y * 5));
    c.save();
    c.fillStyle = A.rg(c, x, y, r * 0.1, r * 0.8, [[0, '#050506'], [0.6, '#23262b'], [1, '#6d7279']]);
    c.beginPath(); for (let i = 0; i < 11; i++) { const a = (i * TAU) / 11, rr = r * (0.6 + rnd() * 0.24); c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill();
    c.strokeStyle = 'rgba(200,120,40,.8)'; c.lineWidth = Math.max(0.8, r * 0.1); c.stroke(); // óxido de tanto forzarlo
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = Math.max(0.8, r * 0.09); c.lineCap = 'round';
    for (let i = 0; i < 5; i++) { const a = rnd() * TAU, d = r * (0.62 + rnd() * 0.3); c.beginPath(); c.arc(x, y, d, a, a + 0.35 + rnd() * 0.5); c.stroke(); }
    c.restore(); A.tamper(c, x, y, r);
  };
  // tornillo con la cabeza comida: la cruz redondeada en un cráter, rebabas plateadas y las marcas de la punta que patinó
  A.chewed = function (c, x, y, r) {
    const rnd = G.rng(Math.round(x * 13 + y * 7));
    c.save(); c.lineCap = 'round';
    c.fillStyle = A.rg(c, x, y, r * 0.05, r * 0.9, [[0, '#000'], [0.55, '#1c1e22'], [1, '#7c8188']]);
    c.beginPath(); for (let i = 0; i < 16; i++) { const a = (i * TAU) / 16 + 0.3, rr = r * (i % 4 === 0 ? 0.78 : 0.5) * (0.85 + rnd() * 0.3); c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill();
    c.strokeStyle = 'rgba(235,238,242,.85)'; c.lineWidth = Math.max(0.8, r * 0.1); c.stroke(); // rebaba brillante del borde
    for (let i = 0; i < 4; i++) { // la punta patinó y arañó la cabeza
      const a = rnd() * TAU, d0 = r * 0.35, d1 = r * (0.95 + rnd() * 0.25);
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = Math.max(0.7, r * 0.07);
      c.beginPath(); c.moveTo(x + Math.cos(a) * d0, y + Math.sin(a) * d0); c.lineTo(x + Math.cos(a + 0.25) * d1, y + Math.sin(a + 0.25) * d1); c.stroke();
    }
    c.fillStyle = 'rgba(200,120,40,.55)'; A.circle(c, x + r * 0.3, y + r * 0.25, r * 0.16); c.fill();
    c.restore(); A.tamper(c, x, y, r);
  };
  // rayas de palanca en una tapa: arañazos que entran desde el borde y abolladuras donde apoyaron el cuchillo
  A.scratch = function (c, sh, seed) {
    const box = sh.r != null ? [sh.cx - sh.r, sh.cy - sh.r, sh.r * 2, sh.r * 2] : sh.rx != null ? [sh.cx - sh.rx, sh.cy - sh.ry, sh.rx * 2, sh.ry * 2] : [sh.x, sh.y, sh.w, sh.h];
    const rnd = G.rng(G.hash(seed || 'tapa')), x = box[0], y = box[1], w = box[2], h = box[3], m = Math.min(w, h);
    // por dónde hicieron palanca: uno de los lados, cerca de una esquina
    const side = Math.floor(rnd() * 4), u = 0.18 + rnd() * 0.64;
    const edge = side === 0 ? [x + w * u, y, 0, 1] : side === 1 ? [x + w, y + h * u, -1, 0] : side === 2 ? [x + w * u, y + h, 0, -1] : [x, y + h * u, 1, 0];
    c.save(); c.beginPath();
    if (sh.r != null) c.arc(sh.cx, sh.cy, sh.r, 0, TAU); else if (sh.rx != null) c.ellipse(sh.cx, sh.cy, sh.rx, sh.ry, 0, 0, TAU); else c.rect(x, y, w, h);
    c.clip(); c.lineCap = 'round';
    const L = m * 0.42;
    // 9 rayas cortas donde apoyaron la hoja y 2 largas de cuando se les escapó
    for (let i = 0; i < 11; i++) {
      const slip = i >= 9, sx = edge[0] + (edge[3] ? 0 : (rnd() - 0.5) * L * 0.9), sy = edge[1] + (edge[2] ? 0 : (rnd() - 0.5) * L * 0.9);
      const len = slip ? m * (0.6 + rnd() * 0.3) : L * (0.5 + rnd() * 0.8), sw = slip ? 0.6 : 0.8;
      const dx = edge[2] * len + (rnd() - 0.5) * len * sw, dy = edge[3] * len + (rnd() - 0.5) * len * sw, k = slip ? 0.7 : 1;
      c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = Math.max(1, m * 0.009 * k);
      c.beginPath(); c.moveTo(sx + 1, sy + 1.2); c.quadraticCurveTo(sx + dx * 0.5 + dy * 0.12 + 1, sy + dy * 0.5 - dx * 0.12 + 1.2, sx + dx + 1, sy + dy + 1.2); c.stroke();
      c.strokeStyle = 'rgba(245,247,250,' + (0.55 + rnd() * 0.4) + ')'; c.lineWidth = Math.max(1, m * (0.007 + rnd() * 0.007) * k);
      c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(sx + dx * 0.5 + dy * 0.12, sy + dy * 0.5 - dx * 0.12, sx + dx, sy + dy); c.stroke();
    }
    for (let i = 0; i < 3; i++) { // abolladuras del canto
      const t = (rnd() - 0.5) * L * 0.8, cx = edge[0] + (edge[3] ? 0 : t), cy = edge[1] + (edge[2] ? 0 : t), rr = m * (0.018 + rnd() * 0.014);
      c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(cx, cy, edge[3] ? rr * 1.8 : rr, edge[2] ? rr * 1.8 : rr, 0, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(cx + edge[2] * rr * 0.6, cy + edge[3] * rr * 0.6, edge[3] ? rr * 1.2 : rr * 0.5, edge[2] ? rr * 1.2 : rr * 0.5, 0, 0, TAU); c.fill();
    }
    c.restore();
    A.tamper(c, edge[0] + edge[2] * L * 0.35, edge[1] + edge[3] * L * 0.35, Math.max(8, L * 0.32));
  };
  /* Pista dañada de una placa. step 0: como vino (sulfatada, cortada por un tornillo o arrancada); 1: rascada hasta el cobre;
     2: con su puente de hilo soldado */
  A.trace = function (c, x, y, r, ang, step, what) {
    const rnd = G.rng(Math.round(x * 5 + y * 3)), L = r * 1.9, W = Math.max(2.2, r * 0.24), gap = r * 0.55;
    c.save(); c.translate(x, y); c.rotate(ang); c.lineCap = 'round';
    // la pista bajo la máscara, entrando y saliendo de la zona
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = W + 2; c.beginPath(); c.moveTo(-L * 1.2, 1); c.lineTo(L * 1.2, 1); c.stroke();
    c.strokeStyle = 'rgba(214,226,190,.5)'; c.lineWidth = W; c.beginPath(); c.moveTo(-L * 1.2, 0); c.lineTo(L * 1.2, 0); c.stroke();
    if (step >= 1) { // máscara rascada: cobre brillante a los dos lados del corte
      c.fillStyle = 'rgba(226,214,160,.9)'; A.rr(c, -L * 0.95, -W * 1.6, L * 1.9, W * 3.2, W); c.fill(); // fibra de vidrio al aire
      c.strokeStyle = A.lg(c, 0, -W, 0, W, [[0, '#ffd59a'], [0.5, '#e08a3a'], [1, '#9a5420']]); c.lineWidth = W * 1.1;
      c.beginPath(); c.moveTo(-L * 0.9, 0); c.lineTo(-gap, 0); c.moveTo(gap, 0); c.lineTo(L * 0.9, 0); c.stroke();
      if (step >= 2) { // el puente: hilo de cobre y dos gotas de estaño
        c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = W * 0.6; c.beginPath(); c.moveTo(-L * 0.7, 1.5); c.quadraticCurveTo(0, -W * 2 + 1.5, L * 0.7, 1.5); c.stroke();
        c.strokeStyle = '#f0a85a'; c.lineWidth = W * 0.5; c.beginPath(); c.moveTo(-L * 0.7, 0); c.quadraticCurveTo(0, -W * 2, L * 0.7, 0); c.stroke();
        [-L * 0.7, L * 0.7].forEach((px) => { c.fillStyle = A.rg(c, px, 0, W * 0.1, W * 1.3, [[0, '#f4f5f7'], [0.6, '#aeb2b8'], [1, '#55585e']], px - W * 0.4, -W * 0.4); A.circle(c, px, 0, W * 1.25); c.fill(); });
      }
      c.restore(); if (step < 2) A.tamper(c, x, y, r); return;
    }
    if (what === 'sulfate') { // costra verdiblanca que se ha comido la pista
      c.fillStyle = 'rgba(70,120,80,.45)'; c.beginPath(); c.ellipse(0, 0, L * 0.95, W * 2.6, 0, 0, TAU); c.fill();
      for (let i = 0; i < 16; i++) {
        const px = (rnd() - 0.5) * L * 1.6, py = (rnd() - 0.5) * W * 3.2, pr = W * (0.5 + rnd() * 0.9);
        c.fillStyle = ['#e6f1df', '#bfdcb4', '#93c39a', '#d7e8c8'][i % 4]; A.circle(c, px, py, pr); c.fill();
      }
      c.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 6; i++) { A.circle(c, (rnd() - 0.5) * L * 1.3, (rnd() - 0.5) * W * 2.4, W * 0.3); c.fill(); }
    } else if (what === 'screw') { // el tornillo largo atravesó la placa: agujero y pista partida
      c.fillStyle = 'rgba(0,0,0,.6)'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i * TAU) / 10, rr = r * (0.42 + rnd() * 0.16); c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fill();
      c.strokeStyle = 'rgba(226,214,160,.85)'; c.lineWidth = Math.max(1, r * 0.08); c.stroke();
      c.strokeStyle = '#d98a3e'; c.lineWidth = W * 0.9; c.beginPath(); c.moveTo(-r * 0.75, 0); c.lineTo(-r * 0.5, -W * 0.6); c.moveTo(r * 0.5, W * 0.6); c.lineTo(r * 0.75, 0); c.stroke();
    } else { // arrancada: la pista levantada, retorcida, y la fibra al aire debajo
      c.fillStyle = 'rgba(226,214,160,.85)'; A.rr(c, -L * 0.6, -W * 0.9, L * 1.2, W * 1.8, W * 0.6); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = W * 0.9; c.beginPath(); c.moveTo(-L * 0.6, 2); c.bezierCurveTo(-L * 0.2, -W * 3 + 2, L * 0.15, -W * 4 + 2, L * 0.3, -W * 1.5 + 2); c.stroke();
      c.strokeStyle = '#e39a4c'; c.beginPath(); c.moveTo(-L * 0.6, 0); c.bezierCurveTo(-L * 0.2, -W * 3, L * 0.15, -W * 4, L * 0.3, -W * 1.5); c.stroke();
    }
    c.restore(); A.tamper(c, x, y, r);
  };
  // pegote de estaño: una bola gorda, mate y rebosada sobre el punto de soldadura
  A.blob = function (c, x, y, r) {
    const rnd = G.rng(Math.round(x * 3 + y * 17)), R = r * 1.75;
    c.save();
    c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.ellipse(x + R * 0.1, y + R * 0.18, R * 1.05, R * 0.95, 0, 0, TAU); c.fill();
    c.fillStyle = A.rg(c, x, y, R * 0.05, R * 1.1, [[0, '#e9eaec'], [0.35, '#a9abae'], [1, '#4c4e52']], x - R * 0.35, y - R * 0.4);
    c.beginPath(); for (let i = 0; i < 12; i++) { const a = (i * TAU) / 12, rr = R * (0.82 + rnd() * 0.3); c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill();
    c.fillStyle = 'rgba(40,40,42,.4)'; A.circle(c, x + R * 0.28, y + R * 0.2, R * 0.26); c.fill(); A.circle(c, x - R * 0.34, y + R * 0.12, R * 0.17); c.fill();
    c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(x - R * 0.3, y - R * 0.36, R * 0.24, R * 0.13, -0.6, 0, TAU); c.fill();
    c.fillStyle = 'rgba(150,104,40,.5)'; c.beginPath(); c.ellipse(x + R * 0.9, y + R * 0.55, R * 0.42, R * 0.24, 0.5, 0, TAU); c.fill(); // resina quemada alrededor
    c.restore(); A.tamper(c, x, y, R * 0.75);
  };
  // pringue: charcos ámbar y brillantes de flux o pegamento (nada que ver con el polvo, que es gris y mate)
  A.flux = function (c, sh) {
    const box = sh.r != null ? [sh.cx - sh.r, sh.cy - sh.r, sh.r * 2, sh.r * 2] : sh.rx != null ? [sh.cx - sh.rx, sh.cy - sh.ry, sh.rx * 2, sh.ry * 2] : [sh.x, sh.y, sh.w, sh.h];
    const rnd = G.rng(83), x = box[0], y = box[1], w = box[2], h = box[3], m = Math.min(w, h);
    c.save(); c.beginPath();
    if (sh.r != null) c.arc(sh.cx, sh.cy, sh.r, 0, TAU); else if (sh.rx != null) c.ellipse(sh.cx, sh.cy, sh.rx, sh.ry, 0, 0, TAU); else c.rect(x, y, w, h);
    c.clip();
    for (let i = 0; i < 9; i++) {
      const cx = x + w * (0.14 + rnd() * 0.72), cy = y + h * (0.14 + rnd() * 0.72), r = m * (0.07 + rnd() * 0.1), ry = r * (0.55 + rnd() * 0.4), rot = rnd() * 3;
      c.fillStyle = A.rg(c, cx, cy, 0, r, [[0, 'rgba(236,170,40,.5)'], [0.75, 'rgba(206,132,22,.42)'], [1, 'rgba(150,88,10,.58)']]);
      c.beginPath(); c.ellipse(cx, cy, r, ry, rot, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(96,54,6,.6)'; c.lineWidth = Math.max(1, m * 0.006); c.stroke();
      c.fillStyle = 'rgba(255,246,214,.75)'; c.beginPath(); c.ellipse(cx - r * 0.3, cy - ry * 0.35, r * 0.24, ry * 0.14, rot - 0.4, 0, TAU); c.fill();
      c.fillStyle = 'rgba(214,140,26,.55)'; c.beginPath(); c.ellipse(cx + r * 0.2, cy + ry + m * 0.04, r * 0.12, m * 0.05, 0, 0, TAU); c.fill(); // goterón
    }
    c.restore();
  };
  // lo que alguien se dejó dentro: un tornillo ajeno, una moneda, un clip o un trozo de púa
  A.junk = function (c, x, y, r, what) {
    A.tamper(c, x, y, r * 0.95);
    c.save(); c.translate(x, y); c.rotate((G.hash(what + x) % 60) / 20);
    c.fillStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.ellipse(r * 0.12, r * 0.3, r * 1.1, r * 0.8, 0, 0, TAU); c.fill();
    if (what === 'coin') {
      c.fillStyle = A.rg(c, 0, 0, r * 0.1, r, [[0, '#f0b77a'], [0.6, '#b9713a'], [1, '#6e3d1c']], -r * 0.3, -r * 0.35); A.circle(c, 0, 0, r); c.fill();
      c.strokeStyle = 'rgba(60,30,10,.7)'; c.lineWidth = Math.max(1, r * 0.1); A.circle(c, 0, 0, r * 0.78); c.stroke();
      c.fillStyle = 'rgba(70,36,12,.85)'; c.font = '700 ' + Math.round(r * 1.05) + 'px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('5', 0, r * 0.06);
    } else if (what === 'clip') {
      c.strokeStyle = '#d9dde3'; c.lineWidth = Math.max(1.6, r * 0.2); c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(-r * 0.9, r * 0.45); c.lineTo(r * 0.7, r * 0.45); c.arc(r * 0.7, 0, r * 0.45, Math.PI / 2, -Math.PI / 2, true); c.lineTo(-r * 0.6, -r * 0.45); c.arc(-r * 0.6, -r * 0.1, r * 0.35, -Math.PI / 2, Math.PI / 2, true); c.lineTo(r * 0.45, r * 0.25); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = Math.max(0.6, r * 0.06); c.beginPath(); c.moveTo(-r * 0.8, r * 0.38); c.lineTo(r * 0.6, r * 0.38); c.stroke();
    } else if (what === 'pick') {
      c.fillStyle = A.lg(c, -r, -r, r, r, [[0, '#4fb6ff'], [1, '#1c5fa8']]);
      c.beginPath(); c.moveTo(-r, -r * 0.5); c.lineTo(r * 0.5, -r * 0.8); c.lineTo(r, -r * 0.1); c.lineTo(r * 0.2, r * 0.25); c.lineTo(r * 0.5, r * 0.8); c.lineTo(-r * 0.7, r * 0.6); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(8,30,60,.8)'; c.lineWidth = Math.max(1, r * 0.08); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.ellipse(-r * 0.25, -r * 0.3, r * 0.4, r * 0.12, -0.2, 0, TAU); c.fill();
    } else { // tornillo ajeno, tumbado: cabeza y rosca
      c.fillStyle = A.lg(c, 0, -r * 0.3, 0, r * 0.3, [[0, '#f2d27a'], [0.5, '#b98a2a'], [1, '#6d4c10']]); c.fillRect(-r * 0.5, -r * 0.24, r * 1.5, r * 0.48);
      c.strokeStyle = 'rgba(60,40,8,.75)'; c.lineWidth = Math.max(0.7, r * 0.07); for (let i = 0; i < 6; i++) { const xx = -r * 0.4 + i * r * 0.25; c.beginPath(); c.moveTo(xx, -r * 0.24); c.lineTo(xx + r * 0.1, r * 0.24); c.stroke(); }
      c.fillStyle = A.rg(c, -r * 0.7, 0, 0, r * 0.6, [[0, '#ffe9a6'], [1, '#8a6418']], -r * 0.8, -r * 0.2); c.beginPath(); c.ellipse(-r * 0.7, 0, r * 0.3, r * 0.58, 0, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(60,40,8,.8)'; c.stroke();
    }
    c.restore();
  };
  // bolsita de cierre con lo que sobró (va en el mostrador, junto al aparato)
  A.zipBag = function (c, x, y, w, h) {
    c.save(); c.translate(x, y); c.rotate(-0.09);
    c.fillStyle = 'rgba(0,0,0,.32)'; c.beginPath(); c.ellipse(w * 0.04, h * 0.5, w * 0.56, h * 0.14, 0, 0, TAU); c.fill();
    c.fillStyle = A.lg(c, 0, -h / 2, 0, h / 2, [[0, 'rgba(236,244,250,.5)'], [1, 'rgba(190,208,222,.34)']]); A.rr(c, -w / 2, -h / 2, w, h, w * 0.08); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = Math.max(1, w * 0.02); c.stroke();
    // dentro: una pieza y un par de tornillos
    c.fillStyle = '#2f6b45'; A.rr(c, -w * 0.3, -h * 0.06, w * 0.42, h * 0.3, 2); c.fill();
    c.fillStyle = '#c9a23e'; c.fillRect(-w * 0.26, -h * 0.01, w * 0.1, h * 0.05); c.fillRect(-w * 0.26, h * 0.1, w * 0.1, h * 0.05);
    c.fillStyle = '#15171a'; A.rr(c, -w * 0.1, h * 0.0, w * 0.17, h * 0.17, 1.5); c.fill();
    A.screw(c, w * 0.26, h * 0.2, w * 0.07, 'ph', 0.5); A.screw(c, w * 0.18, h * 0.32, w * 0.07, 'ph', 1.3);
    c.fillStyle = 'rgba(70,150,220,.85)'; c.fillRect(-w / 2 + w * 0.03, -h * 0.4, w * 0.94, h * 0.055); // cierre
    c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.moveTo(-w * 0.38, -h * 0.3); c.lineTo(-w * 0.2, -h * 0.3); c.lineTo(-w * 0.42, h * 0.38); c.closePath(); c.fill();
    c.restore();
  };
  // tique de otro taller con el sello de «no reparable»
  A.slip = function (c, x, y, w, h) {
    c.save(); c.translate(x, y); c.rotate(0.11);
    c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(-w / 2 + 3, -h / 2 + 5, w, h);
    c.fillStyle = A.lg(c, 0, -h / 2, 0, h / 2, [[0, '#fbf8ee'], [1, '#e2dccb']]); c.fillRect(-w / 2, -h / 2, w, h);
    c.fillStyle = '#4b4f57'; c.fillRect(-w * 0.36, -h * 0.4, w * 0.72, h * 0.07);
    c.fillStyle = 'rgba(60,64,72,.6)'; for (let i = 0; i < 5; i++) c.fillRect(-w * 0.38, -h * 0.26 + i * h * 0.085, w * (i % 2 ? 0.55 : 0.76), h * 0.03);
    c.rotate(-0.36); c.strokeStyle = 'rgba(200,30,30,.88)'; c.fillStyle = 'rgba(200,30,30,.88)'; c.lineWidth = Math.max(1.4, w * 0.03);
    A.rr(c, -w * 0.46, h * 0.12, w * 0.92, h * 0.24, 3); c.stroke();
    let fs = h * 0.105; c.font = '800 ' + fs + 'px system-ui, sans-serif'; // el sello tiene que caber entero en su recuadro
    const tw = c.measureText('NO REPARABLE').width; if (tw > w * 0.82) fs *= (w * 0.82) / tw;
    c.font = '800 ' + fs.toFixed(1) + 'px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('NO REPARABLE', 0, h * 0.245);
    c.restore();
  };
  A.wire = function (c, pts, color, w) {
    const path = () => {
      c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
        c.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
      }
      const l = pts[pts.length - 1]; c.lineTo(l[0], l[1]);
    };
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = w + 2; c.translate(0, 2); path(); c.stroke(); c.translate(0, -2);
    c.strokeStyle = color; c.lineWidth = w; path(); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = w * 0.28; c.translate(-w * 0.18, -w * 0.18); path(); c.stroke();
    c.restore();
  };
  A.socket = function (c, x, y, w, h, o) {
    o = o || {};
    c.save(); A.shadow(c, 3, 2, 'rgba(0,0,0,.5)');
    c.fillStyle = o.color || '#e9e3d2'; A.rr(c, x, y, w, h, 2.5); c.fill(); c.restore();
    c.fillStyle = 'rgba(0,0,0,.6)'; A.rr(c, x + 3, y + 3, w - 6, h - 6, 1.5); c.fill();
    const n = o.n || Math.max(2, Math.round(Math.max(w, h) / 9)), horiz = w >= h;
    c.fillStyle = '#e2c25e';
    for (let i = 0; i < n; i++) {
      if (horiz) c.fillRect(x + 5 + ((w - 10) * (i + 0.5)) / n - 1.2, y + h * 0.3, 2.4, h * 0.4);
      else c.fillRect(x + w * 0.3, y + 5 + ((h - 10) * (i + 0.5)) / n - 1.2, w * 0.4, 2.4);
    }
  };
  A.plugHead = function (c, x, y, w, h, o) {
    o = o || {};
    c.save(); A.shadow(c, 4, 2, 'rgba(0,0,0,.55)');
    c.fillStyle = A.lg(c, x, y, x, y + h, [[0, o.color || '#fbfaf4'], [1, A.shade(o.color || '#fbfaf4', -0.22)]]);
    A.rr(c, x, y, w, h, 3); c.fill(); c.restore();
    c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 1; A.rr(c, x + 0.5, y + 0.5, w - 1, h - 1, 3); c.stroke();
    c.fillStyle = 'rgba(0,0,0,.18)';
    if (w >= h) c.fillRect(x + w * 0.2, y + h * 0.38, w * 0.6, h * 0.14); else c.fillRect(x + w * 0.38, y + h * 0.2, w * 0.14, h * 0.6);
  };
  A.metal = function (c, x, y, w, h, r, o) {
    o = o || {};
    const base = o.color || '#b4b8be';
    c.save(); A.shadow(c, o.blur == null ? 6 : o.blur, 3, 'rgba(0,0,0,.5)');
    c.fillStyle = A.lg(c, x, y, x + w, y + h, [[0, A.shade(base, 0.35)], [0.35, base], [0.7, A.shade(base, -0.18)], [1, A.shade(base, 0.1)]]);
    A.rr(c, x, y, w, h, r); c.fill(); c.restore();
    c.save(); A.rr(c, x, y, w, h, r); c.clip();
    c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 1;
    const horiz = o.grain !== 'v';
    for (let i = 0; i < (horiz ? h : w); i += 3) {
      c.beginPath(); if (horiz) { c.moveTo(x, y + i + 0.5); c.lineTo(x + w, y + i + 0.5); } else { c.moveTo(x + i + 0.5, y); c.lineTo(x + i + 0.5, y + h); } c.stroke();
    }
    c.restore();
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1; A.rr(c, x + 0.5, y + 0.5, w - 1, h - 1, r); c.stroke();
  };
  A.fins = function (c, x, y, w, h, o) {
    o = o || {};
    A.metal(c, x, y, w, h, 3, { color: o.color || '#8f959d' });
    const horiz = o.dir === 'h', n = Math.floor((horiz ? h : w) / 9);
    for (let i = 0; i < n; i++) {
      c.fillStyle = 'rgba(0,0,0,.42)';
      if (horiz) c.fillRect(x + 3, y + 4 + i * 9, w - 6, 3.5); else c.fillRect(x + 4 + i * 9, y + 3, 3.5, h - 6);
      c.fillStyle = 'rgba(255,255,255,.3)';
      if (horiz) c.fillRect(x + 3, y + 7.5 + i * 9, w - 6, 1); else c.fillRect(x + 7.5 + i * 9, y + 3, 1, h - 6);
    }
  };
  A.shell = function (c, x, y, w, h, r, color, o) {
    o = o || {};
    c.save(); A.shadow(c, o.blur == null ? 16 : o.blur, 6, 'rgba(0,0,0,.55)');
    c.fillStyle = A.lg(c, x, y, x + w * 0.6, y + h, [[0, A.shade(color, 0.16)], [0.5, color], [1, A.shade(color, -0.25)]]);
    A.rr(c, x, y, w, h, r); c.fill(); c.restore();
    c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 2; A.rr(c, x + 2, y + 2, w - 4, h - 4, Math.max(0, r - 2)); c.stroke();
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1.5; A.rr(c, x, y, w, h, r); c.stroke();
  };
  A.battery = function (c, x, y, w, h, o) {
    o = o || {};
    c.save(); A.shadow(c, 8, 4, 'rgba(0,0,0,.55)');
    c.fillStyle = A.lg(c, x, y, x + w, y + h, [[0, '#3a3d42'], [0.5, '#1f2124'], [1, '#131416']]);
    A.rr(c, x, y, w, h, 7); c.fill(); c.restore();
    c.fillStyle = A.lg(c, x, y, x + w, y, [[0, 'rgba(255,255,255,.12)'], [0.3, 'rgba(255,255,255,0)'], [0.8, 'rgba(255,255,255,0)'], [1, 'rgba(255,255,255,.08)']]);
    A.rr(c, x, y, w, h, 7); c.fill();
    // cinta kapton
    c.fillStyle = 'rgba(214,150,30,.82)';
    if (o.tape !== false) { if (h > w) c.fillRect(x, y + 6, w, Math.min(22, h * 0.1)); else c.fillRect(x + 6, y, Math.min(22, w * 0.1), h); }
    // etiqueta
    const lx = x + w * 0.1, ly = y + h * (h > w ? 0.22 : 0.16), lw = w * 0.8, lh = h * (h > w ? 0.5 : 0.6);
    c.fillStyle = '#e9e9e6'; A.rr(c, lx, ly, lw, lh, 3); c.fill();
    const fs = Math.max(7, Math.min(lw * 0.085, 15));
    A.text(c, o.label || 'Li‑ion 3.8V', lx + lw / 2, ly + fs * 1.2, fs, '#1c1c1c', 'center', '700');
    A.text(c, o.cap || '3000 mAh  11.4 Wh', lx + lw / 2, ly + fs * 2.6, fs * 0.72, '#333', 'center', '500');
    c.fillStyle = '#555';
    for (let i = 0; i < 4; i++) c.fillRect(lx + lw * 0.1, ly + fs * 3.6 + i * fs * 0.7, lw * (0.8 - i * 0.12), 1.4);
    // símbolos
    c.strokeStyle = '#b22'; c.lineWidth = 1.6; A.circle(c, lx + lw * 0.2, ly + lh - fs * 1.2, fs * 0.7); c.stroke();
    c.beginPath(); c.moveTo(lx + lw * 0.2 - fs * 0.5, ly + lh - fs * 1.7); c.lineTo(lx + lw * 0.2 + fs * 0.5, ly + lh - fs * 0.7); c.stroke();
    if (o.swollen) {
      c.fillStyle = A.rg(c, x + w / 2, y + h / 2, 0, Math.max(w, h) * 0.55, [[0, 'rgba(255,255,255,.42)'], [0.45, 'rgba(255,255,255,.1)'], [1, 'rgba(0,0,0,.3)']], x + w * 0.4, y + h * 0.38);
      A.rr(c, x, y, w, h, 7); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 1.5;
      for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(x + w / 2, y + h / 2, w * (0.18 + i * 0.09), h * (0.18 + i * 0.09), 0, 0.3 + i, 1.6 + i); c.stroke(); }
    }
  };
  A.fan = function (c, x, y, r, o) {
    o = o || {};
    c.save(); A.shadow(c, 6, 3, 'rgba(0,0,0,.5)');
    c.fillStyle = '#17181b'; A.rr(c, x - r, y - r, r * 2, r * 2, r * 0.22); c.fill(); c.restore();
    c.fillStyle = '#060607'; A.circle(c, x, y, r * 0.88); c.fill();
    c.save(); c.translate(x, y); c.rotate(A.spin != null ? A.spin : o.ang || 0.3);
    const n = 11;
    for (let i = 0; i < n; i++) {
      c.rotate(TAU / n);
      c.fillStyle = o.broken && i === 3 ? 'rgba(0,0,0,0)' : A.lg(c, 0, 0, r * 0.8, 0, [[0, '#3b3e44'], [1, '#25272b']]);
      c.beginPath(); c.moveTo(r * 0.22, -r * 0.05); c.quadraticCurveTo(r * 0.6, -r * 0.34, r * 0.84, -r * 0.1);
      c.lineTo(r * 0.84, r * 0.08); c.quadraticCurveTo(r * 0.55, -r * 0.1, r * 0.22, r * 0.1); c.closePath(); c.fill();
    }
    c.restore();
    c.fillStyle = A.rg(c, x, y, 0, r * 0.3, [[0, '#5a5e66'], [1, '#26282c']], x - r * 0.08, y - r * 0.08); A.circle(c, x, y, r * 0.28); c.fill();
    c.fillStyle = '#d9d9d2'; A.circle(c, x, y, r * 0.15); c.fill();
    A.text(c, 'DC 5V', x, y, r * 0.075, '#333', 'center', '700');
    if (o.dusty) {
      const rnd = G.rng(77);
      for (let i = 0; i < 46; i++) {
        const a = rnd() * TAU, d = r * (0.25 + rnd() * 0.6);
        c.fillStyle = 'rgba(' + (150 + rnd() * 40) + ',' + (140 + rnd() * 35) + ',' + (125 + rnd() * 30) + ',' + (0.35 + rnd() * 0.4) + ')';
        c.beginPath(); c.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, 4 + rnd() * 9, 2 + rnd() * 5, rnd() * 3, 0, TAU); c.fill();
      }
    }
  };
  // suciedad pegajosa sobre una placa (refresco derramado, pelusa)
  A.grime = function (c, sh) {
    const rnd = G.rng(31), x = sh.x, y = sh.y, w = sh.w, h = sh.h;
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    for (let i = 0; i < 9; i++) {
      const cx = x + w * (0.15 + rnd() * 0.7), cy = y + h * (0.15 + rnd() * 0.7), r = Math.min(w, h) * (0.08 + rnd() * 0.14);
      c.fillStyle = A.rg(c, cx, cy, 0, r, [[0, 'rgba(120,72,30,.62)'], [0.7, 'rgba(110,70,34,.4)'], [1, 'rgba(110,70,34,0)']]);
      c.beginPath(); c.ellipse(cx, cy, r, r * (0.55 + rnd() * 0.4), rnd() * 3, 0, TAU); c.fill();
    }
    for (let i = 0; i < 40; i++) {
      c.fillStyle = 'rgba(' + (170 + rnd() * 40) + ',' + (160 + rnd() * 30) + ',' + (140 + rnd() * 30) + ',' + (0.3 + rnd() * 0.4) + ')';
      c.beginPath(); c.ellipse(x + rnd() * w, y + rnd() * h, 2 + rnd() * 7, 1 + rnd() * 3, rnd() * 3, 0, TAU); c.fill();
    }
    c.restore();
  };
  // placa mojada: cercos de líquido seco y verdín de corrosión
  A.wet = function (c, sh) {
    const rnd = G.rng(57), x = sh.x, y = sh.y, w = sh.w, h = sh.h;
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    for (let i = 0; i < 6; i++) {
      const cx = x + w * (0.15 + rnd() * 0.7), cy = y + h * (0.15 + rnd() * 0.7), r = Math.min(w, h) * (0.12 + rnd() * 0.16);
      c.strokeStyle = 'rgba(235,240,245,.38)'; c.lineWidth = 2.5; c.beginPath(); c.ellipse(cx, cy, r, r * (0.6 + rnd() * 0.3), rnd() * 3, 0, TAU); c.stroke();
      c.fillStyle = 'rgba(210,225,235,.10)'; c.fill();
    }
    for (let i = 0; i < 7; i++) A.corrosion(c, x + w * (0.12 + rnd() * 0.76), y + h * (0.12 + rnd() * 0.76), Math.min(w, h) * (0.05 + rnd() * 0.05), 11 + i);
    c.restore();
  };
  A.usbc = function (c, x, y, w, h, o) {
    o = o || {};
    A.metal(c, x, y, w, h, 5, { color: '#c3c7cd', blur: 4 });
    const horiz = w >= h;
    c.fillStyle = '#0c0c0d';
    if (o.mouth === 'top') A.rr(c, x + w * 0.12, y - 2, w * 0.76, h * 0.34, 4);
    else if (o.mouth === 'bottom') A.rr(c, x + w * 0.12, y + h * 0.68, w * 0.76, h * 0.34, 4);
    else if (o.mouth === 'left') A.rr(c, x - 2, y + h * 0.12, w * 0.34, h * 0.76, 4);
    else A.rr(c, x + w * 0.68, y + h * 0.12, w * 0.34, h * 0.76, 4);
    c.fill();
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1;
    c.beginPath(); if (horiz) { c.moveTo(x + w / 2, y + 4); c.lineTo(x + w / 2, y + h - 4); } else { c.moveTo(x + 4, y + h / 2); c.lineTo(x + w - 4, y + h / 2); } c.stroke();
  };
  A.sticker = function (c, x, y, w, h, lines, o) {
    o = o || {};
    c.fillStyle = o.color || '#e6e6e2'; A.rr(c, x, y, w, h, 3); c.fill();
    const fs = o.size || Math.min(11, h / (lines.length + 1.2));
    lines.forEach((l, i) => A.text(c, l, x + w / 2, y + fs * (1.1 + i * 1.25), i === 0 ? fs : fs * 0.78, o.ink || '#222', 'center', i === 0 ? '700' : '500'));
  };
  A.burn = function (c, x, y, r) {
    c.fillStyle = A.rg(c, x, y, 0, r, [[0, 'rgba(8,6,4,.95)'], [0.45, 'rgba(35,22,10,.75)'], [1, 'rgba(70,45,20,0)']]);
    A.circle(c, x, y, r); c.fill();
  };
  A.corrosion = function (c, x, y, r, seed) {
    const rnd = G.rng(seed || 5);
    for (let i = 0; i < 26; i++) {
      const a = rnd() * TAU, d = rnd() * r, s = 2 + rnd() * r * 0.28;
      const col = rnd() < 0.5 ? [120 + rnd() * 50, 190 + rnd() * 40, 170 + rnd() * 40] : [225 + rnd() * 25, 235 + rnd() * 20, 230 + rnd() * 20];
      c.fillStyle = 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + (0.55 + rnd() * 0.4) + ')';
      c.beginPath(); c.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7, s, s * 0.7, rnd() * 3, 0, TAU); c.fill();
    }
  };
  A.crack = function (c, x, y, len, seed) {
    const rnd = G.rng(seed || 9);
    c.strokeStyle = 'rgba(10,10,10,.9)'; c.lineWidth = Math.max(0.7, len * 0.05); c.lineJoin = 'round';
    c.beginPath(); let px = x - len / 2, py = y - len * 0.15; c.moveTo(px, py);
    for (let i = 0; i < 6; i++) { px += len / 6; py += (rnd() - 0.5) * len * 0.35; c.lineTo(px, py); }
    c.stroke();
  };
  A.wood = function (c, x, y, w, h, base, seed) {
    const rnd = G.rng(seed || 3);
    c.fillStyle = A.lg(c, x, y, x, y + h, [[0, A.shade(base, 0.08)], [1, A.shade(base, -0.2)]]); c.fillRect(x, y, w, h);
    for (let i = 0; i < h / 3; i++) {
      const yy = y + rnd() * h;
      c.strokeStyle = 'rgba(' + (rnd() < 0.5 ? '30,15,5' : '255,230,190') + ',' + (0.04 + rnd() * 0.08) + ')';
      c.lineWidth = 0.6 + rnd() * 1.6;
      c.beginPath(); c.moveTo(x, yy);
      c.bezierCurveTo(x + w * 0.3, yy + (rnd() - 0.5) * 14, x + w * 0.6, yy + (rnd() - 0.5) * 14, x + w, yy + (rnd() - 0.5) * 8); c.stroke();
    }
  };

  /* ---------- iconos de herramientas (caja 64×64) ---------- */
  A.toolIcon = function (c, id) {
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    const driver = (col, thin) => {
      c.save(); c.translate(32, 32); c.rotate(-Math.PI / 4);
      c.fillStyle = A.lg(c, 0, -3, 0, 3, [[0, '#f2f2f2'], [1, '#7a7f87']]); c.fillRect(-26, thin ? -1.6 : -2.6, 30, thin ? 3.2 : 5.2);
      c.fillStyle = '#3b3f45'; c.beginPath(); c.moveTo(-26, -2.6); c.lineTo(-31, 0); c.lineTo(-26, 2.6); c.fill();
      c.fillStyle = A.lg(c, 0, -8, 0, 8, [[0, A.shade(col, 0.35)], [0.5, col], [1, A.shade(col, -0.35)]]);
      A.rr(c, 2, thin ? -5 : -8, 27, thin ? 10 : 16, thin ? 4 : 7); c.fill();
      c.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 4; i++) c.fillRect(8 + i * 5, thin ? -5 : -8, 1.6, thin ? 10 : 16);
      c.restore();
    };
    if (id === 'hand') {
      c.fillStyle = A.lg(c, 16, 10, 48, 58, [[0, '#f1c9a5'], [1, '#c98f66']]);
      [[19, 20, 7, 24], [27, 12, 7, 30], [35, 10, 7, 32], [43, 15, 7, 27]].forEach((f) => { A.rr(c, f[0], f[1], f[2], f[3], 3.5); c.fill(); });
      A.rr(c, 18, 34, 33, 24, 9); c.fill();
      c.save(); c.translate(17, 40); c.rotate(-0.7); A.rr(c, -5, -4, 9, 20, 4.5); c.fill(); c.restore();
      c.strokeStyle = 'rgba(120,70,40,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(24, 44); c.quadraticCurveTo(34, 50, 46, 42); c.stroke();
    } else if (id === 'ph') driver('#d63a2f');
    else if (id === 'precision') {
      driver('#2d7dd2', true);
      c.fillStyle = '#c9ced6'; for (let i = 0; i < 4; i++) { A.rr(c, 36 + i * 6, 40, 4, 16, 1.5); c.fill(); }
      c.fillStyle = '#30343a'; A.rr(c, 33, 52, 28, 7, 2); c.fill();
    } else if (id === 'security') {
      driver('#e08a1e', true);
      c.fillStyle = '#30343a'; c.beginPath(); for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; c.lineTo(47 + Math.cos(a) * 11, 47 + Math.sin(a) * 11); } c.closePath(); c.fill();
      c.fillStyle = '#c9ced6'; A.circle(c, 47, 47, 3.4); c.fill();
    } else if (id === 'bga') {
      c.fillStyle = A.lg(c, 0, 34, 0, 58, [[0, '#4b5058'], [1, '#1d2024']]); A.rr(c, 6, 36, 52, 22, 5); c.fill();
      c.fillStyle = A.rg(c, 32, 40, 2, 26, [[0, 'rgba(255,150,50,.9)'], [1, 'rgba(255,120,30,0)']]); A.circle(c, 32, 40, 26); c.fill();
      c.fillStyle = '#1a1c20'; A.rr(c, 17, 24, 30, 18, 2.5); c.fill();
      c.fillStyle = '#d7dbe2'; for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { A.circle(c, 21 + i * 5.5, 28 + j * 5, 1.5); c.fill(); }
      c.fillStyle = A.lg(c, 0, 4, 0, 18, [[0, '#8a8f97'], [1, '#3b3f45']]); A.rr(c, 22, 4, 20, 13, 3); c.fill(); c.fillStyle = '#2b2e33'; c.fillRect(30, 0, 4, 6);
      c.fillStyle = '#5aff8c'; A.circle(c, 13, 51, 2); c.fill(); c.fillStyle = '#ffb347'; A.circle(c, 20, 51, 2); c.fill();
    } else if (id === 'spudger') {
      c.translate(32, 32); c.rotate(-Math.PI / 4);
      c.fillStyle = A.lg(c, 0, -5, 0, 5, [[0, '#4aa3ff'], [1, '#1f5fb0']]);
      c.beginPath(); c.moveTo(-30, 0); c.lineTo(-18, -5); c.lineTo(24, -5); c.quadraticCurveTo(31, 0, 24, 5); c.lineTo(-18, 5); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(-16, -3.4, 36, 1.6);
    } else if (id === 'tweezers') {
      c.translate(32, 32); c.rotate(-Math.PI / 4);
      c.fillStyle = A.lg(c, 0, -6, 0, 6, [[0, '#f4f5f7'], [1, '#8b9099']]);
      c.beginPath(); c.moveTo(-30, -0.6); c.lineTo(6, -6); c.lineTo(28, -3); c.lineTo(28, -1); c.lineTo(6, -2.2); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(-30, 0.6); c.lineTo(6, 6); c.lineTo(28, 3); c.lineTo(28, 1); c.lineTo(6, 2.2); c.closePath(); c.fill();
    } else if (id === 'multimeter') {
      c.fillStyle = A.lg(c, 14, 4, 50, 60, [[0, '#ffc93a'], [1, '#d99a12']]); A.rr(c, 14, 4, 36, 56, 7); c.fill();
      c.fillStyle = '#26282c'; A.rr(c, 18, 8, 28, 48, 4); c.fill();
      c.fillStyle = '#b9c7a8'; A.rr(c, 21, 11, 22, 12, 2); c.fill();
      A.text(c, '3.82', 32, 17.5, 8, '#1b241b', 'center', '700');
      c.fillStyle = '#4a4d53'; A.circle(c, 32, 37, 9); c.fill();
      c.strokeStyle = '#ffc93a'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(32, 37); c.lineTo(37, 31); c.stroke();
      c.fillStyle = '#d33'; A.circle(c, 26, 51, 2.2); c.fill(); c.fillStyle = '#111'; A.circle(c, 38, 51, 2.2); c.fill();
    } else if (id === 'lupa') {
      c.strokeStyle = '#2a2c30'; c.lineWidth = 7; c.beginPath(); c.moveTo(40, 40); c.lineTo(56, 56); c.stroke();
      c.fillStyle = A.rg(c, 26, 26, 2, 18, [[0, 'rgba(235,248,255,.95)'], [1, 'rgba(140,190,225,.6)']], 20, 20); A.circle(c, 26, 26, 17); c.fill();
      c.strokeStyle = A.lg(c, 8, 8, 44, 44, [[0, '#f0f0f0'], [1, '#70757d']]); c.lineWidth = 4.5; A.circle(c, 26, 26, 17); c.stroke();
    } else if (id === 'iron') {
      c.translate(32, 32); c.rotate(-Math.PI / 4);
      c.fillStyle = A.lg(c, 0, -3, 0, 3, [[0, '#e6e6e6'], [1, '#7a7f87']]); c.fillRect(-20, -2.4, 22, 4.8);
      c.fillStyle = '#b9763a'; c.beginPath(); c.moveTo(-20, -2.4); c.lineTo(-30, 0); c.lineTo(-20, 2.4); c.fill();
      c.fillStyle = A.rg(c, -29, 0, 0, 7, [[0, 'rgba(255,170,60,.95)'], [1, 'rgba(255,120,30,0)']]); A.circle(c, -29, 0, 7); c.fill();
      c.fillStyle = A.lg(c, 0, -7, 0, 7, [[0, '#4d8dff'], [1, '#1c3f99']]); A.rr(c, 2, -7, 28, 14, 6); c.fill();
      c.fillStyle = '#15171a'; A.rr(c, 0, -8.5, 6, 17, 2); c.fill();
    } else if (id === 'hotair') {
      c.fillStyle = A.lg(c, 0, 14, 0, 34, [[0, '#5b6068'], [1, '#22252a']]); A.rr(c, 20, 14, 38, 20, 8); c.fill();
      c.fillStyle = A.lg(c, 0, 18, 0, 30, [[0, '#f0f0f0'], [1, '#8a8f97']]); c.beginPath(); c.moveTo(22, 17); c.lineTo(6, 20.5); c.lineTo(6, 27.5); c.lineTo(22, 31); c.closePath(); c.fill();
      c.fillStyle = '#2b2e33'; A.rr(c, 38, 30, 13, 28, 5); c.fill();
      c.strokeStyle = 'rgba(255,140,50,.85)'; c.lineWidth = 2;
      [[-1, 0], [0, 1], [-1, 2]].forEach((d, i) => { c.beginPath(); c.moveTo(4, 20 + i * 4); c.quadraticCurveTo(-1 + d[0], 22 + i * 4, 1, 26 + i * 4 - 2); c.stroke(); });
    } else if (id === 'brush') {
      c.save(); c.translate(26, 34); c.rotate(-Math.PI / 4);
      c.fillStyle = A.lg(c, 0, -5, 0, 5, [[0, '#d9a25a'], [1, '#8a5a24']]); A.rr(c, 0, -4.5, 28, 9, 4); c.fill();
      c.fillStyle = A.lg(c, 0, -6, 0, 6, [[0, '#e8e8e8'], [1, '#8a8f97']]); c.fillRect(-7, -6, 8, 12);
      c.fillStyle = '#2b2118'; c.beginPath(); c.moveTo(-7, -6); c.lineTo(-22, -8); c.lineTo(-24, 0); c.lineTo(-22, 8); c.lineTo(-7, 6); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 1; for (let i = -4; i <= 4; i += 2) { c.beginPath(); c.moveTo(-8, i); c.lineTo(-22, i * 1.25); c.stroke(); }
      c.restore();
      c.fillStyle = A.lg(c, 0, 30, 0, 60, [[0, '#7fd0ff'], [1, '#2c7fc0']]); A.rr(c, 42, 34, 16, 26, 4); c.fill();
      c.fillStyle = '#e9edf2'; A.rr(c, 46, 27, 8, 8, 2); c.fill();
      c.fillStyle = '#fff'; A.rr(c, 44, 42, 12, 9, 1.5); c.fill(); A.text(c, 'IPA', 50, 46.5, 5.5, '#2c7fc0', 'center', '800');
    } else if (id === 'ultra') {
      c.fillStyle = A.lg(c, 8, 20, 56, 56, [[0, '#e9ecf0'], [1, '#9aa0a9']]); A.rr(c, 8, 20, 48, 36, 5); c.fill();
      c.fillStyle = A.lg(c, 0, 24, 0, 42, [[0, '#8fd6ff'], [1, '#2c7fc0']]); A.rr(c, 12, 24, 40, 18, 3); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.6;
      for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(15, 29 + i * 5); c.bezierCurveTo(22, 25 + i * 5, 26, 33 + i * 5, 32, 29 + i * 5); c.bezierCurveTo(38, 25 + i * 5, 42, 33 + i * 5, 49, 29 + i * 5); c.stroke(); }
      c.fillStyle = '#23262b'; A.rr(c, 12, 46, 22, 7, 2); c.fill(); c.fillStyle = '#58d0ff'; A.circle(c, 46, 49.5, 3); c.fill();
      c.fillStyle = '#c9ced6'; A.rr(c, 14, 12, 36, 9, 3); c.fill();
    } else if (id === 'thermal') {
      c.fillStyle = A.lg(c, 10, 10, 54, 54, [[0, '#3a3e46'], [1, '#17181c']]); A.rr(c, 10, 8, 44, 34, 6); c.fill(); A.rr(c, 24, 40, 16, 20, 5); c.fill();
      const g = A.rg(c, 34, 24, 1, 16, [[0, '#fff7c2'], [0.35, '#ffb020'], [0.65, '#e0362c'], [1, '#2a1c6e']]); c.fillStyle = g; A.rr(c, 14, 12, 36, 26, 3); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(34, 18); c.lineTo(34, 30); c.moveTo(28, 24); c.lineTo(40, 24); c.stroke();
    } else if (id === 'air') {
      c.fillStyle = A.lg(c, 22, 0, 44, 0, [[0, '#7fc0ff'], [0.45, '#2f7fd0'], [1, '#184a86']]); A.rr(c, 22, 22, 22, 38, 5); c.fill();
      c.fillStyle = '#e9edf2'; A.rr(c, 26, 14, 14, 9, 3); c.fill(); c.fillStyle = '#d63a2f'; A.rr(c, 28, 8, 12, 7, 2); c.fill();
      c.strokeStyle = '#d63a2f'; c.lineWidth = 2; c.beginPath(); c.moveTo(28, 11); c.lineTo(8, 9); c.stroke();
      c.fillStyle = '#fff'; A.rr(c, 24, 32, 18, 14, 2); c.fill(); A.text(c, 'AIR', 33, 39.5, 7, '#184a86', 'center', '800');
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.4; [[-1.5, 4], [0, 7], [1.5, 10]].forEach((d) => { c.beginPath(); c.moveTo(7, 9); c.lineTo(1, 9 + d[0] * 3); c.stroke(); });
    } else if (id === 'extract') { // llave de machos en T con la broca extractora de rosca inversa
      c.save(); c.translate(32, 32); c.rotate(-0.5);
      c.fillStyle = A.lg(c, 0, -24, 0, -18, [[0, '#9aa0a8'], [1, '#3b3f45']]); A.rr(c, -24, -25, 48, 7, 3); c.fill();
      c.fillStyle = A.lg(c, 0, -27, 0, -16, [[0, '#e0483c'], [1, '#8f2018']]); A.rr(c, -29, -26.5, 11, 10, 4); c.fill(); A.rr(c, 18, -26.5, 11, 10, 4); c.fill();
      c.fillStyle = '#2b2e33'; A.rr(c, -6, -21, 12, 10, 2); c.fill();
      c.fillStyle = A.lg(c, -3, 0, 3, 0, [[0, '#f4f5f7'], [1, '#7a7f87']]); c.fillRect(-2.6, -12, 5.2, 14);
      c.fillStyle = A.lg(c, -5, 0, 5, 0, [[0, '#e9ebee'], [0.5, '#b8bdc4'], [1, '#5d6168']]);
      c.beginPath(); c.moveTo(-5, 2); c.lineTo(5, 2); c.lineTo(1.6, 28); c.lineTo(-1.6, 28); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(30,32,36,.75)'; c.lineWidth = 1.3; for (let i = 0; i < 5; i++) { const yy = 6 + i * 4.6, hw = 4.6 - i * 0.6; c.beginPath(); c.moveTo(-hw, yy + 2.4); c.lineTo(hw, yy - 1.6); c.stroke(); }
      c.restore();
    } else if (id === 'polish') { // disco de fieltro y tubo de pasta de pulir
      c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(25, 44, 18, 6, 0, 0, TAU); c.fill();
      c.fillStyle = A.rg(c, 24, 32, 2, 18, [[0, '#ffffff'], [0.7, '#efe6d2'], [1, '#c9b998']], 19, 26); A.circle(c, 24, 33, 17); c.fill();
      c.strokeStyle = 'rgba(160,140,100,.35)'; c.lineWidth = 1; for (let i = 0; i < 3; i++) { A.circle(c, 24, 33, 6 + i * 4); c.stroke(); }
      c.fillStyle = '#8a8f97'; A.circle(c, 24, 33, 3.4); c.fill(); c.fillStyle = '#3b3f45'; A.circle(c, 24, 33, 1.5); c.fill();
      c.save(); c.translate(48, 38); c.rotate(0.5);
      c.fillStyle = A.lg(c, -6, 0, 6, 0, [[0, '#f04a3c'], [1, '#9c1f16']]); A.rr(c, -6, -16, 12, 26, 2.5); c.fill();
      c.fillStyle = '#dfe2e7'; c.fillRect(-6, 8, 12, 3); c.fillStyle = '#2b2e33'; A.rr(c, -3.5, -21, 7, 6, 1.5); c.fill();
      c.fillStyle = '#fff'; A.rr(c, -4.5, -10, 9, 12, 1.2); c.fill();
      c.restore();
      c.fillStyle = '#fff6c8'; c.beginPath(); [[54, 6], [56, 12], [62, 14], [56, 16], [54, 22], [52, 16], [46, 14], [52, 12]].forEach((q) => c.lineTo(q[0], q[1])); c.closePath(); c.fill();
    } else if (id === 'trace') { // carrete de hilo de cobre y lápiz de fibra de vidrio
      c.fillStyle = A.lg(c, 0, 30, 0, 58, [[0, '#4b5058'], [1, '#22252a']]); A.circle(c, 43, 43, 15); c.fill();
      c.fillStyle = A.rg(c, 43, 43, 3, 12, [[0, '#ffcf8a'], [0.6, '#d47f2e'], [1, '#8a4a16']], 39, 39); A.circle(c, 43, 43, 11.5); c.fill();
      c.strokeStyle = 'rgba(110,55,15,.55)'; c.lineWidth = 0.9; for (let i = 0; i < 4; i++) { A.circle(c, 43, 43, 5.5 + i * 1.6); c.stroke(); }
      c.fillStyle = '#2b2e33'; A.circle(c, 43, 43, 3.5); c.fill();
      c.strokeStyle = '#e39a4c'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(54, 40); c.bezierCurveTo(62, 34, 56, 26, 60, 20); c.stroke();
      c.save(); c.translate(26, 30); c.rotate(-0.9);
      c.fillStyle = A.lg(c, 0, -5, 0, 5, [[0, '#ffe066'], [1, '#c99a12']]); A.rr(c, -10, -4.5, 34, 9, 3.5); c.fill();
      c.fillStyle = A.lg(c, 0, -4, 0, 4, [[0, '#f2f3f5'], [1, '#8a8f97']]); c.fillRect(-16, -3.5, 7, 7);
      c.fillStyle = '#f7f7f2'; c.beginPath(); c.moveTo(-16, -3); c.lineTo(-25, -1.2); c.lineTo(-25, 1.2); c.lineTo(-16, 3); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(190,190,180,.9)'; c.lineWidth = 0.6; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(-16, i * 1.2); c.lineTo(-25, i * 0.45); c.stroke(); }
      c.restore();
    } else if (id === 'microscope') {
      c.fillStyle = '#2a2d32'; A.rr(c, 12, 52, 40, 7, 3); c.fill();
      c.strokeStyle = '#3b3f46'; c.lineWidth = 6; c.beginPath(); c.moveTo(44, 54); c.lineTo(44, 18); c.stroke();
      c.save(); c.translate(30, 26); c.rotate(-0.35);
      c.fillStyle = A.lg(c, -7, 0, 7, 0, [[0, '#f4f4f4'], [1, '#8a8f97']]); A.rr(c, -7, -20, 14, 34, 3); c.fill();
      c.fillStyle = '#1c1e22'; A.rr(c, -8.5, -24, 17, 7, 2); c.fill(); A.rr(c, -5, 14, 10, 8, 2); c.fill();
      c.restore();
      c.strokeStyle = '#3b3f46'; c.lineWidth = 5; c.beginPath(); c.moveTo(44, 24); c.lineTo(34, 26); c.stroke();
      c.fillStyle = '#7fd0ff'; A.rr(c, 16, 46, 22, 3.5, 1.5); c.fill();
    }
    c.restore();
  };
  const iconURLs = {};
  A.toolIconURL = function (id) {
    if (!iconURLs[id]) {
      const cv = document.createElement('canvas'); cv.width = cv.height = 128;
      const k = cv.getContext('2d'); k.scale(2, 2); A.toolIcon(k, id);
      iconURLs[id] = cv.toDataURL('image/png');
    }
    return iconURLs[id];
  };

  /* ---------- personas ----------
     Retrato de busto con la luz arriba a la izquierda. Todo sale del aspecto (L) y del ánimo: cada cliente es distinto
     y la cara cambia con lo que siente. Lo aleatorio (mechones, rizos, barba) usa una semilla por pieza sacada del propio
     aspecto, así que la misma persona sale idéntica con cualquier ánimo. */
  const hexRGB = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const mixC = (a, b, t) => { const x = hexRGB(a), y = hexRGB(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const rgba = (h, a) => { const v = hexRGB(h); return 'rgba(' + v[0] + ',' + v[1] + ',' + v[2] + ',' + a + ')'; };
  const lumOf = (h) => { const v = hexRGB(h); return (0.3 * v[0] + 0.59 * v[1] + 0.11 * v[2]) / 255; };
  const INK = '#2a140c', WHITE = '#ffffff', BLACK = '#000000';
  // mancha difusa elíptica: así se modelan las sombras y los brillos de piel y tela
  function blob(c, x, y, rx, ry, col, a, rot) {
    if (a <= 0) return;
    c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(1, ry / rx);
    c.fillStyle = A.rg(c, 0, 0, 0, rx, [[0, rgba(col, a)], [0.55, rgba(col, a * 0.55)], [1, rgba(col, 0)]]); A.circle(c, 0, 0, rx); c.fill(); c.restore();
  }
  // trazo suave que pasa cerca de una lista de puntos [x, y]
  function curve(c, p, col, a, lw) {
    c.strokeStyle = rgba(col, a); c.lineWidth = lw; c.beginPath(); c.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < p.length - 2; i++) c.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
    const n = p.length; c.quadraticCurveTo(p[n - 2][0], p[n - 2][1], p[n - 1][0], p[n - 1][1]); c.stroke();
  }
  // proporciones de la cara: mujer con mentón más fino, mayores con la mandíbula algo descolgada
  const faceGeo = (L) => ({ w: L.fem ? 73 : 78, top: -378, jw: L.fem ? 48 : L.old ? 62 : 58, jy: L.fem ? -204 : L.old ? -196 : -202, cw: L.fem ? 16 : 24, cy: L.fem ? -163 : -160 });
  function headPath(c, g) {
    c.beginPath(); c.moveTo(0, g.top);
    c.bezierCurveTo(g.w * 0.64, g.top, g.w + 3, -338, g.w, -282);
    c.bezierCurveTo(g.w - 1, -250, g.jw + 14, g.jy - 22, g.jw, g.jy);
    c.bezierCurveTo(g.jw - 10, g.jy + 24, g.cw + 12, g.cy, 0, g.cy);
    c.bezierCurveTo(-g.cw - 12, g.cy, -g.jw + 10, g.jy + 24, -g.jw, g.jy);
    c.bezierCurveTo(-g.jw - 14, g.jy - 22, -g.w + 1, -250, -g.w, -282);
    c.bezierCurveTo(-g.w - 3, -338, -g.w * 0.64, g.top, 0, g.top); c.closePath();
  }
  const hairFill = (c, hair, hd, x0, y0, x1, y1) => A.lg(c, x0, y0, x1, y1, [[0, mixC(hair, WHITE, 0.12)], [0.45, hair], [1, hd]]);
  function withShadow(c, fn) { c.save(); A.shadow(c, 10, 5, 'rgba(30,15,5,.38)'); fn(); c.restore(); }
  function clipped(c, path, fn) { c.save(); path(); c.clip(); fn(); c.restore(); }
  /* Pincel de pelo: cientos de trazos (mechones, rizos, barba) se juntan en cuatro caminos, sombra/reflejo × fino/grueso,
     y se pintan de una vez. Dibujar una persona cuesta así lo mismo que antes aunque lleve mucho más detalle. */
  function brush() {
    const P = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
    const pick = (R) => P[(R() < 0.55 ? 0 : 2) + (R() < 0.5 ? 0 : 1)];
    return {
      hair(R, x, y, ux, uy, len) { // trazo corto que sigue una dirección
        const p = pick(R), b = (R() - 0.5) * 5;
        p.moveTo(x, y); p.quadraticCurveTo(x + ux * len * 0.5 - uy * b, y + uy * len * 0.5 + ux * b, x + ux * len, y + uy * len);
      },
      line(R, q) { // mechón largo que pasa cerca de los puntos q
        const p = pick(R), n = q.length; p.moveTo(q[0][0], q[0][1]);
        for (let i = 1; i < n - 2; i++) p.quadraticCurveTo(q[i][0], q[i][1], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2);
        p.quadraticCurveTo(q[n - 2][0], q[n - 2][1], q[n - 1][0], q[n - 1][1]);
      },
      arc(R, x, y, r, a0, a1) { const p = pick(R); p.moveTo(x + Math.cos(a0) * r, y + Math.sin(a0) * r); p.arc(x, y, r, a0, a1); },
      draw(c, dk, li, aD, aL, w0, w1) { P.forEach((p, k) => { c.strokeStyle = k < 2 ? rgba(dk, aD) : rgba(li, aL); c.lineWidth = k % 2 ? w1 : w0; c.stroke(p); }); }
    };
  }
  // masa de rizos: silueta abultada con degradado y, encima, muchos bucles pequeños (no bolas sueltas)
  function curlMass(c, pts, hair, hd, hl, R, shadow) {
    const mass = () => { c.beginPath(); pts.forEach((p) => { c.moveTo(p[0] + p[2], p[1]); c.arc(p[0], p[1], p[2], 0, TAU); }); };
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    pts.forEach((p) => { x0 = Math.min(x0, p[0] - p[2]); x1 = Math.max(x1, p[0] + p[2]); y0 = Math.min(y0, p[1] - p[2]); y1 = Math.max(y1, p[1] + p[2]); });
    const paint = () => { mass(); c.fillStyle = A.lg(c, x0, y0, x1 * 0.4, y1, [[0, mixC(hair, WHITE, 0.1)], [0.5, hair], [1, hd]]); c.fill(); };
    if (shadow) withShadow(c, paint); else paint();
    clipped(c, mass, () => {
      pts.forEach((p) => blob(c, p[0] + p[2] * 0.35, p[1] + p[2] * 0.45, p[2] * 0.8, p[2] * 0.6, hd, 0.35)); // huecos entre rizos
      const n = Math.round((x1 - x0) * (y1 - y0) / 38), B = brush();
      for (let i = 0; i < n; i++) { const r = 2.4 + R() * 3.6, a = R() * TAU; B.arc(R, x0 + R() * (x1 - x0), y0 + R() * (y1 - y0), r, a, a + 3.6 + R() * 1.4); }
      B.draw(c, hd, hl, 0.42, 0.3, 1.4, 2.2);
      blob(c, x0 + (x1 - x0) * 0.32, y0 + 14, (x1 - x0) * 0.3, 12, WHITE, 0.1, -0.2);
    });
    const E = brush(); // bucles que asoman del borde: la silueta deja de ser lisa
    pts.forEach((p) => { const a = R() * TAU; E.arc(R, p[0] + Math.cos(a) * p[2], p[1] + Math.sin(a) * p[2], 3 + R() * 3, a - 1.2, a + 2.4); });
    E.draw(c, hd, hair, 0.8, 0.8, 1.3, 1.6);
  }
  function backHair(c, L, g, hair, hd, hl, R) {
    if (L.hair === 'long' || L.hair === 'bob') {
      const bob = L.hair === 'bob', by = bob ? -186 : -126, bx = bob ? 104 : 112;
      const path = () => {
        c.beginPath(); c.moveTo(0, -404);
        c.bezierCurveTo(76, -406, 106, -352, 102, -290); c.bezierCurveTo(100, -250, bx, by - (bob ? 40 : 70), bx, by);
        if (bob) { c.bezierCurveTo(bx - 6, by + 10, 76, by + 6, 60, by + 2); c.lineTo(-60, by + 2); c.bezierCurveTo(-76, by + 6, -bx + 6, by + 10, -bx, by); } else c.lineTo(-bx, by);
        c.bezierCurveTo(-bx, by - (bob ? 40 : 70), -100, -250, -102, -290); c.bezierCurveTo(-106, -352, -76, -406, 0, -404); c.closePath();
      };
      path(); c.fillStyle = A.lg(c, 0, -404, 0, by, [[0, mixC(hair, BLACK, 0.12)], [1, mixC(hair, BLACK, 0.5)]]); c.fill();
      clipped(c, path, () => {
        const B = brush();
        for (let i = 0; i < 46; i++) { const x = (i % 2 ? 1 : -1) * (40 + R() * 70); B.line(R, [[x * 0.6, -390], [x * 1.08, -300], [x * (0.95 + R() * 0.1), by + 6]]); }
        B.draw(c, hd, hl, 0.22, 0.22, 1.2, 1.9);
      });
    } else if (L.hair === 'curly' && L.fem) { // melena de rizos por detrás de la cara
      const pts = [];
      for (let i = 0; i < 30; i++) { const s = i % 2 ? 1 : -1, t = R(); pts.push([s * (82 + R() * 26 - t * 6), -352 + t * 150, 15 + R() * 8]); }
      curlMass(c, pts, mixC(hair, BLACK, 0.16), hd, hl, R, false);
    }
  }
  function torsoPath(c, f) {
    const sx = f ? 144 : 166, nx = f ? 40 : 46, ny = -150;
    c.beginPath(); c.moveTo(-nx, ny);
    c.bezierCurveTo(-nx - 40, ny + 8, -sx + 46, -124, -sx, -104); c.bezierCurveTo(-sx - 30, -92, -sx - 40, -60, -sx - 40, -20); c.lineTo(-sx - 42, 40);
    c.lineTo(sx + 42, 40); c.lineTo(sx + 40, -20); c.bezierCurveTo(sx + 40, -60, sx + 30, -92, sx, -104);
    c.bezierCurveTo(sx - 46, -124, nx + 40, ny + 8, nx, ny); c.closePath();
  }
  function torso(c, L) {
    const f = L.fem, sh = L.shirt, sx = f ? 144 : 166, path = () => torsoPath(c, f);
    c.save(); A.shadow(c, 26, 10, 'rgba(0,0,0,.42)'); path();
    c.fillStyle = A.lg(c, -sx - 40, -110, sx + 40, 30, [[0, mixC(sh, WHITE, 0.1)], [0.3, sh], [0.7, mixC(sh, BLACK, 0.16)], [1, mixC(sh, BLACK, 0.36)]]);
    c.fill(); c.restore();
    clipped(c, path, () => {
      c.fillStyle = A.lg(c, 0, -150, 0, 40, [[0, 'rgba(255,255,255,.06)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.2)']]); c.fillRect(-240, -160, 480, 200);
      blob(c, -sx + 24, -96, 48, 20, WHITE, 0.14, 0.25); blob(c, sx - 24, -96, 40, 18, WHITE, 0.05, -0.25); // luz en los hombros
      blob(c, 0, -134, 74, 28, BLACK, 0.24);                                                               // sombra de la cabeza
      [-1, 1].forEach((s) => {                                                                              // el brazo, separado del pecho
        blob(c, s * (sx - 12), 0, 16, 74, BLACK, s > 0 ? 0.24 : 0.14);
        curve(c, [[s * (sx - 4), -88], [s * (sx - 20), -30], [s * (sx - 14), 40]], BLACK, 0.2, 2.4);
        curve(c, [[s * (sx - 22), -46], [s * (sx - 50), -38], [s * (sx - 80), -16]], BLACK, 0.09, 3);
        curve(c, [[s * (sx - 24), -8], [s * (sx - 56), 2], [s * (sx - 86), 24]], BLACK, 0.07, 3);
      });
      if (f) { blob(c, -50, -26, 44, 14, BLACK, 0.08); blob(c, 50, -26, 44, 14, BLACK, 0.11); blob(c, -46, -62, 30, 20, WHITE, 0.06); }
    });
  }
  function hoodBack(c, sh) { // la capucha, recogida en un rollo sobre los hombros por detrás del cuello
    c.save(); A.shadow(c, 10, 4, 'rgba(0,0,0,.35)');
    c.fillStyle = A.lg(c, -104, -180, 104, -128, [[0, mixC(sh, WHITE, 0.06)], [0.5, mixC(sh, BLACK, 0.12)], [1, mixC(sh, BLACK, 0.32)]]);
    c.beginPath(); c.moveTo(-106, -126); c.bezierCurveTo(-108, -162, -78, -184, 0, -186); c.bezierCurveTo(78, -184, 108, -162, 106, -126); c.closePath(); c.fill(); c.restore();
    c.fillStyle = mixC(sh, BLACK, 0.42);
    c.beginPath(); c.moveTo(-70, -138); c.bezierCurveTo(-72, -162, -46, -174, 0, -175); c.bezierCurveTo(46, -174, 72, -162, 70, -138); c.closePath(); c.fill();
    curve(c, [[-92, -140], [-84, -166], [-56, -178]], WHITE, 0.08, 2); curve(c, [[92, -140], [84, -166], [56, -178]], BLACK, 0.12, 2);
  }
  function collarBack(c, sh) { // el pie del cuello de la camisa, por detrás
    c.fillStyle = mixC(sh, BLACK, 0.25);
    c.beginPath(); c.moveTo(-54, -146); c.bezierCurveTo(-54, -172, -40, -188, 0, -190); c.bezierCurveTo(40, -188, 54, -172, 54, -146); c.closePath(); c.fill();
  }
  function neck(c, L, skin, sd) {
    const w = L.fem ? 30 : 37;
    const path = () => {
      c.beginPath(); c.moveTo(-w, -236); c.bezierCurveTo(-w, -190, -w - 2, -160, -w - 12, -132);
      c.lineTo(w + 12, -132); c.bezierCurveTo(w + 2, -160, w, -190, w, -236); c.closePath();
    };
    path(); c.fillStyle = A.lg(c, -w - 12, 0, w + 12, 0, [[0, mixC(skin, INK, 0.12)], [0.35, skin], [1, sd]]); c.fill();
    clipped(c, path, () => {
      blob(c, 6, -194, 60, 32, INK, 0.45);                                                                     // sombra de la mandíbula
      [-1, 1].forEach((s) => curve(c, [[s * (w - 3), -222], [s * (w - 10), -180], [s * 8, -140]], INK, 0.09, 5)); // tendones del cuello
      blob(c, 0, -138, 14, 8, INK, 0.22);
      if (!L.fem) { blob(c, -1, -176, 6, 9, WHITE, 0.1); blob(c, 0, -166, 7, 4, INK, 0.1); }                 // nuez
      if (L.old) { curve(c, [[-w + 6, -178], [0, -170], [w - 6, -178]], INK, 0.16, 1.6); curve(c, [[-w + 4, -158], [0, -150], [w - 4, -158]], INK, 0.14, 1.6); }
    });
  }
  function chestSkin(c, skin, pathFn) { // la piel que deja ver el escote: sigue el degradado del cuello, sin costura
    pathFn(); c.fillStyle = A.lg(c, -60, 0, 60, 0, [[0, mixC(skin, INK, 0.12)], [0.35, skin], [1, mixC(skin, INK, 0.3)]]); c.fill();
    clipped(c, pathFn, () => { blob(c, 0, -146, 18, 9, INK, 0.2); blob(c, 0, -112, 50, 12, INK, 0.12); });
  }
  function clothesFront(c, L, skin, R) {
    const sh = L.shirt, dk = mixC(sh, BLACK, 0.3), lt = mixC(sh, WHITE, 0.16);
    if (L.top === 'tee') {
      const w = L.fem ? 56 : 48, d = L.fem ? -104 : -118;
      clipped(c, () => torsoPath(c, L.fem), () => { // el cuello redondo no asoma por encima de los hombros
        chestSkin(c, skin, () => { c.beginPath(); c.moveTo(-w - 6, -160); c.bezierCurveTo(-w * 0.6, d, w * 0.6, d, w + 6, -160); c.closePath(); });
        const band = () => { c.beginPath(); c.moveTo(-w - 8, -162); c.bezierCurveTo(-w * 0.6, d + 5, w * 0.6, d + 5, w + 8, -162); };
        c.save(); c.translate(0, 4); band(); c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 6; c.stroke(); c.restore();
        band(); c.strokeStyle = mixC(sh, BLACK, 0.08); c.lineWidth = 9; c.stroke();
        c.save(); c.translate(0, -3); band(); c.strokeStyle = rgba(lt, 0.5); c.lineWidth = 1.2; c.stroke(); c.restore();
      });
    } else if (L.top === 'shirt') {
      chestSkin(c, skin, () => { c.beginPath(); c.moveTo(-38, -164); c.lineTo(0, -98); c.lineTo(38, -164); c.closePath(); });
      curve(c, [[0, -100], [1, -30], [0, 40]], BLACK, 0.22, 1.6); curve(c, [[9, -96], [10, -30], [9, 40]], BLACK, 0.12, 1.2); // tapeta
      [-74, -32, 10].forEach((y) => {
        c.fillStyle = lt; A.circle(c, 4.5, y, 3.6); c.fill(); c.strokeStyle = rgba(dk, 0.6); c.lineWidth = 1; c.stroke();
        c.fillStyle = rgba(dk, 0.7); A.circle(c, 3.4, y, 0.7); c.fill(); A.circle(c, 5.6, y, 0.7); c.fill();
      });
      if (R() < 0.5) { c.strokeStyle = 'rgba(0,0,0,.16)'; c.lineWidth = 1.5; A.rr(c, 34, -72, 34, 40, 3); c.stroke(); curve(c, [[34, -64], [68, -64]], BLACK, 0.12, 1.2); } // bolsillo
      [-1, 1].forEach((s) => { // solapas del cuello
        const leaf = () => {
          c.beginPath(); c.moveTo(s * 32, -180); c.quadraticCurveTo(s * 56, -170, s * 62, -144);
          c.lineTo(s * 46, -104); c.lineTo(s * 10, -108); c.quadraticCurveTo(s * 26, -138, s * 32, -180); c.closePath();
        };
        c.save(); A.shadow(c, 8, 4, 'rgba(0,0,0,.3)'); leaf(); c.fillStyle = A.lg(c, s * 32, -180, s * 40, -104, [[0, lt], [1, sh]]); c.fill(); c.restore();
        leaf(); c.strokeStyle = rgba(dk, 0.55); c.lineWidth = 1.3; c.stroke();
        curve(c, [[s * 36, -172], [s * 46, -160], [s * 50, -146]], BLACK, 0.14, 1.4);
      });
    } else { // sudadera
      chestSkin(c, skin, () => { c.beginPath(); c.moveTo(-46, -156); c.bezierCurveTo(-28, -120, 28, -120, 46, -156); c.closePath(); });
      [-1, 1].forEach((s) => { // los bordes de la capucha se cruzan delante
        const edge = () => { c.beginPath(); c.moveTo(s * 74, -146); c.bezierCurveTo(s * 50, -134, s * 22, -118, -s * 8, -120); };
        c.save(); A.shadow(c, 6, 3, 'rgba(0,0,0,.3)'); edge(); c.strokeStyle = dk; c.lineWidth = 14; c.stroke(); c.restore();
        edge(); c.strokeStyle = mixC(sh, BLACK, 0.05); c.lineWidth = 10.5; c.stroke();
        c.save(); c.translate(0, -3); edge(); c.strokeStyle = rgba(lt, 0.45); c.lineWidth = 1.5; c.stroke(); c.restore();
      });
      [-1, 1].forEach((s) => { // cordones con sus herretes
        c.fillStyle = '#2a2a2e'; A.circle(c, s * 15, -116, 3); c.fill(); c.strokeStyle = '#a9adb3'; c.lineWidth = 1.2; c.stroke();
        c.save(); A.shadow(c, 4, 2, 'rgba(0,0,0,.3)'); curve(c, [[s * 15, -116], [s * 12, -88], [s * 18, -54]], '#ebe6dc', 1, 3.2); c.restore();
        curve(c, [[s * 18, -58], [s * 18.5, -46]], '#9aa0a6', 1, 4.4);
      });
    }
  }
  function ear(c, s, g, skin, sd) {
    const x = s * (g.w - 5);
    const path = () => {
      c.beginPath(); c.moveTo(x, -290);
      c.bezierCurveTo(x + s * 14, -304, x + s * 22, -286, x + s * 19, -266);
      c.bezierCurveTo(x + s * 17, -248, x + s * 12, -238, x + s * 6, -234);
      c.bezierCurveTo(x, -231, x - s * 2, -240, x, -246); c.closePath();
    };
    path(); c.fillStyle = A.lg(c, x, 0, x + s * 20, 0, [[0, sd], [0.45, skin], [1, mixC(skin, '#c0504a', 0.14)]]); c.fill();
    clipped(c, path, () => {
      blob(c, x + s * 8, -264, 6, 12, INK, 0.38);
      curve(c, [[x + s * 4, -292], [x + s * 17, -294], [x + s * 15, -262]], WHITE, 0.25, 1.6);  // borde (hélix)
      curve(c, [[x + s * 10, -283], [x + s * 15, -268], [x + s * 9, -252]], INK, 0.3, 1.4);     // pliegue interior
    });
  }
  function face(c, L, g, mood, skin, sd, sl, hiA, lum) {
    headPath(c, g);
    c.fillStyle = A.lg(c, -g.w, 0, g.w, 0, [[0, sl], [0.42, skin], [0.78, mixC(skin, INK, 0.12)], [1, sd]]); c.fill();
    clipped(c, () => headPath(c, g), () => {
      c.fillStyle = A.rg(c, -10, -280, 50, 124, [[0, rgba(INK, 0)], [0.7, rgba(INK, 0.06)], [1, rgba(INK, 0.3)]]); c.fillRect(-100, -400, 200, 260); // borde que gira
      blob(c, -18, -342, 38, 20, WHITE, hiA);                                                  // frente
      [-1, 1].forEach((s) => {
        blob(c, s * (g.w - 4), -318, 16, 30, INK, 0.12);                                       // sienes
        blob(c, s * 32, -283, 27, 15, INK, L.old ? 0.22 : 0.15);                               // cuencas
        blob(c, s * 46, -246, 20, 9, WHITE, hiA * (s < 0 ? 0.9 : 0.45), s * -0.35);            // pómulos
        blob(c, s * 56, -222, 13, 22, INK, s > 0 ? 0.13 : 0.08);                               // bajo el pómulo
        blob(c, s * 44, -238, 22, 15, '#d0564e', (L.fem ? 0.2 : 0.12) * (0.45 + lum * 0.7) + (mood === 'angry' ? 0.07 : 0)); // rubor
      });
      blob(c, 9, -258, 6, 22, INK, 0.16);                                                      // lado en sombra del tabique
      blob(c, -3, -264, 3.5, 17, WHITE, hiA * 1.2);                                            // brillo del tabique
      blob(c, 0, -218, 13, 6, INK, 0.09);                                                      // sobre el labio
      [-1, 1].forEach((s) => curve(c, [[s * 4, -227], [s * 5.5, -219], [s * 5, -212]], INK, 0.08, 1.4)); // surco del labio
      c.fillStyle = A.lg(c, 0, g.jy - 16, 0, g.cy, [[0, rgba(INK, 0)], [1, rgba(INK, 0.16)]]); c.fillRect(-100, g.jy - 16, 200, 80); // la mandíbula se apaga
      blob(c, -3, g.cy + 13, 12, 6, WHITE, hiA * 0.8);                                         // barbilla
      if (mood === 'happy') { blob(c, -40, -242, 16, 10, WHITE, hiA * 0.7); blob(c, 40, -242, 16, 10, WHITE, hiA * 0.4); }
      if (mood === 'angry') [-1, 1].forEach((s) => curve(c, [[s * 5, -302], [s * 6.5, -294], [s * 4.5, -286]], INK, L.old ? 0.3 : 0.06, 1.3)); // entrecejo fruncido (sin surcos en caras jóvenes)
      if (L.old) age(c, g);
    });
  }
  function age(c, g) { // arrugas suaves: sombra ancha más línea fina, nada de cuarteado
    [[-338, 44], [-325, 40], [-313, 30]].forEach((l) => curve(c, [[-l[1], l[0] + 2], [0, l[0] - 4], [l[1], l[0] + 2]], INK, 0.15, 1.6));
    [-1, 1].forEach((s) => {
      curve(c, [[s * 50, -282], [s * 58, -286], [s * 66, -291]], INK, 0.22, 1.2);           // patas de gallo
      curve(c, [[s * 51, -276], [s * 59, -276], [s * 67, -277]], INK, 0.22, 1.2);
      curve(c, [[s * 50, -270], [s * 58, -266], [s * 65, -260]], INK, 0.2, 1.2);
      blob(c, s * 33, -257, 16, 6, INK, 0.14);                                               // bolsas
      curve(c, [[s * 20, -262], [s * 33, -252], [s * 47, -261]], INK, 0.22, 1.3);
      curve(c, [[s * 15, -244], [s * 36, -230], [s * 34, -198]], INK, 0.07, 7);              // surco nasolabial
      curve(c, [[s * 15, -244], [s * 36, -230], [s * 34, -198]], INK, 0.15, 1.5);
      curve(c, [[s * 26, -198], [s * 30, -186], [s * 28, -172]], INK, 0.1, 1.3);            // comisuras
      blob(c, s * (g.jw - 4), g.jy + 6, 14, 20, INK, 0.12);                                  // papada
    });
    [[-58, -306, 4.5], [52, -326, 3.5], [64, -240, 4], [-48, -350, 3]].forEach((m) => blob(c, m[0], m[1], m[2], m[2], '#6e3a1e', 0.3)); // manchas
  }
  const bez = (t, a, b, c2, d) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c2 + t * t * t * d; };
  function eye(c, s, L, mood) {
    const ex = s * 32, ey = -276, ix0 = ex - s * 14, ox = ex + s * 16;
    const op = (mood === 'happy' ? 0.66 : mood === 'angry' ? 0.84 : 1) * (L.old ? 0.86 : 1);
    const up = (L.fem ? 10.5 : 9.5) * op, lo = mood === 'happy' ? 3.2 : 6, tilt = L.old ? 1.8 : L.fem ? -1.4 : 0;
    const P = [[ix0, ey + 1], [ix0 + s * 4, ey - up], [ox - s * 9, ey - up - 1], [ox, ey + tilt]];
    const lid = () => { c.moveTo(P[0][0], P[0][1]); c.bezierCurveTo(P[1][0], P[1][1], P[2][0], P[2][1], P[3][0], P[3][1]); };
    const low = () => c.bezierCurveTo(ox - s * 7, ey + lo, ix0 + s * 6, ey + lo + 0.5, ix0, ey + 1);
    const shape = () => { c.beginPath(); lid(); low(); c.closePath(); };
    shape(); c.fillStyle = A.lg(c, 0, ey - up, 0, ey + lo, [[0, '#b5aaa1'], [0.4, '#f1ebe4'], [1, '#ddd2c8']]); c.fill();
    clipped(c, shape, () => {
      const ix = ex - s, iy = ey - 0.5, ir = L.fem ? 7.6 : 7.3, E = L.eye;
      c.fillStyle = A.rg(c, ix, iy, 0, ir, [[0, mixC(E, BLACK, 0.3)], [0.42, mixC(E, WHITE, 0.22)], [0.8, E], [1, mixC(E, BLACK, 0.55)]]); A.circle(c, ix, iy, ir); c.fill();
      c.strokeStyle = rgba(mixC(E, WHITE, 0.45), 0.3); c.lineWidth = 0.7; c.beginPath();
      for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; c.moveTo(ix + Math.cos(a) * 3.6, iy + Math.sin(a) * 3.6); c.lineTo(ix + Math.cos(a) * (ir - 1.2), iy + Math.sin(a) * (ir - 1.2)); }
      c.stroke();
      c.fillStyle = '#0b0807'; A.circle(c, ix, iy, 3.1); c.fill();
      c.fillStyle = A.lg(c, 0, ey - up - 1, 0, ey - up + 6, [[0, 'rgba(40,20,10,.5)'], [1, 'rgba(40,20,10,0)']]); c.fillRect(ex - 20, ey - up - 2, 40, 9); // sombra del párpado
      c.fillStyle = 'rgba(255,255,255,.95)'; A.circle(c, ix - 2.7, iy - 2.8, 1.9); c.fill();
      c.fillStyle = 'rgba(255,255,255,.45)'; A.circle(c, ix + 2.6, iy + 2.2, 0.9); c.fill();
    });
    blob(c, ex, ey + 9, 13, 4, INK, 0.1);
    c.strokeStyle = 'rgba(28,16,10,.92)'; c.lineWidth = L.fem ? 3 : 2.3; c.beginPath(); lid(); c.stroke(); // línea de pestañas
    if (L.fem) {
      c.lineWidth = 1.3; c.beginPath();
      [0.62, 0.74, 0.86, 0.97].forEach((t, i) => { const x = bez(t, P[0][0], P[1][0], P[2][0], P[3][0]), y = bez(t, P[0][1], P[1][1], P[2][1], P[3][1]); c.moveTo(x, y); c.lineTo(x + s * (2 + i * 0.8), y - 3.4 + i * 0.3); });
      c.stroke();
    }
    curve(c, [[ix0 + s * 3, ey - up * 0.55 - 3.5], [ex, ey - up - 6.5], [ox - s, ey + tilt - 4.5]], INK, L.old ? 0.38 : 0.3, L.old ? 1.8 : 1.3); // pliegue del párpado
    c.strokeStyle = 'rgba(80,40,28,.3)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(ox, ey + tilt); c.bezierCurveTo(ox - s * 7, ey + lo, ix0 + s * 6, ey + lo + 0.5, ix0, ey + 1); c.stroke();
    c.fillStyle = 'rgba(214,140,132,.85)'; c.beginPath(); c.ellipse(ix0 + s * 1.6, ey + 1.2, 1.8, 1.4, 0, 0, TAU); c.fill(); // lagrimal
    if (mood === 'happy' && L.old) curve(c, [[ex - s * 10, ey + 9], [ex, ey + 12.5], [ex + s * 12, ey + 8]], INK, 0.16, 1.3); // bolsa al sonreír, solo con la edad
  }
  function brow(c, s, L, mood, hair) {
    const ex = s * 32, ey = -276, bi = mood === 'angry' ? 7 : mood === 'happy' ? -3 : 0;
    const col = L.old ? mixC(hair, '#6a6058', 0.3) : mixC(hair, BLACK, lumOf(hair) > 0.45 ? 0.38 : 0.12), th = L.fem ? 3.6 : L.old ? 6.5 : 5.6;
    const x0 = ex - s * 16, y0 = ey - 18 + bi, xp = ex + s * 5, yp = ey - 27 + bi * 0.25 + (mood === 'angry' ? 2 : 0), x1 = ex + s * 20, y1 = ey - 19 - bi * 0.3;
    c.fillStyle = col; c.beginPath(); c.moveTo(x0, y0 + th * 0.5);
    c.quadraticCurveTo(x0 - s, y0 - th * 0.6, x0 + s * 4, y0 - th * 0.7);
    c.quadraticCurveTo(xp, yp - th * 0.9, x1, y1);
    c.quadraticCurveTo(xp, yp + th * 0.25, x0, y0 + th * 0.5); c.fill();
    const R = G.rng(G.hash(hair + s + L.skin)), q = (t, a, b, d) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * d;
    c.lineWidth = 0.9;
    for (let i = 0; i < 18; i++) { // pelos sueltos: de pie en la cabeza de la ceja, tumbados en la cola
      const t = i / 17, x = q(t, x0, xp, x1), y = q(t, y0, yp - th * 0.3, y1) + (R() - 0.5) * th * 0.8;
      c.strokeStyle = R() < 0.5 ? rgba(mixC(col, WHITE, 0.2), 0.5) : rgba(mixC(col, BLACK, 0.3), 0.6);
      c.beginPath(); c.moveTo(x, y + 1.5); c.lineTo(x + s * (1.5 + t * 4.5), y - (3.2 - t * 2.2)); c.stroke();
    }
  }
  function nose(c, L, mood) {
    const w = L.fem ? 10 : 12.5, ty = L.fem ? -238 : -236, fl = mood === 'angry' ? 1.6 : 0;
    curve(c, [[6, -284], [9, -262], [10, ty - 9]], INK, 0.14, 2);                       // tabique, lado en sombra
    blob(c, 0, ty + 5, w + 4, 5, INK, 0.2);                                             // sombra bajo la nariz
    blob(c, -1, ty - 4, 7, 6, WHITE, 0.22);                                             // punta
    c.lineWidth = 1.7;
    c.strokeStyle = 'rgba(80,38,24,.42)'; c.beginPath(); c.moveTo(-w + 3, ty - 9); c.bezierCurveTo(-w - 2 - fl, ty - 6, -w - 2 - fl, ty + 2, -w + 4, ty + 3); c.stroke();
    c.strokeStyle = 'rgba(70,32,20,.55)'; c.beginPath(); c.moveTo(w - 3, ty - 9); c.bezierCurveTo(w + 2 + fl, ty - 6, w + 2 + fl, ty + 2, w - 4, ty + 3); c.stroke();
    c.fillStyle = 'rgba(45,18,10,.55)';
    c.beginPath(); c.ellipse(-5.5 - fl * 0.4, ty + 3, 3.4 + fl * 0.3, 1.8, 0.35, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(5.5 + fl * 0.4, ty + 3, 3.4 + fl * 0.3, 1.8, -0.35, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(70,32,20,.25)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-3, ty + 4.5); c.quadraticCurveTo(0, ty + 6, 3, ty + 4.5); c.stroke();
  }
  function mouth(c, L, mood, skin) {
    const f = L.fem, my = -205, w = f ? 20 : 22.5;
    const lip = f ? mixC(skin, '#a63e4c', 0.55) : mixC(skin, '#7e3e36', 0.36), top = mixC(lip, BLACK, 0.18), bot = mixC(lip, WHITE, 0.06), line = mixC(skin, '#2a0c08', 0.72);
    if (mood === 'happy') {
      const cy = my - 5, cw = w + 3;
      blob(c, 0, my + 20, 14, 4, INK, 0.14);
      const opening = () => { c.beginPath(); c.moveTo(-cw, cy); c.quadraticCurveTo(0, my + 3, cw, cy); c.quadraticCurveTo(0, my + 25, -cw, cy); c.closePath(); };
      opening(); c.fillStyle = '#3a1414'; c.fill();
      clipped(c, opening, () => {
        c.fillStyle = A.lg(c, -cw, 0, cw, 0, [[0, '#b0a69a'], [0.25, '#f3eee6'], [0.75, '#f3eee6'], [1, '#a39a8e']]); c.fillRect(-cw, my - 10, cw * 2, 14.5);
        c.strokeStyle = 'rgba(120,100,90,.25)'; c.lineWidth = 0.8; c.beginPath(); [-13, -5, 5, 13].forEach((x) => { c.moveTo(x, my - 2); c.lineTo(x, my + 4); }); c.stroke();
        c.fillStyle = 'rgba(60,20,20,.35)'; c.fillRect(-cw, my - 10, cw * 2, 9.5);
        blob(c, 0, my + 10, 11, 4, '#b4545a', 0.7);
      });
      c.fillStyle = top; c.beginPath(); c.moveTo(-cw, cy);
      c.bezierCurveTo(-cw + 8, cy - 4, -10, my - 9, -5, my - 8.5); c.quadraticCurveTo(0, my - 6.5, 5, my - 8.5); c.bezierCurveTo(10, my - 9, cw - 8, cy - 4, cw, cy);
      c.quadraticCurveTo(0, my + 3, -cw, cy); c.fill();
      c.fillStyle = bot; c.beginPath(); c.moveTo(-cw, cy); c.quadraticCurveTo(0, my + 25, cw, cy); c.quadraticCurveTo(0, my + 36, -cw, cy); c.fill();
      blob(c, -3, my + 14, 7, 2.4, WHITE, f ? 0.32 : 0.2);
      [-1, 1].forEach((s) => {
        curve(c, [[s * (cw - 1), cy - 2], [s * (cw + 3), cy], [s * (cw + 1), cy + 3]], INK, L.old ? 0.3 : 0.2, 1.3);    // hoyuelos de la sonrisa
        // surcos al sonreír, solo con la edad: en una cara joven la sonrisa la dan la boca, los pómulos y los ojos
        if (L.old) { curve(c, [[s * 16, -242], [s * (cw + 12), -226], [s * (cw + 8), -196]], INK, 0.05, 6); curve(c, [[s * 16, -242], [s * (cw + 12), -226], [s * (cw + 8), -196]], INK, 0.14, 1.5); }
      });
    } else {
      const ang = mood === 'angry', cy = ang ? my + 4 : my + 0.5, cw = ang ? w - 1.5 : w, mid = ang ? my - 0.5 : my + 1.2;
      const ut = ang ? 4.2 : f ? 6.4 : 5.4, lb = ang ? 5.5 : f ? 9 : 7.5, ctl = 2 * mid - cy;
      blob(c, 0, mid + lb + 5, 13, 4, INK, 0.14);                                                                       // sombra bajo el labio
      c.fillStyle = top; c.beginPath(); c.moveTo(-cw, cy);
      c.bezierCurveTo(-cw + 7, cy - 3, -10, mid - ut - 1, -5, mid - ut); c.quadraticCurveTo(0, mid - ut + 2, 5, mid - ut); c.bezierCurveTo(10, mid - ut - 1, cw - 7, cy - 3, cw, cy);
      c.quadraticCurveTo(0, ctl, -cw, cy); c.fill();
      c.fillStyle = A.lg(c, 0, mid, 0, mid + lb, [[0, mixC(lip, BLACK, 0.06)], [0.5, bot], [1, mixC(lip, BLACK, 0.1)]]);
      c.beginPath(); c.moveTo(-cw, cy); c.quadraticCurveTo(0, ctl, cw, cy);
      c.bezierCurveTo(cw - 4, cy + lb * 0.6, 8, mid + lb + 0.5, 0, mid + lb); c.bezierCurveTo(-8, mid + lb + 0.5, -cw + 4, cy + lb * 0.6, -cw, cy); c.fill();
      blob(c, -3, mid + lb * 0.45, 7, 2.4, WHITE, f ? 0.32 : 0.18);
      c.strokeStyle = rgba(line, 0.8); c.lineWidth = 1.6; c.beginPath(); c.moveTo(-cw - 1, cy + 0.3); c.quadraticCurveTo(0, ctl, cw + 1, cy + 0.3); c.stroke();
      [-1, 1].forEach((s) => blob(c, s * cw, cy, 2.6, 2.6, line, 0.5));
      if (ang) {
        [-1, 1].forEach((s) => curve(c, [[s * (cw + 2), cy - 1], [s * (cw + 5), cy + 3], [s * (cw + 4), cy + 7]], INK, L.old ? 0.2 : 0.06, 1.3));
        blob(c, 0, mid + lb + 10, 10, 4, WHITE, 0.1);
      }
    }
  }
  function beardPath(c, g) {
    c.beginPath(); c.moveTo(-g.w + 2, -288);
    c.bezierCurveTo(-g.w - 3, -232, -g.jw - 10, g.jy - 12, -g.jw - 5, g.jy + 6);
    c.bezierCurveTo(-g.jw + 4, g.jy + 36, -g.cw - 16, g.cy + 16, 0, g.cy + 17);
    c.bezierCurveTo(g.cw + 16, g.cy + 16, g.jw - 4, g.jy + 36, g.jw + 5, g.jy + 6);
    c.bezierCurveTo(g.jw + 10, g.jy - 12, g.w + 3, -232, g.w - 2, -288);
    c.lineTo(g.w - 12, -288);
    c.bezierCurveTo(g.w - 14, -250, 54, -232, 36, -224);                                   // línea de la mejilla
    c.bezierCurveTo(24, -230, 10, -232, 0, -230); c.bezierCurveTo(-10, -232, -24, -230, -36, -224);
    c.bezierCurveTo(-54, -232, -g.w + 14, -250, -g.w + 12, -288); c.closePath();
  }
  function beard(c, L, g, hair, hd, hl, R) {
    if (L.beard === 'full') {
      withShadow(c, () => { beardPath(c, g); c.fillStyle = hairFill(c, hair, hd, -80, -260, 80, -150); c.fill(); });
      clipped(c, () => beardPath(c, g), () => {
        const B = brush();
        for (let i = 0; i < 560; i++) { const x = -88 + R() * 176, y = -290 + R() * 152, a = Math.PI / 2 + x / 150 + (R() - 0.5) * 0.5; B.hair(R, x, y, Math.cos(a), Math.sin(a), 6 + R() * 8); }
        B.draw(c, hd, hl, lumOf(hair) > 0.5 ? 0.26 : 0.4, 0.3, 1, 1.6);
        blob(c, 0, -146, 64, 20, BLACK, 0.22);
      });
    } else { // barba de tres días: un velo y puntitos, solo sobre la piel (no por fuera de la cara)
      clipped(c, () => headPath(c, g), () => clipped(c, () => beardPath(c, g), () => {
        c.fillStyle = rgba(hd, 0.17); c.fillRect(-100, -290, 200, 160);
        c.fillStyle = rgba(hd, 0.3);
        c.beginPath(); for (let i = 0; i < 1500; i++) c.rect(-88 + R() * 176, -290 + R() * 152, 0.6, 0.6 + R() * 0.7); c.fill();
      }));
    }
  }
  function mustache(c, mood, hair, hd, hl, R) {
    const k = mood === 'happy' ? -3 : mood === 'angry' ? 2 : 0;
    const path = () => {
      c.beginPath(); c.moveTo(-31, -204 + k); c.bezierCurveTo(-28, -218, -14, -228, 0, -224); c.bezierCurveTo(14, -228, 28, -218, 31, -204 + k);
      c.bezierCurveTo(22, -211 + k, 10, -213, 0, -210); c.bezierCurveTo(-10, -213, -22, -211 + k, -31, -204 + k); c.closePath();
    };
    withShadow(c, () => { path(); c.fillStyle = hairFill(c, hair, hd, -30, -228, 30, -204); c.fill(); });
    clipped(c, path, () => {
      const B = brush();
      for (let i = 0; i < 110; i++) { const x = -30 + R() * 60, y = -228 + R() * 22, a = Math.PI / 2 + x / 26; B.hair(R, x, y, Math.cos(a), Math.sin(a), 5 + R() * 6); }
      B.draw(c, hd, hl, lumOf(hair) > 0.5 ? 0.26 : 0.4, 0.3, 1, 1.6);
    });
  }
  function shortPath(c, g) { // pelo corto: casquete, entradas suaves y patillas
    c.beginPath(); c.moveTo(-g.w + 1, -268);
    c.bezierCurveTo(-g.w - 4, -300, -g.w - 7, -356, -50, -388); c.bezierCurveTo(-30, -400, 30, -400, 50, -388);
    c.bezierCurveTo(g.w + 7, -356, g.w + 4, -300, g.w - 1, -268); c.lineTo(g.w - 8, -270);
    c.bezierCurveTo(g.w - 9, -290, g.w - 14, -312, 54, -324); c.bezierCurveTo(44, -334, 28, -339, 0, -340);
    c.bezierCurveTo(-28, -339, -44, -334, -54, -324); c.bezierCurveTo(-g.w + 14, -312, -g.w + 9, -290, -g.w + 8, -270); c.closePath();
  }
  function frontHair(c, L, g, hair, hd, hl, R) {
    const st = L.hair, fillH = (x0, y0, x1, y1) => hairFill(c, hair, hd, x0, y0, x1, y1);
    const radial = (path, n, cx, cy, l0, l1) => clipped(c, path, () => { // mechones que nacen de la coronilla
      const B = brush();
      for (let i = 0; i < n; i++) { const x = -96 + R() * 192, y = -410 + R() * 120, dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) || 1; B.hair(R, x, y, dx / d, dy / d, l0 + R() * (l1 - l0)); }
      B.draw(c, hd, hl, 0.45, 0.32, 1.1, 1.8);
    });
    if (st === 'short') {
      const path = () => shortPath(c, g);
      withShadow(c, () => { path(); c.fillStyle = fillH(-80, -400, 80, -300); c.fill(); });
      radial(path, 170, 0, -412, 9, 20);
      clipped(c, path, () => { blob(c, -24, -382, 40, 12, WHITE, 0.12, -0.2); [-1, 1].forEach((s) => blob(c, s * (g.w - 2), -290, 9, 22, L.skin, 0.4)); });
    } else if (st === 'bald') {
      if (!L.old) clipped(c, () => headPath(c, g), () => { shortPath(c, g); c.fillStyle = rgba(hair, 0.16); c.fill(); }); // cabeza rapada: se intuye el pelo
      blob(c, -20, -352, 30, 14, WHITE, 0.22, -0.3); blob(c, -26, -357, 10, 5, WHITE, 0.25, -0.3);
      if (L.old) [-1, 1].forEach((s) => { // corona de pelo sobre las orejas
        const side = () => {
          c.beginPath(); c.moveTo(s * (g.w - 5), -266); c.lineTo(s * (g.w + 1), -268);
          c.bezierCurveTo(s * (g.w + 6), -286, s * (g.w + 7), -304, s * (g.w + 2), -316); c.bezierCurveTo(s * (g.w - 2), -318, s * (g.w - 5), -306, s * (g.w - 6), -290); c.closePath();
        };
        withShadow(c, () => { side(); c.fillStyle = fillH(s * g.w, -340, s * g.w, -262); c.fill(); });
        clipped(c, side, () => { const B = brush(); for (let i = 0; i < 40; i++) B.hair(R, s * (g.w - 8 + R() * 16), -322 + R() * 56, s * 0.2, 1, 5 + R() * 7); B.draw(c, hd, hl, 0.45, 0.4, 1.1, 1.8); });
      });
    } else if (st === 'bun') {
      c.save(); A.shadow(c, 8, 3, 'rgba(0,0,0,.3)'); c.fillStyle = fillH(-28, -436, 28, -380); A.circle(c, 0, -406, 28); c.fill(); c.restore(); // moño
      clipped(c, () => A.circle(c, 0, -406, 28), () => {
        for (let i = 0; i < 9; i++) { const r = 8 + i * 2.4, a = R() * TAU; c.strokeStyle = i % 2 ? rgba(hl, 0.4) : rgba(hd, 0.5); c.lineWidth = 1.6; c.beginPath(); c.arc(R() * 3, -406 + R() * 3, r, a, a + 2.6); c.stroke(); }
      });
      const path = () => {
        c.beginPath(); c.moveTo(-g.w + 4, -280); c.bezierCurveTo(-g.w - 6, -340, -50, -392, 0, -392); c.bezierCurveTo(50, -392, g.w + 6, -340, g.w - 4, -280);
        c.bezierCurveTo(g.w - 10, -300, 50, -332, 0, -340); c.bezierCurveTo(-50, -332, -g.w + 10, -300, -g.w + 4, -280); c.closePath();
      };
      withShadow(c, () => { path(); c.fillStyle = fillH(-80, -394, 80, -300); c.fill(); });
      clipped(c, path, () => { // peinado hacia atrás: líneas del nacimiento del pelo al moño
        const B = brush();
        for (let i = 0; i < 42; i++) { const a = Math.PI * (0.05 + 0.9 * i / 41), x = -Math.cos(a) * (g.w - 2), y = -282 - Math.sin(a) * 58; B.line(R, [[x, y], [x * 0.55, (y - 392) / 2 - 20], [x * 0.12, -396]]); }
        B.draw(c, hd, hl, 0.35, 0.35, 1.1, 1.4);
        blob(c, -22, -372, 34, 10, WHITE, 0.14, -0.3);
      });
    } else if (st === 'long' || st === 'bob') {
      const bob = st === 'bob';
      if (!bob) [-1, 1].forEach((s) => { // mechones que caen por delante de los hombros
        const lock = () => {
          c.beginPath(); c.moveTo(s * 76, -286); c.bezierCurveTo(s * 74, -262, s * 68, -232, s * 58, -208);
          c.bezierCurveTo(s * 44, -180, s * 50, -146, s * 74, -112); c.bezierCurveTo(s * 86, -94, s * 94, -74, s * 100, -56);
          c.bezierCurveTo(s * 112, -78, s * 120, -100, s * 120, -120); c.bezierCurveTo(s * 114, -180, s * 106, -240, s * 100, -290); c.closePath();
        };
        withShadow(c, () => { lock(); c.fillStyle = A.lg(c, s * 50, 0, s * 120, 0, [[0, hd], [0.4, hair], [0.7, mixC(hair, WHITE, 0.08)], [1, hd]]); c.fill(); });
        clipped(c, lock, () => {
          const B = brush();
          for (let i = 0; i < 26; i++) { const u = R(); B.line(R, [[s * (76 + u * 24), -290], [s * (62 + u * 30), -200], [s * (66 + u * 40), -130], [s * (80 + u * 22), -60]]); }
          B.draw(c, hd, hl, 0.3, 0.3, 1.2, 1.9);
        });
      });
      const path = bob ? () => {
        c.beginPath(); c.moveTo(-64, -194); c.bezierCurveTo(-74, -226, -76, -268, -66, -314);
        for (let k = 0; k < 8; k++) { const xa = -66 + (k + 1) * 16.5; c.quadraticCurveTo(xa - 8, -306 - (k % 2) * 3, xa, -316 + (k % 3) * 1.5); } // flequillo desigual
        c.bezierCurveTo(76, -268, 74, -226, 64, -194); c.lineTo(106, -188);
        c.bezierCurveTo(110, -250, 106, -350, 70, -390); c.bezierCurveTo(40, -408, -40, -408, -70, -390);
        c.bezierCurveTo(-106, -350, -110, -250, -106, -188); c.closePath();
      } : () => {
        c.beginPath(); c.moveTo(-100, -282); c.bezierCurveTo(-106, -362, -64, -406, 0, -406); c.bezierCurveTo(64, -406, 106, -362, 100, -282);
        c.lineTo(76, -284); c.bezierCurveTo(70, -312, 40, -338, -10, -358); c.bezierCurveTo(-36, -352, -64, -330, -76, -284); c.closePath(); // raya a un lado
      };
      withShadow(c, () => { path(); c.fillStyle = fillH(-90, -406, 90, -260); c.fill(); });
      clipped(c, path, () => {
        const B = brush();
        if (bob) {
          for (let i = 0; i < 60; i++) { const xs = (R() - 0.5) * 120, s = xs < 0 ? -1 : 1; B.line(R, [[xs * 0.4, -398], [xs * 1.5, -330], [s * (70 + R() * 36), -190]]); }
          for (let i = 0; i < 30; i++) { const xs = -64 + R() * 128; B.line(R, [[xs * 0.4, -396], [xs * 0.9, -350], [xs, -310]]); }
          B.draw(c, hd, hl, 0.3, 0.3, 1.2, 1.9);
        } else {
          for (let i = 0; i < 64; i++) { // desde la raya hacia los dos lados
            const s = i % 3 ? 1 : -1, u = R(), x0 = -12 + (R() - 0.5) * 6;
            B.line(R, s > 0 ? [[x0, -372], [20 + u * 60, -390 + u * 40], [60 + u * 44, -300 + u * 10]] : [[x0, -372], [-30 - u * 40, -386 + u * 30], [-80 - u * 24, -296 + u * 10]]);
          }
          B.draw(c, hd, hl, 0.32, 0.32, 1.2, 1.9);
          curve(c, [[-12, -404], [-12, -386], [-11, -366]], L.skin, 0.4, 1.4); // la raya
        }
        blob(c, -30, -384, 42, 12, WHITE, 0.15, -0.25);
      });
    } else if (st === 'curly') {
      const pts = [];
      for (let i = 0; i < 30; i++) { const a = Math.PI + (i / 29) * Math.PI, r = 76 + R() * 12; pts.push([Math.cos(a) * r * 1.05, -312 + Math.sin(a) * r * 0.98, 15 + R() * 8]); }
      for (let i = 0; i < 14; i++) pts.push([-62 + R() * 124, -372 + R() * 30, 15 + R() * 7]);
      for (let i = 0; i < 9; i++) pts.push([-56 + i * 14 + R() * 4, -336 - R() * 8, 10 + R() * 4]); // rizos sobre la frente
      [-1, 1].forEach((s) => { pts.push([s * (g.w + 2), -302, 13 + R() * 3]); pts.push([s * (g.w - 2), -288, 11 + R() * 3]); });
      if (L.fem) [-1, 1].forEach((s) => { for (let k = 0; k < 5; k++) pts.push([s * (g.w + 4 + R() * 14), -300 + k * 18, 14 + R() * 5]); });
      curlMass(c, pts, hair, hd, hl, R, true);
    }
  }
  function glasses(c, L, g, under, R) {
    const round = !L.old && R() < 0.5, col = ['#1d1d20', '#5b3420', '#2a3550'][Math.floor(R() * 3)], ox = round ? 51 : 56;
    const lens = (s) => { const x = s * 32, y = -277; if (round) A.circle(c, x, y, 19); else A.rr(c, x - 24, y - 16, 48, 32, 9); };
    c.save(); c.translate(2, 7); c.strokeStyle = 'rgba(40,20,10,.16)'; c.lineWidth = 4; [-1, 1].forEach((s) => { lens(s); c.stroke(); }); c.restore(); // sombra en la piel
    [-1, 1].forEach((s) => {
      lens(s); c.fillStyle = 'rgba(200,220,245,.1)'; c.fill();
      clipped(c, () => lens(s), () => { // reflejos del cristal
        const x = s * 32;
        c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.moveTo(x - 30, -266); c.lineTo(x - 8, -300); c.lineTo(x + 2, -300); c.lineTo(x - 20, -266); c.fill();
        c.fillStyle = 'rgba(255,255,255,.1)'; c.beginPath(); c.moveTo(x - 14, -262); c.lineTo(x + 8, -296); c.lineTo(x + 12, -296); c.lineTo(x - 10, -262); c.fill();
      });
    });
    c.strokeStyle = col; c.lineWidth = round ? 2.8 : 3.6; [-1, 1].forEach((s) => { lens(s); c.stroke(); });
    c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 1; c.beginPath();
    [-1, 1].forEach((s) => { if (round) c.arc(s * 32, -277, 19.6, Math.PI * 1.15, Math.PI * 1.55); else { c.moveTo(s * 32 - 16, -292.6); c.lineTo(s * 32 + 16, -292.6); } });
    c.stroke();
    const arm = under ? g.w - 2 : g.w + 4;
    c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.moveTo(-8, -284); c.quadraticCurveTo(0, -291, 8, -284);
    c.moveTo(-ox, -284); c.lineTo(-arm, -287); c.moveTo(ox, -284); c.lineTo(arm, -287); c.stroke();
  }
  A.person = function (c, L, mood) {
    const g = faceGeo(L), skin = L.skin, lum = lumOf(skin), sd = mixC(skin, INK, 0.3), sl = mixC(skin, '#fff6ec', 0.2), hiA = 0.1 + (1 - lum) * 0.18;
    const hair = L.hairC, hd = mixC(hair, BLACK, 0.42), hl = mixC(hair, '#f4e6d0', lumOf(hair) < 0.2 ? 0.2 : 0.3);
    const seed = [skin, hair, L.hair, L.beard, L.shirt, L.eye, L.top, L.fem, L.old].join('|'), R = (k) => G.rng(G.hash(seed + k));
    const under = L.hair === 'long' || L.hair === 'bob' || (L.hair === 'curly' && L.fem); // pelo que tapa las orejas
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    backHair(c, L, g, hair, hd, hl, R('back'));
    if (L.top === 'hoodie') hoodBack(c, L.shirt); else if (L.top === 'shirt') collarBack(c, L.shirt);
    neck(c, L, skin, sd);
    torso(c, L);
    clothesFront(c, L, skin, R('ropa'));
    if (!under) { ear(c, -1, g, skin, sd); ear(c, 1, g, skin, sd); }
    face(c, L, g, mood, skin, sd, sl, hiA, lum);
    if (L.beard) beard(c, L, g, hair, hd, hl, R('barba'));
    [-1, 1].forEach((s) => { eye(c, s, L, mood); brow(c, s, L, mood, hair); });
    nose(c, L, mood);
    mouth(c, L, mood, skin);
    if (L.beard === 'full') mustache(c, mood, hair, hd, hl, R('bigote'));
    frontHair(c, L, g, hair, hd, hl, R('pelo'));
    if (L.glasses) glasses(c, L, g, under, R('gafas'));
    c.restore();
  };

  /* ---------- escenas ---------- */
  A.shopScene = function (c, W, H) {
    const cy = H * 0.66; // borde trasero del mostrador
    // pared
    const wall = [['#8f8a84', '#b4ada3', '#9c958b'], ['#8d8b7c', '#bdb89c', '#a39d84'], ['#6f8389', '#9fb4b8', '#84989c'], ['#4d5563', '#7c8696', '#5f6877'], ['#3b4a52', '#6f8791', '#4f6570']][A.shopLevel || 0];
    c.fillStyle = A.lg(c, 0, 0, 0, cy, [[0, wall[0]], [0.5, wall[1]], [1, wall[2]]]); c.fillRect(0, 0, W, cy);
    // escaparate / puerta (izquierda)
    const dw = W * 0.34, dx = W * 0.03, dy = H * 0.1, dh = cy - dy;
    c.fillStyle = '#2b2d31'; c.fillRect(dx - 6, dy - 6, dw + 12, dh + 6);
    // la calle cambia con la hora del día (A.shopSky.ph: 0 mañana … 3 anochecer) y con el tiempo que hace (wx: 'rain' | 'heat')
    const sky = A.shopSky || {}, hr = sky.ph == null ? 1 : sky.ph, wx = sky.wx || '';
    const SKY = wx === 'rain' ? ['#8c98a4', '#74818e', '#5b6772'] : wx === 'heat' ? ['#fff3cf', '#fbe3a6', '#f0c98a']
      : [['#cfe6fa', '#b7d6ee', '#a4c4dc'], ['#dff0fb', '#bcd9ec', '#93b3c9'], ['#ffe3b0', '#f7c98c', '#d9a57c'], ['#5a4a86', '#b0607a', '#f0915a']][hr];
    const night = hr === 3 && wx !== 'heat';
    c.save(); c.beginPath(); c.rect(dx, dy, dw, dh); c.clip();
    c.fillStyle = A.lg(c, dx, dy, dx, dy + dh, [[0, SKY[0]], [0.5, SKY[1]], [1, SKY[2]]]); c.fillRect(dx, dy, dw, dh);
    if (wx === 'heat') { c.fillStyle = A.rg(c, dx + dw * 0.3, dy + dh * 0.12, 4, dw * 0.55, [[0, 'rgba(255,255,255,.95)'], [0.25, 'rgba(255,240,190,.6)'], [1, 'rgba(255,230,160,0)']]); c.fillRect(dx, dy, dw, dh); }
    else if (hr === 2) { c.fillStyle = A.rg(c, dx + dw * 0.2, dy + dh * 0.3, 4, dw * 0.6, [[0, 'rgba(255,245,210,.9)'], [0.3, 'rgba(255,210,140,.45)'], [1, 'rgba(255,200,120,0)']]); c.fillRect(dx, dy, dw, dh); }
    // calle desenfocada: edificios, y de noche sus ventanas encendidas
    const rnd = G.rng(42), dim = night ? 0.42 : wx === 'rain' ? 0.72 : 1;
    for (let i = 0; i < 9; i++) {
      const r0 = Math.round((90 + rnd() * 80) * dim), g0 = Math.round((100 + rnd() * 70) * dim), b0 = Math.round((110 + rnd() * 60) * (night ? 0.6 : dim));
      c.fillStyle = 'rgba(' + r0 + ',' + g0 + ',' + b0 + ',' + (night ? 0.7 : 0.35) + ')';
      const bw = dw * (0.12 + rnd() * 0.2), bx = dx + rnd() * (dw - bw), by = dy + dh * (0.25 + rnd() * 0.3); c.fillRect(bx, by, bw, dh);
      if (night) { c.fillStyle = 'rgba(255,214,130,.75)'; for (let q = 0; q < 7; q++) { const wxx = bx + 3 + rnd() * (bw - 8), wyy = by + 5 + rnd() * dh * 0.42; c.fillRect(wxx, wyy, 3, 4); } }
    }
    c.fillStyle = night ? 'rgba(30,32,44,.75)' : 'rgba(80,90,95,.5)'; c.fillRect(dx, dy + dh * 0.78, dw, dh * 0.22);
    if (night) { // farola
      c.fillStyle = A.rg(c, dx + dw * 0.3, dy + dh * 0.5, 2, dw * 0.4, [[0, 'rgba(255,220,150,.85)'], [0.2, 'rgba(255,200,120,.35)'], [1, 'rgba(255,200,120,0)']]); c.fillRect(dx, dy, dw, dh);
      c.fillStyle = '#20222a'; c.fillRect(dx + dw * 0.295, dy + dh * 0.5, 3, dh * 0.5);
    }
    if (wx === 'rain') { // gotas en el cristal y charcos que reflejan
      const r3 = G.rng(7); c.fillStyle = 'rgba(235,245,255,.5)';
      for (let i = 0; i < 46; i++) { const gx = dx + r3() * dw, gy = dy + r3() * dh, gr = 1 + r3() * 2.2; c.beginPath(); c.ellipse(gx, gy, gr * 0.8, gr * 1.25, 0, 0, TAU); c.fill(); }
      c.fillStyle = 'rgba(200,215,230,.22)'; c.fillRect(dx, dy + dh * 0.86, dw, dh * 0.03);
    }
    c.fillStyle = A.lg(c, dx, dy, dx + dw, dy + dh, [[0, 'rgba(255,255,255,' + (night ? 0.2 : 0.55) + ')'], [0.35, 'rgba(255,255,255,0)'], [0.6, 'rgba(255,255,255,' + (night ? 0.07 : 0.18) + ')'], [1, 'rgba(255,255,255,0)']]);
    c.fillRect(dx, dy, dw, dh); c.restore();
    c.fillStyle = '#2b2d31'; c.fillRect(dx + dw * 0.56, dy, 7, dh); c.fillRect(dx, dy + dh * 0.16, dw, 6);
    // tirador
    c.fillStyle = '#c9ccd1'; A.rr(c, dx + dw * 0.48, dy + dh * 0.5, 6, dh * 0.2, 3); c.fill();
    // cartel colgado
    c.strokeStyle = '#333'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(dx + dw * 0.72, dy + dh * 0.16); c.lineTo(dx + dw * 0.78, dy + dh * 0.3); c.lineTo(dx + dw * 0.84, dy + dh * 0.16); c.stroke();
    c.fillStyle = '#d7362c'; A.rr(c, dx + dw * 0.64, dy + dh * 0.3, dw * 0.28, dh * 0.1, 4); c.fill();
    c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(dx + dw * 0.68, dy + dh * 0.34, dw * 0.2, dh * 0.02);
    // rótulo luminoso
    const sx = W * 0.4, sw = W * 0.57, sy = H * 0.085, sh = H * 0.062;
    c.save(); A.shadow(c, 26, 0, 'rgba(255,190,90,.55)');
    c.fillStyle = '#1b1c20'; A.rr(c, sx, sy, sw, sh, 8); c.fill(); c.restore();
    c.font = '800 ' + Math.round(sh * 0.5) + 'px ui-rounded, system-ui, -apple-system, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.save(); A.shadow(c, 12, 0, 'rgba(255,170,60,.95)'); c.fillStyle = '#ffd98a'; c.fillText('FIX IT NOW', sx + sw / 2, sy + sh * 0.52); c.restore();
    // panel perforado con herramientas
    const px = W * 0.4, py = H * 0.17, pw = W * 0.26, ph = H * 0.3;
    c.save(); A.shadow(c, 10, 4, 'rgba(0,0,0,.35)'); c.fillStyle = A.lg(c, px, py, px + pw, py + ph, [[0, '#c9ac82'], [1, '#a98a62']]); A.rr(c, px, py, pw, ph, 4); c.fill(); c.restore();
    c.fillStyle = 'rgba(60,40,20,.45)';
    for (let yy = py + 8; yy < py + ph - 4; yy += 11) for (let xx = px + 8; xx < px + pw - 4; xx += 11) { A.circle(c, xx, yy, 1.3); c.fill(); }
    const tool = (x, y, col, len, wd) => {
      c.save(); A.shadow(c, 4, 3, 'rgba(0,0,0,.4)');
      c.fillStyle = '#c4c8ce'; c.fillRect(x - wd * 0.14, y, wd * 0.28, len * 0.55);
      c.fillStyle = A.lg(c, x - wd / 2, 0, x + wd / 2, 0, [[0, A.shade(col, 0.25)], [1, A.shade(col, -0.3)]]); A.rr(c, x - wd / 2, y + len * 0.5, wd, len * 0.5, wd * 0.4); c.fill(); c.restore();
    };
    const tc = ['#d63a2f', '#2d7dd2', '#e9a81c', '#2ea45b', '#d63a2f', '#555b66'];
    for (let i = 0; i < 6; i++) tool(px + pw * (0.12 + i * 0.15), py + ph * 0.1, tc[i], ph * (0.32 + (i % 3) * 0.05), pw * 0.085);
    // alicates y cinta
    c.save(); A.shadow(c, 4, 3, 'rgba(0,0,0,.4)');
    c.strokeStyle = '#d63a2f'; c.lineWidth = pw * 0.05; c.lineCap = 'round';
    c.beginPath(); c.moveTo(px + pw * 0.22, py + ph * 0.62); c.lineTo(px + pw * 0.16, py + ph * 0.9); c.moveTo(px + pw * 0.26, py + ph * 0.62); c.lineTo(px + pw * 0.33, py + ph * 0.9); c.stroke();
    c.strokeStyle = '#8b9099'; c.beginPath(); c.moveTo(px + pw * 0.24, py + ph * 0.56); c.lineTo(px + pw * 0.24, py + ph * 0.64); c.stroke();
    c.strokeStyle = '#d9a23a'; c.lineWidth = pw * 0.06; A.circle(c, px + pw * 0.62, py + ph * 0.76, pw * 0.11); c.stroke();
    c.strokeStyle = '#2b2b2b'; c.lineWidth = pw * 0.05; A.circle(c, px + pw * 0.86, py + ph * 0.78, pw * 0.07); c.stroke();
    c.restore();
    // estanterías (derecha)
    const ex = W * 0.69, ew = W * 0.29;
    for (let s = 0; s < 3; s++) {
      const ey = H * (0.19 + s * 0.135), eh = H * 0.115;
      c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(ex, ey, ew, eh);
      let bx = ex + 4;
      const r2 = G.rng(100 + s), fill = A.shopFill == null ? 1 : s === 0 ? 1 : G.clamp(A.shopFill * 2 - (2 - s), 0, 1); // se llena primero la de abajo
      while (bx < ex + 4 + (ew - 24) * fill) {
        const bw = ew * (0.16 + r2() * 0.2), bh = eh * (0.5 + r2() * 0.42);
        const cols = ['#f1ede4', '#3a5f8f', '#c8452f', '#2f2f33', '#e0b040', '#4d8a5a', '#8a8f98'];
        const col = cols[Math.floor(r2() * cols.length)];
        c.fillStyle = A.lg(c, bx, 0, bx + bw, 0, [[0, A.shade(col, 0.1)], [1, A.shade(col, -0.22)]]);
        c.fillRect(bx, ey + eh - bh, Math.min(bw, ex + ew - bx - 3), bh);
        c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(bx + 4, ey + eh - bh + 5, Math.min(bw, ex + ew - bx - 3) * 0.5, 3);
        c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(bx + 4, ey + eh - bh + 11, Math.min(bw, ex + ew - bx - 3) * 0.3, 2);
        bx += bw + 3;
      }
      c.save(); A.shadow(c, 6, 4, 'rgba(0,0,0,.4)'); c.fillStyle = A.lg(c, 0, ey + eh, 0, ey + eh + 8, [[0, '#8a6a48'], [1, '#5e452c']]); c.fillRect(ex - 4, ey + eh, ew + 8, 8); c.restore();
    }
    // luz cálida de techo
    // decoración comprada (lo que se mueve —luces, peces— lo pinta A.decorLife en cada fotograma)
    const deco = A.shopDecor || [];
    if (deco.includes('plant')) {
      const px0 = dx + dw * 0.26, py0 = dy + dh * 0.2, pr = dw * 0.085;
      c.strokeStyle = '#3a2f25'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(px0 - pr, py0); c.lineTo(px0, dy + 2); c.lineTo(px0 + pr, py0); c.stroke();
      const lr = G.rng(5); for (let i = 0; i < 16; i++) { const a = lr() * Math.PI, d = pr * (0.4 + lr() * 2.4), lx = px0 + Math.cos(a) * pr * 1.25 * (lr() < 0.5 ? 1 : -1) * lr(), ly = py0 + d; c.strokeStyle = '#2f6b3a'; c.lineWidth = 1; c.beginPath(); c.moveTo(px0, py0); c.quadraticCurveTo(lx, py0 + d * 0.3, lx, ly); c.stroke(); c.fillStyle = i % 3 ? '#3f9a52' : '#67b66f'; c.beginPath(); c.ellipse(lx, ly, pr * 0.34, pr * 0.2, a, 0, TAU); c.fill(); }
      c.save(); A.shadow(c, 5, 3, 'rgba(0,0,0,.35)'); c.fillStyle = A.lg(c, px0 - pr, 0, px0 + pr, 0, [[0, '#d9825a'], [1, '#9a4f30']]); c.beginPath(); c.moveTo(px0 - pr, py0 - pr * 0.2); c.lineTo(px0 + pr, py0 - pr * 0.2); c.lineTo(px0 + pr * 0.7, py0 + pr * 0.9); c.lineTo(px0 - pr * 0.7, py0 + pr * 0.9); c.closePath(); c.fill(); c.restore();
      c.fillStyle = '#3f9a52'; for (let i = 0; i < 7; i++) { c.beginPath(); c.ellipse(px0 + (i - 3) * pr * 0.3, py0 - pr * 0.45 - (i % 2) * pr * 0.25, pr * 0.36, pr * 0.22, (i - 3) * 0.3, 0, TAU); c.fill(); }
    }
    if (deco.includes('lights')) { c.strokeStyle = '#22242a'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(dx - 4, dy - 2); c.quadraticCurveTo(dx + dw / 2, dy + dh * 0.085, dx + dw + 4, dy - 2); c.stroke(); }
    if (deco.includes('trophy')) {
      const tx = ex + ew * 0.86, ty = H * 0.19 + H * 0.115, th = H * 0.115 * 0.62, gold = A.lg(c, tx - th * 0.3, 0, tx + th * 0.3, 0, [[0, '#fff0a8'], [0.5, '#f0b93a'], [1, '#a8741a']]);
      c.save(); A.shadow(c, 6, 3, 'rgba(0,0,0,.45)'); c.fillStyle = '#2b2118'; A.rr(c, tx - th * 0.26, ty - th * 0.16, th * 0.52, th * 0.16, 2); c.fill();
      c.fillStyle = gold; c.fillRect(tx - th * 0.05, ty - th * 0.42, th * 0.1, th * 0.28);
      c.beginPath(); c.moveTo(tx - th * 0.3, ty - th); c.lineTo(tx + th * 0.3, ty - th); c.quadraticCurveTo(tx + th * 0.28, ty - th * 0.45, tx, ty - th * 0.4); c.quadraticCurveTo(tx - th * 0.28, ty - th * 0.45, tx - th * 0.3, ty - th); c.fill(); c.restore();
      c.strokeStyle = '#f0b93a'; c.lineWidth = th * 0.06; A.circle(c, tx - th * 0.34, ty - th * 0.8, th * 0.12); c.stroke(); A.circle(c, tx + th * 0.34, ty - th * 0.8, th * 0.12); c.stroke();
    }
    if (deco.includes('fish')) {
      const q = A.fishTank(W, H);
      c.save(); A.shadow(c, 8, 4, 'rgba(0,0,0,.45)'); c.fillStyle = A.lg(c, 0, q.y, 0, q.y + q.h, [[0, '#7fd4e8'], [1, '#1f6f9a']]); A.rr(c, q.x, q.y, q.w, q.h, 3); c.fill(); c.restore();
      c.fillStyle = '#d9c48f'; c.fillRect(q.x, q.y + q.h * 0.84, q.w, q.h * 0.16);
      c.strokeStyle = '#2e8f4e'; c.lineWidth = 1.6; for (let i = 0; i < 4; i++) { const wx0 = q.x + q.w * (0.12 + i * 0.07); c.beginPath(); c.moveTo(wx0, q.y + q.h * 0.86); c.quadraticCurveTo(wx0 + (i % 2 ? 4 : -4), q.y + q.h * 0.6, wx0 + (i % 2 ? -2 : 3), q.y + q.h * (0.36 + i * 0.05)); c.stroke(); }
      c.fillStyle = '#22252b'; c.fillRect(q.x - 1, q.y - 3, q.w + 2, 4);
    }
    const TINT = wx === 'rain' ? 'rgba(50,70,95,.2)' : wx === 'heat' ? 'rgba(255,214,140,.13)' : ['rgba(170,205,255,.07)', '', 'rgba(255,184,104,.12)', 'rgba(28,24,60,.34)'][hr];
    if (TINT) { c.fillStyle = TINT; c.fillRect(0, 0, W, cy); }
    if (!night && wx !== 'rain' && hr !== 1) { // el sol entra por el escaparate y dibuja un rombo de luz en la pared
      c.save(); c.globalAlpha = wx === 'heat' ? 0.2 : 0.13; c.fillStyle = hr === 0 ? '#eaf4ff' : '#ffd9a0';
      c.beginPath(); c.moveTo(dx + dw + 8, dy + dh * 0.2); c.lineTo(dx + dw + W * 0.2, dy + dh * 0.36); c.lineTo(dx + dw + W * 0.2, cy); c.lineTo(dx + dw + 8, cy); c.closePath(); c.fill(); c.restore();
    }
    c.fillStyle = A.rg(c, W * 0.55, -H * 0.05, 10, H * 0.75, [[0, 'rgba(255,225,170,' + (night ? 0.5 : 0.34) + ')'], [1, 'rgba(255,225,170,0)']]); c.fillRect(0, 0, W, cy);
    c.fillStyle = A.lg(c, 0, cy - H * 0.12, 0, cy, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.28)']]); c.fillRect(0, cy - H * 0.12, W, H * 0.12);
  };
  A.fishTank = (W, H) => { const ex = W * 0.69, ew = W * 0.29, eh = H * 0.115, ey = H * 0.325; return { x: ex + ew * 0.5, y: ey + eh * 0.16, w: ew * 0.46, h: eh * 0.84 }; };
  // decoración que se mueve: la guirnalda parpadea y los peces nadan
  A.decorLife = function (c, W, H, t, deco, night) {
    if (deco.includes('lights')) {
      const w = A.shopWindow(W, H), cols = ['#ff6b5e', '#ffd166', '#6fd08c', '#6fb7ff', '#d58cff'];
      for (let i = 0; i < 9; i++) {
        const u = (i + 0.5) / 9, x = w.x - 4 + u * (w.w + 8), y = w.y - 2 + 2 * u * (1 - u) * w.h * 0.17 + 4, on = 0.55 + 0.45 * Math.sin(t / 380 + i * 1.9);
        c.fillStyle = A.rg(c, x, y, 0, night ? 13 : 8, [[0, cols[i % 5]], [0.25, cols[i % 5]], [1, 'rgba(0,0,0,0)']]); c.globalAlpha = (night ? 0.95 : 0.75) * on; A.circle(c, x, y, night ? 13 : 8); c.fill(); c.globalAlpha = 1;
        c.fillStyle = cols[i % 5]; A.circle(c, x, y, 2.6); c.fill();
      }
    }
    if (deco.includes('fish')) {
      const q = A.fishTank(W, H); c.save(); c.beginPath(); c.rect(q.x, q.y, q.w, q.h * 0.84); c.clip();
      [['#ff8a3c', 0, 0.42, 5200], ['#ffd84a', 2.1, 0.62, 6900], ['#ff5d6c', 4, 0.26, 8100]].forEach((f, i) => {
        const u = (t / f[3] + f[1]) % 2, dir = u < 1 ? 1 : -1, k = u < 1 ? u : 2 - u, x = q.x + 6 + k * (q.w - 12), y = q.y + q.h * f[2] + Math.sin(t / 700 + i * 2) * 2.5, L = 5 + i;
        c.fillStyle = f[0]; c.beginPath(); c.ellipse(x, y, L, L * 0.5, 0, 0, TAU); c.fill();
        c.beginPath(); c.moveTo(x - dir * L * 0.8, y); c.lineTo(x - dir * L * 1.7, y - L * 0.55); c.lineTo(x - dir * L * 1.7, y + L * 0.55); c.closePath(); c.fill();
        c.fillStyle = '#111'; A.circle(c, x + dir * L * 0.5, y - L * 0.12, 0.9); c.fill();
      });
      c.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 4; i++) { const by = q.y + q.h * 0.84 - ((t / 22 + i * 37) % (q.h * 0.84)); A.circle(c, q.x + q.w * 0.84 + Math.sin(t / 300 + i) * 2, by, 1.2 + (i % 2) * 0.6); c.fill(); }
      c.restore();
      c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(q.x + 2, q.y + 2, q.w * 0.18, q.h * 0.8);
    }
  };
  // gato de la suerte sobre el mostrador: saluda con la pata
  A.luckyCat = function (c, x, y, h, t) {
    c.save(); c.translate(x, y); const s = h / 60; c.scale(s, s);
    c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(0, 0, 22, 5, 0, 0, TAU); c.fill();
    const body = A.lg(c, -20, 0, 20, 0, [[0, '#ffffff'], [1, '#d9d6cf']]);
    c.fillStyle = body; c.beginPath(); c.ellipse(0, -18, 19, 19, 0, 0, TAU); c.fill();
    c.save(); c.translate(15, -30); c.rotate(-0.35 + Math.sin(t / 420) * 0.45); c.fillStyle = body; A.rr(c, -5, -22, 10, 26, 5); c.fill(); c.fillStyle = '#f3b6b0'; A.circle(c, 0, -17, 2.6); c.fill(); c.restore();
    c.fillStyle = body; A.circle(c, 0, -44, 15); c.fill();
    c.beginPath(); c.moveTo(-14, -50); c.lineTo(-12, -63); c.lineTo(-3, -56); c.closePath(); c.fill(); c.beginPath(); c.moveTo(14, -50); c.lineTo(12, -63); c.lineTo(3, -56); c.closePath(); c.fill();
    c.fillStyle = '#d7362c'; c.fillRect(-12, -32, 24, 4); c.fillStyle = '#f0b93a'; A.circle(c, 0, -27, 4); c.fill(); c.beginPath(); c.ellipse(0, -10, 8, 10, 0, 0, TAU); c.fill();
    c.strokeStyle = '#2b2b2b'; c.lineWidth = 1.5; c.lineCap = 'round'; c.beginPath(); c.arc(-6, -45, 3, Math.PI, 0); c.stroke(); c.beginPath(); c.arc(6, -45, 3, Math.PI, 0); c.stroke();
    c.fillStyle = '#e58a8a'; A.circle(c, 0, -40, 1.6); c.fill();
    c.restore();
  };
  // rectángulo del escaparate (lo usa la capa animada: lluvia y gente que pasa)
  A.shopWindow = (W, H) => { const cy = H * 0.66, dy = H * 0.1; return { x: W * 0.03, y: dy, w: W * 0.34, h: cy - dy }; };
  A.counter = function (c, W, H) {
    const cy = H * 0.66;
    c.save(); A.shadow(c, 30, -6, 'rgba(0,0,0,.5)');
    c.fillStyle = '#5a3d25'; c.fillRect(-10, cy, W + 20, H - cy + 10); c.restore();
    const cv = A.cache('counter:' + Math.round(W) + 'x' + Math.round(H), W, H - cy, (k) => {
      A.wood(k, 0, 0, W, H - cy, '#8a623c', 11);
      // juntas en perspectiva
      k.strokeStyle = 'rgba(40,20,8,.35)'; k.lineWidth = 1.4;
      for (let i = -6; i <= 6; i++) { k.beginPath(); k.moveTo(W / 2 + i * W * 0.11, 0); k.lineTo(W / 2 + i * W * 0.3, H - cy); k.stroke(); }
      k.fillStyle = A.lg(k, 0, 0, 0, H - cy, [[0, 'rgba(255,235,200,.22)'], [0.25, 'rgba(255,235,200,0)'], [1, 'rgba(0,0,0,.35)']]); k.fillRect(0, 0, W, H - cy);
    });
    c.drawImage(cv, 0, cy, W, H - cy);
    c.fillStyle = 'rgba(255,240,210,.5)'; c.fillRect(0, cy, W, 2.5);
    // tapete
    const mw = W * 0.62, mx = (W - mw) / 2, my = cy + (H - cy) * 0.1, mh = (H - cy) * 0.5;
    c.save(); A.shadow(c, 10, 4, 'rgba(0,0,0,.45)');
    c.fillStyle = A.lg(c, 0, my, 0, my + mh, [[0, '#2f4a45'], [1, '#1c302c']]);
    c.beginPath(); c.moveTo(mx + mw * 0.06, my); c.lineTo(mx + mw * 0.94, my); c.lineTo(mx + mw, my + mh); c.lineTo(mx, my + mh); c.closePath(); c.fill(); c.restore();
    c.strokeStyle = 'rgba(255,255,255,.09)'; c.lineWidth = 1;
    for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(mx + mw * 0.06 + (mw * 0.88 * i) / 8, my); c.lineTo(mx + (mw * i) / 8, my + mh); c.stroke(); }
    for (let i = 1; i < 4; i++) { const t = i / 4, yy = my + mh * t; c.beginPath(); c.moveTo(mx + mw * 0.06 * (1 - t), yy); c.lineTo(mx + mw - mw * 0.06 * (1 - t), yy); c.stroke(); }
    // timbre
    const bx = W * 0.1, by = cy + (H - cy) * 0.3, br = W * 0.045;
    c.save(); A.shadow(c, 8, 4, 'rgba(0,0,0,.5)'); c.fillStyle = '#26282c'; c.beginPath(); c.ellipse(bx, by + br * 0.5, br * 1.2, br * 0.4, 0, 0, TAU); c.fill(); c.restore();
    c.fillStyle = A.rg(c, bx, by, 2, br * 1.1, [[0, '#fff6d8'], [0.4, '#d9b24a'], [1, '#7d5f1c']], bx - br * 0.3, by - br * 0.5);
    c.beginPath(); c.arc(bx, by + br * 0.4, br, Math.PI, 0); c.closePath(); c.fill();
    c.fillStyle = '#8a8f98'; A.rr(c, bx - 3, by - br * 0.85, 6, br * 0.35, 2); c.fill();
    // datáfono
    const tx = W * 0.84, ty = cy + (H - cy) * 0.12, tw = W * 0.1, th = (H - cy) * 0.36;
    c.save(); A.shadow(c, 8, 4, 'rgba(0,0,0,.5)'); c.fillStyle = A.lg(c, tx, ty, tx + tw, ty + th, [[0, '#3c4047'], [1, '#191b1f']]); A.rr(c, tx, ty, tw, th, 6); c.fill(); c.restore();
    c.fillStyle = '#9fd4b0'; A.rr(c, tx + tw * 0.12, ty + th * 0.08, tw * 0.76, th * 0.28, 2); c.fill();
    c.fillStyle = '#6d727b'; for (let r = 0; r < 4; r++) for (let q = 0; q < 3; q++) { A.rr(c, tx + tw * (0.14 + q * 0.26), ty + th * (0.45 + r * 0.125), tw * 0.2, th * 0.085, 1.5); c.fill(); }
  };
  A.bench = function (c, W, H) {
    const cv = A.cache('bench:' + Math.round(W) + 'x' + Math.round(H), W, H, (k) => {
      A.wood(k, 0, 0, W, H, '#6f4b2c', 21);
      // tapete ESD
      const m = Math.max(10, W * 0.03), top = H * 0.085, bot = H * 0.775;
      k.save(); A.shadow(k, 18, 6, 'rgba(0,0,0,.55)');
      k.fillStyle = A.lg(k, 0, top, W, bot, [[0, '#35566b'], [1, '#213a4a']]); A.rr(k, m, top, W - 2 * m, bot - top, 14); k.fill(); k.restore();
      k.save(); A.rr(k, m, top, W - 2 * m, bot - top, 14); k.clip();
      k.strokeStyle = 'rgba(255,255,255,.055)'; k.lineWidth = 1;
      for (let x = m; x < W - m; x += 24) { k.beginPath(); k.moveTo(x + 0.5, top); k.lineTo(x + 0.5, bot); k.stroke(); }
      for (let y = top; y < bot; y += 24) { k.beginPath(); k.moveTo(m, y + 0.5); k.lineTo(W - m, y + 0.5); k.stroke(); }
      k.strokeStyle = 'rgba(255,255,255,.2)';
      for (let x = m + 12; x < W - m - 8; x += 12) { k.beginPath(); k.moveTo(x + 0.5, bot - 3); k.lineTo(x + 0.5, bot - ((x - m) % 60 < 12 ? 14 : 8)); k.stroke(); }
      k.restore();
      // luz de flexo
      k.fillStyle = A.rg(k, W * 0.5, H * 0.4, W * 0.1, Math.max(W, H) * 0.75, [[0, 'rgba(255,240,205,.2)'], [0.5, 'rgba(255,240,205,0)'], [1, 'rgba(0,0,0,.45)']]);
      k.fillRect(0, 0, W, H);
    });
    c.drawImage(cv, 0, 0, W, H);
  };
})();
