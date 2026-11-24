import * as pc from 'playcanvas';

/*
 * Mirage-inspired HaloSatellite optical lens flare:
 * Fullscreen clip-space additive shader anchored to the hero satellite's projected screen position.
 * Renders a warm solar glint, wide horizontal anamorphic streak, chromatic halo ring, and
 * mirrored optical lens ghosts with subtle cursor parallax.
 */

const haloVert = /* glsl */ `
  attribute vec3 aPosition;
  varying vec2 vUv;
  void main() {
    vUv = aPosition.xy * 0.5 + 0.5;
    gl_Position = vec4(aPosition.xy, 0.0, 1.0);
  }
`;

const haloFrag = /* glsl */ `
  uniform vec2 uCenter;      // 0..1 screen coords (origin bottom-left)
  uniform vec2 uMouse;       // -1..1 pointer offset for parallax
  uniform float uAspect;
  uniform float uIntensity;
  uniform float uTime;
  varying vec2 vUv;

  float ring(vec2 d, float r, float w) {
    float x = (length(d) - r) / w;
    return exp(-x * x);
  }

  void main() {
    if (uIntensity < 0.005) discard;
    vec2 p = vUv;
    vec2 c = uCenter + uMouse * vec2(0.014, 0.010);
    vec2 d = p - c;
    d.x *= uAspect;
    float r = length(d);

    // Warm golden solar core + gentle atmospheric wash
    float core = exp(-r * r * 110.0) * 1.1 + exp(-r * 7.5) * 0.24;
    vec3 warm = vec3(1.0, 0.84, 0.62);
    vec3 cool = vec3(0.45, 0.85, 1.0);

    // Wide anamorphic horizontal lens streak
    float streakX = exp(-abs(d.x) * 2.8) * exp(-abs(d.y) * 95.0);
    float streakWide = exp(-abs(d.x) * 1.4) * exp(-abs(d.y) * 26.0) * 0.22;

    // Chromatic halo ring around the satellite
    vec2 dirToMid = vec2(0.5) - c;
    vec2 dr = (p - (c + dirToMid * 0.012)); dr.x *= uAspect;
    vec2 db = (p - (c - dirToMid * 0.012)); db.x *= uAspect;
    vec3 chromaRing = vec3(
      ring(dr, 0.16, 0.022),
      ring(d,  0.16, 0.022),
      ring(db, 0.16, 0.022)
    ) * 0.22;

    // Mirrored chromatic lens ghosts across screen centre
    vec2 g1 = c + dirToMid * 1.35;
    vec2 g2 = c + dirToMid * 1.92;
    vec2 dg1 = p - g1; dg1.x *= uAspect;
    vec2 dg2 = p - g2; dg2.x *= uAspect;
    vec2 dg1r = p - (g1 + dirToMid * 0.025); dg1r.x *= uAspect;
    vec2 dg1b = p - (g1 - dirToMid * 0.025); dg1b.x *= uAspect;

    vec3 ghost1 = vec3(
      exp(-dot(dg1r, dg1r) * 180.0),
      exp(-dot(dg1,  dg1)  * 200.0),
      exp(-dot(dg1b, dg1b) * 180.0)
    ) * 0.24;
    float ghost2 = ring(dg2, 0.065, 0.012) * 0.18 + exp(-dot(dg2, dg2) * 95.0) * 0.12;

    float shimmer = 0.94 + 0.06 * sin(uTime * 1.7);
    vec3 col = warm * core * 0.65
             + mix(cool, warm, 0.45) * (streakX * 0.55 + streakWide)
             + chromaRing * warm
             + ghost1 * mix(warm, cool, 0.5)
             + cool * ghost2;

    col *= uIntensity * shimmer;
    gl_FragColor = vec4(col, 1.0);
  }
`;

export function createHalo(app) {
  const device = app.graphicsDevice;
  const worldLayer = app.scene.layers.getLayerById(pc.LAYERID_WORLD);

  // Fullscreen clip-space triangle covering [-1, 1]
  const mesh = new pc.Mesh(device);
  mesh.setPositions(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3);
  mesh.update(pc.PRIMITIVE_TRIANGLES);

  const mat = new pc.ShaderMaterial({
    uniqueName: 'halcyon-sat-halo',
    attributes: { aPosition: pc.SEMANTIC_POSITION },
    vertexGLSL: haloVert,
    fragmentGLSL: haloFrag,
  });
  mat.cull = pc.CULLFACE_NONE;
  mat.depthTest = false;
  mat.depthWrite = false;
  mat.blendType = pc.BLEND_ADDITIVE;
  mat.setParameter('uCenter',    [0.5, 0.5]);
  mat.setParameter('uMouse',     [0.0, 0.0]);
  mat.setParameter('uAspect',    1.6);
  mat.setParameter('uIntensity', 0.0);
  mat.setParameter('uTime',      0.0);
  mat.update();

  const node = new pc.Entity('sat-halo');
  const mi = new pc.MeshInstance(mesh, mat, node);
  mi.cull = false;
  mi.drawOrder = 25;
  mi.visible = false;
  worldLayer.addMeshInstances([mi]);

  const center = new Float32Array(2);
  const mouse = new Float32Array(2);
  let smoothX = 0.55, smoothY = 0.52;

  return {
    update(time, dt, screenPos, intensity, mx = 0, my = 0) {
      const show = intensity > 0.008 && screenPos && screenPos.visible;
      mi.visible = show;
      if (!show) return;

      const k = 1 - Math.pow(1 - 0.14, 60 * dt);
      smoothX += (screenPos.nx - smoothX) * k;
      smoothY += (screenPos.ny - smoothY) * k;

      center[0] = smoothX;
      center[1] = smoothY;
      mouse[0] = mx;
      mouse[1] = my;

      mat.setParameter('uCenter',    center);
      mat.setParameter('uMouse',     mouse);
      mat.setParameter('uAspect',    (window.innerWidth || 1) / Math.max(1, window.innerHeight || 1));
      mat.setParameter('uIntensity', intensity);
      mat.setParameter('uTime',      time);
    },
  };
}
