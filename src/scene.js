import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { loadCity, createMaterials, SC, AXIS, CITY_BYTES, LANDMARK_KEYS, SECTIONS, SECTION_N } from "./city.js";
import { loadEarth, buildMasks, createEarth, latLonToVec3, noiseGLSL, CITIES, EARTH_R, EARTH_BYTES, KL } from "./earth.js";
import { createSky } from "./space.js";
import { createNetwork } from "./network.js";
import { createSatellites, satBytes } from "./satellites.js";
import { createAssembly } from "./assembly.js";
import { sanitizeShader } from "./post.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { BG } from "./theme.js";

/* ------------------------------------------------------------------ */
/* Final grade: lens fringing (scales with speed), the cloud pass,     */
/* vignette, grain, and a fade to black.                               */
/* ------------------------------------------------------------------ */
const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uAberration: { value: 0 },
    uGrain: { value: 0.022 },
    uFade: { value: 0 },
    uCloud: { value: 0 },
    uSpeed: { value: 0 },
    uAspect: { value: 1 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uAberration;
    uniform float uGrain;
    uniform float uFade;
    uniform float uCloud;
    uniform float uSpeed;
    uniform float uAspect;
    varying vec2 vUv;
    ${noiseGLSL}
    void main() {
      vec2 c = vUv - 0.5;
      float d = dot(c, c);
      vec2 off = c * uAberration * (0.3 + d * 3.0);
      vec3 col;
      col.r = texture2D(tDiffuse, vUv + off).r;
      col.g = texture2D(tDiffuse, vUv).g;
      col.b = texture2D(tDiffuse, vUv - off).b;

      // passing through the cloud deck: soft banks of cloud streaming past the lens
      if (uCloud > 0.001) {
        vec2 q = vec2(vUv.x * uAspect, vUv.y);
        float m1 = fbm2(q * 2.2 + vec2(uTime * 0.05, -uTime * (0.10 + uSpeed * 0.02)));
        float m2 = fbm2(q * 5.0 + vec2(-uTime * 0.08, uTime * 0.25));
        float cl = uCloud * smoothstep(0.25, 0.85, m1 * 0.7 + m2 * 0.45);
        col = mix(col, vec3(0.12, 0.14, 0.24) * (0.6 + 0.6 * m2), clamp(cl * 0.85, 0.0, 0.9));
      }

      col *= 1.0 - d * 1.15;
      col += (h12(gl_FragCoord.xy) - 0.5) * uGrain; // static: grain that changes every frame reads as flicker
      col *= 1.0 - uFade;
      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

export function createScene(canvas, { reduced = false } = {}) {
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const portrait = window.innerWidth < window.innerHeight;
  // phones and tablets get lower resolution and no MSAA; add ?lite to any URL to force this on a desktop
  const lite = small || window.matchMedia("(pointer: coarse)").matches || new URLSearchParams(window.location.search).has("lite");
  // up to 2 on a normal screen: capping at 1.5 on a 175% or 200% display makes the browser resample the canvas, and thin lines shimmer
  const dpr = Math.min(window.devicePixelRatio || 1, lite ? 1 : 2);
  const R = EARTH_R;

  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    window.location.reload(); // a GPU reset leaves a blank canvas; starting over is the reliable recovery
  });
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.setClearColor(BG, 1);

  const scene = new THREE.Scene();
  scene.background = BG; // see lab.js: keeps the clear colour correct inside the composer's linear target
  // soft studio reflections for the satellites' metal (only physically-based materials use this; the rest of the scene is unaffected)
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.28;
  pmrem.dispose();
  // near = 5 (not 1): five times the depth precision, so thin lines never fight the planet's surface
  const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 5, 40000);

  const sky = createSky({ renderer, dpr, reduced, small });
  scene.add(sky.group);
  const network = createNetwork({ R, dpr, reduced });
  scene.add(network.group);

  /* ---- Geometry of the descent, in a frame anchored at Kuala Lumpur ---- */
  const klN = latLonToVec3(KL.lat, KL.lon).normalize(); // local "up" at KL
  const lonR = THREE.MathUtils.degToRad(KL.lon);
  const east = new THREE.Vector3(Math.cos(lonR), 0, -Math.sin(lonR));
  const north = new THREE.Vector3().crossVectors(klN, east).normalize();
  const heading = THREE.MathUtils.degToRad(68); // we arrive flying east-north-east
  const fwd = north.clone().multiplyScalar(Math.cos(heading)).addScaledVector(east, Math.sin(heading));
  const rightV = new THREE.Vector3().crossVectors(fwd, klN).normalize();

  // The sun starts high over Kuala Lumpur and sets in the west as you descend (a time-lapse, not a journey across the terminator).
  const sunDir = new THREE.Vector3();
  const setSunAngle = (rad) => sunDir.copy(klN).multiplyScalar(Math.cos(rad)).addScaledVector(fwd, -Math.sin(rad));
  setSunAngle(THREE.MathUtils.degToRad(80));

  // Altitude falls fast then eases out; the arc around the planet does the same, so we pull out of the dive and fly in level.
  const ALT_END = 87;
  const ALT_SPAN = 2300;
  const PHI_END = 380 / R;
  const PHI_SPAN = 0.147; // we start high above Southeast Asia, so Malaysia is in the opening view
  const pts = [];
  const STEPS = 72;
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS;
    const alt = ALT_END + ALT_SPAN * Math.pow(1 - t, 2);
    const arc = PHI_END + PHI_SPAN * Math.pow(1 - t, 1.15);
    pts.push(klN.clone().multiplyScalar(Math.cos(arc)).addScaledVector(fwd, -Math.sin(arc)).multiplyScalar(R + alt));
  }
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const endPos = curve.getPoint(1);

  // A point in the camera's view at a given moment of the descent (x right, y up, z straight ahead), used to hang things
  // in front of the lens: the hero satellite and the fly-bys. It repeats the pose update() gives the camera.
  const poseCam = new THREE.PerspectiveCamera(56, 1, 1, 40000);
  const poseTan = new THREE.Vector3();
  const poseLook = new THREE.Vector3();
  const viewPoint = (p, x, y, z) => {
    curve.getPoint(p, poseCam.position);
    curve.getTangent(p, poseTan);
    poseLook.copy(poseTan).multiplyScalar(10).add(poseCam.position);
    poseCam.up.copy(poseCam.position).normalize();
    poseCam.lookAt(poseLook);
    poseCam.fov = camera.fov;
    poseCam.aspect = camera.aspect;
    poseCam.updateProjectionMatrix();
    poseCam.rotateZ(reduced ? -0.2 : -0.38 * (1 - THREE.MathUtils.smoothstep(p, 0, 0.3)));
    poseCam.rotateX((reduced ? 0.4 : 0.55) * (1 - THREE.MathUtils.smoothstep(p, 0, 0.32)));
    poseCam.updateMatrixWorld();
    return new THREE.Vector3(x, y, -z).applyMatrix4(poseCam.matrixWorld);
  };
  const groundPoint = (name) => {
    const c = CITIES.find((x) => x[0] === name);
    return latLonToVec3(c[1], c[2]).multiplyScalar(R);
  };
  const sats = createSatellites({ dpr, lite, viewPoint, groundPoint, reduced });
  scene.add(sats.group);

  /* ---- Where the city stands: beside our approach line, on the ground at KL ---- */
  const cPos = klN.clone().multiplyScalar(R).addScaledVector(rightV, portrait ? 0 : 85).normalize().multiplyScalar(R);
  const cUp = cPos.clone().normalize();
  const cFwd = fwd.clone().addScaledVector(cUp, -fwd.dot(cUp)).normalize();
  const cRight = new THREE.Vector3().crossVectors(cFwd, cUp).normalize();
  // where the last stretch of the descent looks: the towers, nudged left so they sit in the right third of the frame
  const towerTarget = cPos.clone().addScaledVector(cUp, 80).addScaledVector(cRight, portrait ? 0 : -90);
  const cityRoot = new THREE.Group();
  cityRoot.position.copy(cPos);
  cityRoot.setRotationFromMatrix(new THREE.Matrix4().makeBasis(cRight, cUp, cFwd.clone().negate()));
  cityRoot.visible = false;
  scene.add(cityRoot);

  // the particles that assemble into the skyline live in the same place and orientation as the city, but appear earlier
  const assembly = createAssembly({ dpr, lite, curve: SC / (2 * R) });
  const assemblyRoot = new THREE.Group();
  assemblyRoot.position.copy(cPos);
  assemblyRoot.quaternion.copy(cityRoot.quaternion);
  assembly.group.scale.setScalar(SC);
  assembly.group.rotation.y = AXIS + 0.45;
  assemblyRoot.add(assembly.group);
  scene.add(assemblyRoot);

  // dark ground for the city: a cap of the planet that fades out at its rim so the real surface shows through
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(R + 0.8, 128, 16, 0, Math.PI * 2, 0, 420 / R), // just the city's footprint, so the Peninsula stays visible beyond it
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      uniforms: { uCenter: { value: cPos }, uBg: { value: BG }, uFade: { value: 0 } },
      vertexShader: "varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `
        uniform vec3 uCenter; uniform vec3 uBg; uniform float uFade; varying vec3 vW;
        void main() {
          float d = distance(vW, uCenter) / 420.;
          gl_FragColor = vec4(uBg * 1.7, (1. - smoothstep(.45, 1., d)) * uFade);
        }`,
    })
  );
  cap.position.set(0, -R, 0);
  cap.renderOrder = -1; // always drawn before the clouds above it, never decided by floating-point noise
  cityRoot.add(cap);

  /* ---- Post-processing ---- */
  const target = new THREE.WebGLRenderTarget(window.innerWidth * dpr, window.innerHeight * dpr, { type: THREE.HalfFloatType, samples: lite ? 0 : (dpr > 1.5 ? 2 : 4) });
  const composer = new EffectComposer(renderer, target);
  composer.setPixelRatio(dpr);
  composer.setSize(window.innerWidth, window.innerHeight);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new ShaderPass(sanitizeShader(3))); // nothing brighter than 3 reaches the bloom
  const bloom = new UnrealBloomPass(new THREE.Vector2(Math.round(window.innerWidth * dpr * 0.75), Math.round(window.innerHeight * dpr * 0.75)), 0.8, 0.65, 0.4);
  composer.addPass(bloom);
  const grade = new ShaderPass(GradeShader);
  grade.uniforms.uGrain.value = reduced ? 0 : 0.022;
  grade.uniforms.uAspect.value = window.innerWidth / window.innerHeight;
  composer.addPass(grade);
  composer.addPass(new OutputPass());

  /* ---- State shared with main.js ---- */
  const state = {
    progress: 0, // 0..1 along the descent
    velocity: 0, // scroll velocity, signed
    mouse: new THREE.Vector2(),
    intro: 0, // 0..1: the lens pulls in as the curtain opens
    fade: 0,
    altitude: ALT_END + ALT_SPAN, // world units above the ground; main.js turns it into kilometres
    lat: 0, // the point on the ground directly below the camera
    lon: 0,
    pointerActive: false, // set by main.js while the pointer is over the page
    hover: null, // { name, lat, lon } of the city under the pointer, if any
    anat: 0, // 0..1 through the anatomy section that follows the skyline
    landmark: 0, // which building is being taken apart (index into LANDMARK_KEYS)
    swap: 1, // 0..1: re-opens the exploded view after choosing another building
    band: 0, // the section that is lit right now (read by the HUD)
  };
  const cityDirs = CITIES.map((c) => latLonToVec3(c[1], c[2]).normalize());
  const probeV = new THREE.Vector3();
  const camDir = new THREE.Vector3();
  const mouseSmooth = new THREE.Vector2();
  const look = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const tdir = new THREE.Vector3();
  const upV = new THREE.Vector3();
  let roll = 0;
  let fov = 56;
  let speedS = 0; // scroll speed, smoothed
  let velS = 0;

  /* ---- Loading ---- */
  let earth = null;
  let worldMats = null;
  let loaded = false;

  /* ---- Anatomy: the exploded view of one landmark ---- */
  let cityGroupRef = null;
  const lmInfo = []; // per landmark: { key, x, z, H, theta0 } (null if its model failed to load)
  const rings = []; // the lab-style rings drawn on the ground under each landmark
  const ringMat = new THREE.LineBasicMaterial({ color: 0x59f0ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const orbitW = new THREE.Vector3();
  const tgtW = new THREE.Vector3();
  let aTy = 0;
  let aD = 0;
  let aTh = 0;
  let aCx = 0;
  let aCz = 0;
  const wrap = (d) => ((((d + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;
  const bendK = SC / (2 * R);

  function buildAnatomy(city) {
    cityRoot.updateMatrixWorld(true);
    const endLocal = cityGroupRef.worldToLocal(endPos.clone());
    LANDMARK_KEYS.forEach((key, i) => {
      const m = city[key];
      if (!m) return;
      const [cx, cz] = SECTIONS[key].center; // the building's real middle, not the model's origin
      const L = { x: cx, z: cz };
      const H = m.raw.height;
      lmInfo[i] = { key, x: L.x, z: L.z, H, theta0: Math.atan2(endLocal.z - L.z, endLocal.x - L.x) };
      // concentric rings and four ticks on the ground, in the city's own metres (bent with the planet like everything else)
      const g = new THREE.Group();
      const y = (x, z) => -1 - (x * x + z * z) * bendK;
      for (const r of [0.22 * H, 0.4 * H, 0.6 * H]) {
        const pts = [];
        for (let k = 0; k < 128; k++) {
          const th = (k / 128) * Math.PI * 2;
          const x = L.x + Math.cos(th) * r;
          const z = L.z + Math.sin(th) * r;
          pts.push(new THREE.Vector3(x, y(x, z), z));
        }
        g.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), ringMat));
      }
      const ticks = [];
      for (let k = 0; k < 4; k++) {
        const th = (k * Math.PI) / 2;
        for (const r of [0.14 * H, 0.68 * H]) {
          const x = L.x + Math.cos(th) * r;
          const z = L.z + Math.sin(th) * r;
          ticks.push(new THREE.Vector3(x, y(x, z), z));
        }
      }
      g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(ticks), ringMat));
      g.visible = false;
      cityGroupRef.add(g);
      rings[i] = g;
    });
  }

  async function loadAssets(base, onProgress) {
    const total = CITY_BYTES + EARTH_BYTES + satBytes(lite);
    let c = 0;
    let e = 0;
    let s = 0;
    const report = () => onProgress(Math.min(0.99, (c + e + s) / total));
    // each asset may fail on its own: whatever arrives is shown, the rest is skipped
    const [cityR, topoR] = await Promise.allSettled([
      loadCity(base, (f) => ((c = f * CITY_BYTES), report())),
      loadEarth(base, (n) => ((e = Math.min(n, EARTH_BYTES)), report())),
      // the satellites are a bonus: if their decoder stalls, the planet must not wait for them forever
      Promise.race([
        sats.load(base, (n) => ((s = n), report())),
        new Promise((resolve) => setTimeout(resolve, 20000)),
      ]).catch((err) => console.warn("Satellites failed to load.", err)),
    ]);
    if (cityR.status === "rejected") console.warn("City model failed to load.", cityR.reason);
    if (topoR.status === "rejected") console.warn("Country outlines failed to load.", topoR.reason);
    const pause = () => new Promise((r) => setTimeout(r, 16)); // let the seam keep moving between the heavy steps

    await pause();
    if (topoR.status === "fulfilled") {
      try {
        earth = createEarth({ masks: buildMasks(topoR.value), sunDir });
        scene.add(earth.group);
      } catch (err) {
        console.warn("The planet could not be built.", err); // the city below is still worth showing
      }
    }
    await pause();
    if (cityR.status === "fulfilled") {
      const city = cityR.value;
      worldMats = createMaterials({
        haze: 0.003,
        night: city.night,
        curve: SC / (2 * R),
        clear: { x: endPos.x, y: endPos.y, z: endPos.z, r: 60 }, // nothing stands in the camera's way at the end
      });
      const cityGroup = new THREE.Group();
      cityGroup.scale.setScalar(SC);
      cityGroup.rotation.y = AXIS + 0.45; // twin towers seen side-on, skybridge showing
      cityGroup.add(new THREE.Mesh(city.district, worldMats.district));
      // the four landmarks from the portfolio, already in their places
      for (const key of ["klcc", "menara", "merdeka", "exchange"]) {
        if (!city[key]) continue;
        cityGroup.add(new THREE.Mesh(city[key].body, worldMats.body), new THREE.Mesh(city[key].glass, worldMats.glass));
      }
      cityRoot.add(cityGroup);
      cityGroupRef = cityGroup;
      buildAnatomy(city);
      assembly.build({ klcc: city.klcc, menara: city.menara, merdeka: city.merdeka, exchange: city.exchange });
      loaded = true;
    }
    // compile every shader now, behind the curtain, so nothing hitches when the city first comes into view
    cityRoot.visible = true;
    try {
      await renderer.compileAsync(scene, camera);
    } catch {
      /* compiling lazily is fine too */
    }
    cityRoot.visible = false;
    onProgress(1);
  }

  // If the GPU cannot keep up, drop the resolution a notch at a time rather than stutter (it never goes back up, so it cannot oscillate)
  const noAdapt = new URLSearchParams(window.location.search).has("noadapt"); // for testing
  let quality = 1;
  let emaDt = 1 / 60;
  let slowFor = 0;
  function adapt(dt) {
    emaDt += (dt - emaDt) * 0.05;
    if (noAdapt) return;
    if (emaDt > 0.026 && quality > 0.55) {
      slowFor += dt;
      if (slowFor > 1.5 && Math.abs(state.velocity) < 1) { // never mid-scroll: the rebuild would be a visible hitch
        console.info("Halcyon: frames are slow, lowering the resolution to", Math.round((quality - 0.15) * 100) + "%");
        quality = Math.max(0.55, quality - 0.15);
        const r = dpr * quality;
        renderer.setPixelRatio(r);
        composer.setPixelRatio(r);
        composer.setSize(window.innerWidth, window.innerHeight);
        slowFor = 0;
        emaDt = 1 / 40;
      }
    } else slowFor = 0;
  }

  /* ---- Per-frame ---- */
  function update(time, dt) {
    if (state.intro >= 1 && !document.hidden) adapt(dt); // only once the curtain is open and the lens has settled
    if (!reduced) mouseSmooth.lerp(state.mouse, 1 - Math.pow(0.001, dt));
    const p = THREE.MathUtils.clamp(state.progress, 0, 1);

    if (state.override) {
      // dev helper (see ?debug in main.js): park the camera anywhere, e.g. straight above Malaysia
      const o = state.override;
      camera.position.set(o.x, o.y, o.z);
      camera.up.set(0, 1, 0);
      camera.lookAt(o.tx, o.ty, o.tz);
    } else {
      curve.getPoint(p, camera.position);
      curve.getTangent(p, tangent);
      // from three quarters of the way down, the view eases from "along the path" to "at the towers",
      // so the last chapter is a level push toward them instead of a snap at the very end
      const aim = THREE.MathUtils.smoothstep(p, 0.72, 0.92);
      if (aim > 0) tangent.lerp(tdir.copy(towerTarget).sub(camera.position).normalize(), aim).normalize();
      look.copy(tangent).multiplyScalar(10).add(camera.position);
      camera.up.copy(upV.copy(camera.position).normalize()); // keep the horizon level relative to the planet
      camera.lookAt(look);
    }

    // anatomy: past the skyline the camera leaves the flight path and orbits the chosen building. The timeline:
    //   0.00-0.10  the rest of the city sinks into the dark and the camera swings round to the building
    //   0.08-0.30  its sections come free one at a time, bottom to top (a teardown, not a burst)
    //   0.30-0.36  the whole exploded view is held
    //   0.34-1.00  the camera climbs through the sections, pausing on each
    const a = state.anat;
    const info = lmInfo[state.landmark];
    let exV = 0;
    if (a > 0 && !state.override && cityGroupRef && info) {
      cityGroupRef.updateWorldMatrix(true, false);
      const H = info.H;
      const spread = 0.15 * H;
      exV = THREE.MathUtils.smoothstep(a, 0, 0.04);
      const step = (SECTION_N - 1) * THREE.MathUtils.smoothstep(a, 0.08, 0.3) * state.swap; // how many gaps have opened
      const f = THREE.MathUtils.clamp((a - 0.36) / 0.64, 0, 1);
      const u = f * (SECTION_N - 1);
      const activeF = Math.floor(u) + THREE.MathUtils.smoothstep(0.25, 0.75, u - Math.floor(u)); // a rest on every section
      state.band = Math.round(activeF);
      const bnd = SECTIONS[info.key].bounds;
      // where each section really is (measured from the model); the nominal cut is only a fallback for an empty one
      const ext = SECTIONS[info.key].ext;
      const lo = (b) => (ext && ext[b].n ? ext[b].lo : bnd[b] * H);
      const hi = (b) => (ext && ext[b].n ? ext[b].hi : bnd[b + 1] * H);
      const cen = (b) => (lo(b) + hi(b)) / 2 + Math.min(b, step) * spread;
      const i0 = Math.min(SECTION_N - 2, Math.floor(activeF));
      const bandY = THREE.MathUtils.lerp(cen(i0), cen(i0 + 1), activeF - i0);
      const overY = H * 0.5 + step * spread * 0.5;
      const focus = THREE.MathUtils.smoothstep(a, 0.34, 0.44);
      const tyT = THREE.MathUtils.lerp(overY, bandY, focus);
      // fit the section in the frame, whichever way it is big: a wide slab needs room, a needle needs a close-up
      // (width counts for more on a portrait screen; the blend is in log space so thin and wide sections do not make the zoom pump)
      const wide = Math.max(1, 1 / camera.aspect);
      const size = (b) => Math.max(hi(b) - lo(b), (ext && ext[b].n ? ext[b].w : 0) * wide, 20);
      const dFocus = THREE.MathUtils.clamp(Math.exp(THREE.MathUtils.lerp(Math.log(size(i0)), Math.log(size(i0 + 1)), activeF - i0)) * 2.4, 0.12 * H, 1.2 * H);
      const dT = THREE.MathUtils.lerp(1.45 * (H + step * spread) * Math.max(1, 0.8 / camera.aspect), dFocus, focus);
      // it turns with the scroll, and a little on its own, like a display on a turntable
      const thT = info.theta0 + (reduced ? 0 : a * 1.6 + time * 0.04);
      const kk = reduced || a < 0.002 ? 1 : 1 - Math.pow(0.002, dt);
      const kd = reduced || a < 0.002 ? 1 : 1 - Math.pow(0.02, dt); // the zoom moves more slowly than everything else
      aTy += (tyT - aTy) * kk;
      aD += (dT - aD) * kd;
      aTh += wrap(thT - aTh) * kk;
      aCx += (info.x - aCx) * kk; // the centre is smoothed too, so choosing another building glides instead of jumping
      aCz += (info.z - aCz) * kk;
      const w = THREE.MathUtils.smoothstep(a, 0, 0.1);
      const ox = aCx + Math.cos(aTh) * aD;
      const oz = aCz + Math.sin(aTh) * aD;
      orbitW.set(ox, aTy + aD * 0.2 - (ox * ox + oz * oz) * bendK, oz);
      tgtW.set(aCx, aTy - (aCx * aCx + aCz * aCz) * bendK, aCz);
      cityGroupRef.localToWorld(orbitW);
      cityGroupRef.localToWorld(tgtW);
      camera.position.lerp(orbitW, w);
      look.lerp(tgtW, w);
      camera.up.copy(upV.copy(camera.position).normalize());
      camera.lookAt(look);
      if (worldMats) worldMats.setAnatomy({ sel: state.landmark, explode: exV, step, spread, active: activeF, others: 0.97 * THREE.MathUtils.smoothstep(a, 0.02, 0.1) });
    } else if (worldMats) {
      worldMats.setAnatomy({ sel: state.landmark, explode: 0, step: 0, spread: 60, active: 0, others: 0 });
    }
    ringMat.opacity = 0.55 * THREE.MathUtils.smoothstep(a, 0.06, 0.2);
    rings.forEach((g, i) => (g.visible = i === state.landmark && ringMat.opacity > 0.01));

    // the opening view is tilted so the planet's limb cuts across the frame; it straightens as we fall
    const tilt = reduced ? -0.2 : -0.38 * (1 - THREE.MathUtils.smoothstep(p, 0, 0.3));
    camera.rotateZ(tilt);
    // the dive is steep, so at the start we tip the view up to catch the planet's limb; then it falls away into a straight plunge
    camera.rotateX((reduced ? 0.4 : 0.55) * (1 - THREE.MathUtils.smoothstep(p, 0, 0.32)));

    if (!reduced) {
      camera.translateX(mouseSmooth.x * 1.6);
      camera.translateY(mouseSmooth.y * 1.0);
      camera.rotateY(-mouseSmooth.x * 0.04);
      camera.rotateX(mouseSmooth.y * 0.03);
    }

    // speed stretches the lens and banks the camera; the lens tightens as the skyline arrives
    // Smoothed. Raw scroll speed arrives as a sawtooth (every wheel notch is a spike), and bloom, fringing and the lens
    // all follow it: unsmoothed, the whole screen pulses ten or twenty times a second while you scroll.
    const k = 1 - Math.pow(0.02, dt);
    // (switched off in the anatomy: those are flight effects, and they would undo the careful framing of each section)
    const calm = reduced ? 0 : 1 - THREE.MathUtils.smoothstep(state.anat, 0, 0.08);
    speedS += (Math.min(Math.abs(state.velocity), 60) * calm - speedS) * k;
    velS += (state.velocity * calm - velS) * k;
    const speed = speedS;
    const targetFov = 56 + speed * 0.35 + (1 - state.intro) * 40 - THREE.MathUtils.smoothstep(p, 0.88, 1) * 14;
    fov += (targetFov - fov) * (1 - Math.pow(0.0005, dt));
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    const targetRoll = reduced ? 0 : THREE.MathUtils.clamp(-velS * 0.0012, -0.12, 0.12);
    roll += (targetRoll - roll) * (1 - Math.pow(0.002, dt));
    camera.rotateZ(roll);

    const camR = camera.position.length();
    const alt = camR - R;
    state.altitude = alt;
    state.lat = THREE.MathUtils.radToDeg(Math.asin(camera.position.y / camR));
    state.lon = THREE.MathUtils.radToDeg(Math.atan2(camera.position.x, camera.position.z));
    const t = reduced ? 0 : time; // with reduced motion nothing drifts or pulses
    network.update(t, p);

    // the sun reaches the terminator over Malaysia during the first chapter, so the lights and the arcs share the screen
    setSunAngle(THREE.MathUtils.degToRad(80 + 45 * THREE.MathUtils.smoothstep(p, 0.08, 0.62)));
    sky.update(time, camera.position, 1 - THREE.MathUtils.smoothstep(p, 0.3, 0.6));
    sats.update(t, dt, p, sunDir);
    if (earth) earth.update(t, camera.position);

    // the city exists only once you are near it, and arrives out of the dark
    // (it is enormous at the planet's scale, so it must not appear until we are below the cloud deck)
    cityRoot.visible = loaded && p > 0.665; // not before it starts to fade in, or it shows as a black silhouette over the Peninsula
    if (worldMats) worldMats.setMix(THREE.MathUtils.smoothstep(p, 0.66, 0.9));
    // the ground comes up gently instead of popping in, and dims away again in the anatomy
    cap.material.uniforms.uFade.value = THREE.MathUtils.smoothstep(p, 0.665, 0.75) * (1 - 0.85 * THREE.MathUtils.smoothstep(state.anat, 0.02, 0.16));
    assembly.update(t, p);

    // the cloud deck sits at 260 above the ground
    const cloud = 1 - THREE.MathUtils.smoothstep(Math.abs(alt - 260), 0, 160);
    // (not in the anatomy: the orbiting camera passes through that altitude band, and there is no cloud up there)
    grade.uniforms.uCloud.value = reduced ? 0 : cloud * (1 - THREE.MathUtils.smoothstep(state.anat, 0, 0.03));
    grade.uniforms.uSpeed.value = speed;
    grade.uniforms.uTime.value = time;
    grade.uniforms.uFade.value = state.fade;
    grade.uniforms.uAberration.value = reduced ? 0 : 0.0015 + speed * 0.00028;
    bloom.strength = 0.6 + Math.min(speed, 40) * 0.008;

    // inspect: project every city that faces the camera to the screen, and pick the one within a thumb of the pointer
    state.hover = null;
    if (earth && state.pointerActive && p < 0.4) {
      camera.updateMatrixWorld();
      camDir.copy(camera.position).normalize();
      const horizon = R / camR; // a city is on the near side of the planet if it is above this
      const hw = window.innerWidth / 2;
      const hh = window.innerHeight / 2;
      let best = -1;
      let bestD = 30 * 30;
      for (let i = 0; i < cityDirs.length; i++) {
        if (cityDirs[i].dot(camDir) < horizon + 0.02) continue;
        probeV.copy(cityDirs[i]).multiplyScalar(R).project(camera);
        if (probeV.z > 1) continue;
        const dx = (probeV.x - state.mouse.x) * hw;
        const dy = (probeV.y - state.mouse.y) * hh;
        const d = dx * dx + dy * dy;
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      }
      if (best >= 0) state.hover = { name: CITIES[best][0], lat: CITIES[best][1], lon: CITIES[best][2] };
    }

    composer.render();
  }

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    grade.uniforms.uAspect.value = w / h;
  }

  return {
    state,
    update,
    resize,
    loadAssets,
    buildingAvailable: (i) => !!lmInfo[i],
    // for ?debug: where a point of a landmark (metres, city space) lands on screen, after the explosion and the planet's bend
    debugProject: (i, y) => {
      const m = lmInfo[i];
      if (!m || !cityGroupRef) return null;
      const v = new THREE.Vector3(m.x, y, m.z);
      v.y -= (m.x * m.x + m.z * m.z) * bendK;
      cityGroupRef.localToWorld(v);
      const d = v.distanceTo(camera.position);
      v.project(camera);
      return { x: +v.x.toFixed(2), y: +v.y.toFixed(2), z: +v.z.toFixed(4), dist: Math.round(d) };
    },
  };
}
