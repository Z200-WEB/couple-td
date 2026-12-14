'use strict';
// ===== tiny synth: sound effects + a cheerful BGM loop, no audio files needed =====
const Snd = (() => {
  let ac = null, master = null, sfxBus = null, musBus = null, timer = null, step = 0, next = 0;
  let muted = false; try { muted = localStorage.getItem('ctd-mute') === '1'; } catch (e) {}
  const last = {}, recent = [];
  const GAP = { pew: 160, ice: 180, tshot: 160, thud: 200, zap: 180, pop: 90, boom: 220, slash: 120, coin: 120 }, IMPORTANT = { wave: 1, win: 1, lose: 1, love: 1, up: 1, build: 1, hurt: 1, sell: 1, tap: 1, freeze: 1 };
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = muted ? 0 : 1; master.connect(ac.destination);
      sfxBus = ac.createGain(); sfxBus.gain.value = .55; sfxBus.connect(master);
      musBus = ac.createGain(); musBus.gain.value = .2; musBus.connect(master);
      bgm(); loadSamples();
    } catch (e) { ac = null; }
  }
  // ---- real recorded SFX (Kenney RPG Audio, CC0) layered over the synth ----
  const SMP = {}, SFILES = ['metalLatch','drawKnife2','handleCoins','handleCoins2','chop','dropLeather','doorClose_2','bookFlip2','cloth1','knifeSlice','metalClick','creak1'];
  // ---- ultimate spell layers (generated for this game): loud, on their own bus so other sfx can duck under them ----
  const UFILES = ['rock_rumble', 'rock_spike', 'rock_boom', 'meteor_fall', 'wb_charge', 'wb_swing', 'wb_slice', 'wind_charge', 'wind_roar', 'wind_boom', 'exp_ting', 'blast_roar', 'exp_charge2', 'exp_beam', 'exp_boom', 'exp_fire', 'ice_chime', 'ice_crack', 'ice_shatter', 'ice_freeze', 'ice_boom', 'fox_howl', 'suzu', 'clap', 'ofuda', 'whoosh', 'aurora_pad', 'steam_burst', 'storm_ice', 'storm_sand', 'snap', 'tick', 'ice_bite', 'sword_shing', 'gate_open', 'sword_fire', 'sword_hit', 'rift_crack', 'rift_open', 'rift_close', 'ripple_drop', 'tsuba']; /* ❄️ pack: synthesised for couple-td */ let ultBus = null, duckT = 0;
  function sfx(n, o = {}) {
    if (!ac || muted || !SMP[n]) return; if (!ultBus) { ultBus = ac.createGain(); ultBus.gain.value = .9; ultBus.connect(master); }
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = SMP[n]; s.playbackRate.value = o.rate || 1; g.gain.value = o.v ?? .8; s.connect(g); g.connect(ultBus); const t0 = ac.currentTime + (o.delay || 0); s.start(t0);
    if (o.dur) { g.gain.setTargetAtTime(0, t0 + o.dur, .12); s.stop(t0 + o.dur + .8); }
  }
  function hush(sec) { if (!ac) return; const t = ac.currentTime; for (const [b, v] of [[sfxBus, .55], [musBus, .2]]) { b.gain.cancelScheduledValues(t); b.gain.setTargetAtTime(v * .12, t, .05); b.gain.setTargetAtTime(v, t + sec, .35); } } // 相殺: everything goes quiet for a moment
  function duck(sec) { if (!ac) return; const t = ac.currentTime; sfxBus.gain.cancelScheduledValues(t); sfxBus.gain.setTargetAtTime(.18, t, .08); sfxBus.gain.setTargetAtTime(.55, t + sec, .4); }
  function loadSamples() { const GEN = ['ice_chime','ice_crack','ice_shatter','ice_freeze','ice_boom','fox_howl','suzu','clap','ofuda','whoosh','aurora_pad','steam_burst','storm_ice','storm_sand','snap','tick','ice_bite','sword_shing','gate_open','sword_fire','sword_hit','rift_crack','rift_open','rift_close','ripple_drop','tsuba'];
    if (window.sfxgenStart) sfxgenStart(22050, o => { for (const n in o) { try { const b = ac.createBuffer(1, o[n].length, 22050); b.copyToChannel(o[n], 0); SMP[n] = b; } catch (e) {} } });
    UFILES.filter(n => !GEN.includes(n)).forEach(n => fetch('sfx/' + n + '.mp3?v=1').then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(buf => { SMP[n] = buf; }).catch(() => {})); SFILES.forEach(n => fetch('sfx/' + n + '.mp3').then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(buf => { SMP[n] = buf; }).catch(() => {})); }
  function smp(n, v = .5, rate = 1, delay = 0) {
    if (!ac || !SMP[n]) return; const s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = SMP[n]; s.playbackRate.value = rate * (.94 + Math.random() * .12); g.gain.value = v; s.connect(g); g.connect(sfxBus); s.start(ac.currentTime + delay);
  }
  function tone(f, d, type = 'sine', v = .2, slide = 1, delay = 0, bus = sfxBus) {
    if (!ac) return;
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide !== 1) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + d);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + d + .05);
  }
  let nbuf = null;
  function noise(d, v = .2, f = 800) {
    if (!ac) return;
    if (!nbuf) { nbuf = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate); const a = nbuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
    const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime;
    s.buffer = nbuf; fl.type = 'lowpass'; fl.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
    s.connect(fl); fl.connect(g); g.connect(sfxBus); s.start(t); s.stop(t + d);
  }
  const arp = (fs, gap, d, type = 'triangle', v = .12) => fs.forEach((f, i) => tone(f, d, type, v, 1, i * gap));
  const FX = {
    slash: () => smp('knifeSlice', .45),
    page: () => smp('bookFlip2', .4),
    pew: () => tone(420 + Math.random() * 60, .05, 'sine', .022, .75),
    ice: () => tone(1100, .08, 'sine', .018, .7),
    tshot: () => tone(300 + Math.random() * 40, .045, 'sine', .018, .7),
    zap: () => { noise(.08, .05, 2500); tone(1200, .06, 'sine', .015, .5); },
    boom: () => { smp('doorClose_2', .5, .6); noise(.3, .22, 600); tone(110, .3, 'sine', .2, .5); },
    thud: () => { smp('dropLeather', .3); tone(150, .1, 'sine', .05, .6); },
    pop: () => tone(520 + Math.random() * 380, .07, 'sine', .05, 2.2),
    coin: () => { smp('handleCoins2', .35, 1.15); tone(988, .05, 'square', .035); tone(1319, .12, 'square', .035, 1, .05); },
    build: () => { smp('metalLatch', .7); smp('dropLeather', .5, .8, .05); tone(523, .08, 'triangle', .12); tone(784, .14, 'triangle', .12, 1, .07); },
    up: () => { smp('drawKnife2', .55); arp([523, 659, 784, 1046], .06, .14); },
    sell: () => { smp('handleCoins', .6); arp([784, 523], .07, .12); },
    hurt: () => { smp('chop', .6, .8); tone(220, .22, 'sawtooth', .07, .5); noise(.1, .08, 900); },
    wave: () => { smp('drawKnife2', .4, .8); FX.wave0(); }, wave0: () => arp([392, 523, 659, 784], .09, .16),
    win: () => arp([523, 659, 784, 1046, 784, 1046, 1319], .12, .25),
    lose: () => arp([392, 349, 311, 262], .22, .35, 'triangle', .1),
    love: () => arp([659, 784, 988, 1319, 1568], .08, .3, 'sine', .14),
    freeze: () => { tone(2000, .6, 'sine', .05, .3); noise(.4, .05, 6000); },
    tap: () => { smp('metalClick', .3, 1.3); tone(700, .04, 'sine', .03, 1.3); },
    emo: () => arp([880, 1175], .07, .1, 'sine', .08),
  };
  function play(n) {
    if (!ac || muted || !FX[n]) return;
    const now = performance.now(), gap = GAP[n] || 55; if (last[n] && now - last[n] < gap) return; last[n] = now;
    // global limiter: never more than ~12 short sfx per 250ms, and duck repeated shots when the battle is busy
    while (recent.length && now - recent[0] > 250) recent.shift(); if (recent.length >= 12 && !IMPORTANT[n]) return; recent.push(now);
    FX[n]();
  }
  // BGM: bouncy pentatonic loop (melody + bass + soft chord pad)
  const M = [72, 0, 76, 79, 81, 0, 79, 76, 74, 0, 76, 0, 72, 69, 72, 0, 67, 0, 69, 72, 74, 0, 72, 69, 67, 0, 64, 67, 69, 0, 0, 0];
  const B = [48, 48, 45, 45, 43, 43, 45, 47];
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  // ---- generative per-island music: pad + bass + lead + drums, battle intensity layer ----
  const SONGS = {
    lobby: { bpm: 104, root: 60, scale: [0, 2, 4, 7, 9], prog: [0, 5, 3, 4], q: [0, 4, 7], lead: 'triangle', pad: .05, drums: 0 },
    grass: { bpm: 116, root: 62, scale: [0, 2, 4, 7, 9], prog: [0, 4, 5, 3], q: [0, 4, 7], lead: 'triangle', pad: .05, drums: 1 },
    snow: { bpm: 96, root: 64, scale: [0, 2, 3, 7, 10], prog: [0, 5, 3, 4], q: [0, 3, 7], lead: 'sine', pad: .06, drums: .6, bell: 1 },
    desert: { bpm: 108, root: 62, scale: [0, 1, 4, 5, 7, 8, 10], prog: [0, 0, 1, 0], q: [0, 4, 7], lead: 'sawtooth', pad: .04, drums: 1, tabla: 1 },
    volcano: { bpm: 136, root: 57, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 5, 6, 4], q: [0, 3, 7], lead: 'square', pad: .05, drums: 1.3 },
  };
  let song = SONGS.lobby, songKey = 'lobby', intensity = 0, rev = null, seedStep = 0;
  function reverb() {
    if (rev) return rev; const len = ac.sampleRate * 2.2, b = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    rev = ac.createConvolver(); rev.buffer = b; const g = ac.createGain(); g.gain.value = .35; rev.connect(g); g.connect(musBus); return rev;
  }
  function note(f, d, type, v, t, o = {}) {
    const o1 = ac.createOscillator(), g = ac.createGain(); o1.type = type; o1.frequency.setValueAtTime(f, t);
    if (o.vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 5.5; lg.gain.value = f * .006; l.connect(lg); lg.connect(o1.frequency); l.start(t); l.stop(t + d + .1); }
    let out = g;
    if (o.lp) { const f2 = ac.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = o.lp; g.connect(f2); out = f2; }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + (o.att || .01)); g.gain.setTargetAtTime(0, t + d * .6, d * .35);
    o1.connect(g); out.connect(musBus); if (o.wet) out.connect(reverb()); o1.start(t); o1.stop(t + d + .5);
  }
  function drum(kind, t, v = 1) {
    if (kind === 'k') { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + .14); g.gain.setValueAtTime(.55 * v, t); g.gain.exponentialRampToValueAtTime(.001, t + .22); o.connect(g); g.connect(musBus); o.start(t); o.stop(t + .25); return; }
    if (!nbuf) { nbuf = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate); const a = nbuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nbuf;
    f.type = kind === 'h' ? 'highpass' : 'bandpass'; f.frequency.value = kind === 'h' ? 7000 : kind === 't' ? 900 : 1800;
    const d = kind === 'h' ? .05 : .16; g.gain.setValueAtTime((kind === 'h' ? .09 : .28) * v, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
    s.connect(f); f.connect(g); g.connect(musBus); s.start(t); s.stop(t + d + .02);
  }
  const rng = n => { let x = Math.sin(n * 12.9898 + seedStep * 78.233) * 43758.5453; return x - Math.floor(x); };
  function bgm() {
    if (timer || !ac) return;
    next = ac.currentTime + .15;
    timer = setInterval(() => {
      if (!ac) return;
      const sp = 60 / song.bpm / 4; // 16th note
      while (next < ac.currentTime + .4) {
        const t = next, i = step % 16, bar = Math.floor(step / 16), ch = song.prog[bar % song.prog.length], sc = song.scale, R = song.root;
        const deg = k => R + sc[((ch + k) % sc.length + sc.length) % sc.length] + 12 * Math.floor((ch + k) / sc.length);
        // pad chord at bar start
        if (i === 0) for (const k of [0, 2, 4]) note(hz(deg(k) - 12), sp * 16, 'sawtooth', song.pad, t, { lp: 900, att: .3, wet: 1 });
        // bass
        if (i % 4 === 0 || (intensity > 0 && i % 4 === 2)) note(hz(deg(0) - 24), sp * (i % 4 ? 1.5 : 3), intensity > 1 ? 'square' : 'sine', .26, t, { lp: 500 });
        // lead melody (seeded per bar → repeats every 4 bars)
        const ms = (bar % 4) * 16 + i, r = rng(ms);
        if ((i % 2 === 0 && r < .62) || (intensity > 1 && r < .2)) { const k = Math.floor(rng(ms + 99) * 5) - 1; note(hz(deg(k) + 12), sp * (r < .3 ? 3 : 1.6), song.lead, song.lead === 'square' || song.lead === 'sawtooth' ? .05 : .11, t, { vib: 1, wet: 1, lp: song.lead === 'sawtooth' ? 2400 : 0 }); }
        if (song.bell && i % 8 === 4) note(hz(deg(2) + 24), sp * 6, 'sine', .05, t, { wet: 1 });
        // drums scale with battle intensity
        const dv = song.drums * (intensity ? 1 : .45);
        if (dv) {
          if (i % 8 === 0 || (intensity > 1 && i % 8 === 6)) drum('k', t, dv);
          if (i % 8 === 4) drum(song.tabla ? 't' : 's', t, dv);
          if (i % 2 === 0) drum('h', t, dv * (i % 4 ? .6 : 1));
          if (song.tabla && i % 16 === 11) drum('t', t, dv * .7);
        }
        step++; next += sp;
      }
    }, 90);
  }
  function setSong(k) { if (!SONGS[k] || k === songKey) return; songKey = k; song = SONGS[k]; step = 0; seedStep = Object.keys(SONGS).indexOf(k) + 1; }
  function setIntensity(v) { intensity = v; }
  function setMuted(m) { muted = m; try { localStorage.setItem('ctd-mute', m ? '1' : '0'); } catch (e) {} if (master) master.gain.value = m ? 0 : 1; }
  document.addEventListener('pointerdown', init, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend(); else ac.resume(); });
  return { play, sfx, duck, hush, init, setMuted, setSong, setIntensity, get muted() { return muted; } };
})();
