import { clamp01, smooth, lerp } from "./glsl.js";

/* How the scroll wheel turns into the flight, and how the flight carries on by itself. */

/** Scroll given to each stretch of p: [up to p, how much]. Above 1 is slower, so there is more time to look. */
const WEIGHT = [[0.236, 1], [0.284, 1.4], [0.304, 1.8], [0.396, 1.05], [0.47, 3], [0.554, 1], [0.604, 5], [0.6735, 1], [0.682, 9], [0.6852, 7], [0.6906, 14], [0.692, 9], [0.6985, 4], [0.722, 1.7], [0.826, 1], [0.876, 6.8], [0.897, 3.4], [0.922, 4.2], [0.936, 1.6], [0.956, 2.6], [1, 1]];
const KEYS = [[0, 0]]; { let a = 0, s = 0; for (const [b, w] of WEIGHT) { s += (b - a) * w; a = b; KEYS.push([b, s]); } }
export const LENGTH = KEYS.at(-1)[1]; KEYS.forEach((k) => (k[1] /= LENGTH));
const seek = (x, from, to) => { x = clamp01(x); let i = 1; while (i < KEYS.length - 1 && x > KEYS[i][from]) i++; const a = KEYS[i - 1], b = KEYS[i]; return a[to] + ((x - a[from]) / (b[from] - a[from])) * (b[to] - a[to]); };
export const toP = (scroll) => seek(scroll, 1, 0), toScroll = (p) => seek(p, 0, 1);

/** The cruise: p a second when nobody is scrolling (the portfolio's idle drift, along a flight path). 0 is a place to rest: there the scene moves by the clock instead. */
const CRUISE = [[0, 0], [0.05, 0], [0.062, 0.006], [0.1, 0.012], [0.2, 0.011], [0.246, 0.005], [0.282, 0.0045], [0.304, 0.004], [0.33, 0.0026], [0.396, 0.0026], [0.43, 0.0032], [0.462, 0.003], [0.5, 0.0016], [0.55, 0.002], [0.56, 0.0014], [0.598, 0.0014], [0.606, 0.003], [0.63, 0.005], [0.652, 0.0016], [0.664, 0], [0.6765, 0], [0.679, 0.0016], [0.6852, 0.0014], [0.688, 0.0011], [0.692, 0.0013], [0.698, 0.0035], [0.722, 0.004], [0.745, 0.0028], [0.79, 0.0028], [0.798, 0], [0.808, 0], [0.82, 0.0045], [0.835, 0.0016], [0.872, 0.0016], [0.897, 0.0022], [0.903, 0.0026], [0.92, 0.0026], [0.926, 0], [0.936, 0], [0.942, 0.0022], [0.955, 0.003], [0.975, 0.004], [0.992, 0.004], [0.9999, 0.0006], [1, 0]];
export const cruise = (p) => { let i = 1; while (i < CRUISE.length - 1 && p > CRUISE[i][0]) i++; const a = CRUISE[i - 1], b = CRUISE[i]; return lerp(a[1], b[1], clamp01((p - a[0]) / (b[0] - a[0]))); };

/** Through the cloud: once she tips over, the next two seconds play by themselves. */
export const GUIDE = { from: 0.2845, to: 0.3035, secs: 2.8 };
