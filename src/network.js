import * as THREE from "three";
import { CITIES, MALAYSIAN_CITIES, latLonToVec3 } from "./earth.js";
import { CYAN, GOLD, ICE } from "./theme.js";

/*
 * The part of the planet you cannot see by daylight: routes between the world's cities as glowing arcs with
 * pulses running along them (Malaysia's links in gold, everyone else's in cyan), plus a few orbital rings
 * with satellites. All of it fades out as the descent begins.
 */

const idx = Object.fromEntries(CITIES.map((c, i) => [c[0], i]));
const PAIRS = [
  ["Kuala Lumpur", "London"],
  ["Kuala Lumpur", "Tokyo"],
  ["Kuala Lumpur", "Sydney"],
  ["Kuala Lumpur", "Dubai"],
  ["Kuala Lumpur", "Mumbai"],
  ["Kuala Lumpur", "Shanghai"],
  ["Singapore", "San Francisco"],
  ["Tokyo", "San Francisco"],
  ["London", "New York"],
  ["New York", "São Paulo"],
  ["London", "Lagos"],
  ["Dubai", "Nairobi"],
  ["Beijing", "Moscow"],
  ["Sydney", "Tokyo"],
  ["Mumbai", "London"],
  ["Johannesburg", "São Paulo"],
  ["Paris", "Cairo"],
  ["New York", "Mexico City"],
  ["Hong Kong", "Seoul"],
  ["Istanbul", "Delhi"],
];
const SEGS = 64;

const arcVert = /* glsl */ `
  attribute float aT;
  attribute float aSeed;
  attribute float aGold;
  varying float vT;
  varying float vSeed;
  varying float vGold;
  void main() {
    vT = aT;
    vSeed = aSeed;
    vGold = aGold;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const arcFrag = /* glsl */ `
  uniform float uTime;
  uniform float uVis;
  uniform vec3 uCyan;
  uniform vec3 uGold;
  varying float vT;
  varying float vSeed;
  varying float vGold;
  void main() {
    float head = fract(uTime * 0.09 + vSeed);
    float behind = head - vT;
    float trail = behind > 0.0 ? exp(-behind * 9.0) : 0.0;
    float tq = (vT - head) * 40.0;
    float tip = exp(-tq * tq);
    float a = 0.20 + trail * 1.1 + tip * 2.2;
    gl_FragColor = vec4(mix(uCyan, uGold, vGold) * a * uVis, 1.0);
  }
`;
const satVert = /* glsl */ `
  uniform float uDpr;
  void main() {
    gl_PointSize = 6.0 * uDpr;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const satFrag = /* glsl */ `
  uniform vec3 uIce;
  uniform float uVis;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = 1.0 - smoothstep(0.1, 0.5, d);
    gl_FragColor = vec4(uIce * 2.4 * a * uVis, 1.0);
  }
`;

export function createNetwork({ R, dpr, reduced }) {
  const group = new THREE.Group();

  /* ---- arcs: great-circle routes, lifted off the surface in proportion to their length ---- */
  const pos = new Float32Array(PAIRS.length * SEGS * 2 * 3);
  const aT = new Float32Array(PAIRS.length * SEGS * 2);
  const aSeed = new Float32Array(PAIRS.length * SEGS * 2);
  const aGold = new Float32Array(PAIRS.length * SEGS * 2);
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const p = new THREE.Vector3();
  const prev = new THREE.Vector3();
  let k = 0;
  let v = 0;
  PAIRS.forEach(([from, to], n) => {
    const ia = idx[from];
    const ib = idx[to];
    a.copy(latLonToVec3(CITIES[ia][1], CITIES[ia][2]));
    b.copy(latLonToVec3(CITIES[ib][1], CITIES[ib][2]));
    const ang = a.angleTo(b);
    const h = R * (0.025 + 0.1 * (ang / Math.PI));
    const gold = ia < MALAYSIAN_CITIES || ib < MALAYSIAN_CITIES ? 1 : 0;
    const seed = (n * 0.37) % 1;
    for (let i = 0; i <= SEGS; i++) {
      const t = i / SEGS;
      p.copy(a)
        .multiplyScalar(Math.sin((1 - t) * ang) / Math.sin(ang))
        .addScaledVector(b, Math.sin(t * ang) / Math.sin(ang))
        .normalize()
        .multiplyScalar(R + 8 + Math.sin(Math.PI * t) * h); // clear of the planet's surface, so the lines never z-fight it
      if (i > 0) {
        for (const [q, tt] of [[prev, (i - 1) / SEGS], [p, t]]) {
          pos[k++] = q.x;
          pos[k++] = q.y;
          pos[k++] = q.z;
          aT[v] = tt;
          aSeed[v] = seed;
          aGold[v] = gold;
          v++;
        }
      }
      prev.copy(p);
    }
  });
  const ag = new THREE.BufferGeometry();
  ag.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  ag.setAttribute("aT", new THREE.BufferAttribute(aT, 1));
  ag.setAttribute("aSeed", new THREE.BufferAttribute(aSeed, 1));
  ag.setAttribute("aGold", new THREE.BufferAttribute(aGold, 1));
  const arcMat = new THREE.ShaderMaterial({
    vertexShader: arcVert,
    fragmentShader: arcFrag,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uVis: { value: 1 }, uCyan: { value: CYAN }, uGold: { value: GOLD } },
  });
  const arcs = new THREE.LineSegments(ag, arcMat);
  arcs.frustumCulled = false;
  group.add(arcs);

  /* ---- orbital rings, each carrying a few satellites ---- */
  const satMat = new THREE.ShaderMaterial({
    vertexShader: satVert,
    fragmentShader: satFrag,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uDpr: { value: dpr }, uIce: { value: ICE }, uVis: { value: 1 } },
  });
  const ringMat = new THREE.LineBasicMaterial({ color: CYAN, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false });
  const rings = [
    { radius: R + 190, tilt: 0.9, yaw: 0.3, sats: 6, speed: 0.05 },
    { radius: R + 330, tilt: -0.55, yaw: 1.7, sats: 8, speed: -0.035 },
  ].map((cfg) => {
    const g = new THREE.Group();
    g.rotation.set(cfg.tilt, cfg.yaw, 0);
    const pts = [];
    for (let i = 0; i < 180; i++) {
      const th = (i / 180) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(th) * cfg.radius, 0, Math.sin(th) * cfg.radius));
    }
    g.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), ringMat));
    const sg = new THREE.BufferGeometry();
    sg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(cfg.sats * 3), 3));
    const sats = new THREE.Points(sg, satMat);
    sats.frustumCulled = false;
    g.add(sats);
    group.add(g);
    return { ...cfg, sg };
  });

  return {
    group,
    update(time, progress) {
      const vis = 1 - THREE.MathUtils.smoothstep(progress, 0.28, 0.55);
      group.visible = vis > 0.01;
      arcMat.uniforms.uTime.value = time;
      arcMat.uniforms.uVis.value = vis;
      satMat.uniforms.uVis.value = vis;
      ringMat.opacity = 0.22 * vis;
      if (!group.visible) return;
      for (const r of rings) {
        const arr = r.sg.attributes.position.array;
        for (let i = 0; i < r.sats; i++) {
          const th = (i / r.sats) * Math.PI * 2 + (reduced ? 0 : time * r.speed);
          arr[i * 3] = Math.cos(th) * r.radius;
          arr[i * 3 + 1] = 0;
          arr[i * 3 + 2] = Math.sin(th) * r.radius;
        }
        r.sg.attributes.position.needsUpdate = true;
      }
    },
  };
}
