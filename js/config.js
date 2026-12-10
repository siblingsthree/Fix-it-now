/* Fix It Now — configuración de servicios externos (lo único que hay que tocar para publicar).
   No lo edites a mano: `node tools/release.js` rellena esto, Info.plist, strings.xml y las páginas legales a la vez,
   y `node tools/preflight.js` avisa de lo que falte antes de subir la app a las tiendas. */
(function () {
  'use strict';
  window.G = window.G || {};
  window.G.config = {
    version: '1.0.0',
    // Web del juego: sirve la versión de navegador, la API de partidas (/api/…) y las páginas legales.
    // En la web se usa el mismo dominio; la app nativa necesita la dirección completa.
    apiBase: 'https://fix-it-now.tiny-field-1173.workers.dev',
    pages: { privacy: '/privacy.html', support: '/support.html', remove: '/delete-account.html' },
    // Bloques de anuncios CON RECOMPENSA de AdMob. Estos son los identificadores de PRUEBA de Google.
    admob: {
      ios: { rewarded: 'ca-app-pub-3940256099942544/1712485313' },
      android: { rewarded: 'ca-app-pub-3940256099942544/5224354917' },
      // tope de clasificación de los anuncios: General, ParentalGuidance, Teen o MatureAudience
      maxRating: 'ParentalGuidance'
    }
  };
})();
