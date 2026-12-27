# Intro Phase Build Blueprint (Splash → Satellite → X-Ray → Exit Transition)

> **Purpose:** Complete, agent-ready implementation specification for the entire intro phase (`page load` → `splash` → `CTA` → `intro scroll gate` → `p = 0.00 – 0.14` → exit into scene 2). Every threshold, coordinate, easing curve, shader pass, uniform, and audio trigger below is extracted verbatim from the reference codebase so another agent can build a 1-to-1 equivalent in PlayCanvas, Three.js, or raw WebGL.
>
> **Companion Docs:** [README.md](README.md) · [CODE_AND_3D_ARCHITECTURE.md](CODE_AND_3D_ARCHITECTURE.md) · [AUDIO_AND_TYPOGRAPHY_RULES.md](AUDIO_AND_TYPOGRAPHY_RULES.md)

---

## 0. Master Choreography Timeline & State Machine

```mermaid
flowchart LR
    A["1. Boot & Preload\n(0% -> 35% assets)\nWorker logo draws"] --> B["2. Shader Warm-up\n(35% -> 99%)\n14-pt sweep, silent"]
    B --> C["3. Curtain Reveal\n800ms settle +\n1600ms split bands"]
    C --> D["4. Title & CTA\nLogo docks, blur-in title,\n1px->btn CTA (+15% Earth hover zoom)"]
    D -->|"CTA click\n(experienceStart)"| E["5. Intro Fly-In\n7s ease OR 1200px scroll\nSolar wings deploy + Hero scramble"]
    E -->|"arrival = 1\n(experience:entered)"| F["6. Interactive Satellite\np: 0.00 -> 0.08\nX-Ray + Plexus + Dual Flares + AI Chip"]
    F -->|"p: 0.065 -> 0.12"| G["7. Exit & Park\nSatellite parks in world (0.10-0.13)\nCubesTransition sweeps Bottom->Top"]
```

### Master Scroll & Time Beat Sheet

| Phase / Scroll `p` | Visual / Interaction | Audio | Camera |
| :--- | :--- | :--- | :--- |
| **Preload** | Full black splash, OffscreenCanvas Web Worker draws logo letters (`1100ms` draw, `220ms` stagger), odometer counts `0 → 99%` (`35%` assets + `64%` 14-point shader warm-up + creep) | Silent (`window.__sceneWarmup = true`) | Locked at `(0, 16, 8)` |
| **Gate Ready (`100%`)** | Odometer finishes roll to `100` → hides at `+400ms` → waits `800ms` (`REVEAL_SETTLE_MS`) → top/bottom black bands open over `1600ms`, revealing live spinning Earth video behind a `50%` black veil | Silent | `(0, 16, 8)` |
| **Title + CTA (`+1700ms`)** | Logo glides to top header → `+200ms` title letters appear in **random order** (`blur(12px) → 0px`, `1.2s`, `0.5s` lead, `0.06s` stagger) → `+900ms` CTA expands vertically from `1px` white line (`0.18s`, `power3.out`), label scrambles in at 50% height. Hovering CTA zooms Earth video `+15%` | Silent | `(0, 16, 8)` |
| **CTA Click (`experienceStart`)** | `50%` black veil fades out (`1.2s`); `ScrollManager` moves `"locked" → "hold"`; `StarlinkV2-1` starts `7.0s power2.inOut` fly-in (`p1 → p2`) + plays `Deploy` solar-wing unfold animation; `textSatellite` runs `1.5s` glyph scramble; Earth zooms back to `1.0×` | [`BTNclick2.ogg`](_study/audio/299306216_BTNclick2.ogg) fires; 3 stems start phase-locked (`2.0s` fade-in, `satellite` band: melody `0.0`, bass `0.6`, inst `1.0`); [`Scrambletext.ogg`](_study/audio/299492189_Scrambletext.ogg) plays `1.5s` | `(0, 16, 8)` |
| **Intro Gate (`p = 0`, `scroll:intro 0 → 1`)** | Scrolling drives `scroll:intro` over `1200 px`; satellite arrival is `max(timer, intro, progress/0.02)` so user can either watch the `7s` fly-in or scroll immediately. `"SCROLL TO BEGIN ↓"` cursor hint appears after `1200ms`. `plexus` fades in with arrival (`0 → 1`) | Stems cross-fade to `Chip` band once `p > 0.01` (melody `0.8`, bass `0.6`, inst `1.0`) | `(0, 16, 8)` |
| **`p = 0.00 → 0.06`** | Camera begins descending `(0, 16, 8) → (0, -15, 8)` over `0.00–0.14`. Satellite moves `p2 → p3` (focus chip). **X-Ray (`dataScan`)** is live on mouse move (24-node trail cuts away chassis to show golden `AICHIP-anchor` + live Earth behind). `plexus` expands `0.6 → 1.5` (`0.02–0.07`). `textSatellite` fades out (`0.04–0.06`). Cursor hint hides past `0.02` | `Chip` band active | Descending Y |
| **`p = 0.06` (Hero Snap)** | Scroll snaps magnetically to `0.06` (`±0.014`, `1.0s` idle) and stretches `1.5×` over `[0.06, 0.085]`. **`satelliteLabel`** (`AI CHIP / Autonomous Inference Core` + `80px → 120px` hover circle) peaks at `0.06` (`fadeWidth: 0.015`) | Hovering `AI CHIP` loops [`AICHIP.ogg`](_study/audio/299520427_AICHIP.ogg) (`vol 0.1`, `0.12s` in / `0.5s` out) | Descending Y |
| **`p = 0.065 → 0.12`** | Satellite moves `p3 → p4 (0.08) → p5 (0.10)`. X-Ray shrinks & disables (`0.05 → 0.08`). Dual flares fade out (`0.08 → 0.10`). `plexus` fades out (`0.06 → 0.10`). **`TransitionSatellite` (`cubesTransition`)** sweeps Bottom → Top (`0.065 → 0.12`). `Deploy` force-completes at `0.12` | `Chip` band holds until `0.14` | Descending Y |
| **`p = 0.10 → 0.14`** | At `p = 0.10`, `satelliteMover` locks camera matrix and eases `parkBlend 0 → 1` over `0.03` (`0.10–0.13`), leaving the satellite parked in world space as the camera slides past it into `sceneDiamondMap` (`0.14`) | At `0.14`, `Diamondmap` stem band + [`diamond2.ogg`](_study/audio/299313827_diamond2.ogg) | Arrives `(0, -15, 8)` |

---

## 1. Non-Blocking Splash Loader, Curtains & CTA Construct-In

**Source:** [`__loading__.js`](__loading__.js) + [`003_sceneManager.js`](_study/scripts/003_sceneManager.js) + [`kdmirah-brand.css`](kdmirah-brand.css)

### Build Recipe
1. **Fullscreen Black Cover (`#custom-splash-wrapper`):** `position: fixed; inset: 0; width: 100vw; height: 100svh; background: #000; z-index: 1000`. Apply inline `background-color: #000` on creation so frame 1 never flashes the canvas on iOS/WebKit.
2. **Jank-Proof OffscreenCanvas Web Worker Logo:**
   - Because asset parsing & WebGL shader compilation freeze the main thread, run the splash logo draw-on animation inside a Blob Web Worker on an `OffscreenCanvas` (`transferControlToOffscreen()`), with a main-thread fallback if unsupported.
   - Splash logo size: `430px` wide (`max-width: 85vw`), SVG viewBox `155 × 28`, `%` readout `20px` below.
   - Each glyph wipes on over `DRAW_MS = 1100ms` with `STAGGER_MS = 220ms` between consecutive letters.
3. **Two-Phase Progress + Creep (Prevents Stuck % Counter):**
   - Asset loading maps only to `0 .. ASSET_SHARE` (`0.35`).
   - Shader warm-up (`SceneManager._beginWarmup`) sweeps 14 scroll points (`25%` & `75%` of each of the 7 scenes, `3 frames/step`, `frustumCulling = false`, `window.__sceneWarmup = true`), then settles for `2500ms`, dispatching `window` `CustomEvent('warmup:progress', { detail: 0..1 })` mapped to `0.35 .. 0.99`, and finally `warmup:done`.
   - Blend an exponential creep (`CREEP_TAU_MS = 8000ms` toward `HOLD_BEFORE_OPEN = 0.99`) taking `max(creep, real)` smoothed at `EASE_PER_FRAME = 0.10` so the odometer never parks during silent main-thread stalls.
4. **Curtain Reveal Sequence (`fireGate` → `openBands` → `onRevealComplete`):**
   - When both preload and `warmup:done` complete: roll odometer to `100`.
   - At `+400ms`: hide `#custom-progress-text` (`display: none`, no fade).
   - At `+800ms` (`REVEAL_SETTLE_MS`): clear wrapper inline background, add `.bands-open` — top and bottom black curtain panels slide out on the GPU compositor (`translateY`) over `BAND_OPEN_MS = 1600ms`. Behind them, `::after` holds a `rgba(0,0,0,0.5)` dimming veil (`transition: opacity 1.2s cubic-bezier(0.4, 0, 0.2, 1)`).
   - At `+1700ms` (`BAND_OPEN_MS + 100`): add `.loaded`, glide logo to top header (`dockLogo(true)`), then:
     - **`+200ms` (`animateTitle`):** Split headline into per-character `<span>`s, **shuffle array randomly**, and tween each with GSAP:
       ```js
       gsap.fromTo(letter, { opacity: 0, filter: 'blur(12px)' }, {
         opacity: 1, filter: 'blur(0px)', duration: 1.2,
         delay: 0.5 + index * 0.06, ease: 'expo.out'
       });
       ```
     - **`+900ms` (`animateCta`):** Measure natural button `(finalW, finalH)`, pin slot height & button width, set `height: 1px` (a thin white horizontal line with 4 corner bracket squares), and tween `height → finalH` over `0.18s` (`power3.out`). As soon as `height >= finalH * 0.5`, trigger `TextScramble(label, 1.5).setText(...)`. On complete, release pinned sizes and enable `pointer-events: auto`.
5. **CTA Events:**
   - `mouseenter` → `window.dispatchEvent(new CustomEvent('cta:hover'))` (triggers Earth video `+15%` zoom).
   - `mouseleave` → `window.dispatchEvent(new CustomEvent('cta:unhover'))`.
   - `click` → fades out title/CTA + `50%` black veil (`1.2s`) and dispatches `window.dispatchEvent(new CustomEvent('experienceStart'))`.

---

## 2. Scroll Intro Gate, Stretch Band & Cursor Hint

**Source:** [`004_scrollManager.js`](_study/scripts/004_scrollManager.js) + [`007_cursorManager.js`](_study/scripts/007_cursorManager.js)

### Build Recipe
1. **3-State Scroll Gate (`_gate`):**
   - `"locked"` (before CTA click): all wheel/touch/key input ignored; emits `scroll:progress = 0` every frame.
   - `"hold"` (after `experienceStart`, while `introGate = true`): wheel/touch/keys feed `_introTarget += delta / 1200` (`introScrollPx = 1200`), smoothed via `1 - Math.pow(1 - 0.1, 60 * dt)`, emitting `EventBus.emit('scroll:intro', _introT)` while holding `scroll:progress = 0`.
   - **Zero-Loss Overflow:** If a scroll wheel tick pushes `_introTarget` past `1.0`, immediately switch `_gate = "open"` and feed the leftover delta `delta - remaining` directly into `_targetRaw` so scrolling feels continuous with zero dead zone.
   - **Auto-Open:** When `satelliteMover`'s `7s` fly-in finishes first, it emits `experience:entered`, which snaps `_introT = 1` and sets `_gate = "open"`.
2. **Piecewise Scroll Mapping (`totalScrollPx = 32000`, `touchScrollPx = 4000`):**
   - Satellite stretch band: `[0.06, 0.085]` with `factor = 1.5` (slows scrolling by 33% around the AI Chip hotspot).
   - Hero magnetic snap point: `0.06` (`snapRange = ±0.014`, `snapDelay = 1.0s` after scroll idle).
3. **Cursor Hint (`CursorManager`):**
   - Displays `"SCROLL TO BEGIN ↓"` (`JetBrains Mono`, `hintOffsetX: 24px`, `hintLerpSpeed: 5`) starting `1200ms` after `experienceStart` while `p ∈ [0.00, 0.02]`, decoding with `TextScramble` (`hintScrambleSpeed: 1`).

---

## 3. Earth Video Backdrop & Atmospheric Gradient

**Source:** [`017_videoEarth.js`](_study/scripts/017_videoEarth.js) + [`087_gradientPlane.js`](_study/scripts/087_gradientPlane.js)

### Entities & Parameters
- **`sceneSatellite`** root: `pos = [0, 16, 0]`.
- **`VideoPlane`**: `pos = [0, 0, 0]`, `rot = [90°, 0, 0]` (PlayCanvas default plane faces +Y, rotated +90° X to face camera), video asset [`Space-compressNOAUDIO-YTfullHD.mp4`](files/assets/297340642/1/Space-compressNOAUDIO-YTfullHD.mp4) (6.05 MB, silent, `loop`, `muted`, `playsInline`, `autoplay`).
- **`gradient earth`**: `pos = [0, -12.878, -0.095]`, `rot = [90°, 0, 0]`, `scale = [30, 10, 25]` — bridges the bottom of the Earth video seamlessly into `sceneDiamondMap` as the camera cranes downward (`y: 16 → -15`).

### Build Recipe
1. **Unlit Emissive Video Texture:** Create an `RGB8` linear-filtered sRGB texture (`mipmaps: false`, `CLAMP_TO_EDGE`), set `diffuse = black`, `emissiveMap = videoTex`, `emissive = white`, `useLighting = false`. Upload texture only when `requestVideoFrameCallback` fires (`_frameReady`), with a `3.0s` frozen-`currentTime` watchdog that calls `video.load(); video.play()`.
2. **Fullscreen Cover + Overscan Scale:** Measure distance `d = |plane.z - cam.z|` and `fov = 45°`. Compute frustum size `h = 2 * d * tan(fov/2)`, `w = h * aspect`, cover-fit video aspect, then multiply by overscan `1.005 + 2.2 * mouseParallax` (`mouseParallax = 0.025`, so `×1.06`) so edges never show during parallax.
3. **CTA Hover Zoom (`ctaZoom = 0.15`):** On `cta:hover`, set `_zoomTarget = 1.15`; on `cta:unhover` or `experienceStart`, set `_zoomTarget = 1.0`. Smooth per frame with `1 - Math.pow(1 - 0.018, 60 * dt)` and scale `(baseW * zoom, 1, baseH * zoom)`.
4. **Mouse Parallax:** Smooth normalized cursor `[-1, 1]` at `parallaxSmoothing = 0.05`, offset plane along `camera.right * (-pmx * 0.025 * baseW)` and `camera.up * (pmy * 0.025 * baseH)`.
5. **Bottom Edge-Fade Child Plane (`VideoBottomFade`):** Place a child quad `0.02` units in front of `VideoPlane` (`scale = 1.04`), blending the bottom `fadeHeight = 0.21` (`fadeFlip = true`) via `1.0 - smoothstep(0.0, 0.21, 1.0 - uv.y)` into deep space navy **`rgb(0, 11, 27)`** (`[0, 0.0431, 0.1059]`).
6. **`gradient earth` 3-Stop Bridge:** Vertical smooth gradient from `colorA = [0, 0.043, 0.106]` (`pos 0.663`) → `colorB = [0.063, 0.188, 0.361]` (`pos 0.795`) → `colorC = [0.239, 0.373, 0.557]` (`pos 0.861`), with `bottomFade = 0.15` (`bottomFadeFlip = true`).

---

## 4. Satellite Rig, 5-Pose Choreography, Solar Unfold & World Parking

**Source:** [`018_satelliteMover.js`](_study/scripts/018_satelliteMover.js) + [`028_mouseParallax.js`](_study/scripts/028_mouseParallax.js) + [`StarlinkV2-1.glb`](files/assets/294606322/1/StarlinkV2-1.glb) + [`Take 001.glb`](files/assets/294606318/1/Take%20001.glb)

### Hierarchy & Scale
- `StarlinkV2-1` (`scale = [0.3, 0.3, 0.3]`, `91,153` tris) contains:
  - `body_003` + `Starlink_body001` (chassis meshes)
  - 12-segment chained solar array (`Solar_panel_016 → 022 → 023 → 017 → 024 → 025 → 026 → 018 → 019 → 021 → 020 → 027`), driven by `Take 001.glb` (`animState = "Deploy"`).
  - Two overlapping `AICHIP-anchor` box meshes (`pos = [-0.530, 0.156, -0.035]`, `rot = [-90°, 0, 0]`, `scale ≈ [0.20, 0.03, 0.22]`, **`tags: ['no-scan']`**).
  - `plexus` child entity (`pos = [0, 0, -1.943]`, `scale = [3.333, 3.333, 3.333]` — inverse of `0.3` parent scale so plexus works in 1:1 units!).

### 5 Camera-Relative Poses (`SatelliteMover`)

All poses are defined in **camera-local space** (`cameraWorldTransform * offset`), then combined with `mouseParallax` (`applySelf = false` so `SatelliteMover` composes `offset + pxPos` and `rot * pxRot` cleanly; `maxOffset = [0.1, 0.1, 0]`, `maxTilt = [15°, 2°, 0°]`, `smoothing = 0.01`):

| Pose | Trigger / Progress | Desktop Pos `(x, y, z)` | Mobile Pos (`<= 768px`) | Euler Rotation `(x, y, z)°` | Beat |
| :---: | :---: | :---: | :---: | :---: | :--- |
| **P1** | `idle` (before CTA) | `[1.0, -0.6, -0.8]` | same | `[137.81, -15, -140]` | Off-screen entry start |
| **P2** | `p = 0.00` (entry end) | `[0.2, 0.1, -2.5]` | same | `[140, -25, -140]` | Hero orbital establishing shot |
| **P3** | `p = 0.06` | `[0.0, -0.05, -1.5]` | `[0.05, -0.05, -2.0]` | `[120, 0, -100]` | Close-up on AI Chip (hero snap) |
| **P4** | `p = 0.08` | `[1.0, 0.0, -3.0]` | `[1.0, 0.0, -6.0]` | `[45, -10, -75]` | Banked solar-wing profile |
| **P5** | `p = 0.10` (locks here) | `[1.0, 0.5, -4.0]` | `[1.0, 1.5, -8.0]` | `[40, -80, -50]` | Final pose → parks in world space |

### Build Recipe (State Machine)
1. **Before `experienceStart` (`"idle"`):** Freeze `Deploy` animation (`playing = false`) and pin satellite at `P1`.
2. **On `experienceStart` (`"entering"`):**
   - Start GSAP tween `_entry.t: 0 → 1` over `entryDuration = 7.0s` (`power2.inOut`).
   - Play `Deploy` solar-panel unfold animation (`playing = true`).
   - Every frame compute dual-driver arrival:
     ```js
     const scrollArrival = clamp(progress / 0.02, 0, 1); // entryScrollRange = 0.02
     const s = Math.max(entry.t, scrollIntro, scrollArrival);
     ```
     Lerp `P1 → target(progress)` by `s`. As soon as `s >= 1`, kill GSAP tween, emit `EventBus.emit('experience:entered')`, and switch to `"scrolling"`.
3. **Scrolling (`p ∈ [0.00, 0.10]`):** Linearly interpolate position (`lerp`) and quaternion (`slerp`) between adjacent keyframes, then smooth with `1 - Math.pow(1 - 0.1, 60 * dt)`.
4. **Deploy Safety Clamp:** Once `p >= 0.12` (`deployEndProgress`), force `anim.activeStateCurrentTime = 0.999 * duration` so fast scrubbers never see half-folded panels.
5. **World-Space Park Release (`p ∈ [0.10, 0.13]`):** The first frame `p >= 0.10` (`lockToWorld = true`), snapshot `lockCamMat` and `lockCamRot`. Over `parkRelease = 0.03`, compute `a = clamp((p - 0.10) / 0.03, 0, 1)`, `parkBlend = a * a * (3 - 2 * a)`, and blend `lerp(liveCamWorldPos, lockedCamWorldPos, parkBlend)`. Because the camera continues descending toward `(0, -15, 8)`, the satellite naturally drifts upward out of frame instead of sticking in front of `sceneDiamondMap`.

---

## 5. The X-Ray Scanner (`dataScan.js`) — 3-Pass Depth-Eraser Recipe

**Source:** [`071_dataScan.js`](_study/scripts/071_dataScan.js)

This is the signature interactive effect on the satellite: sweeping your cursor across `StarlinkV2-1` opens an organic, speed-reactive **X-ray window** that turns the outer hull ghostly semi-transparent while revealing **both** the opaque glowing golden `AICHIP-anchor` inside **and** the live spinning Earth video behind it.

### Why Naive Transparency Fails (and How `DataScan` Solves It)
Simply lowering alpha on a multi-part opaque mesh causes ugly internal self-sorting artifacts and fails to reveal background pixels that were already depth-rejected. `DataScan` solves this with **3 coordinated render passes** and **auto-sleep**:

1. **Pass 1 — Opaque Depth Proxy (`DataScanDepthProxy`):**
   - For every mesh under `StarlinkV2-1` (excluding any entity with tag `no-scan` or a `glow` script — so `AICHIP-anchor` is **untouched**!), add a duplicate mesh instance to the opaque `World` layer with `colorWrite = false, depthWrite = true, cull = NONE`.
   - This writes the satellite's full depth silhouette into the Z-buffer.
2. **Pass 2 — Depth Eraser + Live Background Re-Render (`DataScanDepthErase` layer, inserted right before `Skybox` opaque):**
   - **2a (Depth Hole Punch):** Draw all satellite meshes with `DataScanDepthEraser` (`depthFunc = ALWAYS`, `depthWrite = true`, `cull = NONE`):
     ```glsl
     float m = ds_mask(); // 0..1 cursor trail mask
     if (m < 0.05) discard;
     gl_FragDepth = 0.999999; // punch depth hole back to far plane!
     gl_FragColor = vec4(uScanHoleC, 1.0); // [0, 0, 0]
     ```
   - **2b (Live Earth Re-Render):** Immediately draw `revealBackground` (`VideoPlane`) again in the same layer! Because only the punched hole has depth `0.999999`, the live Earth video fills the X-ray window cleanly behind the satellite.
3. **Pass 3 — Cloned Two-Sided PBR Satellite (`opacityPS` shader chunk override):**
   - Clone every `StandardMaterial` on the satellite with `blendType = BLEND_NORMAL`, `depthWrite = false`, `cull = NONE`, `twoSidedLighting = true`, and wrap fragment `getOpacity()`:
     ```glsl
     float dsm = ds_mask();
     if (gl_FrontFacing) {
         dAlpha = mix(dAlpha, clamp(uScanFrontA * uScanGlobalA, 0.0, 1.0), dsm); // 0.474 * 0.511 = 0.242
     } else {
         dAlpha = dsm * clamp(uScanBackA * uScanGlobalA, 0.0, 1.0); // 0.0 (backfaces hidden)
     }
     ```
   - Outside the mask (`dsm = 0`), front faces stay `1.0` opaque; inside the mask (`dsm = 1`), the shell drops to `24.2%` translucent PBR while `AICHIP-anchor` (`no-scan`) renders at full `100%` opacity + additive gold glow right through the hull!
4. **24-Point Capsule Trail + Organic FBM Warp (`ds_mask()`):**
   - Project `vPositionW` through `uScanVP` (`projection * view`) into screen UV `[0, 1]`, aspect-corrected by `uScanAspect`.
   - Warp the mask boundary with 4-octave value-noise FBM:
     ```glsl
     float warp = (ds_fbm(scr * 6.78 + vec2(uScanTime * 0.10, uScanTime * 0.07)) - 0.5) * 0.525;
     ```
   - Evaluate minimum distance to all 23 line segments of `uScanTrail[24]` (`vec4(u, v, strength, radius)`):
     - Smooth cursor follow: `smoothing = 0.162` (`1 - (1 - 0.162)^(60*dt)`).
     - Cursor speed `r` normalized against `speedRef = 0.2` screen-widths/sec → drives `_energy` with **fast open** (`0.55` @ 60Hz) and **slow cinematic close** (`1 - exp(-dt / 1.8)`, `closeTime = 1.8s`).
     - Radius swells smoothly (`radiusSmoothing = 0.5s`): `rad = 0.08 * (1 + 0.94 * _sizeE)` (`0.08 → 0.155` of screen height).
     - Trail samples commit every `max(0.02, 3 * trailFade / 24)` sec or when cursor moves `>= 0.5 * rad`, decaying as `e0 * exp(-(age / 0.05)^2)` (`trailFade = 0.05s`).
     - Mask per segment: `bm = (1.0 - smoothstep(1.0 - softness, 1.0, dist / rad + warp)) * strength` (`softness = 1.0`). Take `max` across all segments.
5. **Scroll Disable & Zero-Cost Auto-Sleep:**
   - Scroll gate smoothly contracts radius to `0` over `p ∈ [0.05, 0.08]` (`disableProgress = 0.08`, `disableFade = 0.03`).
   - Whenever `_energy < 0.01 && _sizeE < 0.01 && _peak < 0.01` (mouse idle) OR `_gate < 0.002`, `_setActive(false)` swaps all meshes back to their original opaque materials and removes the proxy + eraser + background re-render passes — **zero GPU cost at rest**, waking instantly on the next `mousemove`!

---

## 6. 3D Wireframe Constellation Shell (`plexus.js`)

**Source:** [`103_plexus.js`](_study/scripts/103_plexus.js) + [`086_shaderFade.js`](_study/scripts/086_shaderFade.js)

### Build Recipe
1. **Seeded Point Shell Fitted to Chassis:**
   - Generate `pointCount = 15` deterministic points (`seed = 4811`) on a spherical shell (`shellThickness = 0.12`), dynamically centered on `fitTarget` (`Starlink_body001`'s world AABB).
   - Connect pairs within `connectionDistance = 1.4` up to `maxLinks = 4` per node; build custom quad-ribbon meshes for lines (`lineWidth = 0.004`, `lineBrightness = 0.5`) and billboarded ring/dot meshes for nodes (`nodeSize = 0.03`, `nodeThickness = 0.04`, `nodeBrightness = 1.13`, `color = [1, 1, 1]`).
   - Ambient float: organic vertex drift (`driftAmount = 0.44`, `driftSpeed = 0.53`, `linkFadeRange = 0.56`).
2. **Arrival Fade + Scroll Expansion + Exit Fade:**
   - `arrivalFade = true`: reads `satelliteMover.getArrival()` (`0 → 1`) into `uIntroFade`, so the constellation materializes as the satellite flies in.
   - Scroll radial bloom: smoothly expands radius from `radiusSmall = 0.6` to `radiusBig = 1.5` (`uExpand: 0.4 → 1.0`, smoothstep) over `p ∈ [0.02, 0.07]`.
   - `shaderFade` script fades `uOpacity` from `1 → 0` (eased) over `p ∈ [0.06, 0.10]`.
3. **16-Sample 3D Cursor Wake Trail:**
   - Cast camera ray from pointer into local plexus space (smoothed at `mouseSmoothing = 0.35`), record a 16-entry ring buffer whenever cursor moves `>= trailSpacing (0.08)` with lifetime `trailTime = 0.9s` (`trailFadeIn = 0.15s`).
   - In vertex GLSL, points within `mouseRadius = 0.5` of any trail ray are displaced by `mousePush = 0.05` (`pushAlong = 1.0` along cursor velocity, `pushOut = 0.25` radially outward, `pushSwirl = 0`).

---

## 7. Dual Anamorphic Lens Flares (`haloSatellite.js`)

**Source:** [`061_haloSatellite.js`](_study/scripts/061_haloSatellite.js)

Two fullscreen additive quads (`depthTest: false, depthWrite: false`, `calculateSortDistance = -1e9` so they draw last on top of `World`) layer warm + cool optical flares:

| Instance | Attached Entity | Anchor Offset (local) | Tint (RGB) | Intensity | Scale | Contrast | Chroma | Parallax Shift | Scroll Window |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **1 (Warm Key)** | `StarlinkV2-1` | `[1, -2, -1]` | `[1.0, 0.86, 0.71]` | `3.0` | `1.0` | `2.139` | `1.0` | **`125.86 px`** | `0.00 – 0.08` (`fade 0.02`) |
| **2 (Cool Glint)** | `body_003` | `[3, 3, 3]` | `[1.0, 1.0, 1.0]` | `2.0` | `0.5` | `1.178` | `0.8` | **`29.47 px`** | `0.00 – 0.08` (`fade 0.02`) |

### Build Recipe
1. **Projection & Drift:** Project `target.worldTransform * anchorOffset` to screen `(sx, sy)` in `postrender` (so it never lags 1 frame behind the satellite!). Hide if behind camera (`dot(world - camPos, camForward) <= 0`). Add cursor drift `(dx * parallaxShift, dy * parallaxShift)` smoothed at `0.05` (warm) / `0.20` (cool).
2. **4-Ghost Chromatic Shader (`lensflare(uv, pos)`):** Evaluates 4 radial ghost families (`f2`, `f4`, `f5`, `f6`) using distorted UV `uvd = uv * length(uv)` and `mix(uv, uvd, -0.5/-0.4)` with per-channel RGB offsets scaled by `uChroma`, multiplies by `uTint`, washes bright cores toward white (`colorWash = 0.1`), applies `pow(col, uContrast) * uIntensity * uFade`.
3. **Edge & Cursor Modulation:** Fade smoothly to `0` across a `12%` off-screen margin (`_edgeFade`), and brighten slightly when the cursor approaches the glint (`mouseIntensity = 0.1`).

---

## 8. Internal Glowing AI Chip & Hover Hotspot (`glow.js` + `satelliteLabel.js`)

**Source:** [`083_glow.js`](_study/scripts/083_glow.js) + [`034_satelliteLabel.js`](_study/scripts/034_satelliteLabel.js)

### Build Recipe
1. **Glowing AI Chip Core (`AICHIP-anchor`, tagged `no-scan`):**
   - Two overlapping thin boxes (`scale ≈ [0.20, 0.03, 0.22]`) nested inside the satellite chassis at `[-0.530, 0.156, -0.035]`.
   - Outer box uses `glow.js` additive radial shader: `color = [1.0, 0.890, 0.349]` (warm gold), `intensity = 1.0`, `radius = 0.873`, `softness = 2.85`, `coreStrength = 1.0`, `coreSize = 0.5`, pulsing via `0.5 + 0.5 * sin(t * 4.38 * 2π)` at depth `pulse = 0.596` (`4.38 Hz` heartbeat).
   - Because it carries `tags: ['no-scan']` AND has a `glow` script, `dataScan` skips it — making it the hidden glowing payload revealed by the X-ray!
2. **Interactive Callout (`satelliteLabel.js`):**
   - Anchored to `AICHIP-anchor`, visible in a narrow bell peaking at **`p = 0.06`** (`win1Start = 0.06`, `win1End = 0.06`, `fadeWidth = 0.015`, so visible across `p ∈ [0.045, 0.075]`).
   - Renders a circular reticle (`circleSize = 80px`, `2px` stroke) that grows to **`120px`** on hover, connected (`circleGap = 80px`, `offsetX1 = -50px`, `side = "right"` on desktop / `"above"` on `<= 768px`) to uppercase `JetBrains Mono` text:
     - Title: **`AI CHIP`** (`22px`, weight `800`)
     - Subtitle: **`AUTONOMOUS INFERENCE CORE`** (`16px`, weight `400`)
   - Applies DOM mouse parallax (`±40px`, `smoothing = 0.06`) and decodes text with `TextScramble` (`scrambleSpeed = 1`).
   - **Audio Hook:** `mouseenter` emits `audio:satelliteAichip` (loops [`AICHIP.ogg`](_study/audio/299520427_AICHIP.ogg) at `vol 0.1`, `0.12s` fade-in); `mouseleave` / disable / destroy emits `audio:satelliteAichipStop` (`0.5s` fade-out).

---

## 9. 3D Hero Title with Scramble Decode & Hover-Blur Trail (`textSatellite.js`)

**Source:** [`062_textSatellite.js`](_study/scripts/062_textSatellite.js)

### Build Recipe
1. **3D Camera-Locked Plane (Not DOM!):** Renders `"ORBITAL\nINTELLIGENCE"` (`General Sans`, weight `700`, `titleSize: 0.08`, `letterSpacing: -0.05`, `lineHeight: 0.9`) + uppercase subtitle (`JetBrains Mono`, weight `400`, `subtitleSize: 0.012`, `bodyIcon: true`) into a **`1.5×` supersampled Canvas2D texture**, mapped onto a WebGL plane positioned at `distance = 5` in front of the camera at `(screenX = 0.314, screenY = 0.723)` desktop / `(0.5, 0.791)` mobile, with `occlusionBias = 0.1` so the 3D satellite can partially interact with it in depth.
2. **Synced 1.5s Scramble + Audio:** On `experienceStart`, assigns each character a random lock-in time `clamp(cap * (0.55 * progressAlongLine + 0.45 * random()), 0, 0.999)` (`cap = 0.85` for title, `1.0` for subtitle), re-baking the Canvas2D texture as glyphs decode over `scrambleDuration = 1.5s` (`scrambleChars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&/()=+*<>?"`), synced with smoothstep fade-in (`scrambleFadeSync = true`) and emitting `audio:scramble` → `audio:scrambleStop` ([`Scrambletext.ogg`](_study/audio/299492189_Scrambletext.ogg)).
3. **Interactive Hover-Blur Trail:** Moving the cursor over the 3D text plane feeds a short UV trail (`hoverTrailTime = 0.1s`, `hoverRadius = 0.29`, `hoverEase = 30`) into the fragment shader, applying localized Gaussian blur (`hoverBlur = 5`, `hoverBlurStrength = 5`) wherever the pointer sweeps across the letters.
4. **Scroll Fade-Out:** Full opacity from `p = 0.00 → 0.04`, fading smoothly to `0` over `p ∈ [0.04, 0.06]` (`fade = 0.02`).

---

## 10. Exit Wave Transition (`cubesTransition.js`) & Lighting/Audio Checklist

**Source:** [`102_cubesTransition.js`](_study/scripts/102_cubesTransition.js) + [`103_plexus.js` (`CubesTransitionEffect`)](_study/scripts/103_plexus.js) + [`051_lightManager.js`](_study/scripts/051_lightManager.js)

### Build Recipe (`TransitionSatellite`)
1. **Post-Effect Window:** Active only when `t ∈ (0.0005, 0.9995)` where `t = clamp((p - 0.065) / (0.12 - 0.065), 0, 1)`; auto-removed from the camera post-effect queue outside that range so it costs zero GPU frames at rest.
2. **Procedural Shared Noise Textures (Seed `20260716`, Generated Once):**
   - `uScroll` (`512×512` `RGBA8`, linear repeat): `R` = 4-octave smooth value noise (`6, 12, 24, 48`, persistence `0.55`), `G` = high-frequency vertical slab noise (`96`, stepped Y), `B` = low-frequency `3×3` wave modulator.
   - `uBlue` (`128×128` `RGBA8`, nearest repeat): high-frequency dither noise.
3. **Parameters for `TransitionSatellite`:**
   - `direction = 0` (**Bottom → Top** sweep)
   - `slope = 0.238` (diagonal tilt of the sweep frontier)
   - `parallax = 0` (image stays rock-steady; only the cut band distorts)
   - `displacement = 0.0041` (vertical slab shear near cut edge)
   - `aberration = 7.5` (multi-tap rainbow barrel-distortion chromatic smear along the wave front)
   - `noiseScale = 3.49`, `appearSfxEvent = ""` (silent on satellite exit; sound is reserved for `TransitionQuantum`).
4. **Intro Lighting & Audio Checklist:**
   - **Lights:** Main directional `Light` (`intensity: 1`, shadows ON) + `sceneSatellite/Spot Light` (`pos [-1.49, 4.54, 4.77]`, `range: 20`, `intensity: 1`) + `lightsatellitechip` (`pos [4.63, -12.78, 2.98]`, `range: 7`, controlled by `LightManager` over `p ∈ [0.00, 0.08]`, `mul: 0.7`, `fade: 0.02`).
   - **Audio:**
     - `experienceStart` → [`BTNclick2.ogg`](_study/audio/299306216_BTNclick2.ogg) (`vol 1.0`) + 3 synced `61.20s` stems fade in (`2.0s`, `satellite` band `[0.00–0.01]`: melody `0`, bass `0.6`, inst `1.0` → `Chip` band `[0.01–0.14]`: melody `0.8`, bass `0.6`, inst `1.0`).
     - Hero text scramble → [`Scrambletext.ogg`](_study/audio/299492189_Scrambletext.ogg) (`vol 0.8`, stops at `1.5s`).
     - `AI CHIP` hover → [`AICHIP.ogg`](_study/audio/299520427_AICHIP.ogg) loop (`vol 0.1`, `0.12s` fade-in / `0.5s` fade-out).
