/* ============ Activity: Inside the Wire ============ */
// Slide a magnet through a coil and watch the electrons in a zoomed-in piece of its wire. Swap the wire's material to compare:
// the same slide gives the same push in any of them (the Push bar); what differs is how easily the electrons flow (the Flow bar).
// flow: how well each one conducts, next to copper
const WIRES = [
  { id: 'copper', name: "Copper", atom: '#F59245', edge: '#B8621F', back: '#7A3A12', flow: 1 },
  { id: 'aluminum', name: "Aluminum", atom: '#D5DEE2', edge: '#7D9596', back: '#4D5B61', flow: .61 },
  { id: 'iron', name: "Iron", atom: '#9AA1AB', edge: '#5B626C', back: '#363C45', flow: .17 },
  { id: 'plastic', name: "Plastic", atom: '#FF9DBD', edge: '#C25580', back: '#7D2C4B', flow: 0 }
];
// a tiny electron: a white ball with a minus sign
function electronDot(c, x, y, r = 10) { c.fillStyle = '#fff'; c.strokeStyle = PC.dark; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.stroke(); c.lineWidth = r * .3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - r * .5, y); c.lineTo(x + r * .5, y); c.stroke(); }
const A_wire = {
  id: 'power.wire', name: 'Inside the Wire', icon: 'wire',
  badge: { id: 'power.b.wire', name: 'Electron Mover', desc: 'You moved electrons without even touching them!', how: 'Not yet! Slide the magnet and try every wire in <b>Inside the Wire</b>.', reward: 'wireCoil' },
  stars: [{ id: 'power.wire.move', name: 'Get them moving' }, { id: 'power.wire.back', name: 'In and out' }, { id: 'power.wire.still', name: 'Hold it still' }, { id: 'power.wire.metals', name: 'Same push, different flow' }, { id: 'power.wire.plastic', name: 'Not a metal' }],
  intro: 'Let\'s zoom way in! Wires are full of teeny bits called <b>electrons</b>. <b>Slide the magnet</b> into the loops, or <b>hold the yellow button</b>.',
  facts: ['Did you know? Copper doesn\'t stick to a magnet. But a moving magnet can still push copper\'s electrons!', 'Did you know? Silver lets electrons flow a tiny bit better than copper. But silver costs a lot more, so most wires at home are copper!'],
  mount(host, ui) {
    const st = new Stage(host, 'A bar magnet beside a coil of wire that is joined to a meter. Below, a close-up of the wire shows electrons between big round atoms, with bars for push and flow. Four buttons change what the wire is made of.');
    const COIL = [350, 108], METER = [686, 106], HOLD = [150, 508], X0 = 90, X1 = 520, SLAB = { x: 20, y: 252, w: 540, h: 178 }, PILLS = [346, 476, 602, 728], PY = 508, SWING = 115;
    const ATOMS = [0, 1].flatMap(j => Array.from({ length: 7 - j }, (_, i) => [58 + i * 77 + j * 38, 302 + j * 78]));
    const found = k => !!Store.data.stars['power.wire.' + k];
    const earn = (k, x, y) => { const got = ui.award('power.wire.' + k, ...st.client(x, y)); if (got) s.earnedHere = true; return got; };
    const news = line => ui.say(line, { queue: true });
    const LINES = {
      copper: 'Copper is great! Electrons flow through it so easily.',
      aluminum: 'Aluminum works too! Electrons flow a little less easily than in copper.',
      iron: 'Iron works, but it\'s harder for electrons to get through. See how little they move?',
      plastic: 'Plastic isn\'t a metal. The magnet pushes here too, but the big round <b>atoms</b> hold on tight to their electrons.'
    };
    let s;
    function reset() { s = { mat: 0, x: 120, px: 120, hold: false, grab: null, ph: 0, push: 0, peak: 0, q: 0, went: {}, moving: 0, still: 0, said: false, tried: {}, used: false, lastAct: Loop.t, told: {}, earnedHere: false }; }
    // how much of the magnet's field goes through the loops; when it changes, the electrons get a push
    const field = x => Math.pow(1 + ((x - COIL[0]) / 90) ** 2, -1.5);

    const onHold = (x, y) => Math.abs(x - HOLD[0]) < 120 && Math.abs(y - HOLD[1]) < 36;
    const onMagnet = (x, y) => Math.abs(x - s.x) < 74 && Math.abs(y - COIL[1]) < 42;
    const pillAt = (x, y) => PILLS.findIndex(px => Math.abs(x - px) < 63 && Math.abs(y - PY) < 34);
    const inSlab = (x, y) => x > SLAB.x && x < SLAB.x + SLAB.w && y > SLAB.y && y < SLAB.y + SLAB.h;
    st.holds = (x, y) => onHold(x, y) || onMagnet(x, y);
    st.onDown = (x, y) => {
      s.lastAct = st.t;
      if (onHold(x, y)) { s.hold = s.used = true; s.ph = Math.acos(clamp((COIL[0] - SWING - s.x) / SWING, -1, 1)); Sound.tap(1); return; }
      if (onMagnet(x, y)) { s.grab = x - s.x; s.used = true; Sound.fwip(); return; }
      const i = pillAt(x, y);
      if (i >= 0) { Sound.tap(i + 3); if (i !== s.mat) { s.mat = i; s.moving = s.peak = 0; s.said = false; ui.say('Now slide the magnet!'); } return; }
      if (dist(x, y, ...METER) < 60) { Sound.click(); ui.say('This <b>meter</b> shows which way the electrons are moving.'); return; }
      if (inSlab(x, y)) { Sound.boing(); ui.say(WIRES[s.mat].flow ? 'The big round <b>atoms</b> stay put. Only the loose electrons move.' : LINES.plastic); return; }
      if (x > 580 && y > SLAB.y && y < SLAB.y + SLAB.h) { Sound.tap(6); ui.say('Push is how hard the magnet pushes. Flow is how well the electrons move.'); return; }
      if (Math.abs(x - COIL[0]) < 80 && Math.abs(y - COIL[1]) < 80) { Sound.clink(); ui.say('These loops are all one long wire.'); return; }
      Sound.tap(Math.floor(x / 80));
    };
    st.onMove = x => { if (s.grab != null) s.x = clamp(x - s.grab, X0, X1); };
    st.onUp = () => { s.hold = false; s.grab = null; };

    function step(dt) {
      const M = WIRES[s.mat];
      if (s.hold) { s.ph += 2.6 * dt; s.x = COIL[0] - SWING - SWING * Math.cos(s.ph); }
      if (s.hold || s.grab != null) s.lastAct = st.t;
      if (dt > 0) {
        const e = (field(s.x) - field(s.px)) / dt, same = s.x === s.px; s.px = s.x;
        s.push += (e - s.push) * (1 - Math.exp(-18 * dt)); if (same && Math.abs(s.push) < .01) s.push = 0;
      }
      const p = Math.abs(s.push); s.q += s.push * M.flow * 95 * dt; s.peak = Math.max(p, s.peak - (p > .05 ? .25 : 1.6) * dt, 0);
      Sound.hum(p * M.flow > .1 ? .008 + .008 * Math.min(1, p * M.flow / 2) : 0, 90 + 40 * Math.min(2, p * M.flow));
      if (p > .4) { s.moving += dt; s.still = 0; if (M.flow) s.went[s.push > 0 ? 'in' : 'out'] = true; } else if (p < .05) s.still += dt;
      // what the kid just found out
      if (M.flow && s.moving > .2 && earn('move', 290, 341)) news('They\'re moving! A moving magnet pushes electrons without even touching them.');
      if (s.went.in && s.went.out && found('move') && earn('back', ...METER)) news('Magnet in, they go one way. Magnet out, they go back!');
      if (s.used && found('move') && s.moving && s.still > 1.2 && earn('still', s.x, COIL[1])) news('The magnet stopped, so nothing pushes the electrons. It has to keep moving!');
      if (s.moving > .7 && !s.said) {
        s.said = true; s.tried[M.id] = true;
        if (!M.flow) { if (earn('plastic', 290, 341)) Sound.boing(); news(LINES.plastic); } else if (s.mat || Object.keys(s.tried).length > 1) news(LINES[M.id]);
        if (s.tried.copper && s.tried.aluminum && s.tried.iron && earn('metals', 684, 300)) news('Look at the Push bar. Same slide, same push, in every wire! Only the flow changes.');
      }
      if (!s.told.next && found('move') && found('back') && found('still') && !(found('metals') && found('plastic'))) { s.told.next = true; news('Is every wire the same? <b>Tap another one</b> and slide the magnet again!'); }
      if (s.earnedHere && !s.told.all && A_wire.stars.every(q => Store.data.stars[q.id])) { s.told.all = true; news('You did it! Electrons flow so easily in copper. That\'s why so many wires are made of it.'); }
    }
    // half of the coil: the far side goes behind the magnet, the near side in front
    function coil(c, M, near) {
      c.save(); c.lineCap = 'round'; for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(COIL[0] - 45 + i * 18, COIL[1], 13, 62, 0, near ? -PI / 2 : PI / 2, near ? PI / 2 : PI * 1.5); c.strokeStyle = M.edge; c.lineWidth = 10; c.stroke(); c.strokeStyle = near ? M.atom : mix(M.atom, PC.deep, .35); c.lineWidth = 6; c.stroke(); } c.restore();
    }
    function lead(c, M, pts) { c.save(); c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(...pts[0]); for (const p of pts.slice(1)) c.lineTo(...p); c.strokeStyle = M.edge; c.lineWidth = 10; c.stroke(); c.strokeStyle = M.atom; c.lineWidth = 6; c.stroke(); c.restore(); }
    function bar(c, y, name, v, col) {
      label(c, name, 600, y, { size: 21, color: '#fff', stroke: null, align: 'left' }); const b = rrect(600, y + 16, 168, 26, 13); c.fillStyle = PC.dark; c.fill(b); c.save(); c.clip(b); c.fillStyle = col; c.fillRect(600, y + 16, 168 * clamp(v, 0, 1), 26); c.restore(); c.strokeStyle = '#7FB7B8'; c.lineWidth = 3; c.stroke(b);
    }
    st.draw = (c, t, dt) => {
      step(dt); const M = WIRES[s.mat], g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, PC.deep); g.addColorStop(1, PC.night); c.fillStyle = g; c.fillRect(0, 0, W, H);
      // the coil and its wires to the meter, with the magnet and its field sliding through
      lead(c, M, [[305, 170], [305, 222], [714, 222], [714, 150]]); lead(c, M, [[395, 170], [395, 198], [658, 198], [658, 150]]); coil(c, M, false);
      c.save(); c.translate(s.x, COIL[1]); c.strokeStyle = 'rgba(159,214,214,.75)'; c.lineWidth = 2.5; c.lineCap = 'round'; c.setLineDash([2, 8]);
      for (const d of [-1, 1]) for (const [a, b] of [[104, 72], [78, 46]]) { c.beginPath(); c.moveTo(56, 0); c.bezierCurveTo(a, d * b * .5, a * .6, d * b, 0, d * b); c.bezierCurveTo(-a * .6, d * b, -a, d * b * .5, -56, 0); c.stroke(); } c.restore();
      const hot = s.grab != null || st.over(rrect(s.x - 66, COIL[1] - 32, 132, 64, 12)); if (hot) st.cursor = s.grab != null ? 'grabbing' : 'grab';
      c.save(); if (hot) glowOn(c); barMagnet(c, s.x, COIL[1], 0, 1.05); c.restore(); coil(c, M, true);
      // the meter: its needle leans the way the electrons go
      c.strokeStyle = C.ink; c.lineWidth = 4; c.fillStyle = PC.metal; c.beginPath(); c.arc(...METER, 58, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#FFFDF5'; c.beginPath(); c.arc(...METER, 47, 0, TAU); c.fill(); c.lineWidth = 3; c.stroke();
      c.strokeStyle = PC.steel; c.lineWidth = 3; c.lineCap = 'round'; for (let i = -3; i <= 3; i++) { const a = -PI / 2 + i * .32; c.beginPath(); c.moveTo(METER[0] + Math.cos(a) * 34, METER[1] + 14 + Math.sin(a) * 40); c.lineTo(METER[0] + Math.cos(a) * 40, METER[1] + 14 + Math.sin(a) * 47); c.stroke(); }
      const na = -PI / 2 + .96 * Math.tanh(s.push * M.flow / 1.6); c.strokeStyle = WC.red; c.lineWidth = 5; c.beginPath(); c.moveTo(METER[0], METER[1] + 18); c.lineTo(METER[0] + Math.cos(na) * 42, METER[1] + 18 + Math.sin(na) * 42); c.stroke(); c.fillStyle = C.ink; c.beginPath(); c.arc(METER[0], METER[1] + 18, 6, 0, TAU); c.fill();
      label(c, "Meter", METER[0], 28, { size: 20, color: '#fff', stroke: null });
      // the close-up: a lens on the wire, opened up into a big window
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(468, 226); c.lineTo(SLAB.x + 20, SLAB.y); c.moveTo(492, 226); c.lineTo(SLAB.x + SLAB.w - 20, SLAB.y); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 3.5; c.beginPath(); c.arc(480, 222, 13, 0, TAU); c.stroke();
      const win = rrect(SLAB.x, SLAB.y, SLAB.w, SLAB.h, 22); c.fillStyle = M.back; c.fill(win); c.save(); c.clip(win);
      for (const [ax, ay] of ATOMS) { c.fillStyle = M.atom; c.strokeStyle = M.edge; c.lineWidth = 4; c.beginPath(); c.arc(ax, ay, 26, 0, TAU); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(ax - 9, ay - 11, 8, 5, -.6, 0, TAU); c.fill(); }
      const jig = i => RM ? 0 : Math.sin(t * 5 + i * 2) * 1.5;
      if (M.flow) for (let i = 0; i < 15; i++) { const span = SLAB.w + 40, x = SLAB.x - 20 + ((i * 38.7 + s.q) % span + span) % span; electronDot(c, x, [341, 266, 417][i % 3] + (i % 3 ? 0 : 6 * Math.sin(x / 12.3)) + jig(i)); }
      else ATOMS.forEach(([ax, ay], i) => electronDot(c, ax + 19 + clamp(s.push * 2, -4, 4), ay - 19 + jig(i)));
      c.restore(); c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke(win); label(c, "Zoomed in", 24, 236, { size: 20, color: '#fff', stroke: null, align: 'left' });
      // the same slide always fills the Push bar the same; the Flow bar depends on the wire
      const box = rrect(580, SLAB.y, 208, SLAB.h, 22); c.fillStyle = PC.deep; c.fill(box); c.strokeStyle = '#7FB7B8'; c.lineWidth = 3; c.stroke(box); bar(c, 284, "Push", s.peak / 3, PC.lemon); bar(c, 364, "Flow", s.peak / 3 * M.flow, C.water);
      // what the wire is made of, and the button that slides the magnet
      label(c, "What is the wire made of?", 537, 458, { size: 20, color: '#fff', stroke: null }); WIRES.forEach((w, i) => choicePill(c, w.name, PILLS[i], PY, 118, s.mat === i, st.over(rrect(PILLS[i] - 59, PY - 28, 118, 56, 18))));
      holdButton(c, ...HOLD, "Hold to slide!", s.hold ? 1 : 0, st.over(rrect(HOLD[0] - 118, HOLD[1] - 30, 236, 60, 30)));
      const bob = RM ? 0 : Math.abs(Math.sin(t * 4)) * 6;
      if (!s.used && t - s.lastAct > 3) label(c, "Slide me!", s.x, 52 - bob, { size: 21, color: PC.lemon, stroke: PC.dark });
      else if (s.told.next && Object.keys(s.tried).length < 2 && !s.mat && t - s.lastAct > 3) label(c, "Try one!", PILLS[1], 474 - bob, { size: 20, color: PC.lemon, stroke: PC.dark });
    };
    ui.button('Start over', () => { ui.fresh(); reset(); Sound.pop(); ui.say(A_wire.intro); });
    ui.hint("Go on a copper hunt with a grown-up! Copper is an orange-brown metal. You might spot it on a penny or a pan. Just look, because pans can be hot. Cords have copper inside too, but never cut a cord or poke anything into a wall outlet.");
    reset();
    return { stage: st, state: () => s, geo: { hold: HOLD, magnet: () => [s.x, COIL[1]], coil: COIL, pills: PILLS.map(x => [x, PY]) }, destroy() { Sound.hum(0); st.destroy(); } };
  }
};
