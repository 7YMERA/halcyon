<h1 align="center"><picture><source media="(prefers-color-scheme: light)" srcset="docs/icons/halcyon-logo-dark.png" /><img src="docs/icons/halcyon-logo.png" width="560" alt="halcyon" /></picture></h1>

<p align="center"><b>7YMERA's lab.</b> One unbroken flight behind a kingfisher, past everything I can do.</p>

<p align="center"><a href="https://halcyon-xy.vercel.app/"><b>Fly it</b></a> &nbsp;&nbsp;&nbsp; <a href="https://halcyon-xy.vercel.app/media/trailer.mp4"><b>Watch the trailer</b></a> &nbsp;&nbsp;&nbsp; <a href="https://halcyon-xy.vercel.app/story.html"><b>See how it got here</b></a></p>

<a href="https://halcyon-xy.vercel.app/"><img src="docs/thumb.png" alt="A kingfisher flying across the name halcyon, one wing cutting the water" /></a>

A kingfisher wakes inside a satellite. She falls out of orbit, through a storm, under the Petronas skybridge, beside a train and round a nuclear power station. She dives past its reactor, catches a fish, and comes up at dawn to carry it home. Every stop is a skill you can play with, not a project page.

<a href="https://halcyon-xy.vercel.app/media/trailer.mp4"><img src="docs/flight.webp" width="100%" alt="Moving clips from the trailer. Click to watch all 62 seconds with sound" /></a>

## The flight

| Stop | What it shows | What you can do |
| --- | --- | --- |
| **7YMERA's lab** | Earth, NASA's rain satellite, a bird built out of light | Scroll to dive |
| **Shaders** | Kuala Lumpur in the rain, all in GLSL | Hold to still the storm |
| **3D modelling** | A train that a Python script built in Blender | See inside it |
| **Interaction** | A power station and its reactor, made only of code | Pull the control rods, see inside the core |
| **Motion** | One street block from KakiLima | Drag the year from 2026 to 2036 |
| **Performance** | Twelve models that build themselves, then 196 in one mesh | Point at one to read its name |
| **Sound** | Eight caklempong gongs and a five-layer score | Play the gongs, switch the layers |

| | |
| --- | --- |
| ![Asleep inside the satellite](docs/satellite.jpg) | ![Made out of its light](docs/orbit.jpg) |
| ![Through the cloud into Kuala Lumpur](docs/cloud.jpg) | ![Under the skybridge, with the rain held still](docs/kl.jpg) |
| ![Seeing inside the train](docs/train.jpg) | ![Glass cooling towers](docs/station.jpg) |
| ![Inside the reactor core](docs/reactor.jpg) | ![The catch](docs/hunt.jpg) |
| ![Out of the water](docs/breach.jpg) | ![The street](docs/street.jpg) |
| ![Models building themselves](docs/parade.jpg) | ![One wingtip in the water](docs/wingtip.jpg) |
| ![All 196 models at once](docs/flock.jpg) | ![Home, with dinner](docs/ending.jpg) |

## Run it

```bash
npm install
npm run dev
```

## How it's made

Plain JavaScript, [Three.js](https://threejs.org/), GLSL and Web Audio. Everything on screen depends on one number, how far you have scrolled, so the whole flight runs both ways. It lowers its own resolution on slow machines, uses lighter scenes on phones, respects reduced motion, and becomes a plain page of links without WebGL.

- [How it works](docs/HOW-IT-WORKS.md): every scene, file, model and sound
- [The earlier versions](docs/EARLIER-VERSIONS.md): what came before the bird
- [HANDOFF.md](HANDOFF.md): read this first if you are building on it

## The four sites

halcyon is the fourth, and it is built with pieces of the other three: the city map from [7ymera.github.io](https://7ymera.github.io), the street from [KakiLima](https://kakilima-my.vercel.app), and the 196 models from all of them, [Mind the Train](https://mindthetrain-my.vercel.app) included.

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
