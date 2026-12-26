/* All sound is made here, in the browser: no audio files. It listens to the flight (speed, depth, storm, trains) and follows. */
const hz = (m) => 440 * 2 ** ((m - 69) / 12), cl = (x) => Math.min(1, Math.max(0, x));
export function createSound() {
  let C, master, pre, lp, verb, dry, on = true, N = {}, an, buf, last = {}, nextClick = 0;
  const ramp = (p, v, t = 0.12) => p.setTargetAtTime(v, C.currentTime, t);
  function noise(freq, q, type = "bandpass") { const s = C.createBufferSource(), f = C.createBiquadFilter(), g = C.createGain(); s.buffer = buf; s.loop = true; s.loopStart = Math.random() * 2; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; s.connect(f).connect(g).connect(pre); s.start(0, Math.random() * 3); return { f: f.frequency, g: g.gain }; }
  function start() {
    if (C) return void C.resume(); const A = window.AudioContext || window.webkitAudioContext; if (!A) return; C = new A(); C.resume();
    buf = C.createBuffer(1, C.sampleRate * 4, C.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    master = C.createGain(); master.gain.value = 0; const comp = C.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; an = C.createAnalyser(); an.fftSize = 64; master.connect(comp).connect(an).connect(C.destination);
    lp = C.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 18000; pre = C.createGain(); pre.connect(lp).connect(master); dry = C.createGain(); dry.connect(master);
    verb = C.createConvolver(); const ir = C.createBuffer(2, C.sampleRate * 3.6, C.sampleRate); for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 3.2; } verb.buffer = ir; const vg = C.createGain(); vg.gain.value = 0.34; dry.connect(verb); pre.connect(verb); verb.connect(vg).connect(master);
    // the pad: E, B, F#, held, with a slow beat between the pairs
    N.pad = [28, 40, 47, 54, 59, 64].map((m, i) => { const g = C.createGain(), f = C.createBiquadFilter(); g.gain.value = 0; f.type = "lowpass"; f.frequency.value = 420; [-4, 4].forEach((c) => { const o = C.createOscillator(); o.type = i < 2 ? "triangle" : "sawtooth"; o.frequency.value = hz(m); o.detune.value = c * (1 + i * 0.3); o.connect(f); o.start(); }); f.connect(g).connect(pre); return { g: g.gain, f: f.frequency }; });
    N.wind = noise(500, 0.8); N.rain = noise(5200, 0.4); N.rumble = noise(95, 0.8, "lowpass"); N.train = noise(240, 0.7); N.whoosh = noise(900, 0.8); N.water = noise(260, 0.6, "lowpass"); N.sea = noise(700, 0.4);
    N.hum = [50, 100, 150].map((f, i) => { const o = C.createOscillator(), g = C.createGain(); o.frequency.value = f; o.type = i ? "sine" : "triangle"; g.gain.value = 0; o.connect(g).connect(pre); o.start(); return g.gain; });
    set(on);
  }
  function set(v) { on = v; if (C) { if (v) C.resume(); ramp(master.gain, v ? 0.85 : 0, 0.25); } }
  function bell(m, t = 0, vol = 0.16, dur = 2.6) { if (!C) return; const T = C.currentTime + t; [[1, 1, 1], [2.01, 0.42, 0.6], [2.76, 0.26, 0.34], [5.4, 0.12, 0.16]].forEach(([r, a, d]) => { const o = C.createOscillator(), g = C.createGain(); o.frequency.value = hz(m) * r; g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(vol * a, T + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, T + dur * d); o.connect(g).connect(dry); o.start(T); o.stop(T + dur * d + 0.05); }); }
  function burst(freq, dur, vol, type = "lowpass", to = freq, q = 0.7) { if (!C) return; const T = C.currentTime, s = C.createBufferSource(), f = C.createBiquadFilter(), g = C.createGain(); s.buffer = buf; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, T); f.frequency.exponentialRampToValueAtTime(to, T + dur); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(vol, T + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, T + dur); s.connect(f).connect(g).connect(pre); s.start(T, Math.random() * 2, dur + 0.1); }
  return { start, set, get on() { return on; }, bell,
    sleep(v) { if (C) v ? C.suspend() : C.resume(); },
    chime() { bell(76, 0); bell(83, 0.17); bell(90, 0.34, 0.13, 3.4); }, // E B F#, the station notes
    enter() { [88, 95, 100, 102].forEach((m, i) => bell(m, i * 0.07, 0.1, 2.2)); burst(300, 1.8, 0.5, "bandpass", 4200, 0.6); },
    tick() { if (C) burst(3200 + Math.random() * 2600, 0.025, 0.05, "bandpass", 3000, 5); },
    level() { if (!an || !on) return 0; const a = new Uint8Array(16); an.getByteFrequencyData(a); return a.reduce((x, y) => x + y, 0) / 4080; },
    follow(s, time) {
      if (!C) return; const orbit = s.p < 0.19, st = 1 - s.still, sp = cl(s.speed / 420), storm = orbit ? 0 : s.storm * (s.under ? 0 : 1), end = cl((0.995 - s.p) / 0.02), low = cl(1 - s.altitude / 500);
      N.pad.forEach((n, i) => { ramp(n.g, [0.10, 0.075, 0.030, 0.026, 0.018, 0.014][i] * (orbit ? 1 : 0.62 + 0.5 * s.dawn + 0.5 * s.still) * (i > 3 ? 0.35 + s.dawn + s.still : 1) * end, 0.7); ramp(n.f, 260 + 700 * s.dawn + 500 * s.still + 160 * Math.sin(time * 0.13 + i * 1.7), 0.5); });
      ramp(N.wind.g, (orbit ? cl((s.p - 0.11) / 0.07) * 0.5 : (0.05 + sp * 0.34) * st) * (s.under ? 0 : 1)); ramp(N.wind.f, 260 + sp * 1300 + 120 * Math.sin(time * 0.9));
      ramp(N.rain.g, storm * st * (0.03 + low * 0.055)); ramp(N.rumble.g, storm * st * 0.22 + (s.under ? 0.12 : 0)); ramp(N.sea.g, s.dawn * (s.under ? 0 : 0.022) * (0.7 + 0.3 * Math.sin(time * 0.5)) * end, 0.5);
      ramp(N.train.g, s.train * 0.26 * (0.25 + 0.75 * st)); const d = Math.abs(s.other - 25); ramp(N.whoosh.g, s.train * 0.42 * Math.exp(-((d / 45) ** 2)) * st, 0.05); ramp(N.whoosh.f, 1100 - 500 * Math.sign(25 - s.other), 0.1);
      if (s.train > 0.3 && st > 0.3 && time > nextClick) { nextClick = time + 0.86; [0, 0.09].forEach((t) => setTimeout(() => burst(180, 0.09, 0.35 * s.train, "lowpass", 70), t * 1000)); }
      ramp(N.water.g, s.under ? 0.34 : 0, 0.08); ramp(lp.frequency, s.under ? 650 : 17000 - 14500 * s.still, 0.08); N.hum.forEach((g, i) => ramp(g, s.under ? s.power * [0.13, 0.07, 0.03][i] : 0, 0.2));
      if (s.flash !== last.flash && s.flash && storm > 0.1 && st > 0.5) { const f = s.flash; setTimeout(() => burst(260, 3.2, 0.75 * storm, "lowpass", 38), 500 + Math.random() * 900); last.flash = f; }
      if (s.hit !== last.hit) { last.hit = s.hit; burst(2600, 1.1, 0.85, "lowpass", 160); burst(700, 0.5, 0.4, "bandpass", 1800); }
    } };
}
