// Repaso previo a subir la app a las tiendas: node tools/preflight.js   (o npm run preflight)
// ✘ = impide publicar · ! = conviene revisarlo · ✔ = bien. Termina con código 1 si queda algún ✘.
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), P = (f) => path.join(root, f);
const has = (f) => fs.existsSync(P(f)), read = (f) => (has(f) ? fs.readFileSync(P(f), 'utf8') : '');
const { TEST_PUB } = require('./release.js');
const rows = []; let bad = 0, warn = 0;
const ok = (m) => rows.push('  ✔ ' + m), no = (m, fix) => { bad++; rows.push('  ✘ ' + m + (fix ? '\n      → ' + fix : '')); }, hm = (m, fix) => { warn++; rows.push('  ! ' + m + (fix ? '\n      → ' + fix : '')); };
const head = (t) => rows.push('\n' + t);
const REL = 'node tools/release.js';

head('Datos legales');
const pages = ['privacy.html', 'support.html', 'delete-account.html'];
const holes = pages.filter((f) => !has(f) || /\[\[(TITULAR|CORREO)\]\]/.test(read(f)));
if (holes.length) no('Falta el titular o el correo de contacto en ' + holes.join(', '), REL + ' --owner "Nombre o empresa" --email contacto@dominio');
else ok('Política de privacidad, ayuda y borrado de cuenta con titular y correo');
const cfg = read('js/config.js'), base = (cfg.match(/apiBase: '([^']+)'/) || [])[1] || '';
if (/^https:\/\//.test(base)) ok('Web pública del juego: ' + base + ' (privacidad en /privacy, ayuda en /support, borrado en /delete-account)'); else no('js/config.js no tiene una dirección https en apiBase');
const worker = read('server/worker.mjs');
if (pages.every((f) => worker.includes(f.replace('.', '\\.')))) ok('El servidor (server/worker.mjs) sirve las tres páginas públicas'); else no('server/worker.mjs no deja pasar las páginas públicas');

head('Anuncios (AdMob)');
const plist = read('ios/App/App/Info.plist'), strings = read('android/app/src/main/res/values/strings.xml');
const ids = {
  'aplicación iOS (Info.plist)': (plist.match(/GADApplicationIdentifier<\/key>\s*<string>([^<]+)/) || [])[1],
  'aplicación Android (strings.xml)': (strings.match(/admob_app_id">([^<]+)/) || [])[1],
  'bloque con recompensa iOS (js/config.js)': (cfg.match(/ios: \{ rewarded: '([^']+)'/) || [])[1],
  'bloque con recompensa Android (js/config.js)': (cfg.match(/android: \{ rewarded: '([^']+)'/) || [])[1],
  'bloque intersticial iOS (js/config.js)': (cfg.match(/ios: \{[^}]*interstitial: '([^']+)'/) || [])[1],
  'bloque intersticial Android (js/config.js)': (cfg.match(/android: \{[^}]*interstitial: '([^']+)'/) || [])[1]
};
const test = Object.keys(ids).filter((k) => !ids[k] || ids[k].includes(TEST_PUB));
if (test.length) no('Siguen los identificadores de PRUEBA de Google en: ' + test.join('; '), REL + ' --ios-app … --ios-rewarded … --ios-interstitial … --android-app … --android-rewarded … --android-interstitial …  (los da admob.google.com al crear cada app y sus bloques «con recompensa» e «intersticial»)');
else ok('Identificadores de AdMob propios en los seis sitios');
const pubs = [...new Set(Object.values(ids).filter(Boolean).map((v) => (v.match(/pub-(\d{16})/) || [])[1]))];
if (!test.length && pubs.length > 1) hm('Los identificadores son de editores distintos (' + pubs.join(', ') + ')');
const ads = read('app-ads.txt');
if (!test.length) { if (pubs.every((p) => ads.includes('pub-' + p))) ok('app-ads.txt con tu editor (se sirve en ' + base + '/app-ads.txt)'); else no('Falta app-ads.txt con tu editor', REL + ' lo genera al poner los identificadores'); }
if (/NSUserTrackingUsageDescription/.test(plist)) ok('iOS explica por qué pide permiso de seguimiento'); else no('Info.plist no tiene NSUserTrackingUsageDescription');
const sk = (plist.match(/SKAdNetworkIdentifier/g) || []).length;
if (sk < 10) hm('Info.plist solo declara ' + sk + ' red(es) SKAdNetwork: no impide publicar, pero resta ingresos de anunciantes de terceros', 'copia la lista que publica Google en «Update your Info.plist» de la guía de AdMob para iOS'); else ok('SKAdNetworkItems: ' + sk + ' redes');

head('Versión e identidad');
const pkg = JSON.parse(read('package.json')), gradle = read('android/app/build.gradle'), pbx = read('ios/App/App.xcodeproj/project.pbxproj'), cap = JSON.parse(read('capacitor.config.json'));
const vers = { 'package.json': pkg.version, 'js/config.js': (cfg.match(/version: '([^']+)'/) || [])[1], 'Android versionName': (gradle.match(/versionName "([^"]+)"/) || [])[1], 'iOS MARKETING_VERSION': (pbx.match(/MARKETING_VERSION = ([^;]+);/) || [])[1] };
const norm = (v) => String(v || '').split('.').concat(['0', '0']).slice(0, 3).join('.');
if (new Set(Object.values(vers).map(norm)).size === 1) ok('Versión ' + norm(pkg.version) + ' en la web, Android e iOS · compilación Android ' + (gradle.match(/versionCode (\d+)/) || [])[1] + ' · iOS ' + (pbx.match(/CURRENT_PROJECT_VERSION = ([^;]+);/) || [])[1]);
else no('Las versiones no coinciden: ' + JSON.stringify(vers), REL + ' --version X.Y.Z --build N');
const bundle = { capacitor: cap.appId, android: (gradle.match(/applicationId "([^"]+)"/) || [])[1], ios: (pbx.match(/PRODUCT_BUNDLE_IDENTIFIER = ([^;]+);/) || [])[1] };
if (new Set(Object.values(bundle)).size === 1) ok('Identificador de la app: ' + cap.appId); else no('El identificador de la app no coincide: ' + JSON.stringify(bundle));

head('Iconos');
const png = (f) => { if (!has(f)) return null; const d = fs.readFileSync(P(f)); return { w: d.readUInt32BE(16), h: d.readUInt32BE(20), alpha: d[25] === 6 || d[25] === 4 }; };
const icon = png('ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png');
if (!icon) no('Falta el icono de iOS', 'node tools/make-icons.js'); else if (icon.w !== 1024 || icon.alpha) no('El icono de iOS debe medir 1024×1024 y no llevar canal alfa (App Store lo rechaza)', 'node tools/make-icons.js'); else ok('Icono de iOS 1024×1024 sin transparencia');
if (['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi'].every((d) => has('android/app/src/main/res/mipmap-' + d + '/ic_launcher.png') && has('android/app/src/main/res/mipmap-' + d + '/ic_launcher_foreground.png'))) ok('Iconos de Android en las cinco densidades'); else no('Faltan iconos de Android', 'node tools/make-icons.js');
head('Ficha de las tiendas (store/)');
const SHOTS = 'node tools/store-shots.js';
const jpg = (f) => { const d = fs.readFileSync(P(f)); for (let i = 2; i < d.length - 9;) { if (d[i] !== 0xFF) { i++; continue; } const m = d[i + 1]; if (m >= 0xC0 && m <= 0xC2) return { w: d.readUInt16BE(i + 7), h: d.readUInt16BE(i + 5) }; i += 2 + d.readUInt16BE(i + 2); } return { w: 0, h: 0 }; };
const SETS = { 'ios-6.9': [1320, 2868, 'iPhone 6,9"'], 'ios-6.5': [1284, 2778, 'iPhone 6,5"'], 'ipad-13': [2064, 2752, 'iPad 13"'], android: [1080, 1920, 'Google Play'] };
Object.keys(SETS).forEach((id) => {
  const [w, h, name] = SETS[id], dir = 'store/' + id, files = has(dir) ? fs.readdirSync(P(dir)).filter((f) => f.endsWith('.jpg')) : [];
  const off = files.filter((f) => { const s = jpg(dir + '/' + f); return s.w !== w || s.h !== h; });
  if (files.length < 3) hm('Faltan capturas para ' + name + ' en ' + dir + '/ (hay ' + files.length + ')', SHOTS);
  else if (off.length) no('Capturas de ' + name + ' con un tamaño que la tienda rechaza (deben medir ' + w + '×' + h + '): ' + off.join(', '), SHOTS);
  else ok(files.length + ' capturas de ' + name + ' a ' + w + '×' + h);
});
const feat = png('store/play-feature-1024x500.png'), pico = png('store/play-icon-512.png');
if (!feat || !pico) hm('Faltan el icono o el gráfico de funciones de Google Play en store/', SHOTS);
else if (feat.w !== 1024 || feat.h !== 500 || feat.alpha || pico.w !== 512 || pico.h !== 512) no('Gráficos de Google Play con tamaño incorrecto (icono 512×512, gráfico 1024×500 sin transparencia)', SHOTS);
else ok('Icono 512×512 y gráfico de funciones 1024×500 para Google Play');
const ficha = read('store/ficha.md'), fields = [...ficha.matchAll(/### (.+?) · máx\. (\d+)\n```text\n([\s\S]*?)\n```/g)].map((m) => ({ name: m[1], max: +m[2], len: [...m[3]].length }));
const long = fields.filter((f) => f.len > f.max);
if (fields.length < 6) hm('store/ficha.md no tiene los textos de la ficha (nombre, subtítulo, descripciones, palabras clave)');
else if (long.length) no('Textos de la ficha demasiado largos: ' + long.map((f) => f.name + ' ' + f.len + '/' + f.max).join(' · '), 'acórtalos en store/ficha.md');
else ok('Textos de la ficha dentro de los límites (' + fields.map((f) => f.len + '/' + f.max).join(', ') + ')');
if (ficha && !ficha.includes(base)) hm('Las URL de store/ficha.md no coinciden con la web del juego (' + base + ')');

head('Paquete');
const scripts = [...read('index.html').matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]), sw = read('sw.js');
const lost = scripts.filter((s) => !sw.includes("'" + s + "'"));
if (lost.length) no('sw.js no guarda para jugar sin conexión: ' + lost.join(', ')); else ok('La web guarda los ' + scripts.length + ' ficheros del juego para jugar sin conexión');
const web = (f) => read(f), mark = "version: '" + vers['js/config.js'] + "'";
const stale = ['ios/App/App/public/index.html', 'android/app/src/main/assets/public/index.html'].filter((f) => !has(f) || !web(f).includes(mark) || !web(f).includes(read('js/main.js').slice(0, 4000)));
if (stale.length) hm('La web que llevan dentro los proyectos nativos no está al día (' + stale.map((f) => f.split('/')[0]).join(', ') + ')', 'npm run sync   (hazlo siempre antes de compilar en Xcode o Android Studio)'); else ok('ios/ y android/ llevan la última versión del juego');

head('Lo que este repaso no puede ver (se hace en las consolas de Apple y Google)');
rows.push('  · Firmar y subir: Xcode › Product › Archive · Android Studio › Generate Signed App Bundle (.aab)');
rows.push('  · AdMob › Privacidad y mensajes: crear el mensaje de RGPD y el aviso previo de seguimiento de iOS');
rows.push('  · Compra «Sin anuncios» (' + ((cfg.match(/noAds: '([^']+)'/) || [])[1] || '¿?') + ', no consumible, 3,99 €): acuerdo de apps de pago firmado y producto creado en App Store Connect y Google Play (store/ficha.md)');
rows.push('  · Fichas: textos y capturas de store/, etiquetas de privacidad y cuestionario de edad (store/ficha.md)');

console.log('Fix It Now — repaso antes de publicar' + rows.join('\n'));
console.log('\n' + (bad ? '✘ ' + bad + ' cosa' + (bad > 1 ? 's impiden' : ' impide') + ' publicar' : '✔ Nada impide publicar') + (warn ? ' · ' + warn + ' aviso' + (warn > 1 ? 's' : '') : ''));
process.exit(bad ? 1 : 0);
