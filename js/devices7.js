/* Fix It Now — séptima tanda: final de partida para los aparatos que ya existían.
   Chips BGA (reballing, nivel 6) en consola, portátil, móvil y placa base, y averías de aire
   caliente (nivel 5) en móvil, portátil, consola y altavoz. Las piezas nuevas se añaden aquí a
   los aparatos ya definidos; sus placas dejan de dibujar esos chips como adorno. */
(function () {
  'use strict';
  const G = window.G, A = G.art, TAU = Math.PI * 2;
  const { S } = G._dev;
  const MAN = G.man;

  /* añade piezas a un aparato ya definido (lo mismo que hace def() con las suyas) */
  function extend(devId, parts) {
    const dev = G.devices[devId], byId = dev.byId;
    parts.forEach((p) => {
      byId[p.id] = p; p.under = p.under || []; p.locks = p.locks || []; p.needs = p.needs || [];
      if (p.kind === 'screw') { p.name = p.name || 'Tornillo'; if (p.z == null) p.z = 60; }
      dev.parts.push(p);
    });
    parts.forEach((p) => {
      if (p.kind === 'screw' && p.holds) { byId[p.holds].locks.push(p.id); p.needs.push(p.holds); }
      if (p.kind === 'plug' && p.of) { byId[p.of].locks.push(p.id); p.needs.push(p.of); }
    });
    dev.sorted = dev.parts.slice().sort((a, b) => a.z - b.z);
  }
  // lo que queda a la vista en la placa al quitar una pieza nueva (se pinta con la placa, debajo de todo)
  function underlay(devId, fn) {
    const p = G.devices[devId].byId.pcb, base = p.draw;
    p.draw = function (c, st, env) { base.call(this, c, st, env); if (!(env && env.closed)) fn(c); };
  }
  // tornillo de una pieza que va atornillada a una placa desmontable: se va con ella
  const rideS = (id, x, y, r, head, holds, under, z, board) => Object.assign(S(id, x, y, r, head, holds, under, z), { rides: board });

  /* ---------- dibujo de chips BGA ----------
     No tienen patillas: el encapsulado descansa sobre una rejilla de bolas de estaño que no se ve.
     Tampoco tienen dónde apoyar las puntas del multímetro (por eso no llevan `meter`): se diagnostican
     mirando (lupa: bolas partidas; microscopio: dado quemado) o con la cámara térmica.
     o.die: lado del dado de silicio (fracción); o.pkg: encapsulado negro con el dado dentro (móviles);
     o.paste: restos de pasta térmica (iba bajo un disipador). */
  function chip(c, x, y, w, h, o) {
    o = o || {};
    const sub = o.sub || '#1e5b3f';
    c.save(); A.shadow(c, 5, 2, 'rgba(0,0,0,.55)');
    c.fillStyle = o.pkg ? A.lg(c, x, y, x + w, y + h, [[0, '#3a3b40'], [0.5, '#1f2023'], [1, '#141416']]) : A.lg(c, x, y, x + w, y + h, [[0, A.shade(sub, 0.2)], [1, A.shade(sub, -0.28)]]);
    A.rr(c, x, y, w, h, 3); c.fill(); c.restore();
    c.strokeStyle = o.pkg ? 'rgba(255,255,255,.2)' : 'rgba(235,225,150,.4)'; c.lineWidth = 1; A.rr(c, x + 1.5, y + 1.5, w - 3, h - 3, 2); c.stroke();
    // marca de la patilla 1
    c.fillStyle = o.pkg ? 'rgba(255,255,255,.3)' : '#d9bb62'; c.beginPath(); c.moveTo(x + 3, y + h - 3); c.lineTo(x + 3 + w * 0.13, y + h - 3); c.lineTo(x + 3, y + h - 3 - h * 0.13); c.closePath(); c.fill();
    const fs = Math.min(13, w * 0.17);
    if (o.pkg) {
      A.text(c, o.label || '', x + w / 2, y + h / 2 - (o.subl ? fs * 0.55 : 0), fs, 'rgba(215,215,220,.66)', 'center', '500');
      if (o.subl) A.text(c, o.subl, x + w / 2, y + h / 2 + fs * 0.75, fs * 0.8, 'rgba(215,215,220,.46)', 'center', '500');
      return;
    }
    // condensadores de desacoplo alrededor del dado
    const k = o.die || 0.5, dw = w * k, dh = h * k, dx = x + (w - dw) / 2, dy = y + (h - dh) / 2, m = (w - dw) / 2, cw = Math.max(3, w * 0.07), ch = cw * 0.55, n = Math.max(3, Math.floor(dw / (cw * 1.7)));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      [[dx + dw * t - cw / 2, y + m / 2 - ch / 2, cw, ch], o.paste ? null : [dx + dw * t - cw / 2, y + h - m / 2 - ch / 2, cw, ch], [x + m / 2 - ch / 2, dy + dh * t - cw / 2, ch, cw], [x + w - m / 2 - ch / 2, dy + dh * t - cw / 2, ch, cw]].filter(Boolean).forEach((q) => {
        c.fillStyle = '#b89163'; c.fillRect(q[0], q[1], q[2], q[3]); c.fillStyle = '#e4e7ea';
        if (q[2] > q[3]) { c.fillRect(q[0], q[1], q[2] * 0.26, q[3]); c.fillRect(q[0] + q[2] * 0.74, q[1], q[2] * 0.26, q[3]); } else { c.fillRect(q[0], q[1], q[2], q[3] * 0.26); c.fillRect(q[0], q[1] + q[3] * 0.74, q[2], q[3] * 0.26); }
      });
    }
    // dado de silicio: un espejo
    c.save(); A.shadow(c, 3, 1, 'rgba(0,0,0,.5)');
    c.fillStyle = A.lg(c, dx, dy, dx + dw, dy + dh, [[0, '#7c8798'], [0.3, '#e6ecf4'], [0.46, '#aab4c3'], [0.62, '#566070'], [1, '#8792a2']]); A.rr(c, dx, dy, dw, dh, 1.5); c.fill(); c.restore();
    c.strokeStyle = 'rgba(20,24,32,.55)'; c.lineWidth = 1; A.rr(c, dx + 0.5, dy + 0.5, dw - 1, dh - 1, 1.5); c.stroke();
    if (o.paste) { // pasta térmica reseca
      const rnd = G.rng(G.hash(o.label || 'p'));
      c.save(); A.rr(c, dx - 3, dy - 3, dw + 6, dh + 6, 3); c.clip();
      for (let i = 0; i < 16; i++) { const px = dx + rnd() * dw, py = dy + rnd() * dh, r = dw * (0.1 + rnd() * 0.16); c.fillStyle = 'rgba(' + (196 + Math.round(rnd() * 30)) + ',' + (198 + Math.round(rnd() * 26)) + ',' + (200 + Math.round(rnd() * 20)) + ',' + (0.5 + rnd() * 0.35) + ')'; c.beginPath(); c.ellipse(px, py, r, r * (0.5 + rnd() * 0.4), rnd() * 3, 0, TAU); c.fill(); }
      c.restore();
    } else if (o.label) A.text(c, o.label, dx + dw / 2, dy + dh / 2, Math.min(11, dw * 0.24), 'rgba(20,26,36,.6)', 'center', '700');
    if (o.label && o.paste) A.text(c, o.label, x + w / 2 + w * 0.05, y + h - m / 2 + 0.5, Math.min(9, m * 0.6), 'rgba(240,240,225,.8)', 'center', '600'); // con la pasta encima, la referencia se lee en el borde
  }
  // huella de un BGA retirado: la rejilla de pads dorados donde asientan las bolas
  function grid(c, x, y, w, h) {
    c.fillStyle = 'rgba(0,0,0,.4)'; A.rr(c, x, y, w, h, 3); c.fill();
    c.strokeStyle = 'rgba(240,240,235,.7)'; c.lineWidth = 1.2; A.rr(c, x + 0.5, y + 0.5, w - 1, h - 1, 3); c.stroke();
    const st = w > 60 ? 6.2 : 5, nx = Math.floor((w - 8) / st), ny = Math.floor((h - 8) / st), ox = x + (w - (nx - 1) * st) / 2, oy = y + (h - (ny - 1) * st) / 2;
    c.fillStyle = '#dcbf66';
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { A.circle(c, ox + i * st, oy + j * st, st * 0.27); c.fill(); }
  }
  // bolas partidas que asoman por un borde y una esquina (solo se aprecian con aumento)
  function cracked(c, x, y, w, h, seed) {
    const rnd = G.rng(seed), r = G.clamp(w * 0.06, 4, 5.2), step = r * 2.5, n = Math.max(3, Math.floor((w * 0.62) / step));
    const ball = (bx, by, split, vert) => {
      c.fillStyle = A.rg(c, bx, by, 0.2, r, [[0, '#ffffff'], [0.5, '#c8cdd4'], [1, '#6c727a']], bx - r * 0.3, by - r * 0.3); A.circle(c, bx, by, r); c.fill();
      if (!split) return;
      const j = (rnd() - 0.5) * r * 0.5; c.strokeStyle = 'rgba(8,6,5,.95)'; c.lineWidth = Math.max(0.9, r * 0.28); c.lineJoin = 'round'; c.beginPath();
      if (vert) { c.moveTo(bx - r * 0.2, by - r); c.lineTo(bx + r * 0.25 + j, by - r * 0.2); c.lineTo(bx - r * 0.25, by + r * 0.25); c.lineTo(bx + r * 0.15, by + r); }
      else { c.moveTo(bx - r, by - r * 0.2); c.lineTo(bx - r * 0.2, by + r * 0.25 + j); c.lineTo(bx + r * 0.25, by - r * 0.25); c.lineTo(bx + r, by + r * 0.15); }
      c.stroke();
    };
    c.fillStyle = 'rgba(110,70,25,.42)'; c.beginPath(); c.ellipse(x + w * 0.68, y + h + r * 0.4, w * 0.4, r * 1.5, 0, 0, TAU); c.fill(); // cerco de resina recalentada
    for (let i = 0; i < n; i++) ball(x + w - r * 1.6 - i * step, y + h + r * 0.55, i !== 2, false);
    for (let i = 0; i < 2; i++) ball(x + w + r * 0.55, y + h - r * 2.4 - i * step, true, true);
  }
  // cómo se pinta un BGA según el estado de su soldadura: bolas partidas (con lupa) o encapsulado tostado por exceso de calor
  function bgaState(c, st, env, x, y, w, h, id) {
    const pd = st && st.pads ? st.pads[0] : null;
    if (pd === 'cracked' && env && env.fine >= 1) cracked(c, x, y, w, h, G.hash(id));
    if (pd === 'burnt') { A.burn(c, x + w * 0.2, y + h * 0.22, w * 0.3); A.burn(c, x + w * 0.8, y + h * 0.75, w * 0.24); }
  }
  // huella de un chip con patillas a dos o a cuatro lados
  function lands(c, x, y, w, h, n, quad) {
    c.fillStyle = '#d9bb62';
    for (let i = 0; i < n; i++) { const px = x + (w * (i + 0.5)) / n - 2; c.fillRect(px, y - 6, 4, 8); c.fillRect(px, y + h - 2, 4, 8); }
    if (quad) for (let i = 0; i < n; i++) { const py = y + (h * (i + 0.5)) / n - 2; c.fillRect(x - 6, py, 8, 4); c.fillRect(x + w - 2, py, 8, 4); }
    c.strokeStyle = 'rgba(240,240,235,.55)'; c.lineWidth = 1; A.rr(c, x + 3, y + 3, w - 6, h - 6, 2); c.stroke();
  }

  /* =====================================================================
     CONSOLA DE SOBREMESA: disipador desmontable, procesador gráfico (BGA) y chip de vídeo HDMI
     ===================================================================== */
  const CH = [[488, 348], [672, 348], [488, 532], [672, 532]]; // torretas del disipador
  underlay('console', (c) => {
    CH.forEach((p) => A.mhole(c, p[0], p[1], 8));
    c.strokeStyle = 'rgba(240,240,235,.6)'; c.lineWidth = 1.5;
    [[516, 376, 1, 1], [644, 376, -1, 1], [516, 504, 1, -1], [644, 504, -1, -1]].forEach((q) => { c.beginPath(); c.moveTo(q[0] + 16 * q[2], q[1]); c.lineTo(q[0], q[1]); c.lineTo(q[0], q[1] + 16 * q[3]); c.stroke(); });
    A.silk(c, 'U1 · APU', 580, 366, 9); A.silk(c, 'NO RETIRAR EN CALIENTE', 580, 516, 7);
    A.smdRow(c, 500, 398, 5, 0, 18, 9, 14, ['c', 'c', 'r', 'c', 'c']); A.smdRow(c, 650, 398, 5, 0, 18, 9, 14, ['c', 'r', 'c', 'c', 'r']);
  });
  extend('console', [
    {
      id: 'apu', name: 'Procesador gráfico', kind: 'module', shape: { x: 530, y: 390, w: 100, h: 100 }, z: 12, under: ['top', 'sink'], tool: ['tweezers'], price: 48, defectLevel: 2,
      pads: [{ x: 580, y: 440, r: 44 }], heat: 'bga',
      footprint(c) { grid(c, 530, 390, 100, 100); },
      draw(c, st, env) { chip(c, 530, 390, 100, 100, { die: 0.54, paste: true, label: 'NOVA GX‑7' }); bgaState(c, st, env, 530, 390, 100, 100, 'apu'); },
      defect(c) { A.burn(c, 566, 428, 12); A.crack(c, 584, 446, 40, 7); }
    },
    {
      id: 'sink', name: 'Disipador', kind: 'cover', shape: { x: 470, y: 330, w: 220, h: 220 }, z: 30, under: ['top'], tool: ['hand'],
      draw(c) { A.fins(c, 470, 330, 220, 220, {}); A.metal(c, 540, 400, 80, 80, 6, { color: '#b98a4a' }); }
    },
    S('h1', CH[0][0], CH[0][1], 9, 'ph', 'sink', ['top'], 36), S('h2', CH[1][0], CH[1][1], 9, 'ph', 'sink', ['top'], 36),
    S('h3', CH[2][0], CH[2][1], 9, 'ph', 'sink', ['top'], 36), S('h4', CH[3][0], CH[3][1], 9, 'ph', 'sink', ['top'], 36),
    {
      id: 'vid', name: 'Chip de vídeo HDMI', kind: 'module', shape: { x: 610, y: 190, w: 56, h: 56 }, z: 15, under: ['top'], tool: ['tweezers'], price: 6.5, defectLevel: 2,
      pads: [{ x: 638, y: 218, r: 30 }], heat: 'hotair',
      meter: { label: 'Chip HDMI (señal hacia la tele)', ok: '3.3 V ⎓ — señal OK', bad: '0.0 V ⎓ — sin señal' },
      footprint(c) { lands(c, 610, 190, 56, 56, 6, true); },
      draw(c) { A.ic(c, 610, 190, 56, 56, { label: 'HDMI', sub: 'TX' }); },
      defect(c) { A.burn(c, 652, 204, 9); A.crack(c, 634, 228, 24, 4); }
    }
  ]);

  /* =====================================================================
     PORTÁTIL: disipador con tubo de calor, chip gráfico (BGA) y MOSFET de carga
     ===================================================================== */
  const LH = [[198, 108], [302, 108], [198, 192], [302, 192]];
  underlay('laptop', (c) => {
    LH.forEach((p) => A.mhole(c, p[0], p[1], 5.5));
    chip(c, 196, 124, 50, 52, { die: 0.56, paste: true, label: 'CPU' }); // el procesador: aquí solo de adorno
    A.silk(c, 'U2', 221, 190, 7); A.silk(c, 'U3', 279, 190, 7); A.silk(c, 'Q7', 159, 220, 7);
  });
  extend('laptop', [
    {
      id: 'gpu', name: 'Chip gráfico', kind: 'module', rides: 'pcb', shape: { x: 254, y: 124, w: 50, h: 52 }, z: 8, under: ['bottom', 'sink'], tool: ['tweezers'], price: 58, defectLevel: 2,
      pads: [{ x: 279, y: 150, r: 27 }], heat: 'bga',
      footprint(c) { grid(c, 254, 124, 50, 52); },
      draw(c, st, env) { chip(c, 254, 124, 50, 52, { die: 0.56, paste: true, label: 'GPU' }); bgaState(c, st, env, 254, 124, 50, 52, 'gpu'); },
      defect(c) { A.burn(c, 272, 144, 7); A.crack(c, 281, 153, 22, 11); }
    },
    {
      id: 'sink', name: 'Disipador y tubo de calor', kind: 'cover', rides: 'pcb', shape: { x: 190, y: 100, w: 120, h: 100 }, z: 10, under: ['bottom'], needs: ['pcb'], tool: ['hand'],
      draw(c) {
        c.save(); A.shadow(c, 5, 3); c.strokeStyle = A.lg(c, 0, 140, 0, 170, [[0, '#f0a868'], [0.5, '#c8763a'], [1, '#8a4a1e']]); c.lineWidth = 24; c.lineCap = 'round';
        c.beginPath(); c.moveTo(250, 150); c.lineTo(400, 150); c.stroke(); c.restore();
        A.metal(c, 190, 100, 120, 100, 6, { color: '#c98a52' });
      }
    },
    rideS('ls1', LH[0][0], LH[0][1], 6, 'ph', 'sink', ['bottom'], 11, 'pcb'), rideS('ls2', LH[1][0], LH[1][1], 6, 'ph', 'sink', ['bottom'], 11, 'pcb'),
    rideS('ls3', LH[2][0], LH[2][1], 6, 'ph', 'sink', ['bottom'], 11, 'pcb'), rideS('ls4', LH[3][0], LH[3][1], 6, 'ph', 'sink', ['bottom'], 11, 'pcb'),
    {
      id: 'chg', name: 'MOSFET de carga', kind: 'module', rides: 'pcb', shape: { x: 138, y: 176, w: 42, h: 34 }, z: 8, under: ['bottom'], tool: ['tweezers'], price: 1.8, defectLevel: 2,
      pads: [{ x: 159, y: 193, r: 22 }], heat: 'hotair',
      meter: { label: 'MOSFET de carga (drenador‑fuente)', ok: '0.48 V — diodo OK', bad: '0.00 V — ¡CORTO!' },
      footprint(c) { lands(c, 138, 176, 42, 34, 4, false); },
      draw(c) { A.ic(c, 138, 176, 42, 34, { pins: 'dual', n: 4, label: '4435' }); },
      defect(c) { A.burn(c, 168, 186, 8); A.crack(c, 156, 198, 18, 6); }
    }
  ]);

  /* =====================================================================
     SMARTPHONE: procesador (BGA) y chip de carga
     ===================================================================== */
  underlay('phone', (c) => { A.silk(c, 'U1', 303, 142, 7); });
  extend('phone', [
    {
      id: 'soc', name: 'Procesador', kind: 'module', rides: 'pcb', shape: { x: 268, y: 150, w: 70, h: 70 }, z: 8, under: ['back', 'shield'], tool: ['tweezers'], price: 34, defectLevel: 2,
      pads: [{ x: 303, y: 185, r: 34 }], heat: 'bga',
      footprint(c) { grid(c, 268, 150, 70, 70); },
      draw(c, st, env) { chip(c, 268, 150, 70, 70, { pkg: true, label: 'SoC', subl: 'A‑12' }); bgaState(c, st, env, 268, 150, 70, 70, 'soc'); },
      defect(c) { A.burn(c, 322, 166, 9); A.crack(c, 300, 196, 34, 3); }
    },
    {
      id: 'pmic', name: 'Chip de carga', kind: 'module', rides: 'pcb', shape: { x: 84, y: 206, w: 50, h: 50 }, z: 8, under: ['back'], tool: ['tweezers'], price: 5.5, defectLevel: 2,
      pads: [{ x: 109, y: 231, r: 27 }], heat: 'hotair',
      meter: { label: 'Chip de carga (hacia la batería)', ok: '4.35 V ⎓ — cargando', bad: '0.00 V ⎓ — no entrega carga' },
      footprint(c) { lands(c, 84, 206, 50, 50, 5, true); },
      draw(c) { A.ic(c, 84, 206, 50, 50, { label: 'PMIC' }); },
      defect(c) { A.burn(c, 122, 218, 8); A.crack(c, 106, 240, 20, 8); }
    }
  ]);

  /* =====================================================================
     PLACA BASE DE PC: disipador del chipset desmontable y chipset (BGA)
     ===================================================================== */
  underlay('mobo', (c) => {
    A.mhole(c, 408, 612, 7); A.mhole(c, 508, 698, 7);
    A.silk(c, 'U30', 482, 610, 7); A.silk(c, 'PCH', 432, 702, 7);
  });
  extend('mobo', [
    {
      id: 'chipset', name: 'Chipset', kind: 'module', shape: { x: 420, y: 617, w: 76, h: 76 }, z: 15, under: ['pchsink'], tool: ['tweezers'], price: 24, defectLevel: 2,
      pads: [{ x: 458, y: 655, r: 36 }], heat: 'bga',
      footprint(c) { grid(c, 420, 617, 76, 76); },
      draw(c, st, env) { chip(c, 420, 617, 76, 76, { die: 0.44, label: 'B55', sub: '#243c34' }); bgaState(c, st, env, 420, 617, 76, 76, 'chipset'); },
      defect(c) { A.burn(c, 450, 648, 9); A.crack(c, 462, 660, 30, 13); }
    },
    {
      id: 'pchsink', name: 'Disipador del chipset', kind: 'cover', shape: { x: 396, y: 600, w: 124, h: 110 }, z: 40, tool: ['hand'],
      draw(c) { A.fins(c, 396, 600, 124, 110, { dir: 'h', color: '#4a4f58' }); }
    },
    S('k1', 408, 612, 8, 'ph', 'pchsink'), S('k2', 508, 698, 8, 'ph', 'pchsink')
  ]);

  /* =====================================================================
     ALTAVOZ BLUETOOTH: chip amplificador
     ===================================================================== */
  extend('speaker', [
    {
      id: 'amp', name: 'Chip amplificador', kind: 'module', shape: { x: 350, y: 300, w: 56, h: 44 }, z: 15, under: ['grille'], tool: ['tweezers'], price: 4.5, defectLevel: 2,
      pads: [{ x: 378, y: 322, r: 27 }], heat: 'hotair',
      meter: { label: 'Amplificador (salida al altavoz)', ok: '3.7 V ⎓ — reposo OK', bad: '0.0 V ⎓ — sin salida' },
      footprint(c) { lands(c, 350, 300, 56, 44, 6, false); },
      draw(c) { A.ic(c, 350, 300, 56, 44, { pins: 'dual', n: 6, label: 'AMP', sub: 'D‑15W' }); },
      defect(c) { A.burn(c, 392, 312, 8); A.crack(c, 374, 330, 22, 2); }
    }
  ]);

  /* =====================================================================
     AVERÍAS
     ===================================================================== */
  G.faults.push(
    // ----- nivel 5: aire caliente -----
    { id: 'phone-chg', dev: 'phone', part: 'pmic', tools: ['spudger', 'hotair', 'tweezers', 'multimeter', 'microscope'], price: 85, tier: 5, sym: 'No carga y se calienta al enchufarlo',
      cause: 'Chip de carga quemado', diag: 'El puerto está bien: el que no deja pasar la corriente es el chip de carga. Mide y confirma al microscopio.',
      lines: ['Lo enchufo, se pone ardiendo por arriba y no sube ni un uno por ciento.', 'Lo cargué con un cargador de un euro del mercadillo. Ahora ni con el bueno.', 'Ya le cambiaron el conector en otro sitio y sigue sin cargar. Dicen que es «de placa».'] },
    { id: 'laptop-chg', dev: 'laptop', part: 'chg', tools: ['ph', 'spudger', 'hotair', 'tweezers', 'multimeter', 'microscope'], price: 95, tier: 5, sym: 'No carga: el cargador se apaga al enchufarlo',
      cause: 'MOSFET de carga en corto', diag: 'El cargador se protege porque hay un corto en la entrada: el MOSFET de carga. Mide y confirma al microscopio.',
      lines: ['Enchufo el cargador y se le apaga la lucecita. Lo saco, y se le enciende otra vez.', 'He comprado dos cargadores y a los dos les pasa lo mismo: se apagan al conectarlos.', 'Le puse el cargador de mi hermano, que es «casi igual». Hizo un chasquido y hasta hoy.'] },
    { id: 'con-vid', dev: 'console', part: 'vid', grp: 'cvid', tools: ['precision', 'spudger', 'hotair', 'tweezers', 'multimeter', 'microscope'], price: 110, tier: 5, sym: 'Enciende pero no da imagen',
      cause: 'Chip de vídeo HDMI quemado', diag: 'El puerto está sano: falla el chip que fabrica la señal HDMI… o el procesador gráfico. Mide el chip HDMI para salir de dudas.',
      lines: ['Enciende, hace el pitido, pero la tele dice «sin señal». El cable es nuevo.', 'Cambié la consola de tele con todo enchufado y saltó una chispa en el HDMI.', 'Hubo tormenta y desde entonces pantalla negra. La tele funciona: lo he mirado con el DVD.'] },
    { id: 'spk-amp', dev: 'speaker', part: 'amp', tools: ['spudger', 'hotair', 'tweezers', 'multimeter', 'microscope'], price: 78, tier: 5, sym: 'Se conecta por Bluetooth pero no suena',
      cause: 'Chip amplificador quemado', diag: 'Empareja y se enciende, pero al altavoz no le llega nada: el chip amplificador. Mide su salida.',
      lines: ['El móvil dice «conectado», la canción avanza… y no se oye absolutamente nada.', 'Lo puse a tope toda la noche en la fiesta del pueblo. A las seis de la mañana se calló para siempre.', 'Se enciende, hace el «tilín» de emparejar y luego silencio. Mi nieto dice que lo tire, pero era un regalo.'] },
    // ----- nivel 6: reballing -----
    { id: 'con-apu', dev: 'console', part: 'apu', fix: 'reflow', grp: 'cvid', tools: ['precision', 'spudger', 'ph', 'bga', 'lupa'], price: 190, tier: 6, sym: 'Enciende pero no da imagen',
      cause: 'Procesador gráfico (reballing)', diag: 'El chip HDMI mide bien: son las bolas de estaño bajo el procesador gráfico, partidas por el calor. Reballing.',
      lines: ['Enciende, se pone la luz azul fija y no sale nada por la tele.', 'Le di con el secador porque lo vi en un vídeo. Funcionó tres días. Ahora nada.', 'Son seis años de partidas todas las tardes. Se enciende, pero la pantalla se queda en negro.'] },
    { id: 'laptop-gpu', dev: 'laptop', part: 'gpu', fix: 'reflow', grp: 'lgpu', tools: ['ph', 'spudger', 'bga', 'lupa'], price: 175, tier: 6, sym: 'Rayas y cuadros de colores en la pantalla',
      cause: 'Chip gráfico (reballing)', diag: 'Artefactos en pantalla: el chip gráfico. O se han partido sus soldaduras (reballing) o ha muerto (cambiar).',
      lines: ['La pantalla se llena de rayas de colores y cuadraditos. Con un monitor externo, igual.', 'Si aprieto el portátil por aquí, justo encima del teclado, la imagen vuelve un rato.', 'Edito vídeo con él diez horas al día. Ahora arranca con la pantalla hecha un mosaico.'] },
    { id: 'laptop-gpu-dead', dev: 'laptop', part: 'gpu', grp: 'lgpu', tools: ['ph', 'spudger', 'bga', 'tweezers', 'microscope'], price: 220, tier: 6, sym: 'Rayas y cuadros de colores en la pantalla',
      cause: 'Chip gráfico quemado (cambiar)', diag: 'Artefactos en pantalla: el chip gráfico. O se han partido sus soldaduras (reballing) o ha muerto (cambiar).',
      lines: ['Salieron unas rayas, olió raro y ahora solo se ven cuadros de colores.', 'Jugaba con él encima de la cama, sin ventilación. La pantalla parece un cuadro abstracto.', 'En otro taller le dieron «un calentón» al chip y aguantó una semana. Ya no hay manera.'] },
    { id: 'phone-cpu', dev: 'phone', part: 'soc', fix: 'reflow', tools: ['precision', 'spudger', 'bga', 'lupa'], price: 150, tier: 6, sym: 'Se reinicia en bucle en el logotipo',
      cause: 'Procesador (reballing)', diag: 'Bucle de arranque tras una caída: las bolas bajo el procesador se han soltado de la placa. Reballing.',
      lines: ['Sale el logotipo, se apaga, sale el logotipo, se apaga… y así hasta que se acaba la batería.', 'Se me cayó de plano al suelo. Ni un rasguño, pero ya no pasa de la pantalla de inicio.', 'Tengo dentro las fotos de mi nieto recién nacido. Solo necesito que arranque una vez, por favor.'] },
    { id: 'mobo-chipset', dev: 'mobo', part: 'chipset', fix: 'reflow', grp: 'mpch', tools: ['ph', 'bga', 'lupa'], price: 145, tier: 6, sym: 'No reconoce los discos ni los USB',
      cause: 'Chipset (reballing)', diag: 'El chipset reparte discos y USB. O se han partido sus soldaduras (reballing) o ha muerto (cambiar).',
      lines: ['Arranca, pero dice que no hay ningún disco. Y el ratón y el teclado, muertos.', 'Los discos aparecen y desaparecen. Si aprieto ese disipador pequeño con el dedo, vuelven.', 'Monté el PC yo mismo hace siete años. De pronto no ve ni el disco ni un solo USB.'] },
    { id: 'mobo-chipset-dead', dev: 'mobo', part: 'chipset', grp: 'mpch', tools: ['ph', 'bga', 'tweezers', 'microscope'], price: 165, tier: 6, sym: 'No reconoce los discos ni los USB',
      cause: 'Chipset quemado (cambiar)', diag: 'El chipset reparte discos y USB. O se han partido sus soldaduras (reballing) o ha muerto (cambiar).',
      lines: ['Enchufé un USB de esos de regalo y saltó una chispa. Desde entonces no reconoce nada.', 'Ni discos ni USB. Y ese disipador pequeño de abajo quema que no se puede tocar.', 'Mi hermano conectó el frontal de la caja «a ojo». Olió a quemado y ya no ve los discos.'] }
  );

  /* =====================================================================
     MANUAL DEL TALLER
     ===================================================================== */
  Object.assign(MAN.PART, {
    'console:apu': 'El chip que calcula los gráficos, el más grande de la placa. No tiene patillas: va soldado sobre cientos de bolitas de estaño que no se ven (BGA). Con los años de calor, esas bolas se parten.',
    'console:sink': 'El bloque de aluminio que enfría el procesador gráfico. Va atornillado encima: sin quitarlo no se llega al chip.',
    'console:vid': 'El chip que convierte la imagen en la señal que viaja por el cable HDMI. Una chispa al enchufar la tele en caliente lo mata.',
    'laptop:gpu': 'El chip que dibuja la imagen. No tiene patillas: va soldado sobre bolitas de estaño (BGA) y vive bajo el disipador porque es lo que más se calienta.',
    'laptop:sink': 'La placa de cobre y el tubo que llevan el calor de los chips hasta el ventilador. Debajo están el procesador y el chip gráfico.',
    'laptop:chg': 'Un interruptor electrónico que deja pasar la corriente del cargador. Con un cargador que no es el suyo se queda «pegado» (en corto) y el cargador se apaga para protegerse.',
    'phone:soc': 'El cerebro del móvil. Va soldado sobre bolitas de estaño (BGA): una caída de plano puede despegarlo sin que por fuera se note nada.',
    'phone:pmic': 'El chip que reparte la corriente del cargador hacia la batería. Los cargadores malos lo queman: el puerto está bien, pero la batería no recibe nada.',
    'mobo:chipset': 'El chip que gestiona los discos y los puertos USB. No tiene patillas: va soldado sobre bolitas de estaño (BGA), bajo su propio disipador.',
    'mobo:pchsink': 'El disipador pequeño de la parte baja de la placa: enfría el chipset que tiene debajo.',
    'speaker:amp': 'El chip que da potencia a la música para mover el altavoz. Si se quema, todo parece funcionar… pero no suena nada.'
  });
  const BALLS = 'En un chip BGA las soldaduras son bolitas que quedan debajo: con la lupa se ven asomar, partidas, por el borde inferior y una esquina del chip.';
  Object.assign(MAN.FAULT, {
    'phone-chg': { why: 'El conector de carga está bien, pero el chip que lleva esa corriente a la batería se ha quemado, casi siempre por un cargador malo. Por eso no carga con ningún cable y se calienta.', see: 'el chip de carga tiene una esquina quemada y una grieta' },
    'laptop-chg': { why: 'El MOSFET de carga es la «puerta» por la que entra la corriente del cargador. Se ha quedado en corto: el cargador lo nota y se apaga solo para no quemarse.', see: 'el MOSFET tiene una marca de quemado y una grieta fina' },
    'con-vid': { why: 'La consola funciona y el puerto HDMI está sano, pero el chip que fabrica la señal de vídeo se ha quemado: a la tele no le llega nada. Se confunde con un fallo del procesador gráfico.', see: 'el chip HDMI tiene una esquina quemada y una grieta' },
    'spk-amp': { why: 'El Bluetooth funciona y la música llega a la placa, pero el chip amplificador, el que le da potencia, se ha quemado por exceso de volumen o de calor. Al altavoz no le llega señal.', see: 'el chip amplificador tiene una marca de quemado y una grieta' },
    'con-apu': { why: 'El procesador gráfico va soldado sobre cientos de bolitas de estaño. Tras años de calentarse y enfriarse, algunas se parten y el chip deja de hacer contacto: la consola enciende, pero no dibuja. Se arregla volviendo a fundir esas bolas con la estación de reballing; no se cambia ninguna pieza.', sure: BALLS },
    'laptop-gpu': { why: 'Las bolitas de estaño que sueldan el chip gráfico se han agrietado por el calor. El chip hace contacto a ratos y la imagen sale con rayas y cuadros. Se arregla fundiendo de nuevo esas bolas con la estación de reballing; el chip es el mismo.', sure: BALLS },
    'laptop-gpu-dead': { why: 'Aquí el chip gráfico no está mal soldado: se ha quemado por dentro. Por mucho que se recaliente, no vuelve. Hay que levantarlo con la estación de reballing y soldar uno nuevo.', see: 'el dado del chip gráfico tiene una mancha de quemado y una grieta' },
    'phone-cpu': { why: 'Tras una caída de plano, las bolitas de estaño que unen el procesador a la placa se han soltado. El móvil empieza a arrancar, pierde el contacto y vuelve a empezar. Se arregla fundiendo de nuevo esas bolas con la estación de reballing.', sure: BALLS },
    'mobo-chipset': { why: 'El chipset es el chip que habla con los discos y los USB. Sus bolitas de estaño se han agrietado: hace contacto a ratos y la placa «pierde» los discos. Se arregla fundiendo de nuevo esas bolas con la estación de reballing.', sure: BALLS },
    'mobo-chipset-dead': { why: 'Una descarga por un puerto USB ha quemado el chipset por dentro. No es cosa de soldaduras: hay que levantarlo con la estación de reballing y soldar uno nuevo.', see: 'el dado del chipset tiene una mancha de quemado y una grieta' }
  });
  Object.assign(MAN.TITLE, {
    'con-apu': 'Soldaduras rotas bajo el procesador gráfico', 'laptop-gpu': 'Soldaduras rotas bajo el chip gráfico',
    'phone-cpu': 'Soldaduras rotas bajo el procesador', 'mobo-chipset': 'Soldaduras rotas bajo el chipset'
  });

  /* =====================================================================
     LA PLACA BASE Y LA GRÁFICA VIENEN DENTRO DEL PC
     Ya no llegan sueltas: sus averías entran en el PC de sobremesa. Para trabajar en ellas se sacan
     de la caja y se abren sobre la alfombrilla a tamaño completo (una «vista» propia del encargo).
     Sus piezas pasan a la torre con un prefijo (mb., gc.) y quedan todas debajo de su anfitriona
     (la placa base o la gráfica de la torre): mientras está montada, no se ven ni se tocan.
     Para montarla otra vez, todo lo suyo tiene que estar en su sitio (needs).
     ===================================================================== */
  const T = G.devices.tower;
  // la placa base de la torre: sale con sus cuatro tornillos y sin nada pinchado encima
  T.byId.pcb.fixed = false; T.byId.pcb.tool = ['hand'];
  delete T.byId.gpu.price; // la tarjeta no se cambia entera: se repara lo que lleva
  extend('tower', [[204, 80], [500, 80], [204, 440], [330, 286]].map((q, i) => S('b' + (i + 1), q[0], q[1], 8, 'ph', 'pcb', ['side'], 22)));
  ['fan', 'gpu', 'atxPlug', 'sataPlug', 'btnPlug'].forEach((id) => { T.byId.pcb.locks.push(id); T.byId[id].needs.push('pcb'); });
  // la memoria y la pila van pinchadas en la placa: salen con ella
  ['ram', 'cmos'].forEach((id) => { T.byId[id].rides = 'pcb'; T.byId[id].needs.push('pcb'); });
  const views = {};
  function nest(hostId, innerId, pre, skip) {
    const I = G.devices[innerId], host = T.byId[hostId], fix = (x) => pre + x, keep = (x) => !skip[x];
    const parts = I.parts.filter((p) => keep(p.id)).map((p) => {
      const q = Object.assign({}, p, { id: fix(p.id), bid: p.id, view: innerId,
        under: [hostId].concat(p.under.filter(keep).map(fix)), locks: p.locks.filter(keep).map(fix), needs: p.needs.filter(keep).map(fix) });
      ['holds', 'of', 'rides'].forEach((k) => { if (p[k]) q[k] = fix(p[k]); });
      return q;
    });
    parts.forEach((q) => { T.byId[q.id] = q; T.parts.push(q); });
    // para volver a montarla, sus piezas en su sitio (las tapas, conectores y tornillos los mira Job.innerLeft: una tapa que no venía puede faltar)
    host.nest = innerId; host.needs = host.needs.concat(parts.filter((q) => q.kind === 'module' || q.kind === 'board').map((q) => q.id));
    const byId = {}; parts.forEach((q) => { byId[q.id] = q; });
    views[innerId] = { id: innerId, name: I.name, tab: host.name, w: I.w, h: I.h, depth: I.depth, wall: I.wall, base: I.base, sil: I.sil, powered: I.powered,
      host: hostId, pre, parts, byId, sorted: parts.slice().sort((a, b) => a.z - b.z) };
    G.faults = G.faults.filter((f) => f.dev !== innerId || keep([].concat(f.part)[0]));
    G.faults.forEach((f) => {
      if (f.dev !== innerId) return;
      f.dev = 'tower'; f.view = innerId; f.part = Array.isArray(f.part) ? f.part.map(fix) : fix(f.part);
      if (!f.tools.includes('ph')) f.tools = ['ph'].concat(f.tools); // la tapa lateral del PC va atornillada
    });
    delete G.devices[innerId];
  }
  // la pila de la placa suelta es la misma que la de la torre: en la vista de la placa se pinta la de la torre
  const mbCmos = G.devices.mobo.byId.cmos, mbPcb = G.devices.mobo.byId.pcb, mbDraw = mbPcb.draw;
  mbPcb.draw = function (c, st, env) { mbDraw.call(this, c, st, env); if (env && env.on && env.on('cmos')) mbCmos.draw(c, st, env); else if (mbCmos.footprint) mbCmos.footprint(c); };
  // dentro de un PC, lo que cuenta el cliente cambia un poco; y sacar la placa base es media hora más de trabajo
  const mb = (id) => G.faultById(id);
  mb('mobo-cap').sym = 'Se reinicia solo';
  G.faults.forEach((f) => { if (f.dev === 'mobo') f.price += 10; });
  mb('gpu-fet').sym = 'Con la gráfica puesta, no arranca';
  // en el mismo PC conviven dos MOSFET, dos ventiladores y dos «polvos»: que se sepa de cuál se habla
  Object.assign(mb('mobo-cap'), { cause: 'Condensador de la placa hinchado' }); Object.assign(mb('mobo-fet'), { cause: 'MOSFET de la placa en corto' });
  Object.assign(mb('gpu-fet'), { cause: 'MOSFET de la gráfica en corto' }); Object.assign(mb('gpu-fan'), { cause: 'Ventilador de la gráfica roto (cambiar)' });
  Object.assign(mb('gpu-dust'), { cause: 'Disipador de la gráfica atascado de polvo (limpiar)' });
  nest('pcb', 'mobo', 'mb.', { cmos: 1 });
  nest('gpu', 'gpu', 'gc.', {});
  T.sorted = T.parts.slice().sort((a, b) => a.z - b.z);
  const main = T.parts.filter((p) => !p.view), mainById = {}; main.forEach((p) => { mainById[p.id] = p; });
  views.tower = { id: 'tower', name: T.name, tab: 'PC', w: T.w, h: T.h, depth: T.depth, wall: T.wall, base: T.base, sil: T.sil, powered: T.powered,
    parts: main, byId: mainById, sorted: main.slice().sort((a, b) => a.z - b.z) };
  T.views = views;
  G.faultAlias = { 'mobo-cmos': 'tower-cmos' }; // partidas guardadas con la pila de la placa suelta
  // la vista donde está cada pieza (o el aparato entero, si no tiene vistas)
  G.vdev = (dev, id) => (dev.views ? dev.views[(id && dev.byId[id] && dev.byId[id].view) || dev.id] : dev);
  // partidas guardadas antes de que la placa y la gráfica vinieran dentro del PC
  G.nestMigrate = function (s) {
    const dv = (d) => (d === 'mobo' || d === 'gpu' ? 'tower' : d), fa = (id) => G.faultAlias[id] || id;
    if (s.mast) { ['mobo', 'gpu'].forEach((d) => { if (s.mast[d]) { s.mast.tower = (s.mast.tower || 0) + s.mast[d]; delete s.mast[d]; } }); }
    if (s.devsDone) { ['mobo', 'gpu'].forEach((d) => { if (s.devsDone[d]) { s.devsDone.tower = 1; delete s.devsDone[d]; } }); }
    if (s.kinds && s.kinds['mobo-cmos']) { s.kinds['tower-cmos'] = 1; delete s.kinds['mobo-cmos']; }
    if (s.stock) {
      const out = {};
      Object.keys(s.stock).forEach((k) => {
        const i = k.indexOf(':'), d = k.slice(0, i), id = k.slice(i + 1);
        const nk = d === 'mobo' ? (id === 'cmos' ? 'tower:cmos' : 'tower:mb.' + id) : d === 'gpu' ? 'tower:gc.' + id : k;
        out[nk] = (out[nk] || 0) + s.stock[k];
      });
      s.stock = out;
    }
    ['pending', 'helperJobs'].forEach((k) => (s[k] || []).forEach((x) => {
      if (!x) return;
      if (x.dev) x.dev = dv(x.dev);
      ['fault', 'ret', 'guess'].forEach((f) => { if (x[f]) x[f] = fa(x[f]); });
    }));
    if (s.lastFault) s.lastFault = fa(s.lastFault);
    if (s.ev && s.ev.dev) s.ev.dev = dv(s.ev.dev); // lote de empresa del día
    return s;
  };
})();
