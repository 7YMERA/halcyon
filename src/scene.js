import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { loadCity, createMaterials, SC, AXIS, WORLD_H, TOWER_CENTRE } from "./city.js";

const BG = 0x05060a;
const AMBER = new THREE.Color(0xffb454);
const ICE = new THREE.Color(0xcfe3ff);

/* ------------------------------------------------------------------ */
/* Particle shaders: soft discs that twinkle and fade with distance.   */
/* ------------------------------------------------------------------ */
const particleVert = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uMotion;
  uniform float uFar;
  uniform float uScale;
  attribute float aSeed;
  attribute float aSize;
  attribute float aWarm;
  varying float vAlpha;
  varying float vWarm;
  void main() {
    vec3 p = position;
    p.x += sin(uTime * 0.25 * uMotion + aSeed * 40.0) * 0.6;
    p.y += cos(uTime * 0.2 * uMotion + aSeed * 31.0) * 0.6;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    float dist = -mv.z;
    float twinkle = 0.65 + 0.35 * sin(uTime * 1.4 * uMotion + aSeed * 100.0);
    vAlpha = smoothstep(uFar, 12.0, dist) * smoothstep(0.5, 4.0, dist) * twinkle;
    vWarm = aWarm;
    gl_PointSize = min(aSize * uPixelRatio * (90.0 * uScale / dist), 40.0 * uPixelRatio);
    gl_Position = projectionMatrix * mv;
  }
`;
const particleFrag = /* glsl */ `
  uniform vec3 uIce;
  uniform vec3 uAmber;
  varying float vAlpha;
  varying float vWarm;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    a *= a;
    vec3 col = mix(uIce, uAmber, vWarm);
    gl_FragColor = vec4(col, a * vAlpha);
  }
`;

/* ------------------------------------------------------------------ */
/* Final grade: chromatic fringing (scales with scroll speed), vignette, grain. */
/* ------------------------------------------------------------------ */
const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uAberration: { value: 0 },
    uGrain: { value: 0.022 },
    uFade: { value: 0 },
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
    varying vec2 vUv;
    // Hoskins hash: no visible banding, unlike the sin() one-liner
    float hash(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }
    void main() {
      vec2 c = vUv - 0.5;
      float d = dot(c, c);
      vec2 off = c * uAberration * (0.3 + d * 3.0);
      vec3 col;
      col.r = texture2D(tDiffuse, vUv + off).r;
      col.g = texture2D(tDiffuse, vUv).g;
      col.b = texture2D(tDiffuse, vUv - off).b;
      col *= 1.0 - d * 1.15;
      col += (hash(gl_FragCoord.xy + floor(uTime * 24.0) * 17.0) - 0.5) * uGrain;
      col *= 1.0 - uFade;
      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

export function createScene(canvas, { reduced = false } = {}) {
  const isSmall = Math.min(window.innerWidth, window.innerHeight) < 700;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.setClearColor(BG, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(BG, 0.011);

  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1800);

  /* ---- The flight path: a lazy S-curve into the dark ---- */
  const pts = [];
  const N = 11;
  for (let i = 0; i <= N; i++) {
    pts.push(new THREE.Vector3(Math.sin(i * 0.95) * 16, Math.cos(i * 0.72) * 9, -i * 48));
  }
  const curve = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.5);

  /* ---- Particles scattered in a tube around the path ---- */
  const COUNT = isSmall ? 2600 : 6500;
  const pos = new Float32Array(COUNT * 3);
  const seed = new Float32Array(COUNT);
  const size = new Float32Array(COUNT);
  const warm = new Float32Array(COUNT);
  const tmp = new THREE.Vector3();
  for (let i = 0; i < COUNT; i++) {
    const t = Math.random();
    curve.getPointAt(t, tmp);
    const r = 5 + Math.pow(Math.random(), 0.7) * 48;
    const th = Math.random() * Math.PI * 2;
    pos[i * 3] = tmp.x + Math.cos(th) * r;
    pos[i * 3 + 1] = tmp.y + Math.sin(th) * r * 0.7;
    pos[i * 3 + 2] = tmp.z + (Math.random() - 0.5) * 30;
    seed[i] = Math.random();
    size[i] = 0.6 + Math.pow(Math.random(), 3) * 3.2;
    warm[i] = Math.random() < 0.08 ? 1 : 0;
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  pg.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  pg.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  pg.setAttribute("aWarm", new THREE.BufferAttribute(warm, 1));
  const pm = new THREE.ShaderMaterial({
    vertexShader: particleVert,
    fragmentShader: particleFrag,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: dpr },
      uMotion: { value: reduced ? 0 : 1 },
      uFar: { value: 150 },
      uScale: { value: 1 },
      uIce: { value: ICE },
      uAmber: { value: AMBER },
    },
  });
  const points = new THREE.Points(pg, pm);
  points.frustumCulled = false;
  scene.add(points);

  /* ---- Gates: glowing rings the camera flies through, one per chapter ---- */
  const gates = [];
  const gateT = [0.25, 0.5, 0.75, 0.98];
  const placeGate = (ring, t) => {
    const p = curve.getPointAt(t);
    ring.position.copy(p);
    ring.lookAt(p.clone().add(curve.getTangentAt(t)));
  };
  gateT.forEach((t, i) => {
    const geo = new THREE.TorusGeometry(7 + i * 0.6, 0.045, 12, 160);
    const mat = new THREE.MeshBasicMaterial({ color: i % 2 ? ICE : AMBER, toneMapped: false });
    mat.color.multiplyScalar(2.4); // push past 1.0 so bloom picks it up
    const ring = new THREE.Mesh(geo, mat);
    placeGate(ring, t);
    scene.add(ring);
    gates.push(ring);
  });

  /* ---- Kuala Lumpur: a showpiece for the loader, and the finale at the end of the path ---- */
  const loaderScene = new THREE.Scene();
  const loaderCamera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 1, 2500);
  const showY = WORLD_H * 0.47;
  const showTarget = new THREE.Vector3(TOWER_CENTRE[0] * SC, showY, TOWER_CENTRE[1] * SC);

  // a dust cloud around the towers, and a ring they stand in
  const DUST = 1100;
  const dpos = new Float32Array(DUST * 3);
  const dseed = new Float32Array(DUST);
  const dsize = new Float32Array(DUST);
  const dwarm = new Float32Array(DUST);
  for (let i = 0; i < DUST; i++) {
    const r = 90 + Math.pow(Math.random(), 0.6) * 520;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    dpos[i * 3] = showTarget.x + r * Math.sin(ph) * Math.cos(th);
    dpos[i * 3 + 1] = showTarget.y + r * Math.cos(ph) * 0.55;
    dpos[i * 3 + 2] = showTarget.z + r * Math.sin(ph) * Math.sin(th);
    dseed[i] = Math.random();
    dsize[i] = 0.8 + Math.pow(Math.random(), 3) * 3;
    dwarm[i] = Math.random() < 0.1 ? 1 : 0;
  }
  const dg = new THREE.BufferGeometry();
  dg.setAttribute("position", new THREE.BufferAttribute(dpos, 3));
  dg.setAttribute("aSeed", new THREE.BufferAttribute(dseed, 1));
  dg.setAttribute("aSize", new THREE.BufferAttribute(dsize, 1));
  dg.setAttribute("aWarm", new THREE.BufferAttribute(dwarm, 1));
  const dm = pm.clone();
  dm.uniforms.uFar.value = 1100;
  dm.uniforms.uScale.value = 4.5;
  const dust = new THREE.Points(dg, dm);
  dust.frustumCulled = false;
  loaderScene.add(dust);

  const baseRing = new THREE.Mesh(
    new THREE.TorusGeometry(58, 0.3, 8, 200),
    new THREE.MeshBasicMaterial({ color: AMBER.clone().multiplyScalar(2.2), toneMapped: false })
  );
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.set(showTarget.x, 0.3, showTarget.z);
  loaderScene.add(baseRing);

  // where the finale stands: ahead of the last stretch of the path, off to the right so the copy keeps the left
  const endPoint = curve.getPointAt(1);
  const endTan = curve.getTangentAt(1);
  const fwd = new THREE.Vector3(endTan.x, 0, endTan.z).normalize();
  const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
  const cityGroup = new THREE.Group();
  const portrait = window.innerWidth < window.innerHeight; // narrow screens centre the skyline and put the copy above it
  cityGroup.position.copy(endPoint).addScaledVector(fwd, 380).addScaledVector(right, portrait ? 0 : 85);
  cityGroup.position.y = endPoint.y - WORLD_H * 0.58;
  cityGroup.rotation.y = AXIS - Math.atan2(fwd.z, fwd.x) - Math.PI / 2 + 0.45; // twin towers seen side-on, skybridge showing
  cityGroup.scale.setScalar(SC);
  cityGroup.visible = false;
  scene.add(cityGroup);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(900, 64), new THREE.MeshBasicMaterial({ color: 0x090c13 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(cityGroup.position.x, cityGroup.position.y - 0.4, cityGroup.position.z);
  ground.visible = false;
  scene.add(ground);

  let mode = "loader";
  let loaded = false;
  let loaderMats = null;
  let worldMats = null;
  let loadReveal = 0;
  let loadRevealSmooth = 0;

  async function loadAssets(base, onProgress) {
    const { klcc, district } = await loadCity(base, onProgress);
    loaderMats = createMaterials({ haze: 0.0016, reveal: 0 });
    const show = new THREE.Group();
    show.scale.setScalar(SC);
    show.add(new THREE.Mesh(klcc.body, loaderMats.body), new THREE.Mesh(klcc.glass, loaderMats.glass));
    loaderScene.add(show);

    worldMats = createMaterials({ haze: 0.003, clear: { x: endPoint.x, z: endPoint.z, r: 60 } });
    cityGroup.add(
      new THREE.Mesh(klcc.body, worldMats.body),
      new THREE.Mesh(klcc.glass, worldMats.glass),
      new THREE.Mesh(district, worldMats.district)
    );
    loaded = true;
  }

  /* ---- Post-processing ---- */
  const target = new THREE.WebGLRenderTarget(window.innerWidth * dpr, window.innerHeight * dpr, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.setPixelRatio(dpr);
  composer.setSize(window.innerWidth, window.innerHeight);
  const renderPass = new RenderPass(loaderScene, loaderCamera);
  composer.addPass(renderPass);
  const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.85, 0.65, 0.12);
  composer.addPass(bloom);
  const grade = new ShaderPass(GradeShader);
  grade.uniforms.uGrain.value = reduced ? 0 : 0.022;
  composer.addPass(grade);
  composer.addPass(new OutputPass());

  /* ---- State driven from main.js ---- */
  const state = {
    progress: 0, // 0..1 along the path (already smoothed by caller)
    velocity: 0, // scroll velocity, signed
    mouse: new THREE.Vector2(),
    intro: 0, // 0..1 entrance animation
    fade: 0, // 0..1 dip to black, used to cut from the loader to the journey
  };
  const mouseSmooth = new THREE.Vector2();
  const look = new THREE.Vector3();
  let roll = 0;
  let fov = 60;

  function update(time, dt) {
    pm.uniforms.uTime.value = time;
    dm.uniforms.uTime.value = time;
    grade.uniforms.uTime.value = time;
    grade.uniforms.uFade.value = state.fade;
    if (!reduced) mouseSmooth.lerp(state.mouse, 1 - Math.pow(0.001, dt));

    if (mode === "loader") {
      // the towers rise out of the dark as the model streams in
      loadRevealSmooth += (loadReveal - loadRevealSmooth) * (1 - Math.pow(0.002, dt));
      if (loaderMats) loaderMats.setReveal(loadReveal >= 1 && loadRevealSmooth > 0.998 ? 1e4 : loadRevealSmooth * 475);
      const theta = 0.75 + (reduced ? 0.3 : time * 0.09) + mouseSmooth.x * 0.35;
      const R = 400 - loadRevealSmooth * 25;
      loaderCamera.position.set(
        showTarget.x + Math.sin(theta) * R,
        28 + loadRevealSmooth * 40 + mouseSmooth.y * 12,
        showTarget.z + Math.cos(theta) * R
      );
      loaderCamera.lookAt(showTarget);
      renderPass.scene = loaderScene;
      renderPass.camera = loaderCamera;
      grade.uniforms.uAberration.value = 0.0012;
      bloom.strength = 0.85;
      composer.render();
      return;
    }

    // camera follows the curve, looking a little ahead of itself
    const p = THREE.MathUtils.clamp(state.progress, 0, 0.999);
    curve.getPointAt(p, camera.position);
    look.copy(curve.getTangentAt(p)).multiplyScalar(10).add(camera.position);
    camera.lookAt(look);

    // pointer parallax in camera space (skipped for reduced motion)
    if (!reduced) {
      camera.translateX(mouseSmooth.x * 1.6);
      camera.translateY(mouseSmooth.y * 1.0);
      camera.rotateY(-mouseSmooth.x * 0.04);
      camera.rotateX(mouseSmooth.y * 0.03);
    }

    // speed makes the lens stretch and the camera bank; the lens tightens as the skyline arrives
    const speed = reduced ? 0 : Math.min(Math.abs(state.velocity), 60);
    const targetFov = 60 + speed * 0.35 + (1 - state.intro) * 38 - THREE.MathUtils.smoothstep(p, 0.88, 1) * 16;
    fov += (targetFov - fov) * (1 - Math.pow(0.0005, dt));
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    const targetRoll = reduced ? 0 : THREE.MathUtils.clamp(-state.velocity * 0.0012, -0.12, 0.12);
    roll += (targetRoll - roll) * (1 - Math.pow(0.002, dt));
    camera.rotateZ(roll);

    grade.uniforms.uAberration.value = reduced ? 0 : 0.0015 + speed * 0.00028;
    bloom.strength = 0.75 + Math.min(speed, 40) * 0.008;

    if (!reduced) {
      for (let i = 0; i < gates.length; i++) gates[i].rotation.z += dt * 0.08 * (i % 2 ? -1 : 1);
    }

    // the city only exists once you're near it, and arrives out of the dark
    const showCity = loaded && p > 0.38;
    cityGroup.visible = showCity;
    ground.visible = showCity;
    if (worldMats) worldMats.setMix(THREE.MathUtils.smoothstep(p, 0.5, 0.95));

    renderPass.scene = scene;
    renderPass.camera = camera;
    composer.render();
  }

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    loaderCamera.aspect = w / h;
    loaderCamera.updateProjectionMatrix();
  }

  // Called by main.js with each chapter's real scroll position so every ring
  // is crossed exactly when its chapter is centred.
  function setGates(ts) {
    ts.forEach((t, i) => gates[i] && placeGate(gates[i], Math.min(Math.max(t, 0.02), 0.99)));
  }

  return {
    state,
    update,
    resize,
    setGates,
    renderer,
    loadAssets,
    setLoadReveal: (v) => (loadReveal = v),
    setMode: (m) => (mode = m),
  };
}
