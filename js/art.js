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

  /* ---------- personas ---------- */
  function headPath(c) {
    c.beginPath(); c.moveTo(-78, -272);
    c.bezierCurveTo(-82, -342, -52, -376, 0, -376); c.bezierCurveTo(52, -376, 82, -342, 78, -272);
    c.bezierCurveTo(75, -214, 46, -170, 0, -164); c.bezierCurveTo(-46, -170, -75, -214, -78, -272); c.closePath();
  }
  A.person = function (c, L, mood) {
    const skin = L.skin, sd = A.shade(skin, -0.24), sl = A.shade(skin, 0.14), hair = L.hairC, hd = A.shade(hair, -0.3);
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    // pelo trasero
    if (L.hair === 'long' || L.hair === 'bob') {
      const bottom = L.hair === 'long' ? -105 : -190;
      c.fillStyle = A.lg(c, -100, -380, 100, bottom, [[0, hair], [1, hd]]);
      c.beginPath(); c.moveTo(-86, -300); c.bezierCurveTo(-100, -400, 100, -400, 86, -300);
      c.bezierCurveTo(104, -220, 112, bottom + 30, 96, bottom); c.lineTo(-96, bottom); c.bezierCurveTo(-112, bottom + 30, -104, -220, -86, -300); c.fill();
    }
    // torso
    const shirt = L.shirt;
    c.save(); A.shadow(c, 24, 8, 'rgba(0,0,0,.45)');
    c.fillStyle = A.lg(c, -210, -140, 210, 20, [[0, A.shade(shirt, -0.28)], [0.28, shirt], [0.5, A.shade(shirt, 0.12)], [0.72, shirt], [1, A.shade(shirt, -0.32)]]);
    c.beginPath(); c.moveTo(-215, 30); c.bezierCurveTo(-212, -80, -170, -116, -66, -140);
    c.lineTo(66, -140); c.bezierCurveTo(170, -116, 212, -80, 215, 30); c.closePath(); c.fill(); c.restore();
    // pliegues de tela
    c.strokeStyle = 'rgba(0,0,0,.13)'; c.lineWidth = 3;
    [[-150, -90, -120, 20], [150, -90, 120, 20], [-60, -60, -70, 20], [70, -50, 62, 20]].forEach((f) => { c.beginPath(); c.moveTo(f[0], f[1]); c.quadraticCurveTo((f[0] + f[2]) / 2 + 12, (f[1] + f[3]) / 2, f[2], f[3]); c.stroke(); });
    // cuello
    c.fillStyle = A.lg(c, 0, -200, 0, -110, [[0, sd], [0.5, skin], [1, A.shade(skin, -0.1)]]);
    c.beginPath(); c.moveTo(-40, -200); c.lineTo(-46, -138); c.quadraticCurveTo(0, -100, 46, -138); c.lineTo(40, -200); c.closePath(); c.fill();
    if (L.old) { c.strokeStyle = 'rgba(70,35,20,.3)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-30, -172); c.quadraticCurveTo(0, -162, 30, -172); c.moveTo(-34, -152); c.quadraticCurveTo(0, -140, 34, -152); c.moveTo(-12, -196); c.lineTo(-16, -140); c.moveTo(12, -196); c.lineTo(16, -140); c.stroke(); }
    // cuello de la prenda
    if (L.top === 'shirt') {
      c.fillStyle = A.shade(shirt, 0.2);
      c.beginPath(); c.moveTo(-50, -146); c.lineTo(-8, -98); c.lineTo(-64, -112); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(50, -146); c.lineTo(8, -98); c.lineTo(64, -112); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -96); c.lineTo(0, 30); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 3; i++) { A.circle(c, 0, -70 + i * 38, 3.4); c.fill(); }
    } else if (L.top === 'hoodie') {
      c.fillStyle = A.shade(shirt, -0.2);
      c.beginPath(); c.moveTo(-70, -142); c.quadraticCurveTo(0, -60, 70, -142); c.quadraticCurveTo(0, -96, -70, -142); c.fill();
      c.strokeStyle = '#eee'; c.lineWidth = 3; c.beginPath(); c.moveTo(-18, -100); c.lineTo(-22, -30); c.moveTo(18, -100); c.lineTo(22, -34); c.stroke();
    } else {
      c.strokeStyle = A.shade(shirt, -0.3); c.lineWidth = 9;
      c.beginPath(); c.moveTo(-52, -142); c.quadraticCurveTo(0, -92, 52, -142); c.stroke();
    }
    // orejas
    c.fillStyle = A.lg(c, -92, -280, -70, -250, [[0, skin], [1, sd]]);
    c.beginPath(); c.ellipse(-80, -264, 12, 22, 0.1, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(80, -264, 12, 22, -0.1, 0, TAU); c.fill();
    // cabeza
    headPath(c);
    c.fillStyle = A.rg(c, 0, -270, 12, 135, [[0, sl], [0.55, skin], [1, sd]], -22, -305); c.fill();
    c.save(); headPath(c); c.clip();
    // barba
    if (L.beard) {
      c.fillStyle = L.beard === 'full' ? hair : 'rgba(40,30,25,.22)'; c.globalAlpha = L.beard === 'full' ? 0.92 : 1;
      c.beginPath(); c.moveTo(-90, -262); c.quadraticCurveTo(-66, -236, -44, -226); c.quadraticCurveTo(0, -238, 44, -226);
      c.quadraticCurveTo(66, -236, 90, -262); c.lineTo(90, -150); c.lineTo(-90, -150); c.closePath(); c.fill(); c.globalAlpha = 1;
    }
    // sombra de cuencas y mejillas
    c.fillStyle = A.rg(c, -32, -278, 2, 30, [[0, 'rgba(60,30,20,.2)'], [1, 'rgba(60,30,20,0)']]); A.circle(c, -32, -278, 30); c.fill();
    c.fillStyle = A.rg(c, 32, -278, 2, 30, [[0, 'rgba(60,30,20,.2)'], [1, 'rgba(60,30,20,0)']]); A.circle(c, 32, -278, 30); c.fill();
    c.fillStyle = A.rg(c, -44, -232, 2, 26, [[0, 'rgba(210,90,80,.2)'], [1, 'rgba(210,90,80,0)']]); A.circle(c, -44, -232, 26); c.fill();
    c.fillStyle = A.rg(c, 44, -232, 2, 26, [[0, 'rgba(210,90,80,.2)'], [1, 'rgba(210,90,80,0)']]); A.circle(c, 44, -232, 26); c.fill();
    if (L.old) {
      // mejillas caídas, papada y ojeras
      c.fillStyle = 'rgba(60,30,20,.14)';
      [-1, 1].forEach((k) => { c.beginPath(); c.ellipse(k * 60, -196, 22, 34, k * 0.25, 0, TAU); c.fill(); c.beginPath(); c.ellipse(k * 32, -258, 20, 9, 0, 0, TAU); c.fill(); });
      c.fillStyle = 'rgba(60,30,20,.12)'; c.beginPath(); c.ellipse(0, -158, 46, 12, 0, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(70,35,20,.42)'; c.lineWidth = 2.2; c.beginPath();
      c.moveTo(-17, -250); c.quadraticCurveTo(-40, -228, -35, -194); c.moveTo(17, -250); c.quadraticCurveTo(40, -228, 35, -194);   // surcos nasolabiales
      c.moveTo(-29, -197); c.quadraticCurveTo(-34, -184, -29, -170); c.moveTo(29, -197); c.quadraticCurveTo(34, -184, 29, -170);     // comisuras
      c.moveTo(-46, -336); c.quadraticCurveTo(0, -345, 46, -336); c.moveTo(-42, -323); c.quadraticCurveTo(0, -331, 42, -323); c.moveTo(-34, -311); c.quadraticCurveTo(0, -317, 34, -311); // frente
      c.moveTo(-5, -302); c.lineTo(-4, -289); c.moveTo(5, -302); c.lineTo(4, -289);                                                   // entrecejo
      c.stroke();
      c.lineWidth = 1.5; c.strokeStyle = 'rgba(70,35,20,.36)'; c.beginPath();
      [-1, 1].forEach((k) => {
        c.moveTo(k * 51, -281); c.lineTo(k * 65, -288); c.moveTo(k * 52, -275); c.lineTo(k * 67, -275); c.moveTo(k * 51, -269); c.lineTo(k * 64, -262); // patas de gallo
        c.moveTo(k * 17, -263); c.quadraticCurveTo(k * 32, -251, k * 48, -263); c.moveTo(k * 20, -256); c.quadraticCurveTo(k * 33, -246, k * 45, -256);  // bolsas
        c.moveTo(k * 46, -214); c.quadraticCurveTo(k * 54, -204, k * 50, -190);
      });
      c.stroke();
      c.fillStyle = 'rgba(110,60,30,.24)'; [[-58, -304, 5], [54, -322, 4], [66, -238, 4.5], [-46, -338, 3], [-66, -226, 3.5]].forEach((m) => { A.circle(c, m[0], m[1], m[2]); c.fill(); });
    }
    c.restore();
    // ojos
    const browIn = mood === 'angry' ? 7 : mood === 'happy' ? -3 : 0;
    [-1, 1].forEach((s) => {
      const ex = s * 32, ey = -276;
      c.fillStyle = '#f5f2ec'; c.beginPath(); c.ellipse(ex, ey, 15, mood === 'happy' ? 6.5 : 8, 0, 0, TAU); c.fill();
      c.save(); c.beginPath(); c.ellipse(ex, ey, 15, mood === 'happy' ? 6.5 : 8, 0, 0, TAU); c.clip();
      c.fillStyle = A.rg(c, ex, ey, 1, 8, [[0, A.shade(L.eye, 0.25)], [1, A.shade(L.eye, -0.35)]]); A.circle(c, ex, ey, 7.8); c.fill();
      c.fillStyle = '#0c0a0a'; A.circle(c, ex, ey, 3.3); c.fill();
      c.fillStyle = 'rgba(255,255,255,.9)'; A.circle(c, ex - 2.6, ey - 2.8, 1.7); c.fill();
      c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(ex - 16, ey - 9, 32, 4);
      if (L.old) { c.fillStyle = A.shade(skin, -0.12); c.beginPath(); c.ellipse(ex - s * 3, ey - 9, 19, 6.5, s * 0.12, 0, TAU); c.fill(); } // párpado caído
      c.restore();
      c.strokeStyle = 'rgba(40,22,16,.85)'; c.lineWidth = 2.4;
      c.beginPath(); c.moveTo(ex - 16, ey + 1); c.quadraticCurveTo(ex, ey - 12, ex + 16, ey + 1); c.stroke();
      c.strokeStyle = 'rgba(90,50,35,.35)'; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(ex - 14, ey + 4); c.quadraticCurveTo(ex, ey + 10, ex + 14, ey + 4); c.stroke();
      // ceja
      c.strokeStyle = L.old ? A.shade(hair, -0.12) : hd; c.lineWidth = L.fem ? 4 : L.old ? 7.5 : 6;
      c.beginPath(); c.moveTo(ex - s * 17, ey - 19 + browIn); c.quadraticCurveTo(ex + s * 2, ey - 27, ex + s * 19, ey - 20 - browIn * 0.3); c.stroke();
    });
    // nariz
    c.strokeStyle = 'rgba(90,45,30,.35)'; c.lineWidth = 2.2;
    c.beginPath(); c.moveTo(7, -270); c.quadraticCurveTo(15, -244, 12, -234); c.quadraticCurveTo(4, -226, -8, -231); c.stroke();
    c.fillStyle = 'rgba(60,25,15,.4)'; c.beginPath(); c.ellipse(-7, -231, 4, 2.2, 0.3, 0, TAU); c.fill(); c.beginPath(); c.ellipse(9, -231, 4, 2.2, -0.3, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.ellipse(1, -244, 4, 10, 0, 0, TAU); c.fill();
    // boca
    const my = -205, curve = mood === 'happy' ? 10 : mood === 'angry' ? -6 : 2;
    const lip = L.fem ? '#b8545a' : A.shade(skin, -0.38);
    c.fillStyle = lip;
    c.beginPath(); c.moveTo(-24, my - curve * 0.4); c.quadraticCurveTo(-10, my - 7, 0, my - 3); c.quadraticCurveTo(10, my - 7, 24, my - curve * 0.4);
    c.quadraticCurveTo(0, my + curve, -24, my - curve * 0.4); c.fill();
    c.fillStyle = L.fem ? '#cf6b6f' : A.shade(skin, -0.2);
    c.beginPath(); c.moveTo(-22, my - curve * 0.35); c.quadraticCurveTo(0, my + curve, 22, my - curve * 0.35); c.quadraticCurveTo(0, my + curve + 11, -22, my - curve * 0.35); c.fill();
    if (mood === 'happy') { c.fillStyle = '#f7f4ef'; c.beginPath(); c.moveTo(-17, my - 2); c.quadraticCurveTo(0, my + 7, 17, my - 2); c.quadraticCurveTo(0, my + 2, -17, my - 2); c.fill(); }
    c.strokeStyle = 'rgba(60,20,20,.6)'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(-23, my - curve * 0.4); c.quadraticCurveTo(0, my + curve * 0.9, 23, my - curve * 0.4); c.stroke();
    // pelo delantero
    c.fillStyle = A.lg(c, -80, -390, 80, -300, [[0, A.shade(hair, 0.18)], [0.5, hair], [1, hd]]);
    if (L.hair === 'short' || L.hair === 'bun') {
      c.beginPath(); c.moveTo(-84, -280); c.bezierCurveTo(-96, -372, -50, -398, 0, -396); c.bezierCurveTo(50, -398, 96, -372, 84, -280);
      c.bezierCurveTo(80, -320, 62, -338, 30, -342); c.bezierCurveTo(0, -332, -40, -334, -62, -324); c.bezierCurveTo(-74, -312, -80, -300, -84, -280); c.fill();
      if (L.hair === 'bun') { A.circle(c, 0, -410, 30); c.fill(); }
    } else if (L.hair === 'long' || L.hair === 'bob') {
      c.beginPath(); c.moveTo(-88, -262); c.bezierCurveTo(-100, -376, -48, -400, 0, -398); c.bezierCurveTo(48, -400, 100, -376, 88, -262);
      c.bezierCurveTo(84, -322, 58, -350, 14, -356); c.bezierCurveTo(-20, -330, -66, -318, -88, -262); c.fill();
    } else if (L.hair === 'curly') {
      const rnd = G.rng(G.hash(hair + L.skin));
      for (let i = 0; i < 34; i++) { const a = Math.PI + (i / 33) * Math.PI, rr2 = 78 + rnd() * 18; A.circle(c, Math.cos(a) * rr2 * 0.98, -300 + Math.sin(a) * rr2 * 0.95, 17 + rnd() * 9); c.fill(); }
      for (let i = 0; i < 12; i++) { A.circle(c, -60 + rnd() * 120, -362 + rnd() * 26, 16 + rnd() * 8); c.fill(); }
    } else if (L.hair === 'bald') {
      c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.ellipse(-18, -350, 28, 14, -0.3, 0, TAU); c.fill();
      c.fillStyle = hair; c.beginPath(); c.ellipse(-80, -290, 9, 26, 0.15, 0, TAU); c.fill(); c.beginPath(); c.ellipse(80, -290, 9, 26, -0.15, 0, TAU); c.fill();
    }
    // mechones
    if (L.hair !== 'bald' && L.hair !== 'curly') {
      c.strokeStyle = 'rgba(255,255,255,.1)'; c.lineWidth = 2;
      for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * 20, -394); c.quadraticCurveTo(i * 25, -366, i * 24 + 6, -344); c.stroke(); }
    }
    if (L.glasses) {
      c.strokeStyle = '#1d1d20'; c.lineWidth = 3.4; c.fillStyle = 'rgba(190,225,255,.14)';
      A.rr(c, -56, -294, 46, 34, 9); c.fill(); c.stroke(); A.rr(c, 10, -294, 46, 34, 9); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(-10, -280); c.quadraticCurveTo(0, -286, 10, -280); c.moveTo(-56, -282); c.lineTo(-80, -276); c.moveTo(56, -282); c.lineTo(80, -276); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-48, -286); c.lineTo(-38, -268); c.moveTo(18, -286); c.lineTo(28, -268); c.stroke();
    }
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
