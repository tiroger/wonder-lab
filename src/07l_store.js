/* ============ Activity: Save It for Later ============ */
// Charge a battery or a capacitor with the dynamo, stop spinning, then switch on the lamp. The battery fills slowly and lasts;
// the capacitor fills in a snap and empties in one bright flash.
const A_store = {
  id: 'power.store', name: 'Save It for Later', icon: 'store',
  badge: { id: 'power.b.store', name: 'Energy Saver', desc: 'You saved up energy and used it later!', how: 'Not yet! Charge the battery and the capacitor, then light the lamp in <b>Save It for Later</b>.', reward: 'solarLamp' },
  stars: [{ id: 'power.store.charge', name: 'Charge a battery' }, { id: 'power.store.lamp', name: 'Light with no spinning' }, { id: 'power.store.fast', name: 'Fill a capacitor' }, { id: 'power.store.flash', name: 'Make a flash' }, { id: 'power.store.longer', name: 'Which one lasts longer' }],
  intro: 'Can we save the dynamo\'s energy for later? Yes! <b>Hold the yellow button</b> to charge the battery until it\'s full.',
  facts: ['Did you know? A camera flash uses a capacitor. It saves up energy, then lets it all go in one bright blink!', 'Did you know? Some power stations store energy by pumping water up a hill. Later, the water rushes down and makes electricity!'],
  mount(host, ui) {
    const st = new Stage(host, 'A dynamo on the left, a battery and a capacitor in the middle, and a lamp with a switch on the right.');
    const DY = [112, 214], HOLD = [150, 508], REC = [256, 214], J = [318, 214], BAT = { x: 384, y: 62, w: 108, h: 174 }, CAP = [438, 388], LAMP = [672, 184], SW = [672, 392], OUTJ = [560, 292];
    const found = k => !!Store.data.stars['power.store.' + k];
    const earn = (k, x, y) => { const got = ui.award('power.store.' + k, ...st.client(x, y)); if (got) s.earnedHere = true; return got; };
    const news = line => ui.say(line, { queue: true });
    let s;
    function reset() { s = { pick: 'bat', bat: .08, cap: 0, hold: false, sp: 0, a: 0, lamp: false, lampT: 0, glow: 0, flash: -9, flow: 0, batSecs: 0, ask: false, lastAct: Loop.t, told: {}, earnedHere: false }; }
    const onBat = (x, y) => x > BAT.x - 10 && x < BAT.x + BAT.w + 10 && y > BAT.y - 30 && y < BAT.y + BAT.h + 34;
    const onCap = (x, y) => Math.abs(x - CAP[0]) < 82 && Math.abs(y - CAP[1]) < 74;

    function choose(k) {
      if (s.pick === k) { Sound.tap(3); return; }
      s.pick = k; s.lamp = false; Sound.click();
      if (k === 'cap') ui.say('This is a <b>capacitor</b>. It saves energy on two metal plates. <b>Hold the yellow button</b> to charge it!'); else ui.say('Now you\'re using the battery.');
    }
    const onHold = (x, y) => Math.abs(x - HOLD[0]) < 120 && Math.abs(y - HOLD[1]) < 36;
    st.holds = (x, y) => onHold(x, y);
    st.onDown = (x, y) => {
      s.lastAct = st.t;
      if (onHold(x, y)) { s.hold = true; Sound.tap(1); return; }
      if (s.ask && (onBat(x, y) || onCap(x, y))) {
        if (onCap(x, y)) { Sound.oops(); ui.say('Not quite. Hint: one made a quick flash. The other kept glowing!'); return; }
        s.ask = false; Sound.tap(7); earn('longer', BAT.x + 54, BAT.y + 60); ui.say('Yes! A battery holds lots of energy and lets it out slowly. A capacitor holds just a little, but it\'s super fast.'); return;
      }
      if (onBat(x, y)) return choose('bat'); if (onCap(x, y)) return choose('cap');
      if (dist(x, y, ...SW) < 58 || dist(x, y, ...LAMP) < 62) return lampSwitch();
      if (dist(x, y, ...DY) < 80) { Sound.boing(); return; }
      Sound.tap(Math.floor(x / 80));
    };
    st.onUp = () => { s.hold = false; };
    function lampSwitch() {
      Sound.click(); if (s.lamp) { s.lamp = false; return; }
      if (s.pick === 'cap') {
        if (s.cap < .3) { ui.say('It needs more energy. <b>Hold the yellow button</b> to fill it up.'); return; }
        s.cap = 0; s.flash = st.t; Sound.flashPop();
        if (earn('flash', ...LAMP)) ui.say('Flash! A capacitor can let go of its energy all at once. A camera flash works this way too.'); else ui.say('Flash! All gone!'); return;
      }
      if (s.bat < .05) { ui.say('It needs more energy. <b>Hold the yellow button</b> to fill it up.'); return; }
      s.lamp = true; s.lampT = 0; Sound.tap(6);
    }
    function step(dt) {
      s.sp += ((s.hold ? 13 : 0) - s.sp) * Math.min(1, dt * 4); if (!s.hold && s.sp < .1) s.sp = 0; s.a += s.sp * dt; if (s.hold) s.lastAct = st.t;
      Sound.hum(s.sp > .5 ? .012 + .002 * s.sp : 0, 70 + 10 * s.sp);
      if (s.hold) { if (s.pick === 'bat') s.bat = Math.min(1, s.bat + .17 * dt); else s.cap = Math.min(1, s.cap + 1.3 * dt); }
      if (s.lamp) { s.bat = Math.max(0, s.bat - .09 * dt); s.lampT += dt; s.flow += 60 * dt; if (!s.hold) s.batSecs += dt; if (!s.bat) { s.lamp = false; Sound.plunk(); } }
      s.glow += ((s.lamp ? 1 : 0) - s.glow) * Math.min(1, dt * 8);
      if (s.pick === 'bat' && s.bat >= 1 && !s.told.full) { s.told.full = true; Sound.grow(2); if (earn('charge', BAT.x + 54, BAT.y + 60)) news('Full up! Charging changed the special stuff inside the battery, called <b>chemicals</b>. Your energy is saved in there.'); news('Now let go of the button and <b>tap the lamp</b>!'); }
      if (s.lamp && !s.hold && s.sp < .5 && s.lampT > .8 && found('charge') && earn('lamp', ...LAMP)) { ui.say('The lamp is on, and nobody is spinning! The battery is giving back the energy you saved.'); if (!found('fast')) news('Now try the other one. <b>Tap the capacitor</b>!'); }
      if (s.cap >= 1 && !s.told.cap) { s.told.cap = true; Sound.sparkle(); if (earn('fast', ...CAP)) news('Full already! A <b>capacitor</b> packs extra electrons onto a metal plate, and that\'s super quick.'); if (!found('flash')) news('Let go, then <b>tap the lamp</b> and watch closely!'); }
      if (!s.told.ask && found('lamp') && found('flash') && !found('longer') && st.t - s.flash > 1.2 && !s.hold) { s.told.ask = s.ask = true; news('Which one can keep the lamp on longer? <b>Tap it</b>!'); }
    }
    // the capacitor: two plates; charging crowds electrons onto one of them
    function capacitor(c, x, y, lv, over, on) {
      const box = rrect(x - 78, y - 66, 156, 132, 20); c.save(); if (over) glowOn(c); c.fillStyle = PC.deep; c.fill(box); c.restore(); c.strokeStyle = on ? PC.lemon : '#7FB7B8'; c.lineWidth = on ? 5 : 3; c.stroke(box);
      wire(c, [[x - 78, y], [x - 17, y]], 7); wire(c, [[x + 17, y], [x + 78, y]], 7);
      for (const px of [-19, 9]) { const p = rrect(x + px, y - 48, 12, 96, 4); c.fillStyle = PC.metal; c.fill(p); c.strokeStyle = C.ink; c.lineWidth = 3; c.stroke(p); }
      const n = Math.round(lv * 14); for (let i = 0; i < n; i++) { c.fillStyle = PC.lemon; c.strokeStyle = PC.dark; c.lineWidth = 1.5; c.beginPath(); c.arc(x - 28 - (i % 2) * 13, y - 42 + Math.floor(i / 2) * 14, 5.5, 0, TAU); c.fill(); c.stroke(); }
    }
    st.draw = (c, t, dt) => {
      step(dt); const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, PC.deep); g.addColorStop(1, PC.night); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = '#062B32'; c.fillRect(0, 462, W, 98); c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(0, 460, W, 4);
      const flash = clamp(1 - (t - s.flash) / .7, 0, 1), lit = Math.max(s.glow * .85, flash), bat = s.pick === 'bat', target = bat ? [BAT.x, 150] : [CAP[0] - 78, CAP[1]];
      // wires: the faint ones aren't connected; electrons run in the connected ones
      const inB = [J, [346, 214], [346, 150], [BAT.x, 150]], inC = [J, [346, 214], [346, CAP[1]], [CAP[0] - 78, CAP[1]]], outB = [[BAT.x + BAT.w, 150], [OUTJ[0], 150], OUTJ, [LAMP[0], OUTJ[1]], [LAMP[0], 236]], outC = [[CAP[0] + 78, CAP[1]], [OUTJ[0], CAP[1]], OUTJ, [LAMP[0], OUTJ[1]], [LAMP[0], 236]];
      c.globalAlpha = .28; wire(c, bat ? inC : inB); wire(c, bat ? outC : outB); c.globalAlpha = 1; wire(c, [[DY[0] + 70, 214], J]); wire(c, bat ? inB : inC); wire(c, bat ? outB : outC);
      const filling = s.hold && (bat ? s.bat < 1 : s.cap < 1); if (filling) { electrons(c, [[DY[0] + 84, 214], [REC[0] - 26, 214]], 9 * Math.cos(s.a), { gap: 20 }); electrons(c, bat ? inB : inC, s.a * 6, { loop: true }); }
      if (s.lamp) electrons(c, outB, s.flow, { loop: true });
      dynamo(c, ...DY, 80, s.a, { loops: 3, mag: 1 }); label(c, "Dynamo", DY[0], 318, { size: 20, color: '#fff', stroke: null });
      const rb = rrect(REC[0] - 25, REC[1] - 34, 50, 68, 10); c.fillStyle = PC.night; c.fill(rb); c.strokeStyle = '#7FB7B8'; c.lineWidth = 3; c.stroke(rb); c.fillStyle = c.strokeStyle = PC.lemon; c.lineWidth = 4; c.beginPath(); c.moveTo(REC[0] - 12, 200); c.lineTo(REC[0] + 8, 214); c.lineTo(REC[0] - 12, 228); c.closePath(); c.fill(); c.beginPath(); c.moveTo(REC[0] + 12, 200); c.lineTo(REC[0] + 12, 228); c.stroke(); label(c, "Rectifier", REC[0], 160, { size: 17, color: '#fff', stroke: null });
      const bz = rrect(BAT.x - 12, BAT.y - 22, BAT.w + 24, BAT.h + 34, 24); if (bat || st.over(bz)) { c.save(); if (st.over(bz)) glowOn(c); c.strokeStyle = bat ? PC.lemon : '#7FB7B8'; c.lineWidth = 5; c.stroke(bz); c.restore(); } bigBattery(c, BAT.x, BAT.y, BAT.w, BAT.h, s.bat, t); label(c, "Battery", BAT.x + 54, 270, { size: 20, color: '#fff', stroke: null });
      capacitor(c, ...CAP, s.cap, st.over(rrect(CAP[0] - 78, CAP[1] - 66, 156, 132, 20)), !bat); label(c, "Capacitor", CAP[0], 480, { size: 20, color: '#fff', stroke: null });
      const lp = lightBulb(c, ...LAMP, 1.15, lit, { halo: 190 }); st.over(lp); label(c, "Lamp", LAMP[0], 92, { size: 20, color: '#fff', stroke: null });
      // the lamp's switch
      const sp = rrect(SW[0] - 52, SW[1] - 28, 104, 56, 28), so = st.over(sp); c.save(); if (so) glowOn(c); c.fillStyle = s.lamp ? '#4FAE52' : '#7D9596'; c.fill(sp); c.restore(); c.strokeStyle = C.ink; c.lineWidth = 4; c.stroke(sp); c.fillStyle = '#fff'; c.beginPath(); c.arc(SW[0] + (s.lamp ? 24 : -24), SW[1], 21, 0, TAU); c.fill(); c.stroke(); label(c, s.lamp ? "On" : "Off", SW[0], 444, { size: 20, color: '#fff', stroke: null });
      if (s.batSecs > 1) label(c, `The battery lit it for ${Math.floor(s.batSecs)} seconds`, 640, 510, { size: 19, color: PC.lemon, stroke: null });
      if (flash > 0 && !RM) { c.fillStyle = `rgba(255,250,215,${.2 * flash})`; c.fillRect(0, 0, W, H); }
      holdButton(c, ...HOLD, "Hold to charge!", s.hold ? 1 : 0, st.over(rrect(HOLD[0] - 118, HOLD[1] - 30, 236, 60, 30)));
      const bob = RM ? 0 : Math.abs(Math.sin(t * 4)) * 6; if (s.ask) label(c, "Which lasts longer?", 438, 318 - bob, { size: 21, color: PC.lemon, stroke: PC.dark });
      else if (!s.hold && !s.lamp && t - s.lastAct > 4 && (bat ? s.bat >= 1 && !found('lamp') : s.cap >= 1 && !found('flash'))) label(c, "Tap the lamp!", SW[0], 346 - bob, { size: 20, color: PC.lemon, stroke: PC.dark });
    };
    ui.button('Start over', () => { ui.fresh(); reset(); Sound.pop(); ui.say(A_store.intro); });
    ui.hint("Never open a battery, a camera or a charger. A capacitor inside can shock you, even when it's switched off! Only charge batteries that say rechargeable, in their own charger. Keep small round batteries away from mouths, noses and ears. If anyone swallows one, tell a grown-up right away. It's an emergency!");
    reset();
    return { stage: st, state: () => s, geo: { hold: HOLD, bat: [BAT.x + 54, 150], cap: CAP, lamp: LAMP, sw: SW }, destroy() { Sound.hum(0); st.destroy(); } };
  }
};
