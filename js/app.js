// Pangaea Rising: game state, turn flow, screens, saving.
(function (root) {
  'use strict';
  const { $, ic, esc, yields, plate, hp, btn, gauge, panel, closePanel, panelOpen, sheet, say } = UI;
  const Core = root.Core, View = root.View, D = Core.DATA;
  const SAVE = 'pangaea-rising-save-2', OLD_SAVE = 'pangaea-rising-save', SEEN = 'pangaea-rising-hints', VERSION = 2;
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
  };
  const list = d => Array.isArray(d) ? d : Object.keys(d || {}).map(k => Object.assign({ id: k }, d[k]));
  const find = (d, id) => list(d).find(x => x.id === id) || { id, name: id, blurb: '' };
  const kindOf = { unit: 'units', building: 'buildings', work: 'works' };
  const item = (kind, id) => { if (kind === 'unit' && S && playing) return info(id, S.you); const a = list(D[kindOf[kind]]).find(x => x.id === id); return a || find(D.buildings, id); };
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many || one + 's'}`;
  const inTurns = n => n == null || !isFinite(n) || n > 98 ? 'No progress' : plural(Math.max(1, Math.ceil(n)), 'turn');

  let S = null, hist = [], playing = false, busy = false;
  let sel = null;            // {type:'unit'|'town'|'tile', id|i}
  let pending = null;        // {kind:'move'|'attack', to, path, preview}
  let moveTo = null;          // a stranded city choosing its new shore: {town, sites}
  let undo = null, skipped = new Set(), legend = false, setup = null, firstGame = !store.get(SEEN);
  let hints = new Set((store.get(SEEN) || {}).done || []), hintNow = null, hintsOff = !!(store.get(SEEN) || {}).off;

  const you = () => S.players[S.you];
  const unit = id => S.units.find(u => u.id === id);
  const town = id => S.towns.find(t => t.id === id);
  const people = p => S.players[p].people;
  const sideName = p => p === S.you ? 'You' : S.players[p].name;
  const seen = i => (you().seen || [])[i] || 0;
  const unitAt = i => S.units.find(u => u.i === i);
  // One place for what a unit is. A signature troop replaces a basic unit for its empire and has one special rule.
  const signature = who => { const g = (D.signature || {})[who]; return g ? Object.assign({ kind: g.kind || g.replaces || g.unit, rule: g.rule || g.special || g.text || g.blurb || '' }, { name: g.name }) : null; };
  function info(x, p) {
    const kind = x.kind || x, who = people(p), g = signature(who), sig = !!g && g.kind === kind;
    return Object.assign({}, find(D.units, kind), sig ? { name: g.name, blurb: g.rule } : null, Core.unitInfo ? Core.unitInfo(S, x, p) : null, { id: kind, sig, rule: sig ? g.rule : '', icon: sig && UI.I['sig_' + who] ? 'sig_' + who : kind });
  }
  const STAR = `<span class="star" role="img" aria-label="Signature troop">${ic('star')}</span>`;
  const unitName = u => info(u, u.owner).name;
  const maxHp = () => 10;
  const falls = () => D.ebbs || [15, 30, 45];
  const nextFall = () => falls().find(f => f >= S.turn);
  const stock = p => ({ salt: Math.floor(p.salt || 0) });

  // ---- Saving
  function save() {
    if (!S || !playing) return;
    if (S.over) return store.del(SAVE);
    store.set(SAVE, { v: VERSION, state: S, hist, skipped: [...skipped], cam: camera() });
  }
  const camera = () => View.camera();
  let lastZoom = 1;
  // Only a save with everything today's rules need is offered; anything else counts as an old game.
  function loadSave() {
    const s = store.get(SAVE), g = s && s.state;
    try {
      const good = s.v === VERSION && g.v === 1 && !g.over && g.tiles.length === g.W * g.H && 'fort' in g.tiles[0] && g.players.length > 1 && g.players.every(p => D.peoples[p.people] && p.seen && p.craft) && Array.isArray(g.towns) && Array.isArray(g.units) && g.units.every(u => D.units[u.kind]);
      if (!good) return null;
      Core.todo(g); Core.standing(g); Core.income(g, g.you);
      return s;
    } catch (e) { return null; }
  }
  const outdated = () => { try { return !loadSave() && !!(localStorage.getItem(OLD_SAVE) || localStorage.getItem(SAVE)); } catch (e) { return false; } };
  // Glide so the tile lands in the part of the world the sheet leaves open.
  let glide = 0;
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  function focus(i, zoom, ms) {
    if (!(i >= 0)) return;
    cancelAnimationFrame(glide);
    const from = View.camera(), D0 = calm.matches ? 0 : ms == null ? 420 : ms;
    View.focus(i, { zoom, ms: 0 });
    if (playing && !document.body.classList.contains('spectacle')) { if (innerWidth >= 720) View.pan(-Math.min(190, innerWidth * 0.17), 0); else View.pan(0, -innerHeight * 0.09); }
    if (!D0) return;
    const to = View.camera(), t0 = performance.now(), mix = (a, b, e) => a + (b - a) * e;
    View.setCamera(from);
    const step = now => { const t = Math.max(0, Math.min(1, (now - t0) / D0)), e = 1 - Math.pow(1 - t, 3); View.setCamera({ x: mix(from.x, to.x, e), z: mix(from.z, to.z, e), span: mix(from.span, to.span, e) }); if (t < 1) glide = requestAnimationFrame(step); };
    glide = requestAnimationFrame(step);
  }
  const stopGlide = () => cancelAnimationFrame(glide);

  // ---- Title and setup
  function backdrop() {
    S = Core.newGame({ seed: 7, people: 'crimson', level: 'fair' });
    S.players[0].seen = S.tiles.map(() => 2);
    View.load(S); View.mark({});
    focus(homeOf(S.players[0]), 0.8, 0);
  }
  function homeOf(p) { const t = S.towns.find(x => x.id === p.home) || S.towns.find(x => x.owner === p.id); if (t) return t.i; const u = S.units.find(x => x.owner === p.id); return u ? u.i : (S.H >> 1) * S.W + (S.W >> 1); }

  function title() {
    $('say').hidden = true;
    playing = false; sel = pending = undo = null; closePanel(true); sheet(null); setLegend(false);
    ['hud', 'bar', 'hint', 'busy'].forEach(x => { $(x).hidden = true; });
    backdrop(); UI.labels([]);
    const s = loadSave();
    $('title').innerHTML = `<h1><span>Pangaea</span><span>Rising</span></h1><div class="menu">` +
      (s ? btn(`Continue<br><small>${esc(s.state.players[s.state.you].name)}, turn ${s.state.turn}</small>`, 'continue', 'sun') : '') +
      (outdated() ? `<p class="slab old">The game has changed since your last save, so you need to start a new one.</p>` : '') + btn('New game', 'new', s ? '' : 'sun') +
      `<div class="pair">${btn(Sound.muted ? 'Sound off' : 'Sound on', 'sound', '', Sound.muted ? 'mute' : 'sound', `aria-pressed="${!Sound.muted}"`)}${btn('How to win', 'help', '', 'power')}</div></div>`;
    $('title').hidden = false;
  }
  const LEVELS = [['calm', 'Calm', 'Rivals produce less and rarely start wars.'], ['fair', 'Fair', 'Rivals play by the same rules as you.'], ['rough', 'Harsh', 'Rivals produce more, start richer and go to war sooner.']];
  function troopCard(who) {
    const g = signature(who); if (!g) return '';
    return `<div class="troop">${plate(UI.I['sig_' + who] ? 'sig_' + who : g.kind, who)}<span><b>${esc(g.name)}</b>${STAR}<br>${esc(g.rule)} <span class="mute">Replaces ${esc(find(D.units, g.kind).name)}.</span></span></div>`;
  }
  const PICK = 'pangaea-rising-pick', ANY = 'any';
  function newGame() {
    const last = store.get(PICK) || {}, all = list(D.peoples);
    setup = setup || { people: last.people === ANY || all.some(p => p.id === last.people) ? last.people : all[0].id, level: LEVELS.some(l => l[0] === last.level) ? last.level : firstGame ? 'calm' : 'fair', seed: '' };
    const P = setup.people === ANY ? null : find(D.peoples, setup.people), L = LEVELS.find(l => l[0] === setup.level);
    panel({
      title: 'New game',
      body: `<div class="powers" role="radiogroup" aria-label="Your empire">${all.map(p => `<button role="radio" aria-checked="${p.id === setup.people}" aria-label="${esc(p.name)}" data-act="pickpeople:${p.id}">${plate(p.id, p.id, 1)}<span>${esc(p.name.replace(/ (Empire|\(.*\))/g, ''))}</span></button>`).join('')}
        <button class="any" role="radio" aria-checked="${!P}" data-act="pickpeople:${ANY}">${plate('dice', null, 1)}<span>Surprise me</span></button></div>
        <p class="note pick" aria-live="polite">${!P ? '<b>Surprise me.</b> You find out who you lead when the game starts.' : `<b>${esc(P.name)}.</b> ${P.ability ? `${esc(P.ability.name)}: ${esc(P.ability.text)}` : esc(P.blurb || '')}`}</p>${P ? troopCard(P.id) : ''}
        <label class="f">Difficulty</label><div class="seg" role="radiogroup" aria-label="Difficulty">${LEVELS.map(l => `<button role="radio" aria-checked="${l[0] === setup.level}" data-act="picklevel:${l[0]}">${l[1]}</button>`).join('')}</div><p class="note">${L[2]}</p>
        <details ${setup.seed ? 'open' : ''}><summary>${ic('next')}Choose a map number</summary><input type="text" id="seed" inputmode="numeric" maxlength="9" aria-label="Map number" placeholder="Leave empty for a random map" value="${esc(setup.seed)}"></details>`,
      foot: btn(loadSave() ? 'Start, replacing your saved game' : 'Start', 'start', 'sun wide')
    });
  }
  function start() {
    const raw = ($('seed') || {}).value || '', seed = parseInt(raw, 10) || (Math.random() * 1e9 | 0) + 1;
    const all = list(D.peoples), who = setup.people === ANY ? all[Math.random() * all.length | 0].id : setup.people;
    store.set(PICK, { people: setup.people, level: setup.level });
    S = Core.newGame({ seed, people: who, level: setup.level });
    store.del(OLD_SAVE); hist = []; skipped = new Set(); record(); enter(null);
    save();
  }
  function enter(cam) {
    playing = true; sel = pending = undo = null; closePanel(true); $('title').hidden = true;
    View.load(S); Sound.setSea(S.sea);
    if (cam) View.setCamera(cam);
    else focus(homeOf(you()), 0.85, 900);
    refresh();
    if (!cam) hint('start', `You lead the ${you().name}. The yellow button always shows what needs you next.`);
  }
  function record() { hist.push({ t: S.turn, v: standing().sort((a, b) => a.p - b.p).map(s => s.total) }); }
  const standing = () => Core.standing(S).slice();

  // ---- What the big button does
  function todos() { return (Core.todo(S) || []).filter(t => !(t.type === 'unit' && skipped.has(t.id))); }
  function nextTodo() { return todos()[0] || { type: 'end', text: 'End turn' }; }
  function mainAction() {
    if (S.over) return { text: 'See the results', cls: 'sun', icon: 'power', run: gameOver };
    if (pending) return pending.kind === 'attack' ? { text: 'Attack', cls: 'coral', icon: 'sword', run: confirm } : { text: 'Move here', cls: 'sun', icon: 'move', run: confirm };
    const n = nextTodo();
    if (sel && sel.type === 'unit' && n.type !== 'answer') {
      const u = unit(sel.id), needs = u && (Core.todo(S) || []).some(t => t.type === 'unit' && t.id === u.id) && !skipped.has(u.id);
      if (needs) {
        if (canFound(u)) { const s = Core.siteScore(S, S.you, u.i); if (s && s.ok) return { text: 'Found a city here', cls: 'sun', icon: 'city', run: () => act({ type: 'found', unit: u.id }) }; }
        return { text: `Skip ${unitName(u)}`, cls: 'wait', icon: 'skip', run: () => skip(u.id) };
      }
    }
    const text = n.type === 'offer' ? 'Answer an offer' : n.type === 'answer' ? (town(n.id).name.length > 12 ? 'Answer the Sea Fall' : `Decide for ${town(n.id).name}`) : n.type === 'build' && town(n.id).name.length > 12 ? 'Choose what to build' : n.text;
    return { text, cls: n.type === 'end' ? 'coral' : 'sun', icon: { end: 'tide', study: 'study', build: 'work', unit: 'move', answer: 'coast', offer: 'deal' }[n.type], run: () => doTodo(n) };
  }
  function doTodo(n) {
    if (n.type === 'end') return endTurn();
    if (n.type === 'study') return research();
    if (n.type === 'build') { const t = town(n.id); if (t) { select({ type: 'town', id: t.id }, true); picker(t.id); } return; }
    if (n.type === 'unit') return select({ type: 'unit', id: n.id }, true);
    if (n.type === 'answer') return answers(n.id);
    if (n.type === 'offer') return offers();
  }
  function skip(id) { skipped.add(id); sel = null; Sound.play('tap'); refresh(); const n = nextTodo(); if (n.type === 'unit') doTodo(n); }
  const canFound = u => u.owner === S.you && u.kind === 'barge';

  // ---- Selection and map taps
  function select(s, go) {
    pending = null; sel = s; clearHint();
    if (s && go) { const i = s.type === 'unit' ? unit(s.id).i : s.type === 'town' ? town(s.id).i : s.i; focus(i); }
    refresh();
    if (s && s.type === 'unit' && s.id != null) {
      const u = unit(s.id);
      if (u && canFound(u)) hint('settle', 'Settlers found cities. Marked tiles are good sites. Compare what each gives now with what it gives after the sea falls.');
      else if (u && u.owner === S.you) hint('move', 'Tap a marked tile to see the route, then tap it again to go.');
    }
    if (s && s.type === 'town' && town(s.id).owner === S.you) hint('focus', 'A city works the tiles marked around it. Set its focus to choose what it works for.');
  }
  function tapWorld(x, y, dbl) {
    if (!playing || busy || legend) return;
    const i = View.pick(x, y);
    if (moveTo) { if (moveTo.sites.includes(i)) relocate(i); else say('Tap one of the marked tiles.'); return; }
    if (i < 0) return select(null);
    if (pending && pending.to === i) return confirm();
    if (dbl) { lastZoom = lastZoom > 1.2 ? 0.8 : 1.7; return focus(i, lastZoom); }
    Sound.play('tap');
    const u = sel && sel.type === 'unit' && unit(sel.id);
    if (u && u.owner === S.you && i !== u.i) {
      if (Core.targets(S, u.id).includes(i)) { pending = { kind: 'attack', to: i, path: [u.i, i], preview: Core.preview(S, u.id, i) }; refresh(); return hint('fight', 'The result shown is exact. There is no luck in a fight.'); }
      if (Object.prototype.hasOwnProperty.call(Core.reach(S, u.id), i)) { pending = { kind: 'move', to: i, path: Core.path(S, u.id, i) || [] }; return refresh(); }
      const o = unitAt(i), route = !S.towns.some(q => q.i === i && seen(i)) && !(o && (o.owner === S.you || seen(i) === 2)) && Object.keys(Core.reach(S, u.id)).length ? Core.path(S, u.id, i) || [] : [];
      if (route.length) { pending = { kind: 'move', to: i, path: route, far: Math.max(1, Math.ceil(route.length / Math.max(1, Core.maxMoves(S, u)))) }; return refresh(); }
    }
    if (!seen(i)) return select({ type: 'tile', i });
    const t = S.towns.find(q => q.i === i), v = seen(i) === 2 || (unitAt(i) || {}).owner === S.you ? unitAt(i) : null;
    if (t && !(sel && sel.type === 'town' && sel.id === t.id)) return select({ type: 'town', id: t.id });
    if (v && !(sel && sel.type === 'unit' && sel.id === v.id)) return select({ type: 'unit', id: v.id });
    if (sel && sel.type === 'tile' && sel.i === i) return select(null);
    select({ type: 'tile', i });
  }

  // ---- Acting
  function run(action) {
    const r = Core.act(S, action);
    if (!r || !r.ok) { Sound.play('no'); say((r && r.why) || 'That is not possible now.'); return null; }
    return r.events || [];
  }
  const NOISE = { attack: 'fight', found: 'found', built: 'build', capture: 'war', fort: 'build', war: 'war', study: 'study', offer: 'offer', deal: 'offer', find: 'study' };
  const rivalsInSight = () => S.units.filter(u => u.owner !== S.you && seen(u.i) === 2).map(u => u.id).join();
  async function act(action, after) {
    if (busy) return;
    const snap = action.type === 'move' ? JSON.stringify(S) : null, before = snap && you().seen.slice(), foes = snap && rivalsInSight(), u = action.unit != null && unit(action.unit);
    const ev = run(action);
    if (!ev) return refresh();
    pending = null; clearHint();
    const quiet = snap && ev.every(e => e.type === 'move') && you().seen.every((v, i) => (v > 0) === (before[i] > 0)) && rivalsInSight() === foes;
    undo = quiet ? { snap, unit: action.unit } : null;
    if (action.type === 'move') Sound.play(Core.isSea(S, action.to) ? 'sail' : 'move');
    ev.forEach(e => NOISE[e.type] && Sound.play(NOISE[e.type]));
    if (['build', 'buy', 'lean', 'study'].includes(action.type)) Sound.play(action.type === 'study' ? 'study' : 'build');
    setBusy(true, true);
    try { await View.play(ev.filter(e => e.seen !== false), S); } catch (e) { console.error(e); }
    setBusy(false);
    View.sync(S);
    if (u && !unit(u.id)) sel = action.type === 'found' ? { type: 'town', id: (S.towns.find(t => t.i === u.i) || {}).id } : null;
    if (sel && sel.type === 'town' && !town(sel.id)) sel = null;
    tell(ev);
    if (after) after();
    if (S.over) return gameOver();
    // A finished unit hands over to the next one so the thumb never hunts.
    if (sel && sel.type === 'unit' && action.unit === sel.id && (action.type === 'move' || action.type === 'attack')) {
      const live = unit(sel.id);
      if (live && live.moves <= 0 && !undo && !Core.targets(S, live.id).length) sel = null;
    }
    refresh(); save();
    if (action.type === 'found') hint('make', 'Choose something for the city to make. Turns are shown for each.');
  }
  function confirm() { const p = pending, id = sel.id; act({ type: p.kind, unit: id, to: p.to }); }
  function takeBack() {
    if (!undo) return;
    const id = undo.unit; S = JSON.parse(undo.snap); undo = null; pending = null; sel = { type: 'unit', id };
    View.sync(S); Sound.play('move'); refresh(); save();
  }
  const nameOf = (p, start) => p === S.you ? (start ? 'You' : 'you') : `${start ? 'The' : 'the'} ${S.players[p].name}`;
  function tell(ev) {
    for (const e of ev) {
      if (e.seen === false) continue;
      if (['find', 'note', 'fort'].includes(e.type) && e.text) say(e.text, 3500);
      if (e.type === 'salvage') say(`Recovered ${e.salt} gold.`);
      if (e.type === 'deal') say(e.deal === 'gift' ? 'Your gift was received.' : `${D.offers[e.deal].name} agreed.`);
      if (e.type === 'war') say(`You are at war with ${nameOf(e.a === S.you ? e.b : e.a)}.`);
      if (e.type === 'meet') { say(`You have met ${nameOf(e.p)}.`, 3000); hint('meet', 'Open Rivals to trade with empires you have met, and to see why they like or dislike you.'); }
      if (e.type === 'capture') say(`${nameOf(e.by, true)} captured ${e.name}.`, 3200);
    }
  }

  function setBusy(on, own) {
    busy = on; document.body.classList.toggle('busy', on && !own); $('busy').hidden = !(on && !own);
    if (on && !own) $('busy').innerHTML = `<b>Rivals are moving</b>${btn('Skip', 'hurry', 'plain', 'skip')}`;
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));

  async function endTurn() {
    if (busy || S.over) return;
    undo = pending = null; sel = null; skipped = new Set(); clearHint();
    Sound.play('turn');
    const ev = run({ type: 'endTurn' });
    if (!ev) return refresh();
    sheet(null); View.mark({}); setBusy(true);
    const show = ev.filter(e => e.seen !== false), cut = show.findIndex(e => e.type === 'bare');
    try {
      await View.play(cut < 0 ? show : show.slice(0, cut), S);
      if (cut >= 0) await seaFall(show[cut], show.slice(cut + 1));
    } catch (e) { console.error(e); }
    setBusy(false); document.body.classList.remove('spectacle');
    View.sync(S); Sound.setSea(S.sea); record(); refresh(); save();
    if (S.over) return gameOver();
    if (cut >= 0) return roundUp(ev);
    morning(ev);
  }
  async function seaFall(e, rest) {
    document.body.classList.add('spectacle'); $('busy').hidden = true; UI.labels([]);
    Sound.play('ebb');
    const w = document.createElement('div'); w.id = 'fallword'; w.textContent = 'The sea falls'; document.body.appendChild(w);
    focus(homeOf(you()), 0.55, 900);
    await View.play([e], S); await wait(500); w.remove();
    await View.play(rest, S);
  }
  // One line of news at the start of a turn; the rest waits where it belongs.
  function morning(ev) {
    const mine = t => { const x = town(t); return x && x.owner === S.you; };
    const news = [];
    for (const e of ev) {
      if (e.seen === false) continue;
      if (e.type === 'capture') news.push([9, `${nameOf(e.by, true)} captured ${e.name}.`]);
      if (e.type === 'war') news.push([8, `${nameOf(e.a, true)} declared war on ${nameOf(e.b)}.`]);
      if (e.type === 'attack' && e.foe === S.you) news.push([7, e.town != null ? `${(town(e.town) || {}).name} was attacked.` : e.killed ? 'You lost a unit in a fight.' : 'One of your units was attacked.']);
      if (e.type === 'meet') { news.push([6, `You have met ${nameOf(e.p)}.`]); hint('meet', 'Open Rivals to trade with empires you have met, and to see why they like or dislike you.'); }
      if (e.type === 'study' && e.p === S.you) news.push([5, `Research finished: ${find(D.crafts, e.id).name}.`]);
      if (e.type === 'built' && e.owner === S.you) news.push([4, `${e.name} finished ${e.title}.`]);
      if (e.type === 'built' && e.owner !== S.you) news.push([6, `${nameOf(e.owner, true)} finished ${e.title}.`]);
      if (e.type === 'ebbsoon') news.push([3, e.in === 1 ? 'The sea falls at the end of this turn.' : `The sea falls in ${e.in} turns.`]);
      if ((e.type === 'note' || e.type === 'find') && e.text) news.push([5, e.text]);
      if (e.type === 'grow' && mine(e.town)) news.push([1, `${e.name} grew to ${e.pop}.`]);
    }
    news.sort((a, b) => b[0] - a[0]);
    if (news.length) say(news.slice(0, 2).map(n => n[1]).join(' '), 3400);
    if (ev.some(e => e.type === 'study')) Sound.play('study'); else if (news.some(n => n[0] === 4)) Sound.play('build');
    const f = nextFall();
    if (f && f - S.turn <= 5) hint('tide', `The sea falls soon. New land goes to the nearest city within ${D.tune.bareClaim} tiles and pays ${D.tune.bareGold} gold and ${D.tune.bareLore} knowledge a tile. Tap the tide gauge to see where.`);
    else if (standing().length && S.turn === 8) hint('power', `The highest Power at turn ${D.turns} wins. Open Power to see what counts.`);
  }

  // ---- Sea Fall round-up and city answers
  function roundUp(ev) {
    const bare = ev.filter(e => e.type === 'bare').reduce((n, e) => n + (e.tiles || []).length, 0);
    const mine = S.towns.filter(t => t.owner === S.you && t.stranded);
    const stuck = ev.filter(e => e.type === 'beached').flatMap(e => e.units || []).map(id => unit(typeof id === 'object' ? id.id : id)).filter(u => u && u.owner === S.you);
    const f = nextFall();
    const claim = ev.find(e => e.type === 'claim' && e.p === S.you);
    const need = (Core.todo(S) || []).filter(t => t.type === 'answer');
    panel({
      title: 'The sea has fallen',
      body: `<div class="row"><span class="t"><span class="n">${bare} new land tiles</span><span class="d">They are mud for ${D.mudTurns} turns, then turn into lasting ground.</span></span>${plate('tide')}</div>` +
        `<div class="row"><span class="t"><span class="n">${claim ? `Your cities claimed ${plural(claim.tiles, 'tile')}` : 'Your cities claimed no new land'}</span>${claim ? yields({ salt: claim.salt, lore: claim.lore }, true) : `<span class="d">New land goes to the nearest city within ${D.tune.bareClaim} tiles.</span>`}</span>${plate('city')}</div>` +
        (mine.length ? `<div class="row"><span class="t"><span class="n">${esc(mine.map(t => t.name).join(', '))} lost the coast</span><span class="d">Choose how each city answers.</span></span>${plate('harbour')}</div>` : `<div class="row"><span class="t"><span class="n">Your cities are unchanged</span><span class="d">None of them lost the sea this time.</span></span>${plate('harbour')}</div>`) +
        (stuck.length ? `<div class="row"><span class="t"><span class="n">${plural(stuck.length, 'ship')} stranded</span><span class="d">Select a stranded ship to salvage it for gold.</span></span>${plate('raft')}</div>` : '') +
        `<p class="note">${f ? `The next Sea Fall is at the end of turn ${f}.` : 'That was the last Sea Fall. The shoreline will not change again.'}</p>`,
      foot: need.length ? btn('Choose for ' + esc((town(need[0].id) || {}).name), `answers:${need[0].id}`, 'sun') : btn('See the new land', 'close', 'sun'),
      onClose: refresh
    });
  }
  function answers(id) {
    const t = town(id); if (!t) return;
    focus(t.i, 1.1);
    panel({
      title: `The sea has left ${esc(t.name)}`,
      body: `<p>Choose how the city responds. This happens once.</p>${people(S.you) === 'jade' ? `<p class="note"><b>${esc(D.peoples.jade.ability.name)}.</b> ${esc(D.peoples.jade.ability.text)}</p>` : ''}` + Core.answers(S, id).map(o => { const a = D.answers[o.id]; return `<button class="row" data-act="answer:${id}:${o.id}" ${o.ok ? '' : 'disabled'}>${plate(o.ok ? { follow: 'coast', dig: 'inland', channel: 'canal' }[o.id] : 'lock')}<span class="t"><span class="n">${esc(a.name)}</span><span class="d">${esc(o.cost != null ? a.blurb.replace(/\d+ gold/, `${o.cost} gold`) : a.blurb)}${o.ok ? '' : ` <b>${esc(o.why)}</b>`}</span></span></button>`; }).join(''),
      onClose: refresh
    });
  }
  function chooseShore(id) {
    const sites = Core.answers(S, id).find(a => a.id === 'follow').sites;
    if (sites.length < 2) return DO.settle(id, sites[0]);
    moveTo = { town: id, sites }; sel = pending = null; document.body.classList.add('legend'); $('legend').hidden = false;
    $('legend').innerHTML = `<h3>Where should ${esc(town(id).name)} go?</h3><p class="note">Tap a marked tile, or take the best one.</p><div class="acts">${btn('Back', `shoreback:${id}`, 'plain')}${btn('Use the best site', `settle:${id}:${sites[0]}`, 'sun', 'coast')}</div>`;
    refresh(); focus(town(id).i, 0.8);
  }
  function relocate(i) { const id = moveTo.town; endShore(); return act({ type: 'answer', town: id, choice: 'follow', to: i }, nextAnswer); }
  function endShore() { moveTo = null; document.body.classList.remove('legend'); $('legend').hidden = true; }
  const nextAnswer = () => { const n = nextTodo(); if (n.type === 'answer') answers(n.id); };

  // ---- Drawing everything that depends on state
  function refresh() {
    if (!playing) return;
    drawHud(); drawBar(); drawSheet(); drawMarks(); drawLabels();
    if (busy) return;
    $('hud').hidden = $('bar').hidden = false;
  }
  function drawHud() {
    const inc = Core.income(S, S.you), f = nextFall(), left = f ? f - S.turn + 1 : 0, p = you();
    const plus = n => (n >= 0 ? '+' : '−') + Math.abs(Math.round(n));
    $('hud').innerHTML = `<button data-act="power" aria-label="Turn ${S.turn} of ${D.turns}. Open Power"><span><small>Turn</small>${S.turn}<span style="font-weight:500">/${D.turns}</span></span></button>` +
      `<button data-act="rivals" aria-label="Gold ${stock(p).salt}, ${plus(inc.salt)} a turn. Open Rivals"><span class="gold">${ic('salt')}</span><span><small>${plus(inc.salt)}</small>${stock(p).salt}</span></button>` +
      `<button data-act="research" aria-label="Knowledge ${plus(inc.lore)} a turn. Open Research"><span class="know">${ic('lore')}</span><span><small>a turn</small>${plus(inc.lore)}</span></button><span class="gap"></span>` +
      `<button data-act="tide" class="${f && left <= 3 ? 'soon' : ''}" aria-label="${f ? `Sea Fall in ${plural(left, 'turn')}. Show the new shoreline` : 'No more Sea Falls'}">${gauge(left, 15)}<span><small>Sea Fall</small>${f ? left : 'Done'}</span></button>` +
      `<button data-act="menu" aria-label="Menu">${ic('menu')}</button>`;
  }
  function drawBar() {
    const m = mainAction(), off = (Core.todo(S) || []).some(t => t.type === 'offer'), st = (Core.todo(S) || []).some(t => t.type === 'study');
    $('bar').innerHTML = `<button class="btn tool wide3" data-act="research">${ic('study')}Research${st ? '<i class="dot"></i>' : ''}</button><button class="btn tool" data-act="rivals">${ic('rivals')}Rivals${off ? '<i class="dot"></i>' : ''}</button><button class="btn tool" data-act="power">${ic('power')}Power</button>` +
      `<button class="btn ${m.cls}" id="main" data-act="main">${m.icon ? ic(m.icon) : ''}<span>${esc(m.text)}</span></button>`;
  }
  function drawLabels() {
    UI.labels(S.towns.filter(t => seen(t.i)).map(t => {
      const mine = t.owner === S.you, b = t.build;
      return { id: t.id, i: t.i, name: t.name, pop: t.pop, people: people(t.owner), mine, making: mine && b ? iconFor(b.kind, b.id) : null, turns: mine && b ? turnsLeft(t) : '', hurt: t.hp / Core.maxHp(t) };
    }));
  }
  function turnsLeft(t) { const y = Core.yields(S, t.id).work, n = Math.ceil((t.build.need - t.build.have) / Math.max(1, y)); return Math.max(1, n); }
  const BICON = { store: 'food', farm: 'food', harbour: 'harbour', workshop: 'work', school: 'lore', walls: 'shield', market: 'salt', saltworks: 'salt', pumps: 'canal', homes: 'pop', drill: 'sword' };
  function iconFor(kind, id) {
    if (kind === 'unit') return playing ? info(id, S.you).icon : id;
    if (kind === 'work') return id === 'fund' ? 'salt' : 'great';
    if (BICON[id]) return BICON[id];
    if (UI.I[id]) return id;
    const b = find(D.buildings, id), s = (b.name + ' ' + (b.blurb || '')).toLowerCase();
    return /harbour|dock|port/.test(s) ? 'harbour' : /wall|fort|defen/.test(s) ? 'shield' : /knowledge|research/.test(s) ? 'lore' : /gold|trade/.test(s) ? 'salt' : /food|grow/.test(s) ? 'food' : /industry/.test(s) ? 'work' : 'building';
  }
  function goodSites() {
    const u = sel && sel.type === 'unit' && unit(sel.id);
    if (!u || !canFound(u)) return [];
    const out = [];
    for (const i of Core.near(u.i, 6)) { if (!seen(i)) continue; const s = Core.siteScore(S, S.you, i); if (s && s.ok) out.push({ i, score: s.score }); }
    out.sort((a, b) => b.score - a.score);
    const top = out.length ? out[0].score : 1, keep = [];
    for (const s of out) if (keep.length < 5 && keep.every(k => Core.dist(k.i, s.i) > 1)) keep.push({ i: s.i, score: Math.max(0, s.score / (top || 1)) });
    return keep;
  }
  function drawMarks() {
    if (legend) return View.mark({ ebb: true });
    if (moveTo) return View.mark({ selected: town(moveTo.town).i, reach: [], targets: [], path: [], sites: moveTo.sites.map((i, n) => ({ i, score: 1 - n / moveTo.sites.length })), ebb: false });
    const m = { selected: -1, reach: [], targets: [], path: [], sites: [], ebb: false };
    if (sel) {
      if (sel.type === 'tile') m.selected = sel.i;
      if (sel.type === 'town') { const t = town(sel.id); m.selected = t.i; if (t.owner === S.you) m.reach = Core.yields(S, t.id).worked || []; }
      if (sel.type === 'unit') {
        const u = unit(sel.id); m.selected = u.i;
        if (u.owner === S.you) { m.reach = Object.keys(Core.reach(S, u.id)).map(Number); m.targets = Core.targets(S, u.id); m.sites = goodSites(); }
        if (pending) m.path = pending.path;
      }
    }
    View.mark(m);
  }

  // ---- The bottom sheet
  const X = `<button class="x" data-act="deselect" aria-label="Close">${ic('close')}</button>`;
  function drawSheet() {
    if (!sel || legend) return sheet(null);
    if (sel.type === 'unit' && !unit(sel.id) || sel.type === 'town' && !town(sel.id)) { sel = null; return sheet(null); }
    const html = sel.type === 'unit' ? unitSheet(unit(sel.id)) : sel.type === 'town' ? townSheet(town(sel.id)) : tileSheet(sel.i);
    sheet(html, sel.type + (sel.id != null ? sel.id : sel.i));
  }
  function siteCompare(i) {
    const s = Core.siteScore(S, S.you, i);
    if (!s) return '';
    if (!s.ok) return `<p class="note mute">${esc(s.why || 'No city can be founded here.')}</p>`;
    const f = nextFall();
    return `<div class="two"><div><h3>This land now</h3>${yields(s.now)}</div><div><h3>${f ? `After turn ${f}` : 'Later'}</h3>${yields(s.afterEbb)}</div></div>`;
  }
  function unitSheet(u) {
    const K = info(u, u.owner), mine = u.owner === S.you;
    if (pending && pending.kind === 'attack') return fightSheet(u);
    const status = u.beached ? 'Stranded. Drag it slowly to water, or salvage it.' : u.asleep ? 'Resting until you wake it' : u.order != null ? 'On the way to a distant tile' : u.moves > 0 ? `${plural(Math.round(u.moves * 10) / 10, 'move')} left` : 'No moves left this turn';
    let h = `<div class="head">${plate(K.icon, people(u.owner))}<h3>${esc(K.name)}${K.sig ? STAR : ''} ${hp(u.hp, maxHp(u))}<span class="sub">${pending ? (pending.far > 1 ? `Arrives in about ${pending.far} turns` : 'Tap the tile again to go') : mine ? status : `${esc(S.players[u.owner].name)}, ${(you().war || []).includes(u.owner) ? 'at war with you' : 'at peace with you'}`}</span></h3>${X}</div>`;
    if (!mine) return h + `<p class="note">${K.sig ? `<b>Signature troop.</b> ${esc(K.rule)}` : esc(K.blurb)}</p>`;
    if (K.sig && !pending) h += `<p class="note mute">${esc(K.rule)}</p>`;
    const at = pending ? pending.to : u.i;
    if (canFound(u)) h += siteCompare(at);
    else if (pending) h += `<p class="note">${groundLine(pending.to)}</p>`;
    const a = [];
    if (pending) a.push(btn('Cancel', 'cancel', 'plain', 'close'));
    else {
      if (undo && undo.unit === u.id) a.push(btn('Undo move', 'undo', 'plain', 'undo'));
      if (u.beached) a.push(btn('Salvage for gold', `salvage:${u.id}`, 'plain', 'salvage'));
      if (canFound(u) && mainAction().icon === 'city') a.push(btn('Skip turn', `skip:${u.id}`, 'plain', 'skip'));
      if (!Core.fortBar(S, u.id)) a.push(btn('Build fort', `fort:${u.id}`, 'plain', 'fort'));
      if (u.order != null) a.push(btn('Stop', `wake:${u.id}`, 'plain', 'close'));
      else a.push(btn(u.asleep ? 'Wake' : 'Rest', `${u.asleep ? 'wake' : 'sleep'}:${u.id}`, 'plain', 'sleep'));
    }
    return h + `<div class="acts">${a.join('')}</div>`;
  }
  function fightSheet(u) {
    const p = pending.preview || {}, t = S.towns.find(q => q.i === pending.to), v = t ? null : unitAt(pending.to), foe = t || v;
    const name = v ? unitName(v) : t ? t.name : 'Target', fhp = foe ? foe.hp : 0, fmax = t ? Core.maxHp(t) : 10;
    const verdict = p.kills && p.dies ? 'Both are destroyed.' : p.kills ? (v ? `${name} are destroyed.` : `You take ${name}.`) : p.dies ? 'Your unit would be destroyed.' : 'Both survive.';
    return `<div class="head"><h3>Attack ${esc(name)}<span class="sub"><b class="${p.dies ? 'bad' : 'good'}">${verdict}</b></span></h3><button class="x" data-act="cancel" aria-label="Cancel">${ic('close')}</button></div>
      <div class="fight"><div><strong>${esc(unitName(u))}${info(u, u.owner).sig ? STAR : ''}</strong>${hp(u.hp, maxHp(u), p.take)}<div>${p.take ? `loses ${p.take}` : 'unharmed'}</div></div><span class="vs">${ic('sword')}</span><div><strong>${esc(name)}${v && info(v, v.owner).sig ? STAR : ''}</strong>${hp(fhp, fmax, p.deal)}<div>loses ${p.deal || 0}</div></div></div>
      ${v && info(v, v.owner).sig ? `<p class="note">${esc(info(v, v.owner).rule)}</p>` : ''}${(p.notes || []).length ? `<p class="note mute">${p.notes.map(n => esc(n).replace(/\.?$/, '.')).join(' ')}</p>` : ''}`;
  }
  function groundLine(i) {
    if (!seen(i)) return '<b>Unexplored.</b>';
    const t = S.tiles[i], sea = Core.isSea(S, i), g = find(D.ground, t.ground).name, w = sea && Core.willBare(S, i);
    return `<b>${esc(g)}.</b> ${sea ? (w ? `Becomes land at the end of turn ${falls()[w - 1] || w}.` : 'Stays under water.') : esc(find(D.ground, t.ground).blurb || '')}`;
  }
  const GO = ['food', 'work', 'salt', 'lore'];
  function tileSheet(i) {
    if (!seen(i)) return `<div class="head"><h3>Unexplored<span class="sub">Send a scout to see what is here.</span></h3>${X}</div>`;
    const t = S.tiles[i], sea = Core.isSea(S, i), g = find(D.ground, t.ground), w = sea && Core.willBare(S, i), fd = !sea && t.find && find(D.finds, t.find);
    const name = g.name;
    const y = {}; for (const k of ['food', 'work', 'salt', 'lore']) y[k] = ((g.yields || {})[k] || 0) + ((fd && fd.yields || {})[k] || 0);
    let sub = sea ? (w ? `Becomes land at the end of turn ${falls()[w - 1] || w}` : 'Never dries out') : esc(g.blurb || '');
    if (t.ground === 'mud' && !sea && t.bared) sub = `New land. It settles in ${plural(Math.max(1, t.bared + D.mudTurns - S.turn), 'turn')}.`;
    return `<div class="head"><h3>${esc(name)}<span class="sub">${sub}</span></h3>${X}</div>${GO.some(k => y[k]) ? `<div class="note">${yields(y)}</div>` : ''}${fd ? `<p class="note"><b>${esc(fd.name)}.</b> ${esc(fd.blurb || '')}</p>` : ''}${t.fort != null ? `<p class="note"><b>Fort.</b> Built by ${t.fort === S.you ? 'you' : 'the ' + esc(S.players[t.fort].name)}. Units here defend better.</p>` : ''}${t.owner >= 0 ? `<p class="note mute">${t.owner === S.you ? 'Your land' : 'Land of the ' + esc(S.players[t.owner].name)}</p>` : ''}`;
  }
  const LEAN = [['balanced', 'Even', 'balanced'], ['food', 'Food', 'food'], ['work', 'Industry', 'work'], ['salt', 'Gold', 'salt'], ['lore', 'Study', 'lore']];
  function townSheet(t) {
    const mine = t.owner === S.you, home = S.players[t.owner].home === t.id;
    if (!mine) return `<div class="head">${plate(people(t.owner), people(t.owner))}<h3>${esc(t.name)}<span class="sub">${home ? 'Capital' : 'City'} of the ${esc(S.players[t.owner].name)}. Population ${t.pop}, health ${t.hp} of ${Core.maxHp(t)}.</span></h3>${X}</div>`;
    const y = Core.yields(S, t.id), up = y.food > 0 ? Math.ceil((t.need - t.food) / y.food) : 0, b = t.build;
    const harbour = t.answer === 'channel' ? ' The canal keeps its harbour open.' : t.answer === 'dig' ? ' Turned inland.' : t.harbour === 'live' ? ' Harbour open.' : t.harbour === 'dry' ? ' Harbour dry.' : '';
    let h = `<div class="head">${plate(people(t.owner), people(t.owner))}<h3>${esc(t.name)}<span class="sub">Population ${t.pop}. ${y.food > 0 ? `Grows in ${plural(Math.max(1, up), 'turn')}.` : y.food < 0 ? 'Starving.' : 'Not growing.'}${harbour}</span></h3>${X}</div><div class="note">${yields(y, true)}</div>`;
    if (b) {
      const it = item(b.kind, b.id), n = turnsLeft(t), done = b.have >= b.need, cost = Core.buyCost(S, t.id), short = cost > you().salt;
      h += `<div class="making">${plate(iconFor(b.kind, b.id), null, 1)}<div><b>${esc(it.name)}</b>, ${it.repeat ? 'every ' : ''}${done ? 'ready next turn' : plural(n, 'turn')}<div class="meter"><i style="width:${Math.min(100, b.have / b.need * 100)}%"></i></div></div></div>
        <div class="acts">${btn('Change', `picker:${t.id}`, 'plain', 'work')}${b.kind === 'work' || done ? '' : btn(short ? `Costs ${cost} gold` : `Buy for ${cost} gold`, `buy:${t.id}`, 'plain', 'buy', short ? 'disabled' : '')}</div>`;
    } else h += `<div class="acts">${btn('Choose what to make', `picker:${t.id}`, 'sun', 'work')}</div>`;
    h += `<div class="seg" role="radiogroup" aria-label="City focus">${LEAN.map(([k, n, i]) => `<button role="radio" aria-checked="${t.lean === k}" data-act="lean:${t.id}:${k}">${ic(i)}${n}</button>`).join('')}</div>`;
    if (t.has && t.has.length) h += `<p class="note mute">Built: ${esc(t.has.map(id => item('building', id).name).join(', '))}</p>`;
    return h;
  }

  // ---- City build picker
  function picker(id) {
    const t = town(id), all = Core.options(S, id) || [], ok = all.filter(o => o.ok), no = all.filter(o => !o.ok);
    const row = o => { const it = item(o.kind, o.id), now = t.build && t.build.kind === o.kind && t.build.id === o.id; return `<button class="row${now ? ' now' : ''}" data-act="make:${id}:${o.kind}:${o.id}" ${o.ok ? '' : 'disabled'}>${plate(iconFor(o.kind, o.id), null, 1)}<span class="t"><span class="n">${esc(it.name)}${it.sig ? STAR : ''}</span><span class="d">${esc(o.ok ? it.sig ? it.rule : it.blurb : o.why)}</span></span>${o.ok ? `<span class="r">${isFinite(o.turns) && o.turns < 99 ? `${Math.max(1, o.turns)}<small>${o.turns > 1 ? 'turns' : 'turn'}</small>` : '–<small>stalled</small>'}</span>` : ''}</button>`; };
    const groups = [['building', 'Buildings'], ['unit', 'Units'], ['work', 'Great works'], ['fund', 'Projects']], groupOf = o => item(o.kind, o.id).repeat ? 'fund' : o.kind;
    panel({
      title: `Make in ${esc(t.name)}`,
      body: groups.map(([k, n]) => { const r = ok.filter(o => groupOf(o) === k); return r.length ? `<h3 class="group">${n}</h3>${r.map(row).join('')}` : ''; }).join('') + (no.length ? `<details><summary>${ic('next')}Not yet available (${no.length})</summary>${no.map(row).join('')}</details>` : '')
    });
  }

  // ---- Research
  function unlocks(id) {
    const need = x => [].concat(x.needs || []).includes(id);
    return { units: list(D.units).filter(need).map(x => info(x.id, S.you)), buildings: list(D.buildings).filter(need).concat(list(D.works).filter(need)), next: list(D.crafts).filter(need) };
  }
  function research() {
    const c = you().craft, st = Core.studies(S) || [], ok = st.filter(s => s.ok), done = new Set(c.done || []);
    const row = (s, open) => {
      const k = find(D.crafts, s.id), u = unlocks(s.id), now = c.study === s.id;
      const got = u.units.map(x => ['unit', x]).concat(u.buildings.filter(x => !x.gate || x.gate === 1).map(x => ['building', x]));
      const what = got.length ? got.map(([, x]) => `<span class="d"><b>${esc(x.gate ? 'Sea Gate' : x.name)}.</b>${x.sig ? STAR : ''} ${esc(x.gate ? 'Finish its three stages to win.' : x.blurb)}</span>`).join('') : `<span class="d">${esc(k.blurb)}</span>`;
      const pic = got.length ? (got[0][1].great || got[0][1].gate ? 'great' : iconFor(got[0][0], got[0][1].id)) : 'study';
      return `<button class="row${now ? ' now' : ''}" data-act="study:${s.id}" ${open ? '' : 'disabled'}>${plate(pic, null, 1)}<span class="t"><span class="n">${esc(k.name)}</span>${what}${u.next.length ? `<span class="d">Leads to ${esc(u.next.map(x => x.name).join(', '))}</span>` : ''}</span>${open ? `<span class="r">${isFinite(s.turns) && s.turns < 99 ? `${Math.max(1, s.turns)}<small>${s.turns > 1 ? 'turns' : 'turn'}</small>` : '–<small>stalled</small>'}</span>` : `<span class="r">${ic(done.has(s.id) ? 'check' : 'lock')}</span>`}</button>`;
    };
    const later = list(D.crafts).filter(k => !done.has(k.id) && !ok.some(o => o.id === k.id)), known = list(D.crafts).filter(k => done.has(k.id));
    panel({
      title: 'Research', body: (ok.length ? ok.map(s => row(s, true)).join('') : '<p>You have researched everything.</p>') +
        (later.length ? `<details><summary>${ic('next')}Later (${later.length})</summary>${later.map(k => { const why = (st.find(q => q.id === k.id) || {}).why; return row({ id: k.id }, false).replace('</span></span><span class="r">', `</span>${why ? `<span class="d">${esc(why)}</span>` : ''}</span><span class="r">`); }).join('')}</details>` : '') +
        (known.length ? `<details><summary>${ic('next')}Known (${known.length})</summary>${known.map(k => row({ id: k.id }, false)).join('')}</details>` : '')
    });
  }

  // ---- Rivals
  const MOOD = v => v >= 50 ? 'Friendly' : v >= 15 ? 'Warm' : v > -15 ? 'Neutral' : v > -50 ? 'Wary' : 'Hostile';
  const OFFERS = [['trade', 'deal'], ['open', 'borders'], ['gift', 'gift'], ['truce', 'truce']];
  let sure = null;
  const stanceOf = p => { const q = S.players[p]; const s = q.stance || {}; return Math.round(s[S.you] || 0); };
  const openOffers = () => S.offers || [];
  function offers() {
    const o = openOffers()[0];
    if (!o) return rivals();
    const p = o.from, w = D.offers[o.type];
    Sound.play('offer');
    panel({ title: `Offer from the ${esc(S.players[p].name)}`, icon: plate(people(p), people(p)), body: `<h3>${esc(w.name)}</h3><p class="note">${esc(w.blurb)}</p><p class="note mute">They are ${MOOD(stanceOf(p)).toLowerCase()} toward you.</p>`, foot: btn('Refuse', `reply:${o.id}:0`, 'plain') + btn('Accept', `reply:${o.id}:1`, 'sun') });
  }
  function rivals() {
    const me = you(), offs = openOffers();
    const body = S.players.filter(p => p.id !== S.you).map(p => {
      if (!(me.met || []).includes(p.id)) return `<div class="row">${plate('lock')}<span class="t"><span class="n">Unknown empire</span><span class="d">Explore to meet them.</span></span></div>`;
      if (p.alive === false) return `<div class="row">${plate(p.people, p.people)}<span class="t"><span class="n">${esc(p.name)}</span><span class="d">Defeated.</span></span></div>`;
      const v = stanceOf(p.id), war = (me.war || []).includes(p.id), why = Core.reasons(S, p.id, S.you), deals = (me.deals || []).filter(d => d.with === p.id);
      const can = OFFERS.filter(o => (o[0] === 'truce') === war && !deals.some(d => d.type === o[0])), barWar = Core.offerBar(S, S.you, p.id, 'war');
      const about = find(D.peoples, p.people), waiting = offs.some(o => o.from === p.id), asked = (me.asked || [])[p.id] === S.turn;
      const offerBtn = ([k, i]) => { const bar = Core.offerBar(S, S.you, p.id, k), will = Core.wouldAccept(S, p.id, k), stop = bar || (asked && k !== 'gift' ? 'Ask again next turn.' : ''); return `<button class="row" data-act="offer:${p.id}:${k}" ${stop ? 'disabled' : ''}>${plate(i, null, 1)}<span class="t"><span class="n">${esc(D.offers[k].name)}</span><span class="d">${esc(stop || D.offers[k].blurb)}</span></span>${stop || k === 'gift' ? '' : `<span class="r ${will ? 'good' : 'bad'}">${will ? 'Would<br>accept' : 'Would<br>refuse'}</span>`}</button>`; };
      return `<div class="rival"><div class="head">${plate(p.people, p.people)}<h3>${esc(p.name)}<span class="sub">${war ? '<b class="bad">At war with you</b>' : `${MOOD(v)}, ${v > 0 ? '+' : ''}${v}`}${deals.length ? '. ' + esc(deals.map(d => `${D.offers[d.type].name} until turn ${d.until}`).join(', ')) : ''}</span></h3></div>
        <div class="stance" role="img" aria-label="${MOOD(v)}, ${v} on a scale from minus 100 to 100"><i style="left:${(v + 100) / 2}%"></i></div>
        ${why.length ? `<ul class="why">${why.map(r => `<li><span>${esc(r.text)}</span><b class="${r.n < 0 ? 'bad' : 'good'}">${r.n > 0 ? '+' : ''}${r.n}</b></li>`).join('')}</ul>` : `<p class="mute">${esc(about.blurb)}</p>`}
        <div class="acts">${waiting ? btn('Answer their offer', 'offers', 'sun', 'deal') : ''}${sure === p.id ? `<p style="flex:1 1 100%"><b>Go to war with the ${esc(p.name)}?</b> Every deal between you ends, and other empires will trust you less.</p>${btn('Declare war', `war:${p.id}`, 'coral', 'sword')}${btn('Keep the peace', 'unsure', 'plain')}` : `<div style="flex:1 1 100%">${can.map(offerBtn).join('')}</div>` + (war ? '' : barWar ? `<p class="mute">${esc(barWar)}</p>` : btn('Declare war', `sure:${p.id}`, 'plain', 'sword'))}</div><div class="rule"></div></div>`;
    }).join('');
    panel({ title: 'Rivals', body, onClose: () => { sure = null; refresh(); } });
  }

  // ---- Power
  const PARTS = [['people', 'People'], ['land', 'Land'], ['crafts', 'Research'], ['works', 'Great works'], ['homes', 'Capitals']];
  function powerRows() {
    const st = standing().sort((a, b) => b.total - a.total), max = Math.max(1, st[0].total), met = you().met || [];
    return st.map(s => { const known = s.p === S.you || met.includes(s.p) || S.over, pp = people(s.p); return `<div class="row">${known ? plate(pp, pp, 1) : plate('lock', null, 1)}<span class="t"><span class="n">${known ? esc(S.players[s.p].name) + (s.p === S.you ? ' (you)' : '') : 'Unknown empire'}</span><span class="meter" style="display:block;${known ? `--p:${UI.COLOR[pp]}` : '--p:#6b7f79'}"><i style="width:${Math.max(0, s.total / max * 100)}%"></i></span>${known ? `<span class="d">${PARTS.filter(p => s.parts[p[0]]).map(p => `${p[1]} ${Math.round(s.parts[p[0]])}`).join(', ')}</span>` : ''}</span><span class="r">${Math.round(s.total)}</span></div>`; }).join('');
  }
  const WAYS = () => `<div class="row">${plate('power', null, 1)}<span class="t"><span class="n">Highest Power at turn ${D.turns}</span><span class="d">People, land, research, great works and capitals all count.</span></span></div><div class="row">${plate('tide', null, 1)}<span class="t"><span class="n">Finish the Sea Gate</span><span class="d">A great work in three stages. It needs late research, and every rival can see it rise.</span></span></div><div class="row">${plate('city', null, 1)}<span class="t"><span class="n">Hold 3 of the 4 capitals</span><span class="d">Capture two rival capitals and keep your own.</span></span></div>`;
  function power() { panel({ title: 'Power', body: `<div class="bars">${powerRows()}</div><h3 class="group">Ways to win</h3>${WAYS()}` }); }
  function help() { panel({ title: 'How to win', body: `<p>Found cities, research, and grow stronger than three rivals. The sea falls after turns ${falls().slice(0, -1).join(', ')} and ${falls().slice(-1)}. Each fall opens new land and leaves old harbours dry.</p>${WAYS()}` }); }

  const HOW = { fall: 'because your last city was lost', power: 'by holding the highest Power', gate: 'by finishing the Sea Gate', seagate: 'by finishing the Sea Gate', homes: 'by holding three capitals', capitals: 'by holding three capitals', last: 'as the last empire standing' };
  function gameOver() {
    $('say').hidden = true;
    const o = S.over, won = o.winner === S.you, w = S.players[o.winner];
    if (!hist.length || hist[hist.length - 1].t !== S.turn) record();
    hintsOff = true; store.set(SEEN, { done: [...hints], off: true }); store.del(SAVE); clearHint(); sel = null; refresh();
    Sound.play(won ? 'win' : 'lose');
    panel({
      title: won ? 'You win' : w ? `The ${esc(w.name)} wins` : 'Your empire has fallen', close: false, icon: w ? plate(w.people, w.people) : '',
      body: `<p>${o.how === 'fall' ? `Your last city was lost on turn ${S.turn}. The strongest empire left takes the win.` : `${won ? 'You won' : 'They won'} ${HOW[o.how] || ''} on turn ${S.turn}.`}</p>${UI.chart(hist, S.players, falls(), UI.COLOR)}<div class="bars">${powerRows()}</div>`,
      foot: btn('Look at the map', 'peek', 'plain') + btn('New game', 'home', 'sun')
    });
  }

  function menu() {
    panel({
      title: 'Menu',
      body: [['resume', 'next', 'Back to the game', 'Saved every turn on this device.'], ['endnow', 'skip', 'End turn now', 'Skips anything still waiting.'], ['sound', Sound.muted ? 'mute' : 'sound', Sound.muted ? 'Sound is off' : 'Sound is on', 'Tap to change.'], ['hints', 'warn', hintsOff ? 'Hints are off' : 'Hints are on', 'Tap to change.'], ['help', 'power', 'How to win', 'Three ways, and when the sea falls.'], ['home', 'city', 'Title screen', 'Your game is kept.']]
        .map(([a, i, n, d]) => `<button class="row" data-act="${a}">${plate(i, null, 1)}<span class="t"><span class="n">${n}</span><span class="d">${d}</span></span></button>`).join('')
    });
  }

  // ---- Shoreline preview
  function setLegend(on) {
    legend = on; document.body.classList.toggle('legend', on); $('legend').hidden = !on;
    if (!on) return;
    const f = nextFall(), left = f - S.turn + 1, mine = S.towns.filter(t => t.owner === S.you && t.harbour === 'live');
    const lose = mine.filter(t => Core.near(t.i, 1).every(i => i === t.i || !Core.isSea(S, i) || Core.willBare(S, i) === falls().indexOf(f) + 1));
    const fall = falls().indexOf(f) + 1, R = D.tune.bareClaim;
    const mineSoon = S.tiles.filter((t, i) => { if (!seen(i) || Core.willBare(S, i) !== fall) return false; if (t.owner >= 0) return t.owner === S.you; let best = null, bd = R + 1; for (const c of S.towns) { const d = Core.dist(c.i, i); if (d < bd) { bd = d; best = c; } } return best && best.owner === S.you; }).length;
    $('legend').innerHTML = `<h3>The next shoreline</h3><p class="note">Marked water becomes land at the end of turn ${f}, ${plural(left, 'turn')} from now.${lose.length ? ` <b>${esc(lose.map(t => t.name).join(', '))} will lose the coast.</b>` : mine.length ? ' Your harbours keep their water.' : ''}</p><p class="note">Your cities would claim ${plural(mineSoon, 'tile')}. That pays ${mineSoon * D.tune.bareGold} gold and ${mineSoon * D.tune.bareLore} knowledge.</p><div class="acts">${btn('Done', 'untide', 'sun')}</div>`;
  }

  // ---- Hints: one at a time, once each, first game only
  function hint(id, text) {
    if (hintsOff || hints.has(id) || hintNow === id || !playing) return;
    clearHint();
    hintNow = id; $('hint').innerHTML = `<p>${text}</p><button class="x" data-act="hintok" aria-label="Dismiss hint">${ic('check')}</button>`; $('hint').hidden = false;
  }
  function clearHint() { if (!hintNow) return; hints.add(hintNow); hintNow = null; $('hint').hidden = true; store.set(SEEN, { done: [...hints], off: hintsOff }); }

  // ---- Commands from buttons
  const DO = {
    main() { clearHint(); mainAction().run(); },
    continue() { const s = loadSave(); if (!s) return title(); try { S = s.state; hist = s.hist || []; skipped = new Set(s.skipped || []); enter(s.cam || View.camera()); } catch (e) { console.error(e); store.del(SAVE); title(); say('That save could not be opened. Start a new game.', 5000); } },
    new: newGame, start, help, menu, power, rivals, research, offers,
    pickpeople(p) { keepSeed(); setup.people = p; repaintSetup(); }, picklevel(l) { keepSeed(); setup.level = l; repaintSetup(); },
    sound(_, b) { Sound.start(); Sound.toggle(); if ($('title').hidden) menu(); else title2(); },
    hints() { hintsOff = !hintsOff; if (!hintsOff) hints = new Set(); clearHint(); store.set(SEEN, { done: [...hints], off: hintsOff }); menu(); },
    resume() { closePanel(); }, endnow() { closePanel(true); endTurn(); },
    home() { save(); title(); }, peek() { closePanel(true); $('bar').hidden = true; $('hint').hidden = true; sel = null; $('busy').innerHTML = `<b>Game over</b>${btn('Results', 'results', 'sun')}`; $('busy').hidden = false; },
    results() { $('busy').hidden = true; gameOver(); },
    close() { closePanel(); }, deselect() { select(null); }, cancel() { pending = null; refresh(); }, undo: takeBack,
    skip(id) { skip(+id); }, wake(id) { act({ type: 'wake', unit: +id }); }, sleep(id) { act({ type: 'sleep', unit: +id }, () => { if ((unit(+id) || {}).asleep) sel = null; }); },
    fort(id) { act({ type: 'fort', unit: +id }); },
    salvage(id) { act({ type: 'salvage', unit: +id }); },
    picker(id) { picker(+id); hint('pick', 'One thing at a time. A harbour is strong while the city touches the sea.'); },
    make(t, kind, id) { closePanel(true); act({ type: 'build', town: +t, kind, id }, () => { sel = null; }); },
    buy(t) { act({ type: 'buy', town: +t }); }, lean(t, l) { act({ type: 'lean', town: +t, lean: l }); },
    study(id) { closePanel(true); act({ type: 'study', id }); },
    answers(id) { answers(+id); },
    answer(t, choice) { closePanel(true); if (choice === 'follow') return chooseShore(+t); act({ type: 'answer', town: +t, choice }, () => { if (choice === 'channel') say(`${town(+t).name} has cut a canal. Its harbour stays open.`, 3500); nextAnswer(); }); },
    shoreback(id) { endShore(); refresh(); answers(+id); }, settle(id, i) { moveTo = { town: +id }; relocate(+i); },
    offer(p, kind) { act({ type: 'offer', to: +p, kind }, rivals); },
    sure(p) { sure = +p; rivals(); }, unsure() { sure = null; rivals(); },
    war(p) { sure = null; closePanel(true); act({ type: 'offer', to: +p, kind: 'war' }); },
    reply(id, yes) { closePanel(true); act({ type: 'reply', offerId: +id, yes: yes === '1' }); },
    tide() { if (!nextFall()) return say('That was the last Sea Fall. The shoreline will not change again.'); if (busy) return; closePanel(true); sel = pending = null; clearHint(); setLegend(!legend); lastZoom = 0.6; focus(homeOf(you()), 0.6); refresh(); },
    untide() { setLegend(false); refresh(); }, hurry() { View.hurry(); }, hintok: clearHint
  };
  function repaintSetup() { const y = document.querySelector('#panel .body').scrollTop; newGame(); document.querySelector('#panel .body').scrollTop = y; const c = document.querySelector('#panel [aria-checked=true]'); if (c) c.focus({ preventScroll: true }); }
  const keepSeed = () => { if ($('seed')) setup.seed = $('seed').value; };
  function title2() { const b = $('title').querySelector('[data-act=sound]'); b.innerHTML = `${ic(Sound.muted ? 'mute' : 'sound')}<span>${Sound.muted ? 'Sound off' : 'Sound on'}</span>`; b.setAttribute('aria-pressed', !Sound.muted); }
  UI.onAct = (name, args, b) => { const f = DO[name]; if (!f) return; if (!['main', 'make', 'study', 'sound'].includes(name)) Sound.play('tap'); f(...args, b); };

  // ---- Input
  UI.gestures($('world'), {
    down() { stopGlide(); if (busy) View.hurry(); },
    pan(x, y) { View.pan(x, y); }, zoom(f, x, y) { stopGlide(); View.zoomBy(f, x, y); lastZoom = Math.max(0.4, Math.min(2.4, lastZoom * f)); }, fling(x, y) { View.fling(x, y); }, tap: tapWorld
  });
  addEventListener('pointerdown', () => Sound.start(), { capture: true });
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') { if (e.key === 'Enter') start(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    Sound.start();
    const k = e.key.toLowerCase(), on = document.activeElement && document.activeElement.closest('button,summary');
    if (k === 'escape') { if (closePanel() || panelOpen()) return; if (legend) return DO.untide(); if (pending) return DO.cancel(); return playing && select(null); }
    if (panelOpen() || !playing) return;
    const pan = { arrowleft: [60, 0], a: [60, 0], arrowright: [-60, 0], d: [-60, 0], arrowup: [0, 60], w: [0, 60], arrowdown: [0, -60], s: [0, -60] }[k];
    if (pan) { e.preventDefault(); stopGlide(); return View.pan(...pan); }
    if (k === '+' || k === '=') return View.zoomBy(1.2, innerWidth / 2, innerHeight / 2);
    if (k === '-') return View.zoomBy(1 / 1.2, innerWidth / 2, innerHeight / 2);
    if ((k === 'enter' || k === ' ') && !on) { e.preventDefault(); return busy ? View.hurry() : legend ? DO.untide() : DO.main(); }
    if (busy) return;
    if (k === 'u') takeBack(); if (k === 'm') { Sound.toggle(); say(Sound.muted ? 'Sound off' : 'Sound on'); } if (k === 'r') research(); if (k === 'p') power(); if (k === 't') DO.tide();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); Sound.hush(document.hidden); });
  addEventListener('pagehide', save);

  if (!View.init($('world'))) { $('title').hidden = false; $('title').innerHTML = '<h1><span>Pangaea</span><span>Rising</span></h1><div class="slab" style="padding:18px"><b>This game needs 3D graphics.</b> Turn on WebGL or hardware acceleration in your browser, then reload.</div>'; return; }
  View.onframe = UI.follow;
  title();
  root.App = { get state() { return S; }, set state(s) { S = s; View.load(S); refresh(); }, get sel() { return sel; }, get busy() { return busy; }, get pending() { return pending; }, DO, refresh, todos, endTurn, act };
})(window);
