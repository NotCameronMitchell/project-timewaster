/* Headless full games with scripted players that use only Core's public interface.
   node test/sim.js [games=20] [styles=all] [level=fair] [firstSeed=1] [empire=crimson]      win-rate table
   node test/sim.js fuzz [games]                                            random and hostile actions, JSON round trip, determinism */
'use strict';
const C = require('../js/core.js'), D = C.DATA;
const act = (s, a) => C.act(s, a), mineT = s => s.towns.filter(t => t.owner === 0), mineU = s => s.units.filter(u => u.owner === 0);

// style: what each scripted player believes in
const STYLES = {
  reader: { ebb: 1, towns: 9, army: 0.8, study: ['planting', 'harbours', 'schooling', 'carpentry', 'stonecutting', 'drainage', 'saltmaking', 'survey', 'trade', 'stars', 'bows', 'domes', 'roads', 'medicine', 'riding'], works: 1 },
  blind: { ebb: 0, towns: 9, army: 0.8, study: ['planting', 'harbours', 'schooling', 'carpentry', 'stonecutting', 'saltmaking', 'survey', 'trade', 'stars', 'bows', 'domes', 'roads', 'medicine', 'riding'], works: 1 },
  gate: { ebb: 1, towns: 7, army: 1, lean: 'lore', study: ['schooling', 'planting', 'stonecutting', 'survey', 'stars', 'carpentry', 'roads', 'gate', 'bows', 'harbours', 'drainage'], works: 1, gate: 1 },
  conqueror: { ebb: 1, towns: 6, army: 2.4, war: 1, study: ['planting', 'schooling', 'bows', 'stonecutting', 'riding', 'siege', 'carpentry', 'medicine', 'drainage', 'survey', 'harbours'], works: 0 },
  waiter: { wait: 1 },
  lazy: { wait: 1, lazy: 1 },
  spammer: { ebb: 0, towns: 6, army: 0, only: 'farm', study: ['planting'], works: 0 },
  rusher: { ebb: 0, towns: 1, army: 99, war: 1, unit: 'spear', study: ['planting', 'carpentry'], works: 0 },
  sigspam: { ebb: 0, towns: 3, army: 99, war: 1, sig: 1, study: ['planting', 'bows', 'harbours', 'carpentry', 'warships', 'riding', 'stonecutting', 'siege'], works: 0 },
  wide: { ebb: 0, towns: 99, army: 0.2, settle: 1, study: ['planting', 'harbours', 'trade', 'saltmaking'], works: 0 },
  tall: { ebb: 0, towns: 2, army: 1, study: ['planting', 'schooling', 'stonecutting', 'survey', 'stars', 'carpentry', 'domes', 'roads'], works: 1 }
};

STYLES.r_follow = { ...STYLES.reader, only1: 'follow' }; STYLES.r_canal = { ...STYLES.reader, only1: 'channel' };
STYLES.r_stake = { ...STYLES.reader, noStake: 1 }; STYLES.b_stake = { ...STYLES.blind, stakes: 1 };
STYLES.r_site = { ...STYLES.reader, noSite: 1 }; STYLES.r_build = { ...STYLES.reader, noBuild: 1 }; STYLES.r_ans = { ...STYLES.reader, noAns: 1 };
function later(s, fn) { // evaluate as if the next Sea Fall had happened
  const ch = []; for (const t of s.tiles) if (t.elev === s.sea - 1 && t.bed) { ch.push([t, t.ground]); t.ground = t.bed; } s.sea--; const r = fn(); s.sea++; for (const [t, g] of ch) t.ground = g; return r;
}
const worth = y => y.food * 1.25 + y.work * 1.15 + y.salt * 0.75 + y.lore;
function gain(s, t, id) { const f = () => { const a = worth(C.yields(s, t.id)); t.has.push(id); const b = worth(C.yields(s, t.id)); t.has.pop(); return b - a; }; return f; }

function goTo(s, u, scored, max = 12) { // walk to the best goal that has a path
  scored.sort((a, b) => b[0] - a[0]); for (const [, i] of scored.slice(0, max)) { if (i === u.i) return true; if (C.path(s, u.id, i).length && act(s, { type: 'move', unit: u.id, to: i }).ok) return true; } return false;
}
function site(s, u, st) {
  const l = []; for (let i = 0; i < s.tiles.length; i++) if (s.players[0].seen[i] && s.tiles[i].elev >= s.sea) { const q = C.siteScore(s, 0, i); if (q.ok) { const v = st.ebb && st.noSite !== 1 ? q.score : q.now.score; if (v > 8) l.push([v - C.dist(i, u.i) * 0.8, i]); } } return l.sort((a, b) => b[0] - a[0]);
}
function scout(s, u) {
  const l = [], sea = D.units[u.kind].sea; for (let i = 0; i < s.tiles.length; i++) { const wet = C.isSea(s, i), q = s.tiles[i]; if (wet !== sea) continue; let v = 0; if (s.players[0].seen[i]) { for (const j of C.near(i, 1)) if (!s.players[0].seen[j]) v += 2; if (!wet && (q.find === 'wreck' || q.find === 'ruin')) v = 25; } if (v) l.push([v - C.dist(i, u.i), i]); }
  if (!goTo(s, u, l)) act(s, { type: 'sleep', unit: u.id });
}
function fighter(s, u, st) {
  const pl = s.players[0], d = C.unitInfo(s, u), best = () => { let b = -1, bv = 0; for (const i of C.targets(s, u.id)) { const p = C.preview(s, u.id, i), v = p.deal + (p.kills ? 12 : 0) - p.take * (st.unit ? 0.4 : 0.9) - (p.dies ? 9 : 0); if (v > bv) { bv = v; b = i; } } return b; };
  if (d.trait === 'legion' && pl.war.length && !C.fortBar(s, u.id) && s.units.some(x => pl.war.includes(x.owner) && C.dist(x.i, u.i) <= 3) && C.targets(s, u.id).length === 0) { act(s, { type: 'fort', unit: u.id }); return; }
  let b = best(); if (b >= 0) { act(s, { type: 'attack', unit: u.id, to: b }); return; }
  const here = mineT(s).find(t => t.i === u.i), army = mineU(s).filter(x => !D.units[x.kind].civil && !D.units[x.kind].scout);
  if (here && !st.unit && !(st.war && d.range > 1 && pl.war.length)) { if (!u.asleep) act(s, { type: 'sleep', unit: u.id }); return; }
  if (u.hp < 5 && !st.unit) { act(s, { type: 'sleep', unit: u.id }); return; }
  const empty = mineT(s).filter(t => !C.unitAt(s, t.i)).map(t => [-C.dist(t.i, u.i), t.i]);
  if (!st.unit && !(st.war && u.kind !== 'spear') && empty.length && goTo(s, u, empty)) return;
  if (pl.war.length && (st.war ? army.length >= 4 : false)) {
    const home = mineT(s), foe = s.towns.filter(t => pl.war.includes(t.owner) && pl.seen[t.i]), far = t => Math.min(...home.map(m => C.dist(m.i, t.i))) - (t.cap >= 0 ? (pl.craft.done.includes('siege') ? 25 : 9) : 0) + (t.hp < 15 ? -2 : 0);
    foe.sort((a, b) => far(a) - far(b) || a.id - b.id); 
    for (const t of foe.slice(0, 6)) { // the best city this unit can actually reach
      const l = C.near(t.i, d.cityRange || d.range).filter(i => i !== t.i && !C.unitAt(s, i)).map(i => [-C.dist(i, u.i), i]); if (!l.length || !goTo(s, u, l, 8)) continue;
       if (s.units.includes(u) && (b = best()) >= 0) act(s, { type: 'attack', unit: u.id, to: b }); return;
    }
  }
  act(s, { type: 'sleep', unit: u.id });
}
function chooseBuild(s, t, st) {
  const op = C.options(s, t.id).filter(o => o.ok), us = mineU(s), T = mineT(s), making = k => T.filter(q => q.build && q.build.id === k).length, have = k => us.filter(u => u.kind === k).length + making(k), end = D.turns - s.turn, left = C.nextEbb(s);
  const get = k => op.find(o => o.id === k), army = us.filter(u => !D.units[u.kind].civil && !D.units[u.kind].scout).length;
  if (st.sig) return (T.length + have('barge') < st.towns && get('barge')) || get(D.signature[s.players[0].people].base) || get('spear') || get('fund');
  if (st.unit) return get(st.unit) || get('fund');
  if (st.only) { if (T.length + have('barge') < st.towns && get('barge')) return get('barge'); return get(st.only) || get('store') || get('fund'); }
  if (st.settle) return (have('skiff') < 1 && s.turn < 20 && get('skiff')) || (T.length + have('barge') < 40 && get('barge')) || (get('spear') && army < T.length * st.army ? get('spear') : null) || get('farm') || get('harbour') || get('fund');
  let b = null, bv = -99;
  for (const o of op) {
    let v = -9; const d = D.units[o.id];
    if (o.id === 'fund') v = 0; else if (o.id === 'skiff') v = have('skiff') < 1 && s.turn < 25 ? 30 : -9; else if (o.id === 'wader' || o.id === 'tender') v = -9;
    else if (o.id === 'barge') { const k = have('barge'); v = T.length + k < st.towns && k < 2 && end > 12 && site(s, t, st).length > k ? 34 - T.length * 2 + (st.ebb && left && left <= 9 ? 14 : 0) : -9; }
    else if (o.kind === 'unit') { v = army < T.length * st.army + (s.players[0].war.length ? 2 : 0) ? 16 + d.att + d.def - o.cost * 0.1 : -9; if (d.sea) v -= 8; if (o.id === 'crab') v = st.war && have('crab') < 9 ? 70 : -20; if (st.war && o.id === 'slinger' && have('slinger') > 4) v -= 25; if (o.id === 'spear' && have('spear') > T.length) v -= 5; if (st.war && s.turn > 10) v += 22; if (s.players[0].war.length && !C.unitAt(s, t.i)) v += 20; }
    else if (o.kind === 'building') { const f = gain(s, t, o.id), n = f(), a = st.ebb && !st.noBuild && left && s.sea > -3 ? later(s, f) : n, k = !st.ebb || st.noBuild || !left ? 0 : left <= 8 ? 0.8 : 0.5; v = (n * (1 - k) + a * k) * Math.min(end, 25) / o.cost * 20; if (o.id === 'hall') v += 12; if (o.id === 'walls') v += s.players[0].war.length ? 25 : 6; if (o.id === 'store') v += 4; if (o.id === 'homes') v = 11; if (st.ebb && o.id === 'pumps' && left && left < 6) v += 12; }
    else { const w = D.works[o.id]; v = o.turns >= end ? -9 : w.gate ? (st.gate ? 90 : -9) : st.works ? 24 : -9; }
    if (v > bv) { bv = v; b = o; }
  } return b;
}
// what a scripted player makes of a discovery's effects
const LIKES = { food: 0.8, work: 1, salt: 0.8, lore: 0.9, pop: 16, stake: 4, reveal: 1, hurt: -1.5, unit: 0, mood: 0.4 };
function decide(s, st) { // city starts, discoveries, ambitions and the shoreline
  for (const t of mineT(s)) if (t.start === null) { const o = C.starts(s, t.id).filter(q => q.ok).map(q => q.id), want = st.ebb && !st.noStake && s.turn > 3 ? ['shore', 'fishing', 'quarry'] : ['fishing', 'quarry', 'fields']; act(s, { type: 'start', town: t.id, choice: want.find(k => o.includes(k)) || o[0] }); }
  if (s.event) { const d = D.events[s.event.id].choices; let b = null, bv = -99; for (const c of s.event.choices) if (c.ok) { const e = d[c.id].do; let v = 0; for (const k in e) v += k === 'boon' ? e.boon[1] * e.boon[2] * 0.7 : k === 'unit' ? 14 : e[k] * LIKES[k]; if (v > bv) { bv = v; b = c; } } act(s, { type: 'choose', choice: b.id }); }
  const am = s.ambition.offers; if (am) { const rank = ['settle', 'explore', 'salvage', 'build', 'learn', 'seabed', 'trade', 'people', 'grow', 'spread', 'army', 'shoreline', 'stakes', 'battle', 'wealth', 'wonder']; act(s, { type: 'ambition', id: am.slice().sort((a, b) => rank.indexOf(a.id) - rank.indexOf(b.id))[0].id }); }
  if ((st.ebb || st.stakes) && !st.noStake) for (let k = 0; k < 4 && C.nextEbb(s) && C.nextEbb(s) <= 5; k++) { // winning a stake pays back its price, so stake what can be held
    const c = C.claims(s).filter(q => q.ok && q.mine > 0 && q.mine + 3 > q.strength && !(q.staked && q.staked[0]) && q.stakeCost <= 15 && s.players[0].salt - q.stakeCost > 6).sort((a, b) => (a.by === 0) - (b.by === 0) || a.stakeCost - b.stakeCost || b.mine - a.mine)[0]; if (!c) break; act(s, { type: 'stake', to: c.i });
  }
}
function playTurn(s, st) {
  if (st.lazy) { // founds one city, then takes the first thing offered and never moves a unit
    for (const o of C.todo(s)) { if (o.type === 'unit' && !mineT(s).length) act(s, { type: 'found', unit: o.id }); if (o.type === 'study') act(s, { type: 'study', id: C.studies(s).find(q => q.ok).id }); if (o.type === 'build') { const c = C.options(s, o.id).filter(q => q.ok && q.kind !== 'unit')[0]; act(s, { type: 'build', town: o.id, kind: c.kind, id: c.id }); } }
  }
  if (st.wait) return; const pl = s.players[0]; let guard = 0; decide(s, st);
  for (const t of mineT(s)) if (t.stranded && !t.answer) {
    if (!st.ebb || st.noAns) act(s, { type: 'answer', town: t.id, choice: 'dig' }) ; else { const a = C.answers(s, t.id); if (a[2].ok && t.pop >= 3 && st.only1 !== 'follow') act(s, { type: 'answer', town: t.id, choice: 'channel' }); else if (a[0].ok && st.only1 !== 'channel' && t.pop <= 6 && a[0].gain > 3) act(s, { type: 'answer', town: t.id, choice: 'follow' }); else act(s, { type: 'answer', town: t.id, choice: 'dig' }); }
  }
  for (const o of s.offers.slice()) act(s, { type: 'reply', offerId: o.id, yes: o.shore ? o.n > 0 && !st.ebb : o.terms ? (o.terms.payer === 0 ? !st.war && pl.salt > o.terms.salt + 20 && o.terms.town === null : !st.war || o.terms.town !== null) : o.type === 'demand' ? !st.war && pl.salt > 30 : !(st.war && o.type === 'truce') });
  if (!st.unit) for (const q of pl.met) { if (st.war && !C.offerBar(s, 0, q, 'open')) act(s, { type: 'offer', to: q, kind: 'open' }); if (!C.offerBar(s, 0, q, 'trade')) act(s, { type: 'offer', to: q, kind: 'trade' }); if (!st.war && !C.offerBar(s, 0, q, 'truce')) act(s, { type: 'offer', to: q, kind: 'truce' }); }
  const kept = pl.war.filter(q => s.towns.some(t => t.cap >= 0 && t.owner === q));   // once a rival's capital is taken, turn on the next
  if (st.war && (st.unit ? !pl.war.length : kept.length < (mineU(s).filter(u => u.kind === 'crab').length >= 4 ? 2 : 1))) { const army = mineU(s).filter(u => !D.units[u.kind].civil && !D.units[u.kind].scout); if (army.length >= (st.unit ? 3 : 5)) { const l = []; for (const t of s.towns) if (t.owner !== 0 && pl.seen[t.i] && !C.offerBar(s, 0, t.owner, 'war')) l.push([Math.min(...mineT(s).map(m => C.dist(m.i, t.i)), 99) - (t.cap >= 0 && !st.unit ? 4 : 0), t.owner]); l.sort((a, b) => a[0] - b[0]); if (l.length && l[0][0] < 14) act(s, { type: 'offer', to: l[0][1], kind: 'war' }); } }
  if (!pl.craft.study) { const ok = C.studies(s).filter(c => c.ok).map(c => c.id), id = st.study.find(c => ok.includes(c)) || (st.study.some(c => !pl.craft.done.includes(c)) && ok.find(c => st.study.some(k => D.crafts[k].needs.includes(c) && !pl.craft.done.includes(k)))) || ok[0]; if (id) act(s, { type: 'study', id }); }
  for (const u of mineU(s)) {
    if (!s.units.includes(u) || u.order !== null && u.moves <= 0 && !C.targets(s, u.id).length) continue; const d = D.units[u.kind];
    if (u.beached) { act(s, { type: 'salvage', unit: u.id }); continue; }
    if (u.kind === 'barge') { if (!mineT(s).length) { act(s, { type: 'found', unit: u.id }); continue; } const l = site(s, u, st); if (l.length) goTo(s, u, l); else scout(s, u); const q = s.units.includes(u) && C.siteScore(s, 0, u.i); if (q && q.ok && (u.order === null)) act(s, { type: 'found', unit: u.id }); continue; }
    if (d.scout) { if (u.order === null) scout(s, u); continue; } fighter(s, u, st);
  }
  for (const t of mineT(s)) {
    if (!t.build || (D.buildings[t.build.id] || D.works[t.build.id] || {}).repeat) { const c = chooseBuild(s, t, st); if (c) act(s, { type: 'build', town: t.id, kind: c.kind, id: c.id }); }
    const lean = st.only || st.unit || st.settle ? 'balanced' : t.build && t.build.kind === 'work' && t.build.id !== 'fund' ? 'work' : t.pop < 4 ? 'food' : pl.salt < 10 && C.income(s, 0).salt < 1 ? 'salt' : st.lean || 'balanced'; if (t.lean !== lean) act(s, { type: 'lean', town: t.id, lean });
    if (t.build && C.buyCost(s, t.id) > 0 && pl.salt >= C.buyCost(s, t.id) + (st.ebb && C.nextEbb(s) && C.nextEbb(s) <= 2 && t.has.includes('harbour') ? 32 : 6)) act(s, { type: 'buy', town: t.id });
  }
}
function game(seed, name, level, people = 'crimson') {
  const s = C.newGame({ seed, people, level }), st = STYLES[name], r = { strand: 0, second: 0, meet: 0, idle: 0, max: 0, wars: 0, falls: 0, caps: 0 };
  while (!s.over) {
    if (s.turn > 1 && C.todo(s).length === 1) r.idle++;
    playTurn(s, st); if (s.over) break; const a = performance.now(), e = act(s, { type: 'endTurn' }).events; r.max = Math.max(r.max, performance.now() - a);
    if (!r.second && mineT(s).length > 1) r.second = s.turn; if (!r.meet && s.players[0].met.length) r.meet = s.turn; r.claim = (r.claim || 0) + e.filter(x => x.type === 'claim' && x.seen).reduce((a, x) => a + x.tiles, 0); r.strand += e.filter(x => x.type === 'stranded' && x.seen).length; r.wars += e.filter(x => x.type === 'war').length; r.caps += e.filter(x => x.type === 'capture').length; if (process.env.TRACE && s.turn % 10 === 0) { const i = C.income(s, 0), y = mineT(s).map(t => C.yields(s, t.id).work); console.log(name, seed, 't' + s.turn, 'pop', mineT(s).map(t => t.pop).join('+'), 'work', y.join('+'), 'gold', s.players[0].salt, i.salt, 'lore', i.lore, 'done', s.players[0].craft.done.length, 'army', mineU(s).length, 'war', s.players[0].war.join(), '| rivals', C.standing(s).map(q => q.p + ':' + q.total).join(' ')); }
  }
  const t = C.standing(s), me = t.find(q => q.p === 0); r.win = s.over.winner === 0; r.how = s.over.how; r.power = me.total; r.rank = t.indexOf(me) + 1; r.best = Math.max(...t.filter(q => q.p).map(q => q.total)); r.turn = s.turn; r.who = s.players[s.over.winner].people; r.parts = me.parts; r.towns = mineT(s).length; r.done = s.players[0].craft.done.length; return r;
}
function table(n, names, level, first, people) {
  const av = (l, k) => (l.reduce((a, r) => a + r[k], 0) / Math.max(1, l.length)).toFixed(k === 'max' ? 0 : 1);
  console.log('style      win%  wins by                      power  best rival  rank  cities  2nd city  contact  wars  taken  quiet turns  stranded  claimed  slowest ms   rivals win by');
  for (const k of names) { const l = []; for (let i = 0; i < n; i++) l.push(game(first + i, k, level, people)); const how = (f, g) => { const o = {}; l.filter(f).forEach(r => { o[g(r)] = (o[g(r)] || 0) + 1; }); return Object.entries(o).map(e => e.join(':')).join(' '); };
    console.log(k.padEnd(10), String(Math.round(l.filter(r => r.win).length / n * 100)).padStart(3) + '%', ' ' + how(r => r.win, r => r.how).padEnd(28), av(l, 'power').padStart(5), av(l, 'best').padStart(10), av(l, 'rank').padStart(6), av(l, 'towns').padStart(6), av(l.filter(r => r.second), 'second').padStart(9), av(l.filter(r => r.meet), 'meet').padStart(9), av(l, 'wars').padStart(6), av(l, 'caps').padStart(5), av(l, 'idle').padStart(9), av(l, 'strand').padStart(12), av(l, 'claim').padStart(8), Math.max(...l.map(r => r.max)).toFixed(0).padStart(10), '    ' + how(r => !r.win, r => r.who + '-' + r.how)); }
}
function check(s) {
  const bad = m => { throw new Error(`turn ${s.turn}: ${m}`); }, at = new Set();
  for (const u of s.units) { if (at.has(u.i)) bad('two units on one tile'); at.add(u.i); if (!(u.hp > 0 && u.hp <= 10)) bad('unit health ' + u.hp); if (!(u.moves >= 0)) bad('moves'); const d = D.units[u.kind], sea = C.isSea(s, u.i); const e = C.unitInfo(s, u); if (!u.beached && (sea ? !e.sea : !e.land && e.trait !== 'canoe')) bad(u.kind + ' on the wrong ground'); if (!s.players[u.owner].alive) bad('unit of a fallen Power'); }
  for (const t of s.towns) { if (s.tiles[t.i].town !== t.id || s.tiles[t.i].owner !== t.owner || C.isSea(s, t.i)) bad('city tile'); if (t.pop < 1 || t.hp < 0 || !(t.food >= 0)) bad('city numbers'); if (new Set(t.has).size !== t.has.length) bad('duplicate building'); }
  s.tiles.forEach((q, i) => { if (q.town !== null && !s.towns.some(t => t.id === q.town && t.i === i)) bad('ghost city'); if (q.by !== null && !s.towns.some(t => t.id === q.by && t.owner === q.owner)) bad('ghost land'); if (!D.ground[q.ground]) bad('ground'); });
  s.tiles.forEach((q, i) => { if (q.fort !== null && (!s.players[q.fort] || C.isSea(s, i) || q.town !== null)) bad('fort'); });
  for (const p of s.players) { if (!(p.salt >= 0)) bad('gold ' + p.salt); for (const w of p.war) if (!s.players[w].war.includes(p.id)) bad('one-sided war'); }
  if (s.event && !s.event.choices.some(c => c.ok)) bad('no answer to a discovery'); for (const k in s.stakes) if (s.tiles[k].elev >= s.sea) bad('stake on dry land'); for (const t of s.towns) if (!Number.isFinite(t.food + t.spare + t.need) || t.spare < 0) bad('city stores');
  if (!s.over && s.you === 0 && s.players[0].alive) for (const t of s.towns) if (t.owner === 0 && t.start === null && !C.starts(s, t.id).some(q => q.ok)) bad('no way to begin');
  const l = C.todo(s); if (!s.over && l[l.length - 1].type !== 'end') bad('todo has no end');
  for (const o of l) { if (o.type === 'build' && !C.options(s, o.id).some(q => q.ok)) bad('nothing to build'); if (o.type === 'answer' && !C.answers(s, o.id).some(q => q.ok)) bad('nothing to answer'); if (o.type === 'study' && !C.studies(s).some(q => q.ok)) bad('nothing to study'); }
}
function fuzz(n) {
  let x = 99, done = 0, ok = 0; const r = k => { x = (Math.imul(x, 1103515245) + 12345) >>> 0; return Math.floor((x >>> 8) / 16777216 * k); }, pick = l => l[r(l.length)], junk = [null, undefined, -1, 1e9, 1.5, 'x', '__proto__', 'constructor', {}, [], NaN, true];
  for (let g = 0; g < n; g++) {
    let s = C.newGame({ seed: 1000 + g, people: pick(Object.keys(D.peoples)), level: pick(['calm', 'fair', 'rough']) }); check(s);
    while (!s.over) {
      for (let k = 0; k < 14 && !s.over; k++) {
        const any = l => r(8) ? pick(l) : pick(junk), U = any(s.units.filter(u => u.owner === 0 || !r(6)).map(u => u.id).concat(0)), T = any(s.towns.filter(t => t.owner === 0 || !r(6)).map(t => t.id).concat(0)), I = () => any([r(660), ...Object.keys(C.reach(s, U)).map(Number), ...C.targets(s, U)]);
        const a = pick([null, { type: pick(junk) }, { type: 'move', unit: U, to: I() }, { type: 'move', unit: U, to: I() }, { type: 'attack', unit: U, to: I() }, { type: 'attack', unit: U, to: I() }, { type: 'found', unit: U }, { type: 'fort', unit: U }, { type: 'stake', to: any(C.claims(s).map(c => c.i).concat(0)) }, { type: 'stake', to: I() }, { type: 'start', town: T, choice: any(Object.keys(D.starts)) }, { type: 'choose', choice: any([0, 1, 2]) }, { type: 'ambition', id: any((s.ambition.offers || []).map(o => o.id).concat('explore')) }, { type: 'sleep', unit: U }, { type: 'wake', unit: U }, { type: 'salvage', unit: r(5) ? 0 : U },
          { type: 'build', town: T, kind: any(['unit', 'building', 'work']), id: any(Object.keys(D.units).concat(Object.keys(D.buildings), Object.keys(D.works))) }, ...(o => o.length ? [0, 1, 2].map(() => ({ type: 'build', town: T, kind: pick(o).kind, id: pick(o).id })) : [null])(C.options(s, T).filter(q => q.ok)), { type: 'buy', town: T }, { type: 'lean', town: T, lean: any(['food', 'lore', 'balanced']) }, { type: 'study', id: any(Object.keys(D.crafts)) },
          { type: 'answer', town: T, choice: any(['follow', 'dig', 'channel']), to: r(2) ? undefined : I() }, { type: 'offer', to: any([0, 1, 2, 3]), kind: any(['trade', 'open', 'gift', 'truce', 'war', 'shore', 'demand']) }, { type: 'reply', offerId: any(s.offers.map(o => o.id).concat(0)), yes: !!r(2) }]);
        if (C.story(s).shores.some(k => k.tiles.length !== 660)) throw new Error('bad story'); const before = JSON.stringify(s), res = C.act(s, a); done++; if (typeof res.ok !== 'boolean' || typeof res.why !== 'string' || !Array.isArray(res.events)) throw new Error('bad result'); if (res.ok) ok++; else { if (!res.why) throw new Error('no reason: ' + JSON.stringify(a)); if (JSON.stringify(s) !== before) throw new Error('refused action changed the state: ' + JSON.stringify(a) + ' ' + res.why); } check(s);
        for (const j of [U, T, I()]) { C.preview(s, U, j); C.path(s, U, j); C.siteScore(s, 0, j); C.yields(s, j); C.options(s, j); C.willBare(s, j); C.near(j, 2); C.answers(s, j); C.starts(s, j); C.leans(s, j); C.stakeCost(s, j); }
        if (JSON.stringify([C.claims(s), C.bestBuys(s), C.quiet(s)]).includes('undefined')) throw new Error('bad query'); for (const b of C.bestBuys(s)) if (b.ok && !C.act(JSON.parse(JSON.stringify(s)), b.action).ok) throw new Error('bad advice ' + JSON.stringify(b));
      }
      if (s.over) break; const twin = JSON.parse(JSON.stringify(s)); C.act(s, { type: 'endTurn' }); C.act(twin, { type: 'endTurn' }); if (JSON.stringify(s) !== JSON.stringify(twin)) throw new Error('a saved game played out differently'); check(s); s = twin;
    }
  }
  console.log(`fuzz: ${n} games, ${done} actions (${ok} accepted), no faults`);
}
module.exports = { game, playTurn, STYLES, check };
if (require.main === module) { const a = process.argv.slice(2); if (a[0] === 'fuzz') fuzz(+a[1] || 10); else table(+a[0] || 20, a[1] && a[1] !== 'all' ? a[1].split(',') : Object.keys(STYLES).filter(k => !k.startsWith('r_')), a[2] || 'fair', +a[3] || 1, a[4]); }
