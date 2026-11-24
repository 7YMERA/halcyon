import * as pc from 'playcanvas';

/*
 * Mirage-inspired PlayCanvas post-processing pipeline:
 *   1. Half-res selective highlight extract + separable 9-tap Gaussian bloom
 *      (makes Earth's atmospheric limb, gold Malaysia outline, satellite flare,
 *       city arcs, and Kuala Lumpur skyscrapers glow cleanly)
 *   2. Radial chromatic aberration (surges on entry warp & fast scroll dives,
 *      mirroring mirage-miii's prismatic zoom bursts)
 *   3. Subtle film grain + cinematic edge vignette
 */

const extractFrag = /* glsl */ `
  uniform sampler2D uColorBuffer;
  uniform float uThreshold;
  varying vec2 vUv0;
  void main() {
    vec3 c = texture2D(uColorBuffer, vUv0).rgb;
    float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
    // Soft knee highlight extraction, clamped to avoid NaN/firefly flash
    float soft = smoothstep(uThreshold * 0.72, uThreshold * 1.35, lum);
    vec3 outC = min(c * soft, vec3(2.5));
    gl_FragColor = vec4(outC, 1.0);
  }
`;

const blurFrag = /* glsl */ `
  uniform sampler2D uColorBuffer;
  uniform vec2 uDir; // (1/w, 0) or (0, 1/h)
  varying vec2 vUv0;
  void main() {
    vec3 sum = texture2D(uColorBuffer, vUv0).rgb * 0.227027;
    sum += texture2D(uColorBuffer, vUv0 + uDir * 1.384615).rgb * 0.316216;
    sum += texture2D(uColorBuffer, vUv0 - uDir * 1.384615).rgb * 0.316216;
    sum += texture2D(uColorBuffer, vUv0 + uDir * 3.230769).rgb * 0.070270;
    sum += texture2D(uColorBuffer, vUv0 - uDir * 3.230769).rgb * 0.070270;
    gl_FragColor = vec4(sum, 1.0);
  }
`;

const compositeFrag = /* glsl */ `
  uniform sampler2D uColorBuffer;
  uniform sampler2D uBloomBuffer;
  uniform float uBloom;
  uniform float uChroma;
  uniform float uGrain;
  uniform float uVignette;
  uniform float uTime;
  varying vec2 vUv0;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main() {
    vec2 centered = vUv0 - 0.5;
    float r2 = dot(centered, centered);

    // Radial chromatic aberration (stronger toward screen edges during warp/scroll)
    vec3 col;
    if (uChroma > 0.0005) {
      vec2 shift = centered * uChroma * (0.45 + r2 * 2.4);
      col.r = texture2D(uColorBuffer, clamp(vUv0 + shift, 0.001, 0.999)).r;
      col.g = texture2D(uColorBuffer, vUv0).g;
      col.b = texture2D(uColorBuffer, clamp(vUv0 - shift, 0.001, 0.999)).b;
    } else {
      col = texture2D(uColorBuffer, vUv0).rgb;
    }

    // Selective bloom
    if (uBloom > 0.001) {
      vec3 b = texture2D(uBloomBuffer, vUv0).rgb;
      col += b * uBloom;
    }

    // Soft cinematic vignette
    float vig = 1.0 - r2 * uVignette;
    col *= clamp(vig, 0.55, 1.0);

    // Fine filmic grain
    float n = (hash12(gl_FragCoord.xy + fract(uTime * 17.3) * 100.0) - 0.5) * uGrain;
    col += n;

    gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
  }
`;

class MiragePostEffect extends pc.PostEffect {
  constructor(graphicsDevice, { lite = false } = {}) {
    super(graphicsDevice);
    this.lite = lite;
    this.bloomIntensity = lite ? 0.0 : 0.58;
    this.bloomThreshold = 0.56;
    this.chroma = 0.0;
    this.grain = 0.022;
    this.vignette = 0.52;
    this.time = 0.0;

    const attrs = { aPosition: pc.SEMANTIC_POSITION };
    const vs = pc.PostEffect.quadVertexShader;
    this.extractShader   = pc.createShaderFromCode(graphicsDevice, vs, extractFrag,   'halcyon-post-extract',   attrs);
    this.blurShader      = pc.createShaderFromCode(graphicsDevice, vs, blurFrag,      'halcyon-post-blur',      attrs);
    this.compositeShader = pc.createShaderFromCode(graphicsDevice, vs, compositeFrag, 'halcyon-post-composite', attrs);

    this.rtA = null;
    this.rtB = null;
    this._rtW = 0;
    this._rtH = 0;
    this._dir = new Float32Array(2);
  }

  _ensureTargets(w, h) {
    const bw = Math.max(2, Math.floor(w * 0.5));
    const bh = Math.max(2, Math.floor(h * 0.5));
    if (this.rtA && this._rtW === bw && this._rtH === bh) return;
    this._destroyTargets();
    this._rtW = bw;
    this._rtH = bh;
    const makeRT = (name) => {
      const tex = new pc.Texture(this.device, {
        name, width: bw, height: bh,
        format: pc.PIXELFORMAT_RGBA8, mipmaps: false,
        minFilter: pc.FILTER_LINEAR, magFilter: pc.FILTER_LINEAR,
        addressU: pc.ADDRESS_CLAMP_TO_EDGE, addressV: pc.ADDRESS_CLAMP_TO_EDGE,
      });
      return new pc.RenderTarget({ colorBuffer: tex, depth: false });
    };
    this.rtA = makeRT('halcyon-bloom-a');
    this.rtB = makeRT('halcyon-bloom-b');
  }

  _destroyTargets() {
    if (this.rtA) { this.rtA.colorBuffer.destroy(); this.rtA.destroy(); this.rtA = null; }
    if (this.rtB) { this.rtB.colorBuffer.destroy(); this.rtB.destroy(); this.rtB = null; }
  }

  render(inputTarget, outputTarget, rect) {
    const scope = this.device.scope;
    const useBloom = !this.lite && this.bloomIntensity > 0.005;

    if (useBloom) {
      this._ensureTargets(inputTarget.width, inputTarget.height);

      // 1. Highlight extract
      scope.resolve('uColorBuffer').setValue(inputTarget.colorBuffer);
      scope.resolve('uThreshold').setValue(this.bloomThreshold);
      this.drawQuad(this.rtA, this.extractShader);

      // 2. Horizontal blur (2 passes for creamy wide glow)
      for (let pass = 0; pass < 2; pass++) {
        const spread = pass === 0 ? 1.0 : 2.1;
        this._dir[0] = spread / this._rtW;
        this._dir[1] = 0;
        scope.resolve('uColorBuffer').setValue(this.rtA.colorBuffer);
        scope.resolve('uDir').setValue(this._dir);
        this.drawQuad(this.rtB, this.blurShader);

        this._dir[0] = 0;
        this._dir[1] = spread / this._rtH;
        scope.resolve('uColorBuffer').setValue(this.rtB.colorBuffer);
        scope.resolve('uDir').setValue(this._dir);
        this.drawQuad(this.rtA, this.blurShader);
      }
    }

    // 3. Final composite
    scope.resolve('uColorBuffer').setValue(inputTarget.colorBuffer);
    scope.resolve('uBloomBuffer').setValue(useBloom ? this.rtA.colorBuffer : inputTarget.colorBuffer);
    scope.resolve('uBloom').setValue(useBloom ? this.bloomIntensity : 0.0);
    scope.resolve('uChroma').setValue(this.chroma);
    scope.resolve('uGrain').setValue(this.grain);
    scope.resolve('uVignette').setValue(this.vignette);
    scope.resolve('uTime').setValue(this.time);
    this.drawQuad(outputTarget, this.compositeShader, rect);
  }

  destroy() {
    this._destroyTargets();
  }
}

export function attachPostFX(app, cameraEntity, { lite = false } = {}) {
  try {
    const effect = new MiragePostEffect(app.graphicsDevice, { lite });
    cameraEntity.camera.postEffects.addEffect(effect);
    return {
      update(time, { chroma = 0, bloom = lite ? 0 : 0.56, grain = 0.022 } = {}) {
        effect.time = time;
        effect.chroma = chroma;
        effect.bloomIntensity = lite ? 0 : bloom;
        effect.grain = grain;
      },
      destroy() {
        try { cameraEntity.camera.postEffects.removeEffect(effect); } catch { /* ignore */ }
        effect.destroy();
      },
    };
  } catch (err) {
    console.warn('PostFX unavailable, rendering raw.', err);
    return { update() {}, destroy() {} };
  }
}
