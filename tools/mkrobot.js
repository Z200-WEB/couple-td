// Builds mon_robot.glb from src/mech_src.glb ("low poly mech" by KI NG / @dadybandit, Sketchfab, CC BY 4.0).
// Run in the browser on the game page (it needs the page's import map): const b = await (await import('./tools/mkrobot.js?x')).build();
// Steps: drop the laser-sight line, split the two legs off by height/side, recolour (teal body, orange pods, steel legs, dark feet),
// simplify each part with meshoptimizer, put each leg under a hip pivot, and export a GLB (no normals → flat shading).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { MeshoptSimplifier } from 'https://cdn.jsdelivr.net/npm/meshoptimizer@1.3.0/meshopt_simplifier.js';

const HIP = -24, COL = { teal: [0.18, 0.62, 0.58], orange: [0.95, 0.52, 0.15], steel: [0.55, 0.58, 0.62], dark: [0.18, 0.19, 0.22] };

export async function build(src = 'src/mech_src.glb', ratio = 0.42) {
  await MeshoptSimplifier.ready;
  const g = await new GLTFLoader().loadAsync(src);
  g.scene.updateMatrixWorld(true);
  let mesh = null; g.scene.traverse(o => { if (o.isMesh && !mesh) mesh = o; });
  const geo = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld), P = geo.attributes.position, idx = geo.index ? geo.index.array : [...Array(P.count).keys()];
  // weld by position
  const key = new Map(), wid = new Int32Array(P.count), wp = [];
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = Math.round(x * 100) + ',' + Math.round(y * 100) + ',' + Math.round(z * 100); let w = key.get(k); if (w === undefined) { w = wp.length / 3; key.set(k, w); wp.push(x, y, z); } wid[i] = w; }
  const nv = wp.length / 3, par = new Int32Array(nv).map((_, i) => i), find = a => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; };
  const T = []; for (let t = 0; t < idx.length; t += 3) { const a = wid[idx[t]], b = wid[idx[t + 1]], c = wid[idx[t + 2]]; if (a === b || b === c || a === c) continue; T.push(a, b, c); par[find(a)] = find(b); par[find(b)] = find(c); }
  // component bounds
  const cb = new Map(); for (let v = 0; v < nv; v++) { const r = find(v); let B = cb.get(r); if (!B) cb.set(r, B = { n: 0, mn: [1e9, 1e9, 1e9], mx: [-1e9, -1e9, -1e9] }); B.n++; for (let k = 0; k < 3; k++) { B.mn[k] = Math.min(B.mn[k], wp[v * 3 + k]); B.mx[k] = Math.max(B.mx[k], wp[v * 3 + k]); } }
  const legX = []; for (const B of cb.values()) if (B.mx[1] < HIP && !(B.mx[2] - B.mn[2] > 100 && B.n <= 12)) legX.push((B.mn[0] + B.mx[0]) / 2);
  const mid = (Math.min(...legX) + Math.max(...legX)) / 2;
  const part = r => { const B = cb.get(r); if (B.mx[2] - B.mn[2] > 100 && B.n <= 12) return null; if (B.mx[1] < HIP) return (B.mn[0] + B.mx[0]) / 2 > mid ? 'L' : 'R'; return 'B'; };
  // per part: triangles with a colour each → indexed geometry (vertices split by colour)
  const parts = { B: [], L: [], R: [] };
  for (let t = 0; t < T.length; t += 3) { const p = part(find(T[t])); if (!p) continue; const cy = (wp[T[t] * 3 + 1] + wp[T[t + 1] * 3 + 1] + wp[T[t + 2] * 3 + 1]) / 3; const c = p === 'B' ? (cy > 30 ? 'orange' : 'teal') : (cy < -140 ? 'dark' : 'steel'); parts[p].push([T[t], T[t + 1], T[t + 2], c]); }
  const all = [...parts.L, ...parts.R].flatMap(t => t.slice(0, 3)), body = parts.B.flatMap(t => t.slice(0, 3));
  let lx0 = 1e9, lx1 = -1e9, lz0 = 1e9, lz1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const v of all) { lx0 = Math.min(lx0, wp[v * 3]); lx1 = Math.max(lx1, wp[v * 3]); lz0 = Math.min(lz0, wp[v * 3 + 2]); lz1 = Math.max(lz1, wp[v * 3 + 2]); }
  for (const v of [...all, ...body]) { y0 = Math.min(y0, wp[v * 3 + 1]); y1 = Math.max(y1, wp[v * 3 + 1]); }
  const cx = (lx0 + lx1) / 2, cz = (lz0 + lz1) / 2, S = 1 / (y1 - y0);
  const mkGeo = (tris, ox, oy, oz) => {
    const vk = new Map(), pos = [], col = [], ind = [];
    for (const [a, b, c, cn] of tris) for (const v of [a, b, c]) { const k = v + cn; let i = vk.get(k); if (i === undefined) { i = pos.length / 3; vk.set(k, i); pos.push((wp[v * 3] - ox) * S, (wp[v * 3 + 1] - oy) * S, (wp[v * 3 + 2] - oz) * S); col.push(...COL[cn]); } ind.push(i); }
    const pa = new Float32Array(pos), ia = new Uint32Array(ind);
    const [si] = MeshoptSimplifier.simplify(ia, pa, 3, Math.floor(ia.length * ratio / 3) * 3, 0.004, ['LockBorder']);
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(pa, 3)); ge.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3)); ge.setIndex(new THREE.BufferAttribute(si, 1));
    return ge;
  };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .25, flatShading: true });
  const root = new THREE.Group(); root.name = 'mech';
  const bm = new THREE.Mesh(mkGeo(parts.B, cx, y0, cz), mat); bm.name = 'body'; root.add(bm);
  for (const s of ['L', 'R']) {
    let sx = 0, sz = 0, n = 0; for (const t of parts[s]) for (let k = 0; k < 3; k++) { sx += wp[t[k] * 3]; sz += wp[t[k] * 3 + 2]; n++; }
    const hx = sx / n, hz = sz / n, hip = new THREE.Group(); hip.name = 'hip' + s; hip.position.set((hx - cx) * S, (HIP - y0) * S, (hz - cz) * S);
    const m = new THREE.Mesh(mkGeo(parts[s], hx, HIP, hz), mat); m.name = 'leg' + s; hip.add(m); root.add(hip);
  }
  const tris = [bm, root.getObjectByName('legL'), root.getObjectByName('legR')].reduce((a, m) => a + m.geometry.index.count / 3, 0);
  const out = await new GLTFExporter().parseAsync(root, { binary: true });
  return { glb: new Uint8Array(out), tris, mid, removed: [...cb.values()].filter(B => B.mx[2] - B.mn[2] > 100 && B.n <= 12).length };
}
