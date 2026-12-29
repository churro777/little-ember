// The places: levels, sky, golden tree and the world map.
import * as T from 'three'
import { mat, add, geos, glow, shared } from './models.js'
const { sin, cos, abs, min, max, PI, hypot, random } = Math
const rand = (a, b) => a + random() * (b - a), mix = (a, b, p) => a + (b - a) * p, pick = a => a[Math.floor(random() * a.length)]
const smooth = (a, b, v) => { const p = max(0, min(1, (v - a) / (b - a))); return p * p * (3 - 2 * p) }
let ox = 0, oz = 0 // where on the endless hills this level sits; new every time
const noise = (x, z) => (x += ox, z += oz, 0.5 + 0.22 * sin(x * 0.11 + z * 0.05) + 0.16 * sin(z * 0.13 - x * 0.07 + 2) + 0.12 * sin(x * 0.27 + z * 0.21 + 4))

const LAND = [ // ground, high ground, path, stone
  { a: '#7c8c4a', b: '#b39a4e', path: '#c2ad78', stone: '#a7a08c' },
  { a: '#42687a', b: '#6d93a0', path: '#93a9b4', stone: '#8799a8' },
  { a: '#8a5230', b: '#b8763a', path: '#c29a68', stone: '#9a8a78' },
  { a: '#b9cedd', b: '#f3f8fb', path: '#dbe6ee', stone: '#93abc0' },
  { a: '#b9b08c', b: '#d8cba8', path: '#efe6d2', stone: '#efe9de' },
  { a: '#38385a', b: '#5b5072', path: '#8b7a72', stone: '#6d6a88' },
]
const LEAF = [['#7f9a4a', '#a3a24a', '#c9a746'], ['#6f9fb0', '#8cb9c2', '#5a86a0'], ['#b8482e', '#d8743a', '#e09a42'], ['#e8f2f7', '#c4dbe8', '#a9c8dc'], ['#c9add6', '#e3c3d3', '#efd9b0'], ['#8a6a3c', '#b98d42', '#5a5178']]
const TUFT = [['#c9b25a', '#a8a850', '#dcc673'], ['#7fc9cc', '#5fa3b2', '#a8dcd6'], ['#c8803a', '#a85a30', '#d9a04c'], ['#ffffff', '#cfe3ee', '#b4d3e4'], ['#e9d9a0', '#d3c0e0', '#f5eccb'], ['#d8a648', '#8a72a8', '#b98d42']]

export function buildLevel(region, enc) {
  ox = random() * 400; oz = random() * 400
  const group = new T.Group(), own = [], pal = LAND[region], keep = o => (own.push(o), o)
  const arenas = enc.filter(e => e.type == 'mini' || e.type == 'boss'), gaps = enc.filter(e => e.type == 'gap').map(e => e.d), gates = enc.filter(e => e.type == 'door').map(e => e.d)
  const end = enc[enc.length - 1].d + 70
  function heightAt(x, z) {
    for (const d of gaps) if (abs(z + d) < 1.2) return -7
    let k = 1; for (const e of arenas) k = min(k, smooth(30, 42, abs(z + e.d)))
    const ax = abs(x), n = noise(x, z)
    if (region == 4) return -46 * smooth(0, 9, ax - mix(24, 9, k) - n * 2)
    const a = smooth(0, 14, ax - mix(24, 4, k))
    if (region == 1) return a * (n > 0.66 ? (n - 0.66) * 14 - 0.4 : -2.6)
    if (region == 3) return a * (n * 6 + 1) + smooth(22, 55, ax) * (8 + n * 24)
    return a * (region == 0 ? n * 6 : region == 2 ? n * 7 + 0.5 : n * 8 + 1.5)
  }
  // ground
  const len = end + 45, geo = new T.PlaneGeometry(110, len, 48, Math.ceil(len / 0.8)); geo.rotateX(-PI / 2); geo.translate(0, 0, 45 - len / 2)
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c = new T.Color(), ca = new T.Color(pal.a), cb = new T.Color(pal.b), cp = new T.Color(pal.path)
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = heightAt(x, z); pos.setY(i, y)
    c.copy(ca).lerp(cb, smooth(0.25, 0.85, noise(x * 2.3, z * 2.3))).lerp(cp, 0.75 * (1 - smooth(1.5, 4.5, abs(x + sin(z * 0.2) * 0.6)))).multiplyScalar(rand(0.92, 1.05) * (y < -3 ? 0.6 : 1)); c.toArray(col, i * 3)
  }
  geo.setAttribute('color', new T.BufferAttribute(col, 3)); geo.computeVertexNormals(); keep(geo)
  const ground = new T.Mesh(geo, keep(new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }))); ground.receiveShadow = true; group.add(ground)

  // many copies of one shape. items: [x, y, z, sx, sy, sz, rx, ry, rz]
  const m4 = new T.Matrix4(), q = new T.Quaternion(), eu = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3()
  const ico = keep(new T.IcosahedronGeometry(1, 1)), blade = keep(new T.ConeGeometry(1, 1, 3))
  function inst(g, cols, items, light = 0, shadow = true) {
    if (!items.length) return
    const m = keep(new T.MeshStandardMaterial({ flatShading: true, roughness: 0.9, side: T.DoubleSide })); if (light) { m.emissive.set(cols[0]); m.emissiveIntensity = light }
    const o = keep(new T.InstancedMesh(g, m, items.length))
    items.forEach((t, i) => { o.setMatrixAt(i, m4.compose(v.set(t[0], t[1], t[2]), q.setFromEuler(eu.set(t[6] || 0, t[7] || 0, t[8] || 0)), sc.set(t[3], t[4], t[5]))); o.setColorAt(i, c.set(cols[i % cols.length]).multiplyScalar(rand(0.88, 1.08))) })
    o.castShadow = shadow; o.receiveShadow = true; group.add(o)
  }
  const nearGap = z => gaps.some(d => abs(z + d) < 3.4), inArena = (x, z, r) => arenas.some(e => hypot(x, z + e.d) < r), nearGate = (x, z) => gates.some(d => abs(z + d) < 4 && abs(x) < 24)
  function spots(per100, x0, x1, soft, lo = -0.4) { // random places on dry land
    const out = []
    for (let i = per100 * len / 100; i > 0; i--) {
      const x = rand(x0, x1) * (random() < 0.5 ? -1 : 1), z = rand(-end + 4, 40), y = heightAt(x, z)
      if (y < lo || nearGap(z) || nearGate(x, z) || (!soft && inArena(x, z, 26))) continue
      out.push([x, y, z])
    }
    return out
  }
  const wide = region == 4 ? 9 : 48
  inst(blade, TUFT[region], spots(region == 3 ? 160 : 620, 2.4, region == 4 ? 9 : 26, true).map(([x, y, z]) => { const s = rand(0.35, 0.95) * (region == 1 ? 1.5 : 1); return [x, y + s * 0.4, z, 0.09, s, 0.09, rand(-0.25, 0.25), rand(0, 6), rand(-0.25, 0.25)] }), region == 1 || region == 5 ? 0.25 : 0, false)
  inst(geos.rock, [pal.stone], spots(28, 6.6, wide).map(([x, y, z]) => { const s = rand(0.3, 1.5); return [x + (x > 0 ? s : -s), y + s * 0.2, z, s, s * rand(0.6, 1), s, 0, rand(0, 6)] }))
  // trees
  const trees = spots([42, 46, 62, 60, 22, 26][region], 8, region == 4 ? 9.5 : 50), trunks = [], leaves = []
  for (const [x, y, z] of trees) {
    const s = rand(0.8, 1.5)
    if (region == 3) { trunks.push([x, y + 0.5 * s, z, 0.25 * s, 1.6 * s, 0.25 * s]); for (let i = 0; i < 3; i++) leaves.push([x, y + (2 + i * 1.35) * s, z, (1.7 - i * 0.45) * s, 2.3 * s, (1.7 - i * 0.45) * s, 0, rand(0, 6)]) }
    else {
      const h = (region == 2 ? 4.2 : 3) * s; trunks.push([x, y + h / 2 - 0.2, z, 0.24 * s, h + 0.4, 0.24 * s, rand(-0.08, 0.08), 0, rand(-0.08, 0.08)])
      if (region != 5 || random() < 0.4) for (let i = 0; i < 4; i++) { const a = i * 2.1 + s * 9, r = i ? 0.95 * s : 0; leaves.push([x + sin(a) * r, y + h + (i ? 0.2 : 1) * s, z + cos(a) * r, 1.35 * s, (region == 4 ? 1.3 : 1) * s, 1.35 * s, 0, a]) }
    }
  }
  inst(geos.pole, [['#6a4d34'], ['#5a6f80'], ['#573626'], ['#5d5048'], ['#a98f86'], ['#3a3048']][region], trunks); inst(region == 3 ? geos.cone : ico, LEAF[region], leaves, region == 5 ? 0.15 : 0)
  // something special for each place
  if (region == 0) { const f = spots(70, 2.6, 20, true); inst(ico, ['#fff0c0', '#f2c95c', '#f7e6e0'], f.map(([x, y, z]) => [x, y + 0.3, z, 0.1, 0.08, 0.1]), 0.2, false) }
  if (region == 2) { const m = spots(46, 5, 26).map(p => [...p, rand(0.4, 1.7)]); inst(geos.pole, ['#ecd9b4'], m.map(([x, y, z, s]) => [x, y + s * 0.5, z, s * 0.2, s, s * 0.2])); inst(geos.dome, ['#c23f34', '#d98a3a', '#a8352e'], m.map(([x, y, z, s]) => [x, y + s * 0.85, z, s * 0.75, s * 0.55, s * 0.75]), 0.12) }
  if (region == 3 || region == 4) inst(geos.cone, region == 3 ? ['#a9e4ff', '#c9f0ff'] : ['#ffe2a0', '#e6c8ff'], spots(26, 6.8, region == 3 ? 24 : 9).flatMap(([x, y, z]) => [0, 1, 2].map(i => { const s = rand(0.7, 2.1); return [x + i * 0.4, y + s * 0.4, z, 0.24, s, 0.24, rand(-0.3, 0.3), 0, (i - 1) * -0.4] })), 0.45)
  if (region == 5) inst(geos.hoop, ['#d9a441', '#b98432'], spots(30, 10, 40).map(([x, y, z]) => { const s = rand(1.5, 5); return [x, y - s * 0.2, z, s, s, s * 1.3, 0, rand(0, 3)] }), 0.35)
  if (region == 1 || region == 4) { // still water, or a sea of clouds
    const w = new T.Mesh(keep(new T.PlaneGeometry(500, len + 400)), keep(new T.MeshStandardMaterial(region == 1 ? { color: '#3f7f98', emissive: '#1c5068', emissiveIntensity: 0.6, roughness: 0.22, metalness: 0.35, transparent: true, opacity: 0.88 } : { color: '#efe0ea', emissive: '#cbb4cf', emissiveIntensity: 0.35, roughness: 1 })))
    w.rotation.x = -PI / 2; w.position.set(0, region == 1 ? -0.5 : -30, 45 - len / 2); group.add(w)
    const n = Array.from({ length: region == 1 ? 150 : 130 }, () => [rand(9, region == 1 ? 45 : 110) * (random() < 0.5 ? -1 : 1), 0, rand(-end - 20, 40)])
    if (region == 1) inst(geos.tube, ['#8fe3d0', '#6fc3c0', '#c9f3e6'], n.filter(p => heightAt(p[0], p[2]) < -0.8).map(([x, , z]) => { const s = rand(0.3, 0.8); return [x, -0.44, z, s, 0.05, s] }), 0.4, false)
    else inst(ico, ['#fff6f4', '#ead7ea'], n.map(([x, , z]) => { const s = rand(4, 12); return [x * 1.2, rand(-31, -24), z, s * 1.6, s * 0.45, s] }), 0.25, false)
  }
  // ruins
  const cols = spots(region == 4 ? 22 : 9, region == 4 ? 7 : 7.5, region == 4 ? 9 : 20).map(p => [...p, rand(1.2, 6), 0.55])
  for (const e of arenas) if (e.type == 'boss') for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * 2 * PI, x = sin(a) * 23, z = cos(a) * 23 - e.d; if (abs(x) > 6) cols.push([x, heightAt(x, z), z, i % 3 ? rand(3, 8) : 8.5, 0.85]) }
  enc.forEach((e, i) => { // arches over the path, between things to do
    const z = -(e.d - 9); if (i % 2 || i == 0 || nearGap(z) || inArena(0, z, 27) || gates.some(d => abs(z + d) < 8)) return
    for (const k of [-1, 1]) cols.push([k * 7.4, min(0, heightAt(k * 7.4, z)), z, 5.5, 0.7])
    const whole = random() < 0.55, a = new T.Mesh(keep(new T.TorusGeometry(7.4, 0.6, 5, 12, whole ? PI : PI * rand(0.3, 0.45))), mat(pal.stone)); a.position.set(0, 5.6, z); if (!whole && random() < 0.5) a.rotation.y = PI; a.castShadow = true; group.add(a)
  })
  inst(geos.tube, [pal.stone], cols.map(([x, y, z, h, r]) => [x, y + h / 2, z, r, h, r])); inst(geos.box, [pal.stone], cols.flatMap(([x, y, z, h, r]) => [[x, y + 0.15, z, r * 2.7, 0.6, r * 2.7], ...(h > 4 ? [[x, y + h, z, r * 2.6, 0.45, r * 2.6]] : [])]))
  for (const d of gaps) { const g = new T.Mesh(keep(new T.PlaneGeometry(50, 3)), keep(new T.MeshBasicMaterial({ color: ['#e8b45a', '#5fd0e0', '#e8803a', '#8fdcff', '#ffe0b0', '#c89a4a'][region], transparent: true, opacity: 0.5, blending: T.AdditiveBlending, depthWrite: false }))); g.rotation.x = -PI / 2; g.position.set(0, -4.2, -d); group.add(g) }

  const soft = (to, col_, size, o, y, z = 0) => { const s = glow(col_, size, o); keep(s.material); s.position.set(0, y, z); to.add(s); return s }
  // castle gate
  const leaves_ = [], st = mat(pal.stone)
  for (const d of gates) {
    const g = new T.Group(); g.position.z = -d; group.add(g)
    for (const k of [-1, 1]) {
      add(g, 'box', st, [k * 12.5, 2.5, 0], [16, 10, 1.8]); add(g, 'pole', st, [k * 4.6, 5.5, 0], [1.7, 14, 1.7]); add(g, 'cone', mat(LEAF[region][0]), [k * 4.6, 14.4, 0], [2, 4, 2]); add(g, 'pole', st, [k * 20, 5, 0], [2.1, 13, 2.1]); add(g, 'cone', mat(LEAF[region][0]), [k * 20, 13.6, 0], [2.5, 4.4, 2.5])
      for (let i = 0; i < 5; i++) add(g, 'box', st, [k * (7.6 + i * 2.5), 8, 0], [1.2, 1, 1.8])
      const leaf = new T.Group(); leaf.position.set(k * 3, 0, 0); g.add(leaf); leaf.userData.k = k; leaves_.push(leaf)
      add(leaf, 'box', '#5e412c', [-k * 1.48, 4.5, 0], [2.95, 9, 0.35]); for (const y of [1.6, 4.5, 7.4]) add(leaf, 'box', mat('#e8b84a', 0.15, 0.6), [-k * 1.48, y, 0], [2.95, 0.25, 0.48]); add(leaf, 'ball', mat('#ffd98a', 0.8), [-k * 2.4, 3.2, 0.3], 0.24)
    }
    add(g, 'box', st, [0, 10.1, 0], [8, 2.2, 2]); add(g, 'hoop', mat('#ffd36b', 0.7), [0, 10.1, 1.05], [0.7, 0.7, 1])
  }
  // treasure chests
  const chests = {}
  enc.forEach((e, i) => { if (e.type != 'chest') return
    const g = new T.Group(); g.position.set(0, 0, -e.d - 0.3); group.add(g); const band = mat('#e8b84a', 0.15, 0.6)
    add(g, 'box', '#7a4f2e', [0, 0.32, 0], [1.2, 0.64, 0.75]); for (const k of [-1, 1]) add(g, 'box', band, [k * 0.42, 0.32, 0], [0.12, 0.68, 0.8])
    const lid = new T.Group(); lid.position.set(0, 0.64, -0.37); g.add(lid); add(lid, 'box', '#8a5b36', [0, 0.14, 0.37], [1.24, 0.28, 0.8]); add(lid, 'box', band, [0, 0.05, 0.78], [0.24, 0.3, 0.08])
    chests[i] = { g, lid, light: soft(g, '#ffc866', 3.4, 0, 0.9) } })
  // campfire
  let fire = null, heat = 0
  for (const e of enc) if (e.type == 'camp') {
    const g = new T.Group(); g.position.z = -e.d; group.add(g)
    for (let i = 0; i < 9; i++) add(g, 'rock', st, [sin(i * 0.698) * 0.8, 0.08, cos(i * 0.698) * 0.8], 0.2); for (let i = 0; i < 4; i++) add(g, 'pole', '#5a3d28', [0, 0.18, 0], [0.1, 1.2, 0.1], [PI / 2, i * 0.8, 0.12])
    for (const k of [-1, 1]) add(g, 'pole', '#6a4a30', [k * 2.3, 0.25, -0.5], [0.27, 1.9, 0.27], [PI / 2, 0, k * 0.4])
    const f = new T.Group(); g.add(f); [['#ff7a2e', 0.42, 1.3], ['#ffb03c', 0.3, 1], ['#ffe6a0', 0.17, 0.65]].forEach(([col_, r, h]) => { const o = new T.Mesh(geos.cone, keep(new T.MeshBasicMaterial({ color: col_, transparent: true, opacity: 0.75, blending: T.AdditiveBlending, depthWrite: false }))); o.scale.set(r, h, r); o.position.y = h / 2 + 0.1; f.add(o) })
    const light = new T.PointLight('#ffa24a', 0, 22, 1.4); light.position.y = 1.4; g.add(light); f.visible = false; fire = { f, light, halo: soft(g, '#ff9a3c', 5, 0, 0.8) }
  }
  return { group, heightAt,
    door(p) { const e = smooth(0, 1, p); for (const l of leaves_) l.rotation.y = -l.userData.k * e * 1.75 },
    chest(i, p) { const h = chests[i]; if (!h) return; h.lid.rotation.x = -1.9 * smooth(0, 0.45, p); h.light.material.opacity = 0.8 * smooth(0.1, 0.5, p); const s = 1 - smooth(0.72, 1, p); h.g.visible = s > 0.01; h.g.scale.setScalar(max(0.01, s)) },
    camp(p) { heat = p },
    update(t) { if (!fire) return; const w = 1 + 0.06 * sin(t * 3.1) + 0.04 * sin(t * 5.3 + 1); fire.f.visible = heat > 0.01; fire.f.scale.set(heat, max(0.01, heat * w), heat); fire.f.rotation.y = t * 0.4; fire.light.intensity = 22 * heat * w; fire.halo.material.opacity = 0.6 * heat * w },
    dispose() { for (const o of own) if (!shared.has(o)) o.dispose() },
  }
}

const SKY = [['#28535c', '#6f9a90', '#e3c98a'], ['#0f1c38', '#2a4a70', '#7f9fb4'], ['#4a2f3c', '#a85f44', '#e8ab62'], ['#6b94b4', '#a9c8da', '#dfebf1'], ['#6d6296', '#c0a0c0', '#f3dcc0'], ['#15142f', '#3a3258', '#c08f4c']].map(a => a.map(c => new T.Color(c)))
const GOLDEN = ['#6a5230', '#c98f3c', '#f6d48a'].map(c => new T.Color(c))
export function makeSky() {
  const group = new T.Group(), now = SKY[0].map(c => c.clone()), goal = SKY[0].map(c => c.clone()), fog = new T.Fog(now[2].clone(), 28, 170)
  const dome = new T.Mesh(new T.SphereGeometry(500, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: now[0] }, b: { value: now[1] }, c: { value: now[2] } },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 a, b, c; varying vec3 d; void main(){ vec3 n = normalize(d); float brush = sin(n.x*9. + n.y*22.)*.5 + sin(n.z*13. - n.y*31. + n.x*4.)*.5; float h = n.y + brush*.018*smoothstep(.02,.2,n.y);
      vec3 k = mix(c, b, smoothstep(.03,.3,h)); k = mix(k, a, smoothstep(.25,.85,h)); gl_FragColor = vec4(k, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); dome.renderOrder = -10; dome.frustumCulled = false; group.add(dome)
  const sp = new Float32Array(600 * 3); for (let i = 0; i < 600; i++) { const a = rand(0, 6.283), y = rand(0.12, 1), r = Math.sqrt(1 - y * y); sp.set([cos(a) * r * 470, y * 470, sin(a) * r * 470], i * 3) }
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3))
  const stars = new T.Points(sg, new T.PointsMaterial({ color: '#e6ecff', size: 2, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false })); stars.renderOrder = -9; group.add(stars)
  const moon = new T.Mesh(new T.CircleGeometry(30, 40), new T.MeshBasicMaterial({ color: '#eaf1ff', transparent: true, opacity: 0, depthWrite: false, fog: false })), halo = glow('#a9c4f0', 190, 0)
  moon.position.set(-170, 175, -390); moon.lookAt(0, 0, 0); halo.position.copy(moon.position); moon.renderOrder = -8; halo.renderOrder = -9; group.add(moon, halo)
  // the golden tree
  const tree = new T.Group(); group.add(tree)
  const dark = new T.Color('#7d6540'), lit = new T.Color('#ffdc8c'), bark = new T.MeshBasicMaterial({ color: dark.clone(), fog: false }), tips = []
  const limb = (pts, r) => { const g = new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 12, r, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const j = Math.floor(i / 7), c = g.parameters.path.getPointAt(j / 12), s = 1 - 0.8 * j / 12; p.setXYZ(i, c.x + (p.getX(i) - c.x) * s, c.y + (p.getY(i) - c.y) * s, c.z + (p.getZ(i) - c.z) * s) } tree.add(new T.Mesh(g, bark)) }
  limb([[0, -15, 0], [2, 20, 0], [-2, 55, 0], [1, 100, 0]], 8)
  for (let i = 0; i < 13; i++) { const a = i * 2.4, y = 38 + i * 4.2, r = 46 - i * 1.7, x = cos(a) * r, z = sin(a) * r * 0.6; limb([[0, y - 12, 0], [x * 0.35, y + 4, z * 0.35], [x * 0.75, y + 12, z * 0.75], [x, y + 24, z]], 2.8 - i * 0.1); tips.push([x, y + 24, z], [x * 0.6, y + 13, z * 0.6]) }
  for (let i = 0; i < 6; i++) { const a = i * 1.05; limb([[0, 8, 0], [cos(a) * 9, 0, sin(a) * 9], [cos(a) * 26, -14, sin(a) * 20]], 4) }
  const lp = new Float32Array(1500 * 3), lc = new Float32Array(1500 * 3), k = new T.Color()
  for (let i = 0; i < 1500; i++) { const t = pick(tips), g = () => (random() + random() + random() - 1.5) * 21; lp.set([t[0] + g(), t[1] + g() * 0.65, t[2] + g()], i * 3); k.set(pick(['#ffcf6a', '#f2a93c', '#ffe9b0', '#d98f34'])).toArray(lc, i * 3) }
  const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(lp, 3)); lg.setAttribute('color', new T.BufferAttribute(lc, 3))
  const aura = glow('#ffc65c', 230, 0.2); aura.position.y = 72
  const lm = new T.PointsMaterial({ map: aura.material.map, vertexColors: true, size: 8, transparent: true, opacity: 0.3, blending: T.AdditiveBlending, depthWrite: false, fog: false }); tree.add(new T.Points(lg, lm), aura)
  let night = 0, nightGoal = 0, bright = 0.2, brightGoal = 0.2, close = false, last = 0
  tree.position.set(70, -6, -260)
  return { group, fog,
    look(region, gold = 0) { goal.forEach((c, i) => c.copy(SKY[region][i]).lerp(GOLDEN[i], gold)); nightGoal = (region == 1 ? 1 : region == 5 ? 0.6 : 0) * (1 - gold * 0.7) },
    tree(b, near) { brightGoal = b; if (near != close) { close = near; tree.position.set(near ? 0 : 70, near ? -10 : -6, near ? -190 : -260); tree.scale.setScalar(near ? 1.2 : 1) } },
    update(cam, t) {
      const e = 1 - Math.exp(-max(0, min(0.1, t - last)) * 1.6); last = t
      now.forEach((c, i) => c.lerp(goal[i], e)); fog.color.copy(now[2]); night += (nightGoal - night) * e; bright += (brightGoal - bright) * e
      stars.material.opacity = night * 0.8; stars.visible = moon.visible = halo.visible = night > 0.01; moon.material.opacity = night * 0.9; halo.material.opacity = night * 0.4
      bark.color.copy(dark).lerp(lit, bright); lm.opacity = 0.16 + bright * 0.5; aura.material.opacity = (0.1 + bright * 0.45) * (1 + 0.05 * sin(t * 0.7)); group.position.set(cam.position.x, 0, cam.position.z)
    } }
}

export function makeMap() {
  const group = new T.Group(), own = [], isles = [], places = []
  const sea = new T.Mesh(new T.CircleGeometry(60, 48), new T.MeshStandardMaterial({ color: '#1f3c4c', emissive: '#12303c', emissiveIntensity: 0.5, roughness: 0.35, metalness: 0.3 })); sea.rotation.x = -PI / 2; sea.position.y = -2.2; sea.receiveShadow = true; group.add(sea); own.push(sea.geometry, sea.material)
  const G = mat('#e8b84a', 0.3, 0.5), deco = [
    g => { for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.4, x = sin(a) * 1.6, z = cos(a) * 1.5; add(g, 'pole', '#6a4d34', [x, 0.4, z], [0.09, 0.8, 0.09]); add(g, 'ball', LEAF[0][i % 3], [x, 1.05, z], [0.5, 0.48, 0.5]) } for (const k of [-1, 1]) add(g, 'tube', '#c4bca4', [k * 0.5, 0.6, 0], [0.14, 1.2, 0.14]); add(g, 'box', '#c4bca4', [0, 1.25, 0], [1.4, 0.2, 0.35]) },
    g => { add(g, 'tube', mat('#5cc4dc', 0.35, 0.3), [0, 0.03, 0.2], [1.6, 0.08, 1.4]); for (let i = 0; i < 7; i++) { const a = -2 + i * 0.6; add(g, 'ball', mat('#e6f0ff', 1), [cos(a) * 0.7, 1.2 + sin(a) * 0.7, -0.2], 0.1 + 0.09 * sin(i * 0.52)) } for (let i = 0; i < 9; i++) add(g, 'cone', '#8fd6d0', [sin(i * 0.7) * 2, 0.35, cos(i * 0.7) * 1.9], [0.06, 0.8, 0.06]) },
    g => { for (let i = 0; i < 7; i++) { const a = i * 0.9, r = i ? 1.6 : 0.3; add(g, 'pole', '#573626', [sin(a) * r, 0.6, cos(a) * r], [0.1, 1.2, 0.1]); add(g, 'ball', LEAF[2][i % 3], [sin(a) * r, 1.5, cos(a) * r], [0.55, 0.65, 0.55]) } add(g, 'pole', '#ecd9b4', [0.9, 0.3, 0.5], [0.14, 0.6, 0.14]); add(g, 'dome', '#c23f34', [0.9, 0.5, 0.5], [0.5, 0.35, 0.5]) },
    g => { for (const [x, z, h] of [[0, -0.5, 2.9], [-1.1, 0.1, 1.9], [1.1, 0.2, 2.1]]) { add(g, 'cone', '#8fb0c8', [x, h / 2, z], [h * 0.42, h, h * 0.42]); add(g, 'cone', '#ffffff', [x, h * 0.8, z], [h * 0.19, h * 0.44, h * 0.19]) } for (let i = 0; i < 3; i++) add(g, 'cone', mat('#a9e4ff', 0.5), [i * 0.6 - 0.6, 0.35, 1.4], [0.13, 0.8, 0.13]) },
    g => { for (let i = 0; i < 6; i++) { const a = i * 1.047; add(g, 'tube', '#fff6ea', [sin(a) * 1.3, 0.65, cos(a) * 1.3], [0.13, 1.3, 0.13]) } add(g, 'tube', '#fff6ea', [0, 1.36, 0], [1.6, 0.16, 1.6]); add(g, 'dome', G, [0, 1.42, 0], [1.1, 0.9, 1.1]); for (let i = 0; i < 5; i++) add(g, 'ball', '#f7e6f0', [sin(i * 1.26) * 2.4, -0.7, cos(i * 1.26) * 2.4], [0.9, 0.35, 0.7]) },
    g => { add(g, 'pole', G, [0, 1.3, 0], [0.3, 2.6, 0.3]); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? 1.15 : 0; add(g, 'ball', mat(['#ffcf6a', '#f2a93c', '#ffe09a'][i % 3], 0.7), [sin(a) * r, 2.9 + (i % 3) * 0.4, cos(a) * r], [0.75, 0.6, 0.75]) } for (let i = 0; i < 5; i++) add(g, 'cone', G, [sin(i * 1.26) * 0.7, 0.2, cos(i * 1.26) * 0.7], [0.14, 1.4, 0.14], [cos(i * 1.26) * 1.2, 0, -sin(i * 1.26) * 1.2]) },
  ]
  for (let i = 0; i < 6; i++) {
    const g = new T.Group(), a = PI * 1.2 - i * PI * 0.4, x = i < 5 ? sin(a) * 9 : 0, z = i < 5 ? cos(a) * 9 : 0
    g.position.set(x, 0, z); add(g, 'tube', LAND[i].a, [0, -0.15, 0], [2.5, 0.35, 2.3]); add(g, 'cone', LAND[i].stone, [0, -1.5, 0], [2.4, 2.6, 2.2], [PI, 0, 0]); deco[i](g)
    const mine = new Map() // own copies of the paints, so each island can dim by itself
    g.traverse(o => { if (!o.isMesh) return; if (!mine.has(o.material)) { const m = o.material.clone(); m.userData = { c: m.color.clone(), e: m.emissiveIntensity }; own.push(m); mine.set(o.material, m) } o.material = mine.get(o.material) })
    const ember = new T.Group(), fl = add(ember, 'cone', mat('#ffb347', 2), [0, 0, 0], [0.2, 0.7, 0.2]), h = glow('#ff9a3c', 2.4, 0.7); own.push(h.material); fl.castShadow = false; ember.add(h); ember.position.set(0.4, 1.5, 1.9); ember.visible = false; g.add(ember)
    group.add(g); isles.push({ g, ember, paints: [...mine.values()], k: 0.6 }); places.push(new T.Vector3(x, [1.6, 2.2, 2.3, 3, 2.6, 4.4][i], z))
  }
  const halo = glow('#ffc65c', 9, 0.2); halo.position.y = 3; group.add(halo); own.push(halo.material)
  const light = new T.Group(), dot = add(light, 'ball', mat('#ffe08a', 2.2), [0, 0, 0], 0.26), beam = new T.PointLight('#ffd27a', 40, 12, 1.5), shine = glow('#ffcf6a', 3.4, 0.9); dot.castShadow = false; own.push(shine.material); light.add(beam, shine); light.position.set(0, 6, 0); group.add(light)
  let sel = 0, last = 0
  return { group, places, select(i) { sel = i },
    update(t, prog, open) {
      const e = 1 - Math.exp(-max(0, min(0.1, t - last)) * 3); last = t; let n = 0; for (const p of prog) if (p == 3) n++
      for (let i = 0; i < 6; i++) {
        const o = isles[i], on = i == sel, k = on ? 1.25 : open.includes(i) ? 0.95 : i < 5 && prog[i] == 3 ? 0.16 : 0.4
        o.k += (k - o.k) * e; o.g.position.y += ((on ? 0.8 : 0) + 0.08 * sin(t * 0.8 + i) - o.g.position.y) * e; const s = o.g.scale.x + ((on ? 1.14 : 1) - o.g.scale.x) * e; o.g.scale.setScalar(s)
        const lift = i == 5 ? 0.35 + n * 0.17 : 1; for (const m of o.paints) { m.color.copy(m.userData.c).multiplyScalar(o.k); m.emissiveIntensity = m.userData.e * o.k * lift }
        o.ember.visible = i < 5 && prog[i] == 3; o.ember.scale.set(2.4, 2.4 * (1 + 0.08 * sin(t * 3 + i)), 2.4) // beaten: the place goes dark, and one big flame burns there
      }
      halo.material.opacity = 0.08 + n * 0.13; const p = places[sel]; light.position.x += (p.x - light.position.x) * e; light.position.y += (p.y + 1.9 + 0.15 * sin(t * 1.5) - light.position.y) * e; light.position.z += (p.z - light.position.z) * e
    },
    dispose() { for (const o of own) o.dispose() } }
}
