import * as THREE from "three";
import { G, SEA, smooth, lerp, clamp01, band } from "./glsl.js";
import { createBird } from "./bird.js";
import { createSpace } from "./space.js";
import { createCity } from "./city.js";
import { createSky, createRain, createClouds, createSea, createSplash, createDeep } from "./weather.js";
import { at, SEA_Y, STREET, NEST, studio, createRail, createReactor, createStreet, createNest } from "./stops.js";
import { createFlock, createGongs, GONGS } from "./skills.js";
import { createPost } from "./post.js";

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
const PLUNGE = 0.603, S = STREET, B = (x, y, z) => at(176 + x, SEA_Y - 92 + y, 96 + z);
const birdAt = track([
  [0.195, v(-3000, 2300, -2600)], [0.235, v(-2350, 1750, -2080)], [0.27, v(-1700, 1250, -1500)], [0.295, v(-1000, 760, -900)], [0.312, v(-560, 430, -300)], [0.324, v(-400, 330, -90)], [0.337, v(-230, 210, -190)], [0.35, v(-95, 140, -110)], [0.364, v(-3, 118, -9)], [0.379, v(95, 125, 92)], [0.402, v(420, 160, 340)], [0.428, at(-420, 110, 60)],
  [0.45, at(-120, 40, 34)], [0.468, at(-30, 11, 17)], [0.49, at(9, 5.6, 7.6)], [0.525, at(31, 4.6, 6.6)], [0.555, at(48, 7, 9)], [0.578, at(104, 30, 44)], [0.59, at(136, 24, 60)], [PLUNGE, at(150, SEA_Y, 70)],
  [0.618, at(158, -58, 80)], [0.64, B(-16, 22, 16)], [0.668, B(15, 15, 13)], [0.688, B(28, 34, 34)], [0.703, at(212, SEA_Y, 150)], [0.722, at(256, -7, 232)], [0.748, at(288, 4, 268)], [0.775, at(338, 4, 300)], [0.805, at(338, 0, 336)],
  [0.832, at(206, -12, 354)], [0.868, at(98, -15, 352)], [0.9, at(2, -15, 351)], [0.915, at(-40, -14.5, 346)], [0.925, at(-60, -16, 340)], [0.942, at(-90, -16, 345)], [0.956, at(-150, -19, 354)], [0.968, NEST.clone().add(v(0, 2.3, 0)).applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI / 4).setPosition(1650, 12, 1500))],
]);
// camera beside the bird: right, up, behind; and what it looks at, in the same frame
const REL = track([[0, v(-6.5, 3.6, 19)], [0.05, v(-17, 1.8, -7)], [0.085, v(-9, 5, 11)], [0.12, v(0, 8, 14)], [0.16, v(1, 15, 10)], [0.2, v(0, 9, 15)], [0.24, v(-6, 5.5, 14)], [0.27, v(-8, 5.6, 15)], [0.3, v(5, 5, 19)], [0.325, v(9, 2.6, 14)], [0.345, v(3, 2.2, 15)], [0.364, v(-3.2, -3.4, 13)], [0.382, v(-9, 3, 17)], [0.41, v(3, 8, 26)], [0.45, v(20, 9, 20)],
  [0.61, v(-2, 5, 20)], [0.63, v(-4, 6, 22)]]);
const RLOOK = track([[0, v(-2.6, -1.7, -12)], [0.05, v(-4.2, -0.9, -2.4)], [0.085, v(-3, -2.6, -14)], [0.12, v(0, -7, -10)], [0.16, v(0, -14, -7)], [0.2, v(0, -8, -12)], [0.24, v(-2, 0, -10)], [0.3, v(-2, -3, -20)], [0.325, v(-2, 1, -20)], [0.345, v(-2.4, 3, -20)], [0.364, v(-1.5, 7.5, -15)], [0.382, v(-3, 3, -24)], [0.41, v(-3, -3, -30)], [0.45, v(0, -3, -20)], [0.61, v(0, -4, -8)], [0.63, v(0, -9, -14)]]);
const CAM = track([[0.43, at(-120, 50, 120)], [0.448, at(-44, 22, 72)], [0.465, at(27, 6.5, 24)], [0.482, at(33, 3.1, 14)], [0.503, at(15, 2.4, 11.5)], [0.525, at(24, 3.4, 13)], [0.55, at(56, 3, 23)], [0.572, at(82, 17, 70)], [0.588, at(118, 2, 92)], [0.602, at(136, SEA_Y + 3.4, 88)], [0.608, at(138, SEA_Y + 1.8, 88)], [0.617, at(142, SEA_Y - 14, 98)],
  [0.64, B(-26, 40, 38)], [0.668, B(12, 25, 35)], [0.686, B(34, 48, 56)], [0.702, at(212, SEA_Y - 5, 178)], [0.712, at(214, SEA_Y + 3, 196)], [0.745, at(262, -4, 316)], [0.785, at(300, 3, 324)], [0.808, at(290, -6, 366)], [0.835, at(228, -17, 360)], [0.868, at(126, -19, 356)], [0.9, at(26, -18, 354)], [0.916, at(-2, -17.5, 358)], [0.934, at(-5, -17.8, 359)], [0.96, at(-160, -23.4, 371)], [1, at(-164, -24.6, 375)]]);
const LOOK = track([[0.43, at(-300, 76, 40)], [0.448, at(-104, 28, 22)], [0.465, at(8, 2.6, 1)], [0.482, at(7, 2.2, 1.4)], [0.503, at(-8, 2.2, 1)], [0.525, at(8, 3.4, 2)], [0.55, at(26, 5.4, 3)], [0.572, at(96, 24, 42)], [0.588, at(131, 24, 57)], [0.602, at(150, SEA_Y + 4.5, 70)], [0.608, at(150.5, SEA_Y + 2.5, 70)], [0.617, at(157, -56, 79)],
  [0.64, B(-4, 8, 4)], [0.668, B(-1, 5, 0)], [0.686, B(8, 34, 10)], [0.702, at(214, 2, 110)], [0.712, at(240, 0, 200)], [0.745, at(S.x - 8, S.y + 4, S.z)], [0.785, at(S.x - 7, S.y + 4, S.z)], [0.808, at(270, -14, 262)], [0.835, at(180, -13, 350)], [0.868, at(82, -13.5, 351)], [0.9, at(-20, -17, 351)], [0.916, at(-34, -23.5, 351.5)], [0.934, at(-37, -23.3, 352)], [0.96, at(NEST.x, SEA_Y + 2.6, NEST.z)], [1, at(NEST.x + 2, SEA_Y + 7, NEST.z - 20)]]);
const relW = (p) => Math.max(1 - smooth(0.435, 0.462, p), band(0.6, 0.61, 0.62, 0.636, p) * 0);

export function createStage(canvas, { base, small, reduced, quality }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", alpha: false }); renderer.setClearColor(0x000000, 1); renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, 0.4, 14000), mcam = new THREE.PerspectiveCamera(), post = createPost(renderer, { small });
  const bird = createBird(), space = createSpace(base, { small }), city = createCity(), sky = createSky(), rain = createRain(small ? 2600 : 7000), clouds = createClouds((t) => birdAt(0.196 + t * 0.082), small ? 70 : 150), sea = createSea({ small }), splash = createSplash(small ? 1200 : 3600), deep = createDeep();
  const rail = createRail({ small }), reactor = createReactor(), street = createStreet(), flock = createFlock({ small }), gongs = createGongs(), nest = createNest();
  const sunL = new THREE.DirectionalLight(0xffffff, 1); scene.add(sunL, sunL.target);
  scene.add(space.group, sky, deep, city.group, sea.mesh, rain.mesh, clouds.mesh, splash.mesh, splash.bubbles, rail.group, reactor.group, street.group, flock.group, gongs.group, nest.group, bird.group);
  const env = [studio(renderer, false), studio(renderer, true)]; G.uMirror.value = post.mirror.texture; splash.u.uAt.value.copy(birdAt(PLUNGE));
  const S0 = { p: 0, time: 0, speed: 0, still: 0, storm: 1, under: 0, dawn: 0, altitude: 408000, power: 0, train: 0, hover: null, act: 0, fall: 0 };
  const input = { hold: false, mx: 0, my: 0, rods: null, year: null, hover: null, intro: 1, fly: 1, blur: 0, warp: 0, black: 0 };
  let W = 1, H = 1, dpr = 1, W0 = 1, H0 = 1, still = 0, fall = 0, run = 0, lastP = 0, mx = 0, my = 0, flashAt = 3, flash = 0, lastBreak = 0, wake = 0, slow = 0, bankS = 0, sx = 0, sy = 0; const flyIn = v(0, 0, 0); const pos = v(0, 0, 0), t1 = v(0, 0, 0), t2 = v(0, 0, 0), c = v(0, 0, 0), l = v(0, 0, 0), c2 = v(0, 0, 0), l2 = v(0, 0, 0), fwd = v(0, 0, -1), hd = v(0, 0, -1), rt = v(1, 0, 0), UP = v(0, 1, 0), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  const maxDpr = quality || Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75); dpr = maxDpr;

  function resize(w = W0, h = H0) { W0 = w; H0 = h; W = Math.round(w * dpr); H = Math.round(h * dpr); renderer.setSize(W, H, false); post.size(W, H); space.su.uDpr.value = dpr; city.bu.uDpr.value = dpr; }
  const relFrame = (o, src) => o.copy(pos).addScaledVector(rt, src.x).addScaledVector(UP, src.y).addScaledVector(hd, -src.z);

  /** Put the whole world in the state it has at p. */
  function pose(p, dt) {
    const time = G.uTime.value, orbit = p < 0.2, wet = G.uUnder.value > 0.5, tall = W / H < 0.8;
    // --- where she is
    if (orbit) { pos.set(0, 0, 0); const d = smooth(0.1, 0.165, p); fwd.set(0, -Math.sin(d * 1.28), -Math.cos(d * 1.28)); hd.set(0, 0, -1); }
    else { birdAt(p, pos); birdAt(p + 0.0035, t1); birdAt(p - 0.0035, t2); if (t1.distanceToSquared(t2) > 0.02) fwd.copy(t1).sub(t2).normalize(); birdAt(p + 0.012, t1); birdAt(p - 0.008, t2); hd.copy(t1).sub(t2).setY(0); if (hd.lengthSq() < 0.01) hd.set(-0.7, 0, -0.7); hd.normalize(); }
    rt.crossVectors(hd, UP).normalize();
    const free = 1 - Math.max(smooth(0.94, 0.965, p), band(0.58, 0.6, 0.62, 0.64, p)); pos.addScaledVector(rt, mx * 1.5 * free).addScaledVector(UP, my * 0.8 * free + Math.sin(time * 1.1) * 0.18 * free);
    flyIn.set(0, 0, 0); if (input.fly < 1) { const k = 1 - input.fly; flyIn.addScaledVector(rt, k * k * 26).addScaledVector(UP, -k * k * 15).addScaledVector(hd, -k * 6); }
    // --- the camera
    REL(p, c2); RLOOK(p, l2); if (tall) { c2.multiplyScalar(1.3); l2.x *= 0.15; l2.y += p < 0.1 ? -1.6 : -1; } relFrame(c, c2); relFrame(l, l2); const w = relW(p);
    if (w < 1) { CAM(p, c2); LOOK(p, l2); if (tall) c2.add(t1.copy(c2).sub(l2).multiplyScalar(p > 0.45 && p < 0.56 ? 0.25 : p > 0.72 && p < 0.82 ? 0.55 : 0.3)); if (tall && p > 0.71) c2.y = Math.max(c2.y, SEA + 1.4); c.lerp(c2, 1 - w); l.lerp(l2, 1 - w); }
    c.addScaledVector(rt, mx * -0.5).addScaledVector(UP, my * -0.3); if (!orbit && Math.abs(c.y - SEA) < 0.5 && (p < 0.608 || p > 0.708)) c.y = SEA + 0.5;
    const shake = reduced ? 0 : (band(0.15, 0.185, 0.2, 0.24, p) * 0.22 + smooth(120, 420, S0.speed) * 0.05 * (p > 0.27 && p < 0.44 ? 1 : 0)) * (1 - still); c.x += Math.sin(time * 41) * shake; c.y += Math.sin(time * 53 + 1) * shake;
    camera.position.copy(c); camera.up.set(0, 1, 0); if (p > 0.1 && p < 0.21) camera.up.set(0, 1, -smooth(0.1, 0.15, p) * 2.5).normalize(); camera.lookAt(l);
    camera.fov = (tall ? 56 : 42) + band(0.15, 0.19, 0.2, 0.25, p) * 16 + band(0.28, 0.33, 0.37, 0.41, p) * 12 + band(0.6, 0.62, 0.68, 0.72, p) * 8; if (!orbit) camera.rotateZ(-bankS * 0.22 * w); camera.aspect = W / H; camera.near = orbit ? 1 : 0.35;
    // with words on screen, the subject steps aside for them: right on a wide screen, up on a phone
    const say = Math.max(band(0.31, 0.33, 0.395, 0.41, p), band(0.445, 0.465, 0.55, 0.565, p), band(0.632, 0.648, 0.68, 0.695, p), band(0.732, 0.75, 0.81, 0.828, p), band(0.835, 0.85, 0.89, 0.9, p) * 0.5, band(0.905, 0.918, 0.935, 0.948, p)); sx = tall ? 0 : -0.14 * say * W; sy = (tall ? 0.13 : 0.02) * say * H; camera.setViewOffset(W, H, sx, sy, W, H); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    // --- her body
    const g = bird.group, perch = smooth(0.957, 0.969, p); m4.lookAt(v(0, 0, 0), fwd, Math.abs(fwd.y) > 0.9 ? hd : UP); q.setFromRotationMatrix(m4);
    birdAt(p + 0.01, t1); birdAt(p, t2); const nx = t1.sub(t2).setY(0).normalize(), turn = orbit ? 0 : clamp01(Math.abs(nx.dot(rt)) * 2.4) * Math.sign(nx.dot(rt)); const bt = (turn * 0.75 + mx * 0.35) * (1 - perch); bankS += (bt - bankS) * Math.min(1, dt * 5);
    if (perch > 0) q.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.42, 0.35, 0, "YXZ")), perch); g.quaternion.copy(q); g.rotateZ(-bankS); g.position.copy(pos).add(flyIn); g.scale.setScalar(p > 0.94 ? lerp(1, 0.62, perch) : lerp(1, 0.55, band(0.455, 0.475, 0.565, 0.585, p)) * lerp(1, 0.8, smooth(0.7, 0.74, p)));
    const dive = Math.max(band(0.125, 0.16, 0.2, 0.245, p), band(0.274, 0.288, 0.32, 0.335, p) * 0.75, band(0.355, 0.36, 0.368, 0.374, p) * 0.35, band(0.583, 0.594, 0.622, 0.64, p), perch, band(0.688, 0.695, 0.703, 0.712, p) * 0.7), glide = Math.max(band(0.01, 0.03, 0.09, 0.12, p) * 0.8, band(0.335, 0.345, 0.385, 0.4, p), band(0.48, 0.5, 0.54, 0.56, p) * 0.5, band(0.64, 0.655, 0.67, 0.685, p), band(0.76, 0.78, 0.8, 0.82, p) * 0.7);
    const fl = bird.update(dt * slow, { beat: orbit ? 1.15 : wet ? 0.7 : 2.3, amp: (1 - glide * 0.72) * (1 - dive), fold: dive, glide, spread: lerp(0.9, 0.35, dive), perch: perch > 0.5 }); S0.flap = Math.floor(fl / 6.2832 + 0.2); S0.wing = (1 - glide * 0.72) * (1 - dive);
    const u = bird.u; u.uReal.value = input.ghost ?? smooth(0.135, 0.185, p); u.uHeat.value = band(0.135, 0.165, 0.18, 0.2, p) * 1.2;
    const dn = G.uDawn.value; if (orbit) { u.uKeyDir.value.copy(space.sun); u.uKey.value.setRGB(2.3, 2.1, 1.85); u.uFill.value.setRGB(0.06, 0.1, 0.18); u.uGround.value.setRGB(0.12, 0.2, 0.34); }
    else if (wet) { u.uKeyDir.value.copy(reactor.centre).sub(pos).normalize(); const f = reactor.u.uPow.value * 26 / (18 + pos.distanceTo(reactor.centre)); u.uKey.value.setRGB(0.12 * f + 0.1, 0.8 * f + 0.2, 1.9 * f + 0.24); u.uFill.value.setRGB(0.05, 0.16, 0.18); u.uGround.value.setRGB(0.02, 0.12, 0.22); }
    else { u.uKeyDir.value.set(0.35, 0.75, 0.45).normalize().lerp(G.uSun.value, dn).normalize(); u.uKey.value.setRGB(lerp(0.5, 2.6, dn), lerp(0.62, 1.55, dn), lerp(0.7, 0.8, dn)); u.uFill.value.setRGB(lerp(0.13, 0.32, dn), lerp(0.19, 0.42, dn), lerp(0.23, 0.46, dn)); u.uGround.value.setRGB(lerp(0.2, 0.42, dn), lerp(0.12, 0.3, dn), lerp(0.06, 0.18, dn)); }
    space.update(p, time);
  }

  function world(p, dt) {
    const time = G.uTime.value, orbit = p < 0.2, under = !orbit && camera.position.y < SEA, dn = smooth(0.672, 0.704, p);
    G.uUnder.value = under ? 1 : 0; G.uDawn.value = dn; G.uStorm.value = (1 - dn) * (1 - still * 0.75); G.uStill.value = still; G.uFlash.value = p > 0.19 && p < 0.6 ? flash : 0; G.uHigh.value = smooth(26, 60, camera.position.y - SEA);
    const near = p > 0.41 && p < 0.72, air = !orbit && !under;
    space.group.visible = orbit; sky.visible = air; deep.visible = under; city.group.visible = air; sea.mesh.visible = !orbit && (under || p > 0.262); clouds.mesh.visible = air && p < 0.3; clouds.u.uIn.value = 1 - smooth(0.255, 0.285, p); rain.mesh.visible = air && p > 0.235 && p < 0.64; rain.u.uAmount.value = band(0.235, 0.275, 0.62, 0.64, p); rain.u.uFall.value = fall;
    rail.group.visible = air && p > 0.4; reactor.group.visible = under; street.group.visible = air && p > 0.68; flock.group.visible = air && p > 0.79 && p < 0.952; gongs.group.visible = air && p > 0.84; nest.group.visible = air && p > 0.8;
    const wind = band(0.44, 0.47, 0.56, 0.585, p); rain.u.uDir.value.set(0.12 - wind * 0.55, -1, 0.06 + wind * 0.55).normalize(); rain.u.uLen.value = lerp(3, 4.2, wind); G.uSlide.value = run * (1 - dn);
    camera.getWorldDirection(t1); rail.update(run * (1 - smooth(0.6, 0.64, p)), at(0, 0, 0).sub(camera.position).dot(v(-Math.SQRT1_2, 0, Math.SQRT1_2)), p > 0.62 ? 1 : 0, time);
    reactor.u.uClipSea = G.uClipSea; reactor.update(input.rods == null ? clamp01((p - 0.606) / 0.07) : 0.18 + input.rods * 0.46, time); street.update(input.year == null ? smooth(0.74, 0.806, p) * 1.15 : input.year * 1.15, time); flock.u.uWide.value = W / H < 0.8 ? 0.46 : 1; flock.update(smooth(0.795, 0.862, p), input.hover?.model ?? -1, time); gongs.update(input.hover?.gong ?? -1, time, dt);
    const st = p - PLUNGE; splash.u.uT.value = st < 0 ? -1 : (st / 0.02) * 2.3; splash.mesh.visible = !orbit && st > 0 && st < 0.05; splash.bubbles.visible = under; splash.u.uBub.value = under ? band(0.6, 0.608, 0.69, 0.705, p) * lerp(1, 0.3, smooth(0.62, 0.65, p)) : 0; splash.u.uBird.value.copy(pos);
    sunL.visible = !orbit; if (near || dn > 0 || p > 0.4) { scene.environment = env[dn > 0.5 ? 1 : 0]; scene.environmentIntensity = dn > 0.5 ? 0.62 : 1 + flash * 1.5; } if (dn > 0.5) { sunL.position.copy(G.uSun.value).multiplyScalar(100); sunL.color.setRGB(1, 0.66, 0.36); sunL.intensity = 4.4; } else { sunL.position.set(30, 60, 80); sunL.color.setRGB(0.55, 0.75, 0.9); sunL.intensity = 0.9 + flash * 5; }
    // ripples where her wingtips and the splash touch the water
    if (!orbit && Math.abs(st - 0.001) < 0.004 && time - lastBreak > 2.5 && dt) { lastBreak = time; sea.ripple(splash.u.uAt.value.x, splash.u.uAt.value.z, 1.6); S0.hit = time; }
    if (p > 0.703 && p < 0.72 && time - lastBreak > 2.5 && dt) { lastBreak = time; sea.ripple(pos.x, pos.z, 1.6); S0.hit = time; }
    if (p > 0.82 && p < 0.96 && time - wake > 0.9 && dt) { wake = time; sea.ripple(pos.x, pos.z, 0.5); }
    // lens
    const u = post.u, warp = band(0.125, 0.18, 0.2, 0.225, p) * 0.2 + band(0.285, 0.32, 0.36, 0.4, p) * smooth(40, 500, S0.speed) * 0.06; u.uWarp.value = reduced ? 0 : (warp * (1 - still) + input.warp); u.uWhite.value = band(0.183, 0.199, 0.202, 0.226, p); u.uWhiteC.value.setRGB(0.10 + flash * 0.4, 0.15 + flash * 0.5, 0.19 + flash * 0.55); u.uSoft.value = input.blur; u.uExp.value = lerp(1.12, 1, smooth(0.2, 0.3, p)) * (under ? 1.5 : 1) * lerp(1.18, 1, smooth(0.6, 0.62, p)); u.uBlack.value = Math.max(input.black, smooth(0.982, 0.997, p));
    t1.copy(pos).project(camera); u.uC.value.set(clamp01(t1.x * 0.5 + 0.5), clamp01(t1.y * 0.5 + 0.5));
  }

  function draw(p) {
    if (p >= 0.2 && camera.position.y > SEA) { // the mirror pass
      const vis = [sea.mesh, rain.mesh, splash.mesh, clouds.mesh].map((m) => [m, m.visible]); vis.forEach(([m]) => (m.visible = false));
      const e = camera.matrixWorld.elements, high = G.uHigh.value > 0.5, X = v(e[0], e[1], e[2]), Y = v(e[4], e[5], e[6]), Z = v(e[8], e[9], e[10]); mcam.position.copy(camera.position);
      if (high) { X.negate(); Y.negate(); } else { [X, Y, Z].forEach((a) => (a.y *= -1)); X.negate(); mcam.position.y = 2 * SEA - camera.position.y; }
      m4.makeBasis(X, Y, Z); mcam.quaternion.setFromRotationMatrix(m4); mcam.scale.set(1, 1, 1); mcam.fov = camera.fov; mcam.aspect = camera.aspect; mcam.near = camera.near; mcam.far = camera.far; mcam.setViewOffset(W, H, -sx, high ? -sy : sy, W, H); mcam.updateProjectionMatrix(); mcam.updateMatrixWorld();
      G.uClipSea.value = high ? 0 : 1; const mv = G.uMirror.value; G.uMirror.value = null; const oldU = G.uUnder.value; G.uUnder.value = 0; renderer.setRenderTarget(post.mirror); renderer.clear(); flock.mirror(true); renderer.render(scene, mcam); flock.mirror(false); G.uMirror.value = mv; G.uUnder.value = oldU; G.uClipSea.value = 0; vis.forEach(([m, x]) => (m.visible = x));
    }
    renderer.setRenderTarget(post.main); renderer.clear(); renderer.render(scene, camera); S0.tris = renderer.info.render.triangles; S0.calls = renderer.info.render.calls;
    if (lens > 0.002) { // the X-ray: the same scene again, as wire
      const hid = [sky, deep, sea.mesh, rain.mesh, clouds.mesh, splash.mesh, splash.bubbles, ...glows()].filter((m) => m.visible); hid.forEach((m) => (m.visible = false)); wires((m) => (m.wireframe = true));
      renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(post.xray); renderer.clear(); renderer.render(scene, camera); renderer.setClearColor(0x000000, 1); wires((m) => (m.wireframe = false)); hid.forEach((m) => (m.visible = true)); }
    post.render();
  }

  let lens = 0, lx = 0.6, ly = 0.55, mats = null, lit = null; // wire needs triangles, so only meshes; light and glow have none worth seeing
  const collect = () => { mats = new Set(); lit = []; scene.traverse((o) => { if (o.isPoints || o.isSprite || (o.isMesh && o.material.blending === THREE.AdditiveBlending)) lit.push(o); else if (o.isMesh) mats.add(o.material); }); }, glows = () => (lit || collect(), lit), wires = (f) => { if (!mats) collect(); mats.forEach(f); };
  let acc = 0, frames = 0, calm = 0;
  function frame(p, dt) {
    dt = Math.min(dt, 0.05); const holdable = p > 0.23 && p < 0.6; still += ((input.hold && holdable ? 1 : 0) - still) * (1 - Math.exp(-dt * (input.hold ? 4.2 : 3))); if (still < 0.001) still = 0; slow = 1 - still * 0.93; S0.holdable = holdable;
    G.uTime.value += dt * (0.25 + 0.75 * slow); fall += dt * 46 * (1 - still) ** 2; run += dt * 27 * slow; mx += (input.mx - mx) * Math.min(1, dt * 3); my += (input.my - my) * Math.min(1, dt * 3);
    flash = Math.max(0, flash - dt * (flash > 0.5 ? 7 : 2.4)); const T = performance.now() / 1000; if (T > flashAt && !input.hold) { flash = 0.55 + Math.random() * 0.45; const a = Math.random() * 6.28; G.uFlashDir.value.set(Math.cos(a), 0.35, Math.sin(a)).normalize(); flashAt = T + (Math.random() < 0.35 ? 0.14 : 3 + Math.random() * 6); S0.flash = T; }
    birdAt(p, t1); birdAt(lastP, t2); const sp = p < 0.2 ? Math.abs(p - lastP) * 9000 / Math.max(dt, 0.001) : t1.distanceTo(t2) / Math.max(dt, 0.001); S0.speed += (Math.min(sp, 900) - S0.speed) * Math.min(1, dt * 5); lastP = p;
    lens += ((input.xray ? (W / H < 0.8 ? 0.2 : 0.3) : 0) - lens) * (1 - Math.exp(-dt * 7)); if (lens < 0.002 && !input.xray) lens = 0; { const k = 1 - Math.exp(-dt * 12), auto = input.lx == null; lx += ((auto ? (W / H < 0.8 ? 0.5 : 0.64) + Math.sin(T * 0.7) * 0.05 : input.lx) - lx) * k; ly += ((auto ? 0.58 + Math.cos(T * 0.9) * 0.04 : input.ly) - ly) * k; } post.u.uLens.value.set(lx, ly, lens); S0.lens = lens; S0.lx = lx; S0.ly = ly;
    pose(p, dt); world(p, dt); draw(p);
    Object.assign(S0, { p, still, under: G.uUnder.value, dawn: G.uDawn.value, storm: G.uStorm.value, power: reactor.u.uPow.value, train: band(0.425, 0.47, 0.565, 0.595, p), other: rail.state.other, built: street.built(), year: street.uK.value, hold: input.hold && holdable, altitude: p < 0.11 ? 408000 : p < 0.2 ? lerp(408000, 2300, Math.pow((p - 0.11) / 0.09, 0.6)) : pos.y - SEA });
    if (!quality) { acc += dt; if (++frames === 50) { const ms = (acc / 50) * 1000; if (ms > 25 && dpr > 0.7) { dpr = Math.max(0.7, dpr * 0.85); resize(); calm = 0; } else if (ms < 13 && dpr < maxDpr && ++calm > 6) { dpr = Math.min(maxDpr, dpr * 1.1); resize(); calm = 0; } acc = 0; frames = 0; } }
    return S0;
  }
  const ray = new THREE.Raycaster();
  return { state: S0, input, parts: { splash, bird, camera, sea, post }, frame, resize, renderer, info: () => renderer.info.render,
    async load(step) { const jobs = [space.load(), city.load(base), rail.load(base), street.load(base)]; let d = 0; jobs.forEach((j) => j.then(() => step(++d / jobs.length))); await Promise.all(jobs); space.loadSatellite().catch(() => {}); flock.load(base).then(() => { mats = null; lit = null; }).catch((e) => console.warn(e)); },
    flock, gongs, GONGS, strike(i, v) { gongs.strike(i, v); gongs.pots[i].getWorldPosition(t1); sea.ripple(t1.x, t1.z, 0.5 * v); },
    /** what is under this point of the screen: a gong, or one of the models */
    pick(x, y) {
      if (G.uUnder.value) return null; if (S0.p > 0.9 && S0.p < 0.955) { ray.setFromCamera({ x, y }, camera); const h = ray.intersectObjects(gongs.pots)[0]; return h ? { gong: h.object.userData.gong } : null; }
      if (!flock.ready || S0.p < 0.835 || S0.p > 0.9) return null; let b = null, d = 0.12; const asp = W / H; for (let i = 0; i < flock.info.n; i++) { flock.where(i, t1); const far = t1.distanceTo(camera.position); if (far > 90 || far < 4) continue; t1.project(camera); if (t1.z > 1) continue; const k = Math.hypot((t1.x - x) * asp, t1.y - y) * (0.6 + far / 90); if (k < d) { d = k; b = { model: i, name: flock.items[i].n, x: t1.x, y: t1.y }; } } return b; } };
}
