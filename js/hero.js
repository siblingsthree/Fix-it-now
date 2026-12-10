/* Fix It Now — vistas 3D de los aparatos sobre el mostrador.
   Cada aparato se construye con sólidos en proyección axonométrica: se dibuja en planta
   (x a la derecha, y hacia el cliente, z hacia arriba) y se extruye apilando capas. */
(function () {
  'use strict';
  const G = window.G, A = G.art, TAU = Math.PI * 2;
  const rgb = (h) => h[0] === '#' ? [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)] : h.match(/\d+/g).slice(0, 3).map(Number); // admite #rrggbb y rgb(r,g,b)
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return 'rgb(' + x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',') + ')'; };

  function view(c, th, k) {
    const cs = Math.cos(th), sn = Math.sin(th);
    const pr = (x, y, z) => [x * cs - y * sn, (x * sn + y * cs) * k - (z || 0)];
    const V = {
      pr,
      depth: (x, y) => x * sn + y * cs,
      // dibuja fn en el plano que pasa por o con ejes u, v (vectores 3D)
      plane(o, u, v, fn) {
        const O = pr(o[0], o[1], o[2]), U = pr(u[0], u[1], u[2]), W = pr(v[0], v[1], v[2]);
        c.save(); c.transform(U[0], U[1], W[0], W[1], O[0], O[1]); fn(); c.restore();
      },
      top(z, fn) { V.plane([0, 0, z], [1, 0, 0], [0, 1, 0], fn); },
      front(y, fn) { V.plane([0, y, 0], [1, 0, 0], [0, 0, -1], fn); },  // coordenadas locales: x, y = −altura
      right(x, fn) { V.plane([x, 0, 0], [0, -1, 0], [0, 0, -1], fn); }, // coordenadas locales: −y de planta, y = −altura
      solid(z0, z1, path, lo, hi, top) {
        const n = Math.max(1, Math.round(z1 - z0));
        for (let i = 0; i <= n; i++) V.top(z0 + (z1 - z0) * i / n, () => { path(); c.fillStyle = mix(lo, hi, i / n); c.fill(); });
        if (top) V.top(z1, () => { path(); top(); });
      },
      shadow(path, blur, alpha) {
        V.top(0, () => { c.save(); A.shadow(c, blur || 16, 6, 'rgba(0,0,0,' + (alpha || 0.6) + ')'); path(); c.fillStyle = 'rgba(0,0,0,.45)'; c.fill(); c.restore(); });
      },
      line(pts, col, w) { // curva suave por los puntos
        const q = pts.map((p) => pr(p[0], p[1], p[2])); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(q[0][0], q[0][1]);
        for (let i = 1; i < q.length - 1; i++) c.quadraticCurveTo(q[i][0], q[i][1], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2);
        c.lineTo(q[q.length - 1][0], q[q.length - 1][1]); c.stroke();
      }
    };
    return V;
  }
  const rrp = (c, x, y, w, h, r) => () => A.rr(c, x, y, w, h, r);
  const circ = (c, x, y, r) => () => A.circle(c, x, y, r);
  const fill = (c, col) => () => { c.fillStyle = col; c.fill(); };
  const glare = (c, x, y, w, h) => { // reflejo diagonal sobre un cristal
    c.save(); c.clip(); c.fillStyle = 'rgba(255,255,255,.07)'; c.beginPath(); c.moveTo(x + w * 0.1, y); c.lineTo(x + w * 0.55, y); c.lineTo(x + w * 0.2, y + h); c.lineTo(x - w * 0.25, y + h); c.fill();
    c.fillStyle = 'rgba(255,255,255,.04)'; c.beginPath(); c.moveTo(x + w * 0.7, y); c.lineTo(x + w * 0.85, y); c.lineTo(x + w * 0.5, y + h); c.lineTo(x + w * 0.35, y + h); c.fill(); c.restore();
  };

  const H = {};

  /* ---------- bombilla LED: tumbada, un solo volumen de revolución ----------
     Se dibuja en el sistema del eje (x a lo largo de la bombilla, y el radio) y luego se inclina
     para que descanse sobre el globo y el casquillo. Todas las secciones (junta, anillo, rosca)
     son arcos con la misma curvatura: eso es lo que une las piezas en un único objeto. */
  H.bulb = function (c) {
    const R = 62, SEAM = 24, NECK = 120, CAP0 = 130, CAP1 = 188;
    const rad = (x) => {                                   // radio de la silueta en cada punto del eje
      if (x <= 0) return Math.sqrt(Math.max(0, R * R - x * x));
      if (x <= SEAM) return R - 2.5 * (x / SEAM) * (x / SEAM);
      if (x <= NECK) { const t = (x - SEAM) / (NECK - SEAM); return 59.5 - 26.5 * (0.35 * t + 0.65 * t * t); }
      return 33;
    };
    const ring = (x, r, k) => { c.beginPath(); c.ellipse(x, 0, r * (k || 0.13), r, 0, -Math.PI / 2, Math.PI / 2); };   // sección vista de lado
    const outline = (x0, x1) => {
      c.beginPath(); c.moveTo(x0, -rad(x0));
      for (let x = x0; x <= x1; x += 2) c.lineTo(x, -rad(x));
      c.lineTo(x1, -rad(x1)); c.ellipse(x1, 0, rad(x1) * 0.13, rad(x1), 0, -Math.PI / 2, Math.PI / 2);
      for (let x = x1; x >= x0; x -= 2) c.lineTo(x, rad(x));
      c.lineTo(x0, rad(x0)); c.closePath();
    };
    c.save(); c.scale(1.25, 1.25);
    // sombra en la mesa: una sola mancha, más densa donde apoya
    c.save(); A.shadow(c, 16, 3, 'rgba(0,0,0,.5)'); c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(30, 3, 132, 11, 0, 0, TAU); c.fill(); c.restore();
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(-66, 2, 40, 6, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(112, 3, 30, 4.5, 0, 0, TAU); c.fill();
    c.translate(-70, -62); c.rotate(0.186);

    // --- casquillo E27 (detrás del cuerpo) ---
    c.fillStyle = A.lg(c, 0, -14, 0, 14, [[0, '#4a4c50'], [0.5, '#1d1e20'], [1, '#0a0a0b']]);
    c.beginPath(); c.moveTo(CAP1, -27); c.quadraticCurveTo(CAP1 + 12, -20, CAP1 + 13, -11); c.lineTo(CAP1 + 13, 11); c.quadraticCurveTo(CAP1 + 12, 20, CAP1, 27); c.closePath(); c.fill();
    c.fillStyle = A.lg(c, 0, -10, 0, 10, [[0, '#fbe7a6'], [0.45, '#d9b352'], [1, '#7d5c1b']]); A.rr(c, CAP1 + 11, -10, 10, 20, 4); c.fill();
    const metal = [[0, '#fbfbfc'], [0.18, '#dfe2e6'], [0.42, '#aeb3ba'], [0.7, '#7b8088'], [1, '#43464c']];
    const capPath = () => { c.beginPath(); c.moveTo(CAP0 - 4, -29); c.lineTo(CAP1, -29); c.ellipse(CAP1, 0, 4, 29, 0, -Math.PI / 2, Math.PI / 2); c.lineTo(CAP0 - 4, 29); c.closePath(); };
    c.fillStyle = A.lg(c, 0, -29, 0, 29, metal); capPath(); c.fill();
    c.save(); capPath(); c.clip();
    for (let x = CAP0 + 4; x < CAP1 + 4; x += 10.5) {     // rosca: surcos curvos con su brillo
      c.strokeStyle = 'rgba(0,0,0,.38)'; c.lineWidth = 3; ring(x, 29.5, 0.2); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.3; ring(x + 3.2, 29.5, 0.2); c.stroke();
    }
    c.restore();

    // --- cuerpo y difusor: la misma silueta, sin escalón entre ellos ---
    const shadeAll = () => {                               // luz común: arriba clara, abajo en sombra
      c.fillStyle = A.lg(c, 0, -R, 0, R, [[0, 'rgba(255,255,255,.55)'], [0.3, 'rgba(255,255,255,0)'], [0.62, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.30)']]); c.fillRect(-R - 4, -R - 4, NECK + R + 20, 2 * R + 8);
    };
    c.save(); outline(-R, NECK); c.clip();
    c.fillStyle = '#e4e3de'; c.fillRect(SEAM, -R, NECK - SEAM + 12, 2 * R);                               // cuerpo disipador (blanco mate)
    c.strokeStyle = 'rgba(0,0,0,.10)'; c.lineWidth = 1.5;                                                  // aletas a lo largo del cuerpo
    for (let i = -5; i <= 5; i++) { const f = i / 5.6; c.beginPath(); for (let x = SEAM + 8; x <= NECK - 4; x += 4) { const y = rad(x) * f; if (x === SEAM + 8) c.moveTo(x, y); else c.lineTo(x, y); } c.stroke(); }
    c.fillStyle = A.lg(c, SEAM, 0, SEAM + 16, 0, [[0, 'rgba(0,0,0,.22)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(SEAM, -R, 16, 2 * R);   // el difusor da sombra sobre el cuerpo
    c.fillStyle = '#f7f6f1'; c.beginPath(); c.rect(-R - 4, -R - 4, R + 4 + SEAM, 2 * R + 8); c.ellipse(SEAM, 0, 7.6, 59.5, 0, -Math.PI / 2, Math.PI / 2); c.fill();   // difusor opal
    shadeAll();
    c.fillStyle = A.rg(c, -8, -4, 4, 70, [[0, 'rgba(255,255,255,.55)'], [0.6, 'rgba(255,255,255,0)']], -26, -30); c.fillRect(-R, -R, R + SEAM, 2 * R);   // brillo del globo
    c.fillStyle = A.lg(c, -R, 0, -R * 0.35, 0, [[0, 'rgba(60,55,40,.22)'], [1, 'rgba(60,55,40,0)']]); c.fillRect(-R, -R, R * 0.65, 2 * R);                    // el globo se cierra hacia la punta
    c.restore();
    c.strokeStyle = 'rgba(120,118,108,.55)'; c.lineWidth = 1.6; ring(SEAM, 59.5); c.stroke();                // junta difusor / cuerpo
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1; ring(SEAM - 2, 59.8); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(-26, -33, 15, 7, -0.62, 0, TAU); c.fill();
    A.text(c, 'LED 12W', 78, -4, 8, 'rgba(70,70,70,.75)', 'center', '700');
    // anillo de unión entre el cuerpo y el casquillo
    c.fillStyle = A.lg(c, 0, -34, 0, 34, [[0, '#f2f2ef'], [0.5, '#c9c9c4'], [1, '#7f7f7a']]);
    c.beginPath(); c.moveTo(NECK - 2, -34); c.lineTo(CAP0 - 2, -32); c.ellipse(CAP0 - 2, 0, 4.2, 32, 0, -Math.PI / 2, Math.PI / 2); c.lineTo(NECK - 2, 34); c.ellipse(NECK - 2, 0, 4.4, 34, 0, Math.PI / 2, -Math.PI / 2, true); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 1.2; ring(CAP0 - 2, 32); c.stroke();
    c.restore();
  };

  /* ---------- mando a distancia ---------- */
  H.remote = function (c) {
    const V = view(c, 0.62, 0.5), body = rrp(c, -46, -150, 92, 300, 24);
    V.shadow(body);
    V.solid(0, 18, body, '#0e0f11', '#2b2d32', () => { c.fillStyle = A.lg(c, -46, -150, 46, 150, [[0, '#34373d'], [1, '#1d1f23']]); c.fill(); c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 1.5; c.stroke(); });
    V.solid(18, 21, circ(c, 0, -118, 11), '#7a1512', '#e23b33', fill(c, '#f0584f'));
    V.top(18, () => { c.fillStyle = '#101113'; A.circle(c, 0, -62, 34); c.fill(); });
    V.solid(18, 21, circ(c, 0, -62, 30), '#2b2d32', '#4a4d55', fill(c, '#555962'));
    V.solid(21, 23, circ(c, 0, -62, 12), '#3a3d44', '#7b808a', fill(c, '#8a8f99'));
    for (let r = 0; r < 4; r++) for (let q = 0; q < 3; q++) V.solid(18, 21, rrp(c, -33 + q * 24, -12 + r * 27, 18, 14, 4), '#26282d', '#4a4d55', fill(c, '#5b5f68'));
    ['#d8453a', '#3fae5a', '#e0b73a', '#3b7fd6'].forEach((col, i) => V.solid(18, 20, circ(c, -27 + i * 18, 112, 6), '#222', col, fill(c, col)));
    V.right(46, () => { c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(-126, -18, 252, 18); });
  };

  /* ---------- smartphone ---------- */
  H.phone = function (c) {
    const V = view(c, 0.48, 0.5), body = rrp(c, -74, -152, 148, 304, 28);
    V.shadow(body);
    V.solid(0, 10, body, '#4b4f56', '#d3d7de', () => { c.fillStyle = '#07080a'; c.fill(); c.strokeStyle = '#e6e9ee'; c.lineWidth = 2; c.stroke(); });
    V.top(10, () => {
      A.rr(c, -67, -145, 134, 290, 22); c.fillStyle = A.lg(c, -67, -145, 67, 145, [[0, '#1b1e24'], [1, '#090a0c']]); c.fill();
      A.rr(c, -67, -145, 134, 290, 22); glare(c, -67, -145, 134, 290);
      c.fillStyle = '#000'; A.circle(c, 0, -128, 5.5); c.fill(); c.fillStyle = '#1d2a3d'; A.circle(c, 0, -128, 2.2); c.fill();
    });
    V.right(74, () => { c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(-124, -10, 248, 10); c.fillStyle = '#9ea3ab'; A.rr(c, 30, -8, 46, 6, 2); c.fill(); });
  };

  /* ---------- portátil abierto ---------- */
  H.laptop = function (c) {
    c.save(); c.scale(0.8, 0.8);
    const V = view(c, 0.4, 0.5), base = rrp(c, -170, -112, 340, 224, 14);
    V.shadow(base, 20);
    // tapa con pantalla, inclinada hacia atrás (se dibuja primero: queda detrás del teclado)
    const up = [0, 0.26, -0.966], lid = (off, fn) => V.plane([-170, -112 - off, 10 + off * 0.27], [1, 0, 0], up, fn);
    for (let i = 7; i >= 1; i--) lid(i, () => { A.rr(c, 0, -228, 340, 228, 12); c.fillStyle = mix('#1d1f23', '#4a4e56', 1 - i / 7); c.fill(); });
    lid(0, () => {
      A.rr(c, 0, -228, 340, 228, 12); c.fillStyle = '#131416'; c.fill(); c.strokeStyle = '#5b6068'; c.lineWidth = 2; c.stroke();
      A.rr(c, 11, -217, 318, 200, 5); c.fillStyle = A.lg(c, 0, -217, 320, -17, [[0, '#20252e'], [1, '#07080a']]); c.fill();
      A.rr(c, 11, -217, 318, 200, 5); glare(c, 11, -217, 318, 200);
      c.fillStyle = '#000'; A.circle(c, 170, -222.5, 2.4); c.fill();
    });
    V.solid(0, 10, base, '#191b1e', '#4a4e56', () => { c.fillStyle = A.lg(c, -170, -112, 170, 112, [[0, '#5d626b'], [1, '#3a3d44']]); c.fill(); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1.5; c.stroke(); });
    V.top(10, () => {
      c.fillStyle = '#101113'; A.rr(c, -148, -98, 296, 112, 6); c.fill();
      c.fillStyle = '#26282d'; for (let r = 0; r < 5; r++) for (let q = 0; q < 14; q++) { if (r === 4 && q > 3 && q < 10) continue; A.rr(c, -144 + q * 20.7, -94 + r * 21.4, 17.6, 18, 3); c.fill(); }
      A.rr(c, -61, -8.4, 121, 18, 3); c.fill();
      c.fillStyle = '#4a4e56'; A.rr(c, -58, 30, 116, 66, 7); c.fill(); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1.5; c.stroke();
    });
    V.right(170, () => { c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(-98, -10, 196, 10); c.fillStyle = '#2b2d31'; A.rr(c, 40, -8, 22, 5, 2); c.fill(); A.rr(c, 70, -8, 12, 5, 2); c.fill(); });
    c.restore();
  };

  /* ---------- mando de consola ---------- */
  H.pad = function (c) {
    c.save(); c.scale(1.05, 1.05);
    const V = view(c, 0.3, 0.56);
    const body = () => {
      c.beginPath(); c.moveTo(-72, -62); c.quadraticCurveTo(0, -74, 72, -62);
      c.bezierCurveTo(132, -66, 162, -22, 170, 52); c.bezierCurveTo(175, 108, 122, 116, 101, 62); c.quadraticCurveTo(82, 26, 42, 26);
      c.lineTo(-42, 26); c.quadraticCurveTo(-82, 26, -101, 62); c.bezierCurveTo(-122, 116, -175, 108, -170, 52); c.bezierCurveTo(-162, -22, -132, -66, -72, -62); c.closePath();
    };
    V.shadow(body, 18);
    V.solid(0, 30, body, '#0a0b0e', '#2a2f39', () => { c.fillStyle = A.lg(c, -170, -70, 170, 110, [[0, '#3b414d'], [0.6, '#262a33'], [1, '#1a1d24']]); c.fill(); c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = 1.5; c.stroke(); });
    V.top(30, () => { c.fillStyle = '#12141a'; A.rr(c, -36, -48, 72, 40, 9); c.fill(); c.fillStyle = '#1b6fd6'; A.rr(c, -14, -56, 28, 4, 2); c.fill(); });
    // cruceta
    V.top(30, () => { c.fillStyle = '#0f1014'; A.circle(c, -104, -18, 29); c.fill(); });
    V.solid(30, 34, () => { c.beginPath(); c.rect(-111, -40, 14, 44); c.rect(-126, -25, 44, 14); }, '#15171b', '#3a3e47', fill(c, '#454a54'));
    // botones
    V.top(30, () => { c.fillStyle = '#0f1014'; A.circle(c, 104, -18, 31); c.fill(); });
    [[0, -19], [19, 0], [0, 19], [-19, 0]].forEach((d) => V.solid(30, 34, circ(c, 104 + d[0], -18 + d[1], 8.5), '#3d424c', '#aab0ba', fill(c, '#c3c8d0')));
    // joysticks
    [-50, 50].forEach((x) => {
      V.top(30, () => { c.fillStyle = '#0b0c0f'; A.circle(c, x, 0, 23); c.fill(); });
      V.solid(30, 43, circ(c, x, 0, 10), '#0c0d10', '#23262c');
      V.solid(43, 48, circ(c, x, 0, 18), '#17191d', '#3a3e46', () => { c.fillStyle = '#2a2d34'; c.fill(); c.fillStyle = '#17191d'; A.circle(c, x, 0, 11); c.fill(); });
    });
    c.restore();
  };

  /* ---------- consola portátil ---------- */
  H.handheld = function (c) {
    const V = view(c, 0.26, 0.52), body = rrp(c, -196, -84, 392, 168, 44);
    V.shadow(body, 18);
    V.solid(0, 17, body, '#0b0c0f', '#2c3037', () => { c.fillStyle = A.lg(c, -196, -84, 196, 84, [[0, '#3a3f48'], [1, '#1c1f25']]); c.fill(); c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = 1.5; c.stroke(); });
    V.top(17, () => {
      A.rr(c, -112, -66, 224, 132, 9); c.fillStyle = '#050506'; c.fill();
      A.rr(c, -104, -58, 208, 116, 4); c.fillStyle = A.lg(c, -104, -58, 104, 58, [[0, '#1c2230'], [1, '#08090c']]); c.fill();
      A.rr(c, -104, -58, 208, 116, 4); glare(c, -104, -58, 208, 116);
      c.fillStyle = '#0d0e11'; A.circle(c, -154, -30, 21); c.fill(); A.circle(c, 154, 28, 21); c.fill();
      c.fillStyle = '#e8a54a'; A.rr(c, -176, -74, 44, 4, 2); c.fill(); A.rr(c, 132, -74, 44, 4, 2); c.fill();
    });
    V.solid(17, 20, () => { c.beginPath(); c.rect(-160, 10, 12, 38); c.rect(-173, 23, 38, 12); }, '#15171b', '#3a3e47', fill(c, '#454a54'));
    [[0, -15], [15, 0], [0, 15], [-15, 0]].forEach((d) => V.solid(17, 20, circ(c, 154 + d[0], -30 + d[1], 7), '#3d424c', '#aab0ba', fill(c, '#c3c8d0')));
    [[-154, -30], [154, 28]].forEach((p) => {
      V.solid(17, 27, circ(c, p[0], p[1], 9), '#0c0d10', '#23262c');
      V.solid(27, 31, circ(c, p[0], p[1], 16), '#17191d', '#3a3e46', () => { c.fillStyle = '#2a2d34'; c.fill(); c.fillStyle = '#17191d'; A.circle(c, p[0], p[1], 10); c.fill(); });
    });
  };

  /* ---------- ratón ---------- */
  H.mouse = function (c) {
    c.save(); c.scale(1.35, 1.35);
    const V = view(c, 0.55, 0.56), n = 44, top = 42;
    const prof = (t) => Math.sqrt(Math.max(0, 1 - Math.pow(t * 0.94, 2)));      // radio relativo a la altura t
    const lay = (t) => { const s = prof(t); return () => { c.beginPath(); c.ellipse(0, 10 * t, 56 * s, 96 * s, 0, 0, TAU); }; };
    const zs = (x, y) => { const q = Math.min(1, Math.hypot(x / 56, (y - 6) / 96)); return top * Math.min(1, Math.sqrt(Math.max(0, 1 - q * q)) / 0.94); };
    V.line([[0, -94, 2], [6, -130, 0], [40, -170, 0], [96, -176, 0], [150, -150, 0]], 'rgba(0,0,0,.35)', 9);
    V.line([[0, -94, 3], [6, -130, 1], [40, -170, 1], [96, -176, 1], [150, -150, 1]], '#17181b', 5);
    V.shadow(lay(0), 14);
    for (let i = 0; i <= n; i++) { const t = i / n; V.top(top * t, () => { lay(t)(); c.fillStyle = mix('#0d0e11', '#4c5059', Math.pow(t, 0.8)); c.fill(); }); }
    // brillo de la carcasa
    V.top(top * 0.86, () => { c.fillStyle = A.rg(c, -8, 20, 2, 46, [[0, 'rgba(255,255,255,.28)'], [1, 'rgba(255,255,255,0)']]); c.beginPath(); c.ellipse(-6, 22, 30, 52, 0, 0, TAU); c.fill(); });
    // separación de botones y rueda
    const along = []; for (let y = -86; y <= 6; y += 4) along.push([0, y, zs(0, y) + 0.4]);
    V.line(along, 'rgba(0,0,0,.6)', 1.6);
    const across = []; for (let x = -52; x <= 52; x += 4) across.push([x, 6 - Math.abs(x) * 0.16, zs(x, 6 - Math.abs(x) * 0.16) + 0.4]);
    V.line(across, 'rgba(0,0,0,.5)', 1.4);
    V.plane([0, -46, zs(0, -46) + 1], [1, 0, 0], [0, 1, 0.32], () => {
      c.fillStyle = '#060607'; A.rr(c, -6, -15, 12, 30, 6); c.fill();
      c.fillStyle = A.lg(c, -4, 0, 4, 0, [[0, '#4b4f57'], [0.5, '#a3a9b3'], [1, '#3d4047']]); A.rr(c, -3.6, -12, 7.2, 24, 3.6); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 1; for (let i = -9; i <= 9; i += 3) { c.beginPath(); c.moveTo(-3.6, i); c.lineTo(3.6, i); c.stroke(); }
    });
    c.restore();
  };

  /* ---------- altavoz Bluetooth, de pie ---------- */
  H.speaker = function (c) {
    const V = view(c, 0.34, 0.5), body = rrp(c, -150, -46, 300, 92, 46), hgt = 120;
    V.shadow(body, 20);
    V.solid(0, hgt, body, '#0d1220', '#2a3550', () => { c.fillStyle = A.lg(c, -150, -46, 150, 46, [[0, '#3a4768'], [1, '#222b42']]); c.fill(); c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 1.5; c.stroke(); });
    V.top(hgt, () => {
      [-34, 0, 34].forEach((x) => { c.fillStyle = '#1a2136'; A.circle(c, x, 0, 12); c.fill(); });
      c.strokeStyle = '#cfd6e6'; c.lineWidth = 2.4; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-40, 0); c.lineTo(-28, 0); c.moveTo(28, 0); c.lineTo(40, 0); c.moveTo(34, -6); c.lineTo(34, 6); c.stroke();
      c.fillStyle = '#cfd6e6'; c.beginPath(); c.moveTo(-4, -6); c.lineTo(6, 0); c.lineTo(-4, 6); c.closePath(); c.fill();
    });
    V.front(46, () => {
      A.rr(c, -108, -112, 216, 104, 16); c.fillStyle = '#080b14'; c.fill();
      c.save(); A.rr(c, -108, -112, 216, 104, 16); c.clip(); c.fillStyle = '#2a3654';
      for (let r = 0; r < 12; r++) for (let q = 0; q < 25; q++) { A.circle(c, -104 + q * 8.7 + (r % 2) * 4.35, -107 + r * 8.6, 2.3); c.fill(); }
      c.fillStyle = A.lg(c, -108, 0, 108, 0, [[0, 'rgba(255,255,255,.10)'], [0.35, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,.25)']]); c.fillRect(-108, -112, 216, 104); c.restore();
      c.fillStyle = '#d9dce2'; A.rr(c, -30, -70, 60, 18, 4); c.fill(); A.text(c, 'BOOMIO', 0, -60.5, 10, '#1c2233', 'center', '800');
    });
    // luz de estado y brillo del canto derecho
    const led = V.pr(118, 40, 16); c.fillStyle = '#58d0ff'; A.circle(c, led[0], led[1], 2.6); c.fill();
    const a = V.pr(150, 0, 6), b = V.pr(150, 0, hgt - 6); c.strokeStyle = 'rgba(255,255,255,.10)'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(a[0] - 9, a[1]); c.lineTo(b[0] - 9, b[1]); c.stroke();
  };

  /* ---------- consola de sobremesa ---------- */
  H.console = function (c) {
    c.save(); c.scale(0.86, 0.86);
    const V = view(c, 0.62, 0.5), body = rrp(c, -96, -96, 192, 192, 18), hgt = 176;
    V.shadow(body, 22);
    V.solid(0, 14, body, '#0a0b0d', '#1b1c20');
    V.solid(14, hgt, body, '#a9acb2', '#e2e4e7', () => { c.fillStyle = A.lg(c, -96, -96, 96, 96, [[0, '#f7f8f9'], [1, '#dcdee2']]); c.fill(); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.5; c.stroke(); });
    V.top(hgt, () => {
      c.fillStyle = '#2a2c31'; for (let i = 0; i < 9; i++) { A.rr(c, -70, -74 + i * 12, 140, 5, 2.5); c.fill(); }
      A.text(c, 'NOVA', 0, 59, 22, '#9aa0a8', 'center', '800');
    });
    V.front(96, () => {
      c.fillStyle = '#17181b'; A.rr(c, -66, -138, 132, 18, 5); c.fill(); c.fillStyle = '#050506'; A.rr(c, -60, -132, 120, 6, 3); c.fill();
      c.fillStyle = '#2a2c31'; A.circle(c, -54, -48, 11); c.fill(); c.strokeStyle = '#58d0ff'; c.lineWidth = 2.2; A.circle(c, -54, -48, 7); c.stroke();
      c.fillStyle = '#2a2c31'; A.rr(c, 8, -53, 22, 9, 2); c.fill(); A.rr(c, 40, -53, 22, 9, 2); c.fill();
      A.text(c, 'NOVA CUBE', 0, -96, 11, '#8a9098', 'center', '700');
    });
    V.right(96, () => {
      c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(-78, -hgt, 156, hgt - 14);
      c.fillStyle = '#3a3d43'; for (let i = 0; i < 11; i++) { A.rr(c, -60, -150 + i * 11, 120, 4.5, 2); c.fill(); }
    });
    c.restore();
  };

  /* ---------- placa base ---------- */
  H.mobo = function (c) {
    c.save(); c.scale(0.92, 0.92);
    const V = view(c, 0.5, 0.5), board = rrp(c, -150, -180, 300, 360, 5);
    V.shadow(board, 14);
    V.solid(0, 5, board, '#050506', '#1a1c20', () => { c.fillStyle = A.lg(c, -150, -180, 150, 180, [[0, '#24272c'], [1, '#131417']]); c.fill(); });
    V.top(5, () => {
      c.save(); A.rr(c, -150, -180, 300, 360, 5); c.clip();
      c.strokeStyle = 'rgba(214,180,90,.3)'; c.lineWidth = 1.4;
      for (let i = 0; i < 16; i++) { c.beginPath(); c.moveTo(-140 + i * 9, 170); c.lineTo(-140 + i * 9, 60 + i * 4); c.lineTo(-90 + i * 9, 10 + i * 4); c.stroke(); }
      for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(140, -150 + i * 8); c.lineTo(60 - i * 4, -150 + i * 8); c.lineTo(40 - i * 4, -120 + i * 8); c.stroke(); }
      c.fillStyle = '#d9b64a'; [[-140, -170], [140, -170], [-140, 170], [140, 170], [-140, 0], [140, 0]].forEach((p) => { A.circle(c, p[0], p[1], 5); c.fill(); });
      c.restore();
    });
    const items = [];
    const add = (x, y, fn) => items.push({ d: V.depth(x, y), fn });
    const boxAt = (x, y, w, d, z1, lo, hi, top, r) => add(x + w / 2, y + d / 2, () => V.solid(5, z1, rrp(c, x, y, w, d, r == null ? 2 : r), lo, hi, top || fill(c, hi)));
    boxAt(-148, -178, 64, 96, 44, '#6d727a', '#d0d4da', () => { c.fillStyle = '#c6cad1'; c.fill(); c.fillStyle = '#3a3d43'; c.fillRect(-140, -170, 48, 3); });   // panel trasero
    boxAt(-76, -150, 22, 112, 30, '#1d2024', '#6a7079', () => { c.fillStyle = '#7b818b'; c.fill(); c.fillStyle = '#2b2e33'; for (let i = 0; i < 10; i++) c.fillRect(-74, -146 + i * 11, 18, 5); }); // disipador VRM
    boxAt(-44, -118, 96, 96, 9, '#a39c84', '#ddd6bd', fill(c, '#e3dcc4'), 3);                                                                             // zócalo
    add(4, -70, () => V.solid(9, 13, rrp(c, -30, -104, 68, 68, 5), '#7b8088', '#c9ced6', () => { c.fillStyle = A.lg(c, -30, -104, 38, -36, [[0, '#e2e5ea'], [1, '#aeb3bb']]); c.fill(); }));
    [70, 90].forEach((x) => {                                                                                                                             // memoria RAM
      boxAt(x, -150, 10, 170, 12, '#0c0d0f', '#25272b');
      add(x + 5, -65, () => {
        V.solid(12, 44, rrp(c, x + 3, -146, 4, 162, 1), '#0b3a24', '#1c7a4e', fill(c, '#249a62'));
        V.right(x + 7, () => { c.fillStyle = '#0a0a0c'; for (let i = 0; i < 6; i++) c.fillRect(-12 + i * 26 - 128 + 140, -40, 20, 22); });
      });
    });
    [[-96, -30], [-70, -22], [-44, -8], [60, 40], [-120, 24], [-120, 50]].forEach((p) => add(p[0], p[1], () =>                                            // condensadores
      V.solid(5, 24, circ(c, p[0], p[1], 8), '#101012', '#34343a', () => { c.fillStyle = '#c3c7ce'; c.fill(); c.strokeStyle = '#70747c'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(p[0] - 5, p[1]); c.lineTo(p[0] + 5, p[1]); c.moveTo(p[0], p[1] - 5); c.lineTo(p[0], p[1] + 5); c.stroke(); })));
    boxAt(122, -70, 22, 96, 22, '#b8b299', '#f2ecd6', () => { c.fillStyle = '#f5f0dc'; c.fill(); c.fillStyle = '#8f8a74'; for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) c.fillRect(125 + j * 9, -66 + i * 9, 6, 6); }); // ATX 24
    boxAt(-126, 66, 200, 11, 14, '#0b0c0e', '#2a2c31');                                                                                                   // ranuras PCIe
    boxAt(-126, 112, 200, 11, 14, '#0b0c0e', '#2a2c31');
    boxAt(-126, 90, 70, 9, 12, '#0b0c0e', '#2a2c31');
    boxAt(86, 70, 54, 54, 16, '#1f2226', '#5c626b', () => { c.fillStyle = '#6a7079'; c.fill(); c.fillStyle = '#2b2e33'; for (let i = 0; i < 5; i++) c.fillRect(90, 75 + i * 10, 46, 4); }, 4); // chipset
    add(30, 150, () => V.solid(5, 9, circ(c, 30, 148, 15), '#7b8088', '#c9ced6', () => { c.fillStyle = A.rg(c, 26, 144, 1, 16, [[0, '#f2f4f7'], [1, '#a9aeb6']]); c.fill(); }));          // pila
    items.sort((a, b) => a.d - b.d).forEach((it) => it.fn());
    c.restore();
  };

  // dibuja el aparato con el origen en el centro de su base, sobre el mostrador
  /* ---------- router WiFi ---------- */
  H.router = function (c) {
    const V = view(c, 0.5, 0.5), body = rrp(c, -130, -76, 260, 152, 20), hgt = 34;
    V.shadow(body, 18);
    V.solid(0, hgt, body, '#8f949c', '#e2e4e8', () => { c.fillStyle = A.lg(c, -130, -76, 130, 76, [[0, '#f7f8fa'], [1, '#dcdfe4']]); c.fill(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.5; c.stroke(); });
    V.top(hgt, () => {
      c.fillStyle = 'rgba(0,0,0,.2)'; for (let r = 0; r < 5; r++) for (let q = 0; q < 13; q++) { A.rr(c, -102 + q * 16, -44 + r * 11, 11, 4, 2); c.fill(); }
      A.text(c, 'ONDA', 0, 44, 20, 'rgba(0,0,0,.2)', 'center', '800');
    });
    V.front(76, () => {
      c.fillStyle = '#2a2c31'; A.rr(c, -52, -25, 104, 15, 7.5); c.fill();
      for (let i = 0; i < 5; i++) { c.fillStyle = i === 3 ? '#ffbe46' : '#5aff8c'; A.circle(c, -32 + i * 16, -17.5, 3); c.fill(); }
    });
    V.right(130, () => { c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(-60, -hgt, 120, hgt); });
    [-98, 98].forEach((x) => {
      V.solid(hgt, hgt + 8, circ(c, x, -60, 10), '#33363c', '#5b6068');
      V.solid(hgt + 8, 176, circ(c, x, -60, 6.5), '#101114', '#3c4047', fill(c, '#555a63'));
    });
  };

  /* ---------- reloj inteligente ---------- */
  H.watch = function (c) {
    c.save(); c.scale(1.25, 1.25);
    const V = view(c, 0.62, 0.52), strap = rrp(c, -30, -150, 60, 300, 14), body = rrp(c, -46, -52, 92, 104, 26);
    V.shadow(strap, 10);
    V.solid(0, 5, strap, '#131417', '#33363d', () => { c.fillStyle = A.lg(c, -30, 0, 30, 0, [[0, '#2b2e34'], [0.5, '#474b55'], [1, '#25282d']]); c.fill(); });
    V.top(5, () => { c.fillStyle = 'rgba(0,0,0,.55)'; for (let k = 0; k < 5; k++) { A.rr(c, -5, 78 + k * 13, 10, 5, 2.5); c.fill(); } });
    V.solid(0, 17, body, '#565b63', '#c9cdd3', () => { c.fillStyle = '#060708'; c.fill(); c.strokeStyle = '#e4e7eb'; c.lineWidth = 2; c.stroke(); });
    V.top(17, () => {
      A.rr(c, -40, -46, 80, 92, 21); c.fillStyle = A.lg(c, -40, -46, 40, 46, [[0, '#1b2230'], [1, '#07090c']]); c.fill();
      A.rr(c, -40, -46, 80, 92, 21); glare(c, -40, -46, 80, 92);
      A.text(c, '10:09', 0, -8, 23, '#e9f1ff', 'center', '700'); A.text(c, '♥ 72', 0, 18, 10, '#ff6b6b', 'center', '700');
    });
    V.right(46, () => { c.fillStyle = '#aeb3ba'; A.rr(c, -12, -13, 24, 8, 3); c.fill(); });
    c.restore();
  };

  /* ---------- dron ---------- */
  H.drone = function (c) {
    const V = view(c, 0.6, 0.5), M = [[-108, -108, 0.4], [108, -108, 1.9], [-108, 108, 1.2], [108, 108, 2.6]].sort((a, b) => V.depth(a[0], a[1]) - V.depth(b[0], b[1]));
    V.top(0, () => { c.save(); A.shadow(c, 16, 6, 'rgba(0,0,0,.55)'); c.fillStyle = 'rgba(0,0,0,.4)'; A.rr(c, -44, -54, 88, 108, 24); c.fill(); M.forEach((m) => { A.circle(c, m[0], m[1], 34); c.fill(); }); c.restore(); });
    M.forEach((m) => V.solid(0, 22, circ(c, m[0], m[1], 5), '#0d0e10', '#2b2e34'));
    M.forEach((m) => { V.line([[0, 0, 26], [m[0], m[1], 24]], '#191b1f', 15); V.line([[0, 0, 28], [m[0], m[1], 26]], '#34373e', 9); });
    const motor = (m) => {
      V.solid(22, 38, circ(c, m[0], m[1], 16), '#17181c', '#4a4e56', fill(c, '#5d626b'));
      V.solid(38, 42, circ(c, m[0], m[1], 5.5), '#7a1512', '#e0483c', fill(c, '#f0584f'));
      V.top(42, () => {
        c.fillStyle = 'rgba(20,22,26,.16)'; A.circle(c, m[0], m[1], 56); c.fill();
        c.save(); c.translate(m[0], m[1]); c.rotate(m[2]); c.fillStyle = 'rgba(16,17,20,.9)'; c.beginPath(); c.ellipse(0, 0, 56, 6.5, 0, 0, TAU); c.fill(); c.restore();
      });
    };
    M.slice(0, 2).forEach(motor);
    const body = rrp(c, -40, -52, 80, 104, 24);
    V.solid(16, 46, body, '#8a8f97', '#e6e8ec', () => { c.fillStyle = A.lg(c, -40, -52, 40, 52, [[0, '#fafbfc'], [1, '#dfe2e6']]); c.fill(); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.5; c.stroke(); });
    V.top(46, () => { A.text(c, 'MILANO', 0, 0, 12, 'rgba(0,0,0,.28)', 'center', '800'); c.fillStyle = '#5aff8c'; A.circle(c, -18, -38, 2.6); c.fill(); A.circle(c, 18, -38, 2.6); c.fill(); });
    V.front(52, () => { c.fillStyle = '#1a1c20'; A.rr(c, -20, -42, 40, 22, 8); c.fill(); c.fillStyle = A.rg(c, 0, -31, 1, 8, [[0, '#4a6fa5'], [1, '#0b1018']]); A.circle(c, 0, -31, 8); c.fill(); });
    M.slice(2).forEach(motor);
  };

  /* ---------- producto en venta sobre el mostrador: bote o caja con su etiqueta ---------- */
  A.good = function (c, g) {
    c.save();
    const V = view(c, 0.5, 0.5), col = g.col || '#888888';
    if (g.kind === 'can') {
      const body = circ(c, 0, 0, 30);
      V.shadow(body, 14);
      V.solid(0, 132, body, A.shade(col, -0.4), col);
      V.solid(50, 98, body, '#cfd4db', '#ffffff');
      V.solid(132, 140, circ(c, 0, 0, 22), '#9aa0a9', '#e6e9ee');
      V.solid(140, 154, circ(c, 0, 0, 10), '#8a1f18', '#e0483c', fill(c, '#f0584f'));
      // la etiqueta mira al cliente: se rotula en pantalla, centrada en el cilindro
      A.text(c, 'AIRE', 0, -66, 15, A.shade(col, -0.3), 'center', '800'); A.text(c, 'comprimido', 0, -50, 7, '#333', 'center', '600');
    } else {
      const big = g.cost >= 100, w = big ? 170 : 112, d = big ? 40 : 58, h = big ? 150 : 96, body = rrp(c, -w / 2, -d / 2, w, d, 4);
      V.shadow(body, 16);
      V.solid(0, h, body, A.shade(col, -0.45), A.shade(col, -0.1), () => { c.fillStyle = A.shade(col, 0.2); c.fill(); });
      V.front(d / 2, () => {
        c.fillStyle = A.lg(c, -w / 2, 0, w / 2, 0, [[0, A.shade(col, 0.1)], [1, A.shade(col, -0.18)]]); c.fillRect(-w / 2, -h, w, h);
        c.fillStyle = 'rgba(255,255,255,.93)'; A.rr(c, -w / 2 + 8, -h * 0.66, w - 16, h * 0.4, 4); c.fill();
        const words = g.name.split(' '), lines = ['']; words.forEach((x) => { const i = lines.length - 1; if ((lines[i] + ' ' + x).trim().length > (big ? 20 : 13) && lines[i]) lines.push(x); else lines[i] = (lines[i] + ' ' + x).trim(); });
        lines.slice(0, 2).forEach((ln, i, arr) => A.text(c, ln, 0, -h * 0.46 + (i - (arr.length - 1) / 2) * 13, 10.5, '#1d1f24', 'center', '800'));
        c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(-w / 2 + 8, -h * 0.16, w * 0.5, 4); c.fillRect(-w / 2 + 8, -h * 0.1, w * 0.3, 3);
      });
      V.right(w / 2, () => { c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(-d / 2, -h, d, h); });
    }
    c.restore();
  };

  // los ficheros de aparatos posteriores registran aquí su vista: G.hero.add('id', function (c) { const V = G.hero.view(c, 0.5, 0.5); … })
  G.hero = { add: (id, fn) => { H[id] = fn; }, has: (id) => !!H[id], view, rrp, circ, fill, glare, mix };
  A.hero = function (c, id) { const fn = H[id]; if (!fn) return false; c.save(); fn(c); c.restore(); return true; };
  // miniatura del producto para las listas de la tienda: el mismo dibujo del mostrador, en pequeño
  const goodURLs = {};
  A.goodURL = function (g) {
    if (!goodURLs[g.id]) {
      const cv = document.createElement('canvas'); cv.width = cv.height = 132;
      const k = cv.getContext('2d'); k.translate(66, 118); k.scale(0.72, 0.72); A.good(k, g);
      goodURLs[g.id] = cv.toDataURL('image/png');
    }
    return goodURLs[g.id];
  };
  A.heroBox = { w: 520, h: 400, ox: 260, oy: 290 }; // lienzo de caché y posición del origen
})();
