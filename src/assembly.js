import * as THREE from "three";
import { sampleSurface, LANDMARKS } from "./city.js";
import { CYAN, GOLD } from "./theme.js";

/*
 * The particle lab's idea, on the main page. As the camera breaks through the cloud, a swirl of particles pulls itself
 * into the Kuala Lumpur skyline (the four landmarks from the portfolio, each sampled from its own model), then dissolves
 * into the solid city as that fades in. Particles live in the city's own metre space, so they line up with it exactly.
 */

const vert = /* glsl */ `
  attribute vec3 aB;
  attribute float aSeed;
  attribute float aTint;
  uniform float uMix;
  uniform float uTime;
  uniform float uDpr;
  uniform float uSize;
  uniform float uVis;
  uniform float uCurve;
  varying float vTint;
  varying float vGlow;
  void main() {
    float m = clamp(uMix * 1.7 - aSeed * 0.7, 0.0, 1.0);
    m = m * m * (3.0 - 2.0 * m);
    float w = sin(m * 3.14159265);
    vec3 p = mix(position, aB, m);
    p += w * 90.0 * vec3(sin(aSeed * 40.0 + uTime * 1.6), cos(aSeed * 31.0 + uTime * 1.3), sin(aSeed * 27.0 - uTime * 1.8));
    p += 2.0 * vec3(sin(uTime + aSeed * 60.0), cos(uTime * 1.1 + aSeed * 50.0), sin(uTime * 0.9 + aSeed * 70.0));
    p.y -= dot(p.xz, p.xz) * uCurve; // follow the planet's curve, exactly like the solid city does
    vTint = aTint;
    vGlow = (0.7 + 1.2 * w + 0.4 * aSeed) * uVis;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = min(uSize * uDpr * (1.0 + w * 0.6) * (60.0 / -mv.z), 22.0 * uDpr);
    gl_Position = projectionMatrix * mv;
  }
`;
const frag = /* glsl */ `
  uniform vec3 uCyan;
  uniform vec3 uGold;
  varying float vTint;
  varying float vGlow;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = 1.0 - smoothstep(0.0, 0.5, d);
    gl_FragColor = vec4(mix(uCyan, uGold, vTint) * vGlow * a * a, 1.0);
  }
`;

export function createAssembly({ dpr, lite, curve }) {
  const N = lite ? 12000 : 28000;
  const group = new THREE.Group();
  group.visible = false;
  const material = new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uMix: { value: 0 },
      uTime: { value: 0 },
      uDpr: { value: dpr },
      uSize: { value: lite ? 9 : 8 },
      uVis: { value: 0 },
      uCurve: { value: curve },
      uCyan: { value: CYAN },
      uGold: { value: GOLD },
    },
  });

  // `landmarks`: { klcc, menara, merdeka, exchange } as returned by loadCity (any of the last three may be missing)
  function build(landmarks) {
    const items = Object.entries(landmarks)
      .filter(([, m]) => m)
      .map(([key, m]) => ({ raw: m.raw, ...LANDMARKS[key] }));
    const { pos: B, tint } = sampleSurface(items, N);
    // the swirl they start from: a column of drifting points over the district
    const A = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const r = Math.sqrt(Math.random()) * 900;
      const th = Math.random() * Math.PI * 2;
      A.set([Math.cos(th) * r - 100, 150 + Math.random() * 1100, Math.sin(th) * r - 150], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(A, 3));
    g.setAttribute("aB", new THREE.BufferAttribute(B, 3));
    g.setAttribute("aTint", new THREE.BufferAttribute(tint, 1));
    g.setAttribute("aSeed", new THREE.BufferAttribute(Float32Array.from({ length: N }, Math.random), 1));
    const pts = new THREE.Points(g, material);
    pts.frustumCulled = false;
    group.add(pts);
  }

  function update(time, p) {
    const vis = THREE.MathUtils.smoothstep(p, 0.56, 0.64) * (1 - THREE.MathUtils.smoothstep(p, 0.86, 0.95));
    group.visible = vis > 0.01 && group.children.length > 0;
    if (!group.visible) return;
    material.uniforms.uVis.value = vis;
    material.uniforms.uMix.value = THREE.MathUtils.smoothstep(p, 0.6, 0.82);
    material.uniforms.uTime.value = time;
  }

  return { group, build, update };
}
