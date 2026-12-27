import * as THREE from "three";
import { G, SEA, smooth, lerp, clamp01, band } from "./glsl.js";
import { createBird } from "./bird.js";
import { createSpace } from "./space.js";
import { createCity } from "./city.js";
import { createSky, createRain, createDeck, createSea, createSplash, createSpray, createPuffs, createDeep } from "./weather.js";
import { at, SEA_Y, STREET, NEST, studio, createRail, createReactor, createStreet, createNest } from "./stops.js";
import { createFlock, createParade, createGongs, GONGS } from "./skills.js";
import { createShield } from "./shield.js";
import { createAir } from "./air.js";
import { createPlant, AWAY as AWAY_BY } from "./plant.js";
import { createPost } from "./post.js";
import { mixU, DROP, SPLIT, WET } from "./lens.js";

/* The director. Everything on screen is a function of one number, p (0 orbit, 1 end), plus time. */
export const ACTS = [
  { id: "orbit", at: 0.045 }, { id: "kl", at: 0.352 }, { id: "trains", at: 0.482 }, { id: "reactor", at: 0.668 }, { id: "street", at: 0.785 }, { id: "models", at: 0.868 }, { id: "sound", at: 0.925 },
];
const v = (x, y, z) => new THREE.Vector3(x, y, z);

/** Smooth curve through keys [p, Vector3], with uneven spacing. */
function track(keys, tame) {
  const n = keys.length, m = keys.map(([t, x], i) => {
    if (!i || i === n - 1) return v(0, 0, 0); const [t0, a] = keys[i - 1], [t1, b] = keys[i + 1], h0 = t - t0, h1 = t1 - t;
    return x.clone().sub(a).multiplyScalar(h1 / h0).add(b.clone().sub(x).multiplyScalar(h0 / h1)).divideScalar(h0 + h1); });
  // tame: where keys are close together on one side and far apart on the other, a plain curve swings past and comes back. Hers must not: she would turn round
  if (tame) for (let i = 1; i < n - 1; i++) for (const k of ["x", "y", "z"]) { const a = (keys[i][1][k] - keys[i - 1][1][k]) / (keys[i][0] - keys[i - 1][0]), b = (keys[i + 1][1][k] - keys[i][1][k]) / (keys[i + 1][0] - keys[i][0]), lim = Math.min(Math.abs(a), Math.abs(b)) * (a * b > 0 ? 2.6 : 0.8); m[i][k] = Math.max(-lim, Math.min(lim, m[i][k])); }
  return (p, out = v(0, 0, 0)) => {
    if (p <= keys[0][0]) return out.copy(keys[0][1]); if (p >= keys[n - 1][0]) return out.copy(keys[n - 1][1]);
    let i = 0; while (p > keys[i + 1][0]) i++; const h = keys[i + 1][0] - keys[i][0], t = (p - keys[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return out.set(0, 0, 0).addScaledVector(keys[i][1], 2 * t3 - 3 * t2 + 1).addScaledVector(m[i], (t3 - 2 * t2 + t) * h).addScaledVector(keys[i + 1][1], 3 * t2 - 2 * t3).addScaledVector(m[i + 1], (t3 - t2) * h); };
}
const HOME = at(NEST.x, NEST.y, NEST.z), by = (deg, d, y) => { const a = Math.atan2(0.52, 0.85) + (deg * Math.PI) / 180; return HOME.clone().add(v(Math.sin(a) * d, y, Math.cos(a) * d)); }; // round the nest: 0 degrees looks straight into the sun
const PLUNGE = 0.603, BREACH = 0.7055, RAFT = at(-34, SEA_Y, 352), PIERCE = 0.2868, OUT = 0.2965, S = STREET, B = (x, y, z) => at(176 + x, SEA_Y - 92 + y, 96 + z);
const birdKeys = track([
  [0.195, v(-3100, 2380, -2700)], [0.235, v(-2420, 1790, -2130)], [0.25, v(-2170, 1520, -1910)], [0.258, v(-2090, 1345, -1840)], [0.275, v(-1950, 1268, -1720)], [0.284, v(-1820, 1200, -1610)], [0.29, v(-1640, 1050, -1450)], [0.2965, v(-1420, 890, -1250)], [0.304, v(-1050, 690, -920)], [0.313, v(-590, 455, -400)], [0.324, v(-400, 330, -90)], [0.337, v(-230, 210, -190)], [0.35, v(-95, 140, -110)], [0.364, v(-3, 118, -9)], [0.379, v(95, 125, 92)], [0.402, v(420, 218, 340)], [0.416, at(-60, 150, -1180)], [0.43, at(-120, 70, -700)],
  [0.445, at(-150, 28, -190)], [0.456, at(-85, 15, -70)], [0.466, at(-35, 10.5, -14)], [0.474, at(-3, 8.4, 6)], [0.482, at(14, 5.4, 8.4)], [0.503, at(19.5, 4.9, 7.5)], [0.525, at(26, 5.1, 7.6)], [0.545, at(33, 5.6, 8.2)], [0.555, at(52, 9, 7)], [0.559, at(120, 34, -24)], [0.5665, at(235, 54, -128)], [0.572, at(345, 60, -158)], [0.5775, at(465, 62, -161)], [0.581, at(529, 73, -122)], [0.584, at(516, 86, -56)], [0.587, at(455, 92, -38)], [0.5905, at(375, 80, -48)], [0.595, at(280, 58, -4)], [0.5985, at(196, 40, 46)], [0.601, at(160, 10, 67)], [PLUNGE, at(150, SEA_Y, 70)],
  [0.618, at(158, -58, 80)], [0.64, B(-13, 20, 15)], [0.655, B(-6, 13, 13)], [0.668, B(3, 18, 15)], [0.688, at(206, SEA_Y - 44, 138)], [0.6985, at(213, SEA_Y - 9, 150)], [BREACH, at(217, SEA_Y, 153)], [0.7155, at(222, SEA_Y + 9, 157)], [0.728, at(252, -9, 212)], [0.748, at(284, -5, 280)], [0.77, at(315, -6, 291)], [0.79, at(318, -5.5, 296)], [0.808, at(291, -9, 326)],
  [0.832, at(212, -17, 354)], [0.85, at(172, -19, 352)], [0.872, at(118, -18.5, 352)], [0.885, at(62, -15, 352)], [0.8925, at(26, SEA_Y + 5.6, 365)], [0.898, at(0, SEA_Y + 2.75, 371.4)], [0.902, at(-19, SEA_Y + 2.55, 372)], [0.909, at(-50, SEA_Y + 2.6, 372)], [0.917, at(-80, SEA_Y + 4.5, 372)], [0.923, at(-102, SEA_Y + 6, 372)], [0.94, at(-120, -16, 362)], [0.954, at(-146, -17, 356)], [0.963, HOME.clone().add(v(1.5, 4.6, 1))], [0.968, HOME.clone().add(v(0, 2.35, 0))],
], true);
// camera beside the bird: right, up, behind; and what it looks at, in the same frame
const REL = track([[0, v(-4.5, 4.4, 20)], [0.045, v(-2.5, 6, 18)], [0.09, v(0, 11, 13)], [0.15, v(0, 15, 10)], [0.2, v(0, 9, 15)], [0.24, v(-6, 5.5, 14)], [0.27, v(-8, 5.6, 15)], [0.284, v(-3, 10, 22)], [0.292, v(0, 12, 25)], [0.3, v(3, 7, 20)], [0.325, v(9, 2.6, 14)], [0.345, v(3, 2.2, 15)], [0.364, v(-3.2, -3.4, 13)], [0.382, v(-9, 3, 17)], [0.41, v(3, 8, 26)], [0.45, v(20, 9, 20)], [0.558, v(-5, 7, 22)], [0.567, v(-4, 4, 17)], [0.5745, v(1, 1.5, 14)], [0.579, v(-7, -2, 15)], [0.584, v(-11, -3, 13)], [0.589, v(-6, 4, 18)], [0.597, v(5, 5, 20)],
  [0.61, v(-2, 5, 20)], [0.63, v(-4, 6, 22)]]);
const RLOOK = track([[0, v(-2.6, -1.7, -12)], [0.045, v(-1.5, -3.4, -12)], [0.09, v(0, -10, -9)], [0.15, v(0, -14, -7)], [0.2, v(0, -8, -12)], [0.24, v(-2, 0, -10)], [0.272, v(-2, 0, -10)], [0.284, v(0, -7, -14)], [0.292, v(0, -9, -14)], [0.3, v(-1, -5, -20)], [0.325, v(-2, 1, -20)], [0.345, v(-2.4, 3, -20)], [0.364, v(-1.5, 7.5, -15)], [0.382, v(-3, 3, -24)], [0.41, v(-3, -3, -30)], [0.45, v(0, -3, -20)], [0.558, v(3, 1, -24)], [0.567, v(0, 0, -24)], [0.5745, v(0, 4, -20)], [0.579, v(3, 6, -14)], [0.584, v(4, 5, -14)], [0.589, v(2, -1, -20)], [0.597, v(0, -4, -20)], [0.61, v(0, -4, -8)], [0.63, v(0, -9, -14)]]);
const CAMK = track([[0.4, at(-52, 232, -1722)], [0.413, at(-46, 226, -1655)], [0.424, at(10, 140, -900)], [0.434, at(66, 54, -270)], [0.442, at(104, 21, -62)], [0.449, at(98, 9, 28)], [0.457, at(72, 5, 31)], [0.467, at(47, 4.1, 21)], [0.482, at(34, 3.6, 17)], [0.503, at(36.5, 2.9, 14.5)], [0.525, at(43, 3.8, 16)], [0.55, at(62, 4.4, 25)], [0.558, at(74, 14, 32)], [0.566, at(110, 22, 60)], [0.582, at(500, 92, 10)], [0.587, at(440, 97, -4)], [0.5905, at(347, 84, -18)], [0.595, at(250, 58, 24)], [0.5985, at(166, 32, 66)], [0.602, at(136, SEA_Y + 3.4, 88)], [0.608, at(138, SEA_Y + 1.8, 88)], [0.617, at(142, SEA_Y - 14, 98)],
  [0.64, B(-26, 40, 38)], [0.668, B(12, 25, 35)], [0.686, at(206, SEA_Y - 36, 172)], [0.6965, at(204, SEA_Y - 1.4, 174)], [0.7015, at(204, SEA_Y - 0.05, 174.5)], [0.712, at(205, SEA_Y + 0.1, 175)], [0.7185, at(210, SEA_Y + 2.4, 184)], [0.745, at(262, -4, 316)], [0.785, at(300, 3, 324)], [0.808, at(290, -6, 366)], [0.835, at(236, -18, 358)], [0.85, at(198, -14.5, 353)], [0.862, at(166, -14.5, 351.5)], [0.872, at(140, -11, 350)], [0.879, at(112, -3, 318)], [0.887, at(52, -6, 322)], [0.8945, at(-9, SEA_Y + 2.6, 357)], [0.9, at(-15, SEA_Y + 1.5, 359.5)], [0.9065, at(-20, SEA_Y + 1.7, 361)], [0.914, at(-4, SEA_Y + 5, 362)], [0.921, at(9, -15.4, 361)], [0.934, at(9, -15.4, 363)], [0.944, at(-22, -15.5, 378)], [0.958, by(34, 34, 7)], [0.97, by(26, 14, 3.4)], [0.985, by(14, 8.4, 2.7)], [1, by(4, 7.4, 2.5)]]);
const LOOKK = track([[0.4, at(-55, 215, -1640)], [0.42, at(-60, 60, -400)], [0.434, at(-6, 6, 0)], [0.442, at(4, 4, 0)], [0.449, at(-6, 6, -4)], [0.457, at(-14, 6.5, -6)], [0.467, at(1, 4.2, 2)], [0.482, at(9, 3, 3.6)], [0.503, at(12, 3, 3)], [0.525, at(18, 3.8, 3.6)], [0.55, at(36, 6.4, 6)], [0.558, at(76, 16, -4)], [0.566, at(200, 34, -40)], [0.582, at(516, 82, -60)], [0.587, at(462, 90, -50)], [0.5905, at(385, 76, -62)], [0.595, at(292, 52, -14)], [0.5985, at(206, 34, 36)], [0.602, at(150, SEA_Y + 4.5, 70)], [0.608, at(150.5, SEA_Y + 2.5, 70)], [0.617, at(157, -56, 79)],
  [0.64, B(-4, 8, 4)], [0.668, B(1, 6, 2)], [0.686, at(206, SEA_Y - 45, 138)], [0.6965, at(213, SEA_Y - 5, 151)], [0.7015, at(215, SEA_Y + 0.6, 152)], [0.712, at(218, SEA_Y + 2.6, 154)], [0.7185, at(232, SEA_Y + 9, 170)], [0.745, at(S.x - 8, S.y + 4, S.z)], [0.785, at(S.x - 7, S.y + 4, S.z)], [0.808, at(270, -14, 262)], [0.835, at(190, -19, 351)], [0.85, at(160, -21.5, 352)], [0.862, at(130, -21.5, 352)], [0.872, at(102, -19, 352)], [0.879, at(84, -14, 352)], [0.888, at(50, -14, 354)], [0.8945, at(12, -20, 369)], [0.9, at(-10, -22, 372)], [0.909, at(-50, -22, 370)], [0.92, at(-34, -22.6, 351.5)], [0.934, at(-35, -23.3, 352)], [0.944, at(-60, -21, 353)], [0.958, HOME.clone().add(v(0, 3, 0))], [0.97, HOME.clone().add(v(0, 2.7, 0))], [0.985, HOME.clone().add(v(0, 2.75, 0))], [1, HOME.clone().add(v(0, 2.75, 0))]]);
/* The station and the core stand across the water from the railway: everything from the crossing to the core is keyed near the track and carried over there.
   Under water, where there is only blue, the whole stage steps back in one frame and nobody can tell. `now` is where the flight is, so both sides of the step agree. */
const OVER = at(AWAY_BY.x, 0, AWAY_BY.z).sub(at(0, 0, 0)), STEP = 0.679; let now = 0;
const over = (p) => (p < 0.64 ? smooth(0.5545, 0.5655, p) : now < STEP && p < 0.75 ? 1 : 0), carried = (k) => (p, out) => { out = k(p, out); const w = over(p); return w ? out.addScaledVector(OVER, w) : out; };
const birdAt = carried(birdKeys), CAM = carried(CAMK), LOOK = carried(LOOKK);
const APPROACH = HOME.clone().sub(at(-146, NEST.y, 356)).setY(0).normalize().add(v(0, -0.18, 0)).normalize();
const relW = (p) => Math.max(1 - smooth(0.396, 0.411, p), band(0.5555, 0.5605, 0.5825, 0.589, p));
// past the gongs in a straight line with one wing in the water; then she lifts off and soars far behind them, by the clock, until you scroll on
const JOIN = 0.917, REST = 0.931, AWAY = 0.936, HOMEWARD = 0.954, SOAR = at(-80, SEA_Y, 344), RING = 28, TURN0 = (() => { const e = at(-80, SEA_Y, 372).sub(SOAR); return Math.atan2(e.z, e.x); })(), turnAt = (p) => { const x = clamp01((p - JOIN) / (REST - JOIN)); return TURN0 + 1.9 * (x - x * x / 2); };

export function createStage(canvas, { base, small, reduced, quality }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", alpha: false }); renderer.setClearColor(0x000000, 1); renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, 0.4, 14000), mcam = new THREE.PerspectiveCamera(), post = createPost(renderer, { small });
  const bird = createBird(), space = createSpace(base, { small }), city = createCity({ small }), sky = createSky(), rain = createRain(small ? 2600 : 7000), deck = createDeck({ small }), sea = createSea({ small }), splash = createSplash(small ? 1200 : 3600), deep = createDeep();
  const puffs = [createPuffs(small ? 44 : 90, 1), createPuffs(small ? 40 : 80, 0)], parade = createParade({ small }), air = createAir(), shield = createShield(), spray = createSpray(small ? 320 : 900), rail = createRail({ small }), reactor = createReactor(), street = createStreet(), plant = createPlant({ small }), flock = createFlock({ small }), gongs = createGongs(), nest = createNest();
  const sunL = new THREE.DirectionalLight(0xffffff, 1); scene.add(sunL, sunL.target);
  scene.add(space.group, sky, deep, city.group, sea.mesh, rain.mesh, deck.mesh, spray.mesh, puffs[0].mesh, puffs[1].mesh, parade.group, splash.mesh, splash.bubbles, rail.group, reactor.group, plant.group, street.group, flock.group, gongs.group, nest.group, bird.group, shield.group);
  bird.group.add(air.mesh);
  const env = [studio(renderer, false), studio(renderer, true)]; G.uMirror.value = post.mirror.texture; splash.u.uAt.value.copy(birdAt(PLUNGE)); puffs[0].u.uAt.value.copy(birdAt(PIERCE)); deck.u.uAx.value.copy(birdAt(OUT)).sub(birdAt(PIERCE)).normalize(); { const h = birdAt(PIERCE); deck.u.uHole.value.set(h.x, h.y, h.z, 0); }
  const S0 = { p: 0, time: 0, speed: 0, still: 0, storm: 1, under: 0, dawn: 0, altitude: 408000, power: 0, train: 0, hover: null, act: 0, fall: 0, rush: 0, make: 0, made: 0, pulse: 0, pulseV: 1, plip: 0, plipX: 0, brush: 0 };
  const input = { hold: false, mx: 0, my: 0, rods: null, year: null, hover: null, fly: 1, idle: 0, gate: 0, arrive: 1, near: 0, wake: 0, birth: 0, left: 0, blur: 0, warp: 0, black: 0, spin: 0 };
  const mid = new THREE.Vector2(), DIVE = v(0.2, -0.46, -0.86).normalize() ; let left = 0;
  const ptr = { x: 0, y: 0, v: 0, b: 0 }, brushD = v(0, 0, -1), sunP = v(0, 0, 0), dab = v(1e6, 0, 0); let focus = 20, was = 0, dabAt = 0; const pulse = (x, z, amp, c, vol = 1) => { sea.pulse(x, z, amp, ...c); S0.pulse = G.uTime.value + 1; S0.pulseV = vol; }, GOLD = [1.5, 0.78, 0.26], COOL = [0.32, 0.72, 0.9];
  let W = 1, H = 1, dpr = 1, W0 = 1, H0 = 1, still = 0, fall = 0, run = 0, lastP = 0, mx = 0, my = 0, flashAt = 3, flash = 0, wake = 0, slow = 0, bankS = 0, sx = 0, sy = 0; const flyIn = v(0, 0, 0); const pos = v(0, 0, 0), t1 = v(0, 0, 0), t2 = v(0, 0, 0), c = v(0, 0, 0), l = v(0, 0, 0), c2 = v(0, 0, 0), l2 = v(0, 0, 0), fwd = v(0, 0, -1), hd = v(0, 0, -1), rt = v(1, 0, 0), UP = v(0, 1, 0), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  const maxDpr = quality || Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75); dpr = maxDpr;

  function resize(w = W0, h = H0) { W0 = w; H0 = h; W = Math.round(w * dpr); H = Math.round(h * dpr); renderer.setSize(W, H, false); post.size(W, H); deck.size(W, H); space.su.uDpr.value = dpr; city.dpr(dpr); }
  const relFrame = (o, src) => o.copy(pos).addScaledVector(rt, src.x).addScaledVector(UP, src.y).addScaledVector(hd, -src.z);

  /** Put the whole world in the state it has at p. */
  let off = 0, om = 12; const tipP = v(0, 0, 0), lastT = v(0, 0, 0); const pA = v(0, 0, 0), vA = v(0, 0, 0), pB = v(0, 0, 0), vB = v(0, 0, 0), spin = (a, p, o) => o.set(SOAR.x + Math.cos(a) * RING, SEA + 4.5 + 7 * smooth(JOIN, REST, p), SOAR.z + Math.sin(a) * RING);
  /** Where she is at p. Behind the gongs `off` is how far the clock has carried her round; on the way out she leaves from wherever that is, so nothing snaps. */
  function path(p, o) {
    if (p <= JOIN) { birdAt(p, o); const k = smooth(0.905, JOIN, p) * off; if (k) { const x = o.x - SOAR.x, z = o.z - SOAR.z, c = Math.cos(k), s = Math.sin(k); o.x = SOAR.x + x * c - z * s; o.z = SOAR.z + x * s + z * c; } return o; }
    if (p <= AWAY) return spin(turnAt(p) + off, p, o); if (p >= HOMEWARD) return birdAt(p, o);
    const a = turnAt(1) + off, e = (p - AWAY) / (HOMEWARD - AWAY), e2 = e * e, e3 = e2 * e; spin(a, 1, pA); vA.set(-Math.sin(a), 0.12, Math.cos(a)).multiplyScalar(48); birdAt(HOMEWARD, pB); birdAt(HOMEWARD + 0.001, vB).sub(pB).multiplyScalar((HOMEWARD - AWAY) / 0.001); if (vB.length() > 130) vB.setLength(130);
    o.set(0, 0, 0).addScaledVector(pA, 2 * e3 - 3 * e2 + 1).addScaledVector(vA, e3 - 2 * e2 + e).addScaledVector(pB, 3 * e2 - 2 * e3).addScaledVector(vB, e3 - e2); o.y += Math.sin(Math.PI * e) ** 2 * 5.5; return o;
  }
  const qs = new THREE.Quaternion(), qr = new THREE.Quaternion(); let qp = -1, kept = 1, auto = 0, eased = 0, skim = 0, soar = 0, ringA = 0, prevP = 0, glance = v(0, 0, 0), gaze = v(0, 0, 0), nextLook = 0, blinkAt = 2, call = 9;
  function pose(p, dt, main = true) {
    now = p;
    const time = G.uTime.value, orbit = p < 0.2, wet = p > PLUNGE && p < BREACH, tall = W / H < 0.8;
    if (orbit) { if (main) left = input.gate > 0 ? 0 : left + Math.max(0, dt) * (input.black > 0.9 || input.blur ? 0 : 1); space.update(p, time, input.gate, tall, { arrive: input.arrive, open: input.wake, birth: input.birth, left, mx, my }); }
    // --- where she is
    if (orbit) { pos.set(0, 0, 0); const d = smooth(0.035, 0.12, p); fwd.set(0, -Math.sin(d * 1.28), -Math.cos(d * 1.28)); hd.set(0, 0, -1); }
    else { if (main && dt) { if (p > JOIN && p < AWAY) off += dt * 0.5 * slow * smooth(JOIN, REST, p) * (1 - smooth(AWAY - 0.002, AWAY, p)) * (input.rewind ? -1 : 1); else if (p <= JOIN) { off -= Math.round(off / (2 * Math.PI)) * 2 * Math.PI; off -= Math.max(-1.1, Math.min(1.1, off * 1.4)) * dt; if (Math.abs(off) < 1e-4) off = 0; } }
      path(p, pos); path(p + 0.0035, t1); path(p - 0.0035, t2); if (t1.distanceToSquared(t2) > 0.02) fwd.copy(t1).sub(t2).normalize(); path(p + 0.012, t1); path(p - 0.008, t2); hd.copy(t1).sub(t2).setY(0); if (hd.lengthSq() < 0.01) hd.set(-0.7, 0, -0.7); hd.normalize();
      skim = band(0.8955, 0.8995, 0.907, 0.912, p); soar = band(JOIN, 0.924, 0.936, 0.943, p);
      if (p > JOIN && p <= AWAY) { ringA = turnAt(p) + off; t2.set(-Math.sin(ringA), 0, Math.cos(ringA)); const k = band(JOIN, JOIN + 0.002, 0.933, 0.936, p); fwd.lerp(t2, k).normalize(); hd.lerp(t2, k).normalize(); } pos.y += Math.sin(time * 1.7) * 0.09 * skim + Math.sin(time * 0.7) * 0.9 * soar; }
    { const k = smooth(0.95, 0.96, p); if (k > 0) { fwd.lerp(APPROACH, k).normalize(); hd.lerp(APPROACH, k).setY(0).normalize(); } } // she comes in level and settles, instead of tipping over at the last moment
    { const k = band(0.462, 0.471, 0.546, 0.556, p); if (k > 0) { t1.set(Math.SQRT1_2, 0, -Math.SQRT1_2); fwd.lerp(t1, k).normalize(); hd.lerp(t1, k).normalize(); } } // beside the train she only ever faces the way it is going
    rt.crossVectors(hd, UP).normalize();
    const free = (1 - Math.max(smooth(0.94, 0.965, p), band(0.594, 0.602, 0.62, 0.64, p), band(0.68, 0.695, 0.715, 0.73, p))) * (1 - Math.max(skim, soar)); pos.addScaledVector(rt, mx * 1.5 * free).addScaledVector(UP, my * 0.8 * free + Math.sin(time * 1.1) * 0.18 * free); { const k = input.idle * free; pos.addScaledVector(rt, Math.sin(time * 0.61) * 1.3 * k).addScaledVector(hd, Math.sin(time * 0.43) * 1.6 * k); }
    flyIn.set(0, 0, 0); if (input.fly < 1) { const k = 1 - input.fly; flyIn.addScaledVector(rt, k * k * 26).addScaledVector(UP, -k * k * 15).addScaledVector(hd, -k * 6); }
    // --- the camera
    REL(p, c2); RLOOK(p, l2); if (tall) { c2.multiplyScalar(1.3); l2.x *= 0.15; l2.y += p < 0.1 ? -1.6 : -1; } relFrame(c, c2); relFrame(l, l2); const w = relW(p);
    if (w < 1) { CAM(p, c2); LOOK(p, l2); c2.y = lerp(c2.y, SEA + lerp(-0.06, 0.12, smooth(0.7015, 0.712, p)), band(0.6985, 0.7015, 0.712, 0.7155, p)); const cy = c2.y; if (tall) c2.add(t1.copy(c2).sub(l2).multiplyScalar(p > 0.45 && p < 0.56 ? 0.25 : p > 0.72 && p < 0.82 ? 0.55 : 0.3)); if (tall) c2.y = lerp(c2.y, cy, band(0.685, 0.695, 0.717, 0.73, p)); if (tall && p > 0.73) c2.y = Math.max(c2.y, SEA + 1.4); c.lerp(c2, 1 - w); l.lerp(l2, 1 - w); }
    { const k = band(0.888, 0.895, 0.911, 0.9195, p) * 0.93; if (k > 0) l.lerp(t2.copy(pos).add(v(0, -0.5, 0)), k); } // the skim: the camera only drifts, she is the one that moves through the picture
    { const k = tall ? band(0.576, 0.583, 0.596, 0.6005, p) * 0.94 : band(0.583, 0.586, 0.597, 0.6005, p) * 0.6; if (k > 0) l.lerp(pos, k); } { const k = band(AWAY, 0.942, 0.95, 0.957, p) * 0.7; if (k > 0) l.lerp(pos, k); } { const k = (1 - smooth(0.413, 0.427, p)) * smooth(0.4, 0.41, p); if (k > 0) l.lerp(pos, k); }
    if (input.idle > 0 && !(p > 0.685 && p < 0.725)) { const a = input.idle * 0.05 * Math.sin(time * 0.37) * (1 - band(0.89, 0.896, 0.912, 0.92, p)), x = c.x - l.x, z = c.z - l.z, C = Math.cos(a), S = Math.sin(a), b = 1 + input.idle * 0.02 * Math.sin(time * 0.29); if (!orbit) { c.x = l.x + (x * C - z * S) * b; c.z = l.z + (x * S + z * C) * b; } }
    c.addScaledVector(rt, mx * -0.5).addScaledVector(UP, my * -0.3); if (!orbit && Math.abs(c.y - SEA) < 0.5 && (p < 0.59 || p > 0.73)) c.y = SEA + 0.5;
    if (orbit && input.gate > 0) { // the first page: she is folded up inside the satellite. When it opens she drops for Earth, and the camera goes through the hull after her
      const S = space.sat.position, B = input.birth, go = B * B * (0.35 + 0.65 * B), k = smooth(0.1, 0.72, B); pos.copy(space.cradle).applyQuaternion(space.sat.quaternion).add(S).add(t1.set(0.7, -1.3, 0)).addScaledVector(DIVE, go * 190); pos.x += Math.sin(B * 3.1) * 5; fwd.lerp(DIVE, smooth(0.05, 0.4, B)).normalize();
      c.set(S.x - (tall ? 1 : 5) + Math.sin(time * 0.13) * 2.5 - mx * 1.5, S.y + 3.5 + my * 0.8, S.z + (tall ? 34 : 33) - input.near * 5); l.set(S.x, S.y - (tall ? 8 : 5.2) * (1 - input.wake * 0.6), S.z - 2);
      c.lerp(t1.copy(pos).addScaledVector(DIVE, -9.5).add(v(0, 3.6, 0)), k); l.lerp(pos, smooth(0, 0.3, B)); }
    if (p > 0.968 && input.spin) { const a = input.spin * smooth(0.968, 0.985, p), C = Math.cos(a), S = Math.sin(a); for (const o of [c, l]) { const x = o.x - pos.x, z = o.z - pos.z; o.x = pos.x + x * C - z * S; o.z = pos.z + x * S + z * C; } c.y += Math.abs(a) * 0.25; } // dragged: walk round her
    const shake = reduced ? 0 : (band(0.1, 0.17, 0.2, 0.225, p) * 0.22 + smooth(120, 420, S0.speed) * 0.05 * (p > 0.27 && p < 0.44 ? 1 : 0)) * (1 - eased); c.x += Math.sin(time * 41) * shake; c.y += Math.sin(time * 53 + 1) * shake;
    camera.position.copy(c); camera.up.set(0, 1, 0); if (orbit) camera.up.set(0, 1, -smooth(0.05, 0.12, p) * 2.5).normalize(); camera.lookAt(l);
    camera.fov = (tall ? 56 : 42) + band(0.1, 0.17, 0.2, 0.245, p) * 16 + band(0.28, 0.33, 0.37, 0.41, p) * 12 + band(0.6, 0.62, 0.7, 0.73, p) * 8; if (!orbit) camera.rotateZ(-bankS * 0.22 * w); camera.aspect = W / H; camera.near = orbit ? (input.gate > 0 ? 0.5 : 1) : 0.35; if (input.gate > 0) camera.fov += smooth(0.1, 0.7, input.birth) * 26 - input.wake * 3;
    // with words on screen, the subject steps aside for them: right on a wide screen, up on a phone
    const say = Math.max(band(0.31, 0.33, 0.395, 0.41, p), band(0.445, 0.465, 0.55, 0.565, p), band(0.632, 0.648, 0.68, 0.695, p), band(0.732, 0.75, 0.81, 0.828, p), band(0.828, 0.838, 0.89, 0.9, p) * 0.85, band(0.914, 0.923, 0.935, 0.945, p) * 0.72, smooth(0.962, 0.982, p) * 1.25); sx = tall ? 0 : -0.14 * say * W; sy = (tall ? 0.13 : 0.02) * say * H; camera.setViewOffset(W, H, sx, sy, W, H); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    // --- her body
    const g = bird.group, perch = smooth(0.957, 0.969, p); { const k = smooth(0.6, 0.97, Math.abs(fwd.y)); m4.lookAt(v(0, 0, 0), fwd, t1.copy(UP).multiplyScalar(1 - k).addScaledVector(hd, fwd.y > 0 ? -k : k)); q.setFromRotationMatrix(m4); const r = Math.PI * band(0.687, 0.698, 0.7095, 0.7245, p); if (r) q.multiply(qr.setFromAxisAngle(t1.set(0, 0, 1), r)); } // out of the water on her back, then half a roll to come level
    path(p + 0.01, t1); path(p, t2); const nx = t1.sub(t2).setY(0).normalize(), turn = orbit ? 0 : clamp01(Math.abs(nx.dot(rt)) * 2.4) * Math.sign(nx.dot(rt)); const bt = (turn * 0.75 + mx * 0.35) * (1 - perch) * (1 - Math.max(skim, soar)) + (0.74 + Math.sin(time * 2.3) * 0.035) * skim + (0.42 + Math.sin(time * 0.6) * 0.1) * soar; bankS += (bt - bankS) * Math.min(1, dt * 5);
    if (perch > 0) q.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.62, PERCH, 0, "YXZ")), perch); if (main) { if (dt && Math.abs(p - qp) < 0.02 && p > 0.2) qs.slerp(q, 1 - Math.exp(-dt * 11)); else if (dt || qp < 0) qs.copy(q); if (dt) qp = p; g.quaternion.copy(qs); } else g.quaternion.copy(q); g.rotateZ(-bankS); g.position.copy(pos).add(flyIn); g.scale.setScalar(input.gate > 0 ? lerp(0.6, 1, input.wake) : p > 0.94 ? lerp(1, 0.62, perch) : lerp(1, 0.55, band(0.455, 0.475, 0.565, 0.585, p)) * lerp(1, 0.8, smooth(0.7, 0.74, p)));
    const dive = Math.max(input.gate > 0 ? 1 - smooth(0.35, 0.9, input.wake) + smooth(0.45, 0.8, input.birth) * 0.9 : 0, band(0.05, 0.1, 0.2, 0.225, p), band(0.236, 0.25, 0.256, 0.264, p) * 0.7, band(0.279, 0.286, 0.297, 0.309, p) * 0.94, band(0.355, 0.36, 0.368, 0.374, p) * 0.35, band(0.5975, 0.6005, 0.622, 0.64, p), perch, band(0.684, 0.692, 0.704, 0.709, p) * 0.85), rail_ = band(0.46, 0.472, 0.55, 0.56, p), swim = Math.max(band(0.5975, 0.6005, 0.722, 0.732, p), band(0.8935, 0.898, 0.9085, 0.912, p)), glide = Math.max(rail_, swim, soar * smooth(-0.35, 0.25, Math.sin(time * 1.05)), band(0.568, 0.572, 0.58, 0.584, p) * 0.9, band(0.256, 0.262, 0.272, 0.28, p) * 0.6, band(0.335, 0.345, 0.385, 0.4, p), band(0.48, 0.5, 0.54, 0.56, p) * 0.5, band(0.64, 0.655, 0.67, 0.685, p), band(0.76, 0.78, 0.8, 0.82, p) * 0.7);
    const flut = perch * band(0, 0.12, 0.5, 0.95, call); head(p, dt, main, perch); const fl = bird.update(main ? dt * slow * (input.rewind ? -1 : 1) : 0, { beat: flut > 0 ? 3.4 : orbit ? 1.15 : wet ? 0.7 : 2.3, amp: Math.max((1 - glide * 0.72) * (1 - dive) * (1 - rail_ * 0.94) * (1 - swim), flut * 0.55), fold: dive * (1 - flut * 0.62), glide: Math.max(glide, flut), spread: lerp(0.9, 0.35, dive), perch: perch > 0.5 }); S0.flap = Math.floor(fl / 6.2832 + 0.2); S0.wing = (1 - glide * 0.72) * (1 - dive) * (1 - rail_) * (1 - swim); // a wing in water is held still: she glides
    { const k = orbit || wet ? 0 : Math.max(band(0.464, 0.478, 0.552, 0.562, p), band(0.5685, 0.573, 0.582, 0.587, p) * 0.8, band(0.36, 0.366, 0.378, 0.386, p) * 0.6); air.u.uAir.value = k * (1 - still * 0.55); air.mesh.visible = k > 0.01; if (main) air.u.uRun.value += dt * slow; S0.air = k * (1 - still); }
    const u = bird.u; const lightK = orbit ? 0 : band(0.612, 0.638, 0.6985, 0.7085, p); u.uReal.value = input.ghost ?? smooth(0.085, 0.155, p) * (1 - lightK); u.uCool.value = orbit ? input.gate * (0.45 - 0.35 * input.wake) : 1; // by the core she is light again: there is nothing in her to irradiate
    { const k = band(0.628, 0.644, 0.676, 0.688, p); if (main) shield.update(k, 0.12 + 0.95 * clamp01(reactor.u.uPow.value), g.position, reactor.centre); S0.shield = k * clamp01(reactor.u.uPow.value); } u.uHeat.value = band(0.085, 0.125, 0.16, 0.19, p) * 1.2 + (input.gate > 0 ? 0.25 + 0.1 * Math.sin(time * 2.2) + input.near * 0.25 + band(0.2, 0.6, 0.7, 1, input.wake) * 0.6 - 0.22 * input.wake : 0);
    const dn = G.uDawn.value; if (orbit) { u.uKeyDir.value.copy(space.sun); u.uKey.value.setRGB(2.3, 2.1, 1.85); u.uFill.value.setRGB(0.06, 0.1, 0.18); u.uGround.value.setRGB(0.12, 0.2, 0.34); }
    else if (wet) { u.uKeyDir.value.copy(reactor.centre).sub(pos).normalize(); const f = reactor.u.uPow.value * 26 / (18 + pos.distanceTo(reactor.centre)); u.uKey.value.setRGB(0.12 * f + 0.1, 0.8 * f + 0.2, 1.9 * f + 0.24); u.uFill.value.setRGB(0.05, 0.16, 0.18); u.uGround.value.setRGB(0.02, 0.12, 0.22); }
    else { u.uKeyDir.value.set(0.35, 0.75, 0.45).normalize().lerp(G.uSun.value, dn).normalize(); u.uKey.value.setRGB(lerp(0.5, 2.6, dn), lerp(0.62, 1.55, dn), lerp(0.7, 0.8, dn)); u.uFill.value.setRGB(lerp(0.13, 0.32, dn), lerp(0.19, 0.42, dn), lerp(0.23, 0.46, dn)); u.uGround.value.setRGB(lerp(0.2, 0.42, dn), lerp(0.12, 0.3, dn), lerp(0.06, 0.18, dn)); if (perch > 0) { t1.copy(camera.position).sub(pos).normalize(); u.uKeyDir.value.lerp(t1.multiplyScalar(0.8).addScaledVector(rt, 0.5).add(v(0, 0.55, 0)).normalize(), perch * 0.78).normalize(); u.uFill.value.lerp(new THREE.Color(0.5, 0.62, 0.66), perch * 0.7); } }
    if (orbit && main) { t1.copy(input.birth > 0 ? space.sat.position : pos).project(camera); mid.set((t1.x * 0.5 + 0.5) * camera.aspect, t1.y * 0.5 + 0.5); space.xray(input.mx, input.my, camera.aspect, mid, dt, input.gate > 0 && input.arrive > 0.6 ? 1 : 0, input.near); }
  }

  const PERCH = Math.atan2(-Math.sin(Math.atan2(0.52, 0.85) + 0.72), -Math.cos(Math.atan2(0.52, 0.85) + 0.72)); // three quarters on to the camera
  /** Birds look in jumps, not sweeps: at the pointer if there is one, at you, or at something out at sea. */
  function head(p, dt, main, perch) {
    if (!main) return; const T = performance.now() / 1000, u = bird.u; call += dt;
    if (T > nextLook) { nextLook = T + 0.7 + Math.random() * 2.2; const at = Math.random(); glance.set(at < 0.65 ? -0.55 : at < 0.82 ? -0.15 : 0.3, (Math.random() - 0.4) * 0.3, at < 0.65 ? (Math.random() - 0.5) * 0.6 : 0); }
    t1.set(glance.x + mx * 0.5, glance.y - 0.5 + my * 0.35, glance.z).multiplyScalar(perch); if (call < 1.1) t1.set(-0.5 * perch, 0.1 * perch, 0); gaze.lerp(t1, 1 - Math.exp(-dt * 16)); u.uHead.value.copy(gaze);
    if (T > blinkAt) blinkAt = T + 1.6 + Math.random() * 3.4; u.uBlink.value = perch * band(0, 0.05, 0.08, 0.15, blinkAt - T); u.uBeak.value = call < 1.15 ? Math.abs(Math.sin(call * 38)) * band(0, 0.05, 0.9, 1.15, call) : 0;
  }

  function world(p, dt) {
    const time = G.uTime.value, orbit = p < 0.2, under = !orbit && camera.position.y < SEA, dn = smooth(0.672, 0.704, p);
    G.uUnder.value = under ? 1 : 0; G.uDawn.value = dn; G.uStorm.value = (1 - dn) * (1 - still * 0.75); G.uStill.value = eased; G.uFlash.value = p > 0.19 && p < 0.6 ? flash : 0; G.uHigh.value = smooth(26, 60, camera.position.y - SEA);
    const near = p > 0.41 && p < 0.72, air = !orbit && !under;
    space.group.visible = orbit; sky.visible = air; deep.visible = under; city.group.visible = air; sea.mesh.visible = !orbit; deck.mesh.visible = air && p < 0.322; deck.u.uIn.value = 1 - smooth(0.302, 0.32, p); rain.mesh.visible = air && p > 0.246 && p < 0.64; rain.u.uAmount.value = band(0.246, 0.256, 0.62, 0.64, p) * lerp(0.35, 1, smooth(0.27, 0.3, p)); rain.u.uFall.value = fall;
    rail.group.visible = air && p > 0.4; plant.group.visible = air && p > 0.4; if (under && p > 0.64 && p < 0.69) kept = clamp01(reactor.u.uPow.value); plant.update(p < 0.64 ? 0.85 : 0.12 + 0.88 * kept); reactor.group.visible = under; reactor.group.position.copy(at(0, 0, 0)).addScaledVector(OVER, p < STEP ? 1 : 0); reactor.centre.copy(at(reactor.local.x, reactor.local.y, reactor.local.z)).addScaledVector(OVER, p < STEP ? 1 : 0); street.group.visible = air && p > 0.68; flock.group.visible = air && p > 0.862 && p < (W / H < 0.8 ? 0.906 : 0.952); parade.group.visible = air && p > 0.827 && p < 0.899; if (parade.group.visible) { parade.update(p, time, W / H < 0.8); if (dt) parade.items.forEach((o) => { if (o.was <= 0.12 && o.k > 0.12) { o.m.getWorldPosition(t1); sea.ripple(t1.x, t1.z, 1.3); S0.rose = time; } if (!o.was && o.k > 0) { S0.make = time; S0.made++; } }); } { const st = ((p - 0.2849) / 0.0165) * 5, s2 = band(0.2858, 0.2874, 0.2975, 0.3015, p); puffs[0].u.uT.value = st; puffs[1].u.uT.value = s2; puffs[1].u.uAt.value.copy(pos); puffs[1].u.uDir.value.copy(fwd); puffs[0].mesh.visible = air && st > 0 && st < 4; puffs[1].mesh.visible = air && s2 > 0; deck.u.uHole.value.w = 34 * smooth(PIERCE - 0.0004, 0.299, p); } gongs.group.visible = air && p > 0.84; nest.group.visible = air && p > 0.8;
    const wind = band(0.44, 0.47, 0.56, 0.585, p); rain.u.uDir.value.set(0.12 - wind * 0.55, -1, 0.06 + wind * 0.55).normalize(); rain.u.uLen.value = lerp(3, 4.2, wind); G.uSlide.value = run * (1 - dn);
    camera.getWorldDirection(t1); rail.update(run * (1 - smooth(0.6, 0.64, p)), at(0, 0, 0).sub(camera.position).dot(v(-Math.SQRT1_2, 0, Math.SQRT1_2)), p > 0.62 ? 1 : 0, time);
    reactor.u.uClipSea = G.uClipSea; reactor.update(input.rods == null ? clamp01((p - 0.606) / 0.07) : 0.18 + input.rods * 0.46, time); street.update(input.year == null ? smooth(0.74, 0.806, p) * 1.15 : input.year * 1.15, time); flock.u.uWide.value = W / H < 0.8 ? 0.46 : 1; flock.update(clamp01((p - 0.865) / 0.028), input.hover?.model ?? -1, time); gongs.update(input.hover?.gong ?? -1, time, dt);
    const out = p > 0.66, st = p - (out ? BREACH - 0.0012 : PLUNGE); splash.u.uAt.value.copy(birdAt(out ? BREACH : PLUNGE, t2)); splash.u.uT.value = st < 0 ? -1 : (st / (out ? 0.0115 : 0.02)) * 2.3; splash.mesh.visible = !orbit && st > 0 && st < (out ? 0.03 : 0.05) && !(out && under);
    { const u = spray.u; u.uAt.value.copy(pos).addScaledVector(rt, 3.75).addScaledVector(hd, 0.5); if (dt) om += (Math.min(22, Math.max(9, pos.distanceTo(tipP) / dt)) - om) * Math.min(1, dt * 4); tipP.copy(pos); u.uVel.value.copy(hd).multiplyScalar(om); u.uOn.value = skim > 0.6 ? (skim - 0.6) * 2.5 : 0; spray.mesh.visible = air && skim > 0.6; if (skim > 0.75 && dt && Math.hypot(u.uAt.value.x - lastT.x, u.uAt.value.z - lastT.z) > 1.9) { lastT.copy(u.uAt.value); sea.tip(lastT.x, lastT.z, 1.8); } if (skim <= 0 && time - dabAt > 4) sea.u.uTips.value = 0; } S0.skim = skim; splash.bubbles.visible = under; splash.u.uBub.value = under ? band(0.6, 0.608, 0.707, 0.72, p) * lerp(1, 0.3, band(0.62, 0.65, 0.684, 0.694, p)) : 0; splash.u.uBird.value.copy(pos);
    sunL.visible = !orbit; if (near || dn > 0 || p > 0.4) { scene.environment = env[dn > 0.5 ? 1 : 0]; scene.environmentIntensity = dn > 0.5 ? 0.62 : 1 + flash * 1.5; } if (dn > 0.5) { sunL.position.copy(G.uSun.value).multiplyScalar(100); sunL.color.setRGB(1, 0.66, 0.36); sunL.intensity = 4.4; } else { sunL.position.set(30, 60, 80); sunL.color.setRGB(0.55, 0.75, 0.9); sunL.intensity = 0.9 + flash * 5; }
    // ripples where her wingtips and the splash touch the water
    const cut = (k) => prevP < k !== p < k && Math.abs(prevP - p) < 0.05; if (dt && cut(PLUNGE)) { sea.ripple(splash.u.uAt.value.x, splash.u.uAt.value.z, 1.6); S0.hit = time; }
    if (dt && prevP < PIERCE && p >= PIERCE && p < 0.303) S0.pierce = time;
    if (dt && cut(BREACH)) { sea.ripple(splash.u.uAt.value.x, splash.u.uAt.value.z, 1.6); sea.pulse(splash.u.uAt.value.x, splash.u.uAt.value.z, 0.8, ...GOLD); S0.hit = time; } if (dt) prevP = p;
    if (p > 0.82 && p < 0.96 && skim < 0.2 && soar < 0.2 && time - wake > 0.9 && dt) { wake = time; sea.ripple(pos.x, pos.z, 0.5); }
    if (main_(dt)) touch(p, dt, time);
    // lens
    const u = post.u, warp = band(0.07, 0.15, 0.2, 0.222, p) * 0.2 + band(0.285, 0.32, 0.36, 0.4, p) * smooth(40, 500, S0.speed) * 0.06; u.uWarp.value = reduced ? 0 : (warp * (1 - eased) + input.warp); u.uWhite.value = band(0.186, 0.199, 0.201, 0.213, p); u.uWhiteC.value.setRGB(0.05 + flash * 0.1, 0.09 + flash * 0.14, 0.13 + flash * 0.16); u.uSoft.value = input.blur; u.uExp.value = lerp(1.12, 1, smooth(0.2, 0.3, p)) * (under ? 1.5 : 1) * lerp(1.18, 1, smooth(0.6, 0.62, p)); u.uBlack.value = input.black;
    t1.copy(pos).project(camera); u.uC.value.set(clamp01(t1.x * 0.5 + 0.5), clamp01(t1.y * 0.5 + 0.5));
  }

  const main_ = (dt) => dt > 0;
  /** the pointer in the world: it parts the clouds and draws on the still water */
  function touch(p, dt, time) {
    const sp = Math.hypot(input.mx - ptr.x, input.my - ptr.y) / dt; ptr.x = input.mx; ptr.y = input.my; ptr.v += (Math.min(1, sp / 1.6) - ptr.v) * Math.min(1, dt * (sp > 0.05 ? 9 : 1.5)); const cloudy = deck.mesh.visible && p > 0.2 && p < 0.33;
    t1.set(input.mx, input.my, 0.5).unproject(camera).sub(camera.position).normalize(); if (cloudy) { brushD.lerp(t1, Math.min(1, dt * 5)).normalize(); ptr.b += ((ptr.v > 0.02 ? 0.35 + 0.65 * ptr.v : 0) - ptr.b) * Math.min(1, dt * 4); } else ptr.b *= 0.9; deck.u.uBr.value.set(brushD.x, brushD.y, brushD.z, ptr.b); S0.brush = cloudy ? ptr.b * ptr.v : 0;
    if (G.uDawn.value > 0.5 && !G.uUnder.value && skim <= 0 && p > 0.73 && t1.y < -0.03 && ptr.v > 0.08) { const k = (camera.position.y - SEA) / -t1.y; if (k < 90) { t1.multiplyScalar(k).add(camera.position); if (Math.hypot(t1.x - dab.x, t1.z - dab.z) > 1.4 + k * 0.05 && time - dabAt > 0.07) { dab.copy(t1); sea.tip(t1.x, t1.z, 0.7 + k * 0.012); if (time - S0.plip > 0.16) { S0.plip = time; S0.plipX = input.mx * 0.7; } dabAt = time; } } } dabAt = Math.min(dabAt, time); S0.plip = Math.min(S0.plip, time);
  }

  function draw(p, target = post.main) {
    if (p >= 0.2 && camera.position.y > SEA) { // the mirror pass
      const vis = [sea.mesh, rain.mesh, splash.mesh, spray.mesh, deck.mesh, puffs[0].mesh, puffs[1].mesh].map((m) => [m, m.visible]); vis.forEach(([m]) => (m.visible = false));
      const e = camera.matrixWorld.elements, high = G.uHigh.value > 0.5, X = v(e[0], e[1], e[2]), Y = v(e[4], e[5], e[6]), Z = v(e[8], e[9], e[10]); mcam.position.copy(camera.position);
      if (high) { X.negate(); Y.negate(); } else { [X, Y, Z].forEach((a) => (a.y *= -1)); X.negate(); mcam.position.y = 2 * SEA - camera.position.y; }
      m4.makeBasis(X, Y, Z); mcam.quaternion.setFromRotationMatrix(m4); mcam.scale.set(1, 1, 1); mcam.fov = camera.fov; mcam.aspect = camera.aspect; mcam.near = camera.near; mcam.far = camera.far; mcam.setViewOffset(W, H, -sx, high ? -sy : sy, W, H); mcam.updateProjectionMatrix(); mcam.updateMatrixWorld();
      G.uClipSea.value = high ? 0 : 1; const mv = G.uMirror.value; G.uMirror.value = null; const oldU = G.uUnder.value; G.uUnder.value = 0; renderer.setRenderTarget(post.mirror); renderer.clear(); flock.mirror(true); renderer.render(scene, mcam); flock.mirror(false); G.uMirror.value = mv; G.uUnder.value = oldU; G.uClipSea.value = 0; vis.forEach(([m, x]) => (m.visible = x));
    }
    deck.march(renderer, camera); renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, camera); 
  }

  let gapAt = 0, wasP = 0; const dnOut = (p) => band(0.7055, 0.712, 0.73, 0.76, p);
  let acc = 0, frames = 0, calm = 0;
  function frame(p, dt) {
    dt = Math.min(dt, 0.05); const holdable = p > 0.292 && p < 0.6; still += ((input.hold && holdable ? 1 : 0) - still) * (1 - Math.exp(-dt * (input.hold ? 4.2 : 3))); if (still < 0.001) still = 0; auto = band(0.25, 0.258, 0.274, 0.284, p); eased = Math.max(still, auto); slow = 1 - eased * 0.93; S0.holdable = holdable;
    const back = input.rewind ? -2.4 : 1; G.uTime.value = Math.max(0, G.uTime.value + dt * (0.25 + 0.75 * slow) * back); fall += dt * 46 * (1 - eased) ** 2 * back; run += dt * 27 * slow * back; wake = Math.min(wake, G.uTime.value); mx += (input.mx - mx) * Math.min(1, dt * 3); my += (input.my - my) * Math.min(1, dt * 3);
    flash = Math.max(0, flash - dt * (flash > 0.5 ? 7 : 2.4)); const T = performance.now() / 1000; if (T > flashAt && !input.hold) { flash = 0.55 + Math.random() * 0.45; const a = Math.random() * 6.28; G.uFlashDir.value.set(Math.cos(a), 0.35, Math.sin(a)).normalize(); flashAt = T + (Math.random() < 0.35 ? 0.14 : 3 + Math.random() * 6); S0.flash = T; }
    if (wasP < 0.576 && p >= 0.576 && p < 0.59) gapAt = performance.now(); wasP = p;
    path(p, t1); path(lastP, t2); const sp = p < 0.2 ? Math.abs(p - lastP) * 9000 / Math.max(dt, 0.001) : t1.distanceTo(t2) / Math.max(dt, 0.001); S0.speed += (Math.min(sp, 900) - S0.speed) * Math.min(1, dt * 5); S0.rush += (Math.min(1, Math.abs(p - lastP) / Math.max(dt, 0.001) / 0.03) - S0.rush) * Math.min(1, dt * 6); lastP = p;
    if (was && !input.hold && was > 0.6 && holdable && p > 0.42) pulse(pos.x, pos.z, 1.1, COOL, 0.7); was = input.hold ? still : 0; // let go: the storm starts again from under her
    pose(p, dt); const d = camera.position.y - SEA, u = post.u; let mode = 0; mixU.uEx.value.set(1, 1); mixU.uWet.value = 0;
    if (p > 0.59 && p < 0.73 && Math.abs(d) < 0.85) { // the lens is in the surface: draw the water, then the air, and join them at the waterline
      const cy = camera.position.y, put = (y) => { camera.position.y = y; camera.updateMatrixWorld(); }; mode = SPLIT; camera.getWorldDirection(t1).setY(0).normalize().multiplyScalar(3000).add(camera.position).setY(SEA).project(camera); mixU.uLine.value = Math.min(0.8, Math.max(0.2, t1.y * 0.5 + 0.5)) - d / 1.1;
      put(SEA - 0.4); world(p, 0); draw(p, post.next); const e = u.uExp.value; put(SEA + 0.4); world(p, dt); draw(p); mixU.uEx.value.set(1, e / u.uExp.value); put(cy); mixU.uWet.value = p > 0.66 ? smooth(BREACH - 0.001, BREACH + 0.003, p) : 0;
    } else { world(p, dt); draw(p); if (p > 0.25 && p < 0.284) { mode = DROP; mixU.uT.value = smooth(0.25, 0.284, p) * 0.35 + clamp01((p - 0.25) / 0.034) * 0.65; } else if (p > BREACH && p < 0.75) { mode = WET; mixU.uWet.value = 1 - smooth(0.722, 0.75, p); } }
    { // what is in focus: her when she is close, the newest model in the parade
      const F = post.focus, bd = camera.position.distanceTo(pos), hero = parade.ready && p > 0.83 && p < 0.876 ? parade.now(p) : null; let to = bd; if (hero) { hero.m.getWorldPosition(t1); to = Math.sqrt(camera.position.distanceTo(t1) * bd); } focus += (to - focus) * (1 - Math.exp(-dt * 3.5)); if (!hero || focus < 1) focus = lerp(focus, to, hero ? 0 : 0.2);
      F.set(Math.max(0.5, focus), mode || G.uUnder.value ? 0 : Math.max(band(0.576, 0.58, 0.588, 0.593, p) * 0.7, band(0.832, 0.84, 0.868, 0.876, p) * 0.38, band(0.8935, 0.898, 0.908, 0.915, p) * 0.85, smooth(0.966, 0.986, p) * 0.6), camera.near, camera.far);
      camera.getWorldDirection(t2); const fr = t2.dot(G.uSun.value); sunP.copy(G.uSun.value).multiplyScalar(9000).add(camera.position).project(camera); const e = Math.max(Math.abs(sunP.x), Math.abs(sunP.y)); u.uFlare.value.set(sunP.x * 0.5 + 0.5, sunP.y * 0.5 + 0.5, fr > 0 && !mode && !G.uUnder.value && p > 0.7 ? smooth(0.5, 1, G.uDawn.value) * (1 - smooth(0.92, 1.15, e)) * (reduced ? 0.5 : 1) : 0); }
    mixU.uMode.value = mode; post.render(mode > 0);
    Object.assign(S0, { p, still: Math.max(still, auto * 0.8), under: mode === SPLIT && d < 0 ? 1 : G.uUnder.value, dawn: G.uDawn.value, storm: G.uStorm.value, power: reactor.u.uPow.value, air: S0.air, plant: Math.max(band(0.556, 0.57, 0.594, 0.604, p), dnOut(p) * 0.25), gap: gapAt, train: band(0.425, 0.47, 0.565, 0.595, p), other: rail.state.other, built: street.built(), year: street.uK.value, hold: input.hold && holdable, slowmo: auto, altitude: p < 0.06 ? 408000 : p < 0.2 ? lerp(408000, 2390, Math.pow((p - 0.06) / 0.14, 0.6)) : pos.y - SEA });
    if (!quality) { acc += dt; if (++frames === 50) { const ms = (acc / 50) * 1000; if (ms > 25 && dpr > 0.7) { dpr = Math.max(0.7, dpr * 0.85); resize(); calm = 0; } else if (ms < 13 && dpr < maxDpr && ++calm > 6) { dpr = Math.min(maxDpr, dpr * 1.1); resize(); calm = 0; } acc = 0; frames = 0; } }
    return S0;
  }
  const ray = new THREE.Raycaster();
  return { state: S0, input, parts: { splash, bird, camera, sea, post }, frame, resize, renderer, info: () => renderer.info.render,
    async load(step) { const jobs = [space.load(), space.loadSatellite().catch(() => {}), city.load(base), rail.load(base), street.load(base)]; let d = 0; jobs.forEach((j) => j.then(() => step(++d / jobs.length))); await Promise.all(jobs); Promise.all([parade.load(base), flock.load(base)]).then(() => { for (const g of [parade.group, flock.group]) renderer.compile(g, camera, scene); }).catch((e) => console.warn(e)); },
    flock, gongs, GONGS, path, get off() { return off; },
    /** the model that has just risen, and where its foot is on the screen */
    hero() { const o = !G.uUnder.value && parade.ready ? parade.now(S0.p) : null; if (!o) return null; o.m.getWorldPosition(t1); t1.y = SEA + 0.6; t1.project(camera); return t1.z > 1 || Math.abs(t1.x) > 1.25 ? null : { model: -2, name: o.n, x: Math.max(-0.72, Math.min(0.72, t1.x)), y: t1.y }; }, strike(i, v) { gongs.strike(i, v); gongs.pots[i].getWorldPosition(t1); sea.ripple(t1.x, t1.z, 0.5 * v); pulse(t1.x, t1.z, 0.5 * v, GOLD, 0.35); },
    call() { call = 0; },
    /** what is under this point of the screen: a gong, or one of the models */
    pick(x, y) {
      if (G.uUnder.value) return null; if (S0.p > 0.966) { t1.copy(pos).project(camera); return Math.hypot((t1.x - x) * (W / H), t1.y - y) < 0.62 ? { bird: true } : null; } if (S0.p > 0.916 && S0.p < 0.945) { ray.setFromCamera({ x, y }, camera); const h = ray.intersectObjects(gongs.pots)[0]; return h ? { gong: h.object.userData.gong } : null; }
      if (!flock.ready || S0.p < 0.874 || S0.p > 0.897) return null; let b = null, d = 0.12; const asp = W / H; for (let i = 0; i < flock.info.n; i++) { flock.where(i, t1); const far = t1.distanceTo(camera.position); if (far > 90 || far < 4) continue; t1.project(camera); if (t1.z > 1) continue; const k = Math.hypot((t1.x - x) * asp, t1.y - y) * (0.6 + far / 90); if (k < d) { d = k; b = { model: i, name: flock.items[i].n, x: t1.x, y: t1.y }; } } return b; } };
}
