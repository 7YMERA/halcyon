import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { CYAN, GOLD, ICE } from "./theme.js";

/*
 * Three NASA Earth-observing satellites (public-domain models from NASA 3D Resources):
 *   GPM   Global Precipitation Measurement: the hero, hung in front of the planet's limb
 *   TRMM  Tropical Rainfall Measuring Mission: flies past on the way down
 *   AIM   Aeronomy of Ice in the Mesosphere: flies past a little later
 * Each sends a pulsing beam down to a city. The hero is ringed by a constellation of "+" markers and thin lines.
 */

const FILES = {
  gpm: { url: "gpm.glb", bytes: 2257008, size: 34, city: "Kuala Lumpur", gold: true },
  trmm: { url: "trmm.glb", bytes: 195804, size: 30, city: "Kota Kinabalu", gold: true },
  aim: { url: "aim.glb", bytes: 323372, size: 24, city: "London", gold: false },
};
export const satBytes = (lite) => (lite ? FILES.trmm.bytes + FILES.aim.bytes : FILES.gpm.bytes + FILES.trmm.bytes + FILES.aim.bytes);

const HERO_RELEASE = 0.1; // the hero rides along with the camera until here, then the camera dives past it

const beamVert = /* glsl */ `
  attribute float aT;
  attribute float aSeed;
  attribute float aGold;
  varying float vT;
  varying float vSeed;
  varying float vGold;
  void main() {
    vT = aT; vSeed = aSeed; vGold = aGold;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const beamFrag = /* glsl */ `
  uniform float uTime;
  uniform float uVis;
  uniform vec3 uCyan;
  uniform vec3 uGold;
  varying float vT;
  varying float vSeed;
  varying float vGold;
  void main() {
    float head = fract(uTime * 0.22 + vSeed);
    float behind = head - vT;
    float trail = behind > 0.0 ? exp(-behind * 7.0) : 0.0;
    float tq = (vT - head) * 30.0;
    float a = 0.28 + trail * 1.2 + exp(-tq * tq) * 2.4;
    gl_FragColor = vec4(mix(uCyan, uGold, vGold) * a * uVis, 1.0);
  }
`;
const plusVert = /* glsl */ `
  uniform float uDpr;
  void main() {
    gl_PointSize = 17.0 * uDpr;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const plusFrag = /* glsl */ `
  uniform float uVis;
  void main() {
    vec2 c = abs(gl_PointCoord - 0.5);
    float arm = 1.0 - smoothstep(0.0, 0.05, min(c.x, c.y));
    float len = 1.0 - smoothstep(0.34, 0.5, max(c.x, c.y));
    gl_FragColor = vec4(vec3(1.0) * arm * len * uVis, 1.0);
  }
`;

export function createSatellites({ dpr, lite, viewPoint, groundPoint, reduced }) {
  const group = new THREE.Group();
  const sun = new THREE.DirectionalLight(0xffffff, 1.05);
  group.add(sun);

  const sats = []; // { key, holder, hero, p, fixed, beam }
  let beams = null;
  let constellation = null;
  const beamMat = new THREE.ShaderMaterial({
    vertexShader: beamVert,
    fragmentShader: beamFrag,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uVis: { value: 1 }, uCyan: { value: CYAN }, uGold: { value: GOLD } },
  });
  const SEG = 28;
  const tmp = new THREE.Vector3();

  function normalise(gltf, target) {
    const root = gltf.scene;
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const centre = box.getCenter(new THREE.Vector3());
    root.position.sub(centre);
    const holder = new THREE.Group();
    holder.add(root);
    const s = target / Math.max(size.x, size.y, size.z);
    holder.scale.setScalar(s);
    root.traverse((o) => {
      if (o.isMesh) {
        o.frustumCulled = false;
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => (m.envMapIntensity = 0.9));
      }
    });
    return { holder, size: size.multiplyScalar(s) };
  }

  // the "+" markers and thin lines that ring the hero, rotating with it
  function buildConstellation(size) {
    const nodes = [[-0.5, 0.3, 0.2], [0.45, 0.4, -0.3], [0.1, -0.5, 0.35], [0.5, -0.2, 0.1], [-0.3, -0.4, -0.3], [0, 0.5, 0.1], [-0.5, -0.1, -0.2]];
    const pos = new Float32Array(nodes.length * 3);
    nodes.forEach((n, i) => pos.set([n[0] * size.x * 1.15, n[1] * size.y * 1.15, n[2] * size.z * 1.15], i * 3));
    const edges = [[0, 1], [1, 3], [3, 2], [2, 4], [4, 6], [6, 0], [0, 5], [5, 1], [1, 2], [3, 5]];
    const lp = [];
    for (const [a, b] of edges) lp.push(pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2], pos[b * 3], pos[b * 3 + 1], pos[b * 3 + 2]);
    const lg = new THREE.BufferGeometry();
    lg.setAttribute("position", new THREE.Float32BufferAttribute(lp, 3));
    const lineMat = new THREE.LineBasicMaterial({ color: ICE, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
    const pg = new THREE.BufferGeometry();
    pg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const plusMat = new THREE.ShaderMaterial({
      vertexShader: plusVert,
      fragmentShader: plusFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uDpr: { value: dpr }, uVis: { value: 1 } },
    });
    const g = new THREE.Group();
    g.add(new THREE.LineSegments(lg, lineMat), new THREE.Points(pg, plusMat));
    return { g, lineMat, plusMat };
  }

  async function load(base, onBytes) {
    // `base` is the models folder; the Draco decoder lives next to it, not inside it
    const draco = new DRACOLoader().setDecoderPath(`${base.replace(/models\/$/, "")}draco/`);
    const loader = new GLTFLoader().setDRACOLoader(draco);
    const keys = lite ? ["trmm", "aim"] : ["gpm", "trmm", "aim"];
    const got = {};
    const settled = await Promise.allSettled(
      keys.map(
        (k) =>
          new Promise((resolve, reject) =>
            loader.load(
              `${base}${FILES[k].url}`,
              (g) => resolve([k, g]),
              (e) => {
                got[k] = Math.min(e.loaded || 0, FILES[k].bytes);
                onBytes(Object.values(got).reduce((a, b) => a + b, 0));
              },
              reject
            )
          )
      )
    );
    draco.dispose();
    for (const r of settled) {
      if (r.status === "rejected") {
        console.warn("A satellite model failed to load.", r.reason);
        continue;
      }
      const [key, gltf] = r.value;
      const cfg = FILES[key];
      const { holder, size } = normalise(gltf, cfg.size);
      const hero = key === (lite ? "aim" : "gpm");
      const s = { key, holder, hero, size, gold: cfg.gold, city: cfg.city, spin: 0.08 + Math.random() * 0.06 };
      if (hero) {
        s.heroOffset = [8, 2, 66];
        holder.rotation.set(0.5, -0.7, 0.2);
        const c = buildConstellation(size);
        c.g.scale.setScalar(1 / holder.scale.x); // the holder is scaled down to size; the markers are already in scene units
        holder.add(c.g);
        constellation = c;
      } else {
        // a fly-by: a fixed place just ahead of the camera at a chosen moment of the descent
        s.p = key === "trmm" ? 0.2 : 0.34;
        const side = key === "trmm" ? 1 : -1;
        s.fixed = viewPoint(s.p, 18 * side, 3, 150);
        holder.rotation.set(0.3 * side, 0.9, 0.1);
      }
      group.add(holder);
      sats.push(s);
    }

    // one pulsing beam from each satellite down to a city
    const n = sats.length;
    if (n) {
      const pos = new Float32Array(n * SEG * 2 * 3);
      const aT = new Float32Array(n * SEG * 2);
      const aSeed = new Float32Array(n * SEG * 2);
      const aGold = new Float32Array(n * SEG * 2);
      sats.forEach((s, i) => {
        for (let j = 0; j < SEG; j++) {
          const o = (i * SEG + j) * 2;
          aT[o] = j / SEG;
          aT[o + 1] = (j + 1) / SEG;
          aSeed[o] = aSeed[o + 1] = i * 0.31;
          aGold[o] = aGold[o + 1] = s.gold ? 1 : 0;
        }
        s.ground = groundPoint(s.city);
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      g.setAttribute("aT", new THREE.BufferAttribute(aT, 1));
      g.setAttribute("aSeed", new THREE.BufferAttribute(aSeed, 1));
      g.setAttribute("aGold", new THREE.BufferAttribute(aGold, 1));
      beams = new THREE.LineSegments(g, beamMat);
      beams.frustumCulled = false;
      group.add(beams);
    }
    onBytes(satBytes(lite));
  }

  function update(time, dt, p, sunDir) {
    sun.position.copy(sunDir).multiplyScalar(1000);
    beamMat.uniforms.uTime.value = time;
    // the beams and markers only matter while the planet is seen from space
    const vis = 1 - THREE.MathUtils.smoothstep(p, 0.3, 0.55);
    beamMat.uniforms.uVis.value = vis;
    group.visible = vis > 0.01;
    if (!group.visible) return;
    if (constellation) {
      const v = 1 - THREE.MathUtils.smoothstep(p, 0.06, 0.2);
      constellation.g.visible = v > 0.01;
      constellation.plusMat.uniforms.uVis.value = v;
      constellation.lineMat.opacity = 0.55 * v;
    }
    sats.forEach((s) => {
      if (s.hero) {
        // rides along with the camera, then is left behind where it was released
        const o = s.heroOffset;
        s.holder.position.copy(viewPoint(Math.min(p, HERO_RELEASE), window.innerWidth < window.innerHeight ? 0 : o[0], o[1], o[2]));
      } else s.holder.position.copy(s.fixed);
      if (!reduced) s.holder.rotation.y += dt * s.spin;
    });
    if (beams) {
      const arr = beams.geometry.attributes.position.array;
      sats.forEach((s, i) => {
        for (let j = 0; j < SEG; j++) {
          const o = (i * SEG + j) * 6;
          tmp.lerpVectors(s.holder.position, s.ground, j / SEG);
          arr[o] = tmp.x; arr[o + 1] = tmp.y; arr[o + 2] = tmp.z;
          tmp.lerpVectors(s.holder.position, s.ground, (j + 1) / SEG);
          arr[o + 3] = tmp.x; arr[o + 4] = tmp.y; arr[o + 5] = tmp.z;
        }
      });
      beams.geometry.attributes.position.needsUpdate = true;
    }
  }

  return { group, load, update };
}
