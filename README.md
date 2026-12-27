![halcyon: a kingfisher flying across the name, one wing cutting the water](docs/thumb.png)

<h1 align="center"><picture><source media="(prefers-color-scheme: light)" srcset="docs/icons/halcyon-logo-dark.png" /><img src="docs/icons/halcyon-logo.png" width="520" alt="halcyon" /></picture></h1>

7YMERA's lab: one unbroken flight past everything I can do. A kingfisher falls out of orbit, through a storm, under the Petronas skybridge, beside a train, round a nuclear power station, into the sea and past its reactor, and comes up at dawn. Each stop is a skill you can play with, not a project page.

[Watch the trailer](public/media/trailer.mp4) (62 seconds, sound on), or see [the four before it](https://halcyon-xy.vercel.app/story.html#now)

![196 models in one draw call](docs/models.jpg)

![Kuala Lumpur, on the map from 7ymera.github.io](docs/city.jpg)

| | |
| --- | --- |
| ![Shaders, with the storm held still](docs/kl.jpg) | ![Twelve models rise one at a time](docs/parade.jpg) |
| ![Interaction: the reactor](docs/reactor.jpg) | ![Motion: the street in 2036](docs/street.jpg) |
| ![Orbit](docs/orbit.jpg) | ![Sound: the gongs](docs/gongs.jpg) |
| ![Through the cloud](docs/cloud.jpg) | ![Out of the water, half in and half out](docs/breach.jpg) |
| ![NASA's rain satellite reads the storm](docs/satellite.jpg) | ![Beside the train](docs/train.jpg) |
| ![The power station on its headland](docs/station.jpg) | ![By the core she is light again](docs/shield.jpg) |
| ![One wingtip in the water](docs/wingtip.jpg) | ![The ending](docs/ending.jpg) |

```bash
npm install
npm run dev
```

**The name** is always lowercase: halcyon. (The bird's Latin name, *Halcyon smyrnensis*, keeps its capital: that is the rule for species.)

**Changing the name:** edit `NAME` in `src/brand.js`. The page, the tab title and the opening all follow. (The old pages, this README and the repository keep their own copies.)

Picking this project up? Read [HANDOFF.md](HANDOFF.md) first.

## The flight

| Skill | What it shows | What you can do |
| --- | --- | --- |
| 7YMERA's lab | Earth, NASA's rain satellite, a kingfisher drawn in starlight | Scroll to dive |
| Shaders | Kuala Lumpur in the rain: streets, water, light and windows in GLSL | Hold to still the storm. The music drops to half speed with it |
| 3D modelling | A train modelled in Blender by a Python script | Hold, to slow it down |
| Interaction | A reactor made only of code, with the blue Cherenkov glow | Pull the control rods |
| Motion | One street block, baked from the KakiLima models | Drag the year from 2026 to 2036 |
| Performance | Twelve detailed models in a parade, then 196 in one mesh, from the three other sites | Point at one to read its name |
| Sound | Eight caklempong gongs on a raft, and the five layers of the score | Click the gongs or press 1 to 8. Switch each layer on and off |

**The opening.** Loading is a climb. An odometer counts real heights, from street level past the Petronas Twin Towers, the clouds and the edge of space to orbit, while the name grows letter by letter. NASA's GPM satellite glides in at the top, and your pointer melts a window in its hull: the kingfisher is asleep inside. Press Enter and the camera goes in after her until everything is black. Blurred peeks of the flight blink past, each with its own click. Then, out of the same dark, the satellite's light streams across space and builds her piece by piece while the camera circles her, from her bill to her wingtips. (Click to hurry it along.) Then you scroll, and she dives.

**One unbroken shot.** There are no cuts after that. Time slows round a raindrop, then she tucks her wings and punches through a floor of cloud into Kuala Lumpur. At the edge of the city the camera lets her go, swings round the viaduct and waits by the train until she flies back into view. Twelve models rise from the sea one at a time, then all 196 join in. She draws one long straight line with a wingtip in the water, then the camera backs away and she circles wide behind the gongs. Stop scrolling and the flight carries on slowly by itself; touch anything and it is yours again.

**The power station** stands on its own wooded headland, across the water from the railway. From the train it is far off; she leaves the track and flies over to it. She passes over the two reactor domes, between the cooling towers and once round the nearer one. How much steam they give off follows how far you pulled the rods out.

**Beside the core** she turns back into the starlight she was made of in orbit, so there is nothing in her to harm. Sparks from the core glance off a shield you only see where it is struck. Her feathers come back as she breaks the surface.

**The pointer** is one small flat dot. It leans when you move fast, turns into a soft pad behind buttons, goes orange over things you can play with, and squeezes on a click.

**At the end** she lands, looks at your pointer, and calls when you touch her. Fly again runs time backwards to orbit.

**Holding still.** Press anywhere on the storm, or hold Space, and the rain stops in the air. A small hint rides beside the pointer until it has been used once, then the picture is left alone.

## How the flight is made

Plain JavaScript and [Three.js](https://threejs.org/), in `src/flight/`. Everything on screen is a function of one number, the scroll position, so it can be scrubbed both ways.

- `stage.js` the director: flight path, camera, light, what is visible when
- `bird.js` *Halcyon smyrnensis*, the white-throated kingfisher, built feather by feather; the vertex shader is the skeleton
- `map.js` the ground of Kuala Lumpur: the map from 7ymera.github.io, with its streets, river, parks, trees, traffic and three rail lines
- `space.js`, `city.js`, `weather.js`, `stops.js`, `skills.js` the places. `skills.js` holds the flock and the gongs
- `plant.js` the power station, all from code. `shield.js` the sparks and the shield. `air.js` the air off her wings when she glides.
- `ride.js` how scroll becomes flight: which stretches get more scroll, the idle cruise, and the two seconds through the cloud that play by themselves
- `lens.js` water on the camera: the slow raindrop, and the split picture at the waterline
- `post.js` bloom, zoom blur, grain, one tone curve
- `sound.js` the sound engine, see below
- `main.js`, `style.css` the opening, the words and the controls

Baked files, and what bakes them: `public/city/kl.bin` (`tools/bake-city.mjs`), `public/lab/train.glb` (`tools/blender/train.py`, then `gltfpack -cc -kn -km`), `public/lab/street.bin` (`tools/bake-street.mjs`, reads the KakiLima repository's models), `public/city/kl.bin` and `map.json` (`tools/bake-city.mjs`, reads the portfolio's city and master plan), `public/city/map.webp` (the portfolio's `plan-3.png`, losslessly), `public/lab/flock.bin` (`tools/bake-flock.mjs`, reads all three repositories: 15.1 million triangles down to 357 thousand, 1.3 MB), `public/audio/score-*.mp3` (`tools/score.py`).

`story.html` (`src/story/`) is the history page: every earlier version, rebuilt from git and photographed.

**The trailer** is filmed from the site itself, a frame at a time, so a slow computer makes the same film as a fast one. `tools/trailer/` holds the cut list (`shots.mjs`), the camera (`film.mjs`), the music (`score.py`, no samples), the effects (`effects.mjs`, the site's own sound engine) and the thumbnail (`thumb.mjs`). `mix.py` balances the sound. `cut.mjs` puts them together and adds the name.

It lowers its own resolution when frames run slow, uses lighter scenes on phones, snaps between stops for `prefers-reduced-motion`, and becomes a plain page of links without WebGL.

## Things that answer the pointer

- **See inside.** A switch at the train, the power station and the reactor core. It starts off. Turn it on (or press X) and a line of light runs over the thing: the shell becomes glass, and the passengers, the steam loop or the hot fuel glow inside (`xray.js`).
- The clouds part where the pointer moves (`uBr` in `createDeck`), and still water ripples under it (`touch()` in `stage.js`).
- The twelve parade models build themselves out of blocks in their own colours (`createParade`).
- A ring of light runs over the sea from a struck gong, from the water exit, and when the storm is let go (`sea.pulse`).
- Focus follows her, or the newest model, and the low sun flares in the lens (`post.js`).
- At the end, dragging walks the camera round her. Let go and it drifts back (`input.spin`).

## The sound

The structure was learned from Mirage's: music split into layers that fade by scroll position, and a separate sound for each event. The score and the world sounds are made here; the lab recordings are files the owner supplied.

- **The score.** Five layers of one 16-bar loop at 84 BPM: strings, bass, piano, sape and drums, all computed in Python by `tools/score.py` with no samples. The first chord is built on E, B and F#, the station chime. The `MIX` table in `sound.js` sets each layer's level at each stop.
- **The world.** Rain, wind, thunder, wingbeats, bubbles, the reactor's hum and passing trains are made live with Web Audio and follow the scene. The train's wheels click on the beat. Each thing that appears on the street knocks as it lands. The street's traffic and birds are KakiLima's own sound files.
- **The lab recordings.** `public/audio/lab/`, converted from `research/reference-study/_study/audio` (supplied by the owner). Twelve effects cover clicks, captions, models building, gong rings, the rush through cloud and flock, and hover. `STEMS`, `STEM_RATE` and `FX` in `sound.js` hold the levels. `edge()` stops a jittery wheel from firing a sound twice.
- **The hands.** Hover, press, release, slider notches, menu and hold each have their own sound.

## Version history

1. **Halcyon, the descent.** Satellite, cloud, Kuala Lumpur, in PlayCanvas and React. Its notes are kept below.
2. **The six-act showcase.** Kept, still playable, at `/classic.html`. The particle lab is at `/lab.html`.
3. **7YMERA's lab, this version.** A total rebuild around the bird the project was named after. The opening follows the *structure* of [Mirage](https://mirage-miii.vercel.app/) (name, glimpses, button, dive). No code or assets were taken from it.

---

# Notes from the earlier versions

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

1. **Curtain.** The assets stream in while a seam fills outward from the middle (no numbers). Press "Begin descent" and the curtain splits along the seam. Sound starts with that click and can be muted from the corner.
2. **Orbit.** A NASA satellite in front of the planet's limb. Malaysia is traced in gold; the world's cities are joined by pulsing arcs. Point at a city to inspect it.
3. **Descent.** Two more satellites fly past. The sun sets over Malaysia, the cities light up, and the camera dives through the cloud.
4. **Kuala Lumpur.** The gaze settles on a gold signal rippling over the city.

The KL skyline and the exploded-view "anatomy" from earlier versions are not on the main page right now; the skyline models still power the lab.

## How it works

- `src/geo.js`, `src/palette.js`: engine-neutral data (cities, noise GLSL, country masks, colours).
- `src/playcanvas/PCScene.js`: the descent path, camera, city hover, asset loading. `PCEarth.js` planet, clouds, atmosphere; `PCSky.js` stars and nebula; `PCNetwork.js` arcs and rings; `PCSatellites.js` the NASA models and beams; `PCBeacon.js` the KL signal.
- `src/ui/`: React overlay (curtain, HUD, probe, cursor, aurora). `src/main.js`: scroll, text, sound.
- `src/lab.js` with `city.js`, `earth.js`, `post.js`: the Three.js particle lab.

URL switch: `?debug` exposes `window.__stage` (and `window.__lab` on the lab page).

## How it was made

Built in conversation with Claude. Work was split by model: the building and edits on one model, mechanical audits (accessibility, leaks, GLSL correctness, dead code) on a small fast model, and a senior review on the largest model for judgment calls (scroll feel, GPU cost, what looks cheap). Each round's findings were fixed before moving on.

## Data and credits

- `public/lab/street.bin` and `public/audio/street-*.mp3`: from the KakiLima repository. `public/lab/flock.bin` and `heroes.bin` (`tools/bake-flock.mjs <folder> heroes`): from the owner's three repositories (NASA's satellites are left out).
- `public/city/kl.bin`: baked from the skyline models listed below, with the same attribution notes.
- The train and railway are independent concepts, not official projects.
- Font on the main page: [Anybody](https://github.com/Etcetera-Type-Co/Anybody), via Fontsource (SIL OFL).

- `public/models/gpm.glb`, `trmm.glb`, `aim.glb`: NASA satellite models from [NASA 3D Resources](https://nasa3d.arc.nasa.gov/). NASA media is generally free to use; see NASA's media usage guidelines. This project is not endorsed by NASA.
- `public/models/klcc.json`, `menara_kl.json`, `merdeka118.json`, `exchange106.json`, `klcc_district.json`, `facade_night.jpg`: from [7YMERA/7ymera.github.io](https://github.com/7YMERA/7ymera.github.io) (`assets/city/`). The landmark models are SketchUp exports and the district comes from OpenStreetMap-based data, which can carry attribution requirements. Check the portfolio repo for the original sources and licences before reusing them elsewhere.
- `public/models/countries-50m.json`: [Natural Earth](https://www.naturalearthdata.com/) country outlines (public domain), as packaged by `world-atlas`.
- `public/draco/`: the Draco decoder from the Three.js examples (Apache-2.0).
- Fonts: [Inter Tight](https://github.com/rsms/inter) and [JetBrains Mono](https://www.jetbrains.com/lp/mono/), via Fontsource (SIL OFL).
- Libraries: [PlayCanvas](https://playcanvas.com/), [React](https://react.dev/), Aurora adapted from [react-bits](https://github.com/DavidHDev/react-bits) (MIT), [Three.js](https://threejs.org/) (lab), [GSAP](https://gsap.com/), [Lenis](https://lenis.darkroom.engineering/), [Vite](https://vite.dev/), [topojson-client](https://github.com/topojson/topojson-client).
