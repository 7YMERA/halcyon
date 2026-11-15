import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";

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
    vAlpha = smoothstep(150.0, 12.0, dist) * smoothstep(0.5, 4.0, dist) * twinkle;
    vWarm = aWarm;
    gl_PointSize = min(aSize * uPixelRatio * (90.0 / dist), 40.0 * uPixelRatio);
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

  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 400);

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

  /* ---- Post-processing ---- */
  const target = new THREE.WebGLRenderTarget(window.innerWidth * dpr, window.innerHeight * dpr, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.setPixelRatio(dpr);
  composer.setSize(window.innerWidth, window.innerHeight);
  composer.addPass(new RenderPass(scene, camera));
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
  };
  const mouseSmooth = new THREE.Vector2();
  const look = new THREE.Vector3();
  let roll = 0;
  let fov = 60;

  function update(time, dt) {
    pm.uniforms.uTime.value = time;
    grade.uniforms.uTime.value = time;

    // camera follows the curve, looking a little ahead of itself
    const p = THREE.MathUtils.clamp(state.progress, 0, 0.999);
    curve.getPointAt(p, camera.position);
    look.copy(curve.getTangentAt(p)).multiplyScalar(10).add(camera.position);
    camera.lookAt(look);

    // pointer parallax in camera space (skipped for reduced motion)
    if (!reduced) {
      mouseSmooth.lerp(state.mouse, 1 - Math.pow(0.001, dt));
      camera.translateX(mouseSmooth.x * 1.6);
      camera.translateY(mouseSmooth.y * 1.0);
      camera.rotateY(-mouseSmooth.x * 0.04);
      camera.rotateX(mouseSmooth.y * 0.03);
    }

    // speed makes the lens stretch and the camera bank
    const speed = reduced ? 0 : Math.min(Math.abs(state.velocity), 60);
    const targetFov = 60 + speed * 0.35 + (1 - state.intro) * 38;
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

    composer.render();
  }

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  // Called by main.js with each chapter's real scroll position so every ring
  // is crossed exactly when its chapter is centred.
  function setGates(ts) {
    ts.forEach((t, i) => gates[i] && placeGate(gates[i], Math.min(Math.max(t, 0.02), 0.99)));
  }

  return { state, update, resize, setGates, renderer };
}
