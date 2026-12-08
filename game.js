'use strict';
// ===== おうちをまもろう — co-op tower defense for two phones =====
const CELL = 45, COLS = 8, ROWS = 10, W = COLS * CELL, H = ROWS * CELL;
const PRE = 'couple-td-v1-', ANI = ['🐰', '🐻'];
const $ = id => document.getElementById(id);
const rnd = n => Math.floor(Math.random() * n);

// ---------- data ----------
const MAPS = [
  { name: '🌷 おはなばたけ', sub: 'Wave 1–10', pts: [[1,-1],[1,2],[6,2],[6,5],[1,5],[1,8],[5,8],[5,9]], bg: [0xc3eb9f, 0xb5e48c], path: 0xf8e6c0, edge: 0xe2bd7f, dot: 0x8fd16a },
  { name: '❄️ ゆきやま', sub: 'Wave 11–20', pts: [[6,-1],[6,1],[1,1],[1,3],[6,3],[6,6],[2,6],[2,8],[4,8],[4,9]], bg: [0xedf6ff, 0xdbeeff], path: 0xffffff, edge: 0x9fd0fb, dot: 0xb9dcfa },
  { name: '🍭 キャンディじょう', sub: 'Wave 21–30', pts: [[3,-1],[3,2],[6,2],[6,4],[1,4],[1,7],[6,7],[6,9]], bg: [0xffe0ee, 0xffd0e4], path: 0xfff6cc, edge: 0xffc94d, dot: 0xffb3d1 },
];

// own: 0 = 🐰, 1 = 🐻
const TW = [
  { n:'にんじんやぐら', own:0, cost:50,  r:2.6, d:8,  rt:.5, air:1, arrow:1, col:0xff9f43, e:['🥕','🥕','🏰'], b:[['🏹','3れんや'],['🎯','つらぬきや（よろいむし）']], desc:'はやうち・1たいずつ' },
  { n:'アイスのとう',    own:0, cost:70,  r:2.2, d:2,  rt:.9, air:1, slow:.4, col:0x74c0fc, e:['🍨','🍨','🍦'], b:[['🧊','こおりづけ（もっとおそく）'],['🌨️','ふぶき（ぜんぶ）']], desc:'てきをおそくする' },
  { n:'おはなのとう',     own:0, cost:80,  r:1.6, d:6,  rt:1,  air:1, ring:1, col:0xf783ac, e:['🌷','🌷','💐'], b:[['🌹','いばら（2ばい）'],['🌻','ひまわり（とおくまで）']], desc:'まわりぜんぶにあたる' },
  { n:'かみなりぐも',     own:0, cost:110, r:2.4, d:10, rt:1.2,air:1, chain:3, col:0xffd43b, e:['☁️','☁️','⛈️'], b:[['⚡','10たいにとびうつる'],['🌀','あらし（2ばいはやい）']], desc:'つぎつぎとびうつる' },
  { n:'ねむねむおつきさま',   own:0, cost:90,  r:2.2, d:2,  rt:3,  air:1, sleep:1.5, col:0x9775fa, e:['🌙','🌙','🌕'], b:[['💤','ねむりのわ（ぜんぶ）'],['🌌','ながれぼし（つよい）']], desc:'ねむらせる' },
  { n:'はちみつたいほう', own:1, cost:100, r:2.4, d:18, rt:1.6, splash:.9, col:0xfab005, e:['🍯','🍯','🏺'], b:[['🐝','ハチぐんだん（2ばいはやい）'],['💣','おおばくだん（ひろい）']], desc:'まとめてあたる · そらにはとどかない' },
  { n:'はちみつつぼ',     own:1, cost:120, gold:25, col:0xffe066, e:['🪙','🪙','💰'], b:[['🏦','ぎんこう（りそく）'],['🎁','ふくぶくろ']], desc:'Waveごとにコインがもらえる' },
  { n:'パンやのかまど',     own:1, cost:100, r:1.8, d:3,  rt:1, burn:6, splash:.6, col:0xff6b6b, e:['🔥','🔥','🍞'], b:[['🌋','かざん（2ばいもえる）'],['🐉','ドラゴン（そらもOK）']], desc:'もやす · そらにはとどかない' },
  { n:'おおゆみ',       own:1, cost:140, r:4.5, d:45, rt:2.5, air:1, arrow:1, strong:1, col:0x69db7c, e:['🎯','🎯','🏹'], b:[['🔭','スナイパー（とおく）'],['🚀','ロケット（ばくはつ）']], desc:'とおくまでつよい · ボスにきく' },
  { n:'たいこやぐら',     own:1, cost:120, r:1.5, buff:.3, col:0xe599f7, e:['🥁','🥁','🎺'], b:[['🎸','ロックバンド（もっとはやく）'],['🎻','いやしのおんがく（❤️かいふく）']], desc:'となりのタワーをはやくする' },
];

const EN = [
  { n:'ちびゼリー', hp:30, sp:1, gold:4, r:13, col:'#69db7c' },
  { n:'はやゼリー', hp:20, sp:1.9, gold:5, r:11, col:'#4dabf7' },
  { n:'でかゼリー', hp:110, sp:.6, gold:10, r:18, col:'#b197fc' },
  { n:'くもゼリー', hp:40, sp:1.2, gold:7, r:13, col:'#f8f9fa', fly:1 },
  { n:'よろいゼリー', hp:75, sp:.8, gold:9, r:14, col:'#adb5bd', armor:1 },
  { n:'ゼリーリーダー', hp:450, sp:.55, gold:40, r:19, col:'#ff8fab', boss:1, lk:3 },
  { n:'ゼリーキング', hp:2400, sp:.42, gold:150, r:25, col:'#51cf66', boss:2, lk:5, fixed:1 },
  { n:'こおりゼリードラゴン', hp:7000, sp:.45, gold:250, r:25, col:'#99e9f2', boss:2, lk:5, fixed:1, armor:1 },
  { n:'にじいろゼリーこうてい', hp:10000, sp:.45, gold:0, r:27, col:'#ffc9c9', boss:2, lk:10, fixed:1 },
];

const SP = [
  { e:'☄️', n:'ケーキ', own:0, cd:30, target:1 },
  { e:'🧊', n:'こおりのあめ', own:0, cd:45 },
  { e:'💰', n:'コインのあめ', own:1, cd:60 },
  { e:'🛡️', n:'バリア', own:1, cd:60 },
  { e:'💞', n:'ラブパワー', own:2, cd:0 },
];
const EMOS = ['😘','❤️','🥰','😂','😮','😡','👍','🙏'];

// ---------- helpers ----------
let mapPath = null; // {pts:[{x,y}], seg:[...], len, cells:Set, house:{x,y}}
function buildPath(ch) {
  const m = MAPS[ch - 1], pts = m.pts.map(([x, y]) => ({ x: x * CELL + CELL / 2, y: y * CELL + CELL / 2 }));
  const seg = []; let len = 0; const cells = new Set();
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], l = Math.hypot(b.x - a.x, b.y - a.y);
    seg.push({ a, b, l, s: len }); len += l;
    const [x0, y0] = m.pts[i - 1], [x1, y1] = m.pts[i];
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let k = 0; k <= n; k++) {
      const cx = x0 + Math.sign(x1 - x0) * k, cy = y0 + Math.sign(y1 - y0) * k;
      if (cy >= 0) cells.add(cx + ',' + cy);
    }
  }
  const last = m.pts[m.pts.length - 1];
  mapPath = { pts, seg, len, cells, house: { cx: last[0], cy: last[1] } };
}
function posAt(d) {
  const S_ = mapPath.seg;
  for (const s of S_) if (d <= s.s + s.l) { const t = Math.max(0, (d - s.s) / s.l); return { x: s.a.x + (s.b.x - s.a.x) * t, y: s.a.y + (s.b.y - s.a.y) * t, dx: Math.sign(s.b.x - s.a.x) }; }
  const l = S_[S_.length - 1]; return { x: l.b.x, y: l.b.y, dx: 0 };
}
const buildable = (cx, cy) => cx >= 0 && cy >= 0 && cx < COLS && cy < ROWS && !mapPath.cells.has(cx + ',' + cy);
const upCost = tw => Math.round(TW[tw.t].cost * 0.75 * tw.lv);
let HPK = 3, BOSSK = 3, START_GOLD = [150, 1500, 3500];
const hpMul = w => HPK * (1 + 0.12 * (w - 1) + 0.004 * (w - 1) * (w - 1));
function look(t, lv, br) { const B = TW[t]; return lv >= 4 ? B.b[br][0] : B.e[lv - 1]; }

function stats(tw) {
  const B = TW[tw.t], L = tw.lv, m = Math.pow(1.5, L - 1);
  const s = { r: (B.r || 0) + 0.2 * (L - 1), d: (B.d || 0) * m, rt: B.rt || 1, air: B.air, arrow: B.arrow, ring: B.ring,
    splash: B.splash || 0, strong: B.strong, multi: 1, pierce: 0, aoe: 0,
    slow: B.slow ? Math.min(.6, B.slow + .05 * (L - 1)) : 0,
    sleep: B.sleep ? B.sleep + .25 * (L - 1) : 0,
    chain: B.chain ? B.chain + (L - 1) : 0,
    burn: B.burn ? B.burn * m : 0,
    buff: B.buff ? B.buff + .1 * (L - 1) : 0,
    gold: B.gold ? B.gold * L : 0 };
  if (L === 4) {
    const b = tw.br;
    switch (tw.t) {
      case 0: if (b) { s.pierce = 1; s.d *= 1.3; } else s.multi = 3; break;
      case 1: if (b) s.aoe = 1; else s.slow = .65; break;
      case 2: if (b) s.r += 1; else s.d *= 2; break;
      case 3: if (b) s.rt /= 2; else s.chain = 10; break;
      case 4: if (b) { s.d *= 10; } else s.aoe = 1; break;
      case 5: if (b) { s.splash *= 2; s.d *= 1.5; } else s.rt /= 2; break;
      case 6: if (b) s.lucky = 1; else s.bank = 1; break;
      case 7: if (b) { s.r += 1.2; s.air = 1; } else s.burn *= 2; break;
      case 8: if (b) { s.splash = 1; s.d *= .9; } else { s.r += 3; s.d *= 1.5; } break;
      case 9: if (b) s.heal = 1; else s.buff += .3; break;
    }
  }
  return s;
}

// ---------- state ----------
let S = null;            // authoritative (host) or latest snapshot (guest)
let role = 'solo';       // 'host' | 'guest' | 'solo'
let me = 0, peer = null, conn = null, uid = 0, fxq = [];
let unlocked = +(localStorage.getItem('ctd-unl') || 1);
const isAuth = () => role !== 'guest';

function freshState(ch) {
  return { ch, wave: (ch - 1) * 10, status: 'build', hearts: 20, gold: [0, 0].map(() => Math.round(START_GOLD[ch - 1] * (role === 'solo' ? 1.5 : 1))),
    towers: [], enemies: [], spawn: [], spawnT: 0, cds: [0, 0, 0, 0, 0], shieldT: 0, ready: [0, 0], speed: 1,
    love: { used: 0, p: [-99, -99] }, time: 0, solo: role === 'solo', unl: unlocked };
}
function fx(o) { fxq.push(o); if (scene) scene.fx(o); }
function msg(p, s) { fx({ k: 'msg', p, s }); }

function relink() {
  for (const t of S.towers) { t.s = stats(t); t.rm = 1; t.iceCombo = 0; t.burnCombo = 0; t.moonCombo = 0; }
  for (const t of S.towers) for (const o of S.towers) {
    if (o === t) continue;
    const adj = Math.abs(o.x - t.x) <= 1 && Math.abs(o.y - t.y) <= 1;
    if (o.t === 9 && Math.hypot(o.x - t.x, o.y - t.y) <= o.s.r + .01) t.rm += o.s.buff;
    if (adj && t.t === 5 && o.t === 1) t.iceCombo = 1;
    if (adj && t.t === 3 && o.t === 7) t.burnCombo = o.s.burn;
    if (adj && t.t === 8 && o.t === 4) t.moonCombo = 1;
  }
}

function makeWave(w) {
  const ch = Math.ceil(w / 10), n = Math.round(7 + w * 1.3), gap = Math.max(.35, 1 - w * .022), list = [];
  const pool = [0, 0, 0];
  if (w >= 3) pool.push(1); if (w >= 5) pool.push(2);
  if (ch >= 2) pool.push(3, 4, 4); if (ch >= 3) pool.push(1, 2, 3);
  for (let i = 0; i < n; i++) {
    const ty = pool[rnd(pool.length)];
    list.push([gap * (ty === 2 ? 1.6 : 1), ty]);
  }
  if (w % 10 === 0) list.push([2.5, ch === 1 ? 6 : ch === 2 ? 7 : 8]);
  else if (w % 5 === 0) list.push([2, 5]);
  return list;
}

function spawnEnemy(ty, d = 0, w = S.wave) {
  const E = EN[ty], hp = Math.round(E.fixed ? E.hp * BOSSK : E.hp * hpMul(w));
  const e = { id: ++uid, ty, d, hp, max: hp, ph: 0, stunT: 0, slowT: 0, slowF: 0, burnT: 0, burnD: 0, vs: 0, spMul: 1 };
  S.enemies.push(e); return e;
}

function startChapter(ch) {
  S = freshState(ch); buildPath(ch); fxq = [];
  fx({ k: 'chap', ch });
}
function startWave() {
  S.wave++; S.status = 'wave'; S.ready = [0, 0]; S.spawn = makeWave(S.wave); S.spawnT = 1; S.wt = S.spawn.length;
  const w = S.wave, boss = w % 10 === 0 ? EN[[6, 7, 8][Math.ceil(w / 10) - 1]].n : w % 5 === 0 ? EN[5].n : '';
  fx({ k: 'banner', s: `🌊 Wave ${w}` + (boss ? `\n👑 ${boss} があらわれた！` : '') });
}
function endWave() {
  const bonus = 20 + S.wave * 3;
  addGold(bonus);
  for (const t of S.towers) {
    const s = t.s, c = cellCenter(t.x, t.y);
    let g = s.gold || 0;
    if (s.bank) g += Math.min(60, Math.floor(S.gold[t.own] * .1));
    if (s.lucky) g = 10 + rnd(70 + S.wave * 6);
    if (g) { S.gold[t.own] += g; fx({ k: 'txt', x: c.x, y: c.y - 20, s: `+${g}🪙`, c: '#ffe066' }); }
    if (s.heal) { S.hearts = Math.min(30, S.hearts + 1); fx({ k: 'txt', x: c.x, y: c.y - 20, s: '+1❤️', c: '#ff8fab' }); }
  }
  fx({ k: 'banner', s: `✨ Wave ${S.wave} クリア！ +${bonus}🪙` });
  if (S.wave % 10 === 0) {
    S.status = 'cwin';
    unlocked = Math.max(unlocked, Math.min(3, S.ch + 1)); S.unl = unlocked;
    try { localStorage.setItem('ctd-unl', unlocked); } catch (e) {}
  } else S.status = 'build';
}
const cellCenter = (cx, cy) => ({ x: cx * CELL + CELL / 2, y: cy * CELL + CELL / 2 });

function addGold(g) { if (S.solo) S.gold[0] += Math.round(g * 1.5); else { S.gold[0] += g; S.gold[1] += g; } }
function hit(e, amt, s, tw) {
  if (e.hp <= 0) return;
  const E = EN[e.ty];
  if (E.armor && s.arrow && !s.pierce) amt *= .4;
  if (e.stunT > 0) amt *= (tw && tw.moonCombo) ? 3 : 1.5;
  e.hp -= amt;
}
function applyFx(e, s, tw) {
  const boss = EN[e.ty].boss;
  if (s.slow) { e.slowT = 1.6; e.slowF = Math.max(e.slowT > 0 ? e.slowF : 0, s.slow * (boss ? .6 : 1)); }
  if (s.sleep) e.stunT = Math.max(e.stunT, s.sleep * (boss ? .3 : 1));
  const burn = s.burn || (tw && tw.burnCombo) || 0;
  if (burn) { e.burnT = 3; e.burnD = Math.max(e.burnD, burn); }
}

function step(dt) {
  S.time += dt;
  for (let i = 0; i < 5; i++) S.cds[i] = Math.max(0, S.cds[i] - dt);
  S.shieldT = Math.max(0, S.shieldT - dt);
  // spawn
  if (S.spawn.length) {
    S.spawnT -= dt;
    while (S.spawn.length && S.spawnT <= 0) { const [g, ty] = S.spawn.shift(); spawnEnemy(ty); S.spawnT += g; }
  }
  // enemies
  for (const e of S.enemies) {
    const E = EN[e.ty];
    e.stunT = Math.max(0, e.stunT - dt); e.slowT = Math.max(0, e.slowT - dt); if (!e.slowT) e.slowF = 0;
    if (e.burnT > 0) { e.burnT -= dt; e.hp -= e.burnD * dt; }
    const m = e.stunT > 0 ? 0 : (1 - e.slowF);
    e.vs = E.sp * CELL * m * e.spMul;
    e.d += e.vs * dt;
    // boss phases
    if (e.ty === 8) {
      const f = e.hp / e.max, ph = f < .33 ? 2 : f < .66 ? 1 : 0;
      if (ph > e.ph) {
        e.ph = ph; e.spMul = ph === 1 ? 1.3 : 1.6;
        for (let k = 0; k < 4; k++) spawnEnemy(ph === 1 ? 1 : 3, Math.max(0, e.d - 20 - k * 18));
        const p = posAt(e.d); fx({ k: 'boom', x: p.x, y: p.y, r: 60, c: 0xff8cc6 });
        fx({ k: 'banner', s: ph === 1 ? '🌈 こうていがおこった！' : '🌈 さいごのかたち！' });
      }
    }
    if (e.ty === 7 && !e.ph && e.hp < e.max / 2) {
      e.ph = 1; for (let k = 0; k < 3; k++) spawnEnemy(4, Math.max(0, e.d - 20 - k * 20));
    }
  }
  // towers
  for (const tw of S.towers) {
    const s = tw.s;
    if (!s.d && !s.slow && !s.sleep) continue;
    tw.cd = (tw.cd || 0) - dt * tw.rm;
    if (tw.cd > 0) continue;
    const c = cellCenter(tw.x, tw.y), R = s.r * CELL;
    const inR = [];
    for (const e of S.enemies) {
      if (e.hp <= 0 || e.d < 0) continue;
      if (EN[e.ty].fly && !s.air) continue;
      const p = posAt(e.d); if (Math.hypot(p.x - c.x, p.y - c.y) <= R) { e._p = p; inR.push(e); }
    }
    if (!inR.length) { tw.cd = 0; continue; }
    tw.cd = s.rt;
    inR.sort(s.strong ? (a, b) => b.hp - a.hp : (a, b) => b.d - a.d);
    const col = TW[tw.t].col, dmg = s.d * (tw.iceCombo ? 2 : 1);
    if (s.ring || s.aoe) {
      for (const e of inR) { if (s.d) hit(e, dmg, s, tw); applyFx(e, s, tw); }
      fx({ k: 'ring', x: c.x, y: c.y, r: R, c: col, tid: tw.id, t: tw.t });
    } else if (s.chain) {
      let cur = inR[0]; const done = new Set(); const pts = [[c.x, c.y]];
      for (let k = 0; k < s.chain && cur; k++) {
        done.add(cur); hit(cur, dmg * Math.pow(.85, k), s, tw); applyFx(cur, s, tw); pts.push([cur._p.x, cur._p.y]);
        let best = null, bd = 1.6 * CELL;
        for (const e of S.enemies) { if (done.has(e) || e.hp <= 0) continue; const p = posAt(e.d), dd = Math.hypot(p.x - cur._p.x, p.y - cur._p.y); if (dd < bd) { bd = dd; best = e; best._p = p; } }
        cur = best;
      }
      fx({ k: 'zap', pts, tid: tw.id });
    } else {
      const targets = inR.slice(0, s.multi);
      for (const t of targets) {
        if (s.splash) {
          const SR = s.splash * CELL;
          for (const e of S.enemies) { if (e.hp <= 0 || (EN[e.ty].fly && !s.air)) continue; const p = posAt(e.d); if (Math.hypot(p.x - t._p.x, p.y - t._p.y) <= SR) { hit(e, dmg, s, tw); applyFx(e, s, tw); } }
          fx({ k: 'shot', a: [c.x, c.y - 10, t._p.x, t._p.y], c: col, boom: SR, tid: tw.id, t: tw.t, br: tw.lv === 4 ? tw.br : -1 });
        } else {
          hit(t, dmg, s, tw); applyFx(t, s, tw);
          fx({ k: 'shot', a: [c.x, c.y - 10, t._p.x, t._p.y], c: col, tid: tw.id, t: tw.t, br: tw.lv === 4 ? tw.br : -1 });
        }
      }
    }
  }
  // deaths & leaks
  const keep = [];
  for (const e of S.enemies) {
    const E = EN[e.ty];
    if (e.hp <= 0) {
      const p = posAt(e.d), g = E.gold;
      addGold(g);
      fx({ k: 'pop', x: p.x, y: p.y, c: E.col, r: E.r * 1.25, g: E.gold });
      if (E.boss) fx({ k: 'txt', x: p.x, y: p.y - 30, s: `+${g}🪙`, c: '#ffe066' });
      if (e.ty === 6) for (let k = 0; k < 6; k++) keep.push(spawnEnemyDetached(0, Math.max(0, e.d - k * 14)));
      continue;
    }
    if (e.d >= mapPath.len) {
      const h = cellCenter(mapPath.house.cx, mapPath.house.cy);
      if (S.shieldT > 0) fx({ k: 'pop', x: h.x, y: h.y, c: '#a5d8ff', r: 10 });
      else { S.hearts -= (E.lk || 1); fx({ k: 'hurt' }); }
      continue;
    }
    keep.push(e);
  }
  S.enemies = keep;
  if (S.hearts <= 0) { S.hearts = 0; S.status = 'lose'; S.spawn = []; fx({ k: 'banner', s: '💔 おうちがこわれちゃった' }); return; }
  if (!S.spawn.length && !S.enemies.length) endWave();
}
function spawnEnemyDetached(ty, d) {
  const E = EN[ty], hp = Math.round(E.hp * hpMul(S.wave));
  return { id: ++uid, ty, d, hp, max: hp, ph: 0, stunT: 0, slowT: 0, slowF: 0, burnT: 0, burnD: 0, vs: 0, spMul: 1 };
}

function castSpell(p, i, a) {
  const sp = SP[i]; if (!sp) return;
  if (!S.solo && sp.own !== 2 && sp.own !== p) return;
  if (S.status !== 'wave' && i !== 4) return msg(p, 'Wave中だけつかえるよ');
  if (S.cds[i] > 0) return;
  const w = S.wave;
  if (i === 0) {
    const R = 1.4 * CELL;
    for (const e of S.enemies) { const q = posAt(e.d); if (Math.hypot(q.x - a.x, q.y - a.y) <= R) hit(e, 120 + w * 15, {}, null); }
    fx({ k: 'meteor', x: a.x, y: a.y, r: R });
  } else if (i === 1) {
    for (const e of S.enemies) e.stunT = Math.max(e.stunT, EN[e.ty].boss ? 1.5 : 3);
    fx({ k: 'freeze' });
  } else if (i === 2) {
    const g = 100 + w * 5; S.gold[p] += g; fx({ k: 'goldrain', p, g });
  } else if (i === 3) {
    S.shieldT = 10; fx({ k: 'banner', s: '🛡️ バリア 10びょう！' });
  } else if (i === 4) {
    if (S.love.used) return;
    if (S.status !== 'wave') return msg(p, 'Wave中だけつかえるよ');
    S.love.p[p] = S.time;
    if (S.solo || S.time - S.love.p[1 - p] <= 3) {
      S.love.used = 1;
      for (const e of S.enemies) hit(e, EN[e.ty].boss ? e.max * .15 : 300 + w * 25, {}, null);
      S.hearts = Math.min(30, S.hearts + 5);
      fx({ k: 'love' });
    } else msg(1 - p, '💞 あいてがラブパワーをおしたよ！3びょういないにおして！');
    return;
  }
  S.cds[i] = sp.cd;
}

function handle(p, a) {
  if (!S || !a) return;
  const T = S.towers;
  switch (a.a) {
    case 'build': {
      const B = TW[a.t]; if (!B || (!S.solo && B.own !== p)) return;
      if (S.status === 'cwin' || S.status === 'lose' || S.status === 'menu') return;
      if (!buildable(a.x, a.y) || T.some(t => t.x === a.x && t.y === a.y)) return;
      if (S.gold[p] < B.cost) return msg(p, 'コインがたりないよ 🥲');
      S.gold[p] -= B.cost;
      T.push({ id: ++uid, t: a.t, x: a.x, y: a.y, lv: 1, br: 0, own: p, spent: B.cost, cd: 0 });
      relink(); fx({ k: 'build', x: a.x, y: a.y });
      break;
    }
    case 'up': {
      const tw = T.find(t => t.id === a.id); if (!tw || tw.lv >= 4) return;
      const c = upCost(tw); if (S.gold[p] < c) return msg(p, 'コインがたりないよ 🥲');
      if (tw.lv === 3) tw.br = a.br ? 1 : 0;
      S.gold[p] -= c; tw.spent += c; tw.lv++; relink(); fx({ k: 'build', x: tw.x, y: tw.y, up: 1 });
      break;
    }
    case 'sell': {
      const i = T.findIndex(t => t.id === a.id); if (i < 0) return;
      const g = Math.floor(T[i].spent * .7); S.gold[p] += g;
      const c = cellCenter(T[i].x, T[i].y); fx({ k: 'txt', x: c.x, y: c.y, s: `+${g}🪙`, c: '#ffe066' });
      T.splice(i, 1); relink();
      break;
    }
    case 'spell': castSpell(p, a.i, a); break;
    case 'ready':
      if (S.status !== 'build') return;
      S.ready[p] = 1;
      if (S.solo || (S.ready[0] && S.ready[1])) startWave();
      else msg(1 - p, `✅ ${ANI[p]} じゅんびOK`);
      break;
    case 'gift': {
      const n = Math.min(a.n | 0, Math.floor(S.gold[p])); if (n <= 0 || S.solo) return;
      S.gold[p] -= n; S.gold[1 - p] += n; fx({ k: 'gift', p, n });
      break;
    }
    case 'emo': if (EMOS.includes(a.s)) fx({ k: 'emo', s: a.s, p }); break;
    case 'speed': S.speed = S.speed === 1 ? 2 : 1; break;
    case 'chapter':
      if (!['cwin', 'lose', 'menu'].includes(S.status)) return;
      if (a.ch >= 1 && a.ch <= Math.max(unlocked, 1)) startChapter(a.ch);
      break;
  }
}

// ---------- network ----------
function send(o) { if (conn && conn.open) try { conn.send(o); } catch (e) {} }
function snapshot() {
  return { t: 's', ch: S.ch, w: S.wave, st: S.status, h: S.hearts, g: S.gold.map(v => Math.floor(v)), cd: S.cds.map(v => Math.ceil(v)),
    sh: Math.ceil(S.shieldT), rd: S.ready, sp: S.speed, lu: S.love.used, lp: [S.time - S.love.p[0] <= 3 ? 1 : 0, S.time - S.love.p[1] <= 3 ? 1 : 0],
    unl: S.unl, wt: S.wt || 1, wl: S.spawn.length + S.enemies.length, tw: S.towers.map(t => [t.id, t.t, t.x, t.y, t.lv, t.br, t.own, t.spent]),
    en: S.enemies.map(e => [e.id, e.ty, Math.round(e.d), Math.ceil(e.hp), e.max, e.ph, (e.stunT > 0 ? 1 : 0) | (e.slowT > 0 ? 2 : 0) | (e.burnT > 0 ? 4 : 0), Math.round(e.vs * S.speed)]),
    fx: fxq.splice(0) };
}
let guestEn = new Map();
function onSnapshot(m) {
  const prevCh = S && S.ch;
  const en = m.en.map(([id, ty, d, hp, max, ph, f, vs]) => {
    const old = guestEn.get(id);
    return { id, ty, d, vd: old ? old.vd : d, hp, max, ph, stunT: f & 1, slowT: f & 2, burnT: f & 4, vs };
  });
  guestEn = new Map(en.map(e => [e.id, e]));
  S = { ch: m.ch, wave: m.w, status: m.st, hearts: m.h, gold: m.g, cds: m.cd, shieldT: m.sh, ready: m.rd, speed: m.sp,
    love: { used: m.lu, pend: m.lp }, unl: m.unl, wt: m.wt, wl: m.wl, enemies: en, solo: false,
    towers: m.tw.map(([id, t, x, y, lv, br, own, spent]) => ({ id, t, x, y, lv, br, own, spent })) };
  if (m.unl > unlocked) { unlocked = m.unl; try { localStorage.setItem('ctd-unl', unlocked); } catch (e) {} }
  if (prevCh !== S.ch || !mapPath) { buildPath(S.ch); scene && scene.drawMap(); }
  for (const f of m.fx) scene && scene.fx(f);
}

function act(a) {
  if (isAuth()) handle(me, a); else send({ t: 'a', a });
}

function wire(c) {
  conn = c;
  c.on('open', () => {
    if (role === 'host') { if (!S) { S = freshState(1); S.status = 'menu'; buildPath(1); } enterGame(); send(snapshot()); }
    else { enterGame(); }
  });
  c.on('data', m => {
    if (!m || typeof m !== 'object') return;
    if (role === 'host' && m.t === 'a') handle(1, m.a);
    else if (role === 'guest' && m.t === 's') onSnapshot(m);
  });
  c.on('close', () => toast('⚠️ つながりがきれちゃった' + (role === 'guest' ? '。ページをひらきなおしてね' : '。あいてをまっているよ'), 4000));
}
function revive() { if (peer && peer.disconnected && !peer.destroyed) peer.reconnect(); }
document.addEventListener('visibilitychange', () => { if (!document.hidden) revive(); });

function makeCode() { return Array.from({ length: 5 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[rnd(31)]).join(''); }
function host() {
  role = 'host'; me = 0;
  showLobby('lWait'); $('waitTxt').textContent = 'ちょっとまってね...'; $('codeBig').textContent = ''; $('bShare').classList.remove('hide');
  const code = makeCode();
  peer = new Peer(PRE + code);
  peer.on('open', () => { $('codeBig').textContent = code; $('waitTxt').textContent = 'このコードかリンクをあいてにおくってまってね 💌'; });
  peer.on('connection', c => { if (conn && conn.open) { c.on('open', () => c.close()); return; } wire(c); });
  peer.on('disconnected', () => setTimeout(revive, 1500));
  peer.on('error', e => {
    if (e.type === 'unavailable-id') { peer.destroy(); return host(); }
    if (!(conn && conn.open)) toast('まだつながらないよ（' + e.type + ')', 3000);
  });
}
function join(code) {
  role = 'guest'; me = 1;
  showLobby('lWait'); $('waitTxt').textContent = 'つないでいるよ... 💞'; $('codeBig').textContent = code; $('bShare').classList.add('hide');
  peer = new Peer();
  peer.on('open', () => { if (!conn) wire(peer.connect(PRE + code, { reliable: true })); });
  peer.on('disconnected', () => setTimeout(revive, 1500));
  peer.on('error', e => {
    toast(e.type === 'peer-unavailable' ? 'へやがみつからないよ。コードをかくにんしてね' : 'つながらないよ（' + e.type + ')', 3500);
    if (!(conn && conn.open)) { peer.destroy(); peer = null; conn = null; showLobby('lHome'); }
  });
}
function solo() {
  role = 'solo'; me = 0;
  S = freshState(1); S.status = 'menu'; buildPath(1); enterGame();
}

// ---------- UI ----------
let sel = null, arm = -1, lastHurt = 0;
function showLobby(id) { $('lobby').classList.remove('hide'); ['lHome', 'lWait'].forEach(s => $(s).classList.toggle('hide', s !== id)); }
function enterGame() { $('lobby').classList.add('hide'); $('app').classList.remove('hide'); [30, 250, 700].forEach(t => setTimeout(() => scene && scene.layout(true), t)); }
let toastT = 0;
function toast(s, ms = 1800) { const t = $('toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
function closeSheet() { $('sheet').classList.add('hide'); sel = null; scene && scene.select(null); }
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function openBuild(cx, cy) {
  sel = { cx, cy }; scene.select(sel);
  const g = S.gold[me];
  let h = `<h3><span>🏗️ タワーをたてる · 🪙${Math.floor(g)}</span><button class="x" data-x>✕</button></h3><div class="grid5">`;
  TW.forEach((B, i) => {
    const mine = S.solo || B.own === me;
    h += `<button class="tcard ${mine ? '' : 'other'} ${mine && g < B.cost ? 'no' : ''}" data-t="${i}"><img src="${Art.towerIcon(i, 1, 0, cssCol(B.col))}">${esc(B.n)}<br><i>${mine ? '🪙' + B.cost : ANI[B.own] + ' がたてる'}</i></button>`;
  });
  h += `</div><div class="desc" id="tdesc">${S.solo ? '' : `あなたは ${ANI[me]} · あおいのは ${ANI[1 - me]} のタワー`}</div>`;
  const sh = $('sheet'); sh.innerHTML = h; sh.classList.remove('hide');
  sh.querySelectorAll('[data-t]').forEach(b => b.onclick = () => {
    const i = +b.dataset.t, B = TW[i];
    if (!(S.solo || B.own === me)) { $('tdesc').textContent = `${B.e[0]} ${B.n}：${B.desc} — ${ANI[B.own]} にたててもらおう`; return; }
    if (S.gold[me] < B.cost) { $('tdesc').textContent = `${B.e[0]} ${B.desc} · コインがたりないよ`; return; }
    act({ a: 'build', t: i, x: cx, y: cy }); closeSheet();
  });
}
function openTower(tw) {
  sel = { cx: tw.x, cy: tw.y, id: tw.id }; scene.select(sel, stats(tw).r);
  const B = TW[tw.t], s = stats(tw), g = S.gold[me];
  const info = [];
  if (s.d) info.push(`⚔️ ${Math.round(s.d)}`);
  if (s.r) info.push(`📏 ${s.r.toFixed(1)}`);
  if (s.gold) info.push(`🪙 +${s.gold}/wave`);
  if (s.buff) info.push(`⏩ +${Math.round(s.buff * 100)}%`);
  let h = `<h3><span>${esc(B.n)} · Lv${tw.lv} <small style="opacity:.6">${ANI[tw.own]}</small></span><button class="x" data-x>✕</button></h3>
    <div class="tw"><img src="${Art.towerIcon(tw.t, tw.lv, tw.lv >= 4 ? tw.br : 0, cssCol(B.col))}"><div class="desc">${esc(B.desc)}<br>${info.join(' · ')}</div></div>`;
  if (tw.lv < 3) h += `<div class="row"><button class="mint" data-up ${g < upCost(tw) ? 'disabled' : ''}>⬆️ Lv${tw.lv + 1} · 🪙${upCost(tw)}</button><button class="sell" data-sell>💰 うる +${Math.floor(tw.spent * .7)}</button></div>`;
  else if (tw.lv === 3) h += `<div class="desc">⭐ Lv4 のすがたをえらんでね（🪙${upCost(tw)}）</div><div class="brs">${B.b.map((b, i) => `<button data-br="${i}" ${g < upCost(tw) ? 'disabled' : ''}><img src="${Art.towerIcon(tw.t, 4, i, cssCol(B.col))}">${esc(b[1])}</button>`).join('')}</div><div class="row"><button class="sell" data-sell>💰 うる +${Math.floor(tw.spent * .7)}</button></div>`;
  else h += `<div class="desc">👑 さいだいレベル！</div><div class="row"><button class="sell" data-sell>💰 うる +${Math.floor(tw.spent * .7)}</button></div>`;
  const sh = $('sheet'); sh.innerHTML = h; sh.classList.remove('hide');
  const up = sh.querySelector('[data-up]'); if (up) up.onclick = () => { act({ a: 'up', id: tw.id }); closeSheet(); };
  sh.querySelectorAll('[data-br]').forEach(b => b.onclick = () => { act({ a: 'up', id: tw.id, br: +b.dataset.br }); closeSheet(); });
  sh.querySelector('[data-sell]').onclick = () => { act({ a: 'sell', id: tw.id }); closeSheet(); };
}
$('sheet').addEventListener('click', e => { if (e.target.closest('[data-x]')) closeSheet(); });

function onMapTap(x, y) {
  if (!S || !mapPath || ['menu', 'cwin', 'lose'].includes(S.status)) return;
  $('emoBox').classList.add('hide');
  if (arm >= 0) { act({ a: 'spell', i: arm, x, y }); arm = -1; renderSpells(true); return; }
  const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
  const tw = S.towers.find(t => t.x === cx && t.y === cy);
  if (tw) return openTower(tw);
  if (buildable(cx, cy)) return openBuild(cx, cy);
  closeSheet();
}

// spells bar
const spBtns = SP.map((sp, i) => {
  const b = document.createElement('button'); b.className = 'sp';
  b.innerHTML = `${sp.e}<small>${sp.n}</small><div class="cd"></div><div class="cdt"></div>`;
  b.onclick = () => {
    if (!S || S.status === 'menu') return;
    if (!S.solo && sp.own !== 2 && sp.own !== me) return toast(`${sp.e} ${sp.n} は ${ANI[sp.own]} のまほうだよ`);
    if (S.cds[i] > 0) return;
    if (i === 4 && S.love.used) return toast('💞 1かいだけつかえるよ');
    if (sp.target) { arm = arm === i ? -1 : i; if (arm >= 0) toast('☄️ おとすばしょをタップしてね'); renderSpells(true); return; }
    act({ a: 'spell', i, x: 0, y: 0 });
    if (i === 4 && !S.solo) toast('💞 あいてにも3びょういないにおしてもらおう！', 2500);
  };
  $('spells').appendChild(b); return b;
});
function renderSpells() {
  if (!S) return;
  SP.forEach((sp, i) => {
    const b = spBtns[i], cd = S.cds[i] || 0, mine = S.solo || sp.own === 2 || sp.own === me;
    b.classList.toggle('lock', !mine || (i === 4 && !!S.love.used));
    b.classList.toggle('arm', arm === i);
    b.querySelector('.cd').style.height = (sp.cd && cd > 0 ? cd / sp.cd * 100 : 0) + '%';
    b.querySelector('.cdt').textContent = cd > 0 ? Math.ceil(cd) : '';
    const pend = S.love.pend ? S.love.pend[1 - me] : (S.time - S.love.p[1 - me] <= 3);
    b.classList.toggle('pulse', i === 4 && !S.love.used && !!pend);
  });
}
$('bMute').textContent = Snd.muted ? '🔇' : '🔊';
$('bMute').onclick = () => { Snd.setMuted(!Snd.muted); $('bMute').textContent = Snd.muted ? '🔇' : '🔊'; };
document.addEventListener('click', e => { if (e.target.closest('button')) Snd.play('tap'); });
document.querySelectorAll('img[data-sp]').forEach(img => img.src = Art.spriteURL(img.dataset.sp));
$('bReady').onclick = () => { if (S && S.status === 'build') act({ a: 'ready' }); };
$('bSpeed').onclick = () => act({ a: 'speed' });
$('bGift').onclick = () => {
  if (!S || S.solo) return toast('ひとりのときはいらないよ');
  const sh = $('sheet');
  sh.innerHTML = `<h3><span>💸 ${ANI[1 - me]} にコインをおくる · 🪙${Math.floor(S.gold[me])}</span><button class="x" data-x>✕</button></h3><div class="row">${[20, 50, 100, 200].map(n => `<button data-g="${n}">🪙${n}</button>`).join('')}</div>`;
  sh.classList.remove('hide');
  sh.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { act({ a: 'gift', n: +b.dataset.g }); closeSheet(); });
};
$('emoBox').innerHTML = EMOS.map(e => `<button>${e}</button>`).join('');
$('emoBox').querySelectorAll('button').forEach(b => b.onclick = () => { act({ a: 'emo', s: b.textContent }); $('emoBox').classList.add('hide'); });
$('bEmo').onclick = () => $('emoBox').classList.toggle('hide');

let overKey = '';
function renderHud() {
  if (!S) return;
  $('hHeart').textContent = `❤️ ${S.hearts}` + (S.shieldT > 0 ? ' 🛡️' : '');
  $('hWave').textContent = `🌊 ${S.wave}/30` + (S.status === 'wave' ? ` · のこり${S.wl ?? (S.spawn.length + S.enemies.length)}` : '');
  { const wl = S.wl ?? ((S.spawn ? S.spawn.length : 0) + S.enemies.length), wt = S.wt || 1; $('prog').firstChild.style.width = (S.status === 'wave' ? Math.max(0, Math.min(1, 1 - wl / wt)) * 100 : S.status === 'build' ? 0 : 100) + '%'; }
  $('hGold').textContent = `${S.solo ? '' : ANI[me]} 🪙${Math.floor(S.gold[me])}`;
  $('hPart').textContent = S.solo ? '🎮' : `${ANI[1 - me]} 🪙${Math.floor(S.gold[1 - me])}`;
  const r = $('bReady');
  if (S.status === 'build') {
    const mine = S.ready[me], other = S.ready[1 - me];
    r.disabled = !!mine;
    r.textContent = mine ? '⏳ あいてをまってるよ' : (other ? '▶ スタート（あいてはOK ✅）' : `▶ Wave ${S.wave + 1} スタート`);
  } else { r.disabled = true; r.textContent = S.status === 'wave' ? '⚔️ たたかいちゅう！' : '...'; }
  $('bSpeed').textContent = S.speed === 2 ? '⏩2' : '⏩';
  renderSpells();
  // overlays
  const k = S.status + S.ch + S.wave + unlocked;
  if (k === overKey) return; overKey = k;
  const ov = $('over'), box = $('overBox');
  if (!['menu', 'cwin', 'lose'].includes(S.status)) { ov.classList.add('hide'); return; }
  closeSheet();
  if (S.status === 'cwin') Snd.play('win'); else if (S.status === 'lose') Snd.play('lose');
  const hero = (m) => `<div class="hero"><img src="${Art.spriteURL('bunny')}"><img class="h" src="${Art.spriteURL(m || 'house')}"><img src="${Art.spriteURL('bear')}"></div>`;
  let h = '';
  if (S.status === 'menu') h = `${hero()}<h1>マップをえらんでね</h1><p>${S.solo ? '' : 'どっちがえらんでもOK'}</p>`;
  else if (S.status === 'cwin') h = S.ch === 3 ? `${hero()}<h1>かったよ！🎉</h1><p>Wave 30 ぜんぶクリア！おうちをまもりきったよ。<br>ふたりならなんでものりこえられる 💞</p>` : `${hero()}<h1>${MAPS[S.ch - 1].name} クリア！</h1><p>❤️ のこり ${S.hearts} · ${'⭐'.repeat(S.hearts >= 15 ? 3 : S.hearts >= 8 ? 2 : 1)}<br>つぎのマップがひらいたよ</p>`;
  else h = `${hero()}<h1>まけちゃった</h1><p>Wave ${S.wave} でおうちがこわれちゃった。<br>コンボ（❄️+🍯、⚡+🔥、🌙+🎯）をためしてみて！</p>`;
  MAPS.forEach((m, i) => {
    const ok = i + 1 <= unlocked;
    h += `<button class="chap c${i + 1}" data-ch="${i + 1}" ${ok ? '' : 'disabled'}><b>${ok ? m.name.split(' ')[0] : '🔒'}</b><span>${m.name.split(' ').slice(1).join(' ')}<small>${m.sub}${S.status !== 'menu' && i + 1 === S.ch ? ' · もういちど' : ''}</small></span></button>`;
  });
  box.innerHTML = h; ov.classList.remove('hide');
  box.querySelectorAll('[data-ch]').forEach(b => b.onclick = () => act({ a: 'chapter', ch: +b.dataset.ch }));
}

// ---------- Phaser scene ----------
let scene = null, GH = H, OY = 0;
const FONT = '"M PLUS Rounded 1c","Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif';
const TS = .46; // tower sprite scale
function cssCol(n) { return '#' + n.toString(16).padStart(6, '0'); }
const SHOT_SND = { 0: 'pew', 1: 'ice', 2: 'pop', 3: 'zap', 4: 'ice', 5: 'thud', 7: 'thud', 8: 'pew' };
function projKey(t, br) { return t === 8 && br === 1 ? 'p9' : ({ 0: 'p0', 1: 'p1', 5: 'p5', 7: 'p7', 8: 'p8' }[t] || 'pstar'); }

class Main extends Phaser.Scene {
  constructor() { super('main'); }
  tex(key, fn) { if (!this.textures.exists(key)) this.textures.addCanvas(key, fn()); return key; }
  create() {
    scene = this;
    EN.forEach((E, i) => { for (let p = 0; p < (i === 8 ? 3 : 1); p++) this.tex('en' + i + '_' + p, () => Art.jelly(E, p)); });
    for (const k of Object.keys(Art.sprites)) this.tex(k, Art.sprites[k]);
    this.tex('dot', () => { const cv = document.createElement('canvas'); cv.width = cv.height = 12; const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.beginPath(); c.arc(6, 6, 6, 0, 7); c.fill(); return cv; });
    this.tex('cshadow', () => { const cv = document.createElement('canvas'); cv.width = 220; cv.height = 130; const c = cv.getContext('2d'); const g = c.createRadialGradient(110, 65, 10, 110, 65, 105); g.addColorStop(0, 'rgba(70,50,100,.55)'); g.addColorStop(1, 'rgba(70,50,100,0)'); c.fillStyle = g; c.translate(0, 65); c.scale(1, .6); c.beginPath(); c.arc(110, 0, 105, 0, 7); c.fill(); return cv; });
    this.bg = null;
    this.gate = this.add.image(0, 0, 'gate').setScale(.5).setDepth(1).setOrigin(.5, 1);
    this.house = this.add.image(0, 0, 'house').setScale(.42).setDepth(7).setOrigin(.5, .8);
    this.chars = [this.add.image(0, 0, 'bunny').setDepth(7), this.add.image(0, 0, 'bear').setDepth(7)];
    this.selG = this.add.graphics().setDepth(2);
    this.shadowG = this.add.graphics().setDepth(3.5);
    this.shieldG = this.add.graphics().setDepth(7.5);
    this.enemyG = this.add.graphics().setDepth(9);
    this.clouds = [0, 1, 2].map(i => this.add.image(Math.random() * W, 0, 'cshadow').setDepth(12).setAlpha(.13).setScale(1.3 + i * .35));
    this.towers = new Map(); this.enemies = new Map();
    this.input.on('pointerdown', p => onMapTap(p.worldX, p.worldY));
    this.hudT = 0; this.netT = 0;
    window.addEventListener('resize', () => setTimeout(() => this.layout(), 60));
    this.layout();
  }
  layout(force) {
    const el = $('map'), cw = el.clientWidth, ch = el.clientHeight;
    if (!cw || !ch) return;
    const gh = Math.max(H, Math.round(W * ch / cw));
    if (gh !== GH || force || !this.bg) {
      GH = gh; OY = Math.round((GH - H) / 2);
      this.scale.setGameSize(W, GH); this.cameras.main.setSize(W, GH); this.cameras.main.setScroll(0, -OY);
      this.clouds.forEach((c, i) => c.y = -OY + GH * (i + .5) / 3);
      this.drawMap();
    }
    this.scale.refresh();
  }
  drawMap() {
    if (!mapPath || !this.house) return;
    const ch = S ? S.ch : 1;
    if (this.bg) { this.bg.destroy(); this.bg = null; }
    if (this.textures.exists('bg')) this.textures.remove('bg');
    this.textures.addCanvas('bg', Art.background(ch, W, H, GH, OY, CELL, mapPath.pts, (x, y) => mapPath.cells.has(x + ',' + y)));
    this.bg = this.add.image(0, -OY, 'bg').setOrigin(0).setScale(.5).setDepth(0);
    const h = cellCenter(mapPath.house.cx, mapPath.house.cy); this.house.setPosition(h.x, h.y + 6);
    const p0 = mapPath.pts[0]; this.gate.setPosition(p0.x, p0.y + 26);
    const room = OY - 6, s = Math.min(.42, room / 140);
    this.chars.forEach((c, i) => { c.setVisible(room > 36).setScale(s).setPosition(Math.min(W - 24, Math.max(24, h.x + (i ? 1 : -1) * 32)), H + 6 + room / 2); c.baseY = c.y; });
    for (const v of this.towers.values()) v.c.destroy(); this.towers.clear();
    for (const v of this.enemies.values()) v.destroy(); this.enemies.clear();
  }
  select(s, r) {
    const g = this.selG; g.clear(); if (!s) return;
    const c = cellCenter(s.cx, s.cy);
    if (r) { g.fillStyle(0xffffff, .22).fillCircle(c.x, c.y, r * CELL); g.lineStyle(3, 0xffffff, .9).strokeCircle(c.x, c.y, r * CELL); }
    g.lineStyle(6, 0x4a3b5c, 1).strokeRoundedRect(s.cx * CELL + 3, s.cy * CELL + 3, CELL - 6, CELL - 6, 10);
    g.lineStyle(3, 0xff7aa8, 1).strokeRoundedRect(s.cx * CELL + 3, s.cy * CELL + 3, CELL - 6, CELL - 6, 10);
  }
  recoil(id) {
    const v = id && this.towers.get(id); if (!v || v.recoil) return;
    v.recoil = true;
    this.tweens.add({ targets: v.head, scaleY: TS * .78, scaleX: TS * 1.14, duration: 70, yoyo: true, ease: 'Quad.Out', onComplete: () => { v.recoil = false; } });
  }
  syncTowers() {
    const seen = new Set(), now = this.time.now; this.shadowG.clear();
    for (const tw of S.towers) {
      seen.add(tw.id);
      let v = this.towers.get(tw.id);
      const key = tw.lv + ':' + tw.br, c = cellCenter(tw.x, tw.y);
      if (!v) {
        const base = this.add.image(0, 9, 'dot').setScale(TS), head = this.add.image(0, 8, 'dot').setScale(TS).setOrigin(.5, .82);
        const cont = this.add.container(c.x, c.y, [base, head]).setDepth(4 + tw.y * .01);
        v = { c: cont, base, head, key: '' }; this.towers.set(tw.id, v);
        cont.setScale(.2); this.tweens.add({ targets: cont, scale: 1, duration: 320, ease: 'Back.Out' });
      }
      if (v.key !== key) {
        if (v.key) { v.c.setScale(1.3); this.tweens.add({ targets: v.c, scale: 1, duration: 380, ease: 'Back.Out' }); this.sparkle(c.x, c.y); }
        v.key = key;
        const br = tw.lv >= 4 ? tw.br : 0;
        v.base.setTexture(this.tex(`tb${tw.t}_${tw.lv}_${br}`, () => Art.base(cssCol(TW[tw.t].col), tw.lv, br)));
        v.head.setTexture(this.tex(`th${tw.t}_${tw.lv}_${br}`, () => Art.head(tw.t, tw.lv, br)));
      }
      if (!v.recoil) { const k = Math.sin(now / 380 + tw.id * 1.7); v.head.scaleY = TS * (1 + k * .035); v.head.scaleX = TS * (1 - k * .025); }
      this.shadowG.fillStyle(0x4a3b5c, .2).fillEllipse(c.x, c.y + 19, 40, 9);
    }
    for (const [id, v] of this.towers) if (!seen.has(id)) {
      this.tweens.add({ targets: v.c, scale: 0, alpha: 0, duration: 220, ease: 'Back.In', onComplete: () => v.c.destroy() });
      this.towers.delete(id);
    }
  }
  syncEnemies(dt) {
    const seen = new Set(), g = this.enemyG, sg = this.shadowG, now = this.time.now; g.clear();
    for (const e of S.enemies) {
      if (role === 'guest') { e.d += e.vs * dt; e.vd += (e.d - e.vd) * Math.min(1, dt * 12); } else e.vd = e.d;
      if (e.vd < -5) continue;
      seen.add(e.id);
      const E = EN[e.ty], key = 'en' + e.ty + '_' + (e.ty === 8 ? e.ph : 0), R = E.r * 1.25;
      let s = this.enemies.get(e.id);
      if (!s) { s = this.add.image(0, 0, key).setDepth(8).setScale(.5).setAlpha(0); this.enemies.set(e.id, s); this.tweens.add({ targets: s, alpha: 1, duration: 250 }); }
      if (s.texture.key !== key) { s.setTexture(key); this.fx({ k: 'pop', x: s.x, y: s.y, c: '#ffffff', r: 30 }); }
      const p = posAt(e.vd), hop = Math.abs(Math.sin(now / 170 + e.id)), fy = E.fly ? -12 + Math.sin(now / 200 + e.id) * 4 : -hop * 4;
      s.setPosition(p.x, p.y + fy - 4).setDepth(8 + p.y * .001);
      if (p.dx) s.setFlipX(p.dx < 0);
      const sq = E.fly ? 0 : (1 - hop) * .12;
      s.scaleX = .5 * (1 + sq); s.scaleY = .5 * (1 - sq);
      s.setAlpha(e.stunT ? .7 : s.alpha);
      sg.fillStyle(0x4a3b5c, E.fly ? .12 : .2).fillEllipse(p.x, p.y + R * .55, R * (E.fly ? 1.2 : 1.6) * (1 - hop * .15), 7);
      const bw = Math.max(26, R * 1.8), by = p.y + fy - R - 14;
      if (e.hp < e.max || E.boss) {
        g.fillStyle(0x4a3b5c, 1).fillRoundedRect(p.x - bw / 2 - 2, by - 2, bw + 4, 8, 4);
        const f = Math.max(0, e.hp / e.max); g.fillStyle(f > .5 ? 0x5fd38d : f > .25 ? 0xfcc419 : 0xff6b6b, 1).fillRoundedRect(p.x - bw / 2, by, Math.max(3, bw * f), 4, 2);
      }
      if (e.slowT) g.lineStyle(3, 0x74c0fc, .9).strokeEllipse(p.x, p.y + R * .5, R * 2, 10);
      if (e.burnT) { g.fillStyle(0xff922b, 1).fillCircle(p.x + R * .6, p.y - R * .5 + Math.sin(now / 70) * 2, 3.5); g.fillStyle(0xffe066, 1).fillCircle(p.x + R * .6, p.y - R * .45 + Math.sin(now / 70) * 2, 1.8); }
      if (e.stunT) for (let k = 0; k < 3; k++) { const a = now / 280 + k * 2.1; g.fillStyle(0xffe066, 1).fillCircle(p.x + Math.cos(a) * R * .8, by - 5 + Math.sin(a) * 3, 2.6); }
    }
    for (const [id, s] of this.enemies) if (!seen.has(id)) { s.destroy(); this.enemies.delete(id); }
  }
  sparkle(x, y) {
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2, d = this.add.image(x, y, 'pstar').setScale(.3).setDepth(20);
      this.tweens.add({ targets: d, x: x + Math.cos(a) * 34, y: y + Math.sin(a) * 34, angle: 180, alpha: 0, scale: .1, duration: 520, ease: 'Cubic.Out', onComplete: () => d.destroy() });
    }
  }
  text(x, y, s, size = 16, col = '#fff', stroke = 6) {
    return this.add.text(x, y, s, { fontFamily: FONT, fontSize: size + 'px', fontStyle: '800', color: col, stroke: '#4a3b5c', strokeThickness: stroke, padding: { x: 4, y: 4 }, align: 'center' }).setOrigin(.5);
  }
  floatText(x, y, s, c = '#fff', size = 16) {
    const t = this.text(x, y, s, size, c, 5).setDepth(30).setScale(.6);
    this.tweens.add({ targets: t, scale: 1, duration: 180, ease: 'Back.Out' });
    this.tweens.add({ targets: t, y: y - 36, alpha: 0, delay: 350, duration: 800, ease: 'Cubic.Out', onComplete: () => t.destroy() });
  }
  rain(chars, n) {
    for (let i = 0; i < n; i++) { const t = this.add.text(rnd(W), -OY - 20 - rnd(90), chars[rnd(chars.length)], { fontSize: 18 + rnd(10) + 'px', padding: { x: 2, y: 2 } }).setDepth(37); this.tweens.add({ targets: t, y: H + OY + 20, angle: rnd(360), duration: 1000 + rnd(700), onComplete: () => t.destroy() }); }
  }
  flash(col, a, ms) { const r = this.add.rectangle(W / 2, H / 2, W, GH, col, a).setDepth(36); this.tweens.add({ targets: r, alpha: 0, duration: ms, onComplete: () => r.destroy() }); }
  fx(f) {
    switch (f.k) {
      case 'shot': {
        this.recoil(f.tid); Snd.play(SHOT_SND[f.t] || 'pew');
        const [x1, y1, x2, y2] = f.a, key = projKey(f.t, f.br), a = Math.atan2(y2 - y1, x2 - x1);
        const d = this.add.image(x1, y1 - 6, key).setScale(.5).setDepth(15);
        if (key === 'p0') d.setRotation(a + Math.PI); else if (key === 'p8' || key === 'p9') d.setRotation(a);
        const spin = !['p0', 'p8', 'p9'].includes(key);
        this.tweens.add({ targets: d, x: x2, y: y2, angle: spin ? 360 : d.angle, duration: Math.min(220, 70 + Math.hypot(x2 - x1, y2 - y1) * .9), onComplete: () => {
          d.destroy();
          if (f.boom) this.fx({ k: 'boom', x: x2, y: y2, r: f.boom, c: f.c });
          else { const h = this.add.image(x2, y2, 'dot').setTint(f.c).setScale(.9).setDepth(16); this.tweens.add({ targets: h, scale: 1.8, alpha: 0, duration: 160, onComplete: () => h.destroy() }); }
        } });
        break;
      }
      case 'boom': {
        Snd.play('boom');
        const g = this.add.graphics().setDepth(14); g.fillStyle(f.c, .5).fillCircle(0, 0, f.r); g.lineStyle(4, 0xffffff, .9).strokeCircle(0, 0, f.r); g.setPosition(f.x, f.y).setScale(.3);
        this.tweens.add({ targets: g, scale: 1, alpha: 0, duration: 320, ease: 'Cubic.Out', onComplete: () => g.destroy() });
        for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, s = this.add.image(f.x, f.y, 'dot').setTint(0xffe066).setScale(.6).setDepth(16); this.tweens.add({ targets: s, x: f.x + Math.cos(a) * f.r, y: f.y + Math.sin(a) * f.r, alpha: 0, duration: 300, onComplete: () => s.destroy() }); }
        break;
      }
      case 'ring': {
        this.recoil(f.tid); Snd.play(SHOT_SND[f.t] || 'pop');
        const g = this.add.graphics().setDepth(3); g.lineStyle(6, f.c, .85).strokeCircle(0, 0, f.r); g.fillStyle(f.c, .18).fillCircle(0, 0, f.r); g.setPosition(f.x, f.y).setScale(.2);
        this.tweens.add({ targets: g, scale: 1, alpha: 0, duration: 380, ease: 'Cubic.Out', onComplete: () => g.destroy() });
        break;
      }
      case 'zap': {
        this.recoil(f.tid); Snd.play('zap');
        const g = this.add.graphics().setDepth(15);
        for (const [w, c] of [[8, 0x4a3b5c], [5, 0xfff3bf], [2, 0xffd43b]]) { g.lineStyle(w, c, 1); g.beginPath(); g.moveTo(f.pts[0][0], f.pts[0][1] - 10); for (let i = 1; i < f.pts.length; i++) { const [a, b] = f.pts[i - 1], [x, y] = f.pts[i]; g.lineTo((a + x) / 2 + ((i * 37) % 11) - 5, (b + y) / 2 + ((i * 53) % 11) - 5); g.lineTo(x, y); } g.strokePath(); }
        this.tweens.add({ targets: g, alpha: 0, duration: 220, onComplete: () => g.destroy() });
        break;
      }
      case 'pop': {
        Snd.play('pop');
        const col = parseInt(String(f.c).replace('#', ''), 16), n = f.r > 18 ? 16 : 8;
        const sp = this.add.graphics().setDepth(3); sp.fillStyle(col, .55).fillEllipse(0, 0, f.r * 2.4, f.r * 1.1); sp.setPosition(f.x, f.y + 6);
        this.tweens.add({ targets: sp, alpha: 0, scaleX: 1.3, delay: 300, duration: 700, onComplete: () => sp.destroy() });
        for (let i = 0; i < n; i++) {
          const a = Math.random() * 6.28, d = this.add.image(f.x, f.y, 'dot').setTint(col).setScale(.5 + Math.random() * .5).setDepth(16), dist = f.r + Math.random() * f.r * 1.2;
          this.tweens.add({ targets: d, x: f.x + Math.cos(a) * dist, y: f.y + Math.sin(a) * dist - 10, alpha: 0, scale: .1, duration: 450, ease: 'Cubic.Out', onComplete: () => d.destroy() });
        }
        if (f.g) {
          const cn = this.add.image(f.x, f.y, 'coin').setScale(.45).setDepth(31);
          this.tweens.add({ targets: cn, y: f.y - 24, duration: 220, ease: 'Quad.Out', onComplete: () => this.tweens.add({ targets: cn, x: 70, y: -OY + 6, scale: .3, duration: 420, ease: 'Cubic.In', onComplete: () => { cn.destroy(); Snd.play('coin'); } }) });
        }
        break;
      }
      case 'txt': this.floatText(f.x, f.y, f.s, f.c); break;
      case 'build': { const c = cellCenter(f.x, f.y); this.sparkle(c.x, c.y); Snd.play(f.up ? 'up' : 'build'); if (f.up) this.floatText(c.x, c.y - 26, 'Level Up!', '#ffe066', 14); break; }
      case 'hurt': {
        const now = this.time.now; if (now - lastHurt > 250) { lastHurt = now; this.cameras.main.shake(160, .008); Snd.play('hurt'); }
        this.tweens.add({ targets: this.house, scaleX: .5, scaleY: .36, duration: 90, yoyo: true });
        if (navigator.vibrate) try { navigator.vibrate(40); } catch (e) {}
        break;
      }
      case 'banner': {
        if (f.s.startsWith('🌊')) Snd.play('wave');
        const t = this.text(W / 2, H * .42, f.s, 24, '#fff', 8).setDepth(40).setScale(.4).setAlpha(0);
        this.tweens.add({ targets: t, scale: 1, alpha: 1, duration: 300, ease: 'Back.Out' });
        this.tweens.add({ targets: t, alpha: 0, y: t.y - 30, delay: 1500, duration: 400, onComplete: () => t.destroy() });
        break;
      }
      case 'meteor': {
        const t = this.add.text(f.x, -OY - 40, '🎂', { fontSize: '46px', padding: { x: 4, y: 4 } }).setOrigin(.5).setDepth(35);
        this.tweens.add({ targets: t, y: f.y, angle: 360, duration: 430, ease: 'Quad.In', onComplete: () => {
          t.destroy(); this.fx({ k: 'boom', x: f.x, y: f.y, r: f.r, c: 0xff8cc6 }); this.fx({ k: 'pop', x: f.x, y: f.y, c: '#ffd43b', r: 30 }); this.cameras.main.shake(220, .014);
        } });
        break;
      }
      case 'freeze': Snd.play('freeze'); this.flash(0x99e9f2, .5, 900); this.rain(['❄️'], 16); break;
      case 'goldrain': Snd.play('coin'); this.rain(['🪙'], 14); this.floatText(W / 2, H / 2, `${ANI[f.p]} +${f.g}🪙`, '#ffe066', 24); break;
      case 'love': {
        Snd.play('love'); this.flash(0xff8cc6, .45, 1300);
        for (let i = 0; i < 26; i++) { const t = this.add.text(rnd(W), H + OY + 20 + rnd(100), ['💖', '💕', '💞', '💗'][rnd(4)], { fontSize: 18 + rnd(16) + 'px', padding: { x: 2, y: 2 } }).setDepth(37); this.tweens.add({ targets: t, y: -OY - 40, x: t.x + rnd(60) - 30, duration: 1400 + rnd(800), onComplete: () => t.destroy() }); }
        const b = this.add.image(W / 2 - 40, H / 2, 'bunny').setScale(0).setDepth(38), r = this.add.image(W / 2 + 40, H / 2, 'bear').setScale(0).setDepth(38), hrt = this.text(W / 2, H / 2 - 50, '💞', 40).setDepth(39).setScale(0);
        this.tweens.add({ targets: [b, r], scale: .6, duration: 400, ease: 'Back.Out', yoyo: true, hold: 1000, onComplete: () => { b.destroy(); r.destroy(); } });
        this.tweens.add({ targets: hrt, scale: 1, duration: 400, ease: 'Back.Out', yoyo: true, hold: 1000, onComplete: () => hrt.destroy() });
        this.cameras.main.shake(300, .01);
        break;
      }
      case 'emo': {
        Snd.play('emo');
        const x = f.p === me ? W * .7 : W * .3;
        const t = this.add.text(x, H + OY - 20, ANI[f.p] + f.s, { fontSize: '42px', padding: { x: 6, y: 6 } }).setOrigin(.5).setDepth(45);
        this.tweens.add({ targets: t, y: H * .35, duration: 1600, ease: 'Sine.Out' });
        this.tweens.add({ targets: t, x: x + 20, duration: 400, yoyo: true, repeat: 2, ease: 'Sine.InOut' });
        this.tweens.add({ targets: t, alpha: 0, delay: 1300, duration: 500, onComplete: () => t.destroy() });
        break;
      }
      case 'gift': Snd.play('coin'); this.floatText(W / 2, H / 2, `${ANI[f.p]} ➜ ${ANI[1 - f.p]}  💸 ${f.n}🪙`, '#ffe066', 22); break;
      case 'msg': if (f.p === me || (S && S.solo)) toast(f.s, 2500); break;
      case 'chap': this.drawMap(); toast('💡 あいているマスをタップしてタワーをたてよう', 3000); break;
    }
  }
  update(time, delta) {
    const dt = Math.min(delta / 1000, .1);
    for (const c of this.clouds) { c.x += dt * 9; if (c.x > W + 160) c.x = -160; }
    for (const [i, c] of this.chars.entries()) if (c.baseY) { c.y = c.baseY - Math.abs(Math.sin(time / 300 + i * 1.3)) * 5; c.rotation = Math.sin(time / 300 + i * 1.3) * .06; }
    if (!S || !mapPath) return;
    if (isAuth() && S.status === 'wave') {
      let left = dt * S.speed; while (left > 0) { const s = Math.min(.05, left); step(s); left -= s; if (S.status !== 'wave') break; }
    }
    if (role === 'host') { this.netT -= dt; if (this.netT <= 0) { this.netT = .1; send(snapshot()); } }
    else if (role === 'solo') fxq.length = 0;
    this.syncTowers(); this.syncEnemies(dt);
    const sh = this.shieldG; sh.clear();
    if (S.shieldT > 0) { const h = cellCenter(mapPath.house.cx, mapPath.house.cy), r = 34 + Math.sin(time / 200) * 2; sh.fillStyle(0xa5d8ff, .3).fillCircle(h.x, h.y, r); sh.lineStyle(4, 0xffffff, .9).strokeCircle(h.x, h.y, r); sh.fillStyle(0xffffff, .7).fillEllipse(h.x - r * .45, h.y - r * .5, 10, 6); }
    this.hudT -= dt; if (this.hudT <= 0) { this.hudT = .15; renderHud(); }
  }
}

new Phaser.Game({
  type: Phaser.AUTO, parent: 'map', width: W, height: H, backgroundColor: '#bde69a',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  render: { antialias: true, roundPixels: false }, scene: Main, banner: false,
});

// ---------- lobby wiring ----------
$('bCreate').onclick = host;
$('bJoin').onclick = () => { const c = $('iCode').value.trim().toUpperCase(); if (c.length === 5) join(c); else toast('コードを5もじ入れてね'); };
$('bSolo').onclick = solo;
$('bBack').onclick = () => { if (peer) peer.destroy(); peer = null; conn = null; showLobby('lHome'); };
$('bShare').onclick = () => {
  const code = $('codeBig').textContent; if (!code) return;
  const url = location.href.split(/[?#]/)[0] + '?r=' + code;
  const text = '🐰🏡🐻 いっしょにおうちをまもろう！💞';
  if (navigator.share) navigator.share({ title: 'おうちをまもろう', text, url }).catch(() => {});
  else navigator.clipboard.writeText(url).then(() => toast('🔗 リンクをコピーしたよ')).catch(() => toast(url, 5000));
};
{
  const r = new URLSearchParams(location.search).get('r');
  if (r && /^[A-Z0-9]{5}$/i.test(r)) { $('iCode').value = r.toUpperCase(); setTimeout(() => join(r.toUpperCase()), 300); }
}
