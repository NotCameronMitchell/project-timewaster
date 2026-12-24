# Pangaea Rising

**In one sentence:** a turn-based empire game for phones, set on a drowned world whose sea is draining away: explore, settle, grow, research, trade and fight for a map that keeps getting bigger under you.

An ORIGINAL game. Use no names, leaders, icons, text, art, layouts or signature tech/building/wonder lists from any existing 4X game. Real historical empires are used (owner's request); no named leaders, and nothing about them modelled on how another game portrays them.

## Names (owner's instruction: he disliked quaint, twee naming)
Plain, strong and clear on first reading. Ordinary words a new player already knows: Scout, Settler, Spearmen, Archers, Warship, Harbour, Market, Sailing. A little grandeur for places and great works is fine. NO folksy compounds, dialect, nautical whimsy, puns or cute blurbs. Blurbs say what the thing does. City names: real historical cities of that empire, correctly spelled, capital first (Rome, Angkor, Niani, Thanjavur).
Player-facing terms: food, **industry** (id `work`), **gold** (id `salt`), **knowledge** (id `lore`); **research** (crafts); **Sea Fall** (an Ebb); **Power** (standing); cities (towns). Ids in the interface below stay as written; only shown text changes.

## Empires
The premise is alternate history: the seas rose, the old world drowned, and now the water is falling. Treat each empire with respect and accuracy: no stereotypes, sacred images or caricature. Each has ONE signature ability the player can feel, plus its AI temperament:
Twelve to choose from; four per game: the player's pick plus three rivals drawn by seed. Never put a clashing colour pair in one game: crimson/ottoman, jade/aztec, azure/mongol, gold/inca. Abilities are our own; numbers are Core's to tune.

| id | Empire | Colour | Capital | Signature ability | Emblem |
|---|---|---|---|---|---|
| crimson | Roman | #d63b34 | Rome | land units move further inside own borders | laurel wreath |
| jade | Khmer | #2f9468 | Angkor | stranded cities recover better; cheaper canals | lotus |
| gold | Mali | #efb12c | Niani | trade deals and markets pay more | sun disc |
| azure | Chola | #3f6fd1 | Thanjavur | stronger, further-reaching ships | ship under sail |
| persia | Persian (Achaemenid) | #7d4bb0 | Persepolis | gold from each different kind of ground owned | eight-point star |
| mongol | Mongol | #58b9dc | Karakorum | mounted troops hit harder after a long move | bow |
| inca | Inca | #e8752a | Cusco | works mountains; units can cross them | stepped block |
| aztec | Aztec | #17a39a | Tenochtitlan | shallow water beside a city gives much more food | reed island |
| ottoman | Ottoman | #8f2742 | Constantinople | siege engines are cheaper and set up faster | tulip |
| han | Han | #e88fa8 | Chang'an | research costs less in large cities | knotted cord |
| aksum | Aksumite | #efe6d2 | Aksum | harbours earn gold for each empire met | tall stele |
| egypt | Egyptian | #8a5a34 | Memphis | newly bared land turns fertile sooner | reed |

### Signature troops
One per empire. It REPLACES a basic unit (same unit id slot, so nobody gets an extra roster entry), costs about the same, and does something new rather than having bigger numbers. Shown with a small star. Historical troop types only, with our own designs and effects.

| id | Signature troop | Replaces | What's special |
|---|---|---|---|
| crimson | Legionary | spear | stronger beside another Legionary; can build a fort on its tile |
| jade | War Canoe | raft | also crosses mud and newly bared land, so a Sea Fall never strands it |
| gold | Sofa Guard | slinger | earns gold for each enemy it defeats |
| azure | Velaikkara Guard | spear | attacks from the sea at full strength |
| persia | Sparabara | slinger | carries a tall shield: hard to hurt from range |
| mongol | Horse Archer | strider | shoots at range 2, then may still move |
| inca | Chaski Runner | wader | very fast over any land; units starting beside it move 1 further |
| aztec | Cuachic Champion | spear | fights at full strength however wounded |
| ottoman | Great Bombard | crab | range 3 against cities, slow to move |
| han | Crossbowmen | slinger | ignores terrain and wall defence |
| aksum | Sarawit Spearmen | spear | stronger within 2 tiles of an own harbour |
| egypt | Khopesh Infantry | spear | stronger and faster on newly bared land |

**Whole-army look:** every other land unit and ship also changes by empire (helmet, shield shape, cloth pattern, weapon, sail and hull), recognisable at normal phone zoom while its ROLE stays obvious from silhouette. The owner's flag always stays.

## Principles
1. **The sea is the main character.** Every Sea Fall must change what the best plan is, and be a spectacle.
2. **One thumb, one decision at a time.** The big button always says what needs you next. Nothing needs hover, precision or a manual.
3. **No single habit wins.** Waiting, spamming one unit or one building must lose to someone reading the map. (Owner's note from an earlier game: "I always waited".)
4. **It looks like a place.** Tactile, sunlit, crafted, epic in scale.

A full game: 60 turns, 25-40 minutes, saved every turn.

## Look
A new continent on its first morning. Towering chalk cliffs, wet sand, kelp, coral, verdigris copper domes, deep teal water over pale shoals. Cities grow from landing camps to stone harbours, domes and towers, with banners in the owner's colour. Interface: bold and solid like painted enamel and carved stone; chunky, confident, clear. NOT: navy-and-gold, glass panels, parchment, purple gradients, neon, emoji, all-caps labels, generic low-poly.
Empires, colours and emblems: see the table under Empires. Emblems are our own drawings, distinguishable without colour.

## Rules v1 (numbers live in Core.DATA, tune freely after simulation)
- **Map:** 30x22 hexes, pointy-top, odd-r offset, `i = y*W + x`. Integer `elev` -4..4. A tile is sea if `elev < sea`. `sea` starts 0 and falls by 1 at the end of turns 15, 30 and 45 (a **Sea Fall**) to -3. elev -4 is sea for ever. About 38% land at the start, 70% at the end. Four start sites on separate islands or headlands; seabed ridges link them later, so contact and war ramp up. The next shoreline is always previewable: that's what players plan around.
- **Ground:** land `meadow, scrub, dune, wood, crag` (crag = mountain, impassable to most); newly bared seabed is `mud` for 5 turns (slow, poor), then becomes its hidden `bed` type: `kelpbed` (rich food), `saltpan` (rich gold), `reef` (industry), `silt` (plain). Shallow sea is workable by cities; deep sea is not. **Finds** on tiles: spring, clay, shellbank, timber, copper, and seabed-only wreck and ruin (one-off reward for the first unit there).
- **Goods:** food (growth), work (building), salt (money: buy, upkeep, deals), lore (research).
- **Cities:** pop works the best tiles in radius 1, then 2, automatically by a player-set lean (balanced/food/work/salt/lore). One thing in the making at a time; can be bought. ~12 buildings, each a real choice, several tied to the water: a harbour is excellent while the city touches sea and near useless when stranded. At a Sea Fall, a stranded city may answer once: `follow` **Move to the coast** (up to 3 tiles to new shore, lose 1 pop and one building), `dig` **Turn inland** (inland bonus for good), or `channel` **Cut a canal** (costs industry/gold, keeps the harbour alive).
- **Units:** few and distinct (~9): sea scout, cheap land scout/militia, settler (sails and walks; founds), spearmen, archers (range 2), marsh riders (fast on mud), warship (sea, range), siege engine, medic. Hp 10. One unit per tile. Combat is deterministic with an exact preview, terrain and flank bonuses, retaliation in melee. Ships on water when it drains are stranded: stuck till moved home or salvaged for gold.
- **Research:** ~18 in three tiers; most unlock a choice, not a +%.
- **Rivals:** 3 AI powers with different temperaments. Meet on sight. Stance -100..100 driven by legible reasons. Offers: trade deal (both gain gold), truce, open borders, gift, war. AI may offer too.
- **Winning:** at turn 60 the highest **Power** wins (people, land, research, great works, capitals held); or sooner by finishing the **Sea Gate** (a three-stage great work needing late research, visible to all, contestable) or holding 3 of the 4 capitals. Out if no cities and no settler.

## Files, owners, interfaces
Classic scripts, no build step, no network, no new dependencies; must run from file:// and as a hosted page. Load order: vendor/three.min.js (r160), core.js, view.js, sound.js, ui.js, app.js.

**js/core.js -> `Core`** (owner: rules). Pure logic, no DOM, no Date/Math.random (seeded rng held in state). Also `module.exports` under node. State is plain JSON.
```
Core.DATA   {ground, finds, buildings, units, crafts, peoples, ebbs:[15,30,45], turns:60}
            each entry: {id, name, blurb (one short plain sentence), cost, yields..., needs}
Core.newGame({seed, people:'crimson', level:'calm'|'fair'|'rough'}) -> state
state = {v:1, seed, rng, turn, sea, W, H, you:0, over:null|{winner, how},
  tiles:[{elev, ground, bed, find, owner:-1|p, town:null|townId, bared:turn|0}],
  players:[{id, people, name, salt, craft:{study:id|null, done:[ids], stock}, met:[ids], stance:[..], deals:[{with,type,until}], war:[ids], alive, home:townId, seen:[0 unknown|1 seen|2 in sight per tile]}],
  towns:[{id, owner, name, i, pop, food, need, lean, build:{kind:'unit'|'building'|'work', id, have, need}|null, has:[buildingIds], hp, harbour:'live'|'dry'|'none', answer:null|'follow'|'dig'|'channel'}],
  units:[{id, owner, kind, i, hp, moves, acted, beached, asleep, order}], log:[...]}
Core.act(state, action) -> {ok, why, events}      // mutates state; `why` is a sentence for the player
  actions: move{unit,to} attack{unit,to} found{unit} sleep{unit} salvage{unit} build{town,kind,id} buy{town}
           lean{town,lean} study{id} answer{town,choice,to?} offer{to,type} reply{offerId,yes} endTurn{}
Core.reach(state, unitId) -> {tileIndex: costLeft}   Core.targets(state, unitId) -> [i]
Core.path(state, unitId, to) -> [i]                  Core.preview(state, unitId, i) -> {deal, take, dies, kills, notes:[..]}
Core.options(state, townId) -> [{kind,id,ok,why,turns,cost}]   Core.studies(state) -> [{id, ok, turns}]
Core.yields(state, townId) -> {food,work,salt,lore, worked:[i]}  Core.income(state,p) -> {salt,lore}
Core.siteScore(state,p,i) -> {score, ok, why, now:{..}, afterEbb:{..}}
Core.todo(state) -> [{type:'study'|'build'|'unit'|'answer'|'offer'|'end', id?, text}]   // drives the big button, in priority order
Core.standing(state) -> [{p, total, parts:{people,land,crafts,works,homes}}]
Core.near(i, r) Core.dist(a,b) Core.isSea(state,i) Core.willBare(state,i) -> ebb number that bares it, or 0
```
Unit kind ids: skiff, wader, barge, spear, slinger, strider, raft, crab, tender (sea scout, militia, settler, spearmen, archers, marsh riders, warship, siege engine, medic).
`endTurn` runs the AIs and world and returns ordered events; only those the player can see are marked `seen:true`.
events: `{type, seen, ...}`: move{unit,owner,path} attack{unit,at,from,deal,take,killed,died} found{town,i} grow{town} built{town,id,kind} capture{town,by} study{id} meet{p} offer{offer} war{a,b} deal{a,b,type} bare{tiles:[i]} (the Sea Fall) ebbsoon{in} beached{units} find{i,reward} salvage over{winner,how} note{text}

**js/view.js -> `View`** (owner: world). three.js scene. No rules, no DOM apart from its canvas.
```
View.init(canvas) -> bool    View.load(state) full rebuild    View.sync(state) cheap refresh after any act
View.play(events, state) -> Promise   // animate seen events in order, quickly; View.hurry() finishes the queue at once
View.mark({selected:i|-1, reach:[i], targets:[i], path:[i], sites:[{i,score}], ebb:true|false})  // ebb = show next shoreline
View.pick(clientX, clientY) -> i|-1     View.focus(i, {zoom, ms})     View.project(i) -> {x, y, on, scale}  // css px, for DOM labels
View.pan(dx,dy) View.zoomBy(f,cx,cy) View.fling(vx,vy)  // ui.js owns gestures and calls these
View.onframe = fn   // called each rendered frame so labels can follow      View.tier 0..2 quality, adapts to frame time
```
**js/ui.js, js/sound.js, js/app.js, index.html, style.css** (owner: interface). DOM interface, gestures, turn flow, save/load, sound.

## Core as landed (wins over the block above)
- offer: `{type:'offer', to, kind:'trade'|'open'|'gift'|'truce'|'war'}`; the `deal` event carries it as `deal`; pending offers: `state.offers [{id, from, type, until}]`.
- `tile.town` = city standing on that tile only; `tile.by` = city that owns it. Sea tiles have ground `shallow` or `deep`.
- Great works: `Core.DATA.works` (causeway, archive, dome, gate1-3, repeatable `fund`); `town.has` can contain their ids.
- Helpers: `answers(s,townId)->[{id,ok,why,sites?}]`, `reasons(s,a,b)`, `offerBar(s,from,to,kind)`, `buyCost(s,townId)`, `nextEbb(s)`, `maxHp(town)`, `wouldAccept(s,to,kind)`. Text in `DATA.answers`, `DATA.offers`.
- Moves beyond reach are allowed: the unit gets `order` and carries on. Extra events `stranded{town,i,text}`, `moved{town,from,i}`; extra action `wake{unit}`.
- **New land rule:** at a Sea Fall, new land goes to the nearest city within 3 tiles and pays its owner 4 gold and 2 knowledge per tile. Event `claim`; the round-up must show it.

## Round 2: the owner played it (his words win over everything above)
"It ran smooth but it's boring and kinda hard to navigate. Other civs move way too fast even on the lowest difficulty." He also wants animated leader introductions, entirely in code.
Measured: rivals had about 4 cities each by turn 20 on calm AND fair. Smooth on his phone, so there's room for detail.

1. **Pace (Core).** Calm must feel relaxed. Targets, cities per rival at turns 10/20/30: calm 1/2/3, fair 2/3/4, rough as now. Research and armies scale alike. On calm no rival attacks before turn 25 unless provoked.
2. **Not boring (Core + interface).** Something interesting at least every other turn from turn 1. Three additions:
   - **Discoveries:** short original events with two or three real choices and visible costs and rewards. First by turn 3, then about every 4 turns, more from ruins, wrecks, first contacts and Sea Falls. At least 30, never repeated in one game.
   - **Ambitions:** at the start and after each Sea Fall, pick one of three goals for that age (for example: hold 5 bared tiles, win 2 battles, trade with 2 empires), each with a reward that changes how you play. Progress is always visible.
   - **No empty turns:** when nothing needs the player, the main button runs turns forward until something does.
3. **Easy to navigate (interface + world).** Finding cities, units and what to do next must never take hunting.
4. **Leaders.** `js/leaders.js` -> `Leaders`, loaded after sound.js. Real historical rulers, our own portrayals:
   crimson Vespasian; jade Indravarman I; gold Mansa Sulayman; azure Rajendra I; persia Atossa; mongol Toregene Khatun; inca Topa Inca Yupanqui; aztec Itzcoatl; ottoman Mehmed II; han Empress Deng Sui; aksum Endubis; egypt Sobekneferu.
```
Leaders.DATA[peopleId] = {name, title, lines:{meet, warm, cold, war, deal}}   // text as shown
Leaders.meet({people, stance, reduced, audio:{ctx, out}|null}) -> Promise      // full-screen scene, resolves when dismissed
Leaders.portrait(canvas, people, mood)    // still or gently living bust for the Rivals screen; mood 'calm'|'warm'|'cold'
Leaders.preload(people)                   // cheap to call early
```

## Platforms
Phone portrait first (360-430 wide), then landscape and desktop (mouse, wheel, keys). Touch targets 44px+, text 15px+. 60fps goal, 30 floor on a mid phone; render only when something changes or water needs it. Safe areas. Saves in localStorage inside try/catch.

## Testing
`node /tmp/claude-0/s/267030756927/scratchpad/shot.js OUT.png "<js>" W H WAITMS touch` loads index.html in Chromium with software GL, evaluates js, takes a screenshot.
