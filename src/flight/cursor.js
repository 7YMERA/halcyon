import "./bill.css";

/* The pointer: one flat dot. It leans into a fast move, lays a soft tint over whatever button it is on, turns orange over anything in the scene you can touch,
   becomes a bar over reading text, and gives a small squeeze on a click. Mouse only, and off for reduced motion. */
const CTL = "a[href], button:not(:disabled), label.dial", TEXT = "p, li, figcaption, blockquote, time", clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function createCursor({ hot, reduced }) {
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches || reduced) return { update() {} };
  const root = document.documentElement, dot = document.createElement("i"), pad = document.createElement("i"); dot.id = "bill"; dot.className = "dot"; pad.className = "pad"; for (const e of [pad, dot]) { e.setAttribute("aria-hidden", "true"); document.body.append(e); }
  const S = { w: 12, h: 12, a: 0, x: 0, y: 0, k: 0, bx: 0, by: 0, bw: 0, bh: 0 }; let tx = 0, ty = 0, shown = false, down = false, mode = "free", el = null, line = 24;
  const show = (v) => { shown = v; root.classList.toggle("has-bill", v); dot.classList.toggle("on", v); };
  const read = (t) => {
    el = null; mode = "free"; if (!t?.closest) return; if (t.closest("input[type=range]")) { mode = "slide"; return; }
    const c = t.closest(CTL); if (c && !c.querySelector("input")) { const b = c.getBoundingClientRect(); if (b.width < innerWidth * 0.6 && b.height < innerHeight * 0.4) { el = c; mode = "over"; return; } }
    const p = t.closest(TEXT); if (p && !p.closest("#end, .cap, #intro, nav") && getComputedStyle(p).userSelect !== "none") { mode = "text"; line = clamp(parseFloat(getComputedStyle(p).lineHeight) || 24, 18, 40); }
  };
  addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") { if (shown) show(false); return; } tx = e.clientX; ty = e.clientY; if (!shown) { S.x = tx; S.y = ty; show(true); } }, { passive: true });
  document.addEventListener("pointerover", (e) => { if (e.pointerType === "mouse") read(e.target); }, { passive: true });
  document.addEventListener("pointerleave", () => show(false));
  addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") down = true; }, { passive: true });
  for (const k of ["pointerup", "pointercancel", "blur"]) addEventListener(k, () => { down = false; if (k === "blur") show(false); });

  return { update(dt) {
    if (!shown) return; dt = Math.min(dt, 0.05); if (el && !el.isConnected) { el = null; mode = "free"; } const f = 1 - Math.exp(-dt * 20), warm = mode === "slide" || (mode === "free" && hot());
    const vx = (tx - S.x) / dt, vy = (ty - S.y) / dt; S.x = tx; S.y = ty; const sp = Math.hypot(vx, vy), pull = mode === "free" ? clamp(sp / 3200, 0, 1) : 0; if (sp > 60) S.a = Math.atan2(vy, vx); else if (mode === "text") S.a = 0;
    let w = 12, h = 12; if (mode === "text") { w = 3; h = line; S.a = 0; } else if (warm) w = h = 26; else if (mode === "over") w = h = 7; if (down) { w *= 0.65; h *= 0.65; }
    S.w += (w * (1 + pull * 0.9) - S.w) * f; S.h += (h * (1 - pull * 0.3) - S.h) * f;
    dot.style.width = `${S.w.toFixed(1)}px`; dot.style.height = `${S.h.toFixed(1)}px`; dot.style.transform = `translate(${tx}px,${ty}px) translate(-50%,-50%) rotate(${S.a.toFixed(3)}rad)`; dot.classList.toggle("is-warm", warm);
    const b = mode === "over" ? el.getBoundingClientRect() : null, on = b && b.width; if (on) { const n = { bx: b.x - 10, by: b.y - (b.height < 40 ? 3 : 0), bw: b.width + 20, bh: b.height + (b.height < 40 ? 6 : 0) }, g = S.k < 0.05 ? 1 : f; for (const k in n) S[k] += (n[k] - S[k]) * g; }
    S.k += ((on ? 1 : 0) - S.k) * f; pad.style.opacity = (S.k * (down ? 0.28 : 0.16)).toFixed(3); pad.style.width = `${S.bw.toFixed(1)}px`; pad.style.height = `${S.bh.toFixed(1)}px`; pad.style.transform = `translate(${S.bx.toFixed(1)}px,${S.by.toFixed(1)}px)`;
  } };
}
