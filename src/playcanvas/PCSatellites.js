import * as pc from 'playcanvas';
import { CYAN, GOLD } from '../palette.js';

/*
 * Three NASA satellite GLB models (GPM, TRMM, AIM) + pulsing city ground beams.
 *
 * Upgraded with Mirage + 7ymera.github.io satellite engineering:
 *   • Auto-classified PBR materials (photovoltaic solar-cell procedural grid texture, gold foil,
 *     machined alloy, dark thermal panels) + 3-point orbital studio rig (Sun key, cool rim, Earth bounce)
 *   • Mirage intro fly-in + weighted orbital sway + mouse-parallax tilt
 *   • Cursor-driven DataScan X-ray ghost pass: sweeping your pointer across the hero satellite
 *     carves an FBM-edged trailing scan capsule revealing cyan structural creases, Fresnel edges,
 *     and scanline hatching right through the spacecraft hull.
 */

const FILES = {
  gpm:  { url: 'gpm.glb',  bytes: 2257008, size: 42, city: 'Kuala Lumpur',  gold: true,  label: 'GPM CORE OBSERVATORY' },
  trmm: { url: 'trmm.glb', bytes: 195804,  size: 28, city: 'Kota Kinabalu', gold: true,  label: 'TRMM ORBITAL RADAR' },
  aim:  { url: 'aim.glb',  bytes: 323372,  size: 24, city: 'London',        gold: false, label: 'AIM MESOSPHERE PROBE' },
};

export const satBytes = (lite) =>
  lite ? FILES.trmm.bytes + FILES.aim.bytes : FILES.gpm.bytes + FILES.trmm.bytes + FILES.aim.bytes;

const HERO_RELEASE = 0.14;
const SEG = 28;
const TRAIL = 10;

const beamVert = /* glsl */ `
  attribute vec3 aPosition;
  attribute float aT;
  attribute float aSeed;
  attribute float aGold;
  uniform mat4 matrix_model;
  uniform mat4 matrix_viewProjection;
  varying float vT;
  varying float vSeed;
  varying float vGold;
  void main() {
    vT = aT; vSeed = aSeed; vGold = aGold;
    gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0);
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
    float a = 0.24 + trail * 1.15 + exp(-tq * tq) * 2.5;
    gl_FragColor = vec4(mix(uCyan, uGold, vGold) * a * uVis, 1.0);
  }
`;

/* ---- DataScan X-ray ghost pass (additive structural scan inside cursor trail) ---- */
const xrayVert = /* glsl */ `
  attribute vec3 aPosition;
  attribute vec3 aNormal;
  uniform mat4 matrix_model;
  uniform mat4 matrix_viewProjection;
  varying vec3 vWorld;
  varying vec3 vNormal;
  void main() {
    vec4 w = matrix_model * vec4(aPosition, 1.0);
    vWorld = w.xyz;
    vNormal = normalize(mat3(matrix_model) * aNormal);
    gl_Position = matrix_viewProjection * w;
  }
`;

const xrayFrag = /* glsl */ `
  uniform vec4 uTrail[${TRAIL}];
  uniform vec2 uRes;
  uniform vec3 uCamPos;
  uniform vec3 uCyan;
  uniform vec3 uGold;
  uniform float uTime;
  uniform float uOn;
  varying vec3 vWorld;
  varying vec3 vNormal;

  float sc_h(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float sc_n(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(sc_h(i), sc_h(i + vec2(1.0, 0.0)), f.x),
      mix(sc_h(i + vec2(0.0, 1.0)), sc_h(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }
  float sc_fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * sc_n(p); p = p * 2.02 + 7.1; a *= 0.5; }
    return v;
  }

  void main() {
    if (uOn < 0.5) discard;
    vec2 scr = gl_FragCoord.xy / max(uRes, vec2(1.0));
    float asp = uRes.x / max(uRes.y, 1.0);
    float warp = (sc_fbm(scr * 3.0 + vec2(uTime * 0.14, uTime * 0.09)) - 0.5) * 0.22;

    float m = 0.0;
    for (int i = 0; i < ${TRAIL - 1}; i++) {
      vec4 a = uTrail[i];
      vec4 b = uTrail[i + 1];
      if (a.z <= 0.001 || b.z <= 0.001) continue;
      vec2 pa = scr - a.xy; pa.x *= asp;
      vec2 ba = b.xy - a.xy; ba.x *= asp;
      float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
      float dist = length(pa - ba * h);
      float rad = mix(a.w, b.w, h);
      float st = mix(a.z, b.z, h);
      float r = dist / max(rad, 1e-4) + warp;
      m = max(m, (1.0 - smoothstep(0.55, 1.0, r)) * st);
    }
    if (m < 0.02) discard;

    vec3 n = normalize(vNormal);
    if (!gl_FrontFacing) n = -n;
    vec3 V = normalize(uCamPos - vWorld);
    float fres = pow(1.0 - clamp(abs(dot(n, V)), 0.0, 1.0), 2.0);
    float crease = clamp((length(fwidth(n)) - 0.02) * 10.0, 0.0, 1.0);
    float hatch = 0.55 + 0.45 * sin(gl_FragCoord.y * 1.4 + uTime * 4.0);
    // Glowing perimeter ring at scan boundary
    float rim = smoothstep(0.04, 0.25, m) * (1.0 - smoothstep(0.25, 0.65, m));

    vec3 col = uCyan * (0.14 + fres * 0.95 + crease * 1.35) * hatch + mix(uCyan, uGold, 0.35) * rim * 1.8;
    float alpha = clamp(m * (0.35 + fres * 0.65 + crease * 0.75 + rim * 0.8), 0.0, 0.95);
    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

/* ---- Procedural photovoltaic solar-cell texture (512x512) ---- */
function createSolarCellTexture(device) {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#071336';
  ctx.fillRect(0, 0, S, S);

  const cols = 8, rows = 16;
  const cw = S / cols, ch = S / rows;
  for (let r = 0; r < rows; r++) {
    for (let k = 0; k < cols; k++) {
      const h = Math.sin(r * 12.9898 + k * 78.233) * 43758.5453;
      const tone = h - Math.floor(h);
      const b = Math.round(68 + tone * 58);
      const g = Math.round(24 + tone * 26);
      const rd = Math.round(8 + tone * 14);
      ctx.fillStyle = `rgb(${rd},${g},${b})`;
      ctx.fillRect(k * cw + 2, r * ch + 1.5, cw - 4, ch - 3);

      // Subtle micro-finger bus lines inside each cell
      ctx.fillStyle = 'rgba(130, 175, 235, 0.14)';
      for (let f = 1; f < 4; f++) {
        ctx.fillRect(k * cw + 3, r * ch + (ch * f) / 4, cw - 6, 0.8);
      }
    }
  }
  // Crisp silver cell grid & heavy busbars
  ctx.strokeStyle = 'rgba(175, 205, 245, 0.55)';
  ctx.lineWidth = 2;
  for (let k = 0; k <= cols; k++) { ctx.beginPath(); ctx.moveTo(k * cw, 0); ctx.lineTo(k * cw, S); ctx.stroke(); }
  ctx.lineWidth = 1.4;
  for (let r = 0; r <= rows; r++) { ctx.beginPath(); ctx.moveTo(0, r * ch); ctx.lineTo(S, r * ch); ctx.stroke(); }

  const tex = new pc.Texture(device, {
    width: S, height: S, format: pc.PIXELFORMAT_RGBA8, mipmaps: true,
    minFilter: pc.FILTER_LINEAR_MIPMAP_LINEAR, magFilter: pc.FILTER_LINEAR,
    anisotropy: 8, addressU: pc.ADDRESS_REPEAT, addressV: pc.ADDRESS_REPEAT,
  });
  tex.setSource(c);
  return tex;
}

function classifyMaterial(name) {
  const n = String(name || '').toLowerCase();
  if (/solar.*(back|edge)|white.?back|solar.?(small|parts)/.test(n)) return 'panel';
  if (/solar|panel ?\d|blue_surf|array|wing/.test(n)) return 'cell';
  if (/gold|bronze|orange|brown|foil|kapton/.test(n)) return 'gold';
  if (/silver|reflector|dish|rail|lens|glass|microwave|virs|ceres|imager|antenna/.test(n)) return 'metal';
  if (/black|dark|grey|gray/.test(n)) return 'dark';
  return 'paint';
}

function enhancePBR(entity, solarTex) {
  const seen = new Set();
  for (const r of entity.findComponents('render')) {
    for (const mi of r.meshInstances) {
      const mat = mi.material;
      if (!mat || seen.has(mat)) continue;
      seen.add(mat);
      if (!(mat instanceof pc.StandardMaterial)) continue;

      const kind = classifyMaterial(mat.name || mi.node?.name);
      mat.useMetalness = true;

      if (kind === 'cell') {
        mat.diffuse.set(0.75, 0.85, 1.0);
        mat.diffuseMap = solarTex;
        mat.diffuseMapTiling.set(4, 4);
        mat.metalness = 0.72;
        mat.gloss = 0.82;
        mat.emissive.set(0.02, 0.06, 0.16);
      } else if (kind === 'gold') {
        mat.diffuse.set(0.95, 0.74, 0.28);
        mat.metalness = 0.92;
        mat.gloss = 0.76;
        mat.emissive.set(0.06, 0.04, 0.01);
      } else if (kind === 'metal') {
        mat.diffuse.set(0.84, 0.89, 0.96);
        mat.metalness = 0.88;
        mat.gloss = 0.86;
      } else if (kind === 'dark') {
        mat.diffuse.set(0.14, 0.17, 0.24);
        mat.metalness = 0.55;
        mat.gloss = 0.62;
      } else {
        mat.metalness = 0.35;
        mat.gloss = 0.68;
      }
      mat.update();
    }
  }
}

function attachXrayOverlay(entity, xrayMat, worldLayer) {
  const ghostMIs = [];
  try {
    for (const r of entity.findComponents('render')) {
      for (const mi of r.meshInstances) {
        if (!mi.mesh) continue;
        // Add directly to worldLayer — NEVER reassign r.meshInstances (PlayCanvas destroys originals!)
        const gmi = new pc.MeshInstance(mi.mesh, xrayMat, mi.node);
        gmi.drawOrder = 12;
        gmi.cull = false;
        gmi.visible = false;
        ghostMIs.push(gmi);
      }
    }
    if (ghostMIs.length) worldLayer.addMeshInstances(ghostMIs);
  } catch (err) {
    console.warn('DataScan overlay skipped.', err);
  }
  return ghostMIs;
}

function boundsOf(entity) {
  const box = new pc.BoundingBox();
  let any = false;
  for (const r of entity.findComponents('render')) {
    for (const mi of r.meshInstances) {
      if (any) box.add(mi.aabb);
      else { box.copy(mi.aabb); any = true; }
    }
  }
  return any ? box : null;
}

function smoothstep(x, e0, e1) {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

export function createSatellites(app, { reduced, lite = false, viewPoint, groundPoint }) {
  const device = app.graphicsDevice;
  const worldLayer = app.scene.layers.getLayerById(pc.LAYERID_WORLD);
  let isReduced = reduced;

  const sats = [];
  let heroSat = null;
  let beamsMesh = null, beamsMI = null, beamMat = null, positions = null;
  const solarTex = createSolarCellTexture(device);

  /* ---- 3-point orbital studio rig (Sun key + cool rim + blue Earth bounce) ---- */
  const sun = new pc.Entity('sat-sun');
  sun.addComponent('light', { type: 'directional', color: new pc.Color(1.0, 0.96, 0.88), intensity: 2.0 });
  app.root.addChild(sun);

  const rim = new pc.Entity('sat-rim');
  rim.addComponent('light', { type: 'directional', color: new pc.Color(0.38, 0.78, 1.0), intensity: 1.15 });
  app.root.addChild(rim);

  const bounce = new pc.Entity('sat-earth-bounce');
  bounce.addComponent('light', { type: 'directional', color: new pc.Color(0.22, 0.50, 1.0), intensity: 0.72 });
  app.root.addChild(bounce);

  app.scene.ambientLight = new pc.Color(0.24, 0.30, 0.44);

  /* ---- DataScan X-ray material & trail state ---- */
  const trailData = new Float32Array(TRAIL * 4);
  const resArr = new Float32Array(2);
  const camPosArr = new Float32Array(3);

  const xrayMat = new pc.ShaderMaterial({
    uniqueName: 'halcyon-sat-xray',
    attributes: { aPosition: pc.SEMANTIC_POSITION, aNormal: pc.SEMANTIC_NORMAL },
    vertexGLSL: xrayVert,
    fragmentGLSL: xrayFrag,
  });
  xrayMat.cull = pc.CULLFACE_NONE;
  xrayMat.depthWrite = false;
  xrayMat.blendType = pc.BLEND_ADDITIVE;
  xrayMat.setParameter('uTrail[0]', trailData);
  xrayMat.setParameter('uRes',      resArr);
  xrayMat.setParameter('uCamPos',   camPosArr);
  xrayMat.setParameter('uCyan',     CYAN);
  xrayMat.setParameter('uGold',     GOLD);
  xrayMat.setParameter('uTime',     0.0);
  xrayMat.setParameter('uOn',       0.0);
  xrayMat.update();

  let ghostMIs = [];
  const samples = [];
  let hx = 0.5, hy = 0.5, scanAct = 0, scanEnergy = 0, lastSample = 0, prevMx = 0, prevMy = 0;

  async function load(base, onBytes) {
    const dracoBase = base.replace(/models\/$/, '');
    pc.WasmModule.setConfig('DracoDecoderModule', {
      glueUrl:       `${dracoBase}draco/draco_wasm_wrapper.js`,
      wasmUrl:       `${dracoBase}draco/draco_decoder.wasm`,
      jsFallbackUrl: `${dracoBase}draco/draco_decoder.js`,
    });

    const keys = lite ? ['trmm', 'aim'] : ['gpm', 'trmm', 'aim'];
    const heroKey = lite ? 'aim' : 'gpm';
    const got = {};
    const sum = () => Object.values(got).reduce((a, b) => a + b, 0);

    const loaded = await Promise.allSettled(keys.map((key) => new Promise((resolve, reject) => {
      const cfg = FILES[key];
      const asset = new pc.Asset(key, 'container', { url: `${base}${cfg.url}` });
      app.assets.add(asset);
      asset.on('progress', (bytes) => { got[key] = Math.min(bytes || 0, cfg.bytes); onBytes(sum()); });
      asset.on('load', () => resolve([key, asset]));
      asset.on('error', (err) => reject(new Error(`${key}: ${err}`)));
      app.assets.load(asset);
    })));

    for (const r of loaded) {
      if (r.status === 'rejected') { console.warn('Satellite failed to load.', r.reason); continue; }
      const [key, asset] = r.value;
      const cfg = FILES[key];
      const model = asset.resource?.instantiateRenderEntity();
      if (!model) continue;

      try { enhancePBR(model, solarTex); } catch (err) { console.warn('PBR enhance skipped.', err); }

      app.root.addChild(model);
      model.syncHierarchy();
      const box = boundsOf(model);
      app.root.removeChild(model);
      if (!box) continue;

      const he = box.halfExtents;
      const k = cfg.size / (2 * Math.max(he.x, he.y, he.z, 1e-6));
      const cur = model.getLocalScale();
      const p0 = model.getLocalPosition().clone();
      model.setLocalScale(cur.x * k, cur.y * k, cur.z * k);
      model.setLocalPosition((p0.x - box.center.x) * k, (p0.y - box.center.y) * k, (p0.z - box.center.z) * k);

      const holder = new pc.Entity(`sat-${key}`);
      holder.addChild(model);
      app.root.addChild(holder);

      const hero = key === heroKey;
      if (hero) {
        ghostMIs = attachXrayOverlay(model, xrayMat, worldLayer);
      }

      const sat = {
        key, label: cfg.label, holder, hero, gold: cfg.gold,
        spin: 0.09 + Math.random() * 0.05,
        fixed: null, ground: groundPoint(cfg.city),
        yaw: hero ? 0.45 : Math.random() * 6,
      };
      if (!hero) {
        const side = key === 'trmm' ? 1 : -1;
        sat.fixed = viewPoint(key === 'trmm' ? 0.22 : 0.36, 17 * side, 2.5, 140);
      } else {
        heroSat = sat;
      }
      sats.push(sat);
      got[key] = cfg.bytes;
      onBytes(sum());
    }

    if (sats.length) buildBeams();
    onBytes(satBytes(lite));
  }

  function buildBeams() {
    const n = sats.length;
    const vcount = n * SEG * 2;
    positions = new Float32Array(vcount * 3);
    const t = new Float32Array(vcount), seed = new Float32Array(vcount), gold = new Float32Array(vcount);
    sats.forEach((s, i) => {
      for (let j = 0; j < SEG; j++) {
        const o = (i * SEG + j) * 2;
        t[o] = j / SEG; t[o + 1] = (j + 1) / SEG;
        seed[o] = seed[o + 1] = i * 0.31;
        gold[o] = gold[o + 1] = s.gold ? 1 : 0;
      }
    });

    beamsMesh = new pc.Mesh(device);
    beamsMesh.setPositions(positions, 3);
    beamsMesh.setVertexStream(pc.SEMANTIC_TEXCOORD0, t, 1);
    beamsMesh.setVertexStream(pc.SEMANTIC_TEXCOORD1, seed, 1);
    beamsMesh.setVertexStream(pc.SEMANTIC_TEXCOORD2, gold, 1);
    beamsMesh.update(pc.PRIMITIVE_LINES);

    beamMat = new pc.ShaderMaterial({
      uniqueName: 'halcyon-beam',
      attributes: {
        aPosition: pc.SEMANTIC_POSITION,
        aT:        pc.SEMANTIC_TEXCOORD0,
        aSeed:     pc.SEMANTIC_TEXCOORD1,
        aGold:     pc.SEMANTIC_TEXCOORD2,
      },
      vertexGLSL: beamVert,
      fragmentGLSL: beamFrag,
    });
    beamMat.cull = pc.CULLFACE_NONE;
    beamMat.depthWrite = false;
    beamMat.blendType = pc.BLEND_ADDITIVE;
    beamMat.setParameter('uTime', 0);
    beamMat.setParameter('uVis', 1);
    beamMat.setParameter('uCyan', CYAN);
    beamMat.setParameter('uGold', GOLD);
    beamMat.update();

    const node = new pc.GraphNode('beams');
    beamsMI = new pc.MeshInstance(beamsMesh, beamMat, node);
    beamsMI.cull = false;
    worldLayer.addMeshInstances([beamsMI]);
  }

  const _a = new pc.Vec3(), _b = new pc.Vec3();
  const _scr = new pc.Vec3();
  const _heroPos = new pc.Vec3();
  let heroScreen = { nx: 0.55, ny: 0.55, visible: false };
  let isScanning = false;

  function updateLights(sunDir, camPos) {
    sun.setPosition(sunDir.x * 1000, sunDir.y * 1000, sunDir.z * 1000);
    sun.lookAt(pc.Vec3.ZERO);
    sun.rotateLocal(90, 0, 0);

    // Cool rim light opposite the sun for crisp metallic edge definition
    rim.setPosition(-sunDir.x * 1000 + 300, -sunDir.y * 500 + 400, -sunDir.z * 1000);
    rim.lookAt(pc.Vec3.ZERO);
    rim.rotateLocal(90, 0, 0);

    // Blue Earth-bounce radiating outward from the planet centre
    bounce.setPosition(0, 0, 0);
    bounce.lookAt(camPos);
    bounce.rotateLocal(90, 0, 0);
  }

  function updateScan(time, dt, vis, camera, camPos, mx, my, pointerActive) {
    const canScan = vis > 0.25 && pointerActive && heroScreen.visible && !isReduced;
    const tx = mx * 0.5 + 0.5;
    const ty = my * 0.5 + 0.5; // GL bottom-left origin matches mouse._y (-1 bottom .. +1 top)

    const nearHero = Math.hypot(tx - heroScreen.nx, ty - heroScreen.ny) < 0.34;
    const moving = Math.hypot(mx - prevMx, my - prevMy) > 0.002;
    prevMx = mx; prevMy = my;

    const k = 1 - Math.exp(-dt / 0.06);
    hx += (tx - hx) * k;
    hy += (ty - hy) * k;

    const spd = Math.hypot(tx - hx, ty - hy) / Math.max(dt, 0.004);
    scanEnergy += (Math.min(1, spd * 1.4) - scanEnergy) * (1 - Math.exp(-dt / 0.35));

    const want = canScan && (nearHero || moving);
    scanAct = Math.max(0, Math.min(1, scanAct + (want ? dt / 0.16 : -dt / 0.85)));
    const strength = scanAct * scanAct * (3 - 2 * scanAct) * vis;
    const rad = (0.095 + 0.065 * scanEnergy) * (0.55 + 0.45 * scanAct);

    if (time - lastSample > 0.04 && strength > 0.03) {
      lastSample = time;
      samples.unshift({ x: hx, y: hy, s: strength, r: rad, t: time });
    }
    while (samples.length && (time - samples[samples.length - 1].t > 0.65 || samples.length > TRAIL - 1)) {
      samples.pop();
    }

    trailData[0] = hx; trailData[1] = hy; trailData[2] = strength; trailData[3] = rad;
    for (let i = 1; i < TRAIL; i++) {
      const sm = samples[i - 1];
      if (!sm) {
        trailData[i * 4] = trailData[i * 4 + 1] = trailData[i * 4 + 2] = trailData[i * 4 + 3] = 0;
        continue;
      }
      const age = (time - sm.t) / 0.65;
      const f = Math.max(0, 1 - age);
      trailData[i * 4]     = sm.x;
      trailData[i * 4 + 1] = sm.y;
      trailData[i * 4 + 2] = sm.s * f * f * (3 - 2 * f);
      trailData[i * 4 + 3] = sm.r * (1 - 0.35 * age);
    }

    const on = strength > 0.015 && ghostMIs.length > 0;
    isScanning = on && nearHero && strength > 0.25;
    for (let i = 0; i < ghostMIs.length; i++) ghostMIs[i].visible = on;
    if (!on) return;

    resArr[0] = device.width;
    resArr[1] = device.height;
    camPosArr[0] = camPos.x; camPosArr[1] = camPos.y; camPosArr[2] = camPos.z;
    xrayMat.setParameter('uTrail[0]', trailData);
    xrayMat.setParameter('uRes',      resArr);
    xrayMat.setParameter('uCamPos',   camPosArr);
    xrayMat.setParameter('uTime',     time);
    xrayMat.setParameter('uOn',       1.0);
  }

  function update(time, dt, p, sunDir, { intro = 1, camera = null, camPos = pc.Vec3.ZERO, mx = 0, my = 0, pointerActive = false } = {}) {
    updateLights(sunDir, camPos);

    if (!beamMat) return;
    const vis = 1 - smoothstep(p, 0.34, 0.56);
    const show = vis > 0.01;
    for (const s of sats) s.holder.enabled = show;
    if (beamsMI) beamsMI.visible = show;
    if (!show) {
      heroScreen.visible = false;
      isScanning = false;
      for (let i = 0; i < ghostMIs.length; i++) ghostMIs[i].visible = false;
      return;
    }

    beamMat.setParameter('uTime', time);
    beamMat.setParameter('uVis', vis * smoothstep(intro, 0.25, 1.0));

    const portrait = window.innerWidth < window.innerHeight;
    for (const s of sats) {
      if (s.hero) {
        // Mirage swoop-in from off-frame right/behind when intro goes 0 -> 1
        const arr = smoothstep(intro, 0.0, 1.0);
        const swoopX = (1 - arr) * 42;
        const swoopY = (1 - arr) * -22;
        const swoopZ = (1 - arr) * 75;
        const bob = isReduced ? 0 : Math.sin(time * 0.65) * 1.1;
        viewPoint(
          Math.min(p, HERO_RELEASE),
          (portrait ? 0 : 7.0) + swoopX + (isReduced ? 0 : mx * -2.4),
          2.8 + bob + swoopY + (isReduced ? 0 : my * -1.6),
          58 + swoopZ,
          _a,
        );
        s.holder.setPosition(_a);
        _heroPos.copy(_a);

        // Weighted Mirage orbital attitude sway + mouse tilt
        const sw = isReduced ? 0 : time;
        const rx = 14 + Math.sin(sw * 0.24) * 5 + (isReduced ? 0 : my * 9);
        const ry = -32 + Math.sin(sw * 0.17) * 18 + (isReduced ? 0 : mx * 16) + p * 85;
        const rz = 22 + Math.sin(sw * 0.19) * 4;
        s.holder.setLocalEulerAngles(rx, ry, rz);
      } else {
        s.holder.setPosition(s.fixed);
        if (!isReduced) {
          s.yaw += s.spin * dt * 57.29578;
          s.holder.setLocalEulerAngles(18, s.yaw, -12);
        }
      }
    }

    // Project hero satellite to screen space for Halo lens flare & DataScan
    if (heroSat && camera) {
      camera.worldToScreen(_heroPos, _scr);
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      heroScreen = {
        nx: _scr.x / w,
        ny: 1 - _scr.y / h,
        visible: _scr.z > 0 && vis > 0.05 && intro > 0.15,
      };
    } else {
      heroScreen.visible = false;
    }

    updateScan(time, dt, vis * smoothstep(intro, 0.4, 1.0), camera, camPos, mx, my, pointerActive);

    // Update live beams from each satellite to its ground city
    sats.forEach((s, i) => {
      const sp = s.holder.getPosition();
      for (let j = 0; j < SEG; j++) {
        const o = (i * SEG + j) * 6;
        _b.lerp(sp, s.ground, j / SEG);
        positions[o] = _b.x; positions[o + 1] = _b.y; positions[o + 2] = _b.z;
        _b.lerp(sp, s.ground, (j + 1) / SEG);
        positions[o + 3] = _b.x; positions[o + 4] = _b.y; positions[o + 5] = _b.z;
      }
    });
    beamsMesh.setPositions(positions, 3);
    beamsMesh.update(pc.PRIMITIVE_LINES);
  }

  return {
    load,
    update,
    setReduced(r) { isReduced = r; },
    setLightsEnabled(on) {
      sun.enabled = on;
      rim.enabled = on;
      bounce.enabled = on;
    },
    getHeroPos() { return heroSat ? _heroPos : null; },
    getHeroScreen() { return heroScreen; },
    isScanning() { return isScanning; },
    getHeroLabel() { return heroSat ? heroSat.label : ''; },
    destroy() { solarTex.destroy(); },
  };
}
