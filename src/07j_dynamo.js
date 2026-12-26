/* ============ Activity: Build a Dynamo ============ */
// Turn the crank and a magnet spins between loops of wire, which lights a bulb in a dark garden. Three animals are hiding there.
// Speed, the number of loops and the magnet's size each change how bright it gets; the owl only shows with all three.
const DYN_TOP = 14, DYN_LOOPS = { 2: .4, 4: .7, 6: 1 }, DYN_MAG = [0, .62, 1];
const DYN_PALS = [{ id: 'hog', at: .2 }, { id: 'cat', at: .52 }, { id: 'owl', at: .86 }];
// each animal: its eyes shine in the dark; a (0..1) is how well the light shows the rest
const DYN_DRAW = {
  hog(c, a, open) {
    c.save(); c.translate(120, -26); c.globalAlpha = a; c.fillStyle = '#9B6A4A'; c.fill(new Path2D('M352 546L346 532L358 530L354 514L369 518L370 502L383 510L391 496L401 508L413 498L417 512L431 508L430 522Q452 528 456 542Q450 548 430 548H356z'));
    c.fillStyle = '#F1D3A8'; c.fill(new Path2D('M418 548Q414 520 432 520Q450 526 458 540Q452 549 418 548z')); c.fillStyle = PC.dark; c.beginPath(); c.arc(458, 539, 5, 0, TAU); c.fill();
    c.globalAlpha = 1; if (open) { c.fillStyle = '#fff'; c.beginPath(); c.arc(434, 532, 6, 0, TAU); c.fill(); c.fillStyle = PC.dark; c.beginPath(); c.arc(435, 532, 3.2, 0, TAU); c.fill(); } c.restore();
  },
  cat(c, a, open) {
    c.save(); c.translate(160, -24); c.globalAlpha = a; c.strokeStyle = '#E9833A'; c.lineWidth = 10; c.lineCap = 'round'; c.stroke(new Path2D('M584 494Q616 480 602 446'));
    c.fillStyle = '#FF9D4D'; c.fill(new Path2D('M530 498Q530 436 558 436T588 498z')); c.fill(new Path2D('M532 398L536 370L551 384H567L582 370L586 398Q588 432 559 432T532 398z'));
    c.fillStyle = '#C9601F'; c.fill(new Path2D('M553 384l3 12 3-12zM562 384l3 10 3-10z')); c.fillStyle = '#FFE3C4'; c.fill(new Path2D('M547 498q0-34 11-34t11 34z')); c.fillStyle = '#C43D3D'; c.fill(new Path2D('M555 415h8l-4 5z'));
    c.strokeStyle = '#7A3312'; c.lineWidth = 2.5; c.stroke(new Path2D('M549 421q5 5 10 0q5 5 10 0'));
    c.globalAlpha = 1; if (open) for (const x of [547, 571]) { c.fillStyle = '#D9FF8A'; c.beginPath(); c.ellipse(x, 404, 8, 9, 0, 0, TAU); c.fill(); c.fillStyle = PC.dark; c.beginPath(); c.ellipse(x, 404, 2.8, 7, 0, 0, TAU); c.fill(); } c.restore();
  },
  owl(c, a, open) {
    c.save(); c.translate(-48, 4); c.globalAlpha = a; c.fillStyle = '#B8754A'; c.fill(new Path2D('M92 128L104 142H138L150 128Q160 170 150 196Q121 232 92 196Q82 170 92 128z'));
    c.fillStyle = '#F1D3A8'; c.beginPath(); c.ellipse(121, 190, 19, 22, 0, 0, TAU); c.fill(); c.fillStyle = '#8D5232'; c.fill(new Path2D('M88 158Q76 186 94 204Q98 180 88 158M154 158Q166 186 148 204Q144 180 154 158'));
    c.strokeStyle = '#FFB02E'; c.lineWidth = 4; c.lineCap = 'round'; c.stroke(new Path2D('M110 212v8M116 214v7M127 214v7M133 212v8')); c.fillStyle = '#FFB02E'; c.fill(new Path2D('M115 166h12l-6 11z'));
    c.globalAlpha = 1; if (open) { c.fillStyle = '#fff'; for (const x of [107, 135]) { c.beginPath(); c.arc(x, 156, 13, 0, TAU); c.fill(); } c.fillStyle = PC.dark; for (const x of [109, 133]) { c.beginPath(); c.arc(x, 157, 6, 0, TAU); c.fill(); } } c.restore();
  }
};
let dynSparkSaid = false; // Pip links the bulb to the storm in Cloud Maker once per visit to the app
const A_dynamo = {
  id: 'power.dynamo', name: 'Build a Dynamo', icon: 'dynamo',
  badge: { id: 'power.b.dynamo', name: 'Dynamo Builder', desc: 'You turned spinning into electricity and lit up the night!', how: 'Not yet! Spin the crank and find out what makes the bulb brighter in <b>Build a Dynamo</b>.', reward: 'bikeLamp' },
  stars: [{ id: 'power.dynamo.spin', name: 'Spin to make light' }, { id: 'power.dynamo.fast', name: 'Faster is brighter' }, { id: 'power.dynamo.still', name: 'Stop the magnet' }, { id: 'power.dynamo.loops', name: 'More loops' }, { id: 'power.dynamo.magnet', name: 'A bigger magnet' }, { id: 'power.dynamo.pals', name: 'Find 3 animals' }],
  intro: 'A <b>dynamo</b> turns spinning into electricity! Three animals are hiding in the dark. <b>Turn the crank</b> in circles, or <b>hold the yellow button</b>, to light the bulb.',
  facts: ['Did you know? In 1831, Michael Faraday found out that moving a magnet near loops of wire makes electricity.', 'Did you know? Some bike lights have no battery. A little dynamo makes electricity while the wheel spins!'],
  mount(host, ui) {
    const st = new Stage(host, 'A dark garden at night. A yellow crank turns a magnet between loops of wire, and wires lead to a light bulb on a post. Three pairs of eyes shine in the dark.');
    const CR = [150, 352], DY = [372, 318], R = 112, BULB = [628, 128], HOLD = [170, 508];
    const LOOPS = [[2, "A few", 306], [4, "Some", 410], [6, "Lots", 514]], MAGS = [[0, "None", 306], [1, "Small", 410], [2, "Big", 514]], LY = 38, MY = 104;
    const OUT = [[DY[0] + 70, DY[1] - 62], [540, 236], [616, 236], [616, 178]], BACK = [[640, 178], [640, 420], [DY[0] + 74, 420], [DY[0] + 60, DY[1] + 66]];
    let s;
    function reset() { s = { a: -.6, v: 0, b: 0, loops: 4, mag: 1, hold: false, grab: null, acc: 0, seen: {}, lit: false, turn: 0, used: false, lastAct: Loop.t, told: {}, earnedHere: false }; }
    const earn = (k, x, y) => { const got = ui.award('power.dynamo.' + k, ...st.client(x, y)); if (got) s.earnedHere = true; return got; };
    const power = () => DYN_LOOPS[s.loops] * DYN_MAG[s.mag];
    const crankAngle = (x, y) => Math.atan2(y - CR[1], x - CR[0]);
    const news = line => ui.say(line, { queue: true });
    const pillAt = (x, y, cx, cy) => Math.abs(x - cx) < 52 && Math.abs(y - cy) < 33;

    const onHold = (x, y) => Math.abs(x - HOLD[0]) < 120 && Math.abs(y - HOLD[1]) < 36;
    st.holds = (x, y) => onHold(x, y) || dist(x, y, ...CR) < 100;
    st.onDown = (x, y) => {
      s.lastAct = st.t;
      if (onHold(x, y)) { s.hold = s.used = true; Sound.tap(1); return; }
      if (dist(x, y, ...CR) < 100) { s.grab = crankAngle(x, y); s.used = true; s.acc = 0; Sound.click(); return; }
      for (const [v, , px] of LOOPS) if (pillAt(x, y, px, LY)) { if (s.loops !== v) { s.loops = v; Sound.tap(v); if (s.v < 1) ui.say('Now give it a spin!'); } return; }
      for (const [v, , px] of MAGS) if (pillAt(x, y, px, MY)) { if (s.mag !== v) { s.mag = v; Sound.tap(v + 5); if (s.v < 1) ui.say('Now give it a spin!'); } return; }
      if (dist(x, y, ...DY) < R) { Sound.boing(); ui.say('The magnet sits between loops of wire.'); return; }
      Sound.tap(Math.floor(x / 80));
    };
    st.onMove = (x, y) => { if (s.grab == null) return; const n = crankAngle(x, y); let d = n - s.grab; if (d > PI) d -= TAU; if (d < -PI) d += TAU; s.acc += d; s.grab = n; };
    st.onUp = () => { s.hold = false; s.grab = null; };

    function step(dt) {
      if (s.grab != null) { s.v = s.v * .8 + clamp(s.acc / Math.max(dt, .008), -DYN_TOP, DYN_TOP) * .2; s.a += s.acc; s.turn += Math.abs(s.acc); s.acc = 0; s.lastAct = st.t; }
      else { if (s.hold) { s.v = Math.min(DYN_TOP, s.v + 11 * dt); s.lastAct = st.t; } else { s.v *= Math.exp(-1.1 * dt); if (Math.abs(s.v) < .15) s.v = 0; } s.a += s.v * dt; s.turn += Math.abs(s.v * dt); }
      const sp = Math.abs(s.v) / DYN_TOP; s.b += (Math.min(1, power() * sp) - s.b) * Math.min(1, dt * 6); if (s.b < .004 && !(power() * sp)) s.b = 0; // only settle to 0 when stopping: on a 120 Hz screen each frame's push is tiny
      if (s.turn > PI) { s.turn -= PI; Sound.click(); }
      Sound.hum(sp > .04 && s.mag ? .012 + .035 * sp : 0, 70 + 150 * sp);
      // what the kid just found out
      if (s.b > .12 && !s.lit) { s.lit = true; if (earn('spin', ...BULB)) news('It glows! The spinning magnet pushes teeny bits in the wire, called <b>electrons</b>. Moving electrons are <b>electricity</b>!'); if (!dynSparkSaid) { dynSparkSaid = true; news('Lightning is electricity too, just much bigger!'); } }
      for (const p of DYN_PALS) if (s.b >= p.at && !s.seen[p.id]) {
        s.seen[p.id] = true; Sound.sparkle();
        if (p.id === 'hog') news('You found the hedgehog!'); if (p.id === 'cat') news('You found the cat! Meow!'); if (p.id === 'owl') news('You found the owl! Hoo, hoo!');
      }
      if (sp > .8 && s.b > .2 && earn('fast', ...BULB)) news('Whee! Faster spinning makes more electricity, so the bulb gets brighter.');
      if (sp > .7 && s.loops === 6 && s.mag && earn('loops', DY[0] - 70, DY[1])) news('More loops, more light! The magnet pushes electrons in every loop of wire.');
      if (sp > .7 && s.mag === 2 && earn('magnet', ...DY)) news('This big magnet is stronger, so it pushes the electrons harder.');
      if (sp > .3 && !s.mag && !s.told.none) { s.told.none = true; news('It spins, but there\'s no magnet. No magnet, no electricity!'); }
      if (s.lit && s.v === 0 && s.b === 0) { s.lit = false; if (s.mag && earn('still', ...DY)) news('The magnet stopped, so the light went out. A magnet sitting still can\'t push the electrons.'); }
      if (DYN_PALS.every(p => s.seen[p.id]) && earn('pals', ...BULB)) news('You found all three animals! Your dynamo is super strong.');
      if (s.seen.hog && !s.seen.owl && s.v === 0 && s.b === 0 && !s.told.more) { s.told.more = true; news('Someone is still hiding! Try <b>lots of loops</b> and a <b>big magnet</b>.'); }
    }
    st.draw = (c, t, dt) => {
      step(dt); nightScene(c, t);
      // the tree with the owl's branch
      c.fillStyle = '#052A31'; c.fill(new Path2D('M-10 500 Q10 360 -4 40 H26 Q24 190 30 214 L126 220 Q134 226 126 232 L30 240 Q26 390 44 500 Z')); c.fillStyle = '#0D5A4B'; c.fill(new Path2D('M-60 80 Q-50 10 14 18 Q50 -20 96 16 Q140 26 126 70 Q118 106 76 94 Q40 126 6 100 Q-46 114 -60 80 Z'));
      if (s.b > 0) { const g = c.createRadialGradient(...BULB, 10, ...BULB, 640); g.addColorStop(0, `rgba(255,240,150,${.75 * s.b})`); g.addColorStop(.35, `rgba(255,225,77,${.34 * s.b})`); g.addColorStop(1, 'rgba(255,225,77,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
      const open = i => RM || (t + i * 1.7) % 5 > .16; DYN_PALS.forEach((p, i) => DYN_DRAW[p.id](c, clamp((s.b - p.at + .12) / .12, 0, 1), open(i)));
      // the lamp post, the wires with their electrons, then the bulb
      c.fillStyle = '#8FB4B4'; c.strokeStyle = C.ink; c.lineWidth = 3; c.fillRect(622, 176, 12, 296); c.strokeRect(622, 176, 12, 296); const foot = new Path2D('M596 474 Q628 452 660 474 Z'); c.fill(foot); c.stroke(foot);
      wire(c, OUT); wire(c, BACK); const jig = 26 * power() * Math.cos(s.a * 2.5) * (Math.abs(s.v) > .15 ? 1 : 0); electrons(c, OUT, jig); electrons(c, BACK, jig);
      lightBulb(c, ...BULB, 1.05, Math.min(1, s.b * 1.5), { halo: 90 });
      // the belt, the dynamo and the crank
      c.strokeStyle = '#1D120A'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(CR[0], CR[1] - 58); c.lineTo(DY[0], DY[1] - 22); c.moveTo(CR[0], CR[1] + 58); c.lineTo(DY[0], DY[1] + 22); c.stroke();
      const stand = new Path2D(`M${DY[0] - 60} ${DY[1] + 96} L${DY[0] - 84} 472 H${DY[0] + 84} L${DY[0] + 60} ${DY[1] + 96} Z`); c.fillStyle = PC.metalDeep; c.fill(stand); c.strokeStyle = C.ink; c.lineWidth = 3.5; c.stroke(stand);
      dynamo(c, ...DY, R, s.a * 2.5, { loops: s.loops, mag: s.mag });
      const overCrank = st.over(circle(...CR, 84)); if (s.grab != null) st.cursor = 'grabbing'; else if (overCrank) st.cursor = 'grab';
      c.save(); c.translate(...CR); if (overCrank || s.grab != null) glowOn(c); c.fillStyle = PC.lemon; c.beginPath(); c.arc(0, 0, 62, 0, TAU); c.fill(); c.shadowBlur = 0; c.strokeStyle = C.ink; c.lineWidth = 4; c.stroke(); c.fillStyle = '#E0B91F'; c.beginPath(); c.arc(0, 0, 46, 0, TAU); c.fill(); c.lineWidth = 2.5; c.stroke();
      c.rotate(s.a); c.strokeStyle = PC.lemon; c.lineWidth = 9; c.beginPath(); c.moveTo(-45, 0); c.lineTo(45, 0); c.moveTo(0, -45); c.lineTo(0, 45); c.stroke(); c.strokeStyle = C.ink; c.lineWidth = 19; c.beginPath(); c.moveTo(0, 0); c.lineTo(66, 0); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 13; c.stroke();
      c.fillStyle = PC.coral; c.strokeStyle = C.ink; c.lineWidth = 3.5; c.beginPath(); c.arc(66, 0, 19, 0, TAU); c.fill(); c.stroke(); c.fillStyle = PC.dark; c.beginPath(); c.arc(0, 0, 9, 0, TAU); c.fill(); c.restore();
      // the choices, the hold button and the names
      label(c, "Wire loops", 248, LY, { size: 20, color: '#fff', stroke: null, align: 'right' }); for (const [v, txt, px] of LOOPS) choicePill(c, txt, px, LY, 96, s.loops === v, st.over(rrect(px - 48, LY - 28, 96, 56, 18)));
      label(c, "Magnet", 248, MY, { size: 20, color: '#fff', stroke: null, align: 'right' }); for (const [v, txt, px] of MAGS) choicePill(c, txt, px, MY, 96, s.mag === v, st.over(rrect(px - 48, MY - 28, 96, 56, 18)));
      holdButton(c, ...HOLD, "Hold to spin!", s.hold ? 1 : 0, st.over(rrect(HOLD[0] - 118, HOLD[1] - 30, 236, 60, 30)));
      if (s.used === false && t - s.lastAct > 4) label(c, "Turn me!", CR[0], CR[1] - 88 - (RM ? 0 : Math.abs(Math.sin(t * 4)) * 6), { size: 21, color: PC.lemon, stroke: PC.dark });
      if (s.earnedHere && !s.told.all && A_dynamo.stars.every(q => Store.data.stars[q.id])) { s.told.all = true; news('Spin faster, add loops, or use a stronger magnet. Those are three ways to make more electricity!'); }
    };
    ui.button('Start over', () => { ui.fresh(); reset(); Sound.pop(); ui.say(A_dynamo.intro); });
    ui.hint("Try it for real: crank a wind-up flashlight slowly, then quickly. There's a tiny dynamo inside! Never poke anything into a wall outlet. That electricity is far stronger and can hurt you very badly.");
    reset();
    return { stage: st, state: () => s, geo: { crank: CR, hold: HOLD, loops: LOOPS.map(l => [l[2], LY]), mags: MAGS.map(m => [m[2], MY]) }, destroy() { Sound.hum(0); st.destroy(); } };
  }
};
