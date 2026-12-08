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
    tecnico: { gen: 0, tag: ['Yo creo que es un condensador, pero tú sabrás.', 'Lo he abierto yo antes, espero no haberla liado.', 'He visto tres tutoriales y no me he atrevido.', 'Será una chorrada, seguro.'] },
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
    damage: ['Desde que me lo devolviste hacía cosas raras, y ahora: «{sym}». Aquí dentro hay algo chamuscado.', 'Me lo diste "arreglado" y con una pieza marcada. Ha acabado de romperse: «{sym}».', 'Ya me pareció que algo crujía. Pues se ha roto del todo: «{sym}».']
  };
  T.backFixed = ['Bueno. Esta vez parece que sí. Gracias por dar la cara.', 'Vale, ahora funciona. Pero me has hecho venir dos veces.', 'Al menos lo has arreglado sin cobrarme. Algo es algo.'];
  T.backRefund = ['Es lo mínimo. No pienso volver.', 'Pues el dinero y adiós muy buenas.', 'Gracias por nada. Que conste que lo voy a contar.'];

  /* ---------- reseñas ---------- */
  T.review = {
    5: ['Rápido, limpio y a buen precio. Así da gusto.', 'Me lo dejó como nuevo. Volveré seguro.', 'Un profesional de los que ya no quedan.', 'Lo iba a tirar y ahora funciona perfecto. Recomendadísimo.', 'Trato de diez y arreglo impecable.', 'Me explicó la avería sin tomarme por tonto. Cinco estrellas.'],
    4: ['Buen trabajo, sin más historias.', 'Funciona y el precio fue razonable.', 'Correcto y rápido. Repetiría.', 'Bien arreglado, aunque no es barato.'],
    3: ['Funciona, pero se nota que lo han abierto.', 'Cumple, aunque esperaba más cuidado.', 'Ni fu ni fa. Arreglado está.', 'El arreglo bien; el precio, regular.'],
    2: ['Me lo devolvió con marcas que no tenía.', 'Funciona de milagro. Bastante chapuza.', 'No pudo arreglarlo. Al menos no me cobró.', 'Caro para lo que es.'],
    1: ['Me lo devolvió igual de roto. Tiempo perdido.', 'No vayáis. A mí me lo dejó peor.', 'Una estafa. Ni funcionó ni dio explicaciones.', 'Sigue sin funcionar y encima con malas caras.'],
    back1: ['Me "arregló" el aparato y a la semana estaba PEOR. Tuve que reclamar el dinero.', 'Le faltaban tornillos por dentro. A la semana, cortocircuito. Huid.', 'Chapuza con garantía de volver. Me devolvió el dinero, eso sí.'],
    back3: ['Tuve que volver porque falló al poco, pero lo arregló gratis y pidió disculpas.', 'El primer arreglo duró poco. El segundo, en garantía, bien. Regular.', 'Dos viajes para una reparación. Al menos respondió.'],
    cheap: ['¡Y encima baratísimo! No sé cómo le salen las cuentas.', 'Precio de amigo sin conocerme de nada. Un diez.'],
    pricey: ['Buen arreglo, pero se sube a la parra con los precios.', 'Funciona, sí. Pero menudo sablazo.']
  };
  G.rating = (s) => { const r = (s.reviews || []).slice(-10); return r.length ? r.reduce((a, x) => a + x.s, 0) / r.length : null; };
  // clientes que entran al día según la valoración media
  G.dayCapFor = (s) => { const n = (s.reviews || []).length, a = G.rating(s); return n < 3 ? 4 : a >= 4.6 ? 6 : a >= 4 ? 5 : a >= 3.2 ? 4 : a >= 2.4 ? 3 : 2; };
  G.fmtRating = (a) => (a == null ? '–' : a.toFixed(1).replace('.', ','));
})();
