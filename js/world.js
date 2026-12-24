// The parish: one outdoor map and the church. `ground` is what you walk on, `thing` is what you walk into.

const TILE = 16;
const SOLID = new Set('TY#fx+hPIB');

function blank(w, h, g, t) { return {w, h, ground: Array.from({length: h}, () => Array(w).fill(g)), thing: Array.from({length: h}, () => Array(w).fill(t)), buildings: [], lights: []}; }

function buildParish() {
  const m = blank(60, 52, '.', 'T'), r = random(1843), {ground, thing} = m;
  const clear = (x, y) => { if (x > 1 && y > 1 && x < m.w - 2 && y < m.h - 2) thing[y][x] = ''; };
  const carve = (cx, cy, rx, ry) => { for (let y = cy - ry; y <= cy + ry; y++) for (let x = cx - rx; x <= cx + rx; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < .85 + r() * .3) clear(x, y); };
  const road = (...p) => {
    for (let i = 0; i + 3 < p.length; i += 2) {
      let [x, y, X, Y] = p.slice(i, i + 4);
      const mark = () => { for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) if (Math.abs(j) + Math.abs(k) < 2) clear(x + j, y + k); ground[y][x] = ','; };
      mark(); while (x !== X || y !== Y) { if (Math.abs(X - x) > Math.abs(Y - y) || (Math.abs(X - x) === Math.abs(Y - y) && r() < .5)) x += Math.sign(X - x); else y += Math.sign(Y - y); mark(); }
    }
  };
  const put = (c, ...p) => { for (let i = 0; i < p.length; i += 2) thing[p[i + 1]][p[i]] = c; };
  const house = (sprite, x, y, w, h, glow) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) thing[y + j][x + i] = 'B'; m.buildings.push({sprite, x: x * TILE + (w * TILE - sprite.w) / 2, base: (y + h) * TILE}); if (glow) m.lights.push([x * TILE + 38, (y + h) * TILE - 8, 34]); };

  carve(30, 26, 12, 8);
  // wood
  carve(14, 25, 4, 3); carve(7, 34, 4, 3); carve(13, 17, 4, 3); carve(6, 10, 4, 4); carve(5, 27, 2, 2);
  road(21, 26, 14, 26, 9, 29, 7, 33); road(14, 25, 13, 18, 7, 12); road(9, 29, 5, 27);
  // mere
  carve(49, 26, 9, 9); carve(50, 16, 5, 3);
  for (let y = 18; y < 35; y++) for (let x = 40; x < 59; x++) if (((x - 49) / 7.6) ** 2 + ((y - 26) / 7.4) ** 2 < 1) { ground[y][x] = '~'; }
  for (const [x, y] of [[45, 23], [46, 23], [52, 22], [53, 22], [53, 23], [48, 28], [47, 28], [54, 28], [51, 31], [44, 29], [50, 25], [46, 32], [55, 25]]) ground[y][x] = 'o';
  road(38, 26, 42, 26);
  // field
  for (let y = 37; y <= 47; y++) for (let x = 20; x <= 41; x++) { thing[y][x] = ''; ground[y][x] = 'w'; }
  for (let x = 19; x <= 42; x++) put('f', x, 36, x, 48);
  for (let y = 37; y <= 47; y++) put('f', 19, y, 42, y);
  road(30, 32, 30, 39); put('', 29, 36, 31, 36); put('f', 29, 36, 31, 36);
  put('h', 23, 39, 25, 43, 38, 40, 36, 44, 27, 46, 21, 45, 40, 46, 34, 38);
  // churchyard
  for (let y = 7; y <= 15; y++) for (let x = 21; x <= 39; x++) thing[y][x] = '';
  for (let x = 20; x <= 40; x++) thing[16][x] = '#';
  road(30, 9, 30, 22);
  put('x', 22, 10, 24, 10, 26, 11, 23, 13, 25, 14, 34, 11, 36, 10, 38, 11, 35, 13, 37, 14, 27, 13); put('+', 22, 14, 38, 13, 33, 14); put('Y', 24, 12, 36, 12);
  house(CHURCH, 26, 4, 9, 5); for (const x of [436, 454, 520, 538]) m.lights.push([x, 112, 24]); m.lights.push([488, 128, 30]);
  house(COTTAGES[0], 21, 21, 3, 2, 1); house(COTTAGES[1], 35, 21, 3, 2, 1); house(COTTAGES[2], 23, 29, 3, 2, 1); house(COTTAGES[3], 35, 29, 3, 2, 1);
  house(BOATHOUSE, 50, 13, 3, 2);
  put('Y', 27, 21, 34, 25, 12, 16, 10, 32, 4, 9, 44, 17); put('f', 26, 30, 27, 30, 33, 30);
  return m;
}

function buildNave() {
  const m = blank(15, 18, 'F', '');
  for (let x = 0; x < 15; x++) { m.thing[0][x] = m.thing[1][x] = '#'; m.thing[17][x] = '#'; }
  for (let y = 0; y < 18; y++) m.thing[y][0] = m.thing[y][14] = '#';
  for (let y = 2; y < 18; y++) m.ground[y][7] = 'R';
  for (const y of [7, 9, 11, 13]) for (const x of [2, 4, 9, 11]) { m.thing[y][x] = 'P'; m.thing[y][x + 1] = 'B'; }
  m.thing[9][11] = m.thing[9][12] = ''; m.thing[13][4] = m.thing[13][5] = '';
  for (const y of [4, 15]) m.thing[y][3] = m.thing[y][11] = 'I';
  m.lights.push([3 * 16 + 8, 32, 26], [11 * 16 + 8, 32, 26]);
  return m;
}

const MAPS = {parish: buildParish(), nave: buildNave()};

// fiends: [kind, x, y]
const LAIRS = {
  parish: [
    ['ginger', 12, 26], ['caroler', 10, 28], ['ginger', 7, 33], ['caroler', 13, 20], ['ginger', 11, 16],
    ['skater', 46, 26], ['skater', 50, 28], ['skater', 49, 21], ['caroler', 41, 28],
    ['husk', 27, 40], ['husk', 35, 42], ['husk', 24, 46], ['husk', 38, 45],
    ['nutcracker', 27, 10], ['nutcracker', 34, 13], ['nutcracker', 31, 12]],
  nave: [['nutcracker', 7, 10], ['nutcracker', 12, 9]],
};

function thingAt(m, x, y) { return x < 0 || y < 0 || x >= m.w || y >= m.h ? 'T' : m.thing[y][x]; }
function blocked(m, x, y) { return SOLID.has(thingAt(m, x, y)) || m.ground[y][x] === 'o'; }

let actors = [];
const flakes = Array.from({length: 70}, () => ({x: Math.random() * W, y: Math.random() * H, v: .25 + Math.random() * .6}));
function snowfall(s, n = flakes.length, base = H) {
  for (let i = 0; i < n; i++) {
    const f = flakes[i]; f.y += f.v; f.x += Math.sin((clock + i * 40) / 50) * .25 - .12;
    if (f.y > base) { f.y = -1; f.x = Math.random() * W; } if (f.x < 0) f.x += W;
    s.px(f.x, f.y, f.v > .55 ? 'w' : 's');
  }
}

// snow creeps over the edge of paths and ice, ice over the edge of open water
const OVER = {'.': 2, w: 2, '~': 1, o: 0, ',': 1};
function fringe(s, m, x, y, sx, sy) {
  const own = OVER[m.ground[y][x]]; if (own === undefined || own > 1) return;
  const side = (dx, dy) => { const o = OVER[m.ground[y + dy]?.[x + dx]]; return o > own ? (o === 2 ? 'w' : 's') : null; };
  const u = side(0, -1), d = side(0, 1), l = side(-1, 0), r = side(1, 0), deep = (i, k) => 2 + Math.round(1.6 * Math.sin((i + (x + y) * 16) * .55 + k));
  for (let i = 0; i < 16; i++) {
    if (u) s.rect(sx + i, sy, 1, deep(i, 0) + (l && i < 6 ? 6 - i : 0) + (r && i > 9 ? i - 9 : 0), u);
    if (d) { const n = deep(i, 2) + (l && i < 6 ? 6 - i : 0) + (r && i > 9 ? i - 9 : 0); s.rect(sx + i, sy + 16 - n, 1, n, d); }
    if (l) s.rect(sx, sy + i, deep(i, 4), 1, l);
    if (r) { const n = deep(i, 6); s.rect(sx + 16 - n, sy + i, n, 1, r); }
  }
}

function drawWorld(s) {
  const m = MAPS[S.map], hx = hero.px, hy = hero.py;
  const cam = (p, size, view) => size * TILE <= view ? (size * TILE - view) / 2 : Math.max(0, Math.min(size * TILE - view, p + 8 - view / 2));
  const cx = Math.round(cam(hx, m.w, W)), cy = Math.round(cam(hy, m.h, H));
  s.clear('k');
  const x0 = Math.max(0, Math.floor(cx / 16) - 1), x1 = Math.min(m.w - 1, x0 + 17), y0 = Math.max(0, Math.floor(cy / 16) - 1), y1 = Math.min(m.h - 1, y0 + 15);
  const stand = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const g = GROUND[m.ground[y][x]], h = (x * 7349 + y * 9151 + x * y * 31) >>> 0;
    s.blit(g[h % g.length], x * 16 - cx, y * 16 - cy);
    fringe(s, m, x, y, x * 16 - cx, y * 16 - cy);
    const t = m.thing[y][x]; if (!t || t === 'B') continue;
    const o = t === 'T' ? PINES[h % 4] : t === 'Y' ? DEADTREE : THINGS[t];
    const jig = t === 'T' ? (h >> 3) % 5 - 2 : 0;
    stand.push({o, x: x * 16 + (t === 'P' ? 0 : (16 - o.w) / 2) + jig, base: y * 16 + 16 + (t === 'T' ? (h >> 5) % 3 : 0)});
  }
  for (const b of m.buildings) stand.push({o: b.sprite, x: b.x, base: b.base});
  const lights = m.lights.map(l => [l[0] - cx, l[1] - cy, l[2]]);
  for (const a of actors) {
    const o = a.fire ? BRAZIER[(clock >> 3) % 3] : a.sprite; if (!o) continue;
    const bob = a.still ? 0 : (clock + a.x * 13 >> 5) & 1;
    stand.push({o, x: a.px + 8 - o.w / 2, base: a.py + 15 + (a.fire ? 1 : 0), up: a.fire ? 0 : bob, flip: a.flip});
    if (a.fire) lights.push([a.px + 8 - cx, a.py - cy, 58 + Math.sin(clock / 7 + a.x) * 2]);
    if (a.glow) lights.push([a.px + 8 - cx, a.py - cy, a.glow]);
  }
  stand.push({o: hero.sprite(), x: hx, base: hy + 15, flip: hero.dir === 'left'});
  stand.sort((a, b) => a.base - b.base);
  for (const t of stand) s.blit(t.o, t.x - cx, t.base - t.o.h - cy - (t.up || 0), t);
  lights.push([hx + 8 - cx, hy + 6 - cy, (S.wax > 0 ? 24 + S.wax * .5 : 16) + Math.sin(clock / 5) * 1.5]);
  relight(s, lights.filter(([x, y, r]) => x > -r && y > -r && x < W + r && y < H + r), S.map === 'nave' ? .12 : hx < 300 ? .2 : .32);
  if (S.map === 'parish') snowfall(s);
}

function drawHud(s) {
  s.rect(0, 0, 62, 29, 'k').rect(62, 0, 1, 29, 'o').rect(0, 29, 63, 1, 'o');
  const h = Math.ceil(S.wax / 100 * 17);
  s.rect(4, 25 - h, 5, h, 'p').rect(7, 25 - h, 2, h, 't').rect(2, 25, 9, 2, 'a');
  if (S.wax > 0) s.px(6, 24 - h, 'k').rect(5, 21 - h + (clock >> 3 & 1), 3, 3, 'y').px(6, 20 - h, 'y');
  meter(s, 16, 15, 42, S.hp / S.max, 'r'); text(s, `${S.hp}/${S.max}`, 16, 5, 'w');
  text(s, S.wax > 0 ? '' : 'No light', 16, 20, 'b');
}
function meter(s, x, y, w, v, c) { s.rect(x, y, w, 5, 's').rect(x + 1, y + 1, w - 2, 3, 'n').rect(x + 1, y + 1, Math.round((w - 2) * Math.max(0, Math.min(1, v))), 3, c); }
