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
  p.ow = group(h); p.ow.visible = false // a big "> <" face, and an open mouth
  for (const k of [-1, 1]) for (const j of [-1, 1]) { off(3, add(p.ow, 'box', '#2a1c14', [k * 0.18, 0.33 + j * 0.045, 0.42], [0.2, 0.05, 0.05], [0, 0, k * j * 0.5])); on(3, add(p.ow, 'box', shine('#ffd98a', 2), [k * 0.15, 0.33 + j * 0.04, 0.48], [0.17, 0.045, 0.04], [0, 0, k * j * 0.5]), 1) }
  off(3, add(p.ow, 'ball', '#5a2018', [0, 0.14, 0.36], [0.1, 0.09, 0.05]))
  p.plume = add(h, 'cone', '#e2703a', [0, 0.92, -0.16], [0.13, 0.5, 0.2], [-0.5, 0, 0])
  for (const k of [-1, 1]) {
    const a = group(b, k * 0.36, 0.82); add(a, 'tube', skin, [0, -0.2, 0], [0.08, 0.35, 0.08]); off(2, add(a, 'ball', skin, [0, -0.38, 0], 0.095)); p[k > 0 ? 'armL' : 'armR'] = a
    on(1, add(a, 'ball', steel, [0, 0, 0], 0.17)); on(2, add(a, 'ball', steel, [0, -0.38, 0], 0.13)); on(2, add(a, 'pole', steel, [0, -0.25, 0], [0.13, 0.2, 0.13], [Math.PI, 0, 0]))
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
  stag: [{ at: [0, 4.4, 1.4], rim: '#ffb52e' }, { at: [0, 0, 0.4], rim: '#fff0a0', shed: '#3a2622' }],
  dragon: [{ at: [0, 1.8, 1], rim: '#8fe6ff', shed: '#cdeefc' }, { at: [0, 1.6, -3.5], rim: '#ffffff', reach: 8.5 }],
  lion: [{ at: [0, 3, 1.4], rim: '#ffd050' }, { at: [0, 1.7, -1.8], rim: '#8f8cff' }],
  king: [{ at: [0, 2.2, -0.8], rim: '#e58cff', shed: '#383358' }, { at: [0, 1.75, 0.95], rim: '#fff0a0', prop: 'sword', start: 2 }],
}
export function grown(p, n, q) { // q: 0 to 1. The new parts of round n sprout one after another
  p.bits[n].forEach(([o, at]) => { const x = Math.max(0, Math.min(1, (q - at * 0.65) / 0.35)), e = x * x * (3 - 2 * x); o.visible = x > 0; o.scale.copy(o.userData.full).multiplyScalar(Math.max(0.001, e + 0.16 * Math.sin(Math.PI * x))) })
}
export const blade = () => { const g = new T.Group(); add(g, 'box', shine('#ffe9a0', 1.1), [0, 1.1, 0], [0.26, 2.2, 0.09]); add(g, 'box', gold(), [0, 0, 0], [0.95, 0.16, 0.18]); add(g, 'tube', '#6b4a30', [0, -0.3, 0], [0.09, 0.55, 0.09]); g.add(glow('#ffd76a', 3.4, 0.5)); return g }
export const moonball = () => { const g = new T.Group(); add(g, 'ball', shine('#eef4ff', 1), [0, 0, 0], 1); g.add(glow('#cfe2ff', 5, 0.6)); return g }
// things that circle a boss in its last round
function circling(p, y, r, n, make) { const o = p.orbit = later(p, 1, group(p.body, 0, y, 0)); for (let i = 0; i < n; i++) { const a = i / n * 6.283, g = group(o, Math.sin(a) * r, Math.sin(i * 2.1) * 0.3, Math.cos(a) * r); g.rotation.y = a; make(g, i) } }
const MAKE = {
  gate() { const steel = mat('#8b98a0', 0, 0.45), p = biped({ m: steel, m2: mat('#5a5148'), shape: 'ball', eye: '#ffd27a' }); add(p.head, 'dome', steel, [0, 0.36, 0], [0.76, 0.62, 0.72]); add(p.head, 'cone', '#c8553d', [0, 1.3, 0], [0.2, 0.8, 0.2]); add(p.head, 'box', '#d9c7a0', [0, -0.12, 0.6], [0.8, 0.17, 0.15]); const h = group(p.armR, 0, -1.3, 0.2); add(h, 'tube', '#6b4a30', [0, 0.5, 0], [0.09, 3.2, 0.09]); add(h, 'cone', gold(), [0, 2.4, 0], [0.3, 0.8, 0.12]); add(p.armL, 'tube', gold(), [0.35, -1, 0.2], [0.85, 0.14, 0.85], [0, 0, Math.PI / 2]); return p },
  crab() { const p = base(), b = p.body, m = mat('#d9694f'), m2 = mat('#f0a273'); add(b, 'ball', m, [0, 1.35, 0], [1.75, 0.95, 1.2]); add(b, 'ball', m2, [0, 1.1, 0.35], [1.4, 0.65, 1])
    for (let i = 0; i < 6; i++) { const k = i % 2 ? 1 : -1, l = group(b, k * 1.35, 1.1, (i >> 1) * 0.7 - 0.8); add(l, 'pole', m, [k * 0.45, -0.45, 0], [0.16, 1.25, 0.16], [0, 0, k * 0.7]); p.legs.push(l) }
    for (const k of [-1, 1]) { const a = group(b, k * 1.5, 1.6, 0.6); add(a, 'pole', m, [k * 0.25, -0.35, 0.25], [0.2, 0.9, 0.2], [0.5, 0, k * 0.5]); add(a, 'ball', m, [k * 0.45, -0.75, 0.65], [0.6, 0.5, 0.72]); add(a, 'cone', m2, [k * 0.25, -0.75, 1.35], [0.24, 0.8, 0.24], [1.57, 0, 0]); add(a, 'cone', m2, [k * 0.7, -0.75, 1.35], [0.24, 0.8, 0.24], [1.57, 0, 0]); p[k > 0 ? 'armL' : 'armR'] = a }
    p.head = group(b, 0, 2.5, 0.5); for (const k of [-1, 1]) add(p.head, 'tube', m, [k * 0.45, -0.3, 0], [0.09, 0.7, 0.09]); eyes(p.head, 0.45, 0.15, 0.1, 0.27, '#fff3c9')
    for (let i = 0; i < 5; i++) add(b, 'cone', shine('#8fe3e0', 0.6), [(i - 2) * 0.5, 2.2, -0.3], [0.2, 0.7 - Math.abs(i - 2) * 0.12, 0.2]); return p },
  mushroom() { const p = biped({ m: mat('#ecd9b4'), m2: mat('#cbb086'), shape: 'ball', wide: 1.05 }); add(p.head, 'dome', '#c23f34', [0, 0.42, 0], [1.75, 1.15, 1.75]); for (let i = 0; i < 7; i++) { const a = i * 0.9; add(p.head, 'ball', '#fff1d6', [Math.sin(a) * 1.2, 1.2, Math.cos(a) * 1.2], [0.24, 0.13, 0.24]) } crown(p.head, 1.6, 0.5); return p },
  troll() { const ice = mat('#a9dcf2', 0.12), p = biped({ m: mat('#dcebf4'), m2: mat('#7fa9c9'), shape: 'rock', wide: 1.15, eye: '#c9f6ff' }); for (const k of [-1, 1]) { add(p.head, 'cone', ice, [k * 0.5, 0.8, 0], [0.17, 0.8, 0.17], [0, 0, -k * 0.6]); add(p.head, 'cone', '#ffffff', [k * 0.2, -0.1, 0.6], [0.07, 0.25, 0.07]) } for (let i = 0; i < 5; i++) add(p.body, 'cone', ice, [(i - 2) * 0.4, 2.9, -0.45], [0.2, 0.9, 0.2], [-0.4, 0, -(i - 2) * 0.2]); add(group(p.armR, 0, -1.4, 0.3), 'rock', ice, [0, 0, 0.7], [0.5, 0.5, 1.1]); return p },
  twins() { const p = base(); p.pair = []; for (const k of [-1, 1]) { const g = group(p.body, k * 1.5, 0.5), m = mat(k < 0 ? '#e9d7a8' : '#b9c4ee'), q = biped({ m, m2: mat(k < 0 ? '#b98d4a' : '#6d78b8'), shape: 'ball' }); q.root.scale.setScalar(0.72); g.add(q.root); for (const s of [-1, 1]) { const w = wing(q.body, s, m, '#ffffff', 0.9); w.position.set(s * 0.4, 2.1, -0.5); p.wings.push(w) } crown(q.head, 0.8, 0.4, 5); p.pair.push(g); if (k > 0) { p.armL = q.armL; p.armR = q.armR } } return p },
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
  wolf() { const m = skin(['#6f86b8'], ['#27357e', 0.15], ['#9db9ff', 0.3]), m2 = skin(['#c9d8f5'], ['#6fc4ff', 0.9], ['#ffffff', 0.55]), p = quad({ m, m2, ears: 1, eye: '#e8f4ff' }); p.skins = [m, m2]; circling(p, 2.1, 2.7, 6, (g, i) => add(g, 'ball', shine('#eaf2ff', 0.9), [0, 0, 0], 0.16 + 0.07 * i)); for (let i = 0; i < 3; i++) add(p.tail, 'ball', i == 2 ? m2 : m, [0, i * 0.25, -i * 0.5 - 0.3], [0.32, 0.32, 0.5]); for (let i = 0; i < 7; i++) add(p.body, 'cone', m2, [Math.sin(i - 3) * 0.75, 2.4 + Math.cos(i - 3) * 0.45, 0.8], [0.25, 0.8, 0.25], [-0.8, 0, -(i - 3) * 0.35])
    const moon = later(p, 0, group(p.body, 0, 4, -0.8)); for (let i = 0; i < 9; i++) { const a = -2.3 + i * 0.575; add(moon, 'ball', shine('#dfeaff', 1.2), [Math.sin(a) * 1.4, -Math.cos(a) * 1.4, 0], 0.13 + 0.16 * Math.cos(a / 1.6)) } for (const k of [-1, 1]) { const w = later(p, 1, wing(p.body, k, shine('#a8c4ff', 0.6), '#ffffff', 1.3)); w.position.set(k * 0.5, 2.5, -0.2); p.wings.push(w) } return p },
  stag() { // a stag, then a beast of embers, then a walking golden tree
    const m = skin(['#a8643a'], ['#3a2622', 0.1], ['#b98a45', 0.15]), m2 = skin(['#ecd3a8'], ['#ff7a22', 0.95], ['#ffe9a0', 0.7]), hoof = skin(['#4a3322'], ['#ff9a2e', 0.9], ['#7a5230'])
    const p = quad({ m, m2, ears: 1, paw: hoof }), b = p.body, h = p.head, horn = gold(), coal = mat('#2f2220'), bark = mat('#7a5230'), fire = [shine('#ff6a1f', 0.9), shine('#ffb52e', 1), shine('#ffe07a', 1)], leaf = [shine('#f3b13c', 0.4), shine('#ffd166', 0.5), shine('#e88a2e', 0.35)]
    p.skins = [m, m2, hoof]; add(p.tail, 'ball', m2, [0, 0, -0.1], 0.28)
    // branches: [x, y, lean, length]; tip(group, x, y, i) dresses the end of each
    const antler = (to, k, s, hm, rows, tip) => { const a = group(to, k * 0.3, 0.4); rows.forEach(([x, y, r, l], i) => { add(a, 'pole', hm, [k * x * s, y * s, 0], [0.09 * s, l * s, 0.09 * s], [0, 0, -k * r]); tip?.(a, k * (x + Math.sin(r) * l / 2) * s, (y + Math.cos(r) * l / 2) * s, i) }); return a }
    const first = [[0.3, 0.45, 0.6, 1.1], [0.8, 1.05, 0.9, 0.9], [0.55, 1.35, 0.1, 0.9], [1.15, 1.55, 0.3, 0.8], [0.25, 0.95, -0.2, 0.6]], wide = [[0.45, 0.3, 1, 1.2], [1.3, 0.72, 1.15, 0.95], [0.72, 0.8, 0.1, 0.75], [1.3, 1.1, 0.15, 0.75], [1.95, 1.1, 0.75, 0.7]]
    const small = [-1, 1].map(k => antler(h, k, 1, horn, first))
    // round two: burning antlers, a mane and tail of flame, fire round the hooves
    const flames = [], blaze = to => { const g = group(later(p, 0, group(to))); flames.push(g); return g }
    const flame = (to, x, y, z, s, i, turn = [0, 0, 0]) => { add(to, 'cone', fire[i % 2], [x, y, z], [0.24 * s, 1.1 * s, 0.24 * s], turn); add(to, 'ball', fire[i % 2], [x, y - 0.5 * s, z], 0.25 * s) }
    const top = blaze(h); for (const k of [-1, 1]) antler(top, k, 1.1, coal, wide, (a, x, y, i) => { if (i) flame(a, x, y + 0.3, 0, 0.75, i) })
    const mane = blaze(b); for (let i = 0; i < 11; i++) { const a = (i - 5) * 0.42; add(mane, 'cone', fire[i % 2], [Math.sin(a) * 1.15, 2.15 + Math.cos(a) * 1.05, 0.45], [0.3, i % 2 ? 1.1 : 1.5, 0.3], [0, 0, -a]) } for (let i = 0; i < 4; i++) add(mane, 'cone', fire[i % 2], [0, 2.75 - i * 0.05, 0.1 - i * 0.42], [0.26, 1.2, 0.26], [-0.6, 0, 0])
    const tail = blaze(p.tail); for (let i = 0; i < 5; i++) flame(tail, Math.sin(i * 1.3) * 0.2, 0.15 + i * 0.25, -0.35 - i * 0.3, 1.2 - i * 0.14, i, [-0.9, 0, 0])
    for (const l of p.legs) { const g = blaze(l); for (const k of [-1, 1]) flame(g, k * 0.24, -0.95, -0.1, 0.55, 1, [-0.4, 0, -k * 0.4]) }
    // round three: the antlers are two great trees with a golden ring between them, leaves for a mane, roots for feet
    const tree = later(p, 1, group(h)); for (const k of [-1, 1]) antler(tree, k, 0.95, bark, wide, (a, x, y, i) => { if (i > 1) { add(a, 'ball', leaf[i % 3], [x, y, 0], [0.6, 0.42, 0.55]); add(a, 'ball', leaf[(i + 1) % 3], [x + k * 0.3, y + 0.2, -0.25], 0.36) } })
    add(tree, 'hoop', shine('#ffe89a', 1.1), [0, 1.2, -0.2], 0.48); const sun = glow('#ffd76a', 2.8, 0.5); sun.position.set(0, 1.2, -0.2); tree.add(sun)
    const ruff = later(p, 1, group(b, 0, 2.3, 0.85)); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; add(ruff, 'ball', leaf[i % 3], [Math.sin(a) * 0.9, Math.cos(a) * 0.85, -0.25 + (i % 2) * 0.25], [0.42, 0.42, 0.34]) }
    const cloak = later(p, 1, group(b, 0, 2.35, -0.3)); for (let i = 0; i < 15; i++) { const k = i % 3 - 1, z = (i / 3 | 0) * -0.45; add(cloak, 'ball', leaf[(i * 2 + (i / 3 | 0)) % 3], [k * 0.7, 0.25 - Math.abs(k) * 0.35, z], [0.45, 0.3, 0.42]) }
    const train = later(p, 1, group(p.tail)); for (let i = 0; i < 6; i++) add(train, 'ball', leaf[i % 3], [Math.sin(i) * 0.2, 0.1 - i * 0.2, -0.2 - i * 0.35], 0.5 - i * 0.045)
    for (const l of p.legs) { const r = later(p, 1, group(l, 0, -1.4, 0.1)); for (let i = 0; i < 5; i++) { const a = i * 1.257; add(r, 'cone', bark, [Math.sin(a) * 0.32, 0.05, Math.cos(a) * 0.32], [0.13, 0.65, 0.13], [1.25 * Math.cos(a), 0, -1.25 * Math.sin(a)]) } }
    circling(p, 2, 2.9, 10, (g, i) => add(g, 'ball', leaf[i % 3], [0, 0, 0], [0.3, 0.08, 0.18], [0.4, 0, 0.5]))
    const leaves = [tree, ruff, cloak, train]; for (const g of [...flames, ruff, cloak, train]) g.traverse(o => { o.castShadow = false }) // cheaper to draw
    p.morph = v => { // the old antlers give way to the burning ones, then the fire goes out as the leaves come in
      small.forEach(a => { a.visible = v < 1; a.scale.setScalar(Math.max(0.001, 1 - v)) }); flames.forEach(g => { g.visible = v > 0 && v < 2; g.scale.setScalar(Math.max(0.001, Math.min(1, 2 - v))) }); leaves.forEach(g => { g.visible = v > 1 })
    }
    return p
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
  lion() { const m = skin(['#e3b965'], ['#e0641e', 0.2], ['#2b2a7c', 0.3]), m2 = skin(['#fff0c9'], ['#ffc23a', 0.9], ['#ffd76a', 0.9]), p = Object.assign(quad({ m, m2, ears: 0, eye: '#fffbe0' }), { skins: [m, m2] }), mane = (n, r, l, mm) => { const g = group(p.head, 0, 0, -0.18); for (let i = 0; i < n; i++) { const a = i / n * 6.283; add(g, 'cone', mm, [Math.sin(a) * r, Math.cos(a) * r, 0], [0.24, l, 0.2], [0, 0, -a]) } return g }; circling(p, 2, 2.8, 9, (g, i) => { for (const r of [0, Math.PI / 3, -Math.PI / 3]) add(g, 'ball', shine('#ffe89a', 1.2), [0, 0, 0], [0.07, 0.26 + (i % 3) * 0.06, 0.07], [0, 0, r]) }); mane(12, 0.72, 0.7, mat('#c8803a')); later(p, 0, mane(16, 1.05, 1.1, shine('#ffd980', 0.8))); for (let i = 0; i < 4; i++) add(p.tail, 'ball', i == 3 ? shine('#ffd980', 1) : m, [0, i * 0.3, -i * 0.3 - 0.1], i == 3 ? 0.32 : 0.15)
    for (const k of [-1, 1]) { const w = later(p, 1, wing(p.body, k, shine('#fff0bf', 0.5), '#ffffff', 1.6)); w.position.set(k * 0.5, 2.4, -0.3); p.wings.push(w) } return p },
  king() { const m = skin(['#4a4668'], ['#5a22a8', 0.35], ['#dca22c', 0.35], ['#e8c26a', 0.15]), m2 = skin(['#2f2c49'], ['#c04dff', 0.8], ['#fff0b0', 0.85], ['#fff0c0', 0.5]), p = biped({ m, m2, shape: 'ball', eye: '#cdb8ff' }); const cloak = add(p.body, 'pole', '#383358', [0, 1.5, -0.65], [1.3, 2.7, 0.2]); p.morph = v => { cloak.visible = v < 0.9; cloak.scale.y = 2.7 * Math.max(0.01, 1 - v); cloak.position.y = 1.5 + 1.35 * Math.min(1, v) }; crown(p.head, 0.72, 0.5, 7, gold(), 0.7); const sw = group(p.armR, 0, -1.35, 0.1); add(sw, 'box', shine('#a995ff', 0.6), [0, 0, 1.7], [0.3, 0.1, 2.9]); add(sw, 'box', gold(), [0, 0, 0.25], [0.95, 0.18, 0.18]); p.skins = [m, m2]
    for (const k of [-1, 1]) { const w = later(p, 0, wing(p.body, k, shine('#8b78e6', 0.5), '#5a4e9c', 1.4)); w.position.set(k * 0.6, 2.2, -0.7); p.wings.push(w) } circling(p, 2.3, 2.7, 8, g => { add(g, 'box', shine('#ffd76a', 1), [0, -0.3, 0], [0.14, 1.3, 0.05]); add(g, 'box', gold(), [0, 0.42, 0], [0.5, 0.09, 0.09]); add(g, 'tube', '#6b4a30', [0, 0.6, 0], [0.05, 0.3, 0.05]) }); const halo = later(p, 1, group(p.head, 0, 0.5, -0.6)); add(halo, 'hoop', shine('#ffd36b', 1.4), [0, 0, 0], [1.5, 1.5, 1]); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; add(halo, 'cone', shine('#ffd36b', 1.2), [Math.sin(a) * 1.9, Math.cos(a) * 1.9, 0], [0.1, 0.6, 0.1], [0, 0, -a]) } return p },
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
