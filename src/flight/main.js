import "@fontsource-variable/anybody/standard.css";
import "./style.css";
import Lenis from "lenis";
import gsap from "gsap";
import { NAME } from "../brand.js";
import { createStage, ACTS } from "./stage.js";
import { createSound } from "./sound.js";
import { clamp01, lerp } from "./glsl.js";
import { LENGTH, toP, toScroll, cruise, GUIDE, pace, LEASH, chase } from "./ride.js";

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], body = document.body;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches, small = matchMedia("(max-width: 760px), (pointer: coarse)").matches, base = import.meta.env.BASE_URL;
const caps = $$(".cap").map((el) => ({ el, id: el.dataset.act, a: +el.dataset.in, b: +el.dataset.out, h: el.querySelector("[data-decode]"), text: el.querySelector("[data-decode]").textContent, on: false }));
const sound = createSound(base), mark = $("#mark"); mark.innerHTML = [...NAME].map((c) => `<i>${c}</i>`).join("");
history.scrollRestoration = "manual"; scrollTo(0, 0);

let stage;
try { stage = createStage($("#stage"), { base, small, reduced, quality: +new URLSearchParams(location.search).get("q") || 0 }); }
catch (e) { console.error(e); body.className = "is-plain"; }

if (stage) run();

async function run() {
  const inp = stage.input; const fit = () => { document.documentElement.style.setProperty("--H", `${innerHeight}px`); stage.resize(innerWidth, innerHeight); if (innerWidth !== wide) { wide = innerWidth; if (started && free && !rewinding && !reel) { if (performance.now() > pinTill) pin = p; pinTill = performance.now() + 700; } } }; let wide = innerWidth, pin = 0, pinTill = 0; /* turned: the page changes length, so hold the place in the flight until it has settled */ // --H: the height you can really see. On an iPhone 100vh also counts what is behind the toolbars
  let rewinding = false, started = false, heard = false, reel = null, p = 0, target = 0, last = performance.now(), free = false, act = ""; fit(); addEventListener("resize", fit);
  const lenis = reduced ? null : new Lenis({ lerp: 0.075, wheelMultiplier: 0.8, touchMultiplier: 1.3 }); lenis?.stop(); body.style.overflow = "hidden"; window.__lenis = lenis;
  body.style.height = `${Math.round(2050 * LENGTH)}vh`; const max = () => document.documentElement.scrollHeight - innerHeight, px_ = (to) => toScroll(to) * max(); window.__px = px_;
  let gliding = false, idle = 0, touched = performance.now(), fine = 0, wrote = -1, seen = 0, parked = false, off = 0, jump = false, hand = "", handAt = 0, was_ = 0, still = 0; const fly = (window.__fly = { x: 0, v: 0 }); const awake = () => { touched = performance.now(); };
  // the page may run ahead of her (a hard flick on a phone). `off` is the part of the scroll that was dropped; once the page is still it is moved to where she really is. Nothing on the page scrolls, so nobody sees it
  const sync = (x = fly.x) => { off = 0; if (Math.abs(scrollY - x * max()) > 0.5) { if (lenis) lenis.scrollTo(x * max(), { immediate: true, force: true }); else scrollTo(0, x * max()); } seen = was_ = fine = scrollY; wrote = -1; };
  function follow(dt, now) {
    const m = Math.max(1, max()), y = scrollY, d = Math.abs(y - was_), own = gliding || rewinding; still = d < 0.5 ? still + dt : 0; was_ = y;
    if (d > 0.5 && !own && !idle && (hand !== "touch" ? now - handAt > 900 : false) || (d > innerHeight * 0.8 && now - handAt > 400)) jump = true; // the scrollbar, or a link: go there, eased but not held back
    let to = (idle && wrote >= 0 && Math.abs(y - fine) < 2 ? fine : y - off) / m; const top = own || jump || !free ? Infinity : (pace(p) * innerHeight) / m;
    if (top < Infinity) { const lead = top * LEASH, over = to - fly.x; if (Math.abs(over) > lead) { const cut = over - Math.sign(over) * lead; off += cut * m; to -= cut; } if (off && still > 0.12 && !fingers) sync(to); }
    for (let n = Math.ceil(dt / 0.02), i = 0; i < n; i++) chase(fly, to, top === Infinity ? 1e6 : top, dt / n); if (Math.abs(to - fly.x) * m < 0.05) { fly.x = to; if (still > 0.1) jump = false; } return toP(fly.x);
  }
  const goto = (to, now) => { awake(); parked = false; if (off || jump) { jump = false; sync(); } if (lenis && !now) lenis.scrollTo(px_(to), { onStart: () => (gliding = true), onComplete: () => (gliding = false), duration: Math.min(9, 2.4 + Math.abs(to - p) * 14), easing: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2) }); else if (lenis) lenis.scrollTo(px_(to), { immediate: true, force: true }); else scrollTo(0, px_(to)); };
  // left alone, the flight carries on: the scroll moves by itself, slowly, and stops the moment you take over
  let fingers = 0; for (const k of ["wheel", "touchmove", "keydown"]) addEventListener(k, () => { awake(); parked = false; gliding = false; jump = false; hand = k === "touchmove" ? "touch" : k; handAt = touched; }, { passive: true }); addEventListener("keydown", (e) => { if (free && !rewinding && M.hidden && !e.target.closest?.("input") && (e.key === "Home" || e.key === "End")) { e.preventDefault(); goto(e.key === "End" ? 1 : 0); } }); addEventListener("touchstart", (e) => { fingers = e.touches.length; awake(); }, { passive: true }); for (const k of ["touchend", "touchcancel"]) addEventListener(k, (e) => { fingers = e.touches.length; awake(); }, { passive: true });
  function drift(dt, now) {
    const y = scrollY; if (Math.abs(y - seen) > 1.5 && Math.abs(y - wrote) > 1.5) { fine = y; touched = Math.max(touched, now - 500); } seen = y; // moved by something else: a wheel still gliding, or a dragged scrollbar
    const on = lenis && free && !gliding && !rewinding && !fingers && !parked && !off && !jump && !document.hidden && M.hidden && now - touched > 900; idle += ((on ? 1 : 0) - idle) * Math.min(1, dt * (on ? 0.9 : 6)); if (idle < 0.002) idle = 0; inp.idle = idle;
    if (!on || !idle) { wrote = -1; fine = y; return; } const at = toP(fine / Math.max(1, max())), v = cruise(at) * idle * (inp.hold ? 0.1 : 1); fine = Math.min(max(), px_(Math.min(1, at + v * dt))); wrote = fine; if (Math.abs(fine - y) >= 0.5) lenis.scrollTo(fine, { immediate: true });
  }

  // ---- ?shot: one frame at a time, for checking pictures without a graphics card
  if (new URLSearchParams(location.search).has("shot")) { await stage.load(() => {}); $("#intro").remove(); body.className = "is-flying"; gsap.set(mark.children, { opacity: 1 }); gsap.set(".mark", { "--fly": 0 });
    window.__stage = stage; window.__shot = (q, n = 3, set = {}) => { $("#year").value = set.year ?? clamp01((q - 0.745) / 0.055); $("#rods").value = set.rods ?? clamp01((q - 0.62) / 0.032); Object.assign(inp, { hover: null, fly: 1, blur: 0, warp: 0, hold: false, gate: 0, black: 0, rods: null, year: null, xray: false, xsnap: false }, set); const t = performance.now(); for (let i = 0; i < n; i++) stage.frame(q, 0.05); caps.forEach((c) => c.el.classList.toggle("on", q >= c.a && q <= c.b)); $("#end").classList.toggle("on", q > 0.984); body.classList.toggle("can-hold", stage.state.holdable); body.classList.toggle("can-xray", !!stage.state.xray); $("#xray-word").textContent = `See inside the ${stage.state.xray}`; $("#xray").setAttribute("aria-pressed", inp.xray); body.classList.toggle("is-light", stage.state.dawn > 0.5 && !stage.state.under); return Math.round((performance.now() - t) / n); }; return; }

  const end_ = () => $("#end");
  // ---- words
  const GL = "abcdefghijklmnopqrstuvwxyz0123456789/+"; const decode = (c) => { if (reduced) return; c.h.setAttribute("aria-label", c.text); const o = { k: 0 }; let n = 0; gsap.killTweensOf(c.h); gsap.to(o, { k: 1, duration: 0.9, ease: "power2.out", onUpdate() { const e = o.k * (c.text.length + 5); c.h.textContent = [...c.text].map((ch, i) => (ch === " " || i < e - 5 ? ch : i < e ? GL[(Math.random() * GL.length) | 0] : "\u00a0")).join(""); if (++n % 3 === 0) sound.decode(o.k); }, onComplete() { c.h.textContent = c.text; sound.settle(); } }); };

  const isHot = () => body.classList.contains("is-hot") || body.classList.contains("is-hot-bird") || !!inp.hover;
  // ---- hold: press anywhere on the storm. The hint rides beside the pointer (or sits low on a phone) until it has been used once
  const holdB = $("#hold"), word = $("#hold-word"), tip = { x: 0, y: 0, k: 0 }; let press = 0, heldAt = 0, sx = 0, sy = 0;
  const hold = (v) => { if (inp.hold === v || (v && !stage.state.holdable)) return; inp.hold = v; sound.hold(v); body.classList.toggle("is-holding", v); if (v) heldAt = performance.now(); else if (performance.now() - heldAt > 700) body.classList.add("knows-hold"); if (v || !body.classList.contains("knows-hold")) word.textContent = v ? "Let go" : "Hold to still the storm"; };
  const free_ = (e) => !e.target.closest?.("a,button,input,label,nav,#end");
  addEventListener("pointerdown", (e) => { if (!started || !e.isPrimary || e.button || !free_(e)) return; sx = e.clientX; sy = e.clientY; clearTimeout(press); press = setTimeout(() => hold(true), e.pointerType === "mouse" ? 120 : 240); });
  addEventListener("pointermove", (e) => { if (!inp.hold && e.pointerType !== "mouse" && Math.hypot(e.clientX - sx, e.clientY - sy) > 8) clearTimeout(press); }, { passive: true });
  ["pointerup", "pointercancel"].forEach((k) => addEventListener(k, () => { clearTimeout(press); hold(false); })); addEventListener("touchmove", (e) => { if (inp.hold && e.cancelable) e.preventDefault(); }, { passive: false }); // a finger that is holding does not scroll
  addEventListener("contextmenu", (e) => { if (inp.hold) e.preventDefault(); }); addEventListener("blur", () => { clearTimeout(press); hold(false); });
  const hint = (dt) => { const mouse = moved && document.activeElement !== holdB; holdB.classList.toggle("is-free", !!mouse); holdB.classList.toggle("is-away", !!over || !M.hidden); if (!mouse) { tip.k = 0; holdB.style.transform = ""; return; }
    const w = holdB.offsetWidth, x = (px * 0.5 + 0.5) * innerWidth, y = (0.5 - py * 0.5) * innerHeight, tx = x + 26 + w > innerWidth - 12 ? x - 18 - w : x + 26, ty = Math.min(innerHeight - 60, y + 14), k = tip.k ? 1 - Math.exp(-dt * 14) : 1; tip.k = 1; tip.x += (tx - tip.x) * k; tip.y += (ty - tip.y) * k; holdB.style.transform = `translate(${tip.x.toFixed(1)}px, ${tip.y.toFixed(1)}px)`; };
  // ---- x-ray: a switch, off to begin with. It is there at the train, the power station and the core, and stays as you left it between them
  const xb = $("#xray"), xw = $("#xray-word"); let place = "";
  const xray = (v) => { if (inp.xray === v) return; inp.xray = v; xb.setAttribute("aria-pressed", v); body.classList.toggle("is-xray", v); if (heard) sound.xray(v); };
  const xrayAt = (at) => { if (at === place) return; place = at; body.classList.toggle("can-xray", !!at); xb.inert = !at; if (at) xw.textContent = `See inside the ${at}`; };
  xb.addEventListener("click", () => xray(!inp.xray)); addEventListener("keydown", (e) => { if (e.key.toLowerCase() === "x" && !e.metaKey && !e.ctrlKey && !e.altKey && !e.repeat && place) xray(!inp.xray); });
  addEventListener("keydown", (e) => { if (e.key === "Escape") menu(false); if (e.code === "Space" && started && stage.state.holdable && !e.target.closest("a,input,nav") && (e.target === holdB || !e.target.closest("button"))) { e.preventDefault(); hold(true); } }); addEventListener("keyup", (e) => { if (e.code === "Space") hold(false); });

  // ---- pointer, panes, sliders, menu
  let px = 0, py = 0, moved = 0; addEventListener("pointermove", (e) => { px = (e.clientX / innerWidth) * 2 - 1; py = 1 - (e.clientY / innerHeight) * 2; if (e.pointerType === "mouse" && !reduced) { inp.mx = px; inp.my = py; } moved = e.pointerType === "mouse"; }, { passive: true });
  const strike = (i, v = 1) => { stage.strike(i, v); sound.gong(stage.GONGS[i], ((i % 4) - 1.5) / 2, 0.2 + 0.16 * v); };
  addEventListener("pointerdown", (e) => { if (!free || e.target.closest("a,button,input,label,nav,#end")) return; const m = stage.pick((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2); if (m?.gong !== undefined) { strike(m.gong); parked = true; } });
  addEventListener("keydown", (e) => { const i = "12345678".indexOf(e.key); if (e.key.length === 1 && i >= 0 && !e.repeat && !e.ctrlKey && !e.metaKey && act === "sound" && p > 0.916 && p < 0.945) { strike(i); setTimeout(() => (parked = true)); } });
  $$("[data-layer]").forEach((b) => b.addEventListener("click", () => { const v = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", v); sound.layer(b.dataset.layer, v); sound.click.toggle(v); }));
  [["#rods", "rods"], ["#year", "year"]].forEach(([q, k]) => { let n = -1; $(q).addEventListener("input", (e) => { inp[k] = +e.target.value; parked = true; const m = Math.round(inp[k] * 20); if (m !== n) { n = m; sound.click.notch(inp[k]); } }); });
  // every control answers the hand: a breath on hover, a press, a release
  const ctl = "a,button,input[type=range]"; let over = null; addEventListener("pointerover", (e) => { const t = e.pointerType === "mouse" && heard ? e.target.closest(ctl) : null; if (t && t !== over) sound.click.hover(); over = t; }); addEventListener("pointerdown", (e) => { if (started && e.target.closest(ctl) && !e.target.closest("#hold, #xray")) sound.click.down(); }); addEventListener("pointerup", (e) => { if (started && e.target.closest(ctl) && !e.target.closest("#hold, #xray")) sound.click.up(); });
  const M = $("#menu"), mb = $("#menu-btn"), menu = (v) => { if (M.hidden === !v) return; sound.click.open(v); M.hidden = !v; mb.setAttribute("aria-expanded", v); mb.textContent = v ? "Close" : "Skills"; body.classList.toggle("is-menu", v); hold(false); if (v) lenis?.stop(); else if (free) lenis?.start(); if (v) M.querySelector("button").focus(); }; mb.addEventListener("click", () => free && menu(M.hidden));
  M.addEventListener("click", (e) => { const b = e.target.closest("[data-go]"); if (b) { menu(false); goto(ACTS.find((a) => a.id === b.dataset.go).at); } });
  $(".mark").addEventListener("click", (e) => { e.preventDefault(); if (free) { menu(false); goto(0); } }); // fly again: time runs backwards, through every scene, up to orbit
  $("#replay").addEventListener("click", () => {
    if (rewinding) return; const land = () => { rewinding = inp.rewind = false; body.classList.remove("is-rewind"); act = ""; sound.rewind(false); sound.enter(); };
    if (reduced) { goto(0, true); p = target = 0; land(); return; }
    if (off || jump) { jump = false; sync(); } rewinding = inp.rewind = true; free = false; body.classList.add("is-rewind"); inp.year = inp.rods = null; sound.rewind(true); gsap.to(inp, { warp: 0.1, duration: 0.9, ease: "power2.in" });
    lenis.scrollTo(0, { duration: 8, lock: true, force: true, easing: (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2), onComplete: () => { gsap.killTweensOf(inp); gsap.to(inp, { warp: 0, duration: 1, ease: "expo.out" }); free = true; land(); } });
  });
  const hello = () => { stage.call(); sound.call(); }; $("#call").addEventListener("click", hello); // drag to walk round her. Let go and the view drifts back to where it was
  let grab = null, turned = 0; const E_ = end_(); E_.addEventListener("pointerdown", (e) => { if (!e.isPrimary || e.target.closest("a,button")) return; grab = { x: e.clientX, s: inp.spin }; turned = 0; gsap.killTweensOf(inp, "spin"); });
  addEventListener("pointermove", (e) => { if (!grab || !e.isPrimary) return; const d = e.clientX - grab.x; turned = Math.max(turned, Math.abs(d)); if (turned > 6) body.classList.add("is-turning"); inp.spin = Math.max(-1.7, Math.min(1.7, grab.s + (d / innerWidth) * 4)); }, { passive: true });
  ["pointerup", "pointercancel"].forEach((k) => addEventListener(k, () => { if (!grab) return; grab = null; body.classList.remove("is-turning"); gsap.to(inp, { spin: 0, duration: reduced ? 0.01 : 2.8, delay: 1.4, ease: "power2.inOut" }); }));
  E_.addEventListener("click", (e) => { if (turned > 6) return; if (e.target.id === "end" && stage.pick((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2)?.bird) hello(); });
  const sb = $("#sound"), bars = $$(".meter i"); sb.addEventListener("click", () => { sound.start(); sound.set(!sound.on); sb.setAttribute("aria-pressed", sound.on); });
  document.addEventListener("visibilitychange", () => sound.sleep(document.hidden));

  const altB = $("#alt b"), altU = $("#alt span"), end = $("#end"), tag = $("#tag"); let wdth = 100, busy = 0, tagN = "";
  function tick(now) {
    const dt = (now - last) / 1000; last = now; if (now < pinTill) { gliding = false; lenis?.resize(); goto(pin, true); awake(); } lenis?.raf(now); drift(Math.min(dt, 0.1), now); target = reduced ? toP(scrollY / Math.max(1, max())) : p; if (reduced) { const a = [0.03, 0.225, 0.306, 0.352, 0.4, 0.482, 0.545, 0.62, 0.668, 0.6899, 0.71, 0.79, 0.87, 0.926, 0.965, 1]; target = a.reduce((x, y) => (Math.abs(y - target) < Math.abs(x - target) ? y : x)); } { const was = p; const set = reel ? reel.p : now < pinTill && !reduced ? pin : -1; if (set >= 0) { p = set; fly.x = toScroll(p); fly.v = 0; off = 0; was_ = scrollY; } else p = reduced ? target : follow(Math.min(dt, 0.1), now); if (lenis && free && !gliding && !rewinding && !jump && was < GUIDE.from && p >= GUIDE.from && p < GUIDE.to - 0.004) { sync(); gliding = true; lenis.scrollTo(px_(GUIDE.to), { duration: GUIDE.secs, lock: true, force: true, easing: (t) => t * (1.35 - 0.35 * t), onComplete: () => { gliding = false; touched = performance.now() - 700; } }); } }
    if (reel) inp.warp = reel.warp; if (free) { const h = p > 0.83 && p < 0.96 ? stage.pick(moved ? px : 0, moved ? py : 0.15) : null; if (h?.model !== undefined && h.model !== inp.hover?.model && started && moved) sound.click.hover(); inp.hover = moved || h?.model !== undefined ? h : null; body.classList.toggle("is-hot", h?.gong !== undefined && moved && M.hidden); body.classList.toggle("is-hot-bird", moved && p > 0.984 && !!stage.pick(px, py)?.bird); }
    const s = stage.frame(p, dt); if (s.holdable) hint(dt); xrayAt(started && free && !rewinding ? s.xray : ""); if (inp.xray && p < 0.05 && started) xray(false); if (heard) { sound.follow(s, now / 1000); sound.hot(started && !rewinding && M.hidden && isHot()); }
    if (started) for (const c of caps) { const on = !rewinding && p >= c.a && p <= c.b; if (on !== c.on) { c.on = on; c.el.classList.toggle("on", on); c.el.inert = !on; if (on) { decode(c); if (act !== c.id) sound.arrive(c.id); act = c.id; } if (!on) { if (c.id === "reactor") inp.rods = null; if (c.id === "street") inp.year = null; } } }
    if (inp.year == null) $("#year").value = clamp01((p - 0.745) / 0.055); if (inp.rods == null) $("#rods").value = clamp01((p - 0.62) / 0.032);
    const hm = !M.hidden || !started || rewinding ? null : inp.hover?.model !== undefined ? inp.hover : stage.hero(); if ((hm?.name || "") !== tagN) { tagN = hm?.name || ""; if (hm) tag.textContent = tagN; tag.classList.toggle("on", !!hm); } if (hm) tag.style.transform = `translate(${((hm.x + 1) / 2) * innerWidth}px, ${((1 - hm.y) / 2) * innerHeight}px) translate(-50%, 64px)`;
    const a = s.altitude, km = a >= 1000; altB.textContent = km ? (a / 1000).toFixed(a > 10000 ? 0 : 1) : Math.round(a); altU.textContent = km ? "km" : "m"; wdth += (lerp(60, 150, clamp01(s.speed / 320)) - wdth) * 0.12; altB.style.fontVariationSettings = `"wdth" ${wdth.toFixed(1)}, "wght" 420`;
    if (++busy % 3 === 0) { const l = sound.on ? sound.level() : 0; bars.forEach((b, i) => { b.style.transform = `scaleY(${0.12 + Math.min(1, l * 2.4) * (0.45 + 0.55 * Math.abs(Math.sin(now / 170 + i * 1.7)))})`; }); }
    body.classList.toggle("can-hold", started && free && !!s.holdable); const fin = started && !rewinding && p > 0.984; if (fin !== end.classList.contains("on")) { end.classList.toggle("on", fin); body.classList.toggle("is-end", fin); end.setAttribute("aria-hidden", !fin); end.inert = !fin; if (fin) { sound.arrive("end"); setTimeout(() => end.classList.contains("on") && hello(), 1300); act = "end"; } }
    body.classList.toggle("is-light", s.dawn > 0.5 && !s.under);
    requestAnimationFrame(tick);
  }
  caps.forEach((c) => (c.el.inert = true)); end.inert = true;
  window.__stage = stage;

  // ---- the opening
  async function opening() {
    const bar = $(".bar"), tools = $("#tools"), lock = (v) => { bar.inert = tools.inert = v; }; lock(true); // until she flies, Enter is the only thing on the page that answers
    const next = () => new Promise(requestAnimationFrame), wait = (t) => new Promise((r) => setTimeout(r, t)), letters = [...mark.children], dial = $("#climb"), place = $("#climb-place");
    // loading is the climb: real heights, from the street up to the orbit she starts in, on an odometer
    const HEIGHTS = [[0, 0, "Street level"], [0.16, 452, "Petronas Twin Towers"], [0.32, 1620, "Storm clouds"], [0.54, 11000, "Passenger jets"], [0.76, 100000, "Edge of space"], [1, 408000, "Orbit"]];
    dial.innerHTML = [5, 4, 3, 2, 1, 0].map((n) => `<span class="reel${n === 2 ? " reel--gap" : ""}"><span>${"01234567890".replace(/./g, "<i>$&</i>")}</span></span>`).join(""); const reels = [...dial.children];
    const climb = { to: 0, k: 0, at: "" }; let done; const climbed = new Promise((r) => (done = r));
    const show = () => {
      const k = climb.k; let j = 1; while (j < HEIGHTS.length - 1 && k > HEIGHTS[j][0]) j++; const a = HEIGHTS[j - 1], b = HEIGHTS[j], m = lerp(a[1], b[1], ((k - a[0]) / (b[0] - a[0])) ** 1.6), name = k >= 1 ? b[2] : a[2];
      reels.forEach((r, i) => { const unit = 10 ** (5 - i), lower = (m % unit) / unit, v = (Math.floor(m / unit) % 10) + (i === 5 ? m % 1 : Math.max(0, (lower - 0.9) * 10)); r.firstChild.style.transform = `translateY(${(-v / 11) * 100}%)`; r.classList.toggle("is-lit", m >= unit || i === 5); });
      letters.forEach((l, i) => { const q = clamp01(k * (letters.length + 2) - i), e = clamp01(q / 3); l.style.fontVariationSettings = `"wdth" ${(50 + 80 * e * (2 - e)).toFixed(1)}, "wght" ${(260 + 260 * e).toFixed(0)}`; });
      if (name !== climb.at) { climb.at = name; place.textContent = name; if (!reduced) gsap.fromTo(place, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.35, ease: "power2.out" }); }
    };
    const rise = (_, ms) => { climb.k = Math.min(climb.to, climb.k + (Math.min(ms, 100) / 1000 / 2.8) * (reduced ? 3 : 1)); show(); if (climb.k >= 1) { gsap.ticker.remove(rise); done(); } };
    gsap.set(".mark", { "--fly": 0.84, "--big": small ? 1 : 1.8 }); show(); gsap.fromTo(letters, { opacity: 0 }, { opacity: 1, duration: 0.7, stagger: 0.05, ease: "power2.out" }); gsap.ticker.add(rise);
    try { await stage.load((k) => (climb.to = Math.max(climb.to, k * 0.7))); } catch (e) { console.error(e); gsap.ticker.remove(rise); letters.forEach((l) => (l.style.fontVariationSettings = "")); body.className = "is-plain"; lock(false); throw e; }
    sound.load(); requestAnimationFrame((t) => { last = t; tick(t); });
    // every scene once behind the lids, so every shader is ready and nothing stutters later
    inp.xray = inp.xsnap = true; const warm = [0.22, 0.262, 0.287, 0.3, 0.352, 0.5, 0.575, 0.668, 0.6875, 0.706, 0.785, 0.868, 0.905, 0.925, 1, 0]; for (const [i, q] of warm.entries()) { reel = { p: q, warp: 0.02 }; await next(); await next(); climb.to = 0.7 + (0.3 * (i + 1)) / warm.length; }
    inp.xray = inp.xsnap = false; await climbed; letters.forEach((l) => (l.style.fontVariationSettings = "")); await wait(reduced ? 0 : 450);

    // the first page: NASA's rain satellite glides in. The pointer sees through its hull, and there she is, folded up and waiting
    reel = { p: 0, warp: 0 }; Object.assign(inp, { gate: 1, fly: 1, arrive: reduced ? 1 : 0, near: 0, zoom: 0, birth: 0 }); const go = $("#go"), word = go.textContent, secs = (t) => (reduced ? 0 : t); body.classList.add("is-gate"); await next();
    const seat = () => { const H = innerHeight, y = $(".intro__gate").getBoundingClientRect().top - (small ? 34 : 52); return (y - 38) / (H / 2 - 38); }, seated = () => body.classList.contains("is-gate") && gsap.set(".mark", { "--fly": seat() }); addEventListener("resize", seated);
    gsap.to(".intro__load", { opacity: 0, duration: secs(0.35) }); gsap.to(".mark", { "--fly": seat(), "--big": 1, duration: secs(1.5), ease: "expo.inOut" }); gsap.to("#intro", { "--slit": 1, duration: secs(1.7), ease: "expo.inOut" }); gsap.to(inp, { arrive: 1, duration: secs(4.2), ease: "none" });
    gsap.fromTo([".intro__lab", ".intro__hint"], { opacity: 0, filter: "blur(12px)" }, { opacity: 1, filter: "blur(0px)", duration: secs(1.2), stagger: secs(0.25), delay: secs(1.1), ease: "expo.out" });
    // the button starts as a line of light, then opens and spells itself
    if (!reduced) { const L = "abcdefghijklmnopqrstuvwxyz"; gsap.fromTo(go, { opacity: 0, scaleX: 0, scaleY: 0.03 }, { opacity: 1, scaleX: 1, duration: 0.7, delay: 1.2, ease: "expo.inOut" }); gsap.to(go, { scaleY: 1, duration: 0.3, delay: 1.95, ease: "power3.out" }); const spell = { k: 0 }; go.style.width = `${go.offsetWidth}px`; go.setAttribute("aria-label", "Enter"); gsap.to(spell, { k: 1, duration: 0.9, delay: 1.95, ease: "none", onUpdate: () => { go.textContent = [...word].map((ch, i) => (!/[a-z]/i.test(ch) || spell.k * word.length > i ? ch : L[(Math.random() * 26) | 0])).join(""); }, onComplete: () => { go.textContent = word; go.style.width = ""; } }); }
    // leaning in: the camera comes closer and she stirs
    const near = (v) => body.classList.contains("is-gate") && !go.disabled && gsap.to(inp, { near: v, duration: secs(1.1), ease: "power2.out", overwrite: "auto" }); go.addEventListener("pointerenter", () => near(1)); go.addEventListener("pointerleave", () => near(0)); go.addEventListener("focus", () => go.matches(":focus-visible") && near(1)); go.disabled = false;
    await new Promise((r) => go.addEventListener("click", r, { once: true })); go.disabled = true; removeEventListener("resize", seated);

    // Enter: the sound starts, the camera goes in after her, into the dark of the satellite, and the shutter picks up from that dark
    heard = true; sound.start(); sound.release(); gsap.killTweensOf(".mark"); gsap.killTweensOf("#intro"); gsap.killTweensOf(inp); gsap.killTweensOf(go); gsap.to(".mark", { "--fly": 0, duration: secs(0.9), ease: "expo.inOut" }); gsap.to(go, { scaleY: 0.03, duration: secs(0.16), ease: "power3.in" }); gsap.to(go, { scaleX: 0, opacity: 0, duration: secs(0.3), delay: secs(0.16), ease: "power3.in" }); gsap.to([".intro__lab", ".intro__hint"], { opacity: 0, duration: secs(0.25) });
    let skip = false; const cutShort = (e) => { if (!e.target.closest?.(".bar")) skip = true; }; const arm = setTimeout(() => addEventListener("pointerdown", cutShort), 300);
    if (!reduced) {
      body.classList.replace("is-gate", "is-reel"); gsap.to(inp, { arrive: 1, duration: 0.5, ease: "power2.out" }); gsap.to(inp, { zoom: 1, duration: 2.1, ease: "power2.in" }); gsap.to(inp, { black: 1, duration: 0.75, delay: 1.35, ease: "power1.inOut" });
      for (const t0 = performance.now(); performance.now() - t0 < 2350 && !skip; ) await wait(30); gsap.killTweensOf(inp);
    }
    const black = (v, d) => gsap.to(inp, { black: v, duration: secs(d), ease: v ? "power2.in" : "power2.out", overwrite: "auto" }).then();
    const peeks = reduced ? [] : [[0.352, 330], [0.5, 300], [0.668, 270], [0.7085, 250], [0.785, 230], [0.868, 220], [0.925, 220], [0.99, 420]];
    for (const [i, [q, stay]] of peeks.entries()) {
      if (skip) break; sound.shutter(i); await black(1, 0.07); if (!i) { Object.assign(inp, { gate: 0, zoom: 0, birth: 0, near: 0, blur: 1 }); }
      gsap.killTweensOf(reel); reel = { p: q, warp: 0.25 }; gsap.set("#intro", { "--slit": 0.4 + 0.07 * i }); await next(); await next(); gsap.to(reel, { p: q + 0.002, warp: 0.05, duration: 0.5, ease: "power2.out" }); if (q > 0.98) { stage.call(); sound.call(); } await black(0, 0.12); for (let t = 0; t < stay && !skip; t += 30) await wait(30);
    }
    // the last blink stays dark. Then she is made: the camera backs out of the satellite while its light streams across and builds her, bill first, over Earth
    sound.shutter(peeks.length); await black(1, 0.09); gsap.killTweensOf(reel); reel = { p: 0, warp: 0 }; p = target = 0; Object.assign(inp, { warp: 0, blur: 0, near: 0, fly: 1, arrive: 1, zoom: reduced ? 0 : 1, gate: reduced ? 0 : 1, birth: reduced ? 0 : 0.001 }); body.classList.remove("is-gate"); gsap.set("#intro", { "--slit": 1 }); await next(); await next(); await wait(reduced ? 0 : 700);
    const intro = $("#intro"); sound.enter(); black(0, 1.3);
    if (!reduced) {
      skip = false; const make = gsap.timeline().to(inp, { zoom: 0, duration: 3.4, ease: "power2.inOut" }, 0).to(inp, { birth: 1, duration: 8, ease: "none" }, 0); let rung = false;
      while (make.progress() < 1) { await wait(30); if (skip) make.timeScale(4); if (!rung && inp.birth > 0.66) { rung = true; sound.form(); } }
    }
    // the hand-over: everything the opening added has faded to nothing by now, so letting go of it cannot be seen
    clearTimeout(arm); removeEventListener("pointerdown", cutShort); reel = null; Object.assign(inp, { gate: 0, zoom: 0, birth: 0 }); body.classList.remove("is-reel"); intro.remove(); lock(false); body.classList.remove("is-intro"); body.classList.add("is-flying"); started = true; touched = performance.now(); free = true; body.style.overflow = ""; lenis?.start();
  }
  opening().catch(() => {});
}
