// Small sprites and scenery. Letters are the palette keys in gfx.js.

const LEGS = [
  ['....kuuuuuuk....', '....kuukkuuk....', '....kkkk.kkkk...'],
  ['....kuuuuuuk....', '....kkk.kuuk....', '.........kkk....'],
  ['....kuuuuuuk....', '....kuuk.kkk....', '....kkk.........']];
const SIDELEGS = [
  ['.....kuuuuk.....', '.....kuuuk......', '.....kkkkk......'],
  ['.....kuuuuuk....', '....kuukkuuk....', '....kkk..kkk....'],
  ['.....kuuuuk.....', '......kuuk......', '......kkkk......']];

const SEXTON = {
  down: [
    '......kkkk......',
    '.....kuuutk.....',
    '.....kuuttk.....',
    '..kkkkooookkkk..',
    '..kuuuuuuuuttk..',
    '...kkfkffkfkk...',
    '....kffffffk....',
    '....krrrrrrk....',
    '...kgorrrrogk...',
    '..kggggrrgggpk..',
    '..kegggrrggkyk..',
    '..kfkgggogkpwk..',
    '...kkeggggkfk...'],
  up: [
    '......kkkk......',
    '.....kuuutk.....',
    '.....kuuttk.....',
    '..kkkkooookkkk..',
    '..kuuuuuuuuttk..',
    '...kkttttttkk...',
    '....ktttuutk....',
    '....krrrrrrk....',
    '...kgorrrrogk...',
    '..kgggggggggpk..',
    '..kegggggggkgk..',
    '..kfkgggggkkfk..',
    '...kkegggek.k...'],
  side: [
    '......kkkk......',
    '.....kuuutk.....',
    '.....kuuttk.....',
    '...kkkoooookkk..',
    '...kuuuuuuuttk..',
    '....kttffkfk....',
    '....kttffffk....',
    '....krrrrrrk....',
    '...krogggggk.ky.',
    '..krrkggggggkpk.',
    '..kok.keggggfwk.',
    '...k..kegggkkk..',
    '......kegggk....'],
};
const heroFrames = {};
for (const d in SEXTON) heroFrames[d] = (d === 'side' ? SIDELEGS : LEGS).map(l => sprite([...SEXTON[d], ...l]));

const PEOPLE = {
  agnes: sprite([
    '................', '......kkkk......', '....kkbbbbkk....', '....kbbbbbbk....', '...kbbssssbbk...', '...kbsfffsbbk...',
    '...kbfkffkfbk...', '...kbffffffbk...', '...kkbffffbkk...', '..kobbbkkbbbok..', '..koobbwwbbook..', '..kookwrrwkook..',
    '...kfwrrrrwfk...', '...kookwwkook...', '...koooooooook..', '...kkkkkkkkkkk..']),
  nell: sprite([
    '................', '................', '................', '................', '......kkkk......', '.....krwwrk.....',
    '....krrrrrrk....', '....kwwwwwwk....', '....kakffkak....', '....kaffffak....', '.....kkffkk.....', '....kllllllk....',
    '...kflllllwwk...', '...kkllllkwwk...', '....kllllkkk....', '....kukkuk......']),
  tinker: sprite([
    '.....kkkkkk.....', '....kaaaaaak....', '....kttttttk....', '..kkkkkkkkkkkk..', '....kfkffkfk....', '....kffffffk....',
    '....kuuuuuuk....', '...kkuuuuuukk...', '..kttkuuuukttk..', '.kttttkuukttttk.', '.ktyttttttttstk.', '.kfktyttttsttfk.',
    '..kkttttttttkk..', '...kttttttttk...', '....kuukkuuk....', '....kkkk.kkkk...']),
  prior: sprite([
    '................', '......kkkk......', '....kkttttkk....', '....ktffffuk....', '....kfkffkfk....', '....kffffffk....',
    '....kffkkffk....', '...kkkffffkkk...', '..knnnkkkknnnk..', '..knnnnyynnnnk..', '..knknyyyynknk..', '..kfknnyynnkfk..',
    '...kknnyynnkk...', '...knnnnnnnnk...', '...knnnnnnnnk...', '...kkkkkkkkkk...']),
};

const FIENDS = {
  caroler: sprite([
    '......kkkk......', '.....kggggk.....', '....kggggegk....', '....kgkkkkek....', '...kgkkkkkkek...', '...kgkwkkwkek...',
    '...kgkkyykkek...', '...kggkaakeek...', '...krrrkkrrok...', '..kggrrrrooeek..', '..kgpppkppppek..', '..kfpkpkpkppfk..',
    '...kpppkppppk...', '...kgggggeeek...', '...kggggggeek...', '....kkkkkkkk....']),
  ginger: sprite([
    '.....kkkkk......', '....kaaaaak.k...', '...kaaaaaakk....', '...kawaawatk....', '...kaaaaaatk....', '...kawwwwatk....',
    '....kaaaatk.....', '..kkktaatkkkk...', '.kaaaaraaaaatk..', '.kwaaaaaaaawuk..', '..kkkaraakkkk...', '....kaaaatk.....',
    '...kaaaaaatk....', '...kaakkaatk....', '..kwwtk.kwutk...', '..kkkk...kkk....']),
  skater: sprite([
    '.....kkkkkk.....', '....knnnnnnk....', '...knnbbbbnnk...', '...knbssssbnk...', '...knskssksnk...', '...knskssksnk...',
    '...knssssssnk...', '...knbskksbnk...', '..knnkssssknnk..', '..knbbbssbbbnk..', '.ksbkbbbbbbkbsk.', '.kwk.kbbbbk.kwk.',
    '.k.k.kbbbbk.k.k.', '....knbbbbnk....', '...kkkkkkkkkk...', '..kkkkkkkkkkkk..']),
  husk: sprite([
    '......kkkk......', '.....kuuuuk.....', '...kkuuuuuukk...', '....kppppptk....', '....kpkppktk....', '....kppppptk....',
    '....ktktktkk....', '..y.kkrrrrkk.y..', '.yaykoooooukyay.', '..yaaoorooouaay.', '.yaykoooooukyay.', '..k.kooroouk.k..',
    '....kooooouk....', '.....yayayk.....', '......ytay......', '.......kk.......']),
  nutcracker: sprite([
    '.....kkkkkk.....', '.....knnnnk.....', '.....knnnnk.....', '.....kyyyyk.....', '....kkffffkk....', '....kwkffkwk....',
    '....kffrrffk....', '....kwwwwwwk....', '....kkwkwkwk....', '...kywwwwwwyk...', '..krrkwwwwkrrk..', '..krkrryyrrkrk..',
    '..kfkkkyykkkfk..', '....knnnnnnk....', '....knnkknnk....', '....kkkk.kkk....']),
};

// ---------------------------------------------------------------- ground

const rnd = random(1225);
function ground(base, n, bits) {
  const s = new Surface(16, 16, C[base]);
  for (let i = 0; i < n; i++) s.px(rnd() * 16, rnd() * 16, bits[Math.floor(rnd() * bits.length)]);
  return s;
}
const variants = (n, f) => Array.from({length: n}, (_, i) => f(i));
function drift(s) { const x = rnd() * 9, y = 3 + rnd() * 10; s.curve(x, y, x + 4, y - 2, x + 7, y, 's'); s.px(x + 2, y + 1, 's'); return s; }

const GROUND = {
  '.': variants(6, i => { const s = ground('w', 3, 's'); return i < 4 ? drift(s) : s; }),
  ',': variants(4, () => {
    const s = ground('s', 14, 'wwb');
    for (let i = 0; i < 3; i++) { const x = rnd() * 12, y = rnd() * 13; s.rect(x, y, 2, 3, 'b').rect(x, y - 1, 2, 1, 'w'); }
    return s;
  }),
  '~': variants(4, i => {
    const s = ground('s', 4, 'w');
    if (i < 3) { const x = rnd() * 8, y = rnd() * 10; s.line(x, y, x + 5, y + 4, 'w').line(x + 5, y + 4, x + 4, y + 8, 'b').line(x + 1, y + 1, x + 6, y + 5, 'b'); }
    return s;
  }),
  o: variants(2, () => { const s = ground('n', 0, 'b'); s.rect(3, 5, 5, 1, 'b').rect(8, 11, 4, 1, 'b'); return s; }),
  w: variants(3, () => {
    const s = ground('w', 5, 's');
    for (let x = 2; x < 16; x += 5) for (let y = 4; y < 16; y += 7) { const j = rnd() * 2 | 0; s.line(x + j, y, x + j, y - 3, 'a').px(x + j + 1, y - 2, 'y'); s.px(x + j - 1, y, 's'); }
    return s;
  }),
  F: variants(3, i => {
    const s = new Surface(16, 16, C.s);
    s.rect(0, 15, 16, 1, 'b').rect(15, 0, 1, 16, 'b').rect(0, 0, 15, 1, 'w');
    if (i) s.line(3 + i * 2, 4, 6 + i, 10, 'b').px(9, 5, 'b');
    return s;
  }),
  R: [(() => { const s = new Surface(16, 16, C.r); for (let y = 0; y < 16; y += 4) s.rect(0, y, 16, 1, 'o'); s.rect(3, 0, 1, 16, 'y').rect(12, 0, 1, 16, 'y'); return s; })()],
};

// ---------------------------------------------------------------- things that stand up

function pine(h, lean) {
  const s = new Surface(20, h + 3), cx = 10;
  s.rect(cx - 1, h - 4, 3, 6, 'u');
  const tiers = 4;
  for (let t = 0; t < tiers; t++) {
    const top = Math.round(t * (h - 6) / tiers * .92), bot = top + Math.round(h / tiers) + 3, w = 3.5 + t * 1.9;
    s.poly([cx + lean * (tiers - t) * .4, top, cx + w + 1, bot, cx - w, bot], 'e');
    s.poly([cx + lean * (tiers - t) * .4, top, cx + w * .2, bot - 2, cx - w, bot - 1], 'g');
    for (let x = -w; x <= w; x += 2) s.px(cx + x, bot + (Math.abs(x) & 1), 'e');
    s.curve(cx - w + 1, bot - 2, cx - w * .3, bot - 6, cx + lean, top + 1, 'w', 2, 1);
  }
  return s.outline('k');
}
const PINES = [pine(27, 0), pine(31, 1), pine(24, -1), pine(29, 0)];

const DEADTREE = (() => {
  const s = new Surface(24, 34);
  s.curve(12, 33, 10, 22, 13, 10, 'u', 5, 2).curve(12, 20, 6, 17, 4, 8, 'u', 2, 1).curve(12, 16, 19, 14, 21, 5, 'u', 2, 1)
   .curve(13, 11, 11, 6, 13, 1, 'u', 2, 1).curve(5, 12, 2, 11, 1, 7, 'u').curve(19, 10, 23, 10, 23, 7, 'u')
   .curve(4, 8, 6, 15, 10, 18, 'w').curve(21, 5, 19, 12, 14, 14, 'w').line(11, 21, 11, 28, 't');
  s.line(5, 13, 5, 17, 's').ell(5, 19, 2, 2, 'r').px(4, 18, 'w').line(20, 11, 20, 14, 's').ell(20, 16, 2, 2, 'y').px(19, 15, 'w');
  return s.outline('k');
})();

const THINGS = {
  '#': (() => { const s = new Surface(16, 20); s.rect(0, 5, 16, 15, 'b'); for (let y = 0; y < 3; y++) { s.rect(0, 9 + y * 4, 16, 1, 'n'); for (let x = y % 2 * 4; x < 16; x += 8) s.rect(x, 6 + y * 4, 1, 3, 'n'); } s.rect(0, 2, 16, 4, 'w').rect(0, 5, 16, 1, 's').rect(0, 19, 16, 1, 'k').rect(0, 1, 16, 1, 'k'); return s; })(),
  f: (() => { const s = new Surface(16, 16); s.rect(0, 6, 16, 2, 't').rect(0, 11, 16, 2, 't').rect(3, 2, 3, 13, 't').rect(11, 3, 3, 12, 't').rect(3, 1, 3, 2, 'w').rect(11, 2, 3, 2, 'w').rect(6, 5, 5, 1, 'w'); return s.outline('k'); })(),
  x: (() => { const s = new Surface(16, 17); s.ell(8, 6, 4.5, 4.5, 's').rect(4, 6, 9, 9, 's').rect(11, 6, 2, 9, 'b').line(6, 8, 10, 8, 'b').line(6, 10, 9, 10, 'b').curve(4, 4, 8, -1, 12, 4, 'w', 2).ell(8, 15, 6, 1.5, 'w'); return s.outline('k'); })(),
  '+': (() => { const s = new Surface(16, 20); s.rect(7, 2, 3, 16, 't').rect(3, 6, 11, 3, 't').rect(3, 5, 11, 1, 'w').rect(7, 1, 3, 1, 'w').ell(8, 7, 3, 3, 'g').ell(8, 7, 1, 1, 't').px(6, 9, 'r').px(10, 9, 'r').ell(8, 18, 5, 1.5, 'w'); return s.outline('k'); })(),
  h: (() => { const s = new Surface(24, 24); s.poly([12, 1, 22, 16, 20, 23, 3, 23, 1, 16], 'a'); for (let i = 0; i < 26; i++) { const x = 4 + rnd() * 16, y = 10 + rnd() * 10; s.line(x, y, x + 1, y + 3, rnd() < .6 ? 'y' : 't'); } s.poly([12, 0, 20, 11, 15, 9, 11, 12, 7, 9, 3, 12], 'w'); return s.outline('k'); })(),
  P: (() => { const s = new Surface(32, 16); s.rect(0, 3, 32, 5, 't').rect(0, 2, 32, 1, 'a').rect(0, 8, 32, 7, 'u').rect(1, 3, 3, 12, 't').rect(28, 3, 3, 12, 't'); return s.outline('k'); })(),
  I: (() => { const s = new Surface(16, 40); s.rect(4, 4, 9, 34, 's').rect(10, 4, 3, 34, 'b').rect(5, 4, 2, 34, 'w').rect(2, 0, 13, 4, 's').rect(2, 36, 13, 4, 's').rect(2, 39, 13, 1, 'b'); s.curve(4, 12, 9, 16, 13, 20, 'g', 3).curve(4, 28, 9, 24, 13, 20, 'g', 3).px(6, 14, 'r').px(11, 19, 'r').px(7, 26, 'r'); return s.outline('k'); })(),
};

function cottage(w, wall, seed) {
  const s = new Surface(w, 46), r = random(seed), roof = 24;
  s.rect(3, roof - 4, w - 6, 26, wall);
  for (let i = 0; i < w; i++) s.px(3 + r() * (w - 6), roof + r() * 20, wall === 'p' ? 't' : 'n');
  s.rect(3, roof + 2, w - 6, 2, 'u').rect(3, roof + 2, 2, 20, 'u').rect(w - 5, roof + 2, 2, 20, 'u').rect(w / 2 + 4, roof + 2, 2, 20, 'u');
  s.rect(w - 14, 1, 7, 12, 'b').rect(w - 14, 0, 7, 2, 'w');
  s.poly([9, 3, w - 9, 3, w, roof, 0, roof], 's').poly([9, 3, w - 9, 3, w - 3, roof - 5, 3, roof - 5], 'w');
  for (let x = 1; x < w - 1; x++) if (r() < .55) s.line(x, roof, x, roof + r() * 5, r() < .5 ? 'w' : 's');
  s.curve(12, 7, w / 2, 10, w - 14, 7, 's');
  const wx = Math.round(w / 2) + 9;
  s.rect(wx, roof + 7, 9, 9, 'u').rect(wx + 1, roof + 8, 7, 7, 'y').rect(wx + 4, roof + 8, 1, 7, 'u').rect(wx + 1, roof + 11, 7, 1, 'u').rect(wx - 1, roof + 16, 11, 2, 'w');
  const dx = Math.round(w / 2) - 8;
  s.rect(dx, roof + 6, 11, 16, 'u').rect(dx + 1, roof + 7, 9, 15, 'o').rect(dx + 5, roof + 7, 1, 15, 'u').px(dx + 8, roof + 15, 'y');
  s.ell(dx + 5, roof + 11, 3, 3, 'g').ell(dx + 5, roof + 11, 1, 1, 'o').px(dx + 4, roof + 14, 'r').px(dx + 6, roof + 14, 'r');
  return s.outline('k');
}
const COTTAGES = [cottage(48, 'p', 3), cottage(48, 's', 8), cottage(48, 'p', 21), cottage(48, 't', 5)];

const CHURCH = (() => {
  const s = new Surface(144, 122);
  s.rect(6, 62, 132, 56, 'b');                                        // nave
  s.poly([14, 36, 130, 36, 142, 66, 2, 66], 's').poly([14, 36, 130, 36, 138, 58, 6, 58], 'w');
  s.rect(52, 22, 40, 96, 'b').rect(80, 22, 12, 96, 'n');              // tower
  s.poly([72, 0, 94, 26, 50, 26], 'n').poly([72, 0, 70, 24, 50, 26], 'w').poly([72, 0, 74, 20, 66, 26, 56, 26], 's');
  const r = random(9);
  for (let i = 0; i < 90; i++) { const x = 8 + r() * 126, y = 68 + r() * 46; s.rect(x, y, 4, 1, 'n'); }
  for (let i = 0; i < 40; i++) s.rect(53 + r() * 34, 30 + r() * 80, 4, 1, 'n');
  const lancet = (x, y, w, h, c) => { s.ell(x + w / 2, y, w / 2, w * .8, 'k').rect(x, y, w + 1, h, 'k'); s.ell(x + w / 2, y + 1, w / 2 - 1, w * .8 - 1, c).rect(x + 1, y + 1, w - 1, h - 2, c); };
  lancet(66, 36, 12, 18, 'k');                                        // belfry, empty
  s.rect(71, 34, 2, 9, 't');
  for (const x of [16, 34, 100, 118]) { lancet(x, 80, 9, 20, 'o'); s.rect(x + 4, 76, 1, 23, 'k').rect(x, 87, 9, 1, 'k').px(x + 2, 84, 'r').px(x + 6, 91, 'r').rect(x - 1, 100, 12, 2, 'w'); }
  lancet(63, 98, 18, 24, 'u'); s.rect(72, 92, 1, 30, 'k').rect(66, 100, 5, 1, 'y').rect(75, 100, 5, 1, 'y');
  s.ell(72, 74, 7, 7, 'k').ell(72, 74, 5, 5, 'o').line(72, 68, 72, 80, 'k').line(66, 74, 78, 74, 'k');
  s.rect(50, 60, 44, 2, 'w').rect(2, 65, 48, 2, 'w').rect(94, 65, 48, 2, 'w');
  return s.outline('k');
})();

const BOATHOUSE = (() => {
  const s = new Surface(48, 42);
  s.rect(4, 16, 40, 25, 't'); for (let x = 7; x < 44; x += 4) s.rect(x, 16, 1, 25, 'u');
  s.poly([24, 0, 48, 20, 0, 20], 's').poly([24, 0, 42, 14, 6, 14], 'w').rect(15, 22, 18, 19, 'k').rect(15, 21, 18, 1, 'a');
  return s.outline('k');
})();

const BRAZIER = [0, 1, 2].map(i => {
  const s = new Surface(16, 24);
  s.line(4, 22, 8, 15, 'n', 1).line(12, 22, 8, 15, 'n', 1).line(8, 15, 8, 22, 'n').poly([2, 11, 14, 11, 12, 17, 4, 17], 'n').rect(2, 11, 12, 1, 'b').rect(4, 14, 8, 1, 'r');
  s.poly([3, 11, 5, 5 - i, 7, 8, 8 + (i - 1) * 2, 0 + i, 10, 7, 12, 5 + i, 13, 11], 'r').poly([5, 11, 6, 7, 8 + (i - 1), 3 + i, 11, 11], 'y').poly([7, 11, 8, 7, 9, 11], 'w');
  return s.outline('k');
});

const PICKUP = {
  wool: sprite(['..kkkk..', '.krrrok.', 'krwrrrok', 'krrwrrok', 'krrrwok.', '.kroookr', '..kkkk.r', '.....rr.']),
  sack: sprite(['...kk...', '..krrk..', '..kppk..', '.kpptpk.', 'kpptpptk', 'kpppptpk', 'ktpppttk', '.kkkkkk.']),
};
