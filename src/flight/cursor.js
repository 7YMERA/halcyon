import "./bill.css";

/* The pointer is a drop of water, the same water as the storm. It bends the scene behind it (the bending is in post.js), stretches when it is thrown about,
   wraps itself round a button, swells and glows over anything in the scene you can touch, and splashes on a click.
   The bright bead inside is the true pointer: it never lags. Mouse only, and off for reduced motion. */
const CTL = "a[href], button:not(:disabled), label.dial", TEXT = "p, li, figcaption, blockquote, time", clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function createCursor({ hot, reduced, lens }) {
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches || reduced) return { update() {} };
  const root = document.documentElement, make = (cls, to = document.body) => { const e = document.createElement("i"); e.className = cls; e.setAttribute("aria-hidden", "true"); to.append(e); return e; };
  const drop = make("drop"), glint = make("drop__glint", drop), beads = [make("drop__bead"), make("drop__bead")], dot = make("drop__dot"); drop.id = "bill";
  const all = [drop, dot, ...beads], S = { x: 0, y: 0, w: 30, h: 30, r: 15, a: 0, k: 1 }, V = { x: 0, y: 0, w: 0, h: 0, r: 0, k: 0 }, B = [{ x: 0, y: 0 }, { x: 0, y: 0 }];
  let tx = 0, ty = 0, shown = false, down = false, mode = "free", el = null, line = 24;

  const show = (v) => { shown = v; root.classList.toggle("has-bill", v); all.forEach((e) => e.classList.toggle("on", v)); if (!v) lens?.(0, 0, 1, 1, 0, 0); };
  const read = (t) => {
    el = null; mode = "free"; if (!t?.closest) return;
    if (t.closest("input[type=range]")) { mode = "slide"; return; }
    const c = t.closest(CTL); if (c && !c.querySelector("input")) { const b = c.getBoundingClientRect(); if (b.width < innerWidth * 0.6 && b.height < innerHeight * 0.4) { el = c; mode = "wrap"; return; } }
    const p = t.closest(TEXT); if (p && !p.closest("#end, .cap, #intro, nav")) { const s = getComputedStyle(p); if (s.userSelect !== "none") { mode = "text"; line = clamp(parseFloat(s.lineHeight) || 24, 18, 40); } }
  };
  const spring = (key, to, dt, k = 320, c = 26) => { V[key] += (k * (to - S[key]) - c * V[key]) * dt; S[key] += V[key] * dt; };

  const splash = (x, y) => { // a ring on the water and a few drops thrown up out of it
    if (document.querySelectorAll(".splash").length > 3) return; const s = make("splash"); s.style.transform = `translate(${x}px,${y}px)`; s.classList.toggle("is-warm", drop.classList.contains("is-warm")); make("splash__ring", s);
    for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283 + Math.random() * 0.6, d = 26 + Math.random() * 26, q = make("splash__drop", s), z = 3 + Math.random() * 4; q.style.width = q.style.height = `${z}px`; q.animate([{ transform: "translate(-50%,-50%) scale(1)", opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d * 0.7}px),calc(-50% + ${Math.sin(a) * d * 0.7 - 16}px)) scale(.9)`, opacity: 1, offset: 0.45 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px),calc(-50% + ${Math.sin(a) * d + 14}px)) scale(.2)`, opacity: 0 }], { duration: 420 + Math.random() * 160, easing: "cubic-bezier(.2,.7,.5,1)", fill: "forwards" }); }
    setTimeout(() => s.remove(), 700);
  };

  addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") { if (shown) show(false); return; } tx = e.clientX; ty = e.clientY; if (!shown) { S.x = tx; S.y = ty; V.x = V.y = 0; B.forEach((b) => { b.x = tx; b.y = ty; }); show(true); } }, { passive: true });
  document.addEventListener("pointerover", (e) => { if (e.pointerType === "mouse") read(e.target); }, { passive: true });
  document.addEventListener("pointerleave", () => show(false));
  addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") return; down = true; splash(e.clientX, e.clientY); }, { passive: true });
  for (const k of ["pointerup", "pointercancel", "blur"]) addEventListener(k, () => { down = false; if (k === "blur") show(false); });

  return { update(dt) {
    if (!shown) return; dt = Math.min(dt, 0.05); if (el && !el.isConnected) { el = null; mode = "free"; }
    const warm = mode === "slide" || (mode === "free" && hot()), box = mode === "wrap" ? el.getBoundingClientRect() : null; if (box && !box.width) { mode = "free"; return; }
    let gx = tx, gy = ty, w = 30, h = 30, r = 15;
    if (box) { gx = box.x + box.width / 2 + (tx - box.x - box.width / 2) * 0.08; gy = box.y + box.height / 2 + (ty - box.y - box.height / 2) * 0.12; w = box.width + 22; h = box.height + (box.height < 40 ? 8 : 18); r = Math.min(h / 2, 16); }
    else if (mode === "slide") { w = 46; h = 32; r = 16; } else if (mode === "text") { w = 5; h = line; r = 2.5; } else if (warm) w = h = 58, r = 29;
    if (down) { const s = box ? 0.96 : 0.76; w *= s; h *= s; }
    const n = Math.ceil(dt / 0.008), st = dt / n; for (let i = 0; i < n; i++) { spring("x", gx, st, 620, 38); spring("y", gy, st, 620, 38); spring("w", w, st); spring("h", h, st); spring("r", r, st); spring("k", mode === "free" ? 1 : 0, st, 260, 30); }
    const sp = Math.hypot(V.x, V.y), free = mode === "free", pull = free ? clamp(sp / 1500, 0, 1) : 0, sx = 1 + pull * 0.75, sy = 1 / Math.sqrt(sx); if (sp > 40 && free) S.a = Math.atan2(V.y, V.x); else if (!free) S.a = 0;
    const W = Math.max(2, S.w), H = Math.max(2, S.h), k = clamp(S.k, 0, 1);
    drop.style.width = `${W.toFixed(1)}px`; drop.style.height = `${H.toFixed(1)}px`; drop.style.borderRadius = `${clamp(S.r, 1, 60).toFixed(1)}px`; drop.style.transform = `translate(${S.x.toFixed(2)}px,${S.y.toFixed(2)}px) translate(-50%,-50%) rotate(${S.a.toFixed(3)}rad) scale(${sx.toFixed(3)},${sy.toFixed(3)})`;
    glint.style.opacity = k.toFixed(2); glint.style.transform = `rotate(${(-S.a).toFixed(3)}rad) translate(${(-W * 0.2).toFixed(1)}px,${(-H * 0.24).toFixed(1)}px) rotate(-38deg)`;
    dot.style.transform = `translate(${tx}px,${ty}px)`; drop.classList.toggle("is-warm", warm); dot.classList.toggle("is-warm", warm); drop.classList.toggle("is-wrap", !!box); dot.classList.toggle("is-off", mode === "text");
    B.forEach((b, i) => { const p = i ? B[0] : S, f = 1 - Math.exp(-dt * (i ? 13 : 17)); b.x += (p.x - b.x) * f; b.y += (p.y - b.y) * f; const d = Math.hypot(b.x - S.x, b.y - S.y), o = free ? clamp((d - 14) / 22, 0, 1) : 0; beads[i].style.opacity = o.toFixed(2); beads[i].style.transform = `translate(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px) translate(-50%,-50%) scale(${(0.4 + 0.6 * o).toFixed(2)})`; });
    lens?.(S.x / innerWidth, 1 - S.y / innerHeight, (W * sx) / 2 / innerHeight, (H * sy) / 2 / innerHeight, -S.a, k);
  } };
}
