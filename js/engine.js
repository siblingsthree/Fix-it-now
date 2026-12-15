/* Fix It Now — motor de reparación: estado del encargo, acciones, comprobación y solucionador */
(function () {
  'use strict';
  const G = window.G;
  const GOOD = (s) => s === 'ok' || s === 'burnt';
  // una soldadura fría conduce… de momento: el aparato pasa la prueba, pero puede volver
  const HOLDS = (s) => GOOD(s) || s === 'cold';
  const DRIVER = { ph: 'ph', ph0: 'precision', torx: 'precision', tri: 'precision', sec: 'security' };
  const HEADNAME = { ph: 'Phillips', ph0: 'Phillips de precisión', torx: 'Torx', tri: 'tri‑punta', sec: 'de seguridad' };
  // cómo va soldada cada pieza: con qué se calienta y qué se le dice a quien se equivoca de herramienta
  const HEAT = {
    iron: { name: 'soldador', wrong: 'Esto se trabaja con el soldador, punto a punto.', stuck: 'Desuelda todos sus puntos con el soldador.', off: 850 },
    hotair: { name: 'aire caliente', wrong: 'Componente SMD: necesita aire caliente.', stuck: 'Caliéntalo con aire caliente.', off: 1300 },
    bga: { name: 'estación de reballing', wrong: 'Es un chip BGA: las bolas de estaño van debajo. Necesita la estación de reballing.', stuck: 'Caliéntalo con la estación de reballing.', off: 2100 }
  };
  const toolName = (id) => (G.toolById(id) || { name: id }).name;
  const plugTools = (p) => (p.tiny ? ['tweezers', 'spudger'] : ['hand', 'tweezers', 'spudger']);
  G.SOLDER = { lo: 0.5, hi: 0.8, dur: 1700, max: 1.2 };
  G.hasPerk = (id) => !!(G.state && G.state.perks && G.state.perks.includes(id));
  G.hasUp = (id) => !!(G.state && G.state.ups && G.state.ups.includes(id));
  const partsOf = (f) => [].concat(f.part);
  /* Segunda avería que puede esconder un aparato: otra del mismo aparato, en otra pieza, que puedas
     reparar con lo que tienes y que se pueda descubrir (suciedad o daño a la vista, o midiendo). */
  G.extraFor = function (fault, own, tier) {
    const dev = G.devices[fault.dev], mine = partsOf(fault);
    const seen = (f) => f.fix === 'clean' || partsOf(f).every((id) => dev.byId[id].defectLevel === 0 || (dev.byId[id].meter && own.includes('multimeter')));
    return G.faults.filter((f) => f.dev === fault.dev && f.id !== fault.id && f.fix !== 'reflow' && f.tier <= tier && f.tools.every((t) => own.includes(t)) &&
      !partsOf(f).some((id) => mine.includes(id)) && seen(f));
  };

  class Job {
    constructor(fault, opts) {
      opts = opts || {};
      this.fault = fault; this.dev = G.devices[fault.dev]; this.P = this.dev.byId;
      this.quote = opts.quote == null ? fault.price : opts.quote;
      this.target = Array.isArray(fault.part) ? G.pick(fault.part, opts.rnd) : fault.part;
      this.st = {};
      this.dev.parts.forEach((p) => { this.st[p.id] = { on: true, plugged: true, faulty: false, pads: p.pads ? p.pads.map(() => 'ok') : null }; });
      this.inflict(fault, this.target);
      this.tray = []; this.mistakes = []; this.spent = 0; this.testedOk = false; this.tests = 0; this.hints = 0; this.forced = {};
      this.bought = []; this.used = {}; this.rushLeft = {}; this.rush = []; // para el desglose de costes
      this.extra = null;
      this.wrong = null; // presupuesto hecho para otra avería: {from, q0, state: hidden|found|accepted|declined|kept|cheaper, paid}
      if (opts.extra) { const ex = opts.extra, part = Array.isArray(ex.part) ? G.pick(ex.part, opts.rnd) : ex.part; this.inflict(ex, part); this.extra = { fault: ex, part, state: 'hidden', skip: false, paid: 0 }; }
    }
    inflict(f, part) {
      const s = this.st[part];
      if (f.fix === 'reflow') { s.pads[0] = 'cracked'; s.pads[s.pads.length - 1] = 'cracked'; }
      else if (f.fix === 'clean') s.dirty = f.cleanTool === 'ultra' ? 'wet' : true;
      else s.faulty = true;
    }
    /* Segunda avería: ¿queda a la vista? (suciedad o daño evidente en una pieza destapada) */
    spot() {
      const ex = this.extra; if (!ex || ex.state !== 'hidden') return false;
      const p = this.P[ex.part];
      if (ex.fault.fix !== 'clean' && p.defectLevel !== 0) return false;
      // a la vista en el aparato, o en la mano al sacar la pieza
      if ((this.visible(ex.part) && this.st[ex.part].on) || this.tray.some((it) => it.part === ex.part && !it.isNew)) { ex.state = 'found'; return true; }
      return false;
    }
    /* Presupuesto equivocado: ¿ya se ve cuál era la avería de verdad? (a la vista, o en la mano al sacar la pieza;
       midiendo o con la cámara térmica lo descubre act()) */
    spotWrong() {
      const wr = this.wrong; if (!wr || wr.state !== 'hidden') return false;
      const id = this.target, p = this.P[id], pd = this.st[id].pads, cracked = pd ? pd.filter((x) => x === 'cracked').length : 0;
      if (this.fault.fix === 'reflow') { // al repasar una soldadura agrietada ya sabes que la avería era esa
        if (wr.cracked0 == null) wr.cracked0 = cracked;
        if (cracked < wr.cracked0) { wr.state = 'found'; return true; }
        return false;
      }
      if (this.fault.fix !== 'clean' && p.defectLevel !== 0) return false;
      if ((this.visible(id) && this.st[id].on) || this.tray.some((it) => it.part === id && !it.isNew)) { wr.state = 'found'; return true; }
      return false;
    }
    // qué se hace con ella: accepted (el cliente paga más), gift (gratis), declined / ignored (se queda como está), quoted (entra en el presupuesto)
    decide(how, price) {
      const ex = this.extra; if (!ex) return;
      ex.state = how; ex.skip = how === 'declined' || how === 'ignored';
      if (how === 'accepted') { ex.paid = price || 0; this.quote = G.cents(this.quote + ex.paid); }
      this.touch();
    }
    lockOpen(id) { const p = this.P[id], s = this.st[id]; return p.kind === 'screw' ? !s.on : p.kind === 'plug' ? !s.plugged : !s.on; }
    visible(id) { return this.P[id].under.every((u) => !this.st[u].on); }
    // va soldada a una placa que ahora mismo está fuera del aparato: se ha ido con ella
    gone(id) { const r = this.P[id].rides; return !!r && !this.st[r].on; }
    // ¿se dibuja / se puede tocar?
    shown(id) {
      const p = this.P[id];
      if (!this.visible(id) || this.gone(id)) return false;
      if (p.kind === 'screw') return this.st[p.holds].on;
      if (p.kind === 'plug') return true;
      return this.st[id].on || !!p.pads || !!p.footprint;
    }
    screwsOut() { return this.dev.parts.filter((p) => p.kind === 'screw' && !this.st[p.id].on).length; }
    touch() { this.testedOk = false; }
    coldJoints() { let n = 0; for (const id in this.st) { const pd = this.st[id].pads; if (pd && this.st[id].on) n += pd.filter((x) => x === 'cold').length; } return n; }
    // riesgo de que el aparato vuelva en garantía con una avería mayor
    risks() {
      const screws = this.screwsOut(), cold = this.coldJoints(), damage = Object.keys(this.forced).length;
      let q = 1;
      if (screws) q *= 1 - Math.min(0.85, 0.5 + 0.12 * (screws - 1));
      for (let i = 0; i < cold; i++) q *= 0.45;
      for (let i = 0; i < damage; i++) q *= 0.85;
      const cause = cold ? 'cold' : screws ? 'screws' : damage ? 'damage' : null;
      return { screws, cold, damage, cause, p: Math.min(0.92, 1 - q) };
    }
    mistake(key, text) { if (this.forced[key]) return; this.forced[key] = 1; this.mistakes.push(text); }

    works(noExtra) {
      const ex = this.extra, skip = ex && (ex.skip || noExtra) ? ex.part : null;
      for (const p of this.dev.parts) {
        const s = this.st[p.id];
        if (p.kind === 'screw' || p.kind === 'cover') continue;
        if (p.kind === 'plug') { if (!s.plugged) return { ok: false, why: 'unplugged', part: p.id }; continue; }
        if (!s.on) return { ok: false, why: 'missing', part: p.id };
        if (p.id === skip) continue; // avería que el cliente no quiso reparar: se entrega como vino
        if (s.pads && !s.pads.every(HOLDS)) return { ok: false, why: 'joint', part: p.id };
        if (s.faulty) return { ok: false, why: 'fault', part: p.id };
        if (s.dirty) return { ok: false, why: 'dirt', part: p.id };
      }
      return { ok: true };
    }
    assembled() { return this.dev.parts.every((p) => p.kind === 'screw' || this.st[p.id].on); }

    meter(id) {
      const p = this.P[id], s = this.st[id];
      if (!p.meter) return null;
      if (!s.on) return { label: p.meter.label, value: '— — —', bad: false, none: true };
      const bad = s.faulty || (s.pads && !s.pads.every(HOLDS));
      return { label: p.meter.label, value: bad ? p.meter.bad : p.meter.ok, bad };
    }

    /* Acción con herramienta sobre una pieza. Devuelve {ok,msg,sfx} o {hold:{dur,mode,sfx,commit(frac)}} */
    act(tool, id, padIdx) {
      const p = this.P[id], s = this.st[id], J = this;
      const ex = this.extra, wr = this.wrong, reveal = (bad) => {
        if (bad && ex && ex.state === 'hidden' && ex.part === id) ex.state = 'found';
        if (bad && wr && wr.state === 'hidden' && id === J.target) wr.state = 'found'; // no era lo presupuestado: aquí está la avería de verdad
      };
      if (tool === 'multimeter') {
        const m = this.meter(id);
        if (m) reveal(m.bad);
        return m ? { ok: true, meter: m, sfx: m.bad ? 'err' : 'beep' } : { ok: false, msg: 'Aquí no hay nada que medir.' };
      }
      if (tool === 'thermal') { // cámara térmica: cualquier pieza averiada o atascada de polvo se ve caliente
        if (p.kind === 'screw' || p.kind === 'cover' || p.kind === 'plug' || !s.on) return { ok: false, msg: 'Apunta a un componente.' };
        const hot = !!(s.faulty || s.dirty || (s.pads && !s.pads.every(HOLDS)));
        reveal(hot);
        return { ok: true, meter: { label: 'TÉRMICA · ' + p.name, value: hot ? (62 + (G.hash(id) % 30)) + ' °C — punto caliente' : (27 + (G.hash(id) % 8)) + ' °C — normal', bad: hot }, sfx: hot ? 'err' : 'beep' };
      }
      if (p.kind === 'screw') {
        const need = DRIVER[p.head];
        if (tool !== 'ph' && tool !== 'precision' && tool !== 'security') return { ok: false, msg: 'Es un tornillo ' + HEADNAME[p.head] + ': usa un destornillador.' };
        if (tool !== need) return { ok: false, msg: 'Esta punta no encaja: es un tornillo ' + HEADNAME[p.head] + ' (' + toolName(need) + ').' };
        return { hold: { dur: (G.hasPerk('mat') ? 370 : 620) * (G.hasUp('edriver') ? 0.5 : 1), mode: 'auto', sfx: 'screw', spin: s.on ? -1 : 1, commit() { s.on = !s.on; return { ok: true, sfx: 'tap', screw: id }; } } };
      }
      if (p.kind === 'plug') {
        const tl = plugTools(p);
        if (!tl.includes(tool)) return { ok: false, msg: p.tiny ? 'Conector diminuto: usa pinzas o la palanca.' : 'Usa las manos, las pinzas o la palanca.' };
        if (s.plugged) { s.plugged = false; this.touch(); return { ok: true, sfx: 'plug', msg: p.name + ': desconectado.' }; }
        const miss = p.needs.find((n) => !this.st[n].on);
        if (miss) return { ok: false, msg: 'Primero coloca: ' + this.P[miss].name + '.' };
        s.plugged = true; this.touch(); return { ok: true, sfx: 'plug', msg: p.name + ': conectado.' };
      }
      if (tool === 'brush' || tool === 'air' || tool === 'ultra') {
        if (!s.on) return { ok: false, msg: 'Ahí no hay nada que limpiar.' };
        if (!s.dirty) return { ok: false, msg: p.name + ': está limpio. La suciedad se ve a simple vista.' };
        // la corrosión por líquido no sale con la pieza montada: hay que sacarla entera y sumergirla
        if (s.dirty === 'wet') return { ok: false, msg: tool === 'ultra' ? 'La cubeta no cabe dentro del aparato: saca «' + p.name + '» entera y tócala en la bandeja para bañarla.' : 'Es corrosión por líquido: así no sale. Saca «' + p.name + '» entera y báñala en la cubeta de ultrasonidos.' };
        if (tool === 'ultra') return { ok: false, msg: 'Esto es polvo: con la brocha o aire comprimido basta.' };
        const uses = tool === 'air' ? 'air' : 'iso'; // fungible que gasta (lo descuenta la interfaz)
        return { hold: { dur: tool === 'air' ? 450 : 1500, mode: 'auto', sfx: 'air', dust: 'dust', uses,
          commit() { s.dirty = false; J.touch(); return { ok: true, sfx: 'blip', consumed: uses, msg: p.name + ': como nuevo. Pruébalo.' }; } } };
      }
      // soldador / aire caliente sobre pads
      if (HEAT[tool]) {
        if (!p.pads) return { ok: false, msg: 'Esto no va soldado.' };
        if (p.heat !== tool) return { ok: false, msg: HEAT[p.heat].wrong };
        const i = padIdx == null ? 0 : padIdx, state = s.pads[i];
        const air = tool !== 'iron';
        if (s.on && GOOD(state)) {
          return { hold: { dur: HEAT[tool].off, mode: 'auto', sfx: air ? 'air' : 'sizzle', heat: true, commit() { s.pads[i] = 'open'; J.touch(); return { ok: true, sfx: 'lift', msg: air ? 'Estaño fundido: ya puedes levantarlo con las pinzas.' : 'Punto desoldado.' }; } } };
        }
        if (!s.on) return { ok: false, msg: 'No hay componente que soldar. Coloca la pieza primero.' };
        return {
          hold: {
            dur: G.SOLDER.dur, mode: 'gauge', sfx: air ? 'air' : 'sizzle', heat: true, uses: air ? 'paste' : 'tin',
            commit(frac) {
              J.touch(); const consumed = air ? 'paste' : 'tin'; // salga bien o mal, el estaño se gasta
              if (frac < G.SOLDER.lo) { s.pads[i] = 'cold'; return { ok: false, sfx: 'err', consumed, msg: 'Soldadura fría: le faltó calor. Hace contacto, pero no durará: repásala.' }; }
              if (frac <= G.SOLDER.hi) { s.pads[i] = 'ok'; return { ok: true, sfx: 'blip', consumed, msg: 'Soldadura perfecta.' }; }
              s.pads[i] = 'burnt'; J.mistake('burn:' + id + i, 'Pad quemado en ' + p.name);
              return { ok: false, sfx: 'crack', consumed, msg: '¡Demasiado calor! Has quemado el pad.' };
            }
          }
        };
      }
      if (p.fixed) return { ok: false, msg: p.name + '.' };
      if (!s.on) return { ok: false, msg: 'Hueco de: ' + p.name + '. Colócala desde la bandeja.' };
      // una placa solo se saca del aparato si hay que bañarla; tocarla sin querer no rompe nada
      if (p.kind === 'board' && s.dirty !== 'wet') return { ok: false, msg: p.name + '.' };
      // retirar tapa o módulo
      if (!p.tool.includes(tool)) return { ok: false, msg: p.name + ': usa ' + p.tool.map(toolName).join(' o ') + '.' };
      for (const l of p.locks) {
        if (this.lockOpen(l)) continue;
        const lp = this.P[l];
        if (p.kind === 'board') return { ok: false, msg: p.name + ': sigue sujeta. Antes ' + (lp.kind === 'screw' ? 'quita sus tornillos' : lp.kind === 'plug' ? 'desconecta «' + lp.name + '»' : 'retira «' + lp.name + '»') + '.' };
        if (lp.kind === 'screw') { this.mistake('force:' + id, 'Forzaste ' + p.name + ' con tornillos puestos'); return { ok: false, sfx: 'crack', msg: '¡Crac! Aún quedan tornillos. Has marcado la pieza.' }; }
        if (lp.kind === 'plug') { this.mistake('pull:' + id, 'Tiraste de ' + p.name + ' sin desconectar'); return { ok: false, sfx: 'crack', msg: '¡Cuidado! Sigue conectado: ' + lp.name + '.' }; }
        return { ok: false, msg: 'Antes retira: ' + lp.name + '.' };
      }
      if (s.pads && s.pads.some((x) => x !== 'open')) return { ok: false, msg: 'Sigue soldado. ' + HEAT[p.heat].stuck };
      const wet = s.dirty === 'wet';
      s.on = false; this.tray.push({ part: id, faulty: s.faulty, isNew: !!s.isNew, dirty: s.dirty || false }); s.faulty = false; s.isNew = false; s.dirty = false; this.touch();
      return { ok: true, sfx: p.kind === 'cover' ? 'pop' : 'lift', removed: id, msg: p.name + (wet ? ': fuera. Ahora tócala en la bandeja para meterla en la cubeta.' : ': retirado.') };
    }

    canBuy(id) { return this.P[id].price != null; }
    buy(id, free) { // free: sale del almacén del taller
      const p = this.P[id];
      if (!free) this.spent = G.cents(this.spent + p.price);
      this.bought.push({ part: id, price: free ? 0 : p.price, free: !!free });
      this.tray.push({ part: id, faulty: false, isNew: true });
      if (this.wrong && this.wrong.state === 'hidden' && id === this.target) this.wrong.state = 'found'; // pides el recambio de la avería real: ya sabes que era otra
      return { ok: true, sfx: 'buy', msg: free ? 'Del almacén: ' + p.name + '.' : 'Recambio pedido: ' + p.name + ' (' + G.eur(p.price) + ').' };
    }
    /* Fungibles: lo pedido con urgencia en este encargo ya se ha cobrado entero, así que se gasta primero
       y no se vuelve a contar; lo demás sale del cajón (pagado antes en la Tienda). */
    useCons(id) { if (this.rushLeft[id] > 0) this.rushLeft[id]--; else this.used[id] = (this.used[id] || 0) + 1; }
    rushCons(id, units, cost) { this.rushLeft[id] = (this.rushLeft[id] || 0) + units; this.rush.push({ id, cost }); this.spent = G.cents(this.spent + cost); }
    /* Desglose de lo que ha costado el encargo. partsVal + rushVal = spent (lo que se descuenta del cobro);
       consVal es lo gastado del cajón, que ya se pagó en la Tienda. */
    costs() {
      const parts = [], stock = [];
      this.bought.forEach((b) => {
        const list = b.free ? stock : parts, name = this.P[b.part].name, g = list.find((x) => x.name === name);
        if (g) { g.n++; g.price = G.cents(g.price + b.price); } else list.push({ name, n: 1, price: b.price });
      });
      const rush = this.rush.map((x) => ({ name: G.consById(x.id).name, cost: x.cost }));
      const sum = (a, k) => G.cents(a.reduce((t, x) => t + x[k], 0));
      return { parts, stock, rush, partsVal: sum(parts, 'price'), rushVal: sum(rush, 'cost'), used: Object.assign({}, this.used), consVal: G.consValue(this.used) };
    }
    leftovers() { return this.tray.filter((it) => it.isNew).map((it) => it.part); }
    install(idx) {
      const it = this.tray[idx]; if (!it) return { ok: false };
      const p = this.P[it.part], s = this.st[it.part];
      if (s.on) return { ok: false, msg: 'Ya hay una pieza montada ahí. Retírala primero.' };
      const miss = p.needs.find((n) => !this.st[n].on);
      if (miss) return { ok: false, msg: 'Primero coloca: ' + this.P[miss].name + '.' };
      const cov = p.under.find((u) => this.st[u].on);
      if (cov) return { ok: false, msg: 'No hay acceso: lo tapa ' + this.P[cov].name + '.' };
      s.on = true; s.faulty = it.faulty; s.isNew = !!it.isNew; s.dirty = it.dirty || false; if (s.pads) s.pads = s.pads.map(() => 'open');
      this.tray.splice(idx, 1); this.touch();
      return { ok: true, sfx: p.kind === 'cover' ? 'pop' : 'plug', installed: it.part, msg: p.name + ': colocado.' + (s.pads ? ' Ahora suéldalo.' : '') };
    }
    /* Cubeta de ultrasonidos: solo admite la pieza suelta, ya fuera del aparato (posición en la bandeja) */
    bath(idx) {
      const it = this.tray[idx]; if (!it) return { ok: false };
      const p = this.P[it.part];
      if (it.dirty !== 'wet') return { ok: false, msg: it.dirty ? p.name + ': es polvo, se quita con la brocha una vez montada.' : p.name + ': no necesita baño.' };
      it.dirty = false; this.touch();
      return { ok: true, sfx: 'blip', consumed: 'bath', bathed: it.part, msg: p.name + ': ni rastro de corrosión. Vuelve a montarla.' };
    }
    test() {
      this.tests++;
      const r = this.works(); this.testedOk = r.ok;
      const ex = this.extra;
      if (!r.ok && ex && !ex.skip && this.works(true).ok) { // lo presupuestado ya está; falla por la segunda avería
        ex.hinted = true;
        return { ok: false, sfx: 'fail', why: 'extra', msg: ex.state === 'hidden' ? 'Lo presupuestado ya está bien, pero sigue fallando: hay OTRA avería. Mira y mide.' : 'Falta la segunda avería: ' + G.causeName(ex.fault) + '.' };
      }
      if (r.ok && ex && ex.skip && !this.coldJoints()) return { ok: true, sfx: 'ok', msg: 'Funciona lo presupuestado. La otra avería se queda como vino.' };
      if (r.ok && this.coldJoints()) return { ok: true, warn: true, sfx: 'ok', msg: 'Funciona… por ahora: hay ' + this.coldJoints() + ' soldadura(s) fría(s). Repásalas o volverá.' };
      if (r.ok) return { ok: true, sfx: 'ok', msg: '¡Funciona! Ciérralo y entrégalo.' };
      const msg = r.why === 'missing' ? 'Sin respuesta: falta ' + this.P[r.part].name + '.'
        : r.why === 'unplugged' ? 'Sin respuesta. ¿Está todo conectado?'
        : r.why === 'joint' ? 'Falla a ratos: hay una soldadura mala o sin hacer.'
        : 'Sigue igual: «' + this.fault.sym + '». El fallo no está resuelto.';
      return { ok: false, sfx: 'fail', msg, why: r.why };
    }
    result() {
      const works = this.works().ok, miss = this.screwsOut();
      const need = this.fault.fix === 'reflow' || this.fault.fix === 'clean' ? null : this.target;
      const need2 = this.extra && this.extra.fault.fix !== 'clean' ? this.extra.part : null;
      const extra = this.dev.parts.filter((p) => this.st[p.id].on && this.st[p.id].isNew && p.id !== need && p.id !== need2).map((p) => 'Cambiaste una pieza que estaba bien: ' + p.name);
      const mistakes = this.mistakes.concat(extra);
      const forgiven = G.hasPerk('esd') && mistakes.length ? 1 : 0; // pulsera antiestática
      let stars = 5 - Math.min(3, mistakes.length - forgiven) - (miss ? 1 : 0);
      stars = Math.max(1, stars);
      if (!works) stars = 1;
      const pay = !works ? 0 : stars <= 2 ? Math.round(this.quote * 0.6) : this.quote;
      const tip = works && stars === 5 && !this.hints ? Math.max(1, Math.round(this.quote * (G.tipRate ? G.tipRate() : 0.15))) : 0;
      const ex = this.extra, second = ex ? { state: ex.state, name: G.causeName(ex.fault), paid: ex.paid, fault: ex.fault.id } : null;
      return { works, stars, missingScrews: miss, mistakes, forgiven, hinted: this.hints > 0, risk: this.risks(), pay, tip, spent: this.spent, net: G.cents(pay + tip - this.spent), rep: !works ? -2 : stars - 3, second };
    }

    /* Siguiente paso recomendado (pistas y pruebas automáticas) */
    solve(own) {
      const J = this, P = this.P, S = this.st;
      own = own || G.state.tools;
      const pickTool = (list) => list.find((t) => own.includes(t)) || list[0];
      const access = (id) => { for (const u of P[id].under) if (S[u].on) return remove(u); return null; };
      function remove(id) {
        const p = P[id], a = access(id); if (a) return a;
        for (const l of p.locks) {
          if (J.lockOpen(l)) continue;
          const lp = P[l], a2 = access(l); if (a2) return a2;
          if (lp.kind === 'screw') return { a: 'unscrew', part: l, tool: DRIVER[lp.head] };
          if (lp.kind === 'plug') return { a: 'unplug', part: l, tool: pickTool(plugTools(lp)) };
          return remove(l);
        }
        if (p.pads) { const i = S[id].pads.findIndex((x) => x !== 'open'); if (i >= 0) return { a: 'desolder', part: id, pad: i, tool: p.heat }; }
        return { a: 'remove', part: id, tool: pickTool(p.tool) };
      }
      function install(id) {
        const p = P[id];
        for (const n of p.needs) if (!S[n].on) return install(n);
        const a = access(id); if (a) return a;
        let idx = J.tray.findIndex((it) => it.part === id && !it.faulty);
        if (idx < 0) idx = J.tray.findIndex((it) => it.part === id);
        return { a: 'install', part: id, item: idx };
      }
      const mend = (T) => {
        const ts = S[T];
        if (ts.dirty === 'wet' && ts.on) return remove(T); // corrosión: la pieza sale entera…
        const wi = J.tray.findIndex((it) => it.part === T && it.dirty === 'wet');
        if (wi >= 0) return { a: 'bath', part: T, item: wi, tool: 'ultra' }; // …y va a la cubeta
        if (ts.dirty && ts.on) return access(T) || { a: 'clean', part: T, tool: 'brush' };
        if (ts.faulty && ts.on) return remove(T);
        if (!ts.on && !J.tray.some((it) => it.part === T && !it.faulty)) return { a: 'buy', part: T };
        return null;
      };
      let m = mend(this.target); if (m) return m;
      const ex = this.extra;
      if (ex && !ex.skip) {
        if (ex.state === 'hidden' && this.spot()) return { a: 'decide' };
        if (ex.state === 'hidden' && !S[ex.part].on) return install(ex.part); // salió del aparato sin delatarse: se mide montada
        if (ex.state === 'hidden') return access(ex.part) || { a: 'inspect', part: ex.part, tool: 'multimeter' };
        if (ex.state === 'found') return { a: 'decide' };
        m = mend(ex.part); if (m) return m;
      }
      const needsCover = (p) => p.needs.some((n) => P[n].kind === 'cover' && !S[n].on);
      for (const p of this.dev.sorted) if (p.pads && S[p.id].on) {
        const i = S[p.id].pads.findIndex((x) => !GOOD(x));
        if (i >= 0) return access(p.id) || { a: 'solder', part: p.id, pad: i, tool: p.heat };
      }
      const loose = (p) => (p.kind === 'module' || p.kind === 'board') && !S[p.id].on; // pieza o placa fuera de su sitio
      for (const p of this.dev.sorted) if (loose(p) && !needsCover(p)) return install(p.id);
      for (const p of this.dev.sorted) if (p.kind === 'plug' && !S[p.id].plugged && !needsCover(p)) return access(p.id) || { a: 'plug', part: p.id, tool: pickTool(plugTools(p)) };
      for (const p of this.dev.sorted) if (loose(p)) return install(p.id);
      for (const p of this.dev.sorted) if (p.kind === 'plug' && !S[p.id].plugged) return access(p.id) || { a: 'plug', part: p.id, tool: pickTool(plugTools(p)) };
      if (!this.testedOk) return { a: 'test' };
      for (const p of this.dev.sorted) if (p.kind === 'cover' && !S[p.id].on) {
        // antes de tapar, pon los tornillos que quedarían debajo
        const q = this.dev.sorted.find((x) => x.kind === 'screw' && !S[x.id].on && x.under.includes(p.id) && S[x.holds].on && !access(x.id));
        if (q) return { a: 'screw', part: q.id, tool: DRIVER[q.head] };
        return install(p.id);
      }
      for (const p of this.dev.sorted) if (p.kind === 'screw' && !S[p.id].on) return access(p.id) || (S[p.holds].on ? { a: 'screw', part: p.id, tool: DRIVER[p.head] } : install(p.holds));
      return { a: 'deliver' };
    }
    stepText(st) {
      const n = st.part ? this.P[st.part].name : '', t = st.tool ? toolName(st.tool) : '';
      switch (st.a) {
        case 'unscrew': return 'Quita el tornillo marcado con: ' + t + ' (mantén pulsado).';
        case 'screw': return 'Vuelve a poner el tornillo con: ' + t + ' (mantén pulsado).';
        case 'unplug': return 'Desconecta «' + n + '» con: ' + t + '.';
        case 'plug': return 'Conecta «' + n + '» con: ' + t + '.';
        case 'remove': return 'Retira «' + n + '» con: ' + t + '.';
        case 'desolder': return (st.tool !== 'iron' ? 'Calienta «' : 'Desuelda el punto marcado de «') + n + '» con: ' + t + ' (mantén pulsado).';
        case 'solder': return 'Suelda «' + n + '» con: ' + t + '. Mantén pulsado y suelta en la zona verde.';
        case 'clean': return 'Limpia «' + n + '» con: ' + t + ' (mantén pulsado).';
        case 'bath': return 'Mete «' + n + '» en la cubeta de ultrasonidos: tócala en la bandeja.';
        case 'inspect': return 'Algo más falla: mide «' + n + '» con: ' + t + '.';
        case 'decide': return 'Has encontrado otra avería: decide qué hacer con ella.';
        case 'buy': return 'Pide el recambio «' + n + '» en Recambios.';
        case 'install': return 'Coloca «' + n + '» tocándolo en la bandeja.';
        case 'test': return 'Pulsa Probar para comprobar que funciona.';
        default: return 'Todo listo: pulsa Entregar.';
      }
    }
  }
  G.Job = Job;
  G.plugTools = plugTools;
  G.DRIVER = DRIVER; G.HEADNAME = HEADNAME; G.HEAT = HEAT;

  /* Ejecuta un paso del solucionador (para pruebas automáticas) */
  G.runStep = function (job, st) {
    if (st.a === 'buy') return job.buy(st.part);
    if (st.a === 'install') return job.install(st.item);
    if (st.a === 'bath') return job.bath(st.item);
    if (st.a === 'test') return job.test();
    if (st.a === 'deliver') return { ok: true, done: true };
    if (st.a === 'decide') { job.decide('accepted', job.extra.fault.price); return { ok: true }; }
    let r = job.act(st.tool, st.part, st.pad);
    if (r.hold) r = r.hold.commit((G.SOLDER.lo + G.SOLDER.hi) / 2);
    job.spot();
    return r;
  };
})();
