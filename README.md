# Angkasa

A scroll-driven descent from orbit to Kuala Lumpur, rendered in real time with WebGL.
*Angkasa* is Malay for outer space.

Built with Three.js, GSAP ScrollTrigger and Lenis. Respects `prefers-reduced-motion` (one still view per chapter) and falls back to a plain page if WebGL is unavailable.

```bash
npm install
npm run dev
```

## The journey

1. **Curtain.** The model data streams in while a seam fills outward from the middle (no numbers). When it is ready, the curtain splits along the seam.
2. **Orbit.** The day-lit planet, with Malaysia traced in the yellow of the crescent and star.
3. **Nusantara.** The sun sets as you fall: city lights come up across the Peninsula, Borneo and Sumatra.
4. **Descent.** Through the cloud deck, then the first lights.
5. **Kuala Lumpur.** The Petronas Twin Towers and the district around them at night, windows lit by a shader.

## How it works

- `src/earth.js`: rasterises country outlines into two masks (world, plus a sharper one over Malaysia and its neighbours); planet, cloud and atmosphere shaders; procedural night lights plus real city positions.
- `src/city.js`: streams and decodes the KL models, cuts room for the detailed towers, and one shader for towers and district (rim light, procedural lit windows, haze).
- `src/space.js`: a nebula baked once into a texture, and a star field.
- `src/scene.js`: the descent path, camera, sun, cloud pass and post-processing.
- `src/main.js`: curtain, scroll, text reveals, altitude readout, optional synthesized sound.

Add `?debug` to the URL to expose `window.__stage` and `window.__gsap` for parking the camera anywhere.

## Data

- `public/models/klcc.json`, `klcc_district.json`: from [7YMERA/7ymera.github.io](https://github.com/7YMERA/7ymera.github.io) (`assets/city/`). Check that repo for the original sources and licences before reusing them.
- `public/models/countries-50m.json`: [Natural Earth](https://www.naturalearthdata.com/) country outlines (public domain), as packaged by `world-atlas`.
