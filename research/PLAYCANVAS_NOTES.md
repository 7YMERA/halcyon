# PlayCanvas Implementation Notes

Practical notes for working with PlayCanvas 2.24.1 in this codebase.

---

## Gotchas discovered

### 1. Sphere primitive scale
PlayCanvas's built-in sphere has **radius 0.5** (diameter 1).
To get Earth at radius R=3000: `entity.setLocalScale(6000, 6000, 6000)`.

### 2. No built-in cameraPosition in custom shaders
Three.js provides `cameraPosition` as a built-in. PlayCanvas does NOT.
Pass it manually every frame:
```javascript
mat.setParameter('uCamPos', [cam.x, cam.y, cam.z]);
```

### 3. PlayCanvas Vec3 addScaled
Very useful but different name from Three.js:
```javascript
// Three.js:  vec.addScaledVector(dir, scale)
// PlayCanvas: vec.addScaled(dir, scale)  ← same thing, different name
```

### 4. lookAt vs Three.js camera.lookAt
Three.js: `camera.lookAt(point)` — the camera now faces `point`
PlayCanvas: `entity.lookAt(point, up)` — works the same way on any entity
But: after lookAt, any `entity.rotateLocal(x, y, z)` applies AFTER the lookAt rotation.
Useful for adding tilt/roll on top.

### 5. mat.update() required
After calling `mat.setParameter()`, you must call `mat.update()` or the shader
won't receive the new value on the next frame. Some versions update automatically;
call it to be safe.

### 6. PRIMITIVE_POINTS needs pointSize in shader
PlayCanvas doesn't set a default point size. In vertex shader:
```glsl
gl_PointSize = aSize * uDpr * (60.0 / -mvPosition.z);
```
Without this, points render at 1px regardless of size attribute.

### 7. Transparent render order
For transparent objects: set `mat.depthWrite = false` and control draw order
via entity's render component `renderOrder` property or layers.

### 8. app.on('update') vs useFrame in R3F
PlayCanvas: `app.on('update', (dt) => { ... })` — fires every rendered frame
This is equivalent to R3F's `useFrame`. The `dt` is in seconds.
Our main.js GSAP ticker also runs — they're separate loops. Main.js ticker
updates `state.progress`, PlayCanvas `update` reads it.

### 9. Asset prefix for GLBs
When loading GLBs, the URL must be accessible from the browser.
In Vite dev mode, public/ is served at `/`. So:
```javascript
const asset = new pc.Asset('gpm', 'container', {
  url: `${import.meta.env.BASE_URL}models/gpm.glb`
});
```
In production build, `BASE_URL` resolves correctly due to Vite config `base: './'`.

### 10. Draco must be configured BEFORE any GLB loads
```javascript
pc.WasmModule.setConfig('DracoDecoderModule', {
  glueUrl:      `${base.replace('models/', '')}draco/draco_wasm_wrapper.js`,
  wasmUrl:      `${base.replace('models/', '')}draco/draco_decoder.wasm`,
  jsFallbackUrl:`${base.replace('models/', '')}draco/draco_decoder.js`,
});
```

---

## Full GLSL diff: Three.js → PlayCanvas

```glsl
// VERTEX SHADER

// Three.js                          // PlayCanvas
attribute vec3 position;         → attribute vec3 aPosition;
attribute vec3 normal;           → attribute vec3 aNormal;
attribute vec2 uv;               → attribute vec2 aUv0;

uniform mat4 modelMatrix;        → uniform mat4 matrix_model;
uniform mat4 viewMatrix;         // (combine with projection below)
uniform mat4 projectionMatrix;   // (combine with view above)
// projectionMatrix * viewMatrix  → uniform mat4 matrix_viewProjection;

// Built-in in Three.js:
// modelViewMatrix = viewMatrix * modelMatrix
// normalMatrix = inverse(transpose(mat3(modelMatrix)))
// These are NOT built-in in PlayCanvas — compute manually if needed.

// FRAGMENT SHADER

// Three.js built-in:
// vec3 cameraPosition;          → NOT built-in, pass as: uniform vec3 uCamPos;

// precision — PlayCanvas may add this automatically for WebGL2,
// but explicit is safer:
precision highp float;
precision highp int;

// texture2D() works in both. texture() is WebGL2 preferred.
// textureGrad() works in PlayCanvas WebGL2. ✓
```

---

## CatmullRom in PlayCanvas (ported from Three.js)

Three.js has `THREE.CatmullRomCurve3`. PlayCanvas has no equivalent.
Implementation used in PCScene.js:

```javascript
function catmullRom(p0, p1, p2, p3, t, out) {
  const t2 = t * t, t3 = t2 * t;
  out.x = 0.5*((2*p1.x)+(-p0.x+p2.x)*t+(2*p0.x-5*p1.x+4*p2.x-p3.x)*t2+(-p0.x+3*p1.x-3*p2.x+p3.x)*t3);
  out.y = 0.5*((2*p1.y)+(-p0.y+p2.y)*t+(2*p0.y-5*p1.y+4*p2.y-p3.y)*t2+(-p0.y+3*p1.y-3*p2.y+p3.y)*t3);
  out.z = 0.5*((2*p1.z)+(-p0.z+p2.z)*t+(2*p0.z-5*p1.z+4*p2.z-p3.z)*t2+(-p0.z+3*p1.z-3*p2.z+p3.z)*t3);
}

function getCurvePoint(points, progress, out = new pc.Vec3()) {
  const n = points.length - 1;
  const tf = Math.min(0.9999, Math.max(0, progress)) * n;
  const i = Math.floor(tf);
  const f = tf - i;
  catmullRom(
    points[Math.max(0, i - 1)],
    points[i],
    points[Math.min(n, i + 1)],
    points[Math.min(n, i + 2)],
    f, out
  );
  return out;
}
```

---

## HaloSatellite — full implementation plan

The halo is a 2D fullscreen effect. It needs:
1. The satellite's screen-space position (projected from world)
2. A fullscreen quad that renders the flare centered on that position

```javascript
// Step 1: project satellite to screen
function worldToScreen(app, worldPos) {
  const cam = cameraEntity.camera;
  const deviceWidth = app.graphicsDevice.width;
  const deviceHeight = app.graphicsDevice.height;

  // PlayCanvas worldToScreen
  const screenPos = new pc.Vec3();
  cam.worldToScreen(worldPos, screenPos);
  // Returns: x in [0, deviceWidth], y in [0, deviceHeight], z = depth
  return {
    x: screenPos.x / deviceWidth,   // normalize to 0..1
    y: 1 - screenPos.y / deviceHeight, // flip Y (PlayCanvas Y=0 is top)
    visible: screenPos.z > 0,
  };
}

// Step 2: Fullscreen quad entity
const haloEntity = new pc.Entity('Halo');
haloEntity.addComponent('render', { type: 'plane', material: haloMat });
haloEntity.setLocalScale(2, 2, 1); // fill screen
haloMat.blendType = pc.BLEND_ADDITIVEALPHA;
haloMat.depthWrite = false;
haloMat.depthTest = false;
// Position in front of camera each frame
// Or: use a different approach — render as a camera-space quad

// Step 3: Halo shader
const haloFrag = `
precision highp float;
uniform vec2 uCenter;   // satellite screen position (0..1)
uniform float uIntensity;
uniform vec3 uTint;
uniform float uSize;
uniform float uChroma;

varying vec2 vUv;

void main() {
  vec2 uv = vUv;
  vec2 delta = uv - uCenter;
  delta.x *= uAspect;  // correct for aspect ratio
  float dist = length(delta);

  // Core bright spot
  float core = exp(-dist * dist * 60.0 / uSize);

  // Ring halo
  float ring = exp(-pow(dist - 0.12 * uSize, 2.0) * 200.0) * 0.4;

  // Chromatic aberration on the ring
  float rDist = length((uv + (uCenter - uv) * 0.02 * uChroma) - uCenter);
  float gDist = dist;
  float bDist = length((uv - (uCenter - uv) * 0.02 * uChroma) - uCenter);

  vec3 col = uTint * (core + ring) * uIntensity;
  col.r += exp(-rDist * rDist * 60.0 / uSize) * 0.3 * uIntensity;
  col.b += exp(-bDist * bDist * 60.0 / uSize) * 0.3 * uIntensity;

  gl_FragColor = vec4(col, max(col.r, max(col.g, col.b)));
}
`;
```

---

## Plexus — implementation plan

```javascript
class PlexusEffect {
  constructor(app, { pointCount = 80, radius = 2.5, connectionDist = 0.9, maxLinks = 3 }) {
    this.app = app;
    this.N = pointCount;
    this.radius = radius;
    this.connectionDist = connectionDist;
    this.maxLinks = maxLinks;

    // Rest positions: uniform sphere distribution
    this.restPositions = this._spherePoints(pointCount, radius);
    this.currentPositions = this.restPositions.map(p => p.clone());
    this.seeds = Array.from({ length: pointCount }, () => Math.random() * 1000);

    // Build geometry
    this._buildGeometry();
  }

  _spherePoints(N, r) {
    const points = [];
    for (let i = 0; i < N; i++) {
      const theta = Math.acos(2 * Math.random() - 1);
      const phi = Math.random() * Math.PI * 2;
      points.push(new pc.Vec3(
        r * Math.sin(theta) * Math.cos(phi),
        r * Math.sin(theta) * Math.sin(phi),
        r * Math.cos(theta)
      ));
    }
    return points;
  }

  update(time, center) {
    // 1. Drift points
    for (let i = 0; i < this.N; i++) {
      const s = this.seeds[i];
      const drift = 0.25; // driftAmount
      this.currentPositions[i].set(
        this.restPositions[i].x + Math.sin(time * 0.6 + s * 40) * drift,
        this.restPositions[i].y + Math.cos(time * 0.5 + s * 31) * drift,
        this.restPositions[i].z + Math.sin(time * 0.7 - s * 27) * drift,
      );
      // Offset by satellite center
      this.currentPositions[i].add(center);
    }

    // 2. Build line segments
    const lineVerts = [];
    for (let i = 0; i < this.N; i++) {
      let links = 0;
      for (let j = i + 1; j < this.N && links < this.maxLinks; j++) {
        const dist = this.currentPositions[i].distance(this.currentPositions[j]);
        if (dist < this.connectionDist) {
          lineVerts.push(...this.currentPositions[i].data);
          lineVerts.push(...this.currentPositions[j].data);
          links++;
        }
      }
    }

    // 3. Upload to GPU
    // Update vertex buffer with lineVerts
  }
}
```

---

## Scroll integration pattern

The main.js GSAP ticker updates `state.progress` on every JS frame.
PlayCanvas `app.on('update', cb)` fires every rendered frame.
These are separate loops but both run at ~60fps.

```
GSAP tick:
  → Lenis.raf()
  → compute smoothY, progress
  → state.progress = progress
  → updateAnatomyUI()
  → updateSound()
  → stage.update(time, dt)   ← calls PlayCanvas rendering via app render

PlayCanvas app.on('update', dt):
  → reads state.progress
  → moves camera along CatmullRom
  → updates satellite positions
  → updates earth uniforms (sun direction, uCamPos)
```

The bridge between them is `state` — a plain mutable object.
No events, no React state, just reading/writing a plain JS object.

---

## Open questions for next session

1. Does the PlayCanvas Earth actually render? What does the console say?
2. Is `entity.lookAt(target, up)` working correctly for the descent camera?
   The opening shot should show Earth with the limb visible.
3. Are the Draco-compressed GLBs loading correctly via pc.WasmModule?
   Check console for "DracoDecoderModule" or GLB loading errors.
4. What's the frame rate? PlayCanvas renderer vs Three.js renderer — is it faster/slower?
5. Do the cloud/atmosphere transparent layers render correctly over the planet?
