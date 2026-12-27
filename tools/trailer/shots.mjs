/* The trailer, as a cut list. p is where on the flight, s is seconds, mark puts the small name at the top.
   Between shots the picture blinks to black, like the opening of the site. */
const line = (a, b, ease = 0) => (k) => a + (b - a) * (ease ? k * k * (3 - 2 * k) * ease + k * (1 - ease) : k);
export const FPS = 30, W = 1920, H = 1080;
/* The score runs at 120 beats a minute, so a bar is two seconds and every big cut lands on one. */
export const SHOTS = [
  { id: "satellite", s: 3.5, p: () => 0, set: { gate: 1 }, open: "fade", slow: true },
  ...[0.5, 0.352, 0.668, 0.5715, 0.7085, 0.785, 0.881, 0.8992].map((q, i) => ({ id: `peek${i}`, s: 0.375, p: line(q, q + 0.0012), set: { blur: 0.8 - i * 0.03, warp: 0.03 }, slit: 0.42 + i * 0.075, peek: true, rods: () => 1 })),
  { id: "orbit", s: 5.5, p: (k) => (k < 0.42 ? 0.004 * k : 0.0017 + 0.125 * ((k - 0.42) / 0.58) ** 1.6), open: "curtain", pause: 1 },
  { id: "drop", s: 2.5, p: line(0.254, 0.281) },
  { id: "pierce", s: 3.5, p: line(0.2845, 0.309) },
  { id: "city", s: 4, p: (k) => 0.336 + 0.03 * (k < 0.4 ? k : k < 0.78 ? 0.4 + (k - 0.4) * 0.12 : 0.4456 + (k - 0.78) * 2.52), hold: [0.38, 0.76], mark: true },
  { id: "train", s: 4, p: line(0.474, 0.512), mark: true },
  { id: "station", s: 4, p: line(0.5575, 0.5825), mark: true },
  { id: "return", s: 4, p: line(0.588, 0.6045), mark: true },
  { id: "core", s: 4, p: line(0.645, 0.672), rods: (k) => 0.05 + 0.95 * Math.min(1, k * 1.7), mark: true },
  { id: "breach", s: 4, p: line(0.6995, 0.7225), mark: true },
  { id: "street", s: 3, p: line(0.752, 0.796), mark: true },
  { id: "parade", s: 3, p: line(0.834, 0.868), mark: true },
  { id: "flock", s: 2, p: line(0.8775, 0.892), mark: true },
  { id: "carve", s: 4, p: line(0.8948, 0.9118), mark: true },
  { id: "nest", s: 4, p: () => 1, call: 1.2, end: "fade" },
  { id: "title", s: 4, p: () => 1, card: true },
];
