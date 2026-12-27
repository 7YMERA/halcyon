import { clamp01, smooth, lerp } from "./glsl.js";

/* How the scroll wheel turns into the flight, and how the flight carries on by itself. */

/** Scroll given to each stretch of p: [up to p, how much]. Above 1 is slower, so there is more time to look. Where the view turns hard (the towers, the power station) it gets more. */
const WEIGHT = [[0.236, 1], [0.284, 1.4], [0.304, 1.8], [0.316, 1.2], [0.352, 2.4], [0.396, 1.2], [0.47, 3], [0.536, 1], [0.554, 2], [0.604, 5], [0.63, 1], [0.6735, 1.7], [0.682, 9], [0.6852, 7], [0.6906, 14], [0.692, 9], [0.6985, 4], [0.722, 1.7], [0.776, 1], [0.826, 1.6], [0.876, 6.8], [0.897, 3.4], [0.922, 4.2], [0.936, 1.6], [0.956, 2.6], [1, 1]];
export const LENGTH = WEIGHT.reduce((s, [b, w], i) => s + (b - (WEIGHT[i - 1]?.[0] ?? 0)) * w, 0);
/* Those weights are steps, and a step is a jolt: the same scroll would suddenly fly her nine times faster. So the speed is blurred along the scroll, and every change becomes a ramp about a screen long. */
const N = 4096, P = new Float64Array(N + 1); {
  let v = new Float64Array(N), a = 0, i = 0, s0 = 0; for (let k = 0; k < N; k++) { const s = ((k + 0.5) / N) * LENGTH; while (i < WEIGHT.length - 1 && s > s0 + (WEIGHT[i][0] - a) * WEIGHT[i][1]) { s0 += (WEIGHT[i][0] - a) * WEIGHT[i][1]; a = WEIGHT[i++][0]; } v[k] = 1 / WEIGHT[i][1]; }
  const r = Math.round((N / (LENGTH * 20.5)) * 0.4), at = (k) => (k < 0 ? -k - 1 : k >= N ? 2 * N - 1 - k : k); for (let n = 0; n < 3; n++) { const o = new Float64Array(N); for (let k = 0; k < N; k++) { let t = 0; for (let q = -r; q <= r; q++) t += v[at(k + q)]; o[k] = t / (2 * r + 1); } v = o; }
  for (let k = 0; k < N; k++) P[k + 1] = P[k] + v[k]; for (let k = 0, e = P[N]; k <= N; k++) P[k] /= e;
}
export const toP = (scroll) => { const x = clamp01(scroll) * N, k = Math.min(N - 1, Math.floor(x)); return P[k] + (P[k + 1] - P[k]) * (x - k); };
export const toScroll = (p) => { p = clamp01(p); let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; if (P[m] <= p) a = m; else b = m; } return (a + (p - P[a]) / (P[b] - P[a])) / N; };

/** The speed limit, in screens of scroll a second, like the portfolio's drone: a hard flick can't whip the camera. Only the dive from orbit may go faster. */
const TOP = 0.95, DIVE = 2; export const pace = (p) => TOP + (DIVE - TOP) * smooth(0.02, 0.07, p) * (1 - smooth(0.24, 0.284, p));
/** How far the scroll may run ahead of her, in seconds of flight. The rest of a flick is dropped, so she never flies on long after you stop. */
export const LEASH = 0.7;
/** One step of a spring that eases to `to` and never beats `max` a second. o: { x, v } */
export const chase = (o, to, max, dt, T = 0.26) => { const w = 2 / T, e = w * dt, k = 1 / (1 + e + 0.48 * e * e + 0.235 * e * e * e), c = Math.max(-max * T, Math.min(max * T, o.x - to)), g = o.x - c, q = (o.v + w * c) * dt; o.v = (o.v - w * q) * k; let x = g + (c + q) * k; if (to - o.x > 0 === x > to) { x = to; o.v = 0; } o.x = x; };

/** The cruise: p a second when nobody is scrolling (the portfolio's idle drift, along a flight path). 0 is a place to rest: there the scene moves by the clock instead. */
const CRUISE = [[0, 0], [0.05, 0], [0.062, 0.006], [0.1, 0.012], [0.2, 0.011], [0.246, 0.005], [0.282, 0.0045], [0.304, 0.004], [0.33, 0.0026], [0.396, 0.0026], [0.43, 0.0032], [0.462, 0.003], [0.5, 0.0016], [0.55, 0.002], [0.56, 0.0014], [0.598, 0.0014], [0.606, 0.003], [0.63, 0.005], [0.652, 0.0016], [0.664, 0], [0.6765, 0], [0.679, 0.0016], [0.6852, 0.0014], [0.688, 0.0011], [0.692, 0.0013], [0.698, 0.0035], [0.722, 0.004], [0.745, 0.0028], [0.79, 0.0028], [0.798, 0], [0.808, 0], [0.82, 0.0045], [0.835, 0.0016], [0.872, 0.0016], [0.897, 0.0022], [0.903, 0.0026], [0.92, 0.0026], [0.926, 0], [0.936, 0], [0.942, 0.0022], [0.955, 0.003], [0.975, 0.004], [0.992, 0.004], [0.9999, 0.0006], [1, 0]];
export const cruise = (p) => { let i = 1; while (i < CRUISE.length - 1 && p > CRUISE[i][0]) i++; const a = CRUISE[i - 1], b = CRUISE[i]; return lerp(a[1], b[1], clamp01((p - a[0]) / (b[0] - a[0]))); };

/** Through the cloud: once she tips over, the next two seconds play by themselves. */
export const GUIDE = { from: 0.2845, to: 0.3035, secs: 2.8 };
