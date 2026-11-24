import * as pc from 'playcanvas';
import { CITIES, KL, MALAYSIAN_CITIES, latLonToXYZ, whereAmI } from '../geo.js';
import { CYAN, GOLD, ICE } from '../palette.js';

/*
 * City-pair great-circle arcs, visitor-to-KL gold signal arc (inferred client-side from timezone),
 * orbital rings, and moving satellite constellation dots.
 * All layers smoothly fade and hide during atmospheric descent.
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
    float head = fract(uTime * 0.095 + vSeed);
    float behind = head - vT;
    float trail = behind > 0.0 ? exp(-behind * 9.0) : 0.0;
    float tq = (vT - head) * 40.0;
    float tip = exp(-tq * tq);
    float boost = vGold > 1.5 ? 1.55 : 1.0;
    float a = (0.18 + trail * 1.15 + tip * 2.4) * boost;
    gl_FragColor = vec4(mix(uCyan, uGold, min(vGold, 1.0)) * a * uVis, 1.0);
  }
`;

const ringVert = /* glsl */ `
  attribute vec3 aPosition;
  uniform mat4 matrix_model;
  uniform mat4 matrix_viewProjection;
  void main() {
    gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0);
  }
`;

const ringFrag = /* glsl */ `
  uniform vec3 uCyan;
  uniform float uVis;
  void main() {
    gl_FragColor = vec4(uCyan * 0.42 * uVis, 1.0);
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

export function createNetwork(app, { R, reduced }) {
  const device = app.graphicsDevice;
  const dpr = device.maxPixelRatio || 1;
  const worldLayer = app.scene.layers.getLayerById(pc.LAYERID_WORLD);
  let isReduced = reduced;

  const idx = Object.fromEntries(CITIES.map((c, i) => [c[0], i]));
  const visitor = whereAmI();
  const hasVisitorArc = !visitor.local && visitor.km > 150;

  /* ---- Arc geometry ------------------------------------------------ */
  const arcSpecs = PAIRS.map(([from, to], n) => {
    const ia = idx[from], ib = idx[to];
    const ca = CITIES[ia], cb = CITIES[ib];
    return {
      aLat: ca[1], aLon: ca[2],
      bLat: cb[1], bLon: cb[2],
      gold: (ia < MALAYSIAN_CITIES || ib < MALAYSIAN_CITIES) ? 1 : 0,
      seed: (n * 0.37) % 1,
      liftBoost: 1.0,
    };
  });

  // Add the dedicated pulsing gold arc from the visitor's timezone region to Kuala Lumpur
  if (hasVisitorArc) {
    arcSpecs.push({
      aLat: visitor.lat, aLon: visitor.lon,
      bLat: KL.lat, bLon: KL.lon,
      gold: 2.0, // extra-bright visitor signal
      seed: 0.12,
      liftBoost: 1.35,
    });
  }

  const totalVerts = arcSpecs.length * SEGS * 2;
  const posArr  = new Float32Array(totalVerts * 3);
  const tArr    = new Float32Array(totalVerts);
  const seedArr = new Float32Array(totalVerts);
  const goldArr = new Float32Array(totalVerts);

  const a = new pc.Vec3(), b = new pc.Vec3(), p = new pc.Vec3(), prev = new pc.Vec3();
  let k = 0, vi = 0;

  arcSpecs.forEach((spec) => {
    const aT = latLonToXYZ(spec.aLat, spec.aLon);
    const bT = latLonToXYZ(spec.bLat, spec.bLon);
    a.set(aT.x, aT.y, aT.z);
    b.set(bT.x, bT.y, bT.z);

    const ang = Math.acos(Math.min(1, Math.max(-1, a.dot(b))));
    const sinAng = Math.sin(ang) || 1e-4;
    const h = R * (0.025 + 0.105 * (ang / Math.PI)) * spec.liftBoost;

    for (let i = 0; i <= SEGS; i++) {
      const t = i / SEGS;
      const s1 = Math.sin((1 - t) * ang) / sinAng;
      const s2 = Math.sin(t * ang) / sinAng;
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
          seedArr[vi] = spec.seed;
          goldArr[vi] = spec.gold;
          vi++;
        }
      }
      prev.set(p.x, p.y, p.z);
    }
  });

  const arcMesh = new pc.Mesh(device);
  arcMesh.setPositions(posArr, 3);
  arcMesh.setVertexStream(pc.SEMANTIC_TEXCOORD0, tArr,    1);
  arcMesh.setVertexStream(pc.SEMANTIC_TEXCOORD1, seedArr, 1);
  arcMesh.setVertexStream(pc.SEMANTIC_TEXCOORD2, goldArr, 1);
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
  arcMat.setParameter('uTime', 0.0);
  arcMat.setParameter('uVis',  1.0);
  arcMat.setParameter('uCyan', CYAN);
  arcMat.setParameter('uGold', GOLD);
  arcMat.update();

  const arcNode = new pc.Entity('arc-node');
  const arcMI = new pc.MeshInstance(arcMesh, arcMat, arcNode);
  arcMI.cull = false;
  worldLayer.addMeshInstances([arcMI]);

  /* ---- Orbital rings (custom shader so they fade out cleanly) ------ */
  const ringDefs = [
    { radius: R + 190, tilt: 0.9,   yaw: 0.3, sats: 6, speed: 0.05  },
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
  satMat.setParameter('uDpr', dpr);
  satMat.setParameter('uIce', ICE);
  satMat.setParameter('uVis', 1.0);
  satMat.update();

  const ringLineMat = new pc.ShaderMaterial({
    uniqueName: 'halcyon-ring-line',
    attributes: { aPosition: pc.SEMANTIC_POSITION },
    vertexGLSL: ringVert,
    fragmentGLSL: ringFrag,
  });
  ringLineMat.cull = pc.CULLFACE_NONE;
  ringLineMat.depthWrite = false;
  ringLineMat.blendType = pc.BLEND_ADDITIVE;
  ringLineMat.setParameter('uCyan', CYAN);
  ringLineMat.setParameter('uVis',  1.0);
  ringLineMat.update();

  ringDefs.forEach((cfg) => {
    const ringPts = [];
    for (let i = 0; i < 180; i++) {
      const th = (i / 180) * Math.PI * 2;
      ringPts.push(Math.cos(th) * cfg.radius, 0, Math.sin(th) * cfg.radius);
    }
    const ringMesh = new pc.Mesh(device);
    ringMesh.setPositions(new Float32Array(ringPts), 3);
    ringMesh.update(pc.PRIMITIVE_LINELOOP);

    const ringNode = new pc.Entity('ring-node');
    const tiltQ = new pc.Quat().setFromAxisAngle(new pc.Vec3(1, 0, 0), cfg.tilt * 180 / Math.PI);
    const yawQ  = new pc.Quat().setFromAxisAngle(new pc.Vec3(0, 1, 0), cfg.yaw  * 180 / Math.PI);
    tiltQ.mul(yawQ);
    ringNode.setLocalRotation(tiltQ);

    const ringMI = new pc.MeshInstance(ringMesh, ringLineMat, ringNode);
    ringMI.cull = false;
    worldLayer.addMeshInstances([ringMI]);

    const satPts = new Float32Array(cfg.sats * 3);
    const satMeshObj = new pc.Mesh(device);
    satMeshObj.setPositions(satPts, 3);
    satMeshObj.update(pc.PRIMITIVE_POINTS);

    const satNode = new pc.Entity('sat-pts-node');
    satNode.setLocalRotation(tiltQ.clone());
    const satMI = new pc.MeshInstance(satMeshObj, satMat, satNode);
    satMI.cull = false;
    worldLayer.addMeshInstances([satMI]);

    satMeshes.push({ ...cfg, mesh: satMeshObj, ringMI, satMI, buf: satPts });
  });

  return {
    visitor,
    setReduced(r) { isReduced = r; },
    update(time, progress) {
      const vis = 1 - smoothstep(progress, 0.30, 0.56);
      const show = vis > 0.01;
      arcMI.visible = show;
      ringLineMat.setParameter('uVis', vis);
      arcMat.setParameter('uVis', vis);
      satMat.setParameter('uVis', vis);

      for (let i = 0; i < satMeshes.length; i++) {
        satMeshes[i].ringMI.visible = show;
        satMeshes[i].satMI.visible = show;
      }
      if (!show) return;

      arcMat.setParameter('uTime', time);
      satMeshes.forEach((r) => {
        const arr = r.buf;
        for (let i = 0; i < r.sats; i++) {
          const th = (i / r.sats) * Math.PI * 2 + (isReduced ? 0 : time * r.speed);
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

function smoothstep(x, edge0, edge1) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}
