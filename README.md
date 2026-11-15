# Halcyon

A scroll-driven WebGL journey. A real 3D model of Kuala Lumpur streams in on the loader, then the camera flies along a curve through a particle field and arrives at the skyline.
Built with Three.js, GSAP ScrollTrigger and Lenis. Respects `prefers-reduced-motion`, and falls back to a plain page if WebGL is unavailable.

```bash
npm install
npm run dev
```

## How it works

- **Loader:** `src/city.js` streams the model files and reports real byte progress. The Petronas Twin Towers rise out of the dark as the percentage climbs. A short minimum ease keeps a cached load from flashing past.
- **Journey:** scroll drives the camera along a curve. Each ring is placed at its chapter's real scroll position, so you fly through it as that chapter's title appears.
- **Finale:** the KLCC district at night, with windows lit by a shader, and the detailed Petronas model standing where the district's own blocky towers were cut out.

## Models

`public/models/klcc.json` and `public/models/klcc_district.json` come from [7YMERA/7ymera.github.io](https://github.com/7YMERA/7ymera.github.io) (`assets/city/`). Check that repo for the original sources and licences before reusing the data elsewhere.
