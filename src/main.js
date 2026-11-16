import "./style.css";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { createScene } from "./scene.js";
import { LANDMARK_KEYS, SECTIONS } from "./city.js";

gsap.registerPlugin(ScrollTrigger);

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const hudBar = $("#hud-bar");
const hudAlt = $("#hud-alt");
const hudLat = $("#hud-lat");
const hudLon = $("#hud-lon");
const curtain = $("#curtain");
const enter = $("#enter");
const status = $("#loader-status");

/* Text that resolves out of noise: random glyphs settle into the real letters, left to right */
const GLYPHS = "ABCDEFGHJKLMNPRSTUVWXYZ0123456789<>/[]#%&*+=";

/* Wave ease from react-bits SplitText — snappier than expo.out, adds a subtle ripple tail */
const waveEase = (t) => 1 - Math.cos(t * Math.PI * 1.5) * Math.pow(1 - t, 1.2);
function scramble(el, text, { duration = 0.9, delay = 0, glitch = false } = {}) {
  if (reduced) {
    el.textContent = text;
    return;
  }
  const s = { t: 0 };
  let prevN = 0;
  gsap.to(s, {
    t: 1,
    duration,
    delay,
    ease: "none",
    onUpdate: () => {
      const n = Math.floor(s.t * text.length);
      if (n > prevN) { playClick(0.28); prevN = n; }
      let out = "";
      for (let i = 0; i < text.length; i++) out += i < n || text[i] === " " ? text[i] : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      el.textContent = out;
    },
    onComplete: () => {
      el.textContent = text;
      if (glitch) el.parentElement.classList.add("is-glitch");
    },
  });
}

// the hero's words keep their layout, stay hidden until the curtain opens, then scramble in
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

/* After the hero scramble settles, split the display title into per-letter spans so each
   letter can be re-scrambled on hover — the aimirah "trailing scramble wave" effect. */
function setupLetterHover() {
  if (reduced) return;
  $$(".chapter--hero [data-scramble]").forEach((el) => {
    const scr = $(".scr", el);
    if (!scr) return;
    const text = el.dataset.text;
    scr.innerHTML = text.split("").map((ch) =>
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
          if (n > 7) {
            span.textContent = ch;
            clearInterval(id);
            going = false;
          } else {
            span.textContent = GLYPHS[(Math.random() * GLYPHS.length) | 0];
            playClick(0.14);
          }
        }, 45);
      });
    });
  });
}

/* RGB glitch on the hero title: two colour-shifted copies (cyan + gold) slide apart
   on hover via CSS custom properties, driven by a rAF loop.
   Technique adapted from react-bits GlitchText 'rgb' mode — no React needed. */
function setupGlitch() {
  const el = $(".chapter--hero .display");
  if (!el || reduced) return;
  const text = $("[data-scramble]", el.closest(".chapter"))?.dataset.text || "Halcyon";
  const sliceA = document.createElement("span");
  const sliceB = document.createElement("span");
  sliceA.className = "glitch__slice glitch__slice--a";
  sliceB.className = "glitch__slice glitch__slice--b";
  sliceA.setAttribute("aria-hidden", "true");
  sliceB.setAttribute("aria-hidden", "true");
  sliceA.textContent = text.toUpperCase();
  sliceB.textContent = text.toUpperCase();
  el.appendChild(sliceA);
  el.appendChild(sliceB);

  let raf = 0, last = 0, hovering = false;
  const OFF = 10;
  const write = (k, v) => el.style.setProperty(k, v);
  const rest = () => { write("--glitch-split", "0"); write("--glitch-a-x", "0px"); write("--glitch-b-x", "0px"); };

  const frame = (now) => {
    raf = 0;
    if (!hovering) { rest(); last = 0; return; }
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    const j = [0.5 + Math.random() * 1.1, 0.5 + Math.random() * 1.1];
    const ax = OFF * j[0];
    const bx = -OFF * j[1];
    write("--glitch-split", (0.65 + Math.random() * 0.35).toFixed(2));
    write("--glitch-a-x", `${ax.toFixed(2)}px`);
    write("--glitch-b-x", `${bx.toFixed(2)}px`);
    raf = requestAnimationFrame(frame);
  };

  el.addEventListener("pointerenter", () => { hovering = true; if (!raf) raf = requestAnimationFrame(frame); });
  el.addEventListener("pointerleave", () => { hovering = false; });
}

/* Spring-physics magnet: element eases toward the cursor then settles back.
   Technique adapted from react-bits Magnet component — Hooke's law spring, no React needed. */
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
    pos.x += vel.x * dt;
    pos.y += vel.y * dt;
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
    const outside = Math.hypot(
      Math.max(0, Math.abs(dx) - r.width / 2),
      Math.max(0, Math.abs(dy) - r.height / 2)
    );
    const pull = outside < padding
      ? 1 - Math.min(1, Math.max(0, (outside - padding * 0.5) / (padding * 0.5)))
      : 0;
    tgt.x = (dx / strength) * pull;
    tgt.y = (dy / strength) * pull;
    wake();
  }, { passive: true });
}

/* ------------------------------------------------------------------ */
/* Scene (falls back to a plain dark page if WebGL is unavailable)     */
/* ------------------------------------------------------------------ */
let stage;
try {
  stage = createScene($("#stage"), { reduced });
} catch (err) {
  console.warn("WebGL unavailable, running without the 3D scene.", err);
  stage = {
    state: { progress: 0, velocity: 0, intro: 1, fade: 0, altitude: 2387, lat: 3.139, lon: 101.687, anat: 0, landmark: 0, swap: 1, band: 0, mouse: { set() {} } },
    update() {},
    resize() {},
    loadAssets: async () => {},
    buildingAvailable: () => false,
  };
}

// `?debug` exposes the stage so a camera can be parked anywhere: window.__stage.state.override = { x, y, z, tx, ty, tz }
if (new URLSearchParams(location.search).has("debug")) Object.assign(window, { __stage: stage, __gsap: gsap, __sections: SECTIONS });

// Page content is locked and inert until the curtain opens.
const gated = $$("main, .hud, .anat");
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
let descentMax = 1; // the scroll position where the skyline is fully in view: the end of the flight
let anatStart = 1; // where the anatomy begins: a beat after the skyline arrives, so the finale is held
let anatLen = 1; // the scroll distance from there to the end

function measure() {
  maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  descentMax = Math.max(1, $(".chapter--end").offsetTop);
  anatStart = descentMax + 0.5 * window.innerHeight;
  anatLen = Math.max(1, maxScroll - anatStart);
  const flight = $$(".chapter").filter((s) => !s.classList.contains("chapter--anatomy"));
  centers = flight.map((sec, i, all) => {
    if (i === 0) return 0;
    if (i === all.length - 1) return 1;
    const mid = sec.offsetTop + sec.offsetHeight / 2 - window.innerHeight / 2;
    return Math.min(1, Math.max(0, mid / descentMax));
  });
}

/* Altitude as kilometres: 408 km at the start (about where the space station flies), under half a kilometre at the end */
const ALT_END = 87;
const ALT_SPAN = 2300;
let lastAlt = "";
function showAltitude(units) {
  const f = Math.min(1, Math.max(0, (units - ALT_END) / ALT_SPAN));
  const km = 0.35 + 408 * Math.pow(f, 1.6);
  const txt = km >= 10 ? Math.round(km).toString() : km.toFixed(1);
  if (txt !== lastAlt) {
    lastAlt = txt;
    hudAlt.textContent = txt;
  }
}

// where on the planet we are, live: the point on the ground directly below the camera
const fmtLat = (d) => `${Math.abs(d).toFixed(3).padStart(6, "0")}° ${d >= 0 ? "N" : "S"}`;
const fmtLon = (d) => `${Math.abs(d).toFixed(3).padStart(7, "0")}° ${d >= 0 ? "E" : "W"}`;
let lastHud = 0;
function showCoords(lat, lon) {
  const now = performance.now();
  if (now - lastHud < 100) return; // ten times a second is plenty, and it stops the text repainting every frame
  lastHud = now;
  hudLat.textContent = fmtLat(lat);
  hudLon.textContent = fmtLon(lon);
}

/* ------------------------------------------------------------------ */
/* Frame loop: one ticker drives Lenis, the camera and the audio       */
/* ------------------------------------------------------------------ */
let progress = 0;
let smoothY = 0;
let prevY = 0;

gsap.ticker.lagSmoothing(0);
gsap.ticker.add((time, deltaMs) => {
  const dt = Math.min(deltaMs / 1000, 0.05);
  if (lenis) lenis.raf(time * 1000);

  const scrollNow = lenis ? lenis.scroll : window.scrollY;
  if (!lenis && !reduced) smoothY += (scrollNow - smoothY) * (1 - Math.pow(0.0008, dt)); // native scroll: ease it ourselves
  else smoothY = scrollNow; // Lenis already smooths; a second lerp would only add lag
  const raw = Math.min(1, Math.max(0, smoothY / descentMax));
  const anat = Math.min(1, Math.max(0, (smoothY - anatStart) / anatLen));
  // reduced motion: one still view per chapter, no camera travel
  progress = reduced ? centers.reduce((best, c) => (Math.abs(c - raw) < Math.abs(best - raw) ? c : best), centers[0]) : raw;

  // speed comes from what the camera actually did this frame, over the real frame time (after a long frame the clamp would overstate it)
  const velocity = reduced ? 0 : (smoothY - prevY) / Math.max(deltaMs / 1000, 0.001) / 60 / Math.max(1, maxScroll / 5000);
  prevY = smoothY;

  stage.state.progress = progress;
  stage.state.anat = anat;
  stage.state.velocity = velocity;
  hudBar.style.transform = `scaleX(${Math.min(1, smoothY / maxScroll).toFixed(4)})`;
  showAltitude(stage.state.altitude);
  showCoords(stage.state.lat, stage.state.lon);
  updateAnatomyUI(anat);
  updateSound(progress, velocity);
  stage.update(time, dt);
});

/* ------------------------------------------------------------------ */
/* Anatomy UI: the list of sections and the building picker            */
/* ------------------------------------------------------------------ */
const anatList = $("#anat-list");
const anatPicks = $("#anat-picks");
const anatLive = $("#anat-live");
let shownLandmark = -1;
let shownBand = -1;
let inAnat = false;

function pick(i) {
  if (!stage.buildingAvailable(i) || i === stage.state.landmark) return;
  $$("button", anatPicks).forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
  // the old building closes up, then the new one opens
  gsap
    .timeline({ overwrite: true })
    .to(stage.state, { swap: 0, duration: reduced ? 0.01 : 0.45, ease: "power2.in" })
    .add(() => (stage.state.landmark = i))
    .to(stage.state, { swap: 1, duration: reduced ? 0.01 : 1.6, ease: "power2.out" });
}
function buildPicks() {
  anatPicks.innerHTML = LANDMARK_KEYS.map((k, i) => `<button type="button" aria-pressed="${i === 0}"${stage.buildingAvailable(i) ? ' data-cursor="select"' : " disabled"}>${SECTIONS[k].title}</button>`).join("");
  $$("button", anatPicks).forEach((b, i) => {
    b.addEventListener("click", () => pick(i));
    setupMagnet(b, { strength: 3, padding: 55 });
  });
}
function updateAnatomyUI(a) {
  const on = a > 0.04;
  if (on !== inAnat) {
    inAnat = on;
    document.body.classList.toggle("in-anatomy", on);
  }
  if (!on) return;
  const L = stage.state.landmark;
  const sec = SECTIONS[LANDMARK_KEYS[L]];
  if (L !== shownLandmark) {
    shownLandmark = L;
    anatList.innerHTML = sec.names.map((n) => `<li>${n}</li>`).join("");
    shownBand = -1;
  }
  const b = stage.state.band;
  if (b !== shownBand) {
    shownBand = b;
    const lis = $$("li", anatList);
    lis.forEach((li, i) => li.classList.toggle("on", i === b));
    anatLive.textContent = `${sec.title}: ${sec.names[b]}`;
    playClick(0.22);
  }
}

// Resize: ignore mobile address-bar height jitter, debounce the rest.
let lastW = window.innerWidth;
let lastH = window.innerHeight;
let resizeTimer;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    measure(); // cheap, and the scroll ranges drift if the address bar changes the height
    if (w === lastW && Math.abs(h - lastH) < 120) return;
    lastW = w;
    lastH = h;
    stage.resize();
    ScrollTrigger.refresh();
  }, 150);
});

const probe = $("#probe");
let probeName = "";
window.addEventListener("pointermove", (e) => {
  stage.state.mouse.set((e.clientX / window.innerWidth - 0.5) * 2, -(e.clientY / window.innerHeight - 0.5) * 2);
  stage.state.pointerActive = e.pointerType === "mouse";
  probe.style.transform = `translate(${e.clientX + 18}px, ${e.clientY + 18}px)`;
});
document.addEventListener("pointerout", (e) => {
  if (!e.relatedTarget) stage.state.pointerActive = false; // the pointer left the window
});
// the probe names the city under the pointer, and where it is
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
/* Custom cursor: dot + elastic trailing ring (desktop only)           */
/* Concept from aimirah.me: a dot that teleports, a ring that lerps.   */
/* mix-blend-mode: difference keeps the ring visible over any colour.  */
/* ------------------------------------------------------------------ */
(function initCursor() {
  const dot = document.querySelector(".cursor-dot");
  const ring = document.querySelector(".cursor-ring");
  const label = document.querySelector(".cursor-ring__label");
  if (!dot || !ring) return;
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  document.body.classList.add("has-cursor");
  const cp = { x: -200, y: -200 }; // current pointer
  const cr = { x: -200, y: -200 }; // ring (lerps behind)
  let cScale = 1;
  let cTarget = 1;
  let cVisible = false;
  window.addEventListener("pointermove", (e) => {
    cp.x = e.clientX;
    cp.y = e.clientY;
    if (!cVisible) { cr.x = cp.x; cr.y = cp.y; cVisible = true; }
    const labeled = e.target?.closest?.("[data-cursor]");
    const interactive = e.target?.closest?.("a, button");
    cTarget = labeled ? 2.4 : interactive ? 1.8 : 1;
    if (label) label.textContent = labeled?.dataset.cursor ?? "";
  }, { passive: true });
  document.addEventListener("pointerleave", () => {
    cVisible = false;
    cp.x = -200;
    cp.y = -200;
  });
  (function loop() {
    cr.x += (cp.x - cr.x) * 0.16;
    cr.y += (cp.y - cr.y) * 0.16;
    cScale += (cTarget - cScale) * 0.18;
    dot.style.transform = `translate3d(${cp.x}px,${cp.y}px,0) translate(-50%,-50%)`;
    ring.style.transform = `translate3d(${cr.x}px,${cr.y}px,0) translate(-50%,-50%) scale(${cScale})`;
    requestAnimationFrame(loop);
  })();
})();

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
    if (el.closest(".chapter--hero")) return; // hero plays when the curtain opens
    ScrollTrigger.create({
      trigger: el,
      start: "top 82%",
      onEnter: () => gsap.to(inner, { yPercent: 0, duration: 1.1, ease: waveEase, stagger: { each: 0.07, onStart: () => playClick(0.18) }, overwrite: true }),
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
      scramble($("#hud-name"), sec.dataset.name, { duration: 0.45 });
    },
  });
});

const toTop = (duration) => (lenis ? lenis.scrollTo(0, { duration }) : window.scrollTo({ top: 0 }));
$("#again").addEventListener("click", () => toTop(3.6));
$(".hud__mark").addEventListener("click", (e) => {
  e.preventDefault();
  toTop(2.8);
});

/* ------------------------------------------------------------------ */
/* Curtain: loads in silence, then parts along the seam                */
/* ------------------------------------------------------------------ */
const seam = $("#seam");
const setSeam = gsap.quickSetter(seam, "scaleX");
let real = 0; // share of the model data actually received
let fontsOk = false;
const pace = { v: 0 };

// Never faster than the network, and never faster than a short ease, so a cached load still reads as an entrance.
gsap.to(pace, { v: 1, duration: reduced ? 0.01 : 2.6, ease: (t) => 1 - Math.pow(1 - t, 2.4) });
(document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
  fontsOk = true;
  measure();
  ScrollTrigger.refresh(); // fonts change line breaks, so re-measure triggers
});

stage
  .loadAssets(`${import.meta.env.BASE_URL}models/`, (p) => (real = p))
  .catch((err) => console.warn("Model data failed to load, continuing without it.", err))
  .finally(() => {
    real = 1;
    buildPicks();
    if (![0, 1, 2, 3].some((i) => stage.buildingAvailable(i))) {
      $(".chapter--anatomy").style.display = "none"; // no model, no anatomy: do not leave a long empty scroll
      measure();
    }
  });

function ready() {
  if (curtain.classList.contains("is-ready")) return;
  measure(); // the scroll ranges must be known before scrolling is allowed, even if the fonts never reported in
  curtain.classList.add("is-ready");
  enter.disabled = false;
  status.textContent = "Ready. Press the button to begin the descent.";
  enter.focus({ preventScroll: true });
}

const bootLines = $$(".boot li");
function tickLoader() {
  const shown = Math.min(real, pace.v);
  setSeam(shown); // the seam grows from the middle outward
  for (const li of bootLines) li.classList.toggle("on", shown >= +li.dataset.at);
  if (shown >= 1 && fontsOk) {
    gsap.ticker.remove(tickLoader);
    ready();
  }
}
gsap.ticker.add(tickLoader);
setTimeout(() => {
  // never leave a visitor stuck on the curtain
  gsap.ticker.remove(tickLoader);
  setSeam(1);
  ready();
}, 20000);

enter.addEventListener("click", () => {
  const start = () => {
    gated.forEach((el) => el.removeAttribute("inert"));
    document.body.classList.remove("is-locked");
    if (lenis) lenis.start();
    $("#top").focus({ preventScroll: true });
  };
  enter.disabled = true;
  setSound(true); // inside the click, so the browser allows it
  for (const li of bootLines) li.classList.add("on");
  if (reduced) {
    start();
    revealHero();
    gsap.set(curtain, { autoAlpha: 0 });
    return;
  }
  const tl = gsap.timeline({ onComplete: () => gsap.set(curtain, { autoAlpha: 0 }) });
  tl.to(".curtain__ui", { autoAlpha: 0, duration: 0.3 });
  tl.to(seam, { scaleY: 7, duration: 0.55, ease: "power3.in" }, 0); // the light thickens, then the halves part
  tl.to(".half--t", { yPercent: -101, duration: 1.6, ease: "expo.inOut" }, 0.5);
  tl.to(".half--b", { yPercent: 101, duration: 1.6, ease: "expo.inOut" }, 0.5);
  tl.to(seam, { autoAlpha: 0, duration: 1.1 }, 0.6);
  tl.add(start, 0.7);
  tl.to(stage.state, { intro: 1, duration: 3.4, ease: "expo.out" }, 0.5); // the lens pulls in
  tl.add(revealHero, 1.5);
  tl.add(() => setTimeout(setupLetterHover, 1300), 1.5); // wire hover re-scramble after letters have settled
  tl.add(() => setTimeout(setupGlitch, 1400), 1.5);      // rgb glitch slices on the hero title
});
stage.state.intro = reduced ? 1 : 0;
setupMagnet(enter); // "Begin descent" button pulls toward the cursor like a magnet

/* ------------------------------------------------------------------ */
/* Optional ambient sound: synthesized, no assets, off by default      */
/* ------------------------------------------------------------------ */
let audio = null;
let soundOn = false;
let lastClick = 0;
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
  // pre-bake 4 click buffers with slight pitch variation so each sounds a little different
  const clickBufs = Array.from({ length: 4 }, (_, k) => {
    const len = Math.floor(ctx.sampleRate * 0.018);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
    return buf;
  });
  return { ctx, master, filter, clickBufs };
}

// Sound is on by default. Browsers only allow audio after a click, so it starts from "Begin descent"; the HUD button mutes it.
async function setSound(on) {
  if (on && !audio) audio = buildAudio();
  if (!audio) return;
  soundOn = on;
  soundState.textContent = on ? "on" : "off";
  soundBtn.setAttribute("aria-pressed", String(on));
  const g = audio.master.gain;
  g.cancelScheduledValues(audio.ctx.currentTime);
  g.setValueAtTime(g.value, audio.ctx.currentTime);
  if (on) {
    await audio.ctx.resume();
    g.linearRampToValueAtTime(0.16, audio.ctx.currentTime + 1.6);
  } else {
    g.linearRampToValueAtTime(0, audio.ctx.currentTime + 0.8);
    setTimeout(() => !soundOn && audio.ctx.suspend(), 1000); // stop burning CPU
  }
}
soundBtn.addEventListener("click", () => setSound(!soundOn));

function updateSound(p, velocity) {
  if (!audio || audio.ctx.state !== "running") return;
  // the drone opens up as you fall and brightens when you scroll fast
  const f = 260 + p * 700 + Math.min(Math.abs(velocity), 40) * 14;
  const freq = audio.filter.frequency;
  freq.cancelScheduledValues(audio.ctx.currentTime);
  freq.setValueAtTime(freq.value, audio.ctx.currentTime);
  freq.setTargetAtTime(f, audio.ctx.currentTime, 0.4);
}

/* Short percussive noise burst: the digital click that fires as text resolves, words reveal, and anatomy sections change.
   Routed directly to the destination (not through the ambient master) so the volume is independent of scroll depth,
   but respects the mute state via the soundOn flag. Rate-limited to 45 ms so a fast scramble does not smear into noise. */
function playClick(vol = 0.28) {
  if (!audio || !soundOn || audio.ctx.state !== "running") return;
  const ctx = audio.ctx;
  const now = ctx.currentTime;
  if (now - lastClick < 0.045) return;
  lastClick = now;
  // pick one of the pre-baked buffers; only the cheap BufferSourceNode is allocated per click
  const src = ctx.createBufferSource();
  src.buffer = audio.clickBufs[(Math.random() * 4) | 0];
  const f = ctx.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = 2400 + Math.random() * 1200;
  f.Q.value = 1.4;
  const g = ctx.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(ctx.destination);
  src.start(now);
}
