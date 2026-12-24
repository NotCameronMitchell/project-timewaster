// Input, and the knitted panel all words appear on. say() and choose() are awaited by the story code.

const held = new Set();
let onPress = null, clock = 0;
const waits = [];
const frames = n => new Promise(r => waits.push({at: clock + n, r}));
function tickWaits() { for (let i = waits.length; i--;) if (waits[i].at <= clock) waits.splice(i, 1)[0].r(); }

const PANEL_Y = 108;
const KNIT = ['#...#...', '.#.#.#.#', '..#...#.', '.#.#.#.#', '#...#...'];
let panel = null;

function press(key) { Sound.wake(); if (onPress) onPress(key); }

function knitPanel(s) {
  s.rect(0, PANEL_Y, W, H - PANEL_Y, 'o').rect(0, PANEL_Y, W, 7, 'r').rect(0, PANEL_Y - 1, W, 1, 'k');
  for (let x = 0; x < W; x++) for (let y = 0; y < 5; y++) if (KNIT[y][x % 8] === '#') s.px(x, PANEL_Y + 1 + y, 'w');
}
function drawPanel(s) {
  if (!panel) return;
  knitPanel(s);
  if (panel.name) {
    const w = textWidth(panel.name, BLACK) + 10;
    s.rect(5, PANEL_Y - 15, w, 18, 'k').rect(6, PANEL_Y - 14, w - 2, 16, 'o');
    text(s, panel.name, 11, PANEL_Y - 16, 'y', BLACK);
  }
  let left = Math.floor(panel.shown);
  panel.lines.forEach((l, i) => { text(s, l.slice(0, Math.max(0, left)), 9, PANEL_Y + 11 + i * 12, 'w'); left -= l.length; });
  if (panel.options && panel.done) {
    const cols = panel.cols, cw = Math.floor((W - 16) / cols), top = PANEL_Y + 12 + panel.lines.length * 12;
    panel.options.forEach((o, i) => {
      const x = 17 + i % cols * cw, y = top + Math.floor(i / cols) * 12;
      if (i === panel.sel) text(s, '>', x - 9 + (clock >> 4 & 1), y, 'y');
      text(s, o, x, y, i === panel.sel ? 'y' : 'p');
    });
  } else if (panel.done && !panel.auto && clock & 16) text(s, '>', W - 12, H - 12, 'y');
}
function tickPanel() {
  if (!panel || panel.done) return;
  const before = panel.shown | 0; panel.shown += .9;
  if ((panel.shown | 0) !== before && (panel.shown | 0) % 3 === 0) Sound.fx('blip');
  if (panel.shown >= panel.total) panel.done = true;
}
function open(lines, extra = {}) { panel = {lines, shown: 0, total: lines.reduce((a, l) => a + l.length, 0), done: false, ...extra}; }

async function say(str, name) {
  const lines = wrap(str, W - 22);
  for (let i = 0; i < lines.length; i += 3) {
    open(lines.slice(i, i + 3), {name});
    await new Promise(r => onPress = k => { if (k !== 'a' && k !== 'b') return; if (!panel.done) { panel.shown = 1e4; panel.done = true; } else r(); });
  }
  panel = null; onPress = null;
}
// a line that shows itself out
async function flash(str, hold = 44) { const l = wrap(str, W - 22); open(l, {auto: true}); panel.shown = 1e4; panel.done = true; await frames(hold); }

function choose(str, options, {cols = options.length > 3 ? 2 : 1, cancel = false, name, sel = 0} = {}) {
  open(str ? wrap(str, W - 22) : [], {options, cols, sel, name});
  return new Promise(r => onPress = k => {
    if (!panel.done) { panel.shown = 1e4; panel.done = true; return; }
    const n = options.length, step = {left: -1, right: 1, up: -cols, down: cols}[k];
    if (step) { const to = panel.sel + step; if (to >= 0 && to < n) { panel.sel = to; Sound.fx('blip'); } }
    else if (k === 'a') { const v = panel.sel; panel = null; onPress = null; Sound.fx('ok'); r(v); }
    else if (k === 'b' && cancel) { panel = null; onPress = null; Sound.fx('no'); r(-1); }
  });
}
