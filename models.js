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
function wing(to, side, c, c2, s = 1) {
  const w = group(to); w.userData.side = side
  for (let i = 0; i < 5; i++) add(w, 'cone', i % 2 ? c2 : c, [side * (0.8 + i * 0.42) * s, (1 - i * 0.28) * s, 0], [0.28 * s, (2.5 - i * 0.22) * s, 0.09 * s], [0, 0, -side * (0.5 + i * 0.27)])
  return w
}
// a leathery wing: a bony arm with skin stretched between three long fingers
const TIPS = [[0, 0], [1.1, 1.25], [2.9, 1.1], [2.35, 0.35], [2.5, -0.35], [1.6, -0.15], [1.35, -0.85], [0.7, -0.35], [0, -0.7]]
{ const v = []; for (let i = 1; i < TIPS.length - 1; i++) for (const [x, y] of [TIPS[0], TIPS[i], TIPS[i + 1]]) v.push(x, y, 0); geos.skin = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(v, 3)); geos.skin.computeVertexNormals() }
function batWing(to, side, bone, skin, s) {
  const w = group(to); w.userData.side = side; w.userData.flap = 1; add(w, 'skin', skin, [0, 0, 0], [side * s, s, s])
  const stick = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); add(w, 'tube', bone, [side * s * (a[0] + dx / 2), s * (a[1] + dy / 2), 0], [0.075 * s, l * s, 0.075 * s], [0, 0, -side * Math.atan2(dx, dy)]) }
  stick(TIPS[0], TIPS[1]); for (const k of [2, 4, 6]) stick(TIPS[1], TIPS[k]); add(w, 'cone', '#ffffff', [side * s * 1.1, s * 1.42, 0], [0.07, 0.35, 0.07]); return w
}
// a lick of flame: a teardrop with a bend in it, standing on its fat end
// a mushroom cap: a bell with a rim that curls under. capR: how wide it is at height y
const CAP = [[0.9, -0.1], [1, -0.06], [0.98, 0.06], [0.88, 0.28], [0.7, 0.55], [0.45, 0.82], [0.2, 0.96], [0, 1]], capR = y => { const i = CAP.findIndex((q, n) => n > 1 && q[1] >= y), [a, b] = [CAP[i - 1], CAP[i]]; return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) }
geos.cap = new T.LatheGeometry(CAP.map(q => new T.Vector2(...q)), 14)
{ const g = geos.flame = new T.LatheGeometry([[0, 0], [0.38, 0.1], [0.5, 0.26], [0.36, 0.5], [0.18, 0.75], [0, 1]].map(q => new T.Vector2(...q)), 7), q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setX(i, q.getX(i) + 0.3 * Math.sin(q.getY(i) * 4.2) * q.getY(i)); g.computeVertexNormals() }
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
const later = (p, n, o) => { p.grow[n].push(o); return o }

export function knight() { // a small kid in a tunic with a stick, who finds armor along the way
  const p = base(), b = p.body, steel = mat('#a9b8c4', 0, 0.55), dark = mat('#4b6072', 0, 0.3), golden = mat('#f0b93a', 0.22, 0.6), skin = mat('#e8b48c'), wood = mat('#8a5f3a')
  const piece = [[], [], [], []], bare = [[], [], [], []] // boots, chestplate, gloves, helmet
  const on = (k, o, plain) => { o.userData.plain = plain; piece[k].push(o); return o }, off = (k, o) => { bare[k].push(o); return o }
  for (const k of [-1, 1]) {
    const l = group(b, k * 0.17, 0.42); add(l, 'tube', '#5b6b52', [0, -0.18, 0], [0.11, 0.38, 0.11]); p.legs.push(l)
    on(0, add(l, 'ball', steel, [0, -0.33, 0.06], [0.17, 0.13, 0.23])); on(0, add(l, 'tube', steel, [0, -0.2, 0], [0.14, 0.2, 0.14])); off(0, add(l, 'ball', skin, [0, -0.36, 0.05], [0.11, 0.08, 0.17]))
  }
  p.tunic = add(b, 'pole', '#9a7448', [0, 0.62, 0], [0.34, 0.55, 0.29]); add(b, 'hoop', mat('#5d4327'), [0, 0.52, 0], [0.32, 0.29, 0.5], [Math.PI / 2, 0, 0])
  on(1, add(b, 'ball', steel, [0, 0.72, 0.02], [0.36, 0.28, 0.32])); on(1, add(b, 'hoop', gold(), [0, 0.52, 0], [0.34, 0.31, 0.6], [Math.PI / 2, 0, 0]), 1)
  p.head = group(b, 0, 0.92); const h = p.head; p.eyes = [] // they squeeze shut when something hurts
  off(3, add(h, 'ball', skin, [0, 0.34, 0], [0.42, 0.41, 0.4])); off(3, add(h, 'ball', '#6b3f22', [0, 0.48, -0.09], [0.45, 0.36, 0.41])); off(3, add(h, 'cone', '#6b3f22', [0.05, 0.88, -0.05], [0.13, 0.28, 0.13], [0, 0, -0.4]))
  for (const k of [-1, 1]) { p.eyes.push(off(3, add(h, 'ball', '#2a1c14', [k * 0.15, 0.32, 0.38], [0.06, 0.08, 0.04]))); off(3, add(h, 'ball', skin, [k * 0.42, 0.32, 0], 0.09)) }
  on(3, add(h, 'ball', steel, [0, 0.36, 0], [0.47, 0.46, 0.46])); on(3, add(h, 'box', mat('#131c26'), [0, 0.33, 0.36], [0.56, 0.2, 0.2]), 1); on(3, add(h, 'box', gold(), [0, 0.52, 0.02], [0.07, 0.62, 0.92]), 1)
  for (const k of [-1, 1]) p.eyes.push(on(3, add(h, 'ball', shine('#ffd98a', 2), [k * 0.13, 0.33, 0.47], [0.065, 0.085, 0.04]), 1))
  p.mouth = group(h) // a smile, and one cut into the helmet
  for (const [put, y, z, m] of [[off, 0.16, 0.36, '#7a3526'], [on, 0.12, 0.4, '#131c26']]) { put(3, add(p.mouth, 'box', m, [0, y, z], [0.12, 0.035, 0.04]), 1); for (const k of [-1, 1]) put(3, add(p.mouth, 'box', m, [k * 0.085, y + 0.022, z - 0.012], [0.09, 0.035, 0.04], [0, k * 0.25, k * 0.6]), 1) }
  p.ow = group(h); p.ow.visible = false // a big "> <" face, and an open mouth
  for (const k of [-1, 1]) for (const j of [-1, 1]) { off(3, add(p.ow, 'box', '#2a1c14', [k * 0.18, 0.33 + j * 0.045, 0.42], [0.2, 0.05, 0.05], [0, 0, k * j * 0.5])); on(3, add(p.ow, 'box', shine('#ffd98a', 2), [k * 0.15, 0.33 + j * 0.04, 0.48], [0.17, 0.045, 0.04], [0, 0, k * j * 0.5]), 1) }
  off(3, add(p.ow, 'ball', '#5a2018', [0, 0.14, 0.36], [0.1, 0.09, 0.05])); on(3, add(p.ow, 'ball', '#131c26', [0, 0.11, 0.4], [0.09, 0.07, 0.05]), 1)
  p.plume = add(h, 'cone', '#e2703a', [0, 0.92, -0.16], [0.13, 0.5, 0.2], [-0.5, 0, 0])
  for (const k of [-1, 1]) {
    const a = group(b, k * 0.36, 0.82); add(a, 'tube', skin, [0, -0.2, 0], [0.08, 0.35, 0.08]); off(2, add(a, 'ball', skin, [0, -0.38, 0], 0.095)); p[k > 0 ? 'armL' : 'armR'] = a
    off(1, add(a, 'ball', '#9a7448', [-k * 0.03, -0.01, 0], [0.18, 0.15, 0.17])); off(1, add(a, 'pole', '#9a7448', [k * 0.01, -0.12, 0], [0.14, 0.2, 0.14])) // a sleeve
    on(1, add(a, 'ball', steel, [k * 0.03, 0.03, 0], [0.22, 0.17, 0.22])); on(1, add(a, 'ball', steel, [k * 0.05, -0.09, 0], [0.17, 0.12, 0.18])); on(1, add(a, 'hoop', gold(), [k * 0.04, -0.02, 0], [0.2, 0.2, 0.35], [Math.PI / 2, k * 0.25, 0]), 1) // a shoulder plate, in two layers
    on(2, add(a, 'ball', steel, [0, -0.38, 0], 0.13)); on(2, add(a, 'pole', steel, [0, -0.25, 0], [0.13, 0.2, 0.13], [Math.PI, 0, 0]))
  }
  p.sword = group(p.armR, 0, -0.38, 0); const stick = add(p.sword, 'pole', wood, [0, 0, 0.35], [0.05, 0.85, 0.05], [Math.PI / 2, 0, 0])
  p.held = group(p.sword); p.held.scale.setScalar(1.35); p.held.rotation.x = -0.75
  p.cape = group(b, 0, 0.86, -0.24); p.capeMesh = add(p.cape, 'pole', '#b8402f', [0, -0.36, -0.04], [0.4, 0.75, 0.07])
  p.ember = group(p.root, 0.65, 1.55, -0.1); add(p.ember, 'ball', shine('#ffb347', 2.2), [0, 0, 0], 0.09); p.ember.add(glow('#ff9a3c', 1.1))
  // rewards from the five bosses
  p.shield = group(p.armL, 0.12, -0.3, 0.1); add(p.shield, 'tube', mat('#9fdcf5', 0.25, 0.2), [0, 0, 0], [0.34, 0.07, 0.34], [0, 0, Math.PI / 2]); add(p.shield, 'ball', '#ffffff', [0.05, 0, 0], 0.1)
  p.horns = group(h, 0, 0.55); for (const k of [-1, 1]) { add(p.horns, 'cone', mat('#dce9ff', 0.4), [k * 0.5, 0.12, 0], [0.11, 0.5, 0.11], [0, 0, -k * 0.75]) }
  p.crown = crown(h, 0.72, 0.3, 6, shine('#ffe08a', 0.7), 0.25)
  p.gear = (g, armor, w) => { // g: boss rewards. armor: 1 to 4 steel pieces, 5 to 8 the golden ones. w: weapon
    piece.forEach((set, k) => { for (const o of set) { o.visible = armor > k; if (!o.userData.plain) o.material = armor > k + 4 ? golden : steel } for (const o of bare[k]) o.visible = armor <= k })
    p.tunic.material = mat(armor > 1 ? '#2f6f73' : '#9a7448'); p.cape.visible = armor > 1 || !!g[0]; p.capeMesh.material = mat(g[0] ? '#4f9a4a' : '#b8402f', g[0] ? 0.15 : 0)
    stick.visible = !w; p.held.clear(); if (w) p.held.add(weapon(w))
    p.horns.visible = !!g[1]; p.shield.visible = !!g[3]; p.crown.visible = !!g[4]; p.plume.visible = armor > 3 && !g[4]
  }
  return p
}
export function weapon({ type, color }) { // held by the bottom, pointing along z
  const g = new T.Group(), c = mat(color, 0.45, 0.2), wood = '#6b4a30', turn = [Math.PI / 2, 0, 0], pole = l => add(g, 'tube', wood, [0, 0, l / 2 - 0.1], [0.05, l, 0.05], turn)
  if (type == 'SWORD') { add(g, 'box', c, [0, 0, 0.68], [0.17, 0.06, 1.1]); add(g, 'cone', c, [0, 0, 1.3], [0.1, 0.2, 0.04], turn); add(g, 'box', gold(), [0, 0, 0.12], [0.42, 0.1, 0.1]) }
  if (type == 'HAMMER') { pole(1.1); add(g, 'box', c, [0, 0, 1], [0.38, 0.72, 0.38]); for (const k of [-1, 1]) add(g, 'box', gold(), [0, k * 0.3, 1], [0.42, 0.08, 0.42]) }
  if (type == 'AXE') { pole(1.2); for (const k of [-1, 1]) add(g, 'cone', c, [0, k * 0.24, 0.92], [0.09, 0.42, 0.38], [k < 0 ? 0 : Math.PI, 0, 0]); add(g, 'ball', gold(), [0, 0, 1.13], 0.09) }
  if (type == 'SPEAR') { pole(1.6); add(g, 'cone', c, [0, 0, 1.7], [0.16, 0.55, 0.07], turn); add(g, 'ball', gold(), [0, 0, 1.42], 0.1) }
  if (type == 'WAND') { pole(0.9); for (let i = 0; i < 5; i++) { const a = i * 1.2566; add(g, 'cone', c, [Math.sin(a) * 0.16, 0, 1 + Math.cos(a) * 0.16], [0.12, 0.3, 0.08], [Math.PI / 2, 0, -a]) } const l = glow(color, 1, 0.6); l.position.z = 1; g.add(l) }
  if (type == 'LOLLIPOP') { add(g, 'tube', '#ffffff', [0, 0, 0.4], [0.045, 1, 0.045], turn); add(g, 'tube', c, [0, 0, 1.1], [0.36, 0.13, 0.36], [0, 0, Math.PI / 2]); for (const k of [-1, 1]) add(g, 'hoop', '#ffffff', [k * 0.06, 0, 1.1], [0.2, 0.2, 0.3], [0, Math.PI / 2, 0]) }
  return g
}
export function armorPiece(k) { // one piece on its own, for floating out of a chest
  const g = new T.Group(), m = mat('#a9b8c4', 0.1, 0.55), parts = []
  const a = (...q) => parts.push(add(g, ...q))
  if (k == 0) for (const s of [-1, 1]) { a('ball', m, [s * 0.24, -0.15, 0.08], [0.2, 0.15, 0.29]); a('tube', m, [s * 0.24, 0.08, -0.03], [0.16, 0.36, 0.16]) }
  if (k == 1) { a('ball', m, [0, 0, 0], [0.42, 0.42, 0.3]); for (const s of [-1, 1]) a('ball', m, [s * 0.42, 0.26, 0], 0.18) }
  if (k == 2) for (const s of [-1, 1]) { a('ball', m, [s * 0.25, 0.12, 0], 0.18); a('pole', m, [s * 0.25, -0.12, 0], [0.18, 0.28, 0.18]) }
  if (k == 3) { a('ball', m, [0, 0, 0], 0.45); add(g, 'box', '#131c26', [0, -0.03, 0.35], [0.55, 0.18, 0.2]); add(g, 'cone', '#e2703a', [0, 0.55, -0.1], [0.12, 0.45, 0.18]) }
  g.shiny = yes => { for (const o of parts) o.material = yes ? mat('#f0b93a', 0.4, 0.5) : m }
  return g
}

function biped(o) { // about 4 tall
  const p = base(), b = p.body, m = o.m, m2 = o.m2, S = o.shape || 'rock', w = o.wide || 1
  for (const k of [-1, 1]) { const l = group(b, k * 0.5 * w, 1); add(l, 'pole', m2, [0, -0.45, 0], [0.32, 0.95, 0.34]); add(l, S, m, [0, -0.8, 0.14], [0.42, 0.26, 0.55]); p.legs.push(l) }
  add(b, S, m, [0, 1.8, 0], [1.05 * w, 1.1, 0.85]); add(b, S, m2, [0, 1.65, 0.38], [0.7 * w, 0.75, 0.6])
  for (const k of [-1, 1]) { const a = group(b, k * 1.12 * w, 2.4); add(a, S, m, [0, 0, 0], 0.48); add(a, 'pole', m2, [0, -0.62, 0], [0.27, 1, 0.27]); add(a, S, m, [0, -1.3, 0.05], [0.46, 0.5, 0.46]); p[k > 0 ? 'armL' : 'armR'] = a }
  p.head = group(b, 0, 2.95, 0.15); add(p.head, S, m, [0, 0.25, 0], [0.66, 0.6, 0.6]); eyes(p.head, 0.26, 0.28, 0.5, 0.15, o.eye || '#ffe9a8')
  return p
}
function quad(o) { // about 3 tall
  const p = base(), b = p.body, m = o.m, m2 = o.m2; p.quad = true
  add(b, 'ball', m, [0, 1.75, -0.1], [0.78, 0.82, 1.45]); add(b, 'ball', m2, [0, 1.8, 0.75], [0.82, 0.9, 0.75])
  for (const z of [0.85, -1]) for (const k of [-1, 1]) { const l = group(b, k * 0.48, 1.5, z); add(l, 'pole', m, [0, -0.65, 0], [0.24, 1.35, 0.26]); add(l, 'ball', o.paw || m2, [0, -1.36, 0.1], [0.27, 0.16, 0.34]); p.legs.push(l) }
  add(b, 'pole', m, [0, 2.35, 1.2], [0.45, 1.1, 0.45], [0.55, 0, 0])
  p.head = group(b, 0, 2.95, 1.55); add(p.head, 'ball', m, [0, 0, 0], [0.58, 0.54, 0.6]); add(p.head, 'ball', m2, [0, -0.14, 0.6], [0.3, 0.25, 0.48]); add(p.head, 'ball', '#1d2530', [0, -0.02, 1.03], [0.12, 0.09, 0.08])
  eyes(p.head, 0.28, 0.14, 0.46, 0.14, o.eye || '#ffe9a8')
  if (o.ears) for (const k of [-1, 1]) add(p.head, 'cone', m, [k * 0.35, 0.6, -0.05], [0.17, 0.6, 0.12], [0, 0, -k * 0.2])
  p.tail = group(b, 0, 2, -1.4); return p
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
export function form(p, v, at, reach = 1, rim = '#ffffff') { // v: 0 round one, 1 round two, 2 round three; in between is mid-change, spreading from at
  for (const m of p.skins || []) { const { looks: L, u } = m.userData, i = Math.min(Math.floor(v), L.length - 1), f = v - Math.floor(v); u.uA.value.copy(L[i]); u.uB.value.copy(L[Math.min(i + 1, L.length - 1)]); u.uR.value = f ? f * reach : -9; if (f && at) { u.uAt.value.copy(at); u.uRim.value.set(rim) } }
  p.morph?.(v)
}
// How each big boss changes, for rounds two and three. at: where on the body it starts. shed: what breaks off. prop: a moon to swallow, a sword to draw. start: when.
export const CHANGE = {
  giant: [{ at: [0, 1.7, 1], rim: '#ffa030', shed: '#8f948c' }, { at: [0, 0, 0], rim: '#fff0a0', shed: '#3b302e' }],
  wolf: [{ at: [0, 1.8, 1.2], rim: '#d8ecff', prop: 'moon', start: 3 }, { at: [0, 2.5, -0.3], rim: '#ffffff' }],
  stag: [{ at: [0, 5.4, 1.5], rim: '#ffb52e' }, { at: [0, 0, 0.4], rim: '#fff0a0', shed: '#3a2622' }],
  dragon: [{ at: [0, 1.8, 1], rim: '#8fe6ff', shed: '#cdeefc' }, { at: [0, 1.6, -3.5], rim: '#ffffff', reach: 8.5 }],
  lion: [{ at: [0, 2.7, 1.3], rim: '#ffd050' }, { at: [0, 1.7, -1.8], rim: '#ffc890' }],
  king: [{ at: [0, 3, -0.6], rim: '#e58cff', shed: '#66629a' }, { at: [0, 2.9, 0.5], rim: '#fff0a0', prop: 'sword', start: 2 }],
}
export function grown(p, n, q) { // q: 0 to 1. The new parts of round n sprout one after another
  p.bits[n].forEach(([o, at]) => { const x = Math.max(0, Math.min(1, (q - at * 0.65) / 0.35)), e = x * x * (3 - 2 * x); o.visible = x > 0; o.scale.copy(o.userData.full).multiplyScalar(Math.max(0.001, e + 0.16 * Math.sin(Math.PI * x))) })
}
export const blade = () => { const g = new T.Group(); add(g, 'box', shine('#ffe9a0', 1.1), [0, 1.1, 0], [0.26, 2.2, 0.09]); add(g, 'box', gold(), [0, 0, 0], [0.95, 0.16, 0.18]); add(g, 'tube', '#6b4a30', [0, -0.3, 0], [0.09, 0.55, 0.09]); g.add(glow('#ffd76a', 3.4, 0.5)); return g }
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
    for (let i = -1; i < 2; i++) { add(b, 'box', iron, [i * 0.26, 1.78 - Math.abs(i) * 0.06, 0.77], [0.09, 1.38 - Math.abs(i) * 0.14, 0.07]); add(b, 'cone', iron, [i * 0.26, 1.04, 0.77], [0.08, 0.2, 0.06], [Math.PI, 0, 0]) } for (const y of [1.4, 1.75, 2.1]) add(b, 'box', iron, [0, y, 0.76], [0.84, 0.08, 0.06])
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
    p.root.traverse(o => { if (o.isMesh && Math.max(...o.scale) < 0.5) o.castShadow = false }); return fuse(p)
  },
  crab() { const p = base(), b = p.body, m = mat('#d9694f'), m2 = mat('#f0a273'); add(b, 'ball', m, [0, 1.35, 0], [1.75, 0.95, 1.2]); add(b, 'ball', m2, [0, 1.1, 0.35], [1.4, 0.65, 1])
    for (let i = 0; i < 6; i++) { const k = i % 2 ? 1 : -1, l = group(b, k * 1.35, 1.1, (i >> 1) * 0.7 - 0.8); add(l, 'pole', m, [k * 0.45, -0.45, 0], [0.16, 1.25, 0.16], [0, 0, k * 0.7]); p.legs.push(l) }
    for (const k of [-1, 1]) { const a = group(b, k * 1.5, 1.6, 0.6); add(a, 'pole', m, [k * 0.25, -0.35, 0.25], [0.2, 0.9, 0.2], [0.5, 0, k * 0.5]); add(a, 'ball', m, [k * 0.45, -0.75, 0.65], [0.6, 0.5, 0.72]); add(a, 'cone', m2, [k * 0.25, -0.75, 1.35], [0.24, 0.8, 0.24], [1.57, 0, 0]); add(a, 'cone', m2, [k * 0.7, -0.75, 1.35], [0.24, 0.8, 0.24], [1.57, 0, 0]); p[k > 0 ? 'armL' : 'armR'] = a }
    p.head = group(b, 0, 2.5, 0.5); for (const k of [-1, 1]) add(p.head, 'tube', m, [k * 0.45, -0.3, 0], [0.09, 0.7, 0.09]); eyes(p.head, 0.45, 0.15, 0.1, 0.27, '#fff3c9')
    for (let i = 0; i < 5; i++) add(b, 'cone', shine('#8fe3e0', 0.6), [(i - 2) * 0.5, 2.2, -0.3], [0.2, 0.7 - Math.abs(i - 2) * 0.12, 0.2]); return p },
  mushroom() { // an old forest king: one huge drooping cap on a squat stalk, roots for feet, long thin arms
    const p = base(), b = p.body, m = mat('#f2d9a6', 0.16), m2 = mat('#d3ae74', 0.12), red = mat('#c23f34'), spot = mat('#fff1d6'), gill = mat('#f3c98c', 0.3), root = mat('#ad8653', 0.08), wood = mat('#6b4a30'), moss = mat('#7f9a4a'), lit = shine('#ffb648', 0.8)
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
    const h = p.head = group(b, 0, 2.35, 0.05); add(h, 'ball', m, [0, 0.12, 0], [0.74, 0.62, 0.68]); eyes(h, 0.27, 0.2, 0.62, 0.17, '#fff3c9'); add(h, 'ball', '#e3a47c', [0, 0, 0.78], [0.17, 0.15, 0.17])
    for (const k of [-1, 1]) { tuft(h, spot, [k * 0.08, 0.42, 0.66], [k, 0.3, -0.05], 0.09, 0.5); tuft(h, spot, [k * 0.06, -0.13, 0.74], [k, -0.45, 0.05], 0.12, 0.55) } for (let i = -2; i < 3; i++) tuft(h, spot, [i * 0.14, -0.25, 0.62 - Math.abs(i) * 0.04], [i * 0.12, -1, 0.18], 0.16, 1 - Math.abs(i) * 0.2)
    // the cap, with glowing gills under it, moss hanging from the rim, and a crown on top
    const c = group(h, 0, 0.62, -0.08); c.rotation.x = -0.14; add(c, 'cap', red, [0, 0, 0], [1.95, 1.5, 1.85]); add(c, 'cone', gill, [0, -0.02, 0], [1.72, 0.5, 1.62], [Math.PI, 0, 0]); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; add(c, 'box', m2, [Math.sin(a) * 1.1, -0.02, Math.cos(a) * 1.04], [0.04, 0.2, 1], [0, a, 0]) }
    for (const [a, y, r] of [[0.35, 0.42, 0.3], [-0.55, 0.62, 0.24], [1.25, 0.5, 0.26], [2.1, 0.34, 0.3], [2.9, 0.62, 0.25], [-1.45, 0.36, 0.3], [-2.3, 0.55, 0.26], [0.75, 0.86, 0.17], [-0.1, 0.24, 0.15], [-1, 0.2, 0.16]]) { const R = capR(y); add(c, 'ball', spot, [Math.sin(a) * R * 1.95, y * 1.5, Math.cos(a) * R * 1.85], [r, r * 0.9, r * 0.35], [-0.6 * Math.cos(a), a, 0]) }
    for (const a of [1.2, 1.55, 1.95, 2.5, 3.1, -1.25, -1.7, -2.05, -2.6]) for (const [t, n] of [[-0.05, 0.26], [0.05, 0.4], [0.14, 0.2]]) add(c, 'ball', moss, [Math.sin(a + t) * 1.8, 0.02 - n * 0.7, Math.cos(a + t) * 1.7], [0.075, n, 0.05], [0, a, 0])
    crown(c, 1.32, 0.62, 8)
    // a crooked staff with a lantern mushroom
    const w = p.pole = group(p.armR, -1, -0.92, 0.8); add(w, 'tube', wood, [0, -0.1, 0], [0.085, 1.7, 0.085], [0, 0, 0.06]); add(w, 'tube', wood, [-0.12, 1.2, 0], [0.075, 1.1, 0.075], [0, 0, 0.13]); add(w, 'cap', lit, [-0.2, 1.72, 0], [0.42, 0.42, 0.42]); add(w, 'cone', gill, [-0.2, 1.7, 0], [0.34, 0.16, 0.34], [Math.PI, 0, 0]); const g = glow('#ffc46a', 1.7, 0.45); g.position.set(-0.2, 1.8, 0); w.add(g); tuft(w, wood, [-0.06, 0.9, 0], [1, 0.8, 0], 0.06, 0.4)
    p.root.traverse(o => { if (o.isMesh && Math.max(...o.scale) < 0.5) o.castShadow = false }); return fuse(p)
  },
  troll() { const ice = mat('#a9dcf2', 0.12), p = biped({ m: mat('#dcebf4'), m2: mat('#7fa9c9'), shape: 'rock', wide: 1.15, eye: '#c9f6ff' }); for (const k of [-1, 1]) { add(p.head, 'cone', ice, [k * 0.5, 0.8, 0], [0.17, 0.8, 0.17], [0, 0, -k * 0.6]); add(p.head, 'cone', '#ffffff', [k * 0.2, -0.1, 0.6], [0.07, 0.25, 0.07]) } for (let i = 0; i < 5; i++) add(p.body, 'cone', ice, [(i - 2) * 0.4, 2.9, -0.45], [0.2, 0.9, 0.2], [-0.4, 0, -(i - 2) * 0.2]); add(group(p.armR, 0, -1.4, 0.3), 'rock', ice, [0, 0, 0.7], [0.5, 0.5, 1.1]); return p },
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
    p.root.traverse(o => { if (o.isMesh && Math.max(...o.scale) < 0.5) o.castShadow = false }); return fuse(p)
  },
  giant() { // stone, then lava, then gold
    const st = skin(['#8f948c'], ['#3b302e'], ['#e0a93c', 0.22]), in_ = skin(['#6c7069'], ['#ff6a1f', 0.95], ['#fff0b8', 0.75]), moss = skin(['#6f8a4e'], ['#ff9a2e', 0.8], ['#8fc45a', 0.15]), p = biped({ m: st, m2: in_, wide: 1.12 }); p.skins = [st, in_, moss]
    add(p.body, 'rock', moss, [0, 2.65, -0.2], [1.15, 0.4, 0.8]); add(p.head, 'rock', moss, [0, 0.75, -0.05], [0.62, 0.25, 0.55]); for (const k of [-1, 1]) add(p[k > 0 ? 'armL' : 'armR'], 'rock', moss, [0, 0.35, 0], [0.45, 0.22, 0.45])
    const lava = shine('#ff7a22', 1.1), dark = mat('#2f2624')
    for (const k of [-1, 1]) { // volcano shoulders and blazing fists
      const a = later(p, 0, group(p[k > 0 ? 'armL' : 'armR'])); for (const [x, y, z, s, r] of [[0.1, 0.75, 0, 1, 0.15], [0.45, 0.55, 0.1, 0.75, 0.7], [0.1, 0.6, -0.4, 0.7, 0.1]]) { add(a, 'cone', dark, [k * x, y, z], [0.3 * s, 1.1 * s, 0.3 * s], [z, 0, -k * r]); add(a, 'cone', lava, [k * (x + r * 0.3 * s), y + 0.4 * s, z * 1.2], [0.13 * s, 0.5 * s, 0.13 * s], [z, 0, -k * r]) }
      add(a, 'rock', lava, [0, -1.35, 0.05], [0.6, 0.62, 0.6]); for (let i = 0; i < 3; i++) add(a, 'rock', dark, [k * (0.4 - i * 0.05), -1.25 - i * 0.18, 0.35 - i * 0.35], 0.24); const g = glow('#ff7a22', 2.4, 0.5); g.position.y = -1.35; a.add(g)
    }
    const eye = later(p, 0, group(p.body, 0, 1.72, 0.98)); add(eye, 'ball', dark, [0, 0, -0.08], [0.66, 0.5, 0.2]); add(eye, 'ball', shine('#ffd23f', 1.3), [0, 0, 0], [0.52, 0.38, 0.2]); add(eye, 'ball', shine('#ff4a12', 1), [0, 0, 0.12], [0.24, 0.3, 0.12]); add(eye, 'ball', '#1d0f0a', [0, 0, 0.21], [0.09, 0.22, 0.06]); eye.add(glow('#ff8a2a', 2.6, 0.55)); p.belly = eye
    const back = later(p, 0, group(p.body, 0, 2.5, -0.75)); for (let i = 0; i < 5; i++) add(back, 'cone', i % 2 ? lava : dark, [(i - 2) * 0.42, 0.45 - Math.abs(i - 2) * 0.12, 0], [0.24, 1.5 - Math.abs(i - 2) * 0.25, 0.24], [-0.45, 0, -(i - 2) * 0.25])
    const tr = later(p, 1, group(p.head, 0, 0.8)); add(tr, 'pole', '#7a5a34', [0, 0.5, 0], [0.22, 1.2, 0.22]); for (let i = 0; i < 9; i++) add(tr, 'ball', shine(i % 2 ? '#f3bd4c' : '#ffe08a', 0.5), [Math.sin(i * 0.7) * (i < 7 ? 0.95 : 0.3), 1.3 + (i % 3) * 0.32, Math.cos(i * 0.7) * (i < 7 ? 0.95 : 0.3)], 0.6)
    circling(p, 1.9, 2.7, 7, (g, i) => add(g, 'rock', i % 2 ? shine('#ffd36b', 0.7) : st, [0, 0, 0], 0.27 + (i % 3) * 0.08))
    return p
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
    p.morph = v => { horns.visible = v > 0 && v < 2 }
    return fuse(p)
  },
  stag() { // a stag, then a beast of embers, then a walking golden tree
    const m = skin(['#a8643a'], ['#5a352b', 0.12], ['#a9762f', 0.12]), m2 = skin(['#ecd3a8'], ['#ff7a22', 0.7], ['#ffd76a', 0.45]), back = skin(['#6f3f26'], ['#35201c', 0.08], ['#7a5230', 0.1]), hoof = skin(['#4a3322'], ['#ff9a2e', 0.8], ['#7a5230'])
    const p = base(), b = p.body, horn = mat('#d8b878', 0.1), coal = mat('#2f2220'), bark = mat('#7a5230'), fire = [shine('#ff5a14', 0.8), shine('#ff9a26', 0.85), shine('#ffc84a', 0.8)], leaf = [shine('#e89a2a', 0.35), shine('#ffc84a', 0.4), shine('#d9731f', 0.3)]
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
    for (const k of [-1, 1]) { add(h, 'ball', m, [k * 0.58, 0.14, -0.12], [0.36, 0.1, 0.17], [0, k * 0.35, k * 0.25]); add(h, 'ball', m2, [k * 0.6, 0.15, -0.06], [0.24, 0.06, 0.11], [0, k * 0.35, k * 0.25]) }
    p.tail = group(b, 0, 3, -1.72); tuft(p.tail, m2, [0, -0.1, 0], [0, 0.5, -1], 0.2, 0.6); tuft(p.tail, m, [0, 0.02, 0.02], [0, 0.8, -1], 0.17, 0.5)
    // antlers: a curved beam with tines, [from, to] in x, y. tip(group, x, y, i) dresses the end of each tine
    const BEAM = [[0.1, 0], [0.5, 0.45], [1, 0.95], [1.3, 1.6], [1.2, 2.3]], TINES = [[[0.3, 0.22], [0.15, 0.95]], [[0.62, 0.55], [0.5, 1.35]], [[1, 0.95], [1.75, 1.25]], [[1.14, 1.25], [0.8, 1.95]], [[1.3, 1.6], [2, 2.15]], [[1.27, 1.9], [1.2, 2.45]]]
    const rack = (to, k, s, hm, tip) => { const a = group(to, k * 0.12, 0.28, -0.05); a.rotation.set(-0.6, 0, -k * 0.32)
      const stick = ([x, y], [X, Y], r) => add(a, 'pole', hm, [k * s * (x + X) / 2, s * (y + Y) / 2, 0], [r * s, Math.hypot(X - x, Y - y) * s * 1.08, r * s], [0, 0, -k * Math.atan2(X - x, Y - y)])
      BEAM.slice(1).forEach((q, i) => stick(BEAM[i], q, 0.13 - i * 0.018)); TINES.forEach(([q, e], i) => { stick(q, e, 0.08); const d = Math.hypot(e[0] - q[0], e[1] - q[1]); add(a, 'cone', hm, [k * s * (e[0] + (e[0] - q[0]) / d * 0.13), s * (e[1] + (e[1] - q[1]) / d * 0.13), 0], [0.06 * s, 0.36 * s, 0.06 * s], [0, 0, -k * Math.atan2(e[0] - q[0], e[1] - q[1])]); tip?.(a, k * e[0] * s, e[1] * s, i) }); return a }
    const small = [-1, 1].map(k => rack(h, k, 0.85, horn))
    // round two: burning antlers, a mane and tail of flame, fire round the hooves
    const flames = [], blaze = to => { const g = group(later(p, 0, group(to))); flames.push(g); return g }
    const top = blaze(h); for (const k of [-1, 1]) rack(top, k, 0.92, coal, (a, x, y, i) => tuft(a, fire[i % 3], [x, y - 0.1, 0], [k * 0.15, 1, -0.1], 0.42, 1.15, 'flame'))
    const mane = blaze(b); for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.5; tuft(mane, fire[(i + j) % 3], [Math.sin(a) * 0.45, 3.15 + j * 0.6 + Math.cos(a) * 0.3, 0.7 + j * 0.4], [Math.sin(a), Math.cos(a) * 0.8 + 0.3, -0.9], 0.5, 1.45 - j * 0.3 - (i % 2) * 0.3, 'flame') } for (let i = 0; i < 6; i++) tuft(mane, fire[i % 3], [0, 3.25, 0.1 - i * 0.28], [0, 1, -0.9], 0.42, 1.1 - i * 0.05, 'flame')
    const tail = blaze(p.tail); for (let i = 0; i < 6; i++) tuft(tail, fire[i % 3], [Math.sin(i * 1.3) * 0.12, i * 0.05, -i * 0.06], [Math.sin(i * 1.3) * 0.5, 0.7, -0.8], 0.48, 1.6 - i * 0.12, 'flame')
    for (const l of p.legs) { const g = blaze(l.low); for (const k of [-1, 0, 1]) tuft(g, fire[k + 1], [k * 0.12, -1.25, l.fold > 0 ? 0.08 : -0.42], [k * 0.6, 0.8, -0.8], 0.3, 0.8, 'flame') }
    // round three: the antlers are two great trees with a golden ring between them, leaves for a mane, roots for feet
    const tree = later(p, 1, group(h)); for (const k of [-1, 1]) rack(tree, k, 0.92, bark, (a, x, y, i) => { add(a, 'ball', leaf[i % 3], [x, y, 0], [0.55, 0.4, 0.5]); add(a, 'ball', leaf[(i + 1) % 3], [x + k * 0.28, y + 0.2, -0.25], 0.34) })
    const ring = group(tree, 0, 1.55, -0.75); ring.rotation.x = -0.3; add(ring, 'hoop', shine('#ffd257', 0.9), [0, 0, 0], 0.62); add(ring, 'hoop', shine('#ffd257', 0.9), [0, 0, 0], 0.4); ring.add(glow('#ffd76a', 3, 0.45))
    const ruff = later(p, 1, group(b, 0, 3, 0.9)); for (let i = 0; i < 16; i++) { const a = i / 8 * 6.283, up = i > 7; add(ruff, 'ball', leaf[i % 3], [Math.sin(a) * (up ? 0.5 : 0.65), Math.cos(a) * (up ? 0.45 : 0.6) + (up ? 0.65 : 0), up ? 0.25 : -0.05], up ? [0.33, 0.33, 0.3] : [0.42, 0.42, 0.34]) }
    const cloak = later(p, 1, group(b, 0, 2.95, -0.3)); for (let i = 0; i < 15; i++) { const k = i % 3 - 1, z = (i / 3 | 0) * -0.35 + 0.2; add(cloak, 'ball', leaf[(i * 2 + (i / 3 | 0)) % 3], [k * 0.45, 0.25 - Math.abs(k) * 0.28, z], [0.38, 0.28, 0.38]) }
    const train = later(p, 1, group(p.tail)); for (let i = 0; i < 7; i++) add(train, 'ball', leaf[i % 3], [Math.sin(i) * 0.2, 0.1 - i * 0.24, -0.2 - i * 0.24], 0.46 - i * 0.04)
    for (const l of p.legs) { const f = l.fold > 0 ? [-1.3, 0.2] : [-1.5, -0.44], r = later(p, 1, group(l.low, 0, f[0], f[1])); for (let i = 0; i < 5; i++) { const a = i * 1.257; tuft(r, bark, [Math.sin(a) * 0.08, 0.05, Math.cos(a) * 0.08], [Math.sin(a), -0.15, Math.cos(a)], 0.12, 0.6) } add(r, 'ball', leaf[1], [0, 0.35, 0], [0.26, 0.2, 0.26]) }
    circling(p, 2, 2.9, 10, (g, i) => add(g, 'ball', leaf[i % 3], [0, 0, 0], [0.3, 0.08, 0.18], [0.4, 0, 0.5]))
    const leaves = [tree, ruff, cloak, train]; for (const g of [...flames, ruff, cloak, train]) g.traverse(o => { o.castShadow = false }) // cheaper to draw
    p.root.traverse(o => { if (o.isMesh && Math.max(...o.scale) < 0.6) o.castShadow = false })
    p.morph = v => { // the old antlers give way to the burning ones, then the fire goes out as the leaves come in
      small.forEach(a => { a.visible = v < 1; a.scale.setScalar(Math.max(0.001, 1 - v)) }); flames.forEach(g => { g.visible = v > 0 && v < 2; g.scale.setScalar(Math.max(0.001, Math.min(1, 2 - v))) }); leaves.forEach(g => { g.visible = v > 1 })
    }
    return fuse(p)
  },
  dragon() {
    const m = skin(['#5f9fd0'], ['#2347a8', 0.15], ['#74cdf0', 0.25]), dk = skin(['#3f78ab'], ['#1a2f78', 0.1], ['#2f86c4', 0.25]), belly = skin(['#e4f4fb'], ['#5fe0ff', 0.9], ['#ffffff', 0.6]), ice = shine('#b8efff', 0.7), p = base(), b = p.body; p.quad = true
    add(b, 'ball', m, [0, 1.8, -0.2], [0.95, 0.95, 1.5]); for (let i = 0; i < 5; i++) add(b, 'ball', belly, [0, 1.25 + i * 0.32, 0.72 + Math.sin(i * 0.7) * 0.32], [0.62 - i * 0.05, 0.24, 0.42])
    for (const z of [0.75, -1]) for (const k of [-1, 1]) { const l = group(b, k * 0.72, 1.55, z); add(l, 'ball', m, [0, -0.1, 0], [0.38, 0.6, 0.48]); add(l, 'pole', dk, [0, -0.85, 0.05], [0.22, 0.95, 0.24]); add(l, 'ball', m, [0, -1.4, 0.15], [0.3, 0.17, 0.42]); for (const c of [-1, 0, 1]) add(l, 'cone', belly, [c * 0.15, -1.44, 0.58], [0.06, 0.22, 0.06], [Math.PI / 2, 0, 0]); p.legs.push(l) }
    const neck = [[2.2, 1, 0.56], [2.5, 1.32, 0.5], [2.8, 1.54, 0.45], [3.05, 1.66, 0.42]]; neck.forEach(([y, z, r], i) => { add(b, 'ball', m, [0, y, z], [r, 0.42, r]); add(b, 'ball', belly, [0, y - 0.05, z + r * 0.45], [r * 0.65, 0.26, r * 0.7]); add(b, 'cone', ice, [0, y + 0.2, z - r * 1.05], [0.1, 0.45, 0.17], [-0.9, 0, 0]) })
    p.head = group(b, 0, 3.4, 1.78); p.head.rotation.x = 0.32; p.head.scale.setScalar(1.18); const h = p.head
    add(h, 'ball', m, [0, 0.05, 0], [0.5, 0.42, 0.52]); add(h, 'box', m, [0, -0.02, 0.62], [0.52, 0.27, 0.8], [0.12, 0, 0]); add(h, 'ball', dk, [0, 0.02, 1], [0.3, 0.19, 0.2]); p.jaw = group(h, 0, -0.18, 0.15); add(p.jaw, 'box', belly, [0, -0.05, 0.42], [0.42, 0.13, 0.75])
    for (const k of [-1, 1]) {
      add(h, 'ball', shine('#cfeeff', 1), [k * 0.13, 0.12, 1.13], 0.05); add(h, 'cone', ice, [k * 0.3, 0.5, -0.4], [0.12, 0.95, 0.12], [-0.9, 0, -k * 0.25]); add(h, 'cone', dk, [k * 0.55, 0.05, -0.25], [0.12, 0.5, 0.06], [-0.5, 0, -k * 1.2]); add(h, 'ball', dk, [k * 0.27, 0.36, 0.25], [0.2, 0.08, 0.22], [0, 0, -k * 0.35]); add(h, 'cone', '#ffffff', [k * 0.2, -0.2, 0.92], [0.045, 0.16, 0.045], [Math.PI, 0, 0])
    }
    eyes(h, 0.3, 0.2, 0.34, 0.16, '#fff0b8')
    p.tail = group(b, 0, 1.75, -1.4); for (let i = 0; i < 8; i++) { const r = 0.55 - i * 0.055, y = -Math.sin(i * 0.4) * 0.6; add(p.tail, 'ball', m, [Math.sin(i * 0.5) * 0.3, y, -i * 0.44], [r, r, 0.42]); add(p.tail, 'cone', ice, [Math.sin(i * 0.5) * 0.3, y + r, -i * 0.44], [0.08, 0.36, 0.14], [-0.4, 0, 0]) } for (const k of [-1, 1]) add(p.tail, 'cone', ice, [-0.1 + k * 0.2, -0.2, -3.6], [0.2, 0.75, 0.08], [-1.57, 0, k * 0.5])
    for (let i = 0; i < 5; i++) add(b, 'cone', ice, [0, 2.8 - Math.abs(i - 1.5) * 0.06, 0.45 - i * 0.4], [0.12, 0.6, 0.22], [-0.3, 0, 0])
    for (const k of [-1, 1]) { const w = batWing(b, k, dk, mat('#a9dcf5', 0.15), 1.25); w.position.set(k * 0.6, 2.5, 0); p.wings.push(w); const w2 = later(p, 0, batWing(b, k, ice, shine('#d8f6ff', 0.35), 0.85)); w2.position.set(k * 0.55, 2.2, -0.9); p.wings.push(w2) }
    later(p, 1, crown(h, 0.42, 0.5, 9, ice, 0.9)); p.flies = 1; p.skins = [m, dk, belly]; circling(p, 2, 3, 8, g => add(g, 'cone', ice, [0, 0, 0], [0.16, 1, 0.16], [0, 0, 0.3])); return p
  },
  lion() { // a heavy maned lion, then a horned lion of the sun, then a winged lion of the night sky. Gold all the way: only the mane drifts, like a sunset
    const m = skin(['#d9983c'], ['#e39a34', 0.1], ['#e09a40', 0.16]), pale = skin(['#fbe6bd'], ['#fdeabf', 0.1], ['#ffedc4', 0.2]), hair = skin(['#8a3d1a'], ['#a03a16', 0.15], ['#7c2f3c', 0.2]), hair2 = skin(['#b9601f'], ['#d2621c', 0.25], ['#b04c48', 0.25])
    const p = base(), b = p.body, fire = [shine('#ff5a14', 0.75), shine('#ff9a26', 0.8), shine('#ffd04a', 0.75)], star = shine('#ffe89a', 1), made = [], dim = g => { g.traverse(o => { o.castShadow = false }); return g }
    const knit = g => { made.push(...fuse({ root: g, grow: [] }).made); return dim(g) } // a new part joined up by colour, so it draws fast
    p.skins = [m, pale, hair, hair2]; p.quad = true; p.sink = 0.85
    // low and heavy: huge shoulders, a long back, strong hips
    const BULK = [[1.95, 0.45, 0.86, 0.9, 1], [1.95, -0.55, 0.66, 0.6, 1.1], [1.9, -1.3, 0.66, 0.7, 0.7]]; for (const [y, z, ...r] of BULK) add(b, 'ball', m, [0, y, z], r); add(b, 'ball', pale, [0, 1.55, -0.2], [0.5, 0.42, 1.2])
    const paw = (g, y, z) => { add(g, 'ball', m, [0, y + 0.04, z + 0.1], [0.34, 0.24, 0.42]); for (const k of [-1, 0, 1]) { add(g, 'ball', pale, [k * 0.2, y - 0.03, z + 0.45 - Math.abs(k) * 0.07], [0.14, 0.15, 0.17]); add(g, 'cone', '#4a3322', [k * 0.2, y - 0.08, z + 0.63 - Math.abs(k) * 0.07], [0.05, 0.16, 0.05], [1.9, 0, 0]) } }
    for (const k of [-1, 1]) limb(p, k * 0.62, 1.75, 0.75, 1, m, 0.36, [[0, 0], [-0.7, -0.16], [-1.53, 0.02]], paw)
    for (const k of [-1, 1]) limb(p, k * 0.5, 1.8, -1.3, -1, m, 0.4, [[0, 0], [-0.62, 0.34], [-1.08, -0.24], [-1.58, -0.08]], paw)
    // a broad blunt face: wide nose, big cheeks, round ears, a beard
    const h = p.head = group(b, 0, 2.72, 1.55); add(h, 'ball', m, [0, 0, 0], [0.62, 0.58, 0.56]); add(h, 'ball', m, [0, 0.06, 0.45], [0.24, 0.2, 0.5], [0.25, 0, 0]); add(h, 'ball', '#3a2420', [0, 0.03, 0.96], [0.2, 0.12, 0.11])
    for (const k of [-1, 1]) { add(h, 'ball', pale, [k * 0.19, -0.18, 0.68], [0.27, 0.22, 0.3]); add(h, 'ball', m, [k * 0.44, -0.12, 0.2], [0.26, 0.32, 0.32]); add(h, 'ball', m, [k * 0.5, 0.56, -0.02], [0.24, 0.24, 0.11], [0, k * 0.3, -k * 0.3]); add(h, 'ball', pale, [k * 0.5, 0.55, 0.06], [0.15, 0.15, 0.08], [0, k * 0.3, -k * 0.3]); add(h, 'ball', m, [k * 0.28, 0.36, 0.38], [0.2, 0.08, 0.14], [0.3, 0, k * 0.15]) }
    add(h, 'ball', pale, [0, -0.38, 0.5], [0.26, 0.16, 0.32]); for (const k of [-1, 0, 1]) tuft(h, hair, [k * 0.13, -0.45, 0.55], [k * 0.3, -1, 0.05], 0.14, 0.5 - Math.abs(k) * 0.12); eyes(h, 0.29, 0.16, 0.48, 0.14, '#fffbe0'); h.rotation.x = 0.12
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
    // round three: stars joined by lines on its sides, wings of night, a ring of stars
    const side = (y, z) => Math.max(...[...BULK, [1.88, -1.3, 1.02, 0.78, 0.7]].map(([Y, Z, rx, ry, rz]) => rx * Math.sqrt(Math.max(0, 1 - ((y - Y) / ry) ** 2 - ((z - Z) / rz) ** 2)))) + 0.03, SKY = [[1.75, -0.3], [2.1, -0.6], [1.95, -0.95], [2.3, -1.2], [2.05, -1.55], [1.65, -1.35], [1.95, -0.95]]
    const sky = later(p, 1, group(b)), va = new T.Vector3(), vb = new T.Vector3(); for (const k of [-1, 1]) SKY.forEach(([y, z], i) => { va.set(k * side(y, z), y, z); add(sky, 'ball', star, va.toArray(), i % 2 ? 0.09 : 0.12); if (i) { vb.subVectors(vb, va); const l = vb.length(), o = add(sky, 'box', star, va.clone().addScaledVector(vb, 0.5).toArray(), [0.035, l, 0.035]); o.quaternion.setFromUnitVectors(UP, vb.normalize()) } vb.copy(va) }); knit(sky)
    const twinkle = (to, x, y, z, r) => { const g = group(to, x, y, z); for (const t of [0, Math.PI / 3, -Math.PI / 3]) add(g, 'ball', star, [0, 0, 0], [r * 0.24, r, r * 0.24], [0, 0, t]); return g }
    const brow = later(p, 1, group(h, 0, 0.5, 0.45)); twinkle(brow, 0, 0, 0, 0.24); brow.add(glow('#ffe89a', 1.4, 0.45)); knit(brow); const tip = later(p, 1, group(p.tail, 0, 0.75, -1.5)); twinkle(tip, 0, 0, 0, 0.5); tip.add(glow('#ffe89a', 2.4, 0.45)); dim(tip)
    for (const k of [-1, 1]) { const w = dim(later(p, 1, plumes(b, k, shine('#8a4270', 0.3), shine('#f0b04a', 0.35), 1.12))); w.position.set(k * 0.5, 2.35, -0.35); p.wings.push(w) }
    const flow = later(p, 1, group(h, 0, 0, -0.4)), dusk = [shine('#c8584a', 0.35), shine('#93406a', 0.35), shine('#6b3a80', 0.35)]; for (let i = 0; i < 15; i++) lock(flow, dusk[i % 3], i / 15 * 6.283, 0.7, 0, 1.1, 0.62, i % 2 ? 1.45 : 1.75); knit(flow)
    circling(p, 1.05, 3.1, 7, (g, i) => { twinkle(g, 0, 0, 0, 0.26 + (i % 3) * 0.06); knit(g) })
    p.root.traverse(o => { if (o.isMesh && Math.max(...o.scale) < 0.6) o.castShadow = false })
    p.morph = v => { flames.forEach(g => { g.visible = v > 0 && v < 2; g.scale.setScalar(Math.max(0.001, Math.min(1, 2 - v))) }) }
    fuse(p); p.made.push(...made); return p
  },
  king() { // a tall ragged king of shadow, then of violet flame, then a golden lord
    const m = skin(['#66629a'], ['#3d1f86', 0.25], ['#e0a52e', 0.3], ['#e8c26a', 0.15]), under = skin(['#2f2c49'], ['#c04dff', 0.6], ['#7a4318', 0.1]), trim = skin(['#b3aedb'], ['#d07aff', 0.45], ['#ffe6a0', 0.3]), cloth = skin(['#7d3357'], ['#7a1fd0', 0.45], ['#b3222e', 0.15]), eye = skin(['#ffa726', 0.95], ['#ff7af0', 0.8], ['#ffc83c', 1])
    const p = base(), b = p.body, dark = mat('#17142a'), edge = shine('#a995ff', 0.6), fire = [shine('#7a22e8', 0.7), shine('#a838ff', 0.75), shine('#e070ff', 0.7)], light = shine('#ffae2b', 0.75), flames = []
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
    p.cape = group(b, 0, 3.35, -0.12); const cape = add(p.cape, 'cape', cloth, [0, 0, 0], 1); for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.55; add(b, 'cone', cloth, [Math.sin(a) * 0.52, 3.65, -Math.cos(a) * 0.4], [0.2, 0.85 - Math.abs(i - 2) * 0.1, 0.07], [-0.3 * Math.cos(a), a, -Math.sin(a) * 0.35]) }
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
    // round three: golden armour, a great broken ring behind him, a blade of light, swords circling
    const ring = later(p, 1, group(b, 0, 3.7, -0.75)); add(ring, 'hoop', light, [0, 0, 0], [1.9, 1.9, 1]); for (const [x, y, r] of [[-0.55, -0.25, 1], [0.55, -0.25, 1], [0, 0.6, 1]]) add(ring, 'hoop', light, [x, y, 0], [r, r, 0.6]); add(ring, 'box', light, [0, 0, 0], [0.12, 5, 0.1])
    for (let i = 0; i < 12; i++) if (i % 6) { const a = i / 12 * 6.283; add(ring, 'cone', light, [Math.sin(a) * 2.35, Math.cos(a) * 2.35, 0], [0.12, 0.8, 0.08], [0, 0, -a]) } const sun = glow('#ffd76a', 6, 0.35); sun.position.z = -0.2; ring.add(sun)
    const beam = later(p, 1, group(held)); add(beam, 'box', shine('#ffd257', 0.9), [0, 0, 2.05], [0.62, 0.12, 3.1]); add(beam, 'cone', shine('#ffd257', 0.9), [0, 0, 4], [0.36, 0.85, 0.07], [Math.PI / 2, 0, 0]); const rays = later(p, 1, crown(h, 0.8, 0.5, 7, light, 1.15)); rays.rotation.y = 0.45
    circling(p, 1.45, 3.3, 6, g => { g.scale.setScalar(0.85); add(g, 'box', shine('#ffd76a', 1), [0, -0.3, 0], [0.16, 1.4, 0.05]); add(g, 'cone', shine('#ffd76a', 1), [0, -1.15, 0], [0.09, 0.3, 0.03], [Math.PI, 0, 0]); add(g, 'box', gold(), [0, 0.42, 0], [0.55, 0.09, 0.09]); add(g, 'tube', '#6b4a30', [0, 0.6, 0], [0.05, 0.3, 0.05]) })
    for (const g of [...flames, ring]) g.traverse(o => { o.castShadow = false })
    p.root.traverse(o => { if (o.isMesh && Math.max(...o.scale) < 0.6) o.castShadow = false }) // small parts sit in a big part's shadow anyway
    p.morph = v => { flames.forEach(g => { g.visible = v > 0 && v < 2; g.scale.setScalar(Math.max(0.001, Math.min(1, 2 - v))) }); const w = Math.max(0, Math.min(1, v - 1)); cape.scale.set(1 + 0.35 * w, 1 + 0.06 * w, 1 + 0.35 * w); steel.forEach(o => { o.visible = v < 2 }) }
    steel.forEach(o => { o.userData.keep = 1 }); return fuse(p)
  },
}
MAKE.wild = o => { // put together from the parts the rules picked
  const m = mat(o.c), m2 = mat(o.c2), ac = mat(o.accent), p = o.beast ? quad({ m, m2, ears: 0 }) : biped({ m, m2, shape: o.rock ? 'rock' : 'ball', wide: o.wide }), h = p.head, top = o.beast ? 0.42 : 0.72
  if (o.beast) {
    if (o.animal == 'BUNNY') for (const k of [-1, 1]) add(h, 'ball', m, [k * 0.28, 1, -0.05], [0.15, 0.75, 0.1], [0, 0, -k * 0.15])
    if (o.animal == 'BEAR') for (const k of [-1, 1]) add(h, 'ball', m, [k * 0.42, 0.45, 0], 0.22)
    if (o.animal == 'HOUND') for (const k of [-1, 1]) add(h, 'ball', m2, [k * 0.58, 0, 0], [0.13, 0.42, 0.24])
    if (o.animal == 'PONY') for (let i = 0; i < 6; i++) add(p.body, 'ball', ac, [0, 3.45 - i * 0.24, 1.25 - i * 0.2], [0.16, 0.3, 0.3])
    if (o.animal == 'DRAGON') { // a chubby baby one
      p.flies = 0.6; add(h, 'ball', m, [0, -0.1, 0.75], [0.36, 0.26, 0.45]); for (const k of [-1, 1]) { add(h, 'cone', m2, [k * 0.3, 0.6, -0.2], [0.12, 0.7, 0.12], [-0.5, 0, -k * 0.25]); const w = batWing(p.body, k, m, ac, 0.95); w.position.set(k * 0.5, 2.3, -0.2); p.wings.push(w) }
      for (let i = 0; i < 4; i++) add(p.body, 'cone', ac, [0, 2.65, 0.5 - i * 0.4], [0.1, 0.45, 0.17], [-0.3, 0, 0]); for (let i = 0; i < 5; i++) add(p.tail, 'ball', m, [0, -i * 0.12, -i * 0.4], 0.38 - i * 0.055)
    } else for (let i = 0; i < 3; i++) add(p.tail, 'ball', o.animal == 'PONY' ? ac : m, [0, 0, -i * 0.3], o.animal == 'BUNNY' ? 0.3 : 0.25)
  }
  if (o.hat == 'crown') crown(h, top, 0.42)
  if (o.hat == 'horns') for (const k of [-1, 1]) add(h, 'cone', '#f3e6c8', [k * 0.55, top, 0], [0.16, 0.85, 0.16], [0, 0, -k * 0.6])
  if (o.hat == 'shroom') { add(h, 'dome', ac, [0, top - 0.25, 0], [1.25, 0.85, 1.25]); for (let i = 0; i < 5; i++) add(h, 'ball', '#fff1d6', [Math.sin(i * 1.26) * 0.85, top + 0.3, Math.cos(i * 1.26) * 0.85], [0.18, 0.1, 0.18]) }
  if (o.hat == 'helmet') { add(h, 'dome', mat('#9aa7ae', 0, 0.45), [0, top - 0.4, 0], [0.74, 0.6, 0.7]); add(h, 'cone', ac, [0, top + 0.5, 0], [0.18, 0.75, 0.18]) }
  if (o.hat == 'leaves') for (let i = 0; i < 6; i++) add(h, 'cone', i % 2 ? '#8fb04e' : '#c7d36a', [Math.sin(i) * 0.25, top + 0.25, Math.cos(i) * 0.25], [0.14, 0.8, 0.07], [Math.cos(i) * 0.5, 0, -Math.sin(i) * 0.5])
  if (o.hat == 'spikes') for (let i = 0; i < 5; i++) add(p.body, 'cone', ac, [0, o.beast ? 2.7 : 3 - i * 0.35, o.beast ? 0.5 - i * 0.4 : -0.75], [0.2, 0.75, 0.2], [o.beast ? -0.2 : -1.2, 0, 0])
  if (o.wings && o.animal != 'DRAGON') for (const k of [-1, 1]) { const w = wing(p.body, k, ac, m2, 1.1); w.position.set(k * 0.5, 2.3, -0.5); p.wings.push(w) }
  for (let i = 0; i < o.spots; i++) add(p.body, 'ball', ac, o.beast ? [(i % 2 ? 1 : -1) * 0.66, 1.75 + (i % 3) * 0.25, 0.1 - i * 0.2] : [(i % 3 - 1) * 0.42, 1.35 + (i / 3 | 0) * 0.45, 0.93], [0.15, 0.15, 0.12])
  return p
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
const KIND = [
  (p, b, m, x) => { // pebble: a baby stone giant
    add(b, 'rock', m, [0, 0.66, 0], [0.62, 0.62, 0.56]); for (const k of [-1, 1]) add(b, 'rock', m, [k * 0.72, 0.5, 0.1], [0.24, 0.32, 0.24])
    add(p.head, 'rock', '#6f8a4e', [0, 0.42, -0.05], [0.5, 0.18, 0.45]); if (x) add(p.head, 'tube', '#6f8a4e', [0, 0.7, 0], [0.04, 0.4, 0.04]); if (x) for (const k of x == 1 ? [1] : [-1, 1]) add(p.head, 'ball', '#a9cf62', [k * 0.17, 0.9, 0], [0.2, 0.07, 0.12], [0, 0, k * 0.4])
  },
  (p, b, m, x) => { // crab
    add(b, 'ball', m, [0, 0.55, 0], [0.8, 0.45, 0.55]); for (const k of [-1, 1]) {
      add(b, 'ball', m, [k * 0.88, 0.72, 0.4], x == 1 && k > 0 ? 0.42 : 0.3); add(b, 'cone', m, [k * 0.8, 1.05, 0.5], [0.12, 0.42, 0.12], [0.3, 0, k * 0.35]); add(b, 'cone', m, [k * 1.05, 1.02, 0.5], [0.1, 0.36, 0.1], [0.3, 0, -k * 0.4])
      add(p.head, 'tube', m, [k * 0.22, -0.1, 0.38], [0.06, 0.4, 0.06]); const l = group(b, k * 0.62, 0.35, -0.15); add(l, 'pole', m, [k * 0.18, -0.12, 0], [0.08, 0.5, 0.08], [0, 0, k * 0.8]); p.legs.push(l) }
    if (x == 2) add(b, 'cone', '#f3e3c8', [0, 1.05, -0.2], [0.34, 0.6, 0.34], [-0.4, 0, 0]) // a shell on its back
  },
  (p, b, m, x) => { // toadstool
    add(b, 'pole', '#f0dfc4', [0, 0.5, 0], [0.5, 0.95, 0.46]); add(p.head, 'dome', m, [0, 0.16, 0], [0.95, x == 1 ? 1.1 : 0.62, 0.95])
    for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.5; add(p.head, 'ball', '#fff4dd', [Math.sin(a) * 0.62, x == 1 ? 0.95 : 0.6, Math.cos(a) * 0.62], [0.15, 0.1, 0.15]) } if (x == 2) { add(b, 'pole', '#f0dfc4', [0.62, 0.22, 0.1], [0.14, 0.4, 0.14]); add(b, 'dome', m, [0.62, 0.38, 0.1], [0.32, 0.26, 0.32]) }
  },
  (p, b, m, x) => { // penguin
    add(b, 'ball', m, [0, 0.72, 0], [0.56, 0.72, 0.52]); add(b, 'ball', '#f4fbff', [0, 0.6, 0.2], [0.42, 0.55, 0.38]); add(p.head, 'cone', '#f2a03d', [0, -0.14, 0.68], [0.11, 0.32, 0.09], [1.57, 0, 0])
    for (const k of [-1, 1]) add(b, 'ball', m, [k * 0.58, 0.65, 0], [0.12, 0.42, 0.25], [0, 0, k * 0.45]); if (x == 1) add(p.head, 'hoop', '#c8553d', [0, -0.32, 0.05], [0.5, 0.48, 0.9], [1.57, 0, 0]); if (x == 2) for (const k of [-1, 0, 1]) add(p.head, 'cone', shine('#a9e4ff', 0.4), [k * 0.18, 0.75, 0], [0.09, 0.45, 0.09], [0, 0, -k * 0.4])
  },
  (p, b, m, x) => { // cloud with wings
    const fluff = mat('#f6f2ff', 0.12); for (const [q, y, z, r] of [[0, 0.75, 0, 0.55], [-0.45, 0.6, 0, 0.38], [0.45, 0.6, 0, 0.38], [0, 0.55, -0.35, 0.4], [0.18, 1.1, -0.1, 0.32]]) add(b, 'ball', fluff, [q, y, z], r)
    for (const k of [-1, 1]) { const w = wing(b, k, '#ffffff', m, 0.4); w.position.set(k * 0.5, 0.75, -0.15); p.wings.push(w) } if (x) for (const r of [0, 1.05, -1.05]) add(p.head, 'ball', m, [0, 0.85, 0], [0.07, 0.24, 0.07], [0, 0, r]); if (x == 2) add(p.head, 'hoop', m, [0, 0.62, 0], [0.32, 0.32, 0.32], [1.57, 0, 0])
  },
  (p, b, m, x) => { // little shadow knight
    const robe = mat('#3d3860'); add(b, 'cone', robe, [0, 0.62, 0], [0.72, 1.35, 0.66]); add(p.head, 'ball', robe, [0, 0.05, 0.1], 0.44); add(p.head, 'dome', gold(), [0, 0.16, 0.08], [0.5, 0.45, 0.5]); add(p.head, 'cone', m, [0, 0.8, 0], [0.13, 0.5, 0.2], [-0.3, 0, 0])
    if (x) { add(b, 'tube', '#6b4a30', [0.68, 0.75, 0.25], [0.045, 1.6, 0.045]); add(b, 'cone', gold(), [0.68, 1.7, 0.25], [0.13, 0.4, 0.06]) } if (x == 2) add(b, 'tube', m, [-0.55, 0.65, 0.35], [0.34, 0.09, 0.34], [1.57, 0, 0])
  },
  (p, b, m, x) => { // living jar
    add(b, 'ball', m, [0, 0.62, 0], [0.64, 0.58, 0.6]); add(b, 'tube', m, [0, 1.12, 0], [0.4, 0.22, 0.4]); add(b, 'hoop', '#e8d3a8', [0, 1.22, 0], [0.42, 0.42, 0.8], [1.57, 0, 0]); add(b, 'hoop', '#e8d3a8', [0, 0.38, 0], [0.56, 0.54, 0.5], [1.57, 0, 0])
    for (const k of [-1, 1]) add(b, 'rock', '#8f9a80', [k * 0.74, 0.55, 0.12], [0.18, 0.3, 0.18]); if (x) add(b, 'dome', x == 1 ? '#6f8a4e' : '#c8553d', [0, 1.24, 0], [0.38, 0.22, 0.38])
  },
  (p, b, m, x) => { // jellyfish spirit
    const soft = shine(m.color.getStyle(), 0.45); add(b, 'dome', soft, [0, 0.75, 0], [0.72, 0.7, 0.72]); add(b, 'ball', soft, [0, 0.76, 0], [0.7, 0.16, 0.7])
    for (let i = 0; i < 5; i++) { const a = i * 1.257, l = group(b, Math.sin(a) * 0.4, 0.7, Math.cos(a) * 0.4); add(l, 'pole', soft, [0, -0.35, 0], [0.07, 0.6 + (i % 2) * 0.2, 0.07]); p.legs.push(l) } if (x) b.add(Object.assign(glow('#cfe8ff', 1.8, 0.35), { name: 'light' })); b.position.y = 0.45
  },
  (p, b, m, x) => { // flower sprout
    add(b, 'pole', '#6f9a55', [0, 0.4, 0], [0.22, 0.8, 0.22]); add(p.head, 'ball', '#ffe6a0', [0, 0.05, 0.12], [0.46, 0.46, 0.34]); const n = 6 + x * 2; for (let i = 0; i < n; i++) { const a = i / n * 6.283; add(p.head, 'ball', m, [Math.sin(a) * 0.6, 0.05 + Math.cos(a) * 0.6, 0], [0.24, 0.4, 0.1], [0, 0, -a]) }
    for (const k of [-1, 1]) add(b, 'ball', '#86b562', [k * 0.4, 0.4, 0], [0.36, 0.08, 0.2], [0, 0, k * 0.5])
  },
  (p, b, m, x) => { // walking bell-house
    add(b, 'box', m, [0, 0.8, 0], [0.95, 0.75, 0.85]); add(b, 'cone', '#f4fbff', [0, 1.45, 0], [0.85, 0.6, 0.8]); for (const k of [-1, 1]) for (const z of [-1, 1]) { const l = group(b, k * 0.33, 0.45, z * 0.28); add(l, 'pole', m, [0, -0.2, 0], [0.13, 0.45, 0.13]); p.legs.push(l) }
    p.tail = group(b, 0, 0.45, 0); add(p.tail, 'cone', gold(), [0, -0.12, 0], [0.24, 0.35, 0.24]); if (x) add(b, 'box', '#6b4a30', [x == 1 ? 0.3 : -0.3, 1.5, 0], [0.2, 0.6, 0.2])
  },
  (p, b, m, x) => { // scholar with a great big stone head
    add(b, 'cone', m, [0, 0.45, 0], [0.55, 0.95, 0.5]); add(p.head, 'rock', '#d9d3c4', [0, 0.1, 0], [0.62, 0.66, 0.56]); for (let i = 0; i < 5; i++) add(p.head, 'ball', x == 1 ? '#b0a894' : '#efe9da', [(i - 2) * 0.24, 0.6 - Math.abs(i - 2) * 0.1, 0.12], 0.19); add(p.head, 'cone', '#b0a894', [0, -0.08, 0.6], [0.09, 0.3, 0.1])
    add(b, 'tube', '#6b4a30', [0.62, 0.65, 0.2], [0.045, 1.3, 0.045]); add(b, 'rock', shine('#6fc4ff', 1), [0.62, 1.4, 0.2], x == 2 ? 0.24 : 0.16)
  },
  (p, b, m, x) => { // imp with a round stone head
    add(b, 'ball', m, [0, 0.42, 0], [0.4, 0.42, 0.36]); add(p.head, 'ball', m, [0, 0.1, 0], [0.62, 0.52, 0.52]); for (const k of [-1, 1]) { add(p.head, 'cone', m, [k * 0.72, 0.22, 0], [0.17, 0.55, 0.1], [0, 0, -k * 1.1]); add(b, 'ball', m, [k * 0.45, 0.42, 0.15], [0.13, 0.28, 0.13], [0, 0, k * 0.5]) }
    p.tail = group(b, 0, 0.3, -0.3); add(p.tail, 'cone', m, [0, 0.1, -0.3], [0.09, 0.7, 0.09], [-1.1, 0, 0]); if (x) add(p.head, 'hoop', gold(), [0, 0.34, 0], [0.55, 0.46, 0.7], [1.57, 0, 0])
  },
]
// per family: how high the head sits, how far out and apart the eyes are, where a hat goes, and whether it needs feet
const FIT = [[0.85, 0.5, 0.22, 0.5, 1], [1.05, 0.4, 0.22, 0.18, 0], [0.55, 0.46, 0.22, 0.8, 1], [0.85, 0.44, 0.22, 0.55, 1], [0.85, 0.5, 0.22, 0.55, 0], [0.85, 0.5, 0.17, 0.55, 0], [0.7, 0.55, 0.22, 0.6, 1], [0.95, 0.62, 0.22, 0.5, 0], [1.05, 0.4, 0.17, 0.62, 1], [0.85, 0.42, 0.24, 0.85, 0], [1.05, 0.5, 0.24, 0.72, 0], [0.95, 0.46, 0.24, 0.55, 1]]
const EXTRA = [ // worn on the head, whatever the family
  () => {}, () => {},
  h => { for (const k of [-1, 1]) add(h, 'cone', '#efe0c0', [k * 0.3, 0.08, 0], [0.09, 0.42, 0.09], [0, 0, -k * 0.5]) },
  h => { add(h, 'dome', '#8b98a0', [0, -0.18, 0], [0.5, 0.42, 0.5]); add(h, 'cone', '#c8553d', [0, 0.35, 0], [0.09, 0.4, 0.16]) },
  h => { add(h, 'cone', '#5f6fb8', [0, 0.25, 0], [0.4, 0.8, 0.4], [0, 0, 0.15]); add(h, 'tube', '#5f6fb8', [0, -0.08, 0], [0.62, 0.05, 0.62]) },
  h => { add(h, 'tube', '#f0e6d0', [0, 0.05, 0], [0.09, 0.3, 0.09]); add(h, 'cone', shine('#ffb52e', 1), [0, 0.32, 0], [0.09, 0.28, 0.09]) },
  h => { for (const k of [-1, 1]) add(h, 'ball', '#a9cf62', [k * 0.17, 0.2, 0], [0.2, 0.07, 0.12], [0, 0, k * 0.4]); add(h, 'tube', '#6f8a4e', [0, 0.05, 0], [0.04, 0.35, 0.04]) },
]
export function puff(r, look) {
  const p = base(), f = look.kind, [hy, ez, ex, top, feet] = FIT[f], b = group(p.body), m = mat(look.color || PUFF[f]); p.head = group(b, 0, hy)
  KIND[f](p, b, m, look.hat % 3); b.scale.set(look.wide * (f == 1 ? 0.8 : 1), look.tall, f == 1 ? 0.9 : 1)
  if (look.eyes == 2) eyes(p.head, ex, 0, ez, ex * 0.62, look.glare); else for (const [x, y, q] of look.eyes == 1 ? [[0, 0, 0.23]] : [[-0.26, -0.03, 0.12], [0, 0.12, 0.13], [0.26, -0.03, 0.12]]) { add(p.head, 'ball', shine(look.glare), [x, y, ez], [q, q * 1.1, q * 0.6]); add(p.head, 'ball', '#17202b', [x, y, ez + q * 0.45], [q * 0.45, q * 0.6, q * 0.3]) }
  if (feet) for (const k of [-1, 1]) { const l = group(b, k * 0.26, 0.2); add(l, 'ball', f == 3 ? '#f2a03d' : '#4c4038', [0, -0.1, 0.08], [0.18, 0.12, 0.25]); p.legs.push(l) }
  EXTRA[look.extra](group(p.head, 0, top))
  p.root.traverse(o => { if (o.isMesh) o.castShadow = false }); b.children.find(o => o.isMesh).castShadow = true // just the body: cheap shadows for big crowds
  return p
}
