// Three voices and a noise burst. The tunes are old carols, long out of copyright.

const Sound = (() => {
  let ac, out, timer, song = null, at = 0, idx = [], muted = false;
  try { muted = localStorage.getItem('long-eve-mute') === '1'; } catch {}
  const N = {C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11};
  const midi = n => 12 * (+n.at(-1) + 1) + N[n[0]] + (n[1] === '#' ? 1 : n[1] === 'b' ? -1 : 0);
  const parse = str => str.trim().split(/\s+/).map(t => { const [n, d] = t.split(':'); return [n === '-' ? null : midi(n), +(d || 1)]; });

  const godRest = 'E4 E4 B4 B4 A4 G4 F#4 E4 D4 E4 F#4 G4 A4 B4:3 E4 E4 B4 B4 A4 G4 F#4 E4 D4 E4 F#4 G4 A4 B4:3 ' +
    'B4 C5 A4 B4 C5 D5 E5 B4 A4 G4 E4 F#4 G4 A4:2 G4 A4 B4:2 C5 B4 B4 A4 G4 F#4 E4:2 G4:.5 F#4:.5 E4 A4:2 G4 A4 B4 C5 D5 E5 B4 A4 G4 F#4 E4:3';
  const bassLine = roots => roots.split(' ').map(r => `${r}2 ${r}3 ${r}2 ${r}3`).join(' ');
  const SONGS = {
    title: {bpm: 76, voices: [['triangle', .16, parse(godRest)], ['sine', .1, parse('E3:4 E3:4 C3:4 D3:4 B2:4 E3:4 E3:4 C3:4 D3:4 B2:4 C3:4 G3:4 C3:4 A2:4 G2:4 C3:4 B2:4 E3:4 A2:4 G2:4 B2:4 E3:3')]]},
    night: {bpm: 104, voices: [
      ['triangle', .1, parse('A#4:1 A4:.5 A#4:.5 G4:1 '.repeat(4) + '-:12 ' + 'A#4:1 A4:.5 A#4:.5 G4:1 '.repeat(4) + 'D5:1 C5:.5 D5:.5 A#4:1 '.repeat(4) + '-:12')],
      ['sine', .13, parse('G3:3 F3:3 D#3:3 D3:3 G2:6 D3:6 G3:3 F3:3 D#3:3 D3:3 C3:3 D3:3 D#3:3 D3:3 G2:12')]]},
    church: {bpm: 66, voices: [['sine', .13, parse('G2:6 F2:6 D#2:6 D2:6')], ['triangle', .06, parse('A#3:1 A3:.5 A#3:.5 G3:4 -:6 -:6 F#3:3 G3:3')]]},
    fight: {bpm: 176, voices: [['square', .045, parse(godRest)], ['triangle', .15, parse(bassLine('E E C D B E E C D B C G C A G C B E A G B') + ' E2 E3 E2')]]},
    boss: {bpm: 208, voices: [
      ['square', .045, parse('A#4:1 A4:.5 A#4:.5 G4:1 '.repeat(4) + 'D5:1 C5:.5 D5:.5 A#4:1 '.repeat(4) + 'G5:1 G5:.5 G5:.5 F5:.5 D#5:.5 D5:1 D5:.5 D5:.5 C5:.5 A#4:.5 C5:1 C5:.5 C5:.5 D5:.5 C5:.5 G4:3 '.repeat(2))],
      ['triangle', .17, parse(['G', 'F', 'D#', 'D', 'G', 'F', 'D#', 'D', 'C', 'G', 'C', 'G', 'C', 'G', 'C', 'G'].map(r => `${r}2 ${r}3:.5 ${r}3:.5 ${r}2`).join(' '))]]},
    dawn: {bpm: 84, voices: [
      ['triangle', .15, parse('G4:1.5 A4:.5 G4 E4:3 G4:1.5 A4:.5 G4 E4:3 D5:2 D5 B4:3 C5:2 C5 G4:3 A4:2 A4 C5:1.5 B4:.5 A4 G4:1.5 A4:.5 G4 E4:3 A4:2 A4 C5:1.5 B4:.5 A4 G4:1.5 A4:.5 G4 E4:3 D5:2 D5 F5:1.5 D5:.5 B4 C5:3 E5:3 C5 G4 E4 G4:1.5 F4:.5 D4 C4:6')],
      ['sine', .1, parse('C3:3 C3:3 C3:3 C3:3 G2:3 G2:3 C3:3 C3:3 F2:3 F2:3 C3:3 C3:3 F2:3 F2:3 C3:3 C3:3 G2:3 G2:3 C3:3 C3:3 G2:3 G2:3 C3:6')]]},
  };

  function tone(type, freq, t, len, vol, slide) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + len);
    o.connect(g).connect(out); o.start(t); o.stop(t + len + .02);
  }
  function noise(len, vol, cutoff) {
    const b = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = b; f.type = 'lowpass'; f.frequency.value = cutoff; g.gain.value = vol; s.connect(f).connect(g).connect(out); s.start();
  }
  function pump() {
    if (!song || ac.state !== 'running') return;
    const s = SONGS[song], beat = 60 / s.bpm;
    if (idx.some(v => v.t < ac.currentTime - 1)) { const now = ac.currentTime + .05, first = Math.min(...idx.map(v => v.t)); idx.forEach(v => v.t += now - first); }
    s.voices.forEach(([type, vol, notes], i) => {
      const v = idx[i];
      while (v.t < ac.currentTime + .3) {
        const [n, d] = notes[v.i++ % notes.length];
        if (n !== null) tone(type, 440 * 2 ** ((n - 69) / 12), v.t, Math.min(d * beat * 1.25, d * beat + .5), vol);
        v.t += d * beat;
      }
    });
  }
  const FX = {
    blip: () => tone('square', 320, ac.currentTime, .04, .03),
    ok: () => tone('square', 520, ac.currentTime, .07, .04, 700),
    no: () => tone('square', 160, ac.currentTime, .12, .05, 110),
    hit: () => { noise(.16, .5, 1800); tone('square', 190, ac.currentTime, .12, .08, 60); },
    crit: () => { noise(.25, .6, 3200); [0, .05, .1].forEach((d, i) => tone('triangle', 520 * (1 + i * .5), ac.currentTime + d, .3, .16)); },
    hurt: () => { noise(.3, .6, 700); tone('sawtooth', 130, ac.currentTime, .25, .1, 45); },
    fire: () => noise(.6, .5, 1100),
    get: () => [660, 880, 1320].forEach((f, i) => tone('triangle', f, ac.currentTime + i * .07, .25, .12)),
    heal: () => [392, 494, 587].forEach((f, i) => tone('sine', f, ac.currentTime + i * .09, .4, .14)),
    out: () => { noise(.9, .4, 500); tone('sine', 220, ac.currentTime, 1.4, .15, 50); },
    bell: () => [1, 2.0, 2.4, 3.01, 4.2, 5.4].forEach((m, i) => tone('sine', 131 * m, ac.currentTime, 5.5 / (1 + i * .5), .2 / (1 + i * .7))),
  };
  return {
    wake() {
      if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); out.gain.value = muted ? 0 : .8; out.connect(ac.destination); timer = setInterval(pump, 80); idx.forEach(v => v.t = ac.currentTime + .1); }
      if (ac.state === 'suspended') ac.resume();
    },
    play(name) { if (song === name) return; song = name; const t = ac ? ac.currentTime + .15 : 0; idx = name ? SONGS[name].voices.map(() => ({i: 0, t})) : []; },
    fx(name) { if (ac && !muted) FX[name](); },
    toggle() { muted = !muted; if (out) out.gain.value = muted ? 0 : .8; try { localStorage.setItem('long-eve-mute', muted ? '1' : '0'); } catch {} return muted; },
  };
})();
