# Reference Study — Code, 3D Design, Shaders & Rendering Architecture

Complete reverse-engineering breakdown of the 3D assets, PBR materials, lighting, camera choreography, dual-camera render-target portal, post-processing stack, custom GLSL shaders, and runtime code patterns extracted from `research/reference-study/`.

> Related docs: [README.md](README.md) · [AUDIO_AND_TYPOGRAPHY_RULES.md](AUDIO_AND_TYPOGRAPHY_RULES.md) · [Scene Hierarchy](_study/scene-hierarchy.txt) · [All 104 Scripts Index](_study/scripts/_INDEX.txt)

---

## 1. 3D Models & Geometry Budget (12 `.glb` Files — 638,173 Triangles Total)

PlayCanvas imports all models as pure geometry/skeleton `.glb` containers (`mats=0, imgs=0` inside the GLBs — PlayCanvas strips glTF materials on import and attaches its 61 separate PBR `StandardMaterial` assets defined in [`_remake/net/0cbb6067d5b5.json`](_remake/net/0cbb6067d5b5.json)).

| Model File | Scene | Size | Nodes / Meshes | Vertices | Triangles | Design Role |
| :--- | :--- | ---: | :---: | ---: | ---: | :--- |
| [`Tesla-ready2.glb`](files/assets/298949851/1/Tesla-ready2.glb) | `sceneCar` | 6.99 MB | 12 / 11 | 167,543 | **278,772** | Hero car (body, interior, perforated seats, dash, glass roof, animated steering wheel, Fresnel taillights) |
| [`ComputeTrayJOINED.glb`](files/assets/295657347/1/ComputeTrayJOINED.glb) | `sceneDatacenter` | 7.16 MB | 12 / 7 | 200,955 | **177,915** | Hero compute tray — flies in ([`scrollAppear`](_study/scripts/022_scrollAppear.js)), drag-rotatable ([`rotateObject`](_study/scripts/043_rotateObject.js)), burns away ([`rackDissolve`](_study/scripts/047_rackDissolve.js)) |
| [`StarlinkV2-1.glb`](files/assets/294606322/1/StarlinkV2-1.glb) | `sceneSatellite` | 3.48 MB | 15 / 14 | 96,130 | **91,153** | Satellite chassis + 12-segment daisy-chained solar wing (`Solar_panel_016 -> ... -> 027`) + `AICHIP-anchor` |
| [`GDX-3PODS-F2.glb`](files/assets/297261766/1/GDX-3PODS-F2.glb) | `sceneDatacenter` | 1.46 MB | 1 / 1 | 43,582 | **22,912** | Instanced 6x (2 columns x 3) to build the datacenter server corridor |
| [`DiamondV4.glb`](files/assets/297699331/1/DiamondV4.glb) | `sceneDiamondMap` | 1.38 MB | 10 / 9 | 41,259 | **20,427** | Layered translucent node (`layer0`–`Layer5`, `Cube_disassembled`, `Metallictop`, refractive glass `TOP`) |
| [`MAP.glb`](files/assets/298286654/1/MAP.glb) | `sceneDiamondMap` | 0.44 MB | 1 / 1 | 10,404 | **20,402** | City terrain/grid surface blended with procedural avenue grid & cloud shadows |
| [`GDX-JOIN2 - FIXtop2.glb`](files/assets/296902347/1/GDX-JOIN2%20-%20FIXtop2.glb) | `sceneDatacenter` | 0.79 MB | 1 / 1 | 23,366 | **12,396** | Overhead gantry structure of the datacenter aisle |
| [`processor.glb`](files/assets/295713684/1/processor.glb) | `sceneDatacenter` | 0.52 MB | 1 / 1 | 14,956 | **9,910** | Hero silicon chip revealed after the compute tray dissolves ([`chipAppear`](_study/scripts/046_chipAppear.js) + [`chipTransform`](_study/scripts/079_chipTransform.js)) |
| [`AutonomousDeployment.glb`](files/assets/298988831/1/AutonomousDeployment.glb) | `sceneCar` | 0.14 MB | 3 / 2 | 3,736 | **3,396** | Extruded 3D chrome title (`3Dtxt`, `metalness: 1.0`) behind the car |
| [`CurvedScreen.glb`](files/assets/298352572/1/CurvedScreen.glb) | `sceneCar` | 0.02 MB | 1 / 1 | 484 | **882** | Curved studio cyclorama playing [`Seedance2-0_r2v_00002YTHD_lowbitrate.mp4`](files/assets/297340938/1/Seedance2-0_r2v_00002YTHD_lowbitrate.mp4) |
| [`Take 001.glb`](files/assets/294606318/1/Take%20001.glb) | `sceneSatellite` | 0.06 MB | 15 / 0 | 0 | **0** | Animation-only clip (`anims=1`) driving the 12-panel solar-array unfold on `StarlinkV2-1` |
| [`triangle3D.glb`](files/assets/297721293/1/triangle3D.glb) | `sceneDatacenter` | 0.00 MB | 1 / 1 | 18 | **8** | Glowing geometric accent in the datacenter |
| **Total** | | **22.44 MB** | | **602,433** | **638,173** | |

> **Geometry budgeting trick:** Only two hero models (`Tesla-ready2.glb` + `ComputeTrayJOINED.glb`) account for **71.5%** of all scene triangles, and [`SceneManager`](_study/scripts/003_sceneManager.js) never keeps both enabled simultaneously (`dropPrevAt` / `preloadNextAt` keeps at most 2 adjacent scenes active).

---

## 2. Materials, Environment & Lighting Design

### Global Render & Environment Settings ([`2509662.json`](_remake/net/b0c3f46edc3d.json))
- **Tone Mapping & Color:** `tonemapping: 4` (ACES Filmic), `gamma_correction: 1`, `exposure: 1.0`.
- **Clustered Lighting:** `clusteredLightingEnabled: true`, `lightingCells: [8, 3, 8]`, `lightingMaxLightsPerCell: 16`, `lightingShadowAtlasResolution: 2048`.
- **IBL Skybox:** Pre-filtered studio cubemap (`Skybox.png` + 6 Basis faces `px/nx/py/ny/pz/nz copy.basis`), `skyboxIntensity: 0.8`, `skyboxRotation: [0, 0, 90]`, `global_ambient: [0.125, 0.125, 0.125]`.

### 61 PlayCanvas PBR Materials & Visual Tricks
- **Dark High-Metalness Studio Look:** Most hero surfaces use `metalness: 0.9–1.0` (`Aluminum Polished`, `Cabinet_Black`, `POD-Cabinet_Black`, `GoldCHIP`, `Mirror`, `Silver_Metal`, `Paint Gloss Black`, `3Dtxt`) so edges read crisply off the studio cubemap with minimal dynamic lights.
- **Basis Universal GPU Textures:** Heavy textures (solar panels, perforated leather, carpet, tile AO, wafer texture, baked shadows, cubemap faces) ship as `.basis` files transcoded via [`basis.wasm.wasm`](files/assets/298861848/1/basis.wasm.wasm).
- **Dynamic Refractive Glass ([`055_trueGlass.js`](_study/scripts/055_trueGlass.js)):** Attached to `DiamondV4/TOP` — uses PlayCanvas's scene-grab mip-prefiltered refraction (`useRefraction`, `roughness`, `ior`, `thickness`).
- **Baked Studio Grounding & Flare Billboards ([`098_imgcarflare.js`](_study/scripts/098_imgcarflare.js)):** Uses baked alpha shadow/reflection planes (`ShadowCar` → `shadowcar.basis`, `shadowPOD` → `reflectionPOD.basis`) and additive flare planes (`rearlightflare.webp`, `backflare.webp`) instead of costly soft shadow casters.

### 12 Scene Lights + Scroll-Keyed [`051_lightManager.js`](_study/scripts/051_lightManager.js)
- Only **3 lights cast shadows:** the main directional `Light` plus two warm datacenter `newLight` spotlights (`[1.0, 0.91, 0.75]`, intensities `4` and `2`).
- `LightManager` fades 6 scene lights on/off by scroll progress (`fade: 0.02`):
  - `lightsatellitechip`: `0.00 – 0.08` (`mul: 0.7`)
  - `Light-chip1` / `Light-chip2` / `Light-chip3`: `0.48 – 0.57` (warm gold rim lighting on `processor.glb`)
  - `Car studio Light1` / `Car studio Light2`: `0.71 – 1.00` (twin symmetric studio point lights at `x = ±23, z = 70.6`)

---

## 3. Camera Spline & The Dual-Camera Render-Target Portal

### 14 Camera Keyframes ([`009_cameraController.js`](_study/scripts/009_cameraController.js))

| Progress `t` | Position `(x, y, z)` | Pitch `rx` | Camera Motion |
| :---: | :---: | :---: | :--- |
| `0.00 -> 0.14` | `(0, 16, 8) -> (0, -15, 8)` | `0°` | Pure vertical crane drop from `sceneSatellite` to `sceneDiamondMap` |
| `0.14 -> 0.24` | `(0, -15, 8)` *(hold)* | `0°` | Camera holds while `DiamondV4` moves/shrinks into `MAP` |
| `0.24 -> 0.42` | `(0, -20, 7) -> (0, -23, -7)` | `0°` | Dips and dollies straight down the datacenter corridor (`+mouseLook` over `0.26–0.40`) |
| `0.42 -> 0.71` | **`(0, -23, -7)` *(locked)*** | `0°` | **Stationary camera for 29% of the timeline** — rack, chip, quantum cubes, and UI cards animate past the lens |
| `0.71 -> 0.75` | `(0, -23, -7) -> (0, -18, 15)` | `0° -> -20°` | Pulls out of the car dashboard display (`+mouseLook2` over `0.71–1.00`) |
| `0.75 -> 1.00` | `(0, -18, 15) -> (0, -10, 110)` | `-20° -> 0°` | Wide hero pullback revealing the Tesla, `CurvedScreen`, and `AutonomousDeployment` 3D chrome title |

### Seamless `sceneUI -> sceneCar` Live Render-Target Portal
- A second camera, **`UICamera`** (layer `1000` = `UILayer`), renders the entire `sceneUI` 3D card deck (`card0`–`card4`, `UIwallpaper`, `intelligenceLayer`) into an offscreen render target via [`024_screenRenderTarget.js`](_study/scripts/024_screenRenderTarget.js).
- That live render target is applied to `sceneCar/MonitorScreen` and matched pixel-for-pixel to the main camera frustum at `p = 0.71` by [`026_monitorScreenFit.js`](_study/scripts/026_monitorScreenFit.js).
- Scrolling past `0.71` simply dollies the main camera backward from `MonitorScreen`, smoothly collapsing the full-screen UI onto the Tesla's center display. Past `fadeEndProgress = 0.77`, `UICamera` and the screen plane switch off completely to stop extra render-target passes.

---

## 4. Post-Processing Pipeline & All 44 Custom GLSL Shaders

### Camera Post-FX Stack (on `Camera` entity)
1. **[`027_FilmGrainEffect.js`](_study/scripts/027_FilmGrainEffect.js):** 24 fps film grain (`intensity: 0.02`).
2. **[`041_bokeh.js`](_study/scripts/041_bokeh.js) + [`042_bokehFocusRange.js`](_study/scripts/042_bokehFocusRange.js):** Scroll-gated depth-of-field (`p in [0.40, 0.556]`), rack-focusing from `ComputeTrayJOINED` to `processor` at `p = 0.468` (`blend: 0.0054`).
3. **[`037_satelliteFeed.js`](_study/scripts/037_satelliteFeed.js):** Optical barrel lens distortion (`-0.3`), chromatic aberration (`1.0`), and vignette (`0.35`) over `p in [0.21, 0.25]`.
4. **[`089_chromaticTransition.js`](_study/scripts/089_chromaticTransition.js):** Radial displacement + chromatic split + white flash dip.
5. **[`102_cubesTransition.js`](_study/scripts/102_cubesTransition.js):** 3 instances (`TransitionSatellite` `0.065–0.12`, `TransitionMap` `0.245–0.26`, `TransitionQuantum` `0.54–0.57`) — blue-noise + mosaic-displacement wave transition with chromatic aberration (`3–12`).
6. **[`076_bloom.js`](_study/scripts/076_bloom.js):** Present on `Camera` (`enabled: false` — glow is implemented via cheaper dedicated additive shaders).

### Signature Custom GLSL Shaders by Scene (44 GLSL Scripts Total)

| Scene | Key Shader Scripts | Technique |
| :--- | :--- | :--- |
| **Satellite** (`0.00–0.14`) | [`017_videoEarth.js`](_study/scripts/017_videoEarth.js), [`061_haloSatellite.js`](_study/scripts/061_haloSatellite.js), [`071_dataScan.js`](_study/scripts/071_dataScan.js), [`103_plexus.js`](_study/scripts/103_plexus.js), [`087_gradientPlane.js`](_study/scripts/087_gradientPlane.js), [`083_glow.js`](_study/scripts/083_glow.js) | Streaming MP4 backdrop with edge-fade shader, screen-tracked chromatic lens flare, noisy holographic scan sweep, 32 KB GPU point-cloud + wireframe plexus shell |
| **Diamond & Map** (`0.14–0.28`) | [`029_centerDissolve.js`](_study/scripts/029_centerDissolve.js), [`060_ringPulse.js`](_study/scripts/060_ringPulse.js), [`088_spacecloud.js`](_study/scripts/088_spacecloud.js), [`095_mapClouds.js`](_study/scripts/095_mapClouds.js), [`058_infraGrid.js`](_study/scripts/058_infraGrid.js), [`094_infraGridMap.js`](_study/scripts/094_infraGridMap.js), [`056_datalightDiamond.js`](_study/scripts/056_datalightDiamond.js), [`030_dotGrid.js`](_study/scripts/030_dotGrid.js), [`092_mapblend.js`](_study/scripts/092_mapblend.js) | Radial dissolve, normal-mapped shockwave ring, FBM volumetric cloud sheets with interactive pointer brush (`uBrush`, `uBrushV`), procedural pulsing city street/avenue grid, fiber-optic light bundles |
| **Datacenter & Chip** (`0.28–0.57`) | [`040_infinityFloor.js`](_study/scripts/040_infinityFloor.js), [`104_revealLightTrail.js`](_study/scripts/104_revealLightTrail.js), [`047_rackDissolve.js`](_study/scripts/047_rackDissolve.js), [`079_chipTransform.js`](_study/scripts/079_chipTransform.js), [`082_chipDissolve.js`](_study/scripts/082_chipDissolve.js), [`044_matrix.js`](_study/scripts/044_matrix.js), [`057_dustLight.js`](_study/scripts/057_dustLight.js), [`065_nebula2.js`](_study/scripts/065_nebula2.js), [`045_lightShot.js`](_study/scripts/045_lightShot.js), [`066_chipDots.js`](_study/scripts/066_chipDots.js) | Distance-faded infinite floor + reactive floor light trails, PBR shader-chunk burn dissolve (`uBurnColor`/`uBurnGlow`), 3D shattering/imploding chip blocks (`uBlockSize`/`uImplosion`/`uSpin`), corridor matrix rain, dust motes, plasma nebula, cursor light bolts |
| **UI & Car** (`0.57–0.85`) | [`069_UIwallpaper.js`](_study/scripts/069_UIwallpaper.js), [`072_matrixGrid.js`](_study/scripts/072_matrixGrid.js), [`070_CardDesign.js`](_study/scripts/070_CardDesign.js), [`091_intelligenceLayer.js`](_study/scripts/091_intelligenceLayer.js), [`075_videoCar.js`](_study/scripts/075_videoCar.js), [`078_emissiveFresnel.js`](_study/scripts/078_emissiveFresnel.js), [`096_pointerRipple.js`](_study/scripts/096_pointerRipple.js), [`081_solidBackground.js`](_study/scripts/081_solidBackground.js) | Curved arc-light wallpaper, moiré pixel-grid transition veil (`223`/`458` density), Canvas2D-textured glass SDF cards, Gaussian blur fade text, 3-stop Fresnel taillights, interactive chromatic pointer trail |

---

## 5. Non-Blocking Loader & Core Engineering Patterns

1. **Web Worker Logo Preloader ([`__loading__.js`](__loading__.js)):** Renders the animated loading logo inside an **`OffscreenCanvas` Web Worker** so the splash stays smooth at 60 fps even while PlayCanvas asset decoding and WebGL shader compilation freeze the main thread.
2. **Two-Phase Progress + Creep (`ASSET_SHARE = 0.35`):** Asset downloads map only to `0% -> 35%`; the remaining `35% -> 99%` tracks [`SceneManager`](_study/scripts/003_sceneManager.js)'s 14-step shader warm-up walk (`warmup:progress`) blended with exponential creep (`CREEP_TAU_MS = 8000`) so the readout never stalls. After `warmup:done`, it waits `REVEAL_SETTLE_MS = 800ms` before opening the compositor curtains (`translateY`, `1600ms`).
3. **Piecewise Scroll Stretching ([`004_scrollManager.js`](_study/scripts/004_scrollManager.js)):** Maps raw scroll pixels (`32,000 px` desktop / `4,000 px` touch) through 5 `stretchBands` (`1.5x–2.5x` slower scroll on dense beats), gated behind a `1,200 px` `introGate` fly-in and magnetic `snapPoints` (`1.0s` idle delay, `±0.014` pull range).
4. **Pure EventBus Decoupling ([`001_EventBus.js`](_study/scripts/001_EventBus.js)):** 64 scripts subscribe independently to `scroll:progress` and evaluate their own `[startProgress, endProgress]` windows declaratively, keeping the entire 3D experience scrubbable forward and backward.
