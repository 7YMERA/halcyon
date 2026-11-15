# Halcyon

A scroll-driven descent through the light of the world: from a NASA satellite in orbit, down through the cloud, to Kuala Lumpur at night.
Real-time WebGL with Three.js, GSAP and Lenis. Respects `prefers-reduced-motion`, and falls back to a plain page if WebGL is unavailable.

```bash
npm install
npm run dev
```

Two pages: the descent (`index.html`) and a particle lab (`lab.html`): a cymatic sculpture that morphs between a Chladni plate, the Earth, the Petronas Towers and more.

## The journey

1. **Curtain.** The models stream in while a seam fills outward from the middle (no numbers). Press "Begin descent" and the curtain splits along the seam; sound starts with that click.
2. **Orbit.** A NASA satellite ringed by "+" markers, in front of the day-lit planet. Malaysia is traced in gold; the world's cities are joined by pulsing arcs. Point at a city to inspect it.
3. **Descent.** Two more satellites fly past. The sun sets over Malaysia, the cities light up, and the camera dives through the cloud.
4. **Kuala Lumpur.** The Petronas Twin Towers and the district around them at night.

## How it works

- `src/earth.js`: country outlines rasterised into masks; planet, cloud and atmosphere shaders; procedural night lights plus real city positions.
- `src/network.js`: great-circle arcs with pulses, orbital rings, satellites as points.
- `src/satellites.js`: the three NASA models (Draco-compressed GLB), the hero constellation, fly-bys and signal beams.
- `src/city.js`: streams and decodes the KL models; one shader for towers and district.
- `src/space.js`: a nebula baked once into a texture, and a star field.
- `src/scene.js`: the descent path, camera, sun, cloud pass, post-processing and the city probe.
- `src/main.js`: curtain, scroll, text, HUD, sound. `src/lab.js`: the particle lab.

Add `?debug` to a URL to expose `window.__stage` (and `window.__lab` on the lab page) for parking the camera or jumping forms.

## Data and credits

- `public/models/gpm.glb`, `trmm.glb`, `aim.glb`: NASA satellite models (Global Precipitation Measurement, Tropical Rainfall Measuring Mission, Aeronomy of Ice in the Mesosphere) from [NASA 3D Resources](https://nasa3d.arc.nasa.gov/). NASA media is generally free to use; see NASA's media usage guidelines, and note that this project is not endorsed by NASA.
- `public/models/klcc.json`, `klcc_district.json`: from [7YMERA/7ymera.github.io](https://github.com/7YMERA/7ymera.github.io) (`assets/city/`). Check that repo for the original sources and licences before reusing them.
- `public/models/countries-50m.json`: [Natural Earth](https://www.naturalearthdata.com/) country outlines (public domain), as packaged by `world-atlas`.
- `public/draco/`: the Draco decoder from the Three.js examples (Apache-2.0).
