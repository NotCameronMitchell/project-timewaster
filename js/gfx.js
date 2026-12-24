// Everything is drawn into a 240x160 buffer of palette indexes, sixteen colours, no alpha.
// Light is not a gradient: each pixel is pushed down a colour ramp through a Bayer matrix.

const W = 240, H = 160, NONE = 255;
const KEYS = 'knbswegloryatufp';
const NIGHT = ['#0c1015', '#1b2a3c', '#3c5a78', '#87a5b4', '#e2ebe1', '#13302b', '#2d6449', '#7f9f54',
               '#571425', '#bd2b39', '#f5cf6b', '#b5762f', '#704431', '#38211f', '#dc9f7c', '#cdbb94'];
const DAWN  = ['#241a2b', '#574a6e', '#a07f98', '#eab9a4', '#fff0d2', '#2a3f3a', '#4a7a55', '#a3b765',
               '#7a2338', '#d6434a', '#ffe08a', '#d18f43', '#8a5a43', '#54343a', '#efb68f', '#e6d3a8'];
const C = {};
[...KEYS].forEach((k, i) => C[k] = i);

// what each colour becomes one step further from the candle
const DARKER = new Uint8Array(256).fill(NONE);
for (const [a, b] of ['kk', 'nk', 'bn', 'sb', 'ws', 'ek', 'ge', 'lg', 'ok', 'ro', 'ya', 'at', 'tu', 'uk', 'ft', 'pt']) DARKER[C[a]] = C[b];
const RAMP = [0, 1, 2, 3].map(steps => Uint8Array.from({length: 256}, (_, c) => {
  for (let k = 0; k < steps && c < 16; k++) c = DARKER[c];
  return c;
}));

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);

class Surface {
  constructor(w, h, fill = NONE) { this.w = w; this.h = h; this.d = new Uint8Array(w * h).fill(fill); }
  clear(c) { this.d.fill(typeof c === 'string' ? C[c] : c); return this; }
  px(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c === '.' ? NONE : C[c]; return this; }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : NONE; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c); return this; }
  ell(cx, cy, rx, ry, c) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) this.px(x, y, c);
    return this;
  }
  poly(p, c) {
    const ys = p.filter((_, i) => i % 2), n = p.length / 2;
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
      const hit = [];
      for (let i = 0; i < n; i++) {
        const x0 = p[i * 2], y0 = p[i * 2 + 1], j = (i + 1) % n, x1 = p[j * 2], y1 = p[j * 2 + 1];
        if ((y0 <= y + .5) !== (y1 <= y + .5)) hit.push(x0 + (y + .5 - y0) / (y1 - y0) * (x1 - x0));
      }
      hit.sort((a, b) => a - b);
      for (let i = 0; i + 1 < hit.length; i += 2) for (let x = Math.round(hit[i]); x < Math.round(hit[i + 1]); x++) this.px(x, y, c);
    }
    return this;
  }
  line(x0, y0, x1, y1, c, t = 1) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= n; i++) this.dot(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, t, c);
    return this;
  }
  dot(x, y, t, c) { if (t <= 1) this.px(Math.round(x), Math.round(y), c); else this.ell(Math.round(x), Math.round(y), t / 2, t / 2, c); }
  // quadratic curve that tapers from t0 to t1 pixels
  curve(x0, y0, cx, cy, x1, y1, c, t0 = 1, t1 = t0) {
    for (let i = 0; i <= 60; i++) {
      const t = i / 60, u = 1 - t;
      this.dot(u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1, t0 + (t1 - t0) * t, c);
    }
    return this;
  }
  outline(c) {
    const src = this.d.slice(), at = (x, y) => x < 0 || y < 0 || x >= this.w || y >= this.h ? NONE : src[y * this.w + x];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++)
      if (at(x, y) === NONE && (at(x - 1, y) < 16 || at(x + 1, y) < 16 || at(x, y - 1) < 16 || at(x, y + 1) < 16)) this.px(x, y, c);
    return this;
  }
  // round a flat drawing off: f(x, y) gives 0 (lit) .. 3 (gone)
  shade(f) {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const i = y * this.w + x; if (this.d[i] > 15) continue;
      const v = Math.floor(f(x, y) + BAYER[(y & 3) * 4 + (x & 3)]);
      if (v > 0) this.d[i] = RAMP[Math.min(3, v)][this.d[i]];
    }
    return this;
  }
  blit(s, x, y, {flip = false, solid = null, rows = s.h} = {}) {
    x = Math.round(x); y = Math.round(y);
    for (let j = 0; j < rows; j++) {
      const Y = y + j; if (Y < 0 || Y >= this.h) continue;
      for (let i = 0; i < s.w; i++) {
        const X = x + i; if (X < 0 || X >= this.w) continue;
        const v = s.d[j * s.w + (flip ? s.w - 1 - i : i)];
        if (v !== NONE) this.d[Y * this.w + X] = solid === null ? v : C[solid];
      }
    }
    return this;
  }
}

function sprite(rows, swap = {}) {
  const s = new Surface(rows[0].length, rows.length);
  rows.forEach((r, y) => [...r].forEach((c, x) => { c = swap[c] || c; if (c !== '.') s.px(x, y, c); }));
  return s;
}

// lights: [x, y, radius]. ambient 0..1 is how bright the unlit world is.
function relight(s, lights, ambient, y0 = 0, y1 = s.h) {
  for (let y = y0; y < y1; y++) for (let x = 0; x < s.w; x++) {
    let lv = ambient;
    for (const [lx, ly, r] of lights) {
      const dx = x - lx, dy = (y - ly) * 1.15, d2 = dx * dx + dy * dy;
      if (d2 < r * r) lv += 1.25 * (1 - Math.sqrt(d2) / r);
    }
    const v = Math.min(3, Math.floor(lv * 3 + BAYER[(y & 3) * 4 + (x & 3)]));
    if (v < 3) { const i = y * s.w + x; s.d[i] = RAMP[3 - v][s.d[i]]; }
  }
}

function textWidth(str, font = BODY) { let w = 0; for (const ch of str) w += (font[ch] || font['?'])[0]; return w; }
function text(s, str, x, y, c = 'w', font = BODY) {
  for (const ch of str) {
    const g = font[ch] || font['?'];
    for (let r = 1; r < g.length; r++) for (let b = g[r], i = 0; b; b >>= 1, i++) if (b & 1) s.px(x + i, y + r - 1, c);
    x += g[0];
  }
}
function centred(s, str, y, c, font) { text(s, str, Math.round((W - textWidth(str, font)) / 2), y, c, font); }
function wrap(str, width) {
  const out = [];
  for (const para of str.split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const next = line ? line + ' ' + word : word;
      if (textWidth(next) > width) { out.push(line); line = word; } else line = next;
    }
    out.push(line);
  }
  return out;
}

const screen = new Surface(W, H, 0);
let PAL = new Uint32Array(16), ctx2d, image, image32;
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function mixPalette(t) { // 0 night, 1 dawn
  for (let i = 0; i < 16; i++) {
    const a = hex(NIGHT[i]), b = hex(DAWN[i]), m = a.map((v, k) => Math.round(v + (b[k] - v) * t));
    PAL[i] = 0xff000000 | m[2] << 16 | m[1] << 8 | m[0];
  }
}
function present() {
  for (let i = 0; i < screen.d.length; i++) image32[i] = PAL[screen.d[i]];
  ctx2d.putImageData(image, 0, 0);
}
function openScreen(canvas) {
  canvas.width = W; canvas.height = H;
  ctx2d = canvas.getContext('2d'); image = ctx2d.createImageData(W, H); image32 = new Uint32Array(image.data.buffer);
  mixPalette(0);
}

function random(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
