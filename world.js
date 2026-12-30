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
  { a: '#6b2c22', b: '#9a4428', path: '#b87f58', stone: '#7d5a4e' },
  { a: '#b9cedd', b: '#f3f8fb', path: '#dbe6ee', stone: '#93abc0' },
  { a: '#6f7a68', b: '#949880', path: '#bdb6a8', stone: '#bdb8b0' },
  { a: '#4a4560', b: '#6b5c74', path: '#a08c74', stone: '#8a8096' },
]
const LEAF = [['#7f9a4a', '#a3a24a', '#c9a746'], ['#6f9fb0', '#8cb9c2', '#5a86a0'], ['#b8482e', '#d8743a', '#e09a42'], ['#e8f2f7', '#c4dbe8', '#a9c8dc'], ['#a8583c', '#c47a48', '#8a4a3a'], ['#d9a23c', '#f0c050', '#b9822e']]
const TUFT = [['#c9b25a', '#a8a850', '#dcc673'], ['#7fc9cc', '#5fa3b2', '#a8dcd6'], ['#8a3324', '#5e221c', '#b5563a'], ['#ffffff', '#cfe3ee', '#b4d3e4'], ['#e9d9a0', '#d3c0e0', '#f5eccb'], ['#d8a648', '#8a72a8', '#b98d42']]

export function buildLevel(region, enc) {
  ox = random() * 400; oz = random() * 400
  const group = new T.Group(), own = [], pal = LAND[region], keep = o => (own.push(o), o)
  const arenas = enc.filter(e => e.type == 'mini' || e.type == 'boss'), gaps = enc.filter(e => e.type == 'gap').map(e => e.d), gates = enc.filter(e => e.type == 'door').map(e => e.d)
  const end = enc[enc.length - 1].d + 70
  function heightAt(x, z) {
    for (const d of gaps) if (abs(z + d) < 1.2) return min(-7, land(x, z))
    return land(x, z)
  }
  function land(x, z) { // every place has its own shape. e: how far past the flat middle
    let k = 1; for (const e of arenas) k = min(k, smooth(30, 42, abs(z + e.d)))
    const ax = abs(x), n = noise(x, z), wob = 3 * noise(z * 2.1, x * 0.4 + 90), e = ax - mix(24, [4, 5, 5, 6, 9, 8][region], k) - (region == 5 ? 0 : wob)
    if (region == 0) return smooth(0, 14, e) * n * 5 + smooth(0.56, 0.64, noise(x * 0.8 + 50, z * 0.8)) * smooth(12, 22, e) * (5 + 9 * smooth(40, 110, ax)) // rolling meadow, flat-topped bluffs
    if (region == 1) return -2.6 * smooth(0, 5, e) // a causeway through a drowned land
    if (region == 2) return smooth(0, 5, e) * n * 1.5 + smooth(0.36, 0.5, noise(z * 1.6, (x > 0 ? 40 : 0) + 7)) * (smooth(3, 5.5, e) * (3 + n * 7) + smooth(13, 17, e) * n * 13) // a canyon with ragged walls
    if (region == 3) return x < 0 ? smooth(0, 10, e) * (n * 5 + 1.5) + smooth(11, 45, e) * (12 + n * 34) : -60 * smooth(0.5, 6, e + wob * 0.8) // a ledge: mountain on one side, nothing on the other
    if (region == 4) return -46 * smooth(0, 9, e)
    return 3 * smooth(1, 1.5, e) + 4.5 * smooth(13, 13.6, e) + 7 * smooth(30, 31, e) // a city in terraces
  }
  // ground
  // the grid is fine near the path and stretches out to the horizon at the sides and the far end
  const len = end + 45, geo = new T.PlaneGeometry(2, len, 72, Math.ceil(len / 0.8)); geo.rotateX(-PI / 2); geo.translate(0, 0, 45 - len / 2)
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c = new T.Color(), ca = new T.Color(pal.a), cb = new T.Color(pal.b), cp = new T.Color(pal.path), cs = new T.Color(pal.stone)
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i), past = max(0, -pos.getZ(i) - end + 20), x = 30 * u + 200 * u ** 5 + (abs(u) < 1 ? rand(-0.25, 0.25) : 0), z = pos.getZ(i) - past * past * 0.35
    pos.setXYZ(i, x, heightAt(x, z), z)
  }
  geo.computeVertexNormals(); const nor = geo.attributes.normal
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), worn = 2.1 + 1.6 * noise(z * 3, x * 2)
    c.copy(ca).lerp(cb, smooth(0.25, 0.85, noise(x * 2.3, z * 2.3))).lerp(cp, 0.85 * (1 - smooth(worn, worn + 1.1, abs(x + sin(z * 0.2) * 0.6))))
    c.lerp(cs, smooth(0.86, 0.68, nor.getY(i)) * 0.9).multiplyScalar(rand(0.9, 1.06) * (y < -3 ? 0.6 + 0.12 * sin(y * 1.7) : 1)); c.toArray(col, i * 3) // bare rock where it is steep
  }
  geo.setAttribute('color', new T.BufferAttribute(col, 3)); keep(geo)
  const ground = new T.Mesh(geo, keep(new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }))); ground.receiveShadow = true; group.add(ground)

  // many copies of one shape. items: [x, y, z, sx, sy, sz, rx, ry, rz]
  const m4 = new T.Matrix4(), q = new T.Quaternion(), eu = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3()
  const ico = keep(new T.IcosahedronGeometry(1, 1)), wind = { value: 0 }
  { const p = ico.attributes.position, shade = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.13 * sin(x * 5 + y * 3) * cos(z * 4 - y * 2), b = 0.62 + 0.42 * smooth(-0.9, 0.7, y); p.setXYZ(i, x * k, y * k, z * k); shade.push(b, b, b) } ico.setAttribute('color', new T.Float32BufferAttribute(shade, 3)) } // lumpy, and darker underneath
  const tuft = keep(new T.BufferGeometry()) // nine bent blades of grass, dark at the root
  { const p = [], shade = [], up = []; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.05 + i * 0.035, x = sin(a) * r, z = cos(a) * r, h = 1 - i * 0.06, w = 0.045, lean = 1.6 + (i % 3) * 0.5; p.push(x - cos(a) * w, 0, z + sin(a) * w, x + cos(a) * w, 0, z - sin(a) * w, x * lean + sin(a) * 0.12, h, z * lean + cos(a) * 0.12); shade.push(0.6, 0.6, 0.6, 0.6, 0.6, 0.6, 1.2, 1.2, 1.2); up.push(0, 1, 0, 0, 1, 0, 0, 1, 0) }
    for (const [k, v] of [['position', p], ['color', shade], ['normal', up]]) tuft.setAttribute(k, new T.Float32BufferAttribute(v, 3)) }
  function sway(m) { m.flatShading = false; m.onBeforeCompile = o => { o.uniforms.wind = wind
    o.vertexShader = 'uniform float wind;\n' + o.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed.x += (.12 + .16 * sin(wind * 1.5 + instanceMatrix[3].x * .3 + instanceMatrix[3].z * .22) + .04 * sin(wind * 4. + instanceMatrix[3].z * 2.)) * position.y * position.y;`)
    o.fragmentShader = o.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);') } } // lit like the ground from both sides
  function inst(g, cols, items, light = 0, shadow = true) {
    if (!items.length) return
    const m = keep(new T.MeshStandardMaterial({ flatShading: true, roughness: 0.9, side: T.DoubleSide, vertexColors: !!g.attributes.color })); if (g == tuft) sway(m); if (light) { m.emissive.set(cols[0]); m.emissiveIntensity = light }
    const o = keep(new T.InstancedMesh(g, m, items.length))
    items.forEach((t, i) => { o.setMatrixAt(i, m4.compose(v.set(t[0], t[1], t[2]), q.setFromEuler(eu.set(t[6] || 0, t[7] || 0, t[8] || 0)), sc.set(t[3], t[4], t[5]))); o.setColorAt(i, c.set(cols[i % cols.length]).multiplyScalar(rand(0.88, 1.08))) })
    o.castShadow = shadow; o.receiveShadow = true; group.add(o); return o
  }
  const lamps = [], near = (x, z) => hypot(x, z + (arenas.at(-1)?.d || 0)); let panes = null // the lights of the golden city, nearest to the big boss first
  const moving = [] // things that drift or spin: called with the time
  const nearGap = z => gaps.some(d => abs(z + d) < 3.4), inArena = (x, z, r) => arenas.some(e => hypot(x, z + e.d) < r), nearGate = (x, z) => gates.some(d => abs(z + d) < 4 && abs(x) < 24)
  function spots(per100, x0, x1, soft, lo = -0.4, near = 1) { // near: over 1 crowds them toward the path
    const out = []
    for (let i = per100 * len / 100; i > 0; i--) {
      const x = (x0 + (x1 - x0) * random() ** near) * (random() < 0.5 ? -1 : 1), z = rand(-end + 4, 40), y = heightAt(x, z)
      if (y < lo || nearGap(z) || nearGate(x, z) || (!soft && inArena(x, z, 26))) continue
      out.push([x, y, z])
    }
    return out
  }
  const dressed = '#' + cs.clone().lerp(new T.Color('#ffffff'), 0.12).getHexString(), bossAt = arenas.filter(e => e.type == 'boss').map(e => e.d)
  const paved = (x, z) => region != 2 && bossAt.some(d => hypot(x, z + d) < 14)
  const grass = [[4200, 32], [1500, 9], [900, 14], [420, 20], [700, 10], [420, 16]][region]
  inst(tuft, [...TUFT[region], pal.b, pal.a].map(k => '#' + new T.Color(k).lerp(cb, 0.3).getHexString()), spots(grass[0], 2.9, grass[1], true, -0.4, 1.6).filter(([x, , z]) => !paved(x, z) && noise(x * 4, z * 4) + rand(-0.12, 0.12) > 0.42).map(([x, y, z]) => { const s = (rand(0.4, 0.75) + 0.6 * smooth(4, 12, abs(x))) * (region == 0 ? 1.15 : region == 1 ? 1 : 0.65), w = s * rand(1.1, 1.8); return [x, y - 0.05, z, w, s, w, 0, rand(0, 6)] }), region == 1 ? 0.12 : 0, false) // short beside the path
  inst(geos.rock, [pal.stone], spots(region == 2 ? 70 : 40, 3, 6, true).filter(([x, , z]) => !paved(x, z)).map(([x, y, z]) => { const s = rand(0.08, 0.3); return [x, y + s * 0.3, z, s, s * 0.8, s, 0, rand(0, 6)] }))

  // building blocks. Each list is drawn in one go at the end.
  const box = [], tube = [], pole = [], rock = [], cone = [], ring = [], wood = [], leaf = [], far = { box: [], pole: [], rock: [], cone: [], tube: [] }
  const arch = keep(new T.TorusGeometry(1, 0.13, 5, 12, PI)), up = new T.Vector3(0, 1, 0), dir = new T.Vector3()
  const stick = (to, a, b, r) => { dir.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = dir.length(); eu.setFromQuaternion(q.setFromUnitVectors(up, dir.divideScalar(l))); to.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r, l, r, eu.x, eu.y, eu.z]) } // from a to b
  const pillar = (x, y, z, h, r, cap) => { tube.push([x, y + h / 2, z, r, h, r]); box.push([x, y + 0.15, z, r * 2.7, 0.6, r * 2.7]); if (cap) box.push([x, y + h, z, r * 2.6, 0.45, r * 2.6]) }
  const wall = (x, z, a, n, top) => { for (let i = 0; i < n; i++) { const h = top * (1 - i / n) * rand(0.75, 1.1) + 0.5, X = x + cos(a) * i * 1.15, Z = z - sin(a) * i * 1.15; if (!nearGap(Z)) box.push([X, heightAt(X, Z) + h / 2 - 0.4, Z, 1.18, h + 0.8, 0.75, 0, a]) } }
  const slabs = [], slab = (x, z, w, l, a) => slabs.push([x, rand(-0.035, -0.015), z, w, 0.1, l, rand(-0.01, 0.01), a, rand(-0.01, 0.01)])
  const road = (half, full) => { for (let z = 40; z > -end; z -= 1.15) if (!nearGap(z) && !paved(0, z)) for (let i = -half; i <= half; i++) if (random() < full) slab(i * 1.05 + rand(-0.06, 0.06), z + rand(-0.06, 0.06), rand(0.82, 1), rand(0.9, 1.08), rand(-0.05, 0.05)) }
  const floor = full => { for (const d of bossAt) for (let r = 1.2; r < 14; r += 1.45) { const n = Math.round(r * 2 * PI / 1.7); for (let i = 0; i < n; i++) if (random() < full - r * 0.03) { const a = i / n * 2 * PI + r; slab(sin(a) * r, cos(a) * r - d, r * 2 * PI / n - 0.12, 1.32, a) } } }
  const around = (n, r, f) => { for (const d of bossAt) for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * 2 * PI, x = sin(a) * r, z = cos(a) * r - d; if (abs(x) > 6) f(x, z, a, i) } } // in a ring about the big boss
  const along = (step, f) => { for (let z = 20, i = 0; z > -end - 20; z -= step, i++) f(z, i) }
  const clear = (z, r = 4) => !nearGap(z) && !gates.some(d => abs(z + d) < r + 3) && !arenas.some(e => abs(z + e.d) < 25) // room for something tall beside the path
  const over = f => enc.forEach((e, i) => { const z = -(e.d - 9); if (i % 2 || i == 0 || nearGap(z) || inArena(0, z, 27) || gates.some(d => abs(z + d) < 8)) return; f(z, i) }) // things to walk under
  const lake = (r, y, o) => { for (const d of bossAt) { const w = new T.Mesh(keep(new T.CircleGeometry(r, 48)), keep(new T.MeshStandardMaterial({ roughness: 0.12, metalness: 0.5, transparent: true, ...o }))); w.rotation.x = -PI / 2; w.position.set(0, y, -d); w.receiveShadow = true; group.add(w) } }
  const castle = (x, y, z, S, tall, root) => { far.box.push([x, y + 4 * S - root / 2, z, 13 * S, 10 * S + root, 9 * S], [x, y + 9 * S, z, 6 * S, 10 * S, 6 * S]); for (const [X, Z, h] of [[-6.5, -4, 15], [6.5, -4, 18], [-6.5, 4, 13], [6.5, 4, 16], [0, 0, 27], [-3, 3, 20], [3.4, 2, 22]]) { const H = h * S * tall; far.pole.push([x + X * S, y + (H - root) / 2 - 1, z + Z * S, 1.7 * S, H + root, 1.7 * S]); far.cone.push([x + X * S, y + H + 3 * S * tall - 1.4 * S, z + Z * S, 2 * S, 6 * S * tall, 2 * S]) } }
  const bushy = (x, y, z, s, h, flat) => { wood.push([x, y + h / 2 - 0.2, z, 0.24 * s, h + 0.4, 0.24 * s, rand(-0.08, 0.08), 0, rand(-0.08, 0.08)]); for (let i = 0; i < 4; i++) { const a = i * 2.1 + s * 9, r = i ? 0.95 * s : 0; leaf.push([x + sin(a) * r, y + h + (i ? 0.2 : 1) * s * flat, z + cos(a) * r, 1.35 * s, s * flat, 1.35 * s, 0, a]) } }

  if (region == 0) { // an open meadow, with a broken viaduct striding across it and a castle on the bluffs
    for (const [x, y, z] of spots(34, 9, 60)) { const s = rand(0.8, 1.5); bushy(x, y, z, s, 3 * s, 1) }
    inst(ico, ['#fff0c0', '#f2c95c', '#f7e6e0'], spots(110, 2.6, 20, true).map(([x, y, z]) => [x, y + 0.3, z, 0.1, 0.08, 0.1]), 0.2, false)
    along(9, (z, i) => { const x = -36 + 5 * sin(z * 0.02), gone = sin(i * 1.7 + ox) > 0.88, top = gone ? rand(5, 12) : 19; if (arenas.some(e => abs(z + e.d) < 12)) return; box.push([x, top / 2 - 1, z, 2.6, top + 2, 2.2]); if (!gone && sin((i + 1) * 1.7 + ox) <= 0.88) { ring.push([x, 14.6, z - 4.5, 3.9, 3.9, 7, 0, PI / 2]); box.push([x, 19.4, z - 4.5, 3, 1.4, 9.2]) } })
    along(130, z => { rock.push([58, 4, z - 40, 20, 15, 17, 0, 1]); castle(56, 17, z - 40, 1.25, 1, 16) })
    for (const [x, , z] of spots(7, 10, 26)) wall(x, z, rand(0, 3), 5, rand(2, 4.5))
    for (const [x, , z] of spots(6, 6.5, 14)) for (let i = 0; i < 4; i++) { const X = x + (x > 0 ? 1 : -1) * (i % 2) * 1.3, Z = z + (i >> 1) * 1.7, h = rand(0.7, 1.3); if (!nearGap(Z)) box.push([X, heightAt(X, Z) + h * 0.35, Z, 0.6, h, 0.2, rand(-0.2, 0.2), rand(-0.3, 0.3), rand(-0.22, 0.22)]) }
    over(z => { for (const k of [-1, 1]) pillar(k * 7.4, min(0, heightAt(k * 7.4, z)), z, 5.5, 0.7, true); ring.push([0, 5.6, z, 7.4, 7.4, 5]) })
    floor(0.92); around(16, 23, (x, z, a, i) => pillar(x, heightAt(x, z), z, i % 3 ? rand(3, 8) : 8.5, 0.85, true))
  }
  if (region == 1) { // a stone causeway through a misty lake full of sunken houses, under a great academy
    road(2, 0.8); lake(23, 0.05, { color: '#3f7f98', emissive: '#1c5068', emissiveIntensity: 0.5, opacity: 0.6 })
    const lakeAt = (n, x0, x1) => Array.from({ length: Math.ceil(n * len / 100) }, () => [rand(x0, x1) * (random() < 0.5 ? -1 : 1), rand(-end - 10, 35)]).filter(([x, z]) => heightAt(x, z) < -1.5)
    for (const [x, z] of lakeAt(9, 13, 45)) { const s = rand(2.5, 5), a = rand(0, 3), t = rand(-0.16, 0.16); box.push([x, -0.4, z, s * 1.5, s, s, t, a, t]); for (const k of [-1, 1]) box.push([x + sin(a) * k * s * 0.24, s * 0.52, z + cos(a) * k * s * 0.24, s * 1.7, 0.25, s * 0.78, t + k * 0.72, a, t]) } // houses up to their roofs in water
    for (const [x, z] of lakeAt(9, 11, 40)) { if (random() < 0.5) pillar(x, -1.5, z, rand(3, 9), 0.6, random() < 0.5); else for (let i = 0; i < 4; i++) box.push([x + i * 1.2, 0.8 - i * 0.5, z, 1.2, rand(3, 5) - i * 0.8, 0.7]) }
    for (const [x, z] of lakeAt(13, 12, 50)) { const s = rand(0.9, 1.7), t = rand(-0.9, 0.9); stick(wood, [x, -1.5, z], [x + t, 5.5 * s, z], 0.2 * s); for (let i = 0; i < 3; i++) leaf.push([x + t * (1 - i * 0.2) + (i - 1) * 1.1 * s, (5.6 - i * 0.9) * s, z + (i % 2) * s, (2.6 - i * 0.4) * s, 0.42 * s, (2.2 - i * 0.3) * s]) } // flat-topped trees standing in the lake
    for (const [x, z] of lakeAt(8, 40, 100)) { const h = rand(9, 30); rock.push([x, h * 0.3, z, rand(2.5, 5), h, rand(2.5, 5), 0, rand(0, 6), rand(-0.1, 0.1)]) } // needles of rock
    along(150, z => { rock.push([-66, 0, z - 60, 17, 24, 17, 0, 1], [-58, -2, z - 52, 9, 15, 9]); castle(-66, 20, z - 60, 1.5, 1.45, 14) })
    inst(geos.cone, ['#4f9cff', '#6fc0ff', '#5a7cf0'], spots(130, 3, 8, true).flatMap(([x, y, z]) => [0, 1, 2].map(i => [x + i * 0.12 - 0.12, y + 0.14, z + (i % 2) * 0.12, 0.045, 0.34, 0.045, 0, 0, (1 - i) * 0.5])), 0.55, false) // glowing blue flowers
    along(14, (z, i) => { const s = glow('#a9c8e8', 30, 0.1); keep(s.material); s.scale.set(46, 9, 1); s.position.set((i % 2 ? 1 : -1) * rand(20, 34), 1.5, z); group.add(s) }) // mist
    over(z => { for (const k of [-1, 1]) { pillar(k * 3.9, 0, z, 3.4, 0.3, true); const s = glow('#8fd0ff', 2.6, 0.7); keep(s.material); s.position.set(k * 3.9, 4.1, z); group.add(s); cone.push([k * 3.9, 4.1, z, 0.22, 0.7, 0.22]) } }) // blue lamps
    around(10, 24, (x, z) => pillar(x, -1.5, z, rand(4, 10), 0.8, random() < 0.5))
  }
  if (region == 2) { // a burnt red canyon: dead trees, toadstools as big as houses, bones, and a lonely tower
    for (const [x, y, z] of spots(46, 6.5, 46)) { const s = rand(0.8, 1.7), t = rand(-0.8, 0.8), top = [x + t * s, y + 4.4 * s, z + rand(-0.5, 0.5)]; stick(wood, [x, y - 0.4, z], top, 0.27 * s)
      for (let i = 0; i < 5; i++) { const a = i * 2.4 + s * 7, f = 0.45 + i * 0.13, b = [x + t * s * f, y + 4.4 * s * f, z], c = [b[0] + sin(a) * 1.3 * s, b[1] + rand(0.6, 1.2) * s, b[2] + cos(a) * 1.3 * s]; stick(wood, b, c, 0.11 * s); stick(wood, c, [c[0] + sin(a + 0.9) * 0.8 * s, c[1] + 0.9 * s, c[2] + cos(a + 0.9) * 0.8 * s], 0.06 * s) } }
    const shroom = spots(26, 6, 34).map(p => [...p, random() < 0.3 ? rand(3.5, 7) : rand(0.5, 1.8), rand(-0.1, 0.1)]).filter(p => abs(p[0]) > 5 + p[3] * 1.1)
    inst(geos.pole, ['#e6c9a4'], shroom.map(([x, y, z, s, t]) => [x, y + s * 0.5 - 0.2, z, s * 0.17, s + 0.4, s * 0.17, t, 0, t])); inst(geos.dome, ['#d8402f', '#c23f34', '#e07a35'], shroom.map(([x, y, z, s, t]) => [x, y + s * 0.88, z, s * 0.75, s * 0.42, s * 0.75, t, 0, t]), 0.15)
    along(120, (z, i) => { const x = i % 2 ? 40 : -40, y = heightAt(x, z - 45); far.pole.push([x, y + 24, z - 45, 4.6, 52, 4.6]); far.tube.push([x, y + 50, z - 45, 4.6, 5, 4.6], [x, y + 36, z - 45, 4.5, 1.2, 4.5]); for (let j = 0; j < 8; j++) { const a = j * 0.785; far.box.push([x + sin(a) * 4, y + 53.6, z - 45 + cos(a) * 4, 1.5, 2.6, 1.5, 0, a]) } })
    const bone = [], spine = []; over(z => { for (let i = 0; i < 4; i++) { const w = 6.8 - i * 0.6; bone.push([0, -0.8, z - i * 3.4, w, w * 1.25, 5, -0.22]) } for (let i = 0; i < 7; i++) spine.push([0, 7.5 - i * 0.37, z - 1.7 - i * 1.7, 0.45, 0.4, 0.75]) }); inst(geos.rock, ['#e8d8b8'], spine); inst(keep(new T.TorusGeometry(1, 0.055, 5, 14, PI)), ['#e8d8b8'], bone) // ribs of something very big
    const steel = [], hilt = []; around(15, 19, (x, z, a, i) => { const h = rand(2.6, 5), t = rand(-0.25, 0.25), R = z + (i % 3) * 2; const at = f => { const o = v.set(0, h * f, 0).applyEuler(eu.set(t, a, t)); return [x + o.x, o.y - 0.3, R + o.z] }; steel.push([...at(0.36), 0.62, h * 0.72, 0.1, t, a, t]); hilt.push([...at(0.73), 1.25, 0.2, 0.26, t, a, t], [...at(0.86), 0.16, h * 0.24, 0.16, t, a, t], [...at(1), 0.34, 0.34, 0.34, t, a + 0.78, t]) }); inst(geos.box, ['#a9a6b0'], steel); inst(geos.box, ['#c9963c'], hilt) // old swords left standing
    around(9, 28, (x, z) => rock.push([x, heightAt(x, z), z, rand(2, 4), rand(4, 9), rand(2, 4), rand(-0.2, 0.2), rand(0, 6), rand(-0.2, 0.2)]))
  }
  if (region == 3) { // a snowy ledge above a bottomless drop, with peaks all around and giants' chains
    for (const [x, y, z] of spots(95, 9, 50)) { if (x > 0) continue; const s = rand(0.8, 1.9); wood.push([x, y + 0.5 * s, z, 0.25 * s, 1.6 * s, 0.25 * s]); for (let i = 0; i < 3; i++) leaf.push([x, y + (2 + i * 1.35) * s, z, (1.7 - i * 0.45) * s, 2.3 * s, (1.7 - i * 0.45) * s, 0, rand(0, 6)]) }
    const peak = [], cap = []; along(17, (z, i) => { const x = rand(42, 125), h = rand(55, 105), w = rand(11, 19), t = rand(-0.08, 0.08); peak.push([x, h / 2 - 62, z, w, h, w * 0.8, 0, rand(0, 6)]); cap.push([x, h - 62 - h * 0.17 + 0.6, z, w * 0.37, h * 0.36, w * 0.31, 0, rand(0, 6)]) }); inst(geos.cone, ['#4f6f90', '#5f7f9e'], peak, 0, false); inst(geos.cone, ['#ffffff'], cap, 0, false)
    const link = []; over(z => { pillar(9.2, 0, z, 6.5, 1, true); for (let i = 0; i < 26; i++) { const f = i / 25; link.push([9.2 + f * 46, 6.2 - sin(f * PI) * 7 + f * 14, z - f * 16, 1.1, 0.7, 1.4, i % 2 ? PI / 2 : 0, 0.33, 0.1]) } }); inst(geos.hoop, ['#4f5d6c'], link) // chains out over the drop
    inst(geos.cone, ['#a9e4ff', '#c9f0ff'], spots(22, 6.8, 22).flatMap(([x, y, z]) => [0, 1, 2].map(i => { const s = rand(0.7, 2.4); return [x + i * 0.4, y + s * 0.4, z, 0.24, s, 0.24, rand(-0.3, 0.3), 0, (i - 1) * -0.4] })), 0.45)
    lake(17, 0.03, { color: '#9fd4ec', emissive: '#6fb4d8', emissiveIntensity: 0.25, opacity: 0.75, metalness: 0.2 }) // the dragon's frozen pool
    const ice = []; around(18, 21, (x, z, a, i) => { for (const j of [-1, 0, 1]) { const h = (j ? 0.6 : 1) * rand(4, 9); ice.push([x + j * 0.9, h * 0.4, z, 0.42, h, 0.42, 0, a, -j * 0.35 + rand(-0.1, 0.1)]) } }); inst(geos.cone, ['#a9e4ff', '#d4f3ff'], ice, 0.35)
  }
  if (region == 4) { // a great stone city that broke into pieces and floats in a storm
    road(4, 0.86); floor(1.15)
    along(5.5, (z, i) => { if (!clear(z)) return; for (const k of [-1, 1]) { const whole = sin(i * 1.3 + k * 2 + ox) > -0.35, next = sin((i + 1) * 1.3 + k * 2 + ox) > -0.35; pillar(k * 7.6, 0, z, whole ? 8 : rand(0.8, 5), 0.62, whole); if (whole && next && clear(z - 5.5)) box.push([k * 7.6, 8.7, z - 2.75, 1.7, 1.1, 5.9]) } }) // a colonnade
    around(20, 22, (x, z, a, i) => { pillar(x, 0, z, 9, 0.8, true); if (i % 4) box.push([x, 9.8, z, 7.6, 1.2, 1.8, 0, a]) })
    along(125, (z, i) => { const x = i % 2 ? 70 : -70, Z = z - 55; far.rock.push([x, -18, Z, 27, 17, 25, 0, 1]); [[19, 10], [15.5, 10], [12, 9], [7, 12]].reduce((y, [R, h]) => { far.tube.push([x, y + h / 2, Z, R * 0.86, h, R * 0.86], [x, y + h, Z, R, 1.4, R]); for (let j = 0; j < 14; j++) { const a = j / 14 * 2 * PI; far.pole.push([x + sin(a) * R * 0.95, y + h / 2, Z + cos(a) * R * 0.95, 0.9, h, 0.9]) } return y + h }, -5) }) // round towers in tiers
    const adrift = new T.Group(), was = group.children.length
    const bits = Array.from({ length: Math.ceil(len * 0.55) }, () => { const s = random() < 0.2 ? rand(3, 6) : rand(0.4, 1.8); return [rand(16, 80) * (random() < 0.5 ? -1 : 1), rand(-14, 34), rand(-end - 30, 25), s * rand(1, 1.8), s * rand(0.5, 1), s * rand(0.8, 1.4), rand(-0.6, 0.6), rand(0, 6), rand(-0.6, 0.6)] })
    inst(geos.rock, [pal.stone], bits.filter((_, i) => i % 3), 0, false); inst(geos.box, [dressed], bits.filter((_, i) => i % 3 == 0), 0, false); inst(geos.tube, [dressed], bits.filter(b => b[3] > 3).map(([x, y, z, w]) => [x, y + w * 0.7, z, w * 0.16, w * 1.5, w * 0.16, 0.12, 0, 0.12]), 0, false)
    while (group.children.length > was) adrift.add(group.children[was]); group.add(adrift); moving.push(t => { adrift.position.y = sin(t * 0.35) * 0.9 })
    const funnel = keep(new T.LatheGeometry(Array.from({ length: 16 }, (_, i) => new T.Vector2(3 + (i / 15) ** 2 * 20 + (i % 2), i * 6 - 32)), 9)), air = keep(new T.MeshStandardMaterial({ color: '#d9cba8', flatShading: true, transparent: true, opacity: 0.34, side: T.DoubleSide, depthWrite: false }))
    along(150, (z, i) => { const o = new T.Mesh(funnel, air); o.position.set(i % 2 ? -95 : 92, 0, z - 100); group.add(o); moving.push(t => { o.rotation.y = t * 0.5; o.rotation.z = sin(t * 0.3) * 0.05 }) }) // whirlwinds
    over(z => { for (const k of [-1, 1]) box.push([k * 6, 4.5, z, 2, 9, 2]); box.push([0, 9.8, z, 16, 1.8, 2.4], [0, 11.2, z, 11, 1.1, 2]) })
  }
  if (region == 5) { // the avenue of a golden city, with the roots of the great tree climbing over it
    road(5, 0.93); floor(1.2)
    const win = [], dome = []
    for (const k of [-1, 1]) for (const [x0, gap_, tall] of [[14.5, 9, 7], [27, 11, 11], [48, 15, 17]]) for (let z = 30; z > -end - 40; z -= gap_ + rand(0, 3)) {
      if (gates.some(d => abs(z + d) < 8) || arenas.some(e => abs(z + e.d) < 42 && x0 < 26) || nearGap(z)) continue
      const x = k * (x0 + (arenas.some(e => abs(z + e.d) < 42) ? 12 : 0)), y = heightAt(x, z), w = rand(5, 7.5), h = tall * rand(0.75, 1.25), l = gap_ * 0.72; box.push([x, y + h / 2 - 2, z, w, h + 4, l], [x, y + h, z, w + 0.7, 0.5, l + 0.7])
      if (random() < 0.3) { tube.push([x, y + h + 1, z, w * 0.36, 2, w * 0.36]); dome.push([x, y + h + 2, z, w * 0.42, w * 0.42, w * 0.42]); cone.push([x, y + h + 2 + w * 0.5, z, 0.2, w * 0.5, 0.2]) } else cone.push([x, y + h + 2, z, w * 0.72, 4, l * 0.72])
      for (let j = 0; j < 3; j++) for (let f = 1.6; f < h - 1; f += 2.6) if (random() < 0.7) win.push([x - k * (w / 2 + 0.02), y + f, z + (j - 1) * l * 0.28, 0.1, 1.2, 0.6])
    }
    win.sort((a, b) => near(a[0], a[2]) - near(b[0], b[2])); inst(geos.box, ['#2a2140'], win.map(([x, y, z, w, h, l]) => [x, y, z, w * 0.8, h, l]), 0, false); panes = inst(geos.box, ['#ffc860'], win, 0.9, false)
    along(11, z => { if (!clear(z)) return; for (const k of [-1, 1]) { pillar(k * 6.9, 0, z, 4.6, 0.4, true); const s = glow('#ffc45a', 2.4, 0.6); keep(s.material); s.position.set(k * 6.9, 5.4, z); group.add(s); lamps.push(s); dome.push([k * 6.9, 5, z, 0.4, 0.4, 0.4]) } })
    for (const [x, y, z] of spots(7, 6.8, 7.6)) if (clear(z)) bushy(x, y, z, 0.9, 2.8, 1)
    inst(geos.ball, LEAF[5], spots(420, 0.4, 9, true).map(([x, y, z]) => [x, y + 0.07, z, 0.1, 0.015, 0.07, 0, rand(0, 6)]), 0.4, false) // fallen leaves of gold
    const bark = mat('#a9762e', 0.18); over((z, i) => { for (const [dz, r, h] of [[0, 1, 9], [2.6, 0.55, 7.2]]) { const g = keep(new T.TubeGeometry(new T.CatmullRomCurve3([[-24, 4, 5], [-11, h * 0.75, 1], [0, h, -1], [9, h * 0.72, 1], [13, 1, 3], [15, -2, 4]].map(([x, y, w]) => new T.Vector3(i % 4 ? x : -x, y, z + w + dz))), 22, r, 7)), o = new T.Mesh(g, bark); o.castShadow = o.receiveShadow = true; group.add(o) } })
    around(16, 23, (x, z, a, i) => { pillar(x, 0, z, 9, 0.85, true); dome.push([x, 9.2, z, 0.9, 0.9, 0.9]); const s = glow('#ffc45a', 6, 0.75); keep(s.material); s.position.set(x, 9.8, z); group.add(s); lamps.push(s) })
    lamps.sort((a, b) => Math.round(near(a.position.x, a.position.z)) - Math.round(near(b.position.x, b.position.z)))
    inst(geos.dome, ['#e0a83c'], dome, 0.2)
  }
  if (region == 3 || region == 4 || region == 1) { // cloud, or water
    const w = new T.Mesh(keep(new T.PlaneGeometry(700, len + 500)), keep(new T.MeshStandardMaterial(region == 1 ? { color: '#3f7f98', emissive: '#1c5068', emissiveIntensity: 0.6, roughness: 0.22, metalness: 0.35, transparent: true, opacity: 0.88 } : { color: region == 3 ? '#b9d0e0' : '#c9b48c', emissive: region == 3 ? '#7f9fb8' : '#8a7450', emissiveIntensity: 0.35, roughness: 1 })))
    w.rotation.x = -PI / 2; w.position.set(0, region == 1 ? -0.4 : -30, 45 - len / 2); group.add(w)
    const n = Array.from({ length: 140 }, () => [rand(9, region == 1 ? 45 : 110) * (random() < 0.5 ? -1 : 1), rand(-end - 20, 40)])
    if (region == 1) inst(geos.tube, ['#8fe3d0', '#6fc3c0', '#c9f3e6'], n.filter(p => heightAt(...p) < -0.8).map(([x, z]) => { const s = rand(0.3, 0.8); return [x, -0.35, z, s, 0.05, s] }), 0.4, false)
    else inst(ico, region == 3 ? ['#f4fafd', '#d3e2ec'] : ['#f0dfb8', '#d0bd96'], n.filter(p => region == 4 || p[0] > 0).map(([x, z]) => { const s = rand(4, 12); return [x * 1.2 + (region == 3 ? 14 : 0), rand(-31, -24), z, s * 1.6, s * 0.45, s] }), 0.25, false)
  }
  const st1 = [pal.stone, dressed], roofs = [['#7d8a5a'], ['#4f7590'], ['#8a4030'], ['#e8f2f7'], ['#a8583c'], ['#c98f34']][region]
  inst(geos.box, st1, box); inst(geos.tube, st1, tube); inst(geos.pole, st1, pole); inst(geos.rock, [pal.stone], rock); inst(geos.cone, roofs, cone, region == 1 ? 0.3 : 0); inst(arch, st1, ring)
  inst(geos.pole, [['#6a4d34'], ['#4a5f70'], ['#2e1c1c'], ['#5d5048'], ['#6d5a48'], ['#6a4d34']][region], wood); inst(region == 3 ? geos.cone : ico, LEAF[region], leaf, region == 5 ? 0.15 : 0)
  for (const [k, items] of Object.entries(far)) inst(geos[k], k == 'cone' ? roofs : [pal.stone], items, 0, false)
  inst(geos.box, [0.25, 0.5, 0.75].map(k => '#' + cs.clone().lerp(cp, k).getHexString()), slabs, 0, false)
  for (const d of gaps) { const g = new T.Mesh(keep(new T.PlaneGeometry(region == 4 ? 17 : region == 3 ? 10 : 50, 3)), keep(new T.MeshBasicMaterial({ color: ['#e8b45a', '#5fd0e0', '#e8803a', '#8fdcff', '#ffe0b0', '#c89a4a'][region], transparent: true, opacity: 0.5, blending: T.AdditiveBlending, depthWrite: false }))); g.rotation.x = -PI / 2; g.position.set(0, -4.2, -d); group.add(g) }

  const soft = (to, col_, size, o, y, z = 0) => { const s = glow(col_, size, o); keep(s.material); s.position.set(0, y, z); to.add(s); return s }
  // castle gate
  const leaves_ = [], st = mat(pal.stone), hat = mat(roofs[0], region == 5 ? 0.2 : 0), top = (g, x, y, r) => { // each place has its own towers
    if (region == 2) for (let i = 0; i < 6; i++) add(g, 'box', st, [x + sin(i * 1.05) * r * 0.75, y + 0.5, cos(i * 1.05) * r * 0.75], [0.8, 1.4, 0.8])
    else if (region > 3) add(g, 'dome', hat, [x, y, 0], [r, r * 1.1, r]); else add(g, 'cone', hat, [x, y + (region == 1 ? 4.5 : 2), 0], [r * 1.15, region == 1 ? 9 : 4, r * 1.15])
  }
  for (const d of gates) {
    const g = new T.Group(); g.position.z = -d; group.add(g)
    for (const k of [-1, 1]) {
      add(g, 'box', st, [k * 12.5, 2.5, 0], [16, 10, 1.8]); add(g, 'pole', st, [k * 4.6, 5.5, 0], [1.7, 14, 1.7]); top(g, k * 4.6, 12.4, 1.7); add(g, 'pole', st, [k * 20, 5, 0], [2.1, 13, 2.1]); top(g, k * 20, 11.4, 2.1)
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
    lights(k, c) { if (!panes) return 0; const n = Math.ceil(k * lamps.length); lamps.forEach((o, i) => { o.visible = i < n; o.material.color.set(c) }); panes.count = Math.ceil(k * panes.instanceMatrix.count); panes.material.emissive.set(c); return n }, // k: how many still burn; the far ones go out first
    update(t) { wind.value = t; for (const f of moving) f(t); if (!fire) return; const w = 1 + 0.06 * sin(t * 3.1) + 0.04 * sin(t * 5.3 + 1); fire.f.visible = heat > 0.01; fire.f.scale.set(heat, max(0.01, heat * w), heat); fire.f.rotation.y = t * 0.4; fire.light.intensity = 22 * heat * w; fire.halo.material.opacity = 0.6 * heat * w },
    dispose() { for (const o of own) if (!shared.has(o)) o.dispose() },
  }
}

const SKY = [['#28535c', '#6f9a90', '#e3c98a'], ['#0f1c38', '#2a4a70', '#7f9fb4'], ['#4a1420', '#b8362a', '#f09a4a'], ['#2f5c88', '#7fa9c6', '#d3e3ec'], ['#353f5c', '#7f7f92', '#eec98c'], ['#15142f', '#3a3258', '#c08f4c']].map(a => a.map(c => new T.Color(c)))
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
  const dark = new T.Color('#7d6540'), lit = new T.Color('#f0b040'), bark = new T.MeshBasicMaterial({ color: dark.clone(), fog: false }), tips = []
  const limb = (pts, r) => { const g = new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 12, r, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const j = Math.floor(i / 7), c = g.parameters.path.getPointAt(j / 12), s = 1 - 0.8 * j / 12; p.setXYZ(i, c.x + (p.getX(i) - c.x) * s, c.y + (p.getY(i) - c.y) * s, c.z + (p.getZ(i) - c.z) * s) } tree.add(new T.Mesh(g, bark)) }
  limb([[0, -15, 0], [2, 20, 0], [-2, 55, 0], [1, 100, 0]], 8)
  for (let i = 0; i < 13; i++) { const a = i * 2.4, y = 38 + i * 4.2, r = 46 - i * 1.7, x = cos(a) * r, z = sin(a) * r * 0.6; limb([[0, y - 12, 0], [x * 0.35, y + 4, z * 0.35], [x * 0.75, y + 12, z * 0.75], [x, y + 24, z]], 2.8 - i * 0.1); tips.push([x, y + 24, z], [x * 0.6, y + 13, z * 0.6]) }
  for (let i = 0; i < 6; i++) { const a = i * 1.05; limb([[0, 8, 0], [cos(a) * 9, 0, sin(a) * 9], [cos(a) * 26, -14, sin(a) * 20]], 4) }
  const lp = new Float32Array(1500 * 3), lc = new Float32Array(1500 * 3), k = new T.Color()
  for (let i = 0; i < 1500; i++) { const t = pick(tips), g = () => (random() + random() + random() - 1.5) * 21; lp.set([t[0] + g(), t[1] + g() * 0.65, t[2] + g()], i * 3); k.set(pick(['#ffb63c', '#e8922a', '#ffd070', '#c97a22'])).toArray(lc, i * 3) }
  const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(lp, 3)); lg.setAttribute('color', new T.BufferAttribute(lc, 3))
  const aura = glow('#ffc65c', 230, 0.2); aura.position.y = 72
  const lm = new T.PointsMaterial({ map: aura.material.map, vertexColors: true, size: 8, transparent: true, opacity: 0.3, depthWrite: false, fog: false }); tree.add(new T.Points(lg, lm), aura)
  let night = 0, nightGoal = 0, bright = 0.2, brightGoal = 0.2, close = false, last = 0
  tree.position.set(70, -6, -260)
  return { group, fog, gone: 0, // gone: 0 to 1, how much of the tree has been sucked into the ground
    look(region, gold = 0, light = 1) { fog.near = [30, 10, 22, 34, 34, 34][region]; fog.far = [185, 135, 165, 260, 210, 185][region]; goal.forEach((c, i) => c.copy(SKY[region][i]).lerp(GOLDEN[i], gold).multiplyScalar(light)); nightGoal = (region == 1 ? 1 : region == 5 ? 0.6 : 0) * (1 - gold * 0.7) },
    tree(b, near) { // below 0: drunk dry, not a leaf still glows
      brightGoal = b; if (near != close) { close = near; tree.position.set(near ? 0 : 70, near ? -10 : -6, near ? -190 : -260); } },
    update(cam, t) {
      const e = 1 - Math.exp(-max(0, min(0.1, t - last)) * 1.6); last = t
      now.forEach((c, i) => c.lerp(goal[i], e)); fog.color.copy(now[2]); night += (nightGoal - night) * e; bright += (brightGoal - bright) * e
      stars.material.opacity = night * 0.8; stars.visible = night > 0.01; moon.visible = halo.visible = stars.visible && !this.eaten; moon.material.opacity = night * 0.9; halo.material.opacity = night * 0.4
      const up = 1 - this.gone, S = close ? 1.2 : 1; tree.visible = up > 0.001; tree.scale.set(S * up ** 0.6, S * max(0.001, up), S * up ** 0.6)
      bark.color.copy(dark).lerp(lit, max(0, bright)); lm.opacity = max(0.04, 0.35 + bright * 0.5); aura.material.opacity = max(0, 0.08 + bright * 0.3) * (1 + 0.05 * sin(t * 0.7)); group.position.set(cam.position.x, 0, cam.position.z)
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
