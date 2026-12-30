// The storm that grows with the dragon: driving snow, a lid of clouds, lightning, an avalanche, and ice that creeps in from the edges of the screen.
import * as T from 'three'
import { glow } from './models.js'

const { sin, cos, min, max, PI, abs, exp, random } = Math
const clamp = v => max(0, min(1, v)), ease = p => (p = clamp(p), p * p * (3 - 2 * p)), mix = (a, b, p) => a + (b - a) * p
const FULL = 'varying vec2 q; void main(){ q = position.xy; gl_Position = vec4(position.xy, 0., 1.); }'

export function makeStorm() {
  const group = new T.Group(), q0 = new T.Object3D(), d = new T.Vector3(), UP = new T.Vector3(0, 1, 0)
  const many = (geo, m, n) => { const o = new T.InstancedMesh(geo, m, n); o.frustumCulled = false; o.instanceMatrix.array.fill(0); o.visible = false; group.add(o); return o }

  // snow: flakes in a box that follows the camera, drawn out into streaks by the wind. It all happens on the graphics card
  const FLAKES = 3000, geo = new T.InstancedBufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3])
  geo.setAttribute('base', new T.InstancedBufferAttribute(new Float32Array(FLAKES * 4).map(random), 4))
  const su = { off: { value: new T.Vector3() }, vel: { value: new T.Vector3() }, k: { value: 0 } }, snow = new T.Mesh(geo, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: su,
    vertexShader: `attribute vec4 base; uniform vec3 off, vel; varying vec2 q; varying float a; void main(){ q = position.xy; float s = .5 + base.w; vec3 L = vec3(44., 24., 44.);
      vec3 p = mod(base.xyz * L + off * s - cameraPosition, L) - .5 * L, c = (viewMatrix * vec4(p + cameraPosition, 1.)).xyz; vec2 v = (viewMatrix * vec4(vel, 0.)).xy; float sp = length(v); vec2 e = sp > .01 ? v / sp : vec2(0., 1.);
      float r = .03 + base.w * base.w * base.w * .09; c.xy += e * q.y * (r + sp * .02 * s) + vec2(-e.y, e.x) * q.x * r; a = smoothstep(1., 4., -c.z) * (1. - smoothstep(16., 22., -c.z)); gl_Position = projectionMatrix * vec4(c, 1.); }`,
    fragmentShader: 'uniform float k; varying vec2 q; varying float a; void main(){ gl_FragColor = vec4(1., 1., 1., k * a * (1. - smoothstep(.2, 1., length(q)))); }' }))
  snow.frustumCulled = false; snow.renderOrder = 4; group.add(snow)

  // clouds: a slow whirl overhead, which comes down around everybody as a hurricane
  const M = 96, cloudMat = new T.MeshLambertMaterial({ flatShading: true, emissive: '#ffffff' }), cloud = many(new T.IcosahedronGeometry(1, 1), cloudMat, M); let turn = 0
  // lightning: bent lines of thin rods, with two forks
  const BOLTS = 6, SEG = 15, bolt = many(new T.CylinderGeometry(1, 1, 1, 5), new T.MeshBasicMaterial({ color: '#fff3c4', toneMapped: false, fog: false }), BOLTS * SEG), bolts = Array.from({ length: BOLTS }, () => { const g = glow('#ffeeb0', 1, 0); group.add(g); return { l: 0, w: 0.1, g, seg: [] } }); let next = 0
  // the avalanche
  const S = 120, slide = many(new T.IcosahedronGeometry(1, 1), new T.MeshLambertMaterial({ color: '#f4f9fd', emissive: '#9fc0da', emissiveIntensity: 0.35, flatShading: true }), S)
  // ice on the screen: a tile of crystals (red: near a crack, green: which crystal), let in from the edges
  const W = 256, px = new Uint8Array(W * W * 4), CELLS = 7, seed = Array.from({ length: CELLS * CELLS }, () => [random(), random(), random()])
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const X = x / W * CELLS, Y = y / W * CELLS, cx = X | 0, cy = Y | 0; let a = 9, b = 9, id = 0
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const c = seed[(cy + j + CELLS) % CELLS * CELLS + (cx + i + CELLS) % CELLS], r = Math.hypot(cx + i + c[0] - X, cy + j + c[1] - Y); if (r < a) { b = a; a = r; id = c[2] } else if (r < b) b = r }
    px.set([min(255, (b - a) * 255), id * 255, 0, 255], (y * W + x) * 4)
  }
  const tile = new T.DataTexture(px, W, W); tile.wrapS = tile.wrapT = T.RepeatWrapping; tile.magFilter = T.LinearFilter; tile.minFilter = T.LinearMipmapLinearFilter; tile.generateMipmaps = true; tile.needsUpdate = true
  const iu = { map: { value: tile }, k: { value: 0 }, asp: { value: 1 }, drop: { value: 0 } }, ice = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: iu, vertexShader: FULL,
    fragmentShader: `varying vec2 q; uniform sampler2D map; uniform float k, asp, drop; void main(){ vec2 p = q * vec2(asp, 1.) + vec2(0., drop), e = abs(q); vec4 t = texture2D(map, p * .36), u = texture2D(map, p * 1.1 + .3);
      float v = max(max(e.x, e.y), length(e) * .78) + (t.g - .5) * .3 + (u.g - .5) * .1, from = 1.36 - k * .8, a = smoothstep(from, from + .05, v), line = 1. - smoothstep(0., .1, t.r), fine = 1. - smoothstep(0., .12, u.r);
      gl_FragColor = vec4(mix(vec3(.6, .82, .96), vec3(1.), clamp(line * .8 + fine * .35 + t.g * .35, 0., 1.)), a * min(.95, .22 + .25 * t.g + line * .4 + fine * .12 + .5 * smoothstep(from, 1.3, v))); }` }))
  ice.frustumCulled = false; ice.renderOrder = 8; group.add(ice)

  const storm = { group, flash: 0, slide: -1,
    zap(a, b, w = 0.12, flash = 0) { // from one place to another. flash: how much the sky lights up. It swells and fades, and never flickers
      const o = bolts[next++ % BOLTS], n = 9, pts = [a.clone()], bend = a.distanceTo(b) * 0.07; o.l = 1; o.w = w; o.seg = []; storm.flash = max(storm.flash, flash)
      for (let i = 1; i < n; i++) pts.push(new T.Vector3().lerpVectors(a, b, i / n).add(d.set(random() - 0.5, (random() - 0.5) * 0.5, random() - 0.5).multiplyScalar(bend * 2))); pts.push(b.clone())
      const rod = (p, r, k) => { d.subVectors(r, p); const l = d.length(); o.seg.push({ p: p.clone().add(r).multiplyScalar(0.5), l: l * 1.06, k, r: new T.Quaternion().setFromUnitVectors(UP, d.divideScalar(l || 1)) }) }
      for (let i = 0; i < n; i++) rod(pts[i], pts[i + 1], 1)
      for (const i of [3, 5]) { let p = pts[i]; const way = random() < 0.5 ? -1 : 1; for (let j = 0; j < 3; j++) { const r = p.clone().add(d.subVectors(b, a).multiplyScalar(0.07)).add(d.set(way * bend * (0.6 + random()), 0, (random() - 0.5) * bend)); rod(p, r, 0.55 - j * 0.12); p = r } }
      o.g.position.copy(b)
    },
    // wind: how fast the snow flies. gale: 0 to 1. wall: 0 a lid overhead, 1 a hurricane all around. x, z: its middle. from, to: where the avalanche comes from and goes
    update(dt, t, o) {
      const g = o.gale, on = g > 0.01; storm.flash *= exp(-3.2 * dt)
      if (snow.visible = on) { su.vel.value.copy(o.wind); su.off.value.addScaledVector(o.wind, dt); su.k.value = min(0.95, g * 3); geo.instanceCount = 200 + (FLAKES - 200) * g * g | 0 } else su.off.value.set(0, 0, 0)
      if (cloud.visible = on) {
        turn += dt * (0.03 + 0.5 * g * g); cloudMat.color.copy(o.color); cloudMat.emissive.copy(o.color).multiplyScalar(0.42 + storm.flash * 0.8)
        for (let i = 0; i < M; i++) {
          const u = (i + 0.5) / M, a = i * 2.4 + turn * (1.9 - u), r = mix(2 + 66 * u ** 0.7, 29 + i * 7 % 5 * 2.6, o.wall)
          q0.position.set(o.x + sin(a) * r, mix(21 + sin(i * 3.1) * 1.6 + u * 9, 1 + u * 30, o.wall), o.z + cos(a) * r); const k = ease(g * 7 - u * 1.3) * (4.4 + i * 5 % 4 * 1.4) * ease((q0.position.distanceTo(o.eye) - 17) / 7) // never right in front of us
           q0.rotation.set(i, a, 0); q0.scale.set(k * 1.5, k * 0.75, k * 1.3); q0.updateMatrix(); cloud.setMatrixAt(i, q0.matrix)
        }
        cloud.instanceMatrix.needsUpdate = true
      }
      let lit = false; bolts.forEach((b, i) => {
        b.l -= dt * 2.6; const k = ease(b.l * 1.6); lit ||= b.l > 0; b.g.visible = b.l > 0; b.g.scale.setScalar(b.w * 38); b.g.material.opacity = 0.75 * k
        for (let j = 0; j < SEG; j++) { const s = b.seg[j]; if (b.l > 0 && s) { q0.position.copy(s.p); q0.quaternion.copy(s.r); q0.scale.set(b.w * k * s.k, s.l, b.w * k * s.k) } else q0.scale.setScalar(0); q0.updateMatrix(); bolt.setMatrixAt(i * SEG + j, q0.matrix) }
      }); if (bolt.visible = lit) bolt.instanceMatrix.needsUpdate = true
      const p = storm.slide; if (slide.visible = p > 0 && p < 1) { // tumbles down the mountain, small ones first, and right over us
        for (let i = 0; i < S; i++) { const f = n => (i * n) % 1, lag = f(0.377) * 16, r = 1 + f(0.231) * 1.4 + lag * 0.13; q0.position.set(o.x + (f(0.618) - 0.5) * 52, r * 0.4 + (lag * 0.55 + (1 - p) ** 3 * 13) * f(0.53) + abs(sin(t * 7 + i)) * 1.1, mix(o.from, o.to, p) - lag); q0.rotation.set(t * 5 + i, i, 0); q0.scale.setScalar(r * min(1, p * 9)); q0.updateMatrix(); slide.setMatrixAt(i, q0.matrix) }
        slide.instanceMatrix.needsUpdate = true
      }
      ice.visible = o.ice > 0.01; iu.k.value = o.ice; iu.asp.value = o.aspect; iu.drop.value = o.drop
    } }
  return storm
}
