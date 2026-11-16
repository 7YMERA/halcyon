# Halcyon — handoff for the next agent

Read this first. It assumes you have none of the earlier conversation.
The README is the public face; this file is the working brief.

---

## 1. What this is and what the owner wants

A scroll-driven WebGL showcase: descent from orbit to Kuala Lumpur using a real CesiumJS
globe, with three NASA satellite models orbiting overhead. Live at
https://halcyon-xmr.vercel.app/ (auto-deploys from `main` of https://github.com/7YMERA/halcyon).
A second page `/lab.html` is a standalone particle-morph sculpture (untouched by the recent
rewrite).

**The owner's intent, which outranks any of my choices:**

- **Showcase first.** Cool, immersive, epic. Not informative. They dislike text. Keep copy to
  a few words. Never add paragraphs, labels or explanations to the UI.
- **Name stays Halcyon.** Look is cyber + cosmic. Malaysia is the destination, not the whole
  concept. The project is global.
- **No loading numbers.** The curtain fills its seam silently; a bracketed "Begin descent"
  button appears when ready.
- **Sound on by default** (starts on the Begin click — browsers require a user gesture).
  HUD button mutes.
- **Always push to `main`** of `7YMERA/halcyon` after changes. No PRs unless asked.
- **English only** unless told otherwise.
- **Inspirations:** mirage-miii.vercel.app (starting reference), strdst7/aimirah.me (cyber
  aesthetic, motion techniques — GPL-3.0, **do not paste code**). See STUDY.md.

---

## 2. Current state (commit `b48db1e`)

### Main page (`index.html` / `src/main.js`)

**Working and live:**

1. **Curtain** — split top/bottom halves, Aurora WebGL glow behind them, seam fills with an
   eased `1-(1-t)^2.4` pace tween (no load numbers); "Begin descent" button with magnet spring
   physics. Halves slide up/down on click.

2. **CesiumJS globe** (`src/cesium/Globe.jsx`) — real Earth rendered by Cesium. Scroll progress
   0→1 drives altitude from 1 500 km orbit down to 800 m over KL (`3.139°N, 101.687°E`). Camera
   pitch eases from -80° (overhead) to -35° (angled city approach). Day/night terminator, Cesium
   sky box stars, atmospheric haze — all built-in Cesium rendering.

3. **NASA satellites** (`src/cesium/satellites.js`) — GPM, TRMM and AIM orbit in simplified
   circular paths using real altitude and inclination data. Cyan/gold signal beams fire down to
   target cities (PolylineGlow). Satellites and beams fade out as scroll passes 50%.

4. **Imagery** — Natural Earth II (built into Cesium) when no token is set. With
   `VITE_CESIUM_ION_TOKEN` in `.env` (locally) or as a Vercel environment variable, switches to
   real Bing satellite imagery — dramatically better. The token is a Cesium ion JWT for account
   ID 550456. **Never commit `.env` or the raw token to git** — `.gitignore` blocks it.

5. **UI layer (React 19)** — all fixed overlays are React components in `src/ui/`:
   - `Curtain.jsx` — loading curtain with Aurora background
   - `Hud.jsx` — top nav (mark + sound toggle) and bottom telemetry (alt/lat/lon + progress bar);
     per-frame DOM writes bypass React for 60 fps telemetry
   - `Probe.jsx` — city hover tooltip structure (populated by main.js)
   - `Cursor.jsx` — 6 px cyan dot + 36 px ring with `mix-blend-mode: difference`; lerps behind
     pointer at 16 %/frame; scales 1.8× on interactive elements, 2.4× on `[data-cursor]`
   - `Aurora.jsx` — WebGL2 aurora adapted from react-bits (MIT)
   - `bridge.js` — the only channel between React and vanilla JS; React components register
     their setState callbacks in `useEffect`; `main.js` calls `bridge.actions.X?.()` to trigger

6. **Motion layer** (all from STUDY.md, all in `main.js`):
   - Scramble text with glyph-scan beeps → ascending pentatonic lock tones → resolve chord
   - Per-letter hover re-scramble on the "HALCYON" display title
   - RGB glitch slices (cyan + gold) on title hover
   - Wave ease (`1-cos(t×π×1.5)×(1-t)^1.2`) on chapter word reveals
   - Magnet spring physics on "Begin descent" button
   - Ghost vertical text on every chapter (EARTH / ORBIT / SIGNAL / DESCENT / KUL)
   - Faint 1 px grid rules at 25 / 50 / 75 %

7. **Audio** — synthesized drone (three oscillators + LFO through a lowpass filter). Filter
   cutoff is now tied to Cesium altitude: deep rumble in orbit, opens up near ground. Click
   sounds: glyph-scan uses square-wave pentatonic beeps; character lock-in plays ascending sine
   tones; word reveals play C-major warmth; full text resolve plays a soft arpeggiated chord.

### Lab page (`lab.html` / `src/lab.js`)

Unchanged from the original Three.js implementation. Morphs 30 k particles between 11 forms
(Chladni, sphere, Earth, four KL landmarks, skyline, torus knot, helix, standing wave). Space
or the button advances forms. Shares `earth.js`, `city.js`, `theme.js`, `post.js` with the
main bundle but runs as a completely independent Vite entry point.

---

## 3. Known issues and open work (most useful first)

1. **KL skyline is out.** The city models (klcc.json, menara_kl.json, merdeka118.json,
   exchange106.json, klcc_district.json, facade_night.jpg) are still in `public/models/` and
   still used by `lab.html`. Re-adding them to the main page is a future design decision — ask
   the owner first.

2. **Anatomy section is gone.** Removed with the Three.js scene. If restored, it would live
   in a new Cesium mode (buildings as 3D Tiles or glTF overlay at the city-level phase).

3. **Satellite model scale tuning needed.** The `.maximumScale` values in `satellites.js`
   (600 k – 800 k) make them visible from orbit but the transition as you approach is not yet
   calibrated. Models may appear very large at mid-altitude. Adjust per-satellite.

4. **No city-hover probe at ground level.** The old Three.js probe raycasted against CITIES
   array positions. Cesium has its own picking API (`viewer.scene.pickPosition`) which could
   replace it, but this is not yet implemented.

5. **Vercel deploy needs the Cesium ion token set as an environment variable** to get real
   satellite imagery. Without it the deployed site shows Natural Earth II. The token for account
   550456 is in the owner's local `.env`.

6. **Large build.** Cesium static assets (~50 MB) are copied to `dist/cesium/` by
   `vite-plugin-cesium`. Vercel handles this fine but build time is longer than before.

7. **Lab page imports Three.js** — `earth.js`, `city.js`, `theme.js`, `post.js`, `scene.js`
   (the old Three.js files) are still in `src/` because `lab.js` needs them. Do not delete them.

8. **`src/ui/Anatomy.jsx` is still in the repo** but not rendered by App.jsx. It can be
   deleted or kept for future use.

9. **Probe component** (`src/ui/Probe.jsx`) is rendered but `main.js` no longer raycasts cities
   against the Cesium globe, so the probe tooltip is always hidden. Either remove it or wire
   up Cesium picking.

---

## 4. Architecture in one screen

```
index.html
  └─ src/main.js                       Entry: React mount + scroll loop + text + audio
        ├─ src/ui/mount.jsx             flushSync React mount (synchronous before DOM queries)
        │    └─ src/ui/App.jsx          Root: Globe, Curtain, Hud, Probe, Cursor
        │         ├─ src/cesium/Globe.jsx   CesiumJS viewer, camera, satellites
        │         │    └─ src/cesium/satellites.js  Orbital math + entity creation
        │         ├─ src/ui/Curtain.jsx     Loading curtain + Aurora bg
        │         │    └─ src/ui/Aurora.jsx WebGL2 aurora (react-bits adapted)
        │         ├─ src/ui/Hud.jsx         Top/bottom HUD, sound button
        │         ├─ src/ui/Probe.jsx        City tooltip shell (unpopulated)
        │         └─ src/ui/Cursor.jsx       Dot + ring cursor
        ├─ src/ui/bridge.js            main.js ↔ React communication bus
        └─ src/scrollState.js          Shared mutable { progress, velocity } read by Globe.jsx

lab.html
  └─ src/lab.js (unchanged Three.js particle morph)
        ├─ src/earth.js, src/city.js, src/theme.js, src/post.js
        └─ src/scene.js (kept for lab, not used by main page)
```

**Key invariants:**
- `mountUI()` uses `flushSync` — React renders synchronously before `main.js` queries the DOM.
- Per-frame HUD numbers (altitude, lat/lon, progress bar) are written directly to DOM nodes by
  Globe.jsx's Cesium `preRender` listener — never through React state.
- `bridge.actions` is the only channel between vanilla JS and React components.
- `scrollState.progress` is a plain mutable object read every Cesium frame — no events.
- The Cesium `screenSpaceCameraController` is fully disabled — scroll is the only input.
- `VITE_CESIUM_ION_TOKEN` in `.env` (local) / Vercel env var (production) unlocks real imagery.

---

## 5. Run, build, deploy

```bash
# Local dev (needs .env with VITE_CESIUM_ION_TOKEN for real imagery)
npm install
npm run dev          # http://localhost:5173

# Production build
npm run build        # outputs to dist/
npm run preview      # preview at http://localhost:4173
```

Pushing: `git push origin main` from `C:\Dev\halcyon`. Vercel auto-deploys on every push.
Never commit `.env`. The `.gitignore` blocks `.env` and `.env.*`.

For real satellite imagery on the deployed site:
Vercel → Project → Settings → Environment Variables → add `VITE_CESIUM_ION_TOKEN`.

URL switches still work: `?debug` exposes `window.__lab` on the lab page.

---

## 6. Tech stack

| Layer | Technology |
|---|---|
| 3D globe | CesiumJS 1.x via `cesium` npm package |
| Vite integration | `vite-plugin-cesium` (copies workers + assets to dist) |
| UI framework | React 19 |
| Animation | GSAP 3 + ScrollTrigger |
| Smooth scroll | Lenis |
| Background | Aurora (WebGL2, adapted from react-bits MIT) |
| Fonts | Inter Tight Variable + JetBrains Mono Variable (Fontsource) |
| Build | Vite 8 |
| Deploy | Vercel (auto from main branch) |
| Imagery | Cesium Natural Earth II (default) or Bing via Cesium ion (with token) |

**Removed in total uplift rewrite:** Three.js, UnrealBloomPass, custom planet/cloud/city GLSL
shaders, KL skyline assembly particles, anatomy exploded view, great-circle network arcs,
custom starfield/nebula. All still present in `src/` for the lab page but not bundled into
`main.js`.

**Kept from previous work:** React UI structure, bridge pattern, all STUDY.md motion concepts,
musical decrypting audio system, curtain top/bottom split, Aurora, magnet spring, glitch slices,
wave ease, ghost vertical text, grid rules, per-letter hover scramble.

---

## 7. Files reference

| File | Purpose |
|---|---|
| `src/main.js` | Entry: React mount, Lenis scroll loop, text animations, audio, curtain |
| `src/scrollState.js` | `{ progress, velocity }` — shared between main.js and Globe.jsx |
| `src/cesium/Globe.jsx` | CesiumJS Viewer, scroll-driven camera, HUD telemetry writes |
| `src/cesium/satellites.js` | Orbital mechanics, `addSatellite()`, `SAT_DEFS` |
| `src/ui/bridge.js` | `bridge.actions` bus — the only React↔JS channel |
| `src/ui/mount.jsx` | `mountUI()` — flushSync React render |
| `src/ui/App.jsx` | Root component: Globe + all overlays |
| `src/ui/Aurora.jsx` | WebGL2 aurora (react-bits adapted, MIT) |
| `src/ui/Curtain.jsx` | Loading curtain with Aurora bg and bridge callbacks |
| `src/ui/Hud.jsx` | Top nav, bottom telemetry, sound toggle |
| `src/ui/Probe.jsx` | City tooltip shell (not currently populated) |
| `src/ui/Cursor.jsx` | Dot + ring cursor, `mix-blend-difference` |
| `src/ui/Anatomy.jsx` | Anatomy UI (dormant — not in App.jsx) |
| `src/style.css` | All CSS: curtain, HUD, chapters, cursor, ghost text, grid rules, glitch |
| `src/lab.js` | Particle lab (independent Three.js entry, unchanged) |
| `src/earth.js` | (lab only) Country masks, city list, planet shaders |
| `src/city.js` | (lab only) KL skyline decode, section tagging, materials |
| `src/scene.js` | (lab only) Three.js renderer setup |
| `src/theme.js` | (lab only) Shared colour palette constants |
| `src/post.js` | (lab only) Pre-bloom sanitize shader pass |
| `src/satellites.js` | (lab only, unused by main) Old Three.js satellite loader |
| `src/space.js` | (lab only, unused by main) Old nebula/starfield |
| `src/network.js` | (lab only, unused by main) Old great-circle arcs |
| `src/assembly.js` | (lab only, unused by main) Old particle assembly |

---

## 8. Traps

- **Never commit `.env`** — it contains the Cesium ion token. `.gitignore` blocks it.
- **Do not paste GPL code from aimirah.me** — STUDY.md documents techniques only.
- **Do not delete the old Three.js src files** (`earth.js`, `city.js` etc.) — `lab.js` needs them.
- **Cesium `screenSpaceCameraController` is fully disabled** — do not re-enable it; scroll is
  the only navigation.
- **Per-frame DOM writes for HUD** — do not convert `hud-alt`, `hud-lat`, `hud-lon`, `hud-bar`
  to React state. They are written at 60 fps by Cesium's `preRender` listener.
- **`bridge.actions` entries are nullable** — always call as `bridge.actions.X?.()`. Components
  may not be mounted when main.js fires.
- **Satellite scale** — `maximumScale` in `SAT_DEFS` controls visibility. Too large and they
  dominate the mid-altitude view; too small and they disappear. Tune per satellite.
- **`vite-plugin-cesium` and dual entry points** — the plugin copies Cesium statics to
  `dist/cesium/` once for the whole build. Lab page shares the same dist; this is intentional
  and harmless.
- **React re-renders do not break direct DOM writes** — React never re-renders the HUD telemetry
  nodes because those values are managed outside React state. Safe by design.
- Keep UI text minimal. If you are tempted to add a sentence, don't.
