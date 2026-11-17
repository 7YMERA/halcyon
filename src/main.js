import "./style.css";
// Mount React overlay synchronously — DOM nodes exist before any querySelector below
import { mountUI } from "./ui/mount.jsx";
import { bridge }  from "./ui/bridge.js";
mountUI();

import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { createPCScene } from "./playcanvas/PCScene.js";
gsap.registerPlugin(ScrollTrigger);

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Per-frame telemetry — direct DOM writes at 60 fps, never through React state
const hudBar = $("#hud-bar");
const hudAlt = $("#hud-alt");
const hudLat = $("#hud-lat");
const hudLon = $("#hud-lon");
const seam   = $("#seam");
const probe  = $("#probe");
const setSeam = gsap.quickSetter(seam, "scaleX");

/* ------------------------------------------------------------------ */
/* PlayCanvas scene                                                     */
/* ------------------------------------------------------------------ */
let stage;
try {
  stage = createPCScene($("#stage"), { reduced });
} catch (err) {
  console.warn("WebGL unavailable.", err);
  stage = {
    state: { progress: 0, velocity: 0, intro: 1, altitude: 2387, lat: 3.139, lon: 101.687, hover: null, mouse: { set() {} } },
    update() {}, resize() {}, loadAssets: async () => {}, destroy() {},
  };
}

if (new URLSearchParams(location.search).has("debug"))
  Object.assign(window, { __stage: stage, __gsap: gsap });

/* ------------------------------------------------------------------ */
/* Text effects                                                         */
/* ------------------------------------------------------------------ */
const GLYPHS   = "ABCDEFGHJKLMNPRSTUVWXYZ0123456789<>/[]#%&*+=";
const waveEase = (t) => 1 - Math.cos(t * Math.PI * 1.5) * Math.pow(1 - t, 1.2);

function scramble(el, text, { duration = 0.9, delay = 0, glitch = false } = {}) {
  if (reduced) { el.textContent = text; return; }
  const s = { t: 0 };
  let prevN = 0;
  gsap.to(s, {
    t: 1, duration, delay, ease: "none",
    onUpdate: () => {
      const n = Math.floor(s.t * text.length);
      if (n > prevN) {
        playLockTone((n - 1) / Math.max(1, text.replace(/ /g, "").length - 1));
        prevN = n;
      } else { playGlyphBeep(); }
      let out = "";
      for (let i = 0; i < text.length; i++)
        out += i < n || text[i] === " " ? text[i] : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      el.textContent = out;
    },
    onComplete: () => {
      el.textContent = text;
      if (glitch) el.parentElement.classList.add("is-glitch");
      if (text.replace(/ /g, "").length >= 5) playDecodeComplete();
    },
  });
}

$$("[data-scramble]").forEach((el) => {
  const text = el.textContent.trim();
  el.innerHTML = `<span class="sr-only">${text}</span><span class="scr" aria-hidden="true">${text}</span>`;
  el.dataset.text = text;
  if (!reduced) $(".scr", el).style.visibility = "hidden";
});

function revealHero() {
  $$("[data-scramble]").forEach((el, i) => {
    const scr = $(".scr", el);
    scr.style.visibility = "visible";
    scramble(scr, el.dataset.text, { duration: i ? 1.1 : 1.0, delay: i * 0.25, glitch: i === 0 });
  });
}

function setupLetterHover() {
  if (reduced) return;
  $$(".chapter--hero [data-scramble]").forEach((el) => {
    const scr = $(".scr", el);
    if (!scr) return;
    scr.innerHTML = el.dataset.text.split("").map((ch) =>
      ch === " " ? " " : `<span class="letter" data-char="${ch}">${ch}</span>`
    ).join("");
    $$(".letter", scr).forEach((span) => {
      const ch = span.dataset.char;
      let going = false;
      span.addEventListener("pointerenter", () => {
        if (going) return;
        going = true;
        let n = 0;
        const id = setInterval(() => {
          n++;
          if (n > 7) { span.textContent = ch; clearInterval(id); going = false; }
          else { span.textContent = GLYPHS[(Math.random() * GLYPHS.length) | 0]; playGlyphBeep(); }
        }, 45);
      });
    });
  });
}

function setupGlitch() {
  const el = $(".chapter--hero .display");
  if (!el || reduced) return;
  const text = $("[data-scramble]", el.closest(".chapter"))?.dataset.text || "Halcyon";
  ["a", "b"].forEach((k) => {
    const s = document.createElement("span");
    s.className = `glitch__slice glitch__slice--${k}`;
    s.setAttribute("aria-hidden", "true");
    s.textContent = text.toUpperCase();
    el.appendChild(s);
  });
  let raf = 0, hovering = false;
  const OFF = 10;
  const write = (k, v) => el.style.setProperty(k, v);
  const rest = () => { write("--glitch-split","0"); write("--glitch-a-x","0px"); write("--glitch-b-x","0px"); };
  const frame = () => {
    raf = 0;
    if (!hovering) { rest(); return; }
    write("--glitch-split", (0.65 + Math.random() * 0.35).toFixed(2));
    write("--glitch-a-x",   `${(OFF * (0.5 + Math.random() * 1.1)).toFixed(2)}px`);
    write("--glitch-b-x",   `${(-OFF * (0.5 + Math.random() * 1.1)).toFixed(2)}px`);
    raf = requestAnimationFrame(frame);
  };
  el.addEventListener("pointerenter", () => { hovering = true; if (!raf) raf = requestAnimationFrame(frame); });
  el.addEventListener("pointerleave", () => { hovering = false; });
}

function setupMagnet(el, { strength = 2.5, padding = 90 } = {}) {
  if (!el || reduced) return;
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  const pos = { x: 0, y: 0 }, vel = { x: 0, y: 0 }, tgt = { x: 0, y: 0 };
  const K = 170, D = 16;
  let raf = 0, last = 0;
  const frame = (now) => {
    raf = 0;
    const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
    last = now;
    vel.x += (K * (tgt.x - pos.x) - D * vel.x) * dt;
    vel.y += (K * (tgt.y - pos.y) - D * vel.y) * dt;
    pos.x += vel.x * dt; pos.y += vel.y * dt;
    el.style.transform = `translate3d(${pos.x.toFixed(2)}px,${pos.y.toFixed(2)}px,0)`;
    const settled = Math.abs(tgt.x - pos.x) < 0.05 && Math.abs(vel.x) < 0.05 &&
                    Math.abs(tgt.y - pos.y) < 0.05 && Math.abs(vel.y) < 0.05;
    if (!settled) raf = requestAnimationFrame(frame);
    else { last = 0; el.style.transform = ""; }
  };
  const wake = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };
  window.addEventListener("pointermove", (e) => {
    const r = el.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    const outside = Math.hypot(Math.max(0, Math.abs(dx) - r.width / 2), Math.max(0, Math.abs(dy) - r.height / 2));
    const pull = outside < padding ? 1 - Math.min(1, Math.max(0, (outside - padding * 0.5) / (padding * 0.5))) : 0;
    tgt.x = (dx / strength) * pull; tgt.y = (dy / strength) * pull;
    wake();
  }, { passive: true });
}

/* ------------------------------------------------------------------ */
/* Scroll geometry                                                      */
/* ------------------------------------------------------------------ */
let centers = [0, 0.25, 0.5, 0.75, 1];
let maxScroll = 1, descentMax = 1;

function measure() {
  maxScroll  = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  descentMax = Math.max(1, Math.min($(".chapter--end").offsetTop, maxScroll));
  centers = $$(".chapter").map((sec, i, all) => {
    if (i === 0) return 0;
    if (i === all.length - 1) return 1;
    const mid = sec.offsetTop + sec.offsetHeight / 2 - window.innerHeight / 2;
    return Math.min(1, Math.max(0, mid / descentMax));
  });
}

const ALT_END = 87, ALT_SPAN = 2300;
let lastAlt = "";
function showAltitude(units) {
  const f = Math.min(1, Math.max(0, (units - ALT_END) / ALT_SPAN));
  const km = 0.35 + 408 * Math.pow(f, 1.6);
  const txt = km >= 10 ? Math.round(km).toString() : km.toFixed(1);
  if (txt !== lastAlt) { lastAlt = txt; hudAlt.textContent = txt; }
}

const fmtLat = (d) => `${Math.abs(d).toFixed(3).padStart(6, "0")}° ${d >= 0 ? "N" : "S"}`;
const fmtLon = (d) => `${Math.abs(d).toFixed(3).padStart(7, "0")}° ${d >= 0 ? "E" : "W"}`;
let lastHud = 0;
function showCoords(lat, lon) {
  const now = performance.now();
  if (now - lastHud < 100) return;
  lastHud = now;
  hudLat.textContent = fmtLat(lat);
  hudLon.textContent = fmtLon(lon);
}

/* ------------------------------------------------------------------ */
/* Lenis + GSAP ticker                                                  */
/* ------------------------------------------------------------------ */
document.body.classList.add("is-locked");
const lenis = reduced ? null : new Lenis({ lerp: 0.1, wheelMultiplier: 0.9, smoothWheel: true });
if (lenis) { lenis.on("scroll", ScrollTrigger.update); lenis.stop(); }

let smoothY = 0, prevY = 0;
gsap.ticker.lagSmoothing(0);
gsap.ticker.add((time, deltaMs) => {
  const dt = Math.min(deltaMs / 1000, 0.05);
  if (lenis) lenis.raf(time * 1000);

  const scrollNow = lenis ? lenis.scroll : window.scrollY;
  if (!lenis && !reduced) smoothY += (scrollNow - smoothY) * (1 - Math.pow(0.0008, dt));
  else smoothY = scrollNow;

  const raw  = Math.min(1, Math.max(0, smoothY / descentMax));
  const progress = reduced
    ? centers.reduce((best, c) => (Math.abs(c - raw) < Math.abs(best - raw) ? c : best), centers[0])
    : raw;
  const velocity = reduced ? 0
    : (smoothY - prevY) / Math.max(deltaMs / 1000, 0.001) / 60 / Math.max(1, maxScroll / 5000);
  prevY = smoothY;

  stage.state.progress = progress;
  stage.state.velocity = velocity;

  hudBar.style.transform = `scaleX(${Math.min(1, smoothY / maxScroll).toFixed(4)})`;
  showAltitude(stage.state.altitude);
  showCoords(stage.state.lat, stage.state.lon);
  updateSound(progress, velocity);
  stage.update(time, dt);
});

/* ------------------------------------------------------------------ */
/* Resize                                                               */
/* ------------------------------------------------------------------ */
let lastW = window.innerWidth, lastH = window.innerHeight, resizeTimer;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    const w = window.innerWidth, h = window.innerHeight;
    measure();
    if (w === lastW && Math.abs(h - lastH) < 120) return;
    lastW = w; lastH = h;
    stage.resize();
    ScrollTrigger.refresh();
  }, 150);
});

/* ------------------------------------------------------------------ */
/* Probe                                                                */
/* ------------------------------------------------------------------ */
let probeName = "";
window.addEventListener("pointermove", (e) => {
  stage.state.mouse.set((e.clientX / window.innerWidth - 0.5) * 2, -(e.clientY / window.innerHeight - 0.5) * 2);
  stage.state.pointerActive = e.pointerType === "mouse";
  probe.style.transform = `translate(${e.clientX + 18}px, ${e.clientY + 18}px)`;
});
document.addEventListener("pointerout", (e) => {
  if (!e.relatedTarget) stage.state.pointerActive = false;
});
gsap.ticker.add(() => {
  const h = stage.state.hover;
  const name = h ? h.name : "";
  if (name === probeName) return;
  probeName = name;
  probe.classList.toggle("on", !!name);
  if (!h) return;
  scramble($("#probe-name"), name.toUpperCase(), { duration: 0.3 });
  $("#probe-xy").textContent = `${fmtLat(h.lat)}  ${fmtLon(h.lon)}`;
});

/* ------------------------------------------------------------------ */
/* Text reveals on scroll                                               */
/* ------------------------------------------------------------------ */
$$("[data-split]").forEach((el) => {
  const text = el.textContent.trim();
  el.innerHTML = `<span class="sr-only">${text}</span>` +
    text.split(/\s+/).map((w) => `<span class="w" aria-hidden="true"><span>${w}</span></span>`).join(" ");
});

if (!reduced) {
  $$("[data-split]").forEach((el) => {
    const inner = $$(".w > span", el);
    gsap.set(inner, { yPercent: 115 });
    if (el.closest(".chapter--hero")) return;
    ScrollTrigger.create({
      trigger: el, start: "top 82%",
      onEnter: () => {
        gsap.to(inner, { yPercent: 0, duration: 1.1, ease: waveEase,
          stagger: { each: 0.07 }, overwrite: true });
      },
      onLeaveBack: () => gsap.to(inner, { yPercent: 115, duration: 0.6, ease: "power3.in", stagger: 0.03, overwrite: true }),
    });
  });
  $$("[data-fade]").forEach((el) => {
    gsap.set(el, { autoAlpha: 0, y: 24 });
    ScrollTrigger.create({
      trigger: el, start: "top 88%",
      onEnter:    () => gsap.to(el, { autoAlpha: 1, y: 0,  duration: 1,   ease: "power3.out", overwrite: true }),
      onLeaveBack:() => gsap.to(el, { autoAlpha: 0, y: 24, duration: 0.5, overwrite: true }),
    });
  });
}

$$(".chapter").forEach((sec) => {
  ScrollTrigger.create({
    trigger: sec, start: "top 55%", end: "bottom 55%",
    onToggle: (self) => {
      if (!self.isActive) return;
      $("#hud-index").textContent = sec.dataset.chapter;
      scramble($("#hud-name"), sec.dataset.name, { duration: 0.45 });
    },
  });
});

const toTop = (dur) => lenis ? lenis.scrollTo(0, { duration: dur }) : window.scrollTo({ top: 0 });
bridge.actions.scrollToTop = () => toTop(2.8);
$("#again").addEventListener("click", () => toTop(3.6));

/* ------------------------------------------------------------------ */
/* Curtain                                                              */
/* ------------------------------------------------------------------ */
let curtainIsReady = false, fontsOk = false;
const bootLines = $$(".boot li");
const pace = { v: 0 };
gsap.to(pace, { v: 1, duration: reduced ? 0.01 : 2.6, ease: (t) => 1 - Math.pow(1 - t, 2.4) });

(document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
  fontsOk = true; measure(); ScrollTrigger.refresh();
});

function ready() {
  if (curtainIsReady) return;
  curtainIsReady = true;
  measure();
  bridge.actions.setCurtainReady?.();
  setTimeout(() => document.getElementById("enter")?.focus({ preventScroll: true }), 0);
}

let real = 0;
stage
  .loadAssets(`${import.meta.env.BASE_URL}models/`, (p) => (real = p))
  .catch((err) => console.warn("Assets failed:", err))
  .finally(() => { real = 1; });

function tickLoader() {
  const shown = Math.min(real, pace.v);
  setSeam(shown);
  for (const li of bootLines) li.classList.toggle("on", shown >= +li.dataset.at);
  if (shown >= 1 && fontsOk) { gsap.ticker.remove(tickLoader); ready(); }
}
gsap.ticker.add(tickLoader);
setTimeout(() => { gsap.ticker.remove(tickLoader); setSeam(1); ready(); }, 20000);

bridge.actions.onEnterClick = () => {
  bridge.actions.setEnterDisabled?.(true);
  setSound(true);
  for (const li of bootLines) li.classList.add("on");

  if (reduced) {
    document.body.classList.remove("is-locked");
    if (lenis) lenis.start();
    revealHero();
    bridge.actions.setCurtainGone?.();
    return;
  }
  const tl = gsap.timeline({ onComplete: () => bridge.actions.setCurtainGone?.() });
  tl.to(".curtain__ui", { autoAlpha: 0, duration: 0.3 });
  tl.to(seam, { scaleY: 7, duration: 0.55, ease: "power3.in" }, 0);
  tl.to(".half--t", { yPercent: -101, duration: 1.6, ease: "expo.inOut" }, 0.5);
  tl.to(".half--b", { yPercent: 101,  duration: 1.6, ease: "expo.inOut" }, 0.5);
  tl.to(seam, { autoAlpha: 0, duration: 1.1 }, 0.6);
  tl.add(() => {
    document.body.classList.remove("is-locked");
    if (lenis) lenis.start();
    $("#top").focus({ preventScroll: true });
  }, 0.7);
  tl.to(stage.state, { intro: 1, duration: 3.4, ease: "expo.out" }, 0.5);
  tl.add(revealHero, 1.5);
  tl.add(() => setTimeout(setupLetterHover, 1300), 1.5);
  tl.add(() => setTimeout(setupGlitch, 1400), 1.5);
};

stage.state.intro = reduced ? 1 : 0;
setupMagnet(document.getElementById("enter"));

/* ------------------------------------------------------------------ */
/* Sound — musical decrypting system                                   */
/* ------------------------------------------------------------------ */
let audio = null, soundOn = false;

const SCAN_FREQS   = [110,130.81,146.83,164.81,196,220,261.63,311.13,349.23,392,440,523.25,622.25,698.46,880];
const DECODE_FREQS = [220,261.63,311.13,349.23,392,440,523.25,587.33,659.26,784,880];

function buildAudio() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  const ctx = new Ctx();
  const master = ctx.createGain(); master.gain.value = 0;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass"; filter.frequency.value = 300; filter.Q.value = 6;
  [55, 82.41, 110.3].forEach((f, i) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = i === 2 ? "triangle" : "sine";
    o.frequency.value = f; g.gain.value = i === 2 ? 0.12 : 0.4;
    o.connect(g).connect(filter); o.start();
  });
  const lfo = ctx.createOscillator(), lfoG = ctx.createGain();
  lfo.frequency.value = 0.07; lfoG.gain.value = 120;
  lfo.connect(lfoG).connect(filter.frequency); lfo.start();
  filter.connect(master).connect(ctx.destination);
  return { ctx, master, filter };
}

async function setSound(on) {
  if (on && !audio) audio = buildAudio();
  if (!audio) return;
  soundOn = on;
  bridge.actions.setSoundOn?.(on);
  const g = audio.master.gain;
  g.cancelScheduledValues(audio.ctx.currentTime);
  g.setValueAtTime(g.value, audio.ctx.currentTime);
  if (on) {
    await audio.ctx.resume();
    g.linearRampToValueAtTime(0.16, audio.ctx.currentTime + 1.6);
  } else {
    g.linearRampToValueAtTime(0, audio.ctx.currentTime + 0.8);
    setTimeout(() => !soundOn && audio.ctx.suspend(), 1000);
  }
}
bridge.actions.toggleSound = () => setSound(!soundOn);

function updateSound(p, velocity) {
  if (!audio || audio.ctx.state !== "running") return;
  const f = 260 + p * 700 + Math.min(Math.abs(velocity), 40) * 14;
  const freq = audio.filter.frequency;
  freq.cancelScheduledValues(audio.ctx.currentTime);
  freq.setValueAtTime(freq.value, audio.ctx.currentTime);
  freq.setTargetAtTime(f, audio.ctx.currentTime, 0.4);
}

function tone(freq, vol, decay, type = "sine", offset = 0) {
  if (!audio || !soundOn || audio.ctx.state !== "running") return;
  const ctx = audio.ctx, now = ctx.currentTime + offset;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.value = freq;
  g.gain.setValueAtTime(vol, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + decay);
  osc.connect(g).connect(ctx.destination);
  osc.start(now); osc.stop(now + decay + 0.01);
}

let lastScanBeep = 0;
function playGlyphBeep() {
  if (!audio || !soundOn || audio.ctx.state !== "running") return;
  const now = audio.ctx.currentTime;
  if (now - lastScanBeep < 0.038) return;
  lastScanBeep = now;
  tone(SCAN_FREQS[(Math.random() * SCAN_FREQS.length) | 0] * (0.92 + Math.random() * 0.16), 0.025, 0.022, "square");
}
function playLockTone(progress) {
  const freq = DECODE_FREQS[Math.round(progress * (DECODE_FREQS.length - 1))];
  tone(freq, 0.14, 0.09, "sine"); tone(freq * 2, 0.045, 0.07, "sine");
}
function playDecodeComplete() {
  [523.25, 659.26, 783.99].forEach((f, i) => tone(f, 0.07 - i * 0.015, 0.45, "sine", i * 0.018));
}
