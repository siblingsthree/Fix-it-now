/* Fix It Now — sexta tanda (marcas ficticias): consola retro de cartuchos, tarjeta gráfica y televisor.
   Son los aparatos de más nivel: microsoldadura con aire caliente y chips BGA en la estación de reballing. */
(function () {
  'use strict';
  const G = window.G, A = G.art, TAU = Math.PI * 2;
  const { def, S, plug } = G._dev;
  const HV = G.hero, MAN = G.man;

  /* ---------- piezas de dibujo compartidas por los tres aparatos ---------- */
  const rrPath = (c, x, y, w, h, r) => { c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  // huella de un chip BGA: la rejilla de puntos dorados que queda en la placa al levantarlo
  const ballGrid = (c, x, y, w, h, step) => {
    c.fillStyle = '#0d2a1c'; A.rr(c, x, y, w, h, 2); c.fill();
    c.fillStyle = '#d9bb62'; for (let py = y + step * 0.7; py < y + h - 2; py += step) for (let px = x + step * 0.7; px < x + w - 2; px += step) { A.circle(c, px, py, step * 0.24); c.fill(); }
  };
  // grietas finísimas en las soldaduras de un chip: se ven con la lupa (como las del resto de aparatos)
  const hairlines = (c, x, y, w, h, seed) => {
    c.strokeStyle = 'rgba(255,214,120,.95)'; c.lineWidth = 1.6; c.lineCap = 'round';
    [[x - 2, y + h * 0.2, 1], [x + w + 2, y + h * 0.7, -1], [x + w * 0.3, y + h + 2, 1]].forEach((p, i) => {
      c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0] + 7 * p[2], p[1] + 4); c.lineTo(p[0] + 3 * p[2], p[1] + 10); c.lineTo(p[0] + 11 * p[2], p[1] + 15); c.stroke();
      A.crack(c, p[0] + 4 * p[2], p[1] + 8, 16, seed + i);
    });
  };
  const cracked = (st, env) => !!(st && st.pads && st.pads[0] === 'cracked' && env && env.fine >= 1);
  // pelusa gris: polvo de años sobre unas aletas o un conector
  const fluff = (c, x, y, w, h, n, seed) => {
    const rnd = G.rng(seed);
    for (let i = 0; i < n; i++) {
      const g = 150 + rnd() * 45;
      c.fillStyle = 'rgba(' + g + ',' + (g - 8) + ',' + (g - 22) + ',' + (0.35 + rnd() * 0.45) + ')';
      c.beginPath(); c.ellipse(x + rnd() * w, y + rnd() * h, 5 + rnd() * 13, 3 + rnd() * 6, rnd() * 3, 0, TAU); c.fill();
    }
  };

  /* =====================================================================
     20 · CONSOLA RETRO DE CARTUCHOS (vista desde arriba; el frontal queda abajo)
     ===================================================================== */
  // puerto de mando de 9 pines
  function padPort(c, x, y, bent) {
    A.metal(c, x, y, 96, 40, 5, { color: '#b9bec6', blur: 3 });
    c.fillStyle = '#17181b'; c.beginPath(); c.moveTo(x + 8, y + 8); c.lineTo(x + 88, y + 8); c.lineTo(x + 82, y + 32); c.lineTo(x + 14, y + 32); c.closePath(); c.fill();
    c.fillStyle = '#e0c868';
    for (let i = 0; i < 5; i++) { if (bent && i === 1) continue; A.circle(c, x + 24 + i * 12, y + 15, 2.7); c.fill(); }
    for (let i = 0; i < 4; i++) { A.circle(c, x + 30 + i * 12, y + 25, 2.7); c.fill(); }
    if (bent) { c.strokeStyle = '#e0c868'; c.lineWidth = 2.8; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + 34, y + 13); c.lineTo(x + 43, y + 22); c.stroke(); A.crack(c, x + 40, y + 20, 22, 4); }
  }
  const retroCap = (id, y) => ({
    id, name: 'Condensador ' + id.toUpperCase(), kind: 'module', shape: { cx: 140, cy: y, r: 21 }, z: 15, under: ['top'], tool: ['hand', 'tweezers'], price: 0.6, defectLevel: 0,
    pads: [{ x: 104, y, r: 8 }, { x: 176, y, r: 8 }], heat: 'iron',
    meter: { label: 'Condensador 470 µF', ok: 'ESR 0.05 Ω — OK', bad: 'ESR 7.8 Ω — seco' },
    draw(c, st) { A.elcap(c, 140, y, 21, { bulged: st.faulty, sleeve: '#1d3b2a' }); if (st.faulty) { c.fillStyle = 'rgba(96,62,20,.5)'; c.beginPath(); c.ellipse(150, y + 22, 20, 7, 0.2, 0, TAU); c.fill(); } }
  });
  def({
    id: 'retro', name: 'Consola retro de cartuchos', w: 760, h: 600, depth: 26, wall: ['#3d4047', '#b9bdc4'],
    sil(c) { A.rr(c, 40, 70, 680, 460, 30); c.fill(); },
    base(c) {
      A.shell(c, 40, 70, 680, 460, 30, '#3b3e44');
      c.fillStyle = '#131416'; A.rr(c, 58, 88, 644, 424, 18); c.fill();
      [[72, 102], [688, 102], [72, 498], [688, 498]].forEach((p) => { c.fillStyle = '#2a2c31'; A.circle(c, p[0], p[1], 15); c.fill(); c.fillStyle = '#08090a'; A.circle(c, p[0], p[1], 5); c.fill(); });
    },
    powered(c, env) { if (env.on('top')) A.glow(c, 232, 466, 15, 'rgba(255,70,60,.9)'); },
    parts: [
      {
        id: 'pcb', name: 'Placa de la consola', kind: 'board', fixed: true, shape: { x: 80, y: 110, w: 600, h: 322 }, z: 5, under: ['top'],
        draw(c) {
          A.pcb(c, 'retro', 80, 110, 600, 322, { color: 'green', r: 8, buses: 9 });
          [[92, 122], [668, 122], [92, 420], [668, 420]].forEach((p) => A.mhole(c, p[0], p[1], 7));
          // trasera: interruptor, salida de vídeo y entrada de corriente
          c.save(); A.shadow(c, 4, 2); c.fillStyle = '#1b1c1f'; A.rr(c, 204, 106, 66, 36, 4); c.fill(); c.restore(); c.fillStyle = '#e8762b'; A.rr(c, 212, 112, 26, 24, 3); c.fill();
          A.metal(c, 486, 104, 92, 44, 4, { color: '#c3c7cd' }); c.fillStyle = '#0b0b0c'; A.circle(c, 532, 126, 17); c.fill(); c.fillStyle = '#d8c46a'; for (let i = 0; i < 5; i++) { A.circle(c, 532 + Math.cos(0.5 + i * 0.55) * 10, 126 + Math.sin(0.5 + i * 0.55) * 10, 2); c.fill(); }
          c.save(); A.shadow(c, 4, 2); c.fillStyle = A.lg(c, 600, 104, 664, 150, [[0, '#33363c'], [1, '#131416']]); A.rr(c, 600, 104, 64, 46, 5); c.fill(); c.restore(); c.fillStyle = '#050506'; A.circle(c, 632, 124, 13); c.fill(); c.fillStyle = '#c8ccd2'; A.circle(c, 632, 124, 4); c.fill();
          // disipador del regulador
          A.fins(c, 92, 150, 104, 86, { dir: 'v', color: '#70767f' });
          // bajo el blindaje: procesador, memoria y sonido
          A.ic(c, 352, 262, 84, 84, { label: 'CPU', sub: 'ZF‑16' });
          A.ic(c, 352, 366, 96, 40, { pins: 'dual', n: 10, label: 'RAM 64K' });
          A.ic(c, 580, 262, 62, 48, { pins: 'dual', n: 6, label: 'SND' }); A.ic(c, 580, 334, 62, 48, { pins: 'dual', n: 6, label: 'ROM' });
          A.metal(c, 468, 380, 42, 18, 8, { color: '#d0d3d8', blur: 2 }); A.silk(c, 'X1', 524, 390, 8);
          // resto de la placa
          A.smdRow(c, 212, 262, 5, 0, 22, 34, 10, ['r', 'r', 'd', 'r', 'r']); A.smdRow(c, 268, 262, 5, 0, 22, 34, 10, ['r', 'c', 'r', 'r', 'c']);
          A.elcap(c, 218, 196, 10, { sleeve: '#1d3b2a' }); A.elcap(c, 544, 196, 10, { sleeve: '#1d3b2a' }); A.elcap(c, 300, 414, 9, { sleeve: '#1d3b2a' });
          A.text(c, 'ZAFIRO‑16 · MAIN 02', 590, 420, 11, 'rgba(240,240,235,.7)', 'center', '700');
          A.silk(c, 'C1', 204, 296, 9); A.silk(c, 'C2', 204, 348, 9); A.silk(c, 'C3', 204, 400, 9); A.silk(c, 'REG 5V', 216, 240, 8); A.silk(c, 'CN1 · MANDOS', 264, 380, 8); A.silk(c, 'U4 VÍDEO', 512, 270, 8);
          A.silk(c, 'DC 9V', 632, 162, 8); A.silk(c, 'AV', 532, 160, 8); A.silk(c, 'ON', 236, 152, 8);
        }
      },
      {
        id: 'slot', name: 'Ranura de cartuchos', kind: 'module', shape: { x: 240, y: 166, w: 280, h: 56 }, z: 20, under: ['top'], tool: ['hand'], price: 9, defectLevel: 0,
        draw(c, st) {
          c.save(); A.shadow(c, 6, 3); c.fillStyle = A.lg(c, 0, 166, 0, 222, [[0, '#30333a'], [1, '#15161a']]); A.rr(c, 240, 166, 280, 56, 5); c.fill(); c.restore();
          c.fillStyle = '#040405'; A.rr(c, 274, 184, 212, 22, 3); c.fill();
          const rnd = G.rng(12);
          for (let i = 0; i < 29; i++) {
            const bad = st.dirty && rnd() < 0.62;
            c.fillStyle = bad ? (rnd() < 0.5 ? '#5f6a3c' : '#4a3d2a') : '#e3c660'; c.fillRect(279 + i * 7, 186, 4, 7); c.fillRect(279 + i * 7, 197, 4, 7);
          }
          A.text(c, 'CARTUCHO · 58 CONTACTOS', 380, 175, 8, 'rgba(255,255,255,.38)', 'center', '600');
          if (st.dirty) { fluff(c, 276, 182, 208, 24, 16, 41); c.fillStyle = 'rgba(92,110,58,.35)'; A.rr(c, 274, 184, 212, 22, 3); c.fill(); }
        }
      },
      S('sl1', 256, 194, 8, 'ph', 'slot', ['top'], 26), S('sl2', 504, 194, 8, 'ph', 'slot', ['top'], 26),
      {
        id: 'reg', name: 'Regulador de tensión', kind: 'module', shape: { x: 106, y: 160, w: 70, h: 72 }, z: 15, under: ['top'], tool: ['hand', 'tweezers'], price: 1.5, defectLevel: 9,
        pads: [{ x: 118, y: 248, r: 8 }, { x: 141, y: 248, r: 8 }, { x: 164, y: 248, r: 8 }], heat: 'iron',
        meter: { label: 'Regulador (salida de 5 V)', ok: '5.02 V ⎓', bad: '0.31 V ⎓ — no regula' },
        draw(c) {
          A.metal(c, 110, 160, 62, 34, 3, { color: '#c9cdd3', blur: 3 }); c.fillStyle = '#0a0a0b'; A.circle(c, 141, 174, 7); c.fill();
          c.save(); A.shadow(c, 4, 2); c.fillStyle = A.lg(c, 106, 190, 176, 232, [[0, '#35363a'], [1, '#141416']]); A.rr(c, 106, 190, 70, 42, 3); c.fill(); c.restore();
          A.text(c, 'ZR‑05', 141, 211, 11, 'rgba(215,215,220,.6)', 'center', '600');
          c.fillStyle = '#c8ccd2'; [118, 141, 164].forEach((x) => c.fillRect(x - 2.5, 232, 5, 12));
        }
      },
      retroCap('c1', 296), retroCap('c2', 348), retroCap('c3', 400),
      {
        id: 'vdp', name: 'Chip de vídeo', kind: 'module', shape: { x: 470, y: 280, w: 84, h: 84 }, z: 15, under: ['top', 'shield'], tool: ['tweezers'], price: 14, defectLevel: 9,
        pads: [{ x: 512, y: 322, r: 30 }], heat: 'hotair',
        meter: { label: 'Chip de vídeo (señal de salida)', ok: '1.0 Vpp — señal limpia', bad: 'señal a ratos — patas sueltas' },
        footprint(c) { c.fillStyle = '#d9bb62'; for (let i = 0; i < 9; i++) { c.fillRect(476 + i * 8.6, 272, 4, 9); c.fillRect(476 + i * 8.6, 363, 4, 9); c.fillRect(462, 286 + i * 8.6, 9, 4); c.fillRect(553, 286 + i * 8.6, 9, 4); } },
        draw(c, st, env) { A.ic(c, 470, 280, 84, 84, { label: 'VÍDEO', sub: 'ZF‑V2' }); if (cracked(st, env)) hairlines(c, 470, 280, 84, 84, 3); }
      },
      {
        id: 'shield', name: 'Blindaje metálico', kind: 'cover', shape: { x: 330, y: 240, w: 334, h: 184 }, z: 40, under: ['top'], tool: ['hand', 'spudger'],
        draw(c) {
          A.metal(c, 330, 240, 334, 184, 6, { color: '#aeb3ba', blur: 8 });
          c.fillStyle = 'rgba(0,0,0,.3)'; for (let r = 0; r < 6; r++) for (let q = 0; q < 16; q++) { A.circle(c, 372 + q * 17, 278 + r * 22, 3.2); c.fill(); }
          c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 2; A.rr(c, 340, 250, 314, 164, 4); c.stroke();
        }
      },
      S('sh1', 346, 256, 8, 'ph', 'shield', ['top'], 44), S('sh2', 648, 408, 8, 'ph', 'shield', ['top'], 44),
      {
        id: 'ports', name: 'Placa de puertos de mando', kind: 'module', shape: { x: 226, y: 442, w: 308, h: 64 }, z: 20, under: ['top'], tool: ['hand'], price: 7, defectLevel: 0,
        meter: { label: 'Puerto de mando 1', ok: '5.0 V ⎓ — 9 de 9 pines', bad: 'pin 2 sin continuidad' },
        draw(c, st) {
          A.pcb(c, 'retroports', 226, 442, 308, 64, { color: 'green', r: 5, traces: 6, buses: 0 });
          padPort(c, 270, 456, st.faulty); padPort(c, 394, 456, false);
          A.silk(c, '1', 258, 492, 10); A.silk(c, '2', 502, 492, 10);
        }
      },
      S('pp1', 242, 462, 8, 'ph', 'ports', ['top'], 26), S('pp2', 518, 462, 8, 'ph', 'ports', ['top'], 26),
      plug({ id: 'portPlug', name: 'Cable de los puertos de mando', x: 236, y: 392, w: 56, h: 24, of: 'ports', under: ['top'], from: [300, 446], rest: [300, 418], bend: [-6, -4], colors: ['#9a9fa7', '#9a9fa7', '#9a9fa7', '#9a9fa7', '#d22'], z: 24 }),
      {
        id: 'top', name: 'Carcasa superior', kind: 'cover', shape: { x: 40, y: 70, w: 680, h: 460 }, z: 50, tool: ['hand', 'spudger'],
        draw(c) {
          A.shell(c, 40, 70, 680, 460, 30, '#d8d2c2');
          c.fillStyle = 'rgba(0,0,0,.16)'; for (let i = 0; i < 20; i++) { A.rr(c, 132 + i * 25, 92, 14, 36, 6); c.fill(); }
          // bahía del cartucho, con su trampilla
          c.save(); A.shadow(c, 8, 3); c.fillStyle = A.lg(c, 0, 150, 0, 262, [[0, '#2a2c31'], [1, '#1b1c20']]); A.rr(c, 210, 150, 340, 112, 12); c.fill(); c.restore();
          c.fillStyle = '#050506'; A.rr(c, 240, 190, 280, 30, 5); c.fill();
          c.fillStyle = A.lg(c, 0, 192, 0, 218, [[0, '#3a3d43'], [1, '#22242a']]); A.rr(c, 246, 193, 268, 24, 3); c.fill(); c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 1; c.beginPath(); c.moveTo(250, 205); c.lineTo(510, 205); c.stroke();
          A.text(c, '▲  CARTUCHO  ▲', 380, 172, 11, 'rgba(255,255,255,.4)', 'center', '700');
          A.text(c, 'no retirar con la consola encendida', 380, 242, 8, 'rgba(255,255,255,.28)', 'center', '500');
          // franja y marca
          c.fillStyle = '#1f7f86'; c.fillRect(40, 300, 680, 8); c.fillStyle = '#e8762b'; c.fillRect(40, 310, 680, 3);
          A.text(c, 'ZAFIRO', 316, 372, 54, 'rgba(40,42,48,.82)', 'center', '800'); A.text(c, '16', 478, 372, 54, '#1f7f86', 'center', '800');
          A.text(c, 'SISTEMA DE VIDEOJUEGOS · 16 BITS', 380, 412, 11, 'rgba(40,42,48,.5)', 'center', '700');
          // interruptor, piloto y botón de reinicio
          c.save(); A.shadow(c, 4, 2); c.fillStyle = '#23252a'; A.rr(c, 96, 446, 108, 40, 10); c.fill(); c.restore();
          c.fillStyle = A.lg(c, 0, 450, 0, 482, [[0, '#f29a52'], [1, '#c85e18']]); A.rr(c, 102, 451, 46, 30, 7); c.fill();
          A.text(c, 'ENCENDIDO', 150, 500, 9, 'rgba(40,42,48,.6)', 'center', '700');
          c.fillStyle = '#17181b'; A.circle(c, 232, 466, 8); c.fill(); c.fillStyle = '#5a1512'; A.circle(c, 232, 466, 5); c.fill();
          c.save(); A.shadow(c, 5, 3); c.fillStyle = A.rg(c, 610, 466, 2, 24, [[0, '#f6a866'], [1, '#c85e18']], 603, 458); A.circle(c, 610, 466, 22); c.fill(); c.restore();
          A.text(c, 'REINICIO', 610, 500, 9, 'rgba(40,42,48,.6)', 'center', '700');
        }
      },
      S('z1', 72, 102, 11, 'sec', 'top'), S('z2', 688, 102, 11, 'sec', 'top'), S('z3', 72, 498, 11, 'sec', 'top'), S('z4', 688, 498, 11, 'sec', 'top')
    ]
  });

  /* =====================================================================
     21 · TARJETA GRÁFICA (fuera del PC, con los ventiladores hacia arriba)
     Los ventiladores van atornillados al disipador y salen con él; por eso «viajan» con el disipador.
     ===================================================================== */
  let gpuDust = false; // el disipador sucio también ensucia el dibujo de los ventiladores
  function rotor(c, x, y, r, o) {
    c.fillStyle = '#07080a'; A.circle(c, x, y, r); c.fill();
    c.save(); c.translate(x, y); c.rotate(A.spin != null ? A.spin : o.ang || 0.3);
    for (let i = 0; i < 9; i++) {
      c.rotate(TAU / 9);
      if (o.broken && (i === 2 || i === 3)) continue;
      c.fillStyle = A.lg(c, 0, 0, r * 0.94, 0, [[0, '#4a4e56'], [1, '#26282d']]);
      c.beginPath(); c.moveTo(r * 0.26, -r * 0.08); c.quadraticCurveTo(r * 0.62, -r * 0.46, r * 0.95, -r * 0.2); c.lineTo(r * 0.95, r * 0.1); c.quadraticCurveTo(r * 0.6, -r * 0.1, r * 0.26, r * 0.14); c.closePath(); c.fill();
    }
    if (o.broken) { c.fillStyle = '#34373d'; c.beginPath(); c.moveTo(r * 0.3, r * 0.34); c.lineTo(r * 0.52, r * 0.44); c.lineTo(r * 0.4, r * 0.58); c.closePath(); c.fill(); }
    c.restore();
    c.fillStyle = A.rg(c, x, y, 0, r * 0.32, [[0, '#5d626b'], [1, '#22242a']], x - r * 0.1, y - r * 0.1); A.circle(c, x, y, r * 0.3); c.fill();
    c.fillStyle = '#e04a2e'; A.circle(c, x, y, r * 0.17); c.fill(); A.text(c, 'H', x, y + 0.5, r * 0.17, 'rgba(255,255,255,.85)', 'center', '800');
    if (o.broken) A.crack(c, x + r * 0.3, y + r * 0.25, r * 0.5, 7);
    if (o.dusty) fluff(c, x - r * 0.8, y - r * 0.8, r * 1.6, r * 1.6, 30, 53 + Math.round(x));
  }
  const gpuFan = (id, cx, side) => ({
    id, name: 'Ventilador ' + side, kind: 'module', shape: { x: cx - 118, y: 172, w: 236, h: 236 }, z: 45, needs: ['sink'], rides: 'sink', tool: ['hand'], price: 12, defectLevel: 0, spin: true,
    meter: { label: 'Ventilador ' + side, ok: '12 V ⎓ · 0.35 A — gira', bad: 'OL — bobina abierta' },
    draw(c, st, env) {
      if (env && env.on && !env.on('sink')) return; // se ha ido con el disipador
      if (A.spin == null) { // marco y orejetas: no se repintan mientras gira
        c.save(); A.shadow(c, 8, 4); c.fillStyle = '#1a1c20';
        [[-98, -98], [98, 98]].forEach((d) => { c.beginPath(); c.moveTo(cx + d[0] * 0.55, 290 + d[1] * 0.9); c.lineTo(cx + d[0] * 1.14, 290 + d[1] * 0.86); c.lineTo(cx + d[0] * 1.14, 290 + d[1] * 1.14); c.lineTo(cx + d[0] * 0.86, 290 + d[1] * 1.14); c.lineTo(cx + d[0] * 0.9, 290 + d[1] * 0.55); c.closePath(); c.fill(); });
        A.circle(c, cx, 290, 116); c.fill(); c.restore();
        c.strokeStyle = 'rgba(255,255,255,.1)'; c.lineWidth = 2; A.circle(c, cx, 290, 107); c.stroke();
      }
      rotor(c, cx, 290, 103, { broken: st.faulty, dusty: gpuDust, ang: cx < 380 ? 0.3 : 0.9 });
    }
  });
  const fanScrews = (id, cx) => [S(id + 'a', cx - 98, 192, 7, 'ph0', id, ['shroud'], 47), S(id + 'b', cx + 98, 388, 7, 'ph0', id, ['shroud'], 47)].map((s) => { s.rides = 'sink'; return s; });
  // el conector del ventilador se queda en la placa cuando el disipador (y el ventilador con él) está fuera
  const fanPlug = (o) => { const p = plug(o), d = p.draw; p.draw = (c, st, env) => { if (env.on('sink')) d(c, st, env); else A.socket(c, o.x, o.y, o.w, o.h, {}); }; return p; };
  const vramPart = (id, x, y) => ({
    id, name: 'Memoria de vídeo ' + id.toUpperCase(), kind: 'module', shape: { x, y, w: 54, h: 40 }, z: 15, under: ['shroud', 'sink'], tool: ['tweezers'], price: 9, defectLevel: 2,
    pads: [{ x: x + 27, y: y + 20, r: 24 }], heat: 'hotair',
    footprint(c) { ballGrid(c, x, y, 54, 40, 6); },
    draw(c) { A.ic(c, x, y, 54, 40, { pins: 'none', label: 'GDDR', sub: '2 GB' }); },
    defect(c) { A.burn(c, x + 40, y + 12, 7); A.crack(c, x + 24, y + 22, 26, G.hash(id)); }
  });
  const fetPart = (id, y, n) => ({
    id, name: 'MOSFET de la fase ' + n, kind: 'module', shape: { x: 540, y, w: 40, h: 40 }, z: 15, under: ['shroud', 'sink'], tool: ['tweezers'], price: 2.5, defectLevel: 9,
    pads: [{ x: 560, y: y + 20, r: 22 }], heat: 'hotair',
    meter: { label: 'MOSFET fase ' + n + ' (drenador‑fuente)', ok: '0.48 V — diodo OK', bad: '0.00 V — ¡CORTO!' },
    footprint(c) { c.fillStyle = '#d9bb62'; c.fillRect(544, y + 4, 32, 18); for (let i = 0; i < 4; i++) c.fillRect(545 + i * 8.6, y + 28, 5, 9); },
    draw(c) {
      c.save(); A.shadow(c, 3, 2); c.fillStyle = A.lg(c, 540, y, 580, y + 40, [[0, '#3a3b40'], [1, '#151517']]); A.rr(c, 540, y, 40, 40, 3); c.fill(); c.restore();
      c.fillStyle = 'rgba(255,255,255,.2)'; A.circle(c, 547, y + 7, 2); c.fill(); A.text(c, 'DrMOS', 560, y + 21, 8, 'rgba(210,210,215,.55)', 'center', '500');
    }
  });
  def({
    id: 'gpu', name: 'Tarjeta gráfica', w: 760, h: 560, depth: 22, wall: ['#08090b', '#34383f'],
    base(c) {
      // chapa trasera y contactos de la ranura
      A.metal(c, 22, 92, 40, 396, 4, { color: '#c9cdd3', grain: 'v' });
      c.fillStyle = '#0b0b0c'; [[130, 64], [214, 64], [298, 64]].forEach((p) => { A.rr(c, 32, p[0], 20, p[1], 3); c.fill(); });
      c.fillStyle = '#0b0b0c'; A.rr(c, 30, 396, 24, 60, 4); c.fill(); c.fillStyle = 'rgba(0,0,0,.4)'; for (let i = 0; i < 5; i++) { A.rr(c, 34, 402 + i * 10, 16, 5, 2); c.fill(); }
      c.fillStyle = '#17181b'; c.fillRect(150, 468, 330, 30);
      c.fillStyle = '#e0c25e'; for (let x = 156; x < 474; x += 7) { if (x > 196 && x < 212) continue; c.fillRect(x, 474, 4, 22); }
    },
    powered(c, env) { if (env.on('shroud')) { c.fillStyle = 'rgba(120,235,255,.9)'; A.rr(c, 300, 468, 160, 6, 3); c.fill(); A.glow(c, 380, 471, 46, 'rgba(90,220,255,.5)'); } },
    parts: [
      {
        id: 'pcb', name: 'Placa de la gráfica', kind: 'board', fixed: true, shape: { x: 60, y: 110, w: 660, h: 360 }, z: 5, under: ['shroud'],
        draw(c) {
          gpuDust = false; // la placa se pinta la primera: el disipador, si está a la vista y sucio, lo vuelve a activar
          A.pcb(c, 'gpu', 60, 110, 660, 360, { color: 'black', r: 6, buses: 12 });
          [[76, 126], [704, 126], [76, 454], [704, 454]].forEach((p) => A.mhole(c, p[0], p[1], 7));
          // salidas de vídeo junto a la chapa
          [130, 214, 298].forEach((y) => A.metal(c, 62, y - 4, 44, 72, 3, { color: '#c3c7cd', blur: 3 }));
          // fases de alimentación: bobinas y condensadores
          [200, 256, 312].forEach((y) => { c.save(); A.shadow(c, 3, 2); c.fillStyle = A.lg(c, 592, 0, 636, 0, [[0, '#858a92'], [1, '#4a4e55']]); A.rr(c, 592, y - 2, 44, 44, 5); c.fill(); c.restore(); A.text(c, 'R15', 614, y + 20, 10, 'rgba(255,255,255,.55)', 'center', '600'); });
          for (let i = 0; i < 4; i++) A.elcap(c, 528 + i * 34, 392, 12, { sleeve: '#5b2f8f' });
          A.smdRow(c, 252, 344, 9, 22, 0, 14, 8, ['c', 'c', 'r', 'c']); A.smdRow(c, 252, 208, 9, 22, 0, 14, 8, ['c', 'r', 'c', 'c']);
          A.ic(c, 150, 330, 60, 44, { pins: 'dual', n: 6, label: 'PWM' }); A.ic(c, 150, 220, 46, 46, { label: 'BIOS' });
          // entrada de corriente de 8 pines
          c.save(); A.shadow(c, 4, 2); c.fillStyle = '#17181b'; A.rr(c, 660, 150, 46, 104, 4); c.fill(); c.restore();
          c.fillStyle = '#e8e2d2'; for (let i = 0; i < 4; i++) { A.rr(c, 666, 158 + i * 24, 14, 16, 2); c.fill(); A.rr(c, 686, 158 + i * 24, 14, 16, 2); c.fill(); }
          A.text(c, 'HALCÓN G‑8', 178, 426, 20, 'rgba(240,240,235,.7)', 'left', '800');
          A.silk(c, 'rev 1.2 · 12 GB', 180, 448, 9, 'left'); A.silk(c, 'FAN1', 369, 438, 8); A.silk(c, 'FAN2', 417, 438, 8); A.silk(c, '12V', 683, 268, 9);
          A.silk(c, 'Q1', 524, 220, 8); A.silk(c, 'Q2', 524, 276, 8); A.silk(c, 'Q3', 524, 332, 8);
        }
      },
      {
        id: 'core', name: 'Chip gráfico (GPU)', kind: 'module', shape: { x: 320, y: 220, w: 120, h: 120 }, z: 15, under: ['shroud', 'sink'], tool: ['tweezers'], price: 95, defectLevel: 9,
        pads: [{ x: 380, y: 280, r: 42 }], heat: 'bga',
        footprint(c) { ballGrid(c, 320, 220, 120, 120, 7.4); },
        draw(c, st, env) {
          c.save(); A.shadow(c, 5, 2); c.fillStyle = A.lg(c, 320, 220, 440, 340, [[0, '#2f7a52'], [1, '#17482e']]); A.rr(c, 320, 220, 120, 120, 4); c.fill(); c.restore();
          c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 1; A.rr(c, 323, 223, 114, 114, 3); c.stroke();
          c.fillStyle = '#b89163'; for (let i = 0; i < 8; i++) { c.fillRect(330 + i * 13, 227, 7, 4); c.fillRect(330 + i * 13, 329, 7, 4); }
          c.fillStyle = A.lg(c, 346, 246, 414, 314, [[0, '#f4f6f8'], [0.5, '#aeb4bd'], [1, '#d9dde3']]); A.rr(c, 346, 246, 68, 68, 2); c.fill();
          A.text(c, 'HALCÓN', 380, 274, 10, 'rgba(40,44,52,.7)', 'center', '800'); A.text(c, 'G8‑XT', 380, 290, 9, 'rgba(40,44,52,.55)', 'center', '600');
          c.fillStyle = '#e0c25e'; c.beginPath(); c.moveTo(323, 337); c.lineTo(335, 337); c.lineTo(323, 325); c.closePath(); c.fill();
          if (cracked(st, env)) hairlines(c, 320, 220, 120, 120, 11);
        }
      },
      vramPart('v1', 250, 236), vramPart('v2', 250, 290), vramPart('v3', 456, 236), vramPart('v4', 456, 290),
      fetPart('q1', 200, 1), fetPart('q2', 256, 2), fetPart('q3', 312, 3),
      {
        id: 'sink', name: 'Disipador', kind: 'module', shape: { x: 110, y: 120, w: 540, h: 320 }, z: 30, under: ['shroud'], tool: ['hand'], locks: ['fan1Plug', 'fan2Plug'], price: 35, defectLevel: 0,
        draw(c, st) {
          gpuDust = !!st.dirty;
          A.fins(c, 110, 120, 540, 320, { dir: 'v', color: '#9aa0a8' });
          [166, 286, 394].forEach((y, i) => { c.strokeStyle = A.lg(c, 0, y - 7, 0, y + 7, [[0, '#f0b98a'], [0.5, '#c77b45'], [1, '#7d4a26']]); c.lineWidth = 13; c.lineCap = 'round'; c.beginPath(); c.moveTo(126, y); c.lineTo(600, y); c.quadraticCurveTo(634, y, 634, y + (i === 2 ? -28 : 28)); c.stroke(); });
          [[126, 136], [634, 136], [126, 424], [634, 424]].forEach((p) => { c.fillStyle = '#5d636c'; A.circle(c, p[0], p[1], 15); c.fill(); });
          if (st.dirty) { fluff(c, 112, 122, 536, 316, 150, 23); c.fillStyle = 'rgba(160,150,130,.22)'; c.fillRect(110, 120, 540, 320); }
        }
      },
      S('k1', 126, 136, 9, 'ph', 'sink', ['shroud'], 34), S('k2', 634, 136, 9, 'ph', 'sink', ['shroud'], 34), S('k3', 126, 424, 9, 'ph', 'sink', ['shroud'], 34), S('k4', 634, 424, 9, 'ph', 'sink', ['shroud'], 34),
      gpuFan('fan1', 262, 'izquierdo'), gpuFan('fan2', 522, 'derecho')
    ].concat(fanScrews('fan1', 262), fanScrews('fan2', 522), [
      fanPlug({ id: 'fan1Plug', name: 'Conector del ventilador izquierdo', x: 352, y: 446, w: 34, h: 20, of: 'fan1', tiny: true, under: ['shroud'], from: [344, 404], rest: [330, 428], bend: [0, 0], colors: ['#d22', '#111', '#e9c21c'], z: 47 }),
      fanPlug({ id: 'fan2Plug', name: 'Conector del ventilador derecho', x: 400, y: 446, w: 34, h: 20, of: 'fan2', tiny: true, under: ['shroud'], from: [440, 404], rest: [458, 428], bend: [0, 0], colors: ['#d22', '#111', '#e9c21c'], z: 47 }),
      {
        id: 'shroud', name: 'Carcasa de plástico', kind: 'cover', shape: { x: 100, y: 100, w: 600, h: 380 }, z: 50, tool: ['hand', 'spudger'], needs: ['sink', 'fan1', 'fan2'],
        draw(c) {
          const holes = () => { c.beginPath(); rrPath(c, 100, 100, 600, 380, 26); [262, 522].forEach((x) => { c.moveTo(x + 113, 290); c.arc(x, 290, 113, 0, TAU, true); }); };
          c.save(); A.shadow(c, 16, 6, 'rgba(0,0,0,.6)'); holes(); c.fillStyle = A.lg(c, 100, 100, 460, 480, [[0, '#3a3d44'], [0.5, '#25272c'], [1, '#17181b']]); c.fill('evenodd'); c.restore();
          c.save(); holes(); c.clip('evenodd');
          // aristas del molde y franjas de color
          c.fillStyle = 'rgba(255,255,255,.05)'; c.beginPath(); c.moveTo(100, 100); c.lineTo(330, 100); c.lineTo(250, 480); c.lineTo(100, 480); c.fill();
          c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.moveTo(470, 100); c.lineTo(700, 100); c.lineTo(700, 480); c.lineTo(550, 480); c.fill();
          c.strokeStyle = '#e04a2e'; c.lineWidth = 5; c.beginPath(); c.moveTo(372, 104); c.lineTo(412, 176); c.moveTo(372, 476); c.lineTo(412, 404); c.stroke();
          c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 2; [262, 522].forEach((x) => { A.circle(c, x, 290, 119); c.stroke(); });
          c.restore();
          A.text(c, 'HALCÓN', 230, 134, 22, 'rgba(255,255,255,.75)', 'center', '800'); A.text(c, 'G‑8 · 12 GB', 566, 446, 13, 'rgba(255,255,255,.45)', 'center', '700');
          c.fillStyle = 'rgba(255,255,255,.14)'; A.rr(c, 300, 468, 160, 6, 3); c.fill();
        }
      },
      S('g1', 120, 120, 9, 'ph', 'shroud'), S('g2', 680, 120, 9, 'ph', 'shroud'), S('g3', 120, 460, 9, 'ph', 'shroud'), S('g4', 680, 460, 9, 'ph', 'shroud')
    ])
  });

  /* =====================================================================
     22 · TELEVISOR (tumbado boca abajo; se abre por la tapa trasera)
     ===================================================================== */
  const LEDX = (i) => 132 + i * 38;
  const tvCap = (id, x) => ({
    id, name: 'Condensador ' + id.toUpperCase(), kind: 'module', shape: { cx: x, cy: 182, r: 22 }, z: 15, under: ['back'], tool: ['hand', 'tweezers'], price: 0.8, defectLevel: 0,
    pads: [{ x, y: 148, r: 8 }, { x, y: 216, r: 8 }], heat: 'iron',
    meter: { label: 'Condensador 1000 µF 25 V', ok: 'ESR 0.03 Ω — OK', bad: 'ESR 6.4 Ω — seco' },
    draw(c, st) { A.elcap(c, x, 182, 22, { bulged: st.faulty, sleeve: '#2a2218' }); }
  });
  def({
    id: 'tv', name: 'Televisor', w: 760, h: 600, depth: 12, wall: ['#060708', '#2a2d33'],
    sil(c) { A.rr(c, 30, 70, 700, 460, 16); c.fill(); },
    base(c) {
      A.shell(c, 30, 70, 700, 460, 16, '#17181b');
      A.metal(c, 46, 86, 668, 428, 6, { color: '#8d939b', blur: 2 });
      // nervios estampados de la chapa y altavoces
      c.strokeStyle = 'rgba(0,0,0,.16)'; c.lineWidth = 10; c.lineCap = 'round'; c.beginPath(); c.moveTo(320, 240); c.lineTo(450, 440); c.moveTo(450, 240); c.lineTo(320, 440); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 2; c.beginPath(); c.moveTo(324, 236); c.lineTo(454, 436); c.moveTo(454, 236); c.lineTo(324, 436); c.stroke();
      [58, 642].forEach((x) => { c.save(); A.shadow(c, 4, 2); c.fillStyle = '#1d1f23'; A.rr(c, x, 416, 60, 40, 8); c.fill(); c.restore(); c.fillStyle = '#0a0a0b'; c.beginPath(); c.ellipse(x + 30, 436, 22, 13, 0, 0, TAU); c.fill(); c.fillStyle = '#3a3d44'; c.beginPath(); c.ellipse(x + 30, 436, 9, 5, 0, 0, TAU); c.fill(); });
      // cintas planas del panel, que suben desde la T‑CON
      [326, 400].forEach((x) => { c.fillStyle = A.lg(c, x, 0, x + 34, 0, [[0, '#c98a2e'], [0.5, '#f0bf6a'], [1, '#b87a22']]); c.fillRect(x, 86, 34, 16); });
      A.sticker(c, 330, 330, 114, 46, ['PANEL 50" UHD', 'LM‑500 · 120 V LED'], { size: 9, color: '#e9e2c0' });
    },
    powered(c, env) {
      if (env.on('back')) { A.glow(c, 380, 522, 12, 'rgba(255,70,60,.9)'); return; }
      if (env.on('leds')) for (let i = 0; i < 14; i++) A.glow(c, LEDX(i), 486, 20, 'rgba(255,250,225,.85)');
    },
    parts: [
      {
        id: 'psu', name: 'Fuente de alimentación', kind: 'board', fixed: true, shape: { x: 70, y: 130, w: 230, h: 280 }, z: 5, under: ['back'],
        draw(c) {
          A.pcb(c, 'tvpsu', 70, 130, 230, 280, { color: 'red', r: 6, traces: 14, buses: 2 });
          [[82, 142], [288, 142], [82, 398], [288, 398]].forEach((p) => A.mhole(c, p[0], p[1], 6));
          c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; c.setLineDash([7, 5]); c.beginPath(); c.moveTo(74, 236); c.lineTo(296, 236); c.stroke(); c.setLineDash([]);
          // transformador, condensador de entrada y disipadores
          c.save(); A.shadow(c, 6, 3); c.fillStyle = '#17181b'; A.rr(c, 150, 252, 84, 84, 6); c.fill(); c.restore(); c.fillStyle = '#e2b93a'; A.rr(c, 158, 262, 68, 64, 4); c.fill(); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(158, 290, 68, 8); A.text(c, 'TR‑1', 192, 280, 10, 'rgba(60,40,0,.7)', 'center', '700');
          A.elcap(c, 112, 356, 30, { sleeve: '#15253f' }); A.text(c, '450 V', 112, 394, 8, 'rgba(255,255,255,.6)', 'center', '600');
          A.fins(c, 250, 250, 36, 132, { dir: 'h', color: '#7b818a' }); A.fins(c, 84, 252, 50, 60, { dir: 'v', color: '#7b818a' });
          c.save(); A.shadow(c, 3, 2); c.fillStyle = '#e8e2d2'; A.rr(c, 196, 352, 44, 26, 3); c.fill(); c.restore(); c.fillStyle = '#17181b'; A.circle(c, 209, 365, 5); c.fill(); A.circle(c, 227, 365, 5); c.fill();
          A.metal(c, 84, 322, 10, 30, 3, { color: '#d9dde2', blur: 1 });
          A.text(c, '⚠ ALTA TENSIÓN', 150, 246, 8, 'rgba(255,255,255,.8)', 'center', '700');
          A.silk(c, 'PS‑50', 250, 398, 9); A.silk(c, 'C1', 120, 228, 8); A.silk(c, 'C2', 180, 228, 8); A.silk(c, 'C3', 240, 228, 8); A.silk(c, 'LED', 168, 376, 8); A.silk(c, 'CA', 218, 388, 8);
        }
      },
      tvCap('c1', 120), tvCap('c2', 180), tvCap('c3', 240),
      {
        id: 'main', name: 'Placa principal', kind: 'board', fixed: true, shape: { x: 470, y: 150, w: 240, h: 250 }, z: 5, under: ['back'],
        draw(c) {
          // mazo de cables que viene de la fuente
          ['#d22', '#d22', '#111', '#111', '#e9c21c', '#2a6fd0'].forEach((col, i) => A.wire(c, [[298, 176 + i * 5], [390, 196 + i * 5], [478, 330 + i * 5]], col, 3.2));
          A.pcb(c, 'tvmain', 470, 150, 240, 250, { color: 'blue', r: 6, buses: 5 });
          [[482, 162], [698, 162], [482, 388], [698, 388]].forEach((p) => A.mhole(c, p[0], p[1], 6));
          c.save(); A.shadow(c, 3, 2); c.fillStyle = '#e8e2d2'; A.rr(c, 474, 320, 22, 44, 3); c.fill(); c.restore();
          A.metal(c, 482, 176, 60, 40, 3, { color: '#c9cdd3' }); A.text(c, 'TDT', 512, 196, 10, 'rgba(40,44,50,.55)', 'center', '700');
          A.ic(c, 520, 352, 62, 36, { pins: 'dual', n: 7, label: 'FLASH' }); A.ic(c, 600, 348, 42, 42, { label: 'AMP' });
          A.ic(c, 624, 176, 40, 34, { pins: 'dual', n: 4, label: 'DDR' });
          A.usbc(c, 672, 168, 42, 30, { mouth: 'right' }); A.metal(c, 660, 334, 56, 56, 4, { color: '#c3c7cd', blur: 3 }); c.fillStyle = '#0a0a0b'; A.rr(c, 694, 342, 20, 40, 3); c.fill();
          A.smdRow(c, 486, 232, 5, 0, 16, 16, 8, ['c', 'r', 'c', 'c', 'r']); A.smdRow(c, 626, 228, 2, 0, 50, 12, 8, ['c', 'c']);
          A.text(c, 'LUMINA MB‑50', 524, 226, 9, 'rgba(240,240,235,.7)', 'center', '700');
          A.silk(c, 'HDMI 2', 686, 396, 7); A.silk(c, 'USB', 692, 208, 8); A.silk(c, 'T‑CON', 578, 190, 8); A.silk(c, 'HDMI 1', 628, 322, 7);
        }
      },
      {
        id: 'soc', name: 'Procesador de la tele', kind: 'module', shape: { x: 522, y: 244, w: 80, h: 80 }, z: 15, under: ['back', 'msink'], tool: ['tweezers'], price: 26, defectLevel: 2,
        pads: [{ x: 562, y: 284, r: 30 }], heat: 'bga',
        meter: { label: 'Procesador (núcleo de 1,1 V)', ok: '1.10 V ⎓ — OK', bad: '0.02 V ⎓ — en corto' },
        footprint(c) { ballGrid(c, 522, 244, 80, 80, 6.6); },
        draw(c) {
          c.save(); A.shadow(c, 4, 2); c.fillStyle = A.lg(c, 522, 244, 602, 324, [[0, '#34353a'], [1, '#131315']]); A.rr(c, 522, 244, 80, 80, 3); c.fill(); c.restore();
          c.strokeStyle = 'rgba(255,255,255,.1)'; c.lineWidth = 1; A.rr(c, 525, 247, 74, 74, 2); c.stroke();
          A.text(c, 'LUMINA', 562, 276, 10, 'rgba(215,215,220,.65)', 'center', '700'); A.text(c, 'LX‑9 4K', 562, 292, 9, 'rgba(215,215,220,.45)', 'center', '500');
          c.fillStyle = 'rgba(255,255,255,.25)'; A.circle(c, 530, 316, 2.4); c.fill();
        },
        defect(c) { A.burn(c, 586, 262, 11); A.crack(c, 566, 290, 44, 6); }
      },
      {
        id: 'msink', name: 'Disipador del procesador', kind: 'cover', shape: { x: 506, y: 228, w: 112, h: 112 }, z: 40, under: ['back'], tool: ['hand', 'spudger'],
        draw(c) {
          A.fins(c, 506, 228, 112, 112, { dir: 'h', color: '#5d636c' });
          [[516, 238], [608, 330]].forEach((p) => { c.fillStyle = '#e8e2d2'; A.circle(c, p[0], p[1], 6); c.fill(); c.fillStyle = '#8a8f97'; A.circle(c, p[0], p[1], 2.5); c.fill(); });
        }
      },
      {
        id: 'hdmi', name: 'Puerto HDMI', kind: 'module', shape: { x: 656, y: 232, w: 60, h: 80 }, z: 15, under: ['back'], tool: ['tweezers', 'hand'], price: 3.5, defectLevel: 1,
        pads: [{ x: 642, y: 252, r: 8 }, { x: 642, y: 292, r: 8 }, { x: 686, y: 222, r: 8 }, { x: 686, y: 322, r: 8 }], heat: 'iron',
        meter: { label: 'HDMI 1 (detección de fuente)', ok: '5.0 V ⎓ — HPD OK', bad: '0.2 V ⎓ — sin HPD' },
        draw(c) {
          A.metal(c, 656, 232, 60, 80, 4, { color: '#c3c7cd', blur: 4 });
          c.fillStyle = '#0a0a0b'; c.beginPath(); c.moveTo(716, 242); c.lineTo(716, 302); c.lineTo(696, 302); c.lineTo(686, 292); c.lineTo(686, 252); c.lineTo(696, 242); c.closePath(); c.fill();
          c.fillStyle = '#d8c46a'; for (let i = 0; i < 7; i++) c.fillRect(700, 250 + i * 7, 8, 4);
        },
        defect(c) { c.fillStyle = '#d8c46a'; c.save(); c.translate(704, 268); c.rotate(0.7); c.fillRect(0, 0, 12, 4); c.restore(); A.crack(c, 690, 280, 30, 5); A.burn(c, 668, 300, 8); }
      },
      {
        id: 'tcon', name: 'Placa T‑CON', kind: 'module', shape: { x: 300, y: 96, w: 156, h: 64 }, z: 20, under: ['back'], tool: ['hand'], price: 19, defectLevel: 9,
        meter: { label: 'T‑CON (tensión VGH del panel)', ok: '28.4 V ⎓ — OK', bad: '3.1 V ⎓ — no genera tensiones' },
        draw(c) {
          A.pcb(c, 'tvtcon', 300, 96, 156, 64, { color: 'green', r: 4, traces: 5, buses: 0 });
          [326, 400].forEach((x) => { c.fillStyle = '#e8e2d2'; A.rr(c, x - 4, 98, 42, 12, 2); c.fill(); c.fillStyle = '#3a2a12'; c.fillRect(x - 2, 106, 38, 3); });
          A.ic(c, 352, 120, 40, 30, { pins: 'dual', n: 5, label: 'T‑CON' }); A.smdRow(c, 404, 124, 3, 14, 0, 10, 7, ['c', 'r', 'c']);
        }
      },
      S('tc1', 312, 146, 7, 'ph', 'tcon', ['back'], 26), S('tc2', 444, 112, 7, 'ph', 'tcon', ['back'], 26),
      plug({ id: 'tconPlug', name: 'Cinta plana de la T‑CON', x: 548, y: 158, w: 62, h: 22, of: 'tcon', under: ['back'], from: [452, 136], rest: [506, 122], bend: [6, -18], flex: '#e0a94a', z: 24 }),
      {
        id: 'leds', name: 'Barra de LED', kind: 'module', shape: { x: 100, y: 470, w: 560, h: 32 }, z: 20, under: ['back'], tool: ['hand'], price: 17, defectLevel: 0,
        meter: { label: 'Barra de LED (14 en serie)', ok: '42 V ⎓ — encienden los 14', bad: 'OL — un LED abierto corta la fila' },
        draw(c, st) {
          A.metal(c, 100, 470, 560, 32, 4, { color: '#d5d8dd', blur: 4 });
          c.fillStyle = '#f4f4ef'; A.rr(c, 108, 476, 544, 20, 3); c.fill();
          for (let i = 0; i < 14; i++) {
            const x = LEDX(i), dead = st.faulty && i === 5;
            c.fillStyle = '#fafaf4'; A.rr(c, x - 9, 478, 18, 16, 3); c.fill(); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1; c.stroke();
            c.fillStyle = dead ? '#1b1410' : '#f1d24a'; A.circle(c, x, 486, 5.5); c.fill();
            if (dead) A.burn(c, x, 486, 15);
          }
        }
      },
      S('lb1', 114, 486, 7, 'ph', 'leds', ['back'], 26), S('lb2', 646, 486, 7, 'ph', 'leds', ['back'], 26),
      plug({ id: 'ledPlug', name: 'Conector de la barra de LED', x: 150, y: 384, w: 36, h: 20, of: 'leds', tiny: true, under: ['back'], from: [168, 474], rest: [206, 438], bend: [0, 0], colors: ['#d22', '#111'], z: 24 }),
      {
        id: 'back', name: 'Tapa trasera', kind: 'cover', shape: { x: 30, y: 70, w: 700, h: 460 }, z: 50, tool: ['hand', 'spudger'],
        draw(c) {
          A.shell(c, 30, 70, 700, 460, 16, '#24262b');
          c.save(); A.shadow(c, 10, 4); c.fillStyle = A.lg(c, 0, 130, 0, 470, [[0, '#2f3238'], [1, '#1b1d21']]); A.rr(c, 110, 130, 540, 340, 30); c.fill(); c.restore();
          c.fillStyle = 'rgba(0,0,0,.4)'; for (let r = 0; r < 3; r++) for (let q = 0; q < 26; q++) { A.rr(c, 136 + q * 19, 146 + r * 12, 12, 5, 2); c.fill(); }
          [[310, 250], [450, 250], [310, 390], [450, 390]].forEach((p) => { c.fillStyle = '#b9bec6'; A.circle(c, p[0], p[1], 9); c.fill(); c.fillStyle = '#0a0a0b'; A.circle(c, p[0], p[1], 4.5); c.fill(); });
          A.text(c, 'LUMINA', 380, 318, 30, 'rgba(255,255,255,.16)', 'center', '800');
          A.sticker(c, 512, 408, 116, 44, ['LUMINA 50U4', '220‑240 V~ · 110 W'], { size: 9, color: '#d9d9d4' });
          // conexiones laterales y cable de corriente
          c.fillStyle = '#0c0d0f'; A.rr(c, 672, 200, 30, 170, 6); c.fill(); c.fillStyle = '#3a3d44'; [214, 250, 286, 330].forEach((y) => { A.rr(c, 679, y, 16, 24, 3); c.fill(); });
          c.fillStyle = '#0c0d0f'; A.rr(c, 132, 420, 44, 30, 6); c.fill(); c.fillStyle = '#3a3d44'; A.circle(c, 154, 435, 8); c.fill();
          c.fillStyle = '#17181b'; A.circle(c, 380, 522, 5); c.fill();
        }
      },
      S('b1', 58, 98, 11, 'sec', 'back'), S('b2', 702, 98, 11, 'sec', 'back'), S('b3', 58, 502, 11, 'sec', 'back'), S('b4', 702, 502, 11, 'sec', 'back')
    ]
  });

  /* =====================================================================
     AVERÍAS
     ===================================================================== */
  G.faults.push(
    { id: 'retro-slot', dev: 'retro', part: 'slot', fix: 'clean', tools: ['security', 'brush'], price: 22, tier: 2, grp: 'retroimg', cause: 'Ranura de cartuchos sucia (limpiar)', sym: 'Pantalla en negro o a rayas al meter el cartucho',
      diag: 'Treinta años de polvo y de soplidos: antes de culpar a un chip, mira los contactos de la ranura.',
      lines: ['Meto el cartucho, soplo, lo saco, vuelvo a soplar… y a la quinta arranca. Como entonces, pero peor.', 'La encontré en el trastero de mis padres. Enciende, pero sale todo a rayas.', 'Quiero que mi nieto vea a qué jugaba su abuelo, pero la pantalla se queda en negro.'] },
    { id: 'retro-port', dev: 'retro', part: 'ports', tools: ['security', 'ph'], price: 32, tier: 3, cause: 'Puerto de mando roto', sym: 'El mando del jugador 1 no responde',
      diag: 'Si falla con cualquier mando, el problema está en el puerto de la consola: busca pines doblados.',
      lines: ['El mando del jugador 1 no hace nada. He probado con el otro mando y tampoco, así que es la consola.', 'Mi hermano tiró del cable en plena carrera y se llevó media clavija. Desde entonces, nada.', 'Solo funciona el puerto 2. Y claro, en mi casa nadie quiere ser el jugador 2.'] },
    { id: 'retro-cap', dev: 'retro', part: ['c1', 'c2', 'c3'], tools: ['security', 'iron'], price: 45, tier: 4, cause: 'Condensador seco', sym: 'La imagen tiembla y el sonido zumba',
      diag: 'Imagen ondulada y zumbido en un aparato de más de veinte años: condensadores secos, casi seguro.',
      lines: ['La imagen baila como si hiciera mucho calor y de fondo suena un zumbido. Antes no lo hacía.', 'Treinta años guardada. Enciende, pero se ve fatal y huele un poco a pescado.', 'Va diez minutos bien y luego empieza a temblar todo. La apago, espero, y vuelta a empezar.'] },
    { id: 'retro-reg', dev: 'retro', part: 'reg', tools: ['security', 'iron', 'multimeter'], price: 48, tier: 4, cause: 'Regulador de tensión', sym: 'No enciende, ni la luz roja',
      diag: 'Sin piloto: mide los 5 V a la salida del regulador antes de tocar nada más.',
      lines: ['Ni luz roja ni nada. El alimentador está bien: lo he probado con la consola de un amigo.', 'Le enchufé el alimentador de otro aparato porque entraba. Hizo «puf» y hasta hoy.', 'Estaba jugando, olió a caliente y se apagó para siempre.'] },
    { id: 'retro-video', dev: 'retro', part: 'vdp', fix: 'reflow', tools: ['security', 'ph', 'hotair', 'lupa'], price: 95, tier: 5, grp: 'retroimg', cause: 'Chip de vídeo con soldaduras frías (resoldar)', sym: 'La imagen sale a rayas y con colores que no son',
      diag: 'Si la ranura está limpia y la imagen sigue rota, sospecha de las soldaduras del chip de vídeo: con la lupa se ven las grietas.',
      lines: ['Los muñecos salen partidos en trozos y con colores que no son. Y no es el cartucho: he probado seis.', 'Se ve como un cuadro abstracto. Bonito, pero así no hay quien pase de la primera pantalla.', 'En otro taller me dijeron que me comprara una nueva. ¡Si ya no las fabrican!'] },

    { id: 'gpu-dust', dev: 'gpu', part: 'sink', fix: 'clean', tools: ['ph', 'brush'], price: 28, tier: 3, grp: 'gpuheat', cause: 'Disipador atascado de polvo (limpiar)', sym: 'Se calienta, ruge y los juegos pegan tirones',
      diag: 'Temperatura por las nubes: lo primero, mirar cuánto polvo hay entre las aletas.',
      lines: ['Tiene cuatro años y nunca la he limpiado. Ahora ruge como un secador y los juegos van a tirones.', 'Tengo dos gatos y el ordenador en el suelo. Creo que dentro vive un tercer gato.', 'A los cinco minutos se pone a noventa y cinco grados y todo va a cámara lenta.'] },
    { id: 'gpu-fan', dev: 'gpu', part: ['fan1', 'fan2'], tools: ['ph', 'precision', 'tweezers'], price: 45, tier: 3, grp: 'gpuheat', cause: 'Ventilador roto (cambiar)', sym: 'Se calienta, ruge y los juegos pegan tirones',
      diag: 'Si un ventilador no gira o le faltan palas, el otro no da abasto.',
      lines: ['Uno de los ventiladores suena como una carraca y el otro va a tope para compensar.', 'Se me coló una brida dentro del ordenador y… clac. Ahora la gráfica se pone a noventa grados.', 'En cuanto abro un juego se calienta, ruge y el ordenador se apaga. Uno de los ventiladores ni gira.'] },
    { id: 'gpu-fet', dev: 'gpu', part: ['q1', 'q2', 'q3'], tools: ['ph', 'tweezers', 'hotair', 'multimeter'], price: 95, tier: 5, cause: 'MOSFET en corto', sym: 'Con ella puesta, el PC no arranca',
      diag: 'La fuente se protege: hay un corto en la alimentación de la tarjeta. Mide los MOSFET de uno en uno.',
      lines: ['Con la gráfica puesta, el ordenador no enciende. La quito y arranca. Algo tiene en corto.', 'Dio un chispazo, olió a quemado y ahora la fuente se protege en cuanto pulso el botón.', 'La compré de segunda mano: «poco uso», decía. Venía de minar criptomonedas tres años.'] },
    { id: 'gpu-vram', dev: 'gpu', part: ['v1', 'v2', 'v3', 'v4'], tools: ['ph', 'tweezers', 'hotair', 'microscope'], price: 120, tier: 5, grp: 'gpuimg', cause: 'Memoria de vídeo dañada (cambiar)', sym: 'Salen cuadraditos y rayas de colores',
      diag: 'Artefactos en pantalla: un chip de memoria de vídeo dañado… o las soldaduras del chip gráfico. Hay que mirar al microscopio.',
      lines: ['La pantalla se llena de cuadraditos de colores, como confeti. Hasta en el escritorio.', 'Salen rayas verdes y moradas y, a los dos minutos, pantallazo azul.', 'A los personajes les salen pinchos que llegan hasta el cielo. Mis partidas parecen una pesadilla.'] },
    { id: 'gpu-bga', dev: 'gpu', part: 'core', fix: 'reflow', tools: ['ph', 'tweezers', 'bga', 'lupa'], price: 190, tier: 6, grp: 'gpuimg', cause: 'Chip gráfico con las bolas agrietadas (reballing)', sym: 'Rayas de colores y, al rato, pantalla en negro',
      diag: 'Imagen rota que empeora en caliente: las bolas de estaño de debajo del chip gráfico están agrietadas.',
      lines: ['Los ventiladores giran, las luces se encienden, pero el monitor dice «sin señal».', 'La metí al horno, como dicen en internet. Funcionó una semana. No me juzgues.', 'Me costó novecientos euros. Arréglala, cueste lo que cueste… bueno, casi.'] },

    { id: 'tv-tcon', dev: 'tv', part: 'tcon', tools: ['security', 'ph', 'multimeter'], price: 58, tier: 3, grp: 'tvdark', cause: 'Placa T‑CON averiada', sym: 'Se oye, pero no se ve',
      diag: 'Sonido sí, imagen no: o no llega luz (barra de LED) o no llega imagen al panel (T‑CON). Mide.',
      lines: ['Se oye el telediario perfectamente, pero la pantalla está en blanco. Es una radio muy cara.', 'Salen rayas verticales de colores y luego se queda en nada. El sonido, perfecto.', 'Mi marido dice que es la antena. Yo digo que la antena no pone la pantalla así.'] },
    { id: 'tv-led', dev: 'tv', part: 'leds', tools: ['security', 'ph', 'tweezers'], price: 68, tier: 4, grp: 'tvdark', cause: 'Barra de LED fundida', sym: 'Se oye, pero no se ve',
      diag: 'Si con una linterna se adivina la imagen, la tele funciona: lo que falta es la luz de detrás.',
      lines: ['Si acerco una linterna, se ve la imagen al fondo, muy muy oscura. Pero se ve.', 'Dio un fogonazo, se apagó la pantalla y el presentador siguió hablando como si nada.', 'Mi nieto dice que le suba el brillo. Ya está al máximo, hijo.'] },
    { id: 'tv-cap', dev: 'tv', part: ['c1', 'c2', 'c3'], tools: ['security', 'iron'], price: 52, tier: 4, cause: 'Condensador de la fuente hinchado', sym: 'Hace clic, clic… y no enciende',
      diag: 'Chasquidos y piloto que parpadea: la fuente intenta arrancar y no puede. Mira los condensadores.',
      lines: ['Le doy al mando, hace clic, clic, clic… y la luz roja parpadea. De ahí no pasa.', 'Tarda diez minutos en encender. Cada semana, un minuto más. Ya ceno sin tele.', 'Hubo tormenta, se fue la luz y, al volver, la tele ya no quiso saber nada.'] },
    { id: 'tv-hdmi', dev: 'tv', part: 'hdmi', tools: ['security', 'iron', 'lupa'], price: 62, tier: 4, cause: 'Puerto HDMI dañado', sym: 'No detecta nada por HDMI',
      diag: 'Si la antena se ve y el HDMI no, mira el conector con la lupa: pines doblados o arrancados.',
      lines: ['Enchufo la consola y dice «sin señal». Con la antena se ve bien.', 'El niño tropezó con el cable y se llevó el conector por delante. Ahora baila.', 'Tengo que sujetar el cable con la mano para que se vea. Así no hay quien vea una película.'] },
    { id: 'tv-soc', dev: 'tv', part: 'soc', tools: ['security', 'tweezers', 'bga', 'microscope'], price: 175, tier: 6, cause: 'Procesador de la tele dañado', sym: 'Se queda en el logotipo y se reinicia',
      diag: 'Reinicios en el logotipo con la fuente bien: el procesador. Es un chip BGA: hay que levantarlo y soldar uno nuevo.',
      lines: ['Sale el logotipo, se apaga, sale el logotipo, se apaga… Así hasta que la desenchufo.', 'Es de cincuenta pulgadas, tiene tres años y el servicio oficial me pide más que una nueva.', 'Se actualizó sola por la noche y por la mañana ya estaba así. Qué casualidad, ¿no?'] }
  );

  /* =====================================================================
     MANUAL DEL TALLER
     ===================================================================== */
  Object.assign(MAN.DEV, {
    retro: 'Una consola de las de antes: una sola placa, un chip para cada cosa y juegos en cartucho. Todo es grande y se suelda a mano, pero tiene treinta años… y tornillos de seguridad.',
    gpu: 'La pieza del PC que dibuja los juegos. Bajo los ventiladores y un gran disipador hay un chip muy potente, su memoria y su propia fuente de alimentación. Aquí se hace la soldadura más fina del taller.',
    tv: 'Por detrás, una tele es sencilla: una fuente, una placa principal, la plaquita T‑CON que habla con el panel y una barra de LED que da la luz. Casi siempre falla la fuente o la luz.'
  });
  Object.assign(MAN.PART, {
    'retro:pcb': 'La única placa de la consola. Los chips son grandes y están separados: se ve qué hace cada uno.',
    'retro:slot': 'El conector donde entra el cartucho. Sus contactos dorados se cubren de polvo y óxido, y entonces la consola no «lee» el juego.',
    'retro:reg': 'Convierte los 9 V del alimentador en los 5 V exactos que necesitan los chips. Si muere, la consola no da señales de vida.',
    'retro:c': 'Un condensador de bote: un pequeño «depósito» de electricidad que alisa la corriente. Con los años se seca y la imagen empieza a temblar.',
    'retro:vdp': 'El chip que dibuja la imagen en la tele. Tras décadas de calentarse y enfriarse, las soldaduras de sus patas se agrietan.',
    'retro:shield': 'Una chapa que tapa los chips para que la consola no meta interferencias en la tele. Sale con dos tornillos.',
    'retro:ports': 'Una plaquita con los dos enchufes de los mandos. Se cambia entera: la sujetan dos tornillos y un cable.',
    'retro:portPlug': 'El cable que une los puertos de mando con la placa. Sale con los dedos.',
    'retro:top': 'La carcasa de arriba, con la ranura del cartucho. La cierran cuatro tornillos de seguridad: sin la punta especial no se abre.',
    'gpu:pcb': 'La placa de la tarjeta: lleva el chip gráfico, su memoria y las «fases» que le preparan la corriente.',
    'gpu:core': 'El chip gráfico: el que hace todos los cálculos. No tiene patas: va sobre cientos de bolitas de estaño (BGA) que, con el calor, acaban agrietándose.',
    'gpu:v': 'Un chip de memoria de vídeo. Guarda la imagen mientras se dibuja; si uno falla, la pantalla se llena de cuadraditos de colores.',
    'gpu:q': 'Un interruptor electrónico que alimenta al chip gráfico. Cuando falla se queda «pegado» (en corto) y la fuente del PC se niega a arrancar.',
    'gpu:sink': 'El bloque de aletas y tubos de cobre que saca el calor del chip. Los ventiladores van atornillados encima y salen con él.',
    'gpu:fan': 'Uno de los dos ventiladores que enfrían el disipador. Si se rompe una pala o se quema, la tarjeta se recalienta.',
    'gpu:fanPlug': 'El cablecito que da corriente al ventilador. Hay que soltarlo antes de levantar el disipador.',
    'gpu:shroud': 'El embellecedor de plástico que canaliza el aire de los ventiladores. Sale con cuatro tornillos.',
    'tv:psu': 'La fuente: convierte la corriente del enchufe en las tensiones que usa la tele. Ojo: su condensador grande guarda carga un rato después de desenchufar.',
    'tv:c': 'Un condensador de la salida de la fuente. Trabaja siempre caliente: es lo primero que se seca en una tele, y se ve porque la tapa se abomba.',
    'tv:main': 'La placa principal: sintoniza, recibe el HDMI y ejecuta las aplicaciones. Es el «ordenador» de la tele.',
    'tv:soc': 'El procesador de la tele, un chip BGA sin patas visibles. Si se daña, la tele se queda en el logotipo.',
    'tv:msink': 'Un pequeño disipador sobre el procesador. Sale a mano: va sujeto con dos pinzas de plástico.',
    'tv:hdmi': 'El conector del cable HDMI. Va soldado al borde de la placa y sufre cada tirón de cable.',
    'tv:tcon': 'La placa que traduce la imagen para el panel. Si falla, hay sonido pero la pantalla sale en blanco o a rayas.',
    'tv:tconPlug': 'La cinta plana que lleva la imagen de la placa principal a la T‑CON. Sale con los dedos, tirando recto.',
    'tv:leds': 'La tira de LED que ilumina la pantalla desde atrás. Van en fila: si uno se funde, se apagan todos y la imagen queda a oscuras.',
    'tv:ledPlug': 'El conector que lleva la corriente de la fuente a la barra de LED.',
    'tv:back': 'La tapa trasera de plástico. La cierran tornillos de seguridad.'
  });
  Object.assign(MAN.FAULT, {
    'retro-slot': { why: 'Los contactos de la ranura llevan décadas acumulando polvo y óxido (y saliva, de tanto soplar). El cartucho ya no hace buen contacto y la consola no consigue leer el juego.', see: 'los contactos dorados de la ranura están verdosos y llenos de pelusa' },
    'retro-port': { why: 'De tanto enchufar y tirar del cable, un pin del puerto de mando se ha doblado y ya no toca. La consola no recibe los botones.', see: 'en el puerto 1, un pin está doblado y fuera de su sitio' },
    'retro-cap': { why: 'Un condensador se ha secado por dentro y ya no alisa la corriente: ese rizado se cuela en la imagen (tiembla) y en el sonido (zumba).', see: 'uno de los tres condensadores tiene la tapa abombada y una mancha marrón al pie' },
    'retro-reg': { why: 'El regulador que da los 5 V a toda la consola se ha quemado, casi siempre por usar un alimentador que no es el suyo. Sin 5 V no arranca nada.', sure: 'Por fuera está perfecto: solo lo delata el multímetro.' },
    'retro-video': { why: 'Treinta años de encender y apagar han agrietado las soldaduras del chip de vídeo. Hace contacto a ratos y la imagen sale rota. No se cambia: se vuelve a fundir el estaño con aire caliente.', sure: 'Limpia antes la ranura para descartarla. Si la imagen sigue rota, mira el chip de vídeo con la lupa: las grietas rodean sus patas.' },
    'gpu-dust': { why: 'Entre las aletas del disipador hay una manta de polvo: el aire no pasa, el chip se recalienta y baja el rendimiento para no quemarse.', see: 'el disipador y los ventiladores están cubiertos de pelusa gris' },
    'gpu-fan': { why: 'A uno de los ventiladores le faltan palas: no mueve aire y vibra. El otro no da abasto y la tarjeta se recalienta.', see: 'a un ventilador le faltan dos palas y tiene el buje agrietado' },
    'gpu-fet': { why: 'Uno de los interruptores que alimentan al chip se ha quedado «pegado»: une los 12 V con masa. La fuente del PC lo detecta y se niega a arrancar.', sure: 'No se ve nada: hay que medir los tres MOSFET, uno por uno.' },
    'gpu-vram': { why: 'Uno de los chips de memoria de vídeo está dañado: guarda mal trozos de la imagen y por eso salen cuadraditos y rayas.', see: 'uno de los cuatro chips de memoria tiene una microfisura y un punto quemado' },
    'gpu-bga': { why: 'El chip gráfico se calienta y se enfría miles de veces, y las bolitas de estaño que tiene debajo acaban agrietándose. Hay que fundirlas de nuevo en la estación de reballing.', sure: 'Con la lupa se ven grietas en el borde del chip. Las soldaduras están debajo: el soldador y el aire caliente no llegan.' },
    'tv-tcon': { why: 'La T‑CON genera las tensiones que abren y cierran los píxeles del panel. Si falla, la tele funciona y suena, pero el panel no dibuja nada.', sure: 'Por fuera no se ve nada: se confirma midiendo su tensión VGH.' },
    'tv-led': { why: 'Los LED de la barra van en serie, como las luces de Navidad antiguas: uno se ha fundido y ha apagado a todos. La imagen sigue ahí, pero sin luz detrás.', see: 'uno de los LED de la barra está negro, quemado' },
    'tv-cap': { why: 'Un condensador de la fuente se ha secado: la fuente intenta arrancar, no aguanta y se apaga. Eso son los clics.', see: 'uno de los tres condensadores de la fuente tiene la tapa abombada' },
    'tv-hdmi': { why: 'Un tirón del cable ha doblado un pin del conector HDMI y ha agrietado sus soldaduras: la tele no detecta que haya nada conectado.', see: 'un pin del puerto HDMI está doblado y hay una marca de quemado' },
    'tv-soc': { why: 'El procesador de la tele se ha dañado: arranca, falla a mitad de camino y vuelve a empezar. Es un chip BGA: se levanta con la estación de reballing y se suelda uno nuevo.', see: 'el procesador tiene una grieta y una esquina tostada' }
  });
  Object.assign(MAN.TITLE, { 'retro-video': 'Chip de vídeo con soldaduras frías', 'gpu-bga': 'Chip gráfico: bolas de estaño agrietadas' });

  /* =====================================================================
     VISTAS 3D DEL MOSTRADOR
     ===================================================================== */
  if (HV) {
    const { rrp, circ, fill, glare } = HV;

    /* ---------- consola retro, con un cartucho puesto ---------- */
    HV.add('retro', function (c) {
      c.save(); c.scale(0.84, 0.84);
      const V = HV.view(c, 0.5, 0.5), body = rrp(c, -150, -104, 300, 208, 18), hgt = 56;
      V.shadow(body, 20);
      V.solid(0, 12, body, '#111214', '#3b3e44');
      V.solid(12, hgt, body, '#9d9788', '#d8d2c2', () => { c.fillStyle = A.lg(c, -150, -104, 150, 104, [[0, '#efe9da'], [1, '#cfc9b9']]); c.fill(); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.5; c.stroke(); });
      V.top(hgt, () => {
        c.fillStyle = 'rgba(0,0,0,.16)'; for (let i = 0; i < 16; i++) { A.rr(c, -112 + i * 14.5, -96, 8, 18, 3); c.fill(); }
        c.fillStyle = '#23252a'; A.rr(c, -84, -66, 168, 58, 7); c.fill(); c.fillStyle = '#050506'; A.rr(c, -70, -46, 140, 20, 3); c.fill();
        c.fillStyle = '#1f7f86'; c.fillRect(-150, 6, 300, 5); c.fillStyle = '#e8762b'; c.fillRect(-150, 12, 300, 2);
        A.text(c, 'ZAFIRO', -24, 42, 26, 'rgba(40,42,48,.8)', 'center', '800'); A.text(c, '16', 54, 42, 26, '#1f7f86', 'center', '800');
        c.fillStyle = '#23252a'; A.rr(c, -128, 64, 50, 20, 6); c.fill(); c.fillStyle = '#e8762b'; A.rr(c, -125, 67, 22, 14, 4); c.fill();
        c.fillStyle = '#ff5a4a'; A.circle(c, -62, 74, 4); c.fill();
        c.fillStyle = '#c85e18'; A.circle(c, 108, 74, 12); c.fill(); c.fillStyle = '#f29a52'; A.circle(c, 108, 72, 10); c.fill();
      });
      // cartucho encajado en la ranura
      const cart = rrp(c, -64, -44, 128, 16, 3);
      V.solid(hgt, hgt + 74, cart, '#55595f', '#8e939b', fill(c, '#a9aeb6'));
      V.front(-28, () => {
        c.fillStyle = '#8e939b'; c.fillRect(-64, -hgt - 74, 128, 74);
        c.fillStyle = '#f4efe2'; A.rr(c, -52, -hgt - 68, 104, 50, 4); c.fill();
        c.fillStyle = '#1f7f86'; c.fillRect(-52, -hgt - 68, 104, 14); c.fillStyle = '#e8762b'; A.circle(c, -28, -hgt - 36, 10); c.fill(); c.fillStyle = '#2a2c31'; c.beginPath(); c.moveTo(-6, -hgt - 24); c.lineTo(14, -hgt - 48); c.lineTo(40, -hgt - 24); c.closePath(); c.fill();
        A.text(c, 'TURBO KOALA', 0, -hgt - 61, 8, '#fff', 'center', '800');
        c.fillStyle = 'rgba(0,0,0,.2)'; for (let i = 0; i < 5; i++) c.fillRect(-56 + i * 26, -hgt - 12, 14, 4);
      });
      V.front(104, () => {
        [-78, 14].forEach((x) => { c.fillStyle = '#b9bec6'; A.rr(c, x, -44, 64, 24, 4); c.fill(); c.fillStyle = '#17181b'; c.beginPath(); c.moveTo(x + 6, -39); c.lineTo(x + 58, -39); c.lineTo(x + 53, -25); c.lineTo(x + 11, -25); c.closePath(); c.fill(); });
        A.text(c, '1', -46, -8, 8, 'rgba(255,255,255,.5)', 'center', '700'); A.text(c, '2', 46, -8, 8, 'rgba(255,255,255,.5)', 'center', '700');
      });
      V.right(150, () => { c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(-90, -hgt, 180, hgt - 12); });
      c.restore();
    });

    /* ---------- tarjeta gráfica tumbada, ventiladores arriba ---------- */
    HV.add('gpu', function (c) {
      c.save(); c.scale(0.86, 0.86);
      const V = HV.view(c, 0.48, 0.5), board = rrp(c, -160, -84, 320, 168, 4), shroud = rrp(c, -146, -78, 300, 156, 14), hgt = 44;
      V.shadow(rrp(c, -176, -90, 340, 180, 6), 18);
      // chapa de conexiones, de pie en el extremo izquierdo
      V.solid(0, 86, rrp(c, -176, -90, 7, 180, 1), '#8f949c', '#dfe2e6', fill(c, '#eef0f2'));
      V.right(-169, () => { c.fillStyle = A.lg(c, -90, -86, 90, 0, [[0, '#e3e6ea'], [1, '#aab0b8']]); c.fillRect(-90, -86, 180, 86); c.fillStyle = 'rgba(0,0,0,.3)'; for (let i = 0; i < 7; i++) { A.rr(c, -74 + i * 22, -76, 14, 5, 2); c.fill(); A.rr(c, -74 + i * 22, -64, 14, 5, 2); c.fill(); } });
      V.solid(8, 13, board, '#050506', '#1b1d21', fill(c, '#17191d'));
      V.solid(8, 12, rrp(c, -112, 80, 176, 18, 1), '#050506', '#1b1d21', () => { c.fillStyle = '#17191d'; c.fill(); c.fillStyle = '#e0c25e'; for (let x = -108; x < 60; x += 6) { if (x > -76 && x < -64) continue; c.fillRect(x, 86, 3.4, 11); } });
      V.solid(13, hgt - 10, rrp(c, -140, -72, 288, 144, 6), '#5d636c', '#aab0b8');
      V.solid(hgt - 10, hgt, shroud, '#131417', '#2f3238', () => { c.fillStyle = A.lg(c, -146, -78, 154, 78, [[0, '#3c3f46'], [1, '#1e2024']]); c.fill(); c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 1.5; c.stroke(); });
      V.top(hgt, () => {
        [-70, 78].forEach((x, k) => {
          c.fillStyle = '#060708'; A.circle(c, x, 0, 62); c.fill(); c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = 2; A.circle(c, x, 0, 64); c.stroke();
          c.save(); c.translate(x, 0); c.rotate(0.4 + k);
          for (let i = 0; i < 9; i++) { c.rotate(TAU / 9); c.fillStyle = A.lg(c, 0, 0, 56, 0, [[0, '#4a4e56'], [1, '#26282d']]); c.beginPath(); c.moveTo(15, -5); c.quadraticCurveTo(36, -27, 57, -12); c.lineTo(57, 6); c.quadraticCurveTo(35, -6, 15, 8); c.closePath(); c.fill(); }
          c.restore();
          c.fillStyle = '#2a2c31'; A.circle(c, x, 0, 18); c.fill(); c.fillStyle = '#e04a2e'; A.circle(c, x, 0, 10); c.fill();
        });
        c.strokeStyle = '#e04a2e'; c.lineWidth = 3; c.beginPath(); c.moveTo(-2, -76); c.lineTo(10, -50); c.moveTo(-2, 76); c.lineTo(10, 50); c.stroke();
        A.text(c, 'HALCÓN', -100, -64, 10, 'rgba(255,255,255,.7)', 'center', '800');
      });
      V.front(78, () => { c.fillStyle = 'rgba(120,235,255,.85)'; A.rr(c, -50, -hgt + 2, 90, 3.5, 2); c.fill(); A.text(c, 'G‑8 · 12 GB', 96, -hgt + 5, 7, 'rgba(255,255,255,.5)', 'center', '700'); });
      V.right(154, () => { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-66, -hgt, 132, 10); c.fillStyle = '#3a3d44'; for (let i = 0; i < 14; i++) c.fillRect(-64 + i * 9.4, -hgt + 12, 5, 20); });
      c.restore();
    });

    /* ---------- televisor de pie ---------- */
    HV.add('tv', function (c) {
      c.save(); c.scale(0.9, 0.9);
      const V = HV.view(c, 0.3, 0.42), W2 = 196, D = 9, Z0 = 16, Z1 = 236;
      V.shadow(rrp(c, -W2, -22, W2 * 2, 56, 10), 18, 0.5);
      // patas
      [-150, 150].forEach((x) => V.solid(0, 6, rrp(c, x - 9, -40, 18, 86, 6), '#0d0e10', '#3a3d44', fill(c, '#4a4e56')));
      [-150, 150].forEach((x) => V.solid(6, Z0 + 2, rrp(c, x - 6, -6, 12, 14, 3), '#17181b', '#2f3238'));
      const slab = rrp(c, -W2, -D, W2 * 2, D * 2, 4);
      V.solid(Z0, Z1, slab, '#0d0e10', '#2a2c31', fill(c, '#3a3d44'));
      V.front(D, () => {
        const h = Z1 - Z0;
        c.fillStyle = '#0b0c0e'; A.rr(c, -W2, -Z1, W2 * 2, h, 5); c.fill();
        A.rr(c, -W2 + 7, -Z1 + 7, W2 * 2 - 14, h - 22, 3); c.fillStyle = A.lg(c, -W2, -Z1, W2, -Z0, [[0, '#26303e'], [0.6, '#0d1118'], [1, '#07090c']]); c.fill();
        A.rr(c, -W2 + 7, -Z1 + 7, W2 * 2 - 14, h - 22, 3); glare(c, -W2 + 7, -Z1 + 7, W2 * 2 - 14, h - 22);
        A.text(c, 'LUMINA', 0, -Z0 - 8, 8, 'rgba(255,255,255,.55)', 'center', '700');
        c.fillStyle = '#ff4a3c'; A.circle(c, W2 - 18, -Z0 - 8, 2.2); c.fill();
      });
      V.right(W2, () => { c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(-D, -Z1, D * 2, Z1 - Z0); });
      c.restore();
    });
  }
})();
