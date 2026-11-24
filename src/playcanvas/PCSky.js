import * as pc from 'playcanvas';
import { noiseGLSL } from '../geo.js';
import { BG, GOLD, ICE, CRIMSON, COBALT } from '../palette.js';

/*
 * Sky: depth-parallax starfield (Points), procedural nebula sphere (back-side),
 * and occasional shooting comets across deep space.
 * Stars, nebula and comets all smoothly fade out during atmospheric descent.
 */

/* ---- Stars -------------------------------------------------------- */
const starVert = /* glsl */ `
  attribute vec3 aPosition;
  attribute float aSeed;
  attribute float aSize;
  attribute float aWarm;
  attribute float aDepth;
  uniform mat4 matrix_model;
  uniform mat4 matrix_viewProjection;
  uniform float uTime;
  uniform float uDpr;
  uniform float uMotion;
  uniform vec2 uMouseShift;
  varying float vA;
  varying float vWarm;
  void main() {
    vA = (0.72 + 0.28 * sin(uTime * (1.1 + aDepth * 1.4) * uMotion + aSeed * 100.0)) * (0.55 + 0.45 * aDepth);
    vWarm = aWarm;
    vec4 clip = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0);
    // Subtle depth parallax in clip space — zero extra draw calls
    clip.xy += uMouseShift * aDepth * 0.045 * clip.w;
    gl_PointSize = aSize * uDpr * (0.75 + 0.45 * aDepth);
    gl_Position = clip;
  }
`;

const starFrag = /* glsl */ `
  uniform vec3 uIce;
  uniform vec3 uGold;
  uniform float uVis;
  varying float vA;
  varying float vWarm;
  void main() {
    vec2 q = gl_PointCoord - 0.5;
    float d = length(q);
    float core = 1.0 - smoothstep(0.0, 0.5, d);
    // Faint cross flare on brighter stars
    float flare = exp(-abs(q.x) * 24.0) * exp(-abs(q.y) * 5.0) + exp(-abs(q.y) * 24.0) * exp(-abs(q.x) * 5.0);
    float a = (core * core + flare * 0.12 * step(0.82, vA)) * vA * uVis;
    gl_FragColor = vec4(mix(uIce, uGold, vWarm) * a, a);
  }
`;

/* ---- Nebula ------------------------------------------------------- */
const nebulaVert = /* glsl */ `
  attribute vec3 aPosition;
  uniform mat4 matrix_model;
  uniform mat4 matrix_viewProjection;
  varying vec3 vDir;
  void main() {
    vDir = aPosition;
    gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0);
  }
`;

const nebulaFrag = /* glsl */ `
  uniform vec3 uBg;
  uniform vec3 uCobalt;
  uniform vec3 uCrimson;
  uniform float uVis;
  varying vec3 vDir;
  ${noiseGLSL}
  void main() {
    vec3 d = normalize(vDir);
    float bq = dot(d, normalize(vec3(0.35, 0.8, 0.45))) / 0.34;
    float band = exp(-bq * bq);
    float c1 = fbm3(d * 3.2);
    float c2 = fbm3(d * 7.5 + 4.0);
    float neb = band * smoothstep(0.35, 0.85, c1 * 0.7 + c2 * 0.5);
    vec3 tint = mix(uCobalt, uCrimson, smoothstep(0.3, 0.8, fbm3(d * 2.1 + 9.0)));
    vec3 col = uBg + (tint * neb * 0.36 + uCobalt * band * 0.045) * uVis;
    gl_FragColor = vec4(col, 1.0);
  }
`;

/* ---- Shooting Comets ---------------------------------------------- */
const cometVert = /* glsl */ `
  attribute vec3 aPosition;
  attribute float aTail;
  uniform mat4 matrix_model;
  uniform mat4 matrix_viewProjection;
  varying float vTail;
  void main() {
    vTail = aTail;
    gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0);
  }
`;

const cometFrag = /* glsl */ `
  uniform float uVis;
  uniform vec3 uIce;
  uniform vec3 uGold;
  varying float vTail;
  void main() {
    float a = pow(clamp(vTail, 0.0, 1.0), 1.8) * uVis;
    vec3 col = mix(uIce, uGold, smoothstep(0.65, 1.0, vTail));
    gl_FragColor = vec4(col * a * 1.9, 1.0);
  }
`;

const MAX_COMETS = 3;
const COMET_SEGS = 12;

export function createSky(app, { reduced, small }) {
  const device = app.graphicsDevice;
  const dpr = device.maxPixelRatio || 1;
  const worldLayer = app.scene.layers.getLayerById(pc.LAYERID_WORLD);
  let isReduced = reduced;

  /* ---- Nebula sphere (radius 20000, inside render) ---------------- */
  const nebMat = new pc.ShaderMaterial({
    uniqueName: 'halcyon-nebula',
    attributes: { aPosition: pc.SEMANTIC_POSITION },
    vertexGLSL: nebulaVert,
    fragmentGLSL: nebulaFrag,
  });
  nebMat.cull = pc.CULLFACE_FRONT;
  nebMat.depthWrite = false;
  nebMat.blendType = pc.BLEND_NONE;
  nebMat.setParameter('uBg',      BG);
  nebMat.setParameter('uCobalt',  COBALT);
  nebMat.setParameter('uCrimson', CRIMSON);
  nebMat.setParameter('uVis',     1.0);
  nebMat.update();

  const nebulaE = new pc.Entity('nebula');
  nebulaE.addComponent('render', { type: 'sphere' });
  nebulaE.setLocalScale(40000, 40000, 40000);
  nebulaE.render.meshInstances[0].material = nebMat;
  nebulaE.render.meshInstances[0].drawOrder = -20;

  /* ---- Stars ------------------------------------------------------- */
  const N = small ? 2400 : 5200;
  const positions = new Float32Array(N * 3);
  const seeds     = new Float32Array(N);
  const sizes     = new Float32Array(N);
  const warms     = new Float32Array(N);
  const depths    = new Float32Array(N);

  const bandN = new pc.Vec3(0.35, 0.8, 0.45).normalize();
  const v = new pc.Vec3();
  let count = 0;
  while (count < N) {
    v.set(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1);
    const lsq = v.x * v.x + v.y * v.y + v.z * v.z;
    if (lsq > 1 || lsq < 0.01) continue;
    v.normalize();
    const band = Math.exp(-Math.pow(v.dot(bandN) / 0.34, 2));
    if (Math.random() > 0.35 + 0.65 * band) continue;
    positions[count * 3]     = v.x * 15000;
    positions[count * 3 + 1] = v.y * 15000;
    positions[count * 3 + 2] = v.z * 15000;
    seeds[count]  = Math.random();
    sizes[count]  = 1.4 + Math.pow(Math.random(), 4) * 3.0;
    warms[count]  = Math.random() < 0.12 ? 1 : 0;
    depths[count] = 0.2 + Math.pow(Math.random(), 1.4) * 0.8;
    count++;
  }

  const starMesh = new pc.Mesh(device);
  starMesh.setPositions(positions, 3);
  starMesh.setVertexStream(pc.SEMANTIC_TEXCOORD0, seeds,  1);
  starMesh.setVertexStream(pc.SEMANTIC_TEXCOORD1, sizes,  1);
  starMesh.setVertexStream(pc.SEMANTIC_TEXCOORD2, warms,  1);
  starMesh.setVertexStream(pc.SEMANTIC_TEXCOORD3, depths, 1);
  starMesh.update(pc.PRIMITIVE_POINTS);

  const starMat = new pc.ShaderMaterial({
    uniqueName: 'halcyon-stars',
    attributes: {
      aPosition: pc.SEMANTIC_POSITION,
      aSeed:     pc.SEMANTIC_TEXCOORD0,
      aSize:     pc.SEMANTIC_TEXCOORD1,
      aWarm:     pc.SEMANTIC_TEXCOORD2,
      aDepth:    pc.SEMANTIC_TEXCOORD3,
    },
    vertexGLSL: starVert,
    fragmentGLSL: starFrag,
  });
  starMat.cull = pc.CULLFACE_NONE;
  starMat.depthWrite = false;
  starMat.blendType = pc.BLEND_ADDITIVE;
  starMat.setParameter('uTime',       0.0);
  starMat.setParameter('uDpr',        dpr);
  starMat.setParameter('uMotion',     isReduced ? 0.0 : 1.0);
  starMat.setParameter('uVis',        1.0);
  starMat.setParameter('uMouseShift', [0, 0]);
  starMat.setParameter('uIce',        ICE);
  starMat.setParameter('uGold',       GOLD);
  starMat.update();

  const starNode = new pc.Entity('star-node');
  const starMI = new pc.MeshInstance(starMesh, starMat, starNode);
  starMI.drawOrder = -10;
  starMI.cull = false;
  worldLayer.addMeshInstances([starMI]);

  /* ---- Shooting comets (zero per-spawn GPU allocation: one fixed buffer) ---- */
  const cometVerts = MAX_COMETS * COMET_SEGS * 2;
  const cometPos = new Float32Array(cometVerts * 3);
  const cometTail = new Float32Array(cometVerts);
  const cometMesh = new pc.Mesh(device);
  cometMesh.setPositions(cometPos, 3);
  cometMesh.setVertexStream(pc.SEMANTIC_TEXCOORD0, cometTail, 1);
  cometMesh.update(pc.PRIMITIVE_LINES);

  const cometMat = new pc.ShaderMaterial({
    uniqueName: 'halcyon-comets',
    attributes: {
      aPosition: pc.SEMANTIC_POSITION,
      aTail:     pc.SEMANTIC_TEXCOORD0,
    },
    vertexGLSL: cometVert,
    fragmentGLSL: cometFrag,
  });
  cometMat.cull = pc.CULLFACE_NONE;
  cometMat.depthWrite = false;
  cometMat.blendType = pc.BLEND_ADDITIVE;
  cometMat.setParameter('uVis', 1.0);
  cometMat.setParameter('uIce', ICE);
  cometMat.setParameter('uGold', GOLD);
  cometMat.update();

  const cometNode = new pc.Entity('comet-node');
  const cometMI = new pc.MeshInstance(cometMesh, cometMat, cometNode);
  cometMI.drawOrder = -9;
  cometMI.cull = false;
  cometMI.visible = false;
  worldLayer.addMeshInstances([cometMI]);

  const comets = [];
  let nextComet = 2.4;
  const _dir = new pc.Vec3(), _tan = new pc.Vec3(), _up = new pc.Vec3(), _pt = new pc.Vec3();

  function spawnComet() {
    // Pick a random point on the sky dome and a tangent streak direction
    _dir.set(Math.random() * 2 - 1, Math.random() * 0.8 + 0.1, Math.random() * 2 - 1).normalize();
    _up.set(Math.random() - 0.5, 1, Math.random() - 0.5).normalize();
    _tan.cross(_dir, _up).normalize();
    comets.push({
      origin: _dir.clone().mulScalar(14200),
      vel: _tan.clone().mulScalar(3200 + Math.random() * 2400),
      life: 0,
      maxLife: 1.0 + Math.random() * 0.6,
      tailSec: 0.22 + Math.random() * 0.12,
    });
  }

  /* ---- Group entity (follows camera each frame) ------------------- */
  const group = new pc.Entity('sky-group');
  group.addChild(nebulaE);
  group.addChild(starNode);
  group.addChild(cometNode);

  const mouseShift = new Float32Array(2);

  return {
    group,
    setReduced(r) {
      isReduced = r;
      starMat.setParameter('uMotion', isReduced ? 0.0 : 1.0);
      if (isReduced) {
        comets.length = 0;
        cometMI.visible = false;
      }
    },
    update(time, camPos, skyVis = 1, mx = 0, my = 0, dt = 0.016) {
      group.setPosition(camPos.x, camPos.y, camPos.z);
      starNode.setPosition(camPos.x, camPos.y, camPos.z);
      cometNode.setPosition(camPos.x, camPos.y, camPos.z);

      const vis = Math.max(0, Math.min(1, skyVis));
      const show = vis > 0.01;
      nebulaE.enabled = show;
      starMI.visible = show;

      if (!show) {
        cometMI.visible = false;
        return;
      }

      nebMat.setParameter('uVis', vis);
      starMat.setParameter('uTime', time);
      starMat.setParameter('uVis', vis);
      mouseShift[0] = isReduced ? 0 : mx;
      mouseShift[1] = isReduced ? 0 : my;
      starMat.setParameter('uMouseShift', mouseShift);

      // Update shooting comets (strictly gated when sky is visible and motion allowed)
      if (!isReduced && vis > 0.08) {
        nextComet -= dt;
        if (nextComet <= 0 && comets.length < MAX_COMETS) {
          spawnComet();
          nextComet = 3.2 + Math.random() * 4.5;
        }
      }
      if (comets.length === 0) {
        cometMI.visible = false;
        return;
      }

      cometPos.fill(0);
      cometTail.fill(0);
      for (let c = comets.length - 1; c >= 0; c--) {
        const cm = comets[c];
        cm.life += dt;
        if (cm.life >= cm.maxLife) {
          comets.splice(c, 1);
          continue;
        }
        const env = Math.sin(Math.PI * (cm.life / cm.maxLife));
        for (let s = 0; s < COMET_SEGS; s++) {
          const f0 = s / COMET_SEGS;
          const f1 = (s + 1) / COMET_SEGS;
          const t0 = Math.max(0, cm.life - (1 - f0) * cm.tailSec);
          const t1 = Math.max(0, cm.life - (1 - f1) * cm.tailSec);
          const o = (c * COMET_SEGS + s) * 2;
          _pt.copy(cm.origin).addScaled(cm.vel, t0);
          cometPos[o * 3] = _pt.x; cometPos[o * 3 + 1] = _pt.y; cometPos[o * 3 + 2] = _pt.z;
          cometTail[o] = f0 * env;
          _pt.copy(cm.origin).addScaled(cm.vel, t1);
          cometPos[(o + 1) * 3] = _pt.x; cometPos[(o + 1) * 3 + 1] = _pt.y; cometPos[(o + 1) * 3 + 2] = _pt.z;
          cometTail[o + 1] = f1 * env;
        }
      }
      cometMI.visible = comets.length > 0;
      if (cometMI.visible) {
        cometMat.setParameter('uVis', vis);
        cometMesh.setPositions(cometPos, 3);
        cometMesh.setVertexStream(pc.SEMANTIC_TEXCOORD0, cometTail, 1);
        cometMesh.update(pc.PRIMITIVE_LINES);
      }
    },
  };
}
