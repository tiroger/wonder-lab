/* ============ Activity: Electricity Quiz ============ */
// Rounds of 8 from the questions below; a star only on the first try (makeQuiz, src/07_quiz.js).
const PQUIZ = [
  { id: 'p1', name: 'Moving magnet', q: 'What must the magnet in a dynamo do to make electricity?', a: ['Keep moving', 'Sit very still', 'Get hot'], hint: 'What happened to the bulb when the crank stopped?', why: 'The magnet has to move to push the electrons.' },
  { id: 'p2', name: 'Faster is brighter', q: 'You pedal your bike faster. What does its dynamo lamp do?', a: ['Shines brighter', 'Turns blue', 'Gets dimmer'], hint: 'Spin the crank slowly, then fast. What changes?', why: 'Faster spinning makes more electricity.' },
  { id: 'p3', name: 'Your energy', q: 'You pedal, and your dynamo lamp glows. Where does the energy come from?', a: ['You and your breakfast', 'The moon', 'The wire'], hint: 'Who is doing the hard work of pedaling?', why: 'Food powers you, and you power the lamp.' },
  { id: 'p4', name: 'Electrons', q: 'What are the teeny bits that move in a wire called?', a: ['Electrons', 'Raindrops', 'Magnets'], hint: 'The word sounds a lot like electricity.', why: 'Moving electrons are electricity.' },
  { id: 'p5', name: 'More loops', q: 'How can you make a dynamo\'s bulb brighter?', a: ['Add more loops of wire', 'Take away the magnet', 'Spin it slower'], hint: 'The magnet can push electrons in every loop.', why: 'More loops of wire make more electricity.' },
  { id: 'p6', name: 'Strong magnet', q: 'Which magnet lights the bulb best?', a: ['A big, strong magnet', 'A small, weak magnet', 'No magnet at all'], hint: 'Which one pushes the electrons harder?', why: 'A stronger magnet pushes the electrons harder.' },
  { id: 'p7', name: 'AC', q: 'How do electrons move in AC electricity?', a: ['Back and forth', 'One way only', 'They stand still'], hint: 'AC means alternating current. Alternating means taking turns.', why: 'AC takes turns: forward, back, forward, back.' },
  { id: 'p8', name: 'DC', q: 'How do electrons move in DC electricity?', a: ['One way only', 'Back and forth', 'They stand still'], hint: 'Think of cars on a one-way street.', why: 'DC goes the same way all the time.' },
  { id: 'p9', name: 'Rectifier', q: 'What does a rectifier do?', a: ['Turns AC into DC', 'Makes a magnet spin', 'Makes wires longer'], hint: 'It has one-way gates inside.', why: 'A rectifier\'s one-way gates turn AC into DC.' },
  { id: 'p10', name: 'Charging', q: 'What kind of electricity does a battery need to charge up?', a: ['DC', 'AC', 'It doesn\'t need any'], hint: 'Forward and back again won\'t fill it up.', why: 'A battery needs DC, so every push goes the same way.' },
  { id: 'p11', name: 'Battery', q: 'How does a battery save energy for later?', a: ['It changes the chemicals inside', 'It keeps spinning', 'It hides a tiny bulb inside'], hint: 'Think about the special stuff inside a battery.', why: 'Charging changes the chemicals. Later, they change back and push the electrons.' },
  { id: 'p12', name: 'Capacitor', q: 'What fills up in a snap and lets go in one bright flash?', a: ['A capacitor', 'A battery', 'A paper clip'], hint: 'It has two metal plates.', why: 'A capacitor is super fast, but it holds just a little.' },
  { id: 'p13', name: 'Lasts longer', q: 'Which one can keep a lamp on longer?', a: ['A battery', 'A capacitor', 'A magnet sitting still'], hint: 'Which one lets its energy out slowly?', why: 'A battery holds more energy and lets it out slowly.' },
  { id: 'p14', name: 'Electromagnet', q: 'You wrap wire around a nail and connect a battery. What does the nail turn into?', a: ['A magnet', 'A battery', 'A light bulb'], hint: 'It can pick up paper clips.', why: 'Electricity in the loops makes an electromagnet.' },
  { id: 'p15', name: 'Turn it off', q: 'What happens when you turn off an electromagnet?', a: ['The paper clips fall off', 'It gets stronger', 'It lights up'], hint: 'No electricity means no magnet.', why: 'An electromagnet only works while electricity flows.' },
  { id: 'p16', name: 'More clips', q: 'How can an electromagnet pick up more paper clips?', a: ['Add more loops of wire', 'Take off some loops', 'Paint the nail red'], hint: 'What did you add to the nail to make it stronger?', why: 'More loops make a stronger electromagnet.' },
  { id: 'p17', name: 'Circuit', q: 'What do we call a full loop that electricity can flow around?', a: ['A circuit', 'A gap', 'A magnet'], hint: 'It sounds a bit like the word circle.', why: 'Electricity needs a full loop, called a circuit.' },
  { id: 'p18', name: 'A gap', q: 'There is a gap in the loop. What does the bulb do?', a: ['It stays dark', 'It shines brighter', 'It flashes red'], hint: 'Electricity needs a full loop to flow.', why: 'A gap stops the electricity, so the bulb stays dark.' },
  { id: 'p19', name: 'Switch', q: 'How does a switch turn off a light?', a: ['It opens a gap in the circuit', 'It cools down the bulb', 'It eats the electricity'], hint: 'Think of the lever you tapped in Circuit Builder.', why: 'A switch opens a gap, so the electricity stops.' },
  { id: 'p20', name: 'Conductor', q: 'Which one lets electricity flow through it?', a: ['A metal coin', 'A rubber eraser', 'A wooden stick'], hint: 'Which one lit the bulb in Circuit Builder?', why: 'Metal is a conductor, so electricity flows through it.' },
  { id: 'p21', name: 'Insulator', q: 'Why do wires have a plastic coat?', a: ['Plastic stops electricity', 'Plastic makes electricity', 'Plastic keeps wires warm'], hint: 'Plastic is an insulator, like rubber and wood.', why: 'Plastic is an insulator, so it helps keep us safe.' },
  { id: 'p22', name: 'Wind turbine', q: 'What turns the blades of a wind turbine?', a: ['Wind', 'Steam', 'A battery'], hint: 'It\'s hiding in the name!', why: 'Wind pushes the blades, and they spin a generator.' },
  { id: 'p23', name: 'Generator', q: 'What do we call a machine that turns spinning into electricity?', a: ['A generator', 'A capacitor', 'A compass'], hint: 'To generate means to make.', why: 'A generator turns spinning into electricity. A dynamo is a little one!' },
  { id: 'p24', name: 'Stay safe', q: 'What is the only thing that belongs in a wall outlet?', a: ['A plug', 'A paper clip', 'A wooden stick'], hint: 'Look at the end of a lamp\'s cord.', why: 'Only a plug goes in an outlet. Anything else could hurt you very badly.' }
];
const A_pquiz = makeQuiz({
  id: 'power.quiz', name: 'Electricity Quiz', icon: 'pquiz', prefix: 'power.quiz.', questions: PQUIZ,
  badge: { id: 'power.b.quiz', name: 'Bright Spark', desc: 'You earned ten quiz stars. You really know your electricity!', how: 'Not yet! Earn ten stars in the <b>Electricity Quiz</b>. You get a star when you answer right on the first try.', reward: 'streetLamp' },
  intro: 'Ready for an electric challenge? Get it right on the <b>first try</b> to earn a star. Collect ten quiz stars for the Bright Spark badge!',
  expert: 'Wow, you\'re an electricity expert! Play again to collect more stars.'
});

/* ============ Electricity & Magnets icons (100x100) ============ */
const BOLT = 'M8 -34 L-20 6 L-3 6 L-10 34 L20 -8 L3 -8 Z';
function sparkBolt(c, x, y, s = 1, fill = PC.lemon) { const p = xf(new Path2D(BOLT), x, y, 0, s); c.lineJoin = 'round'; c.fillStyle = fill; c.fill(p); c.strokeStyle = C.ink; c.lineWidth = 3.5; c.stroke(p); }
Object.assign(ICONS, {
  dynamo(c, t = 0) { dynamo(c, 50, 50, 42, RM ? -.5 : t * 1.6, { loops: 2 }); },
  wire(c, t = 0) { // a magnifying glass over a copper wire with its electrons
    c.lineCap = 'round'; c.strokeStyle = C.ink; c.lineWidth = 16; c.beginPath(); c.moveTo(72, 72); c.lineTo(86, 86); c.stroke(); c.strokeStyle = PC.lemon; c.lineWidth = 9; c.stroke();
    const L = circle(45, 45, 35); c.fillStyle = '#7A3A12'; c.fill(L); c.save(); c.clip(L); c.fillStyle = PC.wire; c.strokeStyle = PC.wireDeep; c.lineWidth = 3; for (const [x, y] of [[26, 26], [62, 26], [44, 64], [8, 64], [80, 64]]) { c.beginPath(); c.arc(x, y, 13, 0, TAU); c.fill(); c.stroke(); }
    const q = RM ? 0 : (t * 12) % 24; for (let i = -1; i < 5; i++) electronDot(c, 6 + i * 24 + q, 45, 7); c.restore(); c.strokeStyle = C.ink; c.lineWidth = 5; c.stroke(L);
  },
  acdc(c) { // a wave that goes both ways, over an arrow that goes one way
    c.lineCap = 'round'; const w = new Path2D('M12 34 Q22 6 34 28 T56 32 Q66 58 88 28'); c.strokeStyle = C.ink; c.lineWidth = 12; c.stroke(w); c.strokeStyle = PC.lemon; c.lineWidth = 6; c.stroke(w); arrow(c, 14, 74, 88, 74, PC.coral);
  },
  store(c, t = 0) { bigBattery(c, 28, 26, 44, 66, .75, t, { face: false }); sparkBolt(c, 50, 60, .52); },
  magnet(c) { // a horseshoe magnet and a clip
    c.lineCap = 'butt'; c.strokeStyle = C.ink; c.lineWidth = 27; const u = new Path2D('M27 68 V42 A23 23 0 0 1 73 42 V68'); c.stroke(u); c.strokeStyle = PC.coral; c.lineWidth = 19; c.stroke(u); c.fillStyle = PC.pole; c.strokeStyle = C.ink; c.lineWidth = 4; for (const x of [15.5, 61.5]) { c.fillRect(x, 60, 23, 16); c.strokeRect(x, 60, 23, 16); }
    c.lineWidth = 3; c.lineCap = 'round'; c.strokeStyle = PC.lemonDeep; for (const x of [27, 73]) { c.beginPath(); c.moveTo(x - 7, 84); c.lineTo(x - 7, 92); c.moveTo(x + 7, 84); c.lineTo(x + 7, 92); c.stroke(); }
  },
  circuit(c) { wire(c, [[50, 82], [18, 82], [18, 50], [34, 50]], 5); wire(c, [[66, 50], [84, 50], [84, 82], [64, 82]], 5); lightBulb(c, 50, 34, .6, 1, { halo: 54 }); c.strokeStyle = C.ink; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(48, 82); c.lineTo(63, 72); c.stroke(); },
  spin(c, t = 0) { c.strokeStyle = C.ink; c.lineWidth = 3; const tw = new Path2D('M44 94 L47 46 H53 L56 94 Z'); c.fillStyle = '#FFFDF5'; c.fill(tw); c.stroke(tw); c.save(); c.translate(50, 44); c.rotate(RM ? .4 : t * 1.5); for (let i = 0; i < 3; i++) { c.save(); c.rotate(i * TAU / 3); const b = new Path2D('M-5 0 Q-11 -20 0 -40 Q9 -20 5 0 Z'); c.fillStyle = PC.lemon; c.fill(b); c.stroke(b); c.restore(); } c.fillStyle = PC.coral; c.beginPath(); c.arc(0, 0, 6, 0, TAU); c.fill(); c.stroke(); c.restore(); },
  pquiz(c) { lightBulb(c, 50, 47, .84, 1, { halo: 54 }); label(c, "?", 50, 40, { size: 30, weight: 700 }); },
  ptrophy(c) { // a gold trophy with a lightning bolt on it
    c.fillStyle = C.sun; c.strokeStyle = C.ink; c.lineWidth = 4; c.beginPath(); c.moveTo(26, 16); c.lineTo(74, 16); c.quadraticCurveTo(74, 62, 50, 64); c.quadraticCurveTo(26, 62, 26, 16); c.fill(); c.stroke();
    c.beginPath(); c.arc(22, 32, 11, PI * .5, PI * 1.5); c.moveTo(78, 21); c.arc(78, 32, 11, -PI * .5, PI * .5); c.stroke(); c.fillRect(44, 64, 12, 14); c.strokeRect(44, 64, 12, 14); c.fillStyle = PC.teal; c.fillRect(32, 78, 36, 12); c.strokeRect(32, 78, 36, 12); sparkBolt(c, 50, 38, .5, PC.coral);
  }
});
