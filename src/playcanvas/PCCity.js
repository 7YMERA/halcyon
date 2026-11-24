import * as pc from 'playcanvas';
import { fetchJSON } from '../geo.js';
import { BG, CYAN, GOLD, ICE } from '../palette.js';

/*
 * Real 3D Kuala Lumpur skyline & Watch-Exploded Landmark Anatomy in PlayCanvas:
 *   • Loads klcc.json, menara_kl.json, merdeka118.json, exchange106.json, klcc_district.json, facade_night.jpg
 *   • Per-landmark architectural night lighting ported from 7ymera.github.io/assets/scene-glsl.js:
 *       0 Petronas Twin Towers — cool silver floor mullions + floodlit crown tiers & pinnacles
 *       1 Merdeka 118          — dark faceted glass + thin floor bands + white lantern crown + lit spire
 *       2 The Exchange 106     — clustered cool-white office floor blocks + diagonal lattice crown
 *       3 Menara KL            — warm-to-white fluted shaft + deep indigo pod lamp rings + lit mast
 *       District               — per-building window cells + facade_night photo + sodium street glow + red beacons
 *   • Sutherland-Hodgman Y-plane triangle clipping (fixes AUDIT H5 so Menara KL's shaft slices cleanly!)
 *   • Watch-exploded Anatomy visuals: per-band vertical lift + subtle lateral drift, vertical gold axis,
 *     and cyan blueprint cut-plane rings between strata.
 */

export const SECTION_N = 8;
export const LANDMARK_KEYS = ['klcc', 'merdeka', 'menara', 'exchange'];

export const LANDMARK_INFO = {
  klcc: {
    id: 0, title: 'Petronas Twin Towers', height: '452 m', year: '1998',
    bounds: [0, 0.07, 0.21, 0.34, 0.45, 0.62, 0.78, 0.90, 1.0],
    names: ['Suria Podium', 'Lower Octagonal Shaft', 'Mid Tower', 'Double-Deck Skybridge', 'Upper Stepped Tiers', 'Observation Crown', 'Pinnacle Tiers', 'Twin Spires'],
  },
  merdeka: {
    id: 1, title: 'Merdeka 118', height: '679 m', year: '2024',
    bounds: [0, 0.09, 0.26, 0.44, 0.62, 0.75, 0.85, 0.93, 1.0],
    names: ['Civic Plinth', 'Lower Songket Core', 'Mid Office Zone', 'Diagonal Outriggers', 'Upper Hotel Stack', 'Observation Crown', 'Lantern Collar', '160 m Spire'],
  },
  menara: {
    id: 2, title: 'Menara KL', height: '421 m', year: '1996',
    bounds: [0, 0.16, 0.34, 0.52, 0.62, 0.70, 0.78, 0.88, 1.0],
    names: ['Bukit Nanas Base', 'Lower Fluted Shaft', 'Upper Concrete Shaft', 'Pod Collar', 'Muqarnas Pod', 'Revolving Deck', 'Pod Crown', 'Broadcast Mast'],
  },
  exchange: {
    id: 3, title: 'The Exchange 106', height: '445 m', year: '2019',
    bounds: [0, 0.10, 0.28, 0.46, 0.64, 0.76, 0.86, 0.94, 1.0],
    names: ['TRX Plaza Base', 'Lower Glass Monolith', 'Mid Tower Stack', 'Executive Floors', 'Upper Glazing', 'Crown Base', 'Illuminated Lattice', 'Apex Tip'],
  },
};

// World-unit scale on the R=3000 planet: 0.24 units/m -> Petronas ~107u, Merdeka ~154u
export const CITY_SC = 0.24;
const SC_REF = 132 / 444.138;
const LAY = {
  klcc:     [0, 0, 0],
  menara:   [-134, 9, 0],
  merdeka:  [-124, -83, -0.5],
  exchange: [38, -129, 0.4],
};
const LANDMARKS = Object.fromEntries(
  Object.entries(LAY).map(([k, [x, z, ry]]) => [k, { x: x / SC_REF, z: z / SC_REF, ry }])
);

const lp = (k, lx, lz) => {
  const [x, z, r] = LAY[k];
  return [x + lx * Math.cos(r) + lz * Math.sin(r), z - lx * Math.sin(r) + lz * Math.cos(r)];
};
const CLEAR = [['klcc', 12.5, 12.7, 45], ['menara', 0, 0, 14], ['merdeka', -2.3, 1.9, 59], ['exchange', -0.1, -1.7, 33]];
const BAKED = [[-217.4, 303.3, 59], [157.4, 304.7, 37], [-221.3, 181.6, 12]];
const PLOTS = [
  ...CLEAR.map(([k, lx, lz, r]) => { const [x, z] = lp(k, lx, lz); return [x / SC_REF, z / SC_REF, r / SC_REF]; }),
  ...BAKED.map(([x, z, r]) => [x / SC_REF, z / SC_REF, r / SC_REF]),
];

const b64 = (str, Type) => {
  const bin = atob(str);
  const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return new Type(u.buffer);
};

/* ---- Drop district buildings standing inside hero landmark plots ---- */
function clearPlots(pos, ix, circ) {
  const nV = pos.length / 3;
  const nT = ix.length / 3;
  const par = new Int32Array(nV);
  for (let k = 0; k < nV; k++) par[k] = k;
  const find = (a) => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; };
  for (let t = 0; t < nT; t++) {
    const a = find(ix[t * 3]), b = find(ix[t * 3 + 1]);
    if (b !== a) par[b] = a;
    const c = find(ix[t * 3 + 2]), a2 = find(ix[t * 3]);
    if (c !== a2) par[c] = a2;
  }
  const x0 = new Float32Array(nV).fill(1e9), x1 = new Float32Array(nV).fill(-1e9);
  const z0 = new Float32Array(nV).fill(1e9), z1 = new Float32Array(nV).fill(-1e9);
  const rootHit = new Uint8Array(nV), hit = new Uint8Array(nT);
  for (let t = 0; t < nT; t++) {
    const r = find(ix[t * 3]);
    let inside = false, mx = 0, mz = 0;
    for (let k = 0; k < 3; k++) {
      const i3 = ix[t * 3 + k] * 3;
      const px = pos[i3], pz = pos[i3 + 2];
      mx += px / 3; mz += pz / 3;
      if (px < x0[r]) x0[r] = px; if (px > x1[r]) x1[r] = px;
      if (pz < z0[r]) z0[r] = pz; if (pz > z1[r]) z1[r] = pz;
      for (const c of circ) { const dx = px - c[0], dz = pz - c[1]; if (dx * dx + dz * dz < c[2] * c[2]) inside = true; }
    }
    for (const c of circ) { const ex = mx - c[0], ez = mz - c[1]; if (ex * ex + ez * ez < c[2] * c[2]) inside = true; }
    if (inside) { hit[t] = 1; rootHit[r] = 1; }
  }
  const y0 = new Float32Array(nV).fill(1e9);
  for (let v = 0; v < nV; v++) { const rv = find(v); if (pos[v * 3 + 1] < y0[rv]) y0[rv] = pos[v * 3 + 1]; }
  const small = (q) => Math.max(x1[q] - x0[q], z1[q] - z0[q]) < 300;
  const gone = [];
  for (let v = 0; v < nV; v++) if (par[v] === v && rootHit[v] && small(v) && x1[v] >= x0[v]) gone.push(v);
  for (let v = 0; v < nV; v++) {
    if (par[v] === v && !rootHit[v] && x1[v] >= x0[v] && y0[v] > 4 && small(v)) {
      const cx = (x0[v] + x1[v]) / 2, cz = (z0[v] + z1[v]) / 2;
      for (const gq of gone) {
        if (cx > x0[gq] - 3 && cx < x1[gq] + 3 && cz > z0[gq] - 3 && cz < z1[gq] + 3) { rootHit[v] = 1; break; }
      }
    }
  }
  const keep = [];
  for (let t = 0; t < nT; t++) {
    const q = find(ix[t * 3]);
    if (hit[t] || (rootHit[q] && small(q))) continue;
    keep.push(ix[t * 3], ix[t * 3 + 1], ix[t * 3 + 2]);
  }
  return new Uint16Array(keep);
}

/* ---- Sutherland-Hodgman Y-plane clipping for clean horizontal band slices ---- */
function clipPolygonY(poly, yCut, keepBelow) {
  const out = [];
  const n = poly.length;
  if (n < 3) return out;
  for (let i = 0; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    const aIn = keepBelow ? a[1] <= yCut : a[1] >= yCut;
    const bIn = keepBelow ? b[1] <= yCut : b[1] >= yCut;
    if (aIn && bIn) {
      out.push(b);
    } else if (aIn && !bIn) {
      const t = (yCut - a[1]) / (b[1] - a[1] || 1e-6);
      out.push([a[0] + (b[0] - a[0]) * t, yCut, a[2] + (b[2] - a[2]) * t]);
    } else if (!aIn && bIn) {
      const t = (yCut - a[1]) / (b[1] - a[1] || 1e-6);
      out.push([a[0] + (b[0] - a[0]) * t, yCut, a[2] + (b[2] - a[2]) * t]);
      out.push(b);
    }
  }
  return out;
}

/** Build flat-shaded PlayCanvas mesh buffers, optionally sliced cleanly at Y band boundaries. */
function buildMeshData(rawPos, index, { landmarkId = -1, bounds = null, height = 1, rotY = 0, tx = 0, tz = 0 } = {}) {
  const cs = Math.cos(rotY), sn = Math.sin(rotY);
  const outPos = [];
  const outNorm = [];
  const outBand = [];
  const outId = [];
  const outDrift = [];
  const ext = bounds
    ? Array.from({ length: SECTION_N }, () => ({ lo: Infinity, hi: -Infinity, sx: 0, sz: 0, n: 0, rMax: 0 }))
    : null;

  const pushTri = (a, b, c, band) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const nl = Math.hypot(nx, ny, nz);
    if (nl < 1e-8) return;
    nx /= nl; ny /= nl; nz /= nl;

    // Rotate & translate into shared KL city metre space
    const rnx = nx * cs + nz * sn, rnz = -nx * sn + nz * cs;
    // Alternating subtle radial/lateral watch-mechanism drift per band
    const ang = band * 1.15;
    const driftAmp = band === 0 ? 0 : (band % 2 === 1 ? 1.0 : -0.75);
    const dx = Math.cos(ang) * driftAmp;
    const dz = Math.sin(ang) * driftAmp;

    const verts = [a, b, c];
    let mx = 0, mz = 0;
    for (let k = 0; k < 3; k++) {
      const p = verts[k];
      const rx = p[0] * cs + p[2] * sn + tx;
      const ry = p[1];
      const rz = -p[0] * sn + p[2] * cs + tz;
      outPos.push(rx, ry, rz);
      outNorm.push(rnx, ny, rnz);
      outBand.push(band);
      outId.push(landmarkId);
      outDrift.push(dx, dz);
      mx += rx / 3; mz += rz / 3;
      if (ext) {
        const e = ext[band];
        if (ry < e.lo) e.lo = ry;
        if (ry > e.hi) e.hi = ry;
      }
    }
    if (ext) {
      const e = ext[band];
      e.sx += mx; e.sz += mz; e.n++;
    }
  };

  const nT = index.length / 3;
  const cuts = bounds ? bounds.map((f) => f * height) : null;

  for (let t = 0; t < nT; t++) {
    const ia = index[t * 3] * 3, ib = index[t * 3 + 1] * 3, ic = index[t * 3 + 2] * 3;
    const va = [rawPos[ia], rawPos[ia + 1], rawPos[ia + 2]];
    const vb = [rawPos[ib], rawPos[ib + 1], rawPos[ib + 2]];
    const vc = [rawPos[ic], rawPos[ic + 1], rawPos[ic + 2]];

    if (!cuts) {
      pushTri(va, vb, vc, 0);
      continue;
    }

    const minY = Math.min(va[1], vb[1], vc[1]);
    const maxY = Math.max(va[1], vb[1], vc[1]);

    // Find band range overlapped by this triangle
    let b0 = 0;
    while (b0 < SECTION_N - 1 && minY >= cuts[b0 + 1]) b0++;
    let b1 = b0;
    while (b1 < SECTION_N - 1 && maxY > cuts[b1 + 1] + 0.05) b1++;

    if (b0 === b1) {
      pushTri(va, vb, vc, b0);
    } else {
      // Cleanly slice the triangle into horizontal band polygons (fixes Menara KL shaft slug!)
      let rem = [va, vb, vc];
      for (let b = b0; b <= b1 && rem.length >= 3; b++) {
        let piece;
        if (b < b1) {
          const yCut = cuts[b + 1];
          piece = clipPolygonY(rem, yCut, true);
          rem = clipPolygonY(rem, yCut, false);
        } else {
          piece = rem;
          rem = [];
        }
        for (let k = 1; k < piece.length - 1; k++) {
          pushTri(piece[0], piece[k], piece[k + 1], b);
        }
      }
    }
  }

  return {
    positions: new Float32Array(outPos),
    normals:   new Float32Array(outNorm),
    bands:     new Float32Array(outBand),
    ids:       new Float32Array(outId),
    drifts:    new Float32Array(outDrift),
    ext,
  };
}

function makePCMesh(device, data) {
  const mesh = new pc.Mesh(device);
  mesh.setPositions(data.positions, 3);
  mesh.setNormals(data.normals, 3);
  mesh.setVertexStream(pc.SEMANTIC_TEXCOORD0, data.bands, 1);
  mesh.setVertexStream(pc.SEMANTIC_TEXCOORD1, data.ids, 1);
  mesh.setVertexStream(pc.SEMANTIC_TEXCOORD2, data.drifts, 2);
  mesh.update(pc.PRIMITIVE_TRIANGLES);
  return mesh;
}

/* ---- City & Landmark Night + Anatomy Shader ---- */
const cityVert = /* glsl */ `
  attribute vec3 aPosition;
  attribute vec3 aNormal;
  attribute float aBand;
  attribute float aId;
  attribute vec2 aDrift;
  uniform mat4 matrix_model;
  uniform mat4 matrix_viewProjection;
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
  varying float vId;

  void main() {
    vLocal = aPosition;
    vLN = aNormal;
    vId = aId;
    float sel = 1.0 - step(0.5, abs(aId - uSel));
    vSel = sel;
    vBand = aBand;

    vec3 p = aPosition;
    // Exploded watch-view vertical separation + subtle lateral mechanical drift
    float lift = sel * min(aBand, uStep) * uSpread * uExplode;
    p.y += lift;
    p.xz += aDrift * sel * uExplode * 14.0 * smoothstep(0.0, 1.0, min(aBand, uStep));

    // Gentle planet curvature drop so outer district edges hug the Earth cleanly
    p.y -= dot(p.xz, p.xz) * 0.000018;

    vec4 w = matrix_model * vec4(p, 1.0);
    vWorld = w.xyz;
    vN = normalize(mat3(matrix_model) * aNormal);
    gl_Position = matrix_viewProjection * w;
  }
`;

const cityFrag = /* glsl */ `
  uniform vec3 uBg;
  uniform vec3 uGold;
  uniform vec3 uCyan;
  uniform vec3 uIce;
  uniform vec3 uCamPos;
  uniform float uVis;
  uniform float uGlass;
  uniform float uTime;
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
  varying float vId;

  float hash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float vn(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }

  void main() {
    if (uVis < 0.01) discard;

    float nl = dot(vN, vN);
    vec3 n = nl > 1e-8 ? vN * inversesqrt(nl) : vec3(0.0, 1.0, 0.0);
    if (!gl_FrontFacing) n = -n;
    vec3 V = normalize(uCamPos - vWorld);
    float dist = length(uCamPos - vWorld);

    float ll = dot(vLN, vLN);
    vec3 ln = ll > 1e-8 ? vLN * inversesqrt(ll) : vec3(0.0, 1.0, 0.0);
    float wall = 1.0 - smoothstep(0.30, 0.68, abs(ln.y));
    float roof = step(0.85, ln.y);
    float low = 1.0 - smoothstep(1.0, 32.0, max(vLocal.y, 0.0));

    // Base architectural night shading + cool grazing Fresnel rim
    vec3 L = normalize(vec3(-0.42, 0.74, 0.52));
    float diff = max(dot(ln, L), 0.0) * 0.55 + 0.14;
    float rim = pow(1.0 - clamp(abs(dot(n, V)), 0.0, 1.0), 3.0) * (1.0 - smoothstep(0.25, 0.85, abs(ln.y)));
    vec3 base = mix(vec3(0.026, 0.036, 0.068), vec3(0.068, 0.095, 0.165), uGlass);
    vec3 col = base * diff * 2.7 + uIce * rim * (0.22 + 0.34 * uGlass);

    vec2 tdir = normalize(vec2(-ln.z, ln.x) + vec2(1e-5, 0.0));
    float hq = dot(vLocal.xz, tdir);
    float df = smoothstep(320.0, 1400.0, dist);
    int li = int(floor(vId + 0.5));

    // ---- Landmark-specific KL architectural night lighting (ported from 7ymera.github.io/scene-glsl.js) ----
    vec3 wem = vec3(0.0);
    if (li == 0) {
      // Petronas Twin Towers: cool silver floor bands cut by steel mullions + glowing crown & pinnacles
      float fy = fract(vLocal.y / 5.2);
      float bx = fract(hq / 4.2);
      float win = mix(smoothstep(0.04, 0.18, fy) * (1.0 - smoothstep(0.62, 0.82, fy)) * smoothstep(0.04, 0.18, bx) * (1.0 - smoothstep(0.76, 0.92, bx)), 0.45, df);
      vec2 pc = floor(vec2(hq / 4.2, vLocal.y / 5.2));
      float pr = hash(pc + vec2(2.3, 7.7));
      float pw = hash(pc + vec2(8.1, 3.3));
      float pon = mix(step(pr, 0.88) * (0.68 + 0.5 * pw), 0.78, df);
      vec3 pcw = mix(vec3(0.84, 0.92, 1.0), vec3(1.0, 0.90, 0.68), step(0.80, pw) * (1.0 - df));
      float upBoost = 0.78 + 0.65 * smoothstep(40.0, 360.0, vLocal.y);
      float pinnacle = smoothstep(355.0, 395.0, vLocal.y);
      wem = pcw * (0.09 + 0.88 * win * pon) * upBoost * wall;
      wem += vec3(1.0, 0.95, 0.84) * pinnacle * (0.45 + 0.55 * smoothstep(395.0, 440.0, vLocal.y));
    } else if (li == 1) {
      // Merdeka 118: dark faceted glass, thin cool floor lines, glowing lantern crown, fading lit spire
      float mf = fract(vLocal.y / 4.8);
      float mline = mix(smoothstep(0.10, 0.28, mf) * (1.0 - smoothstep(0.42, 0.60, mf)), 0.28, df);
      float mup = smoothstep(60.0, 500.0, vLocal.y);
      float crown = smoothstep(470.0, 515.0, vLocal.y) * (1.0 - smoothstep(525.0, 545.0, vLocal.y));
      float spire = smoothstep(515.0, 525.0, vLocal.y) * (1.0 - smoothstep(530.0, 675.0, vLocal.y));
      wem = vec3(0.72, 0.88, 1.0) * mline * (0.20 + 0.34 * mup) * wall;
      wem += vec3(0.95, 0.98, 1.0) * (crown * 1.05 + spire * 0.85);
    } else if (li == 2) {
      // Menara KL: warm-ivory to crisp-white fluted shaft + deep indigo pod with white lamp rings + lit mast
      float shaft = 1.0 - smoothstep(235.0, 255.0, vLocal.y);
      float pod = smoothstep(245.0, 260.0, vLocal.y) * (1.0 - smoothstep(335.0, 350.0, vLocal.y));
      float mast = smoothstep(338.0, 348.0, vLocal.y) * (1.0 - smoothstep(350.0, 415.0, vLocal.y));
      float flute = 0.84 + 0.16 * step(0.5, fract(hq / 3.8));
      vec3 shaftCol = mix(vec3(1.0, 0.90, 0.72), vec3(0.90, 0.95, 1.0), smoothstep(10.0, 120.0, vLocal.y));
      wem += shaftCol * (0.48 + 0.32 * smoothstep(20.0, 220.0, vLocal.y)) * flute * shaft * wall;
      float kr = fract(vLocal.y / 6.5), kd = fract(hq / 4.2);
      float klamp = smoothstep(0.28, 0.48, kr) * (1.0 - smoothstep(0.52, 0.72, kr)) * smoothstep(0.25, 0.48, kd) * (1.0 - smoothstep(0.52, 0.75, kd));
      wem += (vec3(0.14, 0.24, 0.70) * 0.55 + vec3(0.96, 0.98, 1.0) * klamp * 1.9) * pod;
      wem += vec3(0.92, 0.96, 1.0) * mast * 0.82;
    } else if (li == 3) {
      // The Exchange 106: dark blue glass, clustered cool-white office zones + diagonal illuminated lattice crown
      float ef = floor(vLocal.y / 4.6), es = fract(vLocal.y / 4.6), ebx = fract(hq / 4.4);
      float ezone = smoothstep(0.42, 0.58, vn(vec2(ef / 6.0, 4.3))) * (1.0 - smoothstep(260.0, 370.0, vLocal.y));
      float ewin = mix(smoothstep(0.08, 0.24, es) * (1.0 - smoothstep(0.60, 0.80, es)) * smoothstep(0.05, 0.18, ebx) * (1.0 - smoothstep(0.78, 0.94, ebx)), 0.42, df);
      float eon = mix(step(hash(vec2(floor(hq / 4.4), ef)), mix(0.06, 0.82, ezone)), mix(0.06, 0.82, ezone), df);
      float crown = smoothstep(375.0, 395.0, vLocal.y);
      float diag1 = 1.0 - smoothstep(0.06, 0.16, abs(fract((hq + vLocal.y) / 9.5) - 0.5));
      float diag2 = 1.0 - smoothstep(0.06, 0.16, abs(fract((hq - vLocal.y) / 9.5) - 0.5));
      wem = (vec3(0.84, 0.93, 1.0) * ewin * eon * 1.1 + vec3(0.46, 0.66, 1.0) * ewin * 0.08) * wall * (1.0 - crown);
      wem += (vec3(0.48, 0.58, 1.0) * 0.45 + vec3(0.96, 0.94, 1.0) * max(diag1, diag2) * 0.95) * crown;
    } else {
      // KLCC District: per-block window clusters + real night facade photo + sodium street glow + red beacons
      vec2 bk = floor(vLocal.xz / 55.0);
      float hb = hash(bk + vec2(1.7, 4.1));
      float bLit = mix(1.0, 0.08, step(0.82, hb));
      vec2 cell = floor(vec2(hq / 3.8, vLocal.y / 3.8));
      vec2 fr = fract(vec2(hq / 3.8, vLocal.y / 3.8));
      float box = step(0.18, fr.x) * step(fr.x, 0.82) * step(0.20, fr.y) * step(fr.y, 0.80);
      float h = hash(cell + bk * 19.0);
      float lit = step(0.76, h) * box * wall * step(4.0, vLocal.y) * bLit;
      vec3 wc = mix(uGold, uIce, step(0.68, hash(cell + 7.3))) * (1.1 + 1.4 * hash(cell + 3.1));
      wem += wc * lit * 0.55;

      // Real facade_night.jpg photograph of lit Kuala Lumpur offices
      vec2 fuv = vec2(hq / 18.0, vLocal.y / 16.0) + vec2(hash(bk), hash(bk + 9.1));
      vec3 photo = texture2D(uNight, fuv).rgb;
      wem += photo * photo * 2.8 * wall * step(4.0, vLocal.y) * uNightK * bLit;

      // Warm amber sodium street glow at building bases
      wem += vec3(1.0, 0.52, 0.16) * wall * low * 0.36;

      // Pinpoint pulsing red rooftop aviation beacons on tall district towers
      vec2 rc = floor(vLocal.xz / 42.0);
      float dotR = 1.0 - smoothstep(1.6, 4.6, length(vLocal.xz - (rc + 0.5) * 42.0));
      float pulse = 0.55 + 0.45 * sin(uTime * 2.6 + hash(rc) * 12.0);
      float strobe = roof * step(110.0, vLocal.y) * step(0.68, hash(rc + 11.3)) * dotR * pulse;
      wem += vec3(1.0, 0.14, 0.08) * strobe * 2.8;
    }

    col += wem;

    // ---- Watch-exploded Anatomy highlighting ----
    float act = vSel * (1.0 - smoothstep(0.0, 0.68, abs(vBand - uActive)));
    float ex = vSel * uExplode;
    col *= mix(1.0, 0.48, ex * (1.0 - act));
    col += (uGold * 0.22 + uCyan * rim * 1.15) * act * ex + uIce * rim * 0.45 * ex;
    col *= mix(1.0 - uOthers, 1.0, vSel);

    // Distance atmospheric haze into deep indigo night sky
    float hz = 1.0 - exp(-pow(dist * 0.0014, 1.5));
    col = mix(col, uBg, clamp(hz, 0.0, 0.92));

    gl_FragColor = vec4(col * uVis, uVis);
  }
`;

/* ---- Blueprint Overlay Shader (vertical gold axis + cyan cut-plane rings) ---- */
const bpVert = /* glsl */ `
  attribute vec3 aPosition;
  attribute float aKind; // 0 = gold axis, 1 = cyan cut ring
  uniform mat4 matrix_model;
  uniform mat4 matrix_viewProjection;
  varying float vKind;
  void main() {
    vKind = aKind;
    gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0);
  }
`;

const bpFrag = /* glsl */ `
  uniform float uAlpha;
  uniform vec3 uGold;
  uniform vec3 uCyan;
  varying float vKind;
  void main() {
    if (uAlpha < 0.01) discard;
    vec3 c = mix(uGold * 0.72, uCyan * 1.15, vKind);
    float a = mix(0.45, 0.75, vKind) * uAlpha;
    gl_FragColor = vec4(c * a, a);
  }
`;

function loadTexImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

export function createCity(app, { normal, east, radius }) {
  const device = app.graphicsDevice;
  const worldLayer = app.scene.layers.getLayerById(pc.LAYERID_WORLD);

  // Build local tangent-plane root anchored at Kuala Lumpur on the planet surface
  const zAxis = new pc.Vec3().cross(east, normal).normalize();
  const basis = new pc.Mat4();
  basis.data.set([
    east.x,   east.y,   east.z,   0,
    normal.x, normal.y, normal.z, 0,
    zAxis.x,  zAxis.y,  zAxis.z,  0,
    0,        0,        0,        1,
  ]);
  const rootQuat = new pc.Quat().setFromMat4(basis);

  const root = new pc.Entity('kl-skyline');
  root.setRotation(rootQuat);
  root.setPosition(normal.x * (radius - 0.6), normal.y * (radius - 0.6), normal.z * (radius - 0.6));
  root.setLocalScale(CITY_SC, CITY_SC, CITY_SC);
  root.enabled = false;
  app.root.addChild(root);

  // 1x1 black fallback texture
  const blackTex = new pc.Texture(device, { width: 1, height: 1, format: pc.PIXELFORMAT_RGBA8, mipmaps: false });
  const px = blackTex.lock(); px[0] = px[1] = px[2] = 0; px[3] = 255; blackTex.unlock();
  let nightTex = null;

  const makeMat = (glass) => {
    const m = new pc.ShaderMaterial({
      uniqueName: `halcyon-city-${glass ? 'glass' : 'body'}`,
      attributes: {
        aPosition: pc.SEMANTIC_POSITION,
        aNormal:   pc.SEMANTIC_NORMAL,
        aBand:     pc.SEMANTIC_TEXCOORD0,
        aId:       pc.SEMANTIC_TEXCOORD1,
        aDrift:    pc.SEMANTIC_TEXCOORD2,
      },
      vertexGLSL: cityVert,
      fragmentGLSL: cityFrag,
    });
    m.cull = pc.CULLFACE_NONE;
    m.depthWrite = true;
    m.blendType = pc.BLEND_NORMAL;
    if (glass) { m.depthBias = -1; m.slopeDepthBias = -1; }
    m.setParameter('uBg',      BG);
    m.setParameter('uGold',    GOLD);
    m.setParameter('uCyan',    CYAN);
    m.setParameter('uIce',     ICE);
    m.setParameter('uCamPos',  [0, 0, radius + 500]);
    m.setParameter('uVis',     0.0);
    m.setParameter('uGlass',   glass ? 1.0 : 0.0);
    m.setParameter('uTime',    0.0);
    m.setParameter('uNight',   blackTex);
    m.setParameter('uNightK',  0.0);
    m.setParameter('uExplode', 0.0);
    m.setParameter('uSel',     0.0);
    m.setParameter('uSpread',  52.0);
    m.setParameter('uStep',    7.0);
    m.setParameter('uActive',  3.0);
    m.setParameter('uOthers',  0.0);
    m.update();
    return m;
  };

  const bodyMat = makeMat(0);
  const glassMat = makeMat(1);
  const mats = [bodyMat, glassMat];

  /* ---- Blueprint overlay (gold center axis + cyan cut rings) ---- */
  const RING_SEGS = 48;
  const bpVerts = 2 + (SECTION_N - 1) * RING_SEGS * 2;
  const bpPos = new Float32Array(bpVerts * 3);
  const bpKind = new Float32Array(bpVerts);
  const bpMesh = new pc.Mesh(device);
  bpMesh.setPositions(bpPos, 3);
  bpMesh.setVertexStream(pc.SEMANTIC_TEXCOORD0, bpKind, 1);
  bpMesh.update(pc.PRIMITIVE_LINES);

  const bpMat = new pc.ShaderMaterial({
    uniqueName: 'halcyon-anatomy-bp',
    attributes: { aPosition: pc.SEMANTIC_POSITION, aKind: pc.SEMANTIC_TEXCOORD0 },
    vertexGLSL: bpVert,
    fragmentGLSL: bpFrag,
  });
  bpMat.cull = pc.CULLFACE_NONE;
  bpMat.depthWrite = false;
  bpMat.blendType = pc.BLEND_ADDITIVE;
  bpMat.setParameter('uAlpha', 0.0);
  bpMat.setParameter('uGold',  GOLD);
  bpMat.setParameter('uCyan',  CYAN);
  bpMat.update();

  const bpNode = new pc.Entity('anatomy-blueprint');
  root.addChild(bpNode);
  const bpMI = new pc.MeshInstance(bpMesh, bpMat, bpNode);
  bpMI.cull = false;
  bpMI.visible = false;
  bpMI.drawOrder = 14;
  worldLayer.addMeshInstances([bpMI]);

  let loaded = false;
  let loading = false;
  const meta = {}; // key -> { center: [cx, cz], height, radius, bounds }
  const landmarkMIs = [];
  const camPosArr = new Float32Array(3);

  function addMeshEntity(name, data, mat) {
    if (!data.positions.length) return;
    const mesh = makePCMesh(device, data);
    const mi = new pc.MeshInstance(mesh, mat);
    mi.cull = false;
    const e = new pc.Entity(name);
    e.addComponent('render', { meshInstances: [mi] });
    root.addChild(e);
    landmarkMIs.push(mi);
  }

  async function load(base) {
    if (loaded || loading) return;
    loading = true;
    const files = {
      klcc:     'klcc.json',
      district: 'klcc_district.json',
      menara:   'menara_kl.json',
      merdeka:  'merdeka118.json',
      exchange: 'exchange106.json',
    };
    const jobs = Object.entries(files).map(([k, f]) =>
      fetchJSON(`${base}${f}`, () => {}).then((j) => [k, j]).catch(() => [k, null])
    );
    const [results, imgR] = await Promise.all([
      Promise.all(jobs),
      loadTexImage(`${base}facade_night.jpg`).catch(() => null),
    ]);
    const map = Object.fromEntries(results);

    if (imgR) {
      nightTex = new pc.Texture(device, {
        width: imgR.naturalWidth, height: imgR.naturalHeight,
        format: pc.PIXELFORMAT_RGBA8, mipmaps: true,
        minFilter: pc.FILTER_LINEAR_MIPMAP_LINEAR, magFilter: pc.FILTER_LINEAR,
        anisotropy: 8, addressU: pc.ADDRESS_REPEAT, addressV: pc.ADDRESS_REPEAT,
      });
      nightTex.setSource(imgR);
      mats.forEach((m) => { m.setParameter('uNight', nightTex); m.setParameter('uNightK', 1.0); });
    }

    // Build district mesh
    if (map.district) {
      const q = b64(map.district.positions, Int16Array);
      const dpos = new Float32Array(q.length);
      for (let i = 0; i < q.length; i++) dpos[i] = q[i] * map.district.scale;
      const keepIdx = clearPlots(dpos, b64(map.district.indices, Uint16Array), PLOTS);
      const dData = buildMeshData(dpos, keepIdx, { landmarkId: -1 });
      addMeshEntity('kl-district', dData, bodyMat);
    }

    // Build all 4 hero landmarks with Sutherland-Hodgman Y-plane band clipping
    for (const key of LANDMARK_KEYS) {
      const j = map[key];
      if (!j) continue;
      const info = LANDMARK_INFO[key];
      const L = LANDMARKS[key];
      const rawPos = b64(j.positions, Float32Array);
      const bIdx = b64(j.body, Uint16Array);
      const gIdx = b64(j.glass, Uint16Array);

      const bodyData = buildMeshData(rawPos, bIdx, {
        landmarkId: info.id, bounds: info.bounds, height: j.height, rotY: L.ry, tx: L.x, tz: L.z,
      });
      const glassData = buildMeshData(rawPos, gIdx, {
        landmarkId: info.id, bounds: info.bounds, height: j.height, rotY: L.ry, tx: L.x, tz: L.z,
      });

      addMeshEntity(`lm-${key}-body`, bodyData, bodyMat);
      addMeshEntity(`lm-${key}-glass`, glassData, glassMat);

      // Compute true horizontal center & footprint radius for camera framing and blueprint rings
      let sx = 0, sz = 0, cnt = 0;
      for (const e of bodyData.ext) { if (e.n) { sx += e.sx / e.n; sz += e.sz / e.n; cnt++; } }
      const cx = cnt ? sx / cnt : L.x;
      const cz = cnt ? sz / cnt : L.z;
      let maxR = 45;
      for (let i = 0; i < bodyData.positions.length; i += 3) {
        const rr = Math.hypot(bodyData.positions[i] - cx, bodyData.positions[i + 2] - cz);
        if (rr > maxR && rr < 180) maxR = rr;
      }
      meta[key] = { center: [cx, cz], height: j.height, radius: Math.min(maxR * 1.15, 115), bounds: info.bounds };
    }

    loaded = true;
    loading = false;
  }

  const _tmpLocal = new pc.Vec3();
  const _worldMat = new pc.Mat4();

  function localToWorld(lx, ly, lz, out = new pc.Vec3()) {
    root.syncHierarchy();
    _worldMat.copy(root.getWorldTransform());
    _tmpLocal.set(lx, ly, lz);
    return _worldMat.transformPoint(_tmpLocal, out);
  }

  function updateBlueprint(key, explode, spread) {
    const m = meta[key];
    const show = loaded && !!m && explode > 0.04;
    bpMI.visible = show;
    if (!show) return;

    const [cx, cz] = m.center;
    const topY = m.height + spread * (SECTION_N - 1) * explode + 48;

    // Segment 0: vertical gold centerline axis
    bpPos[0] = cx; bpPos[1] = -8;   bpPos[2] = cz; bpKind[0] = 0;
    bpPos[3] = cx; bpPos[4] = topY; bpPos[5] = cz; bpKind[1] = 0;

    // Cyan horizontal cut rings at each interior band boundary
    let o = 2;
    const rad = m.radius;
    for (let b = 1; b < SECTION_N; b++) {
      const y = m.bounds[b] * m.height + (b - 0.5) * spread * explode;
      for (let s = 0; s < RING_SEGS; s++) {
        const a0 = (s / RING_SEGS) * Math.PI * 2;
        const a1 = ((s + 1) / RING_SEGS) * Math.PI * 2;
        bpPos[o * 3]     = cx + Math.cos(a0) * rad;
        bpPos[o * 3 + 1] = y;
        bpPos[o * 3 + 2] = cz + Math.sin(a0) * rad;
        bpKind[o] = 1;
        o++;
        bpPos[o * 3]     = cx + Math.cos(a1) * rad;
        bpPos[o * 3 + 1] = y;
        bpPos[o * 3 + 2] = cz + Math.sin(a1) * rad;
        bpKind[o] = 1;
        o++;
      }
    }

    bpMat.setParameter('uAlpha', Math.min(1, explode * 1.4));
    bpMesh.setPositions(bpPos, 3);
    bpMesh.setVertexStream(pc.SEMANTIC_TEXCOORD0, bpKind, 1);
    bpMesh.update(pc.PRIMITIVE_LINES);
  }

  return {
    load,
    isLoaded() { return loaded; },
    getMeta(key) { return meta[key] || null; },
    localToWorld,
    getLandmarkWorldFocus(key, activeBand, explode, spread = 52, out = new pc.Vec3()) {
      const m = meta[key] || meta.klcc;
      if (!m) return localToWorld(0, 200, 0, out);
      const frac = activeBand >= 0
        ? (m.bounds[activeBand] + m.bounds[activeBand + 1]) * 0.5
        : 0.45;
      const y = frac * m.height + (activeBand >= 0 ? activeBand : 3.2) * spread * explode;
      return localToWorld(m.center[0], y, m.center[1], out);
    },
    update(time, camPos, { vis = 0, landmarkKey = 'klcc', explode = 0, activeBand = 3, others = 0, spread = 52 } = {}) {
      const show = loaded && vis > 0.01;
      root.enabled = show;
      if (!show) {
        bpMI.visible = false;
        return;
      }
      const info = LANDMARK_INFO[landmarkKey] || LANDMARK_INFO.klcc;
      camPosArr[0] = camPos.x; camPosArr[1] = camPos.y; camPosArr[2] = camPos.z;
      for (const m of mats) {
        m.setParameter('uCamPos',  camPosArr);
        m.setParameter('uVis',     vis);
        m.setParameter('uTime',    time);
        m.setParameter('uSel',     info.id);
        m.setParameter('uExplode', explode);
        m.setParameter('uSpread',  spread);
        m.setParameter('uStep',    SECTION_N - 1);
        m.setParameter('uActive',  activeBand);
        m.setParameter('uOthers',  others);
      }
      updateBlueprint(landmarkKey, explode * vis, spread);
    },
    destroy() {
      blackTex.destroy();
      if (nightTex) nightTex.destroy();
    },
  };
}
