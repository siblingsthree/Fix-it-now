/* Fix It Now — tercera tanda: router WiFi, reloj inteligente y dron (marcas ficticias),
   averías por líquido y las herramientas que piden */
(function () {
  'use strict';
  const G = window.G, A = G.art, TAU = Math.PI * 2;
  const { def, S, plug } = G._dev;

  /* =====================================================================
     11 · ROUTER WIFI (tumbado, visto desde arriba)
     ===================================================================== */
  def({
    id: 'router', name: 'Router WiFi', w: 760, h: 600,
    sil(c) { A.rr(c, 30, 100, 700, 420, 36); c.fill(); },
    base(c) {
      // antenas abatidas hacia atrás
      [150, 582].forEach((x) => {
        c.save(); A.shadow(c, 8, 4); c.fillStyle = A.lg(c, x, 0, x + 30, 0, [[0, '#3a3d44'], [0.5, '#1c1d21'], [1, '#0c0d0f']]); A.rr(c, x, 8, 30, 120, 12); c.fill(); c.restore();
        c.fillStyle = '#55595f'; A.rr(c, x - 3, 96, 36, 16, 4); c.fill();
      });
      A.shell(c, 30, 100, 700, 420, 36, '#dfe1e5');
      c.fillStyle = '#16181b'; A.rr(c, 52, 122, 656, 376, 22); c.fill();
    },
    powered(c, env) { if (env.on('top')) for (let i = 0; i < 5; i++) A.glow(c, 300 + i * 40, 482, 13, i === 3 ? 'rgba(255,190,70,.85)' : 'rgba(90,255,140,.85)'); },
    parts: [
      {
        id: 'pcb', name: 'Placa del router', kind: 'board', fixed: true, shape: { x: 80, y: 150, w: 600, h: 320 }, z: 5, under: ['top'],
        draw(c) {
          A.pcb(c, 'router', 80, 150, 600, 320, { color: 'green', r: 10 });
          for (let i = 0; i < 5; i++) { A.metal(c, 104 + i * 78, 150, 66, 58, 4, { color: i ? '#c9cdd3' : '#e0c24a' }); c.fillStyle = '#0b0b0c'; A.rr(c, 112 + i * 78, 154, 50, 30, 3); c.fill(); }
          A.ic(c, 330, 270, 96, 96, { label: 'SoC', sub: 'RT‑900' });
          A.metal(c, 470, 262, 130, 84, 4, { color: '#b9bec6' }); A.text(c, '2.4 GHz', 535, 304, 11, 'rgba(40,44,50,.55)', 'center', '700');
          A.metal(c, 470, 360, 130, 84, 4, { color: '#b9bec6' }); A.text(c, '5 GHz', 535, 402, 11, 'rgba(40,44,50,.55)', 'center', '700');
          A.ic(c, 250, 400, 62, 42, { pins: 'dual', n: 4, label: 'FLASH' });
          A.smdRow(c, 250, 250, 4, 0, 22, 18, 9, ['c', 'r', 'c', 'r']); A.smdRow(c, 336, 392, 5, 20, 0, 14, 8, ['c', 'c', 'r', 'c', 'r']);
          A.silk(c, 'C12', 170, 372, 9); A.silk(c, 'PWR', 598, 240, 9); A.silk(c, 'ANT1', 254, 446, 9); A.silk(c, 'ONDA AX‑6 rev B', 380, 458, 10);
        }
      },
      {
        id: 'cap', name: 'Condensador de filtro', kind: 'module', shape: { cx: 170, cy: 318, r: 26 }, z: 15, under: ['top'], tool: ['hand', 'tweezers'], price: 0.5, defectLevel: 0,
        pads: [{ x: 128, y: 318, r: 9 }, { x: 212, y: 318, r: 9 }], heat: 'iron',
        meter: { label: 'Condensador 1000 µF', ok: 'ESR 0.03 Ω — OK', bad: 'ESR 5.1 Ω — seco' },
        draw(c, st) { A.elcap(c, 170, 318, 26, { bulged: st.faulty, sleeve: '#16304a' }); }
      },
      {
        id: 'jack', name: 'Conector de alimentación', kind: 'module', shape: { x: 556, y: 150, w: 84, h: 62 }, z: 15, under: ['top'], tool: ['tweezers', 'hand'], price: 1.5, defectLevel: 9,
        pads: [{ x: 570, y: 226, r: 9 }, { x: 598, y: 226, r: 9 }, { x: 626, y: 226, r: 9 }], heat: 'iron',
        meter: { label: 'Entrada 12 V', ok: '12.1 V ⎓', bad: '0.00 V ⎓ — contacto roto' },
        draw(c) {
          c.save(); A.shadow(c, 5, 3); c.fillStyle = A.lg(c, 556, 150, 640, 212, [[0, '#33363c'], [1, '#131416']]); A.rr(c, 556, 150, 84, 62, 5); c.fill(); c.restore();
          c.fillStyle = '#050506'; A.circle(c, 598, 172, 17); c.fill(); c.fillStyle = '#c8ccd2'; A.circle(c, 598, 172, 5); c.fill();
          A.text(c, 'DC 12V', 598, 201, 8, 'rgba(255,255,255,.4)', 'center', '600');
        }
      },
      {
        id: 'ant', name: 'Antena interna', kind: 'module', shape: { x: 96, y: 390, w: 118, h: 62 }, z: 15, under: ['top'], tool: ['hand', 'tweezers'], price: 3, defectLevel: 0,
        meter: { label: 'Antena (ROE)', ok: '1.3 : 1 — bien', bad: '∞ — pista partida' },
        draw(c, st) {
          c.save(); A.shadow(c, 4, 2); c.fillStyle = A.lg(c, 96, 390, 214, 452, [[0, '#2a7a4c'], [1, '#14472a']]); A.rr(c, 96, 390, 118, 62, 6); c.fill(); c.restore();
          c.strokeStyle = '#e2c868'; c.lineWidth = 4; c.lineJoin = 'round'; c.beginPath(); c.moveTo(108, 440);
          for (let i = 0; i < 7; i++) { c.lineTo(108 + i * 15, i % 2 ? 440 : 402); c.lineTo(123 + i * 15, i % 2 ? 440 : 402); }
          c.stroke();
          if (st.faulty) { c.strokeStyle = '#14472a'; c.lineWidth = 7; c.beginPath(); c.moveTo(150, 394); c.lineTo(168, 448); c.stroke(); A.crack(c, 158, 420, 34, 5); }
        }
      },
      plug({ id: 'antPlug', name: 'Cable de antena', x: 236, y: 408, w: 36, h: 22, of: 'ant', tiny: true, under: ['top'], from: [210, 420], rest: [232, 380], bend: [0, -8], colors: ['#111'], z: 24 }),
      {
        id: 'top', name: 'Tapa superior', kind: 'cover', shape: { x: 30, y: 100, w: 700, h: 420 }, z: 50, tool: ['spudger'],
        draw(c) {
          A.shell(c, 30, 100, 700, 420, 36, '#eceef1');
          c.fillStyle = 'rgba(0,0,0,.22)'; for (let r = 0; r < 5; r++) for (let q = 0; q < 14; q++) { A.rr(c, 120 + q * 38, 160 + r * 26, 26, 8, 4); c.fill(); }
          A.text(c, 'ONDA', 380, 366, 46, 'rgba(0,0,0,.13)', 'center', '800');
          c.fillStyle = '#2a2c31'; A.rr(c, 270, 468, 220, 28, 14); c.fill();
          for (let i = 0; i < 5; i++) { c.fillStyle = '#0a0b0c'; A.circle(c, 300 + i * 40, 482, 5); c.fill(); }
        }
      },
      S('r1', 70, 140, 11, 'ph', 'top'), S('r2', 690, 140, 11, 'ph', 'top'), S('r3', 70, 480, 11, 'ph', 'top'), S('r4', 690, 480, 11, 'ph', 'top')
    ]
  });

  /* =====================================================================
     12 · RELOJ INTELIGENTE (boca abajo)
     ===================================================================== */
  def({
    id: 'watch', name: 'Reloj inteligente', w: 520, h: 760,
    base(c) {
      [[20, 228], [512, 228]].forEach((r, i) => {
        c.save(); A.shadow(c, 12, 5); c.fillStyle = A.lg(c, 170, 0, 350, 0, [[0, '#23262b'], [0.5, '#3a3e46'], [1, '#1b1d21']]); A.rr(c, 170, r[0], 180, r[1], 26); c.fill(); c.restore();
        c.fillStyle = 'rgba(0,0,0,.45)'; for (let k = 0; k < 5; k++) { A.rr(c, 250, (i ? 590 : 44) + k * 26, 20, 10, 5); c.fill(); }
      });
      A.metal(c, 110, 230, 300, 300, 70, { color: '#8d939b', blur: 14 });
      c.fillStyle = '#111214'; A.rr(c, 126, 246, 268, 268, 56); c.fill();
    },
    parts: [
      {
        // desmontable: si entra agua sale entera (batería fuera, motor desconectado) y va a la cubeta
        id: 'pcb', name: 'Placa del reloj', kind: 'board', shape: { x: 150, y: 270, w: 220, h: 220 }, z: 5, under: ['back'], tool: ['tweezers', 'spudger'], locks: ['battery', 'motPlug'],
        draw(c) {
          A.pcb(c, 'watch', 150, 270, 220, 220, { color: 'blue', r: 38 });
          A.ic(c, 296, 286, 58, 58, { label: 'SiP' });
          A.smdRow(c, 300, 464, 3, 18, 0, 12, 7, ['c', 'r', 'c']);
          A.silk(c, 'BAT', 312, 350, 8); A.silk(c, 'VIB', 312, 398, 8);
        }
      },
      {
        id: 'battery', name: 'Batería', kind: 'module', shape: { x: 162, y: 296, w: 118, h: 168 }, z: 20, under: ['back'], needs: ['pcb'], tool: ['spudger'], price: 9, defectLevel: 9,
        meter: { label: 'Batería (300 mAh)', ok: '3.9 V ⎓', bad: '0.4 V ⎓ — muerta' },
        draw(c) { A.battery(c, 162, 296, 118, 168, { label: 'Li‑Po 3.8V', cap: '300 mAh', tape: false }); }
      },
      plug({ id: 'batPlug', name: 'Conector de batería', x: 294, y: 356, w: 36, h: 20, of: 'battery', host: 'pcb', needs: ['pcb'], tiny: true, under: ['back'], from: [278, 366], rest: [346, 378], bend: [0, -6], colors: ['#d22', '#111'], z: 24 }),
      {
        id: 'motor', name: 'Motor de vibración', kind: 'module', shape: { cx: 328, cy: 444, r: 26 }, z: 20, under: ['back'], tool: ['tweezers'], price: 2.5, defectLevel: 9,
        meter: { label: 'Motor háptico', ok: '28 Ω — bobina OK', bad: 'OL — bobina abierta' },
        draw(c) {
          c.save(); A.shadow(c, 5, 2); c.fillStyle = A.rg(c, 328, 444, 2, 26, [[0, '#f2f3f5'], [0.6, '#aeb3ba'], [1, '#70757d']], 320, 436); A.circle(c, 328, 444, 26); c.fill(); c.restore();
          c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 1.5; A.circle(c, 328, 444, 17); c.stroke();
          A.text(c, 'LRA', 328, 444, 9, 'rgba(40,44,50,.6)', 'center', '700');
        }
      },
      plug({ id: 'motPlug', name: 'Conector del motor', x: 294, y: 392, w: 34, h: 18, of: 'motor', host: 'pcb', needs: ['pcb'], tiny: true, under: ['back'], from: [322, 420], rest: [350, 410], bend: [0, 0], colors: ['#2a8a3a', '#e9c21c'], z: 24 }),
      {
        id: 'back', name: 'Tapa trasera', kind: 'cover', shape: { x: 110, y: 230, w: 300, h: 300 }, z: 50, tool: ['spudger'],
        draw(c) {
          A.shell(c, 110, 230, 300, 300, 70, '#2b2e34');
          c.save(); A.shadow(c, 8, 3); c.fillStyle = A.rg(c, 260, 380, 6, 78, [[0, '#1d2733'], [0.8, '#090b0e'], [1, '#22252b']], 240, 356); A.circle(c, 260, 380, 78); c.fill(); c.restore();
          [[238, 360, '#3ad07a'], [282, 360, '#3ad07a'], [260, 404, '#e0483c']].forEach((d) => { c.fillStyle = d[2]; A.circle(c, d[0], d[1], 7); c.fill(); });
          c.fillStyle = '#0c0d10'; A.rr(c, 246, 368, 28, 22, 4); c.fill();
          A.text(c, 'PULSO 2 · 5 ATM · GPS', 260, 492, 9, 'rgba(255,255,255,.3)', 'center', '600');
        }
      },
      S('w1', 146, 266, 8, 'tri', 'back'), S('w2', 374, 266, 8, 'tri', 'back'), S('w3', 146, 494, 8, 'tri', 'back'), S('w4', 374, 494, 8, 'tri', 'back'),
      S('wp1', 322, 290, 6, 'ph0', 'pcb', ['back'], 12), S('wp2', 196, 478, 6, 'ph0', 'pcb', ['back'], 12)
    ]
  });

  /* =====================================================================
     13 · DRON (visto desde arriba; los motores quedan al aire)
     ===================================================================== */
  const MOT = [[160, 160, 'delantero izquierdo', 0.5], [600, 160, 'delantero derecho', 2.2], [160, 600, 'trasero izquierdo', 1.4], [600, 600, 'trasero derecho', 0.1]];
  const SOCK = [[298, 288], [428, 288], [298, 366], [428, 366]], ROOT = [[284, 282], [476, 282], [284, 478], [476, 478]], REST = [[318, 332], [446, 332], [318, 410], [446, 410]];
  function prop(c, x, y, ang, col) {
    c.save(); c.translate(x, y); c.rotate(ang);
    c.fillStyle = col;
    for (let k = 0; k < 2; k++) { c.rotate(Math.PI); c.beginPath(); c.moveTo(8, -5); c.bezierCurveTo(40, -22, 84, -18, 104, -6); c.bezierCurveTo(98, 6, 60, 12, 8, 6); c.closePath(); c.fill(); }
    c.restore();
  }
  const motorPart = (i) => {
    const m = MOT[i], x = m[0], y = m[1];
    return {
      id: 'm' + (i + 1), name: 'Motor ' + m[2], kind: 'module', shape: { cx: x, cy: y, r: 50 }, z: 20, tool: ['hand', 'tweezers'], price: 6, defectLevel: 9, spin: true,
      meter: { label: 'Motor ' + m[2], ok: '0.4 Ω por fase — OK', bad: '0.0 Ω — fases en corto' },
      draw(c) {
        c.save(); A.shadow(c, 8, 4); c.fillStyle = A.lg(c, x - 50, y - 50, x + 50, y + 50, [[0, '#3c4047'], [1, '#17181c']]); A.circle(c, x, y, 50); c.fill(); c.restore();
        prop(c, x, y, A.spin != null ? A.spin : m[3], 'rgba(18,19,22,.92)');
        c.fillStyle = A.rg(c, x, y, 2, 27, [[0, '#f4f5f7'], [0.55, '#b3b8c0'], [1, '#6d727a']], x - 8, y - 8); A.circle(c, x, y, 27); c.fill();
        c.fillStyle = '#e0483c'; A.circle(c, x, y, 9); c.fill(); c.fillStyle = '#1b1c1f'; A.circle(c, x, y, 3.5); c.fill();
      }
    };
  };
  const motorBits = (i) => {
    const m = MOT[i], x = m[0], y = m[1], sx = (x < 380) === (y < 380) ? 1 : -1, id = 'm' + (i + 1);
    return [S(id + 'a', x + 31 * sx, y - 31, 7, 'ph0', id, [], 26), S(id + 'b', x - 31 * sx, y + 31, 7, 'ph0', id, [], 26),
      plug({ id: id + 'Plug', name: 'Cable del motor ' + m[2], x: SOCK[i][0], y: SOCK[i][1], w: 34, h: 20, of: id, tiny: true, under: ['shell'], from: ROOT[i], rest: REST[i], bend: [0, 0], colors: ['#d22', '#e9c21c', '#2a6fd0'], z: 24 })];
  };
  def({
    id: 'drone', name: 'Dron', w: 760, h: 760,
    base(c) {
      c.save(); A.shadow(c, 14, 7); c.lineCap = 'round';
      MOT.forEach((m) => { c.strokeStyle = '#2b2e34'; c.lineWidth = 36; c.beginPath(); c.moveTo(380, 380); c.lineTo(m[0], m[1]); c.stroke(); });
      c.restore();
      MOT.forEach((m) => { c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(380, 380); c.lineTo(m[0], m[1]); c.stroke(); });
      A.shell(c, 260, 250, 240, 260, 60, '#1d1f24');
      c.fillStyle = '#0d0e10'; A.rr(c, 276, 266, 208, 228, 46); c.fill();
    },
    powered(c, env) { if (env.on('shell')) { A.glow(c, 330, 268, 12, 'rgba(90,255,140,.85)'); A.glow(c, 430, 268, 12, 'rgba(90,255,140,.85)'); A.glow(c, 380, 498, 12, 'rgba(255,80,70,.85)'); } },
    parts: [
      {
        id: 'pcb', name: 'Controladora de vuelo', kind: 'board', fixed: true, shape: { x: 290, y: 280, w: 180, h: 120 }, z: 5, under: ['shell'],
        draw(c) {
          A.pcb(c, 'drone', 290, 280, 180, 120, { color: 'black', r: 10 });
          A.ic(c, 352, 296, 54, 54, { label: 'FC', sub: 'IMU' });
          A.smdRow(c, 346, 362, 5, 16, 0, 11, 7, ['c', 'r', 'c', 'r', 'c']);
        }
      },
      {
        id: 'battery', name: 'Batería de vuelo', kind: 'module', shape: { x: 290, y: 410, w: 180, h: 74 }, z: 20, under: ['shell'], tool: ['hand', 'spudger'], price: 14, defectLevel: 0,
        meter: { label: 'Batería 2S', ok: '7.9 V ⎓', bad: '5.1 V ⎓ — celda muerta' },
        draw(c, st) { A.battery(c, 290, 410, 180, 74, { label: 'Li‑Po 7.6V', cap: '1100 mAh', tape: false, swollen: st.faulty }); }
      },
      plug({ id: 'batPlug', name: 'Conector de batería', x: 362, y: 374, w: 36, h: 22, of: 'battery', under: ['shell'], from: [380, 414], rest: [380, 440], bend: [14, 0], colors: ['#d22', '#111'], z: 24 }),
      motorPart(0), motorPart(1), motorPart(2), motorPart(3)
    ].concat(motorBits(0), motorBits(1), motorBits(2), motorBits(3), [
      {
        id: 'shell', name: 'Carcasa superior', kind: 'cover', shape: { x: 260, y: 250, w: 240, h: 260 }, z: 50, tool: ['spudger'],
        draw(c) {
          A.shell(c, 260, 250, 240, 260, 60, '#e6e8ec');
          c.save(); A.shadow(c, 6, 3); c.fillStyle = '#1a1c20'; A.rr(c, 338, 254, 84, 52, 20); c.fill(); c.restore();
          c.fillStyle = A.rg(c, 380, 280, 2, 18, [[0, '#3a5a8a'], [0.7, '#0b1018'], [1, '#2a2d33']], 374, 274); A.circle(c, 380, 280, 18); c.fill();
          c.fillStyle = '#0a0b0c'; A.circle(c, 330, 268, 4); c.fill(); A.circle(c, 430, 268, 4); c.fill(); A.circle(c, 380, 498, 4); c.fill();
          A.text(c, 'MILANO', 380, 380, 26, 'rgba(0,0,0,.2)', 'center', '800'); A.text(c, 'mini · 249 g', 380, 410, 10, 'rgba(0,0,0,.3)', 'center', '600');
        }
      },
      S('d1', 300, 322, 8, 'ph0', 'shell'), S('d2', 460, 322, 8, 'ph0', 'shell'), S('d3', 300, 456, 8, 'ph0', 'shell'), S('d4', 460, 456, 8, 'ph0', 'shell')
    ])
  });

  /* =====================================================================
     AVERÍAS NUEVAS
     ===================================================================== */
  G.faults.push(
    { id: 'router-dust', dev: 'router', part: 'pcb', fix: 'clean', tools: ['ph', 'spudger', 'brush'], price: 16, tier: 2, sym: 'El WiFi va a tirones y quema',
      diag: 'Años sin abrir y encima de un mueble: lo normal es una manta de polvo.',
      lines: ['Se corta el WiFi cada dos por tres y el aparato está que arde.', 'Lleva seis años encima del armario. Ahora va lentísimo y quema al tocarlo.'] },
    { id: 'router-ant', dev: 'router', part: 'ant', tools: ['ph', 'spudger', 'tweezers'], price: 20, tier: 2, sym: 'El WiFi no llega ni al pasillo',
      diag: 'Poca cobertura de repente: antena interna o su cable.',
      lines: ['Antes llegaba a toda la casa y ahora, si cierro la puerta, me quedo sin WiFi.', 'Se cayó de la estantería y desde entonces solo hay cobertura al lado.'] },
    { id: 'router-cap', dev: 'router', part: 'cap', tools: ['ph', 'spudger', 'iron'], price: 30, tier: 4, sym: 'Se reinicia cada dos por tres',
      diag: 'Reinicios al calentarse: condensador de filtro seco o entrada de corriente.',
      lines: ['Se reinicia solo cada media hora. La compañía dice que la línea está bien.', 'Va bien un rato, se apagan todas las luces y vuelve a empezar. Así todo el día.'] },
    { id: 'router-jack', dev: 'router', part: 'jack', tools: ['ph', 'spudger', 'iron', 'multimeter'], price: 32, tier: 4, sym: 'No enciende, ni una luz',
      diag: 'Sin luces: mide la entrada de corriente antes de culpar a la placa.',
      lines: ['Ni una luz. He probado otro alimentador y tampoco.', 'El gato tiró del cable y ya no enciende.'] },
    { id: 'watch-battery', dev: 'watch', part: 'battery', tools: ['precision', 'spudger', 'tweezers'], price: 34, tier: 3, sym: 'No aguanta ni media mañana',
      diag: 'Batería degradada: mide antes de cambiarla.',
      lines: ['Lo cargo por la noche y a las once ya está apagado.', 'Antes me duraba dos días. Ahora, si salgo a correr, no llega a casa.'] },
    { id: 'watch-motor', dev: 'watch', part: 'motor', tools: ['precision', 'spudger', 'tweezers', 'multimeter'], price: 28, tier: 3, sym: 'Ya no vibra con los avisos',
      diag: 'Sin vibración: motor háptico o su conector.',
      lines: ['Ha dejado de vibrar. Me entero de los mensajes tres horas tarde.', 'La alarma ya no vibra y he llegado tarde dos días seguidos.'] },
    { id: 'watch-wet', dev: 'watch', part: 'pcb', fix: 'clean', cleanTool: 'ultra', tools: ['precision', 'spudger', 'ultra'], price: 48, tier: 4, sym: 'Se mojó y hace cosas raras',
      diag: 'Entró agua: la placa estará con corrosión. Solo sale con ultrasonidos.',
      lines: ['Me metí en el mar con él. Ponía «resistente al agua»… La pantalla se toca sola.', 'Me duché con el reloj puesto y ahora se enciende y se apaga cuando quiere.'] },
    { id: 'drone-motor', dev: 'drone', part: ['m1', 'm2', 'm3', 'm4'], tools: ['precision', 'spudger', 'tweezers', 'multimeter'], price: 40, tier: 3, sym: 'Despega torcido y se cae',
      diag: 'Un motor no da empuje: mídelos de uno en uno.',
      lines: ['Despega de lado, da una voltereta y al suelo. Siempre hacia el mismo sitio.', 'Uno de los motores hace un ruido raro y el dron se va de lado.'] },
    { id: 'drone-battery', dev: 'drone', part: 'battery', tools: ['precision', 'spudger'], price: 36, tier: 3, sym: 'Vuela dos minutos y aterriza solo',
      diag: 'Batería de vuelo hinchada o agotada.',
      lines: ['Vuela dos minutos, pita y baja solo. La tapa de arriba ya ni encaja.', 'Se quedó todo el verano en el coche. Ahora no aguanta nada en el aire.'] },
    { id: 'drone-sand', dev: 'drone', part: 'pcb', fix: 'clean', tools: ['precision', 'spudger', 'brush'], price: 22, tier: 3, sym: 'Se vuelve loco desde que fue a la playa',
      diag: 'Arena y salitre en la controladora: limpieza a fondo.',
      lines: ['Aterrizó en la arena y desde entonces gira sobre sí mismo.', 'Lo llevé a la playa. Ahora dice «error de brújula» y no arranca.'] },
    { id: 'phone-wet', dev: 'phone', part: 'pcb', fix: 'clean', cleanTool: 'ultra', tools: ['precision', 'spudger', 'tweezers', 'ultra'], price: 58, tier: 4, sym: 'Se mojó y no enciende',
      diag: 'Líquido dentro: corrosión en la placa. Baño de ultrasonidos.',
      lines: ['Se me cayó al váter. Lo metí en arroz dos días y nada.', 'Me pilló el chaparrón con el móvil en el bolsillo. Ya no enciende.'] },
    { id: 'laptop-wet', dev: 'laptop', part: 'pcb', fix: 'clean', cleanTool: 'ultra', tools: ['ph', 'spudger', 'ultra'], price: 85, tier: 4, sym: 'Le cayó café y no arranca',
      diag: 'Líquido en la placa: limpiar la corrosión antes de que se coma las pistas.',
      lines: ['Se me volcó el café encima del teclado. Hizo «fsss» y se apagó.', 'Mi hija le tiró un vaso de zumo. Lo sequé con el secador y no arranca.'] }
  );

  /* herramientas nuevas, colocadas por precio */
  const at = (id) => G.tools.findIndex((t) => t.id === id);
  G.tools.splice(at('hotair') + 1, 0, { id: 'ultra', name: 'Cubeta de ultrasonidos', price: 150, desc: 'Arranca la corrosión de las placas mojadas. Sin ella, los aparatos con líquido no tienen arreglo.' });
  G.tools.splice(at('microscope'), 0, { id: 'thermal', name: 'Cámara térmica', price: 260, desc: 'Lo que falla se calienta: señala de un vistazo la pieza averiada, también las que no esperabas.' });
  G.TIER_NAMES = ['', 'bombillas, mandos y ratones', 'portátiles, altavoces y routers', 'consolas, móviles, relojes y drones', 'soldadura de conectores y aparatos mojados', 'microsoldadura en placa base'];
})();
