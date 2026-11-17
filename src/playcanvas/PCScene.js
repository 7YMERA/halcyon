import * as pc from 'playcanvas';
import { KL, CITIES, EARTH_BYTES, EARTH_R, loadEarth, buildMaskCanvases, latLonToXYZ } from '../geo.js';
import { BG } from '../palette.js';
import { createEarth } from './PCEarth.js';
import { createSky } from './PCSky.js';
import { createNetwork } from './PCNetwork.js';
import { createSatellites, satBytes } from './PCSatellites.js';
import { createBeacon } from './PCBeacon.js';

/* ------------------------------------------------------------------ */
/* CatmullRom spline (uniform parameterisation)                        */
/* ------------------------------------------------------------------ */
class CatmullRomSpline {
  constructor(points) {
    this.points = points; // array of pc.Vec3
    this.n = points.length;
    this._a = new pc.Vec3();
    this._b = new pc.Vec3();
  }

  /** Evaluate position at t ∈ [0, 1]. */
  getPoint(t, out = new pc.Vec3()) {
    const pts = this.points;
    const n = this.n;
    const seg = (n - 1) * Math.min(1, Math.max(0, t));
    const i1 = Math.floor(seg);
    const f = seg - i1;
    const i0 = Math.max(0,     i1 - 1);
    const i2 = Math.min(n - 1, i1 + 1);
    const i3 = Math.min(n - 1, i1 + 2);
    return catmullRomInterpolate(pts[i0], pts[i1], pts[i2], pts[i3], f, out);
  }

  /** Approximate tangent at t ∈ [0, 1]. */
  getTangent(t, out = new pc.Vec3()) {
    const delta = 0.001;
    this.getPoint(Math.max(0, t - delta), this._a);
    this.getPoint(Math.min(1, t + delta), this._b);
    out.sub2(this._b, this._a).normalize();
    return out;
  }
}

function catmullRomInterpolate(p0, p1, p2, p3, t, out) {
  const t2 = t * t, t3 = t2 * t;
  out.x = 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
  out.y = 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
  out.z = 0.5 * ((2 * p1.z) + (-p0.z + p2.z) * t + (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * t2 + (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * t3);
  return out;
}

/* ------------------------------------------------------------------ */
/* Maths helpers                                                        */
/* ------------------------------------------------------------------ */
function smoothstep(x, e0, e1) {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

const RAD = Math.PI / 180;
const vec = (o) => new pc.Vec3(o.x, o.y, o.z);

/* ------------------------------------------------------------------ */
/* Main factory                                                         */
/* ------------------------------------------------------------------ */
export function createPCScene(canvas, { reduced = false } = {}) {
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;

  /* ---- Application ------------------------------------------------ */
  const app = new pc.Application(canvas, {
    mouse: new pc.Mouse(canvas),
    graphicsDeviceOptions: { antialias: small ? false : true, powerPreference: 'high-performance', alpha: false },
  });
  app.setCanvasFillMode(pc.FILLMODE_NONE); // CSS sizes #stage; RESOLUTION_AUTO then tracks its size every frame
  app.setCanvasResolution(pc.RESOLUTION_AUTO);
  // Phones render fewer pixels: the planet is shader-heavy.
  // (the engine's default cap is 1, which would leave retina screens soft)
  app.graphicsDevice.maxPixelRatio = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);

  const cameraEntity = new pc.Entity('camera');
  cameraEntity.addComponent('camera', {
    fov: 56, nearClip: 5, farClip: 40000,
    clearColor: new pc.Color(BG[0], BG[1], BG[2], 1),
  });
  app.root.addChild(cameraEntity);

  /* ---- Descent path ---------------------------------------------- */
  const R = EARTH_R;
  const ALT_END = 87, ALT_SPAN = 2300;
  const PHI_END = 380 / R, PHI_SPAN = 0.147;
  const STEPS = 72;

  const klN = vec(latLonToXYZ(KL.lat, KL.lon)).normalize();
  const lonR = KL.lon * RAD;
  const east = new pc.Vec3(Math.cos(lonR), 0, -Math.sin(lonR));
  const north = new pc.Vec3().cross(klN, east).normalize();
  const heading = 68 * RAD;
  const fwd = new pc.Vec3().copy(north).mulScalar(Math.cos(heading)).addScaled(east, Math.sin(heading));

  const sunDir = new pc.Vec3();
  const setSunAngle = (rad) => sunDir.copy(klN).mulScalar(Math.cos(rad)).addScaled(fwd, -Math.sin(rad));
  setSunAngle(80 * RAD);

  const pts = [];
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS;
    const alt = ALT_END + ALT_SPAN * Math.pow(1 - t, 2);
    const arc = PHI_END + PHI_SPAN * Math.pow(1 - t, 1.15);
    pts.push(new pc.Vec3().copy(klN).mulScalar(Math.cos(arc)).addScaled(fwd, -Math.sin(arc)).mulScalar(R + alt));
  }
  const curve = new CatmullRomSpline(pts);

  /* One camera pose, used by the camera itself and by viewPoint() (so satellites sit exactly in view). */
  const klGround = klN.clone().mulScalar(R);
  const _pos = new pc.Vec3(), _tan = new pc.Vec3(), _look = new pc.Vec3(), _up = new pc.Vec3();
  const _mat = new pc.Mat4(), _lq = new pc.Quat(), _qz = new pc.Quat(), _qx = new pc.Quat();
  const Z = new pc.Vec3(0, 0, 1), X = new pc.Vec3(1, 0, 0);
  function pose(p, outPos, outQuat) {
    curve.getPoint(p, outPos);
    curve.getTangent(p, _tan);
    _look.copy(_tan).mulScalar(10).add(outPos);
    _up.copy(outPos).normalize();
    _mat.setLookAt(outPos, _look, _up);
    outQuat.setFromMat4(_mat);
    // opening shot: a rolled, pitched-down view that settles as the descent begins
    const tilt = (reduced ? -0.2 : -0.38) * (1 - smoothstep(p, 0, 0.3));
    const pitch = (reduced ? 0.4 : 0.55) * (1 - smoothstep(p, 0, 0.32));
    if (Math.abs(tilt) > 0.001 || Math.abs(pitch) > 0.001) {
      _qz.setFromAxisAngle(Z, tilt / RAD);
      _qx.setFromAxisAngle(X, pitch / RAD);
      outQuat.mul(_qz).mul(_qx);
    }
    // finale: settle the gaze onto Kuala Lumpur so the descent ends on its signal, not the horizon
    const lock = smoothstep(p, 0.72, 1) * 0.92;
    if (lock > 0.001) {
      _mat.setLookAt(outPos, klGround, _up);
      _lq.setFromMat4(_mat);
      outQuat.slerp(outQuat, _lq, lock);
    }
  }

  const _vq = new pc.Quat(), _vp = new pc.Vec3(), _vl = new pc.Vec3();
  /** World position `z` ahead of, `x` right of and `y` above the camera at progress p. */
  function viewPoint(p, x, y, z, out = new pc.Vec3()) {
    pose(p, _vp, _vq);
    _vl.set(x, y, -z);
    _vq.transformVector(_vl, _vl);
    return out.copy(_vl).add(_vp);
  }

  const groundPoint = (name) => {
    const c = CITIES.find((x) => x[0] === name);
    return c ? vec(latLonToXYZ(c[1], c[2], R)) : new pc.Vec3(0, R, 0);
  };

  /* ---- Subsystems ------------------------------------------------- */
  const sky = createSky(app, { reduced, small });
  app.root.addChild(sky.group);
  const network = createNetwork(app, { R, reduced });
  const sats = createSatellites(app, { reduced, lite: small, viewPoint, groundPoint });
  const beacon = createBeacon(app, { normal: klN, east, radius: R, reduced });
  let earth = null;

  /* ---- State ------------------------------------------------------- */
  const state = {
    progress: 0, velocity: 0,
    altitude: ALT_END + ALT_SPAN, lat: KL.lat, lon: KL.lon,
    hover: null, pointerActive: false, intro: 0,
    mouse: { _x: 0, _y: 0, set(x, y) { this._x = x; this._y = y; } },
  };

  /* ---- City hover: project each city to the screen, pick the nearest to the pointer ---- */
  const cityPos = CITIES.map((c) => vec(latLonToXYZ(c[1], c[2], R)));
  const cityDir = cityPos.map((v) => v.clone().normalize());
  const _scr = new pc.Vec3();
  function pickCity(p, camPos) {
    if (!state.pointerActive || p > 0.55) return null;
    const camLen = camPos.length();
    const mx = (state.mouse._x * 0.5 + 0.5) * window.innerWidth;
    const my = (0.5 - state.mouse._y * 0.5) * window.innerHeight;
    let best = null, bestD = 30;
    for (let i = 0; i < cityPos.length; i++) {
      if (cityDir[i].dot(camPos) < R * 1.002) continue; // behind the limb
      cameraEntity.camera.worldToScreen(cityPos[i], _scr);
      if (_scr.z <= 0) continue;
      const d = Math.hypot(_scr.x - mx, _scr.y - my);
      if (d < bestD) { bestD = d; best = i; }
    }
    return best === null ? null : { name: CITIES[best][0], lat: CITIES[best][1], lon: CITIES[best][2] };
  }

  /* ---- Per-frame update (PlayCanvas owns the render loop) ---------- */
  let gTime = 0, currentFov = 56;
  const _camPos = new pc.Vec3(), _camQ = new pc.Quat();

  app.on('update', (dt) => {
    const p = Math.min(1, Math.max(0, state.progress));
    pose(p, _camPos, _camQ);
    cameraEntity.setPosition(_camPos);
    cameraEntity.setRotation(_camQ);
    if (!reduced) cameraEntity.translateLocal(state.mouse._x * 1.6, state.mouse._y * 1.0, 0);

    const speed = Math.min(Math.abs(state.velocity), 60);
    const targetFov = 56 + speed * 0.35 + (1 - state.intro) * 40 - smoothstep(p, 0.88, 1) * 14;
    currentFov += (targetFov - currentFov) * Math.min(1, dt * 2);
    cameraEntity.camera.fov = currentFov;

    const camLen = _camPos.length();
    state.altitude = camLen - R;
    state.lat = Math.asin(_camPos.y / camLen) / RAD;
    state.lon = Math.atan2(_camPos.x, _camPos.z) / RAD;
    state.hover = pickCity(p, _camPos);

    setSunAngle((80 + 45 * smoothstep(p, 0.08, 0.62)) * RAD);
    sky.update(gTime, _camPos, 1 - smoothstep(p, 0.3, 0.6));
    network.update(gTime, p);
    sats.update(gTime, dt, p, sunDir);
    beacon.update(gTime, p);
    if (earth) earth.update(gTime, _camPos);
  });

  app.start();

  /* ---- Assets ------------------------------------------------------ */
  let loadTimer = 0;
  async function loadAssets(base, onProgress) {
    const total = EARTH_BYTES + satBytes(small);
    let e = 0, s = 0, done = false;
    const report = () => { if (!done) onProgress(Math.min(0.99, (e + s) / total)); };

    const [topoR] = await Promise.allSettled([
      loadEarth(base, (n) => { e = Math.min(n, EARTH_BYTES); report(); }),
      Promise.race([
        sats.load(base, (n) => { s = n; report(); }),
        new Promise((res) => { loadTimer = setTimeout(res, 20000); }),
      ]).catch((err) => console.warn('Satellites failed.', err)).finally(() => clearTimeout(loadTimer)),
    ]);

    if (topoR.status === 'fulfilled') {
      try {
        earth = createEarth(app, { R, sunDir, canvases: buildMaskCanvases(topoR.value) });
        app.root.addChild(earth.group);
      } catch (err) {
        console.warn('Planet failed to build.', err);
      }
    } else {
      console.warn('Planet data failed to load.', topoR.reason);
    }
    done = true;
    onProgress(1);
  }

  function resize() { /* the canvas follows its CSS size every frame (FILLMODE_NONE + RESOLUTION_AUTO) */ }
  function update(time) { gTime = time; }
  function destroy() { app.destroy(); }

  return { state, update, resize, loadAssets, destroy };
}
