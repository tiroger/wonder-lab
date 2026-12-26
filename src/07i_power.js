/* ============ Electricity & Magnets: shared drawing and sounds ============ */
// Built from Roger's "How a dynamo works" page: night teal, lemon light and coral magnets (docs/design.md, section 3)
const PC = { night: '#0B4650', deep: '#07323A', hill: '#0A3E47', lemon: '#FFE14D', lemonDeep: '#C9A51A', coral: '#FF5A4E', pole: '#E8F1FF', wire: '#F59245', wireDeep: '#B8621F',
  metal: '#D7E6E4', metalDeep: '#A9C2C1', steel: '#64898B', dark: '#06292F', pale: '#E6F6F4', teal: '#0B7C86', glass: 'rgba(207,233,230,.35)', accent: '#0B4650', brick: '#C8653A' };
Object.assign(Sound, {
  humNode: null,
  // a low electric hum whose pitch follows a speed; call it every frame while something spins, and hum(0) to stop
  hum(level, f = 110) {
    if (!(level > 0) || !this.on) {
      const h = this.humNode; if (!h) return; this.humNode = null;
      try { const t = this.ctx.currentTime; h.g.gain.setTargetAtTime(.0001, t, .07); h.o.stop(t + .4); h.o2.stop(t + .4); } catch (e) {}
      return;
    }
    if (!this.humNode) {
      if (!this.ok()) return; const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain();
      o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = f; o2.frequency.value = f * 2; lp.type = 'lowpass'; lp.frequency.value = 700; g.gain.value = .0001;
      o.connect(lp); o2.connect(lp); lp.connect(g).connect(this.out); o.start(); o2.start(); this.humNode = { o, o2, g };
    }
    const h = this.humNode, t = this.ctx.currentTime; h.g.gain.setTargetAtTime(level, t, .07); h.o.frequency.setTargetAtTime(f, t, .07); h.o2.frequency.setTargetAtTime(f * 2, t, .07);
  },
  click() { this.noise(.04, .2, 'highpass', 2600); this.tone(1400, .03, 'square', .04); },
  zap() { this.wobble(520, .18, .07, 60, 220, 'sawtooth', 0, 1.6); this.noise(.12, .08, 'highpass', 3500); },
  // a camera flash: a pop and a bright ring
  flashPop() { this.noise(.06, .28, 'highpass', 1800); this.tone(2093, .5, 'sine', .07, .02, .98); },
  clink(when = 0) { this.tone(rand(2600, 3400), .07, 'triangle', .06, when); this.noise(.03, .06, 'highpass', 5000, when); }
});

/* ---------- drawing ---------- */
// a night garden: stars, far hills and the ground (from y = ground down)
function nightScene(c, t, ground = 470) {
  const g = c.createLinearGradient(0, 0, 0, ground); g.addColorStop(0, PC.deep); g.addColorStop(1, PC.night); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const r = seeded(31); for (let i = 0; i < 46; i++) { const x = r() * W, y = r() * (ground - 130), k = r(); c.fillStyle = `rgba(230,246,244,${RM ? .7 : .45 + .35 * Math.sin(t * (1 + k) + i)})`; c.beginPath(); c.arc(x, y, 1.2 + k * 1.6, 0, TAU); c.fill(); }
  c.fillStyle = PC.hill; c.beginPath(); c.moveTo(0, ground - 30); c.quadraticCurveTo(170, ground - 110, 360, ground - 50); c.quadraticCurveTo(560, ground - 100, W, ground - 40); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  c.fillStyle = '#062B32'; c.fillRect(0, ground, W, H - ground); c.fillStyle = '#0D5A4B'; c.fillRect(0, ground - 3, W, 9);
}
// a bar magnet: north coral, south pale, letters on each end
function barMagnet(c, x, y, rot, s = 1) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); c.lineJoin = 'round';
  const n = new Path2D('M0 -20 L-50 -20 Q-58 -20 -58 -12 L-58 12 Q-58 20 -50 20 L0 20 Z'), p = new Path2D('M0 -20 L50 -20 Q58 -20 58 -12 L58 12 Q58 20 50 20 L0 20 Z');
  c.fillStyle = PC.coral; c.fill(n); c.fillStyle = PC.pole; c.fill(p); c.strokeStyle = C.ink; c.lineWidth = 3 / s; c.stroke(n); c.stroke(p);
  c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-50, -15, 100, 6);
  label(c, "N", -32, 2, { size: 22, color: '#fff', stroke: null }); label(c, "S", 32, 2, { size: 22, color: PC.dark, stroke: null }); c.restore();
}
// n loops of wire standing side by side, centered on x (a coil seen edge on)
function wireLoops(c, x, y, n, { rx = 6, ry = 42, gap = 8, back = false } = {}) {
  c.save(); c.lineCap = 'round';
  for (let i = 0; i < n; i++) { const lx = x + (i - (n - 1) / 2) * gap; c.beginPath(); back ? c.ellipse(lx, y, rx, ry, 0, PI * .5, PI * 1.5) : c.ellipse(lx, y, rx, ry, 0, 0, TAU); c.strokeStyle = PC.wireDeep; c.lineWidth = 6; c.stroke(); c.strokeStyle = PC.wire; c.lineWidth = 3.5; c.stroke(); }
  c.restore();
}
// a wire: dark edge, orange core
function wire(c, pts, w = 6) {
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(...pts[0]); for (const p of pts.slice(1)) c.lineTo(...p);
  c.strokeStyle = PC.wireDeep; c.lineWidth = w + 3; c.stroke(); c.strokeStyle = PC.wire; c.lineWidth = w; c.stroke(); c.restore();
}
const polyLen = pts => pts.slice(1).reduce((n, p, i) => n + dist(...pts[i], ...p), 0);
function polyAt(pts, d) { for (let i = 1; i < pts.length; i++) { const L = dist(...pts[i - 1], ...pts[i]); if (d <= L || i === pts.length - 1) { const k = clamp(d / (L || 1), 0, 1); return [lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)]; } d -= L; } return pts[0]; }
// dots along a wire (electrons), moved along by off; loop: they wrap around, otherwise they jiggle in place
function electrons(c, pts, off, { gap = 30, r = 4.5, color = '#fff', loop = false, a = 1 } = {}) {
  const L = polyLen(pts), n = Math.max(1, Math.floor(L / gap)); c.save(); c.globalAlpha = a; c.fillStyle = color; c.strokeStyle = PC.dark; c.lineWidth = 1.5;
  for (let i = 0; i < n; i++) { let d = (i + .5) * L / n + off; d = loop ? ((d % L) + L) % L : clamp(d, 0, L); const [x, y] = polyAt(pts, d); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.stroke(); }
  c.restore();
}
// a light bulb, base at the bottom; b = 0..1 how bright. Returns its outline for hit tests.
function lightBulb(c, x, y, s = 1, b = 0, { halo = 150 } = {}) {
  if (b > .01) { const g = c.createRadialGradient(x, y, 4, x, y, halo * s); g.addColorStop(0, `rgba(255,246,184,${.85 * b})`); g.addColorStop(.35, `rgba(255,225,77,${.45 * b})`); g.addColorStop(1, 'rgba(255,225,77,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, halo * s, 0, TAU); c.fill(); }
  c.save(); c.translate(x, y); c.scale(s, s); c.lineJoin = 'round';
  const glass = new Path2D('M-14 34 Q-16 24 -26 14 A36 36 0 1 1 26 14 Q16 24 14 34 Z');
  c.fillStyle = b > .01 ? mix('#CFE9E6', '#FFF3A0', b) : PC.glass; c.fill(glass); c.strokeStyle = C.ink; c.lineWidth = 3.5 / s; c.stroke(glass);
  c.strokeStyle = mix('#A8641C', '#FF8A3D', b); c.lineWidth = 2.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-7, 32); c.lineTo(-10, 0); c.lineTo(-4, 8); c.lineTo(0, -2); c.lineTo(4, 8); c.lineTo(10, 0); c.lineTo(7, 32); c.stroke();
  const base = rrect(-15, 34, 30, 20, 4); c.fillStyle = PC.metalDeep; c.fill(base); c.strokeStyle = C.ink; c.lineWidth = 3 / s; c.stroke(base); c.lineWidth = 2; c.strokeStyle = PC.steel; c.beginPath(); c.moveTo(-14, 40); c.lineTo(14, 42); c.moveTo(-14, 47); c.lineTo(14, 49); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-14, -14, 5, 11, .5, 0, TAU); c.fill(); c.restore();
  return xf(new Path2D('M-16 54 L-16 34 Q-16 24 -26 14 A36 36 0 1 1 26 14 Q16 24 16 34 L16 54 Z'), x, y, 0, s);
}
// a big battery that fills up and has a face: sleepy when it's nearly empty, grinning when it's full
function bigBattery(c, x, y, w, h, level, t, { face = true } = {}) {
  c.save(); c.lineJoin = 'round'; const cap = rrect(x + w / 2 - w * .2, y - 14, w * .4, 18, 5); c.fillStyle = PC.metalDeep; c.fill(cap); c.strokeStyle = C.ink; c.lineWidth = 3.5; c.stroke(cap);
  const body = rrect(x, y, w, h, 16); c.fillStyle = PC.metal; c.fill(body); c.stroke(body);
  const inner = rrect(x + 8, y + 8, w - 16, h - 16, 10); c.fillStyle = PC.dark; c.fill(inner); c.save(); c.clip(inner);
  const lv = clamp(level, 0, 1), fh = (h - 16) * lv; c.fillStyle = lv < .25 ? PC.coral : '#0B9A8D'; c.fillRect(x + 8, y + h - 8 - fh, w - 16, fh);
  if (lv > .02 && !RM) { c.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 5; i++) { const k = (t * .4 + i * .21) % 1; c.beginPath(); c.arc(x + 18 + (i * 37 % (w - 36)), y + h - 10 - k * fh, 2 + i % 3, 0, TAU); c.fill(); } }
  c.restore();
  if (face) {
    const cx = x + w / 2, ey = y + h * .42, sleepy = lv < .25, blink = !RM && (t % 4.7) < .12;
    for (const ex of [-w * .18, w * .18]) { c.fillStyle = '#fff'; c.strokeStyle = C.ink; c.lineWidth = 2; c.beginPath(); c.ellipse(cx + ex, ey, w * .11, blink ? 1 : w * .11, 0, 0, TAU); c.fill(); c.stroke(); if (!blink) { c.fillStyle = C.ink; c.beginPath(); c.arc(cx + ex + 1, ey + 2, w * .05, 0, TAU); c.fill(); } if (sleepy) { c.fillStyle = PC.dark; c.fillRect(cx + ex - w * .13, ey - w * .13, w * .26, w * .12); } }
    c.fillStyle = 'rgba(242,102,139,.5)'; for (const ex of [-w * .3, w * .3]) { c.beginPath(); c.ellipse(cx + ex, ey + w * .16, w * .07, w * .045, 0, 0, TAU); c.fill(); }
    c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.arc(cx, ey + w * .1, w * .13, (.5 - .35 * lv - .05) * PI, (.5 + .35 * lv + .05) * PI); c.stroke();
  }
  label(c, "+", x + w / 2, y - 5, { size: 19, weight: 700, stroke: null }); c.restore(); return body;
}
// a dynamo seen from the front: a round case, coils of wire left and right, and a magnet turning inside
function dynamo(c, x, y, r, a, { loops = 4, mag = 1 } = {}) {
  c.save(); c.fillStyle = PC.metal; c.strokeStyle = C.ink; c.lineWidth = 4; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = PC.dark; c.beginPath(); c.arc(x, y, r * .86, 0, TAU); c.fill(); c.lineWidth = 3; c.stroke();
  const cx = r * .62, k = r / 118; wireLoops(c, x - cx, y, loops, { rx: 5 * k, ry: r * .34, gap: 8 * k }); wireLoops(c, x + cx, y, loops, { rx: 5 * k, ry: r * .34, gap: 8 * k });
  if (mag > 0) barMagnet(c, x, y, a, k * [0, .7, .95][mag] * 1.02);
  c.fillStyle = PC.steel; c.beginPath(); c.arc(x, y, 7 * k + 2, 0, TAU); c.fill(); c.restore();
}
// a round yellow "hold me" button drawn on the stage; down: 0..1 how far it's pressed. While Pip talks it's pale and says so.
function holdButton(c, x, y, text, down, over = false) {
  const wait = !down && inputLocked(); if (wait) { text = "Listen to Pip…"; over = false; }
  const w = 236, h = 60, p = rrect(x - w / 2, y - h / 2 + down * 5, w, h, 30); c.save(); if (over && !down) glowOn(c);
  c.fillStyle = wait ? '#9DB3AE' : PC.lemonDeep; c.fill(rrect(x - w / 2, y - h / 2 + 7, w, h, 30)); c.shadowBlur = 0; c.fillStyle = wait ? '#E3ECE6' : down ? '#FFD21F' : PC.lemon; c.fill(p); c.strokeStyle = C.ink; c.lineWidth = 4; c.stroke(p);
  label(c, text, x, y + down * 5 + 1, { size: 23, stroke: null }); c.restore(); return rrect(x - w / 2, y - h / 2, w, h + 8, 30);
}
// a small pill to choose something on the stage (on: chosen)
function choicePill(c, text, x, y, w, on, over) {
  const p = rrect(x - w / 2, y - 28, w, 56, 18); c.save(); if (over) glowOn(c); c.fillStyle = on ? '#fff' : 'rgba(255,255,255,.12)'; c.fill(p); c.shadowBlur = 0; c.strokeStyle = on ? PC.lemon : '#7FB7B8'; c.lineWidth = on ? 4 : 2.5; c.stroke(p);
  label(c, text, x, y + 1, { size: 21, color: on ? C.ink : '#fff', stroke: null }); c.restore(); return p;
}

/* ---------- the building on the campus map: a little power station with a wind turbine ---------- */
function drawPowerStation(c, t, p = 0) {
  const spin = RM ? .5 : t * 1.4;
  c.save(); c.translate(-110, -160); c.lineJoin = 'round'; c.lineCap = 'round';
  c.fillStyle = 'rgba(36,54,40,.18)'; c.beginPath(); c.ellipse(110, 156, 100, 10, 0, 0, TAU); c.fill();
  // the turbine
  const tower = new Path2D('M176 150 L179 36 L185 36 L188 150 Z'); c.fillStyle = '#FFFDF5'; c.fill(tower); c.strokeStyle = C.ink; c.lineWidth = 3; c.stroke(tower);
  c.save(); c.translate(182, 34); c.rotate(spin); for (let i = 0; i < 3; i++) { c.save(); c.rotate(i * TAU / 3); const bl = new Path2D('M-4 0 Q-9 -20 0 -44 Q7 -20 4 0 Z'); c.fillStyle = '#FFFDF5'; c.fill(bl); c.stroke(bl); c.restore(); } c.fillStyle = PC.lemon; c.beginPath(); c.arc(0, 0, 5, 0, TAU); c.fill(); c.stroke(); c.restore();
  if (p >= .35) { // a string of lights from the roof to the turbine
    c.lineWidth = 2; c.beginPath(); c.moveTo(140, 62); c.quadraticCurveTo(160, 86, 180, 70); c.stroke();
    for (let i = 1; i < 5; i++) { const [lx, ly] = qpt([140, 62], [160, 86], [180, 70], i / 5), on = RM || Math.floor(t * 2 + i) % 2; c.fillStyle = on ? PC.lemon : '#FFF6C9'; c.beginPath(); c.arc(lx, ly + 5, 4, 0, TAU); c.fill(); c.lineWidth = 1.5; c.stroke(); }
  }
  // the brick house, its saw-tooth roof, lit windows and a lightning sign
  c.strokeStyle = C.ink; c.lineWidth = 4; const house = rrect(24, 74, 126, 76, 5); c.fillStyle = PC.brick; c.fill(house);
  c.save(); c.clip(house); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1.5; for (let y = 84; y < 150; y += 10) { c.beginPath(); c.moveTo(24, y); c.lineTo(150, y); c.stroke(); for (let x = 24 + (y % 20 ? 8 : 0); x < 150; x += 16) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 10); c.stroke(); } } c.restore(); c.stroke(house);
  const roof = new Path2D('M16 76 L16 58 L58 40 L58 58 L100 40 L100 58 L142 40 L158 76 Z'); c.fillStyle = PC.night; c.fill(roof); c.stroke(roof);
  if (p >= .6) { c.fillStyle = '#2F5E9E'; c.lineWidth = 2.5; const sp = new Path2D('M64 62 L98 48 L98 58 L64 72 Z'); c.fill(sp); c.stroke(sp); c.lineWidth = 1.2; c.beginPath(); c.moveTo(81, 55); c.lineTo(81, 65); c.stroke(); c.lineWidth = 4; }
  const glow = RM ? .85 : .75 + .15 * Math.sin(t * 3); c.fillStyle = `rgba(255,225,77,${glow})`; for (const wx of [34, 112]) { const w = rrect(wx, 88, 26, 24, 4); c.fill(w); c.lineWidth = 3; c.stroke(w); c.lineWidth = 2; c.beginPath(); c.moveTo(wx + 13, 88); c.lineTo(wx + 13, 112); c.stroke(); }
  const door = rrect(72, 106, 28, 44, 4); c.fillStyle = PC.teal; c.fill(door); c.lineWidth = 3; c.stroke(door); c.fillStyle = PC.lemon; c.beginPath(); c.arc(94, 130, 2.5, 0, TAU); c.fill();
  c.save(); c.translate(86, 90); c.fillStyle = PC.lemon; c.beginPath(); c.arc(0, 0, 12, 0, TAU); c.fill(); c.lineWidth = 2.5; c.stroke(); c.fillStyle = C.ink; c.fill(new Path2D('M2 -9 L-5 1 L-1 1 L-3 9 L5 -2 L1 -2 Z')); c.restore();
  if (p >= .15) { const b = rrect(8, 122, 14, 28, 3); c.fillStyle = PC.metal; c.fill(b); c.lineWidth = 2.5; c.stroke(b); c.fillRect(12, 117, 6, 5); c.strokeRect(12, 117, 6, 5); c.fillStyle = '#0B9A8D'; c.fillRect(11, 134, 8, 13); }
  if (p >= .85) { c.fillStyle = '#9B6A4A'; c.lineWidth = 2; const hog = new Path2D('M150 150 Q150 136 160 136 L164 132 L166 137 L171 134 L172 140 Q178 146 176 150 Z'); c.fill(hog); c.stroke(hog); c.fillStyle = '#F1D3A8'; c.beginPath(); c.arc(152, 147, 4.5, 0, TAU); c.fill(); c.stroke(); c.fillStyle = C.ink; c.beginPath(); c.arc(148, 146, 1.6, 0, TAU); c.fill(); }
  const base = rrect(6, 146, 208, 10, 4); c.fillStyle = '#C9955A'; c.fill(base); c.strokeStyle = C.ink; c.lineWidth = 3.5; c.stroke(base);
  c.restore();
}
