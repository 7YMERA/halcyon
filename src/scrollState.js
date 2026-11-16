/*
 * Shared mutable state between main.js (scroll driver) and Globe.jsx (Cesium camera).
 * Plain object so reads/writes are synchronous and zero-overhead — no React state,
 * no events, no bridge. Globe reads it every frame inside Cesium's preRender event.
 */
export const scrollState = {
  progress: 0,   // 0..1 along the full descent
  velocity: 0,   // signed scroll speed (for audio / effects)
};
