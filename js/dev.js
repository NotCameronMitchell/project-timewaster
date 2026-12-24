// Test hooks. Not shipped.
const dev = {
  start() { S = S || fresh(); S.flags.gate = 1; busy = true; panel = null; onPress = null; shut = shutTo = 0; },
  world(map = 'parish', x = 30, y = 27, dir = 'down') { dev.start(); S.map = map; hero.put(x, y); hero.dir = dir; hero.moving = false; hero.stride = hero.stride || 0; hero.swing = 0; populate(); for (const a of actors) { a.who = Object.keys(PEOPLE).find(k => PEOPLE[k] === a.sprite); if (!a.fiend) a.bossId = Object.keys(FIENDS).find(k => FIENDS[k] === a.sprite); a.loot = Object.keys(PICKUP).find(k => PICKUP[k] === a.sprite); a.gate = a.sprite === GATE; a.alert = 0; } mode = 'world'; },
  fight(id = 'caroler', zone = 'wood', foe = 'idle', t = 0) { dev.start(); fight = {id, hp: BESTIARY[id].hp, max: BESTIARY[id].hp, zone, foe: {name: foe, t, len: 60, impact: 40}, you: {name: 'idle', t: 0, len: 1, impact: 0}, fx: [], sparks: [], back: backdrop(zone), sink: 0}; mode = 'fight'; },
  foe(name, t = 0, len = 60, impact = 40) { fight.foe = {name, t, len, impact}; },
  you(name, t = 0, len = 40, impact = 16) { fight.you = {name, t, len, impact}; },
  title() { dev.start(); mode = 'title'; },
  ending(which = 'letter', d = 1) { dev.start(); S.ending = which; dawn = d; mode = 'end'; },
};
