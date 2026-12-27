/* The sound of the flight.
   Music: five layers of one loop (tools/score.py), locked together, each faded by where you are (MIX).
   Everything else is made live with Web Audio and follows the scene: rain, wings, rails, thunder, water, gongs, buttons. */
const hz = (m) => 440 * 2 ** ((m - 69) / 12), cl = (x) => Math.min(1, Math.max(0, x)), rnd = (a, b) => a + Math.random() * (b - a);
export const LAYERS = ["pad", "bass", "keys", "lead", "drums"], BPM = 84;
//            from    pad   bass  keys  lead  drums
const MIX = [[0.000, [1.00, 0.25, 0.55, 0.00, 0.00]],  // orbit: weightless
             [0.105, [0.85, 0.85, 0.10, 0.00, 0.40]],  // falling
             [0.205, [0.65, 0.75, 0.45, 0.00, 0.60]],  // inside the storm
             [0.310, [0.60, 1.00, 0.85, 0.00, 1.00]],  // the towers
             [0.425, [0.45, 1.00, 0.45, 0.35, 1.00]],  // the train
             [0.585, [0.90, 0.60, 0.00, 0.00, 0.00]],  // under water
             [0.700, [0.80, 0.45, 0.80, 0.90, 0.25]],  // dawn
             [0.830, [0.85, 0.95, 0.85, 0.80, 0.90]],  // every model
             [0.902, [0.70, 0.70, 0.55, 0.40, 0.60]],  // the gongs lead
             [0.950, [0.70, 0.15, 0.35, 0.25, 0.00]],  // the nest
             [0.984, [0.45, 0.00, 0.25, 0.00, 0.00]]];
/* Alif's own recordings from the lab: three stems that take over at the power station and the core, and twelve effects. [level] */
const STEMS = { melody: 1.5, bass: 0.55, instruments: 1 }, STEM_LOOP = 61.2, STEM_RATE = 2 ** (1 / 12); // one semitone up: C minor becomes C sharp minor, which shares every note with the score's E major
const FX = { click: 2.4, ring: 0.9, map: 0.4, rack: 0.2, core: 0.13, type: 0.3, table: 0.22, rush: 0.2, scramble: 3.2, layer: 0.3, screen: 0.2, hover: 0.3 };
const TYPED = { reactor: "core", trains: "type", models: "table" };
const PRE = 1, LOOP = (16 * 4 * 60) / BPM, SCALE = [64, 66, 68, 71, 73, 76, 78, 80, 83, 85, 88];

export function createSound(base = "/") {
  let C, master, music, mlp, slp, duck, pre, lp, ui, wet, on = true, N = {}, an, buf, last = {}, stems = null, street = null, song = 0, songAt = 0, rate = 1, nextBeat = 0, sig = null, asked = false; let rw = 0; const backs = {}, mute = {}, files = {};
  const ramp = (p, v, t = 0.12) => p.setTargetAtTime(v, C.currentTime, t), gain = (v = 1, to) => { const g = C.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }, pan = (x, to) => { const p = C.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, x)); p.connect(to); return p; };
  const takes = {}; let lab = null, words = null, humming = null, rushing = null;
  /** play one of the recordings; the handle fades it out */
  function take(n, { v = 1, r = 1, x = 0, loop = false, to = ui, fade = 0.004 } = {}) { if (!C || !takes[n]) return null; const s = C.createBufferSource(), g = gain(0, x ? pan(x, to) : to), T = C.currentTime; s.buffer = takes[n]; s.loop = loop; s.playbackRate.value = r; s.connect(g); g.gain.setTargetAtTime(FX[n] * v, T, fade); s.start(T); return { s, g: g.gain, stop(t = 0.12) { const T = C.currentTime; g.gain.cancelScheduledValues(T); g.gain.setTargetAtTime(0, T, t / 3); s.stop(T + t * 2); } }; }
  /** true once each time a value climbs past `at`; it must fall below `under` first, so a jittery wheel cannot fire it twice, and the first look never fires */
  const armed = {}, edge = (k, x, at, under) => { const was = armed[k]; if (was === undefined) { armed[k] = x >= at; return false; } if (!was && x >= at) return (armed[k] = true); if (was && x < under) armed[k] = false; return false; };
  function noise(freq, q, type = "bandpass", x = 0) { const s = C.createBufferSource(), f = C.createBiquadFilter(), g = gain(0), p = pan(x, pre); s.buffer = buf; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; s.connect(f).connect(g).connect(p); s.start(0, Math.random() * 3); return { f: f.frequency, g: g.gain, p: p.pan }; }
  /** Fetch early, decode when the visitor presses the button. */
  function load() { if (asked) return; asked = true; for (const n of [...LAYERS.map((l) => `score-${l}`), "street-2026", "street-2036"]) files[n] = fetch(`${base}audio/${n}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(n)))).catch(() => null); }
  async function begin() {
    load(); const dec = async (n) => { const b = await files[n]; return b ? C.decodeAudioData(b.slice(0)) : null; }, B = await Promise.all(LAYERS.map((l) => dec(`score-${l}`))); if (B.some((b) => !b)) return;
    const T = C.currentTime + 0.06; stems = LAYERS.map((l, i) => { const s = C.createBufferSource(), g = gain(0, music); s.buffer = B[i]; s.loop = true; s.loopStart = PRE; s.loopEnd = PRE + LOOP; s.connect(g); s.start(T, PRE); return { l, s, g: g.gain }; }); songAt = T; song = 0; nextBeat = 0;
    const get = async (n) => { const r = await fetch(`${base}audio/lab/${n}.mp3`); return r.ok ? C.decodeAudioData(await r.arrayBuffer()) : null; };
    Object.keys(FX).forEach((n) => get(n).then((b) => { if (b) takes[n] = b; }).catch(() => {}));
    Promise.all(Object.keys(STEMS).map(get)).then((B) => { if (B.some((b) => !b)) return; const T = C.currentTime + 0.05; lab = Object.values(STEMS).map((v, i) => { const s = C.createBufferSource(), g = gain(0, slp); s.buffer = B[i]; s.loop = true; s.loopStart = PRE; s.loopEnd = PRE + STEM_LOOP; s.playbackRate.value = STEM_RATE; s.connect(g); s.start(T, PRE); return { s, g: g.gain, v }; }); }).catch(() => {});
    const [a, b] = await Promise.all([dec("street-2026"), dec("street-2036")]); if (a && b) street = [a, b].map((x) => { const s = C.createBufferSource(), g = gain(0, pre); s.buffer = x; s.loop = true; s.loopStart = 0.125; s.loopEnd = 24.125; s.connect(g); s.start(); return g.gain; });
  }
  function start(ctx) {
    if (C) return C.resume(); const A = window.AudioContext || window.webkitAudioContext; if (!A && !ctx) return; C = ctx || new A({ latencyHint: "interactive" }); if (!ctx) C.resume();
    buf = C.createBuffer(1, C.sampleRate * 4, C.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const lim = C.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 12; lim.attack.value = 0.004; lim.release.value = 0.18; an = C.createAnalyser(); an.fftSize = 64; master = gain(0, lim); lim.connect(an).connect(C.destination);
    wet = C.createConvolver(); const ir = C.createBuffer(2, C.sampleRate * 3.4, C.sampleRate); for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); let z = 0; for (let i = 0; i < x.length; i++) { const k = i / x.length; z += ((Math.random() * 2 - 1) - z) * (0.75 - 0.6 * k); x[i] = z * (1 - k) ** 3 * Math.min(1, i / 400); } } wet.buffer = ir; wet.connect(gain(0.42, master));
    mlp = C.createBiquadFilter(); mlp.type = "lowpass"; mlp.frequency.value = 19000; mlp.Q.value = 0.4; duck = gain(1, master); mlp.connect(duck); slp = C.createBiquadFilter(); slp.type = "lowpass"; slp.frequency.value = 19000; slp.connect(duck); music = gain(0.95, mlp);
    lp = C.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 18000; lp.connect(master); lp.connect(gain(0.3, wet)); pre = gain(1, lp); ui = gain(0.9, master); ui.connect(gain(0.35, wet));
    N.wind = noise(500, 0.8); N.gust = noise(900, 1.6); N.rainL = noise(5200, 0.4, "bandpass", -0.7); N.rainR = noise(6100, 0.4, "bandpass", 0.7); N.patter = noise(2300, 0.5); N.rumble = noise(95, 0.8, "lowpass"); N.train = noise(240, 0.7); N.sing = noise(1350, 14); N.whoosh = noise(900, 0.8); N.water = noise(260, 0.6, "lowpass"); N.sea = noise(700, 0.4); N.flock = noise(1500, 1.2); N.skim = noise(3400, 0.7); N.fall = noise(1500, 0.35); N.jet = noise(2100, 1.1);
    N.hum = [50, 100, 150, 200].map((f, i) => { const o = C.createOscillator(), g = gain(0, pre); o.frequency.value = f; o.type = i ? "sine" : "triangle"; o.connect(g); o.start(); return g.gain; });
    set(on); return begin().catch(() => {});
  }
  function set(v) { on = v; if (C) { if (v && C.state === "suspended" && C.resume) C.resume(); ramp(master.gain, v ? 0.9 : 0, v ? 0.35 : 0.09); } }

  // ---- building blocks. t: seconds from now
  function partials(f, list, vol, dur, t = 0, to = ui, x = 0) { if (!C) return; const T = C.currentTime + t, p = pan(x, to); list.forEach(([r, a, d, det = 0]) => { if (f * r > 16000) return; const o = C.createOscillator(), g = gain(0, p); o.frequency.value = f * r; o.detune.value = det; g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(vol * a, T + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, T + dur * d); o.connect(g); o.start(T); o.stop(T + dur * d + 0.05); }); }
  const bell = (m, t = 0, vol = 0.16, dur = 2.6, x = 0, to = ui) => partials(hz(m), [[1, 1, 1], [2.01, 0.42, 0.6], [2.76, 0.26, 0.34], [5.4, 0.12, 0.16]], vol, dur, t, to, x);
  /** a caklempong pot: struck brass, a clear note under short clangy overtones */
  function pot(m, vol = 0.3, t = 0, x = 0, to = ui) { partials(hz(m), [[1, 1, 1], [1.004, 0.5, 0.9], [2.02, 0.5, 0.5], [2.93, 0.24, 0.28], [4.18, 0.15, 0.16], [5.9, 0.08, 0.1]], vol, 2.8, t, to, x); burst(3400, 0.03, vol * 0.5, "bandpass", 1500, 1, t, x, to); }
  function burst(freq, dur, vol, type = "lowpass", end = freq, q = 0.7, t = 0, x = 0, to = pre, att = 0.006) { if (!C) return; const T = C.currentTime + t, s = C.createBufferSource(), f = C.createBiquadFilter(), g = gain(0, x ? pan(x, to) : to); s.buffer = buf; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, T); f.frequency.exponentialRampToValueAtTime(end, T + dur); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(vol, T + Math.min(att, dur * 0.8)); g.gain.exponentialRampToValueAtTime(0.0001, T + dur); s.connect(f).connect(g); s.start(T, Math.random() * 2, dur + 0.05); }
  function sweep(a, b, dur, vol, type = "sine", t = 0, to = ui, x = 0) { if (!C) return; const T = C.currentTime + t, o = C.createOscillator(), g = gain(0, x ? pan(x, to) : to); o.type = type; o.frequency.setValueAtTime(a, T); o.frequency.exponentialRampToValueAtTime(b, T + dur); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(vol, T + Math.min(0.01, dur * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, T + dur); o.connect(g); o.start(T); o.stop(T + dur + 0.05); }
  const dip = (to, back, hold = 0.05) => { if (!C) return; const T = C.currentTime, g = duck.gain; g.cancelScheduledValues(T); g.setTargetAtTime(to, T, 0.03); g.setTargetAtTime(1, T + hold, back); };
  const speed = (v, t) => { if (rate === v || !stems) return; const T = C.currentTime; rate = v; stems.forEach(({ s }) => { s.playbackRate.cancelScheduledValues(T); s.playbackRate.setTargetAtTime(v, T, t); }); };

  // ---- the hands: every control answers
  const click = { hover() { burst(5200, 0.018, 0.035, "bandpass", 4200, 3, 0, 0, ui); },
    down() { take("click"); burst(2600, 0.02, 0.16, "bandpass", 1400, 1.4, 0, 0, ui); sweep(210, 90, 0.07, 0.16); }, up() { burst(4200, 0.014, 0.08, "bandpass", 3000, 2, 0, 0, ui); },
    toggle(v) { bell(v ? 76 : 71, 0, 0.07, 0.5); bell(v ? 83 : 64, 0.07, 0.07, 0.7); }, open(v) { burst(v ? 380 : 2400, 0.34, 0.11, "bandpass", v ? 2600 : 320, 1.1, 0, 0, ui, 0.12); (v ? [71, 76, 78] : [78, 71]).forEach((m, i) => bell(m, i * 0.045, 0.035, 0.8)); },
    notch(k) { sweep(hz(64 + Math.round(k * 24)), hz(64 + Math.round(k * 24)) * 0.98, 0.045, 0.06, "triangle"); burst(3000, 0.012, 0.07, "bandpass", 2200, 2, 0, 0, ui); } };
  function hold(v) { if (!C) return; if (v) { burst(3800, 1.1, 0.3, "lowpass", 120, 0.8, 0, 0, pre, 0.02); sweep(220, 41, 1.3, 0.22); [88, 95, 100].forEach((m, i) => bell(m, 0.5 + i * 0.13, 0.03, 3.4, i * 0.5 - 0.5)); } else { sweep(46, 120, 0.3, 0.2); burst(200, 1.2, 0.4, "lowpass", 2600, 0.7, 0, 0, pre, 0.18); dip(0.6, 0.25); } }
  /** one signature per stop. A new one shuts the last one up, so fast scrolling never piles up. */
  function arrive(id) {
    if (!C) return; if (sig) ramp(sig.gain, 0, 0.12); const o = (sig = gain(1, ui)); const at = (m, t, v, d, x) => bell(m, t, v, d, x, o); words?.stop(); words = id === "end" ? null : take(TYPED[id] || "scramble", { v: 0.8 });
    if (id === "kl") for (let i = 0; i < 14; i++) at(SCALE[(i * 7) % 11] + 24, i * 0.055 + rnd(0, 0.03), 0.018, 1.1, rnd(-0.9, 0.9));           // windows coming on
    if (id === "trains") { at(76, 0, 0.15); at(83, 0.17, 0.15, 2.6, 0.2); at(90, 0.34, 0.12, 3.4, -0.2); }                                       // E B F#: the station chime
    if (id === "reactor") { sweep(41.2, 82.4, 2.6, 0.26, "triangle", 0, o); [52, 59, 64, 66].forEach((m, i) => at(m, 0.3 + i * 0.22, 0.05, 4)); }  // the core waking
    if (id === "street") [71, 76, 80].forEach((m, k) => { for (let i = 0; i < 7; i++) at(m + (i % 2 ? 12 : 0), k * 0.2 + i * 0.062, 0.035 * Math.sin(((i + 1) / 8) * 3.14), 0.4, k * 0.5 - 0.5); }); // a shaken angklung
    if (id === "models") { burst(300, 1.5, 0.16, "bandpass", 3200, 0.9, 0, 0, o, 0.7); SCALE.forEach((m, i) => at(m, 0.12 + i * 0.05, 0.035, 1.8, i / 5 - 1)); }
    if (id === "sound") [0, 2, 4, 5, 7].forEach((k, i) => pot(SCALE[k], 0.07, i * 0.178, i / 2 - 1, o));
    if (id === "end") [64, 71, 76, 78, 83].forEach((m, i) => at(m, i * 0.24, 0.07, 5, i / 2 - 1));
  }
  /** her call: a falling, laughing trill */
  function call() { if (!C) return; for (let i = 0; i < 13; i++) { const f = 3300 - i * 85 + rnd(-40, 40), t = i * (0.066 + i * 0.0012); sweep(f * 1.12, f * 0.82, 0.05, 0.075 * (1 - i / 20), "triangle", t, ui, 0.3); burst(f, 0.03, 0.03, "bandpass", f * 0.8, 8, t, 0.3, ui); } burst(420, 0.5, 0.12, "bandpass", 240, 0.9, 0.05, 0.3, pre, 0.1); }
  /** fly again: the piano and the sape turned round and run fast, like tape */
  let tape = null; function rewind(v) {
    if (!C) return; const T = C.currentTime; rw = v ? 1 : 0; if (!v) { if (tape) { tape.g.gain.setTargetAtTime(0, T, 0.12); tape.s.forEach((s) => s.stop(T + 0.8)); tape = null; } return; }
    sweep(60, 900, 2.6, 0.06, "sawtooth"); burst(300, 7.6, 0.2, "bandpass", 3800, 0.8, 0, 0, pre, 5); if (!stems) return; const g = gain(0, ui); g.gain.setTargetAtTime(0.8, T, 0.4);
    tape = { g, s: [2, 3, 1].map((i) => { const b = stems[i].s.buffer, r = (backs[i] ||= (() => { const n = C.createBuffer(b.numberOfChannels, b.length, b.sampleRate); for (let c = 0; c < b.numberOfChannels; c++) n.getChannelData(c).set(Float32Array.from(b.getChannelData(c)).reverse()); return n; })()), s = C.createBufferSource(); s.buffer = r; s.connect(g); s.playbackRate.setValueAtTime(0.6, T); s.playbackRate.linearRampToValueAtTime(2.6, T + 3.6); s.playbackRate.linearRampToValueAtTime(1, T + 8); s.start(T, 2); return s; }) };
  }
  /** one frame of the opening: the mirror slaps up, the blades shut, the film winds on */
  // one click per blink, "cha": each a step brighter and on the other side
  function shutter(i = 0) { if (!C) return; const x = i % 2 ? 0.3 : -0.3, k = 1 + i * 0.07; burst(4600 * k, 0.018, 0.5, "bandpass", 2200, 0.9, 0, x, ui, 0.001); sweep(240 * k, 70, 0.055, 0.42, "sine", 0.003, ui, x); burst(1700 * k, 0.05, 0.34, "bandpass", 700, 0.9, 0.028, x, ui, 0.003); burst(5600 * k, 0.03, 0.2, "highpass", 3800, 0.7, 0.085, -x, ui, 0.006); }
  /** time slows inside the cloud, and one drop lands on the glass */
  function drop() { if (!C) return; burst(3200, 1.3, 0.2, "lowpass", 160, 0.8, 0, 0, pre, 0.02); for (let i = 0; i < 9; i++) sweep(rnd(900, 1500), rnd(2200, 3400), 0.05, 0.05, "sine", 0.15 + i * rnd(0.07, 0.12), ui, rnd(-0.9, 0.9)); sweep(420, 1500, 0.09, 0.2, "sine", 0.1); [76, 83, 88, 90].forEach((m, i) => bell(m + 12, 0.25 + i * 0.1, 0.035, 2.6, i / 2 - 0.7)); }
  /** through the cloud: air packing up ahead of her, the punch, then everything rushing past and the city opening out below */
  function pierce() { if (!C) return; burst(180, 0.75, 0.34, "bandpass", 2600, 1.1, 0, -0.5, pre, 0.6); burst(900, 1.7, 0.85, "bandpass", 5200, 0.7, 0.42, 0.45, pre, 0.16); burst(5200, 2.4, 0.5, "lowpass", 140, 0.6, 0.5, -0.2, pre, 0.05); sweep(150, 32, 0.8, 0.5, "sine", 0.45, pre); burst(420, 1.5, 0.42, "bandpass", 1500, 0.8, 1.25, 0.6, pre, 0.45); [64, 71, 76, 83].forEach((m, i) => bell(m, 1.7 + i * 0.09, 0.05, 3, i / 2 - 0.7)); dip(0.45, 0.9); }
  /** Enter: the hull opens (a rising chord on the station's three notes), her wings, then the drop */
  function release() { if (!C) return; sweep(52, 104, 1.3, 0.3, "sine"); burst(300, 1.5, 0.22, "bandpass", 3600, 0.8, 0, 0, ui, 0.9); [64, 71, 78, 83, 88].forEach((m, i) => bell(m, 0.12 + i * 0.16, 0.085, 2.4, i / 2 - 1));
    for (let i = 0; i < 4; i++) burst(520 - i * 50, 0.13, 0.42, "bandpass", 240, 0.8, 0.82 + i * 0.15, i % 2 ? 0.25 : -0.25, ui, 0.03); sweep(120, 30, 1.2, 0.55, "sine", 1.35); burst(420, 1.5, 0.5, "bandpass", 5600, 0.6, 1.4, 0, ui, 1.1); }
  /** the curtain: cloth on a rail, and a low swell under it */
  function curtain() { if (!C) return; burst(240, 2.2, 0.3, "bandpass", 1500, 0.7, 0, -0.6, ui, 0.8); burst(300, 2.2, 0.26, "bandpass", 1900, 0.7, 0.05, 0.6, ui, 0.9); sweep(41, 82, 2.4, 0.26, "sine"); for (let i = 0; i < 12; i++) burst(rnd(2600, 4200), 0.02, 0.035, "bandpass", 1800, 5, 0.12 + i * 0.13, (i % 2 ? 1 : -1) * (i / 13), ui); }
  /** a model coming up out of the sea: a wet knock and one note, up the scale */
  let roseN = 0; function rose() { if (!C) return; const m = SCALE[roseN++ % 11], x = roseN % 2 ? -0.45 : 0.45; bell(m, 0.04, 0.085, 2.2, x); sweep(hz(m - 24), hz(m - 12), 0.22, 0.16, "sine", 0, ui, x); burst(1500, 0.5, 0.16, "lowpass", 260, 0.8, 0, x, pre, 0.03); }
  const flat = (p) => { let r = MIX[0]; for (const m of MIX) if (p >= m[0]) r = m; return r[1]; };

  /** a soft loop while the pointer is on something in the scene you can touch */
  const hot = (v) => { if (!!humming === !!v) return; if (v) humming = take("hover", { loop: true, fade: 0.05 }); else { humming.stop(0.5); humming = null; } };
  return { hot, start, set, load, shutter, release, curtain, call, rewind, bell, click, hold, arrive, get on() { return on; }, get ready() { return !!stems; }, muted: mute,
    layer(l, v) { mute[l] = !v; }, gong(m, x = 0, v = 0.34) { pot(m, v, 0, x); dip(0.72, 0.35); },
    sleep(v) { if (C) v ? C.suspend() : on && C.resume(); },
    enter() { sweep(38, 76, 1.5, 0.32); [76, 83, 88, 90].forEach((m, i) => bell(m, i * 0.075, 0.09, 2.6, i / 1.5 - 1)); burst(260, 1.9, 0.42, "bandpass", 5200, 0.6, 0, 0, pre, 0.5); burst(1800, 1.6, 0.4, "lowpass", 90, 0.6, 0.45); },
    decode(k) { burst(2400 + k * 3800 + rnd(-400, 400), 0.016, 0.055, "bandpass", 2600, 7, 0, rnd(-0.35, 0.35), ui); }, settle() { burst(1500, 0.03, 0.07, "bandpass", 900, 2, 0, 0, ui); sweep(660, 640, 0.05, 0.03); },
    level() { if (!an || !on) return 0; const a = new Uint8Array(16); an.getByteFrequencyData(a); return a.reduce((x, y) => x + y, 0) / 4080; },
    follow(s, time) {
      if (!C) return; const orbit = s.p < 0.19, st = 1 - s.still, sp = cl(s.speed / 420), storm = orbit ? 0 : s.storm * (s.under ? 0 : 1), end = cl((0.995 - s.p) / 0.02), low = cl(1 - s.altitude / 500), T = C.currentTime, dt = Math.min(0.1, Math.max(0, time - (last.time ?? time))); last.time = time;
      // music: the layers, the half-speed drop while the storm is held, and the water over your ears
      const core = lab && !rw && s.p > 0.557 && s.p < 0.7005 ? 1 : 0; if (lab) { lab.forEach((x, i) => ramp(x.g, core * x.v * (s.under && i === 0 ? 1.3 : 1), 0.5)); const r = STEM_RATE * (s.hold ? 0.5 : 1); if (r !== last.lr) { last.lr = r; lab.forEach((x) => x.s.playbackRate.setTargetAtTime(r, T, 0.2)); } ramp(slp.frequency, s.under ? 2600 : 19000 - 17000 * s.still ** 0.5, 0.12); }
      if (stems) { const L = flat(s.p); stems.forEach((x, i) => ramp(x.g, mute[x.l] || rw ? 0 : L[i] * (i === 4 ? st : 1) * (1 - core), 0.5)); { const h = s.hold || s.slowmo > 0.5; speed(h ? 0.5 : 1, h ? 0.22 : 0.16); } ramp(mlp.frequency, s.under ? 900 : s.still > 0.1 ? 19000 - 17400 * s.still ** 0.5 : 9000 + 10000 * cl(s.dawn + (orbit ? 1 : 0) + 0.4), 0.1); song += (T - songAt) * rate; songAt = T; }
      ramp(N.wind.g, (orbit ? cl((s.p - 0.11) / 0.07) * 0.42 : (0.035 + sp * 0.3) * st) * (s.under ? 0 : 1)); ramp(N.wind.f, 260 + sp * 1300 + 120 * Math.sin(time * 0.9)); ramp(N.gust.g, sp * sp * 0.16 * st * (s.under ? 0 : 1)); ramp(N.gust.f, 700 + sp * 2600, 0.08); ramp(N.gust.p, Math.sin(time * 0.7) * 0.7);
      ramp(N.rainL.g, storm * st * (0.02 + low * 0.036)); ramp(N.rainR.g, storm * st * (0.02 + low * 0.036)); ramp(N.patter.g, storm * st * low * 0.016 * (1 + Math.sin(time * 3.1) * 0.4)); ramp(N.rumble.g, storm * st * 0.17 + (s.under ? 0.1 : 0)); ramp(N.sea.g, s.dawn * (s.under ? 0 : 0.02) * (0.7 + 0.3 * Math.sin(time * 0.5)) * end, 0.5);
      ramp(N.train.g, s.train * 0.2 * (0.25 + 0.75 * st)); ramp(N.sing.g, s.train * 0.10 * st * (0.6 + 0.4 * Math.sin(time * 2.3))); ramp(N.sing.f, 1350 * (1 - 0.5 * s.still)); const d = s.other - 25; ramp(N.whoosh.g, s.train * 0.42 * Math.exp(-((d / 45) ** 2)) * st, 0.05); ramp(N.whoosh.f, 1100 - 500 * Math.sign(-d), 0.1); ramp(N.whoosh.p, Math.max(-0.9, Math.min(0.9, d / 60)), 0.05);
      const fl = s.p > 0.835 && s.p < 0.905 ? cl((s.p - 0.835) / 0.02) * cl((0.905 - s.p) / 0.01) : 0; ramp(N.flock.g, fl * (0.018 + sp * 0.1), 0.1); ramp(N.flock.f, 900 + 700 * Math.sin(time * 1.7) + sp * 2200, 0.1); ramp(N.flock.p, Math.sin(time * 1.1) * 0.8);
      if (s.slowmo > 0.3 !== !!last.slowmo) { last.slowmo = s.slowmo > 0.3; if (last.slowmo && !rw) drop(); }
      ramp(N.skim.g, (s.skim || 0) ** 3 * (0.085 + 0.02 * Math.sin(time * 7)), 0.1); ramp(N.skim.p, Math.cos(time * 0.62) * 0.6, 0.1);
      if (street) { const k = s.under ? 0 : cl((s.p - 0.708) / 0.03) * cl((0.842 - s.p) / 0.03), y = cl(s.year / 1.05); ramp(street[0], k * (1 - y) * 1.7, 0.2); ramp(street[1], k * y * 2.2, 0.2); }
      // rails: the wheels cross the joints on the beat
      const B = 60 / BPM; while (stems && nextBeat * B < song + 0.12) { const t = nextBeat * B - song; if (t >= 0 && s.train > 0.3 && st > 0.6) [0, 0.085].forEach((q, i) => { burst(190, 0.08, 0.3 * s.train, "lowpass", 70, 0.8, t + q, i ? 0.3 : -0.3); burst(2900, 0.02, 0.035 * s.train, "bandpass", 2000, 3, t + q, i ? 0.3 : -0.3); }); nextBeat++; }
      ramp(N.water.g, s.under ? 0.26 : 0, 0.08); ramp(lp.frequency, s.under ? 650 : 17000 - 14500 * s.still, 0.08); N.hum.forEach((g, i) => ramp(g, s.under ? s.power * [0.12, 0.07, 0.035, 0.02][i] : (s.plant || 0) * st * [0.05, 0.045, 0.03, 0.014][i], 0.15)); { const j = (s.air || 0) * (s.under ? 0 : 1); ramp(N.jet.g, j * 0.055 * (0.8 + 0.2 * Math.sin(time * 5.1)), 0.12); ramp(N.jet.f, 1500 + 900 * j + 260 * Math.sin(time * 1.3), 0.15); } ramp(N.fall.g, s.under ? 0 : (s.plant || 0) * st * 0.05, 0.12); ramp(N.fall.f, 1100 + 500 * Math.sin(time * 0.8), 0.2); if (s.under && Math.random() < dt * 5) { const f = rnd(300, 900); sweep(f, f * 1.9, rnd(0.05, 0.11), 0.045, "sine", 0, pre, rnd(-0.8, 0.8)); }
      // the rush: one loop whose pitch follows the scroll, through the cloud and the flock
      { const w = rw || s.under ? 0 : Math.max(cl((s.p - 0.284) / 0.006) * cl((0.314 - s.p) / 0.008), cl((s.p - 0.868) / 0.01) * cl((0.9 - s.p) / 0.006)); if (w > 0 && !rushing) { rushing = take("rush", { loop: true, v: 0, r: 1.26 }); if (rushing) rushing.was = 0; } if (rushing) { ramp(rushing.g, FX.rush * w * (0.25 + 0.75 * s.rush), 0.1); ramp(rushing.s.playbackRate, 1.26 * (1 + 1.6 * s.rush), 0.1); if (w <= 0) { if ((rushing.was += dt) > 1) { rushing.stop(0.2); rushing = null; } } else rushing.was = 0; } }
      if (!rw) {
        if (edge("coast", s.p, 0.5575, 0.55) && s.p < 0.6) { take("map", { to: pre }); dip(0.6, 0.6, 0.2); }
        if (edge("power", s.under ? s.power : 0, 0.62, 0.45)) { take("layer"); take("ring", { v: 0.8, r: 0.5 }); }
        if (edge("street", s.p, 0.746, 0.74) && s.p < 0.8) take("screen");
        if (s.make !== last.make && s.make) take("rack", { r: 0.92 + ((s.made || 0) % 5) * 0.06, x: (s.made || 0) % 2 ? 0.4 : -0.4 });
        if (s.pulse !== last.pulse && s.pulse) take("ring", { v: s.pulseV });
        if (s.plip !== last.plip && s.plip) { const f = rnd(700, 1300); sweep(f, f * 1.7, 0.06, 0.028, "sine", 0, ui, s.plipX); }
      } last.make = s.make; last.pulse = s.pulse; last.plip = s.plip;
      N.brush ||= noise(620, 0.7); ramp(N.brush.g, (s.brush || 0) * 0.16, 0.09); ramp(N.brush.f, 420 + 900 * (s.brush || 0), 0.1);
      // her wings, one breath of air each beat
      if (s.flap !== last.flap) { if (last.flap !== undefined && s.wing > 0.3 && st > 0.4 && !orbit) burst(s.under ? 240 : 430, 0.2, 0.10 * s.wing * (s.under ? 1.6 : 1), "bandpass", s.under ? 160 : 210, 0.9, 0, 0.12, pre, 0.07); last.flap = s.flap; }
      // the street builds itself: a wooden knock for each new thing
      if (s.built !== last.built) { const up = s.built > last.built; if (last.built !== undefined && s.p > 0.735 && s.p < 0.83 && time - (last.pop || 0) > 0.035) { last.pop = time; const m = SCALE[s.built % 11] + (up ? 0 : -12), x = rnd(-0.6, 0.6); sweep(hz(m) * 1.5, hz(m), 0.07, 0.11, "sine", 0, ui, x); burst(1700, 0.02, 0.06, "bandpass", 900, 2, 0, x, ui); } last.built = s.built; }
      if (s.flash !== last.flash && s.flash && storm > 0.1 && st > 0.5) { const x = rnd(-0.8, 0.8), t = rnd(0.35, 1.3), near = 1.4 - t; if (near > 0.5) burst(3800, 0.35, 0.22 * storm * near, "bandpass", 500, 0.6, t - 0.05, x); burst(300, 3.4, 0.6 * storm, "lowpass", 36, 0.7, t, x * 0.6, pre, 0.05); burst(120, 2.2, 0.4 * storm, "lowpass", 40, 0.7, t + 0.45, -x * 0.5, pre, 0.4); last.flash = s.flash; }
      if (s.gap !== last.gap) { if (s.gap && last.gap !== undefined && !rw) { burst(260, 1.3, 0.5, "bandpass", 1500, 0.8, 0, -0.7, pre, 0.45); burst(1500, 1.2, 0.34, "bandpass", 200, 0.8, 0.45, 0.7, pre, 0.1); sweep(62, 38, 1.2, 0.2, "sine", 0.2, pre); } last.gap = s.gap; } // between the towers
      if (s.pierce !== last.pierce) { if (s.pierce && !rw) pierce(); last.pierce = s.pierce; }
      if (s.rose !== last.rose) { if (s.rose && !rw) rose(); last.rose = s.rose; }
      if (s.hit !== last.hit) { if (s.hit) { burst(2600, 1.1, 0.6, "lowpass", 160); burst(700, 0.5, 0.3, "bandpass", 1800); sweep(130, 34, 0.7, 0.4, "sine", 0, pre); for (let i = 0; i < 9; i++) burst(rnd(1800, 5200), 0.05, 0.05, "bandpass", 1500, 4, 0.2 + i * 0.07, rnd(-0.9, 0.9)); dip(0.35, 0.5); } last.hit = s.hit; }
    } };
}
