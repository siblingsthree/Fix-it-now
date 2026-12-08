/* Fix It Now — configuración de servicios externos (lo único que hay que tocar para publicar) */
(function () {
  'use strict';
  window.G.config = {
    // API de partidas en la nube. En la web se usa el mismo dominio; la app nativa necesita la dirección completa.
    apiBase: 'https://fix-it-now.tiny-field-1173.workers.dev',
    // Bloques de anuncios CON RECOMPENSA de AdMob. Estos son los identificadores de PRUEBA de Google:
    // sustitúyelos por los tuyos antes de publicar (y los de aplicación en Info.plist y strings.xml).
    admob: {
      ios: { rewarded: 'ca-app-pub-3940256099942544/1712485313' },
      android: { rewarded: 'ca-app-pub-3940256099942544/5224354917' }
    }
  };
})();
