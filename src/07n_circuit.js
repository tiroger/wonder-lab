/* ============ Activity: Circuit Builder ============ */
// Close the loop with a wire and a switch to light the bulb. Then swap the wire for a coin, foil, an eraser or a stick:
// which ones let the electricity through (conductors), and which stop it (insulators)?
const A_circuit = {
  id: 'power.circuit', name: 'Circuit Builder', icon: 'circuit',
  badge: { id: 'power.b.circuit', name: 'Circuit Builder', desc: 'You built a circuit and found out what electricity can flow through!', how: 'Not yet! Light the bulb and test all four things in <b>Circuit Builder</b>.', reward: 'doorbell' },
  stars: [{ id: 'power.circuit.loop', name: 'Close the loop' }, { id: 'power.circuit.switch', name: 'Use a switch' }, { id: 'power.circuit.conductor', name: 'Find a conductor' }, { id: 'power.circuit.insulator', name: 'Find an insulator' }, { id: 'power.circuit.sorted', name: 'Test all four' }],
  intro: 'There\'s a gap in this loop, so the bulb is dark. <b>Drag the wire</b> into the gap, then <b>tap the switch</b>!',
  facts: ['Did you know? Your body can conduct electricity too! That\'s why we never touch outlets or broken wires.', 'Did you know? Copper is a great conductor, so most wires have copper inside.'],
  mount(host, ui) {
    const st = new Stage(host, 'A loop of wire with a battery, a light bulb, a switch and a gap. Below it is a tray with a wire, a coin, a piece of foil, an eraser and a wooden stick.');
    const L = 170, R = 630, T = 116, B = 344, BULB = [400, 62], SW = [R, 230], GAP = [400, B], TY = 494;
    const ITEMS = { wire: { name: "Wire", x: 104, ok: true }, coin: { name: "Coin", x: 252, ok: true, test: true }, foil: { name: "Foil", x: 400, ok: true, test: true }, eraser: { name: "Eraser", x: 548, ok: false, test: true }, stick: { name: "Wooden stick", x: 696, ok: false, test: true } };
    const KEYS = Object.keys(ITEMS), TESTS = KEYS.filter(k => ITEMS[k].test);
    const found = k => !!Store.data.stars['power.circuit.' + k];
    const earn = (k, x, y) => { const got = ui.award('power.circuit.' + k, ...st.client(x, y)); if (got) s.earnedHere = true; return got; };
    let s;
    function reset() { s = { gap: null, sw: false, drag: null, b: 0, arm: 0, flow: 0, wasLit: false, tested: {}, lastAct: Loop.t, told: {}, earnedHere: false }; }
    const lit = () => s.sw && !!s.gap && ITEMS[s.gap].ok, posOf = k => s.drag && s.drag.item === k ? [s.drag.x, s.drag.y] : s.gap === k ? GAP : [ITEMS[k].x, TY];

    // something changed: is the loop closed, and what does the thing in the gap tell us?
    function check() {
      const k = s.gap, it = k && ITEMS[k], more = [];
      if (!it) return;
      if (!s.sw) { ui.say('Now <b>tap the switch</b>!'); return; }
      const first = lit() && earn('loop', ...BULB), seen = s.tested[k];
      if (lit()) { s.wasLit = true; Sound.star(); } else Sound.plunk();
      if (first) more.push('The bulb lights up! Electricity flows around and around in a full loop, called a <b>circuit</b>.');
      if (it.test) {
        s.tested[k] = true;
        if (it.ok) more.push(earn('conductor', ...GAP) ? 'Metal lets electricity flow through it. It\'s a <b>conductor</b>!' : seen ? 'It lights up!' : 'It lights up! That\'s metal, so it\'s a conductor too.');
        else more.push(earn('insulator', ...GAP) ? 'No light! Electricity can\'t flow through this. It\'s an <b>insulator</b>.' : seen ? 'Still no light!' : 'No light! That\'s an insulator too.');
        if (TESTS.every(q => s.tested[q]) && earn('sorted', ...GAP)) more.push('You tested them all! Metals are conductors. Rubber and wood are insulators. Plastic is one too, so wires wear a plastic coat!');
      }
      if (first && !found('switch')) more.push('Now <b>tap the switch</b> again. What happens?');
      if (!more.length) more.push('It lights up!');
      more.forEach((line, i) => ui.say(line, i ? { queue: true } : {}));
    }
    function flip() {
      s.sw = !s.sw; Sound.click();
      if (s.sw) { if (!s.gap) ui.say('Still dark! There\'s a gap in the loop.'); else check(); return; }
      if (s.wasLit && earn('switch', ...SW)) { ui.say('Click! A <b>switch</b> opens a gap in the loop, so the electricity stops. That\'s how you turn off a light!'); ui.say('Now turn it on, and drag other things into the gap. <b>Which ones light the bulb?</b>', { queue: true }); }
    }
    st.onDown = (x, y) => {
      s.lastAct = st.t;
      for (const k of KEYS) { const p = posOf(k); if (Math.abs(x - p[0]) < 62 && Math.abs(y - p[1]) < 38) { s.drag = { item: k, x: p[0], y: p[1], dx: p[0] - x, dy: p[1] - y, from: s.gap === k }; if (s.gap === k) s.gap = null; Sound.fwip(); return; } }
      if (Math.abs(x - SW[0]) < 62 && Math.abs(y - SW[1]) < 74) return flip();
      if (dist(x, y, ...BULB) < 46) { Sound.tap(6); ui.say(lit() ? 'Bright and shiny!' : 'The bulb is waiting for electricity.'); return; }
      if (Math.abs(x - L) < 48 && Math.abs(y - 230) < 74) { Sound.tap(4); ui.say('The battery pushes the electricity.'); return; }
      Sound.tap(Math.floor(x / 80));
    };
    st.onMove = (x, y) => { if (s.drag) { s.drag.x = clamp(x + s.drag.dx, 40, 760); s.drag.y = clamp(y + s.drag.dy, 30, 530); } };
    st.onUp = () => { const d = s.drag; s.drag = null; if (!d) return; if (Math.abs(d.x - GAP[0]) < 96 && Math.abs(d.y - GAP[1]) < 66) { s.gap = d.item; Sound.click(); check(); } else Sound.tap(3); };

    function thing(c, k, x, y, over) {
      c.save(); c.translate(x, y); c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = C.ink; c.lineWidth = 3.5; if (over) glowOn(c);
      if (k === 'wire') { c.lineWidth = 15; c.beginPath(); c.moveTo(-40, 0); c.quadraticCurveTo(-14, -14, 0, 0); c.quadraticCurveTo(14, 14, 40, 0); c.stroke(); c.shadowBlur = 0; c.strokeStyle = PC.teal; c.lineWidth = 9; c.stroke(); c.strokeStyle = PC.wire; c.lineWidth = 6; c.beginPath(); c.moveTo(-52, 0); c.lineTo(-40, 0); c.moveTo(40, 0); c.lineTo(52, 0); c.stroke(); }
      if (k === 'coin') { c.fillStyle = '#D98B4A'; c.beginPath(); c.arc(0, 0, 30, 0, TAU); c.fill(); c.stroke(); c.shadowBlur = 0; c.lineWidth = 2; c.strokeStyle = '#8A4E20'; c.beginPath(); c.arc(0, 0, 23, 0, TAU); c.stroke(); c.save(); c.scale(.28, .28); c.fillStyle = '#F2B27C'; c.fill(STAR_PATH()); c.restore(); }
      if (k === 'foil') { const p = new Path2D('M-46 -16 L-30 -22 L-8 -17 L12 -23 L34 -18 L47 -20 L43 2 L48 18 L22 22 L2 18 L-22 23 L-46 17 L-42 0 Z'); c.fillStyle = '#D5DDE2'; c.fill(p); c.stroke(p); c.shadowBlur = 0; c.lineWidth = 2; c.strokeStyle = '#93A1AA'; c.stroke(new Path2D('M-30 -14 L-14 4 L-30 14 M-4 -12 L8 6 L-2 14 M20 -14 L30 0 L18 14')); c.strokeStyle = '#fff'; c.stroke(new Path2D('M-22 -12 L-8 0 M12 -12 L20 0')); }
      if (k === 'eraser') { const p = rrect(-44, -17, 88, 34, 8); c.fillStyle = '#F59AB5'; c.fill(p); c.shadowBlur = 0; c.save(); c.clip(p); c.fillStyle = '#5BA8D6'; c.fillRect(-12, -18, 60, 36); c.restore(); c.stroke(p); }
      if (k === 'stick') { const p = rrect(-50, -10, 100, 20, 10); c.fillStyle = '#E6C48E'; c.fill(p); c.stroke(p); c.shadowBlur = 0; c.lineWidth = 1.8; c.strokeStyle = '#B98E5E'; c.stroke(new Path2D('M-38 -3 H20 M-20 4 H38')); }
      c.restore();
    }
    st.draw = (c, t, dt) => {
      const on = lit(); s.b += ((on ? 1 : 0) - s.b) * Math.min(1, dt * 10); s.arm += ((s.sw ? 1 : 0) - s.arm) * Math.min(1, dt * 14); if (on) s.flow += 90 * dt;
      c.fillStyle = '#DDF1EE'; c.fillRect(0, 0, W, H); c.fillStyle = '#CBE6E2'; for (let y = 20; y < 420; y += 40) for (let x = 20; x < W; x += 40) { c.beginPath(); c.arc(x, y, 2, 0, TAU); c.fill(); }
      // the loop, in two halves between the gap and the switch
      const topEnd = SW[1] - 46, botEnd = SW[1] + 46, w1 = [[GAP[0] - 56, B], [L, B], [L, T], [R, T], [R, topEnd]], w2 = [[R, botEnd], [R, B], [GAP[0] + 56, B]]; wire(c, w1, 8); wire(c, w2, 8); if (on) { electrons(c, w1, -s.flow, { loop: true, gap: 34, r: 5.5 }); electrons(c, w2, -s.flow, { loop: true, gap: 34, r: 5.5 }); }
      bigBattery(c, L - 40, 172, 80, 122, .9, t); lightBulb(c, ...BULB, 1, s.b, { halo: 120 });
      // the switch
      const so = st.over(rrect(SW[0] - 48, SW[1] - 66, 96, 132, 16)); const sb = rrect(SW[0] - 30, SW[1] - 60, 60, 120, 14); c.save(); if (so) glowOn(c); c.fillStyle = PC.night; c.fill(sb); c.restore(); c.strokeStyle = C.ink; c.lineWidth = 3.5; c.stroke(sb);
      for (const y of [-44, 44]) { c.fillStyle = PC.metal; c.beginPath(); c.arc(SW[0], SW[1] + y, 9, 0, TAU); c.fill(); c.stroke(); } c.save(); c.translate(SW[0], SW[1] + 44); c.rotate(lerp(.62, 0, s.arm)); c.lineCap = 'round'; c.strokeStyle = C.ink; c.lineWidth = 13; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -86); c.stroke(); c.strokeStyle = PC.metal; c.lineWidth = 7; c.stroke(); c.fillStyle = PC.coral; c.strokeStyle = C.ink; c.lineWidth = 3.5; c.beginPath(); c.arc(0, -88, 13, 0, TAU); c.fill(); c.stroke(); c.restore(); label(c, s.sw ? "On" : "Off", SW[0] + 62, SW[1], { size: 20 });
      // what we found out so far
      for (const [x, ttl, ok] of [[306, "Lets it flow", true], [494, "Stops it", false]]) {
        const p = rrect(x - 88, 152, 176, 146, 16); c.fillStyle = '#FFFDF5'; c.fill(p); c.strokeStyle = C.ink; c.lineWidth = 3; c.stroke(p); label(c, ttl, x, 174, { size: 19, color: ok ? '#2A7340' : '#B4500F', stroke: null });
        TESTS.filter(k => ITEMS[k].ok === ok).forEach((k, i) => { const y = 216 + i * 50; if (s.tested[k]) { c.save(); c.translate(x, y); c.scale(.72, .72); thing(c, k, 0, 0, false); c.restore(); } else { c.strokeStyle = '#C9D6D2'; c.lineWidth = 2.5; c.setLineDash([6, 6]); c.stroke(rrect(x - 40, y - 17, 80, 34, 10)); c.setLineDash([]); label(c, "?", x, y + 1, { size: 20, color: '#8FA39B', stroke: null }); } });
      }
      // the gap and the tray
      if (!s.gap) { c.setLineDash([8, 8]); c.strokeStyle = '#B4500F'; c.lineWidth = 3; c.stroke(rrect(GAP[0] - 56, B - 28, 112, 56, 14)); c.setLineDash([]); if (!s.drag) label(c, "Gap", ...GAP, { size: 19, color: '#B4500F' }); }
      c.fillStyle = '#C9955A'; c.fillRect(0, 424, W, H - 424); c.fillStyle = '#8A5E33'; c.fillRect(0, 420, W, 7);
      for (const k of KEYS) { const it = ITEMS[k]; c.fillStyle = 'rgba(255,253,245,.35)'; c.fill(rrect(it.x - 66, 446, 132, 92, 16)); label(c, it.name, it.x, 548 - 20, { size: 17, stroke: null }); if (s.drag && s.drag.item === k) continue; const p = posOf(k); thing(c, k, p[0], p[1] - (s.gap === k ? 0 : 14), !s.drag && st.over(rrect(p[0] - 62, p[1] - 38, 124, 76, 12))); }
      if (s.drag) { st.cursor = 'grabbing'; thing(c, s.drag.item, s.drag.x, s.drag.y, true); }
      const bob = RM ? 0 : Math.abs(Math.sin(t * 4)) * 6; if (!s.drag && t - s.lastAct > 4) { if (!s.gap && !found('loop')) label(c, "Drag me!", ITEMS.wire.x, 436 - bob, { size: 20, color: '#B4500F' }); else if (s.gap && !s.sw) label(c, "Tap the switch!", SW[0] + 44, SW[1] - 90 - bob, { size: 19, color: '#B4500F' }); }
    };
    ui.button('Start over', () => { ui.fresh(); reset(); Sound.pop(); ui.say(A_circuit.intro); });
    ui.hint("Only build circuits with small batteries and a grown-up's help. Never use a wall outlet, and never join the two ends of a battery with just a wire. It gets very hot!");
    reset();
    return { stage: st, state: () => s, geo: { gap: GAP, sw: SW, items: Object.fromEntries(KEYS.map(k => [k, [ITEMS[k].x, TY]])) }, destroy() { st.destroy(); } };
  }
};
