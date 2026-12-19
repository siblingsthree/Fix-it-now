/* Fix It Now — diálogos, personalidades y reseñas */
(function () {
  'use strict';
  const G = window.G;
  const fill = (t, v) => t.replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? v[k] : m));
  const T = (G.talk = {});
  T.say = (pool, v) => fill(G.pick(pool), v);

  // personalidades: cambian el tono y lo dispuestos que están a pagar (gen)
  T.pers = {
    majo: { gen: 0.06, tag: ['Me han hablado muy bien de este taller.', 'Sin prisa, ¿eh? Cuando puedas.', 'Qué gusto que aún quede gente que arregla cosas.', ''] },
    prisa: { gen: 0.12, tag: ['Lo necesito para ayer.', 'Tengo el coche en doble fila, dime algo rápido.', '¿Me lo puedes hacer ahora mismo?', 'Si es para hoy, mejor que mejor.'] },
    tacano: { gen: -0.16, tag: ['Y que no me salga por un ojo de la cara, ¿eh?', 'Si cuesta más que uno nuevo, ni lo toques.', 'En internet he visto que la pieza vale dos euros.', 'A ver qué me cobras…'] },
    tecnico: { gen: 0, tag: ['Yo creo que es un condensador, pero tú sabrás.', 'He estado mirando foros y no me aclaro.', 'He visto tres tutoriales y no me he atrevido.', 'Será una chorrada, seguro.'] },
    despistado: { gen: 0.03, tag: ['Bueno, creo. La verdad es que no me acuerdo bien.', 'Ah, y no encuentro el cargador, por si lo necesitas.', 'Igual ya venía así, no sabría decirte.', 'No sé ni cuándo lo compré.'] }
  };
  T.hello = ['Hola, buenas. ', '¡Buenas! ', 'Hola. ', 'Perdona, una cosa. ', 'Buenos días. ', 'Hola, ¿se puede? ', '¡Hombre, por fin un taller abierto! ', 'Hola, vengo por recomendación. ', 'Buenas tardes. ', 'A ver si me puedes ayudar. '];

  T.accept = {
    low: ['¿Solo {p} €? ¡Así da gusto! Adelante.', '¿{p} €? Te lo traigo todo a partir de ahora.', '¡{p} €! Eso es un precio de amigo. Hecho.', 'Pues {p} € me parece un regalo. Dale.'],
    fair: ['Me parece bien, {p} €. ¿Cuándo estará?', '{p} €, correcto. Adelante.', 'Vale, {p} €. Me fío de ti.', 'Es lo que me esperaba: {p} €. Hazlo.'],
    high: ['Es caro… pero lo necesito. Adelante, {p} €.', 'Uf, {p} €. En fin, hazlo.', '{p} €… Espero que quede perfecto por ese precio.', 'Me duele, pero vale: {p} €.']
  };
  T.haggle = ['¿{p} €? Ni hablar. ¿Me lo dejas en {f} €?', '{p} € es un atraco. Te doy {f} € y gracias.', '¿Cuánto? No, no. {f} € como mucho.', 'Por {p} € me compro otro. ¿{f} € y cerramos?'];
  T.haggleOk = ['Eso ya es otra cosa. Trato hecho.', 'Así sí. Adelante.', 'Vale, nos entendemos.'];
  T.walk = ['Pues me lo llevo a otro sitio. Adiós.', 'Entonces nada. Ya preguntaré por ahí.', 'Qué poca cintura. Hasta luego.'];
  T.tooMuch = ['¿{p} €? Por ese precio ni me lo pienso. Adiós.', '¿{p} €? Ya, claro. Me lo llevo a otro sitio.', '{p} €… Mejor lo dejamos. Hasta luego.'];
  T.think = ['Uf, me lo tengo que pensar. Gracias.', 'Lo consulto en casa y te digo algo.', 'Ahora mismo no me viene bien. Gracias igualmente.'];
  T.declined = ['Vaya… Bueno, gracias por mirarlo de todas formas.', 'Qué pena. ¿Sabes de alguien que lo arregle?', 'Bueno, al menos has sido sincero.', 'Jo. Pues nada, gracias.'];

  T.done = {
    abandoned: ['Entonces… ¿me lo devuelves tal cual? Qué decepción.', '¿Y para esto he esperado? Devuélvemelo.', 'O sea, que está igual que cuando vine. Estupendo.'],
    broken: ['¡Pero si sigue igual! Así no pienso pagarte nada.', 'Esto no funciona. No te voy a pagar por nada.', '¿Me tomas el pelo? Sigue roto.'],
    perfect: ['¡Como nuevo! Mil gracias, quédate con la vuelta.', '¡Qué maravilla! Toma, y un extra por el buen trabajo.', 'Impecable. Voy a contárselo a todo el barrio.', '¡Funciona mejor que cuando lo compré! Toma, para un café.'],
    good: ['Funciona. Gracias por el arreglo.', 'Perfecto, justo lo que necesitaba.', 'Muy bien. Hasta la próxima avería.', 'Estupendo, gracias.'],
    sloppy: ['Funciona… pero menuda chapuza. Te pago menos.', 'Va, pero aquí hay marcas que antes no estaban. Te descuento.', 'Funcionar, funciona. Pero esto no vale lo acordado.']
  };

  // el cliente vuelve: {sym} es el síntoma de la avería nueva
  T.back = {
    screws: ['Se oía algo suelto dentro y a los dos días hizo "chas". Ahora: «{sym}». ¿Dónde están los tornillos que faltaban?', 'Lo abrió mi cuñado y dice que faltan tornillos. Algo se movió, hizo cortocircuito y ahora: «{sym}».', '¡Sonaba como una maraca! Y ayer dejó de ir: «{sym}». Esto no venía así.'],
    cold: ['Funcionó tres días. Luego a ratos. Y ahora: «{sym}». En otro taller me dicen que la soldadura estaba "fría".', 'Iba y venía según le diese el aire, hasta que hizo un chispazo. Ahora: «{sym}».', 'Una semana me ha durado tu arreglo. Una. Y encima ahora: «{sym}».'],
    extra: ['Me lo diste por bueno y a los tres días: «{sym}». En otro sitio me dicen que eso ya estaba así cuando lo abriste. ¿No lo viste?', 'Arreglaste una cosa y te callaste otra. Ahora: «{sym}». Eso se avisa.', 'Dos días. Dos. Y ahora «{sym}». Me dicen que se veía a simple vista al abrirlo.'],
    damage: ['Desde que me lo devolviste hacía cosas raras, y ahora: «{sym}». Aquí dentro hay algo chamuscado.', 'Me lo diste "arreglado" y con una pieza marcada. Ha acabado de romperse: «{sym}».', 'Ya me pareció que algo crujía. Pues se ha roto del todo: «{sym}».']
  };
  T.back.junk = ['Sonaba algo dentro cuando me lo diste… y al tercer día echó humo. Ahora: «{sym}».', 'Tú mismo viste que había algo suelto ahí dentro. Pues ha hecho corto: «{sym}».', 'Hacía «clonc» al moverlo. Ayer hizo «fssst». Y ahora: «{sym}».'];
  T.back.helper = ['Me lo arregló tu aprendiz y ha durado dos días. Otra vez: «{sym}».', 'Lo que hizo el chaval no ha aguantado: «{sym}». Esta vez lo quiero hecho por ti.', 'Pagué un arreglo y me llevé una chapuza del aprendiz. Otra vez lo mismo: «{sym}».'];
  T.backFixed = ['Bueno. Esta vez parece que sí. Gracias por dar la cara.', 'Vale, ahora funciona. Pero me has hecho venir dos veces.', 'Al menos lo has arreglado sin cobrarme. Algo es algo.'];
  T.backRefund = ['Es lo mínimo. No pienso volver.', 'Pues el dinero y adiós muy buenas.', 'Gracias por nada. Que conste que lo voy a contar.'];

  /* ---------- cobro: despistes, listillos y fiados ---------- */
  T.shortP = { tacano: 0.4, despistado: 0.25, prisa: 0.12, majo: 0.07, tecnico: 0.08 };   // prob. de pagar de menos
  T.fiadoP = { tacano: 0.14, despistado: 0.18, prisa: 0.1, majo: 0.08, tecnico: 0.06 };   // prob. de pedir fiado
  T.honestP = { tacano: 0.4, despistado: 0.7, prisa: 0.6, majo: 0.88, tecnico: 0.75 };    // prob. de que el fiado pague
  T.shortCaught = ['Ay, perdona, me habré liado con los billetes. Toma.', 'Uy, es verdad. Qué cabeza la mía. Aquí está el resto.', 'Vaya, no cuela… digo, perdona, toma lo que falta.', '¿Ah, sí? Juraría que estaba todo. Toma, toma.'];
  T.shortFalse = ['¿Me estás llamando ladrón? Cuéntalo otra vez: está justo.', 'Está todo, lo he contado dos veces. Qué desconfianza.', 'Oye, que yo no engaño a nadie. Ahí está hasta el último euro.'];
  T.fiadoAsk = ['Uy… me he dejado la cartera en casa. ¿Me lo apuntas y te lo pago la semana que viene?', 'Ahora mismo ando justo. ¿Me fías hasta que cobre? Soy de fiar, pregunta en el barrio.', 'No llevo suelto y el cajero está roto. ¿Te lo pago el próximo día que pase?', '¿Te importa apuntármelo? El viernes cobro y me paso sin falta.'];
  T.fiadoThanks = ['¡Gracias! Ya no queda gente así. Te lo pago en cuanto pueda.', 'Eres un sol. Me paso esta semana, palabra.', 'Te debo una. Bueno, te debo eso y una.'];
  T.fiadoNo = ['Vaya… Pues nada, a ver qué llevo encima. Qué poca confianza.', 'Hombre, tampoco es para ponerse así. Toma.', 'Bueno, bueno. Rasco de aquí y de allá… ahí tienes.'];
  T.debtBack = ['¡Hola otra vez! Lo de la otra vez lo tengo presente, ¿eh? Pero mira qué me ha pasado ahora.', 'Buenas… Sí, ya sé que te debo lo del otro día. Es que tengo otra urgencia.', 'Antes de que digas nada: no me he olvidado de lo que te debo. Pero se me ha roto otra cosa.'];
  T.debtPaysNow = ['Tienes toda la razón. Toma, y perdona el retraso.', 'Claro, claro, que para eso he venido. Aquí lo tienes.', 'Faltaría más. Cuentas claras. Toma.'];
  T.debtDodge = ['Uf, es que hoy tampoco llevo… ¿Me arreglas esto y te lo pago todo junto?', 'Justo hoy he salido sin nada. Arréglamelo y te lo doy todo de golpe, que así es más fácil.', 'Es que estoy esperando un ingreso. Hazme esto y lo liquidamos todo a la vez.'];
  T.debtLeaves = ['Pues vaya. Ya me buscaré otro taller con más mano izquierda.', 'Qué manera de tratar a un cliente. Ahí te quedas.', 'Tranquilo, que no pienso volver.'];
  T.debtPays = ['Aquí tienes: esto y lo que te debía. Gracias por fiarte de mí.', 'Todo junto, como prometí. Y un extra por la paciencia.', 'Cuentas saldadas. No todo el mundo se fía así; no lo olvidaré.'];
  T.debtRuns = ['Mira, te dejo {p} € y lo demás… ya si eso. ¡Tengo prisa!', 'Hoy solo llevo {p} €. El resto te lo traigo. Seguro. Hasta luego.', 'Toma {p} € a cuenta. Lo otro lo hablamos, ¿vale? ¡Adiós!'];

  // rasgos que exige la frase: quien habla de su nieto no puede tener veinte años
  T.traits = (fault, line) => {
    const t = {};
    if (/nieto|marido|añitos|un cajón/i.test(line)) t.old = true;
    else if (/fin de grado|Mi personaje|partidas|Mi hermano|mi hermana|cuarenta muertes/i.test(line)) t.old = false;
    else if (fault.dev === 'remote') t.old = Math.random() < 0.7;
    if (/Mi marido/.test(line)) t.fem = true;
    return t;
  };

  /* ---------- averías que se confunden entre sí ---------- */
  const GROUPS = { bulb: ['bulb-led', 'bulb-driver'], remote: ['remote-cells', 'remote-spring', 'remote-ir'], laptop: ['laptop-bat', 'laptop-jack'],
    watch: ['watch-battery', 'watch-wet'], rtr: ['router-cap', 'router-jack'], drone: ['drone-motor', 'drone-sand'],
    pad: ['pad-battery', 'pad-usb'], hh: ['hh-battery', 'hh-usb'], phone: ['phone-battery', 'phone-sub'], spk: ['spk-battery', 'spk-usb'],
    mobo: ['mobo-cap', 'mobo-fet'], lheat: ['laptop-fan', 'laptop-dust'], hheat: ['hh-fan', 'hh-dust'], cheat: ['con-fan', 'con-dust'], pad2: ['pad-drift', 'pad-sticky'] };
  Object.keys(GROUPS).forEach((g) => GROUPS[g].forEach((id) => { const f = G.faultById(id); if (f) f.grp = g; }));
  const CAUSE = { 'bulb-led': 'LED fundido', 'bulb-driver': 'Driver averiado', 'remote-cells': 'Pilas agotadas', 'remote-spring': 'Contactos sulfatados', 'remote-ir': 'LED infrarrojo',
    'laptop-jack': 'Conector de carga (resoldar)', 'mobo-cap': 'Condensador hinchado', 'mobo-fet': 'MOSFET en corto', 'laptop-fan': 'Ventilador roto (cambiar)', 'laptop-dust': 'Polvo acumulado (limpiar)', 'hh-fan': 'Ventilador roto (cambiar)', 'hh-dust': 'Polvo acumulado (limpiar)',
    'con-fan': 'Ventilador roto (cambiar)', 'con-dust': 'Polvo acumulado (limpiar)', 'pad-drift': 'Joystick gastado (cambiar)', 'pad-sticky': 'Suciedad pegajosa (limpiar)', 'mouse-dirty': 'Sensor sucio (limpiar)',
    'router-dust': 'Polvo acumulado (limpiar)', 'router-ant': 'Antena interna partida', 'router-cap': 'Condensador seco', 'router-jack': 'Conector de alimentación', 'watch-wet': 'Corrosión por agua (ultrasonidos)',
    'watch-motor': 'Motor de vibración', 'drone-motor': 'Motor quemado', 'drone-battery': 'Batería de vuelo hinchada', 'drone-sand': 'Arena en la controladora (limpiar)', 'phone-wet': 'Corrosión por líquido (ultrasonidos)', 'laptop-wet': 'Corrosión por café (ultrasonidos)' };
  G.causeName = (f) => f.cause || CAUSE[f.id] || G.devices[f.dev].byId[[].concat(f.part)[0]].name;
  G.partCost = (f) => (f.fix === 'reflow' || f.fix === 'clean' ? 0 : G.devices[f.dev].byId[[].concat(f.part)[0]].price);
  T.diagWait = ['Vale, ábrelo. Pero no me lo destroces, ¿eh?', 'Mira lo que quieras, yo espero aquí.', '¿Y eso se cobra? Bueno, mira a ver.', 'Ábrelo, ábrelo. A ver qué sorpresa hay.'];

  /* ---------- segunda avería, compradores y venta cruzada ---------- */
  T.extraYes = ['Ya que está abierto, arréglalo todo.', 'Uf… Vale, hazlo. Mejor ahora que dentro de un mes.', 'Gracias por avisar. Adelante con las dos cosas.', 'Si hay que hacerlo, se hace. Dale.'];
  // no era la avería que presupuestaste: le llamas para cambiar el precio
  T.wrongYes = ['Vaya… Bueno, si es eso, arréglalo.', 'Pues si no hay otra, adelante. Gracias por llamar.', 'Mejor que me lo digas antes. Hazlo.', 'Vale, pero que quede bien, ¿eh?'];
  T.wrongNo = ['¿Ahora me dices otro precio? No, eso no lo pago.', 'Me dijiste otra cosa. Por más no me interesa.', 'Uf, no. Por ese dinero me compro otro.', 'Lo que hablamos, y si no, me lo llevo como está.'];
  T.returned = ['Pues nada, me lo llevo así. Gracias por avisar, al menos.', 'Lo pensaré con calma. Gracias por ser claro.', 'Por ese precio prefiero dejarlo. Gracias igualmente.'];
  T.extraNo = ['No, no. Solo lo que hablamos.', 'Eso ya lo miraré otro día. Arregla lo primero.', '¿Más dinero? Ni hablar: lo acordado y ya.', 'Déjalo como está, con lo otro me vale.'];
  /* ---------- aparato manoseado: ya lo abrió alguien antes (el cliente, su cuñado u otro taller) y se nota al destaparlo ----------
     Quien lo confiesa lo dice al llegar; quien lo niega («ahí no ha tocado nadie») se resiste más a pagar el estropicio.
     Lo que viene de otro taller llega peor (dos o tres estropicios), pero sacarlo adelante da fama. */
  T.botchP = { tecnico: 0.5, despistado: 0.26, tacano: 0.24, majo: 0.16, prisa: 0.14 };       // prob. de que lo haya abierto en casa
  T.botchTellP = { tecnico: 0.8, majo: 0.75, prisa: 0.5, despistado: 0.3, tacano: 0.25 };     // prob. de que lo confiese
  T.botchLieP = { tacano: 0.6, prisa: 0.3, tecnico: 0.3, despistado: 0.1, majo: 0.1 };        // si calla: prob. de que además lo niegue
  T.botchTold = {
    screws: ['Lo abrí yo para echar un ojo y al cerrarlo me sobraron tornillos.', 'Lo he abierto yo antes. Algún tornillo se me fue rodando debajo del sofá.', 'Mi cuñado lo estuvo abriendo y dice que «con menos tornillos también aguanta».'],
    stripped: ['Intenté abrirlo con un cuchillo de untar y ahora los tornillos ni giran.', 'Le metí el destornillador que tenía por casa. Igual no era el suyo.', 'Mi cuñado apretó los tornillos «a conciencia». Ya no hay quien los saque.'],
    plug: ['Lo abrí siguiendo un vídeo, lo cerré igual que estaba… y ahora va peor.', 'Lo he abierto yo antes, espero no haberla liado. Había un cablecito que no sé si era así.', 'Mi cuñado, que es muy manitas, lo abrió. Desde entonces hace menos todavía.'],
    loose: ['Lo desmonté yo y no supe volver a montarlo: lo que me sobró va en la bolsita.', 'Empecé a arreglarlo con un vídeo y me quedé a medias. Te traigo las piezas aparte.', 'Mi cuñado lo abrió y me lo devolvió así, con una pieza en una bolsa.'],
    cover: ['Lo abrí yo y la tapa… la tapa ya no sé dónde la he puesto.', 'Le quité la tapa para mirar y el perro se la llevó al jardín. No ha vuelto.', 'Mi cuñado lo abrió en su casa y me lo ha devuelto sin la tapa. Dice que «así ventila».'],
    solder: ['Le di yo un punto de estaño con el soldador de mi cuñado, por si acaso.', 'Ya lo intenté soldar yo. Igual me pasé un poco con el estaño.', 'Un vecino le repasó una soldadura «para asegurar». No sé si ayudó.'],
    flux: ['Le eché un bote entero de limpiacontactos que tenía mi cuñado. Ahora está pegajoso.', 'Vi en un vídeo que con pegamento se arreglaba. Le puse bastante.', 'Lo limpié por dentro con un producto de la cocina. Igual no era el indicado.'],
    junk: ['Lo abrí yo y desde que lo cerré suena algo dentro cuando lo muevo.', 'Lo he tenido abierto en la mesa del salón. Ahora hace ruido de sonajero.', 'Mi cuñado lo abrió y al cerrarlo se le cayó algo dentro. No sabe el qué.'],
    chewed: ['Le di con el destornillador que tenía a mano hasta que dejó de agarrar. Creo que a un tornillo ya no le queda cabeza.', 'Mi cuñado le metió el taladro con una punta que «más o menos» valía.', 'Intenté abrirlo y un tornillo se quedó redondo. Ya ni engancha.'],
    scratch: ['Lo abrí haciendo palanca con un cuchillo de cocina. Se ha quedado un poco… marcado.', 'Le quité la tapa con un destornillador plano. La carcasa ha sufrido, lo sé.', 'Mi cuñado lo abrió con una lima de uñas. Mira cómo ha quedado el canto.'],
    // la pista: según cómo se estropeó
    trace: { sulfate: ['Tenía polvo por dentro y lo lavé con agua y jabón. Lo dejé secar… una tarde entera.', 'Lo limpié por dentro con un trapo mojado. Desde entonces, ni una luz.'],
      screw: ['Lo abrí y al cerrarlo me sobraba un tornillo largo: lo puse donde entró. Desde entonces ni enciende.', 'Mi cuñado lo montó y dice que los tornillos «son todos iguales». Ya no arranca.'],
      pad: ['Quise cambiarle yo una pieza con el soldador de mi cuñado. Algo se despegó de la placa.', 'Le di calor a una pieza para quitarla y salió… con un trocito de placa pegado.'] }
  };
  // qué cuenta primero quien confiesa, si ha hecho varias
  T.botchOrder = ['loose', 'cover', 'trace', 'junk', 'scratch', 'chewed', 'stripped', 'flux', 'plug', 'screws', 'solder'];
  T.botchLie = ['Y que conste que ahí no ha metido mano nadie.', 'Está tal cual salió de la caja: nunca se ha abierto.', 'Eso no lo ha tocado nadie, ¿eh? Te lo digo ya.'];
  T.botchShop = ['Vengo de otro taller: lo abrieron, dijeron que no tenía arreglo y me lo devolvieron así.', 'En la tienda del centro comercial lo tuvieron dos semanas. No pudieron y encima me cobraron por mirarlo.', 'Ya ha pasado por otro taller: me lo dieron con un «imposible» y un tique.', 'En otro sitio me dijeron que comprara uno nuevo. Me lo han devuelto peor de como lo llevé.', 'Lo llevé a uno que arregla «de todo». De todo menos esto, se ve.'];
  T.botchShopTail = { cover: ' Ni la tapa me han devuelto.', loose: ' Lo que les sobró me lo dieron en una bolsita.', junk: ' Y ahora suena algo dentro.', stripped: ' Dicen que los tornillos «venían así».', flux: ' Huele a producto que tira para atrás.', chewed: ' Y algún tornillo ya no hay quien lo saque.', scratch: ' Y mira cómo me han dejado la carcasa.', trace: ' Y ahora, encima, ni enciende.' };
  T.botchYes = { yes: ['Normal, si lo lié yo. Cóbrame lo que sea.', 'Ya te lo avisé… Arréglalo y me lo sumas.', 'Me lo merezco por meterme donde no sé. Adelante.'],
    lie: ['Bueno… puede que mi cuñado lo abriera un momento. Súmalo, anda.', 'Vale, vale: lo abrí yo. No se lo cuentes a nadie y cóbramelo.', '¿Eso se nota? Pues sí, fui yo. Arréglalo.'],
    shop: ['Encima de que no lo arreglan, me lo destrozan. Súmalo, qué remedio.', 'Lo sabía. Déjalo bien y me lo cobras: allí no vuelvo.', 'Menudos chapuzas. Adelante, arréglalo todo.'],
    '': ['Ah… no sabía que estuviera así. Arréglalo y me lo sumas.', 'Si ya venía tocado, que quede bien. Súmalo.', 'Pues será de cuando lo abrió mi cuñado. Adelante.'] };
  T.botchNo = { yes: ['Eso ya estaba así y me ha funcionado igual. Déjalo como vino.', 'No, no: yo te pedí lo otro. Eso se queda como está.'],
    lie: ['¿Manipulado? Eso lo habrás hecho tú. No pienso pagar ni un euro más.', 'Ahí no ha tocado nadie. Si falta algo, no es cosa mía: déjalo como estaba.', 'Qué casualidad… Arregla lo que hablamos y ya.'],
    shop: ['Eso que lo pague el otro taller, no yo. Déjalo como vino.', 'Bastante me han sacado ya los otros. Solo lo que hablamos.'],
    '': ['Así estaba y así se queda. Solo lo que hablamos.', 'No me cobres más cosas, que nos conocemos. Déjalo como vino.'] };
  T.botchMust = ['Si no hay otra forma de que funcione… súmalo.', 'Pues claro que lo quiero funcionando. Cóbralo, qué remedio.', 'Hombre, entero lo necesito. Adelante.'];
  T.buyAsk = ['Hola, ¿tenéis {n}?', 'Buenas. Busco {n}, ¿te queda?', 'Me han dicho que aquí vendéis {n}.', 'Una pregunta rápida: ¿tienes {n}?', 'Vengo solo a por {n}, si tienes.'];
  T.buyThanks = ['¡Justo lo que buscaba! Gracias.', 'Perfecto, me lo llevo.', 'Qué bien, me ahorras ir al centro comercial.', 'Genial. Toma, cóbrate.'];
  T.buyNone = ['Vaya. Otra vez será.', 'Qué pena. Miraré en otro sitio.', 'Pues nada… A ver si lo traes.', 'Lástima. Pensaba que lo tendrías.'];
  T.upYes = ['Pues mira, sí. Me lo llevo también.', 'Venga, ya que estoy aquí.', 'Buena idea, me hacía falta.', 'Ponlo en la cuenta.'];
  T.upNo = ['No, gracias. Con el arreglo me vale.', 'Hoy no, que voy justo.', 'Otro día, gracias.', 'Ya tengo, gracias.'];
  T.cardPay = ['Te pago con tarjeta.', '¿Tienes datáfono? Perfecto.', 'Con tarjeta, que no llevo suelto.'];

  T.urgent = ['Y lo necesito para YA: pago lo que haga falta.', 'Me corre muchísima prisa, espero aquí mismo. Te pago un extra.', 'Tengo el coche en doble fila: si me lo haces ahora, te doy un plus.', 'Lo necesito en diez minutos. No es broma. Pago más.'];
  T.urgentNoDiag = ['No tengo tiempo para que lo abras «a ver»: dime un precio.', 'Nada de mirar con calma: precio y a trabajar.'];
  T.late = ['Llegas tarde. Te pago lo normal, y gracias.', 'Ya no llego… Te pago lo justo, el extra era por la prisa.'];
  T.regHello = ['¡Hola otra vez! ', 'Aquí me tienes de nuevo. ', 'Ya sabes que solo me fío de ti. ', '¡Mi técnico de confianza! ', 'Otra vez yo, lo siento. '];

  /* ---------- reseñas ---------- */
  T.review = {
    5: ['Rápido, limpio y a buen precio. Así da gusto.', 'Me lo dejó como nuevo. Volveré seguro.', 'Un profesional de los que ya no quedan.', 'Lo iba a tirar y ahora funciona perfecto. Recomendadísimo.', 'Trato de diez y arreglo impecable.', 'Me explicó la avería sin tomarme por tonto. Cinco estrellas.'],
    4: ['Buen trabajo, sin más historias.', 'Funciona y el precio fue razonable.', 'Correcto y rápido. Repetiría.', 'Bien arreglado, aunque no es barato.'],
    3: ['Funciona, pero se nota que lo han abierto.', 'Cumple, aunque esperaba más cuidado.', 'Ni fu ni fa. Arreglado está.', 'El arreglo bien; el precio, regular.'],
    2: ['Me lo devolvió con marcas que no tenía.', 'Funciona de milagro. Bastante chapuza.', 'No pudo arreglarlo. Al menos no me cobró.', 'Caro para lo que es.'],
    1: ['Me lo devolvió igual de roto. Tiempo perdido.', 'No vayáis. A mí me lo dejó peor.', 'Una estafa. Ni funcionó ni dio explicaciones.', 'Sigue sin funcionar y encima con malas caras.'],
    back1: ['Me "arregló" el aparato y a la semana estaba PEOR. Tuve que reclamar el dinero.', 'Le faltaban tornillos por dentro. A la semana, cortocircuito. Huid.', 'Chapuza con garantía de volver. Me devolvió el dinero, eso sí.'],
    back3: ['Tuve que volver porque falló al poco, pero lo arregló gratis y pidió disculpas.', 'El primer arreglo duró poco. El segundo, en garantía, bien. Regular.', 'Dos viajes para una reparación. Al menos respondió.'],
    fiado: ['Me dejó pagar otro día sin conocerme. Gente así ya no queda.', 'Iba sin cartera y me fió sin pegas. Clienta para siempre.'],
    accused: ['Me acusó de pagarle de menos delante de todo el mundo. Estaba justo.', 'Buen arreglo, pero me trató de ladrón al cobrar. Qué necesidad.'],
    debtout: ['Por una tontería que le debía no quiso ni atenderme.', 'Muy poca mano izquierda con los clientes de siempre.'],
    cheap: ['¡Y encima baratísimo! No sé cómo le salen las cuentas.', 'Precio de amigo sin conocerme de nada. Un diez.'],
    pricey: ['Buen arreglo, pero se sube a la parra con los precios.', 'Funciona, sí. Pero menudo sablazo.'],
    shop: ['Tenían justo lo que buscaba y sin tener que ir al centro.', 'Además de arreglar, venden cosas útiles. Muy apañado.', 'Entré a por un cable y salí encantado con el trato.'],
    honest: ['Encontró otro fallo, me avisó y no me cobró de más. Honradez de la buena.', 'Me arregló una segunda cosa sin cobrarla. Así se gana a un cliente.'],
    rescue: ['En otro taller me lo dieron por imposible. Aquí, arreglado en una tarde.', 'Venía de otro sitio hecho un desastre y me lo ha dejado perfecto. Ya sé a dónde volver.', 'Dos talleres antes que este. Solo aquí supieron qué le pasaba.'],
    botch: ['Lo había abierto yo y lo dejé hecho un cristo. Me lo arregló todo sin cobrarme el estropicio.', 'Arregló mi chapuza de regalo y ni me echó la bronca. Un profesional.', 'Yo la lié abriéndolo y él lo dejó como nuevo, sin sablazo.']
  };
  T.review.helperOk = ['Me lo arregló el aprendiz, y bien. Buen equipo.', 'Lo hizo el chico nuevo y sin pegas. Se nota que le enseñan.'];
  T.review.helperBad = ['Se lo dejaron al aprendiz y me lo devolvió roto. No vuelvo.', 'El dueño ni lo miró: lo hizo el chaval y lo ha dejado peor.', 'Lo llevé a arreglar y practicaron con él. Roto del todo.'];
  /* ---------- el aprendiz ---------- */
  T.helperLeave = ['Vale, pues se lo dejo al chaval. Luego me paso a por él.', '¿El aprendiz? Bueno… mientras funcione. Vuelvo más tarde.', 'Sin problema. Lo recojo cuando esté.'];
  T.helperSay = {
    ok: ['Hecho, jefe. Ha pagado y se ha ido tan contento.', 'Listo. Este ya me lo sé de memoria.', 'Entregado. Lo he probado dos veces antes de cerrarlo.', 'Ya está, jefe. Sin un tornillo de más.'],
    wrong: ['Jefe, el parte decía “{was}” y no es eso: es “{is}”. No me he atrevido a tocarlo.', 'No era “{was}”, era “{is}”. Eso no estaba presupuestado, así que se lo he devuelto tal cual.'],
    fixed: ['El parte decía “{was}”, pero era “{is}”. Lo he arreglado por lo pactado.', 'No era “{was}”, jefe: “{is}”. Ya está hecho, al precio que le dijiste.'],
    broken: ['Jefe… se me ha ido la mano y ya no tiene arreglo.', 'Lo he montado y no enciende. Antes al menos hacía algo. Lo siento.', 'Algo ha hecho «crac» al abrirlo. Se lo he tenido que devolver roto.']
  };
  // el cliente enfadado al que calmaste (vídeo o «Sin anuncios»): reseña de 3 ★
  T.review.calm = ['No salió como esperaba, pero me lo explicó todo y me trató bien. Le daré otra oportunidad.', 'Hubo un problema, aunque el técnico dio la cara y se disculpó. Eso se agradece.',
    'Regular. Eso sí, atento y honesto cuando algo falla.', 'Me fui mosqueado, pero luego me llamó para explicármelo. Al menos da la cara.'];
  T.review.regular = ['Vuelvo siempre. Por algo será.', 'Mi taller de confianza desde hace tiempo.', 'Ya ni pregunto precio en otro sitio.'];
  G.rating = (s) => { const r = (s.reviews || []).slice(-10); return r.length ? r.reduce((a, x) => a + x.s, 0) / r.length : null; };
  // clientes que entran al día según la valoración media
  G.dayCapFor = (s) => { const n = (s.reviews || []).length, a = G.rating(s); return n < 3 ? 4 : a >= 4.6 ? 6 : a >= 4 ? 5 : a >= 3.2 ? 4 : a >= 2.4 ? 3 : 2; };
  G.fmtRating = (a) => (a == null ? '–' : a.toFixed(1).replace('.', ','));
})();
