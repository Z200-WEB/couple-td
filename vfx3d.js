// ===== 3D spell VFX: ground magic circles, light pillars, particles, meteors, ice shards, lightning, beams, vortex =====
import * as THREE from 'three';
import { elemInit, elemUpdate, elemCast } from './elemfx.js?v=37';
const AB = THREE.AdditiveBlending;
let scene, camera, renderer, ground = () => 0, list = [];
const TX = {};
function ctex(size, draw) { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); draw(g, size); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function makeTextures() {
  TX.glow = ctex(64, (g, s) => { const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.75)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, s, s); });
  TX.ring = ctex(256, (g, s) => { const r = g.createRadialGradient(s / 2, s / 2, s * .3, s / 2, s / 2, s / 2); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(.75, 'rgba(255,255,255,.95)'); r.addColorStop(.86, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, s, s); });
  TX.magic = ctex(512, (g, s) => {
    const c = s / 2; g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.shadowColor = '#fff'; g.shadowBlur = 8;
    const circ = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); };
    circ(c * .96, 6); circ(c * .86, 3); circ(c * .58, 4); circ(c * .2, 3);
    for (let k = 0; k < 2; k++) { g.lineWidth = 4; g.beginPath(); for (let i = 0; i <= 3; i++) { const a = -Math.PI / 2 + k * Math.PI + i * Math.PI * 2 / 3; g[i ? 'lineTo' : 'moveTo'](c + Math.cos(a) * c * .84, c + Math.sin(a) * c * .84); } g.stroke(); }
    g.font = `bold ${s * .05}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const R = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; g.save(); g.translate(c + Math.cos(a) * c * .91, c + Math.sin(a) * c * .91); g.rotate(a + Math.PI / 2); g.fillText(R[i], 0, 0); g.restore(); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.beginPath(); g.arc(c + Math.cos(a) * c * .72, c + Math.sin(a) * c * .72, s * .018, 0, 7); g.fill(); }
  });
  TX.spiral = ctex(256, (g, s) => { const c = s / 2; for (let k = 0; k < 5; k++) { g.strokeStyle = `rgba(255,255,255,${.9 - k * .1})`; g.lineWidth = 10 - k; g.beginPath(); for (let t = 0; t < 1; t += .01) { const a = k * Math.PI * 2 / 5 + t * 7, r = c * .95 * (1 - t); g[t ? 'lineTo' : 'moveTo'](c + Math.cos(a) * r, c + Math.sin(a) * r); } g.stroke(); } });
  TX.beam = ctex(64, (g, s) => { const r = g.createLinearGradient(0, 0, 0, s); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(.5, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, s, s); });
  TX.pillar = ctex(64, (g, s) => { const r = g.createLinearGradient(0, 0, 0, s); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(.6, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,.95)'); g.fillStyle = r; g.fillRect(0, 0, s, s); });
  TX.crack = ctex(256, (g, s) => { const c = s / 2; g.strokeStyle = '#fff'; g.lineCap = 'round'; for (let k = 0; k < 9; k++) { let x = c, y = c, a = k / 9 * Math.PI * 2; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 7; i++) { a += (Math.random() - .5) * .9; x += Math.cos(a) * s * .06; y += Math.sin(a) * s * .06; g.lineTo(x, y); g.lineWidth = 6 - i * .7; } g.stroke(); } });
}
// ---------- particle material (screen-sized points for an ortho camera) ----------
const PMAT = () => new THREE.ShaderMaterial({
  uniforms: { uMap: { value: TX.glow }, uScale: { value: 30 } },
  vertexShader: `attribute float aSize; attribute vec4 aCol; varying vec4 vCol; uniform float uScale;
    void main(){ vCol = aCol; vec4 mv = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = aSize * uScale; }`,
  fragmentShader: `uniform sampler2D uMap; varying vec4 vCol; void main(){ vec4 t = texture2D(uMap, gl_PointCoord); gl_FragColor = vec4(vCol.rgb * t.rgb, t.a * vCol.a); }`,
  transparent: true, depthWrite: false, blending: AB,
});
class Particles {
  constructor(max) {
    this.max = max; this.n = 0; this.p = new Float32Array(max * 3); this.v = new Float32Array(max * 3); this.c = new Float32Array(max * 4); this.s = new Float32Array(max); this.life = new Float32Array(max); this.age = new Float32Array(max); this.base = new Float32Array(max * 3); this.sz = new Float32Array(max); this.g = new Float32Array(max); this.drag = new Float32Array(max);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('aCol', new THREE.BufferAttribute(this.c, 4).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('aSize', new THREE.BufferAttribute(this.s, 1).setUsage(THREE.DynamicDrawUsage));
    this.mesh = new THREE.Points(geo, PMAT()); this.mesh.frustumCulled = false; this.mesh.renderOrder = 10; scene.add(this.mesh);
  }
  add(x, y, z, vx, vy, vz, col, size, life, grav = 0, drag = 0) {
    let i = this.n < this.max ? this.n++ : (Math.random() * this.max) | 0;
    this.p.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3); this.base.set([col.r, col.g, col.b], i * 3); this.sz[i] = size; this.life[i] = life; this.age[i] = 0; this.g[i] = grav; this.drag[i] = drag;
  }
  update(dt, scale) {
    let w = 0;
    for (let i = 0; i < this.n; i++) {
      this.age[i] += dt; if (this.age[i] >= this.life[i]) continue;
      if (w !== i) { for (const [arr, k] of [[this.p, 3], [this.v, 3], [this.base, 3]]) for (let j = 0; j < k; j++) arr[w * k + j] = arr[i * k + j]; this.sz[w] = this.sz[i]; this.life[w] = this.life[i]; this.age[w] = this.age[i]; this.g[w] = this.g[i]; this.drag[w] = this.drag[i]; }
      const d = Math.max(0, 1 - this.drag[w] * dt); this.v[w * 3] *= d; this.v[w * 3 + 2] *= d; this.v[w * 3 + 1] = this.v[w * 3 + 1] * d - this.g[w] * dt;
      this.p[w * 3] += this.v[w * 3] * dt; this.p[w * 3 + 1] += this.v[w * 3 + 1] * dt; this.p[w * 3 + 2] += this.v[w * 3 + 2] * dt;
      const t = this.age[w] / this.life[w], a = t < .12 ? t / .12 : 1 - (t - .12) / .88;
      this.c[w * 4] = this.base[w * 3]; this.c[w * 4 + 1] = this.base[w * 3 + 1]; this.c[w * 4 + 2] = this.base[w * 3 + 2]; this.c[w * 4 + 3] = a;
      this.s[w] = this.sz[w] * (1 - t * .5); w++;
    }
    this.n = w; const geo = this.mesh.geometry; geo.setDrawRange(0, w);
    geo.attributes.position.needsUpdate = geo.attributes.aCol.needsUpdate = geo.attributes.aSize.needsUpdate = true;
    this.mesh.material.uniforms.uScale.value = scale;
  }
}
let P = null;
const W = (x, y) => [2 * x, 2 * y]; // logic → world
const col = c => new THREE.Color(c);
const hot = (c, k = 1.6) => col(c).multiplyScalar(k);
function decal(x, y, tex, c, size, dur, o = {}) {
  const [wx, wz] = W(x, y), g = (o.h ?? ground(x, y)) + .06 + (o.lift || 0);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, color: hot(c, o.k ?? 1.05), transparent: true, blending: o.normal ? THREE.NormalBlending : AB, depthWrite: false, opacity: 0 }));
  m.rotation.x = -Math.PI / 2; m.position.set(wx, g, wz); m.renderOrder = 5; scene.add(m);
  let t = 0; const g0 = o.grow ?? .6, spin = o.spin ?? 1.2, peak = (o.alpha ?? 1) * .8;
  list.push(dt => { t += dt; const u = t / dur; if (u >= 1) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); return false; }
    const s = size * (g0 + (1 - g0) * Math.min(1, u * (o.fast ? 6 : 3))); m.scale.set(s, s, 1); m.rotation.z += spin * dt;
    m.material.opacity = peak * (u < .12 ? u / .12 : u > .7 ? (1 - u) / .3 : 1); return true; });
  return m;
}
function pillar(x, y, c, r, h, dur, o = {}) {
  const [wx, wz] = W(x, y), g = o.h ?? ground(x, y);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 32, 1, true), new THREE.MeshBasicMaterial({ map: TX.pillar, color: hot(c, 1.1), transparent: true, blending: AB, depthWrite: false, side: THREE.DoubleSide, opacity: 0 }));
  m.position.set(wx, g + h / 2, wz); m.renderOrder = 6; scene.add(m);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 16, 1, true), m.material.clone()); core.material.color = hot(c, .9).lerp(new THREE.Color(1, 1, 1), .35); core.position.copy(m.position); core.renderOrder = 6; scene.add(core);
  let t = 0;
  list.push(dt => { t += dt; const u = t / dur; if (u >= 1) { for (const q of [m, core]) { scene.remove(q); q.geometry.dispose(); q.material.dispose(); } return false; }
    const rr = r * (u < .15 ? .3 + u / .15 * .7 : 1 - (u - .15) * .3), op = u < .1 ? u / .1 : u > .6 ? (1 - u) / .4 : 1;
    m.scale.set(rr, h * (u < .15 ? u / .15 : 1), rr); core.scale.set(rr * .35, m.scale.y, rr * .35); m.material.opacity = op * .9; core.material.opacity = op; m.rotation.y += dt * 2; return true; });
}
function burst(x, y, c, n, o = {}) {
  if (TP) { const sz = o.size ?? .35; if (sz >= .9) return tPuff(x, y, c, Math.max(2, Math.round(n * .45)), { size: sz * .2, spd: (o.spd ?? 1.5) * .6, up: Math.max(.6, o.up ?? 1), rise: .8, life: 1.3, k: Math.min(1, o.k ?? .8) }); return tSparks(x, y, c, Math.max(2, Math.round(n * .5)), { spd: (o.spd ?? 3) * 1.1, up: (o.up ?? 2) * 1.4, size: Math.min(.12, sz * .28), life: Math.min(1.4, (o.life ?? .9) * 1.1), r: o.r, hr: o.hr, h: (o.y0 ?? .4) + (o.h !== undefined ? o.h - ground(x, y) : 0), grav: Math.max(4, o.grav ?? 5) }); }
  const [wx, wz] = W(x, y), g = (o.h ?? ground(x, y)) + (o.y0 ?? .4), C = hot(c, o.k ?? 1.7), spd = o.spd ?? 3, up = o.up ?? 2;
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = spd * (.3 + Math.random() * .7), r = (o.r || 0) * Math.sqrt(Math.random());
    P.add(wx + Math.cos(a) * r, g + Math.random() * (o.hr || 0), wz + Math.sin(a) * r, Math.cos(a) * s, up * (.4 + Math.random()), Math.sin(a) * s, Math.random() < .25 ? hot(0xffffff, 1.4) : C, (o.size ?? .35) * (.6 + Math.random() * .8), (o.life ?? .9) * (.6 + Math.random() * .6), o.grav ?? 5, o.drag ?? 1.5); }
}
function emitter(dur, rate, fn) { let t = 0, acc = 0; list.push(dt => { t += dt; acc += rate * dt; while (acc >= 1) { acc--; fn(t / dur); } return t < dur; }); }
function light(x, y, c, power, dur, h = 2) { if (window.W3D) window.W3D.flash(x, y, c, power, dur * 1000, h); }
// ===== Toon GPU particles: solid stylized shapes (puffs, shards, stars, rings), animated fully in the vertex shader =====
const TOON_VS = `
attribute vec4 aP; attribute vec4 aV; attribute vec4 aC; attribute vec4 aT;
uniform float uTime; varying vec3 vN; varying vec3 vC; varying float vA; varying vec2 vUv;
vec3 rotA(vec3 p, vec3 ax, float a){ float c=cos(a), s=sin(a); return p*c + cross(ax,p)*s + ax*dot(ax,p)*(1.-c); }
void main(){
  float age = uTime - aT.x, t = age / aT.y; vUv = uv;
  if (t < 0. || t > 1.) { gl_Position = vec4(2.,2.,2.,1.); return; }
  float sd = aT.w, sc = aT.z; vec3 c = aP.xyz; vA = 1.; vC = aC.rgb;
#if K == 0
  // puff: eased drift out + rise, pop in then shrink away
  float k = 5.; c += aV.xyz * (1. - exp(-k * age)) / k; c.y += aV.w * age;
  float g = t < .18 ? 1. - pow(max(1. - t / .18, 0.), 3.) : 1. - pow(max(t - .18, 0.) / .82, 1.6);
  sc *= max(g, 0.);
  vec3 p = position * sc; vN = normal; vec4 mv = modelViewMatrix * vec4(c + p, 1.);
#elif K == 1
  // shard: ballistic with bounce, spinning, shrink at end
  c += aV.xyz * age; c.y -= .5 * aV.w * age * age; float gy = aP.w;
  if (c.y < gy) c.y = gy + abs(c.y - gy) * .15;
  vec3 ax = normalize(vec3(sin(sd*7.), cos(sd*3.), sin(sd*5.+1.)) + 1e-3); float a = sd * 6. + age * (8. + sd * 6.);
  sc *= t > .7 ? 1. - (t - .7) / .3 : 1.;
  vec3 p = rotA(position * sc, ax, a); vN = rotA(normal, ax, a); vec4 mv = modelViewMatrix * vec4(c + p, 1.);
#elif K == 2
  // star: camera-facing, pop with overshoot then shrink, slow spin
  c += aV.xyz * age; c.y -= .5 * aV.w * age * age;
  float tt = t / .25 - 1.; float g = t < .25 ? 1. + 2.7 * tt * tt * tt + 1.7 * tt * tt : 1. - pow(max(t - .25, 0.) / .75, 2.);
  float a = sd * 6.28 + age * (sd > .5 ? 3. : -3.); mat2 R = mat2(cos(a), sin(a), -sin(a), cos(a));
  vec4 mv = modelViewMatrix * vec4(c, 1.); mv.xy += R * position.xy * sc * max(g, 0.); vN = vec3(0., 0., 1.);
#else
  // ring: flat on ground, expands fast, thins out
  float g = 1. - pow(max(1. - t, 0.), 3.); vA = 1. - t; vec3 p = vec3(position.x, 0., -position.y) * sc * mix(.15, 1., g);
  vN = vec3(0., 1., 0.); vec4 mv = modelViewMatrix * vec4(c + p, 1.);
#endif
  gl_Position = projectionMatrix * mv;
}`;
const TOON_FS = `
varying vec3 vN; varying vec3 vC; varying float vA; varying vec2 vUv;
void main(){
#if K == 2
  gl_FragColor = vec4(vC, 1.);
#elif K == 3
  gl_FragColor = vec4(vC, vA * vA);
#else
  vec3 n = normalize(vN); float d = dot(n, normalize(vec3(.45, .85, .3)));
  float sh = d > .4 ? 1. : d > -.1 ? .8 : .62; float rim = pow(1. - abs(n.z), 3.) * .0;
  gl_FragColor = vec4(vC * sh + rim, 1.);
#endif
}`;
class Toon {
  constructor(base, cap, K) {
    const g = new THREE.InstancedBufferGeometry(); g.index = base.index; for (const k in base.attributes) g.setAttribute(k, base.attributes[k]);
    this.cap = cap; this.i = 0; this.A = {};
    for (const n of ['aP', 'aV', 'aC', 'aT']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); this.A[n] = a; }
    for (let i = 0; i < cap; i++) this.A.aT.array[i * 4] = -1e4;
    g.instanceCount = cap; this.u = { uTime: { value: 0 } };
    const tr = K === 3;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ defines: { K }, uniforms: this.u, vertexShader: TOON_VS, fragmentShader: TOON_FS, transparent: tr, depthWrite: !tr, side: K === 3 ? THREE.DoubleSide : THREE.FrontSide }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = tr ? 6 : K === 2 ? 11 : 7; this.dirty = false;
  }
  add(x, y, z, gy, vx, vy, vz, w, c, life, size, seed = Math.random()) {
    const i = this.i, A = this.A; this.i = (i + 1) % this.cap;
    A.aP.array.set([x, y, z, gy], i * 4); A.aV.array.set([vx, vy, vz, w], i * 4); A.aC.array.set([c.r, c.g, c.b, 1], i * 4); A.aT.array.set([this.u.uTime.value, life, size, seed], i * 4); this.dirty = true;
  }
  update(t) { this.u.uTime.value = t; if (this.dirty) { for (const k in this.A) this.A[k].needsUpdate = true; this.dirty = false; } }
}
let TP = null, TS = null, TST = null, TR = null, tTime = 0;
function starGeo(pts, r1, r2) { const s = new THREE.Shape(); for (let i = 0; i <= pts * 2; i++) { const a = i / (pts * 2) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? r2 : r1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ShapeGeometry(s); }
function toonInit() {
  TP = new Toon(new THREE.IcosahedronGeometry(1, 1), 700, 0);
  TS = new Toon(new THREE.TetrahedronGeometry(1, 0), 700, 1);
  TST = new Toon(starGeo(4, 1, .32), 500, 2);
  TR = new Toon(new THREE.RingGeometry(.86, 1, 40, 1), 120, 3);
  for (const t of [TP, TS, TST, TR]) scene.add(t.mesh);
}
const _tc = new THREE.Color(), WHITE = new THREE.Color(1, 1, 1);
const tcol = (c, k = 1) => new THREE.Color(c).multiplyScalar(k);
const rand = (a, b) => a + Math.random() * (b - a);
// puffs: solid toon smoke balls
function tPuff(x, y, c, n, o = {}) {
  const [wx, wz] = W(x, y), g = ground(x, y), C = tcol(c, o.k ?? 1), sp = o.spd ?? 2.2, r0 = o.r ?? .25;
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = sp * rand(.4, 1);
    TP.add(wx + Math.cos(a) * r0, g + (o.y0 ?? .5) + rand(-.1, .3), wz + Math.sin(a) * r0, g, Math.cos(a) * s, rand(.2, 1) * (o.up ?? 1.4), Math.sin(a) * s, o.rise ?? .6, Math.random() < .3 ? C.clone().lerp(WHITE, .35) : C, rand(.45, .75) * (o.life ?? 1), rand(.6, 1) * (o.size ?? .42)); }
}
function tShard(x, y, c, n, o = {}) {
  const [wx, wz] = W(x, y), g = ground(x, y), C = tcol(c, o.k ?? 1), sp = o.spd ?? 3.5;
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = sp * rand(.4, 1);
    TS.add(wx, g + (o.y0 ?? .6), wz, g + .05, Math.cos(a) * s, rand(.6, 1) * (o.up ?? 5), Math.sin(a) * s, o.grav ?? 16, i % 3 === 0 ? C.clone().lerp(WHITE, .5) : C, rand(.5, .8) * (o.life ?? 1), rand(.6, 1.2) * (o.size ?? .14)); }
}
function tStar(x, y, c, size, o = {}) {
  const [wx, wz] = W(x, y), g = ground(x, y) + (o.h ?? .7);
  TST.add(wx, g, wz, 0, 0, 0, 0, 0, tcol(c, o.k ?? 1.25), o.life ?? .22, size, o.seed ?? Math.random());
}
function tSparks(x, y, c, n, o = {}) {
  const [wx, wz] = W(x, y), g = ground(x, y) + (o.h ?? .6), C = tcol(c, 1.3), sp = o.spd ?? 4;
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = sp * rand(.35, 1), r = (o.r || 0) * Math.sqrt(Math.random());
    TST.add(wx + Math.cos(a) * r, g + rand(0, o.hr || 0), wz + Math.sin(a) * r, 0, Math.cos(a) * s, rand(.5, 1) * (o.up ?? 3.5), Math.sin(a) * s, o.grav ?? 9, Math.random() < .3 ? WHITE : C, rand(.35, .6) * (o.life ?? 1), rand(.6, 1) * (o.size ?? .16)); }
}
function tRing(x, y, c, r, o = {}) { const [wx, wz] = W(x, y); TR.add(wx, ground(x, y) + .08, wz, 0, 0, 0, 0, 0, tcol(c, o.k ?? 1.3), o.life ?? .35, r * 2); }
const TOON = {
  hit: o => { const s = o.s || 1, c = o.col ?? 0xffffff; tStar(o.x, o.y, c, .34 * s * (o.big ? 1.3 : 1), { h: o.h ?? .7, life: .18 }); tStar(o.x, o.y, new THREE.Color(c).lerp(new THREE.Color(1, 1, 1), .45), .2 * s * (o.big ? 1.3 : 1), { h: (o.h ?? .7) + .02, life: .14, k: 1.1 }); tSparks(o.x, o.y, c, o.big ? 5 : 3, { spd: 3, up: 2.5, size: .065, h: o.h ?? .7, life: .7 }); if (o.big) tRing(o.x, o.y, c, .35 * s, { life: .22 }); },
  die: o => { const s = o.s || 1; if (o.lite) { tPuff(o.x, o.y, 0xdcd6c8, 3, { size: .17, spd: 1.3, r: .1, y0: .35, up: 1 }); tShard(o.x, o.y, o.col ?? 0x8a9a6a, 3, { size: .06, spd: 2.2, up: 4 }); if (Math.random() < .5) tStar(o.x, o.y, 0xffffff, .3, { h: .5, life: .12, k: 1.1 }); return; } tStar(o.x, o.y, 0xfff3bf, .42 * s, { h: .5, life: .16, k: 1.05 }); tPuff(o.x, o.y, 0xe9e2f2, Math.round(6 * Math.sqrt(s)), { size: .2 * s, spd: 1.6 * s, r: .12 * s, y0: .35, up: 1.1 }); tShard(o.x, o.y, o.col ?? 0xb197fc, Math.round(5 * Math.sqrt(s)), { size: .07 * s, spd: 2.6, up: 4.5 }); tSparks(o.x, o.y, 0xffd43b, 3, { spd: 2, up: 4, size: .08 }); tRing(o.x, o.y, 0xffffff, .5 * s, { life: .28, k: 1 }); },
  boom: o => { const r = o.r || 1, c = o.col ?? 0xff8a30; tStar(o.x, o.y, 0xfff3b0, .8 * r, { h: .5, life: .18, k: 1.5 }); tPuff(o.x, o.y, c, Math.round(5 + r * 4), { size: .26 * r, spd: 2.2 * r, k: 1.25, y0: .35 }); tPuff(o.x, o.y, 0x6f6874, Math.round(3 + r * 3), { size: .3 * r, spd: 1.4 * r, up: 1.8, rise: 1, life: 1.4, k: .9, y0: .4 }); tShard(o.x, o.y, 0x5c4a3e, Math.round(4 + r * 3), { spd: 3.5 * r, up: 6, size: .08 }); tSparks(o.x, o.y, 0xffc94d, 6, { spd: 4.5 * r, up: 4, size: .08 }); tRing(o.x, o.y, c, .9 * r, { life: .35 }); },
  puff: o => tPuff(o.x, o.y, o.col ?? 0xffffff, o.n || 6, o),
  sparks: o => tSparks(o.x, o.y, o.col ?? 0xffe066, o.n || 8, o),
  tring: o => tRing(o.x, o.y, o.col ?? 0xffffff, o.r || 1, o),
};
// ---------- spell-level effects ----------
const KINDS = {
  circle: o => decal(o.x, o.y, TX.magic, o.col, o.r * 2.4, o.dur || 1.2, { spin: o.spin ?? 1.4, grow: .3, alpha: .75 }),
  ring: o => decal(o.x, o.y, TX.ring, o.col, o.r * 2.6, o.dur || .55, { grow: .1, fast: 1, spin: 0, k: 1.2 }),
  pillar: o => pillar(o.x, o.y, o.col, o.r || .8, o.hgt || 6, o.dur || 1.2),
  burst: o => burst(o.x, o.y, o.col, o.n || 30, o),
  aura: o => { qq('rise', o.x, o.y, { col: o.col, dur: .9, h: .1, s: .8 }); pillar(o.x, o.y, o.col, .9, 4, 1.1); decal(o.x, o.y, TX.magic, o.col, 3, 1.1, { spin: 2, grow: .4 }); emitter(.9, 60, () => { const [wx, wz] = W(o.x, o.y), a = Math.random() * 6.28, r = .5 + Math.random() * .9; P.add(wx + Math.cos(a) * r, ground(o.x, o.y) + .2, wz + Math.sin(a) * r, 0, 1.6 + Math.random() * 1.5, 0, hot(o.col, 1.8), .3, 1.1, -.3, 0); }); },
  meteor: o => {
    const [wx, wz] = W(o.x, o.y), g = ground(o.x, o.y), C = hot(o.col, 2.2), dur = .55;
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.55, 1), new THREE.MeshBasicMaterial({ color: C })); m.renderOrder = 7; scene.add(m);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.glow, color: C, blending: AB, depthWrite: false, transparent: true })); glow.scale.setScalar(3); m.add(glow);
    decal(o.x, o.y, TX.magic, o.col, o.r * 2.6, dur + .5, { spin: 3, grow: .2, alpha: .8 });
    let t = 0; const sx = wx - 7, sy = g + 16, sz = wz - 5;
    list.push(dt => { t += dt; const u = Math.min(1, t / dur);
      m.position.set(sx + (wx - sx) * u, sy + (g - sy) * u, sz + (wz - sz) * u); m.rotation.x += dt * 8;
      for (let k = 0; k < 4; k++) P.add(m.position.x + (Math.random() - .5) * .5, m.position.y + (Math.random() - .5) * .5, m.position.z + (Math.random() - .5) * .5, (Math.random() - .5), (Math.random() - .5), (Math.random() - .5), Math.random() < .5 ? C : hot(0xffd080, 1.6), .6 + Math.random() * .4, .45, 0, 2);
      if (u >= 1) { scene.remove(m); m.geometry.dispose();
        light(o.x, o.y, o.col, 14, .7, 2); KINDS.ring({ x: o.x, y: o.y, col: o.col, r: o.r * 1.3 }); qq('flare', o.x, o.y, { col: o.col, s: 1.3, h: .9 }); qq('flame', o.x, o.y, { col: o.col, s: Math.max(.8, o.r * .75) }); qq('spark', o.x, o.y, { col: 0xffc070, s: Math.max(.8, o.r * .6) }); qq('smoke', o.x, o.y, { col: 0x9a8a84, bright: 1, s: Math.max(.8, o.r * .6) }); KINDS.ring({ x: o.x, y: o.y, col: 0xffffff, r: o.r * .8, dur: .35 });
        decal(o.x, o.y, TX.crack, 0xff8a3d, o.r * 2.2, 1.6, { spin: 0, grow: .9, k: 1.2 });
        burst(o.x, o.y, o.col, 70, { spd: 6, up: 6, grav: 9, life: 1.1, size: .45 }); burst(o.x, o.y, 0x7a6a66, 18, { spd: 2, up: 1.5, grav: -.5, life: 1.4, size: 1.3, k: .5, drag: 2 });
        return false; } return true; });
  },
  shards: o => {
    const n = o.n || 9, mat = new THREE.MeshStandardMaterial({ color: col(o.col), emissive: col(o.col), emissiveIntensity: .9, roughness: .15, metalness: .1, transparent: true, opacity: .92 }), group = new THREE.Group(); scene.add(group);
    for (let i = 0; i < n; i++) { const a = i / n * 6.28 + Math.random() * .4, r = i ? o.r * (.35 + Math.random() * .6) : 0, x = o.x + Math.cos(a) * r, y = o.y + Math.sin(a) * r, [wx, wz] = W(x, y);
      const c = new THREE.Mesh(new THREE.ConeGeometry(.22 + Math.random() * .15, 1, 5), mat); c.position.set(wx, ground(x, y), wz); c.rotation.set((Math.random() - .5) * .6, Math.random() * 6, (Math.random() - .5) * .6); c.userData.h = i ? 1 + Math.random() * 1.4 : 2.6; c.userData.d = i * .025; c.scale.set(1, .01, 1); group.add(c); }
    decal(o.x, o.y, TX.ring, o.col, o.r * 2.4, 1.4, { spin: 0, grow: .3 }); light(o.x, o.y, o.col, 8, .9, 1.5); qq('star', o.x, o.y, { col: 0xbfe8ff, s: Math.max(.8, o.r * .7), h: .6 }); qq('flare', o.x, o.y, { col: o.col, s: 1, h: .8 }); qq('spark', o.x, o.y, { col: 0xdff4ff, s: .8 });
    burst(o.x, o.y, 0xeaf8ff, 40, { spd: 4, up: 4, grav: 6, life: 1, size: .3, r: o.r });
    let t = 0;
    list.push(dt => { t += dt; for (const c of group.children) { const u = Math.max(0, t - c.userData.d); const s = u < .15 ? u / .15 : t > 1.1 ? Math.max(0, 1 - (t - 1.1) / .3) : 1; c.scale.y = Math.max(.01, s) * c.userData.h; c.position.y = ground(0, 0) * 0 + c.position.y; }
      mat.opacity = t > 1.1 ? Math.max(0, .92 - (t - 1.1) * 3) : .92; if (t > 1.45) { scene.remove(group); group.children.forEach(c => c.geometry.dispose()); mat.dispose(); return false; } return true; });
  },
  bolt: o => {
    const [wx, wz] = W(o.x, o.y), g = ground(o.x, o.y), top = new THREE.Vector3(wx + (Math.random() - .5) * 3, g + 14, wz - 3);
    const tgt = new THREE.Vector3(wx, g + .2, wz);
    for (let pass = 0; pass < 2; pass++) {
      const pts = []; for (let i = 0; i <= 12; i++) { const p = top.clone().lerp(tgt, i / 12); if (i && i < 12) p.add(new THREE.Vector3((Math.random() - .5) * 1.4, 0, (Math.random() - .5) * 1.4)); pts.push(p); }
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', .1), 48, pass ? .05 : .16, 5), new THREE.MeshBasicMaterial({ color: pass ? hot(0xffffff, 2) : hot(o.col, 2), transparent: true, blending: AB, depthWrite: false, opacity: pass ? 1 : .7 }));
      tube.renderOrder = 8; scene.add(tube); let t = 0;
      list.push(dt => { t += dt; tube.material.opacity = (pass ? 1 : .7) * (t < .05 ? 1 : Math.max(0, 1 - (t - .05) / .3)) * (Math.random() < .3 ? .4 : 1); if (t > .4) { scene.remove(tube); tube.geometry.dispose(); tube.material.dispose(); return false; } return true; });
    }
    light(o.x, o.y, o.col, 10, .35, 2); KINDS.ring({ x: o.x, y: o.y, col: o.col, r: .9, dur: .35 }); qq('flare', o.x, o.y, { col: o.col, s: .7, h: .5 }); qq('hit', o.x, o.y, { col: o.col, s: 2.2, h: .3 }); burst(o.x, o.y, o.col, 16, { spd: 4, up: 3, life: .5, size: .25 });
  },
  chain: o => { o.pts.forEach(([x, y], i) => setTimeout(() => KINDS.bolt({ x, y, col: o.col }), i * 60)); },
  beam: o => {
    const [ax, az] = W(o.x, o.y), [bx, bz] = W(o.x2, o.y2), ga = ground(o.x, o.y) + 1, gb = ground(o.x2, o.y2) + .8;
    const A = new THREE.Vector3(ax, ga, az), B = new THREE.Vector3(bx, gb, bz), cols = o.rainbow ? [0xff6b6b, 0xffd43b, 0x69db7c, 0x4dabf7, 0xb197fc] : [o.col];
    cols.forEach((c, i) => {
      const off = (i - (cols.length - 1) / 2) * .18;
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(A.clone().add(new THREE.Vector3(0, off, 0)), B.clone().add(new THREE.Vector3(0, off, 0))), 8, o.w * (cols.length > 1 ? .35 : .7), 10), new THREE.MeshBasicMaterial({ color: hot(c, 1.8), transparent: true, blending: AB, depthWrite: false, opacity: 0 }));
      tube.renderOrder = 8; scene.add(tube); let t = 0;
      list.push(dt => { t += dt; const u = t / .7; tube.material.opacity = u < .12 ? u / .12 : Math.max(0, 1 - (u - .5) / .5); tube.scale.set(1 + Math.sin(t * 60) * .04, 1, 1); if (u >= 1) { scene.remove(tube); tube.geometry.dispose(); tube.material.dispose(); return false; } return true; });
    });
    const core = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(A, B), 8, o.w * .22, 8), new THREE.MeshBasicMaterial({ color: hot(0xffffff, 2), transparent: true, blending: AB, depthWrite: false })); core.renderOrder = 9; scene.add(core); let t2 = 0;
    list.push(dt => { t2 += dt; core.material.opacity = Math.max(0, 1 - t2 / .6); if (t2 > .6) { scene.remove(core); core.geometry.dispose(); core.material.dispose(); return false; } return true; });
    for (let i = 0; i <= 14; i++) { const u = i / 14, x = o.x + (o.x2 - o.x) * u, y = o.y + (o.y2 - o.y) * u; setTimeout(() => burst(x, y, cols[i % cols.length], 5, { spd: 2.5, up: 2.5, life: .6, size: .3, y0: .9 }), i * 22); }
    light(o.x2, o.y2, o.col, 10, .6, 1.5); decal(o.x, o.y, TX.magic, o.col, 3, .8, { spin: 4, grow: .3 }); qq('flare', o.x2, o.y2, { col: o.col, s: 1.1, h: .8 }); qq('spark', o.x2, o.y2, { col: o.rainbow ? 0xfff3a0 : o.col, s: .9, h: .8 }); qq('star', o.x2, o.y2, { col: o.rainbow ? 0xffb3e0 : o.col, s: .8, h: .8 });
  },
  vortex: o => {
    const dur = o.dur || 3; qq('swirl', o.x, o.y, { col: o.col, s: Math.max(.6, o.r * 2 / 3), dur: dur - .4, h: .3 }); decal(o.x, o.y, TX.spiral, o.col, o.r * 2.4, dur, { spin: -6, grow: .2, k: 1.5 }); decal(o.x, o.y, TX.glow, 0x1a0b2e, o.r * 1.1, dur, { normal: 1, spin: 0, grow: .2, k: 1, alpha: .85, lift: .02 });
    const [wx, wz] = W(o.x, o.y), g = ground(o.x, o.y) + .5;
    emitter(dur - .3, 90, () => { const a = Math.random() * 6.28, r = o.r * (1 + Math.random() * .5); P.add(wx + Math.cos(a) * r * 2, g + Math.random() * 1.5, wz + Math.sin(a) * r * 2, -Math.cos(a) * r * 2.6 - Math.sin(a) * 2, 0, -Math.sin(a) * r * 2.6 + Math.cos(a) * 2, hot(Math.random() < .5 ? o.col : 0xffffff, 1.8), .35, .7, 0, 0); });
    setTimeout(() => { qq('star', o.x, o.y, { col: o.col, s: Math.max(1, o.r) }); qq('flare', o.x, o.y, { col: o.col, s: 1.4, h: .8 }); KINDS.ring({ x: o.x, y: o.y, col: o.col, r: o.r * 1.6 }); burst(o.x, o.y, o.col, 60, { spd: 7, up: 4, life: .9, size: .4 }); light(o.x, o.y, o.col, 12, .7); }, (dur - .3) * 1000);
  },
  zone: o => {
    const dur = o.dur || 5, [wx, wz] = W(o.x, o.y), g = ground(o.x, o.y);
    decal(o.x, o.y, TX.magic, o.col, o.r * 2.1, dur, { spin: .8, grow: .4, alpha: .6 }); if (o.fire) qq('embers', o.x, o.y, { col: o.col, s: Math.max(.5, o.r), dur: Math.max(.5, dur - .6), h: .1 });
    if (o.fire) decal(o.x, o.y, TX.glow, o.col, o.r * 2.2, dur, { spin: 0, grow: .5, alpha: .5 });
    emitter(dur, o.fire ? 80 : 70, () => { const a = Math.random() * 6.28, r = o.r * 2 * Math.sqrt(Math.random());
      if (o.fire) P.add(wx + Math.cos(a) * r, g + .1, wz + Math.sin(a) * r, (Math.random() - .5) * .4, 2.5 + Math.random() * 2.5, (Math.random() - .5) * .4, hot(Math.random() < .3 ? 0xffe08a : o.col, 1.9), .5 + Math.random() * .4, .8, -1, 0);
      else P.add(wx + Math.cos(a) * r + 1.5, g + 5 + Math.random() * 2, wz + Math.sin(a) * r, -1.2, -4 - Math.random() * 2, 0, hot(0xffffff, 1.3), .22, 1.4, 0, 0); });
    if (o.pillar) pillar(o.x, o.y, o.col, o.r * 1.2, 7, dur * .9);
  },
  rain: o => {
    const [wx, wz] = W(o.x, o.y); decal(o.x, o.y, TX.magic, o.col, o.r * 2.2, (o.n || 12) * .09 + 1.2, { spin: 1.5, grow: .3, alpha: .6 });
    for (let i = 0; i < (o.n || 12); i++) setTimeout(() => {
      const a = Math.random() * 6.28, r = o.r * Math.sqrt(Math.random()), x = o.x + Math.cos(a) * r / 2 * 2, y = o.y + Math.sin(a) * r / 2 * 2, [tx, tz] = W(x, y), g = ground(x, y), sx = tx - 2, sy = g + 10, C = hot(o.col, 2);
      let t = 0; const dur = .28;
      list.push(dt => { t += dt; const u = Math.min(1, t / dur), px = sx + (tx - sx) * u, py = sy + (g - sy) * u;
        for (let k = 0; k < 2; k++) P.add(px, py, tz, 0, 0, 0, C, o.size || .45, .18, 0, 0);
        if (u >= 1) { qq('hitstar', x, y, { col: o.col, h: .5 }); qq('hit', x, y, { col: o.col, s: 1.4, h: .3 }); burst(x, y, o.col, 8, { spd: 2.5, up: 2.5, life: .45, size: .28 }); decal(x, y, TX.ring, o.col, 1.4, .35, { grow: .1, fast: 1, spin: 0 }); return false; } return true; });
    }, 200 + i * 90);
  },
  shock: o => { qq('spark', o.x, o.y, { col: o.col, s: Math.max(.8, o.r * .5) }); qq('smoke', o.x, o.y, { col: 0xb0a49c, bright: 1, s: .8 }); for (let i = 0; i < 3; i++) setTimeout(() => KINDS.ring({ x: o.x, y: o.y, col: i ? 0xffffff : o.col, r: o.r * (1 + i * .3), dur: .5 }), i * 90); burst(o.x, o.y, o.col, 36, { spd: 6, up: 2.5, life: .7, size: .35, r: .4 }); if (o.crack) decal(o.x, o.y, TX.crack, o.col, o.r * 2.4, 1.6, { spin: 0, grow: .95, k: 1.1 }); light(o.x, o.y, o.col, 8, .45); },
  global: o => { const c2 = o.col2 || 0xffb000; qq('flare', o.x, o.y, { col: c2, s: 2.2, h: 1 }); qq('star', o.x, o.y, { col: c2, s: 2, h: 1 }); qq('rise', o.x, o.y, { col: c2, s: 1.6, dur: 1.2, h: .1 }); pillar(o.x, o.y, c2, 1.6, 14, 1.8); decal(o.x, o.y, TX.magic, c2, 9, 2, { spin: 1, grow: .2, alpha: .8 }); KINDS.ring({ x: o.x, y: o.y, col: c2, r: 4.5, dur: .8 }); light(o.x, o.y, c2, 9, 1.4, 5);
    if (o.view) emitter(1.6, 140, () => { const x = o.view.x + (Math.random() - .5) * o.view.w, y = o.view.y + (Math.random() - .5) * o.view.h, [tx, tz] = W(x, y); P.add(tx, ground(x, y) + 8, tz, 0, -9, 0, hot(Math.random() < .6 ? (o.col2 || 0xffb000) : o.col, 1.3), .4, .9, 0, 0); }); },

  smoke: o => { qq('smoke', o.x, o.y, { col: o.col || 0x8a7aa8, bright: 1, s: .7 }); KINDS.smoke0(o); }, smoke0: o => burst(o.x, o.y, o.col || 0x8a7aa8, 22, { spd: 1.5, up: 1, grav: -.6, life: 1.2, size: 1, k: .7, drag: 2 }),
};

TOON.hproj = o => {
  const [ax, az] = W(o.x1, o.y1), [bx, bz] = W(o.x2, o.y2), ay = ground(o.x1, o.y1) + 1.05, by = ground(o.x2, o.y2) + .6, dur = o.dur || .16, C = tcol(o.col, 1.6);
  const m = new THREE.Mesh(new THREE.SphereGeometry(.16, 10, 8), new THREE.MeshBasicMaterial({ color: C })); const core = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), new THREE.MeshBasicMaterial({ color: tcol(0xffffff, 1.8) })); core.renderOrder = 9; m.add(core); m.renderOrder = 8; scene.add(m);
  TST.add(ax, ay, az, 0, 0, 0, 0, 0, C, .1, .3); TST.add(ax, ay + .01, az, 0, 0, 0, 0, 0, tcol(0xffffff, 1.6), .08, .17);
  let t = 0, acc = 0; m.position.set(ax, ay, az);
  list.push(dt => { t += dt; const u = Math.min(1, t / dur); m.position.set(ax + (bx - ax) * u, ay + (by - ay) * u + Math.sin(u * Math.PI) * .25, az + (bz - az) * u);
    acc += dt; while (acc > .012) { acc -= .012; TST.add(m.position.x, m.position.y, m.position.z, 0, 0, 0, 0, 0, C, .16, .2); }
    if (u >= 1) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); core.geometry.dispose(); core.material.dispose(); if (!o.noHit) TOON.hit({ x: o.x2, y: o.y2, col: o.col, h: .6, big: o.big }); return false; } return true; });
};
TOON.slash = o => {
  // melee: flat crescent swoosh around the hero toward the target
  const [ax, az] = W(o.x1, o.y1), [bx, bz] = W(o.x2, o.y2), a0 = Math.atan2(bz - az, bx - ax), g = ground(o.x1, o.y1) + .7;
  const geo = new THREE.RingGeometry(.9, 1.5, 24, 1, -1.1, 2.2), mat = new THREE.MeshBasicMaterial({ color: tcol(o.col ?? 0xffffff, 1.5), transparent: true, side: THREE.DoubleSide, depthWrite: false });
  const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.rotation.z = -a0; m.position.set(ax, g, az); m.renderOrder = 9; scene.add(m);
  let t = 0; list.push(dt => { t += dt; const u = t / .2; m.rotation.z = -a0 + (u - .5) * 1.6; m.scale.setScalar(.8 + u * .4); mat.opacity = 1 - u * u; if (u >= 1) { scene.remove(m); geo.dispose(); mat.dispose(); return false; } return true; });
};
TOON.arc = o => {
  const pts = []; o.pts.forEach(([x, y], i) => { const [wx, wz] = W(x, y), g = ground(x, y) + (i ? .7 : (o.h0 || 2)); const v = new THREE.Vector3(wx, g, wz);
    if (i) { const a = pts[pts.length - 1]; for (let k = 1; k < 4; k++) pts.push(a.clone().lerp(v, k / 4).add(new THREE.Vector3((Math.random() - .5) * .5, (Math.random() - .5) * .4, (Math.random() - .5) * .5))); TOON.hit({ x, y, col: 0xffe066, h: .7 }); }
    pts.push(v); });
  if (pts.length < 2) return;
  for (let pass = 0; pass < 2; pass++) {
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0), pts.length * 3, pass ? .035 : .09, 4), new THREE.MeshBasicMaterial({ color: pass ? tcol(0xffffff, 2) : tcol(0xffd43b, 1.8), transparent: true, depthWrite: false }));
    tube.renderOrder = 8 + pass; scene.add(tube); let t = 0;
    list.push(dt => { t += dt; tube.material.opacity = t < .06 ? 1 : Math.max(0, 1 - (t - .06) / .16); if (t > .22) { scene.remove(tube); tube.geometry.dispose(); tube.material.dispose(); return false; } return true; });
  }
};
TOON.el = o => elemCast(o);
Object.assign(KINDS, TOON);
// ---------- 3D tower projectiles ----------
let PJ = null;
function projKit() {
  if (PJ) return PJ;
  const std = (c, e = 0, k = .6) => new THREE.MeshStandardMaterial({ color: c, emissive: e ? c : 0, emissiveIntensity: e, roughness: k, metalness: .1 });
  const arrow = new THREE.Group(); { const sh = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .7, 5), std(0x8d5a3b)); sh.rotation.x = Math.PI / 2; arrow.add(sh); const tip = new THREE.Mesh(new THREE.ConeGeometry(.06, .16, 5), std(0xd0d6dc, 0, .3)); tip.rotation.x = Math.PI / 2; tip.position.z = .42; arrow.add(tip); const f = new THREE.Mesh(new THREE.BoxGeometry(.12, .01, .14), std(0xffffff)); f.position.z = -.3; arrow.add(f); }
  PJ = {
    arrow, ball: new THREE.Mesh(new THREE.SphereGeometry(.17, 10, 8), std(0x2b2b33, 0, .4)),
    rock: new THREE.Mesh(new THREE.DodecahedronGeometry(.26, 0), std(0x8a7a6a, 0, .9)),
    bullet: new THREE.Mesh(new THREE.CapsuleGeometry(.05, .22, 3, 6), std(0xffe9a0, 1.6)),
    ice: new THREE.Mesh(new THREE.ConeGeometry(.09, .42, 6), std(0x9fe8ff, 1.2, .2)),
    fire: new THREE.Mesh(new THREE.SphereGeometry(.16, 10, 8), new THREE.MeshBasicMaterial({ color: hot(0xff7a2a, 2.2) })),
    orb: new THREE.Mesh(new THREE.SphereGeometry(.14, 10, 8), new THREE.MeshBasicMaterial({ color: hot(0xb197fc, 2) })),
  };
  PJ.ice.rotation.x = Math.PI / 2; const iceG = new THREE.Group(); iceG.add(PJ.ice); PJ.ice = iceG;
  PJ.bullet.rotation.x = Math.PI / 2; const bG = new THREE.Group(); bG.add(PJ.bullet); PJ.bullet = bG;
  return PJ;
}
const PTYPE = { 0: ['arrow', .35], 1: ['ball', .9], 2: ['rock', 2.4], 3: ['bullet', .05], 4: ['ice', .25], 6: ['fire', .4], 9: ['orb', .6] };
KINDS.proj = o => {
  const P0 = PTYPE[o.t]; if (!P0) return; const K = projKit(), m = K[P0[0]].clone(); m.traverse(c => { if (c.isMesh) c.castShadow = true; });
  const [ax, az] = W(o.x1, o.y1), [bx, bz] = W(o.x2, o.y2), ay = o.h1, by = o.h2, dist = Math.hypot(bx - ax, bz - az), arc = P0[1] * (1 + dist * .08), dur = o.dur || .25;
  scene.add(m); let t = 0; const prev = new THREE.Vector3(ax, ay, az), cur = new THREE.Vector3();
  const trail = o.t === 6 || o.t === 9 || o.t === 4;
  list.push(dt => {
    t += dt; const u = Math.min(1, t / dur);
    cur.set(ax + (bx - ax) * u, ay + (by - ay) * u + Math.sin(u * Math.PI) * arc, az + (bz - az) * u);
    m.position.copy(cur); if (cur.distanceToSquared(prev) > 1e-6) m.lookAt(cur.x * 2 - prev.x, cur.y * 2 - prev.y, cur.z * 2 - prev.z);
    if (o.t === 2 || o.t === 1) m.rotation.x += dt * 10;
    if (trail && P) P.add(cur.x, cur.y, cur.z, 0, .3, 0, hot(o.t === 6 ? 0xff9a3d : o.t === 4 ? 0xbfefff : 0xc7b2ff, 1.6), .28, .35, 0, 0);
    prev.copy(cur);
    if (u >= 1) { scene.remove(m); if (o.t === 1 || o.t === 2) TOON.boom({ x: o.x2, y: o.y2, r: o.t === 2 ? .6 : .42, col: 0xff9a3d }); else TOON.hit({ x: o.x2, y: o.y2, col: o.t === 4 ? 0x9fe8ff : o.t === 6 ? 0xff8a3d : o.t === 9 ? 0xb197fc : 0xffe9a0, h: .5, big: o.t === 6 || o.t === 9 }); return false; }
    return true;
  });
};

let QF = null; const qq = (k, x, y, o) => { if (QF) QF.qfx(k, x, y, o); };
export function vfxInit(s, cam, r) { scene = s; camera = cam; renderer = r; makeTextures(); toonInit(); elemInit({ scene: s, list: { push: f => list.push(f) }, W, ground: (x, y) => ground(x, y), tPuff, tShard, tStar, tSparks, tRing, shake: (ms, k) => window.__shake && window.__shake(ms, k), hitStop: ms => window.__hitStop && window.__hitStop(ms), impact: ms => window.__impact && window.__impact(ms), punch: (k, ms) => window.__punch && window.__punch(k, ms), lines: (ms, o) => window.__lines && window.__lines(ms, o) }); P = new Particles(2400); import('./qfx.js?v=12').then(m => { QF = m; m.qInit(scene, ground); }).catch(e => console.warn('quarks off', e)); }
export function vfxGround(fn) { ground = fn; if (QF) QF.qGround(fn); }
export function vfx(kind, o) { try { KINDS[kind] && KINDS[kind](o); } catch (e) { console.warn('vfx', kind, e); } }
export function vfxUpdate(dt, view) { dt *= (window.__vfxTS || 1); if (performance.now() < (window.__hsUntil || 0)) dt = 0; // hit stop
  if (QF) QF.qUpdate(dt);
  tTime += dt; for (const T of [TP, TS, TST, TR]) T && T.update(tTime);
  elemUpdate(dt);
  const cur = list; list = []; const keep = cur.filter(f => { try { return f(dt); } catch (e) { if (!window.__vfxErrN || window.__vfxErrN++ < 3) { window.__vfxErrN = window.__vfxErrN || 1; console.warn('vfx', e); window.__vfxErr = String(e && e.stack || e).slice(0, 300); } return false; } }); list = keep.concat(list);
  const pxPerUnit = renderer.domElement.height / Math.max(.001, camera.top - camera.bottom);
  P.update(dt, pxPerUnit);
}
