/* Fix It Now — manual de taller (por aparato, páginas y averías) y lecciones de los primeros días.
   Solo datos y lógica: lo que se enseña sale de los mismos aparatos, averías y solucionador que usa el juego,
   así que el manual no puede quedarse desfasado. Las pantallas se pintan en main.js. */
(function () {
  'use strict';
  const G = window.G;
  const toolName = (id) => (G.toolById(id) || { name: id }).name;
  const low = (s) => s.charAt(0).toLowerCase() + s.slice(1);
  const plural = (n, one, many) => (n === 1 ? one : n + ' ' + many);
  const partsOf = (f) => [].concat(f.part);

  /* ---------- qué es cada pieza, en cristiano ---------- */
  const DEV = {
    bulb: 'Lo más sencillo que entra al taller: una pequeña fuente (el driver) y un disco con los LED. Perfecta para aprender a abrir, mirar y cambiar una pieza.',
    remote: 'Pilas, una placa y un LED que manda luz invisible a la tele. Casi siempre son las pilas… o lo que las pilas han ensuciado al sulfatarse.',
    mouse: 'Una placa con dos interruptores, una rueda y un cable. Es un aparato de mucho uso mecánico: falla lo que se pulsa o se dobla.',
    mobo: 'La placa base, fuera de la caja. Aquí no hay tapa que abrir: los componentes están a la vista y casi todo va soldado. La pila es la misma que se cambia con la placa dentro.',
    laptop: 'Todo apretado bajo una tapa con muchos tornillos. Sus puntos débiles: el calor, la batería y el conector de carga.',
    speaker: 'Un altavoz, una batería y una placa pequeña. Se abre haciendo palanca en la rejilla.',
    router: 'Pasa años encendido las 24 horas: lo matan el polvo, el calor y los condensadores secos.',
    pad: 'Joysticks que se gastan, una batería y un puerto de carga. Ojo: sus tornillos son Torx (estrella), piden el kit de precisión.',
    handheld: 'Una consola entera en la mano: batería grande, ventilador y puerto USB‑C. Tornillos tri‑punta: kit de precisión.',
    phone: 'Piezas pequeñas unidas por cintas planas («flex»). Todo va por conectores y tornillos diminutos: paciencia y pinzas.',
    console: 'Fuente, ventilador y placa bajo una tapa con tornillos Torx. Lo que más la mata es el polvo; lo más delicado, el puerto HDMI.',
    watch: 'Lo más pequeño del taller: batería, motor de vibración y una placa del tamaño de una moneda.',
    drone: 'Cuatro motores, una batería y una controladora de vuelo. Los motores van por fuera; lo demás, bajo la carcasa.'
  };
  const PART = {
    'bulb:driver': 'La «fuente» de la bombilla: convierte la corriente del enchufe en la que aguantan los LED. Si muere, al disco no le llega nada.',
    'bulb:disc': 'La placa redonda con los puntos amarillos, que son los LED: los que dan la luz. Van en fila, así que si uno se funde se apagan todos.',
    'bulb:plug': 'El cable que lleva la corriente del driver al disco de LED.',
    'bulb:diffuser': 'La cúpula blanca que reparte la luz. Sale con la mano, sin tornillos.',
    'remote:pcb': 'La placa: lee qué botón pulsas y se lo dice al LED infrarrojo.',
    'mouse:pcb': 'La placa del ratón, con el sensor óptico que «ve» la mesa. Si se llena de pelusa, el puntero va a saltos.',
    'speaker:pcb': 'La placa que recibe la música por Bluetooth y la amplifica para el altavoz.',
    'router:pcb': 'La placa del router: reparte Internet por cable y por WiFi. Se calienta mucho y atrae el polvo.',
    'drone:pcb': 'El cerebro que mantiene el dron estable en el aire. Es muy sensible a la arena y al salitre.',
    'router:jack': 'Donde se enchufa el alimentador. Va soldado a la placa: si se rompe su contacto, no entra corriente.',
    'router:cap': 'Un «depósito» de electricidad que mantiene estable la corriente. Cuando se seca, el router se reinicia al calentarse.',
    'drone:m': 'Uno de los cuatro motores que mueven las hélices. Si uno se quema, ese lado no empuja y el dron despega torcido.',
    'drone:mPlug': 'Los cables que alimentan ese motor. Se desconectan antes de sacarlo.',
    'drone:battery': 'La batería de vuelo. Entrega mucha energía en poco tiempo: sufre, se hincha y entonces el dron aterriza solo.',
    pcb: 'La placa principal: el «cerebro» donde va todo conectado. Casi nunca se cambia entera; se repara o se cambia lo que lleva encima.',
    ir: 'La «bombillita» de la punta. Emite una luz que no vemos y que la tele entiende como órdenes.',
    spring: 'Los muelles y chapas que tocan las pilas. Si una pila suelta líquido, se cubren de una costra verde y dejan de hacer contacto.',
    cells: 'Las pilas. Lo primero que se comprueba siempre: se gastan y, olvidadas, sueltan líquido.',
    batCover: 'La tapita de las pilas: sale con el dedo.',
    usb: 'El conector por donde entra el cargador. Sufre cada tirón de cable: se dobla por dentro o se quema un pin.',
    stick: 'La palanca que mueves con el pulgar. Dentro lleva unas pistas de carbón que se gastan con el uso: por eso el personaje «se mueve solo».',
    battery: 'Guarda la energía. Con los años aguanta cada vez menos y puede hincharse. Nunca se pincha ni se dobla.',
    batPlug: 'El conector de la batería. Regla de oro: es lo primero que se desconecta antes de tocar nada más.',
    fan: 'Saca el calor del aparato. Si se llena de polvo o se rompe, el aparato se calienta y se apaga solo para no quemarse.',
    fanPlug: 'El cablecito que da corriente al ventilador.',
    camera: 'El «ojo» del móvil: lente y sensor en una sola pieza. Un golpe basta para rajarla y que salga todo negro.',
    camPlug: 'La cinta plana (flex) que une la cámara a la placa. Es delicada: se levanta con pinzas o con la palanca.',
    sub: 'Una plaquita aparte con el conector de carga. Buena noticia: se cambia entera, sin soldar.',
    subPlug: 'La cinta plana (flex) que une la placa de carga con la placa base.',
    shield: 'Una chapa metálica que protege los conectores de la placa. Hay que quitarla para poder desconectar la batería.',
    jack: 'Donde enchufas el cargador. Va soldado a la placa y, de tanto tirón, sus soldaduras se acaban agrietando.',
    ram: 'La memoria de trabajo del ordenador. Va encajada en una ranura: sale con la mano, sin tornillos ni soldadura.',
    fet: 'Un interruptor electrónico que prepara la corriente del procesador. Cuando falla se queda «pegado» (en corto) y suele oler a quemado.',
    c: 'Un condensador de bote: un pequeño «depósito» de electricidad. Con el calor se seca por dentro y la tapa se abomba: se ve a simple vista.',
    m: 'Un condensador cerámico, del tamaño de un grano de arroz. Si se agrieta hace cortocircuito y la fuente del PC se protege.',
    cmos: 'La pila de botón que mantiene la hora y la configuración mientras el PC está apagado.',
    bios: 'El chip que guarda el programa de arranque. Si una actualización se corta a medias, el PC enciende pero no da imagen.',
    heatsink: 'Un bloque de aluminio que enfría los componentes que tiene debajo.',
    sw: 'El botoncito que hace «clic» debajo de cada tecla. Tras millones de pulsaciones rebota y marca dos clics en vez de uno.',
    enc: 'La pieza que cuenta los pasos de la rueda. Gastada, pierde pasos o cuenta hacia atrás.',
    cable: 'El cable USB. Se parte por dentro justo donde sale de la carcasa, de tanto doblarse.',
    cabPlug: 'El conector del cable en la placa: se suelta con los dedos.',
    drv: 'El altavoz propiamente dicho: un cono que vibra. Si el cono se raja o su bobina se corta, suena roto o no suena.',
    drvPlug: 'El cable que lleva el sonido de la placa al altavoz.',
    hdmi: 'El conector del cable de la tele. Sus pines son finísimos y se doblan al enchufar a ciegas.',
    psu: 'La fuente de alimentación: convierte la corriente del enchufe en los 12 V con los que trabaja la consola.',
    psuPlug: 'El conector que lleva la corriente de la fuente a la placa.',
    ant: 'La antena: una plaquita con una pista de cobre. Si la pista se parte, el WiFi apenas sale de la habitación.',
    antPlug: 'El cable fino que une la antena con la placa. Se suelta con pinzas.',
    motor: 'Un motorcito con un peso descentrado: al girar hace vibrar el reloj.',
    motPlug: 'El conector del motor de vibración.'
  };
  const KIND = {
    cover: 'Una tapa: protege el interior. Hay que retirarla para llegar a lo que hay debajo.',
    plug: 'Un conector: une una pieza con la placa. Se desconecta antes de retirar la pieza.',
    board: 'La placa principal: el «cerebro» donde va todo conectado.',
    module: 'Una pieza que se puede sustituir.'
  };
  const stem = (id) => id.replace(/\d+/g, '').replace(/^(stick|sw)[LR]$/, '$1');

  /* ---------- qué le pasa al aparato en cada avería (why) y qué se ve al mirar la pieza (see) ---------- */
  const FAULT = {
    'bulb-led': { why: 'Los LED del disco van en fila, como las luces de Navidad antiguas: si uno se funde, corta el paso a todos y la bombilla no da luz.', see: 'uno de los LED tiene un punto negro de quemado' },
    'bulb-driver': { why: 'El driver es la pequeña fuente que alimenta los LED. Cuando su condensador se seca, la corriente llega a tirones: por eso parpadea antes de apagarse.', see: 'el condensador del driver (el bote azul) tiene la tapa abombada' },
    'remote-cells': { why: 'Las pilas se han gastado. Es la avería más frecuente y la más barata: por eso se comprueba siempre la primera.', see: 'las pilas están manchadas, con restos de líquido seco' },
    'remote-spring': { why: 'Una pila vieja soltó líquido y cubrió los contactos de una costra verdosa (sulfato). Esa costra no deja pasar la corriente aunque pongas pilas nuevas.', see: 'los contactos de las pilas tienen una costra verde' },
    'remote-ir': { why: 'El LED de la punta ya no emite. El mando tiene pilas y «piensa», pero no puede enviar la orden a la tele.' },
    'mobo-cmos': { why: 'La pila de botón que guarda la hora se ha agotado (dura unos cinco años). Cada vez que se apaga el PC, lo olvida todo.' },
    'laptop-ram': { why: 'El módulo de memoria ha fallado. El portátil avisa con tres pitidos porque, sin memoria, no puede ni mostrar un mensaje en pantalla.', sure: 'Los tres pitidos son inconfundibles: ningún otro fallo de este portátil avisa así.' },
    'laptop-bat': { why: 'La batería ya no retiene carga: en cuanto se quita el cargador, el portátil se queda sin energía.' },
    'laptop-fan': { why: 'El ventilador se ha roto y ya no mueve aire. El procesador se calienta en minutos y el portátil se apaga solo para no quemarse.', see: 'el ventilador tiene palas rotas' },
    'laptop-dust': { why: 'El ventilador funciona, pero una manta de polvo no le deja mover aire. El resultado es el mismo que si estuviera roto: calor y apagones. Buena noticia: no hace falta recambio.', see: 'el ventilador está cubierto de pelusa gris' },
    'laptop-jack': { why: 'El conector de carga sigue entero, pero las soldaduras que lo unen a la placa se han agrietado de tanto tirón. Por eso solo carga con el cable en cierta postura. No se cambia nada: se repasan las soldaduras.' },
    'laptop-wet': { why: 'El café se secó sobre la placa y la está corroyendo: deja una costra que une pistas que no deberían tocarse y se va comiendo el cobre. Hay que limpiarla a fondo cuanto antes.' },
    'pad-battery': { why: 'La batería del mando está muerta: ni da energía ni acepta carga.' },
    'pad-usb': { why: 'El puerto de carga está dañado por dentro: el cargador no hace contacto, así que la batería nunca llega a cargarse.', see: 'el conector tiene una marca de quemado y una grieta' },
    'pad-drift': { why: 'Las pistas de carbón de un joystick se han gastado. El mando cree que la palanca está inclinada aunque nadie la toque: eso es el «drift».' },
    'pad-sticky': { why: 'Se derramó algo dulce dentro y, al secarse, lo ha dejado todo pegajoso. Los botones bajan pero no vuelven a subir. No se cambia nada: se limpia.', see: 'la placa está cubierta de una capa de suciedad pegajosa' },
    'hh-battery': { why: 'La batería está agotada de tantos ciclos y se ha hinchado: por eso dura tan poco y empuja la tapa desde dentro.', see: 'la batería está hinchada, como una almohada' },
    'hh-fan': { why: 'El ventilador está roto: hace ruido y no enfría, así que la consola se calienta y baja el rendimiento.', see: 'el ventilador tiene palas rotas' },
    'hh-dust': { why: 'El ventilador gira, pero el polvo acumulado lo frena y lo hace rugir. No se cambia nada: se limpia.', see: 'el ventilador está cubierto de pelusa gris' },
    'hh-usb': { why: 'El conector USB‑C baila porque está roto por dentro: el cargador no hace buen contacto.', see: 'el conector tiene una marca de quemado y una grieta' },
    'phone-battery': { why: 'La batería está degradada: dice tener un 30 %, pero en cuanto el móvil le pide un esfuerzo se viene abajo y se apaga.' },
    'phone-sub': { why: 'La plaquita donde va el conector de carga está dañada: enchufas el cargador y la corriente no pasa de ahí.', see: 'la placa de carga tiene una marca de quemado y óxido junto al conector' },
    'phone-camera': { why: 'Un golpe ha roto el módulo de cámara. El resto del móvil funciona: solo falla el «ojo».', see: 'la lente de la cámara está rajada' },
    'phone-wet': { why: 'Entró líquido y, al secarse, dejó sales sobre la placa. Esa costra conduce la corriente por donde no debe y el móvil no arranca.' },
    'mobo-cap': { why: 'Un condensador de bote se ha secado con el calor. Ya no estabiliza la corriente y el PC se reinicia cuando más trabaja.', see: 'la tapa del condensador está abombada en vez de plana' },
    'mobo-fet': { why: 'Un MOSFET se ha quedado «pegado»: deja pasar toda la corriente sin control. La fuente lo nota y se niega a arrancar.', see: 'hay una marca negra de quemado sobre el MOSFET (está bajo el disipador)' },
    'mobo-mlcc': { why: 'Un condensador cerámico diminuto se ha agrietado y hace cortocircuito en la línea de 12 V. La fuente detecta el corto y se apaga al instante.', see: 'una grieta finísima cruza el condensador' },
    'mobo-bios': { why: 'La actualización dejó a medias el programa de arranque y el chip se ha dañado. La placa enciende, pero no sabe cómo empezar.', see: 'el chip tiene una pequeña quemadura y una grieta', sure: 'El síntoma lo delata: dejó de dar imagen justo después de actualizar la BIOS.' },
    'mouse-dirty': { why: 'Pelusa y pelos tapan el sensor que «ve» la mesa: el ratón pierde la referencia y el puntero salta. No se cambia nada: se limpia.', see: 'la placa y el sensor están llenos de pelusa' },
    'mouse-cable': { why: 'El cable se ha partido por dentro justo donde sale del ratón, de tanto doblarse. Según la postura, conecta o no.', see: 'el cable está pelado, con los hilos de cobre al aire' },
    'mouse-click': { why: 'Un microinterruptor está gastado: su lámina rebota y manda dos pulsaciones cuando tú has hecho una.' },
    'mouse-wheel': { why: 'El codificador de la rueda está gastado: pierde pasos o los cuenta al revés, y la página salta hacia atrás.' },
    'spk-driver': { why: 'El cono del altavoz está rajado. En lugar de mover el aire limpio, vibra a destiempo y suena rasgado.', see: 'el cono del altavoz está rajado' },
    'spk-battery': { why: 'La batería está agotada del todo: ya no acepta carga, así que no enciende ni con el cargador puesto.' },
    'spk-usb': { why: 'El puerto de carga no deja pasar la corriente: el cargador está enchufado, pero a la batería no le llega nada.' },
    'con-fan': { why: 'El ventilador está roto. La consola intenta enfriarse, no puede y se apaga sola para no quemarse.', see: 'el ventilador tiene palas rotas' },
    'con-dust': { why: 'Años de polvo han tapado el ventilador: gira a tope (por eso ruge) y aun así no enfría. No se cambia nada: se limpia.', see: 'el ventilador está cubierto de pelusa gris' },
    'con-psu': { why: 'La fuente de alimentación ha muerto: del enchufe sale corriente, pero a la consola no le llega ni un voltio.' },
    'con-hdmi': { why: 'Los pines del puerto HDMI están doblados: la consola funciona, pero la imagen no sale hacia la tele.', see: 'dentro del conector hay un pin doblado y una marca de quemado', sure: 'Si enciende y no da imagen, es el HDMI: es la única avería de esta consola con ese síntoma.' },
    'router-dust': { why: 'Una manta de polvo no deja respirar a la placa: se calienta, se protege bajando la velocidad y el WiFi va a tirones. No se cambia nada: se limpia.', see: 'la placa está cubierta de polvo' },
    'router-ant': { why: 'La pista de cobre de la antena interna se ha partido. El router emite, pero la señal no sale de la caja.', see: 'la antena tiene la pista partida' },
    'router-cap': { why: 'El condensador que estabiliza la corriente se ha secado. En cuanto el router se calienta, la tensión baila y se reinicia.', see: 'la tapa del condensador está abombada' },
    'router-jack': { why: 'El conector del alimentador tiene el contacto roto por dentro: la corriente no entra y no se enciende ni una luz.' },
    'watch-battery': { why: 'La batería está muy degradada: se llena enseguida, pero se vacía igual de rápido.' },
    'watch-motor': { why: 'La bobina del motorcito de vibración se ha cortado: el reloj da la orden, pero el motor no gira.' },
    'watch-wet': { why: 'Entró agua y dejó corrosión sobre la placa: une contactos que no deberían tocarse y el reloj hace cosas raras.' },
    'drone-motor': { why: 'Uno de los cuatro motores se ha quemado y no empuja. El dron se inclina hacia ese lado nada más despegar.' },
    'drone-battery': { why: 'La batería de vuelo está hinchada: ya no entrega energía suficiente y el dron aterriza solo por seguridad.', see: 'la batería está hinchada' },
    'drone-sand': { why: 'La arena y el salitre se han metido en la controladora: los sensores leen mal y el dron hace lo que quiere. No se cambia nada: se limpia.', see: 'la controladora está cubierta de arena' }
  };
  const TITLE = { 'mobo-mlcc': 'Condensador cerámico en corto', 'mouse-click': 'Microinterruptor gastado', 'mobo-cmos': 'Pila de la placa agotada', 'laptop-ram': 'Memoria RAM averiada' };

  if (G.man) { Object.assign(DEV, G.man.DEV); Object.assign(PART, G.man.PART); Object.assign(FAULT, G.man.FAULT); Object.assign(TITLE, G.man.TITLE); }

  /* ---------- despiece ---------- */
  function heldBy(dev, p) {
    const out = [], heads = {};
    dev.parts.filter((q) => q.kind === 'screw' && q.holds === p.id).forEach((q) => { heads[q.head] = (heads[q.head] || 0) + 1; });
    Object.keys(heads).forEach((h) => out.push(plural(heads[h], 'un tornillo', 'tornillos') + ' ' + G.HEADNAME[h] + (G.DRIVER[h] === 'precision' ? ' (kit de precisión)' : G.DRIVER[h] === 'security' ? ' (puntas de seguridad)' : '')));
    const locks = (p.locks || []).map((id) => dev.byId[id]).filter((q) => q.kind !== 'screw'), mods = locks.filter((q) => q.kind !== 'plug');
    locks.filter((q) => q.kind === 'plug').forEach((q) => out.push('«' + q.name + '»'));
    if (mods.length) out.push('antes hay que retirar ' + mods.map((q) => '«' + q.name + '»').join(' y '));
    if (p.pads) out.push(plural(p.pads.length, 'un punto', 'puntos') + ' de soldadura (' + G.HEAT[p.heat].name + ')');
    return out;
  }
  const toolList = (list) => { const n = (list || ['hand']).map((t) => low(toolName(t))); return n.length > 1 ? n.slice(0, -1).join(', ') + ' o ' + n[n.length - 1] : n[0]; };

  /* ---------- reparación paso a paso: la dicta el mismo solucionador que da las pistas ---------- */
  const stepCache = {};
  function steps(f) {
    if (stepCache[f.id]) return stepCache[f.id];
    const all = G.tools.map((t) => t.id), job = new G.Job(f, { rnd: () => 0 }), P = job.P, raw = [];
    for (let n = 0; n < 400; n++) {
      const s = job.solve(all); if (s.a === 'install') s.isNew = !!(job.tray[s.item] || {}).isNew;
      raw.push(s); if (s.a === 'deliver') break;
      const r = G.runStep(job, s); if (!r || (!r.ok && !r.done)) break;
    }
    // los tornillos de una misma pieza y los puntos de una misma soldadura se cuentan juntos
    const key = (s) => (s.a === 'unscrew' || s.a === 'screw' ? s.a + P[s.part].holds + P[s.part].head : s.a === 'desolder' || s.a === 'solder' ? s.a + s.part : null);
    const out = []; let tested = false;
    for (let i = 0; i < raw.length; i++) {
      const s = raw[i], k = key(s); let n = 1;
      while (k && i + 1 < raw.length && key(raw[i + 1]) === k) { n++; i++; }
      const p = s.part ? P[s.part] : null, nm = p ? '«' + p.name + '»' : '';
      let t;
      switch (s.a) {
        case 'unscrew': t = 'Quita ' + (n === 1 ? 'el tornillo' : 'los ' + n + ' tornillos') + ' de «' + P[p.holds].name + '» con: ' + low(toolName(s.tool)) + (s.tool === 'precision' || s.tool === 'security' ? ' (son ' + G.HEADNAME[p.head] + ')' : '') + '.'; break;
        case 'screw': t = 'Vuelve a poner ' + (n === 1 ? 'el tornillo' : 'los ' + n + ' tornillos') + ' de «' + P[p.holds].name + '».'; break;
        case 'unplug': t = 'Desconecta ' + nm + ' (' + toolList(G.plugTools(p)) + ').'; break;
        case 'plug': t = 'Vuelve a conectar ' + nm + '.'; break;
        case 'remove': t = p.nest ? 'Saca ' + nm + ' de la caja con: ' + toolList(p.tool) + '. Se queda abierta sobre la alfombrilla, a tamaño completo.'
          : (p.kind === 'cover' ? 'Retira ' : 'Saca ') + nm + ' con: ' + toolList(p.tool) + '.' + (s.part !== job.target ? '' : f.fix === 'clean' ? ' Va entera a la bandeja.' : ' Es la pieza averiada.'); break;
        case 'view': t = 'Toca la pestaña «' + job.dev.views[s.view].tab + '», encima del banco' + (s.view === job.dev.id ? ', para volver al PC.' : '.'); break;
        case 'desolder': t = s.tool === 'bga' ? 'Calienta ' + nm + ' con la estación de reballing hasta que las bolas de estaño se fundan (mantén pulsado).' : s.tool === 'hotair' ? 'Calienta ' + nm + ' con el aire caliente hasta fundir el estaño (mantén pulsado).' : 'Desuelda ' + (n === 1 ? 'el punto' : 'los ' + n + ' puntos') + ' de ' + nm + ' con el soldador (mantén pulsado en cada uno).'; break;
        case 'solder': t = (n === 1 ? 'Suelda ' + nm : 'Suelda los ' + n + ' puntos de ' + nm) + ' con: ' + low(toolName(s.tool)) + '. Mantén pulsado y suelta cuando la aguja esté en la zona verde.'; break;
        case 'clean': t = 'Limpia ' + nm + ' con la brocha y el isopropílico (mantén pulsado). Con un bote de aire comprimido va más rápido.'; break;
        case 'bath': t = 'Toca ' + nm + ' en la bandeja para meterla en la cubeta de ultrasonidos. La cubeta no cabe dentro del aparato: por eso había que sacar la pieza entera.'; break;
        case 'buy': t = 'Pide el recambio ' + nm + ' en «Recambios» (' + G.eur(p.price) + ').'; break;
        case 'install': t = p.nest ? 'Mete ' + nm + ' otra vez en el PC: tócala en la bandeja.' : (s.isNew ? 'Monta el recambio nuevo de ' : 'Vuelve a montar ') + nm + ': se coloca tocándolo en la bandeja.'; break;
        case 'test': t = tested ? 'Pulsa «Probar» otra vez, ya cerrado.' : 'Pulsa «Probar» antes de cerrar: si algo falla, aún lo tienes abierto.'; tested = true; break;
        default: t = 'Pulsa «Entregar».';
      }
      out.push(t);
    }
    stepCache[f.id] = out; return out;
  }

  /* ---------- cómo se confirma la avería ---------- */
  function checks(f) {
    const dev = G.devices[f.dev], ids = partsOf(f), p = dev.byId[ids[0]], d = FAULT[f.id] || {}, out = [];
    if (ids.length > 1) out.push('Puede ser cualquiera de estas piezas: ' + ids.map((id) => '«' + dev.byId[id].name + '»').join(', ') + '. Solo una está mal: compruébalas una a una.');
    if (f.fix === 'clean' && f.cleanTool === 'ultra') out.push('A simple vista, al abrir: manchas blanquecinas y verdosas sobre «' + p.name + '». Eso es corrosión.');
    else if (f.fix === 'clean') out.push('A simple vista, al abrir: ' + (d.see || 'la pieza está sucia') + '.');
    else if (f.fix === 'reflow') out.push(p.heat === 'bga' ? 'Con la lupa, mirando el chip de canto: algunas de las bolas de estaño que hay bajo «' + p.name + '» están agrietadas. Desde arriba no se ve nada.' : 'Con la lupa: las soldaduras de «' + p.name + '» tienen una grieta alrededor de la pata. A simple vista no se aprecia.');
    else if (p.defectLevel === 0) out.push('A simple vista, al abrir: ' + (d.see || 'la pieza tiene un daño evidente') + '.');
    else if (p.defectLevel === 1) out.push('Con la lupa (mantén el dedo sobre la pieza): ' + (d.see || 'se ve el daño') + '. A simple vista parece sana.');
    else if (p.defectLevel === 2) out.push('Solo al microscopio: ' + (d.see || 'se ve el daño') + '. Ni a simple vista ni con la lupa se aprecia.');
    else out.push('Por fuera no se nota nada: la pieza parece sana.');
    if (p.meter && f.fix !== 'clean') out.push('Con el multímetro: toca «' + p.name + '». Sana marca «' + p.meter.ok + '»; averiada, «' + p.meter.bad + '» y la pantalla se pone roja.');
    if (d.sure) out.push(d.sure);
    out.push('Con la cámara térmica, la pieza que falla aparece en rojo sin tener que medir nada.');
    return out;
  }
  // con qué se confirma, en una palabra (para la tabla de síntomas)
  function howSeen(f) {
    const p = G.devices[f.dev].byId[partsOf(f)[0]];
    if (f.fix === 'clean') return 'se ve al abrir';
    if (f.fix === 'reflow') return p.meter ? 'lupa o multímetro' : 'lupa';
    const eye = p.defectLevel === 0 ? 'se ve al abrir' : p.defectLevel === 1 ? 'lupa' : p.defectLevel === 2 ? 'microscopio' : '';
    return eye && p.meter && p.defectLevel > 0 ? eye + ' o multímetro' : eye || (p.meter ? 'multímetro' : 'por el síntoma');
  }
  const fixName = (f) => (f.fix === 'clean' ? (f.cleanTool === 'ultra' ? 'Baño de ultrasonidos' : 'Limpieza') : f.fix === 'reflow' ? (G.devices[f.dev].byId[partsOf(f)[0]].heat === 'bga' ? 'Reballing' : 'Resoldar') : 'Cambiar la pieza');

  G.guide = {
    devs: () => Object.keys(G.devices).map((id) => G.devices[id]).sort((a, b) => G.guide.tier(a) - G.guide.tier(b)),
    faults: (devId) => G.faults.filter((f) => f.dev === devId).sort((a, b) => a.tier - b.tier || a.price - b.price),
    tier: (dev) => Math.min.apply(null, G.faults.filter((f) => f.dev === dev.id).map((f) => f.tier)),
    intro: (dev) => DEV[dev.id] || '',
    // las piezas de la placa base y la gráfica de un PC llevan prefijo (mb., gc.): se buscan por su vista y su nombre de siempre
    part: (dev, p) => { const d = p.view || dev.id, id = p.bid || p.id; return PART[d + ':' + id] || PART[d + ':' + stem(id)] || PART[id] || PART[stem(id)] || KIND[p.kind]; },
    heldBy, toolList,
    covers: (dev) => dev.parts.filter((p) => p.kind === 'cover').sort((a, b) => a.under.length - b.under.length),
    title: (f) => TITLE[f.id] || G.causeName(f).replace(/ \((cambiar|limpiar|resoldar|ultrasonidos)\)$/, ''),
    why: (f) => (FAULT[f.id] || {}).why || '',
    fixName, checks, howSeen, steps,
    // averías que encajan con lo que cuenta el cliente: las del mismo síntoma y las que se confunden con ellas
    suspects: (devId, sym) => {
      const mine = G.faults.filter((f) => f.dev === devId), hit = mine.filter((f) => f.sym === sym), grp = hit.map((f) => f.grp).filter(Boolean);
      return mine.filter((f) => f.sym === sym || (f.grp && grp.includes(f.grp)));
    }
  };

  /* ---------- páginas generales: método, herramientas y vocabulario ---------- */
  G.guide.method = [
    ['Escucha el síntoma', 'Lo que cuenta el cliente ya descarta media lista. «No carga» no es lo mismo que «no enciende».'],
    ['Abre con cuidado', 'Primero todos los tornillos de la tapa; luego, la palanca. Si tiras con un tornillo puesto, marcas la pieza y pierdes una estrella.'],
    ['Mira antes de medir', 'Lo quemado, lo hinchado y lo sucio se ve a simple vista. Lo que no se ve, con lupa o microscopio.'],
    ['Mide lo que no se ve', 'El multímetro te dice si una pieza está bien sin desmontarla. Pantalla roja: ahí está el fallo.'],
    ['Repara solo lo que falla', 'Cada recambio lo pagas tú. Y si cambias una pieza que estaba bien, pierdes una estrella.'],
    ['Desconecta antes de tirar', 'Toda pieza con cable se desconecta primero. La batería, la primera de todas.'],
    ['Prueba antes de cerrar', 'Si algo falla, mejor enterarse con el aparato todavía abierto.'],
    ['Cierra con todos sus tornillos', 'Un tornillo que sobra es una estrella menos… y un aparato que puede volver en garantía.']
  ];
  G.guide.toolUse = {
    hand: 'Tapas a presión, conectores grandes y piezas que salen sin esfuerzo.',
    ph: 'Los tornillos de cruz de toda la vida.',
    spudger: 'Abre carcasas sin marcarlas y levanta baterías y conectores. Nunca se hace palanca con un destornillador.',
    precision: 'Tornillos pequeños: Phillips fino, Torx (estrella de seis puntas) y tri‑punta.',
    security: 'Tornillos antimanipulación, los que llevan un pivote en el centro para que no entre una punta normal. Los montan teles, consolas antiguas y pequeños electrodomésticos.',
    bga: 'Los chips grandes (gráficos, procesadores) no tienen patillas: van sobre cientos de bolitas de estaño. Cuando se agrietan, se levanta el chip, se rehacen las bolas y se vuelve a soldar. Gasta pasta de soldar.',
    tweezers: 'Conectores diminutos y piezas que no caben entre los dedos.',
    brush: 'Quita polvo, pelusa y suciedad pegajosa. Gasta alcohol isopropílico.',
    multimeter: 'Mide sin desmontar: toca una pieza y te dice si está bien. Con él dejas de cambiar piezas «por si acaso».',
    lupa: 'Para ver daños pequeños: pines doblados, conectores quemados y soldaduras agrietadas.',
    iron: 'Desuelda y suelda punto a punto las piezas que van soldadas a la placa. Gasta estaño.',
    hotair: 'Para los componentes diminutos (SMD), que el soldador no puede coger. Gasta pasta de soldar.',
    ultra: 'Arranca la corrosión que deja un líquido. La pieza se baña suelta, fuera del aparato. Gasta líquido limpiador.',
    thermal: 'Lo que falla se calienta: en la pantalla aparece en rojo. Ahorra mucho tiempo de diagnóstico.',
    microscope: 'Para grietas que ni la lupa enseña, en componentes del tamaño de un grano de arroz.'
  };
  G.guide.words = [
    ['Voltio (V)', 'La «fuerza» con la que empuja la electricidad. Una pila nueva de 1,5 V marca 1,5; gastada, mucho menos.'],
    ['Ohmio (Ω)', 'Lo que le cuesta pasar a la corriente. Cerca de 0 Ω = paso libre. «OL» en el multímetro = no hay paso.'],
    ['Continuidad', 'Comprobar que la corriente puede ir de un punto a otro. Si hay paso, el multímetro pita.'],
    ['Circuito abierto', 'Un camino cortado: un cable partido, una bobina rota, un LED fundido. No pasa corriente.'],
    ['Cortocircuito (corto)', 'Lo contrario: dos puntos que no deberían tocarse están unidos. Algo se calienta y la fuente se protege apagándose.'],
    ['Soldadura', 'El estaño que une la pata de un componente con la placa. «Fría»: le faltó calor, agarra mal y acabará fallando. «Quemada»: le sobró y ha dañado la placa.'],
    ['Pad', 'La isleta de cobre de la placa donde se suelda cada pata.'],
    ['SMD', 'Componentes diminutos soldados sobre la superficie de la placa. Se sueltan con aire caliente.'],
    ['Flex', 'Una cinta plana y frágil que une dos piezas. Se desconecta con pinzas o palanca, nunca tirando.'],
    ['Condensador', 'Un pequeño depósito de electricidad que estabiliza la corriente. Los de bote se hinchan al envejecer; los cerámicos se agrietan y hacen corto.'],
    ['ESR', 'La «resistencia interna» de un condensador. Si sube, el condensador está seco.'],
    ['MOSFET', 'Un interruptor electrónico. Averiado suele quedarse en corto.'],
    ['VBUS', 'Los 5 V que entran por el USB. Si el cargador está puesto y ahí hay 0 V, el puerto no deja pasar la corriente.'],
    ['Corrosión', 'La costra que deja un líquido al secarse. Conduce donde no debe. Sale en la cubeta de ultrasonidos, con la pieza fuera del aparato.'],
    ['Batería hinchada', 'Gas acumulado dentro por envejecimiento. Se cambia; jamás se pincha.']
  ];
  G.guide.stars = [
    'Forzar una tapa o una pieza con tornillos puestos.',
    'Tirar de una pieza sin desconectar su cable.',
    'Quemar un punto de soldadura por pasarte de calor.',
    'Cambiar una pieza que estaba bien.',
    'Entregar con tornillos sin poner.'
  ];

  /* ================= lecciones de los primeros días =================
     Una lección por día; se cobra el premio al completar sus tres tareas. Lo que ya está hecho cuenta
     aunque se hiciera antes de abrirse la lección. `d` son las cosas hechas que no dejan otro rastro en la partida. */
  G.lessons = [
    { title: 'El oficio', reward: 5, intro: 'Hoy, el ciclo completo: escuchar al cliente, dar un precio, reparar y cobrar.', extra: 'Hoy las pistas son gratis: pulsa «Pista» en el taller siempre que te pierdas.',
      tasks: [
        { id: 'fix', text: 'Repara tu primer aparato', help: 'En el taller, la franja verde te va diciendo qué herramienta elegir y qué pieza tocar.', done: (s) => s.done >= 1 },
        { id: 'quote', text: 'Da un presupuesto', help: '«Precio amigo» se acepta siempre y da fama; «Justo», casi siempre; «Caro» es una apuesta: puede regatear o marcharse.', done: (s, d) => !!d.quote },
        { id: 'cash', text: 'Cuenta el dinero y cobra', help: 'Suma billetes y monedas antes de pulsar «Cobrar»: hay quien deja de menos.', done: (s, d) => !!d.cash }] },
    { title: 'Saber antes de tocar', reward: 8, intro: 'Un buen técnico no desmonta a ciegas: consulta, mira y, solo entonces, toca.', extra: 'Desde hoy la pista cuesta la propina del encargo. El manual, en cambio, es gratis.',
      tasks: [
        { id: 'manual', text: 'Consulta el manual de un aparato', help: 'El botón del libro en el taller, o «Manuales de taller» en el menú ☰.', done: (s, d) => !!d.manual },
        { id: 'tool', text: 'Compra una herramienta', help: 'En la Tienda. Cada herramienta abre encargos nuevos; la palanca de plástico es la primera que te van a pedir.', done: (s) => s.tools.length > 2 },
        { id: 'solo', text: 'Entrega 5 estrellas sin usar la pista', help: 'Sin forzar nada, sin recambios de más y con todos los tornillos en su sitio.', done: (s, d) => !!d.solo }] },
    { title: 'El negocio', reward: 12, intro: 'Reparar bien no basta: además hay que llegar al alquiler.', extra: 'Esta noche, al cerrar, se paga el primer alquiler.',
      tasks: [
        { id: 'reviews', text: 'Lee lo que opinan de ti', help: 'Toca la ★ de arriba. La nota media decide cuántos clientes entran cada día.', done: (s, d) => !!d.reviews },
        { id: 'good', text: 'Pon un producto a la venta', help: 'Tienda › Productos. Quien entra a comprar no gasta turno de reparación.', done: (s, d) => !!d.good || G.goodsCount(s) > 0 },
        { id: 'rent', text: 'Mira cuánto alquiler te toca', help: 'Tienda › Local. Se paga cada ' + G.RENT_DAYS + ' días; si no llegas, pierdes fama.', done: (s, d) => !!d.rent }] }
  ];
  const tut = (s) => { s = s || G.state; if (!s.tut) s.tut = {}; const t = s.tut; t.did = t.did || {}; t.paid = t.paid || {}; t.seen = t.seen || {}; return t; };
  G.tut = {
    get: tut,
    on: (s) => !tut(s).off,
    // partidas anteriores al tutorial: no tiene sentido enseñarles lo que ya saben
    veteran: (s) => { s = s || G.state; return !s.tut && (s.day > G.lessons.length || s.done >= 8); },
    mark: (id) => { const t = tut(); if (!t.did[id]) { t.did[id] = 1; return true; } return false; },
    taskDone: (L, k, s) => { s = s || G.state; return !!L.tasks[k].done(s, tut(s).did); },
    count: (L, s) => L.tasks.filter((t, k) => G.tut.taskDone(L, k, s)).length,
    open: (i, s) => (s || G.state).day > i, // la lección i se abre el día i+1
    total: (s) => G.lessons.reduce((a, L) => a + G.tut.count(L, s), 0),
    all: () => G.lessons.reduce((a, L) => a + L.tasks.length, 0),
    finished: (s) => G.lessons.every((L, i) => tut(s).paid[i]),
    // paga las lecciones abiertas y completas que aún no se han cobrado; devuelve las recién cobradas
    settle: (s) => {
      s = s || G.state; const t = tut(s), out = [];
      if (t.off) return out;
      G.lessons.forEach((L, i) => { if (!t.paid[i] && G.tut.open(i, s) && G.tut.count(L, s) === L.tasks.length) { t.paid[i] = 1; s.money = G.cents(s.money + L.reward); out.push(L); } });
      return out;
    },
    // consejo de primera vez: devuelve el texto una sola vez en toda la partida
    tip: (id) => { const t = tut(); if (t.off || t.seen[id] || !G.tips[id]) return ''; t.seen[id] = 1; return G.tips[id]; }
  };
  G.tips = {
    hello: 'Así empieza cada encargo: el cliente te cuenta qué le pasa. Pulsa «Examinar y presupuestar».',
    quote: 'El precio «Justo» es lo que vale el arreglo. Debajo ves qué parte es recambio (lo pagas tú de lo que cobres), qué parte fungibles y cuánto te queda de mano de obra: soldar se paga más que cambiar una pieza.',
    doubt: 'Este síntoma tiene más de una causa posible. Puedes jugártela, abrirlo para verlo antes de dar precio, o mirar el manual para saber cómo distinguirlas.',
    cash: 'Suma lo que ha dejado en el mostrador. Si falta, reclámalo; pero si reclamas y estaba justo, se ofende y te baja la reseña.',
    result: 'Las estrellas miden la limpieza del trabajo: cada error quita una. Con 5 estrellas y sin pistas hay propina. La fama sube con 4 o 5 y baja con 1 o 2.',
    free1: 'Ya no hay guía verde. Si te pierdes, pulsa «Pista»: hoy es gratis. Desde mañana costará la propina; el manual (el libro de arriba) es gratis siempre.',
    free: 'Ya no hay guía verde. Si te pierdes: el libro de arriba abre el manual (gratis); «Pista» te marca el paso, pero ese encargo se queda sin propina.',
    parts: 'Pide solo la pieza que esté mal: cada recambio sale de lo que cobres. Las limpiezas y las resoldaduras no llevan recambio.',
    meter: 'Multímetro: toca una pieza y lee la pantalla de arriba. Si se pone roja, esa pieza está mal.',
    solder: 'Soldar: mantén pulsado y suelta cuando la aguja esté en la zona verde. Antes de tiempo queda fría; si te pasas, quemas el pad.',
    buyer: 'Este cliente no trae nada roto: viene a comprar. Si lo tienes en la estantería, es dinero fácil; si no, puedes ir a por ello a la Tienda mientras espera.',
    urgent: 'Encargo urgente: paga más si lo entregas antes de que el reloj llegue a cero. No hay tiempo para abrir y diagnosticar antes de dar precio.',
    fiado: 'Te pide fiado. Si aceptas, quedará agradecido y volverá… a pagarte o no, según lo honrado que sea. Si te niegas, paga ahora pero de mala gana.',
    back: 'Vuelve en garantía: algo quedó mal (un tornillo sin poner, una soldadura fría, una pieza forzada). O lo reparas gratis o le devuelves el dinero.',
    store: 'Cuatro pestañas: Taller (herramientas y fungibles), Productos (lo que vendes), Local (alquiler y servicios) y Objetivos (premios por tus logros).',
    rent: 'Cada ' + G.RENT_DAYS + ' días, al cerrar, se paga el alquiler. Un local mejor trae más gente, pero cuesta más: guarda siempre algo en la caja.',
    extra: 'Una segunda avería que el cliente no mencionó. Avisar es lo más rentable si acepta; arreglarla gratis da fama; callar es jugársela a que vuelva.',
    botch: 'Alguien lo abrió antes que tú y lo dejó peor. Cobrar el estropicio es lo justo, si acepta; arreglarlo gratis da fama; dejarlo como vino no te penaliza, salvo lo que impida funcionar. Lo más gordo (tornillos comidos, carcasas rayadas, pistas sulfatadas) se arregla con las herramientas de rescate de la Tienda.'
  };
})();
