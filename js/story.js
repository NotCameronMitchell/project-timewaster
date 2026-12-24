// Who is standing about, and what they say.

const PIECES = {clapper: 'the clapper', rope: 'the bell rope', key: 'the church key'};
const missing = () => Object.keys(PIECES).filter(k => !S.flags[k]);
const list = a => a.length < 2 ? a[0] : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);

const KNOCK = [
  ['A voice through the door: "Is it morning?" You say no. The bolt goes back across.', 'Nobody answers this time. You can hear them all breathing.'],
  ['There is a place laid for you on the other side of the window. You decide not to go in.', 'The place is still laid. There are more chairs than there were.'],
  ['"We have had carolers," says the letterbox, "and we are not having any more."', 'The letterbox has been nailed shut.'],
  ['This one is your house. The fire is out. The goose has been in the oven for nineteen days.', 'You are not going to look at the goose.'],
];

function populate() {
  actors = [];
  const add = a => { actors.push({px: a.x * 16, py: a.y * 16, ...a}); };
  if (S.map === 'parish') {
    for (const [x, y] of [[28, 25], [15, 24], [42, 24], [32, 38], [29, 15]]) add({fire: true, x, y, solid: true, act: () => warm(x, y)});
    add({sprite: PEOPLE.agnes, x: 25, y: 24, solid: true, glow: 22, act: agnes});
    add({sprite: PEOPLE.nell, x: 33, y: 28, solid: true, glow: 22, act: nell});
    add({sprite: PEOPLE.tinker, x: 37, y: 25, solid: true, glow: 30, act: tinker});
    add({sprite: PEOPLE.prior, x: 28, y: 18, solid: true, glow: 22, act: prior});
    if (!S.flags.gate) add({sprite: GATE, x: 30, y: 16, solid: true, still: true, act: gate});
    add({x: 30, y: 8, solid: true, act: enterChurch});
    [[22, 22], [36, 22], [24, 30], [36, 30]].forEach(([x, y], i) => add({x, y, solid: true, act: async () => { const k = 'knock' + i; await say(KNOCK[i][S.flags[k] ? 1 : 0]); S.flags[k] = 1; }}));
    add({x: 51, y: 14, solid: true, act: () => say('Somebody has been living in the boathouse. There is hay, and a great many ribbons.')});
    [[6, 35], [15, 16], [5, 26]].forEach(([x, y], i) => { if (!S.flags['wool' + i]) add({sprite: PICKUP.wool, x, y, still: true, glow: 14, pick: async a => { S.flags['wool' + i] = 1; S.wool++; Sound.fx('get'); await say(`Red wool, snagged on a thorn. That makes ${S.wool} of 3.`); }}); });
    [[9, 17, 6, 0], [54, 32, 8, 1], [21, 38, 5, 0], [41, 43, 8, 1], [38, 9, 10, 2], [39, 27, 3, 0]].forEach(([x, y, p, pie], i) => { if (!S.flags['sack' + i]) add({sprite: PICKUP.sack, x, y, still: true, pick: async () => { S.flags['sack' + i] = 1; S.pence += p; S.items.pie += pie; Sound.fx('get'); await say(`A present, addressed to nobody. Inside: ${p} pence${pie ? ` and ${pie === 1 ? 'a mince pie' : pie + ' mince pies'}` : ''}.`); }}); });
    if (!S.flags.key) add({sprite: FIENDS.goat, x: 31, y: 45, solid: true, act: () => boss('goat', 'key', 'In the ashes there is an iron key as long as your hand. The church key.')});
    if (!S.flags.clapper) add({sprite: FIENDS.cat, x: 6, y: 9, solid: true, act: () => boss('cat', 'clapper', 'You wipe it on your trousers. It is the clapper from the church bell.')});
    if (!S.flags.rope) add({sprite: FIENDS.mari, x: 51, y: 17, solid: true, act: () => boss('mari', 'rope', 'Her reins are red and white, and forty feet long. They are the bell rope.')});
  } else {
    add({fire: true, x: 3, y: 16, solid: true, act: () => warm(4, 16)});
    add({x: 7, y: 17, solid: true, act: leaveChurch});
    add({sprite: FIENDS.father, x: 7, y: 4, solid: true, glow: 30, act: finale});
  }
  LAIRS[S.map].forEach(([kind, x, y], i) => { const id = S.map + i; if (!S.dead.includes(id)) add({sprite: FIENDS[kind], fiend: kind, id, x, y, home: [x, y], solid: true, glow: 12}); });
}

const GATE = (() => { const s = new Surface(16, 22); for (const x of [1, 4, 7, 10, 13]) s.rect(x, 4, 2, 17, 'n').px(x, 3, 'b').px(x, 5, 's'); s.rect(0, 8, 16, 1, 'n').rect(0, 17, 16, 1, 'n').line(3, 10, 12, 15, 'a', 2).line(12, 10, 3, 15, 'a', 2).rect(6, 11, 4, 5, 'y').px(8, 13, 'k'); return s.outline('k'); })();

async function warm(x, y) {
  S.hp = S.max; S.wax = 100; S.dead = []; S.rest = {map: S.map, x: hero.x, y: hero.y}; Sound.fx('heal');
  populate(); save();
  await say('You warm your hands and fix a fresh candle. Health and wax are restored, and your progress is saved.');
  if (!S.flags.warned) { S.flags.warned = 1; await say('Out in the dark, whatever you put down is getting up again.'); }
}

async function agnes() {
  const n = 'Agnes';
  if (S.flags.jumper) return say(S.flags.clapper ? 'It fits, then. I did wonder about the sleeves.' : 'Keep it buttoned under your coat until you need it. That Cat can smell new wool a mile off. It hates the stuff.', n);
  if (S.wool >= 3) {
    await say('Three! That will do it. Hold your arms out. Hold still.', n);
    await say('She knits the way other people run downstairs. In a few minutes you have a jumper with a robin on it.');
    S.flags.jumper = 1; Sound.fx('get'); return say('It is new, that is the point. The Cat will not touch a person in new clothes. Just show it.', n);
  }
  await say(S.flags.metAgnes ? `You have ${S.wool} of the three. They blew off my line and into the west wood.` : 'The Yule Cat is out in the west wood. It had my husband on the third night, because of his trousers.', n);
  if (!S.flags.metAgnes) { S.flags.metAgnes = 1; await say('It only eats people with nothing new to wear. Fetch me my three balls of red wool from the wood and I will see you right.', n); }
}

async function nell() {
  const n = 'Nell';
  if (!S.flags.letter) {
    await say('Are you going up to the church? Mam says that is where he is.', n); await say('I wrote to him but there is no post. Will you take it?', n);
    if (await choose('', ['Take the letter', 'Not just now'], {cols: 1}) === 0) { S.flags.letter = 1; Sound.fx('get'); return say('Do not read it. It is private. All right, you can read it, but only if you have to.', n); }
    return say('That is what the post said.', n);
  }
  return say(missing().length ? 'I have opened my advent calendar all the way to the end. There is just wall behind it now.' : 'You have got the bell! Is it going to be loud?', n);
}

async function prior() {
  const n = 'The Prior';
  if (!S.flags.metPrior) {
    S.flags.metPrior = 1;
    await say('Sexton. Good. Nineteen nights now, and every one of them Christmas Eve.', n);
    await say('Morning comes when the Christmas bell is rung, and it cannot be rung. He took it to bits, you see. He does not want it to be morning.', n);
    await say('The Cat in the west wood swallowed the clapper. The grey mare on the mere, to the east, wears the rope. And the Goat has my key, in the south field.', n);
    return say('Keep to the braziers when you can. A candle does not last long out there, and nor does anybody without one.', n);
  }
  const m = missing(); if (!m.length) return say('That is all of it. The gate, then. I shall be right behind you. I shall be here.', n);
  return say({clapper: 'The Cat, in the west wood. Agnes knows about the Cat. Talk to Agnes.', rope: 'The grey mare on the mere will want to rhyme at you. It is the custom. Answer her in rhyme and she has to go.', key: 'The Goat in the south field is straw all the way through. You are carrying a candle. I shall say no more.'}[m[0]] + (m.length > 1 ? ` We still want ${list(m.map(k => PIECES[k]))}.` : ''), n);
}

async function tinker() {
  const n = 'Tinker';
  if (!S.flags.metTinker) { S.flags.metTinker = 1; await say('Last-minute shopping, is it? Best nineteen days of trade I ever had.', n); }
  for (;;) {
    const w = WEAPONS[S.weapon + 1], opts = ['Mince pie, 6p', 'Candle stub, 3p', w ? `${w.name}, ${w.cost}p` : 'No more blades', 'Leave'];
    const pick = await choose(`You have ${S.pence} pence.`, opts, {cols: 2, cancel: true, name: n});
    if (pick === 3 || pick === -1) return;
    const cost = [6, 3, w?.cost ?? Infinity][pick];
    if (S.pence < cost) { Sound.fx('no'); await say(w || pick < 2 ? 'Not with that you will not.' : 'You have had the good one already.', n); continue; }
    S.pence -= cost; Sound.fx('get');
    if (pick === 0) S.items.pie++; else if (pick === 1) S.items.stub++; else { S.weapon++; await say(S.weapon === 1 ? 'Out of a very good fireplace, that. Mind the owner.' : 'Cut on the shortest day. It has never once been polite.', n); }
  }
}

async function gate() {
  const m = missing();
  if (m.length) return say(`The churchyard gate is chained. No use going up without ${list(m.map(k => PIECES[k]))}.`);
  S.flags.gate = 1; Sound.fx('bell'); actors = actors.filter(a => a.act !== gate); await say('The key turns. The chain comes away in your hands, all of it, for much longer than it should.');
}
async function enterChurch() { await say('The door is not locked. He is expecting somebody.'); await travel('nave', 7, 16, 'up'); }
async function leaveChurch() { await travel('parish', 30, 9, 'down'); }

async function boss(id, piece, words) {
  if (id === 'mari' && !S.flags.metMari) { S.flags.metMari = 1; await say('The skull turns to look at you. A jaw on a string goes clack, clack. She seems to be waiting for you to say something.'); }
  const end = await battle(id);
  if (end === 'dead') return perish();
  S.flags[piece] = 1; populate(); Sound.fx('get'); await say(words);
  if (id === 'goat') await say('You also feel slightly guilty, and very warm.');
  const m = missing(); await say(m.length ? `Still to find: ${list(m.map(k => PIECES[k]))}.` : 'Rope, clapper, key. The church is at the north end of the village.');
}

async function perish() {
  await curtain(true); const lost = Math.floor(S.pence / 3); S.pence -= lost; S.hp = S.max; S.wax = 100; S.deaths++; S.dead = [];
  S.map = S.rest.map; hero.put(S.rest.x, S.rest.y); hero.dir = 'down'; populate(); Sound.play(S.map === 'nave' ? 'church' : 'night'); mode = 'world'; await curtain(false);
  await say(`You wake by the last fire you lit. It is still Christmas Eve.${lost ? ` You are ${lost} pence lighter.` : ''}`);
}

async function finale() {
  if (!S.flags.metFather) {
    S.flags.metFather = 1;
    await say('He has his back to you. He is filling stockings, hundreds of them, all along the altar rail.');
    await say('"One more night," he says. "I only need the one more night. I had a list. I am nearly at the end of it."', 'Father Christmas');
  }
  const end = await battle('father');
  if (end === 'dead') return perish();
  await curtain(true); S.ending = end === 'spared' ? 'letter' : 'coat';
  mode = 'story'; panel = null; Sound.play(null); await curtain(false);
  await say('You climb the tower. You hang the clapper, and you tie on the rope.'); await say('You pull.');
  for (let i = 0; i < 3; i++) { Sound.fx('bell'); quake = 16; await frames(95); }
  Sound.play('dawn'); for (let i = 0; i <= 150; i++) { mixPalette(dawn = i / 150); await frames(1); }
  if (S.ending === 'letter') {
    await say('It is morning. All down the valley, doors are opening.'); await say('When you come back down, the pew is empty. He has left the sack. It is much lighter than it looks.');
    await say('In the summer a postcard comes for Nell, from somewhere with a beach.');
  } else {
    await say('It is morning. All down the valley, doors are opening.'); await say('There is a red coat on the vestry peg. You try it on, only to see. It fits.');
    await say('In the pocket there is a list. It is for next year. It is in your handwriting.');
  }
  try { localStorage.removeItem('long-eve'); } catch {}
  mode = 'end';
  await new Promise(r => setTimeout(r, 900)); await new Promise(r => onPress = k => k === 'a' && r()); onPress = null;
  await curtain(true); mixPalette(dawn = 0); title();
}

async function useItem() {
  for (;;) {
    const {pie, stub} = S.items, pick = await choose(`Pie: 18 health. Stub: 45 wax. (Wax now ${S.wax})`, [`Mince pie (${pie})`, `Candle stub (${stub})`, 'Close'], {cols: 1, cancel: true});
    if (pick === 2 || pick === -1) return false;
    if (pick === 0 && pie) { S.items.pie--; S.hp = Math.min(S.max, S.hp + 18); Sound.fx('heal'); await flash('Older than it should be. Still good.', 50); return true; }
    if (pick === 1 && stub) { S.items.stub--; S.wax = Math.min(100, S.wax + 45); Sound.fx('heal'); await flash('You press the stub on. The dark steps back.', 50); return true; }
    Sound.fx('no');
  }
}

async function satchel() {
  for (;;) {
    const pick = await choose(`Level ${S.lv}, ${S.xp}/${S.lv * 9} to the next. ${WEAPONS[S.weapon].name}. ${S.pence} pence.`, ['Eat or mend', 'What have I got?', 'Where to?', 'Close'], {cols: 2, cancel: true});
    if (pick === 0) { await useItem(); panel = null; }
    else if (pick === 1) {
      const got = Object.keys(PIECES).filter(k => S.flags[k]).map(k => PIECES[k]);
      if (S.wool && !S.flags.jumper) got.push(`${S.wool} of 3 balls of wool`); if (S.flags.jumper) got.push('a new jumper'); if (S.flags.letter) got.push('a letter from Nell');
      await say(got.length ? `You are carrying ${list(got)}.` : 'Nothing of note. Some string.');
    } else if (pick === 2) {
      const d = {clapper: 'the Yule Cat, west', rope: 'the grey mare, east', key: 'the Straw Goat, south'}, m = missing();
      await say(!S.flags.metPrior ? 'The Prior is up by the churchyard gate, north of the fire. He will know.' : m.length ? `From the village: ${list(m.map(k => d[k]))}.` : 'North, through the churchyard, to the church.');
    } else return;
  }
}
