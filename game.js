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
  S.wave++; S.status = 'wave'; S.ready = [0, 0]; S.spawn = makeWave(S.wave); S.spawnT = 1;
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
      fx({ k: 'ring', x: c.x, y: c.y, r: R, c: col });
    } else if (s.chain) {
      let cur = inR[0]; const done = new Set(); const pts = [[c.x, c.y]];
      for (let k = 0; k < s.chain && cur; k++) {
        done.add(cur); hit(cur, dmg * Math.pow(.85, k), s, tw); applyFx(cur, s, tw); pts.push([cur._p.x, cur._p.y]);
        let best = null, bd = 1.6 * CELL;
        for (const e of S.enemies) { if (done.has(e) || e.hp <= 0) continue; const p = posAt(e.d), dd = Math.hypot(p.x - cur._p.x, p.y - cur._p.y); if (dd < bd) { bd = dd; best = e; best._p = p; } }
        cur = best;
      }
      fx({ k: 'zap', pts });
    } else {
      const targets = inR.slice(0, s.multi);
      for (const t of targets) {
        if (s.splash) {
          const SR = s.splash * CELL;
          for (const e of S.enemies) { if (e.hp <= 0 || (EN[e.ty].fly && !s.air)) continue; const p = posAt(e.d); if (Math.hypot(p.x - t._p.x, p.y - t._p.y) <= SR) { hit(e, dmg, s, tw); applyFx(e, s, tw); } }
          fx({ k: 'shot', a: [c.x, c.y - 10, t._p.x, t._p.y], c: col, boom: SR });
        } else {
          hit(t, dmg, s, tw); applyFx(t, s, tw);
          fx({ k: 'shot', a: [c.x, c.y - 10, t._p.x, t._p.y], c: col });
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
      fx({ k: 'pop', x: p.x, y: p.y, c: E.col, r: E.r });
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
    unl: S.unl, tw: S.towers.map(t => [t.id, t.t, t.x, t.y, t.lv, t.br, t.own, t.spent]),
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
    love: { used: m.lu, pend: m.lp }, unl: m.unl, enemies: en, solo: false,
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
function enterGame() { $('lobby').classList.add('hide'); $('app').classList.remove('hide'); if (scene) scene.drawMap(); [30, 200, 600].forEach(t => setTimeout(() => scene && scene.scale.refresh(), t)); }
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
    h += `<button class="tcard ${mine ? '' : 'other'} ${mine && g < B.cost ? 'no' : ''}" data-t="${i}"><b>${B.e[0]}</b>${esc(B.n)}<br><i>${mine ? '🪙' + B.cost : ANI[B.own] + ' がたてる'}</i></button>`;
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
    <div style="display:flex;gap:12px;align-items:center"><div class="bigE">${look(tw.t, tw.lv, tw.br)}</div><div class="desc">${esc(B.desc)}<br>${info.join(' · ')}</div></div>`;
  if (tw.lv < 3) h += `<div class="row"><button data-up ${g < upCost(tw) ? 'disabled' : ''}>⬆️ Lv${tw.lv + 1} → ${B.e[tw.lv]} · 🪙${upCost(tw)}</button><button class="sell" data-sell>💰 うる +${Math.floor(tw.spent * .7)}</button></div>`;
  else if (tw.lv === 3) h += `<div class="desc">⭐ Lv4 のすがたをえらんでね（🪙${upCost(tw)}）</div><div class="brs">${B.b.map((b, i) => `<button data-br="${i}" ${g < upCost(tw) ? 'disabled' : ''}><b>${b[0]}</b>${esc(b[1])}</button>`).join('')}</div><div class="row"><button class="sell" data-sell>💰 うる +${Math.floor(tw.spent * .7)}</button></div>`;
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
  $('hWave').textContent = `🌊 ${S.wave}/30`;
  $('hGold').textContent = `${S.solo ? '' : ANI[me]} 🪙${Math.floor(S.gold[me])}`;
  $('hPart').textContent = S.solo ? '🎮' : `${ANI[1 - me]} 🪙${Math.floor(S.gold[1 - me])}`;
  const r = $('bReady');
  if (S.status === 'build') {
    const mine = S.ready[me], other = S.ready[1 - me];
    r.disabled = !!mine; r.classList.toggle('go', !mine);
    r.textContent = mine ? '⏳ あいてをまってるよ' : (other ? '▶ スタート（あいてはOK ✅）' : `▶ Wave ${S.wave + 1} スタート`);
  } else { r.disabled = true; r.classList.remove('go'); r.textContent = S.status === 'wave' ? `🌊 Wave ${S.wave} · のこり ${S.enemies.length}` : '...'; }
  $('bSpeed').textContent = S.speed === 2 ? '⏩2' : '⏩';
  renderSpells();
  // overlays
  const k = S.status + S.ch + S.wave + unlocked;
  if (k === overKey) return; overKey = k;
  const ov = $('over'), box = $('overBox');
  if (!['menu', 'cwin', 'lose'].includes(S.status)) { ov.classList.add('hide'); return; }
  closeSheet();
  let h = '';
  if (S.status === 'menu') h = `<div class="pets">🐰🏡🐻</div><h1>マップをえらんでね</h1><p>${S.solo ? '' : 'どっちがえらんでもOK'}</p>`;
  else if (S.status === 'cwin') h = S.ch === 3 ? `<div class="pets">🐰💞🐻</div><h1>かったよ！🎉</h1><p>Wave 30 ぜんぶクリア！おうちをまもりきったよ。<br>ふたりならなんでものりこえられる 💞</p>` : `<div class="pets">🐰🎉🐻</div><h1>${MAPS[S.ch - 1].name} クリア！</h1><p>❤️ のこり ${S.hearts} · ${'⭐'.repeat(S.hearts >= 15 ? 3 : S.hearts >= 8 ? 2 : 1)}<br>つぎのマップがひらいたよ</p>`;
  else h = `<div class="pets">🐰😭🐻</div><h1>まけちゃった</h1><p>Wave ${S.wave} でおうちがこわれちゃった。<br>コンボ（❄️+🍯、⚡+🔥、🌙+🎯）をためしてみて！</p>`;
  MAPS.forEach((m, i) => {
    const ok = i + 1 <= unlocked;
    h += `<button class="chap" data-ch="${i + 1}" ${ok ? '' : 'disabled'}><b>${ok ? m.name.split(' ')[0] : '🔒'}</b><span>${m.name.split(' ').slice(1).join(' ')}<small>${m.sub}${S.status !== 'menu' && i + 1 === S.ch ? ' · もういちど' : ''}</small></span></button>`;
  });
  box.innerHTML = h; ov.classList.remove('hide');
  box.querySelectorAll('[data-ch]').forEach(b => b.onclick = () => act({ a: 'chapter', ch: +b.dataset.ch }));
}

// ---------- Phaser scene ----------
let scene = null;
function cssCol(n) { return '#' + n.toString(16).padStart(6, '0'); }
function drawJellyCanvas(ctx, E, w, h, phase) {
  const r = E.r, cx = w / 2, cy = h / 2 + 3;
  let col = E.col;
  if (E === EN[8]) col = ['#ffc9c9', '#d0bfff', '#ffd8a8'][phase];
  if (E.fly) { // wings
    ctx.fillStyle = '#ffffffdd';
    ctx.beginPath(); ctx.ellipse(cx - r, cy - r * .3, r * .55, r * .35, -.5, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + r, cy - r * .3, r * .55, r * .35, .5, 0, 7); ctx.fill();
  }
  // body
  const g = ctx.createRadialGradient(cx - r * .3, cy - r * .5, r * .2, cx, cy, r * 1.2);
  g.addColorStop(0, '#ffffff'); g.addColorStop(.25, col); g.addColorStop(1, col);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(cx - r, cy + r * .55);
  ctx.bezierCurveTo(cx - r * 1.1, cy - r * 1.2, cx + r * 1.1, cy - r * 1.2, cx + r, cy + r * .55);
  const waves = 4;
  for (let i = 0; i < waves; i++) { const x0 = cx + r - (2 * r / waves) * i, x1 = x0 - (2 * r / waves); ctx.quadraticCurveTo((x0 + x1) / 2, cy + r * .85, x1, cy + r * .55); }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#00000022'; ctx.lineWidth = 1.5; ctx.stroke();
  // shine
  ctx.fillStyle = '#ffffffaa'; ctx.beginPath(); ctx.ellipse(cx - r * .45, cy - r * .45, r * .22, r * .14, -.6, 0, 7); ctx.fill();
  // face
  const ey = cy - r * .05, ex = r * .35, er = Math.max(2.2, r * .16);
  ctx.fillStyle = '#2b2b3a';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + s * ex, ey, er, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#fff';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + s * ex - er * .3, ey - er * .35, er * .38, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#ff8fab88';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + s * r * .62, ey + r * .25, r * .16, r * .1, 0, 0, 7); ctx.fill(); }
  ctx.strokeStyle = '#2b2b3a'; ctx.lineWidth = Math.max(1.2, r * .08); ctx.beginPath(); ctx.arc(cx, ey + r * .15, r * .14, .2, Math.PI - .2); ctx.stroke();
  // accessories
  if (E.armor) { ctx.fillStyle = '#868e96'; ctx.beginPath(); ctx.ellipse(cx, cy - r * .62, r * .8, r * .38, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#ced4da'; ctx.fillRect(cx - r * .8, cy - r * .66, r * 1.6, r * .14); }
  if (E.boss) {
    ctx.fillStyle = '#ffd43b'; ctx.strokeStyle = '#e8a400'; ctx.lineWidth = 1.5;
    const top = cy - r * (E.armor ? 1.05 : .78), cw = r * (E.boss === 2 ? .9 : .6);
    ctx.beginPath(); ctx.moveTo(cx - cw, top + 8); ctx.lineTo(cx - cw, top - 4); ctx.lineTo(cx - cw / 2, top + 2); ctx.lineTo(cx, top - 8); ctx.lineTo(cx + cw / 2, top + 2); ctx.lineTo(cx + cw, top - 4); ctx.lineTo(cx + cw, top + 8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff6b9a'; ctx.beginPath(); ctx.arc(cx, top + 2, 2.5, 0, 7); ctx.fill();
  }
  if (E === EN[7]) { ctx.fillStyle = '#e7f5ff'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + s * r * .5, cy - r * .7); ctx.lineTo(cx + s * r * .95, cy - r * 1.25); ctx.lineTo(cx + s * r * .8, cy - r * .55); ctx.fill(); } }
}

class Main extends Phaser.Scene {
  constructor() { super('main'); }
  create() {
    scene = this;
    // textures
    EN.forEach((E, i) => {
      const phases = i === 8 ? 3 : 1;
      for (let p = 0; p < phases; p++) {
        const w = E.r * 2 + 26, h = E.r * 2 + 30, key = 'en' + i + '_' + p;
        const ct = this.textures.createCanvas(key, w, h); drawJellyCanvas(ct.context, E, w, h, p); ct.refresh();
      }
    });
    { const ct = this.textures.createCanvas('dot', 12, 12), c = ct.context; c.fillStyle = '#fff'; c.beginPath(); c.arc(6, 6, 6, 0, 7); c.fill(); ct.refresh(); }
    this.mapG = this.add.graphics().setDepth(0);
    this.houseT = this.add.text(0, 0, '🏡', { fontSize: '34px', padding: { x: 4, y: 4 } }).setOrigin(.5).setDepth(5);
    this.startT = this.add.text(0, 0, '⬇️', { fontSize: '18px', padding: { x: 2, y: 2 } }).setOrigin(.5).setDepth(5).setAlpha(.8);
    this.selG = this.add.graphics().setDepth(2);
    this.shieldG = this.add.graphics().setDepth(6);
    this.enemyG = this.add.graphics().setDepth(9);
    this.towers = new Map(); this.enemies = new Map();
    this.input.on('pointerdown', p => onMapTap(p.worldX, p.worldY));
    if (mapPath) this.drawMap();
    this.hudT = 0; this.netT = 0;
  }
  drawMap() {
    if (!mapPath || !this.mapG) return;
    const m = MAPS[(S ? S.ch : 1) - 1], g = this.mapG; g.clear();
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      g.fillStyle(m.bg[(x + y) % 2], 1).fillRect(x * CELL, y * CELL, CELL, CELL);
      if ((x * 7 + y * 3) % 5 === 0) { g.fillStyle(m.dot, 1).fillCircle(x * CELL + 10 + (y % 3) * 8, y * CELL + 12 + (x % 2) * 18, 2.5); }
    }
    const pts = mapPath.pts;
    for (const [w, c] of [[CELL * .86, m.edge], [CELL * .7, m.path]]) {
      g.lineStyle(w, c, 1); g.beginPath(); g.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
      g.strokePath();
      g.fillStyle(c, 1); for (const p of pts) g.fillCircle(p.x, p.y, w / 2);
    }
    // little stones on the path
    g.fillStyle(m.edge, .5);
    for (let d = 20; d < mapPath.len; d += 37) { const p = posAt(d); g.fillCircle(p.x + ((d * 13) % 14) - 7, p.y + ((d * 7) % 14) - 7, 2); }
    const h = cellCenter(mapPath.house.cx, mapPath.house.cy); this.houseT.setPosition(h.x, h.y - 2);
    this.startT.setPosition(pts[1].x, 10);
    for (const v of this.towers.values()) v.c.destroy(); this.towers.clear();
    for (const v of this.enemies.values()) v.destroy(); this.enemies.clear();
  }
  select(s, r) {
    const g = this.selG; g.clear(); if (!s) return;
    const c = cellCenter(s.cx, s.cy);
    if (r) { g.fillStyle(0xffffff, .18).fillCircle(c.x, c.y, r * CELL); g.lineStyle(2, 0xffffff, .7).strokeCircle(c.x, c.y, r * CELL); }
    g.lineStyle(3, 0xff6b9a, 1).strokeRoundedRect(s.cx * CELL + 3, s.cy * CELL + 3, CELL - 6, CELL - 6, 8);
  }
  drawPed(g, t, lv, br) {
    const c = TW[t].col; g.clear();
    g.fillStyle(0x000000, .15).fillEllipse(0, 15, 36, 10);
    if (lv >= 4) { g.fillStyle(br ? 0xffd43b : 0xff8cc6, .35).fillCircle(0, 0, 22); }
    if (lv === 1) { g.fillStyle(0xc68a4e, 1).fillRoundedRect(-14, 4, 28, 11, 4); g.fillStyle(0xa86f38, 1).fillRect(-14, 8, 28, 2); }
    else if (lv === 2) { g.fillStyle(0xadb5bd, 1).fillRoundedRect(-17, 0, 34, 16, 6); g.fillStyle(c, 1).fillRoundedRect(-14, 3, 28, 4, 2); }
    else {
      g.fillStyle(c, 1).fillRoundedRect(-19, -2, 38, 19, 8);
      g.lineStyle(2, lv >= 4 ? 0xffd43b : 0xffffff, .95).strokeRoundedRect(-19, -2, 38, 19, 8);
      g.fillStyle(0xffffff, .5).fillRoundedRect(-15, 1, 30, 4, 2);
      g.fillStyle(lv >= 4 ? 0xffd43b : 0xff6b9a, 1).fillTriangle(16, -2, 16, -14, 23, -10); g.lineStyle(1.5, 0x8d6e63, 1).lineBetween(16, -2, 16, -14);
    }
  }
  syncTowers(dt) {
    const seen = new Set();
    for (const tw of S.towers) {
      seen.add(tw.id);
      let v = this.towers.get(tw.id);
      const key = tw.lv + ':' + tw.br;
      if (!v) {
        const c = cellCenter(tw.x, tw.y);
        const g = this.add.graphics(), t = this.add.text(0, -6, '', { fontSize: '22px', padding: { x: 4, y: 4 } }).setOrigin(.5);
        const crown = this.add.text(0, -26, '👑', { fontSize: '12px', padding: { x: 2, y: 2 } }).setOrigin(.5).setVisible(false);
        const cont = this.add.container(c.x, c.y, [g, t, crown]).setDepth(4 + tw.y * .01);
        v = { c: cont, g, t, crown, key: '' }; this.towers.set(tw.id, v);
        cont.setScale(.2); this.tweens.add({ targets: cont, scale: 1, duration: 300, ease: 'Back.Out' });
      }
      if (v.key !== key) {
        if (v.key) { v.c.setScale(1.35); this.tweens.add({ targets: v.c, scale: 1, duration: 350, ease: 'Back.Out' }); this.sparkle(v.c.x, v.c.y); }
        v.key = key; this.drawPed(v.g, tw.t, tw.lv, tw.br);
        v.t.setText(look(tw.t, tw.lv, tw.br)).setFontSize([20, 23, 26, 29][tw.lv - 1]);
        v.crown.setVisible(tw.lv >= 4);
      }
      v.t.y = -6 + Math.sin(this.time.now / 400 + tw.id) * (tw.lv >= 4 ? 2 : 1);
    }
    for (const [id, v] of this.towers) if (!seen.has(id)) {
      this.tweens.add({ targets: v.c, scale: 0, alpha: 0, duration: 200, onComplete: () => v.c.destroy() });
      this.towers.delete(id);
    }
  }
  syncEnemies(dt) {
    const seen = new Set(), g = this.enemyG; g.clear();
    const now = this.time.now;
    for (const e of S.enemies) {
      if (role === 'guest') { e.d += e.vs * dt; e.vd += (e.d - e.vd) * Math.min(1, dt * 12); } else e.vd = e.d;
      if (e.vd < -5) continue;
      seen.add(e.id);
      const E = EN[e.ty], key = 'en' + e.ty + '_' + (e.ty === 8 ? e.ph : 0);
      let s = this.enemies.get(e.id);
      if (!s) { s = this.add.image(0, 0, key).setDepth(8); this.enemies.set(e.id, s); s.setScale(.3); this.tweens.add({ targets: s, scale: 1, duration: 250 }); }
      if (s.texture.key !== key) s.setTexture(key);
      const p = posAt(e.vd), bob = Math.sin(now / 160 + e.id) * (E.fly ? 4 : 1.5), fy = E.fly ? -10 : 0;
      s.setPosition(p.x, p.y + fy + bob - 4);
      if (p.dx) s.setFlipX(p.dx < 0);
      if (!E.fly) s.scaleY = s.scaleX * (1 + Math.sin(now / 120 + e.id) * .05);
      s.setAlpha(e.stunT ? .75 : 1);
      if (E.fly) { g.fillStyle(0x000000, .12).fillEllipse(p.x, p.y + 8, E.r * 1.4, 6); }
      // hp bar
      const bw = E.r * 2, by = p.y + fy - E.r - 12;
      if (e.hp < e.max || E.boss) { g.fillStyle(0x000000, .35).fillRoundedRect(p.x - bw / 2 - 1, by - 1, bw + 2, 6, 3); g.fillStyle(e.hp / e.max > .5 ? 0x51cf66 : e.hp / e.max > .25 ? 0xfcc419 : 0xff6b6b, 1).fillRoundedRect(p.x - bw / 2, by, Math.max(2, bw * e.hp / e.max), 4, 2); }
      if (e.slowT) g.lineStyle(2, 0x74c0fc, .9).strokeEllipse(p.x, p.y + E.r * .6, E.r * 2.2, 8);
      if (e.burnT) { g.fillStyle(0xff922b, .9).fillCircle(p.x + E.r * .7, p.y - E.r * .4 + Math.sin(now / 80) * 2, 3); }
      if (e.stunT) { g.fillStyle(0xffffff, .95); for (let k = 0; k < 3; k++) { const a = now / 300 + k * 2.1; g.fillCircle(p.x + Math.cos(a) * E.r * .8, by - 4 + Math.sin(a) * 3, 2); } }
    }
    for (const [id, s] of this.enemies) if (!seen.has(id)) { s.destroy(); this.enemies.delete(id); }
  }
  sparkle(x, y) {
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2, d = this.add.image(x, y, 'dot').setTint(0xffd43b).setScale(.6).setDepth(20);
      this.tweens.add({ targets: d, x: x + Math.cos(a) * 30, y: y + Math.sin(a) * 30, alpha: 0, scale: .1, duration: 450, onComplete: () => d.destroy() });
    }
  }
  floatText(x, y, s, c = '#fff', size = 16) {
    const t = this.add.text(x, y, s, { fontSize: size + 'px', fontStyle: 'bold', color: c, stroke: '#3a2d5c', strokeThickness: 4, padding: { x: 3, y: 3 }, align: 'center' }).setOrigin(.5).setDepth(30);
    this.tweens.add({ targets: t, y: y - 34, alpha: 0, duration: 1100, ease: 'Cubic.Out', onComplete: () => t.destroy() });
  }
  fx(f) {
    switch (f.k) {
      case 'shot': {
        const [x1, y1, x2, y2] = f.a, d = this.add.image(x1, y1, 'dot').setTint(f.c).setScale(.7).setDepth(15);
        this.tweens.add({ targets: d, x: x2, y: y2, duration: 130, onComplete: () => { d.destroy(); if (f.boom) this.fx({ k: 'boom', x: x2, y: y2, r: f.boom, c: f.c }); } });
        break;
      }
      case 'boom': {
        const g = this.add.graphics().setDepth(14); g.fillStyle(f.c, .45).fillCircle(0, 0, f.r); g.setPosition(f.x, f.y).setScale(.3);
        this.tweens.add({ targets: g, scale: 1, alpha: 0, duration: 300, onComplete: () => g.destroy() });
        break;
      }
      case 'ring': {
        const g = this.add.graphics().setDepth(3); g.lineStyle(4, f.c, .8).strokeCircle(0, 0, f.r); g.setPosition(f.x, f.y).setScale(.2);
        this.tweens.add({ targets: g, scale: 1, alpha: 0, duration: 350, onComplete: () => g.destroy() });
        break;
      }
      case 'zap': {
        const g = this.add.graphics().setDepth(15);
        for (const [w, c] of [[5, 0xfff3bf], [2, 0xffd43b]]) { g.lineStyle(w, c, 1); g.beginPath(); g.moveTo(f.pts[0][0], f.pts[0][1]); for (let i = 1; i < f.pts.length; i++) { const [a, b] = f.pts[i - 1], [x, y] = f.pts[i]; g.lineTo((a + x) / 2 + rnd(10) - 5, (b + y) / 2 + rnd(10) - 5); g.lineTo(x, y); } g.strokePath(); }
        this.tweens.add({ targets: g, alpha: 0, duration: 200, onComplete: () => g.destroy() });
        break;
      }
      case 'pop': {
        const n = f.r > 18 ? 14 : 7, col = parseInt(String(f.c).replace('#', ''), 16);
        for (let i = 0; i < n; i++) {
          const a = Math.random() * 6.28, d = this.add.image(f.x, f.y, 'dot').setTint(col).setScale(.5 + Math.random() * .4).setDepth(16);
          const dist = f.r + Math.random() * f.r;
          this.tweens.add({ targets: d, x: f.x + Math.cos(a) * dist, y: f.y + Math.sin(a) * dist, alpha: 0, scale: .1, duration: 400, onComplete: () => d.destroy() });
        }
        break;
      }
      case 'txt': this.floatText(f.x, f.y, f.s, f.c); break;
      case 'build': { const c = cellCenter(f.x, f.y); this.sparkle(c.x, c.y); if (f.up) this.floatText(c.x, c.y - 24, '⬆️ Level Up!', '#ffe066', 13); break; }
      case 'hurt': {
        const now = this.time.now; if (now - lastHurt > 250) { lastHurt = now; this.cameras.main.shake(150, .008); }
        this.tweens.add({ targets: this.houseT, scale: 1.25, duration: 90, yoyo: true });
        if (navigator.vibrate) try { navigator.vibrate(40); } catch (e) {}
        break;
      }
      case 'banner': {
        const t = this.add.text(W / 2, H * .42, f.s, { fontSize: '22px', fontStyle: 'bold', color: '#fff', stroke: '#ff6b9a', strokeThickness: 6, align: 'center', padding: { x: 6, y: 6 } }).setOrigin(.5).setDepth(40).setScale(.5).setAlpha(0);
        this.tweens.add({ targets: t, scale: 1, alpha: 1, duration: 250, ease: 'Back.Out' });
        this.tweens.add({ targets: t, alpha: 0, y: t.y - 30, delay: 1500, duration: 400, onComplete: () => t.destroy() });
        break;
      }
      case 'meteor': {
        const t = this.add.text(f.x, -40, '🎂', { fontSize: '44px', padding: { x: 4, y: 4 } }).setOrigin(.5).setDepth(35);
        this.tweens.add({ targets: t, y: f.y, angle: 360, duration: 420, ease: 'Quad.In', onComplete: () => {
          t.destroy(); this.fx({ k: 'boom', x: f.x, y: f.y, r: f.r, c: 0xff8cc6 }); this.fx({ k: 'pop', x: f.x, y: f.y, c: '#ffd43b', r: 30 }); this.cameras.main.shake(200, .012);
        } });
        break;
      }
      case 'freeze': {
        const r = this.add.rectangle(W / 2, H / 2, W, H, 0x99e9f2, .45).setDepth(36);
        this.tweens.add({ targets: r, alpha: 0, duration: 900, onComplete: () => r.destroy() });
        for (let i = 0; i < 14; i++) { const t = this.add.text(rnd(W), -20 - rnd(80), '❄️', { fontSize: '20px', padding: { x: 2, y: 2 } }).setDepth(37); this.tweens.add({ targets: t, y: H + 20, duration: 900 + rnd(600), onComplete: () => t.destroy() }); }
        break;
      }
      case 'goldrain': {
        for (let i = 0; i < 12; i++) { const t = this.add.text(rnd(W), -20 - rnd(80), '🪙', { fontSize: '20px', padding: { x: 2, y: 2 } }).setDepth(37); this.tweens.add({ targets: t, y: H + 20, duration: 900 + rnd(600), onComplete: () => t.destroy() }); }
        this.floatText(W / 2, H / 2, `${ANI[f.p]} +${f.g}🪙`, '#ffe066', 22);
        break;
      }
      case 'love': {
        const r = this.add.rectangle(W / 2, H / 2, W, H, 0xff8cc6, .4).setDepth(36);
        this.tweens.add({ targets: r, alpha: 0, duration: 1200, onComplete: () => r.destroy() });
        for (let i = 0; i < 24; i++) { const t = this.add.text(rnd(W), H + 20 + rnd(100), ['💖', '💕', '💞', '💗'][rnd(4)], { fontSize: 18 + rnd(16) + 'px', padding: { x: 2, y: 2 } }).setDepth(37); this.tweens.add({ targets: t, y: -40, x: t.x + rnd(60) - 30, duration: 1400 + rnd(800), onComplete: () => t.destroy() }); }
        const t = this.add.text(W / 2, H / 2, '🐰💞🐻', { fontSize: '54px', padding: { x: 6, y: 6 } }).setOrigin(.5).setDepth(38).setScale(0);
        this.tweens.add({ targets: t, scale: 1, duration: 400, ease: 'Back.Out', yoyo: true, hold: 900, onComplete: () => t.destroy() });
        this.cameras.main.shake(300, .01);
        break;
      }
      case 'emo': {
        const x = f.p === me ? W * .7 : W * .3;
        const t = this.add.text(x, H - 20, ANI[f.p] + f.s, { fontSize: '40px', padding: { x: 6, y: 6 } }).setOrigin(.5).setDepth(45);
        this.tweens.add({ targets: t, y: H * .35, duration: 1600, ease: 'Sine.Out' });
        this.tweens.add({ targets: t, x: x + 20, duration: 400, yoyo: true, repeat: 2, ease: 'Sine.InOut' });
        this.tweens.add({ targets: t, alpha: 0, delay: 1300, duration: 500, onComplete: () => t.destroy() });
        break;
      }
      case 'gift': {
        this.floatText(W / 2, H / 2, `${ANI[f.p]} ➜ ${ANI[1 - f.p]}  💸 ${f.n}🪙`, '#ffe066', 22);
        break;
      }
      case 'msg': if (f.p === me || (S && S.solo)) toast(f.s, 2500); break;
      case 'chap': this.drawMap(); toast('💡 あいているマスをタップしてタワーをたてよう', 3000); break;
    }
  }
  update(time, delta) {
    if (!S || !mapPath) return;
    const dt = Math.min(delta / 1000, .1);
    if (isAuth() && S.status === 'wave') {
      let left = dt * S.speed; while (left > 0) { const s = Math.min(.05, left); step(s); left -= s; if (S.status !== 'wave') break; }
    }
    if (role === 'host') { this.netT -= dt; if (this.netT <= 0) { this.netT = .1; send(snapshot()); } }
    else if (role === 'solo') fxq.length = 0;
    this.syncTowers(dt); this.syncEnemies(dt);
    const sh = this.shieldG; sh.clear();
    if (S.shieldT > 0) { const h = cellCenter(mapPath.house.cx, mapPath.house.cy); sh.fillStyle(0xa5d8ff, .3).fillCircle(h.x, h.y, 30 + Math.sin(time / 200) * 2); sh.lineStyle(3, 0xffffff, .8).strokeCircle(h.x, h.y, 30 + Math.sin(time / 200) * 2); }
    this.hudT -= dt; if (this.hudT <= 0) { this.hudT = .15; renderHud(); }
  }
}

new Phaser.Game({
  type: Phaser.AUTO, parent: 'map', width: W, height: H, backgroundColor: '#2a2140',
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
