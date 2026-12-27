/* How sharp to draw. One call for every 30 frames, with their middle frame time in milliseconds; the answer is the pixel ratio to use.
   Slow frames lower it. If going all the way down does not help, the phone itself is holding the pace (Low Power Mode keeps Safari at 30 a second), so it goes back up and stops trying.
   When there is time to spare it climbs again, and remembers where that turned out to be too much. */
export function createPace({ max, min = 0.7 }) {
  let dpr = max, top = max, limit = 25, trial = null, calm = 0, before = 0;
  return (ms) => {
    if (ms > limit) {
      calm = 0; if (before) { top = dpr = before; before = 0; return dpr; }
      if (!trial || ms < trial.ms * 0.88) trial = { dpr, ms }; // the first slow reading, or the last step helped: measure from here
      if (dpr > min + 0.001) dpr = Math.max(min, dpr * 0.85); else { dpr = trial.dpr; limit = trial.ms * 1.2; trial = null; }
    } else { trial = null; if (++calm > 4) { before = 0; if (ms < limit * 0.74 && dpr < top - 0.001) { before = dpr; dpr = Math.min(top, dpr * 1.12); } calm = 0; } }
    return dpr;
  };
}
