import "./style.css";
import "./lab.css";
import * as THREE from "three";
import { gsap } from "gsap";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { sanitizeShader } from "./post.js";
import { fetchJSON, decodeLandmark, sampleSurface, LANDMARKS } from "./city.js";
import { buildWorldMask } from "./earth.js";
import { createAudio } from "./audio.js";
import { BG, CYAN, GOLD } from "./theme.js";

/*
 * Halcyon Cymatic Particle Lab v2:
 *   • Direct form-picker chips (12 forms including all 4 KL landmarks, KL Skyline, and Plexus Network)
 *   • GPU 8-band Explode mode (slices ANY particle sculpture vertically + radially apart in GLSL)
 *   • Interactive Cursor Scan Lens (repels & ignites particles in screen space inside a dashed reticle)
 *   • Audio-reactive cymatics (connects to the procedural Web Audio score's live FFT bands)
 */

const $ = (s) => document.querySelector(s);
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const small = Math.min(window.innerWidth, window.innerHeight) < 700;
const N = small ? 12000 : 30000;
{
  const t = document.createElement("canvas");
  if (!(t.getContext("webgl2") || t.getContext("webgl"))) $("#lab-status").textContent = "This page needs WebGL.";
}
const rnd = Math.random;
const TAU = Math.PI * 2;

const b64 = (str, Type) => {
  const bin = atob(str);
  const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return new Type(u.buffer);
};

/* ------------------------------------------------------------------ */
/* Procedural & real-mesh particle forms                              */
/* ------------------------------------------------------------------ */
const byHeight = (pos) => {
  const t = new Float32Array(N);
  for (let i = 0; i < N; i++) t[i] = THREE.MathUtils.smoothstep(pos[i * 3 + 1], -0.7, 0.9);
  return t;
};

function chladni(m, n) {
  const pos = new Float32Array(N * 3);
  let i = 0;
  for (let guard = 0; i < N && guard < N * 700; guard++) {
    const x = rnd() * 2 - 1, z = rnd() * 2 - 1;
    const f = Math.cos(n * Math.PI * x) * Math.cos(m * Math.PI * z) - Math.cos(m * Math.PI * x) * Math.cos(n * Math.PI * z);
    if (Math.abs(f) < 0.03) pos.set([x * 1.55, (rnd() - 0.5) * 0.05, z * 1.55], 3 * i++);
  }
  for (; i < N; i++) pos.set([(rnd() * 2 - 1) * 1.55, 0, (rnd() * 2 - 1) * 1.55], 3 * i);
  return { pos, tint: byHeight(pos) };
}

function sphere(r = 1) {
  const pos = new Float32Array(N * 3);
  const ga = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) {
    const y = 1 - ((i + 0.5) / N) * 2;
    const rad = Math.sqrt(1 - y * y);
    pos.set([Math.cos(ga * i) * rad * r, y * r, Math.sin(ga * i) * rad * r], 3 * i);
  }
  return { pos, tint: byHeight(pos) };
}

function earth(canvas) {
  const W = canvas.width, H = canvas.height;
  const px = canvas.getContext("2d").getImageData(0, 0, W, H).data;
  const pos = new Float32Array(N * 3);
  const tint = new Float32Array(N);
  let i = 0;
  for (let guard = 0; i < N && guard < N * 40; guard++) {
    const v = rnd() * 2 - 1, lon = rnd() * TAU - Math.PI, lat = Math.asin(v);
    const x = Math.min(W - 1, Math.floor(((lon + Math.PI) / TAU) * W));
    const y = Math.min(H - 1, Math.floor((0.5 - lat / Math.PI) * H));
    const o = (y * W + x) * 4;
    if (px[o] < 128) continue;
    const c = Math.cos(lat);
    pos.set([c * Math.sin(lon) * 1.02, Math.sin(lat) * 1.02, c * Math.cos(lon) * 1.02], 3 * i);
    tint[i++] = px[o + 1] > 128 ? 1 : 0;
  }
  for (; i < N; i++) pos.set([0, 0, 0], 3 * i);
  return { pos, tint };
}

function towers(klcc) {
  const P = b64(klcc.positions, Float32Array);
  const tris = [...b64(klcc.body, Uint16Array), ...b64(klcc.glass, Uint16Array)];
  const nT = tris.length / 3;
  const cum = new Float32Array(nT);
  let total = 0;
  for (let t = 0; t < nT; t++) {
    const a = tris[t * 3] * 3, b = tris[t * 3 + 1] * 3, c = tris[t * 3 + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2];
    const vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    total += 0.5 * Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
    cum[t] = total;
  }
  const s = 2.0 / 444.138;
  const pos = new Float32Array(N * 3);
  const tint = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const r = rnd() * total;
    let lo = 0, hi = nT - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (cum[mid] < r) lo = mid + 1; else hi = mid; }
    const a = tris[lo * 3] * 3, b = tris[lo * 3 + 1] * 3, c = tris[lo * 3 + 2] * 3;
    let u = rnd(), v = rnd();
    if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const w = 1 - u - v;
    const x = (P[a] * w + P[b] * u + P[c] * v + 3) * s;
    const y = (P[a + 1] * w + P[b + 1] * u + P[c + 1] * v) * s - 1.0;
    const z = (P[a + 2] * w + P[b + 2] * u + P[c + 2] * v + 9) * s;
    pos.set([x, y, z], 3 * i);
    tint[i] = y > 0.25 ? 1 : 0;
  }
  return { pos, tint };
}

function torusKnot() {
  const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const t = rnd() * TAU, r = 0.55 + 0.22 * Math.cos(3 * t), a = rnd() * TAU, rr = 0.07 * Math.sqrt(rnd());
    pos.set([r * Math.cos(2 * t) * 1.5 + rr * Math.cos(a), 0.45 * Math.sin(3 * t) * 1.4 + rr * Math.sin(a), r * Math.sin(2 * t) * 1.5 + rr * Math.cos(a + 1)], 3 * i);
  }
  return { pos, tint: byHeight(pos) };
}

function helix() {
  const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const t = (rnd() * 2 - 1) * Math.PI * 3, strand = rnd() < 0.72, ph = rnd() < 0.5 ? 0 : Math.PI;
    const n = () => (rnd() - 0.5) * 0.06;
    if (strand) pos.set([Math.cos(t + ph) * 0.62 + n(), t * 0.2 + n(), Math.sin(t + ph) * 0.62 + n()], 3 * i);
    else { const k = rnd() * 2 - 1; pos.set([Math.cos(t) * 0.62 * k + n(), t * 0.2 + n(), Math.sin(t) * 0.62 * k + n()], 3 * i); }
  }
  return { pos, tint: byHeight(pos) };
}

function wave() {
  const pos = new Float32Array(N * 3);
  let i = 0;
  for (let guard = 0; i < N && guard < N * 200; guard++) {
    const r = Math.sqrt(rnd()) * 1.6, a = rnd() * TAU;
    if (Math.cos(r * 15) < 0.82) continue;
    pos.set([Math.cos(a) * r, 0.28 * Math.cos(r * 6.5) + (rnd() - 0.5) * 0.03, Math.sin(a) * r], 3 * i++);
  }
  for (; i < N; i++) pos.set([0, 0, 0], 3 * i);
  return { pos, tint: byHeight(pos) };
}

/* Mirage / 7ymera.github.io 3D Plexus constellation sculpture (clustered star nodes + filaments) */
function plexusForm() {
  const M = 76;
  const nodes = new Float32Array(M * 3);
  for (let m = 0; m < M; m++) {
    let x, y, z;
    do { x = rnd() * 2 - 1; y = rnd() * 2 - 1; z = rnd() * 2 - 1; } while (x * x + y * y + z * z > 1);
    nodes[m * 3] = x * 1.35; nodes[m * 3 + 1] = y * 1.05; nodes[m * 3 + 2] = z * 1.35;
  }
  // Precompute neighbor pairs within radius 0.68 for filament edges
  const edges = [];
  for (let a = 0; a < M; a++) {
    for (let b = a + 1; b < M; b++) {
      const d = Math.hypot(nodes[a * 3] - nodes[b * 3], nodes[a * 3 + 1] - nodes[b * 3 + 1], nodes[a * 3 + 2] - nodes[b * 3 + 2]);
      if (d < 0.66) edges.push([a, b]);
    }
  }
  const pos = new Float32Array(N * 3);
  const tint = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    if (i < N * 0.48 || !edges.length) {
      const q = i % M;
      const g = () => (rnd() + rnd() + rnd() - 1.5) * 0.075;
      pos.set([nodes[q * 3] + g(), nodes[q * 3 + 1] + g(), nodes[q * 3 + 2] + g()], 3 * i);
      tint[i] = q % 6 === 0 ? 1 : 0;
    } else {
      const [a, b] = edges[i % edges.length];
      const t = rnd();
      pos.set([
        nodes[a * 3] + (nodes[b * 3] - nodes[a * 3]) * t,
        nodes[a * 3 + 1] + (nodes[b * 3 + 1] - nodes[a * 3 + 1]) * t,
        nodes[a * 3 + 2] + (nodes[b * 3 + 2] - nodes[a * 3 + 2]) * t,
      ], 3 * i);
      tint[i] = 0;
    }
  }
  return { pos, tint };
}

/* ------------------------------------------------------------------ */
/* Renderer, Audio, and GPU Shader (with Explode, Scan Lens & FFT)    */
/* ------------------------------------------------------------------ */
const sfx = createAudio();
const eqBars = [$("#leq-0"), $("#leq-1"), $("#leq-2"), $("#leq-3")];
const meterVals = [0.22, 0.22, 0.22, 0.22];
const audioBtn = $("#lab-audio");
audioBtn?.addEventListener("click", async () => {
  const on = await sfx.toggle();
  audioBtn.classList.toggle("is-on", on);
  audioBtn.setAttribute("aria-pressed", String(on));
});

const canvas = $("#stage");
canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); window.location.reload(); });
const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
renderer.setPixelRatio(dpr);
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.setClearColor(BG, 1);

const scene = new THREE.Scene();
scene.background = BG;
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 50);
const fitCamera = () => {
  const aspect = window.innerWidth / window.innerHeight;
  camera.position.set(0, aspect < 1 ? 3.2 : 2.2, aspect < 1 ? 7.0 : 4.7);
  camera.lookAt(0, 0, 0);
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
};
fitCamera();

const geo = new THREE.BufferGeometry();
const attrs = {
  aA: new THREE.BufferAttribute(new Float32Array(N * 3), 3),
  aB: new THREE.BufferAttribute(new Float32Array(N * 3), 3),
  aTA: new THREE.BufferAttribute(new Float32Array(N), 1),
  aTB: new THREE.BufferAttribute(new Float32Array(N), 1),
  aSeed: new THREE.BufferAttribute(Float32Array.from({ length: N }, rnd), 1),
};
geo.setAttribute("position", attrs.aA);
geo.setAttribute("aB", attrs.aB);
geo.setAttribute("aTA", attrs.aTA);
geo.setAttribute("aTB", attrs.aTB);
geo.setAttribute("aSeed", attrs.aSeed);

const material = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  uniforms: {
    uMix:     { value: 0 },
    uTime:    { value: 0 },
    uDpr:     { value: dpr },
    uSize:    { value: small ? 1.9 : 1.55 },
    uExplode: { value: 0 },
    uAudio:   { value: 0 },
    uPtr:     { value: new THREE.Vector2(-9, -9) },
    uPtrOn:   { value: 0 },
    uAspect:  { value: window.innerWidth / Math.max(1, window.innerHeight) },
    uCyan:    { value: CYAN },
    uGold:    { value: GOLD },
  },
  vertexShader: /* glsl */ `
    attribute vec3 aB;
    attribute float aTA;
    attribute float aTB;
    attribute float aSeed;
    uniform float uMix;
    uniform float uTime;
    uniform float uDpr;
    uniform float uSize;
    uniform float uExplode;
    uniform float uAudio;
    uniform vec2 uPtr;
    uniform float uPtrOn;
    uniform float uAspect;
    varying float vTint;
    varying float vGlow;
    varying float vScan;

    void main() {
      float m = clamp(uMix * 1.7 - aSeed * 0.7, 0.0, 1.0);
      m = m * m * (3.0 - 2.0 * m);
      float w = sin(m * 3.14159265);
      vec3 p = mix(position, aB, m);

      // 8-band GPU Explode (slices any sculpture vertically + radially like a watch teardown)
      if (uExplode > 0.001) {
        float band = floor(clamp((p.y + 1.05) / 2.1, 0.0, 0.999) * 8.0);
        p.y += (band - 3.5) * 0.19 * uExplode;
        float rad = 1.0 + 0.16 * uExplode * (mod(band, 2.0) > 0.5 ? 1.0 : -0.35);
        p.xz *= rad;
      }

      // Morph swirl + subtle cymatic audio vibration
      float vib = 0.006 + uAudio * 0.048;
      p += w * 0.38 * vec3(sin(aSeed * 40.0 + uTime * 2.0), cos(aSeed * 31.0 + uTime * 1.7), sin(aSeed * 27.0 - uTime * 2.2));
      p += vib * vec3(sin(uTime * 3.0 + aSeed * 60.0), cos(uTime * 3.4 + aSeed * 50.0), sin(uTime * 2.7 + aSeed * 70.0));

      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      vec4 clip = projectionMatrix * mv;

      // Interactive Cursor Scan Lens (screen-space magnetic push + glow boost)
      float scan = 0.0;
      if (uPtrOn > 0.5 && clip.w > 0.01) {
        vec2 ndc = clip.xy / clip.w;
        vec2 diff = ndc - uPtr;
        diff.x *= uAspect;
        float dist = length(diff);
        float R = 0.24;
        if (dist < R) {
          float f = 1.0 - dist / R;
          scan = f;
          vec2 dir = diff / max(dist, 0.002);
          dir.x /= uAspect;
          clip.xy += dir * f * f * 0.095 * clip.w;
        }
      }

      vTint = mix(aTA, aTB, m);
      vScan = scan;
      vGlow = 0.26 + 0.55 * w + 0.22 * aSeed + uAudio * 0.28 + scan * 0.85;
      gl_PointSize = uSize * uDpr * (1.0 + w * 0.8 + scan * 1.15 + uAudio * 0.35) * (5.0 / -mv.z);
      gl_Position = clip;
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec3 uCyan;
    uniform vec3 uGold;
    varying float vTint;
    varying float vGlow;
    varying float vScan;
    void main() {
      float d = length(gl_PointCoord - 0.5);
      float a = 1.0 - smoothstep(0.0, 0.5, d);
      vec3 base = mix(uCyan, uGold, vTint);
      vec3 col = mix(base, vec3(0.95, 0.98, 1.0), vScan * 0.72);
      gl_FragColor = vec4(col * vGlow * a * a, 1.0);
    }
  `,
});

const points = new THREE.Points(geo, material);
points.frustumCulled = false;
const group = new THREE.Group();
group.add(points);
scene.add(group);

const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(window.innerWidth * dpr, window.innerHeight * dpr, { type: THREE.HalfFloatType, samples: 0 }));
composer.setPixelRatio(dpr);
composer.setSize(window.innerWidth, window.innerHeight);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new ShaderPass(sanitizeShader(1.6)));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(Math.round(window.innerWidth * 0.75), Math.round(window.innerHeight * 0.75)), 0.7, 0.3, 0.32));
composer.addPass(new OutputPass());

/* ------------------------------------------------------------------ */
/* Morphing & UI Chips                                                 */
/* ------------------------------------------------------------------ */
const GLYPHS = "ABCDEFGHJKLMNPRSTUVWXYZ0123456789<>/[]#%&*+=";
function scramble(el, text, duration = 0.5) {
  if (reduced) { el.textContent = text; return; }
  const s = { t: 0 };
  gsap.to(s, {
    t: 1, duration, ease: "none",
    onUpdate: () => {
      const n = Math.floor(s.t * text.length);
      let out = "";
      for (let i = 0; i < text.length; i++) out += i < n || text[i] === " " ? text[i] : GLYPHS[(rnd() * GLYPHS.length) | 0];
      el.textContent = out;
    },
    onComplete: () => (el.textContent = text),
  });
}

let forms = [];
let cur = 0;
let busy = false;
let autoMode = !reduced;
let userActive = 0;
let explodeGoal = 0;
let explodeNow = 0;

function renderChips() {
  const host = $("#lab-chips");
  if (!host) return;
  host.innerHTML = "";
  forms.forEach((f, idx) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "lab__chip";
    b.textContent = f.name;
    b.setAttribute("aria-pressed", String(idx === cur));
    b.addEventListener("click", () => {
      sfx.playTick();
      userActive = performance.now();
      autoMode = false;
      syncAutoBtn();
      morphTo(idx);
    });
    host.appendChild(b);
  });
}

function syncChips() {
  document.querySelectorAll(".lab__chip").forEach((b, i) => b.setAttribute("aria-pressed", String(i === cur)));
}

function setForm(attrA, attrT, f) {
  attrA.array.set(f.pos); attrA.needsUpdate = true;
  attrT.array.set(f.tint); attrT.needsUpdate = true;
}

function morphTo(k) {
  if (busy || !forms.length || k === cur) return;
  busy = true;
  setForm(attrs.aB, attrs.aTB, forms[k]);
  scramble($("#lab-name"), forms[k].name, 0.55);
  $("#lab-status").textContent = forms[k].name;
  $("#lab-i").textContent = String(k + 1).padStart(2, "0");
  cur = k;
  syncChips();
  gsap.to(material.uniforms.uMix, {
    value: 1, duration: reduced ? 0.01 : 2.3, ease: "power2.inOut",
    onComplete: () => {
      attrs.aA.array.set(attrs.aB.array); attrs.aA.needsUpdate = true;
      attrs.aTA.array.set(attrs.aTB.array); attrs.aTA.needsUpdate = true;
      material.uniforms.uMix.value = 0;
      busy = false;
    },
  });
}
const next = () => morphTo((cur + 1) % forms.length);

const explodeBtn = $("#lab-explode");
explodeBtn?.addEventListener("click", () => {
  sfx.playTick();
  explodeGoal = explodeGoal > 0.5 ? 0 : 1;
  explodeBtn.setAttribute("aria-pressed", String(explodeGoal > 0.5));
  explodeBtn.querySelector("b").textContent = explodeGoal > 0.5 ? "On" : "Off";
});

const autoBtn = $("#lab-auto");
function syncAutoBtn() {
  if (!autoBtn) return;
  autoBtn.setAttribute("aria-pressed", String(autoMode));
  autoBtn.querySelector("b").textContent = autoMode ? "On" : "Off";
}
autoBtn?.addEventListener("click", () => {
  sfx.playTick();
  autoMode = !autoMode;
  syncAutoBtn();
});
syncAutoBtn();

async function boot() {
  const base = `${import.meta.env.BASE_URL}models/`;
  const pause = () => new Promise((r) => setTimeout(r, 16));

  const first = [
    { name: "Chladni plate", ...chladni(3, 5) },
    { name: "Sphere", ...sphere() },
    { name: "Plexus network", ...plexusForm() },
  ];
  forms = first;
  setForm(attrs.aA, attrs.aTA, forms[0]);
  setForm(attrs.aB, attrs.aTB, forms[0]);
  $("#next").disabled = false;
  renderChips();

  const get = (f) => fetchJSON(`${base}${f}`, () => {}).catch(() => null);
  const [topo, klcc, menara, merdeka, exchange] = await Promise.all([
    get("countries-50m.json"), get("klcc.json"), get("menara_kl.json"), get("merdeka118.json"), get("exchange106.json"),
  ]);
  const rest = [];
  await pause();
  if (topo) { rest.push({ name: "Earth", ...earth(buildWorldMask(topo)) }); await pause(); }
  if (klcc) { rest.push({ name: "Petronas Towers", ...towers(klcc) }); await pause(); }

  const lone = (json, name, tall) => {
    if (!json) return;
    const raw = decodeLandmark(json);
    rest.push({ name, ...sampleSurface([{ raw, x: 0, z: 0, ry: 0 }], N, { scale: tall / raw.height, base: -1.05 }) });
  };
  lone(menara, "Menara KL", 2.1); await pause();
  lone(merdeka, "Merdeka 118", 2.3); await pause();
  lone(exchange, "Exchange 106", 2.1); await pause();

  const placed = [["klcc", klcc], ["menara", menara], ["merdeka", merdeka], ["exchange", exchange]]
    .filter(([, j]) => j)
    .map(([k, j]) => ({ raw: decodeLandmark(j), ...LANDMARKS[k] }));
  if (placed.length > 1) {
    rest.push({ name: "KL skyline", ...sampleSurface(placed, N, { scale: 0.0042, centre: [-100, -150], base: -1.1 }) });
    await pause();
  }
  rest.push({ name: "Torus knot", ...torusKnot() }); await pause();
  rest.push({ name: "Double helix", ...helix() }); await pause();
  rest.push({ name: "Standing wave", ...wave() });

  forms = [...first, ...rest];
  renderChips();
  $("#lab-status").classList.add("is-ready");
  $("#lab-status").textContent = "";
}

$("#next").addEventListener("click", () => { sfx.playTick(); userActive = performance.now(); next(); });
window.addEventListener("keydown", (e) => {
  if ((e.code === "Space" || e.code === "ArrowRight") && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault(); userActive = performance.now(); next();
  }
});
if (!reduced) setInterval(() => autoMode && performance.now() - userActive > 6500 && next(), 5200);

/* ------------------------------------------------------------------ */
/* Drag to turn + Interactive Cursor Scan Lens + Loop                 */
/* ------------------------------------------------------------------ */
const lensEl = $("#lab-lens");
let dragging = false, lastX = 0, lastY = 0, vy = 0, eqTick = 0;

canvas.addEventListener("pointerdown", (e) => {
  dragging = true; lastX = e.clientX; lastY = e.clientY;
  userActive = performance.now();
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener("pointermove", (e) => {
  if (e.pointerType === "mouse" && !reduced) {
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = -(e.clientY / window.innerHeight) * 2 + 1;
    material.uniforms.uPtr.value.set(nx, ny);
    material.uniforms.uPtrOn.value = 1;
    if (lensEl) {
      lensEl.classList.add("is-on");
      lensEl.style.transform = `translate3d(${e.clientX}px,${e.clientY}px,0)`;
    }
  }
  if (!dragging) return;
  vy += (e.clientX - lastX) * 0.0016;
  group.rotation.x = THREE.MathUtils.clamp(group.rotation.x + (e.clientY - lastY) * 0.004, -0.9, 0.9);
  lastX = e.clientX; lastY = e.clientY;
});
canvas.addEventListener("pointerleave", () => {
  material.uniforms.uPtrOn.value = 0;
  lensEl?.classList.remove("is-on");
});
const endDrag = () => (dragging = false);
canvas.addEventListener("pointerup", endDrag);
canvas.addEventListener("pointercancel", endDrag);

window.addEventListener("resize", () => {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  composer.setSize(window.innerWidth, window.innerHeight);
  material.uniforms.uAspect.value = window.innerWidth / Math.max(1, window.innerHeight);
  fitCamera();
});

gsap.ticker.add((time, deltaMs) => {
  const dt = Math.min(deltaMs / 1000, 0.05);
  material.uniforms.uTime.value = reduced ? 0 : time;

  explodeNow += (explodeGoal - explodeNow) * (reduced ? 1 : Math.min(1, dt * 4.5));
  material.uniforms.uExplode.value = explodeNow;

  // Audio-reactive FFT energy -> cymatic vibration + HUD meter bars
  if (++eqTick % 2 === 0) {
    sfx.getMeterBars(meterVals);
    for (let i = 0; i < 4; i++) {
      if (eqBars[i]) eqBars[i].style.transform = `scaleY(${meterVals[i].toFixed(2)})`;
    }
    const energy = sfx.isOn() ? (meterVals[0] + meterVals[1] + meterVals[2] + meterVals[3]) * 0.25 - 0.22 : 0;
    material.uniforms.uAudio.value += (Math.max(0, energy) - material.uniforms.uAudio.value) * 0.22;
  }

  group.rotation.y += vy + (reduced ? 0 : dt * 0.16);
  vy *= Math.exp(-dt * 3);
  composer.render();
});

if (new URLSearchParams(location.search).has("debug")) {
  window.__lab = { go: (k) => ((userActive = performance.now()), morphTo(k)), count: () => forms.length, gsap, composer, points };
}
boot().catch((err) => {
  console.warn("The lab could not finish loading.", err);
  $("#lab-status").textContent = "Some forms could not load.";
});
