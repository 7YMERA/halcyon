import "./style.css";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { createScene } from "./scene.js";

gsap.registerPlugin(ScrollTrigger);

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const hudBar = $("#hud-bar");
const loader = $("#loader");
const enter = $("#enter");
const status = $("#loader-status");

/* ------------------------------------------------------------------ */
/* Scene (falls back to a plain dark page if WebGL is unavailable)     */
/* ------------------------------------------------------------------ */
let stage;
try {
  stage = createScene($("#stage"), { reduced });
} catch (err) {
  console.warn("WebGL unavailable, running without the 3D scene.", err);
  stage = {
    state: { progress: 0, velocity: 0, intro: 1, fade: 0, mouse: { set() {} } },
    update() {},
    resize() {},
    setGates() {},
    loadAssets: async () => {},
    setLoadReveal() {},
    setMode() {},
  };
}

// Page content is locked and inert until the user presses Enter.
const gated = $$("main, .hud");
gated.forEach((el) => el.setAttribute("inert", ""));
document.body.classList.add("is-locked");

// Smooth scroll is for feel; with reduced motion we use native scrolling.
const lenis = reduced ? null : new Lenis({ lerp: 0.1, wheelMultiplier: 0.9, smoothWheel: true });
if (lenis) {
  lenis.on("scroll", ScrollTrigger.update);
  lenis.stop();
}

/* ------------------------------------------------------------------ */
/* Chapter positions as a share of total scroll                        */
/* ------------------------------------------------------------------ */
let centers = [0, 0.25, 0.5, 0.75, 1];
let maxScroll = 1;

function measure() {
  maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  centers = $$(".chapter").map((sec, i, all) => {
    if (i === 0) return 0;
    if (i === all.length - 1) return 1;
    const mid = sec.offsetTop + sec.offsetHeight / 2 - window.innerHeight / 2;
    return Math.min(1, Math.max(0, mid / maxScroll));
  });
  stage.setGates(centers.slice(1));
}

/* ------------------------------------------------------------------ */
/* Frame loop: one ticker drives Lenis, the camera and the audio       */
/* ------------------------------------------------------------------ */
let progress = 0;
let prevProgress = 0;

gsap.ticker.lagSmoothing(0);
gsap.ticker.add((time, deltaMs) => {
  const dt = Math.min(deltaMs / 1000, 0.05);
  if (lenis) lenis.raf(time * 1000);

  const raw = Math.min(1, Math.max(0, (lenis ? lenis.scroll : window.scrollY) / maxScroll));
  if (reduced) {
    // one still view per chapter, no camera travel
    progress = centers.reduce((best, c) => (Math.abs(c - raw) < Math.abs(best - raw) ? c : best), centers[0]);
  } else if (lenis) {
    progress = raw; // Lenis already smooths; a second lerp would only add lag
  } else {
    progress += (raw - progress) * (1 - Math.pow(0.0008, dt));
  }

  // speed (px/s equivalent) comes from what the camera actually did this frame
  const velocity = reduced ? 0 : ((progress - prevProgress) * maxScroll) / Math.max(dt, 0.001) / 60;
  prevProgress = progress;

  stage.state.progress = progress;
  stage.state.velocity = velocity;
  hudBar.style.transform = `scaleX(${progress.toFixed(4)})`;
  updateSound(progress, velocity);
  stage.update(time, dt);
});

// Resize: ignore mobile address-bar height jitter, debounce the rest.
let lastW = window.innerWidth;
let lastH = window.innerHeight;
let resizeTimer;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (w === lastW && Math.abs(h - lastH) < 120) return;
    lastW = w;
    lastH = h;
    stage.resize();
    measure();
    ScrollTrigger.refresh();
  }, 150);
});

window.addEventListener("pointermove", (e) => {
  stage.state.mouse.set((e.clientX / window.innerWidth - 0.5) * 2, -(e.clientY / window.innerHeight - 0.5) * 2);
});

/* ------------------------------------------------------------------ */
/* Text: split headings into masked words, reveal on scroll            */
/* ------------------------------------------------------------------ */
$$("[data-split]").forEach((el) => {
  const text = el.textContent.trim();
  el.innerHTML =
    `<span class="sr-only">${text}</span>` +
    text.split(/\s+/).map((w) => `<span class="w" aria-hidden="true"><span>${w}</span></span>`).join(" ");
});

if (!reduced) {
  $$("[data-split]").forEach((el) => {
    const inner = $$(".w > span", el);
    gsap.set(inner, { yPercent: 115 });
    if (el.closest(".chapter--hero")) return; // hero plays on Enter instead
    ScrollTrigger.create({
      trigger: el,
      start: "top 82%",
      onEnter: () => gsap.to(inner, { yPercent: 0, duration: 1.1, ease: "expo.out", stagger: 0.07, overwrite: true }),
      onLeaveBack: () => gsap.to(inner, { yPercent: 115, duration: 0.6, ease: "power3.in", stagger: 0.03, overwrite: true }),
    });
  });
  $$("[data-fade]").forEach((el) => {
    gsap.set(el, { autoAlpha: 0, y: 24 });
    ScrollTrigger.create({
      trigger: el,
      start: "top 88%",
      onEnter: () => gsap.to(el, { autoAlpha: 1, y: 0, duration: 1, ease: "power3.out", overwrite: true }),
      onLeaveBack: () => gsap.to(el, { autoAlpha: 0, y: 24, duration: 0.5, overwrite: true }),
    });
  });
}

// HUD label follows whichever chapter holds the screen centre
$$(".chapter").forEach((sec) => {
  ScrollTrigger.create({
    trigger: sec,
    start: "top 55%",
    end: "bottom 55%",
    onToggle: (self) => {
      if (!self.isActive) return;
      $("#hud-index").textContent = sec.dataset.chapter;
      $("#hud-name").textContent = sec.dataset.name;
    },
  });
});

const toTop = (duration) => (lenis ? lenis.scrollTo(0, { duration }) : window.scrollTo({ top: 0 }));
$("#again").addEventListener("click", () => toTop(3.2));
$(".hud__mark").addEventListener("click", (e) => {
  e.preventDefault();
  toTop(2.4);
});

/* ------------------------------------------------------------------ */
/* Loader: streams the Kuala Lumpur model, then waits for Enter        */
/* ------------------------------------------------------------------ */
const num = $("#loader-num");
let real = 0; // share of the model's bytes actually received
let fontsOk = false;
const pace = { v: 0 };

// Never faster than the network, and never faster than a short ease, so a cached load still reads as an entrance.
gsap.to(pace, { v: 1, duration: reduced ? 0.01 : 2.6, ease: "power2.inOut" });
(document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
  fontsOk = true;
  measure();
  ScrollTrigger.refresh(); // fonts change line breaks, so re-measure triggers
});

stage
  .loadAssets(`${import.meta.env.BASE_URL}models/`, (p) => (real = p))
  .catch((err) => console.warn("Model failed to load, continuing without it.", err))
  .finally(() => (real = 1));

function ready() {
  if (!enter.disabled) return;
  enter.disabled = false;
  status.textContent = "Ready";
  enter.focus({ preventScroll: true });
}

function tickLoader() {
  const shown = Math.min(real, pace.v);
  stage.setLoadReveal(shown);
  num.textContent = Math.round(shown * 100);
  if (shown >= 1 && fontsOk) {
    gsap.ticker.remove(tickLoader);
    ready();
  }
}
gsap.ticker.add(tickLoader);
setTimeout(() => {
  // never leave a visitor stuck on the loader
  gsap.ticker.remove(tickLoader);
  stage.setLoadReveal(1);
  num.textContent = "100";
  ready();
}, 20000);

enter.addEventListener("click", () => {
  const start = () => {
    stage.setMode("world");
    gated.forEach((el) => el.removeAttribute("inert"));
    document.body.classList.remove("is-locked");
    if (lenis) lenis.start();
    $("#top").focus({ preventScroll: true });
  };
  if (reduced) {
    start();
    gsap.set(loader, { autoAlpha: 0 });
    return;
  }
  // dip to black, swap the scene behind it, come back up inside the journey
  const tl = gsap.timeline();
  tl.to(stage.state, { fade: 1, duration: 0.8, ease: "power2.in" });
  tl.to(loader, { autoAlpha: 0, duration: 0.4 }, 0.4);
  tl.add(start);
  tl.to(stage.state, { fade: 0, duration: 1.6, ease: "power2.out" });
  tl.to(stage.state, { intro: 1, duration: 2.6, ease: "expo.out" }, "<");
  tl.to($$(".chapter--hero .w > span"), { yPercent: 0, duration: 1.4, ease: "expo.out", stagger: 0.12 }, "<0.5");
});
stage.state.intro = reduced ? 1 : 0;

/* ------------------------------------------------------------------ */
/* Optional ambient sound: synthesized, no assets, off by default      */
/* ------------------------------------------------------------------ */
let audio = null;
const soundBtn = $("#sound");
const soundState = $("#sound-state");

function buildAudio() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  const ctx = new Ctx();
  const master = ctx.createGain();
  master.gain.value = 0;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 300;
  filter.Q.value = 6;
  [55, 82.41, 110.3].forEach((f, i) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = i === 2 ? "triangle" : "sine";
    o.frequency.value = f;
    g.gain.value = i === 2 ? 0.12 : 0.4;
    o.connect(g).connect(filter);
    o.start();
  });
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.value = 0.07;
  lfoGain.gain.value = 120;
  lfo.connect(lfoGain).connect(filter.frequency);
  lfo.start();
  filter.connect(master).connect(ctx.destination);
  return { ctx, master, filter };
}

soundBtn.addEventListener("click", async () => {
  const on = soundBtn.getAttribute("aria-pressed") !== "true";
  if (on && !audio) audio = buildAudio();
  if (!audio) return;
  const t = audio.ctx.currentTime;
  audio.master.gain.cancelScheduledValues(t);
  if (on) {
    await audio.ctx.resume();
    audio.master.gain.linearRampToValueAtTime(0.16, audio.ctx.currentTime + 1.2);
  } else {
    audio.master.gain.linearRampToValueAtTime(0, t + 0.8);
    setTimeout(() => soundBtn.getAttribute("aria-pressed") !== "true" && audio.ctx.suspend(), 1000); // stop burning CPU
  }
  soundBtn.setAttribute("aria-pressed", String(on));
  soundState.textContent = on ? "on" : "off";
});

function updateSound(p, velocity) {
  if (!audio || audio.ctx.state !== "running") return;
  // the drone opens up as you go deeper and brightens when you scroll fast
  const f = 260 + p * 700 + Math.min(Math.abs(velocity), 40) * 14;
  audio.filter.frequency.setTargetAtTime(f, audio.ctx.currentTime, 0.4);
}
