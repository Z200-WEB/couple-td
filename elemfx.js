// ===== Element spell VFX (fire / ice / wind / stone / light / dark) =====
// Stylised, shape-driven effects: procedural rune circles, toon flames, crystal & rock spikes,
// tornado shaders, wind/shadow crescents, falling meteors/boulders/light-spears, domes and voids.
// No full-screen white flashes: colour comes from each element's palette.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
let C = null; // ctx from vfx3d: { scene, list, W, ground, tPuff, tShard, tStar, tSparks, tRing, shake }
const PI = Math.PI;
const rnd = (a, b) => a + Math.random() * (b - a);
const later = (ms, fn) => setTimeout(fn, ms / (window.__vfxTS || 1));
export const PAL = {
  fire: { a: 0xffd43b, b: 0xff6b1a, c: 0xc92a2a, d: 0x4a1f1a },
  ice: { a: 0xf1fbff, b: 0x74c0fc, c: 0x1c7ed6, d: 0x0b3d66 },
  wind: { a: 0xe6fcf5, b: 0x63e6be, c: 0x0ca678, d: 0x087f5b },
  stone: { a: 0xffe8cc, b: 0xd9a066, c: 0x8b5e34, d: 0x4a3423 },
  light: { a: 0xfffbe6, b: 0xffe066, c: 0xfab005, d: 0xe67700 },
  dark: { a: 0xf3d9fa, b: 0xbe4bdb, c: 0x7048e8, d: 0x1a0b2e },
};
const col = (c, k = 1) => new THREE.Color(c).multiplyScalar(k);

// ---------------------------------------------------------------- billboards (GPU) ----
// modes: 0 flame, 1 smoke, 2 leaf, 3 snow, 4 petal/feather, 5 glow mote (additive), 6 ember
const BVS = `attribute vec4 aP; attribute vec4 aV; attribute vec4 aC; attribute vec4 aT;
uniform float uTime; varying vec2 vUv; varying vec3 vC; varying float vT; varying float vM; varying float vS;
void main(){
  float age = uTime - aT.x, t = age / aT.y; vUv = uv; vC = aC.rgb; vM = aC.a; vT = t; vS = aT.w;
  if (t < 0. || t > 1.) { gl_Position = vec4(2.,2.,2.,1.); return; }
  vec3 p = aP.xyz + aV.xyz * age; p.y -= .5 * aV.w * age * age;
  float s = aT.z, sd = aT.w * 6.283;
  vec2 st = vec2(1.);
  if (vM < .5) { p.x += sin(age * 7. + sd) * .12 * t; p.z += cos(age * 6. + sd) * .12 * t; s *= (t < .12 ? t / .12 : 1. - pow(max(t - .12, 0.) / .88, 1.2)); st = vec2(.62, 1.15); }
  else if (vM < 1.5) { s *= (.5 + t * .9) * (t < .1 ? t / .1 : 1.); }
  else if (vM < 2.5) { p.x += sin(age * 3. + sd) * .35; p.z += cos(age * 2.6 + sd) * .35; s *= t > .8 ? (1. - t) / .2 : 1.; }
  else if (vM < 3.5) { p.x += sin(age * 2. + sd) * .2; s *= t > .85 ? (1. - t) / .15 : 1.; }
  else if (vM < 4.5) { p.x += sin(age * 2.2 + sd) * .4; p.z += sin(age * 1.7 + sd * 2.) * .3; s *= t > .8 ? (1. - t) / .2 : 1.; }
  else { s *= (t < .2 ? t / .2 : 1. - (t - .2) / .8); }
  if (aP.w > -900.) p.y = max(p.y, aP.w);
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  float ang = (vM > 1.5 && vM < 4.5) ? age * (2. + aT.w * 3.) + sd : 0.;
  vec2 q = position.xy * st; q = mat2(cos(ang), sin(ang), -sin(ang), cos(ang)) * q;
  if (vM > 1.5 && vM < 2.5) q.x *= .55 + .45 * abs(sin(age * 4. + sd));
  mv.xy += q * s; gl_Position = projectionMatrix * mv;
}`;
const BFS = `varying vec2 vUv; varying vec3 vC; varying float vT; varying float vM; varying float vS;
void main(){
  vec2 p = vUv * 2. - 1.; float r = length(p); vec3 c = vC; float a = 0.;
  if (vM < .5) { // toon flame tongue: teardrop with hot core, crisp 3-band colour, flickering tip
    vec2 q = p; q.x += sin(q.y * 5. + vS * 40. + vT * 9.) * .1 * (q.y + 1.);
    float w = mix(1., .18, smoothstep(-.5, 1., q.y)); float d = length(vec2(q.x / w, q.y < 0. ? q.y * 1.25 : q.y * .78));
    if (d > 1.) discard;
    float k = d + vT * .55;
    c = k < .38 ? vec3(1., .96, .78) : k < .7 ? mix(vec3(1., .82, .3), vC, .35) : vC;
    c = mix(c, vC * vec3(.7, .3, .25), smoothstep(.75, 1.05, k));
    c = mix(c, vec3(.2, .13, .13), smoothstep(.65, 1., vT));
    a = (vT > .75 ? 1. - (vT - .75) / .25 : 1.);
  } else if (vM < 1.5) { // smoke puff (toon two-tone)
    float e = 1. - smoothstep(.85, 1., r); if (e < .01) discard; float sh = step(.0, p.x * .6 - p.y * .8 - .1);
    c = vC * (1. - sh * .25); a = e * (1. - vT) * .85;
  } else if (vM < 2.5) { // leaf
    float d = abs(p.x) * 1.6 + p.y * p.y * .9; if (d > 1.) discard; float vein = 1. - smoothstep(0., .06, abs(p.x));
    c = vC * (.85 + .25 * (p.y * .5 + .5)) + vein * .15; a = 1.;
  } else if (vM < 3.5) { // snowflake: 6 arms
    float an = atan(p.y, p.x), arm = abs(sin(an * 3.)); float d = min(arm * r * 3., abs(r - .55) * 6.);
    if (r > .95 || (d > .35 && r > .18)) discard; c = vC; a = 1.;
  } else if (vM < 4.5) { // petal / feather
    float d = length(vec2(p.x * 1.9, p.y * 1.1 + .1)); if (d > 1.) discard; c = vC * (1. - .25 * smoothstep(.3, 1., d)); a = 1.;
  } else { // glow mote / ember (additive system)
    float e = pow(max(0., 1. - r), 2.2); if (e < .01) discard; c = vC; a = e * (vM > 5.5 ? 1. : .9);
  }
  gl_FragColor = vec4(c, a);
}`;
class Bill {
  constructor(cap, additive) {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    this.cap = cap; this.i = 0; this.A = {};
    for (const n of ['aP', 'aV', 'aC', 'aT']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); this.A[n] = a; }
    for (let i = 0; i < cap; i++) this.A.aT.array[i * 4] = -1e4;
    g.instanceCount = cap; this.u = { uTime: { value: 0 } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: BVS, fragmentShader: BFS, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = additive ? 12 : 9; C.scene.add(this.mesh); this.dirty = false;
  }
  add(x, y, z, vx, vy, vz, grav, c, mode, life, size, floor = -999) {
    const i = this.i, A = this.A; this.i = (i + 1) % this.cap;
    A.aP.array.set([x, y, z, floor], i * 4); A.aV.array.set([vx, vy, vz, grav], i * 4); A.aC.array.set([c.r, c.g, c.b, mode], i * 4); A.aT.array.set([this.u.uTime.value, life, size, Math.random()], i * 4); this.dirty = true;
  }
  update(t) { this.u.uTime.value = t; if (this.dirty) { for (const k in this.A) this.A[k].needsUpdate = true; this.dirty = false; } }
}
let BN = null, BA = null, T = 0;
const WP = (x, y, h = 0) => { const [wx, wz] = C.W(x, y); return [wx, C.ground(x, y) + h, wz]; };
function flames(x, y, n, o = {}) { const P = PAL.fire, [wx, gy, wz] = WP(x, y), r = o.r ?? .3;
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, d = r * Math.sqrt(Math.random());
    BN.add(wx + Math.cos(a) * d, gy + (o.h ?? .1) + Math.random() * (o.hr ?? .2), wz + Math.sin(a) * d, (Math.random() - .5) * (o.spr ?? .6), rnd(1.6, 3.2) * (o.up ?? 1), (Math.random() - .5) * (o.spr ?? .6), -1.2, col(Math.random() < .5 ? (o.c1 ?? P.b) : (o.c2 ?? 0xff8c2a)), 0, rnd(.45, .8) * (o.life ?? 1), rnd(.5, 1) * (o.size ?? .55)); } }
function smoke(x, y, n, o = {}) { const [wx, gy, wz] = WP(x, y), r = o.r ?? .4;
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, d = r * Math.sqrt(Math.random());
    BN.add(wx + Math.cos(a) * d, gy + (o.h ?? .5) + Math.random() * .4, wz + Math.sin(a) * d, Math.cos(a) * (o.spd ?? .6), rnd(.8, 1.6) * (o.up ?? 1), Math.sin(a) * (o.spd ?? .6), -.2, col(o.c ?? 0x5c5560), 1, rnd(1, 1.6) * (o.life ?? 1), rnd(.5, 1) * (o.size ?? .7)); } }
function motes(x, y, n, c, o = {}) { const [wx, gy, wz] = WP(x, y), r = o.r ?? .6;
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, d = r * Math.sqrt(Math.random()), s = o.spd ?? 1;
    BA.add(wx + Math.cos(a) * d, gy + (o.h ?? .3) + Math.random() * (o.hr ?? .5), wz + Math.sin(a) * d, (o.in ? -Math.cos(a) * d * 2 : Math.cos(a)) * s, rnd(.5, 1.5) * (o.up ?? 1.5), (o.in ? -Math.sin(a) * d * 2 : Math.sin(a)) * s, o.grav ?? 0, col(c, o.k ?? .9), o.ember ? 6 : 5, rnd(.5, 1) * (o.life ?? 1), rnd(.6, 1) * (o.size ?? .22)); } }
function shapes(x, y, n, c, mode, o = {}) { const [wx, gy, wz] = WP(x, y), r = o.r ?? .8;
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, d = r * Math.sqrt(Math.random()), s = o.spd ?? 1.5;
    BN.add(wx + Math.cos(a) * d, gy + (o.h ?? 2) + Math.random() * (o.hr ?? 1), wz + Math.sin(a) * d, Math.cos(a) * s * (o.out ?? 1) + (o.wx ?? 0), (o.vy ?? -.6) + Math.random() * (o.vyr ?? .4), Math.sin(a) * s * (o.out ?? 1) + (o.wz ?? 0), o.grav ?? .4, col(Array.isArray(c) ? c[i % c.length] : c), mode, rnd(.8, 1.4) * (o.life ?? 1.2), rnd(.7, 1) * (o.size ?? .18), gy + .03); } }

// ---------------------------------------------------------------- rune circles ----
const RFS = `varying vec2 vUv; uniform vec3 uCol; uniform float uT, uTime, uStyle, uA, uRv;
float ring(float r, float rad, float w){ return 1. - smoothstep(w * .5, w * .5 + .012, abs(r - rad)); }
float seg(vec2 p, vec2 a, vec2 b, float w){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return 1. - smoothstep(w, w + .012, length(pa - ba * h)); }
void main(){
  vec2 p = vUv * 2. - 1.; float r = length(p), an = atan(p.y, p.x), sw = fract((an + 3.14159) / 6.28318 - .25);
  float rev = smoothstep(sw - .02, sw, uT * uRv); if (r > 1.) discard;
  float v = ring(r, .95, .035) + ring(r, .87, .012) * .8 + ring(r, .56, .02);
  int st = int(uStyle + .5);
  if (st == 0) { // fire: flame teeth + 6-point star
    float th = fract(an / 6.28318 * 18. + uTime * .5); v += step(.87, r) * step(r, .95 + .06 * (1. - abs(th * 2. - 1.))) * step(.95, r + .02) ;
    for (int i = 0; i < 6; i++) { float a1 = float(i) * 1.0472, a2 = a1 + 2.0944; v += seg(p, .56 * vec2(cos(a1), sin(a1)), .56 * vec2(cos(a2), sin(a2)), .012); }
  } else if (st == 1) { // ice: snowflake spokes with branches + hexagon
    for (int i = 0; i < 6; i++) { float a1 = float(i) * 1.0472 + .5236; vec2 d = vec2(cos(a1), sin(a1)), n = vec2(-d.y, d.x); v += seg(p, vec2(0.), d * .84, .014); v += seg(p, d * .5, d * .64 + n * .12, .01) + seg(p, d * .5, d * .64 - n * .12, .01); }
    float hx = max(abs(p.x) * .866 + abs(p.y) * .5, abs(p.y)); v += 1. - smoothstep(.006, .02, abs(hx - .26));
  } else if (st == 2) { // wind: spiral arms
    float s = fract(an / 6.28318 * 3. + r * 1.6 - uTime * .8); v += step(r, .86) * (1. - smoothstep(.0, .06, abs(s - .5) - .02)) * smoothstep(.1, .3, r);
  } else if (st == 3) { // stone: blocks on outer band + square glyphs
    float b = fract(an / 6.28318 * 10.); v += step(.87, r) * step(r, .95) * step(.15, b) * step(b, .85) * .8;
    vec2 q = mat2(.7071, .7071, -.7071, .7071) * p; float sq = max(abs(q.x), abs(q.y)); v += 1. - smoothstep(.008, .02, abs(sq - .4)); float sq2 = max(abs(p.x), abs(p.y)); v += 1. - smoothstep(.008, .02, abs(sq2 - .4));
  } else if (st == 4) { // light: sun rays + double ring
    v += step(r, .84) * smoothstep(.18, .3, r) * pow(abs(cos(an * 8. + uTime * .3)), 60.) * 1.2; v += ring(r, .25, .02) + ring(r, .3, .01);
  } else { // dark: crescent + thorns
    float cr = step(length(p - vec2(.0, .0)), .5) - step(length(p - vec2(.18, .1)), .45); v += max(cr, 0.) * .6;
    float th = fract(an / 6.28318 * 12.); v += step(.95, r) * step(r, .95 + .05 * (1. - abs(th * 2. - 1.)));
  }
  v = clamp(v, 0., 1.) * rev;
  float fade = uA * (uT < .08 ? uT / .08 : uT > .75 ? (1. - uT) / .25 : 1.);
  gl_FragColor = vec4(uCol, v * fade * .95);
}`;
const STY = { fire: 0, ice: 1, wind: 2, stone: 3, light: 4, dark: 5 };
function rune(x, y, r, el, dur = 1.4, o = {}) {
  const [wx, gy, wz] = WP(x, y), u = { uCol: { value: col(o.c ?? PAL[el].b, o.k ?? 1.05) }, uT: { value: 0 }, uTime: { value: 0 }, uStyle: { value: STY[el] }, uA: { value: o.a ?? 1 }, uRv: { value: o.rv ? dur / o.rv : 3.5 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * r * 2, 2 * r * 2), new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: RFS, transparent: true, depthWrite: false, depthTest: !o.lift }));
  m.rotation.x = -PI / 2; m.position.set(wx, gy + .07 + (o.lift || 0), wz); m.renderOrder = o.lift ? 20 : 5; C.scene.add(m);
  let under = null; if (el === 'dark' || o.under) { under = new THREE.Mesh(new THREE.CircleGeometry(2 * r * .98, 48), new THREE.MeshBasicMaterial({ color: el === 'dark' ? 0x12061f : PAL[el].d, transparent: true, opacity: 0, depthWrite: false })); under.rotation.x = -PI / 2; under.position.set(wx, gy + .06, wz); under.renderOrder = 4; C.scene.add(under); }
  let t = 0; C.list.push(dt => { t += dt; const k = t / dur; u.uT.value = Math.min(1, k); u.uTime.value = t; m.rotation.z += (o.spin ?? .6) * dt; const s = .7 + .3 * Math.min(1, k * 5); m.scale.set(s, s, 1);
    if (under) under.material.opacity = (el === 'dark' ? .55 : .3) * (k < .1 ? k / .1 : k > .75 ? (1 - k) / .25 : 1);
    if (k >= 1) { C.scene.remove(m); m.geometry.dispose(); m.material.dispose(); if (under) { C.scene.remove(under); under.geometry.dispose(); under.material.dispose(); } return false; } return true; });
}

// anime magic circle drawn once on a canvas (thick crimson rings, rune band, hexagram) — reads crisply from far away
let MCT = null;
function mcTex() {
  if (MCT) return MCT; const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), c = N / 2;
  const ring = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(c, c, r, 0, 2 * PI); g.stroke(); };
  const draw = () => {
    ring(240, 20); ring(214, 8); ring(158, 12); ring(142, 5); ring(48, 9);
    for (let i = 0; i < 48; i++) { const a = i / 48 * 2 * PI; g.save(); g.translate(c + Math.cos(a) * 192, c + Math.sin(a) * 192); g.rotate(a + PI / 2); g.lineWidth = 8;
      g.beginPath(); const k = i % 4; if (k === 0) { g.moveTo(-8, -12); g.lineTo(0, 12); g.lineTo(8, -12); } else if (k === 1) { g.moveTo(-8, 0); g.lineTo(8, 0); g.moveTo(0, -12); g.lineTo(0, 12); } else if (k === 2) { g.arc(0, 0, 7, 0, 2 * PI); } else { g.moveTo(-8, -10); g.lineTo(8, 10); g.moveTo(8, -10); g.lineTo(-8, 10); } g.stroke(); g.restore(); }
    for (let t = 0; t < 2; t++) { g.lineWidth = 11; g.beginPath(); for (let i = 0; i <= 3; i++) { const a = -PI / 2 + t * PI + i / 3 * 2 * PI; const px = c + Math.cos(a) * 146, py = c + Math.sin(a) * 146; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + PI / 6; g.lineWidth = 6; g.beginPath(); g.arc(c + Math.cos(a) * 100, c + Math.sin(a) * 100, 16, 0, 2 * PI); g.stroke(); }
  };
  g.strokeStyle = '#fff'; g.shadowColor = '#fff'; g.shadowBlur = 18; draw(); g.shadowBlur = 0; draw();
  MCT = new THREE.CanvasTexture(cv); MCT.colorSpace = THREE.SRGBColorSpace; return MCT;
}
function magicCircle(x, y, r, h, dur, c, spin = 1, o = {}) {
  const [wx, gy, wz] = WP(x, y), G = new THREE.PlaneGeometry(4 * r, 4 * r);
  const orient = (m, dy) => { if (o.yaw !== undefined) { m.rotation.order = 'YXZ'; m.rotation.set(-(o.tilt ?? 0), o.yaw, 0); const P = o.pos; m.position.set(P[0], P[1], P[2]); } else { m.rotation.x = -PI / 2; m.position.set(wx, gy + dy + h, wz); } };
  const mk = (col, a, add) => { const m = new THREE.Mesh(G, new THREE.MeshBasicMaterial({ map: mcTex(), color: col, transparent: true, opacity: 0, depthWrite: false, depthTest: !h && o.yaw === undefined, toneMapped: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); orient(m, .06); m.renderOrder = h ? 21 : 6; m.userData.a = a; C.scene.add(m); return m; };
  const L = [];
  if (o.disc) { const d = new THREE.Mesh(new THREE.CircleGeometry(2 * r * .96, 48), new THREE.MeshBasicMaterial({ color: 0x2a0008, transparent: true, opacity: 0, depthWrite: false, depthTest: !h })); orient(d, .05); d.renderOrder = h ? 20 : 5; d.userData.a = .24; d.userData.disc = 1; C.scene.add(d); L.push(d); }
  const core = mk(new THREE.Color(c), 1, false); L.push(core); if (o.glow) L.push(mk(new THREE.Color(c), o.glow, true));
  let t = 0; C.list.push(dt => { t += dt; const k = t / dur, inn = Math.min(1, t / (o.expand ? .35 : .18)), out = o.cut ? 1 : k > .85 ? Math.max(0, (1 - k) / .15) : 1, sc = (.3 + .7 * (1 - Math.pow(1 - inn, 3))) * (k > .85 && !o.cut ? 1 + (k - .85) / .15 * (o.expand ? .9 : .22) : 1);
    const dm = o.dim && t > o.dim ? Math.max(.7, 1 - (t - o.dim) * 1.2) : 1; for (const m of L) { m.material.opacity = m.userData.a * inn * out * dm * (o.a ?? 1); m.scale.set(sc, sc, 1); m.rotation.z += spin * dt; }
    if (k >= 1) { for (const m of L) { C.scene.remove(m); m.material.dispose(); if (m.userData.disc) m.geometry.dispose(); } G.dispose(); return false; } return true; });
}
// a jagged lightning bolt inside a funnel (top -> random lower point), flashes for ~0.14s
function bolt3(x, y, H, R) {
  const [wx, gy, wz] = WP(x, y), pts = []; let px = wx + (Math.random() - .5) * R, pz = wz + (Math.random() - .5) * R; const n = 9, y1 = gy + H * (.25 + Math.random() * .35);
  for (let i = 0; i <= n; i++) { const u = i / n; pts.push(new THREE.Vector3(px, gy + H * .95 + (y1 - gy - H * .95) * u, pz)); px += (Math.random() - .5) * R * .7; pz += (Math.random() - .5) * R * .7; }
  const cv = new THREE.CatmullRomCurve3(pts), mk = (r, c, a) => { const m = new THREE.Mesh(new THREE.TubeGeometry(cv, 40, r, 5, false), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: a, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending })); m.renderOrder = 12; C.scene.add(m); return m; };
  const L = [mk(.05, 0xffffff, 1), mk(.18, 0x9ff8ff, .45)]; let t = 0;
  C.list.push(dt => { t += dt; const f = Math.random() > .3 ? 1 : .3; for (const m of L) m.material.opacity *= f > .5 ? 1 : .6; if (t > .14) { for (const m of L) { C.scene.remove(m); m.geometry.dispose(); m.material.dispose(); } return false; } return true; });
}
// a thin cut scar left on the ground (fades after life seconds)
function groundCut(x, y, a, len, life) {
  const [wx, gy, wz] = WP(x, y), m = flatBand([wx, gy + .05, wz], a, len * 2, .16, 0xeafff6); m.renderOrder = 7; let t = 0;
  C.list.push(dt => { t += dt; const u = t / life; m.scale.y = Math.min(1, t / .06); m.material.opacity = u < .15 ? .95 : Math.max(0, .95 * (1 - (u - .15) / .85)); if (u >= 1) { C.scene.remove(m); m.material.dispose(); m.geometry.dispose(); return false; } return true; });
}
const MTS = {}; // live 大地の怒り mountains by id
// a glowing crack that runs out across the ground from (x,y) along yaw a (game len), stays a while, then fades; off = start offset
function crack(x, y, a, len, run, wid, c, life, off = 0) {
  const vx = Math.sin(a), vy = Math.cos(a), sx = x + vx * off, sy = y + vy * off, [wx, gy, wz] = WP(sx + vx * len / 2, sy + vy * len / 2), m = flatBand([wx, gy + .05, wz], a, len * 2, wid * 2, c); m.renderOrder = 7; let t = 0;
  // jagged: a few short side splinters
  for (let i = 0; i < 3; i++) later((run * (.3 + i * .25)) * 1000, () => { const q = .3 + i * .25, b = a + (Math.random() < .5 ? 1 : -1) * (.5 + Math.random() * .5), px = sx + vx * len * q, py = sy + vy * len * q, l = len * (.15 + Math.random() * .15), [mx2, gy2, mz2] = WP(px + Math.sin(b) * l / 2, py + Math.cos(b) * l / 2), s2 = flatBand([mx2, gy2 + .05, mz2], b, l * 2, wid * 1.2, c); s2.renderOrder = 7; let t2 = 0;
    C.list.push(dt => { t2 += dt; s2.material.opacity = Math.max(0, .9 * (1 - t2 / life)); if (t2 >= life) { C.scene.remove(s2); s2.material.dispose(); s2.geometry.dispose(); return false; } return true; }); });
  C.list.push(dt => { t += dt; const q = Math.min(1, t / Math.max(.01, run)), [cx2, , cz2] = WP(sx + vx * len * q / 2, sy + vy * len * q / 2); m.scale.y = Math.max(.001, q); m.position.set(cx2, m.position.y, cz2); m.material.opacity = t < life * .5 ? .95 : Math.max(0, .95 * (1 - (t - life * .5) / (life * .5))); if (t >= life) { C.scene.remove(m); m.material.dispose(); m.geometry.dispose(); return false; } return true; });
}
// a soft band of light lying flat along a direction (bright centre line, soft edges)
let BDT = null;
function bandTex() { if (BDT) return BDT; const cv = document.createElement('canvas'); cv.width = 64; cv.height = 4; const g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 64, 0);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.35, 'rgba(255,255,255,.35)'); gr.addColorStop(.5, 'rgba(255,255,255,1)'); gr.addColorStop(.65, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 4); BDT = new THREE.CanvasTexture(cv); return BDT; }
function flatBand(mid, yaw, len, wide, c) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(wide, len), new THREE.MeshBasicMaterial({ map: bandTex(), color: c, transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  m.rotation.order = 'YXZ'; m.rotation.set(-PI / 2, yaw, 0); m.position.set(mid[0], mid[1], mid[2]); m.renderOrder = 22; C.scene.add(m); return m;
}
// a thin speed streak flying from the muzzle down the beam
function streak(x, y, h, yaw, len, spread, sl, c) {
  const [wx, gy, wz] = WP(x, y), fx = Math.sin(yaw), fz = Math.cos(yaw), off = (Math.random() - .5) * 2 * spread, up = (Math.random() - .3) * spread;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(.14, sl), new THREE.MeshBasicMaterial({ map: bandTex(), color: c, transparent: true, opacity: .9, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  m.rotation.order = 'YXZ'; m.rotation.set(-PI / 2, yaw, 0); m.renderOrder = 23; C.scene.add(m); let t = 0; const dur = .22;
  C.list.push(dt => { t += dt; const u = t / dur, d = u * len; m.position.set(wx + fx * d + fz * off, gy + h + up, wz + fz * d - fx * off); m.material.opacity = .9 * (1 - u);
    if (u >= 1) { C.scene.remove(m); m.geometry.dispose(); m.material.dispose(); return false; } return true; });
}
// a soft crimson glow disc behind a lifted magic circle, so the circles read clearly against the ground
function skyDisc(x, y, r, h, dur, c) {
  const [wx, gy, wz] = WP(x, y), m = new THREE.Mesh(new THREE.CircleGeometry(2 * r * .97, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(.32), transparent: true, opacity: 0, depthWrite: false, depthTest: false }));
  m.rotation.x = -PI / 2; m.position.set(wx, gy + .05 + h, wz); m.renderOrder = 19; C.scene.add(m); let t = 0;
  C.list.push(dt => { t += dt; const k = t / dur; m.material.opacity = .5 * (k < .15 ? k / .15 : k > .85 ? Math.max(0, (1 - k) / .15) : 1); const s = .6 + .4 * Math.min(1, k * 6); m.scale.set(s, s, 1);
    if (k >= 1) { C.scene.remove(m); m.geometry.dispose(); m.material.dispose(); return false; } return true; });
}
// ---------------------------------------------------------------- toon solid material ----
const TVS = `varying vec3 vN; varying vec3 vV; varying vec3 vW;
void main(){
#ifdef USE_INSTANCING
 mat4 MM = modelMatrix * instanceMatrix;
#else
 mat4 MM = modelMatrix;
#endif
 vec4 w = MM * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(MM) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`;
const TFS = `varying vec3 vN; varying vec3 vV; varying vec3 vW; uniform vec3 uCol, uRim; uniform float uGlow, uA;
void main(){ vec3 n = normalize(vN); float d = dot(n, normalize(vec3(.4, .85, .35))); float sh = d > .45 ? 1. : d > -.05 ? .78 : .58;
  float f = 1. - max(dot(n, vV), 0.); vec3 c = uCol * sh + uRim * smoothstep(.55, .85, f) * uGlow; c *= mix(1., .55, smoothstep(.86, .97, f));
  gl_FragColor = vec4(c, uA); }`;
function toonMat(c, rim, glow = .6, a = 1) { return new THREE.ShaderMaterial({ uniforms: { uCol: { value: col(c) }, uRim: { value: col(rim) }, uGlow: { value: glow }, uA: { value: a } }, vertexShader: TVS, fragmentShader: TFS, transparent: a < 1, depthWrite: a >= 1 }); }
const GEO = {};
function geo(k) { if (GEO[k]) return GEO[k];
  if (k === 'crystal') { const g = new THREE.OctahedronGeometry(.5, 0); g.scale(.55, 1.6, .55); g.translate(0, .8, 0); GEO[k] = g; }
  else if (k === 'spike') { const g = new THREE.ConeGeometry(.42, 1.6, 5, 1); g.translate(0, .8, 0); GEO[k] = g; }
  else if (k === 'rock') { const g = new THREE.DodecahedronGeometry(.5, 0); GEO[k] = g; }
  else if (k === 'shard') { const g = new THREE.TetrahedronGeometry(.3, 0); GEO[k] = g; }
  else if (k === 'spear') { const g = new THREE.OctahedronGeometry(.5, 0); g.scale(.18, 2.2, .18); GEO[k] = g; }
  return GEO[k]; }
// pieces: [{x,y,delay,h,s,rot}] — emerge from the ground, hold, sink (spikes / crystals)
function spikes(pieces, kind, c, rim, o = {}) {
  const n = pieces.length; if (!n) return; const mat = toonMat(c, rim, o.glow ?? .8), im = new THREE.InstancedMesh(geo(kind), mat, n); im.frustumCulled = false; im.castShadow = true; C.scene.add(im);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), P = new THREE.Vector3(), hold = o.hold ?? .9;
  const W0 = pieces.map(p => { const [wx, gy, wz] = WP(p.x, p.y); return { wx, gy, wz, ...p, tilt: [(Math.random() - .5) * (o.tilt ?? .5), Math.random() * 6.28, (Math.random() - .5) * (o.tilt ?? .5)], done: 0 }; });
  let t = 0;
  C.list.push(dt => { t += dt; let alive = 0;
    W0.forEach((p, i) => { const u = t - p.delay; let s = 0;
      if (u > 0) { if (!p.done) { p.done = 1; o.onPop && o.onPop(p); } s = u < .12 ? 1.25 * (u / .12) : u < .2 ? 1.25 - .25 * ((u - .12) / .08) : u < .2 + hold ? 1 : Math.max(0, 1 - (u - .2 - hold) / .25); if (u >= .2 + hold && !p.sunk) { p.sunk = 1; o.onEnd && o.onEnd(p); } }
      if (u < .45 + hold) alive++;
      E.set(...p.tilt); Q.setFromEuler(E); S.set(p.s * (s > 0 ? Math.min(1, s * 1.4) : .001), p.h * Math.max(.001, s), p.s * (s > 0 ? Math.min(1, s * 1.4) : .001)); P.set(p.wx, p.gy - .05, p.wz); M.compose(P, Q, S); im.setMatrixAt(i, M); });
    im.instanceMatrix.needsUpdate = true;
    if (!alive && t > .5) { C.scene.remove(im); mat.dispose(); im.dispose(); return false; } return true; });
}

// ---------------------------------------------------------------- tornado ----
const TOVS = 'varying vec2 vUv; varying float vY; void main(){ vUv = uv; vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const TOFS = `varying vec2 vUv; varying float vY; uniform vec3 uCol; uniform float uTime, uA, uSp;
void main(){ float s = fract(vUv.x * 4. + vUv.y * 1.6 - uTime * uSp); float band = smoothstep(.0, .12, s) * (1. - smoothstep(.38, .55, s));
  float fy = smoothstep(0., .12, vUv.y) * (1. - smoothstep(.75, 1., vUv.y)); float a = band * fy * uA; if (a < .02) discard;
  gl_FragColor = vec4(uCol * (.75 + .5 * band), a); }`;
function tornado(x, y, r, h, el, dur, o = {}) {
  const P = PAL[el], grp = new THREE.Group(), mats = [];
  [[1, P.b, .8, 3.2], [.72, P.a, .7, 4.1], [1.25, new THREE.Color(P.b).lerp(new THREE.Color(1, 1, 1), .35).getHex(), .4, 2.4]].forEach(([k, c, a, sp], i) => {
    const g = new THREE.CylinderGeometry(r * 1.25 * k, r * .22 * k, h * (1 - i * .08), 28, 8, true); g.translate(0, h * (1 - i * .08) / 2, 0);
    const pos = g.attributes.position; for (let j = 0; j < pos.count; j++) { const yy = pos.getY(j) / h, ang = yy * 2.2; const xx = pos.getX(j), zz = pos.getZ(j); pos.setX(j, xx * Math.cos(ang) - zz * Math.sin(ang) + Math.sin(yy * 5) * .15 * r); pos.setZ(j, xx * Math.sin(ang) + zz * Math.cos(ang)); }
    const m = new THREE.ShaderMaterial({ uniforms: { uCol: { value: col(c) }, uTime: { value: 0 }, uA: { value: 0 }, uSp: { value: sp } }, vertexShader: TOVS, fragmentShader: TOFS, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    mats.push([m, a]); const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 8; grp.add(mesh); });
  C.scene.add(grp); let t = 0; const path = o.path;
  C.list.push(dt => { t += dt; const k = t / dur; let x0 = x, y0 = y; if (path) { const pp = path(t); x0 = pp[0]; y0 = pp[1]; } const [wx, gy, wz] = WP(x0, y0); grp.position.set(wx, gy, wz);
    grp.rotation.y += dt * 5; const env = k < .12 ? k / .12 : k > .8 ? (1 - k) / .2 : 1, gg = o.gT ? (u => u * u * (3 - 2 * u))(Math.min(1, t / o.gT)) : 1, gw = o.gT ? .15 + .85 * gg : 1, gh = o.gT ? .2 + .8 * gg : 1; grp.scale.set((.6 + .4 * env) * gw, env * gh, (.6 + .4 * env) * gw);
    const kf = o.K && o.K.dead ? Math.max(0, 1 - (performance.now() - o.K.at) / 500) : 1; for (const [m, a] of mats) { m.uniforms.uTime.value = t; m.uniforms.uA.value = a * env * kf; } if (kf <= 0) t = dur;
    if (Math.random() < .7) shapes(x0, y0, 1, [P.b, P.c, 0x8ce99a], 2, { r: r * 1.6, h: .3, hr: h * .7, spd: 3.5, out: 1, vy: 1.5, grav: -.2, life: .9, size: .2 });
    if (o.onTick) o.onTick(x0, y0, dt);
    if (k >= 1) { C.scene.remove(grp); grp.children.forEach(c => { c.geometry.dispose(); }); mats.forEach(([m]) => m.dispose()); return false; } return true; });
}

// ---------------------------------------------------------------- crescents (wind blade / shadow slash / wings) ----
const CRFS = `varying vec2 vUv; uniform vec3 uCol, uEdge; uniform float uA;
void main(){ float r = vUv.y; float edge = smoothstep(.55, 1., r); float tip = sin(vUv.x * 3.14159); float a = tip * smoothstep(0., .5, r) * uA; if (a < .02) discard;
  gl_FragColor = vec4(mix(uCol, uEdge, edge), a); }`;
function crescentMesh(c, edge, R, w, arc) {
  const g = new THREE.RingGeometry(R - w, R, 24, 2, -arc / 2, arc);
  // remap uv: x = along arc, y = across (0 inner -> 1 outer)
  const pos = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < pos.count; i++) { const px = pos.getX(i), py = pos.getY(i), a = Math.atan2(py, px), rr = Math.hypot(px, py); uv.setXY(i, (a + arc / 2) / arc, (rr - (R - w)) / w); }
  return new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uCol: { value: col(c) }, uEdge: { value: col(edge) }, uA: { value: 1 } }, fragmentShader: CRFS, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', transparent: true, depthWrite: false, side: THREE.DoubleSide }));
}
function crescentFly(x1, y1, x2, y2, el, o = {}) {
  const P = PAL[el], m = crescentMesh(o.c ?? P.b, o.edge ?? P.a, o.R ?? 1.1, o.w ?? .45, o.arc ?? 2.2), [ax, ag, az] = WP(x1, y1, o.h ?? .7), [bx, bg, bz] = WP(x2, y2, o.h ?? .7);
  const yaw = Math.atan2(bx - ax, bz - az); m.rotation.order = 'YXZ'; m.rotation.set(-PI / 2, yaw, o.roll ?? 0); m.renderOrder = 9; C.scene.add(m);
  const dur = o.dur ?? .45; let t = 0, acc = 0;
  C.list.push(dt => { t += dt; const u = Math.min(1, t / dur); const x = ax + (bx - ax) * u, z = az + (bz - az) * u, yy = ag + (bg - ag) * u;
    m.position.set(x, yy, z); m.rotation.z = yaw + PI / 2 + (o.spin ? t * o.spin : 0); m.material.uniforms.uA.value = u > .8 ? (1 - u) / .2 : 1; const s = (o.s ?? 1) * (.6 + .4 * Math.min(1, u * 4)); m.scale.set(s, s, s);
    acc += dt; while (acc > .03) { acc -= .03; const lx = x / 2, ly = z / 2; if (el === 'wind') shapes(lx, ly, 1, [P.b, 0xb2f2bb], 2, { r: .5, h: .5, hr: .4, spd: .8, vy: .4, life: .7, size: .16 }); else if (el === 'dark') { motes(lx, ly, 2, P.b, { r: .4, h: .5, up: .3, spd: .3, life: .5, size: .35, k: .8 }); smoke(lx, ly, 1, { c: 0x2b1640, size: .5, h: .5, up: .2, life: .6 }); } else if (el === 'fire') flames(lx, ly, 2, { h: .5, size: .5, life: .6, up: .4 }); }
    if (u >= 1) { C.scene.remove(m); m.geometry.dispose(); m.material.dispose(); o.onEnd && o.onEnd(); return false; } return true; });
}

// ---------------------------------------------------------------- falling objects ----
function fall(x, y, kind, o = {}) {
  const el = o.el, P = PAL[el], [wx, gy, wz] = WP(x, y), dur = o.dur ?? .5, H = o.H ?? 14, sx = wx - (o.dx ?? 5), sz = wz - (o.dz ?? 3);
  let m;
  if (kind === 'meteor') { m = new THREE.Group(); const ms = o.s ?? 1; // a blazing core instead of a rock
    orb(x, y, .42 * ms, { dur, in: .05, out: .97, base: .05, c1: 0xffffff, c2: 0xffe066, c3: 0xff7a1a, follow: u => { const e = u * u; const px = sx + (wx - sx) * e, pz = sz + (wz - sz) * e; return [px / 2, pz / 2, gy + H * (1 - e) - C.ground(px / 2, pz / 2)]; } }); }
  else if (kind === 'boulder') { m = new THREE.Mesh(geo('rock'), toonMat(0x9c7a5b, 0xffe8cc, .5)); m.scale.setScalar(o.s ?? 1); }
  else if (kind === 'ice') { m = new THREE.Mesh(geo('crystal'), toonMat(0xa5d8ff, 0xffffff, 1.2)); m.scale.setScalar(o.s ?? 1); m.rotation.x = PI; }
  else if (kind === 'spear') { m = new THREE.Mesh(geo('spear'), toonMat(0xfff3bf, 0xffd43b, 1.5)); m.scale.setScalar(o.s ?? 1); }
  else if (kind === 'blade') { m = crescentMesh(P.b, P.a, .7, .3, 2.4); }
  m.renderOrder = 7; C.scene.add(m); m.material = m.material || { dispose() {} }; const im = m.isInstancedMesh ? null : m;
  let t = 0, acc = 0; const dir = new THREE.Vector3(wx - sx, -H, wz - sz).normalize();
  if (kind === 'spear') m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().negate());
  C.list.push(dt => { t += dt; const u = Math.min(1, t / dur), e = u * u;
    m.position.set(sx + (wx - sx) * e, gy + H * (1 - e), sz + (wz - sz) * e);
    if (kind === 'meteor' || kind === 'boulder') { m.rotation.x += dt * 6; m.rotation.z += dt * 4; }
    if (kind === 'blade') { m.rotation.set(-PI / 2 + .9, 0, t * 18); }
    acc += dt; while (acc > .02) { acc -= .02; const lx = m.position.x / 2, ly = m.position.z / 2, hh = m.position.y - C.ground(lx, ly);
      if (kind === 'meteor') { flames(lx, ly, 2, { h: hh, hr: .2, r: .3 * (o.s ?? 1), size: .7 * (o.s ?? 1), up: .3, life: .5, spr: .3 }); if (Math.random() < .3) smoke(lx, ly, 1, { h: hh, size: .6, up: .2, life: .8 }); }
      else if (kind === 'ice') motes(lx, ly, 1, 0xd0ebff, { h: hh, r: .2, up: .2, spd: .2, life: .4, size: .3 });
      else if (kind === 'spear') motes(lx, ly, 2, 0xffe066, { h: hh, r: .1, up: 0, spd: .05, life: .25, size: .35, k: .8 });
      else if (kind === 'boulder') { if (Math.random() < .3) smoke(lx, ly, 1, { c: 0x8a7560, h: hh, size: .4, up: .1, life: .5 }); }
      else if (kind === 'blade') shapes(lx, ly, 1, [P.b, 0xb2f2bb], 2, { r: .3, h: hh, hr: .1, spd: .5, vy: .2, life: .5, size: .14 }); }
    if (u >= 1) { C.scene.remove(m); if (m.material.dispose) m.material.dispose(); if (kind === 'blade') m.geometry.dispose(); o.onHit && o.onHit(x, y); return false; } return true; });
}

// ---------------------------------------------------------------- dome / orb / pillar ----
const DOFS = `varying vec3 vN; varying vec3 vV; varying vec3 vP; uniform vec3 uCol, uHit; uniform float uA, uTime, uD;
void main(){ float dd = length(vP - uHit), nz = fract(sin(dot(floor(vP * 1.7), vec3(12.9898, 78.233, 37.719))) * 43758.5453), edge = uD + nz * 1.4 - .7; if (uD > 0. && dd < edge) discard; float rim2 = uD > 0. ? 1. - smoothstep(0., 1.6, dd - edge) : 0.; /* 相殺: eaten away from where the black hole touched */
  float f = clamp(1. - abs(dot(normalize(vN), normalize(vV))), 0., 1.); vec2 h = vec2(atan(vP.z, vP.x) * 3.0, vP.y * 2.6); vec2 g = abs(fract(h + vec2(0., uTime * .1)) - .5);
  float hex = smoothstep(.42, .48, max(g.x, g.y)); float a = (pow(f, 2.2) * .9 + hex * .35) * uA + rim2 * .5 * uA; gl_FragColor = vec4(mix(uCol * (.6 + f), vec3(.8), rim2), a); }`;
const DOVS = 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vP = position; vec4 w = modelMatrix * vec4(position, 1.); vN = mat3(modelMatrix) * normal; vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
function dome(x, y, r, c, dur, o = {}) {
  const [wx, gy, wz] = WP(x, y), u = { uCol: { value: col(c) }, uA: { value: 0 }, uTime: { value: 0 }, uHit: { value: new THREE.Vector3() }, uD: { value: 0 } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 20, 0, PI * 2, 0, PI / 2), new THREE.ShaderMaterial({ uniforms: u, vertexShader: DOVS, fragmentShader: DOFS, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  m.position.set(wx, gy, wz); m.renderOrder = 8; C.scene.add(m); let t = 0;
  C.list.push(dt => { t += dt; const DS = o.kill && o.kill.dis; if (DS) { u.uHit.value.set(DS.x - wx, 1.5, DS.z - wz); u.uD.value = DS.w; if (DS.w > r * 2.2) { C.scene.remove(m); m.geometry.dispose(); m.material.dispose(); return false; } } // 相殺: dissolve from the hit point
    if (o.kill && o.kill.dead && !DS && o._kt === undefined) o._kt = t; const k = o._kt !== undefined ? Math.max(t / dur, (t - o._kt) / .08 >= 1 ? 1 : 0) : t / dur; u.uTime.value = t; u.uA.value = (o.a ?? .8) * (k < .06 ? k / .06 : k > .9 ? (1 - k) / .1 : 1) * (.85 + .15 * Math.sin(t * 4)) * (o._kt !== undefined ? Math.max(0, 1 - (t - o._kt) / .08) : 1); const s = o.grow ? Math.max(.01, 1 - Math.pow(1 - Math.min(1, t / o.grow), 3)) : k < .06 ? .3 + .7 * (k / .06) * (1.1 - .1 * k / .06) : 1; m.scale.set(s, s, s); // grow: spreads out over that many seconds
    if (k >= 1) { C.scene.remove(m); m.geometry.dispose(); m.material.dispose(); return false; } return true; });
}
function voidOrb(x, y, r, dur, o = {}) {
  const [wx, gy, wz] = WP(x, y, o.h ?? .8), P = PAL.dark;
  const core = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), new THREE.MeshBasicMaterial({ color: 0x0a0310 })); core.position.set(wx, gy, wz); core.renderOrder = 7; C.scene.add(core);
  const u = { uCol: { value: col(P.b, 1.1) }, uA: { value: 1 }, uTime: { value: 0 } };
  const rim = new THREE.Mesh(new THREE.SphereGeometry(r * 1.12, 32, 16), new THREE.ShaderMaterial({ uniforms: u, vertexShader: DOVS, fragmentShader: `varying vec3 vN; varying vec3 vV; uniform vec3 uCol; uniform float uA; void main(){ float f = clamp(1. - abs(dot(normalize(vN), normalize(vV))), 0., 1.); gl_FragColor = vec4(uCol, pow(clamp(f, 0., 1.), 2.5) * uA); }`, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  rim.position.copy(core.position); rim.renderOrder = 8; C.scene.add(rim);
  let t = 0; C.list.push(dt => { t += dt; const k = t / dur, s = k < .15 ? k / .15 : k > .85 ? Math.max(.01, (1 - k) / .15) : 1 + Math.sin(t * 9) * .04; core.scale.setScalar(s); rim.scale.setScalar(s); u.uTime.value = t;
    motes(x, y, 2, Math.random() < .5 ? P.b : P.c, { r: r * 2.6, h: (o.h ?? .8) - .3, hr: .6, in: 1, spd: 1.4, up: 0, life: .45, size: .25, k: .8 });
    if (k >= 1) { for (const q of [core, rim]) { C.scene.remove(q); q.geometry.dispose(); q.material.dispose(); } o.onEnd && o.onEnd(); return false; } return true; });
}
const PIFS = `varying vec2 vUv; uniform vec3 uCol; uniform float uA, uTime; void main(){ float e = sin(vUv.x * 3.14159 * 2. * 6. + uTime * 4.) * .15 + .85; float fy = pow(clamp(1. - vUv.y, 0., 1.), .7) * smoothstep(0., .05, vUv.y); float a = e * fy * uA; gl_FragColor = vec4(uCol, a); }`;
function beamPillar(x, y, r, h, c, dur, o = {}) {
  const [wx, gy, wz] = WP(x, y), u = { uCol: { value: col(c, o.k ?? .9) }, uA: { value: 0 }, uTime: { value: 0 } }, mk = rr => { const g = new THREE.CylinderGeometry(rr, rr * (o.taper ?? 1), h, 28, 1, true); g.translate(0, h / 2, 0); return new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: PIFS, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); };
  const a = mk(r), b = mk(r * .45); for (const q of [a, b]) { q.position.set(wx, gy, wz); q.renderOrder = 8; C.scene.add(q); }
  let t = 0; C.list.push(dt => { t += dt; const k = t / dur; u.uTime.value = t; u.uA.value = (o.a ?? .75) * (k < .1 ? k / .1 : k > (o.r1 ? .45 : .7) ? (1 - k) / (o.r1 ? .55 : .3) : 1); const s = o.r1 ? (k < .08 ? .3 + .7 * k / .08 : 1 + (o.r1 / r - 1) * (1 - Math.pow(1 - Math.min(1, (k - .08) / .6), 3))) : k < .1 ? .3 + .7 * k / .1 : 1 - (k - .1) * .25; a.scale.set(s, 1, s); b.scale.set(s, 1, s);
    if (k >= 1) { for (const q of [a, b]) { C.scene.remove(q); q.geometry.dispose(); } a.material.dispose(); b.material.dispose(); return false; } return true; });
}

// ---------------------------------------------------------------- helpers per element ----
function fireBurst(x, y, s = 1) { flames(x, y, Math.round(18 * s), { r: .5 * s, size: .75 * s, up: 1.2, spr: 2.2 * s }); smoke(x, y, Math.round(6 * s), { r: .6 * s, size: .8 * s, spd: .9 * s, life: 1.2 }); motes(x, y, Math.round(10 * s), PAL.fire.a, { r: .4 * s, up: 4, spd: 3 * s, grav: 6, ember: 1, size: .14, life: 1 }); C.tRing(x, y, PAL.fire.b, 1.1 * s, { life: .35, k: 1 }); C.tShard(x, y, 0x3b2a26, Math.round(5 * s), { size: .09, spd: 3 * s }); }
function iceBurst(x, y, s = 1) { C.tShard(x, y, 0xd0ebff, Math.round(10 * s), { size: .14 * s, spd: 3.5 * s, up: 5 }); shapes(x, y, Math.round(8 * s), [0xffffff, 0xd0ebff], 3, { r: .5 * s, h: .8, hr: .6, spd: 2 * s, vy: 1.4, grav: 2, life: 1, size: .22 }); C.tRing(x, y, PAL.ice.b, 1 * s, { life: .35, k: 1 }); smoke(x, y, Math.round(4 * s), { c: 0xe7f5ff, size: .7 * s, h: .3, up: .4, life: .9 }); }
function rockBurst(x, y, s = 1) { C.tShard(x, y, 0x8b5e34, Math.round(10 * s), { size: .16 * s, spd: 4 * s, up: 6 }); smoke(x, y, Math.round(7 * s), { c: 0xb59a7a, size: .9 * s, r: .7 * s, spd: 1.4 * s, up: .5, life: 1.2 }); C.tRing(x, y, PAL.stone.b, 1.2 * s, { life: .4, k: .9 }); }
function lightBurst(x, y, s = 1) { C.tStar(x, y, PAL.light.b, .9 * s, { h: .6, life: .25, k: 1.05 }); motes(x, y, Math.round(14 * s), PAL.light.b, { r: .4 * s, up: 3, spd: 2.5 * s, grav: 2, life: .9, size: .2 }); shapes(x, y, Math.round(4 * s), [0xfff9db, 0xffe8a1], 4, { r: .4, h: .7, hr: .4, spd: 1.2, vy: .8, grav: .4, life: 1.2, size: .2 }); C.tRing(x, y, PAL.light.b, 1 * s, { life: .3, k: .9 }); }
function darkBurst(x, y, s = 1) { smoke(x, y, Math.round(8 * s), { c: 0x2b1640, size: .8 * s, r: .4 * s, spd: 1.2 * s, up: .6, life: .9 }); motes(x, y, Math.round(12 * s), PAL.dark.c, { r: .4 * s, up: 2, spd: 2.5 * s, life: .7, size: .25, k: .7 }); C.tRing(x, y, PAL.dark.b, 1 * s, { life: .3, k: .9 }); }
function windBurst(x, y, s = 1) { shapes(x, y, Math.round(12 * s), [PAL.wind.b, 0xb2f2bb, 0x8ce99a], 2, { r: .5 * s, h: .4, hr: .6, spd: 4 * s, vy: 1.6, grav: .4, life: 1, size: .2 }); C.tRing(x, y, PAL.wind.a, 1.1 * s, { life: .3, k: .8 }); smoke(x, y, Math.round(3 * s), { c: 0xe6fcf5, size: .6, h: .3, up: .3, life: .6 }); }
const lineDo = (x1, y1, x2, y2, n, fn) => { for (let i = 0; i <= n; i++) { const u = i / n; fn(x1 + (x2 - x1) * u, y1 + (y2 - y1) * u, i, u); } };
const shk = (ms, k) => C.shake && C.shake(ms, k);
// impact kit: hit stop + impact frame + camera punch (s = strength 0..1.5)
const bigHit = (s = 1, frame = 1) => { C.hitStop && C.hitStop(Math.round(70 + 60 * s)); if (frame) C.impact && C.impact(55 + 25 * s); C.punch && C.punch(.05 + .06 * s, 260 + 120 * s); };
const kick = s => { C.punch && C.punch(.02 + .03 * s, 200); };

// ---------------------------------------------------------------- MASTER SHADER mesh VFX (anime/Genshin style) ----
// One unlit shader on simple shapes (crescent / open cylinder / ground ring / sphere / cone).
// Procedural fbm noise scrolls over the UVs, a 3-band colour ramp gives crisp toon colour,
// and erosion (dissolve) with a hot edge makes things burn in and burn out.
const MVS = `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const MFS = `uniform float uT; uniform float uTime; uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uC3; uniform vec2 uScroll; uniform vec2 uNS;
uniform float uIn; uniform float uOut; uniform float uMode; uniform float uA; uniform float uSeed; uniform float uSweep; uniform float uEdgeW; uniform float uBase;
varying vec2 vUv; varying vec3 vN; varying vec3 vV;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * n2(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
void main(){
  vec2 uv = vUv; float m = 1.;
  vec2 q = vec2(uv.x * uNS.x, uv.y * uNS.y) + uScroll * uTime + uSeed;
  if (uMode > 3.5) q = vec2(uv.x * uNS.x, uv.y * uNS.y - uTime * uScroll.y) + uSeed; // cone/flame: scroll upward
  float n = fbm(q);
  if (uMode < .5) { // crescent slash: u along the swing, v across (0 inner .. 1 outer)
    float head = uSweep > 0. ? min(1., uT / uSweep) : 1.;
    float body = pow(sin(3.14159 * clamp(uv.x, 0., 1.)), .55);
    float across = 1. - abs(uv.y - .62) / .62; across = clamp(across, 0., 1.);
    float thick = body * (.35 + .65 * uv.x); // thicker toward the head
    m = smoothstep(1. - thick, 1. - thick + .25, across) * smoothstep(head + .02, head - .12, uv.x);
    m *= .55 + .45 * smoothstep(.0, .5, uv.x);
  } else if (uMode < 1.5) { // open cylinder shell: v = height
    m = pow(1. - uv.y, 1.1) * smoothstep(0., .08, uv.y); n = fbm(vec2(uv.x * uNS.x, uv.y * uNS.y * .35) + vec2(uScroll.x * uTime, uScroll.y * uTime) + uSeed);
  } else if (uMode < 2.5) { // ground ring: v = radial 0 inner .. 1 outer
    m = smoothstep(.5, .8, uv.y) * smoothstep(1., .88, uv.y) + .22 * smoothstep(.1, .7, uv.y) * smoothstep(1., .75, uv.y);
  } else if (uMode < 3.5) { // sphere: fresnel shell + body
    float fr = 1. - abs(dot(normalize(vN), normalize(vV))); m = pow(fr, 1.4) * 1.15;
  } else { // cone / flame tongue
    m = pow(1. - uv.y, .9) * (.6 + .4 * sin(uv.x * 6.283 * 3. + uTime * 4.));
  }
  float k = m * (1.25 * n - .05);
  float er = max(uIn > 0. ? 1. - uT / uIn : 0., uT > uOut ? (uT - uOut) / max(.001, 1. - uOut) : 0.);
  er = clamp(er, 0., 1.) * 1.05 + uBase;
  float a = smoothstep(er, er + .05, k);
  if (a < .01) discard;
  vec3 c = k > .92 ? uC1 : k > .58 ? uC2 : uC3; a *= k > .58 ? 1. : .7;
  c = mix(c, uC1, smoothstep(er + uEdgeW, er, k) * step(.08, er) * .8); // burning edge while dissolving
  gl_FragColor = vec4(c, a * uA);
}`;
const MG = {};
const MPAL = { fire: { a: 0xffe9a0, b: 0xff9a2e, c: 0xe8431a } };
function mgeo(kind) {
  if (MG[kind]) return MG[kind]; let g;
  if (kind === 'slash') { const R = 1, w = .42, arc = 2.6; g = new THREE.RingGeometry(R - w, R, 40, 3, -arc / 2, arc); const pos = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) { const px = pos.getX(i), py = pos.getY(i), an = Math.atan2(py, px), rr = Math.hypot(px, py); uv.setXY(i, (an + arc / 2) / arc, (rr - (R - w)) / w); } }
  else if (kind === 'cyl') { g = new THREE.CylinderGeometry(1, 1, 1, 36, 1, true); g.translate(0, .5, 0); g.attributes.uv.array.forEach((v, i, A) => { if (i % 2) A[i] = v; }); }
  else if (kind === 'flare') { g = new THREE.CylinderGeometry(1, .22, 1, 40, 8, true); g.translate(0, .5, 0); }
  else if (kind === 'cone') { g = new THREE.CylinderGeometry(.08, 1, 1, 32, 6, true); g.translate(0, .5, 0); }
  else if (kind === 'ring') { g = new THREE.RingGeometry(.0, 1, 64, 2); const pos = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < pos.count; i++) { const px = pos.getX(i), py = pos.getY(i); uv.setXY(i, (Math.atan2(py, px) + PI) / (2 * PI), Math.hypot(px, py)); } }
  else if (kind === 'sphere') g = new THREE.SphereGeometry(1, 32, 20);
  return MG[kind] = g;
}
// o: x,y (game), h (height above ground, world), s (world scale) or sx/sy/sz, yaw, pitch, roll, dur, el / c1 c2 c3, mode,
//    ns [x,y], scroll [x,y], in, out, sweep, add, grow (fn u->scale mult), spin, follow (fn u -> [x,y,h]), a, edge
function mfx(kind, o) {
  const P = MPAL[o.el || 'fire'] || PAL[o.el || 'fire'], mode = o.mode ?? { slash: 0, cyl: 1, ring: 2, sphere: 3, cone: 4 }[kind];
  const u = { uT: { value: 0 }, uTime: { value: 0 }, uC1: { value: col(o.c1 ?? P.a, o.k ?? 1.05) }, uC2: { value: col(o.c2 ?? P.b, o.k ?? 1) }, uC3: { value: col(o.c3 ?? P.c, o.k ?? .95) },
    uScroll: { value: new THREE.Vector2(...(o.scroll || [0, 0])) }, uNS: { value: new THREE.Vector2(...(o.ns || [4, 2])) }, uIn: { value: o.in ?? .12 }, uOut: { value: o.out ?? .5 },
    uMode: { value: mode }, uA: { value: o.a ?? 1 }, uSeed: { value: Math.random() * 50 }, uSweep: { value: o.sweep ?? 0 }, uEdgeW: { value: o.edge ?? .12 }, uBase: { value: o.base ?? .06 } };
  const m = new THREE.Mesh(mgeo(kind), new THREE.ShaderMaterial({ uniforms: u, vertexShader: MVS, fragmentShader: MFS, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending }));
  m.renderOrder = o.ro ?? 10; m.rotation.order = 'YXZ'; m.frustumCulled = false;
  const place = (x, y, hh) => { const [wx, gy, wz] = WP(x, y, hh); m.position.set(wx, gy, wz); };
  place(o.x, o.y, o.h ?? 0); m.rotation.set(o.pitch ?? 0, o.yaw ?? 0, o.roll ?? 0);
  const S = o.s ?? 1, sx = (o.sx ?? 1) * S, sy = (o.sy ?? 1) * S, sz = (o.sz ?? 1) * S; m.scale.set(sx, sy, sz); C.scene.add(m);
  const dur = o.dur ?? .6; let t = 0;
  C.list.push(dt => { t += dt; const k = Math.min(1, t / dur); u.uT.value = k; u.uTime.value = t;
    if (o.grow) { const g = o.grow(k); m.scale.set(sx * (g[0] ?? g), sy * (g[1] ?? g), sz * (g[2] ?? g)); }
    if (o.spin) m.rotation.y += o.spin * dt; if (o.follow) { const f = o.follow(k); place(f[0], f[1], f[2]); }
    if (o.K && o.K.dead) { const kf = 1 - (performance.now() - o.K.at) / 500; u.uA.value = (o.a ?? 1) * Math.max(0, kf); if (kf <= 0) t = dur; } // absorbed into a reaction storm
    if (t >= dur) { C.scene.remove(m); m.material.dispose(); return false; } return true; });
  return m;
}
// world yaw from game direction (W maps game x,y -> world x,z)
const yawTo = (x1, y1, x2, y2) => { const [ax, az] = C.W(x1, y1), [bx, bz] = C.W(x2, y2); return Math.atan2(bx - ax, bz - az); };
// a slash standing up, facing the direction, swinging horizontally (tilt = lean)
// yaw = direction the cut travels toward; the crescent bulges that way. Two layers: toon body + additive hot core.
function slash(x, y, yaw, o = {}) { const base = { x, y, h: o.h ?? .9, s: o.s ?? 2, sy: 1, yaw: yaw - PI / 2 + (o.flip ? PI : 0), pitch: -PI / 2 + (o.tilt ?? .25), roll: (o.roll ?? 0), dur: o.dur ?? .42, sweep: o.sweep ?? .35, in: 0, out: o.out ?? .5, ns: [6, 1.5], scroll: [-3, 0], el: o.el, c1: o.c1, c2: o.c2, c3: o.c3, k: o.k, edge: .15, grow: u => 1 + u * .18 };
  const m = mfx('slash', { ...base, add: o.add });
  if (!o.noCore) mfx('slash', { ...base, s: (o.s ?? 2) * .97, add: 1, a: .75, base: .3, c1: 0xffffff, c2: o.core ?? 0xfff3bf, c3: o.core2 ?? (o.c1 ?? (MPAL[o.el || 'fire'] || PAL[o.el || 'fire']).a), ro: 11 });
  return m; }
function shock(x, y, r, o = {}) { return mfx('ring', { k: 1, base: .22,  x, y, h: o.h ?? .06, s: 2 * r, pitch: -PI / 2, dur: o.dur ?? .55, in: 0, out: .25, ns: [16, 3], scroll: [.3, -1.5], el: o.el, c1: o.c1, c2: o.c2, c3: o.c3, add: o.add, grow: u => .25 + .75 * (1 - Math.pow(1 - u, 3)), edge: .2 }); }
function shell(x, y, r, hgt, o = {}) { return mfx(o.cone ? 'cone' : 'cyl', { k: 1, base: o.base ?? .34,  x, y, h: o.h ?? 0, s: 1, sx: 2 * r, sz: 2 * r, sy: hgt, dur: o.dur ?? .8, in: o.in ?? .15, out: o.out ?? .45, ns: o.ns ?? [6, 2.5], scroll: o.scroll ?? [.2, -1.6], el: o.el, c1: o.c1, c2: o.c2, c3: o.c3, add: o.add, spin: o.spin ?? 2, grow: o.grow, edge: .15 }); }
function orb(x, y, r, o = {}) { return mfx('sphere', { k: .8, base: o.base ?? .18,  x, y, h: o.h ?? .8, s: 2 * r, dur: o.dur ?? .6, in: o.in ?? .1, out: o.out ?? .6, ns: [5, 4], scroll: [.6, -1.2], el: o.el, c1: o.c1, c2: o.c2, c3: o.c3, add: o.add ?? 1, grow: o.grow, follow: o.follow, spin: o.spin ?? 3 }); }
// big anime impact: ground shockwave + rising flame cone + expanding dome + toon flames
function boomFX(x, y, s = 1, el = 'fire') {
  shock(x, y, 1.6 * s, { el, dur: .55 }); shock(x, y, 1.1 * s, { el, dur: .4, c1: 0xffe066 });
  shell(x, y, .55 * s, 2.6 * s, { el, cone: 1, dur: .7, in: .08, out: .3, scroll: [0, 3], ns: [3, 2], grow: u => [1 + u * .5, .5 + u * .8, 1 + u * .5] });
  orb(x, y, .7 * s, { el, h: .3, dur: .55, in: .05, out: .25, grow: u => .4 + .9 * (1 - Math.pow(1 - u, 2)) });
}

// ---------------------------------------------------------------- the 30 spells ----
// o: { h, s, x, y, hx, hy, x2, y2, r, len, w, t, n, pts:[[x,y]], en:[[x,y]], view }
// ---------------------------------------------------------------- 天割り kit: sky rift, gold sky bolts, the mountain builder ----
const DROPMT = []; // mountains that fell from 天割り, waiting for the game to make them a barrier (taromt with drop)
const TFSC = TFS.replace('uniform float uGlow, uA;', 'uniform float uGlow, uA, uClip;').replace('void main(){', 'void main(){ if (vW.y > uClip) discard;');
function toonClip(c, rim, glow) { return new THREE.ShaderMaterial({ uniforms: { uCol: { value: col(c) }, uRim: { value: col(rim) }, uGlow: { value: glow }, uA: { value: 1 }, uClip: { value: 999 } }, vertexShader: TVS, fragmentShader: TFSC, transparent: true, depthWrite: true }); }
function mkMount(clip) { // the castle-sized 大地の怒り / 天割り mountain (group origin = its base)
  const grp = new THREE.Group(), mk = clip ? toonClip : toonMat, mt = mk(0x8b6a4e, 0xffe8cc, .35), mt2 = mk(0x6e5440, clip ? 0xffc94d : 0xffc078, .5);
  const add = (g, m, x, y, z, sx, sy, sz, ry, rx = 0) => { const k = new THREE.Mesh(geo(g), m); k.position.set(x, y, z); k.scale.set(sx, sy, sz); k.rotation.set(rx, ry, 0); k.castShadow = true; if (clip) k.renderOrder = 9; grp.add(k); return k; };
  add('rock', mt, 0, 2.2, 0, 4.2, 5.6, 4.2, .4); add('rock', mt, 1.6, 1.2, .8, 2.8, 3.2, 2.6, 1.3); add('rock', mt, -1.7, 1, -.6, 2.6, 2.8, 2.8, 2.2); add('rock', mt, .4, .8, -1.9, 2.4, 2.2, 2.2, .9);
  add('spike', mt2, 0, 4.4, 0, 2.2, 4.4, 2.2, .2); add('spike', mt2, 1.5, 3, .6, 1.4, 3, 1.4, 1, .25); add('spike', mt2, -1.3, 2.8, -.8, 1.3, 2.8, 1.3, 2, -.25); add('spike', mt2, .2, 2.4, 1.6, 1.1, 2.2, 1.1, .5, .35);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; add('rock', mt, Math.cos(a) * 2.9, .3, Math.sin(a) * 2.9, 1 + Math.random() * .6, .9 + Math.random() * .6, 1 + Math.random() * .6, a); }
  return { grp, mats: [mt, mt2] };
}
function sinkMount(M, x, y) { const { grp, mats } = M, y0 = grp.position.y; let t = 0;
  const SN = typeof Snd !== 'undefined' ? Snd : null; SN && SN.sfx('rock_rumble', { v: .5, rate: 1.2, dur: .9 }); rockBurst(x, y, 2); smoke(x, y, 14, { c: 0xb59a7a, r: 2.2, size: 2, spd: 2.5, up: .4, life: 1.4, h: .2 });
  C.list.push(dt => { t += dt; const u = Math.min(1, t / .9); grp.position.y = y0 - 9 * u * u; grp.position.x += Math.sin(t * 60) * .03; if (Math.random() < .5) C.tShard(x + (Math.random() - .5) * 3, y + (Math.random() - .5) * 3, 0x7a5636, 2, { size: .16, spd: 2, up: 4 });
    if (u >= 1) { C.scene.remove(grp); mats.forEach(m => m.dispose()); return false; } return true; }); }
// the 天割り sky-boulder: a craggy faceted rock with glowing gold veins (3D voronoi cracks), not spiky like 大地の怒り
const MEFS = `varying vec3 vN; varying vec3 vV; varying vec3 vP; uniform vec3 uCol, uRim, uHot; uniform float uGlow, uA, uHeat, uClip;
vec3 h3(vec3 p){ p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6))); return fract(sin(p) * 43758.5453); }
float vor(vec3 p){ vec3 i = floor(p), f = fract(p); float d1 = 8., d2 = 8.; for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec3 g = vec3(float(x), float(y), float(z)), r = g + h3(i + g) - f; float d = dot(r, r); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } return sqrt(d2) - sqrt(d1); }
void main(){ vec3 n = normalize(vN); float d = dot(n, normalize(vec3(.4, .85, .35))); float sh = d > .45 ? 1. : d > -.05 ? .76 : .55;
  float f = 1. - max(dot(n, normalize(vV)), 0.); vec3 c = uCol * sh + uRim * smoothstep(.55, .85, f) * uGlow; c *= mix(1., .6, smoothstep(.86, .97, f));
  float e = vor(vP * 2.1), cr = 1. - smoothstep(.015, .075, e), halo = (1. - smoothstep(.0, .22, e)) * .35;
  c = mix(c, uHot * (1.2 + 1.6 * uHeat), clamp(cr * uHeat + halo * uHeat * .6, 0., 1.)); gl_FragColor = vec4(c, uA); }`;
const MEVS = `varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vP = position; vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
function meteorGeo(seed) { const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, v = new THREE.Vector3(), k = [rnd(1, 3), rnd(1, 3), rnd(1, 3), rnd(0, 6), rnd(0, 6), rnd(0, 6)];
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const n = .16 * Math.sin(v.x * k[0] * 2.3 + k[3]) * Math.sin(v.y * k[1] * 2.1 + k[4]) + .1 * Math.sin(v.z * k[2] * 3.1 + k[5] + seed) + .05 * Math.sin((v.x + v.y + v.z) * 7 + seed);
    const fl = v.y < -.35 ? .82 + (v.y + 1) * .27 : 1; v.multiplyScalar((1 + n) * fl); p.setXYZ(i, v.x, v.y, v.z); } // a little flattened underneath so it sits in its crater
  g.computeVertexNormals(); return g; } // non-indexed → flat faceted toon facets
function mkMeteor() { const grp = new THREE.Group(), mat = new THREE.ShaderMaterial({ uniforms: { uCol: { value: col(0x6e5846) }, uRim: { value: col(0xffd27a) }, uHot: { value: col(0xffb43a) }, uGlow: { value: 1 }, uA: { value: 1 }, uHeat: { value: 1 }, uClip: { value: 999 } }, vertexShader: MEVS, fragmentShader: MEFS });
  const add = (s, x, y, z, sx, sy, sz, r) => { const m = new THREE.Mesh(meteorGeo(s), mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(r, r * 1.7, r * .6); m.castShadow = true; grp.add(m); return m; };
  add(1, 0, 2.3, 0, 3.4, 2.9, 3.3, .3); add(2, 2.2, 1.3, .9, 1.6, 1.4, 1.5, 1.1); add(3, -2.1, 1.2, -.7, 1.5, 1.3, 1.6, 2.2); add(4, .4, 1, -2.2, 1.3, 1.1, 1.2, .7); add(5, -.6, 4.4, .5, 1.5, 1.3, 1.4, 1.9);
  return { grp, mats: [mat] }; }
let RFT = null;
function riftTex() { if (RFT) return RFT; const S = 512, mkc = () => { const cv = document.createElement('canvas'); cv.width = S; cv.height = S; return cv; };
  // a jagged lens-shaped tear (void) and branching gold cracks round it (glow)
  const pts = []; const N = 26; for (let i = 0; i <= N; i++) { const u = i / N, x = 20 + u * (S - 40), w = Math.sin(u * PI) * S * .36 * (.75 + Math.random() * .5); pts.push([x, S / 2 - w * .5 + rnd(-8, 8), S / 2 + w * .5 + rnd(-8, 8)]); }
  const lens = g => { g.beginPath(); g.moveTo(pts[0][0], S / 2); for (const p of pts) g.lineTo(p[0], p[1]); for (let i = pts.length - 1; i >= 0; i--) g.lineTo(pts[i][0], pts[i][2]); g.closePath(); };
  const v = mkc(), gv = v.getContext('2d'); lens(gv); const rg = gv.createRadialGradient(S / 2, S / 2, 4, S / 2, S / 2, S * .45); rg.addColorStop(0, '#2a0d3a'); rg.addColorStop(.55, '#0c0418'); rg.addColorStop(1, '#000'); gv.fillStyle = rg; gv.fill();
  gv.globalCompositeOperation = 'lighter'; for (let i = 0; i < 70; i++) { gv.fillStyle = `rgba(255,${200 + Math.random() * 55 | 0},150,${Math.random() * .8})`; const px = rnd(S * .2, S * .8), py = S / 2 + rnd(-S * .08, S * .08); gv.fillRect(px, py, 2, 2); } // stars inside the void
  const gcv = mkc(), g = gcv.getContext('2d'); g.lineCap = 'round'; g.lineJoin = 'round';
  const stroke = (w, c, blur) => { g.shadowColor = '#ffb030'; g.shadowBlur = blur; g.strokeStyle = c; g.lineWidth = w; lens(g); g.stroke(); };
  stroke(18, 'rgba(255,150,40,.55)', 40); stroke(7, 'rgba(255,220,120,1)', 20); stroke(2.5, '#fff', 6);
  const branch = (x, y, a, len, w, d) => { if (d > 3 || len < 8) return; g.beginPath(); g.moveTo(x, y); let px = x, py = y; const n = 5; for (let i = 0; i < n; i++) { px += Math.cos(a) * len / n + rnd(-6, 6); py += Math.sin(a) * len / n + rnd(-6, 6); g.lineTo(px, py); }
    g.strokeStyle = 'rgba(255,214,120,.95)'; g.lineWidth = w; g.shadowBlur = 14; g.stroke(); if (Math.random() < .8) branch(px, py, a + rnd(-.7, .7), len * .6, w * .65, d + 1); if (Math.random() < .5) branch(px, py, a + rnd(-1, 1), len * .5, w * .55, d + 1); };
  for (const p of pts) { if (Math.random() < .45) branch(p[0], p[1], -PI / 2 + rnd(-.9, .9), rnd(40, 110), 4, 0); if (Math.random() < .45) branch(p[0], p[2], PI / 2 + rnd(-.9, .9), rnd(40, 110), 4, 0); }
  branch(pts[0][0], S / 2, PI + rnd(-.3, .3), 60, 4, 1); branch(pts[N][0], S / 2, rnd(-.3, .3), 60, 4, 1);
  RFT = [new THREE.CanvasTexture(v), new THREE.CanvasTexture(gcv)]; RFT.forEach(t => { t.colorSpace = THREE.SRGBColorSpace; }); return RFT; }
function riftMesh() { const [tv, tg] = riftTex(), grp = new THREE.Group();
  const vo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tv, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), new THREE.MeshBasicMaterial({ map: tg, transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  vo.renderOrder = 8; gl.renderOrder = 24; grp.add(vo, gl); grp.rotation.x = -50 * PI / 180; return grp; } // faces the 50° camera
function skyBolt(ax, ay, az, bx, by, bz) { // a gold lightning bolt from the rift to the ground (world coords)
  const pts = [], n = 10; for (let i = 0; i <= n; i++) { const u = i / n, j = i && i < n ? 1 : 0; pts.push(new THREE.Vector3(ax + (bx - ax) * u + j * rnd(-1, 1), ay + (by - ay) * u, az + (bz - az) * u + j * rnd(-.6, .6))); }
  const cv = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', .1), mk = (r, c, a) => { const m = new THREE.Mesh(new THREE.TubeGeometry(cv, 48, r, 5, false), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: a, depthWrite: false, depthTest: false, toneMapped: false, blending: THREE.AdditiveBlending })); m.renderOrder = 23; C.scene.add(m); return m; };
  const L = [mk(.06, 0xffffff, 1), mk(.22, 0xffc94d, .5)]; let t = 0; C.tStar && C.tStar(bx / 2, bz / 2, 0xffe066, .6, { h: .3, life: .2, k: 1 });
  C.list.push(dt => { t += dt; for (const m of L) m.material.opacity *= Math.random() > .3 ? .97 : .5; if (t > .18) { for (const m of L) { C.scene.remove(m); m.geometry.dispose(); m.material.dispose(); } return false; } return true; });
}
// ---------------------------------------------------------------- ❄️✨🌑 kit (v67 redesign) ----
const CAMX = -50 * PI / 180; // billboards face the 50° camera
const SN2 = () => (typeof Snd !== 'undefined' ? Snd : null), sfx = (n, o) => { const S2 = SN2(); S2 && S2.sfx(n, o); };
function timeline() { const EV = []; let tt = 0; const at = (ms, fn) => EV.push([tt + ms / 1000, fn]); C.list.push(dt => { tt += dt; for (let i = EV.length - 1; i >= 0; i--) if (tt >= EV[i][0]) { const f = EV[i][1]; EV.splice(i, 1); f(); } return EV.length > 0; }); return at; }
const OWNGEO = g => !Object.values(GEO).includes(g);
function anim(objs, dur, fn) { let t = 0; C.list.push(dt => { t += dt; const u = Math.min(1, t / dur); fn && fn(t, u, dt); if (u >= 1) { for (const m of objs) { C.scene.remove(m); m.traverse(q => { if (q.geometry && OWNGEO(q.geometry)) q.geometry.dispose(); if (q.material) q.material.dispose(); }); } return false; } return true; }); }
const env = (u, a, b) => u < a ? u / a : u > 1 - b ? Math.max(0, (1 - u) / b) : 1;
function dimSky(x, y, c, a, tin, hold, tout) { const [wx, gy, wz] = WP(x, y), m = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, depthTest: false }));
  m.rotation.x = -PI / 2; m.position.set(wx, gy + .3, wz); m.renderOrder = 1; C.scene.add(m); const D = tin + hold + tout; anim([m], D, (t, u) => { m.material.opacity = a * (t < tin ? t / tin : t < tin + hold ? 1 : Math.max(0, 1 - (t - tin - hold) / tout)); }); return m; }
const SPFS = `varying vec3 vN; varying vec3 vV; uniform vec3 uCol; uniform float uA; void main(){ float f = clamp(1. - abs(dot(normalize(vN), normalize(vV))), 0., 1.); gl_FragColor = vec4(uCol * (.18 + 1.9 * pow(f, 1.3)), (.08 + pow(f, 1.4)) * uA); }`;
function spiritMat(c, a = 1) { return new THREE.ShaderMaterial({ uniforms: { uCol: { value: col(c) }, uA: { value: a } }, vertexShader: DOVS, fragmentShader: SPFS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); }
const glowAdd = (c, a = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: a, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
let GLT = null; function glowTex() { if (GLT) return GLT; const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); GLT = new THREE.CanvasTexture(cv); return GLT; }
function billboard(tex, w, h, add, c = 0xffffff) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, color: c, transparent: true, opacity: 0, depthWrite: false, depthTest: false, toneMapped: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); m.rotation.x = CAMX; m.renderOrder = add ? 21 : 20; C.scene.add(m); return m; }
function tubeLine(a, b, r, c, arc = .6) { const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(.5); mid.y += arc; const cv = new THREE.QuadraticBezierCurve3(a, mid, b); const m = new THREE.Mesh(new THREE.TubeGeometry(cv, 20, r, 5, false), glowAdd(c)); m.renderOrder = 22; C.scene.add(m); return m; }
function crystalsAt(pts, c, rim, hold, big = 1) { const pc = []; pts.slice(0, 40).forEach(([x, y]) => { for (let k = 0; k < 3; k++) pc.push({ x: x + rnd(-.25, .25), y: y + rnd(-.25, .25), delay: rnd(0, .08), h: (1 + Math.random() * .6) * big, s: (.8 + Math.random() * .4) * big }); }); spikes(pc, 'crystal', c, rim, { glow: 1.3, hold, tilt: .9 }); }
// ice mirror shader: a tall hex pane with a frosted gradient, bright rim and a sweeping shine
const MIFS = `varying vec2 vUv; uniform float uA, uT; void main(){ vec2 p = vUv - .5; float hx = max(abs(p.x) * 1.75 + abs(p.y) * .5, abs(p.y)); if (hx > .5) discard; float edge = smoothstep(.42, .5, hx); float sh = smoothstep(.07, 0., abs(p.x + p.y * .6 - (fract(uT * .9) * 1.8 - .9)));
  vec3 c = mix(vec3(.45, .75, 1.), vec3(.85, .97, 1.), vUv.y) * .6 + vec3(1.) * (edge * .9 + sh * .9); gl_FragColor = vec4(c, (.42 + edge * .55 + sh * .4) * uA); }`;
function mirrorPane(w, h) { const u = { uA: { value: 0 }, uT: { value: Math.random() } }; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: MIFS, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false })); m.renderOrder = 12; return m; }
let PTG = null; function petalGeo() { if (PTG) return PTG; const g = new THREE.SphereGeometry(1, 14, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const v = (y + 1) / 2; x *= .42 * Math.pow(Math.sin(Math.min(1, v * 1.05) * PI), .8) * (1 - v * .35); z *= .1; z += .25 * v * v; p.setXYZ(i, x, v * 2.2, z); } g.computeVertexNormals(); PTG = g; return g; }
// procedural sky textures
// ✨ star kit: a four-point sparkle texture, a twinkling starfield (one Points draw), shooting stars
let STT = null; function starTex() { if (STT) return STT; const S = 128, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'), c = S / 2;
  const gl = g.createRadialGradient(c, c, 0, c, c, c * .5); gl.addColorStop(0, 'rgba(255,255,255,1)'); gl.addColorStop(.3, 'rgba(255,250,220,.6)'); gl.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = gl; g.fillRect(0, 0, S, S);
  g.fillStyle = '#fff'; for (const [w, l] of [[5, c * .95], [3, c * .6]]) for (let k = 0; k < (l > c * .7 ? 2 : 2); k++) { g.save(); g.translate(c, c); g.rotate(k * PI / 2 + (l > c * .7 ? 0 : PI / 4)); g.beginPath(); g.moveTo(-w, 0); g.lineTo(0, -l); g.lineTo(w, 0); g.lineTo(0, l); g.fill(); g.restore(); }
  STT = new THREE.CanvasTexture(cv); return STT; }
const SFVS = `attribute float aPh; attribute float aSz; attribute vec3 aCol; uniform float uT, uPx; varying float vA; varying vec3 vC; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mv; float tw = .55 + .45 * sin(uT * (2. + fract(aPh * 7.) * 4.) + aPh * 6.283); vA = tw; vC = aCol; gl_PointSize = aSz * uPx * (.6 + .6 * tw); }`;
const SFFS = `uniform sampler2D uTex; uniform float uA; varying float vA; varying vec3 vC; void main(){ vec4 t = texture2D(uTex, gl_PointCoord); gl_FragColor = vec4(vC * t.rgb * 1.6, t.a * vA * uA); }`;
function starfield(x, y, n, R, h0, h1, T, o = {}) { // n twinkling stars in a ring/disc round (x,y), between heights h0..h1 (world), for T s; spin = slow orbit
  const [wx, gy, wz] = WP(x, y), pos = new Float32Array(n * 3), ph = new Float32Array(n), sz = new Float32Array(n), cl = new Float32Array(n * 3), C3 = (o.cols || [0xffffff, 0xfff3bf, 0xffd6e8, 0xdfe9ff]).map(c => new THREE.Color(c));
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, d = R * (o.ring ? .75 + Math.random() * .3 : Math.sqrt(Math.random())); pos.set([Math.cos(a) * d, h0 + Math.random() * (h1 - h0), Math.sin(a) * d * (o.flat ?? 1)], i * 3); ph[i] = Math.random(); sz[i] = (o.size || 18) * (.5 + Math.random() * (Math.random() < .12 ? 1.6 : .7)); const c = C3[i % C3.length]; cl.set([c.r, c.g, c.b], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aPh', new THREE.BufferAttribute(ph, 1)); g.setAttribute('aSz', new THREE.BufferAttribute(sz, 1)); g.setAttribute('aCol', new THREE.BufferAttribute(cl, 3));
  const u = { uT: { value: 0 }, uA: { value: 0 }, uPx: { value: Math.min(2, window.devicePixelRatio || 1) }, uTex: { value: starTex() } };
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: SFVS, fragmentShader: SFFS, transparent: true, depthWrite: false, depthTest: !o.top, blending: THREE.AdditiveBlending })); pts.position.set(wx, gy, wz); pts.renderOrder = 22; pts.frustumCulled = false; C.scene.add(pts);
  let t = 0; C.list.push(dt => { t += dt; u.uT.value = t; u.uA.value = Math.min(1, t / .5) * Math.min(1, Math.max(0, (T - t) / .8)); pts.rotation.y += dt * (o.spin || 0);
    if (t >= T) { C.scene.remove(pts); g.dispose(); pts.material.dispose(); return false; } return true; }); return pts; }
function shootingStar(x, y, H, dx, dy, dur = .6, c = 0xfff3bf) { // a star streaks across the sky from (x,y,H) by (dx,dy) game units, dropping sparkles
  const [ax, ag, az] = WP(x, y, H), [bx, bg, bz] = WP(x + dx, y + dy, H - 2.5), hd = billboard(starTex(), 1.6, 1.6, true, c); hd.material.opacity = 1;
  anim([hd], dur, (t, u) => { const e = u; hd.position.set(ax + (bx - ax) * e, ag + (bg - ag) * e, az + (bz - az) * e); hd.rotation.z += .3; const lx = hd.position.x / 2, lz = hd.position.z / 2;
    motes(lx, lz, 3, [0xffffff, c], { h: hd.position.y - C.ground(lx, lz), r: .05, up: -.1, spd: .1, life: .45, size: .28 }); if (u >= 1) C.tStar(x + dx, y + dy, c, .7, { h: H - 2.5, life: .2 }); }); }
// ⚔️ sword kit: a light sword (white blade, gold guard; tip on +Y, length 1, centred) and a golden gate texture
let SWG = null; function swordGeo() { if (SWG) return SWG; const parts = [], W = new THREE.Color(1.35, 1.32, 1.2), Gd = new THREE.Color(1.25, .9, .3), Gk = new THREE.Color(.8, .55, .18);
  const add = (g, c, y, sx = 1, sz = 1) => { g = g.toNonIndexed(); g.scale(sx, 1, sz); g.translate(0, y, 0); const n = g.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv'); parts.push(g); };
  add(new THREE.CylinderGeometry(.075, .085, .62, 4, 1), W, .1, 1, .32); add(new THREE.ConeGeometry(.075, .3, 4, 1), W, .56, 1, .32); // blade (diamond section) and tip
  add(new THREE.BoxGeometry(.36, .05, .07), Gd, -.22); add(new THREE.OctahedronGeometry(.05, 0), Gd, -.22, 1.2, 1); add(new THREE.CylinderGeometry(.028, .03, .2, 6), Gk, -.35); add(new THREE.OctahedronGeometry(.045, 0), Gd, -.47);
  let pos = [], col = []; for (const g of parts) { pos.push(...g.attributes.position.array); col.push(...g.attributes.color.array); }
  SWG = new THREE.BufferGeometry(); SWG.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); SWG.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); SWG.computeVertexNormals(); return SWG; }
let GTT = null; function gateTex() { if (GTT) return GTT; const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'), c = S / 2; g.translate(c, c);
  for (let i = 0; i < 24; i++) { g.save(); g.rotate(i / 24 * PI * 2); const r = g.createLinearGradient(0, c * .45, 0, c * .98); r.addColorStop(0, 'rgba(255,225,140,.7)'); r.addColorStop(1, 'rgba(255,200,90,0)'); g.fillStyle = r; g.beginPath(); g.moveTo(-3, c * .45); g.lineTo(0, c * (i % 2 ? .8 : .98)); g.lineTo(3, c * .45); g.fill(); g.restore(); }
  const core = g.createRadialGradient(0, 0, 0, 0, 0, c * .5); core.addColorStop(0, 'rgba(255,255,250,1)'); core.addColorStop(.35, 'rgba(255,240,190,.85)'); core.addColorStop(.75, 'rgba(255,205,100,.35)'); core.addColorStop(1, 'rgba(255,190,80,0)'); g.fillStyle = core; g.beginPath(); g.arc(0, 0, c * .5, 0, PI * 2); g.fill();
  for (const [r, w, a] of [[.36, 5, .95], [.44, 2.5, .8], [.52, 1.5, .55]]) { g.strokeStyle = `rgba(255,214,110,${a})`; g.lineWidth = w; g.beginPath(); g.arc(0, 0, c * r, 0, PI * 2); g.stroke(); }
  g.fillStyle = 'rgba(255,250,220,.95)'; for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2, x = Math.cos(a) * c * .44, y = Math.sin(a) * c * .44; g.beginPath(); g.moveTo(x, y - 7); g.lineTo(x + 2, y - 2); g.lineTo(x + 7, y); g.lineTo(x + 2, y + 2); g.lineTo(x, y + 7); g.lineTo(x - 2, y + 2); g.lineTo(x - 7, y); g.lineTo(x - 2, y - 2); g.fill(); }
  GTT = new THREE.CanvasTexture(cv); GTT.colorSpace = THREE.SRGBColorSpace; return GTT; }
let SUT = null; function sunTex() { if (SUT) return SUT; const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'), c = S / 2; // a toon sun: soft rays round a bright disc
  g.translate(c, c); for (let i = 0; i < 16; i++) { g.rotate(PI / 8); const r = g.createLinearGradient(0, 0, 0, -c); r.addColorStop(0, 'rgba(255,230,140,.9)'); r.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = r; g.beginPath(); g.moveTo(-10, 0); g.lineTo(0, -c * (i % 2 ? .78 : .98)); g.lineTo(10, 0); g.fill(); }
  const d = g.createRadialGradient(0, 0, 0, 0, 0, c * .48); d.addColorStop(0, '#fffdf0'); d.addColorStop(.55, '#ffe58a'); d.addColorStop(.9, '#ffb84d'); d.addColorStop(1, 'rgba(255,160,60,0)'); g.fillStyle = d; g.beginPath(); g.arc(0, 0, c * .48, 0, PI * 2); g.fill();
  SUT = new THREE.CanvasTexture(cv); SUT.colorSpace = THREE.SRGBColorSpace; return SUT; }
let MOT = null; function moonTex() { if (MOT) return MOT; const S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d');
  const rg = g.createRadialGradient(S * .42, S * .4, S * .05, S / 2, S / 2, S * .46); rg.addColorStop(0, '#fffdf0'); rg.addColorStop(.7, '#fff1c2'); rg.addColorStop(1, '#f6d98a'); g.fillStyle = rg; g.beginPath(); g.arc(S / 2, S / 2, S * .46, 0, 7); g.fill();
  g.save(); g.beginPath(); g.arc(S / 2, S / 2, S * .46, 0, 7); g.clip(); for (let i = 0; i < 22; i++) { g.fillStyle = `rgba(214,184,120,${.12 + Math.random() * .18})`; g.beginPath(); g.arc(rnd(S * .1, S * .9), rnd(S * .1, S * .9), rnd(8, 40), 0, 7); g.fill(); }
  g.fillStyle = 'rgba(200,160,95,.45)'; const E = (x, y, rx, ry, a) => { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fill(); }; // the moon rabbit
  E(S * .52, S * .6, 70, 52, 0); E(S * .63, S * .5, 34, 30, 0); E(S * .6, S * .35, 12, 46, -.25); E(S * .68, S * .36, 12, 44, .3); E(S * .4, S * .66, 26, 20, 0); g.restore(); MOT = new THREE.CanvasTexture(cv); MOT.colorSpace = THREE.SRGBColorSpace; return MOT; }
let ECT = null; function eclipseTex() { if (ECT) return ECT; const S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d');
  g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 120; i++) { const a = Math.random() * 6.283, l = rnd(S * .3, S * .5); g.strokeStyle = `rgba(255,${30 + Math.random() * 60 | 0},50,${Math.random() * .25})`; g.lineWidth = rnd(2, 7); g.beginPath(); g.moveTo(S / 2 + Math.cos(a) * S * .27, S / 2 + Math.sin(a) * S * .27); g.lineTo(S / 2 + Math.cos(a) * l, S / 2 + Math.sin(a) * l); g.stroke(); }
  const rg = g.createRadialGradient(S / 2, S / 2, S * .26, S / 2, S / 2, S * .45); rg.addColorStop(0, 'rgba(255,60,70,1)'); rg.addColorStop(.15, 'rgba(255,40,60,.7)'); rg.addColorStop(1, 'rgba(120,0,20,0)'); g.fillStyle = rg; g.fillRect(0, 0, S, S);
  g.globalCompositeOperation = 'source-over'; g.fillStyle = '#050005'; g.beginPath(); g.arc(S / 2, S / 2, S * .27, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,200,200,.9)'; g.lineWidth = 3; g.beginPath(); g.arc(S / 2, S / 2, S * .272, 0, 7); g.stroke();
  ECT = new THREE.CanvasTexture(cv); ECT.colorSpace = THREE.SRGBColorSpace; return ECT; }
const NOISE2 = `float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1., 1.)), f.x), f.y); }`;
const UVVS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
// ⚔️ gate = ripples of light in the air: no rim, just two or three thin white rings spreading out and melting into the air; a sword pushing out rings it hard
const RIPGFS = `varying vec2 vUv; uniform float uOpen, uT, uA, uPush, uSeed, uFlash;
void main(){ vec2 p = (vUv - .5) * 2.; float r = length(p), R = max(uOpen, .001); if (r > 1.) discard;
  float rings = pow(.5 + .5 * sin(r * 20. - uT * 4.5 + uSeed), 6.) * 1.7 + pow(.5 + .5 * sin(r * 11. - uT * 2.6), 8.) * 1.;   // thin bright rings drifting outward
  float body = smoothstep(R, R * .35, r) * smoothstep(.04, .2, r);                                                   // no rim: fades out into the air, clear in the middle
  float front = exp(-pow((r - R * .92) * 14., 2.)) * (1. - smoothstep(.8, 1., uOpen)) * 1.6;
  float glow = exp(-r * r * 4.) * smoothstep(0., .35, R) * .55 + exp(-pow((r - R * .55) * 5., 2.)) * smoothstep(0., .5, R) * .25; // a soft aura of light filling the gate                        // the wave racing out while it opens
  float push = uPush * (pow(.5 + .5 * sin(r * 28. - uT * 16.), 5.) * exp(-r * 2.4) * 2.2 + exp(-r * r * 26.) * 1.6);  // a sword pushing through rings it hard
  float I = (rings * body + front + push + glow) * uA * (1. + uFlash) * (1. + .12 * sin(uT * 3. + uSeed));
  vec3 c = mix(vec3(1., .93, .74), vec3(1., 1., .97), clamp(I, 0., 1.));                                              // white light, only a breath of pale gold
  gl_FragColor = vec4(c * I, I); }`;
function rippleGate(d) { const u = { uOpen: { value: 0 }, uT: { value: Math.random() * 9 }, uA: { value: 1 }, uPush: { value: 0 }, uSeed: { value: Math.random() * 20 }, uFlash: { value: 0 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(d, d), new THREE.ShaderMaterial({ uniforms: u, vertexShader: UVVS, fragmentShader: RIPGFS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  m.rotation.set(CAMX, 0, 0); m.renderOrder = 18; C.scene.add(m); m.u = u; return m; }
// 🌑 katana kit: a darkness-cloaked katana (curved blade, small tsuba, wrapped grip); a "void strip" = the air torn open along a cut
let KTG = null; function katanaGeo() { if (KTG) return KTG; const parts = [], Bl = new THREE.Color(.1, .1, .11), Ed = new THREE.Color(1.1, 1.1, 1.1), Ts = new THREE.Color(.35, .35, .35), Gr = new THREE.Color(.05, .05, .05);
  const add = (g, c, x, y, rz = 0, sx = 1, sz = 1) => { g = g.toNonIndexed(); g.scale(sx, 1, sz); g.rotateZ(rz); g.translate(x, y, 0); const n = g.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv'); g.deleteAttribute('normal'); parts.push(g); };
  const N = 7; for (let i = 0; i < N; i++) { const t0 = i / N, t1 = (i + 1) / N, y0 = -.1 + t0 * 1.05, y1 = -.1 + t1 * 1.05, c0 = .06 * t0 * t0, c1 = .06 * t1 * t1, len = Math.hypot(y1 - y0, c1 - c0), w = .055 * (1 - t0 * .25);
    add(new THREE.BoxGeometry(w, len * 1.02, .016), Bl, (c0 + c1) / 2, (y0 + y1) / 2, -Math.atan2(c1 - c0, y1 - y0)); add(new THREE.BoxGeometry(.012, len * 1.02, .018), Ed, (c0 + c1) / 2 - w * .5, (y0 + y1) / 2, -Math.atan2(c1 - c0, y1 - y0)); }
  add(new THREE.ConeGeometry(.03, .09, 4), Ed, .06, .99, -.25, 1, .4); add(new THREE.CylinderGeometry(.075, .075, .02, 10), Ts, 0, -.12); add(new THREE.CylinderGeometry(.026, .028, .3, 6), Gr, 0, -.28); add(new THREE.OctahedronGeometry(.03, 0), Ts, 0, -.44);
  let pos = []; let col = []; for (const g of parts) { pos.push(...g.attributes.position.array); col.push(...g.attributes.color.array); }
  KTG = new THREE.BufferGeometry(); KTG.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); KTG.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return KTG; }
function katana(L) { // a floating katana beside the caster: aim(yaw) lays it flat pointing that way, swing(a,b,dur) sweeps it, glow/fade/dispose
  const root = new THREE.Group(), piv = new THREE.Group(), m = new THREE.Mesh(katanaGeo(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, toneMapped: false })), h = new THREE.Mesh(katanaGeo(), new THREE.MeshBasicMaterial({ color: 0x5a5a5a, transparent: true, opacity: .4, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  h.scale.set(2.6, 1.04, 2.6); piv.add(m, h); piv.rotation.z = -PI / 2; piv.scale.setScalar(L); root.add(piv); C.scene.add(root); let sw = null;
  const K = { root, aim(a) { root.rotation.y = -a; }, glow(g) { h.material.opacity = Math.max(0, .45 + .4 * g); }, fade(f) { m.material.opacity = f; h.material.opacity = Math.min(h.material.opacity, .7 * f); },
    swing(a, b, dur) { let t = 0; sw = dt => { t += dt; const u = Math.min(1, t / dur), e = 1 - Math.pow(1 - u, 3); root.rotation.y = -(a + (b - a) * e); return u < 1; }; },
    dispose() { C.scene.remove(root); m.material.dispose(); h.material.dispose(); } };
  C.list.push(dt => { if (!root.parent) return false; if (sw && !sw(dt)) sw = null; if (Math.random() < .5) { const p = new THREE.Vector3(L * (.2 + Math.random() * .7), 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), root.rotation.y).add(root.position); smoke(p.x / 2, p.z / 2, 1, { c: 0x0b0b0b, size: .5, up: .3, spd: .1, life: .5, h: p.y - C.ground(p.x / 2, p.z / 2) }); } return true; });
  return K; }
// ---- 🌑 v85 ink fin: the upper half of a crescent standing up out of the ground, one sharp tip at the top; white razor edge in front, torn ink behind ----
let FINF = null; function finGeoFull() { if (FINF) return FINF; const N = 64, a = 1.72, th = .42, pos = [], uv = [], idx = []; // v89: a FULL crescent (both tips sharp), standing on its lower tip
  for (let i = 0; i <= N; i++) { const s = i / N * 2 - 1, t = Math.abs(s), ca = Math.cos(a * s), sa = Math.sin(a * s) + Math.sin(a), w = th * Math.pow(1 - t, 1.15) + .004; pos.push(ca, sa, 0, ca * (1 - w) + w * 0, sa - Math.sin(a * s) * w, 0); uv.push(t, 1, t, 0); if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  FINF = new THREE.BufferGeometry(); FINF.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); FINF.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); FINF.setIndex(idx); return FINF; }
let FING = null; function finGeo() { if (FING) return FING; const N = 40, a = 1.72, th = .46, pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) { const t = i / N, ca = Math.cos(a * t), sa = Math.sin(a * t), w = th * Math.pow(1 - t, 1.15) + .004; pos.push(ca, sa, 0, ca * (1 - w), sa * (1 - w), 0); uv.push(t, 1, t, 0); if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  FING = new THREE.BufferGeometry(); FING.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); FING.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); FING.setIndex(idx); return FING; }
const FINFS = `varying vec2 vUv; uniform float uT, uA, uW; ${NOISE2}
void main(){ float t = vUv.x, s = vUv.y; float n = n2(vec2(t * 16. - uT * 5., s * 3.)) * .6 + n2(vec2(t * 41. - uT * 9., s * 7.)) * .4;
  if (s < .42 * n * (1. - t * .5) + .02 || (t > .985 && s < .5)) discard;
  float str = n2(vec2(t * 60., s * 5. - uT * 6.)); vec3 col = vec3(.015) + vec3(.07) * str * (1. - s);
  float ed = smoothstep(.9 - .04 * n, .975, s); col = mix(col, vec3(1.15), ed * uW); col += vec3(.25) * smoothstep(.7, .9, s) * (1. - ed) * uW * .5;
  gl_FragColor = vec4(col, uA * (ed > .5 ? 1. : .97)); }`;
function inkFin(R, white, full) { // returns a group (origin = base on the ground); flip(dir) faces it along screen-x
  const u = { uT: { value: 0 }, uA: { value: 1 }, uW: { value: 1 } }, mat = white ? new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .45, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }) : new THREE.ShaderMaterial({ uniforms: u, vertexShader: UVVS, fragmentShader: FINFS, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const m = new THREE.Mesh(full ? finGeoFull() : finGeo(), mat), g = new THREE.Group(); m.scale.set(R, R, 1); m.position.x = -R * .86; g.add(m); g.rotation.x = CAMX; m.renderOrder = white ? 20 : 21; C.scene.add(g);
  return { g, m, u, mat, dispose() { C.scene.remove(g); mat.dispose(); } }; }
function scarLine(x1, y1, x2, y2, w, T) { // a thin black scar on the ground along the cut, fading out
  const [ax, ag, az] = WP(x1, y1, .06), [bx, bg, bz] = WP(x2, y2, .06), len = Math.hypot(bx - ax, bz - az), m = new THREE.Mesh(new THREE.PlaneGeometry(1, w), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .9, depthWrite: false, toneMapped: false }));
  m.rotation.order = 'YXZ'; m.rotation.set(-PI / 2, -Math.atan2(bz - az, bx - ax), 0); m.renderOrder = 8; C.scene.add(m);
  return { grow(u) { const L = Math.max(.01, len * u); m.scale.x = L; m.position.set(ax + (bx - ax) / len * L / 2, (ag + bg) / 2, az + (bz - az) / len * L / 2); }, fade(f) { m.material.opacity = .9 * f; }, dispose() { C.scene.remove(m); m.geometry.dispose(); m.material.dispose(); } }; }
const PILFS = `varying vec2 vUv; uniform float uT, uA; ${NOISE2}
void main(){ float y = vUv.y, x = vUv.x - .5; float w = .05 + .43 * pow(y, .55); float n = n2(vec2(vUv.x * 5. + 3., y * 3.2 - uT * 1.6)) * .6 + n2(vec2(vUv.x * 13., y * 8. - uT * 3.)) * .4;
  float d = abs(x) / w; if (d > .72 + .38 * n) discard; float a = smoothstep(.72 + .38 * n, .55 + .3 * n, d) * smoothstep(0., .05, y) * (1. - smoothstep(.82, 1., y));
  float st = n2(vec2(x * 30., y * 6. - uT * 4.)); vec3 col = vec3(.015) + vec3(.1) * smoothstep(.6, 1., st) * d;
  gl_FragColor = vec4(col, a * uA); }`;
function darkPillar(x, y, H, W) { // 🌑 the darkness Kuro's blade draws in: a black flame column from Kuro to the sky, thin at the bottom, wide at the top
  const [wx, gy, wz] = WP(x, y), u = { uT: { value: 0 }, uA: { value: 0 } }, g = new THREE.PlaneGeometry(W, H); g.translate(0, H / 2, 0);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: UVVS, fragmentShader: PILFS, transparent: true, depthWrite: false, toneMapped: false })); m.rotation.x = CAMX; m.position.set(wx, gy, wz); m.scale.y = .01; m.renderOrder = 7; C.scene.add(m);
  return { m, u, dispose() { C.scene.remove(m); g.dispose(); m.material.dispose(); } }; }
const WALLFS = `varying vec2 vUv; uniform float uT, uA, uHead, uTail; ${NOISE2}
void main(){ float x = vUv.x, y = vUv.y; if (x > uHead) discard;
  float n = n2(vec2(x * 5. + uT * .35, uT * .55)), n2b = n2(vec2(x * 13. - uT * .6, y * 3. + uT * .9));
  float e = .72 + .22 * n + .06 * n2b; float a = smoothstep(e, e - .22, y) * smoothstep(0., .06, y);
  float tl = uTail + (n2(vec2(x * 7., y * 4. + uT * .7)) - .5) * .12; a *= smoothstep(tl, tl + .12, x) * smoothstep(uHead, uHead - .025, x);
  float sw = n2(vec2(x * 16. - uT * .5, y * 5. + uT * 1.1)) * .6 + n2(vec2(x * 40. + uT, y * 12. - uT * 1.6)) * .4;
  vec3 col = mix(vec3(.42), vec3(.86), sw); a *= .3 + .45 * sw;
  gl_FragColor = vec4(col, a * uA); }`;
function smokeWall(x1, y1, x2, y2, H) { // 🌑 the slash's afterimage left behind as a gray smoke wall standing along the path; head/tail (0..1) are moved by the caller
  const N = 48, up = new THREE.Vector3(0, Math.cos(CAMX), Math.sin(CAMX)), pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) { const t = i / N, [wx, gy, wz] = WP(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t); pos.push(wx, gy, wz, wx + up.x * H, gy + up.y * H, wz + up.z * H); uv.push(t, 0, t, 1); if (i < N) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const u = { uT: { value: 0 }, uA: { value: 1 }, uHead: { value: 0 }, uTail: { value: -.2 } }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: UVVS, fragmentShader: WALLFS, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  m.renderOrder = 19; C.scene.add(m); return { m, u, dispose() { C.scene.remove(m); g.dispose(); m.material.dispose(); } }; }
function blackBolts(x1, y1, x2, y2, H, K) { // ⚡🌑 black lightning crackling along a slash path (thin white outline so it reads on grass); update(head 0..1, k 0..1, dt) re-draws the bolts every .06 s
  const [ax, ag, az] = WP(x1, y1), [bx, bg, bz] = WP(x2, y2), D = new THREE.Vector3(bx - ax, bg - ag, bz - az), PL = D.length(); D.normalize();
  const UP = new THREE.Vector3(0, Math.cos(CAMX), Math.sin(CAMX)), MQ = K * 40, mk = (c, op, ro) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MQ * 18), 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.frustumCulled = false; m.renderOrder = ro; C.scene.add(m); return m; };
  const OUT = mk(0xffffff, .85, 20), INN = mk(0x000000, 1, 21), W0 = Math.min(.085, Math.max(.035, H * .011)), HS = Math.min(H, 7); let acc = 1, segs = [];
  const P = (a, b) => [ax + D.x * a + UP.x * b, ag + D.y * a + UP.y * b, az + D.z * a + UP.z * b];
  const draw = (m, wm) => { const arr = m.geometry.attributes.position.array; let q = 0; for (const [a0, b0, a1, b1, w] of segs) { if (q >= MQ) break; const da = a1 - a0, db = b1 - b0, l = Math.hypot(da, db) || 1, na = -db / l * w * wm, nb = da / l * w * wm;
      const v = [P(a0 + na, b0 + nb), P(a0 - na, b0 - nb), P(a1 + na, b1 + nb), P(a1 - na, b1 - nb)]; arr.set([...v[0], ...v[1], ...v[2], ...v[1], ...v[3], ...v[2]], q * 18); q++; }
    arr.fill(0, q * 18); m.geometry.attributes.position.needsUpdate = true; };
  const bolt = (a, b, n, dir, w) => { for (let i = 0; i < n; i++) { const a1 = a + rnd(-.5, .5) * HS * .2 + dir * HS * .07, b1 = b + rnd(.25, 1) * HS * .16, wi = w * (1 - i / n * .6); segs.push([a, b, a1, b1, wi]); if (Math.random() < .22 && segs.length < MQ - 6) bolt(a1, b1, 3, Math.random() < .5 ? 1 : -1, wi * .6); a = a1; b = Math.min(b1, H); } };
  return { update(head, k, dt) { acc += dt; if (acc < .06) return; acc = 0; segs = []; const n = Math.max(0, Math.round(K * k * Math.max(.15, head)));
      for (let i = 0; i < n; i++) { const a = Math.pow(Math.random(), PL > 30 ? 1.6 : 1) * head * PL, len = Math.round((4 + Math.random() * 5) * Math.max(1, H / HS * .6)); if (Math.random() < .35) { let aa = a; for (let j = 0; j < 4; j++) { const a2 = aa + rnd(.08, .22) * HS * (Math.random() < .5 ? 1 : -1), b2 = rnd(0, .12) * HS; segs.push([aa, rnd(0, .08) * H, a2, b2, W0 * .8]); aa = a2; } } else bolt(a, rnd(0, .1) * H, len, 0, W0 * (.7 + Math.random() * .6)); }
      draw(OUT, 2.3); draw(INN, 1); OUT.material.opacity = .85 * Math.min(1, k * 1.5); INN.material.opacity = Math.min(1, k * 1.5); },
    dispose() { for (const m of [OUT, INN]) { C.scene.remove(m); m.geometry.dispose(); m.material.dispose(); } } }; }
function zapBolt(a, b, w = 1) { // ⚡🌑 a clean black bolt with a white rim (the いかずちのとう look): a few bends, flashes and is gone
  const pts = [a]; for (let k = 1; k < 5; k++) pts.push(a.clone().lerp(b, k / 5).add(new THREE.Vector3(rnd(-.5, .5), rnd(-.4, .4), rnd(-.5, .5)).multiplyScalar(Math.min(2.4, a.distanceTo(b) * .14)))); pts.push(b);
  for (let pass = 0; pass < 2; pass++) { const tb = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0), 30, (pass ? .07 : .17) * w, 4), new THREE.MeshBasicMaterial({ color: pass ? 0x000000 : 0xffffff, transparent: true, depthWrite: false, toneMapped: false })); tb.renderOrder = 22 + pass; C.scene.add(tb); let tt = 0;
    C.list.push(dt => { tt += dt; tb.material.opacity = tt < .06 ? 1 : Math.max(0, 1 - (tt - .06) / .14); if (tt > .2) { C.scene.remove(tb); tb.geometry.dispose(); tb.material.dispose(); return false; } return true; }); } }
const RIFTBFS = `varying vec2 vUv; uniform float uT, uOpen, uFl, uA; ${NOISE2}
void main(){ float x = vUv.x, y = abs(vUv.y - .5) * 2.; float n = n2(vec2(x * 34., uT * 1.5)) * .65 + n2(vec2(x * 90. + 7., uT * 4.)) * .35;
  float e = uOpen * (.35 + .65 * n) * smoothstep(0., .03, x) * smoothstep(1., .97, x); if (y > e + .12) discard;
  float rim = smoothstep(e + .12, e, y) * (1. - smoothstep(e - .06, e - .2, y)); float fl = .55 + .45 * step(.5, fract(uT * 11. + x * 6.));
  vec3 col = mix(vec3(0.), vec3(1.), rim * (.5 + .5 * fl) * (1. - uFl) + uFl * smoothstep(e + .12, 0., y));
  float a = y < e ? 1. : rim; gl_FragColor = vec4(col, a * uA); }`;
function riftBlack(x1, y1, x2, y2, w) { // 🌑 a black rift torn open along the ground (jagged, flickering white rim); open/flash/alpha driven by the caller
  const [ax, ag, az] = WP(x1, y1, .08), [bx, bg, bz] = WP(x2, y2, .08), len = Math.hypot(bx - ax, bz - az), u = { uT: { value: 0 }, uOpen: { value: 0 }, uFl: { value: 0 }, uA: { value: 1 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(len, w), new THREE.ShaderMaterial({ uniforms: u, vertexShader: UVVS, fragmentShader: RIFTBFS, transparent: true, depthWrite: false, toneMapped: false }));
  m.rotation.order = 'YXZ'; m.rotation.set(-PI / 2, -Math.atan2(bz - az, bx - ax), 0); m.position.set((ax + bx) / 2, (ag + bg) / 2, (az + bz) / 2); m.renderOrder = 9; C.scene.add(m);
  return { m, u, dispose() { C.scene.remove(m); m.geometry.dispose(); m.material.dispose(); } }; }
const DISKFS = `varying vec2 vUv; uniform float uT, uA, uB; ${NOISE2}
void main(){ vec2 p = vUv - .5; float r = length(p) * 2., an = atan(p.y, p.x); if (r < .5 || r > 1.) discard; float k = (r - .5) / .5;
  float a2 = an - uT * 1.8 - k * 2.5; vec2 cs = vec2(cos(a2), sin(a2)); float st = n2(cs * 4. + k * 7.) * .6 + n2(cs * 11. + k * 19. + 3.) * .4;
  float b = pow(1. - k, 1.3) * (.6 + .5 * st); vec3 gold = mix(vec3(.55, .02, .03), vec3(1.35, .22, .16), clamp(pow(1. - k, 2.) + st * .3, 0., 1.)); /* v93: blood red (was gold — looked like the light element) */
  gl_FragColor = vec4(gold * uB, min(1., b * .85 * uB) * uA * smoothstep(0., .08, k)); }`;
const ORBVS = 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); vP = position; gl_Position = projectionMatrix * viewMatrix * w; }';
const ORBFS = `varying vec3 vN; varying vec3 vV; varying vec3 vP; uniform float uT, uA, uB; ${NOISE2}
void main(){ float fr = 1. - abs(dot(vN, vV)); float sw = n2(vec2(atan(vP.z, vP.x) * 2. + uT * 2.5, vP.y * 3. - uT * 1.5));
  float vn = n2(vec2(atan(vP.z, vP.x) * 6. - uT * 3., vP.y * 7. + uT * 2.)); float vein = smoothstep(.86, .97, vn) * (.5 + .5 * sin(uT * 13. + vP.y * 9.));
  vec3 col = vec3(.008) + vec3(.03) * sw + vec3(1., .06, .04) * vein * 1.1 * uB; col = mix(col, vec3(1.35, .2, .14) * uB, smoothstep(.62, .95, fr + sw * .1)); gl_FragColor = vec4(col, uA); }`;
function blackOrb(R) { // 🌑 the compressed darkness: a black sphere with a white rim and a slowly turning swirl, plus a thin white ring
  const u = { uT: { value: 0 }, uA: { value: 1 }, uB: { value: 1 } }, g = new THREE.Group(), s = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.ShaderMaterial({ uniforms: u, vertexShader: ORBVS, fragmentShader: ORBFS, transparent: true, toneMapped: false }));
  const du = { uT: u.uT, uA: { value: 1 }, uB: u.uB }, ring = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), new THREE.ShaderMaterial({ uniforms: du, vertexShader: UVVS, fragmentShader: DISKFS, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); // v92: a black-hole accretion disk
  ring.rotation.set(CAMX - 1.1, 0, .18); g.add(s, ring); s.renderOrder = 23; ring.renderOrder = 22; g.scale.setScalar(.01); C.scene.add(g); u.uDisk = du.uA;
  return { g, s, ring, u, R, dispose() { C.scene.remove(g); s.geometry.dispose(); s.material.dispose(); ring.geometry.dispose(); ring.material.dispose(); } }; }
window.__killBar = (x, y, hx, hy) => { const L = window.__bars || []; let best = null, bd = 3; for (const b of L) { if (b.KB.dead) continue; const d = Math.hypot(b.x - x, b.y - y); if (d < bd) { bd = d; best = b; } } window.__bars = L.filter(b => b !== best && !b.KB.dead); if (!best) return;
  const KB = best.KB, [cx, , cz] = WP(best.x, best.y), [px, gy, pz] = WP(hx ?? x, hy ?? y), RW = KB.rw || 21, DUR = 1.1 + RW * .02, D = { x: px, z: pz, w: 0 }; KB.dead = 1; KB.dis = D; KB.fns.forEach(f => f()); let t = 0; // 相殺 (v98): a wave eats the barrier away from the touch point; whatever it reaches disappears, grey dust falls from the edge
  C.list.push(dt => { t += dt; D.w = t / DUR * RW * 2.3; for (const it of KB.items) if (!it.done && Math.hypot(it.p.x - px, it.p.z - pz) < D.w) { it.done = 1; it.fn(); }
    for (let k = 0; k < 3; k++) { const a = Math.random() * 6.283, fx = px + Math.cos(a) * D.w, fz = pz + Math.sin(a) * D.w, dc = Math.hypot(fx - cx, fz - cz); if (dc > RW) continue; const hh = Math.sqrt(Math.max(0, RW * RW - dc * dc)) * Math.random();
      shapes(fx / 2, fz / 2, 1, k === 0 ? [0xffffff, 0xe8e8e8] : [0xa0a0a0, 0x7a7a7a, 0xc8c8c8], 3, { r: .2, h: hh, hr: .3, spd: .3, out: 1, vy: -.4, grav: .25, life: 1.8, size: .13 }); if (Math.random() < .25) smoke(fx / 2, fz / 2, 1, { c: 0x9a9a9a, r: .3, size: 1.2, spd: .2, up: -.05, life: 1.2, h: hh }); }
    return t < DUR + .1; }); };
const YYFS = `varying vec2 vUv; uniform float uA, uSp; void main(){ vec2 p = (vUv - .5) * 2.; float r = length(p); if (r > 1.) discard; float c = cos(uSp), s = sin(uSp); p = vec2(c * p.x - s * p.y, s * p.x + c * p.y);
  float w = p.x > 0. ? 1. : 0.; if (length(p - vec2(0., .5)) < .5) w = 1.; if (length(p + vec2(0., .5)) < .5) w = 0.; if (length(p - vec2(0., .5)) < .14) w = 0.; if (length(p + vec2(0., .5)) < .14) w = 1.;
  float rim = smoothstep(.93, 1., r); vec3 col = mix(vec3(w * 1.15), vec3(1.2), rim * .6); gl_FragColor = vec4(col, uA * (1. - smoothstep(.97, 1., r))); }`;
function cancelPuff(x, y) { // 相殺 (v98): a moment of silence, then only a soft fizz where they met
  const S2 = SN2(); S2 && S2.hush && S2.hush(.9); sfx('rift_close', { v: .5, rate: 1.1 }); sfx('whoosh', { v: .3, rate: .6 }); // these are on the ult bus, so they stay audible in the hush
  smoke(x, y, 6, { c: 0x8a8a8a, r: 1, size: 1.4, spd: .4, up: .1, life: 1.6, h: 3 });
}
function frozenTower(x, y, dur) { // ❄️ the ice dragon's breath: a tower is locked in ice crystals until it thaws
  const grp = new THREE.Group(), [wx, gy, wz] = WP(x, y), mat = new THREE.MeshStandardMaterial({ color: 0xcdeeff, emissive: 0x3a7ab0, emissiveIntensity: .35, roughness: .15, metalness: 0, transparent: true, opacity: .8 });
  for (let i = 0; i < 9; i++) { const h = rnd(1.2, 3.2), m = new THREE.Mesh(new THREE.ConeGeometry(rnd(.25, .5), h, 5), mat), a = i / 9 * 6.283 + Math.random() * .4, r = rnd(.6, 1.1); m.position.set(Math.cos(a) * r, h / 2 - .2, Math.sin(a) * r); m.rotation.set(Math.sin(a) * .5, 0, -Math.cos(a) * .5); grp.add(m); }
  grp.position.set(wx, gy, wz); grp.scale.setScalar(.01); C.scene.add(grp); let t = 0;
  C.list.push(dt => { t += dt; grp.scale.setScalar(Math.max(.01, Math.min(1, t / .25))); if (t > dur) { const f = Math.max(0, 1 - (t - dur) / .3); mat.opacity = .8 * f; if (f <= 0) { iceBurst(x, y, 1); C.scene.remove(grp); grp.traverse(o => o.geometry && o.geometry.dispose()); mat.dispose(); return false; } } return true; });
}
function yinYangBurst(x, y, R, big) { // ☯ 陰陽: black and white swirl into a spinning yin-yang, then burst outward in black and white
  const at = timeline(), [wx, gy, wz] = WP(x, y, 2.2), u = { uA: { value: 0 }, uSp: { value: 0 } }, m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, vertexShader: UVVS, fragmentShader: YYFS, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  m.rotation.x = CAMX; m.position.set(wx, gy, wz); m.renderOrder = 26; C.scene.add(m); window.__hitStop && window.__hitStop(160); sfx('exp_beam', { v: .8, rate: .8, dur: .4 }); shk(300, .012);
  const S0 = big ? 4.5 : 3.2; let t = 0; C.list.push(dt => { t += dt; const g = Math.min(1, t / .3); m.scale.setScalar(Math.max(.01, S0 * (1 - Math.pow(1 - g, 3)) * (t > .45 ? 1 + (t - .45) * 6 : 1))); u.uSp.value += dt * (6 + t * 30); u.uA.value = t < .45 ? Math.min(1, t / .1) : Math.max(0, 1 - (t - .45) / .25);
    if (t > .75) { C.scene.remove(m); m.geometry.dispose(); m.material.dispose(); return false; } return true; });
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.28; at(i * 8, () => smoke(x + Math.cos(a) * R * .9, y + Math.sin(a) * R * .9, 1, { c: i % 2 ? 0xffffff : 0x050505, r: .3, size: 1.6, spd: -R * 1.4, up: .3, life: .35, h: 1.5 })); } // black and white are pulled in, swirling
  at(450, () => { sfx('exp_boom', { v: 1, rate: .75 }); sfx('rock_boom', { v: .8, rate: .6 }); bigHit(big ? 1.8 : 1.5); shk(big ? 800 : 600, big ? .03 : .024); kick(big ? 2 : 1.6); C.lines && C.lines(600, { col: '255,255,255', n: 80 });
    C.tStar(x, y, 0xffffff, big ? 5 : 3.6, { h: 2.2, life: .5 }); for (let k = 0; k < 4; k++) at(k * 70, () => shock(x, y, R * (.5 + k * .22), { c1: 0xffffff, c2: 0xeeeeee, c3: 0xbbbbbb, dur: .7 }));
    for (let i = 0; i < 36; i++) { const a = i / 36 * 6.28; shapes(x, y, 2, [i % 2 ? 0xffffff : 0x000000], 3, { r: .5, h: 1.5, hr: 2, spd: R * 1.6, out: 1, vy: 2, grav: .6, life: .9, size: .4 }); }
    smoke(x, y, big ? 30 : 20, { c: 0x050505, r: 1, size: 3, spd: R * .9, up: 1.5, life: 1.1 }); smoke(x, y, big ? 20 : 14, { c: 0xffffff, r: 1, size: 2.6, spd: R * 1.1, up: 1.2, life: .9 });
    for (let i = 0; i < 8; i++) { const a = Math.random() * 6.28, [ax, ag, az] = WP(x, y, 2), A = new THREE.Vector3(ax, ag, az); zapBolt(A, A.clone().add(new THREE.Vector3(Math.cos(a) * R * 1.4, rnd(-1, 3), Math.sin(a) * R * 1.4)), 1.3); } });
}
function bhGrav(R) { // ⛰️ 重力崩壊: the black hole stops on the mountain, rips it up and swallows it, everything is dragged in — then it all collapses and bursts
  const x = R.x, y = R.y, M = MTS[R.id], [ox, og, oz] = WP(x, y, 3.2), at = timeline(); sfx('rock_rumble', { v: 1, rate: .45 }); sfx('exp_charge2', { v: .6, rate: .6, dur: 1.3 }); shk(1300, .012); kick(1.2);
  if (M) { delete MTS[R.id]; const { grp, mats } = M, p0 = grp.position.clone(), s0 = grp.scale.x; let t = 0;
    C.list.push(dt => { t += dt; const u = Math.min(1, t / 1.15), e = u * u * u; grp.position.set(p0.x + (ox - p0.x) * e, p0.y + (og - p0.y) * e, p0.z + (oz - p0.z) * e); grp.scale.setScalar(Math.max(.01, s0 * (1 - e * .97))); grp.rotation.y += dt * (2 + u * 16); grp.rotation.z += dt * u * 3;
      if (Math.random() < .5) C.tShard((R.mx ?? x) + rnd(-2, 2), (R.my ?? y) + rnd(-2, 2), 0x7a5636, 1, { size: .2, spd: 1, up: 3 }); if (u >= 1) { C.scene.remove(grp); mats.forEach(m => m.dispose()); return false; } return true; }); }
  for (let i = 0; i < 44; i++) at(i * 26, () => { const a = Math.random() * 6.28, r = rnd(5, 9); smoke(x + Math.cos(a) * r, y + Math.sin(a) * r, 1, { c: i % 3 ? 0x050505 : 0x8a6a4a, r: .3, size: 1.8, spd: -r * 1.15, up: .2, life: .8, h: 1 }); if (i % 4 === 0) C.tShard(x + Math.cos(a) * r, y + Math.sin(a) * r, 0x6e5440, 2, { size: .25, spd: 1, up: 2 }); }); // rocks and dust pulled in
  at(1300, () => { sfx('exp_boom', { v: 1, rate: .6 }); sfx('rock_boom', { v: 1, rate: .5 }); window.__hitStop && window.__hitStop(140); bigHit(1.9); shk(900, .036); kick(2.2); C.lines && C.lines(700, { col: '255,255,255', n: 90 });
    C.tStar(x, y, 0xffffff, 5, { h: 3, life: .5 }); for (let k = 0; k < 4; k++) at(1300 + k * 80, () => shock(x, y, 3 + k * 1.6, { c1: 0xffffff, c2: k % 2 ? 0xb0000c : 0xd9b77a, c3: 0x200008, dur: .7 }));
    rockBurst(x, y, 3.5); C.tShard(x, y, 0x7a5636, 44, { size: .3, spd: 10, up: 12 }); C.tShard(x, y, 0x111111, 24, { size: .26, spd: 8, up: 9 });
    smoke(x, y, 28, { c: 0x050505, r: 1.2, size: 3.2, spd: 7, up: 1.4, life: 1.2 }); smoke(x, y, 18, { c: 0x8a6a4a, r: 1.2, size: 2.6, spd: 8, up: 1, life: 1.1 });
    for (let i = 0; i < 9; i++) { const a = Math.random() * 6.28, [ax, ag, az] = WP(x, y, 3), A = new THREE.Vector3(ax, ag, az); zapBolt(A, A.clone().add(new THREE.Vector3(Math.cos(a) * rnd(6, 11), rnd(-3, 3), Math.sin(a) * rnd(6, 11))), 1.3); } });
}
function bhIce(R) { // 🪷 砕氷: the black hole hits the ice lotus — black cracks race through it and it shatters into black and white ice
  const x = R.x, y = R.y, M = MTS[R.id], at = timeline(); sfx('ice_crack', { v: .9, rate: .6 }); window.__hitStop && window.__hitStop(120);
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28, [ax, ag, az] = WP(R.mx ?? x, R.my ?? y, 2), A = new THREE.Vector3(ax, ag, az); zapBolt(A, A.clone().add(new THREE.Vector3(Math.cos(a) * rnd(3, 6), rnd(-1, 3), Math.sin(a) * rnd(3, 6))), 1); }
  at(180, () => { if (M) { delete MTS[R.id]; lotusShatter(M, R.mx ?? x, R.my ?? y); } sfx('ice_shatter', { v: 1, rate: .7 }); sfx('exp_boom', { v: .8, rate: .8 }); bigHit(1.6); shk(700, .03); kick(1.8); C.lines && C.lines(600, { col: '220,245,255', n: 80 });
    C.tStar(x, y, 0xffffff, 4.4, { h: 2.4, life: .45 }); for (let k = 0; k < 3; k++) at(180 + k * 90, () => shock(x, y, 3 + k * 1.8, { c1: 0xffffff, c2: k === 1 ? 0x9be7ff : 0x3a3a5a, c3: 0x050510, dur: .7 }));
    iceBurst(x, y, 2.6); C.tShard(x, y, 0x101018, 46, { size: .3, spd: 9, up: 11, y0: 1.5 }); C.tShard(x, y, 0xd8f4ff, 26, { size: .24, spd: 8, up: 10, y0: 1.5 });
    shapes(x, y, 24, [0x0a0a14, 0xffffff, 0x9be7ff], 3, { r: .8, h: 1.5, hr: 2, spd: 9, out: 1, vy: 3, grav: .7, life: 1, size: .45 }); smoke(x, y, 20, { c: 0x050505, r: 1, size: 2.8, spd: 6, up: 1, life: 1.1 }); smoke(x, y, 12, { c: 0xe7f8ff, r: 1, size: 2.2, spd: 5, up: .8, life: .9 }); });
}
function bhStorm(R) { // 🌪️ 黒嵐: the tornado swallows the black hole and turns into a black storm full of black lightning
  sfx('exp_beam', { v: .7, rate: .6, dur: .4 }); darkBurst(R.x, R.y, 3); shock(R.x, R.y, 4, { c1: 0xffffff, c2: 0xb0000c, c3: 0x200008, dur: .6 }); bigHit(1.3);
  SPELLS.mikestorm({ kind: 'dark', tid: R.tid, x: R.x, y: R.y, vx: R.vx, vy: R.vy, r: R.r, t: R.dur, d: 0 });
}
function bhFireTrail(R, ex, ey, T) { // 🔥 黒炎: the orb catches fire — from there on a trail of black flames is left burning along its path for 6 s
  sfx('exp_fire', { v: .8, rate: .7 }); sfx('exp_boom', { v: .5, rate: 1.3 }); shock(R.x, R.y, 3, { c1: 0xffffff, c2: 0xff2a3a, c3: 0x200008, dur: .5 });
  const dx = ex - R.x, dy = ey - R.y, L = Math.hypot(dx, dy) || 1, n = Math.max(1, Math.floor(L / 1.6));
  for (let i = 0; i <= n; i++) { const u = i / n, px = R.x + dx * u, py = R.y + dy * u; later(1000 * T * (1 - Math.pow(1 - u, 1 / 1.25)), () => { let t = 0, k = 0; C.list.push(dt => { t += dt; k -= dt; if (k <= 0) { k = .1;
    smoke(px, py, 3, { c: 0x030303, r: 1, size: 2.2, spd: .15, up: 3.2, life: .8, h: .1 }); flames(px, py, 2, { r: 1, size: .8, up: 1.1, life: .6, c1: 0xff1a3a, c2: 0x9b1030 }); } return t < 6; }); }); }
}
function finRun(x1, y1, x2, y2, R, dur, o = {}) { // the black slash: an ink fin sweeps along the ground from (x1,y1) to (x2,y2), a white afterimage trailing, a scar and ink left behind
  const SW = o.wall ? smokeWall(x1, y1, x2, y2, R * .95) : null, WH = o.wallHold ?? .3, WF = o.wallFade ?? .6;
  const BL = o.bolt ? blackBolts(x1, y1, x2, y2, R * .75, o.bolt) : null, BH = o.boltHold ?? .4, BF = o.boltFade ?? .4; let zt = 0;
  const EN = o.echo || 0, EC = []; // 残像: gray afterimages of the fin left standing along the path, faint near Kuro, brighter toward the front
  const echoAt = k => { const f = (k + 1) / (EN + 1), G = inkFin(R, 1); G.g.scale.x = x2 >= x1 ? 1 : -1; G.mat.color.setHex(0xc8c8c8); const op = .16 + .34 * f; G.mat.opacity = op; const [wx, gy, wz] = WP(x1 + (x2 - x1) * f, y1 + (y2 - y1) * f); G.g.position.set(wx, gy - R * .02, wz); G.m.renderOrder = 18; EC.push({ G, op, f, x: x1 + (x2 - x1) * f, y: y1 + (y2 - y1) * f, gone: 0 }); };
  const echoBurst = () => EC.forEach((c, i) => { if (c.gone) return; c.gone = 1; c.t0 = t + i * .012; shapes(c.x, c.y, 7, [0xffffff, 0xbdbdbd, 0x8a8a8a], 3, { r: R * .35, h: R * .45, hr: R * .45, spd: 2.2, out: 1, vy: 1.6, grav: -.25, life: .8, size: R * .035 }); });
  const ZP = o.zap ? { en: (o.zap.en || []).map(p => [p[0], p[1], 0]), next: 0 } : null; // v89 MAX: black lightning shot out of the slash itself (like the いかずちのとう tower's bolt) — clean zigzag, flashes and is gone; every spot only once
  const zapLine = (a, b) => { const pts = [a]; for (let k = 1; k < 5; k++) pts.push(a.clone().lerp(b, k / 5).add(new THREE.Vector3(rnd(-.5, .5), rnd(-.4, .4), rnd(-.5, .5)).multiplyScalar(Math.min(2.4, a.distanceTo(b) * .14)))); pts.push(b);
    for (let pass = 0; pass < 2; pass++) { const tb = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0), 30, pass ? .07 : .17, 4), new THREE.MeshBasicMaterial({ color: pass ? 0x000000 : 0xffffff, transparent: true, depthWrite: false, toneMapped: false })); tb.renderOrder = 22 + pass; C.scene.add(tb); let tt = 0;
      C.list.push(dt => { tt += dt; tb.material.opacity = tt < .06 ? 1 : Math.max(0, 1 - (tt - .06) / .14); if (tt > .2) { C.scene.remove(tb); tb.geometry.dispose(); tb.material.dispose(); return false; } return true; }); } };
  const F = inkFin(R, 0, o.full), A = o.ghost ? inkFin(R, 1) : null, sgn = x2 >= x1 ? 1 : -1, sc = scarLine(x1, y1, x2, y2, o.sw ?? .12, dur + (o.scarT ?? .6)); F.g.scale.x = sgn; if (A) A.g.scale.x = sgn;
  const pos = (g, u) => { const [wx, gy, wz] = WP(x1 + (x2 - x1) * u, y1 + (y2 - y1) * u); g.position.set(wx, gy - R * .02, wz); };
  let t = 0, inkT = 0; C.list.push(dt => { t += dt; const u = Math.min(1, t / dur), e = 1 - Math.pow(1 - u, 1.25); F.u.uT.value = t; pos(F.g, e); sc.grow(e); if (ZP && u < 1 && t >= ZP.next) { ZP.next = t + .07 + Math.random() * .05; F.g.updateMatrixWorld(true); const th = rnd(-.85, .85), src = F.m.localToWorld(new THREE.Vector3(Math.cos(1.72 * th) * .9, Math.sin(1.72 * th) * .9 + Math.sin(1.72), 0)), px = x1 + (x2 - x1) * e, py = y1 + (y2 - y1) * e;
      let tg = null, bd = 1e9; for (const q of ZP.en) { if (q[2]) continue; const d = Math.hypot(q[0] - px, q[1] - py); if (d < 7 && d < bd) { bd = d; tg = q; } } let dst;
      if (tg) { tg[2] = 1; const [wx, gy, wz] = WP(tg[0], tg[1], .6); dst = new THREE.Vector3(wx, gy, wz); C.tStar && C.tStar(tg[0], tg[1], 0xffffff, .5, { h: .6, life: .12 }); } else { const [wx, gy, wz] = WP(px + rnd(-4, 4), py + rnd(-4, 4), rnd(.2, 3)); dst = new THREE.Vector3(wx, gy, wz); }
      zapLine(src, dst); if (Math.random() < .6) sfx('rift_crack', { v: .2, rate: 1.5 + Math.random() * .5 }); }
    if (BL) { const bk = t < dur + BH ? 1 : Math.max(0, 1 - (t - dur - BH) / BF); BL.update(e, bk, dt); zt -= dt; if (bk > .2 && zt <= 0) { zt = .14 + Math.random() * .12; sfx('rift_crack', { v: .12 + .15 * bk, rate: 1.4 + Math.random() * .6 }); const se = Math.random() * e, sx = x1 + (x2 - x1) * se, sy = y1 + (y2 - y1) * se; shapes(sx, sy, 3, [0x000000, 0x111111, 0xffffff], 3, { r: R * .05, h: R * .2, hr: R * .25, spd: 2.5, out: 1, vy: 1, grav: .8, life: .35, size: R * .02 }); } } while (EC.length < EN && e >= (EC.length + 1) / (EN + 1)) echoAt(EC.length); for (const c of EC) { if (c.gone) { const k = Math.max(0, 1 - (t - c.t0) / .18); c.G.mat.opacity = c.op * k; c.G.g.scale.y = 1 + (1 - k) * .25; } else if (o.echoEnd === undefined && t > dur + (o.echoHold ?? .25)) echoBurst(); else c.G.mat.opacity = c.op * (.85 + .15 * Math.sin(t * 9 + c.f * 7)); } if (o.echoEnd !== undefined && t > o.echoEnd) echoBurst(); if (SW) { SW.u.uT.value = t; SW.u.uHead.value = e + .02; const tf = t - dur - WH; SW.u.uTail.value = tf < 0 ? -.2 : -.2 + 1.3 * Math.min(1, tf / WF); if (o.wallEnd !== undefined && t > o.wallEnd) SW.u.uA.value = Math.max(0, 1 - (t - o.wallEnd) / .25); }
    if (A) { const ua = Math.max(0, Math.min(1, (t - .06) / dur)); pos(A.g, 1 - Math.pow(1 - ua, 1.25)); A.mat.opacity = .2 * Math.max(0, 1 - u * .8); }
    inkT += dt; if (u < 1 && inkT > .02) { inkT = 0; const px = x1 + (x2 - x1) * e, py = y1 + (y2 - y1) * e; smoke(px, py, 1, { c: 0x050505, r: R * .05, size: R * .12, up: R * .08, spd: .3, life: .7, h: R * .05 }); shapes(px, py, 2, [0x000000, 0x1a1a1a, 0xffffff], 4, { r: R * .05, h: R * .3, hr: R * .3, spd: 1.2, out: 1, vy: .6, grav: .6, life: .5, size: R * .03 }); }
    if (u >= 1) { const k = Math.max(0, 1 - (t - dur) / .18); F.u.uA.value = k; F.g.scale.y = 1 + (1 - k) * .15; if (A) A.mat.opacity = .3 * k; }
    const sk = o.scarT ?? .6; if (t > dur + .18) sc.fade(Math.max(0, 1 - (t - dur - .18) / sk));
    if (t > dur + .2 + Math.max(sk, SW ? WH + WF : 0, EN ? (o.echoEnd ?? dur + (o.echoHold ?? .25)) - dur + .3 : 0, BL ? BH + BF : 0)) { F.dispose(); A && A.dispose(); sc.dispose(); SW && SW.dispose(); BL && BL.dispose(); EC.forEach(c => c.G.dispose()); return false; } return true; }); }
const VSFS = `varying vec2 vUv; uniform float uOpen, uT, uA, uSeed; ${NOISE2}
void main(){ float al = vUv.x, ac = (vUv.y - .5) * 2.; float prof = pow(max(0., sin(3.14159 * al)), .35);
  float jag = (n2(vec2(al * 30. + uSeed, uSeed)) - .5) * .35 + (n2(vec2(al * 90., 3.)) - .5) * .15; float w = uOpen * prof * (.75 + .4 * n2(vec2(al * 18. + uSeed * 2., 5.)));
  float d = abs(ac - jag * (.3 + uOpen * .5)) - w, ins = step(d, 0.);
  float st = step(.97, h2(floor(vec2(al * 160., ac * 8. + uT * 2.)))) * ins, sw = n2(vec2(al * 12. - uT * .8, ac * 3.)) ;
  vec3 inner = mix(vec3(.01, 0., .025), vec3(.16, .03, .28), sw * sw) + vec3(.9, .8, 1.) * st;
  float edge = exp(-abs(d) * 26.), glow = exp(-max(d, 0.) * 7.) * .35 * (1. - ins);
  vec3 c = mix(mix(vec3(.62, .3, .95), inner, ins), vec3(.96, .9, 1.), edge * .85);
  float a = clamp(ins + edge + glow, 0., 1.) * uA * smoothstep(0., .05, al) * smoothstep(1., .95, al); gl_FragColor = vec4(c, a); }`;
function dimCut(x, y, H, T, o = {}) { // a thin standing tear in space at (x,y), H tall (world): snaps open, holds, then shuts with a flash at T (o.shut = flash colour hit)
  const [wx, gy, wz] = WP(x, y), w = o.w ?? .5, u = { uOpen: { value: 0 }, uT: { value: 0 }, uA: { value: 1 }, uSeed: { value: Math.random() * 30 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(H, w * 4), new THREE.ShaderMaterial({ uniforms: u, vertexShader: UVVS, fragmentShader: VSFS, transparent: true, depthWrite: false, toneMapped: false }));
  m.rotation.set(CAMX, 0, PI / 2 + (o.tilt ?? 0)); m.position.set(wx, gy + H * .5 * Math.cos(CAMX) + (o.lift ?? 0), wz + H * .5 * Math.sin(CAMX)); m.renderOrder = 19; C.scene.add(m); /* base on the ground, standing toward the camera's up */
  const O = o.open ?? .07; anim([m], T + .12, (t, k) => { u.uT.value = t; u.uOpen.value = t < O ? .5 * (t / O) : t < T ? .5 : Math.max(0, .5 * (1 - (t - T) / .1)); if (k >= 1) { C.scene.remove(m); m.geometry.dispose(); m.material.dispose(); } }); return m; }
function voidStrip(x1, y1, x2, y2, w, T, o = {}) { // the air torn open along a cut: a black void with violet lips, lying just above the ground
  const [ax, ag, az] = WP(x1, y1, .5), [bx, bg, bz] = WP(x2, y2, .5), len = Math.hypot(bx - ax, bz - az), u = { uOpen: { value: 0 }, uT: { value: 0 }, uA: { value: 1 }, uSeed: { value: Math.random() * 30 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(len, w * 2 * 2), new THREE.ShaderMaterial({ uniforms: u, vertexShader: UVVS, fragmentShader: VSFS, transparent: true, depthWrite: false, toneMapped: false }));
  m.position.set((ax + bx) / 2, (ag + bg) / 2 + .02, (az + bz) / 2); m.rotation.order = 'YXZ'; m.rotation.set(-PI / 2, -Math.atan2(bz - az, bx - ax), 0); m.renderOrder = 8; C.scene.add(m);
  const G = o.grow || .2; anim([m], T, (t, k) => { u.uT.value = t; const op = Math.min(1, t / G), cl = t > T - .3 ? Math.max(0, (T - t) / .3) : 1; u.uOpen.value = .5 * (1 - Math.pow(1 - op, 3)) * cl; if (k >= 1) { C.scene.remove(m); m.geometry.dispose(); m.material.dispose(); } }); return m; }
const MWFS = `varying vec2 vUv; uniform float uA, uT; ${NOISE2}
void main(){ float band = exp(-pow((vUv.y - .5) * 3.4, 2.)); vec2 q = vUv * vec2(9., 2.2) + vec2(uT * .25, 0.); float c = n2(q) * .55 + n2(q * 2.3) * .3 + n2(q * 5.1) * .15; float st = step(.982, h2(floor(vUv * vec2(520., 90.)))) * (.6 + .4 * sin(uT * 6. + vUv.x * 80.));
  vec3 cc = mix(vec3(.3, .25, .95), vec3(1., .5, .85), n2(q * .6 + 3.)) * c * 1.7 + vec3(1.) * st * 1.6; float edge = smoothstep(0., .12, vUv.x) * smoothstep(1., .88, vUv.x); gl_FragColor = vec4(cc * band, band * (.3 + c * .7) * uA * edge); }`;
const INKFS = `varying vec2 vUv; uniform float uA, uT, uR, uRed; ${NOISE2}
void main(){ vec2 p = vUv - .5; float r = length(p) * 2., a = atan(p.y, p.x); float e = uR * (.86 + .14 * n2(vec2(a * 3. + 9., uT * .7)) + .04 * sin(a * 11. + uT * 3.)); if (r > e) discard; float rim = smoothstep(e - .09, e, r); float sw = n2(vec2(a * 2. + uT * .4, r * 7. - uT * 1.1));
  vec3 c = mix(vec3(.02, 0., .05), vec3(.22, .04, .38), sw * .7) + mix(vec3(.75, .3, 1.), vec3(1., .15, .25), uRed) * rim; float ring = smoothstep(.02, 0., abs(r - e * .62)) * .5 * uRed; gl_FragColor = vec4(c + vec3(1., .1, .2) * ring, (.84 + rim * .16) * uA); }`;
function inkDisc(x, y, R) { const [wx, gy, wz] = WP(x, y), u = { uA: { value: 1 }, uT: { value: 0 }, uR: { value: 0 }, uRed: { value: 0 } }, m = new THREE.Mesh(new THREE.PlaneGeometry(4 * R, 4 * R), new THREE.ShaderMaterial({ uniforms: u, vertexShader: UVVS, fragmentShader: INKFS, transparent: true, depthWrite: false }));
  m.rotation.x = -PI / 2; m.position.set(wx, gy + .09, wz); m.renderOrder = 6; C.scene.add(m); return { m, u }; }
const DDFS = `varying vec3 vN; varying vec3 vV; varying vec3 vP; uniform float uA, uTime; void main(){ float f = clamp(1. - abs(dot(normalize(vN), normalize(vV))), 0., 1.); float s = .5 + .5 * sin(vP.y * 4. - uTime * 3. + atan(vP.z, vP.x) * 5.); gl_FragColor = vec4(mix(vec3(.03, 0., .06), vec3(.55, .15, .85), pow(f, 2.) + s * .08), (.5 + .45 * pow(f, 1.5)) * uA); }`;
function kunai(a, b, dur, onHit) { const m = new THREE.Mesh(geo('spear'), toonMat(0x1a0b2e, 0xbe4bdb, 1.4)); m.scale.set(.55, .5, .55); m.renderOrder = 9; C.scene.add(m); const d = new THREE.Vector3().subVectors(b, a).normalize(); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  anim([m], dur, (t, u) => { m.position.lerpVectors(a, b, u); if (Math.random() < .6) motes(m.position.x / 2, m.position.z / 2, 1, PAL.dark.b, { h: m.position.y - C.ground(m.position.x / 2, m.position.z / 2), r: .05, up: 0, spd: .05, life: .3, size: .3 }); if (u >= 1) onHit && onHit(); }); }
// ---------------------------------------------------------------- ❄️ v69 kit: ult cut-in, screen frost & glass, aurora, ice lotus, ice fox (Khronos Fox model) ----
let FOXG = null, FOXP = null; const loadFox = () => FOXP || (FOXP = new GLTFLoader().loadAsync('models/fox.glb').catch(() => new GLTFLoader().loadAsync('https://cdn.jsdelivr.net/gh/KhronosGroup/glTF-Sample-Assets@main/Models/Fox/glTF-Binary/Fox.glb')).then(g => (FOXG = g)).catch(() => null)); try { loadFox(); } catch (e) {}
const FOX9 = {}; // live nine-tailed fox spirits by summon id
const TORN = {}; // live God Tornado visuals by zone id (a storm reaction absorbs them)
let CUTCSS = false;
function cutIn(img, title, c1 = '#7fd4ff') { // anime ult cut-in: a slanted band sweeps across with the hero and the ult's kanji
  if (typeof document === 'undefined') return;
  if (!CUTCSS) { CUTCSS = true; const st = document.createElement('style'); st.textContent = `.ctin{position:fixed;inset:0;pointer-events:none;z-index:9999;overflow:hidden}
.ctb{position:absolute;left:-12%;right:-12%;top:27%;height:40%;transform:skewY(-8deg) translateX(-115%);background:linear-gradient(90deg,rgba(4,16,34,0),rgba(8,34,72,.9) 18%,rgba(8,34,72,.9) 82%,rgba(4,16,34,0));border-top:3px solid var(--c);border-bottom:3px solid var(--c);box-shadow:0 0 40px var(--c),inset 0 0 60px rgba(150,220,255,.25);animation:ctb 1.5s cubic-bezier(.2,.9,.2,1) forwards}
.ctb::before{content:'';position:absolute;inset:0;background:repeating-linear-gradient(90deg,rgba(255,255,255,.08) 0 2px,transparent 2px 26px);animation:ctl .5s linear infinite}
.ctb img{position:absolute;left:15%;bottom:-8%;height:138%;transform:skewY(8deg);filter:drop-shadow(0 0 14px var(--c));animation:cti 1.5s ease-out forwards}
.ctt{position:absolute;right:13%;top:50%;transform:translateY(-50%) skewY(8deg);font:900 min(12vw,88px) 'Yu Mincho','Hiragino Mincho ProN','Noto Serif JP','Zen Maru Gothic',serif;color:#fff;letter-spacing:.06em;white-space:nowrap;-webkit-text-stroke:2px var(--c);text-shadow:0 0 18px var(--c),0 0 44px var(--c);animation:ctt 1.5s ease-out forwards}
@keyframes ctb{0%{transform:skewY(-8deg) translateX(-115%)}13%{transform:skewY(-8deg) translateX(0)}80%{transform:skewY(-8deg) translateX(2%);opacity:1}100%{transform:skewY(-8deg) translateX(115%);opacity:0}}
@keyframes cti{0%{transform:skewY(8deg) translateX(-35%);opacity:0}18%{transform:skewY(8deg) translateX(0);opacity:1}100%{transform:skewY(8deg) translateX(7%)}}
@keyframes ctt{0%,12%{opacity:0;transform:translateY(-50%) skewY(8deg) scale(2.4)}22%{opacity:1;transform:translateY(-50%) skewY(8deg) scale(.96)}28%{transform:translateY(-50%) skewY(8deg) scale(1)}100%{opacity:1;transform:translateY(-50%) skewY(8deg) scale(1.07)}}
@keyframes ctl{to{background-position:26px 0}}`; document.head.appendChild(st); }
  const d = document.createElement('div'); d.className = 'ctin'; d.innerHTML = `<div class="ctb" style="--c:${c1}"><img src="${img}"><div class="ctt">${title}</div></div>`; document.body.appendChild(d); setTimeout(() => d.remove(), 1600);
}
function overlayCanvas(z = 9998) { const cv = document.createElement('canvas'), W = cv.width = Math.min(1400, innerWidth), H = cv.height = Math.round(W * innerHeight / innerWidth); cv.style.cssText = `position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:${z}`; document.body.appendChild(cv); return { cv, g: cv.getContext('2d'), W, H }; }
function frostScreen(dur) { // frost creeps in from the screen corners and edges
  if (typeof document === 'undefined') return; const { cv, g, W, H } = overlayCanvas(); cv.style.opacity = '0'; cv.style.transition = 'opacity .6s';
  const vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.max(W, H) * .72); vg.addColorStop(0, 'rgba(180,230,255,0)'); vg.addColorStop(1, 'rgba(200,240,255,.5)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  g.lineCap = 'round'; g.shadowColor = 'rgba(160,225,255,.9)'; g.shadowBlur = 6;
  const br = (x, y, a, len, w, d) => { if (d > 5 || len < 4) return; const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len; g.strokeStyle = `rgba(235,250,255,${.35 + .12 * (5 - d)})`; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke();
    for (let k = 1; k < 4; k++) { const t = k / 4, px = x + (ex - x) * t, py = y + (ey - y) * t; if (Math.random() < .7) br(px, py, a + (Math.random() < .5 ? -1 : 1) * (.6 + Math.random() * .5), len * .42, w * .6, d + 1); } br(ex, ey, a + (Math.random() - .5) * .5, len * .7, w * .8, d + 1); };
  const S = Math.min(W, H); [[0, 0, .8], [W, 0, 2.35], [0, H, -.8], [W, H, -2.35]].forEach(([x, y, a]) => { for (let i = 0; i < 6; i++) br(x, y, a + (i - 2.5) * .22, S * (.12 + Math.random() * .1), 3, 0); });
  for (let i = 0; i < 16; i++) { const e = i % 4, x = e < 2 ? Math.random() * W : e === 2 ? 0 : W, y = e === 0 ? 0 : e === 1 ? H : Math.random() * H, a = e === 0 ? PI / 2 : e === 1 ? -PI / 2 : e === 2 ? 0 : PI; br(x, y, a + (Math.random() - .5) * .8, S * (.05 + Math.random() * .06), 2, 1); }
  requestAnimationFrame(() => { cv.style.opacity = '1'; }); setTimeout(() => { cv.style.opacity = '0'; setTimeout(() => cv.remove(), 700); }, dur * 1000);
}
function glassShatter(cx = .5, cy = .45, big = 1) { // the whole screen cracks like a pane of ice, then the shards fall away
  if (typeof document === 'undefined') return; const { cv, g, W, H } = overlayCanvas(9997), X = cx * W, Y = cy * H, N = 16, rays = [], rings = [0, .07, .17, .32, .55, 1.1].map(r => r * Math.max(W, H) * big);
  for (let i = 0; i < N; i++) rays.push(i / N * 6.283 + (Math.random() - .5) * .25);
  const P = (a, r) => [X + Math.cos(a) * r * (1 + (Math.random() - .5) * .12), Y + Math.sin(a) * r * (1 + (Math.random() - .5) * .12)], pts = rings.map(r => rays.map(a => P(a, r)));
  const cells = []; for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < N; i++) { const j = (i + 1) % N, poly = [pts[k][i], pts[k][j], pts[k + 1][j], pts[k + 1][i]], cxp = poly.reduce((s, p) => s + p[0], 0) / 4, cyp = poly.reduce((s, p) => s + p[1], 0) / 4;
    cells.push({ poly: poly.map(([x, y]) => [x - cxp, y - cyp]), x: cxp, y: cyp, vx: (cxp - X) * (.4 + Math.random() * .6), vy: (cyp - Y) * .3 - 80 - Math.random() * 120, r: 0, vr: (Math.random() - .5) * 6, d: Math.random() * .12 + k * .03 }); }
  const t0 = performance.now(); const draw = () => { const t = (performance.now() - t0) / 1000; g.clearRect(0, 0, W, H);
    if (t < .2) { const u = t / .2; g.fillStyle = `rgba(230,248,255,${.35 * (1 - u)})`; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(255,255,255,.95)'; g.shadowColor = '#9fe0ff'; g.shadowBlur = 8; g.lineWidth = 2.2;
      for (let i = 0; i < N; i++) { g.beginPath(); g.moveTo(X, Y); for (let k = 1; k < rings.length && rings[k] < rings[rings.length - 1] * u * 1.6; k++) g.lineTo(pts[k][i][0], pts[k][i][1]); g.stroke(); }
      for (let k = 1; k < rings.length - 1 && rings[k] < rings[rings.length - 1] * u; k++) { g.beginPath(); pts[k].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.stroke(); } }
    else { const tt = t - .2; let alive = false; g.shadowBlur = 0;
      for (const c of cells) { const q = Math.max(0, tt - c.d); const a = Math.max(0, 1 - q / 1.1); if (a <= 0) continue; alive = true; const x = c.x + c.vx * q, y = c.y + c.vy * q + 900 * q * q, r = c.vr * q;
        g.save(); g.translate(x, y); g.rotate(r); g.beginPath(); c.poly.forEach(([px, py], i) => i ? g.lineTo(px, py) : g.moveTo(px, py)); g.closePath(); g.fillStyle = `rgba(200,236,255,${.22 * a})`; g.fill(); g.strokeStyle = `rgba(255,255,255,${.85 * a})`; g.lineWidth = 1.6; g.stroke();
        g.beginPath(); g.moveTo(c.poly[0][0], c.poly[0][1]); g.lineTo(c.poly[2][0], c.poly[2][1]); g.strokeStyle = `rgba(255,255,255,${.25 * a})`; g.stroke(); g.restore(); }
      if (!alive) { cv.remove(); return; } }
    requestAnimationFrame(draw); }; requestAnimationFrame(draw);
}
const AUFS = `varying vec2 vUv; uniform float uA, uT; ${NOISE2}
void main(){ float x = vUv.x, y = vUv.y, w = n2(vec2(x * 2.6 + uT * .12, uT * .08)) * .45; float base = exp(-pow((y - .38 - w * .4) * 3.6, 2.)); float cur = pow(n2(vec2(x * 30. + w * 9., uT * .5)), 2.2) * 1.1 + .2;
  float up = smoothstep(.0, .5, y - .2 - w * .4) * .6; vec3 c = mix(vec3(.2, 1., .72), vec3(.62, .45, 1.), clamp(y * 1.2 + w, 0., 1.)); float a = (base + up * .5) * cur * uA * smoothstep(0., .12, x) * smoothstep(1., .88, x) * smoothstep(1., .7, y);
  gl_FragColor = vec4(c * a * 1.7, a); }`;
function aurora(x, y, dur) { const [wx, gy, wz] = WP(x, y), u = { uA: { value: 0 }, uT: { value: 0 } }, m = new THREE.Mesh(new THREE.PlaneGeometry(70, 16), new THREE.ShaderMaterial({ uniforms: u, vertexShader: UVVS, fragmentShader: AUFS, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  m.rotation.set(CAMX, 0, .05); m.position.set(wx + 3, gy + 7.5, wz - 2); m.renderOrder = 20; C.scene.add(m); anim([m], dur, (t, k) => { u.uT.value = t; u.uA.value = Math.min(1, t / 1.2) * env(k, .01, .12); }); return m; }
// ICE crystal material (petals, tails): faceted, glossy, see-through, lit from inside
const ICEFS2 = `varying vec3 vN; varying vec3 vV; varying vec3 vP; uniform float uA, uGlow, uHot; void main(){ vec3 n = normalize(vN), v = normalize(vV); float f = clamp(1. - abs(dot(n, v)), 0., 1.); float spec = pow(max(dot(reflect(-normalize(vec3(-.4, .9, .3)), n), v), 0.), 22.); float facet = .5 + .5 * n.y;
  vec3 c = mix(vec3(.08, .3, .62), vec3(.5, .82, 1.), facet) * .55 + vec3(.6, .9, 1.) * pow(f, 1.3) * (1.1 + uGlow) + vec3(1.) * spec * 1.6 + vec3(.45, .85, 1.) * uHot; gl_FragColor = vec4(c, (.42 + .45 * f + spec * .3) * uA); }`;
function iceMat(a = 1) { return new THREE.ShaderMaterial({ uniforms: { uA: { value: a }, uGlow: { value: .3 }, uHot: { value: 0 } }, vertexShader: DOVS, fragmentShader: ICEFS2, transparent: true, depthWrite: true }); }
let CPG = null; function crystalPetalGeo() { if (CPG) return CPG; const g = new THREE.SphereGeometry(1, 7, 6), p = g.attributes.position; // a faceted ice petal (pointed, cupped), flat-shaded
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const v = (y + 1) / 2; x *= .46 * Math.pow(Math.sin(Math.min(1, v * 1.05) * PI), .75) * (1 - v * .3); z *= .16; z += .3 * v * v; p.setXYZ(i, x, v * 2.3, z); }
  CPG = g.toNonIndexed(); CPG.computeVertexNormals(); return CPG; }
function iceTailGeo(cv, L) { const N = 16, M = 6, pos = [], idx = [], fr = cv.computeFrenetFrames(N, false);
  for (let i = 0; i <= N; i++) { const u = i / N, p = cv.getPointAt(u), n = fr.normals[i], bi = fr.binormals[i], base = L * (Math.pow(Math.sin(Math.min(1, u * 1.15) * PI * .5), .7) * Math.pow(1 - u, .6) * 1.25 + .02), tw = u * 1.4;
    for (let j = 0; j <= M; j++) { const t = j / M * PI * 2 + tw, r = base * (j === M ? 1 : .85 + Math.random() * .3), cx = Math.cos(t) * r, cy = Math.sin(t) * r; pos.push(p.x + n.x * cx + bi.x * cy, p.y + n.y * cx + bi.y * cy, p.z + n.z * cx + bi.z * cy); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g = g.toNonIndexed(); g.computeVertexNormals(); return g; }
function iceFoxMat() { const m = new THREE.MeshLambertMaterial({ color: 0xcff0ff, emissive: 0x2a78c8, emissiveIntensity: .75, flatShading: true, transparent: true, opacity: .93 }); m.userData.rim = { value: 1 };
  m.onBeforeCompile = sh => { sh.uniforms.uRim = m.userData.rim; sh.fragmentShader = 'uniform float uRim;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n float frr = 1. - abs(dot(normalize(normal), normalize(vViewPosition))); gl_FragColor.rgb += vec3(.55, .85, 1.) * pow(frr, 2.) * uRim;'); }; return m; }
function makeFox(scale, tails) { // a clone of the Fox model in ice; with tails = the nine-tailed form (its own tail hidden, nine crystal tails from the rump)
  if (!FOXG) return null; const g = SkeletonUtils.clone(FOXG.scene), mat = iceFoxMat(); g.traverse(o => { if (o.isMesh) { o.material = mat; o.castShadow = true; o.frustumCulled = false; } if (tails && o.isBone && o.name === 'b_Tail01_012') o.scale.setScalar(.001); });
  const root = new THREE.Group(); root.add(g); g.scale.setScalar(scale); const mixer = new THREE.AnimationMixer(g), A = {}; for (const c of FOXG.animations) A[c.name] = mixer.clipAction(c);
  const F = { root, g, mixer, A, mat, tails: [], tmat: null, cur: '', play(n, ts = 1) { if (F.cur === n) { A[n].timeScale = ts; return; } for (const k in A) if (k !== n) A[k].fadeOut(.2); A[n].reset().fadeIn(.2).play(); A[n].timeScale = ts; F.cur = n; } };
  if (tails) { const tm = iceMat(1); tm.uniforms.uGlow.value = .8; F.tmat = tm; const rz = -38 + 4, ry = 50.7 - 2, oct = new THREE.OctahedronGeometry(1, 0);
    for (let i = 0; i < 9; i++) { const a = (i - 4) / 4, w = 1 - Math.abs(a) * .25, tg = new THREE.Group(); tg.position.set(0, ry, rz); g.add(tg);
      const cv = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(a * 28, 14, -22), new THREE.Vector3(a * 72, 42, -38), new THREE.Vector3(a * 108, 80, -30), new THREE.Vector3(a * 118 - Math.sign(a) * 10, 112, -8), new THREE.Vector3(a * 104 - Math.sign(a) * 22, 122, 12)]);
      tg.add(new THREE.Mesh(iceTailGeo(cv, 17 * w), tm));
      for (let k = 0; k < 6; k++) { const u = .25 + k * .11, p = cv.getPointAt(u), tgt = cv.getTangentAt(u), out = new THREE.Vector3(a || .01, .6, -.3).normalize(), sh = new THREE.Mesh(oct, tm), len = (10 + Math.random() * 8) * w * (1 - u * .5);
        sh.scale.set(len * .22, len, len * .22); sh.position.copy(p).addScaledVector(out, 12 * w * (1 - u * .6)); sh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), out.clone().add(tgt.multiplyScalar(.6)).normalize()); tg.add(sh); }
      F.tails.push({ tg, a, tip: cv.getPointAt(1) }); } }
  root.traverse(q => { q.userData.noAO = true; });
  return F; }
function disposeFox(F) { C.scene.remove(F.root); F.mixer.stopAllAction(); F.root.traverse(q => { if (q.geometry && OWNGEO(q.geometry) && !q.isSkinnedMesh) q.geometry.dispose(); }); F.mat.dispose(); F.tmat && F.tmat.dispose(); }
let OFT = []; function ofudaTex(ch) { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 160; const g = cv.getContext('2d'); g.fillStyle = '#fbf6e8'; g.fillRect(0, 0, 64, 160); g.strokeStyle = '#c0283a'; g.lineWidth = 4; g.strokeRect(5, 5, 54, 150);
  g.fillStyle = '#1c5fbf'; g.font = '900 40px serif'; g.textAlign = 'center'; g.fillText(ch, 32, 62); g.font = '900 26px serif'; g.fillStyle = '#c0283a'; g.fillText('急', 32, 108); g.fillText('令', 32, 140); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }
function lotusShatter(M, x, y) { const { grp, mats } = M; sfx('ice_shatter', { v: .8 }); sfx('ice_crack', { v: .6, rate: .8 }); iceBurst(x, y, 1.8); C.tShard(x, y, 0xe7f8ff, 36, { size: .26, spd: 7, up: 9, y0: 1.5 }); shock(x, y, 3.2, { c1: 0xffffff, c2: 0xbfefff, c3: 0x4dabf7, dur: .5 });
  shapes(x, y, 50, [0xffffff, 0xd8f4ff, 0xffe3f3], 3, { r: 2, h: 1.5, hr: 2, spd: 4, out: 1.2, vy: 3, grav: .6, life: 2, size: .3 }); let t = 0;
  C.list.push(dt => { t += dt; grp.traverse(q => { if (q.userData.pv) { q.rotation.x += dt * 5; q.scale.multiplyScalar(.9); } }); grp.scale.multiplyScalar(1 + dt * .6); mats.forEach(m => { if (m.uniforms && m.uniforms.uA) m.uniforms.uA.value = Math.max(0, 1 - t / .5); });
    if (t > .5) { C.scene.remove(grp); grp.traverse(q => { if (q.geometry && OWNGEO(q.geometry) && q.geometry !== CPG) q.geometry.dispose(); }); mats.forEach(m => m.dispose()); return false; } return true; }); }

let MIRT = null; // Shiro's reflection for 氷鏡
const MIFS2 = `varying vec2 vUv; uniform float uA, uT, uCrack; uniform sampler2D uTex; ${NOISE2}
vec3 h3b(vec2 p){ return fract(sin(vec3(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)), dot(p, vec2(419.2, 371.9)))) * 43758.5453); }
float vor2(vec2 p){ vec2 i = floor(p), f = fract(p); float d1 = 8., d2 = 8.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), r = g + h3b(i + g).xy - f; float d = dot(r, r); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } return sqrt(d2) - sqrt(d1); }
void main(){ vec2 p = vUv - .5; float hx = max(abs(p.x) * 1.75 + abs(p.y) * .5, abs(p.y)); if (hx > .5) discard; float frame = smoothstep(.38, .44, hx); float sh = smoothstep(.06, 0., abs(p.x + p.y * .6 - (fract(uT * .8) * 1.8 - .9)));
  vec4 tc = texture2D(uTex, vec2(p.x * 1.5 + .5, vUv.y * 1.08 - .02)); vec3 refl = mix(vec3(.5, .8, 1.), tc.rgb, .65) * tc.a * (1. - frame);
  float cr = uCrack > 0. ? (1. - smoothstep(.0, .04, vor2(vUv * vec2(4., 6.) + 3.))) * step(length(p * vec2(1., .7)), uCrack * .8 + .05) : 0.;
  vec3 c = mix(vec3(.3, .6, .95), vec3(.8, .96, 1.), vUv.y) * .35 + refl * .9 + vec3(.85, .97, 1.) * frame * 1.1 + vec3(1.) * (sh * .8 + cr * 1.2);
  gl_FragColor = vec4(c, (.35 + tc.a * .35 * (1. - frame) + frame * .6 + sh * .3 + cr * .5) * uA); }`;
function mirrorPane2(w, h) { const u = { uA: { value: 0 }, uT: { value: Math.random() }, uCrack: { value: 0 }, uTex: { value: MIRT } }; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ uniforms: u, vertexShader: UVVS, fragmentShader: MIFS2, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.renderOrder = 12; return m; }
const SPELLS = {
  // ===== 🔥 SHINO =====
  shino5: o => { // EXPLOSION (Lv1-3 grow, Lv4 = full Megumin-style blast): crimson circles stack up in the sky, a lance of light drops through them, BOOM
    const lv = Math.min(4, o.lv || 4), R = o.r || 4.4, x = o.x, y = o.y, mx = lv >= 4;
    const NC = [0, 2, 3, 4, 7][lv], T = [0, .7, .85, 1.0, 3.8][lv], S = mx ? 2 : .55 + lv * .12; // circles · charge time (s) · fx scale
    const RED = [0xff0a2a, 0xff1a1a, 0xff2a10, 0xff2a3a, 0xff0a3a, 0xff3a1a, 0xff6a7a];
    const SN = typeof Snd !== 'undefined' ? Snd : null, snd = (n, o) => SN && SN.sfx(n, o);
    if (SN) { SN.duck(T + (mx ? 3 : 1.2)); if (mx) snd('exp_charge2', { v: .75 }); }
    magicCircle(o.hx, o.hy, mx ? 1.1 : .8, 0, T + .25, 0xff1a2a, 2.2, { glow: .2 });
    // circles appear ONE BY ONE above the target, nested inside one huge circle (sizes vary: huge → small → bigger → big → medium …), then all expand out at the blast
    const SIZES = [[1, .34], [1, .34, .62], [1, .34, .55, .78], [1, .3, .46, .82, .62, .2, .92]][lv - 1];
    for (let i = 0; i < NC; i++) {
      // ULT: a tower of circles rising from the bottom up, one every 0.5s (the older ones dim a little when the next appears); lower levels: nested circles
      const u = NC > 1 ? i / (NC - 1) : 0, st = mx ? i * .5 : T * .78 * i / NC, h = mx ? i * 2.6 : 2.2 + i * .22, rr = mx ? R * .34 * (1 - u * .5) : R * .58 * SIZES[i];
      later(st * 1000, () => { magicCircle(x, y, rr, h, T - st + .08, RED[i % RED.length], (i % 2 ? -1 : 1) * (.9 + i * .25), { glow: mx ? .25 : .15, expand: 1, disc: mx });
        motes(x, y, mx ? 10 : 5, [0xff3355, 0xff8a8a], { r: rr * 1.6, h, hr: .15, in: 1, spd: 2, up: 0, life: .45, size: .2 }); if (mx) shk(120, .002); });
    }
    // charge: red sparks pour into the stack, then the lance of light falls through it
    const pour = Math.round(T / .1); for (let i = 0; i < pour; i++) later(i * 100, () => motes(x, y, mx ? 7 : 3, i % 2 ? 0xff5a5a : 0xffb3b3, { r: R * (mx ? 1.4 : .9), h: .4, hr: (mx ? 9 : 4), in: 1, spd: 2.4, up: 0, life: .5, size: .18 }));
    if (mx) for (let i = 0; i < 8; i++) later(T * 1000 * (.25 + i * .08), () => smoke(x, y, 3, { c: 0x2a0a10, r: R * 1.6, h: 6 + Math.random() * 3, size: 2.2, up: .1, spd: -.3, life: 1.6 }));
    later(Math.max(0, T - .28) * 1000, () => { snd('exp_beam', { v: mx ? .8 : .5, rate: mx ? 1 : 1.2 }); beamPillar(x, y, .16 * S, (mx ? 16 : 6), 0xffe0e0, .5, { a: .95, k: 1.25 }); beamPillar(x, y, .4 * S, (mx ? 16 : 6), 0xff2a3a, .55, { a: .6 }); if (mx) shk(400, .004); });
    later(T * 1000, () => {
      shk(mx ? 750 : 200 + lv * 80, mx ? .026 : .006 + lv * .003);
      snd('exp_boom', { v: mx ? 1 : .45 + lv * .1, rate: mx ? 1 : 1.35 - lv * .08 }); if (mx) bigHit(1.4); else if (lv >= 3) bigHit(.3, 0); else kick(lv * .4); if (mx) snd('exp_fire', { v: .3, delay: .35 });
      for (let i = 0; i < NC; i++) motes(x, y, mx ? 14 : 6, [0xff3355, 0xffd0d8], { r: R * .5, h: 1.4 + i, hr: .3, spd: 3, up: 1, grav: 2, life: .6, size: .22 }); // the circles shatter
      // 1) hot core + toon star
      orb(x, y, R * .4 * (mx ? 1.1 : .9), { h: .6, dur: mx ? .45 : .3, in: .02, out: .25, base: .02, c1: 0xffffff, c2: 0xffd6c9, c3: 0xff5a3a, grow: u => .25 + 1.2 * (1 - Math.pow(1 - u, 3)) });
      C.tStar(x, y, 0xffe3e3, R * (mx ? 1 : .7), { h: 1, life: mx ? .3 : .2, k: 1.1 });
      // 2) fireball: crimson-orange billows
      const L = mx ? 5 : Math.min(3, lv + 1);
      for (let k = 0; k < L; k++) later(k * 60, () => flames(x, y, Math.round((mx ? 30 : 10 + lv * 4)), { r: R * (.22 + k * .1), h: .3 + k * .45, hr: 1, size: (mx ? 1.9 : 1 + lv * .2) - k * .12, up: mx ? 2.8 : 1.8, spr: (mx ? 2.6 : 1.4) + k * .4, life: mx ? 1.2 : .8, c1: 0xff2a1a, c2: k % 2 ? 0xff5a1a : 0xff3a3a }));
      // 3) mushroom: stem + rising cap (bigger levels only)
      if (lv >= 2) {
        const H = mx ? 14 : 2.5 + lv;
        shell(x, y, R * (mx ? .24 : .16), H, { cone: 1, base: .1, dur: mx ? 1.7 : 1, in: .04, out: .5, scroll: [0, 3.5], ns: [3, 2.5], spin: 1.5, c1: 0xffd6c0, c2: 0xff4a1a, c3: 0xc2141f, grow: u => [1 + u * .5, .3 + .7 * (1 - Math.pow(1 - u, 2)), 1 + u * .5] });
        let ct = 0; const cd = mx ? 1.5 : .8; C.list.push(dt => { ct += dt; const u = Math.min(1, ct / cd), hh = 1.2 + (H - 1.5) * (1 - Math.pow(1 - u, 2)), rr = R * (mx ? .3 + .45 * u : .2 + .25 * u);
          flames(x, y, mx ? 4 : 2, { r: rr, h: hh, hr: .8, size: mx ? 1.7 : 1, up: .4, spr: 1.2, life: .9, c1: 0xff3a1a, c2: 0xff7a2a }); if (u > .35) smoke(x, y, 1, { c: 0x3a1a18, r: rr, h: hh + .5, size: mx ? 2 : 1.2, up: .6, spd: .6, life: mx ? 2 : 1.2 }); return u < 1; });
      }
      // the central light lance swells to about one circle wide, then slowly fades
      if (mx) { const rw = 2 * R * .34; beamPillar(x, y, .2, 20, 0xfff0f0, 2.4, { a: .95, k: 1.25, r1: rw * .7 }); beamPillar(x, y, .45, 20, 0xff2a3a, 2.6, { a: .55, r1: rw * 1.05 }); }
      // 3b) ULT splash: a tall crimson fire cylinder bursts up and widens from the centre out to the edge of the blast
      if (mx) {
        const ease = u => 1 - Math.pow(1 - u, 2.4);
        shell(x, y, R, 30, { base: .12, dur: 1.5, in: .02, out: .55, spin: 1.8, scroll: [.25, -2.6], ns: [9, 2.6], c1: 0xffd6c8, c2: 0xff3a2a, c3: 0xc0101e, grow: u => [.08 + .92 * ease(u), .35 + .65 * Math.min(1, u * 3), .08 + .92 * ease(u)] });
        later(90, () => shell(x, y, R * 1.06, 21, { base: .2, dur: 1.6, in: .02, out: .5, spin: -1.4, scroll: [-.2, -2], ns: [7, 2], c1: 0xff6a5a, c2: 0xd0141f, c3: 0x6a0a12, grow: u => [.08 + .92 * ease(u), .3 + .7 * Math.min(1, u * 2.5), .08 + .92 * ease(u)] }));
        for (let k = 0; k < 10; k++) later(k * 90, () => { const rr = R * (.15 + .85 * ease(k / 10)); for (let j = 0; j < 8; j++) { const a = j / 8 * 2 * PI + k; flames(x + Math.cos(a) * rr, y + Math.sin(a) * rr, 3, { r: .5, size: 1.8, up: 3.4, life: .7, c1: 0xff2a1a, c2: 0xff5a2a }); } });
      }
      // 4) shockwaves
      shock(x, y, R * (mx ? 1.1 : 1), { dur: mx ? .5 : .35, c1: 0xffffff, c2: 0xff8a7a, c3: 0xd9221f });
      C.tRing(x, y, 0xffe3e3, R * 1.3, { life: .35, k: 1.1 });
      if (lv >= 3) later(100, () => C.tRing(x, y, 0xff5a4a, R * 1.9, { life: .45, k: 1 }));
      if (mx) { later(220, () => C.tRing(x, y, 0xff2a2a, R * 2.6, { life: .6, k: .9 })); later(380, () => C.tRing(x, y, 0xff7a5a, R * 3.2, { life: .7, k: .8 })); }
      C.tShard(x, y, 0x2a1414, mx ? 36 : 6 + lv * 4, { size: mx ? .18 : .12, spd: mx ? 8 : 4 + lv, up: mx ? 10 : 6 });
      motes(x, y, mx ? 80 : 14 + lv * 8, [0xffd0b0, 0xff4a2a, 0xffffff], { r: R * .6, up: mx ? 10 : 5, spd: mx ? 7 : 3.5, grav: 7, ember: 1, size: .18, life: mx ? 2 : 1.2 });
      if (mx) for (let k = 0; k < 6; k++) { const a = k / 6 * 2 * PI + .4; later(80 + k * 70, () => fireBurst(x + Math.cos(a) * R * .6, y + Math.sin(a) * R * .6, 1.2)); }
      // 5) scorched ground + lingering smoke
      mfx('ring', { base: .35, a: mx ? .35 : .25, x, y, h: .05, s: 2 * R * .8, pitch: -PI / 2, dur: mx ? 3 : 1.4, in: .03, out: .6, ns: [10, 2], scroll: [.25, -.6], spin: .3, c1: 0xffb08a, c2: 0xff3a1a, c3: 0x8a1414 });
      const ns = mx ? 16 : 3 + lv; for (let k = 0; k < ns; k++) later(300 + k * 130, () => { smoke(x, y, mx ? 3 : 2, { c: k < ns / 2 ? 0x3a1a18 : 0x5e5250, r: R * .3, h: (mx ? 2 : 1) + k * (mx ? .45 : .3), size: (mx ? 1.8 : 1) + k * .05, up: 1.2, spd: .4, life: mx ? 2.2 : 1.4 }); if (k < ns / 2) flames(x, y, mx ? 4 : 2, { r: R * .8, size: .8, up: 1.1, life: .9, c1: 0xff2a1a }); });
    });
  },
  shino6: o => { // FIRE BLAST: 3 circles stack up around the hero (feet -> head) while a blast-sized tube of light squeezes to a line, then a fast, swirling, flared breath fires from the hero
    const lv = Math.min(4, o.lv || 4), mx = lv >= 4, T = [0, .55, .7, .85, 2][lv], BT = o.bt || [0, .8, 1, 1.3, 2][lv];
    const hx = o.hx, hy = o.hy, dx = o.x2 - hx, dy = o.y2 - hy, Lg = Math.hypot(dx, dy) || 1, ux = dx / Lg, uy = dy / Lg, W = o.w || 1.5;
    const [ax, , az] = WP(hx, hy), [bx, , bz] = WP(o.x2, o.y2), yaw = Math.atan2(bx - ax, bz - az);
    const SN = typeof Snd !== 'undefined' ? Snd : null, snd = (n, oo) => SN && SN.sfx(n, oo);
    if (SN) { SN.duck(T + BT + .8); snd('exp_charge2', { v: mx ? .7 : .45, rate: mx ? 1.05 : 1.5, dur: T + .1 }); }
    // charge circles: Explosion-style, flat, one by one from the feet up; cut the instant it fires
    const CR = [0, .55, .65, .78, 1.3][lv], CH = mx ? [0, 1.4, 2.8] : [0, 1, 2], CS = [1, .8, .62];
    for (let i = 0; i < 3; i++) { const t0 = T * .8 * i / 3; later(t0 * 1000, () => magicCircle(hx, hy, CR * CS[i], CH[i], T - t0, 0xff2a1a, (i % 2 ? -1 : 1) * (mx ? 1.6 : 2.4), { glow: .25, disc: i === 0 ? 1 : 0, expand: 1, cut: 1 })); }
    // the breath line: leaves the hero at chest height, flares out to full width ahead
    const off = .35, lenW = Lg * 2 - off, R = W * (mx ? .95 : .55), h0 = mx ? 1 : .7, endH = R * .55, pB = PI / 2 + Math.atan2(h0 - endH, lenW), lenB = Math.hypot(lenW, h0 - endH);
    const sx = hx + ux * off, sy = hy + uy * off, wide = R * (mx ? 1.15 : 1.6), [tx0, tg0, tz0] = WP(sx, sy);
    const TG = new THREE.CylinderGeometry(1, .3, 1, 24, 1, true); TG.translate(0, .5, 0);
    const tube = (a, col) => { const m = new THREE.Mesh(TG, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      m.rotation.order = 'YXZ'; m.rotation.set(pB, yaw, 0); m.position.set(tx0, tg0 + h0, tz0); m.renderOrder = 8; m.userData.a = a; C.scene.add(m); return m; };
    const tO = tube(.2, 0xffb890), tI = tube(.5, 0xfff0dc);
    let ct = 0; C.list.push(dt => { ct += dt; const u = Math.min(1, ct / T), e = 1 - Math.pow(1 - u, 2.2), rr = Math.max(.03, wide * (1 - e));
      tO.scale.set(rr, lenB, rr); tI.scale.set(Math.max(.02, rr * .35), lenB, Math.max(.02, rr * .35));
      tO.material.opacity = tO.userData.a * (.5 + 1.5 * u); tI.material.opacity = Math.min(1, tI.userData.a * (.4 + 1.6 * Math.pow(u, 1.3)));
      if (u >= 1) { for (const m of [tO, tI]) { C.scene.remove(m); m.material.dispose(); } TG.dispose(); return false; } return true; });
    for (let i = 0; i < Math.round(T / .07); i++) later(i * 70, () => motes(hx, hy, mx ? 5 : 3, [0xffe0c0, 0xff8a4a], { r: CR * 2.2, h: .1, hr: CH[2], in: 1, spd: 1.6, up: .6, life: .4, size: .16 }));
    // FIRE
    later(T * 1000, () => {
      snd('blast_roar', { v: mx ? 1 : .55 + lv * .1, rate: mx ? .95 : 1.15, dur: BT + .1 }); if (mx) { bigHit(1); C.lines && C.lines(700); } else kick(lv * .35);
      // each layer sits in a group aimed down the line, so the mesh itself can spin around the beam's own axis (reads as a round, 3D tube)
      const layer = (rad, dur, cc, add, base, spin, scr) => { const m = mfx('flare', { mode: 1, x: sx, y: sy, h: h0, s: 1, sx: rad, sz: rad, sy: lenB, yaw, pitch: pB, dur, in: .02, out: .84, ns: [5, 5], scroll: scr, base, add, c1: cc[0], c2: cc[1], c3: cc[2], grow: u => { const p = 1 + .1 * Math.sin(u * 70); return [p, Math.min(1, u * (dur / .09)), p]; } });
        const g = new THREE.Group(); g.position.copy(m.position); g.rotation.order = 'YXZ'; g.rotation.copy(m.rotation); C.scene.add(g); g.add(m); m.position.set(0, 0, 0); m.rotation.set(0, 0, 0);
        let t = 0; C.list.push(dt => { t += dt; m.rotation.y += spin * dt; if (t >= dur) { C.scene.remove(g); return false; } return true; }); };
      layer(R * 1.12, BT + .15, [0xff9a5a, 0xd8201a, 0x80081a], 0, .3, 5, [2.5, -9]);     // dark crimson outer skin, slow swirl
      layer(R, BT + .15, [0xffd8c0, 0xff4a1a, 0xc0101e], 0, .12, -9, [-4, -15]);          // main fire, counter-swirl
      layer(R * .45, BT + .1, [0xffffff, 0xfff0c0, 0xffb060], 1, .05, 14, [3, -22]);      // white-hot core
      // ground glow under the beam
      const [mxw, , mzw] = WP(hx + ux * Lg, hy + uy * Lg), gb = flatBand([mxw, C.ground(hx + ux * Lg, hy + uy * Lg) + .08, mzw], yaw, lenW, R * 3.2, 0xff6a2a); let gt = 0;
      C.list.push(dt => { gt += dt; const u = gt / (BT + .2); gb.material.opacity = (u < .1 ? u / .1 : 1 - Math.max(0, (u - .7) / .3)) * .55; if (u >= 1) { C.scene.remove(gb); gb.material.dispose(); gb.geometry.dispose(); return false; } return true; });
      // shock rings racing down the beam
      const nr = Math.round(BT / .14); for (let k = 0; k < nr; k++) later(k * 140, () => mfx('ring', { x: sx, y: sy, h: h0, s: R * 1.25, yaw, pitch: pB - PI / 2, dur: .32, in: .05, out: .5, ns: [8, 2], scroll: [3, 0], c1: 0xffffff, c2: 0xffb070, c3: 0xff4a1a, add: 1, base: .3,
        follow: u => { const d = u * lenW; return [sx + ux * d / 2, sy + uy * d / 2, h0 + (endH - h0) * u]; }, grow: u => .35 + .9 * u }));
      const ns = Math.round(BT / .05); for (let k = 0; k < ns; k++) later(k * 50, () => streak(sx, sy, (h0 + endH) / 2, yaw, lenW, R * (mx ? 1.3 : 1.6), mx ? 3.4 : 1.8, Math.random() < .5 ? 0xffffff : 0xffb070));
      shk(mx ? 300 : 120, mx ? .016 : .004);
      const ticks = Math.round(BT / .1); for (let k = 0; k < ticks; k++) later(k * 100, () => {
        const q = Math.random(); flames(hx + ux * Lg * q, hy + uy * Lg * q, mx ? 6 : 2, { r: R * .6, h: R * .3, size: mx ? 1.5 : .8, up: 1.4, life: .6, c1: 0xff3a1a, c2: 0xff7a2a });
        const q2 = Math.random(); motes(hx + ux * Lg * q2, hy + uy * Lg * q2, mx ? 8 : 3, [0xffd080, 0xff6a2a], { r: R * .5, h: endH * .6, spd: mx ? 4 : 2.2, up: 2.4, grav: 6, life: .6, size: .14, ember: 1 });
        if (k % 2 === 0) { fireBurst(o.x2, o.y2, mx ? 2.4 : .6 + lv * .15); C.tRing(o.x2, o.y2, 0xffb070, R * (mx ? 1.2 : 1.6), { life: .3, k: 1 }); }
        if (mx && k % 3 === 0) shk(140, .01);
      });
      later(BT * 1000, () => { boomFX(o.x2, o.y2, mx ? 2.4 : .7); if (mx) smoke(o.x2, o.y2, 14, { c: 0x4a3226, r: 2.2, size: 2.2, up: 1.2, life: 2 }); });
    });
  },

  shino0: o => { // fireball: a burning orb arcs to the target, anime blast on impact
    rune(o.hx, o.hy, .9, 'fire', .9); const dur = .42;
    orb(o.hx, o.hy, .3, { dur, in: .15, out: .9, h: 1, follow: u => [o.hx + (o.x - o.hx) * u, o.hy + (o.y - o.hy) * u, 1 + Math.sin(u * PI) * .9] });
    let t = 0, acc = 0; C.list.push(dt => { t += dt; acc += dt; const u = Math.min(1, t / dur); while (acc > .02) { acc -= .02; flames(o.hx + (o.x - o.hx) * u, o.hy + (o.y - o.hy) * u, 2, { h: .8 + Math.sin(u * PI) * .9, r: .2, size: .55, life: .5, up: .3 }); } return u < 1; });
    later(dur * 1000, () => { boomFX(o.x, o.y, o.r / 1.5); fireBurst(o.x, o.y, 1.1); rune(o.x, o.y, o.r, 'fire', 1.2); shk(180, .007); }); },
  shino1: o => { // wolf claw: three fire slashes, then the road erupts in flame tongues
    const yaw = yawTo(o.hx, o.hy, o.x2, o.y2); rune(o.hx, o.hy, 1, 'fire', 1.1);
    const dx = o.x2 - o.hx, dy = o.y2 - o.hy, dl = Math.hypot(dx, dy) || 1;
    [-.3, 0, .3].forEach((r, i) => later(i * 80, () => slash(o.hx + dx / dl * (.5 + i * .35), o.hy + dy / dl * (.5 + i * .35), yaw, { s: 2.6 + i * .3, roll: r, tilt: .18, h: .5 + i * .12, dur: .45, flip: i === 1 })));
    lineDo(o.hx, o.hy, o.x2, o.y2, 9, (x, y, i) => i && later(180 + i * 55, () => { shell(x, y, .3, 1.9, { cone: 1, base: .12, dur: .9, in: .1, out: .35, scroll: [0, 2.6], ns: [3, 2], grow: u => [1, .4 + u, 1] }); shock(x, y, .6, { dur: .35 }); flames(x, y, 5, { r: .3, size: .65, up: 1.2, life: .9 }); }));
    later(500, () => shk(140, .004)); },
  shino2: o => { // fire pillar: spinning flame shell, inner tongue, burning ground ring
    const d = o.t || 5; rune(o.x, o.y, o.r, 'fire', d, { spin: 1 });
    shock(o.x, o.y, o.r * 1.4, { dur: .6 });
    shell(o.x, o.y, o.r * .6, 3.4, { dur: d, in: .05, out: .85, spin: 2.4, scroll: [.15, -1.8], ns: [7, 3] });
    shell(o.x, o.y, o.r * .34, 6, { dur: d, in: .07, out: .85, spin: -3.2, cone: 1, scroll: [0, 2.2], ns: [3, 2] });
    mfx('ring', { base: .3, x: o.x, y: o.y, h: .05, s: 2 * o.r * 1.05, pitch: -PI / 2, dur: d, in: .06, out: .85, ns: [10, 2], scroll: [.25, -.6], spin: .5 });
    for (let k = 0; k < 7; k++) { const a = k / 7 * 2 * PI, rr = o.r * .8; later(k * 60, () => shell(o.x + Math.cos(a) * rr, o.y + Math.sin(a) * rr, .28, 2.2 + Math.random(), { cone: 1, base: .1, dur: d * .95, in: .06, out: .88, scroll: [0, 2.8], ns: [3, 2], spin: 0 })); }
    const n = Math.round(d * 14); for (let i = 0; i < n; i++) later(i * 70, () => flames(o.x, o.y, 2, { r: o.r * 1.2, size: .6, up: 2, life: 1, spr: .3 }));
    for (let i = 0; i < 8; i++) later(i * 600, () => motes(o.x, o.y, 6, PAL.fire.a, { r: o.r, up: 5, spd: .8, grav: 2, ember: 1, size: .12, life: 1.2 })); shk(160, .005); },
  shino3: o => { // phoenix: a flaming bird sweeps along the line, carving fire slashes
    rune(o.hx, o.hy, 1.1, 'fire', 1.2); const dur = .9, [ax, , az] = WP(o.hx, o.hy), [bx, , bz] = WP(o.x2, o.y2);
    const body = new THREE.Group(), wl = crescentMesh(PAL.fire.b, PAL.fire.a, 2.1, 1.0, 1.7), wr = crescentMesh(PAL.fire.b, PAL.fire.a, 2.1, 1.0, 1.7); wl.position.x = -.8; wr.position.x = .8; wr.rotation.y = PI; body.add(wl); body.add(wr); body.rotation.order = 'YXZ'; C.scene.add(body);
    const yaw = Math.atan2(bx - ax, bz - az), gyaw = yawTo(o.hx, o.hy, o.x2, o.y2); let t = 0, acc = 0, sl = 0;
    const core = orb(o.hx, o.hy, .75, { dur, in: .1, out: .92, follow: u => [o.hx + (o.x2 - o.hx) * u, o.hy + (o.y2 - o.hy) * u, 1.4 + Math.sin(u * PI) * .8] });
    C.list.push(dt => { t += dt; const u = Math.min(1, t / dur); const x = ax + (bx - ax) * u, z = az + (bz - az) * u, gy = C.ground(x / 2, z / 2) + 1.4 + Math.sin(u * PI) * .8;
      body.position.set(x, gy, z); body.rotation.set(0, yaw, 0); const fl = Math.sin(t * 22) * .6; wl.rotation.set(-PI / 2 + .3, 0, PI / 2 + fl); wr.rotation.set(-PI / 2 + .3, PI, PI / 2 + fl);
      acc += dt; while (acc > .02) { acc -= .02; flames(x / 2, z / 2, 2, { h: gy - .3 - C.ground(x / 2, z / 2), r: .5, size: .85, up: .2, life: .8, spr: .4 }); }
      if (u > sl) { sl += .2; const gx = o.hx + (o.x2 - o.hx) * u, gyy = o.hy + (o.y2 - o.hy) * u; slash(gx, gyy, gyaw + PI, { s: 1.5, tilt: 1.2, roll: (sl * 10 % 2 ? .4 : -.4), h: .3, dur: .5 }); }
      if (u >= 1) { C.scene.remove(body); for (const w of [wl, wr]) { w.geometry.dispose(); w.material.dispose(); } boomFX(o.x2, o.y2, 1.4); fireBurst(o.x2, o.y2, 1.4); shk(220, .009); return false; } return true; }); },
  shino4: o => { // meteor storm: sky ring, meteors with anime impacts
    rune(o.x, o.y, o.r, 'fire', 3.4, { spin: .4, under: 1 }); motes(o.x, o.y, 30, PAL.fire.a, { r: o.r * 1.4, up: 2, spd: .3, ember: 1, size: .14, life: 2.5 });
    mfx('ring', { a: .55, base: .3, x: o.x, y: o.y, h: .05, s: 2 * o.r * 1.05, pitch: -PI / 2, dur: 3.4, in: .1, out: .8, ns: [12, 2], scroll: [.2, -.8], spin: .6 });
    (o.pts || []).forEach((p, i) => later(450 + i * 160, () => fall(p[0], p[1], 'meteor', { el: 'fire', s: 1.1 + Math.random() * .5, dur: .55, onHit: (x, y) => { boomFX(x, y, .9); flames(x, y, 8, { r: .9, size: .8, life: 1.4, up: .6 }); shk(200, .009); } }))); },

  // ===== ❄️ SHIRO =====
  shiro0: o => { rune(o.hx, o.hy, 1, 'ice', 1); const pc = []; lineDo(o.hx, o.hy, o.x2, o.y2, 12, (x, y, i) => { if (i < 1) return; for (let k = 0; k < 2; k++) pc.push({ x: x + rnd(-.35, .35), y: y + rnd(-.35, .35), delay: i * .045, h: rnd(.8, 1.6), s: rnd(.7, 1.1) }); });
    spikes(pc, 'crystal', 0xa5d8ff, 0xffffff, { glow: 1.1, hold: .8, onPop: p => { if (Math.random() < .5) shapes(p.x, p.y, 2, 0xffffff, 3, { r: .2, h: .3, hr: .5, spd: 1, vy: 1, grav: 1.5, life: .8, size: .18 }); }, onEnd: p => C.tShard(p.x, p.y, 0xd0ebff, 2, { size: .1, spd: 2, up: 3 }) }); },
  shiro1: o => { rune(o.x, o.y, o.r, 'ice', 3.2, { spin: .3 }); iceBurst(o.x, o.y, 1.4); smoke(o.x, o.y, 10, { c: 0xe7f5ff, r: o.r, size: 1, up: .3, life: 1.6 });
    const pc = (o.en || []).slice(0, 40).map(([x, y], i) => ({ x, y, delay: .1 + i * .01, h: rnd(.9, 1.3), s: rnd(1.2, 1.6) })); spikes(pc, 'crystal', 0xd0ebff, 0xffffff, { glow: 1.2, hold: (o.t || 3) - .3, tilt: .2, onEnd: p => C.tShard(p.x, p.y, 0xe7f5ff, 3, { size: .1, spd: 2.5, up: 3 }) }); },
  shiro2: o => { const dur = o.t || 6; rune(o.x, o.y, o.r, 'ice', dur, { spin: .5 }); tornado(o.x, o.y, o.r * .55, 3.5, 'ice', dur, { });
    for (let i = 0; i < dur * 20; i++) later(i * 50, () => { shapes(o.x, o.y, 3, [0xffffff, 0xd0ebff, 0xa5d8ff], 3, { r: o.r * 1.6, h: 4, hr: 2, spd: .6, wx: 1.6, vy: -2.2, vyr: .8, grav: 0, life: 1.6, size: .2 }); }); },
  shiro3: o => { rune(o.x, o.y, o.r, 'ice', 1.6); fall(o.x, o.y, 'ice', { el: 'ice', s: 2.6, dur: .55, H: 16, onHit: (x, y) => { iceBurst(x, y, 2.2); shk(240, .01); const pc = []; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28, r = o.r * rnd(.4, 1); pc.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, delay: r * .08, h: rnd(.8, 1.8), s: rnd(.8, 1.3) }); } spikes(pc, 'crystal', 0x74c0fc, 0xe7f5ff, { glow: 1, hold: .7 }); } }); },
  shiro4: o => { // absolute zero: frost spreads across the view, crystals on every enemy
    const v = o.view || { x: o.hx, y: o.hy, w: 8, h: 6 }; rune(o.hx, o.hy, 3.5, 'ice', 3.5, { spin: .25, under: 1 });
    for (let i = 0; i < 40; i++) { const x = v.x + rnd(-v.w, v.w) * .5, y = v.y + rnd(-v.h, v.h) * .5; later(rnd(0, 700), () => smoke(x, y, 2, { c: 0xe7f5ff, size: 1.2, h: .2, up: .1, life: 2 })); }
    const pc = (o.en || []).slice(0, 60).map(([x, y]) => ({ x, y, delay: .2 + Math.hypot(x - o.hx, y - o.hy) * .05, h: rnd(1, 1.5), s: rnd(1.3, 1.7) })); spikes(pc, 'crystal', 0xc5f6fa, 0xffffff, { glow: 1.3, hold: 3.3, tilt: .25, onEnd: p => iceBurst(p.x, p.y, .7) });
    for (let i = 0; i < 60; i++) later(i * 50, () => shapes(v.x + rnd(-v.w, v.w) * .5, v.y + rnd(-v.h, v.h) * .5, 1, 0xffffff, 3, { r: .1, h: 5, hr: 2, spd: .2, wx: .8, vy: -1.5, grav: 0, life: 2.4, size: .24 })); shk(300, .006); },

  // ===== 🌪️ MIKE =====
  mike0: o => { rune(o.hx, o.hy, 1, 'wind', .9); for (let i = 0; i < 3; i++) later(i * 110, () => crescentFly(o.hx, o.hy, o.x2, o.y2, 'wind', { R: 1.1 + i * .15, w: .4, arc: 2.3, dur: .5, roll: (i - 1) * .25, h: .6 + i * .15, onEnd: i === 2 ? () => windBurst(o.x2, o.y2, 1.2) : null })); },
  mike1: o => { rune(o.x, o.y, o.r, 'wind', 3.2, { spin: -1.5 }); tornado(o.x, o.y, o.r * .55, 4.5, 'wind', 3); later(2800, () => { windBurst(o.x, o.y, 1.8); shk(180, .006); }); },
  mike2: o => { rune(o.hx, o.hy, o.r, 'wind', 1, { spin: 3 }); for (let i = 0; i < 3; i++) later(i * 90, () => { C.tRing(o.hx, o.hy, i ? PAL.wind.b : PAL.wind.a, o.r * (1 + i * .25), { life: .45, k: .9 }); shapes(o.hx, o.hy, 14, [PAL.wind.b, 0xb2f2bb, 0x8ce99a], 2, { r: .4, h: .3, hr: .6, spd: 7, vy: 1, grav: .3, life: .9, size: .2 }); }); smoke(o.hx, o.hy, 8, { c: 0xe6fcf5, r: .6, size: .8, spd: 2.4, up: .2, life: .8 }); shk(160, .006); },
  mike3: o => { rune(o.x, o.y, o.r, 'wind', 2.4, { spin: 1 }); (o.pts || []).forEach((p, i) => later(250 + i * 90, () => fall(p[0], p[1], 'blade', { el: 'wind', dur: .35, H: 9, dx: 2, dz: 1, onHit: (x, y) => windBurst(x, y, .7) }))); },
  mike5: o => { // GOD TORNADO: a sky circle + a ground circle while the wind gathers; then ONE tornado tears up from the ground (bigger every level, MAX ~1.5x the castle), grinds, flings everything out
    const lv = Math.min(4, o.lv || 4), mx = lv >= 4, T = [0, .5, .6, .75, 2.2][lv], DUR = o.t || [0, 2.2, 2.6, 3, 5][lv], R = o.r || 2, H = [0, 4.5, 6, 8, 24][lv];
    const x0 = o.x, y0 = o.y, vx = o.vx || 0, vy = o.vy || 0, at = t => [x0 + vx * t, y0 + vy * t], GC = 0x2fe0a0, K = { dead: 0 }; if (o.sid) TORN[o.sid] = K; // K: the storm reaction takes this tornado over
    const SN = typeof Snd !== 'undefined' ? Snd : null, snd = (n, oo) => SN && SN.sfx(n, oo);
    if (SN) { SN.duck(T + DUR + .6); snd('wind_charge', { v: mx ? .8 : .5, rate: mx ? 1 : 1.35, dur: T + .1 }); }
    // charge: ground circle + sky circle (counter-spinning), wind and dust spiral into the eye; both circles cut the instant it starts
    magicCircle(x0, y0, R * .9, 0, T, GC, mx ? 1.6 : 2.4, { glow: .3, disc: 1, expand: 1, cut: 1 });
    magicCircle(x0, y0, R * 1.05, H, T, GC, mx ? -1.3 : -2, { glow: .3, expand: 1, cut: 1 });
    for (let i = 0; i < Math.round(T / .06); i++) later(i * 60, () => { motes(x0, y0, mx ? 6 : 3, [0xe6fcf5, 0x8ce99a], { r: R * 2.2, h: .1, hr: .6, in: 1, spd: 1.4, up: .5, life: .5, size: .2 }); if (i % 2 === 0) smoke(x0, y0, mx ? 2 : 1, { c: 0xb8ad90, r: R * 1.5, size: .6, spd: -.9, up: .3, life: .8, h: .1 }); });
    if (mx) { for (let i = 0; i < 10; i++) later(i * (T + DUR) * 80, () => { const [cx, cy] = at(i * (T + DUR) * .08 - T); smoke(cx, cy, 6, { c: 0x3a4250, r: R * 1.1, size: 3.2, spd: 1.6, up: .1, life: 2.4, h: H - 1 }); }); }
    // GO
    later(T * 1000, () => {
      snd('wind_roar', { v: mx ? 1 : .55 + lv * .1, rate: mx ? .9 : 1.15, dur: DUR + .1 }); if (mx) kick(1.3); else kick(lv * .3);
      shk(mx ? 450 : 160, mx ? .02 : .006);
      const GT = mx ? 1.8 : .5 + lv * .2, gro = tt => { const u = Math.min(1, tt / GT); return u * u * (3 - 2 * u); }; // grows from small to full over GT seconds
      const follow = k => { const [px, py] = at(k * DUR); return [px, py, 0]; };
      const body = (rw, cc, add, base, spin, scr, a) => mfx('flare', { mode: 1, K, x: x0, y: y0, h: 0, s: 1, sx: rw, sz: rw, sy: H, dur: DUR, in: .04, out: .86, ns: [4, 3], scroll: scr, base, add, a, c1: cc[0], c2: cc[1], c3: cc[2], spin, follow,
        grow: k => { const g = gro(k * DUR), w = (1 + .07 * Math.sin(k * DUR * 9)) * (.15 + .85 * g), hh = Math.min(1, k * DUR / .2) * (.2 + .8 * g); return [w, hh, w]; } });
      body(mx ? R * 2.1 : R * 1.7, [0xf0e8d0, 0xb4a688, 0x6e6450], 0, .45, 3.5, [2.2, 1.1], .7);   // dust skin
      body(mx ? R * 1.7 : R * 1.4, [0xf2fff9, 0x80f5c8, 0x1fa874], 0, .25, 6.5, [-3, 1.6], 1);      // green wind
      body(R * .64, [0xffffff, 0xdcfff2, 0xa0f0d4], 1, .1, 11, [3.5, 2.4], .9);     // white-hot eye
      tornado(x0, y0, mx ? R * 1.5 : R * 1.24, H * .98, 'wind', DUR, { path: t => at(t), gT: GT, K });          // racing spiral bands on top
      // ground: dust ring rolling out, grass and leaves torn up
      shock(x0, y0, R * 1.5, { el: 'wind', dur: .6 });
      const nt = Math.round(DUR / .12); for (let k = 0; k < nt; k++) later(k * 120, () => { if (K.dead) return; const [cx, cy] = at(k * .12);
        smoke(cx, cy, mx ? 3 : 1, { c: 0xc2b694, r: R * .5, size: mx ? 1 : .6, spd: mx ? 3 : 1.8, up: .5, life: .7, h: .1 });
        shapes(cx, cy, mx ? 4 : 2, [0x8ce99a, 0x51cf66, 0xc9a86a, 0x8a7a5a], 2, { r: R * .9, h: .2, hr: H * .5, spd: 3.2, out: 1, vy: 2.2, grav: -.3, life: 1, size: mx ? .3 : .2 });
        if (k % 4 === 0) C.tRing(cx, cy, 0xd8f5e6, R * 1.2, { life: .45, k: .5 }); if (mx && k % 4 === 0) shk(160, .01); });
      // debris orbiting up the funnel
      const nD = mx ? 46 : 10 + lv * 4, GEO = new THREE.TetrahedronGeometry(1, 0), deb = [], DC = [0x7a6a50, 0x9a8a6a, 0x5a8a4a, 0x8ce99a, 0x6a6a6a];
      for (let i = 0; i < nD; i++) { const m = new THREE.Mesh(GEO, new THREE.MeshLambertMaterial({ color: DC[i % DC.length] })); m.scale.setScalar((mx ? .22 : .12) * (.6 + Math.random())); C.scene.add(m); deb.push({ m, a: Math.random() * 6.283, h: Math.random() * H * .8, w: 4 + Math.random() * 4, up: (.8 + Math.random()) * H * .35, s: Math.random() * 6 }); }
      let t = 0; C.list.push(dt => { t += dt; const k = t / DUR, [cx, cy] = at(t), [wx, gy, wz] = WP(cx, cy), fl = k > .9 ? (k - .9) / .1 : 0;
        for (const d of deb) { d.a += d.w * dt; d.h += d.up * dt; if (d.h > H * .9) d.h = .1; const g = gro(t), rr = (.2 + .8 * d.h / H) * R * 1.6 * (.15 + .85 * g) * (1 + fl * 2.5); d.m.position.set(wx + Math.cos(d.a) * rr, gy + d.h * (.2 + .8 * g) - fl * d.h * .3, wz + Math.sin(d.a) * rr); d.m.rotation.set(d.s + t * 5, d.s * 2 + t * 4, 0); }
        if (k >= 1 || K.dead) { for (const d of deb) { C.scene.remove(d.m); d.m.material.dispose(); } GEO.dispose(); return false; } return true; });
      // MAX: lightning crackling inside the funnel
      if (mx) for (let i = 0; i < 14; i++) later(150 + i * DUR * 1000 / 15, () => { if (K.dead) return; const [cx, cy] = at(.15 + i * DUR / 15); bolt3(cx, cy, H, R); if (i % 3 === 0) snd('exp_ting', { v: .15, rate: .6 }); });
      // end: the funnel bursts and flings everything out
      later(DUR * 1000, () => { if (K.dead) { delete TORN[o.sid]; return; } delete TORN[o.sid]; const [ex, ey] = at(DUR); windBurst(ex, ey, mx ? 3.2 : 1 + lv * .3); shock(ex, ey, R * (mx ? 2.4 : 1.8), { el: 'wind', dur: .7 }); C.tRing(ex, ey, 0xffffff, R * 2.2, { life: .5, k: 1 });
        smoke(ex, ey, mx ? 18 : 6, { c: 0xc2b694, r: R * 1.4, size: mx ? 2.4 : 1.2, spd: mx ? 5 : 3, up: .6, life: 1.3, h: .2 }); shk(mx ? 400 : 140, mx ? .02 : .006); snd('wind_boom', { v: mx ? 1 : .55 }); if (mx) bigHit(1.1); else kick(lv * .4); });
    });
  },
  mike6: o => { // WIND BLADE: a wind circle under Mike while a crescent of wind forms at his side, then ONE fast 3D blade tears down the line (bigger each level). MAX "千の風刃": blades whirl around Mike, a giant blade, a fan of a thousand little ones, an X burst at the end
    const lv = Math.min(4, o.lv || 4), mx = lv >= 4, T = [0, .3, .35, .4, 1.4][lv], W = o.w || 1.5, LEN = o.len || 8, FT = o.ft || .35;
    const hx = o.hx, hy = o.hy, dx = o.x2 - hx, dy = o.y2 - hy, Lg = Math.hypot(dx, dy) || 1, ux = dx / Lg, uy = dy / Lg;
    const [ax, , az] = WP(hx, hy), [bx, , bz] = WP(o.x2, o.y2), yaw = Math.atan2(bx - ax, bz - az), GC = 0x3ff0b0;
    const SN = typeof Snd !== 'undefined' ? Snd : null, snd = (n, oo) => SN && SN.sfx(n, oo);
    if (SN) { SN.duck(T + FT + (mx ? 2 : .5)); snd('wb_charge', { v: mx ? .7 : .45, rate: mx ? .8 : 1.4, dur: T + .1 }); }
    // charge
    const CR = [0, .6, .72, .85, 1.3][lv];
    magicCircle(hx, hy, CR, 0, T, GC, mx ? 2.2 : 3.2, { glow: .3, disc: 1, expand: 1, cut: 1 });
    if (mx) magicCircle(hx, hy, CR * 1.25, 2.6, T, GC, -1.6, { glow: .3, expand: 1, cut: 1 });
    for (let i = 0; i < Math.round(T / .05); i++) later(i * 50, () => shapes(hx, hy, 1, [0x8ce99a, 0x51cf66, 0xb2f2bb], 2, { r: CR * 2, h: .2, hr: .8, spd: -1.6, out: 1, vy: .8, grav: 0, life: .4, size: .14 }));
    // the crescent forming at Mike's side (pulled back, ready to swing)
    slash(hx, hy, yaw + PI * .55, { s: .9 + lv * .25, h: .9, tilt: .5, dur: T + .05, sweep: .9, out: .7, el: 'wind', c1: 0xe6fcf5, c2: 0x63e6be, c3: 0x0ca678, core: 0xe6fff6, core2: 0x63e6be });
    if (mx) { // blades whirling around Mike during the long charge
      for (let k = 0; k < 6; k++) { const a0 = k * PI / 3; mfx('slash', { x: hx, y: hy, h: 1.4, s: 1.1, yaw: 0, pitch: -PI / 2 + .3, dur: T, in: .15, out: .85, ns: [6, 1.5], scroll: [-3, 0], el: 'wind', c1: 0xffffff, c2: 0x8ff5d0, c3: 0x12b886, add: 1,
        follow: u => { const a = a0 + u * T * 7; return [hx + Math.cos(a) * 1.4, hy + Math.sin(a) * 1.4, 1.2 + Math.sin(u * 20 + k) * .3]; } }); }
    }
    // FIRE
    later(T * 1000, () => {
      snd('wb_swing', { v: mx ? 1 : .6 + lv * .1, rate: mx ? .8 : 1.15 - lv * .05 });
      const blade = (a, len, sc, ft, hh, main) => { // one flying 3D crescent: wind body + white-hot edge + a short ghost trail + speed streaks
        const vx = Math.sin(a), vy = Math.cos(a), at = u => { const d = u * len; return [hx + vx * d, hy + vy * d, hh]; }; // game (x,y) == world (x,z)/2, so yaw a points along (sin a, cos a)
        const base = { s: sc, yaw: a - PI / 2, pitch: -PI / 2 + .3, roll: 0, dur: ft, in: 0, out: .8, ns: [6, 1.5], scroll: [-6, 0], el: 'wind', edge: .15, follow: at, grow: u => 1 + u * .15 };
        mfx('slash', { ...base, x: hx, y: hy, h: hh, c1: 0xe6fcf5, c2: 0x63e6be, c3: 0x087f5b });
        mfx('slash', { ...base, x: hx, y: hy, h: hh + .05, s: sc * .96, add: 1, a: .85, base: .25, c1: 0xffffff, c2: 0xe6fff6, c3: 0x8ff5d0, ro: 11 });
        mfx('slash', { ...base, x: hx, y: hy, h: hh - .15, s: sc * .8, pitch: -PI / 2 - .25, add: 1, a: .5, base: .3, c1: 0xffffff, c2: 0xb2f2bb, c3: 0x38d9a9, ro: 11 }); // second, tilted the other way: reads as a thick 3D blade
        if (main) { const nt = Math.max(3, Math.round(ft / .03)); for (let i = 0; i < nt; i++) later(i * ft * 1000 / nt, () => { const [px, py] = at(i / nt); mfx('slash', { ...base, follow: undefined, x: px, y: py, h: hh, s: sc * .92, dur: .16, out: .1, add: 1, a: .35, base: .35, c1: 0xffffff, c2: 0x8ff5d0, c3: 0x20c997 });
          streak(px, py, hh, yaw, sc * 2.5, sc * .6, sc * 1.4, Math.random() < .5 ? 0xffffff : 0x96f2d7); if (i % 2 === 0) shapes(px, py, mx ? 4 : 2, [0x8ce99a, 0x51cf66, 0xc9a86a], 2, { r: sc * .4, h: .1, hr: .3, spd: 3, out: 1, vy: 2.2, grav: .5, life: .7, size: .14 }); }); }
      };
      if (!mx) {
      const sc = .6 + W * .55, hh = .8; kick(lv * .3);
      blade(yaw, LEN, sc, FT, hh, 1);
      const [mxw, , mzw] = WP(hx + ux * LEN / 2, hy + uy * LEN / 2), cut = flatBand([mxw, C.ground(hx + ux * LEN / 2, hy + uy * LEN / 2) + .06, mzw], yaw, LEN * 2, .3, 0xd8fff0); let ct = 0;
      C.list.push(dt => { ct += dt; const u = ct / (FT + .9), q = Math.min(1, ct / FT), [cx2, , cz2] = WP(hx + ux * LEN * q / 2, hy + uy * LEN * q / 2); cut.scale.y = Math.max(.001, q); cut.position.set(cx2, cut.position.y, cz2); cut.material.opacity = .8 * (1 - Math.max(0, (u - .4) / .6)); if (u >= 1) { C.scene.remove(cut); cut.material.dispose(); cut.geometry.dispose(); return false; } return true; });
      const nh = 3 + lv; for (let i = 0; i < nh; i++) later((i + 1) / (nh + 1) * FT * 1000, () => { const q = (i + 1) / (nh + 1), px = hx + ux * LEN * q + (Math.random() - .5) * W * .6, py = hy + uy * LEN * q + (Math.random() - .5) * W * .6;
        for (const r of [.8, -.8]) slash(px, py, yaw + r, { s: .55, h: .7, tilt: 1.2, dur: .22, sweep: .5, out: .4, el: 'wind', c1: 0xffffff, c2: 0x96f2d7, c3: 0x12b886, core: 0xffffff, core2: 0x63e6be }); if (i % 2 === 0) snd('wb_slice', { v: .25, rate: .9 + Math.random() * .4 }); });
      shk(70, .004);
      } else { // ===== 居合 IAI: dash as wind -> a beat of stillness -> every cut lands at once -> the whole line bursts =====
        const DT = .15, PAUSE = .55, path = q => [hx + ux * LEN * q, hy + uy * LEN * q];
        // the dash: a white-hot comet of wind tears down the line, afterimages and a wind tunnel behind it
        mfx('sphere', { x: hx, y: hy, h: 1, s: 1.1, dur: DT + .05, in: 0, out: .7, ns: [4, 4], scroll: [0, -6], add: 1, c1: 0xffffff, c2: 0xe6fff6, c3: 0x63e6be, follow: u => [...path(Math.min(1, u * (DT + .05) / DT)), 1] });
        const nA = 14; for (let i = 0; i < nA; i++) later(i / nA * DT * 1000, () => { const [px, py] = path(i / nA);
          mfx('sphere', { x: px, y: py, h: 1, s: .7, sy: 1.6, dur: .55, in: 0, out: .2, ns: [3, 3], scroll: [0, -3], add: 1, a: .55, base: .2, c1: 0xffffff, c2: 0x8ff5d0, c3: 0x20c997 }); // ghost of Mike
          streak(px, py, .3 + Math.random() * 1.6, yaw, 6, W * .5, 4, Math.random() < .5 ? 0xffffff : 0x96f2d7);
          shapes(px, py, 6, [0x8ce99a, 0x51cf66, 0xc9a86a, 0x7a6a50], 2, { r: W * .5, h: .1, hr: .3, spd: 4.5, out: 1, vy: 3.5, grav: .7, life: 1.1, size: .22 });
          smoke(px, py, 3, { c: 0xc8bfa4, r: W * .45, size: 1.4, spd: 3.2, up: .4, life: 1.2, h: .1 }); });
        mfx('cyl', { x: hx, y: hy, h: 1, s: 1, sx: W * .55, sz: W * .55, sy: LEN * 2, yaw, pitch: PI / 2, dur: DT + .45, in: .02, out: .3, ns: [4, 6], scroll: [3, -18], add: 1, a: .8, base: .15, c1: 0xffffff, c2: 0x96f2d7, c3: 0x12b886,
          grow: u => { const g = Math.min(1, u * (DT + .45) / DT); return [1 - u * .7, g, 1 - u * .7]; } }); // wind tunnel
        snd('wb_swing', { v: 1, rate: .7 }); later(60, () => snd('wind_boom', { v: .5, rate: 1.6 })); shk(160, .012); kick(1.2); C.lines && C.lines(450, { n: 60 });
        // a torn trench of light scored down the line + shock rings along it
        const [mxw, , mzw] = WP(hx + ux * LEN / 2, hy + uy * LEN / 2), gy0 = C.ground(hx + ux * LEN / 2, hy + uy * LEN / 2), trench = flatBand([mxw, gy0 + .06, mzw], yaw, LEN * 2, W * .9, 0xd8fff0); let tt = 0;
        C.list.push(dt => { tt += dt; const q = Math.min(1, tt / DT), [cx2, , cz2] = WP(hx + ux * LEN * q / 2, hy + uy * LEN * q / 2); trench.scale.y = Math.max(.001, q); trench.position.set(cx2, trench.position.y, cz2);
          const fin = DT + PAUSE + .55; trench.material.opacity = tt < fin ? .55 + .25 * Math.sin(tt * 30) * (tt > DT + PAUSE ? 1 : 0) : Math.max(0, .8 * (1 - (tt - fin) / 1.6)); if (tt > fin) trench.scale.x = 1 + (tt - fin) * 1.5;
          if (tt > fin + 1.6) { C.scene.remove(trench); trench.material.dispose(); trench.geometry.dispose(); return false; } return true; });
        for (let i = 0; i < 6; i++) later(i / 6 * DT * 1000, () => { const [px, py] = path(i / 6); C.tRing(px, py, 0xe6fcf5, W * .7, { life: .4, k: .8 }); });
        // ... stillness ... then every cut lands: X cuts on every enemy that was on the line + cuts all along it, and cut scars stay on the ground
        later((DT + PAUSE) * 1000, () => {
          const pts = (o.en || []).slice(0, 40).map(([x, y]) => [x, y]); const nr = 34; for (let i = 0; i < nr; i++) { const q = Math.random(); const [px, py] = path(q); pts.push([px + (Math.random() - .5) * W * .9 * uy * 2, py - (Math.random() - .5) * W * .9 * ux * 2]); }
          pts.forEach(([px, py], i) => later(i * 9, () => { const a = yaw + (Math.random() - .5) * 2.4;
            slash(px, py, a, { s: .8 + Math.random() * .7, h: .5 + Math.random() * .6, tilt: 1 + Math.random() * .4, dur: .26, sweep: .5, out: .4, el: 'wind', c1: 0xffffff, c2: 0xb2f2bb, c3: 0x12b886, core: 0xffffff, core2: 0x63e6be });
            if (i % 2 === 0) slash(px, py, a + 1.4, { s: .7 + Math.random() * .5, h: .6, tilt: 1.1, dur: .24, sweep: .5, out: .4, el: 'wind', c1: 0xffffff, c2: 0xb2f2bb, c3: 0x12b886, core: 0xffffff, core2: 0x63e6be });
            groundCut(px, py, a, 1 + Math.random() * 1.4, 3.2); if (i % 4 === 0) snd('wb_slice', { v: .35, rate: .8 + Math.random() * .6 }); }));
          shk(220, .016); bigHit(1.2);
          // the whole line bursts
          later(550, () => { mfx('cyl', { x: hx, y: hy, h: .8, s: 1, sx: W * .75, sz: W * .75, sy: LEN * 2, yaw, pitch: PI / 2, dur: .45, in: .02, out: .25, ns: [6, 4], scroll: [6, -10], add: 1, base: .1, c1: 0xffffff, c2: 0xe6fff6, c3: 0x63e6be, grow: u => [1 + u * .8, 1, 1 + u * .8] });
            for (let i = 0; i <= 5; i++) later(i * 40, () => { const [px, py] = path(i / 5); windBurst(px, py, 2); shock(px, py, W * .9, { el: 'wind', dur: .55 }); smoke(px, py, 6, { c: 0xc8d8cc, r: W * .6, size: 1.8, spd: 4.5, up: .6, life: 1.2, h: .2 }); });
            for (const r of [.78, -.78]) slash(o.x2, o.y2, yaw + r, { s: W * 1.5, h: 1.2, tilt: 1.1, dur: .45, sweep: .25, out: .5, el: 'wind', c1: 0xffffff, c2: 0x63e6be, c3: 0x087f5b, core: 0xffffff, core2: 0x96f2d7 });
            shk(520, .026); bigHit(.8, 0); snd('wind_boom', { v: 1, rate: 1 }); snd('wb_swing', { v: .7, rate: .6 }); });
        });
      }
    });
  },
  mike4: o => { // hurricane: three tornadoes orbit the hero and sweep outwards
    rune(o.hx, o.hy, 3, 'wind', 3.6, { spin: -1, under: 1 }); for (let k = 0; k < 3; k++) tornado(o.hx, o.hy, .9, 6, 'wind', 3.4, { path: t => { const a = k * 2.094 + t * 2.4, r = .5 + t * 1.6; return [o.hx + Math.cos(a) * r, o.hy + Math.sin(a) * r * .9]; } });
    for (let i = 0; i < 50; i++) later(i * 60, () => shapes(o.hx, o.hy, 3, [PAL.wind.b, 0xb2f2bb, 0x8ce99a], 2, { r: 5, h: 1, hr: 3, spd: 2, wx: 3, vy: .5, grav: 0, life: 1.4, size: .22 })); shk(400, .007); },

  // ===== 🪨 MOKA =====
  taro0: o => { rune(o.hx, o.hy, o.r, 'stone', 1); rockBurst(o.hx, o.hy, 1.5); const pc = []; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28, r = o.r * rnd(.55, .95); pc.push({ x: o.hx + Math.cos(a) * r, y: o.hy + Math.sin(a) * r, delay: .05, h: rnd(.6, 1), s: rnd(.8, 1.1) }); } spikes(pc, 'spike', 0xa47148, 0xffe8cc, { glow: .3, hold: .45 }); shk(200, .009); },
  taro1: o => { rune(o.hx, o.hy, 1, 'stone', 1.1); const pc = []; lineDo(o.hx, o.hy, o.x2, o.y2, 10, (x, y, i) => { if (i < 1) return; pc.push({ x: x + rnd(-.2, .2), y: y + rnd(-.2, .2), delay: i * .05, h: rnd(1.1, 1.8), s: rnd(1, 1.4) }); if (i % 2) pc.push({ x: x + rnd(-.5, .5), y: y + rnd(-.5, .5), delay: i * .05 + .03, h: rnd(.6, 1), s: rnd(.7, 1) }); });
    spikes(pc, 'spike', 0x9c6b43, 0xffe8cc, { glow: .3, hold: .7, onPop: p => { smoke(p.x, p.y, 1, { c: 0xb59a7a, size: .6, h: .2, up: .3, life: .7 }); C.tShard(p.x, p.y, 0x8b5e34, 2, { size: .08, spd: 2, up: 4 }); }, onEnd: p => smoke(p.x, p.y, 1, { c: 0xb59a7a, size: .5, h: .1, up: .2, life: .6 }) }); later(300, () => shk(200, .007)); },
  taro2: o => { rune(o.hx, o.hy, o.r, 'stone', 1.8, { spin: .3 }); for (let i = 0; i < 3; i++) later(i * 280, () => { C.tRing(o.hx, o.hy, PAL.stone.b, o.r * (.6 + i * .3), { life: .5, k: .9 }); smoke(o.hx, o.hy, 10, { c: 0xb59a7a, r: o.r * (.4 + i * .3), size: 1, spd: 1.6, up: .4, life: 1.2 }); shk(260, .012); });
    const pc = []; for (let i = 0; i < 18; i++) { const a = Math.random() * 6.28, r = o.r * Math.sqrt(Math.random()); pc.push({ x: o.hx + Math.cos(a) * r, y: o.hy + Math.sin(a) * r, delay: r * .1, h: rnd(.5, 1.1), s: rnd(.9, 1.4) }); } spikes(pc, 'rock', 0x8b6a4e, 0xffe8cc, { glow: .25, hold: .9, tilt: 1.2, onPop: p => C.tShard(p.x, p.y, 0x7a5636, 3, { size: .1, spd: 2.5, up: 5 }) }); },
  taro3: o => { rune(o.x, o.y, o.r, 'stone', 2.4); (o.pts || []).forEach((p, i) => later(260 + i * 90, () => fall(p[0], p[1], 'boulder', { el: 'stone', s: rnd(.8, 1.2), dur: .5, onHit: (x, y) => { rockBurst(x, y, 1); shk(120, .006); } }))); },
  taro5: o => { // ROCK WAVE: a crack runs from Taro to the enemy and a line of stone spikes bursts out along it (bigger every level). MAX 大地の怒り: stones float up round Taro, a double-fisted slam, 8 cracks, a stone cage round the enemies, then it all shatters
    const lv = Math.min(4, o.lv || 4), mx = lv >= 4, T = [0, .45, .5, .55, 1.6][lv], GC = 0xffb84d;
    const hx = o.hx, hy = o.hy, dx = o.x2 - hx, dy = o.y2 - hy, Lg = Math.hypot(dx, dy) || 1, ux = dx / Lg, uy = dy / Lg, LEN = o.len || 7, W = o.w || 1.4;
    const [ax, , az] = WP(hx, hy), [bx, , bz] = WP(o.x2, o.y2), yaw = Math.atan2(bx - ax, bz - az);
    const SN = typeof Snd !== 'undefined' ? Snd : null, snd = (n, oo) => SN && SN.sfx(n, oo);
    if (SN) { SN.duck(T + (mx ? 3 : 1)); snd('rock_rumble', { v: mx ? .9 : .45, rate: mx ? .8 : 1.3, dur: T + .15 }); }
    const CR = [0, .6, .7, .8, 1.5][lv];
    magicCircle(hx, hy, CR, 0, T, GC, mx ? 1.2 : 2, { glow: .3, disc: 1, expand: 1, cut: 1 });
    for (let i = 0; i < Math.round(T / .08); i++) later(i * 80, () => { motes(hx, hy, 2, [0xffe8a8, 0xd9a066], { r: CR * 2.2, h: .05, hr: .2, in: 1, spd: 1.2, up: .3, life: .45, size: .16 }); if (i % 3 === 0) shk(90, mx ? .006 : .002); });
    if (mx) { // the ground gives up its stones: rocks float up round Taro while the circle charges
      magicCircle(hx, hy, CR * .62, 0, T, 0xfff0c0, -2, { glow: .4, expand: 1, cut: 1 });
      const pc = []; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; pc.push({ a, r: CR * 1.6 + Math.random() * .6, s: .25 + Math.random() * .3, ph: Math.random() * 6 }); }
      const GEO = geo('rock'), mt = toonMat(0x9c7a5b, 0xffe8cc, .6), ms = pc.map(q => { const m = new THREE.Mesh(GEO, mt); m.scale.setScalar(q.s); C.scene.add(m); return m; }); let tt = 0;
      C.list.push(dt => { tt += dt; const u = Math.min(1, tt / T), [wx, gy, wz] = WP(hx, hy);
        pc.forEach((q, i) => { const m = ms[i], a = q.a + tt * .8; m.position.set(wx + Math.cos(a) * q.r * 2, gy + .2 + u * (1.4 + Math.sin(tt * 3 + q.ph) * .3), wz + Math.sin(a) * q.r * 2); m.rotation.set(tt * 2 + q.ph, tt * 1.5, 0); });
        if (u >= 1) { ms.forEach(m => C.scene.remove(m)); mt.dispose(); pc.forEach(q => { const a = q.a + tt * .8; C.tShard(hx + Math.cos(a) * q.r, hy + Math.sin(a) * q.r, 0x8b5e34, 3, { size: .12, spd: 4, up: 3 }); }); return false; } return true; });
    }
    later(T * 1000, () => {
      if (!mx) {
        const n = 6 + lv * 2, run = .4;
        const pc = []; for (let i = 1; i <= n; i++) { const q = i / n; pc.push({ x: hx + ux * LEN * q + (Math.random() - .5) * W * .35, y: hy + uy * LEN * q + (Math.random() - .5) * W * .35, delay: q * run, h: (.9 + lv * .35) * (.8 + Math.random() * .5), s: (.8 + lv * .18) * (.8 + Math.random() * .4) }); if (i % 2) pc.push({ x: hx + ux * LEN * q + (Math.random() - .5) * W, y: hy + uy * LEN * q + (Math.random() - .5) * W, delay: q * run + .03, h: .5 + lv * .2, s: .7 }); }
        spikes(pc, 'spike', 0x9c6b43, 0xffe8cc, { glow: .35, hold: .55, tilt: .6, onPop: p => { C.tShard(p.x, p.y, 0x8b5e34, 3, { size: .1, spd: 2.6, up: 5 }); smoke(p.x, p.y, 1, { c: 0xb59a7a, size: .7, h: .1, up: .4, life: .7 }); if (Math.random() < .35) snd('rock_spike', { v: .3, rate: .9 + Math.random() * .4 }); }, onEnd: p => smoke(p.x, p.y, 1, { c: 0xb59a7a, size: .5, h: .1, up: .2, life: .6 }) });
        snd('rock_spike', { v: .6, rate: 1 }); kick(lv * .4); shk(150 + lv * 40, .004 + lv * .002);
        return;
      }
      // ===== MAX: the slam, then a line of huge spike mountains rushes at the enemy (the castle-sized mountain at the end comes from the 'mt' event) =====
      snd('rock_boom', { v: .8, rate: 1 }); kick(1); shk(380, .016); shock(hx, hy, 2.4, { c1: 0xffffff, c2: 0xffd27a, c3: 0xb07a3a, dur: .5 }); rockBurst(hx, hy, 1.8);
      const L2 = Math.hypot(o.x2 - hx, o.y2 - hy), N = 18, run = .6, pc = [];
      for (let i = 1; i <= N; i++) { const q = i / N, bx2 = hx + ux * L2 * q, by2 = hy + uy * L2 * q;
        for (let k = 0; k < 3; k++) { const sd = (k - 1) * W * .45 + (Math.random() - .5) * .4; pc.push({ x: bx2 - uy * sd, y: by2 + ux * sd, delay: q * run + k * .02, h: (k === 1 ? 4.2 : 2.8) * (.8 + Math.random() * .4) * (.7 + q * .4), s: (k === 1 ? 2.8 : 2) * (.85 + Math.random() * .3) }); } }
      spikes(pc, 'spike', 0x8b5e34, 0xffc078, { glow: .4, hold: .75, tilt: .45, onPop: p => { C.tShard(p.x, p.y, 0x7a5636, 4, { size: .16, spd: 4, up: 7 }); smoke(p.x, p.y, 2, { c: 0xb59a7a, size: 1.4, h: .1, up: .5, life: 1, spd: 1.5 }); if (Math.random() < .2) { snd('rock_spike', { v: .5, rate: .75 + Math.random() * .3 }); shk(120, .01); } },
        onEnd: p => smoke(p.x, p.y, 1, { c: 0xb59a7a, size: 1, h: .1, up: .2, life: .8 }) });
    });
  },
  taro6: o => { // METEOR ROCK: a boulder forms in a sky circle and smashes down in a blaze (enemies hit turn to stone). MAX 天星: a mountain of stone with a burning gold rune falls from the heavens, crater + spike ring, then the petrified shatter
    if ((o.lv || 4) >= 4) return SPELLS.taroten(o); // MAX = 天割り
    const lv = Math.min(4, o.lv || 4), mx = lv >= 4, T = [0, .9, 1, 1.1, 3][lv], R = o.r || 2, x = o.x, y = o.y, GC = 0xffc94d;
    const SN = typeof Snd !== 'undefined' ? Snd : null, snd = (n, oo) => SN && SN.sfx(n, oo);
    const H = mx ? 26 : 8 + lv, FD = mx ? 1.15 : .38, S = mx ? 5.2 : .75 + lv * .35, DX = mx ? 7 : 2.4, DZ = mx ? 4 : 1.4;
    if (SN) { SN.duck(T + (mx ? 3.2 : 1)); snd('rock_rumble', { v: mx ? .8 : .35, rate: mx ? .7 : 1.4, dur: T - FD + .2 }); later(Math.max(0, T - FD) * 1000, () => snd('meteor_fall', { v: mx ? 1 : .55, rate: mx ? .85 : 1.3, dur: FD + .15 })); }
    magicCircle(x, y, R * .9, 0, T, GC, mx ? .9 : 1.8, { glow: .3, disc: 1, expand: 1, cut: 1 });
    magicCircle(x, y, mx ? R * .85 : R * .6, mx ? H * .55 : H * .8, T - FD + .15, GC, mx ? -.7 : -1.6, { glow: .4, expand: 1, cut: 1 });
    if (mx) { for (let i = 0; i < 6; i++) later(i * 300, () => { const a = Math.random() * 6.283, r = R * Math.random() * .8; beamPillar(x + Math.cos(a) * r, y + Math.sin(a) * r, .12, H * .55, GC, .6, { a: .7, k: 1.2 }); }); // gold light shafts point at the landing zone
      smoke(x, y, 10, { c: 0x3a3430, r: R * 1.4, size: 3.4, spd: .6, up: .05, life: T, h: H * .55 }); }
    // the fall: a spinning boulder with a burning trail of fire + smoke (and a gold rune glow on MAX)
    later(Math.max(0, T - FD) * 1000, () => {
      const [wx, gy, wz] = WP(x, y), sx = wx - DX, sz = wz - DZ, pos = u => { const e = u * u; const px = sx + (wx - sx) * e, pz = sz + (wz - sz) * e; return [px / 2, pz / 2, gy + H * (1 - e)]; };
      fall(x, y, 'boulder', { el: 'stone', s: S, dur: FD, H, dx: DX, dz: DZ });
      orb(x, y, S * .62, { dur: FD, in: .05, out: .97, base: .1, c1: 0xffffff, c2: mx ? 0xffe066 : 0xffc078, c3: 0xff7a1a, follow: u => { const [px, py, hh] = pos(u); return [px, py, hh - C.ground(px, py)]; } });
      let t = 0; C.list.push(dt => { t += dt; const u = Math.min(1, t / FD), [px, py, hh] = pos(u), g = hh - C.ground(px, py);
        flames(px, py, mx ? 10 : 3, { r: S * .4, h: g, hr: S * .3, size: mx ? 2.4 : .7, up: .6, spr: 1.4, life: mx ? .9 : .5, c1: 0xff5a1a, c2: 0xffb030 });
        smoke(px, py, mx ? 3 : 1, { c: 0x4a3c34, r: S * .4, size: mx ? 3 : .9, spd: .4, up: .3, life: mx ? 1.6 : .8, h: g });
        if (u >= 1) return false; return true; });
    });
    // IMPACT
    later(T * 1000, () => {
      snd('rock_boom', { v: mx ? 1 : .5 + lv * .12, rate: mx ? .8 : 1.25 - lv * .08 });
      if (mx) bigHit(1.5); else if (lv >= 3) bigHit(.35, 0); else kick(lv * .45);
      shk(mx ? 650 : 160 + lv * 50, mx ? .03 : .006 + lv * .002);
      rockBurst(x, y, mx ? 3.4 : .9 + lv * .35); flames(x, y, mx ? 40 : 10, { r: R * .5, size: mx ? 1.6 : .7, up: 1.4, spr: 3, life: .8, c1: 0xff5a1a, c2: 0xffb030 });
      for (let i = 0; i < (mx ? 3 : 1); i++) later(i * 110, () => shock(x, y, R * (1 + i * .45), { c1: 0xffffff, c2: mx ? 0xffe066 : 0xffd27a, c3: 0xb07a3a, dur: .6 }));
      C.tRing(x, y, 0xffe8a8, R * 1.3, { life: .45, k: 1 }); smoke(x, y, mx ? 20 : 6, { c: 0xb59a7a, r: R * .8, size: mx ? 2.6 : 1.2, spd: mx ? 5 : 2.6, up: .5, life: 1.4, h: .2 });
      if (mx) { const pc = []; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, r = R * (.75 + Math.random() * .35); pc.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, delay: .05 + r * .03, h: 2 + Math.random() * 1.4, s: 1.4 + Math.random() * .5 }); }
        spikes(pc, 'spike', 0x8b5e34, 0xffc078, { glow: .45, hold: 1.4, tilt: .9, onPop: p => C.tShard(p.x, p.y, 0x7a5636, 3, { size: .14, spd: 3, up: 6 }) });
        beamPillar(x, y, R * .5, 14, GC, .7, { a: .8, k: 1.3 });
        // the petrified shatter
        later(((o.pet || 2.4) - .2) * 1000, () => { snd('rock_spike', { v: 1, rate: .75 }); kick(1.1); shk(380, .016); for (let i = 0; i < 12; i++) { const a = Math.random() * 6.283, r = R * Math.sqrt(Math.random()); rockBurst(x + Math.cos(a) * r, y + Math.sin(a) * r, 1.1); } shock(x, y, R * 1.2, { c1: 0xffffff, c2: 0xd9c8b0, c3: 0x8b6a4e, dur: .5 }); });
      }
    });
  },
  taroten: o => { // MAX 天割り: the sky goes dark, a golden rift tears open above the enemies, a rune-lit mountain slowly pushes out of it, then SLAMS down — crater, gold fissures, spike ring — and stays as a barrier
    const x = o.x, y = o.y, R = o.r || 4.6, T = o.dl || 1.8, GC = 0xffc94d, HC = 14, DZ = 3, S1 = 1.3, [wx, gy, wz] = WP(x, y);
    const SN = typeof Snd !== 'undefined' ? Snd : null, snd = (n, oo) => SN && SN.sfx(n, oo);
    window.__pull && window.__pull(.4, 350, T * 1000 - 150, 750); // the camera pulls back so the whole drop from the sky fits on screen
    const tE = .5, tS = T - .42; // emerge from the rift / start of the slam
    const EV = [], at = (ms, fn) => EV.push([tt + ms / 1000, fn]); let tt = 0; // one dt-driven timeline (stays in sync with hit-stop & slow-mo)
    C.list.push(dt => { tt += dt; for (let i = EV.length - 1; i >= 0; i--) if (tt >= EV[i][0]) { const f = EV[i][1]; EV.splice(i, 1); f(); } return EV.length > 0 || tt < 6; });
    if (SN) { SN.duck(T + 3.4); snd('rock_rumble', { v: .9, rate: .6, dur: T + .3 }); at(120, () => snd('exp_charge2', { v: .55, rate: .55, dur: 1.1 })); at(tS * 1000, () => snd('meteor_fall', { v: 1, rate: .7, dur: .5 })); }
    // 1) the world dims (cinematic ult darkness; spell FX stay bright on top)
    const dim = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshBasicMaterial({ color: 0x0a0618, transparent: true, opacity: 0, depthWrite: false, depthTest: false }));
    dim.rotation.x = -PI / 2; dim.position.set(wx, gy + .3, wz); dim.renderOrder = 1; C.scene.add(dim); let td = 0;
    C.list.push(dt => { td += dt; const a = td < .3 ? td / .3 : td < T + .1 ? 1 : Math.max(0, 1 - (td - T - .1) / .7); dim.material.opacity = .74 * a;
      if (td > T + .9) { C.scene.remove(dim); dim.geometry.dispose(); dim.material.dispose(); return false; } return true; });
    // 2) ground target: a gold rune circle + a growing shadow where the mountain will land
    magicCircle(x, y, R * .75, 0, T + .2, 0x9a5c14, .8, { glow: .05, expand: 1, cut: 1 });
    const sh = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthWrite: false }));
    sh.rotation.x = -PI / 2; sh.position.set(wx, gy + .08, wz); sh.renderOrder = 6; C.scene.add(sh); let ts = 0;
    C.list.push(dt => { ts += dt; const u = Math.min(1, ts / T), s = R * 1.6 * (.25 + .75 * u * u); sh.scale.set(s, s, 1); sh.material.opacity = .55 * u;
      if (ts >= T) { C.scene.remove(sh); sh.geometry.dispose(); sh.material.dispose(); return false; } return true; });
    // 3) the rift: a huge camera-facing tear high in the sky (dark void + gold crack glow), opening from a line
    const rift = riftMesh(), [vo, gl] = rift.children; rift.position.set(wx, gy + HC, wz + DZ); C.scene.add(rift); let tr = 0;
    C.list.push(dt => { tr += dt; const op = Math.min(1, tr / .35), cl = tr > T + .2 ? Math.max(0, 1 - (tr - T - .2) / .5) : 1, w = 20 * (.15 + .85 * (1 - Math.pow(1 - op, 3))), h = 11 * Math.min(1, Math.max(.04, (tr - .15) / .5)) * cl;
      rift.scale.set(w, Math.max(.01, h), 1); vo.material.opacity = .95 * cl; gl.material.opacity = (.75 + .25 * Math.sin(tr * 30)) * cl; rift.position.x = wx + (tr < T ? (Math.random() - .5) * .2 : 0);
      if (cl <= 0) { C.scene.remove(rift); for (const q of [vo, gl]) { q.geometry.dispose(); q.material.dispose(); } return false; } return true; });
    at(150, () => { shk(T * 1000, .006); for (let i = 0; i < 7; i++) at(i * 190, () => skyBolt(wx + rnd(-8, 8), gy + HC + rnd(-2, 2), wz + DZ + rnd(-1, 1), wx + rnd(-R, R) * 1.2, gy, wz + rnd(-R, R) * 1.2)); });
    for (let i = 0; i < 5; i++) at(200 + i * 280, () => { const a = Math.random() * 6.283, r = R * Math.random() * .9; beamPillar(x + Math.cos(a) * r, y + Math.sin(a) * r, .12, HC, GC, .5, { a: .55, k: 1.1 }); });
    // rock crumbs pour out of the rift while it opens
    let tc = 0, acc = 0; C.list.push(dt => { tc += dt; acc += dt; while (acc > .04) { acc -= .04; C.tShard(x + rnd(-4, 4), y + DZ / 2 + rnd(-.8, .8), 0x6e5440, 1, { size: .26, spd: .6, up: -2, y0: HC }); } return tc < tS; });
    // 4) the sky-boulder: grows out of the rift (rune veins blazing gold), then drops the whole way down and SLAMS
    const M = mkMeteor(), { grp, mats } = M, mat = mats[0]; grp.scale.setScalar(.001); C.scene.add(grp);
    const P0 = [wx, gy + HC - .5, wz + DZ], P1 = [wx, gy + HC - 3, wz + DZ * .92];
    let tm = 0, landed = false, acc2 = 0;
    C.list.push(dt => { tm += dt; let p = P0, sc = .001;
      if (tm >= tE && tm < tS) { const u = (tm - tE) / (tS - tE), e = 1 - Math.pow(1 - u, 3); sc = S1 * (.1 + .35 * e); p = [P0[0], P0[1] + (P1[1] - P0[1]) * e - sc * 2.5, P0[2] + (P1[2] - P0[2]) * e]; grp.rotation.set(Math.sin(tm * 30) * .02, tm * .6, 0); mat.uniforms.uHeat.value = .6 + .4 * Math.sin(tm * 14); }
      else if (tm >= tS) { const u = Math.min(1, (tm - tS) / (T - tS)), e = u * u * u; sc = S1 * (.45 + .55 * u); const b0 = P1[1] - S1 * .45 * 2.5; p = [P1[0], b0 + (gy - b0) * e, P1[2] + (wz - P1[2]) * e]; grp.rotation.x = -(1 - u) * .5; grp.rotation.y += dt * 2; mat.uniforms.uHeat.value = 1.3;
        acc2 += dt; while (acc2 > .016) { acc2 -= .016; const px = p[0] / 2, py = p[2] / 2, hh = p[1] - C.ground(px, py); flames(px + rnd(-1.2, 1.2), py + rnd(-1, 1), 4, { r: 1.4, h: hh + 2.5, hr: 2.5, size: 2.6, up: 3, spr: .8, life: .5, c1: 0xff5a1a, c2: 0xffc94d }); smoke(px + rnd(-1.5, 1.5), py, 2, { c: 0x4a3c34, r: 1.6, size: 3, spd: .2, up: 2.4, life: 1, h: hh + 4 }); } }
      grp.scale.setScalar(sc); grp.position.set(p[0], p[1], p[2]);
      if (tm >= T && !landed) { landed = true; grp.position.set(wx, gy - .35 * S1, wz); grp.rotation.set(0, grp.rotation.y, 0); grp.scale.setScalar(S1); DROPMT.push({ x, y, grp, mats });
        let th = 0; C.list.push(dt2 => { th += dt2; mat.uniforms.uHeat.value = Math.max(.25, 1.3 - th * .5); return th < 2; }); // the veins cool to a soft glow
        at(700, () => { const i = DROPMT.findIndex(d => d.grp === grp); if (i >= 0) { DROPMT.splice(i, 1); sinkMount(M, x, y); } }); // no road cell to hold it (no barrier) → it crumbles away
        return false; } return true; });
    at(tS * 1000, () => { C.lines && C.lines(520, { col: '255,214,140', n: 60 }); kick(.8); });
    // 5) IMPACT
    at(T * 1000, () => {
      snd('rock_boom', { v: 1, rate: .65 }); snd('exp_boom', { v: .7, rate: .6 }); at(90, () => snd('rock_spike', { v: .8, rate: .6 }));
      bigHit(1.8); shk(800, .036); kick(1.6);
      for (let i = 0; i < 4; i++) at(i * 100, () => shock(x, y, R * (.9 + i * .45), { c1: 0xffffff, c2: i % 2 ? 0xffe066 : 0xffc078, c3: 0x8b5e34, dur: .7 }));
      C.tRing(x, y, 0xfff0c0, R * 1.6, { life: .5, k: 1.2 }); dome(x, y, R * 1.6, 0xffb84d, .35, { a: .3 });
      rockBurst(x, y, 4); C.tShard(x, y, 0x7a5636, 40, { size: .3, spd: 9, up: 12 }); flames(x, y, 50, { r: R * .6, size: 1.8, up: 1.6, spr: 4, life: .9, c1: 0xff5a1a, c2: 0xffc94d });
      smoke(x, y, 36, { c: 0xb59a7a, r: R * .7, size: 3, spd: 7, up: .4, life: 1.8, h: .3 }); // the dust wall racing outward
      const cra = new THREE.Mesh(new THREE.CircleGeometry(R * 2.1, 48), new THREE.MeshBasicMaterial({ color: 0x1a120c, transparent: true, opacity: .6, depthWrite: false })); cra.rotation.x = -PI / 2; cra.position.set(wx, gy + .06, wz); cra.renderOrder = 5; C.scene.add(cra); let tcr = 0; // the scorched crater
      C.list.push(dt => { tcr += dt; cra.material.opacity = .6 * Math.max(0, 1 - Math.max(0, tcr - 2.5) / 1.5); if (tcr > 4) { C.scene.remove(cra); cra.geometry.dispose(); cra.material.dispose(); return false; } return true; });
      for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + rnd(-.15, .15), r = R * rnd(.8, 1.1); rockBurst(x + Math.cos(a) * r, y + Math.sin(a) * r, rnd(1.2, 1.8)); } // the crater rim blown outward
      beamPillar(x, y, R * .45, 16, GC, .6, { a: .55, k: 1.1 });
      C.tShard(x, y, 0x5a4636, 30, { size: .45, spd: 11, up: 9 }); // big boulder chunks flung out
      at(((o.pet || 2.4) - .2) * 1000, () => { snd('rock_spike', { v: 1, rate: .75 }); kick(1.1); shk(380, .016); for (let i = 0; i < 14; i++) { const a = Math.random() * 6.283, r = R * Math.sqrt(Math.random()) * 1.1; rockBurst(x + Math.cos(a) * r, y + Math.sin(a) * r, 1.2); } shock(x, y, R * 1.3, { c1: 0xffffff, c2: 0xd9c8b0, c3: 0x8b6a4e, dur: .5 }); });
    });
  },
  // ===================== ❄️ SHIRO (v69) =====================
  shiro5: o => { // 氷鏡: six thick ice mirrors with Shiro's reflection rise round the target; each cut cracks its mirror; then all six burst like glass. MAX 千年氷華: magic circle → the lotus grows stage by stage → PERFECT: a half-map ice shockwave freezes everything; the lotus stays 30 s as a barrier
    const x = o.x, y = o.y, R = o.r || 2, mx = (o.lv || 1) >= 4, at = timeline(), [wx, gy, wz] = WP(x, y), IC = PAL.ice;
    if (!mx) { const DL = o.dl || .5; rune(x, y, R * .9, 'ice', DL + 1.2, { spin: .4 }); sfx('ice_freeze', { v: .5, rate: 1.3 }); sfx('ice_chime', { v: .35, rate: 1.4 });
      if (!MIRT) { MIRT = new THREE.TextureLoader().load('c_shiro.webp'); MIRT.colorSpace = THREE.SRGBColorSpace; }
      const ms = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .3, m = mirrorPane2(1.5, 2.6); m.position.set(wx + Math.cos(a) * R * 1.9, gy, wz + Math.sin(a) * R * 1.9); m.rotation.y = Math.atan2(Math.cos(a), Math.sin(a)); C.scene.add(m); ms.push({ m, a });
        anim([m], DL + 1.15, (t, u) => { const k = Math.min(1, Math.max(0, (t - i * .05) / .2)); m.position.y = gy + 1.3 * k - .1; m.scale.set(1, Math.max(.01, k), 1); m.material.uniforms.uA.value = k; m.material.uniforms.uT.value = t; }); }
      ms.forEach(({ a, m }, i) => at((DL + i * .13) * 1000, () => { const ax = x + Math.cos(a) * R * .95, ay = y + Math.sin(a) * R * .95, bx = x - Math.cos(a) * R * .95, by = y - Math.sin(a) * R * .95, yaw = yawTo(ax, ay, bx, by);
        m.material.uniforms.uCrack.value = .45; ms[(i + 3) % 6].m.material.uniforms.uCrack.value += .2;
        slash(x, y, yaw, { s: R * 1.8, h: .9, el: 'ice', c1: 0xffffff, c2: IC.b, c3: IC.c, dur: .3, tilt: .1 }); streak(ax, ay, .9, yaw, R * 3.8, .2, 1.2, 0xe7f8ff); C.tStar(ax, ay, 0xffffff, .6, { h: 1.3, life: .15 });
        sfx('wb_slice', { v: .3, rate: 1.9 + i * .05 }); sfx('ice_crack', { v: .35, rate: 1.2 + i * .05 }); (o.en || []).forEach(([ex, ey]) => { if (Math.random() < .5) C.tSparks(ex, ey, IC.b, 3, { spd: 3, size: .12 }); }); }));
      at((DL + .85) * 1000, () => { sfx('ice_shatter', { v: .7 }); kick(.4); ms.forEach(({ a, m }) => { m.material.uniforms.uCrack.value = 1; const px = x + Math.cos(a) * R * .95, py = y + Math.sin(a) * R * .95; iceBurst(px, py, .9); C.tShard(px, py, 0xe7f8ff, 12, { size: .2, spd: 4, up: 5, y0: 1.3 }); }); (o.en || []).forEach(([ex, ey]) => iceBurst(ex, ey, .7)); });
      return; }
    // ---- MAX 千年氷華 ----
    const DL = o.dl || 2.6, FZ = o.frz || 1.8, R2 = o.R2 || 12, EN = (o.en || []).slice(0, 60), TOT = DL + 1.6;
    dimSky(x, y, 0x041a33, .55, .4, DL - .1, .9); window.__pull && window.__pull(.38, 500, DL * 1000 + 700, 900); SN2() && SN2().duck(DL + 2.5);
    sfx('aurora_pad', { v: .55, rate: 1.15 }); sfx('ice_freeze', { v: .6, rate: .7 });
    rune(x, y, R * 1.15, 'ice', DL + .3, { spin: .3, k: 1.3 }); magicCircle(x, y, R * .95, .05, DL + .1, 0x9be7ff, .5, { glow: .25, expand: 1, cut: 1 }); magicCircle(x, y, R * .55, .1, DL + .1, 0xd8f4ff, -1.1, { glow: .3, expand: 1, cut: 1 });
    // the lotus: crystal petals in three rings round a glowing bud; each stage opens one ring with a chime, and the whole flower grows a size
    const L = new THREE.Group(); L.position.set(wx, gy, wz); C.scene.add(L); const pm = iceMat(1), pm2 = iceMat(1); pm2.uniforms.uGlow.value = .6; const petals = [], STG = [.25, .85, 1.4, 1.95], SCL = [.36, .56, .74, .95];
    const ring = (k, n, len, open, off, mat) => { for (let i = 0; i < n; i++) { const pv = new THREE.Group(); pv.userData.pv = 1; pv.rotation.y = i / n * 6.283 + off; const p = new THREE.Mesh(crystalPetalGeo(), mat); p.scale.setScalar(len); p.renderOrder = 9; pv.add(p); L.add(pv); petals.push({ pv, k, open, yaw: pv.rotation.y }); } };
    ring(1, 12, R * .78, 1.2, 0, pm); ring(2, 9, R * .6, .8, .3, pm2); ring(3, 7, R * .42, .4, .1, pm);
    const bud = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), pm2); bud.scale.set(.9, 1.8, .9); bud.position.y = 1.4; L.add(bud);
    const core = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), glowAdd(0xbfefff, .85)); core.position.y = 1.4; L.add(core);
    STG.forEach((ts, k) => at(ts * 1000, () => { sfx('ice_chime', { v: .55 + k * .12, rate: 1 + k * .26 }); shock(x, y, R * (.6 + k * .25), { c1: 0xffffff, c2: 0xbfefff, c3: 0x4dabf7, dur: .45 }); C.tRing(x, y, 0xd8f4ff, R * (.7 + k * .3), { life: .4 }); kick(.25 + k * .1);
      shapes(x, y, 14 + k * 6, [0xffffff, 0xd0ebff], 3, { r: R * .5, h: .5, hr: 2, spd: 1.5, out: 1, vy: 2, grav: .2, life: 1.2, size: .22 }); }));
    at((DL - .55) * 1000, () => { sfx('exp_charge2', { v: .35, rate: 1.8, dur: .5 }); for (let i = 0; i < 40; i++) motes(x + rnd(-R2, R2) * .4, y + rnd(-R2, R2) * .3, 1, 0xd8f4ff, { h: rnd(.3, 3), r: .2, in: 1, spd: 2.5, up: .4, life: .5, size: .3 }); }); // the cold gathers in — a held breath
    let tl = 0, live = true, perf = false; C.list.push(dt => { tl += dt; if (!live) return false; let sc = SCL[0] * Math.min(1, tl / .4);
      for (let k = 1; k < 4; k++) if (tl > STG[k]) sc = SCL[k - 1] + (SCL[k] - SCL[k - 1]) * Math.min(1, (tl - STG[k]) / .3);
      if (!perf) L.scale.setScalar(Math.max(.001, sc)); bud.rotation.y += dt * 1.5; core.scale.setScalar(.5 + .25 * Math.sin(tl * 8) + (perf ? 0 : tl * .25)); core.material.opacity = perf ? Math.max(.25, .85 - (tl - DL) * .5) : .85;
      petals.forEach(q => { const ts = STG[q.k], u = Math.min(1, Math.max(0, (tl - ts) / .45)), e = u < 1 ? 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2) : 1; q.pv.rotation.set(q.open * e + Math.sin(tl * 2 + q.yaw) * .03, q.yaw + tl * .12, 0, 'YXZ'); });
      if (Math.random() < .7) shapes(x, y, 2, [0xffffff, 0xd0ebff], 3, { r: R * 1.4, h: 5, hr: 3, spd: .4, vy: -1.2, grav: .2, life: 1.8, size: .2 });
      return true; });
    at(DL * 1000, () => { // PERFECT: the flower is complete — a white flash and an ice shockwave rolls across half the map, freezing everything it passes
      perf = true; sfx('ice_boom', { v: 1 }); sfx('ice_chime', { v: 1, rate: .75 }); sfx('ice_freeze', { v: .9, rate: .9 }); bigHit(1.6); shk(700, .03); kick(1.5); C.lines && C.lines(600, { col: '210,245,255', n: 80 });
      dimSky(x, y, 0xffffff, .55, .02, .06, .35); pm.uniforms.uHot.value = .6; pm2.uniforms.uHot.value = .8; beamPillar(x, y, R * .4, 16, 0xe7f8ff, .8, { a: .85, k: 1.3 });
      const W2 = R2 * 2, ringM = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 96), new THREE.MeshBasicMaterial({ color: 0xe7f8ff, transparent: true, opacity: .9, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false })); ringM.rotation.x = -PI / 2; ringM.position.set(wx, gy + .15, wz); ringM.renderOrder = 12; C.scene.add(ringM);
      const fr = new THREE.Mesh(new THREE.CircleGeometry(1, 96), new THREE.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: .3, depthWrite: false })); fr.rotation.x = -PI / 2; fr.position.set(wx, gy + .07, wz); fr.renderOrder = 5; C.scene.add(fr);
      anim([ringM], .8, (t, u) => { const e = 1 - Math.pow(1 - u, 2.5); ringM.scale.setScalar(R * 2 + (W2 - R * 2) * e); ringM.material.opacity = .95 * (1 - u * .7); });
      anim([fr], FZ + 2.2, (t, u) => { const e = 1 - Math.pow(1 - Math.min(1, t / .8), 2.5); fr.scale.setScalar(R * 2 + (W2 - R * 2) * e); fr.material.opacity = .3 * (t > FZ + 1.2 ? Math.max(0, 1 - (t - FZ - 1.2) / 1) : 1); });
      for (let i = 0; i < 3; i++) at(i * 90, () => shock(x, y, R * (1 + i * .45), { c1: 0xffffff, c2: 0xbfefff, c3: 0x4dabf7, dur: .6 }));
      EN.forEach(([ex, ey]) => { const d = Math.hypot(ex - x, ey - y), dl = Math.min(.8, d / R2 * .8) * 1000; at(dl, () => { crystalsAt([[ex, ey]], 0xbfe9ff, 0xffffff, FZ - .1, 1.15); C.tStar(ex, ey, 0xffffff, .6, { h: 1, life: .18 }); if (Math.random() < .3) sfx('ice_crack', { v: .25, rate: 1.3 + Math.random() * .5 }); }); });
      for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; at(i * 15, () => shapes(x + Math.cos(a) * R, y + Math.sin(a) * R, 4, [0xffffff, 0xd8f4ff], 3, { r: .5, h: .3, hr: .5, spd: 7, out: 1, vy: 1, grav: .3, life: 1.2, size: .3 })); }
      // the lotus stays: hand it to the barrier (taromt drop), or shatter if the game made no barrier
      live = false; L.scale.setScalar(SCL[3]); const M = { grp: L, mats: [pm, pm2], lotus: 1 }; DROPMT.push({ x, y, ...M });
      let tg = 0; C.list.push(dt => { tg += dt; core.scale.setScalar(.6 + .15 * Math.sin(tg * 6)); bud.rotation.y += dt; petals.forEach(q => { q.pv.rotation.y += dt * .05; }); return !!L.parent && tg < 40; });
      at(900, () => { const i = DROPMT.findIndex(d => d.grp === L); if (i >= 0) { DROPMT.splice(i, 1); lotusShatter(M, x, y); } });
    });
  },
  shiro6: o => { // 狐火: little ice foxes (the Fox model, running) dash out and bite. MAX 九尾氷神: a summoning chant (talismans, circle, nine fires), the nine-tailed ice fox bursts out and fights for 15 s
    const mx = (o.lv || 1) >= 4, at = timeline(), IC = PAL.ice;
    if (!mx) { const hx = o.hx, hy = o.hy; rune(hx, hy, 1, 'ice', .8, { spin: 2 }); sfx('ofuda', { v: .35, rate: 1.4 }); sfx('ice_chime', { v: .3, rate: 1.6 });
      (o.pts || []).forEach(([ex, ey, tt], i) => { const T0 = .08 + i * .1, dur = Math.max(.3, (tt || .7) - T0); at(T0 * 1000, () => { const [ax, ag, az] = WP(hx + rnd(-.3, .3), hy + .2), [bx, bg, bz] = WP(ex, ey), side = (i % 2 ? 1 : -1) * rnd(.8, 1.6);
        const F = makeFox(.012, false); if (F) { F.play('Run', 1.8); C.scene.add(F.root); } const hd = F ? null : new THREE.Mesh(new THREE.SphereGeometry(.28, 14, 10), spiritMat(0x9fdcff)); if (hd) C.scene.add(hd);
        let t = 0, px0 = ax, pz0 = az; C.list.push(dt => { t += dt; const u = Math.min(1, t / dur), e = u * u * (3 - 2 * u), nx = ax + (bx - ax) * e - (bz - az) / (Math.hypot(bx - ax, bz - az) || 1) * Math.sin(u * PI) * side, nz = az + (bz - az) * e + (bx - ax) / (Math.hypot(bx - ax, bz - az) || 1) * Math.sin(u * PI) * side, ny = ag + (bg - ag) * e + Math.sin(u * PI) * .6;
          const obj = F ? F.root : hd; obj.position.set(nx, ny, nz); if (F) { obj.rotation.y = Math.atan2(nx - px0, nz - pz0); F.mixer.update(dt); F.mat.opacity = .93 * (u > .9 ? (1 - u) * 10 : 1); } px0 = nx; pz0 = nz;
          const lx = nx / 2, lz = nz / 2; flames(lx, lz, 2, { h: ny - C.ground(lx, lz) + .3, hr: .1, r: .15, size: .5, up: .3, spr: .2, life: .4, c1: 0x74c0fc, c2: 0xd0f4ff });
          if (u >= 1) { iceBurst(ex, ey, 1); C.tStar(ex, ey, 0xd0f4ff, .7, { h: .6, life: .2 }); shock(ex, ey, .8, { c1: 0xffffff, c2: IC.b, c3: IC.c, dur: .35 }); sfx('ice_bite', { v: .4, rate: 1.2 + Math.random() * .3 });
            if (F) disposeFox(F); else { C.scene.remove(hd); hd.geometry.dispose(); hd.material.dispose(); } return false; } return true; }); }); });
      return; }
    // ---- MAX 九尾氷神 ----
    const hx = o.hx, hy = o.hy, x = o.x ?? hx, y = o.y ?? hy + .6, DL = o.dl || 2.2, sid = o.sid, LIFE = (o.life || 15) + DL, [wx, gy, wz] = WP(x, y);
    if (o.p === o.me) window.__castLock = performance.now() + DL * 1000;
    loadFox(); dimSky(hx, hy, 0x03142a, .5, .4, DL + .2, 1); window.__pull && window.__pull(.35, 450, DL * 1000 + 1500, 900); SN2() && SN2().duck(DL + 1.5); aurora(hx, hy, LIFE);
    sfx('aurora_pad', { v: .6 }); at(0, () => sfx('clap', { v: .9 }));
    // ① nine talismans flutter out and circle Shiro
    const CH = ['狐', '氷', '封', '神', '護', '雪', '月', '霊', '九'], ofu = []; at(120, () => sfx('ofuda', { v: .7 })); at(200, () => sfx('suzu', { v: .7 }));
    const [hwx, hgy, hwz] = WP(hx, hy); for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.55, 1.35), new THREE.MeshBasicMaterial({ map: ofudaTex(CH[i]), transparent: true, side: THREE.DoubleSide, depthWrite: false })); m.renderOrder = 15; C.scene.add(m); ofu.push(m); }
    const pt = i => { const a = i / 9 * 6.283 - PI / 2; return [x + Math.cos(a) * 2.1, y + Math.sin(a) * 2.1 * .9]; };
    anim(ofu, DL + .2, (t, u) => ofu.forEach((m, i) => { const a = i / 9 * 6.283 + t * 4.5, orb = [hwx + Math.cos(a) * 1.6, hgy + 1.4 + Math.sin(t * 6 + i) * .15, hwz + Math.sin(a) * 1.6];
      const [px, py] = pt(i), [tx, tg, tz] = WP(px, py, .9), k = Math.min(1, Math.max(0, (t - .6 - i * .05) / .45)), e = k * k * (3 - 2 * k);
      m.position.set(orb[0] + (tx - orb[0]) * e, orb[1] + (tg - orb[1]) * e + Math.sin(e * PI) * 1.2, orb[2] + (tz - orb[2]) * e); m.rotation.set(0, k >= 1 ? -Math.atan2(px - x, py - y) : a + PI / 2, k >= 1 ? 0 : Math.sin(t * 9 + i) * .3);
      m.material.opacity = t > 1.4 + i * .065 + .25 ? Math.max(0, 1 - (t - 1.4 - i * .065 - .25) / .2) : 1; }));
    // ② the summoning circle draws itself: a nine-point star of ice light
    at(600, () => { rune(x, y, 2.4, 'ice', DL - .4, { spin: .4, k: 1.3 }); magicCircle(x, y, 2.3, .03, DL - .4, 0x9be7ff, .3, { glow: .3, expand: 1, cut: 1 }); sfx('suzu', { v: .6, rate: 1.15 }); });
    for (let i = 0; i < 9; i++) at(700 + i * 60, () => { const [ax, ay] = pt(i), [bx, by] = pt((i + 4) % 9); const l = tubeLine(new THREE.Vector3(...WP(ax, ay, .06)), new THREE.Vector3(...WP(bx, by, .06)), .05, 0xbfefff, .01); anim([l], DL - .55 - i * .06, (t, u) => { l.material.opacity = Math.min(1, t / .15) * env(u, .02, .2); }); });
    // ③ nine fires, one by one, the pitch climbing; snow begins to spiral at the centre
    for (let i = 0; i < 9; i++) at(1400 + i * 65, () => { const [px, py] = pt(i); flames(px, py, 10, { r: .15, size: .8, up: 1.5, spr: .3, life: .6, c1: 0x4dabf7, c2: 0xd0f4ff }); C.tStar(px, py, 0xbfefff, .5, { h: .9, life: .2 }); sfx('ice_chime', { v: .35, rate: 1 + i * .09 }); });
    at(1400, () => { let tv = 0; C.list.push(dt => { tv += dt; shapes(x, y, 3, [0xffffff, 0xd8f4ff], 3, { r: 1.4, h: .2, hr: 1.5, spd: 2, vy: 3, grav: -.2, life: 1, size: .25 }); motes(x, y, 2, 0xbfefff, { r: 1.6, in: 1, h: .3, hr: 2, spd: 2, up: 1, life: .6, size: .3 }); return tv < DL - 1.3; }); });
    // ④ the ice cracks, a paw, then the fox bursts out and howls
    at((DL - .25) * 1000, () => { sfx('ice_crack', { v: .9, rate: .8 }); shock(x, y, 1.6, { c1: 0xffffff, c2: 0xbfefff, c3: 0x4dabf7, dur: .4 }); C.tShard(x, y, 0xe7f8ff, 20, { size: .22, spd: 4, up: 8 }); });
    at(DL * 1000, () => { const F = makeFox(.042, true); sfx('whoosh', { v: .8, rate: .8 }); sfx('fox_howl', { v: 1 }); sfx('ice_boom', { v: .7, rate: 1.2 }); bigHit(1.2); shk(600, .02); kick(1.2); C.lines && C.lines(600, { col: '190,235,255', n: 70 });
      for (let i = 0; i < 3; i++) at(i * 120, () => shock(x, y, 2.5 + i * 2, { c1: 0xffffff, c2: 0xbfefff, c3: 0x4dabf7, dur: .7 })); smoke(x, y, 20, { c: 0xe7f8ff, r: 1.5, size: 2, spd: 4, up: 1, life: 1.2, h: .3 }); shapes(x, y, 40, [0xffffff, 0xd8f4ff], 3, { r: 1, h: .5, hr: 2, spd: 6, out: 1, vy: 5, grav: .8, life: 1.6, size: .3 });
      if (!F) return; F.root.position.set(wx, gy - 3, wz); C.scene.add(F.root); F.play('Survey', 1); const S9 = FOX9[sid] = { F, x, y, st: 'cast', t: 0, dead: false, miss: 0, prev: 'cast', hp: 1 };
      const bar = new THREE.Group(), bg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, .22), new THREE.MeshBasicMaterial({ color: 0x0b2440, transparent: true, opacity: .8, depthTest: false })), fg = new THREE.Mesh(new THREE.PlaneGeometry(2.5, .14), new THREE.MeshBasicMaterial({ color: 0x8fe3ff, depthTest: false, toneMapped: false }));
      bg.renderOrder = 30; fg.renderOrder = 31; fg.position.z = .01; bar.add(bg, fg); bar.rotation.x = CAMX; C.scene.add(bar); S9.bar = bar; S9.fg = fg;
      C.list.push(dt => { const s = (window.__SUMS || []).find(q => q.id === sid); S9.t += dt; if (S9.dead) return false;
        if (s) { S9.miss = 0; S9.x += (s.x - S9.x) * Math.min(1, dt * 12); S9.y += (s.y - S9.y) * Math.min(1, dt * 12); S9.st = s.st; S9.hp = s.hp; const sp = Math.hypot(s.vx || 0, s.vy || 0); if (sp > .3) { const dA = ((Math.atan2(s.vx, s.vy) - F.root.rotation.y + PI * 3) % (PI * 2)) - PI; F.root.rotation.y += Math.max(-dt * 10, Math.min(dt * 10, dA)); }
          F.play(sp > .3 ? 'Run' : 'Survey', s.st === 'dash' ? 2.6 : sp > .3 ? 1.5 : 1);
          if (S9.prev === 'dash' && s.st === 'fight') { sfx('ice_shatter', { v: 1 }); sfx('ice_boom', { v: .8, rate: 1.1 }); bigHit(1.4); shk(500, .026); iceBurst(S9.x, S9.y, 2.2); for (let i = 0; i < 3; i++) at(i * 90, () => shock(S9.x, S9.y, 2 + i * 1.2, { c1: 0xffffff, c2: 0xbfefff, c3: 0x4dabf7, dur: .5 })); }
          S9.prev = s.st; } else if (++S9.miss > 90) { S9.dead = true; C.scene.remove(bar); disposeFox(F); delete FOX9[sid]; return false; }
        const [fx2, fg2, fz2] = WP(S9.x, S9.y), rise = Math.min(1, S9.t / .35); F.root.position.set(fx2, fg2 - 3 * (1 - rise) + Math.sin(rise * PI) * 1.5, fz2); F.mixer.update(dt);
        F.tails.forEach((q, i) => { q.tg.rotation.z = Math.sin(S9.t * 1.7 + i * .7) * .08; q.tg.rotation.x = Math.sin(S9.t * 1.3 + i) * .05; });
        F.mat.userData.rim.value = 1 + .4 * Math.sin(S9.t * 4) + (S9.hp < .35 ? .8 * (Math.sin(S9.t * 20) > 0 ? 1 : 0) : 0); F.tmat.uniforms.uHot.value = .15 + .1 * Math.sin(S9.t * 5);
        bar.position.set(fx2, fg2 + 6.2, fz2); fg.scale.x = Math.max(.001, S9.hp); fg.position.x = -1.25 * (1 - S9.hp); fg.material.color.setHex(S9.hp < .35 ? 0xff8fa3 : 0x8fe3ff);
        if (Math.random() < .4) { const q = F.tails[(Math.random() * 9) | 0], wp = q.tip.clone().add(q.tg.position).multiplyScalar(F.g.scale.x).applyAxisAngle(new THREE.Vector3(0, 1, 0), F.root.rotation.y).add(F.root.position); flames(wp.x / 2, wp.z / 2, 1, { h: wp.y - C.ground(wp.x / 2, wp.z / 2), r: .1, size: .6, up: .6, spr: .1, life: .5, c1: 0x4dabf7, c2: 0xd0f4ff }); }
        if (S9.st === 'dash') { motes(S9.x, S9.y, 3, 0xd8f4ff, { r: .8, h: .2, hr: 1, spd: .5, up: .5, life: .7, size: .4 }); smoke(S9.x, S9.y, 1, { c: 0xe7f8ff, r: .6, size: 1.2, spd: .5, up: .3, life: .8, h: .2 }); }
        return true; }); });
  },
  shirof9a: o => { const S9 = FOX9[o.id]; if (!S9) return; const at = timeline(), IC = PAL.ice; // the summoned fox's moves
    if (o.a === 'dash') { sfx('whoosh', { v: 1, rate: .7 }); sfx('fox_howl', { v: .5, rate: 1.3 }); C.lines && C.lines(900, { col: '200,240,255', n: 60 }); kick(.8); const yaw = yawTo(o.x, o.y, o.x2, o.y2); for (let i = 0; i < 10; i++) at(i * 40, () => streak(o.x, o.y + rnd(-.8, .8), rnd(.4, 2), yaw, Math.hypot(o.x2 - o.x, o.y2 - o.y) * 2, .3, 2, 0xe7f8ff)); }
    if (o.a === 'bite') { sfx('ice_bite', { v: .7, rate: .9 + Math.random() * .2 }); iceBurst(o.x, o.y, 1.3); crystalsAt([[o.x, o.y]], 0xbfe9ff, 0xffffff, .35, .8); C.tStar(o.x, o.y, 0xffffff, .8, { h: .8, life: .18 }); }
    if (o.a === 'tail') { sfx('wb_swing', { v: .8, rate: .7 }); sfx('ice_crack', { v: .7 }); for (let k = 0; k < 2; k++) at(k * 120, () => slash(S9.x, S9.y, rnd(0, 6.28), { s: 7, h: 1, el: 'ice', c1: 0xffffff, c2: 0xbfefff, c3: 0x4dabf7, dur: .4, tilt: .05, sweep: .9, flip: k })); shock(S9.x, S9.y, 3.2, { c1: 0xffffff, c2: 0xbfefff, c3: 0x4dabf7, dur: .5 }); kick(.6); }
    if (o.a === 'fire') { sfx('ofuda', { v: .4, rate: 1.6 }); (o.pts || []).forEach(([ex, ey, tt], i) => { const q = S9.F.tails[(i * 2) % 9], wp = q.tip.clone().add(q.tg.position).multiplyScalar(S9.F.g.scale.x).applyAxisAngle(new THREE.Vector3(0, 1, 0), S9.F.root.rotation.y).add(S9.F.root.position), [bx, bg, bz] = WP(ex, ey, .5), dur = Math.max(.25, (tt || .5) - .05);
      const hd = new THREE.Mesh(new THREE.SphereGeometry(.3, 12, 8), glowAdd(0xd0f4ff)); C.scene.add(hd); anim([hd], dur, (t, u) => { const e = u * u; hd.position.set(wp.x + (bx - wp.x) * e, wp.y + (bg - wp.y) * e + Math.sin(u * PI) * 2, wp.z + (bz - wp.z) * e); const lx = hd.position.x / 2, lz = hd.position.z / 2; flames(lx, lz, 2, { h: hd.position.y - C.ground(lx, lz), r: .1, size: .5, up: .2, life: .35, c1: 0x4dabf7, c2: 0xd0f4ff });
        if (u >= 1) { iceBurst(ex, ey, .9); C.tStar(ex, ey, 0xd0f4ff, .6, { h: .5, life: .18 }); if (i % 2 === 0) sfx('ice_chime', { v: .25, rate: 1.5 + Math.random() * .4 }); } }); }); }
  },
  shirof9end: o => { const S9 = FOX9[o.id]; if (!S9) return; S9.dead = true; delete FOX9[o.id]; const F = S9.F; C.scene.remove(S9.bar);
    if (o.how === 'die') { sfx('ice_shatter', { v: 1 }); sfx('ice_crack', { v: .9, rate: .7 }); bigHit(1.1); iceBurst(S9.x, S9.y, 2.4); C.tShard(S9.x, S9.y, 0xe7f8ff, 50, { size: .3, spd: 8, up: 10, y0: 2 }); shock(S9.x, S9.y, 3.2, { c1: 0xffffff, c2: 0xbfefff, c3: 0x4dabf7, dur: .5 }); disposeFox(F); return; }
    sfx('fox_howl', { v: .6, rate: 1.15 }); sfx('aurora_pad', { v: .3, rate: 1.3 }); let t = 0; F.play('Survey', 1); // leave: it lifts its head, dissolves into snow and foxfire, a wisp returns to Shiro
    C.list.push(dt => { t += dt; F.mixer.update(dt); const u = Math.min(1, t / 1.2); F.mat.opacity = .93 * (1 - u); F.tmat.uniforms.uA.value = 1 - u; F.root.position.y += dt * 1.2; F.root.scale.setScalar(1 + u * .15);
      shapes(S9.x, S9.y, 3, [0xffffff, 0xd8f4ff], 3, { r: 1.5, h: 1 + u * 3, hr: 2, spd: 1, vy: 1.5, grav: -.2, life: 1.2, size: .25 }); if (u >= 1) { disposeFox(F); return false; } return true; });
  },
  shirosteam: o => { // 🔥 + 🪷 = 水蒸気爆発: the ice lotus flashes to steam — a white blast, a mushroom of steam, a scalding cloud lingers
    const M = MTS[o.id], x = o.x, y = o.y, T = o.t || 6, at = timeline(); sfx('exp_charge2', { v: .5, rate: 2.2, dur: .3 });
    if (M) { delete MTS[o.id]; const { grp, mats } = M; let t = 0; C.list.push(dt => { t += dt; const u = Math.min(1, t / .3); mats.forEach(m => { if (m.uniforms.uHot) m.uniforms.uHot.value = u * 2; if (m.uniforms.uA) m.uniforms.uA.value = 1 - u * .5; }); grp.scale.multiplyScalar(1 - dt * .8); grp.position.x += Math.sin(t * 80) * .05 * u;
      if (u >= 1) { C.scene.remove(grp); grp.traverse(q => { if (q.geometry && OWNGEO(q.geometry) && q.geometry !== CPG) q.geometry.dispose(); }); mats.forEach(m => m.dispose()); return false; } return true; }); }
    at(300, () => { sfx('steam_burst', { v: 1 }); sfx('exp_boom', { v: .6, rate: 1.2 }); bigHit(1.3); shk(600, .028); kick(1.2);
      for (let i = 0; i < 3; i++) at(i * 100, () => shock(x, y, 2.6 + i * 1.2, { c1: 0xffffff, c2: 0xe9f5ff, c3: 0x9fb8cc, dur: .6 })); dome(x, y, 7, 0xffffff, .7, { a: .5 });
      smoke(x, y, 40, { c: 0xffffff, r: 2, size: 3.2, spd: 5, up: 2.5, life: 2, h: .4 }); for (let i = 0; i < 10; i++) at(i * 60, () => smoke(x, y, 6, { c: 0xf4f8ff, r: .8, size: 3.4 + i * .2, spd: .6, up: 5, life: 1.8, h: 1 + i * 1.1 })); // the mushroom
      iceBurst(x, y, 1.5); C.tShard(x, y, 0xe7f8ff, 30, { size: .22, spd: 7, up: 9 });
      const nb = Math.round(T / .2); for (let i = 0; i < nb; i++) at(400 + i * 200, () => { const a = Math.random() * 6.283, r = 2.6 * Math.sqrt(Math.random()); smoke(x + Math.cos(a) * r, y + Math.sin(a) * r, 2, { c: 0xffffff, size: 1.8, up: 1.4, life: 1.6, h: .2, spd: .3 }); }); });
  },
  mikestorm: o => { // 🌪️ + 🪷 = 氷嵐 / 🌪️ + ⛰️ = 砂嵐: the tornado swallows the barrier and swells into a giant storm
    const ice = o.kind === 'ice', dk = o.kind === 'dark', R = o.r || 4, DUR = o.t || 8, D = o.d || 0, H = 30, x0 = o.x, y0 = o.y, vx = o.vx || 0, vy = o.vy || 0, posAt = t => [x0 + vx * t, y0 + vy * t], atl = timeline();
    const TK = TORN[o.tid]; if (TK && !TK.dead) { TK.dead = 1; TK.at = performance.now(); }
    const M = MTS[o.mid]; if (M) { delete MTS[o.mid]; const { grp, mats } = M; let t = 0; sfx('whoosh', { v: .8, rate: .6 }); // sucked up into the funnel
      C.list.push(dt => { t += dt; const u = Math.min(1, t / .8); grp.rotation.y += dt * (4 + u * 10); grp.position.y += dt * (2 + u * 14); grp.scale.multiplyScalar(1 - dt * 1.4); if (Math.random() < .6) (ice ? iceBurst : rockBurst)(x0 + rnd(-1.5, 1.5), y0 + rnd(-1.5, 1.5), .5);
        if (u >= 1) { C.scene.remove(grp); grp.traverse(q => { if (q.geometry && OWNGEO(q.geometry) && q.geometry !== CPG) q.geometry.dispose(); }); mats.forEach(m => m.dispose()); return false; } return true; }); }
    sfx(ice ? 'ice_freeze' : 'rock_rumble', { v: .9, rate: dk ? .5 : .7 }); sfx(ice ? 'storm_ice' : 'storm_sand', { v: ice ? .8 : 1, rate: dk ? .8 : 1 }); for (let k = 1; k < DUR / 4.4; k++) atl(k * 4400, () => sfx(ice ? 'storm_ice' : 'storm_sand', { v: ice ? .7 : .9 }));
    kick(1); shk(500, .02); C.lines && C.lines(600, { col: ice ? '210,245,255' : dk ? '255,255,255' : '240,220,170', n: 60 });
    const pal = dk ? [[0x3a1040, 0x14061c, 0x000000], [0x5a0012, 0x1a0008, 0x000000]] : ice ? [[0xffffff, 0xbfe9ff, 0x4dabf7], [0xf2fbff, 0x9fdcff, 0x1c7ed6]] : [[0xfff0d0, 0xd9b77a, 0x8a6a3a], [0xf6e2b0, 0xc9a86a, 0x6e5030]], follow = k => { const [px, py] = posAt(D + k * DUR); return [px, py, 0]; };
    const body = (rw, cc, add, base, spin, scr, a) => mfx('flare', { mode: 1, x: x0, y: y0, h: 0, s: 1, sx: rw, sz: rw, sy: H, dur: DUR, in: .06, out: .88, ns: [4, 3], scroll: scr, base, add, a, c1: cc[0], c2: cc[1], c3: cc[2], spin, follow, grow: k => { const w = 1 + .06 * Math.sin(k * DUR * 8), u = Math.min(1, k * DUR / 1.2), g = u * u * (3 - 2 * u); return [w * (.5 + .5 * g), .8 + .2 * g, w * (.5 + .5 * g)]; } }); // swells out of the old funnel's size
    body(R * 1.9, pal[0], 0, .4, 3.2, [2.4, 1.2], .75); body(R * 1.55, pal[1], 0, .25, 6, [-3, 1.7], .9); body(R * .6, dk ? [0xff2a3a, 0x9b1030, 0x2a0010] : [0xffffff, ice ? 0xe7f8ff : 0xfff3d6, ice ? 0xbfe9ff : 0xe0c890], 1, .1, 10, [3.5, 2.4], .85);
    tornado(x0, y0, R * 1.35, H * .95, ice ? 'ice' : dk ? 'dark' : 'stone', DUR, { path: t => posAt(D + t), gT: 1.2 });
    const nD = 60, GEO2 = ice ? new THREE.OctahedronGeometry(1, 0) : new THREE.TetrahedronGeometry(1, 0), deb = []; // debris: ice crystals or rocks orbiting the funnel
    for (let i = 0; i < nD; i++) { const m = new THREE.Mesh(GEO2, ice ? toonMat(0xd8f4ff, 0xffffff, .8) : new THREE.MeshLambertMaterial({ color: dk ? [0x0a0a0a, 0x1a0a20, 0x3a0010][i % 3] : [0x8a6a4a, 0x6e5440, 0xb59a7a][i % 3] })); m.scale.setScalar(.25 * (.6 + Math.random())); C.scene.add(m); deb.push({ m, a: Math.random() * 6.283, h: Math.random() * H, w: 2 + Math.random() * 3, up: 1 + Math.random() * 3 }); }
    let t = 0; C.list.push(dt => { t += dt; const [cx, cy] = posAt(D + t), [wx, gy, wz] = WP(cx, cy), g = Math.min(1, t / .6);
      for (const d of deb) { d.a += d.w * dt; d.h += d.up * dt; if (d.h > H * .9) d.h = .2; const rr = (.25 + .75 * d.h / H) * R * 2 * g; d.m.position.set(wx + Math.cos(d.a) * rr, gy + d.h, wz + Math.sin(d.a) * rr); d.m.rotation.x += dt * 4; d.m.rotation.y += dt * 3; }
      if (Math.random() < .8) (ice ? shapes(cx, cy, 3, [0xffffff, 0xd8f4ff], 3, { r: R * 1.8, h: .3, hr: 3, spd: 3, out: 1, vy: 1, grav: .2, life: 1.2, size: .25 }) : smoke(cx, cy, 2, { c: dk ? 0x050505 : 0xc9a86a, r: R * 1.5, size: 2, spd: 3, up: .4, life: 1, h: .3 })); if (dk && Math.random() < dt * 9) { const a = Math.random() * 6.28, hh = rnd(2, H * .8), rr = (.25 + .75 * hh / H) * R * 2, A = new THREE.Vector3(wx + Math.cos(a) * rr, gy + hh, wz + Math.sin(a) * rr); zapBolt(A, A.clone().add(new THREE.Vector3(Math.cos(a) * rnd(3, 7), rnd(-4, 2), Math.sin(a) * rnd(3, 7))), 1.2); if (Math.random() < .3) sfx('rift_crack', { v: .25, rate: 1.2 + Math.random() * .5 }); } // 黒嵐: black lightning cracks off the funnel
      if (t >= DUR) { for (const d of deb) { C.scene.remove(d.m); d.m.material.dispose(); } GEO2.dispose(); const [ex, ey] = posAt(D + DUR); (ice ? iceBurst : dk ? darkBurst : rockBurst)(ex, ey, 3); shock(ex, ey, R * 1.2, { c1: 0xffffff, c2: ice ? 0xbfefff : dk ? 0xb0000c : 0xd9b77a, c3: ice ? 0x4dabf7 : dk ? 0x200008 : 0x8a6a3a, dur: .7 }); sfx(ice ? 'ice_shatter' : 'rock_boom', { v: .8 }); return false; } return true; });
  },
  // ===================== ✨ MOMO =====================
  momo5: o => { // 日月の結界: sun and moon orbs rise round Momo, flash, and a huge gold-and-silver dome spreads out from her; the sun burns, the moon heals and pushes. MAX 日月天宮: the sky fills with stars, sun and full moon rise, sunbeams burn / moonbeams stun every enemy, a giant double dome with a star constellation spreads from Momo
    const mx = (o.lv || 1) >= 4, at0 = timeline(), x = o.hx, y = o.hy, [wx, gy, wz] = WP(x, y);
    const KB = { dead: 0, fns: [], items: [] }; (window.__bars = window.__bars || []).push({ x, y, KB }); const at = (ms, fn) => at0(ms, () => { if (!KB.dead) fn(); }); // ☯ v95: 陰陽 can destroy this barrier — everything below stops when KB.dead
    const SUN = 0xffc94a, MOON = 0xdfe9ff, GROW = .9;
    const orb = (c, s, tex) => { const g = new THREE.Group(), core = new THREE.Mesh(new THREE.SphereGeometry(s, 18, 12), glowAdd(c, .95)), halo = billboard(tex || glowTex(), s * 7, s * 7, true, c); halo.material.opacity = .85; g.add(core); C.scene.add(g, halo); return { g, core, halo }; };
    const killOrb = q => { C.scene.remove(q.g, q.halo); q.core.geometry.dispose(); q.core.material.dispose(); q.halo.material.dispose(); q.halo.geometry.dispose(); };
    // sun & moon circling high above the dome for its whole life (day and night taking turns)
    const sky = (R, T, h, s0 = .7) => { const s = orb(SUN, s0, sunTex()), m = orb(MOON, s0 * .85); let t = 0;
      C.list.push(dt => { t += dt; const a = t * .8, k = Math.min(1, t / .6) * (t > T - .5 ? Math.max(0, (T - t) / .5) : 1), rr = R * Math.min(1, t / GROW);
        s.g.position.set(wx + Math.cos(a) * rr, gy + h + Math.sin(a) * .8, wz + Math.sin(a) * rr * .6); m.g.position.set(wx - Math.cos(a) * rr, gy + h - Math.sin(a) * .8, wz - Math.sin(a) * rr * .6);
        s.halo.position.copy(s.g.position); m.halo.position.copy(m.g.position); s.halo.rotation.z += dt * .8; for (const q of [s, m]) { q.g.scale.setScalar(Math.max(.01, k)); q.halo.material.opacity = .85 * k; }
        if (Math.random() < .5) { const p = Math.random() < .5 ? s.g.position : m.g.position; motes(p.x / 2, p.z / 2, 1, 0xffffff, { h: p.y - gy, r: .2, up: -.4, spd: .3, life: .8, size: .3 }); }
        if (t >= T || (KB.dead && !KB.dis)) { killOrb(s); killOrb(m); return false; } if (KB.dis) { for (const q of [s, m]) if (!q.x && Math.hypot(q.g.position.x - KB.dis.x, q.g.position.z - KB.dis.z) < KB.dis.w) { q.x = 1; shapes(q.g.position.x / 2, q.g.position.z / 2, 14, [0xffffff, 0xbdbdbd, 0x8a8a8a], 3, { r: .5, h: q.g.position.y - gy, hr: .4, spd: .6, out: 1, vy: -.3, grav: .3, life: 1.6, size: .15 }); killOrb(q); } if (s.x && m.x) return false; } return true; }); };
    // the dome spreads out from Momo: a gold dome, a silver one inside it, a shockwave racing out ahead, stars riding the rim
    const spread = (R, T, big) => { KB.rw = R * 2; sfx('wind_boom', { v: big ? .8 : .5, rate: big ? 1.1 : 1.5 }); sfx('exp_ting', { v: .9, rate: big ? .7 : .9 }); kick(big ? 1.2 : .8); shk(big ? 400 : 200, big ? .016 : .008);
      lightBurst(x, y, big ? 3 : 2); C.tStar(x, y, 0xffffff, big ? 4 : 3, { h: 2.5, life: .45 }); C.tStar(x, y, 0xffe066, big ? 3 : 2, { h: 2.5, life: .6 });
      dome(x, y, R * 2, SUN, T, { a: .5, grow: GROW, kill: KB }); dome(x, y, R * 1.88, MOON, T, { a: .42, grow: GROW * 1.1, kill: KB });
      for (let i = 0; i < 3; i++) at(i * 110, () => shock(x, y, R * (.5 + i * .25), i % 2 ? { c1: 0xffffff, c2: 0xdfe9ff, c3: 0x9fb4ff, dur: .7 } : { c1: 0xffffff, c2: 0xffe066, c3: 0xff9f1a, dur: .7 }));
      C.tRing(x, y, 0xffffff, R * 1.05, { life: .7 });
      const sf = starfield(x, y, big ? 220 : 120, R * 2.05, .5, R * 1.6, T, { ring: 1, spin: .12, size: big ? 24 : 20 }); sf.scale.setScalar(.01); anim([sf], GROW, (t, u) => sf.scale.setScalar(Math.max(.01, 1 - Math.pow(1 - u, 3)))); KB.items.push({ p: new THREE.Vector3(wx, gy, wz), fn: () => { sf.visible = false; } });
      if (big) { const sf2 = starfield(x, y, 90, R * 1.4, 1, R * 1.2, T, { spin: -.08, size: 16 }); sf2.scale.setScalar(.01); anim([sf2], GROW, (t, u) => sf2.scale.setScalar(Math.max(.01, 1 - Math.pow(1 - u, 3)))); KB.items.push({ p: new THREE.Vector3(wx, gy, wz), fn: () => { sf2.visible = false; } }); }
      for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; at(i * 8, () => shapes(x + Math.cos(a) * R * .3, y + Math.sin(a) * R * .3, 3, [0xffffff, 0xffe066, 0xdfe9ff], 5, { r: .3, h: .4, hr: 1, spd: R * 1.1, out: 1, vy: 1, grav: .2, life: .9, size: .35 })); } // sparkles thrown out with the edge
      for (let k = 0; k < T / .15; k++) at(GROW * 1000 + k * 150, () => shapes(x + rnd(-R, R) * .9, y + rnd(-R, R) * .9, 2, [0xffffff, 0xffe066, 0xdfe9ff, 0xffd6e8], 5, { r: .3, h: R * 1.2, hr: 2, spd: .3, vy: -1.5, grav: .3, life: 1.6, size: .3 })); // sparkles drift down inside
      for (let k = 1; k < T / 1.1; k++) at(GROW * 1000 + k * 1100, () => shock(x, y, R * 1.01, k % 2 ? { c1: 0xffffff, c2: 0xffe066, c3: 0xff9f1a, dur: .6 } : { c1: 0xffffff, c2: 0xdfe9ff, c3: 0x9fb4ff, dur: .6 })); // the rim pulses gold, silver, gold…
      motes(x, y, 50, 0xff8fab, { r: 3, up: 4, spd: .6, life: 1.8, size: .4 }); };
    if (!mx) { const R = o.r || 10.5, T = o.t || 6, DL = o.dl || .8;
      sfx('exp_ting', { v: .6, rate: 1.3 }); sfx('wind_charge', { v: .4, rate: 1.6, dur: DL });
      // sun and moon are born in Momo's hands and swirl up round her, trailing stars
      [[SUN, .55, 0, sunTex()], [MOON, .46, PI, null]].forEach(([c, s, a0, tex]) => { const q = orb(c, s, tex);
        anim([q.g], DL, (t, u) => { const e = u * u * (3 - 2 * u), a = a0 + e * PI * 3, r = 1.6 * (1 - e * .8); q.g.position.set(wx + Math.cos(a) * r, gy + 1 + e * 4, wz + Math.sin(a) * r * .7); q.halo.position.copy(q.g.position); q.halo.rotation.z += .06;
          const lx = q.g.position.x / 2, lz = q.g.position.z / 2, hh = q.g.position.y - gy; motes(lx, lz, 3, [0xffffff, c], { h: hh, r: .15, up: -.2, spd: .25, life: .6, size: .32 }); if (Math.random() < .35) C.tStar(lx, lz, c, .45, { h: hh, life: .25 }); if (u >= 1) killOrb(q); }); });
      at(DL * 1000, () => { beamPillar(x, y, 1.4, 14, 0xfff3bf, .7, { a: .7, k: 1.2 }); spread(R, T, false); sky(R * .9, T, R * .9 + 2); });
      return; }
    // ---- MAX 日月天宮 ----
    const DL = o.dl || 1.8, EN = (o.en || []).slice(0, 40), BT = o.t || 12, BR = o.R2 || 16.5;
    dimSky(x, y, 0x060a26, .5, .45, DL + .6, 1.2); window.__pull && window.__pull(.32, 500, DL * 1000 + 900, 900); SN2() && SN2().duck(DL + 3);
    sfx('exp_charge2', { v: .5, rate: .9, dur: DL }); sfx('aurora_pad', { v: .5, rate: .9 }); sfx('exp_ting', { v: .8, rate: .6 });
    const day = billboard(glowTex(), 60, 40, true, 0xffb347); day.position.set(wx - 14, gy + 10, wz - 6); anim([day], DL + 2.5, (t, u) => { day.material.opacity = .18 * env(u, .2, .3); });
    const sun = billboard(sunTex(), 8, 8, true, 0xffe08a), sh = billboard(glowTex(), 18, 18, true, 0xffa94d), moon = billboard(moonTex(), 6.5, 6.5, false, 0xfff6d0), mh = billboard(glowTex(), 14, 14, true, 0xdfe9ff);
    anim([sun, sh, moon, mh], DL + 3.2, (t, u) => { const r = Math.min(1, t / (DL * .9)), e = 1 - Math.pow(1 - r, 3), a = env(u, .1, .25);
      sun.position.set(wx - 6, gy + 1 + 6 * e, wz - 1.5); sh.position.copy(sun.position); moon.position.set(wx + 6, gy + 1 + 6 * e, wz - 1.5); mh.position.copy(moon.position);
      sun.rotation.z += .01; sun.material.opacity = a; sh.material.opacity = .5 * a; moon.material.opacity = a; mh.material.opacity = .4 * a; });
    starfield(x, y, 220, 26, 4, 16, DL + 3.5, { flat: .7, size: 22, spin: .02 }); // the whole sky fills with twinkling stars
    for (let i = 0; i < 9; i++) at(200 + i * (DL * 1000 + 1400) / 9, () => shootingStar(x + rnd(-12, 6), y + rnd(-8, 2), 12 + rnd(0, 3), rnd(6, 10), rnd(3, 6), .55 + Math.random() * .3, [0xfff3bf, 0xffd6e8, 0xdfe9ff][i % 3]));
    for (let i = 0; i < 40; i++) at(i * 40, () => motes(x + rnd(-9, 9), y + rnd(-6, 6), 1, Math.random() < .5 ? 0xffe066 : 0xdfe9ff, { h: rnd(.3, 4), r: .2, up: .3, spd: .1, life: 1.6, size: .3 }));
    for (let i = 0; i < 30; i++) at(i * DL * 1000 / 30, () => motes(x, y, 3, [0xffe066, 0xdfe9ff, 0xffffff], { r: 2.2, h: .2, hr: 3, in: 1, spd: 1.6, up: .6, life: .6, size: .35 })); // light gathers into Momo
    at(DL * 1000 - 150, () => { C.lines && C.lines(500, { col: '255,240,190', n: 60 }); });
    at(DL * 1000, () => { // sunbeams burn, moonbeams freeze them in place; the giant double dome spreads out from Momo
      sfx('exp_beam', { v: .9, rate: 1.3, dur: .8 }); sfx('exp_fire', { v: .5, rate: 1.2 }); bigHit(1.3); beamPillar(x, y, 2.4, 20, 0xffe8a8, 1.2, { a: .75, k: 1.1 });
      shapes(x, y, 90, [0xffffff, 0xffe066, 0xffd6e8, 0xdfe9ff], 5, { r: 1, h: 6, hr: 2, spd: 9, out: 1, vy: 2, grav: .4, life: 2, size: .4 });
      EN.forEach(([ex, ey], i) => at(i * 30, () => { const s = i % 2 === 0; C.tStar(ex, ey, s ? 0xffe066 : 0xdfe9ff, 1.2, { h: 2.5, life: .3 }); beamPillar(ex, ey, .6, 16, s ? 0xffc94a : 0xdfe9ff, .55, { a: .85, k: 1.3 }); lightBurst(ex, ey, 1.1); if (s) flames(ex, ey, 6, { r: .3, size: .7, up: 1.2, life: .6, c1: 0xff9f1a, c2: 0xffe066 }); C.tStar(ex, ey, 0xffffff, .9, { h: .8, life: .2 }); }));
      spread(BR, BT, true); sky(BR * .85, BT, BR * .8 + 3, .9);
      const CS = [], NS = 16; for (let i = 0; i < NS; i++) { const a = i / NS * 6.283; CS.push(new THREE.Vector3(...WP(x + Math.cos(a) * BR * 1.02, y + Math.sin(a) * BR * 1.02, 1.2 + (i % 2) * 2))); } // the constellation: 16 stars on the rim joined by lines of light
      CS.forEach((v, i) => at(GROW * 1000 + i * 60, () => { const st = billboard(starTex(), 2.2, 2.2, true, i % 2 ? 0xdfe9ff : 0xffe066), l = tubeLine(v, CS[(i + 1) % NS], .05, i % 2 ? 0xdfe9ff : 0xffe066, .4); st.position.copy(v); KB.items.push({ p: v, fn: () => { st.visible = false; l.visible = false; } }); sfx('exp_ting', { v: .15, rate: 1.4 + i * .05 }); anim([st, l], BT - GROW - i * .06, (t, u) => { const a = Math.min(1, t / .3) * env(u, .01, .12); st.material.opacity = a * (.7 + .3 * Math.sin(t * 6 + i)); st.rotation.z += .02; l.material.opacity = a * .7; }); })); });
  },
  momo6: o => { // プリズム: a crystal flies, flashes and splits into rainbow lasers that hop enemy to enemy. MAX 天の川: magical-girl flash, the Milky Way pours across the sky and showers the field with comets
    const mx = (o.lv || 1) >= 4, at = timeline(), RB = [0xff8fab, 0xffd43b, 0x69db7c, 0x4dabf7, 0xb197fc];
    if (!mx) { const P = o.pts || [], hx = o.hx, hy = o.hy; if (!P.length) return; const [ax, ag, az] = WP(hx, hy, 1.1), [bx, bg, bz] = WP(P[0][0], P[0][1], 1.4);
      const cr = new THREE.Mesh(geo('crystal'), toonMat(0xffffff, 0xffb3f0, 1.6)); cr.scale.setScalar(.45); C.scene.add(cr); sfx('exp_ting', { v: .5, rate: 1.8 });
      anim([cr], .3, (t, u) => { cr.position.set(ax + (bx - ax) * u, ag + (bg - ag) * u + Math.sin(u * PI) * 1.2, az + (bz - az) * u); cr.rotation.y = t * 25; cr.rotation.z = t * 9; if (u >= 1) { C.tStar(P[0][0], P[0][1], 0xffffff, 1.1, { h: 1.4, life: .25 }); shapes(P[0][0], P[0][1], 16, RB, 4, { r: .3, h: 1.4, hr: .2, spd: 3, vy: 1, grav: 1, life: .8, size: .18 }); } });
      for (let k = 1; k < P.length; k++) at((.3 + (k - 1) * .08) * 1000, () => { const [p1x, p1y] = P[k - 1], [p2x, p2y] = P[k], a = new THREE.Vector3(...WP(p1x, p1y, k === 1 ? 1.4 : .7)), b = new THREE.Vector3(...WP(p2x, p2y, .7));
        const ls = RB.map((c, i) => tubeLine(a.clone().add(new THREE.Vector3(0, (i - 2) * .07, 0)), b.clone().add(new THREE.Vector3(0, (i - 2) * .07, 0)), .06, c, .5)); ls.push(tubeLine(a, b, .03, 0xffffff, .5));
        anim(ls, .28, (t, u) => ls.forEach(l => { l.material.opacity = 1 - u; })); lightBurst(p2x, p2y, .8); C.tStar(p2x, p2y, RB[k % 5], .8, { h: .7, life: .2 }); sfx('exp_ting', { v: .35, rate: 1.4 + k * .12 }); });
      return; }
    // ---- MAX 天の川 ----
    const hx = o.hx, hy = o.hy, P = (o.pts || []).slice(0, 60), [wx, gy, wz] = WP(hx, hy), last = P.reduce((m, p) => Math.max(m, p[2] || 0), 1), TOT = last + 1.6;
    dimSky(hx, hy, 0x07061e, .66, .3, last, 1); window.__pull && window.__pull(.35, 400, last * 1000, 900); SN2() && SN2().duck(TOT);
    // the transformation flash: a ribbon of light spirals up Momo, star burst
    sfx('exp_charge2', { v: .5, rate: 1.4, dur: .8 }); sfx('exp_ting', { v: .9, rate: 1.2 }); beamPillar(hx, hy, .9, 12, 0xffb3f0, .9, { a: .8, k: 1.3 }); rune(hx, hy, 1.6, 'light', 1.4, { spin: 3, c: 0xffb3f0 });
    for (let i = 0; i < 40; i++) at(i * 18, () => { const a = i * .55, r = 1.1; motes(hx + Math.cos(a) * r * .5, hy + Math.sin(a) * r * .5, 2, RB[i % 5], { h: i * .12, r: .05, up: .4, spd: .1, life: .8, size: .35 }); });
    at(600, () => { C.tStar(hx, hy, 0xffffff, 3, { h: 2, life: .4 }); C.lines && C.lines(500, { col: '255,200,240', n: 60 }); kick(.8); sfx('wind_boom', { v: .5, rate: 1.6 }); });
    // the Milky Way band across the sky
    const u2 = { uA: { value: 0 }, uT: { value: 0 } }, mw = new THREE.Mesh(new THREE.PlaneGeometry(70, 12), new THREE.ShaderMaterial({ uniforms: u2, vertexShader: UVVS, fragmentShader: MWFS, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    mw.rotation.set(CAMX, 0, -.3, 'XYZ'); mw.position.set(wx + 4, gy + 6.5, wz - 1); mw.renderOrder = 20; C.scene.add(mw);
    anim([mw], TOT, (t, u) => { u2.uT.value = t; u2.uA.value = Math.min(1, Math.max(0, (t - .5) / .6)) * env(u, .01, .2); });
    // comets: each falls from the river onto its target on the game's own schedule
    P.forEach(([px, py, tt], i) => { const fl = .42; at(Math.max(.05, (tt || 1) - fl) * 1000, () => { const c = RB[i % 5], [bx, bg, bz] = WP(px, py, .3), ax = bx + rnd(-3, 3) - 4, ay = gy + 6.5, az = bz - 1;
      const hd = new THREE.Mesh(new THREE.SphereGeometry(.28, 10, 8), glowAdd(0xffffff)); C.scene.add(hd); if (i % 3 === 0) sfx('exp_ting', { v: .25, rate: 1.2 + Math.random() });
      anim([hd], fl, (t, u) => { const e = u * u; hd.position.set(ax + (bx - ax) * e, ay + (bg - ay) * e, az + (bz - az) * e); const lx = hd.position.x / 2, lz = hd.position.z / 2, hh = hd.position.y - C.ground(lx, lz); motes(lx, lz, 3, c, { h: hh, r: .1, up: .1, spd: .15, life: .45, size: .45 });
        if (u >= 1) { lightBurst(px, py, .9); C.tStar(px, py, c, 1, { h: .5, life: .22 }); shock(px, py, .9, { c1: 0xffffff, c2: c, c3: 0xb197fc, dur: .35 }); if (i % 4 === 0) kick(.2); } }); }); });
    at(last * 1000 + 200, () => { C.tStar(hx, hy, 0xffffff, 2.4, { h: 1, life: .35 }); sfx('exp_ting', { v: .9, rate: .8 }); shk(300, .01); });
  },
  // ===================== 🌑 KURO =====================
  momo7: o => { // 光剣召喚: golden gates of light open in the air behind Momo, swords of light slide out tip-first, aim, and fire one after another; they stay stuck in the ground, then burst into stars. MAX 千剣・天光: 50 gates in a great fan, 500 swords in a three-second barrage, a forest of blades, then every one bursts at once
    const mx = (o.lv || 1) >= 4, at = timeline(), hx = o.hx, hy = o.hy, P = o.pts || [], N = P.length, G = Math.max(1, o.n || 3), FL = .24, LEN = mx ? 1.9 : 1.7;
    if (!N) return; const [hwx, hgy, hwz] = WP(hx, hy);
    // aim: the gates hang behind Momo, on the side away from the enemies
    let ax = 0, ay = 0; P.slice(0, 40).forEach(([x, y]) => { ax += x; ay += y; }); ax /= Math.min(40, N); ay /= Math.min(40, N); let dx = ax - hx, dy = ay - hy, dl = Math.hypot(dx, dy); if (dl < .3) { dx = 1; dy = 0; dl = 1; } dx /= dl; dy /= dl; const sx = -dy, sy = dx;
    const gates = []; for (let i = 0; i < G; i++) { let lat, hgt, back, sz, g0 = 0;
      if (!mx) { const f = G > 1 ? i / (G - 1) * 2 - 1 : 0; lat = f * (.8 + G * .35); hgt = 3.2 + (1 - f * f) * 1.4; back = 1.8 - f * f * .9; sz = 1.5; } // concave: the wings reach forward round Momo
      else { const row = i % 3, k = Math.floor(i / 3), nr = Math.ceil((G - row) / 3), f = nr > 1 ? k / (nr - 1) * 2 - 1 : 0; lat = f * (7 + row * 2.2); hgt = 3 + row * 3.4 + (1 - f * f) * 2.5; back = 3.4 + row * 1.1 - f * f * 3; sz = (1.7 + row * .35) * (.85 + Math.random() * .35); g0 = Math.abs(f) * .65 + row * .35; }
      const gx = hx - dx * back + sx * lat, gyy = hy - dy * back + sy * lat; gates.push({ p: new THREE.Vector3(...WP(gx, gyy, hgt)), sz, t0: mx ? .1 + g0 * 1.8 + Math.random() * .08 : .05 + i * .07, last: 0 }); } if (mx) { let ci = 0, cb = 1e9; gates.forEach((g, i) => { if (g.t0 < cb) { cb = g.t0; ci = i; } }); gates[ci].sz *= 1.6; gates[ci].t0 = 0; } // MAX: opens from the centre outward, row by row
    // each sword: gate, launch time, landing spot
    const SW = P.map(([x, y, tt], i) => { const g = gates[i % G], tp = new THREE.Vector3(...WP(x, y, 0)), d = tp.clone().sub(g.p).normalize(), end = tp.clone().addScaledVector(d, -LEN * .32); const L = Math.max(g.t0 + 1.4, tt - FL); g.last = Math.max(g.last, L);
      return { g, x, y, tt, L, E: Math.max(g.t0 + 1.2, L - .32), d, end, q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d), hit: false, gone: false, die: mx ? (o.fin || tt + 2) : tt + .75 }; });
    // the gates are pools of liquid gold: a drop of light falls, rings spread out over 1.5 s; each sword bulges the gold as it pushes out; after the last sword the pool draws back in over 1.5 s
    const OPEN = 1.5, SHUT = 1.5, up = gates.map(g => g.p.y * .64 - g.p.z * .77), u0 = Math.min(...up), u1 = Math.max(...up); // depth: higher on screen = farther away = smaller
    const gm = gates.map((g, i) => { const k = u1 > u0 ? (up[i] - u0) / (u1 - u0) : .5; g.ds = 1.2 - .6 * k; return rippleGate(g.sz * (mx ? 1.2 : 1.35) * g.ds); }); gm.forEach((m, i) => { m.position.copy(gates[i].p); m.scale.set(.72, 1.3, 1); }); // tall ovals
    let tG = 0, dr = 0, sh = 0; C.list.push(dt => { tG += dt; let alive = false;
      gates.forEach((g, i) => { const m = gm[i], u = m.u, a = tG - g.t0, close = g.last + .45, b = tG - close; u.uT.value += dt;
        if (a < 0) { u.uA.value = 0; alive = true; return; } u.uA.value = 1;
        if (b < 0) { const o = Math.min(1, a / OPEN), oe = 1 - Math.pow(1 - o, 3); u.uOpen.value = oe * (1 + .06 * Math.sin(Math.min(1, o) * PI)); u.uFlash.value = Math.max(0, .8 - a * 1.2) + (g.fl ? Math.max(0, (g.fl -= dt * 2.5)) * 1.5 : 0); }
        else { const c = Math.min(1, b / SHUT), ce = c * c * (3 - 2 * c); u.uOpen.value = Math.max(0, 1 - ce); u.uFlash.value = c > .8 ? (c - .8) * 3 : 0; }
        u.uPush.value = g.pt !== undefined ? Math.max(0, 1 - (tG - g.pt) * 2.2) : 0;
        const hx2 = g.p.x / 2, hz2 = g.p.z / 2, hh = g.p.y - C.ground(hx2, hz2);
        if (!g.dr) { g.dr = 1; if (dr++ < (mx ? 16 : 7)) sfx('ripple_drop', { v: mx ? .4 : .55, rate: .85 + Math.random() * .35 }); C.tStar(hx2, hz2, 0xfff3bf, g.sz * .4, { h: hh, life: .2 }); if (mx && i % 6 === 0) kick(.12); }
        if (b < 0 && a < OPEN && Math.random() < (mx ? .15 : .4)) motes(hx2, hz2, 1, [0xffffff, 0xffe066], { h: hh, r: g.sz * .9 * Math.min(1, a / OPEN), spd: .4, up: .2, life: .6, size: .26 }); // sparkles ride the spreading rings
        if (b >= 0 && !g.sh) { g.sh = 1; if (sh++ < (mx ? 10 : 7)) sfx('rift_close', { v: mx ? .3 : .45, rate: 1.1 + Math.random() * .2 }); }
        if (b >= SHUT && !g.end) { g.end = 1; C.tStar(hx2, hz2, 0xffffff, g.sz * .35, { h: hh, life: .2 }); shapes(hx2, hz2, 4, [0xffffff, 0xffe066], 5, { r: .1, h: hh, hr: .3, spd: 1.2, out: 1, vy: .4, grav: .2, life: .5, size: .24 }); }
        if (b < SHUT + .05) alive = true; else u.uA.value = 0; });
      if (!alive) { gm.forEach(m => { C.scene.remove(m); m.material.dispose(); m.geometry.dispose(); }); return false; } return true; });
    // the swords: one instanced mesh (white blade, gold guard), plus a soft gold halo copy
    const geo = swordGeo(), mat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), halo = new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const IM = new THREE.InstancedMesh(geo, mat, N), IH = new THREE.InstancedMesh(geo, halo, N); IM.frustumCulled = IH.frustumCulled = false; IH.renderOrder = 19; C.scene.add(IM, IH);
    const M4 = new THREE.Matrix4(), V = new THREE.Vector3(), S1 = new THREE.Vector3(), S2 = new THREE.Vector3(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0); let t = 0, lastFire = 0, lastHit = 0, ended = false;
    const tEnd = Math.max(...SW.map(s => s.die)) + .2;
    C.list.push(dt => { t += dt;
      SW.forEach((s, i) => { let vis = true, k = 1;
        if (t < s.E || s.gone) vis = false;
        else if (t < s.L) { if (!s.pu) { s.pu = 1; s.g.pt = t; } const u = (t - s.E) / (s.L - s.E), e = 1 - Math.pow(1 - u, 2); V.copy(s.g.p).addScaledVector(s.d, -LEN * (1 - e) * .8); k = .3 + .7 * e; }
        else if (t < s.tt) { const u = (t - s.L) / Math.max(.05, s.tt - s.L); V.copy(s.g.p).lerp(s.end, u * u * .4 + u * .6);
          if (!s.fl) { s.fl = 1; if (t - lastFire > (mx ? .045 : .02)) { lastFire = t; sfx('sword_fire', { v: mx ? .35 : .55, rate: .9 + Math.random() * .3 }); } } }
        else { V.copy(s.end); if (!s.hit) { s.hit = true; if (t - lastHit > (mx ? .06 : .03)) { lastHit = t; sfx('sword_hit', { v: mx ? .35 : .6, rate: .9 + Math.random() * .3 }); }
            shapes(s.x, s.y, mx ? 2 : 6, [0xffffff, 0xffe066], 5, { r: .2, h: .3, hr: .4, spd: 2.5, out: 1, vy: 2, grav: .6, life: .5, size: .3 }); if (!mx || i % 4 === 0) C.tStar(s.x, s.y, 0xfff3bf, mx ? .6 : .8, { h: .4, life: .18 }); if (!mx) { C.tRing(s.x, s.y, 0xffe066, .9, { life: .25 }); kick(.15); } }
          if (!mx && t >= s.die) { s.gone = true; vis = false; lightBurst(s.x, s.y, .7); shapes(s.x, s.y, 10, [0xffffff, 0xffe066, 0xfff3bf], 5, { r: .3, h: .5, hr: .8, spd: 3, out: 1, vy: 3, grav: .4, life: .9, size: .3 }); if (i % 2 === 0) sfx('exp_ting', { v: .3, rate: 1.3 + Math.random() * .4 }); } }
        if (!vis) { IM.setMatrixAt(i, ZERO); IH.setMatrixAt(i, ZERO); return; }
        S1.set(LEN * k, LEN * k, LEN * k); M4.compose(V, s.q, S1); IM.setMatrixAt(i, M4); S2.set(LEN * k * 1.9, LEN * k * 1.06, LEN * k * 1.9); M4.compose(V, s.q, S2); IH.setMatrixAt(i, M4); });
      IM.instanceMatrix.needsUpdate = IH.instanceMatrix.needsUpdate = true; halo.opacity = .3 + .08 * Math.sin(t * 9);
      if (mx && !ended && t >= o.fin - .25) { ended = true; mat.color.setScalar(2.2); halo.opacity = .9; sfx('exp_charge2', { v: .5, rate: 2.2, dur: .25 }); }
      if (t >= tEnd) { C.scene.remove(IM, IH); IM.dispose(); IH.dispose(); mat.dispose(); halo.dispose(); return false; } return true; });
    if (!mx) { sfx('wind_charge', { v: .3, rate: 1.9, dur: .5 }); C.tStar(hx, hy, 0xffe066, .8, { h: 1.6, life: .25 }); motes(hx, hy, 14, [0xffffff, 0xffe066], { r: 1.2, in: 1, h: .3, hr: 2, spd: 1.5, up: .4, life: .5, size: .3 }); return; }
    if (mx) { const tAll = Math.max(...gates.map(g => g.t0)) + 1.5; at(tAll * 1000, () => { sfx('sword_shing', { v: .7, rate: .8 }); kick(.5); gm.forEach((m, i) => at(i * 12, () => { const g = gates[i]; g.fl = 1; C.tStar(g.p.x / 2, g.p.z / 2, 0xffffff, g.sz * .6, { h: g.p.y - C.ground(g.p.x / 2, g.p.z / 2), life: .3 }); })); }); }
    // ---- MAX: a gold-tinted sky, light pouring into the gates, the barrage, then the forest of swords bursts ----
    dimSky(hx, hy, 0x1a1204, .45, .35, (o.fin || 5) - .2, .8); window.__pull && window.__pull(.3, 500, (o.fin || 5) * 1000, 900); SN2() && SN2().duck((o.fin || 5) + 1);
    sfx('aurora_pad', { v: .4, rate: .8 }); sfx('exp_charge2', { v: .45, rate: .6, dur: 2.4 }); sfx('rock_rumble', { v: .35, rate: 1.4 }); C.lines && C.lines(700, { col: '255,232,160', n: 70 });
    for (let i = 0; i < 60; i++) at(i * 40, () => { const g = gates[(Math.random() * G) | 0]; motes(g.p.x / 2, g.p.z / 2, 3, [0xffffff, 0xffe066], { h: g.p.y - C.ground(g.p.x / 2, g.p.z / 2), r: 1.2, in: 1, spd: 1.4, life: .5, size: .3 }); });
    at(((P[0] && P[0][2]) || 1.5) * 1000 - 300, () => { sfx('sword_shing', { v: 1 }); sfx('exp_ting', { v: .8, rate: .7 }); kick(.6); });
    at((o.fin || 5) * 1000, () => { sfx('exp_boom', { v: 1, rate: .9 }); sfx('ice_shatter', { v: .6, rate: 1.4 }); sfx('exp_ting', { v: 1, rate: .6 }); bigHit(1.5); shk(700, .03); kick(1.6); C.lines && C.lines(600, { col: '255,240,200', n: 80 });
      SW.forEach((s, i) => { s.gone = true; if (i % 12 === 0) at((i / N) * 250, () => { lightBurst(s.x, s.y, 1.2); beamPillar(s.x, s.y, .5, 10, 0xfff3bf, .5, { a: .8, k: 1.3 }); }); if (i % 3 === 0) shapes(s.x, s.y, 3, [0xffffff, 0xffe066, 0xfff3bf], 5, { r: .3, h: .5, hr: 1, spd: 4, out: 1, vy: 4, grav: .5, life: 1.2, size: .32 }); });
      for (let i = 0; i < 3; i++) at(i * 120, () => shock(ax, ay, 4 + i * 3, { c1: 0xffffff, c2: 0xffe066, c3: 0xff9f1a, dur: .7 })); });
  },
  kuro5: o => { // 影縫い: kunai pin the enemies' shadows — bound by violet threads — then shadow hands rise and drag them down. MAX 月蝕: eclipse — a red-ringed black moon, Kuro is behind every enemy at once; one sheathe and they all fall
    const mx = (o.lv || 1) >= 4, at = timeline(), DC = PAL.dark, P = (o.pts || []).slice(0, mx ? 60 : 12), BT = o.bt || 1.6, DL = o.dl || .3;
    if (!mx) { const [hx, hg, hz] = WP(o.hx, o.hy, 1.1); sfx('wb_swing', { v: .4, rate: 1.9 });
      P.forEach(([ex, ey], i) => { const b = new THREE.Vector3(...WP(ex, ey, .05)); at(i * 40, () => kunai(new THREE.Vector3(hx, hg, hz), b, Math.max(.12, DL - i * .04), () => { // stuck in the shadow
        sfx('wb_slice', { v: .3, rate: 2.2 }); C.tSparks(ex, ey, DC.b, 6, { spd: 2.5, size: .12, h: .1 }); rune(ex, ey, .55, 'dark', BT + .2, { spin: 2 });
        const [px, pg, pz] = WP(ex, ey), th = []; for (let k = 0; k < 4; k++) { const a = k / 4 * 6.283; th.push(tubeLine(new THREE.Vector3(px + Math.cos(a) * .9, pg + .05, pz + Math.sin(a) * .9), new THREE.Vector3(px, pg + 1, pz), .035, 0xd08cff, .2)); }
        anim(th, BT, (t, u) => th.forEach(l => { l.material.opacity = .9 * env(u, .1, .15) * (.7 + .3 * Math.sin(t * 20)); })); })); });
      at((DL + BT - .25) * 1000, () => { sfx('rock_spike', { v: .5, rate: .7 }); P.forEach(([ex, ey]) => { const pc = []; for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283; pc.push({ x: ex + Math.cos(a) * .45, y: ey + Math.sin(a) * .45, delay: k * .02, h: 1.1 + Math.random() * .4, s: .55 }); }
        spikes(pc, 'spike', 0x12061f, 0xbe4bdb, { glow: 1.2, hold: .35, tilt: 1.4 }); }); });
      at((DL + BT) * 1000, () => { kick(.5); P.forEach(([ex, ey]) => { darkBurst(ex, ey, 1.2); smoke(ex, ey, 4, { c: 0x1a0b2e, size: 1, h: .2, up: -.2, life: .8 }); }); });
      return; }
    // ---- MAX 月蝕 ----
    const hx = o.hx, hy = o.hy, [wx, gy, wz] = WP(hx, hy), CUT = DL + BT, TOT = CUT + 1.4;
    dimSky(hx, hy, 0x000000, .88, .25, CUT - .1, .9); window.__pull && window.__pull(.3, 300, CUT * 1000, 700); SN2() && SN2().duck(TOT);
    sfx('exp_charge2', { v: .6, rate: .5, dur: CUT }); sfx('blast_roar', { v: .3, rate: .5, dur: 1 });
    const ec = billboard(eclipseTex(), 7, 7, false), eh = billboard(glowTex(), 12, 12, true, 0xff2040); for (const q of [ec, eh]) q.position.set(wx + 2, gy + 6.5, wz - 1.2);
    anim([ec, eh], TOT, (t, u) => { const k = Math.min(1, t / .5); ec.material.opacity = env(u, .1, .2); eh.material.opacity = .3 * env(u, .1, .25) * (.8 + .2 * Math.sin(t * 7)); const s = .7 + .3 * k; ec.scale.set(s, s, 1); ec.rotation.z = t * .2; });
    at(DL * 1000, () => { // Kuro is already behind each of them: a shadow afterimage and a red glint per enemy, silence
      sfx('wb_swing', { v: .8, rate: 1.4 }); C.hitStop && C.hitStop(120);
      P.forEach(([ex, ey], i) => at(i * 14, () => { motes(ex, ey - .3, 8, 0x2b1640, { h: .3, hr: 1.2, r: .25, up: .2, spd: .1, life: 1.2, size: .55, k: .5 }); smoke(ex, ey - .3, 3, { c: 0x0a0410, size: .9, h: .5, up: .1, life: BT, spd: .05 }); C.tStar(ex, ey - .3, 0xff2a4a, .45, { h: 1, life: .3 }); slash(ex, ey, rnd(0, 6.28), { s: 1.6, h: .8, el: 'dark', c1: 0xffffff, c2: 0xff2a4a, c3: 0x1a0b2e, dur: .18, tilt: .5 }); })); });
    at((CUT - .3) * 1000, () => { sfx('metalClick', { v: .8 }); sfx('exp_ting', { v: .9, rate: .4 }); C.lines && C.lines(350, { col: '255,40,70', n: 80 }); // the sheathe: one thin line of light across the screen
      const [lx, lg, lz] = WP(hx, hy, 1); const ln = new THREE.Mesh(new THREE.PlaneGeometry(80, .12), glowAdd(0xffffff)); ln.rotation.x = CAMX; ln.position.set(lx, lg + 1, lz); ln.renderOrder = 24; C.scene.add(ln); anim([ln], .3, (t, u) => { ln.scale.y = 1 + u * 6; ln.material.opacity = 1 - u; }); });
    at(CUT * 1000, () => { // everything falls at once
      sfx('wb_slice', { v: 1, rate: .7 }); sfx('exp_boom', { v: .8, rate: .7 }); sfx('rock_boom', { v: .6, rate: .9 }); bigHit(1.8); shk(700, .03); kick(1.6);
      P.forEach(([ex, ey], i) => at(i * 10, () => { const a = rnd(0, 3); slash(ex, ey, a, { s: 3.4, h: .8, el: 'dark', c1: 0xffffff, c2: 0xff2a4a, c3: 0x2b0010, dur: .45, tilt: .3 }); slash(ex, ey, a + PI / 2, { s: 3.4, h: .8, el: 'dark', c1: 0xffffff, c2: 0xbe4bdb, c3: 0x1a0b2e, dur: .45, tilt: .3, flip: 1 }); C.tStar(ex, ey, 0xffffff, .9, { h: .8, life: .18 });
        darkBurst(ex, ey, 1.4); C.tSparks(ex, ey, 0xff2a4a, 8, { spd: 5, size: .16 }); }));
      for (let i = 0; i < 2; i++) at(i * 120, () => shock(hx, hy, 6 + i * 3, { c1: 0xffffff, c2: 0xff2a4a, c3: 0x2b0010, dur: .6 })); dimSky(hx, hy, 0x5a0010, .35, .02, .05, .5); });
  },
  kuro6: o => { // 影領域: the ground turns to living ink — enemies crawl, shadow blades cut from below. MAX 黒猫領域展開: domain expansion — a dark dome, red eyes everywhere, then a giant shadow-cat maw bites it shut
    const mx = (o.lv || 1) >= 4, at = timeline(), x = o.x, y = o.y, R = o.r || 2, T = o.t || 4, DL = o.dl || .3, [wx, gy, wz] = WP(x, y), DC = PAL.dark;
    const ink = inkDisc(x, y, R * 1.05); anim([ink.m], DL + T + .5, (t, u) => { ink.u.uT.value = t; ink.u.uR.value = Math.min(1, t / (DL + .25)) * (t > DL + T ? Math.max(0, 1 - (t - DL - T) / .5) : 1); ink.u.uRed.value = mx ? Math.min(1, t / 1.2) : 0; });
    sfx('blast_roar', { v: mx ? .5 : .25, rate: mx ? .45 : .8, dur: .8 }); rune(x, y, R * .9, 'dark', DL + T, { spin: -.6 });
    const cut = () => { const ex = x + rnd(-R, R) * .8, ey = y + rnd(-R, R) * .8, E = o.en && o.en.length ? o.en[(Math.random() * o.en.length) | 0] : [ex, ey]; slash(E[0], E[1], rnd(0, 6.28), { s: rnd(1.2, 2), h: .5, el: 'dark', c1: 0xf3d9fa, c2: mx ? 0xff2a4a : DC.b, c3: DC.d, dur: .22, tilt: rnd(.2, 1) }); C.tSparks(E[0], E[1], DC.b, 3, { spd: 2, size: .1 }); };
    let tb = 0, acc = 0, rate = mx ? .07 : .22; C.list.push(dt => { tb += dt; if (tb < DL) return true; acc += dt; while (acc > rate) { acc -= rate; cut(); if (Math.random() < .3) sfx('wb_slice', { v: .15, rate: 1.8 + Math.random() * .6 }); } if (Math.random() < .5) motes(x + rnd(-R, R) * .8, y + rnd(-R, R) * .8, 1, DC.b, { h: .1, r: .2, up: .8, spd: .1, life: 1, size: .3, k: .8 }); return tb < DL + T; });
    if (!mx) return;
    // ---- MAX 黒猫領域展開 ----
    const TOT = DL + T + 1.4; dimSky(x, y, 0x0c0016, .7, .3, DL + T - .2, .8); window.__pull && window.__pull(.3, 400, (DL + T) * 1000, 800); SN2() && SN2().duck(TOT);
    sfx('exp_charge2', { v: .6, rate: .45, dur: 1.2 }); C.lines && C.lines(600, { col: '190,75,219', n: 60 }); kick(1);
    const du = { uA: { value: 0 }, uTime: { value: 0 } }, dm = new THREE.Mesh(new THREE.SphereGeometry(R * 2, 48, 24, 0, PI * 2, 0, PI / 2), new THREE.ShaderMaterial({ uniforms: du, vertexShader: DOVS, fragmentShader: DDFS, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    dm.position.set(wx, gy, wz); dm.renderOrder = 7; C.scene.add(dm);
    anim([dm], DL + T + .15, (t, u) => { du.uTime.value = t; const k = Math.min(1, t / .6), e = 1 - Math.pow(1 - k, 3); dm.scale.set(e, e * .6, e); du.uA.value = .48 * env(u, .08, .03); });
    for (let i = 0; i < 26; i++) at(500 + i * 120, () => { const a = Math.random() * 6.283, r = R * rnd(.6, 1.6), ex = x + Math.cos(a) * r * .9, ey = y + Math.sin(a) * r * .6, h = rnd(.6, 3.5); // red eyes opening in the dark
      for (const s of [-1, 1]) C.tStar(ex + s * .16, ey, 0xff2a4a, .35, { h, life: .5 }); });
    // the maw: a ring of shadow fangs rises from the ground while another ring descends from above — then CHOMP
    const BITE = DL + T; at((BITE - .7) * 1000, () => { sfx('blast_roar', { v: .8, rate: .6, dur: .7 }); shk(600, .012);
      const top = new THREE.Group(), bot = new THREE.Group(), fm = toonMat(0x0a0410, 0xff2a4a, 1.3), n = 22; top.position.set(wx, gy + 9, wz); bot.position.set(wx, gy - 3.4, wz);
      for (let i = 0; i < n; i++) { const a = i / n * 6.283, rr = R * 2 * .92; for (const [G, dir] of [[top, -1], [bot, 1]]) { const f = new THREE.Mesh(geo('spike'), fm); f.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr); f.scale.set(1.3, 2 * (i % 2 ? 1.25 : 1), 1.3); f.rotation.set(dir < 0 ? PI : 0, 0, 0); f.rotateOnWorldAxis(new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)), -dir * .35); G.add(f); } }
      C.scene.add(top, bot); for (const s of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(.7, 16, 10), glowAdd(0xff2a4a)); eye.scale.set(1.4, .5, .5); eye.position.set(s * 2.6, 6.2, -R * 2); top.add(eye); }
      anim([top, bot], 1.35, (t, u) => { const c = Math.min(1, t / .7), e = c < .8 ? c / .8 * .6 : .6 + .4 * Math.pow((c - .8) / .2, 3); top.position.y = gy + 9 - 8 * e; bot.position.y = gy - 3.4 + 3.5 * Math.min(1, t / .3); if (t > 1) { const k2 = Math.max(.001, 1 - (t - 1) / .35); top.scale.setScalar(k2); bot.scale.setScalar(k2); } }); });
    at(BITE * 1000, () => { // CHOMP
      sfx('rock_boom', { v: 1, rate: .6 }); sfx('exp_boom', { v: .9, rate: .55 }); sfx('wb_slice', { v: 1, rate: .5 }); bigHit(2); shk(800, .036); kick(1.8);
      for (let i = 0; i < 3; i++) at(i * 100, () => shock(x, y, R * (1 + i * .5), { c1: 0xffffff, c2: 0xff2a4a, c3: 0x1a0b2e, dur: .6 })); dimSky(x, y, 0x50001a, .4, .02, .08, .5);
      (o.en || []).slice(0, 40).forEach(([ex, ey]) => { darkBurst(ex, ey, 1.6); C.tSparks(ex, ey, 0xff2a4a, 6, { spd: 4, size: .15 }); }); C.tShard(x, y, 0x2b1640, 40, { size: .3, spd: 9, up: 10, y0: 2 }); smoke(x, y, 30, { c: 0x12061f, r: R, size: 2.4, spd: 5, up: .5, life: 1.4, h: .3 }); });
  },
  taromt: o => { // the 大地の怒り mountain: bursts up on the enemy road, castle-sized, and stays as a barrier until it crumbles (or a fire spell blows it up)
    const [wx, gy, wz] = WP(o.x, o.y);
    if (o.drop) { // 天割り: adopt the mountain that just fell nearby; the game can be a little ahead of the VFX (slow-mo, lag), so wait for it to land (≤2.5 s), else place one
      let tw = 0; const take = () => { let bi = -1, bd = 3.5; DROPMT.forEach((d, i) => { const dd = Math.hypot(d.x - o.x, d.y - o.y); if (dd < bd) { bd = dd; bi = i; } }); return bi >= 0 ? DROPMT.splice(bi, 1)[0] : null; };
      const adopt = M => { const { grp, mats } = M, p0 = grp.position.clone(); MTS[o.id] = { grp, mats, x: o.x, y: o.y, lotus: M.lotus || o.lotus }; let t = 0;
        if (M.lotus || o.lotus) C.list.push(dt => { if (!MTS[o.id] || MTS[o.id].grp !== grp) return false; if (Math.random() < .25) motes(o.x + rnd(-2.6, 2.6), o.y + rnd(-2.6, 2.6), 1, 0xd8f4ff, { h: .2, r: .2, up: .3, spd: .2, life: 1.4, size: .45 }); return true; }); // the lotus breathes cold
        C.list.push(dt => { t += dt; const u = Math.min(1, t / .25); if (!MTS[o.id] || MTS[o.id].grp !== grp) return false; grp.position.set(p0.x + (wx - p0.x) * u, p0.y, p0.z + (wz - p0.z) * u); const g = 1.8 - 1.4 * Math.min(1, t / 2.5); if (!(M.lotus || o.lotus)) mats.forEach(m => { if (m.uniforms.uGlow) m.uniforms.uGlow.value = g; if (m.uniforms.uClip) m.uniforms.uClip.value = 999; }); return t < 2.5; }); };
      C.list.push(dt => { tw += dt; const M = take(); if (M) { adopt(M); return false; } if (tw > 2.5 && o.lotus) return false; if (tw > 2.5) { const m = mkMeteor(); m.grp.position.set(wx, gy - .45, wz); m.grp.scale.setScalar(1.3); m.mats[0].uniforms.uHeat.value = .25; C.scene.add(m.grp); adopt(m); return false; } return true; });
      return; }
    const { grp, mats } = mkMount(false); grp.scale.setScalar(1.65); grp.position.set(wx, gy - 14, wz); C.scene.add(grp); MTS[o.id] = { grp, mats, x: o.x, y: o.y };
    const SN = typeof Snd !== 'undefined' ? Snd : null; SN && SN.sfx('rock_boom', { v: 1, rate: .7 });
    bigHit(1.3); shk(600, .028); shock(o.x, o.y, 3.4, { c1: 0xffffff, c2: 0xffd27a, c3: 0xb07a3a, dur: .6 }); later(120, () => shock(o.x, o.y, 4.6, { c1: 0xffe8a8, c2: 0xd9a066, c3: 0x8b5e34, dur: .7 }));
    rockBurst(o.x, o.y, 3.2); smoke(o.x, o.y, 22, { c: 0xb59a7a, r: 2.4, size: 2.6, spd: 4.5, up: .5, life: 1.6, h: .2 }); C.tShard(o.x, o.y, 0x7a5636, 26, { size: .22, spd: 6, up: 9 });
    let t = 0; C.list.push(dt => { t += dt; const u = Math.min(1, t / .45), e = u < 1 ? 1 - Math.pow(1 - u, 3) : 1, os = u < 1 ? 0 : Math.max(0, .35 * Math.sin((t - .45) * 18) * Math.exp(-(t - .45) * 6));
      if (!MTS[o.id] || MTS[o.id].grp !== grp) return false; grp.position.y = gy - 14 + 14 * e + os; grp.rotation.y = Math.sin(t * 40) * .02 * (1 - e); return u < 1 || t < 1.2; });
  },
  taromtgone: o => { const M = MTS[o.id]; if (!M) return; delete MTS[o.id]; if (M.lotus || o.lotus) return lotusShatter(M, o.x, o.y); const { grp, mats } = M, y0 = grp.position.y; let t = 0;
    const SN = typeof Snd !== 'undefined' ? Snd : null; SN && SN.sfx('rock_rumble', { v: .5, rate: 1.2, dur: .9 }); rockBurst(o.x, o.y, 2); smoke(o.x, o.y, 14, { c: 0xb59a7a, r: 2.2, size: 2, spd: 2.5, up: .4, life: 1.4, h: .2 });
    C.list.push(dt => { t += dt; const u = Math.min(1, t / .9); grp.position.y = y0 - 9 * u * u; grp.position.x += Math.sin(t * 60) * .03; if (Math.random() < .5) C.tShard(o.x + (Math.random() - .5) * 3, o.y + (Math.random() - .5) * 3, 0x7a5636, 2, { size: .16, spd: 2, up: 4 });
      if (u >= 1) { C.scene.remove(grp); mats.forEach(m => m.dispose()); return false; } return true; });
  },
  tarolava: o => { // 🔥 + ⛰️ reaction: the mountain glows red-hot, blows apart, and leaves a lava pool
    const M = MTS[o.id], x = o.x, y = o.y, T = o.t || 8; const SN = typeof Snd !== 'undefined' ? Snd : null, snd = (n, oo) => SN && SN.sfx(n, oo);
    if (M) { delete MTS[o.id]; const { grp, mats } = M; let t = 0; snd('exp_charge2', { v: .6, rate: 1.8, dur: .35 });
      C.list.push(dt => { t += dt; const u = Math.min(1, t / .3); mats.forEach(m => { m.uniforms.uCol.value.lerp(new THREE.Color(0xff4a10), .15); m.uniforms.uGlow.value = .4 + u * 2.5; }); grp.position.x += Math.sin(t * 90) * .05 * u;
        if (u >= 1) { C.scene.remove(grp); mats.forEach(m => m.dispose()); return false; } return true; }); }
    later(300, () => { snd('exp_boom', { v: 1, rate: .9 }); snd('rock_boom', { v: .8, rate: 1.1 }); bigHit(1.3); shk(650, .03);
      boomFX(x, y, 2.6); fireBurst(x, y, 2.6); rockBurst(x, y, 3); C.tShard(x, y, 0xff6a1a, 30, { size: .2, spd: 7, up: 10 });
      for (let i = 0; i < 3; i++) later(i * 110, () => shock(x, y, 2.4 + i * 1.1, { c1: 0xffffff, c2: 0xffb030, c3: 0xc0101e, dur: .6 }));
      // the lava pool
      // a flattened, churning dome of molten rock (dark crust + glowing veins), plus a hot glowing core layer
      mfx('sphere', { x, y, h: -.05, sx: 2 * 2.4, sy: .35, sz: 2 * 2.4, dur: T, in: .04, out: .9, ns: [3, 3], scroll: [.12, -.18], c1: 0xffffb0, c2: 0xffa030, c3: 0xff4a10, base: .02, k: 1.6, grow: u => { const g = .35 + .65 * Math.min(1, u * T / .5); return [g, 1, g]; } });
      mfx('sphere', { x, y, h: -.02, sx: 2 * 1.7, sy: .3, sz: 2 * 1.7, dur: T, in: .06, out: .88, ns: [5, 5], scroll: [-.2, -.35], add: 1, a: 1, k: 1.4, c1: 0xffffff, c2: 0xffe070, c3: 0xff7a20, base: .1 });
      const nb = Math.round(T / .15); for (let i = 0; i < nb; i++) later(i * 150, () => { const a = Math.random() * 6.283, r = 2.2 * Math.sqrt(Math.random()), px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
        flames(px, py, 2, { r: .3, size: .6, up: .7, life: .6, c1: 0xff4a10, c2: 0xffb030 }); if (i % 3 === 0) smoke(px, py, 1, { c: 0x3a2a24, size: 1.2, up: .5, life: 1.4, h: .2 }); if (i % 2 === 0) motes(px, py, 2, [0xffd040, 0xff6a1a], { r: .3, h: .1, spd: .6, up: 1.6, life: .7, size: .12, ember: 1 }); });
    });
  },
  taro4: o => { // golem stamp: a giant stone fist drops from the sky
    rune(o.x, o.y, o.r, 'stone', 2.2, { spin: .2, under: 1 }); smoke(o.x, o.y, 6, { c: 0x6b5a48, r: o.r, size: 1.2, up: .1, life: 1 });
    later(300, () => fall(o.x, o.y, 'boulder', { el: 'stone', s: 4.2, dur: .75, H: 20, dx: 1, dz: 1, onHit: (x, y) => { rockBurst(x, y, 2.6); for (let i = 0; i < 3; i++) later(i * 120, () => C.tRing(x, y, PAL.stone.a, o.r * (.7 + i * .35), { life: .5, k: .9 })); const pc = []; for (let i = 0; i < 22; i++) { const a = i / 22 * 6.28, r = o.r * rnd(.5, 1.05); pc.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, delay: r * .07, h: rnd(1, 2.1), s: rnd(1.1, 1.6) }); } spikes(pc, 'spike', 0x8b5e34, 0xffc078, { glow: .4, hold: 1 }); shk(500, .02); } })); },

  // ===== ✨ MOMO =====
  momo0: o => { const cx = o.cx ?? 0, cy = o.cy ?? 0; beamPillar(cx, cy, 1.6, 12, PAL.light.c, 1.8, { a: .42, k: .8 }); rune(cx, cy, 2.2, 'light', 1.8); for (let i = 0; i < 20; i++) later(i * 60, () => { shapes(cx, cy, 2, [0xfff9db, 0xffd8e8], 4, { r: 2, h: 4, hr: 2, spd: .3, vy: -.6, grav: 0, life: 1.6, size: .2 }); motes(cx, cy, 3, PAL.light.b, { r: 1.6, up: 2.5, spd: .2, life: 1, size: .22 }); }); },
  momo1: o => { const cx = o.cx ?? 0, cy = o.cy ?? 0; dome(cx, cy, 3.6, PAL.light.c, o.t || 8, { a: .55 }); rune(cx, cy, 3.2, 'light', 1.4); motes(cx, cy, 30, PAL.light.b, { r: 3, up: 3, spd: .4, life: 1.2, size: .22 }); },
  momo2: o => { (o.heroes || [[o.hx, o.hy]]).forEach(([x, y]) => { rune(x, y, 1, 'light', 1.4, { spin: 2 }); beamPillar(x, y, .7, 5, PAL.light.c, 1.2, { a: .38, k: .8 }); shapes(x, y, 16, [0xffffff, 0xfff9db, 0xffe8a1], 4, { r: .6, h: 1.3, hr: .8, spd: 1.6, vy: .4, grav: .2, life: 1.6, size: .24 }); }); },
  momo3: o => { rune(o.x, o.y, o.r, 'light', 2.6); (o.pts || []).forEach((p, i) => later(220 + i * 80, () => fall(p[0], p[1], 'spear', { el: 'light', s: .9, dur: .32, H: 12, dx: 1.5, dz: 1, onHit: (x, y) => lightBurst(x, y, .7) }))); },
  momo4: o => { // heaven's gate: sky pillar, falling feathers, rings of light
    const cx = o.hx, cy = o.hy, v = o.view || { x: cx, y: cy, w: 8, h: 6 }; beamPillar(cx, cy, 3, 16, PAL.light.c, 3.2, { a: .38, k: .8 }); beamPillar(cx, cy, 1.2, 16, PAL.light.b, 3.2, { a: .4, k: .8 }); rune(cx, cy, 3.8, 'light', 3.2, { spin: .4 });
    for (let i = 0; i < 4; i++) later(300 + i * 400, () => C.tRing(cx, cy, PAL.light.b, 3 + i * 1.6, { life: .6, k: .9 }));
    for (let i = 0; i < 70; i++) later(i * 40, () => shapes(v.x + rnd(-v.w, v.w) * .5, v.y + rnd(-v.h, v.h) * .5, 1, [0xffffff, 0xfff9db, 0xffe8a1], 4, { r: .1, h: 6, hr: 2, spd: .2, vy: -1, grav: 0, life: 2.6, size: .26 }));
    (o.en || []).slice(0, 40).forEach(([x, y], i) => later(500 + i * 25, () => { beamPillar(x, y, .35, 6, PAL.light.c, .6, { a: .45, k: .8 }); lightBurst(x, y, .6); })); },

  // ===== 🌑 KURO =====
  kuro7: o => { // 宵断ち / 黒月閃 (Yami's 次元斬り, from the clip): the katana cuts, a black ink fin sweeps straight at the enemy leaving a thin black line; then along that path a band of space opens — slid sideways and colour-inverted, spiky edges, gray around it (window.__band) — and on the sheathe (鍔鳴り) it shuts and everything on the line is cut. MAX: a black flame pillar rises from Kuro to the sky while the blade is drawn; a gray flash on the stroke.
    const mx = (o.lv || 1) >= 4, at = timeline(), hx = o.hx, hy = o.hy, P = o.pts || [[1, 0, .45]], LEN = o.len || 7, [hwx, hgy, hwz] = WP(hx, hy);
    const V = (x, y, h = 0) => { const [a, b, c] = WP(x, y, h); return new THREE.Vector3(a, b, c); }, band = (x1, y1, x2, y2, op) => window.__band && window.__band(V(x1, y1, 1), V(x2, y2, 1), op);
    const K = mx ? null : katana(2.2); if (K) K.root.position.set(hwx, hgy + 1.1, hwz); /* v93: no katana in the MAX */ smoke(hx, hy, 4, { c: 0x080808, r: .6, size: 1, up: .5, life: .6 }); if (!mx) sfx('whoosh', { v: .35, rate: 1.5 });
    if (!mx) { // each cut: the blade sweeps, a hero-sized ink fin runs at the target, a thin band of space opens along it and shuts
      const yaw0 = Math.atan2(P[0][1], P[0][0]); K.aim(yaw0 + 1.3); let tk = 0; const tEnd = Math.max(...P.map(p => p[2])) + .5;
      C.list.push(dt => { tk += dt; K.root.position.y = hgy + 1.1 + Math.sin(tk * 3) * .05; K.glow(.3 + .2 * Math.sin(tk * 8)); if (tk >= tEnd + .3) { K.dispose(); return false; } K.fade(tk > tEnd ? 1 - (tk - tEnd) / .3 : Math.min(1, tk / .15)); return true; });
      P.forEach(([ux, uy, t], i) => { const yaw = Math.atan2(uy, ux), fl = i % 2, x1 = hx + ux * .3, y1 = hy + uy * .3, x2 = hx + ux * LEN, y2 = hy + uy * LEN;
        at(Math.max(0, t - .18) * 1000, () => K.swing(yaw + (fl ? -1.3 : 1.3), yaw + (fl ? 1.3 : -1.3), .16));
        at(Math.max(0, t - .1) * 1000, () => { sfx('wb_slice', { v: .6, rate: .8 + i * .08 }); sfx('whoosh', { v: .5, rate: 1.1 }); kick(.35);
          finRun(x1, y1, x2, y2, 4.5, .4, { sw: .1, scarT: .5, bolt: 4, boltHold: .25, boltFade: .25 }); }); });
      return; }
    // ---- MAX 黒月 (v93, was 黒月閃; no katana; blood-red disk/rim/veins): darkness gathers into a black orb (a black hole: accretion disk + space bending around it); dark streams spiral in; it slowly compresses to a point and stops — silence, a white glint — then bursts to full size and is fired at the crowd (any direction), slow and heavy, black lightning left along its path ----
    const DL = o.dl || 3.6, FIN = o.fin || DL + 2.6, RX = o.rx || [], ST = RX.find(r => r.k !== 'fire'), FR = RX.find(r => r.k === 'fire'), YY = ST ? ST.t : o.yy || 0, TR = FIN - DL, [ux, uy] = P[0], L = LEN, yaw = Math.atan2(uy, ux), R1 = 3, R2 = 6, H0 = 3.2, GA = 2, GB = DL - .5; // gather 0..GA (grow to R1), shrink GA..GB (to a point), hold GB..DL, fire
    const sx = hx + ux * 2.2, sy = hy + uy * 2.2, exx = hx + ux * L, eyy = hy + uy * L, op = (x, y) => { const [a, b, c] = WP(x, y, H0); return new THREE.Vector3(a, b, c); };
    dimSky(hx, hy, 0x050505, .65, .6, FIN + .6, 1); window.__pull && window.__pull(.3, 600, (FIN + .8) * 1000, 900); SN2() && SN2().duck(FIN + 1.2);
    sfx('rock_rumble', { v: .5, rate: .6 }); sfx('exp_charge2', { v: .5, rate: .45, dur: GB });
    const OB = blackOrb(R1); OB.g.position.copy(op(sx, sy)); let pk = 0, zt = 0, mt = 0, trt = 0, rad = .01;
    const stream = () => { // C: a thin dark stream spiralling in from around the orb
      const c = OB.g.position, a0 = Math.random() * 6.28, r0 = rnd(9, 16), h0 = rnd(-3, 7), pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24, a = a0 + u * 2.6, r = r0 * (1 - u) + rad * .6 * u; pts.push(new THREE.Vector3(c.x + Math.cos(a) * r, c.y + h0 * (1 - u), c.z + Math.sin(a) * r * .8)); }
      const tb = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, rnd(.05, .12), 4), new THREE.MeshBasicMaterial({ color: Math.random() < .2 ? 0xffffff : 0x000000, transparent: true, opacity: .85, depthWrite: false, toneMapped: false })); tb.renderOrder = 21; C.scene.add(tb);
      const N = tb.geometry.index.count, seg = N / 48 | 0, len = 14; let tt = 0; const dur = rnd(.35, .55);
      C.list.push(dt => { tt += dt; const u = tt / dur, head = Math.min(48, Math.floor(u * (48 + len))), tail = Math.max(0, head - len); tb.geometry.setDrawRange(tail * seg, (head - tail) * seg); if (u >= 1) { C.scene.remove(tb); tb.geometry.dispose(); tb.material.dispose(); return false; } return true; }); };
    const zapOrb = (k = 1) => { const n = new THREE.Vector3(rnd(-1, 1), rnd(-.6, 1), rnd(-1, 1)).normalize(), a = OB.g.position.clone().add(n.clone().multiplyScalar(rad * .95)); zapBolt(a, a.clone().add(n.multiplyScalar(rnd(2.5, 6) * k)).add(new THREE.Vector3(0, rnd(-1, 1), 0)), 1.1); if (Math.random() < .5) sfx('rift_crack', { v: .18, rate: 1.4 + Math.random() * .6 }); };
    const ring = (r1, col, dur) => { const [wx, gy, wz] = WP(hx, hy, .1), m = new THREE.Mesh(new THREE.RingGeometry(.8, 1, 64), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .9, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.rotation.x = -PI / 2; m.position.set(wx, gy, wz); m.renderOrder = 10; C.scene.add(m); let tt = 0;
      C.list.push(dt => { tt += dt; const u = tt / dur; m.scale.setScalar(.5 + r1 * (1 - Math.pow(1 - u, 2.5))); m.material.opacity = .9 * (1 - u); if (u >= 1) { C.scene.remove(m); m.geometry.dispose(); m.material.dispose(); return false; } return true; }); };
    let BF = 0; if (ST) at(ST.t * 1000, () => { if (ST.k === 'yy') { window.__killBar && window.__killBar(ST.bx, ST.by, ST.x, ST.y); cancelPuff(ST.x, ST.y); } else if (ST.k === 'grav') bhGrav(ST); else if (ST.k === 'ice') bhIce(ST); else if (ST.k === 'storm') bhStorm(ST); }); // v96: the reaction plays from here (not from a game event), so it also shows outside waves
    if (FR) at(FR.t * 1000, () => { BF = 1; bhFireTrail(FR, ST ? ST.x : exx, ST ? ST.y : eyy, Math.max(.1, (ST ? ST.t : FIN) - FR.t)); });
    let lx = sx, ly = sy; C.list.push(dt => { pk += dt; OB.u.uT.value = pk; let x = lx, y = ly; /* v94: keep the last spot — it used to jump back next to Kuro while fading */
      if (pk < GA) { const u = pk / GA; rad = Math.max(.01, R1 * (1 - Math.pow(1 - u, 2))); }                                   // ① gather: the orb grows as the darkness pours in
      else if (pk < GB) { const u = (pk - GA) / (GB - GA); rad = R1 * (1 - .82 * (u * u * (3 - 2 * u))); }                    // ② it slowly compresses toward a point
      else if (pk < DL) { rad = R1 * .18 * (1 + .06 * Math.sin(pk * 40)); }                                                    // ③ held at its smallest — silence
      else if (YY && pk >= YY && ST && ST.k === 'grav') { const w = pk - YY; if (w < 1.3) { rad = R2 * (1 + .35 * w / 1.3 + .05 * Math.sin(pk * 30)); mt -= dt; if (mt <= 0) { mt = .04; stream(); } } else { const f = Math.max(0, 1 - (w - 1.3) / .12); rad = R2 * 1.35 * f; OB.u.uA.value = f; OB.u.uDisk.value = f; if (f <= 0) { OB.dispose(); window.__lens && window.__lens(null, 0, 0); return false; } } } // ⛰️ it stops and swallows the mountain, then collapses
      else if (YY && pk >= YY && ST && ST.k === 'yy') { OB.dispose(); window.__lens && window.__lens(null, 0, 0); sfx('snap', { v: .5, rate: .7 }); // 相殺 (v99, user): the black hole is gone in an instant — 'pop' — and only a cloud of dark smoke is left where it was
        smoke(x, y, 18, { c: 0x161616, r: R2 * .45, size: 2.6, spd: .4, up: .35, life: 1.9, h: H0 }); smoke(x, y, 10, { c: 0x6a6a6a, r: R2 * .4, size: 2.2, spd: .5, up: .45, life: 2.1, h: H0 }); shapes(x, y, 12, [0x050505, 0x2a2a2a], 3, { r: R2 * .4, h: H0, hr: R2 * .3, spd: .5, out: 1, vy: -.2, grav: .3, life: 1.6, size: .14 }); return false; }
      else if (YY && pk >= YY) { const f = Math.max(0, 1 - (pk - YY) / .12); rad = R2 * f * (1 + (1 - f) * .3); OB.u.uA.value = f; OB.u.uDisk.value = f; if (f <= 0) { OB.dispose(); window.__lens && window.__lens(null, 0, 0); return false; } } // ☯ swallowed by the barrier — gone where they met (the burst is the 'yy' event)
      else if (pk < FIN) { const u = Math.min(1, (pk - DL) / TR), e = 1 - Math.pow(1 - u, 1.25); x = lx = sx + (exx - sx) * e; y = ly = sy + (eyy - sy) * e; rad = pk - DL < .14 ? R1 * .18 + (R2 - R1 * .18) * Math.sin((pk - DL) / .14 * PI / 2) : R2 * (1 + .03 * Math.sin(pk * 25)); // ④ fired
        trt -= dt; if (trt <= 0) { trt = .045; const f = Math.max(0, e - Math.random() * .12), px = sx + (exx - sx) * f, py = sy + (eyy - sy) * f, [wx, gy, wz] = WP(px, py, rnd(.1, 1)), a = new THREE.Vector3(wx, gy, wz); zapBolt(a, a.clone().add(new THREE.Vector3(rnd(-2.5, 2.5), rnd(1, 5), rnd(-2.5, 2.5))), 1); } // lightning left along the path, briefly
        mt -= dt; if (mt <= 0) { mt = .03; smoke(x, y, 2, { c: 0x050505, r: R2 * .3, size: 2, up: .5, spd: 1.2, life: .7, h: H0 }); if (BF) { flames(x, y, 3, { r: R2 * .45, h: H0 - 1, hr: 2, size: 1.1, up: 1.4, life: .6, c1: 0xff1a3a, c2: 0x7b2cbf }); smoke(x, y, 2, { c: 0x000000, r: R2 * .5, size: 2.2, up: 2.5, spd: .4, life: .6, h: H0 }); } } }
      else { const f = Math.max(0, 1 - (pk - FIN) / .35); rad = R2 * f; OB.u.uA.value = f; OB.u.uDisk.value = f; if (f <= 0) { OB.dispose(); window.__lens && window.__lens(null, 0, 0); return false; } }
      OB.u.uB.value = pk < GA ? 1 : pk < GB ? 1 + .7 * (pk - GA) / (GB - GA) : pk < DL ? 1.7 + .25 * Math.sin(pk * 30) : pk - DL < .3 ? 2.4 - 3 * (pk - DL) : 1.3; OB.g.position.copy(op(x, y)); OB.g.scale.setScalar(Math.max(.01, rad)); window.__lens && window.__lens(OB.g.position, rad, pk < GB ? .35 + .35 * Math.min(1, pk / GA) : pk < DL ? 1.1 : .55);
      if (pk < GB) { mt -= dt; if (mt <= 0) { mt = pk < GA ? .05 : .03; stream(); } }
      zt -= dt; if (pk > .4 && pk < FIN && !(YY && pk >= YY) && zt <= 0 && !(pk > GB && pk < DL)) { zt = .08 + Math.random() * .08; zapOrb(pk > DL ? 1.3 : .8); } return true; });
    at((GB + .15) * 1000, () => { const p = OB.g.position, [gx, gy2] = [sx, sy]; C.tStar && C.tStar(gx, gy2, 0xffffff, 2.2, { h: H0, life: .4 }); }); /* v95: no 'ting' (user) */ // D: silence, a white glint at the core
    at(DL * 1000, () => { C.tStar && C.tStar(hx, hy, 0xffffff, 1.8, { h: 1.2, life: .3 }); smoke(hx, hy, 12, { c: 0x050505, r: .6, size: 1.8, spd: 3.5, up: 1.2, life: .8 }); window.__hitStop && window.__hitStop(140); sfx('exp_beam', { v: 1, rate: .45, dur: TR }); sfx('rock_boom', { v: 1, rate: .55 }); sfx('exp_boom', { v: .5, rate: .7 }); bigHit(1.5); shk(600, .024); kick(1.7); // E: the shot
      ring(9, 0xb0000c, .5); at(80, () => ring(6, 0x000000, .55)); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28; smoke(hx + Math.cos(a) * 1.5, hy + Math.sin(a) * 1.5, 1, { c: 0x9a9a9a, r: .3, size: 1.4, spd: 4, up: .4, life: .7 }); }
      let st = 0; C.list.push(dt => { st += dt; if (st < TR) { if (Math.random() < .3) shk(80, .007); return true; } return false; }); });
  },
  bossenter: o => { sfx('rock_boom', { v: 1, rate: .55 }); SPELLS.bossroar({ ...o, big: 1 }); smoke(o.x, o.y, 26, { c: 0x8a7a66, r: 2.5, size: 3, spd: 5, up: .5, life: 1.4 }); rockBurst(o.x, o.y, 2.5); }, // v101 bosses
  bossroar: o => { const big = !!o.big; sfx('blast_roar', { v: big ? 1 : .8, rate: o.b === 'trex' || o.b === 'trice' ? .75 : .6 }); shk(big ? 900 : 600, big ? .03 : .02); kick(big ? 1.6 : 1.1); C.lines && C.lines(600, { col: o.b === 'ice' ? '200,240,255' : '255,220,200', n: 70 });
    const c2 = o.b === 'ice' ? 0x9be7ff : o.b === 'final' ? 0xff4a2a : 0xffc078; for (let k = 0; k < 3; k++) later(k * 160, () => shock(o.x, o.y, 4 + k * 2.5, { c1: 0xffffff, c2, c3: 0x3a2a20, dur: .7 })); smoke(o.x, o.y, 14, { c: 0xb8a890, r: 2, size: 2.4, spd: 6, up: .2, life: 1 }); },
  bosscharge: o => { sfx('wind_boom', { v: .9, rate: .6 }); sfx('rock_rumble', { v: .8, rate: .8 }); shk(1600, .012); const L = Math.hypot(o.vx || 0, o.vy || 0) || 1, ux = (o.vx || 0) / L, uy = (o.vy || 0) / L;
    for (let i = 0; i < 12; i++) later(i * 130, () => { const px = o.x + ux * i * .7, py = o.y + uy * i * .7; smoke(px, py, 5, { c: 0x9a8a72, r: 1.2, size: 2.2, spd: 2, up: .3, life: .9 }); C.tShard(px, py, 0x7a5636, 4, { size: .2, spd: 3, up: 4 }); }); },
  bossbreath: o => { const ice = o.b === 'ice', [bx, bg, bz] = WP(o.x, o.y, 8), [tx, tg2, tz] = WP(o.tx, o.ty, 1), N = 26; sfx(ice ? 'storm_ice' : 'exp_fire', { v: 1, rate: ice ? 1.2 : .8 }); sfx(ice ? 'ice_freeze' : 'blast_roar', { v: .8, rate: .7 });
    for (let i = 0; i < N; i++) later(i * 32, () => { const u = i / N, px = o.x + (o.tx - o.x) * u, py = o.y + (o.ty - o.y) * u, h = 8 - 7 * u;
      if (ice) { shapes(px, py, 4, [0xffffff, 0xd8f4ff, 0x9be7ff], 3, { r: .3 + u * 1.2, h, hr: .5 + u, spd: 1.5, out: 1, vy: -.5, grav: .2, life: .7, size: .22 }); smoke(px, py, 2, { c: 0xe8f8ff, r: .3 + u, size: 1.6 + u * 1.5, spd: 1, up: 0, life: .6, h }); }
      else { flames(px, py, 4, { r: .3 + u * 1.2, h, hr: .5 + u, size: 1 + u * .8, up: .6, life: .5 }); smoke(px, py, 1, { c: 0x2a1a14, r: .3 + u, size: 1.6 + u, spd: .6, up: 1, life: .8, h }); } });
    later(N * 32, () => { shk(500, .02); if (ice) { iceBurst(o.tx, o.ty, 2.5); shock(o.tx, o.ty, 3, { c1: 0xffffff, c2: 0x9be7ff, c3: 0x4dabf7, dur: .6 }); sfx('ice_shatter', { v: .8, rate: .9 });
        for (const [x, y] of o.tws || []) frozenTower(x, y, o.dur || 3.5); }
      else { shock(o.tx, o.ty, 3, { c1: 0xffffff, c2: 0xff6a2a, c3: 0x6a1a00, dur: .6 }); sfx('exp_boom', { v: .8, rate: .9 }); let t = 0, k = 0; C.list.push(dt => { t += dt; k -= dt; if (k <= 0) { k = .12; flames(o.tx, o.ty, 4, { r: 2.2, size: .9, up: 1, life: .6 }); if (Math.random() < .5) smoke(o.tx, o.ty, 1, { c: 0x2a1a14, r: 2, size: 1.8, up: 1.4, life: 1 }); } return t < (o.dur || 4); }); } }); },
  kuroyy: o => { window.__killBar && o.bx != null && window.__killBar(o.bx, o.by); yinYangBurst(o.x, o.y, o.r || 6, !!o.big); },
  kuro0: o => { rune(o.hx, o.hy, o.r, 'dark', 1); for (let k = 0; k < 6; k++) { const a0 = k / 6 * 6.28; crescentFly(o.hx, o.hy, o.hx, o.hy, 'dark', { R: .38, w: .3, arc: 5.6, dur: .7, s: 1, spin: 25, h: .7 }); const m = 0; let t = 0; C.list.push(dt => { t += dt; const a = a0 + t * 9, r = Math.min(o.r, t * o.r * 3); motes(o.hx + Math.cos(a) * r, o.hy + Math.sin(a) * r, 1, PAL.dark.b, { r: .05, h: .7, hr: 0, up: 0, spd: .1, life: .3, size: .3, k: .8 }); if (t > .7) { darkBurst(o.hx + Math.cos(a) * r, o.hy + Math.sin(a) * r, .5); return false; } return true; }); } },
  kuro1: o => { const n = o.n || 5; rune(o.hx, o.hy, 1.6, 'dark', 1.2); for (let i = 0; i < n; i++) { const a = i / n * 6.283, x = o.hx + Math.cos(a) * 1.2, y = o.hy + Math.sin(a) * 1.2; later(i * 70, () => { smoke(x, y, 6, { c: 0x2b1640, r: .3, size: .8, up: .8, life: .8 }); motes(x, y, 8, PAL.dark.b, { r: .3, up: 2, spd: 1, life: .6, size: .25, k: .85 }); C.tRing(x, y, PAL.dark.b, .6, { life: .3, k: .9 }); }); } },
  kuro2: o => { rune(o.x, o.y, o.r, 'dark', 3.2, { spin: -2 }); voidOrb(o.x, o.y, .7, 2.9, { h: 1, onEnd: () => { darkBurst(o.x, o.y, 2); shk(240, .01); } }); },
  kuro3: o => { rune(o.hx, o.hy, 1, 'dark', .9); crescentFly(o.hx, o.hy, o.x2, o.y2, 'dark', { R: 1.4, w: .35, arc: 2.6, dur: .28, s: 1.3, h: .8, onEnd: () => darkBurst(o.x2, o.y2, 1.3) }); later(120, () => (o.en || []).slice(0, 24).forEach(([x, y], i) => later(i * 18, () => { crescentFly(x - .5, y - .3, x + .5, y + .3, 'dark', { R: .7, w: .12, arc: 2.2, dur: .14, s: 1, h: .7, c: 0xe599f7, edge: 0xffffff }); darkBurst(x, y, .5); }))); },
  kuro4: o => { // new moon: a crescent moon rises, the field darkens, a hundred cuts
    const v = o.view || { x: o.hx, y: o.hy, w: 8, h: 6 }; rune(o.hx, o.hy, 3.6, 'dark', 3.6, { spin: .3 });
    const moon = crescentMesh(0xf3d9fa, 0xffffff, 2.2, 1.1, 3.6); moon.renderOrder = 6; const [mx, my, mz] = WP(v.x + v.w * .18, v.y - v.h * .22, 4.5); moon.position.set(mx, my, mz); moon.lookAt(mx, my + .77, mz + .64); C.scene.add(moon); let t = 0;
    C.list.push(dt => { t += dt; moon.material.uniforms.uA.value = t < .4 ? t / .4 : t > 3 ? Math.max(0, (3.6 - t) / .6) : 1; moon.rotation.z = -.6 + t * .05; if (t > 3.6) { C.scene.remove(moon); moon.geometry.dispose(); moon.material.dispose(); return false; } return true; });
    for (let i = 0; i < 26; i++) later(500 + i * 70, () => { const x = v.x + rnd(-v.w, v.w) * .45, y = v.y + rnd(-v.h, v.h) * .45, a = Math.random() * 6.28; crescentFly(x - Math.cos(a) * 1.2, y - Math.sin(a) * 1.2, x + Math.cos(a) * 1.2, y + Math.sin(a) * 1.2, 'dark', { R: 1.6, w: .1, arc: 1.4, dur: .16, s: 1, h: .8, c: 0xe599f7, edge: 0xffffff }); });
    (o.en || []).slice(0, 50).forEach(([x, y], i) => later(600 + i * 35, () => darkBurst(x, y, .6))); shk(500, .008); },
};
export function elemInit(ctx) { C = ctx; BN = new Bill(2400, false); BA = new Bill(1600, true); }
export function elemUpdate(dt) { if (!BN) return; T += dt; BN.update(T); BA.update(T); }
export function elemCast(o) { const k = o.h + o.s, f = (o.dev && SPELLS[k + 'x']) || SPELLS[k]; if (f) { if ((o.lv || 1) >= 4 && C.lines) C.lines(900); f(o); } }
window.__EFX = { rune: (...a) => rune(...a), skyDisc: (...a) => skyDisc(...a), magicCircle: (...a) => magicCircle(...a) };
export const ELEM_FX = { rune, fireBurst, iceBurst, rockBurst, lightBurst, darkBurst, windBurst, flames, motes };
