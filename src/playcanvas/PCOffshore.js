import * as pc from 'playcanvas';
import { CYAN, GOLD } from '../palette.js';

/*
 * Act 03 — PETRONAS OFFSHORE (South China Sea Energy Platform)
 * Because Act 01/02 is KLCC -> Petronas, we emerge into a dramatic night-ocean studio:
 *   • Animated dark reflective South China Sea waves with glowing cyan subsea pipeline schematics
 *   • Sculpted multi-deck 3D PETRONAS Offshore Oil & Gas Platform:
 *       4 cross-braced steel jacket legs, cantilevered process modules, emerald/teal Petronas accent
 *       stripes, illuminated walkways, helipad with glowing 'H' ring, towering lattice drilling derrick,
 *       crane boom, and a live animated golden gas flare plume!
 *   • Blender GLB ready: drop public/models/custom/petronas_rig.glb to swap in a custom hero mesh.
 */

const oceanVert = /* glsl */ `
  attribute vec3 aPosition;
  uniform mat4 matrix_model;
  uniform mat4 matrix_viewProjection;
  uniform float uTime;
  varying vec3 vWorld;
  varying float vWave;
  void main() {
    vec4 w = matrix_model * vec4(aPosition, 1.0);
    float w1 = sin(w.x * 0.22 + uTime * 1.1) * cos(w.z * 0.18 + uTime * 0.8) * 0.28;
    float w2 = sin((w.x - w.z) * 0.38 - uTime * 1.6) * 0.14;
    w.y += w1 + w2;
    vWave = w1 + w2;
    vWorld = w.xyz;
    gl_Position = matrix_viewProjection * w;
  }
`;

const oceanFrag = /* glsl */ `
  uniform float uTime;
  uniform float uAlpha;
  uniform vec3 uCamPos;
  uniform vec3 uGold;
  uniform vec3 uCyan;
  varying vec3 vWorld;
  varying float vWave;

  void main() {
    if (uAlpha < 0.01) discard;
    vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
    if (n.y < 0.0) n = -n;
    vec3 V = normalize(uCamPos - vWorld);
    float fres = pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 3.4);

    // Warm golden reflection of the offshore platform's flare tower on the dark waves
    vec3 flarePos = vec3(7.5, 19.0, -3.5);
    vec3 Lf = normalize(flarePos - vWorld);
    float specFlare = pow(max(dot(reflect(-Lf, n), V), 0.0), 28.0);
    // Cool Petronas emerald-teal deck reflection
    vec3 Ldeck = normalize(vec3(0.0, 8.0, 0.0) - vWorld);
    float specDeck = pow(max(dot(reflect(-Ldeck, n), V), 0.0), 14.0);

    // Glowing cyan subsea energy pipelines radiating outward beneath the waves
    vec2 p = vWorld.xz;
    float r = length(p);
    float ang = atan(p.y, p.x);
    float spoke = 1.0 - smoothstep(0.015, 0.045, abs(fract(ang / 1.0472) - 0.5));
    float ring = 1.0 - smoothstep(0.08, 0.22, abs(fract(r / 12.0 - uTime * 0.12) - 0.5));
    float pulse = exp(-pow(fract(r / 24.0 - uTime * 0.22) - 0.5, 2.0) * 60.0);
    float pipe = spoke * smoothstep(5.0, 10.0, r) * (0.28 + pulse * 1.4);

    vec3 deepWater = vec3(0.008, 0.022, 0.048) + vec3(0.01, 0.05, 0.08) * fres;
    vec3 petronasTeal = vec3(0.0, 0.72, 0.66);
    vec3 col = deepWater
             + uGold * specFlare * 1.35
             + petronasTeal * specDeck * 0.55
             + uCyan * (pipe * 0.42 + ring * 0.09);

    float fade = exp(-r * r * 0.00045);
    col = mix(vec3(0.012, 0.018, 0.036), col, fade);
    gl_FragColor = vec4(col * uAlpha, uAlpha);
  }
`;

const flareVert = /* glsl */ `
  attribute vec3 aPosition;
  attribute float aSeed;
  uniform mat4 matrix_model;
  uniform mat4 matrix_viewProjection;
  uniform float uTime;
  uniform float uDpr;
  varying float vLife;
  void main() {
    float life = fract(uTime * (0.75 + aSeed * 0.45) + aSeed * 10.0);
    vec3 p = aPosition;
    p.y += life * 4.6;
    p.x += sin(uTime * 3.5 + aSeed * 30.0) * 0.55 * life + life * 1.1;
    p.z += cos(uTime * 2.8 + aSeed * 20.0) * 0.45 * life;
    vec4 clip = matrix_viewProjection * matrix_model * vec4(p, 1.0);
    vLife = life;
    gl_PointSize = clamp((16.0 - life * 11.0) * uDpr * (22.0 / max(clip.w, 3.0)), 3.0, 44.0);
    gl_Position = clip;
  }
`;

const flareFrag = /* glsl */ `
  uniform float uAlpha;
  varying float vLife;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float soft = 1.0 - smoothstep(0.0, 0.5, d);
    float env = smoothstep(0.0, 0.14, vLife) * (1.0 - smoothstep(0.35, 1.0, vLife));
    vec3 hot = mix(vec3(1.0, 0.96, 0.78), vec3(1.0, 0.48, 0.10), smoothstep(0.1, 0.85, vLife));
    float a = soft * soft * env * uAlpha;
    gl_FragColor = vec4(hot * a * 2.2, a);
  }
`;

function smoothstep(x, e0, e1) {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

export function createOffshoreScene(app, { reduced = false } = {}) {
  const device = app.graphicsDevice;
  const dpr = device.maxPixelRatio || 1;
  const worldLayer = app.scene.layers.getLayerById(pc.LAYERID_WORLD);
  let isReduced = reduced;

  const root = new pc.Entity('scene-offshore');
  root.enabled = false;
  app.root.addChild(root);

  /* ---- Animated dark South China Sea surface ---- */
  const oceanMesh = pc.Mesh.fromGeometry(device, new pc.PlaneGeometry({
    halfExtents: new pc.Vec2(72, 72), widthSegments: 72, lengthSegments: 72,
  }));
  const oceanMat = new pc.ShaderMaterial({
    uniqueName: 'halcyon-offshore-ocean',
    attributes: { aPosition: pc.SEMANTIC_POSITION },
    vertexGLSL: oceanVert,
    fragmentGLSL: oceanFrag,
  });
  oceanMat.cull = pc.CULLFACE_NONE;
  oceanMat.depthWrite = true;
  oceanMat.blendType = pc.BLEND_NONE;
  oceanMat.setParameter('uTime', 0);
  oceanMat.setParameter('uAlpha', 0);
  oceanMat.setParameter('uCamPos', [0, 12, 34]);
  oceanMat.setParameter('uGold', GOLD);
  oceanMat.setParameter('uCyan', CYAN);
  oceanMat.update();

  const oceanE = new pc.Entity('offshore-ocean');
  oceanE.addComponent('render', { meshInstances: [new pc.MeshInstance(oceanMesh, oceanMat)] });
  root.addChild(oceanE);

  /* ---- Sculpted PETRONAS Offshore Platform ---- */
  const rig = new pc.Entity('petronas-rig');
  root.addChild(rig);

  const mkMat = (diff, em, metal = 0.72, gloss = 0.7) => {
    const m = new pc.StandardMaterial();
    m.diffuse.set(diff[0], diff[1], diff[2]);
    m.emissive.set(em[0], em[1], em[2]);
    m.useMetalness = true;
    m.metalness = metal;
    m.gloss = gloss;
    m.update();
    return m;
  };

  const steelMat   = mkMat([0.16, 0.20, 0.26], [0.02, 0.03, 0.05], 0.85, 0.74);
  const deckMat    = mkMat([0.10, 0.13, 0.18], [0.01, 0.02, 0.04], 0.78, 0.65);
  const tealMat    = mkMat([0.00, 0.68, 0.62], [0.00, 0.32, 0.30], 0.55, 0.82); // Petronas Emerald Teal
  const goldLight  = mkMat([1.00, 0.82, 0.36], [0.85, 0.58, 0.14], 0.30, 0.90);
  const cyanBeacon = mkMat([0.35, 0.94, 1.00], [0.22, 0.72, 0.86], 0.20, 0.90);
  const redBeacon  = mkMat([1.00, 0.22, 0.16], [0.95, 0.14, 0.10], 0.10, 0.90);

  const boxMesh = pc.Mesh.fromGeometry(device, new pc.BoxGeometry({ halfExtents: new pc.Vec3(0.5, 0.5, 0.5) }));
  const cylMesh = pc.Mesh.fromGeometry(device, new pc.CylinderGeometry({ radius: 0.5, height: 1, capSegments: 16 }));

  const part = (mesh, pos, scale, mat, rot = [0, 0, 0]) => {
    const e = new pc.Entity();
    e.addComponent('render', { meshInstances: [new pc.MeshInstance(mesh, mat)] });
    e.setLocalPosition(pos[0], pos[1], pos[2]);
    e.setLocalScale(scale[0], scale[1], scale[2]);
    if (rot[0] || rot[1] || rot[2]) e.setLocalEulerAngles(rot[0], rot[1], rot[2]);
    rig.addChild(e);
    return e;
  };

  // 4 giant cylindrical jacket legs + cross-bracing descending into the ocean
  const legCoords = [[-4.4, -3.4], [4.4, -3.4], [-4.4, 3.4], [4.4, 3.4]];
  for (const [lx, lz] of legCoords) {
    part(cylMesh, [lx, 2.2, lz], [1.15, 11.5, 1.15], steelMat);
    part(cylMesh, [lx, 0.4, lz], [1.35, 0.7, 1.35], tealMat); // waterline splash zone band
  }
  // Diagonal jacket cross-braces
  part(boxMesh, [0, 2.8, -3.4], [9.4, 0.28, 0.28], steelMat, [0, 0, 26]);
  part(boxMesh, [0, 2.8, -3.4], [9.4, 0.28, 0.28], steelMat, [0, 0, -26]);
  part(boxMesh, [0, 2.8,  3.4], [9.4, 0.28, 0.28], steelMat, [0, 0, 26]);
  part(boxMesh, [0, 2.8,  3.4], [9.4, 0.28, 0.28], steelMat, [0, 0, -26]);

  // Lower cellar deck & main production deck
  part(boxMesh, [0, 5.8, 0], [11.6, 0.7, 9.2], deckMat);
  part(boxMesh, [0, 6.22, 4.64], [11.6, 0.16, 0.12], tealMat);  // Petronas teal edge trim
  part(boxMesh, [0, 6.22, -4.64], [11.6, 0.16, 0.12], tealMat);
  part(boxMesh, [0, 8.2, 0], [12.4, 0.65, 9.8], deckMat);
  part(boxMesh, [0, 8.6, 4.92], [12.4, 0.14, 0.10], goldLight); // lit perimeter deck handrail

  // Accommodation & Control Block (left side) with illuminated cabin windows
  part(boxMesh, [-3.6, 10.6, 0.4], [4.2, 4.2, 6.4], steelMat);
  part(boxMesh, [-3.6, 12.8, 0.4], [4.3, 0.35, 6.5], tealMat);
  for (let row = 0; row < 3; row++) {
    part(boxMesh, [-3.6, 9.6 + row * 1.05, 3.64], [3.2, 0.26, 0.08], goldLight);
    part(boxMesh, [-5.74, 9.6 + row * 1.05, 0.4], [0.08, 0.26, 4.8], goldLight);
  }

  // Cantilevered Helipad (top-left) with glowing cyan perimeter ring
  part(cylMesh, [-6.6, 12.9, 1.4], [4.6, 0.28, 4.6], deckMat);
  part(cylMesh, [-6.6, 13.06, 1.4], [4.2, 0.06, 4.2], cyanBeacon);
  part(cylMesh, [-6.6, 13.09, 1.4], [3.85, 0.07, 3.85], deckMat);
  // Helipad 'H' bars
  part(boxMesh, [-7.2, 13.14, 1.4], [0.22, 0.05, 1.6], goldLight);
  part(boxMesh, [-6.0, 13.14, 1.4], [0.22, 0.05, 1.6], goldLight);
  part(boxMesh, [-6.6, 13.14, 1.4], [1.2, 0.05, 0.22], goldLight);

  // Process Separators, Piping & Storage Tanks (right deck)
  part(cylMesh, [3.2, 9.5, 2.2], [1.5, 4.2, 1.5], steelMat, [0, 0, 90]);
  part(cylMesh, [3.2, 9.5, -0.2], [1.5, 4.2, 1.5], tealMat, [0, 0, 90]);
  part(cylMesh, [4.2, 10.1, -2.8], [1.7, 3.2, 1.7], steelMat);
  part(boxMesh, [1.8, 9.8, -2.5], [2.4, 2.2, 2.4], deckMat);

  // Central Towering Lattice Drilling Derrick
  const derrickCols = [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]];
  for (const [dx, dz] of derrickCols) {
    part(boxMesh, [0.4 + dx * 0.65, 14.5, -0.4 + dz * 0.65], [0.22, 12.5, 0.22], steelMat, [dz * 3.8, 0, -dx * 3.8]);
  }
  for (let lv = 0; lv < 4; lv++) {
    const s = 2.4 - lv * 0.42;
    part(boxMesh, [0.4, 10.2 + lv * 2.8, -0.4], [s, 0.16, s], lv === 3 ? tealMat : steelMat);
  }
  // Crown block + red aviation strobe at top of derrick
  part(boxMesh, [0.4, 20.8, -0.4], [0.9, 0.7, 0.9], goldLight);
  part(cylMesh, [0.4, 21.8, -0.4], [0.32, 0.32, 0.32], redBeacon);

  // Angled Flare Boom extending out to the right + burning flare stack
  part(boxMesh, [7.2, 14.2, -3.2], [0.34, 12.5, 0.34], steelMat, [10, 0, -44]);
  part(cylMesh, [11.2, 18.6, -3.9], [0.45, 1.2, 0.45], goldLight);

  // Offshore crane boom on front-right corner
  part(cylMesh, [5.4, 10.4, 3.6], [1.1, 3.6, 1.1], tealMat);
  part(boxMesh, [7.8, 13.6, 5.2], [0.28, 7.6, 0.28], goldLight, [28, 0, -34]);

  /* ---- Animated golden gas flare plume ---- */
  const FLARE_N = 90;
  const fPos = new Float32Array(FLARE_N * 3);
  const fSeed = new Float32Array(FLARE_N);
  for (let i = 0; i < FLARE_N; i++) {
    fPos[i * 3]     = 11.2 + (Math.random() - 0.5) * 0.4;
    fPos[i * 3 + 1] = 19.2;
    fPos[i * 3 + 2] = -3.9 + (Math.random() - 0.5) * 0.4;
    fSeed[i] = Math.random();
  }
  const flareMesh = new pc.Mesh(device);
  flareMesh.setPositions(fPos, 3);
  flareMesh.setVertexStream(pc.SEMANTIC_TEXCOORD0, fSeed, 1);
  flareMesh.update(pc.PRIMITIVE_POINTS);

  const flareMat = new pc.ShaderMaterial({
    uniqueName: 'halcyon-offshore-flare',
    attributes: { aPosition: pc.SEMANTIC_POSITION, aSeed: pc.SEMANTIC_TEXCOORD0 },
    vertexGLSL: flareVert,
    fragmentGLSL: flareFrag,
  });
  flareMat.cull = pc.CULLFACE_NONE;
  flareMat.depthWrite = false;
  flareMat.blendType = pc.BLEND_ADDITIVE;
  flareMat.setParameter('uTime', 0);
  flareMat.setParameter('uDpr', dpr);
  flareMat.setParameter('uAlpha', 0);
  flareMat.update();

  const flareMI = new pc.MeshInstance(flareMesh, flareMat, root);
  flareMI.cull = false;
  flareMI.visible = false;
  flareMI.drawOrder = 8;
  worldLayer.addMeshInstances([flareMI]);

  // Dramatic warm flare key light + Petronas teal under-deck wash
  const flareLight = new pc.Entity('offshore-flare-light');
  flareLight.addComponent('light', { type: 'point', color: new pc.Color(1.0, 0.72, 0.32), intensity: 6.0, range: 48 });
  flareLight.setLocalPosition(11.2, 20.5, -3.5);
  root.addChild(flareLight);

  const tealLight = new pc.Entity('offshore-teal-light');
  tealLight.addComponent('light', { type: 'point', color: new pc.Color(0.0, 0.85, 0.78), intensity: 2.1, range: 40 });
  tealLight.setLocalPosition(-10, 14, 16);
  root.addChild(tealLight);

  const camArr = new Float32Array(3);

  return {
    root,
    setReduced(r) { isReduced = r; },
    /** Dramatic low-ocean approach rising into a sweeping hero orbit around the PETRONAS platform. */
    getCameraPose(t, mx, my, outPos, outLook) {
      const ang = -0.58 + t * 1.15 + (isReduced ? 0 : mx * 0.24);
      const dist = 39.0 - smoothstep(t, 0.0, 0.65) * 8.0;
      const elev = 6.0 + smoothstep(t, 0.0, 0.85) * 9.5 + (isReduced ? 0 : my * 2.2);
      outPos.set(Math.sin(ang) * dist, elev, Math.cos(ang) * dist);
      outLook.set(0.8, 10.4 + t * 1.8, -0.4);
    },
    update(time, localT, alpha, camPos) {
      const show = alpha > 0.01;
      root.enabled = show;
      flareMI.visible = show;
      if (!show) return;

      camArr[0] = camPos.x; camArr[1] = camPos.y; camArr[2] = camPos.z;
      oceanMat.setParameter('uTime', isReduced ? 0 : time);
      oceanMat.setParameter('uAlpha', alpha);
      oceanMat.setParameter('uCamPos', camArr);

      flareMat.setParameter('uTime', isReduced ? 0 : time);
      flareMat.setParameter('uAlpha', alpha);

      // Live flickering firelight intensity on the rig steelwork
      flareLight.light.intensity = 5.5 + (isReduced ? 0 : Math.sin(time * 9.5) * 0.7 + Math.sin(time * 17.3) * 0.4);
    },
  };
}
