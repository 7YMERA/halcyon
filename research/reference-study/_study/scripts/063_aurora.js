var Aurora=pc.createScript("aurora");

Aurora.attributes.add("horizonY", {
  type:"number",default:.51,min:0,max:1,precision:4,title:"Horizon Y",description:"Vertical position of the horizon line (0 = top, 1 = bottom in shader space). Sky/aurora above, water reflection below."
}),Aurora.attributes.add("vanishX", {
  type:"number",default:.5,min:0,max:1,precision:4,title:"Vanishing-point X",description:"Horizontal position the aurora band radiates from. 0.5 = centred."
}),Aurora.attributes.add("opacity", {
  type:"number",default:1,min:0,max:1,title:"Opacity",description:"Overall opacity multiplier (on top of the scroll gate)."
}),Aurora.attributes.add("flipY", {
  type:"boolean",default:!0,title:"Flip Vertical",description:"Flip the V axis. Toggle if the aurora appears upside-down on your plane."
}),Aurora.attributes.add("mirror", {
  type:"boolean",default:!0,title:"Mirror (symmetrical)",description:"Reflect the aurora band about the vanishing-point X so it appears symmetrically on both the left and right. Off = original right-side-only curtain."
}),Aurora.attributes.add("mobileQuality", {
  type:"boolean",default:!1,title:"Mobile Quality",description:"Cheaper shimmer for phones: a single 2-octave noise instead of two 4-octave noises (the shader's main cost, ~75% less). Barely changes the look. NOTE: this only cuts ALU; the bigger mobile cost is fill-rate (it runs per screen pixel) — keep the plane no larger than it needs to be."
}),Aurora.attributes.add("animSpeed", {
  type:"number",default:.3,min:0,max:3,title:"Anim Speed",description:"How fast the aurora shimmers/flows and the glow breathes. 0 = frozen (the original static look)."
}),Aurora.attributes.add("shimmer", {
  type:"number",default:.5,min:0,max:1,title:"Shimmer Amount",description:"Depth of the brightness ripple flowing along the curtain. 0 = smooth band, 1 = strong flicker."
}),Aurora.attributes.add("shimmerScale", {
  type:"number",default:2,min:.2,max:10,title:"Shimmer Scale",description:"How many ripples run along the band. Higher = finer, busier shimmer."
}),Aurora.attributes.add("intensity", {
  type:"number",default:1,min:0,max:2,title:"Aurora Intensity",description:"Master brightness/opacity of the aurora band."
}),Aurora.attributes.add("centerFade", {
  type:"number",default:.12,min:0,max:.6,precision:4,title:"Center Fade Radius",description:"Fades the aurora out near the vanishing point so the curtains do NOT all pinch into a single point. 0 = lights converge to a point (original); higher = larger soft empty core."
}),Aurora.attributes.add("horizonLineWidth", {
  type:"number",default:.0012,min:0,max:.02,precision:4,title:"Horizon Line Width",description:"Half-thickness of the crisp horizon line. Lower = thinner."
}),Aurora.attributes.add("horizonGlowSize", {
  type:"number",default:.03,min:0,max:.3,precision:4,title:"Horizon Glow Size",description:"Reach of the tight glow hugging the horizon."
}),Aurora.attributes.add("horizonGlowStrength", {
  type:"number",default:.15,min:0,max:1,title:"Horizon Glow Strength"
}),Aurora.attributes.add("horizonWideSize", {
  type:"number",default:.1,min:0,max:.5,precision:4,title:"Horizon Wide Size",description:"Reach of the broad soft halo above the horizon (left side)."
}),Aurora.attributes.add("horizonWideStrength", {
  type:"number",default:.12,min:0,max:1,title:"Horizon Wide Strength"
}),Aurora.attributes.add("bloomSize", {
  type:"number",default:.02,min:0,max:.2,precision:4,title:"Bloom Size",description:"Radius of the bright burst at the vanishing point. Lower = smaller."
}),Aurora.attributes.add("bloomStrength", {
  type:"number",default:.3,min:0,max:1.5,title:"Bloom Strength",description:"Brightness of the vanishing-point burst."
}),Aurora.attributes.add("skyTop", {
  type:"rgb",default:[0,.23,.7],title:"Sky — top"
}),Aurora.attributes.add("skyBottom", {
  type:"rgb",default:[0,.07,.34],title:"Sky — bottom (at horizon)"
}),Aurora.attributes.add("waterColor", {
  type:"rgb",default:[0,.04,.22],title:"Water (below horizon)"
}),Aurora.attributes.add("auroraCol1", {
  type:"rgb",default:[1,.7,.32],title:"Aurora 1 — base (low angle)"
}),Aurora.attributes.add("auroraCol2", {
  type:"rgb",default:[1,.55,.3],title:"Aurora 2"
}),Aurora.attributes.add("auroraCol3", {
  type:"rgb",default:[1,.5,.78],title:"Aurora 3 (pink)"
}),Aurora.attributes.add("auroraCol4", {
  type:"rgb",default:[.15,.6,.6],title:"Aurora 4 — tip (high angle, teal)"
}),Aurora.attributes.add("horizonColor", {
  type:"rgb",default:[1,1,1],title:"Horizon line/glow colour"
}),Aurora.attributes.add("bloomColor", {
  type:"rgb",default:[1,1,1],title:"Bloom colour"
}),Aurora.attributes.add("gateOnScroll", {
  type:"boolean",default:!0,title:"Gate On Scroll",description:"Off = always fully visible (ignores the progress window below)."
}),Aurora.attributes.add("progressStart", {
  type:"number",default:.54,min:0,max:1,precision:4,title:"Progress START",description:"Scroll progress at which the aurora begins to appear (ChipScene start)."
}),Aurora.attributes.add("progressEnd", {
  type:"number",default:.58,min:0,max:1,precision:4,title:"Progress END",description:"Scroll progress at which the aurora is fully gone again. Set to 1 to keep it for the rest of the scroll."
}),Aurora.attributes.add("progressFade", {
  type:"number",default:.01,min:0,max:.5,precision:4,title:"Edge fade (progress)",description:"How much of the window is spent fading in at START and out at END."
}),Aurora.VS=["attribute vec3 aPosition;","attribute vec2 aUv0;","uniform mat4 matrix_model;","uniform mat4 matrix_viewProjection;","varying vec2 vUv0;","void main(void) {","    vUv0 = aUv0;","    gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0);","}"].join("\n"),Aurora.FS=["precision highp float;","varying vec2 vUv0;","uniform float uAspect;","uniform float uAlpha;","uniform float uOpacity;","uniform float uHorizon;","uniform float uVanishX;","uniform float uFlipY;","uniform float uMirror;","uniform float uTime;","uniform float uIntensity;","uniform float uCenterFade;","uniform float uAnimSpeed;","uniform float uShimmer;","uniform float uShimmerScale;","uniform float uMobile;","uniform float uOctaves;","uniform vec3  uSkyTop;","uniform vec3  uSkyBottom;","uniform vec3  uWater;","uniform vec3  uAur1;","uniform vec3  uAur2;","uniform vec3  uAur3;","uniform vec3  uAur4;","uniform vec3  uHorizonColor;","uniform vec3  uBloomColor;","uniform float uHorizonLineWidth;","uniform float uHorizonGlowSize;","uniform float uHorizonGlowStrength;","uniform float uHorizonWideSize;","uniform float uHorizonWideStrength;","uniform float uBloomSize;","uniform float uBloomStrength;","float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }","float vnoise(vec2 p){","    vec2 i = floor(p), f = fract(p);","    float a = hash(i), b = hash(i + vec2(1.0, 0.0));","    float c = hash(i + vec2(0.0, 1.0)), d = hash(i + vec2(1.0, 1.0));","    vec2 u = f * f * (3.0 - 2.0 * f);","    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);","}","float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ if (float(i) >= uOctaves) break; v += a * vnoise(p); p *= 2.0; a *= 0.5; } return v; }","void main(void) {","    vec2 uv = vUv0;","    if (uFlipY > 0.5) uv.y = 1.0 - uv.y;","    vec2 vanish = vec2(uVanishX, uHorizon);","    float belowHorizon = step(uHorizon, uv.y);","    float distFromHorizon = uv.y - uHorizon;","    vec2 sampleUV = uv;","    sampleUV.y = mix(uv.y, 2.0 * uHorizon - uv.y, belowHorizon);","    vec2 dir = sampleUV - vanish;","    float dx = (uMirror > 0.5) ? abs(dir.x) : dir.x;","    float rightSide = step(0.0, dx);","    float rightSoft = smoothstep(-0.142, 0.142, dx);","    float r = length(dir);","    float ang = atan(-dir.y, dx);","    float bendStrength = pow(clamp(r, 0.0, 1.0), 1.25);","    float bendFactor = max(1.0 - 0.19 * bendStrength * rightSide, 0.05);","    float angBent = ang * bendFactor;","    float flow = uTime * uAnimSpeed;","    float shim = fbm(vec2(ang * uShimmerScale, flow));","    if (uMobile < 0.5) {","        shim = mix(shim, fbm(vec2(ang * uShimmerScale * 1.9 + 4.0, r * 3.0 - flow * 0.7)), 0.5);","    }","    float angT = clamp(angBent / 1.19, 0.0, 1.0);","    angT = clamp(angT + (shim - 0.5) * 0.12 * uShimmer, 0.0, 1.0);","    vec3 auroraCol = uAur1;","    auroraCol = mix(auroraCol, uAur2, smoothstep(0.02, 0.25, angT));","    auroraCol = mix(auroraCol, uAur3, smoothstep(0.2, 0.5, angT));","    auroraCol = mix(auroraCol, uAur4, smoothstep(0.49, 0.85, angT));","    vec3 baseSky = mix(uSkyTop, uSkyBottom, smoothstep(uHorizon, 0.0, sampleUV.y));","    float auroraAlpha = 1.0 - smoothstep(1.19 - 0.2, 1.19 + 0.2, angBent);","    auroraAlpha *= smoothstep(-0.1, 0.05, ang);","    auroraAlpha *= rightSoft;","    float reflectionMask = mix(1.0, 0.85 * (1.0 - smoothstep(0.0, 0.22, distFromHorizon)), belowHorizon);","    auroraAlpha *= reflectionMask;","    float heightAbove = max(uHorizon - uv.y, 0.0);","    float heightFalloff = mix(0.53, 1.0, 1.0 - smoothstep(0.0, 1.0, heightAbove));","    auroraAlpha *= heightFalloff;","    auroraAlpha *= (uCenterFade > 0.0) ? smoothstep(0.0, uCenterFade, r) : 1.0;","    auroraAlpha *= mix(1.0 - uShimmer, 1.0, shim);","    auroraAlpha = clamp(auroraAlpha * uIntensity, 0.0, 1.0);","    vec3 col = mix(baseSky, auroraCol, auroraAlpha);","    float waterFade = smoothstep(0.0, 0.22 * 2.0, distFromHorizon);","    col = mix(col, uWater, belowHorizon * waterFade * 0.9);","    float pulse = 0.85 + 0.15 * sin(flow * 2.0);","    float distToHorizon = abs(uv.y - uHorizon);","    float horizonLine = smoothstep(uHorizonLineWidth, 0.0, distToHorizon);","    float horizonGlow = smoothstep(uHorizonGlowSize, 0.0, distToHorizon);","    float aboveHorizon = 1.0 - belowHorizon;","    float horizonWide = smoothstep(uHorizonWideSize, 0.0, distToHorizon) * aboveHorizon;","    float horizonStrength = smoothstep(0.55, 0.0, abs(uv.x - uVanishX));","    float wideStrength = smoothstep(1.0, 0.0, abs(uv.x - uVanishX));","    float leftSideMask = 1.0 - rightSoft;","    col = mix(col, uHorizonColor, horizonLine * horizonStrength);","    col += uHorizonColor * horizonGlow * horizonStrength * uHorizonGlowStrength * pulse;","    col += uHorizonColor * horizonWide * wideStrength * leftSideMask * uHorizonWideStrength;","    vec2 vanishPx = vec2(uVanishX, uHorizon);","    vec2 bloomDelta = (uv - vanishPx) * vec2(uAspect, 1.0);","    bloomDelta.x /= 2.89;","    float vanishDist = length(bloomDelta);","    float bloom = smoothstep(uBloomSize, 0.0, vanishDist);","    col += uBloomColor * bloom * uBloomStrength * pulse;","    gl_FragColor = vec4(col, uAlpha * uOpacity);","}"].join("\n"),Aurora.prototype.initialize=function() {
  if(this.entity.render&&0!==this.entity.render.meshInstances.length) {
    this._time=0,this._alpha=0,this._lastProgress=0,this.material=new pc.ShaderMaterial( {
      uniqueName:"AuroraShader",attributes: {
        aPosition:pc.SEMANTIC_POSITION,aUv0:pc.SEMANTIC_TEXCOORD0
      },vertexGLSL:Aurora.VS,fragmentGLSL:Aurora.FS
    }),this.material.blendType=pc.BLEND_NORMAL,this.material.depthWrite=!1,this.material.cull=pc.CULLFACE_NONE,this.material.update(),this._pushStaticParams(),this._updateAspect(),this.material.setParameter("uTime",0),this._onProgress(0);
    for(var t=this.entity.render.meshInstances,o=0;o<t.length;o++)t[o].material=this.material;
    this.on("attr",(function(t) {
      "gateOnScroll"===t||"progressStart"===t||"progressEnd"===t||"progressFade"===t?this._onProgress(this._lastProgress):this._pushStaticParams()
    }),this),this._progressHandler=this._onProgress.bind(this),EventBus.on("scroll:progress",this._progressHandler)
  }
  else console.warn("[aurora] No render component / mesh instances on entity.")
},Aurora.prototype._weight=function(t) {
  if(!this.gateOnScroll)return 1;
  var o=this.progressStart,r=this.progressEnd;
  if(t<=o||t>=r)return 0;
  var e=Math.max(1e-4,this.progressFade),i=Math.max(0,Math.min(1,Math.min((t-o)/e,(r-t)/e)));
  return i*i*(3-2*i)
},Aurora.prototype._onProgress=function(t) {
  if(this._lastProgress=t,this.material) {
    var o=this._weight(t);
    o!==this._alpha&&(this._alpha=o,this.material.setParameter("uAlpha",o))
  }
},Aurora.prototype.update=function(t) {
  this.material&&(this._time+=t,this.material.setParameter("uTime",this._time),this._updateAspect())
},Aurora.prototype._pushStaticParams=function() {
  if(this.material) {
    var t=this.material;
    t.setParameter("uHorizon",this.horizonY),t.setParameter("uVanishX",this.vanishX),t.setParameter("uOpacity",this.opacity),t.setParameter("uFlipY",this.flipY?1:0),t.setParameter("uMirror",this.mirror?1:0),t.setParameter("uIntensity",this.intensity),t.setParameter("uCenterFade",this.centerFade),t.setParameter("uAnimSpeed",this.animSpeed),t.setParameter("uShimmer",this.shimmer),t.setParameter("uShimmerScale",this.shimmerScale);
    var o=this.mobileQuality||pc.platform&&pc.platform.mobile;
    t.setParameter("uMobile",o?1:0),t.setParameter("uOctaves",o?2:4),t.setParameter("uHorizonLineWidth",this.horizonLineWidth),t.setParameter("uHorizonGlowSize",this.horizonGlowSize),t.setParameter("uHorizonGlowStrength",this.horizonGlowStrength),t.setParameter("uHorizonWideSize",this.horizonWideSize),t.setParameter("uHorizonWideStrength",this.horizonWideStrength),t.setParameter("uBloomSize",this.bloomSize),t.setParameter("uBloomStrength",this.bloomStrength),t.setParameter("uSkyTop",[this.skyTop.r,this.skyTop.g,this.skyTop.b]),t.setParameter("uSkyBottom",[this.skyBottom.r,this.skyBottom.g,this.skyBottom.b]),t.setParameter("uWater",[this.waterColor.r,this.waterColor.g,this.waterColor.b]),t.setParameter("uAur1",[this.auroraCol1.r,this.auroraCol1.g,this.auroraCol1.b]),t.setParameter("uAur2",[this.auroraCol2.r,this.auroraCol2.g,this.auroraCol2.b]),t.setParameter("uAur3",[this.auroraCol3.r,this.auroraCol3.g,this.auroraCol3.b]),t.setParameter("uAur4",[this.auroraCol4.r,this.auroraCol4.g,this.auroraCol4.b]),t.setParameter("uHorizonColor",[this.horizonColor.r,this.horizonColor.g,this.horizonColor.b]),t.setParameter("uBloomColor",[this.bloomColor.r,this.bloomColor.g,this.bloomColor.b])
  }
},Aurora.prototype._updateAspect=function() {
  if(this.material) {
    var t=this.entity.getLocalScale(),o=0!==t.z?t.x/t.z:1;
    this.material.setParameter("uAspect",o)
  }
},Aurora.prototype.destroy=function() {
  this._progressHandler&&EventBus.off("scroll:progress",this._progressHandler)
};
