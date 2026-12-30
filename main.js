import * as T from 'three'
import { newGame, minion, ARMOR, AMBER, REGIONS, LAST, WIND, HIT, OPEN, INTRO, PHASE, BUMP, STOP, DOWN, nips } from './sim.js'
import { knight, armorPiece, weapon, form, grown, CHANGE, moonball, lavaHand, lavaEye, lavaPool, fireball, shadowWolf, moonEgg, poisonShroom, yarnSun, starPaw, cosmos, vine as root, rootArm, portcullis, bigClaw, bouncer, snowball, dogBone, leafBlade, kingShadow, tinyKing, umbra, puppet, geos, creature, puff, add, mat, glow } from './models.js'
import { buildLevel, makeSky, makeMap } from './world.js'
import { makeStorm } from './storm.js'
import { audio, music, sfx, sleep } from './sound.js'

const { sin, cos, min, max, PI, abs, exp, sqrt } = Math
const clamp = (v, a = 0, b = 1) => max(a, min(b, v)), ease = p => (p = clamp(p), p * p * (3 - 2 * p)), mix = (a, b, p) => a + (b - a) * p
const el = id => document.getElementById(id), show = (id, on, text) => { if (text !== undefined && on) el(id).textContent = text; el(id).classList.toggle('on', !!on) }
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.2 : 1 // less camera swirl if the device asks for it

let save = {}; try { save = JSON.parse(localStorage.getItem('little-ember')) || {} } catch {}
const q0 = new T.Object3D(), q1 = new T.Vector3() // scratch
const game = newGame(save), s = game.s
const store = () => { try { localStorage.setItem('little-ember', JSON.stringify({ prog: s.prog, gear: s.gear, gold: s.gold, armor: s.armor, weapon: s.weapon })) } catch {} }

// ---------- stage ----------
const gl = new T.WebGLRenderer({ canvas: el('c'), antialias: true, powerPreference: 'high-performance' })
gl.shadowMap.enabled = true; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.15
const scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, 0.1, 900)
const sky = makeSky(); scene.add(sky.group); scene.fog = sky.fog
const hemi = new T.HemisphereLight('#cfe4ee', '#4a4a38', 1.5), sun = new T.DirectionalLight('#ffd9a0', 2.6)
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 80 }); sun.shadow.bias = -0.002
scene.add(hemi, sun, sun.target)
const hero = knight(); scene.add(hero.root); hero.root.rotation.y = PI

// soft light around the knight: "press me", and brighter when the big blast is ready
const halo = glow('#ffc25a', 4.6, 0); halo.material.depthTest = false; halo.renderOrder = 10; scene.add(halo)

// leaves that burst out of things, and motes that drift in the air
const LEAVES = 160, leafMesh = new T.InstancedMesh(new T.PlaneGeometry(0.2, 0.12), new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: false }), LEAVES), leaves = Array.from({ length: LEAVES }, () => ({ l: 0, p: new T.Vector3(), v: new T.Vector3(), r: 0, z: 1 }))
leafMesh.frustumCulled = false; scene.add(leafMesh)
const LEAF = ['#ffd166', '#f2a93b', '#ffe6a3', '#e08a3c'].map(c => new T.Color(c)); let nextLeaf = 0
const DUST = ['#cdbb9a', '#b5a283', '#e3d6bb'].map(c => new T.Color(c))
function burst(p, n, v = 3, z = 1, colors = LEAF) { for (let i = 0; i < n; i++) { const k = nextLeaf++ % LEAVES, f = leaves[k], a = Math.random() * 2 * PI, q = v * (0.3 + Math.random()); f.p.copy(p); f.v.set(cos(a) * q, v * (0.3 + Math.random() * 0.9), sin(a) * q); f.l = 2.5 + Math.random() * 2; f.r = a; f.z = z; leafMesh.setColorAt(k, colors[k % colors.length]) } if (leafMesh.instanceColor) leafMesh.instanceColor.needsUpdate = true }
const BLOW = 0.32, FROST = ['#e8fbff', '#a9e6ff', '#ffffff'].map(c => new T.Color(c)), from = new T.Vector3(), at = new T.Vector3(), tip = new T.Vector3()
// the dragon's breath: puffs of frost that shoot out of its mouth, hit the ground and roll on, and spikes of ice where they landed
const PUFFS = 130, frostMesh = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshBasicMaterial({ transparent: true, opacity: 0.55, depthWrite: false }), PUFFS), puffs = Array.from({ length: PUFFS }, () => ({ l: 0, p: new T.Vector3(), v: new T.Vector3() }))
const SPIKES = 40, spikeMesh = new T.InstancedMesh(new T.ConeGeometry(0.24, 1, 5).translate(0, 0.45, 0), new T.MeshStandardMaterial({ color: '#b8ecff', emissive: '#4fb4e8', emissiveIntensity: 0.5, flatShading: true }), SPIKES), spikes = Array.from({ length: SPIKES }, () => ({ l: 0, p: new T.Vector3(), a: 0, z: 1 }))
for (const o of [frostMesh, spikeMesh]) { o.frustumCulled = false; o.instanceMatrix.array.fill(0); scene.add(o) } puffs.forEach((f, i) => frostMesh.setColorAt(i, new T.Color(i % 3 ? '#ffffff' : '#3fa9f5'))); let nextPuff = 0, nextSpike = 0, blow = 0, blowing = 0
function breathe(dt, x, z) { // towards a spot on the ground
  if (blowing <= 0) sfx.breath(); blowing = 0.3; boss.jaw.rotation.x = 0.7; boss.root.updateMatrixWorld(true); boss.jaw.localToWorld(from.set(0, 0.05, 0.85))
  for (blow += dt * 95; blow > 1; blow--) { const f = puffs[nextPuff++ % PUFFS], r = () => (Math.random() - 0.5) * 1.7; f.l = 1; f.hit = 0; f.p.copy(from); f.v.set(x + r() - from.x, -from.y, z + r() - from.z).divideScalar(BLOW) }
}
function frost(dt) {
  blowing -= dt; q0.rotation.set(0, 0, 0)
  puffs.forEach((f, i) => {
    if ((f.l -= dt * (f.hit ? 1.3 : 0.6)) > 0) {
      f.p.addScaledVector(f.v, dt); if (f.hit) f.v.multiplyScalar(exp(-3 * dt))
      else if (f.p.y < 0.25) { // reached the ground
        f.hit = 1; f.p.y = 0.25; f.v.multiplyScalar(0.22); f.v.y = 0.5; const last = spikes[(nextSpike + SPIKES - 1) % SPIKES], me = hero.root.position
        if ((last.l <= 0 || last.p.distanceTo(f.p) > 0.55) && f.p.distanceTo(me) > 1.4) { const k = spikes[nextSpike++ % SPIKES]; k.l = 1.6; k.p.copy(f.p).setY(0); k.a = Math.random() * 6; k.z = 0.7 + Math.random() * 0.8 }
      }
    }
    q0.position.copy(f.p); q0.scale.setScalar(f.l > 0 ? (f.hit ? 0.75 * min(1, f.l * 2.2) : 0.2 + (1 - f.l) * 1.8) : 0); q0.updateMatrix(); frostMesh.setMatrixAt(i, q0.matrix)
  })
  spikes.forEach((k, i) => { k.l -= dt; q0.position.copy(k.p); q0.rotation.set(sin(k.a) * 0.35, k.a, cos(k.a) * 0.35); q0.scale.setScalar(k.l > 0 ? k.z * min(1, (1.6 - k.l) * 9, k.l * 2.5) : 0); q0.updateMatrix(); spikeMesh.setMatrixAt(i, q0.matrix) })
  frostMesh.visible = puffs.some(f => f.l > 0); spikeMesh.visible = spikes.some(k => k.l > 0)
  frostMesh.instanceMatrix.needsUpdate = spikeMesh.instanceMatrix.needsUpdate = true
}
// lava: blobs that fly, splat, creep along the ground and cool; fireballs; and a hand that reaches out of the ground
const BLOBS = 220, lavaMesh = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshBasicMaterial({ toneMapped: false }), BLOBS), blobs = Array.from({ length: BLOBS }, () => ({ l: 0, life: 1, r: 1, fly: 0, p: new T.Vector3(), v: new T.Vector3() })), HOT = ['#ffd84a', '#ff7a1a', '#d8330c', '#3a1712'].map(c => new T.Color(c)), tint = new T.Color()
lavaMesh.frustumCulled = false; lavaMesh.instanceMatrix.array.fill(0); lavaMesh.setColorAt(0, HOT[0]); scene.add(lavaMesh); let nextBlob = 0, flows = []
const fist = lavaHand(), balls = Array.from({ length: 8 }, () => { const o = fireball(); o.a = new T.Vector3(); o.b = new T.Vector3(); o.t = o.dur = 0; return o }); fist.t = 9; for (const o of [fist, ...balls]) { o.visible = false; scene.add(o) }
function blob(x, y, z, r, life, v) { const f = blobs[nextBlob++ % BLOBS]; f.p.set(x, y, z); f.r = r; f.l = f.life = life; f.fly = v ? 1 : 0; if (v) f.v.set(...v) }
function splash(x, z, n = 5, v = 3) { for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + x; blob(x, 0.3, z, 0.1 + i % 3 * 0.05, 1.1, [sin(a) * v * 0.6, v * (0.8 + i % 3 * 0.3), cos(a) * v * 0.6]) } blob(x, 0.03, z, 0.6 + n * 0.03, 2) }
function molten(b) { // the heart of the mountain: each old move has caught fire
  const t = b.t, was = b.was || 0, z = -s.d - (b.lands ? 0.2 : 2.1), now = T => was < T && t >= T; b.was = t
  if (b.atk == 'sweep') { // its fist goes into the ground here, and comes up over there
    if (now(0.45)) { sfx.lava(); boss.lowR.localToWorld(tip.set(0, -1.2, 0.1)); splash(tip.x, tip.z, 8, 4); fist.t = t; fist.side = s.turns % 2 ? 1 : -1; fist.position.set(fist.side * 2.7, 0, z); for (let i = 0; i < 7; i++) blob(fist.position.x + sin(i * 0.9) * 0.6, 0.03, z + cos(i * 0.9) * 0.6, 0.65, 2.3) }
    if (now(0.6)) splash(fist.position.x, z, 10, 5)
    if (now(WIND)) { sfx.thud(); splash(0, z, 9, 3.5) }
  }
  if (b.atk == 'orb') balls.forEach((o, i) => { // both volcanoes go off. The first ball is for the knight, the others fall all around
    if (!now(0.4 + i * 0.05)) return
    if (!i) sfx.lava(); const k = i % 2 ? 1 : -1, a = i * 2.4; boss[k > 0 ? 'armL' : 'armR'].localToWorld(o.a.set(k * 0.05, 1.4, 0)); o.t = 0; o.dur = (i ? WIND - 0.12 + i * 0.07 : WIND) - t; i ? o.b.set(sin(a) * (1.9 + i * 0.25), 0.1, -s.d - 1.2 + cos(a) * (1.7 + i * 0.2)) : o.b.set(0, 0.3, z)
    for (let j = 0; j < 3; j++) blob(o.a.x, o.a.y, o.a.z, 0.16, 1.2, [k * (j - 0.5) * 1.6, 5 + j, 1])
  })
  if (b.atk == 'slam' && now(WIND)) { sfx.lava(); splash(0, z, 10, 5); flows = Array.from({ length: 7 }, (_, i) => ({ x: 0, z, a: i / 7 * 2 * PI + 0.45, l: 1, d: 0 })) } // the ground cracks, and lava runs out every way
}
// The giant's last change. It melts into a pool, and its eye goes last. The pool turns to dark crust. Light comes down from the sky and cracks it open,
// a golden tree grows out, and then the ground lifts: the tree is on somebody's back.
const fxMat = c => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })
const pool = lavaPool(), eye = lavaEye(), beam = new T.Group(), eyeAt = new T.Vector3(), CRUST = new T.Color('#5e4a44'), OCHRE = new T.Color('#c98a24'), turning = () => (s.mode == 'phase' && boss && CHANGE[boss.kind]?.[s.phase - 1]) || null, melting = () => !!turning()?.melt, reveal = () => turning()?.reveal || 5.2
for (const [r, o] of [[1, 0.035], [0.82, 0.04], [0.64, 0.045], [0.46, 0.055], [0.3, 0.07], [0.16, 0.1]]) { const m = new T.Mesh(new T.CylinderGeometry(r * 0.75, r, 40, 28, 1, true).translate(0, 20, 0), fxMat('#ffe6a0')); m.material.fog = false; m.o = o; beam.add(m) } const shaft = glow('#ffe08a', 1, 0); scene.add(pool, eye, beam, shaft)
function remelt(dt) { // the ground and the sky; meltBody does the giant itself
  const on = melting(), t = s.t, now = T => t >= T && t - dt < T, dim = on ? ease((t - 1.7) / 0.8) * (1 - ease((t - 3) / 0.7)) : 0; hemi.intensity = 1.5 * (1 - 0.6 * dim); sun.intensity = 2.6 * (1 - 0.75 * dim)
  pool.visible = eye.visible = beam.visible = shaft.visible = on; if (!on) return
  const z = -boss.d, size = boss.big * bossScale, cold = ease((t - 1.9) / 0.8), gilt = ease((t - 3.5) / 1.2), lit = ease((t - 2.9) / 0.3) * (1 - ease((t - 6.3) / 0.9)), wide = size * 2.5 * ease((t - 0.35) / 1.6) * (1 - ease((t - 5.6) / 1.2))
  pool.position.set(0, 0.05, z); pool.scale.set(max(0.001, wide), size * (0.35 + 1.2 * cold), max(0.001, wide)); pool.skin.color.copy(HOT[1]).lerp(CRUST, cold).lerp(OCHRE, gilt * 0.75); pool.skin.emissive.copy(pool.skin.color); pool.skin.emissiveIntensity = mix(0.95 + sin(t * 6) * 0.08, 0.04, cold) + gilt * 0.35
  pool.cracks.scale.setScalar(max(0.001, ease((t - 3.2) / 0.8) * 0.97)); pool.cracks.visible = t > 3.2
  if (t > 0.3 && t < 1.8 && Math.random() < dt * 30) { const a = Math.random() * 6.3, r = size * (0.4 + Math.random() * 0.8); blob(sin(a) * r, size * (1.5 + Math.random()) * (1 - t / 2), z + cos(a) * r, 0.16 + Math.random() * 0.14, 1.2, [sin(a), 0.5, cos(a)]) } // it drips
  const p = ease((t - 0.75) / 0.8), shut = t > 1.75 && t < 1.87 ? 0.1 : 1 - ease((t - 2.2) / 0.2); eye.visible = t > 0.75 && t < 2.45 // left floating on the lava: looks about, blinks, and shuts
  if (t < 0.75 || eyeAt.z == 0) boss.belly.getWorldPosition(eyeAt); eye.position.set(mix(eyeAt.x, 0, p), mix(eyeAt.y, 0.32 * size, p) - ease((t - 2.2) / 0.25) * 0.4 * size + sin(t * 5) * 0.05, mix(eyeAt.z, z + 0.9 * size, p)); eye.rotation.set(-0.5 * p, sin(t * 4.5) * 0.45 * p, sin(t * 3) * 0.12 * p); eye.scale.set(size, max(0.001, size * shut), size)
  const w = size * 1.25 * mix(0.25, 1, ease((t - 3) / 1)) * (1 + sin(t * 9) * 0.02); beam.position.set(0, mix(38, 0, ease((t - 2.9) / 0.3)), z); beam.scale.set(w, 1, w); beam.rotation.y = t * 0.3; for (const m of beam.children) m.material.opacity = m.o * lit; shaft.position.set(0, 0.6 * size, z + 0.5); shaft.scale.setScalar(size * 5); shaft.material.opacity = 0.4 * lit
  if (now(0.15) || now(0.9)) sfx.lava(); if (now(2.25)) sfx.splat(); if (now(2.95)) { sfx.open(); sky.look(s.region, 1) } if (now(3.2)) burst(v3.set(0, 0.4, z), 30, 4, 1.6)
  if (t > 1.9 && t < 4.95) { chunkMat.color.set('#85716a'); chunks.forEach((c, i) => { const a = i * 2.4, r = Math.sqrt((i + 0.4) / 26) * wide * 0.86, k = size * (0.3 + i % 4 * 0.06) * ease((t - 1.95 - i * 0.02) / 0.4); c.l = 0; c.visible = k > 0.001; c.position.set(sin(a) * r, 0.1, z + cos(a) * r); c.rotation.set(0.12 * sin(i * 3), a, 0.12 * cos(i * 5)); c.scale.set(k * 1.25, k * 0.3, k) }) } // plates of crust
  if (now(4.95)) { smash(v3.set(0, 0, z)); sfx.thud(); chunkMat.color.set('#85716a'); chunks.forEach((c, i) => { const a = i * 2.4; c.r *= size * 0.8; c.position.x = sin(a) * size * 1.2; c.position.z = z + cos(a) * size * 1.2 }) } // the crust breaks
  if (t > 3.9 && t < 6.4 && Math.random() < dt * 14) burst(v3.set((Math.random() - 0.5) * size * 3, t < 4.8 ? size : size * 3, z), 2, 1.5, 1.6)
}
function meltBody(size) { // t < 2.4: slumps, turns to lava from the top down, runs into the ground. Later: rises, tree first
  const t = s.t, r = boss.root, soft = ease((t - 0.35) / 1.5), up = ease((t - 4.9) / 1.2), tree = boss.tree
  if (t < 2.4) {
    r.scale.set(size * (1 + 0.45 * soft), size * (1 - 0.68 * soft), size * (1 + 0.45 * soft)); r.position.y -= ease((t - 0.8) / 1.1) * 1.9 * size
    boss.flames.forEach(f => f.scale.setScalar(max(0.001, 1 - ease(t / 0.9)))); boss.belly.visible = t < 0.75
    for (const m of boss.skins) { const { u } = m.userData; u.uB.value.set(HOT[1].r, HOT[1].g * 0.8, HOT[1].b, 0.75); u.uAt.value.set(r.position.x, 4.2 * size, -boss.d); u.uR.value = ease((t - 0.15) / 1.3) * 6.5 * size; u.uRim.value.copy(HOT[0]) }
  } else {
    r.visible = t > 3.7; boss.belly.visible = true; r.position.y = -3.4 * size * (1 - up) + (t > 4.8 && t < 6 ? sin(t * 45) * 0.04 * size : 0); r.position.x += t > 4.75 && t < 5.9 ? sin(t * 38) * 0.05 * size : 0
    const bud = ease((t - 3.75) / 0.3) * 0.22, big = ease((t - 4.25) / 0.55); tree.scale.setScalar(max(0.001, mix(bud, 1, big) + 0.12 * sin(PI * big))); tree.rotation.z = sin(t * 14) * 0.14 * bud * 4 * (1 - big); boss.orbit.scale.setScalar(max(0.001, ease((t - 6.3 + 0.3) / 0.7)))
  }
}
// The wolf swallows the moon, and all the light with it. Only a small glow stays around the knight, and two eyes run a circle around it. Then the moon shines out of its chest.
const night = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { at: { value: new T.Vector3() }, k: { value: 0 }, r: { value: 1 }, c: { value: new T.Color() } }, // at: the middle of the glow on screen, and the screen's shape
  vertexShader: 'varying vec2 q; void main(){ q = position.xy; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 q; uniform vec3 at; uniform float k, r; uniform vec3 c; void main(){ vec2 d = (q - at.xy) * vec2(at.z, 1.); gl_FragColor = vec4(c, k * mix(.35, .975, smoothstep(.15, 1., length(d) / r))); }' }))
night.frustumCulled = false; night.renderOrder = 5; const stare = new T.Group(), lamp = glow('#bfe0ff', 1, 0); lamp.renderOrder = 6; lamp.material.depthTest = false; stare.matrixAutoUpdate = false; scene.add(night, stare, lamp)
for (const k of [-1, 1]) { const g = new T.Group(); g.position.set(k * 0.27, 0.15, 0.42); stare.add(g); for (const [c, z, x, y, o] of [['#d6ecff', 0, 0.19, 0.17, 6], ['#0a1022', 0.09, 0.06, 0.11, 7]]) { const e = new T.Mesh(new T.SphereGeometry(1, 14, 10), new T.MeshBasicMaterial({ color: c, transparent: true, depthTest: false, toneMapped: false, fog: false })); e.position.z = z; e.scale.set(x, y, 0.08); e.renderOrder = o; g.add(e) } const l = glow('#7fb4ff', 1.5, 0.55); l.renderOrder = 6; l.material.depthTest = false; g.add(l) }
function hunt(dt) { // the wolf's body: howls, gulps, runs its lap
  const t = s.t, r = boss.root, now = T => t >= T && t - dt < T, open = ease((t - 0.95) / 0.35) * (1 - ease((t - 2.85) / 0.08)), p = clamp((t - 3.25) / 1.75), lap = mix(p, ease(p), 0.6), on = ease(min(lap, 1 - lap) / 0.08), a = lap * 2 * PI, R = boss.d - s.d
  boss.jaw.rotation.x = mix(boss.jaw.rotation.x, 0.75, open); boss.neck[0].rotation.x -= 0.5 * open; boss.head.rotation.x = boss.headX + 0.5 * ease(t / 0.5) * (1 - ease((t - 0.8) / 0.4)) - 0.55 * open
  if (now(0.95)) sfx.howl(); if (now(2.85)) sfx.gulp(); if (on > 0.3 && (t * 6 | 0) != ((t - dt) * 6 | 0)) sfx.paw()
  if (on) { r.position.set(sin(a) * R, abs(sin(t * 14)) * 0.35 * on, -s.d - cos(a) * R); r.rotation.y = on * (PI / 2 - a + (lap > 0.5 ? 2 * PI : 0)); r.rotation.z = on * 0.16; hero.head.rotation.y = on * (lap < 0.5 ? max(-a, -1.2) : min(2 * PI - a, 1.2)) } else r.rotation.z = 0
}
function dark() { // after the camera has moved
  const on = !!turning()?.hunt, t = s.t, k = on ? ease((t - 2.92) / 0.1) * (1 - ease((t - 5.55) / 0.5)) : 0; sky.eaten = boss?.kind == 'lion' || boss?.kind == 'wolf' && !boss.friend && (s.phase > 1 || (s.phase == 1 && (!on || t > 1.2)))
  night.visible = stare.visible = k > 0.001; lamp.visible = on && t > 5; if (!on) return
  night.material.uniforms.k.value = k; night.material.uniforms.c.value.setRGB(0.004, 0.006, 0.02); hero.root.getWorldPosition(v3); v3.y += 0.9; night.material.uniforms.r.value = min(0.6, 7 / v3.distanceTo(cam.position)); v3.project(cam); night.material.uniforms.at.value.set(v3.x, v3.y, cam.aspect)
  boss.root.updateMatrixWorld(true); stare.matrix.copy(boss.head.matrixWorld); stare.matrixWorldNeedsUpdate = true; tip.set(0, 0, 1).transformDirection(boss.head.matrixWorld); boss.head.getWorldPosition(q1); const seen = ease((tip.dot(at.copy(cam.position).sub(q1).normalize()) + 0.25) / 0.25), blink = [3.08, 3.9, 4.75, 5.15].some(T => t > T && t < T + 0.11) ? 0.08 : 1
  for (const g of stare.children) { g.scale.set(1, blink, 1); g.visible = seen > 0.01; g.children.forEach(o => { o.material.opacity = seen * (o.isSprite ? 0.55 * blink : 1) * ease((5.95 - t) / 0.35) }) }
  boss.body.localToWorld(lamp.position.set(0, 1.95, 1.5)); lamp.scale.setScalar(boss.root.scale.x * mix(0.5, 5, ease((t - 5.1) / 0.8))); lamp.material.opacity = 0.9 * ease((t - 5.05) / 0.3) * (1 - ease((t - 6) / 0.8))
}
// The wolf again, for its last change: the moon in it swells until it bursts into a pack of little shadows. They race around the moon, jump in one by one, and it hatches.
// In round three it calls three of them back to help.
const cub = shadowWolf(), pack = Array.from({ length: 8 }, (_, i) => { const w = i ? cub.clone() : cub; w.visible = false; scene.add(w); return w }), egg = moonEgg(), SILVER = ['#ffffff', '#cfe2ff', '#8fbcff'].map(c => new T.Color(c)); egg.visible = false; scene.add(egg); let huntT = 9, huntAt = 0, huntWay = 1
const JUMP = [3.85, 3.98, 4.11, 4.92, 4.24, 4.37, 4.5, 4.63] // the fourth one stumbles, and comes last
function lope(w, x, y, z, yaw, size, pace) { w.visible = size > 0.01; w.position.set(x, y, z); w.rotation.set(0, yaw, 0); w.scale.setScalar(max(0.001, size)); for (let i = 0; i < 4; i++) w.children[i].rotation.x = sin(pace + (i < 2 ? 0 : PI * 0.8) + (i % 2) * 0.7) * 0.85 }
function burstBody(size) { // the big wolf itself
  const t = s.t, r = boss.root, k = ease(t / 1.3); r.visible = t < 1.5 || t > 5.5
  if (t < 1.5) { r.scale.multiplyScalar(1 + k * 0.1 + sin(t * t * 17) * 0.05 * k); r.position.x += sin(t * 31) * 0.07 * k; boss.head.rotation.x = boss.headX + 0.4 * k - 0.7 * ease((t - 1) / 0.4) }
  if (t > 5.5) { const q = ease((t - 5.5) / 0.5); r.scale.multiplyScalar(mix(0.35, 1, q) + 0.1 * sin(PI * q)); r.position.y += (1 - q) * 1.4 * size }
  const b = ease((t - 5.6) / 0.6); boss.full.position.set(0, mix(2.2, 4.1, b), mix(0.2, -0.75, b)) // the moon settles on its back
}
function shadows(dt) {
  const on = !!turning()?.pack, t = s.t, now = T => t >= T && t - dt < T; egg.visible = false
  if (on) {
    const z = -boss.d, size = boss.big * bossScale, cy = 2.3 * size, u = max(0, t - 1.5), S = 1.75; let inside = 0
    if (now(1.5)) { sfx.pop(); burst(v3.set(0, cy, z), 60, 7, 2, SILVER) } if (now(2.55)) sfx.yip(5)
    pack.forEach((w, i) => {
      const slow = i == 3, trip = slow ? clamp((t - 2.5) / 0.6) : 0, lag = slow ? 0.6 * ease((t - 2.5) / 0.45) * (1 - ease((t - 3.2) / 0.6)) : 0, a = i / 8 * 2 * PI + 1.2 * u + 0.75 * u * u - lag, out = ease(u / 0.6), R = 5.2 * out, q = clamp((t - JUMP[i]) / 0.34), j = ease(q); if (q == 1) inside++
      if (now(JUMP[i])) sfx.yip(i); if (now(JUMP[i] + 0.34)) { sfx.leap(slow ? 7 : i > 3 ? i - 1 : i); burst(v3.set(0, cy, z), slow ? 24 : 8, 4, 1.4, SILVER) }
      if (!u || q == 1) { w.visible = false; return }
      lope(w, sin(a) * R * (1 - j), (1 - out) * cy + sin(PI * clamp(u / 0.6)) * 1.5 + abs(sin(t * 12 + i)) * 0.3 * out * (1 - j) + mix(0, cy - 0.8, j) + sin(PI * q) * 1.2, z + cos(a) * R * (1 - j), a + PI / 2 + j * PI / 2, S * min(1, u * 5) * (1 - ease((q - 0.6) / 0.4) * 0.9), t * (slow && t > 3.1 ? 34 : 19) + i)
      if (trip > 0 && trip < 1) { w.rotation.order = 'YXZ'; w.rotation.x = 2 * PI * ease(trip); w.position.y += sin(PI * trip) * 1.7 } // head over heels
    })
    const since = t - (JUMP.map(T => T + 0.34).filter(T => T <= t).sort().pop() ?? 0), plump = sin(PI * clamp(since / 0.25)) * 0.12, full = size * (0.4 + 0.08 * inside + plump) * ease(u / 0.25), hatch = clamp((t - 5.55) / 0.8), shiver = ease((t - 5.27) / 0.1) * (1 - ease(hatch * 4))
    egg.visible = u > 0 && hatch < 1; egg.position.set(sin(t * 60) * 0.12 * shiver, cy + sin(t * 2) * 0.15, z); egg.rotation.z = sin(t * 47) * 0.05 * shiver; egg.scale.setScalar(max(0.001, full)); egg.crack.visible = t > 5.27 && !hatch; egg.crack.scale.set(1, max(0.001, ease((t - 5.27) / 0.2)), 1)
    for (const h of egg.half) { h.position.set(h.k * hatch * 1.7, sin(PI * hatch * 0.8) * 0.5 - hatch * hatch * 1.5, hatch * 0.6); h.rotation.set(0, 0, -h.k * hatch * 1.5); h.scale.setScalar(max(0.001, 1 - ease((hatch - 0.45) / 0.55))) }
    if (now(5.27)) sfx.splat(); if (now(5.55)) { sfx.pop(); burst(v3.set(0, cy, z), 70, 6, 2, SILVER); sky.look(1, 0, 1.3) } if (now(6.2)) sfx.howl()
    lamp.visible = true; const flash = 1 - ease((t - 5.55) / 0.9); if (t < 1.5) boss.body.localToWorld(lamp.position.set(0, 1.95, 1.5)); else lamp.position.set(0, cy, z)
    lamp.scale.setScalar(t < 1.5 ? size * (1 + 3 * ease(t / 1.5) * (1 + 0.25 * sin(t * t * 17))) : t < 5.55 ? full * 4.5 + size * 5 * (1 - ease(u / 0.4)) : size * 9); lamp.material.opacity = t < 1.5 ? 0.9 * ease(t / 0.8) : t < 5.55 ? 0.35 + 0.6 * (1 - ease(u / 0.4)) : flash
    return
  }
  const b = s.beat, hot = boss?.kind == 'wolf' && boss.hot && b; if (hot) { if (b.t < huntT || huntT > WIND + 1) { huntWay = -huntWay; sfx.howl() } if (huntT < WIND && b.t >= WIND) { burst(v3.set(0, 0.8, huntAt), 26, 4, 1.4, SILVER); sfx.leap(5) } huntT = b.t; huntAt = -s.d - (b.lands ? 0.2 : 2.2) } else huntT += dt
  pack.forEach((w, i) => { // out from under the big wolf, once around the knight, and all together on the beat
    const t = huntT, gone = ease((t - WIND) / 0.3); if (i > 2 || !boss || t < 0.12 || gone == 1) { w.visible = false; return }
    const a = huntWay * (i * 2.094 + 0.5 + t * 5.4), go = ease((t - 0.12) / 0.36), q = clamp((t - WIND + 0.3) / 0.3), j = ease(q), X = mix(boss.root.position.x + (i - 1) * 1.6, sin(a) * 3.2, go), Z = mix(-boss.d + 1.5, -s.d - cos(a) * 3.2, go)
    lope(w, mix(X, (i - 1) * 0.35, j), abs(sin(t * 13 + i)) * 0.2 * (1 - j) + sin(PI * q) * 1.7 + gone * 0.8, mix(Z, huntAt, j), go < 0.6 ? 0 : mix(Math.atan2(cos(a) * huntWay, sin(a) * huntWay), Math.atan2(-X, huntAt - Z), q > 0 ? 1 : 0), 1.35 * ease((t - 0.12) / 0.15) * (1 - gone), t * 22 + i)
  })
}
// Poison: green gas that puffs and hangs in the air, and mushrooms that shoot up out of the ground.
const GAS = 190, gasMesh = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshBasicMaterial({ transparent: true, opacity: 0.5, depthWrite: false }), GAS), gas = Array.from({ length: GAS }, () => ({ l: 0, life: 1, r: 1, p: new T.Vector3(), v: new T.Vector3() })), ACID = ['#8fd63a', '#5fa82c', '#c8f56e'].map(c => new T.Color(c)), SICK = new T.Color('#6fc832')
gasMesh.frustumCulled = false; gasMesh.instanceMatrix.array.fill(0); gas.forEach((_, i) => gasMesh.setColorAt(i, ACID[i % 3])); scene.add(gasMesh); const rowFrom = new T.Vector3(); let nextGas = 0, rowT = 9, ill = false, iller = false
const row = Array.from({ length: 6 }, () => { const o = poisonShroom(); o.visible = false; o.a = new T.Vector3(); o.b = new T.Vector3(); o.dur = o.lob = 0; scene.add(o); return o }), POP = i => 0.6 + i * 0.1, STOMP = 0.55, SNEEZE = WIND - 0.24, boing = q => q <= 0 ? 0 : q >= 1 ? 1 : ease(q) + 0.4 * sin(PI * q)
function puffGas(p, n, v, r, life, push) { for (let i = 0; i < n; i++) { const f = gas[nextGas++ % GAS], u = () => (Math.random() - 0.5) * 2 * v; f.p.copy(p); f.v.set(u(), u() * 0.6 + v * 0.3, u()); if (push) f.v.add(push); f.r = r * (0.6 + Math.random() * 0.8); f.l = f.life = life * (0.7 + Math.random() * 0.6) } }
const nose = o => boss.head.localToWorld(o.set(0, -0.12, 1.15))
function sneezeBody(size) { // the stag: eats the strange mushroom, feels awful, holds it in, holds it in...
  const t = s.t, r = boss.root, h = boss.head, n = boss.neck, low = ease((t - 0.45) / 0.45) * (1 - ease((t - 1.75) / 0.35)), sick = ease((t - 2) / 0.3) * (t < 4.2), ah = 0.55 * ease((t - 3) / 0.3) * (1 - ease((t - 3.35) / 0.2)) + ease((t - 3.6) / 0.5) * (t < 4.2), choo = ease((t - 4.2) / 0.06) * (1 - ease((t - 4.7) / 0.5)), full = ease((t - 2.1) / 0.5) * (t < 4.2)
  n[0].rotation.x += low * 1.05 - ah * 0.5 + choo * 0.8; n[1].rotation.x += low * 0.35 - ah * 0.3 + choo * 0.2
  h.rotation.x = boss.headX + low * (0.3 + (t < 1.45) * sin(t * 24) * 0.09) + sick * sin(t * 4.6) * 0.1 - ah * 0.75 + choo * 0.3; h.rotation.z = sick * (1 - ah) * sin(t * 5.5) * 0.3
  boss.jaw.rotation.x = 0.06 + (low * (t > 1.2 && t < 1.62) + choo) * 0.6 + ah * 0.35
  boss.ears.forEach((g, i) => { g.rotation.z = (i ? 1 : -1) * (-0.5 * sick + 0.8 * ah + choo * 0.5) })
  boss.cheeks.visible = full > 0; boss.cheeks.scale.setScalar(max(0.001, full * (0.75 + 0.08 * sin(t * 13) + ah * 0.55))); boss.swirls.forEach((g, i) => { g.visible = t > 2.2 && t < 5; g.rotation.z = (i ? 1 : -1) * t * 7 })
  const fat = full * (0.05 + 0.03 * sin(t * 9)) + ah * 0.13 - choo * 0.08; r.scale.x *= 1 + fat; r.scale.z *= 1 + fat * 0.6; r.scale.y *= 1 + fat * 0.6
  r.position.x += sin(t * 38) * 0.05 * ah; r.position.z -= size * 1.3 * ease((t - 4.2) / 0.22) * (1 - ease((t - 5) / 0.7)); r.position.y += sin(PI * clamp((t - 4.2) / 0.34)) * 0.7
  if (t < 4.6) { h.getWorldPosition(q1); for (const m of boss.skins) { const { u } = m.userData; u.uB.value.set(SICK.r, SICK.g, SICK.b, 0.18); u.uAt.value.copy(q1); u.uR.value = ease((t - 1.95) / 1.1) * 2.5 * size - 0.3; u.uRim.value.copy(ACID[2]) } } // green in the face
  grown(boss, 0, t > 4.2 ? 1 : 0); boss.pops.forEach((g, i) => { const k = boing((t - (i > 10 ? 6.05 : 4.95 + i * 0.09)) / 0.3); g.visible = k > 0; g.scale.setScalar(max(0.001, k)) }); boss.antlers.forEach(a => { a.visible = t < 6.08; a.scale.setScalar(1) })
}
const RIDER = 0.86, aim = new T.Quaternion(), vine = (o, a, b) => { o.visible = true; o.position.copy(a).add(b).multiplyScalar(0.5); q1.subVectors(b, a); o.scale.set(0.05, max(0.001, q1.length() * 1.04), 0.05); o.quaternion.setFromUnitVectors(o.up, q1.normalize()) }, hand = new T.Vector3(), knot = new T.Vector3(), slack = new T.Vector3()
function ride(dt, spec, beat, size) { // the Mushroom King in the saddle, and how he got there
  const t = s.t, k = boss.rider, h = boss.head, wind = beat?.st == 'wind' ? beat.t : -1, act = beat?.atk, now = T => spec && t >= T && t - dt < T, on = !spec || t > 2.7, rear = spec && t > 5.75 && t < 6.95 ? clamp((t - 5.75) / 0.6) * 0.68 : 0
  actCreature(k, dt, RIDER, spec ? (rear ? { st: 'wind', atk: 'slam', t: rear } : null) : beat, 0)
  const joust = act == 'charge' && wind >= 0 ? ease(wind / 0.6) * (1 - ease((wind - WIND - 0.25) / 0.3)) : 0, run = act == 'charge' && wind > WIND - 0.45 && wind < WIND + 0.2 ? 1 : 0, lift = act == 'orb' && wind >= 0 ? ease((wind - 0.1) / 0.3) * (1 - ease((wind - WIND + 0.1) / 0.3)) : 0
  boss.seat.position.y = 4 + abs(cos(clock * 14)) * 0.22 * run + abs(cos(clock * 9)) * 0.08 * (boss.steps || 0); boss.seat.rotation.x = joust * 0.12 - rear * 0.2; boss.seat.rotation.z = sin(clock * 1.7) * 0.05 - (boss.steps || 0) * sin(clock * 9) * 0.06
  k.waist.rotation.x = mix(k.waist.rotation.x, 0.12, joust); k.root.rotation.x *= 1 - joust; k.head.rotation.x = mix(k.head.rotation.x, -0.3, joust); k.armR.rotation.x = mix(k.armR.rotation.x, -0.5, joust); k.lowR.rotation.x = mix(k.lowR.rotation.x, -0.9, joust); if (lift) { k.armL.rotation.x = -2.6 * lift; k.lowL.rotation.x = -0.3 }
  k.pole.rotation.set(0, 0, 0); k.pole.rotation.x = 0.2 + sin(clock * 1.6) * 0.06 - k.root.rotation.x - k.waist.rotation.x - k.armR.rotation.x - k.lowR.rotation.x // the lance, upright
  k.root.position.set(0, 0, 0); k.root.visible = on; k.pole.scale.setScalar(1); k.grips.scale.y = 1; boss.throne.scale.setScalar(1); let taut = 1, bow = 1
  if (spec) {
    const swell = ease((t - 0.9) / 1.5), pull = ease((t - 2.2) / 0.45), fly = clamp((t - 2.7) / 0.75), q = ease(fly), ho = ease((t - 3.75) / 0.15) * (1 - ease((t - 4.6) / 0.2)), dizzy = 1 - ease((t - 4.6) / 0.3), size2 = 1 + swell * 0.9
    h.rotation.z = sin(t * 3.2) * 0.16 * dizzy; h.rotation.x = boss.headX + 0.3 * ease(t / 0.6) * dizzy
    boss.bud.visible = t < 2.7; boss.bud.rotation.z = sin(t * 27) * 0.13 * ease((t - 0.7) / 0.3) * (sin(t * 5) > -0.2 || t > 2); boss.bud.scale.set(size2 * (1 - pull * 0.25), size2 * (1 + pull * 0.3), size2 * (1 - pull * 0.25))
    const shut = t < 1.55 ? 0.02 : (t > 1.85 && t < 1.95) || (t > 2.05 && t < 2.13) ? 0.1 : 1; boss.wake.visible = t > 1.4; boss.wake.scale.y = mix(0.05, 1, ease((t - 1.5) / 0.15)) * shut + 0.001; boss.wake.rotation.y = sin((t - 1.6) * 5) * 0.4
    boss.seat.visible = on; k.root.position.set(0, mix(1.2, 0, q) + sin(PI * fly) * 1.5, mix(1.6, 0, q)); k.root.scale.setScalar(RIDER * mix(0.35, 1, q)); k.root.rotation.y = 2 * PI * q
    const land = sin(PI * clamp((t - 3.45) / 0.4)); boss.root.position.y -= land * 0.5 * size; boss.root.scale.y *= 1 - land * 0.08; boss.legs.forEach((l, i) => { l.rotation.x -= land * (i < 2 ? 0.6 : -0.6); l.low.rotation.x += land * 0.9 })
    k.waist.rotation.x += ho * (sin(t * 37) * 0.1 - 0.05); k.head.rotation.x = 0.1 * ho; k.grips.scale.y = max(0.001, ease((t - 4.3) / 0.45)); taut = ease((t - 4.55) / 0.3); bow = ease((t - 3.4) / 0.35); boss.throne.scale.setScalar(max(0.001, boing((t - 3) / 0.3))); k.pole.scale.setScalar(max(0.001, boing((t - 5.25) / 0.35)))
    boss.swirls.forEach((g, i) => { g.visible = t > 4.9; g.scale.setScalar(boing((t - 4.9) / 0.3) + 0.001); g.rotation.z = (i ? 1 : -1) * t * 6 }); boss.pops.forEach((g, i) => { if (i < 12 && t < 6.9) g.scale.setScalar(1 + 0.6 * sin(PI * clamp((t - 6.15 - i * 0.03) / 0.35))); if (i < 12) g.visible = !([4, 6, 7].includes(i) && t > 3.3) })
  }
  boss.neck[0].rotation.x += 0.62 * bow * (1 - rear); boss.neck[1].rotation.x -= 0.4 * bow * (1 - rear); boss.pops[11].scale.setScalar(mix(1, 0.8, bow)); boss.racks.forEach((a, i) => { a.rotation.z = (i ? -1 : 1) * (0.32 * ease((t - 2.7) / 0.3) * !!spec + 0.32 * !spec + 0.5 * bow) }) // its head hangs low, out of his way
  boss.root.updateMatrixWorld(true)
  if (joust) { // or levelled, straight at the knight
    const to = v3.set(0, 0.9, -s.d - (beat.lands ? 0.2 : 2.1)); k.pole.parent.worldToLocal(to).sub(k.pole.position).normalize(); k.pole.quaternion.slerp(aim.setFromUnitVectors(k.pole.up, to), joust); k.pole.updateMatrixWorld(true)
  }
  k.lowL.localToWorld(hand.set(0.1, -0.36, 0.74)); boss.body.worldToLocal(hand)
  for (const i of [0, 1]) { h.localToWorld(knot.set((i ? 1 : -1) * 0.42, 0.62, -0.25)); boss.body.worldToLocal(knot); knot.lerpVectors(hand, knot, max(0.001, taut)); slack.addVectors(hand, knot).multiplyScalar(0.5); slack.y -= 0.3 * (1 - rear) * taut; vine(boss.reins[i * 2], hand, slack); vine(boss.reins[i * 2 + 1], slack, knot); if (!taut) boss.reins[i * 2].visible = boss.reins[i * 2 + 1].visible = false }
  if (now(1) || now(1.3)) sfx.gurgle(); if (now(1.55)) sfx.plop(6); if (now(2.25)) sfx.ah(1); if (now(3.8)) sfx.laugh(); if (now(4.3)) sfx.splat(); if (now(4.65)) sfx.twang(); if (now(5.3)) sfx.shing(); if (now(6.15)) for (let i = 0; i < 4; i++) sfx.plop(i * 3)
  if (now(2.7)) { sfx.pop(); boss.bud.getWorldPosition(v3); burst(v3, 40, 5, 1.6, ACID); puffGas(v3, 26, 4, 0.7, 0.9) } if (now(3.45)) { sfx.thud(); puffGas(v3.set(boss.root.position.x, 4 * size, boss.root.position.z), 12, 4, 0.5, 0.8) }
  if (run) { if ((clock * 7 | 0) != ((clock - dt) * 7 | 0)) sfx.paw(); puffGas(v3.set(boss.root.position.x, 0.3, boss.root.position.z), 1, 1, 0.35, 0.7) } if (act == 'charge' && wind >= 0.1 && wind - dt < 0.1) sfx.twang()
  if (act == 'charge' && wind >= WIND && wind - dt < WIND) { k.pole.localToWorld(v3.set(0, 4.4, 0)); burst(v3, 18, 4, 1.4, ACID); puffGas(v3, 8, 2.5, 0.4, 0.8) }
}
function unseat(dt) { // beaten: he pops off and bounces away, the mushrooms drop, and the stag is itself again
  const k = boss.rider, t = s.t - 0.6, r = k.root; if (s.mode != 'win') { r.visible = false; return } if (t < 0) return
  if (!boss.off) { if (boss.phase < 2) return; boss.off = 1; boss.seat.visible = true; boss.root.updateMatrixWorld(true); boss.pops.forEach((g, i) => { g.getWorldPosition(v3); burst(v3, 5, 2.5, 1.3, ACID); if (i % 2) puffGas(v3, 2, 1.5, 0.35, 0.9) }); scene.attach(r); boss.fell = r.position.clone(); boss.fat = r.scale.x; sfx.pop() }
  const f = boss.fell, up = 0.8, hop = t < up ? 0 : ((t - up) / 0.62 | 0) + 1, u = t < up ? t / up : ((t - up) / 0.62) % 1, high = t < up ? 2 : 2.4 / hop // the first fall, then ever smaller bounces
  r.visible = t < 3.6; r.position.set(f.x - t * 3.6, (t < up ? f.y * (1 - u * u) : 0) + sin(PI * u) * high, f.z - t * 2.2); r.rotation.set(0, t * 3, sin(t * 9) * 0.25 + (t < up ? u * 2 * PI : 0)); const flat = hop ? 0.3 * max(0, 1 - u * 5) : 0; r.scale.set(boss.fat * (1 + flat), boss.fat * (1 - flat), boss.fat * (1 + flat)).multiplyScalar(max(0.001, 1 - ease((t - 2.9) / 0.6)))
  if (hop != (boss.hopped || 0)) { boss.hopped = hop; sfx.yip(max(0, 4 - hop)) }
}
function venom(dt) { // everything around it, after the camera has moved
  const on = !!turning()?.sneeze, t = s.t, now = T => t >= T && t - dt < T, b = s.beat
  if (on) {
    const size = boss.big * bossScale, o = row[0], bite = ease((t - 1.5) / 0.2); boss.root.updateMatrixWorld(true); nose(tip)
    if (now(0.15)) sfx.plop(2); if (now(0.85) || now(1.15)) sfx.sniff(); if (now(1.68)) sfx.gulp(); if (now(2.15) || now(2.6)) sfx.gurgle(); if (now(3)) sfx.ah(0); if (now(3.6)) sfx.ah(1)
    row.forEach(w => { w.visible = false }); o.visible = t > 0.15 && bite < 1; o.position.set(0, 0, -boss.d + 3.5 * size).lerp(tip, bite); o.scale.setScalar(max(0.001, size * boing((t - 0.15) / 0.4) * (1 - bite * 0.8))); o.rotation.z = sin(t * 5) * 0.08
    if (now(4.2)) { sfx.choo(true); burst(tip, 40, 7, 1.6, ACID) } if (t > 4.2 && t < 4.55) puffGas(tip, Math.ceil(dt * 230), 4.5, 0.95, 0.75, v3.set(0, 0.6, 17))
    if (t > 2.4 && t < 4.2 && Math.random() < dt * 7) puffGas(tip, 1, 0.5, 0.16, 1.2)
    boss.pops.forEach((g, i) => { if (now(i > 10 ? 6.05 : 4.95 + i * 0.09)) { sfx.plop(i); g.getWorldPosition(v3); puffGas(v3, i == 11 ? 14 : 2, i == 11 ? 3 : 1, 0.3, 0.8); if (i == 11) burst(v3, 24, 4, 1.4, ACID) } })
    const k = 0.45 * ease((t - 4.35) / 0.15) * (1 - ease((t - 4.65) / 0.5)), u = night.material.uniforms; if (k > 0.001) { night.visible = true; u.k.value = k; u.r.value = 0.01; u.at.value.set(9, 9, 1); u.c.value.copy(ACID[1]) } // the cloud rolls over us
  } else {
    const hot = boss?.kind == 'stag' && boss.hot && b, z = -s.d - (b?.lands ? 0.2 : 2.1), was = rowT, at = T => hot && b.t >= T && b.t - dt < T
    if (!hot || boss.hot != 'slam') rowT += dt; else { // stomps, and a line of mushrooms runs to the knight. The last one bursts on the beat
      rowT = b.t; if (at(STOMP)) { sfx.thud(); burst(v3.set(boss.root.position.x, 0.2, boss.root.position.z + 2), 16, 3, 1.6, DUST); rowFrom.set(boss.root.position.x, 0, boss.root.position.z + 1.5 * boss.big * bossScale) }
    }
    if (hot && boss.hot == 'orb') row.forEach((o, i) => { // they gather round his cap, then rain down. The first is for the knight
      const k = boing((b.t - 0.15 - i * 0.06) / 0.2), go = WIND - 0.38 + i * 0.05, a = i / 6 * 2 * PI + b.t * 5; if (o.dur) return
      if (b.t < WIND) { boss.rider.root.localToWorld(o.a.set(sin(a) * 2.5, 4.3, cos(a) * 2.5)); o.lob = 1; if (b.t >= 0.15 + i * 0.06 && b.t - dt < 0.15 + i * 0.06) sfx.plop(i * 2); o.visible = k > 0; o.position.copy(o.a); o.rotation.set(0, 0, sin(b.t * 9 + i) * 0.3); o.scale.setScalar(max(0.001, k * 0.8)) }
      if (o.lob && b.t >= go) { o.lob = 0; o.t = 0; o.dur = (i ? WIND + i * 0.08 : WIND) - b.t; i ? o.b.set(sin(i * 2.4) * (2 + i * 0.25), 0, -s.d - 1.2 + cos(i * 2.4) * (1.8 + i * 0.2)) : o.b.set(0, 0.2, z); if (!i) sfx.dodge(false) }
    })
    row.forEach((o, i) => { if (!boss) o.dur = o.lob = 0; if (!hot) o.lob = 0; if (o.lob) return
      if (o.dur) { const q = min(1, (o.t += dt) / o.dur); o.visible = q < 1; o.position.lerpVectors(o.a, o.b, q); o.position.y += sin(PI * q) * 1.6; o.rotation.set(q * 7, 0, q * 5); o.scale.setScalar(0.8 + q * 0.3); if (q == 1) { o.dur = 0; puffGas(v3.copy(o.b).setY(0.5), i ? 7 : 22, i ? 2 : 4, i ? 0.4 : 0.6, 1.1); burst(v3, 8, 3, 1.3, ACID); i ? sfx.splat() : sfx.pop() } return }
      const last = i == 5, end = WIND + (last ? 0 : 0.12 + i * 0.07), k = boing((rowT - POP(i)) / 0.16), swell = ease((rowT - end + 0.14) / 0.14); if (rowT >= POP(i) && was < POP(i)) { sfx.plop(i * 2); o.a.set(0, 0, z).lerp(rowFrom, 1 - i / 5) } // by now it is known how far the line will get
      if (!(o.visible = k > 0 && rowT < end)) { if (was < end && rowT >= end && rowT < 3) { v3.copy(o.a).setY(0.8); puffGas(v3, last ? 26 : 4, last ? 4 : 1.3, last ? 0.6 : 0.3, last ? 1.4 : 0.8); if (last) { sfx.splat(); sfx.pop(); burst(v3, 22, 4, 1.4, ACID) } } return }
      o.position.copy(o.a); o.rotation.z = sin(rowT * 20 + i) * 0.1; o.scale.setScalar((last ? 1.25 : 0.7 + i * 0.07) * k * (1 + swell * 0.45)) })
    if (hot && boss.hot == 'charge' && s.phase == 1) { if (at(0.2) || at(0.45)) sfx.sniff(); if (at(0.6)) sfx.ah(1); if (at(SNEEZE)) sfx.choo(true); if (b.t > SNEEZE && b.t < SNEEZE + 0.2) { boss.root.updateMatrixWorld(true); nose(tip); puffGas(tip, Math.ceil(dt * 200), 1.7, 0.6, 1.1, v3.set(0, 0.8, z).sub(tip).multiplyScalar(5.2)) } }
    if (boss?.kind == 'stag' && s.phase > 0 && s.mode == 'beat' && Math.random() < dt * 4) { boss.body.localToWorld(v3.set((Math.random() - 0.5) * 0.8, 3.9, -1.3 + Math.random() * 1.8)); puffGas(v3, 1, 0.35, 0.13, 2.4) } // spores drift off it
  }
  gas.forEach((f, i) => { let k = 0; if ((f.l -= dt) > 0) { f.p.addScaledVector(f.v, dt); f.v.multiplyScalar(exp(-2.4 * dt)); f.v.y += 0.5 * dt; if (f.p.y < 0.15) f.p.y = 0.15; k = f.r * (0.35 + 0.65 * ease((f.life - f.l) * 2.5)) * min(1, f.l * 2.2) } q0.position.copy(f.p); q0.rotation.set(i, i * 2, 0); q0.scale.setScalar(k); q0.updateMatrix(); gasMesh.setMatrixAt(i, q0.matrix) })
  if (gasMesh.visible = gas.some(f => f.l > 0)) gasMesh.instanceMatrix.needsUpdate = true
}
// A poisoned knight goes green and gets the hiccups, and one caught in the blizzard turns blue and shivers. It looks worse than it is.
const pills = new Map(), CHILL = new T.Color('#a8e4ff'), healthy = new WeakMap()
function tintHero(on) { if (on == iller) return; iller = on; hero.root.traverse(o => { if (!o.isMesh || !o.material.isMeshStandardMaterial) return
  if (!on) { if (healthy.has(o)) o.material = healthy.get(o); healthy.delete(o); return } const m = o.material; const k = m.uuid + on; if (!pills.has(k)) { const c = m.clone(), to = on == 'cold' ? CHILL : SICK; c.color.lerp(to, 0.62); c.emissive.lerp(to, 0.35); pills.set(k, c) } healthy.set(o, m); o.material = pills.get(k) }) }
function queasy(dt) { // runs after actHero
  if (hurt <= 0.3) ill = false; tintHero(ill); if (!ill) return; const t = DOWN - hurt; if (ill == 'cold') { hero.root.position.x += sin(clock * 44) * 0.035; return } // brrr
  for (const T of [LIE + 0.3, LIE + 0.95]) { const q = (t - T) / 0.22; if (q > 0 && q < 1) hero.root.position.y += sin(PI * q) * 0.35; if (t >= T && t - dt < T) { sfx.hic(); puffGas(v3.copy(hero.root.position).setY(1.5), 3, 0.7, 0.17, 1) } }
}
function lava(dt) {
  remelt(dt)
  if (boss?.kind == 'giant' && s.phase == 1 && s.mode == 'beat' && Math.random() < dt * 3) { const k = Math.random() < 0.5 ? 1 : -1; boss[k > 0 ? 'armL' : 'armR'].localToWorld(tip.set(k * 0.05, 1.4, 0)); blob(tip.x, tip.y, tip.z, 0.13, 1.5, [k * Math.random() * 1.5, 3 + Math.random() * 2, Math.random()]) } // always simmering
  for (const f of flows) { f.l -= dt * 1.1; const v = 9 * max(0, f.l); f.a += sin(clock * 7 + f.a * 9) * 2.4 * dt; f.x += sin(f.a) * v * dt; f.z += cos(f.a) * v * dt; if ((f.d += v * dt) > 0.3) { f.d = 0; blob(f.x, 0.04, f.z, 0.26 + 0.42 * f.l, 1.6 + f.l) } } flows = flows.filter(f => f.l > 0)
  for (const o of balls) {
    if (!(o.visible = o.dur > 0)) continue
    const q = min(1, (o.t += dt) / o.dur), wasX = o.position.x, wasY = o.position.y, wasZ = o.position.z; o.position.lerpVectors(o.a, o.b, q); o.position.y += sin(PI * q) * 3.2; o.rotation.set(o.t * 7, o.t * 5, 0); o.scale.setScalar(min(1, q * 5) * 1.15)
    if (q > 0.05) blob(wasX, wasY, wasZ, 0.2, 0.35, [0, 1, 0])
    if (q == 1) { o.dur = 0; splash(o.b.x, o.b.z, 5, 2.6); sfx.splat() }
  }
  const t = fist.t += dt; if (fist.visible = t < WIND + 1) { // shoots up, leans back with its fingers wide, then slaps down across the path
    const rise = ease((t - 0.5) / 0.28), slap = ease((t - WIND + 0.2) / 0.2) ** 1.5, down = ease((t - WIND - 0.45) / 0.5), grab = slap * 0.75 + down * 0.5
    fist.position.y = -4.6 * (1 - rise) - down * 1.6; fist.scale.setScalar(1.45); fist.rotation.z = fist.side * (-0.4 * ease((t - 0.65) / 0.3) * (1 - slap) + 1.3 * slap); fist.hand.rotation.y = -fist.side * 0.9; fist.hand.scale.x = fist.side
    fist.fingers.forEach(([a, c], i) => { a.rotation.x = -0.25 * (1 - slap) + sin(clock * 9 + i) * 0.12 * (1 - slap) + grab * 0.5; c.rotation.x = 0.15 + sin(clock * 9 + i - 0.8) * 0.12 * (1 - slap) + grab * 0.7 })
    if (t < WIND && Math.random() < dt * 25) blob(fist.position.x + (Math.random() - 0.5), 1 + Math.random() * 2, fist.position.z, 0.12, 0.8, [0, 0, 0]) // drips
  }
  blobs.forEach((f, i) => {
    if ((f.l -= dt) > 0) { if (f.fly) { f.v.y -= 11 * dt; f.p.addScaledVector(f.v, dt); if (f.p.y < 0.05) { f.p.y = 0.03; f.fly = 0; f.r *= 1.5; f.l = f.life = 0.9 } }
      const u = (1 - f.l / f.life) * 2.99, n = u | 0; lavaMesh.setColorAt(i, tint.copy(HOT[n]).lerp(HOT[n + 1], u - n)) }
    const k = f.l > 0 ? f.r * min(1, (f.life - f.l) * 9 + 0.2, f.l * 3) : 0; q0.position.copy(f.p); q0.rotation.set(0, i, 0); q0.scale.set(k, f.fly ? k : k * 0.14, k); q0.updateMatrix(); lavaMesh.setMatrixAt(i, q0.matrix)
  })
  if (lavaMesh.visible = blobs.some(f => f.l > 0)) lavaMesh.instanceMatrix.needsUpdate = lavaMesh.instanceColor.needsUpdate = true
}
const MOTES = 220, mp = new Float32Array(MOTES * 3).map((_, i) => (Math.random() - 0.5) * (i % 3 == 1 ? 14 : 34)), moteGeo = new T.BufferGeometry(); moteGeo.setAttribute('position', new T.BufferAttribute(mp, 3))
const motes = new T.Points(moteGeo, new T.PointsMaterial({ size: 0.13, map: halo.material.map, transparent: true, opacity: 0.7, blending: T.AdditiveBlending, depthWrite: false })); motes.frustumCulled = false; scene.add(motes)
const MOTE = ['#ffe2a0', '#a9d8ff', '#ffb066', '#ffffff', '#ffe9c9', '#ffd27a']

// The dragon's storm. gale: how hard it blows, more every round. rime: how far the ice has crept in from the edges of the screen; hits crack it, the breath brings it back.
const storm = makeStorm(); scene.add(storm.group); let gale = 0, wall = 0, gloom = 0, rime = 0, rimeTo = 0, thaw = 0, nextBolt = 3, nextGust = 0, tempestT = 9
const windV = new T.Vector3(), cloudC = new T.Color('#9fb3c6'), CLOUD = ['#93a7bb', '#46536f', '#93a8c2'].map(c => new T.Color(c)), up3 = new T.Vector3(), to3 = new T.Vector3(), way = () => s.turns % 2 ? 1 : -1
const glare = new T.Group(); for (const k of [-1, 1]) { const g = glow('#ffe58a', 1.5, 0.9); g.position.x = k * 0.75; glare.add(g) } scene.add(glare) // two eyes in the snow
const heap = new T.Group(), drifts = [0, 1].map(k => { const g = new T.Group(); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? 0.75 : 0; add(g, 'crag', mat('#f4f9fd', 0.22), [sin(a) * r, i ? 0.1 : 0.35, cos(a) * r], [0.62, i ? 0.4 : 0.75, 0.62], [i, i, 0]) } heap.add(g); return g }); scene.add(heap)
const hail = Array.from({ length: 8 }, (_, i) => { const g = new T.Group(), m = mat('#4fa8ee', 0.4); add(g, 'crag', m, [0, 0, 0], [0.42, 0.5, 0.42]); for (let j = 0; j < 5; j++) add(g, 'cone', m, [sin(j * 1.26) * 0.3, cos(j * 2) * 0.25, cos(j * 1.26) * 0.3], [0.13, 0.7, 0.13], [cos(j * 1.26) * 1.3, 0, -sin(j * 1.26) * 1.3]); g.visible = false; g.at = new T.Vector3(); scene.add(g); return g })
const marks = [0, 1, 2].map(() => { const o = new T.Mesh(new T.RingGeometry(0.82, 1, 36).rotateX(-PI / 2), fxMat('#ffe58a')); o.visible = false; scene.add(o); return o }), STRIKE = [WIND - 0.56, WIND - 0.28, WIND]
const chip = blast => { if (boss?.kind != 'dragon' || s.phase != 2 || s.mode != 'beat') return; rimeTo = max(0.3, rimeTo - (blast ? 0.3 : 0.07)); sfx.crack(); for (const k of [-1, 1]) sprinkle(cam.localToWorld(v3.set(k * 1.9 * min(1, cam.aspect), Math.random() * 1.6 - 0.5, -4)), blast ? 9 : 4, 1.4, FROST) } // bits of ice fall off the screen
const thunder = (x, y, z, w = 0.16, flash = 0.6) => { storm.zap(up3.set(x + (Math.random() - 0.5) * 6, 26, z - 3), to3.set(x, y, z), w, flash * CALM); sfx.thunder(flash > 0.4) }
const snowUp = p => { smash(p); chunkMat.color.set('#f4f9fd'); clouds.forEach(c => c.material.color.set('#f4f9fd')); sprinkle(v3.copy(p).setY(1), 40, 6, FROST) }
function climbBody(size) { // crouches, leaps, and beats its way up to the clouds. Lightning hits it, and the storm swallows it. Much later the snow bursts open
  const t = s.t, r = boss.root, up = ease((t - 0.55) / 1.7), q = clamp((t - 4.95) / 0.6)
  r.visible = t < 2.95 || t > 4.95
  if (t < 3) { const hit = +(t > 2.35) * (1 - ease((t - 2.6) / 0.3)); r.position.y += up * 9.5 + ease((t - 2.6) / 0.35) * 15; r.position.x += hit * sin(t * 70) * 0.18; r.position.z -= up * 2; r.rotation.x = -0.75 * sin(PI * clamp((t - 0.5) / 1.7)); r.rotation.y = up * 5.6; r.rotation.z = up * (1 - up) * 1.4 + hit * sin(t * 55) * 0.12; if (hit) { boss.jaw.rotation.x = 0.8; for (const w of boss.wings) w.rotation.z += w.userData.side * 0.4 } boss.head.rotation.x = boss.headX - 0.5 * ease((t - 0.25) / 0.3); boss.up = max(boss.up, ease((t - 0.5) / 0.35)); boss.coil = -0.24 * ease(t / 0.35) * (1 - ease((t - 0.45) / 0.2)) + 0.2 * sin(PI * clamp((t - 0.5) / 0.6)) + up * sin(t * 7) * 0.09 + hit * (0.2 + sin(t * 45) * 0.08) } // haunches down, then its whole back uncurls
  else { r.position.y += mix(-3.4 * size, 0, ease(q * 1.6)) + sin(PI * q) * 1.8 * size; r.rotation.y = 0; r.rotation.x = -0.5 * sin(PI * q); boss.coil = -0.22 * (1 - ease(q * 1.5)) + 0.16 * sin(PI * clamp((t - 5.1) / 0.8)); boss.head.rotation.x = boss.headX - 0.55 * (1 - ease((t - 5.4) / 0.4)); boss.jaw.rotation.x = 0.75 * (1 - ease((t - 5.6) / 0.3)) }
}
function spinBody() { // flies round and round, always faster, until nobody can tell it from the snow
  const t = s.t, r = boss.root, u = max(0, t - 0.55), w = ease(u / 0.7), a = 1.7 * u + 1.15 * u * u, R = cam.aspect < 0.8 ? 6 : 9.5
  r.visible = t < 3.9 || t > 4.95
  if (t < 4) { r.position.x = mix(r.position.x, sin(a) * R, w); r.position.z = mix(r.position.z, -s.d - 2 - cos(a) * R, w); r.position.y += w * (0.8 + u * 1.3); r.rotation.y = w * (PI / 2 - a); r.rotation.z = w * 0.5; r.rotation.x = 0; hero.head.rotation.y = w * clamp(sin(a) * -1.1, -1.1, 1.1) }
  else { const q = ease((t - 4.95) / 0.35); r.scale.multiplyScalar(mix(0.6, 1, q) + 0.12 * sin(PI * q)); r.rotation.y = r.rotation.z = 0; boss.jaw.rotation.x = 0.8 * ease((t - 5.2) / 0.2) * (1 - ease((t - 6.5) / 0.4)); boss.head.rotation.x = boss.headX - 0.5 * (1 - ease((t - 6.4) / 0.5)) }
}
function stormBody(b, size) { // its clouds roll, its sparks jump about; and how it moves when the storm fights along
  const r = boss.root, h = boss.head, side = way(), t = b ? b.t : 0; h.rotation.z = sin(clock * 0.8) * 0.07; let tip = 0; if (!turning()) r.rotation.z = 0
  boss.billows.forEach((g, i) => { g.scale.setScalar(1 + sin(clock * 2.6 + i * 1.7) * 0.1); g.rotation.z = sin(clock * 1.3 + i) * 0.12 }); boss.arcs.forEach((g, i) => { g.rotation.y = sin((clock * 4 + i | 0) * 2.3) * 0.22 })
  if (!b) { boss.body.rotation.x = 0; return }
  if (b.atk == 'slam' && s.phase == 1) { // up into the dark, and down with a thunderclap
    const k = ease(t / 0.5) * (1 - ease((t - 0.7) / 0.48)), dive = sin(PI * clamp((t - 0.68) / 0.55)); r.position.y += k * 5.2; r.position.z -= k * 2.5; r.position.x += side * k * 4.5; r.rotation.z = -side * (k * 0.35 + dive * 0.4); tip = dive * 0.4 - k * 0.15
    for (const w of boss.wings) { w.rotation.y += w.userData.side * dive * 0.7; if (w.hand) w.hand.rotation.y += w.userData.side * dive * 0.5 } // wings tucked in
  } else if (b.atk == 'slam') { // backs off into the white, and comes out of it somewhere else
    const out = ease(t / 0.42), q = ease((t - 0.62) / (WIND - 0.62)); r.visible = t < 0.42 || t > 0.62
    if (t < 0.5) { r.position.z -= out * 26; r.position.y += out * 3; tip = -out * 0.4 } else if (q < 1) { r.position.lerp(v3.set(side * 14, 4.5, -s.d - 13), 1 - q); r.rotation.y = -side * 0.85 * (1 - q); r.rotation.z = -side * 0.55 * sin(PI * clamp((t - 0.62) / 0.56)); boss.jaw.rotation.x = 0.7 * q }
  } else { // rears up and calls the lightning, or the hail
    const o = ease(t / 0.35) * (1 - ease((t - WIND + 0.14) / 0.12)), snap = ease((t - WIND + 0.1) / 0.1) * (1 - ease((t - WIND - 0.15) / 0.3)); r.position.y += o * 1.1; tip = -o * 0.3; boss.neck[0].rotation.x += snap * 0.4 - o * 0.55; boss.neck[1].rotation.x -= o * 0.3
    h.rotation.x = boss.headX - o * 0.6 + snap * 0.35 + sin(clock * 38) * 0.03 * o; boss.jaw.rotation.x = 0.1 + o * 0.75; for (const w of boss.wings) { w.rotation.z += w.userData.side * o * 0.45; if (w.hand) w.hand.rotation.y = mix(w.hand.rotation.y, 0, o) }
  }
  boss.body.rotation.x = tip
}
const swing = v => v - 2 * PI * Math.round(v / (2 * PI))
function spineBody(p, dt) { // a long back is never stiff: every wingbeat rolls down it to the tail, and in a turn or a dive the front leads and the rest comes after
  const r = p.root, b = p.body, up = p.up || 0, f = clock * 5, now = [r.rotation.x + b.rotation.x, r.rotation.y, r.rotation.z], air = mix(0.6, 1, up), low = 1 - up, coil = p.coil || 0, walk = p.steps || 0; p.coil = 0
  p.trail ??= [...now]; const [px, py, pz] = now.map((v, i) => { const d = swing(p.trail[i] - v) * exp(-(i == 1 ? 4 : 5) * dt); p.trail[i] = v + d; return clamp(d / 2 + 0.5) * 2 - 1 }) // how far the tail end is behind
  p.spine.forEach((g, i) => { g.rotation.set(px * 0.3 * air + up * (0.05 + sin(f - 0.8 - i * 0.85) * 0.15) + low * (sin(clock * 1.9 - i * 0.9) * 0.05 + sin(clock * 9 - i * 1.1) * 0.05 * walk) + coil, py * 0.36 * air + up * sin(clock * 1.7 - i * 0.8) * 0.1 + low * (sin(clock * 1.5 - i * 0.7) * 0.11 + sin(clock * 9 - i) * 0.11 * walk), pz * 0.25 * air + up * sin(clock * 1.7 - 0.6 - i * 0.8) * 0.06 + low * sin(clock * 9 + 1 - i * 0.8) * 0.05 * walk) })
  const sway = low * (sin(clock * 1.5 + 0.7) * 0.12 + sin(clock * 9 + 1) * 0.09 * walk); b.rotation.y = -sway; b.rotation.z = low * (sin(clock * 1.5) * 0.05 + sin(clock * 9) * 0.05 * walk); p.neck.forEach((g, i) => { g.rotation.y += sway * 0.25 + low * sin(clock * 1.2 - i * 0.8) * 0.09; g.rotation.x += low * sin(clock * 1.9 - 1 - i) * 0.05 }) // on the ground it slinks: shoulders one way, hips the other
  const nod = up * sin(f + 0.5) * 0.09 - coil * 0.8; b.position.y -= up * sin(f - 0.3) * 0.16; b.rotation.x += nod; p.neck[0].rotation.x -= nod * 0.6; p.neck[1].rotation.x -= nod * 0.4 // the chest heaves, the head stays level
  p.neck.forEach(g => { g.rotation.y -= py * 0.13 * up }); p.whip.forEach((g, i) => { g.rotation.y += py * 0.2 * up; g.rotation.x += px * 0.12 * up + up * sin(f - 3.4 - i * 0.7) * 0.07 }) // it looks into the turn, and the tail swings wide
}
function tempest(b, dt) { // what the storm itself does in a fight
  const t = b ? b.t : 9, was = tempestT, now = T => was < T && t >= T, z = -s.d - (b?.lands ? 0.2 : 2.1), side = way(); tempestT = t
  const calls = b?.atk == 'sweep'; marks.forEach((o, i) => { // rings on the ground show where lightning will strike. The last one is for the knight
    const q = clamp((t - 0.12 - i * 0.1) / (STRIKE[i] - 0.12 - i * 0.1)); if (!(o.visible = calls && q > 0 && q < 1)) return
    o.position.set(i < 2 ? (i ? -side : side) * 3 : 0, 0.12, i < 2 ? -s.d - 2.6 : z); o.scale.setScalar(mix(2, 0.7, q)); o.material.opacity = 0.85 * ease(q * 4)
  })
  if (calls) { if (now(0.05)) sfx.roar(); STRIKE.forEach((T, i) => { if (now(T)) { const o = marks[i].position; thunder(o.x, 0.1, o.z, i < 2 ? 0.1 : 0.2, i < 2 ? 0.12 : 0.6); burst(v3.copy(o).setY(0.3), i < 2 ? 8 : 26, 4, 1.3) } }) }
  if (b?.atk == 'slam' && s.phase == 1) { if (now(0.1)) sfx.dodge(false); if (now(WIND)) { sfx.thunder(1); storm.flash = max(storm.flash, 0.5 * CALM); for (let i = 0; i < 5; i++) storm.zap(up3.set(0, 0.5, z), to3.set(sin(i * 1.26) * 3.6, 0.15, z + cos(i * 1.26) * 3.6), 0.06) } }
  if (b?.atk == 'slam' && s.phase == 2) { if (now(0.05)) sfx.gust(1); if (now(0.62)) sfx.roar(); if (now(WIND)) { sfx.thud(); sprinkle(v3.set(0, 0.6, z), 30, 5, FROST) } }
  if (b?.atk == 'orb' && now(0.05)) sfx.roar()
  hail.forEach((g, i) => { // the first one is for the knight
    const T = i ? WIND - 0.25 + i * 0.08 : WIND, q = (t - T + 0.6) / 0.6; if (!(g.visible = b?.atk == 'orb' && q > 0 && q < 1)) { if (b?.atk == 'orb' && now(T)) { sprinkle(v3.copy(g.at).setY(0.4), i ? 5 : 22, 3, FROST); i ? sfx.splat() : sfx.crack(); const k = spikes[nextSpike++ % SPIKES]; k.l = 1.6; k.p.copy(g.at).setY(0); k.p.x += i ? 0 : 0.9; k.a = i; k.z = 0.8 } return }
    i ? g.at.set(sin(i * 2.4) * (2 + i * 0.3), 0.3, -s.d - 1.6 + cos(i * 2.4) * (1.9 + i * 0.25)) : g.at.set(0, 0.8, z); g.position.set(g.at.x + (1 - q) * 5, g.at.y + (1 - q * q) * 15, g.at.z - (1 - q) * 3); g.rotation.set(t * 9 + i, i, t * 6); g.scale.setScalar(i ? 1.3 : 1.9)
  })
  glare.visible = b?.atk == 'slam' && s.phase == 2 && t > 0.3 && t < 0.72; if (glare.visible) { const k = ease((t - 0.36) / 0.32); glare.position.set(side * k * 12, 4.6, -s.d - mix(17, 13, k)); for (const g of glare.children) g.material.opacity = 0.95 * sin(PI * clamp((t - 0.3) / 0.42)) }
}
function blizzard(dt) { // after everything else has set the light and the fog
  const d = boss?.kind == 'dragon' && !boss.friend && game.foe(), spec = d && turning(), up = spec?.climb, spin = spec?.spin, t = s.t, now = T => t >= T && t - dt < T, z = d ? -boss.d : -s.d, fight = d && s.mode == 'beat'
  const go = (a, b, q) => a + (b - a) * (1 - exp(-q * dt)); gale = go(gale, !d ? 0 : up ? mix(0.3, 0.6, ease(t / 3)) : spin ? mix(0.6, 1, ease(t / 2.4)) : [0.25, 0.6, 1][s.phase], d ? 1.8 : 1.3); if (!d && gale < 0.012) gale = 0
  wall = go(wall, d && s.phase == 2 && !(spin && t < 1) ? 1 : 0, 1.6); gloom = go(gloom, !d ? 0 : up ? 0.6 : spin ? (t < 3.6 ? 0.6 : 0.24) : [0.1, 0.5, 0.24][s.phase], 1.6); cloudC.lerp(CLOUD[!d ? 0 : spin && t < 3.6 ? 1 : s.phase], 1 - exp(-1.4 * dt))
  if (!d) rimeTo = 0; else if (spin) rimeTo = 0.85 * ease((t - 1.4) / 2.4) - 0.3 * ease((t - 5) / 0.8); else if (s.phase < 2) rimeTo = s.phase * 0.17; else { rimeTo = min(max(rimeTo, 0.5), rimeTo + dt * 0.02); if (boss.rake) rimeTo = min(0.85, rimeTo + dt * 0.12) }
  rime = go(rime, rimeTo, d ? 5 : 1.4); thaw = d ? 0 : thaw + dt * dt * 0.6 + thaw * dt // on a win the ice slides off
  const blow = gale * (1 + 0.35 * sin(clock * 1.7)); windV.set(-1.2 - 19 * blow, -1.5 - 4.5 * gale, 4 * gale * sin(clock * 0.9)); if (CALM < 1) windV.multiplyScalar(0.35)
  storm.slide = up ? (t - 2.95) / 1.6 : -1; storm.update(dt, clock, { gale, wall, wind: windV, color: cloudC, x: 0, z: mix(z, -s.d - 3, wall), from: z - 46, to: -s.d + 28, ice: rime, aspect: cam.aspect, drop: thaw, eye: cam.position })
  if (s.region == 3 && !map) { sky.fog.near = mix(34, 13, gale); sky.fog.far = mix(260, 58, gale ** 1.5) }
  const lit = storm.flash; hemi.intensity *= 1 - gloom * 0.55 + lit * 0.9; sun.intensity *= 1 - gloom * 0.8 + lit * 0.4
  tempest(fight && boss.hot ? s.beat : null, dt)
  if (gale > 0.2 && (nextGust -= dt) < 0) { nextGust = 1.9; sfx.gust(gale) }
  if (fight && s.phase && (nextBolt -= dt) < 0 && !(s.beat?.st == 'wind')) { nextBolt = 2.5 + Math.random() * 3; const x = (Math.random() < 0.5 ? -1 : 1) * (9 + Math.random() * 14); thunder(x, 0, z - 20 - Math.random() * 12, 0.2, 0.3) } // far off
  // the ways it changes
  let white = 0; heap.visible = false
  if (up) {
    if (now(0.5)) { sfx.dodge(false); sprinkle(v3.set(0, 0.5, z), 26, 4, FROST) } if (now(0.15)) sfx.roar()
    if (now(2.35)) { boss.root.updateMatrixWorld(); const p = boss.root.localToWorld(new T.Vector3(0, 3, 0)); thunder(p.x, p.y, p.z, 0.3, 0.9); for (let i = 0; i < 4; i++) storm.zap(p, to3.set(p.x + sin(i * 1.57 + 0.7) * 5, p.y + cos(i * 1.57 + 0.7) * 4, p.z + 1), 0.06); sfx.roar() } if (now(2.95)) { thunder(-9, 9, z - 34, 0.3, 0.6); sfx.rumble() }
    white = ease((t - 4.05) / 0.25) * (1 - ease((t - 4.4) / 0.4)); heap.visible = t > 4.2 && t < 6.6
    drifts.forEach((g, i) => { const gone = i ? ease((t - 5.35) / 0.3) : +(t > 4.98); g.visible = gone < 1; g.position.set(0, i ? 0 : sin(clock * 50) * 0.05 * (t > 4.75), i ? -s.d : z); g.scale.setScalar((i ? 1.25 : boss.big * bossScale * 1.9) * (1 - gone) + 0.001) }) // everybody is under the snow
    if (t > 4.2 && t < 5.4) hero.root.position.y -= 0.75 * (1 - ease((t - 5.3) / 0.1)); if (now(5.35)) { sfx.pop(); sprinkle(v3.set(0, 1, -s.d), 18, 3, FROST) }
    if (now(4.95)) { snowUp(v3.set(0, 0, z).clone()); sfx.pop(); sfx.roar(); thunder(2.5, 3, z - 1.5, 0.2, 0.7) }
  }
  if (spin) {
    if (now(0.35)) sfx.roar(); if (now(1.2) || now(2.2) || now(3)) sfx.gust(1); if (now(2)) thunder(-14, 0, z - 18, 0.2, 0.3); if (now(3)) thunder(13, 0, z - 14, 0.2, 0.4); if (now(3.6)) sky.look(s.region, 0, 0.8)
    white = 0.97 * ease((t - 3.35) / 0.5) * (1 - ease((t - 4.35) / 0.75)); glare.visible = t > 4.1 && t < 5; glare.position.set(0, 4.3 * boss.big * bossScale, z + 2.4); for (const g of glare.children) g.material.opacity = ease((t - 4.1) / 0.3)
    if (t > 0.9 && t < 3.8 || t > 4 && t < 4.5) for (let i = 0; i < 3; i++) { const f = puffs[nextPuff++ % PUFFS], a = Math.random() * 6.3, y = Math.random() * 3 - 1; f.l = 1; f.hit = 0; if (t < 4) { f.p.copy(boss.root.position).add(v3.set(sin(a) * 0.8, 2.5 + y, cos(a) * 0.8)); f.v.set(0, 0.6, 0) } else { f.p.set(sin(a) * 7, 4 + y * 2, z + cos(a) * 7); f.v.set(-sin(a) * 13, -y, -cos(a) * 13); f.l = 0.3 } } // snow trails off it; later the snow comes back together
    if (now(5)) { thunder(0, 6.2, z, 0.32, 0.9); sfx.roar(); sprinkle(v3.set(0, 4, z), 50, 7, FROST) }
  }
  if (white > 0.001) { const u = night.material.uniforms; night.visible = true; u.k.value = white; u.r.value = 0.01; u.at.value.set(9, 9, 1); u.c.value.setRGB(0.93, 0.97, 1) }
  if (boss?.kind == 'dragon' && s.mode == 'win' && now(0.6)) { for (let i = 0; i < 4; i++) sprinkle(boss.root.localToWorld(v3.set(0, 1.5 + i * 0.8, 1 - i)), 14, 5, FROST); sfx.pop() } // the storm comes off it
}
// The lion is a big cat, and the sun is its ball of yarn. It hangs in the sky, gets batted down, chased, rolled in and played with, until it pops. Then the lion comes back as stars.
const toy = yarnSun(), swarmN = 110, swarm = new T.InstancedMesh(new T.OctahedronGeometry(1), new T.MeshBasicMaterial({ color: '#e6edff', toneMapped: false, fog: false }), swarmN), claw = starPaw(), FIRE = ['#ff8a1c', '#ffd24d', '#ff5a14'].map(c => new T.Color(c)), GLEAM = ['#ffffff', '#ffe89a', '#a9c0ff'].map(c => new T.Color(c)); swarm.frustumCulled = false; scene.add(toy, swarm, claw); claw.visible = false
const blares = [0, 1, 2].map(i => { const o = new T.Mesh(new T.TorusGeometry(1, 0.13, 6, 32), fxMat(i % 2 ? '#ffb52e' : '#ff7414')); o.material.blending = T.NormalBlending; o.visible = false; scene.add(o); return o })
const falling = Array.from({ length: 8 }, () => { const g = new T.Group(), m = mat('#ffe89a', 1.2); for (const t of [0, PI / 3, -PI / 3]) add(g, 'ball', m, [0, 0, 0], [0.14, 0.55, 0.14], [0, 0, t]); add(g, 'ball', m, [0, 0, 0], 0.24); g.add(glow('#ffe08a', 2.4, 0.6)); const t = new T.Mesh(new T.ConeGeometry(0.26, 4.5, 6, 1, true).translate(0, 2.4, 0), fxMat('#b9ccff')); t.material.opacity = 0.5; t.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(5, 15, -3).normalize()); g.tail = t; g.visible = false; g.at = new T.Vector3(); scene.add(g, t); return g })
// the loose end of the yarn, left behind on the ground
const STITCH = 70, wool = new T.InstancedMesh(new T.CylinderGeometry(0.07, 0.07, 1, 5), mat('#ffa62e', 0.8), STITCH), stitches = Array.from({ length: STITCH }, () => ({ l: 0 })), lastSt = new T.Vector3(); wool.frustumCulled = false; scene.add(wool); let nextSt = 0, dusk = 0, wasToy = 9
const Vec = T.Vector3, upY = new T.Vector3(0, 1, 0), dir3 = new T.Vector3(), rim3 = new T.Vector3(), catA = new T.Vector3(), catB = new T.Vector3(), HANG = [6.5, 14, -22], LAP = 5
const lapAt = t => 0.6 + 2 * PI * mix(clamp((t - 2.55) / 1.85), ease((t - 2.55) / 1.85), 0.6) // how far round the chase has gone
function ghost(p, q) { // 1: all there, 0: only its stars are left
  p.own.uFill.value = q; if (!p.solid) { p.solid = []; p.root.traverse(o => { if ((o.isMesh || o.isSprite) && !p.starlit.includes(o)) p.solid.push(o) }) }
  for (const o of p.solid) o.layers.set(q > (p.skins.includes(o.material) ? 0.01 : 0.5) ? 0 : 1)
}
function flock(q, a, b, S) { // specks of light stream from one place to another
  if (!(swarm.visible = q > 0 && q < 1)) return
  for (let i = 0; i < swarmN; i++) { const f = n => (i * n) % 1, e = ease(q * 1.6 - f(0.377) * 0.6), sw = sin(PI * e) * 2.6, an = q * 6 + i * 2.4, x = (f(0.618) - 0.5) * 1.6 * S, y = (0.3 + f(0.231) * 3) * S, z = (f(0.717) - 0.5) * 3.2 * S; q0.position.set(mix(a.x, b.x, e) + x + sin(an) * sw, mix(a.y, b.y, e) + y + sin(PI * e) * 1.5, mix(a.z, b.z, e) + z + cos(an) * sw); q0.rotation.set(an, i, 0); q0.scale.setScalar(S * (0.035 + f(0.531) * 0.05) * min(1, q * 8, (1 - q) * 6)); q0.updateMatrix(); swarm.setMatrixAt(i, q0.matrix) }
  swarm.instanceMatrix.needsUpdate = true
}
function catBody(b, dt, size, won) { // c: crouch, wig(gle), fly, curl, kick, pat, fill
  const p = boss, r = p.root, spec = won ? null : turning(), wind = b?.st == 'wind' ? b.t : -1, h = p.head, c = { crouch: 0, fly: 0, curl: 0, kick: 0, pat: 0, fill: 1 }; r.rotation.z = 0; p.uDot.value = 0; p.lids.visible = !!won && s.mode == 'win' && s.t > 3.2
  if (spec?.yarn) yarnBody(c, size, dt); else if (spec?.dots) dotsBody(c, size, dt)
  else if (wind >= 0) {
    if (!p.hot) { const q = clamp((wind - WIND + 0.44) / 0.44); c.crouch = ease(wind / 0.28) * (1 - ease((wind - WIND + 0.46) / 0.1)); c.fly = sin(PI * q); r.position.y += c.fly * 1.7; if (s.phase && q > 0 && q < 1) burst(v3.copy(r.position).setY(r.position.y + 2 * size), 2, 2, 2, FIRE) } // wiggles its bottom, and pounces
    else if (s.phase == 1 && p.hot == 'charge') { const o = ease(wind / 0.3) * (1 - ease((wind - 0.38) / 0.1)), out = ease((wind - 0.38) / 0.1) * (1 - ease((wind - WIND - 0.1) / 0.3)); p.neck[0].rotation.x += out * 0.4 - o * 0.1; h.rotation.x = p.headX - o * 0.3 + sin(clock * 50) * 0.03 * out; p.jaw.rotation.x = 0.1 + 0.8 * out; c.crouch = out * 0.35 } // a deep breath, and a roar
    else if (s.phase == 2 && p.hot == 'slam') { // falls apart into stars, comes together at our side, and pounces
      const k = way(), away = ease((wind - 0.08) / 0.24), back = ease((wind - 0.6) / 0.2), q = clamp((wind - WIND + 0.36) / 0.36), home = ease((wind - WIND - 0.12) / 0.27); catA.copy(r.position).setY(0); catB.set(k * (cam.aspect < 0.8 ? 5 : 8), 0, -s.d - 4.5); c.fill = max(1 - away, back)
      if (wind > 0.4) { dir3.set(catB.x, 0, catB.z + s.d).normalize(); const near = b.lands ? 1.5 * size : 1.9 * size; rim3.set(0, 0, -s.d).addScaledVector(dir3, near); r.position.lerpVectors(catB, rim3, ease(q)); r.position.y = sin(PI * q) * 2; r.rotation.y = Math.atan2(-dir3.x, -dir3.z) * (1 - home); r.position.lerp(catA, home); c.crouch = back * (1 - ease(q * 4)); c.fly = sin(PI * q) }
    }
  }
  if (won) { c.pat = s.mode == 'win' && s.t > 3 ? max(0, sin(clock * 3)) : 0; const t = s.t - 2.4; if (s.mode == 'win' && t > 0) h.rotation.z = sin(clock * 2) * 0.2 } else h.rotation.z = 0
  if (!spec && s.phase == 1 && wind < 0 && !won) c.pat = max(0, sin(clock * 1.7)) ** 4 // plays with its sun
  ghost(p, c.fill); for (const o of p.starlit) o.visible = p.uDot.value > 0
  // the whole cat
  const t = clock, w = p.steps || 0, bd = p.body, wig = c.crouch * sin(t * 17), calm = 1 - max(c.crouch, c.curl, c.fly), sway = calm * (sin(t * 1.5) * 0.09 + sin(t * 9) * 0.09 * w)
  p.spine.forEach((g, i) => g.rotation.set(calm * (sin(t * 1.9 - i * 0.9) * 0.04 + sin(t * 9 - i * 1.1) * 0.06 * w) + c.crouch * 0.06 - c.fly * 0.1 + c.kick * sin(t * 9 - i) * 0.1, calm * (sin(t * 1.5 - i * 0.7) * 0.1 + sin(t * 9 - i) * 0.1 * w) + wig * (0.04 + i * 0.06) + c.curl * 0.42 + c.kick * sin(t * 8 - i) * 0.16, calm * sin(t * 9 + 1 - i * 0.8) * 0.05 * w))
  bd.rotation.set(0, -sway, calm * sin(t * 9) * 0.05 * w); bd.position.y -= c.curl * 1.02; p.neck[0].rotation.y += sway * 0.7 - c.curl * 0.7; p.neck[0].rotation.x += c.curl * 0.55 - c.crouch * 0.3; h.rotation.y -= c.curl * 0.5
  p.tail.rotation.x = sin(t * 1.1) * 0.12 + c.crouch * 0.5 + c.fly * 0.4; p.whip.forEach((g, i) => { g.rotation.y += c.curl * 0.75 + c.crouch * sin(t * 12 - i) * 0.2; g.rotation.x += c.crouch * 0.15 })
  p.ears.forEach((g, i) => { const k = i ? 1 : -1; lean(g, 'z', -k * (max(0, sin(t * 1.3 + i * 2.1)) ** 24 * sin(t * 30) * 0.4 + (c.fly + max(0, wind > 0 && calm)) * 0.35 + c.curl * 0.3), dt, 20) })
  p.legs.forEach((l, i) => { const fore = i < 2, go = (q, x, k) => { l.rotation.x = mix(l.rotation.x, x, q); l.low.rotation.x = mix(l.low.rotation.x, k, q) }
    if (c.crouch) go(c.crouch, fore ? -1.12 : 0.05, fore ? 0.45 : 0.1); if (c.fly) go(c.fly, fore ? -1.25 : 0.95, fore ? 0.1 : 0.2); if (c.curl) go(c.curl, fore ? -1.4 : -1.25, fore ? 2.3 : 2.1); if (c.kick) go(c.kick, sin(t * 15 + i * 1.7) * 0.6 - (fore ? 0.7 : -0.1), 0.9 + sin(t * 15 + i) * 0.4); if (c.pat && i == 1) go(c.pat, -0.85, 0.35)
    if (l.hock) lean(l.hock, 'x', -l.low.rotation.x * 0.7, dt, 22); lean(l.foot, 'x', c.fly + c.kick + c.curl > 0.3 || (c.pat && i == 1) ? 0.5 : clamp(-l.rotation.x - l.low.rotation.x - (l.hock?.rotation.x || 0) - (p.tilt || 0) - (fore ? 0 : p.spine.reduce((n, g) => n + g.rotation.x, 0)), -1.2, 1.2), dt, 22) })
  // paws on the ground: tip the body until the front and back pairs are level, then set it down
  const down = 1 - max(c.fly, c.curl, c.kick), feet = () => { r.updateMatrixWorld(true); const y = p.legs.map(l => (l.foot.localToWorld(v3.set(0, -0.33, 0.15)).y - r.position.y) / r.scale.y); return [min(y[0], y[1]), min(y[2], y[3])] }
  let [f, k] = feet(); p.tilt = mix(p.tilt || 0, Math.atan((f - k) / 2.05) * down * clamp(1 - abs(r.rotation.x) * 5), 1 - exp(-20 * dt)); bd.rotation.x = p.tilt; [f, k] = feet(); bd.position.y -= min(f, k) * down
}
function yarnBody(c, S, dt) {
  const t = s.t, p = boss, r = p.root, h = p.head, C = -boss.d, now = T => t >= T && t - dt < T, arc = (a, l) => { const q = clamp((t - a) / l); return sin(PI * q) }, one = arc(0.98, 0.42), two = arc(1.6, 0.72), up = ease((t - 0.25) / 0.25) * (1 - ease((t - 2.35) / 0.2))
  h.rotation.x = p.headX - 0.65 * up; h.rotation.y = 0.25 * up; c.crouch = ease((t - 0.5) / 0.15) * (1 - ease((t - 0.94) / 0.08)) + ease((t - 1.4) / 0.06) * (1 - ease((t - 1.58) / 0.06)) + ease((t - 2.32) / 0.08) * (1 - ease((t - 2.6) / 0.1)); c.fly = max(one, two); r.position.y += one * 1.9 + two * 4.6; r.position.z += two * 1.2; r.rotation.x = -0.75 * c.fly
  if (now(0.3)) sfx.mrow(); if (now(0.98) || now(1.6)) sfx.dodge(false); if (now(1.4) || now(2.32)) sfx.paw()
  const w = ease((t - 2.6) / 0.35), P = q => { const a = lapAt(q) - 0.8 * (1 - ease((q - 4.15) / 0.3)); return [sin(a) * LAP, C + cos(a) * LAP, a] }
  if (t > 2.6) {
    const [x, z, a] = P(min(t, 4.45)), hop = arc(4.2, 0.35), go = ease((t - 4.7) / 1.05), roll = t < 4.5 ? 0 : 0.5 * ease((t - 4.5) / 0.32) + 0.5 * ease((t - 5.4) / 0.36), th = roll * 2 * PI + (roll == 0.5 ? sin(t * 9) * 0.22 : 0), mid = 1.9 * S
    r.position.x = mix(0, x, w) * (1 - go); r.position.z = mix(mix(C, z, w), C, go); r.position.y = abs(sin(t * 14)) * 0.35 * w * (t < 4.2) + hop * 1.8; r.rotation.y = w * (a + PI / 2 - (a > PI ? 2 * PI : 0)) * (1 - go); r.rotation.z = t < 4.4 ? w * 0.18 * (1 - ease((t - 4.2) / 0.2)) : th
    if (roll) { r.position.x += mid * sin(th); r.position.y = mix(mid, 1.05 * S, sin(PI * min(1, roll < 0.5 ? roll : roll == 0.5 ? 0.5 : roll))) - mid * cos(th); c.kick = sin(PI * roll) ** 2 } c.fly = max(c.fly, hop) // over on its back, and all the way round
    if (t < 4.2 && (t * 6 | 0) != ((t - dt) * 6 | 0)) sfx.paw(); if (now(4.5)) { sfx.thud(); sfx.mrow() } hero.head.rotation.y = clamp(Math.atan2(-r.position.x, -s.d - r.position.z), -1, 1) * w * (1 - go)
    if (t > 4.6 && t < 5.8) burst(v3.copy(r.position).setY(1 + Math.random() * 3), 2, 3, 2, FIRE)
  }
  if (now(6.05)) { sfx.roar(); burst(v3.set(0, 3 * S, C), 70, 7, 2.4, FIRE) } if (t > 6 && t < 7) p.jaw.rotation.x = 0.9 * ease((t - 6) / 0.12) * (1 - ease((t - 6.8) / 0.2))
}
function dotsBody(c, S, dt) {
  const t = s.t, p = boss, r = p.root, h = p.head, C = -boss.d, now = T => t >= T && t - dt < T, q = clamp((t - 0.5) / 0.45), leap = sin(PI * q), on = ease(q) * (1 - ease((t - 1.22) / 0.35)), blown = sin(PI * clamp((t - 1.22) / 0.45))
  if (t < 3.35) {
    c.crouch = ease(t / 0.2) * (1 - ease((t - 0.45) / 0.08)); c.fly = leap; r.position.z += on * 1.5 * S; r.position.y += leap * 3 + on * 0.5 * S * (1 + (t > 0.95) * sin(t * 40) * 0.12) + blown * 2.2; r.rotation.x = -blown * 0.7; r.rotation.y = 0
    const yawn = ease((t - 1.85) / 0.25) * (1 - ease((t - 2.4) / 0.2)); c.crouch = max(c.crouch, yawn); c.curl = ease((t - 2.5) / 0.5); p.lids.visible = (yawn > 0.5 || t > 2.55) && t < 3.2; h.rotation.x = p.headX - yawn * 0.5; p.jaw.rotation.x = 0.1 + yawn * 0.95; r.rotation.y = c.curl * 0.9
    c.fill = 1 - ease((t - 2.95) / 0.38); p.fires.forEach(f => f.scale.setScalar(max(0.001, 1 - ease((t - 1.25) / 0.4)))) // its fire goes out
    if (now(0.5)) sfx.dodge(false); if (now(1.85)) sfx.yawn(); if (now(2.9)) leaves.forEach(f => { f.l = min(f.l, 0.4) }); if (now(1.67)) sfx.thud()
  } else {
    const d = clamp((t - 5.68) / 0.5), e = ease(d); p.uDot.value = clamp((t - 3.5) / 1.5) * (1 - ease((t - 5.1) / 0.55)); /* the outline is only for the sky */ c.fill = ease((t - 5.05) / 0.4); r.scale.multiplyScalar(mix(1.2, 1, e)); r.position.set(0, mix(4.6, 0, e) + sin(PI * d) * 2.2, mix(C - 8, C, e)); r.rotation.set(0, 0.95 * (1 - e), 0); c.fly = sin(PI * d); c.crouch = ease((t - 5.45) / 0.15) * (1 - ease(d * 6)); if (p.orbit) p.orbit.scale.setScalar(max(0.001, ease((t - 6.2) / 0.5)))
    for (let i = 0; i < 8; i++) if (now(3.52 + i * 0.19)) sfx.leap(i); if (now(5.05)) sfx.shing(); if (now(5.68)) sfx.dodge(false); if (now(6.18)) { sfx.thud(); burst(v3.set(0, 0.6, C), 70, 7, 2, GLEAM) } if (now(6.4)) sfx.roar(); if (t > 6.35 && t < 7.2) p.jaw.rotation.x = 0.9 * ease((t - 6.35) / 0.12) * (1 - ease((t - 7) / 0.2))
  }
}
function toybox(dt) { // the sun, and everything that flies about
  const lion = boss?.kind == 'lion' && !map, on = lion && !boss.friend, spec = on && turning(), t = s.t, now = T => t >= T && t - dt < T, b = on && game.foe() && s.mode == 'beat' && boss.hot ? s.beat : null, S = lion ? boss.root.scale.x : 1, C = lion ? -boss.d : 0, R = 0.85, bt = b ? b.t : 9, was = b ? wasToy : 9, at_ = T => was < T && bt >= T; wasToy = b && bt < WIND + 3 ? bt : -1
  cosmos.uT.value = clock; cosmos.uH.value = gl.domElement.height; toy.visible = lion; toy.rays.visible = false; swarm.visible = claw.visible = false; for (const o of blares) o.visible = false
  const night_ = on && s.phase == 2 && !(spec && t < 1.25); dusk += ((night_ ? 1 : 0) - dusk) * (1 - exp(-3 * dt)); if (dusk > 0.005) { hemi.intensity *= 1 - 0.4 * dusk; sun.intensity *= 1 - 0.7 * dusk }
  const T = toy.position, thread = () => { if (lastSt.distanceTo(T) > 0.55) { const k = stitches[nextSt++ % STITCH]; if (lastSt.distanceTo(T) < 2) { k.a = lastSt.clone().setY(0.08); k.b = T.clone().setY(0.08); k.l = 5 } lastSt.copy(T) } }, spinBy = (x, z) => { toy.core.rotation.x += z / R; toy.core.rotation.z -= x / R }
  if (lion) { rim3.copy(T)
    const home = catA.set(boss.root.position.x + 1.25 * S + sin(clock * 1.7) * 0.5, R, boss.root.position.z + 1.35 * S)
    if (!on) { const u = t - 0.9, g = boss.root.position; toy.visible = s.mode != 'win' || u > 0; const k = clamp(u / 0.6), hop = u < 0.6 ? 16 * (1 - k * k) : abs(sin((u - 0.6) * PI / 0.55)) * 3.2 * exp(-(u - 0.6) * 1.1); T.set(g.x - 1.25 + sin(clock * 3) * 0.12, 0.5 + (s.mode == 'win' ? hop : 0), g.z + 1); toy.scale.setScalar(0.5); if (s.mode == 'win') { for (let i = 0; i < 4; i++) if (now(1.5 + i * 0.55)) sfx.boing(4 - i); if (now(3)) sfx.purr() } } // back up it bounces
    else if (spec?.yarn) {
      const far = ease(t / 0.9), hitY = 4.6 + 2.35 * S; toy.rays.visible = t < 1.96; toy.scale.setScalar(mix(2.6, 1.3, far) * (t < 1.96 ? 1 : mix(1, R / 1.3, ease((t - 1.96) / 0.5))))
      if (t < 1.96) T.set(mix(HANG[0], 0.8, far), mix(HANG[1], hitY + 0.6 + sin(t * 3) * 0.3, far) + sin(PI * clamp((t - 1.1) / 0.4)) * 0.9, mix(C + HANG[2], C + 1.2 + 1.5 * S, far)) // hops out of reach the first time
      else if (t < 2.55) { const q = (t - 1.96) / 0.59, a = lapAt(2.55); T.set(mix(0.8, sin(a) * LAP, q), mix(hitY + 0.6, R, q * q), mix(C + 1.2 + 1.5 * S, C + cos(a) * LAP, q)); lastSt.copy(T) }
      else if (t < 4.45) { const a = lapAt(t); T.set(sin(a) * LAP, R + abs(sin((t - 2.55) * 7)) * 0.9 * (1 - ease((t - 2.55) / 1.2)), C + cos(a) * LAP); thread() }
      else if (t < 5.8) { const g = boss.root, hug = ease((t - 4.45) / 0.3); g.updateMatrixWorld(true); boss.body.localToWorld(catB.set(0, 0.75, 0.1)); T.lerp(catB, t > 4.75 ? 1 : 1 - exp(-14 * dt)); toy.scale.setScalar(R * (1 + 0.5 * hug)); toy.halo.scale.setScalar(5.5 + 5 * hug * sin(PI * clamp((t - 4.5) / 1.3))) }
      else { const q = clamp((t - 5.8) / 0.75); if (now(5.8)) catB.copy(T); T.lerpVectors(catB, home, q); T.y += sin(PI * q) * 5; toy.scale.setScalar(mix(R * 1.5, R, q)); toy.halo.scale.setScalar(5.5) }
      if (now(1.96)) { sfx.bat(); burst(T, 40, 5, 2, FIRE); sky.look(s.region, 0.3, 1) } if (now(2.55)) { sfx.thud(); burst(v3.copy(T).setY(0.4), 30, 5, 1.8, FIRE) } if (now(4.8)) sky.look(s.region, 0.6, 1.05); if (now(6.55)) sfx.boing(1)
      dir3.subVectors(T, rim3); if (t > 2.5 && t < 4.5) spinBy(dir3.x, dir3.z); else toy.core.rotation.y += dt * 1.5
    } else if (spec?.dots) {
      const flat = ease((t - 0.93) / 0.06) * (0.5 + 0.12 * sin(t * 34)), fat = ease((t - 1.02) / 0.2) * 0.5; toy.visible = t < 1.24; T.lerp(catB.set(0, R * (1 - flat * 0.6), C + 2.1 * S), 1 - exp(-12 * dt)); toy.scale.set(R * (1 + flat * 0.7 + fat), R * (1 - flat + fat * 0.4), R * (1 + flat * 0.7 + fat)); if (now(0.94)) sfx.boing(0)
      if (now(1.24)) { sfx.pop(); sfx.choo(false); burst(v3.copy(T).setY(1.2), 120, 9, 2.6, FIRE); for (let i = 0; i < 26; i++) { const k = stitches[nextSt++ % STITCH], a = i * 2.4, d = 1.2 + i * 0.17; k.a = new Vec(T.x + sin(a) * d, 0.08, T.z + cos(a) * d); k.b = new Vec(T.x + sin(a + 0.5) * (d + 0.7), 0.08, T.z + cos(a + 0.5) * (d + 0.7)); k.l = 3 } sky.look(1, 0, 0.6); sky.fog.near = 34; sky.fog.far = 210 }
      if (t > 2.95 && t < 3.95) flock((t - 2.95) / 1, catA.set(0, 0, C), catB.set(0, 4.6, C - 8), S)
    } else if (s.phase == 0) { toy.rays.visible = true; toy.scale.setScalar(2.6); toy.halo.scale.setScalar(5.5); T.set(HANG[0], HANG[1] + sin(clock * 0.8) * 0.4, C + HANG[2]); toy.core.rotation.y += dt * 0.3; toy.rays.rotation.z = clock * 0.25 }
    else if (s.phase == 2) toy.visible = false
    else { toy.scale.setScalar(R); const ez = -s.d - (b?.lands ? 0.3 : 2)
      if (b?.atk == 'slam' && bt < WIND + 0.55) { // up it goes, smack, right at the knight, and it bounces back
        const TOP = catB.set(0, 2.9 * S, boss.root.position.z + 1.5 * S)
        if (bt < 0.45) { const q = bt / 0.45; T.lerp(TOP, 1 - exp(-11 * dt)); T.y += sin(PI * q) * 0.02 } else if (bt < WIND - 0.42) T.lerp(TOP.setY(TOP.y + sin((bt - 0.45) * 8) * 0.3), 1 - exp(-16 * dt)); else if (bt < WIND) { const q = (bt - WIND + 0.42) / 0.42; T.set(0, mix(TOP.y, 0.8, q) + sin(PI * q) * 0.8, mix(TOP.z, ez, q)); burst(T, 2, 1.5, 1.6, FIRE) } else { const q = (bt - WIND) / 0.55; T.lerpVectors(rim3.set(0, 0.8, ez), home, q); T.y = R + abs(sin(q * PI * 1.5)) * 2.4 * (1 - q * 0.6); rim3.copy(T) }
        if (at_(WIND - 0.42)) { sfx.bat(); burst(T, 20, 4, 1.8, FIRE) } if (at_(WIND)) { sfx.boing(0); burst(v3.copy(T).setY(0.5), 40, 6, 2, FIRE) } toy.core.rotation.x += dt * 14
      } else { T.lerp(home, 1 - exp(-7 * dt)); spinBy(T.x - rim3.x, T.z - rim3.z) }
      if (b?.atk == 'charge') { if (at_(0.38)) sfx.roar(); boss.root.updateMatrixWorld(true); boss.jaw.localToWorld(from.set(0, 0, 0.8)); blares.forEach((o, i) => { const q = (bt - 0.42 - i * 0.14) / 0.5; if (!(o.visible = q > 0 && q < 1)) return; o.position.set(mix(from.x, 0, q), mix(from.y, 1.2, q), mix(from.z, ez + (2 - i) * 0.3, q)); o.lookAt(0, 1.2, -s.d + 3); o.scale.setScalar(mix(0.4, 1.9, q)); o.material.opacity = 0.9 * min(1, (1 - q) * 4); o.rotation.z += clock * 5; if (Math.random() < 0.5) burst(o.position, 1, 2, 1.7, FIRE) }); if (at_(WIND)) burst(v3.set(0, 1, ez), 30, 5, 2, FIRE) }
    }
    // the night sky joins in
    if (on && s.phase == 2 && !spec) { const z = -s.d - (b?.lands ? 0.2 : 2.1), k = way(); const m = marks[2]
      if (b?.atk == 'charge') { const q = ease((bt - 0.12) / 0.45), hit = clamp((bt - WIND + 0.26) / 0.26), off = ease((bt - WIND - 0.18) / 0.3); claw.visible = q > 0 && off < 1; claw.own.uFill.value = min(ease((bt - 0.12) / 0.3), 1 - off); claw.position.set(k * 3 * (1 - hit * hit) + sin(bt * 9) * 0.25 * (1 - hit), mix(mix(17, 8.5, q), 0, hit * hit) + off * 5, z - 0.6 - 2.5 * (1 - hit)); claw.rotation.set(-0.45 * (1 - hit), 0, k * -0.35 * (1 - hit)); claw.scale.setScalar(1.15)
        if (m.visible = bt > 0.15 && bt < WIND) { m.position.set(0, 0.12, z); m.scale.setScalar(mix(3.4, 1.5, ease((bt - 0.15) / (WIND - 0.15)))); m.material.opacity = 0.8 } if (at_(0.12)) sfx.shing(); if (at_(WIND)) { b.lands || smash(v3.set(0, 0, z)); sfx.thud(); burst(v3.set(0, 0.5, z), 50, 7, 2, GLEAM) } }
      if (b?.atk == 'slam') { flock((bt - 0.1) / 0.66, catA.copy(boss.root.position).set(boss.x || 0, 0, -boss.d), catB.set(k * (cam.aspect < 0.8 ? 5 : 8), 0, -s.d - 4.5), S); if (at_(0.1)) sfx.shing(); if (at_(0.72)) sfx.mrow(); if (at_(WIND)) { sfx.thud(); burst(v3.set(0, 0.5, z), 30, 5, 1.8, GLEAM) } }
      if (b?.atk == 'orb' && at_(0.05)) sfx.roar()
    }
    if (!on && s.mode == 'win' && t > 0.6 && t < 2.4) flock((t - 0.6) / 1.8, catA.copy(boss.root.position).setY(0), catB.set(0, 26, C - 16), S * 1.6); if (!on && s.mode == 'win' && now(0.6)) { boss.root.localToWorld(v3.set(0, 2, 0)); burst(v3, 70, 7, 2, GLEAM); sfx.shing() }
  }
  falling.forEach((g, i) => { // shooting stars. The first one is for the knight
    const hot = b?.atk == 'orb' && s.phase == 2, TT = i ? WIND - 0.3 + i * 0.09 : WIND, q = (bt - TT + 0.5) / 0.5; if (!(g.visible = g.tail.visible = hot && q > 0 && q < 1)) { if (hot && at_(TT)) { burst(v3.copy(g.at).setY(0.4), i ? 9 : 34, i ? 3.5 : 6, 1.7, GLEAM); sfx.leap(i) } return }
    i ? g.at.set(sin(i * 2.4) * (2.2 + i * 0.3), 0.3, -s.d - 1.6 + cos(i * 2.4) * (2 + i * 0.25)) : g.at.set(0, 0.8, -s.d - (b.lands ? 0.2 : 2.1)); g.position.set(g.at.x + (1 - q) * 5, g.at.y + (1 - q) * 15, g.at.z - (1 - q) * 3); g.rotation.z = bt * 9 + i; g.scale.setScalar(i ? 0.9 : 1.5); g.tail.position.copy(g.position); g.tail.scale.setScalar(i ? 0.8 : 1.3)
  })
  let any = false; stitches.forEach((k, i) => { k.l -= dt; if (k.l > 0 && k.a) { any = true; dir3.subVectors(k.b, k.a); q0.position.addVectors(k.a, k.b).multiplyScalar(0.5); q0.quaternion.setFromUnitVectors(upY, dir3.clone().normalize()); q0.scale.set(min(1, k.l), dir3.length() * 1.15, min(1, k.l)) } else q0.scale.setScalar(0); q0.updateMatrix(); wool.setMatrixAt(i, q0.matrix) }); if (wool.visible = any) wool.instanceMatrix.needsUpdate = true
}
// The Shadow King is only a shadow. He slides along the ground as one, puts out the lights, makes shadow puppets of everybody we beat, and wraps himself in the golden tree. And then we meet who was casting it.
const flatKing = kingShadow(), kid = tinyKing(), gift = new T.Group(), VIOLET = ['#a838ff', '#e070ff', '#5a1fd0'].map(c => new T.Color(c)), AURUM = ['#ffd257', '#fff0b0', '#e89a1e'].map(c => new T.Color(c)); add(gift, 'ball', mat('#ffb03c', 1.6), [0, 0, 0], 0.12); gift.add(glow('#ffa53a', 2, 0.9)); scene.add(flatKing, kid, gift)
const PYRE = 40, pyre = new T.InstancedMesh(geos.flame, new T.MeshBasicMaterial({ toneMapped: false }), PYRE), fires = { x: 0, z: 0, S: 1, k: 0 }; pyre.frustumCulled = false; for (let i = 0; i < PYRE; i++) pyre.setColorAt(i, VIOLET[i % 3]); scene.add(pyre)
const peek = [-1, 1].map(k => { const o = glow('#e58cff', 1, 0); const e = new T.Mesh(new T.CircleGeometry(1, 20), new T.MeshBasicMaterial({ color: '#ffd9ff', transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); e.renderOrder = 7; o.renderOrder = 6; o.material.depthTest = false; e.k = k; e.halo = o; scene.add(e, o); return e }) // two eyes in the dark
const rays = Array.from({ length: 5 }, () => { const o = new T.Mesh(new T.CylinderGeometry(1.2, 0.12, 1, 14, 1, true).translate(0, 0.5, 0), fxMat('#ffd27a')), g = glow('#ffc45a', 1.8, 0); o.visible = false; o.spark = g; scene.add(o, g); return o }) // the friends' lights
const mother = root([[0, -1, -52], [5, 1.6, -34], [-3.4, 0.5, -20], [2.4, 0.9, -11], [0.2, 0.3, -4.2]], 1.15, 0.35, 60), cocoon = [0, 1, 2, 3, 4].map(i => { const n = 26, o = root(Array.from({ length: n }, (_, j) => { const q = j / (n - 1), a = i * 1.257 + q * 9 * (i % 2 ? -1 : 1), r = (1 - q ** 3) * (1.15 + 0.25 * sin(q * 9 + i)) + 0.05; return [sin(a) * r, q * 4.3 - 0.1, cos(a) * r] }), 0.2, 0.4, 90); scene.add(o); return o }), beads = Array.from({ length: 9 }, () => { const o = glow('#ffd76a', 3, 0); scene.add(o); return o }); scene.add(mother)
const arms_ = [0, 1, 2].map(() => { const g = rootArm(); g.visible = false; scene.add(g); return g }), blades = Array.from({ length: 8 }, () => { const g = leafBlade(); g.visible = false; scene.add(g); return g })
const lampK = glow('#ffd76a', 1, 0); lampK.material.depthTest = false; lampK.renderOrder = 4; scene.add(lampK); let acted = -1, actor = 4, stageT = -1, gloom2 = 0, wasLit = 99
const KP = new T.Vector3(), kingTo = new T.Vector3()
function kingBody(b, dt, S, won) { // flat: how much he is only a shadow on the ground
  const p = boss, r = p.root, h = p.head, spec = won ? null : turning(), t = s.t, C = -boss.d, w = b?.st == 'wind' ? b.t : -1, now = T => t >= T && t - dt < T; let flat = 0, sz = 1, flame = 1, puddle = 1, head = 0; r.rotation.z = 0; flatKing.visible = false; KP.copy(r.position)
  p.legs.forEach(l => lean(l.foot, 'x', clamp(-l.rotation.x - l.low.rotation.x - r.rotation.x, -0.9, 0.9), dt, 20))
  { const q = p.sheet.geometry.attributes.position, a = p.rest, wind_ = abs(p.fwd || 0) * 0.16 + (p.steps || 0) * 0.3 + (s.phase == 1) * 0.35; for (let i = 0; i < q.count; i++) { const x = a[i * 3], y = a[i * 3 + 1], z = a[i * 3 + 2], d = min(1, -y / 3.3), k = d * d; q.setXYZ(i, x * (1 + 0.1 * k * sin(clock * 1.9 + y * 2)), y + k * wind_ * 0.5, z - k * (0.1 + wind_) - k * 0.24 * sin(clock * 2.7 + d * 4.5 + x * 1.6)) } q.needsUpdate = true } // the cape blows about
  if (won) { if (s.mode == 'win' && t < 0.55) { r.position.set(sin(t * 60) * 0.09, 0, C); r.rotation.y = 0; r.scale.setScalar(p.big * (1 + 2.7 * GROW)) } else r.visible = false; return }
  if (spec?.snuff) {
    if (t < 2.4) { h.rotation.y = sin(t * 2.4) * 0.7; h.rotation.x = p.headX - 0.3 } r.position.set(0, 0, C); KP.set(0, 0, C); flat = ease((t - 2.4) / 0.35) * (1 - ease((t - 4.15) / 0.45)); puddle = 1 + 3 * ease((t - 2.6) / 0.5); r.rotation.y = (1 - ease((t - 4.1) / 0.8)) * (t > 4.1) * 2 * PI
    if (t > 5.1) h.rotation.x = p.headX - 0.35 * ease((t - 5.1) / 0.3) * (1 - ease((t - 6.5) / 0.4)); if (now(5.3)) sfx.laugh()
  } else if (spec?.grab) {
    const lit = ease((t - 1.6) / 0.25), small = ease((t - 1.8) / 0.95), run = ease((t - 3.1) / 0.55), back = ease((t - 4.95) / 0.5), big = ease((t - 4.95) / 0.75); sz = mix(1, 0.36, small * (1 - big)); flame = 1 - ease((t - 1.6) / 1)
    r.position.set(lit * (1 - ease((t - 2.6) / 0.1)) * sin(t * 44) * 0.08, sin(PI * run) * 1.9 + 0.25 * run * (1 - back), C - 3.9 * run * (1 - back)); if (t > 2.65 && t < 3.1) { h.rotation.y = sin((t - 2.65) * 14) * 1.1; r.position.y += abs(sin(t * 14)) * 0.3 } r.rotation.y = PI * ease((t - 3.05) / 0.2) * (1 - back)
    for (let i = 0; i < 4; i++) if (now(1.85 + i * 0.22)) sfx.eek(i); if (now(2.75)) sfx.whimper(); if (now(3.12)) sfx.dodge(false); if (now(6.15)) sfx.roar()
  } else if (p.hot == 'melt') { // sinks into the ground, slides past us, comes up at our side and strikes; then the same way home
    const X = cam.aspect < 0.8 ? -2 : -4, Z = -s.d - 0.4, q = w < 1 ? ease((w - 0.14) / 0.46) : 1 - ease((w - 1.36) / 0.14), u = 1 - q, bx = -7, bz = -s.d - 5; flat = max(ease(w / 0.18) * (1 - ease((w - 0.58) / 0.2)), ease((w - 1.27) / 0.1) * (1 - ease((w - 1.47) / 0.12)))
    const at_ = (q, o) => o.set((1 - q) ** 2 * (boss.x || 0) + 2 * q * (1 - q) * bx + q * q * X, 0, (1 - q) ** 2 * C + 2 * q * (1 - q) * bz + q * q * Z); at_(q, KP); at_(min(1, q + 0.05), kingTo); head = q > 0.97 ? Math.atan2(-X, -s.d - Z) : Math.atan2(kingTo.x - KP.x, kingTo.z - KP.z); r.position.copy(KP); r.rotation.y = q > 0.5 ? Math.atan2(-X, -s.d - Z) : 0
    if (w - dt <= 0.02 && w > 0.02) sfx.slink(); if (w >= 0.6 && w - dt < 0.6) { sfx.whoosh(); burst(v3.copy(KP).setY(0.4), 26, 4, 1.8, VIOLET) }
  } else if (p.hot == 'puppet') { const o = ease(w / 0.4) * (1 - ease((w - 1.5) / 0.4)); r.position.x += -way() * 3 * o; r.position.y = 0; r.position.z = mix(r.position.z, C - 1.5, o); h.rotation.x = p.headX - 0.2 * o }
  for (const f of p.fires) if (flame < 1) f.scale.setScalar(max(0.001, flame))
  const k = S * sz; r.scale.set(k * (1 + flat * 0.3), k * max(0.015, 1 - flat), k * (1 + flat * 0.3)); if (flat > 0.97) r.visible = false
  if (flat > 0.02) { flatKing.visible = true; flatKing.position.copy(KP).setY(0.13); flatKing.rotation.y = head; flatKing.scale.setScalar(S * puddle * mix(0.6, 1, flat)); if (puddle > 1) flatKing.position.z -= 2.4 * S * (puddle - 1); flatKing.skin.opacity = 0.92 * flat; for (const o of flatKing.eyes) o.opacity = flat * (puddle > 1 ? 0 : 1) }
}
function throne(dt) { // his lights, puppets, roots and leaves
  const king = boss?.kind == 'king' && !map && !!level, on = king && !boss.friend, spec = on ? turning() : null, t = s.t, now = T => t >= T && t - dt < T, foe = on && game.foe(), b = foe && s.mode == 'beat' && s.beat?.st == 'wind' && boss.hot ? s.beat : null, w = b ? b.t : -1, was = stageT < w ? stageT : -1, hit = T => was < T && w >= T, C = king ? -boss.d : 0, tz = -s.d - (b?.lands ? 0.3 : 2.1), S = king ? boss.big : 1; stageT = w
  pyre.visible = kid.visible = gift.visible = mother.visible = false; for (const o of [...peek, ...rays, ...cocoon, ...arms_, ...blades]) o.visible = false; for (const o of peek) o.halo.material.opacity = 0; for (const o of rays) o.spark.material.opacity = 0; for (const o of beads) o.material.opacity = 0; cast.forEach(f => { f.root.visible = false }); if (!king) { flatKing.visible = false; sky.gone = 0; return }
  const winT = s.mode == 'win' ? t : on ? -1 : 99, party = winT > 3.3; fires.k = 0; let black = 0
  // the lights of the city: gold, then out one by one, then violet; dark while he has all the gold; and then all of them
  const lit = party ? clamp((winT - 3.3) / 1.6) : !on ? 0 : spec?.snuff ? (t < 4.2 ? 1 - clamp((t - 0.65) / 1.75) : clamp((t - 4.3) / 0.5)) : spec?.grab ? 1 - clamp((t - 1.5) / 1.6) : s.phase == 2 ? 0 : 1, n = level.lights(lit, on && (s.phase == 1 || spec?.grab) && !(spec?.snuff && t < 4.2) ? '#b04cff' : '#ffc45a')
  if (spec?.snuff && n < wasLit && t < 2.5 && (n % 3 == 0)) sfx.snuff(16 - min(16, n)); wasLit = n; { const q = clamp((winT - 3.3) / 1.7); sky.gone = s.phase < 2 ? 0 : party ? max(0, 1 - ease(q) - 0.1 * sin(PI * q) * q) : spec ? ease((t - 3.7) / 1.25) : 1 } sky.tree(party ? 1 : s.phase == 2 && !(spec && t < 4.9) ? -0.6 : spec?.snuff && t > 0.8 && t < 4.2 ? -0.6 : 0.5, true)
  const dim = !on ? 0.35 * !party : spec?.snuff ? mix(0.15, 0.75, ease((t - 0.6) / 1.8)) : s.phase == 1 ? 0.5 : s.phase == 2 ? (spec && t > 3.9 && t < 5 ? 0.6 : 0.32) : 0.15; gloom2 += (dim - gloom2) * (1 - exp(-3 * dt)); hemi.intensity *= 1 - 0.7 * gloom2; sun.intensity *= 1 - 0.85 * gloom2
  if (spec?.snuff) {
    black = ease((t - 2.5) / 0.4) * (1 - ease((t - 4.15) / 0.35)); if (now(2.4)) sfx.slink(); if (now(4.12)) { sfx.whoosh(); sfx.lava(); sky.look(5, 0, 0.75); burst(v3.set(0, 1, C), 90, 9, 2.6, VIOLET) } fires.x = 0; fires.z = C; fires.S = S * 1.5; fires.k = ease((t - 4.08) / 0.2) * (1 - ease((t - 5) / 0.7)); aura.material.opacity *= 1 - black
    if (black > 0.001) { night.visible = true; const u = night.material.uniforms; u.k.value = black; u.c.value.setRGB(0.006, 0.002, 0.016); hero.root.getWorldPosition(v3); v3.y += 0.9; u.r.value = min(0.5, 5 / v3.distanceTo(cam.position)); v3.project(cam); u.at.value.set(v3.x, v3.y, cam.aspect) }
    const open_ = ease((t - 3) / 0.22) * (abs(t - 3.45) < 0.06 ? 0.1 : 1) * (1 - ease((t - 4.2) / 0.15)); for (const e of peek) if (e.visible = open_ > 0.01) { const big = 0.5 + 0.35 * ease((t - 3.6) / 0.4); e.position.set(0, 6.1, C + 1.5); e.quaternion.copy(cam.quaternion); e.translateX(e.k * 1.15); e.scale.set(big, big * open_ * mix(1, 0.62, ease((t - 3.75) / 0.2)), 1); e.halo.position.copy(e.position); e.halo.scale.setScalar(3.4 * big); e.halo.material.opacity = 0.6 * open_ } if (now(3)) sfx.eek(0)
  }
  if (spec?.grab) {
    if (now(0.02)) sky.look(5, 0, 0.65); friends.forEach((f, i) => { if (now(0.8 + i * 0.24)) sfx.leap(i * 1) }) // here they come
    rays.forEach((o, i) => { const f = friends[i]; if (!f || !f.root.visible) return; const q = ease((t - 1.35 - i * 0.07) / 0.3) * (1 - ease((t - 3.2) / 0.4)), g = o.spark; g.position.copy(f.root.position); g.position.y += f.quad ? 2.5 : 3.1; const by = clamp((g.position.distanceTo(cam.position) - 5) / 5); g.material.opacity = 0.9 * by * clamp((t - 0.9 - i * 0.24) / 0.3) * (1 - ease((t - 5) / 0.5)); g.scale.setScalar(1.5 + q); if (q > 0.01) { o.visible = true; o.position.copy(g.position); dir3.set(0, 2.2, C).sub(g.position); o.scale.set(1, dir3.length(), 1); o.quaternion.setFromUnitVectors(upY, dir3.normalize()); o.material.opacity = 0.07 * q * by } }); if (now(1.4)) sfx.aid('moon')
    // he hugs a root of the great tree and drinks: beads of light run down it, and it winds itself around him
    const out = ease((t - 2.75) / 0.45), gone = ease((t - 5) / 0.6), K = boss.root.position, sip = ease((t - 3.6) / 0.2) * (1 - ease((t - 5) / 0.2)); mother.position.set(0, 0, C); mother.grow(0, out * (1 - gone)); if (t > 5.7) mother.visible = false; if (now(2.8) || now(3.75)) sfx.creak(); if (now(3.65)) sfx.gulp()
    beads.forEach((o, i) => { const q = ((t * 0.9 + i / 9) % 1); mother.path.getPointAt(q, o.position); o.position.z += C; o.position.y += 0.6; o.material.opacity = 0.8 * sip; o.scale.setScalar(2.2) })
    const wrap = clamp((t - 3.75) / 0.95), burst_ = ease((t - 5.05) / 0.45), sw = mix(0.8, 1, ease((t - 4.2) / 0.5)) * S * (1 + 0.8 * burst_) * (1 + (t > 4.5 && t < 5.05) * sin(t * 38) * 0.03); cocoon.forEach((o, i) => { o.grow(burst_, min(1, wrap * 1.2 - i * 0.05)); o.position.set(K.x, 0, K.z); o.scale.set(sw, sw * 0.8, sw); o.rotation.y = i * 0.2 + burst_ })
    const L = lampK; L.position.set(K.x, 2.2 * S, K.z + 1); L.scale.setScalar(S * mix(2.4, 8, ease((t - 4.4) / 0.7))); L.material.opacity = 0.6 * ease((t - 4.1) / 0.6) * (1 - ease((t - 5.4) / 0.8))
    if (now(5.05)) { sfx.crack(); sfx.pop(); smash(v3.set(0, 0, C)); chunkMat.color.set('#c98f34'); burst(v3.set(0, 4, C), 110, 10, 2.6, AURUM); sky.look(5, 0, 0.45) }
  } else lampK.material.opacity = 0
  if (b && boss.hot == 'puppet' && cast.length) { // out of the fire at his side comes somebody we know
    if (w < acted || acted < 0) { actor = (actor + 1) % 5; sfx.whoosh() } acted = w
    const f = cast[actor], k = f.kind, side = way(), narrow = cam.aspect < 0.8 ? 0.65 : 1, fly = k == 'dragon', go = clamp((w - 0.55) / (WIND - 0.55)), past = max(0, w - WIND), size = SIZE[k] * (k == 'giant' ? 1.05 : 0.95), reach = k == 'giant' ? 2.6 : k == 'dragon' ? 2 : 1.9, runs = k == 'wolf' || k == 'stag'
    catA.set(side * (k == 'giant' ? 2.6 : 4.4) * narrow, fly ? 3.6 : 0, -s.d - (k == 'giant' ? 5 : 6)); catB.set(0, 0, tz - reach + 0.9); const q = runs ? go : ease(go), p = f.root; f.up = fly ? 1 : 0; f.steps = 0
    actCreature(f, dt, size, { st: 'wind', atk: runs ? 'charge' : 'slam', t: runs ? (go ? WIND : w * 0.8) : w }, 0); p.visible = true; p.position.lerpVectors(catA, catB, q); if (runs) p.position.addScaledVector(dir3.subVectors(catB, catA), past * 1.2); dir3.set(-catA.x, 0, -s.d - catA.z); p.rotation.y = Math.atan2(dir3.x, dir3.z) * (1 - go * 0.4); p.position.y += k == 'lion' ? sin(PI * go) * 2.4 : k == 'giant' ? 0 : fly ? sin(PI * go) * 0.8 + past * 7 : abs(sin(w * 13)) * 0.5 * go
    const u = umbra.uniforms; u.k.value = ease((w - 0.06) / 0.42); u.out_.value = ease((w - WIND - 0.1) / 0.28); u.y0.value = p.position.y - (fly ? 1.5 : 0); u.tall.value = size * (k == 'giant' ? 5 : 4.6); if (u.out_.value > 0.99) p.visible = false
    fires.x = catA.x; fires.z = catA.z; fires.S = size * 1.1; fires.k = ease(w / 0.15) * (1 - ease((w - 0.6) / 0.3)); if (hit(0.5)) k == 'wolf' ? sfx.howl() : k == 'stag' ? sfx.gust(1) : sfx.roar(); if (w > 0.5 && w < WIND + 0.2) burst(v3.copy(p.position).setY(p.position.y + 1.4 * size), 1, 2, 1.6, VIOLET); if (hit(WIND)) { sfx.thud(); burst(v3.set(0, 0.6, tz), 50, 7, 2, VIOLET); if (k == 'giant' && !b.lands) smash(v3.set(0, 0, tz)) }
  } else acted = -1
  if (b && boss.hot == 'roots') { // three roots rear up like snakes, and whip down
    const k = way(), m = marks[2]; arms_.forEach((g, i) => { const a = [0.75, -1.05, -2][i] * k, T0 = WIND + [0, 0.1, 0.18][i], X = [0, -2.4 * k, -2.9 * k][i], Z = [tz, tz - 1.4, tz + 2.2][i], up = ease((w - 0.1 - i * 0.07) / 0.35), down = ease((w - 1.4) / 0.2), q = ease((w - T0 + 0.24) / 0.24), L = 4.9; g.visible = up > 0 && down < 1; g.scale.setScalar(0.88); g.position.set(X + sin(a) * L, -7.2 * (1 - up) - 6 * down, Z - cos(a) * L); g.rotation.y = Math.atan2(X - g.position.x, Z - g.position.z)
      g.joints.forEach((j, n) => { j.rotation.x = mix(-0.07 - 0.03 * n + sin(w * 7 - n * 0.7 + i) * 0.09, n ? 0.21 : 0.98, q); j.rotation.z = sin(w * 5 - n * 0.6 + i * 2) * 0.09 * (1 - q) }); if (hit(0.12 + i * 0.07)) { burst(v3.set(g.position.x, 0.3, g.position.z), 26, 5, 2.4, DUST); i || sfx.rumble() } if (hit(T0)) { sfx.thud(); burst(v3.set(X, 0.4, Z), i ? 16 : 40, i ? 4 : 7, 2, AURUM); if (!i && !b.lands) smash(v3.set(X, 0, Z)) } })
    if (hit(0.3)) sfx.creak(); if (m.visible = w > 0.15 && w < WIND) { m.position.set(0, 0.12, tz); m.scale.setScalar(mix(3, 1.3, ease((w - 0.15) / 1))); m.material.opacity = 0.8 }
  }
  if (b && boss.hot == 'leaves') blades.forEach((g, i) => { // great leaves gather in a ring overhead, turn their points down, and drop
    const a = i * 0.9 + w * 2.2, T0 = i ? WIND - 0.2 + i * 0.055 : WIND, q = clamp((w - T0 + 0.2) / 0.2), A = i * 0.9 + T0 * 2.2, R = i ? 2.7 : 0; g.visible = w > 0.05 && w < WIND + 0.38; const x = q ? sin(A) * R : sin(a) * R, z = (i ? -s.d - 0.6 : tz) + (q ? cos(A) * R : cos(a) * R); g.position.set(x, mix(6.4 + sin(w * 5 + i) * 0.25 + (1 - ease(w / 0.4)) * 3, 1.9, q * q), z); g.rotation.set(0.12 * (1 - q), (q ? A : a) + i, 1.4 * (1 - ease((w - 0.35) / 0.3))); g.scale.setScalar((i ? 1.05 : 1.5) * ease((w - i * 0.02) / 0.3) * (1 - ease((w - 1.45) / 0.12)))
    if (hit(T0)) { sfx.shing(); burst(v3.set(x, 0.3, z), i ? 6 : 34, i ? 3 : 6, 1.7, AURUM) } if (i == 0 && hit(0.1)) sfx.gust(1) })
  if (b == null && foe && s.beat?.st == 'wind' && s.phase == 2 && s.beat.atk == 'sweep' && s.beat.t > 0.8 && s.beat.t < 1.4) burst(v3.set(mix(4, -4, (s.beat.t - 0.8) / 0.6), 1.5, -s.d - 2.5), 4, 4, 2, AURUM) // leaves fly off his branch
  // inside all that armour
  if (!on) {
    if (s.mode == 'win' && now(0.55)) { sfx.crack(); sfx.pop(); smash(v3.set(0, 0, C)); chunkMat.color.set('#e0a52e'); chunks.forEach((c, i) => { const a = i * 2.4; c.r *= 2.2; c.l += 0.5; c.position.set(sin(a) * 2, 2 + i % 5 * 1.6, C + cos(a) * 1.4); c.v.multiplyScalar(1.2); c.v.z = -abs(c.v.z) }); burst(v3.set(0, 5, C), 120, 9, 2.6, AURUM) }
    const end = s.mode != 'win', out = end ? 1 : clamp((t - 0.55) / 0.85), X = s.mode == 'end' ? 2.8 : 1.7, Z = -s.d - 2.3, calm = end ? 1 : ease((t - 3.2) / 0.25), hat = end ? 1 : ease((t - 1.5) / 0.22), fear = end ? 0 : ease((t - 1.8) / 0.2) * (1 - calm), joy = calm * abs(sin(clock * 5.2)) * 0.32; if (!(kid.visible = end || t > 0.55)) return
    kid.scale.setScalar(1.15); kid.position.set(mix(0, X, out) + fear * sin(t * 46) * 0.03, mix(4, 0, out * out) + sin(PI * out) * 2 + joy, mix(C, Z, out)); kid.rotation.set(-out * (1 - out) * 4 * 1.57 - (out < 1) * out * 6.28, end ? sin(clock * 0.5) * 0.4 : Math.atan2(-X, 2.3) * ease((t - 2.2) / 0.3) * (1 - ease((t - 3.6) / 0.4)), 0); kid.body.scale.y = 1 - fear * 0.14 + (out == 1 && t < 1.6 && !end) * -0.2 * sin(PI * clamp((t - 1.4) / 0.2)); kid.head.rotation.x = fear * 0.35 - calm * 0.15; kid.crown.position.y = mix(hat < 1 ? mix(3.2, 0.3, hat * hat) : 0.3, 0.52, calm); kid.crown.visible = end || t > 1.4; kid.crown.rotation.z = mix(0.05, 0.2, calm) + fear * sin(t * 30) * 0.05; kid.mouth.scale.set(0.05 + 0.05 * calm, 0.03 + 0.04 * calm, 0.03)
    kid.arms.forEach((a, i) => { const k = i ? 1 : -1; a.rotation.set(-0.3 - fear * 1.9 - calm * 1.25, 0, k * (0.25 - calm * 0.5) + fear * k * -0.3) }); if (!end) { if (now(1.4)) sfx.plop(1); if (now(1.72)) sfx.shing(); if (now(2)) sfx.whimper(); if (now(3.25)) sfx.win(); if (now(3.3)) { sky.look(5, 1); burst(v3.copy(kid.position).setY(1), 50, 5, 2, AURUM) } if (now(5)) burst(v3.set(0, 7, C), 80, 6, 2.4, AURUM) }
    // the knight's gift: a little ember of his own
    if (gift.visible = end || t > 2.4) { const q = end ? 1 : ease((t - 2.4) / 0.8); hero.ember.getWorldPosition(v3); kid.updateMatrixWorld(true); kid.body.localToWorld(q1.set(0, 0.52, 0.42)); gift.position.lerpVectors(v3, q1, q); gift.position.y += sin(PI * q) * 0.9; gift.scale.setScalar(1 + 0.12 * sin(clock * 4)); if (!end && now(2.4)) sfx.aid('moon') }
  }
  if (pyre.visible = fires.k > 0.01) { for (let i = 0; i < PYRE; i++) { const l = (clock * 1.3 + i * 0.618) % 1, a = i * 1.7 + clock * 2.5, R = fires.S * (0.9 - 0.45 * l) * (0.45 + (i * 0.377 % 1) * 0.75); q0.position.set(fires.x + sin(a) * R, l * fires.S * 4.4, fires.z + cos(a) * R); q0.rotation.set(0, a, 0); const k = fires.k * fires.S * (1.15 - l); q0.scale.set(k * 0.75, k * 1.6, k * 0.75); q0.updateMatrix(); pyre.setMatrixAt(i, q0.matrix) } pyre.instanceMatrix.needsUpdate = true }
}
// One trick each for the mini bosses, in place of one of their plain moves.
const TRICK = { gate: { charge: 'port' }, crab: { slam: 'dig' }, mushroom: { slam: 'bounce' }, troll: { slam: 'roll' }, twins: { charge: 'five' } }
// The Gate Knight throws his own gate up into the sky, drops it on us, and hauls it back in by its chain.
const gate = portcullis(), blot = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: '#0b0a12', transparent: true, depthWrite: false })), LINKS = 24, links = new T.InstancedMesh(geos.hoop, mat('#4a5663'), LINKS), hearth = glow('#ffb84a', 1, 0), landed = new T.Vector3(), belly = new T.Vector3()
links.frustumCulled = false; links.castShadow = true; scene.add(gate, blot, links, hearth); let portT = -1, held = false
function tricks(dt) {
  gate.visible = blot.visible = links.visible = false; hearth.material.opacity = 0
  if (boss?.kind != 'gate') { portT = -1; return }
  const p = boss, port = p.port, S = p.root.scale.x, b = s.beat, was = portT; port.position.y = p.portY ??= port.position.y; port.visible = true; p.head.rotation.x = p.headX || 0; p.body.rotation.x = 0
  if (!game.foe() || p.friend || s.mode != 'beat') { portT = -1; return }
  if (p.hot == 'port') { portT = b.t; held = b.lands; if (portT < WIND) landed.set(0, 0, -s.d - (held ? 0.3 : 2.1)) } else if (portT >= 0) portT += dt
  if (portT < 0) return
  const t = portT, hit = T => was < T && t >= T || (was > t && t >= T), H = WIND + (held ? 1.4 : 0.55), haul = ease((t - H) / 0.42), G = 2.5
  if (t > H + 0.42) { sfx.clank(2); portT = -1; port.position.y += 0.1; return }
  if (hit(0.02)) sfx.clank(5); if (hit(0.3)) { sfx.whoosh(); sfx.creak() } if (hit(H)) sfx.clank(6)
  p.head.rotation.x -= 0.6 * ease((t - 0.34) / 0.14) * (1 - ease((t - 0.95) / 0.2)); p.body.rotation.x = -0.24 * sin(PI * haul) - 0.12 * ease((t - 0.3) / 0.1) * (1 - ease((t - 0.6) / 0.3)) // looks up after it; leans back to haul
  p.root.position.y += 0.35 * sin(PI * clamp((t - 0.28) / 0.24)) + 0.3 * sin(PI * clamp((t - WIND) / 0.3))
  if (t < 0.3) { port.position.y += 0.4 * ease(t / 0.28) + sin(t * 70) * 0.025; return } // rattles up on its chain
  port.visible = false; p.waist.updateWorldMatrix(true, false); p.waist.localToWorld(belly.copy(port.position)); hearth.position.copy(belly); hearth.position.y += 0.6 * S; hearth.scale.setScalar(3.4 * S); hearth.material.opacity = 0.35
  const up = clamp((t - 0.3) / 0.3), fall = clamp((t - 0.88) / (WIND - 0.88)), o = gate.position; gate.visible = links.visible = true
  if (t < 0.88) { o.lerpVectors(belly, v3.set(landed.x, 13, landed.z), up ** 1.4); gate.rotation.set(0, up * PI, 0); gate.scale.setScalar(mix(S, G, up)) }
  else if (t < WIND) { o.copy(landed).setY(13 * (1 - fall * fall)); gate.rotation.set(0, 0, 0.16 * (1 - fall)); gate.scale.setScalar(G) }
  else { const w = t - WIND; o.lerpVectors(v3.copy(landed).setY(0.12), belly, haul); o.y += sin(PI * haul) * 1.3; gate.rotation.set(sin(w * 26) * 0.2 * exp(-6 * w) - 0.5 * sin(PI * haul), 0, sin(w * 21) * 0.07 * exp(-5 * w)); gate.scale.setScalar(mix(G, S, haul)) }
  if (blot.visible = t < WIND) { blot.position.copy(landed).setY(0.11); const k = ease((t - 0.35) / 0.8); blot.scale.set(mix(0.6, 1.4 * G, k), 1, mix(0.3, 1.1, k)); blot.material.opacity = 0.6 * k; const m = marks[2]; m.visible = true; m.position.copy(landed).setY(0.12); m.scale.setScalar(mix(3.4, 1.9, k)); m.material.opacity = 0.8 * k }
  if (hit(WIND)) { sfx.thud(); sfx.clank(3); if (!held) smash(landed); burst(v3.copy(landed).setY(0.3), 40, 6, 2, DUST) }
  // the chain, link by link
  q1.set(0, 1.5, 0).applyEuler(gate.rotation).multiplyScalar(gate.scale.x).add(o); belly.y += 0.9 * S; const slack = t > WIND ? 0.5 * (1 - haul) * (t > H ? 0 : 1) : 0, L = belly.distanceTo(q1) / LINKS; dir3.subVectors(q1, belly).normalize()
  for (let i = 0; i < LINKS; i++) { const q = (i + 0.5) / LINKS; q0.position.lerpVectors(belly, q1, q); q0.position.y -= sin(PI * q) * slack; q0.quaternion.setFromUnitVectors(upY, dir3); q0.rotateY(i % 2 * PI / 2); q0.scale.set(0.11, max(0.13, L * 0.75), 0.13); q0.updateMatrix(); links.setMatrixAt(i, q0.matrix) } links.instanceMatrix.needsUpdate = true
}
// The Giant Crab shuffles into the ground, comes at us with only its crystals showing, and snaps its huge claw shut from below.
const pincer = bigClaw(), mound = new T.Group(); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.25 + i * 0.09; add(mound, 'rock', i % 3 ? '#7c766a' : '#968f80', [sin(a) * r, 0, cos(a) * r], 0.42 - i * 0.022, [i, i * 2, 0]) } scene.add(pincer, mound); let digT = -1, dug = false
function burrow(dt) {
  pincer.visible = mound.visible = false; if (boss?.kind != 'crab') { digT = -1; return }
  const p = boss, r = p.root, S = r.scale.x, b = s.beat, was = digT; p.body.rotation.z = p.body.rotation.y = 0;
  if (!game.foe() || p.friend || s.mode != 'beat') { digT = -1; return }
  if (p.hot == 'dig') { digT = b.t; dug = b.lands; if (digT < WIND) landed.set(0, 0, -s.d - (dug ? 0.3 : 2.1)) } else if (digT >= 0) digT += dt
  if (digT < 0) return
  const t = digT, hit = T => was < T && t >= T || (was > t && t >= T), hold = WIND + (dug ? 1.3 : 0.6), rise = ease((t - hold) / 0.38), down = ease(t / 0.36), go = ease((t - 0.36) / 0.56), under = ease((t - 0.86) / 0.14)
  if (t > hold + 0.4) { digT = -1; return }
  const home = q1.copy(r.position), wig = sin(t * 44) * (t < 0.4 || rise > 0 ? 1 - rise : 0)
  if (rise > 0) { r.position.y = -3.4 * S * (1 - rise) + 0.7 * sin(PI * clamp((t - hold - 0.12) / 0.28)) } // pops back up where it began
  else { r.position.lerpVectors(home, landed, go); r.position.x += sin(PI * go) * 1.5 * way() + sin(t * 17) * 0.12 * go; r.position.y = (-2.42 * down - 1.1 * under) * S }
  p.body.rotation.z = wig * 0.07; p.body.rotation.y = wig * 0.1
  if (hit(0.03)) sfx.gurgle(); if (hit(0.4)) sfx.slink(); if (hit(hold + 0.05)) { sfx.plop(3); burst(v3.copy(home).setY(0.3), 26, 5, 2, DUST) } if (t < 0.36) burst(v3.copy(r.position).setY(0.3), 2, 4, 1.4, DUST)
  if (t > 0.3 && t < WIND) { // the ground heaves over it
    mound.visible = true; mound.position.copy(r.position).setY(0.02 + 0.06 * sin(t * 40)); mound.rotation.y = t * 5; mound.scale.setScalar(ease((t - 0.3) / 0.12) * (1 + under * 0.5 + (t > 1) * 0.25 * abs(sin(t * 34)))); burst(v3.copy(r.position).setY(0.2), 1, 3, 1.5, DUST)
    const m = marks[2], k = ease((t - 0.5) / 0.5); m.visible = true; m.position.copy(landed).setY(0.12); m.scale.setScalar(mix(3.2, 1.5, k)); m.material.opacity = 0.8 * k
  }
  const up = ease((t - WIND + 0.1) / 0.12), back = ease((t - hold) / 0.25), w = t - WIND
  if (pincer.visible = up > 0 && back < 1) { // wide open on the way up, then snap. And again, twice, to be sure
    const snap_ = w < 0.05 ? 0 : w < 0.13 ? (w - 0.05) / 0.08 : dug && w > 0.32 && w < 0.92 ? abs(cos((w - 0.32) * PI / 0.3)) : 1; pincer.position.copy(landed); pincer.position.y = -4.4 * (1 - up) - 4.4 * back + 0.5 * sin(PI * clamp((w + 0.04) / 0.2)); pincer.rotation.set(0, 0.25 * way() + sin(w * 5) * 0.12, sin(w * 24) * 0.09 * exp(-4 * max(0, w))); pincer.jaws[0].rotation.z = mix(-0.7, 0, snap_); pincer.jaws[1].rotation.z = mix(0.85, 0, snap_)
  }
  if (t >= WIND && back < 1) { mound.visible = true; mound.position.copy(landed).setY(-0.05); mound.scale.setScalar(1.75 * (1 - back)) } // what it broke through
  if (hit(WIND)) { sfx.thud(); burst(v3.copy(landed).setY(0.4), 40, 7, 2, DUST) } for (const T of dug ? [0.12, 0.6, 0.9] : [0.12]) if (hit(WIND + T)) sfx.snap()
}
// The Mushroom King thumps up a mushroom as wide as a trampoline, hops on, goes up out of sight, and comes down on us bottom first. Then he bounces home.
const pad = bouncer(), shade = new T.Mesh(new T.CircleGeometry(0.5, 20).rotateX(-PI / 2), blot.material), SPORES = ['#f2d9a6', '#c23f34', '#ffb648'].map(c => new T.Color(c)); scene.add(pad, shade); let padT = -1, sat = false, padX = 1
function trampoline(dt) {
  pad.visible = shade.visible = false; if (boss?.kind != 'mushroom') { padT = -1; return }
  const p = boss, r = p.root, S = r.scale.x, b = s.beat, was = padT; if (p.friend) { padT = -1; bolt(dt); return }
  if (!game.foe() || s.mode != 'beat') { if (padT >= 0) r.rotation.x = 0; padT = -1; return }
  if (p.hot == 'bounce') { padT = b.t; sat = b.lands; if (was < 0 || was > padT) padX = way(); if (padT < WIND) landed.set(0, 0, -s.d - (sat ? 0.3 : 2.1)) } else if (padT >= 0) padT += dt
  if (padT < 0) return
  const t = padT, hit = T => was < T && t >= T || (was > t && t >= T), H = WIND + (sat ? 1.15 : 0.4), END = H + 0.55, TOP = 1.45, home = q1.copy(r.position), spot = v3.set(innerWidth < innerHeight ? home.x * 0.4 + 0.9 * padX : home.x + 2.5 * padX, 0, home.z + 0.7), arc = q => sin(PI * clamp(q))
  if (t > END) { r.rotation.x = 0; padT = -1; return }
  let sq = 1, spin = 0 // how tall he is, and how far round
  const press = t < 0.44 ? 0 : t < 0.58 ? ease((t - 0.44) / 0.1) : -exp(-5 * (t - 0.58)) * cos((t - 0.58) * 26) * 0.7, up = boing((t - 0.04) / 0.2) * (1 - ease((t - H) / 0.3)), lid = 1 - 0.5 * press
  if (pad.visible = up > 0.01) { pad.position.copy(spot); pad.scale.setScalar(up); pad.top.scale.set(1 + 0.14 * press, lid, 1 + 0.14 * press); pad.top.position.y = 0.75 - 0.3 * press }
  if (t < 0.2) sq = 1 - 0.22 * arc(t / 0.24) // crouches
  else if (t < 0.44) { const q = (t - 0.2) / 0.24; r.position.lerp(spot, q); r.position.y = TOP * q + arc(q) * 1.1; sq = 1 + 0.12 * arc(q) }
  else if (t < 0.58) { r.position.copy(spot).setY(TOP - 0.72 * press); sq = 1 - 0.38 * press }
  else if (t < 0.9) { const q = (t - 0.58) / 0.3; r.position.copy(spot).lerp(landed, clamp(q) * 0.6); r.position.y = 0.73 + 14 * q; sq = 1.22 }
  else if (t < WIND) { const q = (t - 0.9) / (WIND - 0.9); r.position.copy(landed).setY(14 * (1 - q * q) - 0.35 * S * q); spin = -2 * PI * (1 - ease(q)); sq = 1.12 }
  else if (t < H) { const w = t - WIND; r.position.copy(landed).setY(-0.35 * S + (sat ? abs(sin(w * 9)) * 0.5 * exp(-2.6 * w) * (w > 0.12) : 0)); sq = 1 - 0.5 * exp(-7 * w) * cos(w * 22) - 0.25 * ease((w - H + WIND + 0.14) / 0.12) }
  else { const q = (t - H) / 0.55; r.position.lerpVectors(landed, home, ease(q)); r.position.y = arc(q) * 3.4 - 0.35 * S * (1 - q); spin = -2 * PI * ease(q); sq = 1 + 0.15 * arc(q) } // a backflip home
  const c = 1.7 * S * sq; r.rotation.x = spin; r.position.y += c * (1 - cos(spin)); r.position.z -= c * sin(spin); r.scale.set(S / sqrt(sq), S * sq, S / sqrt(sq))
  const sit = ease((t - 0.66) / 0.15) * (1 - ease((t - H) / 0.15)); p.legs.forEach(l => { l.rotation.x = -1.1 * sit })
  if (hit(0.05)) { sfx.pop(); burst(q0.position.copy(spot).setY(0.3), 20, 4, 1.6, DUST) } if (hit(0.44)) sfx.boing(0); if (hit(0.58)) { sfx.boing(5); sfx.whoosh(); burst(q0.position.copy(spot).setY(1.4), 24, 5, 1.8, SPORES) }
  if (t > 0.5 && t < WIND) { const k = ease((t - 0.55) / 0.6), m = marks[2]; shade.visible = true; shade.position.copy(landed).setY(0.11); shade.scale.setScalar(mix(0.6, 3.6, k)); blot.material.opacity = 0.55 * k; m.visible = true; m.position.copy(landed).setY(0.12); m.scale.setScalar(mix(3.4, 2, k)); m.material.opacity = 0.8 * k }
  if (hit(WIND)) { sfx.thud(); sfx.boing(-1); if (!sat) smash(landed); burst(q0.position.copy(landed).setY(0.4), 44, 7, 2, SPORES) } if (hit(H)) sfx.boing(3); if (hit(END - 0.03)) { sfx.plop(0); burst(q0.position.copy(home).setY(0.2), 14, 4, 1.6, DUST) }
}
function bolt(dt) { // beaten, but no friend of ours: he jumps out of his skin and runs off into the woods. We meet him again on the stag
  const p = boss, r = p.root, was = p.ran || 0, t = p.ran = was + dt, now = T => was < T && t >= T, fright = sin(PI * clamp((t - 0.25) / 0.4)), run = clamp((t - 0.8) / 0.3), go = max(0, t - 0.8), back = ease((t - 1.75) / 0.12) * (1 - ease((t - 2.15) / 0.12)), step = go * 21
  if (!(r.visible = t < 3.4)) return
  r.scale.setScalar(p.big * mix(1, 0.62, ease(t / 0.5)) * (1 - ease((t - 3) / 0.4))); r.scale.y *= 1 + 0.25 * fright
  r.position.set((p.x || 0) + go * 4.3, fright * 1.3 + abs(sin(step / 2)) * 0.4 * run, -p.d - go * 4.6); r.rotation.set(0.22 * run, mix(0, 2.4, ease((t - 0.65) / 0.2)) - 2 * back, sin(step / 2) * 0.16 * run) // one look over his shoulder
  p.legs.forEach((l, i) => { l.rotation.x = sin(step / 2 + i * PI) * 0.9 * run }); p.armL.rotation.x = -2.5 * max(fright, run) + sin(step) * 0.4 * run; p.armR.rotation.x = -2.5 * max(fright, run) - sin(step) * 0.4 * run
  if (now(0.27)) sfx.yip(4); if (now(1.75)) sfx.yip(2); for (let i = 0; i < 9; i++) if (now(0.9 + i * 0.28)) { sfx.plop(i % 2 * 2); burst(q0.position.copy(r.position).setY(0.2), 6, 2.5, 1.3, i % 2 ? SPORES : DUST) }
}
// The Ice Troll tucks himself in, rolls back for a run-up, and comes at us as a snowball, bigger and bigger. It bursts, and there he sits, dizzy, with snow on his head.
const orbSnow = snowball(), hat = new T.Group(); add(hat, 'ball', '#f2f8fc', [0, 0, 0], [0.62, 0.34, 0.55]); add(hat, 'ball', '#f2f8fc', [0.12, 0.26, 0], [0.34, 0.24, 0.32]); scene.add(orbSnow, hat); let rollT = -1, bowled = false, rolled = 0, rollZ = 0
function tumble(dt) {
  orbSnow.visible = hat.visible = false; if (boss?.kind != 'troll') { rollT = -1; return }
  const p = boss, r = p.root, S = r.scale.x, b = s.beat, was = rollT
  if (!game.foe() || p.friend || s.mode != 'beat') { if (rollT >= 0) { r.rotation.x = r.rotation.z = p.head.rotation.z = 0; p.legs.forEach(l => { l.rotation.z = 0 }) } rollT = -1; return }
  if (p.hot == 'roll') { rollT = b.t; bowled = b.lands; if (was < 0 || was > rollT) { rolled = 0; rollZ = r.position.z } if (rollT < WIND) landed.set(0, 0, -s.d - (bowled ? 1.2 : 2.7)) } else if (rollT >= 0) rollT += dt
  if (rollT < 0) return
  const t = rollT, hit = T => was < T && t >= T || (was > t && t >= T), H = WIND + (bowled ? 1.35 : 0.6), END = H + 0.42, home = q1.copy(r.position)
  if (t > END) { r.rotation.x = r.rotation.z = 0; rollT = -1; return }
  if (hit(0.03)) sfx.yip(0); if (hit(0.3)) sfx.roll()
  if (t < WIND) {
    const tuck = ease((t - 0.04) / 0.2), back = ease((t - 0.18) / 0.34), go = clamp((t - 0.5) / (WIND - 0.5)) ** 1.7, R = mix(0.95, 2.15, clamp((t - 0.3) / (WIND - 0.3)) ** 1.3), o = orbSnow.position
    o.copy(home); o.z -= 3.4 * back; o.lerp(landed, go); o.x += sin(PI * go) * 0.9 * way(); o.y = R * 0.94 + 0.5 * sin(PI * clamp(t / 0.24)) + abs(sin(t * 15)) * 0.22 * go
    rolled += (o.z - rollZ) / R; rollZ = o.z; const k = mix(1, (R + 0.3) / (2.05 * S), tuck), c = 1.75 * S * k, a = rolled + 1.1 * tuck
    orbSnow.visible = tuck > 0.4; orbSnow.scale.setScalar(R * clamp((tuck - 0.35) / 0.65)); orbSnow.rotation.x = a
    r.scale.setScalar(S * k); r.rotation.x = a * tuck; r.rotation.y *= 1 - tuck; r.position.copy(home).lerp(v3.set(o.x, o.y - c * cos(a), o.z - c * sin(a)), tuck); p.legs.forEach(l => { l.rotation.x = -1.2 * tuck }) // his feet and his horns stick out
    if (t > 0.3) { burst(v3.set(o.x, 0.2, o.z - R * 0.4), 2, 3 + 3 * go, 1.6, FROST); const m = marks[2], q = ease((t - 0.5) / 0.45); m.visible = true; m.position.copy(landed).setY(0.12); m.scale.setScalar(mix(3.6, 2.3, q)); m.material.opacity = 0.8 * q }
    return
  }
  const w = t - WIND, shake = ease((t - H + 0.36) / 0.06) * (1 - ease((t - H) / 0.08)), q = clamp((t - H) / 0.42), dizzy = (1 - ease((t - H + 0.36) / 0.1)) * ease(w / 0.15), sit = 1 - ease((t - H) / 0.12)
  r.position.lerpVectors(landed, home, ease(q)); r.position.y = -0.62 * S * sit + sin(PI * q) * 1.5 + 0.5 * exp(-5 * w) * abs(sin(w * 14)); r.rotation.x = -0.12 * sit; r.rotation.z = sin(w * 7) * 0.17 * dizzy; r.rotation.y += sin(t * 55) * 0.4 * shake
  p.legs.forEach((l, i) => { l.rotation.x = -1.35 * sit; l.rotation.z = (i ? 1 : -1) * 0.25 * sit }); p.head.rotation.z = sin(w * 7 + 1) * 0.3 * dizzy
  if (hat.visible = t < H - 0.3) { r.updateWorldMatrix(true, false); p.head.updateWorldMatrix(true, false); p.head.localToWorld(hat.position.set(0, 0.62, 0.05)); hat.quaternion.setFromRotationMatrix(p.head.matrixWorld); hat.scale.setScalar(S) }
  if (w < 0.1) { chunkMat.color.set('#f4f9fd'); clouds.forEach(c => c.material.color.set('#f4f9fd')) } // snow, not dirt
  if (hit(WIND)) { sfx.thud(); sfx.pop(); if (!bowled) snowUp(q0.position.copy(landed)); else sprinkle(v3.copy(landed).setY(1), 40, 6, FROST); burst(v3.copy(landed).setY(1.2), 60, 8, 2.6, FROST) }
  if (hit(H - 0.32)) { sfx.slink(); burst(v3.copy(r.position).setY(3.2 * S), 30, 6, 1.8, FROST) } if (hit(END - 0.02)) { sfx.plop(0); burst(v3.copy(home).setY(0.2), 14, 4, 1.6, FROST) }
}
// The Winged Twins fly apart, right out of sight, and swoop in from both sides to slap hands: with us in the middle, if we stand there dreaming.
const SUNNY = ['#ffd76a', '#ffb03a', '#fff3c4'].map(c => new T.Color(c)), MOONY = ['#dfe9ff', '#9db2ff', '#ffffff'].map(c => new T.Color(c)), comets = ['#ffc84a', '#b9ccff', '#fff6da'].map(c => { const g = glow(c, 3, 0); scene.add(g); return g }); let fiveT = -1, squashed = false
function highFive(dt) {
  comets.forEach(g => { g.material.opacity = 0 }); if (boss?.kind != 'twins') { fiveT = -1; return }
  const p = boss, r = p.root, S = r.scale.x, b = s.beat, was = fiveT, rest = () => { p.pair.forEach((g, i) => { g.position.set(i ? 1.5 : -1.5, 0.45, 0); g.rotation.set(0, 0, 0) }); fiveT = -1 }
  if (!game.foe() || p.friend || s.mode != 'beat') { if (fiveT >= 0) rest(); return }
  if (p.hot == 'five') { fiveT = b.t; squashed = b.lands; if (fiveT < WIND) landed.set(0, 0, -s.d - (squashed ? 0.3 : 2.1)) } else if (fiveT >= 0) fiveT += dt
  if (fiveT < 0) return
  const t = fiveT, hit = T => was < T && t >= T || (was > t && t >= T), H = WIND + (squashed ? 1.1 : 0.55), END = H + 0.5, w = t - WIND
  if (t > END) { rest(); return }
  p.body.updateWorldMatrix(true, false)
  p.pair.forEach((g, i) => {
    const k = i ? 1 : -1, o = v3, out = ease((t - 0.18) / 0.36), q = clamp((t - 0.56) / (WIND - 0.56)) ** 1.5, back = ease((t - H) / 0.5), u = 1 - q, turn = -k * mix(PI / 2, 0.8, ease((t - 0.95) / 0.2)); g.rotation.order = 'YXZ'
    const home = p.body.localToWorld(q0.position.set(k * 1.5, 0.45, 0)), hx = home.x, hy = home.y, hz = home.z, mx = k * (i ? 1.02 : 0.92) * S, my = (i ? 0.85 : 0.05) * S // about where they meet. The moon is short, so it flies higher
    if (t < 0.56) o.set(mix(hx, k * 9.5, out), mix(hy, 5.5, out) - 0.3 * sin(PI * clamp(t / 0.2)), mix(hz, landed.z - 1, out))
    else o.set(u * u * k * 9.5 + 2 * u * q * k * 6 + q * q * mx, u * u * 5.5 + 2 * u * q * -0.4 + q * q * my, landed.z - u)
    if (w > 0) { o.lerp(q0.position.set(hx, hy, hz), back); o.y += sin(PI * back) * 1.6 }
    const wx = o.x, wy = o.y, wz = o.z; g.position.copy(p.body.worldToLocal(o)); const look = t < 0.18 ? turn * 0.6 * ease(t / 0.1) : t < 0.56 ? mix(turn * 0.6, -turn, ease((t - 0.18) / 0.1)) : turn
    g.rotation.y = (back ? mix(turn, 2 * PI * k, back) : look) - r.rotation.y * (1 - back); g.rotation.x = 0.75 * ease((t - 0.2) / 0.1) * (1 - ease((t - WIND + 0.16) / 0.14)); g.rotation.z = 0
    const arm = i ? p.twin.armR : p.armL, low = i ? p.twin.lowR : p.lowL, high = ease((t - 0.8) / 0.25) * (1 - ease((t - H) / 0.2)); arm.rotation.x = mix(arm.rotation.x, -2.85, high); arm.rotation.z = mix(arm.rotation.z, -k * (w < 0 ? mix(-0.35, 0.62, ease((w + 0.1) / 0.1)) : 0.62 - 0.35 * exp(-7 * w) * abs(sin(w * 16))), high); low.rotation.x = mix(low.rotation.x, 1, high) // hands up, drawn back, and slap!
    const held = i ? p.shield : p.pole, hA = i ? p.twin.armL : p.armR, hL = i ? p.twin.lowL : p.lowR; held.rotation.x = mix(held.rotation.x, -hA.rotation.x - hL.rotation.x - g.rotation.x, high) // the lance stays out of the way
    const touch = ease((t - WIND + 0.2) / 0.2) * (1 - ease((t - H) / 0.15)); if (touch) { // palm to palm, exactly
      low.updateWorldMatrix(true, false); const palm = p.body.worldToLocal(low.localToWorld(q0.position.set(0, -0.2, 0.5))), px = palm.x, py = palm.y, pz = palm.z; p.body.worldToLocal(q0.position.set(k * (0.13 + 0.8 * (1 - ease((w + 0.1) / 0.1)) + 0.45 * sin(PI * clamp(w / 0.22))), 3.45 * S + (w > 0.15 ? abs(sin((w - 0.15) * 9)) * 0.35 : 0), landed.z))
      g.position.x += (q0.position.x - px) * touch; g.position.y += (q0.position.y - py) * touch; g.position.z += (q0.position.z - pz) * touch
    }
    const c = comets[i], fast = ease((t - 0.2) / 0.1) * (1 - ease(w / 0.2)); c.position.set(wx, wy + 1.8 * S, wz - 0.6); c.scale.setScalar(4.5); c.material.opacity = 0.55 * fast; if (fast > 0.5) burst(c.position, 2, 1.2, 1.5, i ? MOONY : SUNNY)
  })
  if (hit(0.03)) sfx.yip(5); if (hit(0.18)) { sfx.leap(4); sfx.leap(7) } if (hit(0.5)) { sfx.whoosh(); sfx.shing() }
  if (t > 0.5 && t < WIND) { const k = ease((t - 0.5) / 0.5), m = marks[2]; m.visible = true; m.position.copy(landed).setY(0.12); m.scale.setScalar(mix(3.6, 1.6, k)); m.material.opacity = 0.8 * k }
  const f = comets[2]; if (w >= 0 && w < 0.4) { f.position.copy(landed).setY(3.45 * S); f.position.z -= 0.6; f.scale.setScalar(2 + 9 * ease(w / 0.15)); f.material.opacity = 0.6 * (1 - ease(w / 0.3)) }
  if (hit(WIND)) { sfx.clap(); f.position.copy(landed).setY(3.45 * S); burst(f.position, 50, 8, 2.4, SUNNY); burst(f.position, 50, 8, 2.4, MOONY) } if (hit(WIND + 0.25)) { sfx.yip(7); sfx.yip(4) }
}
// gold: coins pop out, hang for a moment, then fly to the knight and count up at the top of the screen
const COINS = 60, coinMesh = new T.InstancedMesh(new T.CylinderGeometry(0.24, 0.24, 0.06, 14).rotateX(PI / 2), new T.MeshStandardMaterial({ color: '#ffc93c', emissive: '#c98a10', emissiveIntensity: 1, metalness: 0.5, roughness: 0.35 }), COINS)
coinMesh.frustumCulled = false; scene.add(coinMesh)
const coins = Array.from({ length: COINS }, () => ({ on: 0, t: 0, worth: 0, p: new T.Vector3(), v: new T.Vector3() })); let nextCoin = 0, purse = s.gold, rang = 0
function spill(p, gold, wait = 0) {
  const n = gold > 9 ? 24 : gold; for (let i = 0; i < n; i++) { const c = coins[nextCoin++ % COINS]; if (c.on) purse += c.worth; const a = Math.random() * 2 * PI, q = n > 1 ? 0.6 + Math.random() * 1.6 : 0.4; c.on = 1; c.t = -wait - i * 0.025; c.worth = gold / n; c.p.copy(p); c.v.set(cos(a) * q, n > 1 ? 4 + Math.random() * 2.5 : 3.5, sin(a) * q) }
}
function actCoins(dt) {
  coins.forEach((c, i) => {
    if (c.on && (c.t += dt) > 0) {
      if (c.t < 0.75) { c.v.y -= 9 * dt; c.p.addScaledVector(c.v, dt); c.p.y = max(0.2, c.p.y) }
      else { q1.copy(hero.root.position); q1.y += 1; c.p.lerp(q1, 1 - exp(-(3 + (c.t - 0.75) * 14) * dt)); if (c.p.distanceTo(q1) < 0.5 || c.t > 2) { c.on = 0; purse += c.worth; if (clock - rang > 0.06) { rang = clock; sfx.coin(i) } } }
    }
    q0.position.copy(c.p); q0.rotation.set(0, clock * 5 + i, 0); q0.scale.setScalar(c.on && c.t > 0 ? 1 : 0); q0.updateMatrix(); coinMesh.setMatrixAt(i, q0.matrix)
  })
  coinMesh.instanceMatrix.needsUpdate = true
  if (!coins.some(c => c.on)) purse = s.gold
  const text = String(Math.round(purse)); if (el('count').textContent != text) el('count').textContent = text
  show('gold', s.mode != 'title' && !map)
}

// things a baddie sends at the knight: a ripple, a gust of light, a glowing ball
const wave = new T.Mesh(new T.TorusGeometry(1, 0.05, 6, 48), fxMat('#ffd58a')); wave.rotation.x = PI / 2
const gust = new T.Mesh(new T.TorusGeometry(2.2, 0.16, 6, 28, PI), fxMat('#ffe9b8')); gust.rotation.x = PI / 2
const orb = new T.Group(); add(orb, 'ball', mat('#ffd27a', 2), [0, 0, 0], 0.32); orb.add(glow('#ffbe55', 2.6)); scene.add(wave, gust, orb)

// what pops out of a chest: a mushroom that makes you big, or a star that makes you fast (a buddy just hops out)
const prizes = { giant: new T.Group(), zoom: new T.Group() }
add(prizes.giant, 'tube', '#fff1d6', [0, 0, 0], [0.17, 0.4, 0.17]); add(prizes.giant, 'dome', '#d8402f', [0, 0.15, 0], [0.46, 0.38, 0.46]); for (let i = 0; i < 5; i++) add(prizes.giant, 'ball', '#ffffff', [sin(i * 1.26) * 0.32, 0.38, cos(i * 1.26) * 0.32], 0.08)
for (let i = 0; i < 5; i++) { const a = i * 1.2566; add(prizes.zoom, 'cone', mat('#ffd34d', 1), [sin(a) * 0.25, cos(a) * 0.25, 0], [0.19, 0.42, 0.13], [0, 0, -a]) } add(prizes.zoom, 'ball', mat('#ffd34d', 1), [0, 0, 0], [0.22, 0.22, 0.13])
// little stars that circle a dizzy knight's head
const stars = new T.Group(); for (let i = 0; i < 4; i++) { const c = prizes.zoom.clone(); c.scale.setScalar(0.3); c.position.set(sin(i * PI / 2) * 0.62, 0, cos(i * PI / 2) * 0.62); stars.add(c) } stars.visible = false; scene.add(stars)
ARMOR.forEach((_, k) => { prizes['armor' + k] = armorPiece(k) })
for (const p of Object.values(prizes)) { p.add(glow('#ffd27a', 2.4, 0.5)); p.visible = false; scene.add(p) }
const props = { moon: moonball() }; for (const k in props) { props[k].visible = false; scene.add(props[k]) }
// Wild bosses are put together at random, but every animal has a trick of its own, and everybody on two legs throws his hat.
const WILD = { BEAR: 'flop', BUNNY: 'hops', HOUND: 'bone', PONY: 'gallop', DRAGON: 'hiccup' }, treat = dogBone(), hic = fireball(), goal = new T.Vector3(), start = new T.Vector3(), flight = new T.Vector3(), spinQ = new T.Quaternion(), headQ = new T.Quaternion(), tilt = new T.Euler(0, 0, 0, 'ZYX'), SOIL = ['#6b5138', '#8a6a48', '#54402c'].map(c => new T.Color(c)); scene.add(treat, hic); let wildT = -1, caught = false
const arch = q => sin(PI * clamp(q)), bezier = (o, a, b, c, q) => o.set(0, 0, 0).addScaledVector(a, (1 - q) ** 2).addScaledVector(b, 2 * q * (1 - q)).addScaledVector(c, q * q)
const pose = (o, k, v, q) => { o.rotation[k] = mix(o.rotation[k], v, q) } // q: how much of the way
const tip_ = (r, a, y, z, S) => { r.rotation.x = a; const up = y - y * cos(a) + z * sin(a), on = z - y * sin(a) - z * cos(a); r.position.y += up * S; r.position.x += sin(r.rotation.y) * on * S; r.position.z += cos(r.rotation.y) * on * S } // tips over, about a hip that stays where it is
const squash = (r, S, q) => r.scale.set(S / sqrt(q), S * q, S / sqrt(q))
// Each one: poses the boss at time t, and says how long it all takes. hit(T): is it T now? home: where he stands
const ANTIC = {
  hat(p, t, hit, S) { // takes it off, winds up, and throws. It swings wide, comes past the knight, goes round behind him, and lands back on its head
    const h = p.hat, OFF = 0.56, END = 2.1, grab = ease((t - 0.02) / 0.16) * (1 - ease((t - 0.62) / 0.2)), cock = ease((t - 0.26) / 0.16) * (1 - ease((t - 0.48) / 0.1)), fling = ease((t - 0.48) / 0.09) * (1 - ease((t - 0.85) / 0.3)), wait = ease((t - 0.95) / 0.2) * (1 - ease((t - END + 0.1) / 0.2)), w = t - END
    pose(p.armL, 'x', mix(mix(-2.55, -1.5, cock), -1.55, fling), max(grab, fling)); pose(p.armL, 'z', mix(mix(-0.5, 1.15, cock), -0.55, fling), max(grab, fling)); pose(p.lowL, 'x', mix(mix(-1.3, -0.5, cock), -0.05, fling), max(grab, fling))
    pose(p.waist, 'y', cock * 0.95 - fling * 0.8, max(cock, fling)); pose(p.waist, 'x', fling * 0.4 - cock * 0.15, max(cock, fling)); p.head.rotation.y -= p.waist.rotation.y * 0.3
    pose(p.armR, 'x', -2.5, wait); pose(p.armR, 'z', 0.5, wait); pose(p.lowR, 'x', -1.35 + sin(t * 24) * 0.15, wait) // pats his bald head: where is it?
    if (w > 0) { squash(p.root, S, 1 - 0.16 * exp(-9 * w) * cos(w * 24)); h.position.set(0, 0.5 + abs(sin(w * 14)) * 0.25 * exp(-7 * w), -0.05); h.rotation.set(0, 0, sin(w * 22) * 0.45 * exp(-6 * w)); h.scale.setScalar(1) }
    else if (t > 0.16) {
      p.head.updateWorldMatrix(true, false); p.lowL.updateWorldMatrix(true, false); const hand = p.lowL.localToWorld(v3.set(-0.05, -0.95, 0.4)), W = innerWidth < innerHeight ? 3.2 : 7, z = -s.d
      if (t < OFF) { start.copy(hand); flight.copy(p.head.localToWorld(q0.position.set(0, 0.5, -0.05))).lerp(hand, ease((t - 0.16) / 0.12)) }
      else if (t < WIND) bezier(flight, start, q0.position.set(W, 2.2, z - 1.6), goal.set(0.2, caught ? 1.7 : s.beat.atk == 'slam' ? 0.5 : 1.1, z), (t - OFF) / (WIND - OFF))
      else { const q = (t - WIND) / (END - WIND), back = p.head.localToWorld(q0.position.set(0, 0.5, -0.05)); bezier(flight, goal, v3.set(-W * 1.1, 5.4, z + (caught ? 1 : 2.6)), back, q); flight.y += arch(q / 0.4) * caught * 0.8 }
      const fly = ease((t - OFF) / 0.1) * (1 - ease((t - END + 0.12) / 0.12)); h.position.copy(p.head.worldToLocal(flight)); h.scale.setScalar(1 + 0.55 * fly)
      h.quaternion.copy(p.head.getWorldQuaternion(headQ)).invert().multiply(spinQ.setFromEuler(tilt.set(0.35 * fly, max(0, t - OFF) * 26, -0.3 * fly))); if (fly > 0.5) burst(flight, 1, 0.5, 0.9)
    }
    landed.set(0, 0, -s.d); if (hit(0.05)) sfx.yip(0); if (hit(OFF)) { sfx.bat(); sfx.whoosh() } if (hit(0.9) || hit(1.6)) sfx.dodge(false); if (hit(WIND) && caught) { sfx.boing(6); burst(goal, 24, 4, 1.6) } if (hit(END)) { sfx.plop(3); sfx.yip(5) }
    return END + 0.5
  },
  flop(p, t, hit, S, home) { // up on its hind legs, wobbles, and falls on its belly like a tree
    const r = p.root, H = WIND + (caught ? 1.15 : 0.6), GO = 0.7, q = clamp((t - GO) / (WIND - GO)), w = t - WIND, back = ease((t - H) / 0.42), flat = w < 0 ? 0 : 1 - back, a = -1.2 * boing(clamp((t - 0.04) / 0.4)) * (1 - q ** 1.8) + 0.07 * sin(t * 17) * arch((t - 0.35) / 0.4), y = 1.5
    landed.set(0, 0, -s.d - (caught ? 0.8 * S : 2.2 * S + 0.5)); r.position.lerpVectors(home, landed, w < 0 ? q ** 1.4 : 1 - back); r.position.y = w < 0 ? arch(q) * 0.9 - 0.8 * S * q ** 6 : -0.8 * S * flat + arch(back) * 1.1
    if (w < 0) tip_(r, a, y, -1, S); else r.rotation.x = 0; r.rotation.y *= w < 0 ? 1 - q : back
    p.legs.forEach((l, i) => { const k = i % 2 ? 1 : -1, up = clamp(-a / 1.1); if (w < 0) { l.rotation.x = i < 2 ? mix(l.rotation.x, -1.15 + sin(t * 13 + i * PI) * 0.4 * (1 - q), max(up, q)) : -a * (1 - q); if (i < 2) l.low.rotation.x = 0.7 * up * (1 - q) } else l.rotation.x = mix(l.rotation.x, i < 2 ? -0.35 : 0.35, flat); l.rotation.z = k * 1.35 * max(flat, i < 2 ? q ** 2 : q ** 4) + k * sin(w * 9 + i) * 0.1 * (flat && w > 0.3) })
    const look = clamp(-a) * 0.75; p.neck[0].rotation.x += look * 0.5 - flat * 0.25; p.head.rotation.x = p.headX + look * 0.5 - 0.35 * flat; pose(p.head, 'z', sin(w * 8) * 0.3, flat * (w > 0.2)) // dizzy
    if (w > 0 && flat) { const e = exp(-6 * w) * cos(w * 21); r.scale.set(S * (1 + 0.22 * e), S * (1 - 0.34 * e), S * (1 + 0.14 * e)) }
    if (hit(0.06)) sfx.roar(); if (hit(GO)) sfx.whoosh(); if (hit(WIND)) { sfx.thud(); sfx.boing(-1); if (!caught) smash(landed); burst(v3.copy(landed).setY(0.3), 44, 8, 2, DUST) } if (hit(H)) sfx.boing(2); if (hit(H + 0.4)) sfx.plop(0)
    return H + 0.44
  },
  hops(p, t, hit, S, home) { // boing, boing, BOING
    const r = p.root, k = way(), H = WIND + (caught ? 1.05 : 0.3), z = home.z, X = innerWidth < innerHeight ? 0.9 : 1.9; landed.set(0, 0, -s.d - (caught ? 0.3 : 1.5 * S + 0.7))
    // [starts, lands, how high, x, z]: the last two take it home
    const HOPS = [[0.08, 0.34, 1, home.x + k * X, z + 0.7], [0.42, 0.7, 2.7, home.x - k * X, z + 1.4], [0.78, WIND, 7, 0, landed.z], ...(caught ? [[WIND + 0.14, WIND + 0.5, 1.4, 0, landed.z], [WIND + 0.6, WIND + 0.95, 1.4, 0, landed.z]] : []), [H, H + 0.3, 1.7, home.x * 0.5 + k * X * 0.5, (landed.z + z) / 2], [H + 0.36, H + 0.66, 1.7, home.x, z]]
    let x0 = home.x, z0 = z, y = 0, v = 0, since = 9, till = 9; for (const [a, b, h, x, zz] of HOPS) { if (t >= b) { x0 = x; z0 = zz; since = t - b } else { till = a - t; if (t >= a) { const q = (t - a) / (b - a); x0 = mix(x0, x, q); z0 = mix(z0, zz, q); y = 4 * h * q * (1 - q); v = 1 - 2 * q; since = 9 } break } }
    const air = y > 0 ? 1 : 0, sq = air ? 1 + 0.2 * abs(v) : 1 - 0.42 * exp(-9 * since) * cos(since * 20) - 0.22 * ease((0.1 - till) / 0.1); r.position.set(x0, y, z0); squash(r, S, sq); r.rotation.x = -0.45 * v * air; r.rotation.y *= 1 - air * 0.6
    p.legs.forEach((l, i) => { l.rotation.x = air * (i < 2 ? -0.5 - v * 0.5 : v * 0.95 - 0.15); l.low.rotation.x = air * (i < 2 ? 0.5 : 0.5 * (1 - abs(v))) }); p.ears.forEach((g, i) => { g.rotation.x += ((air ? -1.25 * v + 0.1 : 0.5 * exp(-8 * since)) - g.rotation.x) * 0.35; g.rotation.z = (i ? -1 : 1) * 0.35 * air * max(0, -v) })
    HOPS.forEach(([a, b], i) => { if (hit(a)) { sfx.boing(i < 3 ? i * 3 : 2); burst(v3.set(x0, 0.2, z0), 8, 3, 1.4, DUST) } if (hit(b) && i != 2) sfx.plop(i % 3) }); if (t > 0.78 && t < WIND) { const q = (t - 0.78) / (WIND - 0.78); shade.visible = true; shade.position.set(x0, 0.11, z0); shade.scale.setScalar(mix(1.2, 3, q)); blot.material.opacity = 0.5 }
    if (hit(WIND)) { sfx.thud(); if (!caught) smash(landed); burst(v3.copy(landed).setY(0.3), 40, 7, 2, DUST) }
    return H + 0.68
  },
  bone(p, t, hit, S, home) { // digs like mad, finds a bone, and flings it. It bounces back, right into its mouth
    const r = p.root, OFF = 0.9, END = 2, dig = ease(t / 0.1) * (1 - ease((t - 0.6) / 0.1)), found = ease((t - 0.6) / 0.12) * (1 - ease((t - OFF) / 0.1)), throw_ = ease((t - OFF + 0.06) / 0.1) * (1 - ease((t - 1.15) / 0.2)), leap = arch((t - END + 0.32) / 0.5), w = t - END, chew = w > 0 ? 1 - ease((w - 0.35) / 0.1) : 0
    tip_(r, dig * 0.3 - found * 0.22 + throw_ * 0.16 - leap * 0.4, 1.75, -1, S); r.position.y += leap * 1.1
    p.legs.forEach((l, i) => { if (i < 2 && dig) { const q = sin(t * 38 + i * PI); l.rotation.x = mix(l.rotation.x, -0.55 + q * 0.75, dig); l.low.rotation.x = mix(l.low.rotation.x, 0.5 + q * 0.5, dig) } else if (i > 1) l.rotation.x = -r.rotation.x * (1 - leap) + 0.6 * leap; else l.rotation.x = mix(l.rotation.x, -0.9, leap) })
    p.neck[0].rotation.x += dig * 0.55 - found * 0.4 + throw_ * 0.5; p.head.rotation.x = p.headX + dig * 0.35 - found * 0.25 + throw_ * 0.3 - leap * 0.3 + chew * sin(t * 40) * 0.12; p.head.rotation.y += found * sin(t * 30) * 0.3; p.whip.forEach((g, i) => { g.rotation.y += sin(t * 30 - i) * 0.45 }); r.rotation.y += sin(t * 30) * 0.03 * max(dig, chew) // the whole dog wags
    r.updateWorldMatrix(true, false); p.head.updateWorldMatrix(true, true); const mouth = p.head.localToWorld(v3.set(0, -0.28, 1)), o = treat.position; landed.set(0, 0, -s.d)
    if (t < 0.72) { const k = 1.15 * ease(t / 0.4); mound.visible = true; mound.position.set(home.x, -0.05, home.z + 1.9 * S); mound.scale.setScalar(max(0.01, k)); if (dig > 0.3) { burst(q0.position.set(home.x + sin(t * 38) * 0.4, 0.4, home.z + 1.4 * S), 3, 1, 2, SOIL); for (let i = 1; i < 4; i++) leaves[(nextLeaf - i) % LEAVES].v.set((Math.random() - 0.5) * 3, 3 + Math.random() * 4, -4 - Math.random() * 4); for (let i = 1; i < 4; i++) leaves[(nextLeaf - i) % LEAVES].l = 0.9 } }
    if (t > 0.6 && t < END + 0.45) {
      treat.visible = true; treat.rotation.set(0, r.rotation.y, 0); treat.scale.setScalar(S * mix(0.5, 1, ease((t - 0.6) / 0.12))); goal.set(0, caught ? 1.5 : 0.35, -s.d)
      if (t < OFF) { o.copy(mouth); start.copy(o); treat.rotation.y += p.head.rotation.y } else if (t < WIND) { const q = (t - OFF) / (WIND - OFF); o.lerpVectors(start, goal, q); o.y += arch(q) * 1.1; treat.rotation.set(0, 0, q * 9) } else if (w < 0) { const q = (t - WIND) / (END - WIND); o.lerpVectors(goal, mouth, q); o.y += arch(q) * 3.4; treat.rotation.set(0, 0, 9 + q * (6 * PI - 9)); treat.scale.multiplyScalar(mix(1, 0.8, q)) } else { o.copy(mouth); treat.scale.setScalar(S * 0.8 * max(0.01, chew)) }
    }
    if (hit(0.05) || hit(0.2) || hit(0.35) || hit(0.5)) sfx.sniff(); if (hit(0.62)) { sfx.pop(); sfx.yip(5) } if (hit(OFF)) sfx.whoosh(); if (hit(WIND)) { sfx.clank(1); sfx.boing(4); burst(goal, 26, 5, 1.8, caught ? LEAF : DUST) } if (hit(END)) sfx.snap(); if (hit(END + 0.15) || hit(END + 0.3)) sfx.crack(); if (hit(END + 0.4)) { sfx.yip(3); burst(mouth, 10, 2, 1.2, [treatC]) }
    return END + 0.5
  },
  gallop(p, t, hit, S, home) { // once round the knight as fast as it can, skids round in front of him, and kicks up its back legs
    const r = p.root, GO = 0.14, IN = 0.96, H = WIND + (caught ? 0.75 : 0.3), END = H + 0.5, near = caught ? 2.5 * S + 0.1 : 3.1 * S + 0.3, far = -s.d - home.z, w = t - WIND
    landed.set(0, 0, -s.d - (caught ? 0.2 : 1.8)); const at = (o, q) => { const a = 2 * PI * q, R = mix(mix(far, 2.8, ease(q * 3)), near, ease((q - 0.6) / 0.4)); return o.set(-sin(a) * R + home.x * (1 - ease(q * 4)), 0, -s.d - cos(a) * R) }
    const run = clamp((t - GO) / (IN - GO)), rear = arch(t / 0.2), skid = ease((t - IN + 0.06) / 0.16), back = ease((t - H) / 0.5), kick = ease((t - WIND + 0.09) / 0.08) * (1 - ease((t - WIND - 0.22) / 0.16)), dip = ease((t - IN) / 0.1) * (1 - ease((t - WIND - 0.24) / 0.2))
    let yaw = r.rotation.y; if (t > GO) { at(r.position, run); at(flight, run + 0.01).sub(at(start, run)); const go = Math.atan2(flight.x, flight.z); yaw = run < 1 ? mix(yaw, go > 0.5 ? go - 2 * PI : go, ease((t - GO) / 0.08)) : -PI / 2; yaw = mix(yaw, -PI, skid) }
    if (back) { r.position.lerp(home, back); yaw = mix(-PI, p.face - 2 * PI, back) } const gait = (run > 0 && run < 1 ? 1 : 0) * (1 - skid) + arch(back)
    r.position.y += abs(sin(t * 15)) * 0.4 * gait; r.rotation.y = yaw; r.rotation.z = -0.28 * (run > 0 && run < 1) * (1 - skid); tip_(r, -0.55 * rear, 1.9, -1, S); if (dip) tip_(r, dip * 0.12 + kick * 0.2, 1.9, 0.68, S)
    p.legs.forEach((l, i) => { const fore = i < 2, q = sin(t * 30 + (fore ? 0 : PI) + (i % 2) * 0.7); let x = q * 0.95 * gait, low = max(0, q * l.fold) * gait; if (rear > 0 && fore) { x = -1.1 * rear + sin(t * 40 + i * PI) * 0.3; low = 0.9 * rear } if (dip) { x = fore ? -r.rotation.x : mix(-0.75, 0.62, kick) * dip; low = fore ? 0 : -1.1 * (1 - kick) * dip } l.rotation.x = x; l.low.rotation.x = low })
    p.neck[0].rotation.x += dip * 0.35 - rear * 0.3 + gait * 0.55; p.head.rotation.x = p.headX + dip * 0.2; p.head.rotation.y += 0.9 * dip * (w > -0.1) * (1 - kick * 0.4); p.tail.rotation.x = gait * 0.75 + kick * 1.1; p.tail.rotation.y = sin(t * 14) * 0.4 // looks back over its shoulder
    if (gait > 0.5 || (skid > 0 && skid < 1)) burst(v3.copy(r.position).setY(0.2), 2, 2.2, 1.6, DUST)
    if (hit(0.03)) { sfx.eek(1); sfx.eek(2) } for (let i = 0; i < 9; i++) if (hit(GO + i * 0.095)) sfx.paw(); if (hit(IN - 0.05)) sfx.slink(); if (hit(WIND)) { sfx.thud(); sfx.clap(); burst(v3.copy(landed).setY(1.4), 34, 6, 2) } if (hit(WIND + 0.3)) sfx.laugh()
    return END
  },
  hiccup(p, t, hit, S, home) { // breathes in, and in, and in... and hiccups. The fireball goes one way, the dragon the other
    const r = p.root, HIC = 0.9, END = 2.25, o = ease(t / 0.75) * (1 - ease((t - HIC + 0.07) / 0.07)), w = t - HIC, roll = clamp(w / 0.75), away = ease(w / 0.4) * (1 - ease((t - 1.75) / 0.5)), small = arch((t - 1.72) / 0.16), dizzy = ease((t - 1.6) / 0.1) * (1 - ease((t - 2.05) / 0.2))
    p.body.scale.set(1 + 0.5 * o + small * 0.15, 1 + 0.42 * o + small * 0.1, 1 + 0.3 * o); const shake = o > 0.9 ? sin(t * 60) * 0.05 : 0; r.position.y += arch(roll) * 1.6 - o * 0.75 * S + small * 0.3; r.position.z -= away * 3.2; r.position.x += shake
    const a = -0.05 * o - 2 * PI * ease(roll) * (w > 0); if (w > 0) { const c = 1.6 * S; r.position.y += c * (1 - cos(a)); r.position.z -= c * sin(a) } r.rotation.x = a; r.rotation.z = sin(t * 9) * 0.25 * dizzy
    p.head.scale.setScalar(1 + 0.4 * o); p.neck[0].rotation.x += 0.12 * o + 0.5 * arch(w / 0.2) - 0.3 * small; p.head.rotation.x = p.headX - 0.12 * o + 0.4 * arch(w / 0.2) - 0.4 * small; pose(p.head, 'z', sin(t * 9) * 0.35, dizzy); for (const g of p.wings) g.rotation.z += g.userData.side * (0.4 * o + sin(t * 34) * 0.4 * (w > 0) * (1 - away * 0.3))
    p.legs.forEach((l, i) => { l.rotation.x = mix(l.rotation.x, i < 2 ? -0.9 : 0.7, max(o, arch(roll))); l.rotation.z = (i % 2 ? 1 : -1) * 0.5 * max(o, arch(roll)) })
    r.updateWorldMatrix(true, false); p.head.updateWorldMatrix(true, true); const mouth = p.head.localToWorld(v3.set(0, -0.2, 1.1)); landed.set(0, 0, -s.d - (caught ? 0.2 : 1.7))
    if (t > 0.1 && t < 0.8) for (let i = 0; i < 2; i++) { const g = Math.random() * 6.3; burst(q0.position.set(mouth.x + sin(g) * 2.4, mouth.y + cos(g) * 1.6, mouth.z + 2.4), 1, 0, 1.1, PALE); const f = leaves[(nextLeaf - 1) % LEAVES]; f.v.copy(mouth).sub(f.p).multiplyScalar(2.6); f.l = 0.4 } // all the air goes in
    if (t < HIC) start.copy(mouth); else if (t < WIND) { const q = w / (WIND - HIC); hic.visible = true; hic.position.lerpVectors(start, goal.copy(landed).setY(caught ? 1.2 : 0.3), q); hic.scale.setScalar(mix(1, 2.4, q)); hic.rotation.set(t * 9, t * 7, 0); burst(hic.position, 3, 1.5, 1.6, FIRE) }
    if (hit(0.05)) { sfx.gust(0.5); sfx.ah(0) } if (hit(0.45)) sfx.ah(1); if (hit(HIC)) { sfx.hic(); sfx.pop(); sfx.whoosh(); burst(mouth, 20, 4, 1.6, FIRE) } if (hit(1.72)) { sfx.hic(); burst(mouth, 8, 1.6, 1.4, PALE) }
    if (hit(WIND)) { sfx.thud(); sfx.splat(); burst(v3.copy(landed).setY(0.4), 40, 6, 1.8, FIRE) }
    return END
  },
}
const treatC = new T.Color('#fff3dc'), PALE = ['#ffffff', '#d5dde6'].map(c => new T.Color(c))
function antics(dt) {
  treat.visible = hic.visible = false; if (boss?.kind != 'wild') { wildT = -1; return }
  const p = boss, r = p.root, b = s.beat, was = wildT, rest = () => { r.rotation.x = r.rotation.z = 0; r.rotation.y = Math.atan2(sin(r.rotation.y), cos(r.rotation.y)); p.body.scale.set(1, 1, 1); p.head.scale.setScalar(1); p.legs.forEach(l => { l.rotation.z = 0 }); p.ears?.forEach(g => g.rotation.set(0, 0, 0)); if (p.tail) p.tail.rotation.x = 0; if (p.hat) { p.hat.position.set(0, 0.5, -0.05); p.hat.rotation.set(0, 0, 0); p.hat.scale.setScalar(1) } wildT = -1 }
  if (!game.foe() || p.friend || s.mode != 'beat') { if (wildT >= 0) rest(); return }
  if (p.hot && !b.done) { wildT = b.t; caught = !!b.lands } else if (wildT >= 0) wildT += dt
  if (wildT < 0) return
  const t = wildT, hit = T => was < T && t >= T || (was > t && t >= T), end = ANTIC[Object.values(p.trick)[0]](p, t, hit, r.scale.x, q1.copy(r.position))
  if (t > 0.5 && t < WIND) { const k = ease((t - 0.5) / 0.5), m = marks[2]; m.visible = true; m.position.copy(landed).setY(0.12); m.scale.setScalar(mix(3.4, 1.7, k)); m.material.opacity = 0.8 * k }
  if (t > end) { b.done = 1; rest() } // once a beat
}
// the old skin breaking off: pieces sit on the body, then tumble to the ground
const chunkMat = new T.MeshStandardMaterial({ flatShading: true, roughness: 0.9 }), chunks = Array.from({ length: 26 }, () => { const c = add(scene, 'rock', chunkMat, [0, -9, 0], 1); c.visible = false; c.v = new T.Vector3(); return c })
function smash(p) { // a big hit: bits of ground hop up, and dust
  chunkMat.color.set('#6b5a45'); burst(v3.copy(p).setY(0.3), 40, 4, 3.5, DUST); dusty = 0; clouds.forEach((c, i) => { const a = i * 0.7; c.material.color.set('#d8c6a2'); c.position.set(p.x + sin(a), 0.4, p.z + cos(a)); c.rotation.set(a, i, 0) })
  chunks.forEach((c, i) => { const a = i * 2.4; c.l = 1.8 + i % 3 * 0.3; c.r = 0.14 + i % 4 * 0.09; c.position.set(p.x + sin(a) * 0.5, 0.2, p.z + cos(a) * 0.5); c.v.set(sin(a) * (2.5 + i % 4 * 0.9), 4.5 + i % 3 * 1.5, cos(a) * (2.5 + i % 4 * 0.9)) })
}
let dusty = 9; const clouds = Array.from({ length: 9 }, () => { const c = add(scene, 'rock', new T.MeshStandardMaterial({ color: '#d8c6a2', transparent: true, depthWrite: false, roughness: 1 }), [0, -9, 0], 1); c.castShadow = false; return c })
function actDust(dt) { // clouds roll out from where a big hit landed
  dusty += dt; const q = dusty / 1.5; for (const c of clouds) { if (!(c.visible = q < 1)) continue; c.scale.setScalar(0.3 + ease(q * 1.6) * 1.1); c.material.opacity = 0.75 * (1 - q); const a = c.rotation.x; c.position.x += sin(a) * dt * 2.4 * (1 - q); c.position.z += cos(a) * dt * 2.4 * (1 - q); c.position.y += dt * 0.5 }
}
function shed(dt, spec, size, t0) {
  const on = !!spec?.shed; if (on) chunkMat.color.set(spec.shed)
  chunks.forEach((c, i) => {
    if (!on && c.l > 0) { // from a smash: bounce, roll, shrink away
      c.set = 0; c.l -= dt; c.visible = c.l > 0; c.v.y -= 11 * dt; c.position.addScaledVector(c.v, dt); if (c.position.y < c.r * 0.6) { c.position.y = c.r * 0.6; c.v.multiplyScalar(0.5); c.v.y *= -0.7 }
      c.rotation.x += c.v.z * 2 * dt; c.rotation.z -= c.v.x * 2 * dt; c.scale.setScalar(max(0.001, c.r * clamp(c.l * 3))); return
    }
    c.l = 0; c.visible = on && s.t > 0.5; if (!c.visible) { c.set = 0; return }
    const a = i * 2.4, go = t0 + 0.3 + i / 26 * 2.2, quad = boss.quad, r = size * (0.14 + (i % 4) * 0.05)
    if (s.t < go || !c.set) { c.set = 1; c.position.set(boss.root.position.x + sin(a) * size * (quad ? 0.8 : 1.15), boss.root.position.y + size * (0.9 + (i * 0.37 % 1) * 2.2), -boss.d + cos(a) * size * (quad ? 1.4 : 0.85)); c.v.set(sin(a) * 3.2, 1.5 + i % 3, cos(a) * 3.2); c.rotation.set(a, i, 0) }
    else if (c.position.y > r * 0.5) { c.v.y -= 11 * dt; c.position.addScaledVector(c.v, dt); c.rotation.x += 3 * dt; c.rotation.z += 2 * dt } 
    c.scale.set(r * 1.3, r * 0.8, r).multiplyScalar(ease((s.t - 0.5) / 0.6) * max(0.001, 1 - ease((s.t - 5.6) / 1.2)))
  })
}
const GROW = 0.24 // how much bigger a boss gets each round
const aura = glow('#ffb84d', 1, 0); scene.add(aura)
const PRIZE = { giant: 'GIANT KNIGHT', buddy: 'NEW BUDDY', zoom: 'SUPER SPEED' }
prizes.weapon = new T.Group(); prizes.weapon.add(glow('#ffd27a', 2.4, 0.5)); scene.add(prizes.weapon)
let worn = ''; const outfit = () => s.armor + (s.weapon ? s.weapon.type + s.weapon.color : ''), wear = () => { worn = outfit(); hero.gear(s.gear, s.armor, s.weapon) }
let buds = [], heroSize = 1, trail = 0

// ---------- levels ----------
let level = null, map = null, foes = [], friends = [], cast = [], boss = null, clock = 0, walked = 0, hop = 0, bannerT = 0, bossScale = 1
const KINDS = REGIONS.slice(0, LAST).map(r => r.boss.kind)
const SIZE = { gate: 1.05, crab: 1.05, mushroom: 1.1, troll: 1.15, twins: 1.15, giant: 1.45, wolf: 1.75, stag: 1.25, dragon: 1.2, lion: 1.7, king: 1.55 }
const look = new T.Vector3(), camAt = new T.Vector3(), camTo = new T.Vector3(), v3 = new T.Vector3()
function clear() {
  ill = false; tintHero(false)
  if (boss?.off) scene.remove(boss.rider.root)
  for (const f of [...foes, ...friends, ...cast, ...buds, ...(boss?.pals || []), boss]) if (f) { scene.remove(f.root); f.skins?.forEach(m => m.dispose()); f.made?.forEach(g => g.dispose()) }
  foes = []; friends = []; cast = []; buds = []; heroSize = 1; boss = null
  if (level) { scene.remove(level.group); level.dispose(); level = null } if (map) { scene.remove(map.group); map.dispose(); map = null }
}
function addFriend(kind, x, z, size = 0.55) { const f = creature(kind); f.root.scale.setScalar(size); f.root.position.set(x, 0, z); f.home = f.root.position.clone(); scene.add(f.root); friends.push(f); return f }
function loadLevel() {
  clear(); level = buildLevel(s.region, s.enc); scene.add(level.group)
  s.enc.forEach((e, i) => {
    if (e.type == 'foe') { const f = puff(s.region, e.look); f.i = i; f.look = e.look; f.root.position.set(0, 0, -e.d); scene.add(f.root); foes.push(f) }
    if (e.type == 'mini' || e.type == 'boss') { const pals = e.pals.map(q => { const f = q.wild ? creature('wild', q.wild) : puff(s.region, q.minion); f.wild = q.wild; f.size = q.wild ? q.wild.size * 0.8 : 0.75 + q.minion.size * 0.25; scene.add(f.root); return f }), who = e.wild || REGIONS[s.region][e.type]; boss = creature(who.kind, who.look); boss.kind = who.kind; boss.pals = pals; boss.left = pals.length; boss.d = e.d; boss.big = who.look?.size || SIZE[boss.kind]; boss.trick = e.wild ? { [who.atk[(s.turns + 1) % 2]]: who.look.beast ? WILD[who.look.animal] : 'hat' } : TRICK[boss.kind]; if (e.wild) boss.root.rotation.order = 'YXZ'; boss.root.position.set(0, 0, -e.d); boss.root.scale.setScalar(boss.big); scene.add(boss.root) }
  })
  motes.material.color.set(MOTE[s.region]); sky.look(s.region, 0); sky.tree(s.region == LAST ? 0.5 : game.embers() / 5, s.region == LAST)
  if (s.region == LAST) cast = KINDS.map(k => { const f = creature(k); f.kind = k; puppet(f, true); f.root.visible = false; scene.add(f.root); return f })
  wear(); hero.root.visible = true; bossScale = 1; snap()
}
function loadMap() { clear(); map = makeMap(); scene.add(map.group); hero.root.visible = false; sky.look(5, 0.25); sky.tree(0, false); map.select(s.sel); motes.material.color.set(MOTE[0]); snap() }
function loadTitle() { s.region = 0; s.i = 0; s.enc = [{ type: 'foe', d: 400 }]; clear(); level = buildLevel(0, [{ type: 'camp', d: 60 }]); scene.add(level.group); wear(); hero.root.visible = true; s.d = 0; sky.look(0, 0.1); sky.tree(0.5, true); snap() }
function loadEnd() { KINDS.forEach((k, i) => { if (!friends[i]) addFriend(k, 0, 0) }); sky.look(5, 1); sky.tree(1, true) }
function snap() { camera(1, 0); cam.position.copy(camAt); look.copy(camTo) }
function veil(f) { el('veil').style.opacity = 1; setTimeout(() => { f(); el('veil').style.opacity = 0 }, 650) }
function banner(text, secs = 2.5) { show('banner', true, text); bannerT = secs }
const sub = text => show('sub', !!text, text || undefined)

let loading = false
function on(e) {
  if (e.type == 'level') { loading = false; loadLevel(); el('veil').style.opacity = 0; banner(REGIONS[s.region].name) }
  else if (e.type == 'chosen') { sfx.chosen(); el('veil').style.opacity = 1 }
  else if (e.type == 'map') { loading = true; veil(() => { loadMap(); loading = false }) }
  else if (e.type == 'title') { loading = true; veil(() => { loadTitle(); loading = false }) }
  else if (e.type == 'end') loadEnd()
  else if (e.type == 'save') store()
  else if (e.type == 'tick') { if (map) map.select(e.i); sfx.tick(e.i) }
  else if (e.type == 'hop') { hop = 0.45; sfx.hop() }
  else if (e.type == 'ouch') {
    sfx.ouch(e.big); paleWait = 1.2; if (e.big) { ill = boss?.kind == 'stag' && s.phase > 0 ? 'sick' : boss?.kind == 'dragon' && s.phase == 2 ? 'cold' : false; if (ill == 'cold') rimeTo = min(0.85, rimeTo + 0.22); hurt = DOWN; hop = 0; still = 0.18; smash(hero.root.position) }
    else { const f = game.foe() ? boss?.pals[s.pals - 1 - e.k] : foes.find(q => q.i == s.i + e.k); stag = STAG; stagA = f ? Math.atan2(f.root.position.x, -s.d - f.root.position.z) : 0; burst(v3.copy(hero.root.position).setY(1.1), 7, 2) }
  }
  else if (e.type == 'bounce') { sfx.ice(); sprinkle(v3.copy(hero.root.position).setY(1.2), 14, 2.5, FROST) }
  else if (e.type == 'aid') sfx.aid(e.what)
  else if (e.type == 'wind') sfx.wind()
  else if (e.type == 'hit') s.beat?.dodge || chip(e.blast) || sfx.hit(e.n, e.foe, e.blast, s.weapon?.type)
  else if (e.type == 'open') sfx.open()
  else if (e.type == 'gold') { if (e.from == 'chest') spill(v3.set(0, 0.8, -s.enc[s.i].d), e.n, 0.35); else if (e.from == 'boss') spill(v3.copy(boss.root.position).setY(3), e.n, 0.3); else spill(v3.copy(hero.root.position).setY(0.8), e.n) }
  else if (e.type == 'prize') { if (e.prize == 'armor') { const k = (s.armor - 1) % 4, shiny = s.armor > 4; prizes['armor' + k].shiny(shiny); banner((shiny ? 'GOLDEN ' : '') + ARMOR[k], 2.2) } else if (e.prize == 'weapon') { const p = prizes.weapon; if (p.children[1]) p.remove(p.children[1]); const w = weapon(s.weapon); w.rotation.x = -PI / 2; w.position.y = -0.6; p.add(w); banner(s.weapon.name + ' ' + s.weapon.type, 2.2) } else banner(PRIZE[e.prize], 2); if (e.prize == 'buddy' && buds.length < 3) { const f = puff(s.region, { ...minion(s.region), color: ['#ffd166', '#ff9ec4', '#8fe0ff'][buds.length] }); f.root.position.set(0, 0.6, -s.enc[s.i].d); f.hop = 1; scene.add(f.root); buds.push(f) } }
  else if (e.type == 'intro') { sfx.intro(); if (boss?.kind == 'dragon') sky.look(s.region, 0, 0.75) }
  else if (e.type == 'phase') { sfx.phase(); turning()?.hunt ? sky.look(1, 0, 0.45) : turning()?.yarn ? sky.look(s.region, 0, 0.9) : turning()?.dots || turning()?.grab ? 0 : turning()?.snuff ? sky.look(5, 0, 0.5) : turning()?.climb || turning()?.spin ? sky.look(s.region, 0, 0.42) : turning()?.sneeze || turning()?.mount ? sky.look(s.region, 0, turning().mount ? 0.4 : 0.55) : s.phase == 1 ? sky.look(5, 0.2) : melting() || turning()?.pack || sky.look(s.region, 1); // night falls, then a golden dawn
     burst(boss.root.position, 40, 6, 2)
    if (s.region == LAST && s.phase == 2) cast.splice(0).forEach((f, i) => { puppet(f, false); f.root.rotation.set(0, PI, 0); f.root.visible = false; f.home = new T.Vector3([-4.2, 4.2, -6.8, 6.8, 9][i], 0, -s.d - [0, 0, 1.5, 1.5, 3][i]); friends.push(f) }) } // no longer his puppets: here they are themselves
  else if (e.type == 'win') { boss.kind == 'king' ? sfx.crack() : (sfx.win(), sky.look(s.region, 1)); burst(v3.copy(boss.root.position).setY(3), 80, 6, 2.2); if (s.enc[s.i].type == 'boss' && s.region < LAST) sky.tree((game.embers() + (s.prog[s.region] < 3 ? 1 : 0)) / 5, false) }
  else if (e.type == 'camp') { sfx.camp(); banner('CAMPFIRE LIT') }
}

// ---------- acting ----------
const lean = (o, k, v, dt, q = 8) => { o.rotation[k] += (v - o.rotation[k]) * (1 - exp(-q * dt)) }
const dodgeStyle = p => p.flies && p.up > 0.5 ? 'swoop' : p.quad || s.hits % 2 ? 'aside' : 'guard'
function prance(p, t, dt, arm, strike, run, step, back) { // the small joints of a stag: ankles, ears, tail, a bounding run, and mushrooms that jiggle along
  const b = p.body, gait = t * 14, busy = arm + strike > 0.05
  lean(b, 'z', step * 0.06 + sin(t * 0.8) * 0.025, dt, 10); lean(b, 'x', sin(gait) * 0.13 * run, dt, 24); b.position.y += abs(cos(gait)) * 0.3 * run + abs(cos(t * 9)) * 0.1 * (p.steps || 0)
  p.legs.forEach((l, i) => { const f = l.low.rotation.x, paw = !busy && !p.steps && i == (sin(t * 0.21) > 0 ? 0 : 1) ? max(0, sin(t * 0.7)) ** 12 : 0 // now and then it lifts a hoof
    if (paw) { l.rotation.x = -0.55 * paw; l.low.rotation.x = 1.1 * paw + sin(t * 9) * 0.15 * paw }
    if (l.hock) lean(l.hock, 'x', -f * 0.75, dt, 20); lean(l.foot, 'x', f > 0.12 ? f * 0.8 : -l.rotation.x - f * (l.hock ? 0.25 : 1), dt, 18) }) // limp in the air, flat on the ground
  p.ears.forEach((g, i) => { const k = i ? 1 : -1, flick = max(0, sin(t * 1.3 + i * 2.1)) ** 24 * sin(t * 30) * 0.5; lean(g, 'y', k * (0.15 * sin(t * 0.6 + i) + (arm + strike) * 0.7 + back * 0.5), dt, 12); lean(g, 'z', k * (flick - (p.slump || 0) * 0.6 - back * 0.4), dt, 26) }) // pinned back to attack, drooping when beaten
  if (p.tail) { p.tail.rotation.x = sin(t * 0.9) * 0.15 - (arm + run) * 0.7; p.tail.rotation.y = sin(t * 1.4) * 0.3 + max(0, sin(t * 0.8)) ** 8 * sin(t * 18) * 0.5 }
  p.pops.forEach((g, i) => { const q = i > 10 ? 0.2 : 1; lean(g, 'x', q * (sin(t * 2.3 - i * 0.7) * 0.09 + arm * 0.2 - strike * 0.3 + sin(t * 24 + i) * 0.22 * strike), dt, 14); lean(g, 'z', q * (sin(t * 1.9 - i * 0.9) * 0.09 - step * 0.2 + back * 0.4), dt, 11) })
}
function actCreature(p, dt, size, beat, far) { // beat: null while just standing about. far: how far it lunges
  const t = clock, b = p.body, wind = beat?.st == 'wind' ? beat.t : -1
  let up = 0, strike = 0, back = 0, fwd = 0
  if (wind >= 0) { up = ease(wind / (WIND - 0.5)); strike = ease((wind - WIND + 0.4) / 0.35); if (wind > WIND) { strike = 1 - ease((wind - WIND) / 0.4); up = strike } }
  else if (beat?.st == 'hit') back = beat.dodge || (beat.pal && !beat.blast) ? 0 : sin(PI * clamp((beat.t / beat.dur - 0.4) / 0.6)) * (beat.blast ? 1.7 : 1)
  const a = beat?.atk || 'charge', arm = wind > WIND ? 0 : up * (1 - strike)
  b.scale.y = 1 + sin(t * 1.6) * 0.018 + arm * 0.08 - strike * 0.08; b.position.y = p.pair ? sin(t * 1.3) * 0.2 : 0
  // step: walking, left and right. air: in the leap of a slam. beast: on four legs, and not a dragon, which has its own ways
  const step = (p.steps || 0) * sin(t * 9), air = a == 'slam' && wind >= 0 ? sin(PI * clamp((wind - WIND + 0.4) / 0.38)) : 0, beast = p.quad && !p.flies, guard = beat?.dodge ? sin(PI * clamp(beat.t / beat.dur)) : 0, run = a == 'charge' ? strike : 0
  let wx = sin(t * 1.6) * 0.03 - back * 0.3 + (p.slump || 0) * 0.4 + guard * 0.2, wy = sin(t * 0.8) * 0.07 - step * 0.14, eL = 0.3 + (p.steps || 0) * 0.3 + guard * 1.2, eR = eL, crouch = 0.08 + sin(t * 1.6) * 0.04 + guard * 0.45 + back * 0.15 // the waist, the elbows, the knees
  let pitch = -back * 0.28, yaw = 0, aL = sin(t * 1.6) * 0.06, aR = aL, out = 0.08
  if (p.waist) { aL += step * 0.4; aR -= step * 0.4 }
  if (a == 'slam') { pitch += p.quad ? -arm * 0.5 + strike * 0.14 : (-arm * 0.14 + strike * 0.2) * (p.waist ? 0.4 : 1); aL = aR = -arm * 2.75 - strike * 0.9; wx += strike * 0.55 - arm * 0.35; eL = eR = 0.3 + arm - strike * 0.25; crouch += arm * 0.5 + strike * 0.35 } // gathers itself, fists behind its head, then folds over them
  if (a == 'sweep' && p.rake) yaw = p.rake * clamp((wind + BLOW - WIND) * 0.75, -0.5, 0.35) * (wind > WIND ? strike : up) // turns along with its breath
  else if (a == 'sweep') { yaw = (arm * 0.55 - strike * 0.5) * (p.waist ? 0.45 : 1); wy += arm * 0.7 - strike * 0.85; wx += strike * 0.15; eR += arm * 0.8 - strike * 0.3; eL += arm * 0.5; crouch += (arm + strike) * 0.3; // winds up from the waist; the arm comes round last
    aR = -arm * 1.6 - strike * 1.3; out += arm * 0.8 }
  if (a == 'orb') { wx += strike * 0.3 - arm * 0.28; eL = eR = 0.3 + arm * 0.9 - strike * 0.25; crouch += arm * 0.3; aL = aR = -arm * 1.5 - strike * 1.7; pitch += p.quad ? -arm * 0.2 : 0 }
  if (p.hot == 'orb') { aL = aR = arm * 0.25 - strike * 0.5; eL = eR = 0.3 + arm * 1.3; out += arm * 0.5; wx += arm * 0.1 + sin(t * 40) * 0.035 * arm } // strains until its volcanoes blow
  if (p.hot == 'sweep') { const on = 1 - ease((wind - WIND - 0.1) / 0.35), dig = ease((wind - 0.27) / 0.18) * on, lift = ease(wind / 0.26) * on * (1 - dig), pull = ease((wind - WIND + 0.2) / 0.2) * on; yaw = 0; aR = -lift * 2.7 - dig * 0.75; aL = dig * 0.5; eR = 0.3 + lift; eL = 0.3 + dig * 0.5; out = 0.08; wx = dig * 0.7 - lift * 0.3; wy = -dig * 0.3 + pull * 0.55 + lift * 0.3; crouch = 0.1 + dig * 0.65 } // punches the ground, and stays elbow-deep in it while the hand is out
  if (far) fwd = strike * far - arm * 1.1 // draws back, then goes all the way
  if (p.pair) p.pair.forEach((g, i) => { g.position.x = (i ? 1 : -1) * (1.5 - strike * 0.8) })
  if (a == 'charge') { pitch += arm * 0.1 - strike * 0.1; aL = aR = arm * 0.7 - strike * 1.4; if (p.waist) { const q = sin(t * 14) * 0.5 * strike; aL += q; aR -= q; wy -= q * 0.5 } wx += arm * 0.2 + strike * 0.3; eL += arm * 0.6 + strike * 0.5; eR = eL; crouch += arm * 0.4 + strike * 0.12 }
  if (beat?.dodge) { const g = sin(PI * clamp(beat.t / beat.dur)); pitch = -g * 0.12; aL = aR = -g * 2; out = -g * 0.45 } // arms up in front
  lean(p.root, 'x', pitch, dt, 14); lean(p.root, 'y', yaw + (p.face || 0), dt, 12)
  for (const w of [p, p.twin]) for (const [k, q, sg] of [['armL', aL, 1], ['armR', aR, -1]]) if (w?.[k]) { lean(w[k], 'x', q, dt, 14); lean(w[k], 'z', sg * out, dt) }
  if (p.waist) { lean(p.waist, 'x', wx, dt, 14); lean(p.waist, 'y', wy, dt, 13); lean(p.waist, 'z', sin(t * 0.9) * 0.05 + step * 0.05, dt) }
  for (const w of [p, p.twin]) if (w?.lowL) { lean(w.lowL, 'x', -max(0, eL), dt, 18); lean(w.lowR, 'x', -max(0, eR), dt, 18) }
  if (p.head) { p.head.rotation.y = sin(t * 0.7) * 0.08 - (p.waist ? p.waist.rotation.y * 0.7 : 0); if (!p.flies) lean(p.head, 'z', sin(t * 0.9 + 1) * 0.07 + back * 0.25, dt, 12) } // keeps its eyes on the knight while the body turns
  p.heads?.forEach((g, i) => { g.rotation.set(strike * 0.2 - arm * 0.2 - back * 0.3, sin(t * 0.8 + i * 2) * 0.2, sin(t * 1.1 + i) * 0.08) })
  p.hem?.forEach((g, i) => { lean(g, 'x', sin(t * 1.7 - i) * 0.12 - arm * 0.25 + strike * 0.75, dt, 7); g.rotation.z = sin(t * 1.3 + i * 2) * 0.1 }) // robes trail behind
  p.wobble?.forEach(g => { g.userData.x ??= g.rotation.x; lean(g, 'x', g.userData.x + sin(t * 1.6 - 1) * 0.04 + arm * 0.16 - strike * 0.24 + back * 0.2, dt, 9); lean(g, 'z', sin(t * 1.1 - 0.6) * 0.05 - step * 0.07, dt, 9) }) // a loose cap or shell comes along a little late
  p.pinch?.forEach(g => { const k = g.userData.side; lean(g, 'y', -k * (0.08 + max(0, sin(t * 1.7 + k)) ** 14 * 0.5 + arm * 0.8), dt, 22) }) // snip, snip
  if (p.hips) { lean(p.hips, 'x', sin(t * 1.6) * 0.03 + (a == 'slam' ? strike * 0.15 - arm * 0.25 : a == 'charge' ? arm * 0.16 + sin(t * 14) * 0.22 * strike : 0) - back * 0.15, dt, 16); lean(p.hips, 'y', sin(t * 0.9) * 0.05 + step * 0.1 + (a == 'sweep' ? strike * 0.3 - arm * 0.25 : 0), dt, 12) } // the back bends
  if (p.cape) { lean(p.cape, 'x', 0.07 + sin(t * 1.3) * 0.05 + strike * 0.4 + abs(step) * 0.1, dt, 7); p.cape.rotation.z = sin(t * 0.9 - 1) * 0.05 }
  if (p.blade) { lean(p.blade, 'x', p.friend ? 1.45 + eR : 0.4 + strike * 0.75 + eR - 0.3, dt, 14); lean(p.blade, 'y', p.friend ? 0 : -0.3 + strike * 0.8, dt, 14) } // the wrist brings the sword down on the knight; a friend rests it on the ground
  if (p.pole) { lean(p.pole, 'x', strike * 1.3 - aR + (p.lowR ? max(0, eR) - wx : 0), dt, 14); if (p.shield) lean(p.shield, 'x', -aL + (p.lowL ? max(0, eL) - wx : 0), dt, 14) } // the wrists keep a halberd, staff or shield upright, until the strike comes down
  if (p.tail) p.tail.rotation.y = sin(t * 1.4) * 0.3
  for (const w of p.wings) { w.rotation.y = w.userData.side * (0.3 + sin(t * 1.5) * 0.22); if (w.userData.flap) w.rotation.z = w.userData.side * sin(t * (p.up ? 5 : 1.6)) * (p.up ? 0.42 : 0.1)
    if (w.hand) { const k = w.userData.side, f = t * (p.up ? 5 : 1.6) - 1; w.rotation.z += k * (arm * 0.4 - strike * 0.45); w.hand.rotation.y = k * (p.up ? 0.25 + cos(f) * 0.45 : 0.75 + sin(f) * 0.2) * (1 - arm * 0.9); w.hand.rotation.z = k * sin(f) * (p.up ? 0.4 : 0.08) } } // the wrist trails behind each beat, and opens wide before a strike
  p.whip?.forEach((g, i) => { g.rotation.y = sin(t * 1.9 - i * 0.8) * (0.12 + i * 0.05); g.rotation.x = sin(t * 1.4 - i * 0.7) * 0.09 + (p.up || 0) * 0.07 - arm * 0.12 }) // a wave runs down the tail
  if (p.neck) { // draws back like a swan, then snaps forward; the last joint keeps the head level
    const n = p.neck.length - 1, low = a == 'charge' && !p.flies; let bent = 0; p.neck.forEach((g, i) => { const x = i < n || !i ? sin(t * 1.5 - i * 0.9) * (p.flies ? 0.1 : 0.05) + (low ? arm * 0.45 + strike * 0.3 : arm * (i ? 0.05 : -0.5) + strike * 0.2) - (p.flies ? 0 : back * 0.35) : low ? 0 : -bent * 0.8; // a charge goes in head down
      bent += x; g.rotation.x = x; g.rotation.y = sin(t * 0.9 - i * 0.7) * 0.1 + (a == 'sweep' && wind >= 0 ? (p.rake || 0) * clamp((wind + BLOW - WIND) * 0.2, -0.13, 0.1) * max(arm, strike) : 0) })
  }
  if (p.jaw) p.jaw.rotation.x = a == 'orb' || beast ? 0.12 + arm * 0.35 + strike * 0.45 : 0.08 + sin(t * 1.1) * 0.05
  const two = p.waist && p.legs[0]?.low; if (two) { p.crouch = mix(p.crouch || 0, crouch, 1 - exp(-14 * dt)); b.position.y = -p.legs[0].position.y * (1 - cos(p.crouch)) * (1 - air) }
  if (beast && a == 'slam') b.position.y = arm * 0.3 // up on its hind legs
  p.legs.forEach((l, i) => {
    let x = a == 'charge' && arm + strike ? sin(t * 14 + i * PI) * (0.18 * arm + 0.6 * strike) : l.rotation.x * 0.9, bent = 0, side = 0
    if (two && !run) { x = -p.crouch; bent = 2 * p.crouch + max(0, -cos(t * 9 + i * PI)) * (p.steps || 0) * 0.8 } // the foot stays under the hip, and lifts to step
    if (beast && wind >= 0) {
      const fore = i < 2, k = i % 2 ? 1 : -1
      if (a == 'slam') { x = fore ? arm * (sin(t * 9 + i * PI) * 0.3 - 0.8) - strike * 0.15 : arm * 0.55; bent = fore ? arm * 1.2 : 0 }
      if (a == 'charge') { x = sin(t * 14 + (fore ? 0 : PI) + (i % 2) * 0.6) * 0.75 * strike + (i ? 0 : (sin(t * 11) * 0.35 + 0.1) * arm); if (!fore) x -= arm * 0.2 } // paws the ground, then gallops
      if (a == 'sweep' && !p.hot) { if (i == 1) { x = strike * 0.35 - arm * 1.25; bent = arm * 0.8; side = k * (arm * 0.45 - strike * 0.45) } else x = 0 } // a swipe with one paw
      if (a == 'orb') x = (fore ? 0.12 : -0.12) * arm
    }
    if (p.legs[0].low && wind >= 0 && !p.flies) x = mix(l.rotation.x, x, 1 - exp(-20 * dt))
    l.rotation.x = x; if (beast) lean(l, 'z', side, dt, 18)
    if (l.low) { const f = max(0, x * l.fold) * (two ? 1.3 : 0.9) + bent; l.low.rotation.x = p.flies ? f : mix(l.low.rotation.x, f, 1 - exp(-22 * dt)) } // knees and elbows fold as the leg swings
    if (l.tip) { const up = max(0, sin(t * 9 + i * 2.2)) * (p.steps || 0) + max(0, sin(t * 0.9 + i * 2.4)) ** 10 * 0.5; l.rotation.z = l.side * (up * 0.28 + arm * 0.22 - strike * 0.1); l.tip.rotation.z = l.side * (up * 0.2 - arm * 0.3 + strike * 0.12) } // a crab lifts its legs one by one
  })
  if (p.pinch) b.position.y = -arm * 0.22
  if (p.pops) prance(p, t, dt, arm, strike, run, step, back)
  p.root.scale.setScalar(size); return fwd
}
const ROLL = 0.8, LIE = 1.7, SIT = 2.8, BACK = 2.8, STAG = 0.45; let hurt = 0, stag = 0, stagA = 0, still = 0 // seconds left of being knocked down, and of a stagger (from which side); still: the short slow moment as a hit lands
// What weapons leave in the air: a glowing arc behind the blade, a ripple where the hammer lands, star bolts, candy sparkles.
const arcGeo = new T.RingGeometry(1.3, 2.3, 24, 1, PI / 2, 2.2).rotateX(PI / 2), arcFx = new T.Mesh(arcGeo, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false }))
arcGeo.setAttribute('color', new T.Float32BufferAttribute(Array.from({ length: 50 }, (_, i) => [1, 1, 1, (1 - i % 25 / 24) ** 1.5 * (i < 25 ? 0.15 : 1)]).flat(), 4)); arcFx.position.y = 0.8; hero.body.add(arcFx)
const ripple = new T.Mesh(wave.geometry, fxMat('#ffd58a')); ripple.rotation.x = PI / 2; scene.add(ripple); let rippled = 9 // seconds since the last slam
const bolts = [0, 1, 2].map(() => { const p = prizes.zoom.clone(); scene.add(p); return p })
const CANDY = ['#ff8fc0', '#8fe3ff', '#fff3a0', '#b7f0a0'].map(c => new T.Color(c)), candy = (p, n) => { burst(p, n, 3, 1.5); for (let i = 1; i <= n; i++) leafMesh.setColorAt((nextLeaf - i) % LEAVES, CANDY[i % 4]) }
const windup = q => q < 0.2 ? -ease(q / 0.2) : q < 0.5 ? mix(-1, 1, ease((q - 0.2) / 0.3)) : 1 - ease((q - 0.5) / 0.5) // back, swing across, rest
function castStars(b, q, n) { // from the tip of the wand, over in an arc, to whoever is next
  const p = clamp((q - 0.04) / 0.4); if (!p || p == 1) return
  b.tip ??= hero.held.localToWorld(new T.Vector3(0, 0, 1))
  for (let i = 0; i < n; i++) {
    const o = bolts[i], big = !b.pal || boss.pals[0].wild, f = !boss || !game.foe() ? foes.find(f => f.i == s.i) : b.pal ? boss.pals[max(0, b.pal - 1 - (big ? 0 : i))] : boss, to = f.root.position
    v3.set(to.x, to.y + (f == boss ? boss.big * 1.5 : 0.6), to.z + (f == boss ? 1.5 : 0)); o.position.lerpVectors(b.tip, v3, p)
    o.position.x += sin(PI * p) * (i - (n - 1) / 2) * 1.6; o.position.y += sin(PI * p) * 1.5; o.rotation.z = clock * 6; o.scale.setScalar((0.5 + 0.3 * sin(PI * p)) * heroSize); o.visible = true
  }
}
function actHero(dt) {
  const h = hero, r = h.root, b = s.beat, m = s.mode, e = s.enc[s.i], foe = game.foe()
  // knocked down: rolls over and over along the ground (to ROLL), lies on one side facing us (to LIE), sits up seeing stars (to SIT), gets up.
  const rush = dt * (b?.st == 'hit' ? 8 : 1); hurt = max(0, hurt - rush); stag = max(0, stag - rush)
  const ow = hurt && b?.st != 'hit' ? DOWN - hurt : 0, flying = ow > 0 && ow < ROLL, sat = ow >= LIE && ow < SIT
  const walking = (m == 'walk' && !loading) || (e?.type == 'gap' && b?.st == 'hit'), sitting = m == 'camp' || m == 'go' || sat
  hop = max(0, hop - dt); let y = hop ? sin(PI * hop / 0.45) * 0.55 : 0, fwd = 0, side = 0, spin = 0, twist = 0, armR = 0.1, armL = walking ? sin(walked) * 0.6 : 0, elbow = walking ? 0.7 : 0.35, turn = PI, wrist = 0, squash = 1
  arcFx.visible = false; for (const o of bolts) o.visible = false
  if (walking) walked += dt * 11
  h.legs.forEach((l, i) => { l.rotation.x = sitting ? -1.35 : walking ? sin(walked + i * PI) * 0.6 : l.rotation.x * 0.85 })
  h.legs.forEach((l, i) => lean(l.low, 'x', sitting ? 0.7 : walking ? max(0, -cos(walked + i * PI)) * 1.2 : y || flying ? 0.9 - i * 0.5 : 0, dt, 20)) // knees bend as a leg comes forward, and in the air
  h.body.position.y = sitting ? -0.24 : walking ? abs(sin(walked)) * 0.05 : sin(clock * 2) * 0.012
  if (b?.st == 'hit') {
    const q = clamp(b.t / b.dur), arc = sin(PI * q), lunge = (a, R) => { side = go * sin(a) * R; fwd = go * cos(a) * R; turn = PI - a }; let go = arc // go: how far along the way to the target
    elbow = 1.1 * (1 - ease((q - 0.2) / 0.15)) * ease(q / 0.1); armL = 0.7 * arc // cocks its arm, then straightens it into the blow
    if (e.type == 'gap') { y = arc * 2; armR = -2.5 * arc }
    else if (b.blast) { armR = -2.9 * (1 - ease((q - 0.25) / 0.2)) - 0.4; y = arc * 0.5; twist = ease(q / 0.5) * 2 * PI }
    else {
      const w = s.weapon?.type, mv = b.move, one = ease(q / 0.75) * 2 * PI, late = mv == 'jabs' ? 0.72 : 0.55
      if (w == 'HAMMER') go = ease(q / 0.42) * (1 - ease((q - 0.6) / 0.4))
      if (w == 'SPEAR') go = 0.85 * (1.12 * ease((q - 0.2) / 0.22) - 0.12 * ease(q / 0.2) - ease((q - late) / (1 - late)) - (mv == 'jabs' ? 0.4 * sin(PI * clamp((q - 0.42) / 0.28)) : 0))
      if (w == 'WAND') go = -0.12 * arc // stays back
      if (b.pal && !boss.pals[0].wild) lunge(around(max(0, b.pal - 2), boss.pals.length), ring(boss.pals.length) - 0.4); else if (foe && boss) { b.aim ??= b.pal ? boss.pals[max(0, b.pal - (boss.pals[0].wild ? 1 : 2))].root.position.x : boss.x || 0; side = go * (b.pal ? 1 : 0.8) * b.aim } else if (e.type == 'foe') lunge(around(e.row - 1, e.n), ring(e.n) - 1); if (foe && !(b.pal && !boss.pals[0].wild)) fwd = go * (STOP[e.type] - (e.type == 'boss' ? 2.8 : 2.2)); armR = mix(-2.7, 0.4, ease((q - 0.25) / 0.25))
      if (w == 'SWORD' || w == 'AXE') { // blade held out flat, sweeping around
        const back = mv.startsWith('back') ? -1 : 1, slash = mv.endsWith('slash'), wide = w == 'AXE' ? 1.25 : 1; armR = -1.5; wrist = 2.25
        twist = back * (slash ? windup(q) * 1.3 : one); y = arc * (mv == 'cyclone' ? 1.6 : mv == 'whirl' ? 0.8 : 0.25)
        arcFx.visible = true; arcFx.scale.set(back * wide, 1, wide); arcFx.material.color.set(s.weapon.color); arcFx.material.opacity = 0.85 * sin(PI * clamp(slash ? (q - 0.2) / 0.45 : q / 0.8))
      } else if (w == 'HAMMER') { // up high, then down on the ground
        const down = ease((q - 0.18) / 0.2); y = sin(PI * clamp(q / 0.42)) * (foe ? 2.4 : 1.7) + sin(PI * clamp((q - 0.6) / 0.4)) * 0.4; armR = mix(-2.7, 0.4, down); wrist = down * 0.7
        if (mv == 'spinslam') twist = ease(q / 0.4) * 2 * PI; if (mv == 'flipslam') spin = -ease(q / 0.4) * 2 * PI
      } else if (w == 'SPEAR') { armR = -1.5; wrist = mv == 'vault' ? 2.5 : 2.25; spin = -0.25 * max(0, go); y = arc * (mv == 'vault' ? 1.5 : 0.1) }
      else if (w == 'WAND') { armR = mix(-2.6, -1.2, ease((q - 0.05) / 0.2)); wrist = 1.4; y = arc * 0.35; if (mv == 'starspin') twist = one; castStars(b, q, b.pal && !boss.pals[0].wild ? 3 : 1 + (s.hits - 1) % 3) }
      else if (w == 'LOLLIPOP') { // boing, boing
        const up = sin(PI * (q < 0.42 ? q / 0.42 : (q - 0.42) / 0.58)); y = up * (q < 0.42 ? 1.6 : 0.9); armR = 0.4 - 3 * up; squash = 0.85 + 0.25 * up; squash = mix(1, squash, ease(q / 0.15) * (1 - ease((q - 0.85) / 0.15)))
        if (mv == 'boingspin') twist = one; if (mv == 'boingflip') spin = -one
      } else y = arc * (mv == 'leap' ? 1 : 0.5) * (foe ? 2 : 1)
      if (q > 0.42 && !b.landed) { b.landed = 1; if (w == 'HAMMER') { rippled = 0; ripple.material.color.set(s.weapon.color); ripple.position.set(side, 0.2, -s.d - fwd) } if (w == 'LOLLIPOP') candy(v3.set(side, 1.2, -s.d - fwd - 0.6), 16) }
    }
  } else if (b?.st == 'wind' && !b.lands) { // rolls clear all by itself
    const q = clamp((b.t - WIND + 0.4) / 0.75); if (b.atk == 'slam') y = sin(PI * q) * 1.6; else { side = sin(PI * q) * -2; spin = -ease(q) * 2 * PI }
  } else if (s.dash && m == 'walk') { spin = -ease(1 - s.dash / 0.45) * 2 * PI; hop = 0 }
  if (b?.st == 'ready' && (e.type == 'foe' || (s.pals && !boss.pals[0].wild))) turn = PI - (foe ? around(max(0, s.pals - 2), boss.pals.length) : around(e.row - 1, e.n)) // faces whoever is next
  if (m == 'win' || m == 'end') { y += abs(sin(clock * 2.6)) * 0.22; armR = -2.8; if (s.t > 3 && e?.type == 'boss') turn = PI + 0.9 * sin(clock * 0.4) }
  if (m == 'win' || m == 'end') { elbow = 0.4 + 0.4 * sin(clock * 5.2); wrist = 2.7 } // weapon held high
  if (m == 'open') armR = -1.3 * sin(PI * clamp(s.t))
  const reel = sin(PI * stag / STAG); side -= sin(stagA) * reel * 0.6; fwd -= cos(stagA) * reel * 0.6; y += reel * 0.2 // a minion's nip: staggers away from it
  if (hurt) { const t = DOWN - hurt, q = clamp(t / ROLL); if (ow) y = 0; fwd -= BACK * (1 - (1 - q) ** 2) * (1 - ease((t - SIT) / (DOWN - SIT))); y += sin(PI * clamp(q / 0.45)) * 0.9 + sin(PI * clamp((q - 0.45) / 0.3)) * 0.35 + sin(PI * clamp((t - SIT) / (DOWN - SIT))) * 0.4 }
  if (ow && ow < SIT) armR = flying ? -2.6 : 0.5
  const calm = !b || b.st == 'ready'; lean(h.head, 'y', calm && !walking && !ow ? sin(clock * 0.7) * 0.22 : 0, dt); lean(h.head, 'x', walking ? -0.05 : calm ? sin(clock * 1.1) * 0.05 : 0, dt); h.head.rotation.z = sat ? sin(ow * 6) * 0.25 : 0
  for (const o of h.eyes) o.scale.y = ow || stag ? 0.001 : 0.08; h.mouth.visible = !(h.ow.visible = !!(ow || stag))
  r.position.set(side, y, -s.d - fwd); r.rotation.x = cos(stagA) * reel * 0.45; r.rotation.z = sin(stagA) * reel * 0.45; r.rotation.y += (turn - r.rotation.y) * min(1, dt * (b?.st == 'hit' ? 16 : 6))
  h.body.rotation.y = twist + (walking ? sin(walked) * 0.14 : 0); h.body.rotation.x = spin * -1 + (walking && !spin ? 0.08 : 0); if (spin) { h.body.position.z = 0; const c = 0.75; h.body.position.y = c - c * cos(spin); h.body.position.z = c * sin(spin) } else h.body.position.z = 0
  h.body.rotation.z = 0; h.body.position.x = 0
  if (ow) {
    const lay = ease(ow / 0.2) * (1 - ease((ow - LIE) / 0.35)), wig = hop ? sin(hop * 28) * 0.14 : 0 // a press while down: wriggles
    if (ow < ROLL) h.body.rotation.set(-3 * PI * (1 - (1 - ow / ROLL) ** 1.6), 0, lay * PI / 2); else h.body.rotation.set(0, PI * (1 - ease((ow - SIT) / 0.35)), -lay * PI / 2 + wig)
    const c = 0.75; v3.set(0, c, 0).applyEuler(h.body.rotation); h.body.position.set(-v3.x, c - v3.y - 0.36 * lay - (sat ? 0.24 * (1 - lay) : 0), -v3.z)
  }
  stars.visible = ow > ROLL; if (stars.visible) { r.updateMatrixWorld(true); h.head.getWorldPosition(stars.position); stars.position.y += (0.5 + 0.55 * ease((ow - LIE) / 0.35)) * heroSize; stars.rotation.y = clock * 3; stars.scale.setScalar(max(0.001, 1.5 * heroSize * ease((ow - ROLL) / 0.3) * (1 - ease((ow - SIT) / 0.35)))) }
  actDust(dt); rippled += dt; ripple.visible = rippled < 0.7; if (ripple.visible) { const k = rippled / 0.7, z = (0.6 + ease(k) * 3) * heroSize; ripple.scale.set(z, z, 3); ripple.material.opacity = 0.8 * (1 - k) }
  h.body.scale.y = squash; lean(h.lowR, 'x', -elbow, dt, 16); lean(h.lowL, 'x', flying ? -0.2 : walking ? -0.8 : b?.st == 'hit' ? -0.9 : -0.4, dt); lean(h.sword, 'x', wrist + elbow, dt, 16); const rest = b?.st != 'hit'; lean(h.held, 'x', rest ? -1.3 : -0.75, dt, 16); lean(h.held, 'y', rest ? -0.75 : 0, dt, 16); lean(h.held, 'z', rest && ['HAMMER', 'AXE', 'LOLLIPOP'].includes(s.weapon?.type) ? PI / 2 : 0, dt, 16) // carried out to the side, clear of the face, flat side showing
  lean(h.armR, 'x', armR, dt, 16); lean(h.armL, 'x', flying ? -2.6 : armL, dt)
  h.cape.rotation.x = 0.16 + (walking ? 0.28 : 0) + sin(clock * 2.2) * 0.07; h.ember.position.y = 1.55 + sin(clock * 1.7) * 0.12; h.ember.position.x = 0.65 + sin(clock * 0.9) * 0.08
}
// Minions spot the knight, come running each in their own way, bump into them, and go flying when bonked.
const nip = k => { const w = nips(s); return w?.k == k ? sin(PI * clamp((w.t - BUMP + 0.4) / 0.75)) : 0 } // minion k's run at the knight, 0 to 1 and back
// Gangs circle the knight. Where number j of n stands: an angle, 0 straight ahead, leaving a gap behind for the camera.
const around = (j, n) => n > 1 ? (j - (n - 1) / 2) * min(1.5, 4.4 / (n - 1)) - (n > 2 ? 0.4 : 0) : 0, ring = n => 2.1 + max(0, n - 4) * 0.2
function circle(f, dt, a, on, R) { // slides from wherever it stood into its place in the ring, facing the knight
  f.ring = (f.ring || 0) + ((on ? 1 : 0) - (f.ring || 0)) * (1 - exp(-5 * dt)); if (!on && f.ring < 0.01) f.ring = 0
  const r = f.root, w = f.ring, away = max(0, sin(clock * 1.3 + a * 4)) ** 6 * clamp(R - 1.1) // now and then a hop back
  a += sin(clock * 0.9 + a * 5) * 0.12; f.a = a; R += away * 0.7 - 0.25 * max(0, sin(clock * 2.6 + a * 3)); r.position.y += away * 0.5 * w // little sidesteps and lunges, one after another
  r.position.x = mix(r.position.x, sin(a) * R, w); r.position.z = mix(r.position.z, -s.d - cos(a) * R, w); return -a * w
}
function launch(f, i) { f.fly = 0.001; f.way = f.ring > 0.5 && abs(f.a) > 0.2 ? sin(f.a) * 1.4 : i % 2 ? 1 : -1; f.back = f.ring > 0.5 ? max(-0.25, cos(f.a)) : 1; burst(f.root.position, 12, 2.4) }
function flyOff(f, dt, size) { // wheee
  const r = f.root; f.fly += dt; const q = f.fly / 0.9; r.visible = q < 1; if (!r.visible) return
  r.position.x += f.way * 6 * dt; r.position.z -= 9 * f.back * dt; r.position.y = 0.3 + sin(PI * q) * 3; r.rotation.x -= 9 * dt; r.scale.setScalar(size * (1 - ease((q - 0.7) / 0.3) * 0.99))
}
// Helpers beside a boss. Each bonk sends some flying (three minions, or one wild pal), then it's the boss's turn.
function actPals(dt) {
  const b = s.beat, n = boss.pals.length; if (!n) return
  const here = !!game.foe() && !boss.friend, landing = b?.st == 'hit' && b.t < b.dur * 0.4
  if (!here) boss.left = boss.friend ? 0 : n; else if (s.mode == 'walk' || s.mode == 'intro') boss.left = n; else if (!landing) boss.left = s.pals
  boss.pals.forEach((f, i) => {
    const r = f.root, big = !!f.wild
    if (i >= boss.left && !f.fly) launch(f, i)
    if (f.fly) return flyOff(f, dt, f.size)
    r.visible = boss.root.visible; if (!r.visible) return
    const t = clock + i * 1.3, slot = big ? (i % 2 ? 1 : -1) * 3.4 : (i - (n - 1) / 2) * (boss.big > 1.5 ? 1.45 : 1.25), fwd = actCreature(f, dt, f.size, here && b?.st == 'wind' ? { ...b, atk: big ? b.atk : 'charge' } : null, 2)
    r.position.set(slot + sin(t * 1.2) * (big ? 0.5 : 0.2) + (boss.x || 0) * (big ? 0.4 : 0.15), abs(sin(t * (big ? 2.5 : 5))) * (big ? 0.15 : 0.4), -boss.d + (big ? 0.3 : boss.big > 1.5 ? 3.1 + (i % 2) * 0.8 : 2.1 + (i % 2) * 0.7) + fwd * (big ? 1 : 0.6)); const leap = here ? nip(s.pals - 1 - i) : 0; r.position.y += leap * 0.4; f.body.rotation.x = leap * 0.5; if (big) { r.position.x *= 1 - leap * 0.8; r.position.z = mix(r.position.z, -s.d - 1.9 * f.size, leap) } f.face = big ? Math.atan2(-r.position.x, 7) : circle(f, dt, around(i, n), here && s.mode == 'beat', mix(ring(n) + 0.6, 1.1, leap))
  })
}
function actMinion(f, dt) {
  const r = f.root, b = s.beat, mine = f.i == s.i && s.mode == 'beat', d = s.enc[f.i].d, t = clock + f.i * 0.7
  if (!f.fly && (f.i < s.i || (mine && b.st == 'hit' && !b.dodge && b.t > 0.2))) launch(f, f.i)
  if (f.fly) return flyOff(f, dt, f.look.size)
  if (!(r.visible = d - s.d < 38)) return // too far to matter: save the drawing time
  actCreature(f, dt, f.look.size, null, 0)
  const near = d - s.d, seen = near < 14, run = ease((14 - near) / 9)
  f.saw = seen ? (f.saw || 0) + dt : 0
  const move = f.look.move; let x = 0, y = abs(sin(t * 2)) * 0.1, turn = 0
  if (seen) {
    y = f.saw < 0.4 ? sin(PI * f.saw / 0.4) * 0.8 : abs(sin(t * 6)) * 0.35 // a surprised jump, then off they go
    if (move == 1) turn = sin(t * 3) * 0.7                              // waddle
    if (move == 2) y *= 2.4                                             // big bounces
    if (move == 3) { x = sin(t * 2.2) * 1.1 * clamp(near / 6); y *= 0.2 } // slide side to side
    if (move == 4) y = 0.8 + sin(t * 3) * 0.35                          // flutter
    if (move == 5) { x = sin(t * 3) * 0.8 * clamp(near / 6); turn = sin(t * 3) * 0.5 } // sneaky zigzag
    f.legs.forEach((l, i) => { l.rotation.x = sin(t * 12 + i * PI) * 0.7 })
  }
  r.position.set(s.enc[f.i].x + x * 0.6, y, min(-d + run * 2.6, -s.d - 1.5 * heroSize - (d - s.d > 3 ? 0.4 : 0))); const e = s.enc[f.i], leap = s.enc[s.i].type == 'foe' ? nip(f.i - s.i) : 0, dodge = mine && b.dodge ? sin(PI * clamp(b.t / b.dur)) : 0 // hops back out of reach
  if (dodge && !b.pop) { b.pop = 1; sfx.dodge(false) }
  r.position.y += leap * 0.3 + dodge * 1.1; f.body.rotation.x = leap * 0.5 - dodge * 0.3; r.rotation.y = turn * (1 - (f.ring || 0)) + circle(f, dt, around(e.row - 1, e.n), s.i > f.i - e.row && near < STOP.foe + 3, (mix(ring(e.n), 1.1, leap) + dodge * 1.6) * (1 + (heroSize - 1) * 0.6))
}
function actPrizes(dt) {
  const e = s.enc[s.i], opening = s.mode == 'open' && e.type == 'chest', b = s.beat, q = s.t / OPEN.chest
  const now = s.prize == 'armor' ? 'armor' + (s.armor - 1) % 4 : s.prize
  if (worn != outfit() && (!opening || q > 0.92)) { wear(); burst(v3.copy(hero.root.position).setY(1), 24, 2.5) } // put it on!
  for (const k in prizes) { // floats up out of the chest, then into the knight
    const p = prizes[k]; if (!(p.visible = opening && now == k && q > 0.2)) continue
    const up = ease((q - 0.2) / 0.3), into = ease((q - 0.7) / 0.3); p.position.set(0, mix(0.5, 2.3, up) - into * 1.2, mix(-e.d, -s.d, into)); p.rotation.y = clock * 2; p.scale.setScalar(0.4 + up * 0.8 - into * 0.6)
  }
  heroSize += ((s.giant ? 2 : 1) - heroSize) * (1 - exp(-5 * dt)); hero.root.scale.setScalar(heroSize)
  if (s.zoom && s.mode == 'walk' && (trail += dt) > 0.07) { trail = 0; burst(v3.copy(hero.root.position).setY(0.4), 1, 1) }
  buds.forEach((f, i) => { // buddies trot along and jump in on every bonk
    const r = f.root, hit = s.mode == 'beat' && b.st == 'hit' ? sin(PI * clamp(b.t / b.dur)) : 0, run = s.mode == 'walk', side = [1.3, -1.3, 0][i] * heroSize
    actCreature(f, dt, 0.62, null, 0); f.hop = max(0, (f.hop || 0) - dt / 1.3)
    const reach = game.foe() ? STOP[e.type] - 2 : 1.2
    f.at = f.at || r.position.clone(); f.at.lerp(v3.set(side, 0, -s.d + (i == 2 ? 1.9 : 0.7)), 1 - exp(-(f.hop ? 2.5 : 9) * dt))
    r.position.set(f.at.x, abs(sin(clock * (run ? 9 : 3) + i)) * (run ? 0.3 : 0.12) + sin(PI * f.hop) * 1.8 + hit * 1.3, f.at.z - hit * reach); r.rotation.y = PI
    if (run) f.legs.forEach((l, k) => { l.rotation.x = sin(clock * 12 + k * PI) * 0.7 })
  })
}
function actLevel(dt) {
  const b = s.beat, e = s.enc[s.i], foe = game.foe(), m = s.mode
  for (const f of foes) actMinion(f, dt)
  if (boss) {
    const fighting = foe && m != 'win', here = foe && (m == 'beat' || m == 'intro' || m == 'phase' || m == 'win' || m == 'end')
    const grew = n => 1 + (n > 1 && boss.rider ? 0.45 : n > 1 && boss.kind == 'king' ? 2.7 : n) * GROW, wantScale = foe ? grew(s.phase) : 1, // a rider is tall enough, and heavy
      spec = turning(), big = reveal(), t0 = 1.6, change = spec?.snuff ? clamp((s.t - 4.15) / 0.9) : spec?.grab ? clamp((s.t - 4.95) / 0.8) : spec?.yarn ? clamp((s.t - 4.6) / 1) : spec?.dots ? +(s.t > 3.05) : spec?.climb ? +(s.t > 4.6) : spec?.spin ? +(s.t > 4.4) : spec?.melt ? +(s.t > 2.4) : spec?.hunt ? clamp((s.t - 5.2) / 0.9) : spec?.pack ? clamp((s.t - 5.45) / 0.9) : spec?.mount ? clamp((s.t - 4.35) / 1) : spec?.sneeze ? clamp((s.t - 4.55) / 0.9) : spec ? clamp((s.t - t0) / 3.4) : 1, grow = ease(change)
    bossScale = m == 'phase' ? mix(grew(s.phase - 1), wantScale, grow) : wantScale
    let size = boss.big * bossScale
    const won = (m == 'win' || m == 'end' || boss.friend) && (here || boss.friend)
    if (won) { boss.friend = 1; const q = m == 'win' ? ease((s.t - 0.4) / 1.2) : 1; size = mix(boss.big * grew(boss.phase || 0), boss.big * 0.38, q)  }
    else boss.phase = s.phase
    // lunges until its front meets the knight; when the knight rolls clear it falls short
    boss.hot = foe && m == 'beat' && b?.st == 'wind' && ((boss.kind == 'giant' && s.phase == 1) || (boss.kind == 'stag' && s.phase > 0) || (boss.kind == 'wolf' && s.phase == 2 && b.atk == 'sweep') || (boss.kind == 'dragon' && (s.phase == 1 || (s.phase == 2 && b.atk != 'sweep'))) || (boss.kind == 'lion' && (s.phase == 2 || (s.phase == 1 && (b.atk == 'slam' || (s.turns >> 1) % 2))))) ? b.atk : foe && m == 'beat' && b?.st == 'wind' && boss.kind == 'king' ? (s.phase == 1 ? 'puppet' : s.phase ? { slam: 'roots', orb: 'leaves' }[b.atk] || '' : s.turns % 2 ? '' : 'melt') : foe && m == 'beat' && b?.st == 'wind' && boss.trick?.[b.atk] || '' // new tricks: lava and poison in the giant's and the stag's round two, the pack in the wolf's round three, the dragon's storm
    const rakes = boss.kind == 'dragon' && b?.st == 'wind' && b.atk == 'sweep' && s.phase != 1, stays = rakes || b?.atk == 'orb' || boss.hot == 'sweep' || (boss.trick && boss.hot) || (boss.kind == 'stag' && boss.hot == 'slam') || ((boss.kind == 'lion' || boss.kind == 'king') && !!boss.hot); boss.rake = rakes ? (s.turns % 2 ? 1 : -1) : 0 // a dragon breathes from where it is, from one side to the other
    const far = !foe || !b ? 0 : stays ? 0.7 : max(1, STOP[e.type] - size * (boss.quad ? 2 : 1.5) - (heroSize - 1) * 0.5) * (b.lands && !(boss.kind == 'stag' && boss.hot && s.phase == 1) ? 1 : 0.55)
    const early = boss.hot == 'slam' && boss.kind == 'stag', pose = early ? { ...b, t: b.t < STOMP ? b.t * WIND / STOMP : b.t + WIND - STOMP } : boss.kind == 'lion' && boss.hot ? { ...b, atk: s.phase == 1 ? (b.atk == 'slam' ? 'slam' : 'orb') : { charge: 'slam', slam: 'charge', orb: 'orb' }[b.atk] } : boss.hot == 'puppet' ? { ...b, atk: 'orb' } : boss.hot == 'port' ? { ...b, atk: 'slam' } : boss.hot == 'dig' || boss.hot == 'roll' || boss.hot == 'five' || (boss.hot && boss.kind == 'wild') ? { ...b, atk: 'dig' } : b // the poison stag stomps well before the beat, and leaves the rest to its mushrooms
    const go = actCreature(boss, dt, size, foe && b ? pose : spec?.snuff ? (s.t > 0.5 && s.t < 2.4 ? { st: 'wind', atk: 'orb', t: clamp((s.t - 0.5) / 0.5) * 0.68 } : s.t > 5.2 && s.t < 6.9 ? { st: 'wind', atk: 'slam', t: clamp((s.t - 5.2) / 0.6) * 0.68 } : null) : spec?.grab ? (s.t > 1.35 && s.t < 2.75 ? { st: 'hit', dodge: 1, t: 0.5 * ease((s.t - 1.35) / 0.3), dur: 1 } : s.t > 3.1 && s.t < 3.7 ? { st: 'wind', atk: 'charge', t: WIND } : s.t > 5.95 && s.t < 7.1 ? { st: 'wind', atk: 'slam', t: clamp((s.t - 5.95) / 0.55) * 0.68 } : null) : spec?.yarn ? (s.t > 2.65 && s.t < 4.4 ? { st: 'wind', atk: 'charge', t: WIND } : s.t > 5.95 && s.t < 7 ? { st: 'wind', atk: 'slam', t: clamp((s.t - 5.95) / 0.6) * 0.68 } : null) : spec?.dots ? (s.t > 6.3 && s.t < 7.2 ? { st: 'wind', atk: 'slam', t: clamp((s.t - 6.3) / 0.5) * 0.68 } : null) : spec?.climb || spec?.spin ? (s.t > 5.3 && s.t < 6.8 ? { st: 'wind', atk: 'slam', t: clamp((s.t - 5.3) / 0.7) * 0.68 } : null) : spec?.hunt ? (s.t > 3.2 && s.t < 4.95 ? { st: 'wind', atk: 'charge', t: WIND } : s.t > 5.6 && s.t < 6.8 ? { st: 'wind', atk: 'slam', t: clamp((s.t - 5.6) / 0.7) * 0.68 } : null) : spec?.mount ? (s.t > 5.75 && s.t < 6.95 ? { st: 'wind', atk: 'slam', t: clamp((s.t - 5.75) / 0.6) * 0.68 } : null) : spec?.sneeze ? (s.t > 6.15 && s.t < 7 ? { st: 'wind', atk: 'slam', t: clamp((s.t - 6.15) / 0.6) * 0.68 } : null) : spec?.pack ? (s.t > 5.5 && s.t < 6.8 ? { st: 'wind', atk: 'slam', t: clamp((s.t - 5.5) / 0.6) * 0.68 } : null) : spec && s.t > 4.6 && s.t < (spec.melt ? 6.3 : 6.6) ? { st: 'wind', atk: 'slam', t: clamp((s.t - 4.6) / 0.8) * 0.68 } : null, far), fwd = boss.fwd = mix(boss.fwd || 0, go, 1 - exp(-35 * dt)), near = far && !stays ? clamp(fwd / far) : 0
    // prowls from side to side, always watching the knight; holds still to attack
    const prowl = foe && m == 'beat' && !won, moving = prowl && (b.st != 'wind' || b.t > WIND + 0.5) && s.idle < 25
    if (moving) boss.pace = (boss.pace || 0) + dt
    const wasX = boss.x || 0; boss.x = wasX + ((prowl ? sin((boss.pace || 0) * 1.5) * (e.type == 'boss' ? 2.8 : 1.9) : 0) - wasX) * (1 - exp(-4 * dt)); boss.face = won ? 0 : Math.atan2(-boss.x * (1 - near), STOP[e?.type] || 7)
    const steps = boss.steps = clamp(abs(boss.x - wasX) / max(dt, 0.001) / 2) * (moving ? 1 : 0); if (moving && !(boss.up > 0.5)) boss.legs.forEach((l, i) => { l.rotation.x = sin(clock * 9 + (i + (i >> 1)) * PI) * (boss.whip ? 0.65 : 0.45) * steps }) // four legs trot: opposite corners together
    const knock = b?.st == 'hit' && b.blast && foe ? sin(PI * clamp((b.t / b.dur - 0.45) / 0.55)) * 1.6 : 0
    // between hits it steps in, backs off, and feints a quick lunge
    const wander = moving && b.st == 'ready' ? sin(boss.pace * 1.1) * 0.9 + max(0, sin(boss.pace * 2.3)) ** 8 * 1.1 : 0; boss.step = mix(boss.step || 0, wander, 1 - exp(-6 * dt))
    // dodges: leaps aside, swoops up, or holds its ground behind its arms
    const style = foe && b?.dodge ? dodgeStyle(boss) : '', dg = style ? sin(PI * clamp(b.t / b.dur)) : 0; if (style) b.side ??= boss.x > 0 ? -1 : 1
    let z = -boss.d + (won ? 0 : fwd - knock + boss.step - dg * (style == 'guard' ? 0.5 : 1.2)), y = moving ? abs(sin(clock * 4.5)) * 0.22 * steps : 0
    y += dg * (style == 'swoop' ? 2.4 : style == 'aside' ? 1.3 : 0)
    if (foe && b?.st == 'wind' && b.atk == 'slam' && !(boss.trick && boss.hot)) y += sin(PI * clamp((pose.t - WIND + 0.4) / 0.38)) * 0.9 // leaps, and lands on the beat
    // How a boss changes, all in plain sight: it sinks to the ground, beaten; then the new power spreads over it, piece by piece; then it rises.
    const h = boss.head; if (h) boss.headX ??= h.rotation.x // the twins have two
    if (!spec) boss.slump = 0
    if (spec) {
      const down = spec.yarn || spec.dots ? 0 : spec.snuff || spec.grab ? 0.45 * ease(s.t / 0.35) * (1 - ease((s.t - 0.4) / 0.25)) : spec.climb ? 0.75 * ease(s.t / 0.4) * (1 - ease((s.t - 0.5) / 0.2)) : spec.spin ? 0.5 * ease(s.t / 0.4) * (1 - ease((s.t - 0.5) / 0.35)) : spec.mount ? 0.3 * ease(s.t / 0.6) * (1 - ease((s.t - 2.4) / 0.5)) : spec.sneeze ? 0.7 * ease((s.t - 0.45) / 0.45) * (1 - ease((s.t - 1.75) / 0.4)) : spec.pack ? 0.35 * ease(s.t / 0.5) * (s.t < 1.5) : spec.hunt ? ease(s.t / 0.5) * (1 - ease((s.t - 0.7) / 0.5)) : ease(s.t / 1.1) * (1 - ease((s.t - (spec.melt ? 5 : 4.5)) / 1)), lift = spec.melt ? 5 : t0 + 0.6
      y -= down * size * (boss.sink || (boss.quad ? 0.72 : 0.58)); lean(boss.root, 'x', down * (boss.quad ? 0.06 : 0.16), dt); boss.slump = down; if (down || !(spec.hunt || spec.pack || spec.sneeze || spec.mount || spec.climb || spec.spin || spec.yarn || spec.dots || spec.snuff || spec.grab)) boss.legs.forEach((l, i) => { if (boss.waist && l.low) { l.rotation.x = down * 0.1; l.low.rotation.x = down * 1.5 } else l.rotation.x = down * (boss.quad && i < 2 ? -1.1 : 1.1) }) // on its knees
      boss.neck?.forEach((g, i) => { g.rotation.x += down * (i < boss.neck.length - 1 || !i ? 0.22 : -0.2) })
      h.rotation.x = boss.headX + 0.55 * ease(s.t / 0.9) - 1.05 * ease((s.t - lift) / 1) + 0.5 * ease((s.t - 6.3) / 0.9)
      const p = props[spec.prop]; if (p) { p.visible = true
        const q = ease((s.t - 1.4) / 1.4), gulp = ease((s.t - 2.8) / 0.15); boss.jaw.localToWorld(tip.set(0, 0.2, 0.9)); p.visible = gulp < 1; p.position.set(mix(6, tip.x, q), mix(12.5, tip.y, q) + sin(PI * q) * 1.5, mix(-boss.d - 15, tip.z, q)); p.scale.setScalar(max(0.001, size * mix(1.9, 0.5, q) * ease((s.t - 0.5) / 0.8) * (1 - gulp))) }
      if (s.t >= big && s.t - dt < big) { sfx.thud(); burst(v3.set(0, 1, -boss.d), 40, 6, 2) }
    } else { for (const k in props) props[k].visible = false; if (h) h.rotation.x += (boss.headX - h.rotation.x) * min(1, dt * 5) }
    shed(dt, spec, size, t0)
    boss.grow.forEach((_, i) => grown(boss, i, won && (boss.kind == 'dragon' || boss.kind == 'lion') ? +(m == 'win' && s.t < 0.6) : won || s.phase > i + 1 ? 1 : s.phase == i + 1 ? change : 0))
    if (spec) { at.set(...spec.at); boss.body.localToWorld(at) }
    if (boss.belly) { const blink = clock % 4 < 0.25 ? 0.12 : 1; boss.belly.children.forEach(o => { if (o.isMesh) o.scale.y *= blink }) }
    form(boss, won ? (boss.rider || boss.kind == 'dragon' || boss.kind == 'lion' ? (m == 'win' && s.t < 0.6 ? 2 : 0) : s.region == LAST && m == 'win' ? 2 + ease((s.t - 0.4) / 1.2) : s.region == LAST ? 3 : boss.phase || 0) : !foe ? 0 : spec && change < 1 && !(spec.pack && s.t > 2) ? s.phase - 1 + change : s.phase, at, size * (spec?.reach || 6), spec?.rim)
    if (boss.orbit) boss.orbit.rotation.y = clock * 0.7
    if (!won) boss.root.position.x = boss.x * (1 - near) + (style == 'aside' ? dg * 2.6 * b.side : 0)
    if (boss.flies) { // dragons take off: baby ones always, the big one from round two
      const go = !won && foe && (boss.flies < 1 || s.phase > 0) && !(m == 'phase' && s.t < 5 && !(spec?.climb && s.t > 0.5) && !(spec?.spin && s.t > 0.4)); boss.up = (boss.up || 0) + ((go ? 1 : 0) - (boss.up || 0)) * (1 - exp(-2 * dt)); if (boss.up < 0.01) boss.up = 0
      y += boss.up * (1 * boss.flies + sin(clock * 2.5) * 0.3); boss.legs.forEach((l, i) => {
        const w = b?.st == 'wind' ? ease(b.t / 0.6) * (1 - ease((b.t - WIND + 0.25) / 0.2)) : 0, claws = i < 2 && !rakes ? w * (sin(clock * 11 + i * PI) * 0.45 - 1) : 0 // lifts its front claws before it pounces
        l.rotation.x += ((0.55 + sin(clock * 2.5 - i * 1.3) * 0.45) * boss.up * (1 - w * (i < 2)) + claws - l.rotation.x) * (1 - exp(-12 * dt)) * max(boss.up, claws ? 1 : 0)
        if (l.foot) { const f = boss.up * (1 - claws * 0.3); if (l.hock) lean(l.hock, 'x', -l.low.rotation.x * 0.6 + boss.up * (0.35 + sin(clock * 2.5 - i) * 0.2), dt, 14); lean(l.foot, 'x', mix(-l.rotation.x - l.low.rotation.x - (l.hock?.rotation.x || 0), 0.75 + sin(clock * 5 - i * 1.4) * 0.25, clamp(f)), dt, 14) } // toes hang in the air, and lie flat on the ground
      })
    }
    if (won) { y = abs(sin(clock * 2.6)) * 0.3; if (e?.type != 'mini' || m == 'win') z = mix(-boss.d, -s.d - 2.2, m == 'win' ? ease((s.t - 1.2) / 1.5) : m == 'end' ? 1 : 0); boss.root.position.x = mix(0, m == 'end' ? 2.8 : 2.2, m == 'win' ? ease((s.t - 1.2) / 1.5) : 1) }
    boss.root.visible = boss.d - s.d < 60; boss.root.position.y = y; if (!won || m == 'win' || m == 'end') boss.root.position.z = z
    if (spec?.melt) meltBody(size); if (spec?.hunt) hunt(dt); if (spec?.pack) burstBody(size); if (spec?.sneeze) sneezeBody(size); if (spec?.climb) climbBody(size); if (spec?.spin) spinBody(size); if (boss.kind == 'lion') catBody(foe && !won ? b : null, dt, size, won); if (boss.kind == 'king') kingBody(foe && !won ? b : null, dt, size, won); if (boss.billows) stormBody(foe && !won && boss.hot ? b : null, size)
    if (boss.rider) { if (won) unseat(dt); else if (foe && (s.phase == 2 || spec?.mount)) ride(dt, spec, foe && b ? pose : null, size) }
    // a dragon flies one big lap, over the knight's head, behind us and back: while the knight is down, and to show off its new self
    const free = foe && !won && boss.flies && (boss.flies < 1 || s.phase > 0) && !(boss.trick && boss.hot), lap = clamp(!free ? 0 : m == 'phase' ? (spec?.spin || spec?.climb ? 0 : (s.t - 5.3) / 2) : b?.lands && !b.ice ? (b.t - WIND - 0.35) / (DOWN - 0.45) : 0) % 1
    if (lap) {
      const a = mix(lap, ease(lap), 0.5) * 2 * PI, on = ease(min(lap, 1 - lap) / 0.14), r = STOP[e.type] + 2
      boss.root.position.x += sin(a) * r * 0.95; boss.root.position.z += (1 - cos(a)) * r; boss.root.position.y += on * 2.2 + (1 - cos(a)) * 1.2
      boss.root.rotation.y = on * (PI / 2 - a + (lap > 0.5 ? 2 * PI : 0)); boss.root.rotation.z = on * 0.45; if (!boss.lap) sfx.dodge(false)
    } else if (boss.lap) boss.root.rotation.z = 0
    boss.lap = lap; if (boss.kind == 'dragon') spineBody(boss, dt)
    if (boss.kind == 'dragon' && foe && !won) {
      const r = boss.root, t = b?.st == 'wind' ? b.t : 0, there = (t + BLOW - WIND) * 7.5 // how far past the knight the frost lands. It reaches the knight right on the beat, or passes just in front
      if (rakes) { h.rotation.x += 0.5 * ease(t / 0.35) * (1 - ease((t - WIND - 0.2) / 0.2)) - 0.7 * sin(PI * clamp(t / 0.4)); h.rotation.y = boss.rake * clamp(there * 0.09, -0.4, 0.4) }
      if (rakes && t > 0.35 && t < WIND + 0.22) breathe(dt, boss.rake * there, -s.d - (b.lands ? 2.2 * (1 - ease((t - 0.8) / 0.12)) : 2.2))
      else if (lap > 0.74 && lap < 0.95) { h.rotation.x += 0.4; breathe(dt, mix(-6, 6, (lap - 0.74) / 0.21), -s.d - 3.5) } // and on the wing, coming back: a line of frost right across the path
    }
    if (b?.st == 'hit' && foe && (!b.pal || b.blast) && b.t > b.dur * 0.45 && !b.pop) { b.pop = 1; if (style) { sfx.dodge(style == 'guard'); style == 'guard' ? burst(v3.set(boss.root.position.x, 2, z + 1.5 * size), 5, 1.6) : burst(v3.set(boss.root.position.x, 0.3, z), 8, 1.6, 1.6, DUST) } else burst(v3.set(boss.x, 2.6, -boss.d + 2), b.blast ? 50 : 14, b.blast ? 5 : 3, b.blast ? 2 : 1.3) }
    if (boss.hot && boss.kind == 'giant') { boss.root.updateMatrixWorld(true); molten(b) }
    if (boss.hot && boss.kind == 'wolf') { const o = ease(b.t / 0.25) * (1 - ease((b.t - 0.8) / 0.3)); boss.jaw.rotation.x = 0.1 + 0.65 * o; boss.neck[0].rotation.x -= 0.75 * o } // calls them
    if (boss.cheeks && !spec) { // runs up with a tickle in its nose
      const tickle = boss.hot == 'charge' && s.phase == 1, o = tickle ? ease((b.t - 0.25) / 0.5) * (b.t < SNEEZE) : 0, c = tickle ? ease((b.t - SNEEZE) / 0.06) * (1 - ease((b.t - SNEEZE - 0.4) / 0.35)) : 0; boss.cheeks.visible = o > 0; boss.cheeks.scale.setScalar(max(0.001, o * 1.2)); if (s.phase < 2) boss.swirls.forEach(g => { g.visible = false }); else boss.swirls.forEach((g, i) => { g.rotation.z = (i ? 1 : -1) * clock * 5 })
      if (o || c) { boss.neck[0].rotation.x += -o * 0.95 + c * 0.35; boss.jaw.rotation.x = 0.08 + o * 0.3 + c * 0.55; h.rotation.x = boss.headX - o * 0.6 + sin(b.t * 40) * 0.06 * o + c * 0.3 }
    }
    // what the baddie sends over
    const dist = foe ? STOP[e.type] : 6, q = b?.st == 'wind' && foe ? ease((b.t - WIND + 0.6) / 0.6) : 0, atk = boss.kind == 'wild' && boss.hot ? '' : b?.atk
    const shock = b?.st == 'wind' && foe && (b.lands || atk == 'slam') ? (b.t - WIND) / 0.4 : 0 // a ring of dust where it lands
    wave.visible = shock > 0 && shock < 1; if (wave.visible) { const r = 0.8 + 4 * (1 - (1 - shock) ** 2); wave.position.set(0, 0.2, -s.d - (b.lands ? 0 : 2)); wave.scale.set(r, r, 3); wave.material.opacity = 0.5 * (1 - shock) }
    gust.visible = atk == 'sweep' && !rakes && !boss.hot && q > 0 && q < 1; if (gust.visible) { gust.position.set(boss.x * (1 - q), 0.8, -boss.d + 1 + q * (dist - 3)); gust.material.opacity = 0.6 }
    const blast = b?.st == 'hit' && b.blast, from = boss.quad ? 3 * size : 2.7 * size, zz = boss.quad ? 2.4 * size : 1.5 * size
    const charged = !!foe && b && b.st != 'wind' && !blast && game.full()
    orb.visible = blast ? b.t < b.dur * 0.5 : charged || (atk == 'orb' && !boss.hot && b.st == 'wind' && q < 1)
    if (blast) { const r = ease((b.t / b.dur - 0.12) / 0.36); orb.position.set(boss.x * r, mix(3, from * 0.75, r), mix(-s.d, -boss.d + 1.5, r)); orb.scale.setScalar(1.4 + r * 2) }
    else if (charged) { orb.position.set(hero.root.position.x, hero.root.position.y + 2.7 + sin(clock * 3) * 0.1, hero.root.position.z); orb.scale.setScalar(1.2) } // big one ready!
    else if (orb.visible) { orb.position.set((1 - q) * (boss.x + 1.5 * size), mix(from, 0.8, q) + sin(PI * q) * 1.2, mix(-boss.d + zz, -s.d + (b.lands ? -0.3 : 1), q)); orb.scale.setScalar(ease(b.t / 0.8) * 1.5) }
    if (m == 'phase' && s.t > big && s.t < big + 1.7) { const k = (s.t - big) / 1.7; wave.visible = true; wave.position.set(0, 0.25, -boss.d); wave.scale.set(2 + k * 13, 2 + k * 13, 3); wave.material.opacity = 0.7 * (1 - k) } // power ripples out
    const power = won || !foe ? 0 : spec?.melt ? (s.t < 2.4 ? 1 - ease(s.t) : 2 * ease((s.t - 5) / 1.2)) : m == 'phase' ? s.phase - 1 + grow : s.phase // glows more every round
    aura.material.color.set(won || !s.phase ? '#ffb84d' : boss.kind == 'stag' ? '#86e03c' : boss.kind == 'dragon' ? '#7fc4ff' : boss.kind == 'lion' && s.phase == 2 ? '#7a8cff' : boss.kind == 'king' && s.phase == 1 ? '#a03cff' : '#ffb84d'); aura.material.opacity = boss.kind == 'dragon' && !boss.root.visible ? 0 : power * 0.32 * (boss.own ? boss.own.uFill.value ** 4 : 1); aura.position.set(boss.root.position.x, size * 2.2, boss.root.position.z - 2.5); aura.scale.setScalar(size * 8)
  } else aura.material.opacity = 0, wave.visible = gust.visible = orb.visible = false
  if (boss) actPals(dt)
  actPrizes(dt)
  friends.forEach((f, i) => {
    if (m == 'win' && s.region == LAST && s.t > 0.8) f.home.set([-3.4, 5.4, -6.4, 8.4, -9.6][i], 0, -s.d - [6, 6.5, 8, 8.5, 9][i])
    if (m == 'end') { f.home.set((i - 2) * 2.7 + (i > 1 ? 0.7 : -0.7), 0, -s.d + 1.6 - abs(i - 2) * 0.9); if (i == 2) f.home.set(-2.7, 0, -s.d - 2.4) }
    const turn = b?.st == 'hit' && (s.hits - 1) % 5 == i ? sin(PI * clamp(b.t / b.dur)) : 0
    const here = m == 'phase' ? clamp((s.t - 0.35 - i * 0.24) / 0.45) : 1; f.root.visible = here > 0; actCreature(f, dt, 0.55, null, 0); f.root.rotation.y = m == 'end' || (m == 'win' && s.t > 1.1) ? 0 : PI
    f.root.position.lerp(v3.copy(f.home), 1 - exp(-2 * dt)); f.root.position.y = abs(sin(clock * 2.4 + i)) * 0.25 + turn * 1.6; if (turn) f.root.position.z = f.home.z - turn * 5; if (here < 1) f.root.position.set(f.home.x * (1 + (1 - here) * 1.4), sin(PI * here) * 3, f.home.z + (1 - here) * 4)
  })
  s.enc.forEach((q, i) => {
    if (q.type == 'chest') level.chest(i, i < s.i ? 1 : i == s.i && m == 'open' ? clamp(s.t / 1.1) * (s.t < 1.3 ? 0.7 : 0.7 + 0.3 * ease((s.t - 1.3) / 0.4)) : 0)
    if (q.type == 'door') level.door(i < s.i ? 1 : i == s.i && m == 'open' ? ease(s.t / 1.5) : 0)
  })
  if (m == 'open' && e.type == 'chest' && s.t > 0.4 && !e.pop) { e.pop = 1; burst(v3.set(0, 0.8, -e.d), 24, 2.4) }
  level.camp(m == 'camp' ? ease(s.t / 1.5) : m == 'go' || m == 'title' ? 1 : 0); level.update(clock)
}
// ---------- what the gear does ----------
const kit = new T.Group(), moon = moonball(), ice = new T.Mesh(new T.IcosahedronGeometry(1, 3), fxMat('#8fd4f5')), ember = new T.Mesh(wave.geometry, fxMat('#ff9a3c')), falls = Array.from({ length: 6 }, () => prizes.zoom.clone())
ember.rotation.x = PI / 2; kit.add(moon, ice, ember, ...falls); scene.add(kit)
const SAND = ['#d9c7a3', '#efe3c8'].map(c => new T.Color(c)), GILT = [new T.Color('#ffd166')], GREEN = ['#7fc06a', '#a9d86e', '#4f9a4a'].map(c => new T.Color(c)), moonTo = new T.Vector3()
function sprinkle(p, n, v, colors) { burst(p, n, v); for (let i = 0; i < n; i++) { const k = (nextLeaf - 1 - i) % LEAVES; leaves[k].l = 1.2; leafMesh.setColorAt(k, colors[i % colors.length]) } }
let glide = 0, moonOut = 0, iced = 0, puffT = 0
function actGear(dt) { // runs after actHero, so it can add to the knight's pose
  if (!(kit.visible = !!level && hero.root.visible)) return
  const h = hero, r = h.root, b = s.beat, m = s.mode, foe = game.foe(), hit = b?.st == 'hit', q = hit ? clamp(b.t / b.dur) : 0, soft = k => 1 - exp(-k * dt)
  const won = k => m == 'win' && s.region == k && s.enc[s.i].type == 'boss' && s.t > 4.2, has = k => s.gear[k] || won(k), demo = k => won(k) && s.t > 5.7 && s.t < 7.4 // shows off its trick when won
  const running = m == 'walk' && !loading, gliding = has(0) && ((running && s.dash > 0) || demo(0))
  // leaf cape: glide on a spread cape instead of rolling
  glide += ((gliding ? 1 : 0) - glide) * soft(8)
  if (has(0) && (m == 'walk' || m == 'win')) { h.body.rotation.x = glide * 0.7; if (gliding) h.body.position.set(0, 0, 0); h.legs.forEach(l => { l.rotation.x = mix(l.rotation.x, 0.5, glide) }) }
  r.position.y += glide * 0.8; h.cape.rotation.x += glide * 0.6; h.cape.scale.x = 1 + glide * 1.1
  // boots: little puffs of dust, golden for golden boots
  if ((puffT += dt) > (gliding ? 0.08 : 0.16)) { puffT = 0
    if (gliding) sprinkle(v3.copy(r.position).add(q1.set(0, 0.6, 0.5)), 1, 0.8, GREEN)
    else if (running && s.armor > 0) sprinkle(v3.copy(r.position).setY(0.1), 1, 0.7, s.armor > 4 ? GILT : SAND) }
  // moon horns: a little moon circles, and pops over to one more minion
  if (hit && b.help == 'moon' && !b.sent) { const f = foe ? boss?.pals[b.pal - 4] : foes.find(f => f.i == s.i + 1); if (f) { b.sent = 1; moonTo.copy(f.root.position).setY(0.8) } }
  moonOut += ((hit && b.sent ? 1 : 0) - moonOut) * soft(12); moon.visible = !!has(1); moon.scale.setScalar(0.17 * heroSize)
  moon.position.set(cos(clock * 1.8) * 1.15, 1.25 + sin(clock * 1.3) * 0.15, sin(clock * 1.8) * 1.15).multiplyScalar(heroSize).add(r.position).lerp(moonTo, moonOut)
  // amber sword: a warm ring rolls out
  ember.visible = hit && b.help == 'amber'; if (ember.visible) { ember.position.set(0, 0.5, -s.d); ember.scale.set(0.3 + ease(q) * 3.4, 0.3 + ease(q) * 3.4, 4); ember.material.opacity = 0.8 * sin(PI * q) }
  // frost shield: an ice bubble grows just before the attack lands
  iced += (((b?.st == 'wind' && b.ice && b.t > WIND - 0.4) || demo(3) ? 1 : 0) - iced) * soft(12); ice.visible = iced > 0.02
  ice.position.copy(r.position); ice.position.y += 0.8 * heroSize; ice.scale.setScalar(max(0.01, 1.3 * heroSize * iced)); ice.material.opacity = 0.32 * iced
  // star crown: stars drift down onto the boss with the big blast
  falls.forEach((o, i) => {
    const p = hit && b.blast && boss && s.gear[4] ? (q - i * 0.07) / 0.55 : 0; if (!(o.visible = p > 0 && p < 1)) return
    o.position.set(boss.root.position.x + sin(i * 2.4) * 2.2, mix(10, 2, p * p), boss.root.position.z + 1.5 + cos(i * 2.4)); o.rotation.y = clock * 2 + i; o.scale.setScalar(1.3 * min(1, p * 4, (1 - p) * 4))
  })
}
function actHint() { // after a few quiet seconds, a soft glow says "your turn"
  const waiting = s.mode == 'wait' || (s.mode == 'beat' && s.beat.st == 'ready' && s.idle > 2)
  halo.material.opacity += ((waiting ? 0.3 + 0.12 * sin(clock * 2.5) : 0) - halo.material.opacity) * 0.1
  halo.position.copy(hero.root.position); halo.position.y += 0.85
}

// ---------- camera: big slow moves only ----------
function camera(dt, k = 1) {
  const m = s.mode, foe = game.foe(), z = -s.d, e = s.enc[s.i]; let q = 3
  if (map) { camAt.set(sin(clock * 0.12) * 2.5 * CALM, 15, 19); camTo.set(0, 0, 0.5) }
  else if (level && (m == 'go' || (loading && k))) { } // hold still while fading out
  else if (m == 'title') { const a = sin(clock * 0.1) * 0.35 * CALM; camAt.set(1.5 + sin(a) * 7, 1.7, 7); camTo.set(-0.3, 2.7, -6) }
  else if (m == 'camp') { const a = 0.7 + s.t * 0.09 * CALM; camAt.set(sin(a) * 5.5, 2.3, z - 1 + cos(a) * 5.5); camTo.set(0, 0.9, z - 1); q = 1.2 }
  else if (m == 'end') { const a = s.t * 0.13 * CALM - PI; camAt.set(sin(a) * 11, 3.6 + sin(s.t * 0.1) * 1.2, z + cos(a) * 11); camTo.set(0, 2, z); q = 1.4 }
  else if (foe && (m == 'intro' || m == 'phase' || m == 'win')) { // sweep all the way around
    const mini = e.type == 'mini', D = STOP[e.type], big = foe.hits.length > 1 ? 1 + s.phase * GROW : 0.7
    if (m == 'win' && s.region == LAST) { const in_ = ease((s.t - 1.1) / 0.7), up = ease((s.t - 3.5) / 1.6), wide = cam.aspect < 0.8 ? 1.5 : 1; camAt.set(mix(mix(1, 2.6, in_), 0.9, up), mix(mix(4, 1.7, in_), 1.5, up), z + mix(mix(13, 3.2, in_), 6.2, up) * wide); camTo.set(mix(0, 0.95, in_), mix(mix(5, 0.95, in_), 4.4, up), z - mix(mix(7, 1.6, in_), 8, up)); q = 3.4 } // in close to meet him, then back and up to see the whole tree light up
    else if (m == 'win') { const a = 0.3 - ease(s.t / 6) * 2.5, w = ease(s.t / 1.8); camAt.set(sin(a) * mix(13, 7, w), 3, z - 1 + cos(a) * mix(13, 7, w)); camTo.set(0.8, mix(3, 1.4, w), z - mix(D * 0.6, 1.2, w)); q = 1.3 }
    else if (m == 'phase') { const low = melting() ? ease((s.t - 0.6) / 1.4) * (1 - ease((s.t - 4) / 1.3)) : 0, H = boss.big * bossScale * (boss.quad ? 4.6 : 4.4), a = mix(-0.75, 0.4, ease(s.t / PHASE)) * CALM, R = H * 1.15 + 4.5; camAt.set(sin(a) * R, mix(1.8, 3, ease(s.t / 5)), -boss.d + cos(a) * R); camTo.set(0, H * mix(0.46, 0.2, low), -boss.d); camAt.y += low * 2.2; q = 2; if (turning()?.hunt) camTo.y += H * 0.2 * ease((s.t - 0.6) / 0.6) * (1 - ease((s.t - 2.7) / 0.3))
      if (turning()?.snuff) { const far = cam.aspect < 0.8 ? 19 : 17, w = ease((s.t - 0.4) / 0.6) * (1 - ease((s.t - 4.6) / 0.8)); camAt.lerp(v3.set(sin(a) * far, 2.6, -boss.d + cos(a) * far), w); camTo.lerp(v3.set(0, 5.4, -boss.d), w); q = 2.6 } // room to see the lights go out
      if (turning()?.grab) { const near = ease((s.t - 1.9) / 0.6) * (1 - ease((s.t - 4.85) / 0.5)), far = mix(18, cam.aspect < 0.8 ? 9.5 : 7.4, near), hop_ = ease((s.t - 3.1) / 0.55) * near * 3, w = ease((s.t - 0.3) / 0.5); camAt.lerp(v3.set(sin(a) * far, mix(4.6, 2.5, near), -boss.d - hop_ + cos(a) * far), w); camTo.lerp(v3.set(0, mix(mix(3.4, 1.9, near), 5.6, ease((s.t - 4.8) / 0.7)), -boss.d - 2 * ease((s.t - 3) / 0.5) * (1 - ease((s.t - 5) / 0.5))), w); q = 3 }
      if (turning()?.yarn) { const far = cam.aspect < 0.8 ? 21 : 16, up = ease((s.t - 0.2) / 0.5) * (1 - ease((s.t - 2) / 0.35)), w = ease((s.t - 2.1) / 0.5) * (1 - ease((s.t - 5.2) / 0.7)); camAt.x *= 1.25; camAt.z += (camAt.z + boss.d) * 0.3; camTo.y += H * (0.12 + 0.42 * up); camAt.lerp(v3.set(sin(a) * far, 7, -boss.d + cos(a) * far), w); camTo.lerp(v3.set(boss.root.position.x * 0.6, 1.8, mix(-boss.d, boss.root.position.z, 0.6)), w); q = 3 + 5 * w } // up at the sun, then from well back for the chase
      if (turning()?.dots) { const far = cam.aspect < 0.8 ? 19 : 18, w = ease((s.t - 3.2) / 0.5) * (1 - ease((s.t - 5.75) / 0.4)); camAt.x *= 1.3; camAt.z += (camAt.z + boss.d) * 0.35; camTo.y += H * 0.12; camAt.lerp(v3.set(sin(a) * far, 2, -boss.d + cos(a) * far), w); camTo.lerp(v3.set(0, 9.6, -boss.d - 8), w); q = 3 + 2 * w } // up at the stars
      if (turning()?.climb) { const up = ease((s.t - 0.6) / 0.8) * (1 - ease((s.t - 2.55) / 0.5)), slide = ease((s.t - 2.6) / 0.5) * (1 - ease((s.t - 4.6) / 0.5)); camAt.x *= 1.25; camAt.z += (camAt.z + boss.d) * 0.25; camAt.y += slide * 1.5 - up; const back = ease((s.t - 4.5) / 0.6); camTo.y += up * 8.5 + slide + back * H * 0.24; camAt.x *= 1 + back * 0.2; camAt.z += (camAt.z + boss.d) * back * 0.2; q = 2.6 } // watches it go, then what is coming down the mountain
      if (turning()?.spin) { const w = ease((s.t - 0.4) / 0.8) * (1 - ease((s.t - 4.2) / 0.8)), far = 19; camAt.lerp(v3.set(sin(a) * far, 7, z + cos(a) * far), w); camTo.lerp(v3.set(0, 4, z - 1), w); camTo.y += (1 - w) * H * 0.3; camAt.x *= 1.3 - w * 0.3; camAt.z += (camAt.z + boss.d) * 0.3 * (1 - w); q = 2.6 } // stands well back from the hurricane, but this side of the gate
      if (turning()?.mount) { const near = ease((s.t - 0.6) / 0.8) * (1 - ease((s.t - 2.35) / 0.4)); camTo.y += H * mix(0.5, 0.72, near); camAt.y += near * 3 + (1 - near) * 1.5; const k = mix(1.5, 0.9, near); camAt.x *= k; camAt.z = -boss.d + (camAt.z + boss.d) * k } // in close while something wakes up, then room for a rider
      if (turning()?.sneeze) { const up = 1 - ease((s.t - 0.3) / 0.6) * (1 - ease((s.t - 1.6) / 0.6)); camTo.y += H * 0.2 * up; camAt.x *= 1.22; camAt.z += (camAt.z + boss.d) * 0.22 } // room for the antlers
      if (turning()?.hunt) { const w = ease((s.t - 2.95) / 0.3) * (1 - ease((s.t - 4.7) / 0.7)), far = cam.aspect < 0.8 ? 15 : 13; camAt.lerp(v3.set(sin(a) * far, 9.5, z + cos(a) * far), w); camTo.lerp(v3.set(0, 1.4, z), w); q = 2 + 5 * w } } // stands well back to watch it run // one slow drift around it, never looking away
    else { const len = m == 'intro' ? INTRO : PHASE, p = ease(s.t / (len - 0.8)), turn = m == 'intro' ? PI * 0.8 : 2 * PI, a = 0.25 + turn * (1 - p) * CALM, R = mix(mini ? 8 : 12, D + 7.5, p); camAt.set(sin(a) * R, mix(1.6, 3.6, p) + sin(PI * p) * 3 * big, -boss.d + cos(a) * R); camTo.set(0, mix(4.4 * big * (mini ? 0.9 : 1.2), mini ? 1.9 : 3.8, p), -boss.d + p * D * 0.35); q = 3 }
  } else if (foe) { const a = 0.32 + sin(clock * 0.22) * 0.28 * CALM, mini = e.type == 'mini'; const R = (mini ? 7.6 : 9.6 + s.phase * (boss?.rider || (boss?.kind == 'king' && s.phase > 1) ? 2.2 : 1.3) + (boss?.hot == 'melt' ? 6 : 0)) - (hurt ? 0.8 * CALM : 0); camAt.set(sin(a) * R, 3, z + cos(a) * R); camTo.set(0, mini ? 1.5 : 2.9 + s.phase * (boss?.rider || boss?.kind == 'king' ? 1.1 : 0.8), z - STOP[e.type] * 0.6); if (hurt > DOWN - SIT) camTo.set(0, 1.4, z) } // down goes the knight: look there
  else { const g = 1 + (heroSize - 1) * 0.45; const gang = m == 'beat' && e.type == 'foe' && e.n > 2 ? min(2, e.n / 3) : 0; camAt.set((3 + sin(clock * 0.15) * 1.2 * CALM) * g, (2.7 + gang * 1.5) * g, z + (6.4 + gang) * g); camTo.set(0, 1.35 * g, z - 3.5) }
  if (level) camAt.y = max(camAt.y, level.heightAt(camAt.x, camAt.z) + 1.2)
  if (!k) return
  const f = 1 - exp(-q * dt); cam.position.lerp(camAt, f); look.lerp(camTo, f); cam.lookAt(look)
}

let red = 0, pale = 1, paleWait = 0 // the pale part of the life bar: what was just lost, draining a moment later
function hud(dt) {
  const ache = hurt ? 1 - ease((DOWN - hurt - 0.6) / 1.6) : stag ? 0.35 : 0; red += (ache - red) * (1 - exp(-(ache > red ? 14 : 4) * dt)); el('red').style.opacity = red // swells and fades, never blinks
  if ((paleWait -= dt) < 0) pale -= dt * 0.35; pale = max(pale, s.life); el('pale').style.width = pale * 100 + '%'
  if (bannerT > 0 && (bannerT -= dt) <= 0) show('banner', false)
  const m = s.mode, foe = game.foe(), e = s.enc[s.i]; show('title', m == 'title' && !loading)
  sub(loading ? '' : m == 'title' ? 'PRESS' : m == 'map' && map ? REGIONS[s.sel].name : '')
  show('life', !loading && !!e && m in { walk: 1, beat: 1, wait: 1, open: 1, intro: 1, phase: 1, win: 1 }); el('blood').style.width = s.life * 100 + '%'
  const fight = foe && (m == 'beat' || (m == 'intro' && s.t > 2.5) || m == 'phase'); show('boss', fight, undefined)
  if (fight) { // one long bar for the whole fight; it never fills back up
    const rounds = foe.hits.length, name = rounds > 1 ? foe.names[s.phase - (m == 'phase' && s.t < reveal())] : foe.name, all = foe.hits.reduce((a, b) => a + b), left = foe.hits.slice(s.phase + 1).reduce((a, b) => a + b, 0) + s.hp, w = left / all * 100 + '%'
    if (el('name').textContent != name) el('name').textContent = name
    if (el('fill').style.width != w) el('fill').style.width = w
  }
  const cue = (at, text) => { if (s.t >= at && s.t - dt < at) banner(text, 3) }
  if (m == 'intro') cue(0.6, foe.name)
  if (m == 'phase') cue(reveal(), foe.names[s.phase])
  if (m == 'win') { cue(s.region == LAST ? 3.7 : 0.6, e.type == 'mini' ? (boss.kind == 'mushroom' ? 'HE RAN AWAY!' : 'NEW FRIEND') : s.region == LAST ? 'THE TREE IS LIT' : 'GREAT EMBER FOUND'); if (e.type == 'boss' && s.region < LAST) { cue(4.2, REGIONS[s.region].gear); if (s.t > 4.2 && s.t - dt <= 4.2) { const g = [...s.gear]; g[s.region] = 1; hero.gear(g, s.armor, s.region == 2 ? AMBER : s.weapon); burst(v3.copy(hero.root.position).setY(1.4), 20, 2) } } }
  if (m == 'end') cue(2, 'LITTLE EMBER')
}

function drift(dt) {
  frost(dt); lava(dt)
  for (let i = 0; i < LEAVES; i++) { const f = leaves[i]; if (f.l > 0) { f.l -= dt; f.v.multiplyScalar(exp(-1.4 * dt)); f.v.y -= 1.1 * dt; f.p.addScaledVector(f.v, dt); f.p.x += sin(clock * 2 + i) * 0.4 * dt; if (f.p.y < 0.05) f.p.y = 0.05; f.r += dt * 2 } q0.position.copy(f.p); q0.rotation.set(f.r, f.r * 0.7, i); q0.scale.setScalar(f.l > 0 ? min(1, f.l) * f.z : 0); q0.updateMatrix(); leafMesh.setMatrixAt(i, q0.matrix) }
  leafMesh.instanceMatrix.needsUpdate = true
  const fall = level && (s.region == 3 ? 0.9 : s.region == 2 ? 0.6 : -0.15), c = cam.position
  for (let i = 0; i < MOTES * 3; i += 3) { mp[i] += sin(clock * 0.5 + i) * 0.25 * dt; mp[i + 1] -= (fall || 0) * dt; for (const [k, o, w] of [[0, c.x, 17], [1, 5, 7], [2, c.z - 8, 17]]) { if (mp[i + k] < o - w) mp[i + k] += 2 * w; else if (mp[i + k] > o + w) mp[i + k] -= 2 * w } }
  moteGeo.attributes.position.needsUpdate = true
}
function song(dt) {
  const m = s.mode, foe = game.foe(), key = [0, -2, 3, 5, 2, -4][s.region]
  if (m == 'title') music(dt, 'win', 1); else if (map || m == 'go') music(dt, 'calm', 1); else if (m == 'camp') music(dt, 'camp', 0)
  else if (m == 'end' || m == 'win') music(dt, 'win', m == 'end' || foe?.hits.length > 1 ? 3 : 2, 0)
  else if (foe) music(dt, 'fight', foe.hits.length > 1 ? 1 + s.phase : 1, key); else music(dt, 'walk', 1, key)
}
function tick(dt) {
  const slow = still > 0 ? dt * 0.15 : dt; still -= dt; clock += slow; if (!loading) game.step(slow)
  for (const e of game.ev.splice(0)) on(e)
  if (map) map.update(clock, s.prog, game.open())
  if (level) { actHero(slow); queasy(slow); actLevel(slow) }
  actGear(slow)
  if (map || s.mode == 'go') { wave.visible = gust.visible = orb.visible = false; halo.material.opacity = 0 } else actHint()
  camera(dt); dark(); shadows(slow); venom(slow); sky.update(cam, clock); actCoins(dt); drift(dt); blizzard(slow); toybox(slow); throne(slow); tricks(slow); burrow(slow); trampoline(slow); tumble(slow); highFive(slow); antics(slow); hud(dt); song(dt)
  const z = map ? 0 : -s.d - 4; sun.target.position.set(0, 0, z); sun.position.set(-14, 24, z + 14)
  gl.render(scene, cam)
}

// ---------- the one button ----------
const press = () => { audio(); if (!loading) game.press() }
addEventListener('keydown', e => { if (e.key == 'Escape' || e.metaKey || e.ctrlKey || e.altKey) return; e.preventDefault(); if (!e.repeat) press() })
addEventListener('pointerdown', e => { e.preventDefault(); press() })
addEventListener('pointerup', audio) // iPads only allow sound once the finger lifts
addEventListener('contextmenu', e => e.preventDefault())
document.addEventListener('visibilitychange', () => sleep(document.hidden))
let ratio = min(devicePixelRatio || 1, 1.75)
function size() { const w = innerWidth, h = innerHeight; gl.setPixelRatio(ratio); gl.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 72 : 50; cam.updateProjectionMatrix() }
addEventListener('resize', size); size(); loadTitle(); el('veil').style.opacity = 0
let prev = performance.now(), frames = 0, spent = 0, before = 0, settled = false
gl.setAnimationLoop(now => {
  const real = (now - prev) / 1000; prev = now
  // struggling device: draw fewer pixels, but go back if that made no difference
  if (!settled && real < 0.25 && ++frames > 0 && (spent += real) > 1.5) {
    const avg = spent / frames; frames = spent = 0
    if (before && avg > before * 0.92) { ratio = min(ratio / 0.7, 1.75); settled = true; size() }
    else if (avg > 0.021 && ratio > 0.7) { before = avg; ratio *= 0.7; size() } else before = 0
  }
  try { tick(min(0.05, max(0, real))) } catch (e) { console.error(e) } // three stops the loop on an error; a hiccup beats a frozen game
})
window.ember = { game, tick, cam, scene, gl }
