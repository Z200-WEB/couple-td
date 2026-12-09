'use strict';
// ===== deterministic hex-island generator (shared by host & guest) =====
const STAGES = [
  { id: 0, n: 'みどりのしま', e: '🌿', seed: 11, N: 22, waves: 20, theme: 'grass', hp: .85, desc: 'はじめてのぼうけん。のどかな くさはらのしま' },
  { id: 1, n: 'こおりのしま', e: '❄️', seed: 27, N: 25, waves: 30, theme: 'snow', hp: 1.15, desc: 'ゆきとこおりのしま。そらのてきが おおい' },
  { id: 2, n: 'さばくのしま', e: '🏜️', seed: 43, N: 27, waves: 40, theme: 'desert', hp: 1.3, desc: 'ひろいさばく。みちが ながくて まよいやすい' },
  { id: 3, n: 'かざんのしま', e: '🌋', seed: 58, N: 28, waves: 50, theme: 'volcano', hp: 1.5, desc: 'マグマにかこまれた さいごのしま。ドラゴンがまつ' },
];
const THEMES = {
  grass: { grass: [[150, 214, 96], [70, 140, 62]], side: 0xffffff, water: 'sea', sky: 0x8fd3ff, fog: 0xbfe6ff, sun: 0xfff1d6, sunI: 2.6, amb: 0.9, hemiG: 0x5a7a3a, trees: ['trees_A_large', 'trees_B_large', 'trees_A_medium', 'trees_B_medium'], mtn: ['mountain_A_grass_trees', 'mountain_B_grass_trees', 'mountain_C_grass', 'hills_A_trees'], small: ['rock_single_A', 'rock_single_B', 'tree_single_A', 'tree_single_B', 'hill_single_A'], forests: 1, mtns: 1 },
  snow: { grass: [[245, 250, 255], [190, 210, 232]], side: 0xe8f0ff, water: 'ice', sky: 0xcfe6ff, fog: 0xe6f2ff, sun: 0xeef6ff, sunI: 2.3, amb: 1.05, hemiG: 0x8aa0c0, trees: ['trees_A_large', 'trees_A_medium', 'trees_A_small'], mtn: ['mountain_A', 'mountain_B', 'mountain_C', 'hills_B'], small: ['rock_single_C', 'rock_single_D', 'tree_single_A', 'hill_single_B'], forests: .8, mtns: 1.4 },
  desert: { grass: [[244, 214, 150], [205, 160, 96]], side: 0xffffff, water: 'sea', sky: 0xffe6b3, fog: 0xffeccc, sun: 0xffe2b0, sunI: 2.9, amb: .85, hemiG: 0x9a7a4a, trees: ['tree_single_B', 'trees_B_small'], mtn: ['mountain_A', 'mountain_B', 'hills_A', 'hills_C'], small: ['rock_single_A', 'rock_single_E', 'rock_single_B', 'hill_single_C'], forests: .35, mtns: 1.6 },
  volcano: { grass: [[156, 134, 122], [86, 70, 64]], side: 0xb0a0a0, water: 'lava', sky: 0x3a2238, fog: 0x5a3040, sun: 0xffc8a0, sunI: 2.7, amb: .8, hemiG: 0x401818, trees: ['trees_A_cut', 'trees_B_cut', 'tree_single_A_cut'], mtn: ['mountain_A', 'mountain_B', 'mountain_C'], small: ['rock_single_C', 'rock_single_D', 'rock_single_E'], forests: .5, mtns: 2 },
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
    H.set(key(q, r), { q, r, t: 'land', h: n > .55 ? 2 : n > .12 ? 1 : 0 });
  }
  const all = [...H.values()], land = () => all.filter(o => o.t === 'land');
  for (const o of land()) if (hd(o.q, o.r) <= 3) o.h = 1;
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
  for (let i = 0; i < Math.round(30 * area * T.forests); i++) blob(pick(cands), ri(2, 7), 'forest');
  for (let i = 0; i < Math.round(11 * area * T.mtns); i++) { const hi = cands.filter(o => o.h === 2 && o.t === 'land'); blob(pick(hi.length ? hi : cands), ri(1, 3), 'mtn'); }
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
  const put = (arr, m, x, y, z, rot = 0, s = 1) => arr.push([m, +x.toFixed(3), +y.toFixed(3), +z.toFixed(3), rot, s]);
  for (const o of all) {
    const [x, z] = wxz(o.q, o.r), top = o.h;
    if (o.t === 'forest') { put(decor, pick(T.trees), x, top, z, ri(0, 5) * 60, 1.55 + R() * .35); if (R() < .6) put(decor, pick(T.trees), x + R() * 1.2 - .6, top, z + R() * 1.2 - .6, ri(0, 5) * 60, 1.1 + R() * .4); }
    else if (o.t === 'mtn') put(decor, pick(T.mtn), x, top, z, ri(0, 5) * 60, 1.3 + R() * .3);
    else if (o.t === 'land' && R() < .08) put(decor, pick(T.small), x + R() * 1.1 - .55, top, z + R() * 1.1 - .55, ri(0, 5) * 60, 1.1);
    else if (o.t === 'water' && R() < .06 && T.water === 'sea' && nbrs(o).some(n => n.t !== 'water' && n.t !== 'sea')) put(decor, pick(['waterlily_A', 'waterlily_B', 'waterplant_A']), x + R() * .8 - .4, -.45, z + R() * .8 - .4, ri(0, 359), .8);
  }
  const ring = all.filter(o => hd(o.q, o.r) === 2).sort((A, B) => A.q - B.q || A.r - B.r);
  put(town, 'building_castle_blue', 0, 1, -.15, 0, 3);
  const TB = ['building_church_blue', 'building_home_A_blue', 'building_tavern_blue', 'building_home_B_blue', 'building_market_blue', 'building_windmill_blue', 'building_home_A_blue', 'building_blacksmith_blue', 'building_home_B_blue', 'building_well_blue', 'building_barracks_blue', 'building_tower_A_blue'];
  const TS = { building_market_blue: 1.6, building_barracks_blue: 1.6, building_well_blue: 2, building_tower_A_blue: 1.8, building_blacksmith_blue: 1.7 };
  ring.forEach((o, i) => { const [x, z] = wxz(o.q, o.r), n = TB[i % 12], face = Math.round(Math.atan2(-z, -x) * 180 / Math.PI + 90); put(town, n, x * 1.04, 1, z * 1.04, face, TS[n] || 2); if (i % 3 === 0) put(town, 'flag_blue', x * 1.2, 1, z * 1.2, 0, 1.6); });
  for (let i = 0; i < 9; i++) { const o = pick(all.filter(o => (o.t === 'water' || o.t === 'sea') && hd(o.q, o.r) <= N + 5)); const [x, z] = wxz(o.q, o.r); put(decor, pick(['cloud_big', 'cloud_small']), x, 3.2 + R(), z, ri(0, 359), 1.2); }
  // camera centring (same convention as the pre-rendered v5 maps)
  const PPU = 52, EL = 50 * Math.PI / 180, SN = Math.sin(EL), CS = Math.cos(EL);
  const BK = all.filter(o => hd(o.q, o.r) <= N + 1), xs = BK.map(o => wxz(o.q, o.r)[0]), zs = BK.map(o => wxz(o.q, o.r)[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2; let cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  const sv = zs.map(z => (z - cz) * SN), vtop = Math.min(...sv) - 2.4, vbot = Math.max(...sv) + 1.4;
  cz += (vtop + vbot) / 2 / SN; const vh = vbot - vtop, W_UNITS = Math.max(...xs) - Math.min(...xs) + 1;
  const hexes = all.filter(o => hd(o.q, o.r) <= N + 5).map(o => o.t === 'ramp' ? [o.q, o.r, o.h, o.t, [o.to.q, o.to.r]] : [o.q, o.r, o.h, o.t]);
  return { kind: 'hex', stage: st.id, theme: st.theme, N, WR, lh: 1, el: 50, ppu: PPU, w: W_UNITS * PPU, h: vh * PPU, cx, cz, cy: 0, hexes, portals: portals.map(p => [p.q, p.r]), decor, town };
}
if (typeof module !== 'undefined') module.exports = { genMap, STAGES, THEMES };
