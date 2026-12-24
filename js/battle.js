// Fights. Every fiend repeats a pattern, and always shows you the big blow a turn ahead.
//   hit: ordinary blow   wind: does nothing but warn   heavy: double, guard it   chill: drinks wax

const BESTIARY = {
  caroler: {name: 'Hollow Caroler', hp: 14, atk: 4, xp: 5, pence: 3, burn: 1, pattern: ['hit', 'wind', 'heavy'],
    hello: 'A Hollow Caroler. It has been on the first verse for nineteen days.',
    hit: 'It sings at you, flat.', wind: 'It draws a very long breath.', heavy: 'The high note!',
    speak: 'You come in on the harmony. It is so surprised that it loses its place.'},
  ginger: {name: 'Burnt Ginger', hp: 17, atk: 5, xp: 6, pence: 3, burn: .5, pattern: ['hit', 'hit', 'wind', 'heavy'],
    hello: 'Burnt Ginger. Somebody took a bite and thought better of it.',
    hit: 'It swings the good arm.', wind: 'It winds up the arm that is all charcoal.', heavy: 'The burnt arm comes round!',
    speak: 'You tell it that it smells lovely. It sniffs its own hand for a while.'},
  skater: {name: 'Drowned Skater', hp: 22, atk: 5, xp: 8, pence: 4, burn: 1.3, pattern: ['hit', 'chill', 'wind', 'heavy'],
    hello: 'The ice was not as thick as she had been told.',
    hit: 'Cold fingers.', chill: 'She breathes on your candle.', wind: 'She slides back under the ice.', heavy: 'She comes up beneath you!',
    speak: 'You ask who she was meeting. She looks back towards the shore.'},
  husk: {name: 'Corn Husk', hp: 22, atk: 7, xp: 8, pence: 4, burn: 2, pattern: ['hit', 'wind', 'heavy', 'hit'],
    hello: 'A Corn Husk climbs down off its pole.',
    hit: 'A slap of dry straw.', wind: 'It takes the sickle back, slowly.', heavy: 'The sickle!',
    speak: 'You compliment the hat. It takes the hat off to have a look at it.'},
  nutcracker: {name: 'Nutcracker', hp: 34, atk: 9, xp: 12, pence: 6, burn: 1.3, pattern: ['hit', 'wind', 'heavy', 'hit', 'hit'],
    hello: 'A Nutcracker, on guard. It is not especially interested in nuts.',
    hit: 'The sabre, by numbers.', wind: 'Its jaw drops open. It keeps on dropping.', heavy: 'CRACK!',
    speak: 'You shout "At ease!" and it is, for a moment.'},
  goat: {name: 'The Straw Goat', hp: 84, atk: 9, xp: 24, pence: 14, burn: 2, boss: true, pattern: ['hit', 'hit', 'wind', 'heavy'],
    hello: 'The village builds it every December. Nobody built this one.',
    hit: 'It butts you with a head like a hay bale.', wind: 'It paws the ground and lowers both horns.', heavy: 'It charges!',
    speak: 'You explain that you mean it no harm. You are holding a lit candle. It does not believe you.'},
  cat: {name: 'The Yule Cat', hp: 80, atk: 11, xp: 26, pence: 16, burn: .7, boss: true, pattern: ['hit', 'wind', 'heavy', 'hit', 'chill'],
    hello: 'It eats whoever got no new clothes for Christmas. It looks at your coat, which is nine years old.',
    hit: 'A paw as big as a door.', chill: 'It yawns. Your flame leans over.', wind: 'Its back end begins to wiggle.', heavy: 'It pounces!'},
  mari: {name: 'Mari Lwyd', hp: 86, atk: 11, xp: 26, pence: 16, burn: 1, boss: true, pattern: ['hit', 'wind', 'heavy', 'chill', 'hit'],
    hello: 'A mare\'s skull on a pole, under a bedsheet. There is nobody holding the pole.',
    hit: 'Snap go the teeth.', chill: 'She blows down her long nose at your candle.', wind: 'She rears up. All her bells go quiet.', heavy: 'She comes down on you!'},
  father: {name: 'Father Christmas', hp: 140, atk: 12, xp: 0, pence: 0, burn: 1, boss: true, pattern: ['hit', 'chill', 'wind', 'heavy', 'hit', 'wind', 'heavy'],
    hello: '"You should be asleep," says Father Christmas.',
    hit: 'He swings the sack. There is something heavy in it.', chill: '"No lights," he says. "Or I cannot come."', wind: 'He reaches down into the sack, up to the shoulder.', heavy: 'He finds what he was after!'},
};
const WEAPONS = [{name: 'Grave spade', dmg: 0}, {name: 'Iron poker', dmg: 3, cost: 14}, {name: 'Holly blade', dmg: 7, cost: 34}];
const RHYMES = [
  ['Open your door, for the night is long,', ['There is frost on the handle.', 'Go back to the stable where you belong.', 'I would rather keep it shut.']],
  ['I have teeth of bone and a ribbon crown,', ['And I have a broom that will put you down.', 'Your ribbons are very fine.', 'Nobody asked you to call.']],
  ['I will drink your cellar and eat your bread,', ['You will do no such thing.', 'The pantry is bare since Tuesday.', 'There is little enough to feed the dead.']],
];

let fight = null;

function backdrop(zone) {
  const s = new Surface(W, PANEL_Y), r = random(77);
  if (zone === 'nave') {
    s.clear('n'); for (let y = 0; y < 90; y += 9) for (let x = (y / 9 % 2) * 9; x < W; x += 18) s.rect(x, y, 17, 8, 'b');
    for (const x of [14, 92, 206]) { s.ell(x + 12, 20, 12, 18, 'k').rect(x, 20, 25, 48, 'k').ell(x + 12, 20, 10, 16, 'o').rect(x + 2, 20, 21, 46, 'o'); for (let i = 0; i < 16; i++) s.rect(x + 3 + r() * 16, 8 + r() * 54, 4, 4, 'rgay'[r() * 4 | 0]); s.rect(x + 12, 4, 1, 63, 'k').rect(x, 24, 25, 1, 'k').rect(x, 44, 25, 1, 'k'); }
    s.rect(0, 88, W, 20, 's').rect(0, 88, W, 1, 'k'); for (let x = -20; x < W; x += 24) s.line(120 + (x - 120) * .7, 89, x, 108, 'b');
    return s;
  }
  s.clear('n'); s.ell(76, 26, 17, 17, 'b').ell(76, 26, 14, 14, 's').ell(72, 22, 3, 2, 'b').ell(80, 31, 4, 3, 'b');
  for (let i = 0; i < 30; i++) s.px(r() * W, r() * 50, 'b');
  if (zone === 'mere') { for (let x = 0; x < W; x += 5) { const h = 5 + r() * 9; s.poly([x, 66 - h, x + 5, 68, x - 5, 68], 'e'); } s.rect(0, 67, W, 41, 's').rect(0, 67, W, 2, 'w'); for (let i = 0; i < 16; i++) { const x = r() * W, y = 72 + r() * 32; s.line(x, y, x + 10 + r() * 16, y + 4, i & 1 ? 'w' : 'b'); } }
  else if (zone === 'field') { s.poly([0, 62, 70, 54, 160, 62, 240, 52, 240, 108, 0, 108], 's').poly([0, 76, 120, 68, 240, 74, 240, 108, 0, 108], 'w'); for (let i = 0; i < 90; i++) { const y = 72 + r() * 34, x = r() * W; s.line(x, y, x + 1, y - 2 - (y - 70) / 8, r() < .5 ? 'a' : 't'); } s.line(16, 62, 16, 40, 'k', 2).line(8, 47, 24, 47, 'k', 2); }
  else {
    for (const [base, h, c, gap] of [[70, 44, 'e', 13], [84, 62, 'k', 27]]) for (let x = r() * 9; x < W + 10; x += gap + r() * 8) { const H1 = h * (.7 + r() * .5); for (let t = 0; t < 4; t++) s.poly([x, base - H1 + t * H1 * .2, x + 5 + t * 2.4, base - H1 * .62 + t * H1 * .2, x - 5 - t * 2.4, base - H1 * .62 + t * H1 * .2], c); }
    s.poly([0, 78, 80, 72, 170, 77, 240, 70, 240, 108, 0, 108], 'w'); for (let i = 0; i < 12; i++) { const x = r() * W, y = 84 + r() * 22; s.curve(x, y, x + 8, y - 3, x + 18, y, 's'); }
  }
  return s;
}

function drawFight(s) {
  const f = fight, jx = f.jolt ? (f.jolt-- % 4 < 2 ? 3 : -3) : 0, kx = f.shake ? (f.shake-- % 4 < 2 ? 2 : -2) : 0;
  s.clear('k').blit(f.back, kx, 0);
  if (!f.gone) {
    const bob = Math.round(Math.sin(clock / 26) * 1.4) + 1, lunge = f.lunge ? Math.round(Math.sin((1 - --f.lunge / 18) * Math.PI) * 16) : 0;
    s.blit(PORTRAIT[f.id], 122 + jx + kx - lunge, 4 + bob + (f.sink = f.dying ? f.sink + 3 : 0) + lunge / 3, {solid: f.white ? (f.white--, 'w') : null});
  }
  const top = 108 - 14 - Math.round(S.wax * .42), lit = S.wax > 0;
  s.rect(26 + kx, top, 13, 108 - top, 'p').rect(26 + kx, top, 3, 108 - top, 'w').rect(35 + kx, top, 4, 108 - top, 'a').curve(27 + kx, top + 2, 25 + kx, top + 6, 26 + kx, top + 12, 'w', 3, 2);
  relight(s, [[33, top - 6, (lit ? 190 + S.wax * 2.4 : 95) + Math.sin(clock / 5) * 3 + (f.flare ? f.flare-- * 6 : 0)]], f.flare ? .5 : .1, 0, PANEL_Y);
  s.poly([18, 108, 20, 96, 27, 91, 42, 92, 46, 97, 46, 108], 'k').poly([20, 108, 21, 98, 28, 93, 41, 94, 44, 98, 44, 108], 'f'); for (let i = 0; i < 3; i++) s.line(27, 97 + i * 4, 44, 97 + i * 4, 't');
  if (lit) { const w = Math.sin(clock / 6) * 1.5, h = f.flare ? 22 : 11; s.line(32, top - 3, 32, top, 'k').poly([28, top - 4, 30 + w, top - h, 32 + w, top - h - 4, 35, top - 8, 36, top - 4, 32, top - 1], 'a').poly([30, top - 4, 32 + w * .6, top - h, 35, top - 4, 32, top - 2], 'y').ell(32, top - 4, 1.5, 2, 'w'); }
  for (const p of f.sparks) { p.x += p.vx; p.y += p.vy; p.vy += .06; p.t--; s.rect(p.x, p.y, 2, 2, p.c); } f.sparks = f.sparks.filter(p => p.t > 0);
  const label = (str, x, y, c, font) => { for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) text(s, str, x + a, y + b, 'k', font); text(s, str, x, y, c, font); };
  label(BESTIARY[f.id].name, 6, 0, 'w', BLACK); meter(s, 6, 20, 84, f.hp / f.max, 'r');
  s.rect(51, 86, 58, 20, 'k'); text(s, `${S.hp}/${S.max}`, 54, 88, 'w'); meter(s, 54, 98, 52, S.hp / S.max, 'r');
  if (f.steady) text(s, 'set', 91, 88, 'y');
  if (f.pop) { label(f.pop.str, f.pop.x, f.pop.y - (26 - f.pop.t) / 2, f.pop.c, f.pop.font); if (!--f.pop.t) f.pop = null; }
  if (f.swing) {
    knitPanel(s); text(s, 'Strike as the bell crosses the middle', 9, PANEL_Y + 12, 'w');
    const y = PANEL_Y + 31, z = f.swing.zone; s.rect(20, y, 200, 9, 'k').rect(120 - 34, y + 1, 68, 7, 'a').rect(120 - z, y + 1, z * 2, 7, 'y');
    const x = 120 + f.swing.x * 96; s.ell(x, y + 1, 5, 6, 'w').rect(x - 6, y + 6, 13, 3, 'w').ell(x, y + 11, 2, 2, 's').ell(x, y + 1, 2, 3, 's');
  }
}
const sparks = (x, y, c, n = 18) => { for (let i = 0; i < n; i++) fight.sparks.push({x, y, vx: (Math.random() - .5) * 4, vy: -Math.random() * 3, t: 20 + Math.random() * 20, c}); };

// one swing of the bell: 1.6 for dead centre, 1 for near enough, .5 otherwise
function swing() {
  return new Promise(r => {
    const t0 = clock, speed = BESTIARY[fight.id].boss ? .085 : .072;
    panel = null; fight.swing = {x: -1, zone: S.wax > 15 ? 10 : 6};
    const step = () => { if (!fight.swing) return; fight.swing.x = -Math.cos((clock - t0) * speed); if ((clock - t0) * speed > Math.PI * 4) end('miss'); };
    const end = k => { if (k !== 'a' && k !== 'miss') return; if (clock - t0 < 6) return; const d = Math.abs(fight.swing.x * 96), z = fight.swing.zone; fight.swing = null; fight.step = null; onPress = null; open([], {auto: true}); r(k === 'miss' ? .5 : d <= z ? 1.6 : d <= 34 ? 1 : .5); };
    fight.step = step; onPress = end;
  });
}

async function battle(id) {
  const e = BESTIARY[id], zone = S.map === 'nave' ? 'nave' : hero.x >= 40 && hero.y > 12 ? 'mere' : hero.y >= 36 ? 'field' : 'wood';
  Sound.play(e.boss ? 'boss' : 'fight'); await curtain(true);
  fight = {id, hp: e.hp, max: e.hp, back: backdrop(zone), sparks: [], turn: 0, spoken: 0, sink: 0};
  mode = 'fight'; await curtain(false);
  await say(e.hello);
  let end = null, idle = 0, tip = '', last = 0;

  const wound = async (n, crit) => {
    n = Math.max(1, Math.round(n)); fight.hp = Math.max(0, fight.hp - n); fight.white = 5; fight.jolt = 14;
    fight.pop = {str: String(n), x: 172, y: 40, t: 26, c: crit ? 'y' : 'w', font: BLACK}; sparks(176, 54, crit ? 'y' : 'w', crit ? 26 : 12);
    Sound.fx(crit ? 'crit' : 'hit'); await frames(26);
  };
  const suffer = async n => {
    n = Math.max(1, Math.round(n)); S.hp = Math.max(0, S.hp - n); fight.shake = 14; fight.pop = {str: '-' + n, x: 58, y: 66, t: 26, c: 'r', font: BLACK};
    Sound.fx('hurt'); await frames(24);
  };

  while (!end) {
    const move = e.pattern[fight.turn % e.pattern.length];
    const pick = await choose(tip || (move === 'heavy' ? 'It is about to do something dreadful.' : 'What will you do?'), ['Strike', 'Burn', 'Guard', 'Speak', 'Satchel', 'Run'], {cols: 3, sel: last});
    tip = ''; last = pick; let guarded = false;
    if (pick === 0) {
      const m = await swing(), power = (S.atk + WEAPONS[S.weapon].dmg + Math.random() * 2 - 1) * m * (fight.steady ? 1.5 : 1); fight.steady = false;
      open([m > 1 ? 'Dead centre!' : m === 1 ? 'A fair hit.' : 'It only glances.'], {auto: true, shown: 99}); await wound(power, m > 1); await frames(12);
    } else if (pick === 1) {
      if (S.wax < 12) { tip = 'Not enough candle left to spare.'; Sound.fx('no'); continue; }
      S.wax -= 12; fight.flare = 22; Sound.fx('fire'); open(['You put the candle to it.'], {auto: true, shown: 99});
      for (let i = 0; i < 4; i++) { sparks(150 + i * 12, 70 - i * 6, i & 1 ? 'y' : 'a', 9); await frames(5); }
      await wound((6 + S.lv) * e.burn * (fight.steady ? 1.5 : 1), e.burn > 1.5); fight.steady = false;
      await flash(e.burn > 1.5 ? 'It goes up like, well, like straw.' : e.burn < 1 ? 'It hardly notices.' : 'It does not care for that.', 50);
    } else if (pick === 2) { guarded = true; fight.steady = true; await flash('You set your feet and wait for it.', 40); }
    else if (pick === 3) { const r = await speak(id, e, suffer, wound); if (r === 'over') end = 'spared'; else if (r === 'idle') idle = 1; else if (r === 'busy') { fight.turn++; if (S.hp <= 0) end = 'dead'; if (fight.hp <= 0) end = 'won'; continue; } }
    else if (pick === 4) { if (!await useItem()) continue; }
    else if (pick === 5) {
      if (e.boss) { await flash('There is no getting round it.', 50); }
      else if (Math.random() < .7) { await flash('You leave, quickly.', 46); end = 'fled'; } else await flash('Your boots slip.', 46);
    }
    if (fight.hp <= 0 && !end) end = 'won';
    if (end) break;

    if (idle) { idle = 0; await flash('It misses its turn.', 44); fight.turn++; continue; }
    fight.turn++;
    await flash(e[move], move === 'wind' ? 62 : 48);
    if (move === 'wind') continue;
    fight.lunge = 18; await frames(9);
    if (move === 'chill') { const n = Math.min(S.wax, guarded ? 5 : 14); S.wax -= n; Sound.fx('out'); await flash(n ? 'Your candle gutters. Some of the wax is gone.' : 'There is no flame left to blow at.', 54); await suffer(e.atk * .5 * (guarded ? .3 : 1)); }
    else { const soft = id === 'cat' && S.flags.jumper ? .6 : 1; await suffer((e.atk * (move === 'heavy' ? 2 : 1) + Math.random() * 2 - 1) * (guarded ? .25 : 1) * soft); }
    if (S.hp <= 0) end = 'dead';
    if (id === 'father' && !end && !fight.pleaded && fight.hp < fight.max / 2) { fight.pleaded = true; await say(S.flags.letter ? 'He stops for breath. He is looking at your satchel, where the corner of an envelope shows.' : 'He stops for breath. He looks, for a moment, extremely old.'); }
  }

  if (end === 'won') {
    fight.dying = true; Sound.fx('out'); await frames(40); fight.gone = true; S.kills++;
    if (id !== 'father') {
      await say(`${e.name} is finished. You find ${e.pence} pence in the snow.`); await earn(e);
    }
  } else if (end === 'spared' && id !== 'father') { S.kind++; await earn(e); }
  if (end === 'dead') { await say('Your candle goes out.'); }
  await curtain(true); fight = null; mode = 'world'; panel = null;
  if (end !== 'dead') { Sound.play(S.map === 'nave' ? 'church' : 'night'); await curtain(false); }
  return end;
}

async function earn(e) {
  S.pence += e.pence; S.xp += e.xp;
  while (S.xp >= S.lv * 9) { S.xp -= S.lv * 9; S.lv++; S.max += 5; S.atk++; S.hp = Math.min(S.max, S.hp + 12); Sound.fx('get'); await say(`You feel hardier. Level ${S.lv}: more health, a stronger arm.`); }
}

async function speak(id, e, suffer, wound) {
  if (id === 'cat') {
    if (!S.flags.jumper) { await say('You tell it that you were just leaving. It looks at your coat again, and licks its teeth. If only you had something new to wear.'); return; }
    await say('You open your coat. It leans in and sniffs the jumper: this year\'s wool, this year\'s knitting. There is a robin on it.');
    await say('It sits down, deeply disappointed. Then it hacks, twice, and coughs something iron onto the snow.'); return 'over';
  }
  if (id === 'mari') {
    const [line, replies] = RHYMES[fight.spoken];
    const n = await choose('"' + line + '"', replies, {cols: 1, name: 'Mari Lwyd'});
    const good = [1, 0, 2][fight.spoken];
    if (n !== good) { await say('That does not even rhyme. The jaw snaps shut on your sleeve.'); fight.lunge = 18; await suffer(e.atk * 1.3); return 'busy'; }
    fight.spoken++; await flash(['The skull tips to one side.', 'Her bells shiver. That one stung.', 'She has no answer to that.'][fight.spoken - 1], 60); await wound(fight.max * .12, true);
    if (fight.hp <= 0) return 'busy';
    if (fight.spoken < 3) return 'busy';
    await say('By the rules, which are older than the church, she has lost. She bows, slips her reins, and lets them fall at your feet.'); return 'over';
  }
  if (id === 'father') {
    if (!S.flags.letter) { await say('"Everybody wants something," he says. "Did nobody write?"'); return; }
    if (fight.hp > fight.max / 2) { await say('You hold out the letter. He is too busy to read it. You will have to slow him down first.'); return; }
    await say('You hold out the letter. He wipes his spectacles for quite some time before he takes it.');
    await say('"Dear Father Christmas. You do not have to bring me anything. Mam says you must be very tired. You can stop now if you like. Love, Nell."');
    await say('He reads it again. Then he sits down in the front pew, all at once, like a man putting down a sack.'); return 'over';
  }
  if (fight.spoken || e.boss) { await say(e.boss ? e.speak : 'It will not fall for that again.'); return; }
  fight.spoken = 1; await say(e.speak); return 'idle';
}
