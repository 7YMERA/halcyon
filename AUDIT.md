# Halcyon — Opus Audit Report

Audited by Claude Opus sub-agent. All findings reference actual source code.

---

## HIGH

**H1 — Custom cursor: `cursor: none` missing**
`body.has-cursor` never hides the native OS cursor. The dot+ring renders on top of the arrow.
Fix: `body.has-cursor, body.has-cursor * { cursor: none; }` in style.css.

**H2 — Web Audio automation events accumulate every frame**
`updateSound` calls `setTargetAtTime` at 60 fps without cancelling previous events. After minutes
of play the internal queue holds thousands of events; can cause filter to jump to stale targets.
Fix: cancel + setValueAtTime before every setTargetAtTime in updateSound.

**H3 — Z-fighting: glass vs body meshes (primary flicker suspect)**
Both ShaderMaterials use DoubleSide, no polygon offset. Where glass panels sit exactly on structural
surfaces (Exchange 106, Merdeka 118) the two meshes are coplanar and alternate per frame → shimmer.
Fix: add polygonOffset/Factor/Units to the glass material in city.js createMaterials().

**H4 — 4× MSAA + HalfFloat at HiDPI: excessive GPU memory (secondary flicker suspect)**
5120×2880 HF buffer resolved 4× on a 2560×1440 DPR=2 screen ≈ 480 MB + proportional bandwidth.
On integrated GPUs causes frame drops read as scroll flicker. adapt() lowers resolution but never
touches samples.
Fix: `const msaaSamples = lite ? 0 : (dpr > 1.5 ? 2 : 4);`

**H5 — Anatomy: centroid band assignment (Menara KL shaft)**
tagBands() assigns all three vertices to centroid's band. Tall tube polygons span multiple bands;
their centroid falls mid-band so the entire shaft moves as one slug.
Fix (medium effort): implement triangle-splitting at cut heights inside tagBands — Sutherland-Hodgman
clipping in Y, reassign sub-triangles to their real band. Highest-impact visual fix available.

---

## MEDIUM

**M1 — Comet spawning when sky invisible**
updateComets() allocates BufferGeometry/ShaderMaterial even when skyVis=0 (p > 0.6).
Fix: guard with `if (cometClock <= 0 && cometPool.length < MAX_COMETS && skyVis > 0.05)`
and skip updateComets entirely when skyVis < 0.01.

**M2 — Grade shader compiles all noiseGLSL — only h12 + fbm2 used**
Full noiseGLSL (h12, vn, fbm2, h13, vn3, fbm3) included in GradeShader but only h12 (grain)
and fbm2 (cloud) are used. ~30 lines compiled by GPU driver per session.
Fix: split noiseGLSL into 2D and 3D exports; grade imports only noise2DGLSL.

**M3 — Sound button missing aria-pressed**
`<button id="sound">` has no ARIA toggle state. Screen readers can't report sound on/off.
Fix: add aria-pressed="false" to HTML; set it in setSound().

**M4 — playClick creates 4 new audio nodes on every call**
During revealHero ~56 click events fire in ~1s, each allocating AudioBuffer + 3 nodes.
Fix: pre-generate 4 AudioBuffers in buildAudio(), store as audio.clickBufs[]; playClick picks
one from the pool and only allocates the cheap BufferSourceNode.

**M5 — CanvasTexture keeps mask canvas sources in RAM (~12-20 MB)**
world (2048×1024), detail (4096×~500), lights (2048×1024) canvases remain in JS heap after
GPU upload. Fix: null t.image after renderer.compileAsync() completes.

---

## LOW

**L1 — buildWorldMask exported but never imported — dead code**
earth.js exports buildWorldMask() which is not imported anywhere.
Fix: delete the export.

**L2 — prefers-reduced-motion not reactive mid-session**
`reduced` is evaluated once at module load. If user enables reduced motion mid-session,
Lenis and camera travel keep running.
Fix: add matchMedia change listener.

**L3 — poseCam.fov not synced to main camera**
poseCam stays at fov=56 while camera.fov varies 56-96 during scroll. Satellite placement
uses poseCam.matrixWorld — markers can appear slightly off-center on wide screens.
Fix: sync fov + aspect + updateProjectionMatrix at start of viewPoint().

---

## SUGGESTIONS

**S1 — [visual] Anatomy: per-section lateral drift + y-rotation**
Add aBandOffset vertex attribute (x/z nudge per band). Makes teardown read as a mechanism.
Effort: Medium.

**S2 — [visual] Cyan cut lines at each anatomy band boundary**
LineLoop per cut height per landmark, fade in with exV. Instant blueprint engineering feel.
Effort: Low.

**S3 — [visual] Star mouse-parallax**
mouseSmooth already exists. Add aDepth attribute + uMouseShift uniform to starVert.
Offset by aDepth * uMouseShift * 60.0 in view space. Zero extra draw cost.
Effort: Low.

**S4 — [visual] Merge probe tooltip into cursor ring label**
Remove #probe div. Route city name into .cursor-ring__label, expand ring on hover.
Eliminates two-element visual collision.
Effort: Low.

**S5 — [visual] Anatomy: vertical axis line through building center**
Single THREE.Line from y=0 to y=height+maxSpread at [cx,cz], gold 20% opacity, fades with exV.
Anchors exploded sections visually.
Effort: Low.

**S6 — [perf] Bloom at 75% resolution**
Bloom is blurry by design; half-res is visually indistinguishable. Pass reduced Vector2 to
UnrealBloomPass. Cuts bloom bandwidth by ~44%.
Effort: Trivial.

**S7 — [perf] adapt() should also reduce MSAA samples on slow frames**
When quality drops to first step, rebuild render target at samples:2.
Effort: Medium.

**S8 — [ux] Open lab link in new tab**
`<a href="lab.html">` navigates away, losing the descent. Add target="_blank" rel="noopener".
Effort: Trivial.
