// ===== 3D spell VFX: ground magic circles, light pillars, particles, meteors, ice shards, lightning, beams, vortex =====
import * as THREE from 'three';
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
  const [wx, wz] = W(x, y), g = (o.h ?? ground(x, y)) + (o.y0 ?? .4), C = hot(c, o.k ?? 1.7), spd = o.spd ?? 3, up = o.up ?? 2;
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = spd * (.3 + Math.random() * .7), r = (o.r || 0) * Math.sqrt(Math.random());
    P.add(wx + Math.cos(a) * r, g + Math.random() * (o.hr || 0), wz + Math.sin(a) * r, Math.cos(a) * s, up * (.4 + Math.random()), Math.sin(a) * s, Math.random() < .25 ? hot(0xffffff, 1.4) : C, (o.size ?? .35) * (.6 + Math.random() * .8), (o.life ?? .9) * (.6 + Math.random() * .6), o.grav ?? 5, o.drag ?? 1.5); }
}
function emitter(dur, rate, fn) { let t = 0, acc = 0; list.push(dt => { t += dt; acc += rate * dt; while (acc >= 1) { acc--; fn(t / dur); } return t < dur; }); }
function light(x, y, c, power, dur, h = 2) { if (window.W3D) window.W3D.flash(x, y, c, power, dur * 1000, h); }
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
  hit: o => { qq('hit', o.x, o.y, { col: o.col, h: o.h ?? .7, s: o.s || 1 }); if (o.big) qq('hitstar', o.x, o.y, { col: o.col, h: o.h ?? .7 }); },
  smoke: o => { qq('smoke', o.x, o.y, { col: o.col || 0x8a7aa8, bright: 1, s: .7 }); KINDS.smoke0(o); }, smoke0: o => burst(o.x, o.y, o.col || 0x8a7aa8, 22, { spd: 1.5, up: 1, grav: -.6, life: 1.2, size: 1, k: .7, drag: 2 }),
};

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
    if (u >= 1) { scene.remove(m); if (o.t === 1 || o.t === 2) { qq('flare', o.x2, o.y2, { col: 0xffb060, s: .6, h: .5 }); qq('smoke', o.x2, o.y2, { col: 0xb0a49c, bright: 1, s: .45 }); } else qq('hit', o.x2, o.y2, { col: o.t === 4 ? 0xbfefff : o.t === 6 ? 0xff9a3d : 0xfff0c0, h: .5 }); return false; }
    return true;
  });
};

let QF = null; const qq = (k, x, y, o) => { if (QF) QF.qfx(k, x, y, o); };
export function vfxInit(s, cam, r) { scene = s; camera = cam; renderer = r; makeTextures(); P = new Particles(2400); import('./qfx.js?v=12').then(m => { QF = m; m.qInit(scene, ground); }).catch(e => console.warn('quarks off', e)); }
export function vfxGround(fn) { ground = fn; if (QF) QF.qGround(fn); }
export function vfx(kind, o) { try { KINDS[kind] && KINDS[kind](o); } catch (e) { console.warn('vfx', kind, e); } }
export function vfxUpdate(dt, view) {
  if (QF) QF.qUpdate(dt);
  const cur = list; list = []; const keep = cur.filter(f => f(dt)); list = keep.concat(list);
  const pxPerUnit = renderer.domElement.height / Math.max(.001, camera.top - camera.bottom);
  P.update(dt, pxPerUnit);
}
