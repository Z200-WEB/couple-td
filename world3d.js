// ===== live 3D world layer (three.js): terrain, water/lava, light & shadow, post effects =====
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { vfxInit, vfx, vfxUpdate, vfxGround } from './vfx3d.js?v=94';
import * as U from './units3d.js?v=40';

const V = '?v=22';
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const cache = new Map();
const S3 = Math.sqrt(3);
const EL = 50 * Math.PI / 180, SN = Math.sin(EL), CS = Math.cos(EL);
let slice = null, SL = null, lens = null, LZ = null, glass = null, GW = [], GC = null, gtao = null, renderer, scene, camera, composer, bloom, tilt, grade, sun, hemi, lights = [], water = null, holder = null, MAP = null, T = null;
let lost = false, lastMap = null, lastTheme = null, mountEl = null;
let atlas = null, matStd = null, matTree = null, quality = 3, slowFrames = 0, lastT = 0, qWin = [], qHold = 0, qLock = /[?&]qlock/.test(location.search), qSlow = 0, qFast = 0, fpsEl = null, uTime = { value: 0 };
const isMobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));

const natureP = {};
const NTINT = { grass: [[1, 1, 1], 0], snow: [[.92, .96, 1.04], .5], desert: [[.9, .74, .48], .38], volcano: [[.3, .22, .22], .55] };
function loadModel(name) {
  const pk = /^nf_/.test(name) ? 'nature' : /^(kn|qm)_/.test(name) ? 'nature2' : null;
  if (pk) {
    if (!natureP[pk]) natureP[pk] = new Promise((res, rej) => loader.load(pk + '.glb' + V, g => res(g.scene), undefined, rej));
    return natureP[pk].then(sc => { const n = sc.getObjectByName(name); if (!n) throw new Error('no ' + name); const c = n.clone(); return c; });
  }
  if (!cache.has(name)) cache.set(name, new Promise((res, rej) => loader.load(name + '.gltf', g => res(g.scene), undefined, rej)));
  return cache.get(name);
}
// ---------- materials ----------
const CLOUD = `
float h21(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 4; i++) { v += a * vn(p); p *= 2.03; a *= .5; } return v; }`;
function patch(mat, sway) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.uTime = uTime;
    sh.vertexShader = 'uniform float uTime;\nvarying vec3 vWP;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      ${sway ? `{
      #ifdef USE_INSTANCING
      vec4 wp0 = modelMatrix * instanceMatrix * vec4(position, 1.);
      #else
      vec4 wp0 = modelMatrix * vec4(position, 1.);
      #endif
      float k = max(0., position.y) * .06; transformed.x += sin(uTime * 1.6 + wp0.x * .5 + wp0.z * .3) * k; transformed.z += cos(uTime * 1.3 + wp0.z * .5) * k * .6; }` : ''}`)
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
      #ifdef USE_INSTANCING
      vWP = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz;
      #else
      vWP = (modelMatrix * vec4(transformed, 1.)).xyz;
      #endif`);
    sh.fragmentShader = 'uniform float uTime;\nvarying vec3 vWP;\n' + CLOUD + '\n' + sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
      float cl = smoothstep(.48, .72, fbm(vWP.xz * .045 + vec2(uTime * .018, uTime * .011)));
      gl_FragColor.rgb *= 1. - cl * .22;`);
  };
  mat.customProgramCacheKey = () => sway ? 'sway' : 'std';
}
function makeAtlas(img, theme) {
  const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
  const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
  const cw = img.width / 8, ch = img.height / 4, [top, bot] = theme.grass;
  const gr = g.createLinearGradient(0, ch * 2, 0, ch * 3); gr.addColorStop(0, `rgb(${top})`); gr.addColorStop(1, `rgb(${bot})`);
  g.fillStyle = gr; g.fillRect(0, ch * 2, cw, ch);
  if (theme.water === 'lava') { // darken rocks a little for the volcano
    g.globalCompositeOperation = 'multiply'; g.fillStyle = '#c9b8b0'; g.fillRect(cw * 2, 0, cw * 3, ch); g.globalCompositeOperation = 'source-over';
  }
  const t = new THREE.CanvasTexture(cv); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
// ---------- water / lava ----------
function shoreTexture(map, landFn) {
  // top-down mask of land (white) blurred → used for foam & shallow colour
  const R = 512, ext = (map.N + 8) * 2 * 1.05, cv = document.createElement('canvas'); cv.width = cv.height = R;
  const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, R, R); g.fillStyle = '#fff';
  const toPx = v => (v / ext * .5 + .5) * R, rad = 1.18 / ext * .5 * R;
  if (landFn) { const id = g.getImageData(0, 0, R, R); for (let py = 0; py < R; py++) for (let px = 0; px < R; px++) { const x = ((px + .5) / R * 2 - 1) * ext, z = ((py + .5) / R * 2 - 1) * ext; if (landFn(x, z)) { const o = (py * R + px) * 4; id.data[o] = id.data[o + 1] = id.data[o + 2] = 255; } } g.putImageData(id, 0, 0); }
  else for (const [q, r, h, t] of map.hexes) { if (t === 'water' || t === 'sea') continue; const x = 2 * (q + r / 2), z = S3 * r; g.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; g[i ? 'lineTo' : 'moveTo'](toPx(x) + Math.cos(a) * rad, toPx(z) + Math.sin(a) * rad); } g.fill(); }
  // separable box blur ×3
  let d = g.getImageData(0, 0, R, R), a = new Float32Array(R * R); for (let i = 0; i < R * R; i++) a[i] = d.data[i * 4] / 255;
  const b = new Float32Array(R * R), rr = 6;
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < R; y++) { let s = 0; for (let x = -rr; x <= rr; x++) s += a[y * R + Math.min(R - 1, Math.max(0, x))]; for (let x = 0; x < R; x++) { b[y * R + x] = s / (2 * rr + 1); s += a[y * R + Math.min(R - 1, x + rr + 1)] - a[y * R + Math.max(0, x - rr)]; } }
    for (let x = 0; x < R; x++) { let s = 0; for (let y = -rr; y <= rr; y++) s += b[Math.min(R - 1, Math.max(0, y)) * R + x]; for (let y = 0; y < R; y++) { a[y * R + x] = s / (2 * rr + 1); s += b[Math.min(R - 1, y + rr + 1) * R + x] - b[Math.max(0, y - rr) * R + x]; } }
  }
  for (let i = 0; i < R * R; i++) { const v = Math.min(255, a[i] * 255); d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.needsUpdate = true; return { tex: t, ext };
}
function makeWater(map, theme, landFn) {
  const { tex, ext } = shoreTexture(map, landFn);
  const kind = theme.water === 'lava' ? 2 : theme.water === 'ice' ? 1 : 0;
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime, uShore: { value: tex }, uExt: { value: ext }, uKind: { value: kind }, uSun: { value: new THREE.Vector3(-3, 6, 4).normalize() } },
    vertexShader: `varying vec3 vWP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vWP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uTime, uExt; uniform int uKind; uniform sampler2D uShore; varying vec3 vWP; ${CLOUD}
      void main(){
        vec2 uv = vWP.xz / uExt * .5 + .5; float sh = texture2D(uShore, uv).r;
        float t = uTime;
        vec2 p = vWP.xz;
        float w1 = fbm(p * .35 + vec2(t * .25, t * .18)), w2 = fbm(p * .8 - vec2(t * .3, -t * .22));
        float wave = w1 * .6 + w2 * .4;
        vec3 col;
        if (uKind == 2) { // lava
          float f = fbm(p * .25 + vec2(t * .05, -t * .04) + wave);
          col = mix(vec3(.45, .05, .02), vec3(1.3, .45, .08), smoothstep(.35, .75, f));
          col += vec3(1.6, .9, .3) * smoothstep(.72, .9, f);
          col = mix(col, vec3(.12, .04, .03), smoothstep(.55, .85, sh) * .7);
          float rim = smoothstep(.25, .45, sh) - smoothstep(.45, .7, sh); col += vec3(1.4, .6, .1) * rim * (.6 + .4 * sin(t * 3. + p.x));
        } else {
          vec3 deep = uKind == 1 ? vec3(.36, .62, .78) : vec3(.10, .42, .70);
          vec3 shallow = uKind == 1 ? vec3(.78, .92, .98) : vec3(.25, .78, .86);
          col = mix(deep, shallow, smoothstep(.05, .55, sh));
          col *= .9 + wave * .25;
          float spark = min(.6, pow(max(0., vn(p * 2.4 + vec2(t * .9, t * .6)) * vn(p * 3.1 - t * .7) - .55) * 2.2, 3.) * (uKind == 1 ? .4 : 1.4));
          col += spark;
          float foam = smoothstep(.32, .44, sh + (w2 - .5) * .12) * (1. - smoothstep(.5, .62, sh));
          float bands = .5 + .5 * sin(sh * 40. - t * 2.2);
          col = mix(col, vec3(1.), foam * (.55 + .45 * bands) * (uKind == 1 ? .5 : .9));
        }
        float cl = smoothstep(.48, .72, fbm(vWP.xz * .045 + vec2(uTime * .018, uTime * .011)));
        col *= 1. - cl * .2;
        gl_FragColor = vec4(col, 1.);
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(600, 600, 1, 1), mat); m.rotation.x = -Math.PI / 2; m.position.y = WATER_Y;
  return m;
}
// ---------- organic terrain (hex logic stays, visuals are a smooth terraced cliff island) ----------
const WATER_Y = -1.45, SEA_FLOOR = -2.8;
const TCOL = {
  grass: { sand: [0xf3e0a6, 0xd9be82], top: [0x7fcf5a, 0x74c452, 0x8ad663], cliff: [0xc98a58, 0xb47448, 0xd9a06a, 0xa86a42], lip: 0x5fae45 },
  snow: { sand: [0xe9eef5, 0xc7d3e2], top: [0xf4f8ff, 0xe8f0fb, 0xffffff], cliff: [0x9fb2c9, 0x8ba0ba, 0xb4c5d8, 0x7f95b0], lip: 0xdfe9f7 },
  desert: { sand: [0xf6e2b0, 0xdcc08a], top: [0xefd08f, 0xe6c47f, 0xf3d89c], cliff: [0xd39a5c, 0xc0864a, 0xe2ad72, 0xb07440], lip: 0xe0bb78 },
  volcano: { sand: [0x4a3f3a, 0x2e2724], top: [0x6e5c54, 0x655249, 0x77655c], cliff: [0x3e302b, 0x4b3a33, 0x332724, 0x55413a], lip: 0x5a4a43 },
};
function hh(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, y) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hh(i, j) * (1 - u) + hh(i + 1, j) * u) * (1 - v) + (hh(i, j + 1) * (1 - u) + hh(i + 1, j + 1) * u) * v; }
function terrainField(map) {
  const N = map.N + 8, W = 2 * N + 1, cell = new Int8Array(W * W).fill(-1), hgt = new Float32Array(W * W);
  for (const [q, r, h, t] of map.hexes) { if (Math.abs(q) > N || Math.abs(r) > N) continue; const i = (r + N) * W + (q + N); if (t === 'water' || t === 'sea') { cell[i] = 0; continue; } cell[i] = t === 'ramp' ? 2 : 1; hgt[i] = t === 'mtn' ? h + 2.2 : t === 'ramp' ? h + .5 : h; }
  const SG = 2 * .8 * .8, S3_ = Math.sqrt(3);
  return (x, z) => {
    const wx = x + (vnoise(x * .35, z * .35) - .5) * .9, wz = z + (vnoise(x * .35 + 17, z * .35 + 9) - .5) * .9;
    const rf = wz / S3_, qf = wx / 2 - rf / 2, q0 = Math.round(qf), r0 = Math.round(rf);
    let sw = 0, lw = 0, hs = 0, rw = 0;
    for (let dr = -2; dr <= 2; dr++) for (let dq = -2; dq <= 2; dq++) {
      const q = q0 + dq, r = r0 + dr, cx = 2 * (q + r / 2), cz = S3_ * r, d2 = (cx - wx) ** 2 + (cz - wz) ** 2; if (d2 > 9) continue;
      const w = Math.exp(-d2 / SG), inb = q + N >= 0 && q + N < W && r + N >= 0 && r + N < W, i = (r + N) * W + (q + N), c = inb ? cell[i] : -1;
      sw += w; if (c > 0) { lw += w; hs += w * hgt[i]; if (c === 2) rw += w; }
    }
    const land = sw ? lw / sw : 0; if (land < .02) return SEA_FLOOR;
    const H = hs / lw, i = Math.floor(H), t = H - i, ss = Math.min(1, Math.max(0, (t - .32) / .36)), ter = i + ss * ss * (3 - 2 * ss);
    const rk = Math.min(1, Math.max(0, (rw / lw - .25) / .35)), top = ter + (H - ter) * rk;
    const k = Math.min(1, Math.max(0, (land - .14) / .5)), kk = Math.pow(k, .55); // long gentle beach
    return SEA_FLOOR + (top - SEA_FLOOR) * kk;
  };
}
const SAND1 = new THREE.Color();
function makeTerrain(map, theme) {
  const f = terrainField(map), C = TCOL[map.theme] || TCOL.grass, ext = (map.N + 5) * 2 * 1.05, step = isMobile ? .62 : .5, n = Math.ceil(2 * ext / step);
  const NV = (n + 1) * (n + 1), vx = new Float32Array(NV), vz = new Float32Array(NV), vy = new Float32Array(NV);
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const k = j * (n + 1) + i, x = -ext + i * step + (hh(i, j) - .5) * step * .45, z = -ext + j * step + (hh(j + 7, i) - .5) * step * .45; vx[k] = x; vz[k] = z; vy[k] = f(x, z); }
  const pos = [], col = [], c = new THREE.Color(), tops = C.top.map(h => new THREE.Color(h)), cl = C.cliff.map(h => new THREE.Color(h)), lip = new THREE.Color(C.lip), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
  const tri = (p, q, r) => {
    if (vy[p] <= SEA_FLOOR + .01 && vy[q] <= SEA_FLOOR + .01 && vy[r] <= SEA_FLOOR + .01) return;
    a.set(vx[q] - vx[p], vy[q] - vy[p], vz[q] - vz[p]); b.set(vx[r] - vx[p], vy[r] - vy[p], vz[r] - vz[p]); d.crossVectors(b, a).normalize(); if (d.y < 0) d.negate();
    const cy = (vy[p] + vy[q] + vy[r]) / 3, cx = (vx[p] + vx[q] + vx[r]) / 3, cz = (vz[p] + vz[q] + vz[r]) / 3, hz = hh(cx * 3.1, cz * 2.7);
    if (cy < -.12 && cy > SEA_FLOOR + .2 && C.sand) { const t = Math.min(1, (-.12 - cy) / 1.6); c.set(C.sand[0]).lerp(SAND1.set(C.sand[1]), t).multiplyScalar(.97 + hz * .04); }
    else if (d.y > .86) { const nn = vnoise(cx * .18, cz * .18); c.copy(tops[0]).lerp(tops[nn > .5 ? 2 : 1], Math.abs(nn - .5) * 1.6).multiplyScalar(.97 + hz * .025); }
    else if (d.y > .62) c.copy(lip).lerp(cl[0], (.86 - d.y) / .24 * .7);
    else { const band = Math.floor((cy - SEA_FLOOR) * 2.4 + vnoise(cx * .5, cz * .5) * 1.4); c.copy(cl[((band % cl.length) + cl.length) % cl.length]).multiplyScalar(.72 + .28 * Math.min(1, Math.max(0, (cy - SEA_FLOOR) / 3.5)) + (hz - .5) * .06); }
    for (const v of [p, q, r]) { pos.push(vx[v], vy[v], vz[v]); col.push(c.r, c.g, c.b); }
  };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * (n + 1) + i, k1 = k + 1, k2 = k + n + 1, k3 = k2 + 1; if ((i + j) & 1) { tri(k, k2, k1); tri(k1, k2, k3); } else { tri(k, k2, k3); tri(k, k3, k1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .92, metalness: 0 }); patch(m, false);
  const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  mesh.userData.land = (x, z) => f(x, z) > WATER_Y + .05; mesh.userData.f = f;
  return mesh;
}

// ---------- waterfalls + birds ----------
let birds = [];
function makeFalls(map, grp) {
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform float uTime; uniform float uA; varying vec2 vUv; ${CLOUD}
      void main(){ float t = uTime; float n = vn(vec2(vUv.x * 9., vUv.y * 2.5 + t * 2.6)) * .6 + vn(vec2(vUv.x * 21., vUv.y * 5. + t * 3.4)) * .4;
        vec3 c = mix(vec3(.45,.78,.95), vec3(1.), smoothstep(.45, .8, n)); c = mix(c, vec3(1.), (1. - smoothstep(0., .2, vUv.y)) * .8);
        float a = smoothstep(0., .18, vUv.x) * smoothstep(1., .82, vUv.x) * (.75 + n * .25) * smoothstep(1., .93, vUv.y);
        gl_FragColor = vec4(c, a); }` });
  const foam = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform float uTime; uniform float uA; varying vec2 vUv; ${CLOUD}
      void main(){ vec2 p = vUv - .5; float r = length(p) * 2.; float n = vn(p * 9. + vec2(0., -uTime * 1.5)) ; float a = (1. - smoothstep(.3, 1., r)) * smoothstep(.25, .6, n + (1. - r) * .4); gl_FragColor = vec4(vec3(1.), a * .9); }` });
  for (const [x, h, z, ang] of map.falls || []) {
    const H = h - WATER_Y + .15, pl = new THREE.Mesh(new THREE.PlaneGeometry(1.7, H, 1, 1), mat);
    pl.position.set(x + Math.sin(ang) * .35, WATER_Y + H / 2 - .05, z + Math.cos(ang) * .35); pl.rotation.y = ang; pl.rotateX(-.12); pl.renderOrder = 6; grp.add(pl);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), foam); f.rotation.x = -Math.PI / 2; f.position.set(x + Math.sin(ang) * 1.1, WATER_Y + .03, z + Math.cos(ang) * 1.1); f.renderOrder = 6; grp.add(f);
  }
}
function makeBirds(map, grp) {
  birds = []; if (map.theme === 'volcano') return;
  const m = new THREE.MeshStandardMaterial({ color: map.theme === 'desert' ? 0x6b4a3a : 0xffffff, side: THREE.DoubleSide, roughness: .8 }), wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.12, .55, 0, .05, 0, 0, .14], 3)); wg.computeVertexNormals();
  const flocks = 3, R0 = map.N * 2 * .7;
  for (let f = 0; f < flocks; f++) for (let i = 0; i < 5; i++) {
    const b = new THREE.Group(), L = new THREE.Mesh(wg, m), Rw = new THREE.Mesh(wg, m); Rw.scale.x = -1; b.add(L, Rw); L.castShadow = Rw.castShadow = true; grp.add(b);
    birds.push({ b, L, Rw, f, i, r: R0 * (.5 + f * .35), y: 9 + f * 2.5 + Math.random(), sp: (.06 + f * .02) * (f % 2 ? -1 : 1), ph: Math.random() * 6, off: [(i % 2 ? 1 : -1) * Math.ceil(i / 2) * .9, -Math.ceil(i / 2) * .9] });
  }
}
function updateBirds(t) {
  for (const B of birds) {
    const a = t * B.sp + B.f * 2.1, cx = Math.cos(a) * B.r, cz = Math.sin(a) * B.r, dir = Math.sign(B.sp), tx = -Math.sin(a) * dir, tz = Math.cos(a) * dir;
    B.b.position.set(cx + tx * B.off[1] - tz * B.off[0], B.y + Math.sin(t * .7 + B.ph) * .4, cz + tz * B.off[1] + tx * B.off[0]); B.b.rotation.y = Math.atan2(tx, tz);
    const fl = Math.sin(t * 9 + B.ph) * .7; B.L.rotation.z = fl; B.Rw.rotation.z = -fl;
  }
}
// ---------- build ----------

// ---- enemy route ribbons: animated chevrons that flow from each portal to the castle ----
let routeGrp = null, routeSig = '', terrainMesh = null;
function groundY(x, z, fb) { const f = terrainMesh && terrainMesh.userData.f; if (!f) return fb; const y = f(x, z); return Math.abs(y - fb) < 2.5 ? Math.max(y, fb - .3) : fb; }
function setRoutes(paths, alpha = 1) {
  routeMat().uniforms.uA.value += (alpha - routeMat().uniforms.uA.value) * .08;
  const sig = paths.map(p => p.map(q => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(';')).join('|');
  if (sig === routeSig || !holder) return; routeSig = sig;
  if (routeGrp) { routeGrp.parent?.remove(routeGrp); routeGrp.traverse(o => o.geometry?.dispose()); }
  routeGrp = new THREE.Group(); holder.add(routeGrp);
  const mat = routeMat();
  for (const pts of paths) {
    if (pts.length < 2) continue;
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, h]) => new THREE.Vector3(2 * x, h, 2 * y)), false, 'centripetal', .5);
    const L = curve.getLength(), n = Math.max(8, Math.ceil(L / .35)), W = .55, pos = [], uv = [], idx = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, p = curve.getPointAt(t), tg = curve.getTangentAt(t); const nx = -tg.z, nz = tg.x, nl = Math.hypot(nx, nz) || 1;
      for (const sd of [-1, 1]) { const X = p.x + nx / nl * W * sd, Z = p.z + nz / nl * W * sd; pos.push(X, groundY(X, Z, p.y) + .1, Z); uv.push(t * L, (sd + 1) / 2); }
      if (i < n) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const m = new THREE.Mesh(g, mat); m.userData.len = L; m.renderOrder = 7; m.frustumCulled = false; routeGrp.add(m);
  }
}
let _routeMat = null;
function routeMat() {
  if (_routeMat) return _routeMat;
  return _routeMat = new THREE.ShaderMaterial({
    uniforms: { uTime, uA: { value: 1 } }, side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform float uTime; uniform float uA; varying vec2 vUv;
      void main(){
        float s = vUv.x * .9 - uTime * 1.1; float c = fract(s);
        float y = abs(vUv.y - .5) * 2.;           // 0 centre → 1 edge
        float chev = 1. - smoothstep(.04, .16, abs(c - .5 + y * .28 - .14));
        float edge = 1. - smoothstep(.82, 1., y);
        float fade = smoothstep(0., 2.5, vUv.x);
        float rim = 1. - smoothstep(.04, .1, abs(y - .9));
        float a = max(chev * .95, rim * .5) * edge * fade + .1 * edge * fade;
        vec3 col = mix(vec3(.55, .01, .06), vec3(1., .22, .03), chev);
        gl_FragColor = vec4(col, min(1., a) * uA);
      }`,
  });
}
async function build(map, theme) {
  qHold = performance.now() + 6000; qWin.length = 0; // shader compiles & asset loads are not "slow device"
  MAP = map; T = theme; lastMap = map; lastTheme = theme;
  if (holder) { scene.remove(holder); holder.traverse(o => { if (o.isMesh) { o.geometry.dispose?.(); } }); }
  holder = new THREE.Group(); scene.add(holder);
  scene.background = new THREE.Color(theme.sky); scene.fog = null;
  hemi.color.set(theme.sky); hemi.groundColor.set(theme.hemiG); hemi.intensity = theme.amb;
  sun.color.set(theme.sun); sun.intensity = theme.sunI;
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = 'hexagons_medieval.png' + V; });
  if (atlas) atlas.dispose(); atlas = makeAtlas(img, theme);
  matStd = new THREE.MeshStandardMaterial({ map: atlas, roughness: .82, metalness: 0 }); patch(matStd, false);
  matTree = new THREE.MeshStandardMaterial({ map: atlas, roughness: .85, metalness: 0 }); patch(matTree, true);
  const natMats = {}, nt = NTINT[map.theme] || NTINT.grass;
  const natMat = (src, sway) => { const k = src.uuid + (sway ? 's' : 'r'); if (natMats[k]) return natMats[k]; const m = src.clone(); m.roughness = .9; m.metalness = 0; m.side = sway ? THREE.DoubleSide : THREE.FrontSide; m.normalMap = null; patch(m, sway); const ob = m.onBeforeCompile; m.onBeforeCompile = sh => { ob(sh); sh.uniforms.uNT = { value: new THREE.Vector3(...nt[0]) }; sh.uniforms.uNA = { value: nt[1] }; sh.fragmentShader = 'uniform vec3 uNT; uniform float uNA;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, uNT * (.55 + .45 * dot(diffuseColor.rgb, vec3(.6))), uNA);'); }; m.customProgramCacheKey = () => 'nat' + (sway ? 's' : 'r') + (m.alphaTest > 0 ? 'a' : '') + map.theme; return natMats[k] = m; };
  // gather instances
  const inst = new Map(), add = (name, x, y, z, rot, s) => { if (!inst.has(name)) inst.set(name, []); inst.get(name).push([x, y, z, rot, s]); };
  const terrain = makeTerrain(map, theme); holder.add(terrain); terrainMesh = terrain; routeSig = ''; routeGrp = null;
  for (const [m, x, y, z, rot, s] of map.decor) add(m, x, y, z, rot, s);
  for (const [m, x, y, z, rot, s] of map.town) add(m, x, y, z, rot, s);
  const names = [...inst.keys()];
  const models = await Promise.all(names.map(n => loadModel(n).catch(() => null)));
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), Sc = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  names.forEach((name, i) => {
    const list = inst.get(name), root = models[i]; if (!root) return; root.updateMatrixWorld(true);
    const tree = /tree|cloud/.test(name), cloud = /cloud/.test(name), tile = /^hex_/.test(name), nat = /^(nf|kn|qm)_/.test(name), tiny = /^nf_Grass|^nf_Bush_1_A|^nf_Rock_2_A|^kn_(flower|mushroom|grass|lily|log|stump|campfire)|^qm_(Flower|Fern|Mushroom)/.test(name);
    root.traverse(o => {
      if (!o.isMesh) return;
      const mat = nat ? natMat(o.material, /Tree|Bush|Grass|tree_|flower|grass|plant|Flower|Fern/.test(name) && !/palm|cactus/.test(name)) : cloud ? new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: .92 }) : tree ? matTree : matStd;
      const im = new THREE.InstancedMesh(o.geometry, mat, list.length);
      list.forEach(([x, y, z, rot, s], k) => { Q.setFromAxisAngle(Y, rot * Math.PI / 180); P.set(x, y, z); Sc.setScalar(s); M4.compose(P, Q, Sc).multiply(o.matrixWorld); im.setMatrixAt(k, M4); });
      if (tile) { const c = new THREE.Color(); list.forEach(([x, y, z], k) => { const v = 1 + (Math.sin(x * 12.9898 + z * 78.233) * 43758.5453 % 1) * .07 + Math.max(0, y) * .035; c.setRGB(v, v, v * .98); im.setColorAt(k, c); }); }
      im.castShadow = !tile && !cloud && !tiny; im.receiveShadow = !cloud; if (cloud) im.castShadow = true;
      im.frustumCulled = false; holder.add(im);
    });
  });
  water = makeWater(map, theme, terrain.userData.land); holder.add(water); makeFalls(map, holder); makeBirds(map, holder);
  U.unitsMaterial(matStd); U.towersClear(); U.wallsClear(); U.monsterClear(); U.heroesClear(); U.preloadTowers(); U.preloadHero();
  const lavaGlow = theme.water === 'lava';
  bloom.strength = lavaGlow ? .55 : .32; bloom.threshold = lavaGlow ? .7 : .86;
  grade.uniforms.uTint.value.set(...(lavaGlow ? [1.06, .96, .92] : theme.water === 'ice' ? [.97, 1, 1.05] : [1.02, 1.01, .97]));
}
// ---------- setup ----------
function init(el) {
  mountEl = el;
  renderer = new THREE.WebGLRenderer({ antialias: !isMobile, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const cv = renderer.domElement; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:0';
  el.prepend(cv); impactInit(el, cv);
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; console.warn('3D context lost'); }, false);
  cv.addEventListener('webglcontextrestored', () => { lost = false; holder = null; if (lastMap) build(lastMap, lastTheme).catch(() => {}); }, false);
  scene = new THREE.Scene();
  camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 6, 320);
  hemi = new THREE.HemisphereLight(0xffffff, 0x445533, .9); scene.add(hemi);
  sun = new THREE.DirectionalLight(0xfff1d6, 2.6); sun.castShadow = true;
  sun.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02;
  scene.add(sun); scene.add(sun.target);
  for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0xffffff, 0, 9, 1.6); l.userData.until = 0; scene.add(l); lights.push(l); }
  vfxInit(scene, camera, renderer); U.unitsInit(scene);
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  try {
    gtao = new GTAOPass(scene, camera, 512, 512);
    gtao.output = GTAOPass.OUTPUT.Default; gtao.blendIntensity = 1;
    gtao.updateGtaoMaterial({ radius: 2.6, distanceExponent: 1.2, thickness: 4, scale: 2.4, samples: isMobile ? 8 : 16, distanceFallOff: 1 });
    gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: isMobile ? 4 : 6, rings: 2, samples: isMobile ? 8 : 16 });
    { const ss = gtao.setSize.bind(gtao); gtao.setSize = (w, h) => ss(Math.max(1, w >> 1), Math.max(1, h >> 1)); } // AO at half res: ~4x cheaper, looks the same after denoise
    // AO must ignore see-through VFX (they don't write depth), otherwise spells leave dark 'ghost' shapes
    gtao.overrideVisibility = function () { const cache = this._visibilityCache; this.scene.traverse(o => { cache.set(o, o.visible); if (o.isPoints || o.isLine || o.userData.noAO || (o.material && o.material.transparent && !o.material.depthWrite)) o.visible = false; }); }; // noAO: big see-through spirits (ice fox) stay out of the AO pass, or they turn black
    composer.addPass(gtao); if (/[?&]noao/.test(location.search)) gtao.enabled = false; if (/[?&]aodbg/.test(location.search)) gtao.output = GTAOPass.OUTPUT.Denoise;
  } catch (e) { console.warn('gtao off', e); gtao = null; }
  bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .32, .45, .86); composer.addPass(bloom);
  composer.addPass(new OutputPass());
  tilt = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uAmt: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uRes; uniform float uAmt; varying vec2 vUv;
      void main(){ float d = smoothstep(.33, .5, abs(vUv.y - .5)) * uAmt; vec2 px = d * 1.5 / uRes; vec4 c = texture2D(tDiffuse, vUv) * .2;
        c += (texture2D(tDiffuse, vUv + vec2(px.x, px.y)) + texture2D(tDiffuse, vUv - vec2(px.x, px.y)) + texture2D(tDiffuse, vUv + vec2(-px.x, px.y)) + texture2D(tDiffuse, vUv + vec2(px.x, -px.y))) * .14;
        c += (texture2D(tDiffuse, vUv + vec2(px.x * 2., 0.)) + texture2D(tDiffuse, vUv - vec2(px.x * 2., 0.)) + texture2D(tDiffuse, vUv + vec2(0., px.y * 2.)) + texture2D(tDiffuse, vUv - vec2(0., px.y * 2.))) * .06;
        gl_FragColor = c; }` });
  composer.addPass(tilt);
  grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uTint: { value: new THREE.Vector3(1, 1, 1) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 uTint; varying vec2 vUv;
      void main(){ vec4 c = texture2D(tDiffuse, vUv); vec3 g = c.rgb * uTint; float l = dot(g, vec3(.299,.587,.114)); g = mix(vec3(l), g, 1.12); g = (g - .5) * 1.05 + .5;
        float v = 1. - smoothstep(.35, .95, length((vUv - .5) * vec2(1.1, 1.))); g *= mix(.78, 1., v); gl_FragColor = vec4(g, 1.); }` });
  composer.addPass(grade);
  // 次元斬り: the whole picture is cut along a line and the two halves slide apart, then snap back (window.__slice)
  slice = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uP: { value: new THREE.Vector2(.5, .5) }, uT: { value: new THREE.Vector2(0, 1) }, uAsp: { value: 1 }, uOff: { value: 0 }, uLine: { value: 0 }, uW: { value: .006 }, uRev: { value: 2 }, uFlash: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uP, uT; uniform float uAsp, uOff, uLine, uW, uRev, uFlash; varying vec2 vUv;
      void main(){ vec2 q = (vUv - uP) * vec2(uAsp, 1.); vec2 n = vec2(-uT.y, uT.x); float d = dot(q, n), al = dot(q, uT), s = d < 0. ? -1. : 1.;
        vec2 sh = uT * uOff * s; sh.x /= uAsp; vec4 c = texture2D(tDiffuse, clamp(vUv - sh, 0., 1.));
        float on = step(al, uRev) * uLine, ad = abs(d), core = 1. - smoothstep(uW * .5, uW * .5 + .0015, ad), rim = exp(-pow((ad - uW * .55) / .0022, 2.)), glow = exp(-ad * 45.) * .4;
        c.rgb = mix(c.rgb, vec3(.02, 0., .05), core * on); c.rgb += (vec3(1., .95, 1.) * rim + vec3(.62, .3, 1.) * glow) * on * (1. + uFlash * 1.5) + vec3(.85, .75, 1.) * uFlash * .22;
        gl_FragColor = vec4(c.rgb, 1.); }` });
  slice.enabled = false; composer.addPass(slice);
  // 次元斬り v90 (from the Yami clip): along the slash path a band of space opens — inside it the world is slid sideways and colour-inverted, its two edges are straight with thin spikes, the area around it goes gray; up to 3 bands; uMono = whole-screen gray flash at the stroke (window.__band / window.__mono)
  glass = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uA: { value: [0, 1, 2].map(() => new THREE.Vector2()) }, uB: { value: [0, 1, 2].map(() => new THREE.Vector2(1, 0)) }, uW: { value: [.05, .05, .05] }, uK: { value: [0, 0, 0] }, uSd: { value: [0, 1, 2] }, uSl: { value: [.03, .03, .03] }, uMono: { value: 0 }, uAsp: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uA[3], uB[3]; uniform float uW[3], uK[3], uSd[3], uSl[3], uMono, uAsp; varying vec2 vUv;
      float h1(float x){ return fract(sin(x * 127.1) * 43758.5453); }
      float spike(float al, float sd, float w){ float k = al * 34. + sd, i = floor(k), f = fract(k), hh = h1(i + sd * 3.); float tall = hh > .72 ? 1.6 : (hh > .45 ? .55 : .18); float pk = .3 + .4 * h1(i * 1.7 + sd); return w * tall * max(0., 1. - abs(f - pk) / .14); }
      void main(){ vec3 c0 = texture2D(tDiffuse, vUv).rgb, c = c0; vec2 q = vUv * vec2(uAsp, 1.); float gray = 0.;
        for (int i = 0; i < 3; i++) { if (uK[i] <= 0.) continue; vec2 d = uB[i] - uA[i]; float L = length(d); if (L < 1e-4) continue; vec2 dn = d / L, nn = vec2(-dn.y, dn.x), r = q - uA[i];
          float al = dot(r, dn), pr = dot(r, nn), t = al / L; if (t < 0. || t > 1.) continue; float w = uW[i] * uK[i];
          float eU = w + spike(al, uSd[i], uW[i] * .9) * uK[i], eD = w + spike(al, uSd[i] + 7.3, uW[i] * .9) * uK[i], e = pr > 0. ? eU : eD;
          if (abs(pr) < e) { vec2 o = (dn * uSl[i] + nn * uSl[i] * .25) * uK[i]; o.x /= uAsp; vec3 cs = texture2D(tDiffuse, fract(vUv - o)).rgb; float li = 1. - dot(cs, vec3(.3, .59, .11)); c = clamp(vec3(.18, .78, .86) * (.35 + li * 1.25) + vec3(.9, 1., 1.) * smoothstep(.75, 1., li) * .35, 0., 1.); /* the clip's cyan: luminance inverted, tinted */ float ln = 1. - smoothstep(0., .0025, e - abs(pr)); c = mix(c, vec3(.04), ln * .8); }
          else gray = max(gray, (1. - smoothstep(e, e + uW[i] * 2.6, abs(pr))) * uK[i]); }
        float Lm = dot(c, vec3(.3, .59, .11)); c = mix(c, vec3(Lm * 1.05), max(gray * .85, uMono)); gl_FragColor = vec4(c, 1.); }` });
  glass.enabled = false; composer.addPass(glass);
  // 🌑 v92 gravitational lens around the black orb: the picture near it is pulled in toward it (window.__lens(worldPos, worldRadius, k); k 0 = off)
  lens = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uC: { value: new THREE.Vector2(.5, .5) }, uR: { value: .05 }, uK: { value: 0 }, uAsp: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uC; uniform float uR, uK, uAsp; varying vec2 vUv;
      void main(){ vec2 q = (vUv - uC) * vec2(uAsp, 1.); float r = length(q); vec2 uv = vUv;
        if (r > 1e-4 && r < uR * 4.) { float b = uK * uR * uR / max(r, uR) * smoothstep(uR * 4., uR * 1.6, r) * smoothstep(uR * 1.02, uR * 1.4, r); /* the orb itself is never bent */ uv = vUv + (q / r) * b * vec2(1. / uAsp, 1.); }
        gl_FragColor = vec4(texture2D(tDiffuse, clamp(uv, 0., 1.)).rgb, 1.); }` });
  lens.enabled = false; composer.addPass(lens);
  // start at the level this device settled on last time (or ?q=0..3 to force)
  let q0 = isMobile ? 2 : 3; try { const v = localStorage.getItem('ctd-q'); if (v !== null) q0 = +v; } catch (e) {}
  if (isMobile) q0 = Math.min(q0, 2); const qm = location.search.match(/[?&]q=(\d)/); if (qm) q0 = +qm[1];
  if (q0 < 3) { quality = q0; applyQuality(); }
  if (/[?&]fps/.test(location.search)) { fpsEl = document.createElement('div'); fpsEl.style.cssText = 'position:fixed;left:50%;top:4px;transform:translateX(-50%);z-index:99;font:700 11px monospace;color:#9f9;background:#000a;padding:2px 8px;border-radius:8px;pointer-events:none'; document.body.appendChild(fpsEl); }
  resize(el);
}
// pixel budget per quality level: big desktop monitors render a little under native, phones stay sharp
const PXB = isMobile ? [0.6e6, 0.9e6, 1.2e6, 1.5e6] : [0.9e6, 1.3e6, 1.9e6, 2.4e6];
function targetPR(w, h) { const dev = Math.min(devicePixelRatio || 1, isMobile ? 1.25 : 2), want = quality >= 2 ? dev : 1; return Math.max(.6, Math.min(want, Math.sqrt(PXB[quality] / (w * h)))); }
function resize(el) {
  if (!renderer) return; const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
  renderer.setPixelRatio(targetPR(w, h)); renderer.setSize(w, h, false); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); const pr = renderer.getPixelRatio(); tilt.uniforms.uRes.value.set(w * pr, h * pr);
  bloom.resolution.set(w * pr / 2, h * pr / 2);
}
// ===== IMPACT KIT: hit stop, impact frame, camera punch, anime speed lines (used by the big spells) =====
let PUNCH = null, LINES = null, LCV = null, LCX = null;
function impactInit(el, cv) {
  LCV = document.createElement('canvas'); LCV.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3;display:none'; el.appendChild(LCV); LCX = LCV.getContext('2d');
  // hit stop: the world freezes for a beat (sim + vfx), then carries on
  window.__hitStop = ms => { window.__hsUntil = Math.max(window.__hsUntil || 0, performance.now() + ms); };
  window.__impact = () => {}; // impact frame (black & white flash) removed at the player's request
  // camera punch: a quick zoom-in kick that eases back out
  window.__punch = (k = .08, ms = 260) => { PUNCH = { k, t0: performance.now(), ms }; };
  // speed lines: white streaks rushing in from the screen edges
  window.__lines = (ms = 600, o = {}) => { LINES = { t0: performance.now(), ms, n: o.n || 46, col: o.col || '255,255,255', a: o.a ?? .85 }; LCV.style.display = 'block'; };
}
let PULL = null; // cinematic camera pull-back for ultimates: ease out, hold, ease back
window.__slice = (A, B, o = {}) => { // A, B: world points on the cut; o: off (slide, screen height units), w (line width), rev/open/hold/close (s), flip
  if (!slice || !camera) return; const a = A.clone().project(camera), b = B.clone().project(camera), asp = (renderer.domElement.width || 1) / (renderer.domElement.height || 1);
  const pa = new THREE.Vector2(a.x * .5 + .5, a.y * .5 + .5), pb = new THREE.Vector2(b.x * .5 + .5, b.y * .5 + .5), t = new THREE.Vector2((pb.x - pa.x) * asp, pb.y - pa.y); if (t.lengthSq() < 1e-8) t.set(0, 1); t.normalize();
  SL = { t0: performance.now(), rev: o.rev ?? .12, open: o.open ?? .15, hold: o.hold ?? .5, close: o.close ?? .08, off: (o.off ?? .03) * (o.flip ? -1 : 1), w: o.w ?? .006 };
  slice.uniforms.uP.value.copy(pa.clone().lerp(pb, .5)); slice.uniforms.uT.value.copy(t); slice.uniforms.uAsp.value = asp; slice.uniforms.uW.value = SL.w; slice.enabled = true; };
window.__lens = (P, r, k) => { if (!lens) return; LZ = k > 0 ? { P: P.clone(), r, k } : null; lens.enabled = !!LZ; };
window.__band = (A, B, o = {}) => { // A, B: world points at the ends of the slash path (lift them to body height); o: w (screen-height half-width), delay, open, hold, close (s), slide
  if (!glass) return; if (GW.length >= 3) GW.shift(); GW.push({ A: A.clone(), B: B.clone(), w: o.w ?? .05, d: o.delay ?? 0, op: o.open ?? .1, hold: o.hold ?? .4, cl: o.close ?? .08, sl: o.slide ?? .03, sd: Math.random() * 40, t0: performance.now() }); glass.enabled = true; };
window.__bandClose = () => { const now = performance.now(); for (const w of GW) { const t = (now - w.t0) / 1000; if (t < w.d + w.op + w.hold) w.hold = Math.max(0, t - w.d - w.op); } };
window.__mono = (ms = 180) => { GC = { t0: performance.now(), ms }; if (glass) glass.enabled = true; };
window.__pull = (k = .3, a = 300, h = 1000, o = 500) => { PULL = { k, a, h, o, t0: performance.now() }; };
function pullK() { if (!PULL) return 1; const t = performance.now() - PULL.t0, { k, a, h, o } = PULL; if (t >= a + h + o) { PULL = null; return 1; } const s = x => x * x * (3 - 2 * x), e = t < a ? s(t / a) : t < a + h ? 1 : s(1 - (t - a - h) / o); return 1 / (1 + k * e); }
function punchK() { return punchK0() * pullK(); }
function punchK0() { if (!PUNCH) return 1; const u = (performance.now() - PUNCH.t0) / PUNCH.ms; if (u >= 1) { PUNCH = null; return 1; } const e = u < .18 ? u / .18 : 1 - (u - .18) / .82; return 1 + PUNCH.k * e * e; }
function drawLines() {
  if (!LINES) return; const u = (performance.now() - LINES.t0) / LINES.ms; const W = LCV.clientWidth, H = LCV.clientHeight;
  if (u >= 1) { LINES = null; LCX.clearRect(0, 0, LCV.width, LCV.height); LCV.style.display = 'none'; return; }
  if (LCV.width !== W || LCV.height !== H) { LCV.width = W; LCV.height = H; }
  LCX.clearRect(0, 0, W, H); const cx = W / 2, cy = H / 2, R = Math.hypot(cx, cy), env = u < .15 ? u / .15 : 1 - (u - .15) / .85;
  for (let i = 0; i < LINES.n; i++) { const a = Math.random() * Math.PI * 2, r0 = R * (.5 + Math.random() * .25), w = 1 + Math.random() * 4;
    const ca = Math.cos(a), sa = Math.sin(a); LCX.fillStyle = `rgba(${LINES.col},${LINES.a * env * (.4 + Math.random() * .6)})`;
    LCX.beginPath(); LCX.moveTo(cx + ca * R * 1.1 - sa * w * 3, cy + sa * R * 1.1 + ca * w * 3); LCX.lineTo(cx + ca * R * 1.1 + sa * w * 3, cy + sa * R * 1.1 - ca * w * 3); LCX.lineTo(cx + ca * r0, cy + sa * r0); LCX.fill(); }
}
// view = { cx, cy, w, h } in Phaser logical pixels
function render(view, dt) {
  if (!renderer || !MAP) return;
  uTime.value = (uTime.value + dt) % 600; if (lost) return;
  const PPU = MAP.ppu, tx = (view.cx - MAP.w / 2) / PPU + MAP.cx, tz = MAP.cz + (view.cy - MAP.h / 2) / PPU / SN;
  const pk = punchK(), hw = view.w / PPU / 2 / pk, hh = view.h / PPU / 2 / pk; drawLines();
  camera.left = -hw; camera.right = hw; camera.top = hh; camera.bottom = -hh; camera.updateProjectionMatrix();
  camera.position.set(tx, Math.sin(EL) * 60, tz + Math.cos(EL) * 60); camera.lookAt(tx, 0, tz);
  // shadow camera follows the view
  const r = Math.max(hw, hh) * 1.25 + 4;
  sun.position.set(tx - 14, 26, tz + 12); sun.target.position.set(tx, 0, tz);
  const sc = sun.shadow.camera; sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.near = 1; sc.far = 90; sc.updateProjectionMatrix();
  const now = performance.now();
  for (const l of lights) { if (l.intensity > 0) { const k = Math.max(0, (l.userData.until - now) / l.userData.dur); l.intensity = l.userData.max * k * k; if (k <= 0) l.intensity = 0; } }
  tilt.uniforms.uAmt.value = Math.min(1, Math.max(0, (hw - 3) / 5));
  vfxUpdate(Math.min(dt, .05), view); updateBirds(uTime.value);
  if (SL) { const t = (performance.now() - SL.t0) / 1000, U = slice.uniforms, e = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3), T1 = SL.rev, T2 = T1 + SL.open, T3 = T2 + SL.hold, T4 = T3 + SL.close;
    U.uRev.value = -1.5 + 3.5 * e(t / T1); U.uLine.value = t < T4 ? 1 : Math.max(0, 1 - (t - T4) / .25); U.uOff.value = t < T1 ? 0 : t < T2 ? SL.off * e((t - T1) / SL.open) : t < T3 ? SL.off : t < T4 ? SL.off * (1 - e((t - T3) / SL.close)) : 0;
    U.uFlash.value = t < T1 + .06 ? .6 : t > T3 && t < T4 + .15 ? 1 - Math.abs(t - T4) / .15 : 0; if (t > T4 + .3) { SL = null; slice.enabled = false; } }
  if (LZ && lens) { const asp = (renderer.domElement.width || 1) / (renderer.domElement.height || 1), p = LZ.P.clone().project(camera), q = LZ.P.clone().add(new THREE.Vector3(0, LZ.r, 0)).project(camera); lens.uniforms.uAsp.value = asp; lens.uniforms.uC.value.set(p.x * .5 + .5, p.y * .5 + .5); lens.uniforms.uR.value = Math.max(.005, Math.hypot((q.x - p.x) * .5 * asp, (q.y - p.y) * .5)); lens.uniforms.uK.value = LZ.k; }
  if (glass && glass.enabled) { const U = glass.uniforms, asp = (renderer.domElement.width || 1) / (renderer.domElement.height || 1), now = performance.now(), sc = v => { const p = v.clone().project(camera); return new THREE.Vector2((p.x * .5 + .5) * asp, p.y * .5 + .5); };
    U.uAsp.value = asp; U.uMono.value = GC ? Math.max(0, 1 - (now - GC.t0) / GC.ms) : 0; if (GC && now - GC.t0 > GC.ms) GC = null;
    GW = GW.filter(w => (now - w.t0) / 1000 < w.d + w.op + w.hold + w.cl);
    for (let i = 0; i < 3; i++) { const w = GW[i]; if (!w) { U.uK.value[i] = 0; continue; } const t = (now - w.t0) / 1000 - w.d, e1 = w.op + w.hold;
      U.uK.value[i] = t < 0 ? 0 : t < w.op ? 1 - Math.pow(1 - t / w.op, 3) : t < e1 ? 1 : Math.max(0, 1 - (t - e1) / w.cl);
      U.uA.value[i].copy(sc(w.A)); U.uB.value[i].copy(sc(w.B)); U.uW.value[i] = w.w; U.uSd.value[i] = w.sd; U.uSl.value[i] = w.sl; }
    if (!GW.length && !GC) glass.enabled = false; }
  composer.render();
  // adaptive quality
  if (lastT) {
    const f = now - lastT;
    if (f < 250 && now > qHold) { // ignore tab switches / loading hitches
      qWin.push(f); if (qWin.length >= 120) { // ~2s window
        const avg = qWin.reduce((x, y) => x + y) / qWin.length; qWin.length = 0;
        qSlow = avg > 30 ? qSlow + 1 : 0; qFast = avg < 19 ? qFast + 1 : 0;
        if (qLock) qSlow = qFast = 0;
        if (qSlow >= 2 && quality > 0) { quality--; applyQuality(); qSlow = 0; qHold = now + 3000; saveQ(); }
        else if (qFast >= 4 && quality < (isMobile ? 2 : 3)) { quality++; applyQuality(); qFast = 0; qHold = now + 3000; saveQ(); } // recovers if a drop was just a hitch
        if (fpsEl) fpsEl.textContent = `${Math.round(1000 / avg)} fps · Q${quality}`;
      }
    }
  }
  lastT = now;
}
function saveQ() { try { localStorage.setItem('ctd-q', quality); } catch (e) {} }
function applyQuality() {
  // q3 everything · q2 no AO · q1 no bloom/tilt, 1x pixels · q0 no shadows
  if (gtao) gtao.enabled = quality >= 3 && !/[?&]noao/.test(location.search); bloom.enabled = tilt.enabled = quality >= 2;
  { const el = renderer.domElement.parentElement; if (el) resize(el); }
  if (renderer.shadowMap.enabled !== quality >= 1) { renderer.shadowMap.enabled = quality >= 1; scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => m.needsUpdate = true); }); }
}
// coloured light flash at logic coords
function flash(x, y, col, power = 6, dur = 600, h = 1.6) {
  if (!renderer) return; const now = performance.now();
  const l = lights.reduce((a, b) => (a.userData.until < b.userData.until ? a : b));
  l.color.set(col); l.position.set(2 * x, h + 1.2, 2 * y); power = Math.min(power, 9); l.userData.max = power; l.userData.dur = dur; l.userData.until = now + dur; l.intensity = power; l.distance = 7 + power;
}
const W3D = { _sc: () => scene, stats: () => ({ children: scene.children.length, geo: renderer.info.memory.geometries, tex: renderer.info.memory.textures, calls: renderer.info.render.calls }), init, build, render, resize, flash, vfx, setRoutes, setGround: f => { vfxGround(f); U.unitsGround(f); }, U: { ...U, MON_H: U.MON_H }, get lost() { return lost; }, get quality() { return quality; } };
window.W3D = W3D;
window.dispatchEvent(new Event('w3d-ready'));
