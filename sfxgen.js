// ❄️ ice / spirit sound pack generator for couple-td — pure JS (runs in node or a browser), outputs 16-bit mono WAV bytes.
// A port of tools/synth_ice.py: layered bells, cracks, shatters, howl, storms … reverb by FFT convolution.
function SFXGEN(SR = 22050, seed = 7, raw = false) {
  let s = seed >>> 0; const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const U = (a, b) => a + rnd() * (b - a), gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(6.283185307 * rnd());
  const N = sec => Math.max(1, Math.round(SR * sec)), Z = sec => new Float64Array(N(sec)), noise = sec => { const x = Z(sec); for (let i = 0; i < x.length; i++) x[i] = gauss(); return x; };
  const T = (sec, f) => { const x = Z(sec); for (let i = 0; i < x.length; i++) x[i] = f(i / SR, i); return x; };
  const biquad = (x, type, f, Q) => { f = Math.min(f, SR * .45); const w = 2 * Math.PI * f / SR, c = Math.cos(w), al = Math.sin(w) / (2 * Q); let b0, b1, b2, a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
    if (type === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = (1 - c) / 2; } else { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = (1 + c) / 2; }
    const y = new Float64Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; };
  const QS = { 2: [.7071], 4: [.5412, 1.3066] }, lp = (x, f, o = 4) => QS[o].reduce((y, q) => biquad(y, 'lp', f, q), x), hp = (x, f, o = 4) => QS[o].reduce((y, q) => biquad(y, 'hp', f, q), x);
  const bp = (x, lo, hi, o = 4) => lp(hp(x, lo, o), hi, o);
  const add = (a, b, g = 1) => { const n = Math.max(a.length, b.length), y = new Float64Array(n); for (let i = 0; i < n; i++) y[i] = (a[i] || 0) + (b[i] || 0) * g; return y; };
  const mul = (a, f) => { const y = new Float64Array(a.length); for (let i = 0; i < a.length; i++) y[i] = a[i] * f(i / SR, i); return y; };
  const at = (buf, x, t, g = 1) => { const i0 = Math.round(t * SR); for (let i = 0; i < x.length && i0 + i < buf.length; i++) if (i0 + i >= 0) buf[i0 + i] += x[i] * g; };
  const fft = (re, im, inv) => { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
    for (let len = 2; len <= n; len <<= 1) { const a = (inv ? 2 : -2) * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const ur = re[i + k], ui = im[i + k], vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci, vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
      re[i + k] = ur + vr; im[i + k] = ui + vi; re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi; const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr; } } } if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; } };
  const conv = (a, b) => { const L = a.length + b.length - 1; let n = 1; while (n < L) n <<= 1; const ar = new Float64Array(n), ai = new Float64Array(n), br = new Float64Array(n), bi = new Float64Array(n); ar.set(a); br.set(b); fft(ar, ai); fft(br, bi);
    for (let i = 0; i < n; i++) { const r = ar[i] * br[i] - ai[i] * bi[i], m = ar[i] * bi[i] + ai[i] * br[i]; ar[i] = r; ai[i] = m; } fft(ar, ai, true); return ar.subarray(0, L); };
  const verb = (x, sec = 1.6, mix = .3, damp = 3000) => { let ir = lp(mul(noise(sec), t => Math.exp(-t * 4.5 / sec)), damp, 2); let e = 0; for (const v of ir) e += v * v; e = Math.sqrt(e) || 1; ir = ir.map(v => v / e);
    const w = conv(x, ir).subarray(0, x.length + N(sec)), y = new Float64Array(w.length); for (let i = 0; i < y.length; i++) y[i] = (x[i] || 0) * (1 - mix) + w[i] * mix; return y; };
  const bell = (f, sec, decay = 1, parts = [[1, 1], [2.76, .5], [5.4, .3], [8.93, .18], [13.34, .1]]) => { const y = Z(sec); for (const [r, a] of parts) for (const det of [1, 1.003]) { const ph = rnd() * 6, fr = f * r * det; if (fr > SR * .48) continue; for (let i = 0; i < y.length; i++) { const t = i / SR; y[i] += a * Math.sin(2 * Math.PI * fr * t + ph) * Math.exp(-t * (2.2 + r * .9) / decay); } }
    for (let i = 0; i < 40 && i < y.length; i++) y[i] *= i / 40; return y; };
  const tink = (f, d = .08) => { f = Math.min(f, SR * .45); return T(d * 4, t => Math.sin(2 * Math.PI * f * t) * Math.exp(-t / d) * (1 + .3 * Math.sin(2 * Math.PI * f * 2.3 * t))); };
  const sweepBP = (n, f0, lo, hi) => { const y = new Float64Array(n.length); for (let k = 0; k < n.length; k += 256) { const fc = f0(k / n.length, k), seg = n.subarray(Math.max(0, k - 1024), k + 256), out = bp(seg, Math.max(40, fc * lo), Math.min(fc * hi, SR * .45), 2); y.set(out.subarray(out.length - Math.min(256, n.length - k)), k); } return y; };
  const fin = x => { let m = 0, mean = 0; for (const v of x) mean += v; mean /= x.length; for (let i = 0; i < x.length; i++) { x[i] -= mean; m = Math.max(m, Math.abs(x[i])); } m = m || 1; const n = Math.round(SR * .03), y = new Int16Array(x.length);
    for (let i = 0; i < x.length; i++) { let v = x[i] / m * .89; if (i > x.length - n) v *= (x.length - i) / n; y[i] = Math.max(-32767, Math.min(32767, Math.round(v * 32767))); } return y; };
  const wav = pcm => { const b = new ArrayBuffer(44 + pcm.length * 2), d = new DataView(b), w = (o, s) => { for (let i = 0; i < s.length; i++) d.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); d.setUint32(4, 36 + pcm.length * 2, true); w(8, 'WAVE'); w(12, 'fmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, SR, true); d.setUint32(28, SR * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); w(36, 'data'); d.setUint32(40, pcm.length * 2, true);
    for (let i = 0; i < pcm.length; i++) d.setInt16(44 + i * 2, pcm[i], true); return new Uint8Array(b); };
  const out = {}, save = (name, x) => { const p = fin(x); out[name] = raw ? Float32Array.from(p, v => v / 32767) : wav(p); };
  const decay = (sec, tau) => T(sec, t => Math.exp(-t / tau)), env = (x, f) => mul(x, f);
  // crystal chime
  { let x = add(add(bell(1568, 2.6, 1), bell(2349, 2.6, .8), .5), bell(3136, 2.6, .6), .25); at(x, hp(noise(.01), 4000), 0, .5); save('ice_chime', verb(x, 2.2, .35, 6000)); }
  // ice crack
  { const x = Z(.9); for (let i = 0; i < 9; i++) at(x, env(bp(noise(.03), 1800, 7000), t => Math.exp(-t / .006)), i * .022 + rnd() * .01, Math.pow(1 - i / 10, 1.5));
    at(x, T(.25, t => Math.sin(2 * Math.PI * 110 * t) * Math.exp(-t / .05)), 0, .8); at(x, env(bp(noise(.4), 300, 1500), t => Math.exp(-t / .08)), .02, .3); save('ice_crack', verb(x, .9, .25)); }
  // glass shatter
  { const x = Z(2.2); at(x, env(hp(noise(.12), 1500), t => Math.exp(-t / .03)), 0, 1.2); at(x, T(.3, t => Math.sin(2 * Math.PI * 90 * t) * Math.exp(-t / .07)), 0, .7);
    for (let i = 0; i < 110; i++) { const tt = Math.pow(rnd(), 2.2) * 1.6; at(x, tink(U(2800, 9500), U(.02, .12)), tt, U(.15, .5) * (1 - tt / 1.8)); } save('ice_shatter', verb(x, 1.6, .3, 9000)); }
  // freeze "shhk"
  { const sec = .9, n = noise(sec); let y = sweepBP(n, u => 700 * Math.pow(9, Math.min(u * sec / .38, 1)), .7, 1.4); y = mul(y, t => Math.min(t / .3, 1) * Math.exp(-Math.max(t - .38, 0) / .07));
    for (let i = 0; i < 30; i++) at(y, tink(U(4000, 10000), .03), .3 + rnd() * .45, .25); save('ice_freeze', verb(y, 1.2, .3, 9000)); }
  // ice boom
  { const sec = 3; let ph = 0; const sub = T(sec, t => { ph += 2 * Math.PI * (70 * Math.exp(-t * 1.4) + 30) / SR; return Math.sin(ph) * Math.exp(-t / .55); });
    let x = add(add(mul(sub, () => 1.2), env(lp(noise(sec), 900), t => Math.exp(-t / .25)), .7), env(hp(noise(sec), 2500), t => Math.exp(-t / .15)), .4);
    for (let i = 0; i < 60; i++) { const tt = Math.pow(rnd(), 2) * 1.8; at(x, tink(U(2500, 8000), U(.03, .1)), .05 + tt, .2 * (1 - tt / 2)); } save('ice_boom', verb(x, 2.4, .32, 5000)); }
  // fox howl
  { const sec = 2.4, kf = [[0, 330], [.25, 520], [.9, 600], [1.7, 470], [2.4, 380]], fq = t => { for (let i = 1; i < kf.length; i++) if (t <= kf[i][0]) { const [a, fa] = kf[i - 1], [b, fb] = kf[i]; return fa + (fb - fa) * (t - a) / (b - a); } return 380; };
    let ph = 0; const src = T(sec, t => { ph += 2 * Math.PI * fq(t) * (1 + .012 * Math.sin(2 * Math.PI * 5.5 * t) * Math.min(t / .5, 1)) / SR; let v = 0; for (let k = 1; k < 14; k++) if (fq(t) * k < SR * .45) v += Math.sin(k * ph) / Math.pow(k, 1.1); return v; });
    let v = add(add(add(bp(src, 500, 900, 2), bp(src, 1000, 1500, 2), .6), bp(src, 2300, 3200, 2), .25), bp(noise(sec), 800, 3000), .12); v = mul(v, t => Math.min(t / .18, 1) * Math.exp(-Math.max(t - 1.6, 0) / .3)); save('fox_howl', verb(v, 2.6, .4, 4500)); }
  // suzu
  { const x = Z(2); for (const sh of [0, .55]) for (let i = 0; i < 14; i++) at(x, bell(U(2400, 4300), .6, .25, [[1, 1], [2.4, .4], [3.9, .2]]), sh + rnd() * .22, U(.3, .7)); save('suzu', verb(x, 1.5, .3, 8000)); }
  // clap
  { const x = Z(.7); [1, .7, .5].forEach((g, i) => at(x, env(bp(noise(.04), 900, 3500), t => Math.exp(-t / .008)), i * .009, g)); save('clap', verb(x, 1.2, .35, 6000)); }
  // ofuda flutter
  { const sec = 1; const x = add(mul(bp(noise(sec), 1200, 5000), t => (.3 + .7 * (Math.sin(2 * Math.PI * (28 + 10 * t) * t) > 0 ? 1 : 0)) * Math.sin(Math.PI * Math.min(t / sec, 1))), mul(bp(noise(sec), 300, 1200), t => .3 * Math.sin(Math.PI * t / sec))); save('ofuda', verb(x, .8, .2)); }
  // whoosh
  { const sec = 1.1, n = noise(sec); save('whoosh', mul(sweepBP(n, u => 300 + 3200 * Math.sin(Math.PI * Math.min(u, 1)), .6, 1.5), t => Math.pow(Math.sin(Math.PI * t / sec), 1.5))); }
  // aurora pad
  { const sec = 4.5; let x = Z(sec); for (const f of [220, 329.6, 440, 493.9, 659.3, 739.99]) for (const d of [-.004, 0, .004]) { const ff = f * (1 + d); for (let i = 0; i < x.length; i++) { const ph = 2 * Math.PI * ff * i / SR; let v = 0; for (let k = 1; k < 8; k++) if (ff * k < SR * .45) v += Math.sin(k * ph) / k; x[i] += v; } }
    x = add(add(bp(x, 400, 900, 2), bp(x, 1000, 1400, 2), .6), bp(x, 2400, 3200, 2), .2); x = mul(x, t => Math.min(t / 1.4, 1) * Math.min((sec - t) / 1.2, 1)); for (let i = 0; i < 25; i++) at(x, tink(U(3000, 7000), .2), U(.5, 4), .08); save('aurora_pad', verb(x, 3, .5, 5000)); }
  // steam burst
  { const sec = 3.2; const x = add(add(env(hp(noise(sec), 1800), t => Math.exp(-t / .9) * .8 + .2 * Math.exp(-t / 2.5)), env(lp(noise(sec), 300), t => 1.2 * Math.exp(-t / .2))), T(sec, t => Math.sin(2 * Math.PI * 55 * t) * Math.exp(-t / .3))); save('steam_burst', verb(x, 1.5, .25)); }
  // storms
  const storm = ice => { const sec = 5, n = noise(sec); let w = Z(sec); for (const [c, g] of [[380, 1], [900, .6], [1900, .35]]) { const fr = U(.2, .5), p0 = rnd() * 6; w = add(w, mul(bp(n, c * .8, c * 1.25, 2), t => g * (1 + .5 * Math.sin(2 * Math.PI * fr * t + p0)))); }
    w = mul(w, t => Math.min(t / .6, 1) * Math.min((sec - t) / .8, 1));
    if (ice) for (let i = 0; i < 160; i++) at(w, tink(U(3000, 9000), .03), U(.2, 4.6), .25); else { const g = bp(noise(sec), 2500, 7000); w = add(add(w, mul(g, t => (rnd() < .02 ? 2 : 0) * Math.min(t / .6, 1))), lp(noise(sec), 160), .5); }
    return verb(w, 1.4, .25); };
  save('storm_ice', storm(true)); save('storm_sand', storm(false));
  save('snap', verb(add(env(bp(noise(.2), 2000, 5000), t => Math.exp(-t / .012)), T(.2, t => Math.sin(2 * Math.PI * 1800 * t) * Math.exp(-t / .02)), .5), .8, .3, 7000));
  save('tick', verb(add(T(.15, t => Math.sin(2 * Math.PI * 3200 * t) * Math.exp(-t / .01)), T(.15, t => Math.sin(2 * Math.PI * Math.min(6100, SR * .45) * t) * Math.exp(-t / .006)), .6), 1.4, .4, 6000));
  { const x = add(env(lp(noise(.45), 1400), t => Math.exp(-t / .07)), T(.45, t => Math.sin(2 * Math.PI * 140 * t) * Math.exp(-t / .06))); for (let i = 0; i < 6; i++) at(x, env(bp(noise(.02), 2500, 8000), t => Math.exp(-t / .004)), .01 + i * .018, .6); save('ice_bite', verb(x, .7, .2)); }
  // ⚔️ light swords: metallic ring (inharmonic partials), a gate's rising shimmer, a fire whoosh, a hit
  const ring = (f0, sec, dk) => { const y = Z(sec); for (const [r, a] of [[1, 1], [2.32, .7], [4.25, .45], [6.63, .3], [8.9, .2]]) { const fr = Math.min(f0 * r, SR * .45), ph = rnd() * 6; for (let i = 0; i < y.length; i++) { const t = i / SR; y[i] += a * Math.sin(2 * Math.PI * fr * t * (1 + .004 * t) + ph) * Math.exp(-t * (1.5 + r * .6) / dk); } } return y; };
  { let x = add(ring(1850, 1.6, .9), env(bp(noise(1.6), 3000, 9000), t => Math.min(t / .12, 1) * Math.exp(-Math.max(t - .12, 0) / .08)), .5); save('sword_shing', verb(x, 1.6, .3, 8000)); }
  { const x = Z(1.6); for (let i = 0; i < 16; i++) at(x, tink(1200 * Math.pow(2, i / 8), .12), i * .035, .4); at(x, add(bell(1046, 1.4, 1, [[1, 1], [2, .4], [3, .2]]), bell(1568, 1.4, .8, [[1, 1], [2, .3]]), .6), .25, .4);
    save('gate_open', verb(mul(add(x, bp(noise(1.6), 2000, 7000), .15), t => Math.min(t / .05, 1)), 1.8, .35, 7000)); }
  { const sec = .4, n = noise(sec); let x = mul(sweepBP(n, u => 900 + 4000 * u, .6, 1.5), t => Math.sin(Math.PI * Math.min(t / sec, 1))); x = add(x, ring(2600, sec, .25), .35); save('sword_fire', verb(x, .6, .2, 8000)); }
  { const x = add(add(T(.5, t => Math.sin(2 * Math.PI * 120 * t) * Math.exp(-t / .06)), env(bp(noise(.5), 800, 3500), t => Math.exp(-t / .015)), .8), ring(2900, .5, .2), .3); save('sword_hit', verb(x, .7, .2, 6000)); }
  // rift gate: a glass crackle, an air-tear whoosh with a low hum swelling, a closing breath with a soft thump
  { const x = Z(.8); for (let i = 0; i < 12; i++) at(x, env(bp(noise(.03), 2500, 9000), t => Math.exp(-t / .005)), i * .018 + rnd() * .012, Math.pow(1 - i / 13, 1.3)); at(x, tink(5200, .05), 0, .5); save('rift_crack', verb(x, .9, .3, 9000)); }
  { const sec = 1.6, n = noise(sec); let x = mul(sweepBP(n, u => 2600 - 2000 * u, .5, 1.6), t => Math.min(t / .15, 1) * Math.exp(-Math.max(t - .3, 0) / .5)); let ph = 0;
    x = add(x, T(sec, t => { ph += 2 * Math.PI * (55 + 25 * Math.min(t / .8, 1)) / SR; return (Math.sin(ph) + .4 * Math.sin(ph * 2.01)) * Math.min(t / .5, 1) * Math.exp(-Math.max(t - .9, 0) / .4); }), .6); save('rift_open', verb(x, 1.6, .35, 5000)); }
  { const sec = 1.4, n = noise(sec); let x = mul(sweepBP(n, u => 400 + 2600 * u, .5, 1.6), t => Math.pow(Math.min(t / 1.1, 1), 2) * Math.exp(-Math.max(t - 1.1, 0) / .08));
    at(x, T(.3, t => Math.sin(2 * Math.PI * 90 * t) * Math.exp(-t / .06)), 1.1, .9); at(x, tink(4200, .08), 1.1, .4); save('rift_close', verb(x, 1.2, .3, 6000)); }
  // 鍔鳴り (tsuba): the katana slides home — a soft scrape, then a crisp double metal "kachin" with a short ring and a low knock
  { const x = Z(1.1); at(x, mul(sweepBP(noise(.3), u => 1600 + 3000 * u, .4, 1.2), t => Math.sin(Math.PI * Math.min(t / .3, 1)) * .55), 0, .45);
    at(x, env(bp(noise(.02), 2500, 9000), t => Math.exp(-t / .002)), .3, .9); at(x, tink(2900, .03), .3, .7); at(x, ring(1320, .7, .14), .3, .75); at(x, tink(4700, .02), .318, .45); at(x, env(bp(noise(.02), 3000, 9000), t => Math.exp(-t / .0015)), .318, .6);
    at(x, T(.2, t => Math.sin(2 * Math.PI * 140 * t) * Math.exp(-t / .03)), .3, .5); save('tsuba', verb(x, 1, .22, 7500)); }
  // liquid-gold gate: a drop into molten metal — a falling blip, a bubble, a shimmering ring
  { const x = Z(1.4); let ph = 0; at(x, T(.18, t => { ph += 2 * Math.PI * (1400 * Math.exp(-t * 22) + 300) / SR; return Math.sin(ph) * Math.exp(-t / .05); }), 0, 1);
    at(x, T(.12, t => Math.sin(2 * Math.PI * (500 + 900 * t / .12) * t) * Math.exp(-t / .04)), .03, .5); at(x, add(bell(1318, 1.2, .8, [[1, 1], [2.01, .4], [3.4, .2]]), bell(1976, 1.2, .6, [[1, 1], [2, .3]]), .5), .02, .35);
    save('ripple_drop', verb(x, 1.6, .38, 6000)); }
  return out;
}
if (typeof module !== 'undefined') module.exports = SFXGEN;
// in the game: build the pack in a background worker (≈1–4 s, never blocks play) and hand back raw samples
function sfxgenStart(SR, done) { try { const src = SFXGEN.toString() + `;onmessage=e=>{const o=SFXGEN(e.data,7,true);postMessage(o,Object.values(o).map(a=>a.buffer));}`, w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))); w.onmessage = e => { done(e.data); w.terminate(); }; w.postMessage(SR); } catch (e) { try { done(SFXGEN(SR, 7, true)); } catch (e2) {} } }
