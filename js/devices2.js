/* Fix It Now — más aparatos: ratón, altavoz Bluetooth y consola de sobremesa (marcas ficticias) */
(function () {
  'use strict';
  const G = window.G, A = G.art, TAU = Math.PI * 2;
  const { def, S, plug } = G._dev;

  /* =====================================================================
     8 · RATÓN DE ORDENADOR (visto por debajo)
     ===================================================================== */
  function mousePath(k) {
    k.beginPath(); k.moveTo(260, 60);
    k.bezierCurveTo(430, 60, 476, 250, 470, 440); k.bezierCurveTo(464, 640, 380, 730, 260, 730);
    k.bezierCurveTo(140, 730, 56, 640, 50, 440); k.bezierCurveTo(44, 250, 90, 60, 260, 60); k.closePath();
  }
  function microsw(c, x, y) {
    c.save(); A.shadow(c, 4, 2); c.fillStyle = A.lg(c, x, y, x, y + 40, [[0, '#2c2e33'], [1, '#15161a']]); A.rr(c, x, y, 70, 40, 4); c.fill(); c.restore();
    c.fillStyle = '#c33'; A.rr(c, x + 24, y + 6, 22, 10, 3); c.fill();
    A.text(c, 'D2F‑01', x + 35, y + 29, 8, 'rgba(255,255,255,.4)', 'center', '600');
  }
  def({
    id: 'mouse', name: 'Ratón de ordenador', w: 520, h: 760,
    sil(c) { mousePath(c); c.fill(); },
    base(c) {
      A.wire(c, [[260, 70], [262, 40], [256, 8]], '#1b1c1f', 13);
      c.save(); A.shadow(c, 22, 8); mousePath(c); c.fillStyle = A.lg(c, 50, 60, 470, 730, [[0, '#2a2c31'], [1, '#131417']]); c.fill(); c.restore();
      c.save(); mousePath(c); c.clip(); c.strokeStyle = 'rgba(255,255,255,.05)'; c.lineWidth = 2;
      for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(70, 470 + i * 26); c.lineTo(450, 470 + i * 26); c.stroke(); }
      c.restore();
    },
    parts: [
      {
        id: 'pcb', name: 'Placa del ratón', kind: 'board', fixed: true, shape: { x: 110, y: 130, w: 300, h: 500 }, z: 5, under: ['base'],
        draw(c) {
          A.pcb(c, 'mouse', 110, 130, 300, 500, { color: 'green', r: 40 });
          A.ic(c, 216, 400, 88, 88, { label: 'PMW', sub: '3325' });
          c.fillStyle = '#0c0c0d'; A.circle(c, 260, 444, 16); c.fill(); c.fillStyle = 'rgba(200,40,40,.7)'; A.circle(c, 260, 444, 6); c.fill();
          A.ic(c, 150, 540, 60, 44, { pins: 'dual', n: 6, label: 'MCU' });
          A.smdRow(c, 300, 548, 4, 22, 0, 15, 9, ['c', 'r', 'c', 'r']); A.smdRow(c, 140, 330, 3, 0, 20, 18, 9, ['r', 'c']);
          A.silk(c, 'SW1', 165, 226, 9); A.silk(c, 'SW2', 355, 226, 9); A.silk(c, 'ENC', 260, 372, 9); A.silk(c, 'USB', 352, 300, 9); A.silk(c, 'M‑200 rev C', 260, 612, 10);
        }
      },
      {
        id: 'swL', name: 'Microinterruptor izquierdo', kind: 'module', shape: { x: 130, y: 172, w: 70, h: 40 }, z: 15, under: ['base'], tool: ['tweezers', 'hand'], price: 0.6, defectLevel: 9,
        pads: [{ x: 140, y: 160, r: 9 }, { x: 165, y: 160, r: 9 }, { x: 190, y: 160, r: 9 }], heat: 'iron',
        meter: { label: 'Clic izquierdo', ok: '0.2 Ω al pulsar — limpio', bad: 'rebotes: 0 ⇄ ∞ Ω' },
        draw(c) { microsw(c, 130, 172); }
      },
      {
        id: 'swR', name: 'Microinterruptor derecho', kind: 'module', shape: { x: 320, y: 172, w: 70, h: 40 }, z: 15, under: ['base'], tool: ['tweezers', 'hand'], price: 0.6, defectLevel: 9,
        pads: [{ x: 330, y: 160, r: 9 }, { x: 355, y: 160, r: 9 }, { x: 380, y: 160, r: 9 }], heat: 'iron',
        meter: { label: 'Clic derecho', ok: '0.2 Ω al pulsar — limpio', bad: 'rebotes: 0 ⇄ ∞ Ω' },
        draw(c) { microsw(c, 320, 172); }
      },
      {
        id: 'enc', name: 'Codificador de la rueda', kind: 'module', shape: { x: 226, y: 262, w: 68, h: 92 }, z: 15, under: ['base'], tool: ['tweezers', 'hand'], price: 0.8, defectLevel: 9,
        pads: [{ x: 214, y: 280, r: 9 }, { x: 214, y: 308, r: 9 }, { x: 214, y: 336, r: 9 }], heat: 'iron',
        meter: { label: 'Rueda (pulsos por vuelta)', ok: '24 pulsos — regular', bad: 'pulsos perdidos y dobles' },
        draw(c) {
          A.metal(c, 226, 262, 30, 92, 4, { color: '#c2c6cc', blur: 4 });
          c.fillStyle = A.lg(c, 256, 0, 294, 0, [[0, '#1a1b1e'], [0.5, '#4a4d54'], [1, '#141518']]); A.rr(c, 256, 268, 38, 80, 10); c.fill();
          c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 2; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(258, 274 + i * 8.5); c.lineTo(292, 274 + i * 8.5); c.stroke(); }
        }
      },
      {
        id: 'cable', name: 'Cable USB', kind: 'module', shape: { x: 222, y: 84, w: 76, h: 70 }, z: 18, under: ['base'], tool: ['hand'], price: 3, defectLevel: 0,
        meter: { label: 'Cable USB (continuidad)', ok: '4 hilos ✓ (bip)', bad: 'D+ cortado al doblar' },
        draw(c, st) {
          c.save(); A.shadow(c, 4, 2); c.fillStyle = A.lg(c, 222, 0, 298, 0, [[0, '#101113'], [0.5, '#3a3c41'], [1, '#101113']]); A.rr(c, 236, 84, 48, 70, 8); c.fill(); c.restore();
          c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 3; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(238, 94 + i * 9); c.lineTo(282, 94 + i * 9); c.stroke(); }
          if (st.faulty) { c.fillStyle = '#c98a3a'; A.rr(c, 246, 104, 28, 12, 3); c.fill(); c.strokeStyle = '#f0d27a'; c.lineWidth = 1.5; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(250 + i * 5, 104); c.lineTo(247 + i * 6, 94 - (i % 2) * 5); c.stroke(); } }
        }
      },
      plug({ id: 'cabPlug', name: 'Conector del cable', x: 318, y: 262, w: 68, h: 26, of: 'cable', under: ['base'], from: [262, 150], rest: [300, 222], bend: [26, -6], colors: ['#d22', '#fff', '#2a8a3a', '#111'], z: 22 }),
      {
        id: 'base', name: 'Base del ratón', kind: 'cover', shape: { x: 50, y: 60, w: 420, h: 670 }, z: 50, tool: ['hand'],
        draw(c) {
          c.save(); A.shadow(c, 18, 8); mousePath(c); c.fillStyle = A.lg(c, 60, 60, 460, 730, [[0, '#45484f'], [0.5, '#2e3036'], [1, '#1d1f23']]); c.fill(); c.restore();
          mousePath(c); c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 2; c.stroke();
          c.fillStyle = '#d9dade'; [[150, 92, 220, 30], [120, 676, 280, 30]].forEach((r) => { A.rr(c, r[0], r[1], r[2], r[3], 15); c.fill(); });
          c.fillStyle = '#0a0a0b'; A.rr(c, 232, 410, 56, 70, 10); c.fill(); c.fillStyle = 'rgba(210,40,40,.55)'; A.circle(c, 260, 445, 9); c.fill();
          A.sticker(c, 160, 520, 200, 84, ['OPTICAL MOUSE M‑200', '5V ⎓ 100mA  DPI 800‑6400', 'S/N M2‑481207'], { color: '#cfcfcb' });
          c.fillStyle = '#0c0c0d'; A.rr(c, 236, 300, 48, 22, 6); c.fill(); c.fillStyle = '#3ad07a'; A.rr(c, 262, 304, 18, 14, 4); c.fill();
        }
      },
      S('k1', 150, 420, 12, 'ph', 'base'), S('k2', 370, 420, 12, 'ph', 'base'), S('k3', 260, 640, 12, 'ph', 'base')
    ]
  });

  /* =====================================================================
     9 · ALTAVOZ BLUETOOTH
     ===================================================================== */
  function cone(c, x, y, r, torn) {
    A.metal(c, x - r, y - r, r * 2, r * 2, r, { color: '#3a3d43', blur: 6 });
    c.fillStyle = A.rg(c, x, y, r * 0.2, r * 0.92, [[0, '#1c1d20'], [0.55, '#34363b'], [0.9, '#15161a'], [1, '#2a2c31']]); A.circle(c, x, y, r * 0.9); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = r * 0.07; A.circle(c, x, y, r * 0.78); c.stroke();
    c.fillStyle = A.rg(c, x, y, 2, r * 0.3, [[0, '#5a5d64'], [1, '#202226']], x - r * 0.08, y - r * 0.08); A.circle(c, x, y, r * 0.3); c.fill();
    if (torn) { A.crack(c, x + r * 0.25, y - r * 0.1, r * 0.75, 7); A.crack(c, x + r * 0.1, y + r * 0.3, r * 0.5, 3); }
  }
  def({
    id: 'speaker', name: 'Altavoz Bluetooth', w: 760, h: 500,
    base(c) {
      A.shell(c, 20, 50, 720, 400, 70, '#1e2a3c');
      c.fillStyle = '#0e1014'; A.rr(c, 44, 74, 672, 352, 52); c.fill();
      // radiador pasivo
      c.fillStyle = A.rg(c, 610, 250, 10, 80, [[0, '#3a3d44'], [0.7, '#1b1c20'], [1, '#2c2e33']]); A.rr(c, 560, 110, 110, 280, 50); c.fill();
      A.text(c, 'BASS', 615, 250, 11, 'rgba(255,255,255,.18)', 'center', '700');
    },
    parts: [
      {
        id: 'pcb', name: 'Placa del amplificador', kind: 'board', fixed: true, shape: { x: 330, y: 280, w: 210, h: 130 }, z: 5, under: ['grille'],
        draw(c) {
          A.pcb(c, 'spk', 330, 280, 210, 130, { color: 'blue', r: 10 });
          if (!G.devices.speaker.byId.amp) A.ic(c, 350, 300, 56, 44, { pins: 'dual', n: 6, label: 'AMP', sub: 'D‑15W' }); // con js/devices7.js el amplificador es una pieza
          A.ic(c, 470, 296, 44, 44, { label: 'BT' });
          A.elcap(c, 438, 318, 13, {}); A.smdRow(c, 352, 362, 4, 20, 0, 14, 8, ['c', 'r', 'c', 'r']);
          A.silk(c, 'SPK', 350, 400, 9, 'left'); A.silk(c, 'BAT', 520, 356, 9, 'right'); A.silk(c, 'USB', 468, 364, 9);
        }
      },
      {
        id: 'drv', name: 'Altavoz (driver)', kind: 'module', shape: { cx: 190, cy: 250, r: 124 }, z: 20, under: ['grille'], tool: ['hand'], price: 9, defectLevel: 0,
        meter: { label: 'Bobina del altavoz', ok: '4.1 Ω', bad: 'OL — bobina abierta' },
        draw(c, st) { cone(c, 190, 250, 124, st.faulty); }
      },
      S('d1', 102, 162, 10, 'ph', 'drv', ['grille'], 26), S('d2', 278, 162, 10, 'ph', 'drv', ['grille'], 26),
      S('d3', 102, 338, 10, 'ph', 'drv', ['grille'], 26), S('d4', 278, 338, 10, 'ph', 'drv', ['grille'], 26),
      plug({ id: 'drvPlug', name: 'Conector del altavoz', x: 336, y: 380, w: 44, h: 24, of: 'drv', under: ['grille'], from: [282, 310], rest: [316, 346], bend: [6, 10], z: 28 }),
      {
        id: 'battery', name: 'Batería', kind: 'module', shape: { x: 336, y: 100, w: 200, h: 150 }, z: 20, under: ['grille'], tool: ['spudger', 'hand'], price: 7, defectLevel: 9,
        meter: { label: 'Batería (2 × 18650)', ok: '7.9 V ⎓', bad: '2.3 V ⎓ — agotada' },
        draw(c) { A.battery(c, 336, 100, 200, 150, { label: 'Li‑ion 7.4V', cap: '2600 mAh  19 Wh' }); }
      },
      plug({ id: 'batPlug', name: 'Conector de batería', x: 490, y: 370, w: 44, h: 26, of: 'battery', under: ['grille'], from: [520, 248], rest: [540, 300], bend: [16, 0], z: 22 }),
      {
        id: 'usb', name: 'Puerto USB‑C', kind: 'module', shape: { x: 420, y: 384, w: 60, h: 46 }, z: 15, under: ['grille'], tool: ['tweezers', 'hand'], price: 1.2, defectLevel: 9,
        pads: [{ x: 410, y: 378, r: 8 }, { x: 490, y: 378, r: 8 }, { x: 432, y: 372, r: 8 }, { x: 468, y: 372, r: 8 }], heat: 'iron',
        meter: { label: 'Entrada USB (VBUS)', ok: '5.01 V ⎓', bad: '0.00 V ⎓' },
        draw(c) { A.usbc(c, 420, 384, 60, 46, { mouth: 'bottom' }); }
      },
      {
        id: 'grille', name: 'Rejilla frontal', kind: 'cover', shape: { x: 44, y: 74, w: 672, h: 352 }, z: 50, tool: ['spudger'],
        draw(c) {
          c.save(); A.shadow(c, 10, 4); c.fillStyle = A.lg(c, 44, 74, 716, 426, [[0, '#3b4a63'], [1, '#222c3d']]); A.rr(c, 44, 74, 672, 352, 52); c.fill(); c.restore();
          c.save(); A.rr(c, 44, 74, 672, 352, 52); c.clip(); c.fillStyle = 'rgba(0,0,0,.42)';
          for (let y = 0; y < 30; y++) for (let x = 0; x < 56; x++) { A.circle(c, 54 + x * 12 + (y % 2) * 6, 84 + y * 11.4, 3.2); c.fill(); }
          c.restore();
          c.fillStyle = '#c9ccd2'; A.rr(c, 330, 228, 100, 44, 8); c.fill(); A.text(c, 'BOOMIO', 380, 251, 17, '#27303f', 'center', '800');
        }
      }
    ]
  });

  /* =====================================================================
     10 · CONSOLA DE SOBREMESA
     ===================================================================== */
  def({
    id: 'console', name: 'Consola de sobremesa', w: 760, h: 640,
    base(c) {
      A.shell(c, 20, 40, 720, 560, 34, '#1b1c20');
      c.fillStyle = '#0c0d0f'; A.rr(c, 40, 60, 680, 520, 22); c.fill();
      c.fillStyle = '#060607'; for (let i = 0; i < 16; i++) { A.rr(c, 300 + i * 26, 44, 14, 10, 3); c.fill(); }
    },
    parts: [
      {
        id: 'pcb', name: 'Placa base', kind: 'board', fixed: true, shape: { x: 290, y: 70, w: 420, h: 500 }, z: 5, under: ['top'],
        draw(c) {
          A.pcb(c, 'console', 290, 70, 420, 500, { color: 'green', r: 12 });
          const more = G.devices.console.byId; // js/devices7.js convierte el disipador y el chip HDMI en piezas desmontables
          if (!more.sink) { A.fins(c, 470, 330, 220, 220, {}); A.metal(c, 540, 400, 80, 80, 6, { color: '#b98a4a' }); }
          A.ic(c, 320, 420, 70, 70, { label: 'SSD', sub: 'CTRL' }); A.ic(c, 320, 510, 96, 40, { pins: 'dual', n: 10, label: 'NAND 512G' });
          if (!more.vid) A.ic(c, 610, 190, 56, 56, { label: 'HDMI', sub: 'TX' });
          A.smdRow(c, 600, 110, 5, 0, 15, 16, 8, ['c', 'r', 'c']);
          [0, 1, 2].forEach((i) => A.elcap(c, 322 + i * 34, 380, 13, {}));
          A.silk(c, 'NOVA‑MB 1.3', 380, 96, 11, 'left'); A.silk(c, 'FAN', 322, 300, 9, 'left'); A.silk(c, 'PWR', 304, 196, 9, 'left'); A.silk(c, 'HDMI OUT', 560, 150, 9);
        }
      },
      {
        id: 'hdmi', name: 'Puerto HDMI', kind: 'module', shape: { x: 520, y: 58, w: 96, h: 58 }, z: 15, under: ['top'], tool: ['tweezers', 'hand'], price: 3.5, defectLevel: 1,
        pads: [{ x: 510, y: 96, r: 9 }, { x: 626, y: 96, r: 9 }, { x: 544, y: 128, r: 9 }, { x: 592, y: 128, r: 9 }], heat: 'iron',
        meter: { label: 'HDMI (detección de pantalla)', ok: '5.0 V ⎓ — HPD OK', bad: '0.3 V ⎓ — sin HPD' },
        draw(c) {
          A.metal(c, 520, 58, 96, 58, 4, { color: '#c3c7cd', blur: 4 });
          c.fillStyle = '#0a0a0b'; c.beginPath(); c.moveTo(530, 66); c.lineTo(606, 66); c.lineTo(606, 82); c.lineTo(596, 92); c.lineTo(540, 92); c.lineTo(530, 82); c.closePath(); c.fill();
          c.fillStyle = '#d8c46a'; for (let i = 0; i < 9; i++) c.fillRect(538 + i * 7, 74, 4, 6);
        },
        defect(c) { c.fillStyle = '#d8c46a'; c.save(); c.translate(560, 76); c.rotate(0.6); c.fillRect(0, 0, 4, 12); c.restore(); A.crack(c, 568, 86, 30, 5); A.burn(c, 590, 78, 9); }
      },
      {
        id: 'psu', name: 'Fuente de alimentación', kind: 'module', shape: { x: 56, y: 80, w: 214, h: 250 }, z: 20, under: ['top'], tool: ['hand'], price: 26, defectLevel: 9,
        meter: { label: 'Fuente (salida 12 V)', ok: '12.08 V ⎓', bad: '0.00 V ⎓' },
        draw(c) {
          A.metal(c, 56, 80, 214, 250, 8, { color: '#9aa0a8' });
          c.fillStyle = 'rgba(0,0,0,.45)'; for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) { A.rr(c, 74 + x * 20, 100 + y * 13, 12, 5, 2); c.fill(); }
          A.sticker(c, 76, 232, 174, 80, ['POWER SUPPLY PS‑160', 'IN 100‑240V~  OUT 12V ⎓ 13A', '⚠ NO ABRIR'], { color: '#e9e2c0' });
        }
      },
      S('q1', 70, 94, 10, 'ph', 'psu', ['top'], 26), S('q2', 256, 316, 10, 'ph', 'psu', ['top'], 26),
      plug({ id: 'psuPlug', name: 'Conector de la fuente', x: 300, y: 150, w: 56, h: 34, of: 'psu', under: ['top'], from: [268, 200], rest: [290, 240], bend: [10, -8], colors: ['#e9c21c', '#e9c21c', '#111', '#111'], z: 24 }),
      {
        id: 'fan', name: 'Ventilador', kind: 'module', shape: { cx: 164, cy: 460, r: 104 }, z: 20, under: ['top'], tool: ['hand', 'tweezers'], price: 14, defectLevel: 0,
        meter: { label: 'Motor del ventilador', ok: '18 Ω — bobinado OK', bad: 'OL — bobina abierta' },
        draw(c, st) { A.fan(c, 164, 460, 104, { dusty: st.dirty, broken: st.faulty, ang: 0.4 }); }
      },
      S('f1', 76, 372, 9, 'ph', 'fan', ['top'], 26), S('f2', 252, 548, 9, 'ph', 'fan', ['top'], 26),
      plug({ id: 'fanPlug', name: 'Conector del ventilador', x: 300, y: 310, w: 40, h: 24, of: 'fan', tiny: true, under: ['top'], from: [252, 400], rest: [282, 356], colors: ['#d22', '#111', '#e9c21c'], z: 24 }),
      {
        id: 'top', name: 'Tapa superior', kind: 'cover', shape: { x: 20, y: 40, w: 720, h: 560 }, z: 50, tool: ['spudger'],
        draw(c) {
          A.shell(c, 20, 40, 720, 560, 34, '#e7e8ea');
          c.fillStyle = 'rgba(0,0,0,.1)'; for (let i = 0; i < 24; i++) { A.rr(c, 70 + i * 26, 70, 14, 150, 7); c.fill(); }
          c.fillStyle = '#17181b'; A.rr(c, 20, 300, 720, 26, 0); c.fill(); c.fillStyle = '#3ad0ff'; A.rr(c, 660, 309, 40, 8, 4); c.fill();
          A.text(c, 'NOVA CUBE', 380, 470, 34, 'rgba(0,0,0,.2)', 'center', '800');
        }
      },
      S('t1', 52, 72, 12, 'torx', 'top'), S('t2', 708, 72, 12, 'torx', 'top'), S('t3', 52, 568, 12, 'torx', 'top'), S('t4', 708, 568, 12, 'torx', 'top')
    ]
  });

  /* ---------- averías nuevas ---------- */
  G.faults.push(
    { id: 'mouse-dirty', dev: 'mouse', part: 'pcb', fix: 'clean', tools: ['ph', 'brush'], price: 10, tier: 1, sym: 'El puntero va a saltos',
      diag: 'Sensor óptico sucio o placa llena de pelusa: abrir y limpiar.',
      lines: ['El puntero va a trompicones, como si tuviera hipo.', 'Desayuno encima del teclado y el ratón ya no apunta donde quiero.'] },
    { id: 'laptop-dust', dev: 'laptop', part: 'fan', fix: 'clean', tools: ['ph', 'spudger', 'brush'], price: 24, tier: 2, sym: 'Se calienta y se apaga solo',
      diag: 'Sobrecalentamiento: ventilador atascado o averiado.',
      lines: ['Se pone a soplar como loco y al rato se apaga.', 'Lo uso en la cama, encima del edredón. ¿Tendrá algo que ver?'] },
    { id: 'hh-dust', dev: 'handheld', part: 'fan', fix: 'clean', tools: ['precision', 'spudger', 'brush'], price: 22, tier: 3, sym: 'Ruido y sobrecalentamiento',
      diag: 'Ventilador ruidoso: puede estar roto o solo lleno de polvo.',
      lines: ['Sopla aire caliente y huele a polvo quemado.', 'La llevo siempre en la mochila, sin funda. Ahora ruge.'] },
    { id: 'con-dust', dev: 'console', part: 'fan', fix: 'clean', tools: ['precision', 'spudger', 'brush'], price: 26, tier: 3, sym: 'Ruge como un avión y se apaga',
      diag: 'Sobrecalentamiento: ventilador roto o colmatado de polvo.',
      lines: ['Tengo gato. La consola está en el suelo. Hace un ruido infernal.', 'Lleva cinco años en el mueble de la tele sin abrirse nunca.'] },
    { id: 'pad-sticky', dev: 'pad', part: 'pcb', fix: 'clean', tools: ['precision', 'spudger', 'brush'], price: 20, tier: 3, sym: 'Los botones se quedan pegados',
      diag: 'Algo se ha derramado dentro o los joysticks están gastados.',
      lines: ['Se me cayó un refresco encima. Solo un poco. Bueno, medio vaso.', 'Los botones se quedan hundidos y el personaje hace lo que quiere.'] },
    { id: 'mouse-cable', dev: 'mouse', part: 'cable', tools: ['ph'], price: 9, tier: 1, sym: 'Se desconecta al mover el cable',
      diag: 'Cable pelado a la salida del ratón: se cambia entero.',
      lines: ['El ratón se desconecta cada vez que lo muevo. El cable está pelado justo donde sale.', 'Hace "tu‑dún" de desconectar veinte veces al día. Me va a dar algo.', 'El gato se ha merendado el cable. ¿Se le puede poner otro?'] },
    { id: 'mouse-click', dev: 'mouse', part: ['swL', 'swR'], tools: ['ph', 'iron', 'multimeter'], price: 22, tier: 4, sym: 'Hace doble clic sin querer',
      diag: 'Doble clic fantasma: un microinterruptor gastado. Mide los dos.',
      lines: ['Hago un clic y me abre dos ventanas. Y al arrastrar, lo suelta todo.', 'Hace doble clic él solito. En las partidas es una ruina.'] },
    { id: 'mouse-wheel', dev: 'mouse', part: 'enc', tools: ['ph', 'iron', 'multimeter'], price: 20, tier: 4, sym: 'La rueda salta hacia atrás',
      diag: 'Codificador de la rueda gastado: sustituir.',
      lines: ['Bajo con la rueda y la página pega saltos hacia arriba.', 'La rueda hace lo que le da la gana. Leer un PDF es una tortura.'] },
    { id: 'spk-driver', dev: 'speaker', part: 'drv', tools: ['ph', 'spudger'], price: 26, tier: 2, sym: 'Suena rajado y distorsiona',
      diag: 'Cono o bobina del altavoz dañados: se ve al abrir.',
      lines: ['Desde la fiesta del sábado suena como una lata. Con los graves, peor.', 'Carraspea con cualquier canción. Creo que mi sobrino metió el dedo por la rejilla.', 'Se cayó a la piscina, lo sequé con arroz y ahora suena rajado.'] },
    { id: 'spk-battery', dev: 'speaker', part: 'battery', tools: ['ph', 'spudger', 'multimeter'], price: 28, tier: 3, sym: 'No enciende ni enchufado',
      diag: 'Batería agotada o puerto de carga dañado: hay que medir.',
      lines: ['Estuvo un año en el trastero y ya no enciende ni cargando.', 'La luz de carga parpadea dos segundos y se apaga. Muerto.'] },
    { id: 'spk-usb', dev: 'speaker', part: 'usb', tools: ['ph', 'spudger', 'iron', 'multimeter'], price: 34, tier: 4, sym: 'No enciende ni enchufado',
      diag: 'Batería agotada o puerto de carga dañado: hay que medir.',
      lines: ['Tropecé con el cable mientras cargaba. Desde entonces, nada.', 'El conector se mueve como un diente de leche y no carga.'] },
    { id: 'con-fan', dev: 'console', part: 'fan', tools: ['precision', 'spudger', 'ph', 'tweezers'], price: 45, tier: 3, sym: 'Ruge como un avión y se apaga',
      diag: 'Sobrecalentamiento: ventilador lleno de pelusa o roto.',
      lines: ['Suena como un avión despegando y a la media hora se apaga sola.', 'Sale un aviso de temperatura y se cierra el juego. Tenemos dos gatos, por si ayuda.'] },
    { id: 'con-psu', dev: 'console', part: 'psu', tools: ['precision', 'spudger', 'ph', 'multimeter'], price: 60, tier: 3, sym: 'No enciende, ni una luz',
      diag: 'Sin señales de vida: medir la salida de la fuente.',
      lines: ['Hubo tormenta, se fue la luz y ya no ha vuelto a encender.', 'Ni pitido ni luz. Y el cable de corriente lo he probado en otra.'] },
    { id: 'con-hdmi', dev: 'console', part: 'hdmi', tools: ['precision', 'spudger', 'iron', 'lupa'], price: 70, tier: 4, sym: 'Enciende pero no da imagen',
      diag: 'Puerto HDMI con pines doblados: revisar con lupa y sustituir.',
      lines: ['Enciende, se oye el menú, pero la tele dice "sin señal".', 'Mi hermano tiró del cable HDMI con la consola en marcha. Ahora, pantalla negra.'] }
  );

  /* ---------- una frase más por avería ---------- */
  const MORE = {
    'bulb-led': 'Es la del flexo de mi hija. Dice que sin esa luz no estudia, así que imagínate.',
    'bulb-driver': 'Parpadea justo cuando empieza la peli. Tiene un don.',
    'remote-cells': 'Mi marido le da golpes contra el sofá y jura que así funciona. Ya no.',
    'mobo-cmos': 'Según mi ordenador, hoy es 1 de enero de 2009. Todos los días.',
    'laptop-ram': 'Lo llevé a una gran superficie y me dijeron que comprase otro. ¿Tú qué opinas?',
    'laptop-bat': 'Tengo un vuelo de seis horas la semana que viene y esto aguanta seis minutos.',
    'laptop-fan': 'Podría freír un huevo encima. No lo he probado, pero podría.',
    'laptop-jack': 'Le tengo puesta una goma del pelo para sujetar el cable. Ya ni así.',
    'pad-battery': 'Es el mando del pequeño. Si no vuelve a casa hoy, hay drama.',
    'pad-usb': 'Lo cargaba con el cable del móvil viejo, que entraba a presión. Igual es eso.',
    'pad-drift': 'Mi personaje se tira solo por los barrancos. Llevo cuarenta muertes hoy.',
    'hh-battery': 'La tapa se está abriendo sola. Me da un poco de miedo tenerla en casa.',
    'hh-fan': 'En el tren me miran mal del ruido que hace.',
    'hh-usb': 'Solo carga si la apoyo en un ángulo de 37 grados. Lo tengo medido.',
    'phone-battery': 'Vivo pegado a un enchufe. Parece un fijo.',
    'phone-sub': 'He soplado el puerto, le he pasado un palillo… ya no sé qué más hacer.',
    'phone-camera': 'Justo antes de la boda de mi hermana. Necesito esa cámara.',
    'remote-spring': 'Dentro hay un polvillo verde y blanco. Tiene mala pinta, ¿no?',
    'remote-ir': 'He comprado tres mandos universales y ninguno se entiende con mi tele. Arréglame este.',
    'mobo-cap': 'Hay unos cilindros con la tapa abombada. Lo he visto en un vídeo.',
    'mobo-fet': 'La fuente es nueva. Lo que huele a quemado es la placa.',
    'mobo-mlcc': 'Otro taller me dijo que era "irreparable". Me han dicho que tú sueldas cosas pequeñas.',
    'mobo-bios': 'Ya sé que no hay que apagar durante la actualización. Lo sé AHORA.'
  };
  G.faults.forEach((f) => { if (MORE[f.id]) f.lines.push(MORE[f.id]); });
})();
