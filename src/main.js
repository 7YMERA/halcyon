import "./style.css";
// Mount React overlay synchronously — DOM nodes exist before any querySelector below
import { mountUI } from "./ui/mount.jsx";
import { bridge }  from "./ui/bridge.js";
mountUI();

import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { createPCScene } from "./playcanvas/PCScene.js";
import { createAudio } from "./audio.js";
import { greatCircleKm, KL } from "./geo.js";
gsap.registerPlugin(ScrollTrigger);

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const mqRed = window.matchMedia("(prefers-reduced-motion: reduce)");
let reduced = mqRed.matches;

// Per-frame telemetry — direct DOM writes at 60 fps, never through React state
const hudBar  = $("#hud-bar");
const hudAlt  = $("#hud-alt");
const hudLat  = $("#hud-lat");
const hudLon  = $("#hud-lon");
const railDot = $("#rail-dot");
const seam    = $("#seam");
const eqBars  = [$("#eq-0"), $("#eq-1"), $("#eq-2"), $("#eq-3")];
const setSeam = gsap.quickSetter(seam, "scaleX");

const ACT_NAMES = ["Orbit", "KLCC", "Compute", "Offshore", "Mobility", "Showcase"];
// Optimal framing progress targets when jumping directly to an act via the Descent Rail
const ACT_JUMP_P = [0.0, 0.255, 0.365, 0.585, 0.765, 0.96];

/* ------------------------------------------------------------------ */
/* Adaptive Audio Engine                                               */
/* ------------------------------------------------------------------ */
const sfx = createAudio();
const meterVals = [0.22, 0.22, 0.22, 0.22];

async function setSound(on) {
  const actual = await sfx.setOn(on);
  bridge.actions.setSoundOn?.(actual);
}
bridge.actions.toggleSound = () => setSound(!sfx.isOn());
bridge.actions.setVolume   = (v) => sfx.setVolume(v);

/* ------------------------------------------------------------------ */
/* PlayCanvas 6-Act Scene                                               */
/* ------------------------------------------------------------------ */
let stage;
try {
  stage = createPCScene($("#stage"), { reduced });
} catch (err) {
  console.warn("WebGL unavailable.", err);
  stage = {
    state: {
      progress: 0, velocity: 0, act: 0, actLocal: 0, intro: 1, introBurst: 0,
      altitude: 2350, lat: KL.lat, lon: KL.lon,
      hover: null, scanning: false, heroSatLabel: "", visitor: null,
      transitMode: "all", showcaseAnatomy: false,
      anatomy: 0, landmark: "klcc", explode: null, explodeLive: 0,
      activeBand: 3, anatomyOrbit: 0, cityReady: false,
      mouse: { set() {} },
    },
    update() {}, resize() {}, loadAssets: async () => {}, setReduced() {}, destroy() {},
  };
}

if (new URLSearchParams(location.search).has("debug")) {
  Object.assign(window, { __stage: stage, __gsap: gsap, __sfx: sfx });
}

/* ------------------------------------------------------------------ */
/* Text effects                                                         */
/* ------------------------------------------------------------------ */
const GLYPHS   = "ABCDEFGHJKLMNPRSTUVWXYZ0123456789<>/[]#%&*+=";
const waveEase = (t) => 1 - Math.cos(t * Math.PI * 1.5) * Math.pow(1 - t, 1.2);

function scramble(el, text, { duration = 0.9, delay = 0, glitch = false } = {}) {
  if (!el) return;
  if (reduced) { el.textContent = text; return; }
  const s = { t: 0 };
  let prevN = 0;
  gsap.to(s, {
    t: 1, duration, delay, ease: "none",
    onUpdate: () => {
      const n = Math.floor(s.t * text.length);
      if (n > prevN) {
        sfx.playLockTone((n - 1) / Math.max(1, text.replace(/ /g, "").length - 1));
        prevN = n;
      } else { sfx.playGlyphBeep(); }
      let out = "";
      for (let i = 0; i < text.length; i++)
        out += i < n || text[i] === " " ? text[i] : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      el.textContent = out;
    },
    onComplete: () => {
      el.textContent = text;
      if (glitch) el.parentElement.classList.add("is-glitch");
      if (text.replace(/ /g, "").length >= 5) sfx.playDecodeComplete();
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
        if (going || reduced) return;
        going = true;
        let n = 0;
        const id = setInterval(() => {
          n++;
          if (n > 7) { span.textContent = ch; clearInterval(id); going = false; }
          else { span.textContent = GLYPHS[(Math.random() * GLYPHS.length) | 0]; sfx.playGlyphBeep(); }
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
  const rest = () => { write("--glitch-split", "0"); write("--glitch-a-x", "0px"); write("--glitch-b-x", "0px"); };
  const frame = () => {
    raf = 0;
    if (!hovering || reduced) { rest(); return; }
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
    if (reduced) return;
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
let centers = [0, 0.25, 0.44, 0.60, 0.78, 1];
let maxScroll = 1;
const chapters = $$(".chapter");

function measure() {
  maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  centers = chapters.map((sec, i, all) => {
    if (i === 0) return 0;
    if (i === all.length - 1) return 1;
    const mid = sec.offsetTop + sec.offsetHeight / 2 - window.innerHeight / 2;
    return Math.min(1, Math.max(0, mid / maxScroll));
  });
}

const ALT_END = 68, ALT_SPAN = 2280;
let lastAlt = "";
function showAltitude(units) {
  const f = Math.min(1, Math.max(0, (units - ALT_END) / ALT_SPAN));
  const km = 0.38 + 408 * Math.pow(f, 1.65);
  const txt = km >= 10 ? Math.round(km).toString() : km.toFixed(1);
  if (txt !== lastAlt && hudAlt) { lastAlt = txt; hudAlt.textContent = txt; }
}

const fmtLat = (d) => `${Math.abs(d).toFixed(3).padStart(6, "0")}° ${d >= 0 ? "N" : "S"}`;
const fmtLon = (d) => `${Math.abs(d).toFixed(3).padStart(7, "0")}° ${d >= 0 ? "E" : "W"}`;
let lastHud = 0;
function showCoords(lat, lon) {
  const now = performance.now();
  if (now - lastHud < 100) return;
  lastHud = now;
  if (hudLat) hudLat.textContent = fmtLat(lat);
  if (hudLon) hudLon.textContent = fmtLon(lon);
}

/* ------------------------------------------------------------------ */
/* Lenis + Mirage-weighted GSAP ticker                                 */
/* ------------------------------------------------------------------ */
document.body.classList.add("is-locked");
let lenis = reduced ? null : new Lenis({ lerp: 0.085, wheelMultiplier: 0.88, smoothWheel: true });
if (lenis) { lenis.on("scroll", ScrollTrigger.update); lenis.stop(); }

mqRed.addEventListener?.("change", (e) => {
  reduced = e.matches;
  stage.setReduced?.(reduced);
  if (reduced && lenis) { lenis.destroy(); lenis = null; }
});

let smoothY = 0, prevY = 0;
let lastActSent = -1, lastBandSent = -1, lastExplodeSent = -1, eqTick = 0;

gsap.ticker.lagSmoothing(0);
gsap.ticker.add((time, deltaMs) => {
  const dt = Math.min(deltaMs / 1000, 0.05);
  if (lenis) lenis.raf(time * 1000);

  const scrollNow = lenis ? lenis.scroll : window.scrollY;
  if (!lenis && !reduced) smoothY += (scrollNow - smoothY) * (1 - Math.pow(0.0008, dt));
  else smoothY = scrollNow;

  const raw = Math.min(1, Math.max(0, smoothY / maxScroll));
  const progress = reduced
    ? centers.reduce((best, c) => (Math.abs(c - raw) < Math.abs(best - raw) ? c : best), centers[0])
    : raw;
  const velocity = reduced ? 0
    : (smoothY - prevY) / Math.max(deltaMs / 1000, 0.001) / 60 / Math.max(1, maxScroll / 5500);
  prevY = smoothY;

  stage.state.progress = progress;
  stage.state.velocity = velocity;

  if (hudBar) hudBar.style.transform = `scaleX(${progress.toFixed(4)})`;
  if (railDot) railDot.style.top = `${(progress * 100).toFixed(2)}%`;

  showAltitude(stage.state.altitude);
  showCoords(stage.state.lat, stage.state.lon);
  sfx.update(progress, velocity);
  stage.update(time, dt);

  // Live 4-bar Mirage FFT equalizer bars (30 fps)
  if (++eqTick % 2 === 0 && eqBars[0]) {
    sfx.getMeterBars(meterVals);
    for (let i = 0; i < 4; i++) {
      if (eqBars[i]) eqBars[i].style.transform = `scaleY(${meterVals[i].toFixed(2)})`;
    }
  }

  // Keep HUD Act index/name, Descent Rail & stage docks 100% locked to the 3D SceneManager's live act!
  const act = stage.state.act;
  if (act !== lastActSent) {
    const first = lastActSent === -1;
    lastActSent = act;
    const idxEl = $("#hud-index");
    if (idxEl) idxEl.textContent = `0${act}`;
    if (!first) {
      scramble($("#hud-name"), ACT_NAMES[act] || "Halcyon", { duration: 0.42 });
      sfx.playTick();
    }
    bridge.actions.setActiveAct?.(act);

    // Reset manual overrides cleanly when leaving their respective acts
    if (act !== 4 && stage.state.transitMode !== "all") {
      stage.state.transitMode = "all";
      bridge.actions.syncTransitMode?.("all");
    }
    if (act !== 5) {
      stage.state.explode = null;
    }
  }

  if (act === 5 && stage.state.showcaseAnatomy) {
    if (stage.state.activeBand !== lastBandSent) {
      lastBandSent = stage.state.activeBand;
      bridge.actions.setAnatBand?.(lastBandSent);
    }
    const exPct = Math.round(stage.state.explodeLive * 100);
    if (stage.state.explode === null && Math.abs(exPct - lastExplodeSent) >= 2) {
      lastExplodeSent = exPct;
      bridge.actions.setAnatExplode?.(stage.state.explodeLive);
    }
  }

  // Feed city hover OR satellite DataScan X-ray directly into the orbital reticle cursor
  const h = stage.state.hover;
  if (h) {
    const km = greatCircleKm(h.lat, h.lon, KL.lat, KL.lon);
    const sub = km < 20
      ? `${fmtLat(h.lat)}  ${fmtLon(h.lon)} · TARGET`
      : `${fmtLat(h.lat)}  ${fmtLon(h.lon)} · ${km.toLocaleString()} KM`;
    bridge.actions.setCursorProbe?.(h.name.toUpperCase(), sub, km < 20);
  } else if (stage.state.scanning) {
    bridge.actions.setCursorProbe?.(stage.state.heroSatLabel || "NASA ORBITAL", "X-RAY DATASCAN ACTIVE", false);
  } else {
    bridge.actions.setCursorProbe?.("", "", false);
  }
});

/* ------------------------------------------------------------------ */
/* Interactive Act Controls (Mobility Switcher + Showcase/Anatomy)     */
/* ------------------------------------------------------------------ */
bridge.actions.selectTransitMode = (mode) => {
  sfx.playTick();
  stage.state.transitMode = mode;
};
bridge.actions.setShowcaseAnatomy = (on) => {
  sfx.playTick();
  stage.state.showcaseAnatomy = on;
  if (on) {
    stage.state.explode = 0.72;
    bridge.actions.setAnatExplode?.(0.72);
  } else {
    stage.state.explode = null;
  }
};
bridge.actions.selectLandmark = (key) => {
  sfx.playTick();
  stage.state.landmark = key;
  stage.state.activeBand = 3;
};
bridge.actions.selectBand = (b) => {
  sfx.playTick();
  stage.state.activeBand = b;
  if (stage.state.explode === null) stage.state.explode = Math.max(0.55, stage.state.explodeLive);
};
bridge.actions.setExplodeManual = (val) => {
  stage.state.explode = val;
};

// Drag-to-orbit works across Act 05 (both National Panorama & Exploded Anatomy!)
let orbitDrag = false, orbitLastX = 0;
window.addEventListener("pointerdown", (e) => {
  if (stage.state.act !== 5) return;
  if (e.target.closest?.("button, a, input, .anat-dock, .mobility-dock, .hud, .rail")) return;
  orbitDrag = true;
  orbitLastX = e.clientX;
});
window.addEventListener("pointermove", (e) => {
  stage.state.mouse.set((e.clientX / window.innerWidth - 0.5) * 2, -(e.clientY / window.innerHeight - 0.5) * 2);
  stage.state.pointerActive = e.pointerType === "mouse";
  if (orbitDrag) {
    stage.state.anatomyOrbit += (e.clientX - orbitLastX) * 0.0065;
    orbitLastX = e.clientX;
  }
}, { passive: true });
window.addEventListener("pointerup", () => { orbitDrag = false; });
window.addEventListener("pointercancel", () => { orbitDrag = false; });
document.addEventListener("pointerout", (e) => {
  if (!e.relatedTarget) stage.state.pointerActive = false;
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
/* Text reveals & Descent Rail jump triggers                           */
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
        gsap.to(inner, { yPercent: 0, duration: 1.1, ease: waveEase, stagger: { each: 0.07 }, overwrite: true });
      },
      onLeaveBack: () => gsap.to(inner, { yPercent: 115, duration: 0.6, ease: "power3.in", stagger: 0.03, overwrite: true }),
    });
  });
}

const scrollToY = (y, dur = 2.0) => lenis ? lenis.scrollTo(y, { duration: dur }) : window.scrollTo({ top: y, behavior: "smooth" });
bridge.actions.scrollToTop = () => { sfx.playTick(); scrollToY(0, 2.4); };
bridge.actions.scrollToChapter = (idx) => {
  if (idx < 0 || idx >= ACT_JUMP_P.length) return;
  sfx.playTick();
  measure();
  scrollToY(ACT_JUMP_P[idx] * maxScroll, 1.85);
};
$("#again")?.addEventListener("click", () => { sfx.playTick(); scrollToY(0, 2.8); });

/* ------------------------------------------------------------------ */
/* Curtain & Mirage Entry Warp                                         */
/* ------------------------------------------------------------------ */
let curtainIsReady = false, fontsOk = false;
const bootLines = $$(".boot li");
const pace = { v: 0 };
gsap.to(pace, { v: 1, duration: reduced ? 0.01 : 2.4, ease: (t) => 1 - Math.pow(1 - t, 2.4) });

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
  setSound(true).then(() => sfx.playWarpEntry());
  for (const li of bootLines) li.classList.add("on");

  if (reduced) {
    document.body.classList.remove("is-locked");
    if (lenis) lenis.start();
    stage.state.intro = 1;
    revealHero();
    bridge.actions.setCurtainGone?.();
    return;
  }

  // Mirage-inspired entry: seam flare -> split reveal -> radial chromatic warp burst + satellite swoop-in
  const tl = gsap.timeline({ onComplete: () => bridge.actions.setCurtainGone?.() });
  tl.to(".curtain__ui", { autoAlpha: 0, duration: 0.28 }, 0);
  tl.to(seam, { scaleY: 7, duration: 0.48, ease: "power3.in" }, 0);
  tl.to(".half--t", { yPercent: -102, duration: 1.45, ease: "expo.inOut" }, 0.42);
  tl.to(".half--b", { yPercent: 102,  duration: 1.45, ease: "expo.inOut" }, 0.42);
  tl.to(".curtain .aurora-wrap", { autoAlpha: 0, duration: 0.9 }, 0.42);
  tl.to(seam, { autoAlpha: 0, duration: 0.9 }, 0.52);
  tl.add(() => {
    document.body.classList.remove("is-locked");
    if (lenis) lenis.start();
    $("#top").focus({ preventScroll: true });
  }, 0.6);

  tl.fromTo(stage.state, { introBurst: 0 }, { introBurst: 1, duration: 0.35, ease: "power2.out" }, 0.44);
  tl.to(stage.state, { introBurst: 0, duration: 1.55, ease: "expo.out" }, 0.79);
  tl.to(stage.state, { intro: 1, duration: 2.8, ease: "expo.out" }, 0.42);

  tl.add(revealHero, 1.35);
  tl.add(() => setTimeout(setupLetterHover, 1200), 1.35);
  tl.add(() => setTimeout(setupGlitch, 1300), 1.35);
};

stage.state.intro = reduced ? 1 : 0;
setupMagnet(document.getElementById("enter"));
