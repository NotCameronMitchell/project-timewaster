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
    { id: 'wreck', name: 'Shipwreck', blurb: 'The first unit to reach it on dry land searches the cargo.', yields: {}, once: 'salt' },
    { id: 'ruin', name: 'Old Ruin', blurb: 'The first unit to reach it on dry land makes a discovery.', yields: {}, once: 'lore' }
  ]),
  buildings: by([
    { id: 'store', name: 'Storehouse', blurb: '+1 food, and the city keeps a third of its food when it grows.', cost: 26, needs: null, yields: { food: 1 } },
    { id: 'farm', name: 'Farmstead', blurb: '+1 food from every meadow, silt plain and kelp bed worked.', cost: 34, needs: 'planting', yields: {} },
    { id: 'harbour', name: 'Harbour', blurb: '+3 gold, and +1 food and +1 gold from every sea tile worked. Stops working if the sea leaves the city.', cost: 36, needs: 'harbours', yields: {} },
    { id: 'workshop', name: 'Workshop', blurb: '+1 industry, and +1 more from every forest, reef and mountain worked.', cost: 36, needs: 'carpentry', yields: { work: 1 } },
    { id: 'school', name: 'School', blurb: '+1 knowledge, and +1 more for every two citizens.', cost: 36, needs: 'schooling', yields: { lore: 1 } },
    { id: 'walls', name: 'City Walls', blurb: 'Much stronger defence and 8 more city health.', cost: 34, needs: 'stonecutting', yields: {} },
    { id: 'market', name: 'Market', blurb: '+3 gold, and +2 more for each trade deal you hold.', cost: 44, needs: 'trade', yields: { salt: 3 } },
    { id: 'saltworks', name: 'Salt Works', blurb: '+2 gold from every dune and salt flat worked.', cost: 38, needs: 'saltmaking', yields: {} },
    { id: 'pumps', name: 'Pump House', blurb: 'Mud in the city\'s land is worked at once as the rich ground beneath it. +1 industry.', cost: 40, needs: 'drainage', yields: { work: 1 } },
    { id: 'drill', name: 'Training Ground', blurb: 'Land units built here cost a fifth less and fight a fifth harder.', cost: 40, needs: 'medicine', yields: {} },
    { id: 'hall', name: 'Council Hall', blurb: 'The city claims land one tile further out. +2 gold.', cost: 52, needs: 'survey', yields: { salt: 2 } },
    { id: 'tower', name: 'Observatory', blurb: '+3 knowledge, and +1 for each mountain in the city\'s land.', cost: 64, needs: 'stars', yields: { lore: 3 } },
    { id: 'homes', name: 'New Housing', blurb: 'Adds one citizen each time it is finished. Needs spare food, and costs more in bigger cities.', cost: 30, step: 6, needs: 'survey', yields: {}, repeat: true }
  ]),
  units: by([
    { id: 'skiff', name: 'Sea Scout', blurb: 'Fast boat that finds coasts, rivals and city sites.', cost: 14, att: 1, def: 1, moves: 5, sight: 3, range: 1, sea: true, land: false, scout: true, needs: null },
    { id: 'wader', name: 'Scout', blurb: 'Quick on land, sees far and can hold a city in a pinch.', cost: 12, att: 2, def: 2, moves: 3, sight: 3, range: 1, sea: false, land: true, scout: true, needs: null },
    { id: 'barge', name: 'Settler', blurb: 'Walks or sails, then founds a city. Uses one citizen, and costs more for each city you hold.', cost: 22, att: 0, def: 1, moves: 3, sight: 2, range: 0, sea: true, land: true, civil: true, needs: null },
    { id: 'spear', name: 'Spearmen', blurb: 'Tough front line and the best city guard.', cost: 22, att: 3, def: 4, moves: 2, sight: 2, range: 1, sea: false, land: true, needs: null },
    { id: 'slinger', name: 'Archers', blurb: 'Hit from two tiles away without being hit back.', cost: 26, att: 3, def: 2, moves: 2, sight: 2, range: 2, sea: false, land: true, needs: 'bows' },
    { id: 'strider', name: 'Marsh Riders', blurb: 'Fast attackers that cross mud at full speed.', cost: 34, att: 5, def: 3, moves: 4, sight: 2, range: 1, sea: false, land: true, needs: 'riding' },
    { id: 'raft', name: 'Warship', blurb: 'Strikes ships, coasts and cities from two tiles away.', cost: 38, att: 4, def: 4, moves: 4, sight: 3, range: 2, sea: true, land: false, needs: 'warships' },
    { id: 'crab', name: 'Siege Engine', blurb: 'Breaks cities from two tiles away. Weak against units.', cost: 46, att: 2, def: 2, moves: 2, sight: 2, range: 2, sea: false, land: true, siege: 6, needs: 'siege' },
    { id: 'tender', name: 'Medic', blurb: 'Heals every friendly unit next to it each turn.', cost: 26, att: 0, def: 2, moves: 3, sight: 2, range: 0, sea: false, land: true, civil: true, needs: 'medicine' }
  ]),
  signature: {   // one troop per empire, in the slot of the basic unit named by `base`
    crimson: { base: 'spear', kind: 'spear', name: 'Legionary', cost: 24, trait: 'legion', blurb: 'Holds the line with others and can build a fort.', rule: '+25% attack and defence beside another Legionary. Each can build one fort, which gives +40% defence.' },
    jade: { base: 'raft', kind: 'raft', name: 'War Canoe', cost: 38, moves: 3, sight: 2, trait: 'canoe', blurb: 'A warship that a falling sea can never strand.', rule: 'Also crosses mud and bared seabed, so a Sea Fall never strands it.' },
    gold: { base: 'slinger', kind: 'slinger', name: 'Sofa Guard', cost: 28, trait: 'bounty', blurb: 'Archers who bring home gold from every victory.', rule: 'Earns gold equal to half the cost of each unit it defeats.' },
    azure: { base: 'spear', kind: 'spear', name: 'Velaikkara Guard', cost: 25, sea: true, trait: 'marine', blurb: 'Foot soldiers who land straight from the sea.', rule: 'Can cross shallow sea, and attacks from it at full strength.' },
    persia: { base: 'slinger', kind: 'slinger', name: 'Sparabara', cost: 28, def: 3, trait: 'shield', blurb: 'Archers behind a tall shield, hard to hurt from range.', rule: 'Takes half damage from attacks made 2 or more tiles away.' },
    mongol: { base: 'strider', kind: 'strider', name: 'Horse Archer', cost: 38, att: 4, def: 2, range: 2, trait: 'hitrun', blurb: 'Shoots from two tiles away, then rides off.', rule: 'Can still use its remaining moves after attacking.' },
    inca: { base: 'wader', kind: 'wader', name: 'Chaski Runner', cost: 14, att: 1, def: 1, moves: 5, trait: 'runner', blurb: 'Crosses any land at full speed and hurries others along.', rule: 'Every land tile costs it 1 move. Your other land units and Settlers that start their turn beside it move 1 tile further.' },
    aztec: { base: 'spear', kind: 'spear', name: 'Cuachic Champion', cost: 26, trait: 'steady', blurb: 'A veteran who never weakens, however badly hurt.', rule: 'Fights at full strength when wounded.' },
    ottoman: { base: 'crab', kind: 'crab', name: 'Great Bombard', cityRange: 3, trait: 'setup', blurb: 'A huge siege gun that outranges any city.', rule: 'Hits cities from 3 tiles away, but cannot fire after moving more than 1 tile.' },
    han: { base: 'slinger', kind: 'slinger', name: 'Crossbowmen', cost: 28, trait: 'pierce', blurb: 'Archers whose bolts make cover and walls count for nothing.', rule: 'Ignores defence from terrain, forts and City Walls.' },
    aksum: { base: 'spear', kind: 'spear', name: 'Sarawit Spearmen', cost: 23, trait: 'harbour', blurb: 'Spearmen who guard the trading ports.', rule: '+30% attack and defence within 2 tiles of one of your open Harbours.' },
    egypt: { base: 'spear', kind: 'spear', name: 'Khopesh Infantry', cost: 24, trait: 'flood', blurb: 'Foot soldiers at home on the new land.', rule: 'On bared seabed: +30% attack and defence, no slowing in mud, and 1 more move if it starts its turn there.' }
  },
  works: by([
    { id: 'causeway', name: 'The Grand Causeway', blurb: 'All your land units move one tile further. Only one can exist.', cost: 85, needs: 'roads', yields: {}, great: true },
    { id: 'archive', name: 'The Deep Archive', blurb: '+5 knowledge. Must be built in a city with bared seabed. Only one can exist.', cost: 85, needs: 'stars', yields: { lore: 5 }, great: true },
    { id: 'dome', name: 'The Copper Dome', blurb: '+4 gold and +3 food. Only one can exist.', cost: 90, needs: 'domes', yields: { salt: 4, food: 3 }, great: true },
    { id: 'gate1', name: 'Sea Gate: Foundations', blurb: 'First of three stages. Needs a city within 3 tiles of the sea. Every rival will know.', cost: 95, needs: 'gate', yields: {}, gate: 1 },
    { id: 'gate2', name: 'Sea Gate: Towers', blurb: 'Second stage, in the same city as the first.', cost: 130, needs: 'gate', yields: {}, gate: 2 },
    { id: 'gate3', name: 'Sea Gate: The Gates', blurb: 'Final stage. Finish it and you win the game. Attacks on the city halt the work.', cost: 165, needs: 'gate', yields: {}, gate: 3 },
    { id: 'fund', name: 'Trade Goods', blurb: 'Earns gold every turn from this city\'s industry, until you choose something else.', cost: 5, gain: 3, needs: null, yields: {}, repeat: true }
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
    { id: 'survey', name: 'Land Survey', tier: 2, cost: 70, needs: ['stonecutting'], gives: ['hall', 'homes'], blurb: 'Unlocks the Council Hall, which claims more land, and New Housing.' },
    { id: 'siege', name: 'Siege Craft', tier: 3, cost: 80, needs: ['riding', 'stonecutting'], gives: ['crab'], blurb: 'Unlocks the Siege Engine.' },
    { id: 'stars', name: 'Star Charts', tier: 3, cost: 165, needs: ['schooling', 'survey'], gives: ['tower', 'archive'], blurb: 'Unlocks the Observatory and the Deep Archive.' },
    { id: 'roads', name: 'Mountain Roads', tier: 3, cost: 155, needs: ['survey', 'carpentry'], gives: ['causeway'], blurb: 'Units can cross mountains. Unlocks the Grand Causeway.' },
    { id: 'domes', name: 'Dome Building', tier: 3, cost: 190, needs: ['trade', 'stonecutting'], gives: ['dome'], blurb: 'Unlocks the Copper Dome.' },
    { id: 'gate', name: 'Sea Gate Plans', tier: 3, cost: 250, needs: ['stars', 'roads'], gives: ['gate1', 'gate2', 'gate3'], blurb: 'Unlocks the Sea Gate. Finish all three stages to win.' }
  ]),
  peoples: by([
    { id: 'crimson', name: 'Roman Empire', colour: '#d63b34', emblem: 'laurel', blurb: 'Strong armies that move fast at home and press their borders outward.',
      ability: { name: 'Marching Roads', text: 'Land units cost 12% less to train, and move 1 tile further when they start their turn inside your borders.' }, clash: 'ottoman',
      mind: { war: 0.8, land: 1.0, trade: 0.4, lore: 0.6, gate: 0.3 }, order: ['bows', 'carpentry', 'planting', 'riding', 'stonecutting', 'siege', 'harbours'],
      cities: ['Rome', 'Carthage', 'Alexandria', 'Antioch', 'Ephesus', 'Londinium', 'Lugdunum', 'Ostia', 'Mediolanum', 'Corinth', 'Tarraco', 'Capua', 'Pompeii', 'Ravenna'] },
    { id: 'jade', name: 'Khmer Empire', colour: '#2f9468', emblem: 'lotus', blurb: 'Builders of great waterworks who study hard and defend well.',
      ability: { name: 'Great Reservoirs', text: 'A stranded city that responds loses no citizen, gains +1 food for good, and pays 15 gold for a canal instead of 30.' }, clash: 'aztec',
      mind: { war: 0.2, land: 1.1, trade: 0.8, lore: 1.2, gate: 1.0 }, order: ['schooling', 'planting', 'stonecutting', 'survey', 'carpentry', 'stars', 'roads', 'gate'],
      cities: ['Angkor', 'Hariharalaya', 'Mahendraparvata', 'Koh Ker', 'Phimai', 'Lavo', 'Banteay Chhmar', 'Beng Mealea', 'Isanapura', 'Shrestapura', 'Sukhothai', 'Muang Sing'] },
    { id: 'gold', name: 'Mali Empire', colour: '#efb12c', emblem: 'sundisc', blurb: 'Rich in gold and learning, with many cities and many trade partners.',
      ability: { name: 'Gold and Learning', text: 'Each trade deal pays you 4 more gold a turn, and each Market also gives +5 knowledge.' }, clash: 'inca',
      mind: { war: 0.35, land: 1.4, trade: 1.4, lore: 0.8, gate: 0.4 }, order: ['harbours', 'planting', 'trade', 'carpentry', 'saltmaking', 'schooling', 'stonecutting', 'domes', 'survey'],
      cities: ['Niani', 'Timbuktu', 'Gao', 'Walata', 'Kangaba', 'Koumbi Saleh', 'Taghaza', 'Dakajalan', 'Kirina', 'Kabara', 'Dia', 'Takedda'] },
    { id: 'azure', name: 'Chola Empire', colour: '#3f6fd1', emblem: 'ship', blurb: 'A naval power that rules the coasts and strikes when the sea falls.',
      ability: { name: 'Ocean Fleets', text: 'Your ships move 1 tile further and attack 25% harder, and cities touching the sea earn +2 gold.' }, clash: 'mongol',
      mind: { war: 0.6, land: 1.1, trade: 0.7, lore: 0.8, gate: 0.4 }, order: ['harbours', 'carpentry', 'bows', 'warships', 'riding', 'planting', 'drainage', 'stonecutting'],
      cities: ['Thanjavur', 'Gangaikonda Cholapuram', 'Kanchipuram', 'Nagapattinam', 'Uraiyur', 'Madurai', 'Kaveripattinam', 'Polonnaruwa', 'Kumbakonam', 'Chidambaram', 'Tiruchirappalli', 'Tiruvarur', 'Mamallapuram', 'Pazhaiyarai'] },
    { id: 'persia', name: 'Persian Empire', colour: '#7d4bb0', emblem: 'star', blurb: 'A patient builder that gathers many kinds of land under one rule.',
      ability: { name: 'Royal Treasury', text: 'You earn 2 gold a turn for every different kind of land you own.' },
      mind: { war: 0.4, land: 1.2, trade: 1.0, lore: 0.9, gate: 0.6 }, order: ['planting', 'harbours', 'survey', 'stonecutting', 'schooling', 'trade', 'carpentry', 'domes'],
      cities: ['Persepolis', 'Susa', 'Pasargadae', 'Ecbatana', 'Babylon', 'Sardis', 'Bactra', 'Maracanda', 'Arbela', 'Tyre', 'Sidon', 'Dascylium'] },
    { id: 'mongol', name: 'Mongol Empire', colour: '#58b9dc', emblem: 'bow', blurb: 'Lives off open country and wins its wars at speed.',
      ability: { name: 'Long Charge', text: 'Horse Archers attack 25% harder after moving 3 or more tiles that turn, and every scrub tile worked gives +1 food.' }, clash: 'azure',
      mind: { war: 0.85, land: 1.1, trade: 0.6, lore: 0.5, gate: 0.2 }, order: ['bows', 'riding', 'planting', 'carpentry', 'stonecutting', 'drainage', 'siege'],
      cities: ['Karakorum', 'Khanbaliq', 'Shangdu', 'Sarai', 'Tabriz', 'Samarkand', 'Bukhara', 'Almaliq', 'Maragheh', 'Kashgar', 'Otrar', 'Urgench'] },
    { id: 'inca', name: 'Inca Empire', colour: '#e8752a', emblem: 'steps', blurb: 'Settles the high ground that others must walk around.',
      ability: { name: 'Mountain Terraces', text: 'Mountains you work give +2 food and +1 industry, and your units can cross them from the start.' }, clash: 'gold',
      mind: { war: 0.35, land: 1.0, trade: 0.6, lore: 0.9, gate: 0.7 }, order: ['carpentry', 'planting', 'stonecutting', 'schooling', 'survey', 'stars', 'roads'],
      cities: ['Cusco', 'Machu Picchu', 'Ollantaytambo', 'Pisac', 'Quito', 'Tumebamba', 'Cajamarca', 'Huánuco Pampa', 'Vilcashuamán', 'Hatun Xauxa', 'Choquequirao', 'Chan Chan'] },
    { id: 'aztec', name: 'Aztec Empire', colour: '#17a39a', emblem: 'island', blurb: 'Grows large cities on the water and fights to protect them.',
      ability: { name: 'Lake Gardens', text: 'Shallow sea right next to a city gives +2 food when worked.' }, clash: 'jade',
      mind: { war: 0.65, land: 0.9, trade: 0.6, lore: 0.8, gate: 0.4 }, order: ['harbours', 'schooling', 'bows', 'planting', 'stonecutting', 'riding', 'medicine'],
      cities: ['Tenochtitlan', 'Texcoco', 'Tlacopan', 'Tlatelolco', 'Xochimilco', 'Chalco', 'Coyoacan', 'Azcapotzalco', 'Iztapalapa', 'Cuauhnahuac', 'Malinalco', 'Tochtepec'] },
    { id: 'ottoman', name: 'Ottoman Empire', colour: '#8f2742', emblem: 'tulip', blurb: 'Holds strong walled cities and breaks the walls of others.',
      ability: { name: 'Great Siege Train', text: 'Great Bombards cost 30% less, and your City Walls also give +2 gold.' }, clash: 'crimson',
      mind: { war: 0.75, land: 1.0, trade: 0.8, lore: 0.7, gate: 0.3 }, order: ['stonecutting', 'bows', 'planting', 'riding', 'siege', 'harbours', 'trade'],
      cities: ['Constantinople', 'Bursa', 'Edirne', 'Salonica', 'Belgrade', 'Sarajevo', 'Buda', 'Damascus', 'Cairo', 'Baghdad', 'Aleppo', 'Trabzon', 'Konya', 'Izmir'] },
    { id: 'han', name: 'Han Empire', colour: '#e88fa8', emblem: 'knot', blurb: 'Grows great cities and turns their size into knowledge.',
      ability: { name: 'Imperial Academies', text: 'Research costs 3% less for each citizen in your largest city, up to 30% less.' },
      mind: { war: 0.3, land: 1.2, trade: 0.8, lore: 1.2, gate: 0.8 }, order: ['planting', 'schooling', 'stonecutting', 'carpentry', 'survey', 'stars', 'drainage', 'roads', 'gate'],
      cities: ['Chang\'an', 'Luoyang', 'Chengdu', 'Linzi', 'Handan', 'Nanyang', 'Panyu', 'Jiangling', 'Dunhuang', 'Jinyang', 'Xiangyang', 'Pengcheng', 'Wuwei'] },
    { id: 'aksum', name: 'Aksumite Empire', colour: '#efe6d2', emblem: 'stele', blurb: 'A trading power whose harbours grow rich on contact.',
      ability: { name: 'Red Sea Trade', text: 'Each open Harbour earns +1 gold for every empire you have met.' },
      mind: { war: 0.35, land: 1.1, trade: 1.4, lore: 0.8, gate: 0.4 }, order: ['harbours', 'trade', 'planting', 'schooling', 'stonecutting', 'saltmaking', 'domes'],
      cities: ['Aksum', 'Adulis', 'Yeha', 'Matara', 'Qohaito', 'Tokonda', 'Keskese', 'Zafar', 'Najran', 'Sana\'a'] },
    { id: 'egypt', name: 'Egyptian Empire', colour: '#8a5a34', emblem: 'reed', blurb: 'Waits for the falling water, then farms the land it leaves.',
      ability: { name: 'Flood Farming', text: 'New land you own is fertile 1 turn after a Sea Fall instead of 5, and silt plains you work give +1 food and +1 gold.' },
      mind: { war: 0.3, land: 1.2, trade: 0.8, lore: 1.0, gate: 0.6 }, order: ['planting', 'harbours', 'schooling', 'stonecutting', 'survey', 'carpentry', 'drainage', 'stars'],
      cities: ['Memphis', 'Thebes', 'Heliopolis', 'Abydos', 'Elephantine', 'Hermopolis', 'Avaris', 'Tanis', 'Sais', 'Bubastis', 'Edfu', 'Buhen'] }
  ]),
  // first: cities a rival may plan for at the start; each: turns before it may plan one more; warFrom: no unprovoked attack on you before this turn
  levels: {
    calm: { yield: 0.68, lore: 0.6, army: 0.45, war: 0.35, stake: 0.3, press: 0.35, gap: 8, spare: 5, warn: 4, find: 0.4, salt: 0, first: 1, each: 10, warFrom: 25 },
    fair: { yield: 1.09, lore: 1.03, army: 0.9, war: 0.9, stake: 0.8, press: 0.5, gap: 6, spare: 3, warn: 2, find: 0.6, salt: 0, first: 2, each: 10, warFrom: 18 },
    rough: { yield: 1.19, lore: 1.12, army: 1.1, war: 1.25, stake: 1.5, press: 0.6, gap: 5, spare: 2, warn: 1, find: 0.8, salt: 20, first: 2, each: 9, warFrom: 0 }
  },
  answers: by([
    { id: 'follow', name: 'Move to the coast', blurb: 'Move up to 3 tiles to the new shore, where the mud dries at once. The city keeps its buildings. Costs 1 citizen.' },
    { id: 'dig', name: 'Turn inland', blurb: '+2 industry for the rest of the game. Costs 1 citizen, and any Harbour closes for good.' },
    { id: 'channel', name: 'Cut a canal', blurb: 'Pay 30 gold. The Harbour stays open and the city earns +4 food, +4 industry and +3 gold.', cost: 30 }
  ]),
  starts: by([
    { id: 'fishing', name: 'Fishing camp', blurb: '8 food now, and +1 food for as long as the city touches the sea.' },
    { id: 'fields', name: 'Cleared fields', blurb: '12 food now, so the city grows sooner.' },
    { id: 'quarry', name: 'Quarry', blurb: '14 industry now, and +1 industry for good.' },
    { id: 'shore', name: 'Shore party', blurb: 'Stakes your claim to 3 nearby tiles that will dry at the next Sea Fall.' },
    { id: 'garrison', name: 'Garrison', blurb: 'A unit of foot soldiers stands guard at once.' }
  ]),
  perks: by([
    { id: 'stake', name: 'Surveyors', text: 'Staking shoreline costs you half as much.' },
    { id: 'settle', name: 'Open roads', text: 'Settlers cost you a quarter less industry.' },
    { id: 'mend', name: 'Field camps', text: 'Your units heal 2 more health each turn.' },
    { id: 'trade', name: 'Merchant houses', text: 'Each trade deal pays you 2 more gold a turn.' },
    { id: 'study', name: 'Libraries', text: 'Your research costs a tenth less.' },
    { id: 'buy', name: 'Paid crews', text: 'Buying things costs you a fifth less gold.' }
  ]),
  ambitions: by([ // count: total holds the whole amount, gain counts from the moment you choose
    { id: 'explore', name: 'Know the land', text: 'Explore {n} new tiles.', what: 'explored', gain: true, need: 90, ages: [0, 0], perk: 'settle' },
    { id: 'settle', name: 'Put down roots', text: 'Hold {n} cities.', what: 'cities', need: 3, ages: [0, 0], perk: 'buy' },
    { id: 'shoreline', name: 'First on the shore', text: 'Lead the claim on {n} tiles of the next shoreline.', what: 'leading', need: 16, ages: [0, 0], perk: 'stake' },
    { id: 'salvage', name: 'Search the ruins', text: 'Search {n} ruins or shipwrecks.', what: 'loot', gain: true, need: 4, ages: [0, 1], perk: 'study' },
    { id: 'build', name: 'Builders', text: 'Finish {n} buildings.', what: 'built', gain: true, need: 5, ages: [0, 1], perk: 'buy' },
    { id: 'seabed', name: 'Masters of the seabed', text: 'Hold {n} tiles of bared land.', what: 'bared', need: 30, ages: [1, 2], perk: 'stake' },
    { id: 'trade', name: 'Trading partners', text: 'Hold trade deals with {n} empires at once.', what: 'trades', need: 2, ages: [1, 3], perk: 'trade' },
    { id: 'battle', name: 'Prove your army', text: 'Win {n} battles.', what: 'wins', gain: true, need: 3, ages: [1, 3], perk: 'mend' },
    { id: 'learn', name: 'Age of learning', text: 'Finish {n} pieces of research.', what: 'done', gain: true, need: 4, ages: [1, 2], perk: 'study' },
    { id: 'grow', name: 'Great cities', text: 'Reach {n} citizens in one city.', what: 'biggest', need: 9, ages: [1, 2], salt: 90 },
    { id: 'spread', name: 'A wide realm', text: 'Hold {n} cities.', what: 'cities', need: 7, ages: [1, 2], salt: 70 },
    { id: 'stakes', name: 'Hold the line', text: 'Win {n} staked tiles at a Sea Fall.', what: 'won', gain: true, need: 5, ages: [1, 2], perk: 'stake' },
    { id: 'army', name: 'Standing army', text: 'Command {n} fighting units.', what: 'army', need: 9, ages: [2, 3], perk: 'mend' },
    { id: 'wealth', name: 'Full treasury', text: 'Hold {n} gold at once.', what: 'gold', need: 250, ages: [2, 3], lore: 90 },
    { id: 'wonder', name: 'Something lasting', text: 'Finish {n} great work.', what: 'works', gain: true, need: 1, ages: [2, 3], salt: 120 },
    { id: 'people', name: 'A full country', text: 'Reach {n} citizens in all.', what: 'people', need: 60, ages: [3, 3], salt: 120 }
  ]),
  events: by([ // when: turn (any time), start (early), ruin, wreck, meet, fall. Everything in `do` is shown to the player as it is.
    { id: 'survivors', when: 'start', title: 'Smoke on the ridge', text: 'A few families have lived on the high ground since before the flood. They ask to join you.', choices: [{ text: 'Bring them into {city}', do: { pop: 1, food: -4 } }, { text: 'Trade with them and move on', do: { salt: 22 } }, { text: 'Ask what they have seen', do: { reveal: 5 } }] },
    { id: 'seedstore', when: 'start', title: 'Sealed jars', text: 'Your people dig up jars of seed grain, dry and unspoiled. There is enough to plant or to eat, not both.', choices: [{ text: 'Plant it', do: { boon: ['food', 2, 10] } }, { text: 'Eat well now', do: { food: 12 } }] },
    { id: 'oldwall', when: 'start', title: 'A wall in the grass', text: 'A long stone wall runs beside {city}. It once kept out the sea.', choices: [{ text: 'Break it up for stone', do: { work: 18 } }, { text: 'Study how it was built', do: { lore: 14 } }] },
    { id: 'lowtide', when: 'start', title: 'The lowest tide yet', text: 'For one morning the water drew back further than anyone remembers. Your people walked out and saw what lies beneath.', choices: [{ text: 'Mark the ground as yours', do: { stake: 3 } }, { text: 'Gather what the tide left', do: { salt: 20 } }] },
    { id: 'pilot', when: 'start', title: 'The old pilot', text: 'A blind pilot knows these waters by the sound of the waves. She will guide you, for a price.', choices: [{ text: 'Pay her', do: { salt: -12, reveal: 8 } }, { text: 'Listen to her stories', do: { lore: 8 } }] },
    { id: 'twohills', when: 'start', title: 'Two hills', text: 'The people of {city} cannot agree where the next street should go.', choices: [{ text: 'Down to the water', do: { boon: ['salt', 2, 12] } }, { text: 'Up to the woods', do: { boon: ['work', 2, 10] } }] },
    { id: 'coldspring', when: 'start', title: 'Clear water', text: 'A spring has broken through the rock above {city}.', choices: [{ text: 'Dig a channel to the fields', do: { work: -6, boon: ['food', 3, 10] } }, { text: 'Leave it as it is', do: { food: 6 } }] },
    { id: 'archiveroom', when: 'ruin', title: 'A room of tablets', text: 'Behind a fallen door, shelves of clay tablets stand in rows. Many are cracked, and the roof will not hold long.', choices: [{ text: 'Carry out all you can', do: { lore: 24, hurt: 3 } }, { text: 'Take the nearest shelf', do: { lore: 12 } }] },
    { id: 'mosaic', when: 'ruin', title: 'The floor map', text: 'A mosaic floor shows a coastline no one living has seen. It may be this one, before the water.', choices: [{ text: 'Copy the map', do: { reveal: 9 } }, { text: 'Prise up the gold tiles', do: { salt: 30 } }] },
    { id: 'cistern', when: 'ruin', title: 'The great cistern', text: 'Under the ruin lies a stone cistern as large as a hall, still half full of rain.', choices: [{ text: 'Pipe it to {city}', do: { salt: -10, boon: ['food', 3, 15] } }, { text: 'Use the cut stone', do: { work: 20 } }] },
    { id: 'names', when: 'ruin', title: 'A wall of names', text: 'Thousands of names are carved here, and some belong to families in {city}.', choices: [{ text: 'Let the families come and stay', do: { pop: 1 } }, { text: 'Record the names and learn the script', do: { lore: 18 } }] },
    { id: 'workshopruin', when: 'ruin', title: 'Tools on the bench', text: 'A workshop lies exactly as it was left, with the tools still in a row.', choices: [{ text: 'Put the tools to use', do: { boon: ['work', 2, 14] } }, { text: 'Take them apart to see how they work', do: { lore: 18 } }] },
    { id: 'squatters', when: 'ruin', title: 'Someone lives here', text: 'The ruin is home to a band of fighters who answer to nobody.', choices: [{ text: 'Hire them', do: { salt: -18, unit: 'spear' } }, { text: 'Drive them off', do: { hurt: 4, salt: 25 } }, { text: 'Leave them in peace', do: { lore: 6 } }] },
    { id: 'strongbox', when: 'wreck', title: 'The strongbox', text: 'A strongbox is wedged under the ribs of the ship. The timbers groan when anyone touches it.', choices: [{ text: 'Pull it free', do: { salt: 42, hurt: 4 } }, { text: 'Take the loose cargo', do: { salt: 20 } }] },
    { id: 'hull', when: 'wreck', title: 'A sound hull', text: 'The ship is older than the flood, yet her timbers are still good.', choices: [{ text: 'Haul the timber to {city}', do: { work: 22 } }, { text: 'Learn her lines', do: { lore: 16 } }] },
    { id: 'chartroom', when: 'wreck', title: 'The captain\'s charts', text: 'The charts show the sea floor in fine detail, sounding by sounding.', choices: [{ text: 'Use them to claim the shore', do: { stake: 4 } }, { text: 'Sell them to merchants', do: { salt: 28 } }] },
    { id: 'cargo', when: 'wreck', title: 'Sealed cargo', text: 'The hold is packed with grain in wax-sealed jars and bolts of ruined cloth.', choices: [{ text: 'Send the grain to {city}', do: { food: 14 } }, { text: 'Sell it where it lies', do: { salt: 24 } }] },
    { id: 'gifts', when: 'meet', title: 'First words', text: 'Envoys from the {rival} wait at the edge of your camp. Both sides are unsure what to say.', choices: [{ text: 'Offer a generous gift', do: { salt: -15, mood: 16 } }, { text: 'Share a meal', do: { food: -5, mood: 8 } }, { text: 'Show them your soldiers', do: { mood: -8, lore: 10 } }] },
    { id: 'interpreter', when: 'meet', title: 'The interpreter', text: 'A trader who speaks both languages offers to stay and teach.', choices: [{ text: 'Learn how the {rival} build', do: { lore: 16 } }, { text: 'Learn how they trade', do: { salt: 14, mood: 5 } }] },
    { id: 'sharedshore', when: 'meet', title: 'A line in the sand', text: 'The {rival} suggest agreeing now who may work the shore between you.', choices: [{ text: 'Agree, and keep back', do: { mood: 14, salt: -6 } }, { text: 'Refuse, and mark it first', do: { mood: -10, stake: 3 } }] },
    { id: 'drownedtown', when: 'fall', title: 'Streets under the mud', text: 'The falling sea has uncovered a whole town. Roofs stand out of the silt.', choices: [{ text: 'Settle people there', do: { salt: -15, pop: 1 } }, { text: 'Take the stone', do: { work: 26 } }, { text: 'Search the houses', do: { lore: 20 } }] },
    { id: 'strandedfish', when: 'fall', title: 'Pools full of fish', text: 'Thousands of fish are trapped in pools that will be dry within days.', choices: [{ text: 'Feast', do: { food: 16 } }, { text: 'Salt them and sell them', do: { salt: 28 } }] },
    { id: 'bones', when: 'fall', title: 'Bones of a giant', text: 'The mud has given up the bones of a creature longer than any ship.', choices: [{ text: 'Let scholars study it', do: { lore: 24 } }, { text: 'Charge visitors to see it', do: { boon: ['salt', 3, 12] } }] },
    { id: 'saltwind', when: 'fall', title: 'Salt on the wind', text: 'Dry salt from the new land is blowing across the fields of {city}.', choices: [{ text: 'Cover the fields', do: { salt: -14, boon: ['food', 1, 12] } }, { text: 'Collect the salt', do: { food: -6, salt: 26 } }] },
    { id: 'oldroad', when: 'fall', title: 'A road from the sea', text: 'A paved road climbs out of the mud and stops at {city}. No one knows where it once led.', choices: [{ text: 'Follow it', do: { reveal: 8 } }, { text: 'Repair it for trade', do: { work: -10, boon: ['salt', 3, 15] } }] },
    { id: 'inventor', when: 'turn', title: 'The water wheel', text: 'A young builder has made a wheel that turns with the stream. It might be useful, or it might not last.', choices: [{ text: 'Build ten of them', do: { salt: -18, boon: ['work', 3, 14] } }, { text: 'Study the first one', do: { lore: 12 } }] },
    { id: 'merchants', when: 'turn', title: 'Merchants at the gate', text: 'A caravan offers a good price for the food in your stores.', choices: [{ text: 'Sell', do: { food: -10, salt: 30 } }, { text: 'Buy their tools instead', do: { salt: -16, work: 22 } }, { text: 'Send them on their way', do: {} }] },
    { id: 'deserters', when: 'turn', title: 'Soldiers without a flag', text: 'A company of soldiers asks for bread and somewhere to belong.', choices: [{ text: 'Take them in', do: { food: -8, unit: 'spear' } }, { text: 'Settle them as farmers', do: { salt: -14, pop: 1 } }, { text: 'Turn them away', do: { lore: 4 } }] },
    { id: 'quake', when: 'turn', title: 'The ground moves', text: 'A tremor has cracked walls across {city}, and opened a seam of ore.', choices: [{ text: 'Repair first', do: { work: -10, food: 8 } }, { text: 'Mine the seam', do: { boon: ['salt', 3, 10], food: -6 } }] },
    { id: 'teacher', when: 'turn', title: 'The travelling teacher', text: 'A famous teacher will stay in one of your cities if you can keep her.', choices: [{ text: 'Give her a house and a hall', do: { salt: -20, boon: ['lore', 3, 14] } }, { text: 'Ask her for one lecture', do: { lore: 12 } }] },
    { id: 'surveycrew', when: 'turn', title: 'Restless surveyors', text: 'Your surveyors have measured the shallows and are sure of their figures. They want to act on them.', choices: [{ text: 'Send them out with markers', do: { salt: -10, stake: 4 } }, { text: 'Write the figures down', do: { lore: 12 } }] },
    { id: 'orchard', when: 'turn', title: 'Wild orchard', text: 'Fruit trees have spread over the slopes near {city} with nobody to tend them.', choices: [{ text: 'Tend them', do: { work: -8, boon: ['food', 2, 18] } }, { text: 'Cut them for timber', do: { work: 16 } }] },
    { id: 'lights', when: 'turn', title: 'Lights offshore', text: 'For three nights, lights have moved on the water where no ship should be.', choices: [{ text: 'Send someone to look', do: { salt: -8, reveal: 7 } }, { text: 'Post more guards', do: { work: -8, unit: 'spear' } }] }
  ]),
  // what each empire admires or resents in you, and what it may come to ask for
  habits: {
    crimson: { text: 'Respects a strong army and looks down on a weak one.', key: 'army', demand: 'salt' },
    jade: { text: 'Admires anyone who knows more than they do.', key: 'learned', demand: 'lore' },
    gold: { text: 'Warms to everyone who trades, with them or with others.', key: 'trader', demand: 'salt' },
    azure: { text: 'Wants the open sea to itself and dislikes rival warships.', key: 'fleet', demand: 'stakes' },
    persia: { text: 'Trusts a full treasury and doubts an empty one.', key: 'rich', demand: 'salt' },
    mongol: { text: 'Scorns people who hide behind City Walls.', key: 'walls', demand: 'food' },
    inca: { text: 'Believes high ground is theirs and resents cities built on it.', key: 'heights', demand: 'food' },
    aztec: { text: 'Honours those who are fighting a common enemy.', key: 'ally', demand: 'stakes' },
    ottoman: { text: 'Admires empires that build a great deal.', key: 'builder', demand: 'salt' },
    han: { text: 'Values order and dislikes anyone at war.', key: 'peace', demand: 'lore' },
    aksum: { text: 'Likes empires with many Harbours.', key: 'ports', demand: 'stakes' },
    egypt: { text: 'Counts bared seabed as theirs and envies anyone with more.', key: 'seabed', demand: 'food' }
  },
  // what the sea uncovers can make research cheaper
  spurs: {
    drainage: { bed: null, text: 'Costs a third less once you hold bared seabed.' },
    saltmaking: { bed: 'saltpan', text: 'Costs a third less once you hold a bared salt flat.' },
    medicine: { bed: 'kelpbed', text: 'Costs a third less once you hold a bared kelp bed.' },
    riding: { bed: 'silt', text: 'Costs a third less once you hold a bared silt plain.' },
    domes: { bed: 'reef', text: 'Costs a third less once you hold a bared reef.' }
  },
  offers: by([
    { id: 'trade', name: 'Trade deal', blurb: 'Both sides earn gold every turn for 20 turns.', turns: 20 },
    { id: 'open', name: 'Open borders', blurb: 'Both sides may cross each other\'s land for 20 turns.', turns: 20 },
    { id: 'gift', name: 'Send 20 gold', blurb: 'Improves how they see you.', cost: 20 },
    { id: 'truce', name: 'Truce', blurb: 'Ends the war. Neither side may attack for 10 turns.', turns: 10 },
    { id: 'shore', name: 'Shore pact', blurb: 'For 15 turns neither side may stake shoreline the other is leading.', turns: 15 },
    { id: 'demand', name: 'Demand', blurb: 'Agree and they will think better of you. Refuse and they will remember it.', rivalOnly: true },
    { id: 'war', name: 'Declare war', blurb: 'Cancels every deal between you and lets both sides attack.' }
  ]),
  abilities: { roadMove: 1, armyCost: 0.88, shipMove: 1, shipAttack: 1.25, coastGold: 2, groundGold: 2, chargeMin: 3, charge: 1.25, fort: 1.4, fortGap: 3, legion: 1.25, port: 1.3, flood: 1.3, steppeFood: 1, terraceFood: 2, terraceWork: 1, lakeFood: 2, siegeCost: 0.7, wallGold: 2, studyOff: 0.03, studyMax: 0.3, metGold: 1, floodTurns: 1, siltFood: 1, siltGold: 1, waterFood: 1, canalCost: 15, dealGold: 4, marketLore: 5 },
  tune: { giftMemory: 10, closing: 58, pressFrom: 17, peaceWait: 5, refuseWait: 12, workFloor: 3, spoils: 60, shoreFrom: 6, stakeReach: 4, stakeMax: 2, stakeBase: 6, stakeStep: 4, supply: 4, supplyFor: 6, spurOff: 0.35, startLore: 8, eat: 2, growBase: 8, growPer: 4, growCurve: 0.7, bareClaim: 3, newLandSite: 3, capitalLoot: 120, bareGold: 4, wonGold: 14, wonLore: 7, canalFood: 4, canalWork: 4, canalGold: 3, stakeCrowd: 3, bareLore: 2, coastSite: 9, startSalt: 40, tradeGold: 3, townUpkeep: 0.8, townCrowd: 0.42, settlerStep: 5, freeUnits: 2, unitsPerTown: 1, armyCrowd: 0.06, buyBase: 10, buyRate: 2, townHp: 16, wallHp: 8, townMend: 2,
    power: { pop: 3, land: 1, newLand: 5, held: 6, tier: 3, great: 20, gate: 10, home: 20 } }
};
const A = DATA.abilities, T = DATA.tune, W0 = 30, H0 = 22, GOODS = ['food', 'work', 'salt', 'lore'], LEANS = ['balanced', 'food', 'work', 'salt', 'lore'];
const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);

// every empire's own version of every unit, merged once
const TROOPS = {}; for (const p in DATA.peoples) { TROOPS[p] = {}; for (const k in DATA.units) { const g = DATA.signature[p], own = g && g.base === k; TROOPS[p][k] = Object.assign({}, DATA.units[k], own ? g : null, { id: k, signature: !!own }); } }
const kindOf = (s, p, k) => TROOPS[s.players[p].people][k];
const info = (s, u) => TROOPS[s.players[u.owner].people][u.kind];
const isFoot = k => DATA.units[k].land && !DATA.units[k].sea;
const reachTo = (d, city) => city && d.cityRange || d.range;

for (const k in DATA.habits) { DATA.peoples[k].habit = DATA.habits[k]; }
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
    tiles.push({ elev: e, ground, bed, find: null, owner: -1, town: null, bared: 0, by: null, fort: null });
  }
  for (const st of site) {                                            // fair starts: similar good ground close to each
    tiles[st].ground = 'scrub';
    for (let dy = 1; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {  // the camera looks from the south: no mountain may hide the first settlers
      const x = st % W0 + dx, y = ((st / W0) | 0) + dy, q = x >= 0 && x < W0 && y < H0 ? tiles[y * W0 + x] : null;
      if (q && q.ground === 'crag') { q.ground = 'scrub'; q.elev = Math.min(2, q.elev); }
    }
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
  for (const st of site) { // things to find on foot in the first turns
    const f = flood(st, q => tiles[q].elev >= 0 && tiles[q].ground !== 'crag'), wants = ['ruin', 'wreck', 'ruin', 'wreck', 'ruin'], got = [];
    for (const gap of [3, 2, 1]) for (const i of f.list) {
      if (got.length >= wants.length) break; const d = dist(i, st), id = wants[got.length]; if (d < 2 || d > (gap === 1 ? 7 : 5) || tiles[i].find || got.some(j => dist(i, j) < gap) || (gap > 1 && id === 'wreck' && !NB[i].some(j => tiles[j].elev < 0))) continue;
      tiles[i].find = id; got.push(i);
    }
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
function claim(s, t) { for (const i of near(t.i, radius(t))) { const q = s.tiles[i]; if (q.owner < 0 || i === t.i || (q.owner === t.owner && q.by === null)) { q.owner = t.owner; q.by = t.id; } } }
function harbourState(s, t) { return !t.has.includes('harbour') ? 'none' : (t.answer === 'channel' || touches(s, t.i, s.sea)) ? 'live' : 'dry'; }

// ---------------------------------------------------------------- sight
function look(s, p, ev) {
  const seen = s.players[p].seen;
  for (let i = 0; i < N; i++) if (seen[i] === 2) seen[i] = 1;
  for (const t of s.towns) if (t.owner === p) for (const i of near(t.i, Math.max(2, radius(t) + 1))) seen[i] = 2;
  for (const u of s.units) if (u.owner === p) for (const i of near(u.i, info(s, u).sight)) seen[i] = 2;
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
  const f = q.find && q.elev >= s.sea && DATA.finds[q.find].yields; if (f) { y[0] += f.food || 0; y[1] += f.work || 0; y[2] += f.salt || 0; }
  const e = s.players[t.owner].people;
  if (e === 'mongol' && g === 'scrub') y[0] += A.steppeFood;
  if (e === 'inca' && g === 'crag') { y[0] += A.terraceFood; y[1] += A.terraceWork; }
  if (e === 'aztec' && sea && dist(t.i, i) === 1) y[0] += A.lakeFood;
  if (e === 'egypt' && g === 'silt') { y[0] += A.siltFood; y[2] += A.siltGold; }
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
  for (const b of t.boons) if (b.until >= s.turn) base[GOODS.indexOf(b.g)] += b.n;
  if (t.start === 'quarry') base[1]++; if (t.start === 'fishing' && touches(s, t.i, lv)) base[0]++;
  if (t.has.includes('school')) base[3] += t.pop >> 1;
  if (t.has.includes('tower')) for (const i of near(t.i, radius(t))) if (s.tiles[i].by === t.id && s.tiles[i].ground === 'crag') base[3]++;
  if (t.has.includes('market') && is(s, t.owner, 'gold')) base[3] += A.marketLore;
  if (t.has.includes('market')) base[2] += 2 * s.players[t.owner].deals.filter(d => d.type === 'trade').length;
  if (t.has.includes('harbour') && (t.answer === 'channel' || touches(s, t.i, lv))) base[2] += 3 + (is(s, t.owner, 'aksum') ? A.metGold * s.players[t.owner].met.length : 0);
  if (t.has.includes('walls') && is(s, t.owner, 'ottoman')) base[2] += A.wallGold;
  if (touches(s, t.i, lv) || t.answer === 'channel') { base[0]++; base[2] += 2 + (is(s, t.owner, 'azure') ? A.coastGold : 0); }   // a city on the sea fishes and trades
  if (t.answer && is(s, t.owner, 'jade')) base[0] += A.waterFood;
  if (t.answer === 'dig') base[1] += 2;
  if (t.answer === 'channel' && t.has.includes('harbour')) { base[0] += T.canalFood; base[1] += T.canalWork; base[2] += T.canalGold; }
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
  out[1] = Math.max(out[1], T.workFloor + (t.pop >> 2) + t.boons.reduce((a, b) => a + (b.g === 'work' && b.until >= s.turn ? b.n : 0), 0));   // no city falls idle once its supplies run out
  const m = t.owner === s.you ? 1 : DATA.levels[s.level].yield;
  return { food: out[0], work: m === 1 ? out[1] : Math.max(1, Math.round(out[1] * m)), salt: m === 1 ? out[2] : Math.round(out[2] * m), lore: t.owner === s.you ? out[3] : Math.max(1, Math.round(out[3] * DATA.levels[s.level].lore)), worked };
}
function yields(s, id) { const t = townOf(s, id); return t ? townYield(s, t) : { food: 0, work: 0, salt: 0, lore: 0, worked: [] }; }
const tradeGold = (s, p) => T.tradeGold + (knows(s, p, 'trade') ? 2 : 0) + (is(s, p, 'gold') ? A.dealGold : 0) + (perk(s, p, 'trade') ? 2 : 0);
const perk = (s, p, id) => s.players[p].perks.includes(id);
function income(s, p) {
  if (!s.players[p]) return { salt: 0, lore: 0 };
  let made = 0, lore = 0, n = 0; for (const t of s.towns) if (t.owner === p) { const y = townYield(s, t); made += y.salt; lore += y.lore; n++; }
  const us = unitsOf(s, p).filter(u => !info(s, u).civil).length, trade = s.players[p].deals.filter(d => d.type === 'trade').length * tradeGold(s, p);
  const over = Math.max(0, us - T.freeUnits - n * T.unitsPerTown), upkeep = over + Math.floor(over * over * T.armyCrowd), m = Math.max(0, n - 1), towns = Math.floor(m * T.townUpkeep + m * m * T.townCrowd);
  let kinds = 0; if (is(s, p, 'persia')) { const k = new Set(); for (const q of s.tiles) if (q.owner === p && q.elev >= s.sea) k.add(q.ground); kinds = k.size * A.groundGold; }
  return { salt: made + trade + kinds - upkeep - towns, lore, parts: { cities: made, trade, treasury: kinds, units: -upkeep, spread: -towns } };
}
function standing(s) {
  const P = T.power, land = s.players.map(() => 0); for (const t of s.tiles) if (t.owner >= 0 && t.elev >= s.sea) land[t.owner] += t.elev < 0 ? P.newLand : P.land;
  return s.players.map(pl => {
    const parts = { people: 0, land: land[pl.id] + pl.tally.won * P.held, crafts: 0, works: 0, homes: 0 };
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
  if (d.trait === 'canoe' && !sea) return q.elev < 0 && q.town === null && q.ground !== 'crag' && (q.owner < 0 || q.owner === u.owner || s.tiles[from].owner === q.owner || atWar(s, u.owner, q.owner) || deal(s, u.owner, q.owner, 'open')) ? 1 : 0;
  if (sea ? !d.sea || (d.trait === 'marine' && q.ground !== 'shallow') : !d.land) return 0;
  if (q.town !== null && townOf(s, q.town).owner !== u.owner) return 0;
  if (!sea && q.owner >= 0 && q.owner !== u.owner && !d.scout && s.tiles[from].owner !== q.owner && !atWar(s, u.owner, q.owner) && !deal(s, u.owner, q.owner, 'open')) return 0;
  if (sea || d.trait === 'runner') return 1;
  if (q.ground === 'crag') return knows(s, u.owner, 'roads') || is(s, u.owner, 'inca') ? 2 : 0;
  if (q.ground === 'mud') return u.kind === 'strider' || u.kind === 'barge' || d.trait === 'flood' || knows(s, u.owner, 'drainage') ? 1 : 2;
  return DATA.ground[q.ground].move;
}
const bared = (s, i) => s.tiles[i].elev < 0 && s.tiles[i].elev >= s.sea;       // land that was seabed when the game began
const is = (s, p, people) => s.players[p].people === people;
function maxMoves(s, u) { // full moves for a unit starting its turn where it stands
  const d = info(s, u), foot = isFoot(u.kind); if (u.beached) return 1; const c = foot && workOwner(s, 'causeway');
  return d.moves + (c && c.owner === u.owner ? 1 : 0) + (foot && is(s, u.owner, 'crimson') && s.tiles[u.i].owner === u.owner ? A.roadMove : 0) + (d.trait === 'flood' && bared(s, u.i) ? 1 : 0)
    + (d.land && d.trait !== 'runner' && is(s, u.owner, 'inca') && NB[u.i].some(j => { const q = unitAt(s, j); return q && q.owner === u.owner && q.kind === 'wader'; }) ? 1 : 0)
    + (d.sea && !d.land && is(s, u.owner, 'azure') ? A.shipMove : 0);
}
const fullMoves = (s, u) => u.beached ? 1 : u.top || maxMoves(s, u);          // what it had when this turn began
/** Tiles this unit can stop on this turn, with moves left on arrival. A rested unit can always take one step. */
function reachOf(s, u, occ) {
  const d = info(s, u), out = {}; if (u.moves <= 0) return out;
  occ = occ || occupancy(s); const seen = s.players[u.owner].seen, left = new Map([[u.i, u.moves]]), full = u.moves >= fullMoves(s, u), q = [u.i];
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
  occ = occ || occupancy(s); const d = info(s, u), known = s.players[u.owner].seen;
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
  const d = info(s, u), occ = occupancy(s), done = [u.i], fresh = u.moves >= fullMoves(s, u), seen = s.players[u.owner].seen; let left = u.moves, stop = 0, leftAt = left;
  for (let k = 1; k < route.length; k++) {
    const j = route[k], c = stepCost(s, u, d, route[k - 1], j, occ);
    if (!c || left <= 0 || (left < c && !(fresh && k === 1))) break;
    left = Math.max(0, left - c); done.push(j);
    if (occ[j] < 0) { stop = k; leftAt = left; }
    let hot = false; for (const n of near(j, d.sight)) { if (seen[n] !== 2) seen[n] = 2; if (occ[n] >= 0 && atWar(s, u.owner, occ[n]) && dist(n, j) <= 2) hot = true; }
    if (hot && u.order !== null && occ[j] < 0) { u.order = null; break; }                 // stop a long march when enemies are close
  }
  if (!stop) return [];
  const walked = done.slice(0, stop + 1); u.i = walked[stop]; u.ran = (u.ran || 0) + stop; u.moves = leftAt; u.asleep = false;
  if (u.beached && s.tiles[u.i].elev < s.sea) { u.beached = false; u.moves = 0; }
  ev.push({ type: 'move', unit: u.id, kind: u.kind, owner: u.owner, path: walked, seen: u.owner === s.you || walked.some(i => vis(s, i)) });
  const ft = s.tiles[u.i]; if (ft.fort !== null && ft.fort !== undefined && ft.fort !== u.owner && atWar(s, u.owner, ft.fort)) ft.fort = null;   // an enemy who takes the ground tears the fort down
  loot(s, u, ev); look(s, u.owner, ev);
  for (const pl of s.players) if (pl.id !== u.owner && pl.alive && !pl.met.includes(u.owner) && pl.seen[u.i] === 2) meetAll(s, pl.id, ev);
  return walked;
}
function loot(s, u, ev) {
  const q = s.tiles[u.i], f = q.find && DATA.finds[q.find]; if (!f || !f.once || q.elev < s.sea) return;
  const pl = s.players[u.owner], me = u.owner === s.you, who = info(s, u).name; q.find = null; pl.tally.loot++;
  if (me && s.turn - s.lastEvent > 2 && openEvent(s, [f.id], { i: u.i, unit: u.id }, ev)) return;
  const n = Math.round((f.once === 'salt' ? 25 + s.turn : 14 + s.turn * 0.7) * (me ? 1 : DATA.levels[s.level].find));
  if (f.once === 'salt') pl.salt += n; else pl.craft.stock += n;
  ev.push({ type: 'find', i: u.i, find: f.id, owner: u.owner, reward: { [f.once]: n }, seen: me, text: f.once === 'salt' ? `${who} recovered ${n} gold from a shipwreck.` : `${who} found ${n} knowledge in an old ruin.` });
}

// ---------------------------------------------------------------- defaults, peace, pressure and the record of play
/** Games saved by an earlier build lack these fields. */
function fill(s) {
  for (const pl of s.players) { if (!pl.scars) pl.scars = [0, 0, 0, 0]; if (!pl.waits) pl.waits = [0, 0, 0, 0]; if (pl.quarrel === undefined) pl.quarrel = null; if (pl.warnAt === undefined) pl.warnAt = -99; if (pl.pressed === undefined) pl.pressed = -99; }
  if (!s.story) s.story = { moments: [], shores: [] }; if (s.pressAt === undefined) s.pressAt = -99; return s;
}
/** Is there reason to talk of peace: time has passed, or something real has happened. */
const ripe = (s, a, b) => s.turn - s.players[a].warAt[b] >= T.peaceWait || s.players[a].scars[b] >= 25 || s.players[b].scars[a] >= 25;
/** How far ahead a is in its war with b. */
const edgeOf = (s, a, b) => { const x = might(s, a) + 6, y = might(s, b) + 6; return (s.players[b].scars[a] - s.players[a].scars[b]) * 0.6 + clamp((x - y) / Math.max(x, y), -1, 1) * 30; };
/** What the losing side pays for peace, or null when nobody is clearly losing. */
function termsFor(s, a, b) {
  const e = edgeOf(s, a, b); if (Math.abs(e) < 18) return null; const to = e > 0 ? a : b, payer = e > 0 ? b : a, o = { payer, to, salt: 0, tiles: [], town: null }, mine = townsOf(s, payer), theirs = townsOf(s, to), big = Math.abs(e);
  if (big >= 60 && mine.length > 2) { const t = mine.filter(q => q.cap < 0 && theirs.some(k => dist(k.i, q.i) <= 9)).sort((x, y) => x.pop - y.pop || x.id - y.id)[0]; if (t) { o.town = t.id; return o; } }
  if (big >= 38) o.tiles = s.tiles.map((q, i) => i).filter(i => s.tiles[i].owner === payer && s.tiles[i].town === null && !mine.some(t => dist(t.i, i) <= 1) && NB[i].some(j => s.tiles[j].owner === to)).slice(0, 5);
  o.salt = Math.min(s.players[payer].salt, Math.round((o.tiles.length ? 8 : 16) + s.turn * 0.5)); return o.salt || o.tiles.length ? o : null;
}
function termText(s, k) { const l = []; if (k.town !== null && townOf(s, k.town)) l.push(`the city of ${townOf(s, k.town).name}`); if (k.salt) l.push(`${k.salt} gold`); if (k.tiles.length) l.push(`${k.tiles.length} border tile${k.tiles.length > 1 ? 's' : ''}`); return l.join(' and '); }
const termBar = (s, k) => !k ? '' : s.players[k.payer].salt < k.salt ? (k.payer === s.you ? `You need ${k.salt} gold and have ${s.players[s.you].salt}.` : 'They can no longer pay.') : k.town !== null && !(townOf(s, k.town) && townOf(s, k.town).owner === k.payer) ? 'That city has changed hands.' : '';
function payTerms(s, k, ev) {
  if (!k) return; const A = s.players[k.payer], B = s.players[k.to]; A.salt -= k.salt; B.salt += k.salt; for (const i of k.tiles) if (s.tiles[i].owner === k.payer && s.tiles[i].town === null) { s.tiles[i].owner = k.to; s.tiles[i].by = null; }
  const t = k.town !== null && townOf(s, k.town); if (t) {
    for (const q of s.tiles) if (q.by === t.id) q.owner = k.to; t.owner = k.to; t.build = null; t.spare = 0; t.stranded = false; for (const u of s.units.slice()) if (u.owner === k.payer && u.i === t.i) { const h = room(s, townsOf(s, k.payer).sort((x, y) => dist(x.i, t.i) - dist(y.i, t.i))[0]); if (h && !info(s, u).sea) { u.i = h.i; u.order = null; } else kill(s, u); }
    ev.push({ type: 'note', text: `${t.name} now belongs to ${k.to === s.you ? 'you' : 'the ' + B.name}, as the price of peace.`, i: t.i, seen: k.to === s.you || k.payer === s.you });
  }
  for (const u of s.units) { const q = s.tiles[u.i]; if (q.owner >= 0 && q.owner !== u.owner) u.order = null; } look(s, k.payer, ev); look(s, k.to, ev);
}
/** Put a peace offer in front of the player, with its price written out. */
function askPeace(s, p, ev) {
  const me = s.you, pl = s.players[p], k = termsFor(s, p, me), what = k ? termText(s, k) : '';
  const text = !k ? `The ${pl.name} offers a truce.` : k.payer === me ? `The ${pl.name} will make peace if you hand over ${what}.` : `The ${pl.name} asks for peace and offers you ${what}.`;
  const o = { id: s.nextId++, from: p, type: 'truce', until: s.turn + 3, terms: k, text }; pl.waits[me] = Math.max(pl.waits[me], s.turn + 6); s.offers.push(o); ev.push({ type: 'offer', offer: o, seen: true });
}
function record(s, ev, when) { // the moments worth remembering when the game is over
  const L = s.story.moments, you = s.you, add = (text, i, w) => L.push({ w: w || 3, turn: when || s.turn, text, i: i === undefined || i === null ? null : i }), N0 = p => p === you ? 'You' : 'The ' + s.players[p].name, n0 = p => p === you ? 'you' : 'the ' + s.players[p].name;
  const known = p => p === you || s.players[you].met.includes(p);
  for (const e of ev) switch (e.type) {
    case 'found': if (e.owner === you) { const n = townsOf(s, you).length; if (n === 1) add(`You founded ${e.name}, your capital.`, e.i, 9); else add(`You founded ${e.name}.`, e.i, n === 2 || n === 5 ? 4 : 1); } break;
    case 'meet': if (e.a === you || e.b === you) add(`You met the ${s.players[e.p].name}.`, null, L.some(m => m.text.startsWith('You met')) ? 3 : 8); break;
    case 'war': if (e.seen && known(e.a) && known(e.b)) add(`${N0(e.a)} declared war on ${n0(e.b)}.`, null, e.a === you || e.b === you ? 8 : 1); break;
    case 'deal': if (e.seen && e.deal === 'truce') add(`${N0(e.a)} and ${n0(e.b)} made peace.`, null, 4); break;
    case 'capture': if (e.seen && known(e.by)) add(`${N0(e.by)} captured ${e.name}${e.capital ? ', a capital' : ''}.`, e.i, e.capital ? 9 : e.by === you || e.from === you ? 7 : 2); break;
    case 'bare': { const c = ev.find(x => x.type === 'claim' && x.p === you); add(`The sea fell and bared ${e.tiles.length} tiles. ${c ? `You gained ${c.tiles} of them.` : 'You gained none of them.'}`, e.tiles.length ? e.tiles[0] : null, c && c.tiles >= e.tiles.length * 0.3 ? 7 : 5); break; }
    case 'ambitiondone': if (e.done) add(`You achieved your ambition: ${e.name}.`, e.i, 5); break;
    case 'built': if (e.kind === 'work') { const w = DATA.works[e.id]; if ((w.great || w.gate) && known(e.owner)) add(`${e.owner === you ? 'You' : 'The ' + s.players[e.owner].name} finished ${w.name} in ${e.name}.`, e.i, e.owner === you ? 6 : w.gate ? 5 : 2); } break;
    case 'moved': if (e.seen && !L.some(m => m.text.endsWith('moved to the new shore.'))) add(`${e.name} moved to the new shore.`, e.i, 5); break;
    case 'over': add(`${N0(e.winner)} won ${{ gate: 'by completing the Sea Gate', capitals: 'by holding three capitals', fall: 'after your empire fell' }[e.how] || 'with the most Power'}.`, null, 10); break;
  }
  if (s.turn > 8 && s.lead >= 0 && !s.over) { const was = s.story.lead; if (was !== undefined && was !== s.lead && (was === you || s.lead === you) && known(was) && known(s.lead)) add(s.lead === you ? `You took the lead from the ${s.players[was].name}.` : `The ${s.players[s.lead].name} took the lead from you.`, null, 6); s.story.lead = s.lead; }
  if (L.length > 90) L.splice(1, L.length - 90);
}
const ground4 = s => s.tiles.map((q, i) => q.elev < s.sea ? '.' : q.owner < 0 ? '-' : q.owner).join('');
const keepShore = s => { s.story.shores.push({ age: 1 - s.sea, turn: s.turn, sea: s.sea, map: ground4(s) }); };
/** At most eight moments, the weightiest first chosen, with none crowding the same few turns. */
function highlights(l) {
  const got = [], seen = {}; for (const m of l.map((m, n) => ({ m, n })).sort((a, b) => (b.m.w || 3) - (a.m.w || 3) || a.n - b.n)) {
    if (got.length >= 8) break; const kind = m.m.text.replace(/[0-9]+/g, '').slice(0, 9), close = got.filter(g => Math.abs(g.m.turn - m.m.turn) <= 3).length; if (close >= 2 || (seen[kind] || 0) >= 2) continue; seen[kind] = (seen[kind] || 0) + 1; got.push(m);
  }
  return got.sort((a, b) => a.m.turn - b.m.turn || a.n - b.n).map(({ m }) => ({ turn: m.turn, text: m.text, i: m.i }));
}
function story(s) {
  const k = s.story || { moments: [], shores: [] }, l = k.shores.slice(); if (!s.over) l.push({ age: 1 - s.sea, turn: s.turn, sea: s.sea, map: ground4(s) });
  return { winner: s.over ? s.over.winner : null, how: s.over ? s.over.how : null, moments: highlights(k.moments), shores: l.map(x => { const tiles = x.map.split('').map(c => c === '.' ? -2 : c === '-' ? -1 : +c); return { age: x.age, turn: x.turn, sea: x.sea, tiles, counts: s.players.map(p => tiles.filter(t => t === p.id).length) }; }) };
}

/** What the player expects to gain, for explaining a change. */
function expect(s) {
  if (!nextEbb(s) || s.turn < T.shoreFrom || s.over) return null; const p = s.you, m = shoreline(s, p), o = {}; for (const k in m) o[k] = leads(m[k]);
  return { sea: s.sea, by: o, stakes: JSON.parse(JSON.stringify(s.stakes)), seen: s.players[p].seen.slice(), units: s.units.map(u => ({ id: u.id, i: u.i, owner: u.owner, name: info(s, u).name, civil: !!info(s, u).civil })), towns: s.towns.map(t => ({ id: t.id, owner: t.owner, i: t.i })) };
}
function explain(s, was, ev) {
  if (!was || was.sea !== s.sea || s.over) return; const p = s.you, now = shoreline(s, p), groups = {};
  for (const k in was.by) {
    const i = +k, a = was.by[k], b = now[k] ? leads(now[k]) : s.tiles[i].owner >= 0 ? s.tiles[i].owner : -1; if (a === b || (a !== p && b !== p) || JSON.stringify(was.stakes[k] || null) !== JSON.stringify(s.stakes[k] || null)) continue;   // a new stake has its own event
    const lost = a === p, q = lost ? b : a; let why = '';
    for (const u of was.units) if (!u.civil && dist(u.i, i) <= 1) { const n = unitOf(s, u.id), gone = !n || dist(n.i, i) > 1; if (!gone || why) continue; if (lost && u.owner === p) why = n ? `Your ${u.name} moved away.` : `Your ${u.name} is gone.`; if (!lost && u.owner !== p && was.seen[u.i] === 2) why = `The ${s.players[u.owner].name}'s ${u.name} is no longer beside it.`; }
    if (!why) for (const u of s.units) { const d = info(s, u); if (d.civil || dist(u.i, i) > 1 || (lost ? u.owner === p || s.players[p].seen[u.i] !== 2 : u.owner !== p)) continue; const o = was.units.find(x => x.id === u.id); if (!o || dist(o.i, i) > 1 || (lost && was.seen[o.i] !== 2)) { why = lost ? `The ${s.players[u.owner].name} moved its ${d.name} beside it.` : `Your ${d.name} now stands beside it.`; break; } }
    if (!why) for (const t of s.towns) { const o = was.towns.find(x => x.id === t.id); if (dist(t.i, i) <= T.bareClaim && (!o || o.owner !== t.owner || o.i !== t.i || !was.seen[t.i]) && (lost ? t.owner !== p : t.owner === p)) { why = t.owner === p ? `${t.name} is close enough to claim it.` : `The ${s.players[t.owner].name} holds ${t.name} nearby.`; break; } }
    if (!why) why = lost ? 'Your nearest city no longer reaches it.' : 'No other empire has as strong a claim now.'; const key = why + lost + q; (groups[key] || (groups[key] = { lost, q, b, why, l: [] })).l.push(i);
  }
  for (const k in groups) { const g = groups[k], n = g.l.length; ev.push({ type: 'shore', i: g.l[0], tiles: g.l, change: g.lost ? 'lost' : 'gained', by: g.b, from: g.lost ? p : g.q, reason: g.why, text: `You ${g.lost ? 'lost' : 'gained'} the claim on ${n === 1 ? 'a shoreline tile' : n + ' shoreline tiles'}. ${g.why}`, seen: true }); }
}

// ---------------------------------------------------------------- the second age: rivals contest the leader's shore
const placeNear = (s, p, i) => { const t = foot(s, p, i); return t ? t.name : 'your land'; };
function aiPress(s, p, mind, lvl, ev) {
  const pl = s.players[p]; let k = pl.quarrel; if (k && (s.turn > k.until || k.sea !== s.sea || !s.players[k.with].alive || atWar(s, p, k.with))) k = pl.quarrel = null;
  if (k && k.asked) { if (s.offers.some(o => o.from === p && o.shore)) return; k.asked = false; if (k.bargain) { pl.quarrel = null; return; } menace(s, p, k, ev); }   // no answer is taken as a refusal
  if (k || s.turn < T.pressFrom || !nextEbb(s) || nextEbb(s) < 2 || s.turn - pl.pressed < lvl.gap || rnd(s) > lvl.press) return;
  const rank = standing(s).filter(z => s.players[z.p].alive).map(z => z.p), q = rank[0] === p ? rank[1] : rank[0]; if (q === undefined || !pl.met.includes(q) || atWar(s, p, q) || deal(s, p, q, 'shore')) return;
  if (q === s.you && (s.turn - s.pressAt < lvl.spare || s.offers.length)) return;
  const m = shoreline(s, p), near6 = i => townsOf(s, p).some(t => dist(t.i, i) <= 6), good = i => { const g = DATA.ground[s.tiles[i].bed]; return g.food + g.work + g.salt + g.lore; };
  const l = Object.keys(m).map(Number).filter(i => leads(m[i]) === q && near6(i)).sort((a, b) => good(b) + m[b][p] - good(a) - m[a][p] || a - b); if (!l.length) return;
  const tiles = l.filter(i => dist(i, l[0]) <= 2).slice(0, 3), n = tiles.length; pl.pressed = s.turn; pl.quarrel = k = { with: q, tiles, until: s.turn + 7, sea: s.sea, asked: false, bargain: false, ally: null };
  if (q !== s.you) { for (const i of tiles) if (!pl.vexed.includes(i)) pl.vexed.push(i); return; }
  s.pressAt = s.turn; const where = `${n === 1 ? 'the shoreline tile' : `${n} shoreline tiles`} near ${placeNear(s, q, l[0])}`, pay = 6 + n * 5 + Math.round(s.turn * 0.2), roll = rnd(s);
  const ally = s.turn < 20 ? null : s.players.find(x => x.id !== p && x.id !== q && x.alive && x.met.includes(q) && x.met.includes(p) && !atWar(s, x.id, p) && !atWar(s, x.id, q) && !deal(s, x.id, q, 'shore') && x.stance[q] < 15); let text;
  if (pl.salt >= pay && roll < 0.35) { k.bargain = true; text = `The ${pl.name} will pay you ${pay} gold to give up your claim on ${where}.`; }
  else if (ally && roll < 0.6) { k.ally = ally.id; text = `The ${pl.name} and the ${s.players[ally.id].name} together demand that you give up ${where}. Refuse and both will contest it.`; }
  else text = `The ${pl.name} wants ${where}. Refuse and it will move troops there.`;
  k.asked = true; const o = { id: s.nextId++, from: p, type: 'demand', until: s.turn + 3, ask: 'shore', shore: true, n: k.bargain ? pay : 0, tiles, i: tiles[0], with: k.ally, text }; s.offers.push(o); ev.push({ type: 'offer', offer: o, seen: true });
}
function menace(s, p, k, ev) { // a refused rival makes its claim on the ground
  const pl = s.players[p]; k.until = s.turn + 7; for (const x of [p, k.ally]) if (x !== null) for (const i of k.tiles) if (!s.players[x].vexed.includes(i)) s.players[x].vexed.push(i);
  if (k.with === s.you) ev.push({ type: 'threat', p, i: k.tiles[0], text: `The ${pl.name} is moving to take the shoreline near ${placeNear(s, k.with, k.tiles[0])}. A stake or a unit beside it will hold it.`, seen: true });
}
/** The player's answer to a shoreline demand. */
function answerShore(s, o, yes, ev) {
  const p = o.from, pl = s.players[p], me = s.you, k = pl.quarrel, live = o.tiles.filter(i => shoreTile(s, i) && s.tiles[i].owner < 0);
  if (yes) {
    if (o.n && pl.salt < o.n) return 'They can no longer pay.'; pl.salt -= o.n; s.players[me].salt += o.n;
    for (const i of live) { const v = s.stakes[i] || (s.stakes[i] = [0, 0, 0, 0]); v[me] = 0; for (let g = 0; g < 4 && leads(shoreline(s)[i] || [0, 0, 0, 0]) !== p; g++) v[p]++; }
    pl.quarrel = null; for (const x of [p, o.with]) if (x !== null) mood(s, x, me, o.n ? 5 : 14); ev.push({ type: 'note', text: `The ${pl.name} now leads the claim on ${live.length === 1 ? 'that tile' : 'those tiles'}, and thinks better of you.`, p, i: o.i, seen: true });
  } else { for (const x of [p, o.with]) if (x !== null && !o.n) mood(s, x, me, s.level === 'calm' ? -2 : -5); if (k) { k.asked = false; if (o.n) pl.quarrel = null; else menace(s, p, k, ev); } }
  refreshStance(s); return '';
}
/** March one unit to stand beside the disputed shore. True when this unit has its orders. */
function musterAt(s, p, u, d, ev) {
  const pl = s.players[p]; let k = pl.quarrel; if (!k || k.asked) { const y = s.players.find(x => x.alive && x.quarrel && !x.quarrel.asked && x.quarrel.ally === p); k = y ? y.quarrel : null; }
  if (!k || k.asked || k.bargain || k.sea !== s.sea || pl.war.length || d.civil || d.scout) return false; const by = i => k.tiles.some(t => dist(t, i) <= 1);
  if (unitsOf(s, p).some(x => x !== u && !info(s, x).civil && by(x.i))) return false; if (by(u.i)) return true;
  const sp = spread(s, u); let b = -1, bv = 14; for (const t of k.tiles) for (const j of near(t, 1)) if (!unitAt(s, j) && sp.cost[j] < bv) { bv = sp.cost[j]; b = j; }
  if (b < 0) return false; step(s, u, sp, b, ev); return true;
}

// ---------------------------------------------------------------- the shoreline: who gets the next new land
const shoreTile = (s, i) => s.tiles[i].elev === s.sea - 1 && nextEbb(s) > 0;
/** Claim strength of every empire on each unowned tile of the next shoreline. `p` limits it to what that empire can see. */
function shoreline(s, p) {
  const m = {}, seen = p === undefined ? null : s.players[p].seen, at = i => shoreTile(s, i) && s.tiles[i].owner < 0 && (!seen || seen[i]) ? m[i] || (m[i] = [0, 0, 0, 0]) : null;
  for (const t of s.towns) if (!seen || t.owner === p || seen[t.i]) for (const i of near(t.i, T.bareClaim)) { const v = at(i); if (v) v[t.owner] = Math.max(v[t.owner], T.bareClaim + 1 - dist(i, t.i)); }
  const held = {};
  for (const u of s.units) if (!info(s, u).civil && (!seen || u.owner === p || seen[u.i] === 2)) for (const i of near(u.i, 1)) { const v = at(i), k = i * 4 + u.owner; if (v && !held[k]) { held[k] = 1; v[u.owner] += 2; } }
  for (const k in s.stakes) { const v = at(+k); if (v) s.stakes[k].forEach((n, q) => { v[q] += n * 3; }); }
  return m;
}
/** Who leads: the strongest claim. A tie leaves the tile to nobody. */
const leads = v => { let b = -1, top = 0; v.forEach((n, q) => { if (n > top) { top = n; b = q; } else if (n === top) b = -1; }); return b; };
const stakeCost = (s, p, i) => { const all = (s.stakes[i] || []).reduce((a, n) => a + n, 0), mine = Object.values(s.stakes).reduce((a, v) => a + v[p], 0), c = T.stakeBase - s.sea * 2 + all * T.stakeStep + Math.floor(mine / T.stakeCrowd); return perk(s, p, 'stake') ? Math.ceil(c / 2) : c; };
function stakeBar(s, p, i, map) { // why this tile cannot be staked, or ''
  if (!idx(i) || !s.players[p].seen[i]) return 'Choose a shoreline tile you have explored.'; if (!nextEbb(s)) return 'The sea will not fall again.'; if (s.turn < T.shoreFrom) return `Staking opens on turn ${T.shoreFrom}.`;
  const q = s.tiles[i]; if (!shoreTile(s, i)) return 'That tile will not dry at the next Sea Fall.'; if (q.owner >= 0) return q.owner === p ? 'This is already inside your borders.' : `This is inside the ${s.players[q.owner].name}'s borders.`;
  if (!s.towns.some(t => t.owner === p && dist(t.i, i) <= T.stakeReach) && !s.units.some(u => u.owner === p && dist(u.i, i) <= 1)) return `You can stake within ${T.stakeReach} tiles of your cities, or beside one of your units.`;
  if (s.stakes[i] && s.stakes[i][p] >= T.stakeMax) return 'You have staked this tile as firmly as you can.';
  const v = (map || shoreline(s, p))[i], b = v ? leads(v) : -1; if (b >= 0 && b !== p && deal(s, p, b, 'shore')) return `Your shore pact with the ${s.players[b].name} protects this tile.`;
  const c = stakeCost(s, p, i); return s.players[p].salt < c ? `You need ${c} gold.` : '';
}
/** Put a marker down. Taking the lead from another empire offends it, and it will want the tile back. */
function plant(s, p, i, ev) {
  const was = shoreline(s)[i], from = was ? leads(was) : -1; (s.stakes[i] || (s.stakes[i] = [0, 0, 0, 0]))[p]++; const by = leads(shoreline(s)[i] || [0, 0, 0, 0]);
  if (from >= 0 && from !== p && by !== from) { const B = s.players[from]; B.shore[p] = Math.max(-16, B.shore[p] - 2); B.pushed[p]++; if (!B.vexed.includes(i)) B.vexed.push(i); if (B.vexed.length > 4) B.vexed.shift(); }
  const me = p === s.you, hit = from === s.you && by !== from;
  ev.push({ type: 'staked', i, p, by, from, lost: hit, seen: me || hit, text: me ? (by === p ? 'You lead this claim. Hold it until the sea falls and the land is ready at once and worth more gold, knowledge and Power.' : 'You staked this tile. Another empire still has as strong a claim.') : `The ${s.players[p].name} staked shoreline you were set to gain.` });
}
/** Up to n nearby shoreline tiles worth a free stake, best first. */
function freeStakes(s, p, c, n) {
  const m = shoreline(s, p), seen = s.players[p].seen;
  return near(c, 4).filter(i => seen[i] && shoreTile(s, i) && s.tiles[i].owner < 0 && !(s.stakes[i] && s.stakes[i][p] >= T.stakeMax)).map(i => [(m[i] && leads(m[i]) === p ? 6 : 0) + dist(i, c), i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, n).map(e => e[1]);
}
/** The next shoreline as the player knows it. by -1: nobody, or a tie. */
function claims(s) {
  if (!nextEbb(s)) return []; const p = s.you, seen = s.players[p].seen, m = shoreline(s, p), o = [];
  for (let i = 0; i < N; i++) if (seen[i] && shoreTile(s, i) && (s.turn >= T.shoreFrom || (s.stakes[i] && s.stakes[i][p]))) {   // before staking opens, only your own markers show
    const own = s.tiles[i].owner, v = m[i] || [0, 0, 0, 0], by = own >= 0 ? own : leads(v), why = stakeBar(s, p, i, m);
    o.push({ i, by, rivals: own >= 0 ? [] : [0, 1, 2, 3].filter(q => q !== by && v[q] > 0), strength: own >= 0 ? 9 : Math.max(...v), mine: own === p ? 9 : v[p], held: own >= 0, staked: s.stakes[i] ? s.stakes[i].slice() : null, stakeCost: stakeCost(s, p, i), ok: !why, why });
  }
  return o;
}
function aiStake(s, p, mind, lvl, ev) {
  if (!nextEbb(s) || s.turn < T.shoreFrom) return; const pl = s.players[p], inc = income(s, p).salt; let tries = Math.floor(lvl.stake + rnd(s));
  while (tries-- > 0) {
    const keep = 8 + (inc < 0 ? -inc * 5 : 0), m = shoreline(s, p); let b = -1, bv = 0;
    for (const k in m) {
      const i = +k, v = m[k], by = leads(v); if (by === p) continue; const angry = pl.vexed.includes(i); if (by >= 0 && !angry && pl.stance[by] > 25 && mind.war < 0.5) continue;
      if (v[p] + 3 <= Math.max(...v.filter((n, q) => q !== p)) || pl.salt - stakeCost(s, p, i) < keep || stakeBar(s, p, i, m)) continue;
      const g = DATA.ground[s.tiles[i].bed], w = g.food + g.work + g.salt + g.lore + v[p] + (angry ? 8 : 0) + (by >= 0 ? 1.5 : 0) + (by >= 0 && by === s.lead ? 2 : 0) - stakeCost(s, p, i) * 0.2; if (w > bv) { bv = w; b = i; }
    }
    if (b < 0) return; go(s, p, { type: 'stake', to: b }, ev);
  }
}

// ---------------------------------------------------------------- discoveries
const swell = (s, n) => Math.sign(n) * Math.round(Math.abs(n) * (1 + s.turn / 40));
const SCALED = { food: 'food', work: 'industry', salt: 'gold', lore: 'knowledge' };
const foot = (s, p, i) => { const l = townsOf(s, p); return l.length ? l.reduce((a, t) => dist(t.i, i) < dist(a.i, i) ? t : a) : null; };
function effectText(s, p, c, d) {
  const o = [], t = townOf(s, c.town), n = v => (v > 0 ? '+' : '-') + Math.abs(v), where = t ? t.name : 'your city';
  for (const g in SCALED) if (d[g]) o.push(`${n(swell(s, d[g]))} ${SCALED[g]}${g === 'food' || g === 'work' ? ' in ' + where : ''}`);
  if (d.pop) o.push(`+${d.pop} citizen in ${where}`); if (d.boon) o.push(`+${d.boon[1]} ${SCALED[d.boon[0]]} a turn in ${where} for ${d.boon[2]} turns`); if (d.unit) o.push(`gain ${kindOf(s, p, d.unit).name} in ${where}`);
  if (d.stake) o.push(`stakes ${d.stake} shoreline tiles near ${where}`); if (d.reveal) o.push(`maps ${d.reveal} tiles in every direction`); if (d.hurt) o.push(`-${d.hurt} health for the unit there`); if (d.mood && s.players[c.rival]) o.push(`${n(d.mood)} with the ${s.players[c.rival].name}`);
  const x = o.join(', '); return x ? x[0].toUpperCase() + x.slice(1) + '.' : 'Nothing changes.';
}
function effectBar(s, p, c, d) {
  const pl = s.players[p], t = townOf(s, c.town), lack = (v, h, w) => v < 0 && h < -v ? `You need ${-v} ${w}.` : '';
  if (!t || t.owner !== p) return 'You no longer hold that city.';
  let y = lack(swell(s, d.salt || 0), pl.salt, 'gold') || lack(swell(s, d.lore || 0), pl.craft.stock, 'knowledge') || lack(swell(s, d.work || 0), t.spare + (t.build ? t.build.have : 0), `industry stored in ${t.name}`); if (y) return y;
  if (d.stake && !freeStakes(s, p, t.i, 1).length) return 'There is no shoreline left to stake near there.';
  if (d.unit && !room(s, t)) return `There is no room for a unit near ${t.name}.`; return '';
}
function applyEffect(s, p, c, d, ev) {
  const pl = s.players[p], t = townOf(s, c.town), v = g => swell(s, d[g] || 0); pl.salt = Math.max(0, pl.salt + v('salt')); pl.craft.stock = Math.max(0, pl.craft.stock + v('lore')); if (!t || t.owner !== p) return;
  const f = v('food'); if (f >= 0) t.food += f; else { const got = Math.min(t.food, -f); t.food -= got; t.need += -f - got; }
  store(t, v('work'));
  if (d.pop) { t.pop += d.pop; t.need = growNeed(t.pop); claim(s, t); } if (d.boon) t.boons.push({ g: d.boon[0], n: d.boon[1], until: s.turn + d.boon[2] - 1 });
  if (d.unit) spawn(s, t, d.unit); if (d.stake) for (const i of freeStakes(s, p, t.i, d.stake)) plant(s, p, i, ev);
  if (d.reveal) for (const i of near(c.i === null ? t.i : c.i, d.reveal)) if (!pl.seen[i]) pl.seen[i] = 1;
  if (d.hurt) { const u = unitOf(s, c.unit); if (u) u.hp = Math.max(1, u.hp - d.hurt); } if (d.mood && s.players[c.rival]) mood(s, c.rival, p, d.mood);
  look(s, p, ev);
}
function store(t, n) { // add to or take from a city's industry
  if (n > 0) { if (t.build && t.build.have < t.build.need) { const k = Math.min(n, t.build.need - t.build.have); t.build.have += k; n -= k; } t.spare += n; } else if (n < 0) { const k = Math.min(t.spare, -n); t.spare -= k; if (t.build) t.build.have = Math.max(0, t.build.have + n + k); }
}
/** Start a discovery of one of these kinds for the player. False when there is none to tell. */
function openEvent(s, kinds, c, ev) {
  if (s.event || s.over) return false; const p = s.you, t = c.i === undefined || c.i === null ? townOf(s, s.players[p].home) || townsOf(s, p)[0] : foot(s, p, c.i); if (!t || t.owner !== p) return false;
  let l = Object.values(DATA.events).filter(e => kinds.includes(e.when) && !s.told.includes(e.id)); if (!l.length) return false; const fresh = l.filter(e => !s.past.includes(e.id)); if (fresh.length) l = fresh; const e = l[ri(s, l.length)], R = s.players[c.rival];
  const say = x => x.replace(/{city}/g, t.name).replace(/{rival}/g, R ? R.name : 'other empire'); s.told.push(e.id);
  s.event = { id: e.id, title: e.title, text: say(e.text), i: c.i === undefined ? null : c.i, town: t.id, unit: c.unit === undefined ? null : c.unit, rival: c.rival === undefined ? null : c.rival, choices: e.choices.map((q, n) => ({ id: n, text: say(q.text), effect: '', ok: true, why: '' })) };
  s.nextEvent = s.turn + (nextEbb(s) ? 5 + ri(s, 2) : 2); s.lastEvent = s.turn; freshEvent(s); ev.push({ type: 'discovery', id: e.id, i: s.event.i === null ? t.i : s.event.i, text: e.title + '.', seen: true }); return true;
}
/** Costs and limits follow the state of the game, so they are worked out again after every action. */
function freshEvent(s) {
  const e = s.event; if (!e) return; if (!townOf(s, e.town) || townOf(s, e.town).owner !== s.you) { const t = townsOf(s, s.you)[0]; if (!t) { s.event = null; return; } e.town = t.id; }
  const d = DATA.events[e.id].choices; e.choices.forEach((q, n) => { q.effect = effectText(s, s.you, e, d[n].do); q.why = effectBar(s, s.you, e, d[n].do); q.ok = !q.why; });
  if (!e.choices.some(q => q.ok)) { const q = e.choices[e.choices.length - 1]; q.ok = true; q.why = ''; }
}
function aiEvent(s, p, lvl, ev) { // rivals have discoveries of their own and settle them at once
  if ((s.turn + p) % 5 || rnd(s) > lvl.find) return; const t = townsOf(s, p)[0]; if (!t) return; const l = Object.values(DATA.events).filter(e => e.when === 'turn' || e.when === 'start'), c = { town: t.id, i: null, unit: null, rival: null };
  const q = l[ri(s, l.length)].choices.filter(k => !effectBar(s, p, c, k.do)); if (q.length) applyEffect(s, p, c, q[ri(s, q.length)].do, ev);
}

// ---------------------------------------------------------------- ambitions
function measure(s, what) {
  const p = s.you, pl = s.players[p], mine = townsOf(s, p);
  switch (what) {
    case 'explored': return pl.seen.filter(v => v).length; case 'cities': return mine.length; case 'leading': { const m = shoreline(s, p); return s.tiles.filter((q, i) => pl.seen[i] && shoreTile(s, i) && (q.owner === p || (m[i] && leads(m[i]) === p))).length; }
    case 'bared': return s.tiles.filter(q => q.owner === p && q.elev < 0 && q.elev >= s.sea).length; case 'trades': return pl.deals.filter(d => d.type === 'trade').length; case 'done': return pl.craft.done.length;
    case 'biggest': return Math.max(0, ...mine.map(t => t.pop)); case 'people': return mine.reduce((a, t) => a + t.pop, 0); case 'gold': return pl.salt; case 'army': return unitsOf(s, p).filter(u => !info(s, u).civil && !info(s, u).scout).length;
    default: return pl.tally[what] || 0;
  }
}
const rewardText = a => a.perk ? `${DATA.perks[a.perk].name}: ${DATA.perks[a.perk].text}` : a.salt ? `+${a.salt} gold.` : `+${a.lore} knowledge.`;
const ageEnd = s => DATA.ebbs.find(t => t >= s.turn) || DATA.turns;
function offerAmbitions(s, ev) {
  const age = -s.sea, pl = s.players[s.you], fits = a => a.ages[0] <= age && age <= a.ages[1] && !s.aimed.includes(a.id) && !(a.perk && pl.perks.includes(a.perk)) && (a.gain || measure(s, a.what) < a.need * 0.8);
  const l = Object.values(DATA.ambitions).filter(fits), o = []; while (l.length && o.length < 3) { const a = l.splice(ri(s, l.length), 1)[0]; if (!o.some(q => DATA.ambitions[q.id].perk === a.perk && a.perk)) o.push({ id: a.id, name: a.name, text: a.text.replace('{n}', a.need), need: a.need, reward: rewardText(a), endsTurn: ageEnd(s) }); }
  s.ambition = { offers: o.length ? o : null, active: null }; if (o.length) ev.push({ type: 'ambition', text: 'Choose an ambition for this age.', seen: true });
}
function checkAmbition(s, ev, last) {
  const a = s.ambition.active; if (!a) return; const d = DATA.ambitions[a.id], pl = s.players[s.you]; a.have = Math.max(0, Math.min(a.need, measure(s, d.what) - (d.gain ? a.base : 0)));
  if (a.have >= a.need) { if (d.perk) pl.perks.push(d.perk); pl.salt += d.salt || 0; pl.craft.stock += d.lore || 0; s.ambition.active = null; ev.push({ type: 'ambitiondone', i: (townOf(s, pl.home) || {}).i === undefined ? null : townOf(s, pl.home).i, id: a.id, name: a.name, done: true, reward: a.reward, text: `Ambition achieved: ${a.name}. ${a.reward}`, seen: true }); }
  else if (last) { s.ambition.active = null; ev.push({ type: 'ambitiondone', i: (townOf(s, pl.home) || {}).i === undefined ? null : townOf(s, pl.home).i, id: a.id, name: a.name, done: false, reward: '', text: `The age ended before you achieved ${a.name}.`, seen: true }); }
}

// ---------------------------------------------------------------- how a new city begins
function starts(s, id) {
  const t = townOf(s, id); if (!t || t.owner !== s.you || t.start !== null) return []; return startsFor(s, t);
}
function startsFor(s, t) {
  return Object.values(DATA.starts).map(d => { const why = d.id === 'shore' && !freeStakes(s, t.owner, t.i, 1).length ? 'There is no shoreline to stake nearby.' : d.id === 'fishing' && !touches(s, t.i, s.sea) ? 'The city must touch the sea.' : d.id === 'garrison' && !room(s, t) ? 'There is no room for a unit.' : ''; return { id: d.id, name: d.name, blurb: d.blurb, ok: !why, why }; });
}
function begin(s, t, id, ev) {
  t.start = id; if (id === 'fishing') t.food += 8; if (id === 'fields') t.food += 12; if (id === 'quarry') store(t, 14); if (id === 'garrison') spawn(s, t, 'spear'); if (id === 'shore') for (const i of freeStakes(s, t.owner, t.i, 3)) plant(s, t.owner, i, ev);
  look(s, t.owner, ev); ev.push({ type: 'start', town: t.id, i: t.i, choice: id, text: `${t.name} begins with: ${DATA.starts[id].name}.`, seen: t.owner === s.you });
}


// ---------------------------------------------------------------- combat
function hits(s, u, d, i, from) { // a city already at 0 health can only be entered by a melee land unit
  const q = s.tiles[i], at = from === undefined ? u.i : from; if (q.town !== null && d.range > 1 && townOf(s, q.town).hp <= 0) return false;
  if (dist(at, i) > reachTo(d, q.town !== null)) return false;
  if (d.trait === 'setup' && (u.ran || 0) + dist(at, u.i) > 1) return false;
  return !(q.town !== null && d.sea && !d.land && d.range === 1);
}
function targetsOf(s, u) {
  const d = info(s, u), pl = s.players[u.owner], o = []; if (u.acted || !d.att || u.beached || !pl.war.length) return o;
  for (const x of s.units) if (pl.war.includes(x.owner) && pl.seen[x.i] === 2 && hits(s, u, d, x.i)) o.push(x.i);
  for (const t of s.towns) if (pl.war.includes(t.owner) && !o.includes(t.i) && pl.seen[t.i] === 2 && hits(s, u, d, t.i)) o.push(t.i);
  return o;
}
function targets(s, id) { const u = unitOf(s, id); return u ? targetsOf(s, u) : []; }
function townDef(s, t) { const g = unitAt(s, t.i); return 3 + Math.min(12, t.pop) * 0.15 + (t.has.includes('walls') ? 2 : 0) + (g ? info(s, g).def * 0.4 * vigour(g, info(s, g)) : 0); }
const vigour = (u, d) => d && d.trait === 'steady' ? 1 : 0.55 + 0.045 * u.hp;
/** Special-rule bonus for a troop standing at i: [multiplier, reason]. */
function edge(s, u, d, i) {
  if (d.trait === 'legion' && NB[i].some(j => { const q = unitAt(s, j); return q && q.id !== u.id && q.owner === u.owner && q.kind === 'spear'; })) return [A.legion, 'beside another Legionary'];
  if (d.trait === 'harbour' && s.towns.some(t => t.owner === u.owner && t.harbour === 'live' && dist(t.i, i) <= 2)) return [A.port, 'near an open Harbour'];
  if (d.trait === 'flood' && bared(s, i)) return [A.flood, 'on bared seabed'];
  return null;
}
const pct = m => Math.round((m - 1) * 100);
function fight(s, u, i, from) {
  const d = info(s, u), q = s.tiles[i], town = q.town !== null ? townOf(s, q.town) : null, x = unitAt(s, i), notes = [], at = from === undefined ? u.i : from;
  let a = d.att * vigour(u, d), def, hp; const far = dist(at, i) > 1, my = edge(s, u, d, at), walls = town && town.has.includes('walls');
  if (my) { a *= my[0]; notes.push(`${d.name} ${my[1]}: +${pct(my[0])}% attack`); }
  if (u.vet) { a *= 1.2; notes.push('Trained troops: +20% attack'); }
  const ran = (u.ran || 0) + (at === u.i ? 0 : dist(at, u.i));
  if (u.kind === 'strider' && ran >= A.chargeMin && is(s, u.owner, 'mongol')) { a *= A.charge; notes.push(`Long Charge: +${Math.round((A.charge - 1) * 100)}% attack`); }
  if (d.sea && is(s, u.owner, 'azure')) { a *= A.shipAttack; notes.push(`Ocean Fleets: +${Math.round((A.shipAttack - 1) * 100)}% attack`); }
  if (u.hp < 10 && d.trait === 'steady') notes.push(`${d.name}: wounds do not weaken it`); else if (u.hp < 10) notes.push(`Wounded: ${Math.round((1 - vigour(u)) * 100)}% weaker`);
  if (town) {
    def = townDef(s, town); hp = town.hp; if (d.siege) { a *= d.siege; notes.push('Siege Engine: much stronger against cities'); }
    if (walls && d.trait === 'pierce') { def -= 2; notes.push(`${d.name}: ignores City Walls`); } else if (walls) notes.push('City Walls: much stronger defence');
    if (d.cityRange && dist(at, i) > d.range) notes.push(`${d.name}: fires from ${dist(at, i)} tiles away`); if (x) notes.push('A unit guards the city');
  } else {
    const e = info(s, x); hp = x.hp; def = Math.max(1, e.def) * vigour(x, e); const its = edge(s, x, e, i); if (its) { def *= its[0]; notes.push(`${e.name} ${its[1]}: +${pct(its[0])}% defence`); } if (x.vet) def *= 1.2;
    const g = q.elev < s.sea ? 0 : DATA.ground[q.ground].def;
    if ((g > 0 || q.fort === x.owner) && d.trait === 'pierce') notes.push(`${d.name}: ignores cover`);
    if (q.fort === x.owner && d.trait !== 'pierce') { def *= A.fort; notes.push(`Fort: +${pct(A.fort)}% defence`); }
    if (g && !(g > 0 && d.trait === 'pierce')) { def *= 1 + g; notes.push(`${DATA.ground[q.ground].name}: ${g > 0 ? '+' : ''}${Math.round(g * 100)}% defence`); }
    if (x.asleep) { def *= 1.2; notes.push('Dug in: +20% defence'); }
    if (x.beached) { def *= 0.5; notes.push('Stranded ship: half defence'); }
  }
  let fl = 0; for (const j of NB[i]) if (j !== at) { const f = unitAt(s, j); if (f && f.owner === u.owner && f.id !== u.id && info(s, f).att) fl++; }
  fl = Math.min(3, fl); if (fl) { a *= 1 + fl * 0.15; notes.push(`Surrounded: +${fl * 15}% attack`); }
  const melee = d.range === 1; let dl = clamp(Math.round(4.5 * a / def), 1, 20), tk = 0; if (!town && far && info(s, x).trait === 'shield') { dl = Math.max(1, Math.round(dl / 2)); notes.push(`${info(s, x).name}: half damage from range`); } const kills = town ? hp - dl <= 0 && melee : hp - dl <= 0; dl = Math.min(dl, Math.max(hp, 0));
  if (melee) { const back = town ? def * 0.8 : info(s, x).att ? def : 0; tk = back ? clamp(Math.round(3.8 * back / a), 1, 10) : 0; if (kills) tk = Math.floor(tk / 2); if (town && hp <= 0) tk = 0; }
  else notes.push('Out of reach: no damage taken');
  const dies = tk >= u.hp && !kills; if (kills) tk = Math.min(tk, u.hp - 1);
  if (!town && kills && d.trait === 'bounty') notes.push(`${d.name}: +${bounty(s, x)} gold for this victory`);
  if (d.trait === 'hitrun' && u.moves > 0) notes.push(`${d.name}: can still move after attacking`);
  if (town && kills) notes.push('This attack takes the city');
  else if (town && !melee && hp - dl <= 0) notes.push('A land unit can then take the city');
  return { deal: dl, take: tk, dies, kills, notes, town: town ? town.id : null };
}
function preview(s, id, i) { const u = unitOf(s, id); if (!u || !idx(i) || (s.tiles[i].town === null && !unitAt(s, i))) return { deal: 0, take: 0, dies: false, kills: false, notes: [] }; return fight(s, u, i); }
const bounty = (s, x) => Math.round(info(s, x).cost / 2);
function kill(s, u) { const k = s.units.indexOf(u); if (k >= 0) s.units.splice(k, 1); }
function strike(s, u, i, ev) {
  const r = fight(s, u, i), town = r.town !== null ? townOf(s, r.town) : null, x = unitAt(s, i), foe = town ? town.owner : x.owner, from = u.i, d = info(s, u), prize = !town && r.kills && d.trait === 'bounty' ? bounty(s, x) : 0;
  u.acted = true; if (d.trait !== 'hitrun') u.moves = 0; s.players[u.owner].salt += prize; if (r.kills) s.players[u.owner].tally.wins++; if (r.dies) s.players[foe].tally.wins++; u.asleep = false; u.order = null;
  ev.push({ type: 'attack', unit: u.id, kind: u.kind, owner: u.owner, foe, target: x ? x.id : null, town: town ? town.id : null, at: i, from, deal: r.deal, take: r.take, salt: prize, killed: r.kills, died: r.dies, seen: u.owner === s.you || foe === s.you || vis(s, i) || vis(s, from) });
  if (r.dies) s.players[u.owner].scars[foe] += info(s, u).cost * 0.3; if (r.kills && x) s.players[foe].scars[u.owner] += info(s, x).cost * 0.3;
  if (r.dies) kill(s, u); else u.hp -= r.take;
  if (town) { town.hp = Math.max(0, town.hp - r.deal); town.hit = s.turn; if (r.kills) { if (x) kill(s, x); capture(s, town, u, ev); } }
  else if (r.kills) kill(s, x); else x.hp -= r.deal;
  if (x) x.asleep = false;
  checkAlive(s, ev); look(s, u.owner, ev); look(s, foe, ev);
}
function capture(s, t, u, ev) {
  const old = t.owner, p = u.owner; t.owner = p; s.players[old].scars[p] += t.cap === old ? 60 : 30; s.players[p].craft.stock += T.spoils; s.players[p].salt += T.spoils; t.pop = Math.max(1, t.pop - 1); t.food = 0; t.need = growNeed(t.pop); t.build = null; t.spare = 0; t.hp = 12; t.stranded = false;
  for (const q of s.tiles) if (q.by === t.id) q.owner = p;
  let loot = 0; if (t.cap === old) { // a Power's own capital falls: gold for the victor, and its other cities are shaken
    loot = T.capitalLoot; s.players[p].salt += loot; for (const o of s.towns) if (o.owner === old) { o.hp = Math.min(o.hp, 10); o.hit = s.turn; }
    for (const x of s.units) if (x.owner === p) x.hp = Math.min(10, x.hp + 3);
  }
  t.harbour = harbourState(s, t); u.i = t.i;
  mood(s, old, p, -25); if (t.cap >= 0) for (const o of s.players) if (o.id !== p) mood(s, o.id, p, -12);
  ev.push({ type: 'capture', town: t.id, name: t.name, i: t.i, by: p, from: old, capital: t.cap >= 0, salt: loot, seen: p === s.you || old === s.you || vis(s, t.i) || t.cap >= 0 });
  if (s.towns.filter(q => q.cap >= 0 && q.owner === p).length >= 3) finish(s, p, 'capitals', ev);
}
function finish(s, p, how, ev) { if (s.over) return; s.over = { winner: p, how }; ev.push({ type: 'over', winner: p, how, seen: true }); }
function checkAlive(s, ev) {
  for (const pl of s.players) {
    if (!pl.alive || s.towns.some(t => t.owner === pl.id) || s.units.some(u => u.owner === pl.id && u.kind === 'barge')) continue;
    pl.alive = false; for (const q of s.tiles) if (q.fort === pl.id) q.fort = null; s.units = s.units.filter(u => u.owner !== pl.id);
    for (const o of s.players) { o.war = o.war.filter(q => q !== pl.id); o.deals = o.deals.filter(d => d.with !== pl.id); }
    pl.war = []; pl.deals = []; s.offers = s.offers.filter(o => o.from !== pl.id);
    ev.push({ type: 'note', text: `The ${pl.name} has fallen.`, p: pl.id, seen: true });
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
    const g = DATA.ground[sea ? 'shallow' : q.elev < 0 && (q.elev < s.sea || q.ground === 'mud') ? q.bed : q.ground], f = (q.find && q.elev >= s.sea && DATA.finds[q.find].yields) || {};   // a find under water is unknown until the sea leaves it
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
function openName(s, p) { const l = DATA.peoples[s.players[p].people].cities, n = l.find(q => !s.names.includes(q)) || ['New ', 'Upper ', 'Lower ', 'Far '].flatMap(w => l.map(q => w + q)).find(q => !s.names.includes(q)) || `${l[0]} ${s.nextId}`; s.names.push(n); return n; }
function foundTown(s, p, i, ev) {
  const pl = s.players[p], first = pl.home === null, pop = first ? 2 : 1;
  const t = { id: s.nextId++, owner: p, name: openName(s, p), i, pop, food: 0, need: growNeed(pop), lean: 'balanced', build: null, has: [], hp: T.townHp, harbour: 'none', answer: null, cap: first ? p : -1, stranded: false, hit: 0, spare: 0, start: null, boons: [{ g: 'work', n: T.supply, until: s.turn + T.supplyFor - 1 }] };
  s.towns.push(t); if (first) pl.home = t.id; s.tiles[i].town = t.id; s.tiles[i].fort = null; claim(s, t);
  ev.push({ type: 'found', town: t.id, name: t.name, i, owner: p, seen: p === s.you || vis(s, i) });
  if (p !== s.you) { const o = startsFor(s, t).filter(q => q.ok).map(q => q.id), k = s.turn >= T.shoreFrom - 2 && o.includes('shore') && rnd(s) < 0.5 ? 'shore' : ['fishing', 'quarry', 'fields'].filter(q => o.includes(q))[ri(s, 2)]; begin(s, t, k, ev); }
  return t;
}
const maxHp = t => T.townHp + (t.has.includes('walls') ? T.wallHp : 0);
const TABLE = { unit: 'units', building: 'buildings', work: 'works' };
function costOf(s, t, kind, id) { // each city you hold makes the next Settlers dearer
  const d = kind === 'unit' ? kindOf(s, t.owner, id) : DATA[TABLE[kind]][id]; if (id === 'barge') return Math.round((d.cost + T.settlerStep * (townsOf(s, t.owner).length - 1)) * (perk(s, t.owner, 'settle') ? 0.75 : 1));
  if (id === 'homes') return d.cost + d.step * t.pop;
  return kind === 'unit' && isFoot(id) ? Math.round(d.cost * (t.has.includes('drill') ? 0.8 : 1) * (is(s, t.owner, 'crimson') ? A.armyCost : id === 'crab' && is(s, t.owner, 'ottoman') ? A.siegeCost : 1)) : d.cost; }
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
    if (id === 'homes' && townYield(s, t).food < (t.pop + 1) * T.eat) return 'The city needs more spare food first.';
    return id === 'harbour' && !touches(s, t.i, s.sea) ? 'The city must touch the sea.' : '';
  }
  if (kind === 'work') {
    if (!has(DATA.works, id)) return 'There is no such project.'; const d = DATA.works[id]; if (d.repeat) return '';
    if (!knows(s, p, d.needs)) return `Needs ${DATA.crafts[d.needs].name}.`;
    if (d.great) {
      const o = workOwner(s, id); if (o) return `Already completed by the ${s.players[o.owner].name}.`;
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
  const eta = need => { let k = 0, h = 0; while (h < need && k < 200) { h += Math.max(1, w - t.boons.reduce((a, b) => a + (b.g === 'work' && b.until >= s.turn && b.until < s.turn + k ? b.n : 0), 0)); k++; } return Math.max(1, k); };
  const add = (kind, k) => { const why = cant(s, t, kind, k), cost = costOf(s, t, kind, k), same = t.build && t.build.kind === kind && t.build.id === k, have = same ? t.build.have : t.spare + (t.build ? t.build.have : 0); out.push(k === 'fund' ? { kind, id: k, ok: !why, why, turns: 1, cost, perTurn: Math.floor(w / cost * DATA.works.fund.gain), ongoing: true } : { kind, id: k, ok: !why, why, turns: eta(cost - have), cost }); };
  for (const k in DATA.units) add('unit', k);
  for (const k in DATA.buildings) if (!t.has.includes(k)) add('building', k);
  for (const k in DATA.works) if (!t.has.includes(k)) add('work', k);
  return out;
}
const idle = b => !!DATA[TABLE[b.kind]][b.id].repeat;                         // repeatable work gives way to anything new
const buyCost = (s, p, b) => Math.round((T.buyBase + Math.ceil((b.need - b.have) * T.buyRate)) * (perk(s, p, 'buy') ? 0.8 : 1));
function launch(s, t) { // a free sea tile beside the city, or near it by canal
  const occ = occupancy(s); let b = -1;
  for (const i of near(t.i, t.answer === 'channel' ? 4 : 1)) if (s.tiles[i].elev < s.sea && occ[i] < 0 && (b < 0 || dist(i, t.i) < dist(b, t.i))) b = i;
  return b;
}
function addUnit(s, owner, kind, i, vet) { const u = { id: s.nextId++, owner, kind, i, hp: 10, moves: 0, acted: false, beached: false, asleep: false, order: null, vet: !!vet }; s.units.push(u); u.top = u.moves = maxMoves(s, u); return u; }
function room(s, t) { // where a new land unit can stand, or false
  const occ = occupancy(s); let at = -1; if (occ[t.i] < 0) return { i: t.i };
  for (const j of near(t.i, 2)) { const q = s.tiles[j]; if (occ[j] < 0 && q.elev >= s.sea && q.ground !== 'crag' && q.town === null && (q.owner < 0 || q.owner === t.owner) && (at < 0 || dist(j, t.i) < dist(at, t.i))) at = j; }
  return at < 0 ? false : { i: at };
}
function spawn(s, t, kind) {
  const r = DATA.units[kind].land ? room(s, t) : { i: launch(s, t) }; if (!r || r.i < 0) return false;
  addUnit(s, t.owner, kind, r.i, isFoot(kind) && t.has.includes('drill')); return true;
}

/** Where a stranded city may move to, best first. */
function coastSites(s, id) {
  const t = townOf(s, id); if (!t) return [];
  return near(t.i, 3).filter(i => { const q = s.tiles[i]; return !(i === t.i || q.elev < s.sea || q.ground === 'crag' || (q.owner >= 0 && q.owner !== t.owner) || !touches(s, i, s.sea) || s.towns.some(k => k.id !== t.id && dist(k.i, i) < 2) || s.units.some(u => u.i === i && u.owner !== t.owner)); })
    .map(i => [siteYield(s, t.owner, i, s.sea, t.id).score, i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map(e => e[1]);
}
const canalCost = (s, p) => is(s, p, 'jade') ? A.canalCost : DATA.answers.channel.cost;
function answers(s, id) {
  const t = townOf(s, id); if (!t) return []; const can = t.stranded && !t.answer, cost = canalCost(s, t.owner);
  return ['follow', 'dig', 'channel'].map(k => {
    let why = can ? '' : 'This city is not stranded.'; const o = { id: k };
    if (k === 'follow') { o.sites = can ? coastSites(s, id) : []; if (can && !o.sites.length) why = 'There is no new shore within 3 tiles.'; o.gain = o.sites.length ? Math.round(siteYield(s, t.owner, o.sites[0], s.sea, id).score - siteYield(s, t.owner, t.i, s.sea, id).score) : 0; }
    if (k === 'channel' && can) why = !t.has.includes('harbour') ? 'Only a city with a Harbour can use a canal.' : s.players[t.owner].salt < cost ? `A canal costs ${cost} gold.` : '';
    if (k === 'channel') o.cost = cost; o.ok = !why; o.why = why; return o;
  });
}
function doAnswer(s, t, choice, to, ev) {
  if (choice === 'channel') s.players[t.owner].salt -= canalCost(s, t.owner);
  const lost = is(s, t.owner, 'jade') ? 0 : 1;
  if (choice === 'dig') { t.pop = Math.max(1, t.pop - lost); t.need = growNeed(t.pop); t.food = Math.min(t.food, t.need - 1); t.has = t.has.filter(b => b !== 'harbour'); }
  if (choice === 'follow') {
    const old = t.i;                                                        // the old land stays with the city
    s.tiles[old].town = null; t.i = to; s.tiles[to].town = t.id; s.tiles[to].fort = null; t.pop = Math.max(1, t.pop - lost); t.need = growNeed(t.pop); t.food = Math.min(t.food, t.need - 1);
    t.hp = Math.min(t.hp, maxHp(t)); claim(s, t); for (const j of near(to, 2)) { const q = s.tiles[j]; if (q.ground === 'mud') q.ground = q.bed; } s.tiles[to].by = t.id; for (const o of townsOf(s, t.owner)) claim(s, o);
    ev.push({ type: 'moved', town: t.id, name: t.name, from: old, i: to, seen: t.owner === s.you || vis(s, to) });
  }
  t.answer = choice; t.stranded = false; t.harbour = harbourState(s, t); look(s, t.owner, ev);
}

// ---------------------------------------------------------------- research
/** What research costs this empire today. */
function craftCost(s, p, id) {
  const han = is(s, p, 'han') ? Math.min(A.studyMax, A.studyOff * Math.max(0, ...townsOf(s, p).map(t => t.pop))) : 0;
  return Math.round(DATA.crafts[id].cost * (1 - han) * (perk(s, p, 'study') ? 0.9 : 1) * (spurred(s, p, id) ? 1 - T.spurOff : 1));
}
function spurred(s, p, id) { const k = DATA.spurs[id]; return !!k && s.sea < 0 && s.tiles.some(q => q.owner === p && q.elev < 0 && q.elev >= s.sea && (!k.bed || q.bed === k.bed)); }
const canStudy = (s, p, id) => !knows(s, p, id) && DATA.crafts[id].needs.every(c => knows(s, p, c));
function studies(s, p) {
  const l = Math.max(1, income(s, p).lore), st = s.players[p].craft.stock;
  return Object.keys(DATA.crafts).filter(id => !knows(s, p, id)).map(id => { const ok = canStudy(s, p, id); return { id, ok, why: ok ? '' : 'Needs ' + DATA.crafts[id].needs.filter(c => !knows(s, p, c)).map(c => DATA.crafts[c].name).join(' and ') + '.', cost: craftCost(s, p, id), turns: Math.max(1, Math.ceil((craftCost(s, p, id) - st) / l)), spur: DATA.spurs[id] ? { text: DATA.spurs[id].text, met: spurred(s, p, id) } : null }; });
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
  if (s.lead === b) add(-4, 'You have the most Power');
  add(A.shore[b], A.shore[b] > 0 ? 'You left their shoreline alone' : 'You staked shoreline they were claiming');
  if (deal(s, a, b, 'shore')) add(8, 'Your shore pact holds');
  let dry = 0; for (const t of s.towns) if (t.owner === a && !touches(s, t.i, s.sea) && near(t.i, 2).some(i => s.tiles[i].owner === b && s.tiles[i].elev < 0)) dry++;
  add(-Math.min(18, dry * 6), 'Your land cuts their cities off from the sea');
  const h = habit(s, a, b); if (h) add(h[0], h[1]);
  add(A.mood[b], A.mood[b] > 0 ? 'Past kindness' : 'Past offences'); return o;
}
/** What this empire in particular admires or resents: [points, reason]. */
function habit(s, a, b) {
  const A = s.players[a], B = s.players[b], bt = townsOf(s, b), n = f => s.tiles.filter(f).length, fresh = p => n(q => q.owner === p && q.elev < 0 && q.elev >= s.sea); let k;
  switch (DATA.habits[A.people].key) {
    case 'army': if (s.turn < 12) return null; return might(s, b) >= might(s, a) ? [10, 'They respect your army'] : [-6, 'They think your army is weak'];
    case 'learned': k = B.craft.done.length - A.craft.done.length; return k > 0 ? [Math.min(12, k * 3), 'They admire your learning'] : null;
    case 'trader': k = B.deals.filter(d => d.type === 'trade').length; return k ? [k * 5, 'They like people who trade'] : null;
    case 'fleet': k = unitsOf(s, b).filter(u => u.kind === 'raft').length; return k ? [-Math.min(15, k * 5), 'They dislike your warships'] : [4, 'You keep no warships near them'];
    case 'rich': return s.turn < 8 ? null : B.salt >= 80 ? [8, 'They trust your full treasury'] : B.salt < 15 ? [-6, 'They doubt your empty treasury'] : null;
    case 'walls': k = bt.filter(t => t.has.includes('walls')).length; return k ? [-Math.min(12, k * 3), 'They scorn your City Walls'] : [5, 'You do not hide behind walls'];
    case 'heights': k = bt.filter(t => s.tiles[t.i].elev >= 2).length; return k ? [-Math.min(15, k * 5), 'You built cities on their high ground'] : null;
    case 'ally': return B.war.some(q => A.war.includes(q)) ? [18, 'You fight a common enemy'] : null;
    case 'builder': k = bt.reduce((x, t) => x + t.has.length, 0); return k > 3 ? [Math.min(12, k), 'They admire how much you build'] : null;
    case 'peace': return B.war.length ? [-10, 'They dislike your wars'] : [6, 'You keep the peace'];
    case 'ports': k = bt.filter(t => t.harbour === 'live').length; return k ? [Math.min(12, k * 4), 'They like your Harbours'] : null;
    case 'seabed': if (!s.sea) return null; return fresh(b) > fresh(a) ? [-9, 'You hold more bared seabed than they do'] : [5, 'They hold more bared seabed than you'];
  }
  return null;
}
function refreshStance(s) { for (const a of s.players) for (const b of s.players) a.stance[b.id] = a.id === b.id ? 0 : clamp(reasons(s, a.id, b.id).reduce((x, r) => x + r.n, 0), -100, 100); }
function startWar(s, a, b, ev) {
  const A = s.players[a], B = s.players[b]; A.war.push(b); B.war.push(a); A.deals = A.deals.filter(d => d.with !== b); B.deals = B.deals.filter(d => d.with !== a); A.warAt[b] = B.warAt[a] = s.turn; A.scars[b] = B.scars[a] = 0; A.waits[b] = B.waits[a] = 0; for (const x of [A, B]) if (x.quarrel && (x.quarrel.with === a || x.quarrel.with === b)) x.quarrel = null;
  if (a === s.you || b === s.you) s.offers = s.offers.filter(o => o.from !== a && o.from !== b);
  mood(s, b, a, -20); for (const o of s.players) if (o.id !== a && o.id !== b) mood(s, o.id, a, -5);
  for (const u of s.units) if (u.owner === a || u.owner === b) u.order = null;
  refreshStance(s); const met = s.players[s.you].met; ev.push({ type: 'war', a, b, seen: a === s.you || b === s.you || (met.includes(a) && met.includes(b)) });
}
/** Turns of the gifts a sent b lately. Each one makes the next count for half as much. */
const giftsTo = (s, a, b) => ((s.players[a].gifts || {})[b] || []).filter(t => s.turn - t < T.giftMemory);
function sign(s, a, b, type, ev) {
  const A = s.players[a], B = s.players[b];
  if (type === 'gift') { A.salt -= DATA.offers.gift.cost; B.salt += DATA.offers.gift.cost; const l = giftsTo(s, a, b); mood(s, b, a, Math.max(1, Math.round(12 / 2 ** l.length))); (A.gifts || (A.gifts = {}))[b] = l.concat(s.turn); }
  else {
    if (type === 'truce') { A.war = A.war.filter(q => q !== b); B.war = B.war.filter(q => q !== a); } else { mood(s, a, b, 3); mood(s, b, a, 3); }
    const until = s.turn + DATA.offers[type].turns; for (const [x, y] of [[A, b], [B, a]]) { x.deals = x.deals.filter(d => !(d.with === y && d.type === type)); x.deals.push({ with: y, type, until }); }
  }
  refreshStance(s); ev.push({ type: 'deal', a, b, deal: type, seen: a === s.you || b === s.you });
}
function offerBar(s, a, b, type) { // reason an offer cannot even be made, or ''
  if (!has(DATA.offers, type)) return 'Choose a kind of offer.'; if (type === 'demand') return 'Only other empires make demands.';
  if (!Number.isInteger(b) || !s.players[b] || b === a) return 'Choose another Power.'; const B = s.players[b], A = s.players[a];
  if (!B.alive) return `The ${B.name} has fallen.`; if (!A.met.includes(b)) return 'You have not met them yet.'; const w = atWar(s, a, b), tr = deal(s, a, b, 'truce');
  if (type === 'truce') return w ? '' : 'You are not at war.';
  if (type === 'war') return w ? 'You are already at war.' : tr ? `The truce holds until turn ${tr.until}.` : '';
  if (w) return 'You are at war. Agree a truce first.';
  if (type === 'gift' && giftsTo(s, a, b).includes(s.turn)) return a === s.you ? `You have already sent the ${B.name} a gift this turn.` : 'A gift was already sent this turn.';
  if (type === 'gift') return A.salt < DATA.offers.gift.cost ? `You need ${DATA.offers.gift.cost} gold.` : '';
  return deal(s, a, b, type) ? 'You already have this deal.' : '';
}
function might(s, p) { let m = 0; for (const u of s.units) if (u.owner === p) { const d = info(s, u); if (!d.civil && !d.scout) m += (d.att + d.def) * u.hp / 10 * (d.siege ? 1.5 : 1); } return m; }
function aiAccepts(s, b, a, type) { // does Power b accept this from a
  const st = s.players[b].stance[a], mind = DATA.peoples[s.players[b].people].mind;
  if (type === 'gift') return true; if (type === 'trade') return st + mind.trade * 18 > 0; if (type === 'open') return st > 12; if (type === 'shore') return st > -8;
  if (type === 'truce') return ripe(s, a, b) && s.turn >= s.players[b].waits[a] - 6 && edgeOf(s, b, a) < 18;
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
      if (u.acted && !(u.moves > 0 && info(s, u).trait === 'hitrun')) return 'This unit has finished for the turn.';
      const occ = occupancy(s); if (occ[a.to] === p) return 'One of your units is already there.'; if (occ[a.to] >= 0 && SEES(s, p, a.to)) return 'Another Power\'s unit is there.';
      const r = trail(spread(s, u, occ), u.i, a.to); if (!r.length) return u.beached ? 'A stranded ship can only be dragged over open ground.' : noWay(s, u, a.to);
      const keep = [u.order, u.asleep]; u.order = a.to;
      if (u.moves > 0) { const w = moveAlong(s, u, r, ev); if (!w.length && u.moves >= fullMoves(s, u)) { [u.order, u.asleep] = keep; return 'The way is blocked right now.'; } }
      if (u.i === a.to) u.order = null; u.asleep = false; return '';
    }
    case 'attack': {
      if (!(u = mineU())) return NU; const d = info(s, u); if (!idx(a.to)) return 'Choose a target.'; if (!d.att) return `${d.name} cannot attack.`;
      if (u.acted) return 'This unit has already attacked this turn.'; if (u.beached) return 'A stranded ship cannot attack.';
      const q = s.tiles[a.to], x = unitAt(s, a.to), tw = q.town !== null ? townOf(s, q.town) : null, foe = tw ? tw.owner : x && SEES(s, p, a.to) ? x.owner : -1;
      if (foe < 0) return 'There is nothing to attack there.'; if (foe === p) return 'You cannot attack your own side.'; if (!atWar(s, p, foe)) return `You are at peace with the ${s.players[foe].name}. Declare war first.`;
      if (dist(u.i, a.to) > reachTo(d, !!tw)) return 'That target is out of range.'; if (d.trait === 'setup' && (u.ran || 0) > 1) return `${d.name} cannot fire after moving more than 1 tile.`; if (!SEES(s, p, a.to)) return 'You cannot see that target.';
      if (!hits(s, u, d, a.to)) return tw && tw.hp <= 0 ? 'The city is open. Send a land unit to take it.' : 'This unit cannot attack a city.';
      strike(s, u, a.to, ev); return '';
    }
    case 'stake': if ((why = stakeBar(s, p, a.to))) return why; pl.salt -= stakeCost(s, p, a.to); plant(s, p, a.to, ev); return '';
    case 'start': { if (!(t = mineT())) return NT; if (t.start !== null) return 'This city has already begun.'; const o = startsFor(s, t).find(q => q.id === a.choice); if (!o) return 'Choose how the city begins.'; if (!o.ok) return o.why; begin(s, t, o.id, ev); return ''; }
    case 'choose': {
      const e = p === s.you && s.event; if (!e) return 'There is nothing to decide.'; freshEvent(s); const c = e.choices.find(q => q.id === a.choice); if (!c) return 'Choose one of the answers.'; if (!c.ok) return c.why;
      s.event = null; applyEffect(s, p, e, DATA.events[e.id].choices[c.id].do, ev); ev.push({ type: 'chose', id: e.id, i: e.i, text: `${e.title}: ${c.effect}`, seen: true }); refreshStance(s); return '';
    }
    case 'ambition': {
      const o = p === s.you && s.ambition.offers && s.ambition.offers.find(q => q.id === a.id); if (!o) return 'Choose one of the ambitions on offer.'; const d = DATA.ambitions[o.id];
      s.aimed.push(o.id); s.ambition = { offers: null, active: Object.assign({}, o, { have: 0, base: d.gain ? measure(s, d.what) : 0 }) }; return '';
    }
    case 'fort': if (!(u = mineU())) return NU; if ((why = fortBar(s, u))) return why; s.tiles[u.i].fort = p; u.dug = true; u.moves = 0; u.acted = true; u.order = null; ev.push({ type: 'fort', i: u.i, unit: u.id, owner: p, text: `${info(s, u).name} built a fort.`, seen: p === s.you || vis(s, u.i) }); return '';
    case 'found': if (!(u = mineU())) return NU; if (u.kind !== 'barge') return 'Only Settlers can found a city.'; if ((why = siteCheck(s, p, u.i))) return why; kill(s, u); foundTown(s, p, u.i, ev); look(s, p, ev); return '';
    case 'sleep': if (!(u = mineU())) return NU; u.asleep = true; u.order = null; return '';
    case 'wake': if (!(u = mineU())) return NU; u.asleep = false; u.order = null; return '';
    case 'salvage': {
      if (!(u = mineU())) return NU; if (!u.beached && s.tiles[u.i].owner !== p) return 'Units can only be disbanded inside your own land.';
      if (u.kind === 'barge' && !s.towns.some(q => q.owner === p) && unitsOf(s, p).filter(q => q.kind === 'barge').length < 2) return 'You need these Settlers.';
      const g = Math.round(info(s, u).cost * (u.beached ? 0.6 : 0.3)); pl.salt += g; ev.push({ type: 'salvage', unit: u.id, i: u.i, salt: g, owner: p, seen: p === s.you }); kill(s, u); look(s, p, ev); return '';
    }
    case 'build': {
      if (!(t = mineT())) return NT; if ((why = cant(s, t, a.kind, a.id))) return why; if (t.build && t.build.kind === a.kind && t.build.id === a.id) return '';
      const have = t.spare + (t.build ? t.build.have : 0), need = costOf(s, t, a.kind, a.id); t.build = { kind: a.kind, id: a.id, have: Math.min(have, need), need }; t.spare = have - t.build.have; return '';
    }
    case 'buy': {
      if (!(t = mineT())) return NT; const b = t.build; if (!b) return 'Choose something to build first.'; if (b.kind === 'work') return 'Great works and projects cannot be bought.';
      if (b.have >= b.need) return 'This will be finished next turn.'; const c = buyCost(s, p, b); if (pl.salt < c) return `You need ${c} gold and have ${pl.salt}.`; pl.salt -= c; b.have = b.need; b.bought = true; return '';
    }
    case 'lean': if (!(t = mineT())) return NT; if (!LEANS.includes(a.lean)) return 'Choose what the city should focus on.'; t.lean = a.lean; return '';
    case 'study': if (!has(DATA.crafts, a.id)) return 'Choose something to research.'; if (knows(s, p, a.id)) return 'You already know this.'; if (!canStudy(s, p, a.id)) return studies(s, p).find(q => q.id === a.id).why; pl.craft.study = a.id; return '';
    case 'answer': {
      if (!(t = mineT())) return NT; const o = answers(s, t.id).find(q => q.id === a.choice); if (!o) return 'Choose how the city should respond.'; if (!o.ok) return o.why;
      let to = a.to; if (a.choice === 'follow') { if (to === undefined || to === null) to = o.sites[0]; if (!o.sites.includes(to)) return 'The city can only move to open coast within 3 tiles.'; }
      doAnswer(s, t, a.choice, to, ev); return '';
    }
    case 'offer': { // the kind of offer travels as `kind`, because `type` already names the action
      if (p !== s.you && a.to === s.you && s.turn >= T.closing - 2 && !['war', 'truce', 'gift'].includes(a.kind)) return 'Too late in the game for a new deal.';
      const k = a.kind; if ((why = offerBar(s, p, a.to, k))) return why;
      if (k === 'war') { startWar(s, p, a.to, ev); return ''; } if (k === 'gift') { sign(s, p, a.to, k, ev); return ''; }
      if (a.to === s.you) { if (!s.offers.some(o => o.from === p)) { const o = { id: s.nextId++, from: p, type: k, until: s.turn + 3 }; s.offers.push(o); ev.push({ type: 'offer', offer: o, seen: true }); } return ''; }
      if (k === 'truce' && a.to !== s.you && p === s.you && !aiAccepts(s, a.to, p, k)) {
        const T0 = s.players[a.to]; if (pl.asked[a.to] === s.turn) return `The ${T0.name} will hear another offer next turn.`; pl.asked[a.to] = s.turn;
        if (!ripe(s, p, a.to) || s.turn < T0.waits[p] - 6) ev.push({ type: 'note', text: `The ${T0.name} is not ready to talk about peace yet.`, p: a.to, refused: k, seen: true }); else if (!s.offers.some(o => o.from === a.to)) askPeace(s, a.to, ev); return '';
      }
      const them = s.players[a.to]; if (pl.asked[a.to] === s.turn) return `The ${them.name} will hear another offer next turn.`; pl.asked[a.to] = s.turn;
      if (aiAccepts(s, a.to, p, k)) { if (k === 'truce') { const z = termsFor(s, p, a.to); if (z && !termBar(s, z)) payTerms(s, z, ev); } sign(s, p, a.to, k, ev); } else ev.push({ type: 'note', text: `The ${them.name} turned down your offer.`, p: a.to, refused: k, seen: p === s.you }); return '';
    }
    case 'reply': {
      const o = p === s.you && s.offers.find(q => q.id === a.offerId); if (!o) return 'That offer is no longer open.'; s.offers = s.offers.filter(q => q !== o);
      if (o.shore) { const y = answerShore(s, o, a.yes === true, ev); if (y) s.offers.push(o); return y; }
      if (o.type === 'truce' && a.yes === true) { const y = termBar(s, o.terms); if (y) { s.offers.push(o); return y; } if (atWar(s, p, o.from)) { payTerms(s, o.terms, ev); sign(s, o.from, p, 'truce', ev); } return ''; }
      if (o.type === 'truce') { s.players[o.from].waits[p] = s.turn + T.refuseWait; ev.push({ type: 'note', text: `The ${s.players[o.from].name} will not ask for peace again soon.`, p: o.from, seen: true }); return ''; }
      if (o.type === 'demand') { if (a.yes === true) return yieldTo(s, o, ev, () => { s.offers.push(o); }); mood(s, o.from, p, -10); refreshStance(s); ev.push({ type: 'note', text: `The ${s.players[o.from].name} will remember your refusal.`, p: o.from, seen: true }); return ''; }
      if (a.yes === true && !offerBar(s, o.from, p, o.type)) sign(s, o.from, p, o.type, ev); else { mood(s, o.from, p, -2); refreshStance(s); } return '';
    }
    default: return 'Choose an action.';
  }
}
/** Why this unit cannot build a fort here, or ''. */
function fortBar(s, u) {
  const d = info(s, u), q = s.tiles[u.i], mine = i => s.tiles[i].fort === u.owner; if (d.trait !== 'legion') return `${d.name} cannot build forts.`;
  if (u.dug) return 'This Legionary has already built its fort.'; if (u.acted || u.moves <= 0) return 'Building a fort needs a move this turn.';
  if (q.elev < s.sea || q.town !== null || q.ground === 'crag') return 'A fort needs open land outside a city.';
  if (near(u.i, A.fortGap - 1).some(mine)) return `Your forts must be at least ${A.fortGap} tiles apart.`;
  const n = s.tiles.filter(t => t.fort === u.owner).length, max = townsOf(s, u.owner).length; return n >= max ? `You can hold one fort for each city, ${max} in all.` : '';
}
const PRICE = { salt: 'gold', lore: 'knowledge', food: 'food' };
function askBar(s, ask, n) { // why the player cannot hand this over, or ''
  const me = s.players[s.you], cap = townOf(s, me.home) || townsOf(s, s.you)[0], have = ask === 'salt' ? me.salt : ask === 'lore' ? me.craft.stock : ask === 'food' ? (cap ? cap.food : 0) : n;
  return have >= n ? '' : ask === 'food' ? `${cap ? cap.name : 'Your capital'} needs ${n} food in store and has ${Math.floor(have)}.` : `You need ${n} ${PRICE[ask]} and have ${Math.floor(have)}.`;
}
/** Why the player cannot agree to an open offer, or ''. */
function replyBar(s, id) {
  const o = (s.offers || []).find(q => q.id === id); if (!o) return 'That offer is no longer open.';
  if (o.shore) return o.n && s.players[o.from].salt < o.n ? 'They can no longer pay.' : ''; if (o.type === 'demand') return askBar(s, o.ask, o.n);
  return o.type === 'truce' && o.terms ? termBar(s, o.terms) : offerBar(s, o.from, s.you, o.type);
}
function yieldTo(s, o, ev, undo) { // give a rival what it demanded
  const me = s.players[s.you], n = o.n, cap = townOf(s, me.home) || townsOf(s, s.you)[0], why = askBar(s, o.ask, n);
  if (why) { undo(); return why; } const R = s.players[o.from];
  if (o.ask === 'salt') { me.salt -= n; R.salt += n; } if (o.ask === 'lore') { me.craft.stock -= n; R.craft.stock += n; } if (o.ask === 'food') cap.food -= n;
  if (o.ask === 'stakes') for (const i of theirShore(s, o.from)) { s.stakes[i][s.you] = 0; if (!s.stakes[i].some(k => k)) delete s.stakes[i]; }
  mood(s, o.from, s.you, 15); refreshStance(s); ev.push({ type: 'note', text: `The ${R.name} is pleased with your answer.`, p: o.from, seen: true }); return '';
}
const theirShore = (s, p) => Object.keys(s.stakes).map(Number).filter(i => s.stakes[i][s.you] && s.towns.some(t => t.owner === p && dist(t.i, i) <= 4));
function aiDemand(s, p, lvl, ev) {
  const pl = s.players[p], me = s.you; if (s.turn < 10 || !pl.met.includes(me) || atWar(s, p, me) || s.turn - pl.demanded < 14 || s.offers.some(o => o.from === p) || rnd(s) > 0.05 + lvl.war * 0.06) return;
  const ask = DATA.habits[pl.people].demand, n = ask === 'food' ? 6 : 8 + Math.round(s.turn * 0.5); if (ask === 'stakes' ? !theirShore(s, p).length : askBar(s, ask, n)) return; pl.demanded = s.turn;
  const text = ask === 'stakes' ? `The ${pl.name} wants you to pull up your stakes near its cities.` : `The ${pl.name} demands ${n} ${PRICE[ask]}${ask === 'food' ? ' from your capital' : ''}.`;
  const o = { id: s.nextId++, from: p, type: 'demand', until: s.turn + 3, ask, n, text }; s.offers.push(o); ev.push({ type: 'offer', offer: o, seen: true });
}
function noWay(s, u, to) {
  const q = s.tiles[to], d = info(s, u), sea = q.elev < s.sea; if (sea && !d.sea) return `${d.name} cannot cross water.`; if (sea && d.trait === 'marine' && q.ground === 'deep') return `${d.name} can only cross shallow sea.`; if (!sea && d.trait === 'canoe') return `${d.name} can only cross sea and bared seabed.`; if (!sea && !d.land) return `${d.name} cannot leave the sea.`;
  if (q.ground === 'crag' && !sea && !knows(s, u.owner, 'roads') && !is(s, u.owner, 'inca')) return 'Mountains block the way until you research Mountain Roads.';
  if (q.owner >= 0 && q.owner !== u.owner && !atWar(s, u.owner, q.owner)) return `The ${s.players[q.owner].name} has closed its borders. Agree open borders or declare war.`; return 'There is no way there right now.';
}
const SHIFTS = ['move', 'attack', 'found', 'salvage', 'answer', 'reply', 'start'];
function act(s, a) {
  if (!s || !s.players) return no('There is no game in progress.'); if (s.over) return no('The game is over.'); if (!a || typeof a !== 'object') return no('Choose an action.');
  if (a.type === 'endTurn') return { ok: true, why: '', events: endTurn(s) };
  fill(s); const ev = [], was = SHIFTS.includes(a.type) ? expect(s) : null, why = perform(s, s.you, a, ev); if (!why) { explain(s, was, ev); checkAmbition(s, ev); record(s, ev); freshEvent(s); note(s, ev); } if (!why && s.over && s.story.shores.every(k => k.turn !== s.turn || k.sea !== s.sea)) keepShore(s); return { ok: !why, why, events: why ? [] : ev };
}

// ---------------------------------------------------------------- what needs the player next
function todo(s) {
  if (s.over) return []; const p = s.you, pl = s.players[p], o = [], mine = townsOf(s, p);
  for (const t of mine) if (t.stranded && !t.answer) o.push({ type: 'answer', id: t.id, text: `The sea has left ${t.name}` });
  for (const t of mine) if (t.start === null) o.push({ type: 'start', id: t.id, text: `Choose how ${t.name} begins` });
  if (s.event) o.push({ type: 'event', id: s.event.id, text: s.event.title });
  if (s.ambition.offers) o.push({ type: 'ambition', text: 'Choose an ambition' });
  for (const f of s.offers) o.push({ type: 'offer', id: f.id, text: f.type === 'demand' ? `The ${s.players[f.from].name} makes a demand` : `The ${s.players[f.from].name} has an offer` });
  const rest = DATA.turns - s.turn + 1, late = s.turn >= T.closing; if (mine.length && !pl.craft.study && Object.keys(DATA.crafts).some(c => canStudy(s, p, c)) && (!late || studies(s, p).some(c => c.ok && c.turns <= rest))) o.push({ type: 'study', text: 'Choose research' });
  for (const t of mine) if (!t.build && (!late || options(s, t.id).some(c => c.ok && c.turns <= rest && (c.id === 'homes' || (c.kind === 'work' && !c.ongoing) || (c.kind === 'unit' && pl.war.length))))) o.push({ type: 'build', id: t.id, text: `Choose what ${t.name} builds` });
  const occ = occupancy(s), us = [];
  for (const u of s.units) if (u.owner === p && !u.asleep && u.order === null) {
    const n = info(s, u).name;
    if (targetsOf(s, u).length) { us.push([0, u, `${n} can attack`]); continue; }
    if (u.kind === 'barge' && !siteCheck(s, p, u.i)) { us.push([1, u, mine.length ? 'Settlers can found a city' : 'Found your first city']); continue; }
    const full = u.moves >= fullMoves(s, u); if ((u.acted && info(s, u).trait !== 'hitrun') || u.moves <= 0 || (!full && u.moves < 2)) continue;
    if (!u.beached && !Object.keys(reachOf(s, u, occ)).length) continue;
    us.push([u.kind === 'barge' ? 2 : 3, u, u.beached ? `${n} is stranded` : `Move ${n}`]);
  }
  us.sort((a, b) => a[0] - b[0] || a[1].id - b[1].id).forEach(e => o.push({ type: 'unit', id: e[1].id, text: e[2] }));
  o.push({ type: 'end', text: s.turn >= DATA.turns ? 'Finish the game' : 'End turn' }); return o;
}

const STIRS = ['meet', 'war', 'deal', 'offer', 'built', 'study', 'capture', 'bare', 'stranded', 'beached', 'claim', 'discovery', 'ambition', 'ambitiondone', 'moved', 'over', 'threat', 'shore'];
/** True when nothing needs the player and nothing has just happened that is worth a look, so turns may run on. */
function quiet(s) {
  if (s.over || s.stir >= s.turn || todo(s).length > 1) return false; const left = nextEbb(s), me = s.players[s.you]; if (left && left <= 2) return false;
  return !s.units.some(u => me.war.includes(u.owner) && me.seen[u.i] === 2 && s.towns.some(t => t.owner === s.you && dist(t.i, u.i) <= 5));
}
/** Good uses for spare gold, best first. `action` can be passed straight to act. */
function bestBuys(s) {
  const p = s.you, pl = s.players[p], o = []; if (s.over) return o;
  for (const t of townsOf(s, p)) { const b = t.build; if (!b || b.kind === 'work' || b.have >= b.need) continue; const q = options(s, t.id).find(k => k.id === b.id && k.kind === b.kind), c = buyCost(s, p, b), n = q ? q.turns - 1 : 0, name = b.kind === 'unit' ? kindOf(s, p, b.id).name : DATA.buildings[b.id].name; if (n > 0) o.push({ type: 'buy', town: t.id, i: t.i, cost: c, value: n * 4, text: `Finish ${name} in ${t.name} ${n} turn${n > 1 ? 's' : ''} sooner`, action: { type: 'buy', town: t.id } }); }
  const m = shoreline(s, p); let k = 0;
  for (const c of claims(s).filter(c => !c.held && c.by !== p && c.mine + 3 > c.strength && (c.ok || c.why.startsWith('You need'))).sort((a, b) => (b.by >= 0) - (a.by >= 0) || b.mine - a.mine || a.i - b.i)) { if (k++ > 2) break; o.push({ type: 'stake', i: c.i, cost: c.stakeCost, value: 14 + (c.by >= 0 ? 5 : 0), text: c.by >= 0 ? `Take a shoreline tile from the ${s.players[c.by].name}` : m[c.i] && c.strength ? 'Break a tie for a shoreline tile' : 'Claim a shoreline tile nobody holds', action: { type: 'stake', to: c.i } }); }
  for (const q of pl.met) if (!offerBar(s, p, q, 'gift') && pl.stance[q] !== undefined && s.players[q].stance[p] < 0) o.push({ type: 'offer', to: q, i: null, cost: DATA.offers.gift.cost, value: 12, text: `Calm the ${s.players[q].name} with a gift`, action: { type: 'offer', to: q, kind: 'gift' } });
  return o.map(b => Object.assign(b, { ok: pl.salt >= b.cost })).sort((a, b) => b.ok - a.ok || b.value / b.cost - a.value / a.cost).slice(0, 5);
}
/** What each focus would give this city, and whether it changes anything. */
function leans(s, id) {
  const t = townOf(s, id); if (!t) return []; const keep = t.lean, now = townYield(s, t), l = LEANS.map(k => { t.lean = k; const y = townYield(s, t); return { id: k, yields: { food: y.food, work: y.work, salt: y.salt, lore: y.lore }, same: GOODS.every(g => y[g] === now[g]) }; }); t.lean = keep;
  return l.map(e => Object.assign(e, { why: e.same && e.id !== keep ? 'This changes nothing until the city grows.' : '' }));
}
/** siteScore, plus what a city here would really make on its first turn. */
function siteInfo(s, p, i) {
  const o = siteScore(s, p, i); if (!o.ok) return Object.assign(o, { first: null }); const pl = s.players[p], cap = pl.home === null, own = near(i, 1).filter(j => j !== i && pl.seen[j] && (s.tiles[j].owner < 0 || (s.tiles[j].owner === p && s.tiles[j].by === null))), was = own.map(j => s.tiles[j].by);
  own.forEach(j => { s.tiles[j].by = -7; }); const y = townYield(s, { id: -7, owner: p, i, pop: cap ? 2 : 1, lean: 'balanced', has: [], answer: null, cap: cap ? p : -1, start: null, boons: [{ g: 'work', n: T.supply, until: s.turn }] }); own.forEach((j, k) => { s.tiles[j].by = was[k]; });
  o.first = { food: y.food, work: y.work, salt: y.salt, lore: y.lore, supplies: T.supply, suppliesFor: T.supplyFor }; return o;
}

// ---------------------------------------------------------------- turn
function note(s, ev) { for (const e of ev) if (e.seen && !['chose', 'start', 'ambition', 'move', 'attack', 'ebbsoon', 'stranded'].includes(e.type)) s.log.push({ turn: s.turn, type: e.type, text: tell(s, e), i: e.i === undefined ? null : e.i }); if (s.log.length > 80) s.log.splice(0, s.log.length - 80); }
function tell(s, e) {
  const n = p => p === s.you ? 'You' : s.players[p] ? 'The ' + s.players[p].name : '', m = p => p === s.you ? 'you' : n(p).replace('The ', 'the '), L = { shore: 'agreed a shore pact', trade: 'agreed to trade', open: 'opened borders', truce: 'agreed a truce' };
  switch (e.type) {
    case 'found': return `${n(e.owner)} founded ${e.name}.`; case 'grow': return `${e.name} grew to ${e.pop}.`; case 'built': return `${e.name} finished ${e.title}.`; case 'capture': return `${n(e.by)} captured ${e.name}.${e.salt ? ` The capital held ${e.salt} gold, and ${e.from === s.you ? 'your' : 'their'} other cities are shaken.` : ''}`;
    case 'study': return `You learned ${DATA.crafts[e.id].name}.`; case 'meet': return `You met ${m(e.p)}.`; case 'offer': return `${n(e.offer.from)} made an offer.`; case 'war': return `${n(e.a)} declared war on ${m(e.b)}.`;
    case 'deal': return e.deal === 'gift' ? `${n(e.a)} sent a gift to ${m(e.b)}.` : `${n(e.a)} and ${m(e.b)} ${L[e.deal]}.`;
    case 'bare': return `The sea fell. ${e.tiles.length} tiles of new land appeared.`; case 'beached': return 'The falling sea stranded your ships.'; case 'salvage': return `Recovered ${e.salt} gold from a disbanded unit.`; case 'moved': return `${e.name} moved to the coast.`;
    case 'over': return `${n(e.winner)} won.`; default: return e.text || '';
  }
}
function endTurn(s) {
  fill(s); const began = s.turn, was = expect(s), ev = []; for (const pl of s.players) if (pl.id !== s.you && pl.alive && !s.over) aiTurn(s, pl.id, ev);
  if (!s.over) world(s, ev); explain(s, was, ev); record(s, ev, began); if (s.over) keepShore(s); freshEvent(s); if (ev.some(e => (e.seen && STIRS.includes(e.type)) || e.lost)) s.stir = s.turn; note(s, ev); return ev;
}
function economy(s, pl, ev) {
  const p = pl.id, me = p === s.you, inc = income(s, p); pl.salt += inc.salt;
  if (pl.salt < 0) { const debt = -pl.salt; pl.salt = 0; const us = unitsOf(s, p).filter(u => !info(s, u).civil).sort((a, b) => info(s, a).cost - info(s, b).cost || a.id - b.id); if (us.length > 1) { const u = us[0]; kill(s, u); ev.push({ type: 'note', text: `You could not pay your ${info(s, u).name}, so they disbanded.`, seen: me, i: u.i }); }
    const big = debt >= 4 && townsOf(s, p).filter(t => t.pop > 1).sort((a, b) => b.pop - a.pop || a.id - b.id)[0]; if (big) { big.pop--; big.need = growNeed(big.pop); big.food = 0; ev.push({ type: 'note', text: `You are out of gold. A citizen left ${big.name}.`, seen: me, i: big.i }); } }
  pl.craft.stock += inc.lore; const c = pl.craft.study;
  if (c && pl.craft.stock >= craftCost(s, p, c)) {
    pl.craft.stock -= craftCost(s, p, c); pl.craft.done.push(c); pl.craft.study = null; ev.push({ type: 'study', id: c, p, seen: me });
    for (const t of townsOf(s, p)) if (t.build && idle(t.build)) { t.spare += t.build.have; t.build = null; }   // something new may be worth building
  }
  for (const t of townsOf(s, p)) {
    t.boons = t.boons.filter(k => k.until >= s.turn); const y = townYield(s, t), b = t.build; const spare = y.food - t.pop * T.eat; t.food += spare > 0 && !me ? Math.max(1, Math.round(spare * DATA.levels[s.level].yield)) : spare;
    if (t.food < 0) { if (t.pop > 1) { t.pop--; t.food = Math.floor(growNeed(t.pop) / 2); t.need = growNeed(t.pop); ev.push({ type: 'note', text: `${t.name} is short of food and lost a citizen.`, i: t.i, seen: me }); } else t.food = 0; }
    else if (t.food >= t.need) { t.food = t.has.includes('store') ? Math.floor(t.need / 3) : 0; t.pop++; t.need = growNeed(t.pop); claim(s, t); ev.push({ type: 'grow', town: t.id, name: t.name, pop: t.pop, i: t.i, seen: me }); }
    if (!b) { t.spare = Math.min(20, t.spare + y.work); continue; }          // idle industry is mostly lost
    b.have += y.work + t.spare; t.spare = 0;
    if (DATA.works[b.id] && DATA.works[b.id].gate && t.hit >= s.turn) { t.spare = Math.min(20, y.work); b.have -= y.work; ev.push({ type: 'note', text: `${t.name} was attacked, so work on the Sea Gate stopped this turn.`, i: t.i, seen: me || vis(s, t.i) }); continue; }
    const boat = b.kind === 'unit' && DATA.units[b.id].sea && !DATA.units[b.id].land && !near(t.i, t.answer === 'channel' ? 4 : 1).some(i => s.tiles[i].elev < s.sea);
    // stop work when a rival finished it first, or the sea has gone
    if (boat || (b.kind !== 'unit' && cant(s, t, b.kind, b.id))) { t.spare = Math.min(b.have, 40); t.build = null; ev.push({ type: 'note', text: `${t.name} can no longer finish ${DATA[TABLE[b.kind]][b.id].name}. Its industry carries over.`, i: t.i, seen: me }); continue; }
    if (b.id === 'fund') { while (b.have >= b.need) { b.have -= b.need; pl.salt += DATA.works.fund.gain; } continue; }
    if (b.have < b.need) continue;
    if (b.id === 'homes') { t.pop++; t.need = growNeed(t.pop); claim(s, t); b.have = Math.min(20, b.have - b.need); b.need = costOf(s, t, 'building', 'homes'); b.bought = false; ev.push({ type: 'grow', town: t.id, name: t.name, pop: t.pop, i: t.i, seen: me }); continue; }
    let done = true; const d = DATA[TABLE[b.kind]][b.id];
    if (b.kind === 'unit') { done = !(b.id === 'barge' && t.pop < 2) && spawn(s, t, b.id); if (done && b.id === 'barge') { t.pop--; t.need = growNeed(t.pop); t.food = Math.min(t.food, t.need - 1); } }
    else { t.has.push(b.id); if (b.id === 'gate1') for (const o of s.players) for (const i of near(t.i, 3)) if (!o.seen[i]) o.seen[i] = 1;   // everyone learns where it stands
      if (b.id === 'walls') t.hp += T.wallHp; claim(s, t); t.harbour = harbourState(s, t); }
    if (!done) { b.have = b.need; continue; }                               // waits for room or a second citizen
    t.spare = Math.min(20, b.have - b.need); t.build = null; if (b.kind === 'building') pl.tally.built++; else if (b.kind === 'work' && d.great) pl.tally.works++;
    ev.push({ type: 'built', town: t.id, name: t.name, id: b.id, kind: b.kind, title: b.kind === 'unit' ? kindOf(s, p, b.id).name : d.name, owner: p, i: t.i, seen: me || b.kind === 'work' });
    if (b.id === 'gate3') { finish(s, p, 'gate', ev); return; }
  }
}
function world(s, ev) {
  for (const pl of s.players) if (pl.alive && !s.over) economy(s, pl, ev);
  if (s.over) return;
  for (const u of s.units) if (!u.acted && u.hp < 10) { const q = s.tiles[u.i]; u.hp = Math.min(10, u.hp + (q.town !== null ? 3 : q.owner === u.owner ? 2 : 1) + (NB[u.i].some(j => { const m = unitAt(s, j); return m && m.kind === 'tender' && m.owner === u.owner; }) ? 3 : 0) + (perk(s, u.owner, 'mend') ? 2 : 0)); }
  for (const t of s.towns) if (t.hit < s.turn) t.hp = Math.min(maxHp(t), t.hp + T.townMend);
  const fell = DATA.ebbs.includes(s.turn); if (fell) { keepShore(s); ebb(s, ev); checkAmbition(s, ev, true); s.waiting.push({ when: 'fall' }); }
  for (const q of s.tiles) if (q.ground === 'mud' && s.turn - q.bared >= (q.owner >= 0 && is(s, q.owner, 'egypt') ? A.floodTurns : DATA.mudTurns)) q.ground = q.bed;
  if (s.turn >= DATA.turns) { finish(s, standing(s).find(q => s.players[q.p].alive).p, 'power', ev); return; }
  s.turn++; s.lead = standing(s)[0].p; if (fell || s.turn === 2) offerAmbitions(s, ev);
  if (fell) for (const pl of s.players) if (pl.alive && pl.id !== s.you && rnd(s) < DATA.levels[s.level].find) { const k = ['stake', 'trade', 'mend', 'study', 'buy'].filter(q => !pl.perks.includes(q)); if (k.length) pl.perks.push(k[ri(s, k.length)]); }
  for (const pl of s.players) { pl.deals = pl.deals.filter(d => d.until > s.turn); if (s.turn % 3 === 0) { pl.mood = pl.mood.map(m => m - Math.sign(m)); pl.shore = pl.shore.map(m => m - Math.sign(m)); } }
  s.offers = s.offers.filter(o => o.until > s.turn && (o.type === 'demand' ? s.players[o.from].alive && !atWar(s, o.from, s.you) && !(o.shore && !o.tiles.some(i => shoreTile(s, i) && s.tiles[i].owner < 0)) : !offerBar(s, o.from, s.you, o.type))); refreshStance(s);
  for (const u of s.units) { u.top = u.moves = maxMoves(s, u); u.acted = false; u.ran = 0; }
  for (const pl of s.players) if (pl.alive) look(s, pl.id, ev);
  const me = s.players[s.you];
  for (const u of s.units.slice()) if (u.owner === s.you) {
    if (u.asleep && me.war.length && s.units.some(x => me.war.includes(x.owner) && dist(x.i, u.i) <= 3 && me.seen[x.i] === 2)) u.asleep = false;
    if (u.order !== null) { const r = trail(spread(s, u), u.i, u.order); if (!r.length || !moveAlong(s, u, r, ev).length || u.i === u.order) u.order = null; }
  }
  for (const e of ev) if (e.type === 'meet' && (e.a === s.you || e.b === s.you)) s.waiting.push({ when: 'meet', rival: e.p, i: null });
  while (s.waiting.length > 3) s.waiting.shift();
  if (s.turn >= T.closing) { s.event = null; s.waiting = []; s.ambition.offers = null; s.offers = s.offers.filter(o => o.type === 'truce'); }
  else if (!s.event) { const w = s.waiting.shift(); if (w) openEvent(s, [w.when], w.when === 'meet' ? { rival: w.rival } : {}, ev); if (!s.event && s.turn >= s.nextEvent) openEvent(s, s.turn < 12 ? ['start'] : nextEbb(s) ? ['turn', 'start'] : ['turn', 'start', 'fall'], {}, ev); }
  if (s.turn === T.closing) { const z = standing(s).filter(q => s.players[q.p].alive), me0 = z.find(q => q.p === s.you), o = z.find(q => q.p !== s.you); if (me0 && o) { const g = me0.total - o.total; ev.push({ type: 'threat', p: o.p, i: null, text: `${DATA.turns - s.turn + 1} turns left. ${g > 0 ? `You lead the ${s.players[o.p].name} by ${g} Power.` : g < 0 ? `The ${s.players[o.p].name} leads you by ${-g} Power.` : `You and the ${s.players[o.p].name} are level.`} Taking a city now swings the most.`, seen: true }); } }
  checkAmbition(s, ev);
  const left = nextEbb(s); if (left && left <= 3) ev.push({ type: 'ebbsoon', in: left, seen: true });
}
function ebb(s, ev) {
  const wet = s.towns.map(t => touches(s, t.i, s.sea)), tiles = []; s.sea--;
  for (let i = 0; i < N; i++) { const q = s.tiles[i]; if (q.elev === s.sea) { q.ground = 'mud'; q.bared = s.turn; tiles.push(i); } }
  depth(s);
  const got = s.players.map(() => 0), won = got.slice(), lost = got.slice(); s.sea++; const line = shoreline(s); s.sea--;
  for (const i of tiles) { // new land goes to the strongest claim
    const q = s.tiles[i], k = s.stakes[i]; if (q.owner < 0 && line[i]) { const p = leads(line[i]); if (p >= 0) { q.owner = p; const t = foot(s, p, i); q.by = t && dist(t.i, i) <= T.bareClaim ? t.id : null; } }
    if (q.owner >= 0) got[q.owner]++; if (k) k.forEach((n, p) => { if (n) { if (q.owner === p) { won[p]++; q.ground = q.bed; } else lost[p]++; } });
  }
  s.stakes = {}; for (const pl of s.players) { pl.tally.won += won[pl.id]; pl.vexed = []; for (const o of pl.met) { if (!pl.pushed[o]) pl.shore[o] = Math.min(18, pl.shore[o] + 6); pl.pushed[o] = 0; } }
  ev.push({ type: 'bare', tiles, sea: s.sea, ebb: -s.sea, seen: true });
  for (const pl of s.players) if (got[pl.id]) { // being there when the sea falls pays at once
    const salt = got[pl.id] * T.bareGold + won[pl.id] * T.wonGold, lore = got[pl.id] * T.bareLore + won[pl.id] * T.wonLore; pl.salt += salt; pl.craft.stock += lore;
    ev.push({ type: 'claim', p: pl.id, tiles: got[pl.id], won: won[pl.id], lost: lost[pl.id], salt, lore, text: `Your cities claimed ${got[pl.id]} tiles of new land: +${salt} gold and +${lore} knowledge${won[pl.id] ? `, much of it for ${won[pl.id]} staked tile${won[pl.id] > 1 ? 's, which are' : ', which is'} ready to work at once` : ''}.${lost[pl.id] ? ` You lost ${lost[pl.id]} staked tile${lost[pl.id] > 1 ? 's' : ''}.` : ''}`, seen: pl.id === s.you });
  } const ships = [];
  for (const u of s.units) { const d = info(s, u); if (d.sea && !d.land && s.tiles[u.i].elev >= s.sea && !u.beached && d.trait !== 'canoe') { u.beached = true; u.order = null; u.asleep = false; if (u.owner === s.you) ships.push(u.id); } }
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
  if (s.turn < T.closing) aiEvent(s, p, lvl, ev); aiTalk(s, p, mind, lvl, ev); if (s.turn < T.closing - 2) aiDemand(s, p, lvl, ev); aiPress(s, p, mind, lvl, ev); aiStake(s, p, mind, lvl, ev);
  aiUnits(s, p, mind, ev, memo); if (s.over || !pl.alive) return;
  for (const t of townsOf(s, p)) {
    const hot = danger(s, t) > 0;
    if (!t.build || idle(t.build) || (hot && !guard(s, t) && t.build.kind !== 'unit')) { const c = aiBuild(s, p, t, mind, lvl, memo, left); if (c) go(s, p, { type: 'build', town: t.id, kind: c.kind, id: c.id }, ev); }
    const b = t.build, inc = income(s, p).salt;
    if (b && b.kind !== 'work' && b.have < b.need) { const rush = hot && b.kind === 'unit', keep = rush ? 0 : (left && left < 4 && t.has.includes('harbour') ? 45 : 12) + (inc < 0 ? -inc * 5 : 0); if (pl.salt - buyCost(s, p, b) >= keep) go(s, p, { type: 'buy', town: t.id }, ev); }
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
function danger(s, t) { const me = s.players[t.owner]; let n = 0; if (me.war.length) for (const u of s.units) if (me.war.includes(u.owner) && dist(u.i, t.i) <= 5 && me.seen[u.i] === 2 && info(s, u).att > 1) n++; return n; }
function guard(s, t) { const u = unitAt(s, t.i); return u && u.owner === t.owner && !info(s, u).civil ? u : null; }
function sitesFor(s, p, memo) {
  if (memo.sites) return memo.sites; const seen = s.players[p].seen, o = [];
  for (let i = 0; i < N; i++) if (seen[i] && s.tiles[i].elev >= s.sea && !siteCheck(s, p, i)) { const v = siteScore(s, p, i).score; if (v > 12) o.push({ i, v }); }
  return (memo.sites = o.sort((a, b) => b.v - a.v || a.i - b.i));
}
function aiBuild(s, p, t, mind, lvl, memo, left) {
  const opts = options(s, t.id).filter(o => o.ok), us = unitsOf(s, p), mine = townsOf(s, p), pl = s.players[p], soon = left && left <= 8 ? s.sea - 1 : s.sea, y0 = townYield(s, t), y1 = townYield(s, t, soon, true);
  const cnt = k => us.filter(u => u.kind === k).length + mine.filter(q => q.build && q.build.id === k).length, W = [1.3, 1.15, pl.salt < 20 ? 1 : 0.75, 1.05 * (0.6 + mind.lore * 0.45)];
  const army = us.filter(u => !info(s, u).civil && !info(s, u).scout), hot = danger(s, t), end = DATA.turns - s.turn, sites = sitesFor(s, p, memo);
  const want = mine.length * (pl.war.length ? 1.5 : 0.8) + (pl.plan >= 0 ? 4 : 0) + (pl.plan >= 0 && gateOf(s, pl.plan) ? 3 : 0) + mind.war * lvl.war * (s.turn > 14 ? 3 : 0), cap = Math.max(mine.length * 0.5, want * lvl.army); let b = null, bv = -1e9;
  for (const o of opts) {
    let v = 0;
    if (o.kind === 'building') {
      t.has.push(o.id); const a = townYield(s, t), c = townYield(s, t, soon, true); t.has.pop();
      GOODS.forEach((g, n) => { v += ((a[g] - y0[g]) * 0.4 + (c[g] - y1[g]) * 0.6) * W[n]; }); v *= Math.min(end, 26);
      if (o.id === 'homes') v = Math.min(end, 20) * 3 + 20; if (o.id === 'store') v += t.pop * 3; if (o.id === 'walls') v += pl.war.length ? 30 + hot * 25 : s.turn > 12 ? 12 : 2; if (o.id === 'drill') v += mind.war * 30 + pl.war.length * 10;
      if (o.id === 'hall') v += near(t.i, radius(t) + 1).filter(i => s.tiles[i].owner < 0 && s.tiles[i].elev >= soon).length * 5; if (o.id === 'pumps' && left && left < 5) v += 20;
      v = v / o.cost * 22;
    } else if (o.kind === 'work') {
      const d = DATA.works[o.id]; v = d.repeat ? 1 : o.turns >= end - (d.gate ? 2 : 0) ? -9 : d.gate ? (d.gate > 1 ? 80 : 22 + mind.gate * 40) : 20 + y0.work * 1.2;
    } else if (o.id === 'barge') {
      const goers = cnt('barge'); v = sites.length > goers && goers < 2 && mine.length + goers < Math.min(4 + mind.land * 3, lvl.first + Math.floor((s.turn - 2) / lvl.each)) && end > 12 ? 26 + mind.land * 10 - mine.length * 3 + (sites[goers].v - 20) * 0.5 - (hot ? 25 : 0) : -9;
    } else if (o.id === 'skiff') v = cnt('skiff') < 1 && s.turn < 40 ? (s.turn < 14 ? 34 : 8) : -5;
    else if (o.id === 'wader') v = cnt('wader') < 1 && s.turn < 30 ? 14 : -5;
    else if (o.id === 'tender') v = army.length > 4 && cnt('tender') < 1 && pl.war.length ? 16 : -5;
    else {
      const d = kindOf(s, p, o.id), k = cnt(o.id); v = (cap - army.length) * 9 + (hot && !guard(s, t) ? 60 : hot * 10) + (d.att * mind.war + d.def * (1 - mind.war)) * 1.6 - o.cost * 0.12; if (pl.salt < 8 && income(s, p).salt < 0) v -= 25;
      v += o.id === 'spear' ? (k < mine.length ? 6 : -k * 2) : -k * 2.5; if (o.id === 'crab') v += pl.plan >= 0 && k < 2 ? 14 : -10; if (o.id === 'raft') v += (pl.people === 'azure' ? 8 : 0) - (left && left < 6 ? 12 : 0);
    }
    v += rnd(s) * 3; if (v > bv) { bv = v; b = o; }
  }
  return b;
}
const gateOf = (s, q) => s.towns.find(t => t.owner === q && t.has.includes('gate1'));
function aiTalk(s, p, mind, lvl, ev) {
  const pl = s.players[p], m = might(s, p); if (pl.plan >= 0 && !atWar(s, p, pl.plan)) pl.plan = -1;
  for (const q of pl.met) {
    if (!s.players[q].alive) continue; const st = pl.stance[q], n = might(s, q), bar = k => offerBar(s, p, q, k), offer = k => go(s, p, { type: 'offer', to: q, kind: k }, ev);
    if (atWar(s, p, q)) { if (pl.plan < 0 || gateOf(s, q)) pl.plan = q; const long = s.turn - pl.warAt[q] > 14; if (!(gateOf(s, q) && m > n * 0.5) && ripe(s, p, q) && s.turn >= pl.waits[q] && (edgeOf(s, p, q) < -10 || long) && rnd(s) < 0.3) { if (q !== s.you) offer('truce'); else if (!s.offers.some(o => o.from === p)) askPeace(s, p, ev); } continue; }
    const gate = gateOf(s, q), close = !!gate || s.towns.some(t => t.owner === q && pl.seen[t.i] && townsOf(s, p).some(k => dist(k.i, t.i) <= 13));
    const itch = -st * 0.6 + mind.war * 45 * lvl.war + (gate ? (gate.has.includes('gate2') ? 45 : 20) : 0) + clamp((m / (n + 6) - 1) * 25, -40, 35) + (s.lead === q ? 2 : 0);
    const provoked = pl.mood[q] <= -25;
    if (!bar('war') && s.turn > 16 && (q !== s.you || s.turn >= lvl.warFrom || provoked) && close && pl.war.length < (gate ? 2 : 1) && m > (gate ? 10 : 14) && itch > (gate ? 20 : 36) && rnd(s) < (gate ? 0.5 : 0.3 * lvl.war)) {
      if (q === s.you && !(s.turn - pl.warnAt >= (gate && s.level !== 'calm' ? 1 : lvl.warn) && s.turn - pl.warnAt <= lvl.warn + 8)) { if (s.turn - pl.warnAt > lvl.warn + 8) { pl.warnAt = s.turn; const c = townsOf(s, p).sort((x, y) => Math.min(...townsOf(s, q).map(t => dist(t.i, x.i))) - Math.min(...townsOf(s, q).map(t => dist(t.i, y.i))))[0]; ev.push({ type: 'threat', p, i: c && pl.met.includes(q) && s.players[q].seen[c.i] ? c.i : null, text: `The ${pl.name} is gathering its army and may declare war on you. A gift or a trade deal could calm them.`, seen: true }); } continue; }
      startWar(s, p, q, ev); pl.plan = q; continue; }
    if (!bar('trade') && st + mind.trade * 18 > 4 && rnd(s) < 0.12 + mind.trade * 0.12) offer('trade'); else if (!bar('shore') && st > 0 && s.turn >= T.shoreFrom && mind.war < 0.7 && rnd(s) < 0.06) offer('shore'); else if (!bar('open') && st > 22 && rnd(s) < 0.05) offer('open');
  }
}
function step(s, u, sp, to, ev) { const r = trail(sp, u.i, to); return r.length > 1 && moveAlong(s, u, r, ev).length > 0; }
function aiUnits(s, p, mind, ev, memo) {
  const pl = s.players[p], taken = new Set(), us = unitsOf(s, p).sort((a, b) => (info(s, b).range - info(s, a).range) || a.id - b.id);
  for (const u of us) {
    if (s.over) return; if (!s.units.includes(u)) continue; const d = info(s, u);
    if (u.beached) { const sp = spread(s, u), sea = near(u.i, 4).filter(i => s.tiles[i].elev < s.sea && sp.cost[i] < 1e9).sort((a, b) => sp.cost[a] - sp.cost[b])[0]; if (sea === undefined || (d.scout && s.turn > 25) || !step(s, u, sp, sea, ev)) go(s, p, { type: 'salvage', unit: u.id }, ev); continue; }
    if (u.kind === 'barge') { aiSettle(s, p, u, ev, memo, taken); continue; }
    if (d.scout) { const k = targetsOf(s, u).find(i => fight(s, u, i).kills); if (k !== undefined) strike(s, u, k, ev); else aiScout(s, p, u, ev, taken); continue; }
    if (u.kind === 'tender' || (d.trait === 'runner' && pl.war.length && us.some(x => s.units.includes(x) && !info(s, x).civil && !info(s, x).scout))) { const f = us.filter(x => s.units.includes(x) && x !== u && !info(s, x).civil && !info(s, x).scout && info(s, x).land).sort((a, b) => a.hp - b.hp)[0]; if (f && dist(f.i, u.i) > 1) { const r = trail(spread(s, u), u.i, f.i); if (r.length > 2) moveAlong(s, u, r.slice(0, -1), ev); } continue; }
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
function rideOff(s, u, foes, ev) { // after shooting, get out of reach
  if (s.over || !s.units.includes(u) || u.moves <= 0) return; const threat = foes.filter(x => s.units.includes(x)), gap = i => Math.min(4, ...threat.map(x => dist(x.i, i))); let b = -1, bv = gap(u.i);
  for (const k in reachOf(s, u)) if (gap(+k) > bv) { bv = gap(+k); b = +k; }
  if (b >= 0) step(s, u, spread(s, u), b, ev);
}
function aiFight(s, p, u, d, mind, ev, taken) {
  const pl = s.players[p], occ = occupancy(s), mine = townsOf(s, p), here = s.tiles[u.i].town, home = here !== null ? townOf(s, here) : null, dry = i => s.tiles[i].elev >= s.sea;
  const foes = pl.war.length ? s.units.filter(x => pl.war.includes(x.owner) && pl.seen[x.i] === 2) : [], foeT = pl.war.length ? s.towns.filter(t => pl.war.includes(t.owner) && pl.seen[t.i]) : [];
  if (foes.length || foeT.length) {                                         // strike, moving first if that opens a good attack
    const rc = u.moves > 0 && !(home && danger(s, home) > 0 && d.range === 1) ? reachOf(s, u, occ) : {}, spots = [u.i].concat(Object.keys(rc).map(Number)), all = foes.map(x => x.i); let b = null, bv = 0.4;
    for (const t of foeT) if (pl.seen[t.i] === 2 && !all.includes(t.i)) all.push(t.i);
    for (const i of all) for (const f of spots) {
      const g = dist(i, f); if (g === 0 || !hits(s, u, d, i, f)) continue; const r = fight(s, u, i, f), town = r.town !== null;
      const v = r.deal * (town ? 0.75 : 1) + (r.kills ? (town ? 40 : 7) : 0) - r.take * (1.15 - mind.war * 0.45) - (r.dies ? 9 : 0) + (dry(f) ? DATA.ground[s.tiles[f].ground].def * 2 : 0) + (d.range > 1 ? g * 0.7 : 0) - (f === u.i ? 0 : 0.2);
      if (v > bv) { bv = v; b = [f, i]; }
    }
    if (b) { if (b[0] !== u.i) step(s, u, spread(s, u, occ), b[0], ev); if (targetsOf(s, u).includes(b[1])) { strike(s, u, b[1], ev); if (d.trait === 'hitrun') rideOff(s, u, foes, ev); return; } }
  }
  if (d.trait === 'legion' && !home && !fortBar(s, u) && (foes.some(x => dist(x.i, u.i) <= 3) || foeT.some(t => dist(t.i, u.i) <= 3) || (s.tiles[u.i].owner === p && s.tiles.some(q => q.owner >= 0 && q.owner !== p && near(u.i, 4).some(j => s.tiles[j] === q))))) { go(s, p, { type: 'fort', unit: u.id }, ev); return; }
  if (u.moves > 0 && musterAt(s, p, u, d, ev)) return;
  if (u.moves <= 0 || home) { if (u.moves <= 0 || guard(s, home) === u) return; }   // the unit in a city stays to guard it
  const sp = spread(s, u, occ);
  if (d.land) {
    if (u.hp < 5) { const h = mine.filter(t => sp.cost[t.i] < 1e9 && !unitAt(s, t.i)).sort((a, b) => sp.cost[a.i] - sp.cost[b.i])[0]; if (h) { step(s, u, sp, h.i, ev); return; } }
    const h = mine.filter(t => !guard(s, t) && !taken.has(-1 - t.id) && sp.cost[t.i] < 40).sort((a, b) => (danger(s, b) - danger(s, a)) * 10 + sp.cost[a.i] - sp.cost[b.i])[0]; if (h) { taken.add(-1 - h.id); step(s, u, sp, h.i, ev); return; }
  }
  let goal = -1, gv = 1e9; const strong = pl.plan < 0 || might(s, p) > might(s, pl.plan) * (1.05 - mind.war * 0.4);
  for (const x of foes) if (mine.some(t => dist(t.i, x.i) <= 4)) for (const j of NB[x.i]) if (occ[j] < 0 && sp.cost[j] < gv) { gv = sp.cost[j]; goal = j; }
  if (goal < 0 && strong) for (const t of foeT) for (const j of near(t.i, reachTo(d, true))) if (j !== t.i && occ[j] < 0 && sp.cost[j] < 1e9) { const v = sp.cost[j] + townDef(s, t) * 1.5 - (t.cap >= 0 ? 5 : 0) - (t.has.includes('gate1') ? 25 : 0); if (v < gv) { gv = v; goal = j; } }
  if (goal < 0) for (let i = 0; i < N; i++) { const f = s.tiles[i].find; if ((f === 'wreck' || f === 'ruin') && dry(i) && pl.seen[i] && !taken.has(i) && sp.cost[i] < 12 && sp.cost[i] < gv) { gv = sp.cost[i]; goal = i; } }
  if (goal >= 0 && goal !== u.i) { taken.add(goal); step(s, u, sp, goal, ev); }
}

// ---------------------------------------------------------------- new game
/** The player's empire, then three rivals by seed, with no two colours that look alike. */
function pickRivals(s, people) {
  const ids = [people], pool = Object.keys(DATA.peoples).filter(k => k !== people);
  while (ids.length < 4) { const k = pool.splice(ri(s, pool.length), 1)[0]; if (!ids.includes(DATA.peoples[k].clash)) ids.push(k); }
  return ids;
}
/** Mountains are kept from the south of every start, so an Inca start gets two on its other sides. */
function raisePeaks(s, st) {
  const y0 = (st / W0) | 0, free = near(st, 2).filter(i => { const t = s.tiles[i]; return i !== st && t.elev >= 0 && !t.find && ((i / W0) | 0) <= y0; }).sort((a, b) => dist(b, st) - dist(a, st) || s.tiles[b].elev - s.tiles[a].elev || a - b);
  let n = near(st, 2).filter(i => s.tiles[i].ground === 'crag').length;
  for (const i of free) { if (n >= 2) break; const t = s.tiles[i]; if (t.ground === 'crag') continue; t.ground = 'crag'; t.elev = Math.max(3, t.elev); n++; }
}
function newGame(o) {
  o = o || {}; const seed = (Number(o.seed) || 1) >>> 0, people = has(DATA.peoples, o.people) ? o.people : 'crimson', level = has(DATA.levels, o.level) ? o.level : 'fair';
  const s = { v: 2, seed, rng: (Math.imul(seed, 2654435761) + 12345) >>> 0, level, turn: 1, sea: 0, W: W0, H: H0, you: 0, over: null, tiles: [], players: [], towns: [], units: [], offers: [], log: [], names: [], lead: -1, nextId: 1, stakes: {}, event: null, told: [], past: (Array.isArray(o.seenEvents) ? o.seenEvents : []).filter(e => typeof e === 'string' && has(DATA.events, e)).slice(-60), lastEvent: -9, waiting: [], nextEvent: 3, ambition: { offers: null, active: null }, aimed: [], stir: 1, pressAt: -99, story: { moments: [], shores: [] } };
  const m = makeMap(s), site = m.site.slice(), ids = pickRivals(s, people); s.tiles = m.tiles; depth(s);
  for (let k = 3; k > 0; k--) { const j = ri(s, k + 1), x = site[k]; site[k] = site[j]; site[j] = x; }
  ids.forEach((id, p) => s.players.push({ id: p, people: id, name: DATA.peoples[id].name, salt: T.startSalt + (p ? DATA.levels[level].salt : 0), craft: { study: null, done: [], stock: T.startLore }, perks: [], tally: { loot: 0, built: 0, wins: 0, won: 0, works: 0 }, shore: [0, 0, 0, 0], pushed: [0, 0, 0, 0], vexed: [], demanded: -9, scars: [0, 0, 0, 0], waits: [0, 0, 0, 0], quarrel: null, warnAt: -99, pressed: -99, met: [], stance: [0, 0, 0, 0], mood: [0, 0, 0, 0], asked: [0, 0, 0, 0], warAt: [0, 0, 0, 0], plan: -1, deals: [], war: [], alive: true, home: null, seen: new Array(N).fill(0) }));
  ids.forEach((id, p) => { if (id === 'inca') raisePeaks(s, site[p]); });
  ids.forEach((id, p) => { addUnit(s, p, 'barge', site[p]); const j = NB[site[p]].find(q => s.tiles[q].elev >= 0 && s.tiles[q].ground !== 'crag'); if (j !== undefined) addUnit(s, p, 'wader', j); });
  refreshStance(s); for (let p = 0; p < 4; p++) look(s, p, null); return s;
}

/** Merged data for a unit, a unit's number, or a kind of unit owned by `player`. */
function unitInfo(s, u, p) { if (typeof u === 'number') u = unitOf(s, u); if (u && typeof u === 'object') return s.players[u.owner] && info(s, u) || null; const pl = s.players[p === undefined ? s.you : p]; return pl && has(DATA.units, u) ? TROOPS[pl.people][u] : null; }
const Core = { DATA, newGame, act, reach, targets, path, preview, options, studies: s => studies(s, s.you), yields, income, siteScore: siteInfo, todo, claims, story, replyBar, stakeCost: (s, i) => idx(i) ? stakeCost(s, s.you, i) : 0, starts, quiet, bestBuys, leans, standing, near, dist, isSea, willBare,
  // read-only additions to the brief
  nextEbb, unitInfo, fortBar: (s, id) => { const u = unitOf(s, id); return u ? fortBar(s, u) : 'Choose a unit.'; }, answers, coastSites, reasons, offerBar, unitAt, townOf, unitOf, maxMoves: fullMoves, craftCost: (s, id) => has(DATA.crafts, id) ? craftCost(s, s.you, id) : 0, radius, maxHp,
  buyCost: (s, id) => { const t = townOf(s, id); return t && t.build && t.build.kind !== 'work' ? buyCost(s, t.owner, t.build) : 0; },
  wouldAccept: (s, to, type) => !!s.players[to] && aiAccepts(s, to, s.you, type) };
root.Core = Core; if (typeof module !== 'undefined' && module.exports) module.exports = Core;
})(typeof globalThis !== 'undefined' ? globalThis : this);
