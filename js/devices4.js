/* Fix It Now — cuarta tanda: teclado mecánico, cafetera de cápsulas y auriculares de diadema (marcas ficticias) */
(function () {
  'use strict';
  const G = window.G, A = G.art, TAU = Math.PI * 2;
  const { def, S, plug } = G._dev;
  const HV = G.hero, MAN = G.man;

  /* =====================================================================
     14 · TECLADO MECÁNICO (boca arriba: la carcasa superior sale con las teclas puestas)
     ===================================================================== */
  const KU = 43, KX = 57.5, KY = 172;
  // filas: [ancho en unidades, rótulo, tono]   tono 0 = letra, 1 = modificadora, 2 = de color
  const one = (s) => s.split('').map((k) => [1, k, 0]);
  const KROWS = [
    [[1, 'Esc', 2]].concat(one('1234567890\'¡'), [[2, '←', 1]]),
    [[1.5, 'Tab', 1]].concat(one('QWERTYUIOP`+'), [[1.5, 'Ç', 1]]),
    [[1.75, 'Bloq', 1]].concat(one('ASDFGHJKLÑ´'), [[2.25, 'Intro', 2]]),
    [[2.25, 'Mayús', 1]].concat(one('ZXCVBNM,.-'), [[2.75, 'Mayús', 1]]),
    [[1.25, 'Ctrl', 1], [1.25, 'Sup', 1], [1.25, 'Alt', 1], [6.25, '', 0], [1.25, 'AltGr', 1], [1.25, 'Fn', 2], [1.25, 'Menú', 1], [1.25, 'Ctrl', 1]]
  ];
  // recorre las teclas: fn(x, y, ancho en px, rótulo, tono, fila, columna)
  const eachKey = (fn) => KROWS.forEach((row, r) => { let u = 0; row.forEach((k, q) => { fn(KX + u * KU, KY + r * KU, k[0] * KU, k[1], k[2], r, q); u += k[0]; }); });
  // las tres teclas que más se gastan llevan su interruptor como pieza aparte
  const KSW = [{ id: 'sw1', key: 'W', r: 1, q: 2 }, { id: 'sw2', key: 'Espacio', r: 4, q: 3 }, { id: 'sw3', key: 'Intro', r: 2, q: 12 }];
  eachKey((x, y, w, lab, tone, r, q) => { const k = KSW.find((s) => s.r === r && s.q === q); if (k) { k.cx = x + w / 2; k.cy = y + KU / 2; } });
  function kswitch(c, cx, cy, big) {
    const s = big ? 34 : 30;
    c.fillStyle = 'rgba(0,0,0,.45)'; A.rr(c, cx - s / 2 + 1, cy - s / 2 + 2, s, s, 4); c.fill();
    c.fillStyle = A.lg(c, cx, cy - s / 2, cx, cy + s / 2, [[0, '#3a3d44'], [1, '#17181c']]); A.rr(c, cx - s / 2, cy - s / 2, s, s, 4); c.fill();
    c.fillStyle = '#0c0d0f'; A.rr(c, cx - s * 0.34, cy - s * 0.34, s * 0.68, s * 0.68, 3); c.fill();
    c.fillStyle = A.lg(c, cx, cy - 8, cx, cy + 8, [[0, '#f0564a'], [1, '#b0271f']]);
    c.fillRect(cx - 7.5, cy - 2.6, 15, 5.2); c.fillRect(cx - 2.6, cy - 7.5, 5.2, 15);
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(cx - 7.5, cy - 2.6, 15, 1.2);
  }
  function keycap(c, x, y, w, lab, tone) {
    const side = ['#bdb8ab', '#565a63', '#b8501c'][tone], top = ['#f3f0e8', '#8c919b', '#f08238'][tone], ink = tone === 0 ? '#3a3b40' : '#f6f4ee';
    const kx = x + 2.5, ky = y + 2.5, kw = w - 5, kh = KU - 5;
    c.fillStyle = 'rgba(0,0,0,.5)'; A.rr(c, kx + 1, ky + 3, kw, kh, 6); c.fill();
    c.fillStyle = A.lg(c, kx, ky, kx, ky + kh, [[0, A.shade(side, 0.12)], [1, A.shade(side, -0.28)]]); A.rr(c, kx, ky, kw, kh, 6); c.fill();
    c.fillStyle = A.lg(c, kx, ky, kx + kw * 0.3, ky + kh, [[0, A.shade(top, 0.1)], [1, A.shade(top, -0.08)]]); A.rr(c, kx + 4, ky + 2, kw - 8, kh - 9, 5); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(kx + 8, ky + 3.2); c.lineTo(kx + kw - 8, ky + 3.2); c.stroke();
    if (lab) A.text(c, lab, lab.length > 1 ? kx + 8 : kx + kw / 2, ky + (lab.length > 1 ? 13 : 16), lab.length > 1 ? 8 : 13, ink, lab.length > 1 ? 'left' : 'center', lab.length > 1 ? '600' : '700');
  }
  def({
    id: 'keyboard', name: 'Teclado mecánico', w: 760, h: 520, depth: 22, wall: ['#0c0d10', '#3a3d45'],
    sil(c) { A.rr(c, 30, 96, 700, 316, 22); c.fill(); },
    base(c) {
      // cable trenzado que sale por detrás
      A.wire(c, [[211, 104], [214, 58], [203, 6]], '#1b1c1f', 13);
      c.strokeStyle = 'rgba(255,255,255,.10)'; c.lineWidth = 2; for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(206, 14 + i * 10); c.lineTo(218, 20 + i * 10); c.stroke(); }
      A.shell(c, 30, 96, 700, 316, 22, '#24262b');
      c.fillStyle = '#0f1012'; A.rr(c, 42, 104, 676, 300, 14); c.fill();
      // placa puente donde entra la cinta de la matriz
      c.fillStyle = A.lg(c, 486, 108, 486, 172, [[0, '#17613a'], [1, '#0d4426']]); A.rr(c, 486, 108, 120, 64, 5); c.fill();
      c.strokeStyle = 'rgba(220,198,108,.55)'; c.lineWidth = 1.6; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(504 + i * 5, 148); c.lineTo(504 + i * 5, 158); c.lineTo(520 + i * 9, 172); c.stroke(); }
      A.silk(c, 'MATRIX', 576, 120, 8);
      // pivotes de los tornillos de la carcasa
      [[48, 116], [712, 116], [45, 280], [715, 280], [48, 399], [712, 399]].forEach((p) => { c.fillStyle = '#34373d'; A.circle(c, p[0], p[1], 11); c.fill(); A.hole(c, p[0], p[1], 6); });
    },
    powered(c, env) {
      if (!env.on('top')) return;
      [560, 584, 608].forEach((x, i) => A.glow(c, x, 130, 11, i === 1 ? 'rgba(255,255,255,.75)' : 'rgba(90,255,140,.85)'));
      eachKey((x, y, w) => { c.fillStyle = 'rgba(120,200,255,.10)'; A.rr(c, x + 1, y + 1, w - 2, KU - 2, 7); c.fill(); });
    },
    parts: [
      {
        id: 'plate', name: 'Placa de teclas', kind: 'board', fixed: true, shape: { x: 50, y: 168, w: 660, h: 224 }, z: 5, under: ['top'],
        draw(c, st) {
          A.metal(c, 50, 168, 660, 224, 6, { color: '#a7acb4', blur: 6 });
          eachKey((x, y, w, lab, tone, r, q) => {
            const cx = x + w / 2, cy = y + KU / 2, own = KSW.some((s) => s.r === r && s.q === q);
            if (w >= 2 * KU) { // estabilizador de las teclas largas
              const d = w >= 6 * KU ? 100 : w / 2 - 22;
              c.strokeStyle = '#5a5f68'; c.lineWidth = 3; c.beginPath(); c.moveTo(cx - d, cy + 13); c.lineTo(cx + d, cy + 13); c.stroke();
              [-d, d].forEach((o) => { c.fillStyle = '#1a1b1f'; A.rr(c, cx + o - 8, cy - 12, 16, 26, 3); c.fill(); c.fillStyle = '#d9dce2'; A.rr(c, cx + o - 3.5, cy - 6, 7, 7, 1.5); c.fill(); });
            }
            if (own) { c.fillStyle = '#0d4426'; A.rr(c, cx - 15, cy - 15, 30, 30, 2); c.fill(); c.fillStyle = '#050505'; A.circle(c, cx, cy, 5); c.fill(); A.circle(c, cx - 9, cy + 6, 2.2); c.fill(); A.circle(c, cx + 9, cy + 6, 2.2); c.fill(); }
            else kswitch(c, cx, cy);
          });
          A.silk(c, 'KLIKO K‑68 rev 2', 150, 382, 8);
          if (st.dirty) { // refresco seco entre los interruptores
            const rnd = G.rng(77);
            for (let i = 0; i < 16; i++) {
              const x = 300 + (rnd() - 0.5) * 300, y = 270 + (rnd() - 0.5) * 150, r = 10 + rnd() * 22;
              c.fillStyle = 'rgba(150,84,30,' + (0.25 + rnd() * 0.3) + ')'; c.beginPath(); c.ellipse(x, y, r, r * (0.5 + rnd() * 0.4), rnd() * 3, 0, TAU); c.fill();
              c.fillStyle = 'rgba(255,220,170,.25)'; c.beginPath(); c.ellipse(x - r * 0.3, y - r * 0.2, r * 0.25, r * 0.12, 0.5, 0, TAU); c.fill();
            }
          }
        }
      }
    ].concat(KSW.map((k) => ({
      id: k.id, name: 'Interruptor de tecla ' + k.key, kind: 'module', shape: { x: k.cx - 17, y: k.cy - 17, w: 34, h: 34 }, z: 15, under: ['top'], tool: ['tweezers', 'hand'], price: 0.5, defectLevel: 9,
      pads: [{ x: k.cx - 14, y: k.cy - 22, r: 7 }, { x: k.cx + 14, y: k.cy - 22, r: 7 }], heat: 'iron',
      meter: { label: 'Tecla ' + k.key, ok: '0.1 Ω al pulsar — limpio', bad: 'rebotes: 0 ⇄ ∞ Ω' },
      draw(c) { kswitch(c, k.cx, k.cy, true); }
    })), [
      {
        id: 'ctrl', name: 'Placa controladora', kind: 'module', shape: { x: 290, y: 106, w: 160, h: 52 }, z: 12, under: ['top'], locks: ['cabPlug'], tool: ['hand', 'tweezers'], price: 9, defectLevel: 0,
        meter: { label: 'Controladora (USB)', ok: '5.0 V · 14 mA — responde', bad: '5.0 V · 190 mA — chip en corto' },
        draw(c, st) {
          A.pcb(c, 'kbctrl', 290, 106, 160, 52, { color: 'black', r: 6 });
          A.ic(c, 356, 113, 38, 38, { label: 'MCU' });
          A.metal(c, 404, 138, 22, 10, 3, { color: '#c9cdd3', blur: 2 });
          A.smdRow(c, 340, 118, 2, 0, 16, 10, 7, ['c', 'r']); A.smdRow(c, 402, 116, 2, 14, 0, 9, 7, ['c', 'c']);
          A.silk(c, 'USB', 316, 142, 7); A.silk(c, 'ROW/COL', 420, 152, 6);
          if (st.faulty) { A.burn(c, 375, 132, 30); c.fillStyle = 'rgba(20,12,6,.9)'; A.rr(c, 366, 124, 14, 12, 2); c.fill(); }
        },
        footprint(c) { c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = 2; c.setLineDash([6, 5]); A.rr(c, 292, 108, 156, 48, 6); c.stroke(); c.setLineDash([]); A.hole(c, 302, 148, 5); A.hole(c, 440, 116, 5); }
      },
      {
        id: 'cable', name: 'Cable USB', kind: 'module', shape: { x: 178, y: 98, w: 68, h: 60 }, z: 18, under: ['top'], tool: ['hand'], price: 3.5, defectLevel: 0,
        meter: { label: 'Cable USB (continuidad)', ok: '4 hilos ✓ (bip)', bad: 'D− cortado al mover' },
        draw(c, st) {
          c.save(); A.shadow(c, 4, 2); c.fillStyle = A.lg(c, 192, 0, 230, 0, [[0, '#101113'], [0.5, '#3c3e44'], [1, '#101113']]); A.rr(c, 194, 98, 34, 44, 7); c.fill(); c.restore();
          c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 3; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(196, 106 + i * 9); c.lineTo(226, 106 + i * 9); c.stroke(); }
          c.fillStyle = '#26282d'; A.rr(c, 202, 138, 30, 16, 4); c.fill();
          if (st.faulty) { c.fillStyle = '#c98a3a'; A.rr(c, 200, 116, 22, 11, 3); c.fill(); c.strokeStyle = '#f0d27a'; c.lineWidth = 1.5; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(203 + i * 4, 116); c.lineTo(200 + i * 5.5, 106 - (i % 2) * 5); c.stroke(); } }
        }
      },
      plug({ id: 'cabPlug', name: 'Conector del cable USB', x: 296, y: 112, w: 38, h: 20, of: 'cable', host: 'ctrl', needs: ['ctrl'], under: ['top'], from: [232, 146], rest: [264, 148], bend: [0, 8], colors: ['#d22', '#fff', '#2a8a3a', '#111'], z: 24 }),
      plug({ id: 'ribbon', name: 'Cinta de la matriz', x: 500, y: 124, w: 50, h: 20, of: 'ctrl', tiny: true, under: ['top'], from: [448, 140], rest: [472, 150], bend: [0, 4], flex: '#c98a3a', z: 24 }),
      {
        id: 'top', name: 'Carcasa superior con teclas', kind: 'cover', shape: { x: 30, y: 96, w: 700, h: 316 }, z: 50, tool: ['hand', 'spudger'],
        draw(c) {
          A.shell(c, 30, 96, 700, 316, 22, '#2f3239');
          c.fillStyle = '#16171a'; A.rr(c, 54, 168, 652, 222, 8); c.fill();
          eachKey((x, y, w, lab, tone) => keycap(c, x, y, w, lab, tone));
          // frente: marca, testigos y rueda de volumen
          A.text(c, 'KLIKO', 150, 128, 24, 'rgba(255,255,255,.30)', 'center', '800'); A.text(c, 'K‑68 · mecánico', 150, 148, 8, 'rgba(255,255,255,.22)', 'center', '600');
          [560, 584, 608].forEach((x, i) => { c.fillStyle = '#0a0b0c'; A.circle(c, x, 130, 4.5); c.fill(); A.text(c, ['A', '1', 'Fn'][i], x, 146, 6, 'rgba(255,255,255,.3)', 'center', '600'); });
          c.save(); A.shadow(c, 6, 3); c.fillStyle = A.rg(c, 676, 130, 3, 23, [[0, '#f4f5f7'], [0.6, '#a9aeb6'], [1, '#5f646c']], 668, 122); A.circle(c, 676, 130, 23); c.fill(); c.restore();
          c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1.5; for (let i = 0; i < 24; i++) { const a = (i * TAU) / 24; c.beginPath(); c.moveTo(676 + Math.cos(a) * 18, 130 + Math.sin(a) * 18); c.lineTo(676 + Math.cos(a) * 23, 130 + Math.sin(a) * 23); c.stroke(); }
          c.fillStyle = '#e0483c'; A.circle(c, 676, 116, 2.5); c.fill();
        }
      },
      S('t1', 48, 116, 9, 'ph', 'top'), S('t2', 712, 116, 9, 'ph', 'top'), S('t3', 45, 280, 9, 'ph', 'top'), S('t4', 715, 280, 9, 'ph', 'top'), S('t5', 48, 399, 9, 'ph', 'top'), S('t6', 712, 399, 9, 'ph', 'top'),
      S('c1', 302, 148, 6.5, 'ph', 'ctrl', ['top'], 14), S('c2', 440, 116, 6.5, 'ph', 'ctrl', ['top'], 14)
    ])
  });

  /* ---------- averías ---------- */
  G.faults.push(
    { id: 'kb-sticky', dev: 'keyboard', part: 'plate', fix: 'clean', tools: ['ph', 'brush'], price: 12, tier: 1, sym: 'Varias teclas se quedan pegadas', cause: 'Refresco pegajoso entre las teclas (limpiar)', grp: 'kbkey',
      diag: 'Teclas que bajan y no suben: casi siempre es algo derramado. Abre y mira la placa.',
      lines: ['Se me volcó un refresco de cola encima. Ya está seco, pero la A y la S se quedan abajo y escribo «aaaaaaa» sin querer.', 'Desayuno delante del ordenador y… bueno. Media fila de teclas va como si tuviera chicle.', 'Mi hermano se dejó el batido al lado y ahora las teclas hacen «chof» en vez de «clac».'] },
    { id: 'kb-cable', dev: 'keyboard', part: 'cable', tools: ['ph'], price: 10, tier: 1, sym: 'Se conecta y desconecta al mover el cable', cause: 'Cable USB partido por dentro', grp: 'kbusb',
      diag: 'Si falla al mover el cable, el cable. Si no da señales nunca, mira también la controladora.',
      lines: ['Si toco el cable, suena el «tin‑tin» de desconectar y conectar. Lo tengo sujeto con una pinza de la ropa.', 'El gato se ha aficionado a morder el cable. Ahora el teclado va cuando quiere.', 'Lo enrollaba bien apretado para llevarlo a clase y ya solo funciona si lo doblo hacia un lado.'] },
    { id: 'kb-ctrl', dev: 'keyboard', part: 'ctrl', tools: ['ph', 'spudger'], price: 28, tier: 2, sym: 'El ordenador no lo reconoce', cause: 'Placa controladora quemada', grp: 'kbusb',
      diag: 'Ni una luz y el ordenador no lo ve: cable o placa controladora. Dentro se ve cuál.',
      lines: ['Lo enchufé a un cargador de móvil «rápido» para ver las lucecitas y olió a quemado. Ya no lo reconoce nada.', 'Hubo una tormenta, se fue la luz y, al volver, el teclado estaba muerto. Ni una luz.', 'El ordenador dice «dispositivo USB no reconocido». He probado tres puertos y dos ordenadores.'] },
    { id: 'kb-switch', dev: 'keyboard', part: ['sw1', 'sw2', 'sw3'], tools: ['ph', 'iron', 'multimeter'], price: 36, tier: 4, sym: 'Una tecla escribe doble o no marca', cause: 'Interruptor de una tecla gastado (cambiar)', grp: 'kbkey',
      diag: 'Una sola tecla que rebota: su interruptor. Mide las sospechosas para saber cuál es.',
      lines: ['Hay una tecla que escribe la letra dos veces. Mis mensajes parecen de alguien muy nervioso.', 'En mitad de las partidas hay una tecla que no responde. Me han eliminado ya cuarenta veces por su culpa.', 'Una tecla va cuando le da la gana: o no marca, o marca tres veces. Las demás, perfectas.'] }
  );

  /* ---------- vista del mostrador ---------- */
  HV.add('keyboard', function (c) {
    c.save(); c.scale(1.04, 1.04);
    const V = HV.view(c, 0.4, 0.52), body = HV.rrp(c, -158, -74, 316, 148, 11), s = 290 / 645, top = 15;
    V.line([[-70, -74, 6], [-74, -104, 2], [-110, -128, 1], [-176, -126, 1]], 'rgba(0,0,0,.35)', 8);
    V.line([[-70, -74, 7], [-74, -104, 3], [-110, -128, 2], [-176, -126, 2]], '#1a1b1e', 4.5);
    V.shadow(body, 16);
    V.solid(0, top, body, '#0b0c0e', '#33363d', () => { c.fillStyle = A.lg(c, -158, -74, 158, 74, [[0, '#3c4048'], [1, '#272a30']]); c.fill(); c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 1.2; c.stroke(); });
    V.top(top, () => {
      c.fillStyle = '#111214'; A.rr(c, -148, -40, 296, 104, 4); c.fill();
      A.text(c, 'KLIKO', -104, -56, 11, 'rgba(255,255,255,.4)', 'center', '800');
      [84, 95, 106].forEach((x, i) => { c.fillStyle = i === 1 ? '#f4f4f0' : '#5aff8c'; A.circle(c, x, -56, 2); c.fill(); });
    });
    V.solid(top, top + 7, HV.circ(c, 135, -56, 10), '#565b63', '#c5c9d0', HV.fill(c, '#e3e5e9'));
    const cols = [['#8e897c', '#d9d5ca', '#f3f0e8'], ['#3c4047', '#70757e', '#8c919b'], ['#8a3a12', '#d86f2c', '#f08238']];
    eachKey((x, y, w, lab, tone) => {
      const kx = -145 + (x - KX) * s, ky = -37 + (y - KY) * s, col = cols[tone];
      V.solid(top, top + 6, HV.rrp(c, kx + 1, ky + 1, w * s - 2, KU * s - 2, 2.5), col[0], col[1], HV.fill(c, col[2]));
    });
    V.right(158, () => { c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(-66, -top, 132, top); });
    c.restore();
  });

  /* ---------- manual ---------- */
  MAN.DEV.keyboard = 'Debajo de cada tecla hay un interruptor con muelle, uno por letra: por eso suena y por eso se repara tecla a tecla. Una placa pequeña, la controladora, traduce las pulsaciones y se las cuenta al ordenador por el cable.';
  Object.assign(MAN.PART, {
    'keyboard:plate': 'La chapa donde van encajados todos los interruptores. Lo que se derrama cae aquí y, al secarse, deja las teclas pegadas.',
    'keyboard:sw': 'El interruptor de una tecla: un muelle y dos láminas que se tocan al pulsar. Con millones de pulsaciones las láminas se gastan y la tecla marca doble o no marca.',
    'keyboard:ctrl': 'El «cerebro» del teclado: mira qué teclas están pulsadas y se lo dice al ordenador. Si se quema, el ordenador ni se entera de que hay un teclado.',
    'keyboard:cable': 'El cable USB. Se parte por dentro justo donde entra en la carcasa, de tanto doblarse y enrollarse.',
    'keyboard:cabPlug': 'El conector del cable en la controladora: sale con los dedos.',
    'keyboard:ribbon': 'Una cinta plana que lleva la señal de todas las teclas a la controladora. Es fina: se suelta con la palanca o las pinzas, sin tirar.',
    'keyboard:top': 'La carcasa de arriba, que sale con todas las teclas puestas. La sujetan seis tornillos a la vista.'
  });
  Object.assign(MAN.FAULT, {
    'kb-sticky': { why: 'El azúcar de un refresco, al secarse, es pegamento: las teclas bajan pero el muelle ya no puede subirlas. No hay nada roto, así que no se cambia nada: se limpia.', see: 'hay manchas marrones y brillantes, pegajosas, entre los interruptores' },
    'kb-cable': { why: 'Dentro del cable van cuatro hilos finísimos. De tanto doblarlo por el mismo sitio, uno se parte: hace contacto según cómo caiga el cable.', see: 'la funda del cable está pelada junto a la entrada y asoman hilos de cobre' },
    'kb-ctrl': { why: 'Una subida de tensión ha quemado el chip que habla con el ordenador. Las teclas siguen bien, pero ya nadie traduce lo que pulsas.', see: 'el chip de la placa controladora tiene una mancha negra de quemado' },
    'kb-switch': { why: 'Las láminas de ese interruptor están gastadas y «rebotan»: una pulsación parece dos, o ninguna. Solo falla esa tecla, así que solo se cambia ese interruptor.' }
  });
  MAN.TITLE['kb-switch'] = 'Interruptor de tecla gastado';
  MAN.TITLE['kb-sticky'] = 'Teclas pegadas por un refresco';

  /* =====================================================================
     15 · CAFETERA DE CÁPSULAS (de perfil: el panel lateral deja ver el interior)
     ===================================================================== */
  const CAP_RED = '#a82a2e';
  const capSil = (c) => { // morro, columna, bandeja y peana del depósito
    c.beginPath(); c.moveTo(96, 120); c.lineTo(540, 120); c.quadraticCurveTo(566, 120, 566, 146); c.lineTo(566, 536); c.lineTo(724, 536); c.lineTo(724, 560); c.lineTo(50, 560); c.lineTo(50, 520);
    c.quadraticCurveTo(50, 510, 60, 510); c.lineTo(206, 510); c.lineTo(206, 290); c.quadraticCurveTo(206, 270, 186, 270); c.lineTo(96, 270); c.quadraticCurveTo(70, 270, 70, 244); c.lineTo(70, 146); c.quadraticCurveTo(70, 120, 96, 120); c.closePath();
  };
  const hose = (c, pts, hot) => { // tubo de silicona translúcido
    A.wire(c, pts, hot ? '#d8cdb6' : '#dfe3e6', 11);
    c.save(); c.globalAlpha = 0.5; A.wire(c, pts, hot ? '#8a5a2c' : '#7fb4dc', 4); c.restore();
  };
  def({
    id: 'capsule', name: 'Cafetera de cápsulas', w: 760, h: 640, depth: 28, wall: ['#3d0f11', '#8c2327'],
    sil(c) { capSil(c); c.fill(); A.rr(c, 574, 150, 142, 390, 18); c.fill(); },
    base(c) {
      // cable de corriente
      A.wire(c, [[540, 548], [640, 590], [700, 578], [756, 600]], '#1b1c1f', 9);
      // depósito de agua
      c.save(); A.shadow(c, 12, 5); c.fillStyle = 'rgba(206,222,235,.30)'; A.rr(c, 574, 150, 142, 390, 18); c.fill(); c.restore();
      c.save(); A.rr(c, 574, 150, 142, 390, 18); c.clip();
      c.fillStyle = A.lg(c, 0, 286, 0, 540, [[0, 'rgba(120,185,235,.55)'], [1, 'rgba(60,120,190,.62)']]); c.fillRect(574, 286, 142, 260);
      c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(574, 284, 142, 3);
      c.fillStyle = A.lg(c, 574, 0, 716, 0, [[0, 'rgba(255,255,255,.30)'], [0.18, 'rgba(255,255,255,.05)'], [0.8, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,.18)']]); c.fillRect(574, 150, 142, 390);
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5; [220, 286, 352, 418].forEach((y) => { c.beginPath(); c.moveTo(690, y); c.lineTo(710, y); c.stroke(); });
      c.restore();
      A.text(c, 'MAX', 676, 220, 8, 'rgba(255,255,255,.6)', 'right', '700'); A.text(c, '0,8 L', 646, 500, 10, 'rgba(255,255,255,.5)', 'center', '700');
      c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 2; A.rr(c, 574, 150, 142, 390, 18); c.stroke();
      c.save(); A.shadow(c, 5, 2); c.fillStyle = A.lg(c, 0, 132, 0, 158, [[0, '#3a3d44'], [1, '#191a1e']]); A.rr(c, 568, 134, 154, 24, 9); c.fill(); c.restore();
      // chasis
      c.save(); A.shadow(c, 18, 7); capSil(c); c.fillStyle = A.lg(c, 60, 120, 400, 560, [[0, '#34363c'], [1, '#17181b']]); c.fill(); c.restore();
      capSil(c); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 1.5; c.stroke();
      // palanca cromada
      c.save(); A.shadow(c, 6, 3); c.strokeStyle = A.lg(c, 0, 84, 0, 124, [[0, '#f6f7f9'], [0.5, '#aab0b8'], [1, '#666b73']]); c.lineWidth = 13; c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(104, 128); c.lineTo(122, 96); c.lineTo(322, 96); c.lineTo(338, 128); c.stroke(); c.restore();
      c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(126, 92.5); c.lineTo(318, 92.5); c.stroke();
      // morro (cabezal): mismo color que el panel
      c.fillStyle = A.lg(c, 70, 120, 150, 270, [[0, A.shade(CAP_RED, 0.2)], [0.5, CAP_RED], [1, A.shade(CAP_RED, -0.3)]]);
      c.beginPath(); c.moveTo(98, 126); c.lineTo(206, 126); c.lineTo(206, 264); c.lineTo(98, 264); c.quadraticCurveTo(76, 264, 76, 242); c.lineTo(76, 148); c.quadraticCurveTo(76, 126, 98, 126); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 2; c.beginPath(); c.moveTo(84, 232); c.lineTo(84, 150); c.quadraticCurveTo(84, 134, 100, 134); c.lineTo(198, 134); c.stroke();
      c.fillStyle = '#101113'; A.rr(c, 118, 150, 70, 12, 6); c.fill(); A.text(c, 'CÁPSULA', 153, 174, 7, 'rgba(255,255,255,.4)', 'center', '700');
      // boquilla
      c.fillStyle = A.lg(c, 112, 0, 152, 0, [[0, '#0c0d0f'], [0.5, '#3a3d44'], [1, '#0c0d0f']]); c.beginPath(); c.moveTo(110, 268); c.lineTo(154, 268); c.lineTo(146, 294); c.lineTo(118, 294); c.closePath(); c.fill();
      // bandeja con rejilla
      A.metal(c, 56, 504, 144, 12, 5, { color: '#c9cdd3', blur: 3 });
      c.fillStyle = 'rgba(0,0,0,.45)'; for (let i = 0; i < 9; i++) c.fillRect(66 + i * 14, 507, 7, 6);
      // interior de la columna
      c.fillStyle = '#0e0f11'; A.rr(c, 214, 136, 336, 408, 10); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.05)'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(220, 300 + i * 36); c.lineTo(392, 300 + i * 36); c.stroke(); }
      // circuito del agua: depósito → bomba → termobloque → grupo
      hose(c, [[538, 492], [538, 450], [538, 400], [530, 372]]);
      c.save(); A.shadow(c, 3, 2); c.fillStyle = '#e8eaed'; A.circle(c, 538, 440, 10); c.fill(); c.restore(); c.fillStyle = '#2a8a3a'; A.circle(c, 538, 440, 4.5); c.fill();
      hose(c, [[402, 366], [374, 350], [372, 296], [392, 262], [408, 248]]);
      hose(c, [[402, 224], [372, 216], [334, 222]], true);
      // regleta del termobloque (fija al chasis)
      c.fillStyle = '#26282d'; A.rr(c, 444, 258, 60, 38, 4); c.fill();
      // pivotes de los tornillos del panel
      [[224, 146], [540, 146], [224, 534], [540, 534]].forEach((p) => { c.fillStyle = '#2c2e33'; A.circle(c, p[0], p[1], 12); c.fill(); A.hole(c, p[0], p[1], 6); });
    },
    powered(c, env) {
      // sale café: taza, chorro y vapor
      c.fillStyle = 'rgba(92,52,22,.9)'; c.fillRect(130, 292, 4, 180);
      c.save(); A.shadow(c, 5, 3); c.fillStyle = A.lg(c, 100, 0, 164, 0, [[0, '#d9d9d4'], [0.35, '#ffffff'], [1, '#b9b9b3']]);
      c.beginPath(); c.moveTo(100, 462); c.lineTo(164, 462); c.lineTo(156, 504); c.lineTo(108, 504); c.closePath(); c.fill(); c.restore();
      c.strokeStyle = '#e9e9e4'; c.lineWidth = 5; c.beginPath(); c.arc(167, 480, 11, -1.2, 1.2); c.stroke();
      c.fillStyle = '#6b3d1a'; c.beginPath(); c.ellipse(132, 463, 30, 4.5, 0, 0, TAU); c.fill(); c.fillStyle = '#c69a62'; c.beginPath(); c.ellipse(132, 463, 20, 2.6, 0, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 3; c.lineCap = 'round';
      [[112, 0], [136, 8], [156, -4]].forEach((s) => { c.beginPath(); c.moveTo(s[0], 452); c.bezierCurveTo(s[0] - 10, 436 + s[1], s[0] + 10, 426 + s[1], s[0], 408 + s[1]); c.stroke(); });
      if (env.on('panel')) A.glow(c, 367, 165, 26, 'rgba(120,255,160,.9)');
    },
    parts: [
      {
        id: 'pcb', name: 'Placa de control', kind: 'board', fixed: true, shape: { x: 222, y: 450, w: 262, h: 90 }, z: 5, under: ['panel'],
        draw(c) {
          A.pcb(c, 'capsule', 222, 450, 262, 90, { color: 'green', r: 6 });
          c.save(); A.shadow(c, 4, 2); c.fillStyle = A.lg(c, 300, 484, 300, 530, [[0, '#3a78d0'], [1, '#1d4a94']]); A.rr(c, 296, 484, 62, 46, 4); c.fill(); c.restore(); A.text(c, 'RELÉ 16A', 327, 507, 8, 'rgba(255,255,255,.75)', 'center', '700');
          A.ic(c, 372, 490, 40, 40, { label: 'MCU' });
          A.fins(c, 424, 490, 46, 40, { color: '#8f959d' });
          c.fillStyle = '#e3b62a'; A.rr(c, 234, 492, 50, 34, 4); c.fill(); A.text(c, 'X2 0,1µF', 259, 509, 7, '#3a2c00', 'center', '700');
          A.smdRow(c, 292, 460, 5, 20, 0, 13, 8, ['c', 'r', 'c', 'r', 'd']);
          A.silk(c, 'KEY', 258, 486, 7); A.silk(c, 'PUMP', 446, 486, 7); A.silk(c, 'C‑15 rev A', 260, 534, 6);
        }
      },
      {
        // el grupo no se desmonta (por eso es «board» fijo): los posos se limpian con él en su sitio
        id: 'brew', name: 'Grupo de erogación', kind: 'board', fixed: true, shape: { x: 222, y: 142, w: 112, h: 122 }, z: 10, under: ['panel'],
        draw(c, st) {
          A.metal(c, 222, 142, 112, 122, 12, { color: '#7c828b', blur: 6 });
          c.fillStyle = '#17181b'; A.rr(c, 232, 150, 92, 24, 6); c.fill(); c.strokeStyle = '#5b6068'; c.lineWidth = 4; c.beginPath(); c.moveTo(244, 162); c.lineTo(312, 162); c.stroke();
          c.fillStyle = '#0c0d0f'; A.circle(c, 278, 216, 38); c.fill();
          c.fillStyle = A.rg(c, 278, 216, 4, 32, [[0, '#d9dce1'], [0.7, '#9da3ab'], [1, '#5f646c']], 268, 206); A.circle(c, 278, 216, 31); c.fill();
          c.fillStyle = 'rgba(0,0,0,.55)'; for (let i = 0; i < 19; i++) { const a = i * 2.4, d = 4 + (i % 4) * 7; A.circle(c, 278 + Math.cos(a) * d, 216 + Math.sin(a) * d, 2); c.fill(); }
          A.text(c, '15 bar', 300, 256, 7, 'rgba(20,22,26,.6)', 'center', '700');
          if (st.dirty) { // posos secos y restos de cápsula sobre la placa perforada
            const rnd = G.rng(41);
            for (let i = 0; i < 34; i++) {
              const a = rnd() * TAU, d = rnd() * 36, r = 4 + rnd() * 9;
              c.fillStyle = 'rgba(' + Math.round(48 + rnd() * 40) + ',' + Math.round(26 + rnd() * 22) + ',' + Math.round(10 + rnd() * 12) + ',' + (0.7 + rnd() * 0.3) + ')';
              c.beginPath(); c.ellipse(278 + Math.cos(a) * d, 216 + Math.sin(a) * d * 0.95, r, r * 0.7, rnd() * 3, 0, TAU); c.fill();
            }
            c.fillStyle = 'rgba(70,38,14,.85)'; c.beginPath(); c.moveTo(252, 246); c.quadraticCurveTo(246, 262, 256, 264); c.quadraticCurveTo(262, 256, 262, 246); c.fill();
            c.fillStyle = '#c9a227'; c.save(); c.translate(300, 198); c.rotate(0.5); c.fillRect(-9, -4, 18, 8); c.restore();
          }
        }
      },
      {
        id: 'btn', name: 'Pulsador de café', kind: 'module', shape: { x: 344, y: 142, w: 46, h: 46 }, z: 15, under: ['panel'], tool: ['hand', 'tweezers'], price: 2.5, defectLevel: 0,
        meter: { label: 'Pulsador de café', ok: '0.2 Ω al pulsar — bien', bad: '∞ Ω — no hace contacto' },
        draw(c, st) {
          c.save(); A.shadow(c, 4, 2); c.fillStyle = A.lg(c, 344, 142, 344, 188, [[0, '#1b6a41'], [1, '#0e4628']]); A.rr(c, 344, 142, 46, 46, 5); c.fill(); c.restore();
          c.fillStyle = '#16171a'; A.rr(c, 353, 151, 28, 28, 4); c.fill();
          if (st.faulty) { c.fillStyle = '#3a3d44'; A.circle(c, 370, 169, 8); c.fill(); A.crack(c, 362, 160, 20, 3); A.burn(c, 357, 175, 9); }
          else { c.fillStyle = A.rg(c, 367, 165, 1, 9, [[0, '#f4f5f7'], [1, '#9aa0a8']], 364, 162); A.circle(c, 367, 165, 9); c.fill(); }
          c.fillStyle = '#e2c25e'; [[348, 146], [382, 146], [348, 180], [382, 180]].forEach((p) => c.fillRect(p[0], p[1], 4, 4));
        }
      },
      plug({ id: 'btnPlug', name: 'Conector del pulsador', x: 236, y: 458, w: 44, h: 22, of: 'btn', host: 'pcb', under: ['panel'], from: [366, 188], rest: [336, 412], bend: [30, -30], colors: ['#e9c21c', '#2a6fd0'], z: 24 }),
      {
        id: 'thermo', name: 'Termobloque', kind: 'module', shape: { x: 400, y: 142, w: 122, h: 108 }, z: 14, under: ['panel'], tool: ['hand'], price: 19, defectLevel: 9,
        meter: { label: 'Resistencia del termobloque', ok: '42 Ω — bien', bad: 'OL — resistencia cortada' },
        draw(c) {
          A.metal(c, 400, 142, 122, 108, 8, { color: '#c3c7cd', blur: 8 });
          c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 9; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(420, 232); c.lineTo(420, 166); c.lineTo(446, 166); c.lineTo(446, 226); c.lineTo(472, 226); c.lineTo(472, 166); c.lineTo(498, 166); c.lineTo(498, 226); c.stroke();
          c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(417, 232); c.lineTo(417, 163); c.lineTo(449, 163); c.stroke();
          c.fillStyle = A.lg(c, 0, 214, 0, 234, [[0, '#e8cf7a'], [1, '#9a7a22']]); A.rr(c, 396, 214, 14, 20, 3); c.fill(); A.rr(c, 402, 240, 16, 14, 3); c.fill();
          c.fillStyle = '#d9dce1'; c.fillRect(462, 240, 8, 12); c.fillRect(478, 240, 8, 12);
          A.text(c, '1260 W · 230 V~', 461, 196, 8, 'rgba(30,32,36,.55)', 'center', '700');
        },
        footprint(c) { c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 2; c.setLineDash([6, 5]); A.rr(c, 402, 144, 118, 104, 8); c.stroke(); c.setLineDash([]); A.hole(c, 410, 152, 5); A.hole(c, 512, 240, 5); }
      },
      plug({ id: 'thPlug', name: 'Conector del termobloque', x: 452, y: 266, w: 44, h: 22, of: 'thermo', under: ['panel'], from: [474, 250], rest: [428, 302], bend: [10, 0], colors: ['#d22', '#d22'], z: 24 }),
      {
        id: 'fuse', name: 'Fusible térmico', kind: 'module', shape: { x: 527, y: 146, w: 21, h: 100 }, z: 16, under: ['panel'], tool: ['tweezers', 'hand'], price: 1.5, defectLevel: 9,
        meter: { label: 'Fusible térmico 192 °C', ok: '0.0 Ω — continuidad (bip)', bad: 'OL — abierto' },
        draw(c) {
          c.strokeStyle = '#c8ccd2'; c.lineWidth = 3; c.beginPath(); c.moveTo(537.5, 148); c.lineTo(537.5, 244); c.stroke();
          c.save(); A.shadow(c, 3, 2); c.fillStyle = A.lg(c, 529, 0, 546, 0, [[0, '#cfd2d6'], [0.45, '#ffffff'], [1, '#a8acb2']]); A.rr(c, 529, 164, 17, 64, 6); c.fill(); c.restore();
          c.fillStyle = '#c0392b'; c.fillRect(529, 176, 17, 4);
          c.save(); c.translate(538, 202); c.rotate(-Math.PI / 2); A.text(c, '192°C', 0, 0, 7, '#333', 'center', '700'); c.restore();
        }
      },
      {
        id: 'pump', name: 'Bomba de agua', kind: 'module', shape: { x: 400, y: 322, w: 136, h: 86 }, z: 14, under: ['panel'], tool: ['hand'], price: 12, defectLevel: 0,
        meter: { label: 'Bobina de la bomba', ok: '165 Ω — bien', bad: 'OL — bobina quemada' },
        draw(c, st) {
          c.save(); A.shadow(c, 6, 3); c.fillStyle = '#2b2d32'; A.rr(c, 402, 324, 132, 82, 8); c.fill(); c.restore();
          c.fillStyle = A.lg(c, 0, 346, 0, 386, [[0, '#f0d98a'], [0.5, '#c9a53c'], [1, '#8a6c1c']]); A.rr(c, 410, 348, 34, 36, 5); c.fill(); A.rr(c, 506, 348, 26, 36, 5); c.fill();
          c.fillStyle = '#f1f1ee'; A.rr(c, 400, 357, 14, 18, 3); c.fill(); A.rr(c, 528, 357, 10, 18, 3); c.fill();
          c.fillStyle = A.lg(c, 0, 334, 0, 398, [[0, '#3a3d44'], [0.5, '#1a1b1f'], [1, '#0c0d0f']]); A.rr(c, 444, 334, 62, 64, 5); c.fill();
          c.fillStyle = '#e9c21c'; c.fillRect(444, 344, 62, 8);
          c.fillStyle = '#e6e6e2'; A.rr(c, 450, 358, 50, 28, 2); c.fill(); A.text(c, 'EP‑5', 475, 367, 9, '#222', 'center', '800'); A.text(c, '230V 48W', 475, 379, 6.5, '#333', 'center', '600');
          if (st.faulty) { A.burn(c, 468, 366, 34); c.fillStyle = 'rgba(60,34,12,.9)'; c.beginPath(); c.ellipse(488, 390, 14, 6, 0.3, 0, TAU); c.fill(); }
        },
        footprint(c) { c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 2; c.setLineDash([6, 5]); A.rr(c, 404, 326, 128, 78, 8); c.stroke(); c.setLineDash([]); A.hole(c, 412, 396, 5); A.hole(c, 524, 334, 5); }
      },
      plug({ id: 'pumpPlug', name: 'Conector de la bomba', x: 424, y: 458, w: 44, h: 22, of: 'pump', host: 'pcb', under: ['panel'], from: [476, 406], rest: [510, 434], bend: [12, 0], colors: ['#2a6fd0', '#7a4a1c'], z: 24 }),
      {
        id: 'panel', name: 'Panel lateral', kind: 'cover', shape: { x: 206, y: 128, w: 352, h: 424 }, z: 50, tool: ['hand', 'spudger'],
        draw(c) {
          A.shell(c, 206, 128, 352, 424, 16, CAP_RED);
          c.fillStyle = A.lg(c, 206, 0, 558, 0, [[0, 'rgba(255,255,255,.14)'], [0.25, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,.16)']]); A.rr(c, 206, 128, 352, 424, 16); c.fill();
          A.text(c, 'CORTADITO', 384, 320, 38, 'rgba(255,255,255,.24)', 'center', '800'); A.text(c, 'C‑15 · espresso', 384, 352, 11, 'rgba(255,255,255,.3)', 'center', '600');
          // pulsador luminoso
          c.save(); A.shadow(c, 5, 2); c.fillStyle = A.rg(c, 367, 165, 4, 21, [[0, '#f6f7f9'], [0.75, '#b5bac2'], [1, '#6a6f77']], 360, 158); A.circle(c, 367, 165, 21); c.fill(); c.restore();
          c.fillStyle = '#eef2f0'; A.circle(c, 367, 165, 15); c.fill();
          c.strokeStyle = '#6a4424'; c.lineWidth = 2; c.lineJoin = 'round'; c.beginPath(); c.moveTo(360, 161); c.lineTo(374, 161); c.lineTo(372, 171); c.lineTo(362, 171); c.closePath(); c.stroke(); c.beginPath(); c.arc(375.5, 165, 3.2, -1.3, 1.3); c.stroke();
          // rejilla de ventilación y etiqueta
          c.fillStyle = 'rgba(0,0,0,.38)'; for (let r = 0; r < 5; r++) for (let q = 0; q < 2; q++) { A.rr(c, 430 + q * 56, 440 + r * 15, 46, 7, 3.5); c.fill(); }
          A.sticker(c, 232, 452, 162, 62, ['CORTADITO C‑15', '220‑240V~ 50Hz 1260W', '15 bar · S/N C15‑20417'], { color: '#e3e3df' });
        }
      },
      S('q1', 224, 146, 10, 'sec', 'panel'), S('q2', 540, 146, 10, 'sec', 'panel'), S('q3', 224, 534, 10, 'sec', 'panel'), S('q4', 540, 534, 10, 'sec', 'panel'),
      S('th1', 410, 152, 7, 'ph', 'thermo', ['panel'], 18), S('th2', 512, 240, 7, 'ph', 'thermo', ['panel'], 18),
      S('pm1', 412, 396, 7, 'ph', 'pump', ['panel'], 18), S('pm2', 524, 334, 7, 'ph', 'pump', ['panel'], 18)
    ]
  });

  G.faults.push(
    { id: 'cap-clog', dev: 'capsule', part: 'brew', fix: 'clean', tools: ['security', 'brush'], price: 18, tier: 2, sym: 'Hace ruido pero el café sale a gotas', cause: 'Posos secos en el grupo (limpiar)', grp: 'capflow',
      diag: 'Suena la bomba y casi no sale: o el grupo está atascado de posos o la bomba ya no empuja.',
      lines: ['Hace el ruido de siempre, pero caen cuatro gotas y se acabó. Llevo una semana desayunando cola‑cao.', 'Uso cápsulas rellenables para ahorrar. Ahora sale un hilito negro y tarda tres minutos en hacer un café.', 'Se quedó una cápsula dentro todo agosto. Al volver de vacaciones, ya no pasaba el agua.'] },
    { id: 'cap-pump', dev: 'capsule', part: 'pump', tools: ['security', 'ph'], price: 36, tier: 2, sym: 'Se enciende pero no echa agua', cause: 'Bomba de agua quemada', grp: 'capflow',
      diag: 'Calienta y no sale ni gota: la bomba. Si funcionó sin agua en el depósito, estará quemada.',
      lines: ['Se me olvidó llenar el depósito y la dejé puesta. Hizo un zumbido raro, olió a quemado y ya no sube el agua.', 'Se enciende la luz, se calienta… y no sale ni una gota. El depósito está lleno, ¿eh?', 'Antes rugía como un tractor. Ahora no hace ni ruido y el café no sale.'] },
    { id: 'cap-btn', dev: 'capsule', part: 'btn', tools: ['security'], price: 20, tier: 2, sym: 'El botón de café no responde', cause: 'Pulsador de café roto',
      diag: 'El botón está hundido o no hace clic: su pulsador, justo detrás del panel.',
      lines: ['El botón se ha quedado hundido. Aprieto con todas mis fuerzas y nada. Bueno, por eso se habrá hundido.', 'Para que haga café tengo que pulsar veinte veces. Mi marido dice que es para que haga ejercicio.', 'El botón ya no hace «clic». A veces arranca solo y me llena la encimera de café.'] },
    { id: 'cap-fuse', dev: 'capsule', part: 'fuse', tools: ['security', 'multimeter'], price: 24, tier: 3, sym: 'El café sale frío', cause: 'Fusible térmico abierto', grp: 'capheat',
      diag: 'Bombea pero no calienta: mide el fusible térmico y la resistencia del termobloque.',
      lines: ['Sale el café, pero frío como el agua del grifo. Para eso me bebo un refresco.', 'Desde que la descalcifiqué con vinagre no calienta. Echa agua sucia fría y ya.', 'Hace todo el ruido y el café sale, pero helado. Y no, no es una cafetera de café con hielo.'] },
    { id: 'cap-thermo', dev: 'capsule', part: 'thermo', tools: ['security', 'ph', 'multimeter'], price: 48, tier: 3, sym: 'No calienta el agua', cause: 'Resistencia del termobloque cortada', grp: 'capheat',
      diag: 'Agua fría: fusible térmico o termobloque. El fusible cuesta céntimos; mide antes de cambiar lo caro.',
      lines: ['No calienta nada. La luz se queda parpadeando una hora, como pensándoselo.', 'Tiene ocho años y nunca le he quitado la cal. Ahora el agua sale fría y con tropezones blancos.', 'Mi nieto dice que tire la cafetera y compre otra. Pero es que a mí me gusta el café de esta.'] }
  );

  HV.add('capsule', function (c) {
    c.save(); c.scale(1.12, 1.12);
    const V = HV.view(c, 0.62, 0.5), body = HV.rrp(c, -46, -70, 92, 118, 14), red = ['#3d0f11', '#b93237'];
    V.shadow(HV.rrp(c, -50, -128, 100, 240, 16), 20);
    // depósito translúcido, detrás
    const tank = HV.rrp(c, -40, -124, 80, 50, 12);
    V.solid(0, 8, tank, '#101113', '#2c2e33');
    c.save(); c.globalAlpha = 0.5; V.solid(8, 70, tank, '#2e6aa8', '#6fb1e6'); c.restore();
    c.save(); c.globalAlpha = 0.28; V.solid(70, 124, tank, '#b9d2e4', '#e6f0f7'); c.restore();
    V.solid(124, 131, HV.rrp(c, -43, -127, 86, 56, 13), '#141518', '#3a3d44', HV.fill(c, '#454952'));
    // columna
    V.solid(0, 150, body, red[0], red[1], () => { c.fillStyle = A.lg(c, -46, -70, 46, 48, [[0, '#cf4a4f'], [1, '#a82a2e']]); c.fill(); c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 1.2; c.stroke(); });
    V.right(46, () => { c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(-40, -150, 96, 150); c.fillStyle = 'rgba(0,0,0,.3)'; for (let i = 0; i < 5; i++) { A.rr(c, 26, -44 + i * 8, 26, 3.5, 1.5); c.fill(); } });
    // bandeja y taza
    const tray = HV.rrp(c, -44, 46, 88, 66, 10);
    V.solid(0, 10, tray, '#0b0c0e', '#2c2e33', () => { c.fillStyle = '#c9cdd3'; c.fill(); c.fillStyle = 'rgba(0,0,0,.5)'; for (let i = 0; i < 6; i++) { A.rr(c, -34, 56 + i * 9, 68, 4, 2); c.fill(); } });
    V.solid(10, 34, HV.circ(c, 0, 80, 14), '#b9b9b3', '#ffffff', () => { c.fillStyle = '#fff'; c.fill(); A.circle(c, 0, 80, 11); c.fillStyle = '#5a3216'; c.fill(); A.circle(c, 0, 80, 6); c.fillStyle = '#b98850'; c.fill(); });
    // boquilla y cabezal en voladizo
    V.solid(84, 98, HV.circ(c, 0, 80, 7), '#0c0d0f', '#34373d');
    const head = HV.rrp(c, -40, 30, 80, 76, 16);
    V.solid(98, 150, head, red[0], red[1], () => { c.fillStyle = A.lg(c, -40, 30, 40, 106, [[0, '#cf4a4f'], [1, '#a82a2e']]); c.fill(); c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 1.2; c.stroke(); });
    V.top(150, () => {
      c.fillStyle = '#101113'; A.rr(c, -16, 58, 32, 26, 5); c.fill();
      c.fillStyle = '#eef2f0'; A.circle(c, -22, -40, 9); c.fill(); c.strokeStyle = '#8a8f97'; c.lineWidth = 2.5; A.circle(c, -22, -40, 9); c.stroke();
      c.fillStyle = '#5aff8c'; A.circle(c, 22, -40, 3); c.fill();
    });
    // palanca cromada
    V.solid(150, 157, HV.rrp(c, -9, -24, 18, 70, 8), '#6a6f77', '#e6e8ec', HV.fill(c, '#f4f5f7'));
    V.solid(157, 161, HV.rrp(c, -22, 34, 44, 14, 6), '#6a6f77', '#e6e8ec', HV.fill(c, '#f4f5f7'));
    V.front(106, () => { A.text(c, 'CORTADITO', 0, -124, 9, 'rgba(255,255,255,.55)', 'center', '800'); });
    c.restore();
  });

  MAN.DEV.capsule = 'Por dentro es sencilla: una bomba empuja el agua del depósito, un bloque de aluminio (el termobloque) la calienta al vuelo y sale a presión por la cápsula. Lleva tornillos de seguridad para que nadie la abra en casa.';
  Object.assign(MAN.PART, {
    'capsule:pcb': 'La placa de control: enciende la bomba y la resistencia cuando pulsas el botón, y corta cuando el café está hecho.',
    'capsule:brew': 'La cámara donde se pincha la cápsula y sale el café. No se desmonta: si se atasca de posos secos, se limpia en su sitio.',
    'capsule:btn': 'El pulsador que hay detrás del botón luminoso. Es una pieza pequeña y barata que recibe miles de pulsaciones.',
    'capsule:btnPlug': 'Los dos cables que llevan la orden del botón a la placa.',
    'capsule:thermo': 'El termobloque: un bloque de aluminio con una resistencia dentro. El agua lo recorre por un serpentín y sale caliente en segundos.',
    'capsule:thPlug': 'Los cables que dan corriente a la resistencia del termobloque.',
    'capsule:fuse': 'Un seguro contra incendios: si el termobloque se pasa de temperatura, se funde y corta la corriente. Solo sirve una vez; luego hay que cambiarlo.',
    'capsule:pump': 'La bomba: un pistón que vibra y empuja el agua a 15 bares. Si trabaja sin agua, se recalienta y se quema su bobina.',
    'capsule:pumpPlug': 'Los cables que dan corriente a la bomba.',
    'capsule:panel': 'El panel lateral de la carcasa. Lo sujetan cuatro tornillos de seguridad: sin la punta adecuada no se abre.'
  });
  Object.assign(MAN.FAULT, {
    'cap-clog': { why: 'Los posos de café y los restos de cápsula se secan sobre la placa perforada y taponan los agujeros. La bomba empuja, pero el agua no encuentra salida.', see: 'la placa perforada del grupo está cubierta de una costra marrón de posos' },
    'cap-pump': { why: 'La bomba se enfría con el agua que mueve. Sin agua en el depósito trabaja en seco, se recalienta y se quema el hilo de su bobina.', see: 'la bobina de la bomba está ennegrecida y huele a quemado' },
    'cap-btn': { why: 'El pulsador es un botón diminuto con una lámina que hace «clic». De tanto apretar fuerte, la lámina se parte y ya no hace contacto.', see: 'el pulsador está partido y hundido' },
    'cap-fuse': { why: 'El fusible térmico saltó por un sobrecalentamiento (cal, o la cafetera encendida sin agua). Al abrirse deja sin corriente a la resistencia: bombea, pero no calienta.', sure: 'Mide también el termobloque: si marca bien, el culpable es el fusible.' },
    'cap-thermo': { why: 'La resistencia que hay dentro del termobloque se ha cortado, casi siempre por años de cal. No tiene arreglo: se cambia el bloque entero.', sure: 'Mide también el fusible térmico: cuesta céntimos y da el mismo síntoma.' }
  });

  /* =====================================================================
     16 · AURICULARES DE DIADEMA (tumbados, con las almohadillas hacia arriba)
     ===================================================================== */
  const HX = 372, HYL = 236, HYR = 644, HPAD = 196, HIN = 128, HCAV = 118;
  const hband = (c) => { c.beginPath(); c.moveTo(250, 112); c.bezierCurveTo(96, 112, 46, 300, 46, 440); c.bezierCurveTo(46, 580, 96, 768, 250, 768); };
  function hdriver(c, x, y, r, torn) {
    A.metal(c, x - r, y - r, r * 2, r * 2, r, { color: '#8f959d', blur: 6 });
    c.fillStyle = A.rg(c, x, y, r * 0.1, r * 0.86, [[0, '#454952'], [0.5, '#24262b'], [1, '#0f1013']], x - r * 0.2, y - r * 0.25); A.circle(c, x, y, r * 0.86); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.10)'; c.lineWidth = 1.2; [0.72, 0.58].forEach((k) => { A.circle(c, x, y, r * k); c.stroke(); });
    c.fillStyle = A.rg(c, x, y, 1, r * 0.36, [[0, '#8d929b'], [1, '#2c2e34']], x - r * 0.1, y - r * 0.12); A.circle(c, x, y, r * 0.36); c.fill();
    c.fillStyle = 'rgba(0,0,0,.55)'; for (let i = 0; i < 10; i++) { const a = (i * TAU) / 10 + 0.3; A.circle(c, x + Math.cos(a) * r * 0.93, y + Math.sin(a) * r * 0.93, r * 0.035); c.fill(); }
    if (torn) { A.crack(c, x + r * 0.15, y - r * 0.15, r * 0.9, 7); A.crack(c, x - r * 0.2, y + r * 0.3, r * 0.55, 3); c.fillStyle = 'rgba(0,0,0,.6)'; c.beginPath(); c.ellipse(x + r * 0.3, y + r * 0.05, r * 0.2, r * 0.07, 0.7, 0, TAU); c.fill(); }
  }
  function earpad(c, cy, worn, seed) {
    c.save(); A.shadow(c, 14, 6);
    c.beginPath(); c.arc(HX, cy, HPAD, 0, TAU); c.arc(HX, cy, HIN, 0, TAU, true);
    c.fillStyle = A.rg(c, HX, cy, HIN, HPAD, [[0, '#131416'], [0.22, '#33363c'], [0.62, '#2b2d33'], [1, '#121315']]); c.fill(); c.restore();
    c.strokeStyle = 'rgba(255,255,255,.09)'; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); c.arc(HX, cy, 166, -2.5, -1.0); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.05)'; c.lineWidth = 10; c.beginPath(); c.arc(HX, cy, 160, 0.6, 1.5); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = 1.2; c.setLineDash([5, 4]); A.circle(c, HX, cy, HPAD - 9); c.stroke(); c.setLineDash([]);
    c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 3; A.circle(c, HX, cy, HIN + 1.5); c.stroke();
    c.strokeStyle = 'rgba(0,0,0,.22)'; c.lineWidth = 1.5; for (let i = 0; i < 28; i++) { const a = (i * TAU) / 28 + 0.1; c.beginPath(); c.moveTo(HX + Math.cos(a) * (HIN + 4), cy + Math.sin(a) * (HIN + 4)); c.lineTo(HX + Math.cos(a + 0.03) * (HIN + 20), cy + Math.sin(a + 0.03) * (HIN + 20)); c.stroke(); }
    if (worn) { // polipiel pelada: asoma la tela y la espuma
      const rnd = G.rng(seed);
      for (let i = 0; i < 11; i++) {
        const a = rnd() * TAU, d = HIN + 16 + rnd() * 40, x = HX + Math.cos(a) * d, y = cy + Math.sin(a) * d, r = 9 + rnd() * 17;
        c.save(); c.translate(x, y); c.rotate(a + 1.57);
        c.fillStyle = '#8d7a5e'; c.beginPath(); c.moveTo(-r, 0); c.quadraticCurveTo(-r * 0.6, -r * 0.7, 0, -r * 0.5); c.quadraticCurveTo(r * 0.9, -r * 0.8, r, 0); c.quadraticCurveTo(r * 0.5, r * 0.6, -r * 0.2, r * 0.45); c.closePath(); c.fill();
        c.fillStyle = '#c9b48f'; c.beginPath(); c.ellipse(0, 0, r * 0.55, r * 0.28, 0.3, 0, TAU); c.fill();
        c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 1; c.stroke(); c.restore();
      }
      for (let i = 0; i < 30; i++) { const a = rnd() * TAU, d = HIN + 6 + rnd() * 60; c.fillStyle = 'rgba(20,20,22,.9)'; c.fillRect(HX + Math.cos(a) * d, cy + Math.sin(a) * d, 2 + rnd() * 4, 1.5 + rnd() * 2.5); }
    }
  }
  function cloth(c, cy, letter) {
    c.save(); A.shadow(c, 6, 3); c.fillStyle = A.rg(c, HX, cy, 10, 126, [[0, '#2a2c31'], [1, '#17181b']], HX - 30, cy - 40); A.circle(c, HX, cy, 126); c.fill(); c.restore();
    c.save(); A.circle(c, HX, cy, 124); c.clip(); c.fillStyle = 'rgba(0,0,0,.38)';
    for (let y = -124; y < 126; y += 7) for (let x = -124 + ((y / 7) & 1) * 3.5; x < 126; x += 7) c.fillRect(HX + x, cy + y, 2.6, 2.6);
    c.restore();
    c.strokeStyle = 'rgba(255,255,255,.10)'; c.lineWidth = 2; A.circle(c, HX, cy, 124); c.stroke();
    A.text(c, letter, HX, cy + 6, 96, 'rgba(255,255,255,.13)', 'center', '800');
  }
  const cavity = (cy) => (c) => {
    c.fillStyle = A.rg(c, HX, cy, 20, 127, [[0, '#17181b'], [1, '#0a0b0c']]); A.circle(c, HX, cy, 127); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.06)'; c.lineWidth = 2; A.circle(c, HX, cy, 120); c.stroke();
    // cable que llega por la diadema
    A.wire(c, [[250, cy - 30], [272, cy - 46], [296, cy - 30]], '#2a2c31', 6);
  };
  const plateScrews = (side, cy) => [-90, 30, 150].map((deg, i) => { const a = (deg * Math.PI) / 180; return S('h' + side + (i + 1), HX + Math.cos(a) * 106, cy + Math.sin(a) * 106, 8, 'ph', 'plate' + side); });
  def({
    id: 'headset', name: 'Auriculares de diadema', w: 600, h: 880,
    base(c) {
      // diadema acolchada
      c.save(); A.shadow(c, 14, 6); c.lineCap = 'round'; c.strokeStyle = '#17181b'; c.lineWidth = 50; hband(c); c.stroke(); c.restore();
      c.strokeStyle = A.lg(c, 20, 0, 120, 0, [[0, '#3a3d44'], [1, '#24262b']]); c.lineWidth = 40; c.lineCap = 'round'; hband(c); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = 1.2; c.setLineDash([6, 5]); c.save(); c.translate(15, 0); c.scale(0.955, 1); hband(c); c.restore(); c.stroke(); c.setLineDash([]);
      c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 9; c.beginPath(); c.moveTo(58, 330); c.bezierCurveTo(52, 400, 52, 480, 58, 550); c.stroke();
      c.save(); c.translate(64, 440); c.rotate(-Math.PI / 2); A.text(c, 'AURA', 0, 0, 20, 'rgba(255,255,255,.22)', 'center', '800'); c.restore();
      // correderas metálicas hacia cada copa
      [[112, 1], [768, -1]].forEach((e) => {
        c.save(); A.shadow(c, 5, 2); c.strokeStyle = A.lg(c, 0, e[0] - 14, 0, e[0] + 22, [[0, '#dfe2e6'], [0.45, '#9399a1'], [1, '#565b63']]); c.lineWidth = 20; c.lineCap = 'butt';
        c.beginPath(); c.moveTo(178, e[0] + 10 * e[1]); c.quadraticCurveTo(214, e[0], 262, e[0]); c.stroke(); c.restore();
        c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 1.5; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(206 + i * 9, e[0] - 7 + (i < 2 ? (2 - i) * 2 * e[1] : 0)); c.lineTo(206 + i * 9, e[0] + 7 + (i < 2 ? (2 - i) * 2 * e[1] : 0)); c.stroke(); }
      });
      // copas: carcasa y botonera de la izquierda
      c.save(); A.shadow(c, 6, 3); c.fillStyle = '#2b2e34'; A.rr(c, 548, 180, 40, 126, 14); c.fill(); c.restore();
      [[206, '+'], [236, '⏻'], [266, '−']].forEach((b) => { c.fillStyle = '#454952'; A.rr(c, 572, b[0] - 10, 12, 20, 4); c.fill(); });
      c.fillStyle = '#0a0b0c'; A.circle(c, 578, 290, 3); c.fill();
      [HYL, HYR].forEach((cy) => {
        c.save(); A.shadow(c, 20, 8); c.fillStyle = A.rg(c, HX, cy, 100, 202, [[0, '#2f3238'], [1, '#17181b']]); A.circle(c, HX, cy, 201); c.fill(); c.restore();
        c.strokeStyle = 'rgba(255,255,255,.10)'; c.lineWidth = 2; A.circle(c, HX, cy, 200); c.stroke();
      });
    },
    powered(c, env) {
      A.glow(c, 578, 290, 12, 'rgba(90,170,255,.9)');
      [['plateL', HYL], ['plateR', HYR]].forEach((p) => { if (!env.on(p[0])) return; c.strokeStyle = 'rgba(120,200,255,.22)'; c.lineWidth = 3; [44, 70, 96].forEach((r) => { A.circle(c, HX, p[1], r); c.stroke(); }); });
    },
    parts: [
      { id: 'padL', name: 'Almohadilla izquierda', kind: 'module', shape: { cx: HX, cy: HYL, r: HPAD }, z: 3, tool: ['hand'], price: 4, defectLevel: 0, draw(c, st) { earpad(c, HYL, st.faulty, 12); } },
      { id: 'padR', name: 'Almohadilla derecha', kind: 'module', shape: { cx: HX, cy: HYR, r: HPAD }, z: 3, tool: ['hand'], price: 4, defectLevel: 0, draw(c, st) { earpad(c, HYR, st.faulty, 29); } },
      { id: 'cupL', name: 'Copa izquierda', kind: 'board', fixed: true, shape: { cx: HX, cy: HYL, r: 127 }, z: 4, under: ['plateL'], draw: cavity(HYL) },
      { id: 'cupR', name: 'Copa derecha', kind: 'board', fixed: true, shape: { cx: HX, cy: HYR, r: 127 }, z: 4, under: ['plateR'],
        draw(c) { cavity(HYR)(c); c.fillStyle = A.lg(c, 264, 0, 314, 0, [[0, '#17613a'], [1, '#0d4426']]); A.rr(c, 264, HYR - 46, 50, 72, 5); c.fill(); A.silk(c, 'J2', 302, HYR + 18, 6); } },
      {
        id: 'pcb', name: 'Placa Bluetooth', kind: 'board', fixed: true, shape: { x: 300, y: 270, w: 144, h: 60 }, z: 6, under: ['plateL'],
        draw(c) {
          c.save(); A.circle(c, HX, HYL, HCAV); c.clip();
          A.pcb(c, 'headset', 284, 264, 176, 96, { color: 'black', r: 8 });
          c.restore();
          A.ic(c, 398, 270, 30, 30, { label: 'BT' });
          A.smdRow(c, 340, 274, 3, 15, 0, 10, 7, ['c', 'r', 'c']); A.smdRow(c, 432, 306, 1, 0, 0, 9, 12, ['c']);
          c.fillStyle = '#c9cdd3'; A.circle(c, 326, 318, 5); c.fill(); c.fillStyle = '#111'; A.circle(c, 326, 318, 2); c.fill();
          A.silk(c, 'MIC', 326, 331, 6); A.silk(c, 'AURA BT‑5', 372, 290, 6);
        }
      },
      {
        id: 'drvL', name: 'Altavoz izquierdo', kind: 'module', shape: { cx: HX, cy: 204, r: 54 }, z: 20, under: ['plateL'], tool: ['hand', 'tweezers'], price: 6, defectLevel: 0,
        meter: { label: 'Altavoz izquierdo (bobina)', ok: '32 Ω — bien', bad: 'OL — bobina cortada' },
        draw(c, st) { hdriver(c, HX, 204, 54, st.faulty); }
      },
      plug({ id: 'drvLPlug', name: 'Cable del altavoz izquierdo', x: 296, y: 272, w: 34, h: 18, of: 'drvL', host: 'pcb', under: ['plateL'], from: [336, 244], rest: [292, 240], bend: [-6, 0], colors: ['#d22', '#111'], z: 24 }),
      {
        id: 'usb', name: 'Puerto de carga USB‑C', kind: 'module', shape: { x: 350, y: 322, w: 44, h: 30 }, z: 15, under: ['plateL'], tool: ['tweezers', 'hand'], price: 1.5, defectLevel: 9,
        pads: [{ x: 338, y: 314, r: 8 }, { x: 406, y: 314, r: 8 }, { x: 372, y: 302, r: 8 }], heat: 'iron',
        meter: { label: 'Puerto de carga', ok: '5.0 V ⎓ — entra corriente', bad: '0.0 V ⎓ — pin partido' },
        draw(c) { A.usbc(c, 350, 322, 44, 30); }
      },
      {
        id: 'drvR', name: 'Altavoz derecho', kind: 'module', shape: { cx: HX, cy: 612, r: 54 }, z: 20, under: ['plateR'], tool: ['hand', 'tweezers'], price: 6, defectLevel: 0,
        meter: { label: 'Altavoz derecho (bobina)', ok: '32 Ω — bien', bad: 'OL — bobina cortada' },
        draw(c, st) { hdriver(c, HX, 612, 54, st.faulty); }
      },
      plug({ id: 'drvRPlug', name: 'Cable del altavoz derecho', x: 272, y: 606, w: 34, h: 18, of: 'drvR', under: ['plateR'], from: [322, 598], rest: [300, 578], bend: [0, -6], colors: ['#d22', '#111'], z: 24 }),
      {
        id: 'battery', name: 'Batería', kind: 'module', shape: { x: 314, y: 680, w: 116, h: 52 }, z: 20, under: ['plateR'], tool: ['spudger'], price: 7, defectLevel: 0,
        meter: { label: 'Batería (600 mAh)', ok: '3.9 V ⎓', bad: '2.1 V ⎓ — agotada' },
        draw(c, st) { A.battery(c, 314, 680, 116, 52, { label: 'Li‑Po 3.7V', cap: '600 mAh', tape: false, swollen: st.faulty }); }
      },
      plug({ id: 'batPlug', name: 'Conector de batería', x: 272, y: 638, w: 34, h: 18, of: 'battery', under: ['plateR'], from: [320, 692], rest: [296, 690], bend: [-8, 0], colors: ['#d22', '#111'], z: 24 }),
      { id: 'plateL', name: 'Tapa del altavoz izquierdo', kind: 'cover', shape: { cx: HX, cy: HYL, r: 126 }, z: 50, tool: ['hand', 'spudger'], draw(c) { cloth(c, HYL, 'L'); } },
      { id: 'plateR', name: 'Tapa del altavoz derecho', kind: 'cover', shape: { cx: HX, cy: HYR, r: 126 }, z: 50, tool: ['hand', 'spudger'], draw(c) { cloth(c, HYR, 'R'); } }
    ].concat(plateScrews('L', HYL), plateScrews('R', HYR))
  });

  G.faults.push(
    { id: 'hs-pads', dev: 'headset', part: ['padL', 'padR'], tools: [], price: 12, tier: 1, sym: 'Las almohadillas se deshacen', cause: 'Almohadilla pelada',
      diag: 'La polipiel se pela con el sudor y los años. Las almohadillas salen con la mano: se cambia la que esté rota.',
      lines: ['Cada vez que me los quito tengo las orejas llenas de trocitos negros. Parezco un deshollinador.', 'Suenan de maravilla, pero la almohadilla se está pelando y me deja la cara como si hubiera comido regaliz.', 'Mi hermana dice que doy asco con los cascos así. El sonido va perfecto, que conste.'] },
    { id: 'hs-battery', dev: 'headset', part: 'battery', tools: ['ph', 'spudger'], price: 26, tier: 2, sym: 'No aguantan ni un trayecto de metro', cause: 'Batería agotada', grp: 'hschg',
      diag: 'Duran poco o no encienden: batería o puerto de carga. La batería está en la copa derecha.',
      lines: ['Los cargo toda la noche y se apagan antes de llegar al trabajo. Y vivo a cuatro paradas.', 'Antes duraban una semana. Ahora dicen «battery low» a los diez minutos y se mueren.', 'Solo funcionan enchufados. Unos inalámbricos con cable: el invento del siglo.'] },
    { id: 'hs-driver', dev: 'headset', part: ['drvL', 'drvR'], tools: ['ph'], price: 24, tier: 2, sym: 'Solo suena un lado', cause: 'Altavoz roto',
      diag: 'Un lado mudo o que suena a lata: su altavoz. Mira la membrana de los dos.',
      lines: ['Solo oigo por un lado. De las canciones me pierdo media banda.', 'Un lado suena a lata, como una radio vieja, sobre todo con los graves.', 'Me los puse a todo volumen para no oír la obra del vecino y uno hizo «crrrc». Ahora de ese lado no sale nada.'] },
    { id: 'hs-sweat', dev: 'headset', part: 'pcb', fix: 'clean', tools: ['ph', 'brush'], price: 18, tier: 2, sym: 'Los botones hacen lo que quieren', cause: 'Sudor seco en la placa (limpiar)',
      diag: 'Botones que se pulsan solos tras usarlos sudando: suciedad en la placa de la copa izquierda.',
      lines: ['Los uso para correr y ahora el volumen sube solo hasta dejarme sordo.', 'Se saltan canciones solos y a veces llaman al último contacto. Ya he llamado tres veces a mi jefa.', 'Voy al gimnasio con ellos. Desde hace un mes, los botones van cuando quieren y se apagan solos.'] },
    { id: 'hs-usb', dev: 'headset', part: 'usb', tools: ['ph', 'iron', 'multimeter'], price: 38, tier: 4, sym: 'No cargan con ningún cable', cause: 'Puerto de carga roto', grp: 'hschg',
      diag: 'No entra corriente: mide el puerto de carga antes de culpar a la batería.',
      lines: ['He probado cinco cables y dos cargadores. La lucecita ni se inmuta.', 'Me levanté con ellos enchufados, tiré del cable sin querer y desde entonces no cargan.', 'Para que carguen tengo que sujetar el cable hacia arriba con una goma del pelo. Y ya ni así.'] }
  );

  HV.add('headset', function (c) {
    c.save(); c.scale(1.04, 1.04);
    const V = HV.view(c, 0.5, 0.5), RY = 50, RZ = 60, CZ = 62;
    const disc = (k) => () => { c.beginPath(); c.ellipse(0, -CZ, RY * k, RZ * k, 0, 0, TAU); };
    const cup = (x0, x1, lo, hi, k0, k1) => { const n = Math.round(Math.abs(x1 - x0) * 1.5); for (let i = 0; i <= n; i++) { const t = i / n; V.right(x0 + (x1 - x0) * t, () => { disc(k0 + (k1 - k0) * t)(); c.fillStyle = HV.mix(lo, hi, t); c.fill(); }); } };
    V.shadow(HV.rrp(c, -112, -40, 224, 80, 34), 18, 0.55);
    // copa izquierda: se le ve la almohadilla por dentro
    cup(-104, -66, '#0c0d0f', '#34373d', 0.9, 1);
    cup(-66, -48, '#17181b', '#2c2e33', 1, 0.95);
    V.right(-48, () => { disc(0.95)(); c.fillStyle = '#2b2d33'; c.fill(); disc(0.62)(); c.fillStyle = '#0d0e10'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.10)'; c.lineWidth = 1.5; disc(0.9)(); c.stroke(); });
    // diadema: arco acolchado con sus correderas
    const arc = (y, dz) => { const p = []; for (let i = 0; i <= 16; i++) { const a = Math.PI - (Math.PI * i) / 16; p.push([Math.cos(a) * 84, y, 136 + dz + Math.sin(a) * 112]); } return p; };
    V.line([[-84, 0, 108], [-84, 0, 150]], '#70757d', 9); V.line([[-84, 0, 108], [-84, 0, 150]], '#d5d8dd', 4);
    for (let y = -15; y <= 15; y += 1.5) V.line(arc(y, 0), HV.mix('#101114', '#3c4047', (y + 15) / 30), 9);
    V.line(arc(15, 3), 'rgba(255,255,255,.14)', 2);
    V.line([[84, 0, 108], [84, 0, 150]], '#70757d', 9); V.line([[84, 0, 108], [84, 0, 150]], '#e3e5e9', 4);
    // copa derecha: carcasa exterior con su aro
    cup(48, 66, '#17181b', '#2c2e33', 0.95, 1);
    cup(66, 104, '#1b1c20', '#3c4047', 1, 0.9);
    V.right(104, () => {
      disc(0.9)(); c.fillStyle = A.lg(c, -50, -120, 50, 0, [[0, '#4a4e57'], [1, '#26282d']]); c.fill();
      c.strokeStyle = '#a9aeb6'; c.lineWidth = 2.5; disc(0.66)(); c.stroke();
      A.text(c, 'AURA', 0, -CZ, 13, 'rgba(255,255,255,.55)', 'center', '800');
      c.fillStyle = '#58b0ff'; A.circle(c, -30, -22, 2.2); c.fill();
    });
    c.restore();
  });

  MAN.DEV.headset = 'Dos altavoces pequeños unidos por una diadema. En una copa van la placa Bluetooth y el puerto de carga; en la otra, la batería. Las almohadillas salen con la mano y debajo están los tornillos.';
  Object.assign(MAN.PART, {
    'headset:padL': 'La almohadilla: espuma forrada de polipiel. Con el sudor y los años la polipiel se pela a trocitos. Sale tirando con la mano.',
    'headset:padR': 'La almohadilla: espuma forrada de polipiel. Con el sudor y los años la polipiel se pela a trocitos. Sale tirando con la mano.',
    'headset:cupL': 'El hueco de la copa izquierda: dentro van el altavoz, la placa Bluetooth y el puerto de carga.',
    'headset:cupR': 'El hueco de la copa derecha: dentro van el altavoz y la batería.',
    'headset:pcb': 'La placa que recibe la música por Bluetooth y lee los botones. Está pegada a la oreja: le llega todo el sudor.',
    'headset:drvL': 'El altavoz de ese lado: una membrana finísima que vibra. Con el volumen a tope se raja o se corta su bobina, y ese lado calla o suena a lata.',
    'headset:drvR': 'El altavoz de ese lado: una membrana finísima que vibra. Con el volumen a tope se raja o se corta su bobina, y ese lado calla o suena a lata.',
    'headset:drvLPlug': 'Los dos cables que llevan el sonido a ese altavoz.',
    'headset:drvRPlug': 'Los dos cables que llevan el sonido a ese altavoz.',
    'headset:usb': 'El conector por donde cargan. Va soldado a la placa: un tirón con el cable puesto le parte un pin por dentro.',
    'headset:plateL': 'La tapa de tela que protege el altavoz. La sujetan tres tornillos.',
    'headset:plateR': 'La tapa de tela que protege el altavoz. La sujetan tres tornillos.'
  });
  Object.assign(MAN.FAULT, {
    'hs-pads': { why: 'La polipiel es una capa fina de plástico sobre tela. El sudor y el roce la resecan hasta que se cuartea y se desprende. No afecta al sonido, pero mancha y molesta.', see: 'la almohadilla está pelada: se ve la tela marrón de debajo' },
    'hs-battery': { why: 'La batería ha perdido capacidad con las cargas y se ha hinchado. Ya no guarda energía: los auriculares solo aguantan unos minutos.', see: 'la batería está hinchada, como un cojín' },
    'hs-driver': { why: 'La membrana del altavoz es más fina que un papel. Un pico de volumen la ha rajado: de ese lado ya no sale sonido, o sale distorsionado.', see: 'la membrana de uno de los altavoces está rajada' },
    'hs-sweat': { why: 'El sudor lleva sal. Al secarse sobre la placa deja una costra que conduce un poco la electricidad: para la placa es como si alguien pulsara los botones.', see: 'la placa está cubierta de una costra de sudor seco y pelusa' },
    'hs-usb': { why: 'Un tirón con el cable puesto ha partido un pin del conector. Por fuera parece sano, pero la corriente del cargador no llega a la batería.' }
  });
  MAN.TITLE['hs-pads'] = 'Almohadillas peladas';

})();
