import * as pc from 'playcanvas';
import { CITIES, latLonToVec3 } from '../earth.js';
import { CYAN, GOLD } from '../theme.js';

/*
 * Three NASA satellite GLB models + pulsing beams to cities.
 * Adapted from satellites.js.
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

function colorToArr(c) { return [c.r, c.g, c.b]; }

export function createSatellites(app, { R, reduced, viewPoint, groundPoint }) {
  const device = app.graphicsDevice;
  const worldLayer = app.scene.layers.getLayerById(pc.LAYERID_WORLD);

  const sats = [];
  let beamsMesh = null;
  let beamsMI   = null;
  let beamMat   = null;
  let beamsNode = null;

  // sun light that moves with the satellite group
  const sun = new pc.Entity('sat-sun');
  sun.addComponent('light', {
    type: 'directional',
    color: new pc.Color(1, 1, 1),
    intensity: 1.05,
  });
  app.root.addChild(sun);

  async function load(base, onBytes) {
    // Configure Draco decoder
    const dracoBase = base.replace(/models\/$/, '');
    pc.WasmModule.setConfig('DracoDecoderModule', {
      glueUrl:       `${dracoBase}draco/draco_wasm_wrapper.js`,
      wasmUrl:       `${dracoBase}draco/draco_decoder.wasm`,
      jsFallbackUrl: `${dracoBase}draco/draco_decoder.js`,
    });

    const lite = !FILES.gpm;
    const keys = lite ? ['trmm', 'aim'] : ['gpm', 'trmm', 'aim'];
    const got  = {};

    const loaded = await Promise.allSettled(keys.map((key) => new Promise((resolve, reject) => {
      const cfg   = FILES[key];
      const asset = new pc.Asset(key, 'container', { url: `${base}${cfg.url}` });
      app.assets.add(asset);

      asset.on('progress', (bytes) => {
        got[key] = Math.min(bytes || 0, cfg.bytes);
        onBytes(Object.values(got).reduce((a, b) => a + b, 0));
      });

      asset.on('load', () => resolve([key, asset]));
      asset.on('error', reject);

      app.assets.load(asset);
    })));

    for (const r of loaded) {
      if (r.status === 'rejected') {
        console.warn('Satellite failed to load.', r.reason);
        continue;
      }
      const [key, asset] = r.value;
      const cfg  = FILES[key];
      const isHero = key === 'gpm';

      if (!asset.resource) continue;

      const e = asset.resource.instantiateRenderEntity();
      if (!e) continue;

      // Normalize size
      const box = new pc.BoundingBox();
      e.getLocalBounds?.(box) ?? e.children.forEach((c) => {
        if (c.render) {
          c.render.meshInstances.forEach((mi) => box.add(mi.aabb));
        }
      });
      const sizeVec = box.halfExtents;
      const maxDim  = Math.max(sizeVec.x * 2, sizeVec.y * 2, sizeVec.z * 2) || 1;
      const s = cfg.size / maxDim;
      e.setLocalScale(s, s, s);

      app.root.addChild(e);

      const satData = {
        key, entity: e, hero: isHero,
        gold: cfg.gold, city: cfg.city,
        spin: 0.08 + Math.random() * 0.06,
        ground: null,
      };

      if (isHero) {
        satData.heroOffset = [8, 2, 66];
      } else {
        const side = key === 'trmm' ? 1 : -1;
        const p    = key === 'trmm' ? 0.2 : 0.34;
        satData.fixedP    = p;
        satData.fixedPos  = viewPoint(p, 18 * side, 3, 150);
      }

      // Resolve the city target as a THREE.Vector3 → pc.Vec3
      const gp = groundPoint(cfg.city);
      satData.ground = new pc.Vec3(gp.x, gp.y, gp.z);

      sats.push(satData);
      got[key] = cfg.bytes;
      onBytes(Object.values(got).reduce((a, b) => a + b, 0));
    }

    // Build beam geometry for all loaded satellites
    if (sats.length) {
      const n = sats.length;
      const posArr  = new Float32Array(n * SEG * 2 * 3);
      const tArr    = new Float32Array(n * SEG * 2);
      const seedArr = new Float32Array(n * SEG * 2);
      const goldArr = new Float32Array(n * SEG * 2);

      sats.forEach((s, i) => {
        for (let j = 0; j < SEG; j++) {
          const o  = (i * SEG + j) * 2;
          tArr[o]       = j / SEG;
          tArr[o + 1]   = (j + 1) / SEG;
          seedArr[o] = seedArr[o + 1] = i * 0.31;
          goldArr[o] = goldArr[o + 1] = s.gold ? 1 : 0;
        }
      });

      beamsMesh = new pc.Mesh(device);
      beamsMesh.setPositions(posArr, 3);
      beamsMesh.setVertexStream(pc.SEMANTIC_TEXCOORD0, tArr,    1);
      beamsMesh.setVertexStream(pc.SEMANTIC_TEXCOORD1, seedArr, 1);
      beamsMesh.setVertexStream(pc.SEMANTIC_TEXCOORD2, goldArr, 1);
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
      beamMat.setParameter('uTime',  0.0);
      beamMat.setParameter('uVis',   1.0);
      beamMat.setParameter('uCyan',  colorToArr(CYAN));
      beamMat.setParameter('uGold',  colorToArr(GOLD));
      beamMat.update();

      beamsNode = new pc.Entity('beams-node');
      beamsMI   = new pc.MeshInstance(beamsMesh, beamMat, beamsNode);
      beamsMI.cull = false;
      worldLayer.addMeshInstances([beamsMI]);
    }

    onBytes(satBytes(false));
  }

  const _tmp = new pc.Vec3();

  function update(time, dt, p, sunDir) {
    sun.setPosition(sunDir.x * 1000, sunDir.y * 1000, sunDir.z * 1000);
    if (beamMat) beamMat.setParameter('uTime', time);

    const vis = 1 - smoothstep(p, 0.3, 0.55);
    if (beamsMI) beamsMI.visible = vis > 0.01;
    if (beamMat) beamMat.setParameter('uVis', vis);

    sats.forEach((s) => {
      if (s.hero) {
        const pt = viewPoint(Math.min(p, HERO_RELEASE), 0, 2, 66); // simplified hero offset
        s.entity.setPosition(pt.x, pt.y, pt.z);
      } else {
        const fp = s.fixedPos;
        if (fp) s.entity.setPosition(fp.x, fp.y, fp.z);
      }
      if (!reduced) {
        const rot = s.entity.getLocalRotation().clone();
        const dQ  = new pc.Quat().setFromAxisAngle(new pc.Vec3(0, 1, 0), s.spin * dt * 180 / Math.PI);
        rot.mul(dQ);
        s.entity.setLocalRotation(rot);
      }
    });

    if (beamsMesh && sats.length) {
      const positions = new Float32Array(sats.length * SEG * 2 * 3);
      sats.forEach((s, i) => {
        const sp = s.entity.getPosition();
        const gp = s.ground;
        for (let j = 0; j < SEG; j++) {
          const t0 = j / SEG;
          const t1 = (j + 1) / SEG;
          const o  = (i * SEG + j) * 6;
          _tmp.lerp(sp, gp, t0);
          positions[o]     = _tmp.x;
          positions[o + 1] = _tmp.y;
          positions[o + 2] = _tmp.z;
          _tmp.lerp(sp, gp, t1);
          positions[o + 3] = _tmp.x;
          positions[o + 4] = _tmp.y;
          positions[o + 5] = _tmp.z;
        }
      });
      beamsMesh.setPositions(positions, 3);
      beamsMesh.update(pc.PRIMITIVE_LINES);
    }
  }

  return { load, update };
}

function smoothstep(x, edge0, edge1) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}
