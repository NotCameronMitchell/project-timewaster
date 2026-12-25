// Sound for Pangaea Rising. Everything is synthesised; nothing is loaded.
(function (root) {
  'use strict';
  const KEY = 'pangaea-rising-muted';
  let ctx = null, master, fx, bed, echo, noiseBuf, timer = 0, muted = false, sea = 0;
  let surf, surfGain, wind, windGain;
  try { muted = localStorage.getItem(KEY) === '1'; } catch (e) { /* private mode */ }

  const rnd = (a, b) => a + Math.random() * (b - a);

  function start() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return;
    try { ctx = new AC(); } catch (e) { return; }
    const comp = ctx.createDynamicsCompressor();
    comp.connect(ctx.destination);
    master = gain(muted ? 0 : 0.8, comp);
    fx = gain(0.9, master);
    bed = gain(0.55, master);
    // One feedback delay gives the plucked notes a sense of open space.
    echo = gain(0.35, master);
    const d = ctx.createDelay(1), fb = gain(0.42, d), lp = filter('lowpass', 1500, 0.4, fb);
    d.delayTime.value = 0.43; d.connect(lp); d.connect(echo);
    echo.input = d;
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const a = noiseBuf.getChannelData(0);
    let b = 0;
    for (let i = 0; i < a.length; i++) { b = 0.97 * b + 0.03 * (Math.random() * 2 - 1); a[i] = b * 5 + (Math.random() * 2 - 1) * 0.12; }
    ambience();
  }
  function gain(v, to) { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }
  function filter(type, f, q, to) { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; if (to) n.connect(to); return n; }
  function env(t, a, peak, d, to) {
    const g = gain(0, to || fx);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    return g;
  }
  function tone(type, f0, f1, t, a, peak, d, to) {
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + a + d);
    o.connect(env(t, a, peak, d, to)); o.start(t); o.stop(t + a + d + 0.05);
  }
  function hiss(type, f0, f1, q, t, a, peak, d, to) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = filter(type, f0, q, env(t, a, peak, d, to));
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + a + d);
    s.connect(f); s.start(t, Math.random() * 2); s.stop(t + a + d + 0.05);
  }
  function pluck(f, t, v, to) {
    const out = to || fx;
    tone('triangle', f, f * 0.998, t, 0.006, v, 1.5, out);
    tone('sine', f * 2.01, f * 2, t, 0.004, v * 0.35, 0.6, out);
    hiss('bandpass', f * 4, f * 2, 3, t, 0.002, v * 0.4, 0.05, out);
    if (echo) tone('triangle', f, f, t, 0.006, v * 0.5, 0.8, echo.input);
  }
  const N = n => 220 * Math.pow(2, n / 12);

  const KIT = {
    tap: t => { hiss('bandpass', 1700, 900, 2, t, 0.002, 0.3, 0.04); tone('sine', 330, 210, t, 0.002, 0.16, 0.06); },
    move: t => { for (let i = 0; i < 3; i++) hiss('bandpass', 620, 340, 1.4, t + i * 0.11, 0.012, 0.3, 0.09); },
    sail: t => { hiss('lowpass', 500, 1300, 0.7, t, 0.18, 0.34, 0.5); },
    found: t => { hiss('lowpass', 240, 80, 1, t, 0.005, 0.9, 0.35); [0, 7, 12, 16].forEach((n, i) => pluck(N(n), t + 0.12 + i * 0.11, 0.26)); },
    build: t => { [0, 0.13, 0.31].forEach((d, i) => { hiss('bandpass', 1300 + i * 260, 700, 4, t + d, 0.002, 0.55, 0.08); tone('triangle', 190 + i * 30, 120, t + d, 0.002, 0.2, 0.09); }); },
    fight: t => { hiss('lowpass', 1600, 160, 0.8, t, 0.004, 0.9, 0.3); tone('sine', 150, 46, t, 0.004, 0.7, 0.32); [1, 1.47, 2.09].forEach(m => tone('square', 940 * m, 930 * m, t + 0.05, 0.002, 0.035, 0.22)); },
    study: t => [4, 9, 11, 16].forEach((n, i) => pluck(N(n), t + i * 0.09, 0.2)),
    offer: t => { pluck(N(9), t, 0.24); pluck(N(4), t + 0.2, 0.24); },
    war: t => { [0, 0.28, 0.56].forEach(d => { tone('sine', 110, 44, t + d, 0.004, 0.8, 0.4); hiss('lowpass', 420, 120, 1, t + d, 0.004, 0.5, 0.2); }); },
    turn: t => { tone('sine', 196, 98, t, 0.004, 0.4, 0.3); pluck(N(-5), t + 0.05, 0.16); },
    no: t => { tone('triangle', 170, 130, t, 0.004, 0.2, 0.14); },
    ebb: t => {
      hiss('lowpass', 180, 1500, 0.5, t, 2.4, 1.1, 4.8);
      hiss('bandpass', 420, 2300, 0.9, t + 1, 1.8, 0.4, 3.6);
      tone('sine', 62, 31, t, 1.6, 0.6, 4.6);
      [-12, -5, 0, 4].forEach((n, i) => pluck(N(n), t + 4.3 + i * 0.32, 0.22));
    },
    win: t => [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => pluck(N(n), t + i * 0.16, 0.27)),
    lose: t => [7, 3, 0, -5, -12].forEach((n, i) => pluck(N(n), t + i * 0.3, 0.24))
  };

  // Surf, wind and gulls. As the sea falls the surf and gulls fade, wind rises, and the notes thin out.
  function ambience() {
    const mk = (type, f, q) => {
      const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
      const g = gain(0, bed), n = filter(type, f, q, g); s.connect(n); s.start();
      return { f: n, g };
    };
    surf = mk('lowpass', 500, 0.4); surfGain = surf.g;
    wind = mk('bandpass', 380, 2.2); windGain = wind.g;
    let nextWave = 0, nextNote = 4, nextGull = 7, clock = 0, last = 0;
    const scale = [0, 2, 4, 7, 9, 12, 14, 16];
    clearInterval(timer);
    timer = setInterval(() => {
      if (muted || ctx.state !== 'running' || document.hidden) return;
      const dry = Math.min(1, -sea / 3), t = ctx.currentTime + 0.05;
      clock += 0.5;
      if (clock >= nextWave) {
        const len = rnd(3.5, 5.5), top = 0.34 * (1 - 0.7 * dry);
        const g = surfGain.gain, fr = surf.f.frequency;
        g.cancelScheduledValues(t); g.setTargetAtTime(top, t, len * 0.18); g.setTargetAtTime(top * 0.22, t + len * 0.5, len * 0.22);
        fr.setTargetAtTime(rnd(700, 1100), t, len * 0.2); fr.setTargetAtTime(280, t + len * 0.5, len * 0.25);
        windGain.gain.setTargetAtTime(0.03 + 0.17 * dry * rnd(0.6, 1.2), t, 2);
        wind.f.frequency.setTargetAtTime(rnd(280, 620), t, 2);
        nextWave = clock + len;
      }
      if (clock >= nextNote) {
        const n = dry > 0.6 ? 1 : 1 + (Math.random() * 3 | 0);
        for (let i = 0; i < n; i++) {
          last = Math.max(0, Math.min(scale.length - 1, last + (Math.random() * 5 | 0) - 2));
          pluck(N(scale[last] - 12 + (dry > 0.6 ? -3 : 0)), t + i * rnd(0.35, 0.8), rnd(0.07, 0.13), bed);
        }
        nextNote = clock + rnd(4, 8) * (1 + 1.3 * dry);
      }
      if (clock >= nextGull) {
        if (Math.random() > dry) for (let i = 0; i < 2 + (Math.random() * 2 | 0); i++) {
          const f = rnd(1000, 1250);
          tone('triangle', f, f * 0.62, t + i * 0.34, 0.05, 0.022, 0.24, bed);
        }
        nextGull = clock + rnd(12, 26);
      }
    }, 500);
  }

  root.Sound = { out: () => ctx && !muted ? { ctx, out: master } : null,
    start,
    play(name) { if (!ctx || muted || !KIT[name] || ctx.state !== 'running') return; try { KIT[name](ctx.currentTime + 0.01); } catch (e) { /* sound must never stop play */ } },
    setSea(v) { sea = v; },
    get muted() { return muted; },
    toggle() {
      muted = !muted;
      try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch (e) { /* ignore */ }
      if (ctx) master.gain.setTargetAtTime(muted ? 0 : 0.8, ctx.currentTime, 0.05);
      return muted;
    },
    hush(on) { if (ctx) { if (on) ctx.suspend(); else ctx.resume(); } }
  };
})(window);
