/* Fix It Now — aparatos: geometría, piezas, dibujo y averías */
(function () {
  'use strict';
  const G = window.G, A = G.art, TAU = Math.PI * 2;
  const D = (G.devices = {});

  function def(dev) {
    const byId = {};
    dev.parts.forEach((p) => {
      byId[p.id] = p; p.under = p.under || []; p.locks = p.locks || []; p.needs = p.needs || [];
      if (p.kind === 'screw') { p.name = p.name || 'Tornillo'; if (p.z == null) p.z = 60; }
    });
    dev.parts.forEach((p) => {
      if (p.kind === 'screw' && p.holds) { byId[p.holds].locks.push(p.id); p.needs.push(p.holds); }
      if (p.kind === 'plug' && p.of) { byId[p.of].locks.push(p.id); p.needs.push(p.of); }
    });
    dev.byId = byId; dev.sorted = dev.parts.slice().sort((a, b) => a.z - b.z);
    D[dev.id] = dev;
    return dev;
  }
  const S = (id, x, y, r, head, holds, under, z) => ({ id, kind: 'screw', shape: { cx: x, cy: y, r }, head, holds, under: under || [], z });
  // conector genérico: zócalo fijo + clavija con cables que salen de la pieza `of`
  function plug(o) {
    const { x, y, w, h } = o;
    return {
      id: o.id, name: o.name, kind: 'plug', shape: { x, y, w, h }, of: o.of, under: o.under || [], needs: o.needs || [], tiny: !!o.tiny, z: o.z == null ? 24 : o.z,
      draw(c, st, env) {
        const hostOn = !o.host || env.on(o.host);
        if (hostOn) A.socket(c, x, y, w, h, { color: o.socket || '#e9e3d2' });
        if (!env.on(o.cable || o.of)) return;
        const in_ = st.plugged && hostOn;
        const cx = in_ ? x + w / 2 : o.rest[0], cy = in_ ? y + h / 2 : o.rest[1];
        const mid = [(o.from[0] + cx) / 2 + (o.bend ? o.bend[0] : 0), (o.from[1] + cy) / 2 + (o.bend ? o.bend[1] : 10)];
        if (o.flex) A.wire(c, [o.from, mid, [cx, cy]], o.flex, Math.min(w, h) * 0.62);
        else (o.colors || ['#d22', '#111']).forEach((col, i, arr) => {
          const off = (i - (arr.length - 1) / 2) * 5;
          A.wire(c, [[o.from[0] + off, o.from[1]], [mid[0] + off, mid[1]], [cx + off * 0.6, cy]], col, 3.4);
        });
        A.plugHead(c, cx - w / 2 + 2, cy - h / 2 + 2, w - 4, h - 4, { color: o.head || '#fbfaf4' });
      }
    };
  }

  /* =====================================================================
     1 · BOMBILLA LED  (vista inclinada: se ve el casquillo, el cuerpo y la boca)
     ===================================================================== */
  const K = 0.5, RIM = 270, DISC_Y = 277, DRV_Y = 305;
  const mouth = (c) => { c.beginPath(); c.ellipse(300, RIM, 213, 107, 0, 0, TAU); };
  // dibuja arte «visto desde arriba» (centrado en 300,350) tumbado sobre un plano inclinado
  const tilt = (c, cy, fn) => { c.save(); c.translate(300, cy); c.scale(1, K); c.translate(-300, -350); fn(); c.restore(); };
  function cyl(c, x, y, rx, h, col, top) {
    c.fillStyle = A.lg(c, x - rx, 0, x + rx, 0, [[0, A.shade(col, -0.3)], [0.3, A.shade(col, 0.28)], [0.6, col], [1, A.shade(col, -0.45)]]);
    c.beginPath(); c.moveTo(x - rx, y - h); c.lineTo(x - rx, y); c.ellipse(x, y, rx, rx * K, 0, Math.PI, 0, true); c.lineTo(x + rx, y - h); c.closePath(); c.fill();
    c.save(); c.translate(x, y - h); c.scale(1, K); top(c); c.restore();
  }
  def({
    id: 'bulb', name: 'Bombilla LED', w: 600, h: 720,
    base(c, env) {
      // sombra sobre el tapete (solo de pie, en el banco)
      if (!env || !env.closed) { c.fillStyle = A.rg(c, 300, 690, 10, 190, [[0, 'rgba(0,0,0,.5)'], [1, 'rgba(0,0,0,0)']]); c.beginPath(); c.ellipse(300, 690, 190, 34, 0, 0, TAU); c.fill(); }
      // casquillo E27
      c.fillStyle = A.lg(c, 208, 0, 392, 0, [[0, '#63676e'], [0.22, '#d3d6db'], [0.42, '#f6f7f9'], [0.7, '#b3b7be'], [1, '#575b62']]);
      c.beginPath(); c.moveTo(206, 530); c.lineTo(214, 644); c.ellipse(300, 644, 86, 32, 0, Math.PI, 0, true); c.lineTo(394, 530); c.closePath(); c.fill();
      for (let i = 0; i < 5; i++) {
        const y = 562 + i * 19;
        c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 6; c.beginPath(); c.ellipse(300, y, 89, 32, 0, 0.08, Math.PI - 0.08); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; c.beginPath(); c.ellipse(300, y + 6, 88, 32, 0, 0.3, Math.PI - 0.9); c.stroke();
      }
      c.fillStyle = '#26282c'; c.beginPath(); c.ellipse(300, 670, 54, 18, 0, 0, TAU); c.fill();
      c.fillStyle = A.lg(c, 276, 0, 324, 0, [[0, '#8a6a22'], [0.5, '#f0d27a'], [1, '#7a5a16']]); c.beginPath(); c.ellipse(300, 680, 25, 9, 0, 0, TAU); c.fill();
      // cuerpo de plástico: copa corta y convexa
      const body = () => { c.beginPath(); c.moveTo(74, RIM); c.bezierCurveTo(78, 378, 152, 452, 202, 536); c.ellipse(300, 536, 98, 36, 0, Math.PI, 0, true); c.bezierCurveTo(448, 452, 522, 378, 526, RIM); c.ellipse(300, RIM, 226, 113, 0, 0, Math.PI, true); c.closePath(); };
      c.save(); A.shadow(c, 22, 8); body();
      c.fillStyle = A.lg(c, 74, 0, 526, 0, [[0, '#b9b9b3'], [0.22, '#f1f1ed'], [0.45, '#ffffff'], [0.75, '#deded8'], [1, '#a9a9a3']]); c.fill(); c.restore();
      c.save(); body(); c.clip();
      c.fillStyle = A.lg(c, 0, 330, 0, 580, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.2)']]); c.fillRect(60, 330, 480, 260);
      c.strokeStyle = 'rgba(0,0,0,.07)'; c.lineWidth = 3;
      for (let i = -7; i <= 7; i++) { const t = i / 8, q = Math.sqrt(1 - t * t); c.beginPath(); c.moveTo(300 + t * 222, RIM + 113 * q + 10); c.quadraticCurveTo(300 + t * 172, 446, 300 + t * 96, 536 + 34 * q); c.stroke(); }
      c.restore();
      A.text(c, 'LED 12W · E27 · 4000K', 300, 436, 13, 'rgba(90,90,86,.75)', 'center', '600');
      A.text(c, '220‑240V~ 50Hz  1055 lm', 300, 455, 9, 'rgba(110,110,105,.7)', 'center', '500');
      // labio y boca
      c.fillStyle = A.lg(c, 0, RIM - 113, 0, RIM + 113, [[0, '#d9d9d3'], [1, '#fbfbf8']]); c.beginPath(); c.ellipse(300, RIM, 226, 113, 0, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 1.5; c.stroke();
      mouth(c); c.fillStyle = A.lg(c, 0, RIM - 107, 0, RIM + 107, [[0, '#9a9da3'], [0.45, '#4a4d53'], [1, '#2a2c30']]); c.fill();
      c.save(); mouth(c); c.clip();
      c.fillStyle = A.rg(c, 300, 312, 10, 170, [[0, '#2e2f33'], [1, '#17181a']]); c.beginPath(); c.ellipse(300, 312, 170, 85, 0, 0, TAU); c.fill();
      [130, 470].forEach((x) => { c.fillStyle = '#868a91'; c.beginPath(); c.ellipse(x, DISC_Y + 3, 24, 13, 0, 0, TAU); c.fill(); c.fillStyle = '#0c0c0d'; c.beginPath(); c.ellipse(x, DISC_Y + 3, 8, 4.5, 0, 0, TAU); c.fill(); });
      c.restore();
    },
    powered(c, env) {
      if (env.on('diffuser')) { A.glow(c, 300, 220, 340, 'rgba(255,238,190,.85)'); return; }
      if (!env.on('disc')) return;
      for (let i = 0; i < 12; i++) { const a = (i * TAU) / 12 + 0.26; A.glow(c, 300 + Math.cos(a) * 150, DISC_Y + Math.sin(a) * 150 * K, 44, 'rgba(255,246,205,.95)'); }
    },
    parts: [
      {
        id: 'driver', name: 'Driver (fuente)', kind: 'module', shape: { cx: 300, cy: DRV_Y, rx: 150, ry: 75 }, z: 10, under: ['diffuser', 'disc'], tool: ['hand'], price: 1.5, defectLevel: 0,
        meter: { label: 'Salida del driver', ok: '31.8 V ⎓', bad: '0.0 V ⎓' },
        draw(c, st) {
          c.save(); mouth(c); c.clip();
          tilt(c, DRV_Y, () => {
            A.pcb(c, 'bulbdrv', 150, 200, 300, 300, { path: (k) => A.circle(k, 150, 150, 150), color: 'green' });
            A.ic(c, 222, 380, 56, 36, { pins: 'dual', n: 4, label: 'MB10F' });
            A.ic(c, 286, 232, 40, 30, { pins: 'dual', n: 4, label: 'BP' });
            A.smdRow(c, 196, 440, 4, 30, 0, 20, 10, ['r', 'c', 'r', 'd']);
            A.smd(c, 300, 300, 12, 26, 'r'); A.smd(c, 322, 330, 24, 12, 'c');
            A.silk(c, 'LED DRV 12W', 300, 470, 10); A.silk(c, 'L', 205, 260, 10); A.silk(c, 'N', 400, 330, 10);
            A.pad(c, 288, 352, 6, 'ok'); A.pad(c, 312, 352, 6, 'ok');
          });
          const sy = (y) => DRV_Y + (y - 350) * K;
          cyl(c, 352, sy(282), 25, 20, '#26262b', (k) => A.elcap(k, 0, 0, 25, { sleeve: '#26262b' }));
          cyl(c, 240, sy(300), 42, 34, '#1d2a55', (k) => A.elcap(k, 0, 0, 42, { bulged: st.faulty, sleeve: '#1d2a55' }));
          cyl(c, 358, sy(392), 32, 14, '#3a3a3e', (k) => {
            k.fillStyle = '#18181a'; A.circle(k, 0, 0, 32); k.fill(); k.strokeStyle = '#c0762c'; k.lineWidth = 9; A.circle(k, 0, 0, 20); k.stroke();
            k.strokeStyle = 'rgba(255,220,160,.5)'; k.lineWidth = 1.5; for (let i = 0; i < 14; i++) { const a = (i * TAU) / 14; k.beginPath(); k.moveTo(Math.cos(a) * 16, Math.sin(a) * 16); k.lineTo(Math.cos(a) * 24, Math.sin(a) * 24); k.stroke(); }
          });
          c.restore();
        }
      },
      {
        id: 'disc', name: 'Disco de LED', kind: 'module', shape: { cx: 300, cy: DISC_Y, rx: 205, ry: 102 }, z: 20, under: ['diffuser'], tool: ['hand'], price: 0.8, defectLevel: 0,
        meter: { label: 'Cadena de LED', ok: 'Continuidad ✓ (bip)', bad: 'OL — circuito abierto' },
        draw(c, st, env) {
          c.save(); mouth(c); c.clip();
          tilt(c, DISC_Y, () => {
            A.pcb(c, 'bulbdisc', 95, 145, 410, 410, {
              color: 'white', traces: 0, buses: 0,
              path: (k) => { k.beginPath(); k.arc(205, 205, 205, 0, TAU); k.moveTo(205 + 42, 205); k.arc(205, 205, 42, 0, TAU, true); }
            });
            c.strokeStyle = 'rgba(160,160,150,.7)'; c.lineWidth = 7; A.circle(c, 300, 350, 150); c.stroke();
            for (let i = 0; i < 12; i++) {
              const a = (i * TAU) / 12 + 0.26, x = 300 + Math.cos(a) * 150, y = 350 + Math.sin(a) * 150;
              c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2);
              c.fillStyle = '#c9ccd2'; c.fillRect(-24, -7, 48, 14);
              A.led(c, 0, 0, 30, { burnt: st.faulty && i === 4, lit: env.powered && !env.on('diffuser') });
              c.restore();
            }
            A.text(c, 'LED‑12W  4000K  CRI80', 300, 238, 13, '#6a6a66', 'center', '600');
            A.text(c, '2835 ×12   94V‑0', 300, 486, 11, '#8a8a84', 'center', '500');
          });
          c.restore();
        }
      },
      S('sA', 130, DISC_Y, 13, 'ph', 'disc', ['diffuser'], 25), S('sB', 470, DISC_Y, 13, 'ph', 'disc', ['diffuser'], 25),
      plug({ id: 'plug', name: 'Conector del disco', x: 270, y: 300, w: 60, h: 24, of: 'disc', host: 'disc', cable: 'driver', needs: ['driver'], under: ['diffuser'], from: [300, 284], rest: [300, 280], bend: [0, 2], z: 26 }),
      {
        id: 'diffuser', name: 'Difusor', kind: 'cover', shape: { cx: 300, cy: 204, rx: 246, ry: 182 }, z: 50, tool: ['hand'],
        draw(c) {
          // globo algo más ancho que la boca, como en una bombilla estándar
          const dome = () => { c.beginPath(); c.moveTo(74, RIM); c.bezierCurveTo(34, 176, 112, 22, 300, 22); c.bezierCurveTo(488, 22, 566, 176, 526, RIM); c.ellipse(300, RIM, 226, 113, 0, 0, Math.PI); c.closePath(); };
          c.save(); A.shadow(c, 18, 8); dome();
          c.fillStyle = A.rg(c, 300, 230, 20, 300, [[0, '#ffffff'], [0.55, '#f3f3ee'], [1, '#c9c9c3']], 230, 150); c.fill(); c.restore();
          c.save(); dome(); c.clip();
          c.fillStyle = A.lg(c, 0, 300, 0, 390, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.12)']]); c.fillRect(60, 300, 480, 100);
          c.restore();
          c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.ellipse(204, 136, 58, 30, -0.7, 0, TAU); c.fill();
          dome(); c.strokeStyle = 'rgba(0,0,0,.16)'; c.lineWidth = 2; c.stroke();
        }
      }
    ]
  });

  /* =====================================================================
     2 · MANDO A DISTANCIA
     ===================================================================== */
  function aaa(c, x, y, w, h, up, leak) {
    c.save(); A.shadow(c, 5, 3);
    c.fillStyle = A.lg(c, x, y, x + w, y, [[0, '#101012'], [0.3, '#4a4c52'], [0.5, '#77797f'], [0.72, '#2c2d31'], [1, '#0c0c0d']]); A.rr(c, x, y, w, h, 9); c.fill(); c.restore();
    c.fillStyle = A.lg(c, x, y, x + w, y, [[0, '#7a5a12'], [0.4, '#f0cf6a'], [0.6, '#e2b63c'], [1, '#6a4c0e']]);
    c.fillRect(x, up ? y + 6 : y + h - 46, w, 40);
    c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(-Math.PI / 2); A.text(c, 'VOLTA AAA 1.5V', 0, 0, 12, '#e9e9e9', 'center', '700'); c.restore();
    c.fillStyle = '#c9ccd2'; if (up) A.rr(c, x + w * 0.32, y - 7, w * 0.36, 9, 3); else A.rr(c, x + w * 0.32, y + h - 2, w * 0.36, 9, 3); c.fill();
    if (leak) { A.corrosion(c, x + w / 2, up ? y + 4 : y + h - 4, 26, x); A.corrosion(c, x + w / 2, up ? y + h - 6 : y + 8, 18, x + 7); }
  }
  def({
    id: 'remote', name: 'Mando a distancia', w: 420, h: 860,
    base(c) {
      A.shell(c, 70, 30, 280, 800, 46, '#232529');
      c.fillStyle = '#5b5e64'; A.rr(c, 84, 46, 252, 768, 34); c.fill();
      c.fillStyle = 'rgba(0,0,0,.25)'; for (let r = 0; r < 9; r++) for (let q = 0; q < 3; q++) { A.circle(c, 130 + q * 80, 150 + r * 72, 20); c.fill(); }
    },
    parts: [
      {
        id: 'pcb', name: 'Placa del mando', kind: 'board', fixed: true, shape: { x: 92, y: 56, w: 236, h: 748 }, z: 5, under: ['back'],
        draw(c) {
          A.pcb(c, 'remote', 92, 56, 236, 748, { color: 'green', r: 16 });
          for (let r = 0; r < 8; r++) for (let q = 0; q < 3; q++) {
            const x = 130 + q * 80, y = 170 + r * 62; if (y > 400 && y < 470) continue;
            c.fillStyle = '#16171a'; A.circle(c, x, y, 15); c.fill(); c.strokeStyle = '#c9b25a'; c.lineWidth = 2; A.circle(c, x, y, 15); c.stroke();
            c.strokeStyle = '#c9b25a'; c.lineWidth = 1.6; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(x - 10, y + i * 4.5); c.lineTo(x + 10, y + i * 4.5); c.stroke(); }
          }
          A.ic(c, 166, 406, 88, 58, { pins: 'dual', n: 10, label: 'IR‑ENC', sub: 'HT6221' });
          A.metal(c, 112, 416, 34, 16, 8, { blur: 3 }); A.silk(c, 'X1 455K', 129, 444, 8);
          A.smdRow(c, 268, 410, 3, 0, 18, 22, 11, ['r', 'c', 'r']);
          A.silk(c, 'RC‑24B REV.C', 210, 96, 10); A.silk(c, 'BAT+', 150, 696, 9); A.silk(c, 'BAT−', 270, 696, 9); A.silk(c, 'D1', 244, 100, 9);
        }
      },
      {
        id: 'ir', name: 'LED infrarrojo', kind: 'module', shape: { x: 185, y: 38, w: 50, h: 70 }, z: 12, under: ['back'], tool: ['tweezers', 'hand'], price: 0.3, defectLevel: 9,
        pads: [{ x: 194, y: 126, r: 9 }, { x: 226, y: 126, r: 9 }], heat: 'iron',
        meter: { label: 'LED infrarrojo (diodo)', ok: '1.18 V — conduce', bad: 'OL — abierto' },
        draw(c) {
          c.strokeStyle = '#c9ccd2'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(198, 96); c.lineTo(194, 126); c.moveTo(222, 96); c.lineTo(226, 126); c.stroke();
          c.save(); A.shadow(c, 5, 3);
          c.fillStyle = A.lg(c, 190, 0, 230, 0, [[0, '#2c2440'], [0.4, '#6b5c96'], [0.7, '#3b3058'], [1, '#1b1630']]);
          c.beginPath(); c.moveTo(190, 98); c.lineTo(190, 62); c.arc(210, 62, 20, Math.PI, 0); c.lineTo(230, 98); c.closePath(); c.fill(); c.restore();
          c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.ellipse(202, 60, 4, 10, 0.2, 0, TAU); c.fill();
          c.fillStyle = '#18141f'; c.fillRect(186, 94, 48, 6);
        }
      },
      {
        id: 'spring', name: 'Contactos de pila', kind: 'module', shape: { x: 136, y: 724, w: 148, h: 56 }, z: 12, under: ['back'], tool: ['tweezers', 'hand'], price: 0.6, defectLevel: 0,
        pads: [{ x: 150, y: 714, r: 9 }, { x: 270, y: 714, r: 9 }], heat: 'iron',
        meter: { label: 'Contactos de pila', ok: '0.2 Ω — buen contacto', bad: '48 kΩ — sulfatado' },
        draw(c, st) {
          A.metal(c, 140, 730, 56, 44, 4, { color: '#c8ccd2', blur: 4 });
          A.metal(c, 224, 730, 56, 44, 4, { color: '#c8ccd2', blur: 4 });
          c.strokeStyle = '#8d9299'; c.lineWidth = 3; for (let i = 0; i < 4; i++) { A.circle(c, 252, 752, 5 + i * 4.5); c.stroke(); }
          c.fillStyle = '#8d9299'; A.rr(c, 156, 742, 24, 20, 3); c.fill();
          if (st.faulty) { A.corrosion(c, 168, 750, 30, 3); A.corrosion(c, 252, 752, 32, 8); }
        }
      },
      {
        id: 'back', name: 'Carcasa trasera', kind: 'cover', shape: { x: 70, y: 30, w: 280, h: 800 }, z: 30, tool: ['spudger'], locks: ['cells', 'batCover'],
        draw(c) {
          A.shell(c, 70, 30, 280, 800, 46, '#33363b');
          c.fillStyle = A.lg(c, 150, 34, 150, 56, [[0, '#3a0f14'], [1, '#1c0608']]); A.rr(c, 150, 36, 120, 20, 8); c.fill();
          c.fillStyle = 'rgba(255,255,255,.12)'; A.rr(c, 156, 39, 60, 5, 2.5); c.fill();
          A.sticker(c, 122, 250, 176, 104, ['MODEL RC‑24B', 'DC 3V ⎓  2×AAA (LR03)', 'Mando universal TV', 'S/N 0481‑7732‑ES'], { color: '#d9d9d5' });
          c.fillStyle = '#0f1012'; A.rr(c, 118, 528, 184, 226, 10); c.fill();
          c.fillStyle = A.lg(c, 118, 528, 118, 560, [[0, 'rgba(0,0,0,.6)'], [1, 'rgba(0,0,0,0)']]); A.rr(c, 118, 528, 184, 40, 10); c.fill();
          A.metal(c, 146, 532, 46, 8, 2, { blur: 0 }); A.metal(c, 228, 532, 46, 8, 2, { blur: 0 });
          c.strokeStyle = '#9aa0a8'; c.lineWidth = 2.5; [169, 251].forEach((x) => { for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(x, 722 - i * 5, 14 - i * 3, 4, 0, 0, TAU); c.stroke(); } });
          c.fillStyle = '#26282c'; A.circle(c, 210, 740, 15); c.fill();
          c.strokeStyle = 'rgba(255,255,255,.05)'; c.lineWidth = 1; for (let y = 380; y < 500; y += 7) { c.beginPath(); c.moveTo(100, y); c.lineTo(320, y); c.stroke(); }
        }
      },
      S('sR', 210, 740, 11, 'ph', 'back', ['batCover'], 33),
      {
        id: 'cells', name: 'Pilas AAA', kind: 'module', shape: { x: 130, y: 538, w: 160, h: 186 }, z: 34, under: ['batCover'], needs: ['back'], tool: ['hand'], price: 1.2, defectLevel: 0,
        meter: { label: 'Pilas AAA (en serie)', ok: '3.12 V ⎓', bad: '0.41 V ⎓' },
        draw(c, st) { aaa(c, 136, 542, 66, 176, true, st.faulty); aaa(c, 218, 542, 66, 176, false, st.faulty); }
      },
      {
        id: 'batCover', name: 'Tapa de pilas', kind: 'cover', shape: { x: 112, y: 522, w: 196, h: 238 }, z: 40, needs: ['back'], tool: ['hand'],
        draw(c) {
          c.save(); A.shadow(c, 4, 2); c.fillStyle = A.lg(c, 112, 522, 308, 760, [[0, '#3e4147'], [1, '#2b2d32']]); A.rr(c, 112, 522, 196, 238, 12); c.fill(); c.restore();
          c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 1.5; A.rr(c, 112, 522, 196, 238, 12); c.stroke();
          for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(0,0,0,.35)'; A.rr(c, 170, 548 + i * 10, 80, 4, 2); c.fill(); c.fillStyle = 'rgba(255,255,255,.08)'; A.rr(c, 170, 552 + i * 10, 80, 1.5, 1); c.fill(); }
          c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.moveTo(210, 640); c.lineTo(194, 664); c.lineTo(226, 664); c.closePath(); c.fill();
          A.text(c, 'OPEN', 210, 682, 11, 'rgba(255,255,255,.25)', 'center', '700');
        }
      }
    ]
  });

  /* =====================================================================
     3 · MANDO DE CONSOLA
     ===================================================================== */
  function padPath(k) {
    k.beginPath(); k.moveTo(150, 70); k.quadraticCurveTo(360, 44, 570, 70);
    k.bezierCurveTo(650, 80, 690, 150, 700, 260); k.bezierCurveTo(710, 380, 690, 482, 630, 492);
    k.bezierCurveTo(570, 497, 540, 400, 480, 362); k.lineTo(240, 362);
    k.bezierCurveTo(180, 400, 150, 497, 90, 492); k.bezierCurveTo(30, 482, 10, 380, 20, 260);
    k.bezierCurveTo(30, 150, 70, 80, 150, 70); k.closePath();
  }
  function stick(c, x, y) {
    c.fillStyle = '#3f8a5a'; A.rr(c, x - 6, y + 22, 22, 46, 3); c.fill(); A.rr(c, x + 22, y + 74, 46, 22, 3); c.fill();
    A.metal(c, x + 12, y + 8, 68, 68, 5, { color: '#c2c6cc', blur: 5 });
    c.fillStyle = '#16171a'; A.circle(c, x + 46, y + 42, 22); c.fill();
    c.fillStyle = A.rg(c, x + 46, y + 42, 2, 16, [[0, '#55585e'], [1, '#222428']], x + 42, y + 38); A.circle(c, x + 46, y + 42, 15); c.fill();
    c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(x + 16, y + 12, 8, 8); c.fillRect(x + 68, y + 64, 8, 8);
  }
  def({
    id: 'pad', name: 'Mando de consola', w: 720, h: 540,
    base(c) {
      c.fillStyle = '#17181b'; A.rr(c, 86, 46, 158, 40, 14); c.fill(); A.rr(c, 476, 46, 158, 40, 14); c.fill();
      c.save(); A.shadow(c, 22, 8); padPath(c); c.fillStyle = A.lg(c, 0, 60, 0, 500, [[0, '#26282d'], [1, '#141518']]); c.fill(); c.restore();
      c.save(); padPath(c); c.clip();
      c.strokeStyle = 'rgba(255,255,255,.05)'; c.lineWidth = 3; for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(40 + i * 12, 300); c.lineTo(60 + i * 14, 480); c.moveTo(680 - i * 12, 300); c.lineTo(660 - i * 14, 480); c.stroke(); }
      c.restore();
      // motores de vibración
      [[58, 392, 1], [662, 392, -1]].forEach((m) => {
        A.metal(c, m[0] - 26, m[1] - 20, 52, 76, 12, { color: '#b9bdc4', grain: 'v' });
        c.fillStyle = A.lg(c, m[0] - 26, 0, m[0] + 26, 0, [[0, '#8a6a22'], [0.5, '#e6c668'], [1, '#7a5a16']]); c.beginPath(); c.arc(m[0], m[1] - 20, 24, Math.PI, 0); c.closePath(); c.fill();
        A.wire(c, [[m[0], m[1] + 56], [m[0] + m[2] * 30, m[1] + 20], [m[0] + m[2] * 78, 330]], '#d22', 3);
        A.wire(c, [[m[0] + m[2] * 8, m[1] + 56], [m[0] + m[2] * 40, m[1] + 30], [m[0] + m[2] * 86, 322]], '#111', 3);
      });
    },
    parts: [
      {
        id: 'pcb', name: 'Placa principal', kind: 'board', fixed: true, shape: { x: 120, y: 90, w: 480, h: 256 }, z: 5, under: ['back'],
        draw(c) {
          A.pcb(c, 'gamepad', 120, 90, 480, 256, { color: 'blue', r: 26 });
          A.metal(c, 140, 104, 76, 58, 4, { color: '#c9cdd3', blur: 4 }); A.text(c, 'BT 5.0', 178, 133, 10, 'rgba(60,60,60,.7)', 'center', '700');
          A.ic(c, 508, 108, 58, 58, { label: 'MCU', sub: 'GP32' });
          A.ic(c, 262, 286, 54, 34, { pins: 'dual', n: 6, label: 'CHG' });
          A.smdRow(c, 250, 110, 3, 22, 0, 16, 9, ['c', 'r', 'c']); A.smdRow(c, 420, 104, 4, 0, 16, 18, 9, ['r', 'c']);
          A.smdRow(c, 340, 292, 5, 22, 0, 15, 9, ['c', 'r', 'd']);
          c.fillStyle = '#d8c46a'; for (let i = 0; i < 7; i++) { A.circle(c, 150 + i * 16, 326, 4); c.fill(); }
          A.silk(c, 'GP‑MAIN v2.1', 360, 334, 10); A.silk(c, 'BAT', 492, 204, 9); A.silk(c, 'LS', 195, 178, 9); A.silk(c, 'RS', 525, 218, 9); A.silk(c, 'USB', 360, 158, 9);
        }
      },
      {
        id: 'usb', name: 'Puerto USB‑C', kind: 'module', shape: { x: 325, y: 84, w: 70, h: 54 }, z: 15, under: ['back'], tool: ['tweezers', 'hand'], price: 1.2, defectLevel: 1,
        pads: [{ x: 314, y: 98, r: 9 }, { x: 406, y: 98, r: 9 }, { x: 336, y: 150, r: 9 }, { x: 384, y: 150, r: 9 }], heat: 'iron',
        meter: { label: 'Entrada USB (VBUS)', ok: '5.02 V ⎓', bad: '0.00 V ⎓' },
        draw(c) { A.usbc(c, 325, 84, 70, 54, { mouth: 'top' }); },
        defect(c) { A.burn(c, 360, 92, 16); A.crack(c, 360, 120, 34, 4); A.corrosion(c, 342, 96, 8, 2); }
      },
      {
        id: 'stickL', name: 'Joystick izquierdo', kind: 'module', shape: { x: 150, y: 190, w: 92, h: 92 }, z: 15, under: ['back'], tool: ['hand', 'tweezers'], price: 2.5, defectLevel: 9,
        pads: [{ x: 150, y: 190, r: 9 }, { x: 242, y: 190, r: 9 }, { x: 150, y: 290, r: 9 }, { x: 242, y: 290, r: 9 }], heat: 'iron',
        meter: { label: 'Joystick izq. (eje X)', ok: '5.0 kΩ — centrado', bad: '9.7 kΩ — descentrado' },
        draw(c) { stick(c, 150, 190); }
      },
      {
        id: 'stickR', name: 'Joystick derecho', kind: 'module', shape: { x: 478, y: 222, w: 92, h: 92 }, z: 15, under: ['back'], tool: ['hand', 'tweezers'], price: 2.5, defectLevel: 9,
        pads: [{ x: 478, y: 222, r: 9 }, { x: 570, y: 222, r: 9 }, { x: 478, y: 322, r: 9 }, { x: 570, y: 322, r: 9 }], heat: 'iron',
        meter: { label: 'Joystick der. (eje X)', ok: '5.1 kΩ — centrado', bad: '1.2 kΩ — descentrado' },
        draw(c) { stick(c, 478, 222); }
      },
      {
        id: 'battery', name: 'Batería', kind: 'module', shape: { x: 262, y: 164, w: 176, h: 112 }, z: 20, under: ['back'], tool: ['spudger', 'hand'], price: 8, defectLevel: 9,
        meter: { label: 'Batería Li‑ion', ok: '3.92 V ⎓', bad: '0.18 V ⎓' },
        draw(c) { A.battery(c, 262, 164, 176, 112, { label: 'Li‑ion 3.7V', cap: '1200 mAh  4.4 Wh' }); }
      },
      plug({ id: 'batPlug', name: 'Conector de batería', x: 448, y: 176, w: 46, h: 30, of: 'battery', under: ['back'], from: [436, 236], rest: [462, 256], bend: [14, 4], z: 22 }),
      {
        id: 'back', name: 'Carcasa trasera', kind: 'cover', shape: { x: 20, y: 50, w: 680, h: 445 }, z: 50, tool: ['spudger'],
        draw(c) {
          c.save(); A.shadow(c, 20, 8); padPath(c); c.fillStyle = A.lg(c, 100, 60, 620, 500, [[0, '#4a4f58'], [0.5, '#33373e'], [1, '#22252a']]); c.fill(); c.restore();
          c.save(); padPath(c); c.clip();
          c.fillStyle = 'rgba(0,0,0,.2)';
          const rnd = G.rng(31);
          for (let i = 0; i < 520; i++) { const lx = rnd() < 0.5, x = lx ? 25 + rnd() * 170 : 525 + rnd() * 170, y = 250 + rnd() * 240; A.circle(c, x, y, 1.6); c.fill(); }
          c.fillStyle = A.lg(c, 0, 60, 0, 200, [[0, 'rgba(255,255,255,.14)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(0, 40, 720, 170);
          c.restore();
          padPath(c); c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 2; c.stroke();
          c.fillStyle = 'rgba(0,0,0,.28)'; A.rr(c, 262, 190, 196, 96, 12); c.fill();
          A.sticker(c, 276, 202, 168, 72, ['WIRELESS CONTROLLER', 'MODEL GP‑200  5V ⎓ 1A', 'S/N K7‑220931'], { color: '#cfcfcb' });
          c.fillStyle = '#0d0d0e'; A.rr(c, 338, 74, 44, 14, 6); c.fill();
        }
      },
      S('p1', 128, 152, 12, 'torx', 'back'), S('p2', 592, 152, 12, 'torx', 'back'), S('p3', 96, 404, 12, 'torx', 'back'),
      S('p4', 624, 404, 12, 'torx', 'back'), S('p5', 360, 322, 12, 'torx', 'back')
    ]
  });

  /* =====================================================================
     4 · CONSOLA PORTÁTIL
     ===================================================================== */
  def({
    id: 'handheld', name: 'Consola portátil', w: 440, h: 880,
    base(c) {
      A.shell(c, 40, 30, 360, 820, 64, '#1c1d21');
      c.fillStyle = '#0f1012'; A.rr(c, 56, 46, 328, 788, 52); c.fill();
      [[130, 96], [310, 800]].forEach((p) => { A.metal(c, p[0] - 34, p[1] - 34, 68, 68, 8, { color: '#aeb3ba', blur: 4 }); c.fillStyle = '#17181b'; A.circle(c, p[0], p[1], 20); c.fill(); });
      A.metal(c, 70, 412, 300, 330, 10, { color: '#7f858d', blur: 3 });
      A.pcb(c, 'hhsub', 130, 752, 180, 84, { color: 'black', r: 8 });
    },
    parts: [
      {
        id: 'pcb', name: 'Placa base', kind: 'board', fixed: true, shape: { x: 64, y: 136, w: 312, h: 268 }, z: 5, under: ['back'],
        draw(c) {
          A.pcb(c, 'handheld', 64, 136, 312, 268, { color: 'black', r: 12 });
          A.metal(c, 84, 156, 122, 112, 5, { color: '#c6cad0', blur: 4 }); A.text(c, 'SoC', 145, 212, 13, 'rgba(60,60,60,.6)', 'center', '700');
          // tubo de calor de cobre
          c.save(); A.shadow(c, 4, 2); c.strokeStyle = A.lg(c, 0, 200, 0, 226, [[0, '#f0a868'], [0.5, '#c8763a'], [1, '#8a4a1e']]); c.lineWidth = 20; c.lineCap = 'round';
          c.beginPath(); c.moveTo(150, 212); c.lineTo(214, 212); c.stroke(); c.restore();
          A.ic(c, 92, 290, 62, 46, { pins: 'dual', n: 7, label: 'PMIC' }); A.ic(c, 274, 300, 54, 54, { label: 'WiFi', sub: 'BT' });
          A.smdRow(c, 92, 350, 5, 20, 0, 14, 8, ['c', 'r', 'c']); A.smdRow(c, 200, 300, 3, 0, 16, 18, 9, ['c', 'l']);
          A.metal(c, 76, 142, 50, 10, 2, { blur: 0, color: '#d9c06a' });
          A.silk(c, 'NV‑MB01', 330, 148, 9); A.silk(c, 'FAN', 170, 290, 8); A.silk(c, 'BATT', 220, 398, 8);
        }
      },
      {
        id: 'fan', name: 'Ventilador', kind: 'module', shape: { x: 226, y: 150, w: 128, h: 128 }, z: 20, under: ['back'], tool: ['hand', 'tweezers'], price: 9, defectLevel: 0,
        meter: { label: 'Motor del ventilador', ok: '12 Ω — bobinado OK', bad: 'OL — bobina abierta' },
        draw(c, st) { A.fan(c, 290, 214, 64, { dusty: st.dirty, broken: st.faulty }); }
      },
      S('f1', 238, 162, 8, 'ph0', 'fan', ['back'], 26), S('f2', 342, 266, 8, 'ph0', 'fan', ['back'], 26),
      plug({ id: 'fanPlug', name: 'Conector del ventilador', x: 152, y: 300, w: 40, h: 26, of: 'fan', tiny: true, under: ['back'], from: [232, 262], rest: [214, 318], colors: ['#d22', '#111', '#e9c21c'], z: 22 }),
      {
        id: 'battery', name: 'Batería', kind: 'module', shape: { x: 90, y: 430, w: 260, h: 300 }, z: 20, under: ['back'], tool: ['spudger'], price: 24, defectLevel: 0,
        meter: { label: 'Batería (2 celdas)', ok: '7.68 V ⎓', bad: '5.21 V ⎓ — celda degradada' },
        draw(c, st) { A.battery(c, 90, 430, 260, 300, { label: 'Li‑ion 7.7V', cap: '5200 mAh  40 Wh', swollen: st.faulty }); }
      },
      plug({ id: 'batPlug', name: 'Conector de batería', x: 186, y: 366, w: 70, h: 30, of: 'battery', under: ['back'], from: [220, 434], rest: [296, 416], colors: ['#d22', '#d22', '#111', '#111'], z: 22 }),
      {
        id: 'usb', name: 'Puerto USB‑C', kind: 'module', shape: { x: 185, y: 772, w: 70, h: 54 }, z: 15, under: ['back'], tool: ['tweezers', 'hand'], price: 1.5, defectLevel: 1,
        pads: [{ x: 172, y: 782, r: 9 }, { x: 268, y: 782, r: 9 }, { x: 172, y: 816, r: 9 }, { x: 268, y: 816, r: 9 }], heat: 'iron',
        meter: { label: 'Entrada USB (VBUS)', ok: '5.03 V ⎓', bad: '0.00 V ⎓' },
        draw(c) { A.usbc(c, 185, 772, 70, 54, { mouth: 'bottom' }); },
        defect(c) { A.burn(c, 220, 816, 15); A.crack(c, 220, 790, 36, 6); }
      },
      {
        id: 'back', name: 'Carcasa trasera', kind: 'cover', shape: { x: 40, y: 30, w: 360, h: 820 }, z: 50, tool: ['spudger'],
        draw(c) {
          A.shell(c, 40, 30, 360, 820, 64, '#2c2f36');
          for (let r = 0; r < 4; r++) for (let q = 0; q < 7; q++) { c.fillStyle = '#0b0b0c'; A.rr(c, 136 + q * 25, 118 + r * 16, 18, 7, 3.5); c.fill(); }
          c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 2; A.rr(c, 104, 520, 232, 250, 16); c.stroke();
          c.strokeStyle = 'rgba(255,255,255,.07)'; A.rr(c, 106, 522, 232, 250, 16); c.stroke();
          c.save(); c.translate(220, 300); A.text(c, 'NOVA GO', 0, 0, 30, 'rgba(255,255,255,.1)', 'center', '800'); c.restore();
          A.text(c, 'MODEL NG‑1  ·  15V ⎓ 3A', 220, 800, 10, 'rgba(255,255,255,.22)', 'center', '500');
        }
      },
      S('h1', 88, 86, 11, 'tri', 'back'), S('h2', 352, 86, 11, 'tri', 'back'), S('h3', 62, 440, 11, 'tri', 'back'),
      S('h4', 378, 440, 11, 'tri', 'back'), S('h5', 88, 794, 11, 'tri', 'back'), S('h6', 352, 794, 11, 'tri', 'back')
    ]
  });

  /* =====================================================================
     5 · SMARTPHONE
     ===================================================================== */
  function lens(c, x, y, r) {
    c.fillStyle = '#0a0a0b'; A.circle(c, x, y, r); c.fill();
    c.strokeStyle = A.lg(c, x - r, y - r, x + r, y + r, [[0, '#d9dce1'], [1, '#5c6068']]); c.lineWidth = r * 0.16; A.circle(c, x, y, r * 0.92); c.stroke();
    c.fillStyle = A.rg(c, x, y, 1, r * 0.7, [[0, '#2a3f7a'], [0.6, '#14183a'], [1, '#050508']], x - r * 0.2, y - r * 0.2); A.circle(c, x, y, r * 0.68); c.fill();
    c.fillStyle = 'rgba(190,150,255,.5)'; c.beginPath(); c.ellipse(x - r * 0.22, y - r * 0.26, r * 0.2, r * 0.1, -0.6, 0, TAU); c.fill();
  }
  def({
    id: 'phone', name: 'Smartphone', w: 440, h: 880,
    base(c) {
      A.metal(c, 50, 30, 340, 820, 50, { color: '#9fa5ad', blur: 18 });
      c.fillStyle = '#121315'; A.rr(c, 62, 42, 316, 796, 40); c.fill();
      c.fillStyle = '#c97a1e'; c.fillRect(96, 300, 16, 410);
    },
    parts: [
      {
        // desmontable: si se moja hay que sacarla entera (chapa, cámara y conector de batería fuera) para bañarla en la cubeta
        id: 'pcb', name: 'Placa base', kind: 'board', shape: { x: 70, y: 54, w: 300, h: 238 }, z: 5, under: ['back'], tool: ['tweezers', 'hand'], locks: ['shield', 'camera', 'batPlug'],
        draw(c, st, env) {
          A.pcb(c, 'phone', 70, 54, 300, 238, { color: 'black', r: 16 });
          A.metal(c, 206, 60, 152, 34, 3, { color: '#c9cdd3', blur: 3 });
          // js/devices7.js convierte el chip de carga y el procesador en piezas soldadas; en la miniatura de la bandeja la placa se dibuja completa
          const more = G.devices.phone.byId, whole = !!(env && env.closed);
          if (whole || !more.pmic) A.ic(c, 84, 206, 50, 50, { label: 'PMIC' });
          A.ic(c, 142, 212, 46, 40, { pins: 'dual', n: 5, label: 'AUD' });
          if (whole || !more.soc) A.ic(c, 268, 150, 70, 70, { label: 'SoC', sub: 'A‑12' });
          A.smdRow(c, 84, 268, 6, 18, 0, 12, 7, ['c', 'r', 'c']); A.smdRow(c, 210, 170, 3, 0, 14, 16, 8, ['c', 'l', 'c']);
          A.silk(c, 'CAM', 236, 110, 8); A.silk(c, 'BAT', 288, 232, 8);
        }
      },
      {
        id: 'camera', name: 'Módulo de cámara', kind: 'module', shape: { x: 82, y: 64, w: 112, h: 132 }, z: 20, under: ['back'], needs: ['pcb'], tool: ['tweezers'], price: 18, defectLevel: 0,
        draw(c, st) {
          A.metal(c, 82, 64, 112, 132, 14, { color: '#8e949c' });
          lens(c, 138, 102, 30); lens(c, 138, 164, 22);
          if (st.faulty) { A.crack(c, 138, 102, 50, 12); A.crack(c, 132, 110, 34, 5); }
        }
      },
      plug({ id: 'camPlug', name: 'Flex de cámara', x: 214, y: 122, w: 44, h: 26, of: 'camera', host: 'pcb', needs: ['pcb'], tiny: true, under: ['back', 'shield'], from: [192, 136], rest: [226, 172], flex: '#c97a1e', head: '#2a2c30', socket: '#2c2e33', z: 22 }),
      {
        id: 'battery', name: 'Batería', kind: 'module', shape: { x: 122, y: 300, w: 238, h: 380 }, z: 20, under: ['back'], tool: ['spudger'], price: 12, defectLevel: 9,
        meter: { label: 'Batería', ok: '3.85 V ⎓ · salud 96 %', bad: '3.31 V ⎓ · salud 41 %' },
        draw(c) {
          A.battery(c, 122, 300, 238, 380, { label: 'Li‑Po 3.85V', cap: '4300 mAh  16.6 Wh' });
          c.fillStyle = '#2ea45b'; A.rr(c, 200, 664, 80, 26, 5); c.fill(); A.text(c, 'PULL', 240, 677, 10, '#0b3a1d', 'center', '700');
        }
      },
      plug({ id: 'batPlug', name: 'Conector de batería', x: 258, y: 240, w: 62, h: 26, of: 'battery', host: 'pcb', needs: ['pcb'], tiny: true, under: ['back', 'shield'], from: [290, 304], rest: [228, 262], flex: '#1c1d20', head: '#2a2c30', socket: '#2c2e33', z: 22 }),
      {
        id: 'sub', name: 'Placa de carga', kind: 'module', shape: { x: 80, y: 700, w: 280, h: 112 }, z: 20, under: ['back'], tool: ['tweezers', 'hand'], price: 7, defectLevel: 1,
        meter: { label: 'Puerto de carga (VBUS)', ok: '5.01 V ⎓', bad: '0.02 V ⎓' },
        draw(c) {
          A.pcb(c, 'phonesub', 80, 700, 280, 112, { color: 'purple', r: 12 });
          A.usbc(c, 186, 766, 68, 44, { mouth: 'bottom' });
          c.save(); A.shadow(c, 4, 2); c.fillStyle = '#17181b'; A.rr(c, 268, 740, 84, 66, 6); c.fill(); c.restore();
          c.fillStyle = '#3a3d43'; for (let r = 0; r < 5; r++) for (let q = 0; q < 7; q++) { A.circle(c, 278 + q * 11, 750 + r * 11, 2.4); c.fill(); }
          A.metal(c, 92, 756, 46, 46, 23, { color: '#c3c7cd', blur: 3 });
          A.smdRow(c, 200, 712, 4, 18, 0, 12, 7, ['c', 'r']); A.silk(c, 'SUB‑USB', 232, 746, 8);
        },
        defect(c) { A.burn(c, 220, 800, 14); A.corrosion(c, 206, 796, 9, 4); }
      },
      S('u1', 96, 716, 8, 'ph0', 'sub', ['back'], 26), S('u2', 346, 716, 8, 'ph0', 'sub', ['back'], 26),
      plug({ id: 'subPlug', name: 'Flex de la placa de carga', x: 118, y: 706, w: 58, h: 24, of: 'sub', tiny: true, under: ['back'], from: [104, 690], rest: [150, 678], bend: [0, -4], flex: '#c97a1e', head: '#2a2c30', socket: '#2c2e33', z: 22 }),
      {
        id: 'shield', name: 'Chapa protectora', kind: 'cover', shape: { x: 200, y: 100, w: 164, h: 178 }, z: 40, under: ['back'], needs: ['pcb'], tool: ['tweezers', 'hand'],
        draw(c) {
          A.metal(c, 200, 100, 164, 178, 8, { color: '#b9bec5' });
          c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1.5; A.rr(c, 214, 132, 136, 96, 6); c.stroke();
          A.text(c, 'QC PASS', 282, 180, 11, 'rgba(40,40,40,.5)', 'center', '700');
        }
      },
      S('s1', 214, 114, 8, 'ph0', 'shield', ['back'], 45), S('s2', 350, 114, 8, 'ph0', 'shield', ['back'], 45), S('s3', 350, 264, 8, 'ph0', 'shield', ['back'], 45),
      S('pb1', 352, 74, 7, 'ph0', 'pcb', ['back'], 12), S('pb2', 90, 272, 7, 'ph0', 'pcb', ['back'], 12),
      {
        id: 'back', name: 'Tapa trasera de cristal', kind: 'cover', shape: { x: 50, y: 30, w: 340, h: 820 }, z: 50, tool: ['spudger'],
        draw(c) {
          A.shell(c, 50, 30, 340, 820, 50, '#21416b');
          c.save(); A.rr(c, 50, 30, 340, 820, 50); c.clip();
          c.fillStyle = A.lg(c, 50, 30, 390, 500, [[0, 'rgba(255,255,255,.3)'], [0.3, 'rgba(255,255,255,.04)'], [0.5, 'rgba(255,255,255,.16)'], [0.7, 'rgba(255,255,255,0)']]);
          c.beginPath(); c.moveTo(50, 30); c.lineTo(390, 30); c.lineTo(390, 240); c.lineTo(50, 620); c.closePath(); c.fill();
          c.restore();
          c.save(); A.shadow(c, 8, 3); c.fillStyle = '#16233a'; A.rr(c, 70, 50, 136, 156, 34); c.fill(); c.restore();
          lens(c, 138, 102, 32); lens(c, 138, 164, 24);
          c.fillStyle = '#f4e9c9'; A.circle(c, 184, 72, 8); c.fill();
          A.text(c, 'AURORA', 220, 470, 22, 'rgba(255,255,255,.2)', 'center', '700');
          A.text(c, 'Model A‑12 · Designed in Valencia', 220, 800, 9, 'rgba(255,255,255,.28)', 'center', '500');
        }
      }
    ]
  });

  /* =====================================================================
     6 · PORTÁTIL
     ===================================================================== */
  def({
    id: 'laptop', name: 'Portátil', w: 600, h: 840,
    base(c) {
      A.shell(c, 30, 40, 540, 760, 24, '#34373d');
      c.fillStyle = '#1a1b1e'; A.rr(c, 42, 52, 516, 736, 16); c.fill();
      A.metal(c, 80, 44, 96, 24, 5, { color: '#9aa0a8', blur: 3 }); A.metal(c, 424, 44, 96, 24, 5, { color: '#9aa0a8', blur: 3 });
      [[52, 742], [448, 742]].forEach((p) => { c.fillStyle = '#0d0d0e'; A.rr(c, p[0], p[1], 100, 40, 6); c.fill(); c.fillStyle = '#2c2e33'; for (let i = 0; i < 9; i++) { A.rr(c, p[0] + 8 + i * 10, p[1] + 8, 4, 24, 2); c.fill(); } });
      c.strokeStyle = 'rgba(255,255,255,.04)'; c.lineWidth = 2; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(60, 430 + i * 50); c.lineTo(540, 430 + i * 50); c.stroke(); }
    },
    parts: [
      {
        // desmontable: con café dentro hay que sacarla entera (ventilador, RAM y batería desconectados) para bañarla en la cubeta
        id: 'pcb', name: 'Placa base', kind: 'board', shape: { x: 50, y: 76, w: 500, h: 330 }, z: 5, under: ['bottom'], tool: ['hand'], locks: ['fan', 'ram', 'batPlug'],
        draw(c, st, env) {
          A.pcb(c, 'laptop', 50, 76, 500, 330, { color: 'green', r: 10 });
          // disipador y tubo de calor (con js/devices7.js son una pieza desmontable; en la miniatura de la bandeja la placa se dibuja completa)
          if ((env && env.closed) || !G.devices.laptop.byId.sink) {
            c.save(); A.shadow(c, 5, 3); c.strokeStyle = A.lg(c, 0, 140, 0, 170, [[0, '#f0a868'], [0.5, '#c8763a'], [1, '#8a4a1e']]); c.lineWidth = 24; c.lineCap = 'round';
            c.beginPath(); c.moveTo(250, 150); c.lineTo(400, 150); c.stroke(); c.restore();
            A.metal(c, 190, 100, 120, 100, 6, { color: '#c98a52' });
            [[198, 108], [302, 108], [198, 192], [302, 192]].forEach((p) => A.screw(c, p[0], p[1], 6, 'ph'));
          }
          A.fins(c, 400, 236, 140, 22, { dir: 'v', color: '#c98a52' });
          A.ic(c, 70, 200, 52, 52, { label: 'EC', sub: 'IT55' }); A.ic(c, 330, 196, 58, 58, { label: 'PCH' });
          A.pcb(c, 'ssd', 398, 276, 146, 40, { color: 'blue', r: 3, traces: 4, buses: 0 });
          A.sticker(c, 404, 281, 110, 30, ['SSD NVMe 512GB', 'M.2 2280'], { size: 9 }); A.screw(c, 536, 296, 6, 'ph');
          A.socket(c, 132, 258, 14, 78, { color: '#2b2d31' });
          A.smdRow(c, 150, 100, 2, 0, 18, 20, 10, ['c', 'r']); A.smdRow(c, 70, 270, 3, 0, 18, 22, 10, ['c', 'l', 'c']); A.smdRow(c, 160, 352, 6, 20, 0, 14, 8, ['c', 'r', 'd']);
          A.silk(c, 'LT‑15 MAIN  REV 1.3', 440, 380, 10); A.silk(c, 'DC‑IN', 150, 150, 9); A.silk(c, 'DIMM1', 265, 240, 9); A.silk(c, 'FAN', 370, 122, 8); A.silk(c, 'BATT', 372, 388, 8);
        }
      },
      {
        id: 'jack', name: 'Conector de carga', kind: 'module', rides: 'pcb', shape: { x: 44, y: 112, w: 86, h: 60 }, z: 15, under: ['bottom'], tool: ['hand', 'tweezers'], price: 4, defectLevel: 9,
        pads: [{ x: 60, y: 102, r: 10 }, { x: 116, y: 102, r: 10 }, { x: 60, y: 182, r: 10 }, { x: 116, y: 182, r: 10 }], heat: 'iron',
        meter: { label: 'Entrada de carga', ok: '19.5 V ⎓ estable', bad: '19.5 ⇄ 0 V — intermitente' },
        draw(c) {
          c.save(); A.shadow(c, 5, 3); c.fillStyle = A.lg(c, 44, 112, 44, 172, [[0, '#3a3d43'], [1, '#15161a']]); A.rr(c, 44, 112, 86, 60, 5); c.fill(); c.restore();
          A.metal(c, 38, 122, 30, 40, 4, { color: '#c3c7cd', blur: 2 });
          c.fillStyle = '#060606'; A.circle(c, 52, 142, 11); c.fill(); c.fillStyle = '#d8c46a'; A.circle(c, 52, 142, 3.5); c.fill();
          A.text(c, 'DC', 98, 142, 12, 'rgba(255,255,255,.3)', 'center', '700');
        }
      },
      {
        id: 'fan', name: 'Ventilador', kind: 'module', shape: { x: 400, y: 90, w: 140, h: 140 }, z: 20, under: ['bottom'], needs: ['pcb'], tool: ['hand', 'tweezers'], price: 12, defectLevel: 0,
        meter: { label: 'Motor del ventilador', ok: '9 Ω — bobinado OK', bad: 'OL — bobina abierta' },
        draw(c, st) { A.fan(c, 470, 160, 70, { dusty: st.dirty, broken: st.faulty, ang: 0.9 }); }
      },
      S('lf1', 412, 102, 8, 'ph', 'fan', ['bottom'], 26), S('lf2', 528, 218, 8, 'ph', 'fan', ['bottom'], 26),
      plug({ id: 'fanPlug', name: 'Conector del ventilador', x: 346, y: 86, w: 40, h: 24, of: 'fan', host: 'pcb', needs: ['pcb'], tiny: true, under: ['bottom'], from: [404, 106], rest: [376, 128], bend: [0, -6], colors: ['#d22', '#111', '#e9c21c'], z: 22 }),
      {
        id: 'ram', name: 'Módulo de RAM', kind: 'module', shape: { x: 148, y: 252, w: 232, h: 88 }, z: 20, under: ['bottom'], needs: ['pcb'], tool: ['hand'], price: 22, defectLevel: 9,
        draw(c) {
          A.pcb(c, 'ram', 148, 252, 232, 88, { color: 'green', r: 3, traces: 6, buses: 0 });
          for (let i = 0; i < 4; i++) A.ic(c, 170 + i * 50, 264, 38, 34, { pins: 'none', label: 'K4A' });
          A.sticker(c, 170, 304, 150, 26, ['DDR4 8GB 3200', 'SO‑DIMM'], { size: 9 });
          c.fillStyle = '#d8c46a'; for (let i = 0; i < 20; i++) c.fillRect(150, 256 + i * 4.1, 6, 2.6);
          A.metal(c, 372, 254, 12, 22, 2, { blur: 0 }); A.metal(c, 372, 316, 12, 22, 2, { blur: 0 });
        }
      },
      {
        id: 'battery', name: 'Batería', kind: 'module', shape: { x: 70, y: 440, w: 460, h: 290 }, z: 20, under: ['bottom'], tool: ['hand', 'spudger'], price: 38, defectLevel: 9,
        meter: { label: 'Batería (3 celdas)', ok: '11.4 V ⎓', bad: '2.7 V ⎓ — no retiene carga' },
        draw(c) { A.battery(c, 70, 440, 460, 290, { label: 'Li‑Po 11.4V', cap: '4600 mAh  52 Wh', tape: false }); }
      },
      S('lb1', 88, 458, 9, 'ph', 'battery', ['bottom'], 26), S('lb2', 512, 458, 9, 'ph', 'battery', ['bottom'], 26),
      S('lp1', 70, 386, 8, 'ph', 'pcb', ['bottom'], 12), S('lp2', 530, 386, 8, 'ph', 'pcb', ['bottom'], 12), S('lp3', 276, 96, 8, 'ph', 'pcb', ['bottom'], 12),
      plug({ id: 'batPlug', name: 'Conector de batería', x: 258, y: 370, w: 84, h: 30, of: 'battery', host: 'pcb', needs: ['pcb'], under: ['bottom'], from: [300, 444], rest: [392, 424], colors: ['#d22', '#d22', '#e9e9e9', '#111', '#111'], z: 22 }),
      {
        id: 'bottom', name: 'Tapa inferior', kind: 'cover', shape: { x: 30, y: 40, w: 540, h: 760 }, z: 50, tool: ['spudger'],
        draw(c) {
          A.metal(c, 30, 40, 540, 760, 24, { color: '#989ea6', blur: 20 });
          for (let r = 0; r < 4; r++) for (let q = 0; q < 14; q++) { c.fillStyle = '#0c0c0d'; A.rr(c, 126 + q * 25, 116 + r * 15, 18, 6, 3); c.fill(); }
          [[72, 92], [438, 92], [72, 742], [438, 742]].forEach((p) => { c.fillStyle = '#1b1c1f'; A.rr(c, p[0], p[1], 90, 15, 7); c.fill(); });
          A.sticker(c, 210, 400, 180, 70, ['NOTEBOOK LT‑15', 'INPUT 19.5V ⎓ 3.33A', 'S/N 5CD‑204‑88K1'], { color: '#c6c9cd' });
        }
      },
      S('b1', 56, 66, 10, 'ph', 'bottom'), S('b2', 300, 58, 10, 'ph', 'bottom'), S('b3', 544, 66, 10, 'ph', 'bottom'), S('b4', 48, 420, 10, 'ph', 'bottom'),
      S('b5', 552, 420, 10, 'ph', 'bottom'), S('b6', 56, 774, 10, 'ph', 'bottom'), S('b7', 300, 782, 10, 'ph', 'bottom'), S('b8', 544, 774, 10, 'ph', 'bottom')
    ]
  });

  /* =====================================================================
     7 · PLACA BASE DE PC
     ===================================================================== */
  function fet(c, x, y) {
    A.metal(c, x + 4, y - 8, 38, 20, 2, { color: '#c3c7cd', blur: 2 });
    c.save(); A.shadow(c, 3, 2); c.fillStyle = A.lg(c, x, y, x + 46, y + 44, [[0, '#35363a'], [1, '#141416']]); A.rr(c, x, y + 6, 46, 38, 3); c.fill(); c.restore();
    c.fillStyle = '#c8ccd2'; c.fillRect(x + 6, y + 44, 6, 10); c.fillRect(x + 34, y + 44, 6, 10);
    A.text(c, '4C10N', x + 23, y + 25, 8, 'rgba(210,210,215,.55)', 'center', '500');
  }
  const capPart = (id, y) => ({
    id, name: 'Condensador ' + id.toUpperCase(), kind: 'module', shape: { cx: 475, cy: y, r: 23 }, z: 15, tool: ['hand', 'tweezers'], price: 0.6, defectLevel: 0,
    pads: [{ x: 437, y, r: 9 }, { x: 513, y, r: 9 }], heat: 'iron',
    meter: { label: 'Condensador 820 µF', ok: 'ESR 0.02 Ω — OK', bad: 'ESR 4.7 Ω — seco' },
    draw(c, st) { A.elcap(c, 475, y, 23, { bulged: st.faulty, sleeve: '#3a2a12' }); }
  });
  const mlccPart = (id, x) => ({
    id, name: 'Condensador cerámico ' + id.toUpperCase(), kind: 'module', shape: { x: x - 13, y: 336, w: 26, h: 16 }, z: 15, tool: ['tweezers'], price: 0.1, defectLevel: 2,
    pads: [{ x, y: 344, r: 18 }], heat: 'hotair',
    meter: { label: 'MLCC línea de 12 V', ok: 'OL — sin corto', bad: '0.4 Ω — ¡CORTO!' },
    footprint(c) { c.fillStyle = '#d9bb62'; c.fillRect(x - 13, 337, 8, 14); c.fillRect(x + 5, 337, 8, 14); },
    draw(c) { A.smd(c, x - 13, 336, 26, 16, 'c'); },
    defect(c) { A.crack(c, x, 344, 14, G.hash(id)); }
  });
  const MOBO = def({
    id: 'mobo', name: 'Placa base de PC', w: 640, h: 860,
    base() { },
    parts: [
      {
        id: 'pcb', name: 'Placa base', kind: 'board', fixed: true, shape: { x: 20, y: 20, w: 600, h: 820 }, z: 5,
        draw(c) {
          A.pcb(c, 'mobo', 20, 20, 600, 820, { color: 'black', r: 6, buses: 14, traces: 150 });
          [[38, 34], [602, 34], [38, 826], [602, 826], [320, 440], [602, 440]].forEach((p) => A.mhole(c, p[0], p[1], 9));
          // puertos traseros
          A.metal(c, 22, 50, 74, 56, 3, { color: '#c3c7cd' }); c.fillStyle = '#1a4fa0'; c.fillRect(30, 58, 58, 16); c.fillRect(30, 82, 58, 16);
          A.metal(c, 22, 114, 74, 44, 3, { color: '#c3c7cd' }); c.fillStyle = '#0b0b0c'; A.rr(c, 30, 124, 58, 24, 4); c.fill();
          A.metal(c, 22, 166, 74, 70, 3, { color: '#c3c7cd' }); c.fillStyle = '#0b0b0c'; c.fillRect(32, 174, 54, 26); c.fillStyle = '#1a4fa0'; c.fillRect(30, 208, 58, 18);
          c.save(); A.shadow(c, 4, 2); c.fillStyle = '#1b1c1f'; A.rr(c, 22, 246, 74, 78, 4); c.fill(); c.restore();
          ['#6fc25a', '#e86aa0', '#5aa0e8'].forEach((col, i) => { c.fillStyle = col; A.circle(c, 59, 262 + i * 24, 9); c.fill(); c.fillStyle = '#0b0b0c'; A.circle(c, 59, 262 + i * 24, 4); c.fill(); });
          // disipador superior VRM
          A.fins(c, 240, 46, 190, 52, { dir: 'v', color: '#5d636c' });
          // zócalo CPU
          A.metal(c, 236, 116, 198, 198, 8, { color: '#aeb3ba' });
          c.fillStyle = '#e8e2d2'; A.rr(c, 252, 132, 166, 166, 4); c.fill();
          c.fillStyle = '#c9a94e'; for (let r = 0; r < 24; r++) for (let q = 0; q < 24; q++) { if (r > 9 && r < 14 && q > 9 && q < 14) continue; c.fillRect(258 + q * 6.5, 138 + r * 6.5, 3, 3); }
          c.strokeStyle = '#8d9299'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(440, 126); c.lineTo(440, 300); c.lineTo(424, 312); c.stroke();
          // bobinas
          for (let i = 0; i < 6; i++) { c.save(); A.shadow(c, 3, 2); c.fillStyle = A.lg(c, 190, 0, 226, 0, [[0, '#7b8088'], [1, '#474b52']]); A.rr(c, 190, 98 + i * 40, 36, 34, 4); c.fill(); c.restore(); A.text(c, 'R22', 208, 115 + i * 40, 9, 'rgba(255,255,255,.5)', 'center', '600'); }
          // MOSFET decorativos bajo el disipador
          fet(c, 122, 112); fet(c, 122, 254);
          A.smdRow(c, 118, 316, 3, 20, 0, 14, 8, ['c', 'r', 'c']);
          // ranuras RAM
          [540, 576].forEach((x, i) => {
            c.save(); A.shadow(c, 4, 2); c.fillStyle = i ? '#26282c' : '#3a3d43'; A.rr(c, x, 86, 24, 340, 3); c.fill(); c.restore();
            c.fillStyle = '#0a0a0b'; c.fillRect(x + 9, 96, 6, 320); c.fillStyle = '#e8e2d2'; c.fillRect(x + 2, 84, 20, 10); c.fillRect(x + 2, 418, 20, 10);
          });
          A.pcb(c, 'dimm', 545, 100, 14, 312, { color: 'green', r: 1, traces: 0, buses: 0 });
          // ATX 24 pines
          c.save(); A.shadow(c, 4, 2); c.fillStyle = '#e8e2d2'; A.rr(c, 588, 470, 28, 190, 3); c.fill(); c.restore();
          c.fillStyle = '#1c1c1c'; for (let i = 0; i < 12; i++) { c.fillRect(592, 476 + i * 15, 8, 9); c.fillRect(604, 476 + i * 15, 8, 9); }
          // PCIe
          [[110, 470, 440], [110, 560, 160], [110, 770, 440]].forEach((s) => {
            c.save(); A.shadow(c, 4, 2); c.fillStyle = '#1d1e22'; A.rr(c, s[0], s[1], s[2], 24, 3); c.fill(); c.restore();
            c.fillStyle = '#c9a94e'; for (let x = s[0] + 8; x < s[0] + s[2] - 8; x += 5) c.fillRect(x, s[1] + 9, 2.4, 6);
            c.fillStyle = '#e8e2d2'; c.fillRect(s[0] + s[2] - 8, s[1] - 3, 12, 30);
          });
          // M.2
          A.pcb(c, 'm2', 300, 512, 230, 36, { color: 'blue', r: 2, traces: 5, buses: 0 }); A.sticker(c, 310, 517, 150, 26, ['NVMe 1TB', 'M.2 2280'], { size: 9 }); A.screw(c, 522, 530, 6, 'ph');
          // chipset (con js/devices7.js su disipador es una pieza desmontable y el chip va debajo)
          if (!MOBO.byId.pchsink) A.fins(c, 396, 600, 124, 124, { dir: 'h', color: '#4a4f58' });
          // SATA
          for (let i = 0; i < 4; i++) { c.save(); A.shadow(c, 3, 2); c.fillStyle = '#17181b'; A.rr(c, 560, 680 + i * 34, 52, 26, 3); c.fill(); c.restore(); c.fillStyle = '#c9a94e'; c.fillRect(568, 690 + i * 34, 30, 3); }
          // audio y cabeceras
          for (let i = 0; i < 4; i++) A.elcap(c, 52 + i * 28, 716 + (i % 2) * 26, 11, { sleeve: '#b8902a' });
          A.ic(c, 44, 640, 44, 44, { label: 'ALC' });
          c.fillStyle = '#17181b'; A.rr(c, 396, 804, 150, 22, 2); c.fill(); c.fillStyle = '#d8c46a'; for (let i = 0; i < 10; i++) { c.fillRect(402 + i * 14, 808, 4, 4); c.fillRect(402 + i * 14, 818, 4, 4); }
          A.ic(c, 250, 398, 60, 40, { pins: 'dual', n: 8, label: 'PWM' }); A.ic(c, 120, 600, 54, 54, { label: 'SIO' });
          A.smdRow(c, 330, 404, 6, 22, 0, 14, 8, ['c', 'r', 'c', 'd']); A.smdRow(c, 210, 600, 2, 0, 18, 18, 9, ['r', 'c']);
          A.text(c, 'TITAN B‑550M', 258, 726, 26, 'rgba(240,240,235,.75)', 'left', '800');
          A.silk(c, 'ATX12V · DDR4 · PCIe 4.0', 334, 752, 10, 'left');
          A.silk(c, 'C211', 262, 364, 8); A.silk(c, 'C212', 312, 364, 8); A.silk(c, 'C213', 362, 364, 8); A.silk(c, 'C214', 412, 364, 8);
          A.silk(c, 'EC1', 475, 110, 8); A.silk(c, 'U17', 201, 766, 8); A.silk(c, 'BAT1', 250, 600, 9); A.silk(c, 'CPU_FAN', 470, 60, 8);
        }
      },
      {
        id: 'fet', name: 'MOSFET de la fuente (VRM)', kind: 'module', shape: { x: 122, y: 176, w: 46, h: 56 }, z: 15, under: ['heatsink'], tool: ['tweezers', 'hand'], price: 1.2, defectLevel: 0,
        pads: [{ x: 145, y: 166, r: 10 }, { x: 130, y: 240, r: 9 }, { x: 160, y: 240, r: 9 }], heat: 'iron',
        meter: { label: 'MOSFET (drenador‑fuente)', ok: '0.52 V — diodo OK', bad: '0.00 V — ¡CORTO!' },
        draw(c) { fet(c, 122, 180); },
        defect(c) { A.burn(c, 146, 204, 30); }
      },
      capPart('c1', 140), capPart('c2', 215), capPart('c3', 290),
      mlccPart('m1', 262), mlccPart('m2', 312), mlccPart('m3', 362), mlccPart('m4', 412),
      {
        id: 'cmos', name: 'Pila CR2032', kind: 'module', shape: { cx: 250, cy: 650, r: 36 }, z: 20, tool: ['hand', 'spudger'], price: 1, defectLevel: 9,
        meter: { label: 'Pila CR2032', ok: '3.05 V ⎓', bad: '0.42 V ⎓' },
        footprint(c) { c.fillStyle = '#17181b'; A.circle(c, 250, 650, 40); c.fill(); c.fillStyle = '#c9a94e'; A.circle(c, 250, 650, 16); c.fill(); },
        draw(c) {
          c.save(); A.shadow(c, 5, 3); c.fillStyle = '#17181b'; A.circle(c, 250, 650, 40); c.fill(); c.restore();
          c.fillStyle = A.rg(c, 250, 650, 4, 34, [[0, '#ffffff'], [0.6, '#c4c8ce'], [1, '#858a92']], 238, 636); A.circle(c, 250, 650, 33); c.fill();
          A.text(c, '+ CR2032', 250, 644, 10, '#555', 'center', '700'); A.text(c, '3V', 250, 660, 10, '#666', 'center', '600');
          A.metal(c, 276, 640, 16, 20, 2, { blur: 2 });
        }
      },
      {
        id: 'bios', name: 'Chip de BIOS', kind: 'module', shape: { x: 172, y: 704, w: 58, h: 46 }, z: 15, tool: ['tweezers'], price: 3.5, defectLevel: 2,
        pads: [{ x: 201, y: 727, r: 30 }], heat: 'hotair',
        footprint(c) { c.fillStyle = '#d9bb62'; for (let i = 0; i < 4; i++) { c.fillRect(178 + i * 13, 698, 6, 10); c.fillRect(178 + i * 13, 746, 6, 10); } },
        draw(c) { A.ic(c, 172, 704, 58, 46, { pins: 'dual', n: 4, label: 'BIOS', sub: '25Q128' }); },
        defect(c) { A.burn(c, 214, 718, 9); A.crack(c, 198, 736, 22, 3); }
      },
      {
        id: 'heatsink', name: 'Disipador del VRM', kind: 'cover', shape: { x: 106, y: 90, w: 76, h: 250 }, z: 40, tool: ['hand'],
        draw(c) { A.fins(c, 106, 90, 76, 250, { dir: 'h', color: '#5d636c' }); }
      },
      S('v1', 144, 104, 10, 'ph', 'heatsink'), S('v2', 144, 326, 10, 'ph', 'heatsink')
    ]
  });

  /* =====================================================================
     AVERÍAS (encargos)
     ===================================================================== */
  G.faults = [
    { id: 'bulb-led', dev: 'bulb', part: 'disc', tools: ['ph'], price: 6, tier: 1, sym: 'No enciende',
      diag: 'Lo habitual: un LED del disco fundido o el driver muerto.',
      lines: ['Esta bombilla dejó de encender de un día para otro. Me da rabia tirarla, ¿tiene arreglo?', 'Se fundió con dos meses. Si se puede reparar, prefiero no generar más basura.'] },
    { id: 'bulb-driver', dev: 'bulb', part: 'driver', tools: ['ph'], price: 7, tier: 1, sym: 'Parpadea y se apaga',
      diag: 'Parpadeo: suele ser el condensador del driver o un LED abierto.',
      lines: ['Parpadea como una discoteca y a los diez minutos se apaga.', 'Hace un zumbido, parpadea y muere. ¿Se puede mirar?'] },
    { id: 'remote-cells', dev: 'remote', part: 'cells', tools: [], price: 5, tier: 1, sym: 'No responde',
      diag: 'Primero las pilas; después contactos y LED infrarrojo.',
      lines: ['El mando de la tele no hace nada. Mi nieto dice que es "de las pilas", pero yo no me aclaro.', 'No responde ningún botón. Lleva años en un cajón.'] },
    { id: 'mobo-cmos', dev: 'mobo', part: 'cmos', tools: [], price: 10, tier: 1, sym: 'Pierde la hora y la configuración',
      diag: 'Clásico de la pila CR2032 de la placa.',
      lines: ['Cada vez que enciendo el PC me pide la fecha y la hora. He sacado la placa para traérsela.', 'El ordenador se olvida de todo al apagarlo. ¿Será la placa?'] },
    { id: 'laptop-ram', dev: 'laptop', part: 'ram', tools: ['ph', 'spudger'], price: 45, tier: 2, sym: 'Pita 3 veces y pantalla negra',
      diag: 'Tres pitidos al arrancar: memoria RAM.',
      lines: ['Lo enciendo, pita tres veces y la pantalla se queda en negro.', 'Tres pitidos y nada más. Tengo el trabajo de fin de grado dentro…'] },
    { id: 'laptop-bat', dev: 'laptop', part: 'battery', tools: ['ph', 'spudger', 'multimeter'], price: 70, tier: 3, sym: 'Solo funciona enchufado',
      diag: 'Batería agotada o entrada de carga dañada: hay que medir.',
      lines: ['En cuanto lo desenchufo, se apaga. Así no es muy "portátil".', 'Marca 0 % y "no se está cargando". Solo aguanta con el cable.'] },
    { id: 'laptop-fan', dev: 'laptop', part: 'fan', tools: ['ph', 'spudger', 'tweezers'], price: 42, tier: 3, sym: 'Se calienta y se apaga solo',
      diag: 'Sobrecalentamiento: ventilador atascado o averiado.',
      lines: ['Quema por abajo y se apaga en mitad de las videollamadas.', 'Suena como un secador y luego se apaga de golpe.'] },
    { id: 'laptop-jack', dev: 'laptop', part: 'jack', fix: 'reflow', tools: ['ph', 'spudger', 'iron', 'lupa', 'multimeter'], price: 55, tier: 4, sym: 'Carga solo si muevo el cable',
      diag: 'Falso contacto: soldaduras agrietadas del conector de carga.',
      lines: ['Solo carga si sujeto el cable en una postura imposible.', 'El cargador baila y la carga va y viene.'] },
    { id: 'pad-battery', dev: 'pad', part: 'battery', tools: ['precision', 'spudger', 'multimeter'], price: 25, tier: 3, sym: 'No enciende ni carga',
      diag: 'Batería muerta o puerto USB dañado: hay que medir.',
      lines: ['El mando no enciende ni enchufado. Mi hijo está que trina.', 'Lo dejé cargando toda la noche y nada, muerto.'] },
    { id: 'pad-usb', dev: 'pad', part: 'usb', tools: ['precision', 'spudger', 'iron', 'multimeter'], price: 35, tier: 4, sym: 'No enciende ni carga',
      diag: 'Batería muerta o puerto USB dañado: hay que medir.',
      lines: ['No carga. Creo que alguien tiró del cable más de la cuenta…', 'El cable entra flojo y ya no carga de ninguna manera.'] },
    { id: 'pad-drift', dev: 'pad', part: ['stickL', 'stickR'], tools: ['precision', 'spudger', 'iron', 'multimeter'], price: 32, tier: 4, sym: 'El personaje se mueve solo (drift)',
      diag: 'Drift: un joystick descentrado. Mide ambos para saber cuál.',
      lines: ['El personaje anda solo. Así no hay quien juegue.', 'La cámara gira sin que toque nada. Dicen que es "drift".'] },
    { id: 'hh-battery', dev: 'handheld', part: 'battery', tools: ['precision', 'spudger'], price: 52, tier: 3, sym: 'La batería dura 20 min y la tapa abulta',
      diag: 'Batería hinchada: cambiar sin perforarla.',
      lines: ['La batería dura veinte minutos y la tapa de atrás está como abombada.', 'Ya no cierra bien por detrás y se apaga enseguida.'] },
    { id: 'hh-fan', dev: 'handheld', part: 'fan', tools: ['precision', 'spudger', 'tweezers'], price: 38, tier: 3, sym: 'Ruido y sobrecalentamiento',
      diag: 'Ventilador sucio o roto.',
      lines: ['Hace un ruido de carraca y se pone a hervir.', 'El ventilador rasca y el juego va a tirones.'] },
    { id: 'hh-usb', dev: 'handheld', part: 'usb', tools: ['precision', 'spudger', 'iron', 'lupa'], price: 55, tier: 4, sym: 'No carga, conector flojo',
      diag: 'Puerto USB‑C dañado: revisar con lupa y sustituir.',
      lines: ['Se me cayó mientras cargaba y ahora el conector baila.', 'No carga. Se ve algo raro dentro del puerto.'] },
    { id: 'phone-battery', dev: 'phone', part: 'battery', tools: ['precision', 'spudger', 'tweezers'], price: 38, tier: 3, sym: 'Se apaga con un 30 % de batería',
      diag: 'Batería degradada.',
      lines: ['Se apaga cuando aún marca un 30 %. Y en invierno, peor.', 'No me llega ni al mediodía y se apaga de golpe.'] },
    { id: 'phone-sub', dev: 'phone', part: 'sub', tools: ['precision', 'spudger', 'tweezers', 'multimeter'], price: 36, tier: 3, sym: 'No carga',
      diag: 'Placa de carga o batería: hay que medir.',
      lines: ['No carga con ningún cable. He probado cuatro.', 'Tengo que ponerlo en una postura rarísima para que cargue… y ya ni eso.'] },
    { id: 'phone-camera', dev: 'phone', part: 'camera', tools: ['precision', 'spudger', 'tweezers'], price: 48, tier: 3, sym: 'La cámara sale negra',
      diag: 'Módulo de cámara dañado por golpe.',
      lines: ['Se me cayó y ahora la cámara trasera sale en negro.', 'Las fotos salen con una raya enorme desde la caída.'] },
    { id: 'remote-spring', dev: 'remote', part: 'spring', tools: ['ph', 'spudger', 'iron'], price: 16, tier: 4, sym: 'No responde ni con pilas nuevas',
      diag: 'Contactos sulfatados o LED infrarrojo.',
      lines: ['Le he puesto pilas nuevas y sigue sin funcionar. Las viejas se habían "derretido".', 'Las pilas soltaron líquido hace tiempo. Ahora no va.'] },
    { id: 'remote-ir', dev: 'remote', part: 'ir', tools: ['ph', 'spudger', 'iron', 'multimeter'], price: 18, tier: 4, sym: 'No responde ni con pilas nuevas',
      diag: 'Contactos sulfatados o LED infrarrojo.',
      lines: ['Pilas nuevas y nada. Con la cámara del móvil no se ve la lucecita.', 'Funciona el piloto rojo pero la tele ni se inmuta.'] },
    { id: 'mobo-cap', dev: 'mobo', part: ['c1', 'c2', 'c3'], tools: ['iron'], price: 35, tier: 4, sym: 'Se reinicia sola',
      diag: 'Reinicios aleatorios: condensadores electrolíticos hinchados.',
      lines: ['El PC se reinicia cuando le da la gana. Un amigo me dijo que mirase "los condensadores".', 'Se cuelga y se reinicia solo. Tiene ya sus añitos.'] },
    { id: 'mobo-fet', dev: 'mobo', part: 'fet', tools: ['ph', 'iron', 'multimeter'], price: 60, tier: 4, sym: 'No arranca, olió a quemado',
      diag: 'Posible MOSFET del VRM en corto, bajo el disipador.',
      lines: ['Hizo "puf", olió a quemado y ya no arranca.', 'Saltó una chispa cerca del procesador y murió.'] },
    { id: 'mobo-mlcc', dev: 'mobo', part: ['m1', 'm2', 'm3', 'm4'], tools: ['hotair', 'tweezers', 'multimeter', 'microscope'], price: 90, tier: 5, sym: 'La fuente se protege y no arranca',
      diag: 'Corto en la línea de 12 V: un cerámico agrietado. Mide y confirma al microscopio.',
      lines: ['Le doy al botón, los ventiladores hacen un amago y se apaga.', 'La fuente hace "clic" y se corta. En otra placa funciona perfecta.'] },
    { id: 'mobo-bios', dev: 'mobo', part: 'bios', tools: ['hotair', 'tweezers', 'microscope'], price: 75, tier: 5, sym: 'No da imagen tras actualizar la BIOS',
      diag: 'Chip de BIOS dañado: sustituir por uno programado.',
      lines: ['Se fue la luz actualizando la BIOS. Ahora giran los ventiladores pero no da imagen.', 'Actualicé la BIOS y se quedó como un ladrillo.'] }
  ];
  // La fama del taller decide qué te traen: nadie deja un portátil en un local desconocido.
  // Un arreglo perfecto da +2 (+3 con precio amigo): un buen técnico tarda unos 3, 6 y 11 días en subir a los niveles 3, 4 y 5.
  G.TIERS = [0, 6, 20, 60, 130, 260];
  G.FAME_PRICE = 0.003; // lo que cada punto de fama ayuda a que acepten el precio caro
  G.CARO_MAX = 0.8;     // ni con toda la fama del mundo lo aceptan siempre
  G.CARO_WALK = 0.25;   // de los que no lo aceptan, los que se marchan sin regatear
  G.TIER_NAMES = ['', 'bombillas, mandos, ratones y teclados', 'portátiles, torres, routers y pequeños electrodomésticos', 'consolas, móviles, tablets, relojes y drones', 'soldadura de conectores, televisores y aparatos mojados', 'microsoldadura en placas base y tarjetas gráficas', 'reballing de chips gráficos y procesadores'];
  G.tierOf = (rep) => G.TIERS.filter((v) => rep >= v).length;
  G.RENT_DAYS = 3; // el alquiler se paga cada tantos días (lo que cuesta cada local está en js/shop.js)
  G.faultById = (id) => { const a = G.faultAlias && G.faultAlias[id]; return G.faults.find((f) => f.id === (a || id)); }; // faultAlias: averías que ya no existen (js/devices7.js)

  G.tools = [
    { id: 'hand', name: 'Manos', price: 0, desc: 'Para tapas, módulos y conectores grandes.' },
    { id: 'ph', name: 'Destornillador Phillips', price: 0, desc: 'Tornillos de estrella normales.' },
    { id: 'spudger', name: 'Palanca de plástico', price: 8, desc: 'Abre carcasas a presión y despega baterías sin dañarlas.' },
    { id: 'precision', name: 'Kit de precisión', price: 25, desc: 'Puntas Torx, tri‑punta y Phillips diminutas para consolas y móviles.' },
    { id: 'security', name: 'Puntas de seguridad', price: 38, desc: 'Tornillos antimanipulación: los llevan teles, consolas antiguas y pequeños electrodomésticos.' },
    { id: 'tweezers', name: 'Pinzas', price: 10, desc: 'Conectores y componentes diminutos.' },
    { id: 'brush', name: 'Brocha e isopropílico', price: 12, desc: 'Quita polvo y suciedad pegajosa. Muchas «averías» son solo mugre.' },
    { id: 'multimeter', name: 'Multímetro', price: 35, desc: 'Mide tensión, continuidad y cortos. Imprescindible para diagnosticar.' },
    { id: 'lupa', name: 'Lupa con luz', price: 22, desc: 'Revela soldaduras agrietadas y pines dañados.' },
    { id: 'iron', name: 'Soldador', price: 65, desc: 'Desuelda y suelda componentes. Mantén pulsado y suelta en la zona verde.' },
    { id: 'hotair', name: 'Estación de aire caliente', price: 140, desc: 'Para componentes SMD y chips de placas base.' },
    { id: 'microscope', name: 'Microscopio', price: 320, desc: 'Ve microfisuras invisibles a simple vista.' },
    { id: 'bga', name: 'Estación de reballing', price: 520, desc: 'Levanta y vuelve a soldar los chips grandes (BGA), los que llevan las bolas de estaño debajo. La reparación más cara del taller.' },
    // herramientas de rescate: no abren averías nuevas, arreglan lo que estropeó quien lo abrió antes
    { id: 'extract', rescue: true, name: 'Extractor de tornillos', price: 30, desc: 'Brocas de rosca inversa: sacan a la primera los tornillos con la cabeza comida y los pasados de rosca. Sin él, el comido sale a lo bruto y marca la carcasa.' },
    { id: 'polish', rescue: true, name: 'Kit de pulido', price: 26, desc: 'Pasta de pulir y discos de fieltro: borran las rayas que deja quien abre una carcasa con un cuchillo. Con él, también te traerán las rayadas: otro recargo que cobrar.' },
    { id: 'trace', rescue: true, name: 'Kit de reparación de pistas', price: 48, desc: 'Lápiz de fibra de vidrio e hilo de cobre: rascas la pista sulfatada, cortada o arrancada y le tiendes un puente con el soldador. Con él aceptarás los rescates más gordos (necesita el soldador).' }
  ];
  G.toolById = (id) => G.tools.find((t) => t.id === id);
  G._dev = { def, S, plug };
  // textos del manual que aporta cada tanda de aparatos (js/guide.js los recoge): DEV[id], PART['dev:pieza'], FAULT[id] = { why, see }, TITLE[id]
  G.man = { DEV: {}, PART: {}, FAULT: {}, TITLE: {} };
})();
