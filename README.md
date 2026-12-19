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
- **Herramientas de gama profesional:** de 8 € (palancas) a 520 € (estación de reballing); las puntas de
  seguridad (38 €) abren teles, cafeteras y consolas antiguas.
- **Fama:** decide qué te traen (6 portátiles y torres, 20 consolas, móviles y tablets, 60 soldadura y televisores,
  130 microsoldadura, 260 reballing de chips) y cuánto aguantan el precio caro. Un arreglo perfecto da +2, y +3 si además cobras precio amigo.
- **Tres precios, tres apuestas:** «amigo» (−20 %) se acepta siempre y da fama y mejores reseñas; «justo» casi
  siempre; «caro» (+35 %) lo aceptan más cuanto más fama tienes (nunca más de 8 de cada 10) y, si no, la mayoría
  regatea hasta el justo y uno de cada cuatro se marcha. Cobrar caro deja una estrella menos en la reseña.
- **Alquiler cada 3 días:** depende solo del local que elijas (5, 25, 60, 130 y 240 € por día), más las cuotas de los
  servicios contratados. Si no llegas, quedas en números rojos, pierdes fama y no puedes comprar herramientas
  hasta remontar.
- **Almacén de recambios:** la pieza que pides y no montas se guarda y sale gratis en otro encargo del mismo aparato.
  Cambiar una pieza que estaba bien resta una estrella.
- **Pistas:** usar la pista anula la propina, salvo el primer día, que son gratis mientras se aprende.

## Presupuestar con dudas

- **Síntomas que engañan.** Varias averías comparten síntoma (LED o driver, batería o conector, ventilador roto o solo
  polvo) y a veces el cliente describe una y dentro hay otra.
- **A ojo:** eliges la causa y el precio sin abrir. Si te quedas corto, la diferencia la pones tú.
- **Abrir primero:** diagnosticas en el taller y presupuestas sobre seguro, pero el cliente acepta peor el precio.
- **Urgencias:** algunos clientes pagan un 30 % más si entregas antes de que se agote el reloj; no dejan diagnosticar.
- **Cobro:** hay que contar los billetes; algunos pagan de menos y otros piden fiado y vuelven (o no) con otro arreglo.
- **Clientes habituales:** quien se va con 5 ★ puede volver; regatea menos y no hace trampas al pagar.
- **Limpieza:** con la brocha y el isopropílico se arreglan sin recambio ventiladores con polvo y placas pegajosas.

## Manual de taller y primeros días

Pensado para quien no sabe electrónica y se pierde.

- **Manuales de taller** (`js/guide.js`). Un manual por aparato, por páginas: *Por dentro* (lámina del aparato
  abierto con las piezas numeradas y qué hace cada una, en lenguaje llano), *Abrir y desmontar* (qué sujeta cada
  pieza y con qué se quita), *Síntomas* (lo que cuenta el cliente → averías posibles, agrupando las que se confunden)
  y **una página por avería**: qué está pasando, cómo confirmarlo, herramientas, fungibles, la reparación paso a paso
  y las cuentas. Se abre con el libro del taller (va directo a los síntomas del encargo, con lo que encaja en verde),
  desde el presupuesto y desde el menú. Consultarlo es gratis: no quita propina ni estrellas.
- **Manual del aprendiz**: el método de trabajo en ocho pasos, para qué sirve cada herramienta y un vocabulario.
- El texto de cada reparación **no está escrito a mano**: lo genera el solucionador del juego, así que el manual no
  puede quedarse desfasado respecto a las reglas. Lo escrito a mano son las explicaciones (`DEV`, `PART`, `FAULT`).
- **Primeros días.** Tres lecciones, una por día, con tres tareas y un pequeño premio cada una: *El oficio* (reparar,
  presupuestar, cobrar), *Saber antes de tocar* (manual, primera herramienta, un arreglo de 5 ★ sin pista) y
  *El negocio* (reseñas, productos, alquiler). Además, consejos que salen **una sola vez**, justo cuando toca: el
  primer presupuesto, el primer cobro, la primera urgencia, el primer fiado… Se desactiva desde el menú y no aparece
  en partidas ya empezadas.

## Varias averías en el mismo aparato

- **Segunda avería oculta.** A partir del cuarto encargo, casi uno de cada tres aparatos trae algo más que lo que
  cuenta el cliente: polvo, una pieza visiblemente quemada o un componente que solo canta al medirlo.
- **Se descubre trabajando:** al dejar la pieza a la vista, al medirla con el multímetro o con la cámara térmica.
  Si abres antes de presupuestar, entra directamente en el presupuesto.
- **Tú decides qué hacer:** avisar al cliente (suele aceptar el extra, pero puede negarse), arreglarla gratis
  (más fama y mejor reseña) o callar (seis de cada diez veces vuelve enfadado con esa avería).
- La prueba distingue los dos casos: «lo presupuestado ya está bien, pero hay otra avería».

## Productos, local y objetivos

- **Productos** (Tienda › Productos): compras al por mayor y vendes en el mostrador aire comprimido, pilas, cables
  USB‑C y HDMI, descalcificador, cargadores, ratones, teclados, pasta térmica, recambios de robot, fundas,
  auriculares, baterías externas, mandos, SSD y, con vitrina, consolas, móviles y portátiles nuevos. Entran **compradores** que no gastan turno de reparación y, tras un buen arreglo,
  puedes ofrecer al cliente algo que le pegue a su aparato. Si te piden algo que no tienes, puedes ir a por
  ello a la Tienda con el comprador esperando. El aire comprimido también se gasta en el taller:
  limpia el polvo en un instante.
- **Fungibles** (Tienda › Taller): lo que usas tú se gasta. Alcohol isopropílico (brocha, 8 limpiezas), estaño
  (soldador, 20 soldaduras), pasta de soldar (aire caliente, 10) y líquido de ultrasonidos (cubeta, 5 baños). Cada
  herramienta se estrena con un envase lleno y la barra del taller muestra lo que queda. Sin fungible la acción
  no empieza; se puede pedir desde Recambios a mitad de un encargo, pero como pedido urgente: un 50 % más caro y
  descontado de ese encargo.
- **Desglose de costes:** el presupuesto separa el precio justo en recambio, fungibles (estimados con un arreglo
  bien hecho) y mano de obra, con el tipo de trabajo y su dificultad: por eso un puerto USB‑C soldado (1,20 € de
  pieza) vale más que una batería que solo se enchufa. El resumen de cada encargo lista cada recambio, los pedidos
  urgentes, lo que salió del almacén (ya pagado) y los fungibles del cajón valorados a precio de Tienda: «Entra en
  caja» es el dinero que se mueve hoy y «Beneficio real» descuenta también lo gastado del cajón. El fin del día
  resume los recambios descontados y los fungibles gastados.
- **Local** (Tienda › Local): del puesto de barrio al gran centro de reparación. Cada mudanza pide fama (20, 70, 200,
  400), cuesta un traspaso (500, 2000, 4500, 9000 €) y sube el alquiler, pero trae más clientes y compradores al día
  y más estantería; en el último, el aprendiz lleva dos encargos a la vez.
- **Sucursales:** con el mejor local puedes abrir talleres en otros barrios. Cada una deja 25 € al día y cuesta
  más que la anterior (6000, 9000, 13 500 €…): el destino del dinero cuando ya no queda nada que comprar.
- **Decoración** (Tienda › Taller): planta, guirnalda de luces, gato de la suerte, trofeo y acuario. Se ven en el
  local (las luces parpadean, el gato saluda, los peces nadan) y cada pieza sube un punto la propina.
- **Servicios** con cuota que se suma al alquiler: recogida a domicilio (+1 cliente al día), servicio exprés (más
  urgencias y mejor pagadas), datáfono (la mitad paga con tarjeta: sin contar billetes ni cobrar de menos),
  garantía de 6 meses (aceptan precios más altos, pero las chapuzas vuelven más) y aprendiz (le pasas encargos sencillos en el
  mostrador: no gastan turno, cobra sin propina, a veces la lía y con cada entrega aprende).
- **Mejoras del taller** (Tienda › Taller): atornillador eléctrico, expositor de mostrador, cafetera para clientes,
  caja registradora y rótulo de neón.
- **Objetivos** (Tienda › Objetivos): 45 metas encadenadas (reparaciones, perfectas, ventas, averías ocultas,
  urgencias, habituales, tipos de avería, aparatos, herramientas, valoración, locales, fama, maestrías, encargos
  de empresa, sucursales, decoración y reballing) con premio en dinero.

## Para que dure: maestría, parte del día y encargos de empresa

- **Maestría por aparato:** con 3, 10 y 25 reparaciones de un mismo aparato subes a bronce, plata y oro. Cada nivel
  paga un premio y sube para siempre un 4, 8 y 12 % lo que cobras por ese aparato. El progreso sale en la hoja de
  resultado y en la biblioteca de manuales. Lo que nunca has reparado llega más a menudo, para que toda la gama
  pase por tu banco.
- **Parte del día:** desde el día 5, uno de cada dos días pasa algo en el barrio: ola de calor (más polvo y
  ventiladores, +20 %), tormenta (un cliente menos, pero aparatos mojados mejor pagados), apagón (fuentes y
  condensadores), vuelta a clase, estreno del juego del año, día de partido (el doble de urgencias), mercadillo
  (+2 clientes y compradores) y rebajas (+3 compradores). Se anuncia al abrir y se consulta tocando «Día N».
- **Encargo de empresa:** tres clientes seguidos traen el mismo aparato; si entregas los tres con 4 ★ o más, cobras
  un 25 % extra por el lote y ganas +3 de fama.
- **Nivel 6 de fama (260): reballing.** Los chips grandes (gráficos, procesadores) van sobre bolas de estaño: se
  calientan con la estación de reballing, se levantan y se vuelven a soldar. Son las reparaciones mejor pagadas.

## Animaciones

El local vive: la luz de la calle cambia de la mañana al anochecer según avanza la jornada (con farolas y ventanas
encendidas al final), llueve en el escaparate los días de tormenta, pasa gente por la acera y la estantería del
fondo enseña lo que de verdad tienes a la venta.


Al probar, los ventiladores y las hélices arrancan (o dan tirones si están averiados y levantan polvo si están
sucios), el altavoz late y la pantalla del banco parpadea en verde o rojo. Las piezas vuelan a la bandeja al
retirarlas y caen en su sitio al montarlas; los tornillos saltan al quitarlos; limpiar levanta polvo o burbujas; el
dinero que entra o sale flota junto a la caja y el aparato se posa en el mostrador.

## Anuncios y partida en la nube

- **Mejoras con vídeo** (`js/services.js`): alfombrilla magnética, flux de calidad y pulsera antiestática se
  consiguen viendo anuncios con recompensa. Son ventajas, no llaves: ningún encargo depende de ellas.
- **Calmar a un cliente:** si un encargo acaba con reseña de 1 o 2 ★, una vez al día se puede ver un vídeo para que
  la reseña quede en 3 ★ y no perder la fama de ese encargo.
- **Anuncio entre días** (intersticial): al pulsar «Abrir mañana», desde el final del día 3, como mucho uno cada
  4 minutos (`G.ads.INTER`), nunca en el tutorial ni el día en que el jugador ya vio un vídeo por su cuenta. Se pide
  mientras se lee el resumen del día; si en 5 segundos no hay anuncio, el día empieza sin él.
- **Compra «Sin anuncios»** (`G.iap`, plugin `@capgo/native-purchases`, sin servidor propio): pago único no
  consumible que quita el intersticial, da las tres mejoras con vídeo y deja calmar clientes sin vídeo. Se recuerda
  aparte de la partida (`localStorage` `fixitnow.noads`) y se pregunta a la tienda al abrir la app; «Restaurar
  compras» está en la pantalla de la compra y en Privacidad y ayuda. En la web no existe.
- `G.ads.showRewarded()` y `G.ads.betweenDays()` eligen proveedor: AdMob nativo (app empaquetada con Capacitor),
  Google H5 Games Ads (web) o, si no hay ninguno, un vídeo simulado (la web sin red publicitaria no tiene intersticial).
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

## Contenido

20 aparatos y 104 averías (129 variantes contando las piezas repetidas), en seis niveles de fama.

| Aparato | Averías |
|---|---|
| Bombilla LED | LED fundido, driver con condensador hinchado |
| Mando a distancia | pilas sulfatadas, contactos corroídos, LED infrarrojo |
| Ratón de ordenador | cable pelado, sensor sucio, doble clic (microinterruptor), rueda (codificador) |
| Teclado mecánico | refresco entre las teclas, cable USB partido, placa controladora, interruptor de una tecla |
| Auriculares de diadema | almohadillas, batería, altavoz de un lado, sudor en la placa, puerto de carga |
| Cafetera de cápsulas | posos en el grupo, bomba de agua, pulsador, fusible térmico, resistencia del termobloque |
| PC de sobremesa | polvo, ventilador, RAM, fuente de alimentación, botón de encendido, pila de la BIOS, SSD; y, sacándolas al banco, las de la placa base (condensador hinchado, MOSFET en corto, MLCC en corto, chip de BIOS, chipset) y la tarjeta gráfica (polvo en el disipador, ventilador, MOSFET en corto, memoria de vídeo, chip gráfico) |
| Portátil | RAM, batería, ventilador, polvo, conector de carga, café derramado, MOSFET de carga, chip gráfico (reballing o cambio) |
| Altavoz Bluetooth | cono rajado, batería agotada, puerto USB‑C, chip amplificador |
| Router WiFi | polvo, antena suelta, condensador hinchado, conector de alimentación |
| Robot aspirador | cepillo enredado, cepillo lateral, motor de rueda, sensor de desnivel, batería |
| Consola retro de cartuchos | ranura sucia, puerto de mando, condensador seco, regulador de tensión, chip de vídeo con soldaduras frías |
| Mando de consola | batería, puerto USB‑C, *drift* de joystick, refresco derramado |
| Consola portátil | batería hinchada, ventilador, polvo, puerto USB‑C |
| Consola de sobremesa | ventilador, polvo, fuente, puerto HDMI, chip de vídeo HDMI, procesador gráfico (reballing) |
| Smartphone | batería, placa de carga, módulo de cámara, mojado, chip de carga, procesador (reballing) |
| Tablet | pantalla rota, batería hinchada, puerto USB‑C, mojada, chip de carga en corto |
| Reloj inteligente | batería, motor de vibración, agua dentro |
| Dron | motor quemado (cualquiera de los cuatro), batería, arena en la controladora |
| Televisor | placa T‑CON, barra de LED, condensador de la fuente, puerto HDMI, procesador (reballing) |

Móvil, tablet, portátil y reloj pueden llegar **mojados** (café, agua). La cubeta de ultrasonidos no cabe dentro del
aparato: hay que desconectar lo que va a la placa, soltar sus tornillos, **sacarla entera a la bandeja**, bañarla allí
y volver a montarla. Una placa seca no se deja sacar (ni penaliza intentarlo).

Herramientas (15): manos, Phillips, palanca, kit de precisión, puntas de seguridad, pinzas, brocha e isopropílico,
multímetro, lupa, soldador, aire caliente, cubeta de ultrasonidos, cámara térmica (señala en rojo lo que falla y
está a la vista), microscopio y estación de reballing.
Los aparatos y marcas son ficticios (sin diseños ni nombres con copyright).

## Ejecutar y probar

```bash
node tools/serve.js 8080        # http://localhost:8080
node tools/playtest.js          # bot: 105 averías (130 variantes), parejas con avería oculta, tienda, manuales, primeros días y duración
node tools/balance.js           # simulador de economía: en qué día llega cada cosa para tres tipos de jugador
node tools/build.js             # dist/index.html autocontenido (un solo fichero)
node tools/make-icons.js        # regenera los iconos de la app
node tools/native-check.js      # la app nativa con un puente de Capacitor simulado: botón atrás, vibración, anuncios
node tools/store-shots.js       # capturas y gráficos de las tiendas (store/), sacados del juego real
npm test                        # compila y pasa el bot y la comprobación nativa sobre dist/index.html
```

`tools/playtest.js` necesita Playwright + Chromium. Comprueba que ninguna avería se queda sin
solución con las herramientas que el juego declara necesarias. La pasada completa tarda; se puede repartir
en procesos paralelos con `SHARD=0/3`, `SHARD=1/3` y `SHARD=2/3`. Con `VIEW=768x1024` (o cualquier
ancho×alto) el bot juega en otra pantalla; está pasado en 320×568, 360×640, 768×1024 y 1024×1366.

**Pantallas y memoria.** En teléfono el juego ocupa la pantalla tal cual. A partir de 560 px de ancho (tabletas)
se dibuja sobre un lienzo virtual de 540 px y se amplía entero para llenar la pantalla, sin franjas. La barra
superior se encoge sola en pantallas estrechas (hasta 320 px). Los dibujos ya pintados se guardan con un tope de
memoria (unos 22 megapíxeles): al pasarse, se sueltan los que llevan más tiempo sin usarse, para que iOS no
cierre la app tras muchas reparaciones seguidas.

### Equilibrio

`tools/balance.js` juega cientos de partidas con los datos reales del juego y tres perfiles (experto, medio y
novato; el experto está calibrado con una partida real). Con los números actuales:

| | Experto | Medio | Novato |
|---|---|---|---|
| Nivel 5 de fama (microsoldadura) | día 11 | día 15 | día 30 |
| Nivel 6 de fama (reballing) | día 19 | día 28 | día 52 |
| Tienda en la avenida | día 16 | día 22 | día 43 |
| Centro técnico | día 26 | día 37 | día 69 |
| Gran centro de reparación (último local) | día 35 | día 51 | más de 90 |
| Primera maestría de oro | día 34 | día 46 | día 66 |
| Tercera sucursal | día 62 | más de 90 | más de 90 |
| Impagos de alquiler en 90 días | 0 | 0 | 0,1 |

Con el reparto de tiempos del simulador, el experto tarda unas 10 horas de juego en llegar al último local
(antes de ampliar la gama eran menos de 8 hasta no tener nada que comprar) y más de 20 en abrir la tercera sucursal;
después quedan las maestrías de oro de los 20 aparatos y los objetivos de fama.

Antes de cambiar un precio, un umbral de fama o un alquiler, pásalo por el simulador: las reglas de flujo están
copiadas de `js/main.js`, así que si cambian allí hay que cambiarlas también en `tools/balance.js`.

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

La app añade a la web lo que se espera de una app: el **botón atrás** de Android cierra la hoja abierta, sale del
banco o minimiza (nunca pierde la partida), **vibración** al atornillar, soltar piezas o cobrar (se apaga en
Menú › Vibración), barras del sistema con iconos claros sobre el fondo oscuro, y al pasar a segundo plano guarda
la partida y detiene el reloj de los encargos urgentes. Usa los plugins `@capacitor/app` y `@capacitor/haptics`.

`npm run sync` hace lo mismo sin abrir el IDE. Tras cualquier cambio en `js/`, `css/` o `index.html` hay que
volver a sincronizar: la app lleva la web dentro, no la descarga.

**Antes de publicar**

`npm run preflight` repasa el proyecto y dice, con ✘, qué impide subir la app y con qué comando se arregla.
Los datos que solo tú tienes se ponen de una vez con `tools/release.js`, que los escribe en todos los sitios
(`js/config.js`, `Info.plist`, `strings.xml`, las páginas públicas, `app-ads.txt` y los números de versión):

```bash
node tools/release.js --owner "Nombre o empresa" --email contacto@dominio \
     --ios-app ca-app-pub-…~… --ios-rewarded ca-app-pub-…/… --ios-interstitial ca-app-pub-…/… \
     --android-app ca-app-pub-…~… --android-rewarded ca-app-pub-…/… --android-interstitial ca-app-pub-…/…
npm run preflight      # ¿queda algo?
npm run sync           # lleva los cambios a ios/ y android/
node tools/release.js --version 1.0.1 --build 2   # en cada actualización
```

1. **Identificador de la app.** Es `net.siblingsthree.fixitnow`. Si registras otro, cámbialo en
   `capacitor.config.json`, en Xcode (*Signing & Capabilities*, donde también se elige el equipo) y en
   `android/app/build.gradle` (`applicationId` y `namespace`).
2. **AdMob.** El proyecto lleva los identificadores de **prueba** de Google. Crea en AdMob una app por plataforma
   y, en cada una, un bloque «con recompensa» y otro «intersticial»; pásalos a `tools/release.js`. En *Privacidad y mensajes* crea el
   mensaje de RGPD y el aviso previo de seguimiento de iOS: la app ya los muestra antes del primer anuncio y deja
   cambiarlos en Menú › Privacidad y ayuda. Los anuncios se limitan a contenido «con orientación parental»
   (`admob.maxRating` en `js/config.js`). En la app no existe el anuncio simulado de la web: sin AdMob no hay recompensa.
   `Info.plist` lleva las 50 redes SKAdNetwork que publica Google para AdMob (guía de iOS, «3p-skadnetworks»);
   conviene repasar esa lista en cada actualización, porque Google la cambia.
3. **Páginas públicas.** Las tiendas piden una política de privacidad, una dirección de ayuda y una forma de
   borrar la cuenta sin instalar la app. Son `privacy.html`, `support.html` y `delete-account.html`, en español
   e inglés, y las sirve el mismo servidor que el juego: `/privacy`, `/support` y `/delete-account`.
   El juego las enlaza desde Menú › Privacidad y ayuda y desde la hoja de la cuenta.
4. **Cuenta.** La app permite crear cuenta, así que también permite borrarla (Menú › Cuenta › «Borrar mi cuenta»),
   como exige Apple, y desde la web, como exige Google.
5. **Servidor.** `server/worker.mjs` es la copia del Worker de Cloudflare que sirve la web, las páginas públicas
   y la API de partidas (`/api/…`, en KV). Si cambias de dominio, cámbialo también en `apiBase` de `js/config.js`.

6. **Ficha de las tiendas.** `store/` trae las capturas en los tamaños que piden Apple y Google, el icono y el
   gráfico de funciones de Google Play, y `store/ficha.md` con todos los textos para copiar: nombre, subtítulo,
   descripciones, palabras clave, notas para la revisión, etiquetas de privacidad, seguridad de los datos y
   cuestionario de edad. `npm run preflight` comprueba tamaños y longitudes.

Iconos y pantallas de arranque salen de `node tools/make-icons.js` (icono maestro en `icons/icon-1024.png`).

## Arquitectura

| Fichero | Contenido |
|---|---|
| `js/core.js` | utilidades, guardado (localStorage), sonido sintetizado (WebAudio) |
| `js/art.js` | primitivas de dibujo: PCB con pistas, chips, tornillos, soldaduras, personas, tienda |
| `js/hero.js` | vistas 3D (axonométricas) de cada aparato sobre el mostrador |
| `js/devices2.js` | más aparatos y averías (ratón, altavoz, consola de sobremesa) |
| `js/devices3.js` | router, reloj y dron; averías por líquido; cubeta de ultrasonidos y cámara térmica |
| `js/devices4.js` | teclado mecánico, cafetera de cápsulas y auriculares de diadema |
| `js/devices5.js` | PC de sobremesa, robot aspirador y tablet |
| `js/devices6.js` | consola retro de cartuchos, tarjeta gráfica y televisor |
| `js/devices7.js` | averías de final de partida en aparatos ya existentes: chips de carga y reballing (BGA) |
| `js/shop.js` | productos, locales, sucursales, servicios, mejoras, decoración, maestría, parte del día y objetivos — **datos** |
| `js/talk.js` | diálogos, personalidades de cliente y textos de reseñas |
| `js/devices.js` | aparatos (piezas, dependencias, dibujo), averías y herramientas — **datos** |
| `js/engine.js` | `Job`: reglas de desmontaje, diagnóstico, soldadura, prueba, puntuación y solucionador |
| `js/config.js` | dirección de la API e identificadores de anuncios |
| `js/services.js` | mejoras por vídeo, capa de anuncios y cliente de la partida en la nube |
| `js/guide.js` | manuales de taller (textos y generación de pasos), lecciones de los primeros días y consejos |
| `js/main.js` | escenas (mostrador / taller), entrada táctil, HUD y menús |

Añadir un aparato o una avería es añadir datos: cada fichero `js/devicesN.js` trae la ficha del aparato
(`def`), sus averías (`G.faults.push`), su vista 3D del mostrador (`G.hero.add`) y sus textos de manual (`G.man`).
El solucionador (`Job.solve`) da las pistas del juego y valida automáticamente que el encargo tiene solución.

## Hoja de ruta tras el MVP

1. Arte: retratos y tienda con ilustración realista (los clientes actuales son semirrealistas).
2. Gestos: hacer palanca deslizando, zoom con pellizco, arrastrar piezas a la bandeja.
3. Más aparatos (auriculares, tablet, monitor, patinete) y encargos de empresa por lotes.
4. Economía: equilibrar con datos de jugadores reales los precios de locales, servicios y productos.
5. Empaquetado nativo iOS (Capacitor), háptica y Game Center.
