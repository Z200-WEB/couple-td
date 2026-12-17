'use strict';
// ===== deterministic hex-island generator (shared by host & guest) =====
const STAGES = [
  { id: 0, n: 'みどりのしま', e: '🌿', seed: 11, N: 22, waves: 20, theme: 'grass', hp: .85, desc: 'はじめてのぼうけん。のどかな くさはらのしま' },
  { id: 1, n: 'こおりのしま', e: '❄️', seed: 27, N: 25, waves: 30, theme: 'snow', hp: 1.15, desc: 'ゆきとこおりのしま。そらのてきが おおい' },
  { id: 2, n: 'さばくのしま', e: '🏜️', seed: 43, N: 27, waves: 40, theme: 'desert', hp: 1.3, desc: 'ひろいさばく。みちが ながくて まよいやすい' },
  { id: 3, n: 'かざんのしま', e: '🌋', seed: 58, N: 28, waves: 50, theme: 'volcano', hp: 1.5, desc: 'マグマにかこまれた さいごのしま。ドラゴンがまつ' },
];
const THEMES = {
  grass: { grass: [[150, 214, 96], [70, 140, 62]], side: 0xffffff, water: 'sea', sky: 0x8fd3ff, fog: 0xbfe6ff, sun: 0xfff1d6, sunI: 2.6, amb: 0.9, hemiG: 0x5a7a3a, trees: ['trees_A_large', 'trees_B_large', 'trees_A_medium', 'trees_B_medium'], mtn: ['mountain_A_grass_trees', 'mountain_B_grass_trees', 'mountain_C_grass', 'hills_A_trees'], small: ['rock_single_A', 'rock_single_B', 'tree_single_A', 'tree_single_B', 'hill_single_A'], forests: 1, mtns: 1, nf: { tree: ['Tree_1_A', 'Tree_1_B', 'Tree_2_B', 'Tree_2_C', 'Tree_3_A', 'Tree_3_B', 'Tree_4_A', 'Tree_4_B', 'Tree_2_A'], bush: ['Bush_1_B', 'Bush_1_C', 'Bush_2_B', 'Bush_3_A', 'Bush_4_B', 'Bush_2_A', 'Bush_4_A'], grass: ['Grass_1_Bs', 'Grass_1_Cs', 'Grass_2_Bs', 'Grass_2_Cs', 'Grass_1_Ds'], grassP: .5, rock: ['Rock_1_A', 'Rock_1_B', 'Rock_1_C', 'Rock_2_B', 'Rock_2_C'], cliff: ['Rock_3_E', 'Rock_3_F', 'Rock_3_G', 'Rock_3_H', 'Rock_3_I'], big: ['Rock_1_H', 'Rock_1_I', 'Rock_2_D'] } },
  snow: { grass: [[245, 250, 255], [190, 210, 232]], side: 0xe8f0ff, water: 'ice', sky: 0xcfe6ff, fog: 0xe6f2ff, sun: 0xeef6ff, sunI: 2.3, amb: 1.05, hemiG: 0x8aa0c0, trees: ['trees_A_large', 'trees_A_medium', 'trees_A_small'], mtn: ['mountain_A', 'mountain_B', 'mountain_C', 'hills_B'], small: ['rock_single_C', 'rock_single_D', 'tree_single_A', 'hill_single_B'], forests: .8, mtns: 1.4, nf: { tree: ['Tree_4_A', 'Tree_4_B', 'Tree_2_A', 'Tree_2_B', 'Tree_Bare_2_A', 'Tree_Bare_2_B', 'Tree_4_A'], bush: ['Bush_2_A', 'Bush_2_B', 'Bush_4_A'], grass: ['Grass_2_As', 'Grass_2_Bs', 'Grass_1_As'], grassP: .18, rock: ['Rock_1_A', 'Rock_1_C', 'Rock_2_B', 'Rock_2_C'], cliff: ['Rock_3_E', 'Rock_3_G', 'Rock_3_I', 'Rock_3_J'], big: ['Rock_1_H', 'Rock_2_D', 'Rock_1_G'] } },
  desert: { grass: [[244, 214, 150], [205, 160, 96]], side: 0xffffff, water: 'sea', sky: 0xffe6b3, fog: 0xffeccc, sun: 0xffe2b0, sunI: 2.9, amb: .85, hemiG: 0x9a7a4a, trees: ['tree_single_B', 'trees_B_small'], mtn: ['mountain_A', 'mountain_B', 'hills_A', 'hills_C'], small: ['rock_single_A', 'rock_single_E', 'rock_single_B', 'hill_single_C'], forests: .35, mtns: 1.6, nf: { tree: ['Tree_Bare_1_A', 'Tree_Bare_1_B', 'Tree_Bare_2_A', 'Tree_3_A', 'Tree_Bare_2_B'], bush: ['Bush_1_A', 'Bush_1_B', 'Bush_4_A', 'Bush_3_A'], grass: ['Grass_2_As', 'Grass_1_As', 'Grass_2_Bs'], grassP: .16, rock: ['Rock_1_A', 'Rock_1_B', 'Rock_1_C', 'Rock_2_B', 'Rock_2_C', 'Rock_1_D'], cliff: ['Rock_3_E', 'Rock_3_F', 'Rock_3_H', 'Rock_3_K'], big: ['Rock_1_H', 'Rock_1_I', 'Rock_1_N', 'Rock_2_D'] } },
  volcano: { grass: [[156, 134, 122], [86, 70, 64]], side: 0xb0a0a0, water: 'lava', sky: 0x3a2238, fog: 0x5a3040, sun: 0xffc8a0, sunI: 2.7, amb: .8, hemiG: 0x401818, trees: ['trees_A_cut', 'trees_B_cut', 'tree_single_A_cut'], mtn: ['mountain_A', 'mountain_B', 'mountain_C'], small: ['rock_single_C', 'rock_single_D', 'rock_single_E'], forests: .5, mtns: 2, nf: { tree: ['Tree_Bare_1_A', 'Tree_Bare_1_B', 'Tree_Bare_1_C', 'Tree_Bare_2_A', 'Tree_Bare_2_B'], bush: ['Bush_1_A', 'Bush_4_A'], grass: ['Grass_1_As'], grassP: .06, rock: ['Rock_1_A', 'Rock_1_B', 'Rock_1_C', 'Rock_2_B', 'Rock_2_C', 'Rock_1_D', 'Rock_1_E'], cliff: ['Rock_3_G', 'Rock_3_H', 'Rock_3_I', 'Rock_3_K', 'Rock_3_L'], big: ['Rock_1_N', 'Rock_1_O', 'Rock_1_P', 'Rock_1_H'] } },
};
function genMap(stage) {
  const st = STAGES[stage] || STAGES[0], T = THEMES[st.theme];
  let a = st.seed >>> 0; const R = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const ri = (lo, hi) => lo + Math.floor(R() * (hi - lo + 1)), pick = arr => arr[Math.floor(R() * arr.length)];
  const N = st.N, WR = N + 7, S3 = Math.sqrt(3);
  const NB = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  const hd = (q, r) => (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2;
  const wxz = (q, r) => [2 * (q + r / 2), S3 * r];
  const key = (q, r) => q + ',' + r;
  const ph = Array.from({ length: 8 }, () => R() * 6.28);
  const noise = (x, z) => (Math.sin(x * .23 + ph[0]) * Math.cos(z * .21 + ph[1]) + .6 * Math.sin(x * .41 + z * .37 + ph[2]) + .4 * Math.cos(x * .13 - z * .47 + ph[3]) + .3 * Math.sin((x + z) * .7 + ph[4])) / 2.3;
  const H = new Map();
  for (let q = -WR; q <= WR; q++) for (let r = -WR; r <= WR; r++) {
    const d = hd(q, r); if (d > WR) continue;
    const [x, z] = wxz(q, r), an = Math.atan2(z, x);
    const edge = N - 1 + 1.3 * Math.sin(an * 3 + ph[5]) * .6 + .8 * Math.sin(an * 5 + ph[6]) * .5;
    if (d > edge && d > 6) { H.set(key(q, r), { q, r, t: d <= N + 3 ? 'water' : 'sea', h: -1 }); continue; }
    const n = noise(x, z);
    H.set(key(q, r), { q, r, t: 'land', h: 0 }); // flat island (v28): the fight is about walls, not cliffs
  }
  const all = [...H.values()], land = () => all.filter(o => o.t === 'land');
  
  const portals = [];
  for (const [dq, dr] of [[2, -1], [1, -2], [-1, -1], [-2, 1], [-1, 2], [1, 1]]) {
    let best = null;
    for (let s = 1; s <= WR; s++) { const o = H.get(key(Math.round(dq * s / 1.732), Math.round(dr * s / 1.732))); if (o && o.t === 'land') best = o; }
    portals.push(best);
  }
  for (const p of portals) { for (const o of land()) if (hd(o.q - p.q, o.r - p.r) <= 1) o.h = 0; p.t = 'portal'; }
  const nearP = o => Math.min(...portals.map(p => hd(o.q - p.q, o.r - p.r)));
  const blob = (c, size, kind) => {
    const todo = [c]; let n = 0;
    while (todo.length && n < size) {
      const o = todo.splice(Math.floor(R() * todo.length), 1)[0];
      if (!o || o.t !== 'land' || hd(o.q, o.r) <= 4 || nearP(o) <= 2) continue;
      o.t = kind; n++;
      for (const [dq, dr] of NB) todo.push(H.get(key(o.q + dq, o.r + dr)));
    }
  };
  const cands = land().filter(o => hd(o.q, o.r) >= 4 && hd(o.q, o.r) <= N - 1);
  const area = (N / 16) ** 2 * .9;
  // a few big groves near the coast, open meadows in the middle for building
  const outer = cands.filter(o => hd(o.q, o.r) >= N * .5);
  for (let i = 0; i < Math.round(8 * area * T.forests); i++) blob(pick(outer.length ? outer : cands), ri(6, 13), 'forest');
  for (const o of land()) if (hd(o.q, o.r) <= 2) o.t = 'goal';
  // connectivity via ramps
  const PASS = { land: 1, portal: 1, goal: 1, ramp: 1 };
  const nbrs = o => NB.map(([dq, dr]) => H.get(key(o.q + dq, o.r + dr))).filter(Boolean);
  const canmove = (A, B) => { if (!PASS[A.t] || !PASS[B.t]) return false; const dh = B.h - A.h; if (!dh) return true; if (Math.abs(dh) !== 1) return false; const lo = dh > 0 ? A : B, hi = dh > 0 ? B : A; return lo.t === 'ramp' && lo.to === hi; };
  const reach = () => { const goal = all.filter(o => o.t === 'goal'), seen = new Set(goal), q = [...goal]; while (q.length) { const k = q.pop(); for (const n of nbrs(k)) if (!seen.has(n) && canmove(n, k)) { seen.add(n); q.push(n); } } return seen; };
  for (let it = 0; it < 400; it++) {
    const seen = reach(), bad = all.filter(o => (o.t === 'land' || o.t === 'portal') && !seen.has(o));
    if (!bad.length) break;
    for (let i = bad.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [bad[i], bad[j]] = [bad[j], bad[i]]; }
    let done = false;
    for (const k of bad) {
      for (const n of nbrs(k)) {
        if (seen.has(n) && PASS[n.t] && Math.abs(n.h - k.h) === 1) { const lo = k.h < n.h ? k : n, hi = lo === k ? n : k; if (lo.t === 'land') { lo.t = 'ramp'; lo.to = hi; done = true; break; } }
      }
      if (done) break;
    }
    if (!done) { const k = bad[0], ns = nbrs(k).filter(n => seen.has(n) && PASS[n.t]); if (ns.length) k.h = ns[0].h; else k.t = 'forest'; }
  }
  { const seen = reach(); for (const o of all) if ((o.t === 'land' || o.t === 'portal') && !seen.has(o)) o.t = 'forest'; }
  for (const o of all) if (o.t === 'land' && R() < .06) { const ups = nbrs(o).filter(n => (n.t === 'land' || n.t === 'goal') && n.h === o.h + 1); if (ups.length) { o.t = 'ramp'; o.to = pick(ups); } }
  // decor
  const decor = [], town = [];
  const THIN = /tree|Tree|Bush|Rock|rock|Grass|stump|log|mushroom|Mushroom|Fern|stone_large|cactus|hill_single/, thin = (m, x, z) => { const h = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return h - Math.floor(h) > .45; }; // v106: about half the trees/rocks/bushes are skipped (position hash, so the RNG sequence and the map stay the same)
  const put = (arr, m, x, y, z, rot = 0, s = 1) => { if (arr === decor && y > -2 && THIN.test(m) && thin(m, x, z)) return; arr.push([m, +x.toFixed(3), +y.toFixed(3), +z.toFixed(3), rot, s]); };
  for (const o of all) {
    const [x, z] = wxz(o.q, o.r), top = o.h;
    const F = T.nf, nf = a => 'nf_' + pick(a), edge = (n, d) => { const [nx, nz] = wxz(n.q, n.r); return [x + (nx - x) * d, z + (nz - z) * d]; };
    if (o.t === 'forest') {
      if (R() < .25) put(decor, pick(T.trees), x, top, z, ri(0, 5) * 60, 2 + R() * .4);
      const k = 2 + (R() < .55 ? 1 : 0);
      for (let i = 0; i < k; i++) { const a = R() * 6.28, r = i ? .35 + R() * .45 : R() * .25; put(decor, nf(F.tree), x + Math.cos(a) * r, top, z + Math.sin(a) * r, ri(0, 359), (i ? .5 : .68) + R() * .16); }
      if (R() < .7) { const a = R() * 6.28; put(decor, nf(F.bush), x + Math.cos(a) * .7, top, z + Math.sin(a) * .7, ri(0, 359), .5 + R() * .3); }
    }
    else if (o.t === 'mtn') { const k = 1 + ri(0, 2); for (let i = 0; i < k; i++) { const a = R() * 6.28, r = R() * .6; put(decor, nf(R() < .75 ? F.tree : F.big), x + Math.cos(a) * r, top + 2, z + Math.sin(a) * r, ri(0, 359), .5 + R() * .15); } if (R() < .35) { const a = R() * 6.28; put(decor, nf(F.big), x + Math.cos(a) * 1.1, top, z + Math.sin(a) * 1.1, ri(0, 359), .32 + R() * .12); } }
    else if (o.t === 'land') {
      if (R() < .025) put(decor, pick(T.small), x + R() * 1.1 - .55, top, z + R() * 1.1 - .55, ri(0, 5) * 60, 1.1);
      if (R() < F.grassP * .28) { const k = 1 + ri(0, 1); for (let i = 0; i < k; i++) put(decor, nf(F.grass), x + R() * 1.5 - .75, top, z + R() * 1.5 - .75, ri(0, 359), .32 + R() * .18); }
      for (const n of nbrs(o)) {
        if ((n.t === 'water' || n.t === 'sea') && R() < .05) { const [ex, ez] = edge(n, .78); put(decor, nf(F.cliff), ex, top - .1, ez, ri(0, 359), .32 + R() * .2); }
        else if ((n.t === 'forest' || n.t === 'mtn') && R() < .12) { const [ex, ez] = edge(n, .62); put(decor, nf(R() < .6 ? F.bush : F.rock), ex, top, ez, ri(0, 359), .3 + R() * .15); }
        else if (n.t === 'land' && n.h < o.h && R() < .1) { const [ex, ez] = edge(n, .72); put(decor, nf(F.rock), ex, top, ez, ri(0, 359), .3 + R() * .2); }
      }
    }
    else if (o.t === 'water' && R() < .06 && T.water === 'sea' && nbrs(o).some(n => n.t !== 'water' && n.t !== 'sea')) put(decor, pick(['waterlily_A', 'waterlily_B', 'waterplant_A']), x + R() * .8 - .4, -1.45, z + R() * .8 - .4, ri(0, 359), .8);
  }
  // second nature layer: Kenney Nature Kit + Quaternius MegaKit (CC0)
  const KN = {
    grass: { groves: [['kn_tree_default_fall', 'kn_tree_oak_fall', 'kn_tree_detailed_fall', 'kn_tree_fat_fall', 'kn_tree_tall_fall'], ['kn_tree_default_pink', 'kn_tree_oak_pink', 'kn_tree_detailed_pink', 'kn_tree_fat_pink'], ['kn_tree_default', 'kn_tree_oak', 'kn_tree_detailed', 'kn_tree_fat']], grove: .34, flowers: .1, stack: ['kn_rock_tallA', 'kn_rock_tallB', 'kn_rock_tallC', 'kn_rock_tallG'], ruins: ['kn_statue_column', 'kn_statue_columnDamaged', 'kn_statue_ring', 'kn_statue_head', 'kn_statue_block'], ruinP: .012, misc: ['kn_stump_round', 'kn_stump_old', 'kn_log', 'kn_log_large', 'kn_mushroom_redGroup', 'kn_mushroom_tanGroup', 'qm_Mushroom_Laetiporus', 'qm_Fern_1'], lily: 1 },
    snow: { groves: [['kn_tree_pineRoundA', 'kn_tree_pineRoundC', 'kn_tree_pineRoundE', 'kn_tree_pineTallA', 'kn_tree_pineTallC', 'kn_tree_pineSmallA']], grove: .5, flowers: 0, stack: ['kn_stone_tallA', 'kn_stone_tallB', 'kn_stone_tallC'], ruins: ['kn_statue_column', 'kn_statue_obelisk', 'kn_statue_columnDamaged'], ruinP: .006, misc: ['kn_stump_round', 'kn_log', 'kn_stone_largeA'] },
    desert: { groves: [['kn_tree_palmTall', 'kn_tree_palmBend', 'kn_tree_palmShort', 'kn_cactus_tall']], grove: .55, flowers: .015, stack: ['kn_rock_tallA', 'kn_rock_tallB', 'kn_rock_tallE', 'kn_rock_tallG'], ruins: ['kn_statue_obelisk', 'kn_statue_column', 'kn_statue_columnDamaged', 'kn_statue_head', 'kn_statue_block'], ruinP: .025, misc: ['kn_cactus_tall', 'kn_cactus_short', 'kn_cactus_short', 'kn_rock_largeA', 'kn_rock_largeC'] },
    volcano: { groves: [], grove: 0, flowers: 0, stack: ['kn_stone_tallA', 'kn_stone_tallB', 'kn_stone_tallC', 'kn_stone_tallE'], ruins: ['kn_statue_head', 'kn_statue_columnDamaged', 'kn_statue_ring'], ruinP: .012, misc: ['kn_stone_largeA', 'kn_stone_largeC', 'kn_log'] },
  }[st.theme] || null;
  if (KN) for (const o of all) {
    const [x, z] = wxz(o.q, o.r), top = o.h;
    if (o.t === 'forest' && KN.groves.length && R() < KN.grove) { const g = pick(KN.groves), k = 1 + ri(0, 1); for (let i = 0; i < k; i++) { const a = R() * 6.28, r = .3 + R() * .5; put(decor, pick(g), x + Math.cos(a) * r, top, z + Math.sin(a) * r, ri(0, 359), 2.6 + R() * .9); } }
    else if (o.t === 'land') {
      if (R() < KN.flowers) { const fl = R() < .3 ? null : pick(['red', 'yellow', 'purple']); const k = 3 + ri(0, 3); const cx = x + R() * .8 - .4, cz = z + R() * .8 - .4; for (let i = 0; i < k; i++) put(decor, fl ? 'kn_flower_' + fl + pick(['A', 'B', 'C']) : pick(['qm_Flower_3_Group', 'qm_Flower_4_Group', 'qm_Bush_Common_Flowers']), cx + R() * .7 - .35, top, cz + R() * .7 - .35, ri(0, 359), fl ? 1.5 + R() * .5 : .22 + R() * .08); }
      if (R() < .012) { const m = pick(KN.misc); put(decor, m, x + R() * 1.2 - .6, top, z + R() * 1.2 - .6, ri(0, 359), /^qm_/.test(m) ? .35 : 1.6 + R() * .5); }
      if (R() < KN.ruinP && nbrs(o).some(n => n.t === 'mtn' || n.t === 'forest')) { const n = nbrs(o).find(n => n.t === 'mtn' || n.t === 'forest'), [nx, nz] = wxz(n.q, n.r); put(decor, pick(KN.ruins), x + (nx - x) * .55, top, z + (nz - z) * .55, ri(0, 359), 1.6 + R() * .4); }
    }
    else if ((o.t === 'water' || o.t === 'sea') && hd(o.q, o.r) <= N + 3 && nbrs(o).some(n => n.t !== 'water' && n.t !== 'sea')) {
      if (R() < .07) put(decor, pick(KN.stack), x + R() * .8 - .4, -2.3, z + R() * .8 - .4, ri(0, 359), 2.2 + R() * 1.2);
      else if (KN.lily && R() < .05) put(decor, 'kn_lily_large', x + R() * .8 - .4, -1.4, z + R() * .8 - .4, ri(0, 359), 1.6);
    }
  }
  // sea scenery: islets, lighthouse, boats + waterfalls on high coast
  const falls = [];
  {
    const W0 = -2.8, rimR = N * 2 * .93, isl = st.theme === 'snow' ? 'kn_stone_tall' : st.theme === 'volcano' ? 'kn_stone_tall' : 'kn_rock_tall';
    const topSet = st.theme === 'grass' ? T.nf.tree.map(t => 'nf_' + t) : st.theme === 'snow' ? ['kn_tree_pineRoundA', 'kn_tree_pineTallA', 'kn_tree_pineRoundC'] : st.theme === 'desert' ? ['kn_tree_palmTall', 'kn_tree_palmBend', 'kn_tree_palmShort'] : ['nf_Tree_Bare_1_A', 'nf_Tree_Bare_2_A', 'nf_Tree_Bare_1_B'];
    const nIs = 9 + ri(0, 3);
    for (let k = 0; k < nIs; k++) {
      const a = k / nIs * Math.PI * 2 + R() * .4, d = rimR + 7 + R() * 9, x = Math.cos(a) * d, z = Math.sin(a) * d, big = k === 0 ? 5.5 : 2.6 + R() * 2.6;
      const v = R() < .5 ? ['A', 1] : ['B', .88]; put(decor, isl + v[0], x, W0, z, ri(0, 359), big);
      const top = W0 + big * v[1];
      if (k === 0) put(decor, 'building_tower_A_blue', x, top - .05, z, ri(0, 5) * 60, 1.9);
      else { const nt = 1 + ri(0, 2); for (let i = 0; i < nt; i++) { const aa = R() * 6.28, rr = R() * big * .18; const m = pick(topSet); put(decor, m, x + Math.cos(aa) * rr, top - .05, z + Math.sin(aa) * rr, ri(0, 359), /^nf_/.test(m) ? .3 + R() * .12 : 1.6 + R() * .6); } }
      if (R() < .5) { const aa = R() * 6.28; put(decor, isl + pick(['C', 'E']), x + Math.cos(aa) * big * .45, W0, z + Math.sin(aa) * big * .45, ri(0, 359), big * .5); }
    }
    if (T.water === 'sea') for (let k = 0; k < 6; k++) { const a = R() * 6.28, d = rimR + 2.5 + R() * 4; put(decor, 'kn_canoe', Math.cos(a) * d, -1.47, Math.sin(a) * d, ri(0, 359), 2.4); }
    if (T.water !== 'lava') {
      const sw = o => nbrs(o).filter(n => (n.t === 'water' || n.t === 'sea') && n.r > o.r), cands = all.filter(o => (o.t === 'land' || o.t === 'forest') && o.h >= 1 && hd(o.q, o.r) >= N - 3 && sw(o).length);
      for (let k = 0; k < 3 && cands.length; k++) { const o = cands.splice(ri(0, cands.length - 1), 1)[0], n = sw(o)[0], [x, z] = wxz(o.q, o.r), [nx, nz] = wxz(n.q, n.r); falls.push([+(x + (nx - x) * .5).toFixed(2), o.h, +(z + (nz - z) * .5).toFixed(2), +Math.atan2(nx - x, nz - z).toFixed(3)]); }
    }
  }
  const ring = all.filter(o => hd(o.q, o.r) === 2).sort((A, B) => A.q - B.q || A.r - B.r);
  put(town, 'building_castle_blue', 0, 0, -.15, 0, 3.6);
  const TB = ['building_church_blue', 'building_home_A_blue', 'building_tavern_blue', 'building_home_B_blue', 'building_market_blue', 'building_windmill_blue', 'building_home_A_blue', 'building_blacksmith_blue', 'building_home_B_blue', 'building_well_blue', 'building_barracks_blue', 'building_tower_A_blue'];
  const TS = { building_market_blue: 1.6, building_barracks_blue: 1.6, building_well_blue: 2, building_tower_A_blue: 1.8, building_blacksmith_blue: 1.7 };
  ring.forEach((o, i) => { const [x, z] = wxz(o.q, o.r), n = TB[i % 12], face = Math.round(Math.atan2(-z, -x) * 180 / Math.PI + 90); put(town, n, x * 1.1, 0, z * 1.1, face, (TS[n] || 2) * 1.4); if (i % 3 === 0) put(town, 'flag_blue', x * 1.25, 0, z * 1.25, 0, 2.2); });
  for (let i = 0; i < 9; i++) { const o = pick(all.filter(o => (o.t === 'water' || o.t === 'sea') && hd(o.q, o.r) <= N + 5)); const [x, z] = wxz(o.q, o.r); put(decor, pick(['cloud_big', 'cloud_small']), x, 3.2 + R(), z, ri(0, 359), 1.2); }
  // camera centring (same convention as the pre-rendered v5 maps)
  const PPU = 52, EL = 50 * Math.PI / 180, SN = Math.sin(EL), CS = Math.cos(EL);
  const BK = all.filter(o => hd(o.q, o.r) <= N + 1), xs = BK.map(o => wxz(o.q, o.r)[0]), zs = BK.map(o => wxz(o.q, o.r)[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2; let cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  const sv = zs.map(z => (z - cz) * SN), vtop = Math.min(...sv) - 2.4, vbot = Math.max(...sv) + 1.4;
  cz += (vtop + vbot) / 2 / SN; const vh = vbot - vtop, W_UNITS = Math.max(...xs) - Math.min(...xs) + 1;
  const hexes = all.filter(o => hd(o.q, o.r) <= N + 5).map(o => o.t === 'ramp' ? [o.q, o.r, o.h, o.t, [o.to.q, o.to.r]] : [o.q, o.r, o.h, o.t]);
  return { kind: 'hex', stage: st.id, theme: st.theme, N, WR, lh: 1, el: 50, ppu: PPU, w: W_UNITS * PPU, h: vh * PPU, cx, cz, cy: 0, hexes, portals: portals.map(p => [p.q, p.r]), decor, town, falls };
}
if (typeof module !== 'undefined') module.exports = { genMap, STAGES, THEMES };
