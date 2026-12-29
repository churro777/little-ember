// Plays the whole quest without a screen: node test.mjs
import assert from 'node:assert'
import { newGame, wildBoss, minion, nips, REGIONS, WEAPONS } from './sim.js'
function play(every, quit) { // quit: reload from the save after every level
  let g = newGame(), next = 0, t = 0; const prizes = new Set(); const seen = new Set(), levels = []; let at = 0, last = false, hits = 0, dodges = 0
  for (; t < 3 * 3600; t += 1 / 60) {
    if (t >= next) { g.press(); next = t + every }
    g.step(1 / 60)
    for (const e of g.ev.splice(0)) {
      if (e.type == 'prize') prizes.add(e.prize)
      if (e.type == 'level') at = t
      if (e.type == 'hit') { const { dodge, blast } = g.s.beat; assert(!(dodge && last), 'two dodges in a row'); assert(!(dodge && blast), 'a blast always lands'); last = dodge; if (e.foe) { hits++; dodges += dodge } }
      if (e.type == 'win') seen.add(g.foe().name.replace(/ AND PALS?$/, ''))
      if (e.type == 'save' && g.s.mode != 'open') {
        levels.push(t - at)
        if (quit) { const { prog, gear, gold, armor, weapon } = JSON.parse(JSON.stringify(g.s)); if (g.s.region < 5) { g = newGame({ prog, gear, gold, armor, weapon }); break } }
      }
    }
    assert(Number.isFinite(g.s.d) && g.s.hp >= 0)
    if (g.s.mode == 'end') break
  }
  assert.equal(g.s.mode, 'end', `stuck, pressing every ${every}s, at ${JSON.stringify(g.s)}`)
  for (const r of REGIONS) for (const b of [r.mini, r.boss]) assert(!b || seen.has(b.name)); assert(seen.size > 11); assert(prizes.size >= 3, [...prizes].join()); assert(g.s.armor >= 4, `armor ${g.s.armor}`); assert(g.s.weapon.color); assert(g.s.gold > 600, `only ${g.s.gold} gold`); assert.equal(levels.length, 16); assert.deepEqual(g.s.gear, [1, 1, 1, 1, 1])
  assert(dodges > 5 && dodges < hits * 0.25, `${dodges} dodges in ${hits}`)
  console.log(`press every ${every}s`, quit ? '(quitting a lot)' : '', `whole quest ${(t / 60).toFixed(0)} min, levels ${(Math.min(...levels) / 60).toFixed(1)} to ${(Math.max(...levels) / 60).toFixed(1)} min`)
}
play(0.12); play(0.4); play(0.4, true); play(1); play(3.1); play(7)
// Nobody pressing: nothing moves on by itself, and one press wakes it up again.
const g = newGame(); g.start(0, 0); for (let i = 0; i < 60 * 300; i++) g.step(1 / 60)
assert.equal(g.s.i, 0); assert.equal(g.s.beat.st, 'ready'); g.press(); g.step(1 / 60); assert.equal(g.s.beat.st, 'hit')
const names = new Set(Array.from({ length: 300 }, () => { const w = wildBoss(); assert.notEqual(w.atk[0], w.atk[1]); return w.name })); assert(names.size > 60); console.log(names.size, 'different wild boss names in 300')
for (const e of newGame({ prog: [3, 3, 3, 3, 0] }).s.prog) assert(e <= 3)
const crowd = prog => { const g = newGame({ prog }); g.start(4, 0); const e = g.s.enc; return [Math.max(...e.map(q => q.row)), e.find(q => q.wild).pals.length] }
assert.equal(crowd([0, 0, 0, 0, 0])[1], 0); assert.equal(crowd([3, 3, 3, 3, 0])[1], 2) // crowds grow with embers
{ // a bonk clears three minions; the boss is only hurt once they are
  const g = newGame({ prog: [3, 3, 0, 0, 0] }); g.start(2, 2); g.s.i = g.s.enc.length - 1; g.s.d = g.s.enc.at(-1).d - 9
  while (g.s.mode != 'beat' || g.s.beat.st != 'ready') g.step(1 / 60)
  const n = g.s.pals, hp = g.s.hp; assert.equal(n, 7); g.press(); assert.equal(g.s.pals, n - 3); assert.equal(g.s.hp, hp)
}
for (let r = 0; r < 6; r++) { // every region's minions stay in range, and hardly ever repeat
  const all = Array.from({ length: 200 }, () => minion(r)); assert(all.every(m => m.kind >= 0 && m.kind < 12)); assert(new Set(all.map(m => [m.kind, m.eyes, m.hat, m.extra, m.color].join())).size > 100)
}
for (const [idle, share] of [[2, 1 / 2], [0, 1 / 5]]) { // baddies do land hits, far fewer on a knight who keeps tapping. There is always life left, and it comes back
  const g = newGame(); g.start(0, 2); g.s.i = g.s.enc.length - 1; g.s.d = g.s.enc.at(-1).d - 9
  let hits = 0, low = 1, big = 0, winds = 0; for (let i = 0; i < 60 * 400; i++) { g.s.idle = idle; g.step(1 / 60); for (const e of g.ev.splice(0)) { hits += e.type == 'ouch'; big += !!e.big; winds += e.type == 'wind' } low = Math.min(low, g.s.life) }
  assert(Math.abs(big / winds - share) < 0.05, `${big} of ${winds} land`); assert(hits > 10); assert(low < 0.65 && low >= 0.1); g.s.idle = 99; for (let i = 0; i < 60 * 40; i++) { g.s.idle = 99; g.step(1 / 60) } assert.equal(g.s.life, 1)
}
{ // a waiting knight is nipped by the whole gang in turn
  const g = newGame(); g.start(0, 0); const n = g.s.enc[0].n, who = []; assert(n > 1)
  for (let i = 0; i < 60 * 20; i++) { g.step(1 / 60); for (const e of g.ev.splice(0)) if (e.type == 'ouch') { assert(!e.big); assert.equal(nips(g.s).k, e.k); who.push(e.k) } }
  assert.equal(new Set(who).size, n); assert(who.every((k, i) => !i || k != who[i - 1]))
}
{ // every weapon has its own three moves
  const combo = type => { const g = newGame({ weapon: type && { type, color: '#ffffff', name: 'X' } }), m = []; g.start(0, 0); for (let i = 0; m.length < 3; i++) { assert(i < 9999); if (i % 60 == 0) g.press(); g.step(1 / 60); for (const e of g.ev.splice(0)) if (e.type == 'hit') m.push(g.s.beat.move) } return m.join() }
  assert.equal(new Set([null, ...WEAPONS].map(combo)).size, 7)
}
{ // gear and armor do things
  const until = (g, f) => { for (let i = 0; i < 60 * 60 && !f(); i++) { g.s.idle = 0; g.step(1 / 60) } assert(f()) }
  const run = armor => { const g = newGame({ armor }); g.start(0, 0); for (let i = 0; i < 60; i++) g.step(1 / 60); return g.s.d }
  assert(run(1) > run(0) && run(5) > run(1)) // boots
  const boss = save => { const g = newGame(save); g.start(0, 2); g.s.i = g.s.enc.length - 1; g.s.d = g.s.enc.at(-1).d - 9; until(g, () => g.s.mode == 'beat' && g.s.beat.st == 'ready'); return g }
  const dip = armor => { const g = boss({ armor }); g.s.life = 1; g.ev.length = 0; until(g, () => g.ev.some(e => e.type == 'ouch')); return 1 - g.s.life }
  assert(dip(2) < dip(0) && dip(6) < dip(2)) // chestplate
  const heal = armor => { const g = newGame({ armor }); g.s.life = 0.5; g.step(1); return g.s.life }; assert(heal(4) > heal(0) && heal(8) > heal(4)) // helmet
  const gang = save => { const g = newGame(save); g.start(0, 0); g.s.enc[1].type = 'foe'; g.s.enc[1].row = 2; until(g, () => g.s.mode == 'beat'); g.press(); until(g, () => g.s.mode == 'walk'); return g.s }
  assert.deepEqual([0, 3, 7].map(armor => gang({ armor }).gold), [1, 2, 3]) // gloves
  assert.equal(gang({}).i, 1); assert.equal(gang({ gear: [0, 1, 0, 0, 0] }).i, 2) // moon horns bonk one more
  { const g = newGame({ gear: [0, 0, 1, 0, 0] }); g.start(0, 0); g.s.aids = 2; g.s.enc[1].type = 'foe'; g.s.enc[1].row = 2; until(g, () => g.s.mode == 'beat'); g.press(); assert.equal(g.s.beat.help, 'amber') }
  const count = gear => { const g = boss({ gear }), n = { ouch: 0, bounce: 0 }; for (let i = 0; i < 60 * 60; i++) { g.s.idle = 2; g.step(1 / 60); for (const e of g.ev.splice(0)) if (e.type == 'bounce' || e.big) n[e.type]++ } return n }
  assert.equal(count([0, 0, 0, 0, 0]).bounce, 0); const n = count([0, 0, 0, 1, 0]); assert(n.bounce > 3 && n.ouch > 3) // frost shield stops some
  for (const [crown, need] of [[0, 4], [1, 3]]) { const g = boss({ gear: [0, 0, 0, 0, crown] }); g.s.charge = need - 1; assert(!g.full()); g.s.charge = need; g.press(); assert(g.s.beat.blast); assert.equal(g.s.hp, 7 - crown) } // star crown
}
{ // after the ending, a new quest starts from nothing
  const g = newGame({ prog: [3, 3, 3, 3, 3], gear: [1, 1, 1, 1, 1], armor: 8, gold: 99, weapon: { type: 'AXE', color: '#ffffff', name: 'X' } }); g.s.mode = 'end'; g.s.t = 11; g.press()
  const { mode, prog, gear, armor, gold, weapon } = g.s; assert.deepEqual({ mode, prog, gear, armor, gold, weapon }, { mode: 'title', prog: [0, 0, 0, 0, 0], gear: [0, 0, 0, 0, 0], armor: 0, gold: 0, weapon: null }); assert(g.ev.some(e => e.type == 'save'))
}
// Broken saves must not break the game.
assert.deepEqual(newGame({ prog: [9, 'x', null, -4] }).s.prog, [3, 0, 0, 0, 0])
assert.equal(REGIONS.length, 6); console.log('ok')
