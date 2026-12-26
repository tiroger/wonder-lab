/* ============ Activity: Make a Magnet (an electromagnet) ============ */
// Wrap wire around a nail, connect a battery with a switch, and the nail picks up paper clips. More loops pick up more clips,
// and with the switch off they all drop. A compass needle swings toward the nail while it's a magnet.
const A_magnet = {
  id: 'power.magnet', name: 'Make a Magnet', icon: 'magnet',
  badge: { id: 'power.b.magnet', name: 'Magnet Maker', desc: 'You made a magnet that turns on and off!', how: 'Not yet! Wrap the nail and pick up paper clips in <b>Make a Magnet</b>.', reward: 'bigMagnet' },
  stars: [{ id: 'power.magnet.wrap', name: 'Wrap the wire' }, { id: 'power.magnet.on', name: 'Turn it on' }, { id: 'power.magnet.off', name: 'Turn it off' }, { id: 'power.magnet.more', name: 'More loops, more clips' }, { id: 'power.magnet.compass', name: 'Test with a compass' }],
  intro: 'A moving magnet can make electricity. Can electricity make a magnet? Let\'s find out! <b>Tap the nail</b> to wrap wire around it.',
  facts: ['Did you know? Junkyard cranes use giant electromagnets to lift whole cars. Turn off the electricity, and the car drops!', 'Did you know? Many doorbells, speakers and electric motors have electromagnets inside.'],
  mount(host, ui) {
    const st = new Stage(host, 'A workbench with a big iron nail held in a stand, a battery, a switch, a pile of paper clips and a compass.');
    const NY = 226, N0 = 286, TIP = 604, COIL = [326, 548], BAT = { x: 58, y: 150, w: 92, h: 150 }, SW = [268, 420], PILE = [600, 452], CMP = [708, 120], BENCH = 470, CLIPS = [0, 2, 5, 9], LOOPS = [0, 8, 16, 24];
    const found = k => !!Store.data.stars['power.magnet.' + k];
    const earn = (k, x, y) => { const got = ui.award('power.magnet.' + k, ...st.client(x, y)); if (got) s.earnedHere = true; return got; };
    const r0 = seeded(12), REST = Array.from({ length: 11 }, (_, i) => ({ x: PILE[0] - 74 + (i % 6) * 29 + r0() * 8, y: PILE[1] + (i > 5 ? -10 : 4) + r0() * 6, a: r0() * 3 }));
    // where clips hang: the first ones on the nail's tip, the rest in chains below
    const HANG = [[596, 262, 1.5], [570, 262, 1.65], [606, 304, 1.4], [562, 304, 1.7], [630, 248, .9], [612, 346, 1.55], [556, 346, 1.6], [646, 284, 1.2], [584, 316, 1.5]];
    let s;
    function reset() { s = { lvl: 0, on: false, k: 0, onLvl: 0, flow: 0, needle: -PI / 2, clips: REST.map(r => ({ ...r, up: 0 })), wrapT: -9, lastAct: Loop.t, told: {}, earnedHere: false }; }

    function flip() {
      Sound.click();
      if (!s.on) {
        if (!s.lvl) { Sound.oops(); ui.say('First, <b>tap the nail</b> to wrap the wire around it.'); return; }
        const before = s.onLvl; s.on = true; s.onLvl = Math.max(s.onLvl, s.lvl); Sound.zap(); for (let i = 0; i < CLIPS[s.lvl]; i++) Sound.clink(.15 + i * .06);
        if (earn('on', TIP, NY)) ui.say('Look at that! Electricity flows through the loops, and the nail turns into a magnet. It\'s an <b>electromagnet</b>! <b>Tap the switch</b> to turn it off.');
        else if (before && s.lvl > before && earn('more', TIP, NY + 60)) ui.say('More loops make a stronger magnet. Look at all those clips!');
        else ui.say('The magnet is on!');
        if (found('off') && found('more') && !found('compass')) ui.say('Now <b>tap the compass</b> to see what the needle does!', { queue: true });
        return;
      }
      s.on = false; for (let i = 0; i < 3; i++) Sound.clink(.25 + i * .07);
      if (earn('off', TIP, NY)) ui.say('No electricity, no magnet! The clips let go. You can turn this magnet on and off.'); else ui.say('The magnet is off!');
      if (!found('more') && s.lvl < 3) ui.say('Can you pick up more clips? <b>Tap the nail</b> to add more loops, then turn it on!', { queue: true });
    }
    function wrap() {
      if (s.on) { Sound.oops(); ui.say('Turn the switch off first, then wrap.'); return; }
      if (s.lvl >= 3) { Sound.tap(2); ui.say(found('more') ? 'That\'s all the wire we have!' : 'That\'s all the wire we have! <b>Tap Start over</b> to compare fewer loops.'); return; }
      s.lvl++; s.wrapT = st.t; Sound.fwip(); Sound.tap(s.lvl * 2);
      if (earn('wrap', (COIL[0] + COIL[1]) / 2, NY)) ui.say('Each time the wire goes around the nail, that\'s one <b>loop</b>. Now <b>tap the switch</b> to let the electricity flow!'); else ui.say('More loops!');
    }
    st.onDown = (x, y) => {
      s.lastAct = st.t;
      if (dist(x, y, ...CMP) < 62) {
        Sound.tap(8); if (s.on) { earn('compass', ...CMP); ui.say('The needle swung to the nail! A compass needle is a tiny magnet, so it feels the electromagnet pull.'); } else ui.say('The compass needle points north. <b>Turn on the switch</b>, then <b>tap the compass</b> again!'); return;
      }
      if (Math.abs(x - SW[0]) < 74 && Math.abs(y - SW[1]) < 48) return flip();
      if (x > N0 - 16 && x < TIP + 6 && Math.abs(y - NY) < 48) return wrap();
      if (x > BAT.x - 8 && x < BAT.x + BAT.w + 8 && y > BAT.y - 20 && y < BAT.y + BAT.h) { Sound.tap(4); ui.say('The battery pushes the electricity.'); return; }
      Sound.tap(Math.floor(x / 80));
    };
    function clip(c, x, y, a) { c.save(); c.translate(x, y); c.rotate(a); c.lineCap = 'round'; c.lineJoin = 'round'; const p = new Path2D('M-12 -7 H13 A7 7 0 0 1 13 7 H-15 A5 5 0 0 1 -15 -3 H10'); c.strokeStyle = C.ink; c.lineWidth = 6; c.stroke(p); c.strokeStyle = '#C8D6DA'; c.lineWidth = 3; c.stroke(p); c.restore(); }
    st.draw = (c, t, dt) => {
      s.k += ((s.on ? 1 : 0) - s.k) * Math.min(1, dt * 8); s.flow += s.on ? 70 * dt : 0;
      const want = s.on ? Math.atan2(NY - CMP[1], TIP - CMP[0]) - TAU : -PI / 2; s.needle += (want - s.needle) * Math.min(1, dt * 5);
      s.clips.forEach((q, i) => { const n = CLIPS[s.lvl], go = s.on && i < n; q.up = clamp(q.up + (go ? dt * 5 : -dt * 4), 0, 1); });
      // the workshop wall and bench
      const g = c.createLinearGradient(0, 0, 0, BENCH); g.addColorStop(0, '#DDF1EE'); g.addColorStop(1, '#C4E2DD'); c.fillStyle = g; c.fillRect(0, 0, W, BENCH); const tg = c.createLinearGradient(0, BENCH, 0, H); tg.addColorStop(0, '#B98A55'); tg.addColorStop(1, '#9A6E40'); c.fillStyle = tg; c.fillRect(0, BENCH, W, H - BENCH); c.fillStyle = '#8A5E33'; c.fillRect(0, BENCH - 6, W, 8);
      // wires: battery top to the coil, coil to the switch, switch back to the battery
      const cx0 = COIL[0], cx1 = COIL[0] + LOOPS[s.lvl] * 9.2, mid = BAT.x + BAT.w / 2;
      const w1 = [[mid, BAT.y - 12], [mid, 96], [cx0 - 10, 96], [cx0 - 10, NY - 24]], w2 = [[s.lvl ? cx1 : cx0 + 20, NY + 24], [s.lvl ? cx1 : cx0 + 20, 340], [368, 340], [368, SW[1] + 14], [SW[0] + 46, SW[1] + 14]], w3 = [[SW[0] - 46, SW[1] + 14], [mid, SW[1] + 14], [mid, BAT.y + BAT.h]];
      wire(c, w1); wire(c, w2); wire(c, w3); if (s.on) for (const w of [w1, w2, w3]) electrons(c, w, -s.flow, { loop: true });   // electrons leave the battery's minus end
      // the stand and the nail (iron; it glows softly while it's a magnet)
      c.strokeStyle = C.ink; c.lineWidth = 3.5; c.fillStyle = '#C9955A'; c.fillRect(276, 190, 22, 74); c.strokeRect(276, 190, 22, 74); c.fillRect(282, 264, 10, 100); c.strokeRect(282, 264, 10, 100); const ft = rrect(244, 356, 86, 14, 5); c.fill(ft); c.stroke(ft);
      const nail = new Path2D(`M${N0 + 10} ${NY - 11} H${TIP - 36} L${TIP} ${NY} L${TIP - 36} ${NY + 11} H${N0 + 10} Z`), head = rrect(N0 - 8, NY - 26, 18, 52, 5), zone = rrect(N0 - 12, NY - 44, TIP - N0 + 18, 88, 20), over = !s.on && s.lvl < 3 && st.over(zone);
      if (s.k > .02) { c.strokeStyle = `rgba(255,90,78,${.5 * s.k})`; c.lineWidth = 3; for (let i = 1; i <= s.lvl + 1; i++) { c.setLineDash([10, 9]); c.lineDashOffset = RM ? 0 : -t * 22; c.beginPath(); c.ellipse(446, NY, 176 + i * 12, 34 + i * 19, 0, 0, TAU); c.stroke(); } c.setLineDash([]); }
      c.save(); if (over) glowOn(c); c.fillStyle = '#8E9AA3'; c.fill(nail); c.fill(head); c.restore(); c.strokeStyle = C.ink; c.lineWidth = 3.5; c.stroke(nail); c.stroke(head); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(N0 + 14, NY - 7, TIP - N0 - 56, 4);
      const wk = RM ? 1 : clamp((t - s.wrapT) / .5, 0, 1), n = s.lvl ? Math.round(lerp(LOOPS[s.lvl - 1], LOOPS[s.lvl], wk)) : 0;
      c.lineCap = 'round'; for (let i = 0; i < n; i++) { const x = cx0 + i * 9.2; c.strokeStyle = PC.wireDeep; c.lineWidth = 9; c.beginPath(); c.moveTo(x - 2, NY - 22); c.quadraticCurveTo(x + 8, NY, x + 2, NY + 22); c.stroke(); c.strokeStyle = PC.wire; c.lineWidth = 5.5; c.stroke(); }
      if (s.lvl) label(c, `${LOOPS[s.lvl]} loops`, 440, NY - 58, { size: 21 });
      bigBattery(c, BAT.x, BAT.y, BAT.w, BAT.h, .9, t);
      // paper clips: on the bench, or stuck to the nail
      s.clips.forEach((q, i) => { const h = HANG[i], u = ease(q.up); if (h) clip(c, lerp(q.x, h[0], u), lerp(q.y, h[1], u) - Math.sin(PI * u) * 12, lerp(q.a, h[2], u)); else clip(c, q.x, q.y, q.a); });
      if (s.on) label(c, `${CLIPS[s.lvl]} clips`, 700, 330, { size: 21 }); else label(c, "Paper clips", PILE[0], 500, { size: 18 });
      // the switch: a lever that closes the gap
      const so = st.over(rrect(SW[0] - 70, SW[1] - 46, 140, 88, 14)), sb = rrect(SW[0] - 62, SW[1] + 6, 124, 30, 8); c.save(); if (so) glowOn(c); c.fillStyle = PC.night; c.fill(sb); c.restore(); c.strokeStyle = C.ink; c.lineWidth = 3.5; c.stroke(sb);
      for (const x of [-46, 46]) { c.fillStyle = PC.metal; c.beginPath(); c.arc(SW[0] + x, SW[1] + 8, 9, 0, TAU); c.fill(); c.stroke(); } c.save(); c.translate(SW[0] - 46, SW[1] + 6); c.rotate(lerp(-.62, 0, s.k)); c.strokeStyle = C.ink; c.lineWidth = 13; c.beginPath(); c.moveTo(0, 0); c.lineTo(92, 0); c.stroke(); c.strokeStyle = PC.metal; c.lineWidth = 7; c.stroke(); c.fillStyle = PC.coral; c.strokeStyle = C.ink; c.lineWidth = 3.5; c.beginPath(); c.arc(94, -4, 13, 0, TAU); c.fill(); c.stroke(); c.restore(); label(c, s.on ? "Switch: on" : "Switch: off", SW[0], 500, { size: 18 });
      // the compass
      const co = st.over(circle(...CMP, 56)); c.save(); if (co) glowOn(c); c.fillStyle = '#E8B84A'; c.beginPath(); c.arc(...CMP, 54, 0, TAU); c.fill(); c.restore(); c.strokeStyle = C.ink; c.lineWidth = 4; c.beginPath(); c.arc(...CMP, 54, 0, TAU); c.stroke(); c.fillStyle = '#FFFDF5'; c.beginPath(); c.arc(...CMP, 43, 0, TAU); c.fill(); c.lineWidth = 2.5; c.stroke(); label(c, "N", CMP[0], CMP[1] - 32, { size: 15, stroke: null });
      c.save(); c.translate(...CMP); c.rotate(s.needle + (RM ? 0 : Math.sin(t * 5) * .03)); c.lineWidth = 2.5; c.fillStyle = PC.coral; c.beginPath(); c.moveTo(27, 0); c.lineTo(0, -8); c.lineTo(0, 8); c.closePath(); c.fill(); c.stroke(); c.fillStyle = PC.pole; c.beginPath(); c.moveTo(-27, 0); c.lineTo(0, -8); c.lineTo(0, 8); c.closePath(); c.fill(); c.stroke(); c.restore(); label(c, "Compass", CMP[0], 196, { size: 18 });
      const bob = RM ? 0 : Math.abs(Math.sin(t * 4)) * 6; if (t - s.lastAct > 4) { if (!s.lvl) label(c, "Tap the nail!", 440, NY - 62 - bob, { size: 21, color: '#B4500F' }); else if (!s.on && !found('on')) label(c, "Tap the switch!", SW[0], SW[1] - 60 - bob, { size: 20, color: '#B4500F' }); }
      if (s.earnedHere && !s.told.all && A_magnet.stars.every(q => Store.data.stars[q.id])) { s.told.all = true; ui.say('Moving magnets can make electricity, and flowing electricity can make magnets. They\'re a team called <b>electromagnetism</b>!', { queue: true }); }
    };
    ui.button('Start over', () => { ui.fresh(); reset(); Sound.pop(); ui.say(A_magnet.intro); });
    ui.hint("Want to make a real one? Ask a grown-up to help. Use a small AA battery and wire with a plastic or enamel coat, and connect it for only a few seconds at a time. The wire and battery can get hot!");
    reset();
    return { stage: st, state: () => s, geo: { nail: [440, NY], sw: SW, compass: CMP }, destroy() { st.destroy(); } };
  }
};
