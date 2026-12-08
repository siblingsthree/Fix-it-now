// Genera los iconos de la app con el propio motor de dibujo: node tools/make-icons.js
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('file://' + path.join(root, 'index.html'));
  for (const size of [180, 192, 512, 1024]) {
    const url = await page.evaluate((n) => {
      const A = window.G.art, cv = document.createElement('canvas'); cv.width = cv.height = n;
      const c = cv.getContext('2d'); c.scale(n / 512, n / 512);
      c.fillStyle = '#14161a'; c.fillRect(0, 0, 512, 512);
      A.pcb(c, 'icon', 36, 36, 440, 440, { color: 'green', r: 70, traces: 60, buses: 6 });
      A.ic(c, 176, 176, 160, 160, { label: 'FIX', sub: 'IT NOW', n: 9, m: 9 });
      [[96, 96], [416, 96], [96, 416], [416, 416]].forEach((p) => A.screw(c, p[0], p[1], 30, 'ph', 0.5));
      c.save(); c.translate(256, 256); c.scale(5.2, 5.2); c.translate(-32, -32); c.globalAlpha = 0.96; A.toolIcon(c, 'ph'); c.restore();
      return cv.toDataURL('image/png');
    }, size);
    fs.writeFileSync(path.join(root, 'icons', 'icon-' + size + '.png'), Buffer.from(url.split(',')[1], 'base64'));
  }
  await browser.close(); console.log('iconos generados');
})();
