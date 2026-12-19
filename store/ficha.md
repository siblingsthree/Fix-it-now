# Ficha de tienda — Fix It Now

Textos listos para copiar en App Store Connect y Google Play Console. Los bloques marcados con «máx.» los mide `npm run preflight`: si cambias un texto y se pasa, te avisa.

Las imágenes de esta carpeta salen del juego real con `node tools/store-shots.js` (vuelve a lanzarlo si cambia el aspecto del juego).

| Carpeta / fichero | Tamaño | Dónde se sube |
| --- | --- | --- |
| `ios-6.9/` | 1320 × 2868 | App Store · iPhone 6,9" (obligatorio) |
| `ios-6.5/` | 1284 × 2778 | App Store · iPhone 6,5" (opcional; si no lo subes, Apple reduce las de 6,9") |
| `ipad-13/` | 2064 × 2752 | App Store · iPad 13" (obligatorio mientras la app admita iPad) · Google Play · tabletas de 7" y 10" |
| `android/` | 1080 × 1920 | Google Play · teléfono |
| `play-icon-512.png` | 512 × 512 | Google Play · icono |
| `play-feature-1024x500.png` | 1024 × 500 | Google Play · gráfico de funciones |

El icono de la App Store no se sube aparte: va dentro de la app (1024 × 1024, sin transparencia).

## Textos comunes

### Nombre · máx. 30
```text
Fix It Now: Taller técnico
```
En la App Store el nombre tiene que ser único. Si «Fix It Now: Taller técnico» estuviera cogido, alternativas: `Fix It Now: Repara y gana`, `Fix It Now – Mi taller`.

### Subtítulo (App Store) · máx. 30
```text
Repara móviles y consolas
```

### Descripción breve (Google Play) · máx. 80
```text
Abre tu taller: diagnostica, desmonta y repara móviles, consolas y ordenadores.
```

### Texto promocional (App Store) · máx. 170
```text
Entra un cliente con la consola rota. ¿Cuánto le cobras? Destornillador, multímetro, soldador… y a ver si das con la avería antes de que se canse de esperar.
```

### Palabras clave (App Store) · máx. 100
```text
reparar,simulador,tienda,electrónica,soldar,técnico,arreglar,ordenador,negocio,gestión,pc,tycoon
```
Sin espacios y sin repetir palabras del nombre o del subtítulo (Apple ya las indexa).

### Descripción · máx. 4000
```text
Tienes un destornillador, un puesto diminuto en el barrio y un cliente en la puerta con el mando roto. A partir de ahí, el taller es tuyo.

ATIENDE
Cada cliente llega con un aparato y te cuenta lo que le pasa… a su manera. Unos lo explican bien, otros se equivocan y alguno calla lo que hizo. Escucha, decide qué avería presupuestas y pon precio: de amigo, justo o caro. Si te pasas, regatean o se van.

DESMONTA
Lleva el aparato al banco y ábrelo de verdad: tornillo a tornillo, tapa a tapa, conector a conector. Las piezas van a la bandeja y luego hay que volver a montarlo todo. Si fuerzas algo sin la herramienta adecuada, lo rompes y lo pagas tú.

ENCUENTRA LA AVERÍA
Mide con el multímetro, mira las soldaduras con la lupa, busca el componente que se calienta con la cámara térmica. A veces lo que cuenta el cliente y lo que hay dentro no coinciden, y a veces aparece una segunda avería que nadie mencionó. Tú decides si avisas, la arreglas de regalo o la dejas.

REPARA
Limpia, cambia piezas, suelda manteniendo el pulso, baña placas mojadas en la cubeta de ultrasonidos y, cuando llegues lejos, rehaz las bolas de un chip con la estación de reballing. Prueba el aparato antes de entregarlo: las chapuzas vuelven con el cliente enfadado.

HAZ CRECER EL NEGOCIO
· 20 aparatos: bombillas, mandos, móviles, tabletas, portátiles, consolas portátiles, de sobremesa y retro, PC con su placa y su gráfica, televisores, drones, robots aspiradores y más.
· Más de 100 averías distintas, cada una con su forma de encontrarla.
· 15 herramientas que abren reparaciones cada vez más difíciles.
· 5 locales, del puesto de barrio al gran centro de reparación, con alquiler que pagar.
· Servicios (recogida a domicilio, exprés, datáfono, garantía, aprendiz), productos para vender en el mostrador y decoración.
· Clientes habituales, encargos urgentes, reseñas, quien pide fiado y días especiales: ola de calor, tormenta, estreno del juego del año…
· Manual de taller de cada aparato, para cuando no sepas por dónde empezar.

SIN PRISAS NI TRAMPAS
· Gratis y completo. Solo hay una compra, opcional: «Sin anuncios», un pago único que quita el anuncio entre días y te da ya las mejoras que se consiguen con vídeo.
· Los vídeos son voluntarios: los ves si quieres una mejora del taller o calmar a un cliente enfadado. A partir del tercer día puede salir un anuncio al pasar de un día al siguiente, nunca a mitad de una reparación.
· Se juega sin conexión y sin registrarse. Si quieres, crea una cuenta (solo un nombre de usuario y una contraseña) para guardar la partida y seguirla en otro dispositivo.

Todos los aparatos y marcas del juego son inventados.
```

## Datos de la ficha

| Campo | Valor |
| --- | --- |
| Categoría | Juegos › Simulación (App Store: secundaria Puzles) |
| Precio | Gratis |
| Idioma | Español (España). El juego solo está en español |
| Contiene anuncios | Sí |
| Compras dentro de la app | Sí: una, «Sin anuncios» (no consumible, 3,99 €). Cómo crearla, más abajo |
| URL de la política de privacidad | `https://fix-it-now.tiny-field-1173.workers.dev/privacy` |
| URL de soporte | `https://fix-it-now.tiny-field-1173.workers.dev/support` |
| URL para borrar la cuenta (Google Play la pide) | `https://fix-it-now.tiny-field-1173.workers.dev/delete-account` |
| Copyright | `© 2026` + el titular que pusiste con `node tools/release.js --owner` |
| Identificador | `net.siblingsthree.fixitnow` (iOS y Android) |
| Dispositivos | iPhone y iPad (vertical) · teléfonos y tabletas Android 7.0 o posterior |

Antes de pegar las tres URL en las consolas, ábrelas en el navegador: tienen que cargar y mostrar tu nombre y tu correo, no `[[TITULAR]]` ni `[[CORREO]]`.

## Notas para la revisión de Apple (App Review › Notes)

```text
No hace falta iniciar sesión para jugar: la cuenta es opcional y solo guarda la partida (nombre de usuario y contraseña, sin correo).

Cuenta de prueba: no es necesaria. Se puede crear una al momento en Menú (☰) › Cuenta.

Borrar la cuenta desde la app: Menú (☰) › Cuenta › Borrar mi cuenta (con la sesión iniciada). También en la web: https://fix-it-now.tiny-field-1173.workers.dev/delete-account

Anuncios (Google AdMob):
- Vídeos con recompensa que el jugador pide: Tienda › Taller › Mejoras con vídeo, y el botón «Calmar a…» del resumen de un encargo con reseña de 1 o 2 estrellas.
- Un anuncio intersticial al pulsar «Abrir mañana» en el resumen del fin del día, a partir del final del tercer día, como mucho uno cada 4 minutos y nunca a mitad de una reparación. No hay banners.
- El aviso de consentimiento y el de seguimiento (ATT) aparecen la primera vez que se va a mostrar un anuncio, nunca al abrir la app.

Compra dentro de la app: «Sin anuncios» (net.siblingsthree.fixitnow.noads, no consumible). Se compra en Menú (☰) › Quitar anuncios o en Tienda › Taller › Sin anuncios. Quita el intersticial y da las tres mejoras con vídeo. «Restaurar compras» está en la misma pantalla y en Menú › Privacidad y ayuda. Para ver el intersticial sin esperar tres días de juego basta con jugar hasta el final del día 3.

Política de privacidad y opciones de privacidad de los anuncios dentro de la app: Menú (☰) › Privacidad y ayuda.

Todos los aparatos, marcas y logotipos que aparecen son ficticios y dibujados por nosotros.
```

## Privacidad de la app (App Store Connect › App Privacy)

La app recoge datos por dos vías: el SDK de anuncios de Google (AdMob) y la cuenta opcional del juego.

| Tipo de dato | ¿Quién? | Finalidad | ¿Vinculado al usuario? | ¿Seguimiento? |
| --- | --- | --- | --- | --- |
| Identificadores › ID de dispositivo | AdMob | Publicidad de terceros, analítica | Sí | Sí (solo si el jugador acepta el aviso de seguimiento) |
| Datos de uso › Interacción con el producto | AdMob | Publicidad de terceros, analítica | Sí | Sí |
| Datos de uso › Datos publicitarios | AdMob | Publicidad de terceros, analítica | Sí | Sí |
| Ubicación › Ubicación aproximada (deducida de la IP) | AdMob | Publicidad de terceros | Sí | Sí |
| Diagnóstico › Fallos, rendimiento y otros | AdMob | Analítica, funcionamiento de la app | No | No |
| Identificadores › ID de usuario (nombre de usuario) | Cuenta del juego | Funcionamiento de la app | Sí | No |
| Contenido del usuario › Contenido del juego (partida guardada) | Cuenta del juego | Funcionamiento de la app | Sí | No |

Las filas de AdMob siguen la guía de Google «Apple privacy details» para el SDK de anuncios; repásala antes de enviar, porque Google la actualiza: `https://developers.google.com/admob/ios/privacy/data-disclosure`.

No se recogen: nombre real, correo, teléfono, contactos, fotos, datos de salud, datos de pago ni ubicación exacta.

## Seguridad de los datos (Google Play Console › Contenido de la app)

- ¿La app recoge o comparte datos de usuario? **Sí**.
- ¿Se cifran en tránsito? **Sí** (todo va por HTTPS).
- ¿Se puede pedir que se borren? **Sí**: dentro de la app y en la URL de borrado de arriba.

| Tipo de dato | Recogido | Compartido | Obligatorio | Finalidad |
| --- | --- | --- | --- | --- |
| IDs de dispositivo u otros (ID de publicidad) | Sí | Sí (Google AdMob) | Sí | Publicidad, analítica, prevención de fraude |
| Actividad en la app › Interacciones en la app | Sí | Sí (Google AdMob) | Sí | Publicidad, analítica |
| Ubicación aproximada (deducida de la IP) | Sí | Sí (Google AdMob) | Sí | Publicidad |
| Información y rendimiento de la app › Registros de fallos y diagnósticos | Sí | Sí (Google AdMob) | Sí | Analítica |
| Información personal › IDs de usuario (nombre de usuario de la cuenta) | Sí | No | Opcional | Funciones de la app, gestión de la cuenta |
| Actividad en la app › Otro contenido generado por el usuario (partida guardada) | Sí | No | Opcional | Funciones de la app |

- Declaración de ID de publicidad: **Sí, la app usa el ID de publicidad** (finalidad: publicidad). El permiso `com.google.android.gms.permission.AD_ID` lo añade el SDK de AdMob.
- Anuncios: **Sí, contiene anuncios**.

## Clasificación por edades

**Público objetivo (Google Play): 13 años o más.** No marques franjas de menos de 13: el juego no es para niños pequeños y los anuncios no están configurados como contenido infantil; marcarlas obligaría a cumplir el programa de familias.

Respuestas del cuestionario (Apple e IARC de Google):

| Pregunta | Respuesta |
| --- | --- |
| Violencia (de cualquier tipo) | No |
| Contenido sexual o desnudos | No |
| Lenguaje soez | No |
| Drogas, alcohol o tabaco | No |
| Juegos de azar, reales o simulados | No |
| Miedo o terror | No |
| Contenido médico | No |
| Navegación web sin restricciones | No |
| Contenido generado por usuarios visible para otros | No |
| Chat o mensajes entre usuarios | No |
| Comparte la ubicación con otros usuarios | No |
| Compras digitales | Sí |
| Publicidad | Sí |
| Pensada para niños (categoría Kids / Familias) | No |

Resultado esperable: 4+ en la App Store y PEGI 3 en Google Play. Los anuncios que muestra AdMob están limitados a la clasificación «PG» (apta con supervisión) desde el propio juego.

## Compra «Sin anuncios»

Hay que crearla en las dos tiendas con **el mismo identificador** que lleva el juego (`js/config.js`, `iap.noAds`):

| Campo | Valor |
| --- | --- |
| Identificador del producto | `net.siblingsthree.fixitnow.noads` |
| Tipo | No consumible (App Store) · Producto integrado en la aplicación, compra única (Google Play) |
| Nombre de referencia | Sin anuncios |
| Precio | 3,99 € (escalón de precio de la tienda; IVA incluido) |
| Nombre visible | Sin anuncios |
| Descripción | Quita el anuncio entre días y te da ya las tres mejoras con vídeo. |
| Compartir en familia (Apple) | Opcional; recomendable activarlo |

- **App Store Connect:** antes tienes que tener firmado el **acuerdo de apps de pago** (Negocio › Acuerdos) con los datos bancarios y fiscales; sin él, la app no recibe el producto ni en TestFlight. Crea el producto en *Monetización › Compras dentro de la app*, añade una captura de la pantalla «Sin anuncios» para la revisión y, la primera vez, adjúntalo a la versión que envíes a revisión.
- **Google Play Console:** necesita un perfil de pagos. Se crea en *Monetizar › Productos › Productos integrados en la aplicación*. Google Play solo deja crear productos cuando ya has subido una compilación que use la facturación (la build con este cambio).
- **Pruebas:** en TestFlight la compra es gratis (sandbox). En Android, añade tu cuenta como tester de licencias en *Configuración › Pruebas de licencia*.
- Si cambias el identificador, cámbialo también en `js/config.js`.

## Otras preguntas que hacen las consolas

| Pregunta | Respuesta |
| --- | --- |
| Cifrado (export compliance, Apple) | La app solo usa el cifrado estándar del sistema (HTTPS). Ya va declarado en la app (`ITSAppUsesNonExemptEncryption = NO`), así que Apple no vuelve a preguntarlo |
| ¿Usa el identificador de publicidad (IDFA)? | Sí, para mostrar anuncios de AdMob, y pide permiso con el aviso de seguimiento |
| Derechos de contenido | Todo el contenido es propio; no hay contenido de terceros |
| App de noticias, salud, finanzas, administración pública (Google) | No |
| Acceso para la revisión (Google) | Toda la app es accesible sin credenciales |
