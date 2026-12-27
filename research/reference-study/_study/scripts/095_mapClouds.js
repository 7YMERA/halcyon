var MapClouds=pc.createScript("mapClouds");

MapClouds.VEL_RANGE=2,MapClouds.attributes.add("cloudPlane", {
  type:"entity",title:"Cloud Plane",description:"Plane hovering above the terrain, child of the rotating map group. Material is replaced by the cloud shader. Leave empty for shadows only."
}),MapClouds.attributes.add("upAxis", {
  type:"string",default:"y",enum:[ {
    "Y up":"y"
  }, {
    "Z up":"z"
  }, {
    "X up":"x"
  }],title:"Up Axis (map local)",description:"The map's LOCAL up axis (match mapblend/infraGridMap). The cloud/shadow field lives on the other two axes."
}),MapClouds.attributes.add("viewMode", {
  type:"string",default:"both",enum:[ {
    "Clouds + shadows":"both"
  }, {
    "Shadows only":"shadows"
  }, {
    "Clouds only":"clouds"
  }],title:"View Mode (test)",description:"Isolate one half for tuning. Shadows only hides the cloud plane; Clouds only mutes the terrain darkening. Both = final look."
}),MapClouds.attributes.add("revealStart", {
  type:"number",default:.15,min:0,max:1,precision:4,title:"Reveal Start (progress)",description:"Below this scroll progress the cloud plane + trail sim are OFF (no cost) and clouds/shadows are invisible."
}),MapClouds.attributes.add("revealEnd", {
  type:"number",default:.16,min:0,max:1,precision:4,title:"Reveal End (progress)",description:"Clouds + shadows fade in from Reveal Start to here, then stay on. Equal to Reveal Start = hard cut."
}),MapClouds.attributes.add("noiseScale", {
  type:"number",default:3,min:.5,max:12,precision:2,title:"Cloud Scale",description:"Noise tiles across the map footprint. Lower = fewer, bigger cloud masses."
}),MapClouds.attributes.add("coverage", {
  type:"number",default:.3,min:.02,max:.8,precision:3,title:"Coverage Threshold",description:"Noise level below which a cloud exists (primland: 0.25). Higher = more sky covered."
}),MapClouds.attributes.add("softness", {
  type:"number",default:.12,min:.01,max:.5,precision:3,title:"Edge Softness",description:"Width of the threshold window (primland: 0.25→0.37). Narrow = crisp cut-outs; wide = misty."
}),MapClouds.attributes.add("windDir", {
  type:"vec2",default:[1,.55],title:"Wind Direction (map local)",description:"Drift direction on the map footprint. Rotates with the group. Normalized internally."
}),MapClouds.attributes.add("windSpeed", {
  type:"number",default:.04,min:0,max:.5,precision:4,title:"Wind Speed",description:"Base drift speed (primland: 0.040). Each layer runs at a slightly different multiple, so shapes recompose without visible repetition."
}),MapClouds.attributes.add("timeScale", {
  type:"number",default:1,min:0,max:4,precision:2,title:"Time Scale",description:"Master clock multiplier (drift + interior billowing). 0 = frozen."
}),MapClouds.attributes.add("shadowIntensity", {
  type:"number",default:.55,min:0,max:1,precision:2,title:"Shadow Intensity",description:"Peak darkening. Even at 1 the primland clamp keeps ~25% luminosity — never black blotches."
}),MapClouds.attributes.add("sunOffset", {
  type:"vec2",default:[.05,.03],title:"Sun Offset (footprint UV)",description:"How far each shadow is displaced from the cloud above it (fraction of the map). Sells the altitude."
}),MapClouds.attributes.add("cloudColor", {
  type:"rgb",default:[1,1,1],title:"Cloud Colour"
}),MapClouds.attributes.add("cloudOpacity", {
  type:"number",default:.85,min:0,max:1,precision:2,title:"Cloud Opacity",description:"Peak alpha at a cloud core."
}),MapClouds.attributes.add("innerDetail", {
  type:"number",default:.55,min:0,max:1,precision:2,title:"Inner Billowing",description:"customFog ondulation inside the bodies: two sheets scrolling in opposite directions, mixed by each other. 0 = flat stamps."
}),MapClouds.attributes.add("detailScale", {
  type:"number",default:2.5,min:.5,max:10,precision:2,title:"Billowing Scale",description:"Frequency of the interior detail relative to the cloud field."
}),MapClouds.attributes.add("detailSpeed", {
  type:"number",default:.05,min:0,max:.5,precision:3,title:"Billowing Speed",description:"Counter-scroll speed of the two interior sheets."
}),MapClouds.attributes.add("falloffStart", {
  type:"number",default:.55,min:0,max:1.5,precision:3,title:"Falloff Start",description:"Radial distance (1 = footprint edge) where clouds start fading, so they dissolve before the map's own rim."
}),MapClouds.attributes.add("falloffEnd", {
  type:"number",default:.95,min:.05,max:2,precision:3,title:"Falloff End",description:"Radial distance where clouds are fully gone."
}),MapClouds.attributes.add("clearRadius", {
  type:"number",default:0,min:0,max:1.5,precision:3,title:"Centre Clear Radius",description:"Radial distance (1 = footprint edge) out to which clouds fade away over the map centre, so it stays readable. 0 = disabled."
}),MapClouds.attributes.add("clearFade", {
  type:"number",default:.5,min:0,max:1,precision:3,title:"Centre Clear Intensity",description:"How strongly the centre is cleared. 1 = fully clear at the middle, fading to full clouds at the radius; 0 = no effect. Clouds only."
}),MapClouds.attributes.add("interactEnabled", {
  type:"boolean",default:!0,title:"Cursor Disturbance",description:"Master toggle for the hover interaction on the cloud plane."
}),MapClouds.attributes.add("cameraEntity", {
  type:"entity",title:"Camera Entity",description:"Camera used to raycast the cursor onto the cloud plane. Falls back to the first active camera."
}),MapClouds.attributes.add("trailRes", {
  type:"number",default:256,min:64,max:1024,title:"Trail Texture Size",description:"Resolution of the ping-pong disturbance field. 256 is plenty; read at scene load (not live)."
}),MapClouds.attributes.add("trailDiffuse", {
  type:"number",default:.25,min:0,max:1,title:"Trail Spread",description:"Per-frame diffusion of the carved field — the disturbance blurs outward like settling smoke. 0 = keeps its exact shape."
}),MapClouds.attributes.add("holeRadius", {
  type:"number",default:.12,min:.005,max:.6,title:"Erode Radius",description:"Base size of the disturbance brush (fraction of the footprint). Fast strokes carve wider."
}),MapClouds.attributes.add("holeSoft", {
  type:"number",default:.55,min:.05,max:1,title:"Erode Softness",description:"Brush falloff. 0 = hard rim; 1 = fades from the very centre."
}),MapClouds.attributes.add("holeOrganic", {
  type:"number",default:.45,min:0,max:1,title:"Erode Churn",description:"Animated unevenness of the disturbance boundary — the smoke-like billowing of the eroded edge. 0 = clinical hole."
}),MapClouds.attributes.add("holeNoiseScale", {
  type:"number",default:5,min:.5,max:16,title:"Erode Churn Scale",description:"Frequency of the boundary churn. Lower = big slow lobes; higher = busy tendrils."
}),MapClouds.attributes.add("erodeWarp", {
  type:"number",default:.1,min:0,max:.35,title:"Trail Lookup Warp",description:"The field is SAMPLED through a drifting fbm-warped coordinate (Montfort tMouse): the silhouette goes wavy/smoky for free and keeps re-forming. 0 = exact brush shape."
}),MapClouds.attributes.add("erodeWarpScale", {
  type:"number",default:3.5,min:.5,max:12,title:"Trail Lookup Warp Scale",description:"Frequency of the lookup warp. Lower = one big smooth deformation; higher = crinkled multi-lobed edges."
}),MapClouds.attributes.add("densityResist", {
  type:"number",default:.55,min:0,max:1,title:"Cloud Resistance",description:"Clouds resist erosion by their OWN density: wisps vanish first, thick cores hold — the hole follows the cloud structure instead of stamping a shape."
}),MapClouds.attributes.add("idleFade", {
  type:"number",default:.8,min:.05,max:3,title:"Idle Fade (s)",description:"The disturbance is born from MOTION. When the cursor rests, the brush dies over this time and clouds slowly reveal back."
}),MapClouds.attributes.add("followLag", {
  type:"number",default:.35,min:0,max:1,title:"Follow Lag",description:"How far the disturbance TRAILS BEHIND the cursor. 0 = pinned under the mouse; higher = drags behind like heavy vapour."
}),MapClouds.attributes.add("trailInertia", {
  type:"number",default:.55,min:0,max:1,title:"Erode Inertia",description:"Momentum of the brush head. Higher = it overshoots and keeps gliding (still carving) after the mouse stops."
}),MapClouds.attributes.add("trailHold", {
  type:"number",default:.35,min:0,max:2,title:"Erode Hold (s)",description:"How long each carved spot stays fully open before clouds start to reform."
}),MapClouds.attributes.add("trailDecay", {
  type:"number",default:1.4,min:.1,max:5,title:"Erode Reform (s)",description:"How long clouds take to heal back over a carved spot (after the Hold)."
}),MapClouds.attributes.add("pushStrength", {
  type:"number",default:.035,min:0,max:.12,title:"Cloud Push",description:"How far cloud matter is physically displaced away from the stroke (UV units). This is what makes it feel like a hand in smoke, not a mask."
}),MapClouds.attributes.add("swirl", {
  type:"number",default:.6,min:0,max:2,title:"Swirl",description:"Velocity-driven curl: cloud matter rolls sideways around the stroke direction, like turbulence in the wake."
}),MapClouds.attributes.add("rimGlow", {
  type:"number",default:.35,min:0,max:1,title:"Disturbance Rim Light",description:"Brightens the churned boundary of the disturbance so the reacting edge catches light. 0 = off."
}),MapClouds.attributes.add("thinning", {
  type:"number",default:.5,min:0,max:1,title:"Erode Thinning",description:"How much clouds go wispy AROUND the erased core (density loss before full erosion). Sells the smoke falloff."
}),MapClouds._maskGLSL=function() {
  return["float cldLayer(vec2 uv, float t, vec2 shift) {","    float c = texture2D(uCldNoise, uv * 0.8 - (uCldDir * t + shift)).r;","    return 1.0 - smoothstep(uCldCov, uCldCov + uCldSoft, c);","}","float cldMask(vec2 p) {","    float c1 = cldLayer(p,        uCldTime * uCldSpeed,         vec2(0.0, 0.0));","    float c2 = cldLayer(p * 0.71, uCldTime * uCldSpeed * 0.90,  vec2(0.0, 0.0));","    float c3 = cldLayer(p * 0.68, uCldTime * uCldSpeed * 0.825, vec2(0.4, 0.3));","    return c1 * 0.53 + c2 * 0.47 + c3 * 0.55;","}"].join("\n")
},MapClouds.prototype._diffuseChunk=function() {
  var e="x"===this.upAxis?"yz":"z"===this.upAxis?"xy":"xz";
  return["uniform mat4  uCldInv;","uniform vec2  uCldFootMin;","uniform vec2  uCldFootSize;","uniform float uCldAspect;","uniform sampler2D uCldNoise;","uniform float uCldTime;","uniform vec2  uCldDir;","uniform float uCldSpeed;","uniform float uCldScale;","uniform float uCldCov;","uniform float uCldSoft;","uniform float uCldShadow;","uniform vec2  uCldSunOff;",MapClouds._maskGLSL(),"void getAlbedo() {","    dAlbedo = vec3(1.0);","#ifdef STD_DIFFUSE_CONSTANT","    dAlbedo *= material_diffuse.rgb;","#endif","#ifdef STD_DIFFUSE_TEXTURE","    dAlbedo *= {STD_DIFFUSE_TEXTURE_DECODE}(texture2DBias({STD_DIFFUSE_TEXTURE_NAME}, {STD_DIFFUSE_TEXTURE_UV}, textureBias)).{STD_DIFFUSE_TEXTURE_CHANNEL};","#endif","#ifdef STD_DIFFUSE_VERTEX","    dAlbedo *= gammaCorrectInput(saturate(vVertexColor.{STD_DIFFUSE_VERTEX_CHANNEL}));","#endif","    vec3 cldLp = (uCldInv * vec4(vPositionW, 1.0)).xyz;","    vec2 cldUv = (cldLp."+e+" - uCldFootMin) / uCldFootSize;","    vec2 cldP  = vec2(cldUv.x * uCldAspect, cldUv.y) * uCldScale;","    float cldC = cldMask(cldP - uCldSunOff);","    cldC = clamp(cldC, 0.0, 0.68) * 1.10 * uCldShadow;","    dAlbedo *= 1.0 - cldC;","}"].join("\n")
},MapClouds.VS=["attribute vec3 aPosition;","uniform mat4 matrix_model;","uniform mat4 matrix_viewProjection;","varying vec3 vWorldPos;","void main(void) {","    vec4 wp = matrix_model * vec4(aPosition, 1.0);","    vWorldPos = wp.xyz;","    gl_Position = matrix_viewProjection * wp;","}"].join("\n"),MapClouds.prototype._planeFS=function() {
  var e="x"===this.upAxis?"yz":"z"===this.upAxis?"xy":"xz";
  return["precision highp float;","varying vec3 vWorldPos;","uniform mat4  uCldInv;","uniform vec2  uCldFootMin;","uniform vec2  uCldFootSize;","uniform float uCldAspect;","uniform sampler2D uCldNoise;","uniform float uCldTime;","uniform vec2  uCldDir;","uniform float uCldSpeed;","uniform float uCldScale;","uniform float uCldCov;","uniform float uCldSoft;","uniform vec3  uCldColor;","uniform float uCldOpacity;","uniform float uCldInner;","uniform float uCldDetScale;","uniform float uCldDetSpeed;","uniform float uCldFallA;","uniform float uCldFallB;","uniform float uCldClearR;","uniform float uCldClearStr;","uniform float uOpacity;","uniform float uReveal;","uniform sampler2D uTrailTex;","uniform vec2  uTrailTexel;","uniform float uVelRange;","uniform float uWarpAmp;","uniform float uWarpScale;","uniform float uHoleRadius;","uniform float uHoleOrganic;","uniform float uHoleNoiseScale;","uniform float uResist;","uniform float uPush;","uniform float uSwirl;","uniform float uRim;","uniform float uThin;","float mcHash(vec2 p) {","    p = fract(p * vec2(123.34, 456.21));","    p += dot(p, p + 45.32);","    return fract(p.x * p.y);","}","float mcVnoise(vec2 p) {","    vec2 i = floor(p); vec2 f = fract(p);","    float a = mcHash(i);","    float b = mcHash(i + vec2(1.0, 0.0));","    float c = mcHash(i + vec2(0.0, 1.0));","    float d = mcHash(i + vec2(1.0, 1.0));","    vec2 u = f * f * (3.0 - 2.0 * f);","    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);","}","float mcFbm(vec2 p) {","    float v = 0.0; float amp = 0.5;","    for (int i = 0; i < 5; i++) { v += amp * mcVnoise(p); p *= 2.0; amp *= 0.5; }","    return v;","}",MapClouds._maskGLSL(),"void main(void) {","    vec3 lp = (uCldInv * vec4(vWorldPos, 1.0)).xyz;","    vec2 uv = (lp."+e+" - uCldFootMin) / uCldFootSize;","    vec2 wOff = (vec2(mcFbm(uv * uWarpScale + vec2(1.7, 9.2) + uCldTime * 0.06),","                      mcFbm(uv * uWarpScale + vec2(8.3, 2.9) - uCldTime * 0.05)) - 0.48) * uWarpAmp * 2.0;","    float fCore = texture2D(uTrailTex, uv).r;","    wOff *= (1.0 - fCore) * (1.0 - fCore);","    float maxOff = uHoleRadius * 0.6;","    wOff *= min(1.0, maxOff / max(length(wOff), 1e-5));","    vec2 tuv = uv + wOff;","    vec4 tr = texture2D(uTrailTex, tuv);","    float fSoft = tr.r;","    vec2 vel = (tr.gb - 0.5) * uVelRange;","    vel *= smoothstep(0.03, 0.08, length(vel));","    vec2 gx = vec2(uTrailTexel.x * 2.0, 0.0);","    vec2 gy = vec2(0.0, uTrailTexel.y * 2.0);","    vec2 grad = vec2(texture2D(uTrailTex, tuv + gx).r - texture2D(uTrailTex, tuv - gx).r,","                     texture2D(uTrailTex, tuv + gy).r - texture2D(uTrailTex, tuv - gy).r);","    float gm = length(grad);","    vec2 dir = -grad / max(gm, 1e-4);","    vec2 curl = vec2(-vel.y, vel.x);","    vec2 push = (dir * 0.6 * smoothstep(0.0, 0.15, gm) + vel * 1.2 + curl * uSwirl) * fSoft;","    float churn = mcFbm(uv * uHoleNoiseScale + uCldDir * (uCldTime * uCldSpeed) * 0.4 + vec2(3.1, 7.7) + uCldTime * 0.06);","    float fSat = clamp(fSoft * (1.0 - uHoleOrganic * 0.9 + uHoleOrganic * 1.8 * churn), 0.0, 1.2);","    vec2 p = vec2(uv.x * uCldAspect, uv.y) * uCldScale;","    p -= vec2(push.x * uCldAspect, push.y) * uCldScale * uPush;","    float m = cldMask(p);","    float f1 = texture2D(uCldNoise, p * uCldDetScale       - uCldDir * (uCldTime * uCldDetSpeed)).r;","    float f2 = texture2D(uCldNoise, p * uCldDetScale * 0.8 + uCldDir * (uCldTime * uCldDetSpeed)).r;","    float det = mix(f1, f2, f1 * f2);","    float dRaw = clamp(m, 0.0, 1.0);","    m -= fSoft * uThin * 0.6;","    float dens = clamp(m, 0.0, 1.0) * mix(1.0, clamp(det * 1.8, 0.0, 1.3), uCldInner);","    vec2 cc = (uv - 0.5) * 2.0;","    float rc = length(cc);","    float fall = 1.0 - smoothstep(uCldFallA, uCldFallB, rc);","    float clear = (1.0 - smoothstep(0.0, max(uCldClearR, 1e-4), rc)) * uCldClearStr;","    fall *= 1.0 - clear;","    float alpha = clamp(dens, 0.0, 1.0) * uCldOpacity * fall * uOpacity * uReveal;","    float er = smoothstep(0.10, 0.80, fSat - dRaw * uResist * 0.8);","    alpha *= 1.0 - er;","    if (alpha <= 0.003) discard;","    vec3 col = uCldColor * mix(0.92, 1.08, det);","    float rim = smoothstep(0.06, 0.35, fSat) * (1.0 - smoothstep(0.35, 0.95, fSat));","    col = mix(col, min(uCldColor * 1.12, vec3(1.0)), rim * uRim * churn);","    gl_FragColor = vec4(col, alpha);","}"].join("\n")
},MapClouds.SIM_VS=["attribute vec2 aPosition;","varying vec2 vUv0;","void main(void) {","    vUv0 = aPosition * 0.5 + 0.5;","    gl_Position = vec4(aPosition, 0.0, 1.0);","}"].join("\n"),MapClouds.SIM_FS=["precision highp float;","varying vec2 vUv0;","uniform sampler2D uSource;","uniform vec2  uTexel;","uniform float uDt;","uniform float uHold;","uniform float uDecay;","uniform float uDiffuse;","uniform float uAspect;","uniform float uReset;","uniform vec4  uBrush;","uniform vec3  uBrushP;","uniform vec2  uBrushV;","float sdSeg(vec2 p, vec2 a, vec2 b) {","    vec2 pa = p - a; vec2 ba = b - a;","    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);","    return length(pa - ba * h);","}","void main(void) {","    vec4 prev = texture2D(uSource, vUv0);","    float nsum = texture2D(uSource, vUv0 + vec2(uTexel.x, 0.0)).r","               + texture2D(uSource, vUv0 - vec2(uTexel.x, 0.0)).r","               + texture2D(uSource, vUv0 + vec2(0.0, uTexel.y)).r","               + texture2D(uSource, vUv0 - vec2(0.0, uTexel.y)).r;","    float trail = mix(prev.r, nsum * 0.25, clamp(uDiffuse * uDt * 15.0, 0.0, 1.0));","    float fresh   = max(0.0, prev.a - uDt / max(uHold, 1e-3));","    float decayed = max(0.0, trail - uDt / max(uDecay, 0.05));","    trail = mix(decayed, trail, step(0.001, fresh));","    vec2 vel = mix(vec2(0.5), prev.gb, exp(-uDt / 0.5));","    float dist = sdSeg(vec2(vUv0.x * uAspect, vUv0.y),","                       vec2(uBrush.x * uAspect, uBrush.y),","                       vec2(uBrush.z * uAspect, uBrush.w));","    float x = clamp(1.0 - dist / max(uBrushP.x, 1e-4), 0.0, 1.0);","    float h = x * x * (3.0 - 2.0 * x);","    float br = uBrushP.y * pow(h, mix(2.2, 1.0, uBrushP.z));","    trail = max(trail, br);","    float bw = clamp(br * 3.0, 0.0, 1.0);","    vel   = mix(vel, uBrushV, bw);","    fresh = max(fresh, bw);","    vec4 outc = vec4(trail, vel, fresh);","    gl_FragColor = mix(outc, vec4(0.0, 0.5, 0.5, 0.0), uReset);","}"].join("\n"),MapClouds.prototype.initialize=function() {
  this._time=0,this._progress=0,this._reveal=0,this._materials=[],this._planeMat=null,this._invW=new pc.Mat4,this._local=new pc.Vec3,this._corner=new pc.Vec3,this._mx=-1,this._my=-1,this._hx=.5,this._hy=.5,this._hvx=0,this._hvy=0,this._gate=0,this._glideT=0,this._seeded=!1,this._moved=!1,this._stirT=1e9,this._brushSeg=new Float32Array(4),this._brushPar=new Float32Array(3),this._brushVel=new Float32Array([.5,.5]),this._ray= {
    origin:new pc.Vec3,dir:new pc.Vec3
  },this._farPt=new pc.Vec3,this.app.mouse&&(this._onMouseMove=function(e) {
    this._noCursor()||(this._mx=e.x,this._my=e.y,this._moved=!0)
  },this.app.mouse.on(pc.EVENT_MOUSEMOVE,this._onMouseMove,this)),this._revealHandler=function(e) {
    this._progress=e,this._applyReveal()
  }
  .bind(this),EventBus.on("scroll:progress",this._revealHandler),this.on("attr",(function(e) {
    "upAxis"===e&&(this._applyChunk(),this._applyPlane(),this._computeBounds()),"viewMode"===e&&this._applyViewMode(),this._pushParams(),this._applyReveal()
  }),this),this.on("destroy",this._teardown,this)
},MapClouds.prototype._noCursor=function() {
  return void 0===this._mqCoarse&&(this._mqCoarse=window.matchMedia?window.matchMedia("(pointer: coarse)"):null),this._mqCoarse&&this._mqCoarse.matches||window.innerWidth<=768
},MapClouds.prototype._teardown=function() {
  if(this._revealHandler&&"undefined"!=typeof EventBus&&EventBus.off&&(EventBus.off("scroll:progress",this._revealHandler),this._revealHandler=null),this._onMouseMove&&this.app.mouse&&(this.app.mouse.off(pc.EVENT_MOUSEMOVE,this._onMouseMove,this),this._onMouseMove=null),this._simRT) {
    for(var e=0;e<2;e++)this._simRT[e]&&this._simRT[e].destroy(),this._simTex[e]&&this._simTex[e].destroy();
    this._simRT=this._simTex=null
  }
  this._materials=[]
},MapClouds.prototype.postInitialize=function() {
  var e=this.entity.findComponents("render");
  !e.length&&this.entity.render&&(e=[this.entity.render]);
  for(var t=0;t<e.length;t++)for(var a=e[t].meshInstances||[],i=0;i<a.length;i++) {
    var s=a[i].material;
    s&&s instanceof pc.StandardMaterial&&(-1===this._materials.indexOf(s)&&this._materials.push(s))
  }
  this._materials.length||console.warn('[mapClouds] No StandardMaterial mesh under "'+this.entity.name+'" — no cloud shadows.'),this._noiseTex=this._makeNoiseTexture(),this._computeBounds(),this._applyChunk(),this._applyPlane(),this._planeMat&&this._initTrailSim(),this._pushParams(),this._pushFrameParams(),this._applyViewMode(),this._applyReveal()
},MapClouds.prototype._applyViewMode=function() {
  this.cloudPlane&&this.cloudPlane.render&&(this.cloudPlane.render.enabled="shadows"!==this.viewMode)
},MapClouds.prototype._revealFactor=function() {
  var e=this.revealStart,t=this.revealEnd;
  if(t<=e)return this._progress>=e?1:0;
  var a=pc.math.clamp((this._progress-e)/(t-e),0,1);
  return a*a*(3-2*a)
},MapClouds.prototype._applyReveal=function() {
  this._reveal=this._revealFactor();
  var e=this._reveal>1e-4;
  this.cloudPlane&&this.cloudPlane.render&&(this.cloudPlane.render.enabled=e&&"shadows"!==this.viewMode),this._planeMat&&this._planeMat.setParameter("uReveal",this._reveal);
  for(var t="clouds"===this.viewMode?0:this.shadowIntensity,a=0;a<this._materials.length;a++)this._materials[a].setParameter("uCldShadow",t*this._reveal)
},MapClouds.prototype._applyChunk=function() {
  if(this._materials.length)for(var e=this._diffuseChunk(),t=0;t<this._materials.length;t++) {
    var a=this._materials[t];
    a.shaderChunkAPIVersion=1.65,a.getShaderChunks(pc.SHADERLANGUAGE_GLSL).set("diffusePS",e),a.update()
  }
},MapClouds.prototype._applyPlane=function() {
  if(this.cloudPlane)if(this.cloudPlane.render&&this.cloudPlane.render.meshInstances.length) {
    this._planeMat=new pc.ShaderMaterial( {
      uniqueName:"MapCloudsPlane-"+this.upAxis,attributes: {
        aPosition:pc.SEMANTIC_POSITION
      },vertexGLSL:MapClouds.VS,fragmentGLSL:this._planeFS()
    }),this._planeMat.blendType=pc.BLEND_NORMAL,this._planeMat.depthWrite=!1,this._planeMat.cull=pc.CULLFACE_NONE,this._planeMat.update(),this._planeMat.setParameter("uOpacity",1),this._planeMat.setParameter("uReveal",this._reveal),this.cloudPlane.render.castShadows=!1,this.cloudPlane.render.receiveShadows=!1;
    for(var e=this.cloudPlane.render.meshInstances,t=0;t<e.length;t++)e[t].material=this._planeMat
  }
  else console.warn("[mapClouds] Cloud Plane has no render component / mesh instances.")
},MapClouds.prototype._initTrailSim=function() {
  var e=this.app.graphicsDevice;
  if(pc.drawQuadWithShader) {
    var t=Math.max(64,Math.floor(this.trailRes||256)),a=pc.PIXELFORMAT_RGBA8;
    e.textureHalfFloatRenderable&&void 0!==pc.PIXELFORMAT_RGBA16F&&(a=pc.PIXELFORMAT_RGBA16F),this._simTex=[],this._simRT=[];
    for(var i=0;i<2;i++) {
      var s=new pc.Texture(e, {
        name:"mapCloudsTrail"+i,width:t,height:t,format:a,mipmaps:!1,minFilter:pc.FILTER_LINEAR,magFilter:pc.FILTER_LINEAR,addressU:pc.ADDRESS_CLAMP_TO_EDGE,addressV:pc.ADDRESS_CLAMP_TO_EDGE
      });
      this._simTex.push(s),this._simRT.push(new pc.RenderTarget( {
        colorBuffer:s,depth:!1,name:"mapCloudsTrailRT"+i
      }))
    }
    this._simSrc=0;
    var r= {
      aPosition:pc.SEMANTIC_POSITION
    };
    this._simShader=pc.createShaderFromCode?pc.createShaderFromCode(e,MapClouds.SIM_VS,MapClouds.SIM_FS,"mapCloudsTrailSim",r):new pc.Shader(e, {
      attributes:r,vshader:MapClouds.SIM_VS,fshader:MapClouds.SIM_FS
    }),this._texelArr=new Float32Array([1/t,1/t]),this._planeMat.setParameter("uTrailTexel",this._texelArr),this._planeMat.setParameter("uVelRange",MapClouds.VEL_RANGE),this._stepSim(0,!0),this._stepSim(0,!0)
  }
  else console.warn("[mapClouds] pc.drawQuadWithShader unavailable — cursor disturbance disabled.")
},MapClouds.prototype._stepSim=function(e,t) {
  var a=this.app.graphicsDevice,i=a.scope,s=this._simSrc,r=1-s;
  i.resolve("uSource").setValue(this._simTex[s]),i.resolve("uTexel").setValue(this._texelArr),i.resolve("uDt").setValue(e),i.resolve("uHold").setValue(Math.max(this.trailHold,.001)),i.resolve("uDecay").setValue(Math.max(this.trailDecay,.05)),i.resolve("uDiffuse").setValue(this.trailDiffuse),i.resolve("uAspect").setValue(this._aspectV||1),i.resolve("uReset").setValue(t?1:0),i.resolve("uBrush").setValue(this._brushSeg),i.resolve("uBrushP").setValue(this._brushPar),i.resolve("uBrushV").setValue(this._brushVel),a.setBlendState&&pc.BlendState&&a.setBlendState(pc.BlendState.NOBLEND),a.setDepthState&&pc.DepthState&&a.setDepthState(pc.DepthState.NODEPTH),a.setCullMode&&a.setCullMode(pc.CULLFACE_NONE),pc.drawQuadWithShader(a,this._simRT[r],this._simShader),this._simSrc=r,this._planeMat.setParameter("uTrailTex",this._simTex[r])
},MapClouds.prototype._cursorToUv=function() {
  if(this._mx<0||!this.cloudPlane||!this._footMin)return null;
  var e=this.cameraEntity&&this.cameraEntity.camera?this.cameraEntity:null;
  if(!e) {
    var t=this.app.systems.camera.cameras;
    if(!t.length)return null;
    e=t[t.length-1].entity
  }
  e.camera.screenToWorld(this._mx,this._my,e.camera.farClip,this._farPt),this._ray.origin.copy(e.getPosition()),this._ray.dir.copy(this._farPt).sub(this._ray.origin).normalize();
  var a=this.cloudPlane.up,i=a.dot(this._ray.dir);
  if(Math.abs(i)<1e-6)return null;
  this._local.copy(this.cloudPlane.getPosition()).sub(this._ray.origin);
  var s,r,l=a.dot(this._local)/i;
  return l<0?null:(this._local.copy(this._ray.dir).mulScalar(l).add(this._ray.origin),this._invW.transformPoint(this._local,this._local),"x"===this.upAxis?(s=this._local.y,r=this._local.z):"z"===this.upAxis?(s=this._local.x,r=this._local.y):(s=this._local.x,r=this._local.z), {
    u:(s-this._footMin[0])/this._footSize[0],v:(r-this._footMin[1])/this._footSize[1]
  })
},MapClouds.prototype._updateInteraction=function(e) {
  if(this.interactEnabled&&this._simShader&&this._planeMat) {
    e=Math.min(e,.05);
    var t=this._cursorToUv(),a=!!t&&t.u>-.15&&t.u<1.15&&t.v>-.15&&t.v<1.15;
    t&&!this._seeded&&(this._hx=t.u,this._hy=t.v,this._seeded=!0),this._moved?(this._stirT=0,this._moved=!1):this._stirT+=e;
    var i=this._stirT<.07;
    if(t&&i) {
      !this._wasStirring&&void 0!==this._headS&&this._headS<.02&&(this._hx=t.u,this._hy=t.v,this._hvx=0,this._hvy=0);
      var s=pc.math.lerp(260,22,this.followLag);
      this._hvx+=(t.u-this._hx)*s*e,this._hvy+=(t.v-this._hy)*s*e
    }
    var r=this._wasStirring;
    if(this._wasStirring=i,this._brushSeg[0]=this._hx,this._brushSeg[1]=this._hy,i) {
      this._glideT=0;
      var l=Math.pow(pc.math.lerp(.8,.945,this.trailInertia),60*e);
      this._hvx*=l,this._hvy*=l
    }
    else {
      r&&(this._hvx*=.5,this._hvy*=.5,this._glideT=0),this._glideT+=e;
      var o=pc.math.lerp(.35,1.4,this.trailInertia),u=pc.math.clamp(this._glideT/o,0,1),d=Math.pow(pc.math.lerp(.9,.45,u*u),60*e);
      this._hvx*=d,this._hvy*=d
    }
    this._hx+=this._hvx*e,this._hy+=this._hvy*e;
    var n=Math.sqrt(this._hvx*this._hvx+this._hvy*this._hvy),h=(a||n>.05)&&this._seeded?1:0,p=1-Math.pow(.88,60*e);
    this._gate+=(h-this._gate)*p,void 0===this._headS&&(this._headS=0);
    var c=pc.math.clamp(2.2*n*(1+1.6*this.followLag),0,1);
    c>this._headS?this._headS+=(c-this._headS)*(1-Math.pow(.7,60*e)):this._headS+=(c-this._headS)*(1-Math.exp(-e/Math.max(this.idleFade,.05))),this._brushSeg[2]=this._hx,this._brushSeg[3]=this._hy;
    var m=0;
    this._gate>.02&&this._headS>.02&&(m=this._gate*this._headS*pc.math.clamp(.35+.55*n,.35,.85)),this._brushPar[0]=this.holeRadius*pc.math.clamp(.9+.3*n,.9,1.35),this._brushPar[1]=m,this._brushPar[2]=this.holeSoft;
    var f=Math.min(1,2/Math.max(n,1e-4));
    this._brushVel[0]=pc.math.clamp(this._hvx*f/MapClouds.VEL_RANGE*.5+.5,0,1),this._brushVel[1]=pc.math.clamp(this._hvy*f/MapClouds.VEL_RANGE*.5+.5,0,1),this._stepSim(e,!1)
  }
},MapClouds.prototype._computeBounds=function() {
  var e=this.entity.findComponents("render");
  !e.length&&this.entity.render&&(e=[this.entity.render]),this._invW.copy(this.entity.getWorldTransform()).invert();
  for(var t,a=1e9,i=1e9,s=1e9,r=-1e9,l=-1e9,o=-1e9,u=0;u<e.length;u++)for(var d=e[u].meshInstances||[],n=0;n<d.length;n++)for(var h=d[n].aabb,p=h.center,c=h.halfExtents,m=0;m<8;m++)this._corner.set(p.x+c.x*(1&m?1:-1),p.y+c.y*(2&m?1:-1),p.z+c.z*(4&m?1:-1)),this._invW.transformPoint(this._corner,this._local),this._local.x<a&&(a=this._local.x),this._local.x>r&&(r=this._local.x),this._local.y<i&&(i=this._local.y),this._local.y>l&&(l=this._local.y),this._local.z<s&&(s=this._local.z),this._local.z>o&&(o=this._local.z);
  "x"===this.upAxis?(t=[i,s],this._footSize=[Math.max(l-i,1e-5),Math.max(o-s,1e-5)]):"z"===this.upAxis?(t=[a,i],this._footSize=[Math.max(r-a,1e-5),Math.max(l-i,1e-5)]):(t=[a,s],this._footSize=[Math.max(r-a,1e-5),Math.max(o-s,1e-5)]),this._footMin=t,this._aspectV=this._footSize[0]/this._footSize[1]
},MapClouds.prototype._makeNoiseTexture=function() {
  var e=256,t=new Uint8Array(262144);
  function rnd(e,t,a) {
    var i=43758.5453*Math.sin(127.1*e+311.7*t+971.3*a);
    return i-Math.floor(i)
  }
  function smooth(e) {
    return e*e*(3-2*e)
  }
  for(var a=0,i=[],s=0;s<4;s++)i.push(Math.pow(.5,s+1)),a+=i[s];
  for(var r=0;r<e;r++)for(var l=0;l<e;l++) {
    var o=0;
    for(s=0;s<4;s++) {
      var u=8<<s,d=l*u/e,n=r*u/e,h=Math.floor(d),p=Math.floor(n),c=smooth(d-h),m=smooth(n-p),f=h%u,_=(h+1)%u,v=p%u,C=(p+1)%u,y=rnd(f,v,s),S=rnd(_,v,s),M=rnd(f,C,s),x=rnd(_,C,s);
      o+=i[s]*((y+(S-y)*c)*(1-m)+(M+(x-M)*c)*m)
    }
    var b=Math.max(0,Math.min(255,Math.round(o/a*255))),g=4*(r*e+l);
    t[g]=t[g+1]=t[g+2]=b,t[g+3]=255
  }
  var w=new pc.Texture(this.app.graphicsDevice, {
    width:e,height:e,format:void 0!==pc.PIXELFORMAT_RGBA8?pc.PIXELFORMAT_RGBA8:pc.PIXELFORMAT_R8_G8_B8_A8,mipmaps:!0,addressU:pc.ADDRESS_REPEAT,addressV:pc.ADDRESS_REPEAT,minFilter:pc.FILTER_LINEAR_MIPMAP_LINEAR,magFilter:pc.FILTER_LINEAR
  });
  return w.lock().set(t),w.unlock(),w
},MapClouds.prototype.update=function(e) {
  this._noiseTex&&(this._time+=e*this.timeScale,this._pushFrameParams(),this._reveal>1e-4&&this._updateInteraction(e))
},MapClouds.prototype._pushFrameParams=function() {
  this._invW.copy(this.entity.getWorldTransform()).invert();
  for(var e=0;e<this._materials.length;e++)this._materials[e].setParameter("uCldTime",this._time),this._materials[e].setParameter("uCldInv",this._invW.data);
  this._planeMat&&(this._planeMat.setParameter("uCldTime",this._time),this._planeMat.setParameter("uCldInv",this._invW.data))
},MapClouds.prototype._pushParams=function() {
  if(this._footMin) {
    for(var e=this.windDir.x,t=this.windDir.y,a=Math.sqrt(e*e+t*t)||1,i=[e/a,t/a],s=[this.sunOffset.x*this._aspectV*this.noiseScale,this.sunOffset.y*this.noiseScale],r=[["uCldFootMin",this._footMin],["uCldFootSize",this._footSize],["uCldAspect",this._aspectV],["uCldNoise",this._noiseTex],["uCldDir",i],["uCldSpeed",this.windSpeed],["uCldScale",this.noiseScale],["uCldCov",this.coverage],["uCldSoft",this.softness]],l=("clouds"===this.viewMode?0:this.shadowIntensity)*this._reveal,o=0;o<this._materials.length;o++) {
      for(var u=this._materials[o],d=0;d<r.length;d++)u.setParameter(r[d][0],r[d][1]);
      u.setParameter("uCldShadow",l),u.setParameter("uCldSunOff",s)
    }
    if(this._planeMat) {
      for(d=0;d<r.length;d++)this._planeMat.setParameter(r[d][0],r[d][1]);
      this._planeMat.setParameter("uCldColor",[this.cloudColor.r,this.cloudColor.g,this.cloudColor.b]),this._planeMat.setParameter("uCldOpacity",this.cloudOpacity),this._planeMat.setParameter("uCldInner",this.innerDetail),this._planeMat.setParameter("uCldDetScale",this.detailScale),this._planeMat.setParameter("uCldDetSpeed",this.detailSpeed),this._planeMat.setParameter("uCldFallA",this.falloffStart),this._planeMat.setParameter("uCldFallB",this.falloffEnd),this._planeMat.setParameter("uCldClearR",this.clearRadius),this._planeMat.setParameter("uCldClearStr",this.clearFade),this._planeMat.setParameter("uWarpAmp",this.erodeWarp),this._planeMat.setParameter("uWarpScale",this.erodeWarpScale),this._planeMat.setParameter("uHoleRadius",this.holeRadius),this._planeMat.setParameter("uHoleOrganic",this.holeOrganic),this._planeMat.setParameter("uHoleNoiseScale",this.holeNoiseScale),this._planeMat.setParameter("uResist",this.densityResist),this._planeMat.setParameter("uPush",this.pushStrength),this._planeMat.setParameter("uSwirl",this.swirl),this._planeMat.setParameter("uRim",this.rimGlow),this._planeMat.setParameter("uThin",this.thinning),this._texelArr&&(this._planeMat.setParameter("uTrailTexel",this._texelArr),this._planeMat.setParameter("uVelRange",MapClouds.VEL_RANGE)),this._simTex&&this._planeMat.setParameter("uTrailTex",this._simTex[this._simSrc])
    }
  }
};
