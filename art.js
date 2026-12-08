'use strict';
// ===== Kawaii art — everything is drawn in code at 2x, then auto-outlined =====
const Art = (() => {
  const OL = '#4a3b5c';
  let c = null;
  const mk = (w, h) => { const k = document.createElement('canvas'); k.width = Math.ceil(w); k.height = Math.ceil(h); return k; };

  // draw fills on a temp canvas, then stamp a dark silhouette around it = thick cartoon outline
  function outlined(w, h, draw, ow = 4) {
    const t = mk(w, h), prev = c; c = t.getContext('2d'); c.lineCap = 'round'; c.lineJoin = 'round'; draw(c); c = prev;
    const s = mk(w, h), sc = s.getContext('2d'); sc.drawImage(t, 0, 0); sc.globalCompositeOperation = 'source-in'; sc.fillStyle = OL; sc.fillRect(0, 0, w, h);
    const o = mk(w, h), oc = o.getContext('2d');
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; oc.drawImage(s, Math.cos(a) * ow, Math.sin(a) * ow); }
    oc.drawImage(t, 0, 0);
    return o;
  }

  // ---- primitives (fill only; outline comes from outlined()) ----
  const circle = (x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const ell = (x, y, rx, ry, f, rot = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fill(); };
  const rr = (x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const poly = (f, ...p) => { c.fillStyle = f; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); };
  const ln = (w, col, ...segs) => { c.lineWidth = w; c.strokeStyle = col; for (const s of segs) { c.beginPath(); c.moveTo(s[0], s[1]); for (let i = 2; i < s.length; i += 2) c.lineTo(s[i], s[i + 1]); c.stroke(); } };
  const shine = (x, y, rx, ry) => ell(x, y, rx, ry, '#ffffffb0', -.6);
  function face(x, y, s = 1, eye = OL, sleep = false) {
    const ex = 7 * s, er = 3.3 * s;
    if (sleep) { ln(2.4 * s, eye, ...[-1, 1].map(k => { const a = []; for (let i = 0; i <= 6; i++) { const t = Math.PI * i / 6; a.push(x + k * ex - Math.cos(t) * er, y + Math.sin(t) * er * .7); } return a; })); }
    else {
      for (const k of [-1, 1]) circle(x + k * ex, y, er, eye);
      for (const k of [-1, 1]) circle(x + k * ex - er * .35, y - er * .4, er * .42, '#fff');
    }
    for (const k of [-1, 1]) ell(x + k * ex * 1.75, y + 4.5 * s, 3.6 * s, 2.3 * s, '#ff8fab99');
    c.lineWidth = 2.2 * s; c.strokeStyle = eye; c.beginPath(); c.arc(x, y + 3 * s, 2.6 * s, .15, Math.PI - .15); c.stroke();
  }
  function star(x, y, r, f) { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr_ = i % 2 ? r * .45 : r; p.push(x + Math.cos(a) * rr_, y + Math.sin(a) * rr_); } poly(f, ...p); }
  function cloud(x, y, s, f) { circle(x - 18 * s, y + 4 * s, 14 * s, f); circle(x, y - 6 * s, 19 * s, f); circle(x + 18 * s, y + 4 * s, 14 * s, f); rr(x - 31 * s, y + 2 * s, 62 * s, 17 * s, 8 * s, f); }
  function bolt(x, y, s) { poly('#ffd43b', x - 4 * s, y - 14 * s, x + 9 * s, y - 14 * s, x + 2 * s, y - 2 * s, x + 10 * s, y - 2 * s, x - 7 * s, y + 18 * s, x - 1 * s, y + 4 * s, x - 9 * s, y + 4 * s); }
  function coin(x, y, r) { circle(x, y, r, '#ffd43b'); circle(x, y, r * .62, '#fcc419'); shine(x - r * .35, y - r * .35, r * .25, r * .15); }
  function flame(x, y, s) {
    c.fillStyle = '#ff922b'; c.beginPath(); c.moveTo(x, y - 18 * s); c.quadraticCurveTo(x + 14 * s, y, x + 9 * s, y + 9 * s); c.quadraticCurveTo(x, y + 15 * s, x - 9 * s, y + 9 * s); c.quadraticCurveTo(x - 14 * s, y, x, y - 18 * s); c.fill();
    c.fillStyle = '#ffe066'; c.beginPath(); c.moveTo(x, y - 6 * s); c.quadraticCurveTo(x + 7 * s, y + 3 * s, x + 4 * s, y + 8 * s); c.quadraticCurveTo(x, y + 11 * s, x - 4 * s, y + 8 * s); c.quadraticCurveTo(x - 7 * s, y + 3 * s, x, y - 6 * s); c.fill();
  }
  function carrot(x, y, s, rot = 0, gold = false, withFace = true) {
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
    ell(-8, -28, 5, 11, '#69db7c', -.5); ell(8, -28, 5, 11, '#69db7c', .5); ell(0, -33, 5, 12, '#51cf66');
    c.fillStyle = '#ff9f43'; c.beginPath(); c.moveTo(-17, -21); c.quadraticCurveTo(0, -31, 17, -21); c.quadraticCurveTo(12, 14, 0, 34); c.quadraticCurveTo(-12, 14, -17, -21); c.fill();
    ln(2.5, '#e8590c88', [-13, 2, -5, 2], [6, 12, 11, 12], [-8, 20, -2, 20]);
    if (gold) poly('#ffd43b', -7, 22, 7, 22, 0, 40);
    if (withFace) face(0, -9, .85);
    c.restore();
  }
  function daisy(x, y, r, pc, cc, n = 6) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; circle(x + Math.cos(a) * r * .85, y + Math.sin(a) * r * .85, r * .55, pc); } circle(x, y, r * .55, cc); }
  function tulip(x, y, col) { c.fillStyle = col; c.beginPath(); c.moveTo(x - 11, y - 9); c.lineTo(x - 11, y + 4); c.quadraticCurveTo(x, y + 15, x + 11, y + 4); c.lineTo(x + 11, y - 9); c.lineTo(x + 5, y - 2); c.lineTo(x, y - 11); c.lineTo(x - 5, y - 2); c.closePath(); c.fill(); }
  function pot() { poly('#e8885a', 44, 82, 76, 82, 71, 106, 49, 106); rr(40, 75, 40, 10, 5, '#f4a076'); face(60, 94, .75); }
  function scoop(x, y, r, col) { circle(x, y, r, col); for (const k of [-.6, 0, .6]) circle(x + k * r, y + r * .75, r * .32, col); shine(x - r * .4, y - r * .4, r * .25, r * .15); }

  // ---- tower heads: t = type 0..9, lv 1..4, br 0/1 ----
  const HEAD = [
    (lv, br) => { // carrot
      if (lv === 4 && br === 0) { carrot(36, 66, .85, -.45); carrot(84, 66, .85, .45); carrot(60, 60, 1.05); return; }
      if (lv === 4) { ell(60, 30, 19, 8, '#ffd43b'); carrot(60, 64, 1.15, 0, true); star(86, 38, 8, '#ff6b9a'); return; }
      if (lv === 3) {
        rr(34, 52, 52, 50, 8, '#fff3e0'); for (const x of [34, 54, 74]) rr(x, 42, 12, 14, 3, '#fff3e0');
        c.fillStyle = '#c0895e'; c.beginPath(); c.moveTo(52, 102); c.lineTo(52, 88); c.arc(60, 88, 8, Math.PI, 0); c.lineTo(68, 102); c.fill();
        carrot(60, 26, .55, 0, false, false); face(60, 70, .9); return;
      }
      if (lv === 2) carrot(38, 72, .65, -.45, false, false);
      carrot(60, 64, 1.1);
    },
    (lv, br) => { // ice cream
      if (lv === 4 && br === 0) { rr(34, 42, 52, 52, 12, '#a5d8ff'); rr(42, 50, 36, 36, 8, '#d0ebff'); shine(46, 52, 7, 4); face(60, 70, 1.05); star(84, 40, 6, '#e7f5ff'); return; }
      if (lv === 4) { cloud(60, 52, 1, '#e7f5ff'); face(60, 56, .95); for (const [x, y] of [[42, 90], [60, 100], [78, 90]]) { ln(3, '#74c0fc', [x - 6, y, x + 6, y], [x, y - 6, x, y + 6], [x - 4, y - 4, x + 4, y + 4], [x - 4, y + 4, x + 4, y - 4]); } return; }
      if (lv === 3) {
        poly('#f4c27a', 42, 70, 78, 70, 60, 110); ln(1.8, '#d9a066', [48, 76, 66, 102], [58, 72, 72, 88], [72, 76, 54, 102], [62, 72, 48, 88]);
        scoop(50, 62, 13, '#ffc9de'); scoop(70, 62, 13, '#b2f2bb'); scoop(60, 44, 15, '#fff0f6'); circle(60, 26, 6, '#ff6b6b'); ln(2, '#2f9e44', [60, 21, 65, 13]);
        face(60, 46, .8); return;
      }
      poly('#ffc9de', 40, 72, 80, 72, 74, 104, 46, 104); ln(2.5, '#ffffffaa', [52, 74, 54, 102], [66, 74, 64, 102]);
      if (lv === 2) { scoop(60, 64, 16, '#fff0f6'); scoop(60, 44, 14, '#b2f2bb'); circle(60, 28, 5, '#ff6b6b'); }
      else { scoop(60, 60, 17, '#fff0f6'); circle(60, 42, 5, '#ff6b6b'); }
      face(60, 89, .75);
    },
    (lv, br) => { // flower
      const stem = (x1, y1, x2, y2) => ln(4, '#51cf66', [x1, y1, x2, y2]);
      if (lv === 4 && br === 0) {
        stem(60, 80, 60, 50); ln(3, '#2f9e44', [44, 104, 38, 80, 48, 60, 40, 44]); for (const [x, y] of [[39, 76], [46, 62]]) poly('#2f9e44', x, y, x - 6, y - 2, x - 1, y - 5);
        ell(48, 66, 9, 4, '#69db7c', -.5); circle(60, 44, 18, '#ff6b81'); ln(2.5, '#c92a2a99', [52, 40, 58, 34, 68, 40, 64, 50, 54, 50, 52, 42, 60, 40, 63, 45]); pot(); return;
      }
      if (lv === 4) { stem(60, 80, 60, 56); ell(70, 70, 9, 4, '#69db7c', .5); daisy(60, 42, 22, '#ffd43b', '#a9744f', 12); face(60, 44, .8); pot(); return; }
      if (lv === 3) { stem(60, 80, 46, 50); stem(60, 80, 74, 50); stem(60, 80, 60, 38); daisy(46, 50, 12, '#ffd8e8', '#ffd43b'); daisy(74, 50, 12, '#d0bfff', '#ffd43b'); daisy(60, 34, 13, '#fff3bf', '#ff922b'); pot(); return; }
      if (lv === 2) { stem(60, 80, 50, 52); stem(60, 80, 70, 46); tulip(50, 48, '#f783ac'); tulip(70, 42, '#ffa8a8'); }
      else { stem(60, 80, 60, 52); ell(52, 68, 8, 4, '#69db7c', -.6); tulip(60, 46, '#f783ac'); }
      pot();
    },
    (lv, br) => { // thunder cloud
      if (lv === 4 && br === 0) { bolt(44, 86, 1); bolt(76, 86, 1); cloud(60, 54, 1.1, '#868e96'); face(60, 58, 1); return; }
      if (lv === 4) { cloud(60, 56, 1.1, '#d0bfff'); ln(3, '#ffffffcc', [60, 58, 66, 54, 64, 46, 54, 46, 50, 56, 56, 66, 70, 64, 76, 52]); face(46, 58, .8); bolt(60, 90, .9); return; }
      if (lv === 3) { bolt(60, 86, 1); cloud(60, 56, 1.05, '#ced4da'); face(60, 60, .95); return; }
      cloud(60, 62, lv === 2 ? 1.05 : .9, '#ffffff'); face(60, 66, .95);
      if (lv === 2) for (const x of [44, 60, 76]) ell(x, 96, 3, 5, '#74c0fc');
    },
    (lv, br) => { // moon
      const cap = () => { poly('#9775fa', 40, 44, 66, 34, 30, 16); circle(30, 16, 6, '#fff'); rr(36, 38, 34, 9, 4, '#fff'); };
      if (lv <= 2) {
        const r = lv === 2 ? 28 : 25;
        circle(60, 64, r, '#ffe066'); c.globalCompositeOperation = 'destination-out'; circle(60 + r * .6, 56, r * .82, '#000'); c.globalCompositeOperation = 'source-over';
        cap(); face(48, 70, .7); if (lv === 2) star(88, 44, 7, '#ffe066'); return;
      }
      if (lv === 4 && br === 0) { rr(30, 84, 60, 20, 10, '#e5dbff'); circle(60, 62, 26, '#ffe066'); circle(48, 52, 4, '#fcc419'); cap(); face(60, 68, 1, OL, true); ln(2.5, '#9775fa', [84, 30, 94, 30, 84, 40, 94, 40], [96, 16, 102, 16, 96, 22, 102, 22]); return; }
      if (lv === 4) { circle(60, 62, 30, '#d0bfff55'); circle(60, 62, 25, '#fff3bf'); for (const [x, y] of [[28, 40], [94, 50], [86, 94], [30, 88]]) star(x, y, 8, '#ffd43b'); face(60, 66, 1); return; }
      circle(60, 64, 26, '#ffe066'); circle(74, 56, 4, '#fcc419'); circle(70, 80, 3, '#fcc419'); cap(); face(58, 70, .95);
    },
    (lv, br) => { // honey cannon
      const hive = () => { for (const [y, rx] of [[92, 30], [78, 26], [64, 21], [51, 15], [41, 9]]) ell(60, y, rx, 9, '#ffd43b'); ln(2, '#e8a40088', [36, 85, 84, 85], [40, 71, 80, 71], [45, 57, 75, 57]); circle(60, 88, 6, OL); face(60, 64, .8); };
      if (lv === 4 && br === 0) { hive(); for (const [x, y] of [[30, 44], [92, 56], [84, 30]]) { ell(x - 3, y - 6, 5, 4, '#ffffffcc'); ell(x + 3, y - 6, 5, 4, '#ffffffcc'); ell(x, y, 8, 6, '#ffd43b'); ln(2.5, OL, [x - 2, y - 5, x - 2, y + 5], [x + 3, y - 5, x + 3, y + 5]); } return; }
      if (lv === 4) { circle(60, 66, 27, '#5c5470'); shine(50, 54, 7, 4); ell(60, 42, 14, 6, '#ffd43b'); ln(3, '#a9744f', [66, 40, 74, 28, 84, 26]); star(88, 24, 7, '#ff922b'); face(60, 70, 1, '#fff'); return; }
      if (lv === 3) { hive(); return; }
      circle(42, 96, 9, '#a9744f'); circle(76, 96, 9, '#a9744f'); circle(42, 96, 3, '#5c3d2e'); circle(76, 96, 3, '#5c3d2e');
      ell(58, 72, 25, 21, '#fcc419', -.35); ell(79, 58, 9, 12, '#e8a400', -.35); ell(80, 58, 5, 8, '#ffe066', -.35);
      if (lv === 2) ln(5, '#e8590c', [44, 58, 54, 88]);
      ell(84, 72, 3, 6, '#ffd43b'); face(54, 76, .8);
    },
    (lv, br) => { // coin pot
      if (lv === 4 && br === 0) { poly('#e5dbff', 26, 56, 60, 32, 94, 56); rr(30, 56, 60, 8, 3, '#fff'); for (const x of [36, 52, 68, 84]) rr(x - 4, 64, 8, 30, 2, '#fff'); rr(26, 94, 68, 10, 4, '#e5dbff'); coin(60, 46, 7); face(60, 80, .7); return; }
      if (lv === 4) { rr(36, 58, 48, 44, 6, '#ff8fab'); rr(56, 58, 8, 44, 2, '#ffd43b'); rr(36, 74, 48, 8, 2, '#ffd43b'); ell(50, 52, 10, 7, '#ffd43b', -.4); ell(70, 52, 10, 7, '#ffd43b', .4); circle(60, 54, 5, '#fcc419'); face(60, 90, .75); return; }
      if (lv === 3) { c.fillStyle = '#e9c46a'; c.beginPath(); c.moveTo(48, 50); c.quadraticCurveTo(26, 74, 34, 96); c.quadraticCurveTo(60, 108, 86, 96); c.quadraticCurveTo(94, 74, 72, 50); c.fill(); ell(60, 48, 14, 6, '#e9c46a'); ln(4, '#c92a2a', [46, 52, 74, 52]); coin(60, 78, 11); face(60, 92, .65); coin(80, 40, 7); return; }
      rr(38, 66, 44, 38, 14, '#c0895e'); rr(36, 61, 48, 10, 5, '#a9744f');
      if (lv === 2) { coin(46, 56, 8); coin(74, 56, 8); coin(60, 50, 9); coin(60, 36, 8); } else { coin(52, 56, 8); coin(68, 54, 8); }
      face(60, 86, .8);
    },
    (lv, br) => { // oven
      if (lv === 4 && br === 0) { poly('#8d6e63', 28, 104, 92, 104, 72, 52, 48, 52); poly('#ff6b6b', 48, 52, 72, 52, 66, 64, 60, 58, 54, 66); flame(60, 40, 1); face(60, 82, .9); return; }
      if (lv === 4) { poly('#40c057', 74, 44, 84, 26, 82, 48); poly('#40c057', 46, 44, 38, 26, 42, 48); ell(60, 66, 30, 26, '#69db7c'); ell(60, 82, 22, 13, '#b2f2bb'); circle(52, 82, 2.5, OL); circle(68, 82, 2.5, OL); face(60, 58, .9); flame(96, 82, .7); return; }
      if (lv === 3) { c.fillStyle = '#e8885a'; c.beginPath(); c.arc(60, 98, 34, Math.PI, 0); c.fill(); ln(2, '#c0603088', [32, 86, 88, 86], [38, 74, 82, 74]); c.fillStyle = '#5c3d2e'; c.beginPath(); c.arc(60, 98, 14, Math.PI, 0); c.fill(); flame(60, 92, .6); ell(60, 58, 20, 10, '#e9b872'); ln(2, '#c0895e', [52, 54, 56, 60], [60, 52, 64, 58], [68, 54, 70, 59]); face(42, 82, .6); return; }
      rr(38, 60, 44, 44, 8, '#ff8787'); rr(46, 70, 28, 20, 5, '#fff3bf'); flame(60, 82, .5); rr(68, 44, 9, 18, 2, '#868e96'); face(60, 98, .55);
      if (lv === 2) { rr(40, 50, 26, 12, 5, '#adb5bd'); rr(36, 50, 34, 4, 2, '#868e96'); }
    },
    (lv, br) => { // big bow
      const stand = () => { ln(6, '#a9744f', [60, 104, 60, 74], [44, 104, 60, 86, 76, 104]); };
      if (lv <= 2) { const s = lv === 2 ? 1.15 : 1; ln(8 * s, '#c0895e', [60, 104, 60, 74], [60, 76, 44, 46], [60, 76, 76, 46]); ln(3, '#ff8fab', [44, 46, 60, 60, 76, 46]); circle(60, 60, 6, '#adb5bd'); face(60, 92, .7); return; }
      stand();
      if (lv === 4 && br === 1) { poly('#ff6b6b', 60, 22, 70, 42, 50, 42); rr(50, 40, 20, 40, 8, '#f8f9fa'); poly('#ff6b6b', 50, 70, 40, 84, 50, 80); poly('#ff6b6b', 70, 70, 80, 84, 70, 80); circle(60, 54, 7, '#74c0fc'); flame(60, 90, .5); face(60, 66, .55); return; }
      c.lineWidth = 5; c.strokeStyle = '#ced4da'; c.beginPath(); c.arc(60, 74, 30, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
      ln(1.5, '#495057', [34, 59, 60, 70, 86, 59]); rr(36, 66, 50, 10, 4, '#a9744f'); ln(3, '#495057', [40, 66, 90, 66]); poly('#adb5bd', 90, 62, 98, 66, 90, 70);
      if (lv === 4) { rr(46, 50, 30, 10, 5, '#5c5470'); circle(76, 55, 6, '#74c0fc'); }
      face(58, 82, .55);
    },
    (lv, br) => { // drum
      if (lv === 4 && br === 0) { rr(56, 18, 8, 50, 3, '#5c5470'); ell(60, 84, 24, 20, '#ff8fab'); ell(60, 66, 17, 14, '#ff8fab'); circle(60, 78, 6, '#5c5470'); star(78, 92, 6, '#ffd43b'); face(60, 66, .7); return; }
      if (lv === 4) { ln(3, '#e9c46a', [80, 22, 34, 96]); rr(56, 14, 8, 44, 3, '#5c3d2e'); ell(60, 84, 22, 18, '#c0895e'); ell(60, 64, 16, 13, '#c0895e'); rr(56, 58, 8, 30, 2, '#5c3d2e'); face(60, 66, .65); return; }
      if (lv === 3) { poly('#ffd43b', 78, 44, 96, 34, 96, 58); rr(66, 42, 14, 6, 3, '#fcc419'); }
      rr(36, 60, 48, 40, 8, '#e599f7'); ell(60, 60, 24, 8, '#fff0f6'); ln(2.5, '#fff', [36, 70, 46, 94, 56, 70, 66, 94, 76, 70, 84, 90]);
      if (lv >= 2) ln(4, '#a9744f', [38, 30, 58, 56], [82, 30, 62, 56]);
      face(60, 84, .7);
    },
  ];
  function head(t, lv, br) { return outlined(120, 120, () => { const s = [0.85, 0.93, 1, 1.04][lv - 1]; c.translate(60, 70); c.scale(s, s); c.translate(-60, -70); HEAD[t](lv, br); }); }
  function base(col, lv, br) {
    return outlined(120, 70, () => {
      if (lv === 1) { rr(32, 26, 56, 26, 6, '#d9a066'); ln(2, '#a86f3899', [32, 39, 88, 39], [50, 26, 50, 52], [70, 26, 70, 52]); return; }
      if (lv === 2) { rr(26, 20, 68, 32, 10, '#d0c9e6'); ln(2, '#9d94bf88', [26, 36, 94, 36], [46, 20, 46, 36], [74, 20, 74, 36], [60, 36, 60, 52]); return; }
      if (lv === 4) { rr(18, 10, 84, 46, 16, '#ffd43b'); }
      rr(22, 14, 76, 38, 13, col); rr(28, 18, 64, 8, 4, '#ffffff77');
      for (const x of [36, 60, 84]) circle(x, 40, 3.5, lv === 4 ? (br ? '#ffd43b' : '#ff8fab') : '#ffffffaa');
    });
  }
  // ---- jelly enemies ----
  function jelly(E, phase) {
    const K = 2.5, r = E.r, w = (r * 2 + 26) * K, h = (r * 2 + 34) * K;
    return outlined(w, h, () => {
      c.scale(K, K); const cx = w / K / 2, cy = h / K / 2 + 4;
      let col = E.col; if (E.boss === 2 && E.n && phase !== undefined && E.col === '#ffc9c9') col = ['#ffc9c9', '#d0bfff', '#ffd8a8'][phase];
      if (E.fly) { ell(cx - r, cy - r * .3, r * .6, r * .38, '#ffffff', -.5); ell(cx + r, cy - r * .3, r * .6, r * .38, '#ffffff', .5); }
      const g = c.createRadialGradient(cx - r * .3, cy - r * .5, r * .2, cx, cy, r * 1.2); g.addColorStop(0, '#ffffff'); g.addColorStop(.3, col); g.addColorStop(1, col);
      c.fillStyle = g; c.beginPath(); c.moveTo(cx - r, cy + r * .55); c.bezierCurveTo(cx - r * 1.1, cy - r * 1.25, cx + r * 1.1, cy - r * 1.25, cx + r, cy + r * .55);
      for (let i = 0; i < 4; i++) { const x0 = cx + r - (r / 2) * i, x1 = x0 - r / 2; c.quadraticCurveTo((x0 + x1) / 2, cy + r * .85, x1, cy + r * .55); }
      c.closePath(); c.fill();
      shine(cx - r * .45, cy - r * .45, r * .22, r * .13);
      c.save(); c.translate(cx, cy - r * .05); c.scale(r / 15, r / 15); face(0, 0, 1, phase === 2 ? '#c92a2a' : OL); c.restore();
      if (E.armor) { c.fillStyle = '#868e96'; c.beginPath(); c.ellipse(cx, cy - r * .55, r * .82, r * .42, 0, Math.PI, 0); c.fill(); rr(cx - r * .85, cy - r * .62, r * 1.7, r * .16, 2, '#ced4da'); }
      if (E.boss) {
        const top = cy - r * (E.armor ? 1.05 : .8), cw = r * (E.boss === 2 ? .85 : .55);
        poly('#ffd43b', cx - cw, top + 7, cx - cw, top - 5, cx - cw / 2, top + 1, cx, top - 9, cx + cw / 2, top + 1, cx + cw, top - 5, cx + cw, top + 7); circle(cx, top + 2, 2.4, '#ff6b9a');
      }
      if (E.armor && E.boss) for (const s of [-1, 1]) poly('#e7f5ff', cx + s * r * .5, cy - r * .7, cx + s * r * 1.05, cy - r * 1.3, cx + s * r * .82, cy - r * .5);
    }, 4);
  }
  // ---- projectiles & misc sprites ----
  const sprites = {
    p0: () => outlined(50, 50, () => carrot(25, 25, .45, Math.PI / 2, false, false), 3),
    p1: () => outlined(36, 36, () => { circle(18, 18, 10, '#a5d8ff'); shine(14, 14, 4, 2.5); }, 3),
    p5: () => outlined(36, 40, () => { c.fillStyle = '#fcc419'; c.beginPath(); c.moveTo(18, 6); c.quadraticCurveTo(30, 22, 26, 28); c.quadraticCurveTo(18, 36, 10, 28); c.quadraticCurveTo(6, 22, 18, 6); c.fill(); shine(14, 24, 3, 2); }, 3),
    p7: () => outlined(40, 44, () => flame(20, 24, .9), 3),
    p8: () => outlined(64, 24, () => { ln(4, '#a9744f', [6, 12, 50, 12]); poly('#adb5bd', 48, 5, 60, 12, 48, 19); poly('#ff8fab', 4, 6, 14, 12, 4, 18); }, 3),
    p9: () => outlined(56, 30, () => { rr(8, 8, 34, 14, 7, '#f8f9fa'); poly('#ff6b6b', 42, 8, 52, 15, 42, 22); flame(6, 15, .4); }, 3),
    pstar: () => outlined(36, 36, () => star(18, 18, 11, '#ffe066'), 3),
    coin: () => outlined(36, 36, () => coin(18, 18, 11), 3),
    house: () => outlined(170, 160, () => {
      rr(108, 26, 18, 34, 4, '#e8885a'); ell(117, 18, 10, 6, '#ffffffcc');
      rr(30, 72, 110, 76, 12, '#e9b872');
      poly('#ff8fab', 16, 82, 85, 18, 154, 82); for (let x = 22; x <= 148; x += 14) circle(x, 82, 7, '#fff');
      rr(70, 108, 30, 40, 14, '#a9744f'); circle(93, 130, 2.5, '#ffd43b');
      for (const x of [48, 122]) { c.fillStyle = '#ffe066'; c.beginPath(); c.moveTo(x, 112); c.bezierCurveTo(x - 14, 100, x - 10, 88, x, 96); c.bezierCurveTo(x + 10, 88, x + 14, 100, x, 112); c.fill(); }
      for (const [x, y, col] of [[40, 136, '#74c0fc'], [132, 136, '#69db7c'], [60, 52, '#ffd43b'], [110, 56, '#b197fc']]) circle(x, y, 4, col);
      face(85, 94, 1.1);
    }, 5),
    gate: () => outlined(110, 80, () => {
      for (const x of [10, 82]) { rr(x, 20, 18, 60, 6, '#fff'); for (let y = 24; y < 78; y += 14) poly('#ff8fab', x, y, x + 18, y - 6, x + 18, y + 2, x, y + 8); }
      c.lineWidth = 14; c.strokeStyle = '#b197fc'; c.beginPath(); c.arc(55, 34, 36, Math.PI, 0); c.stroke();
      for (const x of [34, 55, 76]) circle(x, 8 + Math.abs(55 - x) * .3, 5, '#ffe066');
    }, 4),
    bunny: () => outlined(120, 140, () => {
      ell(44, 30, 10, 26, '#fff', -.15); ell(76, 30, 10, 26, '#fff', .15); ell(44, 32, 5, 18, '#ffc9de', -.15); ell(76, 32, 5, 18, '#ffc9de', .15);
      ell(60, 112, 26, 24, '#fff'); ell(36, 104, 7, 11, '#fff', .5); ell(86, 94, 7, 11, '#fff', -.9); circle(60, 72, 30, '#fff'); face(60, 76, 1.2);
      c.fillStyle = '#ff6b9a'; c.beginPath(); c.moveTo(60, 124); c.bezierCurveTo(46, 112, 52, 100, 60, 108); c.bezierCurveTo(68, 100, 74, 112, 60, 124); c.fill();
    }, 4),
    bear: () => outlined(120, 140, () => {
      circle(34, 48, 12, '#c08552'); circle(86, 48, 12, '#c08552'); circle(34, 48, 6, '#f1d1b5'); circle(86, 48, 6, '#f1d1b5');
      ell(60, 112, 28, 24, '#c08552'); ell(34, 102, 8, 12, '#c08552', .5); ell(86, 102, 8, 12, '#c08552', -.5); ell(60, 116, 16, 14, '#f1d1b5');
      circle(60, 72, 31, '#c08552'); ell(60, 84, 13, 9, '#f1d1b5'); ell(60, 80, 4, 3, OL); face(60, 70, 1.15);
    }, 4),
  };
  // ---- decorations per theme ----
  const DECOR = {
    tree: () => outlined(90, 110, () => { rr(38, 64, 14, 40, 4, '#a9744f'); circle(30, 54, 20, '#69db7c'); circle(60, 54, 20, '#69db7c'); circle(45, 34, 24, '#8ce99a'); shine(36, 26, 7, 4); circle(30, 58, 3, '#ff8787'); circle(62, 40, 3, '#ff8787'); }),
    bush: () => outlined(70, 50, () => { circle(20, 30, 14, '#69db7c'); circle(50, 30, 14, '#69db7c'); circle(35, 22, 16, '#8ce99a'); circle(28, 24, 3, '#fff'); circle(46, 28, 3, '#ffa8a8'); }),
    mush: () => outlined(50, 50, () => { rr(19, 24, 12, 18, 5, '#fff3e0'); ell(25, 24, 18, 12, '#ff6b6b'); circle(18, 20, 3, '#fff'); circle(31, 18, 3, '#fff'); }),
    rock: () => outlined(50, 36, () => { ell(25, 20, 18, 11, '#ced4da'); shine(19, 15, 5, 3); }),
    pine: () => outlined(80, 110, () => { rr(34, 86, 12, 18, 3, '#a9744f'); for (const [y, w] of [[90, 34], [66, 28], [44, 20]]) { poly('#40c057', 40 - w, y, 40, y - 30, 40 + w, y); poly('#fff', 40 - w * .45, y - 16, 40, y - 30, 40 + w * .45, y - 16); } }),
    snowman: () => outlined(64, 90, () => { circle(32, 64, 20, '#fff'); circle(32, 34, 15, '#fff'); rr(20, 10, 24, 14, 3, '#5c5470'); rr(14, 22, 36, 5, 2, '#5c5470'); poly('#ff922b', 32, 36, 46, 38, 32, 40); face(32, 32, .7); rr(18, 46, 28, 6, 3, '#ff6b6b'); }),
    lolli: () => outlined(60, 100, () => { rr(27, 40, 6, 56, 3, '#fff'); circle(30, 30, 22, '#ff8fab'); ln(5, '#fff', [30, 30, 38, 26, 36, 18, 26, 18, 20, 28, 24, 40, 38, 42, 48, 32]); }),
    cupcake: () => outlined(60, 64, () => { poly('#74c0fc', 12, 34, 48, 34, 42, 58, 18, 58); cloud(30, 30, .55, '#fff0f6'); circle(30, 12, 5, '#ff6b6b'); }),
    cane: () => outlined(50, 90, () => { c.lineWidth = 10; c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(30, 84); c.lineTo(30, 30); c.arc(20, 30, 10, 0, Math.PI, true); c.stroke(); c.strokeStyle = '#ff6b6b'; c.setLineDash([6, 8]); c.stroke(); c.setLineDash([]); }),
    flower: (col) => outlined(30, 30, () => daisy(15, 15, 7, col, '#ffd43b'), 2.5),
  };
  const THEMES = [
    { base: '#bde69a', light: '#d3f2b3', tuft: '#8fcf6a', path: '#f8e6c0', edge: '#e2bd7f', stone: '#ecd29f', tile: '#ffffff', decor: ['tree', 'bush', 'tree', 'mush', 'rock', 'bush'], flowers: ['#ffa8a8', '#fff', '#ffe066', '#d0bfff'] },
    { base: '#e3f1fc', light: '#f6fbff', tuft: '#b9dcfa', path: '#ffffff', edge: '#a5d0f5', stone: '#e7f5ff', tile: '#ffffff', decor: ['pine', 'snowman', 'pine', 'rock', 'pine'], flowers: ['#a5d8ff', '#fff', '#d0bfff'] },
    { base: '#ffd9ea', light: '#ffecf4', tuft: '#ffb3d1', path: '#fff6cc', edge: '#ffc94d', stone: '#ffeaa0', tile: '#ffffff', decor: ['lolli', 'cupcake', 'cane', 'lolli', 'cupcake'], flowers: ['#ff8fab', '#fff', '#b197fc', '#74c0fc'] },
  ];
  const decoCache = {};
  const deco = (k, a) => decoCache[k + (a || '')] || (decoCache[k + (a || '')] = DECOR[k](a));
  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // whole background: grass + tiles + path + margin decorations, in world coords (map at y 0..H)
  function background(ch, W, H, GH, OY, CELL, pts, isPath) {
    const K = 2, th = THEMES[ch - 1], cv = mk(W * K, GH * K), g = cv.getContext('2d'), R = rng(ch * 99 + GH);
    const prev = c; c = g;
    g.scale(K, K); g.translate(0, OY);
    g.fillStyle = th.base; g.fillRect(0, -OY, W, GH);
    for (let i = 0; i < 60; i++) { g.fillStyle = th.light + '88'; g.beginPath(); g.ellipse(R() * W, -OY + R() * GH, 20 + R() * 40, 10 + R() * 18, 0, 0, 7); g.fill(); }
    // buildable tiles
    for (let y = 0; y < H / CELL; y++) for (let x = 0; x < W / CELL; x++) {
      if (isPath(x, y)) continue;
      g.fillStyle = th.tile + '26'; g.beginPath(); g.roundRect(x * CELL + 3, y * CELL + 3, CELL - 6, CELL - 6, 9); g.fill();
    }
    // tufts
    g.lineWidth = 1.6; g.strokeStyle = th.tuft; g.lineCap = 'round';
    for (let i = 0; i < 90; i++) { const x = R() * W, y = -OY + R() * GH; g.beginPath(); g.moveTo(x - 3, y - 4); g.lineTo(x, y); g.lineTo(x + 3, y - 5); g.stroke(); }
    // path
    g.lineCap = 'round'; g.lineJoin = 'round';
    const trace = () => { g.beginPath(); g.moveTo(pts[0].x, pts[0].y - 30); for (const p of pts) g.lineTo(p.x, p.y); };
    trace(); g.lineWidth = CELL * .84 + 7; g.strokeStyle = OL; g.stroke();
    trace(); g.lineWidth = CELL * .84; g.strokeStyle = th.edge; g.stroke();
    trace(); g.lineWidth = CELL * .68; g.strokeStyle = th.path; g.stroke();
    // stepping stones
    let acc = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], L = Math.hypot(b.x - a.x, b.y - a.y);
      for (let d = (22 - acc % 22); d < L; d += 22) { const t = d / L, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t; g.fillStyle = th.stone; g.beginPath(); g.roundRect(x - 6 + (R() - .5) * 8, y - 5 + (R() - .5) * 8, 12, 10, 4); g.fill(); }
      acc += L;
    }
    // flowers on grass
    for (let i = 0; i < 26; i++) {
      const x = R() * W, y = -OY + R() * GH, cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
      if (y > -20 && y < H + 10 && isPath(cx, cy)) continue;
      const f = deco('flower', th.flowers[Math.floor(R() * th.flowers.length)]); g.drawImage(f, x - 7, y - 7, 15, 15);
    }
    // margin decorations (outside the playable grid)
    const place = (y0, y1) => {
      if (y1 - y0 < 26) return;
      const items = [];
      for (let x = 12; x < W; x += 34 + R() * 26) {
        if (y0 < 0 && Math.abs(x - pts[0].x) < 44) continue;
        const k = th.decor[Math.floor(R() * th.decor.length)], img = deco(k);
        const s = Math.min(1, (y1 - y0) / (img.height / 2) * .9) * (.38 + R() * .14);
        const w = img.width / 2 * s, h = img.height / 2 * s;
        items.push([img, x - w / 2, y0 + (y1 - y0 - h) * R() * .7 + (y1 - y0 - h) * .15, w, h]);
      }
      items.sort((p, q) => p[2] + p[4] - q[2] - q[4]).forEach(([img, x, y, w, h]) => g.drawImage(img, x, y, w, h));
    };
    place(-OY + 4, -8); place(H + 8, H + OY - 4);
    c = prev;
    return cv;
  }
  const dataCache = {};
  function towerIcon(t, lv, br, col) {
    const k = t + '_' + lv + '_' + br; if (dataCache[k]) return dataCache[k];
    const cv = mk(120, 140), g = cv.getContext('2d'); g.drawImage(base(col, lv, br), 0, 70); g.drawImage(head(t, lv, br), 0, 8);
    return dataCache[k] = cv.toDataURL();
  }
  function spriteURL(k) { return dataCache[k] || (dataCache[k] = sprites[k]().toDataURL()); }
  return { outlined, head, base, jelly, sprites, background, towerIcon, spriteURL };
})();
