/* End-to-end walkthrough: plays every activity from start to finish in a headless browser and checks
   that each stage unlocks, every star and badge can be earned, and every line Pip says has a recording
   in every voice. Also checks that reminders never cut Pip off mid-sentence.
   Runs in CI on every pull request (.github/workflows/ci.yml). Locally:
   python3 build.py && (cd dist && python3 -m http.server 8799 &) && node tests/walkthrough.js
   Needs Playwright (npm install --no-save playwright && npx playwright install chromium). */
const { chromium } = require('playwright');
const URL = process.env.WL_URL || 'http://localhost:8799/';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const plainText0 = h => h.replace(/<[^>]+>/g, '').slice(0, 80);

// every line in the source, not just the ones this run says: voice/lines.json must be current (voice/lines.py makes it)
// and every message in it recorded in every pack. lines.json is put back as it was, so the test changes nothing.
function scriptCoverage() {
  const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), file = path.join(root, 'voice/lines.json');
  const before = fs.readFileSync(file, 'utf8'); let fresh = false;
  try { require('child_process').execFileSync('python3', ['voice/lines.py'], { cwd: root, stdio: 'ignore' }); fresh = fs.readFileSync(file, 'utf8') === before; }
  finally { fs.writeFileSync(file, before); }
  const lines = JSON.parse(before), out = { linesFresh: fresh };
  for (const f of fs.readdirSync(path.join(root, 'voice/packs')).filter(f => f.endsWith('.json'))) {
    const map = JSON.parse(fs.readFileSync(path.join(root, 'voice/packs', f), 'utf8'));
    out[f.slice(0, -5)] = Object.keys(lines).filter(k => !map[k]).map(k => lines[k]);
  }
  return out;
}

(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage({ viewport: { width: 1100, height: 1300 } });
  const errors = [], warnings = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); if (m.type() === 'warning') warnings.push(m.text()); });
  await page.goto(URL); await sleep(800);
  // first visit: the page can't play sound until the first tap, which should then read Pip's opening line out loud
  await page.evaluate(() => { window.__firstClips = 0; const p = Voice.play.bind(Voice); Voice.play = (a, my) => { if (my === Voice.token) window.__firstClips++; return p(a, my); }; });
  await page.mouse.click(5, 5); // first tap unlocks audio
  const openingHeard = await page.waitForFunction(() => window.__firstClips > 0, null, { timeout: 8000 }).then(() => true, () => false);
  const firstVisit = { openingHeard, home: await page.evaluate(() => App.view), holds: await page.evaluate(() => Listen.on), line: await page.evaluate(() => plainText(App.current).slice(0, 80)) };
  // record every message Pip says, and any time a new message interrupts one still being spoken
  await page.evaluate(() => {
    window.__said = []; window.__cutoffs = [];
    const orig = window.say;
    window.__timeline = [];
    window.say = (html, opts) => { const before = { t: Loop.t, speaking: Voice.speaking, endT: Voice.endT || -99, html }; const r = orig(html, opts); if (r === true) { window.__said.push(html); window.__timeline.push(before); } return r; };
    Store.data.waitForPip = false; // most checks run with the listen lock off; it gets its own checks below
    window.__clips = 0; const play = Voice.play.bind(Voice); Voice.play = (a, my) => { if (my === Voice.token) window.__clips++; return play(a, my); };
    const speak = Voice.speak.bind(Voice);
    Voice.speak = html => { if (Voice.speaking) window.__cutoffs.push({ was: plainText(App.current_prev || ''), now: plainText(html) }); App.current_prev = html; return speak(html); };
  });
  const box = async () => (await page.$('#stage canvas')).boundingBox();
  const at = async (x, y) => { const b = await box(); return [b.x + x / 800 * b.width, b.y + y / 560 * b.height]; };
  const tap = async (x, y) => { await closeToasts(); await page.mouse.click(...await at(x, y)); await sleep(250); };
  const drag = async (pts, steps = 8) => { await closeToasts(); await page.mouse.move(...await at(...pts[0])); await page.mouse.down(); for (const p of pts.slice(1)) await page.mouse.move(...await at(...p), { steps }); await page.mouse.up(); await sleep(300); };
  const closeToasts = async () => { for (let i = 0; i < 4; i++) { const b = await page.$('.toast .btn'); if (!b) break; await b.click(); await sleep(400); } };
  const tab = async id => { await sleep(1300); await closeToasts(); await page.click(`.tab[data-id="${id}"]`); await sleep(700); };
  const stars = prefix => page.evaluate(p => Object.keys(Store.data.stars).filter(k => k.startsWith(p)).sort(), prefix);
  const saidCount = () => page.evaluate(() => window.__said.length);
  const report = { firstVisit };
  const setVoiceAuto = on => page.evaluate(v => { Voice.auto = v; Voice.stop(); }, on);

  // ---------- Meet the Plant ----------
  await setVoiceAuto(false); await page.evaluate(() => go('#/plants/seed')); await sleep(700); await tab('parts'); // into the topic, remounting so the recorder sees every line
  const P = await page.evaluate(() => { const c = document.createElement('canvas').getContext('2d'); const p = drawPlant(c, Loop.t, {}); return { leaf: p.leafCenters[2], flower: p.flowerC, pod: p.podCenter, stem: bez(...p.stemCurve, .3) }; });
  await tap(400, 470); await tap(P.stem[0], P.stem[1] - 6); await tap(...P.leaf); await tap(...P.flower); await tap(...P.pod);
  report.parts = await stars('parts.');
  // rapid taps: tapping the same part again and again, or several parts quickly, should start just one line
  await setVoiceAuto(true); await sleep(300);
  let c0 = await page.evaluate(() => window.__clips);
  for (let i = 0; i < 5; i++) { await page.mouse.click(...await at(400, 470)); await sleep(120); }
  await sleep(1500); const sameTapClips = (await page.evaluate(() => window.__clips)) - c0;
  await closeToasts(); await page.evaluate(() => { Voice.stop(); App.sayQ.length = 0; }); await sleep(300); c0 = await page.evaluate(() => window.__clips);
  for (const p of [[400, 470], [P.stem[0], P.stem[1] - 6], P.leaf]) { await page.mouse.click(...await at(...p)); await sleep(150); }
  await sleep(1500); const quickTapClips = (await page.evaluate(() => window.__clips)) - c0;
  const lastSaid = await page.evaluate(() => window.__said.filter(h => !h.includes('badge')).pop() || '');
  report.rapidTaps = { sameTapClips, quickTapClips, lastSaid: plainText0(lastSaid), newestWins: lastSaid.includes('food factories') };
  // listen first (voice on): a second tap while Pip explains is held with a nudge, and works once he's done
  await closeToasts(); await page.evaluate(() => { Store.data.waitForPip = true; App.sayQ.length = 0; }); await setVoiceAuto(true); await sleep(1500);
  await page.mouse.click(...await at(400, 470)); await sleep(700);
  const lockedNow = await page.evaluate(() => Listen.on);
  await page.mouse.click(...await at(P.stem[0], P.stem[1] - 6)); await sleep(250);
  const heldTap = await page.evaluate(() => ({ stillRoots: App.current.includes('Roots'), nudge: !!document.querySelector('.nudge-tip') }));
  const tw = Date.now(); while (await page.evaluate(() => Listen.on) && Date.now() - tw < 25000) await sleep(250);
  const unlockSecs = Math.round((Date.now() - tw) / 100) / 10;
  await page.mouse.click(...await at(P.stem[0], P.stem[1] - 6)); await sleep(400);
  report.listen = { lockedNow, heldTap, unlockSecs, stemAfter: await page.evaluate(() => App.current.includes('stem')) };
  await page.evaluate(() => { Store.data.waitForPip = false; });
  await setVoiceAuto(false);

  // ---------- Open a Seed ----------
  await tab('seed');
  await tap(400, 330); await sleep(4600);                                   // soak overnight
  const rub = []; for (let y = 250; y <= 410; y += 14) { rub.push([260, y]); rub.push([540, y]); }
  await drag(rub, 30);                                                      // peel the seed coat
  const afterPeel = await stars('seed.');
  await sleep(800); await drag([[400, 330], [620, 330]], 12); await sleep(1500);   // split it open
  await tap(600, 300); await tap(213, 364); await tap(195, 382); await tap(241, 336);  // cotyledon, embryo, baby root, baby leaves
  await sleep(3000); const sproutBtn = await page.$('text=Watch it sprout'); const sproutEnabled = sproutBtn && await sproutBtn.isEnabled();
  if (sproutEnabled) { await sproutBtn.click(); await sleep(5500); }
  report.seed = { afterPeel, final: await stars('seed.'), sproutButtonEnabled: sproutEnabled };

  // ---------- Flower Lab ----------
  await tab('flower');
  const B = [400, 352], pt = (a, d) => [B[0] + Math.sin(a * Math.PI / 180) * d, B[1] - Math.cos(a * Math.PI / 180) * d];
  for (const a of [0, 33, -33, 66, -66]) await drag([pt(a, 120), [pt(a, 120)[0] * .3, 60]], 6);
  for (const a of [118, -118]) await drag([pt(a, 60), [700, 520]], 6);
  const afterPieces = await stars('flower.');
  await tap(488, 231); await tap(400, 250);                                  // stamen, pistil
  await sleep(600); const beeHere = await page.evaluate(() => App.current.includes('bee buzzed'));
  await sleep(1500); await drag([[700, 120], [488, 231], [488, 240], [400, 184], [400, 186]], 14); await sleep(6000);
  // with the voice off, queued lines wait until the last one could be read; let them finish so they aren't counted as late taps
  await page.waitForFunction(() => Store.data.stars['flower.pollen'] && !App.sayQ.length, null, { timeout: 45000 });
  await closeToasts(); const beforeLateTaps = await saidCount(); await tap(488, 231); await tap(440, 200); const lateSays = (await saidCount()) - beforeLateTaps; // old anther spots
  await tap(400, 300); const fruitTap = (await page.evaluate(() => App.current)).includes('grew into a');
  report.flower = { afterPieces, beeAppeared: beeHere, final: await stars('flower.'), witheredStamensStillTalk: lateSays > 0, fruitTapWorks: fruitTap };

  // ---------- Produce Lab ----------
  await tab('produce');
  const geo = await page.evaluate(() => ({ board: App.inst.geo.board, bins: App.inst.geo.bins }));
  const slot = id => page.evaluate(i => App.inst.geo.slot(i), id);
  const pstate = () => page.evaluate(() => { const s = App.inst.state(); return { board: s.board && { id: s.board.id, cut: s.board.cut }, basket: s.basket.length, fruit: s.bins.fruit.slice(), veg: s.bins.veg.slice() }; });
  const swipe = () => drag([[geo.board[0] - 135, geo.board[1] + 30], [geo.board[0] + 135, geo.board[1] + 30]], 14);
  const produce = {};
  await tap(...await slot('tomato')); await sleep(500);
  await tap(...geo.board); produce.tapNoCut = !(await pstate()).board.cut;      // a tap isn't a cut
  await swipe(); await sleep(400); produce.cut = (await pstate()).board.cut;
  await tap(...geo.bins.veg); await sleep(300);                                // the wrong crate
  produce.wrong = { hint: (await page.evaluate(() => App.current)).includes('Hint'), stays: ((await pstate()).board || {}).id === 'tomato' };
  await tap(...await slot('carrot'));                                          // one food at a time
  produce.busy = (await page.evaluate(() => App.current)).includes('first') && ((await pstate()).board || {}).id === 'tomato';
  await drag([geo.board, geo.bins.fruit], 10); await sleep(900);               // drag the halves into a crate
  produce.dragged = (await pstate()).fruit.includes('tomato');
  for (const id of ['cucumber', 'zucchini', 'pepper', 'strawberry', 'celery', 'radish', 'carrot', 'lettuce', 'broccoli']) {
    const fruit = await page.evaluate(i => PRODUCE.find(p => p.id === i).fruit, id);
    await tap(...await slot(id)); await sleep(550); await swipe(); await sleep(300); await tap(...(fruit ? geo.bins.fruit : geo.bins.veg)); await sleep(800);
  }
  produce.final = await pstate();
  produce.wrapUp = await page.waitForFunction(() => window.__said.some(h => h.includes('whole basket')), null, { timeout: 20000 }).then(() => true, () => false);
  report.produce = { ...produce, stars: await stars('produce.') };

  // ---------- Leaf Factory ----------
  await tab('leaf');
  const lgeo = () => page.evaluate(() => ({ cloud: App.inst.geo.cloud(), can: App.inst.geo.can, leaf: App.inst.geo.leaf }));
  const lstate = () => page.evaluate(() => { const s = App.inst.state(); return { made: s.made, o2: s.o2.filter(q => !q.pop && q.y > 40).map(q => [q.x, q.y]), bubble: [s.bubbles[0].x, s.bubbles[0].y] }; });
  const leaf = {}; let LG = await lgeo();
  await tap(...LG.can); await sleep(2000);
  leaf.needsAir = (await lstate()).made === 0;                              // water but no air: nothing
  for (let i = 0; i < 3; i++) { await tap(...(await lstate()).bubble); await sleep(700); }
  let m = (await lstate()).made; await sleep(3500); leaf.dim = (await lstate()).made - m;   // under the cloud: slow
  await tap(...LG.cloud); await sleep(1400);                                // a tap slides the cloud off the sun
  m = (await lstate()).made; await sleep(4500); leaf.bright = (await lstate()).made - m;    // in the sun: faster
  leaf.making = leaf.bright >= 2 && leaf.bright > leaf.dim;
  await page.waitForFunction(() => App.inst.state().o2.some(q => !q.pop && q.y > 60), null, { timeout: 8000 }).catch(() => {});
  const o2 = (await lstate()).o2[0]; if (o2) await tap(...o2);
  // cover the sun again: tap a spot on the cloud with no oxygen bubble in front of it (bubbles take taps first)
  const cloudSpot = () => page.evaluate(() => { const [cx, cy] = App.inst.geo.cloud(), o = App.inst.state().o2.filter(q => !q.pop);
    let best = [cx, cy], bd = -1; for (let a = 0; a < 12; a++) for (const r of [0, 25, 45]) { const p = [cx + Math.cos(a / 12 * 6.283) * r, cy + Math.sin(a / 12 * 6.283) * r * .6]; const d = Math.min(99, ...o.map(q => Math.hypot(q.x - p[0], q.y - p[1]))); if (d > bd) { bd = d; best = p; } } return best; });
  await sleep(1200); const litNow = () => page.evaluate(() => { const s = App.inst.state(); return Math.abs(s.cloudX - App.inst.geo.sun[0]) > 95 || Math.abs(s.cloudY - App.inst.geo.sun[1]) > 70; });
  for (let i = 0; i < 4 && await litNow(); i++) { await tap(...await cloudSpot()); await sleep(1600); }   // a bubble can still drift in front and take the tap: then try again
  leaf.covered = !(await litNow());
  await tap(...LG.can); await tap(...(await lstate()).bubble); await sleep(600);   // top up, so only the light changes
  const m0 = (await lstate()).made; await sleep(3500);
  leaf.slowed = (await lstate()).made - m0 <= 1;
  leaf.darkLine = await page.waitForFunction(() => window.__said.some(h => h.includes('Less sunlight, less food')), null, { timeout: 15000 }).then(() => true, () => false);
  await page.click('text=Magnifying glass'); await sleep(300);
  await page.mouse.move(...await at(...LG.leaf)); await sleep(1200);
  report.leaf = { ...leaf, stars: await stars('leaf.') };

  // ---------- Thirsty Celery ----------
  await tab('celery');
  const cg = await page.evaluate(() => App.inst.geo);
  const cstate = () => page.evaluate(() => { const s = App.inst.state(); return { hours: s.hours, climb: s.climb, dye: s.dye }; });
  const cutStalk = () => drag([[cg.stalk[0] - 110, cg.stalk[1]], [cg.stalk[0] + 110, cg.stalk[1]]], 12);
  const cel = {};
  await tap(...cg.clock);                                                    // no color yet: the clock waits
  cel.needsColor = (await page.evaluate(() => App.current)).includes('Add a color') && (await cstate()).hours === 0;
  await tap(...cg.bottles.blue); await sleep(300); await tap(...cg.bottles.red);
  cel.oneColor = (await page.evaluate(() => App.current)).includes('One color at a time') && (await cstate()).dye === 'blue';
  await tap(...cg.clock); await sleep(300);
  await cutStalk(); await sleep(300);                                        // too soon: no colored tubes yet
  cel.tooSoon = (await page.evaluate(() => App.current)).includes('not up here yet') && !(await stars('celery.')).includes('celery.tubes');
  let h0 = (await cstate()).climb; await tap(...cg.clock); const shade = (await cstate()).climb - h0;
  await tap(...cg.window); await sleep(300);
  h0 = (await cstate()).climb; await tap(...cg.clock); const sunny = (await cstate()).climb - h0;
  cel.faster = sunny > shade;
  for (let i = 0; i < 6 && (await cstate()).climb < 1; i++) { await tap(...cg.clock); await sleep(250); }
  await sleep(2500);
  await cutStalk(); await sleep(500);
  cel.wrapUp = await page.waitForFunction(() => window.__said.some(h => h.includes('from the glass to the leaves')), null, { timeout: 20000 }).then(() => true, () => false);
  report.celery = { ...cel, stars: await stars('celery.') };

  // ---------- Light Seeker ----------
  await tab('light');
  const lgt = await page.evaluate(() => ({ lamp: App.inst.geo.lamp(), right: App.inst.geo.arcPoint(1.1), left: App.inst.geo.arcPoint(-1.1) }));
  const lightState = () => page.evaluate(() => { const s = App.inst.state(); return { stemA: s.stemA, rootA: s.rootA, tipped: s.tipped }; });
  const light = {};
  await drag([lgt.lamp, lgt.right], 10); await sleep(3000);                  // drag the lamp to the right
  light.bendsRight = (await lightState()).stemA > .35;
  await tap(...lgt.left); await sleep(4500);                                   // tap the arc on the left: the lamp moves there
  light.followsLeft = (await lightState()).stemA < -.3;
  await page.click('text=Tip the cup'); await sleep(4500);
  const ls2 = await lightState(); light.stemUp = ls2.tipped && ls2.stemA < Math.PI / 2 - .5; light.rootsDown = ls2.tipped && ls2.rootA < Math.PI * 1.22;
  report.light = { ...light, stars: await stars('light.') };

  // ---------- Plant Needs ----------
  await tab('needs');
  const ng = await page.evaluate(() => App.inst.geo);
  const nstate = () => page.evaluate(() => { const s = App.inst.state(); return { guess: s.guess, week: s.week, seen: s.seen }; });
  const needs = {};
  await tap(...ng.calendar);                                                 // no guess yet: the week waits
  needs.guessFirst = (await page.evaluate(() => App.current)).includes('First, tap the plant') && (await nstate()).week === 0;
  await tap(...ng.pots[2]); await tap(...ng.calendar);                       // guess the no-light plant, then let a week go by
  needs.guessed = (await nstate()).guess === 2 && (await stars('needs.')).includes('needs.predict');
  needs.notToldYet = !(await page.evaluate(() => window.__said.some(h => h.includes('One week later'))));   // the plants are still under wraps
  await tap(...ng.pots[0]);                                                  // still growing: the plants wait
  needs.waits = !(await stars('needs.')).includes('needs.best');
  await sleep(4000);
  // Pip tells how the guess did only after the plants are revealed; listen to him, then look at each plant
  needs.resultAfterReveal = await page.waitForFunction(() => window.__said.some(h => h.includes('One week later')) && !Listen.on, null, { timeout: 15000 }).then(() => true, () => false);
  for (const pt of ng.pots) await tap(...pt);
  needs.allSeen = (await nstate()).seen.every(Boolean);
  needs.fairLine = await page.waitForFunction(() => window.__said.some(h => h.includes('Those were fair tests')), null, { timeout: 30000 }).then(() => true, () => false);
  needs.inOrder = await page.evaluate(() => { const i = window.__said.findIndex(h => h.includes('One week later')), j = window.__said.findIndex(h => h.includes('hardly grew')); return i >= 0 && i < j; });
  report.needs = { ...needs, stars: await stars('needs.') };

  // ---------- Grow a Bean (with narration on, to catch interruptions) ----------
  await tab('grow'); await setVoiceAuto(true); await page.evaluate(() => { Loop.speed = 3; window.__cutoffs = []; window.__timeline = []; Store.data.waitForPip = true; });
  const t0 = Date.now(); let lastStage = '';
  const stagesSeen = [];
  while (Date.now() - t0 < 240000) {
    await tap(120, 200); await sleep(700); await tap(690, 85); await sleep(900);
    const st = await page.evaluate(() => document.querySelector('.cycle').innerText.split('›').filter((_, i) => document.querySelectorAll('.cycle span')[i]?.classList.contains('on')).pop());
    if (st !== lastStage) { stagesSeen.push(st); lastStage = st; }
    const done = await page.evaluate(() => window.__said.some(h => h.includes('life cycle</b> can start')) && !Voice.speaking);
    if (done) break;
  }
  const pacing = await page.evaluate(() => {
    const facts = window.__timeline.filter(e => /<b>(Germination|Sprout|Seedling|Adult plant|Flowers|Fruit and seeds)!<\/b>|life cycle<\/b> can start/.test(e.html));
    return { cutoffs: window.__timeline.filter(e => e.speaking).map(e => plainText(e.html).slice(0, 50)), factGaps: facts.map(e => Math.round((e.t - e.endT) * 10) / 10) };
  });
  await page.evaluate(() => { Loop.speed = 1; Store.data.waitForPip = false; });
  // reminders: a sprouted plant with dry soil, left alone for 26 s. Pip should ask for water once, not over and over
  await page.click('text=Plant a new seed'); await sleep(500);
  await page.evaluate(() => { const s = App.inst.state(); Object.assign(s, { g: 2.5, stage: 2, water: 0, sunM: 100, told: {} }); });
  const r0 = await page.evaluate(() => window.__said.filter(h => h.includes('thirsty')).length);
  await sleep(26000);
  const thirstyLines = (await page.evaluate(() => window.__said.filter(h => h.includes('thirsty')).length)) - r0;
  report.grow = { stagesInOrder: stagesSeen, final: await stars('grow.'), thirstyReminders: thirstyLines, seconds: Math.round((Date.now() - t0) / 1000), linesCutOff: pacing.cutoffs, gapsBeforeStageFacts: pacing.factGaps };
  await setVoiceAuto(false);

  // ---------- Seed Travel ----------
  await tab('travel'); await sleep(500);
  await page.evaluate(() => { Store.data.waitForPip = true; }); await sleep(6500); // let the intro finish
  const count = () => page.evaluate(() => +document.querySelector('#starCount').textContent);
  const c1 = await count(); await tap(200, 140); await sleep(300);
  const during = await count(); await tap(600, 140); await sleep(300);
  const animalHeld = !(await page.evaluate(() => !!Store.data.stars['travel.animal']));
  const tl = Date.now(); while (await page.evaluate(() => Listen.on) && Date.now() - tl < 15000) await sleep(250);
  await sleep(1300); const after = await count();
  await tap(600, 140); await sleep(300);
  report.travelListen = { before: c1, during, after, animalHeld, animalAfter: await page.evaluate(() => !!Store.data.stars['travel.animal']) };
  await page.evaluate(() => { Store.data.waitForPip = false; stopListening(); });
  for (const [x, y] of [[200, 420], [600, 420]]) await tap(x, y);
  await sleep(6000); report.travel = await stars('travel.');

  // ---------- Plant Quiz: two rounds ----------
  await tab('quiz');
  // rounds of 8 until every question has earned its star (the first round answers two wrong on purpose)
  for (let round = 0; round < 4; round++) {
    if (round && (await stars('quiz.')).length === (await page.evaluate(() => QUIZ.length))) break;
    if (round) { await page.click('.q-end .btn'); await sleep(300); }
    for (let q = 0; q < 8; q++) {
      const text = await page.textContent('.q-text');
      const answer = await page.evaluate(t => QUIZ.find(x => x.q === t).a[0], text);
      if (round === 0 && q < 2) { const wrong = await page.$$('.choice'); for (const w of wrong) if ((await w.textContent()) !== answer) { await w.click(); break; } await sleep(200); }
      await page.click(`.choice:text-is("${answer}")`); await sleep(300);
      await page.click('.q-foot .btn'); await sleep(300);
    }
  }
  report.totals = await page.evaluate(() => ({ topics: TOPICS.length, plantStars: TOPICS[0].activities.flatMap(a => a.stars).length, stars: TOPICS.flatMap(t => t.activities.flatMap(a => a.stars)).length, activities: TOPICS.flatMap(t => t.activities).length, badges: TOPICS.reduce((n, t) => n + t.activities.length + 1, 0), quiz: QUIZ.length }));
  report.quiz = (await stars('quiz.')).length + ' of ' + report.totals.quiz;

  {   // the weather topic, in its own block so its names don't clash with the plant activities'
  // ---------- Weather & Water: The Water Cycle ----------
  await sleep(1300); await closeToasts(); await page.evaluate(() => go('#/weather/weather.cycle')); await sleep(900);
  const wst = () => page.evaluate(() => { const s = App.inst.state(); return { puff: s.puff && { x: s.puff.x, y: s.puff.y }, drops: s.drops, cloudX: s.cloudX, flow: !!s.flow, rainT: s.rainT }; });
  const wgeo = await page.evaluate(() => App.inst.geo);
  const wcycle = { theme: await page.evaluate(() => ({ crumb: document.querySelector('#crumbTopic').textContent, bold: getComputedStyle(document.documentElement).getPropertyValue('--bold').trim(), costume: App.topic.pip })) };
  // the badge shelf shows how to earn each badge, and tapping a locked one has Pip read the clue
  wcycle.shelf = await page.evaluate(() => ({ cards: document.querySelectorAll('#shelf .badge').length, clue: (document.querySelector('#shelf .badge.locked small') || {}).textContent || '' }));
  await page.click('#shelf .badge.locked'); await sleep(250);
  wcycle.shelf.said = await page.evaluate(() => plainText(App.current)); await page.evaluate(() => stopListening());
  const makePuff = async () => {   // tap the sun, then drag the vapor up into the cold air
    await tap(...wgeo.sun); await sleep(400); const p = (await wst()).puff; if (!p) return false;
    await drag([[p.x, p.y], [p.x + 40, 200], [p.x + 60, 110]], 6); await sleep(900); return true;
  };
  await makePuff();
  wcycle.evapCondense = (await stars('weather.cycle.')).join();
  await tap(...wgeo.sun); await sleep(300); const onePuff = (await wst()).puff;
  await tap(...wgeo.sun); await sleep(300);
  wcycle.onePuffAtATime = !!onePuff && (await wst()).puff && (await wst()).drops === 1;
  { const p = (await wst()).puff; await drag([[p.x, p.y], [p.x + 60, 110]], 6); await sleep(900); }
  await tap((await wst()).cloudX, wgeo.cy); await sleep(300);
  wcycle.notYet = (await page.evaluate(() => App.current)).includes('more water') && !(await stars('weather.cycle.')).includes('weather.cycle.precip');
  await makePuff();
  wcycle.full = (await wst()).drops === 3 && (await page.evaluate(() => App.current)).includes('full and heavy');
  await tap(...wgeo.sun); await sleep(300); wcycle.noPuffWhenFull = !(await wst()).puff;
  await tap((await wst()).cloudX, wgeo.cy); await sleep(500);
  wcycle.rained = (await stars('weather.cycle.')).includes('weather.cycle.precip') && (await wst()).flow;
  await sleep(4500);
  wcycle.collected = (await stars('weather.cycle.')).includes('weather.cycle.collect') && !(await wst()).flow;
  for (let i = 0; i < 3; i++) await makePuff();
  { const x = (await wst()).cloudX; await drag([[x, wgeo.cy], [x + 120, wgeo.cy], [680, wgeo.cy]], 8); await sleep(300); await tap(680, wgeo.cy); await sleep(500); }
  wcycle.snow = (await stars('weather.cycle.')).includes('weather.cycle.snow');
  await sleep(5000);
  wcycle.wrapUp = await page.waitForFunction(() => window.__said.some(h => h.includes('Around and around it goes')), null, { timeout: 45000 }).then(() => true, () => false);
  wcycle.stars = await stars('weather.cycle.');
  report.wcycle = wcycle;

  // ---------- Weather & Water: Terrarium ----------
  await tab('weather.jar');
  const jg = await page.evaluate(() => App.inst.geo), jst = () => page.evaluate(() => { const s = App.inst.state(); return { step: s.step, day: s.day, fog: s.fog, bigDrops: s.bigDrops }; });
  const jar = {}, intoJar = [jg.mid, 300];
  await drag([jg.home.soil, [300, 300], intoJar], 6);
  jar.orderKept = (await jst()).step === 0 && (await page.evaluate(() => App.current)).includes('First, the rocks');
  for (const k of ['gravel', 'soil', 'plant']) await drag([jg.home[k], [300, 300], intoJar], 6);
  jar.layers = (await jst()).step === 3 && (await stars('weather.jar.')).includes('weather.jar.layers');
  await tap(...jg.sun); jar.sunWaits = (await jst()).day === 0;
  await drag([jg.home.water, [600, 250], intoJar], 6); await sleep(1800);
  await drag([jg.home.lid, [600, 250], intoJar], 6);
  jar.closed = (await jst()).step === 5 && (await stars('weather.jar.')).includes('weather.jar.closed');
  await tap(...jg.sun); await sleep(2800);
  jar.fog = (await jst()).fog === 1;
  await tap(jg.jar.x + 22, jg.jar.y + 110); await sleep(300);
  const jleaf = (await page.evaluate(() => App.inst.geo.leaves()))[0]; await tap(...jleaf);
  await tap(...jg.sun); await sleep(2800);
  jar.bigDrops = (await jst()).bigDrops === 3;
  await tap(jg.drops[0][0], jg.drops[0][1] + 10); await sleep(1300);
  jar.stars = await stars('weather.jar.');
  jar.wrapUp = await page.waitForFunction(() => window.__said.some(h => h.includes('tiny water cycle')), null, { timeout: 20000 }).then(() => true, () => false);
  report.jar = jar;

  // ---------- Weather & Water: Cloud Maker ----------
  await tab('weather.clouds');
  const cg = await page.evaluate(() => App.inst.geo), cst = () => page.evaluate(() => { const s = App.inst.state(); return { v: s.v, x: s.x, y: s.y, temp: s.temp, storm: !!s.storm }; });
  const clouds = {};
  await tap(300, cg.sea + 50); await sleep(2200);
  clouds.cumulus = (await stars('weather.clouds.')).includes('weather.clouds.cumulus');
  { const c = await cst(); await drag([[c.x, c.y], [c.x, 180], [c.x, 130]], 6); await sleep(1500); }
  { const c = await cst(); await drag([[c.x, c.y], [c.x, 300], [c.x, 400]], 6); await sleep(1500); }
  { const c = await cst(); await drag([[c.x, c.y], [c.x, 260]], 6); await sleep(300); }
  clouds.highLow = (await stars('weather.clouds.')).filter(k => /cirrus|stratus/.test(k)).length === 2;
  for (let i = 0; i < 5; i++) { await tap(200 + i * 60, cg.sea + 50); }
  await sleep(2600);
  clouds.storm = (await cst()).storm && (await stars('weather.clouds.')).includes('weather.clouds.storm');
  { const c = await cst(), y = cg.th.bot - c.temp * (cg.th.bot - cg.th.top); await drag([[cg.th.x, y], [cg.th.x, cg.th.bot - 10]], 6); await sleep(600); }
  clouds.stars = await stars('weather.clouds.');
  // a tap on a storm cloud looks inside (what makes lightning), and Pip points to Electricity & Magnets
  { const said = w => page.waitForFunction(w => window.__said.some(h => h.includes(w)), w, { timeout: 40000 }).then(() => true, () => false), pk = () => page.evaluate(() => !!App.inst.state().peek);
    await page.evaluate(() => { const s = App.inst.state(); Object.assign(s, { v: 6, x: 400, y: 260, temp: .8, storm: { t0: Loop.t }, peek: null }); App.sayQ.length = 0; s.told.tease = false; }); await sleep(900); await closeToasts();
    clouds.shut = !(await pk()); await tap(400, 240); await sleep(300); clouds.peek = await pk(); await sleep(1500);
    const c0 = await cst(); clouds.still = c0.x === 400 && c0.y === 260; clouds.lightning = await said('giant spark'); clouds.safe = await said('go indoors'); clouds.tease = await said('on the map!') && await page.evaluate(() => Home.tease === true);
    clouds.mapZap = await page.evaluate(async () => { go('#/'); await new Promise(r => setTimeout(r, 500)); return Home.stormy; }); await page.evaluate(() => go('#/weather/weather.clouds')); await sleep(500); }
  report.clouds = clouds;

  // ---------- Weather & Water: Cloud Names ----------
  await tab('weather.names');
  const ng2 = await page.evaluate(() => App.inst.geo), nkind = () => page.evaluate(() => App.inst.state().kind);
  const names = { made: [] };
  await tap(...ng2.bands.high); names.shapeFirst = (await page.evaluate(() => plainText(App.current))).includes('First, tap a shape') && !(await nkind());
  await tap(...ng2.shapes.puffy); await tap(...ng2.bands.low); names.made.push(await nkind());
  await tap(...ng2.shapes.layer); names.made.push(await nkind());
  await tap(...ng2.shapes.wispy); names.wispLow = !names.made.includes(await nkind()) || (await page.evaluate(() => App.current)).includes('way up high');
  await tap(...ng2.bands.high); names.made.push(await nkind());
  await tap(...ng2.shapes.puffy); names.made.push(await nkind());
  await tap(...ng2.shapes.layer); names.made.push(await nkind());
  await tap(...ng2.bands.middle); names.made.push(await nkind());
  await tap(...ng2.shapes.puffy); names.made.push(await nkind());
  await tap(...ng2.rain); names.rainMiddle = (await page.evaluate(() => App.current)).includes('Rain clouds hang low');
  await tap(...ng2.bands.low); names.made.push(await nkind());
  await tap(...ng2.shapes.layer); names.made.push(await nkind());
  // the jet: wait until it's on screen, then tap it
  for (let i = 0; i < 40; i++) { const [px] = await page.evaluate(() => App.inst.geo.plane()); if (px > 120 && px < 640) break; await sleep(250); }
  { const p = await page.evaluate(() => App.inst.geo.plane()); await page.mouse.click(...await at(p[0] + 6, p[1])); await sleep(300); }
  names.stars = await stars('weather.names.');
  report.names = names;

  // ---------- Weather & Water: Cloud in a Bottle ----------
  await tab('weather.bottle');
  const bg = await page.evaluate(() => App.inst.geo), bst = () => page.evaluate(() => { const s = App.inst.state(); return { water: s.water, capped: s.capped, smoke: s.smoke, fog: s.fog }; });
  const bottle = {};
  const squeeze = async () => { await page.mouse.move(...await at(...bg.bottle)); await page.mouse.down(); await sleep(700); await page.mouse.up(); await sleep(900); };
  await tap(...bg.bottle); bottle.waterFirst = (await page.evaluate(() => App.current)).includes('First, add the warm water');
  await drag([bg.home.cup, [300, 250], bg.mouth], 6); await sleep(1700);
  await drag([bg.home.cap, [560, 250], bg.mouth], 6);
  bottle.ready = (await bst()).water === 1 && (await bst()).capped;
  await tap(...bg.matches); bottle.plainFirst = !(await bst()).smoke && (await page.evaluate(() => App.current)).includes('without smoke');
  await squeeze(); bottle.noSpecks = (await bst()).fog < .3 && (await stars('weather.bottle.')).includes('weather.bottle.specks');
  await tap(...bg.matches); await sleep(2900);
  await squeeze(); bottle.cloud = (await bst()).fog > .8;
  await page.mouse.move(...await at(...bg.bottle)); await page.mouse.down(); await sleep(900); bottle.vanish = (await bst()).fog < .3; await page.mouse.up(); await sleep(900);
  bottle.back = (await bst()).fog > .8;
  bottle.stars = await stars('weather.bottle.');
  report.bottle = bottle;

  // ---------- Weather & Water: Weather Station ----------
  await tab('weather.station');
  const sg = await page.evaluate(() => App.inst.geo), T = sg.tools;
  const station = {};
  await tap(...T.thermo); station.hintFirst = (await page.evaluate(() => App.current)).includes('Drag the sun') && !(await stars('weather.station.')).length;
  await drag([await page.evaluate(() => App.inst.geo.sun()), [180, 160], [210, 78]], 8); await sleep(3200);
  await tap(...T.thermo);
  await drag([[260, 150], [420, 150], [620, 150]], 6); await sleep(300);
  await tap(...T.vane); await tap(...T.anemo);
  await drag([[720, 104], [600, 104], [510, 104]], 8); await sleep(2500);
  await tap(...T.baro); await tap(560, 104); await sleep(2500); await tap(...T.gauge);
  station.stars = await stars('weather.station.');
  report.station = station;

  // ---------- Weather & Water: Weather Quiz ----------
  await tab('weather.quiz');
  for (let round = 0; round < 6; round++) {
    if (round && (await stars('weather.quiz.')).length === (await page.evaluate(() => WQUIZ.length))) break;
    if (round) { await page.click('.q-end .btn'); await sleep(300); }
    for (let q = 0; q < 8; q++) {
      const text = await page.textContent('.q-text');
      const answer = await page.evaluate(t => WQUIZ.find(x => x.q === t).a[0], text);
      if (round === 0 && q === 0) { const wrong = await page.$$('.choice'); for (const w of wrong) if ((await w.textContent()) !== answer) { await w.click(); break; } await sleep(200); }
      await page.click(`.choice:text-is("${answer}")`); await sleep(300);
      await page.click('.q-foot .btn'); await sleep(300);
    }
  }
  report.wquiz = (await stars('weather.quiz.')).length + ' of ' + (await page.evaluate(() => WQUIZ.length));
  }
  {   // the electricity topic, in its own block for the same reason
  const pst = f => page.evaluate(`(() => { const s = App.inst.state(); return ${f}; })()`), geo = () => page.evaluate(() => App.inst.geo), current = () => page.evaluate(() => plainText(App.current));
  const press = async p => { await closeToasts(); await page.mouse.move(...await at(...p)); await page.mouse.down(); }, lift = async () => { await page.mouse.up(); await sleep(250); };
  const until = (f, ms = 20000) => page.waitForFunction(`(() => { const s = App.inst.state(); return ${f}; })()`, null, { timeout: ms }).then(() => true, () => false);
  // ---------- Electricity & Magnets: Build a Dynamo ----------
  await sleep(1300); await closeToasts(); await page.evaluate(() => go('#/power/power.dynamo')); await page.evaluate(() => scrollTo(0, 0)); await sleep(900);   // the quiz left the page scrolled down
  const yg = await geo(), dynamo = { teaseOver: await page.evaluate(() => Home.tease === false), theme: await page.evaluate(() => ({ crumb: document.querySelector('#crumbTopic').textContent, bold: getComputedStyle(document.documentElement).getPropertyValue('--bold').trim(), costume: App.topic.pip })) };
  await tap(...yg.mags[0]); await press(yg.hold); await sleep(2000); dynamo.noMagnet = (await pst('s.v > 5 && s.b === 0')) && !(await stars('power.dynamo.')).length; await lift();
  await until('s.v === 0'); await tap(...yg.mags[1]);
  { const [cx, cy] = yg.crank, pt = i => [cx + Math.cos(i * .5) * 60, cy + Math.sin(i * .5) * 60]; await press(pt(0)); for (let i = 1; i < 60; i++) { await page.mouse.move(...await at(...pt(i))); await sleep(16); } await lift(); }   // cranked round and round by hand
  dynamo.crank = (await stars('power.dynamo.')).includes('power.dynamo.spin');
  dynamo.stops = await until('s.v === 0 && s.b === 0') && (await sleep(200), await stars('power.dynamo.')).includes('power.dynamo.still');
  const topGlow = async () => { await press(yg.hold); await sleep(3200); const b = await pst('s.b'); await lift(); return b; };
  dynamo.glow = [await topGlow()]; dynamo.owlHides = !(await pst('!!s.seen.owl'));
  await tap(...yg.loops[2]); dynamo.glow.push(await topGlow()); await tap(...yg.mags[2]); dynamo.glow.push(await topGlow());
  await sleep(300); dynamo.stars = await stars('power.dynamo.'); report.dynamo = dynamo;

  // ---------- Electricity & Magnets: Inside the Wire ----------
  await tab('power.wire'); const wg = await page.evaluate(() => ({ hold: App.inst.geo.hold, pills: App.inst.geo.pills, coil: App.inst.geo.coil })), wireT = { flow: [], push: [] };
  { const m = await page.evaluate(() => App.inst.geo.magnet()), pts = []; for (let i = 0; i <= 12; i++) pts.push([m[0] + (wg.coil[0] - m[0]) * i / 12, m[1]]); await drag([...pts, ...pts.slice().reverse()], 2); }   // in and out by hand
  wireT.byHand = await stars('power.wire.'); await until('s.still > 1.4'); await sleep(200); wireT.still = (await stars('power.wire.')).includes('power.wire.still');
  for (const pill of wg.pills) { await tap(...pill); const q0 = await pst('s.q'); let far = 0, top = 0; await press(wg.hold); for (let i = 0; i < 30; i++) { await sleep(90); const [q, p] = await pst('[s.q, s.peak]'); far = Math.max(far, Math.abs(q - q0)); top = Math.max(top, p); } await lift(); wireT.flow.push(far); wireT.push.push(top); }
  wireT.stars = await stars('power.wire.'); report.wire = wireT;

  // with listen first on (the default), a hold button pressed while Pip talks waits, then starts by itself if it's still held
  await page.evaluate(() => { Store.data.waitForPip = true; }); await setVoiceAuto(true); report.holds = {};
  for (const id of ['power.dynamo', 'power.wire', 'power.acdc', 'power.store']) {
    await sleep(300); await closeToasts(); await page.evaluate(() => go('#/power/power.quiz')); await sleep(400); await page.evaluate(i => go('#/power/' + i), id);
    await page.waitForFunction(() => Listen.on && Voice.speaking, null, { timeout: 10000 }).catch(() => {}); await sleep(300);
    const hg = await geo(), cuts = await page.evaluate(() => window.__cutoffs.length), r = {}, moved = () => pst('Math.abs(s.v || s.w || s.sp || s.moving * 9) > 1');
    await press(hg.hold); await sleep(200); await lift(); await press(hg.hold); await sleep(700); r.waits = !(await moved()) && (await page.evaluate(() => Listen.on));
    await page.waitForFunction(() => !Listen.on, null, { timeout: 30000 }).catch(() => {}); await sleep(900); r.starts = await moved(); await lift(); r.stops = await pst('!s.hold');
    r.cutoffs = (await page.evaluate(() => window.__cutoffs.length)) - cuts; report.holds[id] = r;
  }
  await page.evaluate(() => { Store.data.waitForPip = false; stopListening(); }); await setVoiceAuto(false);

  // a 120 Hz screen gives twice as many, half as long frames: a held button must still get the wheel going from a stop
  report.fast = {}; {
    const fp = await browser.newPage({ viewport: { width: 1000, height: 1400 } });
    await fp.addInitScript(n => { const raf = window.requestAnimationFrame.bind(window); let q = [], last = 0; const run = now => { const step = Math.min(50, last ? now - last : 16) / n; last = now; for (let i = n - 1; i >= 0; i--) { const r = q; q = []; for (const f of r) f(now - i * step); } raf(run); }; raf(run); window.requestAnimationFrame = f => q.push(f); }, 4);
    await fp.goto(URL); await sleep(1000); await fp.mouse.click(5, 5); await fp.evaluate(() => { Store.data.waitForPip = false; });
    for (const id of ['power.dynamo', 'power.wire', 'power.acdc', 'power.store']) {
      await fp.evaluate(i => go('#/power/' + i), id); await sleep(1000); await fp.evaluate(() => scrollTo(0, 0)); const r = await (await fp.$('#stage canvas')).boundingBox(), h = await fp.evaluate(() => App.inst.geo.hold);
      await fp.mouse.move(r.x + h[0] / 800 * r.width, r.y + h[1] / 560 * r.height); await fp.mouse.down(); await sleep(1500); report.fast[id] = await fp.evaluate(() => { const s = App.inst.state(); return s.hold && (s.v || s.w || s.sp || s.moving * 9) > 1; }); await fp.mouse.up();
    }
    await fp.close();
  }

  // ---------- Electricity & Magnets: AC and DC ----------
  await tab('power.acdc'); const ag = await geo(), acdc = {};
  await press(ag.hold); acdc.full = await until('s.lv >= 1', 30000); await lift(); await tap(...ag.box); await tap(...ag.pill);
  await press(ag.hold); await until('s.turnOut > 11'); acdc.noCharge = await pst('!s.rec && s.lv <= .11'); await lift(); await sleep(300);
  acdc.stars = await stars('power.acdc.'); report.acdc = acdc;

  // ---------- Electricity & Magnets: Save It for Later ----------
  await tab('power.store'); const vg = await geo(), store = {};
  await press(vg.hold); store.full = await until('s.bat >= 1'); await lift(); await sleep(500); await tap(...vg.lamp); await sleep(2500);
  store.lasts = await pst('s.lamp && s.bat > .5 && s.sp === 0'); await tap(...vg.cap); const c0t = Date.now(); await press(vg.hold); await until('s.cap >= 1'); store.quick = Date.now() - c0t < 3000; await lift();
  await tap(...vg.sw); store.empties = await pst('s.cap === 0 && !s.lamp'); await until('s.ask'); await tap(...vg.cap); store.hint = (await current()).includes('Hint') && !(await stars('power.store.')).includes('power.store.longer');
  await tap(...vg.bat); store.stars = await stars('power.store.'); report.store = store;

  // ---------- Electricity & Magnets: Make a Magnet ----------
  await tab('power.magnet'); const mg = await geo(), magnet = {}, clips = () => pst('s.clips.filter(q => q.up > .9).length');
  await tap(...mg.sw); magnet.needsWire = (await pst('!s.on')) && !(await stars('power.magnet.')).length;
  await tap(...mg.nail); await tap(...mg.sw); await sleep(900); magnet.few = await clips(); await tap(...mg.nail); magnet.offFirst = await pst('s.lvl === 1');
  await tap(...mg.sw); await sleep(900); magnet.dropped = (await clips()) === 0; await tap(...mg.nail); await tap(...mg.nail); await tap(...mg.sw); await sleep(900); magnet.many = await clips();
  await tap(...mg.compass); magnet.stars = await stars('power.magnet.'); report.magnet = magnet;

  // ---------- Electricity & Magnets: Circuit Builder ----------
  await tab('power.circuit'); const ig = await geo(), circuit = { lights: {} };
  await tap(...ig.sw); await sleep(400); circuit.gapDark = await pst('s.sw && s.b === 0'); await drag([ig.items.wire, ig.gap]); await sleep(500); circuit.wireLights = await pst('s.b > .9');
  await tap(...ig.sw); await sleep(700); circuit.switchOff = await pst('s.b < .05'); await tap(...ig.sw);
  for (const k of ['coin', 'eraser', 'foil', 'stick']) { await drag([ig.items[k], ig.gap]); await sleep(700); circuit.lights[k] = await pst('s.b > .9'); }
  circuit.stars = await stars('power.circuit.'); report.circuit = circuit;

  // ---------- Electricity & Magnets: What Does the Spinning? ----------
  await tab('power.spin'); for (const p of [[150, 150], [560, 150], [200, 420], [620, 420]]) await tap(...p);
  report.spin = { stars: await stars('power.spin.') };

  // ---------- Electricity & Magnets: Electricity Quiz ----------
  await tab('power.quiz');
  for (let round = 0; round < 6; round++) {
    if (round && (await stars('power.quiz.')).length === (await page.evaluate(() => PQUIZ.length))) break;
    if (round) { await page.click('.q-end .btn'); await sleep(300); }
    for (let q = 0; q < 8; q++) { const text = await page.textContent('.q-text'), answer = await page.evaluate(t => PQUIZ.find(x => x.q === t).a[0], text); await page.click(`.choice:text-is("${answer}")`); await sleep(300); await page.click('.q-foot .btn'); await sleep(300); }
  }
  report.pquiz = (await stars('power.quiz.')).length + ' of ' + (await page.evaluate(() => PQUIZ.length));
  }
  await sleep(8000); // let badge pop-ups finish
  await closeToasts(); await sleep(1500); await closeToasts();
  report.weatherBadges = await page.evaluate(() => Object.keys(Store.data.badges).filter(k => k.startsWith('weather.')).sort());
  report.powerBadges = await page.evaluate(() => Object.keys(Store.data.badges).filter(k => k.startsWith('power.')).sort());

  // ---------- Routing: every place has its own link (fresh sessions, so the main run's recorders stay clean) ----------
  const extraSaid = []; // lines said in the fresh sessions, checked for recordings with the rest
  const fresh = async (init, { hash = '', viewport = { width: 1100, height: 1300 }, reducedMotion = 'no-preference' } = {}) => {
    const ctx = await browser.newContext({ viewport, reducedMotion });
    if (init) await ctx.addInitScript(init);
    const p = await ctx.newPage();
    p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); if (m.type() === 'warning' && m.text().includes('No recording')) warnings.push(m.text()); });
    await p.goto(URL + hash); await sleep(900);
    // record what Pip says (the opening line was said before this ran) and whether a line starts while he's still talking
    await p.evaluate(() => {
      window.__said = [App.current]; window.__talkover = []; window.__clips = 0; const o = window.say;
      window.say = (h, op) => { const speaking = Voice.speaking; const r = o(h, op); if (r === true) { window.__said.push(h); if (speaking) window.__talkover.push(plainText(h).slice(0, 50)); } return r; };
      const play = Voice.play.bind(Voice); Voice.play = (a, my) => { if (my === Voice.token) window.__clips++; return play(a, my); };
    });
    return { ctx, p };
  };
  const done = async (ctx, p) => { extraSaid.push(...await p.evaluate(() => window.__said || [App.current])); await ctx.close(); }; // a reload drops the recorder
  const quiet = p => p.waitForFunction(() => !Voice.speaking && !App.sayQ.length && Loop.t - (Voice.endT || -99) > .3, null, { timeout: 30000 }).then(() => true, () => false);
  const routing = {};
  {
    const { ctx, p } = await fresh();
    routing.start = await p.evaluate(() => location.hash);
    await p.click('.lot[data-topic="plants"]'); await p.waitForFunction(() => location.hash.startsWith('#/plants/'), null, { timeout: 4000 }).catch(() => {});
    routing.entered = await p.evaluate(() => location.hash);
    await p.click('.tab[data-id="seed"]'); await sleep(500);
    routing.tabHash = await p.evaluate(() => location.hash);
    await p.click('.tab[data-id="flower"]'); await sleep(500);
    await p.goBack(); await sleep(700);
    routing.back = await p.evaluate(() => ({ hash: location.hash, act: App.act.id, tab: document.querySelector('.tab[aria-selected="true"]').dataset.id }));
    await p.evaluate(() => { location.hash = '#/plants/grow'; }); await sleep(500); await p.reload(); await sleep(900);
    routing.refresh = await p.evaluate(() => App.act.id);
    await p.evaluate(() => { location.hash = '#/nowhere/at-all'; }); await sleep(700);
    routing.unknown = await p.evaluate(() => ({ hash: location.hash, view: App.view }));
    routing.saved = await p.evaluate(() => JSON.parse(localStorage.getItem('wonderlab.v1')).last);
    routing.ids = await p.evaluate(() => checkIds());
    await done(ctx, p);
  }
  {
    // saves from before routing stored just the activity id
    const { ctx, p } = await fresh(() => { if (!localStorage.getItem('wonderlab.v1')) localStorage.setItem('wonderlab.v1', JSON.stringify({ last: 'flower', stars: {}, badges: {} })); });
    await p.click('#keepGoing'); await sleep(900);
    routing.oldSave = await p.evaluate(() => ({ hash: location.hash, act: App.act && App.act.id }));
    await done(ctx, p);
  }
  report.routing = routing;

  // ---------- Home: the Lab campus map ----------
  const home = {};
  {
    // a first visit on a wide screen, voice on
    const { ctx, p } = await fresh();
    home.first = await p.evaluate(() => ({
      hash: location.hash, view: App.view, atHome: document.documentElement.classList.contains('at-home'),
      hidden: ['#tabs', '#stage', '.below', '#badgeCard'].every(s => getComputedStyle(document.querySelector(s)).display === 'none'),
      lots: [...document.querySelectorAll('.lot')].map(l => ({ topic: l.dataset.topic || null, text: l.textContent.trim(), h: l.getBoundingClientRect().height })),
      keepGoing: !document.querySelector('#keepGoing').hidden, line: plainText(App.current), total: +document.querySelector('#starTotal').textContent,
      wide: Home.cv.width > Home.cv.height }));
    // pacing: the first tap reads the greeting, and it plays to the end with nothing talking over it
    const c0 = await p.evaluate(() => window.__clips);
    const lawn = await (await p.$('#campusCanvas')).boundingBox();
    await p.mouse.click(lawn.x + 20, lawn.y + lawn.height - 20);
    await p.waitForFunction(() => Voice.speaking, null, { timeout: 8000 }).catch(() => {});
    home.greetingDone = await quiet(p);
    home.greeting = await p.evaluate(c0 => ({ clips: window.__clips - c0, pieces: Voice.pieces(App.current).length, holds: Listen.on }), c0);
    // tapping a building: little Pip walks there, then the topic opens and its intro starts promptly
    const t0 = Date.now(); await p.click('.lot[data-topic="plants"]');
    home.walked = await p.evaluate(() => !!Home.walk);
    await p.waitForFunction(() => location.hash === '#/plants/parts', null, { timeout: 4000 }).catch(() => {});
    await p.waitForFunction(() => Voice.speaking && App.current.includes('special jobs'), null, { timeout: 4000 }).catch(() => {});
    home.introAfter = (Date.now() - t0) / 1000;
    home.inTopic = await p.evaluate(() => ({ hash: location.hash, view: App.view, crumbs: getComputedStyle(document.querySelector('#crumbs')).display !== 'none', crumb: document.querySelector('#crumbTopic').textContent, tabs: getComputedStyle(document.querySelector('#tabs')).display !== 'none' }));
    await quiet(p);
    // back to the map: Pip asks where next, once; Keep going offers the activity just left
    await p.goBack(); await sleep(600);
    home.back = await p.evaluate(() => ({ hash: location.hash, view: App.view, line: plainText(App.current), keep: document.querySelector('#keepGoing').textContent }));
    await quiet(p);
    await p.click('#keepGoing'); await sleep(700);
    home.keepGoing = await p.evaluate(() => location.hash);
    await quiet(p);
    await p.click('#homeLink'); await sleep(700);
    home.logo = await p.evaluate(() => App.view);
    await quiet(p);
    await p.click('.lot.soon'); await sleep(300);
    home.soon = await p.evaluate(() => plainText(App.current));
    await quiet(p);
    await p.click('#settingsBtn'); await sleep(400);
    home.settings = await p.evaluate(() => ({ open: document.querySelector('#settings').open, rows: document.querySelectorAll('#progressList li').length }));
    await p.keyboard.press('Escape'); await sleep(300);
    home.talkover = await p.evaluate(() => window.__talkover);
    home.nextLines = await p.evaluate(() => window.__said.filter(h => h === HOME_NEXT).length);
    await done(ctx, p);
  }
  {
    // a returning visitor
    const { ctx, p } = await fresh(() => { if (!localStorage.getItem('wonderlab.v1')) localStorage.setItem('wonderlab.v1', JSON.stringify({ last: { topic: 'plants', activity: 'grow' }, stars: { 'parts.roots': 1 }, badges: {} })); });
    home.returning = await p.evaluate(() => ({ line: plainText(App.current), keep: document.querySelector('#keepGoing').textContent, pill: document.querySelector('.lot[data-topic="plants"]').textContent, pipAtDoor: Home.pipIdx === Home.doors[0] }));
    await done(ctx, p);
  }
  {
    // a phone: the map turns into one winding column, nothing scrolls sideways, and the buildings still work
    const { ctx, p } = await fresh(null, { viewport: { width: 390, height: 844 } });
    home.phone = await p.evaluate(() => ({ tall: Home.cv.clientHeight > Home.cv.clientWidth, cols: Home.cols, sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth, minLot: Math.min(...[...document.querySelectorAll('.lot')].map(l => l.getBoundingClientRect().height)) }));
    await p.click('.lot[data-topic="plants"]'); await p.waitForFunction(() => location.hash.startsWith('#/plants/'), null, { timeout: 4000 }).catch(() => {});
    home.phone.entered = await p.evaluate(() => location.hash);
    await done(ctx, p);
  }
  {
    // reduced motion: no walk, the topic opens at once
    const { ctx, p } = await fresh(null, { reducedMotion: 'reduce' });
    await p.click('.lot[data-topic="plants"]'); await sleep(150);
    home.rm = await p.evaluate(() => ({ hash: location.hash, walking: !!Home.walk }));
    await done(ctx, p);
  }
  {
    // the grounds: things to poke, little Pip strolls the trail, and tapping him gets a fact from an activity you've played
    const { ctx, p } = await fresh(null, { viewport: { width: 1100, height: 1400 } });
    const spot = () => p.evaluate(() => {
      const r = Home.cv.getBoundingClientRect(), L = Home.L, c = (x, y) => [r.left + x / L.w * r.width, r.top + y / L.h * r.height], f = frogAt(Loop.t + 1);
      const mid = Math.round((Home.doors[0] + Home.doors[1]) / 2), s = Home.samples[mid];
      return { tree: c(L.trees[0].x, L.trees[0].cy), frog: c(f.x, f.y), water: c(L.pond.x + L.pond.rx * .5, L.pond.y + L.pond.ry * .45), flowers: L.flowers.map(q => c(q.x, q.y)),
        rock: c(L.rock.x, L.rock.y), bug: c(L.rock.x, L.rock.y + 4), trail: c(s.x, s.y), mid };
    });
    const grounds = {};
    await p.evaluate(() => { Sky.clouds = []; Sky.autoT = null; });            // no cloud drifting over a tap
    await p.click('#pipBtn'); await sleep(300);
    grounds.tickle = await p.evaluate(() => App.current === PIP_TICKLE);
    await quiet(p);
    await p.evaluate(() => { Store.data.stars['parts.roots'] = 1; });
    await p.click('#pipBtn'); await sleep(300);
    grounds.fact = await p.evaluate(() => A_parts.facts.includes(App.current));
    await quiet(p);
    let g = await spot();
    for (let i = 0; i < 3; i++) { await p.mouse.click(...g.tree); await sleep(150); }
    grounds.tree = await p.evaluate(() => ({ shook: Grounds.shake[0] != null, leaves: Grounds.leaves.length, birds: Grounds.birds.length }));
    const pad0 = await p.evaluate(() => Grounds.frog.pad); await sleep(1100); g = await spot();
    await p.mouse.click(...g.frog); await sleep(100);
    grounds.frogHopped = await p.evaluate(pad0 => Grounds.frog.pad !== pad0, pad0);
    await p.mouse.click(...g.water); await sleep(100);
    grounds.ripple = await p.evaluate(() => Grounds.ripples.length > 0);
    for (const f of g.flowers) { await p.mouse.click(...f); await sleep(120); }
    grounds.bloom = await p.evaluate(() => Grounds.bloom.every(Boolean) && !!Grounds.bee);
    await p.mouse.click(...g.rock); await sleep(700);
    grounds.rock = await p.evaluate(() => Grounds.rock.open);
    await sleep(1800); await p.mouse.click(...g.bug); await sleep(100);
    grounds.bugCurled = await p.evaluate(() => Loop.t - Grounds.curlT < .5);
    await p.mouse.click(...g.trail); await sleep(100);
    grounds.stroll = await p.evaluate(() => ({ walking: !!Home.walk && !Home.walk.href, hash: location.hash }));
    await p.click('.lot[data-topic="plants"]');                              // a building tapped mid-stroll still opens
    grounds.entered = await p.waitForFunction(() => location.hash.startsWith('#/plants/'), null, { timeout: 4000 }).then(() => true, () => false);
    grounds.buzzOff = await p.evaluate(() => !Sound.buzzNode);
    home.grounds = grounds;
    await done(ctx, p);
  }
  {
    // the campus grows: each badge plants a piece in the Badge Garden (oldest first), Pip points out what's new once, a trophy raises a landmark
    const { ctx, p } = await fresh(() => { if (!localStorage.getItem('wonderlab.v1')) localStorage.setItem('wonderlab.v1', JSON.stringify({ last: { topic: 'plants', activity: 'flower' }, stars: { 'parts.roots': 1 }, badges: { 'b.flower': 3, 'b.parts': 1, 'b.seed': 2 } })); }, { viewport: { width: 1100, height: 1600 } });
    const garden = {};
    await p.evaluate(() => { Sky.clouds = []; Sky.autoT = null; });
    garden.first = await p.evaluate(() => ({ line: plainText(App.current), kinds: Home.L.garden.map(g => g.kind), fresh: Home.fresh.size, landmarks: Home.L.landmarks.length, sign: !!Home.L.sign }));
    const piece = await p.evaluate(() => { const r = Home.cv.getBoundingClientRect(), L = Home.L, g = L.garden[2]; return [r.left + g.x / L.w * r.width, r.top + (g.y - 40) / L.h * r.height]; });
    await p.mouse.click(...piece); await sleep(200);
    garden.poked = await p.evaluate(() => Garden.pokeT['b.flower'] != null && !Home.fresh.has('b.flower'));
    await quiet(p);
    const sign = await p.evaluate(() => { const r = Home.cv.getBoundingClientRect(), L = Home.L; return [r.left + L.sign.x / L.w * r.width, r.top + (L.sign.y - 80) / L.h * r.height]; });
    await p.mouse.click(...sign); await sleep(300);
    garden.sign = await p.evaluate(() => App.current === GARDEN_SIGN);
    await quiet(p);
    await p.reload(); await sleep(900);
    garden.again = await p.evaluate(() => ({ line: plainText(App.current), fresh: Home.fresh.size }));
    await p.evaluate(() => { for (const a of TOPICS[0].activities) Store.data.badges[a.badge.id] = Date.now(); Store.data.badges['b.botanist'] = Date.now(); go('#/trophies'); }); await sleep(600);
    await p.evaluate(() => go('#/')); await sleep(700);
    garden.trophy = await p.evaluate(() => ({ line: plainText(App.current), pieces: Home.L.garden.length, landmark: Home.L.landmarks.map(g => g.kind), rows: Home.L.garden.at(-1).y > Home.L.garden[0].y }));
    home.garden = garden;
    await done(ctx, p);
  }
  {
    // the sky: tap a cloud and it rains, puddles to splash and a rainbow after; the clock and the calendar set the light and the trees
    const { ctx, p } = await fresh(null, { viewport: { width: 1100, height: 1600 } });
    const sky = {};
    const openCloud = () => p.evaluate(() => { const r = Home.cv.getBoundingClientRect(), L = Home.L;
      for (const [i, k] of Sky.clouds.entries()) { const x = r.left + (cloudX(k, Loop.t + .15) + 30 * k.s) / L.w * r.width, y = r.top + k.y / L.h * r.height; if (document.elementFromPoint(x, y) === Home.cv) return { i, at: [x, y] }; } return null; });
    await p.evaluate(() => { Sky.fake = new Date(2026, 9, 3, 12); Sky.autoT = null; });
    let cl = await openCloud(); if (cl) await p.mouse.click(...cl.at); await sleep(200);
    sky.rains = !!cl && await p.evaluate(i => raining(Sky.clouds[i], Loop.t) && !Sky.clouds[i].snow, cl.i);
    await sleep(5400);
    sky.after = await p.evaluate(() => ({ puddles: Sky.puddles.length, rainbow: Loop.t - Sky.rainbowT < 14, onGrass: Sky.puddles.every(q => { const pz = Sky.puddles; Sky.puddles = []; const ok = openGrass(q.x, q.y, 20); Sky.puddles = pz; return ok; }) }));
    const pud = await p.evaluate(() => { const r = Home.cv.getBoundingClientRect(), L = Home.L, q = Sky.puddles[0]; return q && [r.left + q.x / L.w * r.width, r.top + q.y / L.h * r.height]; });
    if (pud) await p.mouse.click(...pud); await sleep(100);
    sky.splash = await p.evaluate(() => Loop.t - Sky.splashT < 1);
    sky.light = await p.evaluate(() => { const at = (m, h) => { Sky.fake = new Date(2026, m, 3, h); return { night: Sky.night(), season: Sky.season(), tree: seasonTree(100) }; };
      return { noon: at(9, 12), late: at(6, 22), dusk: at(0, 20), spring: at(3, 10), autumn: at(9, 10) }; });
    await p.evaluate(() => { Sky.fake = new Date(2026, 0, 10, 12); });
    cl = await openCloud(); if (cl) await p.mouse.click(...cl.at); await sleep(200);
    sky.snows = !!cl && await p.evaluate(i => raining(Sky.clouds[i], Loop.t) && Sky.clouds[i].snow, cl.i);
    home.sky = sky;
    await done(ctx, p);
  }
  {
    // the critter hunt: each critter comes out when you play with its hiding place; the strip gives hints; all six earn the Explorer badge
    const { ctx, p } = await fresh(null, { viewport: { width: 1100, height: 1700 } });
    await p.evaluate(() => { Sky.clouds = []; Sky.autoT = null; Sky.fake = new Date(2026, 9, 3, 12); });
    const hunt = {};
    const at = (x, y) => p.evaluate(([x, y]) => { const r = Home.cv.getBoundingClientRect(), L = Home.L; return [r.left + x / L.w * r.width, r.top + y / L.h * r.height]; }, [x, y]);
    const tapAt = async (x, y) => { await p.mouse.click(...await at(x, y)); await sleep(250); };
    const find = async id => { const s = await p.evaluate(id => critterSpots()[id], id); if (s) await tapAt(s.x, s.y); return p.evaluate(id => critterFound(id), id); };
    const G = await p.evaluate(() => ({ flower: Home.L.flowers[2], pond: Home.L.pond, bed: Home.L.bed, rock: Home.L.rock, tree: Home.L.trees[owlTree()] }));
    hunt.hidden = await p.evaluate(() => Object.keys(critterSpots()).length === 0 && document.querySelectorAll('#critterRow .critter').length === 6);
    await p.click('#critterRow .critter:nth-child(1)'); await sleep(300);
    hunt.hint = await p.evaluate(() => App.current === CRITTERS[0].tip);
    await quiet(p);
    await tapAt(G.flower.x, G.flower.y); await sleep(700); hunt.ladybug = await find('ladybug');
    hunt.line = await p.evaluate(() => App.current === CRITTERS[0].found && document.querySelector('#critterRow .critter').classList.contains('got'));
    await tapAt(G.pond.x + .82 * G.pond.rx, G.pond.y - G.pond.ry * .2 - 40); await sleep(1300); hunt.snail = await find('snail');
    await tapAt(G.rock.x, G.rock.y); await sleep(700); hunt.pillbug = await find('pillbug');
    await tapAt(G.tree.x, G.tree.cy); await sleep(300); hunt.owl = await find('owl');
    await tapAt(G.bed.x - 60, G.bed.y + 6); await sleep(300); hunt.worm = await find('worm');
    for (let i = 0; i < 3; i++) await tapAt(G.pond.x - 60 + i * 5, G.pond.y + 20);
    await sleep(1200); hunt.fish = await find('fish'); await sleep(400);
    hunt.badge = await p.evaluate(() => ({ earned: !!Store.data.badges['b.explorer'], toast: !!document.querySelector('.toast'), count: document.querySelector('#critterCount').textContent }));
    await p.waitForFunction(() => window.__said.some(h => h.includes('Explorer</b> badge')), null, { timeout: 25000 }).catch(() => {});
    hunt.badgeLine = await p.evaluate(() => window.__said.some(h => h.includes('Explorer</b> badge')));
    await p.evaluate(() => { document.querySelectorAll('.toast .btn').forEach(b => b.click()); go('#/trophies'); }); await sleep(800);
    hunt.hall = await p.evaluate(() => { const b = document.querySelector('.campus-case .hb[data-id="b.explorer"]'); return !!b && !b.classList.contains('locked'); });
    home.hunt = hunt;
    await done(ctx, p);
  }
  {
    // a link straight into an activity: the first tap reads its intro and taps wait for Pip
    const { ctx, p } = await fresh(null, { hash: '#/plants/parts' });
    const c0 = await p.evaluate(() => window.__clips);
    await p.mouse.click(5, 5);
    home.deepLink = await p.waitForFunction(c0 => window.__clips > c0, c0, { timeout: 8000 }).then(() => true, () => false);
    home.deepLinkHold = await p.evaluate(() => Listen.on && Listen.voice && App.current.includes('special jobs'));
    await done(ctx, p);
  }
  report.home = home;

  // ---------- The Trophy Hall ----------
  const hall = {};
  {
    const saved = { last: { topic: 'plants', activity: 'parts' }, stars: { 'parts.roots': 1, 'parts.stem': 1, 'parts.leaves': 1, 'parts.flower': 1, 'parts.fruit': 1 }, badges: { 'b.parts': 1 } };
    const { ctx, p } = await fresh(d => { if (!localStorage.getItem('wonderlab.v1')) localStorage.setItem('wonderlab.v1', JSON.stringify(d)); }, {});
    await p.evaluate(d => { localStorage.setItem('wonderlab.v1', JSON.stringify(d)); }, saved); await p.reload(); await sleep(900);
    await p.evaluate(() => { window.__said = [App.current]; window.__talkover = []; const o = window.say; window.say = (h, op) => { const speaking = Voice.speaking; const r = o(h, op); if (r === true) { window.__said.push(h); if (speaking) window.__talkover.push(plainText(h).slice(0, 50)); } return r; }; window.__clips = 0; const play = Voice.play.bind(Voice); Voice.play = (a, my) => { if (my === Voice.token) window.__clips++; return play(a, my); }; });
    hall.map = await p.evaluate(() => ({ last: Home.lots[Home.lots.length - 1].hall === true, pill: (document.querySelector('.lot[data-hall]') || {}).textContent, sparkle: hallNew() }));
    await p.click('.lot[data-hall]'); await p.waitForFunction(() => location.hash === '#/trophies', null, { timeout: 4000 }).catch(() => {});
    await sleep(400);
    hall.page = await p.evaluate(() => ({
      view: App.view, atHall: document.documentElement.classList.contains('at-hall'), cases: document.querySelectorAll('.case').length,
      badges: document.querySelectorAll('.hb').length, earned: [...document.querySelectorAll('.hb:not(.locked)')].map(b => b.dataset.id),
      fresh: [...document.querySelectorAll('.hb.fresh')].map(b => b.dataset.id), soon: !!document.querySelector('.soon-case'),
      totals: document.querySelector('#hallTotals').textContent, line: plainText(App.current), crumb: document.querySelector('#crumbTopic').textContent,
      seen: Object.keys(Store.data.hallSeen || {}), sparkle: hallNew() }));
    await quiet(p);
    // a locked badge: Pip says how to earn it, and listen first holds the next tap while he explains
    await p.click('.hb[data-id="b.flower"]'); await sleep(250);
    hall.locked = await p.evaluate(() => ({ line: plainText(App.current), holds: Listen.on }));
    await p.click('.hb[data-id="b.grow"]'); await sleep(250);
    hall.held = await p.evaluate(() => ({ still: App.current.includes('Flower Lab'), nudge: !!document.querySelector('.nudge-tip') }));
    await quiet(p); await p.waitForFunction(() => !Listen.on, null, { timeout: 15000 }).catch(() => {});
    await p.click('.hb[data-id="b.parts"]'); await sleep(250);
    hall.earnedLine = await p.evaluate(() => plainText(App.current));
    await quiet(p); await p.waitForFunction(() => !Listen.on, null, { timeout: 15000 }).catch(() => {});
    await p.click('.hb[data-id="b.botanist"]'); await sleep(250);
    hall.trophyLine = await p.evaluate(() => plainText(App.current));
    await quiet(p); await p.waitForFunction(() => !Listen.on, null, { timeout: 15000 }).catch(() => {});
    hall.talkover = await p.evaluate(() => window.__talkover.slice());
    // rapid taps (listen first off): only the last badge tapped speaks
    await p.evaluate(() => { Store.data.waitForPip = false; window.__clips = 0; });
    for (const id of ['b.seed', 'b.grow', 'b.travel', 'b.quiz']) { await p.click(`.hb[data-id="${id}"]`); await sleep(110); }
    await sleep(1600);
    hall.rapid = await p.evaluate(() => ({ clips: window.__clips, last: plainText(App.current) }));
    await quiet(p);
    await p.goBack(); await sleep(700);
    hall.back = await p.evaluate(() => ({ view: App.view, sparkle: hallNew(), line: plainText(App.current) }));
    await p.evaluate(() => go('#/plants/parts')); await sleep(800);
    await p.click('.hall-link'); await sleep(700);
    hall.fromShelf = await p.evaluate(() => App.view);
    await done(ctx, p);
  }
  {
    const { ctx, p } = await fresh(null, { hash: '#/trophies', viewport: { width: 390, height: 844 } });
    hall.phone = await p.evaluate(() => ({ view: App.view, sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth, minTap: Math.min(...[...document.querySelectorAll('.hb')].map(b => b.getBoundingClientRect().height)) }));
    await done(ctx, p);
  }
  report.hall = hall;

  // ---------- Topic theming: accent colors and Pip's costumes ----------
  const theme = {};
  {
    const { ctx, p } = await fresh(null, { hash: '#/plants/parts' });
    theme.topic = await p.evaluate(() => { const cs = getComputedStyle(document.documentElement); return { ground: cs.getPropertyValue('--ground').trim(), bold: cs.getPropertyValue('--bold').trim(), tab: getComputedStyle(document.querySelector('.tab[aria-selected="true"]')).backgroundColor, stage: getComputedStyle(document.querySelector('#stage')).backgroundColor }; });
    await p.evaluate(() => go('#/')); await sleep(600);
    theme.home = await p.evaluate(() => { const cs = getComputedStyle(document.documentElement); return { ground: cs.getPropertyValue('--ground').trim(), bold: cs.getPropertyValue('--bold').trim() }; });
    // each costume changes how Pip looks but never hides his eyes or mouth
    theme.costumes = await p.evaluate(() => {
      const draw = costume => { const cv = document.createElement('canvas'); cv.width = cv.height = 216; const c = cv.getContext('2d'); c.setTransform(2, 0, 0, 2, 0, 0); c.translate(54, 64); pipFigure(c, 1, { costume }); return c.getImageData(0, 0, 216, 216).data; };
      const lum = (d, x, y) => { const i = (Math.round(y) * 216 + Math.round(x)) * 4; return d[i + 3] < 128 ? 255 : .3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2]; };
      const plain = draw(null), out = {};
      for (const k of Object.keys(PIP_COSTUMES)) {
        const d = draw(k); let diff = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - plain[i]) + Math.abs(d[i + 1] - plain[i + 1]) + Math.abs(d[i + 2] - plain[i + 2]) > 60) diff++;
        // eye whites (above the pupils), pupils and the bottom of the smile, in the 2x canvas
        // Pip bobs a little, so look for the darkest pixel near each feature rather than at one exact point
        const darkest = (x, y) => { let m = 255; for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) m = Math.min(m, lum(d, x + dx, y + dy)); return m; };
        out[k] = { diff, eyes: [-12, 12].every(ex => lum(d, (54 + ex) * 2, (64 - 9) * 2) > 150), pupils: [-11, 13].every(ex => darkest((54 + ex) * 2, (64 - 1.5) * 2) < 110), mouth: darkest(106, (64 + 15.5) * 2) < 110 };
      }
      return out;
    });
    // costumes are worn inside a topic only
    theme.wear = {};
    await p.evaluate(() => { TOPICS[0].pip = 'helmet'; });
    const pipPixels = () => p.evaluate(() => { const cv = document.createElement('canvas'); cv.width = cv.height = 216; const c = cv.getContext('2d'); drawPip(c, 1); const d = c.getImageData(0, 0, 216, 216).data; let a = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) a++; return a; });
    theme.wear.home = await pipPixels();
    await p.evaluate(() => go('#/plants/parts')); await sleep(600);
    theme.wear.topic = await pipPixels();
    await p.evaluate(() => { TOPICS[0].pip = null; });
    theme.wear.plain = await pipPixels();
    // the startup check catches a topic missing what the platform needs (console.error muted here on purpose)
    theme.catches = await p.evaluate(() => { const tp = TOPICS[0], saved = { building: tp.building, accent: tp.accent, pip: tp.pip }, ce = console.error; console.error = () => {};
      tp.accent = { ...tp.accent, bold: 'green' }; tp.pip = 'cape'; tp.building = null; const r = checkIds(); Object.assign(tp, saved); console.error = ce; return r; });
    await done(ctx, p);
  }
  report.theme = theme;

  // ---------- badges + voice coverage ----------
  report.badges = await page.evaluate(() => Object.keys(Store.data.badges));
  report.voiceCoverage = await page.evaluate(extra => {
    const out = {}, said = window.__said.concat(extra);
    for (const name of Object.keys(VOICE_PACKS)) {
      const map = VOICE_PACKS[name].map, missing = new Set();
      for (const html of said) {
        const S = splitSentences(plainText(html));
        for (let i = 0; i < S.length;) {
          let j = S.length - 1, hit = false;
          for (; j >= i; j--) if (map[vkey(S.slice(i, j + 1).join(' '))]) { hit = true; break; }
          if (!hit) { j = i; if (!/^hi\b.*!$/i.test(S[i]) && !/^nice to meet you/i.test(S[i]) && !/^welcome back\b.*!$/i.test(S[i]) && !map[vkey(S[i])]) missing.add(S[i]); }
          i = j + 1;
        }
      }
      out[name] = missing.size ? [...missing] : 'all recorded';
    }
    return { messagesSaid: said.length, ...out };
  }, extraSaid);

  report.script = scriptCoverage();
  report.errors = errors; report.noRecordingWarnings = warnings.filter(w => w.includes('No recording'));
  console.log(JSON.stringify(report, null, 1));
  await page.screenshot({ path: 'tests/last-run.png' });
  await browser.close();

  // fail the run (and the CI job) if anything is off
  const stages = report.grow.stagesInOrder.map(s => s.trim());
  const checks = {
    'First tap: Pip reads the home greeting out loud (no hold on the map)': report.firstVisit.openingHeard && report.firstVisit.home === 'home' && !report.firstVisit.holds && report.firstVisit.line.includes('Welcome to Wonder Lab'),
    'Meet the Plant: 5 stars': report.parts.length === 5,
    'Open a Seed: 5 stars': report.seed.final.length === 5,
    'Open a Seed: sprout button unlocks': report.seed.sproutButtonEnabled,
    'Flower Lab: 5 stars': report.flower.final.length === 5,
    'Flower Lab: bee appears after stamen + pistil': report.flower.beeAppeared,
    'Flower Lab: withered parts stay quiet': report.flower.witheredStamensStillTalk === false,
    'Flower Lab: fruit can be tapped': report.flower.fruitTapWorks,
    'Grow a Bean: 6 stars': report.grow.final.length === 6,
    'Grow a Bean: one thirsty reminder, not a stream': report.grow.thirstyReminders === 1,
    'Rapid taps on one part start one line': report.rapidTaps.sameTapClips === 1,
    'Quick taps on several parts: only the last one speaks': report.rapidTaps.quickTapClips === 1 && report.rapidTaps.newestWins,
    'Listen first: taps wait while Pip explains, with a nudge': report.listen.lockedNow && report.listen.heldTap.stillRoots && report.listen.heldTap.nudge && report.listen.stemAfter,
    'Listen first: the star arrives when Pip finishes': report.travelListen.during === report.travelListen.before && report.travelListen.after === report.travelListen.before + 1 && report.travelListen.animalHeld && report.travelListen.animalAfter,
    'Grow a Bean: no line cuts off another': report.grow.linesCutOff.length === 0,
    'Grow a Bean: a pause before each stage fact': report.grow.gapsBeforeStageFacts.length >= 6 && report.grow.gapsBeforeStageFacts.every(g => g >= .8),
    'Grow a Bean: stages in order': JSON.stringify(stages) === JSON.stringify(['Seed', 'Germination', 'Sprout', 'Seedling', 'Adult plant', 'Flowers', 'Fruit & seeds']),
    'Seed Travel: 4 stars': report.travel.length === 4,
    'Produce Lab: 6 stars': report.produce.stars.length === 6,
    'Produce Lab: a tap is not a cut, a swipe cuts it open': report.produce.tapNoCut && report.produce.cut,
    'Produce Lab: a wrong crate gives a hint and the food stays': report.produce.wrong.hint && report.produce.wrong.stays,
    'Produce Lab: one food on the board at a time': report.produce.busy,
    'Produce Lab: drag or tap a crate; the whole basket gets sorted': report.produce.dragged && report.produce.final.basket === 0 && !report.produce.final.board && report.produce.final.fruit.length === 5 && report.produce.final.veg.length === 5,
    'Produce Lab: Pip wraps up when the basket is empty': report.produce.wrapUp,
    'Leaf Factory: 6 stars': report.leaf.stars.length === 6,
    'Leaf Factory: no food without air; sunlight makes it faster': report.leaf.needsAir && report.leaf.making,
    'Leaf Factory: a cloud over the sun slows the factory down': report.leaf.covered && report.leaf.slowed && report.leaf.darkLine,
    'Thirsty Celery: 5 stars': report.celery.stars.length === 5,
    'Thirsty Celery: add a color first, one color at a time': report.celery.needsColor && report.celery.oneColor,
    'Thirsty Celery: no colored tubes before the water climbs': report.celery.tooSoon,
    'Thirsty Celery: sunshine makes the water climb faster': report.celery.faster,
    'Thirsty Celery: Pip wraps up': report.celery.wrapUp,
    'Light Seeker: 4 stars': report.light.stars.length === 4,
    'Light Seeker: the stem bends toward the lamp and follows it': report.light.bendsRight && report.light.followsLeft,
    'Light Seeker: tipped over, the stem turns up and the roots turn down': report.light.stemUp && report.light.rootsDown,
    'Plant Needs: 5 stars': report.needs.stars.length === 5,
    'Plant Needs: guess first, and the plants wait for the week to pass': report.needs.guessFirst && report.needs.guessed && report.needs.waits,
    'Plant Needs: every plant tapped, then Pip explains the fair test': report.needs.allSeen && report.needs.fairLine,
    'Plant Needs: the week line plays before the plant facts, not after': report.needs.inOrder,
    'Plant Needs: Pip tells how the guess did only after the plants are revealed': report.needs.notToldYet && report.needs.resultAfterReveal,
    'Plant Quiz: every question earns a star': report.quiz === `${report.totals.quiz} of ${report.totals.quiz}`,
    'Water Cycle: 5 stars, in the Weather & Water colors with Pip in his rain hat': report.wcycle.stars.length === 5 && report.wcycle.theme.crumb === 'Weather & Water' && report.wcycle.theme.bold === '#1D6E99' && report.wcycle.theme.costume === 'rainhat',
    'Badge shelf: every badge shows a clue, and tapping a locked one has Pip say how to earn it': report.wcycle.shelf.cards === 8 && report.wcycle.shelf.clue.startsWith('How to earn: ') && report.wcycle.shelf.said.startsWith('Not yet!'),
    'Water Cycle: the sun makes vapor, and the vapor dragged up becomes a cloud': report.wcycle.evapCondense === 'weather.cycle.condense,weather.cycle.evap',
    'Water Cycle: one puff at a time, and a cloud needs three puffs before it rains': report.wcycle.onePuffAtATime && report.wcycle.notYet && report.wcycle.full && report.wcycle.noPuffWhenFull,
    'Water Cycle: rain runs down the river to the lake; over the mountain it snows': report.wcycle.rained && report.wcycle.collected && report.wcycle.snow && report.wcycle.wrapUp,
    'Terrarium: 5 stars': report.jar.stars.length === 5,
    'Terrarium: rocks, soil, plant, water, lid, in that order, before any sunny days': report.jar.orderKept && report.jar.layers && report.jar.sunWaits && report.jar.closed,
    'Terrarium: the glass fogs, big drops form on the lid and fall like rain': report.jar.fog && report.jar.bigDrops && report.jar.wrapUp,
    'Cloud Maker: 5 stars (cumulus, stratus, cirrus, a storm, snow)': report.clouds.stars.length === 5 && report.clouds.cumulus && report.clouds.highLow && report.clouds.storm,
    'Cloud Names: 5 stars; shape, height and rain make the right cloud names': report.names.stars.length === 5 && JSON.stringify(report.names.made) === JSON.stringify(['cumulus', 'stratus', 'cirrus', 'cirrocumulus', 'cirrostratus', 'altostratus', 'altocumulus', 'cumulonimbus', 'nimbostratus']),
    'Cloud Maker: tapping a storm shows what makes lightning, then points to Electricity & Magnets on the map until the kid goes in': ['shut', 'peek', 'still', 'lightning', 'safe', 'tease', 'mapZap'].every(k => report.clouds[k]) && report.dynamo.teaseOver,
    'Cloud Names: pick a shape first; wisps only up high; rain clouds only low': report.names.shapeFirst && report.names.wispLow && report.names.rainMiddle,
    'Cloud in a Bottle: 4 stars, in order: water, cap, no smoke first, then a cloud that squeezing makes vanish': report.bottle.stars.length === 4 && report.bottle.waterFirst && report.bottle.ready && report.bottle.plainFirst && report.bottle.noSpecks && report.bottle.cloud && report.bottle.vanish && report.bottle.back,
    'Weather Station: 5 stars, and a tool explains how to test it first': report.station.stars.length === 5 && report.station.hintFirst,
    'Weather Quiz: every question earns a star': /^(\d+) of \1$/.test(report.wquiz),
    'Weather & Water: every badge and the Meteorologist trophy': report.weatherBadges.length === 8 && report.weatherBadges.includes('weather.b.master'),
    'Build a Dynamo: 6 stars, in the Electricity & Magnets colors with Pip in his hard hat': report.dynamo.stars.length === 6 && report.dynamo.theme.crumb === 'Electricity & Magnets' && report.dynamo.theme.bold === '#0B6670' && report.dynamo.theme.costume === 'hardhat',
    'Build a Dynamo: no magnet or no spinning means no light; more loops, then a bigger magnet, glow brighter': report.dynamo.noMagnet && report.dynamo.crank && report.dynamo.stops && report.dynamo.owlHides && report.dynamo.glow[1] > report.dynamo.glow[0] + .1 && report.dynamo.glow[2] > report.dynamo.glow[1] + .1,
    'Inside the Wire: 5 stars; sliding by hand works; the push is the same in every wire, but copper flows best, then aluminum, iron, and plastic not at all': report.wire.stars.length === 5 && ['move', 'back'].every(k => report.wire.byHand.includes('power.wire.' + k)) && report.wire.still && Math.max(...report.wire.push) - Math.min(...report.wire.push) < .25 && report.wire.flow[0] > report.wire.flow[1] * 1.3 && report.wire.flow[1] > report.wire.flow[2] * 2 && report.wire.flow[2] > 3 && report.wire.flow[3] === 0,
    'Hold buttons start from a stop on fast (120 Hz and up) screens': Object.keys(report.fast).length === 4 && Object.values(report.fast).every(Boolean),
    'Hold buttons listen first, then start by themselves if still held': Object.keys(report.holds).length === 4 && Object.values(report.holds).every(h => h.waits && h.starts && h.stops && h.cutoffs === 0),
    'AC and DC: 5 stars; the battery fills with the rectifier and not without it': report.acdc.stars.length === 5 && report.acdc.full && report.acdc.noCharge,
    'Save It for Later: 5 stars; the battery lasts, the capacitor is quick and empties in a flash': report.store.stars.length === 5 && report.store.full && report.store.lasts && report.store.quick && report.store.empties && report.store.hint,
    'Make a Magnet: 5 stars; clips drop when it is off, and more loops lift more': report.magnet.stars.length === 5 && report.magnet.needsWire && report.magnet.offFirst && report.magnet.dropped && report.magnet.few === 2 && report.magnet.many === 9,
    'Circuit Builder: 5 stars; only a closed loop of conductors lights the bulb': report.circuit.stars.length === 5 && report.circuit.gapDark && report.circuit.wireLights && report.circuit.switchOff && JSON.stringify(report.circuit.lights) === JSON.stringify({ coin: true, eraser: false, foil: true, stick: false }),
    'What Does the Spinning?: 4 stars': report.spin.stars.length === 4,
    'Electricity Quiz: every question earns a star': /^(\d+) of \1$/.test(report.pquiz),
    'Electricity & Magnets: every badge and the Electrical Engineer trophy': report.powerBadges.length === 9 && report.powerBadges.includes('power.b.master'),
    'Every badge and trophy': report.badges.length === report.totals.badges,
    'Routing: each place has its own link': report.routing.start === '#/' && report.routing.entered === '#/plants/parts' && report.routing.tabHash === '#/plants/seed',
    'Routing: back returns to the previous activity': report.routing.back.hash === '#/plants/seed' && report.routing.back.act === 'seed' && report.routing.back.tab === 'seed',
    'Routing: refresh keeps your place': report.routing.refresh === 'grow',
    'Routing: an unknown link goes home': report.routing.unknown.hash === '#/' && report.routing.unknown.view === 'home',
    'Last place saved as topic + activity': report.routing.saved && report.routing.saved.topic === 'plants' && report.routing.saved.activity === 'grow',
    'Old saves still open the last activity': report.routing.oldSave.act === 'flower' && report.routing.oldSave.hash === '#/plants/flower',
    'Home: a first visit opens on the map': report.home.first.hash === '#/' && report.home.first.view === 'home' && report.home.first.atHome && report.home.first.hidden && report.home.first.wide && !report.home.first.keepGoing,
    'Home: one building per topic, plus coming soon': report.home.first.lots.filter(l => l.topic).length === report.totals.topics && report.home.first.lots.some(l => !l.topic && /Coming soon/.test(l.text)) && report.home.first.lots.every(l => l.h >= 44),
    'Home: stars pill counts every topic': report.home.first.total === report.totals.stars,
    'Home: first visit greeting': report.home.first.line.startsWith("Hi! I'm Pip") && report.home.first.line.includes('Tap a building'),
    'Pacing: the home greeting plays to the end': report.home.greetingDone && report.home.greeting.clips === report.home.greeting.pieces && !report.home.greeting.holds,
    'Pacing: tapping a building hands off to the topic intro within 3.5 s': report.home.walked && report.home.inTopic.hash === '#/plants/parts' && report.home.introAfter < 3.5,
    'Pacing: no line talks over another on the map': report.home.talkover.length === 0 && report.home.nextLines === 2,
    'Home: inside a topic, the breadcrumb shows it': report.home.inTopic.view === 'topic' && report.home.inTopic.crumbs && report.home.inTopic.crumb === 'Plants & Seeds' && report.home.inTopic.tabs,
    'Home: back returns to the map, Pip asks where next': report.home.back.hash === '#/' && report.home.back.line === 'Where should we explore next?' && report.home.back.keep.includes('Meet the Plant'),
    'Home: Keep going opens the last activity': report.home.keepGoing === '#/plants/parts',
    'Home: the logo goes home': report.home.logo === 'home',
    'Home: coming soon says so': report.home.soon.startsWith('That lab is still being built'),
    'Grounds: tapping Pip tickles him, then gets a fact from an activity played': report.home.grounds.tickle && report.home.grounds.fact,
    'Grounds: a tree shakes, drops leaves, and a bird flies out on the third tap': report.home.grounds.tree.shook && report.home.grounds.tree.leaves > 0 && report.home.grounds.tree.birds === 1,
    'Grounds: the frog hops, the pond ripples, the rock flips and the pill bug curls': report.home.grounds.frogHopped && report.home.grounds.ripple && report.home.grounds.rock && report.home.grounds.bugCurled,
    'Badge Garden: each badge plants a piece, oldest first, and Pip points it out once': report.home.garden.first.line === 'Welcome back! Look! Something new is growing on the map.' && report.home.garden.first.kinds.join() === 'birdhouse,wheelbarrow,beehive' && report.home.garden.first.fresh === 3 && report.home.garden.first.sign && report.home.garden.again.line === 'Welcome back! Where should we explore today?' && report.home.garden.again.fresh === 0,
    'Badge Garden: pieces react to a tap, and the sign explains the garden': report.home.garden.poked && report.home.garden.sign,
    'Badge Garden: the Botanist trophy raises a sunflower by the greenhouse': report.home.garden.trophy.landmark.join() === 'sunflower' && report.home.garden.trophy.pieces === 11 && report.home.garden.trophy.rows && report.home.garden.trophy.line === 'Look! Something new is growing on the map.',
    'Sky: tap a cloud and it rains; puddles on open grass, a splash, and a rainbow after': report.home.sky.rains && report.home.sky.after.puddles > 0 && report.home.sky.after.onGrass && report.home.sky.after.rainbow && report.home.sky.splash,
    'Sky: the clock sets day and night, the month sets the trees, and winter clouds snow': report.home.sky.light.noon.night === 0 && report.home.sky.light.late.night === 1 && report.home.sky.light.dusk.night > 0 && report.home.sky.light.dusk.night < 1 && report.home.sky.light.autumn.season === 'autumn' && report.home.sky.light.spring.tree.blossom && report.home.sky.snows,
    'Critter hunt: critters stay hidden until you play with their hiding places; the strip gives hints': report.home.hunt.hidden && report.home.hunt.hint && report.home.hunt.line,
    'Critter hunt: all six can be found (flower, reeds, rock, tree, soil, pond)': ['ladybug', 'snail', 'pillbug', 'owl', 'worm', 'fish'].every(k => report.home.hunt[k]),
    'Critter hunt: finding all six earns the Explorer badge, shown in the Trophy Hall': report.home.hunt.badge.earned && report.home.hunt.badge.toast && report.home.hunt.badge.count === '6 of 6' && report.home.hunt.badgeLine && report.home.hunt.hall,
    'Grounds: every flower blooms and a bee comes to visit': report.home.grounds.bloom,
    'Grounds: Pip strolls the trail, and a building tapped mid-stroll still opens': report.home.grounds.stroll.walking && report.home.grounds.stroll.hash === '#/' && report.home.grounds.entered && report.home.grounds.buzzOff,
    'Home: Settings works on the map': report.home.settings.open && report.home.settings.rows === report.totals.activities,
    'Home: a returning visitor is welcomed back': report.home.returning.line.startsWith('Welcome back') && report.home.returning.keep.includes('Grow a Bean') && report.home.returning.pill.includes(`1/${report.totals.plantStars}`) && report.home.returning.pipAtDoor,
    'Home: phone map is one column, no sideways scrolling': report.home.phone.tall && report.home.phone.cols === 1 && !report.home.phone.sideways && report.home.phone.minLot >= 44 && report.home.phone.entered === '#/plants/parts',
    'Home: reduced motion skips the walk': report.home.rm.hash === '#/plants/parts' && !report.home.rm.walking,
    'First tap on a link into an activity reads its intro and holds taps': report.home.deepLink && report.home.deepLinkHold,
    'Trophy Hall: at the end of the trail, with a badge count and a sparkle for new badges': report.hall.map.last && /Trophy Hall\s*1 badge\b/.test(report.hall.map.pill) && report.hall.map.sparkle,
    'Trophy Hall: opens from the map, one case per topic, every badge shown': report.hall.page.view === 'hall' && report.hall.page.atHall && report.hall.page.cases === report.totals.topics + 1 && report.hall.page.badges === report.totals.badges + 1 && report.hall.page.soon && report.hall.page.crumb === 'Trophy Hall',
    'Trophy Hall: earned and locked badges shown right; new ones glow once': JSON.stringify(report.hall.page.earned) === '["b.parts"]' && JSON.stringify(report.hall.page.fresh) === '["b.parts"]' && report.hall.page.seen.includes('b.parts') && !report.hall.page.sparkle,
    'Trophy Hall: greeting': report.hall.page.line.startsWith('Welcome to the Trophy Hall'),
    'Trophy Hall: totals': report.hall.page.totals.includes(`5 of ${report.totals.stars} stars`) && report.hall.page.totals.includes(`1 of ${report.totals.activities + 1} badges`) && report.hall.page.totals.includes(`0 of ${report.totals.topics} trophies`),
    'Trophy Hall: a locked badge says how to earn it, an earned one how you earned it': report.hall.locked.line === 'Not yet! Take the flower apart and help the bee in Flower Lab.' && report.hall.earnedLine.startsWith('You earned the Plant Pal badge!') && report.hall.trophyLine.includes('win the Botanist trophy'),
    'Trophy Hall: listen first holds badge taps while Pip explains': report.hall.locked.holds && report.hall.held.still && report.hall.held.nudge,
    'Pacing: no line talks over another in the Trophy Hall': report.hall.talkover.length === 0,
    'Pacing: rapid badge taps start one line (newest wins)': report.hall.rapid.clips === 1 && report.hall.rapid.last.startsWith('Not yet! Earn 10 stars'),
    'Trophy Hall: back to the map, the sparkle is gone': report.hall.back.view === 'home' && !report.hall.back.sparkle && report.hall.back.line === 'Where should we explore next?',
    'Trophy Hall: reachable from a topic\'s badge shelf': report.hall.fromShelf === 'hall',
    'Theme: inside a topic, the page takes its accent': report.theme.topic.ground === '#E8F3E1' && report.theme.topic.bold === '#2A7340' && report.theme.topic.tab === 'rgb(255, 201, 60)' && report.theme.topic.stage === 'rgb(191, 230, 244)',
    'Theme: the map uses the shared colors': report.theme.home.ground === '#F6F1E4' && report.theme.home.bold === '',
    'Costumes: each one changes Pip and keeps his eyes and mouth showing': Object.keys(report.theme.costumes).length === 4 && Object.values(report.theme.costumes).every(c => c.diff > 300 && c.eyes && c.pupils && c.mouth),
    'Costumes: worn only inside a topic': report.theme.wear.topic > report.theme.wear.plain && report.theme.wear.home === report.theme.wear.plain,
    'Topic checks catch a broken topic': ['needs a building', 'accent needs bold', 'unknown costume cape'].every(m => report.theme.catches.some(x => x.includes(m))),
    'Trophy Hall: phone layout, no sideways scrolling': report.hall.phone.view === 'hall' && !report.hall.phone.sideways && report.hall.phone.minTap >= 44,
    'Topic ids are unique (new topics prefixed)': report.routing.ids.length === 0,
    'Every line recorded in every voice': Object.entries(report.voiceCoverage).every(([k, v]) => k === 'messagesSaid' || v === 'all recorded'),
    'voice/lines.json is up to date with the source (run python3 voice/lines.py)': report.script.linesFresh,
    'Every line in voice/lines.json is in every voice pack': Object.entries(report.script).every(([k, v]) => k === 'linesFresh' || !v.length),
    'No page errors': report.errors.length === 0 && report.noRecordingWarnings.length === 0
  };
  const failed = Object.entries(checks).filter(([, ok]) => !ok).map(([name]) => name);
  for (const [name, ok] of Object.entries(checks)) console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`);
  process.exit(failed.length ? 1 : 0);
})().catch(e => { console.log(`FAIL  the test itself crashed: ${e && e.stack || e}`); process.exit(1); });
