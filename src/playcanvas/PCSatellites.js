import * as pc from 'playcanvas';
import { CYAN, GOLD } from '../palette.js';

/*
 * Three NASA satellite GLB models + pulsing beams to cities.
 * Adapted from satellites.js. On phones (`lite`) the heavy GPM model is skipped and AIM is the hero.
 */

const FILES = {
  gpm:  { url: 'gpm.glb',  bytes: 2257008, size: 34, city: 'Kuala Lumpur',  gold: true  },
  trmm: { url: 'trmm.glb', bytes: 195804,  size: 30, city: 'Kota Kinabalu', gold: true  },
  aim:  { url: 'aim.glb',  bytes: 323372,  size: 24, city: 'London',         gold: false },
};
export const satBytes = (lite) =>
  lite ? FILES.trmm.bytes + FILES.aim.bytes : FILES.gpm.bytes + FILES.trmm.bytes + FILES.aim.bytes;

const HERO_RELEASE = 0.1;
const SEG = 28;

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
    float a = 0.28 + trail * 1.2 + exp(-tq * tq) * 2.4;
    gl_FragColor = vec4(mix(uCyan, uGold, vGold) * a * uVis, 1.0);
  }
`;

/** World-space bounds of every mesh under `entity` (null when it has none). */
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

  const sats = [];
  let beamsMesh = null, beamsMI = null, beamMat = null, positions = null;

  // The sun. A directional light shines along its own -Y, so aim that axis at the planet.
  const sun = new pc.Entity('sat-sun');
  sun.addComponent('light', { type: 'directional', color: new pc.Color(1, 0.97, 0.9), intensity: 1.15 });
  app.root.addChild(sun);
  app.scene.ambientLight = new pc.Color(0.22, 0.26, 0.38);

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

      // Measure at scale 1, then scale so the longest side is cfg.size and recentre on the box,
      // so the holder (which moves and spins) turns about the satellite's middle.
      app.root.addChild(model);
      model.syncHierarchy();
      const box = boundsOf(model);
      app.root.removeChild(model);
      if (!box) continue;
      const he = box.halfExtents;
      // The GLB root may carry its own unit-conversion scale, so scale relative to what it has.
      const k = cfg.size / (2 * Math.max(he.x, he.y, he.z, 1e-6));
      const cur = model.getLocalScale();
      const p0 = model.getLocalPosition().clone();
      model.setLocalScale(cur.x * k, cur.y * k, cur.z * k);
      model.setLocalPosition((p0.x - box.center.x) * k, (p0.y - box.center.y) * k, (p0.z - box.center.z) * k);

      const holder = new pc.Entity(`sat-${key}`);
      holder.addChild(model);
      app.root.addChild(holder);

      const hero = key === heroKey;
      const sat = { key, holder, hero, gold: cfg.gold, spin: 0.08 + Math.random() * 0.06, fixed: null, ground: groundPoint(cfg.city) };
      if (!hero) {
        const side = key === 'trmm' ? 1 : -1;
        sat.fixed = viewPoint(key === 'trmm' ? 0.2 : 0.34, 18 * side, 3, 150);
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
      attributes: { aPosition: pc.SEMANTIC_POSITION, aT: pc.SEMANTIC_TEXCOORD0, aSeed: pc.SEMANTIC_TEXCOORD1, aGold: pc.SEMANTIC_TEXCOORD2 },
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
  const _spin = new pc.Quat();
  const Y = new pc.Vec3(0, 1, 0);

  function update(time, dt, p, sunDir) {
    sun.setPosition(sunDir.x * 1000, sunDir.y * 1000, sunDir.z * 1000);
    sun.lookAt(pc.Vec3.ZERO);
    sun.rotateLocal(90, 0, 0);

    if (!beamMat) return; // nothing loaded yet
    const vis = 1 - smoothstep(p, 0.3, 0.55);
    const show = vis > 0.01;
    for (const s of sats) s.holder.enabled = show;
    if (beamsMI) beamsMI.visible = show;
    if (!show) return;
    beamMat.setParameter('uTime', time);
    beamMat.setParameter('uVis', vis);

    for (const s of sats) {
      if (s.hero) {
        viewPoint(Math.min(p, HERO_RELEASE), window.innerWidth < window.innerHeight ? 0 : 8, 2, 66, _a);
        s.holder.setPosition(_a);
      } else {
        s.holder.setPosition(s.fixed);
      }
      if (!reduced) {
        _spin.setFromAxisAngle(Y, s.spin * dt * 57.29578);
        s.holder.setLocalRotation(s.holder.getLocalRotation().mul(_spin));
      }
    }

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

  return { load, update };
}
