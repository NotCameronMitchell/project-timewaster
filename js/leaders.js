// Leaders for Pangaea Rising: animated first meetings with the other rulers, sculpted and painted entirely in code.
// One short-lived WebGL context is opened per scene (or portrait batch) and released afterwards.
// Order: words, maths, geometry, shaders, rig, staging helpers, the twelve, director (meet / portrait / preload).
(function (root) {
'use strict';
const T3 = root.THREE;

/* ---------- words ---------- */
const DATA = {
  crimson: { name: 'Vespasian', title: 'Emperor of Rome', lines: {
    meet: 'So the water goes out and a neighbour walks in. Good. I was running short of people to tax.',
    warm: 'You talk plainly and you waste nothing. I wish the Senate would take lessons.',
    cold: 'I have finished other men\u2019s wars before. I would rather not add yours to the bill.',
    war: 'A pity. Soldiers cost more than walls. I will have to take the difference from you.',
    deal: 'Fair terms. I read them twice, looking for the trick, and found none.',
    truce: 'Very well, a truce. Ten turns of quiet costs less than ten turns of soldiers.',
    demand: 'My treasury has a gap in it. Fill it with gold, and I will think well of you.',
    win: 'The books balance, the roads are dry, and everyone owes me something. I call that a victory.',
    lose: 'I began as a soldier with muddy boots. I suppose I can end as one. See that the city is swept.' } },
  jade: { name: 'Indravarman I', title: 'King of the Khmer', lines: {
    meet: 'The sea leaves. My reservoirs stay full. Come and see what patience can build.',
    warm: 'Water shared between friends goes further than water guarded. Sit with me.',
    cold: 'I have moved rivers that were less trouble than you. Think before you speak again.',
    war: 'You have broken something calm. It will be a long time before it is calm again.',
    deal: 'Agreed. Like a good canal, this should serve both banks.',
    truce: 'Let the water settle, then. For ten turns no one will stir it.',
    demand: 'You have learned things my builders have not. Share that knowledge, and I will remember it kindly.',
    win: 'A reservoir fills one season at a time. Look at it now. It holds the whole sky.',
    lose: 'The banks have given way. Water is patient. It will remember where the channels were.' } },
  gold: { name: 'Mansa Sulayman', title: 'Mansa of Mali', lines: {
    meet: 'You crossed a drying sea to stand here. Rest first. Then tell me what you hope to buy.',
    warm: 'My scales are honest and my roads are safe. You are welcome on both.',
    cold: 'I count everything, friend. That includes the soldiers you did not mention.',
    war: 'My guard has waited a long time under that parasol. Now you will meet them.',
    deal: 'Then it is weighed and settled. When it runs out, we will weigh it again.',
    truce: 'Put the weapons outside the door. For ten turns, only scales will be used here.',
    demand: 'I have counted your gold twice. Part of it would sit better on my side of the scale.',
    win: 'Weigh it however you like. The scale comes down in the same place, and it is mine.',
    lose: 'The scale has tipped, and I will not put my thumb on it. Count carefully after me.' } },
  azure: { name: 'Rajendra I', title: 'Emperor of the Cholas', lines: {
    meet: 'They told me the sea was shrinking. I only see new coasts to reach. Yours, for one.',
    warm: 'My captains speak well of your people. That is not praise they give away.',
    cold: 'My fleet goes where I look. Be glad I am still looking at the horizon.',
    war: 'Count my sails, if you have the time. You will be seeing more of them.',
    deal: 'Good. My captains will be told tonight, and they do as they are told.',
    truce: 'I have called my captains back. For ten turns they will only fish.',
    demand: 'Your stakes stand on a shore my cities can see. Pull them up.',
    win: 'I went looking for the last coast. I have reached it, and there is my banner.',
    lose: 'The tide took the sea from me, and then the rest. I did love the sound of it.' } },
  persia: { name: 'Atossa', title: 'Queen of Persia', lines: {
    meet: 'I have watched kings come through that gate all my life. Let us see how you walk.',
    warm: 'You listen before you answer. It is rarer than purple, and I value it more.',
    cold: 'You have judged me badly so far. I will let you try once more.',
    war: 'I advised against this. I have now stopped advising against it.',
    deal: 'It is written down and sealed. My house does not forget what it seals.',
    truce: 'Ten turns of peace, then. I will have it sealed before anyone changes his mind.',
    demand: 'A queen does not haggle over gold. I am asking for it, and politely.',
    win: 'I have seen kings win battles and lose everything after. I made sure we did it the other way round.',
    lose: 'I have outlived louder houses than this one. Let it be written that we did not beg.' } },
  mongol: { name: 'T\u00f6regene Khatun', title: 'Regent of the Mongols', lines: {
    meet: 'My riders found your border before you did. The sea is leaving us good grass. Shall we divide it?',
    warm: 'You do not flatter me and you do not fidget. That counts with me.',
    cold: 'Everyone in this tent wants something. You are the only one pretending not to.',
    war: 'I have moved your piece off the map. The rest is only riding.',
    deal: 'Done. A rider leaves tonight, and every camp will know it by morning.',
    truce: 'Loosen the bows. For ten turns the horses can get fat.',
    demand: 'My camps are hungry. Send food, and I will call it friendship.',
    win: 'They argued about who should lead. While they argued, I finished the game.',
    lose: 'So the last piece is mine, and it is taken. Strike the tent. Leave the fire burning.' } },
  inca: { name: 'Topa Inca Yupanqui', title: 'Sapa Inca', lines: {
    meet: 'From up here I watched the sea step back. My roads are already on their way down to it.',
    warm: 'Your runners and mine know each other\u2019s names now. That is how a road becomes safe.',
    cold: 'I do not chase. I build a road to the place, and then I arrive.',
    war: 'The road to your city is finished. You should have asked what it was for.',
    deal: 'It is tied into the record, knot by knot. We will both keep it.',
    truce: 'My runners are carrying the word now. For ten turns the road is for walking.',
    demand: 'My storehouses feed every road. Yours can feed this one. Send food.',
    win: 'I climbed until there was nothing higher to climb. The view was worth the stairs.',
    lose: 'The bridges are cut and the road ends here. Someone will walk it again. Roads are stubborn.' } },
  aztec: { name: 'Itzcoatl', title: 'Ruler of Tenochtitlan', lines: {
    meet: 'We raised a city out of a lake while others laughed. Now the lakes are leaving. Speak quickly.',
    warm: 'I know what it is to have few friends. I look after the ones I have.',
    cold: 'I paid tribute once. I remember exactly how it felt, and I will not again.',
    war: 'Good. I was tired of being polite.',
    deal: 'Agreed. I kept every bargain that I made as an equal. I will keep this one.',
    truce: 'A truce, then. Ten turns. I will count every one of them.',
    demand: 'Those stakes of yours are close to my cities. Take them out, or I will remember them.',
    win: 'We were given a swamp and told to be grateful. Look at what stands on it now.',
    lose: 'We built on water once, with nothing. Do not think this is the worst morning I have seen.' } },
  ottoman: { name: 'Mehmed II', title: 'Sultan of the Ottomans', lines: {
    meet: 'Every wall is a question. I hear yours used to have the sea in front of it.',
    warm: 'You bring me maps and good arguments. Stay for supper. We will spoil both.',
    cold: 'I have had your cities drawn from four sides. The drawings are very good.',
    war: 'My army has its orders. I suggest you spend the time reading.',
    deal: 'Signed. Now show me your map again. I think the coast is wrong.',
    truce: 'Ten turns of truce. Good. I have a great many books to finish.',
    demand: 'I am building something large, and it is short of gold. You could fix that today.',
    win: 'I drew this map when I was a boy. It has taken a while for the world to agree with it.',
    lose: 'I always wanted to know how a great city falls. I had hoped to read about it.' } },
  han: { name: 'Deng Sui', title: 'Empress Dowager of Han', lines: {
    meet: 'Forgive the wait. The rivers moved, and people had to eat before I could be polite.',
    warm: 'Your letters are short and true. I have asked my clerks to copy the habit.',
    cold: 'I read reports until the lamps go out. Yours do not agree with each other.',
    war: 'I cut the palace kitchens to feed soldiers. Consider how serious that makes me.',
    deal: 'Accepted. Two copies, please. I trust you, and I also trust copies.',
    truce: 'Let the soldiers go home and sleep. We have ten turns. Let us use them well.',
    demand: 'Your scholars know things that would help my people. Send me what they know. I will read all of it.',
    win: 'The granaries are full and the reports agree. I believe I will put the lamp out early tonight.',
    lose: 'The fault is mine, and I have written it down so. Please see that the people are fed.' } },
  aksum: { name: 'Endubis', title: 'King of Aksum', lines: {
    meet: 'This was struck this morning. My face, my name, my weight in gold. Now you know who I am.',
    warm: 'Merchants take my coin in your markets. You have been a good neighbour to it.',
    cold: 'Bad money and bad friends sound the same when you drop them on stone.',
    war: 'My mint has stopped making coins. It is making spear heads.',
    deal: 'Then we both gain. Keep the coin. It will remind you of the terms.',
    truce: 'A truce is like a coin. It has two sides and one value. Ten turns, then.',
    demand: 'Your stakes are on a shore that should be mine. Remove them, and we stay friends.',
    win: 'Strike a new coin today. The same face as before. This time everyone will know it.',
    lose: 'Melt the gold if you must. My face has been on it, and gold has a long memory.' } },
  egypt: { name: 'Sobekneferu', title: 'King of Upper and Lower Egypt', lines: {
    meet: 'When water falls, Egypt plants. You may watch, or you may bring seed.',
    warm: 'You came back with full hands and no demands. Walk beside me.',
    cold: 'I took a throne nobody meant for me. Do not suppose I will be talked out of a field.',
    war: 'The river takes what stands in its way. Today I am the river.',
    deal: 'It is good. What we plant together, we both tend.',
    truce: 'The flood is over for now. For ten turns we both may sow.',
    demand: 'My granaries are lower than I like. Send food, and I will speak well of you.',
    win: 'They said this crown would not fit me. It has stopped being a question.',
    lose: 'I ruled in my own name. Carve that part deep. The sand can have the rest.' } }
};
const PEOPLE = { crimson: '#d63b34', jade: '#2f9468', gold: '#efb12c', azure: '#3f6fd1', persia: '#7d4bb0', mongol: '#58b9dc', inca: '#e8752a', aztec: '#17a39a', ottoman: '#8f2742', han: '#e88fa8', aksum: '#efe6d2', egypt: '#8a5a34' };

/* ---------- maths ---------- */
const { sin, cos, abs, max, min, hypot, PI, exp, floor, sqrt, pow } = Math;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const bump = (d2, s) => exp(-d2 / (s * s));
const h1 = n => { const s = sin(n * 127.1 + 11.7) * 43758.5453; return s - floor(s); };
const vn = (x, y = 0) => { const i = floor(x), j = floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), H = (p, q) => h1(p + q * 57.3); return lerp(lerp(H(i, j), H(i + 1, j), a), lerp(H(i, j + 1), H(i + 1, j + 1), a), b); };
const wob = (t, s = 0) => (vn(t, s * 7.7) - .5) * 2;          // smooth idle noise, -1..1
const rng = s => () => (s = (s * 16807 + 11) % 2147483647) / 2147483647;
const colCache = {};
const C = h => { if (typeof h !== 'string') return h; let c = colCache[h]; if (!c) { const q = new T3.Color(h); c = colCache[h] = [q.r, q.g, q.b]; } return c; };
const mix = (a, b, t) => { a = C(a); b = C(b); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
const shade = (a, k) => { a = C(a); return [a[0] * k, a[1] * k, a[2] * k]; };
// Keyframes with eased holds: key(t, t0,v0, t1,v1, ...). Values may be numbers or arrays.
const key = (t, ...k) => { if (t <= k[0]) return k[1]; for (let i = 2; i < k.length; i += 2) if (t < k[i]) { const e = ss(k[i - 2], k[i], t), a = k[i - 1], b = k[i + 1]; return typeof a === 'number' ? lerp(a, b, e) : a.map((v, j) => lerp(v, b[j], e)); } return k[k.length - 1]; };
const back = x => { x = clamp(x); return 1 + 2.2 * pow(x - 1, 3) + 1.2 * pow(x - 1, 2); };
const spline = (P, t) => { const n = P.length - 1, x = clamp(t) * n, i = min(floor(x), n - 1), f = x - i, a = P[max(i - 1, 0)], b = P[i], c = P[i + 1], d = P[min(i + 2, n)], r = []; for (let k = 0; k < b.length; k++) r[k] = .5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f); return r; };
const V = (x, y, z) => new T3.Vector3(x, y, z);

/* ---------- geometry: everything is a deformed grid with painted vertices ---------- */
// mat = [gloss, skin glow, own light, sway]; gloss above 1 means metal.
const CLOTH = [.06, 0, 0, 0], SKIN = [.22, 1, 0, 0], GOLD = [1.6, 0, 0, 0], WOOD = [.15, 0, 0, 0], STONE = [.02, 0, 0, 0], HAIR = [.35, 0, 0, 0], SILK = [.45, 0, 0, 0], GEM = [.95, 0, .06, 0];
class Part {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; this.j = []; this.i = []; this.M = []; }
  push(m) { this.M.push(this.M.length ? this.M[this.M.length - 1].clone().multiply(m) : m); return this; }
  pop() { this.M.pop(); return this; }
  move(x, y, z, rx = 0, ry = 0, rz = 0, s = 1) { return this.push(new T3.Matrix4().compose(V(x, y, z), new T3.Quaternion().setFromEuler(new T3.Euler(rx, ry, rz)), typeof s === 'number' ? V(s, s, s) : V(...s))); }
  grid(nu, nv, fn, o = {}) {
    const W = nu + 1, H = nv + 1, base = this.p.length / 3, P = new Float32Array(W * H * 3), mm = this.M.length ? this.M[this.M.length - 1] : null, det = mm ? mm.determinant() < 0 : false;
    const v = V();
    for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) { const q = fn(a / nu, b / nv), k = (b * W + a) * 3; if (mm) { v.set(q[0], q[1], q[2]).applyMatrix4(mm); P[k] = v.x; P[k + 1] = v.y; P[k + 2] = v.z; } else { P[k] = q[0]; P[k + 1] = q[1]; P[k + 2] = q[2]; } }
    const flip = (o.flip ? -1 : 1) * (det ? -1 : 1), cf = typeof o.c === 'function', mf = typeof o.m === 'function', jf = typeof o.j === 'function', c0 = cf ? null : C(o.c || '#fff'), m0 = mf ? null : o.m || CLOTH;
    for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) {
      const at = (x, y) => { if (o.wrap) x = (x + nu) % nu; else x = clamp(x, 0, nu); return (clamp(y, 0, nv) * W + x) * 3; };
      const k = (b * W + a) * 3, l = at(a - 1, b), r = at(a + 1, b), d = at(a, b - 1), u = at(a, b + 1);
      let ax = P[r] - P[l], ay = P[r + 1] - P[l + 1], az = P[r + 2] - P[l + 2], bx = P[u] - P[d], by = P[u + 1] - P[d + 1], bz = P[u + 2] - P[d + 2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, L = hypot(nx, ny, nz);
      if (L < 1e-9) { // pole: point away from the neighbouring ring
        const m = b === 0 ? at(a, 1) : at(a, nv - 1), m2 = o.wrap ? at(a + nu / 2 | 0, b === 0 ? 1 : nv - 1) : m; nx = P[k] - (P[m] + P[m2]) / 2; ny = P[k + 1] - (P[m + 1] + P[m2 + 1]) / 2; nz = P[k + 2] - (P[m + 2] + P[m2 + 2]) / 2; L = hypot(nx, ny, nz) * flip; if (abs(L) < 1e-6) { const q = b === 0 ? 1 : nv - 1, e = b === 0 ? 1 : -1, s = at(0, q), w = at(nu >> 2, q), X = P[s] - P[k], Y = P[s + 1] - P[k + 1], Z = P[s + 2] - P[k + 2], X2 = P[w] - P[k], Y2 = P[w + 1] - P[k + 1], Z2 = P[w + 2] - P[k + 2]; nx = -(Y * Z2 - Z * Y2) * e * -1; ny = -(Z * X2 - X * Z2) * e * -1; nz = -(X * Y2 - Y * X2) * e * -1; L = hypot(nx, ny, nz) || 1; nx = -nx; ny = -ny; nz = -nz; }
      }
      L *= flip; this.p.push(P[k], P[k + 1], P[k + 2]); this.n.push(nx / L, ny / L, nz / L);
      const uu = a / nu, vv = b / nv, q = cf ? C(o.c(uu, vv, P[k], P[k + 1], P[k + 2])) : c0; this.c.push(q[0], q[1], q[2]);
      const w = mf ? o.m(uu, vv, P[k], P[k + 1], P[k + 2]) : m0; this.m.push(w[0], w[1], w[2], w[3]); this.j.push(jf ? o.j(uu, vv, P[k], P[k + 1], P[k + 2]) : o.j || 0);
    }
    for (let b = 0; b < nv; b++) for (let a = 0; a < nu; a++) { const q = base + b * W + a; if (flip > 0) this.i.push(q, q + 1, q + W, q + 1, q + W + 1, q + W); else this.i.push(q, q + W, q + 1, q + 1, q + W, q + W + 1); }
    return this;
  }
  // Tube through points. r: number, or fn(v). o.flat squashes across the bend plane, o.up sets the frame.
  tube(pts, r, o = {}) {
    const nv = o.nv || max(4, (pts.length - 1) * 5), nu = o.nu || 9, F = [], rf = typeof r === 'function' ? r : () => r, T = V(), up = V(...(o.up || [0, 0, 1])), N = V(), B = V();
    for (let i = 0; i <= nv; i++) { const t = i / nv, a = spline(pts, t), b = spline(pts, min(1, t + .01)), c = spline(pts, max(0, t - .01)); T.set(b[0] - c[0], b[1] - c[1], b[2] - c[2]).normalize(); if (!i) { N.copy(up).addScaledVector(T, -up.dot(T)); if (N.lengthSq() < 1e-4) N.set(1, 0, 0).addScaledVector(T, -T.x); } else N.addScaledVector(T, -N.dot(T)); N.normalize(); B.crossVectors(T, N); F.push([a, N.x, N.y, N.z, B.x, B.y, B.z]); }
    const fl = o.flat || 1, cap = o.cap === undefined ? .06 : o.cap;
    return this.grid(nu, nv, (u, v) => { const f = F[Math.round(v * nv)], a = -u * PI * 2, k = cap ? sqrt(clamp(min(v, 1 - v) / cap)) : 1; let R = rf(v) * k; if (o.lump) R *= 1 + o.lump(u, v); const x = cos(a) * R * fl, y = sin(a) * R; return [f[0][0] + f[1] * x + f[4] * y, f[0][1] + f[2] * x + f[5] * y, f[0][2] + f[3] * x + f[6] * y]; }, { ...o, wrap: 1 });
  }
  ell(x, y, z, rx, ry, rz, o = {}) { const e = o.e || 1, s = q => e === 1 ? q : Math.sign(q) * pow(abs(q), e); return this.grid(o.nu || 16, o.nv || 10, (u, v) => { const a = u * PI * 2, b = v * PI; return [x + rx * s(sin(a)) * s(sin(b)), y - ry * s(cos(b)), z + rz * s(cos(a)) * s(sin(b))]; }, { ...o, wrap: 1 }); }
  // Ring profile up the y axis: rows of [y, rx, rz, z offset, x offset]. o.fold(angle, y) adds to the radius.
  lathe(prof, o = {}) { const f = o.fold; return this.grid(o.nu || 40, o.nv || prof.length * 5, (u, v) => { const q = spline(prof, v), a = u * PI * 2, r = f ? f(a, q[0], v) : 0, e = o.e || 1, S = sin(a), K = cos(a), s = Math.sign(S) * pow(abs(S), e), c = Math.sign(K) * pow(abs(K), e); return [(q[4] || 0) + s * (max(0, q[1] + r)), q[0], (q[3] || 0) + c * (max(0, (q[2] === undefined ? q[1] : q[2]) + r))]; }, { ...o, wrap: 1 }); }
  box(x, y, z, hx, hy, hz, o = {}) {
    const r = min(o.r === undefined ? .06 : o.r, hx * .9, hy * .9, hz * .9), A = [-1, -1, 1, 1];
    const face = (ux, uy, uz, vx, vy, vz) => { const wx = uy * vz - uz * vy, wy = uz * vx - ux * vz, wz = ux * vy - uy * vx; this.grid(3, 3, (u, v) => { const iu = Math.round(u * 3), iv = Math.round(v * 3), eu = iu === 0 || iu === 3, ev = iv === 0 || iv === 3, su = A[iu], sv = A[iv], g = [hx, hy, hz], n = [ux * su + vx * sv + wx, uy * su + vy * sv + wy, uz * su + vz * sv + wz], ins = [abs(ux) * (eu ? 0 : r) + abs(vx) * (ev ? 0 : r) + abs(wx) * (eu || ev ? r * .6 : 0), abs(uy) * (eu ? 0 : r) + abs(vy) * (ev ? 0 : r) + abs(wy) * (eu || ev ? r * .6 : 0), abs(uz) * (eu ? 0 : r) + abs(vz) * (ev ? 0 : r) + abs(wz) * (eu || ev ? r * .6 : 0)]; return [x + n[0] * (g[0] - ins[0]), y + n[1] * (g[1] - ins[1]), z + n[2] * (g[2] - ins[2])]; }, o); };
    face(1, 0, 0, 0, 1, 0); face(-1, 0, 0, 0, 1, 0); face(0, 0, -1, 0, 1, 0); face(0, 0, 1, 0, 1, 0); face(1, 0, 0, 0, 0, -1); face(1, 0, 0, 0, 0, 1); return this;
  }
  geo() { const g = new T3.BufferGeometry(), f = (a, n) => new T3.BufferAttribute(new Float32Array(a), n); g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('aCol', f(this.c, 3)); g.setAttribute('aMat', f(this.m, 4)); g.setAttribute('aJaw', f(this.j, 1)); g.setIndex(new T3.BufferAttribute(new Uint32Array(this.i), 1)); return g; }
}

/* ---------- the paint shader ---------- */
const VERT = `
attribute vec3 aCol; attribute vec4 aMat; attribute float aJaw;
uniform float uT; uniform vec3 uLag; uniform vec4 uE; uniform vec4 uM; uniform float uWind; uniform mat4 uSh;
varying vec3 vC; varying vec4 vM; varying vec3 vN; varying vec3 vW; varying vec3 vO; varying vec4 vS;
void main(){
  vec3 p=position; vec3 n=normal;
#ifdef FACE
  float my=uM.y, mw=uM.x, s=sign(p.x), ax=abs(p.x);
  float front=smoothstep(.0,.35,p.z);
  float sm=p.x>0.?uE.z:uE.y;
  vec2 dc=vec2(ax-mw,p.y-my); float wc=exp(-dot(dc,dc)/.030)*front;
  p.y+=wc*.085*sm; p.x+=s*wc*(.045*abs(sm)-.07*uE.w); p.z+=wc*(-.02*sm+.05*uE.w);
  float inn=step(.9,aMat.y)*exp(-pow(position.x/(mw*.80),4.)-pow((position.y-my)/.075,2.))*front; p.z-=inn*smoothstep(0.,.06,uE.x)*.12;
  vec2 dk=vec2(ax-.40,p.y+.26); float wk=exp(-dot(dk,dk)/.045)*front; p.y+=wk*.05*max(sm,0.); p.z+=wk*.045*max(sm,0.);
  float a=uE.x*aJaw; vec2 h=vec2(p.y-uM.z,p.z+.10); float ca=cos(a), sa=sin(a);
  p.y=uM.z+h.x*ca-h.y*sa; p.z=-.10+h.x*sa*.35+h.y*ca;
#endif
  float sw=aMat.w;
  vec3 wv=vec3(sin(uT*1.7+p.y*1.3+p.x*.8),.25*sin(uT*2.3+p.x*2.),cos(uT*1.9+p.y*1.7+p.x))*uWind;
  p+=sw*(wv+uLag);
  vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vO=p; vN=normalize(mat3(modelMatrix)*n); vC=aCol; vM=aMat; vS=uSh*(w+vec4(vN*sign(dot(vN,cameraPosition-vW)+.0001)*.045,0.));
  gl_Position=projectionMatrix*viewMatrix*w;
}`;
const FRAG = `
precision highp float;
uniform sampler2D uD; uniform vec3 uL; uniform vec3 uKey; uniform vec3 uSky; uniform vec3 uGnd; uniform vec3 uRimC; uniform vec3 uRim; uniform vec4 uFog; uniform vec2 uFogR; uniform float uT; uniform float uGlow; uniform float uFade; uniform float uSoft;
varying vec3 vC; varying vec4 vM; varying vec3 vN; varying vec3 vW; varying vec3 vO; varying vec4 vS;
float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float ns(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float sh(){ vec3 q=vS.xyz/vS.w*.5+.5; if(q.x<.01||q.x>.99||q.y<.01||q.y>.99||q.z>1.) return 1.; float s=0., d=q.z-.0032; vec2 g=q.xy*1024.-.5, i=floor(g), f=g-i; 
  for(int y=-1;y<=2;y++) for(int x=-1;x<=2;x++){ vec2 o=vec2(float(x),float(y)); float wx=x==-1?1.-f.x:x==2?f.x:1., wy=y==-1?1.-f.y:y==2?f.y:1.; s+=wx*wy*step(d,texture2D(uD,(i+o+.5)/1024.).r); } return smoothstep(.12,.88,s/9.); }
void main(){
  vec3 N=normalize(vN)*(gl_FrontFacing?1.:-1.), E=normalize(cameraPosition-vW);
  float skin=vM.y, metal=step(1.001,vM.x), gl=metal>.5?vM.x-1.:vM.x;
  // Broad strokes: low noise bends the light edge, fine streaks vary the pigment.
  float b1=ns(vO*vec3(3.1,2.3,3.1)+7.), b2=ns(vO*vec3(11.,5.,11.)), st=ns(vec3(vO.x*5.+vO.y*9.,vO.y*3.-vO.x*2.,vO.z*7.)*1.6);
  float br=(b1-.5)*.5+(st-.5)*.34;
  vec3 al=vC*(1.+(st-.5)*mix(.30,.14,skin)+(b1-.5)*mix(.24,.12,skin));
  float nl=dot(N,uL)+br*mix(.42,.26,skin);
  float S=sh();
  float lit=(smoothstep(-.10,.26,nl)*.58+smoothstep(.34,.72,nl)*.42);
  float edge=smoothstep(-.22,.06,nl)*(1.-smoothstep(.06,.36,nl));
  float L=lit*S;
  vec3 amb=mix(uGnd,uSky,smoothstep(-.8,.9,N.y+br*.4));
  vec3 c=al*(amb+uKey*L);
  c+=al*vec3(.62,.16,.08)*edge*S*skin*.42*dot(uKey,vec3(.33));
  float fr=1.-max(dot(N,E),0.);
  float rim=smoothstep(.48,.78,fr+br*.12)*smoothstep(-.05,.45,dot(N,uRim)); rim*=1.-.92*step(.75,skin)*step(skin,.85);
  c+=uRimC*rim*(al*.75+.14)*(1.+gl*.6);
  vec3 H=normalize(uL+E); float sp=pow(max(dot(N,H),0.),mix(9.,70.,clamp(gl,0.,1.)));
  c+=uKey*smoothstep(.25,.75,sp+br*.12)*S*gl*mix(vec3(.42),al*1.5+.12,metal)*mix(.62,.95,metal);
  if(metal>.5){ vec3 R=reflect(-E,N); float e=smoothstep(-.25,.15,R.y+br*.3)*.55+smoothstep(.35,.6,R.y+br*.3)*.75; c=mix(c,al*(uGnd*.6+(uSky*.45+uKey*.46)*e)+c*.30,.82); }
  c+=vC*vM.z*uGlow;
  float f=clamp((length(cameraPosition-vW)-uFogR.x)/(uFogR.y-uFogR.x),0.,1.); c=mix(c,uFog.rgb,f*uFog.a);
  c=max(c,0.); float g=dot(c,vec3(.3,.6,.1)), g2=g*(1.+g*.10)/(1.+g*.52)*1.16; c*=g2/max(g,.0001); c=mix(vec3(g2),c,1.06-.42*smoothstep(.45,1.05,g2)); float pk=max(c.r,max(c.g,c.b)); c=mix(c,vec3(1.),.35*smoothstep(1.,1.8,pk));
  c=clamp(c,0.,1.); c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
  gl_FragColor=vec4(c,uFade);
}`;
const DFRAG = 'void main(){gl_FragColor=vec4(1.);}';
// Backdrops: a canvas painting on a plane, with optional heat shimmer or drifting mist.
const BVERT = 'varying vec2 vU; void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const BFRAG = `precision highp float; uniform sampler2D uTex; uniform float uT; uniform float uAmp; uniform vec3 uTint; uniform float uFade; varying vec2 vU;
void main(){ vec2 u=vU; u.x+=sin(u.y*46.+uT*1.3)*uAmp; u.y+=sin(u.x*31.+uT)*uAmp*.5; vec4 c=texture2D(uTex,u); c.rgb/=max(c.a,.001); c.rgb*=uTint; c.rgb=max(c.rgb,0.); c.rgb=mix(c.rgb*12.92,1.055*pow(c.rgb,vec3(1./2.4))-.055,step(.0031308,c.rgb)); gl_FragColor=vec4(c.rgb,c.a*uFade); }`;

/* ---------- heads ---------- */
// A face is a smooth union of simple solids, sampled along rays from the middle of the skull. Units: a head is about 2.3 tall.
const FACE0 = { w: .80, back: .94, top: 1, fw: .60, jw: .40, jy: -.74, jaw: .19, chin: .17, chinZ: .56, chinY: -.98, cheek: .20, cheekX: .43, cheekY: -.14, fat: .16, brow: .095, browY: .20, browZ: .70, eyeX: .300, eyeY: .02, eyeR: .150, eyeZ: 0, sock: .17, nose: .30, noseY: -.27, bridge: .062, tip: .100, wing: .078, hook: 0, noseUp: 0, mouthY: -.60, mw: .245, lipU: .052, lipL: .064, muzzle: .20, tilt: 0, lid: .30, lidLow: .32, lines: [], ear: 1, neck: .50, hinge: -.12 };
function headSDF(f) {
  const el = (x, y, z, a, b, c) => { const k = hypot(x / a, y / b, z / c); return k < 1e-6 ? -min(a, b, c) : (k - 1) * min(a, b, c) * (k > 1 ? 1 : 1); };
  const bx = (x, y, z, a, b, c, r) => { const X = abs(x) - a, Y = abs(y) - b, Z = abs(z) - c; return hypot(max(X, 0), max(Y, 0), max(Z, 0)) + min(max(X, Y, Z), 0) - r; };
  const cone = (px, py, pz, ax, ay, az, bx_, by, bz, ra, rb) => { const vx = bx_ - ax, vy = by - ay, vz = bz - az, t = clamp(((px - ax) * vx + (py - ay) * vy + (pz - az) * vz) / (vx * vx + vy * vy + vz * vz)); return hypot(px - ax - vx * t, py - ay - vy * t, pz - az - vz * t) - lerp(ra, rb, t); };
  const nz = .74 + f.nose, ny = f.noseY + f.noseUp;
  return (x, y, z) => {
    const ax = abs(x);
    let d = el(x, y - .22, z + .14, f.w, .90 * f.top, f.back);
    d = smin(d, bx(x, y + .22, z - .22, f.fw - .20, .42, .28, .20), .30);
    d = smin(d, bx(x, y - f.jy, z - .20, f.jw - .12, f.jaw - .10, .26, .14), .30);
    d = smin(d, hypot(x * .8, y - f.chinY, z - f.chinZ) - f.chin, .20);
    if (z > -.2) {
      d = smin(d, hypot(ax - f.cheekX, y - f.cheekY, z - .50) - f.cheek, .20);
      if (f.fat) d = smin(d, hypot(ax - .34, y + .52, z - .50) - f.fat, .22);
      d = smin(d, el(x, y - f.mouthY, z - .60, .31, .22, f.muzzle), .16);
      d = smin(d, cone(ax, y, z, .05, f.browY - .015, f.browZ + .015, .50, f.browY + .01, f.browZ - .20, f.brow, f.brow * .8), .12);
      const sx = ax - f.eyeX - .01, sy = y - f.eyeY; d = smax(d, -(el(sx, sy, z - .90, f.sock * 1.22, f.sock * .82, .245)), .12);
      const mid = [0, lerp(f.browY, ny, .5), lerp(.72, nz, .56) + f.hook];
      let n = cone(x, y, z, 0, f.browY - .03, .72, ...mid, f.bridge, f.bridge * 1.12); n = smin(n, cone(x, y, z, ...mid, 0, ny, nz - f.tip, f.bridge * 1.1, f.tip * .92), .06); n = smin(n, hypot(x, y - ny, z - nz + f.tip) - f.tip, .05);
      n = smin(n, el(ax - f.wing * 1.45, y - ny + .015, z - nz + f.tip + .10, f.wing, f.wing * .82, f.wing * 1.35), .05);
      d = smin(d, n, .07);
    }
    return d;
  };
}
const surfZ = (sdf, x, y, from = 1.7) => { let z = from; for (let i = 0; i < 40; i++) { const d = sdf(x, y, z); if (d < .002) break; z -= d * .8; if (z < -.4) break; } return z; };
const HU = 148, HV = 108, HC = [0, -.12, 0];
const PHI = u => { const s = u * 2 - 1; return PI * (.27 * s + .73 * s * s * s); }, THE = v => PI * (v + .06 * (sin(2 * PI * (v - .1)) + sin(.2 * PI)));
function* headBase(f) {
  const sdf = headSDF(f), R = new Float32Array((HU + 1) * (HV + 1)), A = new Float32Array(R.length), D = new Float32Array(R.length * 3);
  for (let b = 0; b <= HV; b++) {
    const th = clamp(THE(b / HV), 0, PI), st = sin(th), dy = cos(th); let pr = 1.9;
    for (let a = 0; a <= HU; a++) {
      const k = b * (HU + 1) + a; if (a === HU) { R[k] = R[b * (HU + 1)]; A[k] = A[b * (HU + 1)]; } const ph = PHI(a / HU), dx = sin(ph) * st, dz = cos(ph) * st; D[k * 3] = dx; D[k * 3 + 1] = dy; D[k * 3 + 2] = dz; if (a === HU) continue;
      let r = b > 1 ? R[k - HU - 1] + .02 : pr + .3; for (let i = 0; i < 26; i++) { const d = sdf(HC[0] + dx * r, HC[1] + dy * r, HC[2] + dz * r); r -= d * .85; if (abs(d) < .0025) break; } pr = r;
      R[k] = r; const x = HC[0] + dx * (r + .16), y = HC[1] + dy * (r + .16), z = HC[2] + dz * (r + .16); A[k] = clamp(sdf(x, y, z) / .16, 0, 1);
    }
    if (b % 16 === 15) yield;
  }
  // Soften the staircase where a ray grazes the side of the nose
  for (let n = 0; n < 2; n++) { const Q = R.slice(), W = HU + 1; for (let b = 1; b < HV; b++) for (let a = 0; a < HU; a++) { const k = b * W + a, l = b * W + (a + HU - 1) % HU, r = b * W + (a + 1) % HU; R[k] = Q[k] * .4 + (Q[l] + Q[r]) * .2 + (Q[k - W] + Q[k + W]) * .1; if (!a) R[b * W + HU] = R[k]; } }
  return { f, sdf, R, A, D };
}
// Any skin that hugs the head: the face itself, hair, beards, scarves, caps. fn(p, front, k) returns thickness (below 0 hides it).
function shell(K, H, thick, o = {}) {
  const { R, D } = H, T = new Float32Array((HU + 1) * (HV + 1)), i0 = K.i.length, base = K.p.length / 3; K.grid(HU, HV, (u, v) => { const k = Math.round(v * HV) * (HU + 1) + Math.round(u * HU), r = R[k], dx = D[k * 3], dy = D[k * 3 + 1], dz = D[k * 3 + 2], t = thick ? thick(HC[0] + dx * r, HC[1] + dy * r, HC[2] + dz * r, k) : 0, q = r + t; T[k] = t; const p = [HC[0] + dx * q, HC[1] + dy * q, HC[2] + dz * q]; return o.post ? o.post(p, t) : p; }, { ...o, wrap: 1 });
  if (o.whole) return K; // drop what lies buried under the skin, or it shows when the mouth opens
  let w = i0; const I = K.i; for (let i = i0; i < I.length; i += 3) if (max(T[I[i] - base], T[I[i + 1] - base], T[I[i + 2] - base]) > -.024) { I[w++] = I[i]; I[w++] = I[i + 1]; I[w++] = I[i + 2]; } I.length = w; return K;
}
const strokeD = (P, x, y) => { let m = 9; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], vx = b[0] - a[0], vy = b[1] - a[1], t = clamp(((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy)); m = min(m, hypot(x - a[0] - vx * t, y - a[1] - vy * t)); } return m; };
// Face paint: skin {base, lo (shadow tone), red, lite, beard (stubble colour), stub 0-1, kohl, lip}
function buildHead(K, H, skin) {
  const f = H.f, { A } = H, L = f.lines, crease = (x, y, z) => { if (z < .1) return 0; let c = 0; for (const q of L) { const X = q.side ? x * q.side : q.one ? x : abs(x), d = strokeD(q.p, X, y); if (d < q.w * 3) c += q.d * exp(-d * d / (q.w * q.w)); } return c; };
  const store = {};
  shell(K, H, (x, y, z, k) => { const c = crease(x, y, z); store[k] = c; let t = -c; if (f.bags) t += f.bags * exp(-((abs(x) - f.eyeX) ** 2 / .018 + (y - f.eyeY + .20) ** 2 / .0035)) * (z > .3 ? 1 : 0); return t; }, { whole: 1,
    c: (u, v, x, y, z) => { const k = Math.round(v * HV) * (HU + 1) + Math.round(u * HU), ax = abs(x), fr = ss(.1, .5, z); let c = C(skin.base);
      const ao = A[k]; c = mix(c, skin.lo, (1 - ss(.15, .95, ao)) * .85);
      c = mix(c, skin.red, fr * (.50 * exp(-((ax - .42) ** 2 + (y + .26) ** 2) / .040) + .55 * exp(-(x * x / .012 + (y - f.noseY) ** 2 / .012)) + .18 * exp(-(x * x / .05 + (y - f.chinY) ** 2 / .02))));
      c = mix(c, skin.lite, fr * (.45 * exp(-(x * x / .10 + (y - .55) ** 2 / .05)) + .30 * exp(-((ax - .40) ** 2 / .02 + (y - .02) ** 2 / .012)) + .45 * exp(-(x * x / .0016 + (y - .0) ** 2 / .05))));
      c = mix(c, skin.lo, fr * .55 * exp(-((ax - f.eyeX) ** 2 / .035 + (y - f.eyeY) ** 2 / .012)));
      if (skin.stub) { const b = ss(-.36, -.62, y + .30 * exp(-(x * x) / .02) * 0 - ax * .25 + .1) * ss(.0, .3, z + .25) * (1 - .8 * exp(-(x * x / .10 + (y - f.mouthY) ** 2 / .010))); c = mix(c, skin.beard, b * skin.stub * (.75 + .5 * vn(x * 40, y * 40))); }
      c = mix(c, shade(skin.lo, .62), clamp((store[k] || 0) / .035) * .75);
      const nz = exp(-((ax - f.wing * 1.05) ** 2 / .0012 + (y - f.noseY - f.noseUp + f.wing * .95) ** 2 / .0010)) * fr; c = mix(c, shade(skin.lo, .30), nz * .9);
      return c; },
    m: (u, v, x, y, z) => [.22 + .16 * exp(-(x * x / .02 + (y - f.noseY) ** 2 / .06)), 1, 0, 0],
    j: (u, v, x, y, z) => ss(f.mouthY + .015, f.mouthY - .05, y + max(0, abs(x) - f.mw) * -.25) * ss(-.15, .30, z)
  });
  // Ears
  if (f.ear) for (const s of [-1, 1]) K.move(s * (f.w * .985), -.04, -.10, 0, s * -.42, s * -.10, [s * f.ear, f.ear, f.ear]).grid(18, 14, (u, v) => { const a = u * 2 * PI, r = sin(v * PI), q = -cos(v * PI), y = cos(a) * r, z = sin(a) * r, rim = hypot(y, z), taper = y < 0 ? .72 : 1; let x = q * .055; if (q > 0) x += .045 * ss(.55, .85, rim) - .025 * (1 - ss(.2, .7, hypot(y * 1.1 + .1, z - .15))); return [x + .03 + (z < 0 ? -z * .10 : 0), y * .235 * (y < 0 ? 1.05 : 1) - .02, z * .145 * taper]; }, { wrap: 1, c: (u, v) => mix(mix(skin.base, skin.red, .45), skin.lo, v > .55 && sin(v * PI) < .7 && sin(v * PI) > .1 ? .75 : .1), m: SKIN }).ell(-.01, -.03, .0, .05, .13, .09, { nu: 8, nv: 6, c: mix(skin.lo, skin.red, .3), m: SKIN }).pop();
}
// Lips, mouth and teeth sit on the face and follow its deformation.
function buildMouth(K, H, skin, o = {}) {
  const f = H.f, my = f.mouthY, mw = f.mw, S = (x, y) => surfZ(H.sdf, x, y), up = [], lo = [], cu = o.curve || 0;
  for (let i = 0; i <= 10; i++) { const s = i / 5 - 1, a = 1 - s * s, x = s * mw, bow = .016 * (exp(-((abs(s) - .28) ** 2) / .02) - .6 * exp(-s * s / .008)); const yl = my + cu * s * s; up.push([x, yl + f.lipU * .55 * sqrt(a) + bow * a, S(x, yl + f.lipU * .5) - .004]); lo.push([x * .93, yl - f.lipL * .75 * sqrt(a), S(x, yl - f.lipL * .8) - .004]); }
  const lc = (k) => (u, v) => mix(skin.lip, skin.lo, k * ss(.62, .95, sin(u * 2 * PI) * .5 + .5) * .5 + .35 * pow(abs(v * 2 - 1), 4));
  const n0 = K.n.length; K.grid(20, 5, (u, v) => { const x = (u * 2 - 1) * mw * .93, s = u * 2 - 1, y = my + cu * s * s + (.5 - v) * .012; return [x, y + .034 * v, S(x, y) + .016 - .012 * v]; }, { flip: 1, c: (u, v) => v > .02 && v < .21 && abs(u - .5) < .34 ? C('#e6d8be') : mix('#240808', '#6a201c', ss(.5, 1, v)), m: [0, 0, .10, 0], j: (u, v) => v * (1 - .5 * pow(abs(u * 2 - 1), 3)) }); for (let i = n0; i < K.n.length; i += 3) { K.n[i] = K.n[i + 1] = 0; K.n[i + 2] = 1; } // the mouth stays dark inside
  K.tube(up, v => f.lipU * pow(sin(clamp(v, .001, .999) * PI), .55) + .006, { nv: 24, nu: 10, cap: 0, flat: .75, up: [0, 0, 1], c: lc(1), m: [.35, .8, 0, 0], j: (u, v) => .45 * pow(abs(v * 2 - 1), 6) });
  K.tube(lo, v => f.lipL * pow(sin(clamp(v, .001, .999) * PI), .6) + .006, { nv: 24, nu: 10, cap: 0, flat: .8, up: [0, 0, 1], c: lc(-1), m: [.42, .8, 0, 0], j: (u, v) => 1 - .5 * pow(abs(v * 2 - 1), 5) });
}
function eyeParts(H, skin, o) { // built around the eyeball centre
  const f = H.f, r = f.eyeR, ball = new Part(), up = new Part(), low = new Part(), glint = new Part(), st = [0, .10, .16, .165, .30, .36, .44, .455, .47, .6, .8, 1, 1.4, 2, 2.6, PI];
  ball.grid(22, st.length - 1, (u, v) => { const t = st[Math.round(v * (st.length - 1))], a = -u * 2 * PI, k = t < .45 ? 1.02 : 1; return [r * sin(t) * cos(a) * k, r * sin(t) * sin(a) * k, r * cos(t) * k]; }, { wrap: 1, m: [.5, 0, .05, 0], c: (u, v) => { const t = st[Math.round(v * (st.length - 1))]; return t < .163 ? C('#080507') : t < .32 ? mix(o.iris, '#ffffff', .05 + .07 * sin(u * 40)) : t < .40 ? C(o.iris) : t < .46 ? shade(o.iris, .3) : mix('#e9dfcf', '#b98a78', ss(.7, 1.5, t)); } });
  glint.ell(-.040, .034, r * 1.0, .022, .026, .012, { nu: 8, nv: 6, c: '#fff', m: [0, 0, 1.6, 0] });
  const lidc = mix(skin.base, skin.lo, .45), R = r * 1.085, lash = o.kohl || shade(skin.lo, .16), lw = o.lash || .017;
  const lid = (K, sg) => { K.grid(18, 12, (u, v) => { const e = v * 2.2 * sg, a = (u - .5) * PI, x = sin(a), w = cos(a), q = R * (1 + .02 * sin(min(v * 9, PI))); return [q * x * 1.10, q * w * sin(e), q * w * cos(e)]; }, { flip: sg < 0, c: (u, v) => mix(o.shadow && sg > 0 ? mix(lidc, o.shadow, .8 * (1 - ss(.2, .55, v))) : lidc, shade(skin.lo, .55), exp(-((v - .34) ** 2) / .004) * (sg > 0 ? .65 : .25)), m: SKIN });
    const pts = []; for (let i = 0; i <= 8; i++) { const a = (i / 8 - .5) * PI * .98, wing = i === 8 || i === 0 ? (o.wing || 0) : 0; pts.push([R * 1.10 * sin(a) * (1 + wing), wing * .06 * sg, R * cos(a) * 1.012 + (wing ? .0 : 0)]); } K.tube(pts, v => (sg > 0 ? lw : lw * (o.low || .45)) * (.35 + .65 * sin(clamp(v, .02, .98) * PI)), { nv: 18, nu: 6, c: lash, m: [.2, 0, 0, 0], cap: 0 }); };
  lid(up, 1); lid(low, -1); return { ball, up, low, glint };
}
// Chunky brow made of overlapping strokes; side s.
function browPart(H, s, o) {
  const f = H.f, K = new Part(), a = o.path || [[.10, f.browY + .035], [.24, f.browY + .085], [.38, f.browY + .085], [.54, f.browY + .00]], P = a.map(q => [s * q[0], q[1], surfZ(H.sdf, q[0], q[1]) + .012]);
  K.tube(P, v => o.w * (.55 + .6 * sin(PI * pow(v, .7)) * 1) * (1 - .55 * v), { nv: 22, nu: 8, flat: .55, cap: .12, up: [0, 0, 1], lump: (u, v) => .16 * sin(v * 46 + u * 6) + .1 * vn(v * 20, u * 5), c: (u, v) => mix(o.c, shade(o.c, .5), vn(v * 26, u * 6)), m: HAIR }); return K;
}

/* ---------- hands ---------- */
// Local frame: fingers +y, palm faces +z, thumb to +x (right hand). curl per finger 0..1, spread, thumb [out, across, curl].
function handPart(skin, side, pose, o = {}) {
  const K = new Part(), s = side; K.move(0, 0, 0, 0, 0, 0, [s, 1, 1]); const big = o.big || 1;
  K.grid(18, 10, (u, v) => { const a = u * 2 * PI, e = .72, X = sin(a), Z = cos(a), y = v, w = lerp(.205, .285, ss(.1, .55, y)) * (y > .9 ? .93 : 1), th = lerp(.17, .115, ss(0, .5, y)), en = sqrt(clamp(min(v + .05, 1.10 - v) / .12)); return [Math.sign(X) * pow(abs(X), e) * w * en + .01, -.16 + y * .80, Math.sign(Z) * pow(abs(Z), .85) * th * en + .02 * sin(y * PI)]; }, { wrap: 1, c: (u, v) => mix(skin.base, mix(skin.red, skin.lo, .3), .25 + .25 * (cos(u * 2 * PI) > 0 ? 1 : 0)), m: SKIN });
  K.ell(.17, .17, .055, .15, .25, .12, { nu: 10, nv: 8, c: mix(skin.base, skin.red, .3), m: SKIN });
  const seg = (P, r0, r1, nail) => { K.tube(P, v => lerp(r0, r1, v) * (1 + .07 * cos(v * PI * 4.4)), { nu: 8, nv: 13, cap: .10, c: (u, v) => mix(mix(skin.base, skin.red, .22 + .4 * ss(.82, 1, v)), skin.lo, .35 * exp(-((v - .36) ** 2) / .001) + .3 * exp(-((v - .7) ** 2) / .001) + .35 * (1 - ss(0, .12, v))), m: SKIN }); };
  const L = [.50, .56, .52, .42], X = [.205, .068, -.070, -.198], Y = [.60, .635, .62, .565], sp = pose.spread === undefined ? .06 : pose.spread;
  for (let i = 0; i < 4; i++) { const c = pose.curl[i], a = [.95, 1.45, .9].map(q => q * c), fan = (1.5 - i) * sp; let p = [X[i], Y[i], .01], ang = .08, P = [[X[i] * .97, Y[i] - .10, .01], p]; [.46, .32, .25].forEach((k, j) => { ang += a[j]; const l = L[i] * k * big; const h = cos(ang) * l; p = [p[0] + sin(fan) * h, p[1] + cos(fan) * h, p[2] + sin(ang) * l]; P.push(p); }); seg(P, .094, .072); }
  const [out, acr, cu] = pose.thumb; { let p = [.20, .12, .05], P = [p], d = [sin(out), cos(out) * .85, acr]; [.24, .20, .17].forEach((l, j) => { const n = hypot(...d); p = [p[0] + d[0] / n * l, p[1] + d[1] / n * l, p[2] + d[2] / n * l]; P.push(p); d = [d[0] - cu * .7, d[1] + .1, d[2] + cu * .4]; }); seg(P, .108, .078); }
  K.pop(); return K;
}
const POSE = { rest: { curl: [.28, .34, .40, .46], thumb: [.75, .25, .1] }, open: { curl: [.06, .05, .08, .12], spread: .16, thumb: [1.05, .15, 0] }, fist: { curl: [1, 1, 1, 1], spread: .01, thumb: [.55, .75, .75] }, point: { curl: [.05, .95, 1, 1], spread: .02, thumb: [.45, .7, .6] }, pinch: { curl: [.50, .62, .55, .5], spread: .06, thumb: [.42, .75, .15] }, grip: { curl: [.72, .76, .80, .82], spread: .02, thumb: [.5, .8, .55] }, brush: { curl: [.42, .50, .72, .85], spread: .02, thumb: [.35, .85, .15] }, flat: { curl: [.10, .10, .10, .12], spread: .02, thumb: [.5, .2, .2] } };

/* ---------- rig ---------- */
class Rig {
  constructor(stage) { this.st = stage; this.bones = {}; this.lags = []; this.uE = { value: new T3.Vector4() }; this.uM = { value: new T3.Vector4() }; this.root = new T3.Group(); stage.scene.add(this.root); }
  bone(n, parent, x, y, z) { const g = new T3.Group(), P = parent ? this.bones[parent] : null; g.piv = [x, y, z]; if (P) { g.position.set(x - P.piv[0], y - P.piv[1], z - P.piv[2]); P.add(g); } else { g.position.set(x, y, z); this.root.add(g); } g.base = g.position.clone(); g.uLag = { value: V() }; g.soft = 1; return this.bones[n] = g; }
  mesh(K, bone, o = {}) { const b = this.bones[bone], m = this.st.mesh(K, { face: o.face, uLag: b.uLag, uE: this.uE, uM: this.uM, tex: o.tex, wind: o.wind }); if (!o.local) m.position.set(-b.piv[0], -b.piv[1], -b.piv[2]); b.add(m); b.lagging = 1; return m; }
  // Limb segment with its joint at the origin, lying along +y; +z points toward the elbow side.
  limb(n) { const g = new T3.Group(); g.soft = 1; g.uLag = { value: V() }; g.lagging = 1; g.piv = [0, 0, 0]; this.bones.chest.add(g); return this.bones[n] = g; }
  aim(g, from, to, pole) { const y = V().subVectors(to, from).normalize(), z = pole.clone().addScaledVector(y, -pole.dot(y)).normalize(), x = V().crossVectors(y, z); g.position.copy(from); g.quaternion.setFromRotationMatrix(new T3.Matrix4().makeBasis(x, y, z)); }
  // Two-bone reach, in bust space. h = {at, f (finger direction), n (palm normal), el (elbow pull)}
  arm(s, h) {
    const k = s < 0 ? 'R' : 'L', c = this.bones.chest.piv, A = this.armLen, S = V(...this.shoulder[k]), W = V(...h.at), el = V(...(h.el || [s * .8, -1, -.35])), D = V().subVectors(W, S); let d = D.length(); const mx = A[0] + A[1] - .02; if (d > mx) { D.multiplyScalar(mx / d); d = mx; W.copy(S).add(D); } if (d < abs(A[0] - A[1]) + .1) d = abs(A[0] - A[1]) + .1;
    const x = (A[0] * A[0] - A[1] * A[1] + d * d) / (2 * d), y = sqrt(max(0, A[0] * A[0] - x * x)), dir = D.clone().normalize(), pn = el.addScaledVector(dir, -el.dot(dir)).normalize(), E = S.clone().addScaledVector(dir, x).addScaledVector(pn, y), off = V(-c[0], -c[1], -c[2]);
    S.add(off); E.add(off); W.add(off); this.aim(this.bones['up' + k], S, E, pn); this.aim(this.bones['lo' + k], E, W, pn.clone());
    const H = this.bones['hand' + k], fy = V(...h.f).normalize(), nz = V(...h.n); nz.addScaledVector(fy, -nz.dot(fy)).normalize(); H.position.copy(W); H.quaternion.setFromRotationMatrix(new T3.Matrix4().makeBasis(V().crossVectors(fy, nz), fy, nz));
  }
  setHand(k, a, b, t) { const h = this.hands[k], A = h.poses[a], B = h.poses[b]; if (!A || !B) return; const key_ = a + b + Math.round(t * 60); if (h.now === key_) return; h.now = key_; for (const n of ['position', 'normal']) { const o = h.mesh.geometry.attributes[n], x = A.attributes[n].array, y = B.attributes[n].array, z = o.array; for (let i = 0; i < z.length; i++) z[i] = x[i] + (y[i] - x[i]) * t; o.needsUpdate = true; } }
  lag(dt) { const p = V(); for (const n in this.bones) { const b = this.bones[n]; if (!b.lagging) continue; p.set(0, n === 'head' ? -.6 : .8, .4).applyMatrix4(b.matrixWorld); if (!b.fol) { b.fol = p.clone(); b.vel = V(); } const st = 70 * b.soft, da = 7; b.vel.x += ((p.x - b.fol.x) * st - b.vel.x * da) * dt; b.vel.y += ((p.y - b.fol.y) * st - b.vel.y * da) * dt; b.vel.z += ((p.z - b.fol.z) * st - b.vel.z * da) * dt; b.fol.addScaledVector(b.vel, dt); const L = b.uLag.value.subVectors(b.fol, p); if (L.length() > .55) L.setLength(.55); } }
}
// Standard person: skeleton, head, eyes, neck, hands. d = the ruler's definition.
function* person(stage, d) {
  const r = new Rig(stage), f = { ...FACE0, ...d.face }, skin = d.skin; r.d = d; r.f = f; r.uM.value.set(f.mw, f.mouthY, f.hinge, 0);
  r.bone('hip', null, 0, -6.2, 0); r.bone('chest', 'hip', 0, -4.2, 0); r.bone('neck', 'chest', 0, -1.65, -.25); r.bone('head', 'neck', 0, -.80, -.22);
  const H = r.H = HEADS[d.id] || (HEADS[d.id] = yield* headBase(f)); let K = new Part(); buildHead(K, H, skin); yield; buildMouth(K, H, skin, d.mouth); yield; if (d.hair) d.hair(K, H, r); yield; r.mesh(K, 'head', { face: 1 }); yield;
  r.eyes = []; for (const s of [-1, 1]) { const g = new T3.Group(), ez = f.eyeZ + surfZ(H.sdf, f.eyeX, f.eyeY) - f.eyeR * .62, e = eyeParts(H, skin, d.eye); g.position.set(s * f.eyeX, f.eyeY - r.bones.head.piv[1], ez - r.bones.head.piv[2]); const ti = new T3.Group(); ti.rotation.z = s * f.tilt; ti.rotation.y = s * .20; g.add(ti); r.bones.head.add(g); const mk = (p, pa) => { const m = stage.mesh(p, { uLag: stage.zero }); pa.add(m); return m; }; r.eyes.push({ s, ball: mk(e.ball, g), up: mk(e.up, ti), low: mk(e.low, ti), glint: mk(e.glint, g) }); }
  r.brows = [-1, 1].map(s => { const n = 'brow' + s, x = s * .3, y = f.browY + .06, b = r.bone(n, 'head', x, y, .8); r.mesh(browPart(H, s, d.brow), n); b.lagging = 0; return b; });
  K = new Part(); const nk = f.neck, nw = d.neckLines || 0; K.lathe([[-2.3, nk * 2.1, nk * 1.35, -.22], [-1.85, nk * 1.55, nk * 1.10, -.22], [-1.45, nk * 1.04, nk * .98, -.17], [-1.0, nk * .98, nk, -.12], [-.55, nk * .96, nk, -.08]], { nu: 36, nv: 22, fold: (a, y) => { const q = abs(a > PI ? a - 2 * PI : a); return .055 * bump((q - lerp(.25, 1.0, ss(-1.9, -.8, y))) ** 2, .22) + .05 * bump(q * q + (y + 1.35) ** 2 * 6, .3) * (d.apple || 0) + nw * sin(y * 24) * .5; }, c: (u, v, x, y, z) => mix(skin.base, skin.lo, .25 + .55 * ss(-1.25, -.85, y)), m: SKIN }); r.mesh(K, 'neck'); yield;
  r.armLen = d.armLen || [1.75, 1.65]; const sw = d.sw || 1.45, sy = d.sy || -2.15; r.shoulder = { R: [-sw, sy, -.05], L: [sw, sy, -.05] }; r.hands = {};
  for (const s of [-1, 1]) { const k = s < 0 ? 'R' : 'L'; r.limb('up' + k); r.limb('lo' + k); r.limb('hand' + k); const P = {}; for (const n of (d.poses && d.poses[k]) || ['rest']) P[n] = handPart(skin, s < 0 ? 1 : -1, typeof n === 'string' ? POSE[n] : n, d.handOpt || {}).geo(); const first = Object.keys(P)[0], g = P[first].clone(); r.hands[k] = { poses: P, mesh: stage.meshGeo(g, { uLag: stage.zero }) }; r.bones['hand' + k].add(r.hands[k].mesh); yield; }
  yield; if (d.body) { const it = d.body(r, stage); if (it && it.next) yield* it; } return r;
}
const REST = () => ({ hp: 0, hy: 0, hr: 0, by: 0, bp: 0, br: 0, gx: 0, gy: 0, bl: 0, br_: 0, frown: 0, sl: 0, sr: 0, squint: 0, wide: 0, jaw: 0, puck: 0, blink: 0, breath: 1, shrug: 0, hand: {} });
function applyPose(r, P, t) {
  const B = r.bones, f = r.f, br = sin(t * 1.75) * .5 + .5, b = br * P.breath;
  B.hip.rotation.set(P.bp, P.by, P.br); B.chest.scale.set(1 + .010 * b, 1 + .006 * b, 1 + .022 * b); B.chest.rotation.set(-.010 * b, P.by * .25, 0); B.chest.position.y = B.chest.base.y + .02 * b;
  B.neck.rotation.set(P.hp * .35 - P.bp * .5 + .008 * b, P.hy * .38, P.hr * .4 - P.br * .4, 'YXZ'); B.head.rotation.set(P.hp * .65 - P.bp * .5, P.hy * .62, P.hr * .6 - P.br * .6, 'YXZ');
  r.uE.value.set(max(0, P.jaw) * .34, P.sl, P.sr, P.puck);
  const blink = P.blink, gy = clamp(P.gy, -.35, .35), gx = clamp(P.gx, -.55, .55);
  for (const e of r.eyes) { const lead = e.s * -.02; e.ball.rotation.set(-gy, gx + lead, 0, 'YXZ'); const sm = max(0, e.s < 0 ? P.sl : P.sr), open = f.lid + P.wide * .20 - P.squint * .26 - sm * .04 + gy * .55, lowO = -f.lidLow + P.squint * .20 + sm * .13 + min(0, gy) * .2; e.glint.visible = lerp(open, -.13, blink) > .16; e.up.rotation.x = -lerp(open, -.13, blink); e.low.rotation.x = -lerp(lowO, -.12, blink * .75); }
  const bw = (g, s, q) => { g.position.copy(g.base); g.position.y += q * .13 - P.frown * .035; g.position.x -= s * P.frown * .035; g.position.z += max(0, q) * -.03; g.rotation.z = s * (P.frown * .26 + q * .06 - (P.sad || 0) * .25); }; bw(r.brows[0], -1, P.bl); bw(r.brows[1], 1, P.br_);
  for (const s of [-1, 1]) { const k = s < 0 ? 'R' : 'L', h = P.hand[k]; if (h) { r.shoulder[k][1] = (r.d.sy || -2.15) + .05 * b + .16 * P.shrug; r.arm(s, h); if (h.p) r.setHand(k, h.p[0], h.p[1] || h.p[0], h.p[2] || 0); } }
}

/* ---------- stage: renderer, lights, painted planes ---------- */
const EMB = { crimson: 'M14.5 20.4L14.3 17.2L17.7 16.1L17.7 19.7ZM14.5 20.4L17.1 19L18.7 21.7L15.8 23ZM18.4 17.8L16.4 15.2L18.7 12.4L20.6 15.5ZM18.4 17.8L19.7 15.2L22.6 16.6L20.8 19.3ZM20.2 13.5L17.1 12.4L17.5 8.8L20.8 10.3ZM20.2 13.5L19.9 10.6L23.1 10.2L23 13.4ZM19.3 8.9L16.2 9.6L14.5 6.4L18.1 5.9ZM19.3 8.9L17.5 6.6L20 4.5L21.7 7.2ZM16.1 5.5L13.9 7.8L10.7 6L13.5 3.6ZM16.1 5.5L13.4 4.6L14.3 1.5L17.2 2.8ZM9.5 20.4L6.3 19.7L6.3 16.1L9.7 17.2ZM9.5 20.4L8.2 23L5.3 21.7L6.9 19ZM5.6 17.8L3.4 15.5L5.3 12.4L7.6 15.2ZM5.6 17.8L3.2 19.3L1.4 16.6L4.3 15.2ZM3.8 13.5L3.2 10.3L6.5 8.8L6.9 12.4ZM3.8 13.5L1 13.4L0.9 10.2L4.1 10.6ZM4.7 8.9L5.9 5.9L9.5 6.4L7.8 9.6ZM4.7 8.9L2.3 7.2L4 4.5L6.5 6.6ZM7.9 5.5L10.5 3.6L13.3 6L10.1 7.8ZM7.9 5.5L6.8 2.8L9.7 1.5L10.6 4.6ZM8.5 20.5L12 19L15.5 20.5V23L12 21.5L8.5 23Z', jade: 'M12 2L15.5 8L14 16H10L8.5 8ZM6.5 5L8 9L9 16L5.5 14L4 9ZM17.5 5L20 9L18.5 14L15 16L16 9ZM1 9.5L4 12L7.5 17H4.5L1.5 14ZM23 9.5L22.5 14L19.5 17H16.5L20 12ZM5 18.5H19L16 22H8Z', gold: 'M12 5.5L16.6 7.4L18.5 12L16.6 16.6L12 18.5L7.4 16.6L5.5 12L7.4 7.4ZM10.6 1H13.4L13 4H11ZM10.6 23H13.4L13 20H11ZM1 10.6V13.4L4 13V11ZM23 10.6V13.4L20 13V11ZM3.2 5.2L5.2 3.2L7 5.6L5.6 7ZM20.8 5.2L18.8 3.2L17 5.6L18.4 7ZM3.2 18.8L5.2 20.8L7 18.4L5.6 17ZM20.8 18.8L18.8 20.8L17 18.4L18.4 17Z', azure: 'M11 1H13V3H21L19 8L21 14H13V16H23L19.5 22H5L1 15H11V14H4L6.5 8L4 3H11Z', persia: 'M12 1L14.9 5L19.8 4.2L19 9.1L23 12L19 14.9L19.8 19.8L14.9 19L12 23L9.1 19L4.2 19.8L5 14.9L1 12L5 9.1L4.2 4.2L9.1 5ZM12 7.5L16.5 12L12 16.5L7.5 12Z', mongol: 'M6 1H9L10 4C20 7 20 17 10 20L9 23H6L7 18C15 16 15 8 7 6ZM4 5H5.6V19H4ZM7 11H13V13H7ZM19 8L23.5 12L19 16Z', inca: 'M2 21V16H6V11H10V5H14V11H18V16H22V21ZM10 14H14V18H10Z', aztec: 'M4 15L8 12H16L20 15V17H4ZM1 19H23V21.5H1ZM11 1L13 4V11H11ZM6 4L8.5 6V11H7ZM18 4L15.5 6V11H17Z', ottoman: 'M12 1L14.5 6L19 3L18.5 10L14 15H13V23H11V15H10L5.5 10L5 3L9.5 6ZM10 22L4 19L3 13L8 16ZM14 22L20 19L21 13L16 16Z', han: 'M12 1L20.5 9.5L12 18L3.5 9.5ZM12 4.6L7.1 9.5L12 14.4L16.9 9.5ZM12 6.6L14.9 9.5L12 12.4L9.1 9.5ZM11 18.5H13V23H11ZM7.5 17L9.5 18L7.5 23H5.5ZM16.5 17L14.5 18L16.5 23H18.5Z', aksum: 'M8.5 20V5L10 1.5H14L15.5 5V20ZM11 5H13V7.5H11ZM11 9.5H13V12H11ZM11 14H13V18H11ZM4 21H20V23H4Z', egypt: 'M12 11L1.5 6.5L4.5 2.5L8 4.5L12 1L16 4.5L19.5 2.5L22.5 6.5ZM11 12H13V23H11ZM10 22L4 14L7 13L10 17ZM14 22L20 14L17 13L14 17Z' };
const ANY = 'M12 2L14.6 8.2L21 5.6L18.2 12L21 18.4L14.6 15.8L12 22L9.4 15.8L3 18.4L5.8 12L3 5.6L9.4 8.2ZM12 9.4L9.4 12L12 14.6L14.6 12Z', EMBOF = id => EMB[id] || ANY; // a plain star for a people without an emblem
function emblem(c, id, x, y, s) { c.save(); c.translate(x - s / 2, y - s / 2); c.scale(s / 24, s / 24); c.fill(new Path2D(EMBOF(id)), 'evenodd'); c.restore(); }
// One renderer serves every scene and portrait, so shaders compile once. It is let go when idle.
let ENG = null;
const matKey = m => m.vertexShader + m.fragmentShader + JSON.stringify(m.defines || 0) + m.transparent;
function dropEngine() { const E = ENG; ENG = null; if (!E) return; clearTimeout(E.idle); for (const m of E.keep.values()) try { m.dispose(); } catch (e) { } try { E.gl.dispose(); E.gl.forceContextLoss(); } catch (e) { } E.canvas.width = E.canvas.height = 1; }
function engine() {
  if (ENG && ENG.gl.getContext().isContextLost()) dropEngine();
  if (!ENG) { const canvas = document.createElement('canvas'), gl = new T3.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); if (!gl.capabilities.isWebGL2) throw new Error('no webgl2'); gl.autoClear = false; gl.debug.checkShaderErrors = false; const E = ENG = { gl, canvas, keep: new Map(), users: 0, user: null, idle: 0 }; canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (ENG !== E) return; const f = E.user && E.user.onlost; dropEngine(); if (f) f(); }); }
  clearTimeout(ENG.idle); return ENG;
}
class Stage {
  constructor() {
    const E = this.eng = engine(), g = this.gl = E.gl; E.users++; E.user = this; this.canvas = E.canvas; this.jobs = [];
    this.scene = new T3.Scene(); this.back = new T3.Scene(); this.scene.matrixAutoUpdate = false; this.cam = new T3.PerspectiveCamera(26, 1, .5, 120); this.lc = new T3.OrthographicCamera(-5, 5, 5, -5, 1, 40); this.trash = []; this.meshes = []; this.planes = [];
    const d = this.rt = new T3.WebGLRenderTarget(1024, 1024, { depthTexture: new T3.DepthTexture(1024, 1024, T3.UnsignedIntType), minFilter: T3.NearestFilter, magFilter: T3.NearestFilter });
    this.zero = { value: V() }; const u = this.u = { uD: { value: d.depthTexture }, uL: { value: V(0, 0, 1) }, uKey: { value: new T3.Color() }, uSky: { value: new T3.Color() }, uGnd: { value: new T3.Color() }, uRimC: { value: new T3.Color() }, uRim: { value: V(0, 0, -1) }, uFog: { value: new T3.Vector4() }, uFogR: { value: new T3.Vector2(20, 60) }, uT: { value: 0 }, uWind: { value: .035 }, uSh: { value: new T3.Matrix4() }, uGlow: { value: 1 } };
    u.uE0 = { value: new T3.Vector4() }; u.uM0 = { value: new T3.Vector4() };
  }
  mat(o) { const s = this.u, U = { uFade: o.fade || { value: 1 }, uLag: o.uLag || this.zero, uE: o.uE || s.uE0, uM: o.uM || s.uM0 }; for (const k in s) if (k[2] !== '0' && k !== 'uE0') U[k] = U[k] || s[k]; if (o.wind) U.uWind = o.wind; const def = {}; if (o.face) def.FACE = 1; if (o.tex) { def.TEX = 1; U.uTex = { value: o.tex }; }
    const fr = o.tex ? FRAG.replace('void main(){', 'uniform sampler2D uTex;\nvoid main(){').replace('vec3 al=vC*', 'vec4 tx=texture2D(uTex,vC.xy); if(tx.a<.4) discard; vec3 al=tx.rgb*(1.+vC.z)*') : FRAG;
    const m = new T3.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: fr, defines: def, side: T3.DoubleSide, transparent: !!o.fade }), dm = new T3.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: DFRAG, defines: o.face ? { FACE: 1 } : {}, side: T3.DoubleSide }); this.trash.push(m, dm); if (o.tex) this.trash.push(o.tex); return [m, dm]; }
  meshGeo(g, o = {}) { const [m, dm] = this.mat(o), q = new T3.Mesh(g, m); q.paint = m; q.depth = dm; q.cast = o.cast !== false; q.frustumCulled = false; this.trash.push(g); this.meshes.push(q); return q; }
  mesh(K, o) { return this.meshGeo(K.geo(), o); }
  add(K, o) { const m = this.mesh(K, o || {}); this.scene.add(m); return m; }
  tex(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); this.jobs.push(() => fn(x, w, h)); const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 4; t.wrapS = t.wrapT = T3.RepeatWrapping; return t; }
  // A painting at depth z. fn(ctx, X, Y) draws in world units, y up, centred on (0,0); X and Y are the half extents.
  paint(z, fn, o = {}) {
    const D = this.D - z, hh = D * Math.tan(13 * PI / 180) * 1.36, hw = hh * this.asp * (this.asp > 1 ? 1.16 : 1.04) + 1.2 - z * .065, y0 = o.y || -1, px = min(1500, Math.round(this.H * Math.max(1, Math.min(1.5, this.gl.getPixelRatio())) * (o.res || 1.12))), k = px / (hh * 2), W = min(2048, Math.round(hw * 2 * k)), kx = W / (hw * 2);
    const t = this.tex(W, px, function* (c) { c.lineCap = c.lineJoin = 'round'; c.save(); c.translate(W / 2, px / 2); c.scale(kx, -k); c.translate(0, -y0); fn(c, hw, hh, y0); c.restore(); if (o.haze) { c.globalCompositeOperation = o.alpha ? 'source-atop' : 'source-over'; c.fillStyle = o.haze; c.fillRect(0, 0, W, px); c.globalCompositeOperation = 'source-over'; } yield; if (o.brush !== 0) yield* strokesG(c, W, px, o.brush || 1, o.seed || 3, o.alpha, o.len || (o.alpha ? .5 : .62)); });
    const m = new T3.ShaderMaterial({ uniforms: { uTex: { value: t }, uT: this.u.uT, uAmp: { value: o.amp || 0 }, uTint: { value: new T3.Color(1, 1, 1) }, uFade: { value: 1 } }, vertexShader: BVERT, fragmentShader: BFRAG, transparent: !!o.alpha, depthWrite: !o.alpha }), g = new T3.PlaneGeometry(hw * 2, hh * 2), q = new T3.Mesh(g, m); q.position.set(0, y0, z); q.frustumCulled = false; q.renderOrder = z; this.trash.push(m, g, t); (o.front ? this.scene : this.back).add(q); return q;
  }
  light(o) { const u = this.u, L = V(...o.key).normalize(); u.uL.value.copy(L); u.uKey.value.set(o.keyC).multiplyScalar(o.keyI || 1.9); u.uSky.value.set(o.sky).multiplyScalar(o.skyI || .55); u.uGnd.value.set(o.gnd).multiplyScalar(o.gndI || .32); u.uRim.value.set(...o.rim).normalize(); u.uRimC.value.set(o.rimC).multiplyScalar(o.rimI || 1.6); const f = new T3.Color(o.fog || o.sky); u.uFog.value.set(f.r, f.g, f.b, o.fogA || 0); u.uFogR.value.set(...(o.fogR || [22, 60])); this.Lp = L.clone().multiplyScalar(18).add(V(0, -2, 0)); }
  // Pictures are only queued by tex() and paint(); this draws them, a little at a time.
  *flush() { while (this.jobs.length) { const it = this.jobs.shift()(); if (it && it.next) yield* it; yield; } }
  // Compile, upload and draw everything once behind the opening card. Yielding 1 gives the frame away.
  *ready() {
    const g = this.gl, E = this.eng, all = [], tx = new Set(), now = () => performance.now(); this.back.traverse(o => o.material && all.push(o)); this.scene.traverse(o => o.material && all.push(o));
    const using = (o, m, f) => { const old = o.material, kids = o.children, d = m === o.depth; o.material = m; o.children = []; g.setRenderTarget(d ? this.rt : null); f(d ? this.lc : this.cam); o.material = old; o.children = kids; g.setRenderTarget(null); }, both = o => o.cast ? [o.paint, o.depth] : [o.material];
    let n = 0; for (const o of all) for (const m of both(o)) { const k = matKey(m); if (E.keep.has(k)) continue; E.keep.set(k, m); n++; using(o, m, c => g.compile(o, c, this.scene)); yield 1; }
    if (n) { const t = now(), G = g.getContext(); for (const p of g.info.programs.slice()) { while (!p.isReady() && now() - t < 8000) yield 1; if (!G.isContextLost() && !G.getProgramParameter(p.program, G.LINK_STATUS)) throw new Error('shader: ' + G.getProgramInfoLog(p.program)); p.getUniforms(); yield; } }
    for (const o of all) { const U = o.material.uniforms, t = U && U.uTex ? U.uTex.value : o.material.map; if (t && !tx.has(t)) { tx.add(t); g.initTexture(t); yield 1; } }
    for (const o of all) { const v = o.visible; for (const m of both(o)) { o.visible = true; g.setScissorTest(true); g.setScissor(0, 0, 2, 2); using(o, m, c => g.render(o, c)); g.setScissorTest(false); o.visible = v; yield; } }
  }
  size(w, h, dpr) { this.W = w; this.H = h; this.asp = w / h; this.gl.setPixelRatio(dpr); this.gl.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  render() {
    const g = this.gl, lc = this.lc; this.scene.updateMatrixWorld(true); this.scene.matrixAutoUpdate = false;
    lc.position.copy(this.Lp); lc.up.set(0, 1, 0); lc.lookAt(0, -2, 0); lc.updateMatrixWorld(); lc.updateProjectionMatrix(); this.u.uSh.value.multiplyMatrices(lc.projectionMatrix, lc.matrixWorldInverse);
    for (const m of this.meshes) { m.material = m.depth; if (!m.cast) { m.vis = m.visible; m.visible = false; } } g.setRenderTarget(this.rt); g.clear(); g.render(this.scene, lc); for (const m of this.meshes) { m.material = m.paint; if (!m.cast) m.visible = m.vis; }
    g.setRenderTarget(null); g.clear(); g.render(this.back, this.cam); g.clearDepth(); g.render(this.scene, this.cam);
  }
  dispose() { if (this.gone) return; this.gone = 1; const E = this.eng, live = E === ENG; this.jobs = []; for (const x of this.trash) try { if (live && x.isMaterial && E.keep.get(matKey(x)) === x) { if (x.uniforms && x.uniforms.uTex) x.uniforms.uTex.value = null; } else x.dispose(); } catch (e) { } this.trash = []; this.rt.dispose(); E.users--; if (!live) return; E.gl.setRenderTarget(null); if (E.user === this) { E.user = null; E.gl.setPixelRatio(1); E.gl.setSize(1, 1, false); } if (!E.users) { clearTimeout(E.idle); E.idle = setTimeout(() => { if (ENG === E && !E.users) dropEngine(); }, 30000); } }
}
// Turns any flat drawing into brushwork: short dabs that pick up the colour beneath them.
const strokes = (...a) => { for (const _ of strokesG(...a)); };
function* strokesG(c, W, H, k, seed, keepAlpha, lenK) {
  const g = 6, w = Math.ceil(W / g), h = Math.ceil(H / g), s = document.createElement('canvas'); s.width = w; s.height = h; const q = s.getContext('2d', { willReadFrequently: true }); q.drawImage(c.canvas, 0, 0, w, h); const D = q.getImageData(0, 0, w, h).data, r = rng(seed * 977 + 5), n = Math.round(W * H / 330 * k); c.lineCap = 'round'; if (keepAlpha) c.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < n; i++) { if (i % 300 === 299) yield; const x = r() * W, y = r() * H, j = ((y / g | 0) * w + (x / g | 0)) * 4; if (D[j + 3] < 40) continue; const j2 = k => { const X = clamp(x + k * 14, 0, W - 1), Y = clamp(y + k * 9, 0, H - 1), q = ((Y / g | 0) * w + (X / g | 0)) * 4; return abs(D[q] - D[j]) + abs(D[q + 1] - D[j + 1]) + abs(D[q + 2] - D[j + 2]) > 60; }; if (j2(1) || j2(-1)) continue; const e = (r() - .5) * 18, l1 = lenK || 1, a = vn(x * .006 + seed, y * .006) * 3.6 - .9, l = (5 + r() * 14) * l1, b = r() * .30 + .12; c.strokeStyle = `rgba(${D[j] + e | 0},${D[j + 1] + e * .9 | 0},${D[j + 2] + e * .6 | 0},${b})`; c.lineWidth = 2 + r() * 5; c.beginPath(); c.moveTo(x - cos(a) * l, y - sin(a) * l); c.quadraticCurveTo(x + sin(a) * 3, y - cos(a) * 3, x + cos(a) * l, y + sin(a) * l); c.stroke(); }
  c.globalCompositeOperation = 'source-over';
}

/* ---------- costume and set helpers ---------- */
const profAt = (P, y) => { const n = P.length; if (y >= P[0][0]) return P[0]; for (let i = 1; i < n; i++) if (y >= P[i][0]) { const a = P[i - 1], b = P[i], t = (y - a[0]) / (b[0] - a[0]), p = P[max(0, i - 2)], q = P[min(n - 1, i + 1)], r = [y]; for (let k = 1; k < 4; k++) { const m1 = (b[k] - p[k]) / (b[0] - p[0]) * (b[0] - a[0]), m2 = (q[k] - a[k]) / (q[0] - a[0]) * (b[0] - a[0]), t2 = t * t, t3 = t2 * t; r[k] = (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * b[k] + (t3 - t2) * m2; } return r; } return P[n - 1]; };
const onBody = (P, a, y, off) => { const q = profAt(P, y); return [sin(a) * (q[1] + off), y, q[3] + cos(a) * (q[2] + off)]; };
const MAN = [[-1.42, .56, .52, -.22], [-1.60, .98, .60, -.20], [-1.86, 1.50, .72, -.14], [-2.35, 1.70, .92, -.06], [-3.3, 1.60, 1.02, 0], [-4.6, 1.5, 1.0, 0], [-6.6, 1.75, 1.15, 0]];
const BARE = [[-1.42, .56, .50, -.22], [-1.60, .92, .56, -.20], [-1.84, 1.30, .66, -.14], [-2.35, 1.42, .90, -.06], [-3.3, 1.24, .92, 0], [-4.3, 1.10, .86, 0], [-6.6, 1.4, 1.0, 0]];
const WOMAN = [[-1.48, .46, .44, -.22], [-1.70, .78, .52, -.20], [-1.98, 1.22, .62, -.14], [-2.45, 1.36, .86, -.04], [-3.1, 1.22, .92, 0], [-4.2, 1.02, .76, 0], [-6.6, 1.6, 1.1, 0]];
const scaleP = (P, w, d) => P.map(q => [q[0], q[1] * w, q[2] * d, q[3]]);
const garment = (K, P, o = {}) => { const y0 = o.y0 || P[0][0], y1 = o.y1 || P[P.length - 1][0], off = o.off || 0; return K.grid(o.nu || 72, o.nv || 40, (u, v) => { const a = u * 2 * PI, y = lerp(y0, y1, v); return onBody(P, a, y, off + (o.fold ? o.fold(a > PI ? a - 2 * PI : a, y) : 0)); }, { ...o, wrap: 1, c: o.c && typeof o.c === 'function' ? (u, v, x, y, z) => o.c(u > .5 ? u * 2 * PI - 2 * PI : u * 2 * PI, y, x, z) : o.c }); };
// A length of cloth laid along a path over the body. path: [angle, y]; pleats run along it.
const drape = (K, P, path, width, o = {}) => { const n = o.folds || 5, amp = o.amp === undefined ? .07 : o.amp, off = o.off || .06; return K.grid(o.nu || n * 7, o.nv || 34, (u, v) => { const p = spline(path, v), q = spline(path, min(1, v + .02)), b = spline(path, max(0, v - .02)); let dx = (q[0] - b[0]) * 1.4, dy = q[1] - b[1]; const L = hypot(dx, dy) || 1; dx /= L; dy /= L; const w = (typeof width === 'function' ? width(v) : width) * (u - .5), e = sin(u * PI), wv = u * n + .5 * wob(v * 3 + 2, 3) + (o.fan || 0) * v; const fold = pow(abs(sin(wv * PI)), .7) * amp * (.6 + .4 * vn(u * 9, v * 4)); return onBody(P, p[0] - dy * w / 1.4, p[1] + dx * w, off * pow(e, .3) + fold - .04 * (1 - pow(e, .2)) + (p[2] || 0)); }, { ...o, c: (u, v, x, y, z) => { let q = typeof o.c === 'function' ? o.c(u, v, x, y, z) : C(o.c); const wv = u * n + .5 * wob(v * 3 + 2, 3) + (o.fan || 0) * v; q = shade(q, .62 + .42 * pow(abs(sin(wv * PI)), .8)); if (o.edge && (u < .5 ? u : 1 - u) < (o.edgeW || .10) && (o.edgeSide ? (u - .5) * o.edgeSide > 0 : 1)) q = mix(q, o.edge, .95); return q; } }); };
const limbTube = (K, L, r0, r1, o = {}) => K.grid(o.nu || 20, o.nv || 16, (u, v) => { const a = -u * 2 * PI, y = lerp(-(o.over || .12), L + (o.over2 || .06), v), t = clamp(v), R = (typeof r0 === 'function' ? r0(t) : lerp(r0, r1, t)) * (1 + (o.fold ? o.fold(a, t) : 0)) * (o.cap === 0 ? 1 : sqrt(1 - pow(1 - clamp(min(v / (o.cs || .16), (1 - v) / .06)), 2))); return [cos(a) * R, y, sin(a) * R * (o.flat || 1) + (o.droop ? o.droop(t, a) : 0)]; }, { ...o, wrap: 1 });
const bareArm = (r, k, L, o = {}) => { const s = r.d.skin; let K = new Part(); limbTube(K, L[0], t => (o.r || .31) * (1 + .16 * sin(t * PI) - .18 * t + .26 * exp(-t * t / .05)), 0, { over: .30, nv: 26, cs: .22, c: (u, v) => mix(s.base, s.lo, .3), m: SKIN }); r.mesh(K, 'up' + k); K = new Part(); limbTube(K, L[1], t => (o.r || .31) * lerp(.92, .49, pow(t, .75)) * (1 + .18 * sin(min(1, t * 1.5) * PI)), 0, { over: .2, over2: .10, c: (u, v) => mix(s.base, s.lo, .2), m: SKIN }); r.mesh(K, 'lo' + k); };
const dust = (st, n, o = {}) => { const K = new Part(), r = rng(o.seed || 5), it = []; const g = new T3.BufferGeometry(), P = new Float32Array(n * 3), S = new Float32Array(n); for (let i = 0; i < n; i++) { it.push([(r() - .5) * 12, r() * 12 - 7, (r() - .5) * 14, r() * 9, .3 + r()]); S[i] = .5 + r(); } g.setAttribute('position', new T3.BufferAttribute(P, 3)); g.setAttribute('aS', new T3.BufferAttribute(S, 1));
  const col = new T3.Color(o.c || '#fff0c8'), m = new T3.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uC: { value: col }, uK: { value: (o.size || .06) }, uH: { value: 800 }, uA: { value: o.a || .5 } }, vertexShader: 'attribute float aS; uniform float uK; uniform float uH; varying float vS; void main(){vS=aS; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=max(1.5,aS*uK*uH*4.33/-p.z);}', fragmentShader: 'precision highp float; uniform vec3 uC; uniform float uA; varying float vS; void main(){float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.12,d)*uA; vec3 c=mix(uC*12.92,1.055*pow(uC,vec3(1./2.4))-.055,step(.0031308,uC)); gl_FragColor=vec4(c,a);}' }), q = new T3.Points(g, m); q.frustumCulled = false; q.renderOrder = 50; st.scene.add(q); st.trash.push(g, m);
  const v = o.v || [.15, .08]; return t => { m.uniforms.uH.value = st.H * st.gl.getPixelRatio(); for (let i = 0; i < n; i++) { const a = it[i]; P[i * 3] = ((a[0] + v[0] * t * a[4] + 600) % 12) - 6 + .3 * sin(t * .5 + a[3]); P[i * 3 + 1] = ((a[1] + 7 + v[1] * t * a[4] + 1200) % 12) - 7.5; P[i * 3 + 2] = a[2] + .3 * cos(t * .4 + a[3]); } g.attributes.position.needsUpdate = true; }; };
// Canvas painting shorthands (world units, y up).
const G2 = (c, y0, y1, ...s) => { const g = c.createLinearGradient(0, y0, 0, y1); s.forEach((q, i) => g.addColorStop(i / (s.length - 1), q)); return g; };
const poly = (c, col, ...p) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < p.length; i += 2) i ? c.lineTo(p[i], p[i + 1]) : c.moveTo(p[0], p[1]); c.closePath(); c.fill(); };
const rect = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const disc = (c, col, x, y, r, ry) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r, ry || r, 0, 0, 7); c.fill(); };
const glow = (c, col, x, y, r) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, col.slice(0, 7) + '00'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
const ridge = (c, col, X, y, h, seed, f = .3, bottom = -30) => { c.fillStyle = col; c.beginPath(); c.moveTo(-X, bottom); for (let i = 0; i <= 60; i++) { const x = -X + i / 30 * X; c.lineTo(x, y + h * (vn(x * f + seed * 9, seed) * .7 + vn(x * f * 3.1 + seed, seed + 4) * .3)); } c.lineTo(X, bottom); c.fill(); };
const clouds = (c, X, y0, y1, n, seed, hi, lo, sz = 1) => { const r = rng(seed); for (let i = 0; i < n; i++) { const x = (r() * 2 - 1) * X, y = lerp(y0, y1, r()), w = (1.4 + r() * 2.6) * sz; for (let j = 0; j < 9; j++) { const a = (j / 8 - .5) * 2; disc(c, lo, x + a * w, y - .12 * sz, w * .30 * (1.2 - abs(a)), w * .15 * (1.3 - abs(a))); } for (let j = 0; j < 9; j++) { const a = (j / 8 - .5) * 2; disc(c, hi, x + a * w * .9 + .05, y + .10 * sz * (1 - abs(a)) + r() * .1, w * .24 * (1.2 - abs(a)), w * .13 * (1.35 - abs(a))); } } };
// The falling sea: bright strip of water, then wet banks in steps down to it.
const seaBand = (c, X, y, h, o = {}) => { rect(c, G2(c, y, y - h * .5, o.a || '#6fb7b4', o.b || '#2c7f86'), -X, y - h * .5, 2 * X, h * .5); const r = rng(o.seed || 9); for (let i = 0; i < 26; i++) rect(c, 'rgba(235,250,240,.55)', (r() * 2 - 1) * X, y - r() * h * .5, .3 + r() * 1.3, .025); ['#cdb78c', '#b79c72', '#9b8a66', '#83795c'].forEach((q, i) => ridge(c, (o.mud || [])[i] || q, X, y - h * (.5 + i * .13), .20 + i * .06, 3 + i + (o.seed || 0), .5)); };
// Waving cloth with the emblem, hung from its top edge; used by several openings.
const bannerTex = (st, id, o = {}) => st.tex(512, 768, (c, w, h) => { const q = PEOPLE[id], ink = o.ink || (id === 'aksum' || id === 'gold' ? '#4a2410' : '#fff3da'); c.fillStyle = q; c.fillRect(0, 0, w, h); c.strokeStyle = ink; c.lineWidth = 14; c.strokeRect(26, 26, w - 52, h - 52); c.lineWidth = 4; c.strokeRect(46, 46, w - 92, h - 92); c.fillStyle = ink; emblem(c, id, w / 2, h * .46, 300); for (let i = 0; i < 9; i++) c.fillRect(66 + i * 43, h - 104, 28, 34), c.fillRect(66 + i * 43, 70, 28, 34); strokes(c, w, h, .7, 4, 0, .45); c.fillStyle = 'rgba(30,8,20,.20)'; c.fillRect(0, 0, w, h); });
const banner = (st, id, x, y, z, w, h, o = {}) => { const K = new Part(), t = o.tex || bannerTex(st, id, o); K.grid(26, 30, (u, v) => [(u - .5) * w, -v * h, .16 * sin(u * 9 + v * 3) * v], { c: (u, v) => [u, 1 - v, 0], m: (u, v) => [.1, 0, .1, (o.sway || 1.4) * v] }); const m = st.add(K, { tex: t, wind: o.wind || { value: .14 }, cast: o.cast }); m.position.set(x, y, z); return m; };

/* ---------- the twelve ---------- */
const WHO = {};

// VESPASIAN: a thick-necked old soldier on his own building site. A block swings up and away; he is checking the work, then you.
WHO.crimson = {
  skin: { base: '#c99a72', lo: '#80492f', red: '#b9583c', lite: '#e6c099', lip: '#a4664c', stub: .55, beard: '#8f7a6c' },
  face: { w: .84, top: .96, fw: .70, jw: .56, jy: -.72, jaw: .21, chin: .21, chinZ: .52, chinY: -.96, cheek: .17, cheekY: -.20, fat: .24, brow: .125, browY: .17, eyeR: .152, sock: .175, nose: .34, bridge: .085, tip: .125, wing: .095, hook: .045, noseY: -.30, mouthY: -.62, mw: .275, lipU: .030, lipL: .046, lid: .34, lidLow: .33, tilt: -.05, bags: .045, ear: 1.22, neck: .62, back: .95,
    lines: [{ p: [[-.42, .50], [0, .47], [.42, .50]], w: .020, d: .026, one: 1 }, { p: [[-.44, .62], [0, .60], [.40, .63]], w: .018, d: .022, one: 1 }, { p: [[-.36, .74], [0, .72], [.34, .745]], w: .018, d: .017, one: 1 }, { p: [[.055, .17], [.07, .31]], w: .018, d: .030 }, { p: [[.19, -.30], [.33, -.46], [.37, -.64]], w: .026, d: .040 }, { p: [[.52, .03], [.66, .09]], w: .013, d: .018 }, { p: [[.53, -.02], [.68, -.03]], w: .013, d: .018 }, { p: [[.52, -.06], [.65, -.13]], w: .013, d: .016 }, { p: [[.30, -.72], [.36, -.88]], w: .024, d: .026 }, { p: [[-.12, -.80], [0, -.775], [.12, -.80]], w: .024, d: .024, one: 1 }, { p: [[.14, -.17], [.28, -.21], [.42, -.17]], w: .016, d: .018 }] },
  neckLines: .012, apple: 1,
  eye: { iris: '#5a4a30', lash: .012 }, brow: { c: '#a39488', w: .062, path: [[.09, .22], [.24, .285], [.40, .28], [.58, .17]] }, mouth: { curve: -.012 },
  hair(K, H) { const c = '#b9aca0'; shell(K, H, (x, y, z) => { const side = ss(.30, .52, abs(x) + max(0, -z) * .9) * ss(.66, .30, y - max(0, -z) * .15) * ss(-.62, -.40, y) * ss(.34, .10, z); return -.05 + .11 * ss(0, .6, side) + .022 * abs(sin(y * 26 + z * 9 + 3 * vn(y * 5, z * 5))) * side; }, { c: (u, v, x, y, z) => mix(c, '#7c6e64', vn(y * 30, z * 16)), m: HAIR });
    // Laurel, worn low and square like a helmet
    const L = new Part(); K.move(0, .13, 0, -.13, 0, 0); for (let s = -1; s <= 1; s += 2) for (let i = 0; i < 10; i++) for (const q of [-1, 1]) { const a = s * (.12 + i * .235), rx = .865, rz = .97, y = .40 + q * .035, X = sin(a) * rx, Z = cos(a) * rz - .14, g = [mix('#c98f1e', '#ffd76a', h1(i * 3 + q)), 0][0]; K.move(X, y, Z, 0, a, s * (-1.15 + q * .42)).grid(8, 8, (u, v) => { const w = sin(v * PI) * .072 * (1 - v * .25), e = (u - .5) * 2; return [e * w, v * .27 - .02, .035 + .05 * sin(v * PI) - .03 * e * e]; }, { flip: 1, c: (u, v) => shade(g, abs(u - .5) < .1 ? .55 : 1), m: GOLD }).pop(); } K.tube([[-.80, .40, -.35], [-.70, .40, .38], [0, .40, .845], [.70, .40, .38], [.80, .40, -.35]], .022, { c: '#a8741a', m: GOLD }); K.pop(); },
  sw: 1.50, sy: -2.08, poses: { L: ['rest', 'grip'], R: ['grip'] }, handOpt: { big: .95 },
  *body(r, st) {
    const P = scaleP(MAN, 1.06, 1.16), white = '#dccdb4', pur = '#7c2348'; yield; let K = new Part(); yield;
    garment(K, P, { c: (a, y) => abs(abs(a) - .42) < .10 && y > -4.5 ? pur : '#dfd1b8', fold: (a, y) => .03 * sin(a * 16 + y * 1.2) * ss(-1.6, -2.6, y) }); yield;
    K.tube([[-.50, -1.60, .22], [-.2, -1.80, .44], [.2, -1.80, .44], [.50, -1.60, .22]], .05, { c: '#e6d8c0' }); yield;
    drape(K, P, [[2.6, -1.9], [1.5, -1.72], [.78, -2.05], [.15, -2.75], [-.55, -3.6], [-1.3, -4.3]], v => lerp(.75, 2.0, ss(.1, .8, v)), { folds: 6, amp: .12, off: .13, c: white, edge: pur, edgeW: .085, edgeSide: 1 }); yield;
    drape(K, P, [[1.25, -1.72], [1.15, -2.6], [1.0, -3.8], [.9, -5.4]], v => lerp(.8, 1.5, v), { folds: 5, amp: .12, off: .17, c: '#e2d5bd', edge: pur, edgeW: .08, edgeSide: -1 }); yield;
    r.mesh(K, 'chest'); yield;
    bareArm(r, 'R', r.armLen, { r: .36 }); yield; K = new Part(); yield; limbTube(K, 1.0, .50, .56, { over: .34, over2: 0, cap: .06, c: '#ece0ca', fold: (a, t) => .07 * sin(a * 7 + t * 2) * t }); yield; r.mesh(K, 'upR'); yield;
    K = new Part(); yield; limbTube(K, 1.75, .52, .60, { over: .34, c: white, fold: (a, t) => .10 * sin(a * 5 + t * 5) }); yield; r.mesh(K, 'upL'); yield; K = new Part(); yield; limbTube(K, 1.05, t => .56 + .12 * t, 0, { c: (u, v) => v > .86 ? C(pur) : shade(white, .8 + .2 * sin(u * 40)), cap: 0, over: .35, fold: (a, t) => .09 * sin(a * 6 + t * 3), droop: (t, a) => (sin(a) > 0 ? .35 * t : 0) }); yield; limbTube(K, 1.65, .30, .20, { c: this.skin.base, m: SKIN }); yield; r.mesh(K, 'loL'); yield;
    // The rolled plan
    K = new Part(); yield; K.move(.02, .42, .20, 0, 0, PI / 2 - .12); yield; K.tube([[0, -.75, 0], [0, 1.05, 0]], .105, { c: (u, v) => mix('#e9d3a2', '#c49a5e', vn(u * 9, v * 30) * .5), cap: 0, nv: 14, nu: 14 }); yield; for (const y of [-.75, 1.05]) K.ell(0, y, 0, .095, .012, .095, { c: '#8a5c30' }); yield; K.tube([[.11, .32, 0], [0, .32, .11], [-.11, .32, 0], [0, .32, -.11], [.11, .32, 0]], .022, { c: '#b7352c' }); yield; K.pop(); yield; r.hands.R.mesh.add(st.mesh(K, {}));
  },
  light: { key: [-.62, .55, .78], keyC: '#ffe3bd', keyI: 1.65, sky: '#a9b8cc', skyI: .55, gnd: '#a87a58', gndI: .42, rim: [.8, .35, -.6], rimC: '#ffb060', rimI: 1.7, fog: '#f0c38a', fogA: .5, fogR: [20, 48] },
  *set(st) {
    st.paint(-46, (c, X, Y) => { rect(c, G2(c, 9, -7, '#5f93b8', '#a9c3c0', '#f3d7a0', '#f2b46e'), -X, -40, 2 * X, 80); clouds(c, X, 1.5, 9, 9, 5, '#fff1d2', '#d9a981', 1.7); glow(c, '#fff0b8ff', -5, 2.5, 9); ridge(c, '#8fa09a', X, -3.6, 1.6, 2, .22); ridge(c, '#a58d6b', X, -5, 1.5, 6, .35); seaBand(c, X, -5.1, 3, { seed: 2 }); }, { brush: 1.1, seed: 2 }); yield;
    // Arcades going up, tier on tier
    st.paint(-22, (c, X) => { const col = ['#d9b98c', '#e8cda2', '#f0dab2']; const top = x => 2.7 + (x > 0 ? 3.2 : -1.4 + min(4.5, abs(x) * .25)) + .5 * sin(x * .7); for (let t = 0; t < 5; t++) { const y = -7 + t * 2.45; for (let i = -18; i < 19; i++) { const x = i * 1.9 + .4; if (y + 1.2 > top(x) + (h1(i * 3 + t) - .5)) continue; const d = 1 - abs(x) / 26; rect(c, G2(c, y, y + 2.4, '#c39a68', col[t % 3]), x, y, 1.95, 2.45); rect(c, '#6b3f2c', x + .42, y + .1, 1.1, 1.15); disc(c, '#6b3f2c', x + .97, y + 1.25, .55, .58); rect(c, '#8a5638', x + .42, y + .1, .22, 1.2); rect(c, '#fbe9c4', x, y + 2.18, 1.95, .16); rect(c, '#a97c50', x, y + 2.08, 1.95, .1); rect(c, '#fff0cc', x + .06, y + .1, .16, 1.95); } } c.strokeStyle = '#6d4426'; c.lineWidth = .11; for (const [x, y] of [[-5.6, 1.4], [3.2, 6.1]]) { c.beginPath(); for (let k = 0; k < 4; k++) { c.moveTo(x + k * 1.1, y - 9); c.lineTo(x + k * 1.1, y + 1); c.moveTo(x, y - k * 1.5); c.lineTo(x + 3.3, y - k * 1.5); } c.stroke(); } c.lineWidth = .2; c.beginPath(); c.moveTo(-5.6, 1.5); c.lineTo(-3.4, 7); c.lineTo(-4.4, 1.5); c.stroke(); c.lineWidth = .05; c.beginPath(); c.moveTo(-3.4, 7); c.lineTo(-3.4, 4.4); c.stroke(); rect(c, '#efd9b0', -3.9, 3.7, 1.1, .8); }, { alpha: 1, seed: 6, brush: 1, haze: 'rgba(246,216,164,.42)' }); yield;
    // Standard to one side
    const b = banner(st, 'crimson', 3.1, 2.4, -5.5, 2.5, 4.2, { ink: '#ffd98a' }); yield; let K = new Part(); yield; K.tube([[4.6, 2.5, -5.6], [1.6, 2.5, -5.6]], .09, { c: '#8a5a2c', m: WOOD }); yield; K.tube([[3.1, -9, -5.7], [3.1, 3.2, -5.7]], .10, { c: '#6d4422', m: WOOD }); yield; K.ell(3.1, 3.4, -5.7, .2, .3, .2, { c: '#e5ac3a', m: GOLD }); yield; st.add(K); yield;
    // Travertine block on its ropes
    K = new Part(); yield; K.box(0, 0, 0, 2.5, 1.75, 1.1, { r: .14, c: (u, v, x, y) => mix('#efd9ae', '#c79f6c', vn(x * 1.4 + 9, y * 6) * .9), m: STONE }); yield; for (let i = 0; i < 26; i++) K.ell((h1(i) - .5) * 4.4, (h1(i + 40) - .5) * 3.0, 1.09, .05 + .13 * h1(i + 9), .03, .03, { nu: 7, nv: 5, c: '#8c6238' }); yield; for (const x of [-1.35, 1.35]) { K.tube([[x, -1.82, -1.1], [x, -1.84, 1.12], [x, 0, 1.2], [x, 1.84, 1.12], [x * .5, 4, 0], [0, 7.5, 0]], .085, { c: (u, v) => mix('#b98a4c', '#6e4a24', .5 + .5 * sin(v * 160 + u * 6)), nv: 40 }); } const blk = st.add(K); yield; const d = dust(st, 60, { c: '#ffe6b0', a: .55, v: [.25, .05] });
    return t => { const e = pow(ss(.25, 2.5, t), 1.3); blk.position.set(-.3 + 1.2 * e, -.4 + 11 * e, 7.2); blk.rotation.set(.03 * sin(t * 1.6), .10 * sin(t * .9) - .25 * e, .035 * sin(t * 1.9)); blk.visible = t < 2.7; d(t); };
  },
  cam: t => ({ x: key(t, 0, 1.7, 3.2, 0), y: key(t, 0, -1.2, 2.8, 0), z: key(t, 0, 3.5, 1.4, 2.5, 3.6, 0) - .35 * ss(4, 11, t), ly: key(t, 0, -.4, 2.6, 0) }),
  talk: 3.0,
  act(P, t, S) {
    const turn = ss(1.7, 2.7, t), one = ss(2.5, 3.1, t);
    P.by = key(t, 1.4, .55, 3, .10); P.hy = key(t, 1.0, .60, 1.9, .62, 2.7, -.08); P.hp = key(t, 1.2, -.24, 2.6, .05); P.hr = key(t, 2.4, 0, 3.2, .07) + S.nod * .03; P.gx = key(t, 1.4, .3, 1.75, -.35, 2.6, 0); P.gy = key(t, 1.3, .25, 1.8, 0);
    const smirk = max(0, ss(S.t1 - .7, S.t1 + .1, t)); P.sl = .10 * one + .10 * S.warm; P.sr = (.30 * one + .75 * smirk) * (1 - S.hard); P.br_ += .45 * one * (1 - S.hard) + .35 * smirk; P.bl -= .22 * one; P.squint += .10 + .30 * smirk; P.frown += .12;
    const tap = t > 2.6 ? pow(max(0, sin(t * 2.6)), 3) * (.35 + .65 * (1 - S.talking)) : 0;
    P.hand.L = { at: [.98, -2.98, 1.30], f: [-.62, .74, .10], n: [-.15, .1, -1], el: [1, -.8, -.2], p: ['rest', 'grip', .55] };
    P.hand.R = { at: [-.86, -2.72 + .30 * (1 - tap), 1.52], f: [.80, .10 + .35 * (1 - tap), .35], n: [.1, -.5, -.85], el: [-1, -.7, -.3], p: ['grip'] };
  },
  motif: { wave: 'brass', bpm: 92, notes: [[0, -5], [.5, 0], [1, 0], [1.33, 2], [1.66, 4], [2, 7], [3.2, 4], [3.6, 7]], drone: [-12, -5], drum: [0, 1, 2, 2.5, 3] }
};

// Jewellery, skin and cloth used by several rulers.
const torsoSkin = (K, r, P, o = {}) => { const s = r.d.skin, m = o.muscle === undefined ? 1 : o.muscle, pec = (a, y) => m * (.10 * exp(-((abs(a) - .42) ** 2 / .09 + (y + 2.45) ** 2 / .16)) - .05 * exp(-(a * a / .008)) * ss(-3.4, -2.4, y) - .045 * exp(-((y + 2.92 + .12 * cos(a * 3)) ** 2 / .006)) * ss(1.1, .4, abs(a))) + .05 * exp(-((y + 1.75 + abs(a) * .12) ** 2 / .006)) * ss(1.3, .5, abs(a)); garment(K, P, { nu: 90, nv: 56, fold: pec, m: SKIN, c: (a, y) => mix(mix(s.base, s.lo, .18 + .5 * m * exp(-((y + 2.95 + .12 * cos(a * 3)) ** 2 / .012)) * ss(1.1, .4, abs(a)) + .3 * m * exp(-a * a / .006) * ss(-3.4, -2.2, y)), s.red, .25 * exp(-((y + 1.8) ** 2) / .05)) }); };
const collar = (K, P, o) => K.grid(o.nu || 240, o.nv || 30, (u, v) => { const a = (u - .5) * 2 * PI, y = o.y0 - v * lerp(o.back || .5, o.front, pow(cos(a / 2), 2)); return onBody(P, a, y, (o.off || .09) + (o.ridge || .02) * abs(sin(v * PI * (o.rows || 4))) + (o.lift || 0) * v); }, { c: (u, v, x, y, z) => o.c(u, v), m: o.m || GOLD });
const strand = (K, P, y0, drop, wide, r, n, c, o = {}) => { for (let i = 0; i < n; i++) { const s = i / (n - 1) * 2 - 1, a = s * wide, y = y0 - drop * pow(cos(s * PI / 2), .8), q = onBody(P, a, y, (o.off || .07) + r * .6), k = o.big && i === (n - 1) / 2 ? o.big : 1; K.ell(q[0], q[1] - (k > 1 ? r * k * .4 : 0), q[2], r * k, r * k * (o.long || 1), r * k, { nu: 8, nv: 6, c: typeof c === 'function' ? c(i) : c, m: o.m || GOLD }); } };
const ring = (K, y, R, w, c, o = {}) => K.grid(26, 8, (u, v) => { const a = -u * 2 * PI, b = v * 2 * PI, q = R + cos(b) * w * .5; return [cos(a) * q, y + sin(b) * w * (o.tall || 1), sin(a) * q]; }, { wrap: 1, c: o.gem ? (u, v) => (sin(u * PI * 2 * o.gem) > .55 && cos(v * 2 * PI) > .1 ? C(o.gemC) : C(c)) : c, m: o.m || GOLD });
const drop = (K, x, y, z, len, r, c, o = {}) => { const sw = o.sw === undefined ? .7 : o.sw; K.ell(x, y, z, .045, .045, .045, { nu: 8, nv: 6, c, m: GOLD }); K.lathe([[y, .015, .015, z, x], [y - len * .35, r * .5, r * .5, z, x], [y - len * .75, r, r, z, x], [y - len, .01, .01, z, x]], { nu: 10, nv: 10, c: o.c2 ? (u, v) => v > .45 ? C(o.c2) : C(c) : c, m: (u, v) => [o.c2 && v > .45 ? .9 : 1.6, 0, 0, sw * v] }); };
const band = (K, H, y0, h, t, o) => shell(K, H, (x, y, z) => { const w = abs(y - y0 - (o.tilt || 0) * z) / h; return w < 1 ? t : -.05; }, o);
// Woven pattern on a body or sleeve: tile = drawing for one repeat, ru and rv = repeats round and down.
const weave = (r, st, bone, tile, ru, rv, make, o = {}) => { const K = new Part(); make(K, (sh = () => 0) => (u, v, x, y, z) => [u * ru, v * rv, sh(u, v)]); return r.mesh(K, bone, { tex: st.tex(o.w || 256, o.h || 256, (c, w, h) => { tile(c, w, h); strokes(c, w, h, .8, 6, 0, .35); }) }); };

// INDRAVARMAN I: broad, serene, unhurried. Dawn on his reservoir; he pours water from a silver bowl and lets it finish before he looks up.
WHO.jade = {
  skin: { base: '#a86f47', lo: '#5a2f1e', red: '#a04a30', lite: '#cf9a6a', lip: '#8a4636', stub: 0 },
  face: { w: .85, fw: .68, jw: .52, jy: -.72, jaw: .20, chin: .17, chinZ: .54, chinY: -.95, cheek: .24, cheekX: .45, cheekY: -.20, fat: .21, brow: .075, browY: .20, eyeX: .315, eyeR: .150, sock: .145, nose: .25, bridge: .060, tip: .108, wing: .105, noseY: -.24, mouthY: -.57, mw: .275, lipU: .062, lipL: .078, lid: .27, lidLow: .30, tilt: .07, ear: 1.1, neck: .58, lines: [{ p: [[.20, -.28], [.36, -.42], [.42, -.58]], w: .024, d: .016 }, { p: [[-.11, -.80], [0, -.785], [.11, -.80]], w: .024, d: .016, one: 1 }] },
  eye: { iris: '#2c1a10', lash: .020 }, brow: { c: '#1d120d', w: .040, path: [[.09, .235], [.24, .30], [.42, .30], [.60, .19]] }, mouth: { curve: .016 },
  hair(K, H) {
    shell(K, H, (x, y, z) => { const line = .56 - ss(.30, .75, abs(x)) * .30 - ss(.35, -.3, z) * .75, e = ss(line - .02, line + .05, y); return e > 0 ? -.02 + .06 * e + .010 * sin(x * 50 + z * 20) * e : -.05; }, { c: '#17100d', m: HAIR });
    band(K, H, .60, .115, .11, { tilt: .10, c: (u, v, x, y, z) => { const a = Math.atan2(x, z); return abs(sin(a * 7)) < .30 && z > -.2 ? C('#b3262c') : mix('#d99a22', '#f8cf62', vn(a * 20, y * 30)); }, m: (u, v, x, y, z) => abs(sin(Math.atan2(x, z) * 7)) < .30 && z > -.2 ? GEM : GOLD });
    for (let i = -3; i <= 3; i++) { const a = i * .30, h = .30 - abs(i) * .045; K.move(sin(a) * .87, .74, cos(a) * .80 + .02, -.16, a, 0).grid(8, 8, (u, v) => { const w = .135 * pow(sin(clamp(v * .92 + .08) * PI), .6) * (1 - v * .3); return [(u - .5) * 2 * w, v * h * 1.25, .03 * sin(u * PI) + .02]; }, { flip: 1, c: (u, v) => hypot(u - .5, (v - .42) * .8) < .15 ? C('#2f9468') : shade('#eab343', .7 + .5 * sin(u * PI)), m: (u, v) => hypot(u - .5, (v - .42) * .8) < .15 ? GEM : GOLD }).pop(); }
    const T = []; let y = .82, R = .50; for (let i = 0; i < 5; i++) { T.push([y, R, R, -.22], [y + .10, R * 1.03, R * 1.03, -.22], [y + .13, R * .84, R * .84, -.22]); y += .19; R *= .76; } T.push([y + .22, .012, .012, -.22]); K.lathe(T, { nu: 26, nv: 70, c: (u, v) => mix('#c78a1c', '#ffdc78', .5 + .5 * sin(u * 2 * PI * 12) * (1 - v)), m: GOLD });
    for (const s of [-1, 1]) drop(K, s * .93, -.27, -.04, .52, .105, '#f0bb48', { c2: '#e0a22c' });
  },
  sw: 1.52, sy: -2.02, poses: { R: ['grip', 'rest'], L: ['flat', 'open'] },
  *body(r, st) {
    const s = this.skin, P = scaleP(BARE, 1.06, 1.12), K = new Part(); yield; torsoSkin(K, r, P, { muscle: .45 }); yield;
    collar(K, P, { y0: -1.52, front: .86, back: .4, rows: 5, ridge: .035, c: (u, v) => { const k = v * 5, i = floor(k), f = k - i; return i === 1 && sin(u * 260) > .1 ? C('#a8242c') : i === 3 && sin(u * 320) > .1 ? C('#2a8a62') : v > .8 && sin(u * 200) < -.3 ? C('#8a5a14') : mix('#a86c10', '#e8ae38', f); } }); yield;
    for (let i = -7; i <= 7; i++) { const a = i * .16, q = onBody(P, a, -1.52 - lerp(.4, .86, pow(cos(a / 2), 2)), .12); drop(K, q[0], q[1], q[2], .20, .05, '#f2c04c', { sw: .25 }); }
    drape(K, P, [[-3.1, -4.05], [-1.5, -4.15], [0, -4.4], [1.5, -4.15], [3.1, -4.05]], .5, { folds: 3, amp: .05, off: .06, c: (u) => abs(u - .5) > .36 ? C('#e3ab3a') : C('#2b8a62'), nv: 60 }); yield; garment(K, P, { y0: -4.3, off: .05, c: '#26795a', fold: (a) => .06 * abs(sin(a * 9)) }); yield; r.mesh(K, 'chest'); yield;
    for (const k of ['R', 'L']) { bareArm(r, k, r.armLen, { r: .38 }); let A = new Part(); ring(A, .82, .36, .12, '#eab343', { tall: 1.1, gem: 5, gemC: '#b3262c' }); ring(A, .68, .365, .05, '#d79a28'); ring(A, .96, .355, .05, '#d79a28'); r.mesh(A, 'up' + k); A = new Part(); for (const y of [1.18, 1.30, 1.42]) ring(A, y, .235, .065, '#eab343'); r.mesh(A, 'lo' + k); }
    const B = new Part(); yield; B.move(.16, .56, .30, 0, 0, 0); yield; B.lathe([[.0, .02, .02], [.02, .22, .22], [.14, .42, .42], [.34, .50, .50], [.36, .52, .52], [.32, .47, .47], [.14, .38, .38], [.05, .10, .10], [.05, .0, .0]], { nu: 30, nv: 34, c: (u, v) => v > .55 && v < .97 ? C('#7f979c') : mix('#b9c6c8', '#eef4f2', abs(sin(u * 2 * PI * 8))), m: [1.7, 0, 0, 0] }); yield; B.pop(); yield; this.bowl = st.mesh(B, {}); yield; r.bones.chest.add(this.bowl); yield;
    const W = new Part(); yield; W.tube([[0, 0, 0], [0, -1, .02], [0, -2, .03], [0, -4.5, .04]], v => .055 * (1 - .4 * v) * (1 + .25 * sin(v * 60)), { c: (u, v) => mix('#eafff4', '#8fd6cc', vn(u * 6, v * 40)), m: [.9, 0, .35, .02], cap: 0, nv: 40 }); yield; this.pour = st.mesh(W, { cast: false }); yield; r.bones.chest.add(this.pour);
  },
  light: { key: [.66, .50, .62], keyC: '#ffe0b4', keyI: 1.75, sky: '#8fb9b0', skyI: .55, gnd: '#4f7f6a', gndI: .55, rim: [-.8, .5, -.5], rimC: '#ffcf8a', rimI: 1.9, fog: '#f5d9a4', fogA: .3 },
  *set(st) {
    st.paint(-46, (c, X, Y) => { rect(c, G2(c, 9, -3, '#4d8f93', '#a7c9b0', '#ffe3a6', '#f7b77a'), -X, -40, 2 * X, 80); glow(c, '#fff6cfff', 3.2, .8, 10); disc(c, '#fffbe6', 3.2, .8, 1.25); clouds(c, X, 3, 9, 7, 12, '#ffe9bf', '#e0a886', 1.8); ridge(c, '#93ad93', X, -2.9, 1.3, 4, .25);
      // Stepped stone mountain of his capital, seen across the water
      for (let i = 0; i < 5; i++) { rect(c, ['#a58a63', '#b2966c', '#bfa276', '#c9ad82', '#d6ba8d'][i], -8 + i * .95, -2.7 + i * .82, 9 - i * 1.9, .9); rect(c, '#8a6f52', -8 + i * .95, -2.7 + i * .82, (9 - i * 1.9) * .35, .82); for (const q of [0, 1]) poly(c, '#c0a478', -8 + i * .95 + q * (8.4 - i * 1.9), -1.85 + i * .82, -7.7 + i * .95 + q * (8.4 - i * 1.9), -.9 + i * .82, -7.4 + i * .95 + q * (8.4 - i * 1.9), -1.85 + i * .82); } poly(c, '#d2b587', -4.2, 1.3, -3.9, 2.7, -3.5, 3.9, -3.1, 2.7, -2.8, 1.3); poly(c, '#92775a', -4.2, 1.3, -3.9, 2.7, -3.5, 3.9, -3.6, 1.3);
      for (let i = 0; i < 40; i++) { const x = (h1(i) * 2 - 1) * X; if (x > -8.5 && x < 2) continue; disc(c, i % 2 ? '#4d8264' : '#5f9169', x, -2.5 + h1(i + 5) * .9, .9, .75); }
      rect(c, G2(c, -2.7, -14, '#ffe2a0', '#8fc0a4', '#2f8276', '#1b5a58'), -X, -40, 2 * X, 37.3); for (let i = 0; i < 90; i++) { const y = -2.8 - pow(h1(i + 3), 1.6) * 9; rect(c, h1(i) > .5 ? 'rgba(255,246,206,.6)' : 'rgba(30,96,88,.35)', (h1(i * 7) * 2 - 1) * X + (h1(i) > .5 ? 1 : 0), y, .4 + h1(i + 1) * 2.4 * (1 + (-y - 2.8) * .12), .05); } }, { seed: 3, brush: .9 }); yield;
    // Lotus bank: far drifts by the shoulders, near ones that part to open the scene
    const lotus = (K, x, y, z, s, op, c) => { K.move(x, y, z, .25, 0, 0, s); for (let L = 0; L < 3; L++) for (let i = 0; i < 8; i++) { const a = (i + L * .5) / 8 * 2 * PI, t = lerp(.12, .95, op) * (1 - L * .28); K.move(0, 0, 0, 0, a, 0).grid(7, 8, (u, v) => { const w = .24 * sin(pow(v, .75) * PI) * (1 - L * .12), e = (u - .5) * 2, th = t * (.35 + v * .8), R = v * (1 - L * .08); return [e * w, cos(th) * R, sin(th) * R + .08 * (1 - e * e) + .06]; }, { c: (u, v) => mix('#fff3e6', c, pow(v, 1.3)), m: [.2, .5, .04, .06] }).pop(); } K.lathe([[0, .06, .06], [.22, .15, .15], [.26, .13, .13], [.26, 0, 0]], { nu: 12, nv: 8, c: '#e9b93c' }); K.pop(); }, stem = (K, x, y0, y1, z) => K.tube([[x, y0, z], [x + .15, (y0 + y1) / 2, z], [x, y1, z]], .055, { c: '#3d7a4a' }), leaf = (K, x, y, z, s, rx, rz, i) => { K.move(x, y, z, rx, 0, rz, s).grid(56, 9, (u, v) => { const a = u * 2 * PI, R = v * (1 + .035 * sin(a * 7)); return [sin(a) * R, .22 * v * v + .05 * v * sin(a * 7 + i), cos(a) * R]; }, { wrap: 1, c: (u, v) => mix('#8fc470', '#27694a', .55 * v + .45 * pow(abs(sin(u * PI * 11)), .4)), m: [.3, .25, .03, .04] }).pop(); }; yield;
    let K = new Part(); yield; [[-3.0, -2.2, -3, 1.0, .7], [3.3, -2.9, -2.6, .85, .3], [-2.3, -3.6, -1.5, .7, .1], [2.3, -1.7, -5, .8, .85]].forEach(([x, y, z, s, o]) => { stem(K, x, -9, y, z); lotus(K, x, y, z, s, o, '#e0708c'); }); yield; [[-3.6, -3.4, -4, 1.5, .5, .2], [3.0, -3.7, -3.4, 1.4, .4, -.25], [-1.8, -4.1, -4, 1.2, .3, .1], [4.4, -2.3, -5, 1.4, .6, -.2], [-4.4, -1.8, -6, 1.3, .6, .3]].forEach((q, i) => { stem(K, q[0], -9, q[1], q[2]); leaf(K, ...q, i); }); yield; st.add(K); yield;
    const mk = f => { const P = new Part(); f(P); return st.add(P); }, A = mk(P => { leaf(P, 0, 0, 0, 2.5, 1.15, .1, 1); stem(P, 0, -9, 0, -.1); lotus(P, -1.3, -1.4, .8, 1.25, .5, '#dc6a88'); stem(P, -1.3, -9, -1.4, .8); }), B = mk(P => { leaf(P, 0, 0, 0, 2.7, 1.05, -.2, 2); stem(P, 0, -9, 0, -.1); lotus(P, 1.0, 1.4, -.4, 1.1, .8, '#e88aa0'); stem(P, 1.0, -9, 1.4, -.4); }); yield;
    const d = dust(st, 70, { c: '#fff0b4', a: .6, size: .055, v: [.12, .10] }), me = this;
    return (t, P, r) => { const e = ss(.2, 2.6, t); A.position.set(-1.0 - 4.6 * e, -.6 - 2.6 * e, 7); A.rotation.z = .1 + .55 * e; B.position.set(1.4 + 4.4 * e, -1.6 - 2.4 * e, 6); B.rotation.z = -.1 - .5 * e; A.visible = B.visible = t < 2.8; d(t);
      const h = r.bones.handR, tip = P.tip; me.bowl.position.copy(V(.14, .32, .12).applyQuaternion(h.quaternion).add(h.position)); me.bowl.rotation.set(.10 + tip * .25, 0, tip * -1.02); me.bowl.position.x -= .25; me.bowl.position.y -= .28; me.pour.visible = tip > .55; const lp = V(.63, .92, .30).applyEuler(me.bowl.rotation).add(me.bowl.position); me.pour.position.copy(lp); me.pour.scale.set(ss(.5, .85, tip), 1, 1); };
  },
  cam: t => ({ x: key(t, 0, -.9, 4, 0), y: key(t, 0, -1.6, 3.6, 0), z: key(t, 0, 1.5, 3.6, 0) + .5 * ss(4, 12, t), ly: key(t, 0, -1.2, 3.4, 0) }),
  talk: 3.2,
  act(P, t, S) {
    const again = S.t1 + 1.4, look = ss(2.4, 3.3, t); P.tip = key(t, .8, .95, 2.3, .95, 3.1, 0, again, 0, again + .8, .9, again + 2.4, .9, again + 3.2, 0);
    const down = 1 - look + .75 * key(t, again, 0, again + .5, 1, again + 2.3, 1, again + 3, 0); P.hp = .34 * down - .05 * look; P.hy = -.22 * down + .04; P.hr = -.05 * down; P.gy = -.20 * down; P.gx = -.14 * down; P.by = .10; P.breath = 1.5; P.sl += .20 * (1 - S.hard); P.sr += .20 * (1 - S.hard); P.frown *= .7;
    const op = S.talking; P.hand.R = { at: [-1.12, -2.62 + .10 * P.tip, 1.35], f: [.45, .30, .75], n: [.05, .92, -.3], el: [-1, -.7, -.1], p: ['rest'] };
    P.hand.L = { at: [1.06 + .06 * op, -2.95 + .22 * op, 1.35], f: [-.35, .22 + .2 * op, .85], n: [.1, 1, -.2], el: [1, -.7, -.1], p: ['flat', 'open', op] };
  },
  motif: { wave: 'mallet', bpm: 76, key: 0, notes: [[0, 0], [.5, 2], [1, 4], [1.5, 7], [2.5, 9], [3, 7], [3.5, 4], [4.5, 7], [5, 12]], drone: [-12, -5], drone2: 12 }
};

// MANSA SULAYMAN: lean, exact, watchful. His parasol spins up and away; he lets the scale settle before he speaks.
WHO.gold = {
  skin: { base: '#6e4128', lo: '#2c160f', red: '#7a3322', lite: '#9c6644', lip: '#6b3a30', stub: 0 },
  face: { w: .775, top: 1.02, fw: .57, jw: .38, jy: -.78, jaw: .18, chin: .15, chinZ: .55, chinY: -1.02, cheek: .20, cheekX: .44, cheekY: -.16, fat: .06, brow: .098, browY: .20, eyeX: .300, eyeR: .150, sock: .175, nose: .27, bridge: .070, tip: .108, wing: .115, noseY: -.27, mouthY: -.62, mw: .245, lipU: .058, lipL: .070, muzzle: .23, lid: .27, lidLow: .33, tilt: .03, ear: .95, neck: .46, bags: .02, lines: [{ p: [[.18, -.30], [.31, -.46], [.33, -.62]], w: .024, d: .030 }, { p: [[-.36, .50], [0, .47], [.36, .50]], w: .018, d: .014, one: 1 }, { p: [[.05, .17], [.065, .30]], w: .016, d: .022 }, { p: [[.52, .02], [.64, .06]], w: .012, d: .013 }, { p: [[.52, -.04], [.63, -.08]], w: .012, d: .013 }, { p: [[.42, -.34], [.48, -.60]], w: .05, d: .025 }] },
  eye: { iris: '#2a160c', lash: .016 }, brow: { c: '#2a1f1b', w: .044, path: [[.10, .225], [.24, .285], [.40, .275], [.56, .17]] }, mouth: { curve: -.004 },
  hair(K, H) {
    // Close beard, greying at the chin
    shell(K, H, (x, y, z) => { const ax = abs(x), m = hypot(x / .30, (y + .62) / .15), e = ss(-.44, -.56, y + ss(.35, .7, ax) * -.42 - ax * .10) * ss(-.12, .12, z) * ss(.75, 1.05, m); const mo = exp(-((y + .475 + ax * .28) ** 2 / .0022)) * ss(.31, .24, ax) * ss(.4, .6, z) * ss(.0, .035, ax); return max(-.03 + .11 * e + (e > .2 ? .03 * exp(-(x * x / .05 + (y + 1.0) ** 2 / .05)) : 0), -.03 + .065 * mo) + .012 * sin(x * 60) * sin(y * 50) * max(e, mo); }, { c: (u, v, x, y, z) => mix('#241a17', '#cfc4b8', clamp(ss(-.80, -1.06, y) * ss(.34, .1, abs(x)) * .85 + .10 * vn(x * 30, y * 30))), m: [.12, 0, 0, 0], j: (u, v, x, y, z) => ss(-.60, -.68, y) * ss(-.15, .30, z) });
    // Gold skullcap bound with a gold band
    shell(K, H, (x, y, z) => { const line = .46 + .12 * z, e = ss(line - .02, line + .03, y); return e > 0 ? -.03 + .12 * e + .03 * ss(.02, .06, sin(clamp((y - line) / .15) * PI) * .1) : -.06; }, { c: (u, v, x, y, z) => { const a = Math.atan2(x, z), l = y - .46 - .12 * z; return l < .15 ? (sin(a * 16 + l * 60) > 0 ? C('#f4c752') : C('#b8791a')) : mix('#e2a92e', '#fbe08c', .5 + .5 * sin(a * 24) * sin(y * 40)); }, m: GOLD });
    for (const s of [-1, 1]) K.tube([[s * .30, .60, -.95], [s * .55, .30, -1.05], [s * .66, -.25, -.98], [s * .60, -.72, -.80]], v => .13 * (1 - .75 * v), { flat: .3, up: [0, 0, 1], c: (u, v) => sin(v * 40) > .4 ? C('#b8791a') : C('#f2c552'), m: (u, v) => [1.5, 0, 0, .5 * v] });
  },
  sw: 1.36, sy: -2.08, poses: { R: ['pinch', 'open'], L: ['rest', 'flat'] },
  *body(r, st) {
    const P = scaleP(MAN, .93, 1.0), red = '#a3271f', K = new Part(); yield; garment(K, P, { off: .10, nu: 96, c: (a, y) => { const f = abs(a); return f < .17 && y > -3.3 ? (f > .12 ? C('#f0c24c') : abs(sin(y * 14)) > .75 ? C('#f0c24c') : C('#7a1815')) : mix(red, '#701512', .5 * abs(sin(a * 8 + y))); }, m: (u, v) => [.35, 0, 0, 0], fold: (a, y) => .055 * sin(a * 9 + y * .8) * ss(-1.8, -3, y) }); yield;
    K.lathe([[-1.36, .52, .52, -.18], [-1.44, .58, .56, -.18], [-1.62, .66, .60, -.18], [-1.70, .60, .56, -.18]], { nu: 36, nv: 10, c: (u, v) => sin(u * 120) > 0 ? C('#f4c752') : C('#b8791a'), m: GOLD }); yield;
    drape(K, P, [[-2.7, -1.78], [-1.3, -1.70], [-.9, -2.3], [-.85, -3.4], [-.9, -5.4]], .95, { folds: 4, amp: .09, off: .17, c: '#ddd0b3', edge: '#e2a92e', edgeW: .07 }); yield; drape(K, P, [[2.7, -1.78], [1.3, -1.70], [.9, -2.3], [.85, -3.4], [.9, -5.4]], .95, { folds: 4, amp: .09, off: .17, c: '#ddd0b3', edge: '#e2a92e', edgeW: .07 }); yield;
    strand(K, P, -1.85, .85, .62, .075, 15, i => i === 7 ? '#f9d566' : i % 2 ? '#e2a92e' : '#c23b2a', { off: .16, big: 2.0 }); yield; r.mesh(K, 'chest'); yield;
    for (const k of ['R', 'L']) { let A = new Part(); limbTube(A, r.armLen[0], .46, .56, { over: .34, c: '#ddd0b3', fold: (a, t) => .08 * sin(a * 5 + t * 5) }); r.mesh(A, 'up' + k); A = new Part(); limbTube(A, 1.12, t => .54 + .26 * t, 0, { cap: 0, over: .4, c: (u, v) => v > .84 ? (v > .9 ? C('#b8791a') : C('#f0c24c')) : shade('#ddd0b3', .8 + .2 * sin(u * 34)), fold: (a, t) => .08 * sin(a * 6 + t * 3), droop: (t, a) => sin(a) > 0 ? .30 * t : 0 }); limbTube(A, r.armLen[1], .30, .19, { c: this.skin.base, m: SKIN }); limbTube(A, 1.38, .33, .27, { over: 0, c: red, m: SILK }); ring(A, 1.42, .235, .06, '#f0bb48'); r.mesh(A, 'lo' + k); }
    const N = new Part(); yield; N.ell(0, 0, 0, .14, .11, .12, { nu: 9, nv: 7, c: (u, v) => mix('#c98d20', '#ffe28a', vn(u * 9, v * 7)), m: GOLD }); yield; this.nug = st.mesh(N, {}); yield; r.bones.chest.add(this.nug);
  },
  light: { key: [-.42, .78, .66], keyC: '#ffeccb', keyI: 1.6, sky: '#a9bfd6', skyI: .66, gnd: '#c98a52', gndI: .52, rim: [.75, .5, -.55], rimC: '#ffd48a', rimI: 1.8, fog: '#f1cf96', fogA: .3 },
  *set(st) {
    st.paint(-46, (c, X, Y) => { rect(c, G2(c, 9, -5, '#3f8fb5', '#8dc0c4', '#f6deaa', '#f3bf7c'), -X, -40, 2 * X, 80); clouds(c, X, 4, 9, 5, 21, '#fff3d6', '#e3bd95', 1.5); ridge(c, '#d8ab74', X, -4.2, 1.2, 8, .3); seaBand(c, X, -4.6, 2.2, { seed: 4, mud: ['#e0bd84', '#cfa56c', '#bb8f5b', '#a87c4e'] }); }, { seed: 5 }); yield;
    st.paint(-20, (c, X) => { const wall = (x, y, w, h, k) => { rect(c, G2(c, y, y + h, shade2('#b9793f', k), shade2('#e0a663', k)), x, y, w, h); rect(c, 'rgba(110,56,30,.35)', x + w * .72, y, w * .28, h); }, shade2 = (q, k) => '#' + new T3.Color(q).multiplyScalar(k).getHexString(); wall(-50, -9, 100, 6.6, .95); for (let i = -22; i < 22; i++) { const x = i * 1.9 + .5; poly(c, '#d79a58', x - .32, -2.6, x, -1.5, x + .32, -2.6); rect(c, 'rgba(110,56,30,.35)', x + .05, -9, .3, 6.5); } for (const [x, w, h] of [[-4.6, 2.5, 8.6], [2.0, 2.7, 10.6], [-12, 3, 9], [9, 3, 8], [17, 3, 10], [-20, 3, 8]]) { for (let k = 0; k < 5; k++) { const q = 1 - k * .13; wall(x + w * (1 - q) / 2, -9 + k * h / 5, w * q, h / 5 + .1, 1 + k * .02); } poly(c, '#e5ad6a', x + w * .3, -9 + h, x + w * .5, -7.6 + h, x + w * .7, -9 + h); c.strokeStyle = '#5a3018'; c.lineWidth = .13; for (let k = 1; k < 8; k++) for (let j = 0; j < 4; j++) { c.beginPath(); c.moveTo(x + .35 + j * w * .25, -9 + k * h / 8); c.lineTo(x + .05 + j * w * .25, -9.15 + k * h / 8); c.stroke(); } } for (let i = -6; i < 6; i++) { rect(c, '#5d2f1a', i * 4 + 1, -6.6, .7, 1.6); disc(c, '#5d2f1a', i * 4 + 1.35, -5, .35, .4); } }, { alpha: 1, seed: 8, haze: 'rgba(250,220,165,.30)' }); yield;
    const para = (R, h) => { const K = new Part(); K.grid(192, 40, (u, v) => { const a = u * 2 * PI, q = v * R * (1 + .02 * cos(a * 8)); return [sin(a) * q, h * (1 - pow(v, 1.9)) - .10 * v * abs(cos(a * 4)), cos(a) * q]; }, { flip: 1, wrap: 1, c: (u, v) => { const k = floor(u * 8) % 2; return v > .93 ? C('#f0bb48') : v > .74 && v < .80 ? C('#f0bb48') : abs(v - .55) < .10 && abs(((u * 8) % 1) - .5) < .14 ? C('#f0bb48') : k ? C('#a3221b') : C('#d08c1a'); }, m: SILK }); K.grid(96, 5, (u, v) => { const a = u * 2 * PI, q = R * (1.0 + .02 * v); return [sin(a) * q, -.10 * abs(cos(a * 4)) - v * R * .13 * (.7 + .3 * abs(sin(a * 16))), cos(a) * q]; }, { flip: 1, wrap: 1, c: (u, v) => sin(u * 2 * PI * 32) > 0 ? C('#f4cc5e') : C('#a3271f'), m: (u, v) => [.3, 0, 0, .35 * v] }); K.tube([[0, h, 0], [0, h * .5, 0], [0, -9, 0]], .08, { c: '#c98d20', m: GOLD }); K.move(0, h + .1, 0, 0, 0, 0, R * .22); K.ell(0, .35, 0, .30, .24, .55, { c: '#f4c752', m: GOLD }); K.ell(0, .68, .40, .18, .18, .20, { c: '#f9d566', m: GOLD }); K.ell(0, .64, .64, .05, .05, .13, { c: '#b8791a', m: GOLD }); for (const s of [-1, 1]) K.ell(s * .30, .45, -.15, .07, .26, .55, { c: '#e2a92e', m: GOLD }); K.pop(); return K; }; yield;
    const big = st.add(para(4.3, 1.9)), bk = st.add(para(3.3, 1.2)); yield; bk.position.set(-1.0, 2.35, -3.6); yield;
    // The gold scale
    const beam = new Part(); yield; beam.tube([[-1.15, .04, 0], [-.6, .10, 0], [0, .16, 0], [.6, .10, 0], [1.15, .04, 0]], v => .035 + .035 * sin(v * PI), { c: '#d99a26', m: GOLD }); yield; beam.ell(0, .2, 0, .09, .16, .07, { c: '#f4c752', m: GOLD }); yield; const bm = st.add(beam), post = new Part(); yield; post.tube([[0, -5, 0], [0, 0, 0], [0, .35, 0]], .06, { c: '#c98d20', m: GOLD }); yield; post.ell(0, .45, 0, .10, .13, .10, { c: '#f9d566', m: GOLD }); yield; const po = st.add(post), pan = f => { const K = new Part(); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; K.tube([[0, 0, 0], [sin(a) * .22, -.45, cos(a) * .22], [sin(a) * .44, -.9, cos(a) * .44]], .012, { c: '#8a5a14', nu: 5 }); } K.lathe([[-.90, .46, .46], [-.98, .40, .40], [-1.05, .2, .2], [-1.07, 0, 0]], { nu: 26, nv: 10, c: (u, v) => mix('#f0bb48', '#b8791a', v), m: GOLD }); f(K); return st.add(K); }, wt = pan(K => { for (const [x, z, s] of [[-.12, .05, .13], [.14, -.05, .11], [.02, .2, .10]]) K.lathe([[-.98, s, s], [-.98 + s * 1.3, s * .9, s * .9], [-.98 + s * 1.5, s * .4, s * .4], [-.98 + s * 1.6, 0, 0]].reverse().map(q => [q[0], q[1], q[2], z, x]), { flip: 1, nu: 12, nv: 8, c: '#7d5a34', m: [1.3, 0, 0, 0] }); }), gd = pan(K => { for (let i = 0; i < 7; i++) K.ell((h1(i) - .5) * .5, -.95 + h1(i + 4) * .08, (h1(i + 8) - .5) * .5, .10, .08, .09, { nu: 8, nv: 6, c: mix('#c98d20', '#ffe28a', h1(i)), m: GOLD }); }); yield;
    const d = dust(st, 60, { c: '#fff0b8', a: .5, v: [.3, .03] }), me = this;
    return (t, P, r) => { const e = pow(ss(.15, 2.3, t), 1.2); big.position.set(-.3 - 1.2 * e, -1.6 + 7.8 * e, 5.5 - 4 * e); big.rotation.set(1.02 - .75 * e, t * 1.3, 0); big.visible = t < 2.5; bk.rotation.set(.18, t * .18, .05 + .02 * sin(t)); bk.visible = t > 1.6;
      const bx = .92, by = -2.42, bz = 2.0, q = P.tilt; po.position.set(bx, by - .2, bz); bm.position.set(bx, by, bz); bm.rotation.z = q; const s = sin(q), c = cos(q); wt.position.set(bx + 1.12 * c, by + 1.12 * s + .02, bz); gd.position.set(bx - 1.12 * c, by - 1.12 * s + .02, bz); wt.rotation.z = gd.rotation.z = .06 * sin(t * 2.1) * P.sway; d(t);
      const h = r.bones.handR; me.nug.visible = P.held > .5; me.nug.position.copy(V(.05, .92, .30).applyQuaternion(h.quaternion).add(h.position)); };
  },
  cam: t => ({ x: key(t, 0, .9, 3.6, 0), y: key(t, 0, 1.6, 3, 0), z: key(t, 0, 2, 3.2, 0) - .5 * ss(4, 11, t), ly: key(t, 0, .8, 3, 0) }),
  talk: 3.3,
  act(P, t, S) {
    const again = S.t1 + 1.2, c = t < again ? t : again + (t - again) % 7.5, u = t < again ? t - .9 : c - again; // place a nugget, watch the beam, look up
    const place = key(u, 0, 0, .7, 1, 1.0, 1, 1.7, 0), dropT = .9, after = u - dropT; P.held = u < dropT || u > 5.5 ? 1 : 0; P.tilt = after > 0 ? .02 + .22 * exp(-after * 1.1) * cos(after * 5.2) : .16 + .015 * sin(t * 2); P.sway = after > 0 ? exp(-after * .6) + .15 : .3;
    const watch = t < again ? 1 - ss(2.45, 3.0, t) : key(u, -.1, 0, .3, 1, 2.6, 1, 3.1, 0), lift = t < again ? ss(2.3, 2.6, t) : 0; P.hp = .22 * watch - .02; P.hy = .20 * watch - .06; P.gy = -.26 * (1 - max(lift, 1 - watch)); P.gx = .2 * (1 - max(lift, 1 - watch)); P.by = .06; P.hr = .04 * (1 - watch); P.br_ += .30 * ss(2.8, 3.2, t) * (1 - S.hard); P.bl += .05; P.squint += .06 + .15 * watch; P.sl += .08 * (1 - S.hard);
    const talk = S.talking * (1 - place); P.hand.R = { at: key(place, 0, [-1.02, -2.55, 1.40], 1, [-.55, -2.36, 1.75]), f: key(place, 0, [.35, .75, .45], 1, [.62, -.10, .55]), n: key(place, 0, [.65, -.15, -.35], 1, [.15, -.9, .1]), el: [-1, -.8, -.2], p: ['pinch', 'open', clamp(place * (after > 0 ? .5 : 0) + talk * .45)] };
    P.hand.L = { at: [1.25, -3.35, 1.1], f: [-.6, .1, .7], n: [0, -1, .1], el: [1, -.6, -.2], p: ['rest'] };
  },
  motif: { wave: 'pluck', bpm: 108, key: 2, notes: [[0, 12], [.33, 9], [.66, 7], [1, 9], [1.5, 4], [2, 7], [2.33, 4], [2.66, 2], [3, 0], [3.5, 7], [4, 12], [4.5, 0]], drone: [-12], drum: [0, 1.5, 2, 3.5, 4] }
};

// RAJENDRA I: a sailor-king on his own deck. A great sail swings across the view; he drops the hand that shaded his eyes and measures you.
WHO.azure = {
  skin: { base: '#8f5a37', lo: '#43211a', red: '#8f3d28', lite: '#bd8152', lip: '#7a3d30', stub: .35, beard: '#3a2620' },
  face: { w: .80, fw: .63, jw: .47, jy: -.74, jaw: .19, chin: .19, chinZ: .57, chinY: -.99, cheek: .20, cheekX: .43, cheekY: -.15, fat: .08, brow: .108, browY: .19, eyeX: .305, eyeR: .158, sock: .172, nose: .32, bridge: .070, tip: .100, wing: .085, hook: .03, noseY: -.29, mouthY: -.63, mw: .255, lipU: .048, lipL: .062, lid: .36, lidLow: .34, tilt: .06, ear: .98, neck: .58, lines: [{ p: [[.19, -.31], [.31, -.45], [.34, -.60]], w: .022, d: .022 }, { p: [[.05, .16], [.06, .28]], w: .015, d: .018 }] },
  eye: { iris: '#2f1a0e', lash: .021 }, brow: { c: '#140c0a', w: .056, path: [[.085, .205], [.24, .29], [.42, .295], [.60, .20]] }, mouth: { curve: .004 },
  hair(K, H) {
    shell(K, H, (x, y, z) => { const line = .60 - ss(.42, .74, abs(x)) * .62 - ss(.35, -.2, z) * 1.0, e = ss(line - .03, line + .05, y); return -.05 + e * (.115 + .018 * sin(x * 36 + z * 14)); }, { c: (u, v, x, y, z) => mix('#0f0a0a', '#3a2a26', .3 * abs(sin(x * 30 + z * 10))), m: [.6, 0, 0, 0] });
    // Hair drawn up and tied to one side, with a gold band
    K.ell(.26, 1.10, -.30, .36, .30, .34, { nu: 22, nv: 14, c: (u, v) => mix('#0f0a0a', '#3a2a26', .5 + .5 * sin(u * 50 + v * 12)), m: [.6, 0, 0, 0] }); K.move(.21, .92, -.26, -.1, 0, -.25); ring(K, 0, .27, .08, '#eab343', { tall: 1.2, gem: 6, gemC: '#2b56c4' }); K.pop();
    band(K, H, .585, .075, .085, { tilt: .06, c: (u, v, x, y, z) => { const a = Math.atan2(x, z); return cos(a * 9) > .72 && z > -.3 ? C('#2b56c4') : C('#dca030'); }, m: (u, v, x, y, z) => cos(Math.atan2(x, z) * 9) > .72 && z > -.3 ? GEM : GOLD });
    K.move(0, .64, .84, -.22, 0, 0).grid(12, 12, (u, v) => { const w = .20 * pow(sin(clamp(v * .9 + .1) * PI), .7); return [(u - .5) * 2 * w, v * .46 - .04, .05 * sin(u * PI)]; }, { flip: 1, c: (u, v) => hypot(u - .5, v - .42) < .20 ? C('#2b56c4') : mix('#c98d20', '#ffd970', sin(u * PI)), m: (u, v) => hypot(u - .5, v - .42) < .20 ? GEM : GOLD }).pop();
    // Full moustache
    for (const s of [-1, 1]) K.tube([[s * .02, -.475], [s * .15, -.485], [s * .29, -.53], [s * .40, -.51], [s * .46, -.42]].map(q => [q[0], q[1], surfZ(H.sdf, q[0], q[1]) + .035]), v => .070 * (1 - .80 * v) * (.8 + .6 * sin(v * 2.4)), { nv: 20, up: [0, 0, 1], flat: .7, c: (u, v) => mix('#0f0a0a', '#35241f', .5 + .5 * sin(u * 30)), m: HAIR });
    for (const s of [-1, 1]) { ring(K.move(s * .87, -.30, -.04, 0, .3, PI / 2), 0, .10, .035, '#eab343'); K.pop(); drop(K, s * .88, -.40, -.04, .26, .06, '#f0bb48', { c2: '#e8e0d0' }); }
  },
  sw: 1.50, sy: -2.02, poses: { R: ['flat', 'fist', 'open'], L: ['grip', 'rest'] },
  *body(r, st) {
    const P = scaleP(BARE, 1.02, 1.06), K = new Part(); yield; torsoSkin(K, r, P, { muscle: 1 }); yield;
    collar(K, P, { y0: -1.56, front: .42, back: .3, rows: 3, ridge: .04, c: (u, v) => abs(v - .5) < .17 && sin(u * 300) > 0 ? C('#2b56c4') : mix('#a86c10', '#e8ae38', abs(sin(v * 9))) }); yield; strand(K, P, -1.85, .95, .66, .062, 23, i => i % 4 === 3 ? '#e8e0d0' : '#dca030', { off: .10, big: 2.6 }); yield;
    drape(K, P, [[-.95, -1.62], [-.55, -2.0], [.10, -2.9], [.75, -3.7], [1.4, -4.3]], .62, { folds: 4, amp: .06, off: .13, c: '#3560bf', edge: '#eab343', edgeW: .13, m: SILK }); yield;
    K.lathe([[-4.05, 1.2, .95], [-4.15, 1.27, 1.02], [-4.4, 1.27, 1.02], [-4.5, 1.2, .95]], { nu: 48, c: (u, v) => sin(u * 160) > .3 ? C('#a86c10') : C('#eab343'), m: GOLD }); yield; garment(K, P, { y0: -4.4, off: .06, c: (a, y) => abs(((y * 1.5) % 1 + 1) % 1 - .5) < .08 ? C('#eab343') : C('#f0e6d0'), fold: a => .06 * abs(sin(a * 9)) }); yield; r.mesh(K, 'chest'); yield;
    for (const k of ['R', 'L']) { bareArm(r, k, r.armLen, { r: .40 }); let A = new Part(); ring(A, .74, .40, .13, '#eab343', { tall: 1.1, gem: 4, gemC: '#2b56c4' }); r.mesh(A, 'up' + k); A = new Part(); for (const y of [1.12, 1.27, 1.42]) ring(A, y, .255, .075, '#eab343'); r.mesh(A, 'lo' + k); }
    const S = new Part(); yield; S.tube([[0, -.55, 0], [0, .30, 0]], .085, { c: (u, v) => sin(v * 40) > 0 ? C('#7a4a22') : C('#a86c30'), m: WOOD }); yield; S.ell(0, .34, 0, .20, .06, .20, { c: '#eab343', m: GOLD }); yield; S.ell(0, -.62, 0, .14, .14, .14, { c: '#eab343', m: GOLD }); yield; r.hands.L.mesh.add(st.mesh(S.pop ? S : S, {})); yield; r.hands.L.mesh.children[0].position.set(-.02, .42, .20); yield; r.hands.L.mesh.children[0].rotation.z = PI / 2;
  },
  light: { key: [.72, .52, .60], keyC: '#fff0d2', keyI: 1.75, sky: '#8fc4dc', skyI: .62, gnd: '#4b8c98', gndI: .55, rim: [-.8, .45, -.5], rimC: '#c9f0ff', rimI: 1.5, fog: '#cfe8e6', fogA: .25 },
  *set(st) {
    this.sky = st.paint(-46, (c, X, Y) => { rect(c, G2(c, 9, -3, '#2f83b4', '#7cc0d0', '#e4f0dc', '#fbe6b8'), -X, -40, 2 * X, 80); clouds(c, X, 0, 9, 11, 33, '#ffffff', '#a9cbd6', 2.0); ridge(c, '#7fa9a8', X * .9, -3.3, .9, 3, .2); rect(c, G2(c, -3, -13, '#7cc7c2', '#2f8f9a', '#125a6c', '#0d4458'), -X, -40, 2 * X, 37); for (let i = 0; i < 160; i++) { const y = -3.1 - pow(h1(i + 3), 1.5) * 11, k = 1 + (-y - 3) * .22; c.strokeStyle = h1(i) > .45 ? 'rgba(240,255,246,.65)' : 'rgba(8,60,80,.4)'; c.lineWidth = .05 * k; const x = (h1(i * 7) * 2 - 1) * X; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + .4 * k, y + .16 * k, x + .9 * k, y); c.stroke(); } }, { seed: 7, brush: .8, y: -1 }); yield;
    const ship = (s, k) => { const K = new Part(); K.move(0, 0, 0, 0, 0, 0, s); K.grid(24, 8, (u, v) => { const a = u * 2 * PI, L = 2.3 * (1 - .25 * v), y = -.75 * v + .55 * pow(abs(cos(a)), 6); return [cos(a) * L, y, sin(a) * .55 * (1 - .5 * v)]; }, { wrap: 1, flip: 1, c: (u, v) => v < .2 ? C('#e0a02c') : abs(v - .45) < .1 ? C('#a8372a') : C('#7a4728'), m: WOOD }); K.tube([[-.1, 0, 0], [0, 4.2, 0]], .07, { c: '#6b4022' }); K.tube([[1.5, 0, 0], [1.6, 3.0, 0]], .055, { c: '#6b4022' }); const sail = (x, y, w, h, q) => K.grid(12, 12, (u, v) => [x + (u - .5) * w * (1 - .30 * v) * (1 - .10 * sin(v * PI)) + .25 * v, y + v * h * (1 - .06 * cos((u - .5) * 3)), .45 * sin(u * PI) * sin(v * PI * .9 + .2)], { c: (u, v) => abs(v - .5) < .11 ? C('#e8b23c') : q ? C('#3f6fd1') : C('#f2e8d2'), m: [.1, .3, .08, .03] }); sail(0, .7, 2.6, 3.2, 1); sail(1.65, .6, 1.4, 2.1, 0); K.pop(); return st.add(K); }; yield;
    const fl = [ship(.95), ship(.8), ship(.62), ship(.5), ship(.7)], at = [[-3.4, -2.55, -11], [3.6, -2.45, -14], [-1.7, -2.3, -19], [1.9, -2.25, -23], [-7.5, -2.4, -14]]; yield;
    let K = new Part(); yield; K.tube([[-16, -4.0, -2.4], [16, -4.0, -2.4]], .16, { c: '#7a4a26', m: WOOD }); yield; for (let i = -14; i < 15; i++) K.tube([[i * 1.1, -4.1, -2.4], [i * 1.1, -6.5, -2.4]], .10, { c: '#5f3719', m: WOOD }); yield; for (const x of [-4.4, 4.1]) { for (let k = 0; k < 4; k++) K.tube([[x + k * .34, -4, -2.6], [x * .3 + k * .12, 9, -3.6]], .035, { c: '#c9a468' }); for (let k = 1; k < 12; k++) K.tube([[lerp(x, x * .3, k / 13), -4 + k, -2.65 - k * .08], [lerp(x + 1.02, x * .3 + .36, k / 13), -4 + k, -2.65 - k * .08]], .025, { c: '#a8834c' }); } st.add(K); yield;
    const big = banner(st, 'azure', 0, 0, 0, 5.4, 9, { ink: '#ffe9b4', sway: .8 }), yard = new Part(); yield; yard.tube([[-3.2, .1, 0], [0, .22, 0], [3.2, .1, 0]], .15, { c: '#6b4022', m: WOOD }); yield; const yd = st.add(yard); yield; yd.add(big); yield; const d = dust(st, 50, { c: '#ffffff', a: .55, size: .045, v: [1.3, .1] });
    return t => { const e = pow(ss(.25, 2.4, t), 1.25); yd.position.set(.1 - 6.4 * e, 3.3 + .6 * e, 3.4 - 1.2 * e); yd.rotation.set(-.05, -.75 * e, .05 * sin(t * 1.4) + .10 * e); yd.visible = t < 2.7; fl.forEach((s, i) => { s.position.set(at[i][0] + .06 * t * (i % 2 ? -1 : 1), at[i][1] + .10 * sin(t * 1.1 + i * 2), at[i][2]); s.rotation.set(0, .3 * (i % 2 ? 1 : -1), .04 * sin(t * .9 + i)); }); d(t); };
  },
  cam: t => ({ x: key(t, 0, -1.6, 3.4, 0), y: key(t, 0, -.8, 3, 0) + .07 * sin(t * .9), z: key(t, 0, 1.2, 3.4, 0) - .4 * ss(4, 11, t), r: .020 * sin(t * .75) }),
  talk: 3.1,
  act(P, t, S) {
    const scan = 1 - ss(2.0, 2.9, t), turn = ss(1.9, 2.8, t), pt = max(0, ss(S.t0 + 1.6, S.t0 + 2.2, t) - ss(S.t1 - .9, S.t1 - .2, t)); P.by = key(t, 1.5, -.50, 3.1, -.12); P.hy = key(t, 1.4, -.55, 2.5, .10); P.hp = key(t, 1.5, -.10, 2.8, .02); P.gx = key(t, 1.5, -.25, 1.95, .3, 2.6, 0); P.squint = max(P.squint, .55 * scan); P.br = -.03 + .02 * sin(t * .75); P.sr += .22 * turn * (1 - S.hard); P.sl += .05 * turn; P.br_ += .18 * turn * (1 - S.hard); P.hr = .05 * turn; P.breath = 1.2;
    const fist = ss(S.t1 - .2, S.t1 + .5, t), a = scan, rest = { at: [-1.05, -2.95, 1.42], f: [.55, .55, .15], n: [.3, -.1, -.95] }, pnt = { at: [-1.25, -2.35, 1.75], f: [.25, .25, .93], n: [.75, .5, -.3] }, sh = { at: [-1.22, .06, 1.02], f: [.93, .30, .20], n: [.1, -.80, -.45] }, L = (u, v, k) => u.map((q, i) => lerp(q, v[i], k)), h = {}; for (const k of ['at', 'f', 'n']) h[k] = L(L(rest[k], pnt[k], pt), sh[k], a);
    P.hand.R = { ...h, el: [-1, lerp(-.8, -.1, a), -.1], p: a > .02 ? ['flat'] : ['fist', 'open', max(pt, .15)] }; P.hand.L = { at: [1.12, -3.05, 1.30], f: [-.80, .10, .55], n: [-.05, -.9, .25], el: [1, -.6, -.3], p: ['grip'] };
  },
  motif: { wave: 'reed', bpm: 116, key: 0, notes: [[0, 0], [.5, 4], [1, 5], [1.5, 7], [2, 11], [2.5, 12, 1.2], [4, 11], [4.5, 7], [5, 12, 1.4]], drone: [-12, -5], drum: [0, .75, 1.5, 2, 2.75, 3.5, 4, 5] }
};

// ATOSSA: old, upright, amused by very little. Bronze doors swing back on a pillared hall; she draws her veil aside to see you better.
WHO.persia = {
  skin: { base: '#c08a62', lo: '#74402c', red: '#b8584a', lite: '#e0b186', lip: '#9c463e', stub: 0 },
  face: { w: .765, top: 1.0, fw: .55, jw: .36, jy: -.76, jaw: .17, chin: .13, chinZ: .57, chinY: -1.0, cheek: .185, cheekX: .435, cheekY: -.13, fat: .08, brow: .075, browY: .21, eyeX: .292, eyeR: .158, sock: .172, nose: .335, bridge: .056, tip: .085, wing: .070, hook: .05, noseY: -.29, mouthY: -.61, mw: .215, lipU: .040, lipL: .052, lid: .28, lidLow: .33, tilt: .09, ear: .9, neck: .40, bags: .035, lines: [{ p: [[.18, -.32], [.29, -.45], [.31, -.60]], w: .020, d: .028 }, { p: [[-.34, .47], [0, .45], [.34, .47]], w: .015, d: .011, one: 1 }, { p: [[.045, .18], [.055, .30]], w: .014, d: .018 }, { p: [[.51, .03], [.64, .08]], w: .011, d: .014 }, { p: [[.51, -.03], [.63, -.06]], w: .011, d: .014 }, { p: [[.25, -.70], [.29, -.84]], w: .02, d: .018 }, { p: [[.15, -.16], [.29, -.20], [.42, -.15]], w: .013, d: .012 }] },
  neckLines: .012, eye: { iris: '#4a3418', lash: .028, kohl: '#120c0c', wing: .13, low: .7, shadow: '#5d3a6e' }, brow: { c: '#2a1e1a', w: .040, path: [[.09, .245], [.25, .325], [.42, .325], [.59, .205]] }, mouth: { curve: -.004 },
  hair(K, H) {
    // Tight rows of curls, silvering
    shell(K, H, (x, y, z) => { const line = .56 - ss(.25, .70, abs(x)) * .46 - ss(.35, -.2, z) * .9, e = ss(line - .03, line + .05, y); return -.05 + e * (.17 + .045 * sin(x * 30) * sin(y * 30 + z * 20)); }, { c: (u, v, x, y, z) => mix(mix('#221815', '#6a5a52', .5 + .5 * sin(x * 30) * sin(y * 30 + z * 20)), '#c9beb4', ss(.30, .55, abs(x)) * ss(.2, .55, y) * .75), m: HAIR });
    for (const s of [-1, 1]) for (let r = 0; r < 3; r++) for (let i = 0; i < 8; i++) K.ell(s * (.76 + r * .085 + .03 * sin(i * 2)), -.12 - i * .155, .16 - r * .17 + .03 * cos(i * 3), .085, .085, .09, { nu: 9, nv: 7, c: mix('#241a17', r === 0 ? '#a89a90' : '#5a4a42', h1(i + r * 9) * .8), m: [.35, 0, 0, .10 + i * .035] });
    // Tall crenellated crown
    K.grid(420, 26, (u, v) => { const a = u * 2 * PI, st = [0, .12, .34, .34, .24][floor(((u * 14) % 1) * 5) % 5], h = .52 + (v > .55 ? st * .62 * (v - .55) / .45 : 0), r = 1 + .10 * v; return [sin(a) * .88 * r, .60 + v * h, cos(a) * .92 * r - .10 - v * .06]; }, { wrap: 1, flip: 1, c: (u, v) => { const k = (u * 14) % 1; return v < .12 ? C('#b8791a') : v < .42 && abs(k - .5) < .30 ? (abs(k - .5) + abs(v - .27) * 1.7 < .28 ? C('#7d4bb0') : C('#eab343')) : mix('#c98d20', '#f2c04c', v); }, m: (u, v) => v < .42 && v > .12 && abs((u * 14) % 1 - .5) + abs(v - .27) * 1.7 < .28 ? GEM : GOLD });
    // Veil from the crown down the back and shoulders
    K.grid(64, 34, (u, v) => { const a = (u - .5) * 2 * 2.25 + PI, k = ss(0, .32, v), w = 1.02 + .55 * v + .18 * k, f = .05 * sin(u * 62 + v * 3) * k; return [sin(a) * (w + f), 1.08 - v * 3.5 + .06 * cos(a * 2), cos(a) * (w * .95 + f) - .22 - .05 * v]; }, { flip: 1, c: (u, v) => min(u, 1 - u) < .035 ? C('#f0bb48') : mix('#7440a0', '#4f2874', .5 + .5 * sin(u * 62 + v * 3)), m: (u, v) => [.35, 0, .05, ss(.15, 1, v) * .9] });
    for (const s of [-1, 1]) drop(K, s * .80, -.28, .10, .44, .085, '#eab343', { c2: '#2f8f9a' });
  },
  uvs(nu, nv, ru, rv) { const c = []; for (let b = 0; b <= nv; b++) for (let a = 0; a <= nu; a++) c.push(a / nu * ru, -b / nv * rv, -.14 + .14 * sin(a / nu * PI * 36)); return c; },
  sw: 1.18, sy: -2.05, armLen: [1.6, 1.5], handOpt: { big: 1.0 }, poses: { R: ['pinch', 'flat'], L: ['rest'] },
  *body(r, st) {
    const P = WOMAN, pur = '#6a3a98', K = new Part(), tile = (c, w, h) => { c.fillStyle = pur; c.fillRect(0, 0, w, h); c.fillStyle = '#d99a26'; for (const [x, y] of [[.25, .25], [.75, .75]]) { c.save(); c.translate(x * w, y * h); for (let i = 0; i < 8; i++) { c.rotate(PI / 4); c.beginPath(); c.ellipse(0, -h * .10, w * .032, h * .062, 0, 0, 7); c.fill(); } c.beginPath(); c.arc(0, 0, w * .035, 0, 7); c.fill(); c.restore(); } c.fillStyle = '#4c2a72'; c.fillRect(0, h * .48, w, h * .035); c.fillRect(0, h * .98, w, h * .035); }; yield;
    weave(r, st, 'chest', tile, 9, 7, Q => { garment(Q, P, { off: .08, nu: 100, fold: a => .03 * sin(a * 18), m: SILK }); Q.c = this.uvs(100, 40, 9, 7); }); yield;
    collar(K, P, { y0: -1.50, front: .60, back: .35, rows: 3, off: .15, ridge: .03, c: (u, v) => v > .30 && v < .62 && sin(u * 230) > 0 ? C('#2f8f9a') : mix('#a86c10', '#eab343', abs(sin(v * 9))) }); yield; strand(K, P, -1.95, .75, .52, .055, 19, i => i % 3 ? '#e8e0d0' : '#c33a4a', { off: .16, big: 2.4 }); yield; r.mesh(K, 'chest'); yield;
    for (const k of ['R', 'L']) { let A = new Part(); limbTube(A, r.armLen[0], .38, .50, { over: .24, c: pur, m: SILK, fold: (a, t) => .06 * sin(a * 9) }); r.mesh(A, 'up' + k); A = new Part(); limbTube(A, 1.02, t => .42 + .10 * t * t, 0, { cap: 0, nu: 44, over: .35, m: (u, v) => [.45, 0, 0, .12 * v], c: (u, v) => v > .86 ? (sin(u * 120) > 0 ? C('#eab343') : C('#b8791a')) : mix(pur, '#452065', .5 + .5 * sin(u * 2 * PI * 11)), fold: (a, t) => .06 * sin(a * 11) * t, droop: (t, a) => sin(a) > 0 ? .62 * t * t * sin(a) : 0 }); limbTube(A, r.armLen[1], .25, .145, { over2: .1, c: this.skin.base, m: SKIN }); ring(A, 1.18, .20, .07, '#eab343', { tall: 1.3 }); ring(A, 1.33, .185, .04, '#eab343'); r.mesh(A, 'lo' + k); }
    const R = new Part(); yield; ring(R.move(.068, .74, .06, .3, 0, 0), 0, .098, .04, '#eab343'); yield; R.ell(0, .02, -.11, .055, .05, .035, { c: '#2f8f9a', m: GEM }); yield; R.pop(); yield; r.hands.R.mesh.add(st.mesh(R, {}));
  },
  light: { key: [-.80, .45, .55], keyC: '#ffe6c2', keyI: 1.8, sky: '#8f86b8', skyI: .52, gnd: '#a86a58', gndI: .45, rim: [.75, .5, -.6], rimC: '#ffc98a', rimI: 1.7, fog: '#d8a890', fogA: .25 },
  *set(st) {
    st.paint(-40, (c, X, Y) => { rect(c, G2(c, 9, -9, '#4a3f78', '#a8789a', '#f0b98a', '#d9925e'), -X, -40, 2 * X, 80); glow(c, '#ffe9b8ff', 1.5, .5, 9); ridge(c, '#9c6f80', X, -2.6, 2.4, 9, .2); ridge(c, '#b98468', X, -5, 1.6, 4, .3);
      // Hall of tall fluted columns, light falling between them
      for (const [k, col] of [[1, ['#8a5a6a', '#b87f74', '#d9a585']], [0, ['#5d3852', '#93586a', '#c98a74']]]) for (let i = -12; i <= 12; i++) { const w = k ? .85 : 1.5, x = i * (k ? 3.0 : 5.6) + (k ? 1.4 : 2.7), g = c.createLinearGradient(x - w, 0, x + w, 0); g.addColorStop(0, col[2]); g.addColorStop(.35, col[1]); g.addColorStop(1, col[0]); rect(c, g, x - w / 2, -20, w, k ? 25 : 27); c.strokeStyle = 'rgba(60,24,50,.35)'; c.lineWidth = .04; for (let j = 1; j < 7; j++) { c.beginPath(); c.moveTo(x - w / 2 + j * w / 7, -20); c.lineTo(x - w / 2 + j * w / 7, k ? 4.6 : 6.6); c.stroke(); } const y = k ? 4.8 : 6.8; rect(c, '#c9913c', x - w * .62, y - .35, w * 1.24, .3); poly(c, col[1], x - w * .5, y, x - w * 1.3, y + .9, x + w * 1.3, y + .9, x + w * .5, y); rect(c, col[2], x - w * 1.3, y + .9, w * 2.6, .5); } rect(c, '#5a2f4a', -X, 8.0, 2 * X, 9); for (let i = -44; i < 44; i++) rect(c, i % 2 ? '#d9a040' : '#2f8f9a', i * 1.0, 8.2, .8, .35);
      c.save(); c.globalAlpha = .28; for (let i = 0; i < 4; i++) poly(c, '#ffe9b8', -9 + i * 4.5, 12, -7.6 + i * 4.5, 12, -1 + i * 4.5, -14, -4.5 + i * 4.5, -14); c.restore(); }, { seed: 11 }); yield;
    const door = s => { const K = new Part(), W = st.asp > 1 ? 8 : 3.6, kx = W / 3.6; K.box(s * W / 2, 0, 0, W / 2, 8, .16, { c: (u, v) => mix('#6b3a1e', '#8f5228', v), m: WOOD }); for (let r = -4; r <= 4; r++) { K.box(s * W / 2, r * 1.7, .20, W / 2 - .06, .16, .06, { c: '#c98d20', m: GOLD }); for (let i = 0; i < 6; i++) K.ell(s * (.35 + i * .58) * kx, r * 1.7, .30, .09, .09, .07, { nu: 8, nv: 6, c: '#f0bb48', m: GOLD }); if (r < 4) K.move(s * W / 2, r * 1.7 + .85, .20, 0, 0, 0, .042).grid(32, 3, (u, v) => { const a = u * 2 * PI, q = v * (floor(u * 32) % 2 ? 9 : 15); return [sin(a) * q, cos(a) * q, 1.4 * (1 - v)]; }, { wrap: 1, c: '#e0a22c', m: GOLD }).pop(); } K.grid(20, 8, (u, v) => { const a = u * 2 * PI, b = v * 2 * PI; return [s * (W - .55) + sin(a) * (.34 + .05 * cos(b)), .2 + cos(a) * (.34 + .05 * cos(b)), .42 + .05 * sin(b)]; }, { wrap: 1, c: '#f2c552', m: GOLD }); const m = st.add(K); m.position.set(-s * W, 0, 5.2); m.W = W; return m; }, L = door(1), Rr = door(-1), d = dust(st, 90, { c: '#ffe2a8', a: .55, v: [.12, .05] });
    return t => { const e = pow(ss(.35, 2.5, t), 1.2); L.rotation.y = 1.75 * e; Rr.rotation.y = -1.75 * e; L.position.x = -L.W - .8 * e; Rr.position.x = L.W + .8 * e; L.visible = Rr.visible = t < 2.8; d(t); };
  },
  cam: t => ({ x: key(t, 0, 0, 1.2, 0, 3.6, 0), y: key(t, 0, -.5, 3.5, 0), z: key(t, 0, -5, 3.4, .3, 12, .9) }),
  talk: 3.4,
  act(P, t, S) {
    const again = S.t1 + 3.5, v = key(t, 1.5, 0, 2.3, 1, 3.0, 1, 3.7, 0) + key(t, again, 0, again + .7, 1, again + 1.5, 1, again + 2.3, 0); P.by = -.22; P.hy = key(t, 1.2, -.34, 2.5, .16) - .10 * v * 0; P.hp = key(t, 1.4, .12, 2.7, -.05); P.hr = key(t, 2.2, 0, 3.2, -.07) + .02 * S.nod; P.gx = key(t, 1.6, -.2, 2.0, 0); P.gy = key(t, 1.6, .1, 2.2, -.05); P.bl += .22 * ss(2.4, 3.0, t) * (1 - S.hard); P.br_ += .04; P.squint += .10; P.sl += .16 * ss(S.t1, S.t1 + .5, t) * (1 - S.hard); P.breath = .8;
    P.hand.R = { at: key(v, 0, [-.62, -2.90, 1.15], 1, [-1.02, -1.35, .95]), f: key(v, 0, [.80, .22, .30], 1, [-.10, .85, .10]), n: key(v, 0, [0, -.4, -.9], 1, [-.75, 0, -.55]), el: [-1, -.9, -.2], p: ['pinch', 'flat', v > .1 ? .15 : .7] }; P.hand.L = { at: [.42, -3.12, 1.10], f: [-.85, .16, .25], n: [0, -.3, -.95], el: [1, -.8, -.2], p: ['rest'] };
  },
  motif: { wave: 'pluck', bpm: 84, key: -3, notes: [[0, 0], [.5, 1], [.75, 4], [1.5, 5], [2, 7, 1], [3, 8], [3.25, 7], [3.5, 5], [4, 4], [5, 0]], drone: [-12, -5], drone2: 12, wave2: 'bell' }
};

// TOREGENE KHATUN: broad, wind-burned, always counting riders. She is mid-move at the map when the felt door is thrown back.
WHO.mongol = {
  skin: { base: '#cf9a6c', lo: '#84492f', red: '#c94f38', lite: '#e9c08e', lip: '#a5483a', stub: 0 },
  face: { w: .84, top: .96, fw: .68, jw: .45, jy: -.73, jaw: .18, chin: .15, chinZ: .54, chinY: -.95, cheek: .26, cheekX: .47, cheekY: -.17, fat: .19, brow: .070, browY: .20, browZ: .67, eyeX: .315, eyeR: .150, sock: .130, nose: .215, bridge: .058, tip: .098, wing: .088, noseY: -.23, mouthY: -.56, mw: .245, lipU: .042, lipL: .054, lid: .29, lidLow: .27, tilt: .14, ear: .98, neck: .50, bags: .03, lines: [{ p: [[.19, -.27], [.34, -.41], [.38, -.56]], w: .022, d: .022 }, { p: [[.54, .06], [.68, .12]], w: .012, d: .015 }, { p: [[.55, .0], [.69, -.01]], w: .012, d: .015 }, { p: [[.05, .18], [.055, .28]], w: .014, d: .014 }] },
  eye: { iris: '#2a170c', lash: .020 }, brow: { c: '#241813', w: .038, path: [[.10, .235], [.26, .295], [.44, .295], [.60, .21]] }, mouth: { curve: -.006 },
  hair(K, H) {
    shell(K, H, (x, y, z) => { const line = .60 - ss(.20, .72, abs(x)) * .62 - ss(.35, -.2, z) * 1.0, e = ss(line - .03, line + .05, y), part = exp(-x * x / .0012) * ss(0, .3, z); return -.05 + e * (.10 + .012 * sin(x * 44 + z * 18) - .05 * part); }, { c: (u, v, x, y, z) => mix('#17100e', '#4a3a33', .35 * abs(sin(x * 30 + z * 14)) + .5 * exp(-((abs(x) - .5) ** 2) / .006)), m: [.6, 0, 0, 0] });
    // Boqta: the tall hat of a married noblewoman
    band(K, H, .66, .11, .13, { tilt: .12, c: (u, v, x) => C('#e0a22c'), m: GOLD });
    K.lathe([[.70, .94, 1.03, -.12], [.90, .90, .98, -.13], [1.08, .62, .64, -.16], [1.24, .34, .34, -.18], [1.5, .28, .28, -.22], [1.95, .34, .32, -.26], [2.25, .52, .40, -.28], [2.36, .54, .42, -.28], [2.40, .40, .30, -.28], [2.40, 0, 0, -.28]], { nu: 144, nv: 110, c: (u, v, x, y) => { const p = abs(((u * 8) % 1) - .5), q = abs(((y * 3.2) % 1) - .5); return y > 2.22 || y < .80 ? C('#e0a22c') : p + q < .24 ? C('#e0a22c') : C('#a3242a'); }, m: (u, v, x, y) => y > 2.22 || y < .92 ? GOLD : SILK }); for (let i = -2; i <= 2; i++) K.ell(sin(i * .5) * .33, 1.30 + abs(i) * .06, cos(i * .5) * .33 - .2, .062, .062, .045, { nu: 10, nv: 8, c: i % 2 ? '#e8e0d0' : '#2f8fb0', m: GEM });
    K.tube([[.0, 2.36, -.28], [.06, 2.75, -.34], [.22, 3.05, -.5]], v => .055 * (1 - .4 * v), { flat: .4, c: (u, v) => mix('#e8e0d0', '#58b9dc', v), m: (u, v) => [.2, 0, 0, .35 * v] });
    for (const s of [-1, 1]) { for (let j = 0; j < 3; j++) for (let i = 0; i < 11; i++) K.ell(s * (.88 + j * .075), .30 - i * .125 - j * .07, .10 - j * .11, .040, .046, .040, { nu: 7, nv: 6, c: i % 4 === 3 ? '#c33a2f' : i % 4 === 1 ? '#2f8fb0' : '#ece3d2', m: [.8, 0, .03, .08 + i * .05] }); K.tube([[s * .74, .20, -.20], [s * .92, -.7, -.15], [s * .80, -1.6, .25], [s * .72, -2.7, .72]], v => .125 * (1 - .4 * v) * (.85 + .2 * abs(sin(v * 38))), { nv: 60, c: (u, v) => mix('#17100e', '#43332c', abs(sin(v * 38 + u * 6))), m: (u, v) => [.5, 0, 0, .25 * v] }); }
  },
  sw: 1.42, sy: -2.10, poses: { R: ['pinch', 'open'], L: ['rest', 'fist'] },
  *body(r, st) {
    const P = scaleP(MAN, .97, 1.12), blue = '#3b8fb3', K = new Part(); yield; const tile = (c, w, h) => { c.fillStyle = blue; c.fillRect(0, 0, w, h); c.strokeStyle = c.fillStyle = '#e8dcc0'; for (const [x, y] of [[.25, .25], [.75, .75]]) { c.lineWidth = w * .028; c.beginPath(); c.arc(x * w, y * h, w * .155, 0, 7); c.stroke(); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; c.beginPath(); c.arc(x * w + cos(a) * w * .062, y * h + sin(a) * h * .062, w * .044, 0, 7); c.fill(); } } c.fillStyle = '#d9762a'; for (const [x, y] of [[.75, .25], [.25, .75]]) { c.beginPath(); c.moveTo(x * w, y * h - h * .05); c.lineTo(x * w + w * .05, y * h); c.lineTo(x * w, y * h + h * .05); c.lineTo(x * w - w * .05, y * h); c.fill(); } }; yield;
    weave(r, st, 'chest', tile, 8, 4, (Q, uv) => { garment(Q, P, { off: .10, nu: 100, m: SILK, fold: (a, y) => .04 * sin(a * 7 + y) * ss(-2, -3, y) }); Q.c = WHO.persia.uvs(100, 40, 8, 4); }); yield;
    // Fur-edged front crossing to one side
    const fur = (path, w) => K.tube(path.map(q => onBody(P, q[0], q[1], .16)), v => w * (1 + .16 * sin(v * 70) * sin(v * 31)), { nu: 12, nv: 70, up: [0, 0, 1], lump: (u, v) => .22 * vn(u * 9, v * 60), c: (u, v) => mix('#6a4326', '#c99a64', vn(u * 8, v * 70)), m: [.05, 0, 0, 0] }); yield; fur([[2.8, -1.60], [1.5, -1.52], [.62, -1.66], [.05, -2.15], [-.55, -2.65], [-1.15, -3.0], [-1.7, -3.3]], .17); yield; fur([[-2.8, -1.60], [-1.5, -1.52], [-.62, -1.66], [-.1, -2.10]], .16); yield; K.lathe([[-3.95, 1.55, 1.12], [-4.05, 1.66, 1.22], [-4.4, 1.66, 1.22], [-4.5, 1.55, 1.12]], { nu: 48, c: '#d9762a', m: SILK }); yield; r.mesh(K, 'chest'); yield;
    for (const k of ['R', 'L']) { let A = new Part(); limbTube(A, r.armLen[0], .50, .46, { over: .24, c: (u, v) => abs(v - .30) < .035 ? C('#d9762a') : C(blue), m: SILK, fold: (a, t) => .05 * sin(a * 5 + t * 6) }); r.mesh(A, 'up' + k); A = new Part(); limbTube(A, 1.38, .44, .30, { over: .2, over2: 0, c: blue, m: SILK, fold: (a, t) => .05 * sin(t * 26 + a) }); A.tube([[-.31, 1.42, 0], [0, 1.42, .31], [.31, 1.42, 0], [0, 1.42, -.31], [-.31, 1.42, 0]], .10, { nv: 40, cap: 0, lump: (u, v) => .3 * vn(u * 9, v * 40), c: (u, v) => mix('#6a4326', '#c99a64', vn(u * 8, v * 50)) }); limbTube(A, r.armLen[1], .25, .17, { over2: .1, c: this.skin.base, m: SKIN }); r.mesh(A, 'lo' + k); }
    const horse = c => { const K = new Part(); K.lathe([[0, .17, .17], [.05, .18, .18], [.08, .13, .13], [.12, .05, .07]], { nu: 18, nv: 10, c }); K.tube([[0, .08, -.06], [0, .20, -.05], [0, .32, .01], [0, .38, .09]], v => .150 - .065 * v, { c, flat: .62 }); K.tube([[0, .40, .05], [0, .35, .16], [0, .27, .27]], v => .082 - .022 * v, { c, flat: .7 }); K.ell(0, .27, .27, .045, .045, .05, { nu: 10, nv: 8, c }); for (const s of [-1, 1]) K.ell(s * .035, .47, .05, .018, .05, .02, { nu: 6, nv: 5, c }); K.tube([[0, .47, .04], [0, .38, -.08], [0, .22, -.17], [0, .10, -.18]], .04, { c: shade(c, .5), flat: .45 }); return K; }; yield; this.horse = horse; yield; this.piece = st.mesh(horse('#58b9dc'), {}); yield; this.piece.scale.setScalar(1.15); yield; r.bones.chest.add(this.piece);
  },
  light: { key: [.60, .30, .75], keyC: '#ffd9a2', keyI: 1.65, sky: '#7c98b8', skyI: .50, gnd: '#a8542c', gndI: .55, rim: [-.7, .6, -.5], rimC: '#d8f0ff', rimI: 2.0, fog: '#7a4a36', fogA: .2 },
  *set(st) {
    st.paint(-34, (c, X, Y) => { rect(c, G2(c, 9, -9, '#3c241c', '#7a4730', '#a8643c', '#5d3424'), -X, -40, 2 * X, 80);
      // Doorway to the steppe on the left, lattice walls, painted roof poles
      const dx = -3.4; c.save(); c.beginPath(); c.rect(dx - 1.7, -7, 3.4, 9.4); c.clip(); rect(c, G2(c, 3, -3, '#6db4d8', '#d8ecd8', '#fbe9b4'), dx - 3, -3, 6, 8); ridge(c, '#8fb06a', 14, -2.6, 1.0, 3, .5); ridge(c, '#6f9a52', 14, -3.8, 1.0, 8, .4); for (const [x, y, s] of [[-4.2, -2.5, .5], [-2.8, -2.8, .7]]) { rect(c, '#f0e8d8', x - s, y - s * .6, 2 * s, s * .8); poly(c, '#dccfb4', x - s * 1.1, y + s * .2, x, y + s * .9, x + s * 1.1, y + s * .2); } c.restore(); c.strokeStyle = '#d9762a'; c.lineWidth = .32; c.strokeRect(dx - 1.85, -7.2, 3.7, 9.8); c.strokeStyle = '#58b9dc'; c.lineWidth = .08; c.strokeRect(dx - 1.6, -7, 3.2, 9.3);
      c.strokeStyle = '#c98548'; c.lineWidth = .13; for (let i = -56; i < 56; i++) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(i * .8, -9); c.lineTo(i * .8 + s * 5, 1.8); if (i * .8 > -1 - (s < 0 ? -5 : 0)) c.stroke(); } rect(c, '#a3242a', -1.4, 1.7, 2 * X, .5); for (let i = 0; i < 70; i++) rect(c, '#efb12c', -1.2 + i * .7, 1.85, .35, .2); for (let i = -34; i < 35; i++) { const a = i * .11; c.strokeStyle = i % 2 ? '#b8452c' : '#d9762a'; c.lineWidth = .24; c.beginPath(); c.moveTo(i * 1.3, 2.3); c.lineTo(i * .28, 9.5); c.stroke(); } glow(c, '#ffb45aaa', 6, -5, 8); }, { seed: 13 }); yield;
    let K = new Part(); yield; const map = st.tex(768, 512, (c, w, h) => { c.fillStyle = '#e0c48e'; c.fillRect(0, 0, w, h); c.fillStyle = '#7fb0a8'; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(200, 60, 120, 200, 260, 260); c.bezierCurveTo(330, 330, 180, 420, 260, 512); c.lineTo(0, 512); c.fill(); c.strokeStyle = '#7a4a28'; c.lineWidth = 5; c.stroke(); c.lineWidth = 3; c.setLineDash([12, 9]); c.beginPath(); c.moveTo(300, 60); c.bezierCurveTo(420, 200, 560, 120, 700, 330); c.stroke(); c.setLineDash([]); for (let i = 0; i < 16; i++) { const x = 380 + h1(i) * 330, y = 60 + h1(i + 7) * 380; c.fillStyle = '#a87c48'; c.beginPath(); c.moveTo(x - 24, y + 14); c.lineTo(x, y - 20); c.lineTo(x + 24, y + 14); c.fill(); } strokes(c, w, h, .6, 5); }); yield;
    K.grid(20, 14, (u, v) => [(u - .5) * 6.6, .03 * sin(u * 9 + v * 6) + (u > .93 ? (u - .93) * 5 : 0), (v - .5) * 4.6], { flip: 1, c: (u, v) => [u, v, 0], m: STONE }); yield; const mp = st.add(K, { tex: map }); yield; mp.position.set(0, -3.55, 2.6); yield; mp.rotation.x = .22; yield; K = new Part(); yield; K.box(0, -3.85, 2.6, 3.7, .16, 2.6, { r: .05, c: '#7a4424', m: WOOD }); yield; const tb = st.add(K); yield; for (const [x, y, z, c, s] of [[-1.35, -3.62, 3.2, '#d63b34', 1.3], [1.05, -3.60, 2.9, '#efb12c', 1.2], [1.75, -3.42, 2.2, '#58b9dc', 1.1], [.55, -3.46, 2.2, '#58b9dc', 1.1]]) { const q = st.add(this.horse(c)); q.position.set(x, y, z); q.scale.setScalar(s); q.rotation.y = -.7 + h1(x * 9) * 1.4; }
    // Felt door flap
    const ft = st.tex(640, 768, (c, w, h) => { c.fillStyle = '#e6dac0'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2f7fa3'; c.lineWidth = 26; c.strokeRect(34, 34, w - 68, h - 68); c.strokeStyle = '#a3242a'; c.lineWidth = 8; c.strokeRect(62, 62, w - 124, h - 124); c.fillStyle = '#2f7fa3'; emblem(c, 'mongol', w / 2, h * .5, 330); for (let i = 0; i < 8; i++) for (const y of [100, h - 100]) { c.beginPath(); c.arc(110 + i * 60, y, 17, 0, 7); c.fill(); } strokes(c, w, h, 1.2, 9); }); yield; const fl = banner(st, 'mongol', 0, 0, 0, 6.6, 10, { tex: ft, sway: .4 }); yield; const d = dust(st, 60, { c: '#ffcf8a', a: .5, v: [.08, .16] }), me = this;
    return (t, P, r) => { const e = pow(ss(.3, 2.0, t), 1.3); fl.position.set(-.1 - 4.9 * e, 3.4 + .5 * e, 4.6 - 2 * e); fl.rotation.set(0, -.95 * e, -.42 * e); fl.scale.set(1 - .45 * e, 1, 1); fl.visible = t < 2.6; d(t); const h = r.bones.handR, dn = P.put; if (dn > .98) { me.piece.position.set(-.42, .72, 2.62); me.piece.rotation.set(.1, -.5, 0); } else { me.piece.position.copy(V(.08, .60, .30).applyQuaternion(h.quaternion).add(h.position)).add(V(0, -.30, 0)); me.piece.rotation.set(0, -.5 + P.spin, 0); } };
  },
  cam: t => ({ x: key(t, 0, -1.3, 3.2, 0), y: key(t, 0, .9, 3.4, .35), z: key(t, 0, 1.6, 3.0, -.4) - .3 * ss(4, 11, t), ly: key(t, 0, -.5, 3, .12) }),
  talk: 3.0,
  act(P, t, S) {
    const again = S.t1 + 2.2, up = ss(1.7, 2.5, t) * (1 - key(t, again, 0, again + .7, 1, again + 2.6, 1, again + 3.3, 0) * .85), put = key(t, .4, 0, 1.35, 1); P.put = t < again + .9 ? (put >= 1 ? 1 : 0) : t < again + 2.3 ? 0 : 1; P.spin = 0; const reach = t < 3 ? key(t, .3, .75, 1.3, 1, 1.6, 1, 2.5, 0) : key(t, again, 0, again + .8, 1, again + 2.4, 1, again + 3.2, 0), lift = t > again + .9 ? sin(clamp((t - again - .9) / 1.4) * PI) : t < 1.35 ? 1 - put : 0;
    P.by = .22 - .10 * up; P.hy = lerp(-.30, -.12, up); P.hp = lerp(.36, -.02, up); P.hr = .05 * up; P.gy = lerp(-.25, 0, up); P.gx = key(t, 1.4, -.1, 1.75, .28, 2.4, 0); P.bp = .10 * (1 - up); P.squint += .10; P.sr += .24 * ss(2.8, 3.3, t) * (1 - S.hard); P.sl += .12 * ss(2.8, 3.3, t) * (1 - S.hard); P.bl += .20 * ss(S.t1 - 1.6, S.t1 - 1, t) * (1 - S.hard); P.br_ += .20 * ss(S.t1 - 1.6, S.t1 - 1, t) * (1 - S.hard);
    P.hand.R = { at: key(reach, 0, [-1.10, -2.72, 1.55], 1, [-.72, -2.72 + .35 * lift, 2.15]), f: key(reach, 0, [.45, .45, .70], 1, [.35, -.65, .60]), n: key(reach, 0, [.4, .55, -.5], 1, [.2, -.75, -.6]), el: [-1, -.4, -.2], p: ['pinch', 'open', .75 * S.talking * (1 - reach) + .3 * (1 - reach)] }; P.hand.L = { at: [1.30, -2.95, 1.70], f: [-.35, -.35, .85], n: [0, -.95, -.2], el: [1, -.3, -.3], p: ['rest'] };
  },
  motif: { wave: 'bow', bpm: 126, key: -2, notes: [[0, 0], [.5, 0], [.75, 3], [1, 5], [2, 7], [2.5, 7], [2.75, 10], [3, 12, 1.2], [4.5, 10], [5, 7], [5.5, 5, 1.2]], drone: [-12, -5], drum: [0, .5, .75, 1.5, 2, 2.5, 2.75, 3.5, 4, 4.5, 4.75, 5.5] }
};

const uvs = (nu, nv, ru, rv, sh) => { const c = []; for (let b = 0; b <= nv; b++) for (let a = 0; a <= nu; a++) c.push(a / nu * ru, -b / nv * rv, sh ? sh(a / nu, b / nv) : 0); return c; };

// TOPA INCA YUPANQUI: a surveyor of mountains, patient and exact. Cloud pulls away from the pass; he reads a knot and looks down at you.
WHO.inca = {
  skin: { base: '#b0704a', lo: '#5f2c1f', red: '#b34d33', lite: '#d69a6a', lip: '#93483a', stub: 0 },
  face: { w: .82, top: .94, back: .92, fw: .66, jw: .46, jy: -.74, jaw: .19, chin: .16, chinZ: .56, chinY: -.98, cheek: .235, cheekX: .47, cheekY: -.14, fat: .08, brow: .100, browY: .19, eyeX: .310, eyeR: .150, sock: .160, nose: .36, bridge: .078, tip: .095, wing: .088, hook: .065, noseY: -.30, mouthY: -.63, mw: .260, lipU: .044, lipL: .056, lid: .31, lidLow: .30, tilt: .08, ear: 1.12, neck: .54, lines: [{ p: [[.19, -.32], [.33, -.46], [.36, -.62]], w: .022, d: .026 }, { p: [[.42, -.30], [.47, -.58]], w: .05, d: .018 }] },
  eye: { iris: '#26140b', lash: .017 }, brow: { c: '#17100d', w: .046, path: [[.10, .215], [.25, .275], [.42, .275], [.59, .185]] }, mouth: { curve: -.010 },
  hair(K, H) {
    shell(K, H, (x, y, z) => { const line = .44 - ss(.45, .72, abs(x)) * .52 - ss(.35, -.2, z) * .75, e = ss(line - .03, line + .04, y); return -.05 + e * (.12 + .014 * sin(x * 40 + z * 26)); }, { c: (u, v, x, y, z) => mix('#120c0b', '#3d2c28', .4 * abs(sin(x * 24 + z * 16))), m: [.55, 0, 0, 0] });
    // Wound headband, royal fringe, two small feathers
    for (let i = 0; i < 4; i++) K.tube(Array.from({ length: 13 }, (_, k) => { const a = k / 12 * 2 * PI + PI; return [sin(a) * (.935 - i * .012), .44 + i * .085 + .07 * -cos(a), cos(a) * 1.0 - .13]; }), .055, { nv: 90, cap: 0, c: (u, v) => sin(v * 150 + i) > 0 ? C(['#c22a22', '#e8a42c', '#c22a22', '#e8752a'][i]) : C(['#7f1712', '#a86c10', '#7f1712', '#9c3f12'][i]), m: [.1, 0, 0, 0] });
    for (let i = -10; i <= 10; i++) { const x = i * .046, z = .93 - x * x * .35, y = .39; K.tube([[x, y, z], [x, y - .06, z + .015]], .026, { nu: 6, c: '#efb12c', m: GOLD }); K.tube([[x, y - .055, z + .015], [x * 1.03, y - .13, z + .01], [x * 1.05, y - .20 + .006 * abs(i), z - .01]], v => .020 + .010 * v, { nu: 6, c: (u, v) => mix('#c41f1a', '#7c120f', v * .7), m: (u, v) => [.15, 0, 0, .12 * v] }); }
    for (const s of [-1, 1]) K.move(s * .07, .72, .60, -.12, 0, s * -.16).grid(8, 18, (u, v) => { const w = .085 * pow(sin(clamp(v * .92 + .06) * PI), .5); return [(u - .5) * 2 * w, v * .80, .05 * sin(v * 2) - .02 * abs(u - .5)]; }, { flip: 1, c: (u, v) => abs(u - .5) < .07 ? C('#d8cbb0') : abs(((v * 5) % 1) - .5) < .22 ? C('#2a2320') : C('#efe6d2'), m: (u, v) => [.2, 0, 0, .12 * v] }).pop();
    // Large gold ear discs
    for (const s of [-1, 1]) { K.move(s * .93, -.28, .06, 0, s * .95, 0, .21).grid(40, 12, (u, v) => { const a = u * 2 * PI; return [sin(a) * v, cos(a) * v, .30 * (v < .55 ? .5 + .5 * cos(v * 5.7) : .12 * sin((v - .55) * 7))]; }, { wrap: 1, flip: 1, c: (u, v) => v > .62 && v < .85 && sin(u * 2 * PI * 12) > .3 ? C('#a86c10') : C('#eab343'), m: GOLD }).pop(); }
  },
  sw: 1.46, sy: -2.05, poses: { R: ['pinch', 'open'], L: ['grip', 'pinch'] },
  *body(r, st) {
    const P = scaleP(MAN, .98, 1.10), s = this.skin, pal = ['#c22a22', '#efb12c', '#2a2320', '#efe6d2', '#e8752a', '#2f6f86']; yield;
    // Tunic woven in small squares, each its own design
    const tile = (c, w, h) => { const n = 4, q = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const k = (i * 5 + j * 3) % 7, a = pal[(i + j * 2) % 6], b = pal[(i + j * 2 + 2 + (k % 2)) % 6]; c.fillStyle = a; c.fillRect(i * q, j * q, q, q); c.fillStyle = b; const x = i * q, y = j * q, u = q / 8; if (k === 0) { c.fillRect(x + u * 2, y + u * 2, u * 4, u * 4); c.fillStyle = a; c.fillRect(x + u * 3, y + u * 3, u * 2, u * 2); } else if (k === 1) for (let m = 0; m < 4; m++) c.fillRect(x + m * 2 * u, y + m * 2 * u, u * 2, u * 2), c.fillRect(x + (6 - m * 2) * u, y + m * 2 * u, u * 2, u * 2); else if (k === 2) for (let m = 1; m < 8; m += 3) c.fillRect(x + u, y + m * u, u * 6, u * 1.5); else if (k === 3) { c.fillRect(x + u, y + u, u * 3, u * 3); c.fillRect(x + u * 4, y + u * 4, u * 3, u * 3); } else if (k === 4) { c.fillRect(x + u * 3, y + u, u * 2, u * 6); c.fillRect(x + u, y + u * 3, u * 6, u * 2); } else if (k === 5) for (let m = 0; m < 3; m++) c.fillRect(x + u * (1 + m), y + u * (5.5 - m * 2), u * (6 - 2 * m), u * 1.5); else { c.fillRect(x + u, y + u, u * 6, u * 1.4); c.fillRect(x + u, y + u * 5.6, u * 6, u * 1.4); c.fillRect(x + u * 3.2, y + u * 3, u * 1.6, u * 2); } c.strokeStyle = '#1c1614'; c.lineWidth = 5; c.strokeRect(x, y, q, q); } }; yield;
    weave(r, st, 'chest', tile, 3, 3, Q => { garment(Q, P, { off: .08, nu: 90, y0: -1.56, m: CLOTH, fold: (a, y) => .025 * sin(a * 8 + y) }); Q.c = uvs(90, 40, 5, 2.4, u => .10 * sin(u * 50)); }, { w: 512, h: 512 }); yield;
    const K = new Part(); yield; K.lathe([[-1.50, .60, .58, -.2], [-1.58, .74, .64, -.2], [-1.70, .98, .70, -.18], [-1.78, 1.02, .72, -.17]], { nu: 48, nv: 12, c: (u, v) => abs(v - .6) < .14 ? C('#efb12c') : C('#8f1914') }); yield;
    // Mantle knotted on one shoulder
    drape(K, P, [[-3.0, -1.80], [-1.6, -1.62], [-.95, -1.95], [-.80, -3.1], [-.9, -5.2]], v => lerp(.8, 1.25, v), { folds: 5, amp: .055, off: .17, c: '#d9622a', edge: '#efe6d2', edgeW: .08 }); yield; K.ell(-.72, -1.88, .80, .22, .19, .17, { c: (u, v) => shade('#d9622a', .7 + .3 * sin(u * 26)) }); yield; K.tube([[-.66, -1.92, .92], [-.46, -2.3, 1.1], [-.44, -2.66, 1.12]], v => .11 + .05 * v, { flat: .4, up: [0, 0, 1], c: (u, v) => v > .85 ? C('#efe6d2') : C('#c4531f'), m: (u, v) => [.06, 0, 0, .3 * v] }); yield;
    K.move(0, -2.42, .98, .10, 0, 0, .40).grid(48, 12, (u, v) => { const a = u * 2 * PI; return [sin(a) * v, cos(a) * v, .16 * (1 - v * v) + .05 * sin(v * 14)]; }, { wrap: 1, flip: 1, c: (u, v) => v > .55 && v < .82 && sin(u * 2 * PI * 14) > .2 ? C('#a86c10') : C('#eab343'), m: GOLD }).pop(); yield; for (const q of [-1, 1]) K.tube([[q * .28, -2.18, 1.0], [q * .6, -1.75, .74], [q * .5, -1.5, .3]], .035, { c: '#c22a22' }); yield; r.mesh(K, 'chest'); yield;
    for (const k of ['R', 'L']) { bareArm(r, k, r.armLen, { r: .36 }); let A = new Part(); limbTube(A, .85, .48, .50, { over: .24, over2: 0, cs: .25, c: (u, v) => v > .84 ? C('#efb12c') : C('#a3221b'), fold: (a, t) => .04 * sin(a * 6) }); r.mesh(A, 'up' + k); A = new Part(); limbTube(A, 1.46, t => .225 + .06 * (1 - t), 0, { over: -.92, over2: 0, cap: 0, c: (u, v) => sin(v * 26) > .6 ? C('#a86c10') : C('#eab343'), m: GOLD }); r.mesh(A, 'lo' + k); }
    // Quipu: a main cord with knotted, coloured pendants that swing
    const Q = new Part(); yield; this.q = []; yield; const N = 15; yield; Q.tube([[-1.02, 0, 0], [-.5, -.13, .05], [0, -.17, .06], [.5, -.12, .05], [1.02, 0, 0]], .045, { nv: 60, c: (u, v) => mix('#e6d3a6', '#8a6234', .5 + .5 * sin(v * 130 + u * 6)) }); yield; for (let i = 0; i < N; i++) { const x = -.86 + i * 1.72 / (N - 1), y = -.17 + x * x * .15, l = 1.15 + .5 * h1(i + 3), c = ['#c22a22', '#efe6d2', '#8a5a30', '#2f6f86', '#e8a42c', '#3f7a4a'][(i * 5) % 6]; Q.tube([[x, y, .05], [x + .02, y - l * .5, .08], [x + .04 * (h1(i) - .5), y - l, .05]], v => { let q = .022; for (let n = 0; n < 4; n++) q += .030 * exp(-(((v - .22 - n * .19 - .05 * h1(i * 4 + n)) / .022) ** 2)); return q; }, { nu: 6, nv: 46, c, m: (u, v) => [.08, 0, 0, .55 * v] }); } this.quipu = st.mesh(Q, { uLag: r.bones.handR.uLag, wind: { value: .06 } }); yield; r.bones.chest.add(this.quipu);
  },
  light: { key: [.55, .62, .60], keyC: '#fff3dc', keyI: 1.8, sky: '#9fc3e6', skyI: .62, gnd: '#8f7a5a', gndI: .45, rim: [-.85, .35, -.4], rimC: '#ffe0a8', rimI: 1.8, fog: '#dfeaf0', fogA: .25 },
  *set(st) {
    st.paint(-46, (c, X, Y) => { rect(c, G2(c, 9, -5, '#2a6fae', '#7db6da', '#dcebe6', '#ffe9bd'), -X, -40, 2 * X, 80); glow(c, '#fff8e0cc', 5, 5, 8); const pk = (x, y, w, h, a, b, sn) => { poly(c, b, x - w, y, x - w * .45, y + h * .55, x - w * .2, y + h * .62, x, y + h, x + w * .22, y + h * .7, x + w * .5, y + h * .48, x + w, y); poly(c, a, x, y + h, x + w * .22, y + h * .7, x + w * .5, y + h * .48, x + w, y, x + w * .2, y, x + w * .08, y + h * .45, x - .1, y + h * .7); if (sn) { poly(c, '#f4f8f4', x - w * .20, y + h * .62, x, y + h, x + w * .22, y + h * .7, x + w * .1, y + h * .60, x + w * .02, y + h * .74, x - w * .08, y + h * .57); poly(c, '#ffffff', x, y + h, x + w * .22, y + h * .7, x + w * .1, y + h * .60, x + .1, y + h * .8); } }; pk(-6.5, -3, 6, 8.2, '#a9bccb', '#7f9ab5', 1); pk(6.8, -3, 7, 7.2, '#b4c4cc', '#88a2b8', 1); pk(-1.2, -4, 5, 5.0, '#94a99e', '#6d8c90', 0); pk(-10, -5, 7, 6, '#7fa07c', '#567d6c', 0); pk(5.4, -6, 5.4, 6.2, '#93ab6c', '#5f8558', 0);
      for (let i = 0; i < 9; i++) { c.strokeStyle = i % 2 ? '#e3d6a4' : '#5f7f4c'; c.lineWidth = .16; c.beginPath(); c.moveTo(3.2 + i * .10, -5.6 + i * .5); c.quadraticCurveTo(5.4, -5.2 + i * .5, 8.4 - i * .2, -5.7 + i * .5); c.stroke(); } c.strokeStyle = '#efe0b6'; c.lineWidth = .22; c.beginPath(); c.moveTo(-9, -6); c.lineTo(-7.4, -4.6); c.lineTo(-8.4, -3.5); c.lineTo(-6.6, -2.6); c.lineTo(-7.4, -1.7); c.lineTo(-6.0, -.8); c.stroke(); seaBand(c, X, -6.5, 3.2, { seed: 5 }); clouds(c, X, -7.2, -5.2, 7, 41, '#ffffff', '#c4d6e2', 1.8); clouds(c, X, 5.5, 8, 4, 43, '#ffffff', '#b9d3e6', 1.2); }, { seed: 14 }); yield;
    // Fitted stone parapet
    const K = new Part(), r = rng(8); yield; for (let row = 0; row < 3; row++) { let x = -15 + row * .4; while (x < 15) { const w = .7 + r() * .7; K.box(x + w / 2, -3.35 - row * 1.0, -2.6, w / 2 - .015, .485, .5, { r: .13, c: mix('#8f8a80', '#b8ae9c', r()) }); x += w; } } st.add(K); yield;
    const puff = (n, sd) => { const K = new Part(), r = rng(sd); for (let i = 0; i < n; i++) { const a = i / n * 6.3; K.ell((r() - .5) * 5.4, (r() - .5) * 5.5, (r() - .5) * 1.2, .9 + r() * .9, .7 + r() * .6, .7, { nu: 18, nv: 12, c: (u, v) => mix('#c4d3dd', '#eef4f6', v), m: [0, .4, .22, 0] }); } return st.add(K, { cast: false }); }, A = puff(16, 3), B = puff(16, 14), d = dust(st, 50, { c: '#ffffff', a: .5, v: [.8, .02] }), me = this;
    return (t, P, r) => { const e = pow(ss(.1, 2.3, t), 1.1); A.position.set(-1.2 - 6.2 * e, .6 - e, 6 - e); B.position.set(1.4 + 6.4 * e, -1.0 + e, 5 - e); A.rotation.z = .3 * e; B.rotation.z = -.3 * e; A.visible = B.visible = t < 2.6; d(t); const a = V(.02, .86, .30).applyQuaternion(r.bones.handR.quaternion).add(r.bones.handR.position), b = V(-.02, .80, .30).applyQuaternion(r.bones.handL.quaternion).add(r.bones.handL.position), m = a.clone().add(b).multiplyScalar(.5), D = b.sub(a); me.quipu.position.copy(m); me.quipu.rotation.set(0, -Math.atan2(D.z, D.x), Math.atan2(D.y, hypot(D.x, D.z))); me.quipu.scale.set(D.length() / 2.04, 1, 1); };
  },
  cam: t => ({ x: key(t, 0, 1.0, 3.6, 0), y: key(t, 0, 2.4, 3.4, -.55), z: key(t, 0, -2.5, 3.6, 0) - .3 * ss(4, 11, t), ly: key(t, 0, 1.2, 3.4, .05) }),
  talk: 3.2,
  act(P, t, S) {
    const again = S.t1 + 1.8, rd = (1 - ss(2.2, 3.0, t)) + key(t, again, 0, again + .6, 1, again + 2.8, 1, again + 3.5, 0), k = t * 1.3; P.hp = .30 * rd - .02; P.hy = -.16 * rd + .10; P.hr = -.04 + .05 * (1 - rd); P.gy = -.22 * rd; P.gx = -.10 * rd; P.by = -.16; P.squint += .06 + .12 * rd; P.breath = 1.1; P.bl += .10 * (1 - rd); P.br_ += .22 * ss(2.7, 3.2, t) * (1 - S.hard) * (1 - rd); P.sl += .10 * (1 - rd) * (1 - S.hard);
    const run = rd * (.5 + .5 * sin(k * 2)), pt = S.talking * ss(S.t0 + 3, S.t0 + 3.6, t); P.hand.L = { at: [1.02, -2.12 + .10 * rd, 1.45], f: [-.55, .25, .70], n: [-.2, -.95, .1], el: [1, -.8, -.2], p: ['grip', 'pinch', .4] }; P.hand.R = { at: [-1.02 + .16 * run, -2.14 + .10 * rd + .05 * run - .25 * pt, 1.45 + .2 * pt], f: [.55, .25 - .3 * pt, .70], n: [.2, -.95, .1], el: [-1, -.8, -.2], p: ['pinch', 'open', .12 * run + .2 * pt] };
  },
  motif: { wave: 'flute', bpm: 80, key: -2, notes: [[0, 12, 1], [1, 15, .5], [1.5, 12, .5], [2, 10], [2.5, 7, 1], [3.5, 10, .5], [4, 7, .5], [4.5, 3], [5, 0, 1.4]], drone: [-12, -5], drum: [0, 2, 4] }
};

// ITZCOATL: lean, hard, unblinking. Torches in lake mist; a canoe prow slides off and he leans in close.
WHO.aztec = {
  skin: { base: '#a5694a', lo: '#4f2a22', red: '#9c4634', lite: '#cb946c', lip: '#80463c', stub: 0 },
  face: { w: .79, top: .95, fw: .60, jw: .43, jy: -.76, jaw: .20, chin: .165, chinZ: .57, chinY: -1.0, cheek: .215, cheekX: .455, cheekY: -.15, fat: 0, brow: .118, browY: .175, eyeX: .300, eyeR: .146, sock: .180, nose: .34, bridge: .074, tip: .098, wing: .096, hook: .04, noseY: -.31, mouthY: -.64, mw: .262, lipU: .034, lipL: .044, lid: .25, lidLow: .30, tilt: .04, ear: 1.05, neck: .48, bags: .035, lines: [{ p: [[.18, -.33], [.31, -.47], [.35, -.68]], w: .024, d: .042 }, { p: [[.43, -.28], [.46, -.62]], w: .055, d: .040 }, { p: [[-.40, .42], [0, .39], [.40, .42]], w: .017, d: .018, one: 1 }, { p: [[.05, .14], [.07, .29]], w: .018, d: .030 }, { p: [[.52, .02], [.66, .08]], w: .012, d: .017 }, { p: [[.52, -.04], [.66, -.06]], w: .012, d: .017 }, { p: [[.27, -.74], [.31, -.90]], w: .022, d: .022 }, { p: [[.15, -.18], [.29, -.22], [.42, -.17]], w: .015, d: .016 }] },
  neckLines: .014, apple: 1, eye: { iris: '#23130c', lash: .014 }, brow: { c: '#3a2c27', w: .050, path: [[.085, .175], [.24, .255], [.42, .27], [.58, .19]] }, mouth: { curve: -.020 },
  hair(K, H) {
    // Straight hair cut at the jaw, grey coming in, tied tuft above
    shell(K, H, (x, y, z) => { const line = .50 - ss(.50, .72, abs(x)) * .55 - ss(.35, -.1, z) * 1.4, e = ss(line - .03, line + .04, y); return -.05 + e * (.15 + .02 * sin(Math.atan2(x, z) * 46)); }, { c: (u, v, x, y, z) => mix('#1b1413', '#a39a94', .55 * pow(vn(Math.atan2(x, z) * 14, 2), 2)), m: [.45, 0, 0, 0] });
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = 1.32 + i * .20; K.tube([[s * sin(a) * .86, .34, cos(a) * .90 - .08], [s * sin(a) * .98, -.3, cos(a) * 1.0 - .08], [s * sin(a) * 1.0, -.92 - .04 * (i % 2), cos(a) * 1.0 - .08]], v => .125 * (1 - .35 * v), { nu: 8, nv: 14, flat: .7, c: mix('#1b1413', '#8f8680', .7 * h1(i * 3 + s + 4)), m: (u, v) => [.45, 0, 0, .14 * v * v] }); }
    K.tube([[0, .85, -.25], [0, 1.15, -.32], [.04, 1.42, -.50], [.02, 1.45, -.78]], v => .15 * (1 - .4 * v) * (1 + .15 * sin(v * 30)), { c: (u, v) => v < .3 && v > .14 ? C('#c22a22') : mix('#1b1413', '#6d625d', abs(sin(u * 20))), m: (u, v) => [.4, 0, 0, .10 * v] });
    // Pointed turquoise diadem
    K.grid(300, 24, (u, v) => { const a = (u - .5) * 2 * PI, h = .15 + .62 * pow(max(0, cos(a)), 5); return [sin(a) * (.90 - v * .03), .40 + .10 * -cos(a) * .4 + v * h, cos(a) * .95 - .11 - v * h * .16 + .04]; }, { flip: 1, c: (u, v) => { const n = 60, k = floor(u * n), e = v < .10 || v > .90; return e ? C('#e0a22c') : ((u * n) % 1 < .10 || (v * 6) % 1 < .12) ? C('#0c4d50') : mix('#1fa7a0', '#6fd6c6', h1(k * 7 + floor(v * 6) * 13)); }, m: (u, v) => v < .10 || v > .90 ? GOLD : [.8, 0, .03, 0] });
    for (const s of [-1, 1]) { K.move(s * .90, -.24, .04, 0, s * .9, 0, .15).grid(28, 10, (u, v) => { const a = u * 2 * PI; return [sin(a) * v, cos(a) * v, .35 * (v < .6 ? 1 - v * .3 : .6 - (v - .6))]; }, { wrap: 1, flip: 1, c: (u, v) => v < .5 ? C('#1fa7a0') : C('#eab343'), m: (u, v) => v < .5 ? GEM : GOLD }).pop(); }
    const lp = surfZ(H.sdf, 0, -.79); K.ell(0, -.80, lp + .03, .042, .042, .06, { nu: 10, nv: 8, c: '#3fc4b4', m: GEM, j: 1 });
  },
  sw: 1.40, sy: -2.05, poses: { R: ['point', 'fist'], L: ['fist', 'flat'] },
  *body(r, st) {
    const P = scaleP(BARE, 1.0, 1.02), K = new Part(); yield; torsoSkin(K, r, P, { muscle: 1.15 }); yield; strand(K, P, -1.62, .50, .62, .085, 13, i => i % 2 ? '#2fae9f' : '#eab343', { off: .06, big: 1.9 }); yield; strand(K, P, -1.72, .85, .66, .060, 21, i => i % 3 ? '#c94a34' : '#efe6d2', { off: .06 }); yield;
    garment(K, P, { y0: -4.35, off: .06, c: '#efe3c8', fold: a => .05 * sin(a * 9) }); yield; r.mesh(K, 'chest'); yield;
    // Knotted turquoise cape
    const tile = (c, w, h) => { c.fillStyle = '#128a84'; c.fillRect(0, 0, w, h); c.strokeStyle = '#efe6d2'; c.lineWidth = w * .035; for (const q of [-1, 0, 1]) { c.beginPath(); c.moveTo(q * w, 0); c.lineTo((q + 1) * w, h); c.moveTo((q + 1) * w, 0); c.lineTo(q * w, h); c.stroke(); } c.fillStyle = '#c22a22'; for (const [x, y] of [[.5, 0], [0, .5], [1, .5], [.5, 1]]) { c.beginPath(); c.arc(x * w, y * h, w * .10, 0, 7); c.fill(); } c.fillStyle = '#eab343'; for (const [x, y] of [[.5, .5], [0, 0], [1, 0], [0, 1], [1, 1]]) { c.beginPath(); c.arc(x * w, y * h, w * .085, 0, 7); c.fill(); } }; yield;
    const cape = (Q, inner) => { const NU = 60, NV = 40, F = (u, v) => .5 + .5 * sin(u * 52 + v * 4); Q.grid(NU, NV, (u, v) => { const a = lerp(-.69, .69 + .24 * v, u) * PI * 1.02 * (1 - .0 * v) + PI * .98, y = -1.62 - v * 4.2, k = profAt(MAN, y - .02), f = .10 * F(u, v) * ss(0, .3, v); return [sin(a) * (k[1] * 1.02 + .16 + f + .35 * v * abs(sin(a))), y - .12 * abs(sin(a * 1)) + .10, cos(a) * (k[2] + .22 + f) + k[3]]; }, { flip: 1, m: (u, v) => [.15, 0, 0, .25 * v] }); Q.c = uvs(NU, NV, 9, 6, (u, v) => -.12 + .35 * F(u, v)); }; yield; weave(r, st, 'chest', tile, 1, 1, cape); yield;
    const N = new Part(); yield; N.ell(.62, -1.92, .72, .24, .20, .18, { c: (u, v) => mix('#17a39a', '#0c4d50', .5 + .5 * sin(u * 30)) }); yield; for (const x of [.50, .78]) N.tube([[.62, -1.98, .84], [x, -2.30, .98], [x + .02, -2.66, 1.0]], v => .10 + .05 * v, { flat: .4, up: [0, 0, 1], c: (u, v) => v > .8 ? C('#eab343') : C('#128a84'), m: (u, v) => [.1, 0, 0, .35 * v] }); yield; r.mesh(N, 'chest'); yield;
    for (const k of ['R', 'L']) { bareArm(r, k, r.armLen, { r: .34 }); let A = new Part(); limbTube(A, 1.44, t => .215 + .06 * (1 - t), 0, { over: -1.0, over2: 0, cap: 0, c: (u, v) => abs(v - .5) < .22 ? C('#1fa7a0') : C('#eab343'), m: (u, v) => abs(v - .5) < .22 ? GEM : GOLD }); r.mesh(A, 'lo' + k); A = new Part(); ring(A, .76, .335, .11, '#eab343', { tall: 1, gem: 5, gemC: '#1fa7a0' }); r.mesh(A, 'up' + k); }
  },
  light: { key: [-.72, .20, .66], keyC: '#ffbe7c', keyI: 1.75, sky: '#4f8fa0', skyI: .60, gnd: '#245a62', gndI: .55, rim: [.85, .4, -.4], rimC: '#8fe6e6', rimI: 2.2, fog: '#8fb0a8', fogA: .2 },
  *set(st) {
    st.paint(-44, (c, X, Y) => { rect(c, G2(c, 9, -4, '#123f55', '#2f7484', '#8fb8a6', '#f0c489'), -X, -40, 2 * X, 80); glow(c, '#ffdf9acc', 3.8, -1.2, 9); ridge(c, '#3f7580', X, -2.8, 3.0, 5, .20); ridge(c, '#5b8f8e', X, -3.0, 1.4, 9, .35);
      // City on the lake: broad stepped platforms and causeway, lit windows
      const plat = (x, y, w, n, a, b) => { for (let i = 0; i < n; i++) { const k = 1 - i * .20; const q = w * k / 2, Y = y + i * .85; poly(c, a, x - q, Y, x - q * .90, Y + .86, x + q * .90, Y + .86, x + q, Y); poly(c, b, x + q * .2, Y, x + q * .2, Y + .86, x + q * .90, Y + .86, x + q, Y); rect(c, 'rgba(240,220,170,.35)', x - q * .9, Y + .76, q * 1.8, .1); } poly(c, '#9fbfa6', x - w * .12, y, x - w * .07, y + n * .85, x + w * .05, y + n * .85, x + w * .10, y); const t = y + n * .85; rect(c, a, x - w * .16, t, w * .32, .8); rect(c, '#ffc46a', x - w * .05, t, w * .09, .5); rect(c, '#b8452c', x - w * .18, t + .8, w * .36, .28); }; plat(-4.3, -3.2, 6.6, 5, '#43767a', '#5f9690'); plat(4.6, -3.2, 7.4, 6, '#3b6d74', '#588d8b'); plat(-.6, -3.2, 3.2, 2, '#558a88', '#74a89c'); for (let i = -36; i < 37; i++) { const x = i * 1.35 + .4 * h1(i + 20), h = .3 + h1(i + 40) * .3; rect(c, h1(i + 9) > .5 ? '#6f9d92' : '#4f8483', x, -3.2, 1.0, h); if (h1(i + 60) > .4) rect(c, '#ffc46a', x + .3, -3.0, .16, .22); } rect(c, '#8fae98', -X, -3.4, 2 * X, .28);
      rect(c, G2(c, -3.4, -13, '#e8c492', '#5f9c98', '#1f6470', '#0f3d4b'), -X, -40, 2 * X, 36.6); for (let i = 0; i < 90; i++) { const y = -3.5 - pow(h1(i + 3), 1.4) * 9; rect(c, h1(i) > .5 ? 'rgba(255,214,150,.55)' : 'rgba(10,54,70,.4)', (h1(i * 7) * 2 - 1) * X, y, .3 + h1(i + 1) * 2.2, .06); } }, { seed: 17 }); yield;
    // Reed clumps and torches
    let K = new Part(); yield; const reeds = (K, x, y, z, n, s, sd) => { const r = rng(sd); for (let i = 0; i < n; i++) { const a = (r() - .5) * 1.6, l = (2 + r() * 2.4) * s, bx = x + (r() - .5) * 1.4 * s; K.grid(3, 9, (u, v) => { const w = .075 * s * (1 - v * .95); return [bx + a * l * .35 * v * v + (u - .5) * 2 * w, y + v * l * (1 - .1 * abs(a) * v), z + r2(i) * .5 + .04 * (1 - abs(u - .5) * 2)]; }, { flip: 1, c: (u, v) => mix('#1f5a4a', i % 3 ? '#6fae62' : '#a8bf62', v), m: (u, v) => [.15, .4, 0, .35 * v * v] }); } }, r2 = i => h1(i * 3.3) - .5; yield; reeds(K, -3.0, -5.6, -2.5, 14, .95, 5); yield; reeds(K, 3.3, -5.8, -2.0, 14, 1.0, 9); yield; st.add(K, { wind: { value: .10 } }); yield;
    K = new Part(); yield; const tor = [[-1.95, .25, -4.2], [2.15, .75, -6.0]]; yield; for (const [x, y, z] of tor) { K.tube([[x, -8, z], [x, y - .1, z]], .075, { c: '#5a3620', m: WOOD }); K.lathe([[y - .2, .10, .10, z, x], [y + .05, .20, .20, z, x], [y + .12, .17, .17, z, x]], { nu: 12, nv: 6, c: '#8a5a30' }); } st.add(K); yield; const fl = tor.map(([x, y, z], i) => { const F = new Part(); F.lathe([[0, .10, .10], [.18, .20, .20], [.45, .14, .14], [.85, .01, .01]], { nu: 12, nv: 14, c: (u, v) => mix('#fff0a8', '#ff7a1c', v), m: (u, v) => [0, 0, 2.4, .5 * v] }); const m = st.add(F, { cast: false, wind: { value: .5 } }); m.position.set(x, y + .1, z); const g = new T3.PlaneGeometry(5, 5), tx = st.tex(128, 128, c => { const q = c.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,190,96,.75)'); q.addColorStop(.4, 'rgba(255,150,60,.25)'); q.addColorStop(1, 'rgba(255,140,50,0)'); c.fillStyle = q; c.fillRect(0, 0, 128, 128); }), mm = new T3.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, blending: T3.AdditiveBlending }), h = new T3.Mesh(g, mm); h.position.set(x, y + .4, z - .1); st.scene.add(h); h.updateMatrix(); st.trash.push(g, mm, tx); return [m, h]; }); yield;
    // Canoe prow that crosses the lens
    K = new Part(); yield; K.grid(26, 30, (u, v) => { const a = (u - .5) * PI, w = .95 * pow(1 - v, .45) + .02, y = pow(v, 2.4) * 2.6; return [sin(a) * w, y - cos(a) * w * .95, v * 5.4 - 5.4]; }, { c: (u, v) => { const e = abs(u - .5) * 2; return e > .90 ? C('#eab343') : e > .66 && e < .80 ? (sin(v * 70) > 0 ? C('#17a39a') : C('#efe6d2')) : mix('#6b3f24', '#94602f', vn(u * 30, v * 6)); }, m: WOOD }); yield; K.tube([[0, 2.5, -.05], [0, 3.0, .12], [0, 3.25, -.15], [0, 3.0, -.35]], .16, { c: '#eab343', m: GOLD }); yield; const bo = st.add(K), front = new Part(); yield; reeds(front, 0, -4, 0, 20, 1.5, 31); yield; const fr = st.add(front, { wind: { value: .12 } }); yield; const mist = [-4, -9].map((z, i) => st.paint(z, (c, X) => { clouds(c, X, -4.4, -3.0, 9, 51 + i, 'rgba(232,240,224,.20)', 'rgba(150,196,190,.14)', 1.9); }, { alpha: 1, front: 1, brush: 0, res: .4 })); yield; mist.forEach(m => m.renderOrder = 20); yield; const d = dust(st, 50, { c: '#ffc070', a: .8, size: .04, v: [.15, .35] });
    return t => { const e = pow(ss(.1, 2.5, t), 1.15); bo.position.set(-2.0 + 7.5 * e, -1.9 + .07 * sin(t * 1.7), 6.6); bo.rotation.set(.05 * sin(t * 1.4), 1.15, .04 * sin(t * 1.3)); bo.visible = t < 2.7; fr.position.set(.7 - 5.2 * e, -1.0 - e, 7.4); fr.visible = t < 2.5; fl.forEach(([m, h], i) => { const f = 1 + .18 * sin(t * 13 + i * 3) + .12 * sin(t * 21 + i); m.scale.set(1, f, 1); h.scale.setScalar(.85 + .16 * f); }); mist.forEach((m, i) => m.position.x = .5 * sin(t * .13 + i * 2)); d(t); };
  },
  cam: t => ({ x: key(t, 0, -.8, 3.2, 0), y: key(t, 0, -1.0, 3.0, .10), z: key(t, 0, 0, 2.6, .2, 6.5, 2.2, 12, 2.6), ly: key(t, 0, -.4, 3, .16, 7, .22) }),
  talk: 2.9,
  act(P, t, S) {
    const turn = ss(1.4, 2.2, t), lean = ss(3.4, 6.2, t); P.by = key(t, 1.2, .62, 2.5, .16); P.hy = key(t, .9, .50, 1.9, -.16); P.hp = key(t, 1.2, .06, 2.4, .10); P.hr = -.04 * turn; P.bp = .05 + .09 * lean; P.gx = key(t, 1.0, .1, 1.3, -.3, 2.1, 0); P.gy = .05 * turn; P.frown += .42; P.squint += .12; P.sl -= .10; P.sr -= .10; P.blink = 0; P.breath = 1.3; P.br_ += .10 * S.talking; P.bl -= .08;
    const beat = S.talking * pow(max(0, sin((t - S.t0) * 3.3)), 2), wag = S.talking * ss(S.t1 - 1.8, S.t1 - 1.3, t) * (1 - ss(S.t1 - .3, S.t1 + .3, t)); P.hand.L = { at: [.98, -2.72, 1.38], f: [-.75, .35, .45], n: [-.1, .75, -.6], el: [1, -.7, -.2], p: ['flat'] }; P.hand.R = { at: key(max(beat * .6, 0), 0, [-.62, -2.25 + .3 * wag, 1.65 + .3 * wag], 1, [-.45, -2.50, 1.62]), f: [lerp(.70, .25, wag), lerp(-.05, .95, wag), .55], n: [lerp(.1, .4, wag), -.8 * (1 - wag) + .1, lerp(-.5, .9, wag) - .1], el: [-1, -.6, -.2], p: ['point'] };
  },
  motif: { wave: 'flute', bpm: 100, key: -5, notes: [[0, 0, .5], [.75, 0, .4], [1, 3, .8], [2, 5, .5], [2.5, 3, .5], [3, 0, 1], [4, 7, .6], [4.75, 5, .4], [5, 0, 1.2]], drone: [-12], drum: [0, .25, .75, 1, 2, 2.25, 2.75, 3, 4, 4.25, 4.75, 5] }
};

// MEHMED II: young, bookish, restless. A drawing of your walls drops away; he is walking dividers across the next sheet by lamplight.
WHO.ottoman = {
  skin: { base: '#d6a57e', lo: '#824834', red: '#c65f4a', lite: '#f0cba4', lip: '#b05f52', stub: 0 },
  face: { w: .775, top: 1.0, fw: .555, jw: .37, jy: -.78, jaw: .18, chin: .145, chinZ: .56, chinY: -1.02, cheek: .185, cheekX: .435, cheekY: -.12, fat: .09, brow: .085, browY: .195, eyeX: .292, eyeR: .162, sock: .165, nose: .38, bridge: .058, tip: .078, wing: .070, hook: .060, noseY: -.31, mouthY: -.62, mw: .215, lipU: .046, lipL: .062, lid: .34, lidLow: .32, tilt: .03, ear: .95, neck: .46, lines: [{ p: [[.19, -.33], [.28, -.44]], w: .020, d: .012 }] },
  eye: { iris: '#4d3a1e', lash: .020 }, brow: { c: '#4a2a1a', w: .040, path: [[.075, .22], [.22, .305], [.40, .30], [.57, .20]] }, mouth: { curve: .004 },
  hair(K, H) {
    // Thin beard trimmed to the jaw, light moustache
    shell(K, H, (x, y, z) => { const ax = abs(x), m = hypot(x / .27, (y + .62) / .14), e = ss(-.50, -.66, y + ss(.38, .6, ax) * -.55 - ax * .10) * ss(-.02, .2, z) * ss(.85, 1.2, m), mo = exp(-((y + .485 + ax * .36) ** 2 / .0016)) * ss(.30, .22, ax) * ss(.4, .6, z) * ss(.0, .03, ax); return max(-.03 + .085 * e + (e > .3 ? .07 * exp(-(x * x / .03 + (y + 1.05) ** 2 / .03)) : 0), -.03 + .058 * mo) + .012 * sin(Math.atan2(x, z) * 60) * max(e, mo); }, { c: (u, v, x, y, z) => mix('#3a2014', '#74432a', .5 + .5 * sin(Math.atan2(x, z) * 60)), m: [.25, 0, 0, 0], j: (u, v, x, y, z) => ss(-.60, -.68, y) * ss(-.15, .30, z) });
    // Great white turban over a ribbed crimson cap
    K.lathe([[.40, .80, .88, -.10], [.9, .74, .80, -.14], [1.45, .62, .66, -.20], [1.78, .50, .52, -.24], [1.92, .30, .30, -.25], [1.95, 0, 0, -.25]], { nu: 72, nv: 40, fold: a => .035 * abs(sin(a * 9)), c: (u, v) => mix('#a3213a', '#5e1022', pow(1 - abs(sin(u * 2 * PI * 9)), 2)), m: SILK });
    for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, y = .54 + i * .086, R = [.98, 1.09, 1.16, 1.19, 1.18, 1.13, 1.05, .95, .84][i]; K.tube(Array.from({ length: 13 }, (_, k) => { const a = k / 12 * 2 * PI + PI; return [sin(a) * R * .95, y + s * .13 * sin(a) * (1 - i * .04) + .05 * -cos(a), cos(a) * R - .15]; }), v => .155 + .02 * sin(v * 20 + i), { nv: 60, nu: 12, cap: 0, lump: (u, v) => .09 * sin(u * 25 + v * 9), c: (u, v) => mix('#ddd4c2', '#a89a8a', .5 + .5 * sin(u * 25 + v * 9)), m: [.05, 0, .03, 0] }); }
    K.move(.30, .92, 1.0, -.1, .28, -.12).grid(10, 16, (u, v) => { const w = .11 * pow(sin(clamp(v * .92 + .06) * PI), .6); return [(u - .5) * 2 * w, v * .95, .10 * sin(v * 2.4) - .02]; }, { flip: 1, c: (u, v) => abs(u - .5) < .08 ? C('#e8d9b0') : mix('#2a2622', '#6d5a4a', v), m: (u, v) => [.3, 0, 0, .10 * v] }).ell(0, .02, .06, .11, .13, .06, { c: '#c22a3a', m: GEM }).pop(); K.move(.30, .92, 1.0, -.1, .28, -.12); K.ell(0, .02, .03, .15, .17, .05, { c: '#eab343', m: GOLD }); K.pop();
  },
  sw: 1.36, sy: -2.08, poses: { R: ['pinch', 'open'], L: ['flat', 'rest'] },
  *body(r, st) {
    const P = scaleP(MAN, .92, 1.04), tile = (c, w, h) => { c.fillStyle = '#8f2742'; c.fillRect(0, 0, w, h); for (const [x, y] of [[.5, .30], [0, .80], [1, .80]]) { c.save(); c.translate(x * w, y * h); c.scale(w / 256, h / 256); c.fillStyle = '#d9a03a'; c.beginPath(); c.moveTo(0, 46); c.bezierCurveTo(-62, 36, -46, -28, -30, -58); c.quadraticCurveTo(-14, -40, -10, -22); c.quadraticCurveTo(-4, -50, 0, -66); c.quadraticCurveTo(4, -50, 10, -22); c.quadraticCurveTo(14, -40, 30, -58); c.bezierCurveTo(46, -28, 62, 36, 0, 46); c.fill(); c.fillStyle = '#2f6f86'; c.beginPath(); c.ellipse(0, 4, 13, 24, 0, 0, 7); c.fill(); c.strokeStyle = '#d9a03a'; c.lineWidth = 8; c.beginPath(); c.moveTo(0, 46); c.quadraticCurveTo(16, 80, 0, 112); c.stroke(); c.restore(); } }; yield;
    weave(r, st, 'chest', tile, 1, 1, Q => { garment(Q, P, { off: .10, nu: 90, m: SILK, fold: (a, y) => .04 * sin(a * 7 + y * .7) * ss(-1.9, -3, y) }); Q.c = uvs(90, 40, 8, 4.2, u => .14 * sin(u * 44) - .05); }, { w: 256, h: 256 }); yield; const K = new Part(); yield; K.lathe([[-1.34, .50, .50, -.18], [-1.50, .58, .56, -.19], [-1.66, .72, .62, -.19]], { nu: 40, nv: 8, c: '#2f6f86', m: SILK }); yield;
    const fur = (path, w) => K.tube(path.map(q => onBody(P, q[0], q[1], .18)), v => w(v) * (1 + .10 * sin(v * 60) * sin(v * 27)), { nu: 14, nv: 70, flat: .6, up: [0, 0, 1], lump: (u, v) => .26 * vn(u * 9, v * 70), c: (u, v) => mix('#3a2117', '#8f5c34', vn(u * 9, v * 80)), m: [.05, 0, 0, 0] }); yield; for (const s of [-1, 1]) fur([[s * 3.0, -1.62], [s * 1.7, -1.50], [s * .85, -1.62], [s * .46, -2.1], [s * .34, -3.0], [s * .34, -5.0]], v => .20 + .06 * v); yield; for (let i = 0; i < 7; i++) { const q = onBody(P, 0, -1.9 - i * .30, .15); K.ell(q[0], q[1], q[2], .055, .055, .05, { nu: 8, nv: 6, c: '#eab343', m: GOLD }); K.tube([[-.24, q[1], q[2] - .03], [.24, q[1], q[2] - .03]], .025, { nu: 6, c: '#d9a03a', m: GOLD }); } r.mesh(K, 'chest'); yield;
    for (const k of ['R', 'L']) { let A = new Part(); limbTube(A, r.armLen[0], .46, .44, { over: .22, c: '#8f2742', m: SILK, fold: (a, t) => .05 * sin(a * 5 + t * 6) }); r.mesh(A, 'up' + k); A = new Part(); limbTube(A, .55, .45, .48, { over: .25, over2: 0, cap: 0, c: (u, v) => v > .75 ? C('#6a4326') : C('#8f2742'), m: SILK }); limbTube(A, 1.46, .34, .225, { over: .1, over2: 0, c: (u, v) => abs(sin(v * 30)) > .95 ? C('#d9a03a') : C('#2f6f86'), m: SILK, fold: (a, t) => .03 * sin(t * 40) }); limbTube(A, r.armLen[1], .22, .150, { over2: .1, c: this.skin.base, m: SKIN }); r.mesh(A, 'lo' + k); }
    const D = q => { const K = new Part(); K.tube([[0, 0, 0], [0, -.40, 0], [0, -1.05, 0]], v => .038 * (1 - .75 * v), { nu: 8, nv: 14, c: (u, v) => v < .35 ? C('#eab343') : C('#c9d2d4'), m: [1.7, 0, 0, 0] }); if (q) K.ell(0, .03, 0, .075, .075, .06, { c: '#eab343', m: GOLD }); return st.mesh(K, {}); }; yield; this.div = new T3.Group(); yield; this.legs = [D(1), D(0)]; yield; this.div.add(...this.legs); yield; r.bones.chest.add(this.div);
  },
  light: { key: [-.50, .06, .86], keyC: '#ffc27c', keyI: 1.85, sky: '#5c6fa8', skyI: .60, gnd: '#a8583a', gndI: .62, rim: [.9, .35, -.35], rimC: '#8fb4ff', rimI: 2.4, fog: '#3a3560', fogA: .2 },
  *set(st) {
    st.paint(-34, (c, X, Y) => { rect(c, G2(c, 9, -9, '#241c33', '#46304a', '#5f3a3c', '#38222c'), -X, -40, 2 * X, 80);
      // Pointed window on the night strait, tiled wall, shelves of books and rolled plans
      const wx = -2.9; const win = k => { c.beginPath(); c.moveTo(wx - 2.0 * k, -5); c.lineTo(wx - 2.0 * k, 2.2); c.quadraticCurveTo(wx - 1.9 * k, 4.4, wx, 5.6 * (k > 1 ? 1.06 : 1)); c.quadraticCurveTo(wx + 1.9 * k, 4.4, wx + 2.0 * k, 2.2); c.lineTo(wx + 2.0 * k, -5); c.closePath(); }; win(1.2); c.fillStyle = '#c98f3a'; c.fill(); win(1.1); c.fillStyle = '#1f6f8a'; c.fill(); c.save(); win(1); c.clip(); rect(c, G2(c, 6, -5, '#16305f', '#2f5f95', '#7fa5bf', '#4f7f9f'), wx - 3, -6, 6, 13); disc(c, '#f8efcf', wx + .7, 3.2, .52); glow(c, '#f8efcf88', wx + .7, 3.2, 2.6); for (let i = 0; i < 24; i++) disc(c, '#e8eeff', wx - 2 + h1(i) * 4, 1 + h1(i + 9) * 4.5, .035); for (let i = 0; i < 6; i++) { rect(c, '#1c2c4c', wx - 2.2 + i * .85, -2.3, .5, 1.5 + (i % 2) * .5); rect(c, '#1c2c4c', wx - 2.3, -2.4, 5, .9); } rect(c, '#24507c', wx - 3, -5, 6, 2.7); for (let i = 0; i < 9; i++) rect(c, 'rgba(248,239,207,.6)', wx + .3 + (h1(i) - .5) * 1.0, -2.6 - i * .22, .3 + h1(i + 3) * .5, .05); c.restore();
      for (let i = 0; i < 52; i++) for (let j = 0; j < 4; j++) { const x = .2 + i * 1.0, y = -5 + j; rect(c, (i + j) % 2 ? '#1f6f8a' : '#d8cfb8', x, y, .96, .96); c.save(); c.translate(x + .48, y + .48); c.rotate(PI / 4); rect(c, (i + j) % 2 ? '#d8cfb8' : '#8f2742', -.2, -.2, .4, .4); c.restore(); } rect(c, '#c98f3a', .1, -1.05, 2 * X, .18); for (let s = 0; s < 3; s++) { const y = .1 + s * 2.3; rect(c, '#1c1220', .4, y, 2 * X, 1.9); let x = .5, n = 0; const r = rng(7 + s * 3); while (x < X && n++ < 200) { const w = .22 + r() * .3; if (r() < .25) { for (let q = 0; q < 5; q++) { disc(c, '#cdb486', x + .3 + (q % 3) * .46, y + .24 + floor(q / 3) * .42, .22); disc(c, '#7a5a38', x + .3 + (q % 3) * .46, y + .24 + floor(q / 3) * .42, .09); } x += 1.6; } else { const h = 1.1 + r() * .55; rect(c, ['#8f2742', '#2f6f86', '#a8742f', '#4f6a3f', '#6a3f5a'][floor(r() * 5)], x, y, w, h); rect(c, '#d9a03a', x, y + h * .72, w, .07); x += w + .03; } } rect(c, '#8a5a32', .3, y - .16, 2 * X, .18); } glow(c, '#ffb45a88', 6, -2, 8); }, { seed: 19 }); yield;
    const plan = (n) => st.tex(768, 1024, (c, w, h) => { c.fillStyle = '#e8d3a4'; c.fillRect(0, 0, w, h); c.strokeStyle = '#7a3a2a'; c.fillStyle = '#7a3a2a'; c.lineWidth = 5; if (n) { c.fillStyle = 'rgba(47,111,134,.45)'; c.fillRect(0, h * .72, w, h * .28); c.fillStyle = '#c89a66'; for (let q = 0; q < 3; q++) { const y = h * (.70 - q * .15), H = 120 + q * 34; c.fillStyle = ['#c89a66', '#b98656', '#a87446'][q]; c.fillRect(0, y - H * .6, w, H * .6); c.strokeRect(-9, y - H * .6, w + 18, H * .6); for (let i = 0; i < 26; i++) { c.fillRect(i * 32, y - H * .6 - 18, 18, 20); c.strokeRect(i * 32, y - H * .6 - 18, 18, 20); } for (let i = 0; i < 5; i++) { const x = 40 + i * 165 + q * 50; c.fillRect(x, y - H, 74, H); c.strokeRect(x, y - H, 74, H); for (let k = 0; k < 3; k++) { c.fillRect(x + k * 28, y - H - 18, 17, 20); c.strokeRect(x + k * 28, y - H - 18, 17, 20); } c.fillStyle = '#5a2a22'; c.fillRect(x + 30, y - H * .72, 14, 34); c.fillStyle = ['#c89a66', '#b98656', '#a87446'][q]; } } c.strokeStyle = '#a3213a'; c.lineWidth = 7; c.setLineDash([24, 16]); c.beginPath(); c.moveTo(90, h - 40); c.quadraticCurveTo(200, 340, 470, 470); c.stroke(); c.setLineDash([]); c.beginPath(); c.arc(480, 480, 34, 0, 7); c.stroke(); } else { c.fillStyle = 'rgba(47,111,134,.55)'; c.beginPath(); c.moveTo(0, 300); c.bezierCurveTo(240, 420, 330, 260, 480, 480); c.bezierCurveTo(560, 620, 700, 560, 768, 700); c.lineTo(768, 1024); c.lineTo(0, 1024); c.fill(); c.stroke(); for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(384, 512); c.lineTo(384 + cos(i * PI / 4) * 900, 512 + sin(i * PI / 4) * 900); c.lineWidth = 2; c.stroke(); } } c.fillStyle = '#7a3a2a'; for (let i = 0; i < 6; i++) c.fillRect(60, 40 + i * 14, 130 + h1(i) * 120, 5); strokes(c, w, h, .7, 5, 0, .5); }); yield;
    const mk = (n, w, h) => { const K = new Part(); K.grid(20, 30, (u, v) => { const curl = v > .86 ? (v - .86) / .14 : 0; return [(u - .5) * w, -v * h + curl * .3, .10 * sin(u * 7 + v * 3) + .55 * curl * curl]; }, { c: (u, v) => [u, 1 - v, 0], m: (u, v) => [.05, .2, 0, .5 * v] }); return st.add(K, { tex: plan(n) }); }, big = mk(1, 5.4, 8.6), ds = mk(0, 6.2, 5.0); yield; ds.position.set(0, -3.35, .3); yield; ds.rotation.x = -PI / 2 + .30; yield; ds.scale.y = 1; yield;
    let K = new Part(); yield; K.box(0, -4.0, 3.0, 4.2, .2, 3.2, { r: .06, c: '#5f3420', m: WOOD }); yield; st.add(K); yield;
    // Brass lamp
    K = new Part(); yield; K.lathe([[-3.6, .42, .42], [-3.5, .30, .30], [-3.2, .09, .09], [-2.75, .08, .08], [-2.68, .16, .16], [-2.55, .33, .33], [-2.38, .34, .34], [-2.28, .16, .16], [-2.24, 0, 0]], { nu: 26, nv: 40, c: '#d9a03a', m: GOLD }); yield; K.tube([[.25, -2.5, 0], [.45, -2.42, 0], [.58, -2.28, 0]], .085, { c: '#d9a03a', m: GOLD }); yield; const lamp = st.add(K); yield; lamp.position.set(-1.72, 0, 2.2); yield; K = new Part(); yield; K.lathe([[0, .04, .04], [.09, .075, .075], [.24, .045, .045], [.42, .004, .004]], { nu: 10, nv: 12, c: (u, v) => mix('#fff2b0', '#ff8a2a', v), m: (u, v) => [0, 0, 2.6, .35 * v] }); yield; const fl = st.add(K, { cast: false }); yield; fl.position.set(-1.14, -2.24, 2.2); yield; const g = new T3.PlaneGeometry(4, 4), tx = st.tex(128, 128, c => { const q = c.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,196,110,.65)'); q.addColorStop(.35, 'rgba(255,160,70,.20)'); q.addColorStop(1, 'rgba(255,140,50,0)'); c.fillStyle = q; c.fillRect(0, 0, 128, 128); }), mm = new T3.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, blending: T3.AdditiveBlending }), halo = new T3.Mesh(g, mm); yield; halo.position.set(-1.14, -2.1, 2.3); yield; st.scene.add(halo); yield; st.trash.push(g, mm); yield; const d = dust(st, 40, { c: '#ffcf8a', a: .45, v: [.05, .10], size: .045 }), me = this;
    return (t, P, r) => { const e = pow(ss(.35, 2.1, t), 1.6); big.position.set(.1, 4.0 - 9.5 * e, 5.6); big.rotation.set(-.5 * e, .10 * sin(t * 1.3), .05 * sin(t) + .25 * e); big.visible = t < 2.4; const f = 1 + .10 * sin(t * 11) + .07 * sin(t * 17.3); fl.scale.set(1, f, 1); halo.scale.setScalar(.9 + .14 * f); st.u.uKey.value.setRGB(me.k0.r * (.93 + .07 * f), me.k0.g * (.93 + .07 * f), me.k0.b * (.93 + .07 * f)); d(t);
      const h = r.bones.handR; me.div.position.copy(V(.06, .80, .34).applyQuaternion(h.quaternion).add(h.position)); me.div.rotation.set(P.dz, P.tw, P.dr); me.legs[0].rotation.z = P.sp; me.legs[1].rotation.z = -P.sp; };
  },
  cam: t => ({ x: key(t, 0, 1.3, 3.4, 0), y: key(t, 0, 1.4, 3.2, .25), z: key(t, 0, 2.2, 3.2, .2) - .4 * ss(4, 11, t), ly: key(t, 0, -.7, 3, .08) }),
  talk: 3.0,
  act(P, t, S) {
    const again = S.t1 + 1.6, wk = (1 - ss(1.9, 2.6, t)) + key(t, again, 0, again + .6, 1, again + 2.9, 1, again + 3.6, 0), up = 1 - wk, w = t * 2.4, q = sin(w); P.by = .14; P.hp = .34 * wk - .02; P.hy = lerp(-.16, key(t, 2.4, -.18, 3.2, .05), up); P.hr = .07 * up * ss(2.6, 3.3, t); P.gy = -.24 * wk; P.gx = -.12 * wk; P.wide += .15 * up; P.br_ += .42 * ss(2.4, 2.9, t) * up * (1 - S.hard); P.bl += .16 * up * (1 - S.hard); P.sl += .12 * up * (1 - S.hard); P.sr += .26 * up * ss(2.7, 3.2, t) * (1 - S.hard); P.breath = 1; if (t > 1.95 && t < 2.1) P.blink = 1;
    // Dividers step along the chart, then twirl while he thinks
    const step = .5 + .5 * sin(w * .5), tl = up * (1 - S.talking * .5); P.sp = .16 + .10 * abs(q) * wk + .05 * up; P.dz = 0; P.tw = wk * w * .0 + up * (t * 2.2 % (2 * PI)) * (S.talking > .2 ? 0 : 1); P.dr = .22 * q * wk - .25 * up;
    P.hand.R = { at: [lerp(-1.0, -.72 + .5 * step, wk), lerp(-2.30, -2.12 + .05 * abs(q), wk) + .10 * S.talking * wob(t * 1.4, 4), lerp(1.55, 1.95, wk)], f: [lerp(.42, .30, wk), lerp(.55, -.25, wk), .62], n: [lerp(.55, .3, wk), lerp(-.1, -.85, wk), -.35], el: [-1, -.7, -.2], p: ['pinch', 'open', .25 * S.talking * up] }; P.hand.L = { at: [1.15, -2.92, 1.75], f: [-.55, -.22, .75], n: [0, -1, -.15], el: [1, -.4, -.2], p: ['flat'] };
  },
  motif: { wave: 'pluck', bpm: 118, key: -5, notes: [[0, 7], [.5, 8], [.75, 7], [1, 5], [1.5, 4], [2, 1], [2.5, 4], [3, 5], [3.5, 7, 1], [4, 8], [4.25, 7], [4.5, 4], [5, 0]], drone: [-12, -5], drum: [0, .75, 1.5, 2, 3, 3.75, 4.5, 5] }
};

// DENG SUI: exact, tired, kind when it is useful. Gauze screens slide apart; she finishes the character, sets the brush down, and gives you her whole attention.
WHO.han = {
  skin: { base: '#e4b996', lo: '#95604a', red: '#d4806c', lite: '#f6dcc0', lip: '#b8433f', stub: 0 },
  face: { w: .765, top: .98, fw: .585, jw: .36, jy: -.75, jaw: .17, chin: .13, chinZ: .55, chinY: -.97, cheek: .200, cheekX: .430, cheekY: -.17, fat: .13, brow: .050, browY: .20, browZ: .67, eyeX: .300, eyeR: .152, sock: .125, nose: .225, bridge: .046, tip: .080, wing: .068, noseY: -.245, mouthY: -.57, mw: .195, lipU: .042, lipL: .054, lid: .27, lidLow: .27, tilt: .11, ear: .88, neck: .375, bags: .018, lines: [{ p: [[.18, -.29], [.28, -.40]], w: .020, d: .008 }] },
  eye: { iris: '#2a180f', lash: .024 }, brow: { c: '#2a1f1c', w: .026, path: [[.10, .27], [.26, .325], [.42, .315], [.57, .235]] }, mouth: { curve: .004 },
  hair(K, H) {
    shell(K, H, (x, y, z) => { const line = .58 - ss(.12, .70, abs(x)) * .58 - ss(.35, -.2, z) * 1.0, e = ss(line - .03, line + .05, y), part = exp(-x * x / .0010) * ss(-.2, .4, z); return -.05 + e * (.125 + .010 * sin(x * 50 + z * 24) - .05 * part); }, { c: (u, v, x, y, z) => mix('#120d0e', '#41343a', .35 * abs(sin(x * 25 + z * 12)) + .4 * exp(-((abs(x) - .42) ** 2 + (y - .75) ** 2) / .02)), m: [.7, 0, 0, 0] });
    // High folded loops and one plain jade pin
    for (const s of [-1, 1]) K.tube([[s * .08, .98, -.30], [s * .30, 1.35, -.30], [s * .28, 1.72, -.36], [s * .04, 1.70, -.40], [s * .02, 1.30, -.38]], v => .185 * (1 - .15 * v), { nv: 36, nu: 14, flat: .75, up: [0, 0, 1], cap: .08, c: (u, v) => mix('#120d0e', '#41343a', .5 + .5 * sin(u * 38)), m: [.7, 0, 0, 0] }); K.ell(0, 1.06, -.32, .36, .20, .32, { c: '#1a1314', m: [.7, 0, 0, 0] }); K.tube([[-.85, 1.10, -.22], [0, 1.16, -.18], [.85, 1.24, -.22]], .034, { c: '#8fc4a4', m: GEM }); K.ell(.90, 1.245, -.22, .09, .09, .07, { c: '#b9e0c4', m: GEM }); K.ell(-.88, 1.095, -.22, .05, .05, .05, { c: '#b9e0c4', m: GEM });
    for (let i = 0; i < 4; i++) K.ell(.92 + .01 * i, 1.12 - i * .085, -.22, .024, .030, .024, { nu: 7, nv: 6, c: i % 2 ? '#e88fa8' : '#f2e8d8', m: [.8, 0, .05, .15 + .12 * i] }); K.tube([[-.35, -.35, -.80], [-.30, -1.2, -.82], [-.22, -2.4, -.95]], v => .24 * (1 - .4 * v), { c: '#171112', m: (u, v) => [.6, 0, 0, .15 * v] });
    for (const s of [-1, 1]) K.ell(s * .80, -.27, .02, .045, .060, .045, { nu: 9, nv: 7, c: '#b9e0c4', m: GEM });
  },
  sw: 1.16, sy: -2.05, armLen: [1.6, 1.5], handOpt: { big: 1 }, poses: { R: ['brush', 'flat'], L: ['flat', 'rest'] },
  *body(r, st) {
    const P = scaleP(WOMAN, 1.02, 1.0), blk = '#2a2126', tile = (c, w, h) => { c.fillStyle = blk; c.fillRect(0, 0, w, h); c.strokeStyle = '#7a2f3a'; c.lineWidth = w * .035; for (const [x, y] of [[.5, .25], [0, .75], [1, .75]]) { for (const s of [.36, .20]) { c.save(); c.translate(x * w, y * h); c.beginPath(); c.moveTo(0, -s * h * .6); c.lineTo(s * w * 1.1, 0); c.lineTo(0, s * h * .6); c.lineTo(-s * w * 1.1, 0); c.closePath(); c.stroke(); c.restore(); } } }; yield;
    weave(r, st, 'chest', tile, 1, 1, Q => { garment(Q, P, { off: .11, nu: 90, m: SILK, fold: (a, y) => .03 * sin(a * 9 + y) * ss(-1.8, -3, y) }); Q.c = uvs(90, 40, 12, 7, u => .12 * sin(u * 56)); }); yield; const K = new Part(); yield; // crossed collars: pink, white, black, red
    const col = (s, off, wd, c, y1) => drape(K, P, [[s * 2.9, -1.62], [s * 1.5, -1.46], [s * .62, -1.62], [s * .05, -2.15], [-s * .55, -2.70], [-s * 1.25, y1]], wd, { folds: 1, amp: .0, off, nu: 10, nv: 50, c: (u) => u > .5 - s * .0 && abs(u - .5) > .42 ? shade(c, .6) : C(c), m: SILK }); yield; col(-1, .12, .62, '#f2e6da', -3.2); yield; col(-1, .15, .44, '#d9788f', -3.2); yield; col(1, .17, .62, '#f2e6da', -3.2); yield; col(1, .20, .44, '#d9788f', -3.2); yield; col(1, .22, .16, '#8a2733', -3.2); yield;
    K.lathe([[-3.28, 1.28, 1.02], [-3.36, 1.36, 1.10], [-3.95, 1.26, 1.02], [-4.05, 1.18, .94]], { nu: 48, nv: 14, c: (u, v) => abs(v - .5) < .1 ? C('#eab343') : C('#8a2733'), m: SILK }); yield; r.mesh(K, 'chest'); yield;
    for (const k of ['R', 'L']) { let A = new Part(); limbTube(A, r.armLen[0], .38, .46, { over: .22, c: blk, m: SILK, fold: (a, t) => .05 * sin(a * 6 + t * 4) }); r.mesh(A, 'up' + k); A = new Part(); limbTube(A, 1.22, t => .42 + .10 * t, 0, { cap: 0, nu: 48, nv: 26, over: .32, m: (u, v) => [.45, 0, 0, .16 * v], c: (u, v) => v > .90 ? C('#8a2733') : v > .78 ? C('#d9788f') : C(blk), fold: (a, t) => .05 * sin(a * 9) * t, droop: (t, a) => sin(a) > 0 ? 1.0 * t * t * sin(a) : 0 }); limbTube(A, 1.20, t => .32 + .08 * t, 0, { cap: 0, over: 0, c: '#f2e6da', droop: (t, a) => sin(a) > 0 ? .6 * t * t * sin(a) : 0 }); limbTube(A, r.armLen[1], .23, .140, { over2: .1, c: this.skin.base, m: SKIN }); r.mesh(A, 'lo' + k); }
    const B = new Part(); yield; B.tube([[0, -.72, 0], [0, .1, 0], [0, 1.05, 0]], .040, { c: (u, v) => v > .93 ? C('#8a2733') : mix('#b98a52', '#7d5a30', abs(sin(v * 22)) > .96 ? 1 : 0), m: WOOD }); yield; B.lathe([[-1.06, .004, .004], [-.98, .035, .035], [-.84, .066, .066], [-.72, .045, .045]].reverse(), { flip: 1, nu: 12, nv: 12, c: (u, v) => v > .35 ? C('#17110f') : C('#8f7a62') }); yield; this.br = st.mesh(B, {}); yield; r.bones.chest.add(this.br);
  },
  light: { key: [.62, .55, .62], keyC: '#fff0e0', keyI: 1.55, sky: '#c4b4d0', skyI: .66, gnd: '#b87f76', gndI: .48, rim: [-.8, .5, -.5], rimC: '#ffd9c4', rimI: 1.6, fog: '#e8c9c4', fogA: .2 },
  *set(st) {
    st.paint(-34, (c, X, Y) => { rect(c, G2(c, 9, -9, '#d8a6a0', '#f0d0bc', '#f7e4cc', '#d9b49e'), -X, -40, 2 * X, 80);
      // Open side of a study: garden with bare plum in flower, river let down to its banks
      rect(c, G2(c, 7, -5, '#a9c4cc', '#dfe6dc', '#fbe9cf'), -5.4, -8, 9.8, 15); c.save(); c.beginPath(); c.rect(-5.4, -8, 9.8, 15); c.clip(); ridge(c, '#a3b6b4', 9, -1.8, 2.2, 6, .3); ridge(c, '#86a092', 9, -3.0, 1.4, 11, .4); rect(c, '#cfe3dc', -6, -4.6, 12, 1.2); ridge(c, '#c9b08a', 9, -4.9, .6, 3, .5); ridge(c, '#a88f68', 9, -5.7, .6, 7, .5); c.strokeStyle = '#4a2f2c'; const br = (x, y, a, l, w, n) => { if (!n) return; const X2 = x + cos(a) * l, Y2 = y + sin(a) * l; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + X2) / 2 + sin(a) * .3, (y + Y2) / 2, X2, Y2); c.stroke(); br(X2, Y2, a + .45 + h1(x * 9) * .3, l * .74, w * .62, n - 1); br(X2, Y2, a - .5 - h1(y * 9) * .3, l * .68, w * .58, n - 1); if (n < 4) for (let i = 0; i < 6; i++) disc(c, ['#e88fa8', '#f4b8c6', '#d46a88'][i % 3], X2 + (h1(X2 * 7 + i) - .5) * 1.1, Y2 + (h1(Y2 * 5 + i) - .5) * 1.1, .12 + .08 * h1(i)); }; br(-5.2, -6, 1.25, 3.2, .42, 6); c.restore(); rect(c, '#6b2a30', -5.8, -9, .5, 18); rect(c, '#6b2a30', 4.2, -9, .5, 18); rect(c, '#6b2a30', -X, 6.4, 2 * X, .6); rect(c, '#4a1f28', -X, 7.0, 2 * X, 3);
      for (const [x0, w] of [[4.9, 38], [-43.8, 38]]) for (let s = 0; s < 6; s++) { const y = -6 + s * 2.0; rect(c, '#8a5a4a', x0, y, w, .16); for (let i = 0; i < 76; i++) { const x = x0 + .1 + i * .5; if (h1(i + s * 7) < .2) continue; for (let k = 0; k < 3; k++) { disc(c, '#c9a46a', x + .2 + (k % 2) * .06, y + .35 + k * .30, .20, .15); disc(c, '#7d5a36', x + .2 + (k % 2) * .06, y + .35 + k * .30, .08, .06); } } } }, { seed: 23 }); yield;
    // Writing table: bamboo slips, ink stone, brush rest
    let K = new Part(); yield; K.box(0, -3.95, 2.7, 4.4, .20, 2.4, { r: .06, c: '#5a2028', m: [.5, 0, 0, 0] }); yield; for (let i = 0; i < 17; i++) K.box(-1.2 + i * .15, -3.55 + .012 * (i % 2), 2.7, .066, .035, 1.05, { r: .02, c: mix('#d9b878', '#b8925a', h1(i)) }); yield; for (const z of [2.1, 3.2]) K.tube([[-1.3, -3.50, z], [1.3, -3.50, z]], .022, { nu: 6, c: '#8a2733' }); yield; for (let i = 0; i < 17; i++) for (let j = 0; j < 7; j++) if (i < 9 || j < 0) K.box(-1.2 + i * .15 + (h1(i * 9 + j) - .5) * .02, -3.505, 1.95 + j * .22, .020 + .016 * h1(i + j * 3), .008, .045, { r: .004, c: '#1c1412' }); yield; K.lathe([[-3.74, .34, .26], [-3.55, .36, .28], [-3.52, .31, .23], [-3.58, .28, .20], [-3.58, 0, 0]].map(q => [q[0], q[1], q[2], 2.9, 1.62]), { nu: 24, nv: 14, c: (u, v) => v > .7 ? C('#0f0c10') : C('#4a4650'), m: [.7, 0, 0, 0] }); yield; const tb = st.add(K); yield; tb.position.y = .28; yield; tb.rotation.x = .10; yield; tb.position.z = -.1; yield; K = new Part(); yield; K.box(0, 0, 0, .34, .07, .10, { r: .04, c: '#8fc4a4', m: GEM }); yield; for (const s of [-1, 1]) K.ell(s * .24, .10, 0, .08, .09, .09, { c: '#8fc4a4', m: GEM }); yield; const rest = st.add(K); yield; rest.position.set(-.95, -2.95, 2.75); yield; rest.rotation.y = .5; yield;
    const gz = st.tex(512, 1024, (c, w, h) => { c.fillStyle = '#e9a9b6'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,240,236,.5)'; for (let i = 0; i < 40; i++) c.fillRect(0, i * 26, w, 9); c.strokeStyle = '#7a2f3a'; c.lineWidth = 9; c.beginPath(); c.moveTo(80, h); c.bezierCurveTo(120, 760, 330, 700, 260, 420); c.bezierCurveTo(240, 320, 340, 240, 420, 150); c.moveTo(270, 560); c.quadraticCurveTo(400, 500, 440, 380); c.moveTo(262, 430); c.quadraticCurveTo(160, 360, 110, 240); c.stroke(); for (let i = 0; i < 34; i++) { const x = 90 + h1(i) * 360, y = 120 + h1(i + 50) * 480; c.fillStyle = i % 3 ? '#fff4ee' : '#c8506c'; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + cos(k * 1.257) * 11, y + sin(k * 1.257) * 11, 9, 0, 7); c.fill(); } c.fillStyle = '#e0a22c'; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); } strokes(c, w, h, .7, 5, 0, .5); }); yield;
    const scr = s => { const g = new T3.Group(), K = new Part(); K.grid(12, 24, (u, v) => [(u - .5) * 2.6, (v - .5) * 9.4, .02 * sin(u * 9)], { c: (u, v) => [s < 0 ? 1 - u : u, v, 0], m: [.2, 0, .18, 0] }); g.add(st.mesh(K, { tex: gz })); const F = new Part(); for (const x of [-1.36, 1.36]) F.box(x, 0, .02, .10, 4.9, .10, { r: .03, c: '#5a2028', m: [.5, 0, 0, 0] }); for (const y of [-4.8, -2.2, 4.8]) F.box(0, y, .02, 1.4, .10, .09, { r: .03, c: '#5a2028', m: [.5, 0, 0, 0] }); g.add(st.mesh(F, {})); g.scale.x = st.asp > 1 ? 2.5 : 1; st.scene.add(g); return g; }, A = scr(-1), B = scr(1), d = dust(st, 46, { c: '#f4a8ba', a: .85, size: .085, v: [-.35, -.35] }), me = this;
    return (t, P, r) => { const e = pow(ss(.3, 2.0, t), 1.25); const q = A.scale.x; A.position.set((-1.42 - 3.0 * e) * q, -1, 5.2); B.position.set((1.42 + 3.0 * e) * q, -1, 5.0); A.visible = B.visible = t < 2.4; d(t);
      const h = r.bones.handR; if (P.down > .99) { me.br.position.set(-.85, -2.76 + 4.2 - 4.2 - me.cp[1] , 2.75); me.br.rotation.set(0, .5, PI / 2 - .08); } else { me.br.position.copy(V(.06, .66, .30).applyQuaternion(h.quaternion).add(h.position)); const k = P.lay; me.br.rotation.set(-.18 * (1 - k), .5 * k, lerp(.16 + .05 * P.wr, PI / 2 - .08, k)); } };
  },
  cp: [0, -4.2, 0],
  cam: t => ({ x: key(t, 0, -.6, 3.6, 0), y: key(t, 0, 1.5, 3.4, .30), z: key(t, 0, 2.4, 3.6, .1) - .4 * ss(4, 12, t), ly: key(t, 0, -1.0, 3.3, .08) }),
  talk: 3.6,
  act(P, t, S) {
    const wr = 1 - ss(1.4, 1.8, t), lay = ss(1.7, 2.3, t), away = ss(2.45, 3.1, t), up = ss(2.3, 3.1, t); P.lay = lay; P.down = t > 2.45 ? 1 : 0; P.wr = sin(t * 9) * wr; P.by = -.12; P.hp = lerp(.38, .0, up); P.hy = lerp(-.20, .06, up); P.hr = lerp(-.06, .03, up); P.gy = lerp(-.24, 0, ss(2.1, 2.6, t)); P.gx = lerp(-.14, 0, ss(2.1, 2.6, t)); P.breath = .8; P.bl += .10 * up; P.br_ += .10 * up; P.sad = .35 * (1 - S.hard); const nod = S.t1 + .2; P.hp += .13 * key(t, nod, 0, nod + .35, 1, nod + .6, 1, nod + 1.1, 0); P.sl += .12 * ss(nod, nod + .5, t) * (1 - S.hard); P.sr += .12 * ss(nod, nod + .5, t) * (1 - S.hard); if (t > nod + .2 && t < nod + .75) P.blink = 1;
    const w = [-.52 + .10 * sin(t * 5.2) * wr, -2.38 + .05 * sin(t * 9) * wr, 1.92], put = [-.98, -2.52, 2.05], fold = [-.55, -2.62, 1.45], a = w.map((v, i) => lerp(lerp(v, put[i], lay), fold[i], away)); P.hand.R = { at: a, f: [lerp(.35, .88, away), lerp(-.10, .10, away), lerp(.75, .30, away)], n: [.25, lerp(-.75, -.15, away), lerp(-.45, -.95, away)], el: [-1, -.6, -.1], p: ['brush', 'flat', max(away, .45 * ss(2.25, 2.45, t))] }; P.hand.L = { at: [lerp(.85, .52, away), lerp(-2.66, -2.76, away), lerp(1.75, 1.32, away)], f: [-.88, .06, .30], n: [0, lerp(-.8, -.1, away), -.7], el: [1, -.6, -.1], p: ['flat', 'rest', .4] };
  },
  motif: { wave: 'pluck', bpm: 72, key: 2, notes: [[0, 0], [.75, 4], [1, 7], [1.5, 9, 1], [2.5, 7], [3, 4], [3.25, 2], [3.5, 4, 1], [4.5, -3], [5, 0]], drone: [-12], drone2: 16, wave2: 'bell' }
};

// ENDUBIS: assured, quick, proud of good work. A gold coin fills the sky, then shrinks to his fingertips, still turning.
WHO.aksum = {
  skin: { base: '#80502f', lo: '#38200f', red: '#8a3d26', lite: '#b47c50', lip: '#7a4336', stub: .25, beard: '#2a1a14' },
  face: { w: .765, top: 1.0, fw: .56, jw: .40, jy: -.77, jaw: .18, chin: .155, chinZ: .57, chinY: -1.01, cheek: .195, cheekX: .435, cheekY: -.13, fat: .10, brow: .082, browY: .20, eyeX: .300, eyeR: .164, sock: .160, nose: .305, bridge: .058, tip: .088, wing: .088, noseY: -.285, mouthY: -.61, mw: .250, lipU: .054, lipL: .066, lid: .36, lidLow: .33, tilt: .07, ear: .92, neck: .47, lines: [{ p: [[.19, -.31], [.30, -.44]], w: .020, d: .014 }] },
  eye: { iris: '#2a170d', lash: .020 }, brow: { c: '#1a110d', w: .044, path: [[.09, .225], [.24, .305], [.41, .30], [.57, .205]] }, mouth: { curve: .012 },
  hair(K, H) {
    shell(K, H, (x, y, z) => { const ax = abs(x), m = hypot(x / .27, (y + .62) / .15), e = ss(-.66, -.78, y - ax * .35) * ss(.1, .35, z) * ss(.85, 1.1, m), sd = ss(.62, .70, ax) * ss(.05, -.05, y) * ss(-.55, -.40, y) * ss(-.05, .08, z) * ss(.38, .22, z); return max(-.03 + .075 * e, -.03 + .05 * sd) + .012 * sin(x * 64) * sin(y * 60 + z * 40) * max(e, sd); }, { c: '#19110f', m: [.1, 0, 0, 0], j: (u, v, x, y, z) => ss(-.60, -.68, y) * ss(-.15, .30, z) });
    // Linen headcloth bound with a gold ribbon, ends tied behind
    shell(K, H, (x, y, z) => { const line = .42 - ss(.45, .75, abs(x)) * .12 - ss(.3, -.4, z) * .62, e = ss(line - .02, line + .03, y); return -.06 + e * (.19 + .022 * sin(y * 34 + 5 * vn(x * 2 + 4, z * 2)) + .10 * ss(.4, 1, y) * ss(.3, -.6, z)); }, { c: (u, v, x, y, z) => mix('#efe6d2', '#b3a68c', .5 - .5 * sin(y * 34 + 5 * vn(x * 2 + 4, z * 2))), m: [.06, 0, .02, 0] });
    band(K, H, .50, .075, .185, { tilt: .16, c: (u, v, x, y, z) => { const a = Math.atan2(x, z); return abs(((a * 5) % 1 + 1) % 1 - .5) < .16 ? C('#a3271f') : C('#e0a22c'); }, m: (u, v, x, y, z) => abs(((Math.atan2(x, z) * 5) % 1 + 1) % 1 - .5) < .16 ? GEM : GOLD }); for (const s of [-1, 1]) K.tube([[s * .25, .35, -1.0], [s * .62, .05, -1.05], [s * .90, -.45, -.95], [s * .96, -1.0, -.80]], v => .15 + .05 * v, { flat: .25, up: [0, 0, 1], c: (u, v) => v > .86 ? C('#a3271f') : v > .78 ? C('#e0a22c') : mix('#efe6d2', '#b3a68c', abs(sin(u * 18)) * .6), m: (u, v) => [.08, 0, .02, .7 * v] });
    for (const s of [-1, 1]) { K.move(s * .84, -.34, -.02, 0, .4, PI / 2); ring(K, 0, .105, .035, '#eab343'); K.pop(); }
  },
  sw: 1.40, sy: -2.05, poses: { R: ['pinch', 'open'], L: ['rest', 'open'] },
  *body(r, st) {
    const P = scaleP(BARE, 1.0, 1.04), K = new Part(); yield; torsoSkin(K, r, P, { muscle: .8 }); yield; collar(K, P, { y0: -1.52, front: .30, back: .25, rows: 2, ridge: .04, off: .08, c: (u, v) => mix('#a86c10', '#eab343', abs(sin(v * 6.3))) }); yield; strand(K, P, -1.72, .30, .60, .070, 17, i => i % 4 === 2 ? '#a3271f' : i % 4 === 0 ? '#2f6f86' : '#e0a22c', { off: .06, big: 2.0 }); yield; r.mesh(K, 'chest'); yield;
    // Wide white cloth with a woven border, thrown over the left shoulder
    const tile = (c, w, h) => { c.fillStyle = '#e4d9c2'; c.fillRect(0, 0, w, h); c.fillStyle = '#e0a22c'; c.fillRect(0, h * .80, w, h * .17); c.fillStyle = '#a3271f'; for (let i = 0; i < 4; i++) { const x = (i + .5) * w / 4; c.beginPath(); c.moveTo(x, h * .815); c.lineTo(x + w * .09, h * .885); c.lineTo(x, h * .955); c.lineTo(x - w * .09, h * .885); c.fill(); } c.fillStyle = '#2f6f86'; c.fillRect(0, h * .765, w, h * .022); }; yield; const drp = (path, wd, o, ru) => weave(r, st, 'chest', tile, 1, 1, Q => { const nu = o.folds * 7, nv = 34; drape(Q, P, path, wd, { ...o, nu, nv, c: '#ffffff' }); const old = Q.c; Q.c = []; for (let b = 0; b <= nv; b++) for (let a = 0; a <= nu; a++) { const k = (b * (nu + 1) + a) * 3; Q.c.push(b / nv * ru, o.rev ? a / nu : 1 - a / nu, (old[k] - .95) * .8); } }); yield; drp([[2.8, -1.85], [1.55, -1.60], [.78, -1.95], [.05, -2.85], [-.65, -3.7], [-1.4, -4.4]], v => lerp(1.0, 2.2, ss(.1, .8, v)), { folds: 6, amp: .10, off: .16, rev: 1 }, 7); yield; drp([[1.2, -1.62], [1.12, -2.6], [1.0, -3.8], [.95, -5.6]], v => lerp(.85, 1.3, v), { folds: 4, amp: .10, off: .22 }, 6); yield;
    bareArm(r, 'R', r.armLen, { r: .37 }); yield; bareArm(r, 'L', r.armLen, { r: .36 }); yield; let A = new Part(); yield; ring(A, .76, .37, .12, '#eab343', { tall: 1.1, gem: 5, gemC: '#a3271f' }); yield; r.mesh(A, 'upR'); yield; A = new Part(); yield; limbTube(A, 1.65, .50, .58, { over: .26, over2: 0, cs: .22, c: '#ddd2ba', fold: (a, t) => .08 * sin(a * 5 + t * 5) }); yield; r.mesh(A, 'upL'); yield; for (const k of ['R', 'L']) { A = new Part(); limbTube(A, 1.46, t => .215 + .05 * (1 - t), 0, { over: -1.08, over2: 0, cap: 0, c: (u, v) => abs(v - .5) < .12 ? C('#a86c10') : C('#eab343'), m: GOLD }); r.mesh(A, 'lo' + k); }
    // The coin: his own profile in the headcloth, between two ears of wheat
    const face = st.tex(512, 512, (c, w) => { const g = c.createRadialGradient(200, 180, 20, 256, 256, 260); g.addColorStop(0, '#ffe08a'); g.addColorStop(.6, '#e2a530'); g.addColorStop(1, '#b87a18'); c.fillStyle = g; c.fillRect(0, 0, w, w); const ringd = (R, col, l) => { c.strokeStyle = col; c.lineWidth = l; c.beginPath(); c.arc(256, 256, R, 0, 7); c.stroke(); }; ringd(236, '#8a5810', 14); ringd(228, '#ffe9a0', 5); for (let i = 0; i < 56; i++) { const a = i / 56 * 2 * PI; c.fillStyle = '#8f5c12'; c.beginPath(); c.arc(258 + cos(a) * 207, 258 + sin(a) * 207, 8, 0, 7); c.fill(); c.fillStyle = '#ffe49a'; c.beginPath(); c.arc(255 + cos(a) * 207, 255 + sin(a) * 207, 6, 0, 7); c.fill(); } const prof = (dx, col) => { c.save(); c.translate(dx, dx); c.fillStyle = col; c.beginPath(); c.moveTo(212, 140); c.quadraticCurveTo(262, 96, 312, 142); c.lineTo(320, 178); c.lineTo(316, 192); c.lineTo(346, 236); c.lineTo(324, 246); c.quadraticCurveTo(336, 258, 326, 266); c.quadraticCurveTo(336, 276, 322, 284); c.quadraticCurveTo(330, 312, 296, 316); c.lineTo(276, 312); c.lineTo(278, 346); c.quadraticCurveTo(326, 356, 346, 392); c.lineTo(168, 392); c.quadraticCurveTo(186, 358, 216, 344); c.lineTo(212, 288); c.quadraticCurveTo(176, 210, 212, 140); c.fill(); c.restore(); }; prof(7, '#83520c'); prof(-3, '#fff0b0'); prof(0, '#eeb543'); c.strokeStyle = '#8a5810'; c.lineWidth = 7; c.beginPath(); c.moveTo(196, 196); c.lineTo(318, 184); c.moveTo(192, 178); c.lineTo(318, 164); c.moveTo(200, 200); c.lineTo(160, 262); c.moveTo(203, 200); c.lineTo(178, 276); c.stroke(); c.fillStyle = '#7a4a0a'; c.beginPath(); c.ellipse(300, 212, 9, 5, 0, 0, 7); c.fill(); c.lineWidth = 4; c.beginPath(); c.moveTo(286, 200); c.lineTo(312, 200); c.moveTo(308, 268); c.lineTo(324, 266); c.stroke(); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = PI / 2 - s * (.75 + i * .19), x = 256 + cos(a) * 166, y = 256 + sin(a) * 166; for (const q of [-1, 1]) { c.save(); c.translate(x, y); c.rotate(a - s * PI / 2 + q * .5); c.fillStyle = '#8a5810'; c.beginPath(); c.ellipse(12, q * 5 + 2, 14, 6, 0, 0, 7); c.fill(); c.fillStyle = '#ffdf86'; c.beginPath(); c.ellipse(11, q * 5, 12, 4.5, 0, 0, 7); c.fill(); c.restore(); } } }); yield;
    const mkCoin = () => { const g = new T3.Group(), F = new Part(); for (const s of [-1, 1]) F.grid(96, 6, (u, v) => { const a = u * 2 * PI * s; return [sin(a) * v, cos(a) * v, s * (.055 - .012 * ss(.9, .8, v))]; }, { wrap: 1, c: (u, v) => [.5 + .5 * sin(u * 2 * PI * s) * v * s, .5 + .5 * cos(u * 2 * PI * s) * v, 0], m: [.6, 0, .02, 0] }); const E = new Part(); E.grid(120, 2, (u, v) => { const a = u * 2 * PI, q = 1 + .008 * (floor(u * 120) % 2); return [sin(a) * q, cos(a) * q, (v - .5) * .11]; }, { wrap: 1, c: '#d99a26', m: GOLD }); g.add(st.mesh(F, { tex: face }), st.mesh(E, {})); return g; }; yield; this.coin = mkCoin(); yield; r.bones.chest.add(this.coin); yield; this.big = mkCoin(); yield; st.scene.add(this.big); yield; if (!st.set3d) this.big.visible = false;
  },
  light: { key: [-.55, .42, .74], keyC: '#ffe0ae', keyI: 1.75, sky: '#9db6cf', skyI: .56, gnd: '#b0704a', gndI: .50, rim: [.85, .35, -.45], rimC: '#ffb870', rimI: 2.0, fog: '#f0c79a', fogA: .25 },
  *set(st) {
    st.paint(-46, (c, X, Y) => { rect(c, G2(c, 9, -4, '#3f6f9f', '#9db9b8', '#fbdca0', '#f4a868'), -X, -40, 2 * X, 80); glow(c, '#fff3c4ff', -3.0, -.4, 9); disc(c, '#fffbe0', -3.0, -.4, 1.0); clouds(c, X, 2.4, 8, 8, 61, '#ffe6bc', '#d99c80', 1.7); ridge(c, '#8f7f92', X, -2.8, 2.2, 21, .22); ridge(c, '#a87a66', X, -3.4, 1.0, 25, .35); rect(c, G2(c, -3.2, -7, '#ffd894', '#6fa9a4', '#2f7f8a'), -X, -7, 2 * X, 3.8); for (let i = 0; i < 40; i++) rect(c, 'rgba(255,244,200,.6)', -3 + (h1(i) - .5) * 3.4, -3.3 - h1(i + 4) * 3, .3 + h1(i + 8) * 1.2, .05); for (const [x, s] of [[-5.2, .9], [1.6, .7], [5.6, 1.0], [-9, .8], [10, .9]]) { poly(c, '#5a3426', x - 1.2 * s, -3.6, x + 1.2 * s, -3.6, x + .8 * s, -4.1, x - .8 * s, -4.1); rect(c, '#5a3426', x - .04, -3.7, .08, 2.6 * s); poly(c, '#f6ead0', x + .1, -3.5, x + .1, -3.7 + 2.5 * s, x + 1.0 * s, -3.4); } ridge(c, '#c98f5c', X, -7.2, 1.0, 27, .4); }, { seed: 29 }); yield;
    // Field of carved stelae, tallest behind his shoulder
    let K = new Part(); yield; const stele = (x, y, z, w, h) => { // one tall tapering stone: rounded head, a shallow false door at its foot, faint carved courses
      const T = w * .28, wide = f => w / 2 * lerp(1, .64, f), top = h, R = wide(1), out = []; K.move(x, y, z);
      for (let i = 0; i <= 26; i++) { const f = i / 26; out.push([-wide(f), f * top]); } for (let i = 1; i < 24; i++) { const a = i / 24 * PI; out.push([-R * cos(a), top + R * 1.15 * sin(a)]); } for (let i = 26; i >= 0; i--) { const f = i / 26; out.push([wide(f), f * top]); }
      const N = out.length - 1, col = (X2, Y2, k = 1) => mix('#98796a', '#cba98c', clamp(vn(X2 * 2.2 + x * 3, Y2 * 1.1) * .8 + .12 * k)), at = u => out[Math.round(u * N)], cx = Y2 => clamp(Y2, 0, top), slope = Y2 => T * lerp(1, .72, clamp(Y2 / top));
      const D0 = top * .46, D1 = D0 + w * 1.75, carve = (X2, Y2) => { const hw = wide(clamp(Y2 / top)), q = abs(X2) / hw; let g = 0; const box = (lim, a, b) => ss(lim + .035, lim - .035, q) * ss(a - .03, a + .03, Y2) * ss(b + .03, b - .03, Y2); g += .030 * box(.62, D0 - .16, D1 + .16) - .075 * box(.44, D0, D1); g += .035 * box(.42, D0 + (D1 - D0) * .48, D0 + (D1 - D0) * .53); for (const c of [.30, .74, .80, .97]) g -= .032 * ss(.86, .80, q) * bump((Y2 - top * c) ** 2, .045); return g; };
      K.grid(48, 220, (u, v) => { const Y2 = v * (top + R * 1.15), hw = Y2 < top ? wide(Y2 / top) : R * sqrt(max(0, 1 - ((Y2 - top) / (R * 1.15)) ** 2)), X2 = (u * 2 - 1) * hw; return [X2, Y2, slope(Y2) + carve(X2, Y2)]; }, { c: (u, v, X2, Y2) => shade(col(X2, Y2), 1 + carve(X2 - x, Y2 - y) * 6) });
      K.grid(N, 3, (u, v) => { const q = at(u), s = slope(q[1]); return [q[0], q[1], lerp(-s, s, v)]; }, { c: (u, v, X2, Y2) => shade(col(X2 + 4, Y2), .86) }).pop(); }; yield; stele(2.35, -8, -7, 1.7, 12.6, 9); yield; stele(-2.6, -8, -11, 1.3, 9.0, 6); yield; stele(-4.9, -8, -8, 1.2, 7.4, 5); yield; stele(5.2, -8, -12, 1.5, 9.6, 6); yield; st.add(K); yield;
    const d = dust(st, 60, { c: '#ffe2a4', a: .55, v: [.2, .06] }), me = this; yield; me.big.visible = true;
    return (t, P, r) => { const h = r.bones.handR, k = pow(ss(.5, 2.2, t), .9), tip = V(.09, .98, .36).applyQuaternion(h.quaternion).add(h.position); const w = tip.clone().applyMatrix4(r.bones.chest.matrixWorld), from = V(-.35, .55, 8.2); me.big.position.set(lerp(from.x, w.x, k), lerp(from.y, w.y, k) + sin(k * PI) * .8, lerp(from.z, w.z, pow(k, .8))); me.big.scale.setScalar(lerp(2.15, .30, pow(k, .72))); me.big.rotation.set(.12 * (1 - k), .35 * (1 - k) + ss(.3, 2.2, t) * PI * 4 , 0); const done = t >= 2.2; me.big.visible = !done; me.coin.visible = done; me.coin.position.copy(tip); me.coin.scale.setScalar(.30); me.coin.rotation.set(.04 * sin(t * 1.7), P.turn, .05 * sin(t * 1.1)); d(t); };
  },
  cam: t => ({ x: key(t, 0, 1.1, 3.5, 0), y: key(t, 0, -.6, 3.2, -.10), z: key(t, 0, -1, 3.4, .2) - .4 * ss(4, 12, t), ly: key(t, 0, .5, 3, .02) }),
  talk: 3.0,
  act(P, t, S) {
    const look = key(t, 1.0, 1, 2.5, 1, 3.1, 0) + key(t, S.t1 + 1.8, 0, S.t1 + 2.4, .8, S.t1 + 3.6, .8, S.t1 + 4.3, 0); P.turn = .15 + .5 * sin(t * .8) + floor((t + .6) / 3.4) * PI + PI * ss(2.7, 3.4, (t + .6) % 3.4); P.by = -.18; P.hy = lerp(.14, -.24, look); P.hp = lerp(-.05, .07, look); P.hr = lerp(.06, -.05, look); P.gx = -.22 * look; P.gy = -.08 * look; P.bl += .20 * (1 - look) * ss(2.7, 3.2, t) * (1 - S.hard); P.br_ += .24 * (1 - look) * ss(2.7, 3.2, t) * (1 - S.hard); P.sl += (.24 + .20 * ss(S.t1 - .2, S.t1 + .4, t)) * (1 - S.hard); P.sr += (.18 + .16 * ss(S.t1 - .2, S.t1 + .4, t)) * (1 - S.hard); P.breath = 1.1;
    P.hand.R = { at: [-1.12 + .03 * sin(t * 1.3), -1.98 + .04 * sin(t * 1.9) + .06 * S.talking * wob(t * 1.6, 3), 1.62], f: [.28, .80, .42], n: [.72, -.12, -.30], el: [-1, -.9, -.2], p: ['pinch', 'open', .06 + .05 * sin(t * 6) * (ss(2.6, 2.8, (t + .6) % 3.4) - ss(3.2, 3.4, (t + .6) % 3.4))] }; const g = S.talking * ss(S.t0 + 1.5, S.t0 + 2.2, t); P.hand.L = { at: [1.08, lerp(-3.05, -2.72, g), lerp(1.20, 1.50, g)], f: [lerp(-.75, -.25, g), lerp(.15, .25, g), lerp(.35, .85, g)], n: [0, lerp(-.3, .95, g), lerp(-.9, -.1, g)], el: [1, -.7, -.2], p: ['rest', 'open', g] };
  },
  motif: { wave: 'bell', bpm: 104, key: 0, notes: [[0, 12], [.5, 12], [1, 7], [1.5, 9], [2, 14, 1], [3, 12], [3.5, 9], [4, 7], [4.5, 12, 1.2]], drone: [-12, -5], drum: [0, 1, 1.5, 2.5, 3, 4, 4.5] }
};

// SOBEKNEFERU: composed, sun-warmed, immovable. Reeds sweep aside at the river's edge; she lets seed run through her fingers onto new ground.
WHO.egypt = {
  skin: { base: '#ab6d40', lo: '#582c19', red: '#aa4a30', lite: '#d39a64', lip: '#8f4030', stub: 0 },
  face: { w: .755, top: .96, fw: .555, jw: .355, jy: -.75, jaw: .17, chin: .135, chinZ: .56, chinY: -.97, cheek: .210, cheekX: .440, cheekY: -.13, fat: .09, brow: .066, browY: .20, eyeX: .305, eyeR: .166, sock: .145, nose: .265, bridge: .054, tip: .084, wing: .080, noseY: -.255, mouthY: -.58, mw: .235, lipU: .052, lipL: .064, lid: .33, lidLow: .30, tilt: .10, ear: 1.12, neck: .375, lines: [{ p: [[.19, -.29], [.30, -.41]], w: .020, d: .010 }] },
  eye: { iris: '#2e180c', lash: .034, kohl: '#0c0a0c', wing: .34, low: .85, shadow: '#2f6f5a' }, brow: { c: '#120c0b', w: .034, path: [[.095, .235], [.26, .315], [.44, .305], [.66, .215]] }, mouth: { curve: .010 },
  hair(K, H) {
    const str = q => ((q % 1) + 1) % 1 < .5 ? C('#e0a42e') : C('#24507c'), sm = [.35, 0, .02, 0];
    // Striped royal headcloth: brow, dome, wings behind the ears, lappets on the chest
    shell(K, H, (x, y, z) => { const line = .43 - ss(.50, .80, abs(x)) * .16 - ss(.35, -.2, z) * 1.6, e = ss(line - .015, line + .02, y); return -.06 + e * (.16 + .012 * sin(Math.atan2(x, z) * 60)); }, { c: (u, v, x, y, z) => { const line = .43 - ss(.50, .80, abs(x)) * .16; return z > .1 && y < line + .15 ? C('#eab343') : str(hypot(x, z * .6 - .2, 0) * 0 + (y * 4.4 - z * 2.2)); }, m: (u, v, x, y, z) => z > .1 && y < .58 ? GOLD : sm });
    for (const s of [-1, 1]) { K.grid(26, 60, (u, v) => { const w = .30 + .50 * sin(pow(v, .8) * PI * .62), x0 = .52 + .16 * sin(v * 2.4), y = .66 - v * 2.22, b = sin(u * PI); return [s * (x0 + u * w), y, -.12 + .14 * b * (1 - v * .3) - .36 * u - .06 * v + .02 * sin(v * 150)]; }, { flip: s < 0, c: (u, v) => v > .975 ? C('#eab343') : str(v * 15), m: (u, v) => [.35, 0, .02, .06 * v] }); K.grid(16, 60, (u, v) => { const w = lerp(.42, .36, v), x = .60 + .05 * v; return [s * (x + (u - .5) * w), -1.30 - v * 1.75, lerp(.42, 1.02, ss(0, .5, v)) + .10 * sin(u * PI) + .10 * v + .014 * sin(v * 130)]; }, { flip: s < 0, c: (u, v) => v > .96 ? C('#eab343') : str(v * 13), m: (u, v) => [.35, 0, .02, .10 * v] }); }
    K.tube([[0, .52, .80], [0, .64, .90], [0, .80, .91], [0, .93, .84]], v => .045 * (1 - .3 * v), { c: '#eab343', m: GOLD }); K.move(0, .90, .88, -.2, 0, 0).grid(20, 14, (u, v) => { const a = (u - .5) * 2.2, w = v * .24; return [sin(a) * w, cos(a) * w, .05 * sin(v * PI)]; }, { flip: 1, c: (u, v) => v > .55 && ((u * 5) % 1) < .5 ? C('#2f8f7a') : C('#f2c04c'), m: GOLD }).pop(); // open papyrus flower
    for (const s of [-1, 1]) drop(K, s * .84, -.30, .10, .34, .070, '#eab343', { c2: '#2f8f7a' });
  },
  sw: 1.18, sy: -2.03, armLen: [1.62, 1.52], handOpt: { big: 1.0 }, poses: { R: ['grip', 'open'], L: ['flat', 'open'] },
  *body(r, st) {
    const P = scaleP([[-1.48, .46, .44, -.22], [-1.68, .78, .50, -.20], [-1.92, 1.10, .60, -.14], [-2.45, 1.18, .84, -.04], [-3.1, 1.06, .86, 0], [-4.2, .92, .72, 0], [-6.6, 1.4, 1.0, 0]], 1.03, 1.0), K = new Part(); yield; torsoSkin(K, r, P, { muscle: .25 }); yield;
    garment(K, P, { y0: -2.62, off: .06, nu: 160, c: (a, y) => mix('#e9dfca', '#b9ab90', pow(abs(sin(a * 22)), 2)), fold: a => .03 * abs(sin(a * 22)), m: CLOTH }); yield; for (const s of [-1, 1]) drape(K, P, [[s * 1.0, -1.66], [s * .72, -2.1], [s * .46, -2.75], [s * .42, -3.1]], .44, { folds: 4, amp: .035, off: .07, c: '#e6dbc4' }); yield; drape(K, P, [[-3.1, -3.25], [-1.5, -3.32], [0, -3.42], [1.5, -3.32], [3.1, -3.25]], .34, { folds: 1, amp: 0, off: .13, nv: 90, nu: 8, c: (u, v) => abs(u - .5) > .34 ? C('#eab343') : sin(v * 160) > 0 ? C('#a3422e') : C('#2f8f7a'), m: SILK }); yield;
    collar(K, P, { y0: -1.46, front: .92, back: .5, rows: 7, ridge: .022, off: .13, nv: 56, m: [.75, 0, .02, 0], c: (u, v) => { const k = v * 7, i = floor(k), f = k - i; if (f < .16 || v > .985) return C('#eab343'); const q = sin(u * 2 * PI * [26, 30, 34, 38, 42, 46, 50][min(i, 6)]); return i % 3 === 0 ? (q > -.2 ? C('#2f8f7a') : C('#eab343')) : i % 3 === 1 ? (q > -.2 ? C('#24507c') : C('#e6dbc4')) : q > -.2 ? C('#a3422e') : C('#eab343'); } }); yield; for (let i = -9; i <= 9; i++) { const a = i * .135, q = onBody(P, a, -1.46 - lerp(.5, .92, pow(cos(a / 2), 2)) - .02, .15); drop(K, q[0], q[1], q[2], .15, .045, '#eab343', { sw: .15, c2: '#2f8f7a' }); } r.mesh(K, 'chest'); yield;
    for (const k of ['R', 'L']) { bareArm(r, k, r.armLen, { r: .285 }); let A = new Part(); ring(A, .74, .285, .13, '#eab343', { tall: 1.1, gem: 7, gemC: '#2f8f7a' }); r.mesh(A, 'up' + k); A = new Part(); limbTube(A, 1.36, t => .185 + .035 * (1 - t), 0, { over: -.98, over2: 0, cap: 0, c: (u, v) => { const q = floor(v * 7); return v < .12 || v > .88 ? C('#eab343') : q % 2 ? C('#24507c') : C('#2f8f7a'); }, m: (u, v) => v < .12 || v > .88 ? GOLD : GEM }); r.mesh(A, 'lo' + k); }
    // Falling seed
    const N = 46, S = new Part(); yield; S.ell(0, 0, 0, .028, .046, .024, { nu: 7, nv: 5, c: '#e8bf62', m: [.4, .3, .10, 0] }); yield; const g = S.geo(); yield; this.seeds = Array.from({ length: N }, (_, i) => { const m = st.meshGeo(i ? g : g, { cast: i % 3 === 0 }); r.bones.chest.add(m); return m; });
  },
  light: { key: [.58, .60, .66], keyC: '#ffecc6', keyI: 1.7, sky: '#9fc8c4', skyI: .58, gnd: '#8f7f45', gndI: .50, rim: [-.85, .4, -.4], rimC: '#ffd890', rimI: 1.9, fog: '#f2dfb0', fogA: .25 },
  *set(st) {
    st.paint(-46, (c, X, Y) => { rect(c, G2(c, 9, -3, '#3f9fae', '#a4d2c0', '#f8e9b4', '#f8cd84'), -X, -40, 2 * X, 80); glow(c, '#fffbdcff', 4.6, 3.6, 7); disc(c, '#fffdf0', 4.6, 3.6, .9); ridge(c, '#dcb98a', X, -2.6, .9, 31, .25); poly(c, '#d9a566', -7.4, -2.4, -4.0, 1.5, -.6, -2.4); poly(c, '#b57f4c', -7.4, -2.4, -4.0, 1.5, -4.9, -2.4); for (let i = 1; i < 6; i++) rect(c, 'rgba(120,76,44,.22)', -4.0 - i * .58, 1.5 - i * .66, i * 1.16, .05); poly(c, '#e2b67c', 1.4, -2.4, 3.4, -.2, 5.4, -2.4); poly(c, '#c08d58', 1.4, -2.4, 3.4, -.2, 2.9, -2.4); ridge(c, '#7f9a4f', X, -3.1, .8, 33, .5); for (let i = 0; i < 26; i++) { const x = (h1(i) * 2 - 1) * X, y = -2.7 + h1(i + 7) * .4, h = 1.0 + h1(i + 3) * .9; c.strokeStyle = '#6b4a2c'; c.lineWidth = .10; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + .1, y + h * .5, x + .05, y + h); c.stroke(); c.strokeStyle = '#4f7a3f'; c.lineWidth = .11; for (let k = 0; k < 7; k++) { const a = k / 6 * PI; c.beginPath(); c.moveTo(x + .05, y + h); c.quadraticCurveTo(x + .05 + cos(a) * .4, y + h + .3 * sin(a) + .12, x + .05 + cos(a) * .62, y + h - .12 + .25 * sin(a)); c.stroke(); } }
      rect(c, G2(c, -3.3, -6, '#a9dccb', '#3f9f9a', '#1f7078'), -X, -6.2, 2 * X, 3.0); for (let i = 0; i < 60; i++) rect(c, 'rgba(250,252,226,.6)', (h1(i * 3) * 2 - 1) * X, -3.4 - h1(i + 2) * 2.4, .3 + h1(i + 9) * 1.3, .05); ['#6f5636', '#5d482e', '#7a6038'].forEach((q, i) => ridge(c, q, X, -6.0 - i * 1.0, .6, 35 + i, .4)); for (let i = 0; i < 70; i++) { c.strokeStyle = '#8fbf4f'; c.lineWidth = .07; const x = (h1(i * 5) * 2 - 1) * X, y = -6.3 - h1(i + 11) * 3.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x - .10, y + .3); c.moveTo(x, y); c.lineTo(x + .12, y + .28); c.stroke(); } }, { seed: 31 }); yield;
    // Papyrus: fans on tall stems
    const pap = (K, x, y, z, h, s, lean, c) => { K.tube([[x, y, z], [x + lean * h * .15, y + h * .5, z], [x + lean * h * .45, y + h, z]], .05 * s, { nu: 6, nv: 12, c: '#5f8f45', m: (u, v) => [.1, .3, 0, .16 * v * v] }); const X2 = x + lean * h * .45, Y2 = y + h; for (let i = 0; i < 22; i++) { const a = (i / 21 - .5) * 2.7 + lean * .7, b = (h1(i * 3 + x) - .5) * 1.4; K.tube([[X2, Y2, z], [X2 + sin(a) * .45 * s, Y2 + cos(a) * .50 * s, z + b * .3 * s], [X2 + sin(a) * .95 * s, Y2 + cos(a) * .72 * s - .10 * s, z + b * .6 * s]], v => .022 * s * (1 - .6 * v) + (v > .9 ? .012 * s : 0), { nu: 4, nv: 7, cap: 0, c: (u, v) => mix('#4f8a3f', c || '#c9c860', v), m: (u, v) => [.1, .4, 0, .16 + .16 * v] }); } }; yield;
    let K = new Part(); yield; pap(K, -2.35, -8, -3, 7.6, 1.35, -.10); yield; pap(K, -1.75, -8, -4.4, 6.5, 1.1, .05); yield; pap(K, 2.5, -8, -3.4, 6.7, 1.3, .12); yield; pap(K, 3.4, -8, -4, 8.4, 1.4, .05); yield; pap(K, -3.6, -8, -4, 8.8, 1.4, -.05); yield; st.add(K, { wind: { value: .10 } }); yield; const clump = s => { const K = new Part(), r = rng(s > 0 ? 6 : 12); for (let i = 0; i < 7; i++) pap(K, (r() - .5) * 2.6, -7, (r() - .5) * 1.4, 5.4 + r() * 3.6, 1.5, (r() - .5) * .5, i % 2 ? '#d9cf6a' : '#a3b84e'); return st.add(K, { wind: { value: .12 } }); }, A = clump(1), B = clump(-1); yield;
    // A heron leaves as the reeds move
    const bird = new T3.Group(), bb = new Part(); yield; bb.ell(0, 0, 0, .55, .16, .16, { c: '#eef2ea' }); yield; bb.tube([[.45, .04, 0], [.75, .22, 0], [.72, .42, 0], [1.0, .44, 0]], .055, { c: '#eef2ea' }); yield; bb.tube([[.98, .44, 0], [1.4, .38, 0]], v => .04 * (1 - v) + .006, { c: '#e0a22c' }); yield; bb.tube([[-.45, -.04, 0], [-1.3, -.12, 0]], .025, { c: '#4a3a2a' }); yield; bird.add(st.mesh(bb, {})); yield; const wg = [-1, 1].map(s => { const W = new Part(); W.grid(10, 5, (u, v) => [.35 - v * (.75 - .35 * u) - u * .1, .10 * sin(u * PI), s * u * 1.5], { c: (u, v) => mix('#f6f8f0', '#5f7f8a', ss(.5, 1, u) * .8 + v * .2) }); const m = st.mesh(W, {}); bird.add(m); return m; }); yield; st.scene.add(bird); yield;
    const d = dust(st, 60, { c: '#fff4c4', a: .55, v: [.12, .05] }), me = this;
    return (t, P, r) => { const e = pow(ss(.15, 2.4, t), 1.2); A.position.set(-.9 - 3.6 * e, -.2 - .6 * e, 6.4); B.position.set(1.0 + 3.6 * e, -.8 - .5 * e, 5.6); A.rotation.z = .06 + .50 * e; B.rotation.z = -.06 - .50 * e; A.visible = B.visible = t < 2.7; const q = t * .55; bird.position.set(-2.5 + q * .75, -.9 + q * 2.0, -4.5); bird.rotation.set(0, .35, .25); bird.visible = q < 3.2; wg.forEach((w, i) => w.rotation.x = (i ? -1 : 1) * (.65 * sin(t * 9) - .15)); d(t);
      const h = r.bones.handR, o = V(-.02, .62, .22).applyQuaternion(h.quaternion).add(h.position); me.seeds.forEach((m, i) => { const per = 1.05, ph = (t / per + i / me.seeds.length) % 1, born = t - ph * per, on = P.flow(born); m.visible = on > h1(i * 7.3) * .98; if (!m.visible) return; const a = ph * per; m.position.set(o.x + (h1(i) - .5) * .22 + (h1(i + 5) - .5) * .30 * a, o.y - .08 - 2.6 * a * a - .25 * a, o.z + (h1(i + 9) - .5) * .18 + .25 * a); m.rotation.set(a * 9 + i, i, a * 5); }); };
  },
  cam: t => ({ x: key(t, 0, .9, 3.5, 0), y: key(t, 0, -.9, 3.2, 0), z: key(t, 0, .6, 3.4, .1) - .4 * ss(4, 12, t), ly: key(t, 0, -.5, 3, 0) }),
  talk: 3.1,
  act(P, t, S) {
    const again = S.t1 + 1.8, f = x => key(x, .3, .9, 2.3, .9, 2.7, 0) + (x > 3 ? key(x, S.t0 + .9, 0, S.t0 + 1.2, .8, S.t0 + 2.4, .8, S.t0 + 2.8, 0) + (x > again ? ss(0, .3, (x - again) % 6) * (1 - ss(2, 2.4, (x - again) % 6)) * .9 : 0) : 0); P.flow = f; const pour = clamp(f(t) * 1.15), dn = (1 - ss(1.9, 2.7, t)) + (t > again ? .8 * ss(0, .4, (t - again) % 6) * (1 - ss(2.2, 2.9, (t - again) % 6)) : 0); P.by = .16; P.hp = lerp(-.05, .24, dn); P.hy = lerp(-.12, -.26, dn); P.hr = lerp(0, -.05, dn); P.gy = -.20 * dn; P.gx = -.14 * dn; P.breath = .9; P.sl += (.10 + .10 * ss(S.t1, S.t1 + .5, t)) * (1 - S.hard); P.sr += (.10 + .10 * ss(S.t1, S.t1 + .5, t)) * (1 - S.hard); P.bl += .10 * (1 - dn); P.br_ += .10 * (1 - dn);
    P.hand.R = { at: [-1.02, -2.10 + .03 * sin(t * 2), 1.45], f: [.55, lerp(-.10, -.30, pour), .62], n: [-.1, lerp(-.75, -.95, pour), .20], el: [-1, -.8, -.2], p: ['grip', 'open', pour * .42] }; const g = S.talking; P.hand.L = { at: [1.0, lerp(-2.92, -2.70, g), 1.40], f: [-.45, lerp(.05, .22, g), .80], n: [.1, .95, -.2], el: [1, -.8, -.2], p: ['flat', 'open', g * .8] };
  },
  motif: { wave: 'reed', bpm: 78, key: -5, notes: [[0, 0, .8], [1, 4, .4], [1.5, 5, .4], [2, 7, 1], [3, 8, .4], [3.33, 7, .4], [3.66, 5, .4], [4, 4, .6], [5, 0, 1.2]], drone: [-12, -5], drum: [0, 2, 3, 4, 5] }
};

/* ---------- director ---------- */
const HEADS = {};                                   // sampled skulls are the slow part, so they are kept
const MOODS = { truce: 1, demand: 1, win: 1, lose: 1, warm: 1, cold: 1, war: 1, deal: 1, meet: 1, calm: 1 };
function moodOf(s, moment) { if (MOODS[moment]) return moment; if (typeof s === 'number') return s >= 25 ? 'warm' : s <= -60 ? 'war' : s <= -25 ? 'cold' : 'meet'; if (s && typeof s === 'object') s = s.id || s.kind; return MOODS[s] ? s : 'meet'; }
// Rough mouth shapes per letter: [open, smile/wide, pucker]
const VIS = { a: [.95, .1, 0], e: [.55, .5, 0], i: [.45, .6, 0], o: [.75, -.1, .8], u: [.42, -.1, 1], w: [.25, 0, 1], y: [.35, .4, 0], m: [0, 0, .1], b: [0, 0, .1], p: [0, 0, .15], f: [.12, .1, 0], v: [.14, .1, 0], l: [.42, .1, 0], r: [.35, 0, .4], s: [.18, .35, 0], t: [.22, .2, 0], ' ': [.12, 0, 0], '.': [0, 0, 0], ',': [0, 0, 0], '?': [0, 0, 0] };
const RATE = 19.4;
function script(line, t0) { // when each letter is spoken, with rests at stops
  const at = []; let t = t0; for (let i = 0; i < line.length; i++) { at.push(t); const c = line[i]; t += 1 / RATE + (c === '.' || c === '?' ? .30 : c === ',' ? .14 : 0); } return { line, at, t0, t1: line.length ? at[line.length - 1] + .12 : t0 };
}
function mouthAt(sc, t) { let o = [0, 0, 0], n = 0; if (t < sc.t0 || t > sc.t1) return o; for (let i = 0; i < sc.at.length; i++) { const d = abs(sc.at[i] + .03 - t); if (d < .085) { const v = VIS[sc.line[i].toLowerCase()] || [.28, .1, 0], w = 1 - d / .085; for (let k = 0; k < 3; k++) o[k] += v[k] * w; n += w; } } return n ? o.map(v => v / n) : o; }

class Play {
  constructor(stage, id, mood) { this.st = stage; this.id = id; this.d = WHO[id]; this.mood = mood; this.t = 0; this.m = [0, 0, 0]; this.nextBlink = 1.2; this.blinkT = -9; this.dart = [0, 0]; this.nextDart = 2; this.rnd = rng(id.length * 91 + 7); this.last = null; }
  *build(portrait) {
    const d = this.d, st = this.st, gen = person(st, d); let r; d.id = this.id;
    r = yield* gen; this.r = r; yield; this.portrait = portrait; if (!portrait) { const s = d.set(st, r, this); this.set = s && s.next ? yield* s : s; if (this.mood === 'win') this.pomp = triumph(st, this.id); } else st.paint(-7, (c, X, Y) => { rect(c, d.back || PEOPLE[this.id], -40, -40, 80, 80); glow(c, '#fff4d8aa', -2.2, 2.2, 6); glow(c, '#10202a88', 3.5, -4, 6); }, { brush: 1.6, seed: 4 }); yield; yield* st.flush(); this.lighting(0); d.k0 = st.u.uKey.value.clone(); yield* st.ready(); yield 1;
  }
  lighting() { const l = { ...this.d.light }, m = this.mood === 'demand' ? 'cold' : this.mood === 'truce' ? 'deal' : this.mood;
    if (m === 'win') { l.keyI = (l.keyI || 1.9) * 1.14; l.skyI = (l.skyI || .55) * 1.05; l.gndI = (l.gndI || .3) * 1.3; l.keyC = '#' + new T3.Color(l.keyC).lerp(new T3.Color('#ffd98a'), .45).getHexString(); l.rimC = '#ffd070'; l.rimI = 2.7; }
    if (m === 'lose') { l.keyI = (l.keyI || 1.9) * .58; l.skyI = (l.skyI || .55) * .95; l.gndI = (l.gndI || .3) * .6; l.sky = '#' + new T3.Color(l.sky).lerp(new T3.Color('#5f7ba4'), .65).getHexString(); l.keyC = '#' + new T3.Color(l.keyC).lerp(new T3.Color('#c4d0e8'), .6).getHexString(); l.rimC = '#8fa8d0'; }
    if (m === 'cold') { l.keyI = (l.keyI || 1.9) * .80; l.skyI = (l.skyI || .55) * 1.0; l.gndI = (l.gndI || .3) * .75; l.sky = '#' + new T3.Color(l.sky).lerp(new T3.Color('#6f93c0'), .55).getHexString(); l.keyC = '#' + new T3.Color(l.keyC).lerp(new T3.Color('#dfe8ff'), .45).getHexString(); } if (m === 'war') { l.keyI = (l.keyI || 1.9) * .86; l.skyI = (l.skyI || .55) * .7; l.keyC = '#' + new T3.Color(l.keyC).lerp(new T3.Color('#ff7a48'), .42).getHexString(); l.rimC = '#ff5a30'; l.rimI = 2.4; } if (m === 'warm' || m === 'deal') { l.keyI = (l.keyI || 1.9) * 1.06; l.gndI = (l.gndI || .3) * 1.15; } this.st.light(l); const tint = m === 'cold' ? [.74, .82, .95] : m === 'war' ? [.95, .66, .55] : m === 'lose' ? [.46, .54, .68] : m === 'win' ? [1.04, 1, .92] : [1, 1, 1]; for (const p of this.st.back.children) if (p.material.uniforms.uTint) p.material.uniforms.uTint.value.setRGB(...tint); }
  start(line) { this.sc = script(line, this.d.talk - .5); this.off = 0; }
  pose(t) {
    const P = REST(), S = this.sc, m = this.mood, win = m === 'win' ? 1 : 0, lose = m === 'lose' ? 1 : 0, cold = m === 'cold' ? 1 : m === 'demand' ? .7 : 0, war = m === 'war' ? 1 : 0, warm = m === 'warm' || m === 'deal' || win ? 1 : m === 'truce' ? .45 : 0;
    const talking = S ? ss(S.t0 - .15, S.t0 + .1, t) * (1 - ss(S.t1 - .25, S.t1 + .1, t)) : 0, q = { t0: S ? S.t0 : 1e3, t1: S ? S.t1 : 1e3 + 5, talking, warm, cold, war, hard: max(cold, war), nod: 0, wob };
    q.nod = talking * (.6 * wob(t * 2.3, 5) + .4 * sin(t * 5.1)); const u = this.m; P.jaw = u[0] * .95 * talking; P.puck = u[2] * .38 * talking;
    P.gx = this.dart[0]; P.gy = this.dart[1]; const dx = P.gx, dy = P.gy; P.frown = .5 * cold + .85 * war - .05 * warm; P.squint = .30 * cold + .35 * war + .10 * warm; P.bl = P.br_ = .16 * warm - .15 * war;
    this.d.act(P, t, q, this.r); if (P.gx !== dx) P.gx += dx; if (P.gy !== dy) P.gy += dy;
    if (win) { P.hp -= .07 * ss(.5, 2.5, t); P.by += .05 * ss(1, 3, t); }
    if (lose) { const up = S ? ss(S.t0 - .5, S.t0 + .4, t) * (1 - .75 * ss(S.t1 + .3, S.t1 + 1.8, t)) : .5; P.hp += .26 * (1 - up) + .05; P.gy -= .12 * (1 - up); P.by -= .10; P.bp += .05; P.bl += .20; P.br_ += .20; P.frown += .22; P.squint += .12; P.sl -= .24; P.sr -= .24; }
    if ((m === 'deal' || m === 'truce') && S) { const n = t - S.t0; P.hp += .20 * exp(-((n - .30) ** 2) / .05) + .13 * exp(-((t - S.t1 - .35) ** 2) / .05); P.bp += .05 * exp(-((n - .30) ** 2) / .09); } const wide = u[1] * .20 * talking; P.sl += wide + .07 + .22 * warm - .34 * cold - .48 * war; P.sr += wide + .07 + .22 * warm - .34 * cold - .48 * war;
    P.hp += .035 * wob(t * .55, 1) + q.nod * .035; P.hy += .05 * wob(t * .42, 2) + talking * .03 * wob(t * 1.5, 8); P.hr += .025 * wob(t * .37, 3); P.by += .02 * wob(t * .3, 4); P.br += .010 * wob(t * .33, 6);
    const e = talking * wob(t * 1.9, 9); P.bl += .14 * e; P.br_ += .14 * e; const b = t - this.blinkT; P.blink = max(P.blink, b < .07 ? b / .07 : b < .11 ? 1 : b < .26 ? 1 - (b - .11) / .15 : 0); return P;
  }
  step(dt) {
    const t = this.t += dt; if (t > this.nextBlink) { this.blinkT = t; this.nextBlink = t + (this.rnd() < .18 ? .32 : 1.6 + this.rnd() * 3.4); } if (t > this.nextDart) { this.dart = this.rnd() < .5 ? [0, 0] : [(this.rnd() - .5) * .14, (this.rnd() - .5) * .08]; this.nextDart = t + .5 + this.rnd() * 1.9; }
    if (this.sc) { const v = mouthAt(this.sc, t), k = 1 - exp(-dt * 26); for (let i = 0; i < 3; i++) this.m[i] += (v[i] - this.m[i]) * k; }
    applyPose(this.r, this.P = this.pose(t), t); this.st.scene.updateMatrixWorld(true); this.r.lag(min(dt, .034));
  }
  // Leap ahead (a tap during the opening) without tearing the cloth.
  jump(t) { this.t = t; for (const n in this.r.bones) this.r.bones[n].fol = null; }
  frame() {
    const st = this.st, t = this.t, c = st.cam, wide = st.asp > 1; st.u.uT.value = t; if (this.set) this.set(t, this.P, this.r); if (this.pomp) this.pomp(t);
    const k = { ...this.d.cam(t) }, D = st.D + (this.portrait ? 0 : this.mood === 'win' ? lerp(-3.2, wide ? 2.6 : 3.4, ss(.2, 5.2, t)) : this.mood === 'lose' ? lerp(1.4, -.6, ss(0, 9, t)) : 0), y = wide ? -.95 : -1.18, dr = { x: .10 * sin(t * .21), y: .06 * sin(t * .27) }; if (this.portrait) { c.position.set(this.d.shot ? this.d.shot[0] : 0, -.15, 9.6); c.lookAt(0, -.42, 0); } else { c.position.set(k.x + dr.x, y + k.y + dr.y, D - (k.z || 0)); c.lookAt(k.lx || 0, y + (k.ly || 0), 0); if (k.r) c.rotateZ(k.r); }
    if (wide && !this.portrait) c.setViewOffset(st.W, st.H, st.W * .17, 0, st.W, st.H); else if (c.view) c.clearViewOffset(); c.updateMatrixWorld(); st.render();
  }
}
// The winner's staging: slow rays of light, two great banners that fall open, and gold in the air.
function triumph(st, id) {
  const wide = st.asp > 1, ray = st.paint(-6.2, (c, X, Y) => { c.save(); c.translate(0, .5); for (let i = 0; i < 18; i++) { const a = i / 18 * 2 * PI, w = .075 + .035 * h1(i), g = c.createRadialGradient(0, 0, 1.2, 0, 0, 13); g.addColorStop(0, 'rgba(255,232,160,.62)'); g.addColorStop(.6, 'rgba(255,214,120,.26)'); g.addColorStop(1, 'rgba(255,214,120,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.lineTo(cos(a - w) * 14, sin(a - w) * 14); c.lineTo(cos(a + w) * 14, sin(a + w) * 14); c.fill(); } glow(c, '#fff0b8cc', 0, 0, 5.2); c.restore(); }, { alpha: 1, brush: 0, res: .6 });
  const ink = inkFor(id), cloth = st.tex(256, 768, (c, w, h) => { c.fillStyle = PEOPLE[id]; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(0,0,0,.16)'; for (let i = 0; i < 5; i++) c.fillRect(i * 56 + 14, 0, 16, h); c.fillStyle = '#e8b84a'; c.fillRect(0, 0, w, 26); c.fillRect(0, 0, 16, h); c.fillRect(w - 16, 0, 16, h); c.fillRect(0, h - 44, w, 44); c.fillStyle = ink; c.globalAlpha = .55; for (let i = 0; i < 8; i++) c.fillRect(20 + i * 28, h - 34, 14, 24); c.globalAlpha = 1; emblem(c, id, w / 2, h * .42, 176); });
  const hang = [-1, 1].map((k, n) => { const K = new Part().grid(14, 40, (u, v) => [(u - .5) * 2.3, -v * 8.4, .16 * sin(u * 9 + v * 3 + n * 2) * (.3 + v)], { c: (u, v) => [u, 1 - v, 0] }), m = st.add(K, { tex: cloth }), P = new Part(); P.tube([[-1.4, 0, 0], [1.4, 0, 0]], .09, { c: '#c9973a', nv: 4 }); for (const e of [-1.45, 1.45]) P.ell(e, 0, 0, .17, .17, .17, { nu: 8, nv: 6, c: '#f0c860' }); const b = st.add(P), q = wide ? 1 : .60, x = k * (wide ? 4.6 : 1.92), z = wide ? -3.6 : -4.2, y = wide ? 4.9 : 3.3; m.position.set(x, y, z); b.position.set(x, y + .05, z); b.scale.set(q, q, q); m.sx = q; return m; });
  const gold = dust(st, 150, { c: '#ffd860', a: .95, size: .10, v: [.12, -.75], seed: 9 }), pale = dust(st, 60, { c: '#fff6d8', a: .8, size: .07, v: [-.1, -.5], seed: 12 });
  return t => { ray.rotation.z = t * .035; ray.material.uniforms.uFade.value = ss(.3, 2.6, t); hang.forEach((m, i) => { const q = clamp((t - .7 - i * .22) / 1.5), e = 1 - pow(1 - q, 3) + .05 * sin(q * PI * 2.4) * (1 - q); m.scale.set(m.sx, max(.02, e * m.sx), 1 + .4 * sin(t * 1.1 + i)); m.rotation.z = .012 * sin(t * .8 + i); }); gold(t); pale(t); };
}
// The settled camera distance depends on the shape of the screen.
const distFor = a => a > 1 ? 14.5 : a > .62 ? 16.5 : 18;

const CSS = `.ld-root{position:fixed;inset:0;z-index:90;overflow:hidden;background:var(--ld-c);color:#10343a;font:500 19px/1.34 var(--text,"Alegreya Sans","Segoe UI",sans-serif);touch-action:manipulation;cursor:pointer;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;outline:0;opacity:0;transition:opacity .22s}
.ld-root.ld-in{opacity:1}.ld-root.ld-out{opacity:0;transition:opacity .34s}
.ld-root canvas.ld-gl{position:absolute;inset:0;width:100%;height:100%;display:block}
.ld-shade{position:absolute;inset:0;pointer-events:none;background:radial-gradient(120% 80% at 50% 38%,rgba(10,20,24,0) 55%,rgba(10,20,24,.42) 100%),linear-gradient(rgba(10,20,24,0) 58%,rgba(10,22,26,.55))}
.ld-card{position:absolute;inset:0;background:var(--ld-c);display:flex;align-items:center;justify-content:center;transition:transform .62s cubic-bezier(.7,0,.25,1);will-change:transform}
.ld-card::before{content:"";position:absolute;inset:14px;border:4px solid var(--ld-i);opacity:.55}
.ld-card svg{width:min(52vw,46vh);height:min(52vw,46vh);fill:var(--ld-i);animation:ld-rise .5s cubic-bezier(.2,.9,.3,1.15) both,ld-wait 1.6s .5s ease-in-out infinite alternate}
.ld-card.ld-up{transform:translateY(-103%)}
.ld-emb{animation:none}@keyframes ld-wait{to{transform:scale(1.06)}}@keyframes ld-rise{from{transform:scale(.72) rotate(-7deg);opacity:0}}
.ld-say{position:absolute;left:max(12px,env(safe-area-inset-left));right:max(12px,env(safe-area-inset-right));bottom:calc(14px + env(safe-area-inset-bottom,0px));max-width:600px;margin:0 auto;transform:translateY(calc(100% + 40px));transition:transform .5s cubic-bezier(.2,.85,.3,1)}
.ld-say.ld-on{transform:none}
.ld-who{display:flex;align-items:flex-end;gap:11px;padding:0 6px 9px;color:#fff}
.ld-chip{flex:none;width:58px;height:58px;background:var(--ld-c);box-shadow:inset 0 3px 0 rgba(255,255,255,.35),inset 0 -5px 0 rgba(0,0,0,.28);clip-path:polygon(9px 0,calc(100% - 9px) 0,100% 9px,100% calc(100% - 9px),calc(100% - 9px) 100%,9px 100%,0 calc(100% - 9px),0 9px);display:grid;place-items:center}
.ld-chip svg{width:40px;height:40px;fill:var(--ld-i)}
.ld-name{font:900 clamp(31px,9.2vw,46px)/.92 var(--display,Grenze,Georgia,serif);letter-spacing:-.005em;text-shadow:0 2px 0 #07383c,0 3px 0 #07383c,2px 2px 0 #07383c,-2px 1px 0 #07383c,0 0 16px rgba(4,30,34,.75)}
.ld-win{font-size:20px;font-weight:800;color:#ffe08a;text-shadow:0 1px 3px #04262a,0 0 9px #04262a,0 0 2px #04262a;margin-bottom:3px}
.ld-long{font-size:clamp(25px,7.7vw,46px)}
.ld-title{font-size:18px;font-weight:700;line-height:1.15;margin-top:5px;text-shadow:0 1px 3px #04262a,0 0 9px #04262a,0 0 2px #04262a}
.ld-slab{background:linear-gradient(#f8fbf5,#e2e9e1 26px);box-shadow:inset 0 3px 0 #fff,inset 0 -5px 0 #c6d1c8;clip-path:polygon(12px 0,calc(100% - 12px) 0,100% 12px,100% calc(100% - 12px),calc(100% - 12px) 100%,12px 100%,0 calc(100% - 12px),0 12px);padding:15px 18px 14px}
.ld-line{min-height:51px;text-wrap:pretty}.ld-line i{font-style:normal;visibility:hidden}
.ld-go{display:flex;align-items:center;justify-content:flex-end;gap:7px;margin-top:5px;font-size:17px;font-weight:800;color:#0d5558;opacity:.0;transition:opacity .3s}
.ld-go.ld-on{opacity:1}.ld-go svg{width:16px;height:16px;fill:currentColor;animation:ld-nudge 1.3s ease-in-out infinite}
@keyframes ld-nudge{50%{transform:translateX(5px)}}
.ld-flag{position:absolute;inset:0;background:linear-gradient(180deg,rgba(255,255,255,.13),rgba(0,0,0,.30)),var(--ld-c)}
.ld-cloth{position:absolute;left:50%;top:-4%;width:min(74vw,54vh);height:72%;transform:translateX(-50%);display:block}
@media (orientation:landscape){.ld-say{left:auto;right:max(18px,env(safe-area-inset-right));width:min(50vw,560px);margin:0}.ld-cloth{left:30%}.ld-name{font-size:clamp(31px,4vw,54px)}.ld-shade{background:linear-gradient(90deg,rgba(10,20,24,0) 45%,rgba(10,22,26,.5))}}
@media (orientation:landscape) and (min-height:600px){.ld-say{bottom:9vh}.ld-root{font-size:22px}}
.ld-still .ld-card,.ld-still .ld-say{transition:opacity .4s;transform:none}.ld-still .ld-card.ld-up{opacity:0}.ld-still .ld-card svg,.ld-still .ld-go svg{animation:none}`;
let styled = false;
function style() { if (styled) return; styled = true; const s = document.createElement('style'); s.id = 'ld-style'; s.textContent = CSS; document.head.appendChild(s); }
const inkFor = id => id === 'gold' || id === 'aksum' || id === 'han' || id === 'mongol' ? '#3a1c10' : '#fff3da';
const svg = id => `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${EMBOF(id)}"/></svg>`;
const el = (c, p, h) => { const e = document.createElement('div'); e.className = c; if (h) e.innerHTML = h; if (p) p.appendChild(e); return e; };

// Runs generator work in short slices so the opening card stays smooth.
let current = null;
function meet(o = {}) {
  return new Promise(done => {
    const id = String(o.people || ''), known = !!DATA[id], D = DATA[id] || { name: o.name || 'A new ruler', title: o.title || '', lines: { meet: 'We have watched your fires from across the water. Now we meet.' } }, mood = moodOf(o.stance, o.moment), line = o.line || D.lines[D.lines[mood] ? mood : 'meet'], still = !!o.reduced;
    let stage = null, play = null, raf = 0, dead = false, gen = null, flat = null, shown = -1, doneLine = false, tune = null, born = performance.now(), last = 0, cardUp = false, tm = [], slow = 0, wantDone = false;
    const later = (f, ms) => { const q = setTimeout(() => { if (!dead) safe(f); }, ms); tm.push(q); };
    const safe = f => { try { return f(); } catch (e) { fail(e); } };
    if (current) try { current.end(); } catch (e) { }
    let R, card, say, lineEl, go, canvas, foc = document.activeElement;
    const finish = () => { if (dead) return; dead = true; current = current === me ? null : current; cancelAnimationFrame(raf); tm.forEach(clearTimeout); try { removeEventListener('keydown', onKey, true); removeEventListener('resize', onSize); if (tune) tune(); } catch (e) { } fading++; const bye = () => { fading--; try { if (stage) { stage.onlost = null; stage.dispose(); } } catch (e) { } stage = play = gen = null; try { R && R.remove(); } catch (e) { } try { foc && foc.focus && foc.focus({ preventScroll: true }); } catch (e) { } }; if (R && R.isConnected) { R.classList.add('ld-out'); setTimeout(() => { bye(); done(); }, 340); } else { bye(); done(); } };
    const fail = e => { if (dead) return; try { console.warn('Leaders: ' + (e && e.stack || e)); } catch (_) { } if (flat) return finish(); cancelAnimationFrame(raf); raf = 0; try { if (stage) { stage.onlost = null; stage.dispose(); dropEngine(); } } catch (_) { } stage = play = gen = null; try { flatScene(); } catch (_) { finish(); } };
    const lines = n => { n = clamp(n, 0, line.length) | 0; if (n === shown) return; shown = n; lineEl.firstChild.textContent = line.slice(0, n); lineEl.lastChild.textContent = line.slice(n); if (n >= line.length && !doneLine) { doneLine = true; go.classList.add('ld-on'); } };
    const speakTo = (sc, t) => { let n = 0; while (n < sc.at.length && sc.at[n] <= t) n++; lines(t >= sc.t1 ? line.length : n); };
    const tap = e => { if (e) { e.preventDefault(); e.stopPropagation(); } if (performance.now() - born < 180) return; if (doneLine) return finish(); wantDone = true; say.classList.add('ld-on'); if (play && play.sc && cardUp) { const t = max(play.t, play.sc.t0); if (play.t < play.sc.t0) play.jump(t); play.sc.t1 = play.sc.at.length ? min(play.sc.t1, play.t + .15) : 0; } lines(line.length); if (tune && tune.soft) tune.soft(); };
    const onKey = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(); } else if (e.key === 'Enter' || e.key === ' ') { if (!e.repeat) tap(e); else { e.preventDefault(); e.stopPropagation(); } } else if (e.key !== 'Tab') e.stopPropagation(); else e.preventDefault(); };
    const dpr = () => min(root.devicePixelRatio || 1, 2) * [1, .8, .62, .5][slow];
    const onSize = () => { if (stage) safe(() => { const w = R.clientWidth, h = R.clientHeight; stage.D = distFor(w / h); stage.size(w, h, dpr()); if (still && play && cardUp) play.frame(); }); };
    // Cloth and emblem alone: used if 3D is missing or a ruler has no scene yet.
    const flatScene = () => { if (canvas) canvas.remove(); flat = el('ld-flag'); R.insertBefore(flat, R.firstChild); const c = document.createElement('canvas'); c.className = 'ld-cloth'; c.width = 480; c.height = 720; flat.appendChild(c); const x = c.getContext('2d'), src = document.createElement('canvas'); src.width = 480; src.height = 720; const s = src.getContext('2d'), ink = inkFor(id); s.fillStyle = PEOPLE[id] || '#0d5558'; s.fillRect(0, 0, 480, 720); s.strokeStyle = s.fillStyle = ink; s.lineWidth = 12; s.strokeRect(24, 0, 432, 690); emblem(s, id, 240, 330, 290); strokes(s, 480, 720, .8, 3); const sc = script(line, .9); card.classList.add('ld-up'); cardUp = true; say.classList.add('ld-on'); const t0 = performance.now();
      const draw = t => { x.clearRect(0, 0, 480, 720); for (let i = 0; i < 48; i++) { const a = i / 47, w = still ? 0 : sin(t * 1.8 - a * 6) * 10 * (.3 + a), k = still ? 0 : cos(t * 1.8 - a * 6); x.drawImage(src, i * 10, 0, 10, 720, i * 10, 14 + w, 10.5, 690); x.fillStyle = k > 0 ? `rgba(255,255,255,${k * .10})` : `rgba(0,0,0,${-k * .18})`; x.fillRect(i * 10, 14 + w, 10.5, 690); } }; const loop = () => { if (dead) return; const t = (performance.now() - t0) / 1000; draw(t); speakTo(sc, wantDone ? 99 : still ? 99 : t); if (!still) raf = requestAnimationFrame(loop); }; loop(); };
    const music = () => { if (o.audio && o.audio.ctx && WHO[id]) try { tune = motif(o.audio, WHO[id].motif, mood); } catch (e) { } };
    const reveal = () => { if (dead || flat) return; cardUp = true; card.classList.add('ld-up'); born = performance.now() - 400; music(); if (still) { play.t = play.sc.t1 + 1; play.sc.t1 = play.sc.t0; play.step(.001); play.frame(); say.classList.add('ld-on'); lines(line.length); if (debug) return; } last = performance.now(); };
    let avg = 0, cnt = 0; const debug = !!o.manual;
    const tick = now => {
      if (dead || flat) return; raf = 0; safe(() => {
        if (gen) { const t0 = performance.now(); let q; do q = gen.next(); while (!q.done && q.value !== 1 && performance.now() - t0 < 9); if (q.done) { gen = null; play.start(line); play.step(.001); play.frame(); me.ready = performance.now(); later(reveal, max(50, 500 - (performance.now() - born))); } }
        else if (cardUp && !debug) { let dt = min(.5, max(.001, (now - last) / 1000)); const raw = now - last; last = now; if (raw < 1000 && raw > 0) { avg += (raw - avg) * (raw > 100 ? .25 : .08); if (++cnt > (avg > 100 ? 4 : 30) && avg > 25 && slow < 3) { slow++; cnt = 0; avg = 16; onSize(); } } const pace = () => lerp(2.2, 1, ss(play.sc.t0 - .4, play.sc.t0 + .1, play.t)); while (dt > .018) { play.step(pace() / 60); dt -= 1 / 60; } play.step(max(.001, dt * pace())); if (play.t > play.sc.t0 - .7) say.classList.add('ld-on'); speakTo(play.sc, play.t); play.frame(); }
        if (!dead && !(debug && cardUp) && !(still && cardUp)) raf = requestAnimationFrame(tick);
      });
    };
    const me = current = { end: finish, at(t) { while (play.t < t - .001) play.step(min(1 / 30, t - play.t)); if (play.t > play.sc.t0 - .7) say.classList.add('ld-on'); speakTo(play.sc, play.t); play.frame(); return play.t; }, get up() { return cardUp; }, get play() { return play; }, born };
    try {
      style(); R = el('ld-root' + (still ? ' ld-still' : '')); R.style.setProperty('--ld-c', PEOPLE[id] || '#0d5558'); R.style.setProperty('--ld-i', inkFor(id)); R.tabIndex = -1; R.setAttribute('role', 'dialog'); R.setAttribute('aria-modal', 'true'); R.setAttribute('aria-label', `${D.name}, ${D.title}. ${line} Tap to continue.`);
      el('ld-shade', R); card = el('ld-card', R, svg(id)); say = el('ld-say', R); const w = el('ld-who', say); el('ld-chip', w, svg(id)); const nm = el('', w); if (mood === 'win') el('ld-win', nm).textContent = 'Victory'; const nn = el('ld-name' + (D.name.length > 14 ? ' ld-long' : ''), nm); nn.textContent = D.name; el('ld-title', nm).textContent = D.title; const sl = el('ld-slab', say); lineEl = el('ld-line', sl, '<span></span><i></i>'); lineEl.lastChild.textContent = line; go = el('ld-go', sl, '<span>Continue</span><svg viewBox="0 0 24 24"><path d="M8 3L17 12L8 21L5 18L11 12L5 6Z"/></svg>');
      document.body.appendChild(R); R.addEventListener('click', tap); for (const n of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove', 'wheel']) R.addEventListener(n, e => e.stopPropagation(), { passive: true }); addEventListener('keydown', onKey, true); addEventListener('resize', onSize); try { R.focus({ preventScroll: true }); } catch (e) { } R.offsetWidth; R.classList.add('ld-in');
      if (!WHO[id] || !T3 || o.flat) { later(() => { flatScene(); music(); }, 620); return; }
      later(() => { stage = new Stage(); stage.onlost = () => { if (!dead) fail('context lost'); }; canvas = stage.canvas; canvas.className = 'ld-gl'; canvas.setAttribute('aria-hidden', 'true'); R.insertBefore(canvas, R.firstChild); onSize(); play = new Play(stage, id, mood); gen = play.build(); raf = requestAnimationFrame(tick); }, 60);
      later(() => { if (!cardUp && !flat) fail('too slow to open'); }, o.manual ? 60000 : 12000);
    } catch (e) { fail(e); }
  });
}

/* ---------- music: one short phrase each ---------- */
function motif(a, m, mood) {
  const x = a.ctx, out = x.createGain(), t0 = x.currentTime + .05, beat = 60 / m.bpm, kill = [], low = mood === 'war' || mood === 'cold' || mood === 'demand' || mood === 'lose', win = mood === 'win'; if (win) m = { ...m, notes: [...m.notes, ...m.notes.map(([b, n, d]) => [b, n + 12, d]), ...m.notes.map(([b, n, d]) => [b + 6.5, n + 12, d]), ...m.notes.slice(-2).map(([b, n]) => [b + 6.5, n, 3])], drum: [0, 1, 2, 3, 4, 5, 6, 6.5, 7.5, 8.5, 9.5, 10.5, 11.5, 12.5] }; out.gain.value = .0001; out.gain.exponentialRampToValueAtTime(low ? .36 : .42, t0 + .1); out.connect(a.out || x.destination); const lp = x.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = low ? 1300 : 3200; lp.connect(out); const hz = n => 220 * pow(2, (n + (m.key || 0) + (low ? -5 : 0)) / 12);
  const osc = (type, f, t, at, d, v, det = 0) => { const o = x.createOscillator(), g = x.createGain(); o.type = type; o.frequency.value = f; o.detune.value = det; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(lp); o.start(t); o.stop(t + d + .05); kill.push(o); return o; };
  const V_ = { brass: (f, t, d, v) => { osc('sawtooth', f, t, .05, d + .3, v * .5, -5); osc('sawtooth', f, t, .06, d + .3, v * .4, 6); osc('triangle', f / 2, t, .04, d + .3, v * .7); }, pluck: (f, t, d, v) => { osc('triangle', f, t, .004, 1.3, v); osc('sawtooth', f * 2.003, t, .003, .35, v * .22); }, reed: (f, t, d, v) => { const o = osc('square', f, t, .06, d + .25, v * .32), l = x.createOscillator(), g = x.createGain(); l.frequency.value = 5.6; g.gain.value = f * .012; l.connect(g); g.connect(o.frequency); l.start(t); l.stop(t + d + .3); kill.push(l); osc('triangle', f, t, .05, d + .25, v * .6); }, flute: (f, t, d, v) => { const o = osc('sine', f, t, .07, d + .3, v * 1.1), l = x.createOscillator(), g = x.createGain(); l.frequency.value = 5; g.gain.value = f * .009; l.connect(g); g.connect(o.frequency); l.start(t); l.stop(t + d + .3); kill.push(l); osc('triangle', f * 2, t, .05, d + .2, v * .14); }, bell: (f, t, d, v) => { [1, 2.02, 2.94, 4.1].forEach((k, i) => osc('sine', f * k, t, .003, 2.2 / (i + 1), v * [.8, .4, .24, .12][i])); }, bow: (f, t, d, v) => { osc('sawtooth', f, t, .12, d + .4, v * .42, 4); osc('sawtooth', f * 1.002, t, .14, d + .4, v * .32, -7); }, mallet: (f, t, d, v) => { osc('sine', f, t, .003, .9, v * 1.1); osc('sine', f * 3.9, t, .002, .16, v * .35); osc('square', f, t, .002, .10, v * .12); } };
  for (const [b, n, d] of m.notes) V_[m.wave](hz(n), t0 + b * beat, (d || .8) * beat, .30); for (const n of m.drone || []) osc('triangle', hz(n), t0, .5, beat * 6.5, .15); if (m.drone2) V_[m.wave2 || 'bell'](hz(m.drone2), t0 + 4 * beat, 1, .2);
  for (const b of m.drum || []) { const t = t0 + b * beat, o = osc('sine', 120, t, .004, .34, .55); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(48, t + .2); }
  const stop = () => { const n = x.currentTime; try { out.gain.cancelScheduledValues(n); out.gain.setValueAtTime(max(.0001, out.gain.value), n); out.gain.exponentialRampToValueAtTime(.0001, n + .3); } catch (e) { } setTimeout(() => { for (const o of kill) try { o.stop(); } catch (e) { } try { out.disconnect(); } catch (e) { } }, 380); }; return stop;
}

/* ---------- portraits: painted once per person, mood and size, then reused ---------- */
const SHOTS = {}, waiting = []; let busy = 0, fading = 0;
const sizeOf = cv => max(cv.width, cv.height) <= 170 ? 192 : 384, shotFor = (id, mood, z) => SHOTS[id + mood + z] || SHOTS[id + mood + 384];
function drawShot(cv, id, mood) {
  const c = cv.getContext('2d'), w = cv.width, h = cv.height, s = shotFor(id, mood, sizeOf(cv)), q = min(w, h); c.clearRect(0, 0, w, h); if (s) { c.imageSmoothingQuality = 'high'; const small = q < 110, z = small ? .78 : 1, k = s.width * z, r = w / h; let sw = k, sh = k; if (r < 1) sw = k * r; else sh = k / r; c.drawImage(s, (s.width - sw) / 2, small ? s.height * .03 : 0, sw, sh, 0, 0, w, h); return true; }
  c.fillStyle = PEOPLE[id] || '#0d5558'; c.fillRect(0, 0, w, h); c.fillStyle = inkFor(id); emblem(c, id, w / 2, h / 2, q * .6); return false;
}
function portrait(cv, id, mood) {
  mood = mood === 'calm' ? mood : moodOf(mood); mood = mood === 'war' || mood === 'cold' || mood === 'demand' ? 'cold' : mood === 'warm' || mood === 'deal' || mood === 'win' || mood === 'truce' ? 'warm' : 'calm';
  try { cv._ld = id + mood; if (drawShot(cv, id, mood) || !WHO[id] || !T3) return; waiting.push([cv, id, mood]); if (!busy) { busy = 1; setTimeout(shoot, 30); } } catch (e) { }
}
function shoot() {
  let st = null, gen = null, play = null, id = null; const drop = () => { try { st && st.dispose(); } catch (e) { } st = play = gen = id = null; }, stop = () => { drop(); busy = 0; };
  const hand = () => { for (let i = waiting.length - 1; i >= 0; i--) { const [cv, w, m] = waiting[i]; if (cv._ld !== w + m) waiting.splice(i, 1); else if (shotFor(w, m, sizeOf(cv))) { waiting.splice(i, 1); try { drawShot(cv, w, m); } catch (e) { } } } };
  const step = () => { try {
    if (current || fading) return setTimeout(step, 300); hand(); if (!waiting.length) return stop(); if (st && st.eng !== ENG) drop();
    const next = waiting.find(w => w[1] === id) || waiting[0]; if (next[1] !== id) { drop(); id = next[1]; st = new Stage(); st.D = 9.6; st.size(384, 384, 1); play = new Play(st, id, next[2]); gen = play.build(true); }
    if (gen) { const t0 = performance.now(); let q; do q = gen.next(); while (!q.done && q.value !== 1 && performance.now() - t0 < 6); if (q.done) gen = null; }
    else { const m = next[2], z = sizeOf(next[0]); st.eng.user = st; st.size(z, z, 1); play.mood = m; play.lighting(); play.start(''); play.sc.t0 = play.sc.t1 = 0; play.t = 30; play.blinkT = -9; play.nextBlink = 99; play.dart = [0, 0]; play.nextDart = 99; play.jump(30); play.step(.001); play.frame(); const k = document.createElement('canvas'); k.width = k.height = z; k.getContext('2d').drawImage(st.canvas, 0, 0); SHOTS[id + m + z] = k; hand(); }
    root.requestAnimationFrame && !document.hidden ? requestAnimationFrame(step) : setTimeout(step, 16); } catch (e) { try { console.warn('Leaders portrait: ' + (e && e.stack || e)); } catch (_) { } waiting.length = 0; stop(); } };
  step();
}

/* ---------- getting ready early: shaders first, then skulls, in idle slices ---------- */
// Small faces for offers, demands and the rivals list, made before they are first asked for.
const asked = new Set(), sketch = id => { for (const m of ['calm', 'cold', 'warm']) { const c = document.createElement('canvas'); c.width = c.height = 144; portrait(c, id, m); } };
const ahead = []; let warming = 0, warmed = 0;
function* warmUp() {
  const st = new Stage(); try { st.D = 9; st.size(8, 8, 1); const K = () => new Part().ell(0, 0, 0, 1, 1, 1, { nu: 6, nv: 4 }), tile = () => st.tex(8, 8, (c, w, h) => { c.fillStyle = '#888'; c.fillRect(0, 0, w, h); });
    st.add(K(), {}); st.add(K(), { face: 1 }); st.add(K(), { tex: tile() }); st.paint(-7, () => { }, { brush: 0 }); st.paint(-6, () => { }, { brush: 0, alpha: 1 }); dust(st, 2); st.light(WHO.crimson.light); yield* st.flush(); yield* st.ready(); } finally { st.dispose(); }
}
function preload(id) {
  try {
    if (!WHO[id] || !T3) return; if (!warmed) { warmed = 1; ahead.push(warmUp()); } if (!HEADS[id]) ahead.push((function* () { if (!HEADS[id]) { const h = yield* headBase({ ...FACE0, ...WHO[id].face }); HEADS[id] = HEADS[id] || h; } })()); if (!asked.has(id)) { asked.add(id); ahead.push((function* () { sketch(id); })()); }
    if (warming || !ahead.length) return; warming = 1; const later = f => root.requestIdleCallback ? requestIdleCallback(f, { timeout: 600 }) : setTimeout(f, 30);
    const go = () => { if (current || fading) return setTimeout(go, 400); const t0 = performance.now(); let q; try { do q = ahead[0].next(); while (!q.done && q.value !== 1 && performance.now() - t0 < 5); } catch (e) { q = { done: true }; } if (q.done) ahead.shift(); if (ahead.length) later(go); else warming = 0; }; later(go);
  } catch (e) { }
}

root.Leaders = { DATA, meet, portrait, preload, moments: ['meet', 'warm', 'cold', 'war', 'deal', 'truce', 'demand', 'win', 'lose'], get _now() { return current; }, _shots: SHOTS, _busy: () => busy || warming, _keys: () => ENG && [...ENG.keep.keys()].map(k => k.length + k.slice(-90)) };
})(typeof window !== 'undefined' ? window : globalThis);
