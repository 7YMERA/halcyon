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
const EXPECT = { klcc: 527495, district: 1589977, menara: 191060, merdeka: 58244, exchange: 764575, facade: 70096 };
export const CITY_BYTES = Object.values(EXPECT).reduce((a, b) => a + b, 0);

// The skyline's layout, taken from the portfolio's own scene: [x, z, rotation.y] in units of 1/SC_REF metres, every
// landmark standing on y = 0, the Petronas Towers at the origin.
const SC_REF = 132 / 444.138;
const LAY = { klcc: [0, 0, 0], menara: [-134, 9, 0], merdeka: [-124, -83, -0.5], exchange: [38, -129, 0.4] };
export const LANDMARKS = Object.fromEntries(Object.entries(LAY).map(([k, [x, z, ry]]) => [k, { x: x / SC_REF, z: z / SC_REF, ry }]));

// The district has its own blocky towers. These circles (x, z, radius, in the same 1/SC_REF-metre units as LAY) are cut out
// to make room for the detailed landmarks, plus three plots the district had baked in; PLOTS converts them to metres.
const lp = (k, lx, lz) => {
  const [x, z, r] = LAY[k];
  return [x + lx * Math.cos(r) + lz * Math.sin(r), z - lx * Math.sin(r) + lz * Math.cos(r)];
};
const CLEAR = [["klcc", 12.5, 12.7, 45], ["menara", 0, 0, 14], ["merdeka", -2.3, 1.9, 59], ["exchange", -0.1, -1.7, 33]];
const BAKED = [[-217.4, 303.3, 59], [157.4, 304.7, 37], [-221.3, 181.6, 12]];
const PLOTS = [
  ...CLEAR.map(([k, lx, lz, r]) => {
    const [x, z] = lp(k, lx, lz);
    return [x / SC_REF, z / SC_REF, r / SC_REF];
  }),
  ...BAKED.map(([x, z, r]) => [x / SC_REF, z / SC_REF, r / SC_REF]),
];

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

/** A landmark model, decoded: positions (metres) and the two index lists, kept raw so they can also be sampled. */
export function decodeLandmark(json) {
  return { pos: b64(json.positions, Float32Array), body: b64(json.body, Uint16Array), glass: b64(json.glass, Uint16Array), height: json.height };
}
/*
 * The anatomy: every landmark is cut into eight stacked sections by height, so it can be pulled apart like an exploded
 * view of a watch. `bounds` are fractions of the building's height; each triangle joins the section its centre falls in
 * (so a slab moves as one piece and nothing tears at the cuts).
 */
export const SECTION_N = 8;
export const LANDMARK_KEYS = ["klcc", "menara", "merdeka", "exchange"];
export const SECTIONS = {
  klcc: { title: "Petronas Towers", bounds: [0, 0.06, 0.2, 0.34, 0.44, 0.6, 0.78, 0.9, 1], names: ["Podium", "Lower tower", "Mid tower", "Skybridge", "Upper tower", "Crown", "Pinnacle", "Spire"] },
  // (cut where the model's triangles really are: its shaft is a few long tubes, and nearly all the detail is in the pod)
  menara: { title: "Menara KL", bounds: [0, 0.2, 0.5, 0.6, 0.65, 0.7, 0.75, 0.85, 1], names: ["Base shaft", "Upper shaft", "Pod base", "Lower deck", "Observation pod", "Pod crown", "Mast", "Antenna"] },
  merdeka: { title: "Merdeka 118", bounds: [0, 0.08, 0.28, 0.5, 0.7, 0.8, 0.88, 0.94, 1], names: ["Podium", "Lower tower", "Mid tower", "Upper tower", "Crown base", "Crown", "Pinnacle", "Spire"] },
  exchange: { title: "The Exchange 106", bounds: [0, 0.1, 0.3, 0.5, 0.68, 0.78, 0.88, 0.95, 1], names: ["Podium", "Lower tower", "Mid tower", "Upper tower", "Crown", "Mast", "Antenna", "Tip"] },
};

// `ext` collects what each section really spans (metres): where the model's geometry is, not where the cut fractions say
function tagBands(geo, bounds, height, id, ext) {
  const pos = geo.attributes.position;
  const n = pos.count;
  const band = new Float32Array(n);
  for (let t = 0; t < n; t += 3) {
    const y0 = pos.getY(t), y1 = pos.getY(t + 1), y2 = pos.getY(t + 2);
    const y = (y0 + y1 + y2) / 3 / height;
    let b = 0;
    while (b < SECTION_N - 1 && y >= bounds[b + 1]) b++;
    band[t] = band[t + 1] = band[t + 2] = b;
    const e = ext[b];
    e.lo = Math.min(e.lo, y0, y1, y2);
    e.hi = Math.max(e.hi, y0, y1, y2);
    e.sx += (pos.getX(t) + pos.getX(t + 1) + pos.getX(t + 2)) / 3; // where the section is on the ground, for the camera to look at
    e.sz += (pos.getZ(t) + pos.getZ(t + 1) + pos.getZ(t + 2)) / 3;
    for (let v = 0; v < 3; v++) {
      const x = pos.getX(t + v);
      const z = pos.getZ(t + v);
      if (x < e.x0) e.x0 = x;
      if (x > e.x1) e.x1 = x;
      if (z < e.z0) e.z0 = z;
      if (z > e.z1) e.z1 = z;
    }
    e.n++;
  }
  geo.setAttribute("aBand", new THREE.BufferAttribute(band, 1));
  geo.setAttribute("aId", new THREE.BufferAttribute(new Float32Array(n).fill(id), 1));
}

// The geometry is moved to its place in the skyline up front, so every landmark shares the district's own coordinates
// (the planet-curvature bend in the shader is measured from the city's origin).
const landmark = (json, key) => {
  const raw = decodeLandmark(json);
  const out = { raw, body: flat(raw.pos, raw.body), glass: flat(raw.pos, raw.glass) };
  const L = LANDMARKS[key];
  const ext = Array.from({ length: SECTION_N }, () => ({ lo: Infinity, hi: -Infinity, n: 0, sx: 0, sz: 0, x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity }));
  SECTIONS[key].ext = ext;
  for (const g of [out.body, out.glass]) {
    tagBands(g, SECTIONS[key].bounds, raw.height, LANDMARK_KEYS.indexOf(key), ext);
    g.rotateY(L.ry);
    g.translate(L.x, 0, L.z);
  }
  // The model's origin is not the building's middle (Menara's pod, for one, hangs well off to the side of it), so the camera
  // orbits the average of the sections' real centres, in the city's own coordinates.
  const cs = Math.cos(L.ry);
  const sn = Math.sin(L.ry);
  let cx = 0;
  let cz = 0;
  let k = 0;
  for (const e of ext) {
    if (!e.n) continue;
    const mx = e.sx / e.n;
    const mz = e.sz / e.n;
    e.w = Math.max(e.x1 - e.x0, e.z1 - e.z0); // how wide it is: a needle and a slab need very different zooms
    e.cx = mx * cs + mz * sn + L.x;
    e.cz = -mx * sn + mz * cs + L.z;
    cx += e.cx;
    cz += e.cz;
    k++;
  }
  SECTIONS[key].center = k ? [cx / k, cz / k] : [L.x, L.z];
  return out;
};

/**
 * Random points on the surfaces of placed landmarks ({ raw, x, z, ry } in the city's metre space), weighted by area:
 * the particle forms are made of these. `tint` is 1 near each crown, 0 elsewhere.
 */
export function sampleSurface(items, N, { scale = 1, centre = [0, 0], base = 0 } = {}) {
  const tri = [];
  const cum = [];
  let total = 0;
  items.forEach((it, k) => {
    const P = it.raw.pos;
    for (const idx of [it.raw.body, it.raw.glass]) {
      for (let t = 0; t < idx.length; t += 3) {
        const a = idx[t] * 3;
        const b = idx[t + 1] * 3;
        const c = idx[t + 2] * 3;
        const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2];
        const vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
        total += 0.5 * Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
        tri.push(k, a, b, c);
        cum.push(total);
      }
    }
  });
  const pos = new Float32Array(N * 3);
  const tint = new Float32Array(N);
  const nT = cum.length;
  for (let i = 0; i < N; i++) {
    const r = Math.random() * total;
    let lo = 0;
    let hi = nT - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] < r) lo = mid + 1;
      else hi = mid;
    }
    const it = items[tri[lo * 4]];
    const P = it.raw.pos;
    const a = tri[lo * 4 + 1], b = tri[lo * 4 + 2], c = tri[lo * 4 + 3];
    let u = Math.random();
    let v = Math.random();
    if (u + v > 1) {
      u = 1 - u;
      v = 1 - v;
    }
    const w = 1 - u - v;
    const x = P[a] * w + P[b] * u + P[c] * v;
    const y = P[a + 1] * w + P[b + 1] * u + P[c + 1] * v;
    const z = P[a + 2] * w + P[b + 2] * u + P[c + 2] * v;
    const cs = Math.cos(it.ry);
    const sn = Math.sin(it.ry);
    pos[i * 3] = (x * cs + z * sn + it.x - centre[0]) * scale;
    pos[i * 3 + 1] = y * scale + base;
    pos[i * 3 + 2] = (-x * sn + z * cs + it.z - centre[1]) * scale;
    tint[i] = y > 0.62 * it.raw.height ? 1 : 0;
  }
  return { pos, tint };
}

/** Fetch and decode the skyline: the Petronas Towers, Menara KL, Merdeka 118, The Exchange 106, the district around them,
 * and the night-facade photo. `onProgress` gets 0..1 from real streamed bytes. */
export async function loadCity(base, onProgress) {
  const files = { klcc: "klcc.json", district: "klcc_district.json", menara: "menara_kl.json", merdeka: "merdeka118.json", exchange: "exchange106.json" };
  const got = {};
  const report = () => onProgress(Math.min(0.99, Object.values(got).reduce((a, b) => a + b, 0) / CITY_BYTES));
  const jobs = Object.entries(files).map(([k, f]) => fetchJSON(`${base}${f}`, (n) => ((got[k] = Math.min(n, EXPECT[k])), report())));
  const photo = new THREE.TextureLoader().loadAsync(`${base}facade_night.jpg`).then((t) => ((got.facade = EXPECT.facade), report(), t));
  // the Petronas Towers and the district are essential; the other landmarks and the photo are a bonus
  const [klccJson, distJson, ...extras] = await Promise.allSettled([...jobs, photo]).then((rs) => {
    if (rs[0].status === "rejected") throw rs[0].reason;
    if (rs[1].status === "rejected") throw rs[1].reason;
    return rs.map((r) => (r.status === "fulfilled" ? r.value : null));
  });
  const [menJson, merJson, exJson, night] = extras;

  const q = b64(distJson.positions, Int16Array);
  const dpos = new Float32Array(q.length);
  for (let k = 0; k < q.length; k++) dpos[k] = q[k] * distJson.scale;
  const district = flat(dpos, clearPlots(dpos, b64(distJson.indices, Uint16Array), PLOTS));
  district.setAttribute("aBand", new THREE.BufferAttribute(new Float32Array(district.attributes.position.count), 1));
  district.setAttribute("aId", new THREE.BufferAttribute(new Float32Array(district.attributes.position.count).fill(-1), 1));

  if (night) {
    night.wrapS = night.wrapT = THREE.RepeatWrapping;
    night.colorSpace = THREE.SRGBColorSpace;
    night.anisotropy = 8; // mipmapped and filtered, so the windows never shimmer with distance
  }
  onProgress(1);
  // a damaged bonus landmark is dropped on its own; it must not take the district and the Petronas Towers with it
  const safe = (json, key) => {
    try {
      return json ? landmark(json, key) : null;
    } catch (err) {
      console.warn(`Landmark ${key} could not be read.`, err);
      return null;
    }
  };
  return {
    klcc: landmark(klccJson, "klcc"),
    menara: safe(menJson, "menara"),
    merdeka: safe(merJson, "merdeka"),
    exchange: safe(exJson, "exchange"),
    district,
    night,
  };
}

/* ------------------------------------------------------------------ */
/* One shader for towers and district: dark glass, cool rim light,     */
/* lit windows after dark, a scan line while loading, distance haze.   */
/* ------------------------------------------------------------------ */
const vert = /* glsl */ `
  attribute float aBand;
  attribute float aId;
  uniform float uCurve;
  uniform float uExplode;
  uniform float uSel;
  uniform float uSpread;
  uniform float uStep;
  varying vec3 vLocal;
  varying vec3 vLN;
  varying vec3 vWorld;
  varying vec3 vN;
  varying float vSel;
  varying float vBand;
  void main() {
    vLocal = position;
    vLN = normal;
    // the selected building comes apart: each section rises by its own step (position is in metres)
    vec3 p = position;
    float sel = 1.0 - step(0.5, abs(aId - uSel));
    p.y += sel * min(aBand, uStep) * uSpread * uExplode; // each gap opens once uStep passes it
    vSel = sel;
    vBand = aBand;
    // the city sits on a planet: bend it down with the ground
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
  uniform sampler2D uNight;
  uniform float uNightK;
  uniform float uExplode;
  uniform float uActive;
  uniform float uOthers;
  varying vec3 vLocal;
  varying vec3 vLN;
  varying vec3 vWorld;
  varying vec3 vN;
  varying float vSel;
  varying float vBand;

  float hash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main() {
    if (vLocal.y > uReveal) discard;
    if (uClear.w > 0.0 && distance(vWorld, uClear.xyz) < uClear.w) discard;

    // degenerate triangles have a zero normal; normalising it gives NaN, which bloom would smear into flashing blocks
    float nl = dot(vN, vN);
    vec3 n = nl > 1e-8 ? vN * inversesqrt(nl) : vec3(0.0, 1.0, 0.0);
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
    float ll = dot(vLN, vLN);
    vec3 ln = ll > 1e-8 ? vLN * inversesqrt(ll) : vec3(0.0, 1.0, 0.0);
    float wall = 1.0 - smoothstep(0.25, 0.6, abs(ln.y));
    vec2 tdir = normalize(vec2(-ln.z, ln.x) + 1e-5);
    vec2 g = vec2(dot(vLocal.xz, tdir) / 3.4, vLocal.y / 3.6);
    vec2 cell = floor(g);
    vec2 fr = fract(g);
    float box = step(0.18, fr.x) * step(fr.x, 0.82) * step(0.2, fr.y) * step(fr.y, 0.8);
    float h = hash(cell);
    float lit = step(0.80 - 0.10 * uGlass, h) * box * wall * step(2.0, vLocal.y);
    vec3 wc = mix(uAmber, uIce, step(0.74, hash(cell + 7.3))) * (1.3 + 1.7 * hash(cell + 3.1));
    col += wc * lit * mix(1.0, 0.35, uNightK);

    // the portfolio's own photograph of lit offices, laid on every wall (mipmapped: gradients come from the continuous position)
    vec2 blk = floor(vLocal.xz / 60.0); // each ~60 m block gets its own offset, so the tiles never visibly repeat
    vec2 fuv = vec2(dot(vLocal.xz, tdir) / 15.0, vLocal.y / 14.4) + vec2(hash(blk), hash(blk + 9.1));
    float fw = length(fwidth(vLocal));
    vec3 photo = textureGrad(uNight, fuv, vec2(fw / 15.0, 0.0), vec2(0.0, fw / 14.4)).rgb;
    col += photo * photo * 3.4 * wall * step(2.0, vLocal.y) * uNightK;

    // scan line riding the reveal height (off once uReveal is huge)
    float live = 1.0 - step(5000.0, uReveal);
    col += uAmber * live * (1.0 - smoothstep(0.0, 7.0, uReveal - vLocal.y)) * 3.2;

    // anatomy: the sections you are not looking at recede, the active one is lit gold with a cool edge, and everything
    // that is not the chosen building fades into the dark
    float act = vSel * (1.0 - smoothstep(0.0, 0.7, abs(vBand - uActive)));
    float ex = vSel * uExplode;
    col *= mix(1.0, 0.55, ex * (1.0 - act));
    col += (uAmber * 0.14 + uIce * rim * 0.8) * act * ex + uIce * rim * 0.5 * ex;
    col *= mix(1.0 - uOthers, 1.0, vSel);

    float hz = 1.0 - exp(-pow(dist * uHaze, 1.5));
    col = mix(col, uBg, hz);
    col = mix(uBg, col, uMix);
    gl_FragColor = vec4(col, 1.0);
  }
`;

export function createMaterials({ haze, reveal = 1e4, clear = null, curve = 0, night = null }) {
  const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  black.needsUpdate = true;
  const make = (glass) =>
    new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      side: THREE.DoubleSide,
      // glass panels sit on structural surfaces: push them slightly toward the camera
      // so they always win over coplanar body geometry and stop flickering
      polygonOffset: glass === 1,
      polygonOffsetFactor: glass === 1 ? -1 : 0,
      polygonOffsetUnits: glass === 1 ? -1 : 0,
      uniforms: {
        uBg: { value: BG },
        uAmber: { value: AMBER },
        uIce: { value: ICE },
        uReveal: { value: reveal },
        uMix: { value: 1 },
        uHaze: { value: haze },
        uGlass: { value: glass },
        uCurve: { value: curve },
        uNight: { value: night || black },
        uNightK: { value: night ? 1 : 0 },
        uExplode: { value: 0 },
        uSel: { value: 0 },
        uSpread: { value: 60 },
        uStep: { value: 0 },
        uActive: { value: 0 },
        uOthers: { value: 0 },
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
    setMix: (v) => all.forEach((m) => (m.uniforms.uMix.value = v)),
    // the exploded view: which building, how far apart, how big a step, which section glows, how dark the rest is
    setAnatomy: (a) =>
      all.forEach((m) => {
        m.uniforms.uSel.value = a.sel;
        m.uniforms.uExplode.value = a.explode;
        m.uniforms.uSpread.value = a.spread;
        m.uniforms.uStep.value = a.step;
        if (clear) m.uniforms.uClear.value.w = a.explode > 0 ? 0 : clear.r; // the hole kept clear for the camera is only for the flight
        m.uniforms.uActive.value = a.active;
        m.uniforms.uOthers.value = a.others;
      }),
  };
}
