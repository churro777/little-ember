// Every sound is made here in code; there are no audio files. The music is original.
const VOLUME = 0.4
let ac, out, hall, noise
export function audio() {
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return
  if (ac) { if (ac.state != 'running') ac.resume(); return }
  ac = new AC(); out = ac.createGain(); out.gain.value = VOLUME
  const comp = ac.createDynamicsCompressor(); out.connect(comp); comp.connect(ac.destination)
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate)
  const n = noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1
  hall = ac.createConvolver(); const ir = ac.createBuffer(2, ac.sampleRate * 3, ac.sampleRate) // a big stone hall
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3 }
  hall.buffer = ir; const wet = ac.createGain(); wet.gain.value = 0.35; hall.connect(wet); wet.connect(out)
}
export const sleep = hidden => { if (ac) hidden ? ac.suspend() : ac.resume() }
function env(node, t, dur, vol, attack) {
  const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  node.connect(g); g.connect(out); g.connect(hall)
}
function tone(f0, f1, dur, vol = 0.3, type = 'triangle', at = 0, attack = 0.015, cut = 0) {
  if (!ac) return
  const t = ac.currentTime + at, o = ac.createOscillator(); o.type = type
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur)
  let end = o; if (cut) { end = ac.createBiquadFilter(); end.type = 'lowpass'; end.frequency.value = cut; o.connect(end) }
  env(end, t, dur, vol, attack); o.start(t); o.stop(t + dur)
}
function hiss(f0, f1, dur, vol = 0.3, at = 0, attack = 0.02) {
  if (!ac) return
  const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = noise; s.loop = true
  b.type = 'bandpass'; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur)
  s.connect(b); env(b, t, dur, vol, attack); s.start(t); s.stop(t + dur)
}
const hz = n => 293.66 * 2 ** (n / 12) // half-steps above D
const chime = (ns, gap = 0.12, vol = 0.22) => ns.forEach((n, i) => tone(hz(n), hz(n), 1.4, vol, 'sine', i * gap))
export const sfx = {
  tick: i => chime([[0, 3, 5, 7, 10, 12][i]], 0, 0.15),
  chosen: () => chime([0, 7, 12, 15]),
  hop: () => tone(240, 380, 0.15, 0.12),
  wind: () => tone(hz(-24), hz(-14), 1.4, 0.16, 'triangle', 0, 0.9),
  hit(n, foe, blast, w) { // each bonk is the next note of a little tune
    const k = [0, 3, 5, 7, 10, 12, 10, 7][n % 8]; tone(hz(k + 12), hz(k + 12), 0.5, 0.2, 'triangle', 0.1); hiss(500, 1500, 0.16, 0.1)
    if (blast) { chime([0, 7, 12, 19], 0.06, 0.2); tone(90, 40, 0.9, 0.6, 'sine', 0.5); hiss(300, 900, 0.6, 0.25, 0.4) } else if (w == 'SWORD') { hiss(1400, 4500, 0.2, 0.12, 0.06); tone(190, 80, 0.2, 0.3, 'sine', 0.2) }
    else if (w == 'HAMMER') { tone(100, 36, 0.6, 0.6, 'sine', 0.2); hiss(400, 100, 0.35, 0.18, 0.2) }
    else if (w == 'AXE') { hiss(350, 1100, 0.35, 0.2, 0.02, 0.12); tone(140, 55, 0.3, 0.45, 'sine', 0.2) }
    else if (w == 'SPEAR') { hiss(2200, 900, 0.12, 0.1, 0.12); tone(300, 130, 0.14, 0.3, 'triangle', 0.2) }
    else if (w == 'WAND') { chime([k + 19, k + 24, k + 31], 0.07, 0.07); tone(200, 110, 0.25, 0.2, 'sine', 0.22) }
    else if (w == 'LOLLIPOP') { tone(170, 520, 0.2, 0.25, 'sine', 0.02); tone(420, 150, 0.22, 0.3, 'sine', 0.2) }
    else tone(foe ? 130 : 220, 60, 0.25, 0.4, 'sine', 0.2)
  },
  coin: i => tone(hz(24 + [0, 4, 7, 12][i % 4]), hz(24 + [0, 4, 7, 12][i % 4]), 0.35, 0.07, 'sine'),
  open: () => { tone(70, 95, 1.6, 0.3, 'sine', 0, 0.5); chime([0, 4, 7, 12, 16], 0.2) },
  intro: () => { for (let i = 0; i < 3; i++) tone(75, 38, 1.4, 0.6, 'sine', i * 1.6) },
  phase: () => { tone(60, 90, 4, 0.4, 'sine', 0, 2); hiss(200, 1500, 5, 0.12, 0, 3.5); chime([0, 7, 12, 19, 24], 0.35, 0.16) },
  ouch: big => { // a deep soft thump and a little "oof"
    if (big) { tone(98, 36, 0.8, 0.5, 'sine'); hiss(380, 80, 0.6, 0.16); tone(330, 190, 0.28, 0.08, 'triangle', 0.08, 0.04) } else { tone(200, 90, 0.25, 0.24, 'sine'); tone(380, 260, 0.16, 0.05, 'triangle', 0.04, 0.03) }
  },
  dodge: guard => { if (guard) { tone(520, 490, 0.35, 0.09); tone(787, 760, 0.25, 0.05, 'sine') } else hiss(300, 1100, 0.35, 0.16, 0, 0.1) }, // a soft clank, or a swish
  ice: () => chime([19, 24, 31], 0.07, 0.1),
  breath: () => { hiss(900, 3200, 1.1, 0.16, 0, 0.25); hiss(260, 140, 1.1, 0.14, 0, 0.2) }, // a long icy rush
  lava: () => { hiss(140, 700, 0.9, 0.22, 0, 0.12); tone(58, 100, 0.8, 0.4, 'sine', 0, 0.1) }, // a deep bubbling whoosh
  splat: () => { hiss(600, 140, 0.3, 0.09); tone(120, 50, 0.25, 0.14, 'sine') },
  howl: () => { tone(196, 392, 0.6, 0.13, 'triangle', 0, 0.2); tone(392, 415, 1, 0.13, 'triangle', 0.5, 0.15); tone(415, 220, 0.9, 0.1, 'triangle', 1.4, 0.1) },
  gulp: () => { tone(320, 70, 0.35, 0.4, 'sine'); tone(150, 45, 1.6, 0.35, 'sine', 0.15) },
  paw: () => tone(95, 50, 0.14, 0.22, 'sine'),
  pop: () => { tone(110, 520, 0.16, 0.3, 'sine'); hiss(500, 2600, 0.5, 0.16); chime([12, 19, 24], 0.05, 0.1) },
  yip: i => { const f = 520 + i * 45; tone(f, f * 1.5, 0.09, 0.08); tone(f * 1.4, f, 0.1, 0.06, 'triangle', 0.1) },
  leap: i => chime([[0, 3, 5, 7, 10, 12, 15, 19][i % 8]], 0, 0.16),
  sniff: () => hiss(1500, 3000, 0.16, 0.1, 0, 0.05),
  gurgle: () => { for (let i = 0; i < 6; i++) tone(70 + i % 3 * 35, 130 + i % 2 * 60, 0.17, 0.22, 'sine', i * 0.15) },
  ah: i => tone(250 + i * 70, 430 + i * 170, 0.32 + i * 0.12, 0.1, 'triangle', 0, 0.12),
  choo: big => { hiss(3200, 500, big ? 0.9 : 0.4, big ? 0.35 : 0.2); tone(620, 110, big ? 0.4 : 0.22, big ? 0.3 : 0.16); if (big) tone(90, 38, 0.8, 0.5, 'sine') },
  plop: i => tone(170 + i * 28, 420 + i * 55, 0.11, 0.24, 'sine'),
  laugh: () => { for (let i = 0; i < 5; i++) tone(210 - i * 14, 130 - i * 8, 0.13, 0.26, 'triangle', i * 0.17, 0.02) }, // ho ho ho
  shing: () => { hiss(2500, 7000, 0.4, 0.08); chime([24, 31, 36], 0.04, 0.07) },
  twang: () => { tone(330, 150, 0.35, 0.16, 'triangle'); tone(660, 310, 0.25, 0.06) },
  thunder: big => { hiss(5000, 700, 0.18, big ? 0.2 : 0.1); hiss(170, 45, big ? 2.2 : 1.1, big ? 0.4 : 0.22, 0.05); tone(75, 30, big ? 1.8 : 0.9, big ? 0.5 : 0.3, 'sine', 0.04) },
  rumble: () => { hiss(60, 260, 2.4, 0.4, 0, 1.6); tone(36, 62, 2.4, 0.45, 'sine', 0, 1.4) }, // the mountain lets go
  roar: () => { tone(105, 190, 0.35, 0.22, 'sawtooth', 0, 0.1, 700); tone(190, 62, 1.1, 0.24, 'sawtooth', 0.3, 0.05, 600); hiss(700, 250, 1.3, 0.14, 0.05, 0.2) },
  crack: () => { hiss(4500, 1800, 0.12, 0.12); chime([26, 33, 29], 0.05, 0.06) },
  gust: g => hiss(260, 500 + g * 700, 2.4, 0.02 + g * 0.08, 0, 1.1),
  mrow: () => { tone(300, 620, 0.22, 0.12, 'triangle', 0, 0.05); tone(620, 380, 0.35, 0.1, 'triangle', 0.2) }, // ooh, what is that?
  bat: () => { hiss(900, 200, 0.14, 0.16); tone(150, 520, 0.22, 0.28, 'sine') },
  boing: i => tone(130 + i * 30, 330 + i * 40, 0.16, 0.24, 'sine'),
  yawn: () => { tone(230, 420, 0.45, 0.12, 'triangle', 0, 0.2); tone(420, 130, 0.8, 0.12, 'triangle', 0.42, 0.05); hiss(500, 250, 1, 0.05, 0.2, 0.3) },
  purr: () => { for (let i = 0; i < 16; i++) tone(58, 46, 0.09, 0.22, 'sine', i * 0.1) },
  snuff: i => { hiss(1100, 250, 0.22, 0.1); tone(190 - i * 9, 90, 0.2, 0.12, 'sine') }, // a light goes out
  clap: () => { hiss(1800, 900, 0.09, 0.45); tone(320, 120, 0.12, 0.3); chime([12, 19, 24, 31], 0.05, 0.14) }, // high five!
  roll: () => { hiss(90, 520, 0.8, 0.4, 0, 0.6); tone(42, 95, 0.8, 0.4, 'sine', 0, 0.6) }, // something big and round is coming
  snap: () => { hiss(2600, 700, 0.07, 0.2); tone(240, 90, 0.12, 0.3, 'square', 0, 0, 1500) }, // a claw shuts
  clank: (n = 4) => { for (let i = 0; i < n; i++) { hiss(3200, 1400, 0.06, 0.1, i * 0.07); tone(310 - i % 2 * 60, 240, 0.09, 0.1, 'square', i * 0.07, 0, 1800) } }, // chains and iron bars
  whoosh: () => { hiss(150, 1600, 1, 0.3, 0, 0.35); tone(50, 130, 1, 0.45, 'sine', 0, 0.3) },
  slink: () => { hiss(700, 160, 0.35, 0.12, 0, 0.08); tone(160, 60, 0.35, 0.2, 'sine') },
  creak: () => { tone(52, 88, 0.9, 0.16, 'sawtooth', 0, 0.3, 420); tone(80, 58, 0.6, 0.1, 'sawtooth', 0.25, 0.2, 500) },
  eek: i => tone(420 + i * 90, 700 + i * 140, 0.14, 0.12, 'triangle'),
  whimper: () => { tone(560, 430, 0.25, 0.09, 'triangle'); tone(520, 380, 0.35, 0.08, 'triangle', 0.32) },
  hic: () => tone(380, 820, 0.08, 0.16),
  aid: what => what == 'moon' ? chime([12, 19], 0.1, 0.12) : hiss(300, 1100, 0.45, 0.14, 0, 0.15),
  thud: () => { tone(85, 32, 1.2, 0.6, 'sine'); hiss(500, 90, 0.9, 0.25) },
  win: () => chime([0, 4, 7, 12, 16, 19, 24, 28], 0.22, 0.2),
  camp: () => { hiss(300, 1200, 1.5, 0.2, 0, 0.5); chime([7, 12, 16], 0.3) },
}
// Four-bar loops. Each chord: bass note, then the notes of the chord.
const SONGS = {
  calm: { bar: 4, chords: [[-24, 0, 3, 7], [-28, -4, 0, 3], [-21, 3, 7, 10], [-26, -2, 2, 5]] },
  walk: { bar: 2.5, chords: [[-24, 0, 3, 7], [-19, 0, 5, 9], [-21, 3, 7, 10], [-26, -2, 5, 10]], lead: [7, null, 10, 12, 9, null, 5, null, 10, null, 7, 3, 5, null, 2, null] },
  camp: { bar: 5, chords: [[-24, 0, 4, 7], [-19, 0, 5, 9], [-15, 0, 4, 9], [-17, -1, 2, 7]], lead: [7, null, 4, null, 9, null, 5, null, 4, null, 0, null, 2, null, null, null] },
  fight: { bar: 1.9, chords: [[-24, 0, 3, 7], [-28, -4, 0, 3], [-19, -4, 0, 5], [-17, -5, -1, 2]], lead: [12, null, null, 10, 8, null, 7, null, 8, null, null, 5, 7, null, null, null] },
  win: { bar: 2.4, chords: [[-24, 0, 4, 7], [-19, 0, 5, 9], [-17, -1, 2, 7], [-24, 0, 4, 7]], lead: [12, null, 7, 12, 14, null, 9, null, 14, null, 11, 14, 16, null, null, null] },
}
let song = '', bar = 0, left = 0
// more: 0 to 3, how grand it should be. Each step adds players: harp, drums, choir.
export function music(dt, name, more = 0, key = 0) {
  if (!ac || ac.state != 'running') return
  if (name != song) { song = name; bar = 0; left = Math.min(left, 0.6) }
  if ((left -= dt) > 0) return
  const { bar: len, chords, lead } = SONGS[song], c = chords[bar % 4]; left += len
  const h = n => hz(n + key)
  tone(h(c[0]), h(c[0]), len * 1.15, 0.22, 'triangle', 0, len * 0.25)
  for (const n of c.slice(1)) for (const off of [0.997, 1.003]) tone(h(n - 12) * off, h(n - 12) * off, len * 1.25, 0.05, 'sawtooth', 0, len * 0.4, 500 + more * 250)
  if (more > 0) for (let i = 0; i < 8; i++) { const n = c[1 + [0, 1, 2, 1][i % 4]] + (i > 3 ? 12 : 0); tone(h(n), h(n), 1, 0.06, 'triangle', i * len / 8) }
  if (lead) for (let i = 0; i < 4; i++) { const n = lead[bar % 4 * 4 + i]; if (n !== null) tone(h(n), h(n), len * 0.45, 0.07 + more * 0.015, 'triangle', i * len / 4, 0.12) }
  if (more > 1) for (const [at, v] of [[0, 0.4], [0.5, 0.25], [0.75, 0.2]]) tone(82, 44, 0.8, v, 'sine', at * len)
  if (more > 2) for (const n of c.slice(1)) { tone(h(n), h(n) * 1.004, len * 1.2, 0.05, 'sawtooth', 0, len * 0.35, 1100); tone(h(n + 12), h(n + 12) * 0.997, len * 1.2, 0.035, 'triangle', 0, len * 0.45) }
  bar++
}
