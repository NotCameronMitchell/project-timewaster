# The Long Eve: brief

**Goal:** a short Christmas dark fantasy RPG that looks and feels like a small studio made it. The player should say "wow" on the title, in the village, and at the first boss.

**Round 2 (now):** the owner said "Better graphics, I want to see what you can do" and "gameplay feels clunky, make it better".

**Look:** a lit miniature diorama. Pixel-art cut-out figures with normal maps stand in a real 3D winter village; the candle is a real light with real shadows; depth of field, bloom, fog, snow. Palette in `gfx.js` (NIGHT): ink, bottle blue, spruce, bone, oxblood, berry, tallow. Night is blue and readable, never plain black; candlelight is the only strong warm colour. Folk horror with a dry sense of humour.
**Never:** purple gradients, neon, generic low-poly, plastic shine, emoji, cute-kawaii, gore.

**Platforms:** phone first (portrait and landscape), then desktop. 60fps target on a mid phone. `Stage.tier` 0..2 is the quality level: respect it (tier 0 = no extra shadows, fewer particles). No build step, classic scripts (must run from file://), no network, no new dependencies beyond js/vendor/three.min.js (r160).

## How pieces fit
- `js/stage.js` render core, READ IT FIRST. Units: 1 = a map tile; +x right, +z toward viewer, +y up. An actor at pixel (px,py) stands at x=(px+8)/16, z=(py+14)/16. Views each own a scene + PerspectiveCamera and expose `init()` (once, after Stage.init), `sync()` (every drawn frame; read game state, never change it) and `opts()` (the Stage.render options). HDR linear lighting, ACES in the composite: lights/emissives above 1 bloom.
- `js/worldview.js` -> `WorldView`. Reads `S`, `MAPS[S.map]` (ground/thing/buildings/lights, see world.js), `actors`, `hero`. Must cope with S.map changing and `actors` being replaced.
- `js/fightview.js` -> `FightView`. Reads `fight` and `S`.
- `js/vistaview.js` -> `VistaView`. Title and ending. Reads global `dawn` (0 night .. 1 sunrise), `quake`.
- `js/art.js` -> `ART`. Figures. Same shape as the stub, always.
- `clock` ticks at 60/s; `Stage.time` is seconds. Never gate animation on frame rate.
- Overlay text/UI is a separate 2D canvas on top (director owns). Bottom ~32% of the screen can be covered by a panel; HUD sits top left.

## Hero state
`hero.px, hero.py` floats, `hero.dir` up/down/left/right, `hero.moving` bool, `hero.stride` ever-growing walk phase (1.0 = one full 4-frame cycle), `hero.swing` 0 or counts 14..1 while swinging the weapon in the world, `S.wax` 0..100 (light), `S.weapon` 0 spade, 1 poker, 2 holly blade.
Actors: `{px, py, dir?, moving?, stride?, sprite?, who? (ART.people key), fiend? (ART.fiends key), bossId? (ART.fiends key), fire? (brazier), loot? 'wool'|'sack', gate?, alert (0..1 has seen you), daze, glow?, solid}`; one with none of who/fiend/bossId/fire/loot/gate is an invisible trigger.

## Fight state
`fight = {id, hp, max, zone:'wood'|'mere'|'field'|'nave', steady, wax: S.wax, foe:{name, t, len, impact}, you:{name, t, len}, fx:[]}`
- `foe.name`: idle, hit, heavy, chill, wind (coiling, holds until the next act), hurt, stagger, die (stays gone after), yield (sits/bows, talked round). `t` counts ticks up to `len`; the blow lands at `t === impact`. The windup before impact must be easy to READ: the player parries by pressing at impact.
- `you.name`: idle, strike, burn, guard, parry, hurt. Same t/len/impact.
- `fight.fx` is a queue of `{type:'hit'|'crit'|'burn'|'parry'|'hurt'|'chill'|'heal', n}`; the view must drain it (`splice(0)`) and play the effect (sparks, flash, camera kick, hit-stop is the director's).
