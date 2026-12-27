# Reference Study

Complete 1-1 offline mirror and reverse-engineering study of the PlayCanvas v2.23.3 scroll-driven 3D web experience (`https://mirage-miii.vercel.app/`), captured for architectural, audio, shader, and typography study.

> **Deep-Dive Docs:**
> - [INTRO_PHASE_BLUEPRINT.md](INTRO_PHASE_BLUEPRINT.md) — agent-ready step-by-step build spec for the entire intro phase (splash worker, curtains, CTA hover zoom, scroll intro gate, 5-pose satellite rig + solar deploy, 3-pass X-ray `dataScan`, `plexus`, dual anamorphic flares, AI chip hotspot, hero text blur/scramble, and exit `cubesTransition`).
> - [AUDIO_AND_TYPOGRAPHY_RULES.md](AUDIO_AND_TYPOGRAPHY_RULES.md) — all 15 `.ogg` audio files, stem-mixing formulas, text-appearance & transition SFX trigger rules, and font/typography rules.
> - [CODE_AND_3D_ARCHITECTURE.md](CODE_AND_3D_ARCHITECTURE.md) — all 12 `.glb` models & polycounts, 61 PBR materials, lighting, 14-keyframe camera spline + `UICamera` portal, post-FX stack, 44 custom GLSL shaders, and Web Worker loader architecture.

---

## 1. High-Level Architecture

The reference site is a **PlayCanvas Engine v2.23.3** (`rev b7655d8`) WebGL2/WebGL1 single-page 3D scroll experience (`32,000 px` desktop / `4,000 px` touch) originally exported from PlayCanvas for `edolus.com`, wrapped with two lightweight layers:

1. **Remake Network Proxy** ([`_remake/runtime.js`](_remake/runtime.js)): Loaded first in `<head>`. Patches `window.fetch` and `XMLHttpRequest` to serve 7 recorded responses (`config.json`, `2509662.json`, `basis.wasm.js`, `settings.json`, `settings.local.json`, and 2 Cloudflare RUM stubs) from `/_remake/net/*`, mapping `location.origin` dynamically so the mirror runs identically offline on any local static HTTP server.
2. **Brand Copy/Logo Overlay** ([`kdmirah-brand.css`](kdmirah-brand.css), [`kdmirah-brand.js`](kdmirah-brand.js)): Replaces the original vector logo via CSS `::after` and uses a `MutationObserver` on `document.body` to swap headline/CTA text without touching the PlayCanvas bundle.

```mermaid
flowchart TD
    HTML["index.html"] --> RT["_remake/runtime.js (fetch/XHR proxy)"]
    HTML --> PC["playcanvas-stable.min.js (v2.23.3)"]
    HTML --> SET["__settings__.js (105 scripts + BASIS WASM)"]
    HTML --> MOD["__modules__.js + __start__.js + __loading__.js"]
    HTML --> BRAND["kdmirah-brand.css + kdmirah-brand.js"]
    MOD --> CFG["config.json -> _remake/net/0cbb6067d5b5.json (303 assets)"]
    MOD --> SCN["2509662.json -> _remake/net/b0c3f46edc3d.json (164 entities)"]
    CFG --> GS["__game-scripts.js (1.00 MB, 105 PlayCanvas scripts)"]
    GS --> BUS["window.EventBus"]
    BUS --> MGR["Managers Entity (10 singleton managers)"]
    MGR --> SCENES["7 Scene Roots (0.00 -> 1.00 scroll timeline)"]
    MGR --> AUDIO["AudioManager (3 synced stems + 12 SFX)"]
```

---

## 2. Directory Layout

- **1-1 Mirror Root:**
  - [`index.html`](index.html), [`styles.css`](styles.css), [`manifest.json`](manifest.json), [`kdmirah-brand.css`](kdmirah-brand.css), [`kdmirah-brand.js`](kdmirah-brand.js)
  - [`playcanvas-stable.min.js`](playcanvas-stable.min.js) (PlayCanvas v2.23.3)
  - [`__settings__.js`](__settings__.js), [`__modules__.js`](__modules__.js), [`__start__.js`](__start__.js), [`__loading__.js`](__loading__.js)
  - [`__game-scripts.js`](__game-scripts.js) (1.00 MB — all 105 PlayCanvas scripts concatenated in `window.SCRIPTS` order)
- **`_remake/`** — Recorded network responses:
  - [`_remake/runtime.js`](_remake/runtime.js)
  - [`_remake/net/0cbb6067d5b5.json`](_remake/net/0cbb6067d5b5.json) (`config.json` — 303 PlayCanvas assets)
  - [`_remake/net/b0c3f46edc3d.json`](_remake/net/b0c3f46edc3d.json) (`2509662.json` — 164-entity scene graph)
  - [`_remake/net/8309d9584c70.js`](_remake/net/8309d9584c70.js) (`basis.wasm.js` glue)
- **`_ext/`** — Vendored CDN assets:
  - [`_ext/cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js`](_ext/cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js) (GSAP 3.12.5)
  - Fontshare `General Sans` + Google Fonts `JetBrains Mono` stylesheets and all 36 `.woff2`/`.woff`/`.ttf` font files
- **`files/assets/<id>/1/`** — All binary assets:
  - **12 `.glb` models** (22.44 MB): `StarlinkV2-1.glb`, `ComputeTrayJOINED.glb`, `Tesla-ready2.glb`, `GDX-3PODS-F2.glb`, `DiamondV4.glb`, `GDX-JOIN2 - FIXtop2.glb`, `processor.glb`, `MAP.glb`, `AutonomousDeployment.glb`, `CurvedScreen.glb`, `triangle3D.glb`, `Take 001.glb`
  - **15 `.ogg` audio files** (2.50 MB) + **2 `.mp4` silent video textures** (11.20 MB)
  - **17 `.basis` + 14 `.png` + 11 `.webp` textures & MSDF font atlases** + `basis.wasm.wasm`
- **`_study/`** — De-bundled reverse-engineering workspace:
  - [`_study/scripts/_INDEX.txt`](_study/scripts/_INDEX.txt) — All 104 split & formatted PlayCanvas script modules
  - [`_study/scene-hierarchy.txt`](_study/scene-hierarchy.txt) — Complete 164-entity scene graph with components & attached scripts
  - `_study/audio/` — Direct copies of all 15 `.ogg` audio files named `<assetId>_<name>.ogg`

---

## 3. Core Managers & 7-Scene Timeline

All orchestration runs on a single `Managers` entity communicating through `window.EventBus` ([`001_EventBus.js`](_study/scripts/001_EventBus.js)):

| Manager Script | Responsibility & Key Config |
| :--- | :--- |
| [`003_sceneManager.js`](_study/scripts/003_sceneManager.js) | Activates/preloads the 7 scene roots along `0.00 -> 1.00`, plus a 14-point WebGL shader warm-up sweep during splash |
| [`004_scrollManager.js`](_study/scripts/004_scrollManager.js) | `totalScrollPx: 32000`, `touchScrollPx: 4000`, `introGate: true` (`1200 px` fly-in), 5 `stretchBands` (`1.5x–2.5x`), 7 hero `snapPoints` (`0.06, 0.145, 0.205, 0.44, 0.52, 0.61, 1.0`) |
| [`009_cameraController.js`](_study/scripts/009_cameraController.js) | Drives camera along scroll keyframes + 2 mouse-look bands (`0.26–0.40` and `0.71–1.00`) |
| [`006_audioManager.js`](_study/scripts/006_audioManager.js) | 3 synced `61.20s` music stems across 9 `mixBands` + 12 event-triggered SFX |
| [`007_cursorManager.js`](_study/scripts/007_cursorManager.js) | Custom cursor (`lerpSpeed: 12`), `"SCROLL TO BEGIN ↓"` hint (`0.00–0.02`), `"DRAG TO ROTATE"` orbit ring (`0.44–0.466`) |
| [`008_postFXManager.js`](_study/scripts/008_postFXManager.js) | Camera post-FX stack: `FilmGrainEffect`, `bokeh` + `bokehFocusRange`, `bloom`, `chromaticTransition` |
| [`051_lightManager.js`](_study/scripts/051_lightManager.js) | 6 scroll-windowed light intensity shots with `0.02` fade margins |
| [`052_overlayManager.js`](_study/scripts/052_overlayManager.js) | Top-left animated SVG logo (switches dark at `0.72`) + Audio toggle button (`audio:toggleMusic`) |
| [`077_optimizeRetina.js`](_study/scripts/077_optimizeRetina.js) | Adaptive DPR scaler (`1.0–2.0`) |

### The 7 Scene Segments

| # | Scene Root | Progress Range | Key 3D Assets & Custom Shaders (44 GLSL scripts total) |
| :-: | :--- | :---: | :--- |
| 1 | `sceneSatellite` | `0.00 – 0.14` | `StarlinkV2-1.glb`, `Space-compressNOAUDIO-YTfullHD.mp4` ([`017_videoEarth.js`](_study/scripts/017_videoEarth.js)), [`061_haloSatellite.js`](_study/scripts/061_haloSatellite.js), [`071_dataScan.js`](_study/scripts/071_dataScan.js), [`103_plexus.js`](_study/scripts/103_plexus.js), [`034_satelliteLabel.js`](_study/scripts/034_satelliteLabel.js) |
| 2 | `sceneDiamondMap` | `0.14 – 0.28` | `DiamondV4.glb`, `MAP.glb`, [`029_centerDissolve.js`](_study/scripts/029_centerDissolve.js), [`060_ringPulse.js`](_study/scripts/060_ringPulse.js), [`088_spacecloud.js`](_study/scripts/088_spacecloud.js), [`030_dotGrid.js`](_study/scripts/030_dotGrid.js), [`059_mapHud.js`](_study/scripts/059_mapHud.js), [`055_trueGlass.js`](_study/scripts/055_trueGlass.js) |
| 3 | `sceneDatacenter` | `0.28 – 0.54` | `ComputeTrayJOINED.glb`, `processor.glb`, `GDX-3PODS-F2.glb`, `GDX-JOIN2 - FIXtop2.glb`, [`040_infinityFloor.js`](_study/scripts/040_infinityFloor.js), [`104_revealLightTrail.js`](_study/scripts/104_revealLightTrail.js), [`047_rackDissolve.js`](_study/scripts/047_rackDissolve.js), [`044_matrix.js`](_study/scripts/044_matrix.js) |
| 4 | `sceneChip` | `0.54 – 0.57` | `TransitionQuantum` ([`102_cubesTransition.js`](_study/scripts/102_cubesTransition.js)), [`065_nebula2.js`](_study/scripts/065_nebula2.js), [`045_lightShot.js`](_study/scripts/045_lightShot.js), [`066_chipDots.js`](_study/scripts/066_chipDots.js) |
| 5 | `sceneUI` | `0.57 – 0.71` | Offscreen `UICamera` ([`024_screenRenderTarget.js`](_study/scripts/024_screenRenderTarget.js)), [`067_cardSystem.js`](_study/scripts/067_cardSystem.js) (`card0`–`card4` + [`070_CardDesign.js`](_study/scripts/070_CardDesign.js)), [`069_UIwallpaper.js`](_study/scripts/069_UIwallpaper.js), [`072_matrixGrid.js`](_study/scripts/072_matrixGrid.js), [`091_intelligenceLayer.js`](_study/scripts/091_intelligenceLayer.js) |
| 6 | `sceneCar` | `0.71 – 0.85` | `Tesla-ready2.glb`, `CurvedScreen.glb` + `Seedance2-0_r2v_00002YTHD_lowbitrate.mp4` ([`075_videoCar.js`](_study/scripts/075_videoCar.js)), `MonitorScreen` ([`026_monitorScreenFit.js`](_study/scripts/026_monitorScreenFit.js)), [`085_steeringWheel.js`](_study/scripts/085_steeringWheel.js), [`078_emissiveFresnel.js`](_study/scripts/078_emissiveFresnel.js), [`096_pointerRipple.js`](_study/scripts/096_pointerRipple.js) |
| 7 | `sceneEnding` | `0.85 – 1.00` | [`097_endingCredits.js`](_study/scripts/097_endingCredits.js) (final credits, logo, and Replay button emitting `experience:restart`) |

---

## 4. Running the 1-1 Mirror Locally

Serve this directory over any static HTTP server — `_remake/runtime.js` automatically intercepts `/config.json` and `/2509662.json` for `location.origin`:

```bash
python3 -m http.server 8080 --directory research/reference-study
```
