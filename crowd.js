// ===== GPU crowd renderer: baked bone-matrix animation texture + instancing =====
// One draw call per unit type, zero per-unit skeleton work on the CPU.
import * as THREE from 'three';

const VS_PARS = `
attribute vec4 aSkI; attribute vec4 aSkW; attribute vec4 aAnim; attribute vec4 aTint;
uniform highp sampler2D uAnimTex; uniform float uTime; uniform float uFps;
varying vec4 vTint;
mat4 boneAt(int b, int row){
  vec4 r0 = texelFetch(uAnimTex, ivec2(b*3, row), 0), r1 = texelFetch(uAnimTex, ivec2(b*3+1, row), 0), r2 = texelFetch(uAnimTex, ivec2(b*3+2, row), 0);
  return mat4(r0.x, r1.x, r2.x, 0., r0.y, r1.y, r2.y, 0., r0.z, r1.z, r2.z, 0., r0.w, r1.w, r2.w, 1.);
}
mat4 skinAt(int row){
  mat4 m = boneAt(int(aSkI.x), row) * aSkW.x;
  if (aSkW.y > 0.) m += boneAt(int(aSkI.y), row) * aSkW.y;
  if (aSkW.z > 0.) m += boneAt(int(aSkI.z), row) * aSkW.z;
  return m;
}
`;
const VS_BEGIN = `
  float frames = aAnim.y, fr = max(0., (uTime - aAnim.z) * uFps * abs(aAnim.w));
  fr = aAnim.w > 0. ? mod(fr, frames - 1.) : min(fr, frames - 1.001);
  mat4 sk = skinAt(int(aAnim.x) + int(fr + .5) % int(frames));
  vec3 cPos = (sk * vec4(position, 1.)).xyz;
  vTint = aTint;`;
const VS_NORMAL = `vec3 objectNormal = normalize(mat3(sk) * normal);`;

const ALIAS = { Walking_A: 'Walk', Running_A: 'Run', '1H_Melee_Attack_Chop': 'Punch', '2H_Melee_Attack_Chop': 'Punch', Spellcast_Shoot: 'Idle_Attack', '1H_Ranged_Shoot': 'Punch', Death_A: 'Death', Hit_A: 'HitReact', Cheer: 'Yes' };
export class Crowd {
  constructor(scene) { this.scene = scene; this.types = {}; this.uTime = { value: 0 }; this.clips = null; }
  async load(base, names, cap = 400) {
    const idx = await (await fetch(base + 'units.json?v=4')).json();
    const AN = {}; // one baked animation texture per rig
    const anim = key => AN[key] || (AN[key] = (async () => { const aj = await (await fetch(base + `anim_${key}.json?v=4`)).json(), ab = await (await fetch(base + `anim_${key}.bin?v=4`)).arrayBuffer();
      const tex = new THREE.DataTexture(new Uint16Array(ab), aj.w, aj.h, THREE.RGBAFormat, THREE.HalfFloatType); tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.needsUpdate = true; return { tex, clips: aj.clips, fps: aj.fps }; })());
    const A0 = await anim(idx[names[0]].anim); this.clips = A0.clips; this.fps = A0.fps;
    const TL = new THREE.TextureLoader();
    const capAll = cap;
    await Promise.all(names.map(async name => { try {
      const cap = typeof capAll === 'function' ? capAll(name) : capAll;
      const h = idx[name], A = await anim(h.anim), tex = A.tex, buf = await (await fetch(base + name + '.bin?v=4')).arrayBuffer(), n = h.v, o = h.offs;
      const qp = new Uint16Array(buf, o[0], n * 3), qn = new Int8Array(buf, o[1], n * 4), qu = new Uint16Array(buf, o[2], n * 2), qi = new Uint8Array(buf, o[3], n * 4), qw = new Uint8Array(buf, o[4], n * 4), ind = new Uint16Array(buf, o[5], h.i);
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { P[i * 3 + k] = h.lo[k] + qp[i * 3 + k] / 65535 * h.sz[k]; N[i * 3 + k] = qn[i * 4 + k] / 127; } U[i * 2] = qu[i * 2] / 65535; U[i * 2 + 1] = qu[i * 2 + 1] / 65535; }
      const g = new THREE.InstancedBufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
      g.setAttribute('aSkI', new THREE.BufferAttribute(new Float32Array(qi), 4)); g.setAttribute('aSkW', new THREE.BufferAttribute(qw, 4, true));
      g.setIndex(new THREE.BufferAttribute(ind, 1));
      const aAnim = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage);
      const aTint = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage);
      g.setAttribute('aAnim', aAnim); g.setAttribute('aTint', aTint);
      const map = await TL.loadAsync(base + name + '.webp?v=4'); map.colorSpace = THREE.SRGBColorSpace; map.flipY = false;
      const mat = new THREE.MeshLambertMaterial({ map });
      mat.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, { uAnimTex: { value: tex }, uTime: this.uTime, uFps: { value: A.fps } });
        sh.vertexShader = VS_PARS + sh.vertexShader.replace('#include <beginnormal_vertex>', VS_BEGIN + '\n' + VS_NORMAL).replace('#include <begin_vertex>', 'vec3 transformed = cPos;');
        sh.fragmentShader = 'varying vec4 vTint;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.rgb = mix(gl_FragColor.rgb, vTint.rgb, vTint.a);');
      };
      mat.customProgramCacheKey = () => 'crowd';
      const mesh = new THREE.InstancedMesh(g, mat, cap); mesh.count = 0; mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.scene.add(mesh);
      this.types[name] = { mesh, aAnim, aTint, ids: [], h: h.h, cap, clips: A.clips };
    } catch (e) { console.warn('crowd type', name, e); window.__err && window.__err('crowd ' + name + ': ' + (e && e.message)); } }));
    return this;
  }
  // returns slot handle {t, i}
  add(type) { const T = this.types[type]; if (!T || T.mesh.count >= T.cap) return null; const i = T.mesh.count++; const hd = { t: T, i }; T.ids[i] = hd; this.play(hd, 'Idle', true); this.tint(hd, 0, 0, 0, 0); return hd; }
  remove(hd) { const T = hd.t, last = T.mesh.count - 1, i = hd.i; if (i !== last) { const lh = T.ids[last]; T.mesh.instanceMatrix.array.copyWithin(i * 16, last * 16, last * 16 + 16); T.aAnim.array.copyWithin(i * 4, last * 4, last * 4 + 4); T.aTint.array.copyWithin(i * 4, last * 4, last * 4 + 4); T.ids[i] = lh; lh.i = i; } T.ids[last] = null; T.mesh.count--; hd.i = -1; T.aAnim.needsUpdate = T.aTint.needsUpdate = true; }
  place(hd, x, y, z, rot, s = 1) { const e = hd.t.mesh.instanceMatrix.array, o = hd.i * 16, c = Math.cos(rot) * s, sn = Math.sin(rot) * s;
    e[o] = c; e[o + 1] = 0; e[o + 2] = -sn; e[o + 3] = 0; e[o + 4] = 0; e[o + 5] = s; e[o + 6] = 0; e[o + 7] = 0; e[o + 8] = sn; e[o + 9] = 0; e[o + 10] = c; e[o + 11] = 0; e[o + 12] = x; e[o + 13] = y; e[o + 14] = z; e[o + 15] = 1; }
  play(hd, clip, loop = true, speed = 1) { const C = hd.t.clips, c = C[clip] || C[ALIAS[clip]] || C.Idle || Object.values(C)[0], a = hd.t.aAnim.array, o = hd.i * 4; a[o] = c[0]; a[o + 1] = c[1]; a[o + 2] = this.uTime.value - (loop ? Math.random() * c[2] : 0); a[o + 3] = loop ? speed : -speed; hd.t.aAnim.needsUpdate = true; hd.clip = clip; }
  tint(hd, r, g, b, a) { const t = hd.t.aTint.array, o = hd.i * 4; t[o] = r; t[o + 1] = g; t[o + 2] = b; t[o + 3] = a; hd.t.aTint.needsUpdate = true; }
  clipDur(clip) { return (this.clips[clip] || [0, 0, 1])[2]; }
  update(dt) { this.uTime.value += dt; for (const T of Object.values(this.types)) T.mesh.instanceMatrix.needsUpdate = true; }
  get count() { let n = 0; for (const T of Object.values(this.types)) n += T.mesh.count; return n; }
}
