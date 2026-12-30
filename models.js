// Everybody in the game, built from simple shapes. Feet at 0, facing +z.
import * as T from 'three'
const geos = { ball: new T.IcosahedronGeometry(1, 2), rock: new T.DodecahedronGeometry(1, 0), box: new T.BoxGeometry(1, 1, 1), cone: new T.ConeGeometry(1, 1, 7), tube: new T.CylinderGeometry(1, 1, 1, 9), pole: new T.CylinderGeometry(0.7, 1, 1, 8), dome: new T.SphereGeometry(1, 12, 6, 0, 7, 0, 1.6), hoop: new T.TorusGeometry(1, 0.12, 6, 20) }
const mats = new Map()
export function mat(c, glow = 0, metal = 0) {
  const k = c + '|' + glow + '|' + metal
  if (!mats.has(k)) { const m = new T.MeshStandardMaterial({ color: c, flatShading: true, roughness: metal ? 0.38 : 0.85, metalness: metal, side: T.DoubleSide }); if (glow) { m.emissive.set(c); m.emissiveIntensity = glow } mats.set(k, m) }
  return mats.get(k)
}
export const shared = { has: g => Object.values(geos).includes(g) }
export { geos }
// add a shape: where [x,y,z], size [x,y,z] or one number, turn [x,y,z]
export function add(to, geo, m, pos, size, turn) {
  const o = new T.Mesh(geos[geo], typeof m == 'string' ? mat(m) : m); o.position.set(...pos)
  typeof size == 'number' ? o.scale.setScalar(size) : o.scale.set(...size)
  if (turn) o.rotation.set(...turn); o.castShadow = true; o.receiveShadow = true; to.add(o); return o
}
const group = (to, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); to.add(g); return g }
const GOLD = '#e8b84a', gold = () => mat(GOLD, 0.15, 0.6), shine = (c, g = 1.6) => mat(c, g)
let glowTex
export function glow(c, size, o = 0.8) { // soft light
  if (!glowTex) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); glowTex = new T.CanvasTexture(cv) }
  const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: c, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false, fog: false })); s.scale.setScalar(size); return s
}
function eyes(to, x, y, z, r, c) { for (const k of [-1, 1]) { add(to, 'ball', shine(c), [k * x, y, z], [r, r * 1.15, r * 0.6]); add(to, 'ball', mat('#17202b'), [k * x, y, z + r * 0.45], [r * 0.45, r * 0.6, r * 0.3]) } }
// a leathery wing: a bony arm with skin stretched between three long fingers
const TIPS = [[0, 0], [1.1, 1.25], [2.9, 1.1], [2.35, 0.35], [2.5, -0.35], [1.6, -0.15], [1.35, -0.85], [0.7, -0.35], [0, -0.7]]
for (const [k, row] of [['skin', [0, 1, 6, 7, 8]], ['hand', [1, 2, 3, 4, 5, 6]]]) { const v = [], [X, Y] = TIPS[row[0]]; for (let i = 1; i < row.length - 1; i++) for (const n of [row[0], row[i], row[i + 1]]) v.push(TIPS[n][0] - X, TIPS[n][1] - Y, 0); geos[k] = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(v, 3)); geos[k].computeVertexNormals() }
function batWing(to, side, bone, skin, s) {
  const w = group(to); w.userData.side = side; w.userData.flap = 1; add(w, 'skin', skin, [0, 0, 0], [side * s, s, s])
  const [X, Y] = TIPS[1], hand = w.hand = group(w, side * s * X, s * Y, 0); add(hand, 'hand', skin, [0, 0, 0], [side * s, s, s]) // it folds at the wrist
  const stick = (to, x, y) => add(to, 'tube', bone, [side * s * x / 2, s * y / 2, 0], [0.075 * s, Math.hypot(x, y) * s, 0.075 * s], [0, 0, -side * Math.atan2(x, y)])
  stick(w, X, Y); for (const k of [2, 4, 6]) stick(hand, TIPS[k][0] - X, TIPS[k][1] - Y); add(w, 'cone', '#ffffff', [side * s * 1.1, s * 1.42, 0], [0.07, 0.35, 0.07]); return w
}
// a mushroom cap: a bell with a rim that curls under. capR: how wide it is at height y
const CAP = [[0.9, -0.1], [1, -0.06], [0.98, 0.06], [0.88, 0.28], [0.7, 0.55], [0.45, 0.82], [0.2, 0.96], [0, 1]], capR = y => { const i = CAP.findIndex((q, n) => n > 1 && q[1] >= y), [a, b] = [CAP[i - 1], CAP[i]]; return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) }
geos.cap = new T.LatheGeometry(CAP.map(q => new T.Vector2(...q)), 14)
// a lick of flame: a teardrop with a bend in it, standing on its fat end
{ const g = geos.flame = new T.LatheGeometry([[0, 0], [0.38, 0.1], [0.5, 0.26], [0.36, 0.5], [0.18, 0.75], [0, 1]].map(q => new T.Vector2(...q)), 7), q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setX(i, q.getX(i) + 0.3 * Math.sin(q.getY(i) * 4.2) * q.getY(i)); g.computeVertexNormals() }
// a boulder: a ball knocked about, always in the same way
{ const g = geos.crag = new T.IcosahedronGeometry(1, 1), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const [x, y, z] = [q.getX(i), q.getY(i), q.getZ(i)], k = 0.97 + 0.13 * Math.sin(x * 9.1 + y * 5.3) * Math.cos(z * 7.7 + y * 3.1); q.setXYZ(i, x * k, y * k, z * k) } g.computeVertexNormals() }
// a round-bellied jar with a lip, and a leaf or petal with a crease down the middle: both stand on 0 and are about 1 tall
geos.jar = new T.LatheGeometry([[0, 0], [0.34, 0], [0.42, 0.05], [0.64, 0.34], [0.67, 0.56], [0.58, 0.82], [0.4, 0.99], [0.37, 1.08], [0.46, 1.15], [0.46, 1.23], [0.36, 1.23], [0.34, 1.1]].map(q => new T.Vector2(...q)), 14)
{ const v = [], L = [[0, 0, 0], [0.3, 0.3, 0.08], [0.36, 0.56, 0.1], [0, 1, 0.12]], M = [[0, 0, 0], [0, 0.3, 0], [0, 0.6, 0], [0, 1, 0.12]]; for (const k of [-1, 1]) for (let i = 0; i < 3; i++) for (const [x, y, z] of [L[i], L[i + 1], M[i + 1], L[i], M[i + 1], M[i]]) v.push(k * x, y, z); geos.petal = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(v, 3)); geos.petal.computeVertexNormals() }
// for weapons: a blade with four sides, its point, and a crescent (centre at 0, edge towards +y)
geos.edge = new T.CylinderGeometry(0.82, 1, 1, 4); geos.point = new T.ConeGeometry(1, 1, 4)
{ const q = new T.Shape(), at = (r, a, y = 0) => [Math.sin(a) * r, Math.cos(a) * r + y]; q.moveTo(-0.2, 0); for (const [x, y] of [[-0.3, 0.3], [-0.9, 0.42]]) q.lineTo(x, y); for (let i = 1; i < 8; i++) q.lineTo(...at(1, (i / 8 - 0.5) * 2.2)); for (const [x, y] of [[0.9, 0.42], [0.3, 0.3], [0.2, 0]]) q.lineTo(x, y); geos.moon = new T.ExtrudeGeometry(q, { depth: 0.03, bevelThickness: 0.025, bevelSize: 0.05, bevelSegments: 1 }).translate(0, 0, -0.015).rotateY(Math.PI / 2) }
// a long cape, hanging from 0 and wrapped round the back: deep folds, a hem in tatters, and a few long tears
{ const v = [], N = 16, R = 7, hem = [0.72, 0.9, 0.78, 1, 0.8, 0.94, 0.7, 1, 0.84, 1.02, 0.72, 0.96, 0.82, 1, 0.74, 0.92, 0.7], torn = { 3: 4, 6: 3, 10: 4, 13: 3 }
  const at = (i, j) => { const a = (i / N - 0.5) * 3.5, t = j / R, r = 0.62 + t * 0.62 + (i % 2 ? 0.1 : -0.06) * (0.3 + t); return [Math.sin(a) * r * 1.08, -3.3 * t * (j == R ? hem[i] : t < 0.6 ? 1 : 0.6 / t + (1 - 0.6 / t) * (0.5 + hem[i] / 2)), -Math.cos(a) * r * 0.75 - t * t * 0.45] }
  for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) if (!(j >= torn[i])) { const A = at(i, j), B = at(i + 1, j), C = at(i, j + 1), D = at(i + 1, j + 1); v.push(...A, ...C, ...B, ...B, ...C, ...D) }
  geos.cape = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(v, 3)); geos.cape.computeVertexNormals() }
// a crescent moon, horns up
{ const c = new T.Shape(); c.absarc(0, 0, 1, 2.5, 0.64, false); c.absarc(0, 0.42, 0.82, 0.22, 2.92, true); geos.crescent = new T.ExtrudeGeometry(c, { depth: 0.16, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -0.08) }
const crown = (to, y, r, n = 7, m = gold(), h = 0.5) => { const g = group(to, 0, y, 0); add(g, 'hoop', m, [0, 0, 0], [r, r, r * 1.6], [Math.PI / 2, 0, 0]); for (let i = 0; i < n; i++) { const a = i / n * 6.283; add(g, 'cone', m, [Math.sin(a) * r, h / 2, Math.cos(a) * r], [r * 0.2, h, r * 0.2]) } return g }
const base = () => { const root = new T.Group(), body = group(root); return { root, body, legs: [], wings: [], grow: [[], []] } }
// grow[0] appears in phase two, grow[1] in phase three
// gives a stiff row of parts joints: parts[i] turns with joint i, at at[i], which hangs from the joint before it
const joints = (to, parts, at) => parts.map((list, i) => { const w = at[i - 1] || [0, 0, 0], g = to = group(to, ...at[i].map((v, k) => v - w[k])); for (const o of list) { o.position.sub(new T.Vector3(...at[i])); g.add(o) } return g })
// gives a finished part a joint: the pieces that pick chooses now turn about the point `at`
const bend = (to, at, pick) => { const list = to.children.filter(o => pick(o.position, o)), g = group(to, ...at); for (const o of list) { o.position.sub(g.position); g.add(o) } return g }
// the same, over and over along a tail, front to back
const whip = (to, pts) => pts.map((q, i) => to = bend(to, q.map((v, k) => v - (pts[i - 1]?.[k] || 0)), (o, w) => o.z < q[2] - (pts[i - 1]?.[2] || 0)))
// knees, elbows and a waist, for those on two legs. up: which pieces of the body are above the waist
const elbows = (p, x, y, z = 0) => { for (const [k, arm, low] of [[1, 'armL', 'lowL'], [-1, 'armR', 'lowR']]) p[low] = bend(p[arm], [k * x, y, z], o => o.y < y - 0.02) }
function hinge(p, waist, up, knee, ...elbow) {
  for (const l of p.legs) if (knee) { l.low = bend(l, [0, knee, 0], o => o.y < knee - 0.02); l.fold = 1 }
  elbows(p, ...elbow); p.waist = bend(p.body, [0, waist, 0], (o, w) => !p.legs.includes(w) && up(o))
}
const later = (p, n, o) => { p.grow[n].push(o); return o }

// The armor, one function a piece: worn by the knight, and floating out of a chest. Each builds around the joint that carries it. m: steel, gd: the golden trim
const VOID = '#131c26', FLAT = [Math.PI / 2, 0, 0]
const PLATE = [
  (g, m, gd) => { // a pointed boot with a greave, from the knee down
    add(g, 'pole', m, [0, -0.06, 0], [0.135, 0.2, 0.145], [Math.PI, 0, 0]); add(g, 'ball', m, [0, -0.15, 0.03], [0.14, 0.09, 0.17]); add(g, 'ball', m, [0, -0.165, 0.13], [0.115, 0.07, 0.16]); tuft(g, m, [0, -0.175, 0.24], [0, 0.12, 1], 0.06, 0.13)
    add(g, 'hoop', gd, [0, -0.1, 0], [0.12, 0.13, 0.22], FLAT); add(g, 'ball', gd, [0, 0.03, 0.09], [0.09, 0.09, 0.07]); tuft(g, gd, [0, 0.06, 0.12], [0, 1, 0.35], 0.045, 0.1)
  },
  (g, m, gd) => { // a breastplate with a keel, a collar, and a skirt of plates
    add(g, 'ball', m, [0, 0.13, 0.02], [0.36, 0.25, 0.32]); add(g, 'pole', m, [0, -0.02, 0], [0.33, 0.2, 0.3], [Math.PI, 0, 0]); add(g, 'ball', m, [0, 0.12, 0.2], [0.11, 0.2, 0.17]); add(g, 'pole', m, [0, 0.29, 0], [0.31, 0.12, 0.29])
    add(g, 'hoop', gd, [0, 0.33, 0], [0.23, 0.22, 0.3], FLAT); add(g, 'hoop', gd, [0, -0.08, 0], [0.34, 0.31, 0.55], FLAT); for (const k of [-1, 1]) chain(g, gd, [[k * 0.05, 0.02, 0.365], [k * 0.17, 0.12, 0.33], [k * 0.27, 0.27, 0.2]], 0.022, 0.018)
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * 6.283, x = Math.sin(a), z = Math.cos(a); add(g, 'box', m, [x * 0.35, -0.19, z * 0.32], [0.23, 0.2, 0.035], [0.35 * z, a, 0]); add(g, 'ball', gd, [x * 0.39, -0.26, z * 0.36], 0.028) }
    add(g, 'ball', shine('#ff9a3c', 1.4), [0, 0.12, 0.37], [0.06, 0.075, 0.04]) // an ember on the chest
  },
  (g, m, gd) => { // a gauntlet with a wide cuff
    add(g, 'pole', m, [0, -0.08, 0], [0.15, 0.17, 0.15], [Math.PI, 0, 0]); add(g, 'hoop', gd, [0, -0.005, 0], [0.145, 0.145, 0.25], FLAT); add(g, 'ball', m, [0, -0.19, 0.01], [0.12, 0.11, 0.13]); for (let i = 0; i < 3; i++) add(g, 'ball', m, [(i - 1) * 0.07, -0.2, 0.11], [0.045, 0.06, 0.05]); add(g, 'ball', gd, [0, -0.12, 0.1], [0.05, 0.05, 0.03])
  },
  (g, m, gd) => { // a round helmet: a brow over a dark slit, a fin on top, discs over the ears
    add(g, 'ball', m, [0, 0, 0], [0.46, 0.45, 0.45]); add(g, 'dome', m, [0, 0.07, 0], [0.5, 0.42, 0.5]); add(g, 'hoop', gd, [0, 0.075, 0], [0.5, 0.5, 0.42], FLAT); add(g, 'ball', gd, [0, 0.14, -0.01], [0.035, 0.42, 0.54])
    add(g, 'ball', VOID, [0, -0.03, 0.075], [0.425, 0.15, 0.42]); for (const k of [-1, 1]) { add(g, 'tube', gd, [k * 0.46, -0.02, 0], [0.12, 0.07, 0.12], [0, 0, Math.PI / 2]); add(g, 'ball', m, [k * 0.5, -0.02, 0], 0.065); for (let i = 0; i < 3; i++) add(g, 'ball', VOID, [k * (0.23 + i * 0.05), -0.24 + i * 0.03, 0.335 - i * 0.045], 0.018) }
    add(g, 'pole', m, [0, -0.37, 0], [0.34, 0.12, 0.33]); add(g, 'hoop', gd, [0, -0.41, 0], [0.32, 0.31, 0.3], FLAT)
  },
]
const plumage = to => { for (let i = 0; i < 6; i++) tuft(to, i % 2 ? '#e2703a' : '#c9482c', [0, 0.52 - i * i * 0.012, 0.06 - i * 0.09], [0, 1, -0.35 - i * 0.32], 0.24, 0.5 - Math.abs(i - 2) * 0.03, 'flame') }
const recolor = (o, from) => { const list = []; o.traverse(q => { if (q.material == from) list.push(q) }); return m => { for (const q of list) q.material = m } }

export function knight() { // a small kid in a tunic with a stick, who finds armor along the way
  const p = base(), b = p.body, steel = mat('#a9b8c4', 0, 0.55), golden = mat('#f0b93a', 0.22, 0.6), skin = mat('#e8b48c'), hair = mat('#6b3f22'), hair2 = mat('#80502c'), cloth = mat('#9a7448'), dark = mat('#5d4327'), pants = mat('#5b6b52'), wrap = mat('#d8c49a'), ink = '#2a1c14'
  const piece = [[], [], [], []], bare = [[], [], [], []] // boots, chestplate, gloves, helmet
  const put = (list, to) => { const g = group(to); list.push(g); return g }, on = (k, to) => put(piece[k], to), off = (k, to) => put(bare[k], to)
  for (const k of [-1, 1]) {
    const l = group(b, k * 0.17, 0.42), low = l.low = group(l, 0, -0.2); p.legs.push(l); add(l, 'tube', pants, [0, -0.08, 0], [0.12, 0.26, 0.13]); add(low, 'ball', pants, [0, 0, 0], 0.115)
    PLATE[0](on(0, low), steel, gold()); const f = off(0, low); add(f, 'tube', wrap, [0, -0.07, 0], [0.1, 0.17, 0.1]); for (const y of [-0.03, -0.09]) add(f, 'hoop', dark, [0, y, 0], [0.1, 0.1, 0.16], [Math.PI / 2, k * 0.3, 0]); add(f, 'ball', '#7a5232', [0, -0.16, 0.05], [0.12, 0.075, 0.18])
  }
  // a tunic with a ragged hem, a belt with a buckle and a pouch, a red scarf
  add(b, 'pole', cloth, [0, 0.64, 0], [0.33, 0.5, 0.29]); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; tuft(b, cloth, [Math.sin(a) * 0.29, 0.44, Math.cos(a) * 0.25], [Math.sin(a) * 0.35, -1, Math.cos(a) * 0.35], 0.11, 0.17 + (i % 3) * 0.025) }
  const c = off(1, b); add(c, 'hoop', dark, [0, 0.52, 0], [0.32, 0.29, 0.5], FLAT); add(c, 'box', gold(), [0, 0.52, 0.32], [0.11, 0.1, 0.03]); add(c, 'ball', dark, [-0.26, 0.45, 0.19], [0.09, 0.1, 0.07]); add(c, 'box', wrap, [0, 0.72, 0.265], [0.05, 0.24, 0.03], [-0.2, 0, 0])
  add(c, 'hoop', '#c8452f', [0, 0.87, 0], [0.25, 0.24, 0.75], [1.45, 0, 0]); for (const [x, l] of [[-0.06, 0.4], [0.09, 0.3]]) tuft(c, '#c8452f', [x, 0.88, -0.27], [x * 3, -1, -0.45], 0.24, l, 'petal')
  PLATE[1](group(on(1, b), 0, 0.6), steel, gold())
  // the head: messy hair, big bright eyes
  p.head = group(b, 0, 0.92); const h = p.head, f = off(3, h); p.eyes = [] // they squeeze shut when something hurts
  add(f, 'ball', skin, [0, 0.34, 0], [0.42, 0.41, 0.4]); add(f, 'ball', skin, [0, 0.25, 0.39], [0.05, 0.045, 0.05]); add(f, 'ball', hair, [0, 0.45, -0.09], [0.45, 0.38, 0.41])
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = Math.sqrt(i / 16), x = Math.sin(a) * r, z = Math.cos(a) * r; tuft(f, i % 3 ? hair : hair2, [x * 0.34, 0.76 - r * r * 0.2, z * 0.3 - 0.1], [x * 0.9 + 0.25, 0.75 - r * 0.5, z * 0.7 - 0.45], 0.27, 0.4, 'flame') } // swept back
  for (const [x, l, t] of [[-0.24, 0.27, -0.5], [-0.09, 0.3, -0.2], [0.07, 0.26, 0.25], [0.22, 0.3, 0.55]]) tuft(f, x < 0 ? hair2 : hair, [x, 0.7, 0.26], [t, -0.75, 0.42], 0.2, l, 'flame'); for (let i = 0; i < 5; i++) tuft(f, hair, [(i - 2) * 0.13, 0.28, -0.36 + Math.abs(i - 2) * 0.05], [(i - 2) * 0.15, -1, -0.25], 0.2, 0.26, 'flame')
  for (const k of [-1, 1]) {
    const e = add(f, 'ball', ink, [k * 0.155, 0.33, 0.375], [0.065, 0.08, 0.04]); e.userData.keep = 1; add(e, 'ball', shine('#ffffff', 0.6), [0.3, 0.4, 0.75], [0.34, 0.3, 0.3]).castShadow = false; p.eyes.push(e)
    add(f, 'ball', skin, [k * 0.42, 0.32, 0], [0.07, 0.1, 0.08]); add(f, 'ball', '#e8927a', [k * 0.26, 0.22, 0.32], [0.065, 0.04, 0.03], [0, k * 0.6, 0]); add(f, 'box', hair, [k * 0.16, 0.455, 0.37], [0.13, 0.03, 0.04], [0, 0, -k * 0.12])
  }
  PLATE[3](group(on(3, h), 0, 0.37), steel, gold()); const v = on(3, h)
  for (const k of [-1, 1]) { const e = add(v, 'ball', shine('#ffd98a', 2), [k * 0.145, 0.34, 0.455], [0.06, 0.08, 0.04]); e.userData.keep = 1; p.eyes.push(e) }
  p.mouth = group(h) // a smile, and one cut into the helmet
  for (const [g, y, z, m] of [[off(3, p.mouth), 0.16, 0.37, '#7a3526'], [on(3, p.mouth), 0.13, 0.4, VOID]]) { add(g, 'box', m, [0, y, z], [0.12, 0.035, 0.04]); for (const k of [-1, 1]) add(g, 'box', m, [k * 0.085, y + 0.022, z - 0.012], [0.09, 0.035, 0.04], [0, k * 0.25, k * 0.6]) }
  p.ow = group(h); p.ow.visible = false; const o1 = off(3, p.ow), o2 = on(3, p.ow) // a big "> <" face, and an open mouth
  for (const k of [-1, 1]) for (const j of [-1, 1]) { add(o1, 'box', ink, [k * 0.18, 0.33 + j * 0.045, 0.42], [0.2, 0.05, 0.05], [0, 0, k * j * 0.5]); add(o2, 'box', shine('#ffd98a', 2), [k * 0.16, 0.34 + j * 0.035, 0.48], [0.16, 0.04, 0.04], [0, 0, k * j * 0.45]) }
  add(o1, 'ball', '#5a2018', [0, 0.14, 0.36], [0.1, 0.09, 0.05]); add(o2, 'ball', VOID, [0, 0.12, 0.4], [0.09, 0.07, 0.05])
  p.plume = group(h, 0, 0.37); plumage(p.plume)
  for (const k of [-1, 1]) {
    const a = group(b, k * 0.36, 0.82), low = group(a, k * 0.02, -0.2); p[k > 0 ? 'armL' : 'armR'] = a; p[k > 0 ? 'lowL' : 'lowR'] = low; add(a, 'tube', skin, [k * 0.01, -0.12, 0], [0.075, 0.2, 0.075]); add(low, 'ball', skin, [0, 0, 0], 0.078); add(low, 'tube', skin, [0, -0.07, 0], [0.07, 0.16, 0.07])
    const g = off(2, low); add(g, 'ball', skin, [0, -0.18, 0], 0.095); add(g, 'ball', skin, [-k * 0.07, -0.16, 0.05], [0.04, 0.05, 0.04]); add(g, 'tube', dark, [0, -0.09, 0], [0.085, 0.07, 0.085]); PLATE[2](on(2, low), steel, gold())
    const s = off(1, a); add(s, 'ball', cloth, [-k * 0.03, -0.01, 0], [0.17, 0.15, 0.17]); add(s, 'pole', cloth, [k * 0.01, -0.12, 0], [0.14, 0.18, 0.14])
    const q = on(1, a); for (let i = 0; i < 3; i++) add(q, 'dome', i % 2 ? gold() : steel, [k * (0.02 + i * 0.025), 0.05 - i * 0.075, 0], [0.235 - i * 0.025, 0.17 - i * 0.02, 0.24 - i * 0.025], [0, 0, -k * 0.35]); tuft(q, gold(), [k * 0.09, 0.17, 0], [k * 0.6, 1, 0], 0.045, 0.13); add(q, 'pole', steel, [k * 0.01, -0.13, 0], [0.12, 0.16, 0.12]) // a shoulder plate, in three layers
  }
  p.sword = group(p.lowR, -0.02, -0.18, 0); const stick = group(p.sword); chain(stick, '#8a5f3a', [[0, 0, -0.1], [0.02, 0.01, 0.25], [-0.02, 0, 0.5], [0.03, 0.02, 0.8]], 0.05, 0.035); chain(stick, '#8a5f3a', [[-0.01, 0, 0.45], [-0.12, 0.03, 0.62]], 0.03, 0.02); tuft(stick, '#8fb04e', [-0.11, 0.03, 0.6], [-0.7, 0.3, 1], 0.2, 0.24, 'petal')
  p.held = group(p.sword); p.held.scale.setScalar(1.35); p.held.rotation.x = -0.75
  // a cape in tatters, or one made of leaves
  p.cape = group(b, 0, 0.9, -0.1); const red = group(p.cape), leafy = group(p.cape); add(red, 'cape', '#b8402f', [0, 0, -0.1], [0.4, 0.245, 0.33]); add(red, 'hoop', gold(), [0, 0, 0.06], [0.27, 0.23, 0.3], FLAT)
  for (let j = 5; j >= 0; j--) for (let i = 0, n = 5 + (j >> 1); i < n; i++) { const a = ((i + (j % 2 ? 0.5 : 0.25)) / n - 0.5) * 2.9, x = Math.sin(a), z = -Math.cos(a), r = 0.27 + j * 0.03; tuft(leafy, mat(['#4f9a4a', '#6fb552', '#3f8248'][(i + j) % 3], 0.12), [x * r, 0.02 - j * 0.115, z * r * 0.85], [x * 0.35, -1, z * 0.5], 0.3, 0.3, 'petal') }
  p.ember = group(p.root, 0.65, 1.55, -0.1); add(p.ember, 'ball', shine('#ffb347', 2.2), [0, 0, 0], 0.09); p.ember.add(glow('#ff9a3c', 1.1))
  // rewards from the five bosses
  const ice = mat('#9fdcf5', 0.25, 0.2), frost = shine('#dff6ff', 0.5); p.shield = group(p.lowL, 0.13, -0.1, 0.04); p.shield.scale.setScalar(1.1); add(p.shield, 'tube', ice, [0, 0, 0], [0.31, 0.05, 0.31], [0, 0, Math.PI / 2]); add(p.shield, 'hoop', frost, [0.01, 0, 0], [0.31, 0.31, 0.4], [0, Math.PI / 2, 0])
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, y = Math.cos(a), z = Math.sin(a); tuft(p.shield, frost, [0.03, y * 0.05, z * 0.05], [0.12, y, z], 0.04, 0.27); tuft(p.shield, ice, [0, y * 0.3, z * 0.3], [0.1, y, z], 0.07, 0.17) } add(p.shield, 'ball', frost, [0.05, 0, 0], [0.06, 0.09, 0.09])
  p.horns = group(h, 0, 0.55); for (const k of [-1, 1]) chain(p.horns, mat('#dce9ff', 0.4), [[k * 0.4, 0.05, 0], [k * 0.62, 0.08, 0.02], [k * 0.76, 0.28, 0.05], [k * 0.7, 0.52, 0.1]], 0.1, 0.055)
  p.crown = crown(h, 0.74, 0.35, 7, shine('#ffe08a', 0.7), 0.25)
  p.root.traverse(o => { if (o.isMesh && Math.max(...o.scale) < 0.07) o.castShadow = false }); fuse(p)
  const paint = piece.map(set => set.map(o => recolor(o, steel))), tunic = recolor(p.root, cloth)
  p.gear = (g, n, w) => { // g: boss rewards. n: 1 to 4 steel pieces, 5 to 8 the golden ones. w: weapon
    piece.forEach((set, k) => { for (const o of set) o.visible = n > k; for (const o of bare[k]) o.visible = n <= k; for (const f of paint[k]) f(n > k + 4 ? golden : steel) }); tunic(mat(n > 1 ? '#2f6f73' : '#9a7448'))
    p.cape.visible = n > 1 || !!g[0]; red.visible = !g[0]; leafy.visible = !!g[0]
    stick.visible = !w; p.held.children[0]?.made.forEach(o => o.dispose()); p.held.clear(); if (w) p.held.add(weapon(w))
    p.horns.visible = !!g[1]; p.shield.visible = !!g[3]; p.crown.visible = !!g[4]; p.plume.visible = n > 3 && !g[4]
  }
  return p
}
export function weapon({ type, color }) { // held by the bottom, pointing along z
  const g = new T.Group(), c = mat(color, 0.45, 0.2), pale = mat(new T.Color(color).lerp(new T.Color('#ffffff'), 0.55).getStyle(), 0.5, 0.2), wood = mat('#6b4a30'), hide = mat('#3f2c22'), gd = gold(), gem = shine(color, 1.2)
  const pole = l => { add(g, 'tube', wood, [0, 0, l / 2 - 0.1], [0.045, l, 0.045], FLAT); for (let i = 0; i < 4; i++) add(g, 'tube', hide, [0, 0, -0.04 + i * 0.065], [0.056, 0.045, 0.056], [Math.PI / 2 + 0.25, 0, 0]); add(g, 'ball', gd, [0, 0, -0.12], 0.065) }
  if (type == 'SWORD') { // a blade with a bright ridge, and a guard that curls towards it
    add(g, 'edge', c, [0, 0, 0.66], [0.125, 0.94, 0.045], FLAT); add(g, 'point', c, [0, 0, 1.27], [0.103, 0.28, 0.037], FLAT); add(g, 'box', pale, [0, 0, 0.6], [0.035, 0.085, 0.72]); for (let i = 0; i < 3; i++) add(g, 'tube', hide, [0, 0, -0.05 + i * 0.07], [0.05, 0.06, 0.05], FLAT)
    for (const k of [-1, 1]) chain(g, gd, [[0, 0, 0.17], [k * 0.16, 0, 0.17], [k * 0.27, 0, 0.27]], 0.05, 0.04); add(g, 'ball', gem, [0, 0, 0.18], [0.065, 0.075, 0.065]); add(g, 'ball', gd, [0, 0, -0.13], 0.065)
  }
  if (type == 'HAMMER') { // a great head, wider at both faces, with a spike on top
    pole(1.1); add(g, 'tube', c, [0, 0, 1], [0.17, 0.5, 0.17]); add(g, 'hoop', gd, [0, 0, 1], [0.18, 0.18, 0.55], FLAT)
    for (const k of [-1, 1]) { const up = k > 0 ? Math.PI : 0; add(g, 'pole', c, [0, k * 0.27, 1], [0.25, 0.24, 0.25], [up, 0, 0]); add(g, 'tube', gd, [0, k * 0.36, 1], [0.265, 0.06, 0.265]); add(g, 'pole', pale, [0, k * 0.42, 1], [0.22, 0.07, 0.22], [up + Math.PI, 0, 0]); add(g, 'ball', gem, [k * 0.17, 0, 1], [0.05, 0.08, 0.08]) } add(g, 'point', gd, [0, 0, 1.28], [0.08, 0.24, 0.08], FLAT)
  }
  if (type == 'AXE') { // two crescent blades with bright edges
    pole(1.2); for (const k of [-1, 1]) { add(g, 'moon', c, [0, k * 0.04, 0.92], [1, k * 0.5, 0.5]); add(g, 'moon', pale, [0, k * 0.16, 0.92], [0.6, k * 0.415, 0.52]); add(g, 'ball', gem, [k * 0.055, 0, 0.92], [0.035, 0.07, 0.07]) } add(g, 'tube', gd, [0, 0, 0.92], [0.075, 0.3, 0.075], FLAT); add(g, 'point', gd, [0, 0, 1.2], [0.06, 0.26, 0.06], FLAT)
  }
  if (type == 'SPEAR') { // a leaf of a blade, two wings, and a ribbon
    pole(1.6); add(g, 'point', c, [0, 0, 1.78], [0.15, 0.46, 0.045], FLAT); add(g, 'point', c, [0, 0, 1.47], [0.15, 0.18, 0.045], [-Math.PI / 2, 0, 0]); add(g, 'box', pale, [0, 0, 1.64], [0.03, 0.075, 0.4]); add(g, 'pole', gd, [0, 0, 1.38], [0.075, 0.16, 0.075], [-Math.PI / 2, 0, 0])
    for (const k of [-1, 1]) { chain(g, gd, [[0, 0, 1.36], [k * 0.13, 0, 1.38], [k * 0.19, 0, 1.52]], 0.035, 0.03); tuft(g, '#c8452f', [k * 0.03, 0, 1.29], [k * 0.5, 0.2, -1], 0.17, 0.36, 'petal') }
  }
  if (type == 'WAND') { // a twisted root that holds a star
    chain(g, wood, [[0, 0, -0.14], [0.025, 0.01, 0.15], [-0.025, -0.01, 0.42], [0, 0, 0.7]], 0.055, 0.045, 'pole'); for (const k of [-1, 1]) chain(g, wood, [[0, 0, 0.64], [k * 0.13, 0, 0.74], [k * 0.27, 0, 0.9], [k * 0.24, 0, 1.08]], 0.04, 0.03); add(g, 'hoop', gd, [0, 0, 0.66], [0.055, 0.055, 0.2])
    for (let i = 0; i < 10; i++) { const a = i * 0.6283, l = i % 2 ? 0.14 : 0.3; add(g, 'point', i % 2 ? pale : c, [Math.sin(a) * l / 2, 0, 1.02 + Math.cos(a) * l / 2], [i % 2 ? 0.05 : 0.085, l, 0.06], [Math.PI / 2, 0, -a]) } add(g, 'ball', gem, [0, 0, 1.02], 0.075); const l = glow(color, 1, 0.6); l.position.z = 1.02; g.add(l)
  }
  if (type == 'LOLLIPOP') { // a swirl on both sides, and a bow
    const white = mat('#ffffff', 0.15); add(g, 'tube', white, [0, 0, 0.36], [0.042, 0.92, 0.042], FLAT); for (let i = 0; i < 4; i++) add(g, 'tube', c, [0, 0, 0.02 + i * 0.19], [0.046, 0.06, 0.046], [Math.PI / 2 + 0.4, 0, 0]); add(g, 'tube', c, [0, 0, 1.1], [0.35, 0.1, 0.35], [0, 0, Math.PI / 2]); add(g, 'hoop', c, [0, 0, 1.1], [0.34, 0.34, 0.6], [0, Math.PI / 2, 0])
    for (const k of [-1, 1]) { chain(g, white, Array.from({ length: 15 }, (_, i) => { const a = i * 0.72, r = 0.02 + i * 0.0205; return [k * 0.055, Math.sin(a) * r, 1.1 + Math.cos(a) * r] }), 0.034, 0.034); for (const x of [-1, 1]) tuft(g, gd, [k * 0.03, 0, 0.7], [k * 0.5, x, 0.25], 0.2, 0.24, 'petal') } add(g, 'ball', gd, [0, 0, 0.7], 0.06)
  }
  g.made = fuse({ root: g, grow: [] }).made; return g
}
export function armorPiece(k) { // one piece on its own, for floating out of a chest
  const g = new T.Group(), m = mat('#a9b8c4', 0.1, 0.55), at = (x, y, s, turn = 0) => { const o = group(g, x, y); o.scale.setScalar(s); o.rotation.z = turn; return o }
  if (k == 0) for (const s of [-1, 1]) PLATE[0](at(s * 0.24, 0.1, 1.7), m, gold())
  if (k == 1) PLATE[1](at(0, -0.08, 1.25), m, gold())
  if (k == 2) for (const s of [-1, 1]) PLATE[2](at(s * 0.25, -0.18, 1.7, Math.PI), m, gold()) // fingers up
  if (k == 3) { const o = at(0, 0, 1); PLATE[3](o, m, gold()); plumage(o) }
  fuse({ root: g, grow: [] }); const paint = recolor(g, m); g.shiny = yes => paint(yes ? mat('#f0b93a', 0.4, 0.5) : m)
  return g
}

// a bone from a to b ([y, z], across the body at x), thick where it starts
function bone(to, m, x, a, b, r) { const dy = b[0] - a[0], dz = b[1] - a[1]; return add(to, 'pole', m, [x, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2], [r, Math.hypot(dy, dz) * 1.08, r * 1.15], [Math.atan2(dz, dy), 0, 0]) }
// a leg with real joints. pts: [y, z] of shoulder, elbow, wrist, foot. main.js swings the leg; the part below the first joint folds by itself (fold: 1 when it swings back, -1 forward)
function limb(p, x, y, z, fold, m, r, pts, foot) {
  const l = group(p.body, x, y, z), [a, b, ...rest] = pts, low = group(l, 0, b[0], b[1]); add(l, 'ball', m, [0, 0.05, 0], [r * 1.25, r * 1.9, r * 1.7]); bone(l, m, 0, a, b, r)
  let at = [0, 0]; rest.forEach((q, i) => { const to = [q[0] - b[0], q[1] - b[1]]; bone(low, m, 0, at, to, r * (i ? 0.5 : 0.68)); at = to }); foot(low, at[0], at[1]); l.low = low; l.fold = fold; p.legs.push(l); return l
}
// a pointed tuft of fur, from pos towards dir
const UP = new T.Vector3(0, 1, 0), DIR = new T.Vector3()
function tuft(to, m, pos, dir, w, l, geo = 'cone') { DIR.set(...dir).normalize(); const o = add(to, geo, m, pos, [w, l, w]); if (geo == 'cone') o.position.addScaledVector(DIR, l / 2); o.quaternion.setFromUnitVectors(UP, DIR); return o }
// a bent line of tapering pieces through points in space, for horns, tails, claws and roots. r to r2: how thick; end: the shape of the last piece
const A = new T.Vector3(), B = new T.Vector3()
function chain(to, m, pts, r, r2, end = 'cone') { const n = pts.length - 1; for (let i = 0; i < n; i++) { A.set(...pts[i]); B.set(...pts[i + 1]); DIR.subVectors(B, A); const l = DIR.length(), R = r + (r2 - r) * i / Math.max(1, n - 1), o = add(to, i == n - 1 ? end : 'pole', m, A.add(B).multiplyScalar(0.5).toArray(), [R, l * 1.12, R]); o.quaternion.setFromUnitVectors(UP, DIR.normalize()) } }
// a wing of long soft feathers, in two rows
function plumes(to, side, m, m2, s) {
  const w = group(to); w.userData.side = side
  for (let i = 0; i < 12; i++) { const far = i < 7, j = far ? i : i - 7, a = far ? 0.25 + j * 0.24 : 0.45 + j * 0.27, l = (far ? 1.45 - j * 0.11 : 0.85 - j * 0.07) * s, b = 0.25 + j * 0.07; add(w, 'ball', far ? m : m2, [side * (b * s + Math.sin(a) * l), (0.45 - j * 0.1) * s + Math.cos(a) * l, far ? -0.04 * j : 0.1 - 0.04 * j], [0.2 * s, l, 0.05 * s], [0, 0, -side * a]) }
  return w
}
// Joins the still parts of a finished boss, one mesh per group and colour, so many small shapes draw as fast as a few.
// Leaves alone what grows later, and anything marked keep. p.made: shapes to throw away with the boss.
function fuse(p) {
  p.made = []; const grows = new Set(p.grow.flat())
  const walk = g => {
    const sets = new Map(); for (const o of [...g.children]) if (grows.has(o)) continue; else if (!o.isMesh) walk(o); else if (!o.userData.keep) sets.set(o.material, [...(sets.get(o.material) || []), o])
    for (const [m, list] of sets) if (list.length > 1) {
      const v = []; for (const o of list) { o.updateMatrix(); const q = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrix).attributes.position.array; for (const n of q) v.push(n); g.remove(o) }
      const geo = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(v, 3)); geo.computeVertexNormals(); p.made.push(geo); const o = new T.Mesh(geo, m); o.castShadow = list.some(q => q.castShadow); o.receiveShadow = true; g.add(o)
    }
  }
  walk(p.root); return p
}
// A skin that changes with every round: [colour, glow] for round one, two, three (and after winning, if given).
// The new look spreads over the body from one spot, with a glowing rim, so you can watch it happen.
function skin(...looks) {
  const m = new T.MeshStandardMaterial({ flatShading: true, roughness: 0.8, side: T.DoubleSide }), u = m.userData.u = { uA: { value: new T.Vector4() }, uB: { value: new T.Vector4() }, uAt: { value: new T.Vector3() }, uR: { value: -9 }, uRim: { value: new T.Color() } }
  m.userData.looks = looks.map(([c, g = 0]) => { const k = new T.Color(c); return new T.Vector4(k.r, k.g, k.b, g) })
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u)
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = (modelMatrix * vec4(transformed, 1.)).xyz;')
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; uniform vec4 uA, uB; uniform vec3 uAt, uRim; uniform float uR;')
      .replace('#include <color_fragment>', 'float far = distance(vAt, uAt) + .35 * sin(vAt.x * 3.1 + vAt.y * 2.3) * sin(vAt.z * 2.7 + vAt.y * 3.7);\nvec4 lk = mix(uB, uA, smoothstep(uR - .25, uR, far)); diffuseColor.rgb = lk.rgb;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = lk.rgb * lk.a + uRim * 1.1 * smoothstep(uR - 1.1, uR - .15, far) * (1. - smoothstep(uR - .15, uR + .1, far));')
  }
  return m
}
// The night sky, in the shape of whoever wears it: stars and mist instead of a surface, with a bright edge. own.uStar: how much of it is sky. own.uFill: below 1 it falls apart into specks
export const cosmos = { uT: { value: 0 }, uH: { value: 900 } }
const starry = (m, own) => {
  const was = m.onBeforeCompile; m.customProgramCacheKey = () => 'starry'; m.onBeforeCompile = sh => {
    was(sh); Object.assign(sh.uniforms, cosmos, own)
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uStar, uFill, uT, uH; float hs(vec2 p){ return fract(sin(dot(p, vec2(12.71, 31.17))) * 4375.85); }
      float specks(vec2 q){ vec2 id = floor(q), f = fract(q) - .5; float h = hs(id); return step(.55, h) * (1. - smoothstep(0., .1 + .12 * hs(id + 7.), length(f - .5 * vec2(hs(id + 3.) - .5, hs(id + 5.) - .5)))) * (.65 + .35 * sin(uT * 2.4 + h * 60.)); }`)
      .replace('#include <clipping_planes_fragment>', 'if (uFill < .999 && hs(floor(gl_FragCoord.xy / 4.)) > uFill) discard;\n#include <clipping_planes_fragment>')
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>\nif (uStar > 0.) { vec2 g = gl_FragCoord.xy / uH; float mist = .5 + .5 * sin(vAt.x * .9 + vAt.y * 1.3 + sin(vAt.z * .8 + uT * .3) * 1.6), rim = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 2.);
      vec3 k = mix(vec3(.05, .07, .24), mix(vec3(.24, .13, .5), vec3(.08, .3, .55), .5 + .5 * sin(vAt.y * 1.1 - vAt.x)), mist * .75) + vec3(.42, .55, 1.) * rim * .75 + vec3(1., .96, .85) * (specks(g * 34.) + .7 * specks(g * 61. + 9.)); gl_FragColor.rgb = mix(gl_FragColor.rgb, k, uStar); }`)
  }; return m
}
// Stars joined up with lines, connect-the-dots. sets: [joint, stars, lines]. A star: [x, y, z, size]. A line: two places, or the numbers of two stars. They come out one after another as u goes from 0 to 1.
const dotMat = u => { const m = new T.MeshBasicMaterial({ color: '#ffedb0', toneMapped: false, fog: false }); m.customProgramCacheKey = () => 'dots'; m.onBeforeCompile = sh => { Object.assign(sh.uniforms, cosmos, { uDot: u })
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 seed; uniform float uDot, uT;').replace('#include <begin_vertex>', 'float k = smoothstep(seed.w, seed.w + .05, uDot * 1.05); vec3 transformed = mix(seed.xyz, position, k * (1. + .7 * sin(3.14 * k)) * (1. + .12 * sin(uT * 3. + seed.w * 90.) * step(.999, k)));')
    .replace('#include <project_vertex>', '#include <project_vertex>\n{ float far = length(mvPosition.xyz); vec4 q = projectionMatrix * vec4(mvPosition.xyz * (1. - min(.4, 2.2 / far)), 1.); gl_Position.z = q.z / q.w * gl_Position.w; }') }; return m } // they shine right through the body
function dots(sets, u) {
  const m = dotMat(u), total = sets.reduce((n, [, a, b]) => n + a.length + b.length * 0.6, 0), oct = new T.OctahedronGeometry(1), box = new T.BoxGeometry(1, 1, 1).toNonIndexed(), o = new T.Object3D(), v = new T.Vector3(); let n = 0
  return sets.map(([to, stars, lines]) => {
    const pos = [], seed = [], put = (g, c, w) => { o.updateMatrix(); const q = g.attributes.position; for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i).applyMatrix4(o.matrix); pos.push(v.x, v.y, v.z); seed.push(c[0], c[1], c[2], w) } }
    for (const [x, y, z, r] of stars) { const w = n++ / total * 0.95; for (const k of [[0.34, 1.7, 0.34], [1.3, 0.34, 0.34], [0.34, 0.34, 1.3], [0.62, 0.62, 0.62]]) { o.position.set(x, y, z); o.quaternion.identity(); o.scale.set(...k).multiplyScalar(r); put(oct, [x, y, z], w) } }
    for (let [a, b] of lines) { const w = n / total * 0.95; n += 0.6; if (!a.length) a = stars[a]; if (!b.length) b = stars[b]; const p = new T.Vector3(...a), q = new T.Vector3(...b); o.position.copy(p).add(q).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(UP, v.subVectors(q, p).normalize()); o.scale.set(0.045, p.distanceTo(q), 0.045); put(box, a, w) }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('seed', new T.Float32BufferAttribute(seed, 4)); const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.userData.keep = 1; to.add(mesh); return mesh
  })
}
export function yarnSun() { // the sun, wound up like a ball of yarn
  const g = new T.Group(), core = g.core = group(g), wool = [shine('#ff8a1c', 0.85), shine('#ffd24d', 0.95), shine('#ffa62e', 0.9)]; add(core, 'ball', shine('#ffb02a', 1), [0, 0, 0], 0.97)
  for (let i = 0; i < 9; i++) for (let j = -2; j < 3; j++) { const d = j * 0.13 + Math.sin(i * 5) * 0.2, o = new T.Mesh(new T.TorusGeometry(Math.sqrt(1 - d * d), 0.05, 4, 26), wool[i % 3]), q = new T.Vector3(Math.sin(i * 2.4) * Math.sqrt(1 - ((i - 4) / 4.6) ** 2), (i - 4) / 4.6, Math.cos(i * 2.4) * Math.sqrt(1 - ((i - 4) / 4.6) ** 2)); o.position.copy(q).multiplyScalar(d); o.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), q); core.add(o) }
  fuse({ root: core, grow: [] }); g.rays = group(g); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; add(g.rays, 'cone', wool[1], [Math.sin(a) * 1.55, Math.cos(a) * 1.55, 0], [0.15, i % 2 ? 0.5 : 0.8, 0.15], [0, 0, -a]) } fuse({ root: g.rays, grow: [] }); g.traverse(o => { o.castShadow = false; o.receiveShadow = false })
  g.add(g.halo = glow('#ffb84a', 5.5, 0.55)); return g
}
export function starPaw() { // an enormous paw made of night sky. The arm goes up and up
  const g = new T.Group(), own = g.own = { uStar: { value: 1 }, uFill: { value: 1 } }, m = starry(skin(['#26307a', 0.2]), own); form({ skins: [m] }, 0)
  add(g, 'pole', m, [0, 6.4, -0.3], [1, 11, 1]); add(g, 'ball', m, [0, 0.95, 0], [1.35, 0.95, 1.5]); for (const k of [-1.5, -0.5, 0.5, 1.5]) { add(g, 'ball', m, [k * 0.62, 0.6, 1.2 - Math.abs(k) * 0.18], [0.45, 0.55, 0.6]); add(g, 'cone', shine('#dfe8ff', 0.8), [k * 0.62, 0.3, 1.85 - Math.abs(k) * 0.18], [0.12, 0.6, 0.12], [2, 0, 0]) }
  fuse({ root: g, grow: [] }); g.traverse(o => { o.castShadow = false }); return g
}
// a root or a branch of the golden tree, along a curve. grow(a, b): show only the piece from a to b
const bark = () => shine('#b07a2a', 0.22), LEAFY = ['#f0a818', '#ffc845', '#c9760e']
export function vine(pts, r, end = 0.2, seg = 24, m = bark()) {
  const path = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), g = new T.TubeGeometry(path, seg, r, 6), q = g.attributes.position
  for (let i = 0; i < q.count; i++) { const j = Math.floor(i / 7), c = path.getPointAt(j / seg), k = (1 + (end - 1) * j / seg) * (1 + 0.12 * Math.sin(j * 2.1 + i * 1.7)); q.setXYZ(i, c.x + (q.getX(i) - c.x) * k, c.y + (q.getY(i) - c.y) * k, c.z + (q.getZ(i) - c.z) * k) }
  const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.path = path; o.grow = (a, b) => { const A = Math.floor(a * seg), B = Math.ceil(b * seg); o.visible = B > A; g.setDrawRange(A * 36, Math.max(0, B - A) * 36) }; return o
}
export function rootArm() { // comes up out of the ground and whips down towards +z
  const g = new T.Group(), m = bark(), leaf = LEAFY.map(c => shine(c, 0.6)); let to = g; g.joints = []
  for (let i = 0; i < 8; i++) { const r = 0.46 - i * 0.05, j = to = group(to, 0, i ? 0.92 : 0, 0); g.joints.push(j); add(j, 'ball', m, [0, 0, 0], r * 0.98); add(j, 'pole', m, [0, 0.46, 0], [r, 0.98, r]); if (i > 1) for (const k of [-1, 1]) add(j, 'petal', leaf[(i + (k > 0)) % 3], [k * r * 0.7, 0.4, 0], [0.75, 0.75, 0.75], [0.4, 0, -k * 1.1]) }
  add(to, 'cone', m, [0, 1.15, 0], [0.09, 0.6, 0.09]); fuse({ root: g, grow: [] }); return g
}
export const leafBlade = () => { const g = new T.Group(); add(g, 'petal', shine('#ffd257', 0.75), [0, 0, 0], [1.5, 2.6, 1.5], [Math.PI, 0, 0]); add(g, 'petal', shine('#ffe9a0', 0.9), [0, 0, -0.03], [0.8, 2.3, 1.2], [Math.PI, Math.PI, 0]); add(g, 'tube', bark(), [0, 0.25, 0], [0.06, 0.6, 0.06]); g.add(glow('#ffc84a', 3, 0.3)); return g } // hangs point down
const grate = (g, m, n = 1, gap = 0.26) => { for (let i = -n; i <= n; i++) { const k = Math.abs(i) / n; add(g, 'box', m, [i * gap, 0.74 - k * 0.06, 0], [0.09, 1.38 - k * 0.14, 0.07]); add(g, 'cone', m, [i * gap, 0, 0], [0.08, 0.2, 0.06], [Math.PI, 0, 0]) } for (const y of [0.36, 0.71, 1.06]) add(g, 'box', m, [0, y, -0.01], [2 * n * gap + 0.32, 0.08, 0.06]) }
export function portcullis() { // the gate knight's own gate, once it is out. Stands on its spikes
  const g = new T.Group(), iron = mat('#38434f'); grate(g, iron, 2, 0.22); add(g, 'box', '#8a5a34', [0, 1.46, 0], [1.3, 0.2, 0.2]); for (const x of [-0.5, 0, 0.5]) add(g, 'ball', gold(), [x, 1.46, 0.11], 0.06); fuse({ root: g, grow: [] }); return g
}
export function dogBone() { // a giant one, lying along x
  const g = new T.Group(), m = mat('#fff3dc', 0.12); add(g, 'tube', m, [0, 0, 0], [0.19, 1.7, 0.19], [0, 0, Math.PI / 2]); for (const k of [-1, 1]) for (const q of [-1, 1]) add(g, 'ball', m, [k * 0.92, q * 0.2, 0], [0.29, 0.27, 0.26]); fuse({ root: g, grow: [] }); return g
}
export function snowball() { // radius 1, lumpy, with bits of the road stuck in it
  const g = new T.Group(), snow = mat('#f2f8fc', 0.08), blue = mat('#cfe3f0', 0.05), stone = mat('#7d8894'), twig = mat('#6b5444'); add(g, 'ball', snow, [0, 0, 0], 0.97)
  for (let i = 0; i < 26; i++) { const y = 1 - (i + 0.5) / 13, r = Math.sqrt(1 - y * y), a = i * 2.4, n = [Math.sin(a) * r, y, Math.cos(a) * r], q = 0.2 + (i * 7 % 5) * 0.035; if (i % 9 == 4) tuft(g, twig, n.map(v => v * 0.85), n, 0.035, 0.5); else add(g, 'crag', i % 7 == 3 ? stone : i % 3 ? snow : blue, n.map(v => v * 0.86), i % 7 == 3 ? 0.15 : q, [i, i * 2, 0]) }
  fuse({ root: g, grow: [] }); return g
}
export function bouncer() { // a mushroom as wide as a trampoline. top: squash it
  const g = new T.Group(), m = mat('#f2d9a6', 0.16), m2 = mat('#d3ae74', 0.12), red = mat('#c23f34'), dots = mat('#fff1d6'), top = g.top = group(g, 0, 0.75, 0)
  add(g, 'ball', m, [0, 0.15, 0], [0.8, 0.4, 0.8]); add(g, 'pole', m, [0, 0.5, 0], [0.52, 1.1, 0.52]); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; tuft(g, i % 2 ? dots : m2, [Math.sin(a) * 0.42, 0.72, Math.cos(a) * 0.42], [Math.sin(a), -0.8, Math.cos(a)], 0.2, 0.42) }
  add(top, 'cap', red, [0, 0, 0], [1.75, 0.85, 1.75]); add(top, 'cone', mat('#f3c98c', 0.3), [0, -0.02, 0], [1.55, 0.35, 1.55], [Math.PI, 0, 0]); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; add(top, 'box', m2, [Math.sin(a) * 0.98, -0.02, Math.cos(a) * 0.98], [0.04, 0.16, 0.95], [0, a, 0]) }
  for (const [a, y, r] of [[0.2, 0.35, 0.28], [1.2, 0.5, 0.24], [2.1, 0.32, 0.28], [3.1, 0.5, 0.26], [4, 0.34, 0.28], [5.1, 0.48, 0.25], [0.7, 0.12, 0.16], [2.7, 0.14, 0.17], [4.6, 0.13, 0.16], [5.7, 0.2, 0.18]]) { const R = capR(y); add(top, 'ball', dots, [Math.sin(a) * R * 1.75, y * 0.85, Math.cos(a) * R * 1.75], [r, r * 0.4, r], [Math.cos(a) * (1.2 - y), 0, -Math.sin(a) * (1.2 - y)]) } add(top, 'ball', dots, [0, 0.84, 0], [0.36, 0.08, 0.36])
  fuse({ root: g, grow: [] }); return g
}
export function bigClaw() { // the old crab's huge claw, straight up out of the ground. jaws: open them with rotation.z
  const g = new T.Group(), m = mat('#cf6a50'), m2 = mat('#f0b48a'), shell = mat('#a34a48'), bone_ = mat('#f3e3c8'), weed = mat('#4f8a72')
  add(g, 'pole', m, [0, -0.2, 0], [0.5, 2, 0.46]); add(g, 'ball', m, [0.08, 1.25, 0], [0.95, 0.8, 0.6]); add(g, 'hoop', shell, [0, 0.42, 0], [0.56, 0.52, 1.5], [Math.PI / 2, 0, 0])
  for (const [x, y, z, r] of [[-0.6, 1.05, 0.3, 0.3], [0.75, 1.1, 0.25, 0.36], [0.15, 0.85, 0.46, 0.26], [0.9, 1.55, 0, 0.36], [0, 1.4, -0.45, 0.5]]) add(g, 'crag', shell, [x, y, z], r, [x * 3, y, z * 4]); for (const k of [-1, 1]) for (let i = 0; i < 2; i++) tuft(g, bone_, [k * 0.85, 0.85 + i * 0.35, 0], [k, 0.1 + i * 0.3, 0], 0.13, 0.4)
  const half = (c, k, w, h, thick, pts) => { const q = new T.Shape(pts.map(([x, y]) => new T.Vector2(k * x * w, y * h))), o = new T.Mesh(new T.ExtrudeGeometry(q, { depth: thick, bevelThickness: thick * 0.45, bevelSize: 0.13, bevelSegments: 1, curveSegments: 1 }).translate(0, 0, -thick / 2), c); o.castShadow = o.receiveShadow = true; return o }
  g.jaws = [1, -1].map(k => { // two solid halves that close into a ring, teeth cut into the inside
    const j = group(g, k > 0 ? 0.2 : -0.35, 1.5, 0), out = [[-0.2, -0.25], [0.5, -0.3], [1, 0.35], [1.15, 1.05], [0.98, 1.75], [0.5, 2.3], [-0.12, 2.62]], teeth = [[0.12, 2.1], [0.36, 1.72], [0.2, 1.52], [0.42, 1.36], [0.22, 1.12], [0.38, 0.95], [0.16, 0.72], [0.22, 0.5], [-0.2, 0.3]]
    j.add(k > 0 ? half(m, 1, 1.05, 1, 0.5, [...out, ...teeth]) : half(m2, -1, 0.72, 0.86, 0.36, [...out, ...teeth])); if (k > 0) for (const [x, y, r] of [[1.12, 0.6, 0.3], [1.2, 1.2, 0.28], [0.98, 1.8, 0.24], [0.62, 0.5, 0.34]]) for (const z of [-0.22, 0.22]) add(j, 'crag', shell, [x, y, z], [r, r * 1.1, r * 0.8], [x * 3, y * 2, z * 9]); return j })
  for (const a of [0.6, 2, 3.6, 5]) add(g, 'ball', weed, [Math.sin(a) * 0.6, 0.35, Math.cos(a) * 0.55], [0.1, 0.42, 0.06], [0, a, 0]); fuse({ root: g, grow: [] }); return g
}
export function kingShadow() { // the king, lying flat on the ground as a shadow. Feet at 0, head towards +z
  const g = new T.Group(), half = [[0, 0], [0.35, 0], [0.5, 0.12], [0.32, 0.55], [1.15, 0.7], [0.92, 1.6], [0.74, 2.35], [1.55, 2.5], [1.02, 2.9], [1.32, 3.4], [0.45, 3.1], [0.42, 3.5], [0.46, 3.85], [0.6, 4.55], [0.28, 4.1], [0, 4.85]], q = new T.Shape(); half.forEach(([x, y], i) => i ? q.lineTo(x, y) : q.moveTo(x, y)); for (const [x, y] of [...half].reverse().slice(1, -1)) q.lineTo(-x, y)
  const put = (geo, c, y) => { const o = new T.Mesh(geo.rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, side: T.DoubleSide })); o.position.y = y; g.add(o); return o }
  g.skin = put(new T.ShapeGeometry(q), '#0b0616', 0).material; g.eyes = [-1, 1].map(k => { const o = put(new T.CircleGeometry(0.17, 14), '#ffb43a', 0.03); o.position.x = k * 0.22; o.position.z = 3.62; return o.material }); return g
}
export function tinyKing() { // who was casting it. About as big as the knight's belly
  const g = new T.Group(), b = g.body = group(g), robe = mat('#7a3fa8'), fur = mat('#fff3e0'), skin_ = mat('#f2c9a4'), red = mat('#b3283a')
  for (const k of [-1, 1]) add(b, 'ball', '#4a2c5e', [k * 0.14, 0.07, 0.08], [0.12, 0.08, 0.17]); add(b, 'pole', robe, [0, 0.36, 0], [0.34, 0.62, 0.3]); add(b, 'hoop', fur, [0, 0.1, 0], [0.33, 0.3, 0.7], [Math.PI / 2, 0, 0]); add(b, 'box', fur, [0, 0.36, 0.26], [0.08, 0.5, 0.06], [-0.16, 0, 0]); add(b, 'hoop', fur, [0, 0.64, 0], [0.24, 0.22, 1.1], [Math.PI / 2, 0, 0])
  add(b, 'cone', red, [0, 0.36, -0.2], [0.36, 0.72, 0.14], [0.15, 0, 0]); g.arms = [-1, 1].map(k => { const a = group(b, k * 0.25, 0.56, 0.05); add(a, 'pole', robe, [0, -0.13, 0], [0.09, 0.28, 0.09], [Math.PI, 0, 0]); add(a, 'ball', skin_, [0, -0.3, 0], 0.085); return a })
  const h = g.head = group(b, 0, 0.74, 0); add(h, 'ball', skin_, [0, 0.27, 0], [0.37, 0.34, 0.34]); add(h, 'ball', skin_, [0, 0.2, 0.34], [0.07, 0.06, 0.07]); eyes(h, 0.14, 0.29, 0.29, 0.1, '#ffffff'); for (const k of [-1, 1]) { add(h, 'ball', '#f0958a', [k * 0.24, 0.17, 0.25], [0.07, 0.045, 0.05]); add(h, 'ball', skin_, [k * 0.37, 0.26, 0], [0.06, 0.09, 0.07]) } g.mouth = add(h, 'ball', '#6b2f2a', [0, 0.09, 0.31], [0.05, 0.03, 0.03]); g.mouth.userData.keep = 1
  for (let i = 0; i < 5; i++) tuft(h, mat('#5b3420'), [(i - 2) * 0.1, 0.55, 0.12], [(i - 2) * 0.35, 0.5, 0.8], 0.09, 0.2); g.crown = group(h, 0, 0.3, 0); crown(g.crown, 0, 0.42, 9, mat('#e8b84a', 0.3, 0.6), 0.42); add(g.crown, 'tube', gold(), [0, 0.02, 0], [0.42, 0.14, 0.42]); add(g.crown, 'ball', shine('#c04dff', 0.8), [0, 0.06, 0.42], 0.07); fuse({ root: g, grow: [] }); return g
}
// Shadow puppets: anybody, cut out of violet fire. k: how much of it has risen out of the ground. out: how much has burned away
export const umbra = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { t: cosmos.uT, k: { value: 1 }, out_: { value: 0 }, y0: { value: 0 }, tall: { value: 5 } },
  vertexShader: 'varying vec3 w, v; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; p = viewMatrix * p; v = p.xyz; gl_Position = projectionMatrix * p; }',
  fragmentShader: `varying vec3 w, v; uniform float t, k, out_, y0, tall; void main(){ float n = sin(w.x * 3.1 + sin(w.y * 2.3 - t * 7.)) * sin(w.z * 2.9 + w.y * 1.7 - t * 5.) * .5 + .5, h = (w.y - y0) / tall, edge = k * 1.25 - h - n * .2; if (edge < 0. || n * .6 + (1. - h) * .4 < out_ * 1.05) discard;
    float rim = pow(1. - abs(dot(normalize(cross(dFdx(v), dFdy(v))), normalize(v))), 3.), low = smoothstep(.3, 0., h) * n * .6, burn = 1. - smoothstep(0., .12, edge);
    gl_FragColor = vec4(mix(vec3(.014, .004, .04), vec3(.5, .1, 1.), clamp(rim * 1.1 + low * .6, 0., 1.)) + vec3(1., .45, 1.) * burn, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` }), glint = new T.MeshBasicMaterial({ color: '#ffc2ff', toneMapped: false })
export function puppet(p, on) { // dress somebody up as a shadow, or give them their own colours back
  p.root.traverse(o => { if (o.isSprite) { if (on) { o.userData.was = o.visible; o.visible = false } else o.visible = o.userData.was ?? o.visible } else if (o.isMesh) { o.userData.own ??= o.material; o.material = !on ? o.userData.own : o.userData.own.emissiveIntensity > 1.3 ? glint : umbra } })
}
export function form(p, v, at, reach = 1, rim = '#ffffff') { // v: 0 round one, 1 round two, 2 round three; in between is mid-change, spreading from at
  for (const m of p.skins || []) { const { looks: L, u } = m.userData, i = Math.min(Math.floor(v), L.length - 1), f = v - Math.floor(v); u.uA.value.copy(L[i]); u.uB.value.copy(L[Math.min(i + 1, L.length - 1)]); u.uR.value = f ? f * reach : -9; if (f && at) { u.uAt.value.copy(at); u.uRim.value.set(rim) } }
  p.morph?.(v)
}
// How each big boss changes, for rounds two and three. at: where on the body it starts. shed: what breaks off. prop: a moon to swallow. melt: runs into the ground, and grows out of it again. hunt: swallows the light, and circles in the dark. pack: breaks up into little shadows, which hatch from the moon as one. sneeze: eats something it should not have. mount: the Mushroom King takes the reins. climb: up into the clouds, and out of an avalanche. spin: whips the storm into a hurricane, and becomes it. yarn: catches the sun, and rolls about in it. dots: pops it, falls asleep, and comes back as a constellation. snuff: puts out every light in the city, and catches fire. grab: caught in the light, it shrinks, and drinks the golden tree. reveal: when the new name comes up.
export const CHANGE = {
  giant: [{ at: [0, 1.7, 1], rim: '#ffa030', shed: '#8f948c' }, { at: [0, 0, 0], rim: '#fff0a0', melt: 1, reveal: 6.3 }],
  wolf: [{ at: [0, 1.8, 1.2], rim: '#d8ecff', prop: 'moon', hunt: 1, reveal: 6.1 }, { at: [0, 2.5, -0.3], rim: '#ffffff', pack: 1, reveal: 6.2 }],
  stag: [{ at: [0, 3.9, 2.4], rim: '#b4ff5a', sneeze: 1, reveal: 6.25 }, { at: [0, 3.4, -0.2], rim: '#d79bff', mount: 1, reveal: 6.2 }],
  dragon: [{ at: [0, 1.8, 1], rim: '#8fe6ff', climb: 1, reveal: 5.5 }, { at: [0, 1.6, 0], rim: '#ffffff', spin: 1, reveal: 5.7 }],
  lion: [{ at: [0, 2, 1], rim: '#ffd050', yarn: 1, reveal: 5.9 }, { at: [0, 1.7, 0], rim: '#ffc890', dots: 1, reveal: 6.2 }],
  king: [{ at: [0, 3, -0.6], rim: '#e58cff', snuff: 1, reveal: 5.1 }, { at: [0, 2.2, 0.3], rim: '#fff0a0', grab: 1, reveal: 5.9 }],
}
export function grown(p, n, q) { // q: 0 to 1. The new parts of round n sprout one after another
  p.bits[n].forEach(([o, at]) => { const x = Math.max(0, Math.min(1, (q - at * 0.65) / 0.35)), e = x * x * (3 - 2 * x); o.visible = x > 0; o.scale.copy(o.userData.full).multiplyScalar(Math.max(0.001, e + 0.16 * Math.sin(Math.PI * x))) })
}
export function lavaHand() { // stands up out of the ground, palm to +z. fingers: pairs of joints
  const g = new T.Group(), rock = shine('#ff5a14', 0.75), hot = shine('#ffc23a', 0.95), crust = mat('#3b302e'), hand = group(g), slab = (to, x, y, z, r, m = rock) => add(to, 'crag', m, [x, y, z], r, [x * 2.3 + z, y * 1.7, x * 2]); g.hand = hand; g.fingers = []
  add(hand, 'pole', hot, [0, 0.3, 0], [0.36, 2, 0.32]); add(hand, 'ball', hot, [0, 1.6, 0.04], [0.68, 0.66, 0.36]); for (const [x, y, z, r] of [[0, 0.15, 0, 0.5], [0.08, 0.75, -0.02, 0.44], [-0.3, 1.4, -0.12, 0.42], [0.32, 1.42, -0.12, 0.42], [-0.32, 1.85, -0.08, 0.36], [0.3, 1.88, -0.08, 0.36], [0, 1.22, 0.2, 0.28], [-0.42, 1.6, 0.18, 0.24], [0.42, 1.62, 0.18, 0.24]]) slab(hand, x, y, z, [r, r * 0.9, r * 0.8]); for (const [x, y, z, r] of [[-0.2, 0.35, 0.3, 0.26], [0.3, 0.8, 0.2, 0.24], [0, 1.6, -0.42, 0.34], [-0.45, 1.2, -0.3, 0.26], [0.4, 1.9, -0.32, 0.24]]) slab(hand, x, y, z, r, crust)
  for (let i = 0; i < 5; i++) { const thumb = i == 4, a = thumb ? group(hand, 0.62, 1.3, 0.05) : group(hand, (i - 1.5) * 0.37, 2.1 - Math.abs(i - 1.5) * 0.07, 0), l = thumb ? 0.5 : 0.66 - Math.abs(i - 1.4) * 0.08; a.rotation.z = thumb ? -0.95 : (1.5 - i) * 0.13; slab(a, 0, l * 0.45, 0, [0.21, l * 0.62, 0.21]); add(a, 'ball', hot, [0, l, 0], 0.16); slab(a, 0, l * 0.5, -0.14, [0.15, l * 0.35, 0.12], crust); const c = group(a, 0, l, 0); slab(c, 0, l * 0.42, 0, [0.18, l * 0.55, 0.18]); add(c, 'cone', hot, [0, l * 0.98, 0], [0.09, 0.28, 0.09]); g.fingers.push([a, c]) }
  const l = glow('#ff7a22', 4.5, 0.4); l.position.y = 1.6; hand.add(l); return g
}
export const fireball = () => { const g = new T.Group(); add(g, 'crag', shine('#ff8a26', 1), [0, 0, 0], 0.4); for (const [x, y, z] of [[0.2, 0.15, 0.2], [-0.24, 0, 0.12], [0.05, -0.2, -0.2], [0, 0.25, -0.15]]) add(g, 'crag', mat('#3b302e'), [x, y, z], 0.22); g.add(glow('#ff8a26', 2.4, 0.7)); return g }
export const lavaEye = () => { const eye = new T.Group(); add(eye, 'ball', mat('#2f2624'), [0, 0, -0.08], [0.62, 0.47, 0.2]); add(eye, 'ball', shine('#ffd23f', 1.1), [0, 0, 0], [0.5, 0.37, 0.2]); add(eye, 'ball', shine('#ff4a12', 1), [0, 0, 0.12], [0.23, 0.29, 0.12]); add(eye, 'ball', '#1d0f0a', [0, 0, 0.21], [0.085, 0.22, 0.06]); eye.add(glow('#ff8a2a', 2.4, 0.45)); return eye }
export function lavaPool() { // a flat puddle one step wide, and the cracks that open in it
  const g = new T.Group(), top = new T.IcosahedronGeometry(1, 5), q = top.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), a = Math.atan2(x, z), k = 1 + 0.09 * Math.sin(a * 5) + 0.06 * Math.sin(a * 9 + 2); q.setXYZ(i, x * k, y * 0.04 + (y > 0 ? 0.075 * Math.abs(Math.sin(x * 9 + z * 4) * Math.sin(z * 8 - x * 5)) * (1 - x * x - z * z) : 0), z * k) } top.computeVertexNormals()
  g.skin = new T.MeshStandardMaterial({ flatShading: true, roughness: 0.9, emissive: '#ffffff' }); const o = new T.Mesh(top, g.skin); o.receiveShadow = true; g.add(o)
  const v = [], strip = (x, z, a, w, n) => { for (let i = 0; i < n; i++) { const b = a + ((i * 7 + n * 3) % 5 - 2) * 0.24, X = x + Math.sin(b) * 0.17, Z = z + Math.cos(b) * 0.17, u = w * (1 - i / n), t = w * (1 - (i + 1) / n), c = Math.cos(b), s = -Math.sin(b), A = [x - c * u, 0, z - s * u], B = [x + c * u, 0, z + s * u], C = [X - c * t, 0, Z - s * t], D = [X + c * t, 0, Z + s * t]; v.push(...A, ...C, ...B, ...B, ...C, ...D); if (i == 2 && n > 4) strip(X, Z, b + 0.9, w * 0.6, 3); if (i == 3 && n > 4) strip(X, Z, b - 0.9, w * 0.5, 2); x = X; z = Z } }
  for (let i = 0; i < 9; i++) strip(0, 0, i / 9 * 6.283 + (i % 3) * 0.15, 0.035, 5 + i % 2)
  const c = g.cracks = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(v, 3)), new T.MeshBasicMaterial({ color: '#ffe08a', side: T.DoubleSide, toneMapped: false })); c.position.y = 0.11; g.add(c); return g
}
// a poisonous mushroom growing from pos towards dir: purple, with glowing green spots. r: how wide, h: how tall
function toadstool(to, pos, dir, r, h) {
  const g = group(to, ...pos), cap = mat('#7b2fb0', 0.22), spot = shine('#a4ff3e', 0.9); g.quaternion.setFromUnitVectors(UP, DIR.set(...dir).normalize())
  add(g, 'pole', mat('#d8cbe6', 0.1), [0, h * 0.45, 0], [r * 0.32, h, r * 0.32]); add(g, 'cap', cap, [0, h * 0.86, 0], [r, r * 0.9, r]); add(g, 'cone', shine('#8fdc3c', 0.5), [0, h * 0.86, 0], [r * 0.88, r * 0.3, r * 0.88], [Math.PI, 0, 0])
  for (let i = 0; i < 7; i++) { const a = i * 2.4 + 0.3, y = i ? 0.2 + (i * 5 % 7) * 0.09 : 0.93, R = i ? capR(y) : 0, q = r * (i % 2 ? 0.17 : 0.24); add(g, 'ball', spot, [Math.sin(a) * R * r, h * 0.86 + y * r * 0.9, Math.cos(a) * R * r], [q, q, q * 0.5], [-0.6 * Math.cos(a), a, 0]) }
  return g
}
export const poisonShroom = () => { const g = new T.Group(); toadstool(g, [0, 0, 0], [0, 1, 0], 0.62, 0.85); g.traverse(o => { o.castShadow = o.receiveShadow = false }); fuse({ root: g, grow: [] }); const l = glow('#9dff4a', 2.6, 0.35); l.position.y = 0.9; g.add(l); return g }
export function shadowWolf() { // a little one, faces +z. The first four children are its legs: front, front, back, back
  const g = new T.Group(), m = mat('#1c2468', 0.2), lit = shine('#6fc4ff', 0.75), pale = shine('#b8e6ff', 0.6)
  for (const z of [0.3, -0.34]) for (const k of [-1, 1]) { const l = group(g, k * 0.15, 0.68, z); add(l, 'pole', m, [0, -0.3, 0], [0.085, 0.66, 0.095]); add(l, 'ball', lit, [0, -0.62, 0.05], [0.09, 0.07, 0.13]) }
  add(g, 'ball', m, [0, 0.8, 0.22], [0.25, 0.32, 0.36]); add(g, 'ball', m, [0, 0.82, -0.2], [0.2, 0.23, 0.42]); add(g, 'ball', m, [0, 1.02, 0.42], [0.18, 0.25, 0.22]); add(g, 'ball', m, [0, 1.2, 0.6], [0.21, 0.19, 0.23]); bone(g, m, 0, [1.17, 0.7], [1.1, 1.05], 0.12); add(g, 'ball', '#0a1022', [0, 1.13, 1.06], [0.06, 0.05, 0.05])
  for (const k of [-1, 1]) tuft(g, m, [k * 0.12, 1.32, 0.54], [k * 0.25, 1, -0.15], 0.09, 0.4); for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.5; tuft(g, i % 2 ? lit : pale, [Math.sin(a) * 0.2, 1.02 + Math.cos(a) * 0.14, 0.3 - (i % 2) * 0.1], [Math.sin(a), Math.cos(a), -1.1], 0.2, 0.62, 'flame') } for (let i = 0; i < 3; i++) tuft(g, i ? lit : m, [0, 0.86 + i * 0.04, -0.52], [(i - 1) * 0.25, 0.7, -1], 0.2, 0.75 - i * 0.08, 'flame')
  eyes(g, 0.1, 1.24, 0.76, 0.075, '#f4f9ff'); g.traverse(o => { o.castShadow = false }); return fuse({ root: g, grow: [] }).root
}
export function moonEgg() { // a moon in two halves, with a crack down the front
  const g = new T.Group(), shell = shine('#e6eeff', 0.75), spot = shine('#b9c9ee', 0.55); g.half = [-1, 1].map(k => { const h = group(g), o = new T.Mesh(new T.SphereGeometry(1, 18, 20, k * Math.PI / 2, Math.PI), shell); h.add(o); for (const [x, y, r] of [[0.4, 0.45, 0.2], [0.62, -0.25, 0.24], [0.3, -0.55, 0.13]]) add(h, 'ball', spot, [k * x, y, Math.sqrt(1 - x * x - y * y) - 0.03], [r, r, 0.07], [-y * 0.8, k * x * 0.8, 0]); h.k = k; return h })
  const c = g.crack = group(g), Z = [[0, 1], [0.16, 0.62], [-0.12, 0.36], [0.14, 0.06], [-0.13, -0.26], [0.1, -0.55], [0, -0.98]]; Z.slice(1).forEach(([x, y], i) => { const [X, Y] = Z[i], f = (a, b) => Math.sqrt(Math.max(0, 1.03 - a * a - b * b)), o = add(c, 'box', '#1c2468', [(x + X) / 2, (y + Y) / 2, (f(x, y) + f(X, Y)) / 2 + 0.03], [0.07, Math.hypot(x - X, y - Y, f(x, y) - f(X, Y)) + 0.06, 0.05]); o.quaternion.setFromUnitVectors(UP, new T.Vector3(x - X, y - Y, f(x, y) - f(X, Y)).normalize()) })
  g.traverse(o => { o.castShadow = false }); return g
}
export const moonball = () => { const g = new T.Group(); add(g, 'ball', shine('#eef4ff', 1), [0, 0, 0], 1); g.add(glow('#cfe2ff', 5, 0.6)); return g }
// things that circle a boss in its last round
function circling(p, y, r, n, make) { const o = p.orbit = later(p, 1, group(p.body, 0, y, 0)); for (let i = 0; i < n; i++) { const a = i / n * 6.283, g = group(o, Math.sin(a) * r, Math.sin(i * 2.1) * 0.3, Math.cos(a) * r); g.rotation.y = a; make(g, i) } }
const MAKE = {
  gate() { // a castle gate that got up and walked: square body, turrets for shoulders, a door for a shield
    const p = base(), b = p.body, m = mat('#8fa3b5', 0, 0.12), dark = mat('#5d7080', 0, 0.12), iron = mat('#38434f'), wood = mat('#8a5a34'), wood2 = mat('#74492a'), red = mat('#c8483a'), warm = shine('#ffb84a', 0.7)
    for (const k of [-1, 1]) { const l = group(b, k * 0.55, 0.95); add(l, 'box', dark, [0, -0.35, 0], [0.55, 0.75, 0.6]); add(l, 'box', m, [0, -0.78, 0.12], [0.72, 0.34, 0.95]); add(l, 'box', gold(), [0, -0.52, 0.02], [0.66, 0.1, 0.72]); p.legs.push(l) }
    // the wall, with battlements on top
    add(b, 'box', m, [0, 1.85, 0], [2.2, 1.85, 1.3]); add(b, 'box', dark, [0, 1, 0], [2.35, 0.26, 1.45]); add(b, 'box', dark, [0, 2.78, 0], [2.45, 0.24, 1.55])
    for (const x of [-0.98, -0.5, 0.5, 0.98]) add(b, 'box', m, [x, 3.02, 0.6], [0.3, 0.3, 0.32]); for (const x of [-0.98, -0.33, 0.33, 0.98]) add(b, 'box', m, [x, 3.02, -0.6], [0.36, 0.3, 0.32])
    for (const [x, y] of [[-0.88, 2.35], [0.88, 2.1], [-0.9, 1.55], [0.87, 1.4], [-0.8, 1.95]]) add(b, 'box', dark, [x, y, 0.64], [0.3, 0.16, 0.06]); for (const [x, y] of [[-0.5, 2.3], [0.4, 2], [-0.2, 1.5], [0.7, 1.45]]) add(b, 'box', dark, [x, y, -0.64], [0.42, 0.2, 0.06])
    // a lit archway in his belly, behind a portcullis
    add(b, 'box', dark, [0, 1.62, 0.66], [1.16, 1.1, 0.08]); add(b, 'tube', dark, [0, 2.12, 0.66], [0.58, 0.08, 0.58], [Math.PI / 2, 0, 0]); add(b, 'box', warm, [0, 1.6, 0.69], [0.86, 1, 0.08]); add(b, 'tube', warm, [0, 2.1, 0.69], [0.43, 0.08, 0.43], [Math.PI / 2, 0, 0])
    grate(p.port = group(b, 0, 1.04, 0.77), iron)
    // turrets with red roofs
    for (const k of [-1, 1]) {
      add(b, 'tube', m, [k * 1.38, 2.75, 0], [0.42, 1.05, 0.42]); add(b, 'cone', dark, [k * 1.38, 2.05, 0], [0.42, 0.4, 0.42], [Math.PI, 0, 0]); add(b, 'tube', dark, [k * 1.38, 3.3, 0], [0.5, 0.16, 0.5]); add(b, 'cone', red, [k * 1.38, 3.82, 0], [0.56, 0.95, 0.56]); add(b, 'ball', gold(), [k * 1.38, 4.32, 0], 0.09); add(b, 'box', warm, [k * 1.38, 2.88, 0.4], [0.14, 0.32, 0.08])
      const a = group(b, k * 1.42, 2.2, 0.05); add(a, 'pole', dark, [0, -0.42, 0], [0.24, 0.85, 0.24]); add(a, 'box', m, [0, -0.95, 0.26], [0.5, 0.46, 0.85], [0.15, 0, 0]); add(a, 'ball', iron, [0, -1.02, 0.78], 0.24); p[k > 0 ? 'armL' : 'armR'] = a
    }
    // a bucket helm with a grumpy brow and a red plume
    const h = p.head = group(b, 0, 2.95, 0.12); add(h, 'tube', m, [0, 0.4, 0], [0.56, 0.85, 0.56]); add(h, 'dome', m, [0, 0.8, 0], [0.57, 0.3, 0.57]); add(h, 'tube', gold(), [0, 0.82, 0], [0.6, 0.1, 0.6]); add(h, 'box', '#1b222b', [0, 0.47, 0.46], [0.84, 0.34, 0.2]); eyes(h, 0.21, 0.46, 0.57, 0.145, '#ffe2a0')
    for (const k of [-1, 1]) { add(h, 'box', gold(), [k * 0.23, 0.66, 0.62], [0.46, 0.12, 0.12], [0, 0, k * 0.24]); for (let i = 0; i < 2; i++) add(h, 'box', iron, [k * 0.17, 0.2 - i * 0.12, 0.54], [0.2, 0.045, 0.05]) } add(h, 'box', gold(), [0, 0.2, 0.55], [0.09, 0.42, 0.08])
    for (let i = 0; i < 5; i++) tuft(h, red, [0, 1.02 - i * 0.05, 0.22 - i * 0.16], [0, 1, -0.5 - i * 0.35], 0.34, 0.95 - i * 0.06, 'flame')
    // a halberd, and a shield that is a door
    const w = p.pole = group(p.armR, -0.04, -1.02, 0.68); add(w, 'tube', wood2, [0, 0.65, 0.12], [0.075, 3.1, 0.075]); add(w, 'cone', gold(), [0, 2.5, 0.12], [0.13, 0.75, 0.1]); add(w, 'box', m, [0, 1.85, 0.42], [0.07, 0.42, 0.5]); add(w, 'tube', m, [0, 1.85, 0.62], [0.46, 0.06, 0.34], [0, 0, Math.PI / 2]); add(w, 'cone', m, [0, 1.9, -0.18], [0.12, 0.55, 0.06], [-Math.PI / 2, 0, 0]); add(w, 'tube', gold(), [0, 1.52, 0.12], [0.11, 0.12, 0.11])
    const d = p.shield = group(p.armL, 0.12, -1.02, 0.78), door = group(d, 0, 0, 0.26); add(door, 'tube', iron, [0, 0.62, -0.02], [0.68, 0.1, 0.68], [Math.PI / 2, 0, 0]); add(door, 'box', iron, [0, -0.1, -0.02], [1.36, 1.5, 0.1]); add(door, 'tube', wood, [0, 0.62, 0.04], [0.58, 0.12, 0.58], [Math.PI / 2, 0, 0]); for (let i = 0; i < 4; i++) add(door, 'box', i % 2 ? wood : wood2, [(i - 1.5) * 0.29, -0.08, 0.05], [0.28, 1.36, 0.12])
    for (const y of [0.5, -0.45]) { add(door, 'box', iron, [0, y, 0.12], [1.2, 0.13, 0.07]); for (const x of [-0.45, 0, 0.45]) add(door, 'ball', gold(), [x, y, 0.17], 0.06) } add(door, 'hoop', gold(), [0, 0.02, 0.17], [0.17, 0.17, 0.25])
    p.root.traverse(o => { if (o.isMesh && Math.max(...o.scale) < 0.5) o.castShadow = false }); hinge(p, 1.1, o => o.y > 1.02, -0.5, 0, -0.78); return fuse(p)
  },
  crab() { // an old crab of the moon lake: a craggy shell full of barnacles and crystals, and one claw much too big
    const p = base(), b = p.body, m = mat('#cf6a50'), m2 = mat('#f0b48a'), shell = mat('#a34a48'), lump = mat('#8a3c44'), bone_ = mat('#f3e3c8'), weed = mat('#4f8a72'), lit = shine('#8fe3f0', 0.6), pearl = shine('#eaf4ff', 0.8); p.sink = 0.5
    add(b, 'ball', m, [0, 1.15, 0], [1.6, 0.56, 1.15]); add(b, 'ball', m2, [0, 1, 0.24], [1.42, 0.46, 1.08]); for (let i = -2; i < 3; i++) tuft(b, i % 2 ? m : bone_, [i * 0.13, 1.12, 1.2], [i * 0.12, -1, 0.35], 0.1, 0.42 - Math.abs(i) * 0.05)
    // the shell, wide and low, with lumps round the rim and lake weed hanging from it
    const c = group(b, 0, 1.4, -0.12); c.rotation.x = 0.08; add(c, 'cap', shell, [0, 0, 0], [2.1, 1.02, 1.6]); add(c, 'cone', m2, [0, -0.02, 0], [1.9, 0.3, 1.42], [Math.PI, 0, 0]); for (let i = 0; i < 18; i++) { const a = (i + 0.5) / 18 * 6.283; add(c, 'crag', i % 3 ? shell : lump, [Math.sin(a) * 2.02, 0, Math.cos(a) * 1.54], [0.27, 0.2 + (i % 2) * 0.06, 0.25], [i, i * 2, 0]) }
    for (const [a, y, r] of [[0.5, 0.35, 0.3], [-0.6, 0.45, 0.34], [1.3, 0.4, 0.32], [-1.4, 0.32, 0.3], [2.2, 0.4, 0.34], [-2.3, 0.45, 0.32], [3, 0.3, 0.3], [0, 0.62, 0.24], [1.9, 0.72, 0.24], [-1.8, 0.75, 0.22]]) { const R = capR(y); add(c, 'crag', lump, [Math.sin(a) * R * 2.05, y, Math.cos(a) * R * 1.56], [r, r * 0.7, r], [a, a * 2, 0]) }
    for (const [a, y, r] of [[0.25, 0.25, 0.15], [0.95, 0.55, 0.17], [-0.2, 0.42, 0.12], [-1, 0.5, 0.18], [-0.95, 0.25, 0.12], [1.65, 0.3, 0.16], [2.6, 0.6, 0.17], [-2.8, 0.55, 0.16]]) { const R = capR(y), g = group(c, Math.sin(a) * R * 2.08, y * 1.02, Math.cos(a) * R * 1.58); g.rotation.set(Math.cos(a) * 0.7, 0, -Math.sin(a) * 0.7); add(g, 'pole', bone_, [0, 0.08, 0], [r, r * 1.5, r]); add(g, 'tube', lump, [0, 0.08 + r * 0.72, 0], [r * 0.5, 0.04, r * 0.5]) }
    for (const a of [1.05, 1.5, 1.95, 2.5, 3.1, -1.2, -1.65, -2.1, -2.7]) for (const [t, n] of [[-0.06, 0.22], [0.04, 0.34], [0.12, 0.18]]) add(c, 'ball', weed, [Math.sin(a + t) * 2, -0.02 - n * 0.7, Math.cos(a + t) * 1.52], [0.08, n, 0.05], [0, a, 0])
    // crystals on top, holding a pearl like a little moon
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; tuft(c, lit, [Math.sin(a) * 0.36, 0.88, Math.cos(a) * 0.32], [Math.sin(a) * 0.75, 1, Math.cos(a) * 0.75], 0.16, i % 2 ? 0.6 : 0.95) } add(c, 'ball', pearl, [0, 1.28, 0], 0.34); const g = glow('#bfeaff', 2, 0.35); g.position.y = 1.3; c.add(g); for (const [x, z] of [[1.1, 0.3], [-1.15, -0.1], [0.75, -0.75]]) for (let i = 0; i < 3; i++) tuft(c, lit, [x + Math.sin(i * 2) * 0.1, 0.62, z + Math.cos(i * 2) * 0.1], [x * 0.5 + Math.sin(i * 2) * 0.5, 1, z * 0.5 + Math.cos(i * 2) * 0.5], 0.1, 0.52 - i * 0.08)
    // eight bent legs
    for (let i = 0; i < 8; i++) { const k = i % 2 ? 1 : -1, z = (i >> 1) * 0.42 - 0.95, l = group(b, k * 1.15, 1.1, z), s = z * 0.45; chain(l, m, [[0, 0, 0], [k * 0.95, 0.28, s], [k * 1.42, -0.42, s * 1.5], [k * 1.62, -1.1, s * 1.8]], 0.19, 0.11); add(l, 'ball', m2, [k * 0.95, 0.28, s], 0.17); l.side = k; l.tip = bend(l, [k * 0.95, 0.28, s], o => o.x * k > 1); p.legs.push(l) }
    // claws: a small one for snipping, a huge one for thumping
    for (const k of [-1, 1]) {
      const a = group(b, k * 1.2, 1.15, 0.8); add(a, 'ball', m, [0, 0, 0], 0.27); chain(a, m, [[0, 0, 0], [k * 0.62, 0.02, 0.32]], 0.22, 0.22, 'pole'); const w = group(a, k * 0.62, 0, 0.35); w.scale.setScalar(k > 0 ? 1.25 : 0.82); w.rotation.y = -k * 0.45; add(w, 'ball', m, [0, -0.05, 0.42], [0.46, 0.4, 0.6]); add(w, 'crag', shell, [k * 0.08, 0.2, 0.36], [0.4, 0.22, 0.5]); for (let i = 0; i < 3; i++) tuft(w, bone_, [k * (0.3 - i * 0.06), 0.24, 0.1 + i * 0.24], [k * 0.5, 1, 0], 0.08, 0.22)
      chain(w, m, [[k * 0.2, 0, 0.8], [k * 0.36, 0, 1.25], [k * 0.12, -0.02, 1.68]], 0.24, 0.17); chain(w, m2, [[-k * 0.2, -0.05, 0.8], [-k * 0.28, -0.05, 1.12], [-k * 0.1, -0.05, 1.45]], 0.17, 0.12); for (let i = 0; i < 3; i++) add(w, 'cone', bone_, [k * (0.16 + (i == 1 ? 0.02 : -0.02)), 0, 1 + i * 0.17], [0.05, 0.16, 0.05], [0, 0, k * 1.57]); p[k > 0 ? 'armL' : 'armR'] = a; p[k > 0 ? 'lowL' : 'lowR'] = w; const f = bend(w, [-k * 0.2, -0.05, 0.75], o => o.x * k < -0.05 && o.z > 0.8); f.userData.side = k; (p.pinch ??= []).push(f)
    }
    // eyes on stalks, peeping out from under the shell
    const h = p.head = group(b, 0, 1.95, 1.62); for (const k of [-1, 1]) { chain(h, m, [[k * 0.28, -0.75, -0.55], [k * 0.36, -0.42, -0.12], [k * 0.36, 0, 0]], 0.1, 0.09, 'pole'); add(h, 'ball', shell, [k * 0.36, 0.1, -0.06], [0.28, 0.28, 0.22]); add(h, 'ball', shell, [k * 0.36, 0.32, 0.08], [0.27, 0.07, 0.17], [0.2, 0, k * 0.35]) } eyes(h, 0.36, 0.06, 0.07, 0.22, '#fff3c9')
    p.root.traverse(o => { if (o.isMesh && Math.max(...o.scale) < 0.45) o.castShadow = false }); p.wobble = [c]; return fuse(p)
  },
  mushroom(rides) { // an old forest king: one huge drooping cap on a squat stalk, roots for feet, long thin arms. rides: back for revenge on the stag, all poison, with a lance
    const p = base(), b = p.body, m = mat('#f2d9a6', 0.16), m2 = mat('#d3ae74', 0.12), red = rides ? mat('#7b2fb0', 0.22) : mat('#c23f34'), dots = rides ? shine('#a4ff3e', 0.9) : mat('#fff1d6'), spot = mat('#fff1d6'), gill = mat('#f3c98c', 0.3), root = mat('#ad8653', 0.08), wood = mat('#6b4a30'), moss = rides ? shine('#8fdc3c', 0.5) : mat('#7f9a4a'), lit = rides ? shine('#a4ff3e', 0.8) : shine('#ffb648', 0.8)
    // a fat stalk with a ragged frill round its neck, on spreading roots
    add(b, 'ball', m, [0, 1.12, 0], [1, 0.82, 0.92]); add(b, 'pole', m, [0, 1.8, 0], [0.8, 1.3, 0.74]); add(b, 'ball', m2, [0, 0.82, 0], [1.05, 0.5, 0.97])
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; tuft(b, i % 2 ? spot : m2, [Math.sin(a) * 0.6, 1.95, Math.cos(a) * 0.55], [Math.sin(a) * 0.8, -1, Math.cos(a) * 0.8], 0.26, i % 2 ? 0.62 : 0.75) }
    for (const k of [-1, 1]) { const l = group(b, k * 0.5, 0.75); for (const [x, z, n] of [[0.75, 0.75, 1.25], [1, -0.1, 1.2], [0.6, -0.9, 1.15], [0.05, 0.95, 1.1]]) { tuft(l, root, [0, 0, 0], [k * x, -0.72, z], 0.27, n); tuft(l, root, [k * x * 0.62, -0.5, z * 0.62], [k * x, -0.2, z], 0.15, 0.6) } p.legs.push(l) }
    // little mushrooms growing on him
    for (const [x, y, z, r, c] of [[-0.85, 1.35, 0.42, 0.24, red], [-0.98, 1.05, 0.25, 0.16, lit], [0.8, 0.95, 0.62, 0.2, lit], [0.5, 1.45, -0.72, 0.26, red], [-0.4, 1.1, -0.9, 0.2, lit]]) { const g = group(b, x, y, z); g.rotation.set(z * 0.7, 0, -x * 0.7); add(g, 'tube', spot, [0, 0.08, 0], [r * 0.35, 0.3, r * 0.35]); add(g, 'cap', c, [0, 0.2, 0], [r, r * 0.9, r]) }
    // long knobbly arms with twiggy fingers
    for (const k of [-1, 1]) {
      const a = group(b, k * 0.78, 1.78, 0.1); add(a, 'pole', root, [k * 0.45, -0.28, 0.02], [0.15, 1.1, 0.15], [0, 0, k * 1.02]); add(a, 'ball', root, [k * 0.9, -0.56, 0.04], 0.17); add(a, 'pole', root, [k * 0.95, -0.74, 0.4], [0.13, 0.85, 0.13], [1.15, 0, 0]); add(a, 'ball', m, [k * 1, -0.92, 0.78], [0.2, 0.2, 0.22])
      for (let i = -1; i < 2; i++) tuft(a, m, [k + i * 0.1, -0.95, 0.88], [i * 0.35, -0.5, 1], 0.075, 0.36); p[k > 0 ? 'armL' : 'armR'] = a
    }
    // the face peeks out below the cap: big nose, bushy brows, a long white beard
    const h = p.head = group(b, 0, 2.35, 0.05); add(h, 'ball', m, [0, 0.12, 0], [0.74, 0.62, 0.68]); eyes(h, 0.27, 0.2, 0.62, 0.17, rides ? '#e4ff5a' : '#fff3c9'); add(h, 'ball', '#e3a47c', [0, 0, 0.78], [0.17, 0.15, 0.17])
    for (const k of [-1, 1]) { tuft(h, spot, [k * 0.08, 0.42, 0.66], [k, 0.3, -0.05], 0.09, 0.5); tuft(h, spot, [k * 0.06, -0.13, 0.74], [k, -0.45, 0.05], 0.12, 0.55) } for (let i = -2; i < 3; i++) tuft(h, spot, [i * 0.14, -0.25, 0.62 - Math.abs(i) * 0.04], [i * 0.12, -1, 0.18], 0.16, 1 - Math.abs(i) * 0.2)
    // the cap, with glowing gills under it, moss hanging from the rim, and a crown on top
    const c = group(h, 0, 0.62, -0.08); c.rotation.x = -0.14; add(c, 'cap', red, [0, 0, 0], [1.95, 1.5, 1.85]); add(c, 'cone', gill, [0, -0.02, 0], [1.72, 0.5, 1.62], [Math.PI, 0, 0]); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; add(c, 'box', m2, [Math.sin(a) * 1.1, -0.02, Math.cos(a) * 1.04], [0.04, 0.2, 1], [0, a, 0]) }
    for (const [a, y, r] of [[0.35, 0.42, 0.3], [-0.55, 0.62, 0.24], [1.25, 0.5, 0.26], [2.1, 0.34, 0.3], [2.9, 0.62, 0.25], [-1.45, 0.36, 0.3], [-2.3, 0.55, 0.26], [0.75, 0.86, 0.17], [-0.1, 0.24, 0.15], [-1, 0.2, 0.16]]) { const R = capR(y); add(c, 'ball', dots, [Math.sin(a) * R * 1.95, y * 1.5, Math.cos(a) * R * 1.85], [r, r * 0.9, r * 0.35], [-0.6 * Math.cos(a), a, 0]) }
    for (const a of [1.2, 1.55, 1.95, 2.5, 3.1, -1.25, -1.7, -2.05, -2.6]) for (const [t, n] of [[-0.05, 0.26], [0.05, 0.4], [0.14, 0.2]]) add(c, 'ball', moss, [Math.sin(a + t) * 1.8, 0.02 - n * 0.7, Math.cos(a + t) * 1.7], [0.075, n, 0.05], [0, a, 0])
    crown(c, 1.32, 0.62, 8)
    // a crooked staff with a lantern mushroom
    const w = p.pole = group(p.armR, -1, -0.92, 0.8)
    if (rides) { // a long twisted thorn, with a mushroom cap to guard the hand
      const thorn = mat('#4a2f63', 0.1); chain(w, thorn, [[0, -1, 0], [0.02, 0.3, 0], [-0.04, 1.5, 0.02], [0.04, 2.8, -0.02], [0, 4.5, 0]], 0.17, 0.15); add(w, 'cap', red, [0, 0.3, 0], [0.6, 0.5, 0.6]); for (let i = 0; i < 5; i++) { const a = i * 1.257; add(w, 'ball', dots, [Math.sin(a) * 0.48, 0.48, Math.cos(a) * 0.48], [0.1, 0.09, 0.1]) }
      for (let i = 0; i < 11; i++) { const a = i * 1.9; tuft(w, thorn, [Math.sin(a) * 0.1, 1 + i * 0.26, Math.cos(a) * 0.1], [Math.sin(a), 0.6, Math.cos(a)], 0.09 - i * 0.003, 0.36 - i * 0.014) } add(w, 'cone', dots, [0, 4.35, 0], [0.12, 0.7, 0.12]); const g = glow('#9dff4a', 1.3, 0.5); g.position.y = 4.4; w.add(g)
      p.grips = group(b, 0, 0.7, 0); for (const k of [-1, 1]) for (const z of [-0.75, 0, 0.7]) chain(p.grips, root, [[k * 0.5, 0, z * 0.8], [k * 1.22, -0.65, z], [k * 1.05, -1.8, z * 1.15], [k * 0.72, -2.7, z * 1.05]], 0.17, 0.09) // roots round the belly of what he rides
    } else { add(w, 'tube', wood, [0, -0.1, 0], [0.085, 1.7, 0.085], [0, 0, 0.06]); add(w, 'tube', wood, [-0.12, 1.2, 0], [0.075, 1.1, 0.075], [0, 0, 0.13]); add(w, 'cap', lit, [-0.2, 1.72, 0], [0.42, 0.42, 0.42]); add(w, 'cone', gill, [-0.2, 1.7, 0], [0.34, 0.16, 0.34], [Math.PI, 0, 0]); const g = glow('#ffc46a', 1.7, 0.45); g.position.set(-0.2, 1.8, 0); w.add(g); tuft(w, wood, [-0.06, 0.9, 0], [1, 0.8, 0], 0.06, 0.4) }
    p.root.traverse(o => { if (o.isMesh && Math.max(...o.scale) < 0.5) o.castShadow = false }); hinge(p, 1.4, o => o.y > 1.5, 0, 0.9, -0.56, 0.04); p.wobble = [c]; return fuse(p)
  },
  troll() { // a shaggy troll of the snow, hunched over long arms, with a little cave of ice where its belly should be
    const p = base(), b = p.body, fur = mat('#eef4f8', 0.05), fur2 = mat('#bccfdf'), hide = mat('#7f98b0'), hide2 = mat('#627a94'), ice = mat('#a9dcf2', 0.18), lit = shine('#8fdcff', 0.75), wood = mat('#6b5444'), white = mat('#ffffff'); p.sink = 0.55
    const shag = (to, x, y, z, rx, rz, n, l, w = 0.2, skip = 0, flare = 0.45) => { for (let i = 0; i < n; i++) { const a = skip + (i + 0.5) / n * (6.283 - 2 * skip), s = Math.sin(a), c = Math.cos(a); tuft(to, i % 3 ? fur : fur2, [x + s * rx, y, z + c * rz], [s * flare, -1, c * flare], w, l * (0.82 + (i * 7 % 5) * 0.09)) } } // a ring of hanging fur. skip: leaves a gap in front
    // a great hump of a back over a round belly, layer on layer of fur
    add(b, 'ball', fur2, [0, 1.75, -0.05], [0.95, 0.9, 0.76]); add(b, 'ball', fur, [0, 2.5, -0.22], [1.12, 0.78, 0.82])
    shag(b, 0, 1.4, -0.05, 0.8, 0.62, 15, 0.7); shag(b, 0, 1.95, -0.08, 0.92, 0.72, 15, 0.8, 0.22, 0.62); shag(b, 0, 2.45, -0.15, 1.04, 0.8, 17, 0.85, 0.24, 0.45); shag(b, 0, 2.88, -0.22, 0.86, 0.62, 14, 0.85, 0.25, 0.3, 0.8); shag(b, 0, 3.16, -0.25, 0.42, 0.32, 9, 0.75, 0.24, 0, 1.3)
    // the cave
    add(b, 'ball', '#22384f', [0, 1.72, 0.55], [0.46, 0.5, 0.24]); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283, s = Math.sin(a), c = Math.cos(a); tuft(b, i % 2 ? ice : fur, [s * 0.5, 1.72 + c * 0.53, 0.66], [-s * 0.55, -c * 0.55, 0.45], 0.12, 0.34) } for (const [x, y, l, r] of [[0, 1.4, 0.62, 0], [-0.19, 1.42, 0.42, -0.3], [0.2, 1.42, 0.46, 0.35], [-0.08, 1.4, 0.35, 0.15]]) tuft(b, lit, [x, y, 0.74], [r, 1, 0.1], 0.1, l); const g = glow('#8fdcff', 1.9, 0.4); g.position.set(0, 1.72, 0.85); b.add(g)
    for (const k of [-1, 1]) {
      const l = group(b, k * 0.5, 1.05); add(l, 'ball', fur2, [0, -0.25, 0], [0.42, 0.5, 0.42]); shag(l, 0, -0.18, 0, 0.32, 0.32, 9, 0.62, 0.18); add(l, 'pole', hide, [0, -0.7, 0], [0.24, 0.4, 0.26]); add(l, 'ball', hide, [0, -0.92, 0.16], [0.36, 0.17, 0.48]); for (const t of [-1, 0, 1]) { add(l, 'ball', hide, [t * 0.21, -0.94, 0.58 - Math.abs(t) * 0.07], [0.13, 0.12, 0.15]); add(l, 'cone', ice, [t * 0.21, -0.95, 0.74 - Math.abs(t) * 0.07], [0.06, 0.16, 0.06], [1.6, 0, 0]) } p.legs.push(l)
      const a = group(b, k * 1.08, 2.62, 0.08); add(a, 'ball', fur, [0, -0.02, 0], [0.5, 0.5, 0.48]); add(a, 'pole', fur2, [k * 0.08, -0.6, 0], [0.33, 0.95, 0.33]); add(a, 'pole', hide, [k * 0.1, -1.35, 0.08], [0.24, 0.8, 0.26], [-0.12, 0, 0]); shag(a, 0, 0.1, 0, 0.36, 0.36, 10, 0.72, 0.2); shag(a, k * 0.06, -0.45, 0, 0.3, 0.3, 9, 0.66, 0.18); shag(a, k * 0.1, -0.95, 0.04, 0.26, 0.26, 8, 0.6, 0.16)
      add(a, 'ball', hide, [k * 0.1, -1.8, 0.16], [0.32, 0.28, 0.32]); for (let i = -1; i < 2; i++) { add(a, 'ball', hide, [k * 0.1 + i * 0.18, -1.94, 0.42], [0.1, 0.13, 0.14]); add(a, 'cone', ice, [k * 0.1 + i * 0.18, -2.02, 0.54], [0.05, 0.16, 0.05], [2.2, 0, 0]) } p[k > 0 ? 'armL' : 'armR'] = a
    }
    // a heavy face poking out of the shag: huge nose, tusks, horns of ice
    const h = p.head = group(b, 0, 2.78, 0.66); add(h, 'ball', hide, [0, 0.02, 0], [0.46, 0.44, 0.42]); add(h, 'ball', hide, [0, -0.24, 0.16], [0.38, 0.22, 0.34]); add(h, 'ball', hide2, [0, 0, 0.5], [0.17, 0.2, 0.2]); for (const k of [-1, 1]) { add(h, 'ball', hide2, [k * 0.13, -0.06, 0.48], [0.09, 0.09, 0.1]); add(h, 'ball', hide2, [k * 0.2, 0.27, 0.34], [0.23, 0.08, 0.14], [0.1, 0, k * 0.28]) } eyes(h, 0.22, 0.12, 0.36, 0.12, '#c9f6ff'); add(h, 'box', '#33475c', [0, -0.27, 0.48], [0.4, 0.045, 0.06])
    for (const k of [-1, 1]) { tuft(h, white, [k * 0.19, -0.3, 0.46], [k * 0.2, 1, 0.15], 0.06, 0.3); chain(h, ice, [[k * 0.3, 0.3, -0.05], [k * 0.72, 0.42, 0], [k * 0.95, 0.75, 0.1], [k * 0.86, 1.12, 0.22]], 0.16, 0.09); add(h, 'ball', hide, [k * 0.52, 0.02, -0.02], [0.2, 0.12, 0.07], [0, k * 0.4, k * 0.35]); for (let i = 0; i < 3; i++) tuft(h, i % 2 ? fur2 : fur, [k * (0.34 + i * 0.03), 0.2 - i * 0.14, 0.12 - i * 0.05], [k * 0.4, -1, 0.1], 0.14, 0.7) }
    for (let i = 0; i < 7; i++) tuft(h, i % 2 ? fur2 : fur, [(i - 3) * 0.1, 0.4 - Math.abs(i - 3) * 0.03, 0.05], [(i - 3) * 0.28, 0.5, -0.8], 0.17, 0.75); for (let i = -2; i < 3; i++) tuft(h, i % 2 ? fur2 : fur, [i * 0.12, -0.38, 0.32 - Math.abs(i) * 0.04], [i * 0.12, -1, 0.1], 0.13, 0.55 - Math.abs(i) * 0.08)
    // icicles on its back, and a club: a tree trunk with a block of ice frozen onto it
    for (let i = 0; i < 7; i++) tuft(b, ice, [(i - 3) * 0.26, 3.08 - Math.abs(i - 3) * 0.08, -0.62], [(i - 3) * 0.2, 1, -0.75], 0.15, 1 - Math.abs(i - 3) * 0.14)
    const w = p.pole = group(p.armR, -0.1, -1.86, 0.36); add(w, 'pole', wood, [0, 0.5, 0], [0.13, 2, 0.13], [Math.PI, 0, 0]); add(w, 'crag', ice, [0, 1.75, 0], [0.42, 0.66, 0.42]); add(w, 'crag', lit, [0.05, 1.5, 0.12], [0.26, 0.3, 0.3]); for (let i = 0; i < 9; i++) { const a = i * 2.4; tuft(w, ice, [Math.sin(a) * 0.28, 1.35 + i * 0.1, Math.cos(a) * 0.28], [Math.sin(a), 0.35, Math.cos(a)], 0.12, 0.46) } tuft(w, ice, [0, 2.2, 0], [0, 1, 0], 0.2, 0.6)
    p.root.traverse(o => { if (o.isMesh && Math.max(...o.scale) < 0.6) o.castShadow = false }); hinge(p, 1.35, o => o.y > 1.3 || o.z > 0.6, -0.52, 0.09, -0.98, 0.04); return fuse(p)
  },
  twins() { // two winged knights of the sky: the sun, tall and slim, and the moon, small and round
    const p = base(), sun = { cloth: mat('#e39a34', 0.08), deep: mat('#b0512a'), pale: mat('#fff0d2', 0.1), light: shine('#ffd76a', 0.7) }, moon = { cloth: mat('#7488d6', 0.08), deep: mat('#424f9e'), pale: mat('#e6edff', 0.1), light: shine('#dfe9ff', 0.7) }, face = mat('#ffe3c4', 0.08)
    p.pair = [group(p.body, -1.5, 0.45), group(p.body, 1.5, 0.45)]; const [A, B] = p.pair.map(g => { const q = group(g); q.scale.setScalar(0.9); return q })
    // a robe with no feet: it narrows and trails off in ragged tails
    const robe = (g, c, y, r, l, n) => { add(g, 'cone', c.cloth, [0, y - l / 2, 0], [r, l, r * 0.9], [Math.PI, 0, 0]); for (let i = 0; i < n; i++) { const a = i / n * 6.283; tuft(g, i % 2 ? c.deep : c.pale, [Math.sin(a) * r * 0.86, y - 0.02, Math.cos(a) * r * 0.78], [-Math.sin(a) * 0.22, -1, -Math.cos(a) * 0.22 - 0.12], r * 0.36, l * (i % 2 ? 0.95 : 0.72)) } }
    const arm = (g, c, k, x, y, r) => { const a = group(g, k * x, y); add(a, 'ball', gold(), [0, 0.02, 0], [r * 2, r * 1.5, r * 2]); add(a, 'pole', c.deep, [0, -0.32, 0], [r, 0.65, r]); add(a, 'pole', gold(), [0, -0.68, 0.22], [r * 1.15, 0.55, r * 1.15], [1.05, 0, 0]); add(a, 'ball', face, [0, -0.8, 0.5], r * 1.3); return a }
    const wings = (g, c, y, s) => { for (const k of [-1, 1]) { const w = plumes(g, k, c.cloth, c.pale, s); w.position.set(k * 0.22, y, -0.38); p.wings.push(w) } }
    const smile = (h, y, z, w) => { for (const k of [-1, 1]) add(h, 'box', '#6b3b30', [k * w * 0.45, y, z], [w * 1.1, 0.028, 0.03], [0, k * 0.3, k * 0.32]) }
    // the sun: long robe, breastplate, winged helm, a ring of rays, a lance
    add(A, 'pole', sun.cloth, [0, 1.4, 0], [0.62, 1.35, 0.54]); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, x = Math.sin(a), z = Math.cos(a); tuft(A, i % 2 ? sun.deep : sun.pale, [x * 0.54, 0.8, z * 0.47], [x * 0.25, -1, z * 0.25 - 0.3], 0.19, i % 2 ? 0.85 : 0.6); if (i % 2) tuft(A, sun.deep, [x * 0.5, 0.85, z * 0.43], [-x * 0.13, 1, -z * 0.11], 0.12, 1.15) } add(A, 'pole', gold(), [0, 2.42, 0], [0.56, 0.8, 0.36], [Math.PI, 0, 0]); add(A, 'hoop', sun.deep, [0, 2.06, 0], [0.42, 0.34, 0.7], [Math.PI / 2, 0, 0]); add(A, 'ball', sun.light, [0, 2.5, 0.33], [0.15, 0.15, 0.07]); add(A, 'pole', face, [0, 2.88, 0], [0.13, 0.25, 0.13])
    const h1 = group(A, 0, 3.22, 0.03); add(h1, 'ball', face, [0, 0, 0], [0.37, 0.42, 0.37]); add(h1, 'dome', gold(), [0, 0.06, -0.03], [0.43, 0.46, 0.43]); add(h1, 'cone', gold(), [0, 0.18, 0.4], [0.08, 0.34, 0.05], [Math.PI, 0, 0]); eyes(h1, 0.15, -0.03, 0.33, 0.095, '#fffbe8'); smile(h1, -0.21, 0.32, 0.1)
    for (const k of [-1, 1]) for (let i = 0; i < 3; i++) tuft(h1, sun.pale, [k * 0.38, 0.08, -0.02], [k * (0.45 + i * 0.4), 1 - i * 0.25, -0.5], 0.1, 0.62 - i * 0.12, 'flame')
    const halo = group(A, 0, 3.32, -0.38); add(halo, 'hoop', sun.light, [0, 0, 0], [0.66, 0.66, 0.6]); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; add(halo, 'cone', sun.light, [Math.sin(a) * 0.86, Math.cos(a) * 0.86, 0], [0.07, i % 2 ? 0.2 : 0.34, 0.05], [0, 0, -a]) }
    p.armL = arm(A, sun, 1, 0.62, 2.68, 0.13); p.armR = arm(A, sun, -1, 0.62, 2.68, 0.13); wings(A, sun, 2.3, 0.88)
    const w = p.pole = group(p.armR, 0, -0.8, 0.5); add(w, 'tube', sun.deep, [0, 0.35, 0], [0.055, 2.9, 0.055]); add(w, 'cone', gold(), [0, 2.2, 0], [0.13, 0.95, 0.07]); add(w, 'ball', sun.light, [0, 1.72, 0], 0.13); for (const k of [-1, 1]) add(w, 'cone', gold(), [k * 0.2, 1.8, 0], [0.07, 0.4, 0.05], [0, 0, -k * 0.9])
    // the moon: a round belly, a short robe, a crescent on the brow, the full moon for a shield
    robe(B, moon, 1.3, 0.8, 1.25, 12); add(B, 'ball', moon.cloth, [0, 1.5, 0], [0.88, 0.76, 0.8]); add(B, 'ball', moon.pale, [0, 1.45, 0.24], [0.62, 0.58, 0.62]); add(B, 'hoop', gold(), [0, 1.3, 0], [0.89, 0.81, 0.7], [Math.PI / 2, 0, 0]); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; tuft(B, moon.deep, [Math.sin(a) * 0.25, 2.12, Math.cos(a) * 0.22], [Math.sin(a), -0.55, Math.cos(a)], 0.24, 0.62) }
    const h2 = group(B, 0, 2.5, 0.05); add(h2, 'ball', face, [0, 0, 0], [0.5, 0.46, 0.46]); add(h2, 'ball', moon.deep, [0, 0.1, -0.1], [0.55, 0.5, 0.48]); eyes(h2, 0.19, 0.02, 0.4, 0.115, '#fffbe8'); smile(h2, -0.2, 0.41, 0.1); for (const k of [-1, 1]) add(h2, 'ball', '#f3a98c', [k * 0.33, -0.12, 0.33], [0.08, 0.06, 0.05])
    add(h2, 'crescent', moon.light, [0, 0.95, -0.02], [0.52, 0.52, 0.8]); add(h2, 'hoop', gold(), [0, 0.3, 0.02], [0.46, 0.44, 0.6], [Math.PI / 2, 0, 0])
    p.twin = { armL: arm(B, moon, 1, 0.86, 1.88, 0.16), armR: arm(B, moon, -1, 0.86, 1.88, 0.16) }; wings(B, moon, 1.7, 0.8)
    const d = p.shield = group(p.twin.armL, 0, -0.8, 0.5), disc = group(d, 0.05, 0.1, 0.24); add(disc, 'tube', gold(), [0, 0, -0.03], [0.7, 0.08, 0.7], [Math.PI / 2, 0, 0]); add(disc, 'ball', moon.light, [0, 0, 0], [0.62, 0.62, 0.15]); for (const [x, y, r] of [[-0.22, 0.2, 0.14], [0.2, 0.27, 0.09], [0.24, -0.14, 0.16], [-0.14, -0.24, 0.1]]) add(disc, 'ball', '#a9b7e6', [x, y, 0.11], [r, r, 0.05])
    p.root.traverse(o => { if (o.isMesh && Math.max(...o.scale) < 0.5) o.castShadow = false }); elbows(p, 0, -0.6); elbows(p.twin, 0, -0.6); p.hem = [bend(A, [0, 1, 0], o => o.y < 0.9), bend(B, [0, 1.2, 0], o => o.y < 0.95)]; p.heads = [h1, h2]; return fuse(p)
  },
  giant() { // a mountain that stood up: boulders over a core, a mossy beard, one great eye asleep in its belly. Then lava, then gold
    const st = skin(['#949a90'], ['#3b302e'], ['#d9a441', 0.16]), in_ = skin(['#6a6f67'], ['#ff6a1f', 0.95], ['#fff0b8', 0.6]), moss = skin(['#6f8a4e'], ['#ff8a26', 0.8], ['#8fc45a', 0.15])
    const p = base(), b = p.body, lava = shine('#ff7a22', 1), dark = mat('#2f2624'), fire = [shine('#ff5a14', 0.8), shine('#ff9a26', 0.85), shine('#ffc84a', 0.8)], flames = []; p.skins = [st, in_, moss]; p.sink = 0.62
    const slab = (to, m, x, y, z, r) => add(to, 'crag', m, [x, y, z], r, [x * 2.3 + z, y * 1.7, z * 2.9 + x])
    // the core shows between the boulders, and glows later on
    add(b, 'ball', in_, [0, 2.15, -0.05], [0.98, 1, 0.8]); add(b, 'ball', in_, [0, 1.3, 0], [0.8, 0.45, 0.6])
    for (const k of [-1, 1]) {
      slab(b, st, k * 0.6, 2.68, 0.5, [0.62, 0.48, 0.46]); slab(b, st, k * 0.9, 2.1, 0.12, [0.34, 0.55, 0.56]); slab(b, st, k * 0.6, 1.5, 0.35, [0.36, 0.32, 0.4]); slab(b, st, k * 0.62, 2.1, -0.62, [0.58, 0.62, 0.4]); slab(b, st, k * 0.85, 3, -0.25, [0.62, 0.45, 0.62]); slab(b, st, k * 0.45, 1.38, -0.42, [0.45, 0.36, 0.36])
      const l = group(b, k * 0.6, 1.2); add(l, 'ball', in_, [0, -0.35, 0], [0.34, 0.6, 0.36]); slab(l, st, 0, -0.18, 0.08, [0.46, 0.38, 0.5]); slab(l, st, k * 0.03, -0.72, 0.05, [0.42, 0.3, 0.46]); slab(l, st, 0, -1.02, 0.16, [0.52, 0.22, 0.62]); for (const t of [-1, 0, 1]) slab(l, st, t * 0.3, -1.07, 0.66 - Math.abs(t) * 0.08, [0.18, 0.15, 0.2]); p.legs.push(l)
      // arms down to the ground, with fists like boulders
      const a = group(b, k * 1.5, 3.05, 0.1), X = k * 0.42; chain(a, in_, [[0, 0, 0], [X, -0.8, 0], [X, -1.7, 0.15]], 0.27, 0.27, 'pole'); slab(a, st, k * 0.05, 0.02, 0, [0.64, 0.56, 0.62]); slab(a, st, k * 0.32, -0.6, 0, [0.31, 0.28, 0.33]); slab(a, st, X, -1.35, 0.06, [0.46, 0.54, 0.48]); slab(a, st, X, -2.12, 0.18, [0.62, 0.48, 0.6]); for (let i = -1; i < 2; i++) slab(a, st, X + i * 0.36, -2.28, 0.68 - Math.abs(i) * 0.07, [0.22, 0.28, 0.23]); slab(a, st, X - k * 0.58, -2.02, 0.45, [0.19, 0.23, 0.25])
      add(a, 'crag', moss, [0, 0.36, -0.02], [0.52, 0.24, 0.5]); for (let i = 0; i < 6; i++) tuft(a, moss, [k * 0.36 * Math.sin(i), 0.3, 0.42 * Math.cos(i)], [k * Math.sin(i) * 0.5, -1, Math.cos(i) * 0.5], 0.13, 0.55 + (i % 3) * 0.12); p[k > 0 ? 'armL' : 'armR'] = a
    }
    slab(b, st, 0, 2.95, -0.55, [0.95, 0.62, 0.62]); slab(b, st, 0, 2.3, -0.75, [0.5, 0.5, 0.36])
    // a ring of stones round the sleeping eye
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + 0.35; slab(b, st, Math.sin(a) * 0.68, 1.85 + Math.cos(a) * 0.55, 0.7 - Math.abs(Math.sin(a)) * 0.1, [0.21, 0.19, 0.2]) } add(b, 'ball', st, [0, 1.85, 0.62], [0.52, 0.38, 0.3]); for (let i = -3; i < 4; i++) add(b, 'box', dark, [i * 0.115, 1.76 + i * i * 0.011, 0.92 - i * i * 0.017], [0.13, 0.05, 0.05], [0, i * 0.17, i * 0.16])
    // moss on its back and round its waist, and one small sapling
    add(b, 'crag', moss, [0, 3.38, -0.55], [0.85, 0.24, 0.52]); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; tuft(b, moss, [Math.sin(a) * 0.86, 1.36, Math.cos(a) * 0.66], [Math.sin(a) * 0.35, -1, Math.cos(a) * 0.35], 0.2, 0.55 + (i * 5 % 4) * 0.1) }
    const small = group(b, 0.35, 3.5, -0.6); add(small, 'pole', '#7a5a34', [0, 0.25, 0], [0.06, 0.6, 0.06], [0, 0, -0.15]); for (const [x, y, z, r] of [[0.05, 0.75, 0, 0.3], [-0.18, 0.6, 0.08, 0.2], [0.28, 0.6, -0.05, 0.2]]) add(small, 'crag', '#8fb04e', [x, y, z], r)
    // a small head sunk between the shoulders: heavy brow, big nose, a long beard of moss
    const h = p.head = group(b, 0, 3.05, 0.78); slab(h, st, 0, 0.08, -0.05, [0.5, 0.48, 0.46]); add(h, 'ball', in_, [0, 0.02, 0.18], [0.36, 0.26, 0.24]); add(h, 'crag', st, [0, 0.3, 0.3], [0.5, 0.15, 0.26], [0.2, 0, 0]); add(h, 'crag', st, [0, -0.02, 0.5], [0.13, 0.17, 0.15]); eyes(h, 0.21, 0.09, 0.4, 0.125, '#ffe9a8')
    add(h, 'crag', moss, [0, 0.5, -0.1], [0.44, 0.17, 0.42]); for (let i = -3; i < 4; i++) tuft(h, moss, [i * 0.12, -0.14, 0.42 - Math.abs(i) * 0.06], [i * 0.13, -1, 0.22], 0.14, 0.78 - Math.abs(i) * 0.13); for (const k of [-1, 1]) tuft(h, moss, [k * 0.05, -0.14, 0.52], [k, -0.55, 0], 0.09, 0.42)
    // round two: volcanoes on the shoulders, a beard of fire, and the eye wakes up
    const blaze = (to, x = 0, y = 0, z = 0) => { const g = group(later(p, 0, group(to, x, y, z))); flames.push(g); return g }
    for (const k of [-1, 1]) {
      const to = p[k > 0 ? 'armL' : 'armR'], a = blaze(to); for (const [x, y, z, s, r] of [[0.05, 0.75, 0, 1.05, 0.12], [0.42, 0.5, 0.15, 0.75, 0.7], [0.1, 0.55, -0.42, 0.7, 0.15]]) { const at = [k * x, y, z], up = [k * Math.sin(r), Math.cos(r), z * 0.9]; tuft(a, dark, [at[0], y - 0.4 * s, z], up, 0.42 * s, 1.25 * s); add(a, 'cone', lava, [at[0] + up[0] * 0.5 * s, y + 0.52 * s, z * 1.45], [0.2 * s, 0.6 * s, 0.2 * s], [z * 0.9, 0, -k * r]) }
      const fist = blaze(to, k * 0.42, -2.1, 0); for (let i = 0; i < 5; i++) slab(fist, lava, Math.sin(i * 1.3) * 0.48, -0.02 + Math.cos(i * 2.1) * 0.28, 0.18 + Math.cos(i * 1.3) * 0.48, 0.2); fist.add(glow('#ff7a22', 2.6, 0.4))
      const f = blaze(to, k * 0.12, 1, 0); for (let i = 0; i < 4; i++) tuft(f, fire[i % 3], [0, 0, 0], [k * (i - 1) * 0.3, 1, (i % 2) * 0.5 - 0.25], 0.45, 1.1 - i * 0.12, 'flame'); const w = blaze(to, k * 0.42, -2, 0.1); for (let i = 0; i < 5; i++) tuft(w, fire[i % 3], [Math.sin(i * 1.26) * 0.4, 0, Math.cos(i * 1.26) * 0.4], [Math.sin(i * 1.26) * 0.5, 1, Math.cos(i * 1.26) * 0.5], 0.36, 0.85, 'flame')
    }
    p.belly = later(p, 0, lavaEye()); p.belly.position.set(0, 1.85, 0.88); b.add(p.belly)
    const beard = blaze(h, 0, -0.1, 0.4); for (let i = -2; i < 3; i++) tuft(beard, fire[(i + 2) % 3], [i * 0.15, 0, 0], [i * 0.3, -1, 0.35], 0.3, 0.85 - Math.abs(i) * 0.14, 'flame'); const crest = blaze(b, 0, 3.3, -0.6); for (let i = 0; i < 7; i++) tuft(crest, fire[i % 3], [(i - 3) * 0.24, 0, 0], [(i - 3) * 0.22, 1, -0.5], 0.5, 1.7 - Math.abs(i - 3) * 0.25, 'flame')
    // round three: the sapling is a great golden tree, with roots down its back and golden stones circling
    const tr = later(p, 1, group(b, 0, 3.35, -0.6)), bark = mat('#7a5a34'), leaf = [shine('#f0b23c', 0.35), shine('#ffd670', 0.4), shine('#e0932c', 0.3)]; chain(tr, bark, [[0, -0.2, 0], [0.08, 0.6, -0.05], [-0.05, 1.3, 0], [0, 1.9, 0]], 0.3, 0.16, 'pole')
    for (const [x, y, z] of [[1.3, 1.7, 0.1], [-1.3, 1.75, 0], [0.6, 2.4, -0.4], [-0.6, 2.45, 0.35], [0.1, 1.9, 0.9], [0, 2.8, 0]]) { chain(tr, bark, [[0, 0.9, 0], [x * 0.5, y * 0.65 + 0.15, z * 0.5], [x, y, z]], 0.14, 0.06); for (let i = 0; i < 4; i++) add(tr, 'crag', leaf[(i + (x > 0 ? 1 : 0)) % 3], [x + Math.sin(i * 1.7) * 0.36, y + 0.15 + (i % 2) * 0.25, z + Math.cos(i * 1.7) * 0.36], [0.46, 0.36, 0.46], [i, i * 2, 0]) }
    for (const [x, y, z] of [[0.9, -0.7, -0.15], [-0.9, -0.7, -0.15], [0.45, -1.3, -0.35], [-0.45, -1.3, -0.35], [0.6, -0.15, 0.55], [-0.6, -0.15, 0.55]]) chain(tr, bark, [[0, 0, 0], [x * 0.6, 0.12, z * 0.8 - 0.08], [x, y, z]], 0.15, 0.08)
    circling(p, 1.9, 2.9, 7, (g, i) => slab(g, i % 2 ? shine('#ffd36b', 0.6) : st, 0, 0, 0, 0.26 + (i % 3) * 0.08))
    for (const g of flames) g.traverse(o => { o.castShadow = false }); p.root.traverse(o => { if (o.isMesh && Math.max(...o.scale) < 0.4) o.castShadow = false })
    p.tree = tr; p.flames = flames; p.morph = v => { small.visible = v < 2; small.scale.setScalar(Math.max(0.001, Math.min(1, 2 - v))); flames.forEach(g => { g.visible = v > 0 && v < 2; g.scale.setScalar(Math.max(0.001, Math.min(1, 2 - v))) }) }
    hinge(p, 1.5, o => o.y > 1.6 || (o.z > 0.5 && o.y > 1.2), -0.5, 0.42, -0.9, 0.03)
    return fuse(p)
  },
  wolf() { // a lean moon wolf, then one that swallowed the moon, then the full moon itself
    const m = skin(['#7288bd'], ['#2c3a8c', 0.15], ['#7d9cf2', 0.2]), back = skin(['#46568c'], ['#1a2260', 0.1], ['#4467d6', 0.2]), pale = skin(['#d3e0f8'], ['#6fc4ff', 0.6], ['#f4f8ff', 0.4]), p = base(), b = p.body, moonlit = shine('#dfeaff', 0.9), fire = [shine('#3f7dff', 0.7), shine('#6fc4ff', 0.75), shine('#b8e6ff', 0.6)]
    p.skins = [m, back, pale]; p.quad = true; p.sink = 1
    // deep chest, thin waist
    add(b, 'ball', m, [0, 2.15, 0.5], [0.66, 0.92, 0.98]); add(b, 'ball', m, [0, 2.3, -0.45], [0.47, 0.52, 0.95]); add(b, 'ball', m, [0, 2.2, -1.15], [0.54, 0.62, 0.62]); add(b, 'ball', back, [0, 2.58, -0.3], [0.45, 0.42, 1.35]); add(b, 'ball', pale, [0, 1.92, 0.88], [0.48, 0.72, 0.72]); add(b, 'ball', m, [0, 2.8, 1.12], [0.44, 0.62, 0.62], [0.5, 0, 0])
    const paw = (g, y, z) => { add(g, 'ball', pale, [0, y, z + 0.12], [0.23, 0.16, 0.33]); for (const k of [-1, 1]) add(g, 'ball', pale, [k * 0.1, y - 0.03, z + 0.4], [0.1, 0.1, 0.13]) }
    for (const k of [-1, 1]) limb(p, k * 0.46, 2, 0.75, 1, m, 0.24, [[0, 0], [-0.75, -0.2], [-1.82, 0.02]], paw)
    for (const k of [-1, 1]) limb(p, k * 0.42, 2.05, -1.2, -1, m, 0.3, [[0, 0], [-0.72, 0.32], [-1.2, -0.32], [-1.87, -0.12]], paw)
    // a thick ruff of fur, and hackles down the back
    for (const [n, y, z, r, l, w, fur, tilt] of [[13, 2.72, 1.25, 0.42, 0.75, 0.2, pale, 0.75], [12, 2.5, 0.85, 0.58, 0.95, 0.24, m, 0.9], [9, 2.45, 0.35, 0.55, 0.9, 0.24, back, 1.3]]) for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * (fur == back ? 3 : 5), x = Math.sin(a), c = Math.cos(a); tuft(b, fur, [x * r, y + c * r, z], [x, c, -tilt], w, l * (i % 2 ? 1 : 0.8)) }
    for (let i = 0; i < 5; i++) tuft(b, back, [0, 2.85 - i * 0.05, -0.2 - i * 0.3], [0, 1, -1.6], 0.17, 0.6)
    // a long narrow head with tall ears
    const h = p.head = group(b, 0, 3.2, 1.6); add(h, 'ball', m, [0, 0, 0], [0.45, 0.42, 0.52]); add(h, 'ball', back, [0, 0.17, -0.08], [0.38, 0.32, 0.5]); bone(h, m, 0, [-0.02, 0.2], [-0.12, 1.12], 0.27); add(h, 'ball', back, [0, 0.03, 1.13], [0.14, 0.11, 0.12]); add(h, 'ball', '#1d2530', [0, 0.03, 1.2], [0.12, 0.09, 0.08])
    p.jaw = group(h, 0, -0.16, 0.2); bone(p.jaw, pale, 0, [0, 0], [-0.08, 0.82], 0.19); eyes(h, 0.25, 0.13, 0.4, 0.125, '#e8f4ff')
    for (const k of [-1, 1]) { tuft(h, m, [k * 0.26, 0.25, -0.08], [k * 0.28, 1, -0.15], 0.17, 0.85); tuft(h, pale, [k * 0.26, 0.27, 0.02], [k * 0.28, 1, -0.12], 0.09, 0.6); for (let i = 0; i < 3; i++) tuft(h, i ? pale : m, [k * 0.32, 0.02 - i * 0.14, -0.02], [k, -0.2 - i * 0.35, -0.75], 0.15, 0.62) }
    add(h, 'crescent', moonlit, [0, 0.4, 0.33], [0.12, 0.12, 0.3], [-0.75, 0, 0]); h.rotation.x = 0.38
    // a great bushy tail
    p.tail = group(b, 0, 2.35, -1.6); const T0 = [[0, 0, 0.2], [0.02, -0.35, 0.3], [0.12, -0.75, 0.38], [0.32, -1.12, 0.4], [0.62, -1.42, 0.33], [0.92, -1.6, 0.2]]; T0.forEach(([y, z, r], i) => { add(p.tail, 'ball', i > 3 ? pale : i % 2 ? back : m, [0, y, z], [r, r, r * 1.15]); if (i > 1) for (let j = 0; j < 5; j++) { const a = j * 1.257 + i; tuft(p.tail, i > 3 ? pale : j % 2 ? m : back, [Math.sin(a) * r * 0.6, y + Math.cos(a) * r * 0.6, z], [Math.sin(a) * 0.7, Math.cos(a) * 0.7 + 0.5, -0.9], 0.15, 0.6) } })
    // round two: the moon glows in its chest, a crescent rises on its back, and mane, tail and paws burn with moonfire
    const lit = g => { g.traverse(o => { o.castShadow = false }); return g }, blaze = (to, x, y, z) => later(p, 0, group(to, x, y, z))
    const heart = blaze(b, 0, 1.95, 1.5); add(heart, 'ball', moonlit, [0, 0, 0], [0.34, 0.34, 0.2]); heart.add(glow('#9fd0ff', 2.4, 0.5)); const horns = blaze(b, 0, 4.1, -0.7); add(horns, 'crescent', moonlit, [0, 0, 0], [1.35, 1.35, 1.6]); const g2 = glow('#9fd0ff', 5, 0.35); horns.add(g2)
    const mane = blaze(b, 0, 2.7, 0.75); for (let i = 0; i < 11; i++) { const a = (i - 5) * 0.42; tuft(mane, fire[i % 3], [Math.sin(a) * 0.6, Math.cos(a) * 0.55, 0], [Math.sin(a), Math.cos(a), -0.7], 0.5, i % 2 ? 1.25 : 1.7, 'flame') }
    const brush = blaze(p.tail, 0, 0.3, -1); for (let i = 0; i < 7; i++) { const a = i * 0.9; tuft(brush, fire[i % 3], [Math.sin(a) * 0.22, i * 0.09, -i * 0.09], [Math.sin(a) * 0.6, 1, -0.7], 0.5, 1.5 - i * 0.08, 'flame') }
    for (const l of p.legs) { const g = later(p, 0, group(l.low, 0, l.fold > 0 ? -0.95 : -1.05, l.fold > 0 ? 0.1 : -0.5)); for (const k of [-1, 0, 1]) tuft(g, fire[k + 1], [k * 0.14, 0, -0.05], [k * 0.7, 0.8, -0.9], 0.3, 0.75, 'flame'); lit(g) } for (const g of [heart, horns, mane, brush]) lit(g)
    // round three: the crescent fills to a full moon, wings of moonlight open, little moons circle
    const full = lit(later(p, 1, group(b, 0, 4.1, -0.75))); full.scale.setScalar(0.85); add(full, 'ball', shine('#e6eeff', 0.75), [0, 0, 0], 1.4); for (const [x, y, r] of [[-0.5, 0.4, 0.3], [0.45, 0.65, 0.2], [0.55, -0.2, 0.34], [-0.25, -0.5, 0.22]]) add(full, 'ball', shine('#b9c9ee', 0.55), [x, y, Math.sqrt(1.96 - x * x - y * y) - 0.05], [r, r, 0.09], [-y * 0.7, x * 0.7, 0]); full.add(glow('#cfe2ff', 6.5, 0.45))
    for (const k of [-1, 1]) { const w = lit(later(p, 1, plumes(b, k, shine('#5f8cff', 0.5), shine('#dbe7ff', 0.5), 1.2))); w.position.set(k * 0.4, 2.6, -0.1); p.wings.push(w) }
    circling(p, 1.1, 2.9, 5, (g, i) => add(g, 'ball', shine('#eaf2ff', 0.9), [0, 0, 0], 0.13 + 0.035 * i)); p.root.traverse(o => { if (o.isMesh && Math.max(...o.scale) < 0.6) o.castShadow = false })
    p.full = full; p.morph = v => { horns.visible = v > 0 && v < 2 }
    p.hips = bend(b, [0, 2.3, -0.65], o => o.z < -0.75); const nk = bend(b, [0, 2.5, 0.7], o => o.z > 0.85 && o.y > 2.4); p.neck = [nk, bend(nk, [0, 0.55, 0.7], (o, w) => w == h)]; p.whip = whip(p.tail, [[0, 0.02, -0.35], [0, 0.12, -0.75], [0, 0.32, -1.12], [0, 0.62, -1.42]])
    return fuse(p)
  },
  stag() { // a stag, then a poisoned one with mushrooms all over it, then the Mushroom King's mount
    const m = skin(['#a8643a'], ['#4d3a63', 0.12], ['#3a1c55', 0.16]), m2 = skin(['#ecd3a8'], ['#6da83c', 0.3], ['#a2e83c', 0.5]), back = skin(['#6f3f26'], ['#2f2342', 0.08], ['#241036', 0.08]), hoof = skin(['#4a3322'], ['#8fe63a', 0.7], ['#c0ff4a', 0.9])
    const p = base(), b = p.body, horn = mat('#d8b878', 0.1), pale = mat('#b9a6cf', 0.12)
    p.skins = [m, m2, back, hoof]; p.quad = true; p.sink = 1.25
    // a high chest, a slim barrel, long thin legs
    add(b, 'ball', m, [0, 2.7, 0.55], [0.6, 0.88, 0.85]); add(b, 'ball', m, [0, 2.7, -0.35], [0.54, 0.6, 1.05]); add(b, 'ball', m, [0, 2.75, -1.15], [0.55, 0.62, 0.62]); add(b, 'ball', m2, [0, 2.42, -0.15], [0.42, 0.42, 1]); add(b, 'ball', back, [0, 3.06, -0.3], [0.36, 0.34, 1.4]); add(b, 'ball', m2, [0, 2.75, -1.42], [0.42, 0.45, 0.42])
    for (const k of [-1, 1]) for (let i = 0; i < 7; i++) add(b, 'ball', m2, [k * (0.47 - (i % 2) * 0.05), 2.82 + (i % 2) * 0.24, -1.35 + i * 0.22], [0.08, 0.09, 0.09]) // dapples
    const cloven = (g, y, z) => { for (const k of [-1, 1]) add(g, 'pole', hoof, [k * 0.085, y, z + 0.06], [0.1, 0.28, 0.17], [-0.15, k * 0.15, 0]); add(g, 'ball', m2, [0, y + 0.22, z], [0.15, 0.13, 0.16]) }
    for (const k of [-1, 1]) limb(p, k * 0.4, 2.45, 0.75, 1, m, 0.21, [[0, 0], [-1, -0.16], [-2.3, 0.04]], cloven)
    for (const k of [-1, 1]) limb(p, k * 0.38, 2.5, -1.2, -1, m, 0.28, [[0, 0], [-0.85, 0.3], [-1.45, -0.32], [-2.35, -0.14]], cloven)
    // a tall neck with a shaggy beard of fur down to the chest
    bone(b, m, 0, [2.75, 0.75], [4.2, 1.5], 0.5); add(b, 'ball', m, [0, 4.1, 1.42], [0.34, 0.36, 0.36]); add(b, 'ball', back, [0, 3.3, 0.72], [0.36, 0.6, 0.34], [0.5, 0, 0])
    for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const t = j / 4, a = (i - 2) * 0.62 + (j % 2) * 0.2, r = 0.3 + (1 - t) * 0.18; tuft(b, (i + j) % 3 ? m2 : back, [Math.sin(a) * r, 2.95 + t * 0.95, 0.88 + t * 0.52 + Math.cos(a) * r * 0.7], [Math.sin(a) * 0.55, -1, 0.35], 0.19, 0.95 - t * 0.25) }
    // a narrow gentle head
    const h = p.head = group(b, 0, 4.3, 1.62); add(h, 'ball', m, [0, 0, 0], [0.36, 0.36, 0.46]); bone(h, m, 0, [0, 0.15], [-0.12, 0.98], 0.27); add(h, 'ball', m2, [0, -0.13, 0.86], [0.25, 0.2, 0.27]); add(h, 'ball', '#1d2530', [0, -0.03, 1.08], [0.13, 0.09, 0.08]); add(h, 'ball', back, [0, 0.13, 0.12], [0.13, 0.25, 0.4]); eyes(h, 0.27, 0.1, 0.32, 0.14, '#ffe9a8'); h.rotation.x = 0.36
    p.ears = [-1, 1].map(k => { const g = group(h, k * 0.28, 0.13, -0.08); add(g, 'ball', m, [k * 0.3, 0.01, -0.04], [0.36, 0.1, 0.17], [0, k * 0.35, k * 0.25]); add(g, 'ball', m2, [k * 0.32, 0.02, 0.02], [0.24, 0.06, 0.11], [0, k * 0.35, k * 0.25]); return g })
    p.jaw = group(h, 0, -0.16, 0.36); add(p.jaw, 'ball', m2, [0, -0.09, 0.36], [0.18, 0.09, 0.4]); add(p.jaw, 'ball', '#a8455a', [0, -0.03, 0.38], [0.11, 0.05, 0.3])
    p.tail = group(b, 0, 3, -1.72); tuft(p.tail, m2, [0, -0.1, 0], [0, 0.5, -1], 0.2, 0.6); tuft(p.tail, m, [0, 0.02, 0.02], [0, 0.8, -1], 0.17, 0.5)
    // antlers: a curved beam with tines, [from, to] in x, y. tip(group, x, y, i) dresses the end of each tine
    const BEAM = [[0.1, 0], [0.5, 0.45], [1, 0.95], [1.3, 1.6], [1.2, 2.3]], TINES = [[[0.3, 0.22], [0.15, 0.95]], [[0.62, 0.55], [0.5, 1.35]], [[1, 0.95], [1.75, 1.25]], [[1.14, 1.25], [0.8, 1.95]], [[1.3, 1.6], [2, 2.15]], [[1.27, 1.9], [1.2, 2.45]]]
    const rack = (to, k, s, hm, tip) => { const a = group(to, k * 0.12, 0.28, -0.05); a.rotation.set(-0.6, 0, -k * 0.32)
      const stick = ([x, y], [X, Y], r) => add(a, 'pole', hm, [k * s * (x + X) / 2, s * (y + Y) / 2, 0], [r * s, Math.hypot(X - x, Y - y) * s * 1.08, r * s], [0, 0, -k * Math.atan2(X - x, Y - y)])
      BEAM.slice(1).forEach((q, i) => stick(BEAM[i], q, 0.13 - i * 0.018)); TINES.forEach(([q, e], i) => { stick(q, e, 0.08); const d = Math.hypot(e[0] - q[0], e[1] - q[1]); add(a, 'cone', hm, [k * s * (e[0] + (e[0] - q[0]) / d * 0.13), s * (e[1] + (e[1] - q[1]) / d * 0.13), 0], [0.06 * s, 0.36 * s, 0.06 * s], [0, 0, -k * Math.atan2(e[0] - q[0], e[1] - q[1])]); tip?.(a, k * e[0] * s, e[1] * s, i) }); return a }
    const small = [-1, 1].map(k => rack(h, k, 0.85, horn))
    // its cheeks, for holding in a sneeze, and the green swirls its eyes turn into
    p.cheeks = group(h, 0, -0.08, 0.5); for (const k of [-1, 1]) add(p.cheeks, 'ball', m, [k * 0.3, 0, 0], [0.27, 0.27, 0.3]); p.cheeks.visible = false
    p.swirls = [-1, 1].map(k => { const g = group(h, k * 0.27, 0.1, 0.43); add(g, 'ball', shine('#d8ff9a', 0.8), [0, 0, 0], [0.21, 0.21, 0.06]); for (let i = 0; i < 13; i++) { const a = i * 0.75, r = 0.02 + i * 0.0125; add(g, 'box', mat('#2f5a1c'), [Math.cos(a) * r, Math.sin(a) * r, 0.065], [0.035, 0.05 + i * 0.006, 0.02], [0, 0, a]) } g.visible = false; return g })
    // round two: poisonous mushrooms, in the order they pop out, tail to nose. The last to come is the pair of antlers
    const made = [], pops = p.pops = [[p.tail, [0, 0.25, -0.2], [0, 0.8, -0.7], 0.3, 0.4], [b, [0.24, 3.1, -1.42], [0.4, 1, -0.5], 0.42, 0.5], [b, [-0.3, 3.05, -1.1], [-0.6, 1, -0.1], 0.5, 0.6], [b, [0.5, 2.75, -1], [1, 0.45, -0.2], 0.3, 0.35], [b, [0.06, 3.25, -0.7], [0.1, 1, -0.15], 0.62, 0.75], [b, [-0.48, 2.9, -0.45], [-1, 0.6, 0], 0.36, 0.4], [b, [0.36, 3.15, -0.2], [0.6, 1, 0.1], 0.46, 0.5], [b, [-0.16, 3.25, 0.2], [-0.3, 1, 0.1], 0.56, 0.7], [b, [0.42, 3.55, 0.9], [1, 0.7, -0.2], 0.33, 0.35], [b, [-0.36, 3.75, 1], [-1, 0.6, -0.2], 0.38, 0.4], [h, [0, 0.2, 0.62], [0, 1, 0.15], 0.17, 0.2]].map(([to, ...q]) => { const g = group(later(p, 0, group(to, ...q[0]))); toadstool(g, [0, 0, 0], ...q.slice(1)); return g })
    const top = group(later(p, 0, group(h))); for (const k of [-1, 1]) rack(top, k, 0.92, pale, (a, x, y, i) => { const r = i > 3 ? 0.5 : 0.3; toadstool(a, [x, y - 0.1, 0], [k * 0.2, 1, 0], r, r * 0.8) }); pops.push(top)
    const bud = p.bud = group(later(p, 0, group(h, 0, 0.25, -0.15))); toadstool(bud, [0, 0, 0], [0, 1, -0.25], 0.46, 0.7); pops.push(bud); p.wake = group(bud, 0, 0.62, 0.22); eyes(p.wake, 0.17, 0, 0.12, 0.13, '#e4ff5a'); p.wake.visible = false // somebody is in there
    p.antlers = small
    for (const g of [p.cheeks, ...p.swirls, p.wake, ...pops]) { g.traverse(o => { o.castShadow = false }); made.push(...fuse({ root: g, grow: [] }).made) }
    // round three: the Mushroom King in the saddle, and vines from his hand to the antlers
    const seat = p.seat = group(b, 0, 4, -0.35), k = p.rider = MAKE.mushroom(true); p.throne = toadstool(seat, [0, -1, 0], [0, 1, 0], 0.98, 0.65); seat.add(k.root); seat.visible = false; p.racks = [...top.children]
    p.reins = Array.from({ length: 4 }, () => { const o = add(b, 'tube', mat('#7da33c', 0.25), [0, 0, 0], 0.05); o.userData.keep = 1; o.castShadow = o.visible = false; return o })
    p.root.traverse(o => { if (o.isMesh && Math.max(...o.scale) < 0.6) o.castShadow = false })
    p.morph = v => { // the old antlers give way to the mushrooms, and those in the middle of its back to a rider
      small.forEach(a => { a.visible = v < 1; a.scale.setScalar(Math.max(0.001, 1 - v)) }); pops.forEach((g, i) => { g.visible = v > 0 && !(v > 1 && (g == bud || [4, 6, 7].includes(i))); g.scale.setScalar(1) }); seat.visible = v > 1; p.wake.visible = false; p.swirls.forEach(g => { g.visible = v > 1 }); if (v <= 1) p.reins.forEach(o => { o.visible = false })
    }
    p.legs.forEach((l, i) => { const [y, z] = i < 2 ? [-1.3, 0.2] : [-0.9, 0.18]; let g = l.low; if (i > 1) g = l.hock = bend(g, [0, -0.6, -0.62], o => o.y < -0.7); l.foot = bend(g, [0, y + 0.24, z], o => o.y < y + 0.12) }) // hocks and ankles
    p.hips = bend(b, [0, 2.7, -0.65], o => o.z < -0.75); const nk = bend(b, [0, 2.75, 0.7], (o, w) => o.z > 0.85 || (o.y > 3.2 && o.z > 0.5)); p.neck = [nk, bend(nk, [0, 1.35, 0.75], (o, w) => w == h)]
    fuse(p); p.made.push(...made, ...k.made); return p
  },
  dragon() { // a long-necked dragon shaggy with frost, then one with lightning in its horns, then a blizzard in the shape of a dragon
    const m = skin(['#6d9fc6'], ['#2a4aa6', 0.12], ['#50648f', 0.1]), dk = skin(['#45709a'], ['#182a6b', 0.1], ['#2c3a5c', 0.1]), pale = skin(['#e2f0f8'], ['#7fd8ff', 0.55], ['#bff0ff', 0.9]), web = skin(['#a5cde4'], ['#3b7fe0', 0.3], ['#79bdf5', 0.45])
    const p = base(), b = p.body, ice = shine('#b8efff', 0.55), bolt = shine('#fff3a6', 1.2), flames = []; p.skins = [m, dk, pale, web]; p.quad = true; p.flies = 1; p.sink = 1
    // deep chest, lean belly, strong hips, pale plates underneath
    add(b, 'ball', m, [0, 2.2, 0.55], [0.72, 0.88, 0.88]); for (const [y, z, r, l] of [[2.18, 0, 0.7, 0.62], [2.15, -0.45, 0.63, 0.58], [2.13, -0.88, 0.6, 0.55]]) add(b, 'ball', m, [0, y, z], [r * 0.92, r, l]); add(b, 'ball', m, [0, 2.1, -1.25], [0.62, 0.68, 0.72]); for (const z of [0.55, 0.05, -0.45, -0.95, -1.35]) add(b, 'ball', dk, [0, 2.6 - (z < -1) * 0.1, z], [0.46, 0.36, 0.5]); for (let i = 0; i < 8; i++) add(b, 'ball', pale, [0, 2.2 - Math.sin(i * 0.36) * 0.62, 1.2 - i * 0.3], [0.5 - i * 0.03, 0.22, 0.27], [0.8 - i * 0.12, 0, 0])
    const claw = (g, y, z) => { add(g, 'ball', m, [0, y + 0.03, z + 0.12], [0.27, 0.18, 0.36]); for (const c of [-1, 0, 1]) { add(g, 'ball', m, [c * 0.17, y - 0.02, z + 0.42 - Math.abs(c) * 0.06], [0.1, 0.11, 0.18]); add(g, 'cone', ice, [c * 0.18, y - 0.04, z + 0.66 - Math.abs(c) * 0.06], [0.06, 0.26, 0.06], [1.8, 0, 0]) } tuft(g, ice, [0, y + 0.2, z - 0.1], [0, 0.3, -1], 0.07, 0.35) }
    for (const k of [-1, 1]) limb(p, k * 0.62, 2, 0.75, 1, m, 0.3, [[0, 0], [-0.8, -0.25], [-1.82, 0.02]], claw)
    for (const k of [-1, 1]) limb(p, k * 0.55, 2, -1.2, -1, m, 0.36, [[0, 0], [-0.72, 0.34], [-1.25, -0.34], [-1.82, -0.1]], claw)
    // a long curving neck with frost along the back of it
    const NECK = [[2.45, 0.95, 0.6], [2.95, 1.4, 0.5], [3.45, 1.55, 0.42], [3.9, 1.62, 0.37], [4.3, 1.86, 0.35]], row = [[], [], [], []]; NECK.forEach(([y, z, r], i) => {
      const had = b.children.length
      add(b, 'ball', m, [0, y, z], r); if (i) { const [Y, Z, R] = NECK[i - 1]; bone(b, m, 0, [Y, Z], [y, z], R * 0.95); for (const t of [0.15, 0.65]) add(b, 'ball', pale, [0, Y + (y - Y) * t - 0.04, Z + (z - Z) * t + R * (0.78 - t * 0.12)], [r * 0.72, 0.18, r * 0.5], [0.35, 0, 0]) }
      for (const [x, q] of [[0, 1], [-0.45, 0.8], [0.45, 0.8]]) tuft(b, x ? pale : ice, [x * r, y + 0.12, z - r * 0.7], [x * 0.9, 0.7, -1], x ? 0.15 : 0.12, (x ? 0.75 : 0.85) * q)
      row[Math.max(0, i - 1)].push(...b.children.slice(had))
    }); p.neck = joints(b, row, NECK.slice(0, 4).map(([y, z]) => [0, y, z])); const nape = p.neck[3]
    // shaggy frost over the shoulders, spines down the back
    for (const [n, y, z, r, l, fur, tilt] of [[13, 2.5, 0.95, 0.62, 0.8, pale, 0.9], [11, 2.4, 0.5, 0.66, 0.85, web, 1.2]]) for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 4, x = Math.sin(a), c = Math.cos(a); tuft(b, fur, [x * r, y + c * r * 0.8, z], [x, c * 0.8 - 0.2, -tilt], 0.19, l * (i % 2 ? 1 : 0.75)) }
    for (let i = 0; i < 6; i++) tuft(b, ice, [0, 2.88 - i * i * 0.012, 0.1 - i * 0.3], [0, 1, -0.7], 0.13, 0.78 - Math.abs(i - 1) * 0.07)
    // a long narrow head: a crest of swept-back horns, a frill of spines, an icicle beard
    const h = p.head = group(nape, 0, 0.52, 0.38); h.rotation.x = 0.34; add(h, 'ball', m, [0, 0.02, 0], [0.42, 0.37, 0.52]); bone(h, m, 0, [0.02, 0.2], [-0.08, 1.2], 0.3); add(h, 'ball', dk, [0, 0.17, 0.1], [0.27, 0.24, 0.5]); add(h, 'ball', dk, [0, 0.05, 1.18], [0.21, 0.14, 0.2]); tuft(h, ice, [0, 0.14, 1.12], [0, 1, 0.1], 0.07, 0.32)
    p.jaw = group(h, 0, -0.17, 0.2); bone(p.jaw, pale, 0, [0, 0], [-0.04, 0.92], 0.2); for (let i = 0; i < 5; i++) tuft(p.jaw, ice, [(i % 2 - 0.5) * 0.16, -0.12, 0.12 + i * 0.17], [0, -1, -0.35], 0.055, 0.42 - i * 0.05); eyes(h, 0.27, 0.15, 0.38, 0.13, '#fff0b8')
    for (const k of [-1, 1]) {
      add(h, 'ball', dk, [k * 0.25, 0.33, 0.33], [0.17, 0.07, 0.25], [0.3, 0, k * 0.3]); add(h, 'ball', bolt, [k * 0.1, 0.14, 1.3], 0.04); for (let i = 0; i < 3; i++) add(h, 'cone', '#ffffff', [k * (0.23 - i * 0.03), -0.2, 0.62 + i * 0.22], [0.035, 0.15, 0.035], [Math.PI, 0, 0])
      chain(h, ice, [[k * 0.2, 0.25, -0.15], [k * 0.36, 0.62, -0.5], [k * 0.46, 0.74, -1], [k * 0.4, 1.08, -1.5]], 0.14, 0.07); chain(h, ice, [[k * 0.32, 0.12, -0.2], [k * 0.62, 0.22, -0.6], [k * 0.76, 0.42, -1]], 0.1, 0.06); for (let i = 0; i < 4; i++) tuft(h, i % 2 ? pale : dk, [k * 0.34, 0.05 - i * 0.1, -0.08], [k * 0.8, -0.05 - i * 0.28, -0.9], 0.09, 0.62 - i * 0.07)
    }
    // a whip of a tail, ending in a fan of ice
    p.tail = group(b, 0, 2.15, -1.7); let at = [0, 0, 0]; const bends = [], knots = []; for (let i = 1; i < 11; i++) { const had = p.tail.children.length; if (i % 2) { bends.push([]); knots.push(at) } const to = [Math.sin(i * 0.42) * 0.42, -1.55 * Math.sin(Math.min(1, i / 8) * 1.57) + Math.max(0, i - 7) * 0.24, -i * 0.42], r = 0.5 - i * 0.041; chain(p.tail, m, [at, to], r * 1.05, r, 'pole'); add(p.tail, 'ball', i % 2 ? m : dk, to, r * 0.86); tuft(p.tail, ice, [to[0], to[1] + r * 0.6, to[2]], [0, 1, -0.9], 0.09, 0.52 - i * 0.02); at = to; bends.at(-1).push(...p.tail.children.slice(had)) } p.whip = joints(p.tail, bends, knots); at = at.map((v, k) => v - knots[4][k]); for (let i = -2; i < 3; i++) tuft(p.whip[4], ice, at, [i * 0.4, 0.15 + (i % 2) * 0.2, -1], 0.13, 1 - Math.abs(i) * 0.17)
    // great ragged wings. A second pair, made of ice, opens in round two
    for (const k of [-1, 1]) { const w = batWing(b, k, dk, web, 1.55); w.position.set(k * 0.5, 2.75, 0.25); for (const [x, y] of [[2.9, 1.1], [2.5, -0.35], [1.35, -0.85]]) add(w.hand, 'cone', ice, [k * 1.55 * (x - 1.1), 1.55 * (y - 1.25) - 0.1, 0], [0.07, 0.4, 0.07], [Math.PI, 0, 0]); p.wings.push(w); const w2 = later(p, 0, batWing(b, k, ice, shine('#d8f6ff', 0.3), 0.95)); w2.position.set(k * 0.45, 2.5, -0.95); p.wings.push(w2) }
    // round two: lightning leaps from horn to horn, and ice bursts out along its back
    const storm = (to, ...lines) => { const g = group(later(p, 0, group(to))); flames.push(g); for (const l of lines) chain(g, bolt, l, 0.075, 0.05); return g }
    storm(h, ...[-1, 1].flatMap(k => [[[k * 0.4, 1.05, -1.45], [k * 0.75, 1.5, -1.3], [k * 0.55, 1.75, -1.4], [k * 1.05, 2.5, -1.2]], [[k * 0.76, 0.42, -1], [k * 1.15, 0.65, -0.85], [k * 1.1, 0.9, -1], [k * 1.7, 1.25, -0.8]]])).add(glow('#fff0a0', 3.6, 0.35)); storm(p.whip[4], ...[0, 1, 2].map(i => [at, [at[0] + Math.sin(i * 2) * 0.4, at[1] + 0.5, at[2] - 0.35], [at[0] + Math.sin(i * 2) * 0.2, at[1] + 0.7, at[2] - 0.55], [at[0] + Math.sin(i * 2) * 0.8, at[1] + 1.2, at[2] - 0.9]]))
    const spears = [0.33, -0.33, -0.99].map((z, j) => { const g = later(p, 0, group(b, 0, 2.7, z)); for (let n = 0; n < 3; n++) { const i = j * 3 + n, k = i % 2 ? 1 : -1; tuft(g, ice, [k * 0.22, 0, 0.22 - n * 0.22], [k * 0.6, 1, -0.55], 0.17, 1.35 - i * 0.07) } return g }); const heart = later(p, 0, group(b, 0, 2.1, 1.35)); add(heart, 'ball', shine('#d8f8ff', 0.9), [0, 0, 0], [0.26, 0.32, 0.16]); heart.add(glow('#8fe0ff', 2.2, 0.45))
    // a back that bends in three places: behind the ribs, at the loin, at the hips. Whatever sits further back comes along
    const ribs = bend(b, [0, 2.3, 0.15], o => o.z < 0.1), loin = bend(ribs, [0, 0, -0.5], o => o.z < -0.45); p.hips = bend(loin, [0, 0, -0.5], o => o.z < -0.45); p.spine = [ribs, loin, p.hips]
    // round three: storm clouds roll off its shoulders, neck, back and tail, and the lightning is inside it now
    const made = [], grey = [shine('#a9bddb', 0.16), mat('#6a7da3', 0.1)], billow = (to, ...puffs) => { const g = later(p, 1, group(to)); puffs.forEach(([x, y, z, r], i) => { const o = add(g, 'crag', grey[i % 2], [x, y, z], [r, r * 0.8, r], [i, i * 2, 0]); o.castShadow = false }); made.push(...fuse({ root: g, grow: [] }).made); return g }
    p.billows = [billow(b, ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = (i / 7 - 0.5) * 4.4; return [Math.sin(a) * 0.85, 2.35 + Math.cos(a) * 0.75, 0.55 - i % 2 * 0.3, 0.42 + i % 3 * 0.07] })), billow(ribs, [0.3, 0.55, -0.4, 0.42]), billow(loin, [-0.3, 0.5, -0.2, 0.46], [0.15, 0.5, -0.5, 0.4]), billow(p.hips, [0.45, 0.2, -0.55, 0.46], [-0.45, 0.25, -0.45, 0.44], [0, 0.45, -0.65, 0.42]),
      ...[0, 1, 2].map(i => billow(p.neck[i], ...[0, 1, 2, 3].map(j => { const a = j * 1.6 - 2.4, r = 0.55 - i * 0.07; return [Math.sin(a) * r, 0.18 + Math.cos(a) * r * 0.5, -0.2 - i * 0.05, 0.34 - i * 0.03 + j % 2 * 0.05] }))), ...[0, 1, 2, 3, 4].map(i => billow(p.whip[i], [0.2, 0.1, -0.3, 0.44 - i * 0.03], [-0.22, 0.05, -0.5, 0.4 - i * 0.02], [0, 0.3, -0.45, 0.36])), ...[0, 2].map(i => billow(p.wings[i].hand, ...[0, 1, 2].map(j => [p.wings[i].userData.side * (0.5 + j * 0.75), -0.7 - j * 0.12, -0.05, 0.34 - j * 0.04])))]
    circling(p, 2, 3.1, 8, g => { add(g, 'cone', ice, [0, 0.4, 0], [0.16, 0.8, 0.16]); add(g, 'cone', ice, [0, -0.2, 0], [0.16, 0.4, 0.16], [Math.PI, 0, 0]) })
    for (const g of [...flames, ...spears]) g.traverse(o => { o.castShadow = false }); p.root.traverse(o => { if (o.isMesh && o.geometry != geos.skin && Math.max(...o.scale) < 0.55) o.castShadow = false })
    p.arcs = flames; p.morph = v => { flames.forEach(g => { g.visible = v > 0; g.scale.setScalar(v > 1 ? 1.25 : 1) }) }
    p.legs.forEach((l, i) => { let g = l.low; if (i > 1) g = l.hock = bend(g, [0, -0.53, -0.68], o => o.y < -0.7); l.foot = i > 1 ? bend(g, [0, -0.41, 0.2], o => o.y < -0.42) : bend(g, [0, -0.86, 0.2], o => o.y < -0.9) }) // wrists, hocks and ankles
    fuse(p); p.made.push(...made); return p
  },
  lion() { // a heavy maned lion who is really a big cat, then a lion of the sun with its mane on fire, then a lion made of night sky
    const m = skin(['#d9983c'], ['#e39a34', 0.1], ['#e09a40', 0.16]), pale = skin(['#fbe6bd'], ['#fdeabf', 0.1], ['#ffedc4', 0.2]), hair = skin(['#8a3d1a'], ['#a03a16', 0.15], ['#7c2f3c', 0.2]), hair2 = skin(['#b9601f'], ['#d2621c', 0.25], ['#b04c48', 0.25]), own = { uStar: { value: 0 }, uFill: { value: 1 } }, uDot = { value: 0 }; for (const k of [m, pale, hair, hair2]) starry(k, own)
    const p = base(), b = p.body, fire = [shine('#ff5a14', 0.75), shine('#ff9a26', 0.8), shine('#ffd04a', 0.75)], made = [], dim = g => { g.traverse(o => { o.castShadow = false }); return g }
    const knit = g => { made.push(...fuse({ root: g, grow: [] }).made); return dim(g) } // a new part joined up by colour, so it draws fast
    p.skins = [m, pale, hair, hair2]; p.quad = true; p.sink = 0.85
    // low and heavy: huge shoulders, a long back, strong hips
    for (const [y, z, ...r] of [[1.95, 0.45, 0.86, 0.9, 0.9], [1.96, -0.2, 0.74, 0.7, 0.62], [1.95, -0.7, 0.67, 0.63, 0.55], [1.9, -1.3, 0.68, 0.72, 0.7]]) add(b, 'ball', m, [0, y, z], r); for (const z of [0.4, -0.2, -0.7]) add(b, 'ball', pale, [0, 1.56, z], [0.5, 0.42, 0.55])
    const paw = (g, y, z) => { add(g, 'ball', m, [0, y + 0.04, z + 0.1], [0.34, 0.24, 0.42]); for (const k of [-1, 0, 1]) { add(g, 'ball', pale, [k * 0.2, y - 0.03, z + 0.45 - Math.abs(k) * 0.07], [0.14, 0.15, 0.17]); add(g, 'cone', '#4a3322', [k * 0.2, y - 0.08, z + 0.63 - Math.abs(k) * 0.07], [0.05, 0.16, 0.05], [1.9, 0, 0]) } }
    for (const k of [-1, 1]) limb(p, k * 0.62, 1.75, 0.75, 1, m, 0.36, [[0, 0], [-0.7, -0.16], [-1.53, 0.02]], paw)
    for (const k of [-1, 1]) limb(p, k * 0.5, 1.8, -1.3, -1, m, 0.4, [[0, 0], [-0.62, 0.34], [-1.08, -0.24], [-1.58, -0.08]], paw)
    // a broad blunt face: wide nose, big cheeks, round ears, a beard
    const h = p.head = group(b, 0, 2.72, 1.55); add(h, 'ball', m, [0, 0, 0], [0.62, 0.58, 0.56]); add(h, 'ball', m, [0, 0.06, 0.45], [0.24, 0.2, 0.5], [0.25, 0, 0]); add(h, 'ball', '#3a2420', [0, 0.03, 0.96], [0.2, 0.12, 0.11])
    for (const k of [-1, 1]) { add(h, 'ball', pale, [k * 0.19, -0.18, 0.68], [0.27, 0.22, 0.3]); add(h, 'ball', m, [k * 0.44, -0.12, 0.2], [0.26, 0.32, 0.32]); add(h, 'ball', m, [k * 0.5, 0.56, -0.02], [0.24, 0.24, 0.11], [0, k * 0.3, -k * 0.3]); add(h, 'ball', pale, [k * 0.5, 0.55, 0.06], [0.15, 0.15, 0.08], [0, k * 0.3, -k * 0.3]); add(h, 'ball', m, [k * 0.28, 0.36, 0.38], [0.2, 0.08, 0.14], [0.3, 0, k * 0.15]) }
    add(h, 'ball', pale, [0, -0.38, 0.5], [0.26, 0.16, 0.32]); for (const k of [-1, 0, 1]) tuft(h, hair, [k * 0.13, -0.45, 0.55], [k * 0.3, -1, 0.05], 0.14, 0.5 - Math.abs(k) * 0.12); eyes(h, 0.29, 0.16, 0.48, 0.14, '#fffbe0'); const lids = p.lids = group(h); for (const k of [-1, 1]) { add(lids, 'ball', m, [k * 0.29, 0.16, 0.5], [0.17, 0.19, 0.15]); add(lids, 'box', '#3a2420', [k * 0.29, 0.1, 0.645], [0.2, 0.035, 0.03], [0, 0, k * 0.15]) } lids.visible = false; h.rotation.x = 0.12
    // a great heavy mane, swept back over the shoulders and hanging down the chest
    const lock = (to, fur, a, r, z, back, w, l) => { const x = Math.sin(a), c = Math.cos(a); tuft(to, fur, [x * r, c * r, z], [x, c * 0.8 - 0.25, -back], w, l, 'flame') }
    add(h, 'ball', hair, [0, 0, -0.32], [0.82, 0.82, 0.42]); add(b, 'ball', hair, [0, 2.4, 0.85], [0.92, 1, 0.75])
    for (let i = 0; i < 15; i++) lock(h, i % 2 ? hair2 : hair, i / 15 * 6.283, 0.55, -0.12, 0.75, 0.5, 0.95 + (i * 7 % 5) * 0.07)
    for (let i = 0; i < 15; i++) lock(h, i % 3 ? hair : hair2, (i + 0.5) / 15 * 6.283, 0.68, -0.4, 1.3, 0.6, 1.3 + (i * 3 % 4) * 0.1)
    const cape = group(b, 0, 2.35, 0.55); for (let i = 0; i < 11; i++) lock(cape, i % 2 ? hair2 : hair, (i - 5) * 0.4, 0.75, 0, 1.6, 0.6, 1.25 + (i * 3 % 4) * 0.12)
    for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) tuft(b, (i + j) % 2 ? hair : hair2, [(i - 2) * 0.27, 2.25 - j * 0.28, 1.45 - Math.abs(i - 2) * 0.12 - j * 0.1], [(i - 2) * 0.15, -1, 0.25], 0.42, 0.85, 'flame')
    // a long thin tail with a dark tuft
    p.tail = group(b, 0, 2.15, -1.85); const T0 = [[0, 0], [-0.35, -0.4], [-0.4, -0.85], [-0.1, -1.25], [0.35, -1.45]]; T0.slice(1).forEach((q, i) => { bone(p.tail, m, 0, T0[i], q, 0.13); add(p.tail, 'ball', m, [0, ...q], 0.115) }); for (let i = 0; i < 6; i++) tuft(p.tail, i % 2 ? hair : hair2, [0, 0.3, -1.45], [Math.sin(i) * 0.5, 1, Math.cos(i) * 0.5 - 0.2], 0.3, 0.75, 'flame')
    // round two: great curling golden horns, and the mane, tail and paws take fire
    const horns = later(p, 0, group(h)); for (const k of [-1, 1]) { const g = group(horns, k * 0.32, 0.45, -0.1), H = [[0, 0], [0.5, 0.2], [0.86, 0.55], [0.86, 0.98], [0.5, 1.32]]; H.slice(1).forEach(([x, y], i) => { const [X, Y] = H[i]; add(g, i == 3 ? 'cone' : 'pole', gold(), [k * (x + X) / 2, (y + Y) / 2, 0], [0.25 - i * 0.04, Math.hypot(x - X, y - Y) * 1.2, 0.25 - i * 0.04], [0, 0, -k * Math.atan2(x - X, y - Y)]) }) } knit(horns)
    const flames = [], blaze = (to, x, y, z) => { const g = group(later(p, 0, group(to, x, y, z))); flames.push(g); return g }
    const mane = blaze(h, 0, 0, -0.35); for (let i = 0; i < 15; i++) lock(mane, fire[i % 3], i / 15 * 6.283, 0.72, 0, 1, 0.62, i % 2 ? 1.5 : 1.95)
    const crest = blaze(b, 0, 2.5, 0.2); for (let i = 0; i < 9; i++) lock(crest, fire[i % 3], (i - 4) * 0.36, 0.55, -(i % 2) * 0.35, 1.5, 0.6, 1.7)
    const torch = blaze(p.tail, 0, 0.35, -1.45); for (let i = 0; i < 6; i++) tuft(torch, fire[i % 3], [0, 0, 0], [Math.sin(i * 1.05) * 0.5, 1, Math.cos(i * 1.05) * 0.5], 0.5, 1.35 - (i % 2) * 0.3, 'flame')
    for (const l of p.legs) { const g = blaze(l.low, 0, l.fold > 0 ? -0.6 : -0.75, l.fold > 0 ? 0 : -0.5); for (const k of [-1, 0, 1]) tuft(g, fire[k + 1], [k * 0.2, 0, -0.1], [k * 0.7, 0.8, -0.9], 0.36, 0.8, 'flame') } flames.forEach(knit)
    // round three: a mane of blue starlight, and a few stars that circle around
    const flow = later(p, 1, group(h, 0, 0, -0.4)), dusk = [shine('#4a63e8', 0.6), shine('#8a5cf0', 0.6), shine('#a9c4ff', 0.7)]; for (let i = 0; i < 15; i++) lock(flow, dusk[i % 3], i / 15 * 6.283, 0.7, 0, 1.1, 0.62, i % 2 ? 1.45 : 1.75); knit(flow)
    circling(p, 1.05, 3.1, 7, (g, i) => { const r = 0.26 + (i % 3) * 0.06; for (const t of [0, Math.PI / 3, -Math.PI / 3]) add(g, 'ball', shine('#ffe89a', 1), [0, 0, 0], [r * 0.24, r, r * 0.24], [0, 0, t]); knit(g) })
    p.root.traverse(o => { if (o.isMesh && Math.max(...o.scale) < 0.6) o.castShadow = false })
    // a cat bends everywhere: three joints in the back, neck, jaw, ears, tail, hocks and paws
    const ribs = bend(b, [0, 2, -0.05], o => o.z < -0.1), loin = bend(ribs, [0, 0, -0.5], o => o.z < -0.45); p.hips = bend(loin, [0, 0, -0.45], o => o.z < -0.4); p.spine = [ribs, loin, p.hips]
    p.neck = [bend(b, [0, 2.2, 0.65], o => o.z > 0.8 && o.y > 1.2)]; p.whip = whip(p.tail, [[0, -0.35, -0.4], [0, -0.4, -0.85], [0, -0.1, -1.25]]); p.jaw = bend(h, [0, -0.22, 0.2], o => o.y < -0.35 && o.z > 0.4)
    p.ears = [-1, 1].map(k => bend(h, [k * 0.45, 0.4, 0], o => o.position && o.y > 0.5 && o.x * k > 0.4 && Math.abs(o.z) < 0.1)); p.legs.forEach((l, i) => { let g = l.low; if (i > 1) g = l.hock = bend(g, [0, -0.46, -0.58], o => o.y < -0.6); l.foot = i > 1 ? bend(g, [0, -0.36, 0.14], o => o.y < -0.4) : bend(g, [0, -0.7, 0.14], o => o.y < -0.74) })
    // the dots: mane, face, back, legs and tail. Each set hangs from the joint it moves with
    const ring = Array.from({ length: 10 }, (_, i) => [Math.sin(i * 0.628) * 1.45, Math.cos(i * 0.628) * 1.45, -0.5, i % 2 ? 0.13 : 0.19]), L = p.legs
    p.starlit = dots([
      [h, [...ring, [-0.5, 0.82, 0, 0.13], [0.5, 0.82, 0, 0.13], [-0.62, -0.18, 0.45, 0.1], [0.62, -0.18, 0.45, 0.1], [0, 0.05, 1.08, 0.15], [0, -0.6, 0.7, 0.12]], [...ring.map((_, i) => [i, (i + 1) % 10]), [10, 11], [10, 12], [11, 13], [12, 15], [13, 15], [10, 4 + 10], [11, 14], [14, 15]]],
      [b, [[0, 2.75, 0.35, 0.17], [-0.8, 1.9, 0.7, 0.16], [0.8, 1.9, 0.7, 0.16]], [[0, 1], [0, 2], [1, [-0.72, 1.95, -0.05]], [2, [0.72, 1.95, -0.05]], [0, [0, 2.65, -0.05]]]],
      [L[0], [], [[[-0.15, -0.05, 0.1], [-0.1, -0.7, -0.05]]]], [L[0].low, [[-0.1, 0, 0.12, 0.13], [0, -0.82, 0.45, 0.16]], [[0, 1]]], [L[1], [], [[[0.15, -0.05, 0.1], [0.1, -0.7, -0.05]]]], [L[1].low, [[0.1, 0, 0.12, 0.13], [0, -0.82, 0.45, 0.16]], [[0, 1]]],
      [ribs, [[0, 0.65, -0.3, 0.12]], [[[0, 0.65, 0], 0], [0, [0, 0.6, -0.5]]]], [loin, [], [[[0, 0.6, 0], [0, 0.62, -0.45]], [[-0.7, -0.05, 0], [-0.62, -0.05, -0.6]], [[0.7, -0.05, 0], [0.62, -0.05, -0.6]]]],
      [p.hips, [[0, 0.65, -0.35, 0.16], [-0.62, -0.05, -0.3, 0.15], [0.62, -0.05, -0.3, 0.15]], [[[0, 0.62, 0], 0], [0, 1], [0, 2], [0, [0, 0.15, -0.85]]]],
      [L[2], [], [[[-0.12, 0, 0], [-0.1, -0.62, 0.34]]]], [L[2].low, [[-0.1, 0, 0.1, 0.12]], [[0, [0, -0.46, -0.58]]]], [L[2].hock, [[0, 0, 0, 0.11], [0, -0.5, 0.75, 0.15]], [[0, 1]]], [L[3], [], [[[0.12, 0, 0], [0.1, -0.62, 0.34]]]], [L[3].low, [[0.1, 0, 0.1, 0.12]], [[0, [0, -0.46, -0.58]]]], [L[3].hock, [[0, 0, 0, 0.11], [0, -0.5, 0.75, 0.15]], [[0, 1]]],
      [p.tail, [[0, 0, 0, 0.12]], [[0, [0, -0.35, -0.4]]]], [p.whip[0], [[0, 0, 0, 0.1]], [[0, [0, -0.05, -0.45]]]], [p.whip[1], [[0, 0, 0, 0.1]], [[0, [0, 0.3, -0.4]]]], [p.whip[2], [[0, 0, 0, 0.1], [0, 0.9, -0.3, 0.32]], [[0, 1]]],
    ], uDot); for (const o of p.starlit) o.visible = false
    p.own = own; p.uDot = uDot; p.fires = flames; p.morph = v => { flames.forEach(g => { g.visible = v > 0 && v < 2; g.scale.setScalar(1) }); horns.visible = v < 2; own.uStar.value = v >= 2 ? 1 : 0 }
    fuse(p); p.made.push(...made, ...p.starlit.map(o => o.geometry)); return p
  },
  king() { // a tall ragged king of shadow, then of violet flame, then a lord wrapped in the roots of the golden tree
    const m = skin(['#66629a'], ['#3d1f86', 0.25], ['#a8681c', 0.18], ['#e8c26a', 0.15]), under = skin(['#2f2c49'], ['#c04dff', 0.6], ['#7a4318', 0.1]), trim = skin(['#b3aedb'], ['#d07aff', 0.45], ['#ffc64a', 0.4]), cloth = skin(['#7d3357'], ['#7a1fd0', 0.45], ['#b3222e', 0.15]), eye = skin(['#ffa726', 0.95], ['#ff7af0', 0.8], ['#ffc83c', 1])
    const p = base(), b = p.body, dark = mat('#17142a'), edge = shine('#a995ff', 0.6), fire = [shine('#7a22e8', 0.7), shine('#a838ff', 0.75), shine('#e070ff', 0.7)], light = shine('#ffae2b', 0.75), flames = [], made = [], knit = g => { made.push(...fuse({ root: g, grow: [] }).made); return g }
    p.skins = [m, under, trim, cloth, eye]; p.sink = 1
    // long legs in pointed boots
    for (const k of [-1, 1]) {
      const l = group(b, k * 0.32, 1.75); add(l, 'pole', under, [0, -0.45, 0], [0.19, 0.9, 0.2]); add(l, 'pole', m, [0, -1.25, 0], [0.24, 0.85, 0.24], [Math.PI, 0, 0]); add(l, 'ball', m, [0, -0.85, 0.05], 0.23)
      add(l, 'cone', trim, [0, -0.72, 0.27], [0.1, 0.42, 0.08], [0.35, 0, 0]); add(l, 'cone', m, [0, -1.64, 0.2], [0.19, 0.85, 0.13], [Math.PI / 2, 0, 0]); p.legs.push(l)
    }
    // narrow waist, broad chest, a skirt of plates over torn cloth
    add(b, 'pole', under, [0, 2, 0], [0.4, 0.6, 0.32]); add(b, 'pole', m, [0, 2.75, 0], [0.82, 1.15, 0.52], [Math.PI, 0, 0]); add(b, 'hoop', gold(), [0, 1.98, 0], [0.44, 0.36, 1], [Math.PI / 2, 0, 0])
    for (const k of [-1, 1]) { for (let i = 0; i < 3; i++) add(b, 'box', trim, [k * 0.24, 2.4 + i * 0.27, 0.42 + i * 0.045], [0.46, 0.07, 0.08], [0, k * 0.25, k * 0.4]); add(b, 'cone', m, [k * 0.42, 1.55, 0.12], [0.3, 1, 0.13], [Math.PI, k * 0.9, k * 0.18]); add(b, 'cone', cloth, [k * 0.2, 1.25, 0.28], [0.17, 1.35, 0.05], [Math.PI, 0, k * 0.05]) }
    add(b, 'cone', cloth, [0, 1.05, 0.36], [0.22, 1.75, 0.05], [Math.PI, 0, 0]); add(b, 'ball', eye, [0, 2.98, 0.5], [0.13, 0.17, 0.08])
    // huge spiked shoulders
    for (const k of [-1, 1]) {
      const g = group(b, k * 0.92, 3.15); g.rotation.z = -k * 0.3; add(g, 'dome', m, [0, 0, 0], [0.62, 0.5, 0.6]); add(g, 'dome', m, [k * 0.12, -0.24, 0], [0.62, 0.42, 0.56]); add(g, 'hoop', trim, [0, 0.02, 0], [0.61, 0.59, 0.5], [Math.PI / 2, 0, 0])
      for (const [x, y, z, l, r] of [[-0.12, 0.6, 0, 1, -0.1], [0.28, 0.5, 0.12, 0.85, 0.5], [0.55, 0.2, 0, 0.75, 1.05], [0.15, 0.45, -0.35, 0.7, 0.3]]) add(g, 'cone', trim, [k * x, y, z], [0.13, l, 0.13], [z * 1.2, 0, -k * r])
      const a = group(b, k * 0.98, 3.05); add(a, 'pole', under, [0, -0.45, 0], [0.17, 0.85, 0.17]); add(a, 'pole', m, [0, -1.15, 0], [0.26, 0.7, 0.26], [Math.PI, 0, 0]); add(a, 'ball', m, [0, -0.8, 0], 0.22); add(a, 'cone', trim, [k * 0.08, -0.72, -0.25], [0.1, 0.55, 0.1], [-0.6, 0, 0]); add(a, 'ball', under, [0, -1.58, 0.03], [0.19, 0.2, 0.22]); p[k > 0 ? 'armL' : 'armR'] = a
    }
    // big round eyes in the dark, under a jagged crown
    const h = p.head = group(b, 0, 3.5, 0.08); add(b, 'pole', under, [0, 3.4, 0], [0.24, 0.35, 0.24]); add(h, 'ball', dark, [0, 0.32, 0], [0.4, 0.46, 0.4]); add(h, 'ball', m, [0, 0.02, 0.09], [0.37, 0.25, 0.37]); add(h, 'dome', m, [0, 0.4, -0.03], [0.48, 0.42, 0.48]); add(h, 'ball', m, [0, 0.3, -0.16], [0.46, 0.48, 0.36])
    for (const k of [-1, 1]) { add(h, 'cone', m, [k * 0.35, 0.08, 0.14], [0.17, 0.75, 0.24], [Math.PI, 0, -k * 0.12]); add(h, 'ball', eye, [k * 0.155, 0.31, 0.36], [0.115, 0.125, 0.07]); const g = glow('#ffd58a', 0.75, 0.4); g.position.set(k * 0.155, 0.31, 0.45); h.add(g) }
    add(h, 'cone', trim, [0, 0.12, 0.44], [0.05, 0.24, 0.05]); crown(h, 0.62, 0.45, 9, gold(), 0.62); add(h, 'cone', gold(), [0, 1.05, 0.42], [0.13, 1, 0.1]); add(h, 'ball', eye, [0, 0.72, 0.5], [0.08, 0.1, 0.05])
    // a long torn cape, on a high collar
    p.cape = group(b, 0, 3.35, -0.12); const cape = p.sheet = add(p.cape, 'cape', cloth, [0, 0, 0], 1); cape.geometry = geos.cape.clone(); p.rest = geos.cape.attributes.position.array; for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.55; add(b, 'cone', cloth, [Math.sin(a) * 0.52, 3.65, -Math.cos(a) * 0.4], [0.2, 0.85 - Math.abs(i - 2) * 0.1, 0.07], [-0.3 * Math.cos(a), a, -Math.sin(a) * 0.35]) }
    // a sword as long as he is tall
    const sw = p.blade = group(p.armR, 0, -1.6, 0.1); sw.rotation.set(0.4, -0.3, 0); const held = group(sw); held.rotation.z = 0.7
    const steel = [add(held, 'box', trim, [0, 0, 1.85], [0.5, 0.08, 2.7]), add(held, 'box', edge, [0, 0, 1.75], [0.15, 0.13, 2.5]), add(held, 'cone', trim, [0, 0, 3.5], [0.29, 0.62, 0.05], [Math.PI / 2, 0, 0])]
    for (const k of [-1, 1]) add(held, 'cone', gold(), [k * 0.42, 0, 0.42], [0.13, 0.8, 0.11], [0, 0.35 * k, -k * Math.PI / 2]); add(held, 'ball', gold(), [0, 0, 0.42], 0.17); add(held, 'tube', '#3a2b40', [0, 0, 0], [0.07, 0.8, 0.07], [Math.PI / 2, 0, 0]); add(held, 'ball', gold(), [0, 0, -0.45], 0.13)
    // round two: crown, shoulders, sword and cape catch violet fire, and wings of flame open
    const blaze = (to, x = 0, y = 0, z = 0) => { const g = group(later(p, 0, group(to, x, y, z))); flames.push(g); return g }, tongue = (to, pos, w, l, turn, i) => add(to, 'flame', fire[i % 3], pos, [w, l, w * 0.7], turn)
    const hair = blaze(h, 0, 0.75, -0.05); for (let i = 0; i < 7; i++) tongue(hair, [Math.sin(i * 0.9) * 0.24 * (i > 0), 0, Math.cos(i * 0.9) * 0.24 * (i > 0)], 0.42, i ? 1 + (i % 3) * 0.2 : 1.8, [0, i, -Math.sin(i * 0.9) * 0.3], i)
    for (const k of [-1, 1]) {
      const g = blaze(b, k * 0.98, 3.35); for (let i = 0; i < 4; i++) tongue(g, [k * (i - 1) * 0.2, 0, (i % 2) * -0.25], 0.4, 1.35 - i * 0.18, [0, i, -k * i * 0.3], i)
      const w = blaze(b, k * 0.35, 2.7, -0.55); w.userData.side = k; p.wings.push(w); for (let i = 0; i < 6; i++) { const r = 0.35 + i * 0.3; tongue(w, [k * i * 0.07, -i * 0.12, -0.02 * i], 0.62 - i * 0.03, 3.5 - i * 0.36, [0, k > 0 ? 0 : Math.PI, -r], i) }
    }
    const burn = blaze(held); for (let i = 0; i < 6; i++) tongue(burn, [0, 0, 0.8 + i * 0.48], 0.42, 0.95 - i * 0.05, [0.7, i, i % 2 ? 0.5 : -0.5], i)
    // round three: roots wound around him, branches behind him like antlers, a branch for a sword, leaves circling
    const leaf = LEAFY.map(c => shine(c, 0.3)), clump = (to, x, y, z, r, i) => { for (let k = 0; k < 3; k++) add(to, 'rock', leaf[(i + k) % 3], [x + Math.sin(k * 2.1 + i) * r * 0.7, y + Math.cos(k * 2.1 + i) * r * 0.6, z + (k - 1) * r * 0.4], r * (1 - k * 0.14), [i, k, 0]) }
    const coil = (to, y0, y1, r0, r1, turns, w, from = 0, flat_ = 0.75) => to.add(vine(Array.from({ length: 14 }, (_, i) => { const q = i / 13, a = from + q * turns * 6.283, r = r0 + (r1 - r0) * q; return [Math.sin(a) * r, y0 + (y1 - y0) * q, Math.cos(a) * r * flat_] }), w, 0.45, 30))
    const ring = later(p, 1, group(b, 0, 3, -0.55)); for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.36, L = 2.1 - Math.abs(i - 4) * 0.12 + (i % 2) * 0.35, x = Math.sin(a), y = Math.cos(a); ring.add(vine([[0, 0, 0], [x * L * 0.4, y * L * 0.4, -0.25], [x * L * 0.8 + y * 0.12, y * L * 0.8, -0.2], [x * L, y * L + 0.2, 0]], 0.15, 0.3, 10)); clump(ring, x * L, y * L + 0.25, 0, 0.34, i); if (i % 2) clump(ring, x * L * 0.66 + y * 0.25, y * L * 0.66, -0.1, 0.22, i + 1) } const sun = glow('#ffd76a', 6, 0.35); sun.position.set(0, 0.8, -0.3); knit(ring); ring.add(sun)
    const vest = later(p, 1, group(b, 0, 2.05, 0)); coil(vest, 0.15, 1.35, 0.5, 0.98, 1.7, 0.12); coil(vest, 0.1, 1.3, 0.5, 0.95, -1.6, 0.1, 2); knit(vest)
    for (const l of p.legs) { const g = later(p, 1, group(l, 0, -1.3, 0)); coil(g, -0.35, 0.4, 0.3, 0.3, 1.6, 0.07, 0, 1); knit(g) } for (const a of [p.armL, p.armR]) { const g = later(p, 1, group(a, 0, -1.2, 0)); coil(g, -0.3, 0.35, 0.3, 0.3, 1.5, 0.07, 0, 1); knit(g) }
    const beam = later(p, 1, group(held)); beam.add(vine([[0, 0, -0.5], [0.05, 0.05, 0.9], [-0.12, 0, 2.2], [0.1, 0.06, 3.5], [0, 0, 4.7]], 0.24, 0.25, 16)); for (let i = 0; i < 5; i++) { const k = i % 2 ? 1 : -1, z = 1.3 + i * 0.75; beam.add(vine([[0, 0, z], [k * 0.35, 0.05, z + 0.35], [k * 0.5, 0.1, z + 0.85]], 0.1, 0.3, 6)); clump(beam, k * 0.52, 0.1, z + 0.95, 0.24, i) } clump(beam, 0, 0, 4.8, 0.34, 2); knit(beam)
    const rays = later(p, 1, crown(h, 0.8, 0.5, 7, light, 1.15)); rays.rotation.y = 0.45; knit(rays)
    circling(p, 1.6, 3, 9, (g, i) => { add(g, 'petal', leaf[i % 3], [0, -0.35, 0], [0.8, 0.95, 0.8], [0.5, i, 0.7]); knit(g) })
    for (const g of [...flames, ring]) g.traverse(o => { o.castShadow = false })
    p.root.traverse(o => { if (o.isMesh && Math.max(...o.scale) < 0.6) o.castShadow = false }) // small parts sit in a big part's shadow anyway
    p.morph = v => { flames.forEach(g => { g.visible = v > 0 && v < 2; g.scale.setScalar(Math.max(0.001, Math.min(1, 2 - v))) }); const w = Math.max(0, Math.min(1, v - 1)); cape.scale.set(1 + 0.35 * w, 1 + 0.06 * w, 1 + 0.35 * w); steel.forEach(o => { o.visible = v < 2 }) }
    steel.forEach(o => { o.userData.keep = 1 }); hinge(p, 2, o => o.y > 2.1, -0.85, 0, -0.8); for (const l of p.legs) l.foot = bend(l.low, [0, -0.72, 0.02], o => o.y < -0.74); p.fires = flames; fuse(p); p.made.push(...made, cape.geometry); return p
  },
}
// Wild bosses come in two builds: a hunched ogre, and a beast of one of five kinds. Both take a hat on a head about 0.5 wide.
function ogre(o, m, m2, ac) {
  const p = base(), b = p.body, w = o.wide, S = o.rock ? 'crag' : 'ball', horn = mat('#f3e6c8'), on = (to, c, x, y, z, r) => add(to, S, c, [x, y, z], r, o.rock ? [x * 3, y * 2, z * 3] : undefined); p.sink = 0.5
  on(b, m, 0, 1.62, -0.02, [0.95 * w, 0.82, 0.78]); on(b, m, 0, 2.3, -0.14, [1.02 * w, 0.62, 0.72]); add(b, 'ball', m2, [0, 1.55, 0.27 + o.rock * 0.06], [0.72 * w, 0.68, 0.6]); for (const k of [-1, 1]) on(b, m, k * 0.4 * w, 2.25, 0.32, [0.42 * w, 0.32, 0.32])
  add(b, 'hoop', ac, [0, 1.12, 0], [0.8 * w, 0.68, 1.2], [Math.PI / 2, 0, 0]); add(b, 'tube', gold(), [0, 1.13, 0.72], [0.17, 0.09, 0.17], [Math.PI / 2, 0, 0]); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; tuft(b, i % 2 ? ac : m2, [Math.sin(a) * 0.76 * w, 1.12, Math.cos(a) * 0.64], [Math.sin(a) * 0.25, -1, Math.cos(a) * 0.25], 0.19, 0.5 + (i * 5 % 3) * 0.07) }
  for (let i = 0; i < o.spots; i++) { const x = (i % 3 - 1) * 0.3 * w, y = 1.42 + (i / 3 | 0) * 0.36, z = 0.27 + o.rock * 0.06 + 0.6 * Math.sqrt(1 - (x / 0.72 / w) ** 2 - ((y - 1.55) / 0.68) ** 2); add(b, 'ball', ac, [x, y, z], [0.1, 0.1, 0.05]) }
  for (const k of [-1, 1]) {
    const l = group(b, k * 0.48 * w, 1.05); on(l, m, 0, -0.2, 0.03, [0.4, 0.46, 0.42]); add(l, 'pole', m2, [0, -0.62, 0.02], [0.25, 0.45, 0.27]); on(l, m, 0, -0.9, 0.16, [0.37, 0.18, 0.5]); for (const t of [-1, 0, 1]) add(l, 'ball', horn, [t * 0.22, -0.95, 0.6 - Math.abs(t) * 0.08], [0.09, 0.09, 0.12]); p.legs.push(l)
    const a = group(b, k * 1.05 * w, 2.42, 0.02); on(a, m, 0, 0, 0, [0.48, 0.44, 0.46]); add(a, 'pole', m, [k * 0.06, -0.5, 0], [0.29, 0.8, 0.29]); on(a, m, k * 0.08, -0.92, 0.02, 0.27); add(a, 'pole', m, [k * 0.08, -1.28, 0.12], [0.33, 0.72, 0.33], [Math.PI - 0.2, 0, 0]); add(a, 'hoop', ac, [k * 0.08, -1.45, 0.16], [0.31, 0.31, 0.7], [Math.PI / 2 - 0.2, 0, 0])
    on(a, m2, k * 0.08, -1.74, 0.22, [0.32, 0.28, 0.32]); for (let i = -1; i < 2; i++) on(a, m2, k * 0.08 + i * 0.18, -1.86, 0.47 - Math.abs(i) * 0.04, [0.1, 0.15, 0.12]); on(a, m2, -k * 0.22, -1.7, 0.38, [0.1, 0.13, 0.11]); p[k > 0 ? 'armL' : 'armR'] = a
    if (o.rock) for (let i = 0; i < 3; i++) add(a, 'crag', i ? m : ac, [k * (0.12 - i * 0.16), 0.36 - i * 0.05, -0.05 - i * 0.16], [0.26, 0.24, 0.24], [i, i * 2, k]); else for (let i = 0; i < 9; i++) { const q = i / 9 * 6.283; tuft(a, i % 3 ? m : m2, [Math.sin(q) * 0.34, 0.14, Math.cos(q) * 0.34], [Math.sin(q) * 0.6, -1, Math.cos(q) * 0.6], 0.17, 0.55) }
  }
  const h = p.head = group(b, 0, 2.78, 0.4); on(h, m, 0, 0.06, -0.02, [0.5, 0.46, 0.46]); on(h, m2, 0, -0.22, 0.14, [0.42, 0.24, 0.36]); add(h, 'ball', m, [0, -0.03, 0.47], [0.15, 0.13, 0.16]); add(h, 'box', '#3a2a2a', [0, -0.21, 0.485], [0.42, 0.035, 0.05]); eyes(h, 0.21, 0.1, 0.39, 0.125, '#ffe9a8')
  for (const k of [-1, 1]) { tuft(h, horn, [k * 0.25, -0.24, 0.42], [k * 0.5, 1, 0.25], 0.055, 0.17); add(h, 'ball', m, [k * 0.21, 0.26, 0.37], [0.21, 0.07, 0.12], [0.1, 0, k * 0.26]); if (!['helmet', 'shroom'].includes(o.hat)) tuft(h, m, [k * 0.42, 0.05, -0.04], [k, 0.25, -0.25], 0.13, 0.5) }
  return p
}
// how tall at the hip, how fat, how thick the legs, how high the head, how long the snout
const ANIMAL = { BEAR: [1.45, 1.25, 0.36, 0.45, 0.62], PONY: [1.85, 0.88, 0.2, 1.25, 0.85], HOUND: [1.7, 0.8, 0.21, 0.85, 0.95], BUNNY: [1.15, 1.02, 0.24, 0.75, 0.4], DRAGON: [1.3, 1.05, 0.29, 1.15, 0.6] }
function beast(o, m, m2, ac) {
  const p = base(), b = p.body, A = o.animal, [H, F, L, N, J] = ANIMAL[A], claw = mat('#f3e6c8'), hump = A == 'BEAR' ? 0.28 : 0, shaggy = A == 'BEAR' || A == 'HOUND'; p.quad = true; p.sink = H * 0.55
  add(b, 'ball', m, [0, H + 0.28 + hump * 0.6, 0.5], [0.62 * F, 0.74 * F, 0.78]); add(b, 'ball', m, [0, H + 0.26, -0.35], [0.55 * F, 0.58 * F, 1]); add(b, 'ball', m, [0, H + 0.2, -0.98], [0.6 * F, 0.64 * F, 0.64]); add(b, 'ball', m2, [0, H + 0.06, 0.62], [0.48 * F, 0.62 * F, 0.72]); add(b, 'ball', m2, [0, H - 0.02, -0.3], [0.42 * F, 0.42 * F, 0.95])
  const foot = (g, y, z) => { if (A == 'PONY') { add(g, 'pole', ac, [0, y + 0.08, z], [0.24, 0.26, 0.27]); add(g, 'ball', m2, [0, y + 0.26, z - 0.02], [0.23, 0.15, 0.24]); return } add(g, 'ball', m2, [0, y + 0.05, z + 0.12], [L * 1.05, 0.19, L * 1.35]); for (const c of [-1, 0, 1]) add(g, 'cone', claw, [c * L * 0.6, y, z + 0.14 + L * (1.35 - Math.abs(c) * 0.25)], [0.055, 0.2, 0.055], [1.75, 0, 0]) }
  for (const k of [-1, 1]) limb(p, k * 0.44 * F, H + 0.05, 0.68, 1, m, L, [[0, 0], [-H * 0.42, -0.14], [-H + 0.03, 0.02]], foot); for (const k of [-1, 1]) limb(p, k * 0.42 * F, H + 0.05, -1, -1, m, L * (A == 'BUNNY' ? 1.6 : 1.15), [[0, 0], [-H * 0.4, 0.28], [-H * 0.68, -0.26], [-H + 0.03, -0.08]], foot)
  for (let i = 0; i < o.spots; i++) { const k = i % 2 ? 1 : -1, z = 0.15 - (i >> 1) * 0.32, y = H + 0.42 + (i % 3) * 0.1, u = (y - H - 0.26) / 0.58 / F; add(b, 'ball', ac, [k * 0.55 * F * Math.sqrt(Math.max(0.1, 1 - u * u - ((z + 0.35) / 1) ** 2)), y, z], [0.07, 0.14, 0.15]) }
  // neck and head
  const hy = H + 0.35 + N, hz = 1.35 - (N > 1 ? 0.05 : 0); bone(b, m, 0, [H + 0.4, 0.65], [hy - 0.05, hz - 0.08], 0.46 * (N > 0.8 ? 0.95 : 1.1) * Math.min(F, 1.1)); const h = p.head = group(b, 0, hy, hz)
  add(h, 'ball', m, [0, 0, 0], [0.5, 0.47, 0.5]); bone(h, m, 0, [-0.06, 0.2], [-0.15, 0.2 + J], A == 'PONY' ? 0.33 : 0.3); add(h, 'ball', m2, [0, -0.16, 0.2 + J * 0.75], [0.27, 0.2, 0.17 + J * 0.3]); add(h, 'ball', '#1d2530', [0, -0.05, 0.24 + J], [0.12, 0.09, 0.09]); eyes(h, 0.27, 0.12, 0.36, 0.13, '#ffe9a8'); for (const k of [-1, 1]) add(h, 'ball', m, [k * 0.27, 0.29, 0.34], [0.18, 0.07, 0.12], [0.1, 0, k * 0.25])
  if (shaggy) for (const [n, y, z, r, l] of [[13, H + 0.55 + hump, 0.95, 0.42 * F, 0.65], [12, H + 0.4 + hump, 0.45, 0.6 * F, 0.72]]) for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 4.6, x = Math.sin(a), c = Math.cos(a); tuft(b, i % 3 ? m : m2, [x * r, y + c * r * 0.75, z], [x, c * 0.9 - 0.25, -0.85], 0.2, l * (i % 2 ? 1 : 0.8)) }
  p.tail = group(b, 0, H + 0.4, -1.5)
  if (A == 'BUNNY') { for (const k of [-1, 1]) { add(h, 'ball', m, [k * 0.24, 0.95, -0.12], [0.17, 0.72, 0.1], [-0.15, 0, -k * 0.16]); add(h, 'ball', m2, [k * 0.24, 0.95, -0.04], [0.1, 0.58, 0.07], [-0.15, 0, -k * 0.16]); for (let i = 0; i < 2; i++) add(h, 'box', claw, [k * 0.06, -0.32, 0.55], [0.09, 0.18, 0.04]) } for (let i = 0; i < 7; i++) tuft(p.tail, i % 2 ? m2 : m, [0, 0, 0], [Math.sin(i * 0.9), Math.cos(i * 0.9), -0.8], 0.22, 0.42) }
  if (A == 'BEAR') { for (const k of [-1, 1]) { add(h, 'ball', m, [k * 0.4, 0.4, -0.08], [0.2, 0.2, 0.11]); add(h, 'ball', m2, [k * 0.4, 0.39, -0.01], [0.12, 0.12, 0.07]) } for (let i = 0; i < 3; i++) tuft(p.tail, m, [0, 0, 0.1], [(i - 1) * 0.4, 0.2, -1], 0.18, 0.4) }
  if (A == 'HOUND') { for (const k of [-1, 1]) { add(h, 'ball', m2, [k * 0.5, -0.02, -0.08], [0.1, 0.42, 0.23], [0, 0, k * 0.2]); tuft(h, claw, [k * 0.15, -0.22, 0.95], [0, -1, 0], 0.045, 0.16) } chain(p.tail, m, [[0, 0, 0], [0, 0.18, -0.45], [0, 0.6, -0.75], [0, 1.02, -0.7]], 0.15, 0.09) }
  if (A == 'PONY') { for (const k of [-1, 1]) tuft(h, m, [k * 0.24, 0.32, -0.14], [k * 0.25, 1, 0], 0.13, 0.5); for (let i = 0; i < 9; i++) { const t = i / 8; tuft(b, ac, [(i % 2 - 0.5) * 0.12, hy + 0.35 - t * 1.35, hz - 0.25 - t * 0.85], [(i % 2 - 0.5) * 0.9, 0.35, -1], 0.34, 0.85, 'flame') } tuft(h, ac, [0, 0.42, 0], [0, 0.1, 1], 0.26, 0.5, 'flame'); for (let i = 0; i < 6; i++) tuft(p.tail, i % 3 ? ac : m2, [0, 0, 0], [Math.sin(i * 2) * 0.3, -0.7 + (i % 3) * 0.2, -0.8], 0.36, 1.35 - i * 0.08, 'flame') }
  if (A == 'DRAGON') { // a chubby baby one
    p.flies = 0.6; for (const k of [-1, 1]) { if (o.hat != 'horns') chain(h, claw, [[k * 0.24, 0.3, -0.12], [k * 0.36, 0.62, -0.35], [k * 0.36, 0.95, -0.5]], 0.11, 0.07); for (let i = 0; i < 2; i++) tuft(h, ac, [k * 0.42, 0.02 - i * 0.14, -0.1], [k, 0.1 - i * 0.4, -0.6], 0.1, 0.4); const w = batWing(b, k, m, ac, 1); w.position.set(k * 0.42, H + 0.75, 0); p.wings.push(w) }
    for (let i = 0; i < 7; i++) add(b, 'ball', m2, [0, H + 0.75 - i * 0.17, 1.06 - Math.abs(i - 1.5) * 0.05 - i * i * 0.012], [0.4, 0.12, 0.2]); if (o.hat != 'spikes') for (let i = 0; i < 5; i++) tuft(b, ac, [0, H + 0.82 - i * i * 0.012, 0.35 - i * 0.36], [0, 1, -0.6], 0.12, 0.45); let at = [0, 0, 0]; const bends = [], knots = []; for (let i = 1; i < 7; i++) { const had = p.tail.children.length; if (i % 2) { bends.push([]); knots.push(at) } const to = [Math.sin(i * 0.6) * 0.25, -Math.sin(i * 0.3) * 0.75, -i * 0.36]; chain(p.tail, m, [at, to], 0.42 - i * 0.05, 0.36 - i * 0.05, 'pole'); add(p.tail, 'ball', m, to, 0.36 - i * 0.045); if (i % 2) tuft(p.tail, ac, [to[0], to[1] + 0.25 - i * 0.03, to[2]], [0, 1, -0.7], 0.09, 0.32); at = to; bends.at(-1).push(...p.tail.children.slice(had)) } p.whip = joints(p.tail, bends, knots); at = at.map((v, k) => v - knots[2][k]); for (const k of [-1, 1]) tuft(p.whip[2], ac, at, [k * 0.8, 0.1, -1], 0.14, 0.5)
  }
  return p
}
MAKE.wild = o => { // put together from the parts the rules picked
  const m = mat(o.c), m2 = mat(o.c2), ac = mat(o.accent), p = (o.beast ? beast : ogre)(o, m, m2, ac), b = p.body, h = p.head, H = o.beast ? ANIMAL[o.animal][0] : 0, steel = mat('#9aa7ae', 0, 0.45), cream = mat('#fff1d6'), bare = h.children.length
  if (o.hat == 'crown') { crown(h, 0.38, 0.4, 8, gold(), 0.45); for (let i = 0; i < 4; i++) add(h, 'ball', ac, [Math.sin(i * 1.571) * 0.42, 0.4, Math.cos(i * 1.571) * 0.42], 0.07) }
  if (o.hat == 'horns') for (const k of [-1, 1]) chain(h, cream, [[k * 0.3, 0.28, -0.05], [k * 0.72, 0.36, -0.05], [k * 0.98, 0.68, 0.05], [k * 0.92, 1.08, 0.18]], 0.17, 0.1)
  if (o.hat == 'shroom') { const c = group(h, 0, 0.38, -0.1); c.rotation.x = -0.12; add(c, 'cap', ac, [0, 0, 0], [1.12, 0.85, 1.08]); add(c, 'cone', cream, [0, 0, 0], [0.98, 0.24, 0.95], [Math.PI, 0, 0]); for (const [a, y, r] of [[0.4, 0.4, 0.2], [-0.6, 0.62, 0.16], [1.6, 0.45, 0.2], [2.7, 0.55, 0.2], [-1.7, 0.35, 0.18], [-2.7, 0.7, 0.15], [-0.15, 0.2, 0.1]]) { const R = capR(y); add(c, 'ball', cream, [Math.sin(a) * R * 1.12, y * 0.85, Math.cos(a) * R * 1.08], [r, r * 0.85, r * 0.35], [-0.6 * Math.cos(a), a, 0]) } }
  if (o.hat == 'helmet') { add(h, 'dome', steel, [0, 0.17, -0.04], [0.57, 0.5, 0.57]); add(h, 'hoop', gold(), [0, 0.2, -0.04], [0.56, 0.56, 0.8], [Math.PI / 2, 0, 0]); add(h, 'box', gold(), [0, 0.1, 0.55], [0.08, 0.34, 0.06]); for (let i = 0; i < 5; i++) tuft(h, ac, [0, 0.64 - i * i * 0.022, 0.18 - i * 0.16], [0, 1, -0.4 - i * 0.35], 0.3, 0.72 - i * 0.04, 'flame') }
  if (o.hat == 'leaves') { for (let i = 0; i < 12; i++) { const a = i * 2.4, r = i < 7 ? 1 : 0.35; tuft(h, i % 3 ? '#8fb04e' : '#c7d36a', [Math.sin(a) * 0.3 * r, 0.33 + (1 - r) * 0.12, Math.cos(a) * 0.3 * r - 0.05], [Math.sin(a) * r, 0.75, Math.cos(a) * r - 0.1], 0.36, 0.72, 'petal') } for (const [x, z] of [[0.2, 0.25], [-0.25, 0.15], [0.05, -0.3]]) add(h, 'ball', ac, [x, 0.56, z], 0.11) }
  if (o.hat == 'spikes') for (let i = 0; i < 6; i++) for (const k of i % 2 ? [0] : [-1, 1]) o.beast ? tuft(b, ac, [k * 0.18, H + 0.88 * (i < 1 ? 1.05 : 1) - Math.max(0, i - 3) * 0.06, 0.5 - i * 0.3], [k * 0.35, 1, -0.55], 0.17, 0.75) : tuft(b, ac, [k * 0.3, 2.85 - i * 0.24, -0.6 - Math.sin(i * 0.6) * 0.14], [k * 0.4, 0.75, -1], 0.18, 0.8)
  if (o.hat == 'spikes' && !o.beast) { add(h, 'dome', steel, [0, 0.2, -0.04], [0.52, 0.36, 0.52]); add(h, 'hoop', ac, [0, 0.22, -0.04], [0.52, 0.52, 0.9], [Math.PI / 2, 0, 0]); for (let i = 0; i < 9; i++) { const a = i * 0.785, r = i < 8 ? 1 : 0; tuft(h, ac, [Math.sin(a) * 0.36 * r, 0.42 + (1 - r) * 0.1, Math.cos(a) * 0.36 * r - 0.04], [Math.sin(a) * r, 0.7, Math.cos(a) * r], 0.12, 0.5) } } // a grump wears his spikes on his head, too
  if (!o.beast) p.hat = bend(h, [0, 0.5, -0.05], (v, q) => h.children.indexOf(q) >= bare) // it comes off
  if (o.animal == 'BUNNY' && o.beast) p.ears = [-1, 1].map(k => bend(h, [k * 0.2, 0.36, -0.1], (v, q) => v.y > 0.9 && v.x * k > 0 && q.scale.y > 0.5 && q.scale.x < 0.2))
  if (o.wings) for (const k of [-1, 1]) { const w = plumes(b, k, ac, m2, 1.05); w.position.set(k * 0.42, o.beast ? H + 0.55 : 2.35, o.beast ? -0.1 : -0.6); p.wings.push(w) }
  p.root.traverse(o => { if (o.isMesh && o.geometry != geos.skin && Math.max(...o.scale) < 0.5) o.castShadow = false }); if (o.beast) { p.hips = bend(b, [0, H + 0.2, -0.6], o => o.z < -0.75); p.neck = [bend(b, [0, H + 0.4, 0.6], o => o.z > 0.8 && o.y > H + 0.2)]; if (o.animal == 'HOUND') p.whip = whip(p.tail, [[0, 0.18, -0.45], [0, 0.6, -0.75]]) } else hinge(p, 1.15, o => o.y > 1.2, -0.45, 0.08, -0.92, 0.02)
  return fuse(p)
}
export function creature(kind, look) {
  const p = MAKE[kind](look)
  p.bits = p.grow.map(set => set.flatMap(o => { // the small pieces of everything that appears later; dragon wings unfold in one go
    const list = []; if (o.userData.flap) list.push(o); else o.traverse(c => { if (c.isMesh || c.isSprite) list.push(c) })
    return list.map((c, i) => { c.userData.full = c.scale.clone(); return [c, list.length > 1 ? i / (list.length - 1) : 0.4] })
  }))
  grown(p, 0, 0); grown(p, 1, 0); form(p, 0); return p
}
// Minions: every region has two families (r and r + 6) and the odd stranger; the rest is rolled fresh for each one.
const PUFF = ['#8f9a80', '#e0785a', '#c94a38', '#4d6f9e', '#ffd36b', '#8d6fe0', '#b98258', '#7fb8e8', '#e0668a', '#8b93a6', '#7f9fe0', '#6b6480']
const ROOT = '#8a7a66', MOSS = '#6f8a4e'
const KIND = [
  (p, b, m, x) => { // pebble: a baby stone giant
    add(b, 'crag', m, [0, 0.7, 0], [0.6, 0.6, 0.54]); add(b, 'crag', m, [0, 0.36, 0.05], [0.5, 0.26, 0.48], [1, 2, 0]); add(p.head, 'crag', m, [0, 0.25, 0.36], [0.44, 0.1, 0.2], [0.2, 0, 0]); add(p.head, 'crag', m, [0, -0.08, 0.52], [0.1, 0.12, 0.1])
    for (const k of [-1, 1]) { add(b, 'crag', m, [k * 0.66, 0.8, 0], [0.22, 0.2, 0.22], [k, 1, 0]); add(b, 'crag', m, [k * 0.76, 0.42, 0.12], [0.24, 0.27, 0.24], [2, k, 0]) }
    add(p.head, 'crag', MOSS, [0, 0.42, -0.06], [0.48, 0.16, 0.44]); for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.55 + 3.14; tuft(p.head, MOSS, [Math.sin(a) * 0.42, 0.4, Math.cos(a) * 0.38 - 0.06], [Math.sin(a) * 0.5, -1, Math.cos(a) * 0.5], 0.12, 0.32 + (i % 3) * 0.07) } if (x) { chain(p.head, MOSS, [[0, 0.5, 0], [0.03, 0.72, 0]], 0.05, 0.05, 'pole'); for (const k of x == 1 ? [1] : [-1, 1]) tuft(p.head, '#a9cf62', [0.03, 0.7, 0], [k, 0.7, 0.2], 0.26, 0.4, 'petal') }
  },
  (p, b, m, x) => { // crab
    const shell = mat('#8f4a4a'), pale = mat('#f3d9bb'); add(b, 'ball', m, [0, 0.46, 0.06], [0.74, 0.27, 0.52]); add(b, 'cap', shell, [0, 0.55, -0.06], [0.86, 0.46, 0.62]); for (const [q, y, z, r] of [[0.35, 0.86, 0.12, 0.15], [-0.4, 0.84, 0, 0.17], [0.05, 0.97, -0.15, 0.17], [0.5, 0.78, -0.25, 0.13], [-0.3, 0.86, -0.34, 0.13]]) add(b, 'crag', m, [q, y, z], [r, r * 0.6, r])
    for (const k of [-1, 1]) {
      const s = k > 0 == (x == 1) ? 1.35 : 0.95, w = group(b, k * 0.86, 0.5, 0.36); chain(b, m, [[k * 0.55, 0.45, 0.2], [k * 0.86, 0.5, 0.38]], 0.12, 0.12, 'pole'); w.scale.setScalar(s); w.rotation.y = -k * 0.5; add(w, 'ball', m, [0, 0, 0.16], [0.22, 0.19, 0.28]); chain(w, m, [[k * 0.09, 0, 0.34], [k * 0.17, 0, 0.55], [k * 0.05, 0, 0.74]], 0.12, 0.08); chain(w, pale, [[-k * 0.09, 0, 0.34], [-k * 0.1, 0, 0.62]], 0.08, 0.06)
      chain(p.head, m, [[k * 0.18, -0.45, 0.32], [k * 0.22, 0, 0.42]], 0.07, 0.06, 'pole'); for (const z of [-0.32, 0.02]) { const l = group(b, k * 0.55, 0.42, z); chain(l, m, [[0, 0, 0], [k * 0.42, 0.1, z * 0.3], [k * 0.62, -0.42, z * 0.5]], 0.09, 0.07); p.legs.push(l) } }
    if (x == 2) for (let i = 0; i < 5; i++) tuft(b, shine('#8fe3f0', 0.6), [Math.sin(i * 1.3) * 0.12, 0.95, Math.cos(i * 1.3) * 0.12 - 0.1], [Math.sin(i * 1.3) * 0.6, 1, Math.cos(i * 1.3) * 0.6], 0.1, i ? 0.35 : 0.55) // crystals on its back
  },
  (p, b, m, x) => { // toadstool
    const stem = mat('#f0dfc4'), gill = mat('#dcb98a'), spot = mat('#fff4dd'), tall = x == 1 ? 1.2 : 0.75, W = x == 1 ? 0.82 : 1; add(b, 'pole', stem, [0, 0.48, 0], [0.5, 0.95, 0.46]); add(b, 'ball', stem, [0, 0.26, 0], [0.52, 0.2, 0.47]); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; tuft(b, i % 2 ? spot : gill, [Math.sin(a) * 0.38, 0.4, Math.cos(a) * 0.35], [Math.sin(a) * 0.7, -1, Math.cos(a) * 0.7], 0.14, 0.26) }
    const c = group(p.head, 0, 0.24, -0.03); c.rotation.x = -0.1; add(c, 'cap', m, [0, 0, 0], [W, tall, W * 0.96]); add(c, 'cone', gill, [0, 0, 0], [W * 0.88, 0.24, W * 0.85], [Math.PI, 0, 0]); for (const [a, y, r] of [[0.45, 0.36, 0.16], [-0.6, 0.55, 0.14], [1.7, 0.45, 0.16], [2.8, 0.5, 0.16], [-1.8, 0.35, 0.15], [-0.1, 0.8, 0.1], [-0.25, 0.16, 0.08]]) { const R = capR(y); add(c, 'ball', spot, [Math.sin(a) * R * W, y * tall, Math.cos(a) * R * W * 0.96], [r, r * 0.85, r * 0.35], [-0.6 * Math.cos(a), a, 0]) }
    for (const k of [-1, 1]) chain(b, stem, [[k * 0.4, 0.5, 0.05], [k * 0.66, 0.38, 0.16], [k * 0.72, 0.52, 0.32]], 0.08, 0.06, 'pole'); if (x == 2) for (const [X, z, r] of [[0.6, -0.2, 0.26], [-0.55, -0.25, 0.2]]) { add(b, 'pole', stem, [X, 0.16, z], [r * 0.4, 0.34, r * 0.4]); add(b, 'cap', m, [X, 0.3, z], [r, r * 0.85, r]) }
  },
  (p, b, m, x) => { // penguin
    const snow = mat('#f4fbff'), beak = mat('#f2a03d'), ice = shine('#a9e4ff', 0.4); add(b, 'ball', m, [0, 0.62, -0.02], [0.58, 0.58, 0.54]); add(b, 'ball', m, [0, 0.98, 0], [0.48, 0.44, 0.45]); add(b, 'ball', snow, [0, 0.55, 0.17], [0.44, 0.48, 0.42]); for (const k of [-1, 1]) add(p.head, 'ball', snow, [k * 0.19, -0.02, 0.3], [0.23, 0.24, 0.17])
    add(p.head, 'cone', beak, [0, -0.12, 0.6], [0.12, 0.34, 0.09], [1.65, 0, 0]); add(p.head, 'cone', beak, [0, -0.2, 0.54], [0.08, 0.2, 0.05], [1.75, 0, 0]); for (let i = 0; i < 3; i++) tuft(b, m, [(i - 1) * 0.12, 0.35, -0.45], [(i - 1) * 0.3, -0.25, -1], 0.12, 0.34); for (const k of [-1, 1]) { tuft(b, m, [k * 0.48, 0.92, 0], [k * 0.75, -1, 0.05], 0.16, 0.72, 'flame'); for (let i = 0; i < 2; i++) tuft(p.head, i ? '#ffd36b' : m, [k * 0.26, 0.24, 0.2], [k * (0.8 - i * 0.2), 0.45 + i * 0.2, -0.7], 0.07, 0.42) }
    if (x == 1) { add(b, 'hoop', '#c8553d', [0, 0.72, 0.03], [0.5, 0.48, 1.1], [1.57, 0, 0]); tuft(b, '#c8553d', [0.24, 0.72, 0.46], [0.15, -1, 0.25], 0.12, 0.42, 'petal') } if (x == 2) for (let i = 0; i < 5; i++) tuft(p.head, ice, [(i - 2) * 0.13, 0.46 - Math.abs(i - 2) * 0.05, -0.05], [(i - 2) * 0.3, 1, -0.2], 0.08, 0.45 - Math.abs(i - 2) * 0.07)
  },
  (p, b, m, x) => { // cloud with wings
    const fluff = mat('#f6f2ff', 0.12), under = mat('#cfc8ea', 0.1); for (const [q, y, z, r] of [[0, 0.78, 0, 0.52], [-0.42, 0.62, 0.05, 0.34], [0.42, 0.62, 0.05, 0.34], [-0.2, 0.6, -0.34, 0.36], [0.24, 0.6, -0.32, 0.34], [0.2, 1.16, -0.08, 0.3], [-0.2, 1.12, -0.12, 0.26], [0.03, 1.36, -0.12, 0.19]]) add(b, 'ball', fluff, [q, y, z], r); for (const [q, z, r] of [[0, 0.1, 0.4], [-0.38, 0, 0.27], [0.38, 0, 0.27], [0, -0.32, 0.3]]) add(b, 'ball', under, [q, 0.46, z], [r, r * 0.7, r])
    for (let i = 0; i < 3; i++) tuft(b, under, [(i - 1) * 0.12, 0.32 - i * 0.02, -0.1 - i * 0.08], [(i - 1) * 0.35, -1, -0.5], 0.17, 0.42, 'flame'); for (const k of [-1, 1]) { const w = plumes(b, k, mat('#ffffff', 0.1), m, 0.5); w.position.set(k * 0.4, 0.75, -0.2); p.wings.push(w); add(p.head, 'ball', '#f7b9c4', [k * 0.36, -0.16, 0.36], [0.09, 0.06, 0.05]) }
    if (x == 1) { const g = group(p.head, 0, 0.86, -0.05); add(g, 'hoop', shine('#ffe08a', 0.8), [0, 0, 0], [0.32, 0.32, 0.4], [1.35, 0, 0]) } if (x == 2) chain(p.head, shine('#ffe08a', 0.9), [[0, -0.6, 0.2], [0.14, -0.72, 0.2], [0.02, -0.76, 0.2], [0.12, -1, 0.2]], 0.07, 0.06)
  },
  (p, b, m, x) => { // little shadow knight
    const robe = mat('#4a4472'), deep = mat('#2f2b4c'), dark = mat('#1b1830'); add(b, 'cone', robe, [0, 0.66, 0], [0.58, 1.25, 0.52]); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; tuft(b, i % 2 ? robe : deep, [Math.sin(a) * 0.45, 0.32, Math.cos(a) * 0.4], [Math.sin(a) * 0.45, -1, Math.cos(a) * 0.45], 0.17, 0.3 + (i % 3) * 0.05) }
    add(b, 'cape', m, [0, 0.98, -0.02], [0.44, 0.27, 0.46]); add(b, 'hoop', gold(), [0, 0.52, 0], [0.4, 0.36, 0.7], [1.57, 0, 0]); for (const k of [-1, 1]) { add(b, 'dome', gold(), [k * 0.38, 0.78, 0.02], [0.2, 0.17, 0.2], [0, 0, -k * 0.35]); chain(b, robe, [[k * 0.4, 0.78, 0.04], [k * 0.52, 0.52, 0.12], [k * 0.5, 0.48, 0.34]], 0.12, 0.1, 'pole'); add(b, 'ball', gold(), [k * 0.5, 0.48, 0.38], 0.1) }
    add(p.head, 'ball', dark, [0, 0.02, 0.08], [0.42, 0.42, 0.4]); add(p.head, 'dome', gold(), [0, 0.12, 0.04], [0.47, 0.44, 0.47]); add(p.head, 'hoop', gold(), [0, 0.13, 0.04], [0.48, 0.48, 0.7], [1.57, 0, 0]); add(p.head, 'box', gold(), [0, 0.02, 0.51], [0.07, 0.3, 0.05]); for (const k of [-1, 1]) add(p.head, 'cone', gold(), [k * 0.38, -0.1, 0.14], [0.13, 0.46, 0.2], [Math.PI, 0, 0]); for (let i = 0; i < 4; i++) tuft(p.head, m, [0, 0.54 - i * i * 0.02, 0.1 - i * 0.12], [0, 1, -0.4 - i * 0.4], 0.24, 0.52 - i * 0.03, 'flame')
    if (x) { add(b, 'tube', '#6b4a30', [0.5, 0.78, 0.42], [0.04, 1.5, 0.04]); add(b, 'cone', gold(), [0.5, 1.68, 0.42], [0.11, 0.36, 0.06]); tuft(b, m, [0.5, 1.44, 0.42], [0.8, -0.35, -0.3], 0.2, 0.42, 'petal') } if (x == 2) { add(b, 'tube', m, [-0.5, 0.5, 0.48], [0.32, 0.08, 0.32], [1.57, 0, 0]); add(b, 'hoop', gold(), [-0.5, 0.5, 0.52], [0.3, 0.3, 0.4]); add(b, 'ball', gold(), [-0.5, 0.5, 0.54], 0.09) }
  },
  (p, b, m, x) => { // living jar
    const rim = mat('#e8d3a8'), arm = mat(ROOT), lid = mat(['#b8443c', '#4f7f95', '#c98f36'][x]); add(b, 'jar', m, [0, 0.14, 0], [1, 1, 0.96]); add(b, 'hoop', rim, [0, 1.34, 0], [0.45, 0.43, 0.7], [1.57, 0, 0]); add(b, 'tube', lid, [0, 1.33, 0], [0.4, 0.08, 0.385]); add(b, 'hoop', rim, [0, 1.38, 0], [0.24, 0.23, 0.3], [1.57, 0, 0]); add(b, 'ball', rim, [0, 1.38, 0], [0.09, 0.05, 0.09])
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; add(b, 'hoop', rim, [Math.sin(a) * 0.615, 0.98, Math.cos(a) * 0.59], [0.07, 0.07, 0.25], [-0.5 * Math.cos(a), a, 0.5 * Math.sin(a)]) } add(b, 'hoop', rim, [0, 0.42, 0], [0.55, 0.53, 0.45], [1.57, 0, 0])
    for (const k of [-1, 1]) { add(b, 'hoop', rim, [k * 0.56, 1.14, 0], [0.15, 0.15, 0.4], [0, 0, 0]); chain(b, arm, [[k * 0.58, 0.86, 0], [k * 0.86, 0.66, 0.1], [k * 0.78, 0.4, 0.38]], 0.14, 0.13, 'pole'); add(b, 'crag', arm, [k * 0.87, 0.66, 0.1], 0.15); add(b, 'crag', arm, [k * 0.77, 0.37, 0.42], [0.17, 0.15, 0.17]); for (let i = -1; i < 2; i++) tuft(b, arm, [k * 0.77 + i * 0.08, 0.35, 0.5], [i * 0.3, -0.3, 1], 0.05, 0.2) } if (x == 1) for (let i = 0; i < 7; i++) tuft(b, MOSS, [Math.sin(i * 0.8 + 2) * 0.42, 1.28, Math.cos(i * 0.8 + 2) * 0.4], [Math.sin(i * 0.8 + 2) * 0.4, -1, Math.cos(i * 0.8 + 2) * 0.4], 0.12, 0.35 + (i % 2) * 0.1)
  },
  (p, b, m, x) => { // jellyfish spirit
    const c = m.color.getStyle(), soft = shine(c, 0.4), lit = shine('#e4f6ff', 0.6); add(b, 'cap', soft, [0, 0.72, 0], [0.74, 0.74, 0.72]); add(b, 'cone', lit, [0, 0.72, 0], [0.62, 0.24, 0.6], [Math.PI, 0, 0]); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; tuft(b, i % 2 ? lit : soft, [Math.sin(a) * 0.68, 0.7, Math.cos(a) * 0.66], [Math.sin(a) * 0.3, -1, Math.cos(a) * 0.3], 0.1, 0.24) } for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.6; add(b, 'ball', lit, [Math.sin(a) * 0.42, 1.24, Math.cos(a) * 0.4], [0.09, 0.05, 0.09]) }
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3, s = Math.sin(a), q = Math.cos(a), l = group(b, s * 0.3, 0.66, q * 0.3), n = 0.8 + (i % 2) * 0.25; chain(l, i % 2 ? lit : soft, [[0, 0, 0], [s * 0.1, -0.22 * n, q * 0.1], [s * 0.08, -0.45 * n, q * 0.08], [s * 0.15, -0.68 * n, q * 0.15], [s * 0.3, -0.9 * n, q * 0.3]], 0.085, 0.05); p.legs.push(l) } if (x) { const g = glow('#cfe8ff', 1.8, 0.3); g.position.y = 0.75; b.add(g) } b.position.y = 0.45
  },
  (p, b, m, x) => { // flower sprout
    const stem = mat('#6f9a55'), leaf = mat('#86b562'), root = mat(ROOT), pale = mat('#ffe6a0'), inner = mat(new T.Color(m.color).lerp(new T.Color('#ffffff'), 0.45).getStyle(), 0.18); chain(b, stem, [[0, 0.12, 0], [0.05, 0.45, -0.04], [0, 0.95, 0]], 0.17, 0.13, 'pole'); add(b, 'ball', stem, [0, 0.2, 0], [0.24, 0.2, 0.24]); add(p.head, 'ball', pale, [0, 0.05, 0.12], [0.42, 0.42, 0.3]); add(p.head, 'ball', stem, [0, 0.05, -0.12], [0.3, 0.3, 0.2])
    const n = 5 + x; for (let i = 0; i < n * 2; i++) { const a = i / n * 3.1416, far = i % 2; tuft(p.head, far ? m : inner, [Math.sin(a) * 0.2, 0.05 + Math.cos(a) * 0.2, far ? -0.08 : 0], [Math.sin(a), Math.cos(a), far ? 0.12 : 0.3], far ? 0.62 : 0.5, far ? 0.88 : 0.66, 'petal') } for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; add(p.head, 'ball', '#e8a93c', [Math.sin(a) * 0.37, 0.05 + Math.cos(a) * 0.37, 0.27], 0.05) }
    for (const k of [-1, 1]) { tuft(b, leaf, [k * 0.1, 0.42, 0], [k, 0.45, 0.35], 0.4, 0.72, 'petal'); tuft(b, leaf, [k * 0.08, 0.28, -0.05], [k * 0.9, 0.1, -0.6], 0.32, 0.55, 'petal'); const l = group(b, k * 0.12, 0.2); for (const [q, z] of [[0.9, 0.5], [0.3, 1], [0.8, -0.5]]) chain(l, root, [[0, 0, 0], [k * q * 0.22, -0.04, z * 0.22], [k * q * 0.36, -0.19, z * 0.36]], 0.09, 0.06); p.legs.push(l) }
  },
  (p, b, m, x) => { // walking bell-house
    const trim = mat('#c9ced6'), roof = mat('#5f7f8f'), dark = mat('#3a4250'), moss = mat(MOSS); add(b, 'box', m, [0, 0.88, 0], [0.86, 0.7, 0.74]); add(b, 'box', trim, [0, 0.52, 0], [1.08, 0.14, 0.96]); add(b, 'box', trim, [0, 1.25, 0], [1.04, 0.11, 0.92]); for (const q of [-1, 1]) for (const z of [-1, 1]) { add(b, 'tube', trim, [q * 0.44, 0.88, z * 0.38], [0.075, 0.68, 0.075]); add(b, 'cone', trim, [q * 0.47, 1.46, z * 0.41], [0.075, 0.34, 0.075]) }
    add(b, 'cone', roof, [0, 1.52, 0], [0.62, 0.46, 0.56], [0, 0.45, 0]); add(b, 'cone', roof, [0, 1.76, 0], [0.4, 0.42, 0.37], [0, 0.45, 0]); add(b, 'ball', gold(), [0, 2, 0], 0.07); for (const q of [-1, 1]) { add(b, 'box', dark, [q * 0.435, 0.88, 0], [0.03, 0.4, 0.26]); add(b, 'box', dark, [q * 0.17, 0.88, -0.38], [0.18, 0.42, 0.03]) } for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, S = Math.sin(a), C = Math.cos(a), f = 1 / Math.max(Math.abs(S), Math.abs(C)); tuft(b, moss, [S * f * 0.52, 0.5, C * f * 0.46], [S * 0.2, -1, C * 0.2], 0.11, 0.2 + (i * 5 % 4) * 0.06) }
    for (const k of [-1, 1]) for (const z of [-1, 1]) { const l = group(b, k * 0.36, 0.46, z * 0.3); add(l, 'crag', trim, [0, -0.12, 0], [0.15, 0.2, 0.16]); add(l, 'crag', trim, [0, -0.36, 0.04], [0.19, 0.12, 0.22], [1, 0, k]); p.legs.push(l) }
    p.tail = group(b, 0, 0.45, 0); add(p.tail, 'jar', gold(), [0, 0.02, 0], [0.32, -0.28, 0.32]); add(p.tail, 'ball', dark, [0, -0.3, 0], 0.07); if (x) { add(b, 'box', trim, [x == 1 ? 0.3 : -0.3, 1.62, -0.12], [0.18, 0.5, 0.18]); add(b, 'box', dark, [x == 1 ? 0.3 : -0.3, 1.88, -0.12], [0.24, 0.07, 0.24]) }
  },
  (p, b, m, x) => { // scholar with a great big stone head
    const stone = mat('#d9d3c4'), old = mat('#b0a894'), red = mat('#a83f3a'), lit = shine('#6fc4ff', 0.8), wood = mat('#6b4a30'); add(b, 'pole', m, [0, 0.44, 0], [0.44, 0.88, 0.4]); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; tuft(b, i % 3 ? m : red, [Math.sin(a) * 0.4, 0.3, Math.cos(a) * 0.36], [Math.sin(a) * 0.3, -1, Math.cos(a) * 0.3], 0.16, 0.3) } add(b, 'hoop', gold(), [0, 0.5, 0], [0.39, 0.36, 0.5], [1.57, 0, 0])
    for (const k of [-1, 1]) { add(b, 'box', red, [k * 0.16, 0.42, 0.37 - 0.02], [0.13, 0.72, 0.06], [-0.13, 0, k * 0.06]); chain(b, m, [[k * 0.28, 0.76, 0], [k * 0.52, 0.56, 0.12], [k * 0.56, 0.58, 0.32]], 0.13, 0.15, 'pole'); add(b, 'ball', '#e8c8a0', [k * 0.57, 0.58, 0.4], 0.08) }
    add(p.head, 'ball', stone, [0, 0.08, 0], [0.54, 0.58, 0.5]); add(p.head, 'crag', stone, [0, -0.3, 0.12], [0.36, 0.24, 0.36]); add(p.head, 'cone', old, [0, 0, 0.54], [0.1, 0.32, 0.12]); add(p.head, 'box', old, [0, -0.27, 0.47], [0.24, 0.05, 0.06]); for (const k of [-1, 1]) { add(p.head, 'box', old, [k * 0.22, 0.2, 0.47], [0.28, 0.07, 0.1], [0, k * 0.35, k * 0.12]); add(p.head, 'ball', old, [k * 0.54, 0, -0.02], [0.07, 0.15, 0.11]) }
    if (x == 2) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; tuft(p.head, i % 2 ? lit : stone, [Math.sin(a) * 0.32, 0.52, Math.cos(a) * 0.3], [Math.sin(a) * 0.4, 1, Math.cos(a) * 0.4], 0.12, i % 2 ? 0.38 : 0.24) } else for (let i = 0; i < 16; i++) { const a = i / 8 * 6.283, up = i > 7; add(p.head, 'ball', (i % 3 ? stone : old), [Math.sin(a) * (up ? 0.25 : 0.42), up ? 0.64 : 0.46, Math.cos(a) * (up ? 0.23 : 0.38)], 0.17) } if (x == 1) for (let i = 0; i < 5; i++) tuft(p.head, old, [(i - 2) * 0.1, -0.4, 0.32], [(i - 2) * 0.15, -1, 0.15], 0.1, 0.42 - Math.abs(i - 2) * 0.07)
    add(b, 'tube', wood, [0.57, 0.68, 0.42], [0.04, 1.34, 0.04]); for (let i = 0; i < 4; i++) tuft(b, lit, [0.57, 1.36, 0.42], [Math.sin(i * 1.57) * (i ? 0.6 : 0), 1, Math.cos(i * 1.57) * (i ? 0.6 : 0)], 0.08, i ? 0.22 : 0.36); for (const k of [-1, 1]) tuft(b, gold(), [0.57, 1.3, 0.42], [k, 0.5, 0], 0.05, 0.22)
  },
  (p, b, m, x) => { // imp with a stone cat's head
    const pale = mat(new T.Color(m.color).lerp(new T.Color('#ffffff'), 0.3).getStyle()), fang = mat('#f3e6c8'); add(b, 'crag', m, [0, 0.5, -0.04], [0.32, 0.36, 0.28]); add(b, 'crag', pale, [0, 0.44, 0.12], [0.22, 0.25, 0.18]); for (let i = 0; i < 4; i++) tuft(b, m, [0, 0.78 - i * 0.14, -0.26], [0, 0.6, -1], 0.08, 0.24)
    add(p.head, 'crag', m, [0, 0.08, 0], [0.54, 0.44, 0.46]); add(p.head, 'crag', pale, [0, -0.17, 0.32], [0.3, 0.17, 0.24]); add(p.head, 'crag', m, [0, 0.27, 0.32], [0.46, 0.09, 0.18]); add(p.head, 'ball', '#2b2630', [0, -0.08, 0.55], [0.08, 0.055, 0.05]); add(p.head, 'box', '#2b2630', [0, -0.24, 0.5], [0.34, 0.035, 0.08])
    for (const k of [-1, 1]) { tuft(p.head, m, [k * 0.34, 0.24, -0.05], [k * 0.5, 1, -0.1], 0.19, 0.66); tuft(p.head, pale, [k * 0.35, 0.28, 0.06], [k * 0.5, 1, -0.08], 0.11, 0.46); for (const [q, up] of [[0.13, -1], [0.21, 1]]) tuft(p.head, fang, [k * q, -0.24, 0.52], [0, up, 0.1], 0.04, 0.16); chain(b, m, [[k * 0.26, 0.7, 0], [k * 0.52, 0.5, 0.06], [k * 0.46, 0.34, 0.32]], 0.1, 0.09, 'pole'); for (let i = -1; i < 2; i++) tuft(b, fang, [k * 0.46 + i * 0.06, 0.32, 0.32], [i * 0.4, -0.5, 1], 0.035, 0.17) }
    p.tail = group(b, 0, 0.35, -0.25); chain(p.tail, m, [[0, 0, 0], [0, -0.05, -0.35], [0, 0.2, -0.62], [0, 0.55, -0.6]], 0.08, 0.05); tuft(p.tail, pale, [0, 0.46, -0.6], [0, 1, 0.1], 0.2, 0.3, 'petal'); if (x) add(p.head, 'hoop', gold(), [0, 0.32, 0], [0.46, 0.4, 0.7], [1.57, 0, 0]); if (x == 2) { add(b, 'tube', '#6b4a30', [0.46, 0.6, 0.38], [0.035, 1.1, 0.035]); for (const k of [-1, 0, 1]) add(b, 'cone', gold(), [0.46 + k * 0.1, 1.28 + (k ? 0 : 0.05), 0.38], [0.035, 0.28, 0.035]); add(b, 'box', gold(), [0.46, 1.14, 0.38], [0.27, 0.05, 0.05]) }
  },
]
// per family: how high the head sits, how far out and apart the eyes are, where a hat goes, and the colour of its feet (0: it needs none)
const FIT = [[0.82, 0.5, 0.21, 0.5, '#7f8578'], [1.0, 0.5, 0.22, 0.12, 0], [0.55, 0.45, 0.2, 0.92, '#dcb98a'], [1.02, 0.42, 0.19, 0.42, '#f2a03d'], [0.85, 0.48, 0.2, 0.62, 0], [0.98, 0.44, 0.17, 0.55, 0], [0.76, 0.64, 0.22, 0.66, ROOT], [0.98, 0.66, 0.22, 0.46, 0], [1.05, 0.4, 0.17, 0.5, 0], [0.9, 0.4, 0.19, 1.05, 0], [1.12, 0.47, 0.21, 0.7, ROOT], [1.0, 0.43, 0.21, 0.42, '#5a5560']]
const EXTRA = [ // worn on the head, whatever the family
  () => {}, () => {},
  h => { for (const k of [-1, 1]) chain(h, '#efe0c0', [[k * 0.2, 0, 0], [k * 0.42, 0.08, 0], [k * 0.5, 0.36, 0.06]], 0.1, 0.07) },
  h => { add(h, 'dome', '#8b98a0', [0, -0.16, 0], [0.48, 0.4, 0.48]); add(h, 'hoop', '#c9a24a', [0, -0.14, 0], [0.48, 0.48, 0.6], [1.57, 0, 0]); for (let i = 0; i < 3; i++) tuft(h, '#c8553d', [0, 0.22 - i * 0.03, 0.06 - i * 0.12], [0, 1, -0.4 - i * 0.4], 0.2, 0.42, 'flame') },
  h => { const c = mat('#5f6fb8'); add(h, 'tube', c, [0, -0.04, 0], [0.6, 0.05, 0.56]); chain(h, c, [[0, -0.05, 0], [0.02, 0.32, -0.02], [0.1, 0.6, -0.08], [0.32, 0.76, -0.16]], 0.38, 0.13); add(h, 'hoop', gold(), [0, 0.05, 0], [0.36, 0.36, 0.6], [1.57, 0, 0]) },
  h => { add(h, 'tube', '#f0e6d0', [0, 0.05, 0], [0.09, 0.3, 0.09]); add(h, 'ball', '#f0e6d0', [0.07, -0.05, 0.04], [0.05, 0.1, 0.05]); add(h, 'tube', gold(), [0, -0.1, 0], [0.18, 0.04, 0.18]); tuft(h, shine('#ffb52e', 1), [0, 0.18, 0], [0, 1, 0], 0.18, 0.32, 'flame') },
  h => { chain(h, MOSS, [[0, -0.1, 0], [0.03, 0.2, 0]], 0.05, 0.05, 'pole'); for (const k of [-1, 1]) tuft(h, '#a9cf62', [0.03, 0.18, 0], [k, 0.6, 0.2], 0.26, 0.4, 'petal') },
]
export function puff(r, look) {
  const p = base(), f = look.kind, [hy, ez, ex, top, feet] = FIT[f], b = group(p.body), m = mat(look.color || PUFF[f]); p.head = group(b, 0, hy)
  KIND[f](p, b, m, look.hat % 3); b.scale.set(look.wide * (f == 1 ? 0.8 : 1), look.tall, f == 1 ? 0.9 : 1)
  if (look.eyes == 2) eyes(p.head, ex, 0, ez, ex * 0.62, look.glare); else for (const [x, y, q] of look.eyes == 1 ? [[0, 0, 0.23]] : [[-0.26, -0.03, 0.12], [0, 0.12, 0.13], [0.26, -0.03, 0.12]]) { add(p.head, 'ball', shine(look.glare), [x, y, ez], [q, q * 1.1, q * 0.6]); add(p.head, 'ball', mat('#17202b'), [x, y, ez + q * 0.45], [q * 0.45, q * 0.6, q * 0.3]) }
  if (feet) for (const k of [-1, 1]) { const l = group(b, k * 0.26, 0.2); add(l, 'ball', feet, [0, -0.1, 0.08], [0.18, 0.12, 0.25]); for (const t of [-1, 0, 1]) add(l, 'ball', feet, [t * 0.1, -0.13, 0.3 - Math.abs(t) * 0.04], [0.07, 0.07, 0.09]); p.legs.push(l) }
  EXTRA[look.extra](group(p.head, 0, top))
  p.root.traverse(o => { if (o.isMesh) o.castShadow = false }); b.children.find(o => o.isMesh).castShadow = true // just the body: cheap shadows for big crowds
  return fuse(p)
}
