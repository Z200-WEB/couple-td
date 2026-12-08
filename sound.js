'use strict';
// ===== tiny synth: sound effects + a cheerful BGM loop, no audio files needed =====
const Snd = (() => {
  let ac = null, master = null, sfxBus = null, musBus = null, timer = null, step = 0, next = 0;
  let muted = false; try { muted = localStorage.getItem('ctd-mute') === '1'; } catch (e) {}
  const last = {};
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = muted ? 0 : 1; master.connect(ac.destination);
      sfxBus = ac.createGain(); sfxBus.gain.value = .55; sfxBus.connect(master);
      musBus = ac.createGain(); musBus.gain.value = .16; musBus.connect(master);
      bgm();
    } catch (e) { ac = null; }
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
    pew: () => tone(900 + Math.random() * 200, .07, 'triangle', .05, 1.7),
    ice: () => tone(1400, .12, 'sine', .05, .6),
    zap: () => { noise(.12, .1, 4000); tone(1800, .08, 'square', .02, .5); },
    boom: () => { noise(.3, .22, 600); tone(110, .3, 'sine', .2, .5); },
    thud: () => tone(160, .12, 'sine', .12, .6),
    pop: () => tone(520 + Math.random() * 380, .09, 'sine', .09, 2.2),
    coin: () => { tone(988, .05, 'square', .035); tone(1319, .12, 'square', .035, 1, .05); },
    build: () => { tone(523, .08, 'triangle', .12); tone(784, .14, 'triangle', .12, 1, .07); },
    up: () => arp([523, 659, 784, 1046], .06, .14),
    sell: () => arp([784, 523], .07, .12),
    hurt: () => { tone(220, .22, 'sawtooth', .07, .5); noise(.1, .08, 900); },
    wave: () => arp([392, 523, 659, 784], .09, .16),
    win: () => arp([523, 659, 784, 1046, 784, 1046, 1319], .12, .25),
    lose: () => arp([392, 349, 311, 262], .22, .35, 'triangle', .1),
    love: () => arp([659, 784, 988, 1319, 1568], .08, .3, 'sine', .14),
    freeze: () => { tone(2000, .6, 'sine', .05, .3); noise(.4, .05, 6000); },
    tap: () => tone(700, .04, 'sine', .05, 1.3),
    emo: () => arp([880, 1175], .07, .1, 'sine', .08),
  };
  function play(n) {
    if (!ac || muted || !FX[n]) return;
    const now = performance.now(); if (last[n] && now - last[n] < 55) return; last[n] = now;
    FX[n]();
  }
  // BGM: bouncy pentatonic loop (melody + bass + soft chord pad)
  const M = [72, 0, 76, 79, 81, 0, 79, 76, 74, 0, 76, 0, 72, 69, 72, 0, 67, 0, 69, 72, 74, 0, 72, 69, 67, 0, 64, 67, 69, 0, 0, 0];
  const B = [48, 48, 45, 45, 43, 43, 45, 47];
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  function bgm() {
    if (timer || !ac) return;
    const sp = 60 / 118 / 2; next = ac.currentTime + .15;
    timer = setInterval(() => {
      if (!ac) return;
      while (next < ac.currentTime + .35) {
        const i = step % 32;
        if (M[i]) tone(hz(M[i]), sp * 1.6, 'triangle', .22, 1, next - ac.currentTime, musBus);
        if (i % 4 === 0) { const b = B[(step >> 2) % 8]; tone(hz(b), sp * 3.5, 'sine', .3, 1, next - ac.currentTime, musBus); }
        if (i % 2 === 1) tone(hz(84), .03, 'square', .03, 1, next - ac.currentTime, musBus);
        step++; next += sp;
      }
    }, 90);
  }
  function setMuted(m) { muted = m; try { localStorage.setItem('ctd-mute', m ? '1' : '0'); } catch (e) {} if (master) master.gain.value = m ? 0 : 1; }
  document.addEventListener('pointerdown', init, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend(); else ac.resume(); });
  return { play, init, setMuted, get muted() { return muted; } };
})();
