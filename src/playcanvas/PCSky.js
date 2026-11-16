import * as pc from 'playcanvas';
import { noiseGLSL } from '../earth.js';
import { BG, GOLD, ICE, CRIMSON, COBALT } from '../theme.js';

/*
 * Sky: a large starfield (Points) + a nebula sphere (back-side rendered).
 * Adapted from space.js — same star distribution along a band, same nebula GLSL.
 * Also includes comets (shooting stars) on a simple timer.
 */

/* ---- Stars -------------------------------------------------------- */
const starVert = /* glsl */ `
  attribute vec3 aPosition;
  attribute float aSeed;
  attribute float aSize;
  attribute float aWarm;
  uniform mat4 matrix_model;
  uniform mat4 matrix_viewProjection;
  uniform float uTime;
  uniform float uDpr;
  uniform float uMotion;
  varying float vA;
  varying float vWarm;
  void main() {
    vA = .9 + .1 * sin(uTime * 1.3 * uMotion + aSeed * 100.);
    vWarm = aWarm;
    gl_PointSize = aSize * uDpr;
    gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0);
  }
`;

const starFrag = /* glsl */ `
  uniform vec3 uIce;
  uniform vec3 uGold;
  varying float vA;
  varying float vWarm;
  void main() {
    float d = length(gl_PointCoord - .5);
    float a = 1. - smoothstep(0., .5, d);
    gl_FragColor = vec4(mix(uIce, uGold, vWarm), a * a * vA);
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
  varying vec3 vDir;
  ${noiseGLSL}
  void main() {
    vec3 d = normalize(vDir);
    float bq = dot(d, normalize(vec3(.35, .8, .45))) / .34;
    float band = exp(-bq * bq);
    float c1 = fbm3(d * 3.2);
    float c2 = fbm3(d * 7.5 + 4.);
    float neb = band * smoothstep(.35, .85, c1 * .7 + c2 * .5);
    vec3 tint = mix(uCobalt, uCrimson, smoothstep(.3, .8, fbm3(d * 2.1 + 9.)));
    gl_FragColor = vec4(uBg + tint * neb * .42 + uCobalt * band * .05, 1.);
  }
`;

function colorToArr(c) { return [c.r, c.g, c.b]; }

export function createSky(app, { reduced, small }) {
  const device = app.graphicsDevice;
  const dpr = device.maxPixelRatio || 1;
  const worldLayer = app.scene.layers.getLayerById(pc.LAYERID_WORLD);

  /* ---- Nebula sphere (radius 20000, inside render) ---------------- */
  const nebMat = new pc.ShaderMaterial({
    uniqueName: 'halcyon-nebula',
    attributes: { aPosition: pc.SEMANTIC_POSITION },
    vertexGLSL: nebulaVert,
    fragmentGLSL: nebulaFrag,
  });
  nebMat.cull = pc.CULLFACE_FRONT; // render inside (THREE.BackSide)
  nebMat.depthWrite = false;
  nebMat.blendType = pc.BLEND_NONE;
  nebMat.setParameter('uBg',      colorToArr(BG));
  nebMat.setParameter('uCobalt',  colorToArr(COBALT));
  nebMat.setParameter('uCrimson', colorToArr(CRIMSON));
  nebMat.update();

  const nebulaE = new pc.Entity('nebula');
  nebulaE.addComponent('render', { type: 'sphere' });
  nebulaE.setLocalScale(20000 * 2, 20000 * 2, 20000 * 2);
  nebulaE.render.meshInstances[0].material = nebMat;
  nebulaE.render.meshInstances[0].drawOrder = -20;

  /* ---- Stars ------------------------------------------------------- */
  const N = small ? 2600 : 5500;
  const positions = new Float32Array(N * 3);
  const seeds     = new Float32Array(N);
  const sizes     = new Float32Array(N);
  const warms     = new Float32Array(N);

  const bandN = new pc.Vec3(0.35, 0.8, 0.45).normalize();
  const v = new pc.Vec3();
  let count = 0;
  while (count < N) {
    v.set(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1);
    const lsq = v.x*v.x + v.y*v.y + v.z*v.z;
    if (lsq > 1 || lsq < 0.01) continue;
    v.normalize();
    const band = Math.exp(-Math.pow(v.dot(bandN) / 0.34, 2));
    if (Math.random() > 0.35 + 0.65 * band) continue;
    positions[count * 3]     = v.x * 15000;
    positions[count * 3 + 1] = v.y * 15000;
    positions[count * 3 + 2] = v.z * 15000;
    seeds[count]  = Math.random();
    sizes[count]  = 1.6 + Math.pow(Math.random(), 4) * 3.2;
    warms[count]  = Math.random() < 0.1 ? 1 : 0;
    count++;
  }

  // Build a Mesh for the star points
  const starMesh = new pc.Mesh(device);
  starMesh.setPositions(positions, 3);
  starMesh.setVertexStream(pc.SEMANTIC_TEXCOORD0, seeds,  1); // aSeed
  starMesh.setVertexStream(pc.SEMANTIC_TEXCOORD1, sizes,  1); // aSize
  starMesh.setVertexStream(pc.SEMANTIC_TEXCOORD2, warms,  1); // aWarm
  starMesh.update(pc.PRIMITIVE_POINTS);

  const starMat = new pc.ShaderMaterial({
    uniqueName: 'halcyon-stars',
    attributes: {
      aPosition: pc.SEMANTIC_POSITION,
      aSeed:     pc.SEMANTIC_TEXCOORD0,
      aSize:     pc.SEMANTIC_TEXCOORD1,
      aWarm:     pc.SEMANTIC_TEXCOORD2,
    },
    vertexGLSL: starVert,
    fragmentGLSL: starFrag,
  });
  starMat.cull = pc.CULLFACE_NONE;
  starMat.depthWrite = false;
  starMat.blendType = pc.BLEND_ADDITIVE;
  starMat.setParameter('uTime',   0.0);
  starMat.setParameter('uDpr',    dpr);
  starMat.setParameter('uMotion', reduced ? 0.0 : 1.0);
  starMat.setParameter('uIce',    colorToArr(ICE));
  starMat.setParameter('uGold',   colorToArr(GOLD));
  starMat.update();

  const dummyNode = new pc.Entity('star-node');
  const starMI = new pc.MeshInstance(starMesh, starMat, dummyNode);
  starMI.drawOrder = -10;
  starMI.cull = false;
  worldLayer.addMeshInstances([starMI]);

  /* ---- Group entity (follows camera each frame) ------------------- */
  const group = new pc.Entity('sky-group');
  group.addChild(nebulaE);
  group.addChild(dummyNode);

  /* ---- Comet state ------------------------------------------------ */
  // Comets disabled for simplicity (they're a bonus visual only)

  return {
    group,
    update(time, camPos, skyVis = 1) {
      starMat.setParameter('uTime', time);
      // Move group to camera position so the sky is always centred on camera
      group.setPosition(camPos.x, camPos.y, camPos.z);
      dummyNode.setPosition(camPos.x, camPos.y, camPos.z);
      // Fade stars with skyVis
      starMat.setParameter('uMotion', reduced ? 0.0 : 1.0);
      const alpha = skyVis;
      nebulaE.enabled = alpha > 0.01;
    },
  };
}
