# Halcyon: handoff for the next agent

Read this first. It assumes you have none of the earlier conversation. The README is the public face; this file is the working brief.

## 1. What this is and what the owner wants

A scroll-driven WebGL showcase: orbit, down through the cloud, to Kuala Lumpur at night, then an exploded-view "anatomy" of four landmarks. Live at https://halcyon-xmr.vercel.app/ (auto-deploys from `main` of https://github.com/7YMERA/halcyon). A second page, `/lab.html`, is a particle-morph sculpture.

The owner's intent, which outranks any of my choices:

- **It is a showcase.** Cool, immersive, "epic". Not informative. **They dislike text.** Keep copy to a few words. Do not add paragraphs, labels or explanations to the UI.
- **Name stays Halcyon.** Look is cyber + cosmic. Malaysia is a highlight (gold outline, gold lights, KL finale), **not** the whole concept: the project stays global.
- **No loading numbers.** The loader is a split curtain; a seam fills silently; a bracketed "Begin descent" button appears.
- **Sound on by default** (starts on the Begin click, because browsers require a gesture). The HUD button mutes.
- Inspiration is the owner's own taste: mirage-miii.vercel.app, and the work of the author of `strdst7/aimirah.me` ("I really love her work"). See README "Inspirations". **Do not copy code from those**: aimirah.me is GPL-3.0, and the 21st.dev components were deliberately re-implemented, not pasted.

Working preferences the owner stated:

- **English only** unless told otherwise.
- **Always push to `main`** of `7YMERA/halcyon` after changes. Do not open a PR unless asked.
- **Use the model split**: build on the main model, send mechanical audits to a small fast model (Haiku), send judgment review to the largest (Opus), log what each caught. The owner asked for this explicitly and noticed when it lapsed.
- Treat anything about their employer or accounts as private. Nothing about that belongs in this repo.

## 2. State right now (commit `481e7fc` and later)

Working and pushed:

1. **Curtain** (`index.html`, `src/main.js`): split halves with a seam that fills with real load progress; focus moves to the button; 20 s fallback so it can never stick.
2. **Orbit/descent** (`src/scene.js`, `src/earth.js`, `src/network.js`, `src/space.js`, `src/satellites.js`): planet shader from Natural Earth outlines, Malaysia outline in gold, procedural clouds and halo, sun time-lapse, great-circle arcs with pulses, graticule, three NASA satellites (GPM is the hero; TRMM and AIM fly by; each fires a beam at a city), hover probe that names the city under the pointer.
3. **Skyline finale** (`src/city.js`, `src/assembly.js`): Petronas, Menara KL, Merdeka 118, The Exchange 106 + the KLCC district, in the portfolio's own layout, windows lit using the portfolio's photo `facade_night.jpg`. Particles pull together into it on the way down.
4. **Anatomy** (`src/city.js` tagging + shader, `src/scene.js` camera, `src/main.js` UI): scroll continues past the finale; sections of the chosen building lift apart one at a time (`uStep`), camera orbits and climbs section by section; building picker; section list.
5. **Lab** (`lab.html`, `src/lab.js`): 30k-particle morph between Chladni plate, sphere, Earth, Petronas, Menara KL, Merdeka 118, The Exchange 106, KL skyline, torus knot, helix, standing wave. Space or the button advances.

## 3. Known issues and open work (most useful first)

1. **The owner's reported flicker on scroll is NOT confirmed fixed.** It was never reproducible here (software renderer). Two rounds of fixes are in. Ask the owner what flickers (whole screen / planet / text), their browser, GPU, and Windows display scale. Useful probes: `?lite`, `?noadapt`, and this console line, which compares canvas buffer size to its on-screen size: `c=document.getElementById('stage');[c.width,c.height,Math.round(c.clientWidth*devicePixelRatio),Math.round(c.clientHeight*devicePixelRatio),devicePixelRatio]`. Already done: scanlines removed, grain static, scroll-speed effects smoothed (was a per-wheel-notch sawtooth), scrollbar hidden so the canvas is not resampled, dpr cap 2, brightness cap before bloom (`src/post.js`), cloud/ground fades instead of pops, explicit render order, HUD text 10 Hz, adaptive resolution only when idle. Untried suspects: duplicate triangles between body and glass meshes in Exchange 106 / Merdeka 118 (z-fighting in the finale), transparent-layer sorting, 4x MSAA half-float cost.
2. **Anatomy cuts are by triangle centroid**, so tall triangles straddle cuts and Menara KL's shaft (a few long tubes) does not separate dramatically. Best next step: split triangles at the cut heights inside `tagBands` in `src/city.js`. It also makes the measured section extents (`SECTIONS[key].ext`) exact.
3. **Only vertical separation.** Sideways/rotating parts would read more like a watch teardown; needs per-building tuning.
4. Opus review items not yet done: a visible marker on probe targets; building the lab's Earth/towers in a Worker; baking cloud noise into a texture (cost); a cyan glowing line at each cut height; ground rings are 1px lines (can vanish on dense phone screens); a vertical axis line through the building.
5. Phone and reduced-motion anatomy paths run without errors but were only glanced at.
6. Not used from the portfolio: `facade_glass.jpg`, the owner's photos, notes, CV and projects. Putting those in is a design decision, ask first.
7. Licences: SketchUp-exported landmarks and OpenStreetMap-based district can carry terms. README says to check before sharing.

## 4. Architecture in one screen

- One ticker (GSAP) drives Lenis, the camera and audio (`src/main.js`). Scroll maps to two things: `progress` (0..1 along the descent, ending at the top of `.chapter--end`) and `anat` (0..1 through the anatomy, starting half a screen later). `measure()` computes `descentMax`, `anatStart`, `anatLen`; it must run before scrolling is enabled.
- `src/scene.js` `update()`: flight camera from a CatmullRom curve → anatomy block overrides it when `anat > 0` → post-processing (RenderPass → sanitize → bloom → grade → output).
- The city lives at ~700x the planet's scale on purpose (a cheat), bent down with the planet by `uCurve` in its vertex shader. Anything added to the city must use the same bend (the assembly shader does).
- Asset loading is `Promise.allSettled`: one failed asset must not block the scene. Satellites have a 20 s timeout.
- Lite path (phones, coarse pointer, or `?lite`): dpr 1, no MSAA, GPM skipped (AIM becomes the hero), fewer particles.
- Models are served from `public/models`, Draco decoder from `public/draco`. The Draco path is derived from the models path in `src/satellites.js`.

## 5. Run, test, deploy

- `npm install && npm run dev`; `npm run build`; `npm run preview` (port 4173).
- Pushing: the working copy is `/home/user/halcyon`; git operations were done from a second clone, `/home/user/halcyon-push`, by copying files across with `tar --exclude=node_modules --exclude=dist --exclude=.git` and committing there (`git push` to `origin main`). If you start fresh, just clone `7YMERA/halcyon` and work in it directly.
- Commit messages in this session ended with the attribution lines the harness specified.
- Testing used Playwright's bundled Chromium with `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`. It is a **software renderer**: slow (use 10-20 s waits after scroll), no real frame-rate information, and it will not show GPU-specific problems. `?debug` exposes `window.__stage` (state, `debugProject`) and `window.__sections`; `?noadapt` keeps resolution fixed during tests. Test every change on desktop, at 390x844 mobile with touch, and with `reducedMotion: 'reduce'`, and look at the screenshots (several real bugs were only visible that way: a milky lab background, an invisible spire, sections off-centre).
- A harmless console warning appears under test: `KHR_parallel_shader_compile extension not supported`.

## 6. Traps

- The shell tool's safety check **false-alarms on large `python3 - <<EOF` heredocs that rewrite files** (it claims a dangerous `rm`). The script contains no deletion. Do those edits with the Edit tool instead.
- `smoothstep` with reversed edges and `pow(negative, 2.)` are undefined in GLSL; this codebase writes `1. - smoothstep(lo, hi, x)` and `x * x`. Keep it that way.
- Never normalise a possibly-zero vector in a shader without a guard (NaN → bloom flicker).
- Do not add `will-change`, always-on animations, or scanline/overlay layers over the canvas without testing on a real GPU. They are the usual suspects for scroll flicker.
- `three`'s `scene.background` is set deliberately: without it the composer's clear colour is encoded twice and the background goes milky.
- Do not paste GPL code from `aimirah.me`, and do not pull in the Slider Revolution embed (third-party script) or the Lycoris component (needs a React/Tailwind/shadcn stack).
- Keep the UI text minimal. If you are tempted to add a sentence, don't.
