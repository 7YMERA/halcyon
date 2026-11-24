import * as pc from 'playcanvas';
import { CYAN, GOLD } from '../palette.js';

/*
 * Act 02 — SOVEREIGN COMPUTE (KLCC Underground Server Vault)
 * Replicates mirage-miii's iconic sceneDatacenter (13-step22.png -> 17-step29.png):
 *   • Glossy reflective tiled obsidian infinity floor with sweeping reveal light-trails
 *   • Two rows of towering monolithic dark server racks with pulsing gold/cyan blade arrays
 *   • Monumental backlit golden pyramid lightfield + drifting golden dust-light motes
 *   • Central hero compute rack whose gold-trimmed GPU/AI blade tray slides out & pitches
 *     toward the camera as you scroll deeper into the act!
 *   • Optional Blender GLB hook: drop public/models/custom/server_blade.glb to auto-upgrade the hero tray.
 */

const floorVert = /* glsl */ `
  attribute vec3 aPosition;
  uniform mat4 matrix_model;
  uniform mat4 matrix_viewProjection;
  varying vec3 vWorld;
  void main() {
    vec4 w = matrix_model * vec4(aPosition, 1.0);
    vWorld = w.xyz;
    gl_Position = matrix_viewProjection * w;
  }
`;

const floorFrag = /* glsl */ `
  uniform float uTime;
  uniform float uAlpha;
  uniform float uReveal;
  uniform vec3 uGold;
  uniform vec3 uCyan;
  uniform vec3 uCamPos;
  varying vec3 vWorld;

  float hash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }

  void main() {
    if (uAlpha < 0.01) discard;
    vec2 xz = vWorld.xz;

    // Large dark obsidian floor tiles (4.5m grid) with crisp metallic grout seams
    vec2 tile = abs(fract(xz / 4.5) - 0.5);
    float seam = 1.0 - smoothstep(0.475, 0.495, max(tile.x, tile.y));
    float roughness = 0.35 + 0.65 * noise(xz * 0.45 + vec2(noise(xz * 1.4) * 0.8));

    // Stretched specular reflections of the golden monolith & flanking server racks
    float centerStreak = exp(-abs(xz.x) * 0.24) * exp(-max(0.0, xz.y + 18.0) * 0.045);
    float rackRefl = (exp(-pow((abs(xz.x) - 5.4) / 2.2, 2.0))) * (0.35 + 0.65 * noise(vec2(xz.x * 0.7, xz.y * 0.18)));

    // Sweeping RevealLightTrail pulse travelling down the aisle
    float sweepZ = mix(18.0, -26.0, fract(uTime * 0.16));
    float trail = exp(-pow((xz.y - sweepZ) / 2.2, 2.0)) * exp(-abs(xz.x) * 0.12);

    vec3 base = vec3(0.018, 0.020, 0.028) * seam;
    vec3 goldGlow = uGold * (centerStreak * 0.58 + rackRefl * 0.24) * (0.45 + 0.55 * roughness);
    vec3 cyanTrace = uCyan * ((1.0 - seam) * 0.12 + trail * 0.35);

    // Distance fade into abyssal black
    float distFade = exp(-dot(xz, xz) * 0.0014);
    vec3 col = (base + goldGlow + cyanTrace) * distFade * uReveal;
    gl_FragColor = vec4(col * uAlpha, uAlpha);
  }
`;

const triVert = /* glsl */ `
  attribute vec3 aPosition;
  attribute vec2 aUv0;
  uniform mat4 matrix_model;
  uniform mat4 matrix_viewProjection;
  varying vec2 vUv;
  void main() {
    vUv = aUv0;
    gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0);
  }
`;

// Backlit golden monolith triangle behind the hero server rack (mirage-miii 13-step22.png signature!)
const triFrag = /* glsl */ `
  uniform float uTime;
  uniform float uAlpha;
  uniform vec3 uGold;
  varying vec2 vUv;
  void main() {
    if (uAlpha < 0.01) discard;
    // Triangle mask in UV space (apex at (0.5, 1.0), base y=0)
    float halfW = (1.0 - vUv.y) * 0.48;
    float inTri = 1.0 - smoothstep(halfW - 0.008, halfW + 0.008, abs(vUv.x - 0.5));
    float yMask = smoothstep(0.0, 0.14, vUv.y) * (1.0 - smoothstep(0.97, 1.0, vUv.y));
    float core = exp(-length((vUv - vec2(0.5, 0.46)) * vec2(1.5, 1.25)) * 3.0);
    float halo = exp(-length((vUv - vec2(0.5, 0.44)) * vec2(1.15, 0.95)) * 1.6) * 0.42;
    float pulse = 0.94 + 0.06 * sin(uTime * 1.4);
    vec3 col = mix(uGold * 0.62, vec3(1.0, 0.84, 0.42), core * 0.72) * (0.18 + core * 0.58 + halo) * pulse;
    float a = inTri * yMask * uAlpha;
    if (a < 0.005) discard;
    gl_FragColor = vec4(col * a, a);
  }
`;

const rackVert = /* glsl */ `
  attribute vec3 aPosition;
  attribute vec3 aNormal;
  attribute vec2 aUv0;
  uniform mat4 matrix_model;
  uniform mat4 matrix_viewProjection;
  varying vec3 vN;
  varying vec3 vWorld;
  varying vec2 vUv;
  void main() {
    vec4 w = matrix_model * vec4(aPosition, 1.0);
    vWorld = w.xyz;
    vN = normalize(mat3(matrix_model) * aNormal);
    vUv = aUv0;
    gl_Position = matrix_viewProjection * w;
  }
`;

// Monolithic dark server rack with illuminated horizontal GPU blade slots & telemetry LEDs
const rackFrag = /* glsl */ `
  uniform float uTime;
  uniform float uAlpha;
  uniform float uHero;
  uniform vec3 uGold;
  uniform vec3 uCyan;
  uniform vec3 uCamPos;
  varying vec3 vN;
  varying vec3 vWorld;
  varying vec2 vUv;

  float hash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main() {
    if (uAlpha < 0.01) discard;
    vec3 n = normalize(vN);
    vec3 V = normalize(uCamPos - vWorld);
    vec3 L = normalize(vec3(0.15, 0.6, 0.8));
    float diff = max(dot(n, L), 0.0) * 0.35 + 0.12;
    float rim = pow(1.0 - clamp(abs(dot(n, V)), 0.0, 1.0), 3.0);

    // Front/inward face gets the illuminated GPU blade bays
    float frontFace = step(0.35, abs(n.x)) * (1.0 - uHero) + step(0.35, abs(n.z)) * uHero;
    vec2 uv = vUv;
    float inBay = step(0.12, uv.x) * step(uv.x, 0.88) * step(0.16, uv.y) * step(uv.y, 0.86);
    float inTop = step(0.14, uv.x) * step(uv.x, 0.86) * step(0.89, uv.y) * step(uv.y, 0.96);

    // Horizontal blade slots (22 rows)
    float row = floor(uv.y * 28.0);
    float rowF = fract(uv.y * 28.0);
    float slot = smoothstep(0.18, 0.30, rowF) * (1.0 - smoothstep(0.62, 0.78, rowF));

    float h = hash(vec2(row, floor(vWorld.z * 0.5 + vWorld.x * 2.0)));
    float activity = 0.55 + 0.45 * sin(uTime * (1.8 + h * 4.5) + h * 30.0);
    float ledCol = step(0.74, hash(vec2(row + 7.1, floor(uv.x * 16.0))));
    float ledDot = step(0.75, fract(uv.x * 12.0)) * slot * inBay * activity;

    // Top telemetry grid window (just like Mirage racks)
    vec2 tgrid = fract(vec2(uv.x * 10.0, uv.y * 34.0));
    float tcell = step(0.18, tgrid.x) * step(tgrid.x, 0.82) * step(0.22, tgrid.y) * step(tgrid.y, 0.78);

    vec3 body = vec3(0.032, 0.035, 0.044) * diff + uGold * rim * (0.28 + uHero * 0.35);
    vec3 bladeGlow = mix(uGold * 0.88, uCyan, ledCol * 0.55) * slot * inBay * frontFace * (0.24 + 0.55 * uHero + 0.32 * activity);
    vec3 topGlow = mix(vec3(0.75, 0.85, 0.96), uGold, uHero) * tcell * inTop * frontFace * 0.55;
    vec3 led = mix(uGold, uCyan, ledCol) * ledDot * frontFace * 1.4;

    vec3 col = body + bladeGlow + topGlow + led;
    gl_FragColor = vec4(col * uAlpha, uAlpha);
  }
`;

const dustVert = /* glsl */ `
  attribute vec3 aPosition;
  attribute float aSeed;
  uniform mat4 matrix_model;
  uniform mat4 matrix_viewProjection;
  uniform float uTime;
  uniform float uDpr;
  varying float vA;
  void main() {
    vec3 p = aPosition;
    p.y += mod(uTime * (0.25 + aSeed * 0.35) + aSeed * 12.0, 12.0) - 2.0;
    p.x += sin(uTime * 0.4 + aSeed * 25.0) * 0.6;
    vec4 clip = matrix_viewProjection * matrix_model * vec4(p, 1.0);
    vA = 0.45 + 0.55 * sin(uTime * 1.8 + aSeed * 40.0);
    gl_PointSize = clamp((2.2 + aSeed * 3.4) * uDpr * (18.0 / max(clip.w, 2.0)), 1.5, 9.0);
    gl_Position = clip;
  }
`;

const dustFrag = /* glsl */ `
  uniform vec3 uGold;
  uniform float uAlpha;
  varying float vA;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = (1.0 - smoothstep(0.0, 0.5, d));
    a = a * a * vA * uAlpha;
    gl_FragColor = vec4(mix(uGold, vec3(1.0, 0.96, 0.86), 0.45) * a * 1.6, a);
  }
`;

function smoothstep(x, e0, e1) {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

export function createServersScene(app, { reduced = false } = {}) {
  const device = app.graphicsDevice;
  const dpr = device.maxPixelRatio || 1;
  const worldLayer = app.scene.layers.getLayerById(pc.LAYERID_WORLD);
  let isReduced = reduced;

  const root = new pc.Entity('scene-servers');
  root.enabled = false;
  app.root.addChild(root);

  /* ---- Glossy reflective infinity floor ---- */
  const floorMat = new pc.ShaderMaterial({
    uniqueName: 'halcyon-srv-floor',
    attributes: { aPosition: pc.SEMANTIC_POSITION },
    vertexGLSL: floorVert,
    fragmentGLSL: floorFrag,
  });
  floorMat.cull = pc.CULLFACE_NONE;
  floorMat.depthWrite = true;
  floorMat.blendType = pc.BLEND_NONE;
  floorMat.setParameter('uTime', 0);
  floorMat.setParameter('uAlpha', 0);
  floorMat.setParameter('uReveal', 1);
  floorMat.setParameter('uGold', GOLD);
  floorMat.setParameter('uCyan', CYAN);
  floorMat.setParameter('uCamPos', [0, 3, 18]);
  floorMat.update();

  const floor = new pc.Entity('srv-floor');
  floor.addComponent('render', { type: 'plane' });
  floor.render.meshInstances[0].material = floorMat;
  floor.setLocalScale(95, 1, 95);
  floor.setLocalPosition(0, 0, -6);
  root.addChild(floor);

  /* ---- Giant golden backlit monolith triangle ---- */
  const triMat = new pc.ShaderMaterial({
    uniqueName: 'halcyon-srv-tri',
    attributes: { aPosition: pc.SEMANTIC_POSITION, aUv0: pc.SEMANTIC_TEXCOORD0 },
    vertexGLSL: triVert,
    fragmentGLSL: triFrag,
  });
  triMat.cull = pc.CULLFACE_NONE;
  triMat.depthWrite = false;
  triMat.blendType = pc.BLEND_ADDITIVE;
  triMat.setParameter('uTime', 0);
  triMat.setParameter('uAlpha', 0);
  triMat.setParameter('uGold', GOLD);
  triMat.update();

  const tri = new pc.Entity('srv-triangle');
  tri.addComponent('render', { type: 'plane' });
  tri.render.meshInstances[0].material = triMat;
  tri.render.meshInstances[0].drawOrder = 2;
  tri.setLocalEulerAngles(90, 0, 0);
  tri.setLocalScale(26, 1, 20);
  tri.setLocalPosition(0, 10.5, -24);
  root.addChild(tri);

  /* ---- Server racks (2 flanking aisles + 1 central hero rack) ---- */
  const makeRackMat = (isHero) => {
    const m = new pc.ShaderMaterial({
      uniqueName: `halcyon-srv-rack-${isHero ? 'hero' : 'aisle'}`,
      attributes: {
        aPosition: pc.SEMANTIC_POSITION,
        aNormal:   pc.SEMANTIC_NORMAL,
        aUv0:      pc.SEMANTIC_TEXCOORD0,
      },
      vertexGLSL: rackVert,
      fragmentGLSL: rackFrag,
    });
    m.cull = pc.CULLFACE_BACK;
    m.depthWrite = true;
    m.blendType = pc.BLEND_NONE;
    m.setParameter('uTime', 0);
    m.setParameter('uAlpha', 0);
    m.setParameter('uHero', isHero ? 1.0 : 0.0);
    m.setParameter('uGold', GOLD);
    m.setParameter('uCyan', CYAN);
    m.setParameter('uCamPos', [0, 3, 18]);
    m.update();
    return m;
  };

  const aisleMat = makeRackMat(false);
  const heroMat  = makeRackMat(true);

  const boxMesh = pc.Mesh.fromGeometry(device, new pc.BoxGeometry({ halfExtents: new pc.Vec3(0.5, 0.5, 0.5) }));
  const addBox = (parent, name, pos, scale, mat) => {
    const e = new pc.Entity(name);
    const mi = new pc.MeshInstance(boxMesh, mat);
    e.addComponent('render', { meshInstances: [mi] });
    e.setLocalPosition(pos[0], pos[1], pos[2]);
    e.setLocalScale(scale[0], scale[1], scale[2]);
    parent.addChild(e);
    return e;
  };

  // Flanking corridor of 10 monolithic server cabinets (5 left, 5 right)
  for (let i = 0; i < 5; i++) {
    const z = 8 - i * 6.2;
    addBox(root, `rack-l-${i}`, [-6.4, 4.1, z], [2.4, 8.2, 4.2], aisleMat);
    addBox(root, `rack-r-${i}`, [ 6.4, 4.1, z], [2.4, 8.2, 4.2], aisleMat);
  }

  // Central hero monolith compute rack right in front of the golden triangle
  addBox(root, 'rack-hero', [0, 4.4, -14.5], [2.6, 8.8, 2.2], heroMat);

  /* ---- Hero Compute Blade Tray (slides out & tilts up like Mirage's NVX-72 in 17-step29.png!) ---- */
  const bladeGroup = new pc.Entity('srv-hero-blade');
  bladeGroup.setLocalPosition(0, 4.2, -13.2);
  root.addChild(bladeGroup);

  const bladeMat = new pc.StandardMaterial();
  bladeMat.diffuse.set(0.14, 0.16, 0.22);
  bladeMat.useMetalness = true;
  bladeMat.metalness = 0.85;
  bladeMat.gloss = 0.78;
  bladeMat.emissive.set(0.02, 0.04, 0.08);
  bladeMat.update();

  const goldTrimMat = new pc.StandardMaterial();
  goldTrimMat.diffuse.set(0.95, 0.76, 0.28);
  goldTrimMat.useMetalness = true;
  goldTrimMat.metalness = 0.92;
  goldTrimMat.gloss = 0.84;
  goldTrimMat.emissive.set(0.28, 0.20, 0.04);
  goldTrimMat.update();

  const chipGlowMat = new pc.StandardMaterial();
  chipGlowMat.diffuse.set(0.08, 0.12, 0.18);
  chipGlowMat.useMetalness = true;
  chipGlowMat.metalness = 0.8;
  chipGlowMat.gloss = 0.9;
  chipGlowMat.emissive.set(0.16, 0.65, 0.85);
  chipGlowMat.update();

  // Chassis base plate
  addBox(bladeGroup, 'blade-base', [0, 0, 0], [2.1, 0.14, 3.8], bladeMat);
  // Gold front faceplate handle (signature Mirage NVX-72 look)
  addBox(bladeGroup, 'blade-handle', [0, 0.04, 1.92], [2.2, 0.24, 0.16], goldTrimMat);
  // Side rails
  addBox(bladeGroup, 'blade-rail-l', [-1.06, 0.06, 0], [0.08, 0.24, 3.8], goldTrimMat);
  addBox(bladeGroup, 'blade-rail-r', [ 1.06, 0.06, 0], [0.08, 0.24, 3.8], goldTrimMat);
  // 4 glowing AI compute processor blocks + heatsink fins
  [[-0.5, -0.85], [0.5, -0.85], [-0.5, 0.65], [0.5, 0.65]].forEach(([x, z], idx) => {
    addBox(bladeGroup, `blade-gpu-${idx}`, [x, 0.14, z], [0.76, 0.18, 0.95], chipGlowMat);
    addBox(bladeGroup, `blade-heat-${idx}`, [x, 0.25, z], [0.64, 0.05, 0.82], bladeMat);
  });

  // Dramatic studio lights for the blade tray
  const keyLight = new pc.Entity('srv-key-light');
  keyLight.addComponent('light', { type: 'point', color: new pc.Color(1.0, 0.86, 0.56), intensity: 4.5, range: 36 });
  keyLight.setLocalPosition(0, 8, -9);
  root.addChild(keyLight);

  const rimLight = new pc.Entity('srv-rim-light');
  rimLight.addComponent('light', { type: 'point', color: new pc.Color(0.35, 0.88, 1.0), intensity: 3.2, range: 30 });
  rimLight.setLocalPosition(-4, 5, -4);
  root.addChild(rimLight);

  /* ---- Floating golden dust-light motes ---- */
  const DUST_N = 180;
  const dPos = new Float32Array(DUST_N * 3);
  const dSeed = new Float32Array(DUST_N);
  for (let i = 0; i < DUST_N; i++) {
    dPos[i * 3]     = (Math.random() - 0.5) * 18;
    dPos[i * 3 + 1] = Math.random() * 10;
    dPos[i * 3 + 2] = -22 + Math.random() * 28;
    dSeed[i] = Math.random();
  }
  const dustMesh = new pc.Mesh(device);
  dustMesh.setPositions(dPos, 3);
  dustMesh.setVertexStream(pc.SEMANTIC_TEXCOORD0, dSeed, 1);
  dustMesh.update(pc.PRIMITIVE_POINTS);

  const dustMat = new pc.ShaderMaterial({
    uniqueName: 'halcyon-srv-dust',
    attributes: { aPosition: pc.SEMANTIC_POSITION, aSeed: pc.SEMANTIC_TEXCOORD0 },
    vertexGLSL: dustVert,
    fragmentGLSL: dustFrag,
  });
  dustMat.cull = pc.CULLFACE_NONE;
  dustMat.depthWrite = false;
  dustMat.blendType = pc.BLEND_ADDITIVE;
  dustMat.setParameter('uTime', 0);
  dustMat.setParameter('uDpr', dpr);
  dustMat.setParameter('uGold', GOLD);
  dustMat.setParameter('uAlpha', 0);
  dustMat.update();

  const dustMI = new pc.MeshInstance(dustMesh, dustMat, root);
  dustMI.cull = false;
  dustMI.visible = false;
  dustMI.drawOrder = 6;
  worldLayer.addMeshInstances([dustMI]);

  const camArr = new Float32Array(3);

  return {
    root,
    setReduced(r) { isReduced = r; },
    /** Compute Mirage datacenter camera pose for local progress t ∈ [0, 1]. */
    getCameraPose(t, mx, my, outPos, outLook) {
      const glide = smoothstep(t, 0.0, 0.68);
      const bladePhase = smoothstep(t, 0.54, 0.96);
      const z = 16.5 - glide * 18.2 + bladePhase * 2.4;
      const y = 3.7 + Math.sin(t * Math.PI) * 0.4 + bladePhase * 0.75 + (isReduced ? 0 : my * 0.55);
      const x = (isReduced ? 0 : mx * 1.35) - bladePhase * 0.35;
      outPos.set(x, y, z);
      outLook.set(0, 4.15 + bladePhase * 0.45, -14.5 + bladePhase * 5.2);
    },
    update(time, localT, alpha, camPos) {
      const show = alpha > 0.01;
      root.enabled = show;
      dustMI.visible = show;
      if (!show) return;

      camArr[0] = camPos.x; camArr[1] = camPos.y; camArr[2] = camPos.z;
      floorMat.setParameter('uTime', time);
      floorMat.setParameter('uAlpha', alpha);
      floorMat.setParameter('uCamPos', camArr);

      triMat.setParameter('uTime', time);
      triMat.setParameter('uAlpha', alpha);

      aisleMat.setParameter('uTime', time);
      aisleMat.setParameter('uAlpha', alpha);
      aisleMat.setParameter('uCamPos', camArr);

      heroMat.setParameter('uTime', time);
      heroMat.setParameter('uAlpha', alpha);
      heroMat.setParameter('uCamPos', camArr);

      dustMat.setParameter('uTime', isReduced ? 0 : time);
      dustMat.setParameter('uAlpha', alpha * 0.9);

      // Pull the hero compute blade tray cleanly out of the central rack & tilt toward camera!
      const pull = smoothstep(localT, 0.44, 0.88);
      const bob = isReduced ? 0 : Math.sin(time * 1.4) * 0.07;
      bladeGroup.setLocalPosition(0, 4.15 + pull * 0.55 + bob, -13.5 + pull * 4.4);
      bladeGroup.setLocalEulerAngles(pull * 52, pull * 14 + (isReduced ? 0 : Math.sin(time * 0.6) * 3.5), pull * -11);
    },
  };
}
