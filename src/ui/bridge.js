/*
 * Bridge between the vanilla-JS Three.js core (main.js / scene.js) and the React UI layer.
 * main.js calls bridge.actions.X() to trigger React state changes.
 * React components register their handlers in useEffect and clean them up on unmount.
 * Direct DOM manipulation (per-frame HUD telemetry, probe position, seam scale) still happens
 * in main.js via document.getElementById — that is intentional and fast.
 */
export const bridge = {
  actions: {},
};
