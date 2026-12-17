'use strict';
// ============ おうちをまもろう v5 — co-op open-field hex tower defense (Phaser 4 + PeerJS) ============
const $ = id => document.getElementById(id);
const rnd = n => Math.floor(Math.random() * n);
const PRE = 'ctd5-v1-';
const V = "?v=13";
let MF = null, MAP = null, MAPW = 1274, MAPH = 927, PPU = 26, SN = .766, CS = .643, CW = 52, CH = 40;

// ---------------- data ----------------
const HEROES = {
  mike: { n: 'ミケ', e: '🐱', el: 'wind', role: 'かぜのまほうつかい', desc: 'かぜで てきを ふきとばす', atk: { d: 13, r: 3.4, rt: .5, hs: .8 }, sp: [
    { n: 'かまいたち', e: '🌪️', lv: 2, cd: 10, k: 'beam', len: 7, w: 1.3, d: 200, col: 0x63e6be },
    { n: 'たつまき', e: '🌀', lv: 4, cd: 20, k: 'pull', r: 2.4, d: 380, col: 0x96f2d7 },
    { n: 'しっぷう', e: '💨', lv: 6, cd: 16, k: 'nuke', self: 1, r: 2.6, d: 220, kb: 6, col: 0x38d9a9 },
    { n: 'エアロレイン', e: '🍃', lv: 8, cd: 22, k: 'rain', r: 2.8, c: 18, d: 95, col: 0xb2f2bb },
    { n: 'ハリケーン', e: '🌪️', lv: 10, cd: 60, k: 'global', d: 950, kb: 3, col: 0x20c997 },
    { n: 'ゴッドトルネード', e: '🌪️', lv: 99, cd: 50, k: 'tornado', dl: 2.2, r: 4.2, t: 5, d: 2600, kb: 7, ps: 2.6, mv: .45, lift: 1, col: 0x38d9a9 },
    { n: '千の風刃', e: '🌪️', lv: 99, cd: 45, k: 'wblade', dl: 1.4, len: 15, w: 3.6, d: 2400, kb: 2.5, spd: 16, col: 0x63e6be }] },
  shiro: { n: 'シロ', e: '🦊', el: 'ice', role: 'こおりのきつね', desc: 'てきを こおらせて おそくする', atk: { d: 10, r: 3.2, rt: .5, slow: .35, hs: .8 }, sp: [
    { n: 'つららのみち', e: '🧊', lv: 2, cd: 11, k: 'beam', len: 7, w: 1.2, d: 160, slow: .55, col: 0x74c0fc },
    { n: 'フリーズ', e: '❄️', lv: 4, cd: 22, k: 'freeze', r: 3, t: 3, d: 80, col: 0xa5d8ff },
    { n: 'ブリザード', e: '🌨️', lv: 6, cd: 24, k: 'zone', r: 2.8, t: 6, dps: 80, slow: .55, col: 0xd0ebff },
    { n: 'ひょうざん', e: '🏔️', lv: 8, cd: 26, k: 'nuke', r: 2, d: 560, stun: 1.5, col: 0x4dabf7 },
    { n: 'ぜったいれいど', e: '💠', lv: 10, cd: 60, k: 'freeze', r: 0, t: 4, d: 560, col: 0x99e9f2 }] },
  momo: { n: 'モモ', e: '🐰', el: 'light', role: 'ひかりのうさぎ', desc: 'ひかりで いやして まもる', atk: { d: 10, r: 3.2, rt: .45, hs: .8 }, sp: [
    { n: 'いやしのひかり', e: '💖', lv: 2, cd: 30, k: 'heal', c: 3, col: 0xffd43b },
    { n: 'ひかりのたて', e: '🛡️', lv: 4, cd: 40, k: 'shield', t: 8, col: 0xffec99 },
    { n: 'てんしのつばさ', e: '🪽', lv: 6, cd: 32, k: 'buff', t: 10, col: 0xfff3bf },
    { n: 'ひかりのや', e: '🏹', lv: 8, cd: 22, k: 'rain', r: 3, c: 22, d: 90, col: 0xffe066 },
    { n: 'てんごくのとびら', e: '👼', lv: 10, cd: 70, k: 'global', d: 700, heal: 5, col: 0xfcc419 }] },
  kuro: { n: 'クロ', e: '🐈‍⬛', el: 'dark', role: 'やみのにんじゃ', desc: 'かげぶんしん 5たい', atk: { d: 7, r: 3, rt: .3, multi: 2, hs: .8 }, sp: [
    { n: 'かげしゅりけん', e: '🌀', lv: 2, cd: 10, k: 'nuke', self: 1, r: 2.1, d: 140, col: 0x9775fa },
    { n: 'かげぶんしん', e: '👥', lv: 4, cd: 28, k: 'clone', c: 5, t: 10, col: 0x7048e8 },
    { n: 'やみのあな', e: '🕳️', lv: 6, cd: 22, k: 'pull', r: 2.4, d: 400, col: 0xbe4bdb },
    { n: 'かげぎり', e: '🗡️', lv: 8, cd: 18, k: 'beam', len: 8, w: 1.1, d: 420, col: 0xda77f2 },
    { n: 'しんげつ', e: '🌑', lv: 10, cd: 60, k: 'freeze', r: 0, t: 4, d: 520, col: 0x862e9c }] },
  taro: { n: 'モカ', e: '🐻', el: 'stone', role: 'いわのくまきし', desc: 'じめんを たたいて まとめてこうげき', atk: { d: 28, r: 1.4, rt: .7, splash: 1.2 }, sp: [
    { n: 'グランドスラム', e: '🔨', lv: 2, cd: 8, k: 'nuke', self: 1, r: 2, d: 190, stun: .6, col: 0xd9a066 },
    { n: 'いわのとげ', e: '🪨', lv: 4, cd: 14, k: 'beam', len: 7, w: 1.2, d: 240, stun: .8, col: 0xc0895e },
    { n: 'アースクエイク', e: '🌋', lv: 6, cd: 20, k: 'nuke', self: 1, r: 3.2, d: 240, stun: 2, col: 0xb08968 },
    { n: 'いわおとし', e: '☄️', lv: 8, cd: 22, k: 'rain', r: 2.6, c: 12, d: 170, col: 0x9c7a5b },
    { n: 'ゴーレムスタンプ', e: '🗿', lv: 10, cd: 55, k: 'nuke', r: 3.5, d: 1400, stun: 2.5, col: 0xffc078 },
    { n: '大地の怒り', e: '⛰️', lv: 99, cd: 50, k: 'spikes', dl: 1.6, len: 6, w: 1.6, r: 3.4, d: 2600, stun: 1.6, kb: 3, col: 0xd9a066 },
    { n: '天割り', e: '☄️', lv: 99, cd: 55, k: 'meteor', dl: 1.8, r: 4.6, d: 3000, pet: 2.4, kb: 2, col: 0xffc94d }] },
  shino: { n: 'シノ', e: '🐺', el: 'fire', role: 'ほのおのおおかみ', desc: 'もえるひのたま', atk: { d: 15, r: 3.6, rt: .75, burn: 6, hs: .8 }, sp: [
    { n: 'ファイアボール', e: '🔥', lv: 2, cd: 9, k: 'nuke', r: 1.5, d: 170, burn: 20, col: 0xff922b },
    { n: 'ほのおのみち', e: '🛤️', lv: 4, cd: 16, k: 'beam', len: 7, w: 1.2, d: 140, burn: 40, col: 0xff6b3d },
    { n: 'ひばしら', e: '🕯️', lv: 6, cd: 20, k: 'zone', r: 1.8, t: 5, dps: 120, col: 0xff4d4d },
    { n: 'フェニックス', e: '🐦‍🔥', lv: 8, cd: 30, k: 'beam', len: 12, w: 1.6, d: 620, burn: 50, col: 0xffa94d },
    { n: 'メテオストーム', e: '🌋', lv: 10, cd: 60, k: 'rain', r: 3.4, c: 16, d: 300, burn: 40, big: 1, col: 0xfa5252 }] },
};
const ELC = { fire: 0xff6b3d, ice: 0x74c0fc, wind: 0x38d9a9, stone: 0xc0895e, light: 0xffd43b, dark: 0x9775fa };
const ELN = { fire: 'ほのお', ice: 'こおり', wind: 'かぜ', stone: 'いわ', light: 'ひかり', dark: 'やみ' };
const HKEYS = Object.keys(HEROES);
const EE = { fire: '🔥', ice: '❄️', wind: '🌪️', stone: '🪨', light: '✨', dark: '🌑' };
const LOVE = { n: 'ラブパワー', e: '💞' };
// ---- v40 spell cards: 18 basic spells (3 per element). Level-ups give a pick of 3 cards; the same spell 4 times = its ULTIMATE ----
const DEV = /[?&]dev=1/.test(location.search);
HEROES.shino.sp.push({ n: 'エクスプロージョン', e: '💥', lv: 99, cd: 60, k: 'nuke', dl: 4.22, r: 8.8, d: 2300, burn: 60, stun: 1.2, kb: 6, col: 0xff2a3a });
HEROES.shino.sp.push({ n: 'ファイアブラスト', e: '🔥', lv: 99, cd: 50, k: 'blast', dl: 2.42, len: 18, w: 3.6, d: 2400, bt: 2, burn: 40, kb: 1.4, col: 0xff3a1a });
// ---- v67 ❄️✨🌑 redesign (DEV first): each element gets 2 anime spells; sp[5]/sp[6] hold the MAX forms ----
HEROES.shiro.sp.push({ n: '千年氷華', e: '🪷', lv: 99, cd: 55, k: 'mirror', dl: 2.6, r: 4.4, R: 12, d: 2600, frz: 1.8, kb: 1.6, col: 0x9be7ff });
HEROES.shiro.sp.push({ n: '九尾氷神', e: '🦊', lv: 99, cd: 60, k: 'fox', dl: 2.2, r: 11, d: 2400, life: 15, col: 0xbfe9ff });
HEROES.momo.sp.push({ n: '日月天宮', e: '☀️', lv: 99, cd: 60, k: 'barrier', dl: 1.8, r: 11, d: 1500, heal: 6, buff: 8, br: 16.5, bt: 12, burn: 90, col: 0xffe066 });
HEROES.momo.sp.push({ n: '天の川', e: '🌌', lv: 99, cd: 55, k: 'prism', dl: .9, r: 12, c: 40, d: 260, col: 0xb6a7ff });
HEROES.momo.sp.push({ n: '千剣・天光', e: '⚔️', lv: 99, cd: 60, k: 'swords', dl: 4.3, r: 15, g: 50, c: 500, fire: 7, d: 75, fin: 700, col: 0xffe8a8 }); // sp[7]: 50 gates behind Momo, 500 swords of light (天の川 sp[6] kept for a later star spell)
HEROES.kuro.sp.push({ n: '月蝕', e: '🌘', lv: 99, cd: 55, k: 'bind', dl: .35, r: 11, c: 60, d: 2800, bt: 1.7, col: 0xff2a4a });
HEROES.kuro.sp.push({ n: '黒猫領域展開', e: '🐈‍⬛', lv: 99, cd: 60, k: 'domain', dl: .8, r: 5, t: 4.2, dps: 520, slow: .75, d: 1800, col: 0x7b2cbf });
HEROES.kuro.sp.push({ n: '黒月', e: '🌑', lv: 99, cd: 60, k: 'yami', dl: 3.6, len: 34, d: 3200, sh: 2.6, w: 6, col: 0x7b2cbf }); // sp[7]: one darkness-cloaked katana stroke that splits the world, sheathe → everything on the line is cut (Yami-inspired)
const SPL = { // id: [hero whose spell it is, slot, ultimate: a slot number = that hero's ★ ult, or [name, emoji] = a powered-up form]
  f0: ['shino', 5, 5, [{ r: 1.6, d: 230, burn: 20, dl: .7, cd: 9, stun: 0, kb: 0 }, { r: 2, d: 360, burn: 25, dl: .85, cd: 9, stun: 0, kb: 1 }, { r: 2.6, d: 560, burn: 30, dl: 1, cd: 10, stun: .3, kb: 2 }]], f1: ['shino', 6, 6, [{ len: 5, w: 1, d: 260, bt: .8, dl: .55, cd: 10, kb: .4, burn: 15 }, { len: 6.5, w: 1.25, d: 420, bt: 1, dl: .7, cd: 10, kb: .5, burn: 20 }, { len: 8.5, w: 1.5, d: 650, bt: 1.3, dl: .85, cd: 11, kb: .7, burn: 25 }]], // f2: ['shino', 2, ['インフェルノ', '🔥']], (paused)
  i0: ['shiro', 5, 5, [{ n: '氷鏡', e: '🪞', r: 1.6, d: 300, dl: .5, cd: 10, slow: .5, n6: 6 }, { n: '氷鏡', e: '🪞', r: 2, d: 470, dl: .55, cd: 10, slow: .55, n6: 6 }, { n: '氷鏡', e: '🪞', r: 2.5, d: 720, dl: .6, cd: 11, slow: .6, n6: 6 }]],
  i1: ['shiro', 6, 6, [{ n: '狐火', e: '🦊', r: 6, c: 3, d: 150, dl: .35, cd: 9, slow: .5 }, { n: '狐火', e: '🦊', r: 6.5, c: 4, d: 210, dl: .35, cd: 9, slow: .55 }, { n: '狐火', e: '🦊', r: 7, c: 5, d: 290, dl: .35, cd: 10, slow: .6 }]], // i2: ['shiro', 2, ['ダイヤモンドダスト', '💎']], (paused)
  w0: ['mike', 5, 5, [{ r: 1.4, t: 2.2, d: 280, dl: .5, cd: 12, kb: 2, ps: 1.4, mv: 0 }, { r: 1.8, t: 2.6, d: 440, dl: .6, cd: 12, kb: 2.5, ps: 1.7, mv: 0 }, { r: 2.3, t: 3, d: 680, dl: .75, cd: 13, kb: 3, ps: 2, mv: 0 }]], w1: ['mike', 6, 6, [{ n: 'かまいたち', len: 7, w: 1.3, d: 240, dl: .3, cd: 8, kb: .6, spd: 16 }, { n: 'かまいたち', len: 8.5, w: 1.7, d: 380, dl: .35, cd: 8, kb: .8, spd: 17 }, { n: 'かまいたち', len: 10, w: 2.2, d: 580, dl: .4, cd: 9, kb: 1, spd: 18 }]], // w2: ['mike', 2, ['神風', '💨']], (paused: 2 spells per element for now)
  s0: ['taro', 5, 5, [{ n: 'ロックウェーブ', len: 6, w: 1.2, d: 260, dl: .45, cd: 10, stun: .6, kb: .4 }, { n: 'ロックウェーブ', len: 7.5, w: 1.5, d: 400, dl: .5, cd: 10, stun: .7, kb: .5 }, { n: 'ロックウェーブ', len: 9, w: 1.8, d: 620, dl: .55, cd: 11, stun: .8, kb: .6 }]], s1: ['taro', 6, 6, [{ n: 'メテオロック', r: 1.5, d: 320, dl: .9, cd: 12, pet: .8 }, { n: 'メテオロック', r: 1.9, d: 500, dl: 1, cd: 12, pet: 1 }, { n: 'メテオロック', r: 2.4, d: 760, dl: 1.1, cd: 13, pet: 1.2 }]], // s2: ['taro', 2, 4], (paused)
  l0: ['momo', 5, 5, [{ n: '日月の結界', e: '🌗', r: 5.25, t: 6, d: 70, heal: 1, push: 2.2, burn: 20, dl: .8, cd: 14 }, { n: '日月の結界', e: '🌗', r: 6, t: 7, d: 100, heal: 2, push: 2.6, burn: 30, dl: .8, cd: 14 }, { n: '日月の結界', e: '🌗', r: 6.75, t: 8, d: 140, heal: 3, push: 3, burn: 45, dl: .8, cd: 15 }]], /* l1: ['momo', 1, ['聖域', '🛡️']], (paused) */
  l2: ['momo', 7, 7, [{ n: '光剣召喚', e: '🗡️', r: 9, g: 3, c: 6, fire: .5, d: 110, fin: 0, dl: 1.6, cd: 9 }, { n: '光剣召喚', e: '🗡️', r: 9.5, g: 5, c: 12, fire: .7, d: 120, fin: 0, dl: 1.6, cd: 9 }, { n: '光剣召喚', e: '🗡️', r: 10, g: 7, c: 21, fire: .9, d: 130, fin: 0, dl: 1.6, cd: 10 }]], // (プリズム/天の川 parked: sp[6])
  d0: ['kuro', 7, 7, [{ n: '宵断ち', e: '🌒', r: 8, c: 1, len: 7, w: 1.3, d: 330, dl: .45, cd: 9 }, { n: '宵断ち', e: '🌒', r: 8.5, c: 2, len: 8, w: 1.4, d: 430, dl: .45, cd: 9 }, { n: '宵断ち', e: '🌒', r: 9, c: 3, len: 9, w: 1.5, d: 570, dl: .45, cd: 10 }]], // (影縫い/月蝕 = kuro sp[5] parked)
  d1: ['kuro', 6, 6, [{ n: '影領域', e: '🕳️', r: 1.8, t: 3.5, dps: 110, slow: .5, d: 0, dl: .3, cd: 13 }, { n: '影領域', e: '🕳️', r: 2.2, t: 4, dps: 160, slow: .55, d: 0, dl: .3, cd: 13 }, { n: '影領域', e: '🕳️', r: 2.6, t: 4.5, dps: 230, slow: .6, d: 0, dl: .3, cd: 14 }]], // d2: ['kuro', 2, 4], (paused)
};
const SPIDS = Object.keys(SPL), MAXSL = 5, MAXLV = 25, START_SP = { shino: 'f0', shiro: 'i0', mike: 'w0', taro: 's0', momo: 'l2', kuro: 'd0' };
const spEl = id => HEROES[SPL[id][0]].el;
// what a slot casts at a level → { def (scaled numbers), h, s (whose VFX), u (ultimate), big (★), n, e, lv }
function spAt(id, lv) {
  const [hk, s, ult, LVT] = SPL[id], base = LVT && lv < 4 ? { ...HEROES[hk].sp[s], ...LVT[lv - 1] } : HEROES[hk].sp[s];
  if (lv >= 4 && typeof ult === 'number') { const d = HEROES[hk].sp[ult]; return { def: { ...d, cd: Math.max(d.cd, 45) }, h: hk, s: ult, u: 1, big: 1, n: d.n, e: d.e, lv, col: d.col }; }
  if (LVT) return { def: { ...base }, h: hk, s, u: 0, big: 0, n: base.n, e: base.e, lv, col: base.col };
  const k = [1, 1, 1.4, 1.85, 3][lv], g = [1, 1, 1.2, 1.4, 1.75][lv], def = { ...base };
  for (const a of ['d', 'dps']) if (def[a]) def[a] = Math.round(def[a] * k);
  for (const a of ['r', 'len', 'w']) if (def[a]) def[a] = +(def[a] * g).toFixed(2);
  if (def.c) def.c = def.k === 'heal' ? def.c + (lv - 1) * 2 : def.k === 'clone' ? (lv >= 4 ? 10 : def.c) : Math.round(def.c * g * (lv >= 3 ? 1.2 : 1));
  if (def.t) def.t = +(def.t * (1 + .25 * (lv - 1))).toFixed(1);
  if (def.stun) def.stun = +(def.stun * (1 + .2 * (lv - 1))).toFixed(1);
  if (lv >= 4) def.cd = Math.max(30, Math.round(def.cd * 1.8));
  const u = lv >= 4 ? 1 : 0; return { def, h: hk, s, u, big: 0, n: u ? ult[0] : base.n, e: u ? ult[1] : base.e, lv, col: base.col };
}
// card codes: 'n:f1' new spell, 'u:f1' level up, 'g' gold (when nothing is left to take)
function rollSpellCards(h) {
  const el = HEROES[h.k].el, have = new Set(h.sl.map(o => o.id)), c = [];
  for (const o of h.sl) if (o.lv < 4) c.push(['u:' + o.id, spEl(o.id) === el ? 2.2 : 1.5]);
  if (h.sl.length < MAXSL) for (const id of SPIDS) if (!have.has(id)) c.push(['n:' + id, spEl(id) === el ? 1.6 : .8]);
  const out = []; while (out.length < 3 && c.length) { let t = c.reduce((a, x) => a + x[1], 0) * Math.random(), i = 0; while (i < c.length - 1 && (t -= c[i][1]) > 0) i++; out.push(c.splice(i, 1)[0][0]); }
  if (!out.length) out.push('g'); return out;
}
function cardInfo(card, h) { // for the UI: { id, lv (after taking), A }
  if (card === 'g') return { g: 1 };
  const [t, id] = card.split(':'), cur = h && h.sl.find(o => o.id === id), lv = t === 'u' ? (cur ? cur.lv + 1 : 2) : 1;
  return { id, lv, t, A: spAt(id, lv) };
}

const TW = [
  { n: 'アローやぐら', cost: 50, r: 2.8, d: 9, rt: .55, air: 1, arrow: 1, col: 0xffd8a8, desc: 'はやうち・1たいずつ', b: ['3れんや', 'つらぬきや（よろいOK）'] },
  { n: 'たいほう', cost: 100, r: 2.5, d: 20, rt: 1.6, splash: .9, col: 0x495057, desc: 'まとめてドカン · そらはだめ', b: ['れんしゃ（2ばいはやい）', 'おおだま（ひろい）'] },
  { n: 'カタパルト', cost: 140, r: 4.6, d: 46, rt: 2.6, strong: 1, splash: .5, col: 0x8d6e63, desc: 'とおくまで · ボスにきく', b: ['スナイパー（とおく）', 'ばくだん（ひろい）'] },
  { n: 'ガトリング', cost: 80, r: 2.3, d: 4, rt: .18, air: 1, col: 0xced4da, desc: 'ものすごい はやうち', b: ['ダブル（2たい）', 'ほのおだん（もやす）'] },
  { n: 'こおりのとう', cost: 70, r: 2.3, d: 3, rt: .9, air: 1, slow: .4, col: 0x74c0fc, desc: 'てきをおそくする', b: ['こおりづけ（もっとおそく）', 'ふぶき（ぜんぶ）'] },
  { n: 'いかずちのとう', cost: 110, r: 2.5, d: 11, rt: 1.2, air: 1, chain: 3, col: 0xffe066, desc: 'つぎつぎ とびうつる', b: ['10れんさ', 'あらし（2ばいはやい）'] },
  { n: 'ほのおのとう', cost: 100, r: 1.9, d: 3, rt: 1, burn: 7, splash: .6, col: 0xff6b6b, desc: 'もやしつづける · そらはだめ', b: ['かざん（2ばい）', 'ドラゴン（そらOK）'] },
  { n: 'きんこう', cost: 120, gold: 1, col: 0xffd43b, desc: '🏦 Waveごとに コインがでる（てきを たおしても コインは でないよ）· 2こめからは たかくなる', b: ['ぎんこう（りそく）', 'ふくぶくろ（ランダム）'] },
  { n: 'はたのとう', cost: 120, r: 1.6, buff: .3, col: 0xd0bfff, desc: 'まわりのタワーを はやくする', b: ['しんぐん（もっとはやく）', 'いやし（❤️かいふく）'] },
  { n: 'ねむりのとう', cost: 90, r: 2.3, d: 2, rt: 3, air: 1, sleep: 1.5, col: 0xb197fc, desc: 'てきを ねむらせる', b: ['ねむりのわ（ぜんぶ）', 'ながれぼし（つよい）'] },
  { n: 'ナイトのとりで', cost: 110, tt: 'knight', col: 0xff922b, desc: '🛡️ ナイトが かえるようになる · Lvで ナイトが つよくなる', b: ['てっぺき（HP+40%）', 'けんせい（こうげき+40%）'] },
  // v102: troop towers — each one unlocks buying its soldier type (🚩 へいし, prep only) and makes them stronger with its level; archer & mage towers also shoot
  { n: 'アーチャーのとう', cost: 110, tt: 'archer', r: 2.6, d: 6, rt: .8, air: 1, col: 0x8ce99a, desc: '🏹 アーチャーが かえる · じぶんも やをうつ', b: ['ながゆみ（HP+40%）', 'れんしゃ（こうげき+40%）'] },
  { n: 'タンクのとりで', cost: 140, tt: 'tank', col: 0xadb5bd, desc: '🪨 タンクが かえる · かたくて てきを とめる', b: ['てつのたて（HP+40%）', 'とつげき（こうげき+40%）'] },
  { n: 'ロボットこうじょう', cost: 220, tt: 'robot', col: 0x4dd4ac, desc: '🤖 ロボットが かえる（10たいまで）· そらのてきも うつ', b: ['そうこう（HP+40%）', 'ビーム（こうげき+40%）'] },
  { n: 'まほうのとう', cost: 150, tt: 'mage', r: 2.4, d: 9, rt: 1.4, splash: .6, air: 1, col: 0xb197fc, desc: '🔮 まほうつかいが かえる · じぶんも まほうをうつ', b: ['けんじゃ（HP+40%）', 'だいまほう（こうげき+40%）'] },
  { n: 'うちゅうせんきち', cost: 200, r: 3.6, d: 8, rt: .5, air: 1, ship: 1, col: 0x66d9e8, desc: '🚀 うちゅうせんが とびたって レーザー · そらのてきに 2ばい', b: ['せんたい（4き）', 'ぼかん（ビーム）'] },
  { n: 'まほうのみせ', cost: 150, mshop: 1, col: 0xf783ac, desc: '🪄 まほうを かったり つよくしたり できる（1つだけ）· Lvで まほうが やすくなる', b: ['やすうり（-40%）', 'まりょくの いずみ（-30% · Waveごとに 🪙+80）'] },
];
// v102 soldiers you buy with coins (🚩 flags, prep phase only). cost, hp, attack, reach, cooldown, speed; air = can hit flyers; arm = damage taken ×; spl = splash
const TT = { knight: { n: 'ナイト', e: '🛡️', c: 30, hp: 180, d: 12, rng: .55, cd: .8, sp: 2.4, tw: 10 }, archer: { n: 'アーチャー', e: '🏹', c: 35, hp: 90, d: 10, rng: 2.6, cd: .9, sp: 2.3, air: 1, tw: 11 },
  tank: { n: 'タンク', e: '🪨', c: 60, hp: 520, d: 6, rng: .55, cd: 1, sp: 1.8, arm: .6, tw: 12 }, robot: { n: 'ロボット', e: '🤖', c: 150, hp: 700, d: 28, rng: 3, cd: .6, sp: 2, air: 1, max: 10, tw: 13 },
  mage: { n: 'まほうつかい', e: '🔮', c: 50, hp: 100, d: 15, rng: 2.4, cd: 1.3, sp: 2.2, air: 1, spl: .8, tw: 14 } };
const TTK = ['knight', 'archer', 'tank', 'robot', 'mage'], TROOP_CAP = 60, FLAG_CAP = 5, GATE_COST = 60;
const WL = [{ n: 'きのさく', cost: 20, hp: 600 }, { n: 'いしのさく', cost: 35, hp: 1500 }, { n: 'おしろのかべ', cost: 70, hp: 3600 }];
const TR = [
  { n: 'トゲわな', cost: 40, dps: 18, desc: 'うえをとおる てきに ダメージ' },
  { n: 'こおりわな', cost: 35, dps: 3, slow: .5, desc: 'うえをとおる てきを おそくする' },
  { n: 'ばくだんわな', cost: 60, boom: 90, cd: 5, desc: 'ちかづくと ドカン！（5びょうごとに）' }];
const trCost = (t, lv) => Math.round(TR[t].cost * .8 * lv);
const EN = {
  blob: { hp: 30, sp: 1.6, g: 4, w: [12, 20] }, pblob: { hp: 20, sp: 2.6, g: 5, w: [13, 22] }, mush: { hp: 45, sp: 1.4, g: 5, w: [6, 20] },
  spiky: { hp: 60, sp: 1.3, g: 7, armor: 1, w: [9, 28] }, mush2: { hp: 120, sp: 1, g: 10, w: [7, 30] }, ghost: { hp: 40, sp: 1.7, g: 7, fly: 1, w: [10, 30] },
  cact: { hp: 160, sp: .9, g: 12, armor: 1, w: [11, 36] }, orc: { hp: 110, sp: 1.3, g: 10, w: [14, 50] }, tribal: { hp: 70, sp: 2.3, g: 9, w: [16, 50] },
  bee: { hp: 50, sp: 2.5, g: 9, fly: 1, w: [17, 45] }, fish: { hp: 140, sp: 1.1, g: 12, w: [21, 50] }, alien: { hp: 90, sp: 1.8, g: 10, w: [22, 50] },
  orc2: { hp: 220, sp: 1, g: 16, armor: 1, w: [26, 50] }, ninja: { hp: 90, sp: 2.8, g: 12, w: [27, 50] }, hywirl: { hp: 80, sp: 2, g: 11, fly: 1, w: [28, 50] },
  squid: { hp: 120, sp: 1.5, g: 12, fly: 1, w: [31, 50] }, ghost2: { hp: 150, sp: 1.6, g: 14, fly: 1, w: [33, 50] }, bee2: { hp: 180, sp: 2, g: 16, fly: 1, armor: 1, w: [41, 50] },
  frog: { hp: 450, sp: 1, g: 60, boss: 1, lk: 3 }, monk: { hp: 450, sp: 1.1, g: 80, boss: 1, lk: 3 }, demon: { hp: 450, sp: 1, g: 100, boss: 1, lk: 4 },
  birb: { hp: 450, sp: 1.2, g: 120, boss: 1, lk: 4 }, gole: { hp: 450, sp: 1, g: 150, boss: 1, lk: 5, fly: 1 },
  king: { hp: 4000, sp: .8, g: 250, boss: 2, lk: 5, fixed: 1, split: 'mush' }, yeti: { hp: 9000, sp: .8, g: 350, boss: 2, lk: 6, fixed: 1, armor: 1 },
  glub: { hp: 16000, sp: .8, g: 450, boss: 2, lk: 10, fixed: 1, fly: 1 }, bdemon: { hp: 28000, sp: .8, g: 600, boss: 2, lk: 12, fixed: 1, armor: 1 },
  dragon: { hp: 50000, sp: .75, g: 0, boss: 2, lk: 20, fixed: 1, fly: 1, phases: 1 },
  // v101 castle-sized bosses (Quaternius CC0 models): wave 5 / 10 / 15 / 20, each with its own attacks and a rage at 50% HP
  trex: { hp: 2200, sp: .95, g: 220, boss: 2, lk: 4, fixed: 1, dh: 1, bk: 'trex', spr: 'yeti' }, idrag: { hp: 6000, sp: .8, g: 320, boss: 2, lk: 6, fixed: 1, dh: 1, fly: 1, bk: 'ice', spr: 'dragon' },
  trice: { hp: 11000, sp: .8, g: 420, boss: 2, lk: 8, fixed: 1, dh: 1, armor: 1, bk: 'trice', spr: 'yeti' }, fdrag: { hp: 22000, sp: .78, g: 600, boss: 2, lk: 12, fixed: 1, dh: 1, fly: 1, bk: 'final', spr: 'dragon' },
  // v29 skeleton hordes: cheap units drawn by the GPU crowd renderer, they come in big numbers
  sk_minion: { hp: 22, sp: 1.1, g: 1, horde: 1, w: [1, 50] }, zq_basic: { hp: 26, sp: .85, g: 1, horde: 1, w: [1, 50] }, sk_rogue: { hp: 16, sp: 2.2, g: 1, horde: 1, w: [4, 50] }, zq_rib: { hp: 12, sp: 1.6, g: 1, horde: 1, w: [2, 50] }, zq_arm: { hp: 20, sp: 2.0, g: 1, horde: 1, w: [3, 50] },
  sk_warrior: { hp: 60, sp: 1.15, g: 3, horde: 1, armor: 1, w: [5, 50] }, zq_chubby: { hp: 120, sp: .7, g: 4, horde: 1, armor: 1, w: [6, 50] }, sk_mage: { hp: 34, sp: 1.35, g: 2, horde: 1, w: [8, 50] },
};
const SPRT = ty => EN[ty] && EN[ty].horde ? 'blob' : (EN[ty] && EN[ty].spr) || ty; // 2D fallback sprite for crowd-only units
const BOSS = ['idrag', 'fdrag', 'glub', 'bdemon', 'dragon'], MINI = ['trex', 'trice', 'demon', 'birb', 'gole']; // v101: W5 🦖 / W10 🐉❄️ / W15 🦕 / W20 👑🐉
const BKN = { trex: '🦖 ティラノ', ice: '🐉 こおりドラゴン', trice: '🦕 トリケラ', final: '👑 まおうドラゴン' };
const EMOS = ['😘', '❤️', '🥰', '😂', '😮', '😡', '👍', '🙏'];
const MAXW = () => (S && S.maxw) || 50;
let STAGE = 0;
let QK = .02, HPK = 1.25, BOSSK = .7, SPK = 1, SPD = .68, EDPS = 1.6, WCOST = 1, FLYK = .66;
const DIFF = { e: { n: 'やさしい', hp: .65, cnt: .85, lk: .6 }, n: { n: 'ふつう', hp: 1.0, cnt: 1.1, lk: 1 }, h: { n: 'むずかしい', hp: 3.0, cnt: 1.6, lk: 1.4 }, x: { n: '😈じごく', hp: 5.5, cnt: 2.3, lk: 1.8 } };
let diffKey = localStorage.getItem('ctd5-diff') || 'n';
const D = () => DIFF[(S && S.diff) || diffKey] || DIFF.n;
const hpMul = w => HPK * D().hp * ((STAGES[STAGE] || {}).hp || 1) * (1 + .12 * (w - 1) + QK * (w - 1) * (w - 1)) * (1 + .08 * Math.max(0, w - 6));
let INFL = .04;
const twCost = (t, p = me) => Math.round(TW[t].cost * (1 + INFL * ((S && S.towers && S.towers.length) || 0)) * (TW[t].gold ? 1 + .5 * ((S && S.towers) || []).filter(o => o.t === t && o.own === p).length : 1)); // v106: every extra 🏦 bank of yours costs +50%
const BANKP = [0, 90, 180, 300, 450], bankPay = L => Math.round(BANKP[L] * (1 + .05 * ((S && S.wave) || 0))); // v106 bank income per wave (grows with the wave)
const castlePay = w => 150 + 20 * w; // 🏰 base income every wave, so nobody gets stuck without a bank
const bossPay = (E, w) => E.boss === 2 ? 600 + 40 * w : 250 + 20 * w; // bosses still drop a big purse
const upCost = tw => Math.round(TW[tw.t].cost * .75 * tw.lv);
const xpNeed = lv => Math.round(20 * Math.pow(lv, 1.2));
const PORTN = w => w < 4 ? 1 : w < 8 ? 2 : w < 13 ? 3 : w < 19 ? 4 : w < 26 ? 5 : 6;
const PORD = [0, 3, 1, 4, 2, 5];

// ---------------- hex map / geometry (logic unit = 1 hex spacing) ----------------
const S3 = Math.sqrt(3);
const NB = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
const hk = (q, r) => q + ',' + r;
const HEX = new Map(); let PORTALS = [], GOALS = [];
const hxy = (q, r) => ({ x: q + r / 2, y: r * S3 / 2 });
function axial(x, y) {
  const r = y * 2 / S3, q = x - r / 2, s = -q - r;
  let rq = Math.round(q), rr = Math.round(r), rs = Math.round(s);
  const dq = Math.abs(rq - q), dr = Math.abs(rr - r), ds = Math.abs(rs - s);
  if (dq > dr && dq > ds) rq = -rr - rs; else if (dr > ds) rr = -rq - rs;
  return [rq, rr];
}
const hexAt = (x, y) => { const [q, r] = axial(x, y); return HEX.get(hk(q, r)); };
const hdist = (q, r) => (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2;
function buildMap() {
  HEX.clear();
  for (const [q, r, h, t, to] of MAP.hexes) {
    const c = hxy(q, r), o = { q, r, k: hk(q, r), h, t, x: c.x, y: c.y };
    if (t === 'ramp') { o.to = hk(...to); const d = hxy(...to); o.ux = d.x - c.x; o.uy = d.y - c.y; }
    HEX.set(o.k, o);
  }
  for (const o of HEX.values()) o.nb = NB.map(([dq, dr]) => HEX.get(hk(o.q + dq, o.r + dr))).filter(Boolean);
  PORTALS = MAP.portals.map(([q, r]) => HEX.get(hk(q, r)));
  GOALS = [...HEX.values()].filter(o => o.t === 'goal');
}
const LH = () => MAP.lh || 1;
function hAt(x, y) {
  const o = hexAt(x, y); if (!o) return -.4;
  if (o.t === 'water' || o.t === 'sea') return -.4;
  if (o.t === 'ramp') { const t = Math.max(0, Math.min(1, .5 + ((x - o.x) * o.ux + (y - o.y) * o.uy))); return (o.h + t) * LH(); }
  return o.h * LH();
}
const sx = x => (2 * x - MAP.cx) * PPU + MAPW / 2;
const sy = (x, y, h) => ((2 * y - MAP.cz) * SN - ((h ?? hAt(x, y)) - (MAP.cy || 0)) * CS) * PPU + MAPH / 2;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const PASS = { land: 1, ramp: 1, portal: 1, goal: 1 };
const HWALK = { land: 1, ramp: 1, portal: 1 };
function canmove(a, b) {
  if (!PASS[a.t] || !PASS[b.t]) return false;
  const dh = b.h - a.h;
  if (!dh) return true;
  if (Math.abs(dh) !== 1) return false;
  const lo = dh > 0 ? a : b, hi = dh > 0 ? b : a;
  return lo.t === 'ramp' && lo.to === hi.k;
}
const nearPortal = o => PORTALS.some(p => hdist(o.q - p.q, o.r - p.r) <= 1);
function canBuild(kind, o) {
  if (!o || OCC.has(o.k)) return false;
  if (o.t === 'goal' || o.t === 'portal' || nearPortal(o)) return false;
  if (kind === 't') return o.t === 'land';
  return o.t === 'land' || o.t === 'ramp';
}
// ---------- flow field (ground enemies) ----------
let FLOW = new Map(), flowVer = 0, OCC = new Map();
function structCost(k) { const o = OCC.get(k); if (!o || o.k === 'p') return 0; return 2 + o.o.hp / 80; }
function computeFlow() {
  const d = new Map(), open = [];
  for (const g of GOALS) { d.set(g.k, 0); open.push(g); }
  while (open.length) {
    let bi = 0; for (let i = 1; i < open.length; i++) if (d.get(open[i].k) < d.get(open[bi].k)) bi = i;
    const cur = open[bi]; open[bi] = open[open.length - 1]; open.pop();
    const dc = d.get(cur.k) + 1 + structCost(cur.k);
    for (const n of cur.nb) {
      if (!canmove(n, cur)) continue;
      if (d.has(n.k) && d.get(n.k) <= dc) continue;
      if (!d.has(n.k)) open.push(n);
      d.set(n.k, dc);
    }
  }
  FLOW = d; flowVer++;
}

function stats(tw) {
  const B = TW[tw.t], L = tw.lv, m = Math.pow(1.5, L - 1);
  const s = { r: (B.r || 0) + .2 * (L - 1), d: (B.d || 0) * m, rt: B.rt || 1, air: B.air, arrow: B.arrow, splash: B.splash || 0, strong: B.strong, multi: 1, pierce: 0, aoe: 0,
    slow: B.slow ? Math.min(.6, B.slow + .05 * (L - 1)) : 0, sleep: B.sleep ? B.sleep + .25 * (L - 1) : 0, chain: B.chain ? B.chain + (L - 1) : 0,
    burn: B.burn ? B.burn * m : 0, buff: B.buff ? B.buff + .1 * (L - 1) : 0, gold: B.gold ? bankPay(L) : 0, hb: 0 };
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
  if (B.mshop) { s.disc = L < 4 ? [0, 0, .1, .2][L] : tw.br ? .3 : .4; s.mshopG = L === 4 && tw.br ? 80 : 0; } // 🪄 spell discount
  if (B.tt) s.tl = L; // troop tower level → its soldiers' strength (see trStats)
  if (B.ship) { s.ships = L < 4 ? L : tw.br ? 1 : 4; if (L === 4 && tw.br) { s.beam = 1; s.d *= 5; s.rt = 1.3; s.splash = .9; } else if (L === 4) s.rt *= .8; s.multi = s.ships; }
  const o = HEX.get(hk(tw.q, tw.r));
  if (o && s.r && !s.buff) { s.hb = .5 * o.h; s.r += s.hb; }
  if (S && S.mods && s.r && !s.buff) s.r += S.mods.trng;
  if (S && S.mods) { if (s.chain) s.chain += S.mods.chain; if (s.splash) s.splash *= 1 + S.mods.splash; }
  return s;
}
const towerMax = tw => Math.round((300 + 220 * (tw.lv - 1)) * (1 + .04 * ((S && S.wave) || 0)));
const wallMax = w => Math.round(WL[w.lv - 1].hp * (1 + .04 * ((S && S.wave) || 0)) * (1 + ((S && S.mods && S.mods.whp) || 0)));


// ---------------- roguelite cards ----------------
const newMods = () => ({ tdmg: 0, trng: 0, tspd: 0, type: Array(17).fill(0), whp: 0, trap: 0, hdmg: 0, cd: 0, gold: 0, int: 0, crit: 0, air: 0, boss: 0, slow: 0, burn: 0, xp: 0, chain: 0, splash: 0 });
const RAR = [{ n: 'ノーマル', c: '#a5b4fc', w: 60 }, { n: 'レア', c: '#5eead4', w: 30 }, { n: 'レジェンド', c: '#fcd34d', w: 10 }];
const TWE = ['🏹', '💣', '🎯', '🔫', '❄️', '⚡', '🔥', '💰', '🚩', '💤', '🛡️', '🏹', '🪨', '🤖', '🔮', '🚀', '🪄'];
const CARDS = [
  { id: 'atk', e: '⚔️', n: 'ぶきみがき', r: 0, d: 'タワーのこうげき +15%', f: m => m.tdmg += .15 },
  { id: 'atk2', e: '🗡️', n: 'えいゆうのつるぎ', r: 1, d: 'タワーのこうげき +30%', f: m => m.tdmg += .3 },
  { id: 'rng', e: '🔭', n: 'ぼうえんきょう', r: 0, d: 'タワーのしゃてい +0.4', f: m => m.trng += .4 },
  { id: 'spd', e: '⏩', n: 'はやうちくんれん', r: 0, d: 'タワーのこうげきそくど +12%', f: m => m.tspd += .12 },
  { id: 'spd2', e: '⚡', n: 'いなずまのリズム', r: 1, d: 'タワーのこうげきそくど +25%', f: m => m.tspd += .25 },
  { id: 'crit', e: '💥', n: 'かいしんのいちげき', r: 1, d: '12%のかくりつで ダメージ2ばい', f: m => m.crit += .12 },
  { id: 'air', e: '🪁', n: 'たいくうレーダー', r: 0, d: 'そらのてきに +40%', f: m => m.air += .4 },
  { id: 'boss', e: '👑', n: 'ボスキラー', r: 1, d: 'ボスとつよいてきに +35%', f: m => m.boss += .35 },
  { id: 'slow', e: '🐌', n: 'ねばねばだん', r: 1, d: 'すべてのこうげきが すこしおそくする', f: m => m.slow = Math.min(.4, m.slow + .15) },
  { id: 'burn', e: '🔥', n: 'ひのこ', r: 0, d: 'すべてのこうげきが もやす', f: m => m.burn += 5 },
  { id: 'chain', e: '🌩️', n: 'れんさのちから', r: 1, d: 'いかずちが +2たい とびうつる', f: m => m.chain += 2 },
  { id: 'splash', e: '💣', n: 'おおばくはつ', r: 1, d: 'ばくはつの はんい +40%', f: m => m.splash += .4 },
  { id: 'wall', e: '🧱', n: 'がんじょうなかべ', r: 0, d: 'かべのHP +50%', f: m => m.whp += .5 },
  { id: 'trap', e: '🪤', n: 'わなのたつじん', r: 0, d: 'わなのダメージ +60%', f: m => m.trap += .6 },
  { id: 'hero', e: '🦸', n: 'ヒーローのきあい', r: 0, d: 'ヒーローのこうげき +30%', f: m => m.hdmg += .3 },
  { id: 'cd', e: '⏳', n: 'まほうのしずく', r: 1, d: 'まほうのクールダウン -15%', f: m => m.cd = Math.min(.5, m.cd + .15) },
  { id: 'xp', e: '📚', n: 'しゅぎょう', r: 0, d: 'けいけんち +50%', f: m => m.xp += .5 },
  { id: 'gold', e: '💰', n: 'おたからハンター', r: 0, d: 'てきのコイン +20%', f: m => m.gold += .2 },
  { id: 'int', e: '🏦', n: 'りそく', r: 1, d: 'Waveごとに もちコインの8%（さいだい150）', f: m => m.int += .08 },
  { id: 'heart', e: '💖', n: 'おしろのしゅうり', r: 0, d: 'おしろ ❤️ +4', now: () => S.hearts = Math.min(40, S.hearts + 4) },
  { id: 'cash', e: '🪙', n: 'ふくびき', r: 0, d: 'すぐに コイン +(100 + Wave×12)', now: () => { const v = 100 + S.wave * 12; S.gold = S.gold.map(x => x + v); } },
  { id: 'god', e: '🌈', n: 'めがみのかご', r: 2, d: 'タワー +25% · しゃてい +0.3 · ヒーロー +25%', f: m => { m.tdmg += .25; m.trng += .3; m.hdmg += .25; } },
  { id: 'storm', e: '🌪️', n: 'あらしのよび', r: 2, d: 'こうげきそくど +35% · かいしん +10%', f: m => { m.tspd += .35; m.crit += .1; } },
  { id: 'fort', e: '🏰', n: 'ようさいか', r: 2, d: 'かべHP +100% · ❤️+6', f: m => m.whp += 1, now: () => S.hearts = Math.min(40, S.hearts + 6) },
  ...TW.map((B, i) => ({ id: 't' + i, e: TWE[i], n: B.n + 'きょうか', r: 0, d: `${B.n}が +50% つよくなる`, f: m => m.type[i] += .5, tw: i })).filter(c => c.tw !== 7 && c.tw !== 8),
];
const CARD = Object.fromEntries(CARDS.map(c => [c.id, c]));
function rollCards(n = 3) {
  const out = [], have = new Set(S.towers.map(t => t.t));
  for (let guard = 0; out.length < n && guard < 200; guard++) {
    const r = Math.random() * 100, rr = r < RAR[2].w ? 2 : r < RAR[2].w + RAR[1].w ? 1 : 0;
    const pool = CARDS.filter(c => c.r === rr && !out.includes(c.id) && (c.tw === undefined || have.has(c.tw)));
    if (pool.length) out.push(pool[rnd(pool.length)].id);
  }
  return out;
}
// ---- v40 tower shop (replaces the wave cards): spend coins on upgrades that last the whole stage ----
const SHOP = [
  ...TW.map((B, i) => ({ id: 't' + i, e: TWE[i], n: B.n + 'きょうか', d: `${B.n} +35%`, max: 3, c0: 140, f: m => m.type[i] += .35, tw: i })).filter(x => x.tw !== 7 && x.tw !== 8),
  { id: 'atk', e: '⚔️', n: 'ぶきみがき', d: 'ぜんぶのタワー こうげき +12%', max: 5, c0: 160, f: m => m.tdmg += .12 },
  { id: 'spd', e: '⏩', n: 'はやうち', d: 'こうげきそくど +10%', max: 5, c0: 160, f: m => m.tspd += .1 },
  { id: 'rng', e: '🔭', n: 'ぼうえんきょう', d: 'しゃてい +0.25', max: 3, c0: 180, f: m => m.trng += .25 },
  { id: 'crit', e: '💥', n: 'かいしん', d: '7%で ダメージ 2ばい', max: 3, c0: 200, f: m => m.crit += .07 },
  { id: 'splash', e: '💣', n: 'おおばくはつ', d: 'ばくはつ はんい +25%', max: 3, c0: 180, f: m => m.splash += .25 },
  { id: 'chain', e: '🌩️', n: 'れんさ', d: 'いかずち +1たい', max: 3, c0: 180, f: m => m.chain += 1 },
  { id: 'slow', e: '🐌', n: 'ねばねばだん', d: 'こうげきが すこし おそくする', max: 3, c0: 200, f: m => m.slow = Math.min(.4, m.slow + .1) },
  { id: 'burn', e: '🔥', n: 'ひのこ', d: 'こうげきが もやす +4', max: 3, c0: 160, f: m => m.burn += 4 },
  { id: 'air', e: '🪁', n: 'たいくうレーダー', d: 'そらのてき +30%', max: 3, c0: 150, f: m => m.air += .3 },
  { id: 'boss', e: '👑', n: 'ボスキラー', d: 'ボス・つよいてき +25%', max: 3, c0: 200, f: m => m.boss += .25 },
  { id: 'wall', e: '🧱', n: 'がんじょうなかべ', d: 'かべHP +40%', max: 3, c0: 140, f: m => m.whp += .4 },
  { id: 'trap', e: '🪤', n: 'わなのたつじん', d: 'わな ダメージ +50%', max: 3, c0: 120, f: m => m.trap += .5 },
  { id: 'hero', e: '🦸', n: 'ヒーローのきあい', d: 'ヒーロー こうげき +20%', max: 5, c0: 160, f: m => m.hdmg += .2 },
  { id: 'cd', e: '⏳', n: 'まほうのしずく', d: 'まほう CD -8%', max: 4, c0: 220, f: m => m.cd = Math.min(.4, m.cd + .08) },
  { id: 'gold', e: '💰', n: 'おたからハンター', d: 'てきのコイン +12%', max: 3, c0: 150, f: m => m.gold += .12 },
  { id: 'xp', e: '📚', n: 'しゅぎょう', d: 'けいけんち +30%', max: 3, c0: 150, f: m => m.xp += .3 },
  { id: 'heart', e: '💖', n: 'おしろのしゅうり', d: 'おしろ ❤️ +4', max: 99, c0: 200, rep: 1, now: () => S.hearts = Math.min(40, S.hearts + 4) },
];
const SHOPK = Object.fromEntries(SHOP.map(x => [x.id, x]));
const shopCost = (it, lv) => it.rep ? it.c0 + lv * 60 : Math.round(it.c0 * .7 * Math.pow(1.55, lv));
function rebuildMods() { const m = newMods(); for (const [id, lv] of Object.entries(S.shop || {})) { const it = SHOPK[id]; if (it && it.f) for (let i = 0; i < lv; i++) it.f(m); } S.mods = m; }
function applyCard(id, p, load) { const c = CARD[id]; if (!c) return; if (c.f) c.f(S.mods); if (c.now && !load) c.now(p); }

// ---------------- state ----------------
let S = null, role = 'solo', me = 0, peer = null, conn = null, uid = 0, fxq = [];
let myHero = localStorage.getItem('ctd2-hero') || 'mike', partnerHero = null;
const isAuth = () => role !== 'guest';
const nPlayers = () => role === 'solo' ? 1 : 2;

function heroStart(i) {
  const ring = [...HEX.values()].filter(o => hdist(o.q, o.r) === 3 && HWALK[o.t]).sort((a, b) => a.x - b.x);
  const o = i ? ring[ring.length - 1] : ring[0];
  return o ? { x: o.x, y: o.y } : { x: i ? 1.5 : -1.5, y: 1 };
}
function newHero(k, x, y) { return { k, x, y, lv: 1, xp: 0, sl: [{ id: START_SP[k], lv: 1 }], pk: 0, off: null, cds: [0, 0, 0, 0, 0], cd: 0, f: 'down', fl: 0, a: 0, atkT: 0, mvT: 0 }; }
function freshState(heroKeys) {
  return { wave: 0, status: 'build', hearts: 20, gold: heroKeys.map(() => role === 'solo' ? 800 : 600), towers: [], walls: [], traps: [], enemies: [], spawn: [], spawnT: 0,
    heroes: heroKeys.map((k, i) => { const p = heroStart(i); return newHero(k, p.x, p.y); }), shieldT: 0, buffT: 0, ready: [0, 0], speed: 1,
    love: { usedW: -99, p: [-99, -99] }, time: 0, solo: role === 'solo', stage: STAGE, maxw: STAGES[STAGE].waves, mods: newMods(), shop: {}, cards: [], offer: [null, null], picked: [1, 1], zones: [], clones: [], pend: [], wt: 1, diff: diffKey, slowT: 0, np: 1 };
}
function fx(o) { fxq.push(o); if (scene) scene.fx(o); }
function msg(p, s) { fx({ k: 'msg', p, s }); }
let ECO = 1.0;
function addGold(g) { g *= ECO; if (S.solo) S.gold[0] += Math.round(g * 1.4); else { S.gold[0] += Math.round(g); S.gold[1] += Math.round(g); } }

function rebuildOcc() {
  OCC = new Map();
  for (const t of S.towers) OCC.set(hk(t.q, t.r), { k: 't', o: t });
  for (const w of S.walls) OCC.set(hk(w.q, w.r), { k: 'w', o: w });
  for (const p of S.traps) OCC.set(hk(p.q, p.r), { k: 'p', o: p });
  for (const m of (S.mts || [])) for (const [q, r] of m.cells) OCC.set(hk(q, r), { k: 'm', o: m }); // 大地の怒り mountains
}
function relink() {
  rebuildOcc(); TFV++;
  for (const o of [...S.walls, ...S.traps]) { const c = hxy(o.q, o.r); o.x = c.x; o.y = c.y; }
  for (const t of S.towers) { const c = hxy(t.q, t.r); t.x = c.x; t.y = c.y; t.s = stats(t); t.rm = 1; t.iceCombo = 0; t.burnCombo = 0; t.moonCombo = 0; }
  for (const t of S.towers) for (const o of S.towers) {
    if (o === t) continue;
    const adj = hdist(o.q - t.q, o.r - t.r) === 1;
    if (o.t === 8 && dist(o, t) <= o.s.r + .01) t.rm += o.s.buff;
    if (adj && t.t === 1 && o.t === 4) t.iceCombo = 1;
    if (adj && t.t === 5 && o.t === 6) t.burnCombo = o.s.burn;
    if (adj && t.t === 2 && o.t === 9) t.moonCombo = 1;
  }
  computeFlow();
}
function makeWave(w) {
  const pool = Object.entries(EN).filter(([k, E]) => E.w && !E.horde && w >= E.w[0] && w <= E.w[1]).map(([k]) => k), hpool = Object.entries(EN).filter(([k, E]) => E.horde && w >= E.w[0]).map(([k]) => k);
  if (!pool.length) pool.push(...hpool.filter(k => k.startsWith('zq_')));
  const np = PORTN(w);
  const n = Math.round((8 + w * 1.15) * D().cnt), gap = Math.max(.2, .6 - w * .01), list = [];
  for (let i = 0; i < n; i++) { const ty = pool[rnd(pool.length)]; list.push([gap * (EN[ty].hp > 100 ? 1.5 : 1) / (np > 1 ? 1.2 : 1), ty, PORD[Math.floor(i / 4) % np]]); }
  // horde: a swarm of skeletons lands with every ship, growing each wave
  const nh = Math.round((320 + w * 40) * D().cnt * (S && S.solo ? .8 : 1));
  for (let i = 0; i < nh; i++) list.splice(Math.min(list.length, Math.floor(i * list.length / nh) + i), 0, [.02 + Math.random() * .03, hpool[rnd(hpool.length)], PORD[i % np]]);
  if (w % 10 === 0) list.push([3, BOSS[w / 10 - 1], PORD[(w / 10) % np]]);
  else if (w % 5 === 0) list.push([2, MINI[(w - 5) / 10], PORD[(w / 5) % np]]);
  if (w % 5 === 0 && PORTALS.length) { // boss round: the whole army pours in from ONE side (left / right, alternating), nearly all at once, and bigger
    const byX = PORD.slice(0, np).filter(i => PORTALS[i]).map(i => [PORTALS[i].x, i]).sort((a, b) => a[0] - b[0]), left = (w / 5) % 2 === 1, side = (left ? byX.filter(v => v[0] <= byX[0][0] + 1) : byX.filter(v => v[0] >= byX[byX.length - 1][0] - 1)).map(v => v[1]); // only portals that are open
    const extra = Math.round(list.length * .35); for (let i = 0; i < extra; i++) { const src = list[rnd(list.length)]; if (!EN[src[1]].boss) list.push([src[0], src[1], 0]); }
    list.forEach((e, i) => { e[2] = side[i % side.length]; if (!EN[e[1]].boss) e[0] *= .4; });
    if (S) S.bossSide = left ? 'L' : 'R';
  }
  return list;
}
function spawnEnemy(ty, pos, w = S.wave, noAffix = false) {
  const E = EN[ty], hp = Math.round(E.fixed ? E.hp * BOSSK * (E.dh ? D().hp : 1) * (1 + (w - 10) * .01) : E.hp * (E.horde ? .35 * hpMul(w) : hpMul(w)));
  const a = Math.random() * 6.28, rr = Math.random() * .22;
  if (!EN[ty].fly && pos.q !== undefined && !pos.noSpread) { const c = []; for (const o of HEX.values()) if (PASS[o.t] && FLOW.has(o.k) && !OCC.has(o.k) && dist(o, pos) < 3.2) c.push(o); if (c.length) pos = c[rnd(c.length)]; }
  const e = { id: ++uid, ty, wph: Math.random() * 6.28, wf: .5 + Math.random() * .7, x: pos.x + Math.cos(a) * rr * 1.5, y: pos.y + Math.sin(a) * rr * 1.5, ox: Math.cos(a) * rr, oy: Math.sin(a) * rr, hp, max: hp, ph: 0, stunT: 0, slowT: 0, slowF: 0, burnT: 0, burnD: 0, vx: 0, vy: 0, spMul: 1, last: -1, af: 0, sh: 0, hT: 0, sT: 6, rem: 99, at: 0, nk: null, fv: -1 };
  if (!E.boss && !noAffix) {
    const r = Math.random(), hard = D().hp > 1.5 ? 1.5 : 1;
    if (w >= 10 && r < .07 * hard) { e.af |= 32; e.hp = e.max = Math.round(hp * 3.5); }
    else if (w >= 8 && r < .2 * hard) e.af |= 8;
    else if (w >= 12 && r < .3 * hard) e.af |= 16;
    else if (w >= 6 && r < .42 * hard) { e.af |= 64; e.spMul = 1.5; }
    if (e.af & 8) e.sh = Math.round(e.max * .6);
  }
  S.enemies.push(e); return e;
}
function startWave() {
  S.wave++; S.status = 'wave'; S.ready = [0, 0]; S.spawn = makeWave(S.wave); if (S.wave % 5 === 0) fx({ k: 'banner', s: `👹 ボスラウンド！\n${S.bossSide === 'L' ? '⬅️ ひだり' : 'みぎ ➡️'}から だいぐんが くるよ！`, big: 1 }); U3()?.preloadMonsters([...new Set(S.spawn.map(s => s[1]))]); S.spawnT = 1; S.wt = S.spawn.length;
  const w = S.wave, b = w % 10 === 0 ? BOSS[w / 10 - 1] : w % 5 === 0 ? MINI[(w - 5) / 10] : null, np = PORTN(w), newP = np > PORTN(w - 1) && w > 1;
  S.np = np;
  fx({ k: 'banner', s: `Wave ${w}` + (newP ? '\n⚠️ あたらしい ほうがくから てきがくる！' : '') + (b ? `\n${EN[b].boss === 2 ? '👑 ボス' : '⚠️ つよいてき'}があらわれる！` : ''), big: !!b || newP });
  fx({ k: 'portals', n: np, nw: newP ? 1 : 0 });
}
function endWave() {
  const bonus = castlePay(S.wave); addGold(bonus);
  S.hearts = Math.min(40, S.hearts + 2); // v40: the castle mends a little after every wave (the wave cards used to do this)
  for (const t of S.towers) {
    const s = t.s; let g = s.gold || 0;
    if (s.bank) g += Math.min(150 + S.wave * 10, Math.floor(S.gold[t.own] * .1));
    if (s.lucky) g = Math.round(g * (.5 + Math.random() * 1.7));
    if (s.mshopG) g += s.mshopG;
    if (g) { S.gold[t.own] += g; fx({ k: 'txt', x: t.x, y: t.y, s: `+${g}🪙`, c: '#ffe066' }); }
    if (s.heal) { S.hearts = Math.min(40, S.hearts + 1); fx({ k: 'txt', x: t.x, y: t.y, s: '+1❤️', c: '#ff8fab' }); }
  }
  if (S.mods.int) S.gold = S.gold.map(x => x + Math.min(150, Math.floor(x * S.mods.int)));
  repairAll(); for (const t of S.troops || []) t.hp = t.max; // 🚩 survivors are fully healed for the next round
  fx({ k: 'banner', s: `Wave ${S.wave} クリア！ +${bonus}🪙\n🔧 かべとタワーを なおしたよ` });
  S.status = S.wave >= MAXW() ? 'win' : 'build';
  if (S.status === 'win') saveStars();
  S.zones = []; S.clones = []; S.pend = []; if (S.sums && S.sums.length) { for (const s of S.sums) fx({ k: 'fox9end', id: s.id, how: 'leave', x: r2(s.x), y: r2(s.y) }); S.sums = []; } if (S.mts && S.mts.length) { for (const m of S.mts) fx({ k: 'mtgone', id: m.id, x: r2(m.x), y: r2(m.y) }); S.mts = []; relink(); }
  if (S.status === 'build') { S.offer = S.heroes.map(() => null); S.picked = S.heroes.map(() => 1); }
  relink();
  saveGame();
}
function repairAll() { for (const t of S.towers) t.hp = t.max = towerMax(t); for (const w of S.walls) w.hp = w.max = wallMax(w); }
function saveGame() {
  if (role === 'guest') return;
  try {
    localStorage.setItem('ctd6-save', JSON.stringify({ stage: S.stage, cards: S.cards, shop: S.shop || {}, diff: S.diff, wave: S.wave, hearts: S.hearts, gold: S.gold, solo: S.solo,
      towers: S.towers.map(t => [t.t, t.q, t.r, t.lv, t.br, t.own, t.spent]), walls: S.walls.map(w => [w.q, w.r, w.lv, w.own, w.spent, w.g ? 1 : 0]), flags: (S.flags || []).map(f => [f.p, r2(f.x), r2(f.y), (S.troops || []).filter(t => t.fl === f.id).map(t => t.ty + ':' + t.spent).join(','), f.m === 'd' ? 1 : 0]), traps: S.traps.map(p => [p.t, p.q, p.r, p.lv, p.own, p.spent]),
      heroes: S.heroes.map(h => [h.k, h.lv, h.xp, h.sl, h.pk || 0]) }));
  } catch (e) {}
}
function loadSave() { try { return JSON.parse(localStorage.getItem('ctd6-save')); } catch (e) { return null; } }

function hurt(e, amt, src) {
  if (e.hp <= 0) return;
  const E = EN[e.ty];
  if (E.armor && src && src.arrow && !src.pierce) amt *= .45;
  if (e.stunT > 0) amt *= (src && src.moonCombo) ? 3 : 1.4;
  if (E.boss === 2 && src && src.spell) amt *= .6;
  if (E.bk === 'trice' && e.sh > 0 && !(src && src.spell)) amt *= .3; // 🦕 its armour shell shrugs off towers — break it with spells
  if (E.bk === 'ice' && e.burnT > 0) amt *= 1.6; // 🐉❄️ melts: everything hits harder while it burns
  const M = S.mods;
  if (M && src) {
    if (src.tw !== undefined) amt *= 1 + M.tdmg + (M.type[src.tw] || 0);
    else if (src.hero !== undefined && !src.spell) amt *= 1 + M.hdmg;
    if (src.trap) amt *= 1 + M.trap;
    if (E.fly) amt *= 1 + M.air;
    if (E.boss || e.af & 32) amt *= 1 + M.boss;
    if (M.crit && !src.spell && !src.trap && Math.random() < M.crit) { amt *= 2; if (Math.random() < .25) fx({ k: 'crit', x: r2(e.x), y: r2(e.y) }); }
    if (!src.spell && !src.trap && (M.slow || M.burn) && amt > 0) { if (M.slow) { e.slowT = Math.max(e.slowT, 1); e.slowF = Math.max(e.slowF, M.slow); } if (M.burn) { e.burnT = 2; e.burnD = Math.max(e.burnD, M.burn * (1 + S.wave * .05)); } }
  }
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
const epos = e => e;
function enemiesNear(p, r, air = 1) { const out = []; for (const e of S.enemies) { if (e.hp <= 0) continue; if (!air && EN[e.ty].fly) continue; if (dist(e, p) <= r) out.push(e); } return out; }
function bestTarget(h, R) {
  let best = null, bc = -1;
  for (const e of S.enemies) {
    if (e.hp <= 0) continue; if (dist(e, h) > R) continue;
    let c = 0; for (const o of S.enemies) if (dist(o, e) < 1.6) c += EN[o.ty].boss ? 4 : 1;
    if (c > bc) { bc = c; best = e; }
  }
  return best ? { x: best.x, y: best.y } : null;
}

// ---------------- heroes ----------------
function heroStats(h) { const A = HEROES[h.k].atk, L = h.lv <= 10 ? h.lv : 10 + (h.lv - 10) * .35; return { ...A, d: A.d * (1 + .22 * (L - 1)) * (1 + S.wave * .02), r: A.r + .05 * (L - 1), rt: A.rt * (1 - .025 * (L - 1)), multi: A.splash ? 1 : (A.multi || 1) + (L >= 4 ? 1 : 0) + (L >= 8 ? 1 : 0), kb: A.splash ? 3.2 : 1.8 }; }
function gainXp(amount, killer) {
  S.heroes.forEach((h, i) => {
    if (h.lv >= MAXLV) return;
    h.xp += amount * (i === killer ? 1.5 : 1);
    while (h.lv < MAXLV && h.xp >= xpNeed(h.lv)) {
      h.xp -= xpNeed(h.lv); h.lv++; // v106: level-ups only make the hero tougher — spells are bought at the 🪄 magic shop
      fx({ k: 'lvup', p: i, lv: h.lv, sp: '🃏' });
    }
  });
}
function heroAttack(h, i, dt, isClone) {
  if (h.dn) { h.atkT = 0; return; }
  const s = heroStats(h), mult = (S.buffT > 0 ? 2 : 1);
  h.cd -= dt * mult; h.atkT = Math.max(0, h.atkT - dt);
  if (h.cd > 0) return;
  const tg = enemiesNear(h, s.r).sort((a, b) => a.rem - b.rem);
  if (!tg.length) { h.cd = 0; return; }
  h.cd = s.rt; h.atkT = .35;
  const src = { hero: i, d: s.d };
  const targets = tg.slice(0, s.multi || 1);
  for (const t of targets) {
    if (s.splash) { for (const e of enemiesNear(t, s.splash)) { hurt(e, s.d, src); affect(e, s); } }
    else { hurt(t, s.d, src); affect(t, s); if (s.hs) for (const e of enemiesNear(t, s.hs)) if (e !== t) { hurt(e, s.d * .6, src); affect(e, s); } }
    knock(h, s.splash ? enemiesNear(t, s.splash) : [t], s.kb * (isClone ? .5 : 1));
    fx({ k: 'hshot', h: h.k, a: [r2(h.x), r2(h.y), r2(t.x), r2(t.y)], c: isClone ? 1 : 0 });
  }
  const p0 = targets[0], dx = p0.x - h.x, dy = (p0.y - h.y) * SN;
  if (!isClone) { if (Math.abs(dx) > Math.abs(dy) * .7) { h.f = 'right'; h.fl = dx < 0 ? 1 : 0; } else { h.f = dy > 0 ? 'down' : 'up'; } }
}
function knock(from, list, k) {
  for (const e of list) { const E = EN[e.ty]; if (E.boss || e.hp <= 0) continue; const dx = e.x - from.x, dy = e.y - from.y, L = Math.hypot(dx, dy) || 1, f = k * (E.armor ? .5 : 1) * (E.horde ? 1.3 : 1); e.kvx = (e.kvx || 0) + dx / L * f; e.kvy = (e.kvy || 0) + dy / L * f; }
}
function spawnMt(q) { // raise a 大地の怒り mountain on the road round (q.x,q.y): the centre hex + its free neighbours
  const c = hexAt(q.x, q.y); if (!c) return; const cells = [];
  for (const o of [c, ...c.nb]) { if (!o || !PASS[o.t] || o.t === 'portal' || o.t === 'goal' || OCC.has(o.k)) continue; cells.push([o.q, o.r]); }
  if (!cells.length) return; S.mts = S.mts || [];
  const mt = { id: ++uid, x: c.x, y: c.y, cells, hp: q.mt.hp, max: q.mt.hp, until: S.time + q.mt.life, rad: 2.4, p: q.p, kind: q.mt.kind || 'mt' };
  S.mts.push(mt); relink(); fx({ k: 'mt', id: mt.id, x: r2(c.x), y: r2(c.y), life: q.mt.life, drop: q.mt.drop, lotus: mt.kind === 'lotus' ? 1 : 0 });
}
function bhScan(h, ux, uy, L0, dl, sh, ui) { // 🌑 黒月 reactions: walk the orb's path in time and find the first thing it touches (a barrier, mountain, lotus or tornado stops it; fire only sets it alight)
  const bars = S.zones.filter(z => z.lb).map(z => [z, Math.hypot(z.x - h.x, z.y - h.y) < z.r]); let stop = null, fire = null;
  for (let e = 0; e <= 1.0001 && !stop; e += .005) { const d = 1.2 + L0 * e, x = h.x + ux * d, y = h.y + uy * d, tr = dl + ui(Math.min(1, e)) * sh, t = S.time + tr, live = z => t >= (z.t0 || 0) && t <= z.until;
    for (const [z, inn] of bars) { if (!live(z)) continue; const dd = Math.hypot(x - z.x, y - z.y); if (inn ? dd >= z.r - .3 : dd <= z.r + 2.5) { stop = { k: 'yy', z }; break; } }
    if (!stop) for (const mt of S.mts || []) { if (t > mt.until) continue; if (Math.hypot(x - mt.x, y - mt.y) <= mt.rad + 2) { stop = { k: mt.kind === 'lotus' ? 'ice' : 'grav', mt }; break; } }
    if (!stop) for (const z of S.zones) { if (!z.tw || z.rx || !live(z)) continue; const w = Math.max(0, t - Math.max(S.time, z.t0 || 0)), zx = z.x + (z.vx || 0) * w, zy = z.y + (z.vy || 0) * w; if (Math.hypot(x - zx, y - zy) <= z.r + 2) { stop = { k: 'storm', z, zx, zy }; break; } }
    if (stop) Object.assign(stop, { e, t: tr, x, y });
    else if (!fire) for (const z of S.zones) { if (!z.fz || !live(z)) continue; if (Math.hypot(x - z.x, y - z.y) <= z.r + 1.5) { fire = { k: 'fire', e, t: tr, x, y }; break; } } }
  return { stop, fire };
}
function bhReact(q) { // the game side of the reactions (damage); the visuals are played by the 黒月 VFX itself so they also show outside waves
  const hit = (r, d, o = {}) => { const ne = enemiesNear(q, r); for (const e of ne) { hurt(e, d, { spell: 1, hero: q.p }); affect(e, o); } return ne; }, me1 = q.p === me;
  if (q.yy) { const z = S.zones.find(o => o.zid === q.yy); if (z) z.until = S.time; if (me1) toast('相殺…'); } // v97 (user): light × dark cancel out — both spells just vanish, no damage
  else if (q.grav || q.shat) { const i = (S.mts || []).findIndex(o => o.id === (q.grav || q.shat)); if (i >= 0) { S.mts.splice(i, 1); relink(); }
    if (q.grav) { S.zones.push({ x: q.x, y: q.y, r: 8, until: S.time + 1.3, dps: 80 * q.m, pull: 1, ps: 5, p: q.p, inv: 1 }); S.pend.push({ t: S.time + 1.3, x: q.x, y: q.y, r: 6.5, d: q.dd, stun: 1, kb: 4, p: q.p }); if (me1) toast('⛰️ 重力崩壊！'); }
    else { knock(q, hit(7, q.dd, { stun: .8, slow: .6 }), 3); if (me1) toast('🪷 砕氷！'); } }
  else if (q.bst) { const z = S.zones.find(o => o.id === q.bst); if (z && !z.rx) { const rem = Math.max(2.5, z.until - S.time); z.rx = 'dark'; z.r *= 1.8; z.until = S.time + rem * 2 + 2; z.dps *= 2.5; z.ps = (z.ps || 1.2) * 1.5; } hit(4.5, q.dd, { stun: .5 }); if (me1) toast('🌪️ 黒嵐！'); }
  else if (q.bfire) { for (let d = 0; d <= q.len; d += 1.6) S.zones.push({ x: q.x + q.ux * d, y: q.y + q.uy * d, r: 1.7, until: S.time + 6, dps: q.dps, burn: 40, p: q.p, c: 0x220010, inv: 1 }); if (me1) toast('🔥 黒炎！'); }
}
function steamBurst(id, p) { // 🔥 + 🪷: the ice lotus flashes to steam — a scalding white blast, then a cloud of burning steam
  const i = (S.mts || []).findIndex(m => m.id === id); if (i < 0) return; const mt = S.mts[i]; S.mts.splice(i, 1); relink();
  const m = (1 + .06 * S.wave) * SPK, ne = enemiesNear(mt, 4.2); for (const e of ne) { hurt(e, 1300 * m, { spell: 1, hero: p }); affect(e, { burn: 40, slow: .4 }); } knock(mt, ne, 3.5);
  S.zones.push({ x: mt.x, y: mt.y, r: 3, until: S.time + 6, dps: 170 * m, slow: .45, p, c: 0xffffff, inv: 1 });
  fx({ k: 'steam', id, x: r2(mt.x), y: r2(mt.y), t: 6 });
}
function stormReact(z, mt) { // 🌪️ + 🪷 = 氷嵐 (ice storm) · 🌪️ + ⛰️ = 砂嵐 (sandstorm): the tornado swallows the barrier and becomes a huge storm
  const i = S.mts.indexOf(mt); if (i < 0) return; S.mts.splice(i, 1); relink(); const ice = mt.kind === 'lotus', now = Math.max(S.time, z.t0 || 0), rem = Math.max(2.5, z.until - now);
  const tid = z.id; z.rx = ice ? 'ice' : 'sand'; z.id = ++uid; z.r *= 2.2; z.until = now + rem * 2.5; z.dps *= ice ? 1.3 : 2.2; if (ice) { z.slow = .7; z.frzT = 0; } else z.conf = 1; z.ps = (z.ps || 1.2) * 1.3;
  fx({ k: 'storm', id: z.id, tid, mid: mt.id, kind: z.rx, x: r2(z.x), y: r2(z.y), vx: r2(z.vx || 0), vy: r2(z.vy || 0), r: z.r, t: r2(z.until - S.time), d: r2(Math.max(0, (z.t0 || 0) - S.time)) });
}
function lavaBurst(id, p) { // 🔥 + ⛰️: the mountain explodes and leaves a lava pool
  const i = (S.mts || []).findIndex(m => m.id === id); if (i < 0) return; const mt = S.mts[i]; S.mts.splice(i, 1); relink();
  const m = (1 + .06 * S.wave) * SPK, ne = enemiesNear(mt, 3.6); for (const e of ne) { hurt(e, 900 * m, { spell: 1, hero: p }); affect(e, { burn: 60 }); } knock(mt, ne, 3);
  S.zones.push({ x: mt.x, y: mt.y, r: 2.4, until: S.time + 8, dps: 140 * m, slow: .5, burn: 30, p, c: 0xff5a1a, inv: 1, fz: 1 });
  fx({ k: 'lava', id, x: r2(mt.x), y: r2(mt.y), t: 8 });
}
function castSpell(p, slot, aim) {
  const h = S.heroes[p]; if (!h) return;
  if (slot === 5) return castLove(p);
  const so = h.sl && h.sl[slot]; if (!so) return;
  const A = spAt(so.id, so.lv), sp = A.def, own = spEl(so.id) === HEROES[h.k].el;
  if (h.cds[slot] > 0) return;
  if (S.status !== 'wave' && !DEV && !['heal', 'shield'].includes(sp.k)) return msg(p, 'Waveちゅうだけ つかえるよ');
  const m = (1 + .06 * S.wave) * SPK * (own ? 1.2 : 1);
  let tg = sp.self ? { x: h.x, y: h.y } : (bestTarget(h, 8) || null);
  if (!sp.self && aim && aim.tx !== undefined && isFinite(aim.tx) && isFinite(aim.ty)) { const R = (sp.len || 8) + .5, dx = aim.tx - h.x, dy = aim.ty - h.y, L = Math.hypot(dx, dy); tg = L > R ? { x: h.x + dx / L * R, y: h.y + dy / L * R } : { x: aim.tx, y: aim.ty }; } // aimed by dragging the skill button
  const gl4 = so.lv >= 4 && ['fox', 'bind', 'barrier', 'prism', 'swords', 'yami'].includes(sp.k); // global MAX forms: centred on the hero, no target needed
  if (!tg && gl4) tg = { x: h.x, y: h.y };
  if (sp.k === 'barrier') tg = { x: h.x, y: h.y }; // 日月の結界: spreads out from Momo herself
  if (!tg && (['nuke', 'rain', 'beam', 'blast', 'tornado', 'wblade', 'spikes', 'meteor', 'pull', 'zone', 'chain', 'mirror', 'fox', 'prism', 'swords', 'yami', 'bind', 'domain'].includes(sp.k) || (sp.k === 'freeze' && sp.r))) return msg(p, 'ちかくに てきがいないよ');
  const src = { spell: 1, hero: p };
  const CUT = A.u ? 1.15 : 0; if (CUT) window.__hsUntil = Math.max(window.__hsUntil || 0, performance.now() + CUT * 1000); // every ultimate: the cut-in plays with the game paused, then the spell starts
  const f = { k: 'spell', cut: CUT, h: A.h, s: A.s, lv: so.lv, u: A.u, dl: sp.dl, hero: h.k, r: sp.r, len: sp.len, w: sp.w, p, hx: r2(h.x), hy: r2(h.y), x: tg ? r2(tg.x) : r2(h.x), y: tg ? r2(tg.y) : r2(h.y) };
  switch (sp.k) {
    case 'nuke': { if (sp.dl) { S.pend.push({ t: S.time + sp.dl, x: tg.x, y: tg.y, r: sp.r, d: sp.d * m, burn: sp.burn, stun: sp.stun, kb: sp.kb, p }); break; } const ne = enemiesNear(tg, sp.r); for (const e of ne) { hurt(e, sp.d * m, src); affect(e, { stun: sp.stun, burn: sp.burn }); } if (sp.kb) knock(tg, ne, sp.kb); break; }
    case 'rain': for (let i = 0; i < sp.c; i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * sp.r; const px = tg.x + Math.cos(a) * r, py = tg.y + Math.sin(a) * r; S.pend.push({ t: S.time + (sp.big ? .7 : .25) + i * (sp.big ? .16 : .09), x: px, y: py, r: sp.big ? 1.2 : .8, d: sp.d * m, slow: sp.slow, burn: sp.burn, p }); (f.pts = f.pts || []).push([r2(px), r2(py)]); } f.c = sp.c; break;
    case 'beam': {
      const dx = tg.x - h.x, dy = tg.y - h.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
      f.x2 = r2(h.x + ux * sp.len); f.y2 = r2(h.y + uy * sp.len);
      for (const e of S.enemies) { const t = (e.x - h.x) * ux + (e.y - h.y) * uy; if (t < 0 || t > sp.len) continue; const off = Math.abs((e.x - h.x) * uy - (e.y - h.y) * ux); if (off <= sp.w / 2 + .3) { hurt(e, sp.d * m, src); affect(e, { burn: sp.burn }); } }
      break;
    }
    case 'blast': { // a breath beam: charge for dl seconds, then hit everything on the line in ticks for bt seconds
      const dx = tg.x - h.x, dy = tg.y - h.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, n = Math.max(3, Math.round(sp.bt / .2));
      f.x2 = r2(h.x + ux * sp.len); f.y2 = r2(h.y + uy * sp.len); f.bt = sp.bt;
      for (let i = 0; i < n; i++) S.pend.push({ t: S.time + sp.dl + i * sp.bt / n, line: [h.x, h.y, ux, uy, sp.len, sp.w], x: h.x, y: h.y, r: 0, d: sp.d * m / n, burn: sp.burn, kb: sp.kb, p });
      break; }
    case 'wblade': { // a wind blade flies down the line (hits each enemy as it passes); MAX: one giant blade + a fan of a thousand little ones + an X burst at the end
      const dx = tg.x - h.x, dy = tg.y - h.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, ft = sp.len / sp.spd, mx = so.lv >= 4, n = 6;
      f.x2 = r2(h.x + ux * sp.len); f.y2 = r2(h.y + uy * sp.len); f.ft = ft;
      if (mx) { let L2 = sp.len; while (L2 > 0) { const o2 = hexAt(h.x + ux * L2, h.y + uy * L2); if (o2 && HWALK[o2.t]) break; L2 -= .5; } f.ex = r2(h.x + ux * Math.max(0, L2)); f.ey = r2(h.y + uy * Math.max(0, L2)); } // Mike himself ends the dash at the far end (last walkable spot)
      if (mx) { // 居合: Mike dashes the line as wind (dl), a beat of stillness, then every cut lands at once (3 quick ticks) and the whole line bursts
        const t0 = S.time + sp.dl + .15 + .55, ln = [h.x, h.y, ux, uy, sp.len, sp.w];
        for (let k = 0; k < 3; k++) S.pend.push({ t: t0 + k * .1, line: ln, x: h.x, y: h.y, r: 0, d: sp.d * m * .2, stun: .5, p });
        S.pend.push({ t: t0 + .55, line: ln, x: h.x, y: h.y, r: 0, d: sp.d * m * .4, kb: sp.kb * 1.6, p });
      } else for (let i = 0; i < n; i++) S.pend.push({ t: S.time + sp.dl + (i + .5) * ft / n, line: [h.x + ux * sp.len * i / n, h.y + uy * sp.len * i / n, ux, uy, sp.len / n + .3, sp.w], x: h.x, y: h.y, r: 0, d: sp.d * m, kb: sp.kb, p });
      break; }
    case 'spikes': { // a line of stone spikes bursting out of the ground from Taro to the enemy; MAX: 8 cracks + a stone cage round the target that then shatters
      const dx = tg.x - h.x, dy = tg.y - h.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, mx = so.lv >= 4;
      if (!mx) { f.x2 = r2(h.x + ux * sp.len); f.y2 = r2(h.y + uy * sp.len); const n = 6, run = .4; // the wave runs out over ~0.4s
        for (let i = 0; i < n; i++) S.pend.push({ t: S.time + sp.dl + (i + .5) * run / n, line: [h.x + ux * sp.len * i / n, h.y + uy * sp.len * i / n, ux, uy, sp.len / n + .3, sp.w], x: h.x, y: h.y, r: 0, d: sp.d * m, stun: sp.stun, kb: sp.kb, p }); }
      else { // MAX 大地の怒り: a line of huge spike mountains runs at the enemy, then a castle-sized mountain bursts up at the end and stays as a barrier
        const L2 = Math.min(L, sp.len), ex = h.x + ux * L2, ey = h.y + uy * L2; f.x2 = r2(ex); f.y2 = r2(ey); const n = 6, run = .6;
        for (let i = 0; i < n; i++) S.pend.push({ t: S.time + sp.dl + (i + .5) * run / n, line: [h.x + ux * L2 * i / n, h.y + uy * L2 * i / n, ux, uy, L2 / n + .3, sp.w], x: h.x, y: h.y, r: 0, d: sp.d * m * .45, stun: 1, kb: 1, p });
        S.pend.push({ t: S.time + sp.dl + run + .15, x: ex, y: ey, r: 2.2, d: sp.d * m * .3, kb: 4, stun: .6, p, mt: { hp: 1800 * (1 + .1 * S.wave), life: 30 } }); }
      break; }
    case 'meteor': { // a boulder (MAX: a mountain) falls from a sky circle onto the target: crater, enemies turned to stone; MAX shatters them after
      const mx = so.lv >= 4; S.pend.push({ t: S.time + sp.dl, x: tg.x, y: tg.y, r: sp.r, d: sp.d * m * (mx ? .6 : 1), pet: sp.pet, kb: mx ? 0 : sp.kb, p, mt: mx ? { hp: 2200 * (1 + .1 * S.wave), life: 30, drop: 1 } : undefined }); // MAX 天割り: the fallen mountain stays as a barrier
      if (mx) S.pend.push({ t: S.time + sp.dl + sp.pet - .2, x: tg.x, y: tg.y, r: sp.r + .3, d: sp.d * m * .4, kb: sp.kb, p });
      break; }
    case 'mirror': { // ❄️ 氷鏡: six ice mirrors ring the target, Shiro's reflections cut from each (6 quick hits + slow). MAX 千年氷華: a giant ice lotus seals everything in ice coffins, then they shatter
      if (so.lv < 4) { const n = 6; for (let i = 0; i < n; i++) S.pend.push({ t: S.time + sp.dl + i * .13, x: tg.x, y: tg.y, r: sp.r, d: sp.d * m / n, slow: sp.slow, p }); }
      else { S.pend.push({ t: S.time + sp.dl, x: tg.x, y: tg.y, r: sp.r, d: sp.d * m, p, mt: { hp: 2600 * (1 + .1 * S.wave), life: 30, drop: 1, kind: 'lotus' } }); S.pend.push({ t: S.time + sp.dl + .05, x: tg.x, y: tg.y, r: sp.R, d: sp.d * m * .12, frz: sp.frz, p }); f.frz = sp.frz; f.R = sp.R; }
      break; }
    case 'fox': { // ❄️ 狐火: ice fox spirits hunt the nearest enemies. MAX 九尾氷神: a nine-tailed ice god freezes time for everything around, then one tail sweep shatters it all
      if (so.lv < 4) { const ls = enemiesNear(tg, sp.r).sort((a, b) => dist(a, tg) - dist(b, tg)); f.pts = [];
        for (let i = 0; i < sp.c; i++) { const e = ls[i % Math.max(1, ls.length)]; if (!e) break; const tt = sp.dl + .25 + i * .12 + dist(h, e) * .05; S.pend.push({ t: S.time + tt, eid: e.id, x: e.x, y: e.y, r: .9, d: sp.d * m, slow: sp.slow, p }); f.pts.push([r2(e.x), r2(e.y), r2(tt)]); } }
      else { S.sums = S.sums || []; const id = ++uid, hp = 5200 * (1 + .12 * S.wave); h.invT = S.time + sp.dl; S.sums.push({ id, kind: 'fox9', x: h.x, y: h.y + .6, hp, max: hp, t: S.time, cast: sp.dl, life: sp.life, d: sp.d * m, p, st: 'cast', cd: [0, 1, 3], hit: new Set() }); f.id = id; f.x = r2(h.x); f.y = r2(h.y + .6); f.life = sp.life; }
      break; }
    case 'barrier': { // ✨ 月の結界: a crescent-moon dome — pushes enemies out, small holy damage, heals the castle. MAX 月宮: a full moon rises — moonlight strikes every enemy around, full repair + tower buff + a big dome on the castle
      if (so.lv < 4) { S.zones.push({ x: tg.x, y: tg.y, r: sp.r, t0: S.time + sp.dl, until: S.time + sp.dl + sp.t, dps: sp.d * m / 2, push: sp.push, burn: sp.burn, p, c: 0xfff3bf, inv: 1, lb: 1, zid: ++uid }); S.hearts = Math.min(40, S.hearts + sp.heal); for (const w of S.walls) if (dist(w, tg) < sp.r + 1) w.hp = Math.min(w.max, w.hp + w.max * .4); for (const t of S.towers) if (dist(t, tg) < sp.r + 1) t.hp = Math.min(t.max, t.hp + t.max * .4); f.t = sp.t; }
      else { S.pend.push({ t: S.time + sp.dl, x: h.x, y: h.y, r: sp.br, d: sp.d * m, stun: .6, burn: sp.burn, p, heal: sp.heal, buff: sp.buff }); S.zones.push({ x: h.x, y: h.y, r: sp.br, t0: S.time + sp.dl, until: S.time + sp.dl + sp.bt, dps: 60 * m, push: 3.4, burn: 30, p, c: 0xfff3bf, inv: 1, lb: 2, zid: ++uid }); for (const w of S.walls) if (dist(w, h) < sp.br + 1) w.hp = w.max; for (const t of S.towers) if (dist(t, h) < sp.br + 1) t.hp = t.max; f.x = r2(h.x); f.y = r2(h.y); f.cx = r2(CASTLE.x); f.cy = r2(CASTLE.y); f.t = sp.bt; f.R = sp.br; }
      break; }
    case 'swords': { // ✨ 光剣召喚: gates of light open behind Momo and swords of light shoot out of them at the enemies, then stick in the ground. MAX 千剣・天光: 50 gates, 500 swords, then every sword in the ground bursts at once
      const ls = enemiesNear(h, sp.r).sort((a, b) => dist(a, h) - dist(b, h)), N = sp.c, FL = .24; f.pts = []; f.n = sp.g; f.t = r2(sp.fire);
      for (let i = 0; i < N; i++) { const e = ls.length ? ls[so.lv >= 4 ? (Math.random() * ls.length) | 0 : i % Math.min(ls.length, Math.max(1, Math.ceil(N / 2)))] : null, tt = sp.dl + FL + sp.fire * (so.lv >= 4 ? Math.pow(i / N, .7) : i / N); // MAX: starts slow, builds to a storm
        const a = Math.random() * 6.283, rr = 2 + Math.random() * 7, px = e ? e.x + (Math.random() - .5) * .5 : (tg ? tg.x : h.x) + Math.cos(a) * rr, py = e ? e.y + (Math.random() - .5) * .5 : (tg ? tg.y : h.y) + Math.sin(a) * rr;
        if (e) S.pend.push({ t: S.time + tt, eid: e.id, x: px, y: py, r: .7, d: sp.d * m, p }); f.pts.push([r2(px), r2(py), r2(tt)]); }
      if (sp.fin) { const T = sp.dl + FL + sp.fire + .6; S.pend.push({ t: S.time + T, x: h.x, y: h.y, r: sp.r, d: sp.fin * m, stun: .8, kb: 1.2, p }); f.fin = r2(T); }
      f.x = r2(h.x); f.y = r2(h.y); break; }
    case 'prism': { // ✨ プリズム: a crystal shatters into rainbow lasers that hop enemy to enemy. MAX 天の川: the Milky Way pours across the sky and showers the whole field with comets
      if (so.lv < 4) { let cur = enemiesNear(tg, 2.5).sort((a, b) => dist(a, tg) - dist(b, tg))[0] || bestTarget(h, sp.r); const done = new Set(); f.pts = [[r2(tg.x), r2(tg.y)]];
        for (let k = 0; k < sp.c && cur; k++) { done.add(cur); S.pend.push({ t: S.time + sp.dl + k * .08, eid: cur.id, x: cur.x, y: cur.y, r: .8, d: sp.d * m, p }); f.pts.push([r2(cur.x), r2(cur.y)]);
          let best = null, bd = 3.6; for (const e of S.enemies) { if (done.has(e) || e.hp <= 0) continue; const dd = dist(e, cur); if (dd < bd) { bd = dd; best = e; } } cur = best; } }
      else { const ls = enemiesNear(h, sp.r); f.pts = [];
        for (let i = 0; i < sp.c; i++) { const e = ls.length ? ls[(Math.random() * ls.length) | 0] : null, a = Math.random() * 6.28, rr = Math.sqrt(Math.random()) * 6, px = e ? e.x + (Math.random() - .5) : h.x + Math.cos(a) * rr, py = e ? e.y + (Math.random() - .5) : h.y + Math.sin(a) * rr, tt = sp.dl + i * .065;
          S.pend.push({ t: S.time + tt, x: px, y: py, r: 1.1, d: sp.d * m, p }); f.pts.push([r2(px), r2(py), r2(tt)]); } f.x = r2(h.x); f.y = r2(h.y); }
      break; }
    case 'yami': { // 🌑 宵断ち: Kuro's katana, cloaked in darkness, throws crescent cuts that slice the air itself. MAX 黒月閃: one stroke splits the world along a line; when the blade is sheathed, everything on that line is cut, then a black moon bursts
      if (so.lv < 4) { const bx = tg.x - h.x, by = tg.y - h.y, L = Math.hypot(bx, by) || 1, a0 = Math.atan2(by, bx); f.pts = []; f.len = sp.len; f.w = sp.w;
        const ui = e => 1 - Math.pow(1 - e, 1 / 1.25); /* v88: damage lands where the slash touches — the line is split into pieces timed to the fin (VFX dur .4, ease 1.25) */
        for (let i = 0; i < sp.c; i++) { const a = a0 + (i - (sp.c - 1) / 2) * .3, ux = Math.cos(a), uy = Math.sin(a), t = sp.dl + i * .22, L0 = sp.len - .3; for (let k = 0; k < 3; k++) S.pend.push({ t: S.time + t - .1 + ui(k / 3) * .4, line: [h.x + ux * (.3 + L0 * k / 3), h.y + uy * (.3 + L0 * k / 3), ux, uy, L0 / 3 + .01, sp.w], x: h.x, y: h.y, r: 0, d: sp.d * m, slow: .5, kb: .3, p }); f.pts.push([r2(ux), r2(uy), r2(t)]); } break; }
      const ls = enemiesNear(h, 18); let cx = h.x + 6, cy = h.y, bn = -1; /* stay on screen */ for (const e of ls) { const n = ls.filter(o => Math.hypot(o.x - e.x, o.y - e.y) < 3).length; if (n > bn) { bn = n; cx = e.x; cy = e.y; } }
      const dx = cx - h.x, dy = cy - h.y, dd = Math.hypot(dx, dy) || 1, ux = dx / dd, uy = dy / dd, line = [h.x, h.y, ux, uy, sp.len, sp.w]; /* straight from Kuro at the densest crowd */ // 次元斬り: one near-vertical cut down the whole screen through the thickest crowd
      { const ui = e => 1 - Math.pow(1 - e, 1 / 1.25), N = 10, L0 = sp.len - 1.2, B = bhScan(h, ux, uy, L0, sp.dl, sp.sh, ui), fy = B.stop ? B.stop.e : 2, fe = B.fire && B.fire.e < fy ? B.fire.e : 2, D = sp.d * m; f.rx = []; // v96 reactions: the orb's path is checked against everything it can touch (☯ 陰陽 / ⛰️ 重力崩壊 / 🪷 砕氷 / 🌪️ 黒嵐 / 🔥 黒炎)
        if (fe < 2) { const q = B.fire, rest = (Math.min(1, fy) - q.e) * L0; S.pend.push({ t: S.time + q.t, bfire: 1, x: q.x, y: q.y, ux, uy, len: rest, dps: 130 * m, p, r: 0, d: 0 }); f.rx.push({ k: 'fire', t: r2(q.t), x: r2(q.x), y: r2(q.y) }); }
        if (B.stop) { const q = B.stop, R = { k: q.k, t: r2(q.t), x: r2(q.x), y: r2(q.y) };
          if (q.k === 'yy') { const big = q.z.lb === 2; S.pend.push({ t: S.time + q.t, yy: q.z.zid, x: q.x, y: q.y, p, r: 0, d: 0 }); Object.assign(R, { r: big ? 9 : 6.5, big: big ? 1 : 0, bx: r2(q.z.x), by: r2(q.z.y) }); }
          else if (q.k === 'grav') { S.pend.push({ t: S.time + q.t, grav: q.mt.id, x: q.x, y: q.y, dd: D * 2, m, p, r: 0, d: 0 }); Object.assign(R, { id: q.mt.id, mx: r2(q.mt.x), my: r2(q.mt.y) }); }
          else if (q.k === 'ice') { S.pend.push({ t: S.time + q.t, shat: q.mt.id, x: q.x, y: q.y, dd: D * 1.6, p, r: 0, d: 0 }); Object.assign(R, { id: q.mt.id, mx: r2(q.mt.x), my: r2(q.mt.y) }); }
          else if (q.k === 'storm') { const z = q.z, rem = Math.max(2.5, z.until - (S.time + q.t)); S.pend.push({ t: S.time + q.t, bst: z.id, x: q.zx, y: q.zy, dd: D, p, r: 0, d: 0 }); Object.assign(R, { x: r2(q.zx), y: r2(q.zy), tid: z.id, vx: r2(z.vx || 0), vy: r2(z.vy || 0), r: r2(z.r * 1.8), dur: r2(rem * 2 + 2) }); }
          f.rx.push(R); f.yy = R.t; }
        for (let k = 0; k < N; k++) if (k / N < fy) S.pend.push({ t: S.time + sp.dl + ui(k / N) * sp.sh, line: [h.x + ux * (1.2 + L0 * k / N), h.y + uy * (1.2 + L0 * k / N), ux, uy, L0 / N + .01, sp.w], x: cx, y: cy, r: 0, d: D * (k / N >= fe ? 1.3 : 1), burn: k / N >= fe ? 60 : 0, kb: 1, p }); } // v91: the black orb hits each piece of the line as it passes (any direction — the densest crowd within 18); after 黒炎 it burns
      f.x = r2(cx); f.y = r2(cy); f.len = sp.len; f.w = sp.w; f.pts = [[r2(ux), r2(uy)]]; f.fin = r2(sp.dl + sp.sh); break; }
    case 'bind': { // 🌑 影縫い: kunai stitch the shadows of the nearest enemies (bound), then shadow hands drag them. MAX 月蝕: an eclipse — Kuro is behind every enemy at once; one sheathe and they all fall
      const ls = enemiesNear(so.lv < 4 ? tg : h, sp.r).sort((a, b) => dist(a, tg) - dist(b, tg)).slice(0, sp.c); f.pts = ls.map(e => [r2(e.x), r2(e.y)]);
      for (const e of ls) { affect(e, { stun: sp.dl + sp.bt + .15 }); S.pend.push({ t: S.time + sp.dl + sp.bt, eid: e.id, x: e.x, y: e.y, r: .9, d: sp.d * m, p }); if (so.lv < 4) S.pend.push({ t: S.time + sp.dl, eid: e.id, x: e.x, y: e.y, r: .9, d: sp.d * m * .15, p }); }
      if (so.lv >= 4) { f.x = r2(h.x); f.y = r2(h.y); } f.bt = sp.bt; break; }
    case 'domain': { // 🌑 影領域: the ground turns to ink — enemies inside crawl and get cut by shadow blades. MAX 黒猫領域展開: domain expansion, then a giant shadow-cat maw bites the whole thing shut
      S.zones.push({ x: tg.x, y: tg.y, r: sp.r, t0: S.time + sp.dl, until: S.time + sp.dl + sp.t, dps: sp.dps * m, slow: sp.slow, pull: so.lv >= 4 ? 1 : 0, ps: .5, p, c: 0x7b2cbf, inv: 1 }); f.t = sp.t;
      if (so.lv >= 4) S.pend.push({ t: S.time + sp.dl + sp.t, x: tg.x, y: tg.y, r: sp.r + .3, d: sp.d * m, stun: 1, kb: 1.5, p });
      break; }
    case 'tornado': { // charge dl, then one tornado: pulls enemies in, lifts the ones near the eye, grinds them, then flings everything out
      let vx = 0, vy = 0; if (sp.mv) { const L = Math.hypot(tg.x - CASTLE.x, tg.y - CASTLE.y) || 1; vx = (tg.x - CASTLE.x) / L * sp.mv; vy = (tg.y - CASTLE.y) / L * sp.mv; } // MAX crawls back up the enemy road
      const zid = ++uid; f.id = zid; S.zones.push({ id: zid, tw: 1, x: tg.x, y: tg.y, r: sp.r, t0: S.time + sp.dl, until: S.time + sp.dl + sp.t, dps: sp.d * m * .7 / sp.t, pull: 1, ps: sp.ps, lift: 1, vx, vy, kb: sp.kb, ed: sp.d * m * .3, p, c: sp.col, inv: 1 });
      f.t = sp.t; f.vx = r2(vx); f.vy = r2(vy); break; }
    case 'pull': S.zones.push({ x: tg.x, y: tg.y, r: sp.r, until: S.time + 3, dps: sp.d * m / 3, pull: 1, p, c: sp.col }); break;
    case 'zone': S.zones.push({ x: tg.x, y: tg.y, r: sp.r, until: S.time + sp.t, dps: sp.dps * m, slow: sp.slow, p, c: sp.col }); f.t = sp.t; break;
    case 'global': for (const e of S.enemies) hurt(e, sp.d * m, src); if (sp.kb) knock(h, S.enemies, sp.kb); if (sp.heal) { S.hearts = Math.min(40, S.hearts + sp.heal); repairAll(); } break;
    case 'freeze': for (const e of (sp.r ? enemiesNear(tg, sp.r) : S.enemies)) { hurt(e, sp.d * m, src); affect(e, { stun: sp.t }); } f.g = !sp.r; break;
    case 'heal': S.hearts = Math.min(40, S.hearts + sp.c); for (const w of S.walls) w.hp = Math.min(w.max, w.hp + w.max * .5); for (const t of S.towers) t.hp = Math.min(t.max, t.hp + t.max * .5); break;
    case 'shield': S.shieldT = sp.t; break;
    case 'buff': S.buffT = sp.t; break;
    case 'clone': { S.clones = S.clones.filter(c => c.p !== p); const n = sp.c || 1; for (let i = 0; i < n; i++) { const a = i / n * 6.283; S.clones.push({ ...newHero(h.k, h.x + Math.cos(a) * 1.2, h.y + Math.sin(a) * 1.2), lv: h.lv, until: S.time + sp.t, p, oa: a }); } f.n = n; break; }
    case 'chain': {
      let cur = enemiesNear(h, 8).sort((a, b) => a.rem - b.rem)[0]; const done = new Set(), pts = [[r2(h.x), r2(h.y)]];
      for (let k = 0; k < sp.c && cur; k++) {
        done.add(cur); hurt(cur, sp.d * m, src); pts.push([r2(cur.x), r2(cur.y)]);
        let best = null, bd = 3; for (const e of S.enemies) { if (done.has(e) || e.hp <= 0) continue; const dd = dist(e, cur); if (dd < bd) { bd = dd; best = e; } } cur = best;
      }
      f.pts = pts; break;
    }
  }
  if (spEl(so.id) === 'fire') { const t0 = S.time + (sp.dl || 0); // 🔥 invisible 'burning here' markers so 黒月 can catch fire (黒炎)
    if (f.x2 !== undefined) { const dx = f.x2 - h.x, dy = f.y2 - h.y, L = Math.hypot(dx, dy) || 1; for (let d = 0; d <= L; d += 1.5) S.zones.push({ mk: 1, fz: 1, x: h.x + dx / L * d, y: h.y + dy / L * d, r: (sp.w || 1) / 2 + .4, t0, until: t0 + (sp.bt || .5) + .5, dps: 0, inv: 1 }); }
    else if (tg) S.zones.push({ mk: 1, fz: 1, x: tg.x, y: tg.y, r: sp.r || 1.5, t0, until: t0 + 1.5, dps: 0, inv: 1 }); }
  if (spEl(so.id) === 'fire' && S.mts && S.mts.length) for (const mt of S.mts) { // 🔥 + ⛰️ reaction: the mountain blows up into a lava pool
    let hit = false; const rad = mt.rad;
    if (f.x2 !== undefined && f.y2 !== undefined) { const dx = f.x2 - h.x, dy = f.y2 - h.y, L = Math.hypot(dx, dy) || 1, t = Math.max(0, Math.min(L, ((mt.x - h.x) * dx + (mt.y - h.y) * dy) / L)); hit = Math.hypot(h.x + dx / L * t - mt.x, h.y + dy / L * t - mt.y) <= (sp.w || 1) / 2 + rad; }
    if (!hit && tg) hit = Math.hypot(tg.x - mt.x, tg.y - mt.y) <= (sp.r || 1.5) + rad;
    if (hit) S.pend.push(mt.kind === 'lotus' ? { t: S.time + (sp.dl || .3) + .1, steam: mt.id, p, x: mt.x, y: mt.y, r: 0, d: 0 } : { t: S.time + (sp.dl || .3) + .1, lava: mt.id, p, x: mt.x, y: mt.y, r: 0, d: 0 });
  }
  h.cds[slot] = sp.cd * (1 - S.mods.cd) * (own ? .85 : 1); h.atkT = .5;
  if (A.u) { fx({ k: 'cutin', h: A.h, s: A.s, n: A.n, e: A.e, col: A.col, hero: h.k, p }); }
  fx(f);
}
function castLove(p) {
  if (S.status !== 'wave') return msg(p, 'Waveちゅうだけ つかえるよ');
  if (S.wave - S.love.usedW < 10) return msg(p, `💞 Wave ${S.love.usedW + 10}から また つかえるよ`);
  S.love.p[p] = S.time;
  if (S.solo || S.time - S.love.p[1 - p] <= 3) {
    S.love.usedW = S.wave;
    for (const e of S.enemies) hurt(e, EN[e.ty].boss === 2 ? e.max * .12 : 400 + S.wave * 30, { spell: 1 });
    S.hearts = Math.min(40, S.hearts + 5); repairAll(); S.slowT = .9; fx({ k: 'cutin', love: 1 }); fx({ k: 'love' });
  } else msg(1 - p, '💞 あいてがラブパワーをおしたよ！3びょういないにおして！');
}

// ---------------- simulation ----------------
const CASTLE = { x: 0, y: 0 };
function bossAI(e, E, dt) { // v101: castle-sized bosses — roar / charge (dinos), breath (dragons), rage at 50%
  const k = E.bk, nm = BKN[k];
  if (!e.bk0) { e.bk0 = 1; e.aT = 5; if (k === 'trice') e.sh = Math.round(e.max * .4); fx({ k: 'bab', a: 'enter', b: k, x: r2(e.x), y: r2(e.y) }); fx({ k: 'banner', s: `${nm} が あらわれた！`, big: 1 }); }
  if (!e.rage && e.hp < e.max * .5) { e.rage = 1; e.spMul = (e.spMul || 1) * 1.3; e.aT = Math.min(e.aT, 1); fx({ k: 'banner', s: `😡 ${nm} が おこった！`, big: 1 }); fx({ k: 'bab', a: 'roar', b: k, x: r2(e.x), y: r2(e.y), big: 1 }); }
  if (e.chT > 0) e.chT -= dt;
  e.aT -= dt * (e.rage ? 1.6 : 1); if (e.aT > 0 || e.stunT > 0) return;
  if (k === 'trex' || k === 'trice') {
    e.aS = (e.aS || 0) + 1;
    if (k === 'trex' && e.aS % 2) { for (const o of enemiesNear(e, 7)) if (o !== e) o.hasteT = 4; fx({ k: 'bab', a: 'roar', b: k, x: r2(e.x), y: r2(e.y) }); e.aT = 7; } // roar: everything nearby speeds up
    else { e.chT = 1.6; fx({ k: 'bab', a: 'charge', b: k, x: r2(e.x), y: r2(e.y), vx: r2(e.vx), vy: r2(e.vy) }); e.aT = k === 'trice' ? 7 : 8; } // charge: 3× speed, 4× damage to whatever blocks it
    return;
  }
  let tg = null, bd = 10; for (const t of S.towers) { if (t.dead || t.hp <= 0) continue; const d = dist(t, e); if (d < bd) { bd = d; tg = t; } }
  if (!tg) { e.aT = 2; return; }
  const ice = k === 'ice', hit = S.towers.filter(t => !t.dead && t.hp > 0 && dist(t, tg) < 2.6);
  for (const t of hit) { t.hp -= t.max * (ice ? .12 : .25); if (ice) t.frzT = e.rage ? 5 : 3.5; if (t.hp <= 0 && !t.dead) { t.dead = 1; S.broke = 1; } }
  fx({ k: 'bab', a: 'breath', b: k, x: r2(e.x), y: r2(e.y), tx: r2(tg.x), ty: r2(tg.y), tws: hit.map(t => [r2(t.x), r2(t.y)]), dur: ice ? (e.rage ? 5 : 3.5) : 4 });
  if (k === 'final' && e.rage) for (const o of enemiesNear(e, 8)) if (o !== e) o.hasteT = 4;
  e.aT = ice ? 9 : 7;
}
let TGRID = null, TBYID = null;
function troopTouch(e) { const cx = Math.floor(e.x), cy = Math.floor(e.y); let best = null, bd = .62; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const a = TGRID.get((cx + i) + ',' + (cy + j)); if (a) for (const t of a) { const d = Math.hypot(t.x - e.x, t.y - e.y); if (d < bd) { bd = d; best = t; } } } return best; }
function moveEnemy(e, dt) {
  const E = EN[e.ty];
  const m = e.stunT > 0 ? 0 : (1 - e.slowF);
  const sp = E.sp * m * e.spMul * SPD * (E.fly ? FLYK : 1) * Math.sqrt((MAP.N || 16) / 16) * (e.hasteT > 0 ? 1.4 : 1) * (e.chT > 0 ? 3 : 1);
  e.at = 0;
  if (!E.fly && !(e.blkT > 0) && TGRID && TGRID.size) { const t = troopTouch(e); if (t) { e.blk = t.id; e.blkT = .3; } } // v106 ⚔️ enemies stop and fight any soldier they bump into
  if (e.blkT > 0 && !E.fly) { e.blkT -= dt; const t = TBYID && TBYID.get(e.blk); if (t && Math.hypot(t.x - e.x, t.y - e.y) < .9) { e.vx = (t.x - e.x) * .01; e.vy = (t.y - e.y) * .01; e.at = 1; if (e.stunT <= 0) t.hp -= edps(e) * .55 * (1 - e.slowF * .5) * ((TT[t.ty] && TT[t.ty].arm) || 1) * dt; return; } }
  if (e.kvx || e.kvy) {
    const nx = e.x + e.kvx * dt, ny = e.y + e.kvy * dt, hh = hexAt(nx, ny);
    if (E.fly || (hh && PASS[hh.t] && FLOW.has(hh.k) && !(OCC.has(hh.k) && OCC.get(hh.k).k !== 'p'))) { e.x = nx; e.y = ny; } else { e.kvx = e.kvy = 0; }
    const d = Math.exp(-9 * dt); e.kvx *= d; e.kvy *= d; if (Math.abs(e.kvx) + Math.abs(e.kvy) < .05) e.kvx = e.kvy = 0;
  }
  if (E.fly) {
    const dx = CASTLE.x - e.x, dy = CASTLE.y - e.y, L = Math.hypot(dx, dy) || 1;
    e.rem = L; if (L < 1.5) return 'leak';
    e.vx = dx / L * sp; e.vy = dy / L * sp; e.x += e.vx * dt; e.y += e.vy * dt; return;
  }
  if (!e.ek || !HEX.get(e.ek)) { const h0 = hexAt(e.x, e.y); if (h0 && PASS[h0.t]) e.ek = h0.k; else { let b = null, bd = 1e9; for (const o of HEX.values()) if (PASS[o.t] && FLOW.has(o.k)) { const d = dist(o, e); if (d < bd) { bd = d; b = o; } } e.ek = b && b.k; } }
  { const hh = hexAt(e.x, e.y); if (hh && hh.k !== e.ek && PASS[hh.t] && FLOW.has(hh.k) && !(OCC.has(hh.k) && OCC.get(hh.k).k !== 'p')) { e.ek = hh.k; e.nk = null; } }
  const cur = HEX.get(e.ek);
  if (!cur) { e.x *= .98; e.y *= .98; return; }
  const fc = FLOW.get(cur.k);
  if (fc === 0) return 'leak';
  // free movement: track the hex we are standing on, steer along the flow gradient (blend of all downhill neighbours) + wander
  if (e.fv !== flowVer || !e.nk) {
    e.fv = flowVer; let best = null, bd = fc ?? 1e9;
    for (const n of cur.nb) { if (!canmove(cur, n)) continue; const d = FLOW.get(n.k); if (d !== undefined && d < bd - 1e-6) { bd = d; best = n; } }
    e.nk = best ? best.k : null;
  }
  const nx = e.nk && HEX.get(e.nk);
  const oc = nx && OCC.get(nx.k);
  if (nx && oc && oc.k !== 'p') {
    const tx = cur.x + (nx.x - cur.x) * .36 + e.ox * .6, ty = cur.y + (nx.y - cur.y) * .36 + e.oy * .6;
    const dx = tx - e.x, dy = ty - e.y, L = Math.hypot(dx, dy);
    e.rem = (FLOW.get(nx.k) || 0) + 1;
    if (L < .12) {
      e.vx = e.vy = 0; e.at = 1;
      if (e.stunT <= 0) { const blocker = oc.o; blocker.hp -= edps(e) * (1 - e.slowF * .5) * (e.chT > 0 ? 4 : 1) * dt; e.atkDir = [nx.x - e.x, nx.y - e.y]; if (blocker.hp <= 0 && !blocker.dead) { blocker.dead = 1; S.broke = 1; } }
      return;
    }
    const v = Math.min(sp * dt, L); e.vx = dx / L * sp; e.vy = dy / L * sp; e.x += dx / L * v; e.y += dy / L * v; return;
  }
  let gx = 0, gy = 0;
  for (const n of cur.nb) {
    if (!canmove(cur, n)) continue; const d = FLOW.get(n.k); if (d === undefined || d >= (fc ?? 1e9) - 1e-6) continue;
    const o2 = OCC.get(n.k); if (o2 && o2.k !== 'p') continue;
    const w = (fc - d), ddx = n.x - e.x, ddy = n.y - e.y, l = Math.hypot(ddx, ddy) || 1; gx += ddx / l * w; gy += ddy / l * w;
  }
  if (!gx && !gy) { if (nx) { gx = nx.x - e.x; gy = nx.y - e.y; } else { gx = cur.x - e.x; gy = cur.y - e.y; } }
  let gl = Math.hypot(gx, gy) || 1; gx /= gl; gy /= gl;
  // keep near the centre of the corridor so we never clip into blocked hexes: pull toward current hex centre a little
  const cx = cur.x - e.x, cy = cur.y - e.y;
  const wv = Math.sin(S.time * (e.wf || .8) + (e.wph || e.id)) * .55;
  let mx = gx - gy * wv + cx * .35 + (e.sx || 0), my = gy + gx * wv + cy * .35 + (e.sy || 0);
  const ml = Math.hypot(mx, my) || 1; mx /= ml; my /= ml;
  // don't step into a hex we can't move to
  const ah = hexAt(e.x + mx * .35, e.y + my * .35);
  if (ah && ah !== cur && (!canmove(cur, ah) || !FLOW.has(ah.k) || (OCC.has(ah.k) && OCC.get(ah.k).k !== 'p'))) { mx = gx; my = gy; }
  e.rem = (fc ?? 30) + .5;
  e.vx = mx * sp; e.vy = my * sp; e.x += e.vx * dt; e.y += e.vy * dt;
  // anti-stuck: if we have not made progress for a while, hop to the next hex centre
  if (!isFinite(e.x) || !isFinite(e.y)) { e.x = cur.x; e.y = cur.y; }
  if (e.rem < (e.bestR ?? 1e9) - .5) { e.bestR = e.rem; e.stT = 0; } else if (sp > 0) { e.stT = (e.stT || 0) + dt; if (e.stT > 9) { e.stT = 0; e.bestR = e.rem; const n2 = nx || cur; e.x = n2.x + (e.ox || 0) * .3; e.y = n2.y + (e.oy || 0) * .3; e.ek = n2.k; e.nk = null; } }
}
// soft separation so hordes spread out instead of forming lines
function separate() {
  const G = new Map(), cs = .6;
  for (const e of S.enemies) { e.sx = e.sy = 0; if (EN[e.ty].fly || e.hp <= 0) continue; const k = (Math.floor(e.x / cs) * 4099 + Math.floor(e.y / cs)); let b = G.get(k); if (!b) G.set(k, b = []); b.push(e); }
  for (const e of S.enemies) {
    if (EN[e.ty].fly || e.hp <= 0) continue; const ix = Math.floor(e.x / cs), iy = Math.floor(e.y / cs); let n = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const B = G.get((ix + a) * 4099 + iy + b); if (!B) continue; for (const o of B) { if (o === e) continue; const dx = e.x - o.x, dy = e.y - o.y, d2 = dx * dx + dy * dy; if (d2 < .2 && d2 > 1e-6) { const d = Math.sqrt(d2), f = (.45 - d) / .45; e.sx += dx / d * f; e.sy += dy / d * f; if (++n > 6) break; } } }
    const l = Math.hypot(e.sx, e.sy); if (l > .9) { e.sx *= .9 / l; e.sy *= .9 / l; }
  }
}
const edps = e => { const E = EN[e.ty]; return (E.boss === 2 ? 90 : E.boss ? 30 : 3 + E.hp * .025) * (1 + .05 * S.wave) * (e.af & 32 ? 2 : 1) * EDPS; };
function step(dt) {
  if (S.slowT > 0) { S.slowT -= dt; dt *= .3; }
  S.time += dt;
  S.shieldT = Math.max(0, S.shieldT - dt); S.buffT = Math.max(0, S.buffT - dt);
  for (const h of S.heroes) for (let i = 0; i < 5; i++) h.cds[i] = Math.max(0, h.cds[i] - dt);
  const crowdOK = () => { const u = U3(); if (!u || (S.crowdW = (S.crowdW || 0) + dt) > 25) return true; return u.monReady('zq_basic'); };
  if (S.spawn.length && S.enemies.length < MAXE && crowdOK()) { S.spawnT -= dt; while (S.spawn.length && S.spawnT <= 0 && S.enemies.length < MAXE) { const [g, ty, pi] = S.spawn.shift(); spawnEnemy(ty, PORTALS[pi] || PORTALS[0]); S.spawnT += g; } }
  // damaged structures change path costs → refresh flow a few times per second
  S.flowT = (S.flowT || 0) - dt; if (S.flowT <= 0) { S.flowT = .5; computeFlow(); }
  const leaks = [];
  separate();
  TBYID = new Map(); TGRID = new Map(); for (const t of S.troops || []) { if (t.hp <= 0) continue; TBYID.set(t.id, t); const k = Math.floor(t.x) + ',' + Math.floor(t.y); let a = TGRID.get(k); if (!a) TGRID.set(k, a = []); a.push(t); }
  for (const e of S.enemies) {
    const E = EN[e.ty];
    if (e.petT > 0) e.petT -= dt; e.stunT = Math.max(0, e.stunT - dt); e.slowT = Math.max(0, e.slowT - dt); if (!e.slowT) e.slowF = 0;
    if (e.burnT > 0) { e.burnT -= dt; e.hp -= e.burnD * dt; }
    if (moveEnemy(e, dt) === 'leak') { e.leak = 1; continue; }
    if (e.af & 16 && e.hp > 0) { e.hT -= dt; if (e.hT <= 0) { e.hT = 1.2; for (const o of S.enemies) if (o !== e && o.hp > 0 && dist(o, e) < 2) o.hp = Math.min(o.max, o.hp + o.max * .06); fx({ k: 'heal2', x: r2(e.x), y: r2(e.y) }); } }
    if (E.boss === 2 && e.hp > 0) { e.sT -= dt; if (e.sT <= 0 && e.rem > 3 && (e.nS = (e.nS || 0) + 1) <= 3) { e.sT = 10; const pool = ['blob', 'pblob', 'tribal', 'ninja', 'ghost', 'bee']; for (let k = 0; k < 3; k++) spawnEnemy(pool[Math.min(pool.length - 1, Math.floor(S.wave / 9) + rnd(2))], e, S.wave, true); fx({ k: 'boss', x: r2(e.x), y: r2(e.y) }); }
      if (!e.shOnce && e.hp < e.max * .5) { e.shOnce = 1; e.sh = e.max * .1; fx({ k: 'banner', s: '🛡️ ボスがバリアをはった！' }); } }
    if (e.hasteT > 0) e.hasteT -= dt; if (E.bk && e.hp > 0) bossAI(e, E, dt);
    if (E.phases) {
      const f = e.hp / e.max, ph = f < .33 ? 2 : f < .66 ? 1 : 0;
      if (ph > e.ph) { e.ph = ph; e.spMul = ph === 1 ? 1.3 : 1.6; for (let k = 0; k < 6; k++) spawnEnemy(ph === 1 ? 'bee2' : 'ghost2', e, S.wave, true); fx({ k: 'boss', x: r2(e.x), y: r2(e.y) }); fx({ k: 'banner', s: ph === 1 ? '🐉 ドラゴンがおこった！' : '🐉 さいごのちから！', big: 1 }); }
    }
  }
  // traps
  for (const p of S.traps) {
    const T = TR[p.t], m = Math.pow(1.6, p.lv - 1) * (1 + .03 * S.wave);
    const inH = S.enemies.filter(e => e.hp > 0 && !EN[e.ty].fly && Math.abs(e.x - p.x) < .55 && Math.abs(e.y - p.y) < .55);
    if (T.dps) for (const e of inH) { hurt(e, T.dps * m * dt, { trap: 1 }); if (T.slow) affect(e, { slow: Math.min(.7, T.slow + .05 * (p.lv - 1)) }); }
    if (T.boom) { p.cd = (p.cd || 0) - dt; if (p.cd <= 0 && inH.length) { p.cd = T.cd; for (const e of enemiesNear(p, 1.25, 0)) hurt(e, T.boom * m, { trap: 1 }); fx({ k: 'trapboom', x: r2(p.x), y: r2(p.y) }); } }
  }
  // zones & pending hits
  for (const z of S.zones) { if (z.mk || (z.t0 && S.time < z.t0)) continue; if (z.vx || z.vy) { z.x += z.vx * dt; z.y += z.vy * dt; }
    if (z.lift && !z.rx && S.mts && S.mts.length) { const mt = S.mts.find(o => Math.hypot(o.x - z.x, o.y - z.y) < z.r + o.rad * .7); if (mt) stormReact(z, mt); }
    if (z.rx === 'ice') { z.frzT -= dt; if (z.frzT <= 0) { z.frzT = .9; for (const e of enemiesNear(z, z.r)) if (!EN[e.ty].boss) affect(e, { stun: .45 }); } }
    if (z.rx === 'sand') for (const e of enemiesNear(z, z.r)) if (!EN[e.ty].boss && Math.random() < dt * 1.5) { e.kvx = (e.kvx || 0) + (Math.random() - .5) * 3; e.kvy = (e.kvy || 0) + (Math.random() - .5) * 3; } for (const e of enemiesNear(z, z.r)) { hurt(e, z.dps * dt, { spell: 1, hero: z.p }); if (z.slow) affect(e, { slow: z.slow }); if (z.burn) affect(e, { burn: z.burn }); if (z.lift && !EN[e.ty].boss && dist(e, z) < z.r * .55) { e.liftT = .25; affect(e, { stun: .25 }); } if (z.push && !EN[e.ty].boss) { const dx = e.x - z.x, dy = e.y - z.y, L = Math.hypot(dx, dy) || 1, nx = e.x + dx / L * z.push * dt, ny = e.y + dy / L * z.push * dt, h1 = hexAt(nx, ny); if (h1 && PASS[h1.t]) { e.x = nx; e.y = ny; if (h1.k !== e.ek) { e.ek = h1.k; e.nk = null; } } } if (z.pull) { const dx = z.x - e.x, dy = z.y - e.y, L = Math.hypot(dx, dy); if (L > .2) { e.x += dx / L * (z.ps || 1.2) * dt; e.y += dy / L * (z.ps || 1.2) * dt; const h0 = hexAt(e.x, e.y); if (h0 && PASS[h0.t] && h0.k !== e.ek) { e.ek = h0.k; e.nk = null; } } } }
  } for (const e of S.enemies) if (e.liftT > 0) e.liftT -= dt;
  S.zones = S.zones.filter(z => { if (z.until > S.time) return true; if (z.kb) { const ne = enemiesNear(z, z.r * 1.3); for (const e of ne) { hurt(e, z.ed || 0, { spell: 1, hero: z.p }); e.liftT = 0; } knock(z, ne, z.kb); } return false; });
  S.pend = S.pend.filter(q => { if (q.t > S.time) return true; if (q.yy || q.grav || q.shat || q.bst || q.bfire) { bhReact(q); return false; } if (q.mt) spawnMt(q); if (q.lava) { lavaBurst(q.lava, q.p); return false; } if (q.steam) { steamBurst(q.steam, q.p); return false; } if (q.heal) { S.hearts = Math.min(40, S.hearts + q.heal); repairAll(); if (q.buff) S.buffT = Math.max(S.buffT || 0, q.buff); } const qe = q.eid !== undefined ? S.enemies.find(e => e.id === q.eid && e.hp > 0) : null; const ne = qe ? [qe] : q.line ? S.enemies.filter(e => { const [lx, ly, ux, uy, len, w] = q.line, t = (e.x - lx) * ux + (e.y - ly) * uy; return t > 0 && t < len && Math.abs((e.x - lx) * uy - (e.y - ly) * ux) <= w / 2 + .3; }) : enemiesNear(q, q.r); for (const e of ne) { hurt(e, q.d, { spell: 1, hero: q.p }); if (q.slow) affect(e, { slow: q.slow }); if (q.burn || q.stun) affect(e, { burn: q.burn, stun: q.stun }); if (q.pet && !EN[e.ty].boss) { e.petT = q.pet; affect(e, { stun: q.pet }); } if (q.frz) affect(e, EN[e.ty].boss ? { slow: .6 } : { stun: q.frz, slow: .5 }); } if (q.kb) { if (q.line) { for (const e of ne) { if (EN[e.ty].boss) continue; e.kvx = (e.kvx || 0) + q.line[2] * q.kb * 3; e.kvy = (e.kvy || 0) + q.line[3] * q.kb * 3; } } else knock(q, ne, q.kb); } return false; });
  // heroes & clones
  S.heroes.forEach((h, i) => heroAttack(h, i, dt));
  S.clones = S.clones.filter(c => { const o = S.heroes[c.p]; if (o && c.oa !== undefined) { const a = c.oa + S.time * .6; c.x += (o.x + Math.cos(a) * 1.25 - c.x) * Math.min(1, dt * 5); c.y += (o.y + Math.sin(a) * 1.25 - c.y) * Math.min(1, dt * 5); } heroAttack(c, c.p, dt, true); return c.until > S.time; });
  // towers
  for (const tw of S.towers) {
    if (tw.frzT > 0) { tw.frzT -= dt; continue; } // ❄️ frozen by the ice dragon's breath
    const s = tw.s; if (!s.d && !s.slow && !s.sleep) continue;
    tw.cd = (tw.cd || 0) - dt * tw.rm * (S.buffT > 0 ? 1.6 : 1) * (1 + S.mods.tspd); if (tw.cd > 0) continue;
    const inR = enemiesNear(tw, s.r, s.air);
    if (!inR.length) { tw.cd = 0; continue; }
    tw.cd = s.rt;
    inR.sort(s.strong ? (a, b) => b.hp - a.hp : (a, b) => a.rem - b.rem);
    const dmg = s.d * (tw.iceCombo ? 2 : 1), src = { ...s, moonCombo: tw.moonCombo, burnCombo: tw.burnCombo, tw: tw.t };
    if (s.aoe) { for (const e of inR) { if (s.d) hurt(e, dmg, src); affect(e, src); } fx({ k: 'ring', x: tw.x, y: tw.y, r: s.r, c: TW[tw.t].col, tid: tw.id }); }
    else if (s.chain) {
      let cur = inR[0]; const done = new Set(), pts = [[tw.x, tw.y]];
      for (let k = 0; k < s.chain && cur; k++) { done.add(cur); hurt(cur, dmg * Math.pow(.85, k), src); affect(cur, src); pts.push([r2(cur.x), r2(cur.y)]); let best = null, bd = 1.8; for (const e of S.enemies) { if (done.has(e) || e.hp <= 0) continue; const dd = dist(e, cur); if (dd < bd) { bd = dd; best = e; } } cur = best; }
      fx({ k: 'zap', pts, tid: tw.id });
    } else for (const t of inR.slice(0, s.multi)) {
      if (s.splash) { for (const e of enemiesNear(t, s.splash, s.air)) { hurt(e, dmg, src); affect(e, src); } }
      else { hurt(t, dmg * (s.ships && EN[t.ty].fly ? 2 : 1), src); affect(t, src); }
      fx({ k: 'shot', a: [tw.x, tw.y, r2(t.x), r2(t.y)], t: tw.t, tid: tw.id, boom: s.splash });
    }
  }
  stepTroops(dt); teamStep(dt);
  // 大地の怒り mountains: crumble when time is up or their hp is gone
  if (S.mts && S.mts.length) { for (const m of S.mts) if (m.kind === 'lotus') for (const e of enemiesNear(m, 3.4)) affect(e, { slow: .45 }); // the lotus breathes cold: everything near it crawls
    const before = S.mts.length; S.mts = S.mts.filter(m => { if (m.hp > 0 && S.time < m.until) return true; if (m.kind === 'lotus') { const ne = enemiesNear(m, 3.2), k = (1 + .06 * S.wave) * SPK; for (const e of ne) { hurt(e, 500 * k, { spell: 1, hero: m.p }); if (!EN[e.ty].boss) affect(e, { stun: .6 }); } } fx({ k: 'mtgone', id: m.id, x: r2(m.x), y: r2(m.y), lotus: m.kind === 'lotus' ? 1 : 0 }); return false; }); if (S.mts.length !== before) relink(); }
  stepSums(dt);
  // broken structures
  if (S.broke) {
    S.broke = 0;
    for (const arr of [S.towers, S.walls]) for (let i = arr.length - 1; i >= 0; i--) if (arr[i].dead) { const o = arr[i]; fx({ k: 'broke', x: o.x ?? hxy(o.q, o.r).x, y: o.y ?? hxy(o.q, o.r).y, w: arr === S.walls ? 1 : 0 }); arr.splice(i, 1); }
    relink();
  }
  // deaths / leaks
  const keep = [];
  for (const e of S.enemies) {
    const E = EN[e.ty];
    if (e.hp <= 0) {
      const xg = Math.round(E.g * (e.af & 32 ? 3 : 1) * (1 + S.mods.gold)), g = E.boss ? Math.round(bossPay(E, S.wave) * (1 + S.mods.gold)) : 0; if (g) addGold(g); gainXp(xg * .7 * (1 + S.mods.xp), e.last); // v106: no coins for kills (banks pay), bosses still drop a purse
      fx({ k: 'pop', x: r2(e.x), y: r2(e.y), ty: e.ty, g, el: e.af & 32, id: e.id });
      if (E.split) for (let k = 0; k < 8; k++) keep.push(detached(E.split, e));
      continue;
    }
    if (e.leak) {
      (S.lkLog = S.lkLog || {})[e.ty] = (S.lkLog[e.ty] || 0) + 1; if (S.shieldT > 0) fx({ k: 'bubble' }); else if (E.horde && (S.hleak = (S.hleak || 0) + 1) % 25) fx({ k: 'hurt' }); else { S.hearts -= Math.max(1, Math.round(((E.lk || 1) + (e.af & 32 ? 2 : 0)) * D().lk)); fx({ k: 'hurt' }); }
      continue;
    }
    keep.push(e);
  }
  S.enemies = keep;
  if (S.hearts <= 0) { S.hearts = 0; S.status = 'lose'; S.spawn = []; fx({ k: 'banner', s: '💔 おしろが こわれちゃった', big: 1 }); return; }
  if (!S.spawn.length && !S.enemies.length && !DEV) endWave();
}
function detached(ty, p) { const E = EN[ty], hp = Math.round(E.hp * hpMul(S.wave)), a = Math.random() * 6.28; return { id: ++uid, ty, x: p.x + Math.cos(a) * .4, y: p.y + Math.sin(a) * .4, ox: Math.cos(a) * .2, oy: Math.sin(a) * .2, hp, max: hp, ph: 0, stunT: 0, slowT: 0, slowF: 0, burnT: 0, burnD: 0, vx: 0, vy: 0, spMul: 1, last: -1, af: 0, sh: 0, hT: 0, sT: 99, rem: 99, at: 0, fv: -1 }; }

// ---------------- troops (barracks) ----------------
const TROOP_TY = ['knight', 'barbarian', 'rogue'];
const wallBlk = o => { const oc = o && OCC.get(o.k); return !!oc && ((oc.k === 'w' && !oc.o.g) || oc.k === 'm'); }; // v102: walls block heroes & soldiers — only 🚪 gates let them through
const tWalk = o => !!o && !!PASS[o.t] && !wallBlk(o);
const okLand = (x, y) => { const h = hexAt(x, y); return h && PASS[h.t] && h.t !== 'goal' && !(OCC.has(h.k) && OCC.get(h.k).k !== 'p' && !(OCC.get(h.k).k === 'w' && OCC.get(h.k).o.g)); };
function rallyDefault(tw) {
  // one step toward where enemies come from (higher flow)
  const o = HEX.get(hk(tw.q, tw.r)); let best = null, bd = -1;
  if (o) for (const n of o.nb) { const d = FLOW.get(n.k); if (d !== undefined && d > bd && okLand(n.x, n.y)) { bd = d; best = n; } }
  return best ? [tw.x + (best.x - tw.x) * .9, tw.y + (best.y - tw.y) * .9] : [tw.x, tw.y + .8];
}
function tMove(t, tx, ty, sp, dt) {
  const dx = tx - t.x, dy = ty - t.y, L = Math.hypot(dx, dy); if (L < .03) { t.vx = t.vy = 0; return true; }
  const v = Math.min(L, sp * dt), nx = t.x + dx / L * v, ny = t.y + dy / L * v;
  const cur = hexAt(t.x, t.y), stuck = !tWalk(cur), ok = (x, y) => { const h = hexAt(x, y); return h && (h === cur ? true : stuck ? !!PASS[h.t] : tWalk(h)); };
  if (ok(nx, ny)) { t.x = nx; t.y = ny; } else if (ok(nx, t.y)) t.x = nx; else if (ok(t.x, ny)) t.y = ny;
  t.vx = dx / L * sp; t.vy = dy / L * sp; return L < .1;
}
let TFV = 0; // bumps whenever walls/towers change → soldiers' path fields rebuild
function tField(F) { // BFS distance field from a flag over hexes soldiers can walk (through gates, never through walls)
  if (F.ff && F.ffv === TFV) return F.ff;
  const st = hexAt(F.x, F.y), d = new Map(); if (st) { d.set(st.k, 0); const Q = [st]; for (let i = 0; i < Q.length; i++) { const o = Q[i], v = d.get(o.k); for (const n of o.nb) if (!d.has(n.k) && tWalk(n)) { d.set(n.k, v + 1); Q.push(n); } } }
  F.ff = d; F.ffv = TFV; return d;
}
function troopGo(t, F, Rx, Ry, sp, dt) {
  const h = hexAt(t.x, t.y), ff = tField(F), d0 = h ? ff.get(h.k) : undefined;
  if (d0 === undefined || d0 <= 1) return tMove(t, Rx, Ry, sp, dt);
  let best = null, bd = d0; for (const n of h.nb) { const d = ff.get(n.k); if (d !== undefined && d < bd) { bd = d; best = n; } }
  return best ? tMove(t, best.x, best.y, sp, dt) : tMove(t, Rx, Ry, sp, dt);
}
function trLv(ty) { let L = 0, br = -1; for (const tw of S.towers) if (TW[tw.t].tt === ty && tw.lv > L) { L = tw.lv; br = tw.lv === 4 ? tw.br : -1; } return [L, br]; }
function trStats(ty) { const T = TT[ty], [L0, br] = trLv(ty), L = Math.max(1, L0), M = S.mods; let hp = T.hp * Math.pow(1.4, L - 1), d = T.d * Math.pow(1.35, L - 1); if (br === 0) hp *= 1.4; if (br === 1) d *= 1.4; if (M) d *= 1 + M.tdmg + (M.type[T.tw] || 0); return { hp, d, L: L0 }; }
const myTroops = p => (S.troops || []).filter(t => t.p === p);
function stepTroops(dt) {
  if (!S.troops) S.troops = []; if (!S.flags) S.flags = [];
  const wave = S.status === 'wave', fById = new Map(S.flags.map(f => [f.id, f]));
  S.troops = S.troops.filter(t => { if (t.hp > 0 && fById.has(t.fl)) return true; if (t.hp <= 0) fx({ k: 'tdie', x: r2(t.x), y: r2(t.y), id: t.id }); return false; });
  const ST = {}; for (const k of TTK) ST[k] = trStats(k);
  const per = new Map(); for (const t of S.troops) { let a = per.get(t.fl); if (!a) per.set(t.fl, a = []); a.push(t); }
  const eById = wave ? new Map(S.enemies.map(e => [e.id, e])) : null, eng = new Map();
  for (const [fid, arr] of per) { const F = fById.get(fid);
    arr.forEach((t, i) => {
      const T = TT[t.ty], st = ST[t.ty], f = t.hp / t.max; t.max = Math.round(st.hp); t.hp = Math.min(t.max, f * t.max); t.d = st.d; t.rng = T.rng;
      const a = i * 2.4, rr = i ? .42 * Math.sqrt(i) : 0, Rx = F.x + Math.cos(a) * rr, Ry = F.y + Math.sin(a) * rr * .8, atk = wave && F.m !== 'd', reach = atk ? 1e9 : T.rng > 1 ? 3.2 : 2.4; // v106: ⚔️ flags send their soldiers after every enemy on the map during a wave
      t.cd -= dt; t.at = Math.max(0, t.at - dt);
      let e = wave && t.tgt ? eById.get(t.tgt) : null;
      if (e && (e.hp <= 0 || Math.hypot(e.x - F.x, e.y - F.y) > reach + .5 || (EN[e.ty].fly && !T.air))) e = null;
      if (wave && !e) { let bd = 1e9; for (const o of S.enemies) { if (o.hp <= 0 || (EN[o.ty].fly && !T.air)) continue; if (!atk && Math.hypot(o.x - F.x, o.y - F.y) > reach) continue; const d = Math.hypot(o.x - t.x, o.y - t.y) + (eng.get(o.id) || 0) * (atk ? .6 : 1.2); if (d < bd) { bd = d; e = o; } } }
      t.tgt = e ? e.id : 0;
      if (e) {
        eng.set(e.id, (eng.get(e.id) || 0) + 1);
        const d = Math.hypot(e.x - t.x, e.y - t.y);
        if (d > T.rng) tMove(t, e.x, e.y, T.sp * 1.05, dt);
        else { t.vx = (e.x - t.x) * .01; t.vy = (e.y - t.y) * .01;
          if (T.rng < 1 && !EN[e.ty].fly) { e.blk = t.id; e.blkT = .25; if (t.ty === 'tank') for (const o of enemiesNear(t, .8)) if (!EN[o.ty].fly && !(o.blkT > 0)) { o.blk = t.id; o.blkT = .25; } } // 🪨 a tank holds back everyone around it
          if (t.cd <= 0) { t.cd = T.cd; t.at = .45; const src = { troop: 1, tw: T.tw };
            if (T.spl) for (const o of enemiesNear(e, T.spl, 1)) hurt(o, t.d, src); else hurt(e, t.d, src);
            if (T.rng < 1) knock(t, [e], .6); fx({ k: 'tatk', a: [r2(t.x), r2(t.y), r2(e.x), r2(e.y)], m: T.rng > 1 ? 1 : 0, ty: t.ty }); } }
      } else { troopGo(t, F, Rx, Ry, T.sp, dt); t.hp = Math.min(t.max, t.hp + t.max * (wave ? .03 : .5) * dt); }
    }); }
}
function troopAct(p, a) { // 🚩 flags & buying soldiers (host)
  if (!S.flags) S.flags = []; if (!S.troops) S.troops = [];
  const mine = myTroops(p), F = a.fl !== undefined ? S.flags.find(f => f.id === a.fl && f.p === p) : null;
  if (a.a === 'flag') { if (!okLand(a.x, a.y)) return msg(p, '🚩 そこには おけないよ');
    if (a.id) { const G = S.flags.find(f => f.id === a.id && f.p === p); if (!G) return; G.x = a.x; G.y = a.y; G.ffv = -1; for (const t of S.troops) if (t.fl === G.id) t.tgt = 0; }
    else { if (S.flags.filter(f => f.p === p).length >= FLAG_CAP) return msg(p, `🚩 はたは ${FLAG_CAP}こまでだよ`); S.flags.push({ id: ++uid, p, x: a.x, y: a.y }); }
    fx({ k: 'rally', x: r2(a.x), y: r2(a.y) }); return; }
  if (a.a === 'fmode') { const G = S.flags.find(f => f.id === a.id && f.p === p); if (G) G.m = a.m === 'd' ? 'd' : 'a'; return; }
  if (a.a === 'unflag') { const i = S.flags.findIndex(f => f.id === a.id && f.p === p); if (i < 0) return; let g = 0; S.troops = S.troops.filter(t => { if (t.fl !== a.id) return true; g += Math.floor(t.spent * .5); return false; }); S.gold[p] += g; S.flags.splice(i, 1); if (g) msg(p, `+${g}🪙`); return; }
  if (!F) return;
  const T = TT[a.ty]; if (!T) return;
  if (a.a === 'tbuy') {
    if (S.status === 'wave') return msg(p, '⏳ へいしは じゅんびタイムだけ かえるよ');
    if (!trLv(a.ty)[0]) return msg(p, `🔒 ${TW[T.tw].n}を たてよう`);
    if (mine.length >= TROOP_CAP) return msg(p, `👥 へいしは ${TROOP_CAP}にんまで`);
    if (T.max && mine.filter(t => t.ty === a.ty).length >= T.max) return msg(p, `${T.e} ${T.n}は ${T.max}たいまで`);
    if (S.gold[p] < T.c) return msg(p, 'コインがたりないよ 🥲');
    S.gold[p] -= T.c; const st = trStats(a.ty); let sx0 = F.x, sy0 = F.y, bd = 1e9; for (const tw of S.towers) if (TW[tw.t].tt === a.ty) { const d = Math.hypot(tw.x - F.x, tw.y - F.y); if (d < bd) { bd = d; sx0 = tw.x; sy0 = tw.y + .4; } } // they march out of their tower
    S.troops.push({ id: ++uid, ty: a.ty, p, fl: F.id, spent: T.c, x: sx0, y: sy0, hp: Math.round(st.hp), max: Math.round(st.hp), d: st.d, rng: T.rng, cd: 0, vx: 0, vy: 0, at: 0, tgt: 0 }); fx({ k: 'tspawn', x: r2(sx0), y: r2(sy0) }); return; }
  if (a.a === 'tsell') { let k = -1, lo = 2; S.troops.forEach((t, i) => { if (t.fl === F.id && t.ty === a.ty && t.hp / t.max < lo) { lo = t.hp / t.max; k = i; } }); if (k < 0) return; const g = Math.floor(S.troops[k].spent * .5); S.gold[p] += g; S.troops.splice(k, 1); return; }
}
// ---------------- summons: 九尾氷神 (nine-tailed ice fox spirit) ----------------
function stepSums(dt) {
  if (!S.sums || !S.sums.length) { window.__SUMS = []; return; }
  const k = (1 + .06 * S.wave) * SPK;
  S.sums = S.sums.filter(s => {
    const age = S.time - s.t, foe = (r, from = s) => enemiesNear(from, r).filter(e => e.hp > 0);
    if (s.hp <= 0) { const ne = foe(3.2); for (const e of ne) { hurt(e, s.d * .4, { spell: 1, hero: s.p }); if (!EN[e.ty].boss) affect(e, { stun: 1 }); } knock(s, ne, 2); fx({ k: 'fox9end', id: s.id, how: 'die', x: r2(s.x), y: r2(s.y) }); return false; }
    if (age >= s.cast + s.life) { fx({ k: 'fox9end', id: s.id, how: 'leave', x: r2(s.x), y: r2(s.y) }); return false; }
    s.vx = s.vy = 0;
    if (age < s.cast) { s.st = 'cast'; return true; }
    if (age < s.cast + 1.6) { // 氷狩り: one blazing dash through the thickest enemies
      if (s.st !== 'dash') { s.st = 'dash'; const ls = foe(10); let tx = s.x + 6, ty = s.y; if (ls.length) { let best = null, bn = -1; for (const e of ls) { const n = ls.filter(o => Math.hypot(o.x - e.x, o.y - e.y) < 2.2).length; if (n > bn) { bn = n; best = e; } } tx = best.x; ty = best.y; }
        const dx = tx - s.x, dy = ty - s.y, L = Math.hypot(dx, dy) || 1, len = Math.max(L + 2.5, 7); s.dx = dx / L; s.dy = dy / L; s.dsp = len / 1.4; s.trT = 0; fx({ k: 'fox9a', id: s.id, a: 'dash', x: r2(s.x), y: r2(s.y), x2: r2(s.x + s.dx * len), y2: r2(s.y + s.dy * len) }); }
      if (age < s.cast + 1.4) { const nx = s.x + s.dx * s.dsp * dt, ny = s.y + s.dy * s.dsp * dt, hh = hexAt(nx, ny); if (hh) { s.x = nx; s.y = ny; } s.vx = s.dx * s.dsp; s.vy = s.dy * s.dsp;
        for (const e of foe(1.4)) if (!s.hit.has(e.id)) { s.hit.add(e.id); hurt(e, s.d, { spell: 1, hero: s.p }); affect(e, EN[e.ty].boss ? { slow: .6 } : { stun: 1.2, slow: .5 }); }
        s.trT -= dt; if (s.trT <= 0) { s.trT = .25; S.zones.push({ x: s.x, y: s.y, r: 1, until: S.time + 3, dps: 20 * k, slow: .5, p: s.p, c: 0xbfe9ff, inv: 1 }); } }
      return true; }
    s.st = 'fight'; s.cd[0] -= dt; s.cd[1] -= dt; s.cd[2] -= dt;
    for (const e of foe(1.1)) s.hp -= edps(e) * (EN[e.ty].boss ? 1.2 : .6) * dt; // enemies claw back at it
    let tgt = null, bd = 1e9; for (const e of foe(8)) { const d = Math.hypot(e.x - s.x, e.y - s.y); if (d < bd) { bd = d; tgt = e; } }
    if (tgt && bd > 1) { const sp = 4.6, dx = tgt.x - s.x, dy = tgt.y - s.y, L = Math.hypot(dx, dy), nx = s.x + dx / L * sp * dt, ny = s.y + dy / L * sp * dt; if (hexAt(nx, ny)) { s.x = nx; s.y = ny; } s.vx = dx / L * sp; s.vy = dy / L * sp; }
    else if (!tgt) { const h = S.heroes[s.p] || S.heroes[0]; const dx = h.x - s.x, dy = h.y - s.y, L = Math.hypot(dx, dy); if (L > 1.6) { s.x += dx / L * 3 * dt; s.y += dy / L * 3 * dt; s.vx = dx / L * 3; s.vy = dy / L * 3; } }
    if (tgt && bd < 1.5 && s.cd[0] <= 0) { s.cd[0] = .8; for (const e of foe(1.5)) { hurt(e, s.d * .16, { spell: 1, hero: s.p }); affect(e, { slow: .5 }); } fx({ k: 'fox9a', id: s.id, a: 'bite', x: r2(tgt.x), y: r2(tgt.y) }); }
    if (s.cd[1] <= 0) { const ls = foe(7).sort(() => Math.random() - .5).slice(0, 6); if (ls.length) { s.cd[1] = 2; const pts = []; ls.forEach((e, i) => { const tt = .45 + i * .08; S.pend.push({ t: S.time + tt, eid: e.id, x: e.x, y: e.y, r: .9, d: s.d * .1, slow: .5, p: s.p }); pts.push([r2(e.x), r2(e.y), r2(tt)]); }); fx({ k: 'fox9a', id: s.id, a: 'fire', pts }); } }
    if (s.cd[2] <= 0 && foe(3).length >= 2) { s.cd[2] = 5; for (const e of foe(3.2)) { hurt(e, s.d * .3, { spell: 1, hero: s.p }); affect(e, EN[e.ty].boss ? { slow: .6 } : { stun: .8 }); } fx({ k: 'fox9a', id: s.id, a: 'tail', x: r2(s.x), y: r2(s.y) }); }
    return true; });
  window.__SUMS = S.sums.map(s => ({ id: s.id, x: s.x, y: s.y, st: s.st, hp: s.hp / s.max, vx: s.vx, vy: s.vy }));
}
// ---------------- teamwork: hero hp / revive / repair ----------------
const SP_LEARN = 220, SP_UP = [0, 0, 260, 420, 650]; // v106 🪄 spell prices (learn / to Lv2..4)
const spDisc = p => { let d = 0; for (const t of S.towers) if (TW[t.t].mshop && t.own === p) d = Math.max(d, t.s ? t.s.disc || 0 : 0); return d; };
const hasMShop = p => S.towers.some(t => TW[t.t].mshop && t.own === p);
const spPrice = (p, c) => { const [k, id] = c.split(':'), h = S.heroes[p], o = h && h.sl.find(x => x.id === id); return Math.round((k === 'n' ? SP_LEARN : SP_UP[(o ? o.lv : 0) + 1] || 9999) * (1 - spDisc(p))); };
const heroMax = h => 120 + 25 * (Math.min(h.lv, 10) - 1) + 10 * Math.max(0, h.lv - 10);
function teamStep(dt) {
  const wave = S.status === 'wave';
  S.heroes.forEach((h, i) => {
    if (h.hp === undefined) h.hp = heroMax(h);
    if (h.hp > heroMax(h)) h.hp = heroMax(h);
    if (h.dn) {
      const mate = S.heroes.find((o, j) => j !== i && !o.dn && Math.hypot(o.x - h.x, o.y - h.y) < 1.3);
      h.rv = Math.min(1, (h.rv || 0) + dt * (mate ? .5 : S.solo || S.heroes.length < 2 ? .125 : .045));
      if (h.rv >= 1 || !wave) { h.dn = 0; h.rv = 0; h.hp = heroMax(h) * .6; h.hurtT = 0; fx({ k: 'revive', x: r2(h.x), y: r2(h.y), p: i, m: mate ? 1 : 0 }); }
      return;
    }
    h.hurtT = Math.max(0, (h.hurtT || 0) - dt);
    if (wave) {
      let dmg = 0; for (const e of S.enemies) { if (e.hp <= 0 || e.stunT > 0 || EN[e.ty].fly) continue; const d = Math.hypot(e.x - h.x, e.y - h.y); if (d < .6) dmg += edps(e) * .5; }
      if (S.shieldT > 0) dmg *= .3;
      if (dmg > 0 && !(S.time < (h.invT || 0))) { h.hp -= dmg * dt; h.hurtT = 2.5; if (h.hp <= 0) { h.hp = 0; h.dn = 1; h.rv = 0; fx({ k: 'down', x: r2(h.x), y: r2(h.y), p: i }); } }
    }
    if (!h.hurtT) h.hp = Math.min(heroMax(h), h.hp + heroMax(h) * (wave ? .05 : .5) * dt);
  });
  // repair: stand next to a damaged wall / tower. two heroes on the same one = x2.5
  const near = new Map();
  S.heroes.forEach(h => { if (h.dn) return; let best = null, bd = 1.35; for (const o of [...S.walls, ...S.towers]) { if (o.hp >= o.max || o.dead) continue; const c = o.x !== undefined ? o : hxy(o.q, o.r), d = Math.hypot(c.x - h.x, c.y - h.y); if (d < bd) { bd = d; best = o; } } if (best) near.set(best, (near.get(best) || 0) + 1); });
  for (const [o, n] of near) { const rate = (wave ? .045 : .25) * (n > 1 ? 2.5 : 1); o.hp = Math.min(o.max, o.hp + o.max * rate * dt); o.rpT = (o.rpT || 0) - dt; if (o.rpT <= 0) { o.rpT = n > 1 ? .35 : .6; const c = o.x !== undefined ? o : hxy(o.q, o.r); fx({ k: 'repair', x: r2(c.x), y: r2(c.y), n }); } }
}
const enemyOnHex = o => S.enemies.some(e => !EN[e.ty].fly && hexAt(e.x, e.y) === o);
function handle(p, a) {
  if (!S || !a) return;
  const T = S.towers, over = ['lose', 'win', 'menu'].includes(S.status);
  const o = a.q !== undefined ? HEX.get(hk(a.q, a.r)) : null;
  switch (a.a) {
    case 'build': {
      const B = TW[a.t]; if (!B || over || !canBuild('t', o)) return;
      if (S.status === 'wave' && enemyOnHex(o)) return msg(p, 'てきがいるところには たてられないよ');
      if (TW[a.t].mshop && S.towers.some(o => o.t === a.t && o.own === p)) return msg(p, '🪄 まほうのみせは 1つで じゅうぶん！');
      const cost = twCost(a.t, p); if (S.gold[p] < cost) return msg(p, 'コインがたりないよ 🥲');
      S.gold[p] -= cost; const tw = { id: ++uid, t: a.t, q: o.q, r: o.r, lv: 1, br: 0, own: p, spent: cost, cd: 0 }; tw.hp = tw.max = towerMax(tw); T.push(tw); relink(); fx({ k: 'build', x: o.x, y: o.y });
      break;
    }
    case 'wall': {
      if (over || !canBuild('w', o)) return;
      if (S.status === 'wave' && enemyOnHex(o)) return msg(p, 'てきがいるところには たてられないよ');
      const c = Math.round(WL[0].cost * WCOST); if (S.gold[p] < c) return msg(p, 'コインがたりないよ 🥲');
      S.gold[p] -= c; const w = { id: ++uid, q: o.q, r: o.r, lv: 1, own: p, spent: c }; w.hp = w.max = wallMax(w); S.walls.push(w); relink(); fx({ k: 'build', x: o.x, y: o.y, w: 1 });
      break;
    }
    case 'trap': {
      const B = TR[a.t]; if (!B || over || !canBuild('p', o)) return;
      if (S.gold[p] < B.cost) return msg(p, 'コインがたりないよ 🥲');
      S.gold[p] -= B.cost; S.traps.push({ id: ++uid, t: a.t, q: o.q, r: o.r, lv: 1, own: p, spent: B.cost, cd: 0 }); relink(); fx({ k: 'build', x: o.x, y: o.y, w: 1 });
      break;
    }
    case 'upall': { // upgrade every tower of this type (lowest level first) while the coins last
      const L = T.filter(t => t.t === a.t && t.lv < 3).sort((x, y) => x.lv - y.lv); let n = 0;
      for (const tw of L) { const c = upCost(tw); if (S.gold[p] < c) break; const f = tw.hp / tw.max; S.gold[p] -= c; tw.spent += c; tw.lv++; tw.max = towerMax(tw); tw.hp = Math.round(tw.max * f); n++; fx({ k: 'build', x: tw.x, y: tw.y, up: 1 }); }
      if (n) { relink(); msg(p, `⬆️ ${n}こ レベルアップ！`); } else msg(p, 'コインがたりないよ 🥲');
      break;
    }
    case 'up': {
      const tw = T.find(t => t.id === a.id); if (!tw || tw.lv >= 4) return;
      const c = upCost(tw); if (S.gold[p] < c) return msg(p, 'コインがたりないよ 🥲');
      if (tw.lv === 3) tw.br = a.br ? 1 : 0;
      const f = tw.hp / tw.max; S.gold[p] -= c; tw.spent += c; tw.lv++; tw.max = towerMax(tw); tw.hp = Math.round(tw.max * f); relink(); fx({ k: 'build', x: tw.x, y: tw.y, up: 1 });
      break;
    }
    case 'wup': {
      const w = S.walls.find(t => t.id === a.id); if (!w || w.lv >= 3 || w.g) return;
      const c = Math.round(WL[w.lv].cost * WCOST); if (S.gold[p] < c) return msg(p, 'コインがたりないよ 🥲');
      S.gold[p] -= c; w.spent += c; w.lv++; w.hp = w.max = wallMax(w); relink(); const q = hxy(w.q, w.r); fx({ k: 'build', x: q.x, y: q.y, up: 1, w: 1 });
      break;
    }
    case 'pup': {
      const t = S.traps.find(t => t.id === a.id); if (!t || t.lv >= 3) return;
      const c = trCost(t.t, t.lv); if (S.gold[p] < c) return msg(p, 'コインがたりないよ 🥲');
      S.gold[p] -= c; t.spent += c; t.lv++; relink(); fx({ k: 'build', x: t.x, y: t.y, up: 1, w: 1 });
      break;
    }
    case 'sell': {
      for (const arr of [T, S.walls, S.traps]) { const i = arr.findIndex(t => t.id === a.id); if (i < 0) continue; const g = Math.floor(arr[i].spent * .7); S.gold[p] += g; const c = hxy(arr[i].q, arr[i].r); fx({ k: 'txt', x: c.x, y: c.y, s: `+${g}🪙`, c: '#ffe066' }); arr.splice(i, 1); relink(); break; }
      break;
    }
    case 'flag': case 'unflag': case 'tbuy': case 'tsell': case 'fmode': troopAct(p, a); break; // v106: was 'buy', which hid the 🏪 shop's own 'buy' case
    case 'gate': {
      if (over || !canBuild('w', o)) return;
      if (S.status === 'wave' && enemyOnHex(o)) return msg(p, 'てきがいるところには たてられないよ');
      const c = Math.round(GATE_COST * WCOST); if (S.gold[p] < c) return msg(p, 'コインがたりないよ 🥲');
      S.gold[p] -= c; const w = { id: ++uid, q: o.q, r: o.r, lv: 2, g: 1, own: p, spent: c }; w.hp = w.max = wallMax(w); S.walls.push(w); relink(); fx({ k: 'build', x: o.x, y: o.y, w: 1 });
      break;
    }
    case 'rally': { const tw = T.find(t => t.id === a.id); if (!tw || !TW[tw.t].troops) return; if (Math.hypot(a.x - tw.x, a.y - tw.y) > 3.6) return msg(p, '🚩 もうすこし ちかくに おいてね'); if (!okLand(a.x, a.y)) return msg(p, '🚩 そこには おけないよ'); tw.rx = a.x; tw.ry = a.y; for (const t of S.troops || []) if (t.tw === tw.id) t.tgt = 0; fx({ k: 'rally', x: r2(a.x), y: r2(a.y) }); break; }
    case 'cast': castSpell(p, a.s, a); break;
    case 'pick': { const h = S.heroes[p]; if (!h || !h.off || !h.off.includes(a.c)) return; const c = a.c;
      if (c === 'g') addGold(150);
      else { const [t, id] = c.split(':'); const o = h.sl.find(x => x.id === id);
        if (t === 'u' && o && o.lv < 4) o.lv++; else if (t === 'n' && !o && h.sl.length < MAXSL) h.sl.push({ id, lv: 1 }); else return; }
      h.pk = Math.max(0, (h.pk || 1) - 1); h.off = h.pk > 0 ? rollSpellCards(h) : null; fx({ k: 'picked', p, c }); saveGame(); break; }
    case 'spbuy': { const h = S.heroes[p]; if (!h || !hasMShop(p)) return msg(p, '🪄 まず まほうのみせを たてよう'); const [k, id] = String(a.c).split(':'); if (!SPL[id]) return;
      const o = h.sl.find(x => x.id === id), c = spPrice(p, a.c); if (k === 'u' ? !(o && o.lv < 4) : (o || h.sl.length >= MAXSL)) return; if (S.gold[p] < c) return msg(p, 'コインがたりないよ 🥲');
      S.gold[p] -= c; if (k === 'u') o.lv++; else h.sl.push({ id, lv: 1 }); fx({ k: 'picked', p, c: a.c }); saveGame(); break; }
    case 'card': { if (S.picked[p] || !S.offer[p] || !S.offer[p].includes(a.id)) return; S.picked[p] = 1; S.cards.push(a.id); applyCard(a.id, p); relink(); repairAll(); fx({ k: 'card', p, id: a.id }); saveGame(); break; }
    case 'ready': if (S.status !== 'build') return; if (!S.picked[p]) return msg(p, 'カードをえらんでね 🃏'); S.ready[p] = 1; if (S.solo || (S.ready[0] && S.ready[1])) startWave(); else msg(1 - p, '✅ あいてはじゅんびOK'); break;
    case 'buy': { const it = SHOPK[a.id]; if (!it) return; S.shop = S.shop || {}; const lv = S.shop[a.id] || 0; if (lv >= it.max) return; const c = shopCost(it, lv); if (S.gold[p] < c) return msg(p, 'コインが たりないよ'); S.gold[p] -= c; S.shop[a.id] = lv + 1; if (it.now) it.now(); rebuildMods(); relink(); repairAll(); fx({ k: 'buy', p, id: a.id }); saveGame(); break; }
    case 'gift': { const n = Math.min(a.n | 0, Math.floor(S.gold[p])); if (n <= 0 || S.solo) return; S.gold[p] -= n; S.gold[1 - p] += n; fx({ k: 'gift', p, n }); break; }
    case 'emo': if (EMOS.includes(a.s)) fx({ k: 'emo', s: a.s, p }); break;
    case 'speed': S.speed = S.speed === 1 ? 2 : 1; break;
    case 'restart': if (['lose', 'win'].includes(S.status)) { const ks = S.heroes.map(h => h.k); S = freshState(ks); S.offer = S.heroes.map(() => null); S.picked = S.heroes.map(() => 1); relink(); fx({ k: 'restart' }); } break;
  }
}

// ---------------- network ----------------
function send(o) { if (conn && conn.open) try { conn.send(o); } catch (e) {} }
const r2 = v => Math.round(v * 100) / 100, r1 = v => Math.round(v * 10) / 10;
function snapshot() {
  const sm = S.speed * (S.slowT > 0 ? .3 : 1);
  return { t: 's', df: S.diff, w: S.wave, st: S.status, h: S.hearts, g: S.gold.map(Math.floor), sh: Math.ceil(S.shieldT), bf: Math.ceil(S.buffT), rd: S.ready, sp: S.speed, lu: S.love.usedW, np: S.np, sg: S.stage, mw: S.maxw, of: S.offer, pk: S.picked, cd2: S.cards, md: S.mods, so: S.shop || {},
    lp: [S.time - S.love.p[0] <= 3 ? 1 : 0, S.time - S.love.p[1] <= 3 ? 1 : 0], wt: S.wt, wl: S.spawn.length + S.enemies.length,
    he: S.heroes.map(h => [h.k, r2(h.x), r2(h.y), h.lv, Math.floor(h.xp), h.f, h.fl, h.a, r2(h.atkT), h.cds.map(c => Math.ceil(c)), Math.ceil(h.hp ?? 999), h.dn ? 1 : 0, r2(h.rv || 0), (h.sl || []).map(o => o.id + o.lv).join(','), h.pk || 0, h.off ? h.off.join(',') : '']),
    cl: S.clones.map(c => [c.k, r2(c.x), r2(c.y), c.f, c.fl, r2(c.atkT)]),
    tw: S.towers.map(t => [t.id, t.t, t.q, t.r, t.lv, t.br, t.own, t.spent, Math.ceil(t.hp), t.max, t.rx === undefined ? null : r2(t.rx), t.rx === undefined ? null : r2(t.ry)]),
    tr: (S.troops || []).map(t => [t.id, t.ty, r2(t.x), r2(t.y), Math.ceil(t.hp), t.max, t.at > 0 ? 1 : 0, r2(t.vx), r2(t.vy), t.p, t.fl]), fl: (S.flags || []).map(f => [f.id, f.p, r2(f.x), r2(f.y), f.m === 'd' ? 1 : 0]),
    wl2: S.walls.map(w => [w.id, w.q, w.r, w.lv, w.own, w.spent, Math.ceil(w.hp), w.max, w.g ? 1 : 0]),
    tp: S.traps.map(p => [p.id, p.t, p.q, p.r, p.lv, p.own, p.spent]),
    en: S.enemies.map(e => [e.id, e.ty, EN[e.ty].horde ? r1(e.x) : r2(e.x), EN[e.ty].horde ? r1(e.y) : r2(e.y), Math.ceil(e.hp), e.max, e.ph, (e.stunT > 0 ? 1 : 0) | (e.slowT > 0 ? 2 : 0) | (e.burnT > 0 ? 4 : 0) | (e.sh > 0 ? 8 : 0) | (e.af & 112) | (e.at ? 128 : 0) | (e.liftT > 0 ? 256 : 0) | (e.petT > 0 ? 512 : 0), r2(e.vx * sm), r2(e.vy * sm)]),
    sm: (S.sums || []).map(s => [s.id, r2(s.x), r2(s.y), s.st, r2(s.hp / s.max), r2(s.vx || 0), r2(s.vy || 0)]), mt: (S.mts || []).map(m => [m.id, r2(m.x), r2(m.y), m.cells]), zn: S.zones.filter(z => !z.inv).map(z => [r2(z.x), r2(z.y), z.r, z.c]), fx: fxq.splice(0) };
}
let guestEn = new Map(), lastSnap = 0, guestSig = '';
function onSnapshot(m) {
  lastSnap = performance.now();
  const en = m.en.map(([id, ty, x, y, hp, max, ph, f, vx, vy]) => { const o = guestEn.get(id); return { id, ty, x, y, px: o ? o.px : x, py: o ? o.py : y, hp, max, ph, stunT: f & 1, slowT: f & 2, burnT: f & 4, sh: f & 8, af: f & 112, at: f & 128, liftT: f & 256, petT: f & 512, vx, vy }; });
  guestEn = new Map(en.map(e => [e.id, e]));
  const prevHeroes = S && S.heroes;
  S = { diff: m.df, wave: m.w, status: m.st, hearts: m.h, gold: m.g, shieldT: m.sh, buffT: m.bf, ready: m.rd, speed: m.sp, love: { usedW: m.lu, pend: m.lp }, wt: m.wt, wl: m.wl, solo: false, np: m.np, stage: m.sg, maxw: m.mw, offer: m.of, picked: m.pk, cards: m.cd2, mods: m.md, shop: m.so || {},
    heroes: m.he.map(([k, x, y, lv, xp, f, fl, a, atkT, cds, hp, dn, rv, sl, pk, off], i) => { const o = prevHeroes && prevHeroes[i]; return { k, x, y, lv, xp, f, fl, a, atkT, cds, hp, dn, rv, sl: sl ? sl.split(',').map(t => ({ id: t.slice(0, 2), lv: +t.slice(2) })) : [], pk: pk || 0, off: off ? off.split(',') : null, vx: o ? o.vx ?? x : x, vy: o ? o.vy ?? y : y }; }),
    clones: m.cl.map(([k, x, y, f, fl, atkT]) => ({ k, x, y, f, fl, atkT })), enemies: en, zones: m.zn.map(([x, y, r, c]) => ({ x, y, r, c })),
    towers: m.tw.map(([id, t, q, r, lv, br, own, spent, hp, max, rx, ry]) => { const c = hxy(q, r); return { id, t, q, r, x: c.x, y: c.y, lv, br, own, spent, hp, max, rx: rx ?? undefined, ry: ry ?? undefined }; }),
    troops: (m.tr || []).map(([id, ty, x, y, hp, max, at, vx, vy, p, fl]) => ({ id, ty, x, y, hp, max, at, vx, vy, p, fl })), flags: (m.fl || []).map(([id, p, x, y, d]) => ({ id, p, x, y, m: d ? 'd' : 'a' })),
    walls: m.wl2.map(([id, q, r, lv, own, spent, hp, max, g]) => { const c = hxy(q, r); return { id, q, r, x: c.x, y: c.y, lv, own, spent, hp, max, g }; }), mts: (m.mt || []).map(([id, x, y, cells]) => ({ id, x, y, cells, hp: 1, max: 1 })),
    traps: m.tp.map(([id, t, q, r, lv, own, spent]) => { const c = hxy(q, r); return { id, t, q, r, x: c.x, y: c.y, lv, own, spent }; }) };
  rebuildOcc(); const sig = S.walls.map(w => w.id + ':' + (w.hp / w.max * 4 | 0)).join() + '|' + S.mts.map(m => m.id).join() + '|' + S.towers.map(t => t.id + ':' + (t.hp / t.max * 4 | 0)).join(); if (sig !== guestSig) { guestSig = sig; computeFlow(); }
  if (local && S.heroes[me]) { S.heroes[me].x = local.x; S.heroes[me].y = local.y; S.heroes[me].f = local.f; S.heroes[me].fl = local.fl; }
  window.__SUMS = (m.sm || []).map(([id, x, y, st, hp, vx, vy]) => ({ id, x, y, st, hp, vx, vy }));
  for (const f of m.fx) scene && scene.fx(f);
}
function act(a) { if (isAuth()) handle(me, a); else send({ t: 'a', a }); }

function wire(c) {
  conn = c;
  c.on('open', () => { send({ t: 'hello', hero: myHero }); if (role === 'host') showSelect(); });
  c.on('data', m => {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'hello' || m.t === 'pick') { partnerHero = HEROES[m.hero] ? m.hero : 'mike'; renderSelect(); if (m.t === 'hello' && role === 'guest') showSelect(); if (role === 'host') send({ t: 'stage', s: selStage }); }
    else if (m.t === 'begin' && role === 'guest') { loadStage(m.s || 0).then(enterGame); }
    else if (m.t === 'stage' && role === 'guest') { selStage = m.s; renderSelect(); }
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
function showLobby(id) { $('lobby').classList.remove('hide'); ['lHome', 'lWait', 'sel', 'credits'].forEach(s => $(s).classList.toggle('hide', s !== id)); }
function showSelect() { showLobby('sel'); renderSelect(); }
let selStage = +(localStorage.getItem('ctd6-stage') || 0) || 0;
const stars = () => { try { return JSON.parse(localStorage.getItem('ctd6-stars')) || {}; } catch (e) { return {}; } };
const unlocked = i => i === 0 || (stars()[i - 1] || 0) > 0 || localStorage.getItem('ctd6-all');
function saveStars() { if (role === 'guest' || !S) return; const st = stars(), n = S.hearts >= 18 ? 3 : S.hearts >= 10 ? 2 : 1; st[S.stage] = Math.max(st[S.stage] || 0, n); try { localStorage.setItem('ctd6-stars', JSON.stringify(st)); } catch (e) {} }
function renderStages() {
  const st = stars(), box = $('stageRow');
  box.innerHTML = STAGES.map(s => { const lock = !unlocked(s.id); return `<button class="stg ${s.id === selStage ? 'on' : ''} ${lock ? 'lock' : ''} t-${s.theme}" data-s="${s.id}"><span class="se">${lock ? '🔒' : s.e}</span><b>${s.n}</b><small>Wave ${s.waves}</small><i>${'★'.repeat(st[s.id] || 0)}${'☆'.repeat(3 - (st[s.id] || 0))}</i></button>`; }).join('');
  box.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { if (role === 'guest') return; const i = +b.dataset.s; if (!unlocked(i)) return toast('まえのしまを クリアすると ひらくよ'); selStage = i; try { localStorage.setItem('ctd6-stage', i); } catch (e) {} send({ t: 'stage', s: i }); renderSelect(); });
  $('stageDesc').textContent = STAGES[selStage].desc;
}
function renderSelect() {
  renderStages();
  const g = $('selGrid');
  const EE = { fire: '🔥', ice: '❄️', wind: '🌪️', stone: '🪨', light: '✨', dark: '🌑' }, hx = c => '#' + c.toString(16).padStart(6, '0');
  g.innerHTML = HKEYS.map(k => { const H = HEROES[k]; return `<button class="hc ${k === myHero ? 'me' : ''} ${role !== 'solo' && k === partnerHero ? 'them' : ''}" data-h="${k}" style="--ec:${hx(ELC[H.el])}"><span class="bub"><img src="p_${k}.webp${V}"></span><b>${H.n}</b><i class="elb">${EE[H.el]} ${ELN[H.el]}</i>${role !== 'solo' && k === partnerHero ? '<span class="ptag">💞</span>' : ''}${k === myHero ? '<span class="crown">👑</span>' : ''}</button>`; }).join('');
  g.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { myHero = b.dataset.h; try { localStorage.setItem('ctd2-hero', myHero); } catch (e) {} send({ t: 'pick', hero: myHero }); renderSelect(); });
  const H = HEROES[myHero];
  $('selInfo').innerHTML = `<div class="feat" style="--ec:${hx(ELC[H.el])}"><div class="fport"><span class="fglow"></span><img src="c_${myHero}.webp${V}"></div><div class="ftxt"><div class="fname">${H.n}<i class="elb">${EE[H.el]} ${ELN[H.el]}</i></div><div class="frole">${H.role}</div><div class="fdesc">${H.desc}</div></div></div><div class="spl">${SPIDS.filter(id => spEl(id) === H.el).map(id => { const A = spAt(id, 1), U = spAt(id, 4); return `<span class="spc">${spIcon(A.h + A.s, A.col, A.e, 0)}<b>${A.n}</b><small>${id === START_SP[myHero] ? 'さいしょ' : '+20%'} · ★${U.n}</small></span>`; }).join('')}</div>` + (role !== 'solo' ? `<div class="partner">💞 あいて: ${partnerHero ? HEROES[partnerHero].e + ' ' + HEROES[partnerHero].n : 'えらびちゅう…'}</div>` : '');
  const dr = $('diffRow');
  dr.innerHTML = Object.entries(DIFF).map(([k, v]) => `<button data-d="${k}" class="${k === diffKey ? 'on' : ''}">${v.n}</button>`).join('');
  dr.classList.toggle('hide', role === 'guest');
  dr.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { diffKey = b.dataset.d; try { localStorage.setItem('ctd5-diff', diffKey); } catch (e) {} renderSelect(); });
  const save = role !== 'guest' && loadSave();
  $('bStart').classList.toggle('hide', role === 'guest'); $('bStart').disabled = role === 'host' && !partnerHero;
  $('bStart').innerHTML = role === 'guest' ? '' : gi('play') + ' はじめから';
  $('bContinue').classList.toggle('hide', !save || role === 'guest' || (save.solo !== (role === 'solo')));
  if (save) $('bContinue').innerHTML = `${gi('crown')} つづきから（${(STAGES[save.stage || 0] || STAGES[0]).e} Wave ${save.wave}）`;
  if (role === 'guest') $('selInfo').innerHTML += '<div class="partner">🎮 あいてが スタートするのを まってね</div>';
}
async function beginGame(cont) {
  const keys = role === 'solo' ? [myHero] : [myHero, partnerHero || 'mike'];
  const sv = cont && loadSave();
  await loadStage(sv ? (sv.stage || 0) : selStage);
  S = freshState(keys);
  if (sv) {
    S.cards = []; S.shop = sv.shop || {}; rebuildMods();
    S.wave = sv.wave; S.hearts = sv.hearts; if (sv.diff) S.diff = sv.diff; S.gold = sv.gold.slice(0, keys.length);
    const own = o => Math.min(o, keys.length - 1);
    S.towers = sv.towers.map(([t, q, r, lv, br, o, spent]) => ({ id: ++uid, t, q, r, lv, br, own: own(o), spent, cd: 0 }));
    S.walls = (sv.walls || []).map(([q, r, lv, o, spent, g]) => ({ id: ++uid, q, r, lv, own: own(o), spent, g: g ? 1 : 0 }));
    S.flags = []; S.troops = []; for (const [p, x, y, ls, d] of sv.flags || []) { const F = { id: ++uid, p: own(p), x, y, m: d ? 'd' : 'a' }; S.flags.push(F); for (const it of (ls ? ls.split(',') : [])) { const [ty, spent] = it.split(':'); if (TT[ty]) S.troops.push({ id: ++uid, ty, p: F.p, fl: F.id, spent: +spent, x, y, hp: 1, max: 1, d: 0, rng: TT[ty].rng, cd: 0, vx: 0, vy: 0, at: 0, tgt: 0 }); } }
    S.traps = (sv.traps || []).map(([t, q, r, lv, o, spent]) => { const c = hxy(q, r); return { id: ++uid, t, q, r, x: c.x, y: c.y, lv, own: own(o), spent, cd: 0 }; });
    S.heroes.forEach((h, i) => { const o = sv.heroes[i]; if (o) { h.lv = Math.min(MAXLV, o[1]); h.xp = o[2]; if (Array.isArray(o[3]) && o[3].length) h.sl = o[3].filter(x => SPL[x.id]).slice(0, MAXSL); h.pk = o[4] || 0; if (h.pk) h.off = rollSpellCards(h); } });
    S.np = PORTN(S.wave);
  }
  for (const p of S.traps) { const c = hxy(p.q, p.r); p.x = c.x; p.y = c.y; }
  relink(); repairAll();
  if (!sv) { S.offer = S.heroes.map(() => null); S.picked = S.heroes.map(() => 1); }
  send({ t: 'begin', s: STAGE });
  enterGame();
}
$('bStart').onclick = () => beginGame(false);
$('bContinue').onclick = () => beginGame(true);

// ---------------- in-game UI ----------------
let sel = null, lastHurt = 0, local = null, buildTab = 't';
function enterGame() {
  $('lobby').classList.add('hide'); $('app').classList.remove('hide');
  local = null;
  [30, 250, 700].forEach(t => setTimeout(() => scene && scene.layout(), t));
  if (scene) scene.resetWorld();
  buildSpellBar();
  toast('🕹️ ひだりしたで うごかす · じめんをタップで たてもの', 3500);
}
let toastT = 0;
function toast(s, ms = 1800) { const t = $('toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
function closeSheet() { $('sheet').classList.add('hide'); sel = null; scene && scene.select(null); }
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const TIR = { 11: 0, 12: 10, 13: 3, 14: 9, 15: 5, 16: 9 }; // v102 new towers borrow an icon row until they get their own art
function towerIcon(t, look, w) {
  const fw = 120, fh = 180, k = w / fw, H = fh * k; if (t > 10) t = TIR[t] ?? 10;
  return `background-image:url(towers3d.webp${V});background-size:${5 * w}px ${11 * H}px;background-position:${-look * w}px ${-(t * H) - H * .12}px;height:${H * .8}px`;
}
function structIcon(frame, w) {
  const st = MF.struct, k = w / st.fw;
  return `background-image:url(struct.webp${V});background-size:${st.cols * w}px ${Math.ceil(st.n / st.cols) * st.fh * k}px;background-position:${-(frame % st.cols) * w}px ${-Math.floor(frame / st.cols) * st.fh * k - st.fh * k * .3}px;height:${st.fh * k * .62}px;width:${w}px;margin:0 auto`;
}
const lookOf = tw => tw.lv < 4 ? tw.lv - 1 : 3 + tw.br;
const coin = n => `<i class="cn">${gi('coin')}${n}</i>`;
function sheetHead(title, g) { return `<h3><span>${title}</span><span class="gold">${gi('coin')}${Math.floor(g)}</span><button class="x" data-x>${gi('close')}</button></h3>`; }
function openBuild(o) {
  sel = { q: o.q, r: o.r }; scene.select(sel);
  const g = S.gold[me];
  const tabs = [['t', 'tower', 'タワー'], ['w', 'wall', 'かべ'], ['p', 'trap', 'わな']];
  if (!canBuild(buildTab, o)) buildTab = canBuild('w', o) ? 'w' : 't';
  let h = sheetHead('たてる', g) + `<div class="tabs">${tabs.map(([k, ic, n]) => `<button data-tab="${k}" class="${k === buildTab ? 'on' : ''} ${canBuild(k, o) ? '' : 'no'}">${gi(ic)}${n}</button>`).join('')}</div>`;
  if (buildTab === 't') {
    h += `<div class="grid5">` + TW.map((B, i) => `<button class="tcard ${g < twCost(i) || (B.mshop && hasMShop(me)) ? 'no' : ''}" data-t="${i}"><div class="ti" style="${towerIcon(i, 0, 60)}"></div><span>${esc(B.n)}</span>${coin(twCost(i))}</button>`).join('') + `</div>`;
    h += `<div class="desc" id="tdesc">${o.h ? `⛰️ たかいところ：しゃてい +${(.5 * o.h).toFixed(1)}` : 'タワーをえらんでね'}</div>`;
  } else if (buildTab === 'w') {
    const c = Math.round(WL[0].cost * WCOST);
    const gc = Math.round(GATE_COST * WCOST);
    h += `<div class="grid3"><button class="tcard big ${g < c ? 'no' : ''}" data-w="1"><div class="ti" style="${structIcon(24, 84)}"></div><span>${WL[0].n}</span>${coin(c)}</button><button class="tcard big ${g < gc ? 'no' : ''}" data-gate="1"><div class="ti gatei">🚪</div><span>もん</span>${coin(gc)}</button><div class="desc">🚪 もんは ヒーローと へいしだけ とおれる。<br>かべで みちをふさごう！<br>てきは まわりみちするか かべをこわそうとする。<br>Waveがおわると ぜんぶ なおるよ 🔧</div></div>`;
  } else {
    h += `<div class="grid3">` + TR.map((B, i) => `<button class="tcard big ${g < B.cost ? 'no' : ''}" data-p="${i}"><div class="ti" style="${structIcon(21 + i, 84)}"></div><span>${B.n}</span>${coin(B.cost)}</button>`).join('') + `</div><div class="desc">わなは みちをふさがないよ · そらのてきには きかない</div>`;
  }
  const sh = $('sheet'); sh.innerHTML = h; sh.classList.remove('hide');
  sh.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { if (!canBuild(b.dataset.tab, o)) return toast(b.dataset.tab === 't' ? 'タワーは たいらなくさちに たてよう' : 'ここには たてられないよ'); buildTab = b.dataset.tab; openBuild(o); });
  // tap a card -> its info + a confirm button; only the confirm button builds
  const confirmBox = (b, html, ok, go) => { sh.querySelectorAll('.tcard').forEach(x => x.classList.toggle('pick', x === b)); let d = sh.querySelector('#tdesc'); if (!d) { d = document.createElement('div'); d.className = 'desc'; d.id = 'tdesc'; sh.appendChild(d); }
    const tb = sh.querySelector('.tabs'); if (tb && tb.nextSibling !== d) tb.after(d); sh.scrollTop = 0; // info + confirm sit right under the tabs, always in view
    d.innerHTML = html + `<div class="row"><button class="gold" data-ok ${ok ? '' : 'disabled'}>✅ たてる</button><button data-no>やめる</button></div>`; d.querySelector('[data-ok]').onclick = () => { if (!ok) return; go(); closeSheet(); }; d.querySelector('[data-no]').onclick = () => { sh.querySelectorAll('.tcard').forEach(x => x.classList.remove('pick')); d.innerHTML = 'えらんでね'; }; };
  sh.querySelectorAll('[data-t]').forEach(b => b.onclick = () => {
    const i = +b.dataset.t, B = TW[i], c = twCost(i); let st = null; try { st = stats({ t: i, lv: 1, q: o.q, r: o.r, br: 0 }); } catch (e) {}
    const inf = []; if (st) { if (st.d) inf.push(`⚔️ ${Math.round(st.d)}`); if (st.r) inf.push(`📏 ${st.r.toFixed(1)}`); if (st.gold) inf.push(`🪙 +${st.gold}/wave`); if (st.tn) inf.push(`💂 ×${st.tn}`); if (st.slow) inf.push(`🐢 ${Math.round(st.slow * 100)}%`); }
    confirmBox(b, `<b>${esc(B.n)}</b> · 🪙${c}<br>${esc(B.desc)}${inf.length ? '<br>' + inf.join(' · ') : ''}${S.gold[me] < c ? '<br>⚠️ コインがたりないよ' : ''}`, S.gold[me] >= c, () => act({ a: 'build', t: i, q: o.q, r: o.r }));
  });
  sh.querySelectorAll('[data-gate]').forEach(b => b.onclick = () => { const c = Math.round(GATE_COST * WCOST); confirmBox(b, `<b>🚪 もん</b> · 🪙${c}<br>ヒーローと へいしが ちかづくと ひらく · てきには かべと おなじ`, S.gold[me] >= c, () => act({ a: 'gate', q: o.q, r: o.r })); });
  sh.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { const c = Math.round(WL[0].cost * WCOST); confirmBox(b, `<b>${WL[0].n}</b> · 🪙${c}<br>てきのみちを ふさぐ`, S.gold[me] >= c, () => act({ a: 'wall', q: o.q, r: o.r })); });
  sh.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const B = TR[+b.dataset.p]; confirmBox(b, `<b>${B.n}</b> · 🪙${B.cost}<br>${B.desc}`, S.gold[me] >= B.cost, () => act({ a: 'trap', t: +b.dataset.p, q: o.q, r: o.r })); });
}
function hpBar(o) { const f = Math.max(0, o.hp / o.max); return `<div class="hpb"><i style="width:${f * 100}%;background:${f > .5 ? '#5fd38d' : f > .25 ? '#fcc419' : '#ff6b6b'}"></i><span>${Math.ceil(o.hp)} / ${o.max}</span></div>`; }
function openTower(tw) {
  sel = { q: tw.q, r: tw.r, id: tw.id }; scene.select(sel, stats(tw).r);
  const B = TW[tw.t], s = stats(tw), g = S.gold[me], info = [];
  if (s.d) info.push(`⚔️ ${Math.round(s.d)}`); if (s.r) info.push(`📏 ${s.r.toFixed(1)}${s.hb ? '⛰️' : ''}`); if (s.gold) info.push(`🪙 +${s.gold}/wave`); if (s.tn) info.push(`💂 ×${s.tn} · ❤️${Math.round(s.thp)} · ⚔️${Math.round(s.td)}`); if (s.buff) info.push(`⏩ +${Math.round(s.buff * 100)}%`);
  let h = sheetHead(`${esc(B.n)} · Lv${tw.lv}`, g) + `<div class="tw"><div class="ti" style="${towerIcon(tw.t, lookOf(tw), 64)}"></div><div class="desc">${esc(B.desc)}<br>${info.join(' · ')}${hpBar(tw)}</div></div>`;
  const sell = `<button data-sell>${gi('sell')} うる +${Math.floor(tw.spent * .7)}</button>`;
  if (tw.lv < 3) { h += `<div class="row"><button class="gold" data-up ${g < upCost(tw) ? 'disabled' : ''}>${gi('up')} Lv${tw.lv + 1} · ${upCost(tw)}</button>${sell}</div>`;
    const same = S.towers.filter(t => t.t === tw.t && t.lv < 3); if (same.length > 1) { const tot = same.reduce((a, t) => a + upCost(t), 0); h += `<div class="row"><button class="gold" data-upall>⬆️ おなじタワー ぜんぶ (${same.length}こ) · ${tot}</button></div>`; } }
  else if (tw.lv === 3) h += `<div class="desc">⭐ Lv4 のすがたをえらんでね（🪙${upCost(tw)}）</div><div class="brs">${B.b.map((b, i) => `<button data-br="${i}" ${g < upCost(tw) ? 'disabled' : ''}><div class="ti" style="${towerIcon(tw.t, 3 + i, 48)}"></div>${esc(b)}</button>`).join('')}</div><div class="row">${sell}</div>`;
  else h += `<div class="desc">👑 さいだいレベル！</div><div class="row">${sell}</div>`;
  if (B.tt) { const T = TT[B.tt]; h += `<div class="desc">${T.e} ${T.n} Lv${trLv(B.tt)[0]} · ❤️${Math.round(trStats(B.tt).hp)} · ⚔️${Math.round(trStats(B.tt).d)}</div><div class="row"><button class="gold" data-army>🚩 へいしを かう</button></div>`; }
  if (B.mshop) h += `<div class="desc">🪄 まほう -${Math.round((s.disc || 0) * 100)}%</div><div class="row"><button class="gold" data-magic>🪄 まほうを かう</button></div>`;
  const sh = $('sheet'); sh.innerHTML = h; sh.classList.remove('hide');
  const ab = sh.querySelector('[data-army]'); if (ab) ab.onclick = () => openArmy();
  const mg = sh.querySelector('[data-magic]'); if (mg) mg.onclick = () => openMagic();
  const up = sh.querySelector('[data-up]'); if (up) up.onclick = () => { act({ a: 'up', id: tw.id }); closeSheet(); };
  const ua = sh.querySelector('[data-upall]'); if (ua) ua.onclick = () => { act({ a: 'upall', t: tw.t }); closeSheet(); };
  sh.querySelectorAll('[data-br]').forEach(b => b.onclick = () => { act({ a: 'up', id: tw.id, br: +b.dataset.br }); closeSheet(); });
  sh.querySelector('[data-sell]').onclick = () => { act({ a: 'sell', id: tw.id }); closeSheet(); };
}
function openWall(w) {
  sel = { q: w.q, r: w.r, id: w.id }; scene.select(sel);
  const g = S.gold[me], L = WL[w.lv - 1];
  let h = w.g ? sheetHead('🚪 もん', g) + `<div class="tw"><div class="ti gatei">🚪</div><div class="desc">ヒーローと へいしだけ とおれる · てきには かべ<br>${hpBar(w)}</div></div>` : sheetHead(`${L.n} · Lv${w.lv}`, g) + `<div class="tw"><div class="ti" style="${structIcon(24 + w.lv - 1, 70)};width:70px"></div><div class="desc">てきのみちを ふさぐ<br>${hpBar(w)}</div></div>`;
  const sell = `<button data-sell>${gi('sell')} うる +${Math.floor(w.spent * .7)}</button>`;
  if (w.lv < 3 && !w.g) { const c = Math.round(WL[w.lv].cost * WCOST); h += `<div class="row"><button class="gold" data-up ${g < c ? 'disabled' : ''}>${gi('up')} ${WL[w.lv].n} · ${c}</button>${sell}</div>`; }
  else h += `<div class="row">${sell}</div>`;
  const sh = $('sheet'); sh.innerHTML = h; sh.classList.remove('hide');
  const up = sh.querySelector('[data-up]'); if (up) up.onclick = () => { act({ a: 'wup', id: w.id }); closeSheet(); };
  sh.querySelector('[data-sell]').onclick = () => { act({ a: 'sell', id: w.id }); closeSheet(); };
}
function openTrap(p) {
  sel = { q: p.q, r: p.r, id: p.id }; scene.select(sel, TR[p.t].boom ? 1.25 : 0);
  const g = S.gold[me], B = TR[p.t];
  let h = sheetHead(`${B.n} · Lv${p.lv}`, g) + `<div class="tw"><div class="ti" style="${structIcon(21 + p.t, 70)};width:70px"></div><div class="desc">${B.desc}<br>つよさ ×${Math.pow(1.6, p.lv - 1).toFixed(1)}</div></div>`;
  const sell = `<button data-sell>${gi('sell')} うる +${Math.floor(p.spent * .7)}</button>`;
  if (p.lv < 3) { const c = trCost(p.t, p.lv); h += `<div class="row"><button class="gold" data-up ${g < c ? 'disabled' : ''}>${gi('up')} Lv${p.lv + 1} · ${c}</button>${sell}</div>`; }
  else h += `<div class="row">${sell}</div>`;
  const sh = $('sheet'); sh.innerHTML = h; sh.classList.remove('hide');
  const up = sh.querySelector('[data-up]'); if (up) up.onclick = () => { act({ a: 'pup', id: p.id }); closeSheet(); };
  sh.querySelector('[data-sell]').onclick = () => { act({ a: 'sell', id: p.id }); closeSheet(); };
}
$('sheet').addEventListener('click', e => { if (e.target.closest('[data-x]')) closeSheet(); });
function pickHex(X, Y) {
  const cy = MAP.cy || 0;
  for (const lv of [2, 1, 0]) {
    const h = lv * LH(), x = ((X - MAPW / 2) / PPU + MAP.cx) / 2, zW = ((Y - MAPH / 2) / PPU + (h - cy) * CS) / SN + MAP.cz, y = zW / 2;
    const [q, r] = axial(x, y), o = HEX.get(hk(q, r));
    if (o && (o.h === lv || (o.t === 'ramp' && (o.h === lv || o.h + 1 === lv)))) return o;
    if (lv === 0 && o) return o;
  }
  return null;
}
let rallyMode = 0, buildMode = false, flagMode = 0, flagSel = 0;
function openArmy() { // v102 🚩 soldiers: up to 5 flags, any mix per flag, bought in the prep phase only
  if (!S) return; if (buildMode) setBuildMode(false);
  const g = S.gold[me], my = (S.flags || []).filter(f => f.p === me), tr = (S.troops || []).filter(t => t.p === me), wave = S.status === 'wave';
  if (!my.find(f => f.id === flagSel)) flagSel = my.length ? my[0].id : 0;
  let h = sheetHead(`🚩 へいし · 👥${tr.length}/${TROOP_CAP}`, g);
  h += `<div class="flags">` + my.map((f, i) => `<button data-fs="${f.id}" class="${f.id === flagSel ? 'on' : ''}">🚩${i + 1}<small>${tr.filter(t => t.fl === f.id).length}</small></button>`).join('') + (my.length < FLAG_CAP ? `<button data-fnew>＋🚩</button>` : '') + `</div>`;
  if (!my.length) h += `<div class="desc">まず「＋🚩」で はたを おこう！<br>へいしは はたのまわりで まもるよ（はた ${FLAG_CAP}こまで）</div>`;
  else {
    h += `<div class="army">` + TTK.map(ty => { const T = TT[ty], L = trLv(ty)[0], n = tr.filter(t => t.fl === flagSel && t.ty === ty).length, tot = tr.filter(t => t.ty === ty).length, full = tr.length >= TROOP_CAP || (T.max && tot >= T.max);
      return `<div class="arow ${L ? '' : 'lock'}"><span class="ae">${T.e}</span><span class="an">${T.n}<small>${L ? `Lv${L} · 🪙${T.c}${T.max ? ` · ${tot}/${T.max}` : ''}` : `🔒 ${TW[T.tw].n}を たてよう`}</small></span><button data-sell1="${ty}" ${n ? '' : 'disabled'}>−</button><b>${n}</b><button class="gold" data-buy="${ty}" ${!L || wave || full || g < T.c ? 'disabled' : ''}>＋</button></div>`; }).join('') + `</div>`;
    const FM = my.find(f => f.id === flagSel), dm = FM && FM.m === 'd';
    h += `<div class="mode"><button data-fm="a" class="${dm ? '' : 'on'}">⚔️ せめる<small>Waveで てきを おいかける</small></button><button data-fm="d" class="${dm ? 'on' : ''}">🛡️ まもる<small>はたの まわりで まつ</small></button></div>`;
    h += `<div class="row"><button data-fmove>📍 はたを うごかす</button><button data-fdel>✖ はたを けす</button></div><div class="desc">${wave ? '⏳ へいしは じゅんびタイムだけ かえるよ' : '−で うると はんがく もどるよ · いきのこった へいしは つぎのWaveで ぜんかいふく'}</div>`;
  }
  const sh = $('sheet'); sh.innerHTML = h; sh.classList.remove('hide');
  const again = () => setTimeout(() => { if (!$('sheet').classList.contains('hide')) openArmy(); }, role === 'guest' ? 260 : 30);
  sh.querySelectorAll('[data-fs]').forEach(b => b.onclick = () => { flagSel = +b.dataset.fs; openArmy(); });
  const nw = sh.querySelector('[data-fnew]'); if (nw) nw.onclick = () => { closeSheet(); flagMode = 'new'; toast('🚩 はたを おくばしょを タップしてね'); };
  const mv = sh.querySelector('[data-fmove]'); if (mv) mv.onclick = () => { closeSheet(); flagMode = flagSel; toast('📍 あたらしい ばしょを タップしてね'); };
  const dl = sh.querySelector('[data-fdel]'); if (dl) dl.onclick = () => { act({ a: 'unflag', id: flagSel }); again(); };
  sh.querySelectorAll('[data-fm]').forEach(b => b.onclick = () => { act({ a: 'fmode', id: flagSel, m: b.dataset.fm }); again(); });
  sh.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => { act({ a: 'tbuy', fl: flagSel, ty: b.dataset.buy }); again(); });
  sh.querySelectorAll('[data-sell1]').forEach(b => b.onclick = () => { act({ a: 'tsell', fl: flagSel, ty: b.dataset.sell1 }); again(); });
}
$('bArmy') && ($('bArmy').onclick = () => openArmy());
function openMagic() { // v106 🪄 buy / level up spells with coins (needs your own magic shop)
  if (!S) return; if (buildMode) setBuildMode(false);
  const h = S.heroes[me], g = Math.floor(S.gold[me]), sh = $('sheet'); if (!h) return;
  let html = sheetHead('🪄 まほうのみせ', g);
  if (!hasMShop(me)) {
    html += `<div class="desc" style="font-size:15px">🔒 まだ <b>まほうのみせ</b> が ないよ<br>🏗 から たてると まほうが かえるよ！</div><div class="row"><button class="gold" data-gobuild>🏗 たてにいく（🪙${twCost(16)}）</button></div>`;
    sh.innerHTML = html; sh.classList.remove('hide');
    sh.querySelector('[data-gobuild]').onclick = () => { closeSheet(); setBuildMode(true); toast('🪄 たてたい ばしょを タップ →「まほうのみせ」', 2600); };
    return;
  }
  const el = HEROES[h.k].el, d = spDisc(me), card = (c, own) => { const I = cardInfo(c, h), A = I.A, e2 = spEl(I.id), pr = spPrice(me, c), mx = own && own.lv >= 4;
    return `<button class="mgc${mx ? ' mx' : ''}${!mx && g < pr ? ' poor' : ''}" data-sp="${mx ? '' : c}" style="--rc:${A.u ? '#ffd36b' : hx6(ELC[e2])}"><span class="ce">${spIcon(A.h + A.s, A.col, A.e, A.u)}</span><b>${esc(A.n)}</b><small>${esc(spDesc(A))}</small>`
      + (own ? `<i class="pips">${'●'.repeat(own.lv)}${'○'.repeat(4 - own.lv)}</i>` : e2 === el ? `<i class="rec">おすすめ</i>` : '') + `<em>${mx ? 'MAX' : (own ? '⬆️ ' : '✨ ') + coin(pr)}</em></button>`; };
  html += `<div class="mgh">📖 もっている まほう（${h.sl.length}/${MAXSL}）${d ? ` <span class="disc">-${Math.round(d * 100)}%</span>` : ''}</div><div class="mgg">${h.sl.map(o => card('u:' + o.id, o)).join('')}</div>`;
  if (h.sl.length < MAXSL) { const have = new Set(h.sl.map(o => o.id)), ids = SPIDS.filter(id => !have.has(id)).sort((a, b) => (spEl(b) === el) - (spEl(a) === el));
    html += `<div class="mgh">✨ あたらしい まほう</div><div class="mgg">${ids.map(id => card('n:' + id)).join('')}</div>`; }
  else html += `<div class="desc">まほうは ${MAXSL}こ まで · レベルを あげよう！</div>`;
  sh.innerHTML = html; sh.classList.remove('hide');
  sh.querySelectorAll('[data-sp]').forEach(b => b.onclick = () => { const c = b.dataset.sp; if (!c) return; if (Math.floor(S.gold[me]) < spPrice(me, c)) return toast('コインが たりないよ 🥲'); act({ a: 'spbuy', c }); Snd.play('up'); setTimeout(() => { if (!$('sheet').classList.contains('hide')) openMagic(); }, role === 'guest' ? 300 : 60); });
}
$('bMagic') && ($('bMagic').onclick = () => openMagic());
function setBuildMode(on) { buildMode = on; const b = $('bBuild'); if (b) b.classList.toggle('on', on); if (!on) closeSheet(); if (scene) scene.bmSig = null; toast(on ? '🔨 たてるモード：じめんを タップしてね' : '🔨 たてるモード おわり', 1200); }
$('bBuild') && ($('bBuild').onclick = () => setBuildMode(!buildMode));
function onMapTap(X, Y) {
  if (!S || ['lose', 'win'].includes(S.status)) return;
  if (rallyMode) { const id = rallyMode; rallyMode = 0; const [x, y] = unP(X, Y); act({ a: 'rally', id, x: r2(x), y: r2(y) }); return; }
  if (flagMode) { const id = flagMode; flagMode = 0; const [x, y] = unP(X, Y); act(id === 'new' ? { a: 'flag', x: r2(x), y: r2(y) } : { a: 'flag', id, x: r2(x), y: r2(y) }); if (id === 'new') setTimeout(() => { const my = (S.flags || []).filter(f => f.p === me); if (my.length) flagSel = my[my.length - 1].id; openArmy(); }, role === 'guest' ? 300 : 30); else setTimeout(openArmy, role === 'guest' ? 300 : 30); return; }
  $('emoBox').classList.add('hide');
  if (!buildMode && !(TUTX.i >= 1 && TUTX.i <= 2)) { closeSheet(); return; } // the map only builds in 🔨 build mode
  const o = pickHex(X, Y); if (!o) return closeSheet();
  const oc = OCC.get(o.k);
  if (oc) return oc.k === 'm' ? closeSheet() : oc.k === 't' ? openTower(oc.o) : oc.k === 'w' ? openWall(oc.o) : openTrap(oc.o);
  if (canBuild('w', o)) return openBuild(o);
  if (o.t === 'goal') toast('🏰 ここは おしろ！まもりきろう');
  else if (o.t === 'portal' || nearPortal(o)) toast('🌀 てきの でぐちのちかくは たてられないよ');
  else if (o.t === 'forest' || o.t === 'mtn') toast('🌲 ここには たてられないよ');
  closeSheet();
}

// tiny colour helper (Phaser's colour object is clumsy for HSL)
class THREE_C { constructor(h) { this.r = ((h >> 16) & 255) / 255; this.g = ((h >> 8) & 255) / 255; this.b = (h & 255) / 255; }
  getHSL(o) { const { r, g, b } = this, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0; if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; } o.h = h; o.s = s; o.l = l; return o; }
  setHSL(h, s, l) { const f = n => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; this.r = f(0); this.g = f(8); this.b = f(4); } }
// glossy skill badge: element-coloured gem + white game-icons glyph (falls back to the emoji)
function spIcon(key, col, emo, ult) {
  if (key === 'shino5' && typeof SPG !== 'undefined' && !SPG.shino5) SPG.shino5 = SPG.shino4;
  const g = typeof SPG !== 'undefined' && SPG[key]; if (!g) return emo;
  // normalise the element colour into a rich gem tone (light pastels would wash out the white glyph)
  const C3 = new THREE_C(col), hsl = {}; C3.getHSL(hsl); if (hsl.s < .12) { hsl.h = .6; hsl.s = .3; } else hsl.s = Math.max(hsl.s, .72); hsl.l = Math.min(.56, Math.max(.44, hsl.l * .8)); C3.setHSL(hsl.h, hsl.s, hsl.l);
  const base = [C3.r * 255, C3.g * 255, C3.b * 255], hex = a => '#' + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
  const lt = hex(base.map(v => v + (255 - v) * .5)), md = hex(base), dk = hex(base.map(v => v * .42)), id = 'sg' + key;
  return `<svg class="spi" viewBox="0 0 64 64"><defs><radialGradient id="${id}" cx="34%" cy="26%" r="85%"><stop offset="0" stop-color="${lt}"/><stop offset=".55" stop-color="${md}"/><stop offset="1" stop-color="${dk}"/></radialGradient></defs>`
    + `<rect x="2" y="2" width="60" height="60" rx="16" fill="url(#${id})"/><rect x="3.5" y="3.5" width="57" height="57" rx="14.5" fill="none" stroke="${ult ? '#ffd36b' : '#fff'}" stroke-opacity="${ult ? 1 : .5}" stroke-width="${ult ? 3.2 : 2}"/>`
    + `<g transform="translate(11 12.5) scale(.0820)"><path d="${g}" fill="${dk}" opacity=".85" transform="translate(0 28)"/><path d="${g}" fill="#fff"/></g>`
    + `<path d="M5 22 Q32 6 59 22 V16 Q59 5 48 5 H16 Q5 5 5 16Z" fill="#fff" opacity=".28"/></svg>`;
}
let spBtns = [], spSig = '';
const hx6 = c => '#' + (c >>> 0).toString(16).padStart(6, '0');
let AIM = null;
const LINE_K = ['beam', 'blast', 'wblade', 'spikes'];
function aimInfo(i) { const h = S && S.heroes[me], o = h && h.sl && h.sl[i]; if (!o) return null; const A = spAt(o.id, o.lv), sp = A.def; return { sp, line: LINE_K.includes(sp.k), R: sp.self ? 0 : LINE_K.includes(sp.k) ? (sp.len || 7) : 7.5, col: sp.col || A.col || 0xffffff }; }
function aimMove(dx, dy) {
  const inf = aimInfo(AIM.i); if (!inf || !inf.R) return; const L = Math.hypot(dx, dy); if (L > 16) { AIM.on = true; AIM.b.classList.add('aiming'); }
  if (!AIM.on) return; const h = S.heroes[me], k = Math.min(1, L / 95), ux = dx / (L || 1), uy = dy / (L || 1) / SN, ul = Math.hypot(ux, uy) || 1;
  const d = inf.line ? inf.R : inf.R * k; AIM.tx = h.x + ux / ul * d; AIM.ty = h.y + uy / ul * d; AIM.inf = inf;
}
function buildSpellBar() {
  const box = $('spells'); box.innerHTML = ''; spSig = '';
  $('portImg').src = `p_${myHero}.webp${V}`;
  spBtns = [0, 1, 2, 3, 4, 5].map(i => {
    const b = document.createElement('button'); b.className = 'sp' + (i === 5 ? ' love' : '');
    const tapCast = () => {
      if (!S) return; const h = S.heroes[me];
      if (i < 5 && !(h.sl && h.sl[i])) { if (h.pk > 0) { spCardOpen = true; cardKey = ''; renderCards(); } else toast('🃏 レベルアップで まほうを ふやそう！'); return; }
      act({ a: 'cast', s: i });
      if (i === 5 && !S.solo) toast('💞 あいてにも 3びょういないに おしてもらおう！', 2500);
    };
    // Mobile-Legends style: tap = auto-target, press & drag = aim, release = cast there (pointer events, so it works while the other thumb holds the joystick)
    b.addEventListener('pointerdown', e => { if (!S) return; e.preventDefault(); b.setPointerCapture(e.pointerId); AIM = { i, pid: e.pointerId, x0: e.clientX, y0: e.clientY, on: false, b }; });
    b.addEventListener('pointermove', e => { if (!AIM || AIM.pid !== e.pointerId) return; aimMove(e.clientX - AIM.x0, e.clientY - AIM.y0); });
    b.addEventListener('pointerup', e => { if (!AIM || AIM.pid !== e.pointerId) return; const A = AIM; AIM = null; b.classList.remove('aiming'); b.__tapT = performance.now();
      if (A.on && A.tx !== undefined) { act({ a: 'cast', s: i, tx: r2(A.tx), ty: r2(A.ty) }); Snd.play('tap'); } else tapCast(); });
    b.addEventListener('pointercancel', e => { if (AIM && AIM.pid === e.pointerId) { AIM = null; b.classList.remove('aiming'); } });
    b.onclick = e => { if (b.__tapT && performance.now() - b.__tapT < 700) return; tapCast(); }; // keyboard / fallback
    box.appendChild(b); return b;
  });
  spBtns[5].innerHTML = `<span class="e">${spIcon('love0', 0xff6fae, LOVE.e)}</span><small>${LOVE.n}</small><div class="cd"></div><div class="cdt"></div>`;
}
function fillSlot(b, o) {
  if (!b) return;
  if (!o) { b.className = 'sp empty'; b.innerHTML = `<span class="e">＋</span><small>あき</small><div class="cd"></div><div class="cdt"></div>`; return; }
  const A = spAt(o.id, o.lv); b.className = 'sp' + (A.u ? ' ult' : '');
  b.innerHTML = `<span class="e">${spIcon(A.h + A.s, A.col, A.e, A.u)}</span><small>${A.n}</small><i class="slv">${A.u ? '★' : 'Lv' + o.lv}</i><div class="cd"></div><div class="cdt"></div>`;
}
$('port').onclick = () => { const h = S && S.heroes[me]; if (h && h.pk > 0) { spCardOpen = true; cardKey = ''; renderCards(); } };
function renderSpells() {
  if (!S || !S.heroes[me]) return;
  const h = S.heroes[me], sl = h.sl || [], sig = sl.map(o => o.id + o.lv).join();
  if (spBtns.length < 6) return;
  if (sig !== spSig) { spSig = sig; for (let i = 0; i < 5; i++) fillSlot(spBtns[i], sl[i]); }
  for (let i = 0; i < 5; i++) {
    const b = spBtns[i], o = sl[i]; if (!b || !o) continue; const A = spAt(o.id, o.lv), cd = h.cds[i] || 0;
    const rdy = !cd && S.status === 'wave'; if (rdy && b._rdy === false) { b.classList.remove('ping'); void b.offsetWidth; b.classList.add('ping'); setTimeout(() => b.classList.remove('ping'), 520); } b._rdy = rdy;
    b.classList.toggle('ready', rdy);
    b.querySelector('.cd').style.height = (cd > 0 ? Math.min(1, cd / (A.def.cd * (1 - S.mods.cd) * (spEl(o.id) === HEROES[h.k].el ? .85 : 1))) * 100 : 0) + '%';
    b.querySelector('.cdt').textContent = cd > 0 ? Math.ceil(cd) : '';
  }
  const lb = spBtns[5]; if (lb) {
    const wait = S.wave - S.love.usedW < 10;
    lb.classList.toggle('lock', wait);
    const pend = S.love.pend ? S.love.pend[1 - me] : (S.time - S.love.p[1 - me] <= 3);
    lb.classList.toggle('pulse', !wait && !!pend);
    lb.querySelector('.cdt').textContent = wait ? `W${S.love.usedW + 10}` : '';
  }
  $('portLv').textContent = `Lv${h.lv}`;
  $('portXp').style.width = (h.lv >= MAXLV ? 100 : Math.min(100, h.xp / xpNeed(h.lv) * 100)) + '%';
  const pp = $('portPick'); if (pp) { pp.classList.toggle('hide', !(h.pk > 0)); pp.textContent = h.pk > 1 ? '🃏' + h.pk : '🃏'; }
}
// ---- v107 💻 PC controls: WASD / arrows move, 1–5 spells (aimed at the mouse), 6 love, B build, F soldiers, M magic, Enter/Space start, Esc close ----
const MOUSE = { wx: 0, wy: 0, t: 0 }, KEYS = new Set(); let kbMove = false;
const PC = !(window.matchMedia && matchMedia('(pointer:coarse)').matches); if (PC) document.body.classList.add('pc');
function kbJoy() { let x = 0, y = 0; if (KEYS.has('a') || KEYS.has('arrowleft')) x--; if (KEYS.has('d') || KEYS.has('arrowright')) x++; if (KEYS.has('w') || KEYS.has('arrowup')) y--; if (KEYS.has('s') || KEYS.has('arrowdown')) y++;
  if (x || y) { const l = Math.hypot(x, y); JOY.x = x / l; JOY.y = y / l; JOY.on = true; kbMove = true; if (scene) scene.follow = true; } else if (kbMove) { kbMove = false; JOY.on = false; JOY.x = JOY.y = 0; } }
function kbCast(i) { if (!S || !spBtns[i]) return; const h = S.heroes[me]; if (i < 5 && !(h && h.sl && h.sl[i])) return openMagic();
  if (i < 5 && performance.now() - MOUSE.t < 4000 && S.status === 'wave') { const [tx, ty] = unP(MOUSE.wx, MOUSE.wy); act({ a: 'cast', s: i, tx: r2(tx), ty: r2(ty) }); Snd.play('tap'); spBtns[i].classList.add('kbhit'); setTimeout(() => spBtns[i].classList.remove('kbhit'), 150); }
  else spBtns[i].onclick(); }
document.addEventListener('keydown', e => {
  const tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable)) return; if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { KEYS.add(k); kbJoy(); e.preventDefault(); return; }
  if (e.repeat) return;
  if (k >= '1' && k <= '6') { kbCast(+k - 1); e.preventDefault(); }
  else if (k === 'b') $('bBuild').click(); else if (k === 'f') openArmy(); else if (k === 'm') openMagic();
  else if (k === 'enter' || k === ' ') { if (S && S.status === 'build') $('bReady').click(); e.preventDefault(); }
  else if (k === 'escape') { if (buildMode) setBuildMode(false); closeSheet(); }
  else if (k === 'h') $('kbhelp').classList.toggle('off');
});
setTimeout(() => { const kh = $('kbhelp'); if (kh) kh.classList.add('off'); }, 15000);
document.addEventListener('keyup', e => { const k = e.key.toLowerCase(); if (KEYS.delete(k)) kbJoy(); });
window.addEventListener('blur', () => { KEYS.clear(); kbJoy(); });
$('bReady').onclick = () => { if (!S || S.status !== 'build') return; if (S.picked && !S.picked[me]) { cardKey = ''; renderCards(); return; } act({ a: 'ready' }); };
$('bSpeed').onclick = () => act({ a: 'speed' });
function openShop() {
  if (!S) return; const sh = $('sheet'), g = Math.floor(S.gold[me] || 0), sl = S.shop || {};
  sh.innerHTML = sheetHead('🏪 タワーショップ', g) + `<div class="shopg">${SHOP.map(it => { const lv = sl[it.id] || 0, mx = lv >= it.max, c = shopCost(it, lv);
    return `<button class="shi${mx ? ' mx' : ''}${!mx && g < c ? ' poor' : ''}" data-b="${it.id}"><span class="se">${it.e}</span><b>${it.n}</b><small>${it.d}</small>${it.rep ? '' : `<i class="pips">${'●'.repeat(lv)}${'○'.repeat(it.max - lv)}</i>`}<em>${mx ? 'MAX' : coin(c)}</em></button>`; }).join('')}</div>`;
  sh.classList.remove('hide'); sh.querySelector('[data-x]').onclick = closeSheet;
  sh.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { const it = SHOPK[b.dataset.b], lv = (S.shop || {})[it.id] || 0; if (lv >= it.max) return; if ((S.gold[me] || 0) < shopCost(it, lv)) return toast('コインが たりないよ'); act({ a: 'buy', id: it.id }); Snd.play('coin'); setTimeout(openShop, 150); });
}
$('bShop').onclick = openShop;
$('bGift').onclick = () => {
  if (!S || S.solo) return toast('ひとりのときは いらないよ');
  const sh = $('sheet'); sh.innerHTML = sheetHead('あいてにコインをおくる', S.gold[me]) + `<div class="row">${[20, 50, 100, 300].map(n => `<button data-g="${n}">${coin(n)}</button>`).join('')}</div>`;
  sh.classList.remove('hide'); sh.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { act({ a: 'gift', n: +b.dataset.g }); closeSheet(); });
};
$('emoBox').innerHTML = EMOS.map(e => `<button>${e}</button>`).join('');
$('emoBox').querySelectorAll('button').forEach(b => b.onclick = () => { act({ a: 'emo', s: b.textContent }); $('emoBox').classList.add('hide'); });
$('bEmo').onclick = () => $('emoBox').classList.toggle('hide');
const muteIc = () => $('bMute').innerHTML = gi(Snd.muted ? 'mute' : 'sound');
muteIc();
$('bMute').onclick = () => { Snd.setMuted(!Snd.muted); muteIc(); };
document.addEventListener('click', e => { if (e.target.closest('button')) Snd.play('tap'); });
$('follow').onclick = () => { if (scene) scene.follow = true; };

// joystick
const JOY = { x: 0, y: 0, on: false };
{ let tEl = null, tId = null;
  document.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; const b = e.target.closest && e.target.closest('button'); if (!b || b.closest('#spells')) return; tEl = b; tId = e.pointerId; }, true);
  document.addEventListener('pointerup', e => { if (e.pointerId !== tId) return; const b = tEl; tEl = tId = null; if (!b || b.disabled) return; const t = document.elementFromPoint(e.clientX, e.clientY); if (t && b.contains(t) && JOY.on) { b.__syn = performance.now(); b.click(); } }, true);
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b && b.__syn && e.isTrusted && performance.now() - b.__syn < 700) { e.stopPropagation(); e.preventDefault(); } }, true); }
{
  const j = $('joy'), k = $('knob'); let id = null, cx = 0, cy = 0;
  const upd = e => { const R = 46; let dx = e.clientX - cx, dy = e.clientY - cy; const l = Math.hypot(dx, dy); if (l > R) { dx *= R / l; dy *= R / l; } k.style.transform = `translate(${dx}px,${dy}px)`; JOY.x = dx / R; JOY.y = dy / R; };
  j.addEventListener('pointerdown', e => { id = e.pointerId; j.setPointerCapture(id); const r = j.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; JOY.on = true; upd(e); if (scene) scene.follow = true; });
  j.addEventListener('pointermove', e => { if (e.pointerId === id) upd(e); });
  const end = e => { if (e.pointerId !== id) return; id = null; JOY.on = false; JOY.x = JOY.y = 0; k.style.transform = ''; };
  j.addEventListener('pointerup', end); j.addEventListener('pointercancel', end);
}

let overKey = '', cardKey = '', cardHidden = false, spCardOpen = false;
function spDesc(A) {
  const d = A.def, t = [];
  if (d.d) t.push(`ダメージ ${d.d}`); if (d.dps) t.push(`まいびょう ${d.dps}`); if (d.r) t.push(`はんい ${d.r}`); if (d.len) t.push(`ながさ ${d.len}`);
  if (d.c && d.k === 'rain') t.push(`${d.c}はつ`); if (d.k === 'heal') t.push(`❤️+${d.c}`); if (d.k === 'clone') t.push(`ぶんしん ${d.c}たい`); if (d.t) t.push(`${d.t}びょう`);
  if (d.stun) t.push('スタン'); if (d.burn) t.push('もやす'); if (d.slow) t.push('おそくする'); t.push(`CD ${d.cd}s`);
  return t.join(' · ');
}
function renderCards() {
  const box = $('cards'), h = S.heroes[me], off = h && h.pk > 0 && h.off;
  const open = off && (spCardOpen || S.status !== 'wave');
  if (!open) { box.classList.add('hide'); cardKey = ''; return; }
  const k = h.lv + ':' + h.pk + ':' + off.join(); if (k === cardKey) return; cardKey = k;
  box.querySelector('.ch').innerHTML = `🃏 Lv${h.lv}！ まほうを 1つ えらんでね` + (h.pk > 1 ? ` <small>(あと${h.pk})</small>` : '');
  $('cardRow').innerHTML = off.map(c => {
    const I = cardInfo(c, h);
    if (I.g) return `<button class="cardx" data-c="g" style="--rc:#fcd34d"><span class="ce">🪙</span><b>コイン +150</b><small>まほうは ぜんぶ さいだい！</small><em>ボーナス</em></button>`;
    const A = I.A, el = spEl(I.id), tag = A.u ? '★ ULTIMATE' : I.t === 'n' ? 'NEW' : `Lv${I.lv - 1} → Lv${I.lv}`;
    return `<button class="cardx spc${A.u ? ' cult' : ''}" data-c="${c}" style="--rc:${A.u ? '#ffd36b' : hx6(ELC[el])}"><span class="ce">${spIcon(A.h + A.s, A.col, A.e, A.u)}</span><b>${esc(A.n)}</b><small>${esc(spDesc(A))}</small><em>${EE[el]} ${tag}</em></button>`;
  }).join('') + (S.status === 'wave' ? `<button class="cardlater" data-later="1">あとで</button>` : '');
  $('cardRow').querySelectorAll('[data-c]').forEach(b => b.onclick = () => { act({ a: 'pick', c: b.dataset.c }); spCardOpen = false; cardKey = ''; box.classList.add('hide'); Snd.play('up'); });
  const lt = $('cardRow').querySelector('[data-later]'); if (lt) lt.onclick = () => { spCardOpen = false; cardKey = ''; box.classList.add('hide'); };
  $('cardWait').classList.add('hide'); box.classList.remove('hide'); Snd.play('coin');
}
function renderHud() {
  if (!S) return;
  $('hHeart').innerHTML = `${gi('castle')}<b>${S.hearts}</b>` + (S.shieldT > 0 ? '🛡️' : '');
  { const g = Math.floor(S.gold[me] || 0); if (g !== hudG) { if (g > hudG && hudG >= 0) setTimeout(() => bump('hGold'), 0); hudG = g; $('hGold').innerHTML = `${gi('coin')}<b>${g}</b>`; } }
  $('hPart').classList.toggle('hide', !!(S.solo || !S.heroes[1 - me]));
  if (!S.solo && S.heroes[1 - me]) $('hPart').innerHTML = `<img src="p_${S.heroes[1 - me].k}.webp${V}"><b>Lv${S.heroes[1 - me].lv}</b><small>${gi('coin')}${Math.floor(S.gold[1 - me] || 0)}</small>`;
  const wl = S.wl ?? (S.spawn.length + S.enemies.length), wt = S.wt || 1;
  $('hWave').innerHTML = `<b>WAVE ${S.wave}</b><small>/${MAXW()}</small>` + (S.status === 'wave' ? `<em>のこり ${wl}</em>` : '') + (S.buffT > 0 ? '🎵' : '');
  $('prog').firstChild.style.width = (S.status === 'wave' ? Math.max(0, Math.min(1, 1 - wl / wt)) * 100 : S.wave / MAXW() * 100) + '%';
  const r = $('bReady'), wasHid = r.classList.contains('hide');
  if (S.status === 'build' && S.picked && !S.picked[me]) { r.disabled = false; r.classList.remove('hide'); r.innerHTML = '🃏 カードをえらぶ'; }
  else if (S.status === 'build') { const mine = S.ready[me], other = S.ready[1 - me]; r.disabled = !!mine; r.classList.remove('hide'); r.innerHTML = mine ? '⏳ あいてをまってるよ' : (other ? `${gi('swords')} スタート（あいてOK）` : `${gi('swords')} Wave ${S.wave + 1} スタート`); }
  else r.classList.add('hide');
  if (wasHid && !r.classList.contains('hide')) { r.classList.remove('enter'); void r.offsetWidth; r.classList.add('enter'); }
  $('bSpeed').classList.toggle('on', S.speed === 2);
  renderSpells(); renderCards(); tutTick();
  if (Snd.setSong) { Snd.setSong($('app').classList.contains('hide') ? 'lobby' : MAP.theme); Snd.setIntensity(S.status === 'wave' ? (S.enemies.some(e => EN[e.ty].boss) ? 2 : 1) : 0); }
  const k = S.status + S.wave;
  if (k === overKey) return; overKey = k;
  const ov = $('over'), box = $('overBox');
  if (!['lose', 'win'].includes(S.status)) { ov.classList.add('hide'); return; }
  closeSheet(); Snd.play(S.status === 'win' ? 'win' : 'lose');
  const ports = `<div class="heroes6">${S.heroes.map(h => `<img src="p_${h.k}.webp${V}">`).join('')}</div>`;
  box.innerHTML = S.status === 'win'
    ? `${ports}<h1>${STAGES[S.stage || 0].e} クリア！🎉</h1><div class="starz">${'★'.repeat(S.hearts >= 18 ? 3 : S.hearts >= 10 ? 2 : 1)}</div><p>${STAGES[S.stage || 0].n}を まもりきった！<br>ふたりなら なんでものりこえられる 💞</p>${isAuth() ? '<button class="gold" data-n>🏝️ つぎのしまへ</button>' : ''}<button class="glass" data-r>🔁 もういちど</button>`
    : `${ports}<h1>まけちゃった…</h1><p>Wave ${S.wave} でおしろがこわれた。<br>かべで みちをながくして、タワーのコンボ（❄️+たいほう、⚡+🔥、💤+カタパルト）をためしてみて！</p><button class="gold" data-r>🔁 さいしょから</button><button class="glass" data-c>💾 Wave ${Math.max(0, S.wave - 1)} からやりなおす</button>`;
  ov.classList.remove('hide');
  box.querySelector('[data-r]').onclick = () => { if (isAuth()) handle(me, { a: 'restart' }); else act({ a: 'restart' }); };
  const c = box.querySelector('[data-c]'); if (c) c.onclick = () => { if (isAuth()) beginGame(true); };
  const nx = box.querySelector('[data-n]'); if (nx) nx.onclick = () => { selStage = Math.min(STAGES.length - 1, (S.stage || 0) + 1); try { localStorage.setItem('ctd6-stage', selStage); } catch (e) {} ov.classList.add('hide'); $('app').classList.add('hide'); showSelect(); send({ t: 'stage', s: selStage }); };
}

// ---------------- cut-in & minimap ----------------
let cutT = 0;
let elT = 0;
function elTint(el) {
  const d = $('eltint'); if (!d) return; const c = { fire: '255,90,30', ice: '90,190,255', wind: '40,210,160', stone: '170,120,70', light: '255,210,80', dark: '60,10,90' }[el] || '255,255,255';
  d.style.background = el === 'dark' ? `radial-gradient(ellipse at center, rgba(${c},.25) 20%, rgba(${c},.75) 100%)` : `radial-gradient(ellipse at center, rgba(${c},0) 35%, rgba(${c},.42) 100%)`;
  d.style.animationDuration = el === 'dark' ? '3.4s' : '2.4s'; d.classList.remove('on'); void d.offsetWidth; d.classList.add('on'); clearTimeout(elT); elT = setTimeout(() => d.classList.remove('on'), el === 'dark' ? 3400 : 2400);
}
function cutin(f) {
  const el = $('cutin'), img = el.querySelector('img'), nm = el.querySelector('.nm');
  let key, txt, c1, c2;
  if (f.love) { key = S.heroes[me] ? S.heroes[me].k : 'momo'; txt = '💞 ラブパワー！'; c1 = '#ff8cc6'; c2 = '#ffd1e6'; }
  else { key = f.hero || f.h; const sp = HEROES[f.h].sp[f.s]; txt = `${f.e || sp.e} ${f.n || sp.n}！`; const c = '#' + (f.col ?? sp.col).toString(16).padStart(6, '0'); c1 = c; c2 = '#ffffff'; }
  el.style.setProperty('--c1', c1); el.style.setProperty('--c2', c2);
  img.src = `c_${key}.webp${V}`; nm.textContent = txt;
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  clearTimeout(cutT); cutT = setTimeout(() => el.classList.remove('on'), 1200);
  if (navigator.vibrate) try { navigator.vibrate([30, 40, 60]); } catch (e) {}
}
const mini = { c: null, base: null, sc: 0 };
const MINIC = { grass: { land: '#7cc45a', forest: '#3f8a3c', mtn: '#8b8f86', sea: '#2d79b8' }, snow: { land: '#e6eef8', forest: '#7fa391', mtn: '#9aa6b5', sea: '#7fb2d4' }, desert: { land: '#e6c48a', forest: '#a7a05a', mtn: '#a58a66', sea: '#2d79b8' }, volcano: { land: '#6e5b55', forest: '#4b3f3a', mtn: '#3b3433', sea: '#c2410c' } };
function miniBase() {
  const cv = $('mini'), w = 116, sc = w / MAPW, h = Math.round(MAPH * sc);
  cv.width = w * 2; cv.height = h * 2; cv.style.height = h + 'px'; mini.c = cv; mini.sc = sc * 2;
  const b = document.createElement('canvas'); b.width = cv.width; b.height = cv.height; const g = b.getContext('2d'), C = MINIC[MAP.theme] || MINIC.grass, k = mini.sc;
  g.fillStyle = C.sea; g.fillRect(0, 0, b.width, b.height);
  for (const o of HEX.values()) { if (o.t === 'water' || o.t === 'sea') continue; g.fillStyle = o.t === 'goal' ? '#5b7bd5' : o.t === 'portal' ? '#b197fc' : C[o.t] || C.land; if (o.t === 'land' || o.t === 'ramp') g.globalAlpha = .75 + o.h * .12; g.beginPath(); g.arc(sx(o.x) * k, sy(o.x, o.y) * k, PPU * 1.15 * k, 0, 7); g.fill(); g.globalAlpha = 1; }
  mini.base = b;
}
function miniInit() {
  const cv = $('mini'); miniBase();
  const jump = e => { const r = cv.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width * MAPW, y = (e.clientY - r.top) / r.height * MAPH; if (scene) { scene.follow = false; scene.cameras.main.centerOn(x, y); } };
  cv.addEventListener('pointerdown', e => { e.stopPropagation(); jump(e); cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (e.buttons) jump(e); });
}
function miniDraw() {
  if (!mini.c || !S) return; const g = mini.c.getContext('2d'), k = mini.sc;
  g.drawImage(mini.base, 0, 0);
  g.fillStyle = '#c8a24a'; for (const w of S.walls) { const c = hxy(w.q, w.r); g.fillRect(sx(c.x) * k - 3, sy(c.x, c.y) * k - 3, 6, 6); }
  g.fillStyle = '#7048e8'; for (const t of S.towers) g.fillRect(sx(t.x) * k - 4, sy(t.x, t.y) * k - 4, 8, 8);
  for (let i = 0; i < (S.np || 1); i++) { const p = PORTALS[PORD[i]]; if (!p) continue; g.strokeStyle = '#d0a0ff'; g.lineWidth = 3; g.beginPath(); g.arc(sx(p.x) * k, sy(p.x, p.y) * k, 7, 0, 7); g.stroke(); }
  for (const e of S.enemies) { g.fillStyle = EN[e.ty].boss ? '#ff2d55' : '#e03131'; const r = EN[e.ty].boss ? 5 : 2.6; g.beginPath(); g.arc(sx(e.x) * k, sy(e.x, e.y) * k, r, 0, 7); g.fill(); }
  S.heroes.forEach((h, i) => { g.fillStyle = i === me ? '#ff7aa8' : '#ffffff'; g.strokeStyle = '#2b2238'; g.lineWidth = 2; g.beginPath(); g.arc(sx(h.x) * k, sy(h.x, h.y) * k, 5, 0, 7); g.fill(); g.stroke(); });
  const c = scene.cameras.main, wv = c.worldView; g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(wv.x * k, wv.y * k, wv.width * k, wv.height * k);
}

// ---------------- Phaser scene ----------------
let scene = null, GH = 640, GW = 480, RS = 1; // RS: canvas pixels per CSS pixel-ish → crisp text on retina
const HSC = 1.0 / 1.5, TSC = 1.3 / 1.5, MSC = 1.3 / 1.5;
const FONT = '"Zen Maru Gothic","M PLUS Rounded 1c","Hiragino Maru Gothic ProN",sans-serif';
const SPFX = {
  mike: [['meteor'], ['starhit'], ['rainbow', 'meteor'], ['hole', 'meteor'], ['nova', 'starhit']],
  shiro: [['icicle'], ['freeze'], ['bliz'], ['pillar'], ['zero', 'icicle']],
  momo: [['heal'], ['shield'], ['cheer'], ['petal'], ['angel', 'heal']],
  kuro: [['shuri'], ['poof'], ['thunder'], ['flame', 'fireboom'], ['bind', 'bind']],
  taro: [['spin'], ['warcry'], ['quake'], ['swordhit'], ['dslash', 'meteor']],
  shino: [['fireboom'], ['firepil'], ['bat'], ['inferno'], ['phoenix', 'fireboom']],
};
const HSHOT = { mike: ['fx_star_04', 0x63e6be, .32], shiro: ['fx_spark_04', 0x74c0fc, .3], momo: ['fx_star_01', 0xffd43b, .3], kuro: ['fx_spark_01', 0xb197fc, .26], taro: ['fx_slash_02', 0xffc078, .55], shino: ['fx_flame_02', 0xff7a2b, .34] };
const TSHOT = [['fx_spark_01', 0xffd8a8, .18], ['fx_circle_05', 0x343a40, .18], ['fx_circle_05', 0x5c3d2e, .26], ['fx_spark_06', 0xffe066, .12], ['fx_spark_04', 0x9fe8ff, .22], null, ['fx_flame_02', 0xff6b3d, .26], null, null, ['fx_star_06', 0xb197fc, .22]];
const P = (x, y) => [sx(x), sy(x, y)];
const IS_MOB = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
const MAXE = IS_MOB ? 240 : 380; // concurrent enemy cap (phones run out of memory beyond this)
const unP = (X, Y) => [((X - MAPW / 2) / PPU + MAP.cx) / 2, (((Y - MAPH / 2) / PPU - (MAP.cy || 0) * CS) / SN + MAP.cz) / 2];
const on3 = () => !!(window.W3D && W3D.vfx && !W3D.lost && U3() && U3().towersOK());

class Main extends Phaser.Scene {
  constructor() { super('main'); }
  preload() {
    this.load.on('progress', v => $('loadBar').style.width = (v * 100) + '%');
     this.load.image('town', 'town.webp' + V);
    this.load.spritesheet('towers', 'towers.webp' + V, { frameWidth: MF.towers.fw, frameHeight: MF.towers.fh });
    this.load.spritesheet('struct', 'struct.webp' + V, { frameWidth: MF.struct.fw, frameHeight: MF.struct.fh });
    for (const [k, v] of Object.entries(MF.heroes)) this.load.spritesheet('h_' + k, `h_${k}.webp${V}`, { frameWidth: v.fw, frameHeight: v.fh });
    for (const [k, v] of Object.entries(MF.monsters)) this.load.spritesheet('m_' + k, `m_${k}.webp${V}`, { frameWidth: v.fw, frameHeight: v.fh });
    for (const f of MF.fx) this.load.image('fx_' + f, `fx_${f}.webp${V}`);
    for (const [k, v] of Object.entries(MF.efx || {})) if (!IS_MOB || k === 'love') this.load.spritesheet('e_' + k, `e_${k}.webp${V}`, { frameWidth: v.fw, frameHeight: v.fw });
  }
  create() {
    scene = this; window.__shake = (ms, k) => { const c = this.cameras.main; if (!c.shakeEffect.isRunning || k > .008) c.shake(ms, k); };
    $('loading').classList.add('hide'); $('lobby').classList.remove('hide');
    for (const [k, v] of Object.entries(MF.heroes)) for (const [a, [s, n]] of Object.entries(v.anims))
      this.anims.create({ key: `h_${k}_${a}`, frames: this.anims.generateFrameNumbers('h_' + k, { start: s, end: s + n - 1 }), frameRate: a.startsWith('walk') ? 12 : a.startsWith('atk') ? 16 : 6, repeat: a.startsWith('atk') ? 0 : -1 });
    for (const [k, v] of Object.entries(MF.efx || {})) if (this.textures.exists('e_' + k)) this.anims.create({ key: 'E_' + k, frames: this.anims.generateFrameNumbers('e_' + k, { start: 0, end: v.n - 1 }), frameRate: Math.max(10, Math.min(24, v.n / Math.max(.45, v.dur))), repeat: 0 });
    for (const [k, v] of Object.entries(MF.monsters)) for (const [a, [s, n]] of Object.entries(v.anims))
      this.anims.create({ key: `m_${k}_${a}`, frames: this.anims.generateFrameNumbers('m_' + k, { start: s, end: s + n - 1 }), frameRate: 9, repeat: -1 });
    this.cameras.main.setBounds(-MAPW * .25, -MAPH * .3, MAPW * 1.5, MAPH * 1.6);
    w3dReady.then(() => { W3D.init($('map')); W3D.resize($('map')); });
    this.selG = this.add.graphics().setDepth(1); this.aimG = this.add.graphics().setDepth(4100); this.bmG = this.add.graphics().setDepth(1); this.bmSig = '';
    this.shadowG = this.add.graphics().setDepth(2);
    this.barG = this.add.graphics().setDepth(5000);
    this.zoneG = this.add.graphics().setDepth(3).setBlendMode(this.BL);
    this.shieldG = this.add.graphics().setDepth(4000);
    this.towers = new Map(); this.walls = new Map(); this.traps = new Map(); this.enemies = new Map(); this.heroSpr = []; this.cloneSpr = []; this.portalSpr = [];
    this.follow = true; this.hudT = 0; this.netT = 0; this.posT = 0; this.dmgN = 0;
    // input: drag to pan, pinch / wheel to zoom, tap to build
    this.input.addPointer(2);
    let down = null, pinch = null;
    const cam = this.cameras.main;
    this.input.on('pointerdown', p => {
      const ps = this.input.manager.pointers.filter(q => q.isDown);
      if (ps.length >= 2) { pinch = { d: Phaser.Math.Distance.Between(ps[0].x, ps[0].y, ps[1].x, ps[1].y), z: this.lz }; down = null; return; }
      down = { x: p.x, y: p.y, sx: cam.scrollX, sy: cam.scrollY, moved: false };
    });
    this.input.on('pointermove', p => {
      const ps = this.input.manager.pointers.filter(q => q.isDown);
      if (pinch && ps.length >= 2) { const d = Phaser.Math.Distance.Between(ps[0].x, ps[0].y, ps[1].x, ps[1].y); this.setZoom(pinch.z * d / pinch.d); return; }
      if (!down || !p.isDown) return; const dx = p.x - down.x, dy = p.y - down.y; if (Math.hypot(dx, dy) > 10 * RS) down.moved = true; if (down.moved) { this.follow = false; cam.setScroll(down.sx - dx / cam.zoom, down.sy - dy / cam.zoom); }
    });
    this.input.on('pointerup', p => { if (pinch) { if (!this.input.manager.pointers.some(q => q.isDown)) pinch = null; return; } if (down && !down.moved) onMapTap(p.worldX, p.worldY); down = null; });
    this.input.on('wheel', (p, o, dx, dy) => this.setZoom(this.lz * (dy > 0 ? .9 : 1.1)));
    this.input.on('pointermove', p => { if (p.pointerType === 'mouse' || p.wasTouch === false) { MOUSE.wx = p.worldX; MOUSE.wy = p.worldY; MOUSE.t = performance.now(); } }); // v107 PC: spells aim at the mouse
    window.addEventListener('resize', () => setTimeout(() => this.layout(), 60));
    this.lz = .8; this.cameras.main.setZoom(.8 * RS);
    this.layout();
    miniInit();
    const hp = $('heroRow'); hp.innerHTML = HKEYS.map(k => `<img src="p_${k}.webp${V}">`).join('');
  }
  onStage() {
    this.cameras.main.setBounds(-MAPW * .25, -MAPH * .3, MAPW * 1.5, MAPH * 1.6); this.setZoom(this.lz); miniBase(); this.portalN = -1;
  }
  setZoom(z) { const c = this.cameras.main, mn = Math.max(GW / MAPW / 1.5 / RS, GH / MAPH / 1.6 / RS, .3); this.lz = Math.max(mn, Math.min(2.2, z)); c.setZoom(this.lz * RS); }
  layout() {
    const el = $('map'), w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
    const base = Math.max(420, Math.min(1100, w * 1.08)), dpr = Math.min(window.devicePixelRatio || 1, /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) ? 1.75 : 2);
    RS = Math.max(1, Math.min(2.2, w * dpr / base, 2000 / base)); GW = Math.round(base * RS);
    GH = Math.round(GW * h / w);
    this.scale.setGameSize(GW, GH); this.cameras.main.setSize(GW, GH); this.scale.refresh(); this.setZoom(this.lz || .8); if (window.W3D) W3D.resize(el);
  }
  resetWorld() {
    if (U3()) { U3().monsterClear(); U3().towersClear(); U3().troopsClear && U3().troopsClear(); }
    for (const m of [this.towers, this.walls, this.traps]) { for (const v of m.values()) (v.parts || [v]).forEach(s => s.destroy()); m.clear(); }
    for (const v of this.enemies.values()) v.destroy(); this.enemies.clear();
    for (const v of this.heroSpr) v.c.destroy(); this.heroSpr = [];
    for (const v of this.cloneSpr) v.destroy(); this.cloneSpr = [];
    this.portalN = -1; overKey = '';
  }
  hexPoly(o, inset = 0) {
    const pts = [], h = o.t === 'ramp' ? (o.h + .5) * LH() : o.h * LH(), R = .577 - inset;
    for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3, x = o.x + Math.cos(a) * R, y = o.y + Math.sin(a) * R; pts.push({ x: sx(x), y: sy(x, y, h) }); }
    return pts;
  }
  select(s, r) {
    const g = this.selG; g.clear(); if (!s) return;
    const o = HEX.get(hk(s.q, s.r)); if (!o) return;
    const X = sx(o.x), Y = sy(o.x, o.y);
    if (r) { g.fillStyle(0xffffff, .16).fillEllipse(X, Y, r * CW * 2, r * CH * 2); g.lineStyle(2, 0xffe6a0, .9).strokeEllipse(X, Y, r * CW * 2, r * CH * 2); }
    const pts = this.hexPoly(o, .03);
    g.fillStyle(0xffe08a, .28).fillPoints(pts, true);
    g.lineStyle(5, 0x2b2238, .9).strokePoints(pts, true); g.lineStyle(3, 0xffd36b, 1).strokePoints(pts, true);
  }
  pathOf(o) { const pts = []; let n = 0; while (o && n < 80) { pts.push(o); const d = FLOW.get(o.k); if (!d) break; let best = null, bd = d; for (const m of o.nb) { if (!canmove(o, m)) continue; const v = FLOW.get(m.k); if (v !== undefined && v < bd) { bd = v; best = m; } } o = best; n++; } return pts; }
  drawPaths(time) {
    const g = this.pathG || (this.pathG = this.add.graphics().setDepth(2.5)); g.clear();
    const r3 = window.W3D && W3D.setRoutes && !W3D.lost && U3() && U3().towersOK();
    if (!S || (S.status !== 'build' && !r3)) { if (r3) W3D.setRoutes([], 0); return; }
    const bld = S.status === 'build', n = bld ? PORTN(S.wave + 1) : (S.np || 1), ph = (time / 400) % 1;
    if (r3) W3D.setRoutes(!bld ? [] : Array.from({ length: n }, (_, i) => PORTALS[PORD[i]]).filter(Boolean).map(p => this.pathOf(p).map(o => [o.x, o.y, o.t === 'ramp' ? (o.h + .5) * LH() : Math.max(0, o.h * LH())])), bld ? .6 : 0);
    if (!bld) return;
    for (let i = 0; i < n; i++) {
      const p = PORTALS[PORD[i]]; if (!p) continue;
      const po = this.pathOf(p), pts = po.map(o => { const h = o.t === 'ramp' ? (o.h + .5) * LH() : o.h * LH(); return [sx(o.x), sy(o.x, o.y, h)]; });
      if (!r3) for (let k = 1; k < pts.length; k++) {
        const [a, b] = pts[k - 1], [c, d] = pts[k], oc = OCC.get(po[k].k);
        for (let t = ph * .5; t < 1; t += .5) { const x = a + (c - a) * t, y = b + (d - b) * t; g.fillStyle(0x2b2238, .6).fillCircle(x, y + 1.5, 5.2); g.fillStyle(oc && oc.k !== 'p' ? 0xff6b6b : 0xffe08a, .95).fillCircle(x, y, 4); }
      }
      const [x0, y0] = P(p.x, p.y), [x1, y1] = P(0, 0); // flyer line
      g.lineStyle(2, 0xd0a0ff, .35); for (let t = ph * .08; t < 1; t += .08) { const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t - 30 * Math.sin(Math.PI * t); g.fillStyle(0xe5ccff, .5).fillCircle(x, y, 2); }
    }
  }
  // ---------- sync visuals ----------
  syncTowers() {
    const seen = new Set(), bg = this.barG, U = U3(), now = this.time.now;
    const ok3 = U && U.syncTowers(S.towers.map(t => { const s = this.towers.get(t.id); return { id: t.id, t: t.t, lv: t.lv, br: t.br, x: t.x, y: t.y, hit: s && now < (s.hitT || 0) }; }), this.game.loop.delta / 1000);
    for (const tw of S.towers) {
      seen.add(tw.id);
      let s = this.towers.get(tw.id); const look = lookOf(tw), X = sx(tw.x), Y = sy(tw.x, tw.y);
      if (!s) {
        s = this.add.image(X, Y, 'towers', (tw.t > 9 ? 8 : tw.t) * 5 + look).setOrigin(...MF.towers.origin).setScale(0).setDepth(Y);
        s.look = look; this.towers.set(tw.id, s); this.tweens.add({ targets: s, scale: TSC, duration: 320, ease: 'Back.Out' });
      }
      if (s.look !== look) { s.look = look; s.setFrame((tw.t > 9 ? 8 : tw.t) * 5 + look); s.setScale(TSC * 1.25); this.tweens.add({ targets: s, scale: TSC, duration: 380, ease: 'Back.Out' }); this.burst(s.x, s.y - 20, 'fx_star_04', 0xffe066, 16, 140); }
      s.setVisible(!ok3);
      if (tw.hp < tw.max) { if (s.lhp !== undefined && tw.hp < s.lhp - 1) s.hitT = this.time.now + 90; s.lhp = tw.hp; this.bar(X, ok3 ? sy(tw.x, tw.y, hAt(tw.x, tw.y) + U.towerTop(tw.id) + .5) : Y - 150, 44, tw.hp / tw.max, 0x74c0fc); }
      s.setTint(this.time.now < (s.hitT || 0) ? 0xff9999 : S.buffT > 0 ? 0xfff0b0 : 0xffffff);
    }
    for (const [id, s] of this.towers) if (!seen.has(id)) { this.tweens.add({ targets: s, scale: 0, alpha: 0, duration: 200, onComplete: () => s.destroy() }); this.towers.delete(id); }
  }
  syncTroops(dt) {
    const U = U3(); if (!U || !U.syncTroops || !on3()) return;
    const tr = S.troops || [];
    U.syncTroops(tr, (S.flags || []).map(f => ({ id: f.id, x: f.x, y: f.y, mine: f.p === me, sel: flagSel === f.id || flagMode === f.id })), dt);
    for (const t of tr) if (t.hp < t.max) this.bar(sx(t.x), sy(t.x, t.y, hAt(t.x, t.y) + 1.25), 22, t.hp / t.max, 0x69db7c);
    if (U.syncSpace) U.syncSpace(S.towers.filter(t => t.t === 15).map(t => ({ id: t.id, x: t.x, y: t.y, r: 3.6, n: t.lv < 4 ? t.lv : t.br ? 1 : 4, big: t.lv === 4 && t.br ? 1 : 0 })), S.enemies.filter(e => e.hp > 0), dt); // 🚀
  }
  bar(X, Y, w, f, col) { const g = this.barG; g.fillStyle(0x2b2238, 1).fillRoundedRect(X - w / 2 - 2, Y - 2, w + 4, 8, 4); g.fillStyle(f > .5 ? col : f > .25 ? 0xfcc419 : 0xff6b6b, 1).fillRoundedRect(X - w / 2, Y, Math.max(3, w * Math.max(0, f)), 4, 2); }
  syncWalls() {
    const seen = new Set(), st = MF.struct, sc = 1 / st.ss, oy = st.oy, wk = new Set(S.walls.map(w => hk(w.q, w.r))), U = U3(), now = this.time.now;
    const ok3 = !!(U && U.syncWalls && U.towersOK() && U.syncWalls(S.walls.map(w => { const v = this.walls.get(w.id); return { id: w.id, lv: w.lv, x: hxy(w.q, w.r).x, y: hxy(w.q, w.r).y, hp: w.hp / w.max, hit: !!(v && v.lhp !== undefined && w.hp < v.lhp - 1), dirs: NB.filter(([dq, dr]) => wk.has(hk(w.q + dq, w.r + dr))).map(([dq, dr]) => Math.atan2(dr * S3 / 2, dq + dr / 2)), g: w.g, open: w.g ? (S.heroes.some(h => !h.dn && Math.hypot(h.x - hxy(w.q, w.r).x, h.y - hxy(w.q, w.r).y) < 1.5) || (S.troops || []).some(t => Math.hypot(t.x - hxy(w.q, w.r).x, t.y - hxy(w.q, w.r).y) < 1.3)) : 0 }; }), this.game.loop.delta / 1000));
    for (const w of S.walls) {
      seen.add(w.id);
      const c = hxy(w.q, w.r), X = sx(c.x), Y = sy(c.x, c.y), mask = NB.map(([dq, dr]) => wk.has(hk(w.q + dq, w.r + dr)) ? 1 : 0).join('');
      let v = this.walls.get(w.id);
      if (v && (v.lv !== w.lv || v.mask !== mask || v.d3 !== ok3)) { v.parts.forEach(s => s.destroy()); v = null; }
      if (!v) {
        const parts = [this.add.image(X, Y, 'struct', 18 + w.lv - 1).setOrigin(.5, oy).setScale(sc).setDepth(5)];
        NB.forEach(([dq, dr], e) => { if (mask[e] === '1') return; const ex = c.x + .5 * (dq + dr / 2) * .9, ey = c.y + .5 * dr * S3 / 2 * .9; parts.push(this.add.image(X, Y, 'struct', (w.lv - 1) * 6 + e).setOrigin(.5, oy).setScale(sc).setDepth(sy(ex, ey) + 2)); });
        if (ok3) parts.forEach(p => p.setVisible(false));
        v = { parts, lv: w.lv, mask, d3: ok3 }; this.walls.set(w.id, v);
        for (const s of parts) { s.y -= 14; s.alpha = 0; this.tweens.add({ targets: s, y: s.y + 14, alpha: 1, duration: 260, ease: 'Bounce.Out' }); }
      }
      if (w.hp < w.max) { if (v.lhp !== undefined && w.hp < v.lhp - 1) { v.hitT = this.time.now + 90; if (Math.random() < .25) this.burst(X + rnd(20) - 10, Y - 14, 'fx_smoke_04', 0xc9b28f, 2, 40, 400, .16); } v.lhp = w.hp; this.bar(X, ok3 ? sy(c.x, c.y, hAt(c.x, c.y) + 2) : Y - 56, 40, w.hp / w.max, 0xd9a441); }
      const t = this.time.now < (v.hitT || 0) ? 0xffaaaa : 0xffffff; for (const s of v.parts) s.setTint(t);
    }
    for (const [id, v] of this.walls) if (!seen.has(id)) { v.parts.forEach(s => this.tweens.add({ targets: s, alpha: 0, y: s.y + 8, duration: 220, onComplete: () => s.destroy() })); this.walls.delete(id); }
  }
  syncTraps() {
    const seen = new Set(), st = MF.struct;
    for (const p of S.traps) {
      seen.add(p.id);
      let s = this.traps.get(p.id);
      if (!s) { const c = hxy(p.q, p.r); s = this.add.image(sx(c.x), sy(c.x, c.y), 'struct', 21 + p.t).setOrigin(.5, st.oy).setScale(0).setDepth(4); this.traps.set(p.id, s); this.tweens.add({ targets: s, scale: 1 / st.ss, duration: 260, ease: 'Back.Out' }); }
      s.setTint(p.lv >= 3 ? 0xffe9a8 : p.lv === 2 ? 0xfff6dd : 0xffffff);
    }
    for (const [id, s] of this.traps) if (!seen.has(id)) { s.destroy(); this.traps.delete(id); }
  }
  syncShipsN(dt) {
    const U = U3(); if (!U || !U.syncShips || !S) return;
    if (!this.crowdPre) { this.crowdPre = 1; U.preloadMonsters(['sk_minion']); }
    const bld = S.status === 'build', n = bld ? PORTN(S.wave + 1) : (S.np || 1), w = bld ? S.wave + 1 : S.wave;
    const kind = w % 10 === 0 ? 'ship-ghost' : w >= 12 ? 'ship-pirate-large' : 'ship-pirate-medium', L = [];
    for (let i = 0; i < n; i++) { const p = PORTALS[PORD[i]]; if (p) L.push({ i, x: p.x, y: p.y, kind }); }
    U.syncShips(L, Math.min(dt, .1));
  }
  syncPortals() {
    const n = S.status === 'build' ? PORTN(S.wave + 1) : (S.np || 1); if (n === this.portalN) return; this.portalN = n;
    for (const v of this.portalSpr) v.forEach(s => s.destroy()); this.portalSpr = [];
    for (let i = 0; i < n; i++) {
      const p = PORTALS[PORD[i]]; if (!p) continue; const X = sx(p.x), Y = sy(p.x, p.y);
      const a = this.add.image(X, Y, 'fx_magic_02').setTint(0xc77dff).setBlendMode(Phaser.BlendModes.ADD).setScale(1.6, 1.22).setDepth(3).setAlpha(.95);
      const b = this.add.image(X, Y - 46, 'fx_twirl_01').setTint(0xa855f7).setBlendMode(Phaser.BlendModes.ADD).setScale(1.1, 1.4).setDepth(6);
      const c = this.add.image(X, Y - 50, 'fx_light_01').setTint(0xe0b0ff).setBlendMode(Phaser.BlendModes.ADD).setScale(1.4, 2).setDepth(6).setAlpha(.7);
      const d = this.add.particles(X, Y - 10, 'fx_spark_04', { x: { min: -40, max: 40 }, speedY: { min: -110, max: -40 }, lifespan: 900, scale: { start: .12, end: 0 }, alpha: { start: 1, end: 0 }, tint: [0xd0a0ff, 0xffffff], blendMode: Phaser.BlendModes.ADD, frequency: 90 }).setDepth(6);
      this.tweens.add({ targets: a, angle: 360, duration: 6000, repeat: -1 });
      this.tweens.add({ targets: b, angle: -360, duration: 2200, repeat: -1 });
      this.tweens.add({ targets: c, alpha: .2, scale: .65, duration: 900, yoyo: true, repeat: -1 });
      a.setAlpha(.5).setScale(1.1, .85); b.setVisible(false); c.setVisible(false); // ships now mark the landing; keep a soft beach ring
      this.portalSpr.push([a, b, c, d]);
    }
  }
  syncEnemies(dt) {
    const seen = new Set(), g = this.barG, sg = this.shadowG, now = this.time.now, U = U3(), L3 = []; sg.clear();
    for (const e of S.enemies) {
      if (role === 'guest') { e.x += e.vx * dt; e.y += e.vy * dt; e.px += (e.x - e.px) * Math.min(1, dt * 10); e.py += (e.y - e.py) * Math.min(1, dt * 10); } else { e.px = e.x; e.py = e.y; }
      seen.add(e.id);
      const M = MF.monsters[SPRT(e.ty)], E = EN[e.ty];
      if (E.horde && !(U && U.monReady(e.ty))) { if (U) U.preloadMonsters([e.ty]); continue; } // never draw hordes as 2D blobs
      if (E.horde && U && U.monReady(e.ty)) { // fast path: GPU crowd, no 2D sprite
        const o = this.enemies.get(e.id); if (o) { o.destroy(); this.enemies.delete(e.id); }
        const hz = this.hz || (this.hz = new Map()); let z = hz.get(e.id); if (!z) hz.set(e.id, z = { lh: e.hp, ft: 0 }); if (e.hp < z.lh - .5) z.ft = now + 70; z.lh = e.hp; z.seen = now;
        L3.push({ id: e.id, ty: e.ty, x: e.px, y: e.py, vx: e.vx, vy: e.vy, at: e.at, elite: e.af & 32, stun: e.stunT, slow: e.slowT, burn: e.burnT, lift: e.liftT > 0, pet: e.petT > 0, hit: now < z.ft });
        if (e.hp < e.max) { const X = sx(e.px), by = sy(e.px, e.py, hAt(e.px, e.py) + (U.MON_H[e.ty] || 1) * (e.af & 32 ? 1.8 : 1) + .2), f = Math.max(0, e.hp / e.max); g.fillStyle(0x2b2238, .85).fillRect(X - 9, by - 1, 18, 4); g.fillStyle(f > .5 ? 0x5fd38d : f > .25 ? 0xfcc419 : 0xff6b6b, 1).fillRect(X - 8, by, 16 * f, 2); }
        continue;
      }
      let s = this.enemies.get(e.id);
      if (!s) { s = this.add.sprite(0, 0, 'm_' + SPRT(e.ty)).setOrigin(M.origin[0], M.origin[1]).setScale(1 / 1.5).setAlpha(0); s.fading = 1; this.enemies.set(e.id, s); this.tweens.add({ targets: s, alpha: 1, duration: 300, onComplete: () => s.fading = 0 }); }
      const svx = e.vx, svy = e.vy * SN; let dir = s.dir || 'down';
      if (Math.abs(svx) + Math.abs(svy) > .05) { dir = Math.abs(svx) > Math.abs(svy) * .8 ? 'right' : svy < 0 ? 'up' : 'down'; s.flip = svx < 0; }
      s.dir = dir;
      const key = `m_${SPRT(e.ty)}_walk_${dir}`; if (s.anims.currentAnim?.key !== key) s.play(key, true);
      s.setFlipX(!!s.flip);
      s.anims.timeScale = e.stunT ? 0 : e.slowT ? .5 : 1;
      const gh = E.fly ? Math.max(0, hAt(e.px, e.py)) : hAt(e.px, e.py);
      let X = sx(e.px), Y = sy(e.px, e.py, gh);
      const is3 = U && U.monReady(e.ty); if (U && !is3) U.preloadMonsters([e.ty]);
      s.setVisible(!is3);
      const h3 = is3 ? (U.MON_H[e.ty] || 1.2) * (e.af & 32 ? 1.8 : 1) + (E.fly ? .8 : 0) : 0;
      if (is3) L3.push({ id: e.id, ty: e.ty, rage: e.rage, x: e.px, y: e.py, vx: e.vx, vy: e.vy, at: e.at, fly: E.fly, elite: e.af & 32, stun: e.stunT, slow: e.slowT, burn: e.burnT, lift: e.liftT > 0, pet: e.petT > 0, hit: now < (s.flashT || 0) });
      const fy = M.fly ? -16 + Math.sin(now / 250 + e.id) * 3 : 0;
      let bx = 0; if (e.at) { const ph = (now / 140 + e.id) % 2; bx = ph < .5 ? ph * 8 : 0; if (ph < .1 && Math.random() < .3) this.burst(X + (s.flip ? -12 : 12), Y - 16, 'fx_spark_01', 0xffe0a0, 2, 60, 250, .12); }
      s.setPosition(X + (s.flip ? -bx : bx), Y + fy).setDepth(Y);
      if (s.lastHp !== undefined && e.hp < s.lastHp - .5) { s.flashT = now + 70; s.dmgAcc = (s.dmgAcc || 0) + (s.lastHp - e.hp); }
      s.lastHp = e.hp;
      if (s.dmgAcc > 0 && now - (s.dmgT || 0) > 260) { s.dmgT = now; if (this.dmgN < 28 && this.cameras.main.worldView.contains(s.x, s.y)) { const big = s.dmgAcc > 150; const t = this.ptext(s.x + rnd(16) - 8, is3 ? sy(e.px, e.py, gh + h3) : s.y - M.fh * MSC * .55, Math.round(s.dmgAcc) + '', big ? 15 : 11, big ? '#ffd43b' : '#ffffff', 4, 9400); if (t) this.tweens.add({ targets: t, y: t.y - 26, alpha: 0, duration: 650, onComplete: () => this.pfree(t) }); } s.dmgAcc = 0; }
      s.setScale((e.af & 32 ? 1.35 : 1) * MSC);
      s.setTint(now < (s.flashT || 0) ? 0xffffff : e.stunT ? 0x99c9ff : e.burnT ? 0xffb38a : e.slowT ? 0xb8e6ff : e.af & 32 ? 0xffe8a0 : 0xffffff);
      if (now < (s.flashT || 0)) s.setAlpha(.6); else if (s.alpha < 1 && !s.fading) s.setAlpha(1);
      if (e.burnT && now - (s.fireT || 0) > 220) { s.fireT = now; this.burst(X + rnd(12) - 6, Y - 10, 'fx_flame_02', 0xff7b3d, 2, 40, 400, .16); }
      const R = M.fw * MSC * .32;
      sg.fillStyle(0x1d1630, M.fly ? .15 : .25).fillEllipse(X, Y + 2, R * 1.8, R * .7);
      const bw = Math.max(24, E.boss === 2 ? 70 : E.boss ? 44 : 28), by = is3 ? sy(e.px, e.py, gh + h3 + .25) : Y + fy - M.fh * MSC * M.origin[1] + 6;
      if (e.hp < e.max || E.boss) { g.fillStyle(0x2b2238, 1).fillRoundedRect(X - bw / 2 - 2, by - 2, bw + 4, 8, 4); const f = Math.max(0, e.hp / e.max); g.fillStyle(f > .5 ? 0x5fd38d : f > .25 ? 0xfcc419 : 0xff6b6b, 1).fillRoundedRect(X - bw / 2, by, Math.max(3, bw * f), 4, 2); }
      if (e.sh) { g.lineStyle(2.5, 0x74c0fc, .9).strokeCircle(X, Y + fy - M.fh * MSC * M.origin[1] * .5, R * 1.25); g.fillStyle(0xa5d8ff, .18).fillCircle(X, Y + fy - M.fh * MSC * M.origin[1] * .5, R * 1.25); }
      if (e.af & 16) { sg.lineStyle(2, 0x69db7c, .8).strokeEllipse(X, Y + 2, R * 2.6, R * 1.1); }
      if (e.af & 32) { sg.fillStyle(0xffd43b, .35).fillEllipse(X, Y + 2, R * 2.8, R * 1.2); }
      if (e.af & 64) { sg.fillStyle(0xffffff, .5).fillTriangle(X - R, Y, X - R * 1.8, Y - 4, X - R * 1.8, Y + 4); }
      if (e.stunT) for (let k = 0; k < 3; k++) { const a = now / 280 + k * 2.1; g.fillStyle(0xffe066, 1).fillCircle(X + Math.cos(a) * 12, by - 6 + Math.sin(a) * 3, 2.6); }
    }
    for (const [id, s] of this.enemies) if (!seen.has(id)) { s.destroy(); this.enemies.delete(id); }
    if (this.hz && this.hz.size > S.enemies.length + 50) for (const [id, z] of this.hz) if (!seen.has(id)) this.hz.delete(id);
    if (U) U.syncMonsters(L3, Math.min(dt, .1));
    { const bb = document.getElementById('bossbar'), be = S.enemies.find(e => EN[e.ty].bk && e.hp > 0); if (bb) { if (be) { if (bb.style.display !== 'block') bb.style.display = 'block'; const n = BKN[EN[be.ty].bk] + (be.rage ? ' 😡' : ''); if (bb.dataset.n !== n) { bb.dataset.n = n; bb.querySelector('.bn').textContent = n; } bb.querySelector('.bf').style.width = (100 * Math.max(0, be.hp / be.max)).toFixed(1) + '%'; bb.querySelector('.bs').style.width = (be.sh > 0 ? Math.min(100, 100 * be.sh / be.max) : 0).toFixed(1) + '%'; } else if (bb.style.display !== 'none') bb.style.display = 'none'; } } // v101 boss HP bar
    this.edgeArrows();
  }
  edgeArrows() {
    // arrows at screen edge pointing to off-screen enemies (grouped by portal direction)
    const g = this.arrowG || (this.arrowG = this.add.graphics().setDepth(9600)); g.clear();
    if (!S || S.status !== 'wave') return;
    const c = this.cameras.main, wv = c.worldView, cxw = wv.centerX, cyw = wv.centerY, bins = new Map();
    for (const e of S.enemies) {
      const X = sx(e.px ?? e.x), Y = sy(e.px ?? e.x, e.py ?? e.y); if (wv.contains(X, Y)) continue;
      const a = Math.atan2(Y - cyw, X - cxw), b = Math.round(a / (Math.PI / 8)); const o = bins.get(b) || { a: 0, n: 0, boss: 0 }; o.a += a; o.n++; o.boss |= EN[e.ty].boss ? 1 : 0; bins.set(b, o);
    }
    for (const o of bins.values()) {
      const z = c.zoom, a = o.a / o.n, ux = Math.cos(a), uy = Math.sin(a), hw = wv.width / 2 - 24 * RS / z, hh = wv.height / 2 - 24 * RS / z, k = Math.min(hw / Math.abs(ux || 1e-6), hh / Math.abs(uy || 1e-6));
      const X = cxw + ux * k, Y = cyw + uy * k, s = (11 + Math.min(8, o.n)) / z, col = o.boss ? 0xff2d55 : 0xff6b6b;
      const pts = [{ x: X + ux * s, y: Y + uy * s }, { x: X - uy * s * .7 - ux * s * .4, y: Y + ux * s * .7 - uy * s * .4 }, { x: X + uy * s * .7 - ux * s * .4, y: Y - ux * s * .7 - uy * s * .4 }];
      g.fillStyle(0x2b2238, .85).fillCircle(X - ux * 6 / z, Y - uy * 6 / z, s * .9); g.fillStyle(col, .95).fillPoints(pts, true); g.lineStyle(2, 0xffffff, .9).strokePoints(pts, true);
    }
  }
  heroSprite(i, k) {
    let v = this.heroSpr[i];
    if (!v || v.k !== k) {
      if (v) v.c.destroy();
      const M = MF.heroes[k], spr = this.add.sprite(0, 0, 'h_' + k).setOrigin(M.origin[0], M.origin[1]).setScale(HSC);
      const ring = this.add.image(0, 0, 'fx_circle_03').setScale(.28, .12).setTint(i === me ? 0xff7aa8 : 0x9b7bff).setAlpha(.9).setVisible(false); // v94: the spinning ring under every hero is hidden (user)
      const tag = this.add.text(0, 0, '', { fontFamily: FONT, fontSize: '12px', fontStyle: '900', color: '#fff', stroke: '#2b2238', strokeThickness: 4, resolution: 3 }).setOrigin(.5, 1);
      const c = this.add.container(0, 0, [ring, spr, tag]);
      v = this.heroSpr[i] = { k, c, spr, ring, tag }; tag.y = -M.fh * HSC * M.origin[1] + 8;
    }
    return v;
  }
  syncHeroes(dt) {
    const now = this.time.now, H3 = [];
    S.heroes.forEach((h, i) => {
      const v = this.heroSprite(i, h.k);
      let x = h.x, y = h.y;
      if (i !== me) { h.vx = (h.vx ?? x) + (x - (h.vx ?? x)) * Math.min(1, dt * 10); h.vy = (h.vy ?? y) + (y - (h.vy ?? y)) * Math.min(1, dt * 10); x = h.vx; y = h.vy; }
      const X = sx(x), Y = sy(x, y);
      v.c.setPosition(X, Y).setDepth(Y + 1);
      const moving = i === me ? (JOY.on && Math.hypot(JOY.x, JOY.y) > .2) : h.a === 1;
      const atk = h.atkT > 0;
      const anim = `h_${h.k}_${atk ? 'atk' : moving ? 'walk' : 'idle'}_${h.f || 'down'}`;
      if (v.spr.anims.currentAnim?.key !== anim && !(v.spr.anims.currentAnim?.key?.includes('_atk_') && v.spr.anims.isPlaying && atk)) v.spr.play(anim, true);
      v.spr.setFlipX(!!h.fl);
      v.ring.rotation = now / 600;
      v.tag.setText(`${HEROES[h.k].e}Lv${h.lv}`);
      H3.push({ id: i, k: h.k, x, y, f: h.f, fl: h.fl, atk: h.atkT, spell: h.atkT > .4, moving: moving && !h.dn, cheer: S.status === 'win', mine: i === me, dn: h.dn });
      if (h.hp !== undefined && !h.dn && h.hp < heroMax(h) - 1) this.bar(X, sy(x, y, hAt(x, y) + 2.1), 36, h.hp / heroMax(h), 0x5fd38d);
      if (h.dn) { const g = this.barG, R0 = 22, Yc = sy(x, y, hAt(x, y) + 1.2); g.lineStyle(6, 0x2b2238, .85).strokeCircle(X, Yc, R0); g.lineStyle(4, 0xff6fae, 1).beginPath().arc(X, Yc, R0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (h.rv || 0)).strokePath(); }
      v.ghy = sy(x, y, Math.max(0, hAt(x, y)) + 1.45) - Y;
    });
    S.clones.forEach((c, i) => H3.push({ id: 100 + i, k: c.k, x: c.x, y: c.y, f: c.f, fl: c.fl, atk: c.atkT, ghost: 1 }));
    const ok3 = !!(U3() && U3().syncHeroes && U3().syncHeroes(H3, dt));
    S.heroes.forEach((h, i) => { const v = this.heroSpr[i]; if (!v) return; v.spr.setVisible(!ok3); if (ok3) v.tag.y = v.ghy; else v.tag.y = -MF.heroes[h.k].fh * HSC * MF.heroes[h.k].origin[1] + 8; });
    while (this.cloneSpr.length > S.clones.length) this.cloneSpr.pop().destroy();
    S.clones.forEach((c, i) => {
      let s = this.cloneSpr[i];
      if (!s || s.k !== c.k) { if (s) s.destroy(); const M = MF.heroes[c.k]; s = this.cloneSpr[i] = this.add.sprite(0, 0, 'h_' + c.k).setOrigin(M.origin[0], M.origin[1]).setScale(HSC).setTint(0x6a4cff).setAlpha(.65); s.k = c.k; }
      const [X, Y] = P(c.x, c.y); s.setPosition(X, Y).setDepth(Y); s.setVisible(!(U3() && U3().heroReady && U3().heroReady()));
      const anim = `h_${c.k}_${c.atkT > 0 ? 'atk' : 'idle'}_${c.f || 'down'}`; if (s.anims.currentAnim?.key !== anim) s.play(anim, true); s.setFlipX(!!c.fl);
    });
  }
  // ---------- effects helpers ----------
  get BL() { return this.time.now < (this.addUntil || 0) ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL; }
  dim(ms = 900, a = .42) { if (!this.dimR) this.dimR = this.add.rectangle(0, 0, 10, 10, 0x140a28, 1).setOrigin(0).setDepth(2500).setAlpha(0); { const wv = this.cameras.main.worldView; this.dimR.setSize(wv.width * 3, wv.height * 3).setPosition(wv.x - wv.width, wv.y - wv.height); } this.tweens.killTweensOf(this.dimR); this.dimR.setAlpha(a); this.tweens.add({ targets: this.dimR, alpha: 0, delay: ms * .6, duration: ms * .4 }); this.addUntil = this.time.now + ms + 600; }
  burst(x, y, tex, tint, n = 14, speed = 120, life = 500, scale = .25) {
    if (this.m2) return; if (on3()) { const [lx, ly] = unP(x, y + 20); W3D.vfx(/smoke/.test(tex) ? 'puff' : 'sparks', { x: lx, y: ly, col: tint, n: Math.max(2, Math.min(14, Math.round(n * .5))), size: /smoke/.test(tex) ? .18 : .08, spd: speed / 50 }); return; }
    const em = this.add.particles(0, 0, tex, { speed: { min: speed * .3, max: speed }, angle: { min: 0, max: 360 }, scale: { start: scale, end: 0 }, alpha: { start: 1, end: 0 }, lifespan: life, blendMode: this.BL, tint, emitting: false, rotate: { min: 0, max: 360 } }).setDepth(6000);
    em.explode(n, x, y); this.time.delayedCall(life + 100, () => em.destroy());
  }
  rune(x, y, r, tint, dur = 700, tex = 'fx_magic_02') {
    if (this.m2) return; if (on3()) { const [lx, ly] = unP(x, y); W3D.vfx('circle', { x: lx, y: ly, col: tint, r: r * .8, dur: dur / 1000 + .2 }); return; }
    const im = this.add.image(x, y, tex).setTint(tint).setBlendMode(this.BL).setDepth(3).setAlpha(0);
    const sx2 = r * CW * 2 / 128, sy2 = r * CH * 2 / 128; im.setScale(sx2 * .3, sy2 * .3);
    this.tweens.add({ targets: im, scaleX: sx2, scaleY: sy2, alpha: 1, angle: 120, duration: dur * .4, ease: 'Back.Out' });
    this.tweens.add({ targets: im, alpha: 0, angle: 240, delay: dur * .6, duration: dur * .4, onComplete: () => im.destroy() });
    return im;
  }
  shock(x, y, r, tint) {
    if (this.m2) return; if (on3()) { const [lx, ly] = unP(x, y); W3D.vfx('tring', { x: lx, y: ly, col: tint, r, life: .4 }); return; }
    const im = this.add.image(x, y, 'fx_circle_03').setTint(tint).setBlendMode(this.BL).setDepth(6000).setScale(.05);
    this.tweens.add({ targets: im, scaleX: r * CW * 2 / 128, scaleY: r * CH * 2 / 128, alpha: 0, duration: 450, ease: 'Cubic.Out', onComplete: () => im.destroy() });
  }
  flash(tint, a = .4, ms = 600) { return; const c = this.cameras.main, wv = c.worldView, r = this.add.rectangle(wv.centerX, wv.centerY, wv.width, wv.height, tint, a).setDepth(9000).setBlendMode(this.BL); this.tweens.add({ targets: r, alpha: 0, duration: ms, onComplete: () => r.destroy() }); }
  proj(x1, y1, x2, y2, tex, tint, sc, ms, onDone, spin = true, trail = false) {
    if (this.m2) { onDone && this.time.delayedCall(ms, onDone); return; }
    if (on3()) { const [a, b] = unP(x1, y1 + 24), [c, d] = unP(x2, y2 + 14); W3D.vfx('hproj', { x1: a, y1: b, x2: c, y2: d, col: tint, dur: ms / 1000, noHit: true }); onDone && this.time.delayedCall(ms, onDone); return; }
    const im = this.add.image(x1, y1, tex).setTint(tint).setScale(sc).setBlendMode(this.BL).setDepth(6000);
    im.rotation = Math.atan2(y2 - y1, x2 - x1);
    let em = null;
    if (trail) { em = this.add.particles(0, 0, tex, { follow: im, scale: { start: sc * .7, end: 0 }, alpha: { start: .8, end: 0 }, lifespan: 260, frequency: 30, blendMode: this.BL, tint }).setDepth(5999); }
    this.tweens.add({ targets: im, x: x2, y: y2, angle: spin ? im.angle + 540 : im.angle, duration: ms, ease: 'Linear', onComplete: () => { im.destroy(); if (em) { em.stop(); this.time.delayedCall(300, () => em.destroy()); } onDone && onDone(); } });
  }
  text(x, y, s, size = 16, col = '#fff', stroke = 6) { return this.add.text(x, y, s, { fontFamily: FONT, fontSize: size + 'px', fontStyle: '900', color: col, stroke: '#2b2238', strokeThickness: stroke, padding: { x: 4, y: 4 }, align: 'center', resolution: Math.min(3, Math.max(1.5, RS * 1.3)) }).setOrigin(.5); }
  // pooled texts: iOS Safari crashes when many short-lived canvases (one per Phaser Text) pile up, so reuse a fixed set
  ptext(x, y, str, size, col, stroke, depth) {
    const P = this.tpool || (this.tpool = []); let t = P.find(o => !o.busy);
    if (!t) { if (P.length >= 36) return null; t = this.text(0, 0, '', 12, '#fff', 4); P.push(t); }
    this.tweens.killTweensOf(t); t.busy = 1;
    if (t.cs !== size + col + stroke) { t.cs = size + col + stroke; t.setFontSize(size + 'px'); t.setColor(col); t.setStroke('#2b2238', stroke); }
    if (t.text !== str) t.setText(str);
    return t.setPosition(x, y).setDepth(depth).setAlpha(1).setScale(1).setVisible(true);
  }
  pfree(t) { t.busy = 0; t.setVisible(false); }
  floatText(x, y, s, c = '#fff', size = 15) { const t = this.ptext(x, y, s, size, c, 5, 9500); if (!t) return; t.setScale(.6); this.tweens.add({ targets: t, scale: 1, duration: 180, ease: 'Back.Out' }); this.tweens.add({ targets: t, y: y - 36, alpha: 0, delay: 400, duration: 800, onComplete: () => this.pfree(t) }); }
  efx(k, x, y, size, o = {}) {
    if (this.m2 && k !== 'love') return null;
    if (on3() && k !== 'love') { const [lx, ly] = unP(x, y + 10); const r = size / (CW * 2.6);
      if (/boom/.test(k)) W3D.vfx('boom', { x: lx, y: ly, r: Math.max(.5, Math.min(1.6, r)) });
      else if (/hit|arrow|^h_/.test(k)) W3D.vfx('hit', { x: lx, y: ly, col: 0xffffff });
      else if (k === 'lvup') W3D.vfx('sparks', { x: lx, y: ly, col: 0xffd43b, n: 14, spd: 3, up: 5 });
      else if (k === 'build') { W3D.vfx('puff', { x: lx, y: ly, col: 0xf3ead8, n: 7, size: .22, spd: 1.8, up: .8, y0: .3 }); W3D.vfx('tring', { x: lx, y: ly, col: 0xffe066, r: .9 }); }
      return null; }
    if (!MF.efx || !MF.efx[k] || !this.textures.exists('e_' + k)) return null;
    const v = MF.efx[k], s = this.add.sprite(x, y, 'e_' + k, 0).setDepth(o.depth ?? 6100).setScale(size / v.fw * (o.sx || 1), size / v.fw * (o.sy || 1));
    if (o.add) s.setBlendMode(Phaser.BlendModes.ADD);
    if (o.rot) s.rotation = o.rot; if (o.tint) s.setTint(o.tint); if (o.flip) s.setFlipX(true);
    s.play({ key: 'E_' + k, timeScale: o.speed || 1 }); s.once('animationcomplete', () => s.destroy());
    return s;
  }
  viewC() { const wv = this.cameras.main.worldView; return { x: wv.centerX, y: wv.centerY, w: wv.width, h: wv.height }; }
  spellEfx(f, sp, X, Y, HX, HY) {
    const tc = Phaser.Display.Color.Interpolate.ColorWithColor(Phaser.Display.Color.ValueToColor(sp.col), Phaser.Display.Color.ValueToColor(0xffffff), 100, 30), tcv = Phaser.Display.Color.GetColor(tc.r, tc.g, tc.b), E = (k, x, y, s, o = {}) => { const sp2 = this.efx(k, x, y, s, { tint: tcv, ...o }); if (sp2) sp2.setAlpha(.88); return sp2; };
    const M = SPFX[f.h] && SPFX[f.h][f.s]; if (!M) return;
    const R2 = (sp.r || 1.5) * CW * 2.6, [main, sub] = M;
    switch (sp.k) {
      case 'nuke': if (sp.self) E(main, HX, HY + 10, R2); else this.time.delayedCall(560, () => E(main, X, Y - 10, R2)); break;
      case 'rain': for (let i = 0; i < f.c; i++) this.time.delayedCall(260 + i * 90, () => { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * sp.r; E(main, X + Math.cos(a) * r * CW, Y + Math.sin(a) * r * CH - 10, 76); }); break;
      case 'beam': { const [X2, Y2b] = P(f.x2, f.y2), Y2 = Y2b - 10, L = Math.hypot(X2 - HX, Y2 - HY), n = Math.max(3, Math.round(L / 42)); for (let i = 1; i <= n; i++) { const t = i / n; this.time.delayedCall(i * 35, () => E(main, HX + (X2 - HX) * t, HY + (Y2 - HY) * t, sp.w * CW * 2.6)); } if (sub) this.time.delayedCall(n * 35, () => E(sub, X2, Y2, sp.w * CW * 4)); break; }
      case 'pull': E(main, X, Y - 10, R2 * 1.1, { speed: .45 }); this.time.delayedCall(1500, () => E(main, X, Y - 10, R2 * 1.1, { speed: .45 })); if (sub) this.time.delayedCall(2800, () => E(sub, X, Y - 10, R2 * 1.2)); break;
      case 'zone': for (let t = 0; t < (f.t || 5); t += .9) this.time.delayedCall(t * 1000, () => E(main, X + rnd(30) - 15, Y + rnd(16) - 8 - 8, R2 * .8)); break;
      case 'global': case 'freeze': { const c = this.cameras.main, vc = this.viewC(), glob = sp.k === 'global' || f.g; if (!glob) E(main, glob ? sx(f.hx) : X, glob ? sy(f.hx, f.hy) - 40 : Y - 10, glob ? Math.min(vc.w, vc.h) * .55 : R2, { depth: 6200 });
        if (sub) for (const e of S.enemies) { if (!glob && Math.hypot(e.x - f.x, e.y - f.y) > sp.r) continue; const [ex, ey0] = P(e.px ?? e.x, e.py ?? e.y), ey = ey0 - 16; if (!c.worldView.contains(ex, ey)) continue; this.time.delayedCall(200 + rnd(400), () => E(sub, ex, ey, 84)); } break; }
      case 'heal': { const c = this.castle(); E(main, c.x, c.y - 30, 220); break; }
      case 'shield': { const c = this.castle(); E(main, c.x, c.y - 30, 240); break; }
      case 'buff': for (const v of this.heroSpr) E(main, v.c.x, v.c.y - 30, 150); break;
      case 'clone': E(main, HX + 30, HY + 10, 120); break;
      case 'chain': f.pts.slice(1).forEach(([x, y], i) => this.time.delayedCall(i * 60, () => { const [a, b] = P(x, y); E(main, a, b - 20, 110); })); break;
    }
  }
  spellFx(f) {
    const sp = HEROES[f.h].sp[f.s], col = sp.col, [X, Y] = P(f.x, f.y), HX = sx(f.hx), HY = sy(f.hx, f.hy) - 26;
    const o3 = on3(); if (!o3) this.spellEfx(f, sp, X, Y, HX, HY); this.vfx3(f, sp);
    if (o3) return this.mute2d(() => this.spellFx2(f, sp, col, X, Y, HX, HY));
    this.spellFx2(f, sp, col, X, Y, HX, HY);
  }
  mute2d(fn) {
    if (this.m2) return fn();
    const A = this.add, T = this.time, o = {}, own = {}, me = this, H = (x, k) => Object.prototype.hasOwnProperty.call(x, k); this.m2 = 1;
    for (const k of ['image', 'particles', 'graphics', 'sprite']) { o[k] = A[k]; own[k] = H(A, k); A[k] = function (...a) { const r = o[k].apply(A, a); r.setVisible(false); return r; }; }
    const dc = T.delayedCall, dco = H(T, 'delayedCall'); T.delayedCall = function (d, cb, args, sc) { return dc.call(T, d, () => me.mute2d(() => cb.apply(sc || me, args || []))); };
    try { return fn(); } finally { for (const k in o) { if (own[k]) A[k] = o[k]; else delete A[k]; } if (dco) T.delayedCall = dc; else delete T.delayedCall; this.m2 = 0; }
  }
  spellFx2(f, sp, col, X, Y, HX, HY) {
    const ns = on3() && ((f.h === 'shino' && sp.k === 'nuke') || ['blast', 'tornado', 'wblade', 'spikes', 'meteor', 'mirror', 'fox', 'barrier', 'prism', 'swords', 'yami', 'bind', 'domain'].includes(sp.k)); // these have their own designed 3D sounds: skip the old 2D cast/boom sounds
    if (!ns) Snd.play('wave'); if (f.u) this.dim(1100, .16);
        const vc = this.viewC();
    switch (sp.k) {
      case 'nuke':
                if (sp.self) {
          for (let i = 0; i < 3; i++) this.time.delayedCall(i * 90, () => { const s = this.add.image(HX, HY + 20, f.h === 'taro' && sp.stun ? 'fx_scorch_02' : 'fx_slash_03').setTint(col).setBlendMode(this.BL).setDepth(6000).setScale(.3); this.tweens.add({ targets: s, angle: 360, scaleX: sp.r * CW * 2 / 128, scaleY: sp.r * CH * 2 / 128, alpha: 0, duration: 420, onComplete: () => s.destroy() }); });
          this.shock(HX, HY + 26, sp.r, col); this.burst(HX, HY + 20, 'fx_spark_06', col, 26, 220);
          if (sp.stun) { this.cameras.main.shake(350, .012); Snd.play('boom'); }
        } else {
          const tex = f.h === 'mike' ? 'fx_flare_01' : f.h === 'shino' ? 'fx_fire_01' : 'fx_light_03';
          this.time.delayedCall(550, () => ((cb) => cb())(() => {
            if (!ns) Snd.play('boom'); this.shock(X, Y, sp.r * 1.2, col); this.burst(X, Y, 'fx_flare_01', col, 30, 260, 650, .4); this.burst(X, Y, 'fx_smoke_04', 0x9a8fb0, 10, 80, 900, .5);
            this.burst(X, Y, 'fx_star_04', 0xffffff, 16, 300, 500, .2); this.cameras.main.shake(260, .012);
          }));
        }
        break;
      case 'rain': {
        const tex = { mike: 'fx_star_04', shiro: 'fx_spark_04', momo: 'fx_star_01', taro: 'fx_slash_02', shino: 'fx_twirl_02' }[f.h] || 'fx_star_04';

        break;
      }
      case 'beam': {
        const [X2, Y2b] = P(f.x2, f.y2), Y2 = Y2b - 10;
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
                const em = this.add.particles(0, 0, f.h === 'shiro' ? 'fx_spark_04' : 'fx_flame_02', { x: { min: X - sp.r * CW * .8, max: X + sp.r * CW * .8 }, y: { min: Y - sp.r * CH * .8, max: Y + sp.r * CH * .8 },
          speedY: f.h === 'shiro' ? { min: 40, max: 90 } : { min: -120, max: -60 }, lifespan: 700, scale: { start: f.h === 'shiro' ? .15 : .35, end: 0 }, alpha: { start: .9, end: 0 }, blendMode: this.BL, tint: col, frequency: 22 }).setDepth(6000);
        this.time.delayedCall(f.t * 1000, () => { em.stop(); this.time.delayedCall(800, () => em.destroy()); });
        break;
      }
      case 'global': case 'freeze': {
        const global = sp.k === 'global' || f.g;
        this.flash(col, .5, 900);
        const tex = sp.k === 'freeze' ? 'fx_spark_04' : 'fx_flare_01';
        for (const e of S.enemies) { if (!global && Math.hypot(e.x - f.x, e.y - f.y) > sp.r) continue; const [ex, ey] = P(e.px ?? e.x, e.py ?? e.y); this.time.delayedCall(rnd(300), () => this.burst(ex, ey - 14, tex, col, 10, 140, 600, .3)); }
        this.cameras.main.shake(500, .014); Snd.play(sp.k === 'freeze' ? 'freeze' : 'boom');
        if (sp.heal) this.fx({ k: 'heal' });
        break;
      }
      case 'heal': this.fx({ k: 'heal' }); break;
      case 'shield': { const c = this.castle(); this.burst(c.x, c.y - 30, 'fx_spark_04', col, 24, 160); Snd.play('freeze'); break; }
      case 'buff': {
        this.flash(col, .2, 500); Snd.play('up');
        for (const s of this.towers.values()) this.burst(s.x, s.y - 40, 'fx_star_04', col, 6, 80, 600, .2);
        for (const v of this.heroSpr)         break;
      }
      case 'clone': this.burst(HX, HY, 'fx_smoke_04', 0x6a4cff, 14, 100, 700, .4); Snd.play('emo'); break;
      case 'chain': {
        const g = this.add.graphics().setDepth(6000).setBlendMode(this.BL); const Pp = f.pts.map(([x, y]) => { const [a, b] = P(x, y); return [a, b - 16]; });
        for (const [w, c] of [[9, col], [4, 0xffffff]]) { g.lineStyle(w, c, 1); g.beginPath(); g.moveTo(Pp[0][0], Pp[0][1]); for (let i = 1; i < Pp.length; i++) { const [a, b] = Pp[i - 1], [x, y] = Pp[i]; g.lineTo((a + x) / 2 + rnd(16) - 8, (b + y) / 2 + rnd(16) - 8); g.lineTo(x, y); } g.strokePath(); }
        Pp.slice(1).forEach(([x, y]) => this.burst(x, y, 'fx_spark_06', col, 10, 140, 400, .25));
        this.tweens.add({ targets: g, alpha: 0, duration: 380, onComplete: () => g.destroy() }); Snd.play('zap'); this.flash(col, .15, 250);
        break;
      }
    }
  }
  vfx3(f, sp) {
    if (!window.W3D || !W3D.vfx) return;
    const wv = this.cameras.main.worldView, view = { x: (wv.centerX - MAPW / 2) / PPU / 2 + MAP.cx / 2, y: ((wv.centerY - MAPH / 2) / PPU / SN + MAP.cz) / 2, w: wv.width / PPU / 2, h: wv.height / PPU / SN / 2 };
    const near = (x, y, r) => S.enemies.filter(e => e.hp > 0 && Math.hypot((e.px ?? e.x) - x, (e.py ?? e.y) - y) <= r).map(e => [e.px ?? e.x, e.py ?? e.y]);
    const inView = () => S.enemies.filter(e => Math.abs((e.px ?? e.x) - view.x) < view.w * .55 && Math.abs((e.py ?? e.y) - view.y) < view.h * .55).map(e => [e.px ?? e.x, e.py ?? e.y]);
    let en = [];
    if (sp.k === 'freeze') en = f.g ? inView() : near(f.x, f.y, f.r || sp.r);
    else if (sp.k === 'global' || ((f.lv || 1) >= 4 && ['fox', 'bind', 'barrier', 'prism'].includes(sp.k))) en = inView();
    else if (['mirror', 'domain', 'barrier'].includes(sp.k)) en = near(f.x, f.y, (f.R || f.r || sp.r) + 1);
    else if (sp.k === 'yami') en = inView(); // the cuts need every enemy on screen to stand the tears on
    else if (sp.k === 'meteor' || (sp.k === 'spikes' && (f.lv || 1) >= 4)) en = near(f.x, f.y, (f.r || sp.r) + 1);
    else if (sp.k === 'beam' || sp.k === 'wblade' || sp.k === 'spikes') { const dx = (f.x2 - f.hx), dy = (f.y2 - f.hy), L = Math.hypot(dx, dy) || 1; en = S.enemies.filter(e => { const ex = (e.px ?? e.x) - f.hx, ey = (e.py ?? e.y) - f.hy, t = (ex * dx + ey * dy) / L; return t > 0 && t < L && Math.abs(ex * dy - ey * dx) / L < (f.w || sp.w || 1) * .6 + .3; }).map(e => [e.px ?? e.x, e.py ?? e.y]); }
    const o = { h: f.h, s: f.s, lv: f.lv || 1, u: f.u, dev: DEV, bt: f.bt, fin: f.fin, boom: f.boom, yy: f.yy, rx: f.rx, dl: f.dl, pet: sp.pet, frz: f.frz, cx2: f.cx, cy2: f.cy, p: f.p, me, sid: f.id, life: f.life, R2: f.R, x: f.x, y: f.y, hx: f.hx, hy: f.hy, x2: f.x2, y2: f.y2, r: f.r || sp.r || 2, len: f.len || sp.len, w: f.w || sp.w, t: f.t || sp.t, vx: f.vx, vy: f.vy, ft: f.ft, n: f.n, pts: f.pts, en, view, cx: CASTLE.x, cy: CASTLE.y, heroes: S.heroes.map(h => [h.x, h.y]) };
    const go = () => W3D.vfx('el', o);
    if (f.cut) { window.__castLock = Math.max(window.__castLock || 0, performance.now() + f.cut * 1000); setTimeout(go, f.cut * 1000); } // ult cut-in first (game paused), then the spell
    else if (f.u) setTimeout(go, 420); else go();
  }
  castle() { return { x: sx(0), y: sy(0, 0) - 80 }; }
  fx(f) {
    switch (f.k) {
      case 'hshot': {
        const [tex, tint, sc] = HSHOT[f.h], [x1, y1, x2, y2] = f.a, X1 = sx(x1), Y1 = sy(x1, y1) - 24, X2 = sx(x2), Y2 = sy(x2, y2) - 14;
        if (on3() && f.h === myHero && !f.c && !this.cameras.main.shakeEffect.isRunning) this.cameras.main.shake(f.h === 'taro' ? 90 : 55, f.h === 'taro' ? .0026 : .0012);
        if (on3()) { if (f.h === 'taro') { W3D.vfx('slash', { x1, y1, x2, y2, col: 0xfff3c4 }); W3D.vfx('hit', { x: x2, y: y2, col: tint, big: !f.c, s: 1.5 }); Snd.play('slash'); Snd.play('thud'); } else W3D.vfx('hproj', { x1, y1, x2, y2, col: tint, big: !f.c, dur: .16 }); if (!f.c && f.h !== 'taro') Snd.play(f.h === 'shiro' ? 'ice' : 'pew'); break; }
        if (window.W3D && W3D.vfx) this.time.delayedCall(f.h === 'taro' ? 0 : 160, () => W3D.vfx('hit', { x: x2, y: y2, col: tint, big: !f.c, s: f.h === 'taro' ? 1.6 : 1 }));
        if (!f.c || Math.random() < .5) this.time.delayedCall(f.h === 'taro' ? 0 : 150, () => this.efx(f.h === 'taro' ? 'swordhit' : 'h_' + f.h, X2, Y2, f.h === 'taro' ? 70 : 52));
        if (f.h === 'taro') { const s = this.add.image(X2, Y2, tex).setTint(tint).setBlendMode(this.BL).setScale(sc * .5).setDepth(6000); s.rotation = Math.random() * 6; this.tweens.add({ targets: s, scale: sc, alpha: 0, angle: s.angle + 90, duration: 220, onComplete: () => s.destroy() }); Snd.play('slash'); Snd.play('thud'); }
        else this.proj(X1, Y1, X2, Y2, tex, tint, sc, 160, () => this.burst(X2, Y2, 'fx_spark_01', tint, 4, 70, 250, .12), f.h !== 'shino', f.h === 'shino');
        if (!f.c) Snd.play(f.h === 'shiro' ? 'ice' : 'pew');
        break;
      }
      case 'shot': {
        const cfg = TSHOT[f.t] || ['fx_spark_01', 0xffffff, .2], [x1, y1, x2, y2] = f.a, X1 = sx(x1), Y1 = U3() && U3().towersOK() ? sy(x1, y1, hAt(x1, y1) + U3().towerTop(f.tid)) : sy(x1, y1) - 115, X2 = sx(x2), Y2 = sy(x2, y2) - 14;
        if (U3() && U3().towerAim) U3().towerAim(f.tid, x2, y2);
        this.recoil(f.tid);
        const pdur = Math.min(260, 90 + Math.hypot(X2 - X1, Y2 - Y1) * .6) * (f.t === 2 ? 2.2 : f.t === 1 ? 1.4 : 1), p3 = window.W3D && W3D.vfx && U3() && U3().towersOK() && [0, 1, 2, 3, 4, 6, 9, 11, 14].includes(f.t);
        if (f.t === 15 && U3() && U3().shipLaser) { U3().shipLaser(f.tid, x2, y2, !!f.boom); if (f.boom) this.time.delayedCall(200, () => W3D.vfx('boom', { x: x2, y: y2, r: f.boom * .8 })); Snd.play('zap'); break; } // 🚀 lasers come from the ships themselves
        if (p3) W3D.vfx('proj', { t: f.t === 11 ? 0 : f.t === 14 ? 9 : f.t, x1, y1, x2, y2, h1: Math.max(0, hAt(x1, y1)) + U3().towerTop(f.tid), h2: Math.max(0, hAt(x2, y2)) + .45, dur: pdur / 1000 });
        (p3 ? (a, b, c, d, e, f2, g2, h2, cb) => this.time.delayedCall(h2, cb) : this.proj.bind(this))(X1, Y1, X2, Y2, cfg[0], cfg[1], cfg[2], pdur, () => { if (p3) { if (f.boom) { if (f.t !== 1 && f.t !== 2) W3D.vfx('boom', { x: x2, y: y2, r: f.boom * .8 }); if (Math.random() < .5) W3D.flash(x2, y2, 0xffa040, 4, 300); Snd.play('boom'); } return; } if (f.t === 0 || f.t === 3) this.efx('t_arrow', X2, Y2, 40); if (f.boom) { this.efx('t_boom', X2, Y2 - 6, f.boom * CW * 2.6); this.shock(X2, Y2, f.boom, cfg[1]); if (window.W3D && Math.random() < .5) W3D.flash(x2, y2, 0xffa040, 4, 300); this.burst(X2, Y2, 'fx_smoke_04', 0xcccccc, 5, 60, 500, .25); Snd.play('boom'); } }, f.t !== 0, f.t === 6);
        if (this.cameras.main.worldView.contains(X1, Y1 + 60)) Snd.play(f.t === 1 || f.t === 2 ? 'thud' : f.t === 4 ? 'ice' : 'tshot');
        break;
      }
      case 'ring': { this.recoil(f.tid); const [X, Y] = P(f.x, f.y); this.shock(X, Y, f.r, f.c); Snd.play('ice'); break; }
      case 'down': { toast(f.p === me ? '💫 たおれちゃった！ あいてに たすけてもらおう' : '💫 あいてが たおれた！ ちかくに いって たすけよう'); Snd.play('hurt'); if (on3()) W3D.vfx('sparks', { x: f.x, y: f.y, col: 0xffe066, n: 10, spd: 2, up: 4 }); break; }
      case 'revive': { if (f.m) toast('💖 ふっかつ！ ナイス チームワーク'); Snd.play('up'); if (on3()) { W3D.vfx('tring', { x: f.x, y: f.y, col: 0xff6fae, r: 1.2 }); W3D.vfx('sparks', { x: f.x, y: f.y, col: 0xff8fc8, n: 14, spd: 2.5, up: 5 }); } break; }
      case 'repair': if (on3()) { W3D.vfx('sparks', { x: f.x + (Math.random() - .5) * .6, y: f.y + (Math.random() - .5) * .4, col: f.n > 1 ? 0xff8fc8 : 0xffd43b, n: f.n > 1 ? 5 : 3, spd: 1.8, up: 3.5, h: 1 }); if (Math.random() < .4) Snd.play('thud'); } break;
      case 'tatk': { if (!on3()) break; const [x1, y1, x2, y2] = f.a; if (f.m) W3D.vfx('hproj', { x1, y1, x2, y2, col: 0xb197fc, dur: .25 }); else { W3D.vfx('hit', { x: x2, y: y2, col: 0xffe8a3, h: .55, s: .8 }); if (Math.random() < .35) Snd.play('thud'); } break; }
      case 'tspawn': if (on3()) { W3D.vfx('puff', { x: f.x, y: f.y + .3, col: 0xf3ead8, n: 4, size: .16, spd: 1.2, up: .6, y0: .2 }); W3D.vfx('sparks', { x: f.x, y: f.y + .3, col: 0x74c0fc, n: 5, spd: 1.5, up: 3 }); } break;
      case 'tdie': if (on3()) W3D.vfx('puff', { x: f.x, y: f.y, col: 0xdee2e6, n: 4, size: .15, spd: 1, up: .5, y0: .3 }); break;
      case 'rally': if (on3()) { W3D.vfx('tring', { x: f.x, y: f.y, col: 0x4dabf7, r: .9 }); W3D.vfx('sparks', { x: f.x, y: f.y, col: 0x74c0fc, n: 8, spd: 2, up: 4 }); } Snd.play('coin'); break;
      case 'zap': {
        this.recoil(f.tid); if (window.W3D && W3D.vfx && Math.random() < .5) { const q = f.pts[1]; if (q) W3D.vfx('burst', { x: q[0], y: q[1], col: 0xffe066, n: 6, spd: 2.5, up: 2, life: .4, size: .25 }); }
        if (on3()) { W3D.vfx('arc', { pts: f.pts, h0: U3().towerTop(f.tid) }); Snd.play('zap'); break; }
        const g = this.add.graphics().setDepth(6000).setBlendMode(this.BL), Pp = f.pts.map(([x, y]) => { const [a, b] = P(x, y); return [a, b - 14]; });
        for (const [w, c] of [[6, 0xffe066], [2, 0xffffff]]) { g.lineStyle(w, c, 1); g.beginPath(); g.moveTo(Pp[0][0], Pp[0][1] - 30); for (let i = 1; i < Pp.length; i++) { const [a, b] = Pp[i - 1], [x, y] = Pp[i]; g.lineTo((a + x) / 2 + rnd(12) - 6, (b + y) / 2 + rnd(12) - 6); g.lineTo(x, y); } g.strokePath(); }
        this.tweens.add({ targets: g, alpha: 0, duration: 220, onComplete: () => g.destroy() }); Snd.play('zap');
        break;
      }
      case 'mt': if (window.W3D) W3D.vfx('el', { h: 'taro', s: 'mt', id: f.id, x: f.x, y: f.y, t: f.life, drop: f.drop, lotus: f.lotus }); break;
      case 'mtgone': if (window.W3D) W3D.vfx('el', { h: 'taro', s: 'mtgone', id: f.id, x: f.x, y: f.y, lotus: f.lotus }); break;
      case 'steam': if (window.W3D) W3D.vfx('el', { h: 'shiro', s: 'steam', id: f.id, x: f.x, y: f.y, t: f.t }); break;
      case 'storm': if (window.W3D) W3D.vfx('el', { h: 'mike', s: 'storm', id: f.id, tid: f.tid, mid: f.mid, kind: f.kind, x: f.x, y: f.y, vx: f.vx, vy: f.vy, r: f.r, t: f.t, d: f.d }); break;
      case 'fox9a': if (window.W3D) W3D.vfx('el', { h: 'shiro', s: 'f9a', id: f.id, a: f.a, x: f.x, y: f.y, x2: f.x2, y2: f.y2, pts: f.pts }); break;
      case 'fox9end': if (window.W3D) W3D.vfx('el', { h: 'shiro', s: 'f9end', id: f.id, how: f.how, x: f.x, y: f.y }); break;
      case 'lava': if (window.W3D) W3D.vfx('el', { h: 'taro', s: 'lava', id: f.id, x: f.x, y: f.y, t: f.t }); break;
      case 'spell': { if (f.ex !== undefined && f.p === me) setTimeout(() => { if (local) { local.x = f.ex; local.y = f.ey; } }, ((f.cut || 0) + (f.dl || 0) + .15) * 1000 / (window.__vfxTS || 1)); this.spellFx(f); const sp = HEROES[f.h].sp[f.s]; if (window.W3D && f.dl) { if (f.u) elTint(HEROES[f.h].el); setTimeout(() => W3D.flash(f.x, f.y, sp.col, 4.5, 700, 3), ((f.cut || 0) + f.dl) * 1000); } else if (window.W3D) { const glob = sp.k === 'global' || f.g; W3D.flash(glob ? f.hx : f.x, glob ? f.hy : f.y, sp.col, glob ? 5 : 3.5, glob ? 900 : 600, glob ? 5 : 2); if (f.u) elTint(HEROES[f.h].el); } break; }
      case 'pop': { if (U3() && f.id) U3().monsterDie(f.id); combo();
        const [X, Y0] = P(f.x, f.y), Y = Y0 - 14, M = MF.monsters[SPRT(f.ty)], big = (M.fw > 150 || f.el) && !EN[f.ty].horde;
        if (on3() && big) this.cameras.main.shake(260, .006);
        if (on3()) W3D.vfx('die', { x: f.x, y: f.y, col: EN[f.ty].fly ? 0x74c0fc : EN[f.ty].horde ? (f.ty[0] === 'z' ? 0x7d8f5a : 0xd9d2c3) : 0xb197fc, s: big ? 1.6 : 1, lite: EN[f.ty].horde && !f.el });
        else { this.burst(X, Y, 'fx_star_04', 0xffffff, big ? 24 : 8, big ? 220 : 110, 450, big ? .35 : .2); this.burst(X, Y, 'fx_smoke_04', 0xd8cfe8, big ? 10 : 4, 60, 700, big ? .6 : .3); }
        const hd = EN[f.ty].horde; if (!hd || this.time.now - (this.popT || 0) > 70) { this.popT = this.time.now; Snd.play('pop'); }
        if (f.g && !hd && this.cameras.main.worldView.contains(X, Y)) { coinFly(this, X, Y); const t = this.ptext(X, Y - 10, `+${f.g}`, 12, '#ffe066', 4, 9500); if (t) this.tweens.add({ targets: t, y: Y - 40, alpha: 0, duration: 700, onComplete: () => this.pfree(t) }); }
        if (big) { this.cameras.main.shake(400, .015); this.flash(0xffffff, .4, 500); Snd.play('boom'); }
        break;
      }
      case 'txt': { const [X, Y] = P(f.x, f.y); this.floatText(X, Y - 30, f.s, f.c); break; }
      case 'build': { const [X, Y] = P(f.x, f.y); if (!f.w) this.efx('build', X, Y, 90, { depth: 4 }); this.burst(X, Y - 20, 'fx_star_04', 0xffe066, f.w ? 6 : 12, 120, 500, .2); this.rune(X, Y, .7, 0xffe066, 600, 'fx_magic_01'); Snd.play(f.up ? 'up' : 'build'); if (f.up) this.floatText(X, Y - (f.w ? 40 : 70), 'Level Up!', '#ffe066', 13); break; }
      case 'broke': { const [X, Y] = P(f.x, f.y); this.burst(X, Y - 20, 'fx_smoke_04', 0xb8a68a, 14, 120, 800, .45); this.burst(X, Y - 20, 'fx_spark_06', 0xffd8a8, 10, 180, 500, .2); this.cameras.main.shake(200, .008); Snd.play('boom'); this.floatText(X, Y - 40, f.w ? 'かべがこわれた！' : 'タワーがこわれた！', '#ff8787', 12); break; }
      case 'trapboom': { const [X, Y] = P(f.x, f.y); if (window.W3D && W3D.vfx) W3D.vfx('shock', { x: f.x, y: f.y, col: 0xff8a30, r: 1.2 }); if (window.W3D) W3D.flash(f.x, f.y, 0xff8a30, 7, 500); this.efx('t_boom', X, Y - 10, 120); this.shock(X, Y, 1.25, 0xff922b); this.burst(X, Y, 'fx_smoke_04', 0x9a8f80, 8, 80, 700, .4); Snd.play('boom'); break; }
      case 'lvup': { if (window.W3D && W3D.vfx && S.heroes[f.p]) W3D.vfx('aura', { x: S.heroes[f.p].x, y: S.heroes[f.p].y, col: 0xffd43b }); if (f.p === me && S.status === 'wave') toast('🃏 Lv' + f.lv + '！ かおアイコンを タップして まほうを えらぼう', 2200);
        const v = this.heroSpr[f.p]; if (v) this.efx('lvup', v.c.x, v.c.y - 40, 150); if (v) { this.rune(v.c.x, v.c.y, 1.4, 0xffd43b, 1200, 'fx_magic_04'); this.burst(v.c.x, v.c.y - 30, 'fx_star_04', 0xffe066, 24, 180, 700, .25); this.floatText(v.c.x, v.c.y - 70, `LEVEL ${f.lv}!`, '#ffe066', 16); }
        if (f.p === me) { Snd.play('up'); toast(`🎉 Lv${f.lv}！ ❤️ HP アップ`, 2400); }
        break;
      }
      case 'hurt': { const now = this.time.now; if (now - lastHurt > 250) { lastHurt = now; this.cameras.main.shake(160, .008); Snd.play('hurt'); } if (navigator.vibrate) try { navigator.vibrate(40); } catch (e) {} const c = this.castle(); this.burst(c.x, c.y - 40, 'fx_spark_01', 0xff6b6b, 8, 100); $('hHeart').classList.remove('hit'); void $('hHeart').offsetWidth; $('hHeart').classList.add('hit'); break; }
      case 'bubble': { const c = this.castle(); this.burst(c.x, c.y - 30, 'fx_spark_04', 0xa5d8ff, 6, 90); break; }
      case 'heal': { const c = this.castle(); this.rune(c.x, c.y, 2, 0xff8cc6, 1000, 'fx_magic_05'); for (let i = 0; i < 12; i++) this.time.delayedCall(i * 60, () => this.floatText(c.x + rnd(80) - 40, c.y - 30, '💖', '#ff8cc6', 18)); Snd.play('love'); break; }
      case 'bab': if (window.W3D) W3D.vfx('el', { h: 'boss', s: f.a, b: f.b, x: f.x, y: f.y, tx: f.tx, ty: f.ty, tws: f.tws, dur: f.dur, vx: f.vx, vy: f.vy, big: f.big }); break;
      case 'boss': { const [X, Y] = P(f.x, f.y); if (window.W3D && W3D.vfx) { W3D.vfx('pillar', { x: f.x, y: f.y, col: 0xff3355, r: 1, hgt: 8 }); W3D.vfx('circle', { x: f.x, y: f.y, col: 0xff3355, r: 1.6 }); } this.efx('boss', X, Y - 40, 200); this.burst(X, Y - 40, 'fx_flare_01', 0xff6b6b, 40, 300, 700, .4); this.cameras.main.shake(500, .02); break; }
      case 'banner': {
        if (f.s.startsWith('Wave') && !f.s.includes('クリア')) Snd.play('wave');
        banner(f.s, f.big);
        if (f.big) this.flash(0xff6b6b, .25, 600);
        break;
      }
      case 'love': {
        if (window.W3D && W3D.vfx && S.heroes[me]) { W3D.vfx('global', { x: S.heroes[me].x, y: S.heroes[me].y, col: 0xff8cc6, view: null }); }
        if (window.W3D && S.heroes[me]) W3D.flash(S.heroes[me].x, S.heroes[me].y, 0xff8cc6, 16, 1600, 6);
        Snd.play('love'); this.dim(1600, .45); const vc = this.viewC(); this.efx('love', vc.x, vc.y, Math.min(vc.w, vc.h) * .6, { depth: 6200 }); this.flash(0xff8cc6, .5, 1300);
        const c = this.cameras.main;
        for (let i = 0; i < 30; i++) { const t = this.add.text(vc.x - vc.w / 2 + rnd(vc.w), vc.y + vc.h / 2 + 20 + rnd(120), ['💖', '💕', '💞', '💗'][rnd(4)], { fontSize: 18 + rnd(16) + 'px', padding: { x: 2, y: 2 } }).setDepth(9700); this.tweens.add({ targets: t, y: vc.y - vc.h / 2 - 40, x: t.x + rnd(60) - 30, duration: 1400 + rnd(800), onComplete: () => t.destroy() }); }
        for (const e of S.enemies) { const [X, Y] = P(e.px ?? e.x, e.py ?? e.y); this.burst(X, Y - 14, 'fx_star_01', 0xff8cc6, 8, 120, 600, .25); }
        this.rune(vc.x, vc.y, 4, 0xff8cc6, 1500, 'fx_magic_04'); c.shake(400, .012);
        break;
      }
      case 'emo': { Snd.play('emo'); const wv = this.cameras.main.worldView, z = this.cameras.main.zoom; const x = wv.x + wv.width * (f.p === me ? .7 : .3); const t = this.add.text(x, wv.bottom - 20, (S.heroes[f.p] ? HEROES[S.heroes[f.p].k].e : '') + f.s, { fontSize: '40px', padding: { x: 6, y: 6 }, resolution: 2 }).setOrigin(.5).setScale(RS / z).setDepth(9900); this.tweens.add({ targets: t, y: wv.y + wv.height * .35, duration: 1600, ease: 'Sine.Out' }); this.tweens.add({ targets: t, alpha: 0, delay: 1300, duration: 500, onComplete: () => t.destroy() }); break; }
      case 'gift': Snd.play('coin'); toast(`💸 ${f.n}🪙 おくったよ`); break;
      case 'buy': { const it = SHOPK[f.id]; if (it) toast(`${f.p === me ? '' : 'あいて: '}${it.e} ${it.n}${it.rep ? '' : ' Lv' + ((S.shop || {})[f.id] || '')}`, 1600); break; }
      case 'picked': { const h = S.heroes[f.p]; if (!h || f.c === 'g') break; const I = cardInfo(f.c, null), o = h.sl.find(x => x.id === I.id), A = spAt(I.id, o ? o.lv : 1); toast(`${f.p === me ? '' : 'あいて: '}${A.e} ${A.n}${A.u ? ' ★ULTIMATE！' : ' Lv' + (o ? o.lv : 1)}`, 1800); if (A.u && f.p === me) Snd.play('love'); break; }
      case 'msg': if (f.p === me || (S && S.solo)) toast(f.s, 2500); break;
      case 'restart': this.resetWorld(); break;
      case 'cutin': cutin(f); break;
      case 'card': { const c = CARD[f.id]; if (c) { toast(`${f.p === me ? '' : 'あいて: '}${c.e} ${c.n} ゲット！`, 2000); if (f.p === me) { const cs = this.castle(); this.burst(cs.x, cs.y, 'fx_star_04', 0xffe066, 18, 200, 700, .3); } } break; }
      case 'crit': { const [X, Y] = P(f.x, f.y); this.floatText(X, Y - 40, 'クリティカル!', '#ff6b6b', 13); break; }
      case 'portals': { this.portalN = -1; if (S) S.np = f.n; this.syncPortals(); for (let i = 0; i < f.n; i++) { const p = PORTALS[PORD[i]]; if (!p) continue; const [x, y] = P(p.x, p.y); this.efx('rune', x, y, 110, { depth: 4, speed: .6 }); this.efx('boss', x, y - 20, 120); }
        if (f.nw) { const p = PORTALS[PORD[f.n - 1]]; if (p) { this.follow = false; const [x, y] = P(p.x, p.y); this.cameras.main.pan(x, y, 600, 'Sine.easeInOut'); this.time.delayedCall(1700, () => this.follow = true); } } break; }
      case 'heal2': { const [X, Y0] = P(f.x, f.y), Y = Y0 - 20; if (!this.cameras.main.worldView.contains(X, Y)) break; this.burst(X, Y, 'fx_spark_04', 0x69db7c, 6, 60, 600, .18); const t = this.text(X, Y - 14, '+', 16, '#69db7c', 4).setDepth(9500); this.tweens.add({ targets: t, y: Y - 40, alpha: 0, duration: 700, onComplete: () => t.destroy() }); break; }
      case 'shbreak': { const s2 = this.enemies.get(f.id); if (s2) { this.burst(s2.x, s2.y - 20, 'fx_spark_04', 0x74c0fc, 14, 160, 450, .22); Snd.play('ice'); } break; }
    }
  }
  recoil(id) { if (U3()) U3().towerRecoil(id); const s = id && this.towers.get(id); if (!s || s.rec) return; s.rec = 1; this.tweens.add({ targets: s, scaleY: TSC * .9, duration: 60, yoyo: true, onComplete: () => s.rec = 0 }); }
  drawAim() { const g = this.aimG; g.clear(); if (!AIM || !AIM.on || !AIM.inf || !S || !S.heroes[me]) return;
    const h = S.heroes[me], inf = AIM.inf, [hx, hy] = P(h.x, h.y), [tx, ty] = P(AIM.tx, AIM.ty), c = inf.col;
    g.lineStyle(2, 0xffffff, .35).strokeEllipse(hx, hy, inf.R * CW * 2, inf.R * CH * 2);
    if (inf.line) { const w = (inf.sp.w || 1.2) * CW; g.lineStyle(w, c, .28).lineBetween(hx, hy, tx, ty); g.lineStyle(3, 0xffffff, .9).lineBetween(hx, hy, tx, ty); const a = Math.atan2(ty - hy, tx - hx); g.fillStyle(0xffffff, .95).fillTriangle(tx + Math.cos(a) * 18, ty + Math.sin(a) * 18, tx + Math.cos(a + 2.5) * 16, ty + Math.sin(a + 2.5) * 16, tx + Math.cos(a - 2.5) * 16, ty + Math.sin(a - 2.5) * 16); }
    else { const r = Math.max(1, inf.sp.r || 1.6); g.fillStyle(c, .25).fillEllipse(tx, ty, r * CW * 2, r * CH * 2); g.lineStyle(3, 0xffffff, .9).strokeEllipse(tx, ty, r * CW * 2, r * CH * 2); g.lineStyle(2, 0xffffff, .5).lineBetween(hx, hy, tx, ty); } }
  drawBuildMode() { const g = this.bmG, on = buildMode && S && !['lose', 'win'].includes(S.status); const sig = on ? S.towers.length + ':' + S.walls.length + ':' + S.traps.length + ':' + (S.mts || []).length : '';
    if (sig === this.bmSig) return; this.bmSig = sig; g.clear(); if (!on) return;
    for (const o of HEX.values()) { if (!canBuild('w', o)) continue; const pts = this.hexPoly(o, .08); g.fillStyle(canBuild('t', o) ? 0x7cf0a8 : 0xffd27a, .16).fillPoints(pts, true); g.lineStyle(1.5, 0xffffff, .35).strokePoints(pts, true); } }
  update(time, delta) {
    if (!S || !MAP) return; this.drawAim(); this.drawBuildMode();
    const dt = Math.min(delta / 1000, .1);
    const h = S.heroes[me];
    if (h) {
      if (!local) local = { x: h.x, y: h.y, f: h.f, fl: h.fl };
      const mv = JOY.on && Math.hypot(JOY.x, JOY.y) > .2 && !(window.__castLock > performance.now()); // 詠唱: rooted while summoning
      if (mv) {
        const sp = h.dn ? 0 : 3.2, nx = local.x + JOY.x * sp * dt, ny = local.y + JOY.y * sp * dt / SN * .85;
        const cur = hexAt(local.x, local.y), stuck = wallBlk(cur), ok = (x, y) => { const o = hexAt(x, y); return o && HWALK[o.t] && (stuck || o === cur || !wallBlk(o)); }; // v102: no more walking over walls — use a 🚪 gate
        if (ok(nx, ny)) { local.x = nx; local.y = ny; } else if (ok(nx, local.y)) local.x = nx; else if (ok(local.x, ny)) local.y = ny;
        if (Math.abs(JOY.x) > Math.abs(JOY.y) * .8) { local.f = 'right'; local.fl = JOY.x < 0 ? 1 : 0; } else { local.f = JOY.y > 0 ? 'down' : 'up'; local.fl = 0; }
      } else if (h.atkT > 0 && h.f) { local.f = h.f; local.fl = h.fl; }
      h.x = local.x; h.y = local.y; h.f = local.f; h.fl = local.fl; h.a = mv ? 1 : 0;
      if (role === 'guest') { this.posT -= dt; if (this.posT <= 0) { this.posT = .066; send({ t: 'pos', x: r2(local.x), y: r2(local.y), f: local.f, fl: local.fl, m: h.a }); } }
      if (this.follow) { const c = this.cameras.main, wv = c.worldView, tx = sx(local.x), ty = sy(local.x, local.y) + 20; c.centerOn(wv.centerX + (tx - wv.centerX) * Math.min(1, dt * 6), wv.centerY + (ty - wv.centerY) * Math.min(1, dt * 6)); }
    }
      if (S.status !== 'wave') { for (const h of S.heroes) h.atkT = 0; for (const c of S.clones) c.atkT = 0; } // attacks never linger between waves
  if (isAuth() && S.status === 'build') { stepTroops(dt); teamStep(dt); stepSums(dt); }
  if (isAuth() && S.status === 'wave' && !(performance.now() < (window.__hsUntil || 0))) { let left = dt * S.speed; while (left > 0) { const s = Math.min(.05, left); step(s); left -= s; if (S.status !== 'wave') break; } }
    if (role === 'host') { this.netT -= dt; if (this.netT <= 0) { this.netT = .1; send(snapshot()); } }
    else if (role === 'solo') fxq.length = 0;
    this.barG.clear();
    this.drawPaths(time); this.syncPortals(); this.syncShipsN(dt); this.syncTowers(); this.syncWalls(); this.syncTraps(); this.syncEnemies(dt); this.syncTroops(dt); this.syncHeroes(dt);
    const zg = this.zoneG; zg.clear();
    for (const z of S.zones) { if (z.inv) continue; const [X, Y] = P(z.x, z.y); zg.fillStyle(z.c || 0xff8cc6, .16 + Math.sin(time / 120) * .05).fillEllipse(X, Y, z.r * CW * 2, z.r * CH * 2); }
    const sh = this.shieldG; sh.clear();
    if (S.shieldT > 0) { const c = this.castle(), r = 270 + Math.sin(time / 200) * 5; sh.fillStyle(0xa5d8ff, .22).fillEllipse(c.x, c.y - 50, r * 2, r * 1.6); sh.lineStyle(5, 0xffffff, .8).strokeEllipse(c.x, c.y - 50, r * 2, r * 1.6); }
    if (window.W3D && MAP) { const c = this.cameras.main, wv = c.worldView, sh = c.shakeEffect && c.shakeEffect.isRunning ? c.shakeEffect._offsetX || 0 : 0, sv = c.shakeEffect && c.shakeEffect.isRunning ? c.shakeEffect._offsetY || 0 : 0; W3D.render({ cx: wv.centerX - sh, cy: wv.centerY - sv, w: wv.width, h: wv.height }, dt); }
    this.hudT -= dt; if (this.hudT <= 0) { this.hudT = .15; renderHud(); miniDraw(); }
  }
}
// ---------------- tutorial (first island, first time) ----------------
const TUT = [
  { t: '🕹️ ひだりしたの スティックで キャラを うごかしてみよう', done: () => TUTX.moved > 2.5, at: () => $('joy') },
  { t: '🔨 ボタンで たてるモード！ じめんを タップして タワーを たててみよう\nオレンジの やじるしが てきの とおりみちだよ', done: () => S.towers.length > 0, hl: 1 },
  { t: '🧱 「かべ」で みちをふさぐと てきが まわりみちするよ\nかべは こわされることも あるから タワーで まもろう', done: () => S.walls.length > 0, skip: 1 },
  { t: '⚔️ じゅんびができたら「スタート」！', done: () => S.status === 'wave', at: () => $('bReady') },
  { t: '✨ したの まほうボタンを おしてみて！', done: () => S.heroes[me] && S.heroes[me].cds.some(c => c > 0), at: () => document.querySelector('#spells .sp:not(.empty)') },
  { t: '🃏 レベルアップすると まほうカードを えらべるよ\nおなじ まほうを 4かい えらぶと ★ULTIMATE！\n🏪 ショップで タワーも つよくできるよ', done: () => TUTX.ack, when: () => S.wave >= 1 && S.status === 'build', skip: 1 },
];
const TUTX = { i: +(localStorage.getItem('ctd6-tut') ?? 0), moved: 0, lx: null, ly: null, ack: 0 };
function tutTick() {
  const box = $('tut');
  if (!S || TUTX.i >= TUT.length || (S.stage || 0) !== 0 || $('app').classList.contains('hide') || !$('cards').classList.contains('hide')) { box.classList.add('hide'); fingerAt(null); if (scene && scene.tutG) scene.tutG.clear(); return; }
  const h = S.heroes[me]; if (h) { if (TUTX.lx !== null) TUTX.moved += Math.hypot(h.x - TUTX.lx, h.y - TUTX.ly); TUTX.lx = h.x; TUTX.ly = h.y; }
  const st = TUT[TUTX.i];
  if (st.done()) { TUTX.i++; TUTX.ack = 0; try { localStorage.setItem('ctd6-tut', TUTX.i); } catch (e) {} Snd.play('up'); return; }
  if (st.when && !st.when()) { box.classList.add('hide'); fingerAt(null); return; }
  const key = 'k' + TUTX.i; if (box.dataset.k !== key) { box.dataset.k = key; box.innerHTML = `<div>${esc(st.t).replace(/\\n/g, '<br>').replace(/\n/g, '<br>')}</div><button data-tskip>${st.skip ? 'わかった' : 'スキップ'}</button>`; box.querySelector('[data-tskip]').onclick = () => { TUTX.ack = 1; if (!TUT[TUTX.i].skip) { TUTX.i = TUT.length; try { localStorage.setItem('ctd6-tut', TUTX.i); } catch (e) {} } box.classList.add('hide'); }; box.classList.remove('hide'); }
  if (scene) { const g = scene.tutG || (scene.tutG = scene.add.graphics().setDepth(4)); g.clear();
    if (st.hl) { const ph = scene.pathOf(PORTALS[PORD[0]]), hh = S.heroes[me] || { x: 0, y: 0 }; let o = scene.tutHex && canBuild('t', scene.tutHex) ? scene.tutHex : null; if (!o) for (const c of [...ph].sort((p, q) => Math.hypot(p.x - hh.x, p.y - hh.y) - Math.hypot(q.x - hh.x, q.y - hh.y))) { o = c.nb.find(n => canBuild('t', n) && !ph.includes(n)); if (o) break; } if (o && Math.hypot(o.x - hh.x, o.y - hh.y) > 3) { o = null; let bd = 1e9; for (const n of HEX.values()) { const d = Math.hypot(n.x - hh.x, n.y - hh.y); if (d > 1.4 && d < bd && canBuild('t', n)) { bd = d; o = n; } } } scene.tutHex = o || null; if (o) { const p = scene.hexPoly(o, .02), a = .45 + Math.sin(performance.now() / 180) * .35; g.fillStyle(0xffe08a, a * .5).fillPoints(p, true); g.lineStyle(4, 0xffd36b, a + .3).strokePoints(p, true); } } }
  fingerAt(st.at ? st.at() : st.hl ? 'hex' : null);
}
// big friendly 👆 that taps on whatever the current tutorial step wants
function fingerAt(t) {
  const f = $('finger'); if (!t || !$('sheet').classList.contains('hide')) { f.className = ''; return; }
  let x, y;
  if (t === 'hex') { const o = scene && scene.tutHex; if (!o) { f.className = ''; return; } const c = scene.cameras.main, wv = c.worldView, rc = scene.game.canvas.getBoundingClientRect(); x = rc.left + (sx(o.x) - wv.x) / wv.width * rc.width; y = rc.top + (sy(o.x, o.y) - wv.y) / wv.height * rc.height; }
  else { if (t.classList.contains('hide')) { f.className = ''; return; } const r = t.getBoundingClientRect(); if (!r.width) { f.className = ''; return; } x = r.left + r.width / 2; y = r.top + r.height / 2; }
  f.style.left = x + 'px'; f.style.top = y + 'px'; f.className = 'on';
}
let coinN = 0;
function coinFly(sc, X, Y) {
  if (coinN > 8) return; const c = sc.cameras.main, wv = c.worldView, rc = sc.game.canvas.getBoundingClientRect(), tg = $('hGold').getBoundingClientRect();
  const x = rc.left + (X - wv.x) / wv.width * rc.width, y = rc.top + (Y - wv.y) / wv.height * rc.height;
  const el = document.createElement('i'); el.className = 'coinfly'; el.textContent = '🪙'; el.style.left = x + 'px'; el.style.top = y + 'px'; document.body.appendChild(el); coinN++;
  requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transform = `translate(${tg.left + 14 - x}px,${tg.top + 6 - y}px) scale(.7)`; el.style.opacity = '.4'; }));
  setTimeout(() => { el.remove(); coinN--; const h = $('hGold'); h.classList.remove('hit2'); void h.offsetWidth; h.classList.add('hit2'); }, 720);
}
let banT = 0;
const U3 = () => (window.W3D && W3D.U) || null;
let hudG = -1, cmbN = 0, cmbT = 0, cmbTO = 0;
const CMBW = ['ナイス！', 'すごい！', 'かっこいい！', 'さいこう！', 'てんさい！！', 'むてき！！！'];
function combo() {
  const now = performance.now(); cmbN = now - cmbT < 1400 ? cmbN + 1 : 1; cmbT = now;
  return; // combo text removed (kept the counter only)
  const el = $('combo'); el.innerHTML = `<span class="n">${cmbN}<small>COMBO</small></span><span class="w">${CMBW[Math.min(CMBW.length - 1, Math.floor((cmbN - 3) / 4))]}</span>`;
  el.className = cmbN >= 20 ? 't3' : cmbN >= 10 ? 't2' : ''; void el.offsetWidth; el.classList.add('on');
  if (cmbN % 5 === 0) Snd.play('up'); clearTimeout(cmbTO); cmbTO = setTimeout(() => { el.className = ''; }, 1500);
}
function bump(id) { const e = $(id); e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); }
function banner(s, big) {
  const b = $('banner'); const [a, ...rest] = s.split('\n');
  b.innerHTML = `<b>${esc(a)}</b>${rest.map(r => `<small>${esc(r)}</small>`).join('')}`;
  b.className = big ? 'on big' : 'on'; clearTimeout(banT); banT = setTimeout(() => b.className = '', 2200);
}

// ---------------- boot ----------------
function setMap(id) {
  STAGE = id; MAP = genMap(id); MAPW = MAP.w; MAPH = MAP.h; PPU = MAP.ppu; SN = Math.sin(MAP.el * Math.PI / 180); CS = Math.cos(MAP.el * Math.PI / 180); CW = 2 * PPU; CH = 2 * PPU * SN;
  buildMap(); computeFlow();
}
let w3dStage = -1;
async function loadStage(id) {
  if (!MAP || MAP.stage !== id) setMap(id);
  if (scene) scene.onStage();
  if (w3dStage !== id) { $('loading').classList.remove('hide'); $('loadTxt').textContent = `${STAGES[id].e} ${STAGES[id].n} をつくっているよ…`; try { await w3dReady; await W3D.build(MAP, THEMES[MAP.theme]); W3D.setGround((x, y) => Math.max(0, hAt(x, y))); w3dStage = id; } catch (e) { console.error('w3d', e); } $('loading').classList.add('hide'); }
}
const w3dReady = new Promise(res => { if (window.W3D) res(); else window.addEventListener('w3d-ready', () => res(), { once: true }); });
fetch('manifest.json' + V).then(r => r.json()).then(m => {
  MF = m; setMap(+(localStorage.getItem('ctd6-stage') || 0) || 0);
  new Phaser.Game({ type: Phaser.AUTO, parent: 'map', width: 480, height: 640, transparent: true, scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, render: { antialias: true, antialiasGL: !IS_MOB }, scene: Main, banner: false });
});
$('bCreate').onclick = host;
$('bJoin').onclick = () => { const c = $('iCode').value.trim().toUpperCase(); if (c.length === 5) join(c); else toast('コードを5もじ いれてね'); };
$('bSolo').onclick = solo;
$('bBack').onclick = () => { if (peer) peer.destroy(); peer = null; conn = null; showLobby('lHome'); };
$('bCredits').onclick = () => showLobby('credits');
$('bRotate').onclick = async () => {
  const iOS = /iPhone|iPod/.test(navigator.userAgent) || (/iPad|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1), standalone = navigator.standalone || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
  if (iOS && !standalone) { $('a2hs').classList.remove('hide'); return; }
  try { const el = document.documentElement; if (!document.fullscreenElement) await (el.requestFullscreen || el.webkitRequestFullscreen).call(el); } catch (e) {}
  try { await screen.orientation.lock('landscape'); toast('よこむきに なったよ 📱'); } catch (e) { toast(/iPhone|iPad/.test(navigator.userAgent) ? '📱 iPhoneは スマホを よこにしてね（がめんロックをオフ）' : '📱 スマホを よこにしてね'); }
  setTimeout(() => scene && scene.layout(), 300);
};
window.addEventListener('orientationchange', () => setTimeout(() => scene && scene.layout(), 350));
$('bCredBack').onclick = () => showLobby('lHome');
$('a2ok').onclick = () => $('a2hs').classList.add('hide');
if (navigator.standalone || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches) $('bRotate').classList.add('hide');
$('bShare').onclick = () => {
  const code = $('codeBig').textContent; if (!code) return;
  const url = location.href.split(/[?#]/)[0] + '?r=' + code, text = '⚔️ いっしょに おしろをまもろう！💞';
  if (navigator.share) navigator.share({ title: 'おうちをまもろう', text, url }).catch(() => {});
  else navigator.clipboard.writeText(url).then(() => toast('🔗 リンクをコピーしたよ')).catch(() => toast(url, 5000));
};
{ const r = new URLSearchParams(location.search).get('r'); if (r && /^[A-Z0-9]{5}$/i.test(r)) { $('iCode').value = r.toUpperCase(); const go = () => scene ? join(r.toUpperCase()) : setTimeout(go, 300); setTimeout(go, 300); } }

// ---------------- developer mode (?dev=1): try any spell at any level, on stationary zombies, in slow motion ----------------
if (DEV) {
  TUTX.i = 99;
  const st = document.createElement('style'); st.textContent = `#devp{position:fixed;left:8px;top:calc(110px + env(safe-area-inset-top));z-index:30;background:rgba(20,10,30,.85);border:2px solid #ff4d6d;border-radius:14px;padding:5px;color:#fff;font:700 11px sans-serif;width:min(250px,46vw);max-height:62vh;overflow:auto;touch-action:pan-y}#devp select{width:100%;font:700 13px sans-serif;padding:5px;border-radius:9px;background:#2a1530;color:#fff;border:1px solid #ff4d6d}
#devp.min>*:not(.dh){display:none}#devp .dh{font-size:12px;color:#ff8fa3;padding:2px 4px;cursor:pointer}#devp .dr{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0}
#devp button{padding:5px 7px;border-radius:9px;background:#ffffff1c;color:#fff;font:700 11px sans-serif;border:0;min-height:0;height:auto;box-shadow:none}#devp button.on{background:#ff4d6d}#devp .cast{flex:1;font-size:15px;padding:9px;background:#ff2a4a}`;
  document.head.appendChild(st);
  let dsp = 'f0', dlv = 1, dtw = 10, dtl = 1; const P = document.createElement('div'); P.id = 'devp'; document.body.appendChild(P);
  const EL = ['fire', 'ice', 'wind', 'stone', 'light', 'dark'];
  const render = () => {
    P.innerHTML = `<div class="dh">🛠 DEV ▾</div><div class="dr"><select id="devSel">${EL.map(el => `<optgroup label="${EE[el]} ${ELN[el]}">${SPIDS.filter(id => spEl(id) === el).map(id => `<option value="${id}"${id === dsp ? ' selected' : ''}>${EE[el]} ${spAt(id, 1).n}</option>`).join('')}</optgroup>`).join('')}</select></div>`
      + `<div class="dr">${[1, 2, 3, 4].map(l => `<button data-l="${l}" class="${l === dlv ? 'on' : ''}">${l === 4 ? 'MAX' : 'Lv' + l}</button>`).join('')}</div>`
      + `<div class="dr"><button class="cast" data-c="1">✨ ${spAt(dsp, dlv).n} ${dlv === 4 ? 'MAX' : 'Lv' + dlv}</button></div>`
      + `<div class="dr"><button data-z="1">🧟+20</button><button data-k="1">🧹</button><button data-w="1">▶Wave</button>${[.25, .5, 1].map(v => `<button data-v="${v}" class="${(window.__vfxTS || 1) === v ? 'on' : ''}">${v}x</button>`).join('')}<button data-zo="1.25">🔍+</button><button data-zo=".8">🔍−</button></div>`
      + `<div style="color:#ff8fa3;font-size:12px;padding:6px 4px 0;border-top:1px solid #ff4d6d66;margin-top:4px">🏰 タワー・へいし テスト</div>` // v104 dev tools for the soldier / gate / spaceship update
      + `<div class="dr">${[10, 11, 12, 13, 14, 15, 16].map(t => `<button data-tt="${t}" class="${t === dtw ? 'on' : ''}">${TWE[t]}</button>`).join('')}</div>`
      + `<div class="dr">${[1, 2, 3, 4].map(l => `<button data-tl="${l}" class="${l === dtl ? 'on' : ''}">${l === 4 ? 'MAX' : 'Lv' + l}</button>`).join('')}</div>`
      + `<div class="dr"><button class="cast" data-tp="1">🏗 ${TW[dtw].n} ${dtl === 4 ? 'MAX' : 'Lv' + dtl}</button></div>`
      + `<div class="dr"><button data-tall="1">🏰 ぜんぶ たてる</button><button data-g5="1">💰+5000</button><button data-prep="1">⏹ じゅんびへ</button></div>`
      + `<div class="dr"><button data-arm="1">🚩 へいし ぜんしゅ×4</button><button data-arm="robot">🤖×3</button><button data-gate="1">🚪 もん+かべ</button></div>`
      + `<div class="dr"><button data-fly="1">🐝 そら+10</button><button data-walk="1">🧟 あるく+15</button><button data-tclr="1">🧹 へいし けす</button></div>`;
  };
  const devHex = (kind, used, ox = 0, oy = 0) => { const h = S.heroes[me]; let best = null, bd = 1e9; for (const o of HEX.values()) { if (used && used.has(o.k) || !canBuild(kind, o)) continue; const d = Math.hypot(o.x - h.x - ox, o.y - h.y - oy); if (d < 1.4) continue; if (d < bd) { bd = d; best = o; } } return best; };
  const devTower = (t, lv, used) => { const o = devHex('t', used); if (!o) return toast('ばしょが ないよ'); used && used.add(o.k); const tw = { id: ++uid, t, q: o.q, r: o.r, lv, br: lv === 4 ? (Math.random() < .5 ? 0 : 1) : 0, own: me, spent: twCost(t), cd: 0 }; tw.hp = tw.max = towerMax(tw); S.towers.push(tw); relink(); fx({ k: 'build', x: o.x, y: o.y, up: lv > 1 ? 1 : 0 }); };
  const devPrep = () => { if (S.status !== 'wave') return; S.enemies = []; S.spawn = []; endWave(); };
  const devArmy = only => { const h = S.heroes[me]; S.gold[me] += 9999; const was = S.status; S.status = 'build';
    let F = (S.flags || []).filter(f => f.p === me).slice(-1)[0]; if (!F || only === 1) { const o = devHex('t', null, 2.4, 0) || hexAt(h.x + 2, h.y); troopAct(me, { a: 'flag', x: r2(o.x), y: r2(o.y) }); F = S.flags.filter(f => f.p === me).slice(-1)[0]; }
    for (const ty of only === 1 ? TTK : [only]) { if (!trLv(ty)[0]) devTower(TT[ty].tw, 1); for (let i = 0; i < (only === 1 ? 4 : 3); i++) troopAct(me, { a: 'tbuy', fl: F.id, ty }); }
    S.status = was; };
  const devGate = () => { const h = S.heroes[me]; const c = devHex('w', null, 0, -2.6); if (!c) return toast('ばしょが ないよ'); S.gold[me] += 999; handle(me, { a: 'gate', q: c.q, r: c.r }); for (const n of c.nb) if (Math.abs(n.y - c.y) < .2 && canBuild('w', n)) handle(me, { a: 'wall', q: n.q, r: n.r }); };
  const spawnDummies = () => { const h = S && S.heroes[me]; if (!h) return; for (let i = 0; i < 20; i++) { const e = spawnEnemy(i % 3 ? 'zq_basic' : 'sk_minion', { x: h.x + 2.6 + Math.random() * 2, y: h.y - 1.2 + Math.random() * 2.4, noSpread: 1 }, Math.max(1, S.wave), true); e.spMul = 0; e.hp = e.max = e.max * 3; } };
  P.onclick = ev => {
    const b = ev.target.closest('button,.dh'); if (!b || !S) return; const d = b.dataset;
    if (b.classList.contains('dh')) { P.classList.toggle('min'); return; }
    if (d.s) dsp = d.s; if (d.l) dlv = +d.l;
    if (d.c) { const h = S.heroes[me]; if (!S.enemies.some(e => Math.hypot(e.x - h.x, e.y - h.y) < 8)) spawnDummies(); h.sl = [{ id: dsp, lv: dlv }, ...h.sl.filter(o => o.id !== dsp)].slice(0, MAXSL); h.cds = h.cds.map(() => 0); castSpell(me, 0); }
    if (d.z) spawnDummies(); if (d.k) { S.enemies = []; S.spawn = []; }
    if (d.w && S.status === 'build') act({ a: 'ready' });
    if (d.tt) dtw = +d.tt; if (d.tl) dtl = +d.tl;
    if (d.tp) devTower(dtw, dtl); if (d.tall) { const u = new Set(); for (const t of [10, 11, 12, 13, 14, 15, 16]) devTower(t, dtl, u); }
    if (d.g5) S.gold[me] += 5000; if (d.prep) devPrep();
    if (d.arm) devArmy(d.arm === '1' ? 1 : d.arm); if (d.gate) devGate(); if (d.tclr) { S.troops = []; S.flags = []; }
    if (d.fly || d.walk) { const h = S.heroes[me]; for (let i = 0; i < (d.fly ? 10 : 15); i++) { const e = spawnEnemy(d.fly ? 'bee' : (i % 3 ? 'zq_basic' : 'sk_minion'), { x: h.x + 4 + Math.random() * 2.5, y: h.y - 1.5 + Math.random() * 3, noSpread: 1 }, Math.max(1, S.wave), true); if (d.fly) e.spMul = 0; } if (S.status === 'build') toast('Wave ちゅうだけ うごくよ ▶Wave'); }
    if (d.v) window.__vfxTS = +d.v; if (d.zo && scene) scene.setZoom(scene.lz * +d.zo);
    render();
  };
  P.onchange = ev => { if (ev.target.id === 'devSel') { dsp = ev.target.value; render(); } };
  render();
}
