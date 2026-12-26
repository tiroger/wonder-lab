/* ============ Activity: What Does the Spinning? ============ */
// Four ways to turn a generator: a person, wind, water and steam. Tap a picture and its generator spins and lights things up.
const A_spin = {
  id: 'power.spin', name: 'What Does the Spinning?', icon: 'spin',
  badge: { id: 'power.b.spin', name: 'Spin Finder', desc: 'You found four ways to spin a generator!', how: 'Not yet! Tap all four pictures in <b>What Does the Spinning?</b>', reward: 'pinwheel' },
  stars: [{ id: 'power.spin.you', name: 'You' }, { id: 'power.spin.wind', name: 'Wind' }, { id: 'power.spin.water', name: 'Water' }, { id: 'power.spin.steam', name: 'Steam' }],
  intro: 'A <b>generator</b> is a machine that turns spinning into electricity. A dynamo is a little one! But something has to spin it. <b>Tap each picture</b> to see what does the spinning.',
  facts: ['Did you know? A dynamo is a small generator. Giant generators can light up a whole city!', 'Did you know? One turn of a giant wind turbine can power a home for hours.'],
  mount(host, ui) {
    const st = new Stage(host, 'Four night scenes: Pip on a bike, a wind turbine on a hill, a dam with rushing water, and a power station with a steaming boiler. Tap each one.');
    const KEYS = ['you', 'wind', 'water', 'steam'], RUN = 7;
    const facts = {
      you: '<b>You can!</b> Food gives your legs energy. Your legs turn the wheel, the wheel turns the dynamo, and the lamp lights up.',
      wind: '<b>Wind can!</b> Wind pushes the long blades of a <b>wind turbine</b> around, and they spin a generator.',
      water: '<b>Water can!</b> At a dam, rushing water pushes a big wheel called a <b>turbine</b>. The turbine spins a generator.',
      steam: '<b>Steam can!</b> Many power stations boil water to make steam. The steam pushes a big wheel called a <b>turbine</b>. The turbine spins a generator.'
    };
    const s = Object.fromEntries(KEYS.map(k => [k, { t0: -99, k: 0, a: 0 }])); let earnedHere = false, wrapped = false;
    st.onDown = (x, y) => {
      const k = KEYS[(x < 400 ? 0 : 1) + (y < 280 ? 0 : 2)], q = s[k]; if (st.t - q.t0 < 1) { Sound.tap(Math.floor(x / 80)); return; }
      q.t0 = st.t; ({ you: () => Sound.hop(), wind: () => Sound.whoosh(), water: () => Sound.splash(), steam: () => Sound.steam() })[k]();
      if (ui.award('power.spin.' + k, ...st.client(x, y))) earnedHere = true; ui.say(facts[k]);
      if (earnedHere && !wrapped && KEYS.every(j => Store.data.stars['power.spin.' + j])) { wrapped = true; ui.say('Each one spins a magnet near loops of wire. A generator can\'t make energy out of nothing. Something always has to spin it!', { queue: true }); }
    };
    function panel(c, x, y, k, fn) {
      c.save(); c.beginPath(); c.rect(x, y, 400, 280); c.clip(); c.translate(x, y); const g = c.createLinearGradient(0, 0, 0, 230); g.addColorStop(0, PC.deep); g.addColorStop(1, mix('#0B4650', '#1B6E78', s[k].k)); c.fillStyle = g; c.fillRect(0, 0, 400, 280);
      const r = seeded(x + y + 3); for (let i = 0; i < 16; i++) { c.fillStyle = 'rgba(230,246,244,.7)'; c.beginPath(); c.arc(r() * 400, r() * 120, 1 + r() * 1.5, 0, TAU); c.fill(); }
      if (st.p.inside && st.p.x > x && st.p.x < x + 400 && st.p.y > y && st.p.y < y + 280) { st.cursor = 'pointer'; c.fillStyle = 'rgba(255,225,77,.09)'; c.fillRect(0, 0, 400, 280); } fn(c, s[k].k, s[k].a); c.restore();
    }
    const land = (c, y) => { c.fillStyle = '#0D5A4B'; c.fillRect(0, y, 400, 280 - y); c.fillStyle = '#0A4A3E'; c.fillRect(0, y, 400, 4); };
    // a little house whose windows light up
    function house(c, x, y, k, col) {
      c.strokeStyle = C.ink; c.lineWidth = 3; c.lineJoin = 'round'; c.fillStyle = col; c.fillRect(x, y - 40, 50, 40); c.strokeRect(x, y - 40, 50, 40); const rf = new Path2D(`M${x - 7} ${y - 38} L${x + 25} ${y - 64} L${x + 57} ${y - 38} Z`); c.fillStyle = PC.brick; c.fill(rf); c.stroke(rf);
      if (k > .05) { const g = c.createRadialGradient(x + 25, y - 22, 3, x + 25, y - 22, 54); g.addColorStop(0, `rgba(255,225,77,${.55 * k})`); g.addColorStop(1, 'rgba(255,225,77,0)'); c.fillStyle = g; c.beginPath(); c.arc(x + 25, y - 22, 54, 0, TAU); c.fill(); }
      c.fillStyle = mix('#21484F', PC.lemon, k); c.lineWidth = 2; for (const wx of [8, 28]) { c.fillRect(x + wx, y - 30, 14, 15); c.strokeRect(x + wx, y - 30, 14, 15); }
    }
    const scenes = {
      you(c, k, a) {
        land(c, 232); if (k > .02) { const g = c.createLinearGradient(262, 0, 400, 0); g.addColorStop(0, `rgba(255,225,77,${.8 * k})`); g.addColorStop(1, 'rgba(255,225,77,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(262, 142); c.lineTo(400, 96); c.lineTo(400, 232); c.closePath(); c.fill(); }
        c.lineCap = 'round'; c.lineJoin = 'round'; for (const x of [124, 246]) { c.strokeStyle = C.ink; c.lineWidth = 9; c.beginPath(); c.arc(x, 196, 36, 0, TAU); c.stroke(); c.strokeStyle = PC.metal; c.lineWidth = 3.5; c.stroke(); c.lineWidth = 1.8; for (let i = 0; i < 6; i++) { const q = a + i * PI / 3; c.beginPath(); c.moveTo(x, 196); c.lineTo(x + Math.cos(q) * 34, 196 + Math.sin(q) * 34); c.stroke(); } }
        const fr = new Path2D('M124 196 L160 144 H228 L188 196 Z M160 144 L188 196 M246 196 L226 128 M150 132 H172 M160 144 L158 132 M226 128 L244 122'); c.strokeStyle = C.ink; c.lineWidth = 11; c.stroke(fr); c.strokeStyle = PC.coral; c.lineWidth = 6; c.stroke(fr);
        c.save(); c.translate(188, 196); c.rotate(a); c.strokeStyle = C.ink; c.lineWidth = 5; c.beginPath(); c.moveTo(-17, 0); c.lineTo(17, 0); c.stroke(); c.restore(); for (const d of [0, PI]) { c.fillStyle = C.ink; c.beginPath(); c.arc(188 + Math.cos(a + d) * 17, 196 + Math.sin(a + d) * 17, 5, 0, TAU); c.fill(); }
        c.save(); c.translate(164, 102); c.scale(.95, .95); pipFigure(c, st.t, { wow: k > .6, costume: 'hardhat' }); c.restore();
        dynamo(c, 288, 176, 20, a * 2.2, { loops: 2 }); c.fillStyle = mix('#8FA9A9', PC.lemon, k); c.strokeStyle = C.ink; c.lineWidth = 3; const lp = new Path2D('M240 134 L262 126 L262 156 L240 148 Z'); c.fill(lp); c.stroke(lp);
      },
      wind(c, k, a) {
        c.fillStyle = '#0D5A4B'; c.beginPath(); c.moveTo(0, 236); c.quadraticCurveTo(120, 176, 260, 232); c.lineTo(400, 232); c.lineTo(400, 280); c.lineTo(0, 280); c.fill();
        if (k > .05 && !RM) { c.strokeStyle = `rgba(230,246,244,${.8 * k})`; c.lineWidth = 4; c.lineCap = 'round'; for (let i = 0; i < 4; i++) { const x = (st.t * 170 + i * 120) % 500 - 90, y = 40 + i * 34; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 35, y - 10, x + 72, y); c.stroke(); } }
        const tw = new Path2D('M120 214 L126 92 H138 L146 214 Z'); c.fillStyle = '#FFFDF5'; c.fill(tw); c.strokeStyle = C.ink; c.lineWidth = 3; c.stroke(tw); c.save(); c.translate(132, 90); c.rotate(a); for (let i = 0; i < 3; i++) { c.save(); c.rotate(i * TAU / 3); const b = new Path2D('M-6 0 Q-14 -34 0 -78 Q11 -34 6 0 Z'); c.fillStyle = '#FFFDF5'; c.fill(b); c.stroke(b); c.restore(); } c.fillStyle = PC.lemon; c.beginPath(); c.arc(0, 0, 9, 0, TAU); c.fill(); c.stroke(); c.restore();
        wire(c, [[146, 210], [214, 236], [250, 236]], 4); dynamo(c, 206, 222, 21, a * 2.2, { loops: 2 }); house(c, 252, 240, k, '#F2C95E'); house(c, 326, 244, k, '#9CCBE0');
      },
      water(c, k, a) {
        land(c, 236); c.fillStyle = '#1B9AA8'; c.fillRect(0, 74, 104, 162); c.fillStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < 3; i++) c.fillRect(10 + i * 32, 82 + (RM ? 0 : Math.sin(st.t * 2 + i) * 2), 20, 3);
        const dam = new Path2D('M96 58 H128 L164 240 H96 Z'); c.fillStyle = PC.metal; c.fill(dam); c.strokeStyle = C.ink; c.lineWidth = 3.5; c.stroke(dam); c.fillStyle = '#1B9AA8'; c.fillRect(150, 240, 250, 40);
        if (k > .03) { c.lineCap = 'round'; c.strokeStyle = '#38B6C4'; c.lineWidth = 17 * k; c.beginPath(); c.moveTo(134, 128); c.quadraticCurveTo(186, 124, 200, 180); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 3; c.setLineDash([9, 13]); c.lineDashOffset = -st.t * 90; c.stroke(); c.setLineDash([]); }
        c.save(); c.translate(204, 206); c.rotate(a); c.strokeStyle = C.ink; c.lineWidth = 3; for (let i = 0; i < 8; i++) { c.save(); c.rotate(i * PI / 4); c.fillStyle = PC.wire; const b = rrect(8, -5, 27, 10, 4); c.fill(b); c.stroke(b); c.restore(); } c.fillStyle = PC.lemon; c.beginPath(); c.arc(0, 0, 11, 0, TAU); c.fill(); c.stroke(); c.restore();
        dynamo(c, 256, 172, 21, a * 2.2, { loops: 2 }); house(c, 288, 238, k, '#F59AB5'); house(c, 346, 226, k, '#F2C95E');
      },
      steam(c, k, a) {
        land(c, 238); const fire = RM ? 0 : Math.sin(st.t * 9) * 3; for (const x of [50, 76, 102]) { c.fillStyle = C.carrot; c.beginPath(); c.moveTo(x - 11, 238); c.quadraticCurveTo(x - 12, 216, x, 204 + (x === 76 ? -fire : fire)); c.quadraticCurveTo(x + 12, 216, x + 11, 238); c.fill(); c.fillStyle = PC.lemon; c.beginPath(); c.ellipse(x, 231, 5, 8, 0, 0, TAU); c.fill(); }
        const pot = rrect(28, 122, 98, 82, 18); c.fillStyle = PC.metalDeep; c.fill(pot); c.save(); c.clip(pot); c.fillStyle = '#38B6C4'; c.fillRect(28, 158, 98, 50); c.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 7; i++) { const u = RM ? .5 : (st.t * .8 + i * .17) % 1; c.beginPath(); c.arc(40 + i * 12, 200 - u * 40, 3 + i % 3, 0, TAU); c.fill(); } c.restore(); c.strokeStyle = C.ink; c.lineWidth = 3.5; c.stroke(pot);
        c.lineCap = 'round'; c.lineJoin = 'round'; const pipe = new Path2D('M78 120 V84 H188 V118'); c.strokeStyle = C.ink; c.lineWidth = 23; c.stroke(pipe); c.strokeStyle = PC.metal; c.lineWidth = 16; c.stroke(pipe); if (k > .03) { c.strokeStyle = '#fff'; c.lineWidth = 6; c.setLineDash([2, 16]); c.lineDashOffset = -st.t * 100; c.stroke(pipe); c.setLineDash([]); if (!RM) for (let i = 0; i < 4; i++) { const u = (st.t * .7 + i / 4) % 1; c.fillStyle = `rgba(255,255,255,${.6 * k * (1 - u)})`; c.beginPath(); c.arc(206 + u * 34, 138 - u * 62, 7 + u * 12, 0, TAU); c.fill(); } }
        c.save(); c.translate(188, 152); c.rotate(a); c.strokeStyle = C.ink; c.lineWidth = 3; for (let i = 0; i < 8; i++) { c.save(); c.rotate(i * PI / 4); c.fillStyle = PC.pole; const b = new Path2D('M0 -4 L30 -9 L34 3 L0 6 Z'); c.fill(b); c.stroke(b); c.restore(); } c.fillStyle = PC.coral; c.beginPath(); c.arc(0, 0, 10, 0, TAU); c.fill(); c.stroke(); c.restore();
        c.strokeStyle = C.ink; c.lineWidth = 6; c.beginPath(); c.moveTo(196, 160); c.lineTo(228, 190); c.stroke(); dynamo(c, 236, 198, 22, a * 2.2, { loops: 2 }); house(c, 276, 240, k, '#9CCBE0'); house(c, 338, 240, k, '#F59AB5');
      }
    };
    const NAMES = { you: "You", wind: "Wind", water: "Water", steam: "Steam" };
    st.draw = (c, t, dt) => {
      KEYS.forEach((k, i) => { const q = s[k], go = t - q.t0 < RUN; q.k += ((go ? 1 : 0) - q.k) * Math.min(1, dt * (go ? 1.8 : 1.2)); q.a += q.k * 5 * dt; const x = (i % 2) * 400, y = i > 1 ? 280 : 0; panel(c, x, y, k, scenes[k]); pillLabel(c, NAMES[k], x + 14, y + 14, Store.data.stars['power.spin.' + k] ? PC.lemon : '#fff'); });
      c.fillStyle = C.ink; c.fillRect(398, 0, 4, H); c.fillRect(0, 278, W, 4);
    };
    ui.hint("Look around: can you spot something that spins to make electricity? A bike light, a wind turbine, or a dynamo you made at home!");
    return { stage: st, state: () => s, destroy() { st.destroy(); } };
  }
};
