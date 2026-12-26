import * as THREE from "three";
import { G, SEA, smooth, lerp, clamp01, band } from "./glsl.js";
import { createBird } from "./bird.js";
import { createSpace } from "./space.js";
import { createCity } from "./city.js";
import { createSky, createRain, createDeck, createSea, createSplash, createSpray, createDeep } from "./weather.js";
import { at, SEA_Y, STREET, NEST, studio, createRail, createReactor, createStreet, createNest } from "./stops.js";
import { createFlock, createGongs, GONGS } from "./skills.js";
import { createPost } from "./post.js";
import { mixU, DROP, SPLIT, WET } from "./lens.js";

/* The director. Everything on screen is a function of one number, p (0 orbit, 1 end), plus time. */
export const ACTS = [
  { id: "orbit", at: 0.045 }, { id: "kl", at: 0.352 }, { id: "trains", at: 0.482 }, { id: "reactor", at: 0.668 }, { id: "street", at: 0.785 }, { id: "models", at: 0.868 }, { id: "sound", at: 0.925 },
];
const v = (x, y, z) => new THREE.Vector3(x, y, z);

/** Smooth curve through keys [p, Vector3], with uneven spacing. */
function track(keys) {
  const n = keys.length, m = keys.map(([t, x], i) => {
    if (!i || i === n - 1) return v(0, 0, 0); const [t0, a] = keys[i - 1], [t1, b] = keys[i + 1], h0 = t - t0, h1 = t1 - t;
    return x.clone().sub(a).multiplyScalar(h1 / h0).add(b.clone().sub(x).multiplyScalar(h0 / h1)).divideScalar(h0 + h1); });
  return (p, out = v(0, 0, 0)) => {
    if (p <= keys[0][0]) return out.copy(keys[0][1]); if (p >= keys[n - 1][0]) return out.copy(keys[n - 1][1]);
    let i = 0; while (p > keys[i + 1][0]) i++; const h = keys[i + 1][0] - keys[i][0], t = (p - keys[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return out.set(0, 0, 0).addScaledVector(keys[i][1], 2 * t3 - 3 * t2 + 1).addScaledVector(m[i], (t3 - 2 * t2 + t) * h).addScaledVector(keys[i + 1][1], 3 * t2 - 2 * t3).addScaledVector(m[i + 1], (t3 - t2) * h); };
}
const HOME = at(NEST.x, NEST.y, NEST.z), by = (deg, d, y) => { const a = Math.atan2(0.52, 0.85) + (deg * Math.PI) / 180; return HOME.clone().add(v(Math.sin(a) * d, y, Math.cos(a) * d)); }; // round the nest: 0 degrees looks straight into the sun
const PLUNGE = 0.603, BREACH = 0.7055, RAFT = at(-34, SEA_Y, 352), RING = 17.5,  S = STREET, B = (x, y, z) => at(176 + x, SEA_Y - 92 + y, 96 + z);
const birdAt = track([
  [0.195, v(-3100, 2380, -2700)], [0.235, v(-2420, 1790, -2130)], [0.25, v(-2170, 1590, -1910)], [0.275, v(-1960, 1400, -1730)], [0.288, v(-1500, 960, -1320)], [0.299, v(-930, 690, -830)], [0.312, v(-560, 430, -300)], [0.324, v(-400, 330, -90)], [0.337, v(-230, 210, -190)], [0.35, v(-95, 140, -110)], [0.364, v(-3, 118, -9)], [0.379, v(95, 125, 92)], [0.402, v(420, 218, 340)], [0.428, at(-420, 110, 60)],
  [0.45, at(-100, 30, 27)], [0.468, at(2, 6.6, 10)], [0.482, at(14, 5.4, 8.4)], [0.503, at(19.5, 4.9, 7.5)], [0.525, at(26, 5.1, 7.6)], [0.555, at(46, 8, 11)], [0.578, at(104, 30, 44)], [0.59, at(136, 24, 60)], [PLUNGE, at(150, SEA_Y, 70)],
  [0.618, at(158, -58, 80)], [0.64, B(-16, 22, 16)], [0.668, B(15, 15, 13)], [0.688, at(206, SEA_Y - 44, 138)], [0.6985, at(213, SEA_Y - 9, 150)], [BREACH, at(217, SEA_Y, 153)], [0.7155, at(222, SEA_Y + 9, 157)], [0.728, at(252, -9, 212)], [0.748, at(284, -5, 280)], [0.77, at(315, -6, 291)], [0.79, at(318, -5.5, 296)], [0.808, at(291, -9, 326)],
  [0.832, at(206, -12, 354)], [0.868, at(98, -15, 352)], [0.9, at(2, -15, 351)], [0.915, at(-40, -14.5, 346)], [0.925, at(-60, -16, 340)], [0.942, at(-90, -16, 345)], [0.954, at(-146, -17, 356)], [0.963, HOME.clone().add(v(1.5, 4.6, 1))], [0.968, HOME.clone().add(v(0, 2.35, 0))],
]);
// camera beside the bird: right, up, behind; and what it looks at, in the same frame
const REL = track([[0, v(-4.5, 4.4, 20)], [0.045, v(-2.5, 6, 18)], [0.09, v(0, 11, 13)], [0.15, v(0, 15, 10)], [0.2, v(0, 9, 15)], [0.24, v(-6, 5.5, 14)], [0.27, v(-8, 5.6, 15)], [0.3, v(5, 5, 19)], [0.325, v(9, 2.6, 14)], [0.345, v(3, 2.2, 15)], [0.364, v(-3.2, -3.4, 13)], [0.382, v(-9, 3, 17)], [0.41, v(3, 8, 26)], [0.45, v(20, 9, 20)],
  [0.61, v(-2, 5, 20)], [0.63, v(-4, 6, 22)]]);
const RLOOK = track([[0, v(-2.6, -1.7, -12)], [0.045, v(-1.5, -3.4, -12)], [0.09, v(0, -10, -9)], [0.15, v(0, -14, -7)], [0.2, v(0, -8, -12)], [0.24, v(-2, 0, -10)], [0.3, v(-2, -3, -20)], [0.325, v(-2, 1, -20)], [0.345, v(-2.4, 3, -20)], [0.364, v(-1.5, 7.5, -15)], [0.382, v(-3, 3, -24)], [0.41, v(-3, -3, -30)], [0.45, v(0, -3, -20)], [0.61, v(0, -4, -8)], [0.63, v(0, -9, -14)]]);
const CAM = track([[0.43, at(-120, 50, 120)], [0.448, at(-44, 22, 72)], [0.465, at(27, 6.5, 24)], [0.482, at(34, 3.6, 17)], [0.503, at(36.5, 2.9, 14.5)], [0.525, at(43, 3.8, 16)], [0.55, at(62, 4.4, 25)], [0.572, at(82, 17, 70)], [0.588, at(118, 2, 92)], [0.602, at(136, SEA_Y + 3.4, 88)], [0.608, at(138, SEA_Y + 1.8, 88)], [0.617, at(142, SEA_Y - 14, 98)],
  [0.64, B(-26, 40, 38)], [0.668, B(12, 25, 35)], [0.686, at(206, SEA_Y - 36, 172)], [0.6965, at(204, SEA_Y - 1.4, 174)], [0.7015, at(204, SEA_Y - 0.05, 174.5)], [0.712, at(205, SEA_Y + 0.1, 175)], [0.7185, at(210, SEA_Y + 2.4, 184)], [0.745, at(262, -4, 316)], [0.785, at(300, 3, 324)], [0.808, at(290, -6, 366)], [0.835, at(228, -17, 360)], [0.868, at(126, -19, 356)], [0.9, at(26, -18, 354)], [0.916, at(11, -15.4, 361)], [0.934, at(9, -15.4, 363)], [0.944, at(-22, -15.5, 378)], [0.958, by(34, 34, 7)], [0.97, by(26, 14, 3.4)], [0.985, by(14, 8.4, 2.7)], [1, by(4, 7.4, 2.5)]]);
const LOOK = track([[0.43, at(-300, 76, 40)], [0.448, at(-104, 28, 22)], [0.465, at(4, 3.4, 5)], [0.482, at(9, 3, 3.6)], [0.503, at(12, 3, 3)], [0.525, at(18, 3.8, 3.6)], [0.55, at(36, 6.4, 6)], [0.572, at(96, 24, 42)], [0.588, at(131, 24, 57)], [0.602, at(150, SEA_Y + 4.5, 70)], [0.608, at(150.5, SEA_Y + 2.5, 70)], [0.617, at(157, -56, 79)],
  [0.64, B(-4, 8, 4)], [0.668, B(1, 6, 2)], [0.686, at(206, SEA_Y - 45, 138)], [0.6965, at(213, SEA_Y - 5, 151)], [0.7015, at(215, SEA_Y + 0.6, 152)], [0.712, at(218, SEA_Y + 2.6, 154)], [0.7185, at(232, SEA_Y + 9, 170)], [0.745, at(S.x - 8, S.y + 4, S.z)], [0.785, at(S.x - 7, S.y + 4, S.z)], [0.808, at(270, -14, 262)], [0.835, at(180, -13, 350)], [0.868, at(82, -13.5, 351)], [0.9, at(-20, -17, 351)], [0.916, at(-34, -23.4, 351.5)], [0.934, at(-35, -23.3, 352)], [0.944, at(-60, -21, 353)], [0.958, HOME.clone().add(v(0, 3, 0))], [0.97, HOME.clone().add(v(0, 2.7, 0))], [0.985, HOME.clone().add(v(0, 2.75, 0))], [1, HOME.clone().add(v(0, 2.75, 0))]]);
const relW = (p) => Math.max(1 - smooth(0.45, 0.474, p), band(0.6, 0.61, 0.62, 0.636, p) * 0);

export function createStage(canvas, { base, small, reduced, quality }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", alpha: false }); renderer.setClearColor(0x000000, 1); renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, 0.4, 14000), mcam = new THREE.PerspectiveCamera(), post = createPost(renderer, { small });
  const bird = createBird(), space = createSpace(base, { small }), city = createCity({ small }), sky = createSky(), rain = createRain(small ? 2600 : 7000), deck = createDeck({ small }), sea = createSea({ small }), splash = createSplash(small ? 1200 : 3600), deep = createDeep();
  const spray = createSpray(small ? 260 : 620), rail = createRail({ small }), reactor = createReactor(), street = createStreet(), flock = createFlock({ small }), gongs = createGongs(), nest = createNest();
  const sunL = new THREE.DirectionalLight(0xffffff, 1); scene.add(sunL, sunL.target);
  scene.add(space.group, sky, deep, city.group, sea.mesh, rain.mesh, deck.mesh, spray.mesh, splash.mesh, splash.bubbles, rail.group, reactor.group, street.group, flock.group, gongs.group, nest.group, bird.group);
  const env = [studio(renderer, false), studio(renderer, true)]; G.uMirror.value = post.mirror.texture; splash.u.uAt.value.copy(birdAt(PLUNGE));
  const S0 = { p: 0, time: 0, speed: 0, still: 0, storm: 1, under: 0, dawn: 0, altitude: 408000, power: 0, train: 0, hover: null, act: 0, fall: 0 };
  const input = { hold: false, mx: 0, my: 0, rods: null, year: null, hover: null, fly: 1, gate: 0, iris: 1, blur: 0, warp: 0, black: 0 };
  let W = 1, H = 1, dpr = 1, W0 = 1, H0 = 1, still = 0, fall = 0, run = 0, lastP = 0, mx = 0, my = 0, flashAt = 3, flash = 0, tipAt = 0, wake = 0, slow = 0, bankS = 0, sx = 0, sy = 0; const flyIn = v(0, 0, 0); const pos = v(0, 0, 0), t1 = v(0, 0, 0), t2 = v(0, 0, 0), c = v(0, 0, 0), l = v(0, 0, 0), c2 = v(0, 0, 0), l2 = v(0, 0, 0), fwd = v(0, 0, -1), hd = v(0, 0, -1), rt = v(1, 0, 0), UP = v(0, 1, 0), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  const maxDpr = quality || Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75); dpr = maxDpr;

  function resize(w = W0, h = H0) { W0 = w; H0 = h; W = Math.round(w * dpr); H = Math.round(h * dpr); renderer.setSize(W, H, false); post.size(W, H); deck.size(W, H); space.su.uDpr.value = dpr; city.dpr(dpr); }
  const relFrame = (o, src) => o.copy(pos).addScaledVector(rt, src.x).addScaledVector(UP, src.y).addScaledVector(hd, -src.z);

  /** Put the whole world in the state it has at p. */
  let auto = 0, eased = 0, ring = 0, ringA = 0, prevP = 0, glance = v(0, 0, 0), gaze = v(0, 0, 0), nextLook = 0, blinkAt = 2, call = 9;
  function pose(p, dt, main = true) {
    const time = G.uTime.value, orbit = p < 0.2, wet = p > PLUNGE && p < BREACH, tall = W / H < 0.8;
    // --- where she is
    if (orbit) { pos.set(0, 0, 0); const d = smooth(0.035, 0.12, p); fwd.set(0, -Math.sin(d * 1.28), -Math.cos(d * 1.28)); hd.set(0, 0, -1); }
    else { birdAt(p, pos); birdAt(p + 0.0035, t1); birdAt(p - 0.0035, t2); if (t1.distanceToSquared(t2) > 0.02) fwd.copy(t1).sub(t2).normalize(); birdAt(p + 0.012, t1); birdAt(p - 0.008, t2); hd.copy(t1).sub(t2).setY(0); if (hd.lengthSq() < 0.01) hd.set(-0.7, 0, -0.7); hd.normalize();
      ring = band(0.893, 0.912, 0.936, 0.948, p); if (ring > 0) { ringA = time * 0.62 + 2.2; t1.set(RAFT.x + Math.cos(ringA) * RING, RAFT.y + 3.35 + Math.sin(time * 1.3) * 0.12, RAFT.z + Math.sin(ringA) * RING); pos.lerp(t1, ring); t2.set(-Math.sin(ringA), 0, Math.cos(ringA)); fwd.lerp(t2, ring).normalize(); } }
    rt.crossVectors(hd, UP).normalize();
    const free = (1 - Math.max(smooth(0.94, 0.965, p), band(0.58, 0.6, 0.62, 0.64, p), band(0.68, 0.695, 0.715, 0.73, p))) * (1 - ring); pos.addScaledVector(rt, mx * 1.5 * free).addScaledVector(UP, my * 0.8 * free + Math.sin(time * 1.1) * 0.18 * free);
    flyIn.set(0, 0, 0); if (input.fly < 1) { const k = 1 - input.fly; flyIn.addScaledVector(rt, k * k * 26).addScaledVector(UP, -k * k * 15).addScaledVector(hd, -k * 6); }
    // --- the camera
    REL(p, c2); RLOOK(p, l2); if (tall) { c2.multiplyScalar(1.3); l2.x *= 0.15; l2.y += p < 0.1 ? -1.6 : -1; } relFrame(c, c2); relFrame(l, l2); const w = relW(p);
    if (w < 1) { CAM(p, c2); LOOK(p, l2); c2.y = lerp(c2.y, SEA + lerp(-0.06, 0.12, smooth(0.7015, 0.712, p)), band(0.6985, 0.7015, 0.712, 0.7155, p)); const cy = c2.y; if (tall) c2.add(t1.copy(c2).sub(l2).multiplyScalar(p > 0.45 && p < 0.56 ? 0.25 : p > 0.72 && p < 0.82 ? 0.55 : 0.3)); if (tall) c2.y = lerp(c2.y, cy, band(0.685, 0.695, 0.717, 0.73, p)); if (tall && p > 0.73) c2.y = Math.max(c2.y, SEA + 1.4); c.lerp(c2, 1 - w); l.lerp(l2, 1 - w); }
    c.addScaledVector(rt, mx * -0.5).addScaledVector(UP, my * -0.3); if (!orbit && Math.abs(c.y - SEA) < 0.5 && (p < 0.59 || p > 0.73)) c.y = SEA + 0.5;
    if (orbit && input.gate > 0) { const s = space.sat.position, g = input.gate; c.lerp(t1.set(s.x - 5 + Math.sin(time * 0.13) * 2.5 - mx, s.y + 3.5 + my * 0.8, s.z + (tall ? 34 : 30)), g); l.lerp(t1.set(s.x, s.y - (tall ? 8 : 5.2), s.z - 2), g); }
    const shake = reduced ? 0 : (band(0.1, 0.17, 0.2, 0.225, p) * 0.22 + smooth(120, 420, S0.speed) * 0.05 * (p > 0.27 && p < 0.44 ? 1 : 0)) * (1 - eased); c.x += Math.sin(time * 41) * shake; c.y += Math.sin(time * 53 + 1) * shake;
    camera.position.copy(c); camera.up.set(0, 1, 0); if (orbit) camera.up.set(0, 1, -smooth(0.05, 0.12, p) * 2.5).normalize(); camera.lookAt(l);
    camera.fov = (tall ? 56 : 42) + band(0.1, 0.17, 0.2, 0.245, p) * 16 + band(0.28, 0.33, 0.37, 0.41, p) * 12 + band(0.6, 0.62, 0.7, 0.73, p) * 8; if (!orbit) camera.rotateZ(-bankS * 0.22 * w); camera.aspect = W / H; camera.near = orbit ? 1 : 0.35;
    // with words on screen, the subject steps aside for them: right on a wide screen, up on a phone
    const say = Math.max(band(0.31, 0.33, 0.395, 0.41, p), band(0.445, 0.465, 0.55, 0.565, p), band(0.632, 0.648, 0.68, 0.695, p), band(0.732, 0.75, 0.81, 0.828, p), band(0.835, 0.85, 0.89, 0.9, p) * 0.5, band(0.905, 0.918, 0.935, 0.948, p) * 0.72, smooth(0.962, 0.982, p) * 1.25); sx = tall ? 0 : -0.14 * say * W; sy = (tall ? 0.13 : 0.02) * say * H; camera.setViewOffset(W, H, sx, sy, W, H); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    // --- her body
    const g = bird.group, perch = smooth(0.957, 0.969, p); m4.lookAt(v(0, 0, 0), fwd, Math.abs(fwd.y) > 0.9 ? hd : UP); q.setFromRotationMatrix(m4);
    birdAt(p + 0.01, t1); birdAt(p, t2); const nx = t1.sub(t2).setY(0).normalize(), turn = orbit ? 0 : clamp01(Math.abs(nx.dot(rt)) * 2.4) * Math.sign(nx.dot(rt)); const bt = (turn * 0.75 + mx * 0.35) * (1 - perch) * (1 - ring) + 0.74 * ring; bankS += (bt - bankS) * Math.min(1, dt * 5);
    if (perch > 0) q.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.62, PERCH, 0, "YXZ")), perch); g.quaternion.copy(q); g.rotateZ(-bankS); g.position.copy(pos).add(flyIn); g.scale.setScalar(p > 0.94 ? lerp(1, 0.62, perch) : lerp(1, 0.55, band(0.455, 0.475, 0.565, 0.585, p)) * lerp(1, 0.8, smooth(0.7, 0.74, p)));
    const dive = Math.max(band(0.05, 0.1, 0.2, 0.225, p), band(0.236, 0.25, 0.256, 0.264, p) * 0.7, band(0.276, 0.288, 0.32, 0.335, p) * 0.75, band(0.355, 0.36, 0.368, 0.374, p) * 0.35, band(0.583, 0.594, 0.622, 0.64, p), perch, band(0.684, 0.692, 0.704, 0.709, p) * 0.85), glide = Math.max(ring * 0.93, band(0.256, 0.262, 0.272, 0.28, p) * 0.6, band(0.335, 0.345, 0.385, 0.4, p), band(0.48, 0.5, 0.54, 0.56, p) * 0.5, band(0.64, 0.655, 0.67, 0.685, p), band(0.76, 0.78, 0.8, 0.82, p) * 0.7);
    const flut = perch * band(0, 0.12, 0.5, 0.95, call); head(p, dt, main, perch); const fl = bird.update(main ? dt * slow * (input.rewind ? -1 : 1) : 0, { beat: flut > 0 ? 3.4 : orbit ? 1.15 : wet ? 0.7 : 2.3, amp: Math.max((1 - glide * 0.72) * (1 - dive), flut * 0.55), fold: dive * (1 - flut * 0.62), glide: Math.max(glide, flut), spread: lerp(0.9, 0.35, dive), perch: perch > 0.5 }); S0.flap = Math.floor(fl / 6.2832 + 0.2); S0.wing = (1 - glide * 0.72) * (1 - dive);
    const u = bird.u; u.uReal.value = input.ghost ?? smooth(0.085, 0.155, p); u.uHeat.value = band(0.085, 0.125, 0.16, 0.19, p) * 1.2;
    const dn = G.uDawn.value; if (orbit) { u.uKeyDir.value.copy(space.sun); u.uKey.value.setRGB(2.3, 2.1, 1.85); u.uFill.value.setRGB(0.06, 0.1, 0.18); u.uGround.value.setRGB(0.12, 0.2, 0.34); }
    else if (wet) { u.uKeyDir.value.copy(reactor.centre).sub(pos).normalize(); const f = reactor.u.uPow.value * 26 / (18 + pos.distanceTo(reactor.centre)); u.uKey.value.setRGB(0.12 * f + 0.1, 0.8 * f + 0.2, 1.9 * f + 0.24); u.uFill.value.setRGB(0.05, 0.16, 0.18); u.uGround.value.setRGB(0.02, 0.12, 0.22); }
    else { u.uKeyDir.value.set(0.35, 0.75, 0.45).normalize().lerp(G.uSun.value, dn).normalize(); u.uKey.value.setRGB(lerp(0.5, 2.6, dn), lerp(0.62, 1.55, dn), lerp(0.7, 0.8, dn)); u.uFill.value.setRGB(lerp(0.13, 0.32, dn), lerp(0.19, 0.42, dn), lerp(0.23, 0.46, dn)); u.uGround.value.setRGB(lerp(0.2, 0.42, dn), lerp(0.12, 0.3, dn), lerp(0.06, 0.18, dn)); if (perch > 0) { t1.copy(camera.position).sub(pos).normalize(); u.uKeyDir.value.lerp(t1.multiplyScalar(0.8).addScaledVector(rt, 0.5).add(v(0, 0.55, 0)).normalize(), perch * 0.78).normalize(); u.uFill.value.lerp(new THREE.Color(0.5, 0.62, 0.66), perch * 0.7); } }
    space.update(p, time, input.gate, tall);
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
    rail.group.visible = air && p > 0.4; reactor.group.visible = under; street.group.visible = air && p > 0.68; flock.group.visible = air && p > 0.79 && p < (W / H < 0.8 ? 0.906 : 0.952); gongs.group.visible = air && p > 0.84; nest.group.visible = air && p > 0.8;
    const wind = band(0.44, 0.47, 0.56, 0.585, p); rain.u.uDir.value.set(0.12 - wind * 0.55, -1, 0.06 + wind * 0.55).normalize(); rain.u.uLen.value = lerp(3, 4.2, wind); G.uSlide.value = run * (1 - dn);
    camera.getWorldDirection(t1); rail.update(run * (1 - smooth(0.6, 0.64, p)), at(0, 0, 0).sub(camera.position).dot(v(-Math.SQRT1_2, 0, Math.SQRT1_2)), p > 0.62 ? 1 : 0, time);
    reactor.u.uClipSea = G.uClipSea; reactor.update(input.rods == null ? clamp01((p - 0.606) / 0.07) : 0.18 + input.rods * 0.46, time); street.update(input.year == null ? smooth(0.74, 0.806, p) * 1.15 : input.year * 1.15, time); flock.u.uWide.value = W / H < 0.8 ? 0.46 : 1; flock.update(smooth(0.8, 0.88, p), input.hover?.model ?? -1, time); gongs.update(input.hover?.gong ?? -1, time, dt);
    const out = p > 0.66, st = p - (out ? BREACH - 0.0012 : PLUNGE); splash.u.uAt.value.copy(birdAt(out ? BREACH : PLUNGE, t2)); splash.u.uT.value = st < 0 ? -1 : (st / (out ? 0.0115 : 0.02)) * 2.3; splash.mesh.visible = !orbit && st > 0 && st < (out ? 0.03 : 0.05) && !(out && under);
    spray.u.uAt.value.copy(RAFT); spray.u.uR.value = RING - 3.75; spray.u.uAng.value = ringA + 0.03; spray.u.uOm.value = 0.62; spray.u.uOn.value = ring > 0.6 ? (ring - 0.6) * 2.5 : 0; spray.mesh.visible = air && ring > 0.6; if (ring > 0.75 && time - tipAt > 0.13 && dt) { tipAt = time; sea.tip(RAFT.x + Math.cos(ringA) * (RING - 3.75), RAFT.z + Math.sin(ringA) * (RING - 3.75), 1.6); } if (ring <= 0 || time < tipAt) { tipAt = Math.min(tipAt, time); if (ring <= 0) sea.u.uTips.value = 0; } S0.skim = ring; splash.bubbles.visible = under; splash.u.uBub.value = under ? band(0.6, 0.608, 0.707, 0.72, p) * lerp(1, 0.3, band(0.62, 0.65, 0.684, 0.694, p)) : 0; splash.u.uBird.value.copy(pos);
    sunL.visible = !orbit; if (near || dn > 0 || p > 0.4) { scene.environment = env[dn > 0.5 ? 1 : 0]; scene.environmentIntensity = dn > 0.5 ? 0.62 : 1 + flash * 1.5; } if (dn > 0.5) { sunL.position.copy(G.uSun.value).multiplyScalar(100); sunL.color.setRGB(1, 0.66, 0.36); sunL.intensity = 4.4; } else { sunL.position.set(30, 60, 80); sunL.color.setRGB(0.55, 0.75, 0.9); sunL.intensity = 0.9 + flash * 5; }
    // ripples where her wingtips and the splash touch the water
    const cut = (k) => prevP < k !== p < k && Math.abs(prevP - p) < 0.05; if (dt && cut(PLUNGE)) { sea.ripple(splash.u.uAt.value.x, splash.u.uAt.value.z, 1.6); S0.hit = time; }
    if (dt && cut(BREACH)) { sea.ripple(splash.u.uAt.value.x, splash.u.uAt.value.z, 1.6); S0.hit = time; } if (dt) prevP = p;
    if (p > 0.82 && p < 0.96 && ring < 0.2 && time - wake > 0.9 && dt) { wake = time; sea.ripple(pos.x, pos.z, 0.5); }
    // lens
    const u = post.u, warp = band(0.07, 0.15, 0.2, 0.222, p) * 0.2 + band(0.285, 0.32, 0.36, 0.4, p) * smooth(40, 500, S0.speed) * 0.06; u.uWarp.value = reduced ? 0 : (warp * (1 - eased) + input.warp); u.uWhite.value = band(0.186, 0.199, 0.201, 0.213, p); u.uIris.value = input.iris; u.uWhiteC.value.setRGB(0.05 + flash * 0.1, 0.09 + flash * 0.14, 0.13 + flash * 0.16); u.uSoft.value = input.blur; u.uExp.value = lerp(1.12, 1, smooth(0.2, 0.3, p)) * (under ? 1.5 : 1) * lerp(1.18, 1, smooth(0.6, 0.62, p)); u.uBlack.value = input.black;
    t1.copy(pos).project(camera); u.uC.value.set(clamp01(t1.x * 0.5 + 0.5), clamp01(t1.y * 0.5 + 0.5));
  }

  function draw(p, target = post.main, xr = true) {
    if (p >= 0.2 && camera.position.y > SEA) { // the mirror pass
      const vis = [sea.mesh, rain.mesh, splash.mesh, spray.mesh, deck.mesh].map((m) => [m, m.visible]); vis.forEach(([m]) => (m.visible = false));
      const e = camera.matrixWorld.elements, high = G.uHigh.value > 0.5, X = v(e[0], e[1], e[2]), Y = v(e[4], e[5], e[6]), Z = v(e[8], e[9], e[10]); mcam.position.copy(camera.position);
      if (high) { X.negate(); Y.negate(); } else { [X, Y, Z].forEach((a) => (a.y *= -1)); X.negate(); mcam.position.y = 2 * SEA - camera.position.y; }
      m4.makeBasis(X, Y, Z); mcam.quaternion.setFromRotationMatrix(m4); mcam.scale.set(1, 1, 1); mcam.fov = camera.fov; mcam.aspect = camera.aspect; mcam.near = camera.near; mcam.far = camera.far; mcam.setViewOffset(W, H, -sx, high ? -sy : sy, W, H); mcam.updateProjectionMatrix(); mcam.updateMatrixWorld();
      G.uClipSea.value = high ? 0 : 1; const mv = G.uMirror.value; G.uMirror.value = null; const oldU = G.uUnder.value; G.uUnder.value = 0; renderer.setRenderTarget(post.mirror); renderer.clear(); flock.mirror(true); renderer.render(scene, mcam); flock.mirror(false); G.uMirror.value = mv; G.uUnder.value = oldU; G.uClipSea.value = 0; vis.forEach(([m, x]) => (m.visible = x));
    }
    deck.march(renderer, camera); renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, camera); if (!xr) return; S0.tris = renderer.info.render.triangles; S0.calls = renderer.info.render.calls;
    if (lens > 0.002) { // the X-ray: the same scene again, as wire
      const hid = [sky, deep, sea.mesh, rain.mesh, deck.mesh, spray.mesh, splash.mesh, splash.bubbles, ...glows()].filter((m) => m.visible); hid.forEach((m) => (m.visible = false)); wires((m) => (m.wireframe = true));
      renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(post.xray); renderer.clear(); renderer.render(scene, camera); renderer.setClearColor(0x000000, 1); wires((m) => (m.wireframe = false)); hid.forEach((m) => (m.visible = true)); }
  }

  let lens = 0, lx = 0.6, ly = 0.55, mats = null, lit = null; // wire needs triangles, so only meshes; light and glow have none worth seeing
  const collect = () => { mats = new Set(); lit = []; scene.traverse((o) => { if (o.isPoints || o.isSprite || (o.isMesh && o.material.blending === THREE.AdditiveBlending)) lit.push(o); else if (o.isMesh) mats.add(o.material); }); }, glows = () => (lit || collect(), lit), wires = (f) => { if (!mats) collect(); mats.forEach(f); };
  let acc = 0, frames = 0, calm = 0;
  function frame(p, dt) {
    dt = Math.min(dt, 0.05); const holdable = p > 0.292 && p < 0.6; still += ((input.hold && holdable ? 1 : 0) - still) * (1 - Math.exp(-dt * (input.hold ? 4.2 : 3))); if (still < 0.001) still = 0; auto = band(0.25, 0.258, 0.274, 0.284, p); eased = Math.max(still, auto); slow = 1 - eased * 0.93; S0.holdable = holdable;
    const back = input.rewind ? -2.4 : 1; G.uTime.value = Math.max(0, G.uTime.value + dt * (0.25 + 0.75 * slow) * back); fall += dt * 46 * (1 - eased) ** 2 * back; run += dt * 27 * slow * back; wake = Math.min(wake, G.uTime.value); mx += (input.mx - mx) * Math.min(1, dt * 3); my += (input.my - my) * Math.min(1, dt * 3);
    flash = Math.max(0, flash - dt * (flash > 0.5 ? 7 : 2.4)); const T = performance.now() / 1000; if (T > flashAt && !input.hold) { flash = 0.55 + Math.random() * 0.45; const a = Math.random() * 6.28; G.uFlashDir.value.set(Math.cos(a), 0.35, Math.sin(a)).normalize(); flashAt = T + (Math.random() < 0.35 ? 0.14 : 3 + Math.random() * 6); S0.flash = T; }
    birdAt(p, t1); birdAt(lastP, t2); const sp = p < 0.2 ? Math.abs(p - lastP) * 9000 / Math.max(dt, 0.001) : t1.distanceTo(t2) / Math.max(dt, 0.001); S0.speed += (Math.min(sp, 900) - S0.speed) * Math.min(1, dt * 5); lastP = p;
    lens += ((input.xray ? (W / H < 0.8 ? 0.2 : 0.3) : 0) - lens) * (1 - Math.exp(-dt * 7)); if (lens < 0.002 && !input.xray) lens = 0; { const k = 1 - Math.exp(-dt * 12), auto = input.lx == null; lx += ((auto ? (W / H < 0.8 ? 0.5 : 0.64) + Math.sin(T * 0.7) * 0.05 : input.lx) - lx) * k; ly += ((auto ? 0.58 + Math.cos(T * 0.9) * 0.04 : input.ly) - ly) * k; } post.u.uLens.value.set(lx, ly, lens); S0.lens = lens; S0.lx = lx; S0.ly = ly;
    pose(p, dt); const d = camera.position.y - SEA, u = post.u; let mode = 0; mixU.uEx.value.set(1, 1); mixU.uWet.value = 0;
    if (p > 0.59 && p < 0.73 && Math.abs(d) < 0.85) { // the lens is in the surface: draw the water, then the air, and join them at the waterline
      const cy = camera.position.y, put = (y) => { camera.position.y = y; camera.updateMatrixWorld(); }; mode = SPLIT; camera.getWorldDirection(t1).setY(0).normalize().multiplyScalar(3000).add(camera.position).setY(SEA).project(camera); mixU.uLine.value = Math.min(0.8, Math.max(0.2, t1.y * 0.5 + 0.5)) - d / 1.1;
      put(SEA - 0.4); world(p, 0); draw(p, post.next, false); const e = u.uExp.value; put(SEA + 0.4); world(p, dt); draw(p); mixU.uEx.value.set(1, e / u.uExp.value); put(cy); mixU.uWet.value = p > 0.66 ? smooth(BREACH - 0.001, BREACH + 0.003, p) : 0;
    } else { world(p, dt); draw(p); if (p > 0.25 && p < 0.284) { mode = DROP; mixU.uT.value = smooth(0.25, 0.284, p) * 0.35 + clamp01((p - 0.25) / 0.034) * 0.65; } else if (p > BREACH && p < 0.75) { mode = WET; mixU.uWet.value = 1 - smooth(0.722, 0.75, p); } }
    mixU.uMode.value = mode; post.render(mode > 0);
    Object.assign(S0, { p, still: Math.max(still, auto * 0.8), under: mode === SPLIT && d < 0 ? 1 : G.uUnder.value, dawn: G.uDawn.value, storm: G.uStorm.value, power: reactor.u.uPow.value, train: band(0.425, 0.47, 0.565, 0.595, p), other: rail.state.other, built: street.built(), year: street.uK.value, hold: input.hold && holdable, slowmo: auto, altitude: p < 0.06 ? 408000 : p < 0.2 ? lerp(408000, 2390, Math.pow((p - 0.06) / 0.14, 0.6)) : pos.y - SEA });
    if (!quality) { acc += dt; if (++frames === 50) { const ms = (acc / 50) * 1000; if (ms > 25 && dpr > 0.7) { dpr = Math.max(0.7, dpr * 0.85); resize(); calm = 0; } else if (ms < 13 && dpr < maxDpr && ++calm > 6) { dpr = Math.min(maxDpr, dpr * 1.1); resize(); calm = 0; } acc = 0; frames = 0; } }
    return S0;
  }
  const ray = new THREE.Raycaster();
  return { state: S0, input, parts: { splash, bird, camera, sea, post }, frame, resize, renderer, info: () => renderer.info.render,
    async load(step) { const jobs = [space.load(), space.loadSatellite().catch(() => {}), city.load(base), rail.load(base), street.load(base)]; let d = 0; jobs.forEach((j) => j.then(() => step(++d / jobs.length))); await Promise.all(jobs); flock.load(base).then(() => { mats = null; lit = null; }).catch((e) => console.warn(e)); },
    flock, gongs, GONGS, strike(i, v) { gongs.strike(i, v); gongs.pots[i].getWorldPosition(t1); sea.ripple(t1.x, t1.z, 0.5 * v); },
    call() { call = 0; },
    /** what is under this point of the screen: a gong, or one of the models */
    pick(x, y) {
      if (G.uUnder.value) return null; if (S0.p > 0.966) { t1.copy(pos).project(camera); return Math.hypot((t1.x - x) * (W / H), t1.y - y) < 0.62 ? { bird: true } : null; } if (S0.p > 0.918 && S0.p < 0.955) { ray.setFromCamera({ x, y }, camera); const h = ray.intersectObjects(gongs.pots)[0]; return h ? { gong: h.object.userData.gong } : null; }
      if (!flock.ready || S0.p < 0.84 || S0.p > 0.897) return null; let b = null, d = 0.12; const asp = W / H; for (let i = 0; i < flock.info.n; i++) { flock.where(i, t1); const far = t1.distanceTo(camera.position); if (far > 90 || far < 4) continue; t1.project(camera); if (t1.z > 1) continue; const k = Math.hypot((t1.x - x) * asp, t1.y - y) * (0.6 + far / 90); if (k < d) { d = k; b = { model: i, name: flock.items[i].n, x: t1.x, y: t1.y }; } } return b; } };
}
