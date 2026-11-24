import * as pc from 'playcanvas';

/*
 * Mirage-inspired 3D Plexus constellation around the hero satellite:
 * Crisp white '+' cross nodes drifting in an ellipsoidal shell, linked by hairline threads
 * that fade with distance and physically react to cursor sweeps in screen space.
 */

const nodeVert = /* glsl */ `
  attribute vec3 aPosition;
  uniform mat4 matrix_model;
  uniform mat4 matrix_viewProjection;
  uniform float uDpr;
  uniform float uSize;
  void main() {
    vec4 clip = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0);
    gl_PointSize = clamp(uSize * uDpr * (68.0 / max(clip.w, 8.0)), 6.0, 22.0);
    gl_Position = clip;
  }
`;

const nodeFrag = /* glsl */ `
  uniform float uAlpha;
  void main() {
    vec2 q = abs(gl_PointCoord - 0.5) * 2.0;
    // Crisp '+' crosshair plus soft centre glow
    float armH = step(q.x, 0.85) * (1.0 - smoothstep(0.05, 0.14, q.y));
    float armV = step(q.y, 0.85) * (1.0 - smoothstep(0.05, 0.14, q.x));
    float crossMask = max(armH, armV);
    float glow = exp(-dot(q, q) * 7.0) * 0.45;
    float a = clamp(crossMask + glow, 0.0, 1.0) * uAlpha;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vec3(0.88, 0.95, 1.0) * a, a);
  }
`;

const lineVert = /* glsl */ `
  attribute vec3 aPosition;
  attribute float aAlpha;
  uniform mat4 matrix_model;
  uniform mat4 matrix_viewProjection;
  varying float vAlpha;
  void main() {
    vAlpha = aAlpha;
    gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0);
  }
`;

const lineFrag = /* glsl */ `
  uniform float uAlpha;
  varying float vAlpha;
  void main() {
    float a = vAlpha * uAlpha;
    if (a < 0.004) discard;
    gl_FragColor = vec4(vec3(0.76, 0.90, 1.0) * a, a);
  }
`;

export function createPlexus(app, { count = 58, radius = 34, maxDist = 23, maxLinks = 3, reduced = false } = {}) {
  const device = app.graphicsDevice;
  const dpr = device.maxPixelRatio || 1;
  const worldLayer = app.scene.layers.getLayerById(pc.LAYERID_WORLD);
  let isReduced = reduced;

  const base = new Float32Array(count * 3);
  const ph = new Float32Array(count * 4);
  const off = new Float32Array(count * 3);
  const pos = new Float32Array(count * 3);

  let seed = 19;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2;
    const b = Math.acos(2 * rnd() - 1);
    const r = 0.72 + rnd() * 0.44;
    base[i * 3]     = Math.sin(b) * Math.cos(a) * radius * 1.18 * r;
    base[i * 3 + 1] = Math.cos(b) * radius * 0.85 * r;
    base[i * 3 + 2] = Math.sin(b) * Math.sin(a) * radius * 0.72 * r;
    ph[i * 4]     = rnd() * 6.283;
    ph[i * 4 + 1] = rnd() * 6.283;
    ph[i * 4 + 2] = rnd() * 6.283;
    ph[i * 4 + 3] = 0.45 + rnd() * 0.9;
  }

  /* ---- Nodes mesh ---- */
  const nodeMesh = new pc.Mesh(device);
  nodeMesh.setPositions(pos, 3);
  nodeMesh.update(pc.PRIMITIVE_POINTS);

  const nodeMat = new pc.ShaderMaterial({
    uniqueName: 'halcyon-plexus-nodes',
    attributes: { aPosition: pc.SEMANTIC_POSITION },
    vertexGLSL: nodeVert,
    fragmentGLSL: nodeFrag,
  });
  nodeMat.cull = pc.CULLFACE_NONE;
  nodeMat.depthWrite = false;
  nodeMat.blendType = pc.BLEND_ADDITIVE;
  nodeMat.setParameter('uDpr', dpr);
  nodeMat.setParameter('uSize', 12.0);
  nodeMat.setParameter('uAlpha', 0.0);
  nodeMat.update();

  /* ---- Lines mesh ---- */
  const maxSegments = count * maxLinks;
  const linePos = new Float32Array(maxSegments * 6);
  const lineAlpha = new Float32Array(maxSegments * 2);
  const lineMesh = new pc.Mesh(device);
  lineMesh.setPositions(linePos, 3);
  lineMesh.setVertexStream(pc.SEMANTIC_TEXCOORD0, lineAlpha, 1);
  lineMesh.update(pc.PRIMITIVE_LINES);

  const lineMat = new pc.ShaderMaterial({
    uniqueName: 'halcyon-plexus-lines',
    attributes: { aPosition: pc.SEMANTIC_POSITION, aAlpha: pc.SEMANTIC_TEXCOORD0 },
    vertexGLSL: lineVert,
    fragmentGLSL: lineFrag,
  });
  lineMat.cull = pc.CULLFACE_NONE;
  lineMat.depthWrite = false;
  lineMat.blendType = pc.BLEND_ADDITIVE;
  lineMat.setParameter('uAlpha', 0.0);
  lineMat.update();

  const root = new pc.Entity('plexus');
  const nodeMI = new pc.MeshInstance(nodeMesh, nodeMat, root);
  const lineMI = new pc.MeshInstance(lineMesh, lineMat, root);
  nodeMI.cull = false;
  lineMI.cull = false;
  nodeMI.drawOrder = 8;
  lineMI.drawOrder = 7;
  nodeMI.visible = false;
  lineMI.visible = false;
  worldLayer.addMeshInstances([lineMI, nodeMI]);
  app.root.addChild(root);

  const pairUsed = new Uint8Array(count * count);
  const _wPos = new pc.Vec3();
  const _scr = new pc.Vec3();

  return {
    setReduced(r) { isReduced = r; },
    update(time, dt, center, alpha, camera, mouseX, mouseY, pointerActive) {
      const show = alpha > 0.01 && !!center;
      nodeMI.visible = show;
      lineMI.visible = show;
      if (!show) return;

      root.setPosition(center.x, center.y, center.z);
      nodeMat.setParameter('uAlpha', alpha * 0.9);
      lineMat.setParameter('uAlpha', alpha * 0.58);

      const amp = isReduced ? 0 : 1;
      const relax = Math.exp(-dt / 0.85);
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      const mxPx = (mouseX * 0.5 + 0.5) * w;
      const myPx = (0.5 - mouseY * 0.5) * h;

      for (let i = 0; i < count; i++) {
        const bx = base[i * 3], by = base[i * 3 + 1], bz = base[i * 3 + 2];
        const s = ph[i * 4 + 3];
        const x = bx + amp * 2.6 * Math.sin(time * 0.34 * s + ph[i * 4]);
        const y = by + amp * 2.1 * Math.sin(time * 0.29 * s + ph[i * 4 + 1]);
        const z = bz + amp * 2.3 * Math.sin(time * 0.26 * s + ph[i * 4 + 2]);

        if (pointerActive && !isReduced && camera) {
          _wPos.set(center.x + x, center.y + y, center.z + z);
          camera.worldToScreen(_wPos, _scr);
          if (_scr.z > 0) {
            const dx = (_scr.x - mxPx) / h;
            const dy = -(_scr.y - myPx) / h;
            const dd = Math.hypot(dx, dy);
            if (dd < 0.28) {
              const f = (1 - dd / 0.28);
              const push = f * f * 2.4;
              const inv = 1 / Math.max(dd, 0.02);
              off[i * 3]     += dx * inv * push;
              off[i * 3 + 1] += dy * inv * push;
              off[i * 3 + 2] += (i % 2 ? 1 : -1) * push * 0.35;
            }
          }
        }

        off[i * 3]     *= relax;
        off[i * 3 + 1] *= relax;
        off[i * 3 + 2] *= relax;
        pos[i * 3]     = x + off[i * 3];
        pos[i * 3 + 1] = y + off[i * 3 + 1];
        pos[i * 3 + 2] = z + off[i * 3 + 2];
      }

      nodeMesh.setPositions(pos, 3);
      nodeMesh.update(pc.PRIMITIVE_POINTS);

      // Connect each node to up to maxLinks nearest neighbors within maxDist
      pairUsed.fill(0);
      linePos.fill(0);
      lineAlpha.fill(0);
      let seg = 0;

      for (let i = 0; i < count && seg < maxSegments; i++) {
        const best = [-1, -1, -1];
        const bd = [1e6, 1e6, 1e6];
        const ix = pos[i * 3], iy = pos[i * 3 + 1], iz = pos[i * 3 + 2];
        for (let j = 0; j < count; j++) {
          if (j === i) continue;
          const d = Math.hypot(ix - pos[j * 3], iy - pos[j * 3 + 1], iz - pos[j * 3 + 2]);
          if (d > maxDist) continue;
          for (let k = 0; k < maxLinks; k++) {
            if (d < bd[k]) {
              for (let m = maxLinks - 1; m > k; m--) { bd[m] = bd[m - 1]; best[m] = best[m - 1]; }
              bd[k] = d; best[k] = j;
              break;
            }
          }
        }
        for (let k = 0; k < maxLinks && seg < maxSegments; k++) {
          const j = best[k];
          if (j < 0) continue;
          const a = i < j ? i : j, b = i < j ? j : i;
          if (pairUsed[a * count + b]) continue;
          pairUsed[a * count + b] = 1;
          const al = Math.pow(Math.max(0, 1 - bd[k] / maxDist), 0.75);
          const o = seg * 6;
          linePos[o]     = pos[a * 3]; linePos[o + 1] = pos[a * 3 + 1]; linePos[o + 2] = pos[a * 3 + 2];
          linePos[o + 3] = pos[b * 3]; linePos[o + 4] = pos[b * 3 + 1]; linePos[o + 5] = pos[b * 3 + 2];
          lineAlpha[seg * 2] = al;
          lineAlpha[seg * 2 + 1] = al;
          seg++;
        }
      }

      lineMesh.setPositions(linePos, 3);
      lineMesh.setVertexStream(pc.SEMANTIC_TEXCOORD0, lineAlpha, 1);
      lineMesh.update(pc.PRIMITIVE_LINES);
    },
  };
}
