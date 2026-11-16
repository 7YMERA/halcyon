import * as pc from 'playcanvas';
import { CITIES, MALAYSIAN_CITIES, latLonToVec3 } from '../earth.js';
import { CYAN, GOLD, ICE } from '../theme.js';

/*
 * City-pair arcs, orbital rings and satellite dots — adapted from network.js.
 * Uses pc.Mesh with PRIMITIVE_LINES + a custom ShaderMaterial.
 */

const PAIRS = [
  ['Kuala Lumpur', 'London'],
  ['Kuala Lumpur', 'Tokyo'],
  ['Kuala Lumpur', 'Sydney'],
  ['Kuala Lumpur', 'Dubai'],
  ['Kuala Lumpur', 'Mumbai'],
  ['Kuala Lumpur', 'Shanghai'],
  ['Singapore', 'San Francisco'],
  ['Tokyo', 'San Francisco'],
  ['London', 'New York'],
  ['New York', 'São Paulo'],
  ['London', 'Lagos'],
  ['Dubai', 'Nairobi'],
  ['Beijing', 'Moscow'],
  ['Sydney', 'Tokyo'],
  ['Mumbai', 'London'],
  ['Johannesburg', 'São Paulo'],
  ['Paris', 'Cairo'],
  ['New York', 'Mexico City'],
  ['Hong Kong', 'Seoul'],
  ['Istanbul', 'Delhi'],
];
const SEGS = 64;

const arcVert = /* glsl */ `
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
    vT = aT;
    vSeed = aSeed;
    vGold = aGold;
    gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0);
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
  attribute vec3 aPosition;
  uniform mat4 matrix_model;
  uniform mat4 matrix_viewProjection;
  uniform float uDpr;
  void main() {
    gl_PointSize = 6.0 * uDpr;
    gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0);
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

function colorToArr(c) { return [c.r, c.g, c.b]; }

export function createNetwork(app, { R, reduced }) {
  const device = app.graphicsDevice;
  const dpr = device.maxPixelRatio || 1;
  const worldLayer = app.scene.layers.getLayerById(pc.LAYERID_WORLD);

  const idx = Object.fromEntries(CITIES.map((c, i) => [c[0], i]));

  /* ---- Arc geometry ------------------------------------------------ */
  const totalVerts = PAIRS.length * SEGS * 2;
  const posArr  = new Float32Array(totalVerts * 3);
  const tArr    = new Float32Array(totalVerts);
  const seedArr = new Float32Array(totalVerts);
  const goldArr = new Float32Array(totalVerts);

  const a = new pc.Vec3(), b = new pc.Vec3(), p = new pc.Vec3(), prev = new pc.Vec3();
  let k = 0, vi = 0;

  PAIRS.forEach(([from, to], n) => {
    const ia = idx[from], ib = idx[to];
    const ca = CITIES[ia], cb = CITIES[ib];

    // latLonToVec3 returns a THREE.Vector3 — adapt it
    const aT = latLonToVec3(ca[1], ca[2]);
    const bT = latLonToVec3(cb[1], cb[2]);
    a.set(aT.x, aT.y, aT.z);
    b.set(bT.x, bT.y, bT.z);

    const ang  = Math.acos(Math.min(1, Math.max(-1, a.dot(b))));
    const h    = R * (0.025 + 0.1 * (ang / Math.PI));
    const gold = ia < MALAYSIAN_CITIES || ib < MALAYSIAN_CITIES ? 1 : 0;
    const seed = (n * 0.37) % 1;

    for (let i = 0; i <= SEGS; i++) {
      const t = i / SEGS;
      const s1 = Math.sin((1 - t) * ang) / Math.sin(ang);
      const s2 = Math.sin(t * ang) / Math.sin(ang);
      p.set(
        a.x * s1 + b.x * s2,
        a.y * s1 + b.y * s2,
        a.z * s1 + b.z * s2,
      );
      const pLen = p.length();
      if (pLen > 0) p.mulScalar(1 / pLen);
      p.mulScalar(R + 8 + Math.sin(Math.PI * t) * h);

      if (i > 0) {
        for (const [q, tt] of [[prev, (i - 1) / SEGS], [p, t]]) {
          posArr[k++] = q.x;
          posArr[k++] = q.y;
          posArr[k++] = q.z;
          tArr[vi]    = tt;
          seedArr[vi] = seed;
          goldArr[vi] = gold;
          vi++;
        }
      }
      prev.set(p.x, p.y, p.z);
    }
  });

  const arcMesh = new pc.Mesh(device);
  arcMesh.setPositions(posArr, 3);
  arcMesh.setVertexStream(pc.SEMANTIC_TEXCOORD0, tArr,    1); // aT
  arcMesh.setVertexStream(pc.SEMANTIC_TEXCOORD1, seedArr, 1); // aSeed
  arcMesh.setVertexStream(pc.SEMANTIC_TEXCOORD2, goldArr, 1); // aGold
  arcMesh.update(pc.PRIMITIVE_LINES);

  const arcMat = new pc.ShaderMaterial({
    uniqueName: 'halcyon-arc',
    attributes: {
      aPosition: pc.SEMANTIC_POSITION,
      aT:        pc.SEMANTIC_TEXCOORD0,
      aSeed:     pc.SEMANTIC_TEXCOORD1,
      aGold:     pc.SEMANTIC_TEXCOORD2,
    },
    vertexGLSL: arcVert,
    fragmentGLSL: arcFrag,
  });
  arcMat.cull = pc.CULLFACE_NONE;
  arcMat.depthWrite = false;
  arcMat.blendType = pc.BLEND_ADDITIVE;
  arcMat.setParameter('uTime',  0.0);
  arcMat.setParameter('uVis',   1.0);
  arcMat.setParameter('uCyan',  colorToArr(CYAN));
  arcMat.setParameter('uGold',  colorToArr(GOLD));
  arcMat.update();

  const arcNode = new pc.Entity('arc-node');
  const arcMI   = new pc.MeshInstance(arcMesh, arcMat, arcNode);
  arcMI.cull = false;
  worldLayer.addMeshInstances([arcMI]);

  /* ---- Orbital rings ----------------------------------------------- */
  const ringDefs = [
    { radius: R + 190, tilt: 0.9,  yaw: 0.3, sats: 6, speed: 0.05  },
    { radius: R + 330, tilt: -0.55, yaw: 1.7, sats: 8, speed: -0.035 },
  ];

  const satMeshes = [];

  const satMat = new pc.ShaderMaterial({
    uniqueName: 'halcyon-sat-dot',
    attributes: { aPosition: pc.SEMANTIC_POSITION },
    vertexGLSL: satVert,
    fragmentGLSL: satFrag,
  });
  satMat.cull = pc.CULLFACE_NONE;
  satMat.depthWrite = false;
  satMat.blendType = pc.BLEND_ADDITIVE;
  satMat.setParameter('uDpr',  dpr);
  satMat.setParameter('uIce',  colorToArr(ICE));
  satMat.setParameter('uVis',  1.0);
  satMat.update();

  // ring lines mat
  const ringLineMat = new pc.StandardMaterial();
  ringLineMat.emissive = new pc.Color(CYAN.r, CYAN.g, CYAN.b);
  ringLineMat.emissiveIntensity = 1;
  ringLineMat.useLighting = false;
  ringLineMat.blendType = pc.BLEND_ADDITIVE;
  ringLineMat.depthWrite = false;
  ringLineMat.update();

  ringDefs.forEach((cfg) => {
    // ring line
    const ringPts = [];
    for (let i = 0; i < 180; i++) {
      const th = (i / 180) * Math.PI * 2;
      ringPts.push(Math.cos(th) * cfg.radius, 0, Math.sin(th) * cfg.radius);
    }
    const ringMesh = new pc.Mesh(device);
    ringMesh.setPositions(new Float32Array(ringPts), 3);
    ringMesh.update(pc.PRIMITIVE_LINELOOP);

    const ringNode = new pc.Entity('ring-node');
    // Apply tilt/yaw rotation
    const tiltQ = new pc.Quat().setFromAxisAngle(new pc.Vec3(1, 0, 0), cfg.tilt * 180 / Math.PI);
    const yawQ  = new pc.Quat().setFromAxisAngle(new pc.Vec3(0, 1, 0), cfg.yaw  * 180 / Math.PI);
    tiltQ.mul(yawQ);
    ringNode.setLocalRotation(tiltQ);

    const ringMI = new pc.MeshInstance(ringMesh, ringLineMat, ringNode);
    ringMI.cull = false;
    worldLayer.addMeshInstances([ringMI]);

    // satellite points
    const satPts = new Float32Array(cfg.sats * 3);
    const satMeshObj = new pc.Mesh(device);
    satMeshObj.setPositions(satPts, 3);
    satMeshObj.update(pc.PRIMITIVE_POINTS);

    const satNode = new pc.Entity('sat-pts-node');
    satNode.setLocalRotation(tiltQ.clone());
    const satMI = new pc.MeshInstance(satMeshObj, satMat, satNode);
    satMI.cull = false;
    worldLayer.addMeshInstances([satMI]);

    satMeshes.push({ ...cfg, mesh: satMeshObj, node: ringNode, satNode });
  });

  /* ---- Return ------------------------------------------------------ */
  return {
    update(time, progress) {
      const vis = 1 - smoothstep(progress, 0.28, 0.55);
      arcNode.enabled = vis > 0.01;
      arcMI.visible = vis > 0.01;
      arcMat.setParameter('uTime', time);
      arcMat.setParameter('uVis',  vis);
      satMat.setParameter('uVis',  vis);

      if (vis <= 0.01) return;

      satMeshes.forEach((r) => {
        const arr = r.mesh.getPositions ? new Float32Array(r.sats * 3) : null;
        if (!arr) return;
        for (let i = 0; i < r.sats; i++) {
          const th = (i / r.sats) * Math.PI * 2 + (reduced ? 0 : time * r.speed);
          arr[i * 3]     = Math.cos(th) * r.radius;
          arr[i * 3 + 1] = 0;
          arr[i * 3 + 2] = Math.sin(th) * r.radius;
        }
        r.mesh.setPositions(arr, 3);
        r.mesh.update(pc.PRIMITIVE_POINTS);
      });
    },
  };
}

/* Smoothstep helper (same as GLSL) */
function smoothstep(x, edge0, edge1) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}
