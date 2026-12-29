// The rules of the game. No drawing or sound in here, so test.mjs can play it without a screen.
// ---------- tuning ----------
export const DOWN = 3.2 // seconds a big hit keeps the knight down
export const WIND = 1.2, REACH = 7              // seconds a boss takes to attack; how far away a press can bonk something
const SPEED = 5.5, GAP = 13, BUNCH = 4.5, SPOTLIGHT = 1.8, IDLE = 25, CHARGE = 4, BLAST = 3 // every 5th hit is a big ember blast
export const HIT = { foe: 0.45, gap: 0.9, mini: 0.6, boss: 0.6, blast: 1 }, OPEN = { chest: 1.8, door: 1.6 }
// Chests are a surprise: the next piece of armor (a steel set, then the same again in gold), a made-up weapon,
// or a power. The very first chest is always armor.
export const ARMOR = ['BOOTS', 'CHESTPLATE', 'GLOVES', 'HELMET'], WEAPONS = ['SWORD', 'HAMMER', 'AXE', 'SPEAR', 'WAND', 'LOLLIPOP']
// Every weapon has its own three moves, one after another. STICK is for before the first weapon.
export const COMBOS = { STICK: ['bonk', 'bonk', 'leap'], SWORD: ['slash', 'backslash', 'whirl'], HAMMER: ['slam', 'spinslam', 'flipslam'], AXE: ['reap', 'backreap', 'cyclone'], SPEAR: ['poke', 'jabs', 'vault'], WAND: ['star', 'stars', 'starspin'], LOLLIPOP: ['boing', 'boingspin', 'boingflip'] }
export const AMBER = { type: 'SWORD', color: '#ffab40', name: 'AMBER' } // from the Great Stag
// Powers: a giant knight, a buddy who fights too, super speed.
export const PRIZES = ['giant', 'buddy', 'zoom'], POWER = 14
export const INTRO = 4.5, PHASE = 7.4, BUMP = 0.6, WIN = { mini: 3, boss: 8 }, GO = 0.9
export const STOP = { foe: 1.8, gap: 2.6, chest: 1.7, door: 4.5, mini: 5.5, boss: 7.5, camp: 1.9 }

// Minions take turns: the k-th of those still standing has its go, t seconds in (it connects at BUMP). Gangs are quicker.
export function nips(s) {
  const e = s.enc[s.i], b = s.beat; if (s.mode != 'beat' || b?.st != 'ready' || s.idle >= IDLE) return null
  const n = e.type == 'foe' ? e.n - e.row + 1 : s.pals, every = n > 1 ? 1.2 : 2
  return n ? { k: (Math.floor(b.t / every) + s.turns) % n, t: b.t % every } : null
}
const QUICK = 0.85 // the shorter wind-up of a counterattack
const mini = (name, kind, ...atk) => ({ name, kind, atk, hits: [8] })
// Big bosses take a grander title every round.
const boss = (names, kind, ...atk) => ({ names, name: names[0], kind, atk, hits: [10, 10, 10] })
export const REGIONS = [
  { name: 'GREEN HILLS', mini: mini('GRUMPY GATE KNIGHT', 'gate', 'sweep', 'charge'), boss: boss(['STONE GIANT', 'HEART OF THE MOUNTAIN', 'THE GOLDEN COLOSSUS'], 'giant', 'slam', 'sweep', 'orb'), gear: 'LEAF CAPE' },
  { name: 'MOON LAKE', mini: mini('GIANT CRAB', 'crab', 'slam', 'sweep'), boss: boss(['MOON WOLF', 'MIDNIGHT WOLF', 'WOLF OF THE FULL MOON'], 'wolf', 'charge', 'sweep', 'orb'), gear: 'MOON HORNS' },
  { name: 'RED WOODS', mini: mini('MUSHROOM KING', 'mushroom', 'orb', 'slam'), boss: boss(['GREAT STAG', 'STAG OF EMBERS', 'KING OF THE GOLDEN WOOD'], 'stag', 'slam', 'charge', 'orb'), gear: 'AMBER SWORD' },
  { name: 'SNOW PEAKS', mini: mini('ICE TROLL', 'troll', 'slam', 'orb'), boss: boss(['FROST DRAGON', 'DRAGON OF THE STORM', 'THE CROWN OF WINTER'], 'dragon', 'sweep', 'slam', 'orb'), gear: 'FROST SHIELD' },
  { name: 'SKY CITY', mini: mini('WINGED TWINS', 'twins', 'charge', 'sweep'), boss: boss(['STAR LION', 'LION OF THE SUN', 'LION OF THE NIGHT SKY'], 'lion', 'charge', 'slam', 'orb'), gear: 'STAR CROWN' },
  { name: 'THE GOLDEN TREE', boss: { ...boss(['SHADOW KING', 'KING OF VIOLET FLAME', 'LORD OF THE GOLDEN TREE'], 'king', 'slam', 'sweep', 'orb'), hits: [10, 10, 14] } },
]
export const LAST = 5
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }

// ---------- made up fresh every time ----------
const rnd = n => Math.floor(Math.random() * n), pick = a => a[rnd(a.length)], chance = p => Math.random() < p
const COLORS = [['MOSSY', '#6f9a55', '#cfd996'], ['RUSTY', '#b5623a', '#e8b98a'], ['FROSTY', '#8fc4e0', '#eef8ff'], ['GOLDEN', '#d9a840', '#fff0c0'], ['STORMY', '#5f6f96', '#c3cfe8'], ['BERRY', '#a8557f', '#f0c3d8'], ['SLEEPY', '#8b7bb8', '#ded5f2'], ['SANDY', '#c9ab74', '#f5e6c4'], ['MINTY', '#5fae98', '#d3f2e6']]
const HATS = { crown: 'KING', horns: 'OGRE', shroom: 'TOADSTOOL', helmet: 'GUARD', leaves: 'GARDENER', spikes: 'GRUMP' }, BEASTS = ['DRAGON', 'DRAGON', 'BEAR', 'PONY', 'HOUND', 'BUNNY'], MOVES = ['slam', 'sweep', 'orb', 'charge']
export function wildBoss() { // over ten thousand different ones
  const [word, c, c2] = pick(COLORS), beast = chance(0.45), hat = pick(Object.keys(HATS)), animal = pick(BEASTS), wings = chance(0.35) && !(beast && animal == 'DRAGON'), atk = [pick(MOVES)]; atk.push(pick(MOVES.filter(m => m != atk[0])))
  return { name: `${word} ${wings ? 'WINGED ' : ''}${beast ? animal : HATS[hat]}`, kind: 'wild', atk, hits: [6],
    look: { beast, animal, hat, wings, c, c2, rock: chance(0.4), wide: 0.8 + Math.random() * 0.55, size: 0.95 + Math.random() * 0.4, spots: rnd(3) * 3, accent: pick(COLORS)[1] } }
}
// kind: one of the region's two families, or now and then a stranger from anywhere. null keeps the family's colour.
export const minion = r => ({ kind: chance(0.15) ? rnd(12) : r + 6 * rnd(2), size: 0.7 + Math.random() * 0.65, wide: 0.82 + Math.random() * 0.4, tall: 0.8 + Math.random() * 0.45, eyes: pick([1, 2, 2, 2, 3]), glare: pick(['#fff6d8', '#fff6d8', '#ffe28a', '#bfefff', '#ffc9b0']), hat: rnd(3), extra: rnd(7), move: rnd(6), color: chance(0.45) ? pick(COLORS)[1] : null })

// More embers, bigger crowds. won: how many embers the knight already has (0 to 5).
function encounters(r, l, won) {
  const bunch = () => String(2 + rnd(3 + won)), extra = () => pick(['gap', 'chest', bunch()])
  const bunches = r == LAST ? [bunch(), 'gap', bunch(), extra()]
    : l == 0 ? [bunch(), ...shuffle(['3', bunch(), bunch(), 'gap', 'gap', 'chest', extra(), extra()])]
    : [bunch(), ...shuffle(['gap', bunch(), 'chest', extra()])]
  const path = bunches.flatMap(b => +b ? Array(+b).fill('foe') : b)
  if (l == 0 && r != LAST) path.splice(path.length - rnd(3), 0, 'wild') // a surprise boss near the end
  path.push(...(r == LAST || l == 2 ? ['door', 'boss'] : l == 1 ? ['mini', 'camp'] : ['camp']))
  const big = t => t == 'mini' || t == 'wild'
  // helpers standing beside a boss: wild bosses bring wild pals, the others hide behind a swarm of minions
  const helpers = type => type == 'wild' ? Array.from({ length: Math.min(2, Math.ceil(won / 2)) }, () => ({ wild: wildBoss().look })) : type == 'mini' ? Array.from({ length: 3 + won }, () => ({ minion: minion(r) })) : type == 'boss' ? Array.from({ length: Math.min(9, 5 + won) }, () => ({ minion: minion(r) })) : []
  let d = 0, row = 0
  return path.map((type, i) => {
    // minions come in bigger and bigger gangs, which circle the knight
    if (type == 'foe' && path[i - 1] == 'foe' && row < 3 + won) row++; else row = 1
    d += type == 'foe' && row > 1 ? 0.05 : type == 'boss' ? 30 : big(type) || big(path[i - 1]) ? 24 : type == 'foe' && path[i - 1] == 'foe' ? 3.6 + Math.random() * 2.4 : GAP + Math.random() * 3
    const e = { type: type == 'wild' ? 'mini' : type, d, done: false, wild: type == 'wild' ? wildBoss() : null, pals: helpers(type), row, look: type == 'foe' ? minion(r) : null }
    if (e.wild && e.pals.length) { e.wild.name += e.pals.length > 1 ? ' AND PALS' : ' AND PAL' }
    return e
  }).map((e, i, all) => { // where in its row each minion stands
    let n = e.row; while (all[i + n - e.row + 1]?.type == 'foe' && all[i + n - e.row + 1].row > n) n++
    return { ...e, n, x: e.type == 'foe' ? (e.row - (n + 1) / 2) * 1.5 : 0 } // n: how many are in its gang
  })
}

export function newGame(save = {}) {
  const five = (a, top) => Array.from({ length: 5 }, (_, i) => Math.max(0, Math.min(top, Number(a?.[i]) || 0)))
  const s = { mode: 'title', t: 0, region: 0, level: 0, d: 0, enc: [], i: 0, beat: null, phase: 0, hp: 0, total: 0, charge: 0, pals: 0, hits: 0, aids: 0, turns: 0, landed: 0, bouts: 0, dodged: false, dash: 0, again: false, giant: 0, zoom: 0, buddies: 0, life: 1, ache: 0, idle: 0, cd: 0, sel: 0,
    prog: five(save.prog, 3), gear: five(save.gear, 1), gold: Math.max(0, Math.floor(Number(save.gold)) || 0), armor: Math.max(0, Math.min(8, Math.floor(Number(save.armor)) || 0)), weapon: WEAPONS.includes(save.weapon?.type) && /^#[0-9a-f]{6}$/.test(save.weapon.color) ? save.weapon : null }
  const ev = [], emit = (type, data) => ev.push({ type, ...data })
  const pay = (n, from) => { s.gold += n; emit('gold', { n, from }) } // gold is just for the joy of it
  const wears = k => (s.armor > k) + (s.armor > k + 4) // armor piece k: 0 not yet, 1 steel, 2 gold
  const full = () => s.charge >= CHARGE - s.gear[4] // the star crown charges sooner
  // One more minion standing close by? Now and then the little moon or an ember wave gets it too.
  function helper(e, b, blast) {
    if (blast || s.giant || e.wild || !(b ? s.pals > 3 : e.type == 'foe' && s.enc[s.i + 1].type == 'foe' && s.enc[s.i + 1].row > 1)) return null
    const n = s.aids++ % 4; return n == 0 && s.gear[1] ? 'moon' : n == 2 && s.gear[2] ? 'amber' : null
  }
  const go = m => { s.mode = m; s.t = 0 }
  const foe = () => { const e = s.enc[s.i]; return e?.type == 'boss' ? REGIONS[s.region].boss : e?.type == 'mini' ? e.wild || REGIONS[s.region].mini : null }
  const embers = () => s.prog.filter(p => p == 3).length
  const hard = () => Math.min(s.region, embers()) // 0 to 5: the first place, and the first ember, stay easy
  // Unfinished places are open; the golden tree opens once all five embers are found.
  const open = () => embers() == 5 ? [LAST] : [0, 1, 2, 3, 4].filter(r => s.prog[r] < 3)
  // A mini boss uses both its moves. A big boss knows one in phase one, two in phase two and three in phase three.
  const move = b => b && b.atk[s.turns % (b.hits.length > 1 ? s.phase + 1 : b.atk.length)]
  const beat = (st, quick) => { if (st == 'wind') s.turns++; s.beat = { st, t: quick ? WIND - QUICK : 0, atk: move(foe()) }; if (st == 'wind') emit('wind') }
  // Just for show: getting hit knocks the knight back and dips its bar, which never runs out and grows back.
  const ouch = (big, k = 0) => { if (big && s.beat.ice) return emit('bounce'); s.life = Math.max(0.1, s.life * (1 - (big ? 0.5 : 0.12) * (1 - 0.12 * wears(1)))); s.ache = 3.4; emit('ouch', { big, k }) } // k: which minion
  // Now and then a baddie dodges or blocks. Never twice running, never the first hit on a boss, never a blast. It still charges the blast.
  const sly = (e, b, blast) => !blast && !s.giant && !s.dodged && (b ? !s.pals && s.bouts > 0 && chance(0.15 + 0.03 * hard() + 0.05 * s.phase)
    : e.type == 'foe' && hard() > 1 && !e.sly && e.d - s.d < STOP.foe + 0.5 && chance(0.25))
  // No timing, no way to press wrong.
  function strike() {
    const e = s.enc[s.i], b = foe(); s.again = false; if (s.mode == 'walk') go('beat')
    const blast = !!b && full()
    s.beat = { st: 'hit', t: 0, atk: move(b), from: s.d, blast, dur: HIT[blast ? 'blast' : e.type], move: COMBOS[s.weapon?.type || 'STICK'][s.hits % 3] }
    s.hits++; s.dodged = s.beat.dodge = sly(e, b, blast); if (s.dodged) e.sly = true
    // helpers go first: three minions per bonk, or one wild pal; a blast or a giant clears them all and hits the boss too
    s.beat.pal = b ? s.pals : 0; const help = s.beat.help = s.dodged ? null : helper(e, b, blast)
    if (s.pals && !blast && !s.giant) { s.pals = Math.max(0, s.pals - (e.wild ? 1 : 3)); s.charge++ }
    else if (s.dodged) s.charge++
    else if (b) { s.bouts++; s.pals = 0; s.hp = Math.max(0, s.hp - (blast ? BLAST + s.gear[4] : 1) - (s.giant ? 1 : 0) - (s.buddies ? 1 : 0)); s.charge = blast ? 0 : s.charge + 1 }
    if (help) { if (b) s.pals--; emit('aid', { what: help }) }
    emit('hit', { blast, foe: !!b, n: s.hits })
  }
  function start(r, l) {
    Object.assign(s, { region: r, level: l, d: 0, i: 0, enc: encounters(r, l, embers()), beat: null, phase: 0, charge: 0, dash: 0, again: false, giant: 0, zoom: 0, buddies: 0, cd: 0 })
    go('walk'); emit('level')
  }
  function next() {
    s.pals = 0
    const coins = 1 + wears(2); if (s.enc[s.i].type == 'foe') pay(coins, 'foe')
    s.enc[s.i].done = true; s.i++; while (s.giant && s.beat && s.enc[s.i].type == 'foe' && s.enc[s.i].row > 1) { s.enc[s.i++].done = true; pay(coins, 'foe') } // a giant bonks the whole row
    if (s.beat?.help && s.enc[s.i].type == 'foe') { s.enc[s.i++].done = true; pay(coins, 'foe') }
    s.beat = null; go('walk') }
  function finish() { // level done: remember it
    if (s.region < LAST) { s.prog[s.region] = Math.max(s.prog[s.region], s.level + 1); if (s.level == 2) { s.gear[s.region] = 1; if (s.region == 2) s.weapon = { ...AMBER } } }
    emit('save')
  }
  function landed() {
    const b = foe(), { blast, dodge } = s.beat; if (!b) return dodge ? beat('ready') : next()
    if (s.hp > 0) { // the boss hits back after every two or three hits, more in later rounds, and often right after a dodge
      if (blast || s.charge == 2 || (dodge ? chance(0.6) : s.charge == 4 && chance(0.1 * hard() + 0.25 * s.phase))) return beat('wind', !blast)
      return beat('ready')
    }
    if (s.phase + 1 < b.hits.length) { s.phase++; s.hp = s.total = b.hits[s.phase]; s.charge = 0; s.pals = 0; s.beat = null; go('phase'); return emit('phase') }
    s.beat = null; go('win'); emit('win'); pay(b.hits.length > 1 ? 50 : 20, 'boss')
  }
  function press() {
    s.idle = 0
    if (s.cd > 0) return
    const m = s.mode, e = s.enc[s.i]
    if (m == 'title') { if (s.t > 0.5) { go('map'); emit('map') } }
    else if (m == 'map') { if (s.t > 0.6) { go('go'); emit('chosen') } }
    else if (m == 'wait') { s.t = 0; s.mode = 'open'; emit('open', { what: e.type }); if (e.type == 'chest') {
      const bag = ['weapon', 'weapon', pick(PRIZES)]; if (s.armor < 8) bag.push('armor', 'armor', 'armor')
      s.prize = s.armor ? pick(bag.filter(k => k != s.prize || k == 'armor')) : 'armor'
      if (s.prize == 'armor') s.armor++
      if (s.prize == 'weapon') { const [word, color] = pick(COLORS); s.weapon = { type: pick(WEAPONS.filter(w => w != s.weapon?.type)), color, name: word } }
      emit('prize', { prize: s.prize }); pay(10 + rnd(11), 'chest'); emit('save') } }
    else if (m == 'camp') { if (s.t > 1.2) { s.sel = s.region; go('go'); emit('chosen') } }
    else if (m == 'end') { if (s.t > 10) { s.prog = [0, 0, 0, 0, 0]; s.gear = [0, 0, 0, 0, 0]; s.armor = s.gold = s.giant = s.zoom = s.buddies = 0; s.weapon = null; emit('save'); go('title'); emit('title') } } // a new quest, from nothing
    else if (m == 'walk') { // close enough? go for it. Otherwise dash ahead
      if ((e.type == 'foe' || e.type == 'gap') && e.d - s.d < REACH) strike()
      else { s.cd = 0.3; s.dash = s.gear[0] ? 0.7 : 0.45; emit('hop') }
    } else if (m == 'beat') {
      if (s.beat.st == 'ready') strike()
      else if (s.beat.st == 'hit') s.again = true // remembered, so fast fingers keep going
      else { s.again = true; s.cd = 0.4; emit('hop') } // hop about, then strike as soon as the attack is over
    }
  }
  function step(dt) {
    s.t += dt; s.idle += dt; if ((s.ache -= dt) <= 0) s.life = Math.min(1, s.life + dt * 0.05 * (1 + wears(3))); s.cd = Math.max(0, s.cd - dt)
    const e = s.enc[s.i]
    if (s.mode == 'walk' || s.mode == 'beat') { s.giant = Math.max(0, s.giant - dt); s.zoom = Math.max(0, s.zoom - dt) }
    if (s.mode == 'map') {
      const n = open(), k = Math.floor(s.t / SPOTLIGHT) % n.length
      if (n[k] != s.sel) { s.sel = n[k]; emit('tick', { i: s.sel }) }
    } else if (s.mode == 'go') { if (s.t > GO) start(s.sel, s.sel == LAST ? 0 : s.prog[s.sel]) }
    else if (s.mode == 'walk') {
      if (s.again && (e.type == 'foe' || e.type == 'gap') && e.d - s.d < REACH) return strike()
      s.dash = Math.max(0, s.dash - dt); s.d = Math.max(s.d, Math.min(s.d + SPEED * (s.dash ? 1.9 : 1) * (s.zoom ? 1.7 : 1) * (1 + 0.12 * wears(0)) * dt, e.d - STOP[e.type]))
      if (s.d >= e.d - STOP[e.type]) {
        if (e.type == 'chest' || e.type == 'door') go('wait')
        else if (e.type == 'camp') { finish(); go('camp'); emit('camp') }
        else if (foe()) { s.phase = s.charge = s.bouts = 0; s.hp = s.total = foe().hits[0]; s.pals = e.pals.length; go('intro'); emit('intro') }
        else { go('beat'); beat('ready') }
      }
    } else if (s.mode == 'open') { if (s.t > OPEN[e.type]) { if (e.type == 'chest') { if (s.prize == 'buddy') s.buddies = Math.min(3, s.buddies + 1); else if (s.prize in { giant: 1, zoom: 1 }) s[s.prize] = POWER } next() } }
    else if (s.mode == 'intro') { if (s.t > INTRO) { go('beat'); beat('wind') } }
    else if (s.mode == 'phase') { if (s.t > PHASE) { go('beat'); beat('wind') } }
    else if (s.mode == 'win') {
      if (s.t > WIN[e.type]) {
        if (e.type == 'mini') next()
        else { finish(); if (s.region == LAST) { go('end'); emit('end') } else { go('map'); emit('map') } }
      }
    } else if (s.mode == 'beat') {
      const b = s.beat, was = b.t; b.t += dt
      if (b.st == 'wind' && was < WIND - 0.4 && b.t >= WIND - 0.4) { // here it comes! Any tapping at all and the knight rolls clear, four times in five. Standing still: every other one lands.
        b.lands = s.turns % (s.idle < 1.1 ? 5 : 2) == 0; b.ice = b.lands && !!s.gear[3] && s.landed++ % 2 == 0
      }
      if (b.st == 'wind' && b.lands && was < WIND && b.t >= WIND) ouch(true)
      const nip = nips(s); if (nip && nip.t >= BUMP && nip.t - dt < BUMP) ouch(false, nip.k) // minions get their bonks in too
      if (b.st == 'ready') { if (s.again) strike(); else if (foe() && b.t > 1.5 - 0.2 * s.phase && s.idle < IDLE) beat('wind') } // bosses get bored waiting
      else if (b.st == 'wind') { if (b.t > WIND + (b.lands && !b.ice ? DOWN : 0.4)) { if (s.phase == 2 && !b.combo && chance(0.15 + 0.07 * hard())) { beat('wind', true); s.beat.combo = true } else beat('ready') } } // one-two! in the last round
      else {
        const p = Math.min(1, b.t / b.dur)
        if (e.type == 'gap') s.d = b.from + (e.d + STOP.gap - b.from) * p
        if (e.type == 'foe' && !b.dodge) s.d = b.from + Math.max(0, e.d - 1.1 - b.from) * Math.min(1, p * 1.7)
        if (p == 1) landed()
      }
    }
  }
  return { s, ev, step, press, start, foe, embers, open, full }
}
