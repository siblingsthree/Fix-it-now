# Fix It Now — Taller de reparaciones

Juego para móvil (vista en primera persona del técnico) sobre un taller de reparación de electrónica.
Llega un cliente con su aparato, das presupuesto, lo desmontas en el banco, encuentras el fallo, lo
reparas y cobras. Con lo que ganas compras herramientas que desbloquean reparaciones más difíciles:
de una bombilla LED fundida a cambiar un condensador cerámico en corto de una placa base.

**MVP actual:** juego web (HTML5 Canvas + PWA) jugable en iPhone/iPad desde Safari, sin dependencias
ni paso de compilación. Todo el arte (placas, pistas, conectores, clientes, tienda) se dibuja por código.

## Cómo se juega

1. **Mostrador:** el cliente describe el síntoma. Examina el aparato y elige presupuesto
   (amigo / justo / caro; si te pasas, regatea o se va).
2. **Taller:** elige herramienta en la barra inferior y toca la pieza.
   - Tornillos: mantén pulsado con la punta correcta (Phillips, Torx, tri‑punta…).
   - Conectores: desconéctalos antes de tirar de una pieza, o la dañarás.
   - Multímetro: toca un componente para medirlo. Lupa/microscopio: mantén el dedo para ampliar.
   - Soldador / aire caliente: mantén pulsado y **suelta en la zona verde**.
   - Recambios: pide solo la pieza averiada; sale de tu bolsillo.
3. **Entrega:** prueba, cierra con todos sus tornillos y entrega. Sin errores hay propina y reputación.

## Economía

- **Recambios a precio real de mercado:** un disco de LED cuesta 0,80 €, un MLCC 0,10 €, una batería de portátil 38 €.
  El margen sale de la mano de obra, no de la pieza.
- **Presupuestos proporcionales al aparato:** 6 € por una bombilla, 45–70 € por un portátil, 75–90 € por microsoldadura.
- **Herramientas de gama profesional:** de 8 € (palancas) a 320 € (microscopio estéreo).
- **Reputación ★:** decide qué te traen (★ 4 portátiles, ★ 10 consolas y móviles, ★ 18 soldadura, ★ 28 microsoldadura).
- **Alquiler cada 3 días:** 5 € por día y nivel de reputación, cobrado de golpe. Si no llegas, quedas en números
  rojos, pierdes fama y no puedes comprar herramientas hasta remontar.
- **Almacén de recambios:** la pieza que pides y no montas se guarda y sale gratis en otro encargo del mismo aparato.
  Cambiar una pieza que estaba bien resta una estrella.
- **Pistas:** usar la pista fuera del tutorial anula la propina.

## Presupuestar con dudas

- **Síntomas que engañan.** Varias averías comparten síntoma (LED o driver, batería o conector, ventilador roto o solo
  polvo) y a veces el cliente describe una y dentro hay otra.
- **A ojo:** eliges la causa y el precio sin abrir. Si te quedas corto, la diferencia la pones tú.
- **Abrir primero:** diagnosticas en el taller y presupuestas sobre seguro, pero el cliente acepta peor el precio.
- **Urgencias:** algunos clientes pagan un 30 % más si entregas antes de que se agote el reloj; no dejan diagnosticar.
- **Cobro:** hay que contar los billetes; algunos pagan de menos y otros piden fiado y vuelven (o no) con otro arreglo.
- **Clientes habituales:** quien se va con 5 ★ puede volver; regatea menos y no hace trampas al pagar.
- **Limpieza:** con la brocha y el isopropílico se arreglan sin recambio ventiladores con polvo y placas pegajosas.

## Anuncios y partida en la nube

- **Mejoras con vídeo** (`js/services.js`): alfombrilla magnética, flux de calidad y pulsera antiestática solo se
  consiguen viendo anuncios con recompensa. Son ventajas, no llaves: ningún encargo depende de ellas.
- `G.ads.showRewarded()` elige proveedor: AdMob nativo (app empaquetada con Capacitor), Google H5 Games Ads (web) o,
  si no hay ninguno, un anuncio de prueba simulado.
- **Cuenta:** apodo + contraseña (sin correo) contra `/api/register`, `/api/login` y `/api/save` del Worker que sirve
  el juego; la partida se sube al terminar cada encargo. Sin esa API el juego guarda solo en el dispositivo.

## Chapuzas, garantías y reseñas

- **Se puede entregar mal.** Faltan tornillos, queda una soldadura fría (funciona… de momento) o has forzado una pieza:
  el juego avisa antes de entregar, pero deja continuar.
- **El cliente puede volver.** Con una probabilidad que depende de la chapuza, regresa enfadado días después con una
  avería mayor del mismo aparato. O la reparas gratis en garantía o le devuelves el dinero.
- **Reseñas.** Cada cliente puede dejar de 1 a 5 ★ según el resultado y el precio. La media de las diez últimas decide
  cuántos clientes entran al día (de 2 a 6) y cuánto aceptan pagar. Se consultan tocando la ★ del marcador.
- **Clientes con carácter.** Majos, con prisa, tacaños, entendidos o despistados: cambian lo que dicen y lo que pagan.

## Contenido del MVP

| Aparato | Averías |
|---|---|
| Bombilla LED | LED fundido, driver con condensador hinchado |
| Mando a distancia | pilas sulfatadas, contactos corroídos, LED infrarrojo |
| Placa base de PC | pila CR2032, condensador hinchado, MOSFET en corto, MLCC en corto, chip de BIOS |
| Portátil | RAM, batería, ventilador, polvo en el ventilador, conector de carga con soldaduras agrietadas |
| Mando de consola | batería, puerto USB‑C, *drift* de joystick, refresco derramado |
| Consola portátil | batería hinchada, ventilador, polvo, puerto USB‑C |
| Smartphone | batería, placa de carga, módulo de cámara |
| Ratón de ordenador | cable pelado, sensor sucio, doble clic (microinterruptor), rueda (codificador) |
| Altavoz Bluetooth | cono rajado, batería agotada, puerto USB‑C |
| Consola de sobremesa | ventilador, polvo, fuente de alimentación, puerto HDMI |

Herramientas: manos, Phillips, palanca, kit de precisión, pinzas, brocha e isopropílico, multímetro, lupa, soldador,
aire caliente y microscopio. Los aparatos y marcas son ficticios (sin diseños ni nombres con copyright).

## Ejecutar y probar

```bash
node tools/serve.js 8080        # http://localhost:8080
node tools/playtest.js          # bot: resuelve las 23 averías (29 variantes) con toques reales
node tools/build.js             # dist/index.html autocontenido (un solo fichero)
node tools/make-icons.js        # regenera los iconos de la app
```

`tools/playtest.js` necesita Playwright + Chromium. Comprueba que ninguna avería se queda sin
solución con las herramientas que el juego declara necesarias.

## Jugar en iPhone / iPad

- **Ya:** sirve la carpeta por HTTPS (GitHub Pages, Cloudflare Pages, Netlify…), ábrela en Safari y
  usa *Compartir → Añadir a pantalla de inicio*: se instala como app a pantalla completa y funciona
  sin conexión (service worker).
- **App Store / TestFlight:** empaquetar esta misma web con Capacitor (`npx cap add ios`) requiere un
  Mac con Xcode y cuenta de Apple Developer. No cambia el código del juego.

## App nativa para iPhone y Android (Capacitor + AdMob)

El mismo juego se empaqueta como app con [Capacitor](https://capacitorjs.com) (`ios/` y `android/` ya están
generados) y usa AdMob nativo para los vídeos con recompensa. Requisitos: Node 22+, Xcode (Mac) y Android Studio.

```bash
npm install
npm run ios        # compila la web, sincroniza y abre Xcode
npm run android    # compila la web, sincroniza y abre Android Studio
```

`npm run sync` hace lo mismo sin abrir el IDE. Tras cualquier cambio en `js/`, `css/` o `index.html` hay que
volver a sincronizar: la app lleva la web dentro, no la descarga.

**Antes de publicar**

1. **Identificador de la app.** Ahora es `net.siblingsthree.fixitnow`. Si registras otro, cámbialo en
   `capacitor.config.json`, en Xcode (*Signing & Capabilities*, donde también se elige el equipo) y en
   `android/app/build.gradle` (`applicationId` y `namespace`).
2. **AdMob.** El proyecto lleva los identificadores de **prueba** de Google. Crea la app y un bloque «con
   recompensa» por plataforma en AdMob y sustituye:
   - identificador de aplicación: `ios/App/App/Info.plist` (`GADApplicationIdentifier`) y
     `android/app/src/main/res/values/strings.xml` (`admob_app_id`);
   - bloques de anuncios: `js/config.js`.
3. **Consentimiento.** En AdMob → *Privacidad y mensajes*, crea el mensaje de RGPD y el aviso previo de
   seguimiento de iOS. La app ya los muestra antes del primer anuncio y ofrece «Privacidad de los anuncios» en el
   menú. Completa la lista `SKAdNetworkItems` de `Info.plist` con la que publica Google.
4. **Fichas de tienda.** Política de privacidad pública, etiquetas de privacidad (identificador publicitario,
   apodo y partida), clasificación por edad (no es una app infantil) y `app-ads.txt` en el dominio del desarrollador.
5. **Cuenta.** La app permite crear cuenta, así que también permite borrarla (menú → cuenta → «Borrar mi cuenta»),
   como exige Apple.

Iconos y pantallas de arranque salen de `node tools/make-icons.js` (icono maestro en `icons/icon-1024.png`).

## Arquitectura

| Fichero | Contenido |
|---|---|
| `js/core.js` | utilidades, guardado (localStorage), sonido sintetizado (WebAudio) |
| `js/art.js` | primitivas de dibujo: PCB con pistas, chips, tornillos, soldaduras, personas, tienda |
| `js/hero.js` | vistas 3D (axonométricas) de cada aparato sobre el mostrador |
| `js/devices2.js` | más aparatos y averías (ratón, altavoz, consola de sobremesa) |
| `js/talk.js` | diálogos, personalidades de cliente y textos de reseñas |
| `js/devices.js` | aparatos (piezas, dependencias, dibujo), averías y herramientas — **datos** |
| `js/engine.js` | `Job`: reglas de desmontaje, diagnóstico, soldadura, prueba, puntuación y solucionador |
| `js/config.js` | dirección de la API e identificadores de anuncios |
| `js/services.js` | mejoras por vídeo, capa de anuncios y cliente de la partida en la nube |
| `js/main.js` | escenas (mostrador / taller), entrada táctil, HUD y menús |

Añadir un aparato o una avería es añadir datos en `js/devices.js`; el solucionador (`Job.solve`) da
las pistas del juego y valida automáticamente que el encargo tiene solución.

## Hoja de ruta tras el MVP

1. Arte: retratos y tienda con ilustración realista (los clientes actuales son semirrealistas).
2. Gestos: hacer palanca deslizando, zoom con pellizco, arrastrar piezas a la bandeja.
3. Más aparatos (auriculares, tablet, consola de sobremesa, monitor) y averías combinadas.
4. Economía: alquiler, pedidos con plazo de entrega, clientes habituales, mejoras del local.
5. Empaquetado nativo iOS (Capacitor), háptica y Game Center.
