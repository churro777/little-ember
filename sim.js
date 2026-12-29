// The rules of the game. No drawing or sound in here, so test.mjs can play it without a screen.
// ---------- tuning ----------
export const WIND = 2.6, WINDOW = 0.65, LATE = 0.2   // seconds: ring closing, how early a press counts, how late
const EASIER = 0.35, COOLDOWN = 0.7                  // window growth per miss; pause after a too-early press
const SPEED = 3, GAP = 18, SPOTLIGHT = 2.4, IDLE = 25
export const HIT = 1.7, MISS = 1.9, INTRO = 7, PHASE = 8, WIN = { mini: 5, boss: 10 }, GO = 1.5
export const STOP = { foe: 2.6, gap: 2.6, chest: 1.7, door: 4.5, mini: 6, boss: 9, camp: 1.9 }

const mini = (name, kind, ...atk) => ({ name, kind, atk, hits: [4] })
const boss = (name, kind, ...atk) => ({ name, kind, atk, hits: [3, 3, 3] })
export const REGIONS = [
  { name: 'GREEN HILLS', mini: mini('GRUMPY GATE KNIGHT', 'gate', 'sweep'), boss: boss('STONE GIANT', 'giant', 'slam', 'sweep', 'orb'), gear: 'LEAF CAPE' },
  { name: 'MOON LAKE', mini: mini('GIANT CRAB', 'crab', 'slam'), boss: boss('MOON WOLF', 'wolf', 'charge', 'sweep', 'orb'), gear: 'MOON HORNS' },
  { name: 'RED WOODS', mini: mini('MUSHROOM KING', 'mushroom', 'orb'), boss: boss('GREAT STAG', 'stag', 'slam', 'charge', 'orb'), gear: 'AMBER SWORD' },
  { name: 'SNOW PEAKS', mini: mini('ICE TROLL', 'troll', 'slam'), boss: boss('FROST DRAGON', 'dragon', 'sweep', 'slam', 'orb'), gear: 'FROST SHIELD' },
  { name: 'SKY CITY', mini: mini('WINGED TWINS', 'twins', 'charge'), boss: boss('STAR LION', 'lion', 'charge', 'slam', 'orb'), gear: 'STAR CROWN' },
  { name: 'THE GOLDEN TREE', boss: { ...boss('SHADOW KING', 'king', 'slam', 'sweep', 'orb'), hits: [3, 3, 5] } },
]
export const LAST = 5
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }

function encounters(r, l) {
  const path = r == LAST ? ['foe', 'gap', 'foe', 'door', 'boss']
    : l == 0 ? ['foe', ...shuffle(['foe', 'foe', 'foe', 'foe', 'gap', 'gap', 'gap', 'chest', 'chest']), 'camp']
    : l == 1 ? ['foe', ...shuffle(['foe', 'gap', 'foe', 'chest']), 'mini', 'camp']
    : ['foe', ...shuffle(['gap', 'foe', 'chest']), 'door', 'boss']
  let d = 0
  return path.map((type, i) => ({ type, d: d += type == 'boss' ? 30 : type == 'mini' || path[i - 1] == 'mini' ? 24 : GAP, done: false }))
}

export function newGame(save = {}) {
  const five = (a, top) => Array.from({ length: 5 }, (_, i) => Math.max(0, Math.min(top, Number(a?.[i]) || 0)))
  const s = { mode: 'title', t: 0, region: 0, level: 0, d: 0, enc: [], i: 0, beat: null, phase: 0, hp: 0, total: 0, miss: 0, idle: 0, cd: 0, sel: 0,
    prog: five(save.prog, 3), gear: five(save.gear, 1), sel0: 0 }
  const ev = [], emit = (type, data) => ev.push({ type, ...data })
  const go = m => { s.mode = m; s.t = 0 }
  const foe = () => { const e = s.enc[s.i]; return e?.type == 'boss' ? REGIONS[s.region].boss : e?.type == 'mini' ? REGIONS[s.region].mini : null }
  const embers = () => s.prog.filter(p => p == 3).length
  // Unfinished places are open; the golden tree opens once all five embers are found.
  const open = () => embers() == 5 ? [LAST] : [0, 1, 2, 3, 4].filter(r => s.prog[r] < 3)
  const beat = st => { s.beat = { st, t: 0, wind: WIND, rest: foe() ? 1.4 : 0.4, atk: foe()?.atk[s.phase] } ; if (st == 'wind') emit('wind') }
  const window_ = () => Math.min(WIND, WINDOW * (1 + EASIER * s.miss))
  const ripe = () => s.mode == 'beat' && s.beat.st == 'wind' && s.beat.t >= WIND - window_()
  function start(r, l) {
    Object.assign(s, { region: r, level: l, d: 0, i: 0, enc: encounters(r, l), beat: null, phase: 0, miss: 0, cd: 0 })
    go('walk'); emit('level')
  }
  function next() { s.enc[s.i].done = true; s.i++; s.beat = null; s.miss = 0; go('walk') }
  function finish() { // level done: remember it
    if (s.region < LAST) { s.prog[s.region] = Math.max(s.prog[s.region], s.level + 1); if (s.level == 2) s.gear[s.region] = 1 }
    emit('save')
  }
  function landed() {
    const b = foe(); if (!b) return next()
    if (s.hp > 0) return beat('rest')
    if (s.phase + 1 < b.hits.length) { s.phase++; s.hp = s.total = b.hits[s.phase]; s.miss = 0; s.beat = null; go('phase'); return emit('phase') }
    s.beat = null; go('win'); emit('win')
  }
  function press() {
    s.idle = 0
    if (s.cd > 0) return
    const m = s.mode, e = s.enc[s.i]
    if (m == 'title') { if (s.t > 0.5) { go('map'); emit('map') } }
    else if (m == 'map') { if (s.t > 1) { go('go'); emit('chosen') } }
    else if (m == 'wait') { s.t = 0; s.mode = 'open'; emit('open', { what: e.type }) }
    else if (m == 'camp') { if (s.t > 2.5) { s.sel = s.region; go('go'); emit('chosen') } }
    else if (m == 'end') { if (s.t > 14) { s.prog = [0, 0, 0, 0, 0]; emit('save'); go('title'); emit('title') } } // a new quest, same shiny gear
    else if (m == 'walk') { s.cd = 0.6; emit('hop') }
    else if (m == 'beat') {
      if (ripe()) { s.beat.st = 'hit'; s.beat.t = 0; s.miss = Math.max(0, s.miss - 1); if (foe()) s.hp--; emit('hit', { last: foe() && !s.hp }) }
      else if (s.beat.st == 'rest' || s.beat.st == 'wind') { s.cd = COOLDOWN; emit('hop') }
    }
  }
  function step(dt) {
    s.t += dt; s.idle += dt; s.cd = Math.max(0, s.cd - dt)
    const e = s.enc[s.i]
    if (s.mode == 'map') {
      const n = open(), k = Math.floor(s.t / SPOTLIGHT) % n.length
      if (n[k] != s.sel) { s.sel = n[k]; emit('tick', { i: s.sel }) }
    } else if (s.mode == 'go') { if (s.t > GO) start(s.sel, s.sel == LAST ? 0 : s.prog[s.sel]) }
    else if (s.mode == 'walk') {
      s.d = Math.min(s.d + SPEED * dt, e.d - STOP[e.type])
      if (s.d >= e.d - STOP[e.type]) {
        if (e.type == 'chest' || e.type == 'door') go('wait')
        else if (e.type == 'camp') { finish(); go('camp'); emit('camp') }
        else if (foe()) { s.phase = 0; s.hp = s.total = foe().hits[0]; go('intro'); emit('intro') }
        else { go('beat'); beat('rest') }
      }
    } else if (s.mode == 'open') { if (s.t > 2.6) next() }
    else if (s.mode == 'intro') { if (s.t > INTRO) { go('beat'); beat('rest') } }
    else if (s.mode == 'phase') { if (s.t > PHASE) { go('beat'); beat('rest') } }
    else if (s.mode == 'win') {
      if (s.t > WIN[e.type]) {
        if (e.type == 'mini') next()
        else { finish(); if (s.region == LAST) { go('end'); emit('end') } else { go('map'); emit('map') } }
      }
    } else if (s.mode == 'beat') {
      const b = s.beat; b.t += dt
      if (b.st == 'rest') { if (b.t > b.rest && s.idle < IDLE) beat('wind') } // nobody pressing? everyone has a little rest
      else if (b.st == 'wind') { if (b.t > WIND + LATE) { s.miss++; b.st = 'miss'; b.t = 0; emit('miss') } }
      else if (b.st == 'hit') { if (e.type == 'gap') s.d = e.d - STOP.gap + 2 * STOP.gap * Math.min(1, b.t / 1.2); if (b.t > HIT) landed() }
      else if (b.t > MISS) beat('rest')
    }
  }
  return { s, ev, step, press, start, foe, embers, open, ripe }
}
