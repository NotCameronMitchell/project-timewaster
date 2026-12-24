// High-detail figures. ART.people[name] and ART.fiends[name] are {down, up, side} lists of frames
// (side faces right); ART.creatures[id] is the fight portrait. Frame format: see Stage.figure.
// This stub blows up the original sprites so the views have something to stand on.

const ART = (() => {
  function fromSurface(s, ppu) {
    const mk = () => { const c = document.createElement('canvas'); c.width = s.w; c.height = s.h; return c; };
    const color = mk(), normal = mk(), a = color.getContext('2d'), b = normal.getContext('2d'), ia = a.createImageData(s.w, s.h), ib = b.createImageData(s.w, s.h);
    const h = (x, y) => { const c = s.get(x, y); return c > 15 ? 0 : 1 + hex(NIGHT[c]).reduce((p, q) => p + q, 0) / 1200; };
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
      const i = (y * s.w + x) * 4, c = s.get(x, y); if (c < 16) { const [r, g, bl] = hex(NIGHT[c]); ia.data.set([r, g, bl, 255], i); }
      const nx = h(x - 1, y) - h(x + 1, y), ny = h(x, y + 1) - h(x, y - 1), l = Math.hypot(nx, ny, 1.4); ib.data.set([128 + 127 * nx / l, 128 + 127 * ny / l, 128 + 127 * 1.4 / l, 255], i);
    }
    a.putImageData(ia, 0, 0); b.putImageData(ib, 0, 0); return {w: s.w, h: s.h, color, normal, glow: null, ppu};
  }
  const same = f => ({down: f, up: f, side: f});
  const people = {hero: {}}; for (const d in heroFrames) people.hero[d] = heroFrames[d].map(s => fromSurface(s, 13));
  for (const k in PEOPLE) people[k] = same([fromSurface(PEOPLE[k], 13)]);
  const fiends = {}; for (const k in FIENDS) fiends[k] = same([fromSurface(FIENDS[k], FIENDS[k].w > 20 ? 15 : 13)]);
  const creatures = {}; for (const k in PORTRAIT) creatures[k] = fromSurface(PORTRAIT[k], 36);
  return {people, fiends, creatures, fromSurface};
})();
