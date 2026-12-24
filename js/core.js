/* Pangaea Rising: rules engine and rival AI. Pure logic: no DOM, no Date, no Math.random.
   State is plain JSON. Everything tunable lives in DATA. */
(function (root) {
'use strict';

// ---------------------------------------------------------------- data
const G = (id, name, blurb, food, work, salt, lore, move, def) => ({ id, name, blurb, yields: { food, work, salt, lore }, food, work, salt, lore, move, def });
const by = list => { const o = {}; for (const e of list) o[e.id] = e; return o; };

const DATA = {
  turns: 60, ebbs: [15, 30, 45], mudTurns: 5, minGap: 3,
  ground: by([
    G('meadow', 'Meadow', 'Rich farmland that feeds a growing city.', 3, 0, 0, 0, 1, 0),
    G('scrub', 'Scrub', 'Open ground with a little food and industry.', 1, 1, 0, 0, 1, 0),
    G('dune', 'Dunes', 'Dry sand that brings in gold but no food.', 0, 0, 2, 0, 1, 0),
    G('wood', 'Forest', 'Slow to cross, easy to defend, good for industry.', 1, 2, 0, 0, 2, 0.3),
    G('crag', 'Mountain', 'Blocks movement until you research Mountain Roads.', 0, 1, 0, 1, 3, 0.5),
    G('shallow', 'Shallow Sea', 'Coastal water that nearby cities can fish.', 1, 0, 1, 0, 1, 0),
    G('deep', 'Deep Sea', 'Open water that cities cannot work.', 0, 0, 0, 0, 1, 0),
    G('mud', 'Mud', 'Fresh seabed: slow, poor and hard to defend for five turns.', 1, 0, 0, 0, 2, -0.25),
    G('kelpbed', 'Kelp Bed', 'Dried kelp makes this the richest farmland on the map.', 4, 0, 1, 0, 1, 0),
    G('saltpan', 'Salt Flat', 'A white plain of salt that earns a lot of gold.', 1, 0, 4, 0, 1, 0),
    G('reef', 'Old Reef', 'Dry coral that gives strong industry and good cover.', 1, 3, 0, 0, 2, 0.25),
    G('silt', 'Silt Plain', 'Level seabed with steady food and industry.', 2, 1, 1, 0, 1, 0)
  ]),
  finds: by([
    { id: 'spring', name: 'Spring', blurb: 'Fresh water: +2 food.', yields: { food: 2 } },
    { id: 'clay', name: 'Clay', blurb: 'Good building clay: +1 food and +1 industry.', yields: { food: 1, work: 1 } },
    { id: 'shellbank', name: 'Shell Bank', blurb: 'Shells worth trading: +2 gold.', yields: { salt: 2 } },
    { id: 'timber', name: 'Tall Timber', blurb: 'The best trees on the map: +2 industry.', yields: { work: 2 } },
    { id: 'copper', name: 'Copper', blurb: 'Metal ore: +1 industry and +2 gold.', yields: { work: 1, salt: 2 } },
    { id: 'wreck', name: 'Shipwreck', blurb: 'The first unit to reach it on dry land takes the gold.', yields: {}, once: 'salt' },
    { id: 'ruin', name: 'Sunken Ruin', blurb: 'The first unit to reach it on dry land gains knowledge.', yields: {}, once: 'lore' }
  ]),
  buildings: by([
    { id: 'store', name: 'Storehouse', blurb: '+1 food, and the city keeps a third of its food when it grows.', cost: 26, needs: null, yields: { food: 1 } },
    { id: 'farm', name: 'Farmstead', blurb: '+1 food from every meadow, silt plain and kelp bed worked.', cost: 34, needs: 'planting', yields: {} },
    { id: 'harbour', name: 'Harbour', blurb: '+3 gold, and +1 food and +1 gold from every sea tile worked. Stops working if the sea leaves the city.', cost: 36, needs: 'harbours', yields: {} },
    { id: 'workshop', name: 'Workshop', blurb: '+1 industry, and +1 more from every forest, reef and mountain worked.', cost: 36, needs: 'carpentry', yields: { work: 1 } },
    { id: 'school', name: 'School', blurb: '+1 knowledge, and +1 more for every two citizens.', cost: 38, needs: 'schooling', yields: { lore: 1 } },
    { id: 'walls', name: 'City Walls', blurb: 'Much stronger defence and 10 more city health.', cost: 34, needs: 'stonecutting', yields: {} },
    { id: 'market', name: 'Market', blurb: '+3 gold, and +2 more for each trade deal you hold.', cost: 44, needs: 'trade', yields: { salt: 3 } },
    { id: 'saltworks', name: 'Salt Works', blurb: '+2 gold from every dune and salt flat worked.', cost: 38, needs: 'saltmaking', yields: {} },
    { id: 'pumps', name: 'Pump House', blurb: 'Mud in the city\'s land is worked at once as the rich ground beneath it. +1 industry.', cost: 40, needs: 'drainage', yields: { work: 1 } },
    { id: 'drill', name: 'Training Ground', blurb: 'Land units built here cost a fifth less and fight a fifth harder.', cost: 40, needs: 'medicine', yields: {} },
    { id: 'hall', name: 'Council Hall', blurb: 'The city claims land one tile further out. +2 gold.', cost: 52, needs: 'survey', yields: { salt: 2 } },
    { id: 'tower', name: 'Observatory', blurb: '+3 knowledge, and +1 for each mountain in the city\'s land.', cost: 64, needs: 'stars', yields: { lore: 3 } }
  ]),
  units: by([
    { id: 'skiff', name: 'Sea Scout', blurb: 'Fast boat that finds coasts, rivals and city sites.', cost: 14, att: 1, def: 1, moves: 5, sight: 3, range: 1, sea: true, land: false, scout: true, needs: null },
    { id: 'wader', name: 'Scout', blurb: 'Quick on land, sees far and can hold a city in a pinch.', cost: 12, att: 2, def: 2, moves: 3, sight: 3, range: 1, sea: false, land: true, scout: true, needs: null },
    { id: 'barge', name: 'Settler', blurb: 'Walks or sails, then founds a city. Uses one citizen, and costs more for each city you hold.', cost: 22, att: 0, def: 1, moves: 3, sight: 2, range: 0, sea: true, land: true, civil: true, needs: null },
    { id: 'spear', name: 'Spearmen', blurb: 'Tough front line and the best city guard.', cost: 22, att: 3, def: 4, moves: 2, sight: 2, range: 1, sea: false, land: true, needs: null },
    { id: 'slinger', name: 'Archers', blurb: 'Hit from two tiles away without being hit back.', cost: 26, att: 3, def: 2, moves: 2, sight: 2, range: 2, sea: false, land: true, needs: 'bows' },
    { id: 'strider', name: 'Marsh Riders', blurb: 'Fast attackers that cross mud at full speed.', cost: 34, att: 5, def: 3, moves: 4, sight: 2, range: 1, sea: false, land: true, needs: 'riding' },
    { id: 'raft', name: 'Warship', blurb: 'Strikes ships, coasts and cities from two tiles away.', cost: 38, att: 4, def: 4, moves: 4, sight: 3, range: 2, sea: true, land: false, needs: 'warships' },
    { id: 'crab', name: 'Siege Engine', blurb: 'Breaks cities from two tiles away. Weak against units.', cost: 46, att: 2, def: 2, moves: 2, sight: 2, range: 2, sea: false, land: true, siege: 4.5, needs: 'siege' },
    { id: 'tender', name: 'Medic', blurb: 'Heals every friendly unit next to it each turn.', cost: 26, att: 0, def: 2, moves: 3, sight: 2, range: 0, sea: false, land: true, civil: true, needs: 'medicine' }
  ]),
  works: by([
    { id: 'causeway', name: 'The Grand Causeway', blurb: 'All your land units move one tile further. Only one can exist.', cost: 85, needs: 'roads', yields: {}, great: true },
    { id: 'archive', name: 'The Deep Archive', blurb: '+5 knowledge. Must be built in a city with bared seabed. Only one can exist.', cost: 85, needs: 'stars', yields: { lore: 5 }, great: true },
    { id: 'dome', name: 'The Copper Dome', blurb: '+4 gold and +3 food. Only one can exist.', cost: 90, needs: 'domes', yields: { salt: 4, food: 3 }, great: true },
    { id: 'gate1', name: 'Sea Gate: Foundations', blurb: 'First of three stages. Needs a city within 3 tiles of the sea. Every rival will know.', cost: 65, needs: 'gate', yields: {}, gate: 1 },
    { id: 'gate2', name: 'Sea Gate: Towers', blurb: 'Second stage, in the same city as the first.', cost: 85, needs: 'gate', yields: {}, gate: 2 },
    { id: 'gate3', name: 'Sea Gate: The Gates', blurb: 'Final stage. Finish it and you win the game.', cost: 105, needs: 'gate', yields: {}, gate: 3 },
    { id: 'fund', name: 'Raise Gold', blurb: 'Turns this city\'s industry into gold until you choose something else.', cost: 20, gain: 12, needs: null, yields: {}, repeat: true }
  ]),
  crafts: by([
    { id: 'planting', name: 'Field Planting', tier: 1, cost: 18, needs: [], gives: ['farm'], blurb: 'Unlocks the Farmstead, for cities on good soil.' },
    { id: 'harbours', name: 'Harbour Building', tier: 1, cost: 18, needs: [], gives: ['harbour'], blurb: 'Unlocks the Harbour, for cities on the sea.' },
    { id: 'carpentry', name: 'Carpentry', tier: 1, cost: 20, needs: [], gives: ['workshop'], blurb: 'Unlocks the Workshop, for cities near forest or reef.' },
    { id: 'schooling', name: 'Schooling', tier: 1, cost: 22, needs: [], gives: ['school'], blurb: 'Unlocks the School, for faster research.' },
    { id: 'bows', name: 'Bow Making', tier: 1, cost: 20, needs: [], gives: ['slinger'], blurb: 'Unlocks Archers, who strike from two tiles away.' },
    { id: 'stonecutting', name: 'Stone Cutting', tier: 1, cost: 22, needs: [], gives: ['walls'], blurb: 'Unlocks City Walls.' },
    { id: 'trade', name: 'Trade Routes', tier: 2, cost: 70, needs: ['harbours'], gives: ['market'], blurb: 'Unlocks the Market. Your trade deals pay 2 more gold.' },
    { id: 'saltmaking', name: 'Salt Making', tier: 2, cost: 60, needs: ['harbours'], gives: ['saltworks'], blurb: 'Unlocks the Salt Works, for dunes and salt flats.' },
    { id: 'drainage', name: 'Drainage', tier: 2, cost: 64, needs: ['planting'], gives: ['pumps'], blurb: 'Unlocks the Pump House. Your units cross mud at normal speed.' },
    { id: 'warships', name: 'Ship Armour', tier: 2, cost: 70, needs: ['harbours', 'carpentry'], gives: ['raft'], blurb: 'Unlocks the Warship.' },
    { id: 'riding', name: 'Marsh Riding', tier: 2, cost: 70, needs: ['bows'], gives: ['strider'], blurb: 'Unlocks Marsh Riders, who rule fresh seabed.' },
    { id: 'medicine', name: 'Field Medicine', tier: 2, cost: 64, needs: ['schooling'], gives: ['tender', 'drill'], blurb: 'Unlocks the Medic and the Training Ground.' },
    { id: 'survey', name: 'Land Survey', tier: 2, cost: 70, needs: ['stonecutting'], gives: ['hall'], blurb: 'Unlocks the Council Hall, which claims more land.' },
    { id: 'siege', name: 'Siege Craft', tier: 3, cost: 150, needs: ['riding', 'stonecutting'], gives: ['crab'], blurb: 'Unlocks the Siege Engine.' },
    { id: 'stars', name: 'Star Charts', tier: 3, cost: 140, needs: ['schooling', 'survey'], gives: ['tower', 'archive'], blurb: 'Unlocks the Observatory and the Deep Archive.' },
    { id: 'roads', name: 'Mountain Roads', tier: 3, cost: 130, needs: ['survey', 'carpentry'], gives: ['causeway'], blurb: 'Units can cross mountains. Unlocks the Grand Causeway.' },
    { id: 'domes', name: 'Dome Building', tier: 3, cost: 160, needs: ['trade', 'stonecutting'], gives: ['dome'], blurb: 'Unlocks the Copper Dome.' },
    { id: 'gate', name: 'Sea Gate Plans', tier: 3, cost: 200, needs: ['stars', 'roads'], gives: ['gate1', 'gate2', 'gate3'], blurb: 'Unlocks the Sea Gate. Finish all three stages to win.' }
  ]),
  peoples: by([
    { id: 'crimson', name: 'Crimson Crown', colour: '#d63b34', emblem: 'crown', blurb: 'Rules by strength and settles disputes with armies.',
      mind: { war: 0.8, land: 1.0, trade: 0.4, lore: 0.6, gate: 0.3 }, order: ['bows', 'carpentry', 'planting', 'riding', 'stonecutting', 'siege', 'harbours'],
      cities: ['Varos', 'Kethra', 'Ardane', 'Torvek', 'Maldor', 'Rhogar', 'Castrin', 'Velkan', 'Drennor', 'Sarkeld', 'Orvane', 'Haldrec', 'Brannoth', 'Karsis'] },
    { id: 'jade', name: 'Jade Republic', colour: '#2f9468', emblem: 'leaf', blurb: 'Studies hard, defends well and plans for the Sea Gate.',
      mind: { war: 0.2, land: 0.8, trade: 0.8, lore: 1.4, gate: 1.0 }, order: ['schooling', 'planting', 'stonecutting', 'survey', 'carpentry', 'stars', 'roads', 'gate'],
      cities: ['Solmere', 'Ilyan', 'Thessane', 'Verdane', 'Lioren', 'Amarith', 'Selvane', 'Orielle', 'Calenth', 'Miranthe', 'Esquel', 'Lethane', 'Virelle', 'Tamsar'] },
    { id: 'gold', name: 'Golden League', colour: '#efb12c', emblem: 'sun', blurb: 'Founds many cities and trades with anyone.',
      mind: { war: 0.35, land: 1.4, trade: 1.4, lore: 0.8, gate: 0.4 }, order: ['harbours', 'planting', 'trade', 'carpentry', 'saltmaking', 'schooling', 'stonecutting', 'domes', 'survey'],
      cities: ['Aurant', 'Meridon', 'Cassida', 'Tolmar', 'Brisane', 'Halcor', 'Ostrel', 'Zerane', 'Delmoor', 'Pallanor', 'Coravel', 'Sundrane', 'Lucarn', 'Fenwar'] },
    { id: 'azure', name: 'Azure Dominion', colour: '#3f6fd1', emblem: 'wave', blurb: 'Controls the coasts and strikes when the sea falls.',
      mind: { war: 0.6, land: 1.1, trade: 0.7, lore: 0.8, gate: 0.4 }, order: ['harbours', 'carpentry', 'bows', 'warships', 'riding', 'planting', 'drainage', 'stonecutting'],
      cities: ['Nerai', 'Caldrith', 'Ithmar', 'Pelanor', 'Morwath', 'Strandis', 'Azharel', 'Marisk', 'Corrin', 'Undarra', 'Vesper', 'Kaldri', 'Lonmere', 'Seavane'] }
  ]),
  levels: { calm: { yield: 0.72, war: 0.35, salt: 0 }, fair: { yield: 0.87, war: 1, salt: 0 }, rough: { yield: 0.98, war: 1.25, salt: 30 } },
  answers: by([
    { id: 'follow', name: 'Move to the coast', blurb: 'Move up to 3 tiles to the new shore, where the mud dries at once. Costs 1 citizen and one building.' },
    { id: 'dig', name: 'Turn inland', blurb: '+2 industry for the rest of the game. Costs 1 citizen, and any Harbour closes for good.' },
    { id: 'channel', name: 'Cut a canal', blurb: 'Pay 30 gold. The Harbour stays open and the city earns +3 food and +4 gold.', cost: 30 }
  ]),
  offers: by([
    { id: 'trade', name: 'Trade deal', blurb: 'Both sides earn gold every turn for 20 turns.', turns: 20 },
    { id: 'open', name: 'Open borders', blurb: 'Both sides may cross each other\'s land for 20 turns.', turns: 20 },
    { id: 'gift', name: 'Send 20 gold', blurb: 'Improves how they see you.', cost: 20 },
    { id: 'truce', name: 'Truce', blurb: 'Ends the war. Neither side may attack for 10 turns.', turns: 10 },
    { id: 'war', name: 'Declare war', blurb: 'Cancels every deal between you and lets both sides attack.' }
  ]),
  tune: { eat: 2, growBase: 8, growPer: 4, growCurve: 0.7, bareClaim: 3, newLandSite: 3, bareGold: 4, bareLore: 2, coastSite: 9, startSalt: 40, tradeGold: 3, townUpkeep: 0.8, townCrowd: 0.22, settlerStep: 5, freeUnits: 2, unitsPerTown: 1, buyBase: 10, buyRate: 2, townHp: 20,
    power: { pop: 3, land: 1, newLand: 3, tier: 3, great: 20, gate: 10, home: 20 } }
};
const T = DATA.tune, W0 = 30, H0 = 22, GOODS = ['food', 'work', 'salt', 'lore'], LEANS = ['balanced', 'food', 'work', 'salt', 'lore'];
const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);

// ---------------------------------------------------------------- geometry (fixed board, so tables are safe to share)
const N = W0 * H0, NEAR = [[], [], [], [], [], [], []], NB = [];
const CQ = new Int16Array(N), CR = new Int16Array(N);
for (let i = 0; i < N; i++) { const y = (i / W0) | 0; CQ[i] = i % W0 - ((y - (y & 1)) >> 1); CR[i] = y; }
function dist(a, b) { const q = CQ[a] - CQ[b], r = CR[a] - CR[b]; return (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2; }
function ring(i, r) {
  const o = [], y0 = (i / W0) | 0, x0 = i % W0;
  for (let y = Math.max(0, y0 - r); y <= Math.min(H0 - 1, y0 + r); y++) for (let x = Math.max(0, x0 - r - 1); x <= Math.min(W0 - 1, x0 + r + 1); x++) {
    const j = y * W0 + x; if (dist(i, j) <= r) o.push(j);
  }
  return o;
}
/** Every tile within r of i, including i. */
function near(i, r) { if (!(i >= 0 && i < N && r >= 0)) return []; if (r > 6 || r % 1) return ring(i, Math.floor(r)); return NEAR[r][i] || (NEAR[r][i] = ring(i, r)); }
for (let i = 0; i < N; i++) NB[i] = near(i, 1).filter(j => j !== i);

// ---------------------------------------------------------------- random
function rnd(s) { s.rng = (s.rng + 0x6D2B79F5) >>> 0; let t = s.rng; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const ri = (s, n) => Math.floor(rnd(s) * n);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// ---------------------------------------------------------------- map
function noise(s, scale) {
  const gw = Math.ceil(W0 / scale) + 3, gh = Math.ceil(H0 / scale) + 3, g = [];
  for (let k = 0; k < gw * gh; k++) g.push(rnd(s));
  const sm = t => t * t * (3 - 2 * t);
  return i => {
    const y = (i / W0) | 0, x = (i % W0) + (y & 1) * 0.5, fx = x / scale, fy = y * 0.87 / scale, ix = fx | 0, iy = fy | 0, u = sm(fx - ix), v = sm(fy - iy);
    const a = g[iy * gw + ix], b = g[iy * gw + ix + 1], c = g[(iy + 1) * gw + ix], d = g[(iy + 1) * gw + ix + 1];
    return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
  };
}
function flood(start, pass) {
  const seen = new Uint8Array(N), q = [start]; seen[start] = 1;
  for (let k = 0; k < q.length; k++) for (const j of NB[q[k]]) if (!seen[j] && pass(j)) { seen[j] = 1; q.push(j); }
  return { seen, list: q };
}
function makeMap(s) {
  let best = null;
  for (let tries = 0; tries < 60; tries++) {
    const at = (x, y) => Math.round(y) * W0 + Math.round(x), j = () => (rnd(s) - 0.5) * 3;
    const starts = [at(6 + j(), 5 + j()), at(23 + j(), 5 + j()), at(6 + j(), 16 + j()), at(23 + j(), 16 + j())];
    const a = noise(s, 7), b = noise(s, 3.4), c = noise(s, 1.7), wet = noise(s, 4), bedN = noise(s, 3), bed2 = noise(s, 2.5), h = [];
    for (let i = 0; i < N; i++) {
      const ds = starts.map(q => dist(i, q)).sort((p, q) => p - q), x = i % W0, y = (i / W0) | 0;
      const edge = Math.min(x, W0 - 1 - x, y, H0 - 1 - y), gap = ds[1] - ds[0];   // gap is small near the line halfway between two starts
      h.push(a(i) * 0.55 + b(i) * 0.5 + c(i) * 0.22 + Math.max(0, 5 - ds[0]) * 0.085 - Math.max(0, 5 - gap) * 0.05 - (edge < 1 ? 0.35 : edge < 2 ? 0.12 : 0));
    }
    const rank = h.map((v, i) => i).sort((p, q) => h[q] - h[p] || p - q), elev = new Array(N);
    const cut = [[0.02, 4], [0.06, 3], [0.13, 2], [0.24, 1], [0.38, 0], [0.49, -1], [0.6, -2], [0.7, -3], [1.01, -4]];
    rank.forEach((i, k) => { elev[i] = cut.find(q => k / N < q[0])[1]; });
    const site = [];                                                  // each start stands on low, coastal, open ground
    for (const st of starts) {
      let bi = -1, bv = -1e9;
      for (const i of near(st, 4)) {
        if (elev[i] < 0 || elev[i] > 2) continue;
        const sea = NB[i].filter(q => elev[q] < 0).length, land = near(i, 2).filter(q => elev[q] >= 0).length;
        const v = land - Math.abs(sea - 2) * 2 - (sea ? 0 : 8) - dist(i, st) * 0.6;
        if (v > bv) { bv = v; bi = i; }
      }
      site.push(bi);
    }
    if (site.some(q => q < 0)) continue;
    let bad = 0; const sizes = [];
    for (let k = 0; k < 4; k++) {
      const f = flood(site[k], q => elev[q] >= 0); sizes.push(f.list.length);
      for (let m = 0; m < 4; m++) if (m !== k && f.seen[site[m]]) bad += 6;
      if (f.list.length < 24) bad += 24 - f.list.length;
      if (!NB[site[k]].some(q => elev[q] < 0)) bad += 10;
      const links = lv => { const g = flood(site[k], q => elev[q] >= lv && elev[q] < 4); return site.filter(q => g.seen[q]).length; };
      if (links(-2) < 2) bad += 5;
      if (links(-3) < 4) bad += 8;
    }
    bad += (Math.max(...sizes) - Math.min(...sizes)) * 0.12;
    if (!best || bad < best.bad) best = { bad, elev, site, wet, bedN, bed2 };
    if (bad < 3) break;
  }
  const { elev, site } = best, tiles = [];
  for (let i = 0; i < N; i++) {
    const e = elev[i], w = best.wet(i), coast = NB[i].some(q => elev[q] < 0);
    let ground, bed = null;
    if (e >= 0) ground = e === 4 || (e === 3 && rnd(s) < 0.35) ? 'crag' : w > 0.6 ? (rnd(s) < 0.75 ? 'wood' : 'meadow') : w > 0.42 ? (rnd(s) < 0.72 ? 'meadow' : 'scrub') : coast && w < 0.36 ? 'dune' : 'scrub';
    else {
      ground = 'deep'; const v = best.bedN(i), u = best.bed2(i);
      bed = v > 0.6 ? 'kelpbed' : v < 0.38 ? 'saltpan' : u > 0.56 ? 'reef' : 'silt';
    }
    tiles.push({ elev: e, ground, bed, find: null, owner: -1, town: null, bared: 0, by: null });
  }
  for (const st of site) {                                            // fair starts: similar good ground close to each
    tiles[st].ground = 'scrub';
    const l = near(st, 2).filter(i => i !== st && tiles[i].elev >= 0).sort((p, q) => dist(p, st) - dist(q, st) || p - q);
    for (const i of l) if (dist(i, st) === 1 && tiles[i].ground === 'crag') { tiles[i].ground = 'wood'; tiles[i].elev = Math.min(3, tiles[i].elev); }
    for (const [g, want] of [['meadow', 3], ['wood', 2]]) {
      let n = l.filter(i => tiles[i].ground === g).length;
      for (const i of l) if (n < want && (tiles[i].ground === 'scrub' || tiles[i].ground === 'dune')) { tiles[i].ground = g; n++; }
      for (const i of l.slice().reverse()) if (n > want + 2 && tiles[i].ground === g) { tiles[i].ground = 'scrub'; n--; }
    }
    const spot = l.filter(i => tiles[i].ground !== 'crag');
    if (spot.length) tiles[spot[ri(s, Math.min(6, spot.length))]].find = 'spring';
    const spot2 = spot.filter(i => !tiles[i].find); if (spot2.length) tiles[spot2[ri(s, spot2.length)]].find = 'clay';
  }
  const put = (id, n, ok) => { for (let k = 0, t = 0; k < n && t < 400; t++) { const i = ri(s, N); if (!tiles[i].find && !site.includes(i) && !near(i, 1).some(q => tiles[q].find === id) && ok(tiles[i])) { tiles[i].find = id; k++; } } };
  put('spring', 7, t => t.ground === 'meadow' || t.ground === 'scrub'); put('clay', 7, t => t.elev >= 0 && t.ground !== 'crag');
  put('shellbank', 12, t => t.elev === -1 || t.elev === -2 || t.ground === 'dune'); put('timber', 8, t => t.ground === 'wood');
  put('copper', 11, t => t.ground === 'crag' || t.elev >= 2 || t.elev === -2 || t.elev === -3);
  put('wreck', 10, t => t.elev < 0 && t.elev > -4); put('ruin', 9, t => t.elev < 0 && t.elev > -4);
  return { tiles, site };
}

// ---------------------------------------------------------------- basic queries
const idx = i => Number.isInteger(i) && i >= 0 && i < N;
const isSea = (s, i) => idx(i) && s.tiles[i].elev < s.sea;
const touches = (s, i, lv) => NB[i].some(j => s.tiles[j].elev < lv);
const townOf = (s, id) => s.towns.find(t => t.id === id) || null;
const unitOf = (s, id) => s.units.find(u => u.id === id) || null;
const unitAt = (s, i) => s.units.find(u => u.i === i) || null;
const atWar = (s, a, b) => s.players[a].war.includes(b);
const deal = (s, a, b, type) => s.players[a].deals.find(d => d.with === b && d.type === type);
const knows = (s, p, c) => !c || s.players[p].craft.done.includes(c);
const townsOf = (s, p) => s.towns.filter(t => t.owner === p);
const unitsOf = (s, p) => s.units.filter(u => u.owner === p);
const workOwner = (s, id) => s.towns.find(t => t.has.includes(id)) || null;
/** Which Sea Fall (1 to 3) will bare this tile; 0 if it is land already or stays sea for ever. */
function willBare(s, i) { if (!idx(i)) return 0; const e = s.tiles[i].elev; return e < s.sea && e > -4 ? -e : 0; }
/** Turns until the next Sea Fall, or 0 when none is left. */
function nextEbb(s) { const e = DATA.ebbs.find(t => t >= s.turn); return e === undefined ? 0 : e - s.turn + 1; }

function depth(s) { // name the water: shallow next to land or one step below the surface
  for (let i = 0; i < N; i++) { const t = s.tiles[i]; if (t.elev < s.sea) t.ground = (t.elev === s.sea - 1 || NB[i].some(j => s.tiles[j].elev >= s.sea)) ? 'shallow' : 'deep'; }
}
const radius = t => 1 + (t.pop >= 4 ? 1 : 0) + (t.has.includes('hall') ? 1 : 0);
function claim(s, t) { for (const i of near(t.i, radius(t))) { const q = s.tiles[i]; if (q.owner < 0 || i === t.i) { q.owner = t.owner; q.by = t.id; } } }
function harbourState(s, t) { return !t.has.includes('harbour') ? 'none' : (t.answer === 'channel' || touches(s, t.i, s.sea)) ? 'live' : 'dry'; }

// ---------------------------------------------------------------- sight
function look(s, p, ev) {
  const seen = s.players[p].seen;
  for (let i = 0; i < N; i++) if (seen[i] === 2) seen[i] = 1;
  for (const t of s.towns) if (t.owner === p) for (const i of near(t.i, Math.max(2, radius(t) + 1))) seen[i] = 2;
  for (const u of s.units) if (u.owner === p) for (const i of near(u.i, DATA.units[u.kind].sight)) seen[i] = 2;
  meetAll(s, p, ev);
}
function meetAll(s, p, ev) {
  const seen = s.players[p].seen, met = s.players[p].met;
  const say = q => { if (q === p || met.includes(q)) return; met.push(q); s.players[q].met.push(p); if (ev) ev.push({ type: 'meet', a: p, b: q, p: p === s.you ? q : p, seen: p === s.you || q === s.you }); refreshStance(s); };
  for (const u of s.units) if (seen[u.i] === 2) say(u.owner);
  for (const t of s.towns) if (seen[t.i] === 2) say(t.owner);
}
const vis = (s, i) => s.players[s.you].seen[i] === 2;

// ---------------------------------------------------------------- yields
function tileYield(s, t, i, lv, soon) {
  const q = s.tiles[i], H = t.has, sea = q.elev < lv; let g = q.ground;
  if (!sea && q.elev < 0 && (q.elev < s.sea || (g === 'mud' && (soon || H.includes('pumps'))))) g = q.bed;
  if (sea && g !== 'shallow' && lv === s.sea) return null;
  if (sea) g = 'shallow';
  const d = DATA.ground[g], y = [d.food, d.work, d.salt, d.lore];
  const f = q.find && DATA.finds[q.find].yields; if (f) { y[0] += f.food || 0; y[1] += f.work || 0; y[2] += f.salt || 0; }
  if (sea) { if (H.includes('harbour') && (touches(s, t.i, lv) || t.answer === 'channel')) { y[0]++; y[2]++; } }
  else {
    if ((g === 'meadow' || g === 'silt' || g === 'kelpbed') && H.includes('farm')) y[0]++;
    if ((g === 'wood' || g === 'reef' || g === 'crag') && H.includes('workshop')) y[1]++;
    if ((g === 'dune' || g === 'saltpan') && H.includes('saltworks')) y[2] += 2;
  }
  return y;
}
function townYield(s, t, lv, soon) {
  if (lv === undefined) lv = s.sea;
  const w = [1, 1, 0.75, 1], k = GOODS.indexOf(t.lean), cand = []; if (k >= 0) w[k] *= 2.4;
  for (const i of near(t.i, radius(t))) if (i !== t.i && s.tiles[i].by === t.id) { const y = tileYield(s, t, i, lv, soon); if (y) cand.push({ i, y }); }
  const maxSch = t.lean === 'lore' ? Math.ceil(t.pop / 2) : Math.floor(t.pop / 3), base = t.cap === t.owner ? [3, 3, 2, 3] : [2, 1, 1, 1];   // your own capital leads
  for (const b of t.has) { const e = DATA.buildings[b] || DATA.works[b]; if (e) GOODS.forEach((g, n) => { base[n] += e.yields[g] || 0; }); }
  if (t.has.includes('school')) base[3] += t.pop >> 1;
  if (t.has.includes('tower')) for (const i of near(t.i, radius(t))) if (s.tiles[i].by === t.id && s.tiles[i].ground === 'crag') base[3]++;
  if (t.has.includes('market')) base[2] += 2 * s.players[t.owner].deals.filter(d => d.type === 'trade').length;
  if (t.has.includes('harbour') && (t.answer === 'channel' || touches(s, t.i, lv))) base[2] += 3;
  if (touches(s, t.i, lv) || t.answer === 'channel') { base[0]++; base[2] += 2; }          // a city on the sea fishes and trades
  if (t.answer === 'dig') base[1] += 2;
  if (t.answer === 'channel' && t.has.includes('harbour')) { base[0] += 3; base[2] += 4; }
  const need = t.pop * T.eat + (t.pop < 3 ? 2 : 1); let out, worked;
  for (let pass = 0; pass < 4; pass++) {
    const sc = cand.map(c => ({ c, v: c.y[0] * w[0] + c.y[1] * w[1] + c.y[2] * w[2] + c.y[3] * w[3] - c.i * 1e-6 })).sort((a, b) => b.v - a.v);
    out = base.slice(); worked = []; let sch = 0, k2 = 0;
    for (let n = 0; n < t.pop; n++) {
      const top = sc[k2];
      if (sch < maxSch && (!top || w[3] * 2 > top.v)) { out[3] += 2; sch++; continue; }   // a citizen studies instead
      if (!top) { out[2] += 1; continue; }                                                // spare citizens trade
      worked.push(top.c.i); for (let g = 0; g < 4; g++) out[g] += top.c.y[g]; k2++;
    }
    if (out[0] >= need) break; w[0] *= 1.8;
  }
  const m = t.owner === s.you ? 1 : DATA.levels[s.level].yield;
  return { food: out[0], work: m === 1 ? out[1] : Math.max(1, Math.round(out[1] * m)), salt: m === 1 ? out[2] : Math.round(out[2] * m), lore: m === 1 ? out[3] : Math.max(1, Math.round(out[3] * m)), worked };
}
function yields(s, id) { const t = townOf(s, id); return t ? townYield(s, t) : { food: 0, work: 0, salt: 0, lore: 0, worked: [] }; }
const tradeGold = (s, p) => T.tradeGold + (knows(s, p, 'trade') ? 2 : 0);
function income(s, p) {
  if (!s.players[p]) return { salt: 0, lore: 0 };
  let made = 0, lore = 0, n = 0; for (const t of s.towns) if (t.owner === p) { const y = townYield(s, t); made += y.salt; lore += y.lore; n++; }
  const us = unitsOf(s, p).filter(u => !DATA.units[u.kind].civil).length, trade = s.players[p].deals.filter(d => d.type === 'trade').length * tradeGold(s, p);
  const upkeep = Math.max(0, us - T.freeUnits - n * T.unitsPerTown), m = Math.max(0, n - 1), towns = Math.floor(m * T.townUpkeep + m * m * T.townCrowd);
  return { salt: made + trade - upkeep - towns, lore, parts: { cities: made, trade, units: -upkeep, spread: -towns } };
}
function standing(s) {
  const P = T.power, land = s.players.map(() => 0); for (const t of s.tiles) if (t.owner >= 0 && t.elev >= s.sea) land[t.owner] += t.elev < 0 ? P.newLand : P.land;
  return s.players.map(pl => {
    const parts = { people: 0, land: land[pl.id], crafts: 0, works: 0, homes: 0 };
    for (const t of townsOf(s, pl.id)) { parts.people += t.pop * P.pop; if (t.cap >= 0) parts.homes += P.home; for (const b of t.has) { const w = DATA.works[b]; if (w) parts.works += w.great ? P.great : P.gate; } }
    if (pl.alive) for (const c of pl.craft.done) parts.crafts += DATA.crafts[c].tier * P.tier;
    return { p: pl.id, total: parts.people + parts.land + parts.crafts + parts.works + parts.homes, parts };
  }).sort((a, b) => b.total - a.total || a.p - b.p);
}

// ---------------------------------------------------------------- movement
function occupancy(s) { const a = new Int32Array(N).fill(-1); for (const u of s.units) a[u.i] = u.owner; return a; }
function stepCost(s, u, d, from, to, occ, known) { // 0 means blocked
  const q = s.tiles[to], sea = q.elev < s.sea;
  if (known && !known[to]) return 2;
  if (occ[to] >= 0 && occ[to] !== u.owner) return 0;
  if (u.beached) return q.town !== null || (q.ground === 'crag' && !sea) ? 0 : 1;
  if (sea ? !d.sea : !d.land) return 0;
  if (q.town !== null && townOf(s, q.town).owner !== u.owner) return 0;
  if (!sea && q.owner >= 0 && q.owner !== u.owner && !d.scout && s.tiles[from].owner !== q.owner && !atWar(s, u.owner, q.owner) && !deal(s, u.owner, q.owner, 'open')) return 0;
  if (sea) return 1;
  if (q.ground === 'crag') return knows(s, u.owner, 'roads') ? 2 : 0;
  if (q.ground === 'mud') return u.kind === 'strider' || u.kind === 'barge' || knows(s, u.owner, 'drainage') ? 1 : 2;
  return DATA.ground[q.ground].move;
}
function maxMoves(s, u) { const d = DATA.units[u.kind]; if (u.beached) return 1; const c = d.land && !d.sea && workOwner(s, 'causeway'); return d.moves + (c && c.owner === u.owner ? 1 : 0); }
/** Tiles this unit can stop on this turn, with moves left on arrival. A rested unit can always take one step. */
function reachOf(s, u, occ) {
  const d = DATA.units[u.kind], out = {}; if (u.moves <= 0) return out;
  occ = occ || occupancy(s); const seen = s.players[u.owner].seen, left = new Map([[u.i, u.moves]]), full = u.moves >= maxMoves(s, u), q = [u.i];
  for (let k = 0; k < q.length; k++) {
    const i = q[k], l = left.get(i); if (l <= 0) continue;
    for (const j of NB[i]) {
      if (!seen[j]) continue;
      const c = stepCost(s, u, d, i, j, occ); if (!c) continue;
      let r = l - c; if (r < 0) { if (i === u.i && full) r = 0; else continue; }
      if (r > (left.has(j) ? left.get(j) : -1)) { left.set(j, r); q.push(j); }
    }
  }
  left.forEach((l, i) => { if (i !== u.i && occ[i] < 0) out[i] = l; });
  return out;
}
function reach(s, id) { const u = unitOf(s, id); return u ? reachOf(s, u) : {}; }
/** Whole-board travel cost for a unit; `prev` rebuilds paths. */
function spread(s, u, occ) {
  occ = occ || occupancy(s); const d = DATA.units[u.kind], known = s.players[u.owner].seen;
  const cost = new Float64Array(N).fill(1e9), prev = new Int32Array(N).fill(-1), bk = [[u.i]]; cost[u.i] = 0;
  for (let c = 0; c < bk.length; c++) if (bk[c]) for (const i of bk[c]) {
    if (cost[i] !== c) continue;
    for (const j of NB[i]) { const k = stepCost(s, u, d, i, j, occ, known); if (!k) continue; const n = c + k; if (n < cost[j]) { cost[j] = n; prev[j] = i; (bk[n] || (bk[n] = [])).push(j); } }
  }
  return { cost, prev };
}
function trail(sp, from, to) { if (!(sp.cost[to] < 1e9)) return []; const p = [to]; let i = to; while (i !== from) { i = sp.prev[i]; if (i < 0) return []; p.push(i); } return p.reverse(); }
/** Path including both ends, or [] when there is none. */
function path(s, id, to) { const u = unitOf(s, id); if (!u || !idx(to) || to === u.i) return []; return trail(spread(s, u), u.i, to); }

function moveAlong(s, u, route, ev) { // walks as far as moves allow; returns the tiles walked
  const d = DATA.units[u.kind], occ = occupancy(s), done = [u.i], fresh = u.moves >= maxMoves(s, u), seen = s.players[u.owner].seen; let left = u.moves, stop = 0, leftAt = left;
  for (let k = 1; k < route.length; k++) {
    const j = route[k], c = stepCost(s, u, d, route[k - 1], j, occ);
    if (!c || left <= 0 || (left < c && !(fresh && k === 1))) break;
    left = Math.max(0, left - c); done.push(j);
    if (occ[j] < 0) { stop = k; leftAt = left; }
    let hot = false; for (const n of near(j, d.sight)) { if (seen[n] !== 2) seen[n] = 2; if (occ[n] >= 0 && atWar(s, u.owner, occ[n]) && dist(n, j) <= 2) hot = true; }
    if (hot && u.order !== null && occ[j] < 0) { u.order = null; break; }                 // stop a long march when enemies are close
  }
  if (!stop) return [];
  const walked = done.slice(0, stop + 1); u.i = walked[stop]; u.moves = leftAt; u.asleep = false;
  if (u.beached && s.tiles[u.i].elev < s.sea) { u.beached = false; u.moves = 0; }
  ev.push({ type: 'move', unit: u.id, kind: u.kind, owner: u.owner, path: walked, seen: u.owner === s.you || walked.some(i => vis(s, i)) });
  loot(s, u, ev); look(s, u.owner, ev);
  for (const pl of s.players) if (pl.id !== u.owner && pl.alive && !pl.met.includes(u.owner) && pl.seen[u.i] === 2) meetAll(s, pl.id, ev);
  return walked;
}
function loot(s, u, ev) {
  const q = s.tiles[u.i], f = q.find && DATA.finds[q.find]; if (!f || !f.once || q.elev < s.sea) return;
  const pl = s.players[u.owner], n = f.once === 'salt' ? 25 + s.turn : 14 + Math.round(s.turn * 0.7), who = DATA.units[u.kind].name; q.find = null;
  if (f.once === 'salt') pl.salt += n; else pl.craft.stock += n;
  ev.push({ type: 'find', i: u.i, find: f.id, owner: u.owner, reward: { [f.once]: n }, seen: u.owner === s.you, text: f.once === 'salt' ? `${who} recovered ${n} gold from a shipwreck.` : `${who} found ${n} knowledge in a sunken ruin.` });
}

// ---------------------------------------------------------------- combat
function hits(s, u, d, i) { // a city already at 0 health can only be entered by a melee land unit
  const q = s.tiles[i]; if (q.town !== null && d.range > 1 && townOf(s, q.town).hp <= 0) return false;
  return !(q.town !== null && d.sea && d.range === 1);
}
function targetsOf(s, u) {
  const d = DATA.units[u.kind], pl = s.players[u.owner], o = []; if (u.acted || !d.att || u.beached || !pl.war.length) return o;
  for (const x of s.units) if (pl.war.includes(x.owner) && dist(x.i, u.i) <= d.range && pl.seen[x.i] === 2 && hits(s, u, d, x.i)) o.push(x.i);
  for (const t of s.towns) if (pl.war.includes(t.owner) && !o.includes(t.i) && dist(t.i, u.i) <= d.range && pl.seen[t.i] === 2 && hits(s, u, d, t.i)) o.push(t.i);
  return o;
}
function targets(s, id) { const u = unitOf(s, id); return u ? targetsOf(s, u) : []; }
function townDef(s, t) { const g = unitAt(s, t.i); return 3 + Math.min(12, t.pop) * 0.15 + (t.has.includes('walls') ? 2 : 0) + (g ? DATA.units[g.kind].def * 0.4 * vigour(g) : 0); }
const vigour = u => 0.55 + 0.045 * u.hp;
function fight(s, u, i, from) {
  const d = DATA.units[u.kind], q = s.tiles[i], town = q.town !== null ? townOf(s, q.town) : null, x = unitAt(s, i), notes = [], at = from === undefined ? u.i : from;
  let a = d.att * vigour(u), def, hp;
  if (u.vet) { a *= 1.2; notes.push('Trained troops: +20% attack'); }
  if (u.hp < 10) notes.push(`Wounded: ${Math.round((1 - vigour(u)) * 100)}% weaker`);
  if (town) {
    def = townDef(s, town); hp = town.hp; if (d.siege) { a *= d.siege; notes.push('Siege Engine: much stronger against cities'); }
    if (town.has.includes('walls')) notes.push('City Walls: much stronger defence'); if (x) notes.push('A unit guards the city');
  } else {
    const e = DATA.units[x.kind]; hp = x.hp; def = Math.max(1, e.def) * vigour(x); if (x.vet) def *= 1.2;
    const g = q.elev < s.sea ? 0 : DATA.ground[q.ground].def; if (g) { def *= 1 + g; notes.push(`${DATA.ground[q.ground].name}: ${g > 0 ? '+' : ''}${Math.round(g * 100)}% defence`); }
    if (x.asleep) { def *= 1.2; notes.push('Dug in: +20% defence'); }
    if (x.beached) { def *= 0.5; notes.push('Stranded ship: half defence'); }
  }
  let fl = 0; for (const j of NB[i]) if (j !== at) { const f = unitAt(s, j); if (f && f.owner === u.owner && f.id !== u.id && DATA.units[f.kind].att) fl++; }
  fl = Math.min(3, fl); if (fl) { a *= 1 + fl * 0.15; notes.push(`Surrounded: +${fl * 15}% attack`); }
  const melee = d.range === 1; let dl = clamp(Math.round(4.5 * a / def), 1, 20), tk = 0; const kills = town ? hp - dl <= 0 && melee : hp - dl <= 0; dl = Math.min(dl, Math.max(hp, 0));
  if (melee) { const back = town ? def * 0.8 : DATA.units[x.kind].att ? def : 0; tk = back ? clamp(Math.round(3.8 * back / a), 1, 10) : 0; if (kills) tk = Math.floor(tk / 2); if (town && hp <= 0) tk = 0; }
  else notes.push('Out of reach: no damage taken');
  const dies = tk >= u.hp && !kills; if (kills) tk = Math.min(tk, u.hp - 1);
  if (town && kills) notes.push('This attack takes the city');
  else if (town && !melee && hp - dl <= 0) notes.push('A land unit can then take the city');
  return { deal: dl, take: tk, dies, kills, notes, town: town ? town.id : null };
}
function preview(s, id, i) { const u = unitOf(s, id); if (!u || !idx(i) || (s.tiles[i].town === null && !unitAt(s, i))) return { deal: 0, take: 0, dies: false, kills: false, notes: [] }; return fight(s, u, i); }
function kill(s, u) { const k = s.units.indexOf(u); if (k >= 0) s.units.splice(k, 1); }
function strike(s, u, i, ev) {
  const r = fight(s, u, i), town = r.town !== null ? townOf(s, r.town) : null, x = unitAt(s, i), foe = town ? town.owner : x.owner, from = u.i;
  u.acted = true; u.moves = 0; u.asleep = false; u.order = null;
  ev.push({ type: 'attack', unit: u.id, kind: u.kind, owner: u.owner, foe, target: x ? x.id : null, town: town ? town.id : null, at: i, from, deal: r.deal, take: r.take, killed: r.kills, died: r.dies, seen: u.owner === s.you || foe === s.you || vis(s, i) || vis(s, from) });
  if (r.dies) kill(s, u); else u.hp -= r.take;
  if (town) { town.hp = Math.max(0, town.hp - r.deal); town.hit = s.turn; if (r.kills) { if (x) kill(s, x); capture(s, town, u, ev); } }
  else if (r.kills) kill(s, x); else x.hp -= r.deal;
  if (x) x.asleep = false;
  checkAlive(s, ev); look(s, u.owner, ev); look(s, foe, ev);
}
function capture(s, t, u, ev) {
  const old = t.owner, p = u.owner; t.owner = p; t.pop = Math.max(1, t.pop - 1); t.food = 0; t.need = growNeed(t.pop); t.build = null; t.spare = 0; t.hp = 8; t.stranded = false;
  const lose = t.has.filter(b => DATA.buildings[b]); if (lose.length) t.has.splice(t.has.indexOf(lose[ri(s, lose.length)]), 1);
  for (const q of s.tiles) if (q.by === t.id) q.owner = p;
  t.harbour = harbourState(s, t); u.i = t.i;
  mood(s, old, p, -25); if (t.cap >= 0) for (const o of s.players) if (o.id !== p) mood(s, o.id, p, -12);
  ev.push({ type: 'capture', town: t.id, name: t.name, i: t.i, by: p, from: old, seen: p === s.you || old === s.you || vis(s, t.i) || t.cap >= 0 });
  if (s.towns.filter(q => q.cap >= 0 && q.owner === p).length >= 3) finish(s, p, 'capitals', ev);
}
function finish(s, p, how, ev) { if (s.over) return; s.over = { winner: p, how }; ev.push({ type: 'over', winner: p, how, seen: true }); }
function checkAlive(s, ev) {
  for (const pl of s.players) {
    if (!pl.alive || s.towns.some(t => t.owner === pl.id) || s.units.some(u => u.owner === pl.id && u.kind === 'barge')) continue;
    pl.alive = false; s.units = s.units.filter(u => u.owner !== pl.id);
    for (const o of s.players) { o.war = o.war.filter(q => q !== pl.id); o.deals = o.deals.filter(d => d.with !== pl.id); }
    pl.war = []; pl.deals = []; s.offers = s.offers.filter(o => o.from !== pl.id);
    ev.push({ type: 'note', text: `${pl.name} has fallen.`, p: pl.id, seen: true });
  }
  if (s.over) return;
  const live = s.players.filter(q => q.alive);
  if (!s.players[s.you].alive) finish(s, live.length ? standing(s).find(q => s.players[q.p].alive).p : 0, 'fall', ev);
  else if (live.length === 1) finish(s, live[0].id, 'capitals', ev);
}

// ---------------------------------------------------------------- cities
const growNeed = pop => Math.round(T.growBase + pop * T.growPer + pop * pop * T.growCurve);
function siteCheck(s, p, i) {
  if (!idx(i)) return 'Choose a tile on the map.'; const q = s.tiles[i];
  if (q.elev < s.sea) return 'Cities must be founded on land.';
  if (q.ground === 'crag') return 'Mountains are too steep for a city.';
  if (q.owner >= 0 && q.owner !== p) return 'This land belongs to another Power.';
  if (s.towns.some(t => dist(t.i, i) < DATA.minGap)) return `Cities must be at least ${DATA.minGap} tiles apart.`;
  return '';
}
function siteYield(s, p, i, lv, self) { // self: a city weighing its own ground counts the land it already holds
  const seen = s.players[p].seen, r = { food: 0, work: 0, salt: 0, lore: 0, coast: touches(s, i, lv) }, l = [];
  for (const j of near(i, 2)) {
    const q = s.tiles[j]; if (j === i || !seen[j] || (q.owner >= 0 && (q.owner !== p || (q.by !== null && q.by !== self)))) continue;
    const sea = q.elev < lv; if (sea && !(q.elev === lv - 1 || NB[j].some(k => s.tiles[k].elev >= lv))) continue;
    const g = DATA.ground[sea ? 'shallow' : q.elev < 0 && (q.elev < s.sea || q.ground === 'mud') ? q.bed : q.ground], f = (q.find && DATA.finds[q.find].yields) || {};
    const y = [g.food + (f.food || 0), g.work + (f.work || 0), g.salt + (f.salt || 0), g.lore], v = y[0] * 1.1 + y[1] + y[2] * 0.7 + y[3];
    l.push([v * (dist(i, j) === 1 ? 1.2 : 0.9), y]);
  }
  l.sort((a, b) => b[0] - a[0]); let v = 0; r.newLand = lv < s.sea ? near(i, T.bareClaim).filter(j => seen[j] && s.tiles[j].elev === lv && s.tiles[j].owner < 0).length : 0; for (const e of l.slice(0, 8)) { v += e[0]; r.food += e[1][0]; r.work += e[1][1]; r.salt += e[1][2]; r.lore += e[1][3]; }
  v += r.newLand * T.newLandSite; if (r.coast) v += T.coastSite; if (r.food < 8) v -= (8 - r.food) * 1.5; r.score = Math.round(v * 10) / 10; return r;
}
function siteScore(s, p, i) {
  if (!s.players[p] || !idx(i)) return { score: 0, ok: false, why: 'Choose a tile on the map.', now: {}, afterEbb: {} };
  const why = siteCheck(s, p, i), self = s.tiles[i].town, now = siteYield(s, p, i, s.sea, self), left = nextEbb(s), afterEbb = left ? siteYield(s, p, i, s.sea - 1, self) : now, k = !left ? 0 : left <= 5 ? 0.75 : 0.5;
  return { score: Math.round((now.score * (1 - k) + afterEbb.score * k) * 10) / 10, ok: !why, why, now, afterEbb };
}
function openName(s, p) { const l = DATA.peoples[s.players[p].people].cities, n = l.find(q => !s.names.includes(q)) || `${l[s.names.length % l.length]} ${s.nextId}`; s.names.push(n); return n; }
function foundTown(s, p, i, ev) {
  const pl = s.players[p], first = pl.home === null, pop = first ? 2 : 1;
  const t = { id: s.nextId++, owner: p, name: openName(s, p), i, pop, food: 0, need: growNeed(pop), lean: 'balanced', build: null, has: [], hp: T.townHp, harbour: 'none', answer: null, cap: first ? p : -1, stranded: false, hit: 0, spare: 0 };
  s.towns.push(t); if (first) pl.home = t.id; s.tiles[i].town = t.id; claim(s, t);
  ev.push({ type: 'found', town: t.id, name: t.name, i, owner: p, seen: p === s.you || vis(s, i) }); return t;
}
const maxHp = t => T.townHp + (t.has.includes('walls') ? 10 : 0);
const TABLE = { unit: 'units', building: 'buildings', work: 'works' };
function costOf(s, t, kind, id) { // each city you hold makes the next Settlers dearer
  const d = DATA[TABLE[kind]][id]; if (id === 'barge') return d.cost + T.settlerStep * (townsOf(s, t.owner).length - 1);
  return kind === 'unit' && t.has.includes('drill') && d.land && !d.sea ? Math.round(d.cost * 0.8) : d.cost; }
function cant(s, t, kind, id) { // why this city cannot make it, or ''
  const p = t.owner;
  if (kind === 'unit') {
    if (!has(DATA.units, id)) return 'There is no such unit.'; const d = DATA.units[id];
    if (!knows(s, p, d.needs)) return `Needs ${DATA.crafts[d.needs].name}.`;
    if (id === 'barge' && t.pop < 2) return 'The city needs 2 citizens to send Settlers.';
    if (d.sea && !d.land && launch(s, t) < 0) return 'The city needs open sea nearby.';
    return '';
  }
  if (kind === 'building') {
    if (!has(DATA.buildings, id)) return 'There is no such building.'; const d = DATA.buildings[id];
    if (t.has.includes(id)) return 'Already built here.';
    if (!knows(s, p, d.needs)) return `Needs ${DATA.crafts[d.needs].name}.`;
    return id === 'harbour' && !touches(s, t.i, s.sea) ? 'The city must touch the sea.' : '';
  }
  if (kind === 'work') {
    if (!has(DATA.works, id)) return 'There is no such project.'; const d = DATA.works[id]; if (d.repeat) return '';
    if (!knows(s, p, d.needs)) return `Needs ${DATA.crafts[d.needs].name}.`;
    if (d.great) {
      const o = workOwner(s, id); if (o) return `Already completed by ${s.players[o.owner].name}.`;
      if (s.towns.some(q => q.owner === p && q.id !== t.id && q.build && q.build.id === id)) return 'Another of your cities is already building this.';
      if (id === 'archive' && !near(t.i, radius(t)).some(i => s.tiles[i].by === t.id && s.tiles[i].elev < 0 && s.tiles[i].elev >= s.sea)) return 'The city needs bared seabed in its land.';
      return '';
    }
    if (t.has.includes(id)) return 'This stage is complete.';
    if (d.gate > 1) return t.has.includes('gate' + (d.gate - 1)) ? '' : 'Finish the earlier stage in this city first.';
    if (s.towns.some(q => q.owner === p && q.id !== t.id && (q.has.includes('gate1') || (q.build && q.build.id === 'gate1')))) return 'You have already begun a Sea Gate in another city.';
    return near(t.i, 3).some(i => s.tiles[i].elev < s.sea) ? '' : 'The Sea Gate must begin in a city within 3 tiles of the sea.';
  }
  return 'Choose something to build.';
}
function options(s, id) {
  const t = townOf(s, id); if (!t) return []; const w = Math.max(1, townYield(s, t).work), out = [];
  const add = (kind, k) => { const why = cant(s, t, kind, k), cost = costOf(s, t, kind, k), same = t.build && t.build.kind === kind && t.build.id === k, have = same ? t.build.have : t.spare + (t.build ? t.build.have : 0); out.push({ kind, id: k, ok: !why, why, turns: Math.max(1, Math.ceil((cost - have) / w)), cost }); };
  for (const k in DATA.units) add('unit', k);
  for (const k in DATA.buildings) if (!t.has.includes(k)) add('building', k);
  for (const k in DATA.works) if (!t.has.includes(k)) add('work', k);
  return out;
}
const buyCost = b => T.buyBase + Math.ceil((b.need - b.have) * T.buyRate);
function launch(s, t) { // a free sea tile beside the city, or near it by canal
  const occ = occupancy(s); let b = -1;
  for (const i of near(t.i, t.answer === 'channel' ? 4 : 1)) if (s.tiles[i].elev < s.sea && occ[i] < 0 && (b < 0 || dist(i, t.i) < dist(b, t.i))) b = i;
  return b;
}
function addUnit(s, owner, kind, i, vet) { const u = { id: s.nextId++, owner, kind, i, hp: 10, moves: 0, acted: false, beached: false, asleep: false, order: null, vet: !!vet }; s.units.push(u); u.moves = maxMoves(s, u); return u; }
function spawn(s, t, kind) {
  const d = DATA.units[kind]; let at = -1;
  if (d.land) {
    const occ = occupancy(s); if (occ[t.i] < 0) at = t.i;
    else for (const j of near(t.i, 2)) { const q = s.tiles[j]; if (occ[j] < 0 && q.elev >= s.sea && q.ground !== 'crag' && q.town === null && (q.owner < 0 || q.owner === t.owner) && (at < 0 || dist(j, t.i) < dist(at, t.i))) at = j; }
  } else at = launch(s, t);
  if (at < 0) return false;
  addUnit(s, t.owner, kind, at, d.land && !d.sea && t.has.includes('drill')); return true;
}

/** Where a stranded city may move to, best first. */
function coastSites(s, id) {
  const t = townOf(s, id); if (!t) return [];
  return near(t.i, 3).filter(i => { const q = s.tiles[i]; return !(i === t.i || q.elev < s.sea || q.ground === 'crag' || (q.owner >= 0 && q.owner !== t.owner) || !touches(s, i, s.sea) || s.towns.some(k => k.id !== t.id && dist(k.i, i) < 2) || s.units.some(u => u.i === i && u.owner !== t.owner)); })
    .map(i => [siteYield(s, t.owner, i, s.sea, t.id).score, i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map(e => e[1]);
}
function answers(s, id) {
  const t = townOf(s, id); if (!t) return []; const can = t.stranded && !t.answer, cost = DATA.answers.channel.cost;
  return ['follow', 'dig', 'channel'].map(k => {
    let why = can ? '' : 'This city is not stranded.'; const o = { id: k };
    if (k === 'follow') { o.sites = can ? coastSites(s, id) : []; if (can && !o.sites.length) why = 'There is no new shore within 3 tiles.'; o.gain = o.sites.length ? Math.round(siteYield(s, t.owner, o.sites[0], s.sea, id).score - siteYield(s, t.owner, t.i, s.sea, id).score) : 0; }
    if (k === 'channel' && can) why = !t.has.includes('harbour') ? 'Only a city with a Harbour can use a canal.' : s.players[t.owner].salt < cost ? `A canal costs ${cost} gold.` : '';
    o.ok = !why; o.why = why; return o;
  });
}
function doAnswer(s, t, choice, to, ev) {
  if (choice === 'channel') s.players[t.owner].salt -= DATA.answers.channel.cost;
  if (choice === 'dig') { t.pop = Math.max(1, t.pop - 1); t.need = growNeed(t.pop); t.food = Math.min(t.food, t.need - 1); t.has = t.has.filter(b => b !== 'harbour'); }
  if (choice === 'follow') {
    const old = t.i;                                                        // the old land stays with the city
    s.tiles[old].town = null; t.i = to; s.tiles[to].town = t.id; t.pop = Math.max(1, t.pop - 1); t.need = growNeed(t.pop); t.food = Math.min(t.food, t.need - 1);
    const lose = t.has.filter(b => DATA.buildings[b] && b !== 'harbour').sort((a, b) => DATA.buildings[a].cost - DATA.buildings[b].cost); if (lose.length) t.has.splice(t.has.indexOf(lose[0]), 1);
    t.hp = Math.min(t.hp, maxHp(t)); claim(s, t); for (const j of near(to, 2)) { const q = s.tiles[j]; if (q.ground === 'mud') q.ground = q.bed; } s.tiles[to].by = t.id; for (const o of townsOf(s, t.owner)) claim(s, o);
    ev.push({ type: 'moved', town: t.id, name: t.name, from: old, i: to, seen: t.owner === s.you || vis(s, to) });
  }
  t.answer = choice; t.stranded = false; t.harbour = harbourState(s, t); look(s, t.owner, ev);
}

// ---------------------------------------------------------------- research
const canStudy = (s, p, id) => !knows(s, p, id) && DATA.crafts[id].needs.every(c => knows(s, p, c));
function studies(s, p) {
  const l = Math.max(1, income(s, p).lore), st = s.players[p].craft.stock;
  return Object.keys(DATA.crafts).filter(id => !knows(s, p, id)).map(id => { const ok = canStudy(s, p, id); return { id, ok, why: ok ? '' : 'Needs ' + DATA.crafts[id].needs.filter(c => !knows(s, p, c)).map(c => DATA.crafts[c].name).join(' and ') + '.', turns: Math.max(1, Math.ceil((DATA.crafts[id].cost - st) / l)) }; });
}

// ---------------------------------------------------------------- diplomacy
function mood(s, a, b, n) { const m = s.players[a].mood; m[b] = clamp(m[b] + n, -80, 60); }
/** Why Power a feels as it does about Power b: [{n, text}], which add up to the stance. */
function reasons(s, a, b) {
  const A = s.players[a], B = s.players[b], o = []; if (!A || !B || a === b) return o;
  const mind = DATA.peoples[A.people].mind, add = (n, text) => { n = Math.round(n); if (n) o.push({ n, text }); };
  add((mind.trade - mind.war) * 12, mind.trade > mind.war ? 'They prefer peace' : 'They prefer war');
  if (atWar(s, a, b)) add(-40, 'You are at war');
  for (const d of A.deals) if (d.with === b) add(d.type === 'trade' ? 18 : d.type === 'open' ? 8 : 5, d.type === 'trade' ? 'You trade together' : d.type === 'open' ? 'Borders are open' : 'A truce holds');
  let c = 0; for (const t of s.towns) if (t.owner === a) for (const q of s.towns) if (q.owner === b && dist(t.i, q.i) <= 5) c++;
  add(-Math.min(24, c * 6), 'Your cities crowd theirs');
  const g = s.towns.find(t => t.owner === b && t.has.includes('gate1')); if (g) add(g.has.includes('gate2') ? -45 : -25, 'You are building the Sea Gate');
  if (s.lead === b) add(-12, 'You have the most Power');
  add(A.mood[b], A.mood[b] > 0 ? 'Past kindness' : 'Past offences'); return o;
}
function refreshStance(s) { for (const a of s.players) for (const b of s.players) a.stance[b.id] = a.id === b.id ? 0 : clamp(reasons(s, a.id, b.id).reduce((x, r) => x + r.n, 0), -100, 100); }
function startWar(s, a, b, ev) {
  const A = s.players[a], B = s.players[b]; A.war.push(b); B.war.push(a); A.deals = A.deals.filter(d => d.with !== b); B.deals = B.deals.filter(d => d.with !== a); A.warAt[b] = B.warAt[a] = s.turn;
  if (a === s.you || b === s.you) s.offers = s.offers.filter(o => o.from !== a && o.from !== b);
  mood(s, b, a, -20); for (const o of s.players) if (o.id !== a && o.id !== b) mood(s, o.id, a, -5);
  for (const u of s.units) if (u.owner === a || u.owner === b) u.order = null;
  refreshStance(s); const met = s.players[s.you].met; ev.push({ type: 'war', a, b, seen: a === s.you || b === s.you || (met.includes(a) && met.includes(b)) });
}
function sign(s, a, b, type, ev) {
  const A = s.players[a], B = s.players[b];
  if (type === 'gift') { A.salt -= DATA.offers.gift.cost; B.salt += DATA.offers.gift.cost; mood(s, b, a, 12); }
  else {
    if (type === 'truce') { A.war = A.war.filter(q => q !== b); B.war = B.war.filter(q => q !== a); } else { mood(s, a, b, 3); mood(s, b, a, 3); }
    const until = s.turn + DATA.offers[type].turns; for (const [x, y] of [[A, b], [B, a]]) { x.deals = x.deals.filter(d => !(d.with === y && d.type === type)); x.deals.push({ with: y, type, until }); }
  }
  refreshStance(s); ev.push({ type: 'deal', a, b, deal: type, seen: a === s.you || b === s.you });
}
function offerBar(s, a, b, type) { // reason an offer cannot even be made, or ''
  if (!has(DATA.offers, type)) return 'Choose a kind of offer.';
  if (!Number.isInteger(b) || !s.players[b] || b === a) return 'Choose another Power.'; const B = s.players[b], A = s.players[a];
  if (!B.alive) return `${B.name} has fallen.`; if (!A.met.includes(b)) return 'You have not met them yet.'; const w = atWar(s, a, b), tr = deal(s, a, b, 'truce');
  if (type === 'truce') return w ? '' : 'You are not at war.';
  if (type === 'war') return w ? 'You are already at war.' : tr ? `The truce holds until turn ${tr.until}.` : '';
  if (w) return 'You are at war. Agree a truce first.';
  if (type === 'gift') return A.salt < DATA.offers.gift.cost ? `You need ${DATA.offers.gift.cost} gold.` : '';
  return deal(s, a, b, type) ? 'You already have this deal.' : '';
}
function might(s, p) { let m = 0; for (const u of s.units) if (u.owner === p) { const d = DATA.units[u.kind]; if (!d.civil && !d.scout) m += (d.att + d.def) * u.hp / 10 * (d.siege ? 1.5 : 1); } return m; }
function aiAccepts(s, b, a, type) { // does Power b accept this from a
  const st = s.players[b].stance[a], mind = DATA.peoples[s.players[b].people].mind;
  if (type === 'gift') return true; if (type === 'trade') return st + mind.trade * 18 > 0; if (type === 'open') return st > 12;
  if (type === 'truce') return might(s, b) < might(s, a) * (1.35 - mind.war * 0.5) + 2 || s.turn - s.players[b].warAt[a] > 8 + mind.war * 10;
  return false;
}

// ---------------------------------------------------------------- actions
const no = why => ({ ok: false, why, events: [] });
const SEES = (s, p, i) => s.players[p].seen[i] === 2;
/** Every check comes before every change, so a refused action leaves the state untouched. Returns why not, or ''. */
function perform(s, p, a, ev) {
  const mineU = () => { const u = unitOf(s, a.unit); return u && u.owner === p ? u : null; }, mineT = () => { const t = townOf(s, a.town); return t && t.owner === p ? t : null; };
  const NU = 'That unit is not yours to command.', NT = 'That city is not yours.', pl = s.players[p]; let u, t, why;
  switch (a.type) {
    case 'move': {
      if (!(u = mineU())) return NU; if (!idx(a.to)) return 'Choose a tile on the map.'; if (a.to === u.i) return 'The unit is already there.';
      if (u.acted) return 'This unit has finished for the turn.';
      const occ = occupancy(s); if (occ[a.to] === p) return 'One of your units is already there.'; if (occ[a.to] >= 0 && SEES(s, p, a.to)) return 'Another Power\'s unit is there.';
      const r = trail(spread(s, u, occ), u.i, a.to); if (!r.length) return u.beached ? 'A stranded ship can only be dragged over open ground.' : noWay(s, u, a.to);
      const keep = [u.order, u.asleep]; u.order = a.to;
      if (u.moves > 0) { const w = moveAlong(s, u, r, ev); if (!w.length && u.moves >= maxMoves(s, u)) { [u.order, u.asleep] = keep; return 'The way is blocked right now.'; } }
      if (u.i === a.to) u.order = null; u.asleep = false; return '';
    }
    case 'attack': {
      if (!(u = mineU())) return NU; const d = DATA.units[u.kind]; if (!idx(a.to)) return 'Choose a target.'; if (!d.att) return `${d.name} cannot attack.`;
      if (u.acted) return 'This unit has already attacked this turn.'; if (u.beached) return 'A stranded ship cannot attack.';
      const q = s.tiles[a.to], x = unitAt(s, a.to), tw = q.town !== null ? townOf(s, q.town) : null, foe = tw ? tw.owner : x && SEES(s, p, a.to) ? x.owner : -1;
      if (foe < 0) return 'There is nothing to attack there.'; if (foe === p) return 'You cannot attack your own side.'; if (!atWar(s, p, foe)) return `You are at peace with ${s.players[foe].name}. Declare war first.`;
      if (dist(u.i, a.to) > d.range) return 'That target is out of range.'; if (!SEES(s, p, a.to)) return 'You cannot see that target.';
      if (!hits(s, u, d, a.to)) return tw && tw.hp <= 0 ? 'The city is open. Send a land unit to take it.' : 'This unit cannot attack a city.';
      strike(s, u, a.to, ev); return '';
    }
    case 'found': if (!(u = mineU())) return NU; if (u.kind !== 'barge') return 'Only Settlers can found a city.'; if ((why = siteCheck(s, p, u.i))) return why; kill(s, u); foundTown(s, p, u.i, ev); look(s, p, ev); return '';
    case 'sleep': if (!(u = mineU())) return NU; u.asleep = true; u.order = null; return '';
    case 'wake': if (!(u = mineU())) return NU; u.asleep = false; u.order = null; return '';
    case 'salvage': {
      if (!(u = mineU())) return NU; if (!u.beached && s.tiles[u.i].owner !== p) return 'Units can only be disbanded inside your own land.';
      if (u.kind === 'barge' && !s.towns.some(q => q.owner === p) && unitsOf(s, p).filter(q => q.kind === 'barge').length < 2) return 'You need these Settlers.';
      const g = Math.round(DATA.units[u.kind].cost * (u.beached ? 0.6 : 0.3)); pl.salt += g; ev.push({ type: 'salvage', unit: u.id, i: u.i, salt: g, owner: p, seen: p === s.you }); kill(s, u); look(s, p, ev); return '';
    }
    case 'build': {
      if (!(t = mineT())) return NT; if ((why = cant(s, t, a.kind, a.id))) return why; if (t.build && t.build.kind === a.kind && t.build.id === a.id) return '';
      const have = t.spare + (t.build ? t.build.have : 0), need = costOf(s, t, a.kind, a.id); t.build = { kind: a.kind, id: a.id, have: Math.min(have, need), need }; t.spare = have - t.build.have; return '';
    }
    case 'buy': {
      if (!(t = mineT())) return NT; const b = t.build; if (!b) return 'Choose something to build first.'; if (b.kind === 'work') return 'Great works and projects cannot be bought.';
      if (b.have >= b.need) return 'This will be finished next turn.'; const c = buyCost(b); if (pl.salt < c) return `You need ${c} gold and have ${pl.salt}.`; pl.salt -= c; b.have = b.need; b.bought = true; return '';
    }
    case 'lean': if (!(t = mineT())) return NT; if (!LEANS.includes(a.lean)) return 'Choose what the city should focus on.'; t.lean = a.lean; return '';
    case 'study': if (!has(DATA.crafts, a.id)) return 'Choose something to research.'; if (knows(s, p, a.id)) return 'You already know this.'; if (!canStudy(s, p, a.id)) return studies(s, p).find(q => q.id === a.id).why; pl.craft.study = a.id; return '';
    case 'answer': {
      if (!(t = mineT())) return NT; const o = answers(s, t.id).find(q => q.id === a.choice); if (!o) return 'Choose how the city should respond.'; if (!o.ok) return o.why;
      let to = a.to; if (a.choice === 'follow') { if (to === undefined || to === null) to = o.sites[0]; if (!o.sites.includes(to)) return 'The city can only move to open coast within 3 tiles.'; }
      doAnswer(s, t, a.choice, to, ev); return '';
    }
    case 'offer': { // the kind of offer travels as `kind`, because `type` already names the action
      const k = a.kind; if ((why = offerBar(s, p, a.to, k))) return why;
      if (k === 'war') { startWar(s, p, a.to, ev); return ''; } if (k === 'gift') { sign(s, p, a.to, k, ev); return ''; }
      if (a.to === s.you) { if (!s.offers.some(o => o.from === p)) { const o = { id: s.nextId++, from: p, type: k, until: s.turn + 3 }; s.offers.push(o); ev.push({ type: 'offer', offer: o, seen: true }); } return ''; }
      const them = s.players[a.to]; if (pl.asked[a.to] === s.turn) return `${them.name} will hear another offer next turn.`; pl.asked[a.to] = s.turn;
      if (aiAccepts(s, a.to, p, k)) sign(s, p, a.to, k, ev); else ev.push({ type: 'note', text: `${them.name} turned down your offer.`, p: a.to, refused: k, seen: p === s.you }); return '';
    }
    case 'reply': {
      const o = p === s.you && s.offers.find(q => q.id === a.offerId); if (!o) return 'That offer is no longer open.'; s.offers = s.offers.filter(q => q !== o);
      if (a.yes === true && !offerBar(s, o.from, p, o.type)) sign(s, o.from, p, o.type, ev); else { mood(s, o.from, p, -2); refreshStance(s); } return '';
    }
    default: return 'Choose an action.';
  }
}
function noWay(s, u, to) {
  const q = s.tiles[to], d = DATA.units[u.kind], sea = q.elev < s.sea; if (sea && !d.sea) return `${d.name} cannot cross water.`; if (!sea && !d.land) return `${d.name} cannot leave the sea.`;
  if (q.ground === 'crag' && !sea && !knows(s, u.owner, 'roads')) return 'Mountains block the way until you research Mountain Roads.';
  if (q.owner >= 0 && q.owner !== u.owner && !atWar(s, u.owner, q.owner)) return `${s.players[q.owner].name} has closed its borders. Agree open borders or declare war.`; return 'There is no way there right now.';
}
function act(s, a) {
  if (!s || !s.players) return no('There is no game in progress.'); if (s.over) return no('The game is over.'); if (!a || typeof a !== 'object') return no('Choose an action.');
  if (a.type === 'endTurn') return { ok: true, why: '', events: endTurn(s) };
  const ev = [], why = perform(s, s.you, a, ev); if (!why) note(s, ev); return { ok: !why, why, events: why ? [] : ev };
}

// ---------------------------------------------------------------- what needs the player next
function todo(s) {
  if (s.over) return []; const p = s.you, pl = s.players[p], o = [], mine = townsOf(s, p);
  for (const t of mine) if (t.stranded && !t.answer) o.push({ type: 'answer', id: t.id, text: `The sea has left ${t.name}` });
  for (const f of s.offers) o.push({ type: 'offer', id: f.id, text: `${s.players[f.from].name} has an offer` });
  if (mine.length && !pl.craft.study && Object.keys(DATA.crafts).some(c => canStudy(s, p, c))) o.push({ type: 'study', text: 'Choose research' });
  for (const t of mine) if (!t.build) o.push({ type: 'build', id: t.id, text: `Choose what ${t.name} builds` });
  const occ = occupancy(s), us = [];
  for (const u of s.units) if (u.owner === p && !u.asleep && u.order === null) {
    const n = DATA.units[u.kind].name;
    if (targetsOf(s, u).length) { us.push([0, u, `${n} can attack`]); continue; }
    if (u.kind === 'barge' && !siteCheck(s, p, u.i)) { us.push([1, u, mine.length ? 'Settlers can found a city' : 'Found your first city']); continue; }
    const full = u.moves >= maxMoves(s, u); if (u.acted || u.moves <= 0 || (!full && u.moves < 2)) continue;
    if (!u.beached && !Object.keys(reachOf(s, u, occ)).length) continue;
    us.push([u.kind === 'barge' ? 2 : 3, u, u.beached ? `${n} is stranded` : `Move ${n}`]);
  }
  us.sort((a, b) => a[0] - b[0] || a[1].id - b[1].id).forEach(e => o.push({ type: 'unit', id: e[1].id, text: e[2] }));
  o.push({ type: 'end', text: s.turn >= DATA.turns ? 'Finish the game' : 'End turn' }); return o;
}

// ---------------------------------------------------------------- turn
function note(s, ev) { for (const e of ev) if (e.seen && !['move', 'attack', 'ebbsoon', 'stranded'].includes(e.type)) s.log.push({ turn: s.turn, type: e.type, text: tell(s, e), i: e.i === undefined ? null : e.i }); if (s.log.length > 80) s.log.splice(0, s.log.length - 80); }
function tell(s, e) {
  const n = p => p === s.you ? 'You' : s.players[p] ? s.players[p].name : '', L = { trade: 'agreed to trade', open: 'opened borders', truce: 'agreed a truce' };
  switch (e.type) {
    case 'found': return `${n(e.owner)} founded ${e.name}.`; case 'grow': return `${e.name} grew to ${e.pop}.`; case 'built': return `${e.name} finished ${e.title}.`; case 'capture': return `${n(e.by)} captured ${e.name}.`;
    case 'study': return `You learned ${DATA.crafts[e.id].name}.`; case 'meet': return `You met ${n(e.p)}.`; case 'offer': return `${n(e.offer.from)} made an offer.`; case 'war': return `${n(e.a)} declared war on ${e.b === s.you ? 'you' : n(e.b)}.`;
    case 'deal': return e.deal === 'gift' ? `${n(e.a)} sent a gift to ${e.b === s.you ? 'you' : n(e.b)}.` : `${n(e.a)} and ${e.b === s.you ? 'you' : n(e.b)} ${L[e.deal]}.`;
    case 'bare': return `The sea fell. ${e.tiles.length} tiles of new land appeared.`; case 'beached': return 'The falling sea stranded your ships.'; case 'salvage': return `Recovered ${e.salt} gold from a disbanded unit.`; case 'moved': return `${e.name} moved to the coast.`;
    case 'over': return `${n(e.winner)} won.`; default: return e.text || '';
  }
}
function endTurn(s) {
  const ev = []; for (const pl of s.players) if (pl.id !== s.you && pl.alive && !s.over) aiTurn(s, pl.id, ev);
  if (!s.over) world(s, ev); note(s, ev); return ev;
}
function economy(s, pl, ev) {
  const p = pl.id, me = p === s.you, inc = income(s, p); pl.salt += inc.salt;
  if (pl.salt < 0) { const debt = -pl.salt; pl.salt = 0; const us = unitsOf(s, p).filter(u => !DATA.units[u.kind].civil).sort((a, b) => DATA.units[a.kind].cost - DATA.units[b.kind].cost || a.id - b.id); if (us.length > 1) { const u = us[0]; kill(s, u); ev.push({ type: 'note', text: `You could not pay your ${DATA.units[u.kind].name}, so they disbanded.`, seen: me, i: u.i }); }
    const big = debt >= 4 && townsOf(s, p).filter(t => t.pop > 1).sort((a, b) => b.pop - a.pop || a.id - b.id)[0]; if (big) { big.pop--; big.need = growNeed(big.pop); big.food = 0; ev.push({ type: 'note', text: `You are out of gold. A citizen left ${big.name}.`, seen: me, i: big.i }); } }
  pl.craft.stock += inc.lore; const c = pl.craft.study;
  if (c && pl.craft.stock >= DATA.crafts[c].cost) {
    pl.craft.stock -= DATA.crafts[c].cost; pl.craft.done.push(c); pl.craft.study = null; ev.push({ type: 'study', id: c, p, seen: me });
    for (const t of townsOf(s, p)) if (t.build && t.build.id === 'fund') { t.spare += t.build.have; t.build = null; }   // something new may be worth building
  }
  for (const t of townsOf(s, p)) {
    const y = townYield(s, t), b = t.build; const spare = y.food - t.pop * T.eat; t.food += spare > 0 && !me ? Math.max(1, Math.round(spare * DATA.levels[s.level].yield)) : spare;
    if (t.food < 0) { if (t.pop > 1) { t.pop--; t.food = Math.floor(growNeed(t.pop) / 2); t.need = growNeed(t.pop); ev.push({ type: 'note', text: `${t.name} is short of food and lost a citizen.`, i: t.i, seen: me }); } else t.food = 0; }
    else if (t.food >= t.need) { t.food = t.has.includes('store') ? Math.floor(t.need / 3) : 0; t.pop++; t.need = growNeed(t.pop); claim(s, t); ev.push({ type: 'grow', town: t.id, name: t.name, pop: t.pop, i: t.i, seen: me }); }
    if (!b) { t.spare = Math.min(20, t.spare + y.work); continue; }          // idle industry is mostly lost
    b.have += y.work + t.spare; t.spare = 0;
    const boat = b.kind === 'unit' && DATA.units[b.id].sea && !DATA.units[b.id].land && !near(t.i, t.answer === 'channel' ? 4 : 1).some(i => s.tiles[i].elev < s.sea);
    // stop work when a rival finished it first, or the sea has gone
    if (boat || (b.kind !== 'unit' && cant(s, t, b.kind, b.id))) { t.spare = Math.min(b.have, 40); t.build = null; ev.push({ type: 'note', text: `${t.name} can no longer finish ${DATA[TABLE[b.kind]][b.id].name}. Its industry carries over.`, i: t.i, seen: me }); continue; }
    if (b.id === 'fund') { while (b.have >= b.need) { b.have -= b.need; pl.salt += DATA.works.fund.gain; } continue; }
    if (b.have < b.need) continue;
    let done = true; const d = DATA[TABLE[b.kind]][b.id];
    if (b.kind === 'unit') { done = !(b.id === 'barge' && t.pop < 2) && spawn(s, t, b.id); if (done && b.id === 'barge') { t.pop--; t.need = growNeed(t.pop); t.food = Math.min(t.food, t.need - 1); } }
    else { t.has.push(b.id); if (b.id === 'walls') t.hp += 10; claim(s, t); t.harbour = harbourState(s, t); }
    if (!done) { b.have = b.need; continue; }                               // waits for room or a second citizen
    t.spare = Math.min(20, b.have - b.need); t.build = null;
    ev.push({ type: 'built', town: t.id, name: t.name, id: b.id, kind: b.kind, title: d.name, owner: p, i: t.i, seen: me || b.kind === 'work' });
    if (b.id === 'gate3') { finish(s, p, 'gate', ev); return; }
  }
}
function world(s, ev) {
  for (const pl of s.players) if (pl.alive && !s.over) economy(s, pl, ev);
  if (s.over) return;
  for (const u of s.units) if (!u.acted && u.hp < 10) { const q = s.tiles[u.i]; u.hp = Math.min(10, u.hp + (q.town !== null ? 3 : q.owner === u.owner ? 2 : 1) + (NB[u.i].some(j => { const m = unitAt(s, j); return m && m.kind === 'tender' && m.owner === u.owner; }) ? 3 : 0)); }
  for (const t of s.towns) if (t.hit < s.turn) t.hp = Math.min(maxHp(t), t.hp + 3);
  if (DATA.ebbs.includes(s.turn)) ebb(s, ev);
  for (const q of s.tiles) if (q.ground === 'mud' && s.turn - q.bared >= DATA.mudTurns) q.ground = q.bed;
  if (s.turn >= DATA.turns) { finish(s, standing(s).find(q => s.players[q.p].alive).p, 'power', ev); return; }
  s.turn++; s.lead = standing(s)[0].p;
  for (const pl of s.players) { pl.deals = pl.deals.filter(d => d.until > s.turn); if (s.turn % 3 === 0) pl.mood = pl.mood.map(m => m - Math.sign(m)); }
  s.offers = s.offers.filter(o => o.until > s.turn && !offerBar(s, o.from, s.you, o.type)); refreshStance(s);
  for (const u of s.units) { u.moves = maxMoves(s, u); u.acted = false; }
  for (const pl of s.players) if (pl.alive) look(s, pl.id, ev);
  const me = s.players[s.you];
  for (const u of s.units.slice()) if (u.owner === s.you) {
    if (u.asleep && me.war.length && s.units.some(x => me.war.includes(x.owner) && dist(x.i, u.i) <= 3 && me.seen[x.i] === 2)) u.asleep = false;
    if (u.order !== null) { const r = trail(spread(s, u), u.i, u.order); if (!r.length || !moveAlong(s, u, r, ev).length || u.i === u.order) u.order = null; }
  }
  const left = nextEbb(s); if (left && left <= 3) ev.push({ type: 'ebbsoon', in: left, seen: true });
}
function ebb(s, ev) {
  const wet = s.towns.map(t => touches(s, t.i, s.sea)), tiles = []; s.sea--;
  for (let i = 0; i < N; i++) { const q = s.tiles[i]; if (q.elev === s.sea) { q.ground = 'mud'; q.bared = s.turn; tiles.push(i); } }
  depth(s);
  const got = s.players.map(() => 0);
  for (const i of tiles) { const q = s.tiles[i]; if (q.owner >= 0) { got[q.owner]++; continue; } let b = null; for (const t of s.towns) { const d = dist(t.i, i); if (d <= T.bareClaim && (!b || d < dist(b.i, i))) b = t; } if (b) { q.owner = b.owner; q.by = b.id; got[b.owner]++; } }   // new land goes to the nearest city
  ev.push({ type: 'bare', tiles, sea: s.sea, ebb: -s.sea, seen: true });
  for (const pl of s.players) if (got[pl.id]) { // being there when the sea falls pays at once
    const salt = got[pl.id] * T.bareGold, lore = got[pl.id] * T.bareLore; pl.salt += salt; pl.craft.stock += lore;
    ev.push({ type: 'claim', p: pl.id, tiles: got[pl.id], salt, lore, text: `Your cities claimed ${got[pl.id]} tiles of new land: +${salt} gold and +${lore} knowledge.`, seen: pl.id === s.you });
  } const ships = [];
  for (const u of s.units) { const d = DATA.units[u.kind]; if (d.sea && !d.land && s.tiles[u.i].elev >= s.sea && !u.beached) { u.beached = true; u.order = null; u.asleep = false; if (u.owner === s.you) ships.push(u.id); } }
  if (ships.length) ev.push({ type: 'beached', units: ships, seen: true });
  s.towns.forEach((t, k) => { claim(s, t); t.harbour = harbourState(s, t); if (wet[k] && !touches(s, t.i, s.sea) && !t.answer) { t.stranded = true; ev.push({ type: 'stranded', town: t.id, name: t.name, i: t.i, text: `The sea has left ${t.name}. Choose how the city responds.`, seen: t.owner === s.you }); } });
  for (const u of s.units.slice()) loot(s, u, ev);
}

// ---------------------------------------------------------------- rival AI
const go = (s, p, a, ev) => !perform(s, p, a, ev);
function aiTurn(s, p, ev) {
  const pl = s.players[p], mind = DATA.peoples[pl.people].mind, lvl = DATA.levels[s.level], left = nextEbb(s), memo = {};
  for (const t of townsOf(s, p)) if (t.stranded && !t.answer) {            // the sea left: weigh the three answers
    const an = answers(s, t.id);
    if (an[2].ok && t.pop >= 3) go(s, p, { type: 'answer', town: t.id, choice: 'channel' }, ev);
    else if (an[0].ok && t.pop <= 5 && t.has.length <= 3 && an[0].gain > 4) go(s, p, { type: 'answer', town: t.id, choice: 'follow', to: an[0].sites[0] }, ev);
    else go(s, p, { type: 'answer', town: t.id, choice: 'dig' }, ev);
  }
  if (!pl.craft.study) pl.craft.study = aiStudy(s, p, mind);
  aiTalk(s, p, mind, lvl, ev);
  aiUnits(s, p, mind, ev, memo); if (s.over || !pl.alive) return;
  for (const t of townsOf(s, p)) {
    const hot = danger(s, t) > 0;
    if (!t.build || t.build.id === 'fund' || (hot && !guard(s, t) && t.build.kind !== 'unit')) { const c = aiBuild(s, p, t, mind, lvl, memo, left); if (c) go(s, p, { type: 'build', town: t.id, kind: c.kind, id: c.id }, ev); }
    const b = t.build, inc = income(s, p).salt;
    if (b && b.kind !== 'work' && b.have < b.need) { const rush = hot && b.kind === 'unit', keep = rush ? 0 : (left && left < 4 && t.has.includes('harbour') ? 45 : 12) + (inc < 0 ? -inc * 5 : 0); if (pl.salt - buyCost(b) >= keep) go(s, p, { type: 'buy', town: t.id }, ev); }
    t.lean = t.pop < 4 ? 'food' : pl.salt < 10 && inc < 1 ? 'salt' : t.build && t.build.kind === 'work' && t.build.id !== 'fund' ? 'work' : mind.lore > 1 ? 'lore' : 'balanced';
  }
}
function aiStudy(s, p, mind) {
  const mine = townsOf(s, p), order = DATA.peoples[s.players[p].people].order, war = s.players[p].war.length; let b = null, bv = -1e9;
  for (const c in DATA.crafts) if (canStudy(s, p, c)) {
    const k = order.indexOf(c); let v = 40 - DATA.crafts[c].cost * 0.25; if (k >= 0) v += 34 - k * 3;
    if (order.some(o => !knows(s, p, o) && DATA.crafts[o].needs.includes(c))) v += 12;
    if (c === 'harbours') v += mine.filter(t => touches(s, t.i, s.sea)).length * 4 - (nextEbb(s) < 6 ? 8 : 0);
    if (c === 'drainage' && s.turn > 10) v += 8; if (war && c === 'stonecutting') v += 14; if (war && c === 'bows') v += 12; if (c === 'gate') v += mind.gate * 40;
    if (v > bv) { bv = v; b = c; }
  }
  return b;
}
function danger(s, t) { const me = s.players[t.owner]; let n = 0; if (me.war.length) for (const u of s.units) if (me.war.includes(u.owner) && dist(u.i, t.i) <= 5 && me.seen[u.i] === 2 && DATA.units[u.kind].att > 1) n++; return n; }
function guard(s, t) { const u = unitAt(s, t.i); return u && u.owner === t.owner && !DATA.units[u.kind].civil ? u : null; }
function sitesFor(s, p, memo) {
  if (memo.sites) return memo.sites; const seen = s.players[p].seen, o = [];
  for (let i = 0; i < N; i++) if (seen[i] && s.tiles[i].elev >= s.sea && !siteCheck(s, p, i)) { const v = siteScore(s, p, i).score; if (v > 12) o.push({ i, v }); }
  return (memo.sites = o.sort((a, b) => b.v - a.v || a.i - b.i));
}
function aiBuild(s, p, t, mind, lvl, memo, left) {
  const opts = options(s, t.id).filter(o => o.ok), us = unitsOf(s, p), mine = townsOf(s, p), pl = s.players[p], soon = left && left <= 8 ? s.sea - 1 : s.sea, y0 = townYield(s, t), y1 = townYield(s, t, soon, true);
  const cnt = k => us.filter(u => u.kind === k).length + mine.filter(q => q.build && q.build.id === k).length, W = [1.3, 1.15, pl.salt < 20 ? 1 : 0.75, 1.05 * (0.6 + mind.lore * 0.45)];
  const army = us.filter(u => !DATA.units[u.kind].civil && !DATA.units[u.kind].scout), hot = danger(s, t), end = DATA.turns - s.turn, sites = sitesFor(s, p, memo);
  const want = mine.length * (pl.war.length ? 1.5 : 0.8) + (pl.plan >= 0 ? 4 : 0) + mind.war * lvl.war * (s.turn > 14 ? 3 : 0); let b = null, bv = -1e9;
  for (const o of opts) {
    let v = 0;
    if (o.kind === 'building') {
      t.has.push(o.id); const a = townYield(s, t), c = townYield(s, t, soon, true); t.has.pop();
      GOODS.forEach((g, n) => { v += ((a[g] - y0[g]) * 0.4 + (c[g] - y1[g]) * 0.6) * W[n]; }); v *= Math.min(end, 26);
      if (o.id === 'store') v += t.pop * 3; if (o.id === 'walls') v += pl.war.length ? 30 + hot * 25 : s.turn > 12 ? 12 : 2; if (o.id === 'drill') v += mind.war * 30 + pl.war.length * 10;
      if (o.id === 'hall') v += near(t.i, radius(t) + 1).filter(i => s.tiles[i].owner < 0 && s.tiles[i].elev >= soon).length * 5; if (o.id === 'pumps' && left && left < 5) v += 20;
      v = v / o.cost * 22;
    } else if (o.kind === 'work') {
      const d = DATA.works[o.id]; v = d.repeat ? 1 : o.turns >= end - (d.gate ? 2 : 0) ? -9 : d.gate ? (d.gate > 1 ? 80 : 22 + mind.gate * 40) : 20 + y0.work * 1.2;
    } else if (o.id === 'barge') {
      const goers = cnt('barge'); v = sites.length > goers && goers < 2 && mine.length + goers < 4 + mind.land * 3 && end > 12 ? 26 + mind.land * 10 - mine.length * 3 + (sites[goers].v - 20) * 0.5 - (hot ? 25 : 0) : -9;
    } else if (o.id === 'skiff') v = cnt('skiff') < 1 && s.turn < 40 ? (s.turn < 14 ? 34 : 8) : -5;
    else if (o.id === 'wader') v = cnt('wader') < 1 && s.turn < 30 ? 14 : -5;
    else if (o.id === 'tender') v = army.length > 4 && cnt('tender') < 1 && pl.war.length ? 16 : -5;
    else {
      const d = DATA.units[o.id], k = cnt(o.id); v = (want - army.length) * 9 + (hot && !guard(s, t) ? 60 : hot * 10) + (d.att * mind.war + d.def * (1 - mind.war)) * 1.6 - o.cost * 0.12; if (pl.salt < 8 && income(s, p).salt < 0) v -= 25;
      v += o.id === 'spear' ? (k < mine.length ? 6 : -k * 2) : -k * 2.5; if (o.id === 'crab') v += pl.plan >= 0 && k < 2 ? 14 : -10; if (o.id === 'raft') v += (pl.people === 'azure' ? 8 : 0) - (left && left < 6 ? 12 : 0);
    }
    v += rnd(s) * 3; if (v > bv) { bv = v; b = o; }
  }
  return b;
}
function aiTalk(s, p, mind, lvl, ev) {
  const pl = s.players[p], m = might(s, p); if (pl.plan >= 0 && !atWar(s, p, pl.plan)) pl.plan = -1;
  for (const q of pl.met) {
    if (!s.players[q].alive) continue; const st = pl.stance[q], n = might(s, q), bar = k => offerBar(s, p, q, k), offer = k => go(s, p, { type: 'offer', to: q, kind: k }, ev);
    if (atWar(s, p, q)) { if (pl.plan < 0) pl.plan = q; if ((m < n * 0.6 || s.turn - pl.warAt[q] > 14) && rnd(s) < 0.3) offer('truce'); continue; }
    const gate = s.towns.find(t => t.owner === q && t.has.includes('gate1')), close = s.towns.some(t => t.owner === q && pl.seen[t.i] && townsOf(s, p).some(k => dist(k.i, t.i) <= 13));
    const itch = -st * 0.6 + mind.war * 45 * lvl.war + (gate ? (gate.has.includes('gate2') ? 45 : 20) : 0) + clamp((m / (n + 6) - 1) * 25, -40, 35) + (s.lead === q ? 8 : 0);
    if (!bar('war') && s.turn > 16 && close && !pl.war.length && m > 14 && itch > 36 && rnd(s) < 0.3 * lvl.war) { startWar(s, p, q, ev); pl.plan = q; continue; }
    if (!bar('trade') && st + mind.trade * 18 > 4 && rnd(s) < 0.12 + mind.trade * 0.12) offer('trade'); else if (!bar('open') && st > 22 && rnd(s) < 0.05) offer('open');
  }
}
function step(s, u, sp, to, ev) { const r = trail(sp, u.i, to); return r.length > 1 && moveAlong(s, u, r, ev).length > 0; }
function aiUnits(s, p, mind, ev, memo) {
  const pl = s.players[p], taken = new Set(), us = unitsOf(s, p).sort((a, b) => (DATA.units[b.kind].range - DATA.units[a.kind].range) || a.id - b.id);
  for (const u of us) {
    if (s.over) return; if (!s.units.includes(u)) continue; const d = DATA.units[u.kind];
    if (u.beached) { const sp = spread(s, u), sea = near(u.i, 4).filter(i => s.tiles[i].elev < s.sea && sp.cost[i] < 1e9).sort((a, b) => sp.cost[a] - sp.cost[b])[0]; if (sea === undefined || (d.scout && s.turn > 25) || !step(s, u, sp, sea, ev)) go(s, p, { type: 'salvage', unit: u.id }, ev); continue; }
    if (u.kind === 'barge') { aiSettle(s, p, u, ev, memo, taken); continue; }
    if (d.scout) { const k = targetsOf(s, u).find(i => fight(s, u, i).kills); if (k !== undefined) strike(s, u, k, ev); else aiScout(s, p, u, ev, taken); continue; }
    if (u.kind === 'tender') { const f = us.filter(x => s.units.includes(x) && !DATA.units[x.kind].civil && DATA.units[x.kind].land).sort((a, b) => a.hp - b.hp)[0]; if (f && dist(f.i, u.i) > 1) { const r = trail(spread(s, u), u.i, f.i); if (r.length > 2) moveAlong(s, u, r.slice(0, -1), ev); } continue; }
    aiFight(s, p, u, d, mind, ev, taken);
  }
}
function aiSettle(s, p, u, ev, memo, taken) {
  if (!townsOf(s, p).length && !siteCheck(s, p, u.i)) { go(s, p, { type: 'found', unit: u.id }, ev); return; }
  const sp = spread(s, u); let b = -1, bv = -1e9; memo.sites = null;
  for (const q of sitesFor(s, p, memo)) { if (sp.cost[q.i] >= 1e9 || near(q.i, 2).some(j => taken.has(j))) continue; const v = q.v - Math.ceil(sp.cost[q.i] / 3) * 2.2; if (v > bv) { bv = v; b = q.i; } }
  memo.sites = null; if (b < 0) { aiScout(s, p, u, ev, taken); return; } taken.add(b);
  if (u.i !== b) step(s, u, sp, b, ev);
  if (u.i === b) go(s, p, { type: 'found', unit: u.id }, ev);
}
function aiScout(s, p, u, ev, taken) {
  const seen = s.players[p].seen, sp = spread(s, u); let b = -1, bv = -1e9;
  for (let i = 0; i < N; i++) {
    if (sp.cost[i] >= 1e9 || i === u.i || taken.has(i)) continue; const q = s.tiles[i]; let v = 0;
    if (seen[i] && q.elev >= s.sea && (q.find === 'wreck' || q.find === 'ruin')) v = 30; else { if (!seen[i]) v = 4; for (const j of NB[i]) if (!seen[j]) v += 1.5; }
    if (!v) continue; v -= sp.cost[i] * 0.9; if (v > bv) { bv = v; b = i; }
  }
  if (b < 0) { const h = townsOf(s, p).find(t => sp.cost[t.i] < 1e9 && !unitAt(s, t.i)); if (h && s.tiles[u.i].town === null) step(s, u, sp, h.i, ev); return; }
  taken.add(b); step(s, u, sp, b, ev);
}
function aiFight(s, p, u, d, mind, ev, taken) {
  const pl = s.players[p], occ = occupancy(s), mine = townsOf(s, p), here = s.tiles[u.i].town, home = here !== null ? townOf(s, here) : null, dry = i => s.tiles[i].elev >= s.sea;
  const foes = pl.war.length ? s.units.filter(x => pl.war.includes(x.owner) && pl.seen[x.i] === 2) : [], foeT = pl.war.length ? s.towns.filter(t => pl.war.includes(t.owner) && pl.seen[t.i]) : [];
  if (foes.length || foeT.length) {                                         // strike, moving first if that opens a good attack
    const rc = u.moves > 0 && !(home && danger(s, home) > 0 && d.range === 1) ? reachOf(s, u, occ) : {}, spots = [u.i].concat(Object.keys(rc).map(Number)), all = foes.map(x => x.i); let b = null, bv = 0.4;
    for (const t of foeT) if (pl.seen[t.i] === 2 && !all.includes(t.i)) all.push(t.i);
    for (const i of all) if (hits(s, u, d, i)) for (const f of spots) {
      const g = dist(i, f); if (g > d.range || g === 0) continue; const r = fight(s, u, i, f), town = r.town !== null;
      const v = r.deal * (town ? 0.75 : 1) + (r.kills ? (town ? 40 : 7) : 0) - r.take * (1.15 - mind.war * 0.45) - (r.dies ? 9 : 0) + (dry(f) ? DATA.ground[s.tiles[f].ground].def * 2 : 0) + (d.range > 1 ? g * 0.7 : 0) - (f === u.i ? 0 : 0.2);
      if (v > bv) { bv = v; b = [f, i]; }
    }
    if (b) { if (b[0] !== u.i) step(s, u, spread(s, u, occ), b[0], ev); if (targetsOf(s, u).includes(b[1])) { strike(s, u, b[1], ev); return; } }
  }
  if (u.moves <= 0 || home) { if (u.moves <= 0 || guard(s, home) === u) return; }   // the unit in a city stays to guard it
  const sp = spread(s, u, occ);
  if (d.land) {
    if (u.hp < 5) { const h = mine.filter(t => sp.cost[t.i] < 1e9 && !unitAt(s, t.i)).sort((a, b) => sp.cost[a.i] - sp.cost[b.i])[0]; if (h) { step(s, u, sp, h.i, ev); return; } }
    const h = mine.filter(t => !guard(s, t) && !taken.has(-1 - t.id) && sp.cost[t.i] < 40).sort((a, b) => (danger(s, b) - danger(s, a)) * 10 + sp.cost[a.i] - sp.cost[b.i])[0]; if (h) { taken.add(-1 - h.id); step(s, u, sp, h.i, ev); return; }
  }
  let goal = -1, gv = 1e9; const strong = pl.plan < 0 || might(s, p) > might(s, pl.plan) * (1.05 - mind.war * 0.4);
  for (const x of foes) if (mine.some(t => dist(t.i, x.i) <= 4)) for (const j of NB[x.i]) if (occ[j] < 0 && sp.cost[j] < gv) { gv = sp.cost[j]; goal = j; }
  if (goal < 0 && strong) for (const t of foeT) for (const j of near(t.i, d.range)) if (j !== t.i && occ[j] < 0 && sp.cost[j] < 1e9) { const v = sp.cost[j] + townDef(s, t) * 1.5 - (t.cap >= 0 ? 5 : 0); if (v < gv) { gv = v; goal = j; } }
  if (goal < 0) for (let i = 0; i < N; i++) { const f = s.tiles[i].find; if ((f === 'wreck' || f === 'ruin') && dry(i) && pl.seen[i] && !taken.has(i) && sp.cost[i] < 12 && sp.cost[i] < gv) { gv = sp.cost[i]; goal = i; } }
  if (goal >= 0 && goal !== u.i) { taken.add(goal); step(s, u, sp, goal, ev); }
}

// ---------------------------------------------------------------- new game
function newGame(o) {
  o = o || {}; const seed = (Number(o.seed) || 1) >>> 0, people = has(DATA.peoples, o.people) ? o.people : 'crimson', level = has(DATA.levels, o.level) ? o.level : 'fair';
  const s = { v: 1, seed, rng: (Math.imul(seed, 2654435761) + 12345) >>> 0, level, turn: 1, sea: 0, W: W0, H: H0, you: 0, over: null, tiles: [], players: [], towns: [], units: [], offers: [], log: [], names: [], lead: -1, nextId: 1 };
  const m = makeMap(s), site = m.site.slice(), ids = [people].concat(Object.keys(DATA.peoples).filter(k => k !== people)); s.tiles = m.tiles; depth(s);
  for (let k = 3; k > 0; k--) { const j = ri(s, k + 1), x = site[k]; site[k] = site[j]; site[j] = x; }
  ids.forEach((id, p) => s.players.push({ id: p, people: id, name: DATA.peoples[id].name, salt: T.startSalt + (p ? DATA.levels[level].salt : 0), craft: { study: null, done: [], stock: 0 }, met: [], stance: [0, 0, 0, 0], mood: [0, 0, 0, 0], asked: [0, 0, 0, 0], warAt: [0, 0, 0, 0], plan: -1, deals: [], war: [], alive: true, home: null, seen: new Array(N).fill(0) }));
  ids.forEach((id, p) => { addUnit(s, p, 'barge', site[p]); const j = NB[site[p]].find(q => s.tiles[q].elev >= 0 && s.tiles[q].ground !== 'crag'); if (j !== undefined) addUnit(s, p, 'wader', j); });
  refreshStance(s); for (let p = 0; p < 4; p++) look(s, p, null); return s;
}

const Core = { DATA, newGame, act, reach, targets, path, preview, options, studies: s => studies(s, s.you), yields, income, siteScore, todo, standing, near, dist, isSea, willBare,
  // read-only additions to the brief
  nextEbb, answers, coastSites, reasons, offerBar, unitAt, townOf, unitOf, maxMoves, radius, maxHp,
  buyCost: (s, id) => { const t = townOf(s, id); return t && t.build && t.build.kind !== 'work' ? buyCost(t.build) : 0; },
  wouldAccept: (s, to, type) => !!s.players[to] && aiAccepts(s, to, s.you, type) };
root.Core = Core; if (typeof module !== 'undefined' && module.exports) module.exports = Core;
})(typeof globalThis !== 'undefined' ? globalThis : this);
