import * as pc from 'playcanvas';
import { CYAN, GOLD } from '../palette.js';

/*
 * Act 04 — NATIONAL MOBILITY (Cars & Malaysia's Rail Advancement: KTM ETS, Monorail, LRT & MRT)
 * Inspired by mirage-miii's sceneCar studio tracking shot + elevated multi-tier rail transit:
 *   • Dark obsidian highway studio floor with streaming speed-light lanes & reflections
 *   • Sleek aerodynamic Malaysian EV silhouette (glowing cyan DRL front bar, crimson rear tail-bar,
 *     floating sculpted body + wheel wells) cruising on the lower expressway deck
 *   • Four color-coded elevated Malaysian rapid rail systems gliding smoothly overhead & alongside:
 *       0. KTM ETS      — sleek silver-gold intercity high-speed train
 *       1. KL MONORAIL  — iconic emerald-cyan straddle-beam train elevated on a single concrete guideway
 *       2. LRT          — crisp white-cobalt driverless articulated urban light rail
 *       3. MRT          — modern gold-cyan Klang Valley mass rapid transit train sweeping high overhead
 *   • Interactive focus switcher (`all` | `ev` | `ktm` | `monorail` | `lrt` | `mrt`) lets visitors
 *     lock the camera onto any vehicle or watch the entire multi-level Malaysian transit symphony!
 *   • Blender GLB ready: drop custom GLBs in public/models/custom/ to swap in bespoke hero vehicles.
 */

export const TRANSIT_MODES = [
  { id: 'all',      label: 'All Systems', tag: 'INTEGRATED CORRIDOR' },
  { id: 'ev',       label: 'National EV', tag: 'AUTONOMOUS EXPRESSWAY' },
  { id: 'ktm',      label: 'KTM ETS',     tag: '160 KM/H INTERCITY' },
  { id: 'monorail', label: 'Monorail',    tag: 'KL STRADDLE BEAM' },
  { id: 'lrt',      label: 'LRT',         tag: 'DRIVERLESS URBAN' },
  { id: 'mrt',      label: 'MRT',         tag: 'KLANG VALLEY RAPID' },
];

const roadVert = /* glsl */ `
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

const roadFrag = /* glsl */ `
  uniform float uTime;
  uniform float uAlpha;
  uniform vec3 uCyan;
  uniform vec3 uGold;
  varying vec3 vWorld;

  void main() {
    if (uAlpha < 0.01) discard;
    vec2 p = vWorld.xz;

    // Flowing high-speed highway asphalt grid & dashed lane dividers moving in -Z
    float zScroll = p.y - uTime * 22.0;
    float laneEdge = exp(-pow((abs(p.x) - 5.2) / 0.14, 2.0));
    float centerDash = exp(-pow(p.x / 0.10, 2.0)) * step(0.45, fract(zScroll * 0.16));
    float sideSpeed = exp(-pow((abs(p.x) - 7.4) / 0.25, 2.0)) * pow(fract(zScroll * 0.045 + abs(p.x)), 6.0);

    // Subtle glossy wet-studio reflection under the EV car & overhead rail glow
    float carRefl = exp(-dot(p * vec2(0.45, 0.18), p * vec2(0.45, 0.18)));
    float tailRefl = exp(-pow((p.x) / 1.4, 2.0)) * exp(-pow((p.y - 4.5) / 4.2, 2.0));

    vec3 base = vec3(0.015, 0.018, 0.028);
    vec3 col = base
             + uCyan * (laneEdge * 0.42 + sideSpeed * 1.15 + carRefl * 0.24)
             + uGold * (centerDash * 0.48)
             + vec3(1.0, 0.14, 0.12) * tailRefl * 0.45;

    float fade = exp(-dot(p, p) * 0.00075);
    gl_FragColor = vec4(col * fade * uAlpha, uAlpha);
  }
`;

const streakVert = /* glsl */ `
  attribute vec3 aPosition;
  attribute float aSeed;
  attribute float aKind;
  uniform mat4 matrix_model;
  uniform mat4 matrix_viewProjection;
  uniform float uTime;
  varying float vFade;
  varying float vKind;
  void main() {
    vec3 p = aPosition;
    float z = mod(p.z + uTime * (26.0 + aSeed * 18.0) + 45.0, 90.0) - 45.0;
    p.z = z;
    vFade = 1.0 - smoothstep(24.0, 44.0, abs(z));
    vKind = aKind;
    gl_Position = matrix_viewProjection * matrix_model * vec4(p, 1.0);
  }
`;

const streakFrag = /* glsl */ `
  uniform vec3 uCyan;
  uniform vec3 uGold;
  uniform float uAlpha;
  varying float vFade;
  varying float vKind;
  void main() {
    vec3 col = mix(uCyan, uGold, vKind);
    float a = vFade * 0.85 * uAlpha;
    gl_FragColor = vec4(col * a * 1.8, a);
  }
`;

function smoothstep(x, e0, e1) {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

export function createTransitScene(app, { reduced = false } = {}) {
  const device = app.graphicsDevice;
  const worldLayer = app.scene.layers.getLayerById(pc.LAYERID_WORLD);
  let isReduced = reduced;

  const root = new pc.Entity('scene-transit');
  root.enabled = false;
  app.root.addChild(root);

  /* ---- Glossy expressway studio floor ---- */
  const roadMat = new pc.ShaderMaterial({
    uniqueName: 'halcyon-transit-road',
    attributes: { aPosition: pc.SEMANTIC_POSITION },
    vertexGLSL: roadVert,
    fragmentGLSL: roadFrag,
  });
  roadMat.cull = pc.CULLFACE_NONE;
  roadMat.depthWrite = true;
  roadMat.blendType = pc.BLEND_NONE;
  roadMat.setParameter('uTime', 0);
  roadMat.setParameter('uAlpha', 0);
  roadMat.setParameter('uCyan', CYAN);
  roadMat.setParameter('uGold', GOLD);
  roadMat.update();

  const road = new pc.Entity('transit-road');
  road.addComponent('render', { type: 'plane' });
  road.render.meshInstances[0].material = roadMat;
  road.setLocalScale(110, 1, 110);
  root.addChild(road);

  const mkMat = (diff, em, metal = 0.82, gloss = 0.85) => {
    const m = new pc.StandardMaterial();
    m.diffuse.set(diff[0], diff[1], diff[2]);
    m.emissive.set(em[0], em[1], em[2]);
    m.useMetalness = true;
    m.metalness = metal;
    m.gloss = gloss;
    m.update();
    return m;
  };

  const bodyDark    = mkMat([0.10, 0.12, 0.17], [0.02, 0.03, 0.06], 0.90, 0.90);
  const bodySilver  = mkMat([0.78, 0.84, 0.92], [0.08, 0.12, 0.18], 0.88, 0.88);
  const glassDark   = mkMat([0.04, 0.08, 0.16], [0.06, 0.16, 0.28], 0.95, 0.95);
  const railBeam    = mkMat([0.12, 0.15, 0.22], [0.02, 0.04, 0.08], 0.65, 0.60);
  const cyanGlow    = mkMat([0.35, 0.94, 1.00], [0.30, 0.88, 1.00], 0.10, 0.95);
  const goldGlow    = mkMat([1.00, 0.80, 0.25], [0.95, 0.68, 0.16], 0.10, 0.95);
  const emeraldGlow = mkMat([0.12, 0.92, 0.64], [0.08, 0.82, 0.56], 0.10, 0.95);
  const cobaltGlow  = mkMat([0.28, 0.58, 1.00], [0.22, 0.52, 1.00], 0.10, 0.95);
  const tailRed     = mkMat([1.00, 0.15, 0.12], [1.00, 0.12, 0.10], 0.10, 0.95);
  const warmWin     = mkMat([1.00, 0.92, 0.72], [0.82, 0.72, 0.45], 0.10, 0.90);

  const boxMesh = pc.Mesh.fromGeometry(device, new pc.BoxGeometry({ halfExtents: new pc.Vec3(0.5, 0.5, 0.5) }));
  const cylMesh = pc.Mesh.fromGeometry(device, new pc.CylinderGeometry({ radius: 0.5, height: 1, capSegments: 18 }));

  const addPart = (parent, mesh, pos, scale, mat, rot = [0, 0, 0]) => {
    const e = new pc.Entity();
    e.addComponent('render', { meshInstances: [new pc.MeshInstance(mesh, mat)] });
    e.setLocalPosition(pos[0], pos[1], pos[2]);
    e.setLocalScale(scale[0], scale[1], scale[2]);
    if (rot[0] || rot[1] || rot[2]) e.setLocalEulerAngles(rot[0], rot[1], rot[2]);
    parent.addChild(e);
    return e;
  };

  /* ---- 1. Sleek Malaysian National EV Car (center expressway, Mirage sceneCar vibe!) ---- */
  const ev = new pc.Entity('malaysia-ev');
  ev.setLocalPosition(0, 0.15, 1.5);
  root.addChild(ev);
  // Lower aerodynamic chassis + cabin greenhouse + fastback slope
  addPart(ev, boxMesh, [0, 0.62, 0],     [2.15, 0.58, 4.95], bodyDark);
  addPart(ev, boxMesh, [0, 1.08, 0.25],  [1.76, 0.46, 2.55], glassDark);
  addPart(ev, boxMesh, [0, 0.92, -1.35], [1.82, 0.26, 1.35], bodyDark, [14, 0, 0]);
  addPart(ev, boxMesh, [0, 0.95, 1.65],  [1.74, 0.24, 1.25], bodyDark, [-16, 0, 0]);
  // Signature full-width cyan DRL lightbar (front) & glowing crimson lightbar (rear)
  addPart(ev, boxMesh, [0, 0.68, -2.49], [1.96, 0.08, 0.08], cyanGlow);
  addPart(ev, boxMesh, [0, 0.72,  2.49], [2.00, 0.09, 0.08], tailRed);
  // Side aero rocker light strips
  addPart(ev, boxMesh, [-1.09, 0.38, 0], [0.05, 0.06, 3.6], cyanGlow);
  addPart(ev, boxMesh, [ 1.09, 0.38, 0], [0.05, 0.06, 3.6], cyanGlow);
  // 4 alloy wheels with glowing rim rings
  [[-1.06, -1.48], [1.06, -1.48], [-1.06, 1.48], [1.06, 1.48]].forEach(([wx, wz]) => {
    addPart(ev, cylMesh, [wx, 0.38, wz], [0.74, 0.28, 0.74], bodyDark, [0, 0, 90]);
    addPart(ev, cylMesh, [wx * 1.04, 0.38, wz], [0.46, 0.14, 0.46], cyanGlow, [0, 0, 90]);
  });

  /* ---- Helper: Build an elevated Malaysian transit viaduct + articulated illuminated train ---- */
  function buildTrainSystem({ name, x, y, cars = 4, carLen = 5.4, accentMat, bodyMat = bodySilver, straddleBeam = false, speed = 16, dir = -1 }) {
    const track = new pc.Entity(`track-${name}`);
    track.setLocalPosition(x, y, 0);
    root.addChild(track);

    // Concrete elevated viaduct deck or iconic KL Monorail single straddle beam
    const deckW = straddleBeam ? 0.95 : 2.8;
    const deckH = straddleBeam ? 1.15 : 0.55;
    addPart(track, boxMesh, [0, -deckH * 0.5, 0], [deckW, deckH, 110], railBeam);
    // Glowing power/guide rail edges along the full viaduct
    addPart(track, boxMesh, [-deckW * 0.52, 0.04, 0], [0.08, 0.08, 110], accentMat);
    addPart(track, boxMesh, [ deckW * 0.52, 0.04, 0], [0.08, 0.08, 110], accentMat);

    // Support pillars down to ground
    for (let pz = -42; pz <= 42; pz += 14) {
      addPart(track, boxMesh, [0, -y * 0.5 - deckH * 0.5, pz], [straddleBeam ? 0.85 : 1.1, y, 1.2], railBeam);
    }

    // Articulated multi-car train entity
    const train = new pc.Entity(`train-${name}`);
    track.addChild(train);

    const totalLen = cars * (carLen + 0.35);
    for (let c = 0; c < cars; c++) {
      const cz = -totalLen * 0.5 + c * (carLen + 0.35) + carLen * 0.5;
      const carY = straddleBeam ? 1.05 : 1.15;
      // Car body
      addPart(train, boxMesh, [0, carY, cz], [2.2, 2.0, carLen], bodyMat);
      // Continuous tinted window band + warm interior glow
      addPart(train, boxMesh, [0, carY + 0.24, cz], [2.26, 0.62, carLen * 0.88], warmWin);
      // Livery accent stripe along both sides
      addPart(train, boxMesh, [0, carY - 0.42, cz], [2.28, 0.24, carLen * 0.98], accentMat);
      // Roof HVAC pods
      addPart(train, boxMesh, [0, carY + 1.08, cz], [1.4, 0.18, carLen * 0.65], railBeam);

      // Monorail skirt hugging the straddle beam
      if (straddleBeam) {
        addPart(train, boxMesh, [-0.82, 0.12, cz], [0.45, 0.9, carLen * 0.96], bodyMat);
        addPart(train, boxMesh, [ 0.82, 0.12, cz], [0.45, 0.9, carLen * 0.96], bodyMat);
      }

      // Aerodynamic front & rear noses with LED headlights / tail-lights
      if (c === 0) {
        addPart(train, boxMesh, [0, carY - 0.12, cz - carLen * 0.54], [2.05, 1.55, 0.95], bodyMat, [18, 0, 0]);
        addPart(train, boxMesh, [0, carY - 0.35, cz - carLen * 0.66], [1.75, 0.16, 0.12], dir < 0 ? cyanGlow : tailRed);
      }
      if (c === cars - 1) {
        addPart(train, boxMesh, [0, carY - 0.12, cz + carLen * 0.54], [2.05, 1.55, 0.95], bodyMat, [-18, 0, 0]);
        addPart(train, boxMesh, [0, carY - 0.35, cz + carLen * 0.66], [1.75, 0.16, 0.12], dir > 0 ? cyanGlow : tailRed);
      }
    }

    return { name, track, train, x, y, speed, dir, z: 0 };
  }

  // The 4 iconic Malaysian rail systems arranged in an epic multi-tier corridor!
  const trains = {
    ktm:      buildTrainSystem({ name: 'ktm',      x: -8.8, y: 2.2, cars: 5, carLen: 5.6, accentMat: goldGlow,    speed: 22, dir: -1 }),
    monorail: buildTrainSystem({ name: 'monorail', x:  8.4, y: 4.8, cars: 4, carLen: 4.2, accentMat: emeraldGlow, straddleBeam: true, speed: 13, dir: 1 }),
    lrt:      buildTrainSystem({ name: 'lrt',      x: -5.4, y: 6.8, cars: 4, carLen: 4.8, accentMat: cobaltGlow,  speed: 16, dir: 1 }),
    mrt:      buildTrainSystem({ name: 'mrt',      x:  4.8, y: 9.2, cars: 5, carLen: 5.2, accentMat: cyanGlow,    speed: 19, dir: -1 }),
  };

  /* ---- Mirage-style sweeping speed datalight streaks along the corridor ---- */
  const STREAKS = 64;
  const sPos = new Float32Array(STREAKS * 6);
  const sSeed = new Float32Array(STREAKS * 2);
  const sKind = new Float32Array(STREAKS * 2);
  for (let i = 0; i < STREAKS; i++) {
    const sx = (Math.random() > 0.5 ? 1 : -1) * (3.2 + Math.random() * 11.5);
    const sy = 0.4 + Math.random() * 11.5;
    const sz = (Math.random() - 0.5) * 80;
    const len = 3.5 + Math.random() * 6.5;
    const sd = Math.random();
    const kd = Math.random() < 0.4 ? 1 : 0;
    sPos[i * 6]     = sx; sPos[i * 6 + 1] = sy; sPos[i * 6 + 2] = sz;
    sPos[i * 6 + 3] = sx; sPos[i * 6 + 4] = sy; sPos[i * 6 + 5] = sz + len;
    sSeed[i * 2] = sSeed[i * 2 + 1] = sd;
    sKind[i * 2] = sKind[i * 2 + 1] = kd;
  }
  const streakMesh = new pc.Mesh(device);
  streakMesh.setPositions(sPos, 3);
  streakMesh.setVertexStream(pc.SEMANTIC_TEXCOORD0, sSeed, 1);
  streakMesh.setVertexStream(pc.SEMANTIC_TEXCOORD1, sKind, 1);
  streakMesh.update(pc.PRIMITIVE_LINES);

  const streakMat = new pc.ShaderMaterial({
    uniqueName: 'halcyon-transit-streaks',
    attributes: {
      aPosition: pc.SEMANTIC_POSITION,
      aSeed:     pc.SEMANTIC_TEXCOORD0,
      aKind:     pc.SEMANTIC_TEXCOORD1,
    },
    vertexGLSL: streakVert,
    fragmentGLSL: streakFrag,
  });
  streakMat.cull = pc.CULLFACE_NONE;
  streakMat.depthWrite = false;
  streakMat.blendType = pc.BLEND_ADDITIVE;
  streakMat.setParameter('uTime', 0);
  streakMat.setParameter('uCyan', CYAN);
  streakMat.setParameter('uGold', GOLD);
  streakMat.setParameter('uAlpha', 0);
  streakMat.update();

  const streakMI = new pc.MeshInstance(streakMesh, streakMat, root);
  streakMI.cull = false;
  streakMI.visible = false;
  streakMI.drawOrder = 7;
  worldLayer.addMeshInstances([streakMI]);

  // Studio rim & overhead transit lighting
  const studioL1 = new pc.Entity('transit-l1');
  studioL1.addComponent('light', { type: 'point', color: new pc.Color(0.55, 0.88, 1.0), intensity: 4.2, range: 44 });
  studioL1.setLocalPosition(-6, 12, 8);
  root.addChild(studioL1);

  const studioL2 = new pc.Entity('transit-l2');
  studioL2.addComponent('light', { type: 'point', color: new pc.Color(1.0, 0.82, 0.48), intensity: 3.6, range: 44 });
  studioL2.setLocalPosition(8, 10, -8);
  root.addChild(studioL2);

  return {
    root,
    setReduced(r) { isReduced = r; },
    /** Camera smoothly glides from sleek low-angle EV hero shot upward to reveal KTM, Monorail, LRT & MRT! */
    getCameraPose(t, mode, mx, my, outPos, outLook) {
      const mX = isReduced ? 0 : mx;
      const mY = isReduced ? 0 : my;

      if (mode === 'ev') {
        outPos.set(4.6 + mX * 1.4, 2.0 + mY * 0.6, 7.6);
        outLook.set(0, 0.85, 1.0);
        return;
      }
      if (mode === 'ktm') {
        const tz = trains.ktm.z;
        outPos.set(-1.6 + mX * 1.5, 4.6 + mY * 0.8, tz + 13.5);
        outLook.set(-8.8, 3.3, tz);
        return;
      }
      if (mode === 'monorail') {
        const tz = trains.monorail.z;
        outPos.set(1.2 + mX * 1.5, 7.0 + mY * 0.8, tz + 13.5);
        outLook.set(8.4, 5.7, tz);
        return;
      }
      if (mode === 'lrt') {
        const tz = trains.lrt.z;
        outPos.set(2.2 + mX * 1.5, 9.0 + mY * 0.8, tz + 13.5);
        outLook.set(-5.4, 7.9, tz);
        return;
      }
      if (mode === 'mrt') {
        const tz = trains.mrt.z;
        outPos.set(-2.6 + mX * 1.5, 11.4 + mY * 0.8, tz + 14.5);
        outLook.set(4.8, 10.3, tz);
        return;
      }

      // Default scroll choreography ('all'): starts low beside the EV -> cranes up & pans across all 4 rail tiers!
      const rise = smoothstep(t, 0.18, 0.88);
      const sweep = Math.sin(t * Math.PI * 1.15) * 4.8;
      outPos.set(3.8 - sweep * 0.9 + mX * 1.8, 2.2 + rise * 7.8 + mY * 1.0, 9.8 + rise * 9.5);
      outLook.set(0, 1.4 + rise * 4.6, -4.5);
    },
    update(time, dt, alpha) {
      const show = alpha > 0.01;
      root.enabled = show;
      streakMI.visible = show;
      if (!show) return;

      roadMat.setParameter('uTime', isReduced ? 0 : time);
      roadMat.setParameter('uAlpha', alpha);

      streakMat.setParameter('uTime', isReduced ? 0 : time);
      streakMat.setParameter('uAlpha', alpha);

      // Subtle aerodynamic hover/suspension pulse on the cruising EV
      ev.setLocalPosition(isReduced ? 0 : Math.sin(time * 0.85) * 0.28, 0.15 + (isReduced ? 0 : Math.sin(time * 4.2) * 0.018), 1.5);

      // Glide KTM ETS, KL Monorail, LRT & MRT smoothly along their elevated viaducts
      for (const tr of Object.values(trains)) {
        if (!isReduced) {
          tr.z += tr.dir * tr.speed * dt;
          if (tr.z < -48) tr.z = 48;
          if (tr.z >  48) tr.z = -48;
        }
        tr.train.setLocalPosition(0, 0, tr.z);
      }
    },
  };
}
