# Motion Study — aimirah.me (strdst7/aimirah.me)

Studied for technique only. Source is GPL-3.0 — no code copied here.
Live reference: https://aimirah.me

---

## 1. Custom Cursor — dot + elastic trailing ring

**Concept**
Two elements layered: a small dot (6px, `border-radius: 50%`) that teleports to the pointer
instantly, and a larger ring (36px, `border: 1px`) that lerps behind it at ~16% per frame.
The lag between dot and ring is the whole effect — it reads as physical weight.

**Key details**
- Ring uses `mix-blend-mode: difference` so it inverts whatever is under it — stays visible
  on both light and dark backgrounds without changing colour.
- Ring scales up on hover of interactive elements (1× → 1.9×) and larger still (2.6×) when
  a `[data-cursor]` attribute is present, optionally showing a text label inside.
- The loop runs in a single `requestAnimationFrame`, paused while the tab is hidden.
- Only activates on `(hover: hover) and (pointer: fine)` — touch devices get nothing.

**Halcyon opportunity**
Halcyon's `#probe` div already follows the pointer. Extend it: add a trailing ring behind the
existing dot, scale it on city hover, show the city name as the label. The probe tooltip can
become the cursor label instead of a floating box.

---

## 2. Starfield — depth parallax layers + shooting comets

**Concept**
Canvas 2D. Each star has a `depth` value (0–1). On mouse move the star offsets by
`mouse.x * 14 * depth` — shallow stars barely move, deep ones shift noticeably. This gives
the flat canvas a sense of volume without any 3D maths.

Comets spawn every 4.5–10 seconds at the top edge, drift bottom-left, draw a gradient trail
(white → transparent over 22 pixels of tail), fade in over 14 frames and out over their
remaining life. Removed from the array when off-screen.

**Key details**
- Star count scales to viewport area: `Math.min(260, (w * h) / 6500)`.
- Stars with `r > 1.05` get a faint cross flare (`±6r` lines at 18% opacity).
- Comet velocity is random within a range so each one feels different.
- `reduced-motion`: the rAF loop stops after the first frame, leaving a static star field.

**Halcyon opportunity**
Halcyon's starfield is already WebGL (space.js) with twinkling. Two additions worth trying:
- **Depth parallax**: give stars a depth attribute and shift them subtly on mouse move via
  the existing `mouseSmooth` uniform. Needs a `uMouseShift` uniform in the star vertex shader.
- **Comets**: add a small comet particle system to space.js — a handful of `THREE.Line`
  objects that spawn at random intervals, travel across the starfield, fade and die.

---

## 3. Letter-by-letter entrance with overflow clip

**Concept**
Wrap each letter in `overflow: hidden`. The letter starts at `translateY(112%)` (hidden below
the clip) and transitions to `translateY(0)` with a sharp expo ease
(`cubic-bezier(0.16, 1, 0.3, 1)`). Stagger: 55ms per letter.

The clip is free — the parent's `overflow: hidden` does it. No JS, no GSAP needed for this
specific pattern (though GSAP can drive it too).

**Key timing**
- Ease: `cubic-bezier(0.16, 1, 0.3, 1)` — very fast initial movement, long gentle tail.
  Feels snappier than a standard ease-out.
- Duration: ~900ms. With 7 letters at 55ms stagger the last letter finishes at ~1.3s total.

**Halcyon opportunity**
Halcyon's hero title already does a scramble reveal. The clip entrance could be used for the
chapter headings (`data-split`) instead of or combined with the current `yPercent: 115`
translate — `clip-path: inset(0 0 100% 0)` → `inset(0 0 0% 0)` gives a cleaner guillotine
cut vs a soft slide.

---

## 4. Hover re-scramble per letter

**Concept**
Each letter is an independent component. On `mouseEnter` it runs 7 random glyph swaps at
45ms intervals (a `setInterval`), then on the 8th tick clears the interval and sets the
real character back. Mousing slowly across the word hits each letter in sequence — a trailing
scramble wave.

**Glyph pool used**: `"kdmirahxz:/#%&0147"` — tightly themed to the brand.

**Halcyon opportunity**
Wire hover re-scramble to the `H A L C Y O N` display heading. Each letter gets a
`pointermove` zone. When the pointer crosses into it, run 6–8 random swaps then lock.
Use Halcyon's existing GLYPHS constant. Keep it subtle — the glyph pool should feel cosmic,
not generic (current pool `ABCDEFGHJKLMNPRSTUVWXYZ0123456789<>/[]#%&*+=` is fine).

---

## 5. Ghost vertical text

**Concept**
An oversized span with `writing-mode: vertical-rl`, `color: transparent`,
`-webkit-text-stroke: 1px` at very low opacity (around 20–25% of the text colour), absolutely
positioned down the right edge. Font is the display face at ~7vw.

Fades in after the page is ready (`opacity: 0` → `opacity: 1`, `transition-delay: 1400ms`).

**Halcyon opportunity**
Add to the chapter sections — e.g. `ORBIT`, `DESCENT`, `KUALA LUMPUR` running vertically
on the right edge of each chapter in the same mono font at very low opacity. Uses the
existing `--cyan` or `--gold` colours at 8–12% opacity. Pure CSS/HTML, no JS.

---

## 6. Faint grid structure lines

**Concept**
Three `position: absolute; width: 1px; height: 100%` divs inside the hero at `left: 25%`,
`left: 50%`, `left: 75%`. Colour: white at 4.5% opacity. Pointer-events none.

Adds compositional structure — the eye finds the grid without consciously seeing it.

**Halcyon opportunity**
Add to `index.html` as a fixed full-height overlay (not per-section) — 2–3 vertical rules
in `--cyan` at 4% opacity. Reinforces the telemetry / control-panel aesthetic. Already
partially done by the corner `.frame` brackets; this extends that system.

---

## 7. Film grain overlay (CSS version)

**Concept**
A fixed `div` covering the whole page, `z-index` above everything, `pointer-events: none`.
Background is an inline SVG `feTurbulence` filter:
```
"data:image/svg+xml,<svg ...><filter id='n'><feTurbulence type='fractalNoise'
 baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter>
 <rect ... filter='url(#n)' opacity='0.55'/></svg>"
```
Applied at `opacity: 0.06`, `mix-blend-mode: soft-light`.

**Halcyon note**
Halcyon already has grain baked into the GLSL grade shader (`uGrain: 0.022`). The CSS
version is an alternative if the shader grain is ever removed, or could be layered on top
of the HTML UI for UI elements specifically. Probably redundant here — the WebGL grain is
already doing the job.

---

## 8. Preloader — staggered wordmark + eased counter

**Concept**
Same clip entrance as #3 but for each letter of the brand name, with a 55ms stagger.
Below it: a thin `1px` progress bar in the signal colour.
Bottom-right: a large tabular counter `000` → `100` driven by an eased rAF loop
(`1 - (1 - t)^2.4`), not by real asset load progress — purely aesthetic.
The whole preloader exits with `translateY(-100%)` at `cubic-bezier(0.76, 0, 0.24, 1)`.

**Halcyon note**
Halcyon's curtain uses a seam + split halves which is its own distinct idea. The eased
counter (`1 - (1 - t)^2.4`) is worth stealing for the `pace` tween in `main.js` — it
creates the illusion of real load pressure (fast start, dramatic stall near 90%) better
than the current `power2.inOut`.

---

## Priority order for Halcyon

| # | Feature | Effort | Impact |
|---|---------|--------|--------|
| 1 | Hover re-scramble on "Halcyon" title | Low | High |
| 2 | Vertical ghost text on chapters | Low | High |
| 3 | Faint vertical grid rules | Very low | Medium |
| 4 | Custom cursor (extend existing probe) | Medium | High |
| 5 | Comet streaks in WebGL starfield | Medium | High |
| 6 | Clip-path reveal on chapter headings | Low | Medium |
| 7 | Depth parallax on stars (mouse) | Medium | Medium |
