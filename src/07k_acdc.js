/* ============ Activity: AC and DC ============ */
// The dynamo in super slow motion. Before the rectifier the electrons go back and forth (AC); after it they only go one way (DC),
// which is what the battery needs. Take the rectifier out, and the battery can't charge.
const A_acdc = {
  id: 'power.acdc', name: 'AC and DC', icon: 'acdc',
  badge: { id: 'power.b.acdc', name: 'Current Tamer', desc: 'You turned back-and-forth electricity into one-way electricity!', how: 'Not yet! Follow the red dots and fill the battery in <b>AC and DC</b>.', reward: 'fairyLights' },
  stars: [{ id: 'power.acdc.ac', name: 'AC: back and forth' }, { id: 'power.acdc.dc', name: 'DC: one way' }, { id: 'power.acdc.gates', name: 'One-way gates' }, { id: 'power.acdc.full', name: 'Fill the battery' }, { id: 'power.acdc.out', name: 'No rectifier' }],
  intro: 'Here\'s the dynamo in super slow motion. The dots are electrons. <b>Hold the yellow button</b> to spin the magnet, and watch the red ones!',
  facts: ['Did you know? The electricity in American wall outlets goes back and forth 60 times every second!', 'Did you know? A phone charger has a rectifier inside. It turns AC from the wall into DC for the battery.'],
  mount(host, ui) {
    const st = new Stage(host, 'A dynamo joined by two wires to a box called a rectifier, and then to a battery. Dots in the wires show which way the electrons move, and two graphs below draw the pushes.');
    const DY = [108, 170], Y1 = 134, Y2 = 206, BOX = { x: 324, y: 84, w: 152, h: 172 }, BAT = { x: 652, y: 82, w: 108, h: 176 }, PILL = [400, 288], HOLD = [400, 512];
    const GATES = [[362, 128], [438, 128], [362, 212], [438, 212]];
    const found = k => !!Store.data.stars['power.acdc.' + k];
    const earn = (k, x, y) => { const got = ui.award('power.acdc.' + k, ...st.client(x, y)); if (got) s.earnedHere = true; return got; };
    const news = line => ui.say(line, { queue: true });
    let s;
    function reset() { s = { th: 0, w: 0, q: 0, lv: .1, hold: false, rec: true, turnIn: 0, turnOut: 0, lastAct: Loop.t, told: {}, earnedHere: false }; }
    const inBox = (x, y) => x > BOX.x && x < BOX.x + BOX.w && y > BOX.y && y < BOX.y + BOX.h;

    const onHold = (x, y) => Math.abs(x - HOLD[0]) < 120 && Math.abs(y - HOLD[1]) < 36;
    st.holds = (x, y) => onHold(x, y);
    st.onDown = (x, y) => {
      s.lastAct = st.t;
      if (onHold(x, y)) { s.hold = true; Sound.tap(1); return; }
      if (Math.abs(x - PILL[0]) < 100 && Math.abs(y - PILL[1]) < 32) {
        s.rec = !s.rec; Sound.click(); Sound.plunk(); s.turnIn = s.turnOut = 0;
        if (!s.rec) { s.lv = .1; ui.say('The rectifier is out, and here\'s an empty battery. Spin the magnet! Does the battery fill up?'); }
        else ui.say('The rectifier is back in!');
        return;
      }
      if (inBox(x, y)) {
        if (!s.rec) { Sound.tap(2); return; }
        Sound.click(); earn('gates', ...GATES[0]); ui.say('Inside are four one-way gates called <b>diodes</b>. Two let the forward push through. The other two turn the backward push around!'); return;
      }
      if (x > BAT.x - 6 && x < BAT.x + BAT.w + 6 && y > BAT.y - 20 && y < BAT.y + BAT.h) { Sound.tap(4); ui.say('A battery needs DC to charge up.'); return; }
      if (dist(x, y, ...DY) < 80) { Sound.boing(); ui.say('Each end of the magnet pushes the opposite way.'); return; }
      Sound.tap(Math.floor(x / 80));
    };
    st.onUp = () => { s.hold = false; };

    function step(dt) {
      s.w += ((s.hold ? 2.4 : 0) - s.w) * Math.min(1, dt * 6); if (!s.hold && s.w < .02) s.w = 0; if (s.hold) s.lastAct = st.t;
      const d = s.w * dt, sn = Math.sin(s.th); s.th += d; s.q += Math.abs(sn) * d; if (s.rec) s.turnIn += d; else s.turnOut += d;
      if (s.rec) s.lv = Math.min(1, s.lv + Math.abs(sn) * d * .07);
      Sound.hum(s.w > .1 ? .02 + .02 * Math.abs(sn) : 0, 84 + 26 * Math.abs(sn));
      if (Math.max(s.turnIn, s.turnOut) > TAU && earn('ac', 250, Y1)) news('See the red dots by the dynamo? They go forward, then back. That\'s <b>AC</b>, or alternating current. Current is flowing electricity. Alternating means taking turns.');
      if (s.turnIn > 1.7 * TAU && earn('dc', 560, Y1)) news('Now watch the red dots by the battery. They only go one way! That\'s <b>DC</b>, or direct current. It\'s like cars on a one-way street.');
      if (s.rec && s.lv >= 1 && !s.told.full) { s.told.full = true; Sound.grow(2); if (earn('full', BAT.x + 54, BAT.y + 60)) news('The battery is full! The <b>rectifier</b> turned AC into DC, so every push went the same way.'); if (!found('out')) news('What if there were no rectifier? <b>Take it out</b> and see!'); }
      if (s.turnOut > 1.6 * TAU && !s.told.out) { s.told.out = true; earn('out', BAT.x + 54, BAT.y + 60); news('Forward, back, forward, back. The battery can\'t fill up that way! It needs the rectifier.'); }
    }
    // dots in one straight piece of wire; the middle one is red so it's easy to follow
    function dots(c, x0, x1, y, dir, oneWay) {
      const L = x1 - x0, gap = L / 3, ac = 20 * (1 - Math.cos(s.th)) - 20;
      for (let i = 0; i < 3; i++) {
        let x = i * gap + gap / 2 + dir * (oneWay ? 20 * s.q : ac), a = 1; if (oneWay) { x = ((x % L) + L) % L; a = clamp(Math.min(x, L - x) / 9, 0, 1); }
        c.globalAlpha = a; c.fillStyle = i === 1 ? '#D92B20' : '#fff'; c.strokeStyle = PC.dark; c.lineWidth = 2.5; c.beginPath(); c.arc(x0 + x, y, i === 1 ? 11 : 8, 0, TAU); c.fill(); c.stroke();
      }
      c.globalAlpha = 1;
    }
    function graph(c, x, text, f) {
      const p = rrect(x, 324, 350, 138, 18); c.fillStyle = PC.night; c.fill(p); c.strokeStyle = C.ink; c.lineWidth = 3.5; c.stroke(p); label(c, text, x + 175, 350, { size: 20, color: '#fff', stroke: null });
      c.strokeStyle = '#7FB7B8'; c.lineWidth = 2; c.setLineDash([3, 7]); c.beginPath(); c.moveTo(x + 18, 412); c.lineTo(x + 332, 412); c.stroke(); c.setLineDash([]);
      c.strokeStyle = PC.lemon; c.lineWidth = 5; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i <= 80; i++) { const px = x + 18 + i * 3.92, py = 412 - 32 * f(s.th - (80 - i) * .15); i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke();
      c.fillStyle = PC.coral; c.beginPath(); c.arc(x + 332, 412 - 32 * f(s.th), 6, 0, TAU); c.fill();
    }
    const push = x => x < 0 ? 0 : Math.sin(x);
    st.draw = (c, t, dt) => {
      step(dt); c.fillStyle = '#DDF1EE'; c.fillRect(0, 0, W, H); c.fillStyle = '#CBE6E2'; for (let y = 20; y < H; y += 40) for (let x = 20; x < W; x += 40) { c.beginPath(); c.arc(x, y, 2, 0, TAU); c.fill(); }
      for (const y of [Y1, Y2]) wire(c, [[DY[0] + 60, y], [BAT.x + 6, y]], 9);
      const L1 = DY[0] + 86, L2 = BOX.x - 6, R1 = BOX.x + BOX.w + 6, R2 = BAT.x - 6; dots(c, L1, L2, Y1, 1, false); dots(c, L1, L2, Y2, -1, false); dots(c, R1, R2, Y1, 1, s.rec); dots(c, R1, R2, Y2, -1, s.rec);
      dynamo(c, ...DY, 82, s.th, { loops: 3, mag: 1 }); label(c, "Dynamo", DY[0], 274, { size: 20 });
      bigBattery(c, BAT.x, BAT.y, BAT.w, BAT.h, s.lv + (!s.rec && s.w > .1 ? .03 * Math.sin(s.th) : 0), t); label(c, "Battery", BAT.x + BAT.w / 2, 282, { size: 20 });
      // the rectifier: which two gates are open depends on which way the push goes
      const b = rrect(BOX.x, BOX.y, BOX.w, BOX.h, 20), sn = Math.sin(s.th), over = st.over(b);
      if (s.rec) {
        c.save(); if (over) glowOn(c); c.fillStyle = PC.night; c.fill(b); c.restore(); c.strokeStyle = C.ink; c.lineWidth = 4; c.stroke(b);
        GATES.forEach(([gx, gy], i) => { const on = s.w > .1 && ((i === 0 || i === 3) ? sn > .05 : sn < -.05), k = on ? PC.lemon : '#5F9A9C'; c.fillStyle = c.strokeStyle = k; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(gx - 18, gy - 19); c.lineTo(gx + 13, gy); c.lineTo(gx - 18, gy + 19); c.closePath(); c.fill(); c.beginPath(); c.moveTo(gx + 17, gy - 19); c.lineTo(gx + 17, gy + 19); c.stroke(); });
        label(c, "Rectifier", 400, 62, { size: 20 });
      } else { wire(c, [[BOX.x, Y1], [BOX.x + BOX.w, Y1]], 9); wire(c, [[BOX.x, Y2], [BOX.x + BOX.w, Y2]], 9); c.setLineDash([9, 9]); c.strokeStyle = PC.steel; c.lineWidth = 3; c.stroke(b); c.setLineDash([]); label(c, "No rectifier", 400, 62, { size: 20 }); }
      label(c, "AC", (L1 + L2) / 2, 98, { size: 26, color: PC.teal }); label(c, s.rec ? "DC" : "Still AC!", (R1 + R2) / 2, 98, { size: 26, color: s.rec ? '#B4500F' : PC.teal });
      const pp = rrect(PILL[0] - 96, PILL[1] - 25, 192, 50, 25); c.save(); if (st.over(pp)) glowOn(c); c.fillStyle = '#fff'; c.fill(pp); c.restore(); c.strokeStyle = C.ink; c.lineWidth = 3; c.stroke(pp); label(c, s.rec ? "Take it out" : "Put it back", PILL[0], PILL[1] + 1, { size: 21, stroke: null });
      graph(c, 32, "AC: back and forth", push); graph(c, 418, s.rec ? "DC: one way only" : "Still AC!", s.rec ? x => Math.abs(push(x)) : push);
      holdButton(c, ...HOLD, "Hold to spin!", s.hold ? 1 : 0, st.over(rrect(HOLD[0] - 118, HOLD[1] - 30, 236, 60, 30)));
      if (s.rec && found('dc') && !found('gates') && t - s.lastAct > 3) label(c, "Tap me!", 400, 34 - (RM ? 0 : Math.abs(Math.sin(t * 4)) * 5), { size: 19, color: '#B4500F' });
    };
    ui.button('Start over', () => { ui.fresh(); reset(); Sound.pop(); ui.say(A_acdc.intro); });
    ui.hint("For the grown-up: a spinning magnet makes AC. The four diodes are a full-wave bridge rectifier. Its DC comes out in bumps, so real chargers also smooth it and control it to protect the battery.");
    reset();
    return { stage: st, state: () => s, geo: { hold: HOLD, pill: PILL, box: [400, 170] }, destroy() { Sound.hum(0); st.destroy(); } };
  }
};
