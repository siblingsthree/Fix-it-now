/* Fix It Now — quinta tanda (marcas ficticias): PC de sobremesa, robot aspirador y tablet,
   con sus averías, su vista 3D para el mostrador y sus páginas del manual */
(function () {
  'use strict';
  const G = window.G, A = G.art, TAU = Math.PI * 2;
  const { def, S, plug } = G._dev;
  const HV = G.hero, MAN = G.man;

  /* ---------- utilidades de dibujo de esta tanda ---------- */
  // rectángulo redondeado que se suma al trazado en curso (para tapas con huecos, relleno par‑impar)
  function rrAdd(c, x, y, w, h, r) {
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  /* conector con cable de recorrido libre (pasacables de la caja, mazos largos): como plug(), pero el cable
     pasa por los puntos de `path` hasta el zócalo; suelto, cuelga por `loose` hasta `rest` */
  function lead(o) {
    const { x, y, w, h } = o, horiz = o.axis === 'x';
    return {
      id: o.id, name: o.name, kind: 'plug', shape: { x, y, w, h }, of: o.of, under: o.under || [], needs: o.needs || [], tiny: !!o.tiny, z: o.z == null ? 24 : o.z,
      draw(c, st, env) {
        const hostOn = !o.host || env.on(o.host);
        if (hostOn) A.socket(c, x, y, w, h, { color: o.socket || '#e9e3d2' });
        if (!env.on(o.of)) return;
        const in_ = st.plugged && hostOn, end = in_ ? [x + w / 2, y + h / 2] : o.rest, pts = (in_ ? o.path : o.loose).concat([end]);
        o.colors.forEach((col, i, arr) => {
          const off = (i - (arr.length - 1) / 2) * (o.gap || 5);
          A.wire(c, pts.map((p, k) => { const f = k === pts.length - 1 ? 0.6 : 1; return horiz ? [p[0] + off * f, p[1]] : [p[0], p[1] + off * f]; }), col, o.wire || 3.4);
        });
        A.plugHead(c, end[0] - w / 2 + 2, end[1] - h / 2 + 2, w - 4, h - 4, { color: o.head || '#fbfaf4' });
      }
    };
  }
  // ventilador pequeño sin marco (gráfica, aspiración)
  function rotor(c, x, y, r, ang, n, col) {
    c.fillStyle = '#08090a'; A.circle(c, x, y, r); c.fill();
    c.save(); c.translate(x, y); c.rotate(ang);
    for (let i = 0; i < n; i++) {
      c.rotate(TAU / n); c.fillStyle = col || '#2c2f35';
      c.beginPath(); c.moveTo(r * 0.24, -r * 0.06); c.quadraticCurveTo(r * 0.62, -r * 0.4, r * 0.9, -r * 0.12); c.lineTo(r * 0.9, r * 0.1); c.quadraticCurveTo(r * 0.56, -r * 0.1, r * 0.24, r * 0.12); c.closePath(); c.fill();
    }
    c.restore();
    c.fillStyle = A.rg(c, x, y, 0, r * 0.3, [[0, '#5a5e66'], [1, '#23252a']], x - r * 0.08, y - r * 0.08); A.circle(c, x, y, r * 0.28); c.fill();
  }
  // condensador electrolítico visto desde arriba (funda de color y banda del negativo: que no parezca un tornillo)
  function can(c, x, y, r, col) {
    c.save(); A.shadow(c, 3, 2); c.fillStyle = col || '#1f3d7a'; A.circle(c, x, y, r); c.fill(); c.restore();
    c.fillStyle = 'rgba(235,238,242,.85)'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, r, Math.PI * 0.72, Math.PI * 1.28); c.closePath(); c.fill();
    c.fillStyle = A.rg(c, x, y, 0, r * 0.66, [[0, '#f2f4f6'], [1, '#9aa0a8']], x - r * 0.2, y - r * 0.2); A.circle(c, x, y, r * 0.64); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - r * 0.4, y); c.lineTo(x + r * 0.4, y); c.stroke();
  }
  // ranura de expansión o de memoria
  function slot(c, x, y, w, h, col) {
    c.save(); A.shadow(c, 3, 2); c.fillStyle = col || '#1d1e22'; A.rr(c, x, y, w, h, 2.5); c.fill(); c.restore();
    c.fillStyle = '#c9a94e';
    if (w >= h) for (let i = x + 6; i < x + w - 6; i += 5) c.fillRect(i, y + h * 0.36, 2.4, h * 0.3);
    else for (let i = y + 6; i < y + h - 6; i += 5) c.fillRect(x + w * 0.36, i, w * 0.3, 2.4);
  }
  // agujeros en panal (rejillas de chapa)
  function honey(c, x, y, w, h, r, col) {
    c.fillStyle = col; const dx = r * 2.6, dy = r * 2.25;
    for (let j = 0; j * dy <= h; j++) for (let i = 0; i * dx + (j % 2) * dx / 2 <= w; i++) { A.circle(c, x + i * dx + (j % 2) * dx / 2, y + j * dy, r); c.fill(); }
  }

  // frontal de plástico de la torre: es parte de la caja, no de la tapa lateral
  function towerFront(c) {
    c.save(); A.rr(c, 20, 40, 720, 560, 16); c.clip();
    c.fillStyle = A.lg(c, 692, 0, 740, 0, [[0, '#15171a'], [0.45, '#2a2d33'], [1, '#0e0f12']]); c.fillRect(692, 40, 48, 560);
    c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(690, 40, 3, 560); c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(694, 40, 1.5, 560);
    c.restore();
    c.fillStyle = '#0b0c0e'; A.circle(c, 716, 92, 15); c.fill(); c.strokeStyle = '#8fd0ff'; c.lineWidth = 2.5; c.beginPath(); c.arc(716, 92, 8.5, -Math.PI / 2 + 0.6, Math.PI * 1.5 - 0.6); c.stroke(); c.beginPath(); c.moveTo(716, 81); c.lineTo(716, 91); c.stroke();
    c.fillStyle = '#050506'; A.rr(c, 704, 124, 24, 9, 2); c.fill(); A.rr(c, 704, 141, 24, 9, 2); c.fill(); A.circle(c, 716, 166, 5); c.fill();
    c.fillStyle = '#1a4fa0'; c.fillRect(707, 127, 18, 3); c.fillRect(707, 144, 18, 3);
    c.fillStyle = 'rgba(90,190,255,.28)'; A.rr(c, 713, 196, 6, 300, 3); c.fill();
  }

  /* =====================================================================
     14 · PC DE SOBREMESA (torre tumbada sobre el banco; se abre por el lateral)
     Izquierda = trasera de la caja; derecha = frontal. La fuente va abajo, bajo su faldón.
     ===================================================================== */
  def({
    id: 'tower', name: 'PC de sobremesa', w: 760, h: 640, depth: 30, wall: ['#0b0c0f', '#3c4048'],
    sil(c) { A.rr(c, 20, 40, 720, 560, 16); c.fill(); },
    base(c) {
      A.shell(c, 20, 40, 720, 560, 16, '#2b2e34');
      c.fillStyle = '#111215'; A.rr(c, 34, 54, 654, 532, 8); c.fill();
      towerFront(c);
      // bandeja de la placa, con sus nervios
      c.fillStyle = A.lg(c, 132, 60, 540, 456, [[0, '#262a30'], [1, '#191b1f']]); A.rr(c, 132, 60, 408, 396, 4); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.05)'; c.lineWidth = 2; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(140, 110 + i * 78); c.lineTo(532, 110 + i * 78); c.stroke(); }
      // trasera: ventilador de extracción y tapas de las ranuras
      A.fan(c, 84, 126, 44, { ang: 1.1 });
      for (let i = 0; i < 5; i++) { A.metal(c, 40, 296 + i * 30, 86, 22, 2, { color: '#8f959d', blur: 2 }); c.fillStyle = 'rgba(0,0,0,.35)'; for (let k = 0; k < 6; k++) c.fillRect(50 + k * 12, 303 + i * 30, 7, 8); }
      // pasacables de goma
      [204, 330].forEach((y) => { c.fillStyle = '#34373d'; c.beginPath(); c.ellipse(548, y, 18, 40, 0, 0, TAU); c.fill(); c.fillStyle = '#050506'; c.beginPath(); c.ellipse(548, y, 11, 32, 0, 0, TAU); c.fill(); });
      c.fillStyle = '#34373d'; c.beginPath(); c.ellipse(344, 524, 34, 22, 0, 0, TAU); c.fill(); c.fillStyle = '#050506'; c.beginPath(); c.ellipse(344, 524, 26, 15, 0, 0, TAU); c.fill();
      // frontal: ventilador de entrada y su filtro
      c.fillStyle = '#1b1d21'; A.rr(c, 590, 186, 96, 244, 6); c.fill();
      A.fan(c, 638, 248, 46, { ang: 0.2 }); A.fan(c, 638, 368, 46, { ang: 0.9 });
      // faldón de la fuente y jaula de discos
      c.fillStyle = '#23262b'; c.fillRect(36, 456, 650, 6);
      c.fillStyle = '#1a1c20'; A.rr(c, 530, 458, 156, 126, 4); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.06)'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(538, 480 + i * 27); c.lineTo(678, 480 + i * 27); c.stroke(); }
      c.fillStyle = '#0c0d0f'; A.rr(c, 40, 466, 258, 116, 4); c.fill();
    },
    powered(c, env) {
      A.glow(c, 716, 92, 24, 'rgba(120,200,255,.9)');
      c.fillStyle = 'rgba(150,220,255,.95)'; A.rr(c, 713, 196, 6, 300, 3); c.fill(); for (let i = 0; i < 13; i++) A.glow(c, 716, 204 + i * 24, 15, 'rgba(90,190,255,.4)');
      if (env.on('side')) { // por la rejilla se ve la luz de dentro
        c.save(); A.rr(c, 150, 110, 330, 300, 10); c.clip(); A.glow(c, 411, 196, 120, 'rgba(255,90,90,.2)'); A.glow(c, 300, 388, 150, 'rgba(255,60,50,.16)'); A.glow(c, 300, 190, 110, 'rgba(110,200,255,.14)'); c.restore();
        return;
      }
      A.glow(c, 478, 262, 11, 'rgba(90,255,140,.9)');
      if (env.on('btn')) A.glow(c, 622, 76, 11, 'rgba(120,200,255,.9)');
      if (env.on('gpu')) { c.strokeStyle = 'rgba(255,70,60,.95)'; c.lineWidth = 3; c.beginPath(); c.moveTo(178, 388); c.lineTo(294, 388); c.moveTo(410, 388); c.lineTo(478, 388); c.stroke(); A.glow(c, 236, 388, 46, 'rgba(255,60,50,.35)'); A.glow(c, 444, 388, 30, 'rgba(255,60,50,.35)'); }
      if (env.on('ram')) for (let i = 0; i < 5; i++) A.glow(c, 411, 124 + i * 36, 12, ['rgba(255,80,80,.6)', 'rgba(255,190,70,.6)', 'rgba(90,255,140,.6)', 'rgba(80,190,255,.6)', 'rgba(190,110,255,.6)'][i]);
    },
    parts: [
      {
        id: 'pcb', name: 'Placa base', kind: 'board', fixed: true, shape: { x: 150, y: 70, w: 360, h: 380 }, z: 5, under: ['side'],
        draw(c) {
          A.pcb(c, 'tower', 150, 70, 360, 380, { color: 'black', r: 6, buses: 8, traces: 70 });
          [[204, 80], [500, 80], [204, 440], [392, 440], [330, 286]].forEach((p) => A.mhole(c, p[0], p[1], 6));
          // puertos traseros
          A.metal(c, 140, 86, 44, 46, 3, { color: '#c3c7cd', blur: 3 }); c.fillStyle = '#1a4fa0'; c.fillRect(146, 94, 30, 11); c.fillRect(146, 113, 30, 11);
          A.metal(c, 140, 140, 44, 34, 3, { color: '#c3c7cd', blur: 3 }); c.fillStyle = '#0b0b0c'; A.rr(c, 146, 148, 30, 18, 3); c.fill();
          A.metal(c, 140, 182, 44, 54, 3, { color: '#c3c7cd', blur: 3 }); c.fillStyle = '#0b0b0c'; c.fillRect(146, 188, 30, 20); c.fillStyle = '#1a4fa0'; c.fillRect(146, 216, 30, 12);
          c.save(); A.shadow(c, 4, 2); c.fillStyle = '#1b1c1f'; A.rr(c, 140, 244, 44, 46, 3); c.fill(); c.restore();
          ['#6fc25a', '#e86aa0'].forEach((col, i) => { c.fillStyle = col; A.circle(c, 162, 257 + i * 20, 8); c.fill(); c.fillStyle = '#0b0b0c'; A.circle(c, 162, 257 + i * 20, 3.5); c.fill(); });
          // fuente del procesador (VRM): disipador y bobinas
          A.fins(c, 194, 98, 30, 152, { dir: 'h', color: '#5d636c' });
          for (let i = 0; i < 4; i++) { c.save(); A.shadow(c, 3, 2); c.fillStyle = A.lg(c, 236, 0, 262, 0, [[0, '#7b8088'], [1, '#474b52']]); A.rr(c, 240 + i * 30, 96, 26, 22, 3); c.fill(); c.restore(); }
          // disipador del procesador: queda debajo del ventilador
          A.fins(c, 238, 128, 124, 124, { dir: 'v', color: '#9aa0a8' });
          A.metal(c, 278, 168, 44, 44, 5, { color: '#b98a4a', blur: 2 });
          // ranuras de memoria: la segunda viene vacía
          [398, 432].forEach((x) => {
            c.save(); A.shadow(c, 4, 2); c.fillStyle = '#26282c'; A.rr(c, x, 100, 26, 192, 3); c.fill(); c.restore();
            c.fillStyle = '#0a0a0b'; c.fillRect(x + 10, 110, 6, 172); c.fillStyle = '#c9a94e'; for (let k = 0; k < 28; k++) c.fillRect(x + 11, 113 + k * 6, 4, 2.4);
            c.fillStyle = '#e8e2d2'; c.fillRect(x + 3, 97, 20, 9); c.fillRect(x + 3, 286, 20, 9);
          });
          // bajo la tarjeta gráfica: ranuras PCIe, chipset, sonido
          slot(c, 190, 378, 284, 16); slot(c, 190, 420, 128, 12);
          A.fins(c, 296, 312, 56, 56, { dir: 'h', color: '#4a4f58' });
          A.ic(c, 392, 318, 44, 44, { label: 'SIO' }); A.ic(c, 180, 326, 34, 34, { label: 'ALC' });
          can(c, 170, 406, 9, '#5a3a1a'); can(c, 170, 430, 9, '#5a3a1a'); can(c, 492, 300, 9, '#5a3a1a'); can(c, 492, 324, 9, '#5a3a1a');
          A.smdRow(c, 366, 328, 2, 0, 16, 16, 8, ['c', 'r']); A.smdRow(c, 336, 420, 3, 18, 0, 12, 7, ['c', 'r', 'c']);
          A.ic(c, 466, 100, 34, 26, { pins: 'dual', n: 3, label: 'PWM' });
          A.led(c, 478, 262, 8, {});
          A.text(c, 'TITAN H‑610M', 300, 280, 15, 'rgba(240,240,235,.72)', 'center', '800');
          A.silk(c, 'CPU_FAN', 316, 79, 7, 'right'); A.silk(c, 'A1', 411, 91, 7); A.silk(c, 'B1', 445, 91, 7); A.silk(c, 'ATX_PWR', 484, 142, 7); A.silk(c, 'PWR_LED', 478, 276, 6);
          A.silk(c, 'BAT1', 250, 318, 7); A.silk(c, 'SATA1', 426, 443, 7); A.silk(c, 'F_PANEL', 478, 443, 7); A.silk(c, 'PCIE_X16', 240, 404, 7);
        }
      },
      {
        id: 'fan', name: 'Ventilador del procesador', kind: 'module', shape: { x: 232, y: 122, w: 136, h: 136 }, z: 20, under: ['side'], tool: ['hand'], price: 8, defectLevel: 0,
        meter: { label: 'Motor del ventilador', ok: '32 Ω — bobinado OK', bad: 'OL — bobina abierta' },
        draw(c, st) { A.fan(c, 300, 190, 68, { dusty: st.dirty, broken: st.faulty, ang: 0.7 }); }
      },
      S('f1', 244, 134, 8, 'ph', 'fan', ['side'], 26), S('f2', 356, 246, 8, 'ph', 'fan', ['side'], 26),
      lead({ id: 'fanPlug', name: 'Conector del ventilador', host: 'pcb', x: 322, y: 72, w: 38, h: 20, of: 'fan', under: ['side'], axis: 'x', path: [[352, 124], [348, 104]], loose: [[352, 124], [372, 112]], rest: [392, 104], colors: ['#111', '#d22', '#e9c21c', '#2a6fd0'], gap: 4, wire: 2.8, z: 24 }),
      {
        id: 'ram', name: 'Módulo de RAM', kind: 'module', shape: { x: 398, y: 100, w: 26, h: 192 }, z: 20, under: ['side'], tool: ['hand'], price: 21, defectLevel: 9,
        draw(c) {
          c.save(); A.shadow(c, 5, 2); c.fillStyle = A.lg(c, 400, 0, 422, 0, [[0, '#d6453a'], [0.5, '#b22a22'], [1, '#6e1611']]); A.rr(c, 401, 104, 20, 184, 4); c.fill(); c.restore();
          c.fillStyle = 'rgba(0,0,0,.3)'; for (let i = 0; i < 9; i++) c.fillRect(403, 114 + i * 19, 16, 3);
          c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(403, 106, 2, 180);
          c.save(); c.translate(411, 196); c.rotate(-Math.PI / 2); A.text(c, 'DDR4 · 8 GB', 0, 0.5, 10, 'rgba(255,255,255,.85)', 'center', '700'); c.restore();
        }
      },
      {
        id: 'cmos', name: 'Pila de la BIOS', kind: 'module', shape: { cx: 250, cy: 348, r: 24 }, z: 20, under: ['side', 'gpu'], tool: ['hand', 'spudger'], price: 1, defectLevel: 9,
        meter: { label: 'Pila CR2032', ok: '3.05 V ⎓', bad: '0.38 V ⎓ — agotada' },
        footprint(c) { c.fillStyle = '#17181b'; A.circle(c, 250, 348, 27); c.fill(); c.fillStyle = '#c9a94e'; A.circle(c, 250, 348, 11); c.fill(); },
        draw(c) {
          c.save(); A.shadow(c, 4, 2); c.fillStyle = '#17181b'; A.circle(c, 250, 348, 27); c.fill(); c.restore();
          c.fillStyle = A.rg(c, 250, 348, 3, 23, [[0, '#ffffff'], [0.6, '#c4c8ce'], [1, '#858a92']], 242, 339); A.circle(c, 250, 348, 22); c.fill();
          A.text(c, '+CR2032', 250, 345, 7.5, '#555', 'center', '700'); A.text(c, '3V', 250, 355, 7.5, '#666', 'center', '600');
          A.metal(c, 268, 341, 11, 14, 2, { blur: 2 });
        }
      },
      {
        // tapa la pila: para llegar a ella hay que sacar la gráfica (su tornillo y su cable de corriente)
        id: 'gpu', name: 'Tarjeta gráfica', kind: 'module', shape: { x: 160, y: 300, w: 330, h: 96 }, z: 30, under: ['side'], tool: ['hand'], price: 95, defectLevel: 9, locks: ['gpuPlug'],
        draw(c) {
          A.metal(c, 140, 296, 26, 104, 3, { color: '#c3c7cd', blur: 3 });
          c.fillStyle = '#0b0b0c'; A.rr(c, 146, 326, 14, 26, 2); c.fill(); A.rr(c, 146, 360, 14, 26, 2); c.fill();
          c.save(); A.shadow(c, 9, 4); c.fillStyle = A.lg(c, 160, 300, 490, 396, [[0, '#33373e'], [0.5, '#1f2226'], [1, '#131417']]); A.rr(c, 160, 300, 330, 96, 9); c.fill(); c.restore();
          c.strokeStyle = 'rgba(255,255,255,.1)'; c.lineWidth = 1.5; A.rr(c, 162, 302, 326, 92, 8); c.stroke();
          rotor(c, 236, 348, 40, 0.3, 9); rotor(c, 352, 348, 40, 1.0, 9);
          c.strokeStyle = '#d6453a'; c.lineWidth = 3; c.beginPath(); c.moveTo(178, 388); c.lineTo(294, 388); c.moveTo(410, 388); c.lineTo(478, 388); c.stroke();
          A.text(c, 'GX 1650', 440, 366, 13, 'rgba(255,255,255,.55)', 'center', '800'); A.text(c, '4 GB', 440, 380, 8, 'rgba(255,255,255,.35)', 'center', '600');
        }
      },
      S('g1', 153, 309, 9, 'ph', 'gpu', ['side'], 36),
      lead({ id: 'gpuPlug', name: 'Cable de corriente de la gráfica', x: 404, y: 304, w: 46, h: 24, of: 'psu', host: 'gpu', needs: ['gpu'], under: ['side'], axis: 'y', path: [[548, 330], [506, 318]], loose: [[548, 330], [560, 346]], rest: [574, 372], colors: ['#e9c21c', '#e9c21c', '#111', '#111'], gap: 4.5, z: 34 }),
      {
        id: 'psu', name: 'Fuente de alimentación', kind: 'module', shape: { x: 44, y: 470, w: 250, h: 108 }, z: 20, under: ['side'], tool: ['hand'], price: 27, defectLevel: 0,
        meter: { label: 'Fuente (línea de 12 V)', ok: '12.1 V ⎓', bad: '0.0 V ⎓ — muerta' },
        draw(c, st) {
          c.strokeStyle = '#0c0c0d'; c.lineWidth = 24; c.lineCap = 'round'; c.beginPath(); c.moveTo(286, 524); c.lineTo(340, 524); c.stroke(); c.lineCap = 'butt';
          A.metal(c, 44, 470, 250, 108, 6, { color: '#474b53' });
          c.fillStyle = '#0e0f11'; A.circle(c, 106, 524, 44); c.fill();
          rotor(c, 106, 524, 42, 0.5, 7, '#24262b');
          c.strokeStyle = '#9aa0a8'; c.lineWidth = 1.8; for (let r = 10; r <= 42; r += 8) { A.circle(c, 106, 524, r); c.stroke(); }
          c.beginPath(); c.moveTo(62, 524); c.lineTo(150, 524); c.moveTo(106, 480); c.lineTo(106, 568); c.stroke();
          A.sticker(c, 166, 482, 118, 84, ['CIERZO 500 W', 'ATX · 230 V~ 50 Hz', '+12 V ⎓ 38 A', '⚠ NO ABRIR'], { color: '#e9e2c0', size: 10 });
          if (st.faulty) { A.burn(c, 106, 524, 60); A.burn(c, 150, 496, 26); A.burn(c, 178, 560, 20); c.fillStyle = 'rgba(20,14,8,.5)'; A.rr(c, 166, 482, 60, 84, 3); c.fill(); }
        }
      },
      S('p1', 56, 482, 9, 'ph', 'psu', ['side'], 26), S('p2', 56, 566, 9, 'ph', 'psu', ['side'], 26),
      lead({ id: 'atxPlug', name: 'Conector ATX de 24 pines', host: 'pcb', x: 472, y: 150, w: 30, h: 86, of: 'psu', under: ['side'], axis: 'y', path: [[548, 204], [520, 196]], loose: [[548, 204], [562, 222]], rest: [574, 252], colors: ['#e9c21c', '#d22', '#e07a1e', '#111', '#111', '#2a6fd0'], gap: 4.5, z: 24 }),
      {
        id: 'ssd', name: 'Disco SSD', kind: 'module', shape: { x: 538, y: 466, w: 142, h: 108 }, z: 20, under: ['side'], tool: ['hand'], price: 29, defectLevel: 9,
        meter: { label: 'Disco SSD (consumo a 5 V)', ok: '0.31 A — responde', bad: '0.00 A — no arranca' },
        draw(c) {
          A.metal(c, 538, 466, 142, 108, 6, { color: '#2a2d33' });
          c.fillStyle = '#0b0b0c'; A.rr(c, 540, 488, 12, 62, 2); c.fill(); c.fillStyle = '#c9a94e'; for (let i = 0; i < 9; i++) c.fillRect(542, 492 + i * 6.4, 7, 2.6);
          A.sticker(c, 568, 484, 100, 72, ['SSD 480 GB', 'SATA III · 2.5″', 'DC 5 V ⎓ 1.0 A', 'KERN S‑2'], { color: '#e6e6e2', size: 10 });
        }
      },
      S('d1', 562, 476, 8, 'ph', 'ssd', ['side'], 26), S('d2', 670, 564, 8, 'ph', 'ssd', ['side'], 26),
      lead({ id: 'sataPlug', name: 'Cable SATA', host: 'pcb', x: 404, y: 414, w: 44, h: 22, of: 'ssd', under: ['side'], axis: 'y', path: [[544, 520], [506, 522], [466, 474]], loose: [[544, 520], [520, 524]], rest: [494, 500], colors: ['#c0392b'], wire: 9, head: '#17181b', z: 24 }),
      {
        id: 'btn', name: 'Botón de encendido', kind: 'module', shape: { x: 606, y: 62, w: 80, h: 46 }, z: 20, under: ['side'], tool: ['hand', 'tweezers'], price: 3, defectLevel: 9,
        meter: { label: 'Pulsador de encendido', ok: '0.2 Ω al pulsar — OK', bad: 'OL — no hace contacto' },
        draw(c) {
          A.pcb(c, 'towerbtn', 606, 62, 80, 46, { color: 'green', r: 4, buses: 0, traces: 6 });
          A.metal(c, 644, 68, 34, 34, 4, { color: '#c3c7cd', blur: 3 }); c.fillStyle = '#17181b'; A.circle(c, 661, 85, 11); c.fill(); c.fillStyle = '#3a3d43'; A.circle(c, 661, 85, 6); c.fill();
          c.fillStyle = '#2a2c31'; c.fillRect(678, 79, 14, 12);
          A.led(c, 622, 76, 9, {}); A.smd(c, 614, 92, 14, 8, 'r');
          A.silk(c, 'PWR', 624, 63, 6);
        }
      },
      lead({ id: 'btnPlug', name: 'Cable del panel frontal', host: 'pcb', x: 458, y: 414, w: 40, h: 20, of: 'btn', under: ['side'], axis: 'x', path: [[618, 106], [580, 150], [578, 392], [520, 446]], loose: [[618, 106], [580, 150], [578, 392]], rest: [534, 470], colors: ['#f2f2f2', '#2a8a3a'], gap: 4, wire: 2.6, head: '#17181b', z: 25 }),
      {
        id: 'side', name: 'Tapa lateral', kind: 'cover', shape: { x: 20, y: 40, w: 672, h: 560 }, z: 50, tool: ['hand'],
        draw(c) {
          // sin sombra propia: va enrasada con el frontal y la sombra se cortaría justo ahí
          const fl = A.flat; A.flat = true; c.save(); c.beginPath(); c.rect(0, 0, 692, 640); c.clip(); A.shell(c, 20, 40, 720, 560, 16, '#353941'); c.restore(); A.flat = fl;
          c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(690, 41, 2, 558); c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(688, 42, 1.5, 556);
          c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 2; A.rr(c, 64, 62, 606, 516, 8); c.stroke();
          c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 1.5; A.rr(c, 66, 64, 602, 512, 7); c.stroke();
          // rejilla en panal sobre el procesador y la gráfica
          c.save(); A.rr(c, 150, 110, 330, 300, 10); c.clip(); honey(c, 150, 112, 330, 300, 6.5, 'rgba(0,0,0,.5)'); c.restore();
          c.fillStyle = 'rgba(0,0,0,.35)'; A.rr(c, 30, 250, 14, 140, 7); c.fill();
          A.text(c, 'CIERZO', 380, 496, 46, 'rgba(255,255,255,.07)', 'center', '800');
          A.sticker(c, 548, 524, 96, 34, ['i5 · 16 GB', 'SSD 480 GB'], { color: '#d9dde3', size: 9 });
        }
      },
      S('t1', 44, 108, 12, 'ph', 'side'), S('t2', 44, 532, 12, 'ph', 'side')
    ]
  });

  /* =====================================================================
     15 · ROBOT ASPIRADOR (boca abajo: se repara por la panza; arriba = delante)
     ===================================================================== */
  function tire(c, x, y, w, h) {
    c.save(); A.shadow(c, 5, 3); c.fillStyle = A.lg(c, x, 0, x + w, 0, [[0, '#0b0c0e'], [0.5, '#2d3036'], [1, '#0b0c0e']]); A.rr(c, x, y, w, h, 10); c.fill(); c.restore();
    c.fillStyle = 'rgba(0,0,0,.6)'; for (let i = 0; i * 13 + 14 < h; i++) c.fillRect(x + 4, y + 8 + i * 13, w - 8, 5);
    c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(x + w * 0.42, y + 6, w * 0.14, h - 12);
  }
  // cepillo central: rodillo con cerdas en espiral y láminas de goma
  function roller(c, dirty) {
    const x = 230, y = 318, w = 260, h = 66;
    c.fillStyle = '#e2b21e'; A.rr(c, 221, 334, 14, 34, 4); c.fill(); c.fillStyle = '#3a3d43'; A.rr(c, 485, 336, 14, 30, 3); c.fill();
    c.save(); A.shadow(c, 6, 3); c.fillStyle = A.lg(c, 0, y, 0, y + h, [[0, '#17181b'], [0.35, '#4a4e56'], [0.6, '#2a2d32'], [1, '#0b0c0e']]); A.rr(c, x, y, w, h, 16); c.fill(); c.restore();
    c.save(); A.rr(c, x, y, w, h, 16); c.clip();
    for (let i = -2; i < 12; i++) {
      c.strokeStyle = i % 2 ? 'rgba(226,84,48,.9)' : 'rgba(20,20,22,.9)'; c.lineWidth = i % 2 ? 9 : 5;
      c.beginPath(); c.moveTo(x + i * 28, y + h + 4); c.lineTo(x + i * 28 + 44, y - 4); c.stroke();
    }
    c.fillStyle = A.lg(c, 0, y, 0, y + h, [[0, 'rgba(0,0,0,.45)'], [0.3, 'rgba(255,255,255,.16)'], [0.55, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.55)']]); c.fillRect(x, y, w, h);
    if (dirty) {
      const rnd = G.rng(41);
      for (let i = 0; i < 90; i++) {
        const px = x + 10 + rnd() * (w - 20), sw = 6 + rnd() * 18, g = rnd() < 0.3 ? 150 : 30;
        c.strokeStyle = 'rgba(' + (g + rnd() * 50 | 0) + ',' + (g * 0.8 + rnd() * 30 | 0) + ',' + (g * 0.6 + rnd() * 20 | 0) + ',' + (0.6 + rnd() * 0.4) + ')'; c.lineWidth = 1 + rnd() * 2;
        c.beginPath(); c.moveTo(px, y - 2); c.bezierCurveTo(px + sw, y + h * 0.3, px - sw, y + h * 0.7, px + (rnd() - 0.5) * 12, y + h + 2); c.stroke();
      }
      for (let i = 0; i < 11; i++) { const g = 120 + rnd() * 50 | 0; c.fillStyle = 'rgba(' + g + ',' + (g - 6) + ',' + (g - 14) + ',.8)'; c.beginPath(); c.ellipse(x + 20 + rnd() * (w - 40), y + 10 + rnd() * (h - 20), 10 + rnd() * 14, 5 + rnd() * 7, rnd() * 3, 0, TAU); c.fill(); }
    }
    c.restore();
  }
  // cepillo lateral: tres brazos de goma con un mechón de cerdas en la punta
  function sideBrush(c, x, y, ang, broken) {
    c.save(); c.translate(x, y); c.rotate(ang);
    for (let i = 0; i < 3; i++) {
      c.rotate(TAU / 3);
      const len = broken && i > 0 ? (i === 1 ? 36 : 44) : 62;
      c.strokeStyle = '#17181b'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(len, 0); c.stroke();
      if (len > 40) { c.strokeStyle = '#e9e4d2'; c.lineWidth = 1.6; for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(len - 2, k * 1.2); c.lineTo(len + 24, k * 4.2); c.stroke(); } }
      else { c.fillStyle = '#4a4e56'; c.beginPath(); c.moveTo(len - 2, -5); c.lineTo(len + 7, -2); c.lineTo(len + 2, 0); c.lineTo(len + 8, 4); c.lineTo(len - 2, 5); c.closePath(); c.fill(); }
    }
    c.restore(); c.lineCap = 'butt';
    c.save(); A.shadow(c, 4, 2); c.fillStyle = A.rg(c, x, y, 2, 24, [[0, '#4a4e56'], [1, '#17181b']], x - 6, y - 6); A.circle(c, x, y, 24); c.fill(); c.restore();
  }
  const wheelPart = (side) => {
    const L = side === 'L', x = L ? 92 : 508, name = L ? 'izquierda' : 'derecha';
    return {
      id: 'wheel' + side, name: 'Rueda motriz ' + name, kind: 'module', shape: { x, y: 286, w: 120, h: 170 }, z: 20, under: ['bottom'], tool: ['hand'], price: 11, defectLevel: 9,
      meter: { label: 'Motor de la rueda ' + name, ok: '14 Ω — bobinado OK', bad: 'OL — motor quemado' },
      draw(c) {
        c.save(); A.shadow(c, 7, 3); c.fillStyle = A.lg(c, x, 286, x + 120, 456, [[0, '#454952'], [1, '#22252a']]); A.rr(c, x, 286, 120, 170, 14); c.fill(); c.restore();
        c.strokeStyle = 'rgba(255,255,255,.1)'; c.lineWidth = 1.5; A.rr(c, x + 2, 288, 116, 166, 12); c.stroke();
        tire(c, L ? x + 6 : x + 62, 302, 52, 138);
        const mx = L ? x + 70 : x + 14;
        A.metal(c, mx, 328, 36, 86, 9, { color: '#aeb3ba', blur: 3 });
        c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(mx + 4, 346, 28, 2); c.fillRect(mx + 4, 394, 28, 2);
        A.text(c, 'M', mx + 18, 371, 13, 'rgba(40,44,50,.6)', 'center', '800');
        c.fillStyle = '#17181b'; A.circle(c, mx + 18, 432, 9); c.fill(); c.fillStyle = '#c9a94e'; A.circle(c, mx + 18, 432, 3.5); c.fill();
      }
    };
  };
  def({
    id: 'vacuum', name: 'Robot aspirador', w: 720, h: 740, depth: 22, wall: ['#0a0b0d', '#42464e'],
    sil(c) { A.circle(c, 360, 370, 330); c.fill(); },
    base(c) {
      c.save(); A.shadow(c, 18, 8); c.fillStyle = A.rg(c, 360, 370, 60, 330, [[0, '#3c4047'], [0.9, '#272a30'], [1, '#131518']], 300, 300); A.circle(c, 360, 370, 330); c.fill(); c.restore();
      // parachoques delantero
      c.strokeStyle = '#4c5159'; c.lineWidth = 18; c.beginPath(); c.arc(360, 370, 318, Math.PI * 1.06, Math.PI * 1.94); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = 2; c.beginPath(); c.arc(360, 370, 326, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
      // chasis: lo que queda a la vista al quitar la tapa inferior
      c.fillStyle = '#101114'; A.circle(c, 360, 370, 294); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.05)'; c.lineWidth = 2; [150, 210, 262].forEach((r) => { A.circle(c, 360, 370, r); c.stroke(); });
      // alojamientos del cepillo y de la batería
      c.fillStyle = '#050506'; A.rr(c, 214, 292, 292, 118, 14); c.fill();
      c.fillStyle = A.lg(c, 0, 292, 0, 410, [[0, 'rgba(255,255,255,.06)'], [0.5, 'rgba(255,255,255,0)']]); A.rr(c, 214, 292, 292, 118, 14); c.fill();
      c.fillStyle = '#17181b'; A.rr(c, 300, 396, 120, 10, 4); c.fill(); // boca de aspiración
      // huecos de las ruedas, con su muelle y su eje
      [92, 508].forEach((x) => {
        c.fillStyle = '#08090a'; A.rr(c, x, 286, 120, 170, 14); c.fill(); c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 2; A.rr(c, x + 2, 288, 116, 166, 12); c.stroke();
        c.strokeStyle = '#8f959d'; c.lineWidth = 2.2; c.beginPath(); for (let i = 0; i <= 8; i++) c.lineTo(x + 48 + (i % 2) * 24, 316 + i * 5); c.stroke();
        c.fillStyle = '#2a2d33'; A.circle(c, x + 60, 404, 13); c.fill(); c.fillStyle = '#c9a94e'; A.circle(c, x + 60, 404, 5); c.fill();
      });
      // sensor de desnivel delantero (fijo), microrruptores del parachoques y altavoz
      c.fillStyle = '#16181b'; A.rr(c, 334, 80, 52, 18, 4); c.fill(); c.fillStyle = '#7f93ad'; A.circle(c, 348, 89, 6); c.fill(); c.fillStyle = '#2a1a33'; A.circle(c, 372, 89, 6); c.fill();
      [[150, 250], [570, 250]].forEach((p, i) => { c.save(); c.translate(p[0], p[1]); c.rotate(i ? 0.5 : -0.5); c.fillStyle = '#1d4f9a'; A.rr(c, -15, -9, 30, 18, 3); c.fill(); c.fillStyle = '#c9cdd3'; c.fillRect(-12, -14, 4, 6); c.fillRect(8, -14, 4, 6); c.fillStyle = '#e9e4d2'; c.fillRect(-4, -15, 8, 7); c.restore(); });
      c.fillStyle = '#17181b'; A.circle(c, 232, 598, 24); c.fill(); c.fillStyle = '#2c2f35'; for (let a = 0; a < 6; a++) { A.circle(c, 232 + Math.cos(a * TAU / 6) * 12, 598 + Math.sin(a * TAU / 6) * 12, 3.2); c.fill(); } A.circle(c, 232, 598, 3.2); c.fill();
      c.fillStyle = '#0a0b0d'; A.rr(c, 258, 440, 204, 152, 10); c.fill();
      // rueda loca delantera
      c.fillStyle = '#1d1f23'; A.circle(c, 360, 128, 30); c.fill(); tire(c, 348, 108, 24, 40);
      // turbina de aspiración y conducto al depósito
      c.fillStyle = '#1d1f23'; A.circle(c, 528, 536, 46); c.fill(); rotor(c, 528, 536, 38, 0.4, 11, '#34373d');
      c.fillStyle = '#17191c'; A.rr(c, 150, 484, 96, 86, 10); c.fill(); A.text(c, 'DEPÓSITO', 198, 527, 9, 'rgba(255,255,255,.18)', 'center', '700');
      // reductora del cepillo lateral
      c.fillStyle = '#23262b'; A.circle(c, 545, 190, 40); c.fill(); A.metal(c, 536, 181, 18, 18, 3, { color: '#c3c7cd', blur: 2 });
      // cableado
      A.wire(c, [[470, 230], [520, 240], [530, 214]], '#2a6fd0', 3);
      A.wire(c, [[330, 160], [322, 120], [340, 96]], '#e9c21c', 2.4); A.wire(c, [[250, 190], [200, 236], [164, 246]], '#8a5af2', 2.4); A.wire(c, [[470, 190], [520, 236], [556, 246]], '#8a5af2', 2.4);
    },
    parts: [
      {
        id: 'pcb', name: 'Placa del robot', kind: 'board', fixed: true, shape: { x: 250, y: 160, w: 220, h: 116 }, z: 5, under: ['bottom'],
        draw(c) {
          A.pcb(c, 'vac', 250, 160, 220, 116, { color: 'green', r: 8 });
          A.ic(c, 334, 178, 54, 54, { label: 'MCU', sub: 'R2' }); A.ic(c, 408, 176, 46, 32, { pins: 'dual', n: 5, label: 'DRV' }); A.ic(c, 268, 176, 46, 32, { pins: 'dual', n: 5, label: 'DRV' });
          A.smdRow(c, 300, 244, 6, 18, 0, 12, 7, ['c', 'r', 'c']); can(c, 432, 228, 11);
          A.silk(c, 'RUEDA I', 273, 243, 7); A.silk(c, 'RUEDA D', 447, 243, 7); A.silk(c, 'MOTA R2 v1.4', 360, 168, 8);
        }
      },
      wheelPart('L'), wheelPart('R'),
      S('wl1', 196, 300, 8, 'ph', 'wheelL', ['bottom'], 26), S('wl2', 196, 442, 8, 'ph', 'wheelL', ['bottom'], 26),
      S('wr1', 524, 300, 8, 'ph', 'wheelR', ['bottom'], 26), S('wr2', 524, 442, 8, 'ph', 'wheelR', ['bottom'], 26),
      plug({ id: 'wheelLPlug', name: 'Conector de la rueda izquierda', x: 256, y: 250, w: 34, h: 20, of: 'wheelL', under: ['bottom'], from: [176, 290], rest: [222, 232], bend: [-6, -22], colors: ['#d22', '#111'], z: 24 }),
      plug({ id: 'wheelRPlug', name: 'Conector de la rueda derecha', x: 430, y: 250, w: 34, h: 20, of: 'wheelR', under: ['bottom'], from: [544, 290], rest: [498, 232], bend: [6, -22], colors: ['#d22', '#111'], z: 24 }),
      {
        id: 'cliff', name: 'Sensor de desnivel', kind: 'module', shape: { x: 166, y: 168, w: 72, h: 44 }, z: 15, under: ['bottom'], tool: ['tweezers', 'hand'], price: 2.5, defectLevel: 9,
        pads: [{ x: 182, y: 226, r: 9 }, { x: 222, y: 226, r: 9 }], heat: 'iron',
        meter: { label: 'Sensor de desnivel (infrarrojo)', ok: '1.8 V — ve el suelo', bad: '0.0 V — ciego' },
        draw(c) {
          A.wire(c, [[196, 226], [226, 244], [252, 232]], '#e9c21c', 2.6); A.wire(c, [[208, 226], [232, 238], [252, 224]], '#111', 2.6);
          c.save(); A.shadow(c, 4, 2); c.fillStyle = '#16181b'; A.rr(c, 166, 168, 72, 44, 5); c.fill(); c.restore();
          c.fillStyle = A.rg(c, 186, 190, 1, 13, [[0, '#f4f6fa'], [0.6, '#9fb4cf'], [1, '#4a5a70']], 182, 186); A.circle(c, 186, 190, 12); c.fill();
          c.fillStyle = A.rg(c, 218, 190, 1, 13, [[0, '#5a3c66'], [0.7, '#1c1222'], [1, '#0a070c']], 214, 186); A.circle(c, 218, 190, 12); c.fill();
          A.text(c, 'IR', 202, 206, 7, 'rgba(255,255,255,.35)', 'center', '700');
        }
      },
      {
        id: 'bottom', name: 'Tapa inferior', kind: 'cover', shape: { cx: 360, cy: 370, r: 294 }, z: 50, tool: ['hand', 'spudger'], locks: ['sbrush'],
        draw(c) {
          c.save(); A.shadow(c, 9, 3);
          c.beginPath(); c.arc(360, 370, 294, 0, TAU); c.closePath(); rrAdd(c, 214, 292, 292, 118, 14); rrAdd(c, 258, 440, 204, 152, 10);
          c.fillStyle = A.lg(c, 100, 100, 620, 660, [[0, '#2e3137'], [0.5, '#1f2226'], [1, '#15171a']]); c.fill('evenodd'); c.restore();
          c.strokeStyle = 'rgba(255,255,255,.09)'; c.lineWidth = 2; A.circle(c, 360, 370, 290); c.stroke();
          // pasos de rueda, con las ruedas asomando
          [[92, 100], [564, 568]].forEach((p) => { c.fillStyle = '#060607'; A.rr(c, p[0], 294, 64, 154, 14); c.fill(); tire(c, p[1], 302, 52, 138); });
          // rueda loca y contactos de carga
          c.fillStyle = '#0a0b0c'; A.circle(c, 360, 128, 31); c.fill(); tire(c, 348, 108, 24, 40);
          A.metal(c, 276, 204, 46, 24, 7, { color: '#d8dade', blur: 3 }); A.metal(c, 398, 204, 46, 24, 7, { color: '#d8dade', blur: 3 });
          A.text(c, '+', 299, 240, 10, 'rgba(255,255,255,.3)', 'center', '700'); A.text(c, '−', 421, 240, 10, 'rgba(255,255,255,.3)', 'center', '700');
          // ventanas de los sensores de desnivel
          [[178, 178, 48, 24], [338, 79, 44, 19]].forEach((p) => { c.fillStyle = '#050506'; A.rr(c, p[0], p[1], p[2], p[3], 6); c.fill(); c.fillStyle = 'rgba(120,80,160,.45)'; A.rr(c, p[0] + 4, p[1] + 4, p[2] - 8, p[3] - 8, 4); c.fill(); c.fillStyle = 'rgba(255,255,255,.2)'; A.rr(c, p[0] + 6, p[1] + 5, 16, 4, 2); c.fill(); });
          // rejilla de salida del aire y cierre del depósito
          c.fillStyle = 'rgba(0,0,0,.55)'; for (let i = 0; i < 6; i++) { A.rr(c, 486, 492 + i * 15, 100 - i * 9, 7, 3.5); c.fill(); }
          c.fillStyle = 'rgba(0,0,0,.35)'; A.rr(c, 150, 496, 88, 62, 10); c.fill(); A.text(c, 'DEPÓSITO ▼', 194, 527, 9, 'rgba(255,255,255,.3)', 'center', '700');
          A.text(c, '▲ DELANTE', 360, 176, 9, 'rgba(255,255,255,.22)', 'center', '700');
          A.sticker(c, 288, 602, 144, 36, ['MOTA R2', '14.4 V ⎓ 2600 mAh'], { color: '#d9dde3', size: 10 });
        }
      },
      S('v1', 262, 104, 9, 'ph', 'bottom', [], 51), S('v2', 458, 104, 9, 'ph', 'bottom', [], 51), S('v3', 122, 500, 9, 'ph', 'bottom', [], 51), S('v4', 610, 474, 9, 'ph', 'bottom', [], 51),
      {
        id: 'brush', name: 'Cepillo central', kind: 'module', shape: { x: 222, y: 312, w: 276, h: 78 }, z: 52, under: ['guard'], tool: ['hand'], price: 9, defectLevel: 0,
        draw(c, st) { roller(c, st.dirty); }
      },
      {
        id: 'guard', name: 'Protector del cepillo', kind: 'cover', shape: { x: 212, y: 290, w: 296, h: 122 }, z: 56, tool: ['hand'],
        draw(c) {
          c.save(); A.shadow(c, 6, 3);
          c.beginPath(); rrAdd(c, 212, 290, 296, 122, 16); rrAdd(c, 242, 318, 236, 30, 8); rrAdd(c, 242, 356, 236, 30, 8);
          c.fillStyle = A.lg(c, 212, 290, 508, 412, [[0, '#454952'], [1, '#2a2d33']]); c.fill('evenodd'); c.restore();
          // por las rendijas se ve el rodillo
          [318, 356].forEach((y) => {
            c.save(); A.rr(c, 242, y, 236, 30, 8); c.clip(); c.fillStyle = '#0b0c0e'; c.fillRect(242, y, 236, 30);
            for (let i = -1; i < 10; i++) { c.strokeStyle = i % 2 ? 'rgba(226,84,48,.85)' : 'rgba(60,62,68,.9)'; c.lineWidth = i % 2 ? 8 : 5; c.beginPath(); c.moveTo(242 + i * 28, y + 34); c.lineTo(242 + i * 28 + 24, y - 4); c.stroke(); }
            c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(242, y, 236, 8); c.restore();
          });
          c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 1.5; A.rr(c, 214, 292, 292, 118, 15); c.stroke();
          c.fillStyle = '#e2b21e'; A.rr(c, 218, 334, 16, 34, 5); c.fill(); A.rr(c, 486, 334, 16, 34, 5); c.fill();
          A.text(c, '▸ PULSAR ◂', 360, 303, 8, 'rgba(255,255,255,.32)', 'center', '700');
        }
      },
      {
        id: 'battery', name: 'Batería', kind: 'module', shape: { x: 268, y: 450, w: 144, h: 132 }, z: 52, under: ['batDoor'], tool: ['hand'], price: 21, defectLevel: 9,
        meter: { label: 'Batería (14.4 V)', ok: '16.2 V ⎓ — bien', bad: '9.8 V ⎓ — agotada' },
        draw(c) {
          c.save(); A.shadow(c, 6, 3); c.fillStyle = A.lg(c, 268, 450, 412, 582, [[0, '#2f6fb8'], [1, '#173d6e']]); A.rr(c, 268, 450, 144, 132, 10); c.fill(); c.restore();
          c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 2; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(268 + i * 36, 454); c.lineTo(268 + i * 36, 578); c.stroke(); }
          c.fillStyle = 'rgba(255,255,255,.14)'; for (let i = 0; i < 4; i++) c.fillRect(276 + i * 36, 454, 6, 124);
          A.sticker(c, 282, 488, 116, 54, ['Li‑ion 14.4 V', '2600 mAh · 37 Wh', '4S1P'], { color: '#e9e9e6', size: 11 });
        }
      },
      plug({ id: 'batPlug', name: 'Conector de batería', x: 420, y: 500, w: 32, h: 40, of: 'battery', under: ['batDoor'], from: [410, 474], rest: [438, 468], bend: [10, -8], colors: ['#d22', '#111'], z: 54 }),
      {
        id: 'batDoor', name: 'Tapa de la batería', kind: 'cover', shape: { x: 258, y: 440, w: 204, h: 152 }, z: 56, tool: ['hand', 'spudger'],
        draw(c) {
          c.save(); A.shadow(c, 5, 2); c.fillStyle = A.lg(c, 258, 440, 462, 592, [[0, '#3a3e46'], [1, '#24272c']]); A.rr(c, 258, 440, 204, 152, 10); c.fill(); c.restore();
          c.strokeStyle = 'rgba(255,255,255,.1)'; c.lineWidth = 1.5; A.rr(c, 260, 442, 200, 148, 9); c.stroke();
          c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 3; A.rr(c, 326, 496, 60, 34, 5); c.stroke(); c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(386, 506, 6, 14);
          A.text(c, '+', 342, 513, 14, 'rgba(255,255,255,.25)', 'center', '700'); A.text(c, '−', 370, 513, 14, 'rgba(255,255,255,.25)', 'center', '700');
          A.text(c, 'BATERÍA', 360, 552, 10, 'rgba(255,255,255,.28)', 'center', '700');
        }
      },
      S('b1', 274, 456, 8, 'ph', 'batDoor', [], 62), S('b2', 446, 576, 8, 'ph', 'batDoor', [], 62),
      {
        id: 'sbrush', name: 'Cepillo lateral', kind: 'module', shape: { cx: 545, cy: 190, r: 34 }, z: 58, tool: ['hand'], price: 3, defectLevel: 0, spin: true,
        draw(c, st) { sideBrush(c, 545, 190, A.spin != null ? A.spin : 0.5, st.faulty); }
      },
      S('sb', 545, 190, 9, 'ph', 'sbrush', [], 62)
    ]
  });

  /* =====================================================================
     16 · TABLET (boca arriba y apaisada: se abre por delante, la pantalla hace de tapa)
     La placa va en vertical a la derecha, junto al puerto; el resto son dos celdas de batería.
     ===================================================================== */
  function tabletCracks(c) {
    const ox = 250, oy = 190, rnd = G.rng(23);
    c.save(); A.rr(c, 58, 72, 644, 456, 6); c.clip();
    // mancha del cristal líquido
    c.fillStyle = A.rg(c, 330, 300, 10, 150, [[0, 'rgba(8,4,14,.97)'], [0.7, 'rgba(40,14,70,.85)'], [1, 'rgba(110,50,160,0)']]); c.beginPath(); c.ellipse(330, 300, 170, 110, 0.5, 0, TAU); c.fill();
    ['rgba(80,255,170,.55)', 'rgba(255,90,200,.5)', 'rgba(120,170,255,.5)'].forEach((col, i) => { c.fillStyle = col; c.fillRect(470 + i * 22, 72, 3 + i, 456); });
    c.restore();
    c.save(); A.rr(c, 36, 48, 688, 504, 26); c.clip();
    c.strokeStyle = 'rgba(235,240,245,.7)'; c.lineWidth = 1.3; c.lineJoin = 'round';
    for (let i = 0; i < 15; i++) {
      const a = (i / 15) * TAU + rnd() * 0.3; let px = ox, py = oy, len = 120 + rnd() * 380;
      c.beginPath(); c.moveTo(px, py);
      for (let k = 0; k < 5; k++) { px += Math.cos(a + (rnd() - 0.5) * 0.5) * len / 5; py += Math.sin(a + (rnd() - 0.5) * 0.5) * len / 5; c.lineTo(px, py); }
      c.stroke();
    }
    c.strokeStyle = 'rgba(235,240,245,.45)'; c.lineWidth = 1;
    [26, 58, 100].forEach((r) => { c.beginPath(); for (let k = 0; k <= 12; k++) { const a = (k / 12) * TAU, rr = r * (0.8 + rnd() * 0.4); c.lineTo(ox + Math.cos(a) * rr, oy + Math.sin(a) * rr); } c.stroke(); });
    c.fillStyle = 'rgba(255,255,255,.5)'; A.circle(c, ox, oy, 5); c.fill();
    c.restore();
  }
  def({
    id: 'tablet', name: 'Tablet', w: 760, h: 600, depth: 8, wall: ['#5a6068', '#d4d8de'],
    sil(c) { A.rr(c, 20, 40, 720, 520, 34); c.fill(); },
    base(c) {
      A.metal(c, 20, 40, 720, 520, 34, { color: '#a7adb5', blur: 18 });
      c.fillStyle = '#0f1012'; A.rr(c, 32, 52, 696, 496, 24); c.fill();
      c.fillStyle = '#040405'; A.rr(c, 733, 286, 8, 28, 3); c.fill();
      // altavoces y antenas en las franjas de arriba y abajo
      [60, 512].forEach((y) => {
        c.save(); A.shadow(c, 4, 2); c.fillStyle = '#1b1d21'; A.rr(c, 70, y, 150, 28, 6); c.fill(); c.restore();
        c.fillStyle = '#3a3d43'; for (let i = 0; i < 16; i++) { A.circle(c, 82 + i * 8.4, y + 14, 2.2); c.fill(); }
        c.fillStyle = '#c97a1e'; c.fillRect(220, y + 10, 336, 7); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(220, y + 13, 336, 1);
      });
      // cámara frontal con su cinta
      A.metal(c, 362, 56, 36, 34, 6, { color: '#8e949c', blur: 3 }); c.fillStyle = '#0a0c12'; A.circle(c, 380, 73, 10); c.fill(); c.fillStyle = '#26365a'; A.circle(c, 380, 73, 5); c.fill();
      // adhesivo de la batería y nervios del chasis
      c.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 6; i++) c.fillRect(80 + i * 80, 110, 34, 380);
    },
    powered(c, env) {
      if (!env.on('screen')) return;
      c.save(); A.rr(c, 58, 72, 644, 456, 6); c.clip();
      c.fillStyle = A.lg(c, 58, 72, 702, 528, [[0, '#2a56c8'], [0.55, '#7b3fb8'], [1, '#e0637a']]); c.fillRect(58, 72, 644, 456);
      c.fillStyle = 'rgba(255,255,255,.1)'; c.beginPath(); c.ellipse(200, 520, 420, 170, -0.2, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.07)'; c.beginPath(); c.ellipse(620, 110, 260, 120, 0.3, 0, TAU); c.fill();
      A.text(c, '10:42', 380, 210, 70, 'rgba(255,255,255,.95)', 'center', '300'); A.text(c, 'martes, 14 de mayo', 380, 264, 17, 'rgba(255,255,255,.85)', 'center', '500');
      c.fillStyle = 'rgba(255,255,255,.16)'; A.rr(c, 192, 428, 376, 68, 20); c.fill();
      ['#34c27b', '#f2a33a', '#3aa0f2', '#f25a6a', '#b7bcc6', '#8a5af2'].forEach((col, i) => { c.fillStyle = col; A.rr(c, 208 + i * 60, 440, 44, 44, 11); c.fill(); c.fillStyle = 'rgba(255,255,255,.85)'; A.circle(c, 230 + i * 60, 462, 9); c.fill(); });
      c.fillStyle = 'rgba(255,255,255,.9)'; A.rr(c, 646, 84, 34, 14, 4); c.fill(); c.fillStyle = '#34c27b'; A.rr(c, 648, 86, 30, 10, 3); c.fill(); c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(680, 88, 3, 6);
      A.text(c, '⚡ 100 %', 606, 91, 11, 'rgba(255,255,255,.9)', 'center', '600');
      c.restore();
      A.glow(c, 380, 300, 330, 'rgba(120,150,255,.12)');
    },
    parts: [
      {
        // desmontable: si se moja hay que sacarla entera (chapa fuera y batería desconectada) para bañarla en la cubeta
        id: 'pcb', name: 'Placa base', kind: 'board', shape: { x: 556, y: 66, w: 160, h: 468 }, z: 5, under: ['screen'], tool: ['spudger', 'hand'], locks: ['shield', 'batPlug'],
        draw(c) {
          A.pcb(c, 'tablet', 556, 66, 160, 468, { color: 'blue', r: 10 });
          A.metal(c, 572, 82, 128, 104, 4, { color: '#c9cdd3', blur: 3 }); c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 1.2; A.rr(c, 580, 90, 112, 88, 3); c.stroke(); A.text(c, 'SoC · RAM', 636, 134, 10, 'rgba(40,44,50,.5)', 'center', '700');
          A.ic(c, 574, 204, 58, 46, { label: 'eMMC', sub: '64 GB' }); A.metal(c, 648, 202, 54, 50, 4, { color: '#b9bec6', blur: 3 }); A.text(c, 'WiFi', 675, 227, 9, 'rgba(40,44,50,.5)', 'center', '700');
          A.smdRow(c, 574, 262, 3, 0, 14, 12, 7, ['c', 'r', 'c']); A.smdRow(c, 640, 268, 1, 0, 0, 8, 14, ['l']); A.smdRow(c, 640, 320, 1, 0, 0, 8, 14, ['c']);
          // conectores que quedan bajo la chapa: pantalla y táctil (fijos) y batería
          [[646, 370, 'LCD'], [646, 430, 'TÁCTIL']].forEach((k) => {
            c.fillStyle = '#c97a1e'; c.fillRect(k[0] + 6, k[1] + 4, 70, 16); c.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 5; i++) c.fillRect(k[0] + 52, k[1] + 6 + i * 3, 24, 1);
            c.save(); A.shadow(c, 3, 2); c.fillStyle = '#2a2c30'; A.rr(c, k[0], k[1], 50, 24, 3); c.fill(); c.restore(); c.fillStyle = '#c9a94e'; for (let i = 0; i < 9; i++) c.fillRect(k[0] + 5 + i * 4.6, k[1] + 4, 2, 4);
            A.silk(c, k[2], k[0] + 25, k[1] - 6, 7);
          });
          A.silk(c, 'BAT', 602, 390, 7); A.silk(c, 'U7', 610, 270, 7); A.silk(c, 'J1', 690, 350, 7);
          A.metal(c, 574, 480, 60, 42, 4, { color: '#b9bec6', blur: 3 }); A.ic(c, 650, 484, 44, 34, { pins: 'dual', n: 5, label: 'AMP' });
          A.silk(c, 'PIZARRA‑10 MB r3', 636, 74, 7);
        }
      },
      {
        id: 'chg', name: 'Chip de carga', kind: 'module', rides: 'pcb', shape: { x: 590, y: 280, w: 40, h: 40 }, z: 15, under: ['screen'], tool: ['tweezers'], price: 2.4, defectLevel: 2,
        pads: [{ x: 610, y: 300, r: 26 }], heat: 'hotair',
        meter: { label: 'Línea de carga (VBUS → batería)', ok: '0.45 V — sin corto', bad: '0.00 V — ¡CORTO!' },
        footprint(c) { c.fillStyle = '#d9bb62'; for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) { A.circle(c, 596 + i * 7, 286 + k * 7, 2.2); c.fill(); } },
        draw(c) { A.ic(c, 590, 280, 40, 40, { pins: 'none', label: 'CHG', sub: 'BQ‑25' }); },
        defect(c) { A.burn(c, 620, 290, 8); A.crack(c, 606, 306, 18, 3); }
      },
      {
        id: 'usb', name: 'Puerto USB‑C', kind: 'module', rides: 'pcb', shape: { x: 664, y: 268, w: 54, h: 64 }, z: 15, under: ['screen'], tool: ['tweezers', 'hand'], price: 1.6, defectLevel: 1,
        pads: [{ x: 652, y: 282, r: 9 }, { x: 652, y: 318, r: 9 }, { x: 684, y: 256, r: 9 }, { x: 684, y: 344, r: 9 }], heat: 'iron',
        meter: { label: 'Puerto de carga (VBUS)', ok: '5.02 V ⎓', bad: '0.00 V ⎓ — pin roto' },
        draw(c) { A.usbc(c, 664, 268, 54, 64, { mouth: 'right' }); },
        defect(c) { A.burn(c, 708, 300, 10); c.fillStyle = '#d8c46a'; c.save(); c.translate(704, 288); c.rotate(0.7); c.fillRect(0, 0, 3, 12); c.restore(); A.crack(c, 700, 312, 20, 4); }
      },
      {
        id: 'battery', name: 'Batería', kind: 'module', shape: { x: 60, y: 96, w: 470, h: 408 }, z: 20, under: ['screen'], tool: ['spudger'], price: 19, defectLevel: 0,
        meter: { label: 'Batería (2 celdas)', ok: '3.86 V ⎓ · salud 93 %', bad: '3.21 V ⎓ · salud 38 %' },
        draw(c, st) {
          A.battery(c, 60, 96, 228, 408, { label: 'Li‑Po 3.85V', cap: '3500 mAh · celda A', swollen: st.faulty });
          A.battery(c, 302, 96, 228, 408, { label: 'Li‑Po 3.85V', cap: '3500 mAh · celda B', swollen: st.faulty });
          if (st.faulty) [174, 416].forEach((x) => { c.fillStyle = A.rg(c, x, 300, 10, 150, [[0, 'rgba(255,255,255,.2)'], [0.6, 'rgba(255,255,255,.05)'], [1, 'rgba(0,0,0,.22)']], x - 30, 250); c.beginPath(); c.ellipse(x, 300, 112, 200, 0, 0, TAU); c.fill(); });
          c.fillStyle = '#1c1d20'; c.fillRect(284, 380, 22, 44); c.fillStyle = '#2ea45b'; A.rr(c, 250, 470, 90, 26, 5); c.fill(); A.text(c, 'TIRAR', 295, 483, 10, '#0b3a1d', 'center', '700');
        }
      },
      plug({ id: 'batPlug', name: 'Conector de batería', x: 574, y: 398, w: 56, h: 26, of: 'battery', host: 'pcb', needs: ['pcb'], tiny: true, under: ['screen', 'shield'], from: [528, 410], rest: [546, 448], flex: '#1c1d20', head: '#2a2c30', socket: '#2c2e33', z: 22 }),
      {
        id: 'shield', name: 'Chapa de los conectores', kind: 'cover', shape: { x: 566, y: 356, w: 142, h: 112 }, z: 40, under: ['screen'], needs: ['pcb'], tool: ['tweezers', 'hand'],
        draw(c) {
          A.metal(c, 566, 356, 142, 112, 7, { color: '#b9bec5' });
          c.strokeStyle = 'rgba(0,0,0,.22)'; c.lineWidth = 1.5; A.rr(c, 578, 368, 118, 88, 5); c.stroke();
          c.fillStyle = 'rgba(0,0,0,.28)'; [[572, 362], [696, 362], [572, 456], [696, 456]].forEach((p) => { A.rr(c, p[0], p[1], 6, 6, 2); c.fill(); });
          A.text(c, 'LCD · TÁCTIL · BAT', 637, 406, 9, 'rgba(40,40,40,.5)', 'center', '700'); A.text(c, '▲ levantar', 637, 422, 8, 'rgba(40,40,40,.4)', 'center', '600');
        }
      },
      {
        // es una pieza (se puede romper y cambiar) y, a la vez, lo que cierra el aparato: no se coloca sin la chapa puesta
        id: 'screen', name: 'Pantalla', kind: 'module', shape: { x: 20, y: 40, w: 720, h: 520 }, z: 50, tool: ['spudger'], needs: ['shield'], price: 34, defectLevel: 0,
        draw(c, st) {
          c.save(); A.shadow(c, 6, 2); c.fillStyle = '#050506'; A.rr(c, 36, 48, 688, 504, 26); c.fill(); c.restore();
          c.fillStyle = A.lg(c, 58, 72, 702, 528, [[0, '#1a2130'], [0.6, '#0b0e14'], [1, '#06070a']]); A.rr(c, 58, 72, 644, 456, 6); c.fill();
          c.save(); A.rr(c, 36, 48, 688, 504, 26); c.clip();
          c.fillStyle = 'rgba(255,255,255,.06)'; c.beginPath(); c.moveTo(120, 48); c.lineTo(400, 48); c.lineTo(180, 552); c.lineTo(-100, 552); c.fill();
          c.fillStyle = 'rgba(255,255,255,.035)'; c.beginPath(); c.moveTo(500, 48); c.lineTo(590, 48); c.lineTo(370, 552); c.lineTo(280, 552); c.fill();
          c.restore();
          c.fillStyle = '#10131c'; A.circle(c, 380, 60, 5.5); c.fill(); c.fillStyle = '#2b3f6e'; A.circle(c, 380, 60, 2.4); c.fill();
          c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 1.2; A.rr(c, 37, 49, 686, 502, 25); c.stroke();
          if (st.faulty) tabletCracks(c);
        }
      },
      S('e1', 732, 262, 6, 'tri', 'screen'), S('e2', 732, 338, 6, 'tri', 'screen')
    ]
  });

  /* =====================================================================
     AVERÍAS
     ===================================================================== */
  G.faults.push(
    { id: 'tower-dust', dev: 'tower', part: 'fan', fix: 'clean', tools: ['ph', 'brush'], price: 22, tier: 2, sym: 'Se calienta y se apaga solo', grp: 'theat', cause: 'Polvo en el ventilador (limpiar)',
      diag: 'Sobrecalentamiento: años bajo la mesa tapan de pelusa el ventilador del procesador. O ya no gira.',
      lines: ['Lleva seis años debajo de la mesa, pegado al radiador. Ahora se apaga en cuanto abro dos pestañas.', 'Suena como un secador y a los diez minutos se apaga. El gato duerme encima, por si sirve de pista.', 'Se apaga solo en mitad de las partidas. Por la rejilla sale un aire que parece una estufa.'] },
    { id: 'tower-fan', dev: 'tower', part: 'fan', tools: ['ph'], price: 24, tier: 2, sym: 'Se calienta y se apaga solo', grp: 'theat', cause: 'Ventilador del procesador roto (cambiar)',
      diag: 'Sobrecalentamiento: ventilador del procesador parado o tapado de polvo.',
      lines: ['Antes hacía un ruido de carraca. Ahora ya no hace ningún ruido… y se apaga a los cinco minutos.', 'Al encender sale un aviso, «CPU fan error», y al rato se apaga solo.', 'Mi nieto dice que «se calienta el procesador». Yo solo sé que se apaga cuando le da la gana.'] },
    { id: 'tower-ram', dev: 'tower', part: 'ram', tools: ['ph'], price: 38, tier: 2, sym: 'Pita al encender y no da imagen', cause: 'Memoria RAM averiada',
      diag: 'Pitidos al arrancar y pantalla negra: memoria RAM.',
      lines: ['Le doy al botón, pita tres veces y la pantalla se queda en negro.', 'Empezó con pantallazos azules y ahora solo pita. Tengo ahí todas las facturas del bar.', 'Pita como un camión dando marcha atrás y no arranca.'] },
    { id: 'tower-psu', dev: 'tower', part: 'psu', tools: ['ph'], price: 45, tier: 2, sym: 'No enciende, ni un ventilador', grp: 'tpow', cause: 'Fuente de alimentación quemada',
      diag: 'Muerto del todo: o la fuente no da corriente o el botón no la pide. Mira la fuente y mide el botón.',
      lines: ['Hubo tormenta, hizo «pum» y olió a quemado. Desde entonces, ni una luz.', 'Le doy al botón y no hace absolutamente nada. Ni ventiladores ni lucecita.', 'Saltaron los plomos de casa y el ordenador no ha vuelto a encender.'] },
    { id: 'tower-btn', dev: 'tower', part: 'btn', tools: ['ph', 'multimeter'], price: 24, tier: 3, sym: 'No enciende, ni un ventilador', grp: 'tpow', cause: 'Botón de encendido roto',
      diag: 'Muerto del todo: o la fuente no da corriente o el botón no la pide. Mira la fuente y mide el botón.',
      lines: ['El botón se quedó hundido y ya no enciende. Antes había que darle tres o cuatro veces.', 'No enciende. Mi hijo lo apagaba a puñetazos en el botón, no sé si tendrá algo que ver.', 'Hay que apretar el botón con toda el alma y, aun así, nada.'] },
    { id: 'tower-cmos', dev: 'tower', part: 'cmos', tools: ['ph'], price: 16, tier: 2, sym: 'Pierde la hora cada vez que se apaga', cause: 'Pila de la BIOS agotada',
      diag: 'Pila de la placa agotada. En esta torre queda debajo de la tarjeta gráfica.',
      lines: ['Cada mañana me dice que estamos en 2009 y me pide que pulse F1.', 'Pierde la hora cada vez que lo desenchufo y luego la página del banco no me deja entrar.', 'Al encender sale una pantalla negra con letras: «CMOS checksum error». Le doy a F1 y tira.'] },
    { id: 'tower-ssd', dev: 'tower', part: 'ssd', tools: ['ph'], price: 58, tier: 3, sym: 'Dice que no encuentra el disco', cause: 'Disco SSD muerto',
      diag: 'No detecta el disco: SSD muerto. Si tienes multímetro, confírmalo antes de pedir el recambio.',
      lines: ['Pantalla negra y una frase: «No boot device found». Ayer funcionaba perfectamente.', 'Se quedó colgado guardando un trabajo y ya no arranca: dice que no hay disco.', 'Arranca, piensa un rato y me pide que «inserte un disco de arranque». ¿Qué disco, si no tiene ni ranura?'] },
    { id: 'vac-hair', dev: 'vacuum', part: 'brush', fix: 'clean', tools: ['brush'], price: 18, tier: 2, sym: 'No recoge nada y hace ruido', cause: 'Cepillo enredado de pelos (limpiar)',
      diag: 'Cepillo central enredado de pelos: limpieza a fondo.',
      lines: ['Tengo dos perros y una hija con melena. El robot ya solo pasea la pelusa por el pasillo.', 'Hace clac‑clac‑clac y se para diciendo «limpie el cepillo». ¡Si ya lo limpié en Navidad!', 'Se ha tragado un cordón de zapato y media alfombra. Ahora ni barre ni nada.'] },
    { id: 'vac-sbrush', dev: 'vacuum', part: 'sbrush', tools: ['ph'], price: 16, tier: 2, sym: 'Ya no barre las esquinas', cause: 'Cepillo lateral roto',
      diag: 'Cepillo lateral con los brazos partidos: se cambia con un tornillo.',
      lines: ['El molinillo ese que gira por fuera se ha quedado sin patas. Las esquinas están hechas un asco.', 'Se enganchó con el fleco de la alfombra y el cepillito perdió dos brazos.', 'Mi nieto lo persigue por el pasillo como si fuera un gato. En una de esas le pisó el cepillo.'] },
    { id: 'vac-wheel', dev: 'vacuum', part: ['wheelL', 'wheelR'], tools: ['ph', 'multimeter'], price: 44, tier: 3, sym: 'Da vueltas sobre sí mismo', grp: 'vspin', cause: 'Motor de una rueda quemado',
      diag: 'Gira sin avanzar: o una rueda no tira (mide los dos motores) o un sensor de desnivel ve precipicios donde no los hay.',
      lines: ['Da vueltas como un perro persiguiéndose la cola y luego pide ayuda.', 'Solo gira hacia un lado. Deja un círculo impecable en mitad del salón y el resto, ni tocarlo.', 'Dice «error de rueda». Una se mueve con la mano y la otra está dura como una piedra.'] },
    { id: 'vac-cliff', dev: 'vacuum', part: 'cliff', tools: ['ph', 'iron', 'multimeter'], price: 46, tier: 4, sym: 'Recula y gira sin parar', grp: 'vspin', cause: 'Sensor de desnivel averiado',
      diag: 'Se cree al borde de una escalera: sensor de desnivel ciego. O es una rueda: mide antes de soldar.',
      lines: ['Avanza un palmo, recula asustado y da media vuelta. Así todo el rato, como si viera fantasmas.', 'Dice «error de sensor de desnivel» en mitad del salón. Que yo sepa, no tengo precipicios en casa.', 'Desde que se cayó por las escaleras va marcha atrás y girando. Le ha cogido miedo al suelo.'] },
    { id: 'vac-battery', dev: 'vacuum', part: 'battery', tools: ['ph'], price: 46, tier: 3, sym: 'Limpia cinco minutos y se muere', cause: 'Batería agotada',
      diag: 'Batería agotada: ya no aguanta ni una habitación.',
      lines: ['Sale de la base, limpia medio pasillo y se queda tirado pidiendo que lo lleve a cargar.', 'Antes hacía toda la casa. Ahora no llega ni a la cocina.', 'Tiene cuatro años y se pasa el día en la base. Limpiar, lo que se dice limpiar, cinco minutos.'] },
    { id: 'tab-screen', dev: 'tablet', part: 'screen', tools: ['precision', 'spudger'], price: 70, tier: 3, sym: 'Pantalla rota', cause: 'Pantalla rota',
      diag: 'Cristal rajado y manchas en la imagen: pantalla completa.',
      lines: ['Se me cayó de canto en la cocina. El cristal es una telaraña y media pantalla se ve negra.', 'Mi hijo se sentó encima en el sofá. Ahora tiene una mancha morada que va creciendo.', 'Estaba en el suelo, vino el perro corriendo… El táctil va por zonas y me corto el dedo al deslizar.'] },
    { id: 'tab-battery', dev: 'tablet', part: 'battery', tools: ['precision', 'spudger'], price: 56, tier: 3, sym: 'La pantalla se está levantando', cause: 'Batería hinchada',
      diag: 'Batería hinchada: empuja la pantalla desde dentro. Cambiar sin pincharla.',
      lines: ['La pantalla se está despegando por un lado, como si algo empujase desde dentro.', 'Dura media hora y, si la dejo en la mesa, baila como una peonza: está abombada.', 'Mi marido dice que siempre ha sido así de gordita. Yo creo que antes cerraba bien.'] },
    { id: 'tab-usb', dev: 'tablet', part: 'usb', tools: ['precision', 'spudger', 'iron', 'lupa'], price: 48, tier: 4, sym: 'No carga', grp: 'tchg', cause: 'Puerto USB‑C dañado',
      diag: 'No carga: puerto USB‑C dañado o chip de carga en corto. Mira el puerto con la lupa.',
      lines: ['Los niños la usan mientras carga y tiran del cable. Ahora el conector baila y no carga.', 'Solo cargaba si apretaba el cable hacia arriba con un libro encima. Ya ni así.', 'Metí el cargador a oscuras y a la fuerza. Algo hizo «crac» ahí dentro.'] },
    { id: 'tab-wet', dev: 'tablet', part: 'pcb', fix: 'clean', cleanTool: 'ultra', tools: ['precision', 'spudger', 'ultra'], price: 64, tier: 4, sym: 'Se mojó y no enciende', cause: 'Corrosión por líquido (ultrasonidos)',
      diag: 'Líquido dentro: corrosión en la placa. Hay que sacarla entera y darle un baño de ultrasonidos.',
      lines: ['Estaba siguiendo una receta y se me volcó el caldo encima. Ha dejado de encender.', 'Mi hija la metió en la bañera «para que viera los dibujos con ella».', 'Se quedó en la terraza toda la noche y cayó una tormenta. Por la mañana, ni una luz.'] },
    { id: 'tab-chip', dev: 'tablet', part: 'chg', tools: ['precision', 'spudger', 'hotair', 'tweezers', 'microscope'], price: 98, tier: 5, sym: 'No carga', grp: 'tchg', cause: 'Chip de carga en corto',
      diag: 'No carga y el puerto está sano: chip de carga en corto. Confírmalo al microscopio.',
      lines: ['La dejé cargando con un cargador de bazar, se puso a hervir por un lado y ya no carga.', 'No carga con ningún cable, y he probado cinco. El puerto está nuevo: me lo cambiaron hace un mes.', 'Al enchufarla sale el rayito un segundo y desaparece. Y huele un poco a quemado.'] }
  );

  /* =====================================================================
     VISTAS 3D DEL MOSTRADOR
     ===================================================================== */
  /* ---------- torre de PC: de pie, con el frontal hacia el cliente ---------- */
  HV.add('tower', function (c) {
    const V = HV.view(c, 0.5, 0.5), W = 48, D = 108, HT = 218, body = HV.rrp(c, -W, -D, 2 * W, 2 * D, 7);
    V.shadow(body, 22);
    [[-W + 6, -D + 8], [W - 22, -D + 8], [-W + 6, D - 24], [W - 22, D - 24]].forEach((p) => V.solid(0, 9, HV.rrp(c, p[0], p[1], 16, 16, 4), '#030304', '#141519'));
    V.solid(9, HT, body, '#131519', '#3a3e46', () => { c.fillStyle = A.lg(c, -W, -D, W, D, [[0, '#4a4f58'], [1, '#2b2e35']]); c.fill(); c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 1.5; c.stroke(); });
    V.top(HT, () => {
      c.fillStyle = 'rgba(0,0,0,.5)'; for (let i = 0; i < 11; i++) { A.rr(c, -W + 12, -D + 26 + i * 13, 2 * W - 24, 6, 3); c.fill(); }
    });
    V.front(D, () => {
      c.fillStyle = A.lg(c, -W, 0, W, 0, [[0, '#101114'], [0.5, '#1f2226'], [1, '#0c0d0f']]); A.rr(c, -W + 2, -HT + 2, 2 * W - 4, HT - 13, 5); c.fill();
      c.save(); A.rr(c, -W + 9, -HT + 58, 2 * W - 18, HT - 96, 5); c.clip(); c.fillStyle = '#08090a'; c.fillRect(-W, -HT, 2 * W, HT); honey(c, -W + 10, -HT + 60, 2 * W - 18, HT - 96, 3, 'rgba(255,255,255,.1)'); c.restore();
      c.fillStyle = '#0a0b0c'; A.circle(c, 0, -HT + 26, 11); c.fill(); c.strokeStyle = '#8fd0ff'; c.lineWidth = 2.2; A.circle(c, 0, -HT + 26, 6.5); c.stroke();
      c.fillStyle = '#050506'; A.rr(c, -30, -HT + 42, 16, 6, 2); c.fill(); A.rr(c, -9, -HT + 42, 16, 6, 2); c.fill(); A.circle(c, 22, -HT + 45, 3.4); c.fill();
      c.fillStyle = 'rgba(90,190,255,.75)'; A.rr(c, -W + 5, -HT + 60, 3, HT - 100, 1.5); c.fill();
      A.text(c, 'CIERZO', 0, -24, 11, '#9aa0a8', 'center', '800');
    });
    V.right(W, () => {
      c.fillStyle = 'rgba(0,0,0,.26)'; c.fillRect(-D, -HT, 2 * D, HT - 9);
      c.strokeStyle = 'rgba(255,255,255,.1)'; c.lineWidth = 1.5; A.rr(c, -D + 22, -HT + 12, 2 * D - 34, HT - 34, 5); c.stroke();
      c.save(); A.rr(c, -D + 40, -HT + 34, 104, 104, 7); c.clip(); honey(c, -D + 40, -HT + 36, 104, 104, 3.6, 'rgba(0,0,0,.6)'); c.restore();
      c.fillStyle = 'rgba(0,0,0,.4)'; A.rr(c, D - 16, -HT / 2 - 30, 6, 60, 3); c.fill();
      c.fillStyle = '#c3c7cd'; A.circle(c, D - 7, -HT + 20, 3.2); c.fill(); A.circle(c, D - 7, -30, 3.2); c.fill();
      A.text(c, 'CIERZO', -8, -40, 20, 'rgba(255,255,255,.12)', 'center', '800');
    });
  });

  /* ---------- robot aspirador: un disco con su torreta láser y el parachoques delante ---------- */
  HV.add('vacuum', function (c) {
    const V = HV.view(c, 0.5, 0.5), R = 162, disc = HV.circ(c, 0, 0, R), fx = Math.sin(0.5), fy = Math.cos(0.5), fa = Math.atan2(fy, fx);
    V.shadow(disc, 20);
    V.solid(2, 12, HV.circ(c, 0, 0, R - 8), '#030304', '#17181c');
    V.solid(12, 52, disc, '#8f949c', '#eceef1', () => { c.fillStyle = '#f4f5f7'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.5; c.stroke(); });
    // parachoques: media corona oscura en el frente
    V.solid(18, 44, () => { c.beginPath(); c.arc(0, 0, R + 1.5, fa - 1.45, fa + 1.45); c.arc(0, 0, R - 9, fa + 1.45, fa - 1.45, true); c.closePath(); }, '#15171a', '#3a3e46');
    V.solid(27, 35, () => { c.beginPath(); c.arc(0, 0, R + 2, fa - 0.5, fa + 0.5); c.arc(0, 0, R - 6, fa + 0.5, fa - 0.5, true); c.closePath(); }, '#2a1830', '#5a3c66');
    V.top(52, () => {
      c.fillStyle = A.rg(c, 0, 0, 20, R - 12, [[0, '#30343c'], [0.7, '#15171b'], [1, '#0b0c0f']], -50, -60); A.circle(c, 0, 0, R - 12); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = 1.5; A.circle(c, 0, 0, R - 13); c.stroke();
      c.save(); A.circle(c, 0, 0, R - 12); c.clip(); c.fillStyle = 'rgba(255,255,255,.07)'; c.beginPath(); c.moveTo(-R, -30); c.lineTo(-20, -R); c.lineTo(40, -R); c.lineTo(-R, 40); c.fill(); c.restore();
      c.strokeStyle = 'rgba(255,255,255,.1)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-fy * (R - 14), fx * (R - 14)); c.lineTo(fy * (R - 14), -fx * (R - 14)); c.stroke();
      [[-18, '#5aff8c'], [18, '#f4f5f7']].forEach((b) => { const px = fx * 92 - fy * b[0], py = fy * 92 + fx * b[0]; c.fillStyle = '#0a0b0d'; A.circle(c, px, py, 12); c.fill(); c.strokeStyle = b[1]; c.lineWidth = 2; A.circle(c, px, py, 7); c.stroke(); });
      c.save(); c.translate(fx * 40, fy * 40); c.rotate(fa - Math.PI / 2); A.text(c, 'MOTA', 0, 0, 22, 'rgba(255,255,255,.3)', 'center', '800'); c.restore();
    });
    const tx = -fx * 62, ty = -fy * 62;
    V.solid(52, 56, HV.circ(c, tx, ty, 44), '#e2541f', '#f08a3c');
    V.solid(56, 78, HV.circ(c, tx, ty, 40), '#0b0c0f', '#2c2f36', () => { c.fillStyle = A.rg(c, tx, ty, 4, 40, [[0, '#3c4048'], [1, '#17191d']], tx - 12, ty - 14); c.fill(); c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 1.5; c.stroke(); });
    V.top(78, () => { c.fillStyle = '#0a0b0d'; A.circle(c, tx, ty, 17); c.fill(); c.fillStyle = '#e2541f'; A.circle(c, tx, ty, 5); c.fill(); });
  });

  /* ---------- tablet: apoyada en su funda‑soporte, con la pantalla hacia el cliente ---------- */
  HV.add('tablet', function (c) {
    const V = HV.view(c, 0.42, 0.5), W = 316, HT = 214, x0 = -W / 2, y0 = 16, up = [0, 0.42, -0.9];
    const poly = (pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach((p, i) => { const q = V.pr(p[0], p[1], p[2]); if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); c.closePath(); c.fill(); };
    const cover = HV.rrp(c, x0 - 6, -112, W + 12, 190, 10);
    V.shadow(cover, 20);
    // funda: la solapa tumbada sobre el mostrador
    V.solid(0, 5, cover, '#141c30', '#2c3a5c', () => { c.fillStyle = A.lg(c, x0, -112, -x0, 78, [[0, '#34446b'], [1, '#222e4c']]); c.fill(); c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 1.5; c.stroke(); });
    V.top(5, () => { c.fillStyle = 'rgba(0,0,0,.3)'; A.rr(c, x0 - 2, y0 - 2, W + 4, 9, 4); c.fill(); c.fillStyle = 'rgba(0,0,0,.14)'; A.rr(c, x0 - 2, 46, W + 4, 4, 2); c.fill(); c.fillStyle = 'rgba(255,255,255,.07)'; A.rr(c, x0 + 8, 56, W - 16, 14, 6); c.fill(); });
    // la otra mitad de la funda hace de pata, por detrás
    const topY = y0 - 0.42 * HT, topZ = 5 + 0.9 * HT;
    poly([[x0 + W + 4, topY - 6, topZ], [x0 + W + 4, -108, 5], [x0 + W + 4, y0 - 8, 5]], '#101727');
    poly([[x0 - 4, topY - 8, topZ - 2], [x0 + W + 4, topY - 8, topZ - 2], [x0 + W + 4, -108, 5], [x0 - 4, -108, 5]], '#1d2742');
    // tablet: canto de aluminio (capas hacia atrás) y cristal
    const slab = (off, fn) => V.plane([x0, y0 - off, 5], [1, 0, 0], up, fn);
    for (let i = 9; i >= 1; i--) slab(i, () => { A.rr(c, 0, -HT, W, HT, 15); c.fillStyle = HV.mix('#5d636c', '#d9dde3', 1 - i / 9); c.fill(); });
    slab(0, () => {
      A.rr(c, 0, -HT, W, HT, 15); c.fillStyle = '#060607'; c.fill(); c.strokeStyle = '#c9cdd3'; c.lineWidth = 2; c.stroke();
      A.rr(c, 13, -HT + 13, W - 26, HT - 26, 4); c.fillStyle = A.lg(c, 0, -HT, W, 0, [[0, '#232a3a'], [0.6, '#0c0f16'], [1, '#07080b']]); c.fill();
      A.rr(c, 13, -HT + 13, W - 26, HT - 26, 4); HV.glare(c, 13, -HT + 13, W - 26, HT - 26);
      c.fillStyle = '#1c2540'; A.circle(c, W / 2, -HT + 6.5, 2.6); c.fill();
      c.fillStyle = 'rgba(255,255,255,.2)'; A.rr(c, W / 2 - 34, -12, 68, 3, 1.5); c.fill();
    });
  });

  /* =====================================================================
     MANUAL DEL TALLER
     ===================================================================== */
  Object.assign(MAN.DEV, {
    tower: 'El ordenador de torre de toda la vida. Por dentro es un mecano: fuente, placa, memoria, disco y ventiladores, todo con tornillos de estrella y conectores grandes. Lo matan el polvo y las fuentes baratas. La placa base y la tarjeta gráfica salen enteras: se reparan fuera, sobre la alfombrilla, y se vuelven a meter.',
    vacuum: 'Trabaja boca abajo y se repara boca abajo: ruedas, cepillos y batería van por la panza. Casi siempre llega atascado de pelos; lo serio (motores y sensores) está bajo la tapa inferior.',
    tablet: 'Un móvil grande que se abre por delante: la pantalla va pegada y hace de tapa. Debajo hay dos celdas de batería y una placa estrecha junto al puerto de carga. Dentro no hay tornillos: todo son pestañas y adhesivo.'
  });
  Object.assign(MAN.PART, {
    'tower:pcb': 'La placa base: donde se pincha todo lo demás. Va atornillada a la caja con cuatro tornillos; para sacarla hay que soltar antes todo lo que lleva pinchado o conectado (la memoria y la pila salen con ella).',
    'tower:fan': 'El ventilador que enfría el procesador, sobre un bloque de aluminio. Si se llena de pelusa o deja de girar, el PC se apaga solo para no quemarse.',
    'tower:fanPlug': 'El cable de cuatro hilos que da corriente al ventilador del procesador. Sale con los dedos.',
    'tower:ram': 'La memoria de trabajo del ordenador. Va encajada en su ranura entre dos pestañas: sale con la mano, sin soldadura. Si falla, el PC pita y no da imagen.',
    'tower:cmos': 'La pila de botón que guarda la hora y los ajustes con el PC apagado. En esta placa queda justo debajo de la tarjeta gráfica: hay que sacar la gráfica para llegar.',
    'tower:gpu': 'La tarjeta que dibuja la imagen. Va pinchada en la placa, sujeta con un tornillo a la trasera y con su propio cable de corriente. Tapa la pila; y cuando la avería es suya, sale entera para abrirla sobre la alfombrilla.',
    'tower:gpuPlug': 'El cable que lleva corriente extra de la fuente a la tarjeta gráfica. Hay que soltarlo antes de sacar la gráfica… o la fuente.',
    'tower:psu': 'La fuente de alimentación: convierte la corriente del enchufe en la que usan la placa, el disco y la gráfica. Es lo primero que muere con una tormenta o un apagón.',
    'tower:atxPlug': 'El conector más grande del PC: 24 hilos que alimentan toda la placa. Lleva una pestaña; se suelta con la mano.',
    'tower:ssd': 'El disco donde vive el sistema y los archivos. Si muere, el PC enciende pero dice que no encuentra desde dónde arrancar.',
    'tower:sataPlug': 'El cable plano rojo que une el disco con la placa.',
    'tower:btn': 'El pulsador del frontal. No lleva corriente: solo avisa a la placa de que quieres encender. De tanto apretarlo, deja de hacer contacto.',
    'tower:btnPlug': 'Los dos hilos finos que van del botón a la placa, en la esquina marcada como F_PANEL.',
    'tower:side': 'El lateral de chapa. Sale a mano después de quitar los dos tornillos de la trasera.',
    'vacuum:pcb': 'El cerebro del robot: lee los sensores y decide cuánto gira cada rueda.',
    'vacuum:wheelL': 'Rueda, engranajes y motor en un solo bloque. Si su motor se quema, ese lado no empuja y el robot gira sobre sí mismo.',
    'vacuum:wheelR': 'Rueda, engranajes y motor en un solo bloque. Si su motor se quema, ese lado no empuja y el robot gira sobre sí mismo.',
    'vacuum:wheelLPlug': 'El cable que alimenta el motor de esa rueda. Se desconecta antes de sacar el bloque.',
    'vacuum:wheelRPlug': 'El cable que alimenta el motor de esa rueda. Se desconecta antes de sacar el bloque.',
    'vacuum:cliff': 'Un «ojo» infrarrojo que mira al suelo: si no ve suelo, el robot cree que hay un escalón y recula. Va soldado con dos puntos.',
    'vacuum:brush': 'El rodillo que barre hacia la boca de aspiración. Todo lo largo y fino (pelos, hilos, cordones) acaba enrollado en él.',
    'vacuum:guard': 'La rejilla que sujeta el cepillo central. Sale con los dedos apretando las dos pestañas amarillas.',
    'vacuum:battery': 'Cuatro celdas en un paquete. Con los años aguanta cada vez menos: el robot sale, limpia un rato y vuelve a la base.',
    'vacuum:batDoor': 'La tapa que cierra el hueco de la batería, con dos tornillos.',
    'vacuum:sbrush': 'El molinillo de tres brazos que saca el polvo de las esquinas. Va por fuera, con un solo tornillo, y hay que quitarlo para abrir la tapa inferior.',
    'vacuum:bottom': 'La panza del robot. Tapa ruedas, sensores y placa. No sale hasta que quitas el cepillo lateral, que va atornillado a través de ella.',
    'tablet:pcb': 'Una placa estrecha junto al puerto de carga, con todo soldado encima. Va sujeta por pestañas: si se moja, sale entera para bañarla.',
    'tablet:screen': 'Cristal, táctil y panel en una sola pieza, pegada al marco. Es la tapa del aparato y lo que más se rompe. Se despega con la palanca después de quitar los dos tornillos del canto.',
    'tablet:battery': 'Dos celdas planas unidas, pegadas al fondo. Cuando se hinchan empujan la pantalla hacia fuera. Se despegan con la palanca, sin doblarlas ni pincharlas.',
    'tablet:shield': 'Una chapa que protege los conectores de la pantalla y de la batería. Sale con los dedos y hay que volver a ponerla antes de cerrar: sin ella, la pantalla no asienta.',
    'tablet:chg': 'El chip que reparte la corriente del cargador hacia la batería. Si se pone en corto, la tablet no carga aunque el puerto esté perfecto. Es diminuto: aire caliente y pinzas.'
  });
  Object.assign(MAN.FAULT, {
    'tower-dust': { why: 'El ventilador del procesador aspira el aire de la habitación… con su pelusa. Con los años se forma una manta que no deja pasar el aire: el procesador se calienta y el PC se apaga para protegerse. No se cambia nada: se limpia.', see: 'el ventilador está cubierto de pelusa gris' },
    'tower-fan': { why: 'El ventilador del procesador se ha roto: sin aire, el procesador se calienta en minutos y el PC se apaga para protegerse.', see: 'al ventilador le falta una pala' },
    'tower-ram': { why: 'La memoria es donde el PC trabaja. Si el módulo falla, no puede ni empezar a arrancar: se queda en negro y avisa con pitidos.', sure: 'No hay nada que medir: lo delatan los pitidos al encender. Se cambia el módulo y se prueba.' },
    'tower-psu': { why: 'La fuente convierte los 230 V del enchufe en la corriente que usa el PC. Una subida de tensión la quema por dentro: no entrega nada y el ordenador queda completamente muerto.', see: 'la rejilla de la fuente está ennegrecida y huele a quemado' },
    'tower-btn': { why: 'El botón solo cierra un contacto para avisar a la placa. Gastado o hundido, ya no lo cierra: la fuente está bien, pero nadie le pide que arranque.', sure: 'Si la fuente no está ennegrecida, sospecha del botón y mídelo.' },
    'tower-cmos': { why: 'Una pila de botón mantiene el reloj y los ajustes con el PC desenchufado. Dura unos años; agotada, el ordenador «se despierta» cada vez en la fecha de fábrica y se queja al arrancar.', sure: 'El síntoma no engaña: si pierde la hora al desenchufarlo, es la pila.' },
    'tower-ssd': { why: 'El disco guarda el sistema. Cuando su electrónica muere, la placa no lo ve y no sabe desde dónde arrancar: por eso pide «un disco de arranque».', sure: 'Los archivos se pierden con él: avisa al cliente antes de cambiarlo.' },
    'vac-hair': { why: 'Pelos e hilos se enrollan en el cepillo central hasta frenarlo. El motor no puede con él, el robot hace ruido y deja la suciedad donde estaba. No se cambia nada: se limpia.', see: 'el rodillo está envuelto en pelos y pelusa' },
    'vac-sbrush': { why: 'El cepillo lateral saca el polvo de los rincones. Sus brazos de goma se parten al engancharse con flecos y cables; sin ellos, las esquinas se quedan sin barrer.', see: 'al cepillo lateral le faltan dos de sus tres brazos' },
    'vac-wheel': { why: 'Cada rueda tiene su propio motor. Si uno se quema, esa rueda se queda quieta mientras la otra empuja: el robot solo puede girar en círculos.' },
    'vac-cliff': { why: 'El sensor de desnivel mira al suelo para no caerse por las escaleras. Si se queda ciego, el robot «ve» un precipicio en todas partes: recula, gira y no avanza.' },
    'vac-battery': { why: 'La batería ha perdido casi toda su capacidad: carga en un momento y se vacía igual de rápido. El robot no llega ni a terminar una habitación.', sure: 'Con el multímetro marca muy por debajo de sus 14.4 V.' },
    'tab-screen': { why: 'El cristal y el panel de imagen van pegados en una sola pieza: un golpe raja el cristal y aplasta el panel, que sangra manchas negras y rayas de colores. No se repara: se cambia entera.', see: 'el cristal es una telaraña y debajo hay una mancha negra' },
    'tab-battery': { why: 'Con la edad y el calor, las celdas generan gas y se hinchan como una almohada. Empujan la pantalla hacia fuera y apenas guardan carga. Es peligrosa: se retira con cuidado, sin pincharla.', see: 'las dos celdas están abombadas' },
    'tab-usb': { why: 'El puerto sufre cada tirón del cable. Con el tiempo se dobla una patilla por dentro o se quema un contacto, y la corriente del cargador ya no pasa.', see: 'dentro del puerto hay una patilla doblada y una marca de quemado' },
    'tab-wet': { why: 'El líquido deja sales sobre la placa que, con la batería conectada, se comen el cobre: eso es la corrosión. Hay que sacar la placa entera y arrancársela en la cubeta de ultrasonidos.' },
    'tab-chip': { why: 'Un cargador malo o una subida de tensión pone en corto el chip de carga. El puerto está sano y la batería también, pero el chip que los une ya no deja pasar la corriente.', see: 'el chip tiene una grieta finísima y un punto quemado en una esquina' }
  });
})();
