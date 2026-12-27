# Halcyon — Full Knowledge Transfer

This document captures everything: analysis, decisions, sub-agent prompts, ideas, workflow,
architecture reasoning. Written so the next session on any device picks up with zero context loss.

---

## 1. What Halcyon is right now (commit `c230a99`)

A scroll-driven WebGL showcase. You scroll — the camera descends from orbit over Earth down
toward Kuala Lumpur. Three NASA satellite models orbit overhead. The whole experience runs in
a browser with no server.

**Live:** https://halcyon-xy.vercel.app/  
**Repo:** https://github.com/7YMERA/halcyon  
**Local:** `C:\Dev\halcyon` (clone also existed at `C:\Users\eagle\halcyon` from earlier)

### Stack right now
- **3D engine:** PlayCanvas 2.24.1 (npm, ESM) — just migrated from Three.js
- **UI layer:** React 19 (overlay on top of the canvas)
- **Scroll:** Lenis 1.x + GSAP ScrollTrigger
- **Animations:** GSAP 3
- **Build:** Vite 8 + @vitejs/plugin-react
- **Deploy:** Vercel (auto from main branch)
- **Fonts:** Inter Tight Variable + JetBrains Mono Variable (Fontsource)

---

## 2. The full session history — what was tried and why

### Phase 1: Original Three.js scene
The repo started as a Three.js scene. Had: custom planet GLSL shader, KL skyline models
(Petronas, Menara KL, Merdeka 118, Exchange 106), NASA satellites, great-circle arcs, nebula,
comets, anatomy exploded-view section. Full HANDOFF.md described it.

### Phase 2: React UI layer added
Migrated all HTML UI overlays (curtain, HUD, probe, anatomy) into React 19 components.
Used `flushSync` from react-dom to render synchronously before main.js queries DOM nodes.
Bridge pattern: `bridge.actions.X?.()` is the ONLY channel between vanilla JS and React.

### Phase 3: Motion concepts from aimirah.me
Studied https://github.com/strdst7/aimirah.me (GPL-3.0 — no code copied, techniques only).
Added: custom cursor (dot + elastic ring), shooting comets, hover re-scramble per letter,
ghost vertical text, faint grid rules, preloader ease `1-(1-t)^2.4`.

### Phase 4: Opus audit
Launched a sub-agent to audit the codebase. Found and fixed:
- cursor:none missing (native cursor showed under custom cursor)
- Web Audio automation queue flooding (cancel before every setTargetAtTime)
- Z-fighting on glass/body meshes (polygonOffset on glass material)
- 4x MSAA on HiDPI (now 2x when dpr>1.5)
- poseCam fov/aspect not synced
- Bloom at 75% resolution

### Phase 5: react-bits components adapted
Studied https://github.com/DavidHDev/react-bits. Adapted to vanilla JS (Halcyon is not React-based for 3D):
- RGB glitch on HALCYON title hover (cyan+gold colour-shifted slices via CSS vars + rAF)
- Magnet spring physics on "Begin descent" button (Hooke's law: K=170, D=16)
- Wave ease on chapter reveals: `1 - cos(t×π×1.5) × (1-t)^1.2`

### Phase 6: Curtain direction changed
Changed from left/right split to top/bottom. Seam is now horizontal, fills left→right as
data loads. Top half slides up, bottom half drops down on "Begin descent" click.

### Phase 7: Musical decrypting audio system
Complete audio redesign. Removed noise buffer approach, replaced with oscillators:
- `playGlyphBeep()`: square-wave pentatonic scan during random glyph phase
- `playLockTone(progress)`: ascending sine notes from DECODE_FREQS as letters lock
- `playDecodeComplete()`: C major arpeggio (C5→E5→G5) on full text resolve
- `playWordTone(index)`: C major warmth per word on heading reveals (later removed — sounded like jingle bells on scroll)
- Ambient drone: 3 oscillators + LFO through lowpass, shifts with scroll depth

### Phase 8: Cesium detour
Added CesiumJS for a real photorealistic Earth. Had: real satellite imagery, real KL coordinates,
altitude-driven camera. KL skyline removed. Cesium ion token obtained (JWT for account ID 550456).
Then reverted back to Three.js (and later PlayCanvas) because Cesium is too heavy and the custom
shaders look better.

### Phase 9: PlayCanvas migration (current)
Complete replacement of Three.js main scene with PlayCanvas 2.24.1. The lab page (lab.html)
still uses Three.js. Main page uses PlayCanvas.

---

## 3. Full mirage-miii analysis (from Playwright deep scan)

**What it is:** PlayCanvas 2.23.3 application. A product showcase for kdmirah's AI products.
NOT a scroll-driven earth descent — it's a **camera-keyframe** showcase with 7 distinct scenes.

### Technical fingerprint
```
Engine:          PlayCanvas 2.23.3
Graphics:        WebGL2
Resolution:      1440×900 FILL_WINDOW AUTO
Camera FOV:      45° (tighter than our 56°)
Camera BG:       #1e1e1e (warm dark charcoal)
Assets:          353 total
  Scripts:       107
  GLB models:    11 containers → 12 models
  Materials:     61
  Textures:      36
  Audio:         17 OGG files
  WASM:          1 (Draco decoder)
Total download:  52.5 MB
Warm-up time:    11 seconds (walks all 14 keyframes to pre-compile shaders)
```

### The 7 scenes and scroll ranges
```javascript
{ name: "sceneSatellite",  start: 0,    end: 0.14 }
{ name: "sceneDiamondMap", start: 0.14, end: 0.28 }
{ name: "sceneDatacenter", start: 0.28, end: 0.54 }
{ name: "sceneChip",       start: 0.54, end: 0.57 }
{ name: "sceneUI",         start: 0.57, end: 0.71 }
{ name: "sceneCar",        start: 0.71, end: 0.85 }
{ name: "sceneEnding",     start: 0.85, end: 1.0  }
```

### The 14 camera keyframes (EXACT from source)
```javascript
CameraController.KEYFRAMES = [
  { t: 0,    x: 0, y: 16,  z: 8   },
  { t: 0.14, x: 0, y: -15, z: 8   },
  { t: 0.24, x: 0, y: -15, z: 8   },
  { t: 0.26, x: 0, y: -20, z: 7   },
  { t: 0.28, x: 0, y: -23, z: 4   },
  { t: 0.42, x: 0, y: -23, z: -7  },
  { t: 0.54, x: 0, y: -23, z: -7  },
  { t: 0.58, x: 0, y: -23, z: -7  },
  { t: 0.66, x: 0, y: -23, z: -7  },
  { t: 0.71, x: 0, y: -23, z: -7  },
  { t: 0.75, x: 0, y: -18, z: 15,  rx: -20 },
  { t: 0.80, x: 0, y: -10, z: 110, rx: 0   },
  { t: 0.85, x: 0, y: -10, z: 110, rx: 0   },
  { t: 1,    x: 0, y: -10, z: 110, rx: 0   },
]
```
These are LOCAL positions within each scene's coordinate system, not world-space coordinates.
The camera uses Catmull-Rom tangents pre-computed at init. Mouse look is applied as an overlay
on top of the keyframe position (smoothed at lerp factor `1-(1-smoothing)^(60*dt)`).

### Every named script (from globals + scene graph)
```
EventBus         — simple pub/sub for all inter-script communication
SceneManager     — activates/deactivates scene entities based on scroll range
ScrollManager    — raw scroll → smoothed progress (24000px for full 0→1)
CameraController — 14-keyframe Catmull-Rom path + 2 mouse-look zones
AudioManager     — 17 OGG audio slots, named (e.g. "satellite")
LightManager     — 6 managed lights
PostFXManager    — FilmGrain + Bokeh + ChromaticTransition on camera
OptimizeRetina   — DPR management

HaloSatellite    — Lens flare/halo that follows satellite screen position.
                   Full-screen shader. Chromatic spread, parallax shift with mouse.
                   Parameters: intensity, tint, flareSize, contrast, chroma, parallaxShift.

DataScan         — Circular scan reveal on StandardMaterials driven by cursor proximity.
                   Applies to all render children. Organic edge noise (fbm).
                   Parameters: radius, softness, boundaryHaze, smoothing, speedRef.

Plexus           — 80 drifting points in a sphere around the satellite, connected by
                   lines when within connectionDistance. Points drift via per-point seed.
                   Parameters: pointCount, radiusSmall, radiusBig, connectionDistance,
                   maxLinks, driftAmount, driftSpeed, color, lineWidth.

RingPulse        — Single expanding ring fired at a scroll progress threshold.
                   Parameters: startProgress, duration, maxRadius, ringWidth, color,
                   strength, decay, additive.

Spacecloud       — Noise-based cloud plane. FBM noise, horizontal stretch, wind drift,
                   patch isolation. Parameters: colorA, colorB, noiseScale, stretch,
                   wind, patchIsolation, coverBottom, coverTop.

EmissiveFresnel  — Rim glow on 3D model edges (Tesla tail lights, etc.)
ChipDots         — Circuit board dot pattern
ChipTransform    — Chip transformation animation
ChipDissolve     — Chip dissolve effect
MatrixGrid       — Matrix rain/grid background
InfraGrid        — HUD infrastructure grid overlay
InfraGridMap     — Grid on the 3D map
MapHud           — Map HUD data overlay
MapBlend3D       — 3D map blend
MapClouds        — Cloud layer on the map
CloudShadows     — Cloud shadow casting
IntelligenceLayer — Intelligence data overlay (card UI)
CardSystem       — Card management with hover states
CardHover        — Card hover interaction
CardDesign       — Individual card appearance
CardZeroFollow   — Card zero tracking
UIWallpaper      — UI background
Nebula / Nebula2 — Procedural nebula planes
Spacecloud ×3    — Three cloud deck layers at different parallax depths
DotGrid          — Dot grid background texture
GradientPlane    — Gradient quad
SolidBackground  — Scene background management
ShaderFade       — Fade transition between shaders
CubesTransition  — Cube flip transition between scenes
ChromaticTransition — Chromatic aberration transition
TextScramble     — Per-character text scramble (same as Halcyon's)
TypeWriter       — Typewriter text animation
TextCenterFade   — Center-out text fade
TextBlur         — Text blur effect
HudText          — HUD text display (3D labels near satellites)
WorldText        — 3D world-space text
SatelliteMover   — Animated satellite orbital movement
SatelliteLabel   — Label that follows satellite
MouseParallax    — Mouse-driven parallax offset
ScrollRotate     — Scroll-driven rotation
ObjectFade       — Entity opacity fade
CenterDissolve   — Center dissolve effect
VideoEarth       — Video plane (the Earth video background)
VideoCar         — Video on the Tesla curved screen
SteeringWheel    — Animated steering wheel
RevealLightTrail — Light that sweeps across the floor to reveal it
InfinityFloor    — Infinite floor plane
ImgCarFlare      — Image-based car lens flare
ImgPlane         — Image display plane
PointerRipple    — Ripple effect following cursor
DiamondMover     — Animated diamond movement
DiamondLabel     — Label near diamond
GlassEffect (TrueGlass) — Glass material shader
DataLights (DatalightDiamond) — Data visualization lights
DustLight        — Particle dust with light
Glow             — Self-illuminating glow on geometry
Bloom            — Post-processing bloom effect
ComputeGaussian  — Gaussian blur computation
OptimizeRetina   — Retina DPR optimization
EndingCredits    — End credits overlay
```

### Typography and palette
```
Fonts:      "General Sans" (from api.fontshare.com) + "JetBrains Mono"
Display:    96px font-size for wordmark
Headings:   42px
Body:       16px
Colors:
  Background:  #1e1e1e (warm dark charcoal — NOT pure black)
  Text:        rgb(255,255,255) + rgb(196,199,199) (warm grey)
  Accent:      #1d292c (very dark teal, barely visible)
  NO bright accent colors in CSS — all color in WebGL
```

### Audio pattern
17 named OGG audio slots. Sound fires on specific events, not on generic scroll.
Key named slot: "satellite" (mentioned in warning). The AudioManager has a slot system —
you call `audioManager.play("satellite")` and it plays the matching OGG.

### Scroll system (from ScrollManager source)
```javascript
totalScrollPx:    24000  // full 0→1 range
touchScrollPx:    4000   // finger travel on mobile
lerpSpeed:        0.1    // smoothing
snapPoints:       [0.46, 0.54]  // snap-to progress values
snapRange:        0.02
introGate:        true   // holds at 0 until satellite flies in
introScrollPx:    1200   // scroll to fly satellite in
```
Stretch bands allow certain progress ranges to feel slower (more scroll for less progress).

---

## 4. PlayCanvas 2.24.1 API — what I know precisely

```javascript
import * as pc from 'playcanvas'; // ESM, Vite handles it

// Synchronous app creation (WebGL2, no async needed)
const app = new pc.Application(canvas, {
  mouse: new pc.Mouse(canvas),
  keyboard: new pc.Keyboard(window),
});
app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
app.setCanvasResolution(pc.RESOLUTION_AUTO);
app.start();

// Entities
const e = new pc.Entity('name');
e.addComponent('camera', { fov: 45, nearClip: 5, farClip: 40000,
  clearColor: new pc.Color(r, g, b) });
e.addComponent('render', { type: 'sphere', material: mat }); // radius 0.5 default
e.addComponent('light', { type: 'directional', color: ..., intensity: 1 });
e.setPosition(x, y, z);
e.setLocalScale(x, y, z); // sphere radius R → scale R*2
e.lookAt(targetVec3, upVec3); // from pc.GraphNode
app.root.addChild(e);

// Custom shader
const shader = new pc.Shader(app.graphicsDevice, {
  attributes: { aPosition: pc.SEMANTIC_POSITION, aNormal: pc.SEMANTIC_NORMAL },
  vshader: vertGLSL,
  fshader: fragGLSL,
});
const mat = new pc.Material();
mat.shader = shader;
mat.cull = pc.CULLFACE_NONE;
mat.blendType = pc.BLEND_NONE; // or BLEND_NORMAL, BLEND_ADDITIVEALPHA
mat.depthWrite = true;
mat.setParameter('uKey', [r, g, b]);    // vec3
mat.setParameter('uTex', texture);      // sampler2D
mat.update(); // call after all setParameter calls

// Texture from canvas
const tex = new pc.Texture(app.graphicsDevice, {
  width: canvas.width, height: canvas.height,
  format: pc.PIXELFORMAT_RGBA8, mipmaps: true,
  minFilter: pc.FILTER_LINEAR_MIPMAP_LINEAR, magFilter: pc.FILTER_LINEAR,
  anisotropy: 8, addressU: pc.ADDRESS_REPEAT, addressV: pc.ADDRESS_CLAMP_TO_EDGE,
});
tex.setSource(canvas); // canvas element

// GLB loading
const asset = new pc.Asset('name', 'container', { url: `${base}models/gpm.glb` });
app.assets.add(asset);
app.assets.load(asset);
asset.on('load', (a) => {
  const entity = a.resource.instantiateRenderEntity();
  app.root.addChild(entity);
});

// Draco config (before loading compressed GLBs)
pc.WasmModule.setConfig('DracoDecoderModule', {
  glueUrl: `${base}draco/draco_wasm_wrapper.js`,
  wasmUrl: `${base}draco/draco_decoder.wasm`,
  jsFallbackUrl: `${base}draco/draco_decoder.js`,
});

// GLSL uniform names (PlayCanvas built-ins in vertex shader)
// matrix_model        — model matrix (mat4)
// matrix_viewProjection — combined VP matrix (mat4)
// (cameraPosition is NOT built-in — pass as uCamPos custom uniform)

// Per-frame loop
app.on('update', (dt) => { /* runs every frame */ });

// Vec3 operations
const v = new pc.Vec3(x, y, z);
v.clone(); v.normalize(); v.scale(s);
v.add(other); v.sub2(a, b); v.lerp(a, b, t);
v.cross(a, b); v.dot(other); v.length();
v.addScaled(dir, scale); // v += dir * scale (useful!)
```

### Porting Three.js GLSL to PlayCanvas
```glsl
// THREE.JS vertex shader     →   PLAYCANVAS vertex shader
attribute vec3 position       →   attribute vec3 aPosition
attribute vec3 normal         →   attribute vec3 aNormal
attribute vec2 uv             →   attribute vec2 aUv0
uniform mat4 modelMatrix      →   uniform mat4 matrix_model
projectionMatrix * viewMatrix →   matrix_viewProjection
cameraPosition (built-in)     →   uniform vec3 uCamPos (custom, set each frame)
```

---

## 5. The sub-agent prompt used to build the PlayCanvas scene

The sub-agent received:
1. All source files as context (earth.js, scene.js, satellites.js, network.js, space.js, theme.js, main.js, package.json)
2. This exact prompt:

```
Build a complete PlayCanvas 2.24.1 scene for Halcyon.
PlayCanvas is already installed (version 2.24.1 ESM).

Files to create:
- src/playcanvas/PCScene.js  — main factory, same interface as old scene.js
- src/playcanvas/PCEarth.js  — Earth sphere + clouds + halo, GLSL ported from earth.js
- src/playcanvas/PCSky.js    — 5500-star field + procedural nebula
- src/playcanvas/PCNetwork.js — 20 city-pair arcs + orbital rings
- src/playcanvas/PCSatellites.js — GPM/TRMM/AIM GLBs with Draco + beam lines
- src/playcanvas/PCPost.js   — stub

The createPCScene(canvas, { reduced }) function must return:
  { state, update(time, dt), resize(), loadAssets(base, onProgress), buildingAvailable: () => false }
State shape: { progress, velocity, altitude, lat, lon, anat, landmark, swap, band, hover,
  pointerActive, intro, mouse: { set(x,y) } }

Camera path: same CatmullRom descent from earth.js (R=3000, ALT_END=87, PHI_SPAN=0.147).
Port GLSL from earth.js: position→aPosition, modelMatrix→matrix_model,
  projectionMatrix*viewMatrix→matrix_viewProjection, cameraPosition→uCamPos custom uniform.
Draco config before GLB loading using public/draco/ path.
Only change main.js: swap createScene import for createPCScene.
Build, fix errors, commit, push.
```

### What the sub-agent actually built

**PCScene.js** (11.5KB):
- Synchronous `new pc.Application(canvas, { mouse, keyboard })`
- Same 73-step CatmullRom path as Three.js scene.js (ALT_END=87, PHI_SPAN=0.147, R=3000)
- Camera lookAt using `entity.lookAt(look, up)` where up = radial direction
- `app.on('update', ...)` loop reads `state.progress` each frame
- State object with same shape as Three.js scene

**PCEarth.js** (12.1KB):
- Planet sphere: custom shader, GLSL ported from earth.js
- Cloud sphere at R+260, transparent, BLEND_NORMAL
- Atmosphere halo at R+380, additive blending, backface cull
- Textures created from canvas elements (same buildMasks approach)
- uCamPos updated each frame from camera position

**PCSky.js** (6.3KB):
- Nebula: 20,000-unit sphere, inside render, procedural GLSL, additive
- Starfield: custom vertex buffer with PRIMITIVE_POINTS, attributes: position/seed/size/warm
- Sky group tracks camera position each frame (no parallax)

**PCNetwork.js** (9KB):
- All 20 city-pair great-circle arcs (from CITIES array in earth.js)
- Custom vertex buffer with PRIMITIVE_LINES, pulsing uTime animation
- 2 orbital rings with satellite point clouds
- Fades out when progress > 0.5

**PCSatellites.js** (8.5KB):
- Configures Draco decoder from public/draco/
- Loads GPM/TRMM/AIM via pc.Asset + instantiateRenderEntity()
- Dynamic beam line buffers (PRIMITIVE_LINES) satellite → target city
- Fade when progress > 0.55

**main.js change:** One line — `import { createPCScene }` instead of `import { createScene }`

---

## 6. What's known to NOT be working yet

1. **PlayCanvas scene may render blank** — not tested on real GPU yet. The sub-agent built
   and compiled but the actual visual output on screen is unknown. Check the console for errors
   first thing on the next session.

2. **HaloSatellite effect not built** — mirage-miii's most distinctive visual (the lens flare
   around satellites) is not implemented. It needs a fullscreen shader that projects the
   satellite to screen space. See §8 for implementation plan.

3. **Plexus effect not built** — the constellation lines around the satellite.

4. **DataScan not built** — cursor-driven scan reveal on the satellite mesh.

5. **Post-processing** — PCPost.js is a stub. Bloom, chromatic aberration, film grain
   not yet wired.

6. **Camera lookAt may be wrong** — PlayCanvas's `lookAt` might behave differently at the
   camera tilt/roll points in the descent. The initial tilt (`camera.rotateZ(-0.38 * ...)`)
   from the Three.js code is not ported.

7. **Anatomy section dormant** — KL skyline on hold. The anatomy UI (Anatomy.jsx) is in the
   React tree but never shown because buildingAvailable() always returns false.

---

## 7. The full Halcyon file map (current state)

```
src/
  main.js                 ← Entry: React mount, Lenis scroll, GSAP, text effects, audio
  scrollState.js          ← { progress, velocity } shared mutable object (unused now that
                             main.js drives stage.state directly)
  style.css               ← All CSS: curtain, HUD, chapters, cursor, ghost text, grid

  playcanvas/             ← NEW: PlayCanvas scene (replaces Three.js for main page)
    PCScene.js            ← Main factory (createPCScene)
    PCEarth.js            ← Earth + clouds + halo
    PCSky.js              ← Stars + nebula
    PCNetwork.js          ← Great-circle arcs
    PCSatellites.js       ← NASA satellites
    PCPost.js             ← Stub

  cesium/                 ← DEAD: from Cesium detour, can delete
    Globe.jsx
    satellites.js

  ui/                     ← React overlay layer
    App.jsx               ← Root: Curtain + Hud + Probe + Anatomy + Cursor
    Aurora.jsx            ← WebGL2 aurora (react-bits adapted)
    Curtain.jsx           ← Loading curtain with Aurora bg
    Hud.jsx               ← Top nav + bottom telemetry
    Probe.jsx             ← City hover tooltip (UNPOPULATED — no raycasting in PC yet)
    Anatomy.jsx           ← Anatomy overlay (DORMANT — KL skyline on hold)
    Cursor.jsx            ← Dot + ring cursor
    bridge.js             ← bridge.actions bus
    mount.jsx             ← flushSync React mount

  // THREE.JS FILES — kept for lab.html, do not delete
  scene.js earth.js city.js network.js satellites.js space.js assembly.js post.js theme.js

  lab.js lab.css          ← Standalone particle morph lab (untouched Three.js)

public/
  models/                 ← gpm.glb, trmm.glb, aim.glb + KL skyline JSONs
  draco/                  ← Draco decoder (used by PlayCanvas WasmModule)

research/
  KNOWLEDGE_TRANSFER.md   ← This file
  PLAYCANVAS_NOTES.md     ← PlayCanvas-specific implementation notes
  mirage-analysis/        ← Full Playwright scan of mirage-miii
    scan.js               ← The scan tool
    scan/report.json      ← Full analysis report
    scan/scene-graph.txt  ← All 142 PlayCanvas entities + scripts
    scan/source/          ← Captured mirage-miii source files
    scan/screens/         ← 14 scroll screenshots
    scan/tour/            ← 18 tour screenshots + recordings
```

---

## 8. Implementation plan for the remaining mirage-miii effects

### HaloSatellite (highest visual impact)

The effect: a fullscreen lens flare centered on the satellite's screen position.
Implementation in PlayCanvas:

```javascript
// 1. Get satellite world position
// 2. Project to screen space
const screenPos = new pc.Vec2();
camera.worldToScreen(satWorldPos, screenPos);
// screenPos is 0..canvas.width, 0..canvas.height

// 3. Apply as UV offset to a fullscreen quad shader
// The shader draws concentric rings, ghosts, and a bright core
// centered on (screenPos.x / canvas.width, screenPos.y / canvas.height)
```

The fullscreen quad approach:
- Create a quad that covers the entire screen in clip space
- Vertex shader: output at clip-space corners (-1,-1 to 1,1)
- Fragment shader: compute distance from screen-space satellite position,
  draw rings, apply chromatic aberration (sample at R/G/B offsets)
- Blend mode: additive

Mirage-miii's specific parameters (from source):
```javascript
intensity:      1.0
tint:           [1, 0.86, 0.71]  // warm gold
flareSize:      1.0
contrast:       1.0
colorWash:      0.1
chroma:         1.0              // chromatic spread
parallaxShift:  22px             // cursor drift
mouseIntensity: 0.35
smoothing:      0.08
```

### Plexus

80 points in a sphere around the satellite. Points drift with per-seed noise.
Lines drawn between points within `connectionDistance` (max `maxLinks` per point).

```javascript
// Per frame:
// 1. Update point positions: pos = restPos + noise(seed, time) * driftAmount
// 2. Build line buffer: for each pair within connectionDistance, add a line
// 3. Upload buffer to GPU

// The line brightness fades based on distance: closer = brighter
// Node crosses ('+') at each point position
```

### DataScan

Cursor-driven circular reveal on the satellite mesh. Applies a scan circle
that shows the satellite as the cursor approaches it. The scan uses a custom
shader parameter on each mesh's material.

For PlayCanvas this requires intercepting the StandardMaterials of the loaded
GLB and replacing/augmenting them with a custom shader that includes the scan
mask logic.

### RingPulse

A single expanding ring that fires when scroll reaches a threshold.
Simple: create a torus mesh, animate `uRadius` from 0 to `maxRadius` over
`duration` seconds, fade opacity as it expands.

### Post-processing (bloom + grain + chromatic)

PlayCanvas 2.x has a camera `FrameGraph` system for post-processing.
The simplest approach: render to a render target, then apply effects
as full-screen passes.

For bloom: `pc.BloomEffect` might exist in the scripts. Otherwise manual:
1. Downsample bright pixels to half-res target
2. Gaussian blur horizontally then vertically
3. Additive blend back onto main image

For film grain: a full-screen quad with `hash(uv + uTime)` noise overlay.

For chromatic aberration: sample R, G, B at slightly offset UVs.

---

## 9. Things to try next (priority order)

1. **Verify the PlayCanvas scene actually renders** — open localhost:5173, check console,
   confirm Earth/stars/satellites show up. The build passes but visual output is unverified.

2. **Camera orientation fix** — the Three.js scene had a tilt at the start of descent
   (`camera.rotateZ(-0.38 * smoothstep(p, 0, 0.3))`) that isn't ported. The opening shot
   may look different. Fix in PCScene.js update().

3. **HaloSatellite** — most visible improvement. Fullscreen additive lens flare on GPM.

4. **Plexus** — constellation lines around the satellite, adds "alive" feel.

5. **General Sans font** — mirage-miii's text looks better partly because of this font.
   It's free from Fontshare: `@import url('https://api.fontshare.com/v2/css?f[]=general-sans@400,500,600&display=swap')`
   Add to style.css. Use for display/heading text, keep JetBrains Mono for telemetry.

6. **FOV: 56→45** — tighter, more cinematic. Change in PCScene.js camera component.

7. **Background: #050716→#0d0d12** — slightly warmer, less blue-purple.

8. **KL skyline re-integration** — the city.js models are still in public/models/.
   In PlayCanvas, load them as GLTF containers (they're JSON, not GLB — need conversion
   or a custom loader). This is a bigger project.

9. **Post-processing** — bloom + grain at minimum.

10. **City-hover raycasting** — the Probe tooltip is wired but main.js doesn't use
    PlayCanvas's picking API. Use `app.scene.pick(x, y)` or project CITIES to screen.

---

## 10. Architecture decisions and why they were made

### Why React for the UI layer
The 3D engine (Three.js or PlayCanvas) renders to a canvas. React overlays fixed-position
divs on top. This is the cleanest separation: 3D engine owns nothing about UI, React owns
nothing about 3D. The bridge.js object is the ONLY communication channel.

### Why flushSync
React 19's `createRoot(...).render(...)` is asynchronous. `flushSync` forces synchronous
render, so `main.js` can call `document.getElementById('hud-alt')` immediately after
mounting React without waiting for a tick. Without flushSync the DOM nodes don't exist
yet when main.js tries to reference them.

### Why not migrate Three.js to R3F (React Three Fiber)
R3F is a React renderer for Three.js. Migrating to it doesn't make the 3D look better —
same shaders, same geometry, same post-processing. It's a code quality improvement,
not a visual improvement. The user's time is better spent on visual effects.

### Why PlayCanvas now instead of Three.js
Mirage-miii (the design reference) uses PlayCanvas. By using the same engine, the
PlayCanvas script patterns from mirage-miii's source code (HaloSatellite, DataScan,
Plexus etc.) can be studied and re-implemented more directly. The API surface is
similar enough that the existing GLSL shaders port with minor changes.

### Why not PlayCanvas Editor
The PlayCanvas Editor (cloud.playcanvas.com) is a visual scene builder with asset
hosting on their CDN. Using it would require uploading all assets there and building
in their cloud environment — incompatible with Vercel/Vite deployment. The npm package
approach (code-only, same Vite build) keeps full control.

### Why keep Three.js files
lab.js uses earth.js, city.js, theme.js, post.js. These are needed for the particle
lab page (lab.html). Do not delete them even though the main page no longer imports them.

### Why CatmullRom over PlayCanvas keyframes
Mirage-miii's keyframe system is for their product showcase (7 static scenes, 14 poses).
Halcyon needs a continuous descent — a smooth path from orbit to ground. CatmullRom gives
sub-pixel smooth interpolation across 73 points. PlayCanvas keyframe system is designed
for discrete scene transitions, not fluid camera paths.

---

## 11. Known working commands

```bash
# Local dev
cd C:\Dev\halcyon
npm install
npm run dev        # → http://localhost:5173

# Build
npm run build
npm run preview    # → http://localhost:4173

# Git (identity pre-configured in this clone)
git add -A
git commit -m "message"
git push origin main   # Vercel auto-deploys on push

# Git identity
git config user.email "7ymera@users.noreply.github.com"
git config user.name "7YMERA"
```

---

## 12. External accounts and tokens

- **Cesium ion:** Account ID 550456. Token in `C:\Dev\halcyon\.env` (gitignored).
  For Vercel: set `VITE_CESIUM_ION_TOKEN` in Project → Settings → Environment Variables.
  Token starts with `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` (never commit).
- **Vercel:** Auto-deploys from main. Project: halcyon (halcyon-xy.vercel.app).

---

## 13. References used this session

| Resource | What it gave us |
|---|---|
| https://mirage-miii.vercel.app/ | Design reference — PlayCanvas scene with HaloSatellite, DataScan, Plexus, 14 camera keyframes |
| https://github.com/strdst7/aimirah.me | Motion techniques: cursor, scramble, comet starfield, hover effects (GPL-3.0 — do not copy) |
| https://github.com/DavidHDev/react-bits | Aurora, SplashCursor, Particles, GlitchText, Magnet, SplitText — adapted to vanilla JS |
| https://github.com/pmndrs/react-three-fiber | Studied but not used — migrating Three.js scene to R3F adds no visual quality |
| https://github.com/CesiumGS/cesium | Used briefly for real Earth imagery — reverted, too heavy, shaders look better |
| https://github.com/pascalorg/editor | Studied — a 3D architecture BIM tool, not design inspiration |
| https://github.com/nextlevelbuilder/ui-ux-pro-max-skill | UI/UX design system skill — not applicable to Halcyon's bespoke aesthetic |
| https://github.com/lemomo-ai/lemo-opuscar | Code-based film toolkit — unrelated to web design |

---

## 14. The Opus sub-agent audit findings (all fixed)

| ID | Severity | Issue | Fixed |
|----|----------|-------|-------|
| H1 | High | cursor:none missing — native cursor showed under custom cursor | ✅ |
| H2 | High | Web Audio automation queue flooding | ✅ |
| H3 | High | Z-fighting glass/body meshes (primary flicker suspect) | ✅ |
| H4 | High | 4× MSAA on HiDPI — excessive GPU cost | ✅ |
| H5 | High | Anatomy centroid cuts — Menara KL shaft stays as one slug | ❌ open |
| M1 | Med | Comets spawning when sky invisible | ✅ |
| M2 | Med | Grade shader imports all noiseGLSL — only h12+fbm2 used | ❌ low priority |
| M3 | Med | Sound button missing aria-pressed | ✅ |
| M4 | Med | playClick creates 4 nodes per call — GC pressure | ✅ (redesigned audio) |
| M5 | Med | CanvasTexture keeps mask canvas in RAM | ❌ low priority |
| L1 | Low | buildWorldMask dead code (actually used by lab.js!) | ✅ restored |
| L3 | Low | poseCam fov/aspect not synced | ✅ |
| S6 | Sug | Bloom at 75% resolution | ✅ |
| S8 | Sug | Lab link opens in new tab | ✅ |

H5 (anatomy centroid cuts) needs Sutherland-Hodgman triangle clipping at cut heights
in `tagBands()` in city.js. Moderate effort, high visual impact for anatomy section.

---

## 15. Audio system design

Three layers:

1. **Ambient drone** (always on when sound enabled):
   - 3 oscillators: 55Hz (sine), 82.41Hz (sine), 110.3Hz (triangle)
   - LFO at 0.07Hz modulating lowpass filter frequency ±120Hz
   - Master gain ramps to 0.16 on sound-on
   - Filter cutoff shifts 260→960Hz with scroll progress
   - This is the "hum" the user wants to keep

2. **Text decryption sounds** (fire during text animations):
   - `playGlyphBeep()`: random square wave from SCAN_FREQS, rate-limited 26/sec
   - `playLockTone(progress)`: ascending sine from DECODE_FREQS as letters lock
   - `playDecodeComplete()`: C major arpeggio on full text resolve (texts ≥5 chars)

3. **UI sounds** (removed):
   - `playWordTone()`: was fired per word on chapter reveals — REMOVED (sounded like jingle bells on scroll)
   - `playClick()`: was fired on anatomy section change — REMOVED

All click/tone sounds route directly to `ctx.destination` (not through master gain),
so they play at consistent volume regardless of scroll position.
