# Halcyon

A scroll-driven descent through the light of the world: from a NASA satellite in orbit, down through the cloud, to Kuala Lumpur at night, and then into an exploded-view "lab" where the skyline's landmarks are taken apart section by section.

Live: https://halcyon-xmr.vercel.app/ (the particle lab is at `/lab.html`)

Picking this project up? Read [HANDOFF.md](HANDOFF.md) first: the owner's preferences, current state, open issues and the traps to avoid.

Real-time WebGL with Three.js, GSAP and Lenis. It respects `prefers-reduced-motion` and falls back to a plain page if WebGL is unavailable. It is a showcase, so there is almost no text on purpose.

```bash
npm install
npm run dev
```

## Where this came from

This started as "how do I make a page as immersive as this one" and grew into its own thing over a long back-and-forth. The brief, in the owner's words, as it evolved:

- Make it feel modern and immersive, with the scrolling driving everything.
- Start from space, "from Earth", and go deeper. A split in the middle as the loading reveal, with a button to start. No loading numbers.
- Keep the name **Halcyon**. Cyber and cosmic. Malaysia is a highlight, not the whole concept: the project stays global.
- Use the real 3D assets from the owner's portfolio (the Kuala Lumpur skyline), and the NASA satellite models they supplied.
- Use the particle lab on the main page, then keep scrolling past the skyline into a lab where buildings are broken into sections, "like an exploded view of a watch model", to feel cool and epic.
- Sound on by default. Lessen any long text: this is a cool website, not an informative one.

## Inspirations

These shaped the ideas. Unless stated otherwise, **no code was copied from any of them**; everything here was written for this project.

| Inspiration | What it influenced |
| --- | --- |
| [mirage-miii.vercel.app](https://mirage-miii.vercel.app/) | The starting point: a fullscreen 3D scene (a PlayCanvas build) instead of a normal scrolling page, the thin all-caps title, the bracketed button, the earth-from-orbit opening. |
| [strdst7/aimirah.me](https://github.com/strdst7/aimirah.me) (the kdmirah portfolio) | The cyber side: monospace telemetry, scrambling glyph text, corner brackets, the preloader and the split "seam" idea, the starfield. Studied for technique only. That repo is **GPL-3.0**, so none of its code or assets are included here. |
| Cymatic particle hero (a Slider Revolution Anywhere embed, from 21st.dev) | The particle lab: a point cloud that morphs between forms. Re-implemented from scratch in `src/lab.js` (a Chladni plate is the actual physics behind "cymatics"). The component itself is **not** used: it loads a script from a third party's server. |
| Lycoris Specimen by kedhareswer (21st.dev) | The "hover a glyph to inspect it" interaction (here: point at a city and a probe names it) and the scroll-scrubbed, one-object-many-frames structure. The component itself is **not** used: it needs a React, Tailwind and shadcn/TypeScript stack that this project does not have. |
| A watch exploded view | The anatomy section: sections lift apart one at a time, the active one is lit, the rest recede. |
| Krackeddevs showcase | A place to submit it. The README, screenshots and a one-line pitch are meant to make that easy. |

## The owner's repositories

- [7YMERA/halcyon](https://github.com/7YMERA/halcyon): this project.
- [7YMERA/7ymera.github.io](https://github.com/7YMERA/7ymera.github.io): the portfolio. Its real, hand-prepared 3D skyline of Kuala Lumpur is what the finale and the anatomy are built from: the Petronas Twin Towers, Menara KL, Merdeka 118, The Exchange 106, the KLCC district mesh and a photograph of lit office windows. Its layout and plot-clearing logic were ported so the skyline matches the portfolio exactly. Everything under `assets/city/` there (`klcc.json`, `menara_kl.json`, `merdeka118.json`, `exchange106.json`, `klcc_district.json`, `facade_night.jpg`) is copied into `public/models/`.

## Everything that was supplied

- Three NASA satellite models, as `.glb` files: Global Precipitation Measurement, Tropical Rainfall Measuring Mission, Aeronomy of Ice in the Mesosphere.
- The portfolio's KL skyline models (above).
- A reference screenshot of Earth from orbit (the opening composition) and the live deploy link.
- The two 21st.dev components and the `aimirah.me` repository (above), as inspiration.

## The journey

1. **Curtain.** The models stream in while a seam fills outward from the middle (no numbers). Press "Begin descent" and the curtain splits along the seam. Sound starts with that click and can be muted from the corner.
2. **Orbit.** A NASA satellite ringed by "+" markers in front of the day-lit planet. Malaysia is traced in gold; the world's cities are joined by pulsing arcs. Point at a city to inspect it.
3. **Descent.** Two more satellites fly past. The sun sets over Malaysia, the cities light up, and the camera dives through the cloud while a swirl of particles pulls itself into the skyline.
4. **Kuala Lumpur.** The four landmarks and the district, lit window by window from the portfolio's own photograph.
5. **Anatomy.** Keep scrolling. The city sinks into the dark and the camera orbits one landmark while its eight sections come free one at a time, bottom to top, then climbs through them. Four buttons switch between the Petronas Towers, Menara KL, Merdeka 118 and The Exchange 106.

## How it works

- `src/earth.js`: country outlines rasterised into masks; planet, cloud and atmosphere shaders; procedural night lights plus real city positions.
- `src/network.js`: great-circle arcs with pulses, orbital rings, satellites as points.
- `src/satellites.js`: the three NASA models (Draco-compressed GLB), the hero constellation, fly-bys and signal beams.
- `src/city.js`: streams and decodes the skyline; cuts each landmark into eight sections; one shader for towers and district (including the exploded view).
- `src/assembly.js`: the particles that pull together into the skyline.
- `src/space.js`: a nebula baked once into a texture, and a star field.
- `src/post.js`: a pass before the bloom that stops stray bright or invalid pixels from turning into flicker.
- `src/scene.js`: the descent path, camera, sun, cloud pass, post-processing, the city probe and the anatomy camera.
- `src/main.js`: curtain, scroll mapping, text, HUD, anatomy UI, sound. `src/lab.js`: the particle lab.

URL switches: `?debug` exposes `window.__stage` (and `window.__lab`) for parking the camera or jumping forms. `?lite` forces the lighter path used on phones. `?noadapt` turns off the automatic resolution drop.

## How it was made

Built in conversation with Claude. Work was split by model: the building and edits on one model, mechanical audits (accessibility, leaks, GLSL correctness, dead code) on a small fast model, and a senior review on the largest model for judgment calls (scroll feel, GPU cost, what looks cheap). Each round's findings were fixed before moving on.

## Data and credits

- `public/models/gpm.glb`, `trmm.glb`, `aim.glb`: NASA satellite models from [NASA 3D Resources](https://nasa3d.arc.nasa.gov/). NASA media is generally free to use; see NASA's media usage guidelines. This project is not endorsed by NASA.
- `public/models/klcc.json`, `menara_kl.json`, `merdeka118.json`, `exchange106.json`, `klcc_district.json`, `facade_night.jpg`: from [7YMERA/7ymera.github.io](https://github.com/7YMERA/7ymera.github.io) (`assets/city/`). The landmark models are SketchUp exports and the district comes from OpenStreetMap-based data, which can carry attribution requirements. Check the portfolio repo for the original sources and licences before reusing them elsewhere.
- `public/models/countries-50m.json`: [Natural Earth](https://www.naturalearthdata.com/) country outlines (public domain), as packaged by `world-atlas`.
- `public/draco/`: the Draco decoder from the Three.js examples (Apache-2.0).
- Fonts: [Inter Tight](https://github.com/rsms/inter) and [JetBrains Mono](https://www.jetbrains.com/lp/mono/), via Fontsource (SIL OFL).
- Libraries: [Three.js](https://threejs.org/), [GSAP](https://gsap.com/), [Lenis](https://lenis.darkroom.engineering/), [Vite](https://vite.dev/), [topojson-client](https://github.com/topojson/topojson-client).
