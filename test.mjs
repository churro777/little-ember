// Plays the whole quest without a screen: node test.mjs
import assert from 'node:assert'
import { newGame, REGIONS } from './sim.js'
function play(every, quit) { // quit: reload from the save after every level
  let g = newGame(), next = 0, t = 0; const seen = new Set(), levels = []; let at = 0
  for (; t < 3 * 3600; t += 1 / 60) {
    if (every ? t >= next : g.ripe()) { g.press(); next = t + (every || 0) }
    if (!every && ['title', 'map', 'wait', 'camp'].includes(g.s.mode)) g.press()
    g.step(1 / 60)
    for (const e of g.ev.splice(0)) {
      if (e.type == 'level') at = t
      if (e.type == 'win') seen.add(g.foe().name)
      if (e.type == 'save') {
        levels.push(t - at)
        if (quit) { const { prog, gear } = JSON.parse(JSON.stringify(g.s)); if (g.s.region < 5) { g = newGame({ prog, gear }); break } }
      }
    }
    assert(Number.isFinite(g.s.d) && g.s.hp >= 0)
    if (g.s.mode == 'end') break
  }
  assert.equal(g.s.mode, 'end', `stuck, pressing every ${every}s, at ${JSON.stringify(g.s)}`)
  assert.equal(seen.size, 11); assert.equal(levels.length, 16); assert.deepEqual(g.s.gear, [1, 1, 1, 1, 1])
  console.log(every ? `press every ${every}s` : 'perfect timing', quit ? '(quitting a lot)' : '', `whole quest ${(t / 60).toFixed(0)} min, levels ${(Math.min(...levels) / 60).toFixed(1)} to ${(Math.max(...levels) / 60).toFixed(1)} min`)
}
play(0); play(0, true); play(0.12); play(1); play(3.1); play(7)
// Nobody pressing: nothing moves on by itself, and one press wakes it up again.
const g = newGame(); g.start(0, 0); for (let i = 0; i < 60 * 300; i++) g.step(1 / 60)
assert.equal(g.s.i, 0); assert.equal(g.s.beat.st, 'rest'); g.press(); g.step(1 / 60); assert.equal(g.s.beat.st, 'wind')
// Broken saves must not break the game.
assert.deepEqual(newGame({ prog: [9, 'x', null, -4] }).s.prog, [3, 0, 0, 0, 0])
assert.equal(REGIONS.length, 6); console.log('ok')
