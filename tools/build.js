// Empaqueta el juego en un único HTML autocontenido (dist/index.html): node tools/build.js
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
let html = read('index.html');
html = html.replace(/<link rel="stylesheet" href="([^"]+)">/, (m, f) => '<style>\n' + read(f) + '</style>');
html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, f) => '<script>\n' + read(f).replace(/<\/script/g, '<\\/script') + '</script>');
const icon = 'data:image/png;base64,' + fs.readFileSync(path.join(root, 'icons/icon-180.png')).toString('base64');
html = html.replace(/<link rel="manifest"[^>]*>\n?/, '').replace(/<link rel="icon"[^>]*>\n?/, '').replace('href="icons/icon-180.png"', 'href="' + icon + '"');
if (process.argv.includes('--native')) { // app de iOS/Android: incrusta el núcleo de Capacitor para poder llamar a los plugins nativos
  const cap = fs.readFileSync(path.join(root, 'node_modules/@capacitor/core/dist/capacitor.js'), 'utf8').replace(/\/\/# sourceMappingURL=.*/, '');
  html = html.replace('<script>', () => '<script>\n' + cap.replace(/<\/script/g, '<\\/script') + '</script>\n<script>');
}
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/index.html'), html);
console.log('dist/index.html', (html.length / 1024).toFixed(0) + ' KB');
