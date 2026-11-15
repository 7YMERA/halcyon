import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { loadCity, createMaterials, SC, AXIS, CITY_BYTES } from "./city.js";
import { loadEarth, buildMasks, createEarth, latLonToVec3, noiseGLSL, EARTH_R, EARTH_BYTES, KL } from "./earth.js";
import { createSky } from "./space.js";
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
      col += (h12(gl_FragCoord.xy + floor(uTime * 24.0) * 17.0) - 0.5) * uGrain;
      col *= 1.0 - uFade;
      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

export function createScene(canvas, { reduced = false } = {}) {
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const portrait = window.innerWidth < window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const R = EARTH_R;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.setClearColor(BG, 1);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 1, 40000);

  const sky = createSky({ renderer, dpr, reduced, small });
  scene.add(sky.group);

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
  setSunAngle(THREE.MathUtils.degToRad(55));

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

  /* ---- Where the city stands: beside our approach line, on the ground at KL ---- */
  const cPos = klN.clone().multiplyScalar(R).addScaledVector(rightV, portrait ? 0 : 85).normalize().multiplyScalar(R);
  const cUp = cPos.clone().normalize();
  const cFwd = fwd.clone().addScaledVector(cUp, -fwd.dot(cUp)).normalize();
  const cRight = new THREE.Vector3().crossVectors(cFwd, cUp).normalize();
  const cityRoot = new THREE.Group();
  cityRoot.position.copy(cPos);
  cityRoot.setRotationFromMatrix(new THREE.Matrix4().makeBasis(cRight, cUp, cFwd.clone().negate()));
  cityRoot.visible = false;
  scene.add(cityRoot);

  // dark ground for the city: a cap of the planet that fades out at its rim so the real surface shows through
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(R + 0.8, 128, 16, 0, Math.PI * 2, 0, 420 / R), // just the city's footprint, so the Peninsula stays visible beyond it
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      uniforms: { uCenter: { value: cPos }, uBg: { value: BG } },
      vertexShader: "varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `
        uniform vec3 uCenter; uniform vec3 uBg; varying vec3 vW;
        void main() {
          float d = distance(vW, uCenter) / 420.;
          gl_FragColor = vec4(uBg * 1.7, 1. - smoothstep(.45, 1., d));
        }`,
    })
  );
  cap.position.set(0, -R, 0);
  cityRoot.add(cap);

  /* ---- Post-processing ---- */
  const target = new THREE.WebGLRenderTarget(window.innerWidth * dpr, window.innerHeight * dpr, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.setPixelRatio(dpr);
  composer.setSize(window.innerWidth, window.innerHeight);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.8, 0.65, 0.2);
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
  };
  const mouseSmooth = new THREE.Vector2();
  const look = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const upV = new THREE.Vector3();
  let roll = 0;
  let fov = 56;

  /* ---- Loading ---- */
  let earth = null;
  let worldMats = null;
  let loaded = false;

  async function loadAssets(base, onProgress) {
    const total = CITY_BYTES + EARTH_BYTES;
    let c = 0;
    let e = 0;
    const report = () => onProgress(Math.min(0.99, (c + e) / total));
    const [city, topo] = await Promise.all([
      loadCity(base, (f) => ((c = f * CITY_BYTES), report())),
      loadEarth(base, (n) => ((e = Math.min(n, EARTH_BYTES)), report())),
    ]);

    earth = createEarth({ masks: buildMasks(topo), sunDir });
    scene.add(earth.group);

    worldMats = createMaterials({
      haze: 0.003,
      curve: SC / (2 * R),
      clear: { x: endPos.x, y: endPos.y, z: endPos.z, r: 60 }, // nothing stands in the camera's way at the end
    });
    const cityGroup = new THREE.Group();
    cityGroup.scale.setScalar(SC);
    cityGroup.rotation.y = AXIS + 0.45; // twin towers seen side-on, skybridge showing
    cityGroup.add(
      new THREE.Mesh(city.klcc.body, worldMats.body),
      new THREE.Mesh(city.klcc.glass, worldMats.glass),
      new THREE.Mesh(city.district, worldMats.district)
    );
    cityRoot.add(cityGroup);
    loaded = true;
    onProgress(1);
  }

  /* ---- Per-frame ---- */
  function update(time, dt) {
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
      look.copy(tangent).multiplyScalar(10).add(camera.position);
      camera.up.copy(upV.copy(camera.position).normalize()); // keep the horizon level relative to the planet
      camera.lookAt(look);
    }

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
    const speed = reduced ? 0 : Math.min(Math.abs(state.velocity), 60);
    const targetFov = 56 + speed * 0.35 + (1 - state.intro) * 40 - THREE.MathUtils.smoothstep(p, 0.88, 1) * 14;
    fov += (targetFov - fov) * (1 - Math.pow(0.0005, dt));
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    const targetRoll = reduced ? 0 : THREE.MathUtils.clamp(-state.velocity * 0.0012, -0.12, 0.12);
    roll += (targetRoll - roll) * (1 - Math.pow(0.002, dt));
    camera.rotateZ(roll);

    const alt = camera.position.length() - R;
    state.altitude = alt;

    // the sun sets between the first and last third of the descent; the planet and its clouds share this vector
    setSunAngle(THREE.MathUtils.degToRad(55 + 75 * THREE.MathUtils.smoothstep(p, 0.08, 0.62)));
    sky.update(time, camera.position);
    if (earth) earth.update(time, camera.position);

    // the city exists only once you are near it, and arrives out of the dark
    // (it is enormous at the planet's scale, so it must not appear until we are below the cloud deck)
    cityRoot.visible = loaded && p > 0.665; // not before it starts to fade in, or it shows as a black silhouette over the Peninsula
    if (worldMats) worldMats.setMix(THREE.MathUtils.smoothstep(p, 0.66, 0.9));

    // the cloud deck sits at 260 above the ground
    const cloud = 1 - THREE.MathUtils.smoothstep(Math.abs(alt - 260), 0, 160);
    grade.uniforms.uCloud.value = reduced ? 0 : cloud;
    grade.uniforms.uSpeed.value = speed;
    grade.uniforms.uTime.value = time;
    grade.uniforms.uFade.value = state.fade;
    grade.uniforms.uAberration.value = reduced ? 0 : 0.0015 + speed * 0.00028;
    bloom.strength = 0.6 + Math.min(speed, 40) * 0.008;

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

  return { state, update, resize, loadAssets, setGates() {}, renderer };
}
