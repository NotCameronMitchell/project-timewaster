// Pangaea Rising: game state, turn flow, screens, saving.
(function (root) {
  'use strict';
  const { $, ic, esc, yields, plate, hp, btn, gauge, panel, closePanel, panelOpen, sheet, say } = UI;
  const Core = root.Core, View = root.View, D = Core.DATA;
  const SAVE = 'pangaea-rising-save-2', OLD_SAVE = 'pangaea-rising-save', SEEN = 'pangaea-rising-hints', VERSION = 3, TOLD = 'pangaea-rising-told';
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
  let comer = null;           // the unit that was selected when a city was opened, so it can still be sent there
  let auto = false;           // turns are being run on
  let moveTo = null;          // a stranded city choosing its new shore: {town, sites}
  let framing = 0;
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
    // Discoveries already shown go to the back of the queue in later games.
    if (Array.isArray(S.told) && S.told.length) { const old = store.get(TOLD); store.set(TOLD, (Array.isArray(old) ? old : []).filter(id => !S.told.includes(id)).concat(S.told).slice(-60)); }
    store.set(SAVE, { v: VERSION, state: S, hist, skipped: [...skipped], cam: camera() });
  }
  const camera = () => View.camera();
  let lastZoom = 1;
  // Only a save with everything today's rules need is offered; anything else counts as an old game.
  function loadSave() {
    const s = store.get(SAVE), g = s && s.state;
    try {
      const good = s.v === VERSION && g.v === 2 && !g.over && g.tiles.length === g.W * g.H && 'fort' in g.tiles[0] && g.players.length > 1 && g.players.every(p => D.peoples[p.people] && p.seen && p.craft) && Array.isArray(g.towns) && Array.isArray(g.units) && g.units.every(u => D.units[u.kind]);
      if (!good) return null;
      Core.todo(g); Core.standing(g); Core.income(g, g.you);
      return s;
    } catch (e) { return null; }
  }
  const outdated = () => { try { return !loadSave() && !!(localStorage.getItem(OLD_SAVE) || localStorage.getItem(SAVE)); } catch (e) { return false; } };
  // The part of the screen the world really has: under the strip, above whatever sheet is open.
  function openView() {
    const wide = innerWidth >= 720, st = ($('hud').hidden ? 0 : $('hud').getBoundingClientRect().bottom), rect = e => { if (e.hidden) return null; const q = e.getBoundingClientRect(); return q.width && q.height ? q : null; };
    const sh = rect($('sheet')) || rect($('legend')), bar = rect($('bar')) || rect($('busy'));
    let b = bar ? bar.top : innerHeight, rgt = innerWidth, lft = 0;
    if (sh && sh.width) { if (wide && sh.left > innerWidth * 0.4) rgt = sh.left; else if (wide && sh.right < innerWidth * 0.6) lft = sh.right; else b = Math.min(b, sh.top); }
    const card = $('scene').className === 'find' && !$('scene').hidden && $('scene').firstElementChild; if (card) { const k = card.getBoundingClientRect(); if (wide && k.left > innerWidth * 0.4) rgt = k.left; else b = innerHeight - card.offsetHeight - 8; }
    const top = rect($('news')) || rect($('hint'));
    return { l: lft, t: st + 4, r: rgt, b: b - 4, mini: $('side').hidden ? null : $('side').getBoundingClientRect(), notes: top && top.height ? top : null };
  }
  // Leave the camera alone when the tile is already comfortably in view; otherwise glide. Never jump in play.
  let glide = 0;
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  function focus(i, zoom, ms) {
    if (!Number.isInteger(i) || i < 0) return Promise.resolve();
    cancelAnimationFrame(glide);
    const v = playing && !document.body.classList.contains('spectacle') ? openView() : { l: 0, t: 0, r: innerWidth, b: innerHeight }, p = View.project(i);
    const mx = Math.min(70, (v.r - v.l) * 0.18), my = Math.min(70, (v.b - v.t) * 0.2), tt = Math.max(v.t, v.notes && innerWidth < 720 ? v.notes.bottom : 0);
    if (zoom == null && p.x > v.l + mx && p.x < v.r - mx && p.y > tt + my * 0.7 && p.y < v.b - my && p.scale > 0.7) return Promise.resolve();
    const from = View.camera(), D0 = calm.matches ? 0 : ms == null ? 480 : ms;
    // The map can't pan past its rim, so step closer if the target would still be under a panel.
    let z = zoom || (p.scale < 0.75 ? 1.05 : undefined);
    for (let n = 0; n < 5; n++) {
      View.focus(i, { zoom: z, ms: 0 });
      let q = View.project(i); View.pan((v.l + v.r) / 2 - q.x, (tt + v.b) / 2 + 8 - q.y);
      fillWithLand(v, tt, i, mx, my); q = View.project(i);
      if (q.x > v.l + 30 && q.x < v.r - 30 && q.y > tt + 20 && q.y < v.b - 30) break;
      z = q.scale * 1.3;
    }
    if (!D0) return Promise.resolve();
    const to = View.camera(), t0 = performance.now(), mix = (a, b, e) => a + (b - a) * e;
    View.setCamera(from);
    return new Promise(done => { const step = now => { const t = Math.max(0, Math.min(1, (now - t0) / D0)), e = t * t * (3 - 2 * t); View.setCamera({ x: mix(from.x, to.x, e), z: mix(from.z, to.z, e), span: mix(from.span, to.span, e) }); if (t < 1) glide = requestAnimationFrame(step); else done(); }; glide = requestAnimationFrame(step); setTimeout(done, D0 + 400); });
  }
  // Shift the view so known land fills the clear area, not cloud or table, while the target stays comfortably inside.
  function fillWithLand(v, top, i, mx, my) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const see = you().seen;
    for (let k = 0; k < see.length; k++) if (see[k]) { const q = View.project(k); if (!q || !isFinite(q.x) || !isFinite(q.y)) continue; if (q.x < x0) x0 = q.x; if (q.x > x1) x1 = q.x; if (q.y < y0) y0 = q.y; if (q.y > y1) y1 = q.y; }
    if (x0 > x1) return;
    const want = (lo, hi, a, b) => hi - lo <= b - a ? (a + b - lo - hi) / 2 : hi < b ? b - hi : lo > a ? a - lo : 0, keep = (d, at, a, b) => a > b ? 0 : Math.max(a - at, Math.min(b - at, d)), t = View.project(i);
    const dx = keep(want(x0 - 30, x1 + 30, v.l, v.r), t.x, v.l + mx, v.r - mx), edge = View.project((S.H - 1) * S.W + i % S.W).y + 24, low = edge < v.b && edge - y1 < 90 ? v.b - edge : null, dy = keep(low != null ? low : (S.turn <= 6 ? v.b - y1 - 6 : want(y0 - 24, y1 + 24, top, v.b)), t.y, top + my, v.b - my);
    if (Math.abs(dx) + Math.abs(dy) > 2) View.pan(dx, dy);
  }
  // Drags stop a little way past the land you know, so you can't get lost in cloud.
  const worldWide = c => c.span * innerWidth / innerHeight * 0.95;   // how much world the screen is wide
  let leashKey = '';
  function leash() {
    if (!playing || document.body.classList.contains('spectacle')) return;
    const c = View.camera(), k = c.x.toFixed(2) + ',' + c.z.toFixed(2); if (k === leashKey) return; leashKey = k;
    const v = openView(), px = worldWide(c) / innerWidth, dz = ((v.t + v.b) - innerHeight) / 2 * px / 0.76, dx = ((v.l + v.r) - innerWidth) / 2 * px;
    const see = you().seen; let bd = 1e9, bx = 0, bz = 0;
    for (let i = 0; i < see.length; i++) if (see[i]) { const z = 1.5 * (i / S.W | 0), x = Math.sqrt(3) * (i % S.W + 0.5 * ((i / S.W | 0) & 1)), d = (x - c.x - dx) * (x - c.x - dx) + (z - c.z - dz) * (z - c.z - dz); if (d < bd) { bd = d; bx = x; bz = z; } }
    const d = Math.sqrt(bd), max = 0.1; if (d > max && d < 1e4) { const f = 1 - max / d; View.setCamera({ x: c.x - (c.x + dx - bx) * f, z: c.z - (c.z + dz - bz) * f, span: c.span }); leashKey = ''; }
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
    ['hud', 'bar', 'hint', 'busy', 'side', 'news', 'goal', 'cap', 'scene'].forEach(x => { $(x).hidden = true; });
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
    S = Core.newGame({ seed, people: who, level: setup.level, seenEvents: store.get(TOLD) || [] });
    store.del(OLD_SAVE); hist = []; skipped = new Set(); record(); enter(null);
    save();
  }
  function enter(cam) {
    playing = true; sel = pending = undo = null; closePanel(true); $('title').hidden = true;
    View.load(S); Sound.setSea(S.sea);
    if (cam) View.setCamera(cam);
    else focus(homeOf(you()), 1.25, 700);
    readyLeaders();
    refresh();
    advance();
    if (cam && !sel) focus(homeOf(you()), null, 0);
    if (!cam) hint('start', `You lead the ${you().name}. Your settlers are ready. The yellow button always does the next thing.`);
  }
  function record() { hist.push({ t: S.turn, v: standing().sort((a, b) => a.p - b.p).map(s => s.total) }); }
  const standing = () => Core.standing(S).slice();

  // ---- Nothing is offered unless the rules would accept it now, and nothing is offered again after it failed this turn
  let tried = new Map(), ideas = new Map(), failed = new Set();
  const keyOf = a => `${S.turn}|${JSON.stringify(a)}`;
  const whyNot = a => { const k = keyOf(a); if (failed.has(k)) return 'That did not work.'; if (!tried.has(k)) { let q; try { const r0 = Core.act(JSON.parse(JSON.stringify(S)), a); q = r0 && r0.ok ? '' : (r0 && r0.why) || 'That is not possible now.'; } catch (x) { q = 'That is not possible now.'; } tried.set(k, q); } return tried.get(k); };
  const can = a => !whyNot(a);
  const fresh = () => { tried = new Map(); ideas = new Map(); };
  // Settling and scouting stop paying in the last turns.
  const closing = () => S.turn >= D.turns - 2;
  const foesNear = (i, n) => S.units.some(x => (you().war || []).includes(x.owner) && seen(x.i) === 2 && Core.dist(x.i, i) <= n);
  const ideaFor = q => { if (!ideas.has(q.id)) ideas.set(q.id, suggest(q)); return ideas.get(q.id); };
  // A unit asks for orders only when it has something worth doing.
  function idle(q) {
    const civil = canFound(q), scout = info(q, S.you).scout;
    if ((civil || scout) && closing() && S.towns.some(t => t.owner === S.you)) return true;
    if (civil && can({ type: 'found', unit: q.id })) return false;
    const g = ideaFor(q); return g ? !!g.chore : !q.beached;
  }
  // Units with nothing to do rest by themselves, so quiet turns can run on.
  function settleDown() { fresh(); for (const q of S.units.filter(q => q.owner === S.you && !q.asleep && q.order == null && !exploring(q.id))) if (idle(q)) Core.act(S, { type: 'sleep', unit: q.id }); fresh(); }

  // ---- What the big button does
  // The opening brings in one new thing a turn: city, then research, then an ambition, then discoveries.
  const FROM = { study: 2, ambition: 3, event: 4 };
  function todos() {
    const at = S.event && S.event.i, there = Number.isInteger(at) && S.units.some(u => u.owner === S.you && Core.dist(u.i, at) <= 1);
    const list = (Core.todo(S) || []).filter(t => !(t.type === 'unit' && (skipped.has(t.id) || exploring(t.id) || !unit(t.id) || idle(unit(t.id))))
      && !stuck.has(t.type + t.id) && !(S.turn < (FROM[t.type] || 0) && !(t.type === 'event' && there && S.turn > 1)));
    // Units come nearest first from wherever you last were, so one area is finished before the next.
    const from = around >= 0 ? around : homeOf(you()), far = t => Core.dist(unit(t.id).i, from) - (/attack/.test(t.text) ? 2 : 0);
    const us = list.filter(t => t.type === 'unit' && unit(t.id)).sort((a, b) => far(a) - far(b) || a.id - b.id); let k = 0;
    const out = list.map(t => t.type === 'unit' ? us[k++] || t : t), b = out.every(t => t.type === 'end') && goodBuy();
    return b ? [{ type: 'spend', id: 0, text: b.text }].concat(out) : out;
  }
  let around = -1, stuck = new Set();
  const offersToBuy = () => Core.bestBuys(S).filter(b => !(b.action.kind === 'gift' && (S.gave || {})[b.action.to] === S.turn));
  const goodAgain = () => you().salt >= 150 && offersToBuy().some(b => b.ok);
  // A pile of gold is a chance: every few turns, the best thing it can buy.
  function goodBuy() { return you().salt >= 150 && !(S.turn < (S.spendFrom || 0)) && Core.bestBuys ? offersToBuy().find(b => b.ok && can(b.action)) : null; }
  function nextTodo() { return todos()[0] || { type: 'end', text: 'End turn' }; }
  function mainAction() {
    if (S.over) return { text: 'See the results', cls: 'sun', icon: 'power', run: gameOver };
    if (pending) return pending.kind === 'attack' ? { text: 'Not yet', cls: 'wait', icon: 'close', run: () => DO.cancel() } : { text: pending.settle ? 'Send the settlers' : 'Move here', cls: 'sun', icon: 'move', run: confirm };
    const n = nextTodo();
    if (n.type === 'event') return { text: 'See the discovery', cls: 'sun', icon: 'find', run: eventView };
    if (n.type === 'spend') return { text: 'Spend your gold', cls: 'sun', icon: 'salt', run: () => doTodo(n) };
    if (n.type === 'ambition') return { text: 'Choose an ambition', cls: 'sun', icon: 'goal', run: goals };
    if (n.type === 'start') return { text: `Choose how ${town(n.id).name} begins`, cls: 'sun', icon: 'city', run: () => doTodo(n) };
    if (n.type === 'end' && quiet()) return { text: 'Run turns until something happens', cls: 'coral', icon: 'skip', run: runOn };
    if (sel && sel.type === 'unit' && n.type !== 'answer') {
      const u = unit(sel.id), needs = u && todos().some(t => t.type === 'unit' && t.id === u.id);
      if (needs) {
        if (canFound(u)) { const s = Core.siteScore(S, S.you, u.i); if (s && s.ok && can({ type: 'found', unit: u.id })) return { text: S.towns.some(t => t.owner === S.you) ? 'Found a city here' : 'Found your first city', cls: 'sun', icon: 'city', run: () => act({ type: 'found', unit: u.id }) }; }
        const g = ideaFor(u); if (g) return g;
        return { text: `Skip ${unitName(u)}`, cls: 'wait', icon: 'skip', run: () => skip(u.id) };
      }
    }
    const text = n.type === 'offer' ? 'Answer an offer' : n.type === 'answer' ? (town(n.id).name.length > 12 ? 'Answer the Sea Fall' : `Decide for ${town(n.id).name}`) : n.type === 'build' && town(n.id).name.length > 12 ? 'Choose what to build' : n.text;
    return { text, cls: n.type === 'end' ? 'coral' : 'sun', icon: { end: 'tide', study: 'study', build: 'work', unit: 'move', answer: 'coast', offer: 'deal' }[n.type], run: () => doTodo(n) };
  }
  function doTodo(n) {
    if (n.type === 'end') return quiet() ? runOn() : endTurn();
    if (n.type === 'event') return eventView();
    if (n.type === 'spend') { S.spendFrom = S.turn + 4; sel = null; refresh(); return treasury(); }
    if (n.type === 'ambition') return goals();
    if (n.type === 'start') { select({ type: 'town', id: n.id }); return startPanel(n.id); }
    if (n.type === 'study') return research();
    if (n.type === 'build') { const t = town(n.id); if (t) { select({ type: 'town', id: t.id }, true); picker(t.id); } return; }
    if (n.type === 'unit') return select({ type: 'unit', id: n.id }, true);
    if (n.type === 'answer') return answers(n.id);
    if (n.type === 'offer') return offers();
  }
  // ---- Exploring by itself, until something is worth a look
  const exploring = id => (S.explore || []).includes(id);
  const unseenNear = (i, n) => Core.near(i, n).reduce((k, j) => k + (seen(j) ? 0 : 1), 0);
  function exploreTo(u) {
    let best = -1, bv = 0;
    for (const k of Object.keys(Core.reach(S, u.id))) { const i = +k, f = S.tiles[i].find, v = unseenNear(i, 2) + (f && !Core.isSea(S, i) ? 40 : 0) + Core.dist(i, u.i) * 0.1; if (v > bv && (v >= 1)) { bv = v; best = i; } }
    if (best >= 0) return best;
    const edge = []; for (let i = 0; i < S.tiles.length; i++) if (seen(i) && unseenNear(i, 1)) edge.push([Core.dist(i, u.i), i]);
    edge.sort((a, b) => a[0] - b[0]); for (const [, i] of edge.slice(0, 14)) if ((Core.path(S, u.id, i) || []).length) return i;
    return -1;
  }
  const stopExploring = id => { S.explore = (S.explore || []).filter(q => q !== id); };
  // One step for a scout. Says why it stopped, or null if it carries on.
  async function exploreStep(id, show) {
    const u = unit(id); if (!u) { stopExploring(id); return null; }
    const name = unitName(u), danger = () => { const q = unit(id); return q ? S.units.find(x => (you().war || []).includes(x.owner) && seen(x.i) === 2 && Core.dist(x.i, q.i) <= 2) : null; }, foe0 = danger();
    let why = null;
    for (let n = 0; n < 3 && !why; n++) {
      const live = unit(id); if (!live || live.moves <= 0) break;
      const to = exploreTo(live);
      if (to < 0) { stopExploring(id); Core.act(S, { type: 'sleep', unit: id }); return `${name} has seen all it can reach, and is resting`; }
      const towns = new Set(S.towns.filter(q => q.owner !== S.you && seen(q.i)).map(q => q.id)), r = Core.act(S, { type: 'move', unit: id, to });
      if (!r.ok) { if (!n) { stopExploring(id); why = `${name} is blocked`; } break; }
      const q = unit(id); if (q && q.order != null) Core.act(S, { type: 'wake', unit: id });
      if (show || r.events.some(e => e.type === 'move' && View.visible && View.visible(e.path[e.path.length - 1]))) { setBusy(true, true); try { if (show) focus(live.i); await View.play(r.events, S, { speed: speed === 'instant' ? 'instant' : 'quick' }); } finally { setBusy(false); } }
      await meetings(r.events); await cheer(r.events);
      const got = r.events.find(e => (e.type === 'find' || e.type === 'salvage') && e.seen !== false); if (got && got.text) say(got.text, 3500);
      if (!unit(id)) why = `${name} was lost`; else if (unit(id).hp < 5) why = `${name} is badly hurt`; else if (danger() && !foe0) why = `${name} has met an enemy`;
      const found = S.towns.find(t => t.owner !== S.you && seen(t.i) && !towns.has(t.id)); if (found && !why) sights.push({ w: 6, t: `${name} found ${found.name}`, i: found.i, icon: 'city', p: found.owner });
    }
    if (why) stopExploring(id); return why;
  }
  let sights = [];
  async function exploreAll() {
    const out = []; sights = []; for (const id of closing() ? [] : (S.explore || []).slice()) { const u = unit(id), i = u ? u.i : -1, why = await exploreStep(id, false); if (why) out.push({ w: 7, t: why, i: unit(id) ? unit(id).i : i, icon: 'move', stop: !/resting/.test(why) }); }
    alarms(out); if (out.length || sights.length) refresh(); save(); return out.concat(sights);
  }
  // Resting units are left alone until an enemy comes close, and then asked only once.
  function alarms(out) {
    const foes = S.units.filter(x => (you().war || []).includes(x.owner) && seen(x.i) === 2), was = new Set(S.alarm || []), now = [];
    for (const u of S.units) if (u.owner === S.you) { const f = foes.find(x => Core.dist(x.i, u.i) <= 3); if (!f) continue; now.push(u.id); if (u.asleep && !was.has(u.id) && !info(u, S.you).civil) { Core.act(S, { type: 'wake', unit: u.id }); out.push({ w: 7, t: `An enemy is close to your ${unitName(u)}`, i: u.i, icon: 'warn', stop: true }); } }
    S.alarm = now;
  }
  async function explore(id) {
    undo = null; S.explore = (S.explore || []).filter(q => q !== id).concat(id); sel = null; const why = await exploreStep(id, true);
    if (why) { say(why + '.', 3500); if (unit(id) && unit(id).moves >= 1) sel = { type: 'unit', id }; } refresh(); save(); if (!sel) advance();
  }
  // The most useful thing this unit could do now. Skip is only offered when there is nothing better.
  function suggest(u) {
    const K = info(u, S.you), sun = (text, icon, run, chore) => ({ text, cls: 'sun', icon, run, idea: true, chore }), rest = text => sun(text, 'sleep', () => DO.sleep(u.id), true);
    if (u.beached) return null;
    if (canFound(u)) {
      if (sitesFor(u).some(q => q.i !== u.i)) return sun('Go to a good site', 'city', () => showSite(u));
      const to = exploreTo(u); return to >= 0 && can({ type: 'move', unit: u.id, to }) ? sun('Look for land', 'move', () => act({ type: 'move', unit: u.id, to })) : null;
    }
    const hit = Core.targets(S, u.id).map(i => [i, Core.preview(S, u.id, i)]).filter(x => x[1] && !x[1].dies).sort((a, b) => (b[1].kills ? 9 : 0) + b[1].deal - b[1].take - ((a[1].kills ? 9 : 0) + a[1].deal - a[1].take))[0];
    if (hit && can({ type: 'attack', unit: u.id, to: hit[0] }) && (hit[1].kills || hit[1].deal >= hit[1].take)) return sun('See the attack', 'sword', () => { pending = { at: performance.now(), kind: 'attack', to: hit[0], path: [u.i, hit[0]], preview: hit[1] }; refresh(); });
    const reach = Object.keys(Core.reach(S, u.id)).map(Number), loot = reach.find(i => S.tiles[i].find && seen(i) && !Core.isSea(S, i) && ['ruin', 'wreck'].includes(S.tiles[i].find) && can({ type: 'move', unit: u.id, to: i }));
    if (loot != null) return sun(S.tiles[loot].find === 'ruin' ? 'Search the ruins' : 'Search the wreck', 'find', () => act({ type: 'move', unit: u.id, to: loot }));
    if (K.scout) { const to = exploreTo(u); return to >= 0 && can({ type: 'move', unit: u.id, to }) ? sun('Explore', 'move', () => explore(u.id)) : rest('Rest here'); }
    if (u.hp < 6) return rest('Rest and recover');
    // Guarding is only worth asking about while an enemy is near the city.
    const at = S.towns.find(t => t.i === u.i && t.owner === S.you); if (at) return rest(`Guard ${at.name}`);
    const bare = S.towns.filter(t => t.owner === S.you && !unitAt(t.i) && foesNear(t.i, 4) && Core.dist(t.i, u.i) <= 8 && can({ type: 'move', unit: u.id, to: t.i })).sort((a, b) => Core.dist(a.i, u.i) - Core.dist(b.i, u.i))[0];
    if (bare) return sun(`Go and guard ${bare.name}`, 'shield', () => act({ type: 'move', unit: u.id, to: bare.i }));
    return rest('Hold here');
  }
  function skip(id) { skipped.add(id); const q = unit(id); if (q && (q.beached || canFound(q))) Core.act(S, { type: 'sleep', unit: id }); sel = null; Sound.play('tap'); refresh(); advance(); }
  // Hand the thumb the next unit without being asked, so the big button always acts at once.
  // In the first turns little is known, so the land sits low on the screen and cloud stays at the top.
  function frameLand() {
    clearTimeout(framing); if (S.turn > 6) return;
    framing = setTimeout(() => { if (!playing || busy || S.turn > 6 || panelOpen() || legend || moveTo || !$('scene').hidden || (sel && sel.type === 'town')) return; focus(sel && sel.type === 'unit' && unit(sel.id) ? unit(sel.id).i : homeOf(you()), innerWidth < innerHeight ? 1.5 : 1.1); }, 320);
  }
  function advance() {
    frameLand();
    if (!playing || busy || S.over || panelOpen() || legend || moveTo || !$('scene').hidden) return;
    if (sel) return;
    const n = nextTodo(); if (n.type === 'unit' && unit(n.id)) select({ type: 'unit', id: n.id }, true);
  }
  const canFound = u => u.owner === S.you && u.kind === 'barge';

  // ---- Selection and map taps
  function select(s, go) {
    comer = sel && sel.type === 'unit' && s && s.type === 'town' && (unit(sel.id) || {}).owner === S.you ? sel.id : null;
    pending = null; sel = s; clearHint(); clearNews();
    refresh();
    if (s) around = s.type === 'unit' ? unit(s.id).i : s.type === 'town' ? town(s.id).i : around;
    if (s) focus(s.type === 'unit' ? unit(s.id).i : s.type === 'town' ? town(s.id).i : s.i);
    if (s && s.type === 'unit' && s.id != null) {
      const u = unit(s.id);
      if (u && canFound(u)) hint('settle', 'Settlers found cities. Marked tiles are good sites. Compare what each gives now with what it gives after the sea falls.');
      else if (u && u.owner === S.you) hint('move', 'Tap a marked tile to see the route, then tap it again to go.');
    }
    if (s && s.type === 'town' && town(s.id).owner === S.you) hint('focus', 'A city works the tiles marked around it. Set its focus to choose what it works for.');
  }
  function tapWorld(x, y, dbl) {
    if (!playing || busy || !$('scene').hidden) return;
    if (legend) { const i = View.pick(x, y); return i >= 0 && stakeView(i); }
    const tag = document.elementFromPoint(x, y), plateEl = tag && tag.closest('.city');
    if (plateEl && !moveTo) return DO.city(plateEl.dataset.act.split(':')[1]);
    const i = View.pick(x, y);
    if (moveTo) { if (moveTo.sites.includes(i)) previewShore(i); else say('Tap one of the marked tiles.'); return; }
    if (i < 0) return select(null);
    if (pending && pending.to === i) return performance.now() - (pending.at || 0) < 600 ? undefined : confirm();
    if (dbl) { lastZoom = lastZoom > 1.2 ? 0.8 : 1.7; return focus(i, lastZoom); }
    Sound.play('tap');
    const u = sel && sel.type === 'unit' && unit(sel.id);
    const own = S.towns.find(q => q.i === i && q.owner === S.you);
    if (own && !(sel && sel.type === 'town' && sel.id === own.id)) return select({ type: 'town', id: own.id });
    if (u && u.owner === S.you && i !== u.i) {
      if (Core.targets(S, u.id).includes(i)) { pending = { at: performance.now(), kind: 'attack', to: i, path: [u.i, i], preview: Core.preview(S, u.id, i) }; refresh(); return hint('fight', 'The result shown is exact. There is no luck in a fight.'); }
      if (Object.prototype.hasOwnProperty.call(Core.reach(S, u.id), i)) { pending = { at: performance.now(), kind: 'move', to: i, path: Core.path(S, u.id, i) || [] }; return refresh(); }
      const o = unitAt(i), route = !S.towns.some(q => q.i === i && seen(i)) && !(o && (o.owner === S.you || seen(i) === 2)) && Object.keys(Core.reach(S, u.id)).length ? Core.path(S, u.id, i) || [] : [];
      if (route.length) { pending = { at: performance.now(), kind: 'move', to: i, path: route, far: Math.max(1, Math.ceil(route.length / Math.max(1, Core.maxMoves(S, u)))) }; return refresh(); }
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
    if (!r || !r.ok) { Sound.play('no'); say((r && r.why) || 'That is not possible now.'); failed.add(keyOf(action)); ideas = new Map(); return null; }
    fresh();
    return r.events || [];
  }
  const NOISE = { attack: 'fight', found: 'found', built: 'build', capture: 'war', fort: 'build', war: 'war', study: 'study', offer: 'offer', deal: 'offer', find: 'study' };
  const rivalsInSight = () => S.units.filter(u => u.owner !== S.you && seen(u.i) === 2).map(u => u.id).join();
  async function act(action, after) {
    if (busy) return;
    const gift = action.type === 'offer' && action.kind === 'gift'; if (gift && (S.gave || {})[action.to] === S.turn) { say('They will take one gift a turn.'); return false; }
    const snap = action.type === 'move' ? JSON.stringify(S) : null, before = snap && you().seen.slice(), foes = snap && rivalsInSight(), u = action.unit != null && unit(action.unit);
    const ev = run(action);
    if (!ev) { pending = null; refresh(); return false; }
    if (gift) (S.gave = S.gave || {})[action.to] = S.turn;
    if (action.unit != null) stopExploring(action.unit);
    pending = null; clearHint();
    const quiet = snap && ev.every(e => e.type === 'move') && you().seen.every((v, i) => (v > 0) === (before[i] > 0)) && rivalsInSight() === foes;
    undo = quiet ? { snap, unit: action.unit } : null;
    if (action.type === 'move') Sound.play(Core.isSea(S, action.to) ? 'sail' : 'move');
    ev.forEach(e => NOISE[e.type] && Sound.play(NOISE[e.type]));
    if (['build', 'buy', 'lean', 'study'].includes(action.type)) Sound.play(action.type === 'study' ? 'study' : 'build');
    setBusy(true, true);
    try { for (const e of ev.filter(e => e.seen !== false)) { if (e.type === 'attack') await fight(e, S); else await View.play([e], S, { speed }); } } catch (e) { console.error(e); }
    setBusy(false);
    await meetings(ev);
    View.sync(S);
    if (u && !unit(u.id)) sel = action.type === 'found' ? { type: 'town', id: (S.towns.find(t => t.i === u.i) || {}).id } : null;
    if (sel && sel.type === 'town' && !town(sel.id)) sel = null;
    tell(ev); await cityMoments(ev);
    if (after) after();
    if (S.over) return gameOver();
    // A finished unit hands over to the next one so the thumb never hunts.
    if (sel && sel.type === 'unit' && action.unit === sel.id && (action.type === 'move' || action.type === 'attack')) {
      const live = unit(sel.id);
      if (live && !canFound(live) && live.moves <= 0 && !Core.targets(S, live.id).length) sel = null;
    }
    refresh(); save();
    if (action.unit != null && unit(action.unit)) around = unit(action.unit).i;
    if (sel && sel.type === 'unit' && unit(sel.id)) focus(unit(sel.id).i); else advance();
    await cheer(ev);
    if (ev.some(e => e.type === 'war')) await warScene(ev.find(e => e.type === 'war'));
    if (action.type === 'found') hint('make', 'Choose something for the city to make. Turns are shown for each.');
  }
  async function confirm() {
    const p = pending, id = sel.id, ok = await act({ type: p.kind, unit: id, to: p.to }); if (ok !== false) return;
    // A refused journey moves straight on to the next best site, and to the next unit when there is none.
    const q = unit(id); if (p.settle && q && sitesFor(q).some(k => k.i !== q.i)) return showSite(q);
    if (q && idle(q)) skip(id);
  }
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
      if (e.type === 'deal') say(e.deal === 'gift' ? 'Your gift was received.' : `${(D.offers[e.deal] || { name: 'Terms' }).name} agreed. ${spoken(e.a === S.you ? e.b : e.a, 'deal') ? `${Lead().DATA[people(e.a === S.you ? e.b : e.a)].name}: \u201c${spoken(e.a === S.you ? e.b : e.a, 'deal')}\u201d` : ''}`, 5000);
      if (e.type === 'capture') say(`${nameOf(e.by, true)} captured ${e.name}.`, 3200);
    }
  }

  function setBusy(on, own) {
    busy = on; rush = false; document.body.classList.toggle('busy', on && !own); $('busy').hidden = !(on && !own); if (!on) $('cap').hidden = true;
    if (on && !own) $('busy').innerHTML = `<b>Rivals are moving</b>${btn('Skip', 'hurry', 'plain', 'skip')}`;
  }
  // Waits that a tap can cut short.
  let rush = false, wakers = new Set();
  const wait = ms => rush || ms <= 0 ? Promise.resolve() : new Promise(r => { const f = () => { clearTimeout(t); wakers.delete(f); r(); }, t = setTimeout(f, ms); wakers.add(f); });
  function hurry(all) { if (all) rush = true; View.hurry(); [...wakers].forEach(f => f()); }
  const SPEEDS = { relaxed: ['Relaxed', 1300, 5], quick: ['Quick', 450, 3], instant: ['Instant', 0, 0] };
  let speed = store.get('pangaea-rising-speed'); if (!SPEEDS[speed]) speed = 'relaxed';
  function caption(t) { $('cap').textContent = t; $('cap').hidden = !t; }

  // The view times each blow; the numbers, the shake and a beat afterwards come from here.
  async function fight(e, state) {
    await View.play([e], state, { speed });
    if (!rush && speed !== 'instant') await wait(speed === 'quick' ? 700 : 1200);
  }
  function onHit(h) {
    if (rush || !h.amount) return;
    Sound.play('fight'); if (!calm.matches) { $('world').classList.remove('shake'); void $('world').offsetWidth; $('world').classList.add('shake'); }
    UI.floatText(h.i, '\u2212' + Math.round(h.amount), (h.killed ? 'big ' : '') + (h.owner === S.you ? 'mine' : ''));
  }

  // What a seen event is worth: how much it matters, what to say, and where it happened.
  function newsOf(e, before) {
    if (e.seen === false) return null;
    const mine = p => p === S.you, T = town(e.town), nm = p => mine(p) ? 'You' : S.players[p] ? S.players[p].name : '', at = Number.isInteger(e.i) ? e.i : T ? T.i : -1;
    switch (e.type) {
      case 'capture': return { w: 10, t: `${nm(e.by)} captured ${e.name}`, i: at, icon: 'sword', p: e.by, show: true };
      case 'war': return { w: 9, t: `${nm(e.a)} declared war on ${mine(e.b) ? 'you' : nm(e.b)}`, i: -1, icon: 'sword', p: e.a, act: 'rivals' };
      case 'attack': { const v = info(e.kind, e.owner).name; return { w: mine(e.foe) || mine(e.owner) ? 8 : 3, t: mine(e.foe) ? `${nm(e.owner)} ${v} attacked ${T ? T.name : 'your unit'}${e.killed && !T ? ' and destroyed it' : ''}` : `${nm(e.owner)} attacked ${nm(e.foe)}`, i: e.at, icon: 'sword', p: e.owner, show: mine(e.foe) }; }
      case 'move': {
        if (mine(e.owner)) return null; const u = unit(e.unit), end = e.path[e.path.length - 1], was = e.path[0]; if (!u || info(u, u.owner).civil || info(u, u.owner).scout) return null;
        const hot = (you().war || []).includes(e.owner), close = i => S.towns.filter(t => mine(t.owner)).map(t => [Core.dist(t.i, i), t]).sort((a, b) => a[0] - b[0])[0], a = close(end), b = close(was);
        return a && a[0] <= (hot ? 3 : 2) && b[0] > a[0] && b[0] > (hot ? 3 : 2) ? { w: hot ? 7 : 4, t: `${nm(e.owner)} ${info(u, u.owner).name} ${hot ? 'are closing on' : 'came near'} ${a[1].name}`, i: end, icon: 'warn', p: e.owner, show: hot } : null; }
      case 'found': return mine(e.owner) ? null : { w: 6, t: `${nm(e.owner)} founded ${e.name}`, i: at, icon: 'city', p: e.owner, show: true };
      case 'built': if (mine(e.owner)) return { w: 5, t: `${e.name} finished ${e.title}`, i: at, icon: iconFor(e.kind, e.id), act: `city:${e.town}` }; return e.kind === 'work' ? { w: 8, t: `${nm(e.owner)} finished ${e.title}`, i: at, icon: 'great', p: e.owner, show: true } : null;
      case 'study': return mine(e.p) ? { w: 6, t: `Research finished: ${find(D.crafts, e.id).name}`, i: -1, icon: 'study', act: 'research' } : null;
      case 'grow': return T && mine(T.owner) ? { w: 2, t: `${e.name} grew to ${e.pop}`, i: at, icon: 'pop', act: `city:${e.town}` } : null;
      case 'ambitiondone': return { w: 9, t: e.done ? `Ambition met. ${e.reward || ''}`.replace(/\.$/, '') : 'Your ambition ran out of time', i: -1, icon: 'goal', act: 'goals' };
      case 'shore': { const lost = e.change === 'lost'; return { w: lost ? 7 : 5, t: (e.text || '').replace(/\.$/, ''), i: at, icon: 'coast', p: e.by >= 0 ? e.by : undefined, show: true, mark: lost ? 'lost' : 'won', tiles: e.tiles }; }
      case 'threat': return { w: 8, t: (e.text || '').replace(/\.$/, ''), i: at, icon: 'warn', p: e.p, show: at >= 0, act: at >= 0 ? undefined : 'rivals' };
      case 'staked': return !mine(e.p) && e.lost ? { w: 6, t: (e.text || `${nm(e.p)} took the lead on your shoreline`).replace(/\.$/, ''), i: e.i, icon: 'coast', p: e.p, show: true, mark: 'lost' } : null;
      case 'ebbsoon': return { w: 7, t: e.in === 1 ? 'The sea falls at the end of this turn' : `The sea falls in ${e.in} turns`, i: -1, icon: 'tide', act: 'tide' };
      case 'deal': return { w: 5, t: `${nm(e.a)} and ${mine(e.b) ? 'you' : nm(e.b)}: ${(D.offers[e.deal] || { name: 'Agreement' }).name.toLowerCase()}`, i: -1, icon: 'deal', act: 'rivals' };
      case 'fort': return mine(e.owner) ? null : { w: 3, t: `${nm(e.owner)} built a fort`, i: at, icon: 'fort', p: e.owner };
      case 'find': return { w: 5, t: (e.text || '').replace(/\.$/, ''), i: at, icon: 'find' };
      case 'note': return e.text ? { w: 5, t: e.text.replace(/\.$/, ''), i: at, icon: 'warn' } : null;
      default: return null;
    }
  }
  // The world as it stood, brought up to date one event at a time, so nothing jumps ahead of its own story.
  function applyTo(W, e) {
    if (e.type === 'move') { const u = W.units.find(q => q.id === e.unit); if (u) u.i = e.path[e.path.length - 1]; else { const n = unit(e.unit); if (n) W.units.push(Object.assign({}, n, { i: e.path[e.path.length - 1] })); } }
    if (e.type === 'attack') { const a = W.units.find(q => q.id === e.unit), d = W.units.find(q => q.id === e.target), t = W.towns.find(q => q.id === e.town); if (a) a.hp = Math.max(1, a.hp - e.take); if (t) t.hp = Math.max(0, t.hp - e.deal); else if (d) d.hp = Math.max(0, d.hp - e.deal); W.units = W.units.filter(q => !(q === a && e.died) && !(q === d && e.killed)); }
    if (e.type === 'found') { const t = town(e.town); if (t && !W.towns.some(q => q.id === t.id)) W.towns.push(t); W.units = W.units.filter(q => !(q.i === e.i && q.kind === 'barge')); }
    if (e.type === 'capture') { const t = W.towns.find(q => q.id === e.town); if (t) t.owner = e.by; }
  }
  async function replay(show, W) {
    const [, hold, cap] = SPEEDS[speed], told = show.map(e => [e, newsOf(e)]).filter(x => x[1]);
    const pick = new Set(told.filter(x => x[1].show && x[1].i >= 0).sort((a, b) => b[1].w - a[1].w).slice(0, cap).map(x => x[0]));
    const own = show.filter(e => e.type === 'move' && e.owner === S.you);
    if (own.length && !rush && speed !== 'instant') await View.play(own, W, { speed });
    for (const e of show) {
      applyTo(W, e);
      if (rush || !pick.has(e)) continue;
      const n = newsOf(e); caption(n.t); W.sea = Math.max(W.sea, S.sea);
      await Promise.race([focus(n.i, null, speed === 'relaxed' ? 650 : 350), wait(1500)]);
      if (rush) break;
      if (n.mark) { (n.tiles || [n.i]).slice(0, 6).forEach(q => UI.floatText(q, n.mark === 'won' ? '+1' : '\u22121', n.mark === 'won' ? 'won' : '')); Sound.play(n.mark === 'won' ? 'found' : 'no'); }
      if (e.type === 'attack') await fight(e, W); else { if (e.type === 'found' || e.type === 'capture') Sound.play(e.type === 'found' ? 'move' : 'war'); await View.play([e], W, { speed }); }
      UI.labels(labelsOf(W)); await wait(hold);
    }
    caption(''); return told.map(x => x[1]);
  }

  async function endTurn() {
    if (busy || S.over) return;
    undo = pending = null; sel = null; skipped = new Set(); stuck = new Set(); failed = new Set(); clearHint(); clearNews();
    if (!auto) Sound.play('turn');
    const W = JSON.parse(JSON.stringify(S)), ev = run({ type: 'endTurn' });
    if (!ev) return refresh();
    W.players = S.players; W.tiles = S.tiles;
    sheet(null); View.mark({}); UI.edges([]); setBusy(true);
    const show = ev.filter(e => e.seen !== false), cut = show.findIndex(e => e.type === 'bare'); let told = [];
    try {
      told = await replay(cut < 0 ? show : show.slice(0, cut), W);
      await cityMoments(cut < 0 ? show : show.slice(0, cut));
      if (cut >= 0) { rush = false; await seaFall(show[cut]); told = told.concat(show.slice(cut + 1).map(e => newsOf(e)).filter(Boolean)); document.body.classList.remove('spectacle'); await cityMoments(show.slice(cut + 1)); }
    } catch (e) { console.error(e); }
    setBusy(false); document.body.classList.remove('spectacle');
    View.sync(S); Sound.setSea(S.sea); record(); refresh(); save();
    await meetings(ev);
    const w = ev.find(e => e.type === 'war' && (e.a === S.you || e.b === S.you)); if (w) await warScene(w);
    await cheer(ev);
    if (S.over) { auto = false; return gameOver(); }
    const seenBy = await exploreAll(); if (seenBy.some(n => n.stop)) auto = false; told = told.concat(seenBy);
    if (cut >= 0) for (const q of S.units.filter(q => q.owner === S.you && q.asleep && canFound(q))) Core.act(S, { type: 'wake', unit: q.id });
    settleDown(); refresh(); save();
    if (cut >= 0) { auto = false; return roundUp(ev); }
    morning(ev, told);
  }
  async function seaFall(e) {
    document.body.classList.add('spectacle'); $('busy').hidden = true; UI.labels([]);
    Sound.play('ebb');
    const w = document.createElement('div'); w.id = 'fallword'; w.textContent = 'The sea falls'; document.body.appendChild(w);
    // Frame the land you know, rather than the cloud around it.
    const kn = [...you().seen.keys()].filter(i => you().seen[i]), xs = kn.map(i => i % S.W), ys = kn.map(i => i / S.W | 0), mid = L => (Math.min(...L) + Math.max(...L)) / 2, wideBy = Math.max(Math.max(...xs) - Math.min(...xs), (Math.max(...ys) - Math.min(...ys)) * innerWidth / innerHeight * 1.2) + 1;
    await focus(Math.round(mid(ys)) * S.W + Math.round(mid(xs)), Math.max(0.5, Math.min(1, 6.5 / wideBy)), 900);
    await View.play([e], S); w.remove();
    // The new land has the screen to itself. Any tap moves on.
    caption('New land. Tap to go on.'); await wait(5000); caption('');
  }

  // The turn's news: a few lines, each one a way to where it happened.
  let news = [];
  function morning(ev, told) {
    news = told.concat(gotGold() && you().salt < 150 && S.turn % 4 === 0 ? [{ w: 4, t: `${stock(you()).salt} gold to spend`, i: -1, icon: 'salt', act: 'treasury' }] : []).sort((a, b) => b.w - a.w);
    if (news.some(n => n.icon === 'study')) Sound.play('study');
    drawNews();
    const f = nextFall(), busyTown = S.towns.find(t => t.owner === S.you && t.build);
    if (busyTown && S.turn >= 2) hint('tags', `<b>City tags.</b> ${ic('people')} ${busyTown.pop} is how many people live there. ${ic(iconFor(busyTown.build.kind, busyTown.build.id))} shows what it is making, and how many turns are left.`);
    if (f && f - S.turn <= 5) hint('tide', `The sea falls soon. New land goes to the nearest city within ${D.tune.bareClaim} tiles and pays ${D.tune.bareGold} gold and ${D.tune.bareLore} knowledge a tile. Tap the tide gauge to see where.`);
    else if (S.turn === 8) hint('power', `The highest Power at turn ${D.turns} wins. Open Power to see what counts.`);
    frameLand();
    const n = nextTodo();
    if (S.turn >= 5 && shoreCount() && shoreCount().total) hint('shore', 'Shoreline shows who will own the land when the sea falls. Your part is in your colour. Tap it to stake more.');
    if (n.type === 'unit' && unit(n.id)) { sel = { type: 'unit', id: n.id }; refresh(); focus(unit(n.id).i); }
  }
  function drawNews() {
    const few = innerHeight < 500 ? 1 : 3;
    $('news').hidden = !news.length; if (!news.length) return;
    $('news').innerHTML = news.slice(0, few).map((n, k) => `<button data-act="news:${k}">${n.p != null ? plate(people(n.p), people(n.p), 1) : ic(n.icon)}<span>${esc(n.t)}</span></button>`).join('') + (news.length > few ? `<button class="more" data-act="allnews">${ic('next')}<span>${news.length - few} more</span></button>` : '') + `<button class="x" data-act="newsok" aria-label="Clear the news">${ic('check')}</button>`;
  }
  function clearNews() { news = []; $('news').hidden = true; }
  function openNews(k) { const n = news[k]; if (!n) return; closePanel(true); if (n.act) { const [a, ...x] = n.act.split(':'); return DO[a](...x); } if (n.i >= 0) { sel = null; refresh(); focus(n.i); } }
  function allNews() { panel({ title: `Turn ${S.turn}`, body: news.map((n, k) => `<button class="row" data-act="news:${k}">${n.p != null ? plate(people(n.p), people(n.p), 1) : plate(n.icon, null, 1)}<span class="t"><span class="n">${esc(n.t)}</span></span></button>`).join('') }); }

  const plus = n => (n >= 0 ? '+' : '\u2212') + Math.abs(Math.round(n));
  // ---- Discoveries
  const bill = v => !v ? '' : typeof v === 'string' ? esc(v) : Object.keys(v).filter(k => v[k]).map(k => { const m = { salt: ['salt', 'gold'], gold: ['salt', 'gold'], food: ['food', 'food'], work: ['work', 'industry'], lore: ['lore', 'knowledge'], pop: ['pop', 'citizens'] }[k]; return m ? `<span class="y-${m[0]}">${ic(m[0])}${typeof v[k] === 'number' ? plus(v[k]) : esc(v[k])} ${m[1]}</span>` : ''; }).join(' ');
  // ---- Discovery pictures, one for each, on a 240 by 90 strip with the ground at 70.
  const Q = { K: '#10343a', S: '#e9eee6', G: '#ffc23d', C: '#c8432b', E: '#1c8a90', D: '#9fb0a6', L: '#5f8c48', B: '#8a5a34', W: '#fff' };
  const pt = (f, d, x) => `<path fill="${Q[f] || f}" d="${d}" ${x || ''}/>`, ln = (f, w, d) => `<path fill="none" stroke="${Q[f] || f}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`, dot = (f, x, y, q) => `<circle fill="${Q[f] || f}" cx="${x}" cy="${y}" r="${q}"/>`, box = (f, x, y, w, h) => `<rect fill="${Q[f] || f}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
  const man = (x, y, f, h = 22) => dot('K', x, y - h, h * .17) + pt(f, `M${x - h * .2} ${y}L${x - h * .16} ${y - h * .76}H${x + h * .16}L${x + h * .2} ${y}Z`);
  const tree = (x, y, z) => box('B', x - 1.5, y - z * .5, 3, z * .5) + dot('L', x, y - z * .8, z * .42);
  const jar = (x, y, z, f) => pt(f || 'C', `M${x - z * .25} ${y}Q${x - z * .7} ${y - z * .6} ${x - z * .2} ${y - z}H${x + z * .2}Q${x + z * .7} ${y - z * .6} ${x + z * .25} ${y}Z`) + box('K', x - z * .26, y - z * 1.1, z * .52, z * .14);
  const wave = (y, f) => ln(f || 'S', 2, `M8 ${y}q8 -5 16 0t16 0M92 ${y + 5}q8 -5 16 0t16 0M176 ${y}q8 -5 16 0t16 0`);
  const hullShape = (x, y, z, f) => pt(f || 'B', `M${x - z} ${y - z * .4}H${x + z}L${x + z * .7} ${y}H${x - z * .7}Z`);
  const house = (x, y, z, f) => box(f || 'S', x - z / 2, y - z * .6, z, z * .6) + pt('C', `M${x - z * .62} ${y - z * .6}L${x} ${y - z}L${x + z * .62} ${y - z * .6}Z`);
  const PIC = {
    survivors: () => pt('D', 'M60 70L112 26L150 70Z') + ln('S', 5, 'M112 26q-10 -8 0 -14t2 -10') + [92, 106, 122].map(x => man(x, 74, 'C')).join('') + pt('G', 'M136 74L142 60L148 74Z'),
    seedstore: () => jar(88, 74, 30) + jar(120, 74, 38, 'B') + jar(154, 74, 30) + ln('L', 4, 'M120 30V16M120 24q-10 -2 -12 -10M120 22q10 -2 12 -10'),
    oldwall: () => [0, 1, 2].map(j => [0, 1, 2, 3, 4, 5, 6].map(i => i > 6 - j && j ? '' : box(j % 2 ? 'D' : 'S', 46 + i * 21 + (j % 2) * 9, 62 - j * 13, 19, 11)).join('')).join('') + ln('L', 3, 'M54 72V60M60 72V63M170 72V58M178 72V62'),
    lowtide: () => pt('B', 'M0 62Q120 50 240 66V90H0Z') + wave(50) + pt('C', 'M120 78L124 69L134 69L126 63L129 54L120 60L111 54L114 63L106 69L116 69Z') + dot('S', 164, 76, 4) + dot('S', 74, 74, 5),
    pilot: () => wave(80) + hullShape(118, 74, 38) + man(112, 62, 'S', 34) + ln('K', 3, 'M124 40L146 76') + dot('G', 190, 26, 11),
    twohills: () => pt('L', 'M10 72Q66 0 122 72Z') + pt('G', 'M112 72Q172 16 232 72Z') + house(66, 38, 18) + house(172, 45, 18),
    coldspring: () => pt('D', 'M70 74L94 34L122 24L150 40L170 74Z') + pt('W', 'M112 44Q124 50 120 60T132 78H104Q112 62 112 44Z') + ln('E', 3, 'M92 80H148'),
    archiveroom: () => box('D', 56, 18, 128, 4) + box('D', 56, 46, 128, 4) + [0, 1, 2, 3, 4, 5].map(i => box(i % 3 ? 'S' : 'G', 62 + i * 20, 25, 14, 21) + box(i % 2 ? 'S' : 'C', 62 + i * 20, 53, 14, 20)).join('') + ln('K', 1.5, 'M65 30H73M65 35H73M85 58H93M85 63H93M125 30H133M125 35H133'),
    mosaic: () => [0, 1, 2, 3].map(j => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => box((i * j + i) % 4 === 0 ? 'G' : (i + j) % 3 ? 'E' : 'S', 60 + i * 12, 22 + j * 13, 10.5, 11.5)).join('')).join('') + ln('C', 3, 'M66 66L98 44L132 54L172 28'),
    cistern: () => [62, 98, 134, 170].map(x => box('S', x, 20, 10, 48)).join('') + ln('S', 6, 'M67 22q18 -16 36 0q18 -16 36 0q18 -16 36 0') + box('E', 48, 60, 146, 20) + ln('W', 2, 'M60 68H90M120 73H160'),
    names: () => pt('S', 'M66 78V20L120 8L174 20V78Z') + [28, 37, 46, 55, 64].map((y, i) => ln('K', 2.4, `M78 ${y}H${96 + i * 3}M${104 + i * 3} ${y}H${140 - i * 4}M${148 - i * 4} ${y}H162`)).join(''),
    workshopruin: () => box('B', 60, 54, 120, 8) + box('B', 68, 62, 7, 18) + box('B', 165, 62, 7, 18) + box('S', 80, 36, 26, 9) + ln('B', 5, 'M93 45V54') + ln('D', 4, 'M124 52L148 34') + pt('S', 'M144 28L156 34L150 44L140 36Z') + jar(168, 54, 16),
    squatters: () => pt('D', 'M62 76V30L84 36V22L120 30L150 20V38L176 32V76Z') + pt('K', 'M102 76V52Q120 36 138 52V76Z') + pt('G', 'M112 76L120 56L128 76Z') + man(152, 78, 'C') + man(166, 78, 'E', 16),
    strongbox: () => box('B', 82, 40, 76, 36) + pt('B', 'M82 38Q86 16 120 16T158 38Z') + box('G', 82, 36, 76, 5) + box('G', 92, 18, 5, 58) + box('G', 143, 18, 5, 58) + box('K', 112, 36, 16, 17) + dot('G', 120, 43, 3),
    hull: () => hullShape(120, 76, 66) + ln('S', 4, 'M76 50V28M98 50V20M120 50V16M142 50V20M164 50V28') + ln('B', 5, 'M66 50H174'),
    chartroom: () => pt('S', 'M60 22L176 14L184 70L66 76Z') + pt('E', 'M76 34Q100 20 118 36T104 62Q80 60 76 34Z') + ln('C', 2.5, 'M118 58L140 40L166 30') + ln('K', 3, 'M150 70L160 46L170 68'),
    cargo: () => box('B', 64, 44, 34, 32) + box('B', 102, 44, 34, 32) + box('B', 83, 12, 34, 30) + ln('G', 3, 'M64 60H98M102 60H136M83 27H117') + jar(158, 76, 34),
    gifts: () => man(84, 78, 'E', 42) + man(156, 78, 'C', 42) + ln('K', 4, 'M92 54H106M148 54H134') + pt('G', 'M106 50H134L128 62H112Z') + dot('C', 114, 48, 4) + dot('L', 124, 47, 4),
    interpreter: () => man(120, 80, 'G', 40) + man(74, 80, 'E', 34) + man(166, 80, 'C', 34) + pt('S', 'M62 10H104V28H94L88 36V28H62Z') + pt('S', 'M136 10H178V28H152V36L146 28H136Z') + ln('K', 2, 'M70 19H96M144 19H170'),
    sharedshore: () => pt('G', 'M0 64Q120 48 240 64V90H0Z') + wave(42) + ln('C', 4, 'M120 56L112 90') + man(80, 76, 'E', 26) + man(158, 76, 'C', 26) + ln('B', 3, 'M120 58V34') + pt('S', 'M120 34H138L132 40L138 46H120Z'),
    drownedtown: () => house(78, 62, 36, 'D') + house(124, 58, 44, 'D') + house(168, 64, 32, 'D') + pt('B', 'M0 58Q60 50 120 60T240 56V90H0Z') + ln('D', 2, 'M40 72H90M130 76H200'),
    strandedfish: () => pt('E', 'M44 66Q120 44 196 66Q120 90 44 66Z') + [[86, 64], [124, 60], [148, 71]].map(([x, y]) => pt('S', `M${x - 14} ${y}Q${x} ${y - 11} ${x + 12} ${y}L${x + 20} ${y - 6}V${y + 6}L${x + 12} ${y}Q${x} ${y + 11} ${x - 14} ${y}Z`) + dot('K', x - 7, y - 1, 1.6)).join(''),
    bones: () => ln('S', 7, 'M54 64Q120 14 190 60') + ln('S', 5, 'M80 48Q74 62 82 76M100 38Q94 58 102 76M122 34Q118 58 124 76M144 38Q142 60 146 76') + pt('S', 'M184 50L212 58L206 74L184 70Z') + dot('K', 198, 62, 3),
    saltwind: () => ln('W', 4, 'M30 30H120q16 0 14 -11t-16 -5M50 44H168q16 0 14 11t-16 5M24 58H104') + pt('W', 'M60 78L78 64L96 78ZM112 78L132 60L154 78ZM164 78L178 68L192 78Z'),
    oldroad: () => pt('S', 'M108 26H128L172 84H60Z') + ln('K', 2, 'M104 36H134M96 48H143M86 62H154M118 26V36M112 36V48M126 48V62M108 62V84M138 62V84') + wave(24),
    inventor: () => ln('B', 5, 'M120 12V72M90 42H150M99 21L141 63M141 21L99 63') + '<circle fill="none" stroke="#8a5a34" stroke-width="6" cx="120" cy="42" r="30"/>' + box('E', 40, 68, 160, 12) + ln('W', 2, 'M50 74H90M140 74H190'),
    merchants: () => pt('C', 'M66 42Q120 18 174 42V48H66Z') + ln('S', 4, 'M72 48V78M168 48V78') + box('B', 78, 60, 84, 8) + jar(94, 60, 14, 'G') + dot('L', 118, 55, 5) + dot('C', 130, 55, 5) + jar(150, 60, 14, 'E'),
    deserters: () => [84, 108, 132, 156].map((x, i) => man(x, 78, 'D', 32) + ln('B', 2.5, `M${x + 9} 78V${36 + i % 2 * 5}`) + pt('S', `M${x + 6} ${38 + i % 2 * 5}L${x + 9} ${28 + i % 2 * 5}L${x + 12} ${38 + i % 2 * 5}Z`)).join(''),
    quake: () => house(74, 64, 38) + `<g transform="rotate(13 168 64)">${house(168, 64, 38)}</g>` + pt('B', 'M0 64H104L114 90H0ZM240 64H132L128 90H240Z') + pt('K', 'M104 64H132L124 74L128 90H114L118 76Z'),
    teacher: () => man(82, 78, 'E', 42) + ln('B', 3, 'M94 78V36') + box('S', 122, 22, 58, 36) + ln('K', 2.5, 'M130 32H156M130 41H170M130 50H148') + man(138, 82, 'C', 18) + man(160, 82, 'G', 18),
    surveycrew: () => man(92, 78, 'G', 34) + ln('B', 4, 'M140 34L126 78M140 34L154 78M140 34V78') + box('S', 128, 24, 24, 10) + ln('C', 2, 'M152 29H214') + man(188, 78, 'E', 26),
    orchard: () => [58, 96, 144, 184].map((x, i) => tree(x, 78, 44 + i % 2 * 8) + dot('C', x - 7, 42 - i % 2 * 5, 3) + dot('C', x + 8, 46 - i % 2 * 5, 3) + dot('G', x, 36 - i % 2 * 5, 3)).join(''),
    lights: () => box(Q.K, 0, 0, 240, 90) + [[60, 40], [108, 34], [150, 42], [196, 36]].map(([x, y]) => dot('G', x, y, 5) + `<circle fill="#ffc23d" opacity=".25" cx="${x}" cy="${y}" r="13"/>` + ln('G', 2, `M${x - 8} 62H${x + 8}M${x - 5} 70H${x + 5}`)).join('')
  };
  const picture = id => `<svg class="pic" viewBox="0 0 240 90" preserveAspectRatio="xMidYMax ${innerHeight < 500 ? 'meet' : 'slice'}" aria-hidden="true">${box('#7cc4c0', 0, 0, 240, 90)}${dot('#a7dad3', 196, 22, 15)}${box('#d8c48c', 0, 70, 240, 20)}${(PIC[id] || (() => tree(70, 76, 40) + pt('S', 'M108 76V34H126V76ZM136 76V46H152V76Z') + dot('G', 176, 60, 9)))()}</svg>`;

  // A painted, living scene over our own drawing, which stays as the fallback. It always stops when its card goes.
  // The map rests while a scene is open, once the camera has arrived, so the painting finishes sooner.
  let stopArt = null, artOn = null, rest = 0, resting = false;
  function endArt() { clearTimeout(rest); if (resting) { resting = false; View.pause(false); } const f = stopArt; stopArt = artOn = null; if (typeof f === 'function') try { f(); } catch (x) { console.error(x); } }
  function paintScene(id) {
    endArt(); const A = root.Scenes, box = $('scene').querySelector('.art'); if (!box || !A || !A.show) return;
    const cv = document.createElement('canvas');
    try {
      if (!A.has || !A.has(id)) return;
      const k = Math.min(3, root.devicePixelRatio || 1); box.appendChild(cv); cv.width = Math.round(box.clientWidth * k); cv.height = Math.round(box.clientHeight * k);
      artOn = cv; stopArt = A.show(cv, id, { reduced: calm.matches });
      if (View.pause) rest = setTimeout(() => { if (artOn === cv) { resting = true; View.pause(true); } }, 1100);
    } catch (x) { console.error(x); endArt(); cv.remove(); }
  }
  new MutationObserver(() => { if (artOn && ($('scene').hidden || !artOn.isConnected)) endArt(); }).observe($('scene'), { attributes: true, attributeFilter: ['hidden'], childList: true, subtree: true });
  function eventView() {
    const e = S.event; if (!e || !e.choices) return false;
    auto = false; sel = null; refresh(); Sound.play('find');
    const sc = $('scene'); sc.className = 'find';
    sc.innerHTML = `<div class="card"><div class="art">${picture(e.id)}</div><div class="in"><h2>${esc(e.title)}</h2><p class="tale">${esc(e.text)}</p><div class="picks">${e.choices.map((c, k) => { const id = c.id != null ? c.id : k, no = c.ok === false ? c.why || 'Not possible now.' : ''; return `<button data-act="choose:${id}" ${no ? 'disabled' : ''}><b>${esc(c.text)}</b><span>${esc(c.effect || '')}</span>${no ? `<span class="no">${esc(no)}</span>` : ''}</button>`; }).join('')}</div>${btn('Look at the map first', 'endscene', 'plain wide')}</div></div>`;
    UI.guard(); sc.hidden = false; sc.focus(); UI.edges([]); paintScene(e.id);
    const T = town(e.town), at = Number.isInteger(e.i) ? e.i : T ? T.i : homeOf(you());
    View.mark({ selected: at }); focus(at); return true;
  }
  const I_HAS = k => k && ic(k) && !/undefined/.test(ic(k));
  async function choose(id) {
    const c = S.event.choices.find((c, k) => String(c.id != null ? c.id : k) === String(id)); $('scene').hidden = true; sceneDone = null;
    const before = { salt: you().salt, lore: S.players[S.you].lore }; undo = null;
    const ev = run({ type: 'choose', choice: c.id != null ? c.id : +id }); if (!ev) return refresh();
    const t = ev.find(e => e.type === 'chose'), out = c.effect || (t && t.text);
    refresh(); await tell(ev); const d = Math.round(you().salt - before.salt); say(out || (d ? `${plus(d)} gold.` : 'Done.'), 4200); save(); advance();
  }

  // ---- Ambitions: one aim for the age, always in sight
  const goal = () => (S.ambition || {}).active || null;
  const goalPicks = () => (S.ambition || {}).offers || [];
  const goalInfo = a => typeof a === 'string' ? Object.assign({ id: a }, find(D.ambitions || [], a)) : Object.assign({}, find(D.ambitions || [], a.id), a);
  const goalHave = a => Math.min(a.need, a.have != null ? a.have : a.count || 0);
  function goals() {
    const g = goal(), picks = goalPicks().map(goalInfo), f = nextFall();
    if (picks.length && !g) return panel({ title: 'Choose an ambition', body: `<p>Pick one ambition ${f ? `until the end of turn ${picks[0].endsTurn || f}` : 'for the rest of the game'}. Progress stays on screen.</p>${picks.map(a => `<button class="row" data-act="ambition:${a.id}">${plate(I_HAS(a.icon) ? a.icon : 'goal', null, 1)}<span class="t"><span class="n">${esc(a.name || a.title)}</span><span class="d">${esc(a.text || '')}</span><span class="d"><b>Reward:</b> ${typeof a.reward === 'object' ? bill(a.reward) : esc(a.reward || '')}</span></span>${icTurn()}</button>`).join('')}`, foot: btn('Not now', 'close', 'plain wide') });
    if (g) { const a = goalInfo(g); panel({ title: a.name || a.title, body: `<p>${esc(a.text || '')}</p>${UI.gauge ? `<div class="gauge"><i style="width:${goalHave(a) / a.need * 100}%"></i></div>` : ''}<p><b>${goalHave(a)} of ${a.need}</b>${a.endsTurn ? `, by the end of turn ${a.endsTurn}` : ''}.</p><p><b>Reward:</b> ${typeof a.reward === 'object' ? bill(a.reward) : esc(a.reward || '')}</p>` }); }
  }
  const icTurn = () => ic('next');
  let goalWas = '';
  function drawGoal() {
    const g = goal(); $('goal').hidden = !g || S.over; if (!g) return; const a = goalInfo(g), n = goalHave(a), key = a.id + n;
    $('goal').innerHTML = `${ic('goal')}<span>${esc(a.name || a.title)}</span><b>${n}/${a.need}</b>`; $('goal').setAttribute('aria-label', `Ambition: ${a.name || a.title}, ${n} of ${a.need}`);
    if (goalWas && goalWas !== key && n) { $('goal').classList.remove('bump'); void $('goal').offsetWidth; $('goal').classList.add('bump'); } goalWas = key;
  }

  // ---- What kind of start a new city gets
  function startPanel(id) {
    const L = Core.starts ? Core.starts(S, id) : []; if (!L.length) return;
    panel({ title: `How should ${town(id).name} begin?`, body: L.map(c => { const q = typeof c === 'string' ? Object.assign({ id: c }, find(D.starts || [], c)) : c; return `<button class="row" data-act="begin:${id}:${q.id}" ${q.ok === false ? 'disabled' : ''}>${plate(({ fishing: 'food', fields: 'food', quarry: 'work', shore: 'coast', garrison: 'shield' })[q.id] || 'city', null, 1)}<span class="t"><span class="n">${esc(q.name || q.title)}</span><span class="d">${esc(q.ok === false ? q.why : q.blurb || '')}</span></span></button>`; }).join(''), foot: btn('Not now', 'close', 'plain wide') });
  }

  // ---- The contested shore: who would take each tile when the sea next falls
  function claims() { if (!Core.claims) return null; try { const c = Core.claims(S); return Array.isArray(c) ? c.filter(t => seen(t.i)) : null; } catch (e) { console.error(e); return null; } }
  function shoreCount() {
    const c = claims(), n = {}; let open = 0; if (!c) return null;
    for (const t of c) { const p = t.by; if (p >= 0) n[p] = (n[p] || 0) + 1; else open++; }
    return { n, open, total: c.length };
  }
  function shoreBar() {
    const c = shoreCount(); if (!c || !c.total) return '';
    const ids = Object.keys(c.n).map(Number).sort((a, b) => (b === S.you) - (a === S.you) || c.n[b] - c.n[a]);
    return `<div class="shore" role="img" aria-label="${ids.map(p => `${nameOf(p, 1)} ${c.n[p]}`).join(', ')}, unclaimed ${c.open}">${ids.map(p => `<i class="${UI.LIGHT[people(p)] ? 'dark' : ''}" style="flex:${c.n[p]};--p:${UI.COLOR[people(p)]}">${ic(people(p))}<b>${c.n[p]}</b></i>`).join('')}${c.open ? `<i class="open" style="flex:${c.open}"><b>${c.open}</b></i>` : ''}</div>`;
  }

  // Nothing to decide: let the turns run until something needs a person.
  const quiet = () => { if (S.over || nextTodo().type !== 'end') return false; try { return Core.quiet ? !!Core.quiet(S) : false; } catch (e) { return false; } };
  async function runOn() {
    auto = true;
    for (let k = 0; k < 10 && auto; k++) { await endTurn(); if (!auto || S.over || nextTodo().type !== 'end' || panelOpen() || !$('scene').hidden || news.some(n => n.w >= 6 && n.icon !== 'tide') || !quiet()) break; await new Promise(f => setTimeout(f, speed === 'relaxed' ? 900 : 350)); }
    auto = false; refresh();
  }

  // ---- Leaders. The game works the same without them.
  const Lead = () => root.Leaders && root.Leaders.DATA ? root.Leaders : null;
  const met = () => { S.greeted = S.greeted || []; return S.greeted; };
  const moodOf = p => { const v = stanceOf(p); return v >= 15 ? 'warm' : v <= -15 ? 'cold' : 'calm'; };
  // Get rulers ready one at a time, in quiet moments, before anyone needs them.
  function readyLeaders() {
    const idle = root.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 4000 }) : f => setTimeout(f, 600), g = S;
    const next = () => { const L = Lead(); if (!L || !L.preload || S !== g || !playing) return; const p = S.players.find(p => p.id !== S.you && !readied.has(p.people)); if (!p) return; readied.add(p.people); if (!busy) L.preload(p.people); else readied.delete(p.people); setTimeout(() => idle(next), 2500); };
    setTimeout(() => idle(next), 3000);
  }
  const readied = new Set();
  async function meetings(ev) {
    for (const e of ev) {
      if (e.type !== 'meet' || e.seen === false || !S.players[e.p] || e.p === S.you || met().includes(e.p)) continue;
      met().push(e.p); auto = false; const P = S.players[e.p], L = Lead();
      if (L && L.DATA[P.people]) { setBusy(true, true); try { if (View.pause) View.pause(true); await L.meet({ people: P.people, stance: stanceOf(e.p), reduced: calm.matches, audio: Sound.out() }); } catch (x) { console.error(x); } finally { if (View.pause) View.pause(false); setBusy(false); } }
      await greeting(e.p); save();
    }
  }
  // The emblem stands in until the portrait has been drawn.
  const face = (p, big) => { const L = Lead(); return L && L.portrait && L.DATA[people(p)] ? `<span class="face${big ? ' big' : ''}" style="--p:${UI.COLOR[people(p)]};color:${UI.LIGHT[people(p)] ? 'var(--ink)' : '#fff'}">${ic(people(p))}<canvas data-face="${p}" width="${big ? 320 : 144}" height="${big ? 320 : 144}"></canvas></span>` : big ? ic(people(p)) : plate(people(p), people(p)); };
  async function paintFaces() {
    const L = Lead(); if (!L || !L.portrait) return;
    for (const c of document.querySelectorAll('canvas[data-face]:not([data-done])')) {
      c.dataset.done = 1; const p = +c.dataset.face;
      await new Promise(f => setTimeout(f, 60)); if (!c.isConnected) continue;
      try { await L.portrait(c, people(p), (you().war || []).includes(p) ? 'cold' : moodOf(p)); c.classList.add('on'); } catch (x) { console.error(x); }
    }
  }
  const spoken = (p, k) => { const L = Lead(), d = L && L.DATA[people(p)]; return d && d.lines ? d.lines[k] : ''; };
  let answered = null;
  function greeting(p) {
    const P = S.players[p], L = Lead(), d = L && L.DATA[P.people];
    return new Promise(done => {
      const will = !Core.offerBar(S, S.you, p, 'trade') && Core.wouldAccept(S, p, 'trade'); answered = done;
      panel({ title: `You have met the ${esc(P.name)}`, body: `<div class="who">${face(p)}<div>${d ? `<b>${esc(d.name)}</b><br><span class="mute">${esc(d.title || '')}</span>` : `<span>${esc(find(D.peoples, P.people).blurb || '')}</span>`}</div></div>
        <button class="row" data-act="greet:${p}:trade" ${will ? '' : 'disabled'}>${plate('deal', null, 1)}<span class="t"><span class="n">Offer a trade deal</span><span class="d">${esc(will ? D.offers.trade.blurb : 'They are not ready to trade with you yet.')}</span></span></button>
        <button class="row" data-act="greet:${p}:hello">${plate('rivals', null, 1)}<span class="t"><span class="n">Learn more about them</span><span class="d">See how they feel about you, and why.</span></span></button>
        <button class="row" data-act="greet:${p}:leave">${plate('next', null, 1)}<span class="t"><span class="n">Leave</span><span class="d">You can talk any time from Rivals.</span></span></button>`, onClose: () => { answered = null; done(); refresh(); advance(); } });
      paintFaces();
    });
  }
  function warScene(e) {
    const p = e.a === S.you ? e.b : e.a, P = S.players[p]; if (e.a !== S.you && e.b !== S.you) return Promise.resolve(); auto = false; Sound.play('war');
    const line = spoken(p, 'war');
    $('scene').className = 'war'; $('scene').style.setProperty('--p', UI.COLOR[P.people]);
    $('scene').innerHTML = `<div class="flag${UI.LIGHT[P.people] ? ' dark' : ''}">${Lead() ? face(p, 1) : ic(P.people)}</div><h2>War</h2><p class="who2">${e.a === S.you ? `You have declared war on the ${esc(P.name)}.` : `The ${esc(P.name)} has declared war on you.`}</p>${line ? `<p class="line">${esc(line)}</p>` : ''}<p>Every deal between you has ended. Their units can attack you, and yours can attack them.</p>${btn('Continue', 'endscene', 'sun')}`;
    UI.guard(); $('scene').hidden = false; paintFaces(); $('scene').focus();
    return new Promise(r => { sceneDone = r; });
  }
  // An ambition met is a moment: enamel chips fall, the reward is named, and it waits for you.
  async function cheer(ev) {
    for (const e of ev) if (e.type === 'ambitiondone' && e.done) {
      auto = false; Sound.play('win'); if (Number.isInteger(e.i)) focus(e.i);
      const cut = String(e.reward || '').indexOf(': '), name = cut > 0 ? e.reward.slice(0, cut) : '', what = cut > 0 ? e.reward.slice(cut + 2) : e.reward;
      const chips = calm.matches ? '' : [...Array(26)].map((_, k) => `<i class="chip" style="left:${(k * 37) % 100}%;background:${['var(--sun)', 'var(--coral)', '#7cc4c0', '#fff', UI.COLOR[people(S.you)]][k % 5]};animation-delay:${(k * 83) % 900}ms;animation-duration:${2200 + (k * 131) % 1400}ms"></i>`).join('');
      await page('cheer', `${chips}<div class="medal">${ic('goal')}</div><p class="kick">Ambition achieved</p><h2>${esc(e.name)}</h2>${name ? `<p class="line">${esc(name)}</p>` : ''}<p>${esc(what || '')}</p>${btn('Continue', 'endscene', 'sun')}`);
    }
  }
  // A city changing hands always has the screen to itself.
  async function cityMoments(ev) {
    for (const e of ev) if (e.type === 'capture' && (e.from === S.you || e.by === S.you)) {
      const lost = e.from === S.you, p = lost ? e.by : e.from, left = S.towns.filter(t => t.owner === S.you).length, was = document.body.classList.contains('busy'); auto = false; if (was) setBusy(false);
      Sound.play(lost ? 'lose' : 'win'); View.sync(S); await focus(e.i, 1.1);
      $('scene').style.setProperty('--p', UI.COLOR[people(lost ? p : S.you)]);
      const done = page('city', `<div class="flag${UI.LIGHT[people(lost ? p : S.you)] ? ' dark' : ''}">${ic(people(lost ? p : S.you))}</div><p class="kick">${lost ? 'City lost' : 'City captured'}</p><h2>${esc(e.name)}</h2><p class="line">${lost ? `The ${esc(S.players[p].name)} has taken ${e.capital ? 'your capital' : 'your city'}.` : `You have taken it from the ${esc(S.players[p].name)}.`}</p><p>${e.salt ? `${lost ? 'They took' : 'You took'} ${e.salt} gold. ` : ''}You hold ${plural(left, 'city', 'cities')} now.${lost && left ? ' Send troops to win it back.' : ''}</p>${btn('Continue', 'endscene', 'sun')}`);
      await done; if (was) setBusy(true);
    }
  }
  const page = (cls, html) => new Promise(f => { const sc = $('scene'); sc.className = cls; sc.innerHTML = html; UI.guard(); sc.hidden = false; sc.scrollTop = 0; sc.focus(); sceneDone = f; });
  let sceneDone = null;
  function endScene() { if ($('scene').hidden) return false; $('scene').hidden = true; const f = sceneDone; sceneDone = null; refresh(); if (f) f(); return true; }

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
      foot: btn('Not now', 'close', 'plain wide'), onClose: refresh
    });
  }
  function chooseShore(id) {
    const sites = Core.answers(S, id).find(a => a.id === 'follow').sites;
    moveTo = { town: id, sites }; sel = pending = null; document.body.classList.add('legend'); $('legend').hidden = false;
    $('legend').innerHTML = `<h3>Where should ${esc(town(id).name)} go?</h3><p class="note">Tap a marked tile, or take the best one.</p><div class="acts">${btn('Back', `shoreback:${id}`, 'plain')}${btn('Show the best site', `shorepick:${sites[0]}`, 'sun', 'coast')}</div>`;
    refresh(); focus(town(id).i, 0.8);
  }
  const yieldsIf = f => { const W = JSON.parse(JSON.stringify(S)); return f(W); };
  function previewShore(i) {
    moveTo.to = i; const id = moveTo.town, now = Core.yields(S, id), then = yieldsIf(W => { const r = Core.act(W, { type: 'answer', town: id, choice: 'follow', to: i }); return r.ok ? Core.yields(W, id) : null; });
    $('legend').innerHTML = `<h3>Move ${esc(town(id).name)} here?</h3><div class="two"><div><h3>Now</h3>${yields(now, true)}</div><div><h3>After the move</h3>${then ? yields(then, true) : ''}</div></div><div class="acts">${btn('Back', `shoreback:${id}`, 'plain')}${btn('Move the city', `settle:${id}:${i}`, 'sun', 'coast')}</div>`;
    refresh(); focus(i);
  }
  // Tap a tile of the coming shoreline to see who leads it, and to stake your claim.
  function stakeView(i) {
    const t = (claims() || []).find(q => q.i === i); if (!t) return setLegend(true);
    const lead = t.by === S.you ? 'You lead the claim here.' : t.by >= 0 ? `${nameOf(t.by, 1)} leads the claim here.` : t.rivals && t.rivals.length ? 'The claim here is tied.' : 'Nobody has claimed this yet.';
    $('legend').innerHTML = `<h3>${lead}</h3><p class="note">Your claim: <b>${t.mine}</b>. Strongest: <b>${t.strength}</b>. The leader owns the tile when the sea falls.</p>${t.ok ? '' : `<p class="note bad">${esc(t.why)}</p>`}<div class="acts">${btn('Back', 'tide', 'plain')}${btn(`Stake for ${t.stakeCost} gold`, `stake:${i}`, 'sun', 'goal', t.ok && t.stakeCost <= you().salt ? '' : 'disabled')}</div>`;
    legendAt = i; drawMarks(); focus(i);
  }
  let legendAt = -1;
  function relocate(i) { const id = moveTo.town; endShore(); return act({ type: 'answer', town: id, choice: 'follow', to: i }, nextAnswer); }
  function endShore() { moveTo = null; document.body.classList.remove('legend'); $('legend').hidden = true; }
  const nextAnswer = () => { const n = nextTodo(); if (n.type === 'answer') answers(n.id); };

  // ---- Drawing everything that depends on state
  function refresh() {
    if (!playing) return;
    fresh();
    drawHud(); drawBar(); drawSheet(); drawMarks(); drawLabels(); drawSide();
    if (busy) return;
    $('hud').hidden = $('bar').hidden = false;
  }
  function drawHud() {
    const inc = Core.income(S, S.you), f = nextFall(), left = f ? f - S.turn + 1 : 0, p = you();
    $('hud').innerHTML = `<button data-act="power" aria-label="Turn ${S.turn} of ${D.turns}. Open Power"><span><small>Turn</small>${S.turn}<span style="font-weight:500">/${D.turns}</span></span></button>` +
      `<button data-act="treasury" aria-label="Gold ${stock(p).salt}, ${plus(inc.salt)} a turn. See what to buy"><span class="gold">${ic('salt')}</span><span><small>${plus(inc.salt)}</small>${stock(p).salt}</span></button>` +
      `<button data-act="research" aria-label="Knowledge ${plus(inc.lore)} a turn. Open Research"><span class="know">${ic('lore')}</span><span><small>a turn</small>${plus(inc.lore)}</span></button><span class="gap"></span>` +
      `<button data-act="tide" class="${f && left <= 3 ? 'soon' : ''}" aria-label="${f ? `Sea Fall in ${plural(left, 'turn')}. Show the new shoreline` : 'No more Sea Falls'}">${gauge(left, 15)}<span><small>Sea Fall</small>${f ? left : 'Done'}</span></button>` +
      `<button data-act="menu" aria-label="Menu">${ic('menu')}</button>`;
  }
  // Attack, going to war and the like are never read from a button that has only just changed.
  const COMMITS = /^(Attack|Not yet|Send the settlers|Move here|Found |End turn|Run turns|Finish)/;
  function drawBar() {
    const m = mainAction(); m.commit = COMMITS.test(m.text); const off = (Core.todo(S) || []).some(t => t.type === 'offer'), st = (Core.todo(S) || []).some(t => t.type === 'study');
    $('bar').innerHTML = `<button class="btn tool wide3" data-act="research">${ic('study')}Research${st ? '<i class="dot"></i>' : ''}</button><button class="btn tool" data-act="rivals">${ic('rivals')}Rivals${off ? '<i class="dot"></i>' : ''}</button><button class="btn tool" data-act="power">${ic('power')}Power</button>` +
      `<button class="btn ${m.cls}" id="main" data-act="main" ${m.commit ? 'data-commit' : ''}>${m.icon ? ic(m.icon) : ''}<span>${esc(m.text)}</span></button>`;
  }
  // Small map, way home, and markers for what is out of sight.
  function camBox() { const c = View.camera(), v = openView(), px = worldWide(c) / innerWidth; return { x: c.x + ((v.l + v.r) - innerWidth) / 2 * px, z: c.z + ((v.t + v.b) - innerHeight) / 2 * px / 0.76, w: (v.r - v.l) * px, h: (v.b - v.t) * px / 0.76 }; }
  const fallNo = () => { const f = nextFall(); return f ? falls().indexOf(f) + 1 : 0; };
  let miniAt = 0;
  function drawMini() { if ($('side').hidden || !playing) return; miniAt = performance.now(); UI.drawMap($('mini').firstElementChild, S, { cam: camBox(), fall: fallNo() }); }
  function threats() { const w = you().war || [], mine = S.towns.filter(t => t.owner === S.you).concat(S.units.filter(u => u.owner === S.you)); return S.units.filter(u => w.includes(u.owner) && seen(u.i) === 2 && mine.some(m => Core.dist(m.i, u.i) <= 3)); }
  function drawSide() {
    const on = playing && !S.over; $('side').hidden = !on; if (!on) { UI.edges([]); return; }
    if (!$('undobtn').firstChild) $('undobtn').innerHTML = ic('undo'); $('undobtn').hidden = !undo || busy;
    if (!$('homebtn').firstChild) $('homebtn').innerHTML = ic('home');
    drawGoal(); drawMini();
    const sc = shoreCount(); $('stake').hidden = !sc || !sc.total; if (sc && sc.total) { const ids = Object.keys(sc.n).map(Number).sort((a, b) => (b === S.you) - (a === S.you) || sc.n[b] - sc.n[a]); $('stake').innerHTML = `<em>Shoreline</em><b>${sc.n[S.you] || 0}<small> of ${sc.total}</small></b><span>${ids.map(p => `<i style="flex:${sc.n[p]};background:${UI.COLOR[people(p)]}"></i>`).join('')}${sc.open ? `<i style="flex:${sc.open}"></i>` : ''}</span>`; $('stake').setAttribute('aria-label', `Next shoreline: ${sc.n[S.you] || 0} of ${sc.total} tiles would be yours. Show it`); } if (busy || legend || moveTo) return UI.edges([]);
    const L = todos().filter(t => t.type === 'unit' && unit(t.id) && !(sel && sel.type === 'unit' && sel.id === t.id)).slice(0, 3).map(t => ({ key: 'u' + t.id, i: unit(t.id).i, icon: info(unit(t.id), S.you).icon, cls: 'need', act: `pickunit:${t.id}`, label: `${unitName(unit(t.id))} needs orders` }));
    threats().slice(0, 2).forEach(u => L.push({ key: 'x' + u.id, i: u.i, icon: 'warn', cls: 'danger', act: `pickunit:${u.id}`, label: `${unitName(u)} of the ${S.players[u.owner].name} nearby` }));
    const h = town(you().home); if (h && h.owner === S.you) L.push({ key: 'home', i: h.i, icon: 'home', cls: 'cap', act: 'gohome', label: `Go to ${h.name}` });
    UI.edges(L);
  }
  function drawLabels() { UI.labels(labelsOf(S)); }
  function labelsOf(S) {
    return (S.towns.filter(t => seen(t.i)).map(t => {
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
  // Good places to settle that these settlers can really reach, best first. Nearer ones win ties.
  let siteCache = {};
  function sitesFor(u) {
    const key = [S.turn, u.id, u.i, S.towns.length, you().seen.reduce((n, v) => n + (v > 0), 0), S.units.map(q => q.i).join('.'), failed.size].join(); if (siteCache.key === key) return siteCache.list;
    const out = [], keep = [];
    for (const i of Core.near(u.i, 11)) { if (!seen(i)) continue; const q = Core.siteScore(S, S.you, i); if (q && q.ok) out.push({ i, raw: q.score - Core.dist(i, u.i) * 1.2 }); }
    out.sort((a, b) => b.raw - a.raw);
    for (const q of out) { if (keep.length >= 5) break; if (keep.every(k => Core.dist(k.i, q.i) > 1) && (q.i === u.i ? can({ type: 'found', unit: u.id }) : (Core.path(S, u.id, q.i) || []).length && can({ type: 'move', unit: u.id, to: q.i }))) keep.push(q); }
    const top = keep.length ? Math.max(1, keep[0].raw) : 1, list = keep.map(k => ({ i: k.i, score: Math.max(0, k.raw / top) }));
    siteCache = { key, list }; return list;
  }
  function goodSites() { const u = sel && sel.type === 'unit' && unit(sel.id); return u && canFound(u) ? sitesFor(u) : []; }
  // Show where to go and how long it takes; the next tap sends them, and they keep going until they arrive.
  function showSite(u) {
    const best = sitesFor(u).find(q => q.i !== u.i); if (!best) return;
    const route = Core.path(S, u.id, best.i) || [];
    pending = { at: performance.now(), kind: 'move', to: best.i, path: route, far: Math.max(1, Math.ceil(route.length / Math.max(1, Core.maxMoves(S, u)))), settle: true }; refresh(); focus(best.i);
  }
  function drawMarks() {
    if (legend) { const c = claims(); return View.mark({ selected: legendAt, ebb: true, claims: c ? c.filter(t => seen(t.i)).map(t => { const p = t.by; return p >= 0 ? { i: t.i, owner: p, colour: UI.COLOR[people(p)], contested: !!(t.rivals && t.rivals.length), mine: p === S.you } : null; }).filter(Boolean) : [] }); }
    if (moveTo) return View.mark({ selected: moveTo.to != null ? moveTo.to : town(moveTo.town).i, reach: [], targets: [], path: [], sites: moveTo.sites.map((i, n) => ({ i, score: 1 - n / moveTo.sites.length })), ebb: false });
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
  const cyc = (kind, id) => { const L = (kind === 'unit' ? S.units : S.towns).filter(x => x.owner === S.you); return L.length < 2 ? '' : `<button class="x step" data-act="cycle:${kind}:${id}:-1" aria-label="Previous ${kind === 'unit' ? 'unit' : 'city'}">${ic('prev')}</button><button class="x step" data-act="cycle:${kind}:${id}:1" aria-label="Next ${kind === 'unit' ? 'unit' : 'city'}">${ic('next')}</button>`; };
  const X = `<button class="x" data-act="deselect" aria-label="Close">${ic('close')}</button>`;
  function drawSheet() {
    if (!sel || legend) return sheet(null);
    if (sel.type === 'unit' && !unit(sel.id) || sel.type === 'town' && !town(sel.id)) { sel = null; return sheet(null); }
    const html = sel.type === 'unit' ? unitSheet(unit(sel.id)) : sel.type === 'town' ? townSheet(town(sel.id)) : tileSheet(sel.i);
    sheet(html, sel.type + (sel.id != null ? sel.id : sel.i));
  }
  let siteMemo = {};
  function firstTurn(u, i) {
    const k = [S.turn, S.towns.length, u.id, i].join(); if (siteMemo.k === k) return siteMemo.v;
    const v = yieldsIf(W => { const q = W.units.find(x => x.id === u.id); q.i = i; const r = Core.act(W, { type: 'found', unit: u.id }); if (!r.ok) return null; const t = W.towns[W.towns.length - 1], a = Core.siteScore(S, S.you, i).first || Core.yields(W, t.id); W.sea = W.sea; t.pop = 6; const b = Core.yields(W, t.id); return { one: a, six: b }; }); siteMemo = { k, v }; return v;
  }
  function siteCompare(i, u) {
    const s = Core.siteScore(S, S.you, i);
    if (!s) return '';
    if (!s.ok) return `<p class="note mute">${esc(s.why || 'No city can be founded here.')}</p>`;
    const f = nextFall(), both = firstTurn(u, i), row = (n, y) => `<tr><th>${n}</th>${UI_GOODS.map(g => `<td class="y-${g}">${y && y[g] > 0 ? Math.round(y[g]) : '<span class="mute">0</span>'}</td>`).join('')}</tr>`;
    return `<table class="site"><tr><td></td>${UI_GOODS.map(g => `<td class="y-${g}">${ic(g)}</td>`).join('')}</tr>${both ? row('First turn', both.one) + row('With 6 citizens', both.six) : ''}</table>${both && both.one.supplies ? `<p class="note mute">Includes ${both.one.supplies} industry of supplies for the first ${both.one.suppliesFor} turns.</p>` : ''}${f ? `<p class="note mute">After the sea falls on turn ${f}: ${gain(s.now, s.afterEbb)}</p>` : ''}`;
  }
  const gain = (a, b) => { const d = [['food', 'food'], ['work', 'industry'], ['salt', 'gold'], ['lore', 'knowledge']].map(([k, n]) => [Math.round((b[k] || 0) - (a[k] || 0)), n]).filter(x => x[0]); return d.length ? 'its land gives ' + d.map(([v, n]) => `${v > 0 ? '+' : '\u2212'}${Math.abs(v)} ${n}`).join(', ') + '.' : 'its land stays much the same.'; };
  const UI_GOODS = ['food', 'work', 'salt', 'lore'];
  function unitSheet(u) {
    const K = info(u, u.owner), mine = u.owner === S.you;
    if (pending && pending.kind === 'attack') return fightSheet(u);
    const status = u.beached ? 'Stranded. Drag it slowly to water, or salvage it.' : u.asleep ? 'Resting until you wake it' : exploring(u.id) ? 'Exploring by itself' : u.order != null ? 'On the way to a distant tile' : u.moves > 0 ? `${plural(Math.round(u.moves * 10) / 10, 'move')} left` : 'No moves left this turn';
    let h = `<div class="head">${plate(K.icon, people(u.owner))}<h3>${esc(K.name)}${K.sig ? STAR : ''} ${hp(u.hp, maxHp(u))}<span class="sub">${pending ? (pending.far > 1 ? `Arrives in about ${pending.far} turns` : 'Tap the tile again to go') : mine ? status : `${esc(S.players[u.owner].name)}, ${(you().war || []).includes(u.owner) ? 'at war with you' : 'at peace with you'}`}</span></h3>${mine && !pending ? cyc('unit', u.id) : ''}${X}</div>`;
    if (!mine) return h + `<p class="note">${K.sig ? `<b>Signature troop.</b> ${esc(K.rule)}` : esc(K.blurb)}</p>`;
    if (K.sig && !pending) h += `<p class="note mute">${esc(K.rule)}</p>`;
    const at = pending ? pending.to : u.i;
    if (canFound(u)) h += siteCompare(at, u);
    else if (pending) h += `<p class="note">${groundLine(pending.to)}</p>`;
    const a = [];
    if (pending) a.push(btn('Cancel', 'cancel', 'plain', 'close'));
    else {
      if (u.beached) a.push(btn('Salvage for gold', `salvage:${u.id}`, 'plain', 'salvage'));
      if (exploring(u.id)) a.push(btn('Stop exploring', `unexplore:${u.id}`, 'plain', 'close'));
      const M = mainAction(); if (u.moves > 0 && (M.idea || (canFound(u) && M.icon === 'city'))) a.push(btn('Skip turn', `skip:${u.id}`, 'plain', 'skip'));
      if (!Core.fortBar(S, u.id)) a.push(btn('Build fort', `fort:${u.id}`, 'plain', 'fort'));
      if (u.order != null) a.push(btn('Stop', `wake:${u.id}`, 'plain', 'close'));
      else a.push(btn(u.asleep ? 'Wake' : 'Rest', `${u.asleep ? 'wake' : 'sleep'}:${u.id}`, 'plain', 'sleep'));
    }
    return h + `<div class="acts">${a.join('')}</div>`;
  }
  function fightSheet(u) {
    const p = pending.preview || {}, t = S.towns.find(q => q.i === pending.to), v = t ? null : unitAt(pending.to), foe = t || v;
    const name = v ? unitName(v) : t ? t.name : 'Target', fhp = foe ? foe.hp : 0, fmax = t ? Core.maxHp(t) : 10;
    const verdict = p.kills && p.dies ? 'Both are destroyed.' : p.kills ? (v ? `You destroy the ${name}.` : `You take ${name}.`) : p.dies ? 'Your unit would be destroyed.' : 'Both survive.';
    return `<div class="head"><h3>Attack ${esc(name)}<span class="sub"><b class="${p.dies ? 'bad' : 'good'}">${verdict}</b></span></h3><button class="x" data-act="cancel" aria-label="Cancel">${ic('close')}</button></div>
      <div class="fight"><div><strong>${esc(unitName(u))}${info(u, u.owner).sig ? STAR : ''}</strong>${hp(u.hp, maxHp(u), p.take)}<div>${p.take ? `loses ${p.take}` : 'unharmed'}</div></div><span class="vs">${ic('sword')}</span><div><strong>${esc(name)}${v && info(v, v.owner).sig ? STAR : ''}</strong>${hp(fhp, fmax, p.deal)}<div>loses ${p.deal || 0}</div></div></div>
      ${v && info(v, v.owner).sig ? `<p class="note">${esc(info(v, v.owner).rule)}</p>` : ''}${(p.notes || []).length ? `<p class="note mute">${p.notes.map(n => esc(n).replace(/\.?$/, '.')).join(' ')}</p>` : ''}<div class="acts strike">${btn('Attack', 'attack', 'coral', 'sword')}</div>`;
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
    let h = `<div class="head">${plate(people(t.owner), people(t.owner))}<h3>${esc(t.name)}<span class="sub">Population ${t.pop}. ${y.food > 0 ? `Grows in ${plural(Math.max(1, up), 'turn')}.` : y.food < 0 ? 'Starving.' : 'Not growing.'}${harbour}</span></h3>${cyc('town', t.id)}${X}</div><div class="note">${yields(y, true)}</div>`;
    if (b) {
      const it = item(b.kind, b.id), n = turnsLeft(t), done = b.have >= b.need, cost = Core.buyCost(S, t.id), short = cost > you().salt;
      h += `<div class="making">${plate(iconFor(b.kind, b.id), null, 1)}<div><b>${esc(it.name)}</b>, ${it.repeat ? 'every ' : ''}${done ? 'ready next turn' : plural(n, 'turn')}<div class="meter"><i style="width:${Math.min(100, b.have / b.need * 100)}%"></i></div></div></div>
        <div class="acts">${btn('Change', `picker:${t.id}`, 'plain', 'work')}${b.kind === 'work' || done ? '' : btn(short ? `Costs ${cost} gold` : `Buy for ${cost} gold`, `buy:${t.id}`, 'plain', 'buy', short ? 'disabled' : '')}</div>`;
    } else h += `<div class="acts">${btn('Choose what to make', `picker:${t.id}`, 'sun', 'work')}</div>`;
    const leans = Core.leans ? Core.leans(S, t.id) : [];
    h += `<div class="seg" role="radiogroup" aria-label="City focus">${LEAN.map(([k, n, i]) => `<button role="radio" class="${(leans.find(q => q.id === k) || {}).same && t.lean !== k ? 'same' : ''}" aria-checked="${t.lean === k}" data-act="lean:${t.id}:${k}">${ic(i)}${n}</button>`).join('')}</div>`;
    const g = unitAt(t.i), cm = comer && unit(comer);
    if (g && g.owner === S.you) h += `<div class="acts">${btn(`${unitName(g)} in the city`, `pickunit:${g.id}`, 'plain', info(g, S.you).icon)}</div>`;
    else if (cm && cm.i !== t.i && (Core.path(S, cm.id, t.i) || []).length) h += `<div class="acts">${btn(`Move ${unitName(cm)} here`, `sendto:${cm.id}:${t.i}`, 'plain', 'move')}</div>`;
    if (t.has && t.has.length) h += `<p class="note mute">Built: ${esc(t.has.map(id => item('building', id).name).join(', '))}</p>`;
    return h;
  }

  // ---- City build picker
  const entry = (html, more) => `<div class="entry">${html}${more ? `<button class="more" data-act="more" aria-label="More about this" aria-expanded="false">${ic('next')}</button>` : ''}</div>`;
  const first = t => { const m = /^.*?[.](?= |$)/.exec(t || ''); return m ? m[0] : t || ''; };
  const best1 = (head, why) => `<div class="best"><h3>${ic('star')}Good choice now</h3><p>${esc(why)}</p>${head}</div>`;
  // One plain recommendation, with its reason.
  function goodBuild(t, ok) {
    const mine = S.towns.filter(q => q.owner === S.you), us = S.units.filter(q => q.owner === S.you), making = k => mine.some(q => q.build && q.build.kind === 'unit' && q.build.id === k), get = (k, id) => ok.find(o => o.kind === k && o.id === id && o.turns < 20);
    const war = (you().war || []).length, guard = us.some(q => !info(q, S.you).civil && !info(q, S.you).scout && Core.dist(q.i, t.i) <= 1), scouts = us.filter(q => info(q, S.you).scout).length;
    const fighters = ok.filter(o => o.kind === 'unit' && o.turns < 20 && !info(o.id, S.you).civil && !info(o.id, S.you).scout && !info(o.id, S.you).sea).sort((a, b) => a.turns - b.turns)[0];
    if (war && !guard && fighters) return [fighters, `You are at war and nobody guards ${t.name}.`];
    if (S.turn < 10 && scouts < 2 && !making('skiff')) { const o = get('unit', 'skiff') || get('unit', 'wader'); if (o) return [o, 'Finds rivals, ruins and places to settle early.']; }
    if (mine.length < 4 && t.pop >= 3 && !us.some(q => q.kind === 'barge') && !making('barge')) { const o = get('unit', 'barge'); if (o) return [o, `You have ${plural(mine.length, 'city', 'cities')}. Another adds the most Power.`]; }
    if (!guard && fighters && S.turn > 8) return [fighters, `Nobody guards ${t.name}.`];
    const b = ok.filter(o => o.kind === 'building' && o.turns < 20).sort((a, b) => a.turns - b.turns)[0]; return b ? [b, 'The quickest lasting gain for this city.'] : null;
  }
  function goodStudy(ok) {
    const met = ok.filter(q => q.spur && q.spur.met).sort((a, b) => a.turns - b.turns)[0]; if (met) return [met, `Cheaper now. ${met.spur.text}`];
    const q = ok.filter(q => unlocks(q.id).buildings.length).sort((a, b) => a.turns - b.turns)[0] || ok[0]; if (!q) return null;
    const b = unlocks(q.id).buildings[0]; return [q, b ? `The quickest way to a new building, the ${b.name}.` : 'The quickest to finish.'];
  }
  function picker(id) {
    const t = town(id), all = Core.options(S, id) || [], ok = all.filter(o => o.ok), no = all.filter(o => !o.ok);
    const row = o => { const it = item(o.kind, o.id), now = t.build && t.build.kind === o.kind && t.build.id === o.id; const text = o.ok ? it.sig ? it.rule : it.blurb : o.why; return entry(`<button class="row${now ? ' now' : ''}" data-act="make:${id}:${o.kind}:${o.id}" ${o.ok ? '' : 'disabled'}>${plate(iconFor(o.kind, o.id), null, 1)}<span class="t"><span class="n">${esc(it.name)}${it.sig ? STAR : ''}</span><span class="d">${esc(text)}</span></span>${o.ok ? `<span class="r">${o.perTurn ? `+${Math.round(o.perTurn)}<small>gold a turn</small>` : isFinite(o.turns) && o.turns < 99 ? `${Math.max(1, o.turns)}<small>${o.turns > 1 ? 'turns' : 'turn'}</small>` : '–<small>stalled</small>'}</span>` : ''}</button>`, text.length > 38); };
    const groups = [['building', 'Buildings'], ['unit', 'Units'], ['work', 'Great works'], ['fund', 'Projects']], groupOf = o => item(o.kind, o.id).repeat ? 'fund' : o.kind;
    const good = goodBuild(t, ok);
    panel({
      title: `Make in ${esc(t.name)}`,
      body: (good ? best1(row(good[0]), good[1]) : '') + groups.map(([k, n]) => { const r = ok.filter(o => groupOf(o) === k && !(good && o === good[0])); return r.length ? `<h3 class="group">${n}</h3>${r.map(row).join('')}` : ''; }).join('') + (no.length ? `<details><summary>${ic('next')}Not yet available (${no.length})</summary>${no.map(row).join('')}</details>` : '')
    });
  }

  // ---- Gold: what it can buy, best first
  function buys() {
    return S.towns.filter(t => t.owner === S.you && t.build && t.build.kind !== 'work' && t.build.have < t.build.need).map(t => ({ town: t.id, kind: t.build.kind, id: t.build.id, cost: Core.buyCost(S, t.id), saves: turnsLeft(t) })).filter(b => b.saves > 1).sort((a, b) => b.saves / b.cost - a.saves / a.cost);
  }
  const gotGold = () => you().salt >= 60 && (Core.bestBuys ? Core.bestBuys(S).some(b => b.ok) : buys().some(b => b.cost <= you().salt));
  function treasury() {
    if (Core.bestBuys) {
      const inc = Core.income(S, S.you).salt, b = offersToBuy();
      return panel({ title: 'Gold', body: `<p>You have <b>${stock(you()).salt} gold</b> and ${inc >= 0 ? `earn ${Math.round(inc)}` : `lose ${Math.round(-inc)}`} a turn.</p><h3 class="group">Best things to buy</h3>${b.length ? b.map((x, k) => (k === 0 && x.ok ? q => best1(q, 'The most for your gold this turn.') : q => q)(`<button class="row" data-act="dobuy:${k}" ${x.ok ? '' : 'disabled'}>${plate({ stake: 'goal', buy: 'salt', offer: 'deal' }[x.action.type] || 'salt', null, 1)}<span class="t"><span class="n">${esc(x.text)}</span></span><span class="r">${x.cost}<small>gold</small></span></button>`)).join('') : '<p class="mute">Nothing worth buying now.</p>'}`, foot: btn('Keep saving', 'close', 'plain wide') });
    }
    const inc = Core.income(S, S.you).salt, b = buys();
    panel({ title: 'Gold', body: `<p>You have <b>${stock(you()).salt} gold</b> and ${inc >= 0 ? `earn ${Math.round(inc)}` : `lose ${Math.round(-inc)}`} a turn.</p><h3 class="group">Best things to buy</h3>${b.length ? b.slice(0, 6).map(x => { const t = town(x.town), it = item(x.kind, x.id), short = x.cost > you().salt; return `<button class="row" data-act="buybest:${x.town}:${x.kind}:${x.id}" ${short ? 'disabled' : ''}>${plate(iconFor(x.kind, x.id), null, 1)}<span class="t"><span class="n">${esc(it.name)} in ${esc(t.name)}</span><span class="d">${esc(x.why || x.text || (x.saves ? `Ready next turn instead of in ${plural(x.saves, 'turn')}.` : it.blurb))}</span></span><span class="r">${x.cost}<small>gold</small></span></button>`; }).join('') : '<p class="mute">Nothing to buy yet. Choose something for a city to make, and it will be listed here.</p>'}` });
  }

  // ---- The whole map, with a way to everything on it
  function mapPanel() {
    const mine = S.towns.filter(t => t.owner === S.you), us = S.units.filter(u => u.owner === S.you), f = nextFall(), need = new Set(todos().filter(t => t.type === 'unit').map(t => t.id));
    panel({ title: 'Map', body: `<canvas id="bigmap" aria-label="Map. Tap a place to go there."></canvas>${shoreBar() ? `<h3 class="group">Who takes the next shoreline</h3>${shoreBar()}` : ''}<p class="mute note">Tap a place to go there.${f ? ` Pale dots turn to land after turn ${f}.` : ''}</p>
      <h3 class="group">Your cities</h3>${mine.length ? mine.map(t => `<button class="row" data-act="city:${t.id}">${plate(people(S.you), people(S.you), 1)}<span class="t"><span class="n">${esc(t.name)}</span><span class="d">Population ${t.pop}. ${t.build ? `${esc(item(t.build.kind, t.build.id).name)}, ${plural(turnsLeft(t), 'turn')}` : 'Making nothing'}</span></span></button>`).join('') : '<p class="mute">None yet.</p>'}
      <h3 class="group">Your units</h3>${us.map(u => `<button class="row" data-act="pickunit:${u.id}">${plate(info(u, S.you).icon, people(S.you), 1)}<span class="t"><span class="n">${esc(unitName(u))}</span><span class="d">${need.has(u.id) ? '<b>Needs orders</b>' : u.asleep ? 'Resting' : exploring(u.id) ? 'Exploring' : u.order != null ? 'On the way' : u.beached ? 'Stranded' : 'Done for this turn'}</span></span>${hp(u.hp, 10)}</button>`).join('')}` });
    requestAnimationFrame(() => { const c = $('bigmap'); if (!c) return; UI.drawMap(c, S, { big: true, cam: camBox(), fall: fallNo() }); c.onclick = e => { const i = UI.mapTile(c, S, e.clientX, e.clientY); closePanel(true); sel = null; refresh(); if (seen(i)) focus(i, 1); else say('Nobody has been there yet.'); }; });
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
      return entry(`<button class="row${now ? ' now' : ''}" data-act="study:${s.id}" ${open ? '' : 'disabled'}>${plate(pic, null, 1)}<span class="t"><span class="n">${esc(k.name)}</span>${what}${open && s.spur ? `<span class="d ${s.spur.met ? 'good' : ''}">${ic(s.spur.met ? 'check' : 'goal')} ${esc(s.spur.text)}</span>` : ''}${u.next.length ? `<span class="d">Leads to ${esc(u.next.map(x => x.name).join(', '))}</span>` : ''}</span>${open ? `<span class="r">${isFinite(s.turns) && s.turns < 99 ? `${Math.max(1, s.turns)}<small>${s.turns > 1 ? 'turns' : 'turn'}</small>` : '–<small>stalled</small>'}</span>` : `<span class="r">${ic(done.has(s.id) ? 'check' : 'lock')}</span>`}</button>`, true);
    };
    const later = list(D.crafts).filter(k => !done.has(k.id) && !ok.some(o => o.id === k.id)), known = list(D.crafts).filter(k => done.has(k.id));
    const good = goodStudy(ok);
    panel({
      title: 'Research', body: (good && !c.study ? best1(row(good[0], true), good[1]) : '') + (ok.length ? ok.filter(s => !(good && !c.study && s === good[0])).map(s => row(s, true)).join('') : '<p>You have researched everything.</p>') +
        (later.length ? `<details><summary>${ic('next')}Later (${later.length})</summary>${later.map(k => { const why = (st.find(q => q.id === k.id) || {}).why; return row({ id: k.id }, false).replace('</span></span><span class="r">', `</span>${why ? `<span class="d">${esc(why)}</span>` : ''}</span><span class="r">`); }).join('')}</details>` : '') +
        (known.length ? `<details><summary>${ic('next')}Known (${known.length})</summary>${known.map(k => row({ id: k.id }, false)).join('')}</details>` : '')
    });
  }

  // ---- Rivals
  const MOOD = v => v >= 50 ? 'Friendly' : v >= 15 ? 'Warm' : v > -15 ? 'Neutral' : v > -50 ? 'Wary' : 'Hostile';
  const OFFERS = [['trade', 'deal'], ['open', 'borders'], ['gift', 'gift'], ['truce', 'truce']].concat(D.offers.shore ? [['shore', 'coast']] : []);
  const ASK = { trade: 'Our merchants want the same roads. Let them share.', open: 'Let our people pass freely, both ways.', truce: 'Enough. We have both buried too many.', gift: 'Take this. We would rather be neighbours than rivals.', shore: 'Let us settle who works the new shore before anyone fights for it.' };
  let sure = null;
  const stanceOf = p => { const q = S.players[p]; const s = q.stance || {}; return Math.round(s[S.you] || 0); };
  const openOffers = () => S.offers || [];
  function offers() {
    const o = openOffers()[0];
    if (!o) return rivals();
    const p = o.from, w = D.offers[o.type];
    Sound.play('offer');
    const L = Lead() && Lead().DATA[people(p)], ask = o.type === 'demand', said = spoken(p, o.type) || ASK[o.type] || spoken(p, ask ? 'cold' : moodOf(p)) || '';
    const no = Core.replyBar ? Core.replyBar(S, o.id) : whyNot({ type: 'reply', offerId: o.id, yes: true }), cap = town(you().home) || S.towns.find(t => t.owner === S.you), have = { salt: `${you().salt} gold`, lore: `${Math.floor(you().craft.stock)} knowledge`, food: cap ? `${Math.floor(cap.food)} food` : '' }[o.ask], lack = no && have && !Core.replyBar ? `${no} You have ${have}.` : no;
    const pick = (yes, icon, n, d) => `<button class="row" data-act="reply:${o.id}:${yes}" ${yes && no ? 'disabled' : ''}>${plate(icon, null, 1)}<span class="t"><span class="n">${n}</span><span class="d">${esc(d)}</span></span></button>`;
    panel({ title: `${ask ? 'A demand' : 'An offer'} from the ${esc(S.players[p].name)}`,
      body: `<div class="who tall">${face(p)}<div><b>${L ? esc(L.name) : esc(S.players[p].name)}</b><br><span class="mute">${MOOD(stanceOf(p))} toward you</span>${said ? `<p class="line">\u201c${esc(said)}\u201d</p>` : ''}</div></div><p><b>${esc(o.text || (w ? `${w.name}. ${w.blurb}` : ''))}</b></p>` +
        pick(1, no ? 'lock' : 'check', ask ? 'Agree to their terms' : `Accept${w ? ': ' + esc(w.name.toLowerCase()) : ''}`, no ? lack : ask ? 'It is settled at once.' : o.text ? 'These terms begin at once.' : w ? w.blurb : '') +
        pick(0, 'close', 'Refuse', ask ? 'They will remember it.' : 'Nothing changes between you.'),
      foot: btn('Look at the map first', 'close', 'plain wide'), onClose: refresh });
    if (Number.isInteger(o.i)) focus(o.i);
    paintFaces();
  }
  function rivals() {
    const me = you(), offs = openOffers();
    setTimeout(paintFaces, 0);
    const body = S.players.filter(p => p.id !== S.you).map(p => {
      if (!(me.met || []).includes(p.id)) return `<div class="row">${plate('lock')}<span class="t"><span class="n">Unknown empire</span><span class="d">Explore to meet them.</span></span></div>`;
      if (p.alive === false) return `<div class="row">${plate(p.people, p.people)}<span class="t"><span class="n">${esc(p.name)}</span><span class="d">Defeated.</span></span></div>`;
      const v = stanceOf(p.id), war = (me.war || []).includes(p.id), why = Core.reasons(S, p.id, S.you), deals = (me.deals || []).filter(d => d.with === p.id);
      const can = OFFERS.filter(o => (o[0] === 'truce') === war && !deals.some(d => d.type === o[0])), barWar = Core.offerBar(S, S.you, p.id, 'war');
      const mood = war ? 'war' : moodOf(p.id), line = mood === 'calm' ? '' : spoken(p.id, mood);
      const about = find(D.peoples, p.people), waiting = offs.some(o => o.from === p.id), asked = (me.asked || [])[p.id] === S.turn;
      const offerBtn = ([k, i]) => { if (k === 'gift' && (S.gave || {})[p.id] === S.turn) return `<button class="row" data-act="offer:${p.id}:gift" disabled>${plate('check', null, 1)}<span class="t"><span class="n">Gift sent</span><span class="d">They will take one gift a turn. Send another next turn.</span></span></button>`; const bar = Core.offerBar(S, S.you, p.id, k), will = Core.wouldAccept(S, p.id, k), stop = bar || (asked && k !== 'gift' ? 'Ask again next turn.' : ''); return `<button class="row" data-act="offer:${p.id}:${k}" ${stop ? 'disabled' : ''}>${plate(i, null, 1)}<span class="t"><span class="n">${esc(D.offers[k].name)}</span><span class="d">${esc(stop || D.offers[k].blurb)}</span></span>${stop || k === 'gift' ? '' : `<span class="r ${will ? 'good' : 'bad'}">${will ? 'Would<br>accept' : 'Would<br>refuse'}</span>`}</button>`; };
      return `<div class="rival"><div class="head">${face(p.id)}<h3>${esc(p.name)}<span class="sub">${Lead() && Lead().DATA[p.people] ? esc(Lead().DATA[p.people].name) + '. ' : ''}${war ? '<b class="bad">At war with you</b>' : `${MOOD(v)}, ${v > 0 ? '+' : ''}${v}`}${deals.length ? '. ' + esc(deals.map(d => `${D.offers[d.type].name} until turn ${d.until}`).join(', ')) : ''}</span></h3></div>
        <div class="stance" role="img" aria-label="${MOOD(v)}, ${v} on a scale from minus 100 to 100"><i style="left:${(v + 100) / 2}%"></i></div>
        ${line ? `<p class="line">\u201c${esc(line)}\u201d</p>` : ''}${why.length ? `<ul class="why">${why.map(r => `<li><span>${esc(r.text)}</span><b class="${r.n < 0 ? 'bad' : 'good'}">${r.n > 0 ? '+' : ''}${r.n}</b></li>`).join('')}</ul>` : `<p class="mute">${esc(about.blurb)}</p>`}${about.habit ? `<p class="note"><b>Habit:</b> ${esc(about.habit.text)}</p>` : ''}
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
  // ---- The finale: the winner speaks, the coast fills age by age, the turns that mattered, then the scores.
  let ended = null;
  const END = { power: 'We followed the water down, and we built where it had been.', gate: 'The gate stands. From today the sea goes where we tell it.', capitals: 'Every capital answers to me now. Let the fighting stop here.', fall: 'You held on longer than most. The coast is ours now.' };
  const YIELD = { power: 'You read the water better than any of us. The coast is yours.', gate: 'I watched your gate close and the sea obey. I have nothing to answer it.', capitals: 'My capital is yours. Rule it better than I did.' };
  function story() {
    if (Core.story) try { const q = Core.story(S); if (q && q.shores) return q; } catch (x) { console.error(x); }
    // Without the rules' own account, rebuild the ages from when each tile dried.
    const ages = [1].concat(falls().filter(t => t < S.turn)), big = { capture: 6, built: 3, war: 5, ambitiondone: 5, found: 3, claim: 4 };
    return { shores: ages.map((t, k) => { const tiles = S.tiles.map(q => q.elev < S.sea || (q.bared && q.bared > t + 1) ? -2 : q.owner); return { age: k + 1, turn: t, tiles, counts: S.players.map(p => tiles.filter(v => v === p.id).length) }; }),
      moments: (S.log || []).filter(l => l.text && big[l.type]).sort((a, b) => big[b.type] - big[a.type] || a.turn - b.turn).slice(0, 6).sort((a, b) => a.turn - b.turn) };
  }
  async function finale() {
    const o = S.over, won = o.winner === S.you, st = story(), other = standing().sort((a, b) => b.total - a.total).map(q => q.p).find(p => p !== S.you), who = won ? other : o.winner, L = Lead() && Lead().DATA[people(who)], line = (won ? YIELD : END)[o.how] || (won ? YIELD : END).power;
    $('scene').style.setProperty('--p', UI.COLOR[people(who)]);
    const LD = Lead(), W = S.players[o.winner].people;
    if (LD && LD.meet && LD.DATA[W].lines.win) { setBusy(true, true); try { if (View.pause) View.pause(true); await LD.meet({ people: W, moment: 'win', reduced: calm.matches, audio: Sound.out() }); } finally { if (View.pause) View.pause(false); setBusy(false); } }
    else { const first = page('end', `<p class="kick">${won ? 'You win' : `The ${esc(S.players[o.winner].name)} wins`}</p><div class="flag${UI.LIGHT[people(who)] ? ' dark' : ''}">${Lead() ? face(who, 1) : ic(people(who))}</div><h2>${L ? esc(L.name) : esc(S.players[who].name)}</h2><p class="line">\u201c${esc(line)}\u201d</p>${btn('Continue', 'endscene', 'sun')}`); paintFaces(); await first; }
    if (st.shores.length) {
      let live = true; const run = page('end', `<h2 class="small">How the coast was won</h2><p class="kick" id="fyear"></p><canvas id="fmap" role="img" aria-label="The map, age by age, in each empire's colour"></canvas><div class="tally" id="ftally"></div>${btn('Continue', 'endscene', 'sun')}`); run.then(() => { live = false; });
      const cv = $('fmap'), gap = f => new Promise(q => setTimeout(q, f)), cur = S.tiles.map((q, i) => st.shores[0].tiles[i] === -2 ? -2 : -1), draw = hot => UI.drawMap(cv, S, { big: true, own: cur, hot });
      const tally = () => { const n = S.players.map(p => cur.reduce((k, v) => k + (v === p.id), 0)), t = $('ftally'); if (live && t) t.innerHTML = S.players.map(p => p.id).filter(p => n[p]).sort((a, b) => n[b] - n[a]).map(p => `<span>${plate(people(p), people(p), 1)}<b>${n[p]}</b>${p === S.you ? ' you' : ''}</span>`).join(''); };
      draw();
      for (const [k, q] of st.shores.entries()) {
        if (!live) break; $('fyear').textContent = k === 0 ? 'Before the sea fell' : k === st.shores.length - 1 ? `The last shore, turn ${q.turn}` : `Turn ${q.turn}`; if (k) Sound.play('ebb');
        const T = q.tiles.map((v, i) => i).filter(i => q.tiles[i] !== cur[i]).sort((a, b) => a % S.W - b % S.W || a - b), steps = calm.matches ? 1 : 24;
        for (let m = 0; m < steps && live; m++) { const some = T.slice(Math.floor(T.length * m / steps), Math.floor(T.length * (m + 1) / steps)); for (const i of some) cur[i] = q.tiles[i]; draw(m < steps - 1 ? new Set(some) : null); tally(); await gap(calm.matches ? 0 : 65); }
        if (live) await gap(1100);
      }
      await run;
    }
    if (st.moments.length) await page('end', `<h2 class="small">The turns that mattered</h2><ol class="moments">${st.moments.slice(-8).map((m, k) => `<li style="animation-delay:${calm.matches ? 0 : k * 350}ms"><b>Turn ${m.turn}</b><span>${esc(m.text)}</span></li>`).join('')}</ol>${btn('See the scores', 'endscene', 'sun')}`);
  }
  async function gameOver() {
    $('say').hidden = true;
    const o = S.over, won = o.winner === S.you, w = S.players[o.winner];
    if (!hist.length || hist[hist.length - 1].t !== S.turn) record();
    hintsOff = true; store.set(SEEN, { done: [...hints], off: true }); store.del(SAVE); clearHint(); clearNews(); sel = null; refresh();
    if (ended === S) return scores(); ended = S;
    Sound.play(won ? 'win' : 'lose');
    if (w) try { await finale(); } catch (x) { console.error(x); $('scene').hidden = true; }
    scores();
  }
  function scores() {
    const o = S.over, won = o.winner === S.you, w = S.players[o.winner];
    panel({
      title: won ? 'You win' : w ? `The ${esc(w.name)} wins` : 'Your empire has fallen', close: false, icon: w ? plate(w.people, w.people) : '',
      body: `<p>${o.how === 'fall' ? `Your last city was lost on turn ${S.turn}. The strongest empire left takes the win.` : `${won ? 'You won' : 'They won'} ${HOW[o.how] || ''} on turn ${S.turn}.`}</p>${UI.chart(hist, S.players, falls(), UI.COLOR)}<div class="bars">${powerRows()}</div>`,
      foot: btn('New game', 'home', 'sun') + btn('Look at the map', 'peek', 'plain')
    });
  }

  function menu() {
    panel({
      title: 'Menu',
      body: [['resume', 'next', 'Back to the game', 'Saved every turn on this device.'], ['endnow', 'skip', 'End turn now', 'Skips anything still waiting.'], ['sound', Sound.muted ? 'mute' : 'sound', Sound.muted ? 'Sound is off' : 'Sound is on', 'Tap to change.'], ['hints', 'warn', hintsOff ? 'Hints are off' : 'Hints are on', 'Tap to change.'], ['help', 'power', 'How to win', 'Three ways, and when the sea falls.'], ['home', 'city', 'Title screen', 'Your game is kept.']]
        .map(([a, i, n, d]) => `<button class="row" data-act="${a}">${plate(i, null, 1)}<span class="t"><span class="n">${n}</span><span class="d">${d}</span></span></button>`).join('') +
        `<label class="f">Rival turns</label><div class="seg" role="radiogroup" aria-label="Rival turns">${Object.keys(SPEEDS).map(k => `<button role="radio" aria-checked="${k === speed}" data-act="speed:${k}">${SPEEDS[k][0]}</button>`).join('')}</div><p class="note mute">${{ relaxed: 'Shows what matters slowly enough to read.', quick: 'Shows the most important moves fast.', instant: 'Skips to your turn. The news lists what happened.' }[speed]}</p>`
    });
  }

  // ---- Shoreline preview
  function setLegend(on) {
    legend = on; legendAt = -1; document.body.classList.toggle('legend', on); $('legend').hidden = !on;
    if (!on) return;
    // Near the map's east rim the panel opens on the left, so it never covers the capital.
    $('legend').classList.toggle('left', innerWidth >= 720 && homeOf(you()) % S.W > S.W * 0.6);
    const f = nextFall(), left = f - S.turn + 1, mine = S.towns.filter(t => t.owner === S.you && t.harbour === 'live');
    const lose = mine.filter(t => Core.near(t.i, 1).every(i => i === t.i || !Core.isSea(S, i) || Core.willBare(S, i) === falls().indexOf(f) + 1));
    const fall = falls().indexOf(f) + 1, R = D.tune.bareClaim;
    const mineSoon = S.tiles.filter((t, i) => { if (!seen(i) || Core.willBare(S, i) !== fall) return false; if (t.owner >= 0) return t.owner === S.you; let best = null, bd = R + 1; for (const c of S.towns) { const d = Core.dist(c.i, i); if (d < bd) { bd = d; best = c; } } return best && best.owner === S.you; }).length;
    $('legend').innerHTML = `<h3>The next shoreline</h3>${shoreBar()}<p class="note">Marked water becomes land at the end of turn ${f}, ${plural(left, 'turn')} from now.${lose.length ? ` <b>${esc(lose.map(t => t.name).join(', '))} will lose the coast.</b>` : mine.length ? ' Your harbours keep their water.' : ''}</p><p class="note">Your cities would claim ${plural(mineSoon, 'tile')}. That pays ${mineSoon * D.tune.bareGold} gold and ${mineSoon * D.tune.bareLore} knowledge.</p><div class="acts">${btn('Done', 'untide', 'sun')}</div>`;
  }

  // ---- Hints: one at a time, once each, first game only
  function hint(id, text) {
    if (hintsOff || hints.has(id) || hintNow === id || !playing) return;
    clearHint();
    hintNow = id; $('hint').innerHTML = `<p>${text}</p><button class="x" data-act="hintok" aria-label="Dismiss hint">${ic('check')}</button>`; $('hint').hidden = false;
  }
  function clearHint() { if (!hintNow) return; hints.add(hintNow); hintNow = null; $('hint').hidden = true; store.set(SEEN, { done: [...hints], off: hintsOff }); }

  // ---- Commands from buttons
  // One way back out of anything: scene, panel, preview, move, selection. True if something closed.
  function back() {
    if (!playing) return closePanel();
    if (busy) { hurry(true); return true; }
    if (endScene() || closePanel()) return true;
    if (panelOpen()) return true;
    if (moveTo) { DO.shoreback(moveTo.town); return true; }
    if (legend) { DO.untide(); return true; }
    if (pending) { DO.cancel(); return true; }
    if (!$('news').hidden) { clearNews(); return true; }
    if (sel) { select(null); return true; }
    return false;
  }
  const DO = {
    stake(i) { act({ type: 'stake', to: +i }, () => { stakeView(+i); say('Claim staked.'); }); },
    dobuy(k) { const b = offersToBuy()[+k]; closePanel(true); if (b) act(b.action, () => { say(`${b.text}: done.`); fresh(); if (goodAgain()) treasury(); }); },
    goals, choose, ambition(id) { closePanel(true); act({ type: 'ambition', id }, () => { const g = goal(); if (g) say(`Your ambition: ${goalInfo(g).name}.`); }); }, begin(id, ch) { closePanel(true); act({ type: 'start', town: +id, choice: ch }); }, runon: runOn,
    city(id) { closePanel(true); if (moveTo || !town(+id)) return; Sound.play('tap'); select({ type: 'town', id: +id }); },
    pickunit(id) { closePanel(true); if (unit(+id)) select({ type: 'unit', id: +id }); },
    cycle(kind, id, d) { const L = (kind === 'unit' ? S.units : S.towns).filter(x => x.owner === S.you), k = L.findIndex(x => x.id === +id); select({ type: kind, id: L[(k + +d + L.length) % L.length].id }); },
    gohome() { closePanel(true); const h = homeOf(you()); if (sel) { sel = null; refresh(); } focus(h, 1.1); }, map: mapPanel, treasury,
    news: k => openNews(+k), allnews: allNews, newsok: clearNews, endscene: endScene,
    speed(k) { speed = k; store.set('pangaea-rising-speed', k); menu(); },
    sendto(id, i) { sel = { type: 'unit', id: +id }; act({ type: 'move', unit: +id, to: +i }); },
    buybest(t, kind, id) { closePanel(true); const T = town(+t); if (!(T.build && T.build.kind === kind && T.build.id === id)) { const r = Core.act(S, { type: 'build', town: +t, kind, id }); if (!r.ok) return say(r.why); } act({ type: 'buy', town: +t }, () => say(`Bought. ${T.name} finishes it next turn.`)); },
    greet(p, how) { const f = answered; answered = null; closePanel(true); const end = () => { if (f) f(); refresh(); }; if (how === 'trade') { act({ type: 'offer', to: +p, kind: 'trade' }).then(end); } else { end(); if (how === 'hello') rivals(); else setTimeout(advance, 0); } },
    shorepick(i) { previewShore(+i); },
    // If a press changes nothing at all, that offer is dropped for the turn.
    async main() {
      clearHint(); if (busy) return; const m = mainAction(), n = nextTodo(), look = () => JSON.stringify([S, sel, pending, $('panel').hidden, $('scene').hidden, legend, !!moveTo]), was = look();
      await m.run(); if (busy || S.over || n.type === 'end' || mainAction().text !== m.text || look() !== was) return;
      if (sel && sel.type === 'unit') return skip(sel.id); stuck.add(n.type + n.id); refresh();
    },
    continue() { const s = loadSave(); if (!s) return title(); try { S = s.state; hist = s.hist || []; skipped = new Set(s.skipped || []); enter(s.cam || View.camera()); } catch (e) { console.error(e); store.del(SAVE); title(); say('That save could not be opened. Start a new game.', 5000); } },
    new: newGame, start, help, menu, power, rivals, research, offers,
    pickpeople(p) { keepSeed(); setup.people = p; repaintSetup(); }, picklevel(l) { keepSeed(); setup.level = l; repaintSetup(); },
    sound(_, b) { Sound.start(); Sound.toggle(); if ($('title').hidden) menu(); else title2(); },
    hints() { hintsOff = !hintsOff; if (!hintsOff) hints = new Set(); clearHint(); store.set(SEEN, { done: [...hints], off: hintsOff }); menu(); },
    resume() { closePanel(); }, endnow() { closePanel(true); endTurn(); },
    home() { save(); title(); }, peek() { closePanel(true); $('bar').hidden = true; $('hint').hidden = true; sel = null; $('busy').innerHTML = `<b>Game over</b>${btn('Results', 'results', 'sun')}`; $('busy').hidden = false; },
    results() { $('busy').hidden = true; gameOver(); },
    close() { closePanel(); }, deselect() { select(null); }, cancel() { pending = null; refresh(); }, undo: takeBack,
    skip(id) { skip(+id); }, unexplore(id) { stopExploring(+id); refresh(); }, wake(id) { act({ type: 'wake', unit: +id }); }, sleep(id) { act({ type: 'sleep', unit: +id }, () => { if ((unit(+id) || {}).asleep) sel = null; }); },
    fort(id) { act({ type: 'fort', unit: +id }); },
    salvage(id) { act({ type: 'salvage', unit: +id }); },
    picker(id) { picker(+id); hint('pick', 'One thing at a time. A harbour is strong while the city touches the sea.'); },
    make(t, kind, id) { closePanel(true); act({ type: 'build', town: +t, kind, id }, () => { sel = null; comer = null; }); },
    buy(t) { act({ type: 'buy', town: +t }); }, lean(t, l) { act({ type: 'lean', town: +t, lean: l }); },
    study(id) { closePanel(true); act({ type: 'study', id }); },
    answers(id) { answers(+id); },
    answer(t, choice) { closePanel(true); if (choice === 'follow') return chooseShore(+t); act({ type: 'answer', town: +t, choice }, () => { if (choice === 'channel') say(`${town(+t).name} has cut a canal. Its harbour stays open.`, 3500); nextAnswer(); }); },
    shoreback(id) { endShore(); refresh(); answers(+id); }, settle(id, i) { moveTo = { town: +id }; relocate(+i); },
    attack() { if (pending && pending.kind === 'attack') return confirm(); },
    offer(p, kind) { act({ type: 'offer', to: +p, kind }, rivals); },
    sure(p) { sure = +p; rivals(); }, unsure() { sure = null; rivals(); },
    war(p) { sure = null; closePanel(true); act({ type: 'offer', to: +p, kind: 'war' }); },
    reply(id, yes) { closePanel(true); act({ type: 'reply', offerId: +id, yes: yes === '1' }); },
    tide() { if (!nextFall()) return say('That was the last Sea Fall. The shoreline will not change again.'); if (busy) return; closePanel(true); sel = pending = null; clearHint(); setLegend(!legend); lastZoom = 0.6; refresh(); focus(homeOf(you()), 0.6); },
    untide() { setLegend(false); refresh(); advance(); }, hurry() { hurry(true); }, hintok: clearHint
  };
  function repaintSetup() { const y = document.querySelector('#panel .body').scrollTop; newGame(); document.querySelector('#panel .body').scrollTop = y; const c = document.querySelector('#panel [aria-checked=true]'); if (c) c.focus({ preventScroll: true }); }
  const keepSeed = () => { if ($('seed')) setup.seed = $('seed').value; };
  function title2() { const b = $('title').querySelector('[data-act=sound]'); b.innerHTML = `${ic(Sound.muted ? 'mute' : 'sound')}<span>${Sound.muted ? 'Sound off' : 'Sound on'}</span>`; b.setAttribute('aria-pressed', !Sound.muted); }
  UI.onAct = (name, args, b) => { const f = DO[name]; if (!f) return; if (!['main', 'make', 'study', 'sound'].includes(name)) Sound.play('tap'); f(...args, b); };

  // ---- Input
  UI.gestures([$('world'), $('labels')], {
    down() { stopGlide(); if (busy) hurry(); },
    pan(x, y) { View.pan(x, y); }, zoom(f, x, y) { stopGlide(); View.zoomBy(f, x, y); lastZoom = Math.max(0.4, Math.min(2.4, lastZoom * f)); }, fling(x, y) { View.fling(x, y); }, tap: tapWorld
  });
  addEventListener('pointerdown', () => Sound.start(), { capture: true });
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') { if (e.key === 'Enter') start(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    Sound.start();
    const k = e.key.toLowerCase(), on = document.activeElement && document.activeElement.closest('button,summary');
    if (k === 'escape') return back();
    if (!$('scene').hidden) { if ((k === 'enter' || k === ' ') && !on) endScene(); return; }
    if (panelOpen() || !playing) return;
    const pan = { arrowleft: [60, 0], a: [60, 0], arrowright: [-60, 0], d: [-60, 0], arrowup: [0, 60], w: [0, 60], arrowdown: [0, -60], s: [0, -60] }[k];
    if (pan) { e.preventDefault(); stopGlide(); return View.pan(...pan); }
    if (k === '+' || k === '=') return View.zoomBy(1.2, innerWidth / 2, innerHeight / 2);
    if (k === '-') return View.zoomBy(1 / 1.2, innerWidth / 2, innerHeight / 2);
    if ((k === 'enter' || k === ' ') && !on) { e.preventDefault(); return busy ? hurry() : legend ? DO.untide() : DO.main(); }
    if (busy) return;
    if (k === 'u') takeBack(); if (k === 'h') DO.gohome(); if (k === 'v') mapPanel(); if ((k === 'n' || k === 'b') && sel && sel.type !== 'tile') DO.cycle(sel.type, sel.id, k === 'n' ? 1 : -1); if (k === 'm') { Sound.toggle(); say(Sound.muted ? 'Sound off' : 'Sound on'); } if (k === 'r') research(); if (k === 'p') power(); if (k === 't') DO.tide();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); Sound.hush(document.hidden); });
  addEventListener('pagehide', save);

  if (!View.init($('world'))) { $('title').hidden = false; $('title').innerHTML = '<h1><span>Pangaea</span><span>Rising</span></h1><div class="slab" style="padding:18px"><b>This game needs 3D graphics.</b> Turn on WebGL or hardware acceleration in your browser, then reload.</div>'; return; }
  // Turning the phone changes the clear area, so frame things again.
  let turning = 0; addEventListener('resize', () => { clearTimeout(turning); turning = setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(() => { if (!playing || busy || S.over) return; leashKey = ''; const u = sel && sel.type === 'unit' && unit(sel.id), t = sel && sel.type === 'town' && town(sel.id); focus(u ? u.i : t ? t.i : homeOf(you()), legend ? 0.6 : null, 0); drawMini(); })), 260); });
  UI.view = openView; View.onhit = onHit;
  View.onframe = () => { UI.follow(); if (playing) { leash(); UI.placeEdges(); if (performance.now() - miniAt > 260) drawMini(); } };
  // The phone's own back button does the same as ours.
  try { history.pushState({ g: 1 }, ''); addEventListener('popstate', () => { if (back() || playing) { if (playing && !panelOpen() && !busy && !sel) say('Your game is saved. Use the menu to leave.'); history.pushState({ g: 1 }, ''); } }); } catch (e) { /* a sandbox may refuse */ }
  title();
  root.App = { picture, pictures: Object.keys(PIC), get state() { return S; }, set state(s) { S = s; View.load(S); refresh(); }, get sel() { return sel; }, get busy() { return busy; }, get pending() { return pending; }, DO, refresh, todos, endTurn, act };
})(window);
