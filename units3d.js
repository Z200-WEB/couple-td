// ===== live 3D monsters (Quaternius, animated) and towers (KayKit) =====
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Crowd } from './crowd.js?v=6';
const V = '?v=32';
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
let scene, ground = () => 0, atlasMat = null;
// target world height per monster (≈ old sprite px / 38)
export const MON_H = { zq_basic: 1.1, zq_arm: 1.08, zq_chubby: 1.3, zq_rib: .8, sk_minion: 1.05, sk_rogue: 1.02, sk_warrior: 1.12, sk_mage: 1.1, blob: 0.54, pblob: 0.54, spiky: 0.57, mush: 0.57, mush2: 0.85, cact: 1.0, orc: 1.1, orc2: 1.55, tribal: 0.95, alien: 0.9, ninja: 0.95, fish: 1.0, ghost: 0.66, bee: 0.63, hywirl: 0.66, squid: 0.85, ghost2: 0.9, bee2: 0.95, frog: 3.0, monk: 3.1, demon: 3.3, birb: 3.0, gole: 3.4, king: 5.2, yeti: 5.6, glub: 5.0, bdemon: 6.0, dragon: 7.0, trex: 9, idrag: 10, trice: 8.5, fdrag: 12, robot: 1.45 }; // v101 bosses ≈ castle size
const MON_FILE = { fdrag: 'idrag', robot: 'robot' }, clipKey = n => /(_Walk|^Flying_Idle|^Walking)$/.test(n) ? 'move' : /(_Attack|^Punch)$/.test(n) ? 'atk' : /(_Death|^Death)$/.test(n) ? 'death' : n; // v101 boss glbs are the CC0 originals (clip names mapped here)
const MON_TINT = { idrag: 0xa8e4ff, fdrag: 0xff9a8a }, MON_MATC = { trex: { LightYellow: 0xf2d98a, LightGreen: 0x9ad66f, Green: 0x3f9b4a, Black: 0x161616, Red: 0xd94a4a }, trice: { LightBrown: 0xf0cf8a, Purple: 0x8a6ad0, Brown: 0xc07f3a } }; // the dino pack's colours came out too dark — repaint by material name
export const TOWER3D = [
  { m: 'building_tower_A_green', b: 'building_tower_base_green', gem: 0x9be15d, k: { bt: 'tower-round-bottom-a', md: 'tower-round-middle-a', tp: 'tower-round-top-a', w: 'weapon-ballista', c: 'g' } },
  { m: 'building_tower_B_red', b: 'building_tower_base_red', gem: 0x8a8f98, k: { bt: 'tower-round-bottom-c', md: 'tower-round-middle-c', tp: 'tower-round-top-c', w: 'weapon-cannon', c: 'o' } },
  { m: 'building_tower_catapult_yellow', b: 'building_tower_base_yellow', gem: 0xc08a5a, k: { bt: 'tower-square-bottom-a', md: 'tower-square-middle-a', tp: 'tower-square-top-a', w: 'weapon-catapult', c: 'y' } },
  { m: 'building_tower_B_green', b: 'building_tower_base_green', gem: 0xe9ecef, k: { bt: 'tower-round-bottom-b', md: 'tower-round-middle-b', tp: 'tower-round-top-b', w: 'weapon-turret', c: 't' } },
  { m: 'building_tower_A_blue', b: 'building_tower_base_blue', gem: 0x74c0fc, k: { bt: 'tower-round-bottom-a', md: 'tower-round-middle-a', tp: 'tower-round-roof-b', w: 'tower-round-crystals', c: 'b', cr: 1 } },
  { m: 'building_tower_B_yellow', b: 'building_tower_base_yellow', gem: 0xffe066, k: { bt: 'tower-round-bottom-b', md: 'tower-round-middle-b', tp: 'tower-round-roof-a', w: 'tower-round-crystals', c: 'l', cr: 1 } },
  { m: 'building_tower_A_red', b: 'building_tower_base_red', gem: 0xff6b3d, k: { bt: 'tower-round-bottom-c', md: 'tower-round-middle-c', tp: 'tower-round-top-b', w: 'weapon-cannon', c: 'r' } },
  { m: 'building_market_yellow', b: 'building_market_yellow', gem: 0xffd43b, s: 1.15 },
  { m: 'building_church_blue', b: 'building_church_blue', gem: 0xd0bfff, s: 1.0 },
  { m: 'building_tower_B_blue', b: 'building_tower_base_blue', gem: 0xb197fc, k: { bt: 'tower-square-bottom-b', md: 'tower-square-middle-a', tp: 'tower-round-roof-c', w: 'tower-round-crystals', c: 'p', cr: 1 } },
  { m: 'building_barracks_blue', b: 'building_barracks_blue', gem: 0xff922b, s: .6, c: { s: 1.3, w: 'flag-wide', ws: 1.1, L: [['tower-square-base-color', 'tower-square-top'], ['tower-square-mid-door', 'tower-square-top-color'], ['tower-square-base-color', 'tower-square-mid-door', 'tower-square-top-color'], ['tower-square-base-color', 'tower-square-mid-door', 'tower-square-top-roof-high-windows']] } }, // v103 knight keep (Kenney Castle Kit)
  { m: 'building_tower_A_green', b: 'building_tower_base_green', gem: 0x8ce99a, c: { s: 1.35, aim: 'siege-ballista', as: .6, L: [['tower-hexagon-base', 'tower-hexagon-top-wood'], ['tower-hexagon-base', 'tower-hexagon-mid', 'tower-hexagon-top-wood'], ['tower-hexagon-base', 'tower-hexagon-mid', 'tower-hexagon-mid', 'tower-hexagon-top-wood'], ['tower-hexagon-base', 'tower-hexagon-mid', 'tower-hexagon-mid', 'tower-hexagon-mid', 'tower-hexagon-top-wood']] } }, // v103 archer (Castle Kit hex tower + ballista)
  { m: 'building_barracks_blue', b: 'building_barracks_blue', gem: 0xadb5bd, s: .66, c: { s: 1.6, w: 'flag', ws: .9, L: [['tower-square-arch', 'tower-square-top'], ['tower-square-arch', 'tower-square-top-color'], ['tower-square-arch', 'tower-square-top-color'], ['tower-square-arch', 'tower-square-top-roof-high']] } }, // v103 tank gatehouse
  { m: 'building_tower_B_green', b: 'building_tower_base_green', gem: 0x4dd4ac, c: { s: .78, L: [['basemodule_garage'], ['basemodule_garage', 'roofmodule_solarpanels'], ['basemodule_garage', 'roofmodule_solarpanels'], ['basemodule_E']], side: { 3: 'windturbine_tall', 4: 'windturbine_tall' } } }, // v103 robot factory (KayKit Space Base Bits)
  { m: 'building_tower_B_blue', b: 'building_tower_base_blue', gem: 0xb197fc, k: { bt: 'tower-round-bottom-b', md: 'tower-round-middle-b', tp: 'tower-round-roof-c', w: 'tower-round-crystals', c: 'p', cr: 1 } }, // mage
  { m: 'building_tower_A_blue', b: 'building_tower_base_blue', gem: 0x66d9e8, c: { s: .66, L: [['landingpad_large', 'lander_B'], ['landingpad_large', 'lander_B'], ['landingpad_large', 'lander_A'], ['landingpad_large', 'structure_tall', 'lander_A']] } }, // v103 spaceship base (KayKit)
  { m: 'building_tower_B_blue', b: 'building_tower_base_blue', gem: 0xf783ac, c: { s: 1.3, w: 'flag-pennant', ws: 1, L: [['tower-hexagon-base', 'tower-hexagon-roof'], ['tower-hexagon-base', 'tower-hexagon-mid', 'tower-hexagon-roof'], ['tower-hexagon-base', 'tower-hexagon-mid', 'tower-hexagon-roof'], ['tower-hexagon-base', 'tower-hexagon-mid', 'tower-hexagon-mid', 'tower-hexagon-roof']] } }, // v106 🪄 magic shop
];
const BR = [0xffd36b, 0xff7ab8];
const cache = new Map();
function drop(grp) { scene.remove(grp); const sk = new Set(); grp.traverse(o => { if (o.isSkinnedMesh && o.skeleton) sk.add(o.skeleton); }); sk.forEach(k => k.dispose()); }
function load(url) { if (!cache.has(url)) cache.set(url, new Promise((res, rej) => loader.load(url, g => res(g), undefined, rej))); return cache.get(url); }
// ---------- monsters ----------
const MON = new Map(); // ty -> { scene, clips, scale, yoff }
const live = new Map(); // id -> inst
const dying = [];
// ---- GPU crowd (skeleton hordes) ----
const TROOPS = ['knight', 'barbarian', 'rogue', 'mage'];
const CROWD_T = { sk_minion: 1, sk_rogue: 1, sk_warrior: 1, sk_mage: 1, zq_basic: 1, zq_arm: 1, zq_chubby: 1, zq_rib: 1 };
let crowd = null, crowdP = null; const clive = new Map(), cdying = [];
let crowdFailT = 0;
function crowdLoad() { if (!crowdP && scene && performance.now() - crowdFailT > 6000) crowdP = new Crowd(scene).load('units/', [...Object.keys(CROWD_T), ...TROOPS], n => TROOPS.includes(n) ? 130 : 900).then(c => { crowd = c; }).catch(e => { console.warn('crowd', e); window.__err && window.__err('crowd: ' + (e && e.message || e)); crowdFailT = performance.now(); crowdP = null; }); return crowdP; }
export function monReady(ty) { return CROWD_T[ty] ? !!(crowd && crowd.types[ty]) : MON.has(ty); }
export function preloadMonsters(types) {
  if (types.some(t => CROWD_T[t])) crowdLoad();
  for (const ty of types) if (!CROWD_T[ty] && !MON.has(ty) && !cache.has('mon_' + ty)) {
    cache.set('mon_' + ty, load('mon_' + (MON_FILE[ty] || ty) + '.glb' + V).then(g => {
      const root = g.scene; root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(root), h = Math.max(.01, box.max.y - Math.max(0, box.min.y));
      root.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false; if (o.material) { o.material.roughness = .7; o.material.metalness = 0; } } });
      MON.set(ty, { scene: root, clips: Object.fromEntries(g.animations.map(a => [clipKey(a.name), a])), scale: (MON_H[ty] || 1.2) / h, yoff: -box.min.y });
    }).catch(e => console.warn('mon', ty, e)));
  }
}
function makeInst(ty) {
  const M = MON.get(ty), obj = SkeletonUtils.clone(M.scene), mats = [];
  obj.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); if (MON_TINT[ty]) o.material.color.multiply(new THREE.Color(MON_TINT[ty])); const mc = MON_MATC[ty] && MON_MATC[ty][o.material.name]; if (mc !== undefined) o.material.color.set(mc); o.material.emissive = new THREE.Color(0x1c1c1c); if (o.material.map) o.material.emissiveMap = o.material.map; mats.push(o.material); } });
  const grp = new THREE.Group(); grp.add(obj); obj.position.y = M.yoff * M.scale; obj.scale.setScalar(M.scale);
  const mixer = new THREE.AnimationMixer(obj), act = {};
  for (const [k, c] of Object.entries(M.clips)) act[k] = mixer.clipAction(c);
  if (act.move) act.move.play();
  if (act.death) { act.death.setLoop(THREE.LoopOnce); act.death.clampWhenFinished = true; }
  scene.add(grp);
  return { grp, obj, mixer, act, mats, ty, cur: 'move', yaw: 0, flash: 0 };
}
function setAnim(I, k) { if (I.cur === k || !I.act[k]) return; const a = I.act[I.cur], b = I.act[k]; b.reset().play(); if (a) b.crossFadeFrom(a, .15, false); I.cur = k; }
// list: [{id, ty, x, y, vx, vy, at, fly, elite, stun, slow, burn, hit}]
export function syncMonsters(list, dt) {
  const seen = new Set();
  for (const e of list) {
    if (CROWD_T[e.ty]) {
      if (!crowd) continue; seen.add(e.id); let C = clive.get(e.id);
      if (!C) { const hd = crowd.add(e.ty); if (!hd) continue; C = { hd, yaw: Math.atan2(-e.x, -e.y), anim: '', born: 0 }; clive.set(e.id, C); }
      const sp = Math.hypot(e.vx, e.vy); if (sp > .02) { const yaw = Math.atan2(e.vx, e.vy); let d = yaw - C.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); C.yaw += d * Math.min(1, dt * 10); }
      C.born = Math.min(1, C.born + dt * 3); C.lh = (C.lh || 0) + ((e.lift ? 2.2 + Math.sin(performance.now() / 260 + e.id) * .5 : 0) - (C.lh || 0)) * Math.min(1, dt * (e.lift ? 3 : 7)); if (e.lift) C.yaw += dt * 9;
      C.x = 2 * e.x; C.z = 2 * e.y; C.y = ground(e.x, e.y) - (1 - C.born) * 1.2 + C.lh;
      C.s = MON_H[e.ty] / crowd.types[e.ty].h * (e.elite ? 1.8 : 1); crowd.place(C.hd, C.x, C.y, C.z, C.yaw, C.s);
      const zm = e.ty[0] === 'z', an = e.at ? (e.ty === 'sk_mage' ? 'Spellcast_Shoot' : zm ? 'Punch' : '1H_Melee_Attack_Chop') : sp > .02 ? (e.ty === 'zq_rib' ? 'Crawl' : e.ty === 'sk_rogue' || e.ty === 'zq_arm' ? 'Running_A' : 'Walking_A') : 'Idle';
      if (C.anim !== an) { crowd.play(C.hd, an, true, e.stun ? .001 : (e.slow ? .5 : 1) * (zm && an === 'Walking_A' ? .8 : 1)); C.anim = an; }
      const tk = e.hit ? 'h' : e.pet ? 'p' : e.stun ? 's' : e.burn ? 'b' : e.slow ? 'w' : e.elite ? 'e' : '';
      if (C.tk !== tk) { C.tk = tk; const T = { h: [1, 1, 1, .85], p: [.62, .6, .55, .9], s: [.5, .7, 1, .45], b: [1, .45, .15, .35], w: [.55, .8, 1, .35], e: [1, .85, .3, .25], '': [0, 0, 0, 0] }[tk]; crowd.tint(C.hd, ...T); }
      continue;
    }
    if (!MON.has(e.ty)) continue; seen.add(e.id);
    let I = live.get(e.id); if (!I) { I = makeInst(e.ty); live.set(e.id, I); I.grp.scale.setScalar(.01); I.born = 0; }
    I.born = Math.min(1, I.born + dt * 4); const sc = (e.elite ? 1.8 : 1) * I.born; I.grp.scale.setScalar(sc);
    I.lh = (I.lh || 0) + ((e.lift ? 2.2 + Math.sin(performance.now() / 260 + e.id) * .5 : 0) - (I.lh || 0)) * Math.min(1, dt * (e.lift ? 3 : 7)); if (e.lift) I.yaw += dt * 9;
    const g = ground(e.x, e.y), wy = (e.fly ? Math.max(0, g) + .8 + Math.sin(performance.now() / 300 + e.id) * .12 : g) + I.lh;
    I.grp.position.set(2 * e.x, wy, 2 * e.y);
    const sp = Math.hypot(e.vx, e.vy);
    if (sp > .02) { const yaw = Math.atan2(e.vx, e.vy); let d = yaw - I.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); I.yaw += d * Math.min(1, dt * 10); }
    I.grp.rotation.y = I.yaw;
    setAnim(I, e.at ? 'atk' : 'move');
    I.mixer.timeScale = e.stun ? 0 : e.slow ? .5 : 1;
    if (e.hit) I.flash = .1; I.flash = Math.max(0, I.flash - dt);
    const em = I.flash > 0 ? 0xaaaaaa : e.rage ? 0x8a1c1c : e.pet ? 0x6a665c : e.stun ? 0x6080c0 : e.burn ? 0xb05020 : e.slow ? 0x5090c0 : e.elite ? 0x907020 : 0x404040;
    if (I.em !== em) { I.em = em; for (const m of I.mats) m.emissive.setHex(em); }
    I.mixer.update(dt);
  }
  for (const [id, C] of clive) if (!seen.has(id)) { clive.delete(id); if (C.dieReq) { crowd.play(C.hd, 'Death_A', false); crowd.tint(C.hd, 0, 0, 0, 0); C.t = 0; cdying.push(C); } else crowd.remove(C.hd); }
  for (let i = cdying.length - 1; i >= 0; i--) { const C = cdying[i]; C.t += dt; if (C.t > .7) crowd.place(C.hd, C.x, C.y - (C.t - .7) * 1.5, C.z, C.yaw, C.s || .4); if (C.t > 1.3) { crowd.remove(C.hd); cdying.splice(i, 1); } }
  if (crowd) crowd.update(dt);
  for (const [id, I] of live) if (!seen.has(id)) { live.delete(id); if (I.dieReq && I.act.death) { setAnim(I, 'death'); I.t = 0; dying.push(I); } else { drop(I.grp); } }
  for (let i = dying.length - 1; i >= 0; i--) { const I = dying[i]; I.t += dt; I.mixer.update(dt); if (I.t > .8) { const k = Math.max(0, 1 - (I.t - .8) / .4); I.grp.scale.setScalar(k * I.grp.scale.x / Math.max(.01, I.lastK || 1)); I.lastK = k; } if (I.t > 1.2) { drop(I.grp); dying.splice(i, 1); } }
}
// ---- friendly troops (same GPU crowd) + rally flags ----
const TROOP_CT = { knight: 'knight', archer: 'rogue', tank: 'barbarian', mage: 'mage' }; // v102 soldier type → baked crowd model
const rlive = new Map(), rdy = [];
let RB = null, RBP = null; // v105 🤖 "low poly mech" by KI NG (Sketchfab, CC BY 4.0) — split into body + two legs on hip pivots, animated in code
function robotModel() { if (!RBP) RBP = load('mon_robot.glb' + V).then(g => { const mat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .25, roughness: .55 }); g.scene.traverse(o => { if (o.isMesh) { if (!o.geometry.attributes.normal) { o.geometry = o.geometry.toNonIndexed(); o.geometry.computeVertexNormals(); } o.material = mat; o.castShadow = true; o.receiveShadow = true; } }); RB = g.scene; }).catch(e => console.warn('robot', e)); return RBP; }
function syncRobots(list, dt) {
  if (list.length && !RB) { robotModel(); return; }
  const seen = new Set(), now = performance.now() / 1000;
  for (const t of list) { seen.add(t.id); let I = rlive.get(t.id);
    if (!I) { const grp = new THREE.Group(), m = RB.clone(true); m.scale.setScalar(1.35); grp.add(m); scene.add(grp); const body = m.getObjectByName('body'); I = { grp, m, body, by: body ? body.position.y : 0, bz: body ? body.position.z : 0, hl: m.getObjectByName('hipL'), hr: m.getObjectByName('hipR'), born: 0, yaw: 0, ph: Math.random() * 6, rec: 0, walk: 0 }; rlive.set(t.id, I); }
    I.born = Math.min(1, I.born + dt * 3); I.grp.scale.setScalar(Math.max(.01, I.born));
    const sp = Math.hypot(t.vx, t.vy); if (sp > .05) { const yaw = Math.atan2(t.vx, t.vy); let d = yaw - I.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); I.yaw += d * Math.min(1, dt * 8); }
    I.walk += ((sp > .15 && !t.at ? 1 : 0) - I.walk) * Math.min(1, dt * 6); I.ph += dt * 7 * I.walk;
    if (t.at && I.rec <= 0) I.rec = 1; I.rec = Math.max(0, I.rec - dt * 5);
    const sw = Math.sin(I.ph) * .5 * I.walk; if (I.hl) I.hl.rotation.x = sw; if (I.hr) I.hr.rotation.x = -sw;
    if (I.body) { I.body.position.y = I.by + Math.abs(Math.cos(I.ph)) * .014 * I.walk + Math.sin(now * 2 + t.id) * .004; I.body.position.z = I.bz - I.rec * .03; I.body.rotation.y = Math.sin(now * .9 + t.id) * .08 * (1 - I.walk); }
    I.grp.position.set(2 * t.x, ground(t.x, t.y), 2 * t.y); I.grp.rotation.y = I.yaw; I.grp.rotation.z = Math.sin(I.ph) * .03 * I.walk; }
  for (const [id, I] of rlive) if (!seen.has(id)) { rlive.delete(id); I.t = 0; rdy.push(I); }
  for (let i = rdy.length - 1; i >= 0; i--) { const I = rdy[i]; I.t += dt; I.grp.rotation.x = Math.min(1.3, I.t * 2.5); I.grp.position.y -= dt * .6; if (I.t > 1.1) { scene.remove(I.grp); rdy.splice(i, 1); } }
}
// ---- 🚀 spaceship towers: ships hover over their tower and fly out to circle the enemy they shoot ----
const slive = new Map(), beams = []; let shipM = null, shipP = null;
function shipModels() { if (!shipP) shipP = Promise.all(['ship_bob.glb', 'ship_imp.glb'].map(u => load(u + V))).then(([a, b]) => { const prep = g => { const r = g.scene; r.updateMatrixWorld(true); const bx = new THREE.Box3().setFromObject(r), sz = bx.getSize(new THREE.Vector3()), c = bx.getCenter(new THREE.Vector3()); const w = new THREE.Group(); r.position.sub(c); w.add(r); r.traverse(o => { if (o.isMesh) o.castShadow = true; }); return { g: w, s: 1 / Math.max(sz.x, sz.y, sz.z) }; }; shipM = [prep(a), prep(b)]; }).catch(e => console.warn('ship', e)); return shipP; }
export function syncSpace(list, enemies, dt) {
  if (!scene) return; if (list.length) shipModels(); if (!shipM) return;
  const now = performance.now() / 1000, seen = new Set();
  for (const T of list) { seen.add(T.id); let I = slive.get(T.id); const key = T.n + ':' + T.big;
    if (I && I.key !== key) { I.ships.forEach(o => scene.remove(o.m)); I = null; }
    if (!I) { const M = shipM[T.big ? 1 : 0], ships = []; for (let i = 0; i < T.n; i++) { const m = M.g.clone(true); m.scale.setScalar(M.s * (T.big ? 3.4 : 1.5)); scene.add(m); ships.push({ m, p: new THREE.Vector3(2 * T.x, 4, 2 * T.y), ph: i / T.n * 6.283 }); } I = { ships, key, k: 0 }; slive.set(T.id, I); }
    let tg = null, bd = T.r; for (const e of enemies) { const d = Math.hypot(e.x - T.x, e.y - T.y); if (d < bd) { bd = d; tg = e; } }
    const gy = ground(T.x, T.y);
    I.ships.forEach((S0, i) => { const a = now * (tg ? 1.6 : .7) + S0.ph, cx = tg ? 2 * tg.x : 2 * T.x, cz = tg ? 2 * tg.y : 2 * T.y, rr = T.big ? 0 : tg ? 2.2 : .9 + .2 * i, hy = (tg ? ground(tg.x, tg.y) + (T.big ? 7 : 4.2) : gy + (T.big ? 7.5 : 5)) + Math.sin(now * 2 + i) * .25;
      const goal = new THREE.Vector3(cx + Math.cos(a) * rr, hy, cz + Math.sin(a) * rr), prev = S0.p.clone(); S0.p.lerp(goal, Math.min(1, dt * (tg ? 3 : 2))); S0.m.position.copy(S0.p);
      const v = S0.p.clone().sub(prev); if (v.lengthSq() > 1e-6) { const yaw = Math.atan2(v.x, v.z); let d = yaw - (S0.yaw || 0); d = Math.atan2(Math.sin(d), Math.cos(d)); S0.yaw = (S0.yaw || 0) + d * Math.min(1, dt * 8); } S0.m.rotation.set(0, S0.yaw || 0, Math.sin(now * 3 + i) * .15); }); }
  for (const [id, I] of slive) if (!seen.has(id)) { I.ships.forEach(o => scene.remove(o.m)); slive.delete(id); }
  for (let i = beams.length - 1; i >= 0; i--) { const B = beams[i]; B.t += dt; const f = 1 - B.t / B.d; B.m.material.opacity = Math.max(0, f) * (B.big ? 1 : .9); B.m.scale.x = B.m.scale.z = B.big ? 1 + (1 - f) * .6 : 1; if (f <= 0) { scene.remove(B.m); B.m.geometry.dispose(); B.m.material.dispose(); beams.splice(i, 1); } }
}
export function shipLaser(id, x, y, big) {
  const I = slive.get(id); if (!I || !I.ships.length) return; const S0 = I.ships[(I.k = (I.k || 0) + 1) % I.ships.length], A = S0.p.clone(), Bv = new THREE.Vector3(2 * x, ground(x, y) + .5, 2 * y), L = A.distanceTo(Bv);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(big ? .35 : .07, big ? .35 : .07, L, 8, 1, true), new THREE.MeshBasicMaterial({ color: big ? 0xff6b9a : 0x66f0ff, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.position.copy(A).add(Bv).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), Bv.clone().sub(A).normalize()); m.renderOrder = 30; scene.add(m); beams.push({ m, t: 0, d: big ? .45 : .16, big });
}
const tlv = new Map(), tdy = []; const flags = new Map(); let flagM = null, flagP = null;
const TATK = { knight: '1H_Melee_Attack_Chop', barbarian: '2H_Melee_Attack_Chop', rogue: '1H_Melee_Attack_Chop', mage: 'Spellcast_Shoot' };
// list: troops [{id, ty, x, y, vx, vy, at}], rally: [{id, x, y}]
export function syncTroops(list, rally, dt) {
  if (!crowd) { if (list.length || rally.length) crowdLoad(); }
  if (!flagP && rally.length) flagP = load('flag_blue.gltf' + V).then(g => { flagM = g.scene; flagM.traverse(o => { if (o.isMesh) { o.castShadow = true; if (atlasMat) o.material = atlasMat; } }); }).catch(() => {});
  if (crowd) {
    const seen = new Set();
    for (const t of list) {
      if (t.ty === 'robot') continue; const ct = TROOP_CT[t.ty] || t.ty; if (!crowd.types[ct]) continue;
      seen.add(t.id); let C = tlv.get(t.id);
      if (!C) { const hd = crowd.add(ct); if (!hd) continue; C = { hd, yaw: 0, anim: '', x: 2 * t.x, z: 2 * t.y, born: 0, ct }; tlv.set(t.id, C); if (t.ty === 'tank') crowd.tint(hd, .55, .62, .75, .35); }
      const sp = Math.hypot(t.vx, t.vy); if (sp > .05) { const yaw = Math.atan2(t.vx, t.vy); let d = yaw - C.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); C.yaw += d * Math.min(1, dt * 12); }
      const k = Math.min(1, dt * 12); C.x += (2 * t.x - C.x) * k; C.z += (2 * t.y - C.z) * k; C.born = Math.min(1, C.born + dt * 3);
      C.y = ground(C.x / 2, C.z / 2); const s = (.92 / crowd.types[ct].h) * (.4 + .6 * C.born) * (t.ty === 'tank' ? 1.3 : ct === 'barbarian' ? 1.05 : 1);
      crowd.place(C.hd, C.x, C.y, C.z, C.yaw, s);
      const an = t.at ? (t.ty === 'archer' ? '1H_Ranged_Shoot' : TATK[ct]) : sp > .15 ? 'Running_A' : 'Idle';
      if (C.anim !== an) { crowd.play(C.hd, an, true, an === 'Running_A' ? 1.15 : 1); C.anim = an; }
    }
    for (const [id, C] of tlv) if (!seen.has(id)) { tlv.delete(id); crowd.play(C.hd, 'Death_A', false); C.t = 0; tdy.push(C); }
    syncRobots(list.filter(t => t.ty === 'robot'), dt);
    for (let i = tdy.length - 1; i >= 0; i--) { const C = tdy[i]; C.t += dt; if (C.t > .8) crowd.place(C.hd, C.x, C.y - (C.t - .8) * 1.5, C.z, C.yaw, .92 / 2.4); if (C.t > 1.4) { crowd.remove(C.hd); tdy.splice(i, 1); } }
  }
  const fs = new Set();
  if (flagM) for (const r of rally) {
    fs.add(r.id); let F = flags.get(r.id);
    if (!F) { F = { g: flagM.clone(true), pop: 0 }; scene.add(F.g); flags.set(r.id, F); }
    if (F.rx !== r.x || F.ry !== r.y) { F.rx = r.x; F.ry = r.y; F.pop = 0; }
    F.pop = Math.min(1, F.pop + dt * 3); const k = 1 - Math.pow(1 - F.pop, 3) * (1 - .4 * Math.sin(F.pop * 10));
    F.g.position.set(2 * r.x, ground(r.x, r.y), 2 * r.y); F.g.scale.setScalar(1.3 * k * (r.sel ? 1.3 : 1)); F.g.rotation.y = Math.sin(performance.now() / 700 + r.id) * .15;
  }
  for (const [id, F] of flags) if (!fs.has(id)) { scene.remove(F.g); flags.delete(id); }
}
export function troopsClear() { if (crowd) { for (const C of tlv.values()) crowd.remove(C.hd); for (const C of tdy) crowd.remove(C.hd); } tlv.clear(); tdy.length = 0; for (const F of flags.values()) scene.remove(F.g); flags.clear(); }
export function monsterDie(id) { const I = live.get(id) || clive.get(id); if (I) I.dieReq = 1; }
export function monsterClear() { if (crowd) { for (const C of clive.values()) crowd.remove(C.hd); for (const C of cdying) crowd.remove(C.hd); } clive.clear(); cdying.length = 0; shipsClear(); for (const I of live.values()) drop(I.grp); live.clear(); for (const I of dying) drop(I.grp); dying.length = 0; }
// ---------- towers ----------
const TWM = new Map(); let towersReady = false;
const tlive = new Map();
export function preloadTowers() {
  const urls = new Set(); TOWER3D.forEach(d => { urls.add(d.m); urls.add(d.b); });
  const cp = Promise.all(KC_PARTS.map(n => load('kc/' + n + (n.includes('_') ? '.gltf' : '.glb') + V).then(g => { const o = g.scene; o.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; if (m.material.map) m.material.map.magFilter = THREE.NearestFilter; m.material.metalness = 0; m.material.roughness = .7; } }); o.updateMatrixWorld(true); KC.set(n, { o, b: new THREE.Box3().setFromObject(o) }); }))).catch(e => console.warn('kc', e)); // v103 Kenney Castle Kit (CC0) + KayKit Space Base Bits (CC0)
  const kp = load('ktd.glb' + V).then(g => { g.scene.traverse(o => { if (o.parent === g.scene) { const b = new THREE.Box3().setFromObject(o); KTD.set(o.name, { o, h: b.max.y, min: b.min.y }); } }); }).catch(e => console.warn('ktd', e));
  return Promise.all([kp, cp, ...[...urls].map(u => load(u + '.gltf' + V).then(g => { g.scene.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(g.scene); TWM.set(u, { scene: g.scene, top: box.max.y }); }))]).then(() => { towersReady = true; }).catch(e => console.warn('towers', e));
}
export const towersOK = () => towersReady;
function towerMats(root) { root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (atlasMat) o.material = atlasMat; } }); }
const KC_PARTS = ['tower-square-base', 'tower-square-base-color', 'tower-square-mid-door', 'tower-square-top', 'tower-square-top-color', 'tower-square-top-roof-high', 'tower-square-top-roof-high-windows', 'tower-square-arch', 'tower-hexagon-base', 'tower-hexagon-mid', 'tower-hexagon-top-wood', 'siege-ballista', 'flag', 'flag-wide', 'flag-pennant', 'tower-hexagon-roof', 'metal-gate', 'basemodule_garage', 'basemodule_E', 'roofmodule_solarpanels', 'landingpad_large', 'lander_A', 'lander_B', 'structure_tall', 'windturbine_tall'];
const KTD = new Map(), KMAT = {}, KC = new Map(); // KC: v103 Kenney Castle Kit + KayKit Space Base Bits parts (kc.glb)
function kcPart(n) { const P = KC.get(n); if (!P) return null; const o = P.o.clone(true); const c = P.b.getCenter(new THREE.Vector3()); o.position.set(-c.x, -P.b.min.y, -c.z); const w = new THREE.Group(); w.add(o); return { o: w, h: P.b.max.y - P.b.min.y }; }
function buildKC(t, lv, br) { // stacked kit pieces; weapon (if any) sits on an aim pivot like the KTD towers
  const D = TOWER3D[t].c, grp = new THREE.Group(), body = new THREE.Group(); grp.add(body);
  const s = D.s * [0, 1, 1.04, 1.08, 1.12][lv]; body.scale.setScalar(s);
  let y = 0; for (const n of D.L[lv - 1]) { const p = kcPart(n); if (!p) continue; p.o.position.y = y; body.add(p.o); y += p.h; }
  const sd = D.side && D.side[lv]; if (sd) { const p = kcPart(sd); if (p) { p.o.position.set(.95, 0, -.6); p.o.scale.setScalar(.55); body.add(p.o); } }
  const aim = new THREE.Group(); aim.position.y = y; body.add(aim); let wh = 0;
  if (D.aim) { const p = kcPart(D.aim); if (p) { p.o.scale.setScalar(D.as || 1); p.o.rotation.y = -Math.PI / 2; aim.add(p.o); wh = p.h * (D.as || 1); } }
  if (D.w) { const p = kcPart(D.w); if (p) { p.o.scale.setScalar(D.ws || 1); p.o.position.y = y - .02; body.add(p.o); wh = Math.max(wh, p.h * (D.ws || 1) * .6); } }
  const top = (y + wh) * s, gem = new THREE.Object3D(); gem.position.y = top; grp.add(gem);
  let ring = null;
  if (lv >= 4) { ring = new THREE.Mesh(new THREE.TorusGeometry(.95, .07, 8, 40), new THREE.MeshStandardMaterial({ color: BR[br ? 1 : 0], emissive: BR[br ? 1 : 0], emissiveIntensity: 1.3, metalness: .6, roughness: .3 })); ring.rotation.x = Math.PI / 2; ring.position.y = .12; grp.add(ring); }
  scene.add(grp);
  return { grp, body, gem, ring, top: top + .2, key: t + ':' + lv + ':' + br, base: s, rec: 0, pop: 1, aim, ayaw: Math.random() * 6.28, tyaw: null, ktd: 1, cr: !D.aim };
}
function kmat(c) { if (!KMAT[c]) { const tx = new THREE.TextureLoader().load('ktd/c_' + c + '.webp' + V); tx.flipY = false; tx.colorSpace = THREE.SRGBColorSpace; tx.magFilter = THREE.NearestFilter; KMAT[c] = new THREE.MeshStandardMaterial({ map: tx, roughness: .65, metalness: 0 }); } return KMAT[c]; }
function kpart(name, c) { const P = KTD.get(name); if (!P) return null; const o = P.o.clone(true); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.traverse(m => { if (m.isMesh) { m.material = kmat(c); m.castShadow = true; m.receiveShadow = true; } }); return { o, h: P.h, min: P.min }; }
function buildKTD(t, lv, br) {
  const D = TOWER3D[t], K = D.k, grp = new THREE.Group(), body = new THREE.Group(); grp.add(body);
  const s = 1.55 * [0, 1, 1.03, 1.06, 1.1][lv]; body.scale.setScalar(s);
  let y = 0; const add = n => { const p = kpart(n, K.c); if (!p) return null; p.o.position.y = y - p.min; body.add(p.o); y += p.h - p.min; return p; };
  add(K.bt); for (let i = 1; i < Math.min(lv, 3); i++) add(K.md); add(K.tp);
  { // merge the static stack into one mesh (1 draw call instead of ~10)
    body.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(body.matrixWorld).invert(), geos = [];
    body.traverse(m => { if (m.isMesh) { const g = m.geometry.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); for (const k of ['position', 'normal', 'uv']) { const at = g.attributes[k]; if (!at) continue; const n = at.itemSize, arr = new Float32Array(at.count * n); for (let i = 0; i < at.count; i++) { arr[i * n] = at.getX(i); if (n > 1) arr[i * n + 1] = at.getY(i); if (n > 2) arr[i * n + 2] = at.getZ(i); } g.setAttribute(k, new THREE.BufferAttribute(arr, n)); } if (g.index && !(g.index.array instanceof Uint32Array)) g.setIndex(new THREE.BufferAttribute(new Uint32Array(g.index.array), 1)); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)); geos.push(g.index ? g : g); } });
    const mg = geos.length ? mergeGeometries(geos.map(g => g.index ? g : g), false) : null;
    if (mg) { while (body.children.length) body.remove(body.children[0]); const mm = new THREE.Mesh(mg, kmat(K.c)); mm.castShadow = mm.receiveShadow = true; body.add(mm); geos.forEach(g => g.dispose()); }
  }
  const aim = new THREE.Group(); aim.position.y = y; body.add(aim);
  const w = kpart(K.w, K.c); let wh = 0; if (w) { w.o.position.y = -w.min; aim.add(w.o); wh = w.h - w.min; if (K.cr) w.o.scale.setScalar(.8 + lv * .08); }
  const top = (y + wh * (K.cr ? .8 + lv * .08 : 1)) * s;
  const gem = new THREE.Object3D(); gem.position.y = top; grp.add(gem);
  let ring = null;
  if (lv >= 4) { ring = new THREE.Mesh(new THREE.TorusGeometry(.95, .07, 8, 40), new THREE.MeshStandardMaterial({ color: BR[br ? 1 : 0], emissive: BR[br ? 1 : 0], emissiveIntensity: 1.3, metalness: .6, roughness: .3 })); ring.rotation.x = Math.PI / 2; ring.position.y = y * s + .08; grp.add(ring); }
  scene.add(grp);
  return { grp, body, gem, ring, top: top + .2, key: t + ':' + lv + ':' + br, base: s, rec: 0, pop: 1, aim, ayaw: Math.random() * 6.28, tyaw: null, ktd: 1, cr: K.cr };
}
function buildTower(t, lv, br) {
  if (TOWER3D[t].c && KC.size) return buildKC(t, lv, br);
  if (TOWER3D[t].k && KTD.size) return buildKTD(t, lv, br);
  const D = TOWER3D[t], name = lv <= 1 ? D.b : D.m, M = TWM.get(name), grp = new THREE.Group();
  const body = M.scene.clone(true); towerMats(body); grp.add(body);
  const s = 2.1 * (D.s || 1) * [0, 1, 1.05, 1.15, 1.25][lv]; body.scale.setScalar(s);
  const top = M.top * s, gs = .22 + lv * .07;
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(gs, 0), new THREE.MeshStandardMaterial({ color: D.gem, emissive: D.gem, emissiveIntensity: .9 + lv * .25, roughness: .2, metalness: .1 }));
  gem.scale.y = 1.6; gem.position.y = top + .35 + gs; grp.add(gem);
  let ring = null;
  if (lv >= 4) { ring = new THREE.Mesh(new THREE.TorusGeometry(gs * 1.8, gs * .18, 8, 28), new THREE.MeshStandardMaterial({ color: BR[br ? 1 : 0], emissive: BR[br ? 1 : 0], emissiveIntensity: 1.2, metalness: .6, roughness: .3 })); ring.position.copy(gem.position); ring.rotation.x = 1.2; grp.add(ring); }
  scene.add(grp);
  return { grp, body, gem, ring, top: gem.position.y, key: t + ':' + lv + ':' + br, base: s, rec: 0, pop: 1 };
}
// list: [{id, t, lv, br, x, y, hit}]
export function syncTowers(list, dt) {
  if (!towersReady) return false;
  const seen = new Set(), now = performance.now() / 1000;
  for (const tw of list) {
    seen.add(tw.id); let I = tlive.get(tw.id); const key = tw.t + ':' + tw.lv + ':' + (tw.br || 0);
    if (I && I.key !== key) { scene.remove(I.grp); I = null; tlive.delete(tw.id); }
    if (!I) { I = buildTower(tw.t, tw.lv, tw.br || 0); tlive.set(tw.id, I); I.pop = 0; }
    I.pop = Math.min(1, I.pop + dt * 3); const k = I.pop < 1 ? 1 - Math.pow(1 - I.pop, 3) * (1 - .3 * Math.sin(I.pop * 9)) : 1;
    I.rec = Math.max(0, I.rec - dt * 6);
    I.grp.position.set(2 * tw.x, ground(tw.x, tw.y), 2 * tw.y); I.grp.scale.set(k, k * (1 - I.rec * .12), k);
    if (I.ktd) {
      if (I.cr) { if (I.aim.children.length) I.aim.rotation.y = now * .8 + tw.id; }
      else { if (I.tyaw == null || now - (I.aimT || 0) > 2.5) I.tyaw = I.ayaw + Math.sin(now * .4 + tw.id) * .02; let d = I.tyaw - I.aim.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); I.aim.rotation.y += d * Math.min(1, dt * 10); I.ayaw = I.aim.rotation.y; }
      I.aim.position.z = 0; if (I.rec > 0 && !I.cr) { I.aim.children[0] && (I.aim.children[0].position.z = -I.rec * .08); }
      if (I.ring) I.ring.rotation.z = now * 1.5;
    } else {
    I.gem.rotation.y = now * 1.6 + tw.id; I.gem.position.y = I.top + Math.sin(now * 2 + tw.id) * .08;
    if (I.ring) { I.ring.rotation.z = now * 2; I.ring.position.y = I.gem.position.y; }
    }
    const hitC = tw.hit ? 0x552222 : 0; if (I.hc !== hitC) { I.hc = hitC; I.body.traverse(o => { if (o.isMesh && o.material.emissive) { if (!o.userData.own) { o.material = o.material.clone(); o.userData.own = 1; } o.material.emissive.setHex(hitC); } }); }
  }
  for (const [id, I] of tlive) if (!seen.has(id)) { scene.remove(I.grp); tlive.delete(id); }
  return true;
}

// ---------- walls: procedural castle walls that join up with their neighbours ----------
// lv1 wooden palisade, lv2 stone bricks + crenellations, lv3 white stone with blue roof + heart banner
const WMAT = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .88, metalness: 0 });
const _wm = new THREE.Matrix4(), _wq = new THREE.Quaternion(), _wv = new THREE.Vector3(), _ws = new THREE.Vector3(), _wc = new THREE.Color();
let wseed = 1; const wr = () => (wseed = (wseed * 16807) % 2147483647) / 2147483647;
function part(geo, x, y, z, col, jit = .06, ry = 0, rz = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  _wq.setFromEuler(new THREE.Euler(0, ry, rz)); _wm.compose(_wv.set(x, y, z), _wq, _ws.set(1, 1, 1)); g.applyMatrix4(_wm);
  _wc.set(col); const k = 1 + (wr() - .5) * 2 * jit; const n = g.attributes.position.count, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { c[i * 3] = _wc.r * k; c[i * 3 + 1] = _wc.g * k; c[i * 3 + 2] = _wc.b * k; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(a)) g.deleteAttribute(a);
  return g;
}
const BOX = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const WCOL = [
  { wood: 0x9a6a3f, wood2: 0x7a5230, top: 0xc49a5c },
  { st: 0x9aa0a8, st2: 0x7d838d, mortar: 0x4c4f57, cap: 0xb4b9c0 },
  { st: 0xe8e2d6, st2: 0xcfc6b6, mortar: 0x8d8374, cap: 0xf6f1e6, roof: 0x4a7fd8, trim: 0xffcf5a },
];
// segment along +x from 0..L, centred on z=0
function wallSeg(lv, L) {
  wseed = 7 + lv * 31 + Math.round(L * 10); const P = [], C = WCOL[lv - 1];
  if (lv === 1) {
    const n = Math.max(2, Math.round(L / .19));
    for (let i = 0; i < n; i++) { const x = (i + .5) * L / n, h = .95 + wr() * .18; P.push(part(new THREE.CylinderGeometry(.095, .1, h + .6, 6), x, (h - .6) / 2, (wr() - .5) * .04, i % 2 ? C.wood : C.wood2, .1)); P.push(part(new THREE.ConeGeometry(.095, .2, 6), x, h + .1, 0, C.top, .08)); }
    P.push(part(BOX(L, .09, .26), L / 2, .3, 0, C.wood2, .04)); P.push(part(BOX(L, .09, .26), L / 2, .72, 0, C.wood2, .04));
    return mergeGeometries(P);
  }
  const H = lv === 3 ? 1.05 : .95, T = .44, rows = 4, rh = H / rows;
  P.push(part(BOX(L, H + .6, T - .05), L / 2, (H - .6) / 2, 0, C.mortar, 0));
  for (let r = 0; r < rows; r++) { const off = r % 2 ? .17 : 0; for (let x = -off; x < L; x += .34) { const x0 = Math.max(0, x), x1 = Math.min(L, x + .34); if (x1 - x0 < .05) continue; P.push(part(BOX(x1 - x0 - .03, rh - .03, T), (x0 + x1) / 2, r * rh + rh / 2, 0, wr() < .5 ? C.st : C.st2, .07)); } }
  P.push(part(BOX(L, .08, T + .1), L / 2, H + .04, 0, C.cap, .03));
  const m = Math.max(1, Math.round(L / .34)); for (let i = 0; i < m; i++) if (i % 2 === 0) P.push(part(BOX(L / m * .9, .2, T * .9), (i + .5) * L / m, H + .18, 0, C.st, .07));
  if (lv === 3) P.push(part(BOX(L, .06, T + .14), L / 2, .06, 0, C.trim, 0));
  return mergeGeometries(P);
}
function wallPost(lv, alone) {
  wseed = 99 + lv; const P = [], C = WCOL[lv - 1];
  if (lv === 1) {
    P.push(part(new THREE.CylinderGeometry(.17, .19, 1.85, 7), 0, .33, 0, C.wood2, .05)); P.push(part(new THREE.ConeGeometry(.19, .3, 7), 0, 1.4, 0, C.top));
    if (alone) for (let a = 0; a < 6; a++) P.push(part(new THREE.CylinderGeometry(.08, .09, 1.4, 6), Math.cos(a * 1.05) * .32, .2, Math.sin(a * 1.05) * .32, a % 2 ? C.wood : C.wood2, .1, 0, Math.cos(a) * .12));
    return mergeGeometries(P);
  }
  const W = alone ? .78 : .62, H = lv === 3 ? 1.45 : 1.3, rows = 5, rh = H / rows;
  P.push(part(BOX(W - .04, H + .6, W - .04), 0, (H - .6) / 2, 0, C.mortar, 0));
  for (let r = 0; r < rows; r++) for (const [dx, dz, w, d] of [[0, W / 2 - .02, W, .06], [0, -W / 2 + .02, W, .06], [W / 2 - .02, 0, .06, W], [-W / 2 + .02, 0, .06, W]]) {
    const k = r % 2 ? .5 : 1; P.push(part(BOX(w === W ? W * k - .03 : w, rh - .03, d === W ? W * k - .03 : d), dx + (w === W && k < 1 ? (wr() < .5 ? -1 : 1) * W / 4 : 0), r * rh + rh / 2, dz + (d === W && k < 1 ? (wr() < .5 ? -1 : 1) * W / 4 : 0), wr() < .5 ? C.st : C.st2, .07));
  }
  P.push(part(BOX(W + .12, .1, W + .12), 0, H + .05, 0, C.cap, .03));
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) P.push(part(BOX(.2, .22, .2), x * (W / 2 - .04), H + .21, z * (W / 2 - .04), C.st, .06));
  if (lv === 3) {
    P.push(part(new THREE.ConeGeometry(W * .62, .62, 4), 0, H + .45, 0, C.roof, .04, Math.PI / 4));
    P.push(part(new THREE.CylinderGeometry(.02, .02, .5, 4), 0, H + 1, 0, 0x6b4a2a, 0));
    P.push(part(BOX(.3, .2, .02), .16, H + 1.13, 0, 0xff7ab8, 0));
    P.push(part(BOX(W + .16, .07, W + .16), 0, .07, 0, C.trim, 0));
  }
  return mergeGeometries(P);
}
function buildGate(body, dirs) { // 🚪 v102 gate: two stone towers, an arch and two wooden doors that swing open for heroes & soldiers
  const a = dirs.length ? dirs[0] : 0, g = new THREE.Group(); g.rotation.y = -a; body.add(g); wseed = 55; const C = WCOL[1];
  const tower = x => { const P = [part(BOX(.26, 1.55, .5), x, .37, 0, C.st, .05), part(BOX(.3, .1, .54), x, 1.18, 0, C.cap, .03), part(BOX(.12, .16, .12), x - .07, 1.31, .17, C.st2, .05), part(BOX(.12, .16, .12), x + .07, 1.31, -.17, C.st2, .05)]; return mergeGeometries(P); };
  g.add(new THREE.Mesh(tower(-.42), WMAT)); g.add(new THREE.Mesh(tower(.42), WMAT));
  g.add(new THREE.Mesh(mergeGeometries([part(BOX(1.1, .18, .5), 0, 1.02, 0, C.st2, .04), part(BOX(.5, .22, .06), 0, 1.25, .26, 0xd94a4a, 0)]), WMAT));
  const leaf = (sx) => { const piv = new THREE.Group(); piv.position.set(sx * .29, 0, 0); const P = []; for (let i = 0; i < 3; i++) P.push(part(BOX(.095, .9, .06), -sx * (.05 + i * .1), .45, 0, i % 2 ? 0x9a6a3f : 0x7a5230, .08)); P.push(part(BOX(.3, .06, .075), -sx * .15, .25, 0, 0x4c4f57, 0)); P.push(part(BOX(.3, .06, .075), -sx * .15, .7, 0, 0x4c4f57, 0)); piv.add(new THREE.Mesh(mergeGeometries(P), WMAT)); g.add(piv); return piv; };
  const pc = kcPart('metal-gate'); // v103 iron portcullis (Castle Kit) that rises for heroes & soldiers
  if (pc) { const piv = new THREE.Group(); pc.o.rotation.y = Math.PI / 2; pc.o.scale.set(.86, 1.3, 1); piv.add(pc.o); g.add(piv); return { P: piv }; }
  return { L: leaf(-1), R: leaf(1) };
}
const WG = new Map(); const wgeo = (k, f) => { if (!WG.has(k)) WG.set(k, f()); return WG.get(k); };
const wlive = new Map();
// list: [{id, lv, x, y, dirs:[angle,...], hp}]   (angles in world xz, atan2(dz, dx))
export function syncWalls(list, dt) {
  if (!scene) return false;
  const seen = new Set();
  for (const w of list) {
    seen.add(w.id); const key = (w.g ? 'g' : '') + w.lv + ':' + w.dirs.map(a => a.toFixed(2)).join(','); let I = wlive.get(w.id);
    if (I && I.key !== key) { scene.remove(I.grp); I = null; }
    if (!I) {
      const grp = new THREE.Group(), alone = !w.dirs.length, body = new THREE.Group(); grp.add(body); let gate = null;
      if (w.g) gate = buildGate(body, w.dirs);
      else { const post = new THREE.Mesh(wgeo('p' + w.lv + alone, () => wallPost(w.lv, alone)), WMAT); body.add(post); }
      for (const a of w.dirs) { const m = new THREE.Mesh(wgeo((w.g ? 'gs' : 's') + w.lv, () => wallSeg(w.lv, w.g ? .6 : 1.02)), WMAT); m.scale.x = 1 / 1.25; if (w.g) { const hold = new THREE.Group(); hold.rotation.y = -a; m.position.x = .42 / 1.25 * 1.25 * .8; hold.add(m); body.add(hold); } else { m.rotation.y = -a; body.add(m); } }
      body.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      scene.add(grp); I = { grp, body, key, gate, op: 0, pop: wlive.has(w.id) ? .6 : 0, sh: 0 }; wlive.set(w.id, I);
    }
    I.pop = Math.min(1, I.pop + dt * 2.6); const k = I.pop < 1 ? 1 - Math.pow(1 - I.pop, 3) * (1 - .35 * Math.sin(I.pop * 10)) : 1;
    if (w.hit) I.sh = 1; I.sh = Math.max(0, I.sh - dt * 5);
    if (I.gate) { I.op += ((w.open ? 1 : 0) - I.op) * Math.min(1, dt * (w.open ? 5 : 3)); if (I.gate.P) I.gate.P.position.y = I.op * .82; else { I.gate.L.rotation.y = I.op * 1.5; I.gate.R.rotation.y = -I.op * 1.5; } }
    I.grp.position.set(2 * w.x, ground(w.x, w.y), 2 * w.y); I.body.scale.set(1.25, 1.3 * k, 1.25);
    I.body.position.set(Math.sin(performance.now() * .09) * .05 * I.sh, 0, 0);
    const dmg = w.hp < .5 ? (.5 - w.hp) * .16 : 0; I.body.rotation.z = dmg * Math.sin(w.id * 3.1); I.body.rotation.x = dmg * Math.cos(w.id * 1.7);
  }
  for (const [id, I] of wlive) if (!seen.has(id)) { scene.remove(I.grp); wlive.delete(id); }
  return true;
}
export function wallsClear() { for (const I of wlive.values()) scene.remove(I.grp); wlive.clear(); }
// ---------- landing ships (Kenney Pirate Kit, CC0) ----------
const SHIPM = {}, ships = new Map();
function shipModel(k) { if (!SHIPM[k]) SHIPM[k] = load('ships/' + k + '.glb' + V).then(g => { g.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g.scene; }); return SHIPM[k]; }
const WATER = -1.45;
// list: [{i, x, y, kind}] logic coords of the landing beach
export function syncShips(list, dt) {
  if (!scene) return; const now = performance.now() / 1000, seen = new Set();
  for (const sp of list) {
    seen.add(sp.i); let S = ships.get(sp.i);
    if (S && S.kind !== sp.kind) { scene.remove(S.grp); S = null; ships.delete(sp.i); }
    if (!S) {
      const L = Math.hypot(sp.x, sp.y) || 1, dx = sp.x / L, dy = sp.y / L, grp = new THREE.Group(); scene.add(grp);
      S = { grp, kind: sp.kind, dx, dy, ax: 2 * (sp.x + dx * 5.2), az: 2 * (sp.y + dy * 5.2), bx: 2 * (sp.x + dx * 1.1), bz: 2 * (sp.y + dy * 1.1), t: 0, ph: sp.i * 1.7 };
      ships.set(sp.i, S);
      shipModel(sp.kind).then(m => { if (!ships.has(sp.i) || ships.get(sp.i) !== S) return; const c = m.clone(); c.scale.setScalar(sp.kind === 'ship-pirate-large' ? .85 : .78); S.grp.add(c); });
      shipModel('boat-row-small').then(m => { if (ships.get(sp.i) !== S) return; S.boat = m.clone(); S.boat.scale.setScalar(.9); scene.add(S.boat); });
    }
    S.t += dt; const k = Math.min(1, S.t / 4), e = 1 - Math.pow(1 - k, 3), far = (1 - e) * 26; // sail in from the horizon
    S.grp.position.set(S.ax + S.dx * 2 * far, WATER - .55 + Math.sin(now * 1.2 + S.ph) * .12, S.az + S.dy * 2 * far);
    S.grp.rotation.set(Math.sin(now * .9 + S.ph) * .035, Math.atan2(-S.dx, -S.dy), Math.cos(now * .7 + S.ph) * .04);
    if (S.boat) { // rowboat shuttling troops to the beach
      const u = ((now * .12 + S.ph) % 1), f = u < .5 ? u * 2 : 2 - u * 2, x = S.ax + (S.bx - S.ax) * f, z = S.az + (S.bz - S.az) * f;
      S.boat.visible = k >= 1; S.boat.position.set(x - S.dy * 2.2, WATER - .05 + Math.sin(now * 2 + S.ph) * .05, z + S.dx * 2.2); S.boat.rotation.y = Math.atan2(-S.dx, -S.dy) + (u < .5 ? 0 : Math.PI);
    }
  }
  for (const [i, S] of ships) if (!seen.has(i)) { scene.remove(S.grp); if (S.boat) scene.remove(S.boat); ships.delete(i); }
}
function shipsClear() { for (const S of ships.values()) { scene.remove(S.grp); if (S.boat) scene.remove(S.boat); } ships.clear(); }
export function towerAim(id, x, y) { const I = tlive.get(id); if (!I || !I.ktd) return; I.tyaw = Math.atan2(2 * x - I.grp.position.x, 2 * y - I.grp.position.z) + AIM0; I.aimT = performance.now() / 1000; }
let AIM0 = 0; export function _aim0(v) { AIM0 = v; }
export function towerRecoil(id) { const I = tlive.get(id); if (I) I.rec = 1; }
export function towerTop(id) { const I = tlive.get(id); return I ? I.top : 2.4; }
export function towersClear() { for (const I of tlive.values()) scene.remove(I.grp); tlive.clear(); }
export function unitsInit(s, groundFn) { scene = s; if (groundFn) ground = groundFn; }
export function unitsGround(fn) { ground = fn; }
export function unitsMaterial(m) { atlasMat = m; }
// ---------- heroes (SD Unity-chan © Unity Technologies Japan/UCL, recoloured per hero) ----------
const TOON = (() => { const d = new Uint8Array([120, 200, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const CAST = [{ b: 'Character1_RightArm', ax: [0, 1.4, 0], c: 'cast' }, { b: 'Character1_RightForeArm', ax: [0, .5, 0], c: 'cast' }, { b: 'Character1_Spine2', ax: [0, 0, .12], c: 'cast' }];
const SWING = [{ b: 'Character1_RightArm', ax: [0, 1.5, -.4], c: 'swing' }, { b: 'Character1_Spine2', ax: [0, .35, 0], c: 'swing' }];
const THROW = [{ b: 'Character1_RightArm', ax: [0, 1.3, -.9], c: 'throw' }, { b: 'Character1_Spine2', ax: [0, .25, 0], c: 'throw' }];
const SPELL = [{ b: 'Character1_RightArm', ax: [0, 0, 1.9], c: 'cast' }, { b: 'Character1_LeftArm', ax: [0, 0, -1.9], c: 'cast' }, { b: 'Character1_Spine2', ax: [-.18, 0, 0], c: 'cast' }];
export const HERO3D = {
  mike: { hair: { hue: -.02, sat: 1, val: .5 }, ears: { kind: 'cat', col: 0x7a4a2b, inner: 0xffb3c8 }, tail: { kind: 'cat', col: 0x7a4a2b }, weapon: { kind: 'staff', col: 0xffd43b }, atk: CAST },
  shiro: { hair: { sat: .05, val: 1.3 }, cloth: { hue: .55, mode: 1 }, ears: { kind: 'fox', col: 0xf1f3f5, inner: 0x9fe8ff }, tail: { kind: 'fox', col: 0xf1f3f5 }, weapon: { kind: 'wand', col: 0x66d9ff }, atk: CAST },
  momo: { hair: { hue: .86, sat: .75, val: 1.12 }, cloth: { hue: .85, mode: 1 }, ears: { kind: 'bunny', col: 0xfff0f6, inner: 0xff9cc0 }, tail: { kind: 'bunny', col: 0xfff0f6 }, weapon: { kind: 'wand', col: 0xff8cc6 }, atk: CAST },
  kuro: { hair: { sat: .15, val: .22 }, cloth: { hue: .7, mode: 1 }, ears: { kind: 'cat', col: 0x2b2238, inner: 0x9b7bff }, tail: { kind: 'cat', col: 0x2b2238 }, weapon: { kind: 'kunai', col: 0x9b7bff, mode: 'extend' }, atk: THROW },
  taro: { hair: { hue: -.04, sat: 1.1, val: .78 }, cloth: { hue: -.03, mode: 1, sat: .9 }, ears: { kind: 'bear', col: 0x8d5a3b, inner: 0xf3d2b3 }, tail: { kind: 'bear', col: 0x8d5a3b }, weapon: { kind: 'sword', col: 0xffd43b, mode: 'extend' }, atk: SWING },
  shino: { hair: { sat: .12, val: .62 }, cloth: { hue: -.06, mode: 1, sat: 1.2 }, ears: { kind: 'fox', col: 0x6c757d, inner: 0xff8787 }, tail: { kind: 'fox', col: 0x6c757d }, weapon: { kind: 'staff', col: 0xff6b3d }, atk: CAST },
};
const EARS = { up: 28, side: 15, s: 1, tilt: .2, fwd: -4, lean: -.1 };
export const HERO_H = 1.1;
let HERO = null, heroP = null;
export function preloadHero() { if (!heroP) heroP = load('hero_sd.glb' + V).then(g => { const root = g.scene; root.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(root); HERO = { scene: root, clips: Object.fromEntries(g.animations.map(a => [a.name, a])), scale: HERO_H / (box.max.y - box.min.y), yoff: -box.min.y }; }).catch(e => console.warn('hero', e)); return heroP; }
export const heroReady = () => !!HERO;
const HSV = `vec3 rgb2hsv(vec3 c){vec4 K=vec4(0.,-1./3.,2./3.,-1.);vec4 p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g));vec4 q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r));float d=q.x-min(q.w,q.y);float e=1.0e-10;return vec3(abs(q.z+(q.w-q.y)/(6.*d+e)),d/(q.x+e),q.x);}
vec3 hsv2rgb(vec3 c){vec4 K=vec4(1.,2./3.,1./3.,3.);vec3 p=abs(fract(c.xxx+K.xyz)*6.-K.www);return c.z*mix(K.xxx,clamp(p-K.xxx,0.,1.),c.y);}
`;
const matCache = new Map();
function heroMat(src, rc, ghost) {
  const key = (src.map ? src.map.uuid : '') + JSON.stringify(rc || 0) + (ghost ? 'g' : '');
  if (matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshToonMaterial({ map: src.map, gradientMap: TOON, alphaTest: .5, side: THREE.DoubleSide, emissive: new THREE.Color(ghost ? 0x3a2470 : 0x120e12), emissiveMap: src.map, transparent: !!ghost, opacity: ghost ? .62 : 1 });
  if (ghost) m.color = new THREE.Color(0x9b84ff);
  if (rc) {
    m.onBeforeCompile = sh => {
      sh.uniforms.uHue = { value: rc.hue || 0 }; sh.uniforms.uSat = { value: rc.sat ?? 1 }; sh.uniforms.uVal = { value: rc.val ?? 1 }; sh.uniforms.uMode = { value: rc.mode || 0 };
      const rec = `{ vec3 h = rgb2hsv(C.rgb); bool sel = uMode==0 ? true : (h.y>.25 && (h.x<.17 || h.x>.92)); if (sel) { h.x = fract(h.x + uHue); h.y = clamp(h.y*uSat,0.,1.); h.z = clamp(h.z*uVal,0.,1.); C.rgb = hsv2rgb(h); } }`;
      sh.fragmentShader = 'uniform float uHue,uSat,uVal; uniform int uMode;\n' + HSV + sh.fragmentShader
        .replace('#include <map_fragment>', '#include <map_fragment>\n' + rec.replace(/C\./g, 'diffuseColor.'))
        .replace('#include <emissivemap_fragment>', '#ifdef USE_EMISSIVEMAP\n vec4 emC = texture2D( emissiveMap, vEmissiveMapUv );\n' + rec.replace(/C\./g, 'emC.') + '\n totalEmissiveRadiance *= emC.rgb;\n#endif');
    };
    m.customProgramCacheKey = () => JSON.stringify(rc) + (ghost ? 'g' : '');
  }
  matCache.set(key, m); return m;
}
const OUT = new THREE.MeshBasicMaterial({ color: 0x2b2238, side: THREE.BackSide });
// x-ray silhouette: drawn as an *opaque-pass* object right before the hero itself (renderOrder 39 < 40),
// so the depth buffer holds only the scenery — the hero never x-rays through its own arms/hair.
const XRAY = [0xff7ab8, 0x9b7bff].map(c => new THREE.MeshBasicMaterial({ color: c, transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, opacity: .32, depthFunc: THREE.GreaterDepth, depthWrite: false }));
OUT.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\n transformed += normalize(objectNormal) * 0.9;'); };
const toon = c => new THREE.MeshToonMaterial({ color: c, gradientMap: TOON, emissive: new THREE.Color(c).multiplyScalar(.18) });
function earMesh(kind, col, inner) {
  const g = new THREE.Group();
  if (kind === 'cat' || kind === 'fox') { const h = kind === 'fox' ? 26 : 20; const o = new THREE.Mesh(new THREE.ConeGeometry(11, h, 4), toon(col)); o.rotation.y = Math.PI / 4; o.scale.z = .45; o.position.y = h / 2; g.add(o); const i = new THREE.Mesh(new THREE.ConeGeometry(6.5, h * .62, 4), toon(inner)); i.rotation.y = Math.PI / 4; i.scale.z = .3; i.position.set(0, h * .4, 2.6); g.add(i); }
  else if (kind === 'bunny') { const o = new THREE.Mesh(new THREE.CapsuleGeometry(5.5, 26, 4, 10), toon(col)); o.scale.z = .5; o.position.y = 17; g.add(o); const i = new THREE.Mesh(new THREE.CapsuleGeometry(3, 20, 4, 10), toon(inner)); i.scale.z = .3; i.position.set(0, 17, 2.4); g.add(i); }
  else if (kind === 'bear') { const o = new THREE.Mesh(new THREE.SphereGeometry(8.5, 14, 10), toon(col)); o.scale.z = .6; o.position.y = 4; g.add(o); const i = new THREE.Mesh(new THREE.SphereGeometry(5, 14, 10), toon(inner)); i.scale.z = .4; i.position.set(0, 4, 3.4); g.add(i); }
  return g;
}
function tailMesh(t) { const g = new THREE.Group(), k = t.kind; const m = new THREE.Mesh(k === 'bunny' || k === 'bear' ? new THREE.SphereGeometry(k === 'bunny' ? 7 : 5.5, 12, 10) : new THREE.CapsuleGeometry(k === 'fox' ? 6 : 3.4, k === 'fox' ? 26 : 30, 4, 10), toon(t.col)); if (!(k === 'bunny' || k === 'bear')) m.position.y = 16; g.add(m); if (k === 'fox') { const tip = new THREE.Mesh(new THREE.SphereGeometry(5.6, 10, 8), toon(0xffffff)); tip.position.y = 31; g.add(tip); } return g; }
function weaponMesh(w) {
  const g = new THREE.Group(), col = w.col || 0xffd43b, glow = c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.1 });
  if (w.kind === 'staff' || w.kind === 'wand') { const L = w.kind === 'staff' ? 70 : 34; const s = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.8, L, 8), toon(0x8d5a3b)); s.position.y = L / 2 - 10; g.add(s); const gem = new THREE.Mesh(w.kind === 'staff' ? new THREE.OctahedronGeometry(6, 0) : new THREE.SphereGeometry(4.5, 12, 8), glow(col)); gem.position.y = L - 5; gem.scale.y = w.kind === 'staff' ? 1.5 : 1; g.add(gem); g.userData.gem = gem; if (w.kind === 'staff') { const r = new THREE.Mesh(new THREE.TorusGeometry(7.5, 1.1, 6, 20), toon(0xffd43b)); r.position.y = L - 5; g.add(r); } else { const st = new THREE.Mesh(new THREE.TorusGeometry(6, 1.2, 6, 5), toon(col)); st.position.y = L - 5; g.add(st); } }
  else if (w.kind === 'sword') { const b = new THREE.Mesh(new THREE.BoxGeometry(5, 44, 1.6), new THREE.MeshStandardMaterial({ color: 0xe9f1ff, metalness: .6, roughness: .25, emissive: col, emissiveIntensity: .25 })); b.position.y = 30; g.add(b); const gd = new THREE.Mesh(new THREE.BoxGeometry(16, 3, 4), toon(0xffd43b)); gd.position.y = 7; g.add(gd); const h = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 10, 8), toon(0x6b3d2a)); g.add(h); }
  else if (w.kind === 'kunai') { const b = new THREE.Mesh(new THREE.ConeGeometry(3.4, 16, 4), new THREE.MeshStandardMaterial({ color: 0xced4da, metalness: .7, roughness: .3 })); b.position.y = 14; g.add(b); const h = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 9, 6), toon(0x2b2238)); h.position.y = 2; g.add(h); const r = new THREE.Mesh(new THREE.TorusGeometry(2.4, .8, 6, 12), toon(col)); r.position.y = -4; g.add(r); }
  return g;
}
function findBone(root, n) { let b = null; root.traverse(o => { if (!b && o.isBone && o.name === n) b = o; }); return b; }
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _v = new THREE.Vector3();
function poseCurve(c, t) {
  if (c === 'swing') return t < .35 ? -t / .35 : t < .6 ? -1 + (t - .35) / .25 * 2 : 1 - (t - .6) / .4;
  if (c === 'throw') return t < .4 ? -t / .4 : t < .55 ? -1 + (t - .4) / .15 * 2 : 1 - (t - .55) / .45;
  return Math.sin(Math.min(1, t / .45) * Math.PI / 2) * (t > .7 ? Math.max(0, 1 - (t - .7) / .3) : 1);
}
// attach object to bone so that it sits at the given rig-local transform at bind time
function attach(rig, bone, obj, localMat) { rig.updateMatrixWorld(true); _m.copy(bone.matrixWorld).invert().multiply(rig.matrixWorld).multiply(localMat); obj.matrixAutoUpdate = true; _m.decompose(obj.position, obj.quaternion, obj.scale); bone.add(obj); }
function makeHero(k, ghost) {
  const C = HERO3D[k] || HERO3D.mike, M = HERO, ch = SkeletonUtils.clone(M.scene);
  const rig = new THREE.Group(); rig.scale.setScalar(M.scale); rig.position.y = M.yoff * M.scale; rig.add(ch);
  const grp = new THREE.Group(); grp.add(rig);
  const faces = [];
  ch.traverse(m => {
    if (!m.isMesh) return; m.frustumCulled = false; m.castShadow = !ghost;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    const nm = mats.map(mt => heroMat(mt, mt.name === 'hair_mat' ? C.hair : (mt.name === 'def_mat' || mt.name === 'nol_mat') ? C.cloth : null, ghost));
    m.material = nm.length === 1 ? nm[0] : nm;
    if (m.morphTargetDictionary) faces.push(m);
  });
  const xr = [];
  if (!ghost) { const outl = []; ch.traverse(m => { if (m.isSkinnedMesh) outl.push(m); }); for (const m of outl) { const o = new THREE.SkinnedMesh(m.geometry, OUT); o.bind(m.skeleton, m.bindMatrix); o.frustumCulled = false; if (m.morphTargetInfluences) o.morphTargetInfluences = m.morphTargetInfluences; m.parent.add(o);
    const x = new THREE.SkinnedMesh(m.geometry, XRAY[0]); x.bind(m.skeleton, m.bindMatrix); x.frustumCulled = false; x.renderOrder = 39; x.castShadow = false; if (m.morphTargetInfluences) x.morphTargetInfluences = m.morphTargetInfluences; m.parent.add(x); xr.push(x); } }
  for (const n of ['J_L_HeadRibbon_00', 'J_R_HeadRibbon_00']) { const b = findBone(ch, n); if (b) b.userData.hide = 1; }
  const hide = []; ch.traverse(b => { if (b.userData.hide) hide.push(b); });
  const mixer = new THREE.AnimationMixer(ch), act = {};
  for (const [n, c] of Object.entries(M.clips)) act[n] = mixer.clipAction(c);
  act.idle?.play(); mixer.update(0); hide.forEach(b => b.scale.setScalar(.01)); grp.updateMatrixWorld(true);
  const head = findBone(ch, 'Character1_Head'), hips = findBone(ch, 'Character1_Hips'), hand = findBone(ch, 'Character1_RightHand');
  const rigInv = new THREE.Matrix4().copy(rig.matrixWorld).invert();
  const loc = b => b.getWorldPosition(new THREE.Vector3()).applyMatrix4(rigInv);
  if (head) for (const sxn of [-1, 1]) {
    const E = Object.assign({}, EARS, C.ears), e = earMesh(E.kind, E.col, E.inner); if (ghost) e.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = .6; } });
    const p = loc(head).add(new THREE.Vector3(sxn * E.side, E.up, E.fwd));
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(E.lean, 0, -sxn * E.tilt, 'ZXY'));
    attach(rig, head, e, new THREE.Matrix4().compose(p, q, new THREE.Vector3(1, 1, 1)));
  }
  let tail = null;
  if (hips && C.tail) { tail = tailMesh(C.tail); const p = loc(hips).add(new THREE.Vector3(0, -6, -14)); const piv = new THREE.Group(); piv.add(tail); tail.rotation.x = -2.2; attach(rig, hips, piv, new THREE.Matrix4().compose(p, new THREE.Quaternion(), new THREE.Vector3(1, 1, 1))); tail = piv; }
  let weap = null;
  if (hand && C.weapon && !ghost) {
    weap = weaponMesh(C.weapon); const W2 = C.weapon, p = loc(hand); let q;
    if (W2.mode === 'extend') { const p0 = loc(hand.parent), d = p.clone().sub(p0).normalize(); q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); p.addScaledVector(d, -4); }
    else { q = new THREE.Quaternion().setFromEuler(new THREE.Euler(.15, 0, .12)); p.y -= 4; }
    attach(rig, hand, weap, new THREE.Matrix4().compose(p, q, new THREE.Vector3(1, 1, 1)));
  }
  const pose = C.atk.map(p => ({ ...p, bone: findBone(ch, p.b) })), spell = SPELL.map(p => ({ ...p, bone: findBone(ch, p.b) }));
  let smile = null; for (const f of faces) for (const [n, i] of Object.entries(f.morphTargetDictionary)) { const l = n.toLowerCase(); if (l.includes('eye_sml') || l.includes('mth_sml')) (smile = smile || []).push([f, i]); }
  scene.add(grp);
  grp.traverse(o => { if ((o.isMesh || o.isSkinnedMesh) && !xr.includes(o)) o.renderOrder = 40; });
  return { grp, rig, ch, mixer, act, cur: 'idle', yaw: 0, pose, spell, hide, tail, weap, smile, atkT: 0, spellT: 0, lx: null, ly: null, k, xr };
}
function heroAnim(I, n) { if (I.cur === n || !I.act[n]) return; const a = I.act[I.cur], b = I.act[n]; b.reset().play(); if (a) b.crossFadeFrom(a, .18, false); I.cur = n; }
const hlive = new Map();
// list: [{id, k, x, y, f, fl, atk (0..), spell (bool), moving, ghost, cheer}]
export function syncHeroes(list, dt) {
  if (!HERO) { preloadHero(); return false; }
  const seen = new Set(), now = performance.now() / 1000;
  for (const h of list) {
    seen.add(h.id); let I = hlive.get(h.id);
    if (I && I.k !== h.k) { drop(I.grp); I = null; }
    if (!I) { I = makeHero(h.k, h.ghost); hlive.set(h.id, I); }
    const gy = ground(h.x, h.y);
    if (I.xr && I.xrMine !== !!h.mine) { I.xrMine = !!h.mine; for (const x of I.xr) x.material = XRAY[h.mine ? 0 : 1]; }
    I.dnK = (I.dnK || 0) + ((h.dn ? 1 : 0) - (I.dnK || 0)) * Math.min(1, dt * 8);
    I.grp.position.set(2 * h.x, gy + I.dnK * .15, 2 * h.y); I.grp.rotation.x = -1.4 * I.dnK;
    let tyaw = null;
    if (I.lx != null) { const dx = h.x - I.lx, dy = h.y - I.ly, sp = Math.hypot(dx, dy) / Math.max(dt, 1e-3); I.sp = (I.sp || 0) * .8 + sp * .2; if (Math.hypot(dx, dy) > .002) tyaw = Math.atan2(dx, dy); }
    I.lx = h.x; I.ly = h.y;
    if (h.atk > 0 || tyaw == null) { const fy = h.f === 'up' ? Math.PI : h.f === 'right' ? (h.fl ? -Math.PI / 2 : Math.PI / 2) : 0; if (h.atk > 0 || !(I.sp > .3)) tyaw = tyaw == null || h.atk > 0 ? fy : tyaw; }
    let d = tyaw - I.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); I.yaw += d * Math.min(1, dt * 12); I.grp.rotation.y = I.yaw;
    const moving = h.moving || (I.sp || 0) > .5;
    heroAnim(I, h.cheer ? 'cheer' : moving ? ((I.sp || 0) > 1.4 ? 'run' : 'walk') : 'idle');
    const newAtk = h.atk > (I.pa || 0) + .01; I.pa = h.atk; // only on a fresh attack (atkT jumps up), never on a stale value
    if (newAtk && I.atkT <= 0) { I.atkT = .001; I.isSpell = !!h.spell; I.atkDur = h.spell ? .55 : .38; }
    I.mixer.update(dt);
    if (I.atkT > 0) { const t = I.atkT / I.atkDur; for (const p of (I.isSpell ? I.spell : I.pose)) if (p.bone) { const kk = poseCurve(p.c, t); _e.set(p.ax[0] * kk, p.ax[1] * kk, p.ax[2] * kk, 'XYZ'); p.bone.quaternion.multiply(_q.setFromEuler(_e)); } I.atkT += dt; if (I.atkT > I.atkDur) I.atkT = 0; }
    for (const b of I.hide) b.scale.setScalar(.01);
    if (I.tail) I.tail.rotation.z = Math.sin(now * 4 + h.id) * .25;
    if (I.smile) { const s = I.atkT > 0 && I.isSpell || h.cheer ? 1 : .35; for (const [f, i] of I.smile) f.morphTargetInfluences[i] += (s - f.morphTargetInfluences[i]) * Math.min(1, dt * 8); }
    if (I.weap && I.weap.userData.gem) I.weap.userData.gem.rotation.y = now * 2;
  }
  for (const [id, I] of hlive) if (!seen.has(id)) { drop(I.grp); hlive.delete(id); }
  return true;
}
export function heroesClear() { for (const I of hlive.values()) drop(I.grp); hlive.clear(); }
export function heroHandPos(id) { const I = hlive.get(id); if (!I || !I.weap) return null; const g = I.weap.userData.gem || I.weap; return g.getWorldPosition(new THREE.Vector3()); }
export function _ships() { return [...ships.values()].map(S => [S.kind, S.grp.children.length, S.grp.children[0] && S.grp.children[0].children.length, S.grp.children[0] && S.grp.children[0].type]); }
export function _troops() { return [crowd && Object.keys(crowd.types), tlv.size, [...tlv.values()].slice(0,2).map(C => [C.x.toFixed(1), C.y.toFixed(1), C.z.toFixed(1), C.anim])]; }
