/* ============ Home: the campus grows with you (docs/design.md, section 16) ============ */
// Every badge plants something in the Badge Garden under the grounds, in the order you earned them, and a topic's
// trophy raises a landmark next to its building. Each one does something when tapped. A badge names its piece with
// `reward`, a topic its landmark with `landmark`; the art lives here so any topic can use it.
const GARDEN_NEW = 'Look! Something new is growing on the map.';
const GARDEN_SIGN = 'Every badge you earn plants something new in the Badge Garden!';
const Garden = { pokeT: {}, seeds: [] };

// a piece is drawn with its base at (0, 0), about 100 wide and 130 tall; e is seconds since it was last tapped
const poked = (e, dur) => !RM && e < dur ? 1 - e / dur : 0;
const GARDEN = {
  birdhouse: { sound() { Sound.chirp(); Sound.tap(6); }, draw(c, t, e) {
    c.fillStyle = '#A87445'; c.fillRect(-5, -70, 10, 70); c.strokeRect(-5, -70, 10, 70);
    const box = rrect(-30, -122, 60, 56, 4); c.fillStyle = '#E8A65A'; c.fill(box); c.stroke(box);
    c.fillStyle = C.petal; c.beginPath(); c.moveTo(-40, -118); c.lineTo(0, -150); c.lineTo(40, -118); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = C.ink; c.beginPath(); c.arc(0, -96, 11, 0, TAU); c.fill();
    const k = poked(e, 1.6); if (k) { c.save(); c.beginPath(); c.arc(0, -96, 11, 0, TAU); c.clip(); drawBird(c, 4, -96 + 8 * (1 - Math.min(1, k * 3)), t, 1); c.restore(); }
    c.fillStyle = '#A87445'; c.fillRect(-14, -78, 28, 5); c.strokeRect(-14, -78, 28, 5);
  } },
  wheelbarrow: { sound() { Sound.hop(); }, draw(c, t, e) {
    const k = poked(e, 1); c.rotate(Math.sin(e * 18) * .08 * k);
    c.lineWidth = 5; c.beginPath(); c.moveTo(20, -30); c.lineTo(56, -12); c.moveTo(-20, -30); c.lineTo(-30, 0); c.stroke(); c.lineWidth = 4;
    const tray = new Path2D('M-44 -62 L44 -62 L30 -28 L-30 -28 Z'); c.fillStyle = '#6FA8DC'; c.fill(tray); c.stroke(tray);
    for (const [bx, by] of [[-22, -66], [-4, -70], [14, -66], [28, -70]]) { const b = kidneyAt(bx, by); c.fillStyle = '#F2E2B8'; c.fill(b); c.lineWidth = 2; c.stroke(b); }
    if (k) { const h = Math.sin(PI * (1 - k)) * 50; c.fillStyle = '#F2E2B8'; const b = kidneyAt(0, -78 - h); c.fill(b); c.stroke(b); }
    c.lineWidth = 4; c.fillStyle = '#5A6470'; c.beginPath(); c.arc(-20, -16, 14, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#C8CDD2'; c.beginPath(); c.arc(-20, -16, 4, 0, TAU); c.fill();
  } },
  beehive: { sound() { Sound.bzz(); }, draw(c, t, e) {
    c.fillStyle = '#A87445'; c.fillRect(-36, -20, 72, 12); c.strokeRect(-36, -20, 72, 12); c.fillRect(-30, -8, 8, 8); c.fillRect(22, -8, 8, 8);
    for (let i = 0; i < 4; i++) { const w = 40 - i * 7, y = -36 - i * 18; const r = ellipse(0, y, w, 12); c.fillStyle = i % 2 ? '#E8B84A' : '#F2C95E'; c.fill(r); c.stroke(r); }
    const top = ellipse(0, -100, 16, 10); c.fillStyle = '#F2C95E'; c.fill(top); c.stroke(top);
    c.fillStyle = C.ink; c.beginPath(); c.ellipse(0, -30, 9, 6, 0, 0, TAU); c.fill();
    const k = poked(e, 2.4), n = k ? 3 : 1;
    for (let i = 0; i < n; i++) { const a = (RM ? 1 : t * (k ? 3 : 1.2)) + i * 2.1, r = k ? 60 * Math.sin(PI * (1 - k)) + 26 : 46; bee(c, Math.cos(a) * r, -70 + Math.sin(a) * r * .5, t, .45, { flip: Math.sin(a) > 0 }); }
  } },
  pumpkins: { sound() { [3, 5, 7].forEach((n, i) => Sound.xylo(PENTA[n] / 2, i * .12)); }, draw(c, t, e) {
    c.strokeStyle = C.leafDeep; c.lineWidth = 4; c.beginPath(); c.moveTo(-50, -10); c.bezierCurveTo(-20, -40, 20, 0, 50, -20); c.stroke();
    drawLeaf(c, -12, -22, -120, .22); drawLeaf(c, 26, -14, -60, .2);
    [[-30, 0, 24], [8, 2, 30], [42, -4, 18]].forEach(([x, y, r], i) => {
      const k = poked(e - i * .15, .5), h = Math.sin(PI * (1 - k)) * 16 * (k ? 1 : 0);
      c.save(); c.translate(x, y - h); c.strokeStyle = C.ink; c.lineWidth = 3.5; c.fillStyle = C.carrot;
      const p = ellipse(0, -r * .8, r, r * .8); c.fill(p); c.stroke(p);
      c.lineWidth = 2; c.beginPath(); c.ellipse(0, -r * .8, r * .45, r * .8, 0, 0, TAU); c.stroke();
      c.fillStyle = C.leafDeep; c.fillRect(-3, -r * 1.6 - 8, 6, 10); c.restore();
    });
  } },
  scarecrow: { sound() { Sound.fwip(); Sound.chirp(.15); }, draw(c, t, e) {
    const k = poked(e, 1.6), wave = Math.sin(e * 14) * .35 * k;
    c.fillStyle = '#A87445'; c.fillRect(-4, -120, 8, 120); c.strokeRect(-4, -120, 8, 120);
    c.save(); c.translate(0, -88); c.rotate(wave); c.fillRect(-52, -4, 104, 8); c.strokeRect(-52, -4, 104, 8);
    c.fillStyle = '#F2D06B'; for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(sx * 52, -4); c.lineTo(sx * 62, -10); c.lineTo(sx * 60, 0); c.lineTo(sx * 64, 8); c.lineTo(sx * 52, 4); c.fill(); c.stroke(); } c.restore();
    const shirt = new Path2D('M-26 -96 L26 -96 L22 -44 L-22 -44 Z'); c.fillStyle = '#6FA8DC'; c.fill(shirt); c.stroke(shirt);
    c.fillStyle = C.petal; c.fillRect(-10, -80, 12, 12); c.strokeRect(-10, -80, 12, 12);
    c.fillStyle = '#F2E2B8'; c.beginPath(); c.arc(0, -112, 16, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = C.ink; for (const ex of [-6, 6]) { c.beginPath(); c.arc(ex, -114, 2.4, 0, TAU); c.fill(); } c.lineWidth = 2; c.beginPath(); c.arc(0, -110, 6, .3, PI - .3); c.stroke(); c.lineWidth = 4;
    c.fillStyle = '#C9955A'; c.beginPath(); c.ellipse(0, -126, 30, 6, 0, 0, TAU); c.fill(); c.stroke(); const hat = rrect(-14, -146, 28, 20, 5); c.fill(hat); c.stroke(hat);
    if (k) drawBird(c, 40 + (1 - k) * 120, -130 - (1 - k) * 90, t, 1);
  } },
  dandelions: { sound() { Sound.fwip(); Sound.sparkle(); }, draw(c, t, e) {
    const blown = !RM && e < 4.5, grow = blown ? clamp((e - 2.5) / 2, 0, 1) : 1;
    [[-30, -70], [4, -96], [36, -62]].forEach(([x, y], i) => {
      const sw = RM ? 0 : Math.sin(t * 1.5 + i) * 3;
      c.strokeStyle = C.stem; c.lineWidth = 4; c.beginPath(); c.moveTo(x * .6, 0); c.quadraticCurveTo(x, y * .5, x + sw, y); c.stroke();
      if (grow > 0) { c.save(); c.globalAlpha = grow; c.strokeStyle = 'rgba(36,54,40,.35)'; c.lineWidth = 1.5; for (let j = 0; j < 14; j++) { const a = j / 14 * TAU; c.beginPath(); c.moveTo(x + sw, y); c.lineTo(x + sw + Math.cos(a) * 18 * grow, y + Math.sin(a) * 18 * grow); c.stroke(); } c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(x + sw, y, 18 * grow, 0, TAU); c.fill(); c.restore(); }
      c.fillStyle = '#C8B060'; c.beginPath(); c.arc(x + sw, y, 4, 0, TAU); c.fill();
      if (blown && e < 2.6) for (let j = 0; j < 5; j++) { const f = e / 2.6, sx = x + sw + f * (90 + j * 18), sy = y - f * (40 + j * 14) + Math.sin(e * 4 + j) * 6; c.save(); c.globalAlpha = 1 - f; c.strokeStyle = C.ink; c.lineWidth = 1.5; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx - 4, sy + 8); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(sx, sy, 4, 0, TAU); c.fill(); c.restore(); }
    });
    drawLeaf(c, -8, -2, -160, .24); drawLeaf(c, 8, -2, -20, .24);
  } },
  appleTree: { sound() { Sound.fwip(); Sound.plunk(); }, draw(c, t, e) {
    const k = poked(e, 1.4), sh = Math.sin(e * 30) * 4 * Math.min(1, k * 2);
    c.fillStyle = C.soil; c.fillRect(-8, -60, 16, 60); c.strokeRect(-8, -60, 16, 60);
    c.fillStyle = C.leaf; c.beginPath(); c.arc(sh, -96, 46, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.ellipse(sh - 16, -116, 14, 8, -.5, 0, TAU); c.fill();
    const apples = [[-20, -104], [16, -88], [22, -118], [-6, -76]];
    apples.forEach(([x, y], i) => { const drop = i === 3 && k ? Math.min(1, (1 - k) * 2.2) : 0; if (drop >= 1 && k < .3) return; drawApple(c, x + sh, y + drop * 72 - (drop >= 1 ? Math.abs(Math.sin((1 - k) * 12)) * 8 * k : 0)); });
  } },
  sprinkler: { sound() { Sound.splash(); }, draw(c, t, e) {
    c.strokeStyle = '#3E8A4F'; c.lineWidth = 6; c.beginPath(); c.moveTo(-60, -4); c.quadraticCurveTo(-30, 8, -10, -6); c.stroke(); c.strokeStyle = C.ink; c.lineWidth = 4;
    c.fillStyle = '#9AA3AD'; c.fillRect(-12, -12, 24, 12); c.strokeRect(-12, -12, 24, 12); c.fillRect(-3, -40, 6, 28); c.strokeRect(-3, -40, 6, 28);
    const sw = RM ? 0 : Math.sin(t * (e < 3 ? 6 : 1)) * .6; c.save(); c.translate(0, -40); c.rotate(sw); c.fillStyle = C.sun; c.fillRect(-16, -4, 32, 8); c.strokeRect(-16, -4, 32, 8); c.restore();
    if (!RM && e < 3) for (let j = 0; j < 14; j++) { const f = ((t * 1.4 + j / 14) % 1), a = sw + (j % 2 ? -.5 : .5) - PI / 2, v = 120; const x = Math.cos(a) * v * f, y = -44 + Math.sin(a) * v * f + 140 * f * f; c.fillStyle = 'rgba(91,184,232,.8)'; c.beginPath(); c.arc(x, y, 3.5, 0, TAU); c.fill(); }
  } },
  beanTeepee: { sound() { Sound.grow(2); }, draw(c, t, e) {
    const k = poked(e, 1.2), wig = Math.sin(e * 20) * 3 * k;
    c.strokeStyle = '#A87445'; c.lineWidth = 6; for (const x of [-38, 0, 38]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(0, -140); c.stroke(); }
    c.strokeStyle = C.ink; c.lineWidth = 3; c.beginPath(); c.moveTo(-8, -126); c.lineTo(8, -126); c.stroke();
    c.strokeStyle = C.leafDeep; c.lineWidth = 3;
    for (const x of [-38, 38]) { c.beginPath(); for (let u = 0; u <= 1.001; u += .05) { const px = lerp(x, 0, u * .85) + Math.sin(u * 18) * 6 + wig, py = -u * .85 * 140; u ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); }
    [[-30, -30], [-18, -70], [26, -40], [14, -86], [-6, -104]].forEach(([x, y], i) => drawLeaf(c, x + wig, y, i % 2 ? -20 : -160, .17));
    for (const [x, y] of [[-22, -50], [22, -64]]) { c.strokeStyle = C.ink; c.lineWidth = 2.5; c.fillStyle = '#7CC56A'; const pod = ellipse(x + wig, y, 5, 16, .2); c.fill(pod); c.stroke(pod); }
  } },
  gnome: { sound() { Sound.boing(); }, draw(c, t, e) {
    const k = poked(e, 1), hop = Math.abs(Math.sin(PI * (1 - k))) * 22 * (k ? 1 : 0);
    c.fillStyle = 'rgba(36,54,40,.15)'; c.beginPath(); c.ellipse(0, 0, 26, 6, 0, 0, TAU); c.fill();
    c.translate(0, -hop);
    const body = new Path2D('M-24 0 C-26 -30 -18 -50 0 -52 C18 -50 26 -30 24 0 Z'); c.fillStyle = '#3E7FC1'; c.fill(body); c.stroke(body);
    c.fillStyle = '#F4D2B0'; c.beginPath(); c.arc(0, -60, 13, 0, TAU); c.fill(); c.stroke();
    const beard = new Path2D('M-13 -58 C-16 -36 -4 -26 0 -24 C4 -26 16 -36 13 -58 C6 -52 -6 -52 -13 -58 Z'); c.fillStyle = '#fff'; c.fill(beard); c.stroke(beard);
    c.fillStyle = C.ink; for (const ex of [-5, 5]) { c.beginPath(); c.arc(ex, -63, 2, 0, TAU); c.fill(); } c.fillStyle = '#F2A08A'; c.beginPath(); c.arc(0, -58, 3.5, 0, TAU); c.fill();
    c.save(); c.translate(0, -70); c.rotate(-k * .4); const hat = new Path2D('M-16 0 C-10 -24 0 -40 6 -48 C8 -30 14 -14 16 0 Z'); c.fillStyle = '#E04B4B'; c.fill(hat); c.stroke(hat); c.restore();
    c.save(); c.translate(20, -34); c.rotate(.4); c.fillStyle = '#A87445'; c.fillRect(-2, 0, 4, 18); c.strokeRect(-2, 0, 4, 18); c.fillStyle = 'rgba(221,243,247,.9)'; c.beginPath(); c.arc(0, -4, 9, 0, TAU); c.fill(); c.lineWidth = 3; c.stroke(); c.restore();
  } },
  starFlag: { sound() { [0, 2, 4, 7].forEach((n, i) => Sound.xylo(PENTA[n], i * .09)); }, draw(c, t, e) {
    const k = poked(e, 1.5), rise = k ? Math.sin(PI * (1 - k)) : 0;
    c.fillStyle = '#C8CDD2'; c.fillRect(-3, -150, 6, 150); c.strokeRect(-3, -150, 6, 150); c.fillStyle = C.sun; c.beginPath(); c.arc(0, -154, 6, 0, TAU); c.fill(); c.stroke();
    const y = -140 + (1 - rise) * 26, wv = RM ? 0 : Math.sin(t * 4) * 4;
    const flag = new Path2D(); flag.moveTo(3, y); flag.quadraticCurveTo(26, y - 6 + wv, 52, y + wv); flag.lineTo(52, y + 36 + wv); flag.quadraticCurveTo(26, y + 30 + wv, 3, y + 36); flag.closePath();
    c.fillStyle = C.petal; c.fill(flag); c.stroke(flag); c.save(); c.translate(27, y + 17 + wv * .6); c.scale(.34, .34); c.fillStyle = C.sun; c.fill(STAR_PATH()); c.lineWidth = 8; c.stroke(STAR_PATH()); c.restore();
  } },
  // a topic's landmark: Botanist's giant sunflower
  sunflower: { tall: true, sound() { Sound.grow(4); }, draw(c, t, e) {
    const k = poked(e, 1.6), nod = Math.sin(e * 9) * .25 * k + (RM ? 0 : Math.sin(t * .9) * .04);
    c.strokeStyle = C.leafDeep; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-10, -110, 0, -200); c.stroke();
    c.strokeStyle = C.stem; c.lineWidth = 6; c.stroke(); c.lineWidth = 4; c.strokeStyle = C.ink;
    drawLeaf(c, -4, -70, -160, .5); drawLeaf(c, -2, -120, -20, .46);
    c.save(); c.translate(0, -204); c.rotate(nod);
    for (let i = 0; i < 16; i++) { c.save(); c.rotate(i / 16 * TAU); const p = ellipse(0, -44, 11, 22); c.fillStyle = i % 2 ? C.sun : '#F2B53A'; c.fill(p); c.lineWidth = 2.5; c.stroke(p); c.restore(); }
    c.fillStyle = '#7A4E2A'; c.beginPath(); c.arc(0, 0, 30, 0, TAU); c.fill(); c.lineWidth = 4; c.stroke();
    c.fillStyle = '#5A3920'; for (let i = 0; i < 24; i++) { const a = i * 2.4, r = Math.sqrt(i) * 5.4; c.beginPath(); c.arc(Math.cos(a) * r, Math.sin(a) * r, 2.2, 0, TAU); c.fill(); }
    c.restore();
    if (k) for (let j = 0; j < 4; j++) { const f = 1 - k, x = -20 + j * 14, y = -190 + f * f * 200; if (y < 0) { c.fillStyle = '#3A2A1A'; c.beginPath(); c.ellipse(x, y, 3, 5, 0, 0, TAU); c.fill(); } }
  } },
  // ---- Weather & Water ----
  umbrella: { sound() { Sound.drip(); Sound.tap(5); }, draw(c, t, e) {   // a striped umbrella; tapped, it spins and shakes off drops
    const k = poked(e, 1.4); c.save(); c.translate(0, -60); c.rotate(-.15 + Math.sin(e * 12) * .12 * k);
    c.strokeStyle = C.ink; c.lineWidth = 5; c.beginPath(); c.moveTo(0, -40); c.lineTo(0, 54); c.arc(-9, 54, 9, 0, PI); c.stroke(); c.lineWidth = 4;
    const canopy = new Path2D('M-58 -30 Q0 -96 58 -30 Q44 -38 29 -30 Q14 -38 0 -30 Q-14 -38 -29 -30 Q-44 -38 -58 -30 Z');
    c.fillStyle = '#E04B4B'; c.fill(canopy); c.save(); c.clip(canopy); c.fillStyle = '#FFFDF5'; for (const x of [-36, 8]) { c.beginPath(); c.moveTo(0, -90); c.lineTo(x, -20); c.lineTo(x + 22, -20); c.closePath(); c.fill(); } c.restore(); c.stroke(canopy); c.restore();
    if (k) for (let j = 0; j < 5; j++) { const a = j * 1.3 + e * 4, r = 40 + (1 - k) * 50; c.fillStyle = C.water; c.beginPath(); c.arc(Math.cos(a) * r, -90 + Math.sin(a) * r * .4, 4, 0, TAU); c.fill(); }
  } },
  birdbath: { sound() { Sound.splash(); Sound.chirp(.2); }, draw(c, t, e) {   // a stone bath; tapped, a bird splashes in it
    const k = poked(e, 1.8); c.fillStyle = '#B7BEC6'; c.fillRect(-12, -70, 24, 70); c.strokeRect(-12, -70, 24, 70); c.fillRect(-30, -8, 60, 8); c.strokeRect(-30, -8, 60, 8);
    const bowl = new Path2D('M-52 -84 L52 -84 Q46 -62 0 -62 Q-46 -62 -52 -84 Z'); c.fillStyle = '#B7BEC6'; c.fill(bowl); c.stroke(bowl);
    const w = ellipse(0, -84, 50, 8); c.fillStyle = C.water; c.fill(w); c.stroke(w);
    if (k) { drawBird(c, 8, -96, t, 1); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2.5; for (const sx of [-1, 1]) { c.beginPath(); c.arc(sx * 30, -96, 8 + (1 - k) * 10, PI * 1.1, PI * 1.9); c.stroke(); } c.lineWidth = 4; c.strokeStyle = C.ink; }
  } },
  kite: { sound() { Sound.whoosh(); }, draw(c, t, e) {   // a diamond kite on a stick; tapped, it swoops up high and back
    const k = poked(e, 2.2), up = Math.sin(PI * (1 - k)) * 70 * (k ? 1 : 0), sw = RM ? 0 : Math.sin(t * 1.8) * 6;
    const kx = 20 + sw, ky = -118 - up;
    c.strokeStyle = C.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(-26, -20); c.quadraticCurveTo(-10, -60 - up * .5, kx, ky + 30); c.stroke(); c.lineWidth = 4;
    c.fillStyle = '#A87445'; c.fillRect(-30, -40, 8, 40); c.strokeRect(-30, -40, 8, 40);
    c.save(); c.translate(kx, ky); c.rotate(.2 + sw * .02); const d = new Path2D('M0 -32 L24 0 L0 30 L-24 0 Z'); c.fillStyle = C.sun; c.fill(d); c.save(); c.clip(d); c.fillStyle = WC.accent; c.fillRect(-24, -32, 24, 32); c.fillRect(0, 0, 24, 30); c.restore(); c.stroke(d);
    c.lineWidth = 2; c.beginPath(); c.moveTo(0, 30); c.quadraticCurveTo(10, 44, 0, 58); c.quadraticCurveTo(-10, 70, 2, 84); c.stroke(); for (const y of [46, 66]) { c.fillStyle = C.petal; c.beginPath(); c.moveTo(-6, y); c.lineTo(6, y - 5); c.lineTo(6, y + 5); c.closePath(); c.fill(); } c.restore();
  } },
  windsock: { sound() { Sound.whoosh(); Sound.tap(7); }, draw(c, t, e) {   // an orange wind sock; tapped, a gust fills it out straight
    const k = poked(e, 2), flap = (RM ? 0 : Math.sin(t * 4) * .1) * (1 - k), droop = .6 * (1 - k);
    c.fillStyle = '#C8CDD2'; c.fillRect(-5, -130, 10, 130); c.strokeRect(-5, -130, 10, 130);
    c.save(); c.translate(5, -118); c.rotate(droop + flap); const sock = new Path2D('M0 -16 L74 -8 L74 8 L0 16 Z'); c.fillStyle = '#FFFDF5'; c.fill(sock);
    c.save(); c.clip(sock); c.fillStyle = C.carrot; for (const x of [0, 30, 60]) c.fillRect(x, -18, 15, 36); c.restore(); c.stroke(sock); c.restore();
    if (k && !RM) { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3; for (const y of [-150, -96]) { const x = -60 + (1 - k) * 120; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 30, y); c.stroke(); } c.strokeStyle = C.ink; c.lineWidth = 4; }
  } },
  snowman: { sound() { Sound.boing(); Sound.snowfall(); }, draw(c, t, e) {   // a snowman; tapped, his hat hops and a little snow falls
    const k = poked(e, 1.2), hop = Math.sin(PI * (1 - k)) * 22 * (k ? 1 : 0);
    for (const [y, r] of [[-30, 32], [-82, 24], [-120, 17]]) { c.fillStyle = '#F4FAFF'; c.beginPath(); c.arc(0, y, r, 0, TAU); c.fill(); c.stroke(); }
    c.fillStyle = C.ink; for (const ex of [-6, 6]) { c.beginPath(); c.arc(ex, -124, 2.6, 0, TAU); c.fill(); } for (const y of [-90, -76]) { c.beginPath(); c.arc(0, y, 3, 0, TAU); c.fill(); }
    c.fillStyle = C.carrot; c.beginPath(); c.moveTo(0, -118); c.lineTo(18, -114); c.lineTo(0, -112); c.closePath(); c.fill(); c.lineWidth = 2; c.stroke(); c.lineWidth = 4;
    c.strokeStyle = '#8A6B3E'; c.beginPath(); c.moveTo(-22, -86); c.lineTo(-48, -104); c.moveTo(22, -86); c.lineTo(48, -100); c.stroke(); c.strokeStyle = C.ink;
    c.fillStyle = WC.accent; c.fillRect(-20, -82 - 22, 40, 8); c.strokeRect(-20, -82 - 22, 40, 8);
    c.save(); c.translate(0, -134 - hop); c.fillStyle = C.ink; c.fillRect(-20, 0, 40, 6); c.fillRect(-12, -22, 24, 22); c.restore();
    if (k) { c.fillStyle = '#F4FAFF'; c.strokeStyle = 'rgba(36,54,40,.5)'; c.lineWidth = 1.5; for (let j = 0; j < 6; j++) { const x = -40 + j * 16, y = -160 + (1 - k) * 140 + (j % 2) * 12; c.beginPath(); c.arc(x, y, 3.5, 0, TAU); c.fill(); c.stroke(); } c.strokeStyle = C.ink; c.lineWidth = 4; }
  } },
  weathervane: { sound() { Sound.whoosh(); Sound.tap(8); }, draw(c, t, e) {   // a rooster weather vane; tapped, it spins round in a gust
    const k = poked(e, 1.8), a = (RM ? 0 : Math.sin(t * .7) * .25) + (k ? (1 - k) * TAU * 2 : 0), sq = Math.cos(a);
    c.fillStyle = '#5F6B7D'; c.fillRect(-4, -120, 8, 120); c.strokeRect(-4, -120, 8, 120);
    c.lineWidth = 3; c.beginPath(); c.moveTo(-30, -96); c.lineTo(30, -96); c.stroke(); label(c, "N", 0, -84, { size: 13, stroke: null }); c.lineWidth = 4;
    c.save(); c.translate(0, -126); c.scale(sq || .05, 1);
    c.fillStyle = C.sun; c.beginPath(); c.moveTo(-40, 0); c.lineTo(-24, -10); c.lineTo(-24, 10); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-24, 0); c.lineTo(20, 0); c.stroke();
    const rooster = new Path2D('M14 -4 Q10 -26 24 -30 L28 -38 L32 -30 Q42 -26 38 -14 L44 -10 L36 -8 Q40 4 26 4 Z'); c.fillStyle = '#E8A65A'; c.fill(rooster); c.stroke(rooster);
    c.fillStyle = C.ink; c.beginPath(); c.arc(32, -22, 2.4, 0, TAU); c.fill(); c.restore();
  } },
  rainBoots: { sound() { Sound.splash(); Sound.hop(); }, draw(c, t, e) {   // yellow rain boots by a puddle; tapped, they jump in with a splash
    const k = poked(e, 1.2), hop = Math.sin(PI * (1 - k)) * 30 * (k ? 1 : 0);
    const pud = ellipse(0, -2, 52, 10); c.fillStyle = C.water; c.fill(pud); c.stroke(pud);
    if (k && k < .5) { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3; for (const sx of [-1, 1]) { c.beginPath(); c.arc(sx * 34, -14, 10 + (1 - k) * 8, PI * 1.1, PI * 1.9); c.stroke(); } c.strokeStyle = C.ink; c.lineWidth = 4; }
    for (const [x, tilt] of [[-16, -.06], [18, .06]]) {
      c.save(); c.translate(x, -8 - hop); c.rotate(tilt); const boot = new Path2D('M-12 -70 L12 -70 L12 -14 Q30 -12 30 0 L-12 0 Z'); c.fillStyle = C.sun; c.fill(boot); c.stroke(boot);
      c.fillStyle = C.sunDeep; c.fillRect(-12, -70, 24, 10); c.strokeRect(-12, -70, 24, 10); c.restore();
    }
  } },
  windmill: { tall: true, sound() { Sound.whoosh(); Sound.grow(3); }, draw(c, t, e) {   // the Weather & Water landmark: a windmill whose sails turn in the breeze
    const k = poked(e, 2.4), spin = (RM ? 0 : t * .8) + (k ? (1 - k) * 10 : 0);
    const tower = new Path2D('M-30 0 L-18 -170 L18 -170 L30 0 Z'); c.fillStyle = '#FFFDF5'; c.fill(tower); c.stroke(tower);
    c.strokeStyle = 'rgba(36,54,40,.35)'; c.lineWidth = 2.5; for (let y = -30; y > -170; y -= 30) { c.beginPath(); c.moveTo(-30 + (-y / 170) * 12, y); c.lineTo(30 - (-y / 170) * 12, y); c.stroke(); } c.strokeStyle = C.ink; c.lineWidth = 4;
    const door = rrect(-10, -34, 20, 34, 9); c.fillStyle = '#A87445'; c.fill(door); c.stroke(door);
    const cap = new Path2D('M-26 -168 Q0 -204 26 -168 Z'); c.fillStyle = '#5BA8D6'; c.fill(cap); c.stroke(cap);
    c.save(); c.translate(0, -178); c.rotate(spin);
    for (let i = 0; i < 4; i++) { c.save(); c.rotate(i * PI / 2); const sail = rrect(6, -12, 78, 24, 4); c.fillStyle = i % 2 ? C.carrot : C.sun; c.fill(sail); c.stroke(sail); c.lineWidth = 2; c.beginPath(); c.moveTo(6, 0); c.lineTo(84, 0); c.moveTo(32, -12); c.lineTo(32, 12); c.moveTo(58, -12); c.lineTo(58, 12); c.stroke(); c.lineWidth = 4; c.restore(); }
    c.fillStyle = C.ink; c.beginPath(); c.arc(0, 0, 8, 0, TAU); c.fill(); c.restore();
  } },
  // ---- Electricity & Magnets ----
  bikeLamp: { sound() { Sound.hop(); Sound.tap(6); }, draw(c, t, e) {   // a parked bike; tapped, its wheel spins and the dynamo lights the lamp
    const k = poked(e, 2.2), a = k ? (1 - k) * 22 : 0;
    if (k) { c.fillStyle = `rgba(255,225,77,${.6 * k})`; c.beginPath(); c.moveTo(44, -64); c.lineTo(92, -84); c.lineTo(92, -34); c.closePath(); c.fill(); }
    for (const x of [-32, 32]) { c.lineWidth = 5; c.beginPath(); c.arc(x, -24, 22, 0, TAU); c.stroke(); c.lineWidth = 1.8; for (let i = 0; i < 6; i++) { const q = a + i * PI / 3; c.beginPath(); c.moveTo(x, -24); c.lineTo(x + Math.cos(q) * 20, -24 + Math.sin(q) * 20); c.stroke(); } }
    const f = new Path2D('M-32 -24 L-14 -58 H22 L2 -24 Z M-14 -58 L2 -24 M32 -24 L20 -70 L32 -74 M-22 -66 H-6 M-14 -58 L-15 -66'); c.lineWidth = 9; c.lineCap = 'round'; c.stroke(f); c.strokeStyle = PC.coral; c.lineWidth = 5; c.stroke(f); c.strokeStyle = C.ink; c.lineWidth = 3;
    c.fillStyle = k ? PC.lemon : PC.metal; const lp = new Path2D('M26 -68 L44 -74 L44 -54 L26 -60 Z'); c.fill(lp); c.stroke(lp); c.lineWidth = 4;
  } },
  wireCoil: { sound() { Sound.whoosh(); Sound.clink(.25); }, draw(c, t, e) {   // a copper coil on a stand; tapped, a magnet slides through it and a little light comes on
    const k = poked(e, 2.4), x = k ? Math.sin((1 - k) * TAU * 1.5) * 44 : -34;
    if (k) { c.fillStyle = `rgba(255,225,77,${.6 * Math.min(1, k * 2)})`; c.beginPath(); c.arc(0, -108, 24, 0, TAU); c.fill(); }
    c.fillStyle = '#A87445'; for (const px of [-28, 20]) { c.fillRect(px, -30, 8, 30); c.strokeRect(px, -30, 8, 30); }
    const loop = near => { for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(-24 + i * 12, -54, 8, 32, 0, near ? -PI / 2 : PI / 2, near ? PI / 2 : PI * 1.5); c.strokeStyle = C.ink; c.lineWidth = 8; c.stroke(); c.strokeStyle = PC.wire; c.lineWidth = 4.5; c.stroke(); } c.strokeStyle = C.ink; c.lineWidth = 4; };
    loop(false); c.save(); barMagnet(c, x, -54, 0, .55); c.restore(); loop(true); c.fillStyle = k ? '#FFF3A0' : '#DDF3F7'; c.beginPath(); c.arc(0, -106, 11, 0, TAU); c.fill(); c.stroke(); c.lineWidth = 3; c.beginPath(); c.moveTo(0, -95); c.lineTo(0, -86); c.stroke(); c.lineWidth = 4;
  } },
  fairyLights: { sound() { [0, 2, 4, 6].forEach((n, i) => Sound.xylo(PENTA[n] * 2, i * .08, .07)); }, draw(c, t, e) {   // lights strung between two posts; tapped, they glow one after another
    const k = poked(e, 2.4), cols = [PC.lemon, C.petal, C.water, C.leaf, C.carrot];
    c.fillStyle = '#A87445'; for (const x of [-48, 40]) { c.fillRect(x, -104, 8, 104); c.strokeRect(x, -104, 8, 104); } c.lineWidth = 2.5; c.beginPath(); c.moveTo(-44, -98); c.quadraticCurveTo(0, -56, 44, -98); c.stroke();
    cols.forEach((col, i) => { const [x, y] = qpt([-44, -98], [0, -56], [44, -98], (i + .8) / 5.6), on = k && Math.sin(e * 5 - i) > -.2; if (on) { c.fillStyle = 'rgba(255,240,150,.55)'; c.beginPath(); c.arc(x, y + 11, 15, 0, TAU); c.fill(); } c.fillStyle = col; c.beginPath(); c.ellipse(x, y + 11, 6, 8.5, 0, 0, TAU); c.fill(); c.stroke(); }); c.lineWidth = 4;
  } },
  solarLamp: { sound() { Sound.tap(7); }, draw(c, t, e) {   // a solar garden lamp: it saves up sunshine; tapped, it glows
    const k = poked(e, 3); if (k) { const g = c.createRadialGradient(0, -70, 4, 0, -70, 58); g.addColorStop(0, `rgba(255,225,77,${.9 * Math.min(1, k * 2)})`); g.addColorStop(1, 'rgba(255,225,77,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, -70, 58, 0, TAU); c.fill(); }
    c.fillStyle = PC.steel; c.fillRect(-4, -48, 8, 48); c.strokeRect(-4, -48, 8, 48); const j = rrect(-18, -90, 36, 44, 8); c.fillStyle = k ? '#FFF3A0' : '#DDF3F7'; c.fill(j); c.stroke(j);
    const top = new Path2D('M-28 -90 L-20 -104 H20 L28 -90 Z'); c.fillStyle = '#2F5E9E'; c.fill(top); c.stroke(top); c.lineWidth = 1.8; c.strokeStyle = '#A9DDF1'; c.beginPath(); c.moveTo(-8, -103); c.lineTo(-10, -92); c.moveTo(8, -103); c.lineTo(10, -92); c.stroke(); c.strokeStyle = C.ink; c.lineWidth = 4;
  } },
  bigMagnet: { sound() { Sound.clink(); Sound.clink(.09); Sound.clink(.18); }, draw(c, t, e) {   // a giant horseshoe magnet; tapped, paper clips leap up to it
    const k = poked(e, 1.8), up = k ? Math.min(1, Math.sin(PI * (1 - k)) * 1.6) : 0; const u = new Path2D('M-28 -52 V-86 A28 28 0 0 1 28 -86 V-52');
    c.lineCap = 'butt'; c.lineWidth = 29; c.stroke(u); c.strokeStyle = PC.coral; c.lineWidth = 21; c.stroke(u); c.strokeStyle = C.ink; c.lineWidth = 4; c.fillStyle = PC.pole; for (const x of [-40.5, 15.5]) { c.fillRect(x, -56, 25, 16); c.strokeRect(x, -56, 25, 16); }
    c.lineCap = 'round'; for (const [x, a] of [[-30, .4], [-8, 1.9], [12, .1], [32, 2.6]]) { const y = lerp(-6, -34, up); c.save(); c.translate(lerp(x, x < 0 ? -28 : 28, up * .7), y); c.rotate(lerp(a, PI / 2, up)); c.lineWidth = 2.6; c.stroke(new Path2D('M-8 -4 H8 A4 4 0 0 1 8 4 H-9 A3 3 0 0 1 -9 -2 H6')); c.restore(); } c.lineWidth = 4;
  } },
  doorbell: { sound() { Sound.xylo(PENTA[4], 0); Sound.xylo(PENTA[2], .28); }, draw(c, t, e) {   // a tiny door in a frame; tapped, the bell rings: ding-dong!
    const k = poked(e, 1.4); const d = rrect(-30, -108, 56, 108, 8); c.fillStyle = PC.teal; c.fill(d); c.stroke(d); c.lineWidth = 2.5; c.stroke(rrect(-21, -98, 38, 38, 5)); c.stroke(rrect(-21, -50, 38, 38, 5)); c.fillStyle = PC.lemon; c.beginPath(); c.arc(15, -54, 4, 0, TAU); c.fill(); c.stroke();
    c.lineWidth = 3.5; const b = rrect(34, -76, 18, 30, 6); c.fillStyle = '#FFFDF5'; c.fill(b); c.stroke(b); c.fillStyle = k ? PC.lemon : PC.coral; c.beginPath(); c.arc(43, -61, 5.5, 0, TAU); c.fill(); c.stroke();
    if (k) { c.strokeStyle = PC.lemonDeep; c.lineWidth = 3; for (const r of [14, 22]) { c.beginPath(); c.arc(43, -61, r + (1 - k) * 8, -.8, .8); c.stroke(); } c.strokeStyle = C.ink; } c.lineWidth = 4;
  } },
  pinwheel: { sound() { Sound.whoosh(); }, draw(c, t, e) {   // a paper pinwheel; tapped, it whirls
    const k = poked(e, 2), a = (RM ? .3 : t * .6) + (k ? (1 - k) * (2 - (1 - k)) * 16 : 0), cols = [PC.coral, PC.lemon, PC.teal, C.petal];
    c.fillStyle = '#E6C48E'; c.fillRect(-4, -88, 8, 88); c.strokeRect(-4, -88, 8, 88); c.save(); c.translate(0, -90); c.rotate(a); c.lineWidth = 3; cols.forEach((col, i) => { c.save(); c.rotate(i * PI / 2); const b = new Path2D('M0 0 L0 -42 Q26 -40 30 -18 Z'); c.fillStyle = col; c.fill(b); c.stroke(b); c.restore(); }); c.fillStyle = '#FFFDF5'; c.beginPath(); c.arc(0, 0, 6, 0, TAU); c.fill(); c.stroke(); c.restore(); c.lineWidth = 4;
  } },
  streetLamp: { sound() { Sound.click(); Sound.tap(8); }, draw(c, t, e) {   // an old street lamp; tapped, it lights up and a moth visits
    const k = poked(e, 3); if (k) { const g = c.createRadialGradient(0, -112, 4, 0, -112, 62); g.addColorStop(0, `rgba(255,225,77,${.9 * Math.min(1, k * 2)})`); g.addColorStop(1, 'rgba(255,225,77,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, -112, 62, 0, TAU); c.fill(); }
    c.fillStyle = PC.night; c.fillRect(-4, -92, 8, 92); c.strokeRect(-4, -92, 8, 92); c.fillRect(-14, -10, 28, 10); c.strokeRect(-14, -10, 28, 10); const g2 = new Path2D('M-18 -132 H18 L12 -92 H-12 Z'); c.fillStyle = k ? '#FFF3A0' : '#DDF3F7'; c.fill(g2); c.stroke(g2); const cap = new Path2D('M-24 -132 L0 -150 L24 -132 Z'); c.fillStyle = PC.night; c.fill(cap); c.stroke(cap);
    if (k) { c.save(); butterfly(c, 26 + Math.cos(e * 4) * 9, -118 + Math.sin(e * 5) * 8, t, .4, '#E6D9C0'); c.restore(); }
  } },
  windTurbine: { tall: true, sound() { Sound.whoosh(); Sound.zap(); }, draw(c, t, e) {   // the Electricity & Magnets landmark: a tall wind turbine; tapped, it speeds up and its lights come on
    const k = poked(e, 2.6), spin = (RM ? .4 : t * 1.1) + (k ? (1 - k) * 14 : 0); const tower = new Path2D('M-12 0 L-5 -176 H5 L12 0 Z'); c.fillStyle = '#FFFDF5'; c.fill(tower); c.stroke(tower);
    for (let i = 0; i < 4; i++) { c.fillStyle = k ? PC.lemon : PC.metalDeep; c.lineWidth = 2.5; c.beginPath(); c.arc(0, -34 - i * 34, 4.5, 0, TAU); c.fill(); c.stroke(); } c.lineWidth = 4;
    c.save(); c.translate(0, -180); c.rotate(spin); for (let i = 0; i < 3; i++) { c.save(); c.rotate(i * TAU / 3); const b = new Path2D('M-7 0 Q-17 -36 0 -86 Q13 -36 7 0 Z'); c.fillStyle = '#FFFDF5'; c.fill(b); c.stroke(b); c.fillStyle = PC.coral; c.save(); c.clip(b); c.fillRect(-20, -90, 40, 18); c.restore(); c.stroke(b); c.restore(); } c.fillStyle = PC.lemon; c.beginPath(); c.arc(0, 0, 10, 0, TAU); c.fill(); c.stroke(); c.restore();
  } },
};
function kidneyAt(x, y) { const p = new Path2D(); p.ellipse(x, y, 9, 6, -.2, 0, TAU); return p; }
function drawApple(c, x, y) { c.fillStyle = '#E04B4B'; c.strokeStyle = C.ink; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, 8, 0, TAU); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(x - 3, y - 3, 2.2, 0, TAU); c.fill(); c.lineWidth = 4; }
let STAR_P = null; const STAR_PATH = () => STAR_P || (STAR_P = (() => { const p = new Path2D(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, r = i % 2 ? 22 : 50; i ? p.lineTo(Math.cos(a) * r, Math.sin(a) * r) : p.moveTo(Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); return p; })());

// which pieces are earned, oldest first, and which topics have their landmark
function gardenPieces() {
  const B = Store.data.badges;
  return TOPICS.flatMap(tp => tp.activities).filter(a => a.badge.reward && B[a.badge.id] && GARDEN[a.badge.reward]).sort((a, b) => B[a.badge.id] - B[b.badge.id]).map(a => ({ id: a.badge.id, kind: a.badge.reward }));
}
const landmarkOf = tp => tp.landmark && GARDEN[tp.landmark] && tp.master && Store.data.badges[tp.master.id] ? tp.landmark : null;
// rows of the Badge Garden under the grounds, with a sign at the start; a landmark takes the spot beside its building
function gardenLayout(L) {
  const pieces = gardenPieces(), wide = L.cols !== 1, per = wide ? 9 : 3, dx = wide ? 145 : 140, x0 = wide ? 330 : 200, row = wide ? 200 : 210;
  const gs = wide ? 1.05 : .9;
  L.garden = pieces.map((p, i) => ({ ...p, s: gs, x: x0 + (i % per) * dx, y: L.h + 170 + Math.floor(i / per) * row }));
  if (pieces.length) { L.sign = { x: wide ? 170 : 70, y: L.h + 170 }; L.h += 60 + Math.ceil(pieces.length / per) * row; } else L.sign = null;
  L.landmarks = [];
  Home.lots.forEach((lot, i) => {
    const kind = lot.tp && landmarkOf(lot.tp); if (!kind) return;
    const p = L.lots[i], x = p.x + 165 * L.scale, y = p.y - 6;
    L.trees = L.trees.filter(tr => Math.abs(tr.x - x) > 110 || tr.y > y + 40);   // the landmark takes the tree's spot
    L.landmarks.push({ id: lot.tp.master.id, kind, x, y, s: L.scale * .8 });
  });
}
function gardenHit(x, y) {
  const L = Home.L; if (!L || !L.garden) return null;
  for (const g of [...L.garden, ...L.landmarks]) if (Math.abs(x - g.x) < 55 * g.s && y < g.y + 12 && y > g.y - (GARDEN[g.kind].tall ? 260 : 150) * g.s) return g;
  if (L.sign && Math.abs(x - L.sign.x) < 60 && y < L.sign.y + 10 && y > L.sign.y - 110) return { sign: true };
  return null;
}
function gardenTap(x, y) {
  const g = gardenHit(x, y); if (!g) return false;
  if (g.sign) { Sound.plunk(); say(GARDEN_SIGN, { lock: false }); return true; }
  Garden.pokeT[g.id] = Loop.t; GARDEN[g.kind].sound(); Home.fresh && Home.fresh.delete(g.id); return true;
}
function drawGarden(c, t) {
  const L = Home.L; if (!L.garden) return;
  const piece = (g, s) => {
    c.save(); c.translate(g.x, g.y); c.scale(s, s); c.strokeStyle = C.ink; c.lineWidth = 4; c.lineJoin = 'round';
    c.fillStyle = 'rgba(36,54,40,.13)'; c.beginPath(); c.ellipse(0, 2, 46, 9, 0, 0, TAU); c.fill();
    GARDEN[g.kind].draw(c, t, t - (Garden.pokeT[g.id] ?? -99)); c.restore();
    if (Home.fresh && Home.fresh.has(g.id) && !RM) sparkle(c, g.x + 40 * s, g.y - 120 * s - Math.abs(Math.sin(t * 3)) * 8, 9);
  };
  if (L.sign) {
    const { x, y } = L.sign; c.save(); c.strokeStyle = C.ink; c.lineWidth = 4; c.fillStyle = '#A87445'; c.fillRect(x - 5, y - 60, 10, 60); c.strokeRect(x - 5, y - 60, 10, 60);
    const b = rrect(x - 62, y - 108, 124, 52, 10); c.fillStyle = '#E8C58E'; c.fill(b); c.stroke(b); c.restore();
    label(c, "Badge", x, y - 92, { size: 19, weight: 700, stroke: null }); label(c, "Garden", x, y - 70, { size: 19, weight: 700, stroke: null });
  }
  for (const g of [...L.garden, ...L.landmarks]) piece(g, g.s);
}
