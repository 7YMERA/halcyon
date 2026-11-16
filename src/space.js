import * as THREE from "three";
import { noiseGLSL } from "./earth.js";
import { BG, GOLD, ICE, CRIMSON, COBALT } from "./theme.js";

/* A nebula and a field of stars, both kept centred on the camera so they never show parallax. */

// The nebula never changes, so it is painted once into an equirectangular texture at load and only sampled afterwards.
const bakeFrag = /* glsl */ `
  uniform vec3 uBg;
  uniform vec3 uCobalt;
  uniform vec3 uCrimson;
  varying vec2 vUv;
  ${noiseGLSL}
  void main() {
    float lon = (vUv.x - .5) * 6.2831853;
    float lat = (vUv.y - .5) * 3.1415927;
    vec3 d = vec3(cos(lat) * sin(lon), sin(lat), cos(lat) * cos(lon));
    float bq = dot(d, normalize(vec3(.35, .8, .45))) / .34;
    float band = exp(-bq * bq);
    float c1 = fbm3(d * 3.2);
    float c2 = fbm3(d * 7.5 + 4.);
    float neb = band * smoothstep(.35, .85, c1 * .7 + c2 * .5);
    vec3 tint = mix(uCobalt, uCrimson, smoothstep(.3, .8, fbm3(d * 2.1 + 9.)));
    gl_FragColor = vec4(uBg + tint * neb * .42 + uCobalt * band * .05, 1.);
  }
`;
const nebulaFrag = /* glsl */ `
  uniform sampler2D uTex;
  varying vec3 vDir;
  void main() {
    vec3 d = normalize(vDir);
    gl_FragColor = vec4(texture2D(uTex, vec2(atan(d.x, d.z) / 6.2831853 + .5, asin(clamp(d.y, -1., 1.)) / 3.1415927 + .5)).rgb, 1.);
  }
`;

function bakeNebula(renderer) {
  const rt = new THREE.WebGLRenderTarget(2048, 1024, { type: THREE.HalfFloatType });
  rt.texture.wrapS = THREE.RepeatWrapping;
  const quadScene = new THREE.Scene();
  quadScene.add(
    new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",
        fragmentShader: bakeFrag,
        uniforms: { uBg: { value: BG }, uCobalt: { value: COBALT }, uCrimson: { value: CRIMSON } },
        depthTest: false,
      })
    )
  );
  const prev = renderer.getRenderTarget();
  renderer.setRenderTarget(rt);
  renderer.render(quadScene, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1));
  renderer.setRenderTarget(prev);
  return rt.texture;
}

const starVert = /* glsl */ `
  uniform float uTime;
  uniform float uDpr;
  uniform float uMotion;
  attribute float aSeed;
  attribute float aSize;
  attribute float aWarm;
  varying float vA;
  varying float vWarm;
  void main() {
    vA = .9 + .1 * sin(uTime * 1.3 * uMotion + aSeed * 100.); // a calm shimmer: anything stronger reads as flicker
    vWarm = aWarm;
    gl_PointSize = aSize * uDpr;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;
const starFrag = /* glsl */ `
  uniform vec3 uIce;
  uniform vec3 uGold;
  varying float vA;
  varying float vWarm;
  void main() {
    float d = length(gl_PointCoord - .5);
    float a = 1. - smoothstep(0., .5, d);
    gl_FragColor = vec4(mix(uIce, uGold, vWarm), a * a * vA);
  }
`;

export function createSky({ renderer, dpr, reduced, small }) {
  const group = new THREE.Group();

  const nebula = new THREE.Mesh(
    new THREE.SphereGeometry(20000, 48, 24),
    new THREE.ShaderMaterial({
      vertexShader: "varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: nebulaFrag,
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { uTex: { value: bakeNebula(renderer) } },
    })
  );
  nebula.renderOrder = -10;
  group.add(nebula);

  // stars, thicker along the nebula's band
  const N = small ? 2600 : 5500;
  const pos = new Float32Array(N * 3);
  const seed = new Float32Array(N);
  const size = new Float32Array(N);
  const warm = new Float32Array(N);
  const bandN = new THREE.Vector3(0.35, 0.8, 0.45).normalize();
  const v = new THREE.Vector3();
  for (let i = 0; i < N; ) {
    v.set(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1);
    if (v.lengthSq() > 1 || v.lengthSq() < 0.01) continue;
    v.normalize();
    const band = Math.exp(-Math.pow(v.dot(bandN) / 0.34, 2));
    if (Math.random() > 0.35 + 0.65 * band) continue;
    pos.set([v.x * 15000, v.y * 15000, v.z * 15000], i * 3);
    seed[i] = Math.random();
    size[i] = 1.6 + Math.pow(Math.random(), 4) * 3.2; // never under a pixel and a half: smaller points blink on and off as the camera moves
    warm[i] = Math.random() < 0.1 ? 1 : 0;
    i++;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  g.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  g.setAttribute("aWarm", new THREE.BufferAttribute(warm, 1));
  const mat = new THREE.ShaderMaterial({
    vertexShader: starVert,
    fragmentShader: starFrag,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uDpr: { value: dpr }, uMotion: { value: reduced ? 0 : 1 }, uIce: { value: ICE }, uGold: { value: GOLD } },
  });
  const stars = new THREE.Points(g, mat);
  stars.frustumCulled = false;
  group.add(stars);

  /* ------------------------------------------------------------------ */
  /* Comets: shooting stars that arc across the sky every 5–14 seconds.  */
  /* Each is a Line of TRAIL_N points; the head moves along the sphere   */
  /* surface, the tail follows, alpha fades head→bright, tail→zero.      */
  /* Concept from aimirah.me starfield study.                             */
  /* ------------------------------------------------------------------ */
  const COMET_R = 13500;
  const MAX_COMETS = 3;
  const TRAIL_N = 22;

  const cometVert = /* glsl */ `
    attribute float aA;
    varying float vA;
    void main() {
      vA = aA;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;
  const cometFrag = /* glsl */ `
    uniform float uVis;
    varying float vA;
    void main() {
      gl_FragColor = vec4(vec3(0.84, 0.92, 1.0) * vA * uVis, 1.0);
    }
  `;

  const cometPool = [];
  let cometClock = 4 + Math.random() * 6; // seconds until first comet
  let _prevTime = -1;
  const _cv = new THREE.Vector3(); // scratch

  function mkComet() {
    // random point on the sky sphere
    const phi = Math.acos(2 * Math.random() - 1);
    const theta = Math.random() * Math.PI * 2;
    const px = Math.sin(phi) * Math.cos(theta);
    const py = Math.sin(phi) * Math.sin(theta);
    const pz = Math.cos(phi);
    const startPos = new THREE.Vector3(px, py, pz).multiplyScalar(COMET_R);

    // random tangent direction on the sphere at that point
    const norm = startPos.clone().normalize();
    const arb = Math.abs(norm.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    const dir = new THREE.Vector3().crossVectors(norm, arb).normalize();
    // rotate tangent randomly around the normal for variety
    const rot = Math.random() * Math.PI * 2;
    const tan2 = new THREE.Vector3().crossVectors(norm, dir).normalize();
    dir.multiplyScalar(Math.cos(rot)).addScaledVector(tan2, Math.sin(rot)).normalize();

    // allocate geometry
    const positions = new Float32Array(TRAIL_N * 3);
    const alphas = new Float32Array(TRAIL_N);
    for (let i = 0; i < TRAIL_N; i++) {
      positions[i * 3] = startPos.x;
      positions[i * 3 + 1] = startPos.y;
      positions[i * 3 + 2] = startPos.z;
      alphas[i] = 0;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aA", new THREE.BufferAttribute(alphas, 1));
    const cMat = new THREE.ShaderMaterial({
      vertexShader: cometVert,
      fragmentShader: cometFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uVis: { value: 1 } },
    });
    const line = new THREE.Line(geo, cMat);
    line.frustumCulled = false;
    group.add(line);

    return {
      pos: startPos.clone(),
      dir,
      speed: 380 + Math.random() * 420, // world units per second
      trail: Array.from({ length: TRAIL_N }, () => startPos.clone()),
      life: 0,
      maxLife: 2.2 + Math.random() * 2.2,
      geo,
      mat: cMat,
      line,
    };
  }

  function updateComets(dt, skyVis) {
    if (reduced || dt <= 0) return;
    cometClock -= dt;
    if (cometClock <= 0 && cometPool.length < MAX_COMETS && skyVis > 0.05) {
      cometPool.push(mkComet());
      cometClock = 5 + Math.random() * 9;
    }
    for (let ci = cometPool.length - 1; ci >= 0; ci--) {
      const c = cometPool[ci];
      c.life += dt;
      const t = c.life / c.maxLife;
      if (t >= 1) {
        group.remove(c.line);
        c.geo.dispose();
        c.mat.dispose();
        cometPool.splice(ci, 1);
        continue;
      }
      // fade in over first 15% of life, out over last 20%
      const fade = Math.min(1, t / 0.15) * Math.min(1, (1 - t) / 0.20);
      c.mat.uniforms.uVis.value = fade * skyVis;

      // move head along sphere surface
      c.pos.addScaledVector(c.dir, c.speed * dt);
      c.pos.normalize().multiplyScalar(COMET_R);
      // re-tangentize direction so the comet follows a great circle
      _cv.copy(c.pos).normalize();
      c.dir.sub(_cv.multiplyScalar(c.dir.dot(_cv))).normalize();

      // shift trail ring-buffer style: newest point at index 0
      for (let i = TRAIL_N - 1; i > 0; i--) c.trail[i].copy(c.trail[i - 1]);
      c.trail[0].copy(c.pos);

      // write to geometry buffers
      const pa = c.geo.attributes.position.array;
      const aa = c.geo.attributes.aA.array;
      for (let i = 0; i < TRAIL_N; i++) {
        pa[i * 3] = c.trail[i].x;
        pa[i * 3 + 1] = c.trail[i].y;
        pa[i * 3 + 2] = c.trail[i].z;
        aa[i] = Math.max(0, 1 - i / (TRAIL_N - 1));
      }
      c.geo.attributes.position.needsUpdate = true;
      c.geo.attributes.aA.needsUpdate = true;
    }
  }

  return {
    group,
    update(time, camPos, skyVis = 1) {
      const dt = _prevTime < 0 ? 0 : Math.min(time - _prevTime, 0.05);
      _prevTime = time;
      mat.uniforms.uTime.value = time;
      group.position.copy(camPos);
      if (skyVis > 0.01) updateComets(dt, skyVis);
    },
  };
}
