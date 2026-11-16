import * as pc from 'playcanvas';
import { KL, latLonToVec3, CITIES, EARTH_BYTES, loadEarth, buildMasks, EARTH_R } from '../earth.js';
import { BG } from '../theme.js';
import { createEarth } from './PCEarth.js';
import { createSky } from './PCSky.js';
import { createNetwork } from './PCNetwork.js';
import { createSatellites, satBytes } from './PCSatellites.js';
import { LANDMARK_KEYS, SECTIONS, CITY_BYTES } from '../city.js';

/* ------------------------------------------------------------------ */
/* CatmullRom spline (uniform parameterisation)                        */
/* ------------------------------------------------------------------ */
class CatmullRomSpline {
  constructor(points) {
    this.points = points; // array of pc.Vec3
    this.n = points.length;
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
    const a = new pc.Vec3(), b = new pc.Vec3();
    this.getPoint(Math.max(0, t - delta), a);
    this.getPoint(Math.min(1, t + delta), b);
    out.sub2(b, a).normalize();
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

function latLonToVec3PC(lat, lon, r = 1) {
  const la = lat * Math.PI / 180;
  const lo = lon * Math.PI / 180;
  return new pc.Vec3(
    Math.cos(la) * Math.sin(lo) * r,
    Math.sin(la) * r,
    Math.cos(la) * Math.cos(lo) * r,
  );
}

/* ------------------------------------------------------------------ */
/* Main factory                                                         */
/* ------------------------------------------------------------------ */
export function createPCScene(canvas, { reduced = false } = {}) {
  const small    = Math.min(window.innerWidth, window.innerHeight) < 700;
  const portrait = window.innerWidth < window.innerHeight;

  /* ---- Application ------------------------------------------------ */
  const app = new pc.Application(canvas, {
    mouse:    new pc.Mouse(canvas),
    keyboard: new pc.Keyboard(window),
    graphicsDeviceOptions: { antialias: false, powerPreference: 'high-performance', alpha: false },
  });
  app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
  app.setCanvasResolution(pc.RESOLUTION_AUTO);

  /* ---- Camera entity --------------------------------------------- */
  const cameraEntity = new pc.Entity('camera');
  cameraEntity.addComponent('camera', {
    fov:         56,
    nearClip:    5,
    farClip:     40000,
    clearColor:  new pc.Color(BG.r, BG.g, BG.b, 1),
  });
  app.root.addChild(cameraEntity);

  /* ---- Descent path ---------------------------------------------- */
  const R        = EARTH_R;
  const ALT_END  = 87;
  const ALT_SPAN = 2300;
  const PHI_END  = 380 / R;
  const PHI_SPAN = 0.147;
  const STEPS    = 72;

  const klN  = latLonToVec3PC(KL.lat, KL.lon);
  klN.normalize();
  const lonR = KL.lon * Math.PI / 180;
  const east = new pc.Vec3(Math.cos(lonR), 0, -Math.sin(lonR));
  const north = new pc.Vec3().cross(klN, east).normalize();
  const heading = 68 * Math.PI / 180;
  const fwd = new pc.Vec3()
    .copy(north).mulScalar(Math.cos(heading))
    .addScaled(east, Math.sin(heading));

  /* Sun direction (also an animated pc.Vec3 updated each frame) */
  const sunDir = new pc.Vec3();
  function setSunAngle(rad) {
    sunDir.copy(klN).mulScalar(Math.cos(rad)).addScaled(fwd, -Math.sin(rad));
  }
  setSunAngle(80 * Math.PI / 180);

  /* Build spline control points */
  const pts = [];
  for (let i = 0; i <= STEPS; i++) {
    const t   = i / STEPS;
    const alt = ALT_END + ALT_SPAN * Math.pow(1 - t, 2);
    const arc = PHI_END + PHI_SPAN * Math.pow(1 - t, 1.15);
    const cp  = new pc.Vec3()
      .copy(klN).mulScalar(Math.cos(arc))
      .addScaled(fwd, -Math.sin(arc))
      .mulScalar(R + alt);
    pts.push(cp);
  }
  const curve = new CatmullRomSpline(pts);
  const endPos = curve.getPoint(1);

  /* viewPoint: position in camera view-space at a given progress, as a THREE-compatible { x, y, z } */
  const _vp_cam = new pc.Vec3();
  const _vp_tan = new pc.Vec3();
  const _vp_look = new pc.Vec3();
  const _vp_up = new pc.Vec3();
  const _vp_mat = new pc.Mat4();
  const _vp_quat = new pc.Quat();
  function viewPoint(p, x, y, z) {
    curve.getPoint(p, _vp_cam);
    curve.getTangent(p, _vp_tan);
    _vp_look.copy(_vp_tan).mulScalar(10).add(_vp_cam);
    _vp_up.copy(_vp_cam).normalize();
    _vp_mat.setLookAt(_vp_cam, _vp_look, _vp_up);
    // Transform the local offset (x, y, -z) through the view matrix
    // The camera looks along -Z; "ahead" is +z in the caller's convention, map to -Z world
    const local = new pc.Vec3(x, y, -z);
    // Rotate local by camera orientation
    _vp_quat.setFromMat4(_vp_mat);
    _vp_quat.transformVector(local, local);
    local.add(_vp_cam);
    return local;
  }

  function groundPoint(name) {
    const c = CITIES.find((x) => x[0] === name);
    if (!c) return new pc.Vec3(0, R, 0);
    const t = latLonToVec3PC(c[1], c[2]);
    return t.mulScalar(R);
  }

  /* ---- Subsystems ------------------------------------------------- */
  const sky = createSky(app, { reduced, small });
  app.root.addChild(sky.group);

  const network = createNetwork(app, { R, reduced });

  const sats = createSatellites(app, { R, reduced, viewPoint, groundPoint });

  /* ---- Earth placeholders (created after assets load) ------------- */
  let earth = null;

  /* ---- State ------------------------------------------------------- */
  const state = {
    progress:      0,
    velocity:      0,
    altitude:      ALT_END + ALT_SPAN,
    lat:           KL.lat,
    lon:           KL.lon,
    anat:          0,
    landmark:      0,
    swap:          1,
    band:          0,
    hover:         null,
    pointerActive: false,
    intro:         0,
    fade:          0,
    mouse:         { _x: 0, _y: 0, set(x, y) { this._x = x; this._y = y; } },
  };

  /* ---- GSAP time storage ----------------------------------------- */
  let gTime = 0;

  /* ---- Camera working variables ----------------------------------- */
  const _camPos   = new pc.Vec3();
  const _tangent  = new pc.Vec3();
  const _lookTgt  = new pc.Vec3();
  const _upVec    = new pc.Vec3();
  const _camMat   = new pc.Mat4();
  const _camQuat  = new pc.Quat();
  const _rollQ    = new pc.Quat();
  const _pitchQ   = new pc.Quat();
  const _mouseOff = new pc.Vec3();

  let targetFov = 56;
  let currentFov = 56;

  /* ---- PlayCanvas update loop ------------------------------------- */
  app.on('update', (dt) => {
    const time = gTime;
    const p    = Math.min(1, Math.max(0, state.progress));

    // --- camera path ---
    curve.getPoint(p, _camPos);
    curve.getTangent(p, _tangent);
    _lookTgt.copy(_tangent).mulScalar(10).add(_camPos);
    _upVec.copy(_camPos).normalize();

    _camMat.setLookAt(_camPos, _lookTgt, _upVec);
    _camQuat.setFromMat4(_camMat);
    cameraEntity.setPosition(_camPos.x, _camPos.y, _camPos.z);
    cameraEntity.setLocalRotation(_camQuat);

    // tilt + pitch (opening shot effect)
    const tiltRad  = (reduced ? -0.2 : -0.38) * (1 - smoothstep(p, 0, 0.3));
    const pitchRad = (reduced ? 0.4 : 0.55)   * (1 - smoothstep(p, 0, 0.32));
    const tiltDeg  = tiltRad  * 180 / Math.PI;
    const pitchDeg = pitchRad * 180 / Math.PI;

    if (Math.abs(tiltRad) > 0.001 || Math.abs(pitchRad) > 0.001) {
      const curRot = cameraEntity.getLocalRotation().clone();
      _rollQ.setFromAxisAngle(new pc.Vec3(0, 0, 1),  tiltDeg);
      _pitchQ.setFromAxisAngle(new pc.Vec3(1, 0, 0), pitchDeg);
      curRot.mul(_rollQ).mul(_pitchQ);
      cameraEntity.setLocalRotation(curRot);
    }

    // mouse parallax (subtle)
    if (!reduced) {
      const mx = state.mouse._x * 1.6;
      const my = state.mouse._y * 1.0;
      cameraEntity.translateLocal(mx, my, 0);
    }

    // fov lens effect (intro + speed)
    const speed    = Math.min(Math.abs(state.velocity), 60);
    targetFov      = 56 + speed * 0.35 + (1 - state.intro) * 40 - smoothstep(p, 0.88, 1) * 14;
    currentFov    += (targetFov - currentFov) * Math.min(1, dt * 2);
    if (cameraEntity.camera) cameraEntity.camera.fov = currentFov;

    // altitude / lat / lon readout
    const camLen = _camPos.length();
    state.altitude = camLen - R;
    state.lat = Math.asin(_camPos.y / camLen) * 180 / Math.PI;
    state.lon = Math.atan2(_camPos.x, _camPos.z) * 180 / Math.PI;

    // sun angle
    setSunAngle((80 + 45 * smoothstep(p, 0.08, 0.62)) * Math.PI / 180);

    // sky
    sky.update(time, _camPos, 1 - smoothstep(p, 0.3, 0.6));

    // network
    network.update(time, p);

    // satellites
    sats.update(time, dt, p, sunDir);

    // earth
    if (earth) earth.update(time, _camPos);
  });

  /* ---- Start the app --------------------------------------------- */
  app.start();

  /* ---- Asset loading --------------------------------------------- */
  async function loadAssets(base, onProgress) {
    const total = CITY_BYTES + EARTH_BYTES + satBytes(false);
    let e = 0, s = 0;
    const report = () => onProgress(Math.min(0.99, (e + s) / total));

    const [topoR] = await Promise.allSettled([
      loadEarth(base, (n) => { e = Math.min(n, EARTH_BYTES); report(); }),
      Promise.race([
        sats.load(base, (n) => { s = n; report(); }),
        new Promise((res) => setTimeout(res, 20000)),
      ]).catch((err) => console.warn('Satellites failed.', err)),
    ]);

    if (topoR.status === 'fulfilled') {
      try {
        const masks = buildMasks(topoR.value);
        earth = createEarth(app, { R, sunDir, reduced, masks });
        app.root.addChild(earth.group);
      } catch (err) {
        console.warn('Planet failed to build.', err);
      }
    }

    onProgress(1);
  }

  /* ---- Resize ------------------------------------------------------ */
  function resize() {
    // PlayCanvas handles canvas resize via FILLMODE_FILL_WINDOW
    if (cameraEntity.camera) {
      cameraEntity.camera.aspectRatio = window.innerWidth / window.innerHeight;
    }
  }

  /* ---- Public update (called from GSAP ticker) -------------------- */
  function update(time /*, dt*/) {
    gTime = time;
    // PlayCanvas drives its own RAF loop via app.start(); nothing else needed here.
  }

  return {
    state,
    update,
    resize,
    loadAssets,
    buildingAvailable: () => false,
  };
}
