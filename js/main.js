let dawn = 0;
let S, mode = 'title', busy = false, shut = 0, shutTo = 0, quake = 0, pickTitle = null;

const fresh = () => ({map: 'parish', x: 30, y: 28, hp: 26, max: 26, atk: 5, lv: 1, xp: 0, wax: 80, pence: 5, weapon: 0, wool: 0, items: {pie: 2, stub: 1}, flags: {}, dead: [], rest: {map: 'parish', x: 30, y: 27}, steps: 0, kills: 0, kind: 0, deaths: 0});
function save() { try { localStorage.setItem('long-eve', JSON.stringify({...S, x: hero.x, y: hero.y})); } catch {} }
function stored() { try { return JSON.parse(localStorage.getItem('long-eve')); } catch { return null; } }

const DIRS = {up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0]};
const hero = {
  x: 0, y: 0, px: 0, py: 0, dir: 'down', t: 0, foot: 0,
  put(x, y) { this.x = x; this.y = y; this.px = x * 16; this.py = y * 16; this.t = 0; },
  sprite() { const f = heroFrames[this.dir === 'up' || this.dir === 'down' ? this.dir : 'side']; return f[this.t > 2 ? 1 + this.foot : 0]; },
};

// every scripted thing goes through here, so the world holds still while it runs
async function script(fn) { if (busy) return; busy = true; held.clear(); try { await fn(); } finally { busy = false; if (mode === 'world') onPress = worldKey; } }
const curtain = async close => { shutTo = close ? 1 : 0; while (shut !== shutTo) await frames(1); };
async function travel(map, x, y, dir) { await curtain(true); S.map = map; hero.put(x, y); hero.dir = dir; populate(); Sound.play(map === 'nave' ? 'church' : 'night'); await curtain(false); }

const solidActor = (x, y) => actors.find(a => a.solid && a.x === x && a.y === y);
function worldKey(k) {
  if (mode !== 'world' || busy) return;
  if (k === 'b') return script(satchel);
  if (k === 'a' && !hero.t) { const [dx, dy] = DIRS[hero.dir], a = solidActor(hero.x + dx, hero.y + dy); if (a) script(() => meet(a)); }
}
async function meet(a) {
  if (!a.fiend) return a.act();
  const end = await battle(a.fiend);
  if (end === 'dead') return perish();
  if (end === 'fled') { a.daze = 6; return; }
  S.dead.push(a.id); actors = actors.filter(o => o !== a);
}

function walk() {
  if (hero.t) {
    const [dx, dy] = DIRS[hero.dir]; hero.t--;
    hero.px = hero.x * 16 - dx * hero.t * 2; hero.py = hero.y * 16 - dy * hero.t * 2;
    if (hero.t) return; hero.foot ^= 1; arrive(); if (busy || hero.t) return;
  }
  const dir = [...held].reverse().find(k => DIRS[k]); if (!dir) return;
  hero.dir = dir; const [dx, dy] = DIRS[dir], x = hero.x + dx, y = hero.y + dy, a = solidActor(x, y);
  if (a) { if (a.fiend) script(() => meet(a)); return; }
  if (blocked(MAPS[S.map], x, y)) return;
  hero.x = x; hero.y = y; hero.t = 8;
}
function arrive() {
  S.steps++;
  const nearFire = actors.some(a => a.fire && Math.abs(a.x - hero.x) + Math.abs(a.y - hero.y) < 5);
  if (!nearFire) {
    if (S.wax > 0) { if (S.steps % 3 === 0 && --S.wax === 0) { Sound.fx('out'); script(() => say('The candle is finished. Without it the cold will have you. Get to a brazier.')); return; } }
    else if (S.steps % 4 === 0) { S.hp--; Sound.fx('no'); if (S.hp <= 0) { script(async () => { await say('You sit down in the snow for a moment. Only for a moment.'); await perish(); }); return; } }
  }
  const loot = actors.find(a => a.pick && a.x === hero.x && a.y === hero.y);
  if (loot) { actors = actors.filter(a => a !== loot); script(() => loot.pick(loot)); return; }
  for (const f of actors.filter(a => a.fiend)) {
    if (f.daze) { f.daze--; continue; }
    const dx = hero.x - f.x, dy = hero.y - f.y, d = Math.abs(dx) + Math.abs(dy); let mx = 0, my = 0;
    if (d <= 5 && Math.random() < .62) { if (Math.abs(dx) > Math.abs(dy)) mx = Math.sign(dx); else my = Math.sign(dy); }
    else if (Math.random() < .25) [mx, my] = Object.values(DIRS)[Math.random() * 4 | 0];
    if (!mx && !my) continue;
    const x = f.x + mx, y = f.y + my;
    if (x === hero.x && y === hero.y) { script(() => meet(f)); return; }
    if (blocked(MAPS[S.map], x, y) || actors.some(a => a.x === x && a.y === y) || Math.abs(x - f.home[0]) + Math.abs(y - f.home[1]) > 6) continue;
    f.x = x; f.y = y; f.flip = mx < 0;
  }
}

// ---------------------------------------------------------------- title and last page

const VISTA = (() => {
  const s = new Surface(W, H, C.n), r = random(31);
  for (let i = 0; i < 60; i++) s.px(r() * W, r() * 90, 'b');
  s.ell(178, 62, 35, 35, 'b').ell(178, 62, 31, 31, 's').ell(178, 62, 27, 27, 'w').ell(168, 54, 5, 4, 's').ell(186, 70, 7, 5, 's').ell(180, 48, 3, 2, 's').ell(166, 72, 3, 3, 's');
  for (let x = -4; x < W + 6; x += 5 + r() * 5) { const h = 9 + r() * 16, b = 116 + Math.sin(x / 34) * 6; s.poly([x, b - h, x + 6, b + 4, x - 6, b + 4], 'e'); }
  s.poly([0, 124, 60, 114, 130, 118, 178, 104, 240, 116, 240, 160, 0, 160], 's');
  // church on the hill
  s.rect(166, 88, 36, 20, 'k').poly([164, 88, 170, 78, 200, 78, 206, 88], 'n').rect(158, 74, 13, 34, 'k').poly([164.5, 50, 173, 76, 156, 76], 'k').rect(164, 44, 1, 8, 'k').rect(162, 46, 5, 1, 'k'); s.rect(162, 80, 5, 8, 'n').rect(177, 94, 3, 6, 'r').rect(185, 94, 3, 6, 'r').rect(193, 94, 3, 6, 'r');
  s.poly([0, 138, 90, 128, 160, 137, 240, 126, 240, 160, 0, 160], 'w'); for (let i = 0; i < 14; i++) { const x = r() * W, y = 140 + r() * 18; s.curve(x, y, x + 9, y - 3, x + 20, y, 's'); }
  // cottages, one window each
  for (const [x, y] of [[96, 122], [118, 126], [214, 118]]) s.rect(x, y, 15, 9, 'k').poly([x - 2, y, x + 3, y - 6, x + 12, y - 6, x + 17, y], 's').rect(x + 9, y + 3, 3, 3, 'y');
  // the hanging tree, decorated
  s.curve(34, 160, 26, 110, 40, 62, 'k', 12, 5).curve(38, 76, 60, 62, 88, 70, 'k', 5, 2).curve(34, 96, 12, 80, 4, 58, 'k', 5, 1).curve(40, 64, 40, 54, 54, 46, 'k', 4, 1).curve(39, 66, 26, 54, 24, 46, 'k', 3, 1).curve(62, 67, 74, 58, 80, 57, 'k', 2, 1).curve(14, 76, 6, 78, 1, 74, 'k', 2, 1);
  s.curve(40, 72, 60, 59, 88, 67, 'w', 1).curve(30, 92, 14, 80, 5, 60, 'w', 1);
  for (const [x, y, l, c] of [[86, 71, 12, 'r'], [74, 67, 20, 'y'], [61, 68, 10, 'g'], [4, 60, 13, 'r'], [16, 83, 11, 'y'], [54, 47, 8, 'r'], [24, 47, 9, 'g']]) { s.line(x, y, x, y + l, 'p').ell(x, y + l + 3, 3, 3, c).rect(x - 1, y + l - 1, 3, 1, 'a').px(x - 1, y + l + 2, 'w'); }
  return s;
})();
function lettering(s, str, x, y, c) { for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (Math.abs(i) + Math.abs(j) < 4) text(s, str, x + i, y + j, 'k', TITLE); text(s, str, x, y, c, TITLE); }
function drawTitle(s) {
  s.blit(VISTA, 0, 0); s.blit(heroFrames.up[0], 132, 132);
  relight(s, [[140, 140, 34 + Math.sin(clock / 6) * 2], [178, 62, 76], [106, 126, 16], [128, 130, 16]], .9);
  lettering(s, 'The Long Eve', 11, 0, 'w'); snowfall(s);
}
function drawEnd(s) {
  s.blit(VISTA, 0, 0);
  const line = (t, y) => { const x = Math.round((W - textWidth(t)) / 2); for (const [a, b] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) text(s, t, x + a, y + b, 'k'); text(s, t, x, y, 'w'); };
  lettering(s, 'Dawn', Math.round((W - textWidth('Dawn', TITLE)) / 2), 4, 'y');
  line(S.ending === 'letter' ? 'The letter was delivered.' : 'The coat has a new owner.', 50);
  const tally = `${S.steps} steps. ${S.kills} laid to rest. ${S.kind} talked round.`; text(s, tally, W - 6 - textWidth(tally), 136, 'k'); centred(s, S.ending === 'letter' ? 'Merry Christmas.' : 'There may have been a kinder way.', 147, 'o');
}

function title() {
  mode = 'title'; Sound.play('title'); shutTo = 0; const old = stored();
  script(async () => {
    await new Promise(r => onPress = k => k === 'a' && r()); await frames(1);
    const pick = old ? await choose('', ['Carry on', 'Begin again'], {cols: 1}) : 1;
    await curtain(true); S = {...fresh(), ...(pick === 0 ? old : {})}; hero.put(S.x, S.y); hero.dir = 'down'; populate(); mode = 'world'; panel = null; Sound.play(S.map === 'nave' ? 'church' : 'night'); await curtain(false);
    if (pick !== 0) { await say('It is Christmas Eve. It has been Christmas Eve for nineteen days.'); await say('You dig the graves here and you ring the bell. The bell has stopped, so you have mostly been digging.'); await say('The Prior has sent for you. He is up the road to the north, by the churchyard gate.'); }
  });
}

// ---------------------------------------------------------------- loop

function tick() {
  clock++; tickWaits(); tickPanel(); if (shut !== shutTo) shut = Math.max(0, Math.min(1, +(shut + (shutTo > shut ? .0625 : -.0625)).toFixed(4)));
  if (mode === 'world') { if (!busy) walk(); for (const a of actors) { a.px += Math.sign(a.x * 16 - a.px) * Math.min(2, Math.abs(a.x * 16 - a.px)); a.py += Math.sign(a.y * 16 - a.py) * Math.min(2, Math.abs(a.y * 16 - a.py)); } }
  if (fight?.step) fight.step();
}
function draw3d() {
  const v = {world: WorldView, fight: FightView}[mode] || VistaView;
  v.sync(); Stage.render(v.scene, v.camera, {...v.opts(), wipe: shut});
}
function draw() {
  if (Stage.ready) return draw3d();
  if (mode === 'title') { drawTitle(screen); if (!panel && clock & 32) { const t = matchMedia('(pointer: coarse)').matches ? 'Tap to begin' : 'Press Z to begin'; const x = (W - textWidth(t)) / 2 | 0; for (const [a, b] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) text(screen, t, x + a, 149 + b, 'k'); text(screen, t, x, 149, 'y'); } }
  else if (mode === 'world') { drawWorld(screen); drawHud(screen); }
  else if (mode === 'fight') drawFight(screen);
  else if (mode === 'end') drawEnd(screen);
  else { screen.blit(VISTA, quake ? (quake-- & 2) - 1 : 0, 0); snowfall(screen, 40); }
  drawPanel(screen);
  if (shut) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (BAYER[(y >> 2 & 3) * 4 + (x >> 2 & 3)] < shut) screen.d[y * W + x] = 0;
  present();
}

const KEYMAP = {ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right', KeyZ: 'a', Enter: 'a', Space: 'a', KeyX: 'b', Escape: 'b', Backspace: 'b'};
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'KeyM') return Sound.toggle();
  const k = KEYMAP[e.code]; if (!k) return; e.preventDefault(); if (e.repeat) return;
  held.delete(k); held.add(k); press(k);
});
addEventListener('keyup', e => held.delete(KEYMAP[e.code]));
addEventListener('blur', () => held.clear());

function boot() {
  const canvas = document.querySelector('#ui'); openScreen(canvas);
  canvas.addEventListener('pointerdown', () => press('a'));
  for (const b of document.querySelectorAll('[data-key]')) {
    const k = b.dataset.key, up = () => { held.delete(k); b.classList.remove('down'); };
    b.addEventListener('pointerdown', e => { e.preventDefault(); if (k === 'mute') return Sound.toggle(); b.setPointerCapture(e.pointerId); held.add(k); b.classList.add('down'); press(k); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, up);
    b.addEventListener('contextmenu', e => e.preventDefault());
  }
  knitBackground(); if (Stage.init(document.querySelector('#stage'))) { for (const v of [WorldView, FightView, VistaView]) v.init(); addEventListener('resize', Stage.resize); }
  title();
  let last = performance.now(), owed = 0;
  requestAnimationFrame(function loop(now) {
    owed = Math.min(owed + (now - last) * .06, 5); last = now;
    let ran = false; while (owed >= 1) { tick(); owed--; ran = true; }
    Stage.time = now / 1000; if (ran) draw(); requestAnimationFrame(loop);
  });
}

// The page behind the screen is a jumper. Each character is one stitch.
function knitBackground() {
  const rows = [
    '................................', 'r...r...r...r...r...r...r...r...', '.r.r.r.r.r.r.r.r.r.r.r.r.r.r.r.r', '..r...r...r...r...r...r...r...r.', '................................',
    '................................', '.....ppppp..............g.......', '....ppppppp............ggg......', '....p..p..p............ggg......', '....p..p..p...........ggggg.....', '....ppp.ppp............ggg......', '.....ppppp............ggggg.....', '.....p.p.p...........ggggggg....', '......................ggggg.....', '...pp.....pp.........ggggggg....', '.....pp.pp..........ggggggggg...', '.......p................p.......', '.....pp.pp..............p.......', '...pp.....pp....................',
    '................................', '................................', '..r...r...r...r...r...r...r...r.', '.r.r.r.r.r.r.r.r.r.r.r.r.r.r.r.r', 'r...r...r...r...r...r...r...r...', '................................',
    ...Array(6).fill('................................')];
  const c = document.createElement('canvas'), sw = 6, sh = 5, col = {'.': ['#3a0f1b', '#300b16'], r: ['#7a1f2c', '#661722'], p: ['#9a8a6c', '#83745a'], g: ['#2c5140', '#234234']};
  c.width = rows[0].length * sw; c.height = rows.length * sh; const g = c.getContext('2d'); g.fillStyle = '#23070f'; g.fillRect(0, 0, c.width, c.height);
  rows.forEach((r, y) => [...r].forEach((k, x) => { const [a, b] = col[k]; for (let i = 0; i < 3; i++) { g.fillStyle = a; g.fillRect(x * sw + i, y * sh + i - 1, 1, 4); g.fillStyle = b; g.fillRect(x * sw + 5 - i, y * sh + i - 1, 1, 4); } }));
  document.body.style.backgroundImage = `url(${c.toDataURL()})`;
}
boot();
