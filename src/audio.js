/*
 * Halcyon Adaptive Procedural Audio Engine (zero audio files, pure Web Audio API)
 * Inspired by 7ymera.github.io/assets/sfx.js ("Night Drive over Kuala Lumpur") + Halcyon decrypt cues.
 *
 * Smoothly morphs with descent progress (0..1) and scroll velocity:
 *   • Orbit (0.0–0.35):   weightless voice-led saw/triangle pad, deep sub, crystalline glass bells
 *   • Descent (0.35–0.7): velocity-reactive stratospheric wind rush, opening filter, FM arpeggios
 *   • KL Night (0.7–1.0): warm night-city hum bed + lush full skyline chord progression & gentle pulse
 * Also feeds a real-time AnalyserNode for the 4-bar Mirage HUD audio visualizer.
 */

const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const Q = {
  m9:      [0, 3, 7, 10, 14],
  maj7s11: [0, 4, 7, 11, 18],
  maj9:    [0, 4, 7, 11, 14],
  m11:     [0, 3, 7, 10, 17],
  '7sus':  [0, 5, 7, 10, 14],
};
const PROG = ['A:m9', 'F:maj7s11', 'C:maj9', 'E:m11', 'A:m9', 'F:maj9', 'D:m9', 'E:7sus'].map((s) => {
  const [n, q] = s.split(':');
  let p = NOTE[n[0]];
  if (n[1] === 'b') p -= 1; else if (n[1] === '#') p += 1;
  return { r: (p + 12) % 12, q: Q[q] };
});

const SCAN_FREQS   = [110, 130.81, 146.83, 164.81, 196, 220, 261.63, 311.13, 349.23, 392, 440, 523.25, 622.25, 698.46, 880];
const DECODE_FREQS = [220, 261.63, 311.13, 349.23, 392, 440, 523.25, 587.33, 659.26, 784, 880];
const PENTA        = [69, 72, 74, 76, 79, 81, 84, 88]; // A minor / C major pentatonic

const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

function buildImpulse(ctx, len = 2.8) {
  const rate = ctx.sampleRate;
  const n = Math.floor(rate * len);
  const buf = ctx.createBuffer(2, n, rate);
  const pre = Math.floor(rate * 0.025);
  for (let c = 0; c < 2; c++) {
    const ch = buf.getChannelData(c);
    let lp = 0;
    for (let i = pre; i < n; i++) {
      const t = (i - pre) / n;
      const k = 0.55 + (0.05 - 0.55) * Math.pow(t, 0.45);
      lp += ((Math.random() * 2 - 1) - lp) * k;
      ch[i] = lp * Math.pow(1 - t, 1.55) * Math.exp(-t * 0.85) * 2.4;
    }
  }
  return buf;
}

function buildNoise(ctx, len, brown) {
  const rate = ctx.sampleRate;
  const buf = ctx.createBuffer(1, Math.floor(rate * len), rate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1;
    if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.4; }
    else d[i] = w;
  }
  return buf;
}

function voiceLead(ch, prev) {
  const tones = [];
  ch.q.slice(1).forEach((iv) => {
    const p = (ch.r + iv) % 12;
    if (!tones.includes(p)) tones.push(p);
  });
  if (tones.length < 4) tones.push(ch.r);
  const ranges = [[52, 65], [57, 70], [62, 75], [66, 80]];
  const cand = ranges.map(([lo, hi]) => {
    const a = [];
    for (let m = lo; m <= hi; m++) if (tones.includes(m % 12)) a.push(m);
    return a;
  });
  prev = prev || [57, 60, 64, 69];
  let best = prev, bestCost = 1e9;
  for (const a of cand[0]) {
    for (const b of cand[1]) {
      if (b < a + 2) continue;
      for (const c of cand[2]) {
        if (c < b + 2) continue;
        for (const e of cand[3]) {
          if (e < c + 2) continue;
          const cost = Math.abs(a - prev[0]) + Math.abs(b - prev[1]) + Math.abs(c - prev[2]) + 1.5 * Math.abs(e - prev[3]);
          if (cost < bestCost) { bestCost = cost; best = [a, b, c, e]; }
        }
      }
    }
  }
  return best;
}

export function createAudio() {
  let ctx = null;
  let master = null;
  let analyser = null;
  let freqBuf = null;
  let padFilter = null;
  let padVoices = [];
  let subOsc = null;
  let windFilter = null;
  let windGain = null;
  let cityGain = null;
  let revSend = null;
  let dlyIn = null;
  let timer = 0;

  let soundOn = false;
  let volume = 0.78;
  let progress = 0;
  let step = 0;
  let nextNoteTime = 0;
  let lastVoicing = [57, 60, 64, 69];
  let liveVoices = 0;
  let lastScanBeep = 0;
  let lastTick = 0;

  function init() {
    if (ctx) return true;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return false;
    ctx = new Ctx();

    const g = (v) => { const n = ctx.createGain(); n.gain.value = v; return n; };
    const flt = (type, f, q = 0.7) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; };

    /* Master chain: mix -> warm shelf -> gentle compressor -> master -> analyser -> destination */
    const mix = g(1);
    const shelf = flt('highshelf', 7600);
    shelf.gain.value = -3.0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20; comp.knee.value = 14; comp.ratio.value = 3.2; comp.attack.value = 0.025; comp.release.value = 0.25;

    master = g(0);
    analyser = ctx.createAnalyser();
    analyser.fftSize = 64;
    analyser.smoothingTimeConstant = 0.78;
    freqBuf = new Uint8Array(analyser.frequencyBinCount);

    mix.connect(shelf).connect(comp).connect(master).connect(analyser).connect(ctx.destination);

    /* Convolution Reverb + Tempo-synced Ping-Pong Delay */
    const conv = ctx.createConvolver();
    conv.buffer = buildImpulse(ctx, 2.8);
    revSend = g(0.45);
    conv.connect(revSend).connect(mix);

    dlyIn = g(0.32);
    const dL = ctx.createDelay(1.5), dR = ctx.createDelay(1.5);
    dL.delayTime.value = 0.405; dR.delayTime.value = 0.608;
    const fbL = g(0.36), fbR = g(0.36);
    const dLp = flt('lowpass', 2400);
    dlyIn.connect(dL);
    dL.connect(dLp).connect(fbL).connect(dR);
    dR.connect(fbR).connect(dL);
    dL.connect(mix); dR.connect(mix);

    /* Gliding 4-voice cosmic saw/triangle pad + sub bass */
    padFilter = flt('lowpass', 420, 0.85);
    const padBus = g(0.11);
    padFilter.connect(padBus);
    padBus.connect(mix);
    padBus.connect(conv);

    const lfo = ctx.createOscillator(), lfoG = g(160);
    lfo.frequency.value = 0.065;
    lfo.connect(lfoG).connect(padFilter.frequency);
    lfo.start();

    padVoices = lastVoicing.map((midi, idx) => {
      const a = ctx.createOscillator(), b = ctx.createOscillator();
      a.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
      b.type = 'sawtooth';
      a.frequency.value = hz(midi);
      b.frequency.value = hz(midi);
      a.detune.value = -7;
      b.detune.value = 7;
      const va = g(0.18), vb = g(0.14);
      a.connect(va).connect(padFilter);
      b.connect(vb).connect(padFilter);
      a.start(); b.start();
      return [a, b];
    });

    subOsc = ctx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.value = 55;
    const subG = g(0.18);
    subOsc.connect(subG).connect(mix);
    subOsc.start();

    /* Stratospheric velocity wind (white noise -> bandpass) */
    const white = buildNoise(ctx, 2.0, false);
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = white; windSrc.loop = true;
    windFilter = flt('bandpass', 320, 0.65);
    windGain = g(0.0001);
    windSrc.connect(windFilter).connect(windGain).connect(mix);
    windSrc.start();

    /* Distant Kuala Lumpur night-city hum (brown noise -> lowpass) */
    const brown = buildNoise(ctx, 5.0, true);
    const citySrc = ctx.createBufferSource();
    citySrc.buffer = brown; citySrc.loop = true;
    const cityF = flt('lowpass', 180, 0.7);
    cityGain = g(0.0001);
    citySrc.connect(cityF).connect(cityGain).connect(mix);
    citySrc.start();

    /* Store send buses for scheduled instruments */
    ctx._halcyonBuses = { mix, conv, dlyIn };
    return true;
  }

  function playEPiano(time, midi, vel, dur) {
    if (!ctx || liveVoices > 22) return;
    liveVoices++;
    const f = hz(midi);
    const car = ctx.createOscillator(), mod = ctx.createOscillator();
    const modG = ctx.createGain(), env = ctx.createGain();
    car.type = 'triangle'; car.frequency.value = f;
    mod.type = 'sine'; mod.frequency.value = f * 2;
    modG.gain.setValueAtTime(f * 0.75 * vel, time);
    modG.gain.exponentialRampToValueAtTime(1.0, time + 0.34);
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(vel * 0.14, time + 0.008);
    env.gain.exponentialRampToValueAtTime(vel * 0.04, time + 0.45);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    mod.connect(modG).connect(car.frequency);
    car.connect(env);
    env.connect(ctx._halcyonBuses.mix);
    env.connect(ctx._halcyonBuses.conv);
    env.connect(ctx._halcyonBuses.dlyIn);
    car.onended = () => { liveVoices = Math.max(0, liveVoices - 1); };
    car.start(time); mod.start(time);
    car.stop(time + dur + 0.05); mod.stop(time + dur + 0.05);
  }

  function playBell(time, midi, vel, dur = 2.6) {
    if (!ctx || liveVoices > 22) return;
    liveVoices++;
    const f = hz(midi);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(vel * 0.09, time + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    [1, 2, 3.01].forEach((r, k) => {
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f * r;
      og.gain.value = [1, 0.32, 0.1][k];
      o.connect(og).connect(env);
      if (k === 0) o.onended = () => { liveVoices = Math.max(0, liveVoices - 1); };
      o.start(time); o.stop(time + dur + 0.05);
    });
    env.connect(ctx._halcyonBuses.conv);
    env.connect(ctx._halcyonBuses.dlyIn);
  }

  function scheduleStep(t, s) {
    const chordIdx = Math.floor(s / 16) % PROG.length;
    const stepInBar = s % 16;
    const ch = PROG[chordIdx];

    // Glide cosmic pad & sub on every new 2-bar chord
    if (stepInBar === 0) {
      lastVoicing = voiceLead(ch, lastVoicing);
      padVoices.forEach(([a, b], i) => {
        const f = hz(lastVoicing[i]);
        a.frequency.setTargetAtTime(f, t, 0.26);
        b.frequency.setTargetAtTime(f, t, 0.26);
      });
      const subMidi = 33 + ((ch.r + 3) % 12) - 3; // cozy 40–65 Hz sub
      subOsc.frequency.setTargetAtTime(hz(subMidi), t, 0.18);
    }

    // Orbit glass bells: sparse, spacious shimmer
    if (stepInBar === 0 || (stepInBar === 10 && progress < 0.7)) {
      const note = PENTA[(chordIdx * 3 + stepInBar) % PENTA.length];
      playBell(t, note, 0.55 + 0.25 * (1 - progress), 2.8);
    }

    // FM electric piano arpeggios blossom as you descend into Kuala Lumpur
    const arpDensity = progress > 0.2 ? (stepInBar % 4 === 0 || (progress > 0.55 && stepInBar % 2 === 0)) : (stepInBar === 4 || stepInBar === 12);
    if (arpDensity) {
      const vIdx = (stepInBar + chordIdx) % 4;
      const octave = (stepInBar % 8 === 6) ? 12 : 0;
      const vel = 0.42 + 0.32 * progress;
      playEPiano(t, lastVoicing[vIdx] + octave, vel, 1.35);
    }
  }

  function pumpScheduler() {
    if (!ctx || !soundOn || ctx.state !== 'running') return;
    const bpm = 74 + progress * 8; // 74 bpm orbital -> 82 bpm night skyline
    const sixteenth = 60 / bpm / 4;
    if (nextNoteTime < ctx.currentTime) nextNoteTime = ctx.currentTime + 0.04;
    while (nextNoteTime < ctx.currentTime + 0.18) {
      scheduleStep(nextNoteTime, step++);
      nextNoteTime += sixteenth;
    }
  }

  async function setOn(on) {
    if (on && !init()) return false;
    if (!ctx) return false;
    soundOn = on;
    const g = master.gain;
    const now = ctx.currentTime;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    if (on) {
      await ctx.resume();
      nextNoteTime = ctx.currentTime + 0.06;
      g.linearRampToValueAtTime(volume * 0.46, ctx.currentTime + 1.1);
      if (!timer) timer = setInterval(pumpScheduler, 75);
    } else {
      g.linearRampToValueAtTime(0.0001, now + 0.55);
      clearInterval(timer); timer = 0;
      setTimeout(() => { if (!soundOn && ctx && ctx.state === 'running') ctx.suspend(); }, 650);
    }
    return soundOn;
  }

  function setVolume(v) {
    volume = clamp(v, 0, 1);
    if (ctx && master && soundOn) {
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(volume * 0.46, now, 0.06);
    }
  }

  function update(p, velocity) {
    progress = clamp(p, 0, 1);
    if (!ctx || !soundOn || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    // Pad warmth opens smoothly with descent depth & velocity
    const padCutoff = 320 + progress * 920 + Math.min(Math.abs(velocity), 45) * 14;
    padFilter.frequency.cancelScheduledValues(now);
    padFilter.frequency.setValueAtTime(padFilter.frequency.value, now);
    padFilter.frequency.setTargetAtTime(padCutoff, now, 0.35);

    // Stratospheric wind swells during fast scroll dives (strongest in cloud descent)
    const cloudBoost = 1 + Math.sin(clamp((progress - 0.3) / 0.5, 0, 1) * Math.PI) * 0.9;
    const vNorm = clamp(Math.abs(velocity) / 28, 0, 1);
    windGain.gain.cancelScheduledValues(now);
    windGain.gain.setTargetAtTime(vNorm > 0.03 ? (0.006 + vNorm * 0.11 * cloudBoost) : 0.0001, now, 0.12);
    windFilter.frequency.cancelScheduledValues(now);
    windFilter.frequency.setTargetAtTime(240 + vNorm * 1100 + progress * 180, now, 0.14);

    // Warm Kuala Lumpur city-hum fades in gently on approach
    const cityAmt = clamp((progress - 0.58) / 0.30, 0, 1);
    cityGain.gain.cancelScheduledValues(now);
    cityGain.gain.setTargetAtTime(0.0001 + cityAmt * 0.085, now, 0.35);
  }

  /* ---- Crisp event cues ---- */
  function tone(freq, vol, decay, type = 'sine', offset = 0, slide = 1) {
    if (!ctx || !soundOn || ctx.state !== 'running') return;
    const now = ctx.currentTime + offset;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slide !== 1) osc.frequency.exponentialRampToValueAtTime(Math.max(24, freq * slide), now + decay);
    g.gain.setValueAtTime(vol * volume, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + decay);
    osc.connect(g).connect(ctx.destination);
    osc.start(now); osc.stop(now + decay + 0.02);
  }

  function playWarpEntry() {
    if (!ctx || !soundOn) return;
    // Deep cinematic sub drop + shimmering harmonic chord bloom
    tone(110, 0.22, 1.4, 'sine', 0.0, 0.42);
    [220, 329.63, 440, 659.26].forEach((f, i) => playBell(ctx.currentTime + 0.05 + i * 0.06, 57 + [0, 7, 12, 19][i], 0.65, 2.4));
  }

  function playGlyphBeep() {
    if (!ctx || !soundOn || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (now - lastScanBeep < 0.038) return;
    lastScanBeep = now;
    tone(SCAN_FREQS[(Math.random() * SCAN_FREQS.length) | 0] * (0.92 + Math.random() * 0.16), 0.022, 0.022, 'square');
  }

  function playLockTone(p) {
    const freq = DECODE_FREQS[Math.round(clamp(p, 0, 1) * (DECODE_FREQS.length - 1))];
    tone(freq, 0.11, 0.09, 'sine');
    tone(freq * 2, 0.035, 0.07, 'sine');
  }

  function playDecodeComplete() {
    [523.25, 659.26, 783.99].forEach((f, i) => tone(f, 0.055 - i * 0.012, 0.42, 'sine', i * 0.018));
  }

  function playTick() {
    const now = performance.now();
    if (now - lastTick < 55) return;
    lastTick = now;
    tone(1280, 0.024, 0.032, 'triangle');
  }

  function getMeterBars(out = [0.2, 0.2, 0.2, 0.2]) {
    if (!analyser || !soundOn || !freqBuf || ctx?.state !== 'running') {
      out[0] = out[1] = out[2] = out[3] = 0.22;
      return out;
    }
    analyser.getByteFrequencyData(freqBuf);
    const edges = [1, 3, 6, 12, 24];
    for (let b = 0; b < 4; b++) {
      let s = 0, n = 0;
      for (let k = edges[b]; k < edges[b + 1]; k++) { s += freqBuf[k]; n++; }
      out[b] = clamp(0.2 + (s / Math.max(1, n) / 255) * 2.1, 0.2, 1.0);
    }
    return out;
  }

  document.addEventListener('visibilitychange', () => {
    if (!ctx || !soundOn) return;
    if (document.hidden) ctx.suspend();
    else { ctx.resume(); nextNoteTime = ctx.currentTime + 0.06; }
  });

  return {
    setOn,
    toggle: () => setOn(!soundOn),
    isOn: () => soundOn,
    setVolume,
    getVolume: () => volume,
    update,
    getMeterBars,
    playWarpEntry,
    playGlyphBeep,
    playLockTone,
    playDecodeComplete,
    playTick,
  };
}
