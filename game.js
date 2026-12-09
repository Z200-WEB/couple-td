'use strict';
// ============ おうちをまもろう — co-op hero tower defense (Phaser 4 + PeerJS) ============
const $ = id => document.getElementById(id);
const rnd = n => Math.floor(Math.random() * n);
const PRE = 'ctd2-v1-';
const V = "?v=4";
let MF = null, MAP = null, CW = 48, CH = 36.77, OFFY = 0, MAPW = 432, MAPH = 1786;

// ---------------- data ----------------
const HEROES = {
  mike: { n: 'ミケ', e: '🐱', role: 'ほしのまほうつかい', desc: 'とおくから ほしをうつ', atk: { d: 13, r: 3.4, rt: .55 }, sp: [
    { n: 'メテオ', e: '☄️', lv: 2, cd: 14, k: 'nuke', r: 1.6, d: 180, col: 0xff9f43 },
    { n: 'スターシャワー', e: '✨', lv: 4, cd: 20, k: 'rain', r: 2.4, c: 14, d: 70, col: 0xffe066 },
    { n: 'にじレーザー', e: '🌈', lv: 6, cd: 18, k: 'beam', len: 7, w: .9, d: 280, col: 0xff8cc6 },
    { n: 'ブラックホール', e: '🌀', lv: 8, cd: 30, k: 'pull', r: 2.4, d: 420, col: 0x9b7bff },
    { n: 'スーパーノヴァ', e: '🌟', lv: 10, cd: 60, k: 'global', d: 900, col: 0xfff3bf }] },
  shiro: { n: 'シロ', e: '🦊', role: 'こおりのきつね', desc: 'てきをおそくする', atk: { d: 9, r: 3.2, rt: .5, slow: .35 }, sp: [
    { n: 'つららおとし', e: '🧊', lv: 2, cd: 12, k: 'rain', r: 1.8, c: 8, d: 80, col: 0x9fe8ff, slow: .5 },
    { n: 'フリーズ', e: '❄️', lv: 4, cd: 22, k: 'freeze', r: 3, t: 3, d: 60, col: 0x74c0fc },
    { n: 'ブリザード', e: '🌨️', lv: 6, cd: 24, k: 'zone', r: 2.6, t: 6, dps: 70, slow: .55, col: 0xd0ebff },
    { n: 'ひょうちゅう', e: '🏔️', lv: 8, cd: 26, k: 'nuke', r: 1.8, d: 520, stun: 1.5, col: 0x4dabf7 },
    { n: 'ぜったいれいど', e: '💠', lv: 10, cd: 60, k: 'freeze', r: 0, t: 4, d: 520, col: 0xe7f5ff }] },
  momo: { n: 'モモ', e: '🐰', role: 'いやしのうさぎ', desc: 'おしろをまもって なかまをつよく', atk: { d: 10, r: 3.2, rt: .45 }, sp: [
    { n: 'ヒール', e: '💖', lv: 2, cd: 30, k: 'heal', c: 3, col: 0xff8cc6 },
    { n: 'バリア', e: '🛡️', lv: 4, cd: 40, k: 'shield', t: 8, col: 0xa5d8ff },
    { n: 'おうえん', e: '🎵', lv: 6, cd: 32, k: 'buff', t: 10, col: 0xffd43b },
    { n: 'はなふぶき', e: '🌸', lv: 8, cd: 24, k: 'rain', r: 3, c: 20, d: 80, col: 0xffa8c8 },
    { n: 'てんしのしゅくふく', e: '👼', lv: 10, cd: 75, k: 'global', d: 650, heal: 5, col: 0xfff0f6 }] },
  kuro: { n: 'クロ', e: '🐈‍⬛', role: 'かげのにんじゃ', desc: 'はやわざで 2たいずつ', atk: { d: 7, r: 3, rt: .3, multi: 2 }, sp: [
    { n: 'しゅりけんらんぶ', e: '🌀', lv: 2, cd: 10, k: 'nuke', self: 1, r: 2, d: 130, col: 0xced4da },
    { n: 'かげぶんしん', e: '👥', lv: 4, cd: 30, k: 'clone', t: 12, col: 0x7048e8 },
    { n: 'らいとん', e: '⚡', lv: 6, cd: 18, k: 'chain', c: 8, d: 210, col: 0xffe066 },
    { n: 'かとん', e: '🔥', lv: 8, cd: 22, k: 'beam', len: 8, w: 1, d: 360, burn: 30, col: 0xff6b3d },
    { n: 'かげぬい', e: '🌑', lv: 10, cd: 60, k: 'freeze', r: 0, t: 4, d: 420, col: 0x7048e8 }] },
  taro: { n: 'モカ', e: '🐻', role: 'くまのきし', desc: 'ちかくのてきを まとめてきる', atk: { d: 28, r: 1.4, rt: .7, splash: 1.1 }, sp: [
    { n: 'かいてんぎり', e: '⚔️', lv: 2, cd: 8, k: 'nuke', self: 1, r: 1.9, d: 170, col: 0xffffff },
    { n: 'ウォークライ', e: '📣', lv: 4, cd: 30, k: 'buff', t: 10, col: 0xff922b },
    { n: 'アースクエイク', e: '🌋', lv: 6, cd: 20, k: 'nuke', self: 1, r: 3, d: 230, stun: 2, col: 0xc0895e },
    { n: 'つるぎのあめ', e: '🗡️', lv: 8, cd: 24, k: 'rain', r: 2.6, c: 16, d: 120, col: 0xe9ecef },
    { n: 'りゅうざん', e: '🐉', lv: 10, cd: 50, k: 'beam', len: 10, w: 1.4, d: 1300, col: 0xffd43b }] },
  shino: { n: 'シノ', e: '🐺', role: 'ほのおのおおかみ', desc: 'もえるひのたま', atk: { d: 15, r: 3.6, rt: .8, burn: 6 }, sp: [
    { n: 'ファイアボール', e: '🔥', lv: 2, cd: 9, k: 'nuke', r: 1.3, d: 150, burn: 20, col: 0xff922b },
    { n: 'ひばしら', e: '🕯️', lv: 4, cd: 20, k: 'zone', r: 1.6, t: 5, dps: 95, col: 0xff6b3d },
    { n: 'コウモリのむれ', e: '🦇', lv: 6, cd: 22, k: 'rain', r: 3, c: 24, d: 50, col: 0x9b7bff },
    { n: 'インフェルノ', e: '🌋', lv: 8, cd: 32, k: 'zone', r: 3, t: 6, dps: 160, col: 0xff4d4d },
    { n: 'フェニックス', e: '🐦‍🔥', lv: 10, cd: 60, k: 'beam', len: 12, w: 1.6, d: 1500, burn: 60, col: 0xffa94d }] },
};
const HKEYS = Object.keys(HEROES);
const LOVE = { n: 'ラブパワー', e: '💞' };

const TW = [
  { n: 'アローやぐら', cost: 50, r: 2.8, d: 9, rt: .55, air: 1, arrow: 1, col: 0xffd8a8, desc: 'はやうち・1たいずつ', b: ['3れんや', 'つらぬきや（よろいOK）'] },
  { n: 'たいほう', cost: 100, r: 2.5, d: 20, rt: 1.6, splash: .9, col: 0x495057, desc: 'まとめてドカン · そらはだめ', b: ['れんしゃ（2ばいはやい）', 'おおだま（ひろい）'] },
  { n: 'カタパルト', cost: 140, r: 4.6, d: 46, rt: 2.6, strong: 1, splash: .5, col: 0x8d6e63, desc: 'とおくまで · ボスにきく', b: ['スナイパー（とおく）', 'ばくだん（ひろい）'] },
  { n: 'ガトリング', cost: 80, r: 2.3, d: 4, rt: .18, air: 1, col: 0xced4da, desc: 'ものすごい はやうち', b: ['ダブル（2たい）', 'ほのおだん（もやす）'] },
  { n: 'こおりのとう', cost: 70, r: 2.3, d: 3, rt: .9, air: 1, slow: .4, col: 0x74c0fc, desc: 'てきをおそくする', b: ['こおりづけ（もっとおそく）', 'ふぶき（ぜんぶ）'] },
  { n: 'いかずちのとう', cost: 110, r: 2.5, d: 11, rt: 1.2, air: 1, chain: 3, col: 0xffe066, desc: 'つぎつぎ とびうつる', b: ['10れんさ', 'あらし（2ばいはやい）'] },
  { n: 'ほのおのとう', cost: 100, r: 1.9, d: 3, rt: 1, burn: 7, splash: .6, col: 0xff6b6b, desc: 'もやしつづける · そらはだめ', b: ['かざん（2ばい）', 'ドラゴン（そらOK）'] },
  { n: 'きんこう', cost: 120, gold: 25, col: 0xffd43b, desc: 'Waveごとに コインがでる', b: ['ぎんこう（りそく）', 'ふくぶくろ（ランダム）'] },
  { n: 'はたのとう', cost: 120, r: 1.6, buff: .3, col: 0xd0bfff, desc: 'まわりのタワーを はやくする', b: ['しんぐん（もっとはやく）', 'いやし（❤️かいふく）'] },
  { n: 'ねむりのとう', cost: 90, r: 2.3, d: 2, rt: 3, air: 1, sleep: 1.5, col: 0xb197fc, desc: 'てきを ねむらせる', b: ['ねむりのわ（ぜんぶ）', 'ながれぼし（つよい）'] },
];
const EN = {
  blob: { hp: 30, sp: 1.6, g: 4, w: [1, 12] }, pblob: { hp: 20, sp: 2.6, g: 5, w: [3, 18] }, mush: { hp: 45, sp: 1.4, g: 5, w: [4, 20] },
  spiky: { hp: 60, sp: 1.3, g: 7, armor: 1, w: [6, 28] }, mush2: { hp: 120, sp: 1, g: 10, w: [7, 30] }, ghost: { hp: 40, sp: 1.7, g: 7, fly: 1, w: [8, 30] },
  cact: { hp: 160, sp: .9, g: 12, armor: 1, w: [11, 36] }, orc: { hp: 110, sp: 1.3, g: 10, w: [14, 50] }, tribal: { hp: 70, sp: 2.3, g: 9, w: [16, 50] },
  bee: { hp: 50, sp: 2.5, g: 9, fly: 1, w: [17, 45] }, fish: { hp: 140, sp: 1.1, g: 12, w: [21, 50] }, alien: { hp: 90, sp: 1.8, g: 10, w: [22, 50] },
  orc2: { hp: 220, sp: 1, g: 16, armor: 1, w: [26, 50] }, ninja: { hp: 90, sp: 2.8, g: 12, w: [27, 50] }, hywirl: { hp: 80, sp: 2, g: 11, fly: 1, w: [28, 50] },
  squid: { hp: 120, sp: 1.5, g: 12, fly: 1, w: [31, 50] }, ghost2: { hp: 150, sp: 1.6, g: 14, fly: 1, w: [33, 50] }, bee2: { hp: 180, sp: 2, g: 16, fly: 1, armor: 1, w: [41, 50] },
  frog: { hp: 450, sp: 1, g: 60, boss: 1, lk: 3 }, monk: { hp: 450, sp: 1.1, g: 80, boss: 1, lk: 3 }, demon: { hp: 450, sp: 1, g: 100, boss: 1, lk: 4 },
  birb: { hp: 450, sp: 1.2, g: 120, boss: 1, lk: 4 }, gole: { hp: 450, sp: 1, g: 150, boss: 1, lk: 5, fly: 1 },
  king: { hp: 4000, sp: .8, g: 250, boss: 2, lk: 5, fixed: 1, split: 'mush' }, yeti: { hp: 9000, sp: .8, g: 350, boss: 2, lk: 6, fixed: 1, armor: 1 },
  glub: { hp: 16000, sp: .8, g: 450, boss: 2, lk: 10, fixed: 1, fly: 1 }, bdemon: { hp: 28000, sp: .8, g: 600, boss: 2, lk: 12, fixed: 1, armor: 1 },
  dragon: { hp: 50000, sp: .75, g: 0, boss: 2, lk: 20, fixed: 1, fly: 1, phases: 1 },
};
const BOSS = ['king', 'yeti', 'glub', 'bdemon', 'dragon'], MINI = ['frog', 'monk', 'demon', 'birb', 'gole'];
const EMOS = ['😘', '❤️', '🥰', '😂', '😮', '😡', '👍', '🙏'];
const MAXW = 50;
let HPK = 1.0, BOSSK = .45, SPK = 1;
const DIFF = { e: { n: 'やさしい', hp: .75, cnt: .85, lk: .7 }, n: { n: 'ふつう', hp: 1.0, cnt: 1.1, lk: 1 }, h: { n: 'むずかしい', hp: 1.85, cnt: 1.4, lk: 1.3 } };
let diffKey = localStorage.getItem('ctd3-diff') || 'n';
const D = () => DIFF[(S && S.diff) || diffKey] || DIFF.n;
const hpMul = w => HPK * D().hp * (1 + .12 * (w - 1) + .008 * (w - 1) * (w - 1));
const upCost = tw => Math.round(TW[tw.t].cost * .75 * tw.lv);
const xpNeed = lv => Math.round(30 * Math.pow(lv, 1.55));

// ---------------- map / geometry (logic units = cells) ----------------
let PATH = null, PATHS = [], blocked = new Set(), pathCells = new Set();
function buildPath() {
  const pts = MAP.path.map(([c, r]) => ({ x: c + .5, y: r }));
  const seg = []; let len = 0;
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = Math.hypot(b.x - a.x, b.y - a.y); seg.push({ a, b, l, s: len }); len += l; }
  PATH = { pts, seg, len };
  PATHS = (MAP.paths || [MAP.path]).map(wp => { const p = wp.map(([c, r]) => ({ x: c + .5, y: r })), sg = []; let L = 0; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], l = Math.hypot(b.x - a.x, b.y - a.y); sg.push({ a, b, l, s: L }); L += l; } return { pts: p, seg: sg, len: L }; });
  pathCells = new Set(MAP.cells.map(([c, r]) => c + ',' + r));
  blocked = new Set(MAP.blocked.map(([c, r]) => c + ',' + r));
  const [hx, hy] = MAP.house; for (let dx = -1; dx <= 1; dx++) for (let dy = 0; dy <= 2; dy++) blocked.add((hx + dx) + ',' + (hy + dy));
}
function posAt(d, ln = 0) {
  const PT = PATHS[ln] || PATH;
  for (const s of PT.seg) if (d <= s.s + s.l) { const t = Math.max(0, (d - s.s) / s.l); return { x: s.a.x + (s.b.x - s.a.x) * t, y: s.a.y + (s.b.y - s.a.y) * t, dx: Math.sign(s.b.x - s.a.x), dy: Math.sign(s.b.y - s.a.y) }; }
  const l = PT.seg[PT.seg.length - 1]; return { x: l.b.x, y: l.b.y, dx: 0, dy: 1 };
}
const wx = x => x * CW, wy = y => OFFY + y * CH;
const buildable = (c, r) => c >= 0 && c < MAP.cols && r >= 0 && r < MAP.rows && !pathCells.has(c + ',' + r) && !blocked.has(c + ',' + r);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function stats(tw) {
  const B = TW[tw.t], L = tw.lv, m = Math.pow(1.5, L - 1);
  const s = { r: (B.r || 0) + .2 * (L - 1), d: (B.d || 0) * m, rt: B.rt || 1, air: B.air, arrow: B.arrow, splash: B.splash || 0, strong: B.strong, multi: 1, pierce: 0, aoe: 0,
    slow: B.slow ? Math.min(.6, B.slow + .05 * (L - 1)) : 0, sleep: B.sleep ? B.sleep + .25 * (L - 1) : 0, chain: B.chain ? B.chain + (L - 1) : 0,
    burn: B.burn ? B.burn * m : 0, buff: B.buff ? B.buff + .1 * (L - 1) : 0, gold: B.gold ? B.gold * L : 0 };
  if (L === 4) {
    const b = tw.br;
    switch (tw.t) {
      case 0: if (b) { s.pierce = 1; s.d *= 1.3; } else s.multi = 3; break;
      case 1: if (b) { s.splash *= 2; s.d *= 1.5; } else s.rt /= 2; break;
      case 2: if (b) { s.splash = 1.1; } else { s.r += 3; s.d *= 1.6; } break;
      case 3: if (b) s.burn = s.d * 2; else s.multi = 2; break;
      case 4: if (b) s.aoe = 1; else s.slow = .65; break;
      case 5: if (b) s.rt /= 2; else s.chain = 10; break;
      case 6: if (b) { s.r += 1.2; s.air = 1; } else s.burn *= 2; break;
      case 7: if (b) s.lucky = 1; else s.bank = 1; break;
      case 8: if (b) s.heal = 1; else s.buff += .3; break;
      case 9: if (b) s.d *= 12; else s.aoe = 1; break;
    }
  }
  return s;
}

// ---------------- state ----------------
let S = null, role = 'solo', me = 0, peer = null, conn = null, uid = 0, fxq = [];
let myHero = localStorage.getItem('ctd2-hero') || 'mike', partnerHero = null;
const isAuth = () => role !== 'guest';
const nPlayers = () => role === 'solo' ? 1 : 2;

function newHero(k, x, y) { return { k, x, y, lv: 1, xp: 0, cds: [0, 0, 0, 0, 0], cd: 0, f: 'down', fl: 0, a: 0, atkT: 0, mvT: 0 }; }
function freshState(heroKeys) {
  const [hx, hy] = MAP.house;
  return { wave: 0, status: 'build', hearts: 20, gold: heroKeys.map(() => role === 'solo' ? 420 : 300), towers: [], enemies: [], spawn: [], spawnT: 0,
    heroes: heroKeys.map((k, i) => newHero(k, hx + .5 + (i ? 1.2 : -1.2), hy - 2)), shieldT: 0, buffT: 0, ready: [0, 0], speed: 1,
    love: { usedW: -99, p: [-99, -99] }, time: 0, solo: role === 'solo', zones: [], clones: [], pend: [], wt: 1, diff: diffKey, slowT: 0 };
}
function fx(o) { fxq.push(o); if (scene) scene.fx(o); }
function msg(p, s) { fx({ k: 'msg', p, s }); }
const ECO = 1.35;
function addGold(g) { g *= ECO; if (S.solo) S.gold[0] += Math.round(g * 1.4); else { S.gold[0] += Math.round(g); S.gold[1] += Math.round(g); } }

function relink() {
  for (const t of S.towers) { t.s = stats(t); t.rm = 1; t.iceCombo = 0; t.burnCombo = 0; t.moonCombo = 0; }
  for (const t of S.towers) for (const o of S.towers) {
    if (o === t) continue;
    const adj = Math.abs(o.x - t.x) <= 1 && Math.abs(o.y - t.y) <= 1;
    if (o.t === 8 && Math.hypot(o.x - t.x, o.y - t.y) <= o.s.r + .01) t.rm += o.s.buff;
    if (adj && t.t === 1 && o.t === 4) t.iceCombo = 1;
    if (adj && t.t === 5 && o.t === 6) t.burnCombo = o.s.burn;
    if (adj && t.t === 2 && o.t === 9) t.moonCombo = 1;
  }
}
function makeWave(w) {
  const pool = Object.entries(EN).filter(([k, E]) => E.w && w >= E.w[0] && w <= E.w[1]).map(([k]) => k);
  const n = Math.round((8 + w * 1.15) * D().cnt), gap = Math.max(.26, 1 - w * .015), list = [];
  const lanes = Math.min(PATHS.length, w < 4 ? 1 : w < 9 ? 2 : 3);
  for (let i = 0; i < n; i++) { const ty = pool[rnd(pool.length)]; list.push([gap * (EN[ty].hp > 100 ? 1.5 : 1) / (lanes > 1 ? 1.25 : 1), ty, Math.floor(i / 4) % lanes]); }
  if (w % 10 === 0) list.push([3, BOSS[w / 10 - 1], 0]);
  else if (w % 5 === 0) list.push([2, MINI[(w - 5) / 10], (w / 5) % lanes]);
  return list;
}
function spawnEnemy(ty, d = 0, w = S.wave, noAffix = false, ln = 0) {
  const E = EN[ty], hp = Math.round(E.fixed ? E.hp * BOSSK * (1 + (w - 10) * .01) : E.hp * hpMul(w));
  const e = { ln, id: ++uid, ty, d, hp, max: hp, ph: 0, stunT: 0, slowT: 0, slowF: 0, burnT: 0, burnD: 0, vs: 0, spMul: 1, last: -1, af: 0, sh: 0, hT: 0, sT: 6 };
  if (!E.boss && !noAffix) {
    const r = Math.random(), hard = D().hp > 1.5 ? 1.5 : 1;
    if (w >= 10 && r < .07 * hard) { e.af |= 32; e.hp = e.max = Math.round(hp * 3.5); }
    else if (w >= 8 && r < .2 * hard) e.af |= 8;
    else if (w >= 12 && r < .3 * hard) e.af |= 16;
    else if (w >= 6 && r < .42 * hard) { e.af |= 64; e.spMul = 1.5; }
    if (e.af & 8) e.sh = Math.round(e.max * .6);
  }
  if (E.boss === 2) e.sh = 0;
  S.enemies.push(e); return e;
}
function startWave() {
  S.wave++; S.status = 'wave'; S.ready = [0, 0]; S.spawn = makeWave(S.wave); S.spawnT = 1; S.wt = S.spawn.length;
  const w = S.wave, b = w % 10 === 0 ? BOSS[w / 10 - 1] : w % 5 === 0 ? MINI[(w - 5) / 10] : null;
  fx({ k: 'banner', s: `Wave ${w}` + (w === 4 ? '\n⚠️ みぎからも てきがくる！' : w === 9 ? '\n⚠️ ひだりからも てきがくる！' : '') + (b ? `\n${EN[b].boss === 2 ? '👑 ボス' : '⚠️ つよいてき'}があらわれる！` : ''), big: !!b || w === 4 || w === 9 });
  fx({ k: 'portals', n: Math.min(PATHS.length, w < 4 ? 1 : w < 9 ? 2 : 3) });
}
function endWave() {
  const bonus = 20 + S.wave * 3; addGold(bonus);
  for (const t of S.towers) {
    const s = t.s; let g = s.gold || 0;
    if (s.bank) g += Math.min(80, Math.floor(S.gold[t.own] * .1));
    if (s.lucky) g = 10 + rnd(70 + S.wave * 6);
    if (g) { S.gold[t.own] += g; fx({ k: 'txt', x: t.x + .5, y: t.y, s: `+${g}🪙`, c: '#ffe066' }); }
    if (s.heal) { S.hearts = Math.min(40, S.hearts + 1); fx({ k: 'txt', x: t.x + .5, y: t.y, s: '+1❤️', c: '#ff8fab' }); }
  }
  fx({ k: 'banner', s: `Wave ${S.wave} クリア！ +${bonus}🪙` });
  S.status = S.wave >= MAXW ? 'win' : 'build';
  S.zones = []; S.clones = []; S.pend = [];
  saveGame();
}
function saveGame() {
  if (role === 'guest') return;
  try {
    localStorage.setItem('ctd3-save', JSON.stringify({ diff: S.diff, wave: S.wave, hearts: S.hearts, gold: S.gold, solo: S.solo,
      towers: S.towers.map(t => [t.t, t.x, t.y, t.lv, t.br, t.own, t.spent]), heroes: S.heroes.map(h => [h.k, h.lv, h.xp]) }));
  } catch (e) {}
}
function loadSave() { try { return JSON.parse(localStorage.getItem('ctd3-save')); } catch (e) { return null; } }

function hurt(e, amt, src) {
  if (e.hp <= 0) return;
  const E = EN[e.ty];
  if (E.armor && src && src.arrow && !src.pierce) amt *= .45;
  if (e.stunT > 0) amt *= (src && src.moonCombo) ? 3 : 1.4;
  if (E.boss === 2 && src && src.spell) amt *= .6;
  if (e.sh > 0) { const a = Math.min(e.sh, amt * (src && src.spell ? .5 : 1)); e.sh -= a; amt -= a; if (e.sh <= 0) fx({ k: 'shbreak', id: e.id }); }
  e.hp -= amt;
  if (src && src.hero !== undefined) e.last = src.hero;
}
function affect(e, s) {
  const boss = EN[e.ty].boss;
  if (s.slow) { e.slowT = 1.6; e.slowF = Math.max(e.slowF, s.slow * (boss ? .6 : 1)); }
  if (s.sleep || s.stun) e.stunT = Math.max(e.stunT, (s.sleep || s.stun) * (boss ? .3 : 1));
  const burn = s.burn || s.burnCombo || 0;
  if (burn) { e.burnT = 3; e.burnD = Math.max(e.burnD, burn); }
}
function epos(e) { if (e._pd !== e.d) { e._p = posAt(e.d, e.ln || 0); e._pd = e.d; } return e._p; }
function enemiesNear(p, r, air = 1) { const out = []; for (const e of S.enemies) { if (e.hp <= 0 || e.d < 0) continue; if (!air && EN[e.ty].fly) continue; if (dist(epos(e), p) <= r) out.push(e); } return out; }
function bestTarget(h, R) {
  let best = null, bc = -1;
  for (const e of S.enemies) {
    if (e.hp <= 0) continue; const p = epos(e); if (dist(p, h) > R) continue;
    let c = 0; for (const o of S.enemies) if (dist(epos(o), p) < 1.6) c += EN[o.ty].boss ? 4 : 1;
    if (c > bc) { bc = c; best = p; }
  }
  return best ? { x: best.x, y: best.y } : null;
}

// ---------------- heroes ----------------
function heroStats(h) { const A = HEROES[h.k].atk, L = h.lv; return { ...A, d: A.d * (1 + .25 * (L - 1)) * (1 + S.wave * .02), r: A.r + .05 * (L - 1) }; }
function gainXp(amount, killer) {
  S.heroes.forEach((h, i) => {
    if (h.lv >= 10) return;
    h.xp += amount * (i === killer ? 1.5 : 1);
    while (h.lv < 10 && h.xp >= xpNeed(h.lv)) {
      h.xp -= xpNeed(h.lv); h.lv++;
      const sp = HEROES[h.k].sp.find(s => s.lv === h.lv);
      fx({ k: 'lvup', p: i, lv: h.lv, sp: sp ? `${sp.e} ${sp.n}` : '' });
    }
  });
}
function heroAttack(h, i, dt, isClone) {
  const s = heroStats(h), mult = (S.buffT > 0 ? 2 : 1);
  h.cd -= dt * mult; h.atkT = Math.max(0, h.atkT - dt);
  if (h.cd > 0) return;
  const tg = enemiesNear(h, s.r).sort((a, b) => b.d - a.d);
  if (!tg.length) { h.cd = 0; return; }
  h.cd = s.rt; h.atkT = .35;
  const src = { hero: i, d: s.d };
  const targets = tg.slice(0, s.multi || 1);
  for (const t of targets) {
    const p = epos(t);
    if (s.splash) { for (const e of enemiesNear(p, s.splash)) { hurt(e, s.d, src); affect(e, s); } }
    else { hurt(t, s.d, src); affect(t, s); }
    fx({ k: 'hshot', h: h.k, a: [h.x, h.y, p.x, p.y], c: isClone ? 1 : 0 });
  }
  const p0 = epos(targets[0]), dx = p0.x - h.x, dy = p0.y - h.y;
  if (!isClone) { if (Math.abs(dx) > Math.abs(dy) * .7) { h.f = 'right'; h.fl = dx < 0 ? 1 : 0; } else { h.f = dy > 0 ? 'down' : 'up'; } }
}
function castSpell(p, slot) {
  const h = S.heroes[p]; if (!h) return;
  if (slot === 5) return castLove(p);
  const sp = HEROES[h.k].sp[slot]; if (!sp) return;
  if (h.lv < sp.lv) return msg(p, `Lv${sp.lv}でつかえるよ`);
  if (h.cds[slot] > 0) return;
  if (S.status !== 'wave' && !['heal', 'shield'].includes(sp.k)) return msg(p, 'Waveちゅうだけ つかえるよ');
  const m = (1 + .06 * S.wave) * SPK;
  let tg = sp.self ? { x: h.x, y: h.y } : (bestTarget(h, 8) || null);
  if (!tg && ['nuke', 'rain', 'beam', 'pull', 'zone', 'chain'].includes(sp.k)) return msg(p, 'ちかくに てきがいないよ');
  const src = { spell: 1, hero: p };
  const f = { k: 'spell', h: h.k, s: slot, p, hx: h.x, hy: h.y, x: tg ? tg.x : h.x, y: tg ? tg.y : h.y };
  switch (sp.k) {
    case 'nuke': for (const e of enemiesNear(tg, sp.r)) { hurt(e, sp.d * m, src); affect(e, { stun: sp.stun, burn: sp.burn }); } break;
    case 'rain': for (let i = 0; i < sp.c; i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * sp.r; S.pend.push({ t: S.time + .25 + i * .09, x: tg.x + Math.cos(a) * r, y: tg.y + Math.sin(a) * r * .9, r: .8, d: sp.d * m, slow: sp.slow, p }); } f.c = sp.c; break;
    case 'beam': {
      const dx = tg.x - h.x, dy = tg.y - h.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
      f.x2 = h.x + ux * sp.len; f.y2 = h.y + uy * sp.len;
      for (const e of S.enemies) { const q = epos(e), t = (q.x - h.x) * ux + (q.y - h.y) * uy; if (t < 0 || t > sp.len) continue; const off = Math.abs((q.x - h.x) * uy - (q.y - h.y) * ux); if (off <= sp.w / 2 + .3) { hurt(e, sp.d * m, src); affect(e, { burn: sp.burn }); } }
      break;
    }
    case 'pull': S.zones.push({ x: tg.x, y: tg.y, r: sp.r, until: S.time + 3, dps: sp.d * m / 3, pull: 1, p, c: sp.col }); break;
    case 'zone': S.zones.push({ x: tg.x, y: tg.y, r: sp.r, until: S.time + sp.t, dps: sp.dps * m, slow: sp.slow, p, c: sp.col }); f.t = sp.t; break;
    case 'global': for (const e of S.enemies) hurt(e, sp.d * m, src); if (sp.heal) S.hearts = Math.min(40, S.hearts + sp.heal); break;
    case 'freeze': for (const e of (sp.r ? enemiesNear(tg, sp.r) : S.enemies)) { hurt(e, sp.d * m, src); affect(e, { stun: sp.t }); } f.g = !sp.r; break;
    case 'heal': S.hearts = Math.min(40, S.hearts + sp.c); break;
    case 'shield': S.shieldT = sp.t; break;
    case 'buff': S.buffT = sp.t; break;
    case 'clone': S.clones.push({ ...newHero(h.k, h.x + .8, h.y), lv: h.lv, until: S.time + sp.t, p }); break;
    case 'chain': {
      let cur = enemiesNear(h, 8).sort((a, b) => b.d - a.d)[0]; const done = new Set(), pts = [[h.x, h.y]];
      for (let k = 0; k < sp.c && cur; k++) {
        done.add(cur); hurt(cur, sp.d * m, src); const q = epos(cur); pts.push([q.x, q.y]);
        let best = null, bd = 3; for (const e of S.enemies) { if (done.has(e) || e.hp <= 0) continue; const dd = dist(epos(e), q); if (dd < bd) { bd = dd; best = e; } } cur = best;
      }
      f.pts = pts; break;
    }
  }
  h.cds[slot] = sp.cd; h.atkT = .5;
  if (slot === 4) { S.slowT = .9; fx({ k: 'cutin', h: h.k, s: slot, p }); }
  fx(f);
}
function castLove(p) {
  if (S.status !== 'wave') return msg(p, 'Waveちゅうだけ つかえるよ');
  if (S.wave - S.love.usedW < 10) return msg(p, `💞 Wave ${S.love.usedW + 10}から また つかえるよ`);
  S.love.p[p] = S.time;
  if (S.solo || S.time - S.love.p[1 - p] <= 3) {
    S.love.usedW = S.wave;
    for (const e of S.enemies) hurt(e, EN[e.ty].boss === 2 ? e.max * .12 : 400 + S.wave * 30, { spell: 1 });
    S.hearts = Math.min(40, S.hearts + 5); S.slowT = .9; fx({ k: 'cutin', love: 1 }); fx({ k: 'love' });
  } else msg(1 - p, '💞 あいてがラブパワーをおしたよ！3びょういないにおして！');
}

// ---------------- simulation ----------------
function step(dt) {
  if (S.slowT > 0) { S.slowT -= dt; dt *= .3; }
  S.time += dt;
  S.shieldT = Math.max(0, S.shieldT - dt); S.buffT = Math.max(0, S.buffT - dt);
  for (const h of S.heroes) for (let i = 0; i < 5; i++) h.cds[i] = Math.max(0, h.cds[i] - dt);
  if (S.spawn.length) { S.spawnT -= dt; while (S.spawn.length && S.spawnT <= 0) { const [g, ty, ln] = S.spawn.shift(); spawnEnemy(ty, 0, S.wave, false, ln || 0); S.spawnT += g; } }
  // enemies move
  for (const e of S.enemies) {
    const E = EN[e.ty];
    e.stunT = Math.max(0, e.stunT - dt); e.slowT = Math.max(0, e.slowT - dt); if (!e.slowT) e.slowF = 0;
    if (e.burnT > 0) { e.burnT -= dt; e.hp -= e.burnD * dt; }
    const m = e.stunT > 0 ? 0 : (1 - e.slowF);
    e.vs = E.sp * m * e.spMul * 1.25; e.d += e.vs * dt; e._pd = -1;
    if (e.af & 16 && e.hp > 0) { e.hT -= dt; if (e.hT <= 0) { e.hT = 1.2; const p = epos(e); for (const o of S.enemies) if (o !== e && o.hp > 0 && dist(epos(o), p) < 2) o.hp = Math.min(o.max, o.hp + o.max * .06); fx({ k: 'heal2', x: p.x, y: p.y }); } }
    if (E.boss === 2 && e.hp > 0 && e.d > 1) { e.sT -= dt; if (e.sT <= 0 && e.d < PATHS[e.ln || 0].len * .55 && (e.nS = (e.nS || 0) + 1) <= 3) { e.sT = 10; const pool = ['blob', 'pblob', 'tribal', 'ninja', 'ghost', 'bee']; for (let k = 0; k < 3; k++) spawnEnemy(pool[Math.min(pool.length - 1, Math.floor(S.wave / 9) + rnd(2))], Math.max(0, e.d - .6 - k * .5), S.wave, true, e.ln || 0); const p = epos(e); fx({ k: 'boss', x: p.x, y: p.y }); }
      if (!e.shOnce && e.hp < e.max * .5) { e.shOnce = 1; e.sh = e.max * .1; const p = epos(e); fx({ k: 'banner', s: '🛡️ ボスがバリアをはった！' }); } }
    if (E.phases) {
      const f = e.hp / e.max, ph = f < .33 ? 2 : f < .66 ? 1 : 0;
      if (ph > e.ph) { e.ph = ph; e.spMul = ph === 1 ? 1.3 : 1.6; for (let k = 0; k < 6; k++) spawnEnemy(ph === 1 ? 'bee2' : 'ghost2', Math.max(0, e.d - .5 - k * .4), S.wave, true, e.ln || 0); const p = epos(e); fx({ k: 'boss', x: p.x, y: p.y }); fx({ k: 'banner', s: ph === 1 ? '🐉 ドラゴンがおこった！' : '🐉 さいごのちから！', big: 1 }); }
    }
  }
  // zones & pending hits
  for (const z of S.zones) for (const e of enemiesNear(z, z.r)) { hurt(e, z.dps * dt, { spell: 1, hero: z.p }); if (z.slow) affect(e, { slow: z.slow }); if (z.pull) e.d = Math.max(0, e.d - 1.2 * dt); }
  S.zones = S.zones.filter(z => z.until > S.time);
  S.pend = S.pend.filter(q => { if (q.t > S.time) return true; for (const e of enemiesNear(q, q.r)) { hurt(e, q.d, { spell: 1, hero: q.p }); if (q.slow) affect(e, { slow: q.slow }); } return false; });
  // heroes & clones
  S.heroes.forEach((h, i) => heroAttack(h, i, dt));
  S.clones = S.clones.filter(c => { heroAttack(c, c.p, dt, true); return c.until > S.time; });
  // towers
  for (const tw of S.towers) {
    const s = tw.s; if (!s.d && !s.slow && !s.sleep) continue;
    tw.cd = (tw.cd || 0) - dt * tw.rm * (S.buffT > 0 ? 1.6 : 1); if (tw.cd > 0) continue;
    const c = { x: tw.x + .5, y: tw.y }, inR = enemiesNear(c, s.r, s.air);
    if (!inR.length) { tw.cd = 0; continue; }
    tw.cd = s.rt;
    inR.sort(s.strong ? (a, b) => b.hp - a.hp : (a, b) => b.d - a.d);
    const dmg = s.d * (tw.iceCombo ? 2 : 1), src = { ...s, moonCombo: tw.moonCombo, burnCombo: tw.burnCombo };
    if (s.aoe) { for (const e of inR) { if (s.d) hurt(e, dmg, src); affect(e, src); } fx({ k: 'ring', x: c.x, y: c.y, r: s.r, c: TW[tw.t].col, tid: tw.id }); }
    else if (s.chain) {
      let cur = inR[0]; const done = new Set(), pts = [[c.x, c.y - .6]];
      for (let k = 0; k < s.chain && cur; k++) { done.add(cur); hurt(cur, dmg * Math.pow(.85, k), src); affect(cur, src); const q = epos(cur); pts.push([q.x, q.y]); let best = null, bd = 1.8; for (const e of S.enemies) { if (done.has(e) || e.hp <= 0) continue; const dd = dist(epos(e), q); if (dd < bd) { bd = dd; best = e; } } cur = best; }
      fx({ k: 'zap', pts, tid: tw.id });
    } else for (const t of inR.slice(0, s.multi)) {
      const p = epos(t);
      if (s.splash) { for (const e of enemiesNear(p, s.splash, s.air)) { hurt(e, dmg, src); affect(e, src); } }
      else { hurt(t, dmg, src); affect(t, src); }
      fx({ k: 'shot', a: [c.x, c.y, p.x, p.y], t: tw.t, tid: tw.id, boom: s.splash });
    }
  }
  // deaths / leaks
  const keep = [];
  for (const e of S.enemies) {
    const E = EN[e.ty];
    if (e.hp <= 0) {
      const p = epos(e), g = E.g * (e.af & 32 ? 3 : 1); addGold(g); gainXp(g * .7, e.last);
      fx({ k: 'pop', x: p.x, y: p.y, ty: e.ty, g, el: e.af & 32 });
      if (E.split) for (let k = 0; k < 8; k++) keep.push(detached(E.split, Math.max(0, e.d - k * .35), e.ln || 0));
      continue;
    }
    if (e.d >= PATHS[e.ln || 0].len) {
      (S.lkLog = S.lkLog || {})[e.ty] = (S.lkLog[e.ty] || 0) + 1; if (S.shieldT > 0) fx({ k: 'bubble' }); else { S.hearts -= Math.max(1, Math.round(((E.lk || 1) + (e.af & 32 ? 2 : 0)) * D().lk)); fx({ k: 'hurt' }); }
      continue;
    }
    keep.push(e);
  }
  S.enemies = keep;
  if (S.hearts <= 0) { S.hearts = 0; S.status = 'lose'; S.spawn = []; fx({ k: 'banner', s: '💔 おしろが こわれちゃった', big: 1 }); return; }
  if (!S.spawn.length && !S.enemies.length) endWave();
}
function detached(ty, d, ln = 0) { const E = EN[ty], hp = Math.round(E.hp * hpMul(S.wave)); return { ln, id: ++uid, ty, d, hp, max: hp, ph: 0, stunT: 0, slowT: 0, slowF: 0, burnT: 0, burnD: 0, vs: 0, spMul: 1, last: -1, af: 0, sh: 0, hT: 0, sT: 99 }; }

function handle(p, a) {
  if (!S || !a) return;
  const T = S.towers;
  switch (a.a) {
    case 'build': {
      const B = TW[a.t]; if (!B || ['lose', 'win', 'menu'].includes(S.status)) return;
      if (!buildable(a.x, a.y) || T.some(t => t.x === a.x && t.y === a.y)) return;
      if (S.gold[p] < B.cost) return msg(p, 'コインがたりないよ 🥲');
      S.gold[p] -= B.cost; T.push({ id: ++uid, t: a.t, x: a.x, y: a.y, lv: 1, br: 0, own: p, spent: B.cost, cd: 0 }); relink(); fx({ k: 'build', x: a.x, y: a.y });
      break;
    }
    case 'up': {
      const tw = T.find(t => t.id === a.id); if (!tw || tw.lv >= 4) return;
      const c = upCost(tw); if (S.gold[p] < c) return msg(p, 'コインがたりないよ 🥲');
      if (tw.lv === 3) tw.br = a.br ? 1 : 0;
      S.gold[p] -= c; tw.spent += c; tw.lv++; relink(); fx({ k: 'build', x: tw.x, y: tw.y, up: 1 });
      break;
    }
    case 'sell': { const i = T.findIndex(t => t.id === a.id); if (i < 0) return; const g = Math.floor(T[i].spent * .7); S.gold[p] += g; fx({ k: 'txt', x: T[i].x + .5, y: T[i].y, s: `+${g}🪙`, c: '#ffe066' }); T.splice(i, 1); relink(); break; }
    case 'cast': castSpell(p, a.s); break;
    case 'ready': if (S.status !== 'build') return; S.ready[p] = 1; if (S.solo || (S.ready[0] && S.ready[1])) startWave(); else msg(1 - p, '✅ あいてはじゅんびOK'); break;
    case 'gift': { const n = Math.min(a.n | 0, Math.floor(S.gold[p])); if (n <= 0 || S.solo) return; S.gold[p] -= n; S.gold[1 - p] += n; fx({ k: 'gift', p, n }); break; }
    case 'emo': if (EMOS.includes(a.s)) fx({ k: 'emo', s: a.s, p }); break;
    case 'speed': S.speed = S.speed === 1 ? 2 : 1; break;
    case 'restart': if (['lose', 'win'].includes(S.status)) { const ks = S.heroes.map(h => h.k); S = freshState(ks); fx({ k: 'restart' }); } break;
  }
}

// ---------------- network ----------------
function send(o) { if (conn && conn.open) try { conn.send(o); } catch (e) {} }
const r2 = v => Math.round(v * 100) / 100;
function snapshot() {
  return { t: 's', df: S.diff, w: S.wave, st: S.status, h: S.hearts, g: S.gold.map(Math.floor), sh: Math.ceil(S.shieldT), bf: Math.ceil(S.buffT), rd: S.ready, sp: S.speed, lu: S.love.usedW,
    lp: [S.time - S.love.p[0] <= 3 ? 1 : 0, S.time - S.love.p[1] <= 3 ? 1 : 0], wt: S.wt, wl: S.spawn.length + S.enemies.length,
    he: S.heroes.map(h => [h.k, r2(h.x), r2(h.y), h.lv, Math.floor(h.xp), h.f, h.fl, h.a, r2(h.atkT), h.cds.map(c => Math.ceil(c))]),
    cl: S.clones.map(c => [c.k, r2(c.x), r2(c.y), c.f, c.fl, r2(c.atkT)]),
    tw: S.towers.map(t => [t.id, t.t, t.x, t.y, t.lv, t.br, t.own, t.spent]),
    en: S.enemies.map(e => [e.ln || 0, e.id, e.ty, r2(e.d), Math.ceil(e.hp), e.max, e.ph, (e.stunT > 0 ? 1 : 0) | (e.slowT > 0 ? 2 : 0) | (e.burnT > 0 ? 4 : 0) | (e.sh > 0 ? 8 : 0) | (e.af & 112), r2(e.vs * S.speed * (S.slowT > 0 ? .3 : 1))]),
    zn: S.zones.map(z => [r2(z.x), r2(z.y), z.r, z.c]), fx: fxq.splice(0) };
}
let guestEn = new Map(), lastSnap = 0;
function onSnapshot(m) {
  lastSnap = performance.now();
  const en = m.en.map(([ln, id, ty, d, hp, max, ph, f, vs]) => { const o = guestEn.get(id); return { ln, id, ty, d, vd: o ? o.vd : d, hp, max, ph, stunT: f & 1, slowT: f & 2, burnT: f & 4, sh: f & 8, af: f & 112, vs }; });
  guestEn = new Map(en.map(e => [e.id, e]));
  const prevHeroes = S && S.heroes;
  S = { diff: m.df, wave: m.w, status: m.st, hearts: m.h, gold: m.g, shieldT: m.sh, buffT: m.bf, ready: m.rd, speed: m.sp, love: { usedW: m.lu, pend: m.lp }, wt: m.wt, wl: m.wl, solo: false,
    heroes: m.he.map(([k, x, y, lv, xp, f, fl, a, atkT, cds], i) => { const o = prevHeroes && prevHeroes[i]; return { k, x, y, lv, xp, f, fl, a, atkT, cds, vx: o ? o.vx ?? x : x, vy: o ? o.vy ?? y : y }; }),
    clones: m.cl.map(([k, x, y, f, fl, atkT]) => ({ k, x, y, f, fl, atkT })), enemies: en, zones: m.zn.map(([x, y, r, c]) => ({ x, y, r, c })),
    towers: m.tw.map(([id, t, x, y, lv, br, own, spent]) => ({ id, t, x, y, lv, br, own, spent })) };
  if (local && S.heroes[me]) { S.heroes[me].x = local.x; S.heroes[me].y = local.y; S.heroes[me].f = local.f; S.heroes[me].fl = local.fl; }
  for (const f of m.fx) scene && scene.fx(f);
}
function act(a) { if (isAuth()) handle(me, a); else send({ t: 'a', a }); }

function wire(c) {
  conn = c;
  c.on('open', () => { send({ t: 'hello', hero: myHero }); if (role === 'host') showSelect(); });
  c.on('data', m => {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'hello' || m.t === 'pick') { partnerHero = HEROES[m.hero] ? m.hero : 'mike'; renderSelect(); if (m.t === 'hello' && role === 'guest') showSelect(); }
    else if (m.t === 'begin' && role === 'guest') { enterGame(); }
    else if (role === 'host' && m.t === 'a') handle(1, m.a);
    else if (role === 'host' && m.t === 'pos' && S && S.heroes[1]) { const h = S.heroes[1]; h.x = m.x; h.y = m.y; h.f = m.f; h.fl = m.fl; h.a = m.m; }
    else if (role === 'guest' && m.t === 's') onSnapshot(m);
  });
  c.on('close', () => toast('⚠️ つながりがきれちゃった' + (role === 'guest' ? '。ページをひらきなおしてね' : ''), 4000));
}
function revive() { if (peer && peer.disconnected && !peer.destroyed) peer.reconnect(); }
document.addEventListener('visibilitychange', () => { if (!document.hidden) revive(); });
function makeCode() { return Array.from({ length: 5 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[rnd(31)]).join(''); }
function host() {
  role = 'host'; me = 0; showLobby('lWait'); $('waitTxt').textContent = 'ちょっとまってね...'; $('codeBig').textContent = ''; $('bShare').classList.remove('hide');
  const code = makeCode(); peer = new Peer(PRE + code);
  peer.on('open', () => { $('codeBig').textContent = code; $('waitTxt').textContent = 'このコードかリンクを あいてにおくってね 💌'; });
  peer.on('connection', c => { if (conn && conn.open) { c.on('open', () => c.close()); return; } wire(c); });
  peer.on('disconnected', () => setTimeout(revive, 1500));
  peer.on('error', e => { if (e.type === 'unavailable-id') { peer.destroy(); return host(); } if (!(conn && conn.open)) toast('まだつながらないよ（' + e.type + '）', 3000); });
}
function join(code) {
  role = 'guest'; me = 1; showLobby('lWait'); $('waitTxt').textContent = 'つないでいるよ... 💞'; $('codeBig').textContent = code; $('bShare').classList.add('hide');
  peer = new Peer();
  peer.on('open', () => { if (!conn) wire(peer.connect(PRE + code, { reliable: true })); });
  peer.on('disconnected', () => setTimeout(revive, 1500));
  peer.on('error', e => { toast(e.type === 'peer-unavailable' ? 'へやがみつからないよ。コードをかくにんしてね' : 'つながらないよ（' + e.type + '）', 3500); if (!(conn && conn.open)) { peer.destroy(); peer = null; conn = null; showLobby('lHome'); } });
}
function solo() { role = 'solo'; me = 0; showSelect(); }

// ---------------- lobby / select UI ----------------
function showLobby(id) { $('lobby').classList.remove('hide'); ['lHome', 'lWait', 'sel'].forEach(s => $(s).classList.toggle('hide', s !== id)); }
function showSelect() { showLobby('sel'); renderSelect(); }
function renderSelect() {
  const g = $('selGrid');
  g.innerHTML = HKEYS.map(k => { const H = HEROES[k]; return `<button class="hc ${k === myHero ? 'me' : ''} ${role !== 'solo' && k === partnerHero ? 'them' : ''}" data-h="${k}"><span class="tag">${H.e}</span><img src="p_${k}.webp${V}"><b>${H.n}</b><small>${H.role}</small></button>`; }).join('');
  g.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { myHero = b.dataset.h; try { localStorage.setItem('ctd2-hero', myHero); } catch (e) {} send({ t: 'pick', hero: myHero }); renderSelect(); });
  const H = HEROES[myHero];
  $('selInfo').innerHTML = `<b>${H.e} ${H.n}</b> — ${H.desc}<br>${H.sp.map(s => `${s.e}${s.n}<small>(Lv${s.lv})</small>`).join(' · ')}` + (role !== 'solo' ? `<br>あいて: ${partnerHero ? HEROES[partnerHero].e + ' ' + HEROES[partnerHero].n : 'えらびちゅう…'}` : '');
  const dr = $('diffRow');
  dr.innerHTML = Object.entries(DIFF).map(([k, v]) => `<button data-d="${k}" class="${k === diffKey ? 'on' : ''}">${v.n}</button>`).join('');
  dr.classList.toggle('hide', role === 'guest');
  dr.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { diffKey = b.dataset.d; try { localStorage.setItem('ctd3-diff', diffKey); } catch (e) {} renderSelect(); });
  const save = role !== 'guest' && loadSave();
  $('bStart').classList.toggle('hide', role === 'guest'); $('bStart').disabled = role === 'host' && !partnerHero;
  $('bStart').textContent = role === 'guest' ? '' : '▶ はじめから';
  $('bContinue').classList.toggle('hide', !save || role === 'guest' || (save.solo !== (role === 'solo')));
  if (save) $('bContinue').textContent = `💾 つづきから（Wave ${save.wave}）`;
  if (role === 'guest') $('selInfo').innerHTML += '<br>🎮 あいてが スタートするのを まってね';
}
function beginGame(cont) {
  const keys = role === 'solo' ? [myHero] : [myHero, partnerHero || 'mike'];
  S = freshState(keys);
  const sv = cont && loadSave();
  if (sv) {
    S.wave = sv.wave; S.hearts = sv.hearts; if (sv.diff) S.diff = sv.diff; S.gold = sv.gold.slice(0, keys.length);
    S.towers = sv.towers.map(([t, x, y, lv, br, own, spent]) => ({ id: ++uid, t, x, y, lv, br, own: Math.min(own, keys.length - 1), spent, cd: 0 }));
    S.heroes.forEach((h, i) => { const o = sv.heroes[i]; if (o) { h.lv = o[1]; h.xp = o[2]; } });
    relink();
  }
  send({ t: 'begin' });
  enterGame();
}
$('bStart').onclick = () => beginGame(false);
$('bContinue').onclick = () => beginGame(true);

// ---------------- in-game UI ----------------
let sel = null, lastHurt = 0, local = null;
function enterGame() {
  $('lobby').classList.add('hide'); $('app').classList.remove('hide');
  local = null;
  [30, 250, 700].forEach(t => setTimeout(() => scene && scene.layout(), t));
  if (scene) scene.resetWorld();
  buildSpellBar();
  toast('🕹️ ひだりしたで うごかす · くさをタップで タワー', 3500);
}
let toastT = 0;
function toast(s, ms = 1800) { const t = $('toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
function closeSheet() { $('sheet').classList.add('hide'); sel = null; scene && scene.select(null); }
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function towerIcon(t, look, w) {
  const fw = MF.towers.fw, fh = MF.towers.fh, k = w / fw, H = fh * k;
  return `background-image:url(towers.webp${V});background-size:${5 * w}px ${10 * H}px;background-position:${-look * w}px ${-(t * H) - H * .1}px;height:${H * .82}px`;
}
const lookOf = tw => tw.lv < 4 ? tw.lv - 1 : 3 + tw.br;

function openBuild(cx, cy) {
  sel = { cx, cy }; scene.select(sel);
  const g = S.gold[me];
  let h = `<h3><span>🏗️ タワーをたてる · 🪙${Math.floor(g)}</span><button class="x" data-x>✕</button></h3><div class="grid5">`;
  TW.forEach((B, i) => { h += `<button class="tcard ${g < B.cost ? 'no' : ''}" data-t="${i}"><div class="ti" style="${towerIcon(i, 0, 60)}"></div>${esc(B.n)}<br><i>🪙${B.cost}</i></button>`; });
  h += `</div><div class="desc" id="tdesc">タワーをえらんでね</div>`;
  const sh = $('sheet'); sh.innerHTML = h; sh.classList.remove('hide');
  sh.querySelectorAll('[data-t]').forEach(b => b.onclick = () => {
    const i = +b.dataset.t, B = TW[i];
    if (S.gold[me] < B.cost) { $('tdesc').textContent = `${B.n}：${B.desc} · コインがたりないよ`; return; }
    act({ a: 'build', t: i, x: cx, y: cy }); closeSheet();
  });
}
function openTower(tw) {
  sel = { cx: tw.x, cy: tw.y, id: tw.id }; scene.select(sel, stats(tw).r);
  const B = TW[tw.t], s = stats(tw), g = S.gold[me], info = [];
  if (s.d) info.push(`⚔️ ${Math.round(s.d)}`); if (s.r) info.push(`📏 ${s.r.toFixed(1)}`); if (s.gold) info.push(`🪙 +${s.gold}/wave`); if (s.buff) info.push(`⏩ +${Math.round(s.buff * 100)}%`);
  let h = `<h3><span>${esc(B.n)} · Lv${tw.lv}</span><button class="x" data-x>✕</button></h3><div class="tw"><div class="ti" style="${towerIcon(tw.t, lookOf(tw), 64)}"></div><div class="desc">${esc(B.desc)}<br>${info.join(' · ')}</div></div>`;
  const sell = `<button data-sell>💰 うる +${Math.floor(tw.spent * .7)}</button>`;
  if (tw.lv < 3) h += `<div class="row"><button class="mint" data-up ${g < upCost(tw) ? 'disabled' : ''}>⬆️ Lv${tw.lv + 1} · 🪙${upCost(tw)}</button>${sell}</div>`;
  else if (tw.lv === 3) h += `<div class="desc">⭐ Lv4 のすがたをえらんでね（🪙${upCost(tw)}）</div><div class="brs">${B.b.map((b, i) => `<button data-br="${i}" ${g < upCost(tw) ? 'disabled' : ''}><div class="ti" style="${towerIcon(tw.t, 3 + i, 48)}"></div>${esc(b)}</button>`).join('')}</div><div class="row">${sell}</div>`;
  else h += `<div class="desc">👑 さいだいレベル！</div><div class="row">${sell}</div>`;
  const sh = $('sheet'); sh.innerHTML = h; sh.classList.remove('hide');
  const up = sh.querySelector('[data-up]'); if (up) up.onclick = () => { act({ a: 'up', id: tw.id }); closeSheet(); };
  sh.querySelectorAll('[data-br]').forEach(b => b.onclick = () => { act({ a: 'up', id: tw.id, br: +b.dataset.br }); closeSheet(); });
  sh.querySelector('[data-sell]').onclick = () => { act({ a: 'sell', id: tw.id }); closeSheet(); };
}
$('sheet').addEventListener('click', e => { if (e.target.closest('[data-x]')) closeSheet(); });
function onMapTap(x, y) {
  if (!S || ['lose', 'win'].includes(S.status)) return;
  $('emoBox').classList.add('hide');
  const c = Math.floor(x / CW), r = Math.round((y - OFFY) / CH);
  const tw = S.towers.find(t => t.x === c && t.y === r);
  if (tw) return openTower(tw);
  if (buildable(c, r)) return openBuild(c, r);
  closeSheet();
}

let spBtns = [];
function buildSpellBar() {
  const box = $('spells'); box.innerHTML = '';
  const H = HEROES[myHero];
  $('portImg').src = `p_${myHero}.webp${V}`;
  spBtns = [...H.sp, LOVE].map((sp, i) => {
    const b = document.createElement('button'); b.className = 'sp';
    b.innerHTML = `${sp.e}<small>${sp.n}</small><div class="cd"></div><div class="cdt"></div>`;
    b.onclick = () => {
      if (!S) return;
      const h = S.heroes[me];
      if (i < 5 && h.lv < sp.lv) return toast(`${sp.e} ${sp.n} は Lv${sp.lv} でつかえるよ`);
      act({ a: 'cast', s: i });
      if (i === 5 && !S.solo) toast('💞 あいてにも 3びょういないに おしてもらおう！', 2500);
    };
    box.appendChild(b); return b;
  });
}
function renderSpells() {
  if (!S || !S.heroes[me]) return;
  const h = S.heroes[me], H = HEROES[h.k];
  H.sp.forEach((sp, i) => {
    const b = spBtns[i]; if (!b) return; const cd = h.cds[i] || 0, lock = h.lv < sp.lv;
    b.classList.toggle('lock', lock); b.classList.toggle('ready', !lock && !cd && S.status === 'wave');
    b.querySelector('.cd').style.height = (cd > 0 ? cd / sp.cd * 100 : 0) + '%';
    b.querySelector('.cdt').textContent = lock ? '🔒' : cd > 0 ? Math.ceil(cd) : '';
  });
  const lb = spBtns[5]; if (lb) {
    const wait = S.wave - S.love.usedW < 10;
    lb.classList.toggle('lock', wait);
    const pend = S.love.pend ? S.love.pend[1 - me] : (S.time - S.love.p[1 - me] <= 3);
    lb.classList.toggle('pulse', !wait && !!pend);
    lb.querySelector('.cdt').textContent = wait ? `W${S.love.usedW + 10}` : '';
  }
  $('portLv').textContent = `Lv${h.lv}`;
  $('portXp').style.width = (h.lv >= 10 ? 100 : Math.min(100, h.xp / xpNeed(h.lv) * 100)) + '%';
}
$('bReady').onclick = () => { if (S && S.status === 'build') act({ a: 'ready' }); };
$('bSpeed').onclick = () => act({ a: 'speed' });
$('bGift').onclick = () => {
  if (!S || S.solo) return toast('ひとりのときは いらないよ');
  const sh = $('sheet'); sh.innerHTML = `<h3><span>💸 あいてにコインをおくる · 🪙${Math.floor(S.gold[me])}</span><button class="x" data-x>✕</button></h3><div class="row">${[20, 50, 100, 300].map(n => `<button data-g="${n}">🪙${n}</button>`).join('')}</div>`;
  sh.classList.remove('hide'); sh.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { act({ a: 'gift', n: +b.dataset.g }); closeSheet(); });
};
$('emoBox').innerHTML = EMOS.map(e => `<button>${e}</button>`).join('');
$('emoBox').querySelectorAll('button').forEach(b => b.onclick = () => { act({ a: 'emo', s: b.textContent }); $('emoBox').classList.add('hide'); });
$('bEmo').onclick = () => $('emoBox').classList.toggle('hide');
$('bMute').textContent = Snd.muted ? '🔇' : '🔊';
$('bMute').onclick = () => { Snd.setMuted(!Snd.muted); $('bMute').textContent = Snd.muted ? '🔇' : '🔊'; };
document.addEventListener('click', e => { if (e.target.closest('button')) Snd.play('tap'); });
$('follow').onclick = () => { if (scene) scene.follow = true; };

// joystick
const JOY = { x: 0, y: 0, on: false };
{
  const j = $('joy'), k = $('knob'); let id = null, cx = 0, cy = 0;
  const upd = e => { const R = 46; let dx = e.clientX - cx, dy = e.clientY - cy; const l = Math.hypot(dx, dy); if (l > R) { dx *= R / l; dy *= R / l; } k.style.transform = `translate(${dx}px,${dy}px)`; JOY.x = dx / R; JOY.y = dy / R; };
  j.addEventListener('pointerdown', e => { id = e.pointerId; j.setPointerCapture(id); const r = j.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; JOY.on = true; upd(e); if (scene) scene.follow = true; });
  j.addEventListener('pointermove', e => { if (e.pointerId === id) upd(e); });
  const end = e => { if (e.pointerId !== id) return; id = null; JOY.on = false; JOY.x = JOY.y = 0; k.style.transform = ''; };
  j.addEventListener('pointerup', end); j.addEventListener('pointercancel', end);
}

let overKey = '';
function renderHud() {
  if (!S) return;
  $('hHeart').textContent = `❤️ ${S.hearts}` + (S.shieldT > 0 ? '🛡️' : '');
  $('hGold').textContent = `🪙${Math.floor(S.gold[me] || 0)}`;
  $('hPart').textContent = S.solo || !S.heroes[1 - me] ? '🎮' : `${HEROES[S.heroes[1 - me].k].e}Lv${S.heroes[1 - me].lv} 🪙${Math.floor(S.gold[1 - me] || 0)}`;
  const wl = S.wl ?? (S.spawn.length + S.enemies.length), wt = S.wt || 1;
  $('hWave').textContent = `🌊 ${S.wave}/${MAXW}` + (S.status === 'wave' ? ` · のこり${wl}` : '') + (S.buffT > 0 ? ' · 🎵' : '');
  $('prog').firstChild.style.width = (S.status === 'wave' ? Math.max(0, Math.min(1, 1 - wl / wt)) * 100 : S.wave / MAXW * 100) + '%';
  const r = $('bReady');
  if (S.status === 'build') { const mine = S.ready[me], other = S.ready[1 - me]; r.disabled = !!mine; r.textContent = mine ? '⏳ あいてをまってるよ' : (other ? '▶ スタート（あいてOK✅）' : `▶ Wave ${S.wave + 1} スタート`); }
  else { r.disabled = true; r.textContent = S.status === 'wave' ? '⚔️ たたかいちゅう！' : '...'; }
  $('bSpeed').textContent = S.speed === 2 ? '⏩2' : '⏩';
  renderSpells();
  const k = S.status + S.wave;
  if (k === overKey) return; overKey = k;
  const ov = $('over'), box = $('overBox');
  if (!['lose', 'win'].includes(S.status)) { ov.classList.add('hide'); return; }
  closeSheet(); Snd.play(S.status === 'win' ? 'win' : 'lose');
  const ports = `<div class="heroes6">${S.heroes.map(h => `<img src="p_${h.k}.webp${V}">`).join('')}</div>`;
  box.innerHTML = S.status === 'win'
    ? `${ports}<h1>ぜんぶクリア！🎉</h1><p>Wave ${MAXW} までまもりきった！<br>ふたりなら なんでものりこえられる 💞</p><button class="pink" data-r>🔁 もういちど</button>`
    : `${ports}<h1>まけちゃった…</h1><p>Wave ${S.wave} でおしろがこわれた。<br>タワーのコンボ（❄️+たいほう、⚡+🔥、💤+カタパルト）や まほうをためしてみて！</p><button class="pink" data-r>🔁 さいしょから</button><button class="lav" data-c>💾 Wave ${Math.max(0, S.wave - 1)} からやりなおす</button>`;
  ov.classList.remove('hide');
  box.querySelector('[data-r]').onclick = () => { if (isAuth()) { const ks = S.heroes.map(h => h.k); S = freshState(ks); scene.resetWorld(); } else act({ a: 'restart' }); };
  const c = box.querySelector('[data-c]'); if (c) c.onclick = () => { if (isAuth()) beginGame(true); };
}

// ---------------- cut-in & minimap ----------------
let cutT = 0;
function cutin(f) {
  const el = $('cutin'), img = el.querySelector('img'), nm = el.querySelector('.nm');
  let key, txt, c1, c2;
  if (f.love) { key = S.heroes[me] ? S.heroes[me].k : 'momo'; txt = '💞 ラブパワー！'; c1 = '#ff8cc6'; c2 = '#ffd1e6'; }
  else { key = f.h; const sp = HEROES[f.h].sp[f.s]; txt = `${sp.e} ${sp.n}！`; const c = '#' + sp.col.toString(16).padStart(6, '0'); c1 = c; c2 = '#ffffff'; }
  el.style.setProperty('--c1', c1); el.style.setProperty('--c2', c2);
  img.src = `c_${key}.webp${V}`; nm.textContent = txt;
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  clearTimeout(cutT); cutT = setTimeout(() => el.classList.remove('on'), 1200);
  if (navigator.vibrate) try { navigator.vibrate([30, 40, 60]); } catch (e) {}
}
const mini = { c: null, base: null, sc: 0 };
function miniInit() {
  const cv = $('mini'), w = 84, sc = w / MAPW, h = Math.round(MAPH * sc);
  cv.width = w * 2; cv.height = h * 2; cv.style.height = h + 'px'; mini.c = cv; mini.sc = sc * 2;
  const b = document.createElement('canvas'); b.width = cv.width; b.height = cv.height; const g = b.getContext('2d');
  g.fillStyle = '#8fd694'; g.fillRect(0, 0, b.width, b.height);
  g.fillStyle = '#e9f3f8'; g.fillRect(0, 0, b.width, wy(10) * mini.sc);
  g.fillStyle = '#f0a070'; for (const [c, r] of MAP.cells) g.fillRect(c * CW * mini.sc, (wy(r) - CH / 2) * mini.sc, CW * mini.sc + .5, CH * mini.sc + .5);
  const [hx, hy] = MAP.house; g.fillStyle = '#b197fc'; g.fillRect((hx - .5) * CW * mini.sc, (wy(hy) - CH) * mini.sc, CW * 2 * mini.sc, CH * 2 * mini.sc);
  mini.base = b;
  const jump = e => { const r = cv.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width * MAPW, y = (e.clientY - r.top) / r.height * MAPH; if (scene) { scene.follow = false; scene.cameras.main.centerOn(x, y); } };
  cv.addEventListener('pointerdown', e => { e.stopPropagation(); jump(e); cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (e.buttons) jump(e); });
}
function miniDraw() {
  if (!mini.c || !S) return; const g = mini.c.getContext('2d'), k = mini.sc;
  g.drawImage(mini.base, 0, 0);
  g.fillStyle = '#5c3d99'; for (const t of S.towers) g.fillRect((t.x + .2) * CW * k, (wy(t.y) - CH * .3) * k, CW * .6 * k, CH * .6 * k);
  for (const e of S.enemies) { const p = posAt(e.vd ?? e.d, e.ln || 0); g.fillStyle = EN[e.ty].boss ? '#ff2d55' : '#e03131'; const r = EN[e.ty].boss ? 5 : 2.6; g.beginPath(); g.arc(wx(p.x) * k, wy(p.y) * k, r, 0, 7); g.fill(); }
  S.heroes.forEach((h, i) => { g.fillStyle = i === me ? '#ff7aa8' : '#ffffff'; g.strokeStyle = '#2b2238'; g.lineWidth = 2; g.beginPath(); g.arc(wx(h.x) * k, wy(h.y) * k, 5, 0, 7); g.fill(); g.stroke(); });
  const c = scene.cameras.main; g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(c.scrollX * k, c.scrollY * k, GW * k, GH * k);
}

// ---------------- Phaser scene ----------------
let scene = null, GH = 640, GW = 480;
const HSC = .76 / 1.5, TSC = 1.28 / 1.5;
const FONT = '"M PLUS Rounded 1c","Hiragino Maru Gothic ProN",sans-serif';
const SPFX = {
  mike: [['meteor'], ['starhit'], ['rainbow', 'meteor'], ['hole', 'meteor'], ['nova', 'starhit']],
  shiro: [['icicle'], ['freeze'], ['bliz'], ['pillar'], ['zero', 'icicle']],
  momo: [['heal'], ['shield'], ['cheer'], ['petal'], ['angel', 'heal']],
  kuro: [['shuri'], ['poof'], ['thunder'], ['flame', 'fireboom'], ['bind', 'bind']],
  taro: [['spin'], ['warcry'], ['quake'], ['swordhit'], ['dslash', 'meteor']],
  shino: [['fireboom'], ['firepil'], ['bat'], ['inferno'], ['phoenix', 'fireboom']],
};
const HSHOT = { mike: ['fx_star_04', 0xffe066, .32], shiro: ['fx_spark_04', 0x9fe8ff, .3], momo: ['fx_star_01', 0xff8cc6, .3], kuro: ['fx_spark_01', 0xffffff, .26], taro: ['fx_slash_02', 0xffffff, .55], shino: ['fx_flame_02', 0xff922b, .34] };
const TSHOT = [['fx_spark_01', 0xffd8a8, .18], ['fx_circle_05', 0x343a40, .18], ['fx_circle_05', 0x5c3d2e, .26], ['fx_spark_06', 0xffe066, .12], ['fx_spark_04', 0x9fe8ff, .22], null, ['fx_flame_02', 0xff6b3d, .26], null, null, ['fx_star_06', 0xb197fc, .22]];

class Main extends Phaser.Scene {
  constructor() { super('main'); }
  preload() {
    this.load.on('progress', v => $('loadBar').style.width = (v * 100) + '%');
    this.load.image('map', 'map.webp' + V);
    this.load.spritesheet('towers', 'towers.webp' + V, { frameWidth: MF.towers.fw, frameHeight: MF.towers.fh });
    for (const [k, v] of Object.entries(MF.heroes)) this.load.spritesheet('h_' + k, `h_${k}.webp${V}`, { frameWidth: v.fw, frameHeight: v.fh });
    for (const [k, v] of Object.entries(MF.monsters)) this.load.spritesheet('m_' + k, `m_${k}.webp${V}`, { frameWidth: v.fw, frameHeight: v.fh });
    for (const f of MF.fx) this.load.image('fx_' + f, `fx_${f}.webp${V}`);
    for (const [k, v] of Object.entries(MF.efx || {})) this.load.spritesheet('e_' + k, `e_${k}.webp${V}`, { frameWidth: v.fw, frameHeight: v.fw });
  }
  create() {
    scene = this;
    $('loading').classList.add('hide'); $('lobby').classList.remove('hide');
    for (const [k, v] of Object.entries(MF.heroes)) for (const [a, [s, n]] of Object.entries(v.anims))
      this.anims.create({ key: `h_${k}_${a}`, frames: this.anims.generateFrameNumbers('h_' + k, { start: s, end: s + n - 1 }), frameRate: a.startsWith('walk') ? 12 : a.startsWith('atk') ? 16 : 6, repeat: a.startsWith('atk') ? 0 : -1 });
    for (const [k, v] of Object.entries(MF.efx || {})) this.anims.create({ key: 'E_' + k, frames: this.anims.generateFrameNumbers('e_' + k, { start: 0, end: v.n - 1 }), frameRate: Math.max(10, Math.min(24, v.n / Math.max(.45, v.dur))), repeat: 0 });
    for (const [k, v] of Object.entries(MF.monsters)) for (const [a, [s, n]] of Object.entries(v.anims))
      this.anims.create({ key: `m_${k}_${a}`, frames: this.anims.generateFrameNumbers('m_' + k, { start: s, end: s + n - 1 }), frameRate: 9, repeat: -1 });
    this.add.image(0, 0, 'map').setOrigin(0).setScale(1 / 1.5).setDepth(-10);
    this.cameras.main.setBounds(0, 0, MAPW, MAPH);
    if (!localStorage.getItem('ctd3-nobloom')) try { this.bloom = Phaser.Actions.AddEffectBloom(this.cameras.main, { threshold: .7, blurRadius: 3, blendAmount: .6 })[0]; this.bloom.parallelFilters.active = false; } catch (e) { console.warn('bloom', e); }
    this.selG = this.add.graphics().setDepth(1);
    this.shadowG = this.add.graphics().setDepth(2);
    this.barG = this.add.graphics().setDepth(5000);
    this.zoneG = this.add.graphics().setDepth(3).setBlendMode(this.BL);
    this.shieldG = this.add.graphics().setDepth(4000);
    this.towers = new Map(); this.enemies = new Map(); this.heroSpr = []; this.cloneSpr = [];
    this.follow = true; this.hudT = 0; this.netT = 0; this.posT = 0; this.dmgN = 0;
    // input: drag to pan, tap to build
    let down = null;
    this.input.on('pointerdown', p => { down = { x: p.x, y: p.y, sx: this.cameras.main.scrollX, sy: this.cameras.main.scrollY, moved: false }; });
    this.input.on('pointermove', p => { if (!down || !p.isDown) return; const dx = p.x - down.x, dy = p.y - down.y; if (Math.hypot(dx, dy) > 10) down.moved = true; if (down.moved) { this.follow = false; this.cameras.main.setScroll(down.sx - dx, down.sy - dy); } });
    this.input.on('pointerup', p => { if (down && !down.moved) onMapTap(p.worldX, p.worldY); down = null; });
    window.addEventListener('resize', () => setTimeout(() => this.layout(), 60));
    this.layout();
    miniInit();
    const hp = $('heroRow'); hp.innerHTML = HKEYS.map(k => `<img src="p_${k}.webp${V}">`).join('');
  }
  layout() {
    const el = $('map'), w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
    GW = Math.min(MAPW, Math.round(Math.max(456, Math.min(720, w * .55))));
    GH = Math.round(GW * h / w);
    this.scale.setGameSize(GW, GH); this.cameras.main.setSize(GW, GH); this.scale.refresh();
  }
  resetWorld() {
    for (const v of this.towers.values()) v.destroy(); this.towers.clear();
    for (const v of this.enemies.values()) { v.destroy(); v.shadowOff = 1; } this.enemies.clear();
    for (const v of this.heroSpr) v.c.destroy(); this.heroSpr = [];
    for (const v of this.cloneSpr) v.destroy(); this.cloneSpr = [];
    overKey = '';
  }
  select(s, r) {
    const g = this.selG; g.clear(); if (!s) return;
    const x = wx(s.cx + .5), y = wy(s.cy);
    if (r) { g.fillStyle(0xffffff, .2).fillEllipse(x, y, r * CW * 2, r * CH * 2); g.lineStyle(2, 0xffffff, .9).strokeEllipse(x, y, r * CW * 2, r * CH * 2); }
    g.lineStyle(5, 0x2b2238, 1).strokeRoundedRect(x - CW / 2 + 2, y - CH / 2 + 2, CW - 4, CH - 4, 8);
    g.lineStyle(3, 0xff7aa8, 1).strokeRoundedRect(x - CW / 2 + 2, y - CH / 2 + 2, CW - 4, CH - 4, 8);
  }
  // ---------- sync visuals ----------
  syncTowers() {
    const seen = new Set();
    for (const tw of S.towers) {
      seen.add(tw.id);
      let s = this.towers.get(tw.id); const look = lookOf(tw);
      if (!s) {
        s = this.add.image(wx(tw.x + .5), wy(tw.y), 'towers', tw.t * 5 + look).setOrigin(...MF.towers.origin).setScale(0).setDepth(wy(tw.y));
        s.look = look; this.towers.set(tw.id, s); this.tweens.add({ targets: s, scale: TSC, duration: 320, ease: 'Back.Out' });
      }
      if (s.look !== look) { s.look = look; s.setFrame(tw.t * 5 + look); s.setScale(TSC * 1.25); this.tweens.add({ targets: s, scale: TSC, duration: 380, ease: 'Back.Out' }); this.burst(s.x, s.y - 20, 'fx_star_04', 0xffe066, 16, 140); }
      s.setTint(S.buffT > 0 ? 0xfff0b0 : 0xffffff);
    }
    for (const [id, s] of this.towers) if (!seen.has(id)) { this.tweens.add({ targets: s, scale: 0, alpha: 0, duration: 200, onComplete: () => s.destroy() }); this.towers.delete(id); }
  }
  syncEnemies(dt) {
    const seen = new Set(), g = this.barG, sg = this.shadowG, now = this.time.now; g.clear(); sg.clear();
    for (const e of S.enemies) {
      if (role === 'guest') { e.d += e.vs * dt; e.vd += (e.d - e.vd) * Math.min(1, dt * 10); } else e.vd = e.d;
      if (e.vd < 0) continue;
      seen.add(e.id);
      const M = MF.monsters[e.ty], E = EN[e.ty];
      let s = this.enemies.get(e.id);
      if (!s) { s = this.add.sprite(0, 0, 'm_' + e.ty).setOrigin(M.origin[0], M.origin[1]).setScale(1 / 1.5).setAlpha(0); s.fading = 1; this.enemies.set(e.id, s); this.tweens.add({ targets: s, alpha: 1, duration: 300, onComplete: () => s.fading = 0 }); }
      const p = posAt(e.vd, e.ln || 0), dir = p.dx ? 'right' : p.dy < 0 ? 'up' : 'down';
      const key = `m_${e.ty}_walk_${dir}`; if (s.anims.currentAnim?.key !== key) s.play(key, true);
      s.setFlipX(p.dx < 0);
      s.anims.timeScale = e.stunT ? 0 : e.slowT ? .5 : 1;
      const fy = M.fly ? -12 + Math.sin(now / 250 + e.id) * 3 : 0, X = wx(p.x), Y = wy(p.y);
      s.setPosition(X, Y + fy).setDepth(Y);
      if (s.lastHp !== undefined && e.hp < s.lastHp - .5) { s.flashT = now + 70; s.dmgAcc = (s.dmgAcc || 0) + (s.lastHp - e.hp); }
      s.lastHp = e.hp;
      if (s.dmgAcc > 0 && now - (s.dmgT || 0) > 260) { s.dmgT = now; if (this.dmgN < 28 && this.cameras.main.worldView.contains(s.x, s.y)) { const big = s.dmgAcc > 150; const t = this.text(s.x + rnd(16) - 8, s.y - M.fh / 1.5 * .55, Math.round(s.dmgAcc) + '', big ? 15 : 11, big ? '#ffd43b' : '#ffffff', 4).setDepth(9400); this.dmgN++; this.tweens.add({ targets: t, y: t.y - 26, alpha: 0, duration: 650, onComplete: () => { t.destroy(); this.dmgN--; } }); } s.dmgAcc = 0; }
      s.setScale((e.af & 32 ? 1.35 : 1) / 1.5);
      s.setTint(now < (s.flashT || 0) ? 0xffffff : e.stunT ? 0x99c9ff : e.burnT ? 0xffb38a : e.slowT ? 0xb8e6ff : e.af & 32 ? 0xffe8a0 : 0xffffff);
      if (now < (s.flashT || 0)) s.setAlpha(.6); else if (s.alpha < 1 && !s.fading) s.setAlpha(1);
      if (e.burnT && now - (s.fireT || 0) > 220) { s.fireT = now; this.burst(X + rnd(12) - 6, Y - 10, 'fx_flame_02', 0xff7b3d, 2, 40, 400, .16); }
      const R = M.fw / 1.5 * .32;
      sg.fillStyle(0x1d1630, M.fly ? .15 : .25).fillEllipse(X, Y + 2, R * 1.8, R * .7);
      const bw = Math.max(24, E.boss === 2 ? 70 : E.boss ? 44 : 28), by = Y + fy - M.fh / 1.5 * M.origin[1] + 6;
      if (e.hp < e.max || E.boss) { g.fillStyle(0x2b2238, 1).fillRoundedRect(X - bw / 2 - 2, by - 2, bw + 4, 8, 4); const f = Math.max(0, e.hp / e.max); g.fillStyle(f > .5 ? 0x5fd38d : f > .25 ? 0xfcc419 : 0xff6b6b, 1).fillRoundedRect(X - bw / 2, by, Math.max(3, bw * f), 4, 2); }
      if (e.sh) { g.lineStyle(2.5, 0x74c0fc, .9).strokeCircle(X, Y + fy - M.fh / 1.5 * M.origin[1] * .5, R * 1.25); g.fillStyle(0xa5d8ff, .18).fillCircle(X, Y + fy - M.fh / 1.5 * M.origin[1] * .5, R * 1.25); }
      if (e.af & 16) { sg.lineStyle(2, 0x69db7c, .8).strokeEllipse(X, Y + 2, R * 2.6, R * 1.1); }
      if (e.af & 32) { sg.fillStyle(0xffd43b, .35).fillEllipse(X, Y + 2, R * 2.8, R * 1.2); }
      if (e.af & 64) { sg.fillStyle(0xffffff, .5).fillTriangle(X - R, Y, X - R * 1.8, Y - 4, X - R * 1.8, Y + 4); }
      if (e.stunT) for (let k = 0; k < 3; k++) { const a = now / 280 + k * 2.1; g.fillStyle(0xffe066, 1).fillCircle(X + Math.cos(a) * 12, by - 6 + Math.sin(a) * 3, 2.6); }
    }
    for (const [id, s] of this.enemies) if (!seen.has(id)) { s.destroy(); this.enemies.delete(id); }
  }
  heroSprite(i, k) {
    let v = this.heroSpr[i];
    if (!v || v.k !== k) {
      if (v) v.c.destroy();
      const M = MF.heroes[k], spr = this.add.sprite(0, 0, 'h_' + k).setOrigin(M.origin[0], M.origin[1]).setScale(HSC);
      const ring = this.add.image(0, 0, 'fx_circle_03').setScale(.28, .12).setTint(i === me ? 0xff7aa8 : 0x9b7bff).setAlpha(.9);
      const tag = this.add.text(0, 0, '', { fontFamily: FONT, fontSize: '11px', fontStyle: '800', color: '#fff', stroke: '#2b2238', strokeThickness: 4 }).setOrigin(.5, 1);
      const c = this.add.container(0, 0, [ring, spr, tag]);
      v = this.heroSpr[i] = { k, c, spr, ring, tag }; tag.y = -M.fh * HSC * M.origin[1] + 8;
    }
    return v;
  }
  syncHeroes(dt) {
    const now = this.time.now;
    S.heroes.forEach((h, i) => {
      const v = this.heroSprite(i, h.k);
      let x = h.x, y = h.y;
      if (role === 'guest' && i !== me) { h.vx = (h.vx ?? x) + (x - (h.vx ?? x)) * Math.min(1, dt * 10); h.vy = (h.vy ?? y) + (y - (h.vy ?? y)) * Math.min(1, dt * 10); x = h.vx; y = h.vy; }
      if (role === 'host' && i !== me) { h.vx = (h.vx ?? x) + (x - (h.vx ?? x)) * Math.min(1, dt * 12); h.vy = (h.vy ?? y) + (y - (h.vy ?? y)) * Math.min(1, dt * 12); x = h.vx; y = h.vy; }
      const X = wx(x), Y = wy(y);
      v.c.setPosition(X, Y).setDepth(Y + 1);
      const moving = i === me ? (JOY.on && Math.hypot(JOY.x, JOY.y) > .2) : h.a === 1;
      const atk = h.atkT > 0;
      const anim = `h_${h.k}_${atk ? 'atk' : moving ? 'walk' : 'idle'}_${h.f || 'down'}`;
      if (v.spr.anims.currentAnim?.key !== anim && !(v.spr.anims.currentAnim?.key?.includes('_atk_') && v.spr.anims.isPlaying && atk)) v.spr.play(anim, true);
      v.spr.setFlipX(!!h.fl);
      v.ring.rotation = now / 600;
      v.tag.setText(`${HEROES[h.k].e}Lv${h.lv}`);
      v.c.alpha = 1;
    });
    // clones
    while (this.cloneSpr.length > S.clones.length) this.cloneSpr.pop().destroy();
    S.clones.forEach((c, i) => {
      let s = this.cloneSpr[i];
      if (!s || s.k !== c.k) { if (s) s.destroy(); const M = MF.heroes[c.k]; s = this.cloneSpr[i] = this.add.sprite(0, 0, 'h_' + c.k).setOrigin(M.origin[0], M.origin[1]).setScale(HSC).setTint(0x6a4cff).setAlpha(.65); s.k = c.k; }
      s.setPosition(wx(c.x), wy(c.y)).setDepth(wy(c.y));
      const anim = `h_${c.k}_${c.atkT > 0 ? 'atk' : 'idle'}_${c.f || 'down'}`; if (s.anims.currentAnim?.key !== anim) s.play(anim, true); s.setFlipX(!!c.fl);
    });
  }
  // ---------- effects helpers ----------
  get BL() { return this.time.now < (this.addUntil || 0) ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL; }
  dim(ms = 900, a = .42) { const c = this.cameras.main; if (!this.dimR) this.dimR = this.add.rectangle(0, 0, 10, 10, 0x140a28, 1).setOrigin(0).setScrollFactor(0).setDepth(2500).setAlpha(0); this.dimR.setSize(GW, GH); this.tweens.killTweensOf(this.dimR); this.dimR.setAlpha(a); this.tweens.add({ targets: this.dimR, alpha: 0, delay: ms * .6, duration: ms * .4 }); this.addUntil = this.time.now + ms + 600; }
  burst(x, y, tex, tint, n = 14, speed = 120, life = 500, scale = .25) {
    const em = this.add.particles(0, 0, tex, { speed: { min: speed * .3, max: speed }, angle: { min: 0, max: 360 }, scale: { start: scale, end: 0 }, alpha: { start: 1, end: 0 }, lifespan: life, blendMode: this.BL, tint, emitting: false, rotate: { min: 0, max: 360 } }).setDepth(6000);
    em.explode(n, x, y); this.time.delayedCall(life + 100, () => em.destroy());
  }
  rune(x, y, r, tint, dur = 700, tex = 'fx_magic_02') {
    const im = this.add.image(x, y, tex).setTint(tint).setBlendMode(this.BL).setDepth(3).setAlpha(0);
    const sx = r * CW * 2 / 128, sy = r * CH * 2 / 128; im.setScale(sx * .3, sy * .3);
    this.tweens.add({ targets: im, scaleX: sx, scaleY: sy, alpha: 1, angle: 120, duration: dur * .4, ease: 'Back.Out' });
    this.tweens.add({ targets: im, alpha: 0, angle: 240, delay: dur * .6, duration: dur * .4, onComplete: () => im.destroy() });
    return im;
  }
  shock(x, y, r, tint) {
    const im = this.add.image(x, y, 'fx_circle_03').setTint(tint).setBlendMode(this.BL).setDepth(6000).setScale(.05);
    this.tweens.add({ targets: im, scaleX: r * CW * 2 / 128, scaleY: r * CH * 2 / 128, alpha: 0, duration: 450, ease: 'Cubic.Out', onComplete: () => im.destroy() });
  }
  flash(tint, a = .4, ms = 600) { const c = this.cameras.main, r = this.add.rectangle(c.scrollX + GW / 2, c.scrollY + GH / 2, GW, GH, tint, a).setDepth(9000).setBlendMode(this.BL); this.tweens.add({ targets: r, alpha: 0, duration: ms, onComplete: () => r.destroy() }); }
  proj(x1, y1, x2, y2, tex, tint, sc, ms, onDone, spin = true, trail = false) {
    const im = this.add.image(x1, y1, tex).setTint(tint).setScale(sc).setBlendMode(this.BL).setDepth(6000);
    im.rotation = Math.atan2(y2 - y1, x2 - x1);
    let em = null;
    if (trail) { em = this.add.particles(0, 0, tex, { follow: im, scale: { start: sc * .7, end: 0 }, alpha: { start: .8, end: 0 }, lifespan: 260, frequency: 30, blendMode: this.BL, tint }).setDepth(5999); }
    this.tweens.add({ targets: im, x: x2, y: y2, angle: spin ? im.angle + 540 : im.angle, duration: ms, ease: 'Linear', onComplete: () => { im.destroy(); if (em) { em.stop(); this.time.delayedCall(300, () => em.destroy()); } onDone && onDone(); } });
  }
  text(x, y, s, size = 16, col = '#fff', stroke = 6) { return this.add.text(x, y, s, { fontFamily: FONT, fontSize: size + 'px', fontStyle: '800', color: col, stroke: '#2b2238', strokeThickness: stroke, padding: { x: 4, y: 4 }, align: 'center' }).setOrigin(.5); }
  floatText(x, y, s, c = '#fff', size = 15) { const t = this.text(x, y, s, size, c, 5).setDepth(9500).setScale(.6); this.tweens.add({ targets: t, scale: 1, duration: 180, ease: 'Back.Out' }); this.tweens.add({ targets: t, y: y - 36, alpha: 0, delay: 400, duration: 800, onComplete: () => t.destroy() }); }
  heroXY(p) { const v = this.heroSpr[p]; return v ? { x: v.c.x, y: v.c.y - 26 } : null; }
  efx(k, x, y, size, o = {}) {
    if (!MF.efx || !MF.efx[k]) return null;
    const v = MF.efx[k], s = this.add.sprite(x, y, 'e_' + k, 0).setDepth(o.depth ?? 6100).setScale(size / v.fw * (o.sx || 1), size / v.fw * (o.sy || 1));
    if (o.add) s.setBlendMode(Phaser.BlendModes.ADD);
    if (o.rot) s.rotation = o.rot; if (o.tint) s.setTint(o.tint); if (o.flip) s.setFlipX(true);
    s.play({ key: 'E_' + k, timeScale: o.speed || 1 }); s.once('animationcomplete', () => s.destroy());
    return s;
  }
  spellEfx(f, sp, X, Y, HX, HY) {
    const M = SPFX[f.h] && SPFX[f.h][f.s]; if (!M) return;
    const R2 = (sp.r || 1.5) * CW * 2.6, [main, sub] = M;
    switch (sp.k) {
      case 'nuke': if (sp.self) this.efx(main, HX, HY + 10, R2); else this.time.delayedCall(560, () => this.efx(main, X, Y - 10, R2)); break;
      case 'rain': this.efx('rune', X, Y + 4, (sp.r + .5) * CW * 2.2, { depth: 4, speed: .5 }); for (let i = 0; i < f.c; i++) this.time.delayedCall(260 + i * 90, () => { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * sp.r; this.efx(main, X + Math.cos(a) * r * CW, Y + Math.sin(a) * r * CH - 10, 76); }); break;
      case 'beam': { const X2 = wx(f.x2), Y2 = wy(f.y2) - 10, L = Math.hypot(X2 - HX, Y2 - HY), n = Math.max(3, Math.round(L / 42)); for (let i = 1; i <= n; i++) { const t = i / n; this.time.delayedCall(i * 35, () => this.efx(main, HX + (X2 - HX) * t, HY + (Y2 - HY) * t, sp.w * CW * 2.6)); } if (sub) this.time.delayedCall(n * 35, () => this.efx(sub, X2, Y2, sp.w * CW * 4)); break; }
      case 'pull': this.efx(main, X, Y - 10, R2 * 1.1, { speed: .45 }); this.time.delayedCall(1500, () => this.efx(main, X, Y - 10, R2 * 1.1, { speed: .45 })); if (sub) this.time.delayedCall(2800, () => this.efx(sub, X, Y - 10, R2 * 1.2)); break;
      case 'zone': for (let t = 0; t < (f.t || 5); t += .9) this.time.delayedCall(t * 1000, () => this.efx(main, X + rnd(30) - 15, Y + rnd(16) - 8 - 8, R2 * .8)); break;
      case 'global': case 'freeze': { const c = this.cameras.main, glob = sp.k === 'global' || f.g; this.efx(main, glob ? c.scrollX + GW / 2 : X, glob ? c.scrollY + GH / 2 : Y - 10, glob ? Math.max(GW, GH) * .9 : R2, { depth: 6200 });
        if (sub) for (const e of S.enemies) { const p = posAt(e.vd ?? e.d, e.ln || 0); if (!glob && Math.hypot(p.x - f.x, p.y - f.y) > sp.r) continue; const ex = wx(p.x), ey = wy(p.y) - 16; if (!c.worldView.contains(ex, ey)) continue; this.time.delayedCall(200 + rnd(400), () => this.efx(sub, ex, ey, 84)); } break; }
      case 'heal': { const c = this.castle(); this.efx(main, c.x, c.y - 30, 220); break; }
      case 'shield': { const c = this.castle(); this.efx(main, c.x, c.y - 30, 240); break; }
      case 'buff': for (const v of this.heroSpr) this.efx(main, v.c.x, v.c.y - 30, 150); break;
      case 'clone': this.efx(main, HX + 30, HY + 10, 120); break;
      case 'chain': f.pts.slice(1).forEach(([x, y], i) => this.time.delayedCall(i * 60, () => this.efx(main, wx(x), wy(y) - 20, 110))); break;
    }
  }
  spellFx(f) {
    const sp = HEROES[f.h].sp[f.s], col = sp.col, X = wx(f.x), Y = wy(f.y), HX = wx(f.hx), HY = wy(f.hy) - 26;
    this.efx('rune', HX, HY + 26, 120, { depth: 4 }); this.spellEfx(f, sp, X, Y, HX, HY);
    Snd.play('wave'); this.dim(sp.k === 'global' || sp.k === 'freeze' || f.s === 4 ? 1500 : 1000, f.s >= 3 ? .5 : .38);
    this.rune(HX, HY + 26, 1.3, col, 800, 'fx_magic_01');
    switch (sp.k) {
      case 'nuke':
        this.rune(X, Y, sp.r, col, 900);
        if (sp.self) { // spin / quake around hero
          for (let i = 0; i < 3; i++) this.time.delayedCall(i * 90, () => { const s = this.add.image(HX, HY + 20, f.h === 'taro' && sp.stun ? 'fx_scorch_02' : 'fx_slash_03').setTint(col).setBlendMode(this.BL).setDepth(6000).setScale(.3); this.tweens.add({ targets: s, angle: 360, scaleX: sp.r * CW * 2 / 128, scaleY: sp.r * CH * 2 / 128, alpha: 0, duration: 420, onComplete: () => s.destroy() }); });
          this.shock(HX, HY + 26, sp.r, col); this.burst(HX, HY + 20, 'fx_spark_06', col, 26, 220);
          if (sp.stun) { this.cameras.main.shake(350, .012); Snd.play('boom'); }
        } else {
          const tex = f.h === 'mike' ? 'fx_flare_01' : f.h === 'shino' ? 'fx_fire_01' : 'fx_light_03';
          this.time.delayedCall(220, () => this.proj(X - 60, Y - 260, X, Y, tex, col, .7, 380, () => {
            Snd.play('boom'); this.shock(X, Y, sp.r * 1.2, col); this.burst(X, Y, 'fx_flare_01', col, 30, 260, 650, .4); this.burst(X, Y, 'fx_smoke_04', 0x9a8fb0, 10, 80, 900, .5);
            this.burst(X, Y, 'fx_star_04', 0xffffff, 16, 300, 500, .2); this.cameras.main.shake(260, .012); this.flash(col, .25, 400);
          }, f.h !== 'mike', true));
        }
        break;
      case 'rain': {
        const tex = { mike: 'fx_star_04', shiro: 'fx_spark_04', momo: 'fx_star_01', taro: 'fx_slash_02', shino: 'fx_twirl_02' }[f.h] || 'fx_star_04';
        this.rune(X, Y, sp.r, col, 1400 + f.c * 90, 'fx_magic_04');
        for (let i = 0; i < f.c; i++) this.time.delayedCall(250 + i * 90, () => { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * sp.r, tx = X + Math.cos(a) * r * CW, ty = Y + Math.sin(a) * r * CH; this.proj(tx + 30, ty - 200, tx, ty, tex, col, .3, 260, () => { this.burst(tx, ty, 'fx_spark_01', col, 8, 120, 350, .18); Snd.play('pop'); }, true, true); });
        break;
      }
      case 'beam': {
        const X2 = wx(f.x2), Y2 = wy(f.y2) - 10;
        const g = this.add.graphics().setDepth(6000).setBlendMode(this.BL);
        const cols = f.h === 'mike' ? [0xff6b6b, 0xffd43b, 0x69db7c, 0x4dabf7, 0xb197fc] : [col];
        const wpx = sp.w * CW;
        cols.forEach((c, i) => { g.lineStyle(wpx * (1 - i * .12), c, .55); g.lineBetween(HX, HY, X2, Y2); });
        g.lineStyle(wpx * .25, 0xffffff, .9); g.lineBetween(HX, HY, X2, Y2);
        g.alpha = 0; this.tweens.add({ targets: g, alpha: 1, duration: 90, yoyo: true, hold: 380, onComplete: () => g.destroy() });
        for (let i = 0; i <= 10; i++) { const t = i / 10; this.time.delayedCall(i * 25, () => this.burst(HX + (X2 - HX) * t, HY + (Y2 - HY) * t, f.h === 'taro' || f.h === 'shino' ? 'fx_flame_02' : 'fx_star_04', cols[i % cols.length], 6, 90, 450, .22)); }
        if (f.h === 'shino' || f.h === 'taro') { const big = this.add.image(HX, HY, f.h === 'shino' ? 'fx_fire_01' : 'fx_slash_03').setTint(col).setBlendMode(this.BL).setScale(.9).setDepth(6001); big.rotation = Math.atan2(Y2 - HY, X2 - HX); this.tweens.add({ targets: big, x: X2, y: Y2, duration: 420, onComplete: () => big.destroy() }); }
        this.cameras.main.shake(300, .01); Snd.play('zap'); this.flash(col, .2, 300);
        break;
      }
      case 'pull': {
        const im = this.add.image(X, Y, 'fx_twirl_01').setTint(col).setBlendMode(this.BL).setDepth(3).setScale(.1);
        this.tweens.add({ targets: im, scaleX: sp.r * CW * 2 / 128, scaleY: sp.r * CH * 2 / 128, angle: -1440, duration: 3000, onComplete: () => im.destroy() });
        this.tweens.add({ targets: im, alpha: 0, delay: 2600, duration: 400 });
        const em = this.add.particles(0, 0, 'fx_star_06', { x: { min: X - sp.r * CW, max: X + sp.r * CW }, y: { min: Y - sp.r * CH, max: Y + sp.r * CH }, moveToX: X, moveToY: Y, lifespan: 600, scale: { start: .2, end: 0 }, blendMode: this.BL, tint: [col, 0xffffff], frequency: 25 }).setDepth(6000);
        this.time.delayedCall(2800, () => { em.stop(); this.burst(X, Y, 'fx_flare_01', col, 30, 260, 600, .4); this.shock(X, Y, sp.r * 1.4, col); this.cameras.main.shake(300, .012); Snd.play('boom'); });
        this.time.delayedCall(3600, () => em.destroy());
        break;
      }
      case 'zone': {
        this.rune(X, Y, sp.r, col, f.t * 1000, f.h === 'shiro' ? 'fx_magic_05' : 'fx_magic_03');
        const em = this.add.particles(0, 0, f.h === 'shiro' ? 'fx_spark_04' : 'fx_flame_02', { x: { min: X - sp.r * CW * .8, max: X + sp.r * CW * .8 }, y: { min: Y - sp.r * CH * .8, max: Y + sp.r * CH * .8 },
          speedY: f.h === 'shiro' ? { min: 40, max: 90 } : { min: -120, max: -60 }, lifespan: 700, scale: { start: f.h === 'shiro' ? .15 : .35, end: 0 }, alpha: { start: .9, end: 0 }, blendMode: this.BL, tint: col, frequency: 22 }).setDepth(6000);
        this.time.delayedCall(f.t * 1000, () => { em.stop(); this.time.delayedCall(800, () => em.destroy()); });
        break;
      }
      case 'global': case 'freeze': {
        const global = sp.k === 'global' || f.g;
        this.flash(col, .5, 900);
        if (global) { const c = this.cameras.main; this.rune(c.scrollX + GW / 2, c.scrollY + GH / 2, 4, col, 1400, 'fx_magic_02'); }
        else this.rune(X, Y, sp.r, col, 1200, 'fx_magic_05');
        const tex = sp.k === 'freeze' ? 'fx_spark_04' : 'fx_flare_01';
        for (const e of S.enemies) { const p = posAt(e.vd ?? e.d, e.ln || 0); if (!global && Math.hypot(p.x - f.x, p.y - f.y) > sp.r) continue; this.time.delayedCall(rnd(300), () => this.burst(wx(p.x), wy(p.y) - 14, tex, col, 10, 140, 600, .3)); }
        this.cameras.main.shake(500, .014); Snd.play(sp.k === 'freeze' ? 'freeze' : 'boom');
        if (sp.heal) this.fx({ k: 'heal' });
        break;
      }
      case 'heal': this.fx({ k: 'heal' }); break;
      case 'shield': { const c = this.castle(); this.rune(c.x, c.y, 2, col, 900, 'fx_magic_05'); this.burst(c.x, c.y - 30, 'fx_spark_04', col, 24, 160); Snd.play('freeze'); break; }
      case 'buff': {
        this.flash(col, .2, 500); Snd.play('up');
        for (const s of this.towers.values()) this.burst(s.x, s.y - 40, 'fx_star_04', col, 6, 80, 600, .2);
        for (const v of this.heroSpr) this.rune(v.c.x, v.c.y, 1.2, col, 1000, 'fx_magic_01');
        break;
      }
      case 'clone': this.burst(HX, HY, 'fx_smoke_04', 0x6a4cff, 14, 100, 700, .4); Snd.play('emo'); break;
      case 'chain': {
        const g = this.add.graphics().setDepth(6000).setBlendMode(this.BL); const P = f.pts.map(([x, y]) => [wx(x), wy(y) - 16]);
        for (const [w, c] of [[9, col], [4, 0xffffff]]) { g.lineStyle(w, c, 1); g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [x, y] = P[i]; g.lineTo((a + x) / 2 + rnd(16) - 8, (b + y) / 2 + rnd(16) - 8); g.lineTo(x, y); } g.strokePath(); }
        P.slice(1).forEach(([x, y]) => this.burst(x, y, 'fx_spark_06', col, 10, 140, 400, .25));
        this.tweens.add({ targets: g, alpha: 0, duration: 380, onComplete: () => g.destroy() }); Snd.play('zap'); this.flash(col, .15, 250);
        break;
      }
    }
  }
  castle() { const [hx, hy] = MAP.house; return { x: wx(hx + .5), y: wy(hy) }; }
  fx(f) {
    switch (f.k) {
      case 'hshot': {
        const [tex, tint, sc] = HSHOT[f.h], [x1, y1, x2, y2] = f.a, X1 = wx(x1), Y1 = wy(y1) - 24, X2 = wx(x2), Y2 = wy(y2) - 14;
        if (!f.c || Math.random() < .5) this.time.delayedCall(f.h === 'taro' ? 0 : 150, () => this.efx(f.h === 'taro' ? 'swordhit' : 'h_' + f.h, X2, Y2, f.h === 'taro' ? 70 : 52));
        if (f.h === 'taro') { const s = this.add.image(X2, Y2, tex).setTint(tint).setBlendMode(this.BL).setScale(sc * .5).setDepth(6000); s.rotation = Math.random() * 6; this.tweens.add({ targets: s, scale: sc, alpha: 0, angle: s.angle + 90, duration: 220, onComplete: () => s.destroy() }); Snd.play('thud'); }
        else this.proj(X1, Y1, X2, Y2, tex, tint, sc, 160, () => this.burst(X2, Y2, 'fx_spark_01', tint, 4, 70, 250, .12), f.h !== 'shino', f.h === 'shino');
        if (!f.c) Snd.play(f.h === 'shiro' ? 'ice' : 'pew');
        break;
      }
      case 'shot': {
        const cfg = TSHOT[f.t] || ['fx_spark_01', 0xffffff, .2], [x1, y1, x2, y2] = f.a, X1 = wx(x1), Y1 = wy(y1) - 50, X2 = wx(x2), Y2 = wy(y2) - 14;
        this.recoil(f.tid);
        this.proj(X1, Y1, X2, Y2, cfg[0], cfg[1], cfg[2], Math.min(260, 90 + Math.hypot(X2 - X1, Y2 - Y1) * .6), () => { if (f.t === 0 || f.t === 3) this.efx('t_arrow', X2, Y2, 40); if (f.boom) { this.efx('t_boom', X2, Y2 - 6, f.boom * CW * 2.6); this.shock(X2, Y2, f.boom, cfg[1]); this.burst(X2, Y2, 'fx_smoke_04', 0xcccccc, 5, 60, 500, .25); Snd.play('boom'); } }, f.t !== 0, f.t === 6);
        Snd.play(f.t === 1 || f.t === 2 ? 'thud' : f.t === 4 ? 'ice' : 'pew');
        break;
      }
      case 'ring': { this.recoil(f.tid); const X = wx(f.x), Y = wy(f.y); this.shock(X, Y, f.r, f.c); Snd.play('ice'); break; }
      case 'zap': {
        this.recoil(f.tid);
        const g = this.add.graphics().setDepth(6000).setBlendMode(this.BL), P = f.pts.map(([x, y]) => [wx(x), wy(y) - 14]);
        for (const [w, c] of [[6, 0xffe066], [2, 0xffffff]]) { g.lineStyle(w, c, 1); g.beginPath(); g.moveTo(P[0][0], P[0][1] - 30); for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [x, y] = P[i]; g.lineTo((a + x) / 2 + rnd(12) - 6, (b + y) / 2 + rnd(12) - 6); g.lineTo(x, y); } g.strokePath(); }
        this.tweens.add({ targets: g, alpha: 0, duration: 220, onComplete: () => g.destroy() }); Snd.play('zap');
        break;
      }
      case 'spell': this.spellFx(f); break;
      case 'pop': {
        const X = wx(f.x), Y = wy(f.y) - 14, M = MF.monsters[f.ty], big = M.fw > 150 || f.el;
        this.burst(X, Y, 'fx_star_04', 0xffffff, big ? 24 : 8, big ? 220 : 110, 450, big ? .35 : .2); this.burst(X, Y, 'fx_smoke_04', 0xd8cfe8, big ? 10 : 4, 60, 700, big ? .6 : .3);
        Snd.play('pop');
        if (f.g && this.cameras.main.worldView.contains(X, Y)) { const t = this.text(X, Y - 10, `+${f.g}`, 12, '#ffe066', 4).setDepth(9500); this.tweens.add({ targets: t, y: Y - 40, alpha: 0, duration: 700, onComplete: () => t.destroy() }); }
        if (big) { this.cameras.main.shake(400, .015); this.flash(0xffffff, .4, 500); Snd.play('boom'); }
        break;
      }
      case 'txt': this.floatText(wx(f.x), wy(f.y) - 30, f.s, f.c); break;
      case 'build': { const X = wx(f.x + .5), Y = wy(f.y); this.efx('build', X, Y, 90, { depth: 4 }); this.burst(X, Y - 20, 'fx_star_04', 0xffe066, 12, 120, 500, .2); this.rune(X, Y, .7, 0xffe066, 600, 'fx_magic_01'); Snd.play(f.up ? 'up' : 'build'); if (f.up) this.floatText(X, Y - 70, 'Level Up!', '#ffe066', 13); break; }
      case 'lvup': {
        const v = this.heroSpr[f.p]; if (v) this.efx('lvup', v.c.x, v.c.y - 40, 150); if (v) { this.rune(v.c.x, v.c.y, 1.4, 0xffd43b, 1200, 'fx_magic_04'); this.burst(v.c.x, v.c.y - 30, 'fx_star_04', 0xffe066, 24, 180, 700, .25); this.floatText(v.c.x, v.c.y - 70, `LEVEL ${f.lv}!`, '#ffe066', 16); }
        if (f.p === me) { Snd.play('up'); toast(f.sp ? `🎉 Lv${f.lv}！あたらしいまほう：${f.sp}` : `🎉 Lv${f.lv} にあがった！`, 2600); }
        break;
      }
      case 'hurt': { const now = this.time.now; if (now - lastHurt > 250) { lastHurt = now; this.cameras.main.shake(160, .008); Snd.play('hurt'); } if (navigator.vibrate) try { navigator.vibrate(40); } catch (e) {} const c = this.castle(); this.burst(c.x, c.y - 40, 'fx_spark_01', 0xff6b6b, 8, 100); break; }
      case 'bubble': { const c = this.castle(); this.burst(c.x, c.y - 30, 'fx_spark_04', 0xa5d8ff, 6, 90); break; }
      case 'heal': { const c = this.castle(); this.rune(c.x, c.y, 2, 0xff8cc6, 1000, 'fx_magic_05'); for (let i = 0; i < 12; i++) this.time.delayedCall(i * 60, () => this.floatText(c.x + rnd(80) - 40, c.y - 30, '💖', '#ff8cc6', 18)); Snd.play('love'); break; }
      case 'boss': this.efx('boss', wx(f.x), wy(f.y) - 40, 200); this.burst(wx(f.x), wy(f.y) - 40, 'fx_flare_01', 0xff6b6b, 40, 300, 700, .4); this.cameras.main.shake(500, .02); break;
      case 'banner': {
        if (f.s.startsWith('Wave') && !f.s.includes('クリア')) Snd.play('wave');
        const c = this.cameras.main, t = this.text(GW / 2, GH * .35, f.s, f.big ? 26 : 22, f.big ? '#ffe066' : '#fff', 8).setScrollFactor(0).setDepth(9800).setScale(.4).setAlpha(0);
        this.tweens.add({ targets: t, scale: 1, alpha: 1, duration: 300, ease: 'Back.Out' }); this.tweens.add({ targets: t, alpha: 0, y: t.y - 30, delay: 1600, duration: 400, onComplete: () => t.destroy() });
        if (f.big) this.flash(0xff6b6b, .25, 600);
        break;
      }
      case 'love': {
        Snd.play('love'); this.dim(1600, .45); { const c0 = this.cameras.main; this.efx('love', c0.scrollX + GW / 2, c0.scrollY + GH / 2, Math.max(GW, GH) * .8, { depth: 6200 }); } this.flash(0xff8cc6, .5, 1300);
        const c = this.cameras.main;
        for (let i = 0; i < 30; i++) { const t = this.add.text(c.scrollX + rnd(GW), c.scrollY + GH + 20 + rnd(120), ['💖', '💕', '💞', '💗'][rnd(4)], { fontSize: 18 + rnd(16) + 'px', padding: { x: 2, y: 2 } }).setDepth(9700); this.tweens.add({ targets: t, y: c.scrollY - 40, x: t.x + rnd(60) - 30, duration: 1400 + rnd(800), onComplete: () => t.destroy() }); }
        for (const e of S.enemies) { const p = posAt(e.vd ?? e.d, e.ln || 0); this.burst(wx(p.x), wy(p.y) - 14, 'fx_star_01', 0xff8cc6, 8, 120, 600, .25); }
        this.rune(c.scrollX + GW / 2, c.scrollY + GH / 2, 4, 0xff8cc6, 1500, 'fx_magic_04'); c.shake(400, .012);
        break;
      }
      case 'emo': { Snd.play('emo'); const c = this.cameras.main, x = f.p === me ? GW * .7 : GW * .3; const t = this.add.text(x, GH - 20, (S.heroes[f.p] ? HEROES[S.heroes[f.p].k].e : '') + f.s, { fontSize: '40px', padding: { x: 6, y: 6 } }).setOrigin(.5).setScrollFactor(0).setDepth(9900); this.tweens.add({ targets: t, y: GH * .35, duration: 1600, ease: 'Sine.Out' }); this.tweens.add({ targets: t, alpha: 0, delay: 1300, duration: 500, onComplete: () => t.destroy() }); break; }
      case 'gift': Snd.play('coin'); toast(`💸 ${f.n}🪙 おくったよ`); break;
      case 'msg': if (f.p === me || (S && S.solo)) toast(f.s, 2500); break;
      case 'restart': this.resetWorld(); break;
      case 'cutin': cutin(f); break;
      case 'portals': PATHS.slice(0, f.n).forEach(P => { const a = P.pts[0], b = P.pts[1], x = wx(Math.max(.5, Math.min(MAP.cols - .5, a.x))), y = wy(Math.max(-1.6, a.y)); this.efx('rune', x, y, 110, { depth: 4, speed: .6 }); this.efx('boss', x, y - 20, 120); }); break;
      case 'heal2': { const X = wx(f.x), Y = wy(f.y) - 20; if (!this.cameras.main.worldView.contains(X, Y)) break; this.burst(X, Y, 'fx_spark_04', 0x69db7c, 6, 60, 600, .18); const t = this.text(X, Y - 14, '+', 16, '#69db7c', 4).setDepth(9500); this.tweens.add({ targets: t, y: Y - 40, alpha: 0, duration: 700, onComplete: () => t.destroy() }); break; }
      case 'shbreak': { const s2 = this.enemies.get(f.id); if (s2) { this.burst(s2.x, s2.y - 20, 'fx_spark_04', 0x74c0fc, 14, 160, 450, .22); Snd.play('ice'); } break; }
    }
  }
  recoil(id) { const s = id && this.towers.get(id); if (!s || s.rec) return; s.rec = 1; this.tweens.add({ targets: s, scaleY: TSC * .9, duration: 60, yoyo: true, onComplete: () => s.rec = 0 }); }
  update(time, delta) {
    if (!S || !PATH) return;
    const dt = Math.min(delta / 1000, .1);
    // own hero movement (local, responsive)
    const h = S.heroes[me];
    if (h) {
      if (!local) local = { x: h.x, y: h.y, f: h.f, fl: h.fl };
      const mv = JOY.on && Math.hypot(JOY.x, JOY.y) > .2;
      if (mv) {
        const sp = 3.4;
        local.x = Math.max(.3, Math.min(MAP.cols - .3, local.x + JOY.x * sp * dt));
        local.y = Math.max(-1.5, Math.min(MAP.rows + .5, local.y + JOY.y * sp * dt * (CW / CH) * .85));
        if (Math.abs(JOY.x) > Math.abs(JOY.y) * .8) { local.f = 'right'; local.fl = JOY.x < 0 ? 1 : 0; } else { local.f = JOY.y > 0 ? 'down' : 'up'; local.fl = 0; }
      } else if (h.atkT > 0 && h.f) { local.f = h.f; local.fl = h.fl; }
      h.x = local.x; h.y = local.y; h.f = local.f; h.fl = local.fl; h.a = mv ? 1 : 0;
      if (role === 'guest') { this.posT -= dt; if (this.posT <= 0) { this.posT = .066; send({ t: 'pos', x: r2(local.x), y: r2(local.y), f: local.f, fl: local.fl, m: h.a }); } }
      if (this.follow) { const c = this.cameras.main, tx = wx(local.x) - GW / 2, ty = wy(local.y) - GH * .55; c.setScroll(c.scrollX + (tx - c.scrollX) * Math.min(1, dt * 6), c.scrollY + (ty - c.scrollY) * Math.min(1, dt * 6)); }
    }
    if (isAuth() && S.status === 'wave') { let left = dt * S.speed; while (left > 0) { const s = Math.min(.05, left); step(s); left -= s; if (S.status !== 'wave') break; } }
    if (role === 'host') { this.netT -= dt; if (this.netT <= 0) { this.netT = .1; send(snapshot()); } }
    else if (role === 'solo') fxq.length = 0;
    this.syncTowers(); this.syncEnemies(dt); this.syncHeroes(dt);
    // zones glow + shield
    const zg = this.zoneG; zg.clear();
    for (const z of S.zones) { zg.fillStyle(z.c || 0xff8cc6, .16 + Math.sin(time / 120) * .05).fillEllipse(wx(z.x), wy(z.y), z.r * CW * 2, z.r * CH * 2); }
    const sh = this.shieldG; sh.clear();
    if (S.shieldT > 0) { const c = this.castle(), r = 60 + Math.sin(time / 200) * 3; sh.fillStyle(0xa5d8ff, .25).fillEllipse(c.x, c.y - 30, r * 2, r * 1.7); sh.lineStyle(4, 0xffffff, .8).strokeEllipse(c.x, c.y - 30, r * 2, r * 1.7); }
    if (this.bloom) { const on = time < (this.addUntil || 0); if (this.bloom.parallelFilters.active !== on) this.bloom.parallelFilters.active = on; }
    this.hudT -= dt; if (this.hudT <= 0) { this.hudT = .15; renderHud(); miniDraw(); }
  }
}

// ---------------- boot ----------------
fetch('manifest.json' + V).then(r => r.json()).then(m => {
  MF = m; MAP = m.map; CW = MAP.CW; CH = MAP.CH; OFFY = MAP.offY; MAPW = MAP.w; MAPH = MAP.h;
  buildPath();
  new Phaser.Game({ type: Phaser.AUTO, parent: 'map', width: 480, height: 640, backgroundColor: '#7ecef4', scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, render: { antialias: true }, scene: Main, banner: false });
});
$('bCreate').onclick = host;
$('bJoin').onclick = () => { const c = $('iCode').value.trim().toUpperCase(); if (c.length === 5) join(c); else toast('コードを5もじ いれてね'); };
$('bSolo').onclick = solo;
$('bBack').onclick = () => { if (peer) peer.destroy(); peer = null; conn = null; showLobby('lHome'); };
$('bShare').onclick = () => {
  const code = $('codeBig').textContent; if (!code) return;
  const url = location.href.split(/[?#]/)[0] + '?r=' + code, text = '⚔️ いっしょに おしろをまもろう！💞';
  if (navigator.share) navigator.share({ title: 'おうちをまもろう', text, url }).catch(() => {});
  else navigator.clipboard.writeText(url).then(() => toast('🔗 リンクをコピーしたよ')).catch(() => toast(url, 5000));
};
{ const r = new URLSearchParams(location.search).get('r'); if (r && /^[A-Z0-9]{5}$/i.test(r)) { $('iCode').value = r.toUpperCase(); const go = () => scene ? join(r.toUpperCase()) : setTimeout(go, 300); setTimeout(go, 300); } }
