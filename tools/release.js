// Rellena de una vez los datos de publicación (titular, correo, AdMob, versión) en todos los sitios donde hacen falta.
//
//   node tools/release.js --owner "Nombre o empresa" --email contacto@dominio \
//        --ios-app ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY --ios-rewarded ca-app-pub-XXXXXXXXXXXXXXXX/ZZZZZZZZZZ \
//        --ios-interstitial ca-app-pub-XXXXXXXXXXXXXXXX/ZZZZZZZZZZ \
//        --android-app ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY --android-rewarded ca-app-pub-XXXXXXXXXXXXXXXX/ZZZZZZZZZZ \
//        --android-interstitial ca-app-pub-XXXXXXXXXXXXXXXX/ZZZZZZZZZZ
//   node tools/release.js --version 1.0.1 --build 2        (para cada actualización)
//
// Se puede lanzar con solo algunos datos y repetir las veces que haga falta: lo ya puesto se recuerda en release.json.
// Después: npm run preflight (dice qué falta) y npm run sync (lleva los cambios a ios/ y android/).
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), P = (f) => path.join(root, f);
const read = (f) => fs.readFileSync(P(f), 'utf8'), write = (f, t) => fs.writeFileSync(P(f), t);
const TEST_PUB = '3940256099942544';
const DEF = {
  owner: '[[TITULAR]]', email: '[[CORREO]]', version: '1.0.0', build: 1,
  iosApp: 'ca-app-pub-' + TEST_PUB + '~1458002511', iosRewarded: 'ca-app-pub-' + TEST_PUB + '/1712485313',
  androidApp: 'ca-app-pub-' + TEST_PUB + '~3347511713', androidRewarded: 'ca-app-pub-' + TEST_PUB + '/5224354917',
  iosInterstitial: 'ca-app-pub-' + TEST_PUB + '/4411468910', androidInterstitial: 'ca-app-pub-' + TEST_PUB + '/1033173712'
};
const KEYS = { owner: 'owner', email: 'email', version: 'version', build: 'build', 'ios-app': 'iosApp', 'ios-rewarded': 'iosRewarded', 'android-app': 'androidApp', 'android-rewarded': 'androidRewarded', 'ios-interstitial': 'iosInterstitial', 'android-interstitial': 'androidInterstitial' };
const CHECK = {
  owner: (v) => v.trim().length >= 2 && !/[<>\[\]]/.test(v) || 'el titular es el nombre de la persona o empresa responsable del juego',
  email: (v) => /^[^\s@<>]+@[^\s@<>]+\.[a-z]{2,}$/i.test(v) || 'el correo de contacto no parece válido',
  version: (v) => /^\d+\.\d+(\.\d+)?$/.test(v) || 'la versión es del tipo 1.0.0',
  build: (v) => /^\d+$/.test(String(v)) && Number(v) >= 1 || 'el número de compilación es un entero (1, 2, 3…)',
  iosApp: (v) => /^ca-app-pub-\d{16}~\d{10}$/.test(v) || 'el identificador de APLICACIÓN de AdMob es del tipo ca-app-pub-1234567890123456~1234567890',
  androidApp: (v) => /^ca-app-pub-\d{16}~\d{10}$/.test(v) || 'el identificador de APLICACIÓN de AdMob es del tipo ca-app-pub-1234567890123456~1234567890',
  iosRewarded: (v) => /^ca-app-pub-\d{16}\/\d{10}$/.test(v) || 'el bloque de anuncios es del tipo ca-app-pub-1234567890123456/1234567890',
  androidRewarded: (v) => /^ca-app-pub-\d{16}\/\d{10}$/.test(v) || 'el bloque de anuncios es del tipo ca-app-pub-1234567890123456/1234567890',
  iosInterstitial: (v) => /^ca-app-pub-\d{16}\/\d{10}$/.test(v) || 'el bloque de anuncios es del tipo ca-app-pub-1234567890123456/1234567890',
  androidInterstitial: (v) => /^ca-app-pub-\d{16}\/\d{10}$/.test(v) || 'el bloque de anuncios es del tipo ca-app-pub-1234567890123456/1234567890'
};
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function load() { let cur = {}; try { cur = JSON.parse(read('release.json')); } catch (e) { /* primera vez */ } return Object.assign({}, DEF, cur); }
function swap(file, from, to) { // sustituye todas las apariciones; avisa si el fichero ya no contiene el valor anterior
  if (from === to) return true;
  const t = read(file); if (!t.includes(from)) return false;
  write(file, t.split(from).join(to)); return true;
}
// en las páginas públicas el titular y el correo van marcados (class="own", class="mail"): se cambian por la marca, no por el valor
function mark(file, owner, email) {
  const t = read(file), OWN = /<span class="own">[^<]*<\/span>/g, MAIL = /<a class="mail" href="mailto:[^"]*">[^<]*<\/a>/g;
  if (!OWN.test(t) || !MAIL.test(t)) return false;
  write(file, t.replace(OWN, '<span class="own">' + esc(owner) + '</span>').replace(MAIL, '<a class="mail" href="mailto:' + esc(email) + '">' + esc(email) + '</a>')); return true;
}

function apply(old, now) {
  const miss = [], need = (ok, what) => { if (!ok) miss.push(what); };
  // páginas públicas
  for (const f of ['privacy.html', 'support.html', 'delete-account.html']) need(mark(f, now.owner, now.email), f + ': titular y correo');
  // bloques de anuncios y versión, en la configuración del juego
  need(swap('js/config.js', "ios: { rewarded: '" + old.iosRewarded + "'", "ios: { rewarded: '" + now.iosRewarded + "'"), 'js/config.js: bloque con recompensa de iOS');
  need(swap('js/config.js', "android: { rewarded: '" + old.androidRewarded + "'", "android: { rewarded: '" + now.androidRewarded + "'"), 'js/config.js: bloque con recompensa de Android');
  // cada intersticial es distinto en iOS y en Android: se sustituye por su valor
  need(swap('js/config.js', "interstitial: '" + old.iosInterstitial + "'", "interstitial: '" + now.iosInterstitial + "'"), 'js/config.js: intersticial de iOS');
  need(swap('js/config.js', "interstitial: '" + old.androidInterstitial + "'", "interstitial: '" + now.androidInterstitial + "'"), 'js/config.js: intersticial de Android');
  need(swap('js/config.js', "version: '" + old.version + "'", "version: '" + now.version + "'"), 'js/config.js: versión');
  // identificadores de aplicación en los proyectos nativos
  need(swap('ios/App/App/Info.plist', '<string>' + old.iosApp + '</string>', '<string>' + now.iosApp + '</string>'), 'Info.plist: GADApplicationIdentifier');
  need(swap('android/app/src/main/res/values/strings.xml', '<string name="admob_app_id">' + old.androidApp + '</string>', '<string name="admob_app_id">' + now.androidApp + '</string>'), 'strings.xml: admob_app_id');
  // versión y compilación
  const pkg = JSON.parse(read('package.json')); pkg.version = now.version; write('package.json', JSON.stringify(pkg, null, 2) + '\n');
  let g = read('android/app/build.gradle');
  g = g.replace(/versionCode \d+/, 'versionCode ' + now.build).replace(/versionName "[^"]*"/, 'versionName "' + now.version + '"'); write('android/app/build.gradle', g);
  let x = read('ios/App/App.xcodeproj/project.pbxproj');
  x = x.replace(/MARKETING_VERSION = [^;]+;/g, 'MARKETING_VERSION = ' + now.version + ';').replace(/CURRENT_PROJECT_VERSION = [^;]+;/g, 'CURRENT_PROJECT_VERSION = ' + now.build + ';'); write('ios/App/App.xcodeproj/project.pbxproj', x);
  // app-ads.txt: lo exige AdMob en la web del desarrollador que figure en la ficha de la tienda
  const pubs = [...new Set([now.iosApp, now.androidApp].map((a) => a.match(/pub-(\d{16})/)[1]).filter((p) => p !== TEST_PUB))];
  if (pubs.length) write('app-ads.txt', pubs.map((p) => 'google.com, pub-' + p + ', DIRECT, f08c47fec0942fa0').join('\n') + '\n');
  return miss;
}

if (require.main === module) {
  const a = process.argv.slice(2), now = load(), old = Object.assign({}, now); let changed = 0;
  for (let i = 0; i < a.length; i += 2) {
    const k = KEYS[String(a[i]).replace(/^--/, '')], v = a[i + 1];
    if (!k || v == null) { console.error('No entiendo «' + a[i] + '». Opciones: ' + Object.keys(KEYS).map((x) => '--' + x).join(' ')); process.exit(2); }
    const ok = CHECK[k](v); if (ok !== true) { console.error('--' + a[i].replace(/^--/, '') + ': ' + ok); process.exit(2); }
    if (/App$|Rewarded$|Interstitial$/.test(k) && v.includes(TEST_PUB)) { console.error('--' + a[i].replace(/^--/, '') + ': ese es el identificador de PRUEBA de Google, no el tuyo'); process.exit(2); }
    now[k] = k === 'build' ? Number(v) : v.trim(); changed++;
  }
  if (!changed) { console.log('Datos actuales:\n' + Object.keys(KEYS).map((k) => '  --' + k.padEnd(17) + now[KEYS[k]]).join('\n') + '\n\nEjemplo: node tools/release.js --owner "Mi Estudio" --email hola@miestudio.com'); process.exit(0); }
  const miss = apply(old, now);
  write('release.json', JSON.stringify(now, null, 2) + '\n');
  if (miss.length) { console.error('No he podido cambiar (¿se editó a mano?):\n  ' + miss.join('\n  ')); process.exit(1); }
  console.log('Hecho. Ahora: npm run preflight  ·  npm run sync');
}
module.exports = { DEF, TEST_PUB, load };
