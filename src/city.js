import * as THREE from "three";
import { BG, GOLD as AMBER, ICE } from "./theme.js";

/*
 * Kuala Lumpur, from the 7YMERA skyline repo:
 *   klcc.json          the Petronas Twin Towers (SketchUp export, body + glass meshes)
 *   klcc_district.json one mesh of KLCC and its surroundings (quantized Int16 positions)
 * Both live in one metre-based space, so they line up when placed at the same origin.
 */

export const TOWER_H = 444.138; // metres
export const WORLD_H = 150; // how tall the towers stand in the scene, in world units
export const SC = WORLD_H / TOWER_H; // world units per metre
// Twin tower axis in the model's x,z plane, used to frame the finale side-on
export const AXIS = Math.atan2(-39.19 - 21.37, 29.0 + 35.14);
export const TOWER_CENTRE = [-3, -9]; // metres, midpoint between the two towers

// Byte sizes of the raw JSON, used for an honest progress figure
// (the stream reports decoded bytes, so the content-length header would disagree behind gzip)
const EXPECT = { klcc: 527495, district: 1589977 };
export const CITY_BYTES = EXPECT.klcc + EXPECT.district;

// The district has its own blocky towers; this circle (x, z, radius in metres) is cut out to make room for the detailed model.
const KLCC_PLOT = [[42.1, 42.8, 151.5]];

const b64 = (str, Type) => {
  const bin = atob(str);
  const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return new Type(u.buffer);
};

export async function fetchJSON(url, onBytes) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  if (!res.body) {
    const j = await res.json();
    onBytes(Infinity);
    return j;
  }
  const reader = res.body.getReader();
  const chunks = [];
  let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    n += value.length;
    onBytes(n);
  }
  const all = new Uint8Array(n);
  let o = 0;
  for (const c of chunks) {
    all.set(c, o);
    o += c.length;
  }
  return JSON.parse(new TextDecoder().decode(all));
}

/** Drop the buildings standing on the given circles (port of the skyline repo's clearPlots). */
function clearPlots(pos, ix, circ) {
  const nV = pos.length / 3;
  const nT = ix.length / 3;
  const par = new Int32Array(nV);
  for (let k = 0; k < nV; k++) par[k] = k;
  const f = (a) => {
    while (par[a] !== a) {
      par[a] = par[par[a]];
      a = par[a];
    }
    return a;
  };
  for (let t = 0; t < nT; t++) {
    const a = f(ix[t * 3]);
    const k = f(ix[t * 3 + 1]);
    if (k !== a) par[k] = a;
    const c = f(ix[t * 3 + 2]);
    const a2 = f(ix[t * 3]);
    if (c !== a2) par[c] = a2;
  }
  const x0 = new Float32Array(nV).fill(1e9);
  const x1 = new Float32Array(nV).fill(-1e9);
  const z0 = new Float32Array(nV).fill(1e9);
  const z1 = new Float32Array(nV).fill(-1e9);
  const rootHit = new Uint8Array(nV);
  const hit = new Uint8Array(nT);
  for (let t = 0; t < nT; t++) {
    const r = f(ix[t * 3]);
    let inside = false;
    let mx = 0;
    let mz = 0;
    for (let k = 0; k < 3; k++) {
      const i3 = ix[t * 3 + k] * 3;
      const px = pos[i3];
      const pz = pos[i3 + 2];
      mx += px / 3;
      mz += pz / 3;
      if (px < x0[r]) x0[r] = px;
      if (px > x1[r]) x1[r] = px;
      if (pz < z0[r]) z0[r] = pz;
      if (pz > z1[r]) z1[r] = pz;
      for (const c of circ) {
        const dx = px - c[0];
        const dz = pz - c[1];
        if (dx * dx + dz * dz < c[2] * c[2]) inside = true;
      }
    }
    for (const c of circ) {
      const ex = mx - c[0];
      const ez = mz - c[1];
      if (ex * ex + ez * ez < c[2] * c[2]) inside = true;
    }
    if (inside) {
      hit[t] = 1;
      rootHit[r] = 1;
    }
  }
  // Roofs are often separate pieces resting on their walls: when a block goes, so does anything floating over it.
  const y0 = new Float32Array(nV).fill(1e9);
  for (let v = 0; v < nV; v++) {
    const rv = f(v);
    if (pos[v * 3 + 1] < y0[rv]) y0[rv] = pos[v * 3 + 1];
  }
  const small = (q) => Math.max(x1[q] - x0[q], z1[q] - z0[q]) < 300;
  const gone = [];
  for (let v = 0; v < nV; v++) if (par[v] === v && rootHit[v] && small(v) && x1[v] >= x0[v]) gone.push(v);
  for (let v = 0; v < nV; v++) {
    if (par[v] === v && !rootHit[v] && x1[v] >= x0[v] && y0[v] > 4 && small(v)) {
      const cx = (x0[v] + x1[v]) / 2;
      const cz = (z0[v] + z1[v]) / 2;
      for (const gq of gone) {
        if (cx > x0[gq] - 3 && cx < x1[gq] + 3 && cz > z0[gq] - 3 && cz < z1[gq] + 3) {
          rootHit[v] = 1;
          break;
        }
      }
    }
  }
  const keep = [];
  for (let t = 0; t < nT; t++) {
    const q = f(ix[t * 3]);
    if (hit[t] || (rootHit[q] && small(q))) continue;
    keep.push(ix[t * 3], ix[t * 3 + 1], ix[t * 3 + 2]);
  }
  return new Uint16Array(keep);
}

function flat(positions, index) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  const out = g.toNonIndexed(); // flat normals: the lighting wants them
  out.computeVertexNormals();
  g.dispose();
  return out;
}

/** Fetch and decode both models. `onProgress` gets 0..1 from real streamed bytes. */
export async function loadCity(base, onProgress) {
  const got = { klcc: 0, district: 0 };
  const total = EXPECT.klcc + EXPECT.district;
  const report = () => onProgress(Math.min(0.99, (got.klcc + got.district) / total));
  const [klccJson, distJson] = await Promise.all([
    fetchJSON(`${base}klcc.json`, (n) => ((got.klcc = Math.min(n, EXPECT.klcc)), report())),
    fetchJSON(`${base}klcc_district.json`, (n) => ((got.district = Math.min(n, EXPECT.district)), report())),
  ]);

  const kpos = b64(klccJson.positions, Float32Array);
  const klcc = { body: flat(kpos, b64(klccJson.body, Uint16Array)), glass: flat(kpos, b64(klccJson.glass, Uint16Array)) };

  const q = b64(distJson.positions, Int16Array);
  const dpos = new Float32Array(q.length);
  for (let k = 0; k < q.length; k++) dpos[k] = q[k] * distJson.scale;
  const district = flat(dpos, clearPlots(dpos, b64(distJson.indices, Uint16Array), KLCC_PLOT));

  onProgress(1);
  return { klcc, district };
}

/* ------------------------------------------------------------------ */
/* One shader for towers and district: dark glass, cool rim light,     */
/* lit windows after dark, a scan line while loading, distance haze.   */
/* ------------------------------------------------------------------ */
const vert = /* glsl */ `
  uniform float uCurve;
  varying vec3 vLocal;
  varying vec3 vLN;
  varying vec3 vWorld;
  varying vec3 vN;
  void main() {
    vLocal = position;
    vLN = normal;
    // the city sits on a planet: bend it down with the ground (position is in metres)
    vec3 p = position;
    p.y -= dot(p.xz, p.xz) * uCurve;
    vec4 w = modelMatrix * vec4(p, 1.0);
    vWorld = w.xyz;
    vN = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const frag = /* glsl */ `
  uniform vec3 uBg;
  uniform vec3 uAmber;
  uniform vec3 uIce;
  uniform float uReveal;
  uniform float uMix;
  uniform float uHaze;
  uniform float uGlass;
  uniform vec4 uClear;
  varying vec3 vLocal;
  varying vec3 vLN;
  varying vec3 vWorld;
  varying vec3 vN;

  float hash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main() {
    if (vLocal.y > uReveal) discard;
    if (uClear.w > 0.0 && distance(vWorld, uClear.xyz) < uClear.w) discard;

    vec3 n = normalize(vN);
    if (!gl_FrontFacing) n = -n;
    vec3 V = normalize(cameraPosition - vWorld);
    float dist = length(cameraPosition - vWorld);
    vec3 L = normalize(vec3(-0.42, 0.74, 0.52));

    float diff = max(dot(n, L), 0.0) * 0.55 + 0.12;
    // rim light belongs on walls; on roofs and streets seen at a grazing angle it just turns them grey
    float rim = pow(1.0 - clamp(abs(dot(n, V)), 0.0, 1.0), 3.0) * (1.0 - smoothstep(0.25, 0.85, n.y));
    vec3 base = mix(vec3(0.030, 0.040, 0.065), vec3(0.075, 0.095, 0.150), uGlass);
    vec3 col = base * diff * 3.0 + uIce * rim * (0.20 + 0.28 * uGlass);

    // lit windows on walls only
    vec3 ln = normalize(vLN);
    float wall = 1.0 - smoothstep(0.25, 0.6, abs(ln.y));
    vec2 tdir = normalize(vec2(-ln.z, ln.x) + 1e-5);
    vec2 g = vec2(dot(vLocal.xz, tdir) / 3.4, vLocal.y / 3.6);
    vec2 cell = floor(g);
    vec2 fr = fract(g);
    float box = step(0.18, fr.x) * step(fr.x, 0.82) * step(0.2, fr.y) * step(fr.y, 0.8);
    float h = hash(cell);
    float lit = step(0.80 - 0.10 * uGlass, h) * box * wall * step(2.0, vLocal.y);
    vec3 wc = mix(uAmber, uIce, step(0.74, hash(cell + 7.3))) * (1.3 + 1.7 * hash(cell + 3.1));
    col += wc * lit;

    // scan line riding the reveal height (off once uReveal is huge)
    float live = 1.0 - step(5000.0, uReveal);
    col += uAmber * live * (1.0 - smoothstep(0.0, 7.0, uReveal - vLocal.y)) * 3.2;

    float hz = 1.0 - exp(-pow(dist * uHaze, 1.5));
    col = mix(col, uBg, hz);
    col = mix(uBg, col, uMix);
    gl_FragColor = vec4(col, 1.0);
  }
`;

export function createMaterials({ haze, reveal = 1e4, clear = null, curve = 0 }) {
  const make = (glass) =>
    new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      side: THREE.DoubleSide,
      uniforms: {
        uBg: { value: BG },
        uAmber: { value: AMBER },
        uIce: { value: ICE },
        uReveal: { value: reveal },
        uMix: { value: 1 },
        uHaze: { value: haze },
        uGlass: { value: glass },
        uCurve: { value: curve },
        uClear: { value: clear ? new THREE.Vector4(clear.x, clear.y, clear.z, clear.r) : new THREE.Vector4(0, 0, 0, 0) },
      },
    });
  const body = make(0);
  const glass = make(1);
  const district = make(0);
  const all = [body, glass, district];
  return {
    body,
    glass,
    district,
    setReveal: (v) => all.forEach((m) => (m.uniforms.uReveal.value = v)),
    setMix: (v) => all.forEach((m) => (m.uniforms.uMix.value = v)),
  };
}
