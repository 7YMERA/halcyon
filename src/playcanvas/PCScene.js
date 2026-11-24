import * as pc from 'playcanvas';
import { KL, CITIES, EARTH_BYTES, EARTH_R, loadEarth, buildMaskCanvases, latLonToXYZ } from '../geo.js';
import { BG } from '../palette.js';
import { createEarth, loadNasaEarthImages, NASA_EARTH_BYTES } from './PCEarth.js';
import { createSky } from './PCSky.js';
import { createNetwork } from './PCNetwork.js';
import { createSatellites, satBytes } from './PCSatellites.js';
import { createPlexus } from './PCPlexus.js';
import { createHalo } from './PCHalo.js';
import { createBeacon } from './PCBeacon.js';
import { createCity, LANDMARK_INFO, SECTION_N } from './PCCity.js';
import { createServersScene } from './PCServers.js';
import { createOffshoreScene } from './PCOffshore.js';
import { createTransitScene, TRANSIT_MODES } from './PCTransit.js';
import { attachPostFX } from './PCPost.js';

/*
 * Halcyon 6-Act Mirage-Choreographed SceneManager ("The Great National Showcase"):
 *   Act 0 (0.00–0.17): ORBIT              — NASA GPM Satellite + 4K Earth + '+' Plexus + DataScan X-ray
 *   Act 1 (0.17–0.34): KLCC               — Atmospheric dive into 3D Kuala Lumpur skyline & KLCC core
 *   Act 2 (0.34–0.52): SOVEREIGN COMPUTE  — Obsidian server corridor, backlit golden pyramid & sliding blade
 *   Act 3 (0.52–0.69): PETRONAS OFFSHORE  — Night South China Sea rig, subsea pipelines & live gas flare
 *   Act 4 (0.69–0.86): NATIONAL MOBILITY  — Expressway EV studio + elevated KTM ETS, Monorail, LRT & MRT
 *   Act 5 (0.86–1.00): NATIONAL SHOWCASE  — Grand panoramic KL skyline finale + toggleable Exploded Anatomy
 */

export const ACT_BOUNDS = [0.0, 0.14, 0.31, 0.49, 0.67, 0.85, 1.0];
const ACT_CUTS = [0.14, 0.31, 0.49, 0.67, 0.85];

/* ------------------------------------------------------------------ */
/* CatmullRom spline (uniform parameterisation)                        */
/* ------------------------------------------------------------------ */
class CatmullRomSpline {
  constructor(points) {
    this.points = points;
    this.n = points.length;
    this._a = new pc.Vec3();
    this._b = new pc.Vec3();
  }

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

function smoothstep(x, e0, e1) {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

function resolveAct(p) {
  for (let i = 0; i < 6; i++) {
    const a = ACT_BOUNDS[i];
    const b = ACT_BOUNDS[i + 1];
    if (p < b || i === 5) {
      return { act: i, local: Math.min(1, Math.max(0, (p - a) / (b - a))) };
    }
  }
  return { act: 5, local: 1 };
}

const RAD = Math.PI / 180;
const vec = (o) => new pc.Vec3(o.x, o.y, o.z);
const WORLD_UP = new pc.Vec3(0, 1, 0);

const ACT_CLEAR = [
  new pc.Color(BG[0], BG[1], BG[2], 1),        // 0 Orbit
  new pc.Color(BG[0], BG[1], BG[2], 1),        // 1 KLCC Dive
  new pc.Color(0.015, 0.018, 0.032, 1),        // 2 Sovereign Compute (obsidian studio)
  new pc.Color(0.014, 0.030, 0.055, 1),        // 3 PETRONAS Offshore (midnight sea)
  new pc.Color(0.018, 0.022, 0.038, 1),        // 4 National Mobility (expressway studio)
  new pc.Color(BG[0], BG[1], BG[2], 1),        // 5 Great National Showcase
];

const PLANETARY_AMBIENT = new pc.Color(0.24, 0.30, 0.44);
const STUDIO_AMBIENT    = new pc.Color(0.16, 0.20, 0.28);

/* ------------------------------------------------------------------ */
/* Main PlayCanvas Scene Factory                                       */
/* ------------------------------------------------------------------ */
export function createPCScene(canvas, { reduced = false } = {}) {
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  let isReduced = reduced;

  const app = new pc.Application(canvas, {
    graphicsDeviceOptions: { antialias: !small, powerPreference: 'high-performance', alpha: false },
  });
  app.setCanvasFillMode(pc.FILLMODE_NONE);
  app.setCanvasResolution(pc.RESOLUTION_AUTO);
  app.graphicsDevice.maxPixelRatio = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);

  // Cinematic 45° FOV (matching Mirage's monumental lens compression)
  const cameraEntity = new pc.Entity('camera');
  cameraEntity.addComponent('camera', {
    fov: 45, nearClip: 4, farClip: 42000,
    clearColor: ACT_CLEAR[0].clone(),
  });
  app.root.addChild(cameraEntity);

  const post = attachPostFX(app, cameraEntity, { lite: small });

  /* ---- Descent spline path (orbit -> KLCC skyline core) ------------ */
  const R = EARTH_R;
  const ALT_END = 68, ALT_SPAN = 2280;
  const PHI_END = 175 / R, PHI_SPAN = 0.145;
  const STEPS = 72;

  const klN = vec(latLonToXYZ(KL.lat, KL.lon)).normalize();
  const lonR = KL.lon * RAD;
  const east = new pc.Vec3(Math.cos(lonR), 0, -Math.sin(lonR));
  const north = new pc.Vec3().cross(klN, east).normalize();
  const heading = 64 * RAD;
  const fwd = new pc.Vec3().copy(north).mulScalar(Math.cos(heading)).addScaled(east, Math.sin(heading));

  const sunDir = new pc.Vec3();
  const setSunAngle = (rad) => sunDir.copy(klN).mulScalar(Math.cos(rad)).addScaled(fwd, -Math.sin(rad));
  setSunAngle(76 * RAD);

  const pts = [];
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS;
    const alt = ALT_END + ALT_SPAN * Math.pow(1 - t, 2.05);
    const arc = PHI_END + PHI_SPAN * Math.pow(1 - t, 1.18);
    pts.push(new pc.Vec3().copy(klN).mulScalar(Math.cos(arc)).addScaled(fwd, -Math.sin(arc)).mulScalar(R + alt));
  }
  const curve = new CatmullRomSpline(pts);

  const klSkyFocus = klN.clone().mulScalar(R + 46);
  const _tan = new pc.Vec3(), _look = new pc.Vec3(), _up = new pc.Vec3();
  const _mat = new pc.Mat4(), _lq = new pc.Quat(), _qz = new pc.Quat(), _qx = new pc.Quat();
  const Z = new pc.Vec3(0, 0, 1), X = new pc.Vec3(1, 0, 0);

  /** Planetary descent camera pose for d ∈ [0, 1] (Act 00 Orbit + Act 01 KLCC Dive). */
  function pose(d, outPos, outQuat) {
    curve.getPoint(d, outPos);
    curve.getTangent(d, _tan);
    _look.copy(_tan).mulScalar(10).add(outPos);
    _up.copy(outPos).normalize();
    _mat.setLookAt(outPos, _look, _up);
    outQuat.setFromMat4(_mat);

    // Mirage-style diagonal Earth limb opening shot that levels out smoothly as you descend
    const tilt = (isReduced ? -0.22 : -0.36) * (1 - smoothstep(d, 0, 0.34));
    const pitch = (isReduced ? 0.36 : 0.48) * (1 - smoothstep(d, 0, 0.36));
    if (Math.abs(tilt) > 0.001 || Math.abs(pitch) > 0.001) {
      _qz.setFromAxisAngle(Z, tilt / RAD);
      _qx.setFromAxisAngle(X, pitch / RAD);
      outQuat.mul(_qz).mul(_qx);
    }

    // Lock gaze smoothly onto the Petronas Twin Towers / KLCC core during Act 01 approach
    const lock = smoothstep(d, 0.56, 0.96) * 0.98;
    if (lock > 0.001) {
      _mat.setLookAt(outPos, klSkyFocus, _up);
      _lq.setFromMat4(_mat);
      outQuat.slerp(outQuat, _lq, lock);
    }
  }

  const _vq = new pc.Quat(), _vp = new pc.Vec3(), _vl = new pc.Vec3();
  function viewPoint(d, x, y, z, out = new pc.Vec3()) {
    pose(d, _vp, _vq);
    _vl.set(x, y, -z);
    _vq.transformVector(_vl, _vl);
    return out.copy(_vl).add(_vp);
  }

  const groundPoint = (name) => {
    const c = CITIES.find((x) => x[0] === name);
    return c ? vec(latLonToXYZ(c[1], c[2], R)) : new pc.Vec3(0, R, 0);
  };

  /* ---- Planetary Subsystems (Acts 0, 1, 5) ------------------------- */
  const sky = createSky(app, { reduced: isReduced, small });
  app.root.addChild(sky.group);
  const network = createNetwork(app, { R, reduced: isReduced });
  const sats = createSatellites(app, { reduced: isReduced, lite: small, viewPoint, groundPoint });
  const plexus = createPlexus(app, { count: small ? 34 : 58, radius: 34, maxDist: 23, reduced: isReduced });
  const halo = createHalo(app);
  const beacon = createBeacon(app, { normal: klN, east, radius: R, reduced: isReduced });
  const city = createCity(app, { normal: klN, east, radius: R });
  let earth = null;

  /* ---- Studio Stage Subsystems (Acts 2, 3, 4) ---------------------- */
  const servers  = createServersScene(app, { reduced: isReduced });
  const offshore = createOffshoreScene(app, { reduced: isReduced });
  const transit  = createTransitScene(app, { reduced: isReduced });

  /* ---- Shared mutable state ---------------------------------------- */
  const state = {
    progress: 0,
    velocity: 0,
    act: 0,               // 0..5
    actLocal: 0,          // 0..1 within current act
    altitude: ALT_END + ALT_SPAN,
    lat: KL.lat,
    lon: KL.lon,
    hover: null,
    scanning: false,
    heroSatLabel: '',
    visitor: network.visitor,
    pointerActive: false,
    intro: 0,
    introBurst: 0,
    // Act 04: National Mobility vehicle focus ('all' | 'ev' | 'ktm' | 'monorail' | 'lrt' | 'mrt')
    transitMode: 'all',
    // Act 05: Great National Showcase (false = Panoramic KL Showcase, true = Watch-Exploded Anatomy)
    showcaseAnatomy: false,
    anatomy: 0,
    landmark: 'klcc',
    explode: null,
    explodeLive: 0,
    activeBand: 3,
    anatomyOrbit: 0,
    cityReady: false,
    mouse: { _x: 0, _y: 0, set(x, y) { this._x = x; this._y = y; } },
  };

  /* ---- City hover picking (Act 00 Orbit) --------------------------- */
  const cityPos = CITIES.map((c) => vec(latLonToXYZ(c[1], c[2], R)));
  const cityDir = cityPos.map((v) => v.clone().normalize());
  const _scr = new pc.Vec3();
  function pickCity(act, d, camPos) {
    if (act !== 0 || !state.pointerActive || d > 0.45 || state.intro < 0.5) return null;
    const mx = (state.mouse._x * 0.5 + 0.5) * window.innerWidth;
    const my = (0.5 - state.mouse._y * 0.5) * window.innerHeight;
    let best = null, bestD = 32;
    for (let i = 0; i < cityPos.length; i++) {
      if (cityDir[i].dot(camPos) < R * 1.002) continue;
      cameraEntity.camera.worldToScreen(cityPos[i], _scr);
      if (_scr.z <= 0) continue;
      const dist = Math.hypot(_scr.x - mx, _scr.y - my);
      if (dist < bestD) { bestD = dist; best = i; }
    }
    return best === null ? null : { name: CITIES[best][0], lat: CITIES[best][1], lon: CITIES[best][2] };
  }

  /* ---- Per-frame Mirage-damped 6-Act SceneManager loop ------------- */
  let gTime = 0;
  let currentFov = 45;
  let smoothMx = 0, smoothMy = 0;
  let smoothExplode = 0;
  let smoothAnat = 0;
  let orbitAngle = 0.52;
  let prevAct = -1;

  const _camPos = new pc.Vec3(), _camQ = new pc.Quat();
  const _studioTargetPos = new pc.Vec3(), _studioTargetLook = new pc.Vec3();
  const _studioSmoothPos = new pc.Vec3(), _studioSmoothLook = new pc.Vec3();
  const _anatPos = new pc.Vec3(), _anatFocus = new pc.Vec3(), _anatQ = new pc.Quat();
  const _panoPos = new pc.Vec3(), _panoQ = new pc.Quat();
  const _zAxis = new pc.Vec3().cross(east, klN).normalize();
  const _orbitDir = new pc.Vec3();

  app.on('update', (dt) => {
    const safeDt = Math.min(dt, 0.05);
    const p = Math.min(1, Math.max(0, state.progress));

    // Mirage signature frame-rate independent mouse smoothing: 1 - (1 - s)^(60 * dt)
    const mk = isReduced ? 1 : 1 - Math.pow(1 - 0.085, 60 * safeDt);
    smoothMx += (state.mouse._x - smoothMx) * mk;
    smoothMy += (state.mouse._y - smoothMy) * mk;

    // Resolve active act (0..5) and local progress (0..1)
    const { act, local } = resolveAct(p);
    const actChanged = act !== prevAct;
    prevAct = act;
    state.act = act;
    state.actLocal = local;

    const isStudio = act === 2 || act === 3 || act === 4;

    // Configure camera clip planes, clear color & lighting mood per act
    cameraEntity.camera.nearClip = isStudio ? 0.25 : 4;
    cameraEntity.camera.farClip  = isStudio ? 600 : 42000;
    cameraEntity.camera.clearColor = ACT_CLEAR[act];
    app.scene.ambientLight = isStudio ? STUDIO_AMBIENT : PLANETARY_AMBIENT;
    sats.setLightsEnabled(!isStudio);
    if (earth) earth.group.enabled = !isStudio;

    // Compute radial chromatic aberration warp burst near Mirage act boundaries!
    let cutBurst = 0;
    if (!isReduced) {
      for (let i = 0; i < ACT_CUTS.length; i++) {
        const dist = (p - ACT_CUTS[i]) / 0.014;
        cutBurst = Math.max(cutBurst, Math.exp(-dist * dist));
      }
    }

    // ---- Camera & Subsystem Choreography per Act ----
    let d = 0;
    let skyVis = 0;
    let netP = 1;
    let satP = 1;
    let satHeroVis = 0;
    let beaconP = 0;
    let cityVis = 0;
    let cityOthers = 0;
    let cityExplode = 0;
    let extraFov = 0;

    if (act === 0 || act === 1) {
      // ACT 00 (ORBIT): d ∈ [0.00, 0.26] | ACT 01 (KLCC DIVE): d ∈ [0.26, 1.00]
      d = act === 0 ? local * 0.26 : 0.26 + Math.pow(local, 0.88) * 0.74;
      pose(d, _camPos, _camQ);

      // In late Act 01, gently orbit right into the Petronas Twin Towers podium core
      if (act === 1) {
        const diveLock = smoothstep(local, 0.55, 1.0);
        const coreZoom = smoothstep(local, 0.78, 1.0);
        if (diveLock > 0.001 && !isReduced) {
          const ang = Math.sin(gTime * 0.22) * 0.16 + smoothMx * 0.18;
          _camPos.addScaled(east, Math.sin(ang) * 34 * diveLock);
          _camPos.addScaled(klN, -coreZoom * 18);
          _up.copy(_camPos).normalize();
          _mat.setLookAt(_camPos, klSkyFocus, _up);
          _lq.setFromMat4(_mat);
          _camQ.slerp(_camQ, _lq, diveLock * 0.92);
        }
        extraFov = coreZoom * 8;
      }

      setSunAngle((76 + 48 * smoothstep(d, 0.06, 0.68)) * RAD);
      skyVis = 1 - smoothstep(d, 0.32, 0.64);
      netP = d;
      satP = d;
      satHeroVis = (1 - smoothstep(d, 0.18, 0.36)) * smoothstep(state.intro, 0.25, 1.0);
      beaconP = d;
      cityVis = smoothstep(d, 0.44, 0.74);

      smoothAnat += (0 - smoothAnat) * (1 - Math.pow(1 - 0.15, 60 * safeDt));
      state.anatomy = smoothAnat;
    } else if (isStudio) {
      // STUDIO ACTS 02 (COMPUTE), 03 (PETRONAS OFFSHORE), 04 (NATIONAL MOBILITY)
      if (act === 2) {
        servers.getCameraPose(local, smoothMx, smoothMy, _studioTargetPos, _studioTargetLook);
      } else if (act === 3) {
        offshore.getCameraPose(local, smoothMx, smoothMy, _studioTargetPos, _studioTargetLook);
      } else {
        transit.getCameraPose(local, state.transitMode, smoothMx, smoothMy, _studioTargetPos, _studioTargetLook);
      }

      if (actChanged || isReduced) {
        _studioSmoothPos.copy(_studioTargetPos);
        _studioSmoothLook.copy(_studioTargetLook);
      } else {
        const ck = 1 - Math.pow(1 - 0.11, 60 * safeDt);
        _studioSmoothPos.lerp(_studioSmoothPos, _studioTargetPos, ck);
        _studioSmoothLook.lerp(_studioSmoothLook, _studioTargetLook, ck);
      }

      _camPos.copy(_studioSmoothPos);
      _mat.setLookAt(_camPos, _studioSmoothLook, WORLD_UP);
      _camQ.setFromMat4(_mat);

      smoothAnat = 0;
      state.anatomy = 0;
      extraFov = act === 2 ? -2 : act === 3 ? 2 : 0;
    } else {
      // ACT 05: THE GREAT NATIONAL SHOWCASE (Grand Panoramic KL Skyline + Toggleable Exploded Anatomy)
      setSunAngle(126 * RAD);
      skyVis = 0.65;
      beaconP = state.showcaseAnatomy ? 0.2 : 0.92;
      cityVis = 1.0;

      const anatTarget = state.showcaseAnatomy ? 1 : 0;
      smoothAnat += (anatTarget - smoothAnat) * (1 - Math.pow(1 - 0.16, 60 * safeDt));
      state.anatomy = smoothAnat;

      const targetExplode = state.explode !== null ? state.explode : (state.showcaseAnatomy ? 0.72 : 0);
      smoothExplode += (targetExplode - smoothExplode) * (1 - Math.pow(1 - 0.16, 60 * safeDt));
      state.explodeLive = smoothExplode;

      if (!isReduced) orbitAngle += safeDt * (state.showcaseAnatomy ? 0.18 : 0.14);
      const theta = orbitAngle + state.anatomyOrbit + smoothMx * 0.42;
      _orbitDir.copy(east).mulScalar(Math.cos(theta)).addScaled(_zAxis, Math.sin(theta));

      // Grand panoramic Kuala Lumpur skyline showcase orbit
      const panoDist = 235 - local * 35;
      const panoElev = 96 - local * 16 + (isReduced ? 0 : smoothMy * 24);
      _panoPos.copy(klSkyFocus).addScaled(_orbitDir, panoDist).addScaled(klN, panoElev);
      _mat.setLookAt(_panoPos, klSkyFocus, klN);
      _panoQ.setFromMat4(_mat);

      _camPos.copy(_panoPos);
      _camQ.copy(_panoQ);

      // Watch-Exploded Landmark Anatomy blend when toggled on
      if (smoothAnat > 0.002 && city.isLoaded()) {
        const m = city.getMeta(state.landmark) || { height: 450, radius: 75 };
        const dist = Math.max(150, (m.height * 0.42 + smoothExplode * 145) * 0.82);
        const elev = 58 + smoothExplode * 42 + (isReduced ? 0 : smoothMy * 28);
        city.getLandmarkWorldFocus(state.landmark, state.activeBand, smoothExplode, 52, _anatFocus);
        _anatPos.copy(_anatFocus).addScaled(_orbitDir, dist).addScaled(klN, elev);
        _mat.setLookAt(_anatPos, _anatFocus, klN);
        _anatQ.setFromMat4(_mat);

        _camPos.lerp(_camPos, _anatPos, smoothAnat);
        _camQ.slerp(_camQ, _anatQ, smoothAnat);
      }

      cityOthers = smoothAnat * 0.76;
      cityExplode = smoothExplode;
      extraFov = -smoothAnat * 4;
    }

    cameraEntity.setPosition(_camPos);
    cameraEntity.setRotation(_camQ);
    if (!isReduced && !isStudio && smoothAnat < 0.5) {
      const mScale = 1 - smoothAnat * 2;
      cameraEntity.translateLocal(smoothMx * 2.0 * mScale, smoothMy * 1.3 * mScale, 0);
    }

    // Dynamic Mirage FOV: tighter 45° base + velocity swell + entry/act-cut warp bursts
    const speed = Math.min(Math.abs(state.velocity), 60);
    const targetFov = 45 + extraFov + speed * 0.26 + (1 - state.intro) * 24 + state.introBurst * 10 + cutBurst * 7.5;
    currentFov += (targetFov - currentFov) * (1 - Math.pow(1 - 0.11, 60 * safeDt));
    cameraEntity.camera.fov = currentFov;

    // Planetary Telemetry (valid in Acts 0, 1, 5)
    if (!isStudio) {
      const camLen = Math.max(1, _camPos.length());
      state.altitude = Math.max(0, camLen - R);
      state.lat = Math.asin(Math.max(-1, Math.min(1, _camPos.y / camLen))) / RAD;
      state.lon = Math.atan2(_camPos.x, _camPos.z) / RAD;
      state.hover = pickCity(act, d, _camPos);
    } else {
      state.hover = null;
    }

    // Update Planetary Subsystems
    sky.update(gTime, _camPos, skyVis, smoothMx, smoothMy, safeDt);
    network.update(gTime, netP);
    sats.update(gTime, safeDt, satP, sunDir, {
      intro: state.intro,
      camera: cameraEntity.camera,
      camPos: _camPos,
      mx: smoothMx,
      my: smoothMy,
      pointerActive: state.pointerActive,
    });
    state.scanning = act === 0 && sats.isScanning();
    state.heroSatLabel = sats.getHeroLabel();

    plexus.update(gTime, safeDt, sats.getHeroPos(), satHeroVis, cameraEntity.camera, smoothMx, smoothMy, state.pointerActive);
    halo.update(gTime, safeDt, sats.getHeroScreen(), satHeroVis * 0.92, smoothMx, smoothMy);
    beacon.update(gTime, beaconP);

    state.cityReady = city.isLoaded();
    city.update(gTime, _camPos, {
      vis: cityVis,
      landmarkKey: state.landmark,
      explode: cityExplode,
      activeBand: state.activeBand,
      others: cityOthers,
      spread: 52,
    });
    if (earth && !isStudio) earth.update(gTime, _camPos);

    // Update Studio Stage Subsystems (exclusively enabled on their act)
    servers.update(gTime, act === 2 ? local : 0, act === 2 ? 1.0 : 0.0, _camPos);
    offshore.update(gTime, act === 3 ? local : 0, act === 3 ? 1.0 : 0.0, _camPos);
    transit.update(gTime, safeDt, act === 4 ? 1.0 : 0.0);

    // Mirage Post-FX: radial chromatic aberration surges on entry burst, act cuts & high-speed scrolls
    const scrollChroma = isReduced ? 0 : Math.min(0.020, speed * 0.00044);
    const entryChroma  = isReduced ? 0 : state.introBurst * 0.036;
    const cutChroma    = isReduced ? 0 : cutBurst * 0.028;
    const actBloom = act === 2 ? 0.62 : act === 3 ? 0.68 : act === 4 ? 0.58 : (0.52 + smoothAnat * 0.14);
    post.update(gTime, {
      chroma: scrollChroma + entryChroma + cutChroma,
      bloom: small ? 0 : actBloom,
      grain: 0.020,
    });
  });

  app.start();

  /* ---- Asset streaming (Earth 4K + TopoJSON + Satellites; KL skyline streams right behind) ---- */
  let loadTimer = 0;
  async function loadAssets(base, onProgress) {
    const rootBase = base.replace(/models\/$/, '');
    const earthBase = `${rootBase}earth/`;
    const total = EARTH_BYTES + NASA_EARTH_BYTES + satBytes(small);
    let e = 0, n = 0, s = 0, done = false;
    const report = () => { if (!done) onProgress(Math.min(0.99, (e + n + s) / total)); };

    const [topoR, nasaR] = await Promise.allSettled([
      loadEarth(base, (b) => { e = Math.min(b, EARTH_BYTES); report(); }),
      loadNasaEarthImages(earthBase, { small, onBytes: (b) => { n = Math.min(b, NASA_EARTH_BYTES); report(); } }),
      Promise.race([
        sats.load(base, (b) => { s = b; report(); }),
        new Promise((res) => { loadTimer = setTimeout(res, 20000); }),
      ]).catch((err) => console.warn('Satellites failed.', err)).finally(() => clearTimeout(loadTimer)),
    ]);

    if (topoR.status === 'fulfilled') {
      try {
        earth = createEarth(app, {
          R, sunDir,
          canvases: buildMaskCanvases(topoR.value),
          nasaImages: nasaR.status === 'fulfilled' ? nasaR.value : null,
        });
        app.root.addChild(earth.group);
      } catch (err) {
        console.warn('Planet failed to build.', err);
      }
    } else {
      console.warn('Planet data failed to load.', topoR.reason);
    }

    // Stream the 3D Kuala Lumpur skyline & landmarks quietly in the background
    city.load(base).catch((err) => console.warn('KL skyline failed to load.', err));

    done = true;
    onProgress(1);
  }

  function setReduced(r) {
    isReduced = r;
    sky.setReduced(r);
    network.setReduced(r);
    sats.setReduced(r);
    plexus.setReduced(r);
    servers.setReduced(r);
    offshore.setReduced(r);
    transit.setReduced(r);
  }

  function resize() { /* PlayCanvas RESOLUTION_AUTO tracks CSS #stage */ }
  function update(time) { gTime = time; }
  function destroy() {
    post.destroy();
    if (earth) earth.destroy();
    sats.destroy();
    city.destroy();
    app.destroy();
  }

  return {
    state,
    update,
    resize,
    loadAssets,
    setReduced,
    destroy,
    landmarks: LANDMARK_INFO,
    transitModes: TRANSIT_MODES,
  };
}
