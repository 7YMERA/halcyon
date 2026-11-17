import * as pc from 'playcanvas';
import { GOLD } from '../palette.js';

/*
 * A gold signal on Kuala Lumpur: a hot core and rings that expand outward along the ground.
 * It stands in for the skyline (not ported to PlayCanvas) and gives the descent a destination.
 */

const vert = /* glsl */ `
  attribute vec3 aPosition;
  attribute vec2 aUv0;
  uniform mat4 matrix_model;
  uniform mat4 matrix_viewProjection;
  varying vec2 vUv;
  void main() {
    vUv = aUv0 * 2.0 - 1.0;
    gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0);
  }
`;

const frag = /* glsl */ `
  uniform float uTime;
  uniform float uVis;
  uniform vec3 uGold;
  varying vec2 vUv;
  void main() {
    float r = length(vUv);
    float core = exp(-r * r * 90.0) * 2.2;
    float a = core;
    for (int i = 0; i < 3; i++) {
      float ph = fract(uTime * 0.16 + float(i) / 3.0);
      float d = (r - ph * 0.95) / 0.035;
      a += exp(-d * d) * (1.0 - ph) * 0.9;
    }
    a *= step(r, 1.0) * uVis;
    gl_FragColor = vec4(uGold * a, 1.0);
  }
`;

export function createBeacon(app, { normal, east, radius, reduced }) {
  const SIZE = 110; // world units across (~230 km)
  const mat = new pc.ShaderMaterial({
    uniqueName: 'halcyon-beacon',
    attributes: { aPosition: pc.SEMANTIC_POSITION, aUv0: pc.SEMANTIC_TEXCOORD0 },
    vertexGLSL: vert,
    fragmentGLSL: frag,
  });
  mat.cull = pc.CULLFACE_NONE;
  mat.depthWrite = false;
  mat.blendType = pc.BLEND_ADDITIVE;
  mat.setParameter('uTime', 0);
  mat.setParameter('uVis', 0);
  mat.setParameter('uGold', GOLD);
  mat.update();

  const e = new pc.Entity('kl-beacon');
  e.addComponent('render', { type: 'plane' });
  e.render.meshInstances[0].material = mat;
  e.render.meshInstances[0].cull = false;
  e.render.castShadows = false;

  // Lay the plane on the ground at KL: local +Y along the surface normal.
  const z = new pc.Vec3().cross(east, normal).normalize();
  const m = new pc.Mat4();
  const d = m.data;
  d.set([east.x, east.y, east.z, 0, normal.x, normal.y, normal.z, 0, z.x, z.y, z.z, 0, 0, 0, 0, 1]);
  const q = new pc.Quat().setFromMat4(m);
  e.setRotation(q);
  e.setPosition(normal.x * (radius + 0.6), normal.y * (radius + 0.6), normal.z * (radius + 0.6));
  e.setLocalScale(SIZE, 1, SIZE);
  e.enabled = false;
  app.root.addChild(e);

  return {
    update(time, p) {
      const vis = smoothstep(p, 0.5, 0.85);
      e.enabled = vis > 0.01;
      if (!e.enabled) return;
      mat.setParameter('uTime', reduced ? 0.4 : time);
      mat.setParameter('uVis', vis);
    },
  };
}

function smoothstep(x, e0, e1) {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}
