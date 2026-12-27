var InfraGrid=pc.createScript("infraGrid");

InfraGrid.attributes.add("density", {
  type:"number",default:13,min:2,max:80,title:"Block Density",description:"How many city blocks fit across the map height (blocks are kept square using the map aspect)."
}),InfraGrid.attributes.add("jitter", {
  type:"number",default:.06,min:0,max:.4,title:"Street Irregularity",description:"How far minor streets wander off the perfect grid. Keep low so the city reads as a grid, not a maze. Avenues stay much straighter."
}),InfraGrid.attributes.add("lineWidth", {
  type:"number",default:.05,min:.005,max:.3,title:"Line Width",description:"Thickness of the hot core of a minor street, in block units."
}),InfraGrid.attributes.add("haloScale", {
  type:"number",default:2.6,min:1,max:6,title:"Glow Softness",description:"How far the soft halo spreads beyond the core (× line width). Higher = softer, more thread-like glow."
}),InfraGrid.attributes.add("breakFreq", {
  type:"number",default:1.1,min:.2,max:8,title:"Break Frequency",description:"How often a minor street is chopped into segments along its length. Higher = shorter dashes. Avenues never break."
}),InfraGrid.attributes.add("breakAmount", {
  type:"number",default:.18,min:0,max:.9,title:"Broken Segments",description:"Fraction of minor street segments that are missing, so the grid feels incomplete. 0 = solid streets."
}),InfraGrid.attributes.add("avenueEvery", {
  type:"number",default:5,min:2,max:20,precision:0,title:"Avenue Spacing",description:"Every Nth line is a major avenue: straighter, wider, brighter and unbroken. Gives the city a road hierarchy instead of a uniform maze."
}),InfraGrid.attributes.add("avenueWidth", {
  type:"number",default:1.9,min:1,max:4,title:"Avenue Width",description:"How much wider major avenues are than minor streets."
}),InfraGrid.attributes.add("avenueBright", {
  type:"number",default:1.7,min:1,max:4,title:"Avenue Brightness",description:"How much brighter major avenues are than minor streets."
}),InfraGrid.attributes.add("nodeSize", {
  type:"number",default:.13,min:.01,max:.6,title:"Node Size",description:"Radius of the glowing nodes that bloom at intersections (block units)."
}),InfraGrid.attributes.add("nodeDensity", {
  type:"number",default:.55,min:0,max:1,title:"Node Density",description:"Fraction of intersections that grow a node. 1 = every crossing lights up."
}),InfraGrid.attributes.add("secondary", {
  type:"number",default:.4,min:0,max:1,title:"Secondary Links",description:"Strength of the faint diagonal connections that flash briefly at the wavefront. 0 = off."
}),InfraGrid.attributes.add("coverScale", {
  type:"number",default:.55,min:.05,max:3,title:"District Scale",description:'Size of the developed "districts". Lower = larger sprawling districts; higher = smaller patches.'
}),InfraGrid.attributes.add("coverThreshold", {
  type:"number",default:.34,min:0,max:.9,title:"District Coverage",description:"How much of the map is built up. Higher = more empty land and rougher, more broken-up edges (never a full rectangle)."
}),InfraGrid.attributes.add("edgeFeather", {
  type:"number",default:.08,min:0,max:.45,title:"Edge Feather",description:"Small safety fade toward the plane border (a backstop — the irregular Pulse Reach below is what really keeps the shape off the edges)."
}),InfraGrid.attributes.add("boundRadius", {
  type:"number",default:.4,min:.1,max:1.5,title:"Pulse Reach",description:"How far the pulse reaches from the centre (in map heights). Keep below ~0.5 so the glow stops well before the plane edges instead of filling the rectangle."
}),InfraGrid.attributes.add("boundJitter", {
  type:"number",default:.35,min:0,max:.9,title:"Reach Irregularity",description:"How much the reach varies by direction, so the outer boundary is an abstract blob that ends at different margins per side — never a rectangle. 0 = a clean circle."
}),InfraGrid.attributes.add("boundLobes", {
  type:"number",default:2.2,min:.5,max:8,title:"Reach Lobes",description:"How many bulges the irregular boundary has. Lower = a few big lobes; higher = a more fingered outline."
}),InfraGrid.attributes.add("boundSoft", {
  type:"number",default:.14,min:.01,max:.6,title:"Reach Softness",description:"How softly the glow dissolves at its outer boundary."
}),InfraGrid.attributes.add("centerEntity", {
  type:"entity",title:"Pulse Centre",description:"Entity the pulse originates from (e.g. the diamond). Its live world position is transformed into this plane's surface UV, so the pulse fires exactly where the entity sits on the map — through any group tilt/rotation/pan."
}),InfraGrid.attributes.add("centerU", {
  type:"number",default:.5,min:0,max:1,title:"Manual Centre U",description:"Fallback pulse origin across the map (0..1) when no Pulse Centre entity is assigned."
}),InfraGrid.attributes.add("centerV", {
  type:"number",default:.5,min:0,max:1,title:"Manual Centre V",description:"Fallback pulse origin up the map (0..1) when no Pulse Centre entity is assigned."
}),InfraGrid.attributes.add("pulseSpeed", {
  type:"number",default:.9,min:.02,max:4,title:"Launch Speed",description:"INITIAL expansion speed of the wavefront (map-heights per second). The wave launches at this speed and decelerates toward its outer reach (see Deceleration)."
}),InfraGrid.attributes.add("easeOut", {
  type:"number",default:2.6,min:1,max:6,precision:2,title:"Deceleration",description:"How strongly the wave slows as it travels. 1 = constant speed (the old behaviour); higher = a hard fast launch that dies out at the edge — the energy visibly exhausts."
}),InfraGrid.attributes.add("frontJitter", {
  type:"number",default:.22,min:0,max:1,title:"Wavefront Raggedness",description:"How uneven the advancing front is — some districts light up earlier than others, so the reveal is never a clean circle. 0 = perfect ring."
}),InfraGrid.attributes.add("frontScale", {
  type:"number",default:1.4,min:.2,max:5,title:"Raggedness Scale",description:"Size of the lobes in the ragged front (plane-space — broad coherent bulges, not per-block speckle). Lower = big sweeping lobes; higher = more fingered edge."
}),InfraGrid.attributes.add("frontSoftness", {
  type:"number",default:.05,min:.005,max:.3,precision:3,title:"Front Softness",description:"Spatial width of the switch-on band at the wavefront (map-heights). Streets fade in across this distance, so the edge is always smooth — no burnt/pixelly rim."
}),InfraGrid.attributes.add("attack", {
  type:"number",default:.18,min:.01,max:2,title:"Node Delay",description:"Seconds after the front passes before an intersection node reaches full flare (the nodes pop just behind the line)."
}),InfraGrid.attributes.add("trail", {
  type:"number",default:.8,min:.05,max:5,title:"Fade Trail",description:"How long the glow lingers behind the wavefront before fading out (seconds). Larger = longer comet-tail of light."
}),InfraGrid.attributes.add("crestWidth", {
  type:"number",default:.06,min:.005,max:.5,precision:3,title:"Crest Width",description:"Spatial width of the bright leading edge (map-heights). Drives the crest boost & secondary links."
}),InfraGrid.attributes.add("edgeBoost", {
  type:"number",default:2.4,min:0,max:6,title:"Crest Brightness",description:"Extra brightness of the leading crest. Scales with the front's CURRENT speed — fierce at launch, gone when the wave exhausts."
}),InfraGrid.attributes.add("impactStrength", {
  type:"number",default:2.5,min:0,max:8,precision:2,title:"Impact Flash",description:'Brightness of the hot bloom at the origin the instant a pulse is born — the "data lands here" moment. 0 = off.'
}),InfraGrid.attributes.add("impactRadius", {
  type:"number",default:.14,min:.02,max:.6,precision:3,title:"Impact Radius",description:"Size of the impact bloom (map-heights)."
}),InfraGrid.attributes.add("impactTime", {
  type:"number",default:.45,min:.05,max:2,precision:2,title:"Impact Decay (s)",description:"How fast the impact flash burns off after the pulse is born."
}),InfraGrid.attributes.add("coreColor", {
  type:"rgb",default:[1,.98,.92],title:"Core Colour (hot white)"
}),InfraGrid.attributes.add("glowColorA", {
  type:"rgb",default:[1,.72,.3],title:"Glow Colour A (amber)"
}),InfraGrid.attributes.add("glowColorB", {
  type:"rgb",default:[1,.85,.45],title:"Glow Colour B (gold)"
}),InfraGrid.attributes.add("nodeColor", {
  type:"rgb",default:[1,.85,.45],title:"Node Colour (gold)"
}),InfraGrid.attributes.add("colorSpeed", {
  type:"number",default:2,min:0,max:20,title:"Colour Flow Speed",description:"How fast the amber/gold/white variation travels along the streets."
}),InfraGrid.attributes.add("brightness", {
  type:"number",default:1.3,min:0,max:6,title:"Line Brightness"
}),InfraGrid.attributes.add("nodeBright", {
  type:"number",default:2.2,min:0,max:10,title:"Node Brightness"
}),InfraGrid.attributes.add("master", {
  type:"number",default:1,min:0,max:4,title:"Master Intensity",description:"Overall emissive strength of the whole effect."
}),InfraGrid.attributes.add("mapAspect", {
  type:"number",default:0,min:0,max:8,title:"Aspect (0 = auto)",description:"Width / height used to keep blocks square & the wave circular. 0 auto-uses the plane's world scale (X/Z) — correct on the tilted surface. Override only if the plane's UVs aren't a clean unit square and blocks look stretched."
}),InfraGrid.attributes.add("cameraEntity", {
  type:"entity",title:"Camera (optional)",description:"Camera used to project the Pulse Centre to screen. Auto-detected (first enabled, non-render-target camera) if left empty."
}),InfraGrid.attributes.add("mapEntity", {
  type:"entity",title:"Map (satelliteFeed)",description:"The map entity carrying satelliteFeed. Its live texture-pan is read and applied as a direct UV offset so the grid PATTERN drifts with the map. Parent this grid plane INTO the map group so it rotates with the map; the pan is layered on top. Leave empty to disable."
}),InfraGrid.attributes.add("mapPanStrength", {
  type:"number",default:1,min:0,max:2,title:"Map Lock Strength",description:"1 = grid sticks exactly to the map pan. <1 lets the grid lag for a parallax feel. 0 = ignore the pan."
}),InfraGrid.attributes.add("invertMapPanX", {
  type:"boolean",default:!1,title:"Invert Map Lock X",description:"Flip if the grid pattern slides the wrong way horizontally when you pan the map."
}),InfraGrid.attributes.add("invertMapPanY", {
  type:"boolean",default:!1,title:"Invert Map Lock Y",description:"Flip if the grid pattern slides the wrong way vertically when you pan the map."
}),InfraGrid.attributes.add("matchLens", {
  type:"boolean",default:!0,title:"Match Lens Ripple",description:"Mirror ONLY the cursor lens's normal-map ripple onto the grid (same influence blob, same phase), so the relief shows on top of the grid too. The grid is NOT lens-distorted — no fisheye, no magnify. All values are read live from the Map (satelliteFeed) entity; there are no duplicate sliders here."
}),InfraGrid.attributes.add("matchLensAmount", {
  type:"number",default:1,min:0,max:2,precision:2,title:"Ripple Match Amount",description:"1 = ripple the grid exactly as much as the map. <1 = subtler on the grid; >1 = exaggerates it."
}),InfraGrid.attributes.add("triggerProgress", {
  type:"number",default:.21,min:0,max:1,precision:4,title:"Trigger at Scroll Progress",description:"Scroll progress (0..1) at which the pulse starts (e.g. 0.21, as the diamond lands). Scrolling back below it stops the loop and re-arms."
}),InfraGrid.attributes.add("triggerEvent", {
  type:"string",default:"infra:pulse",title:"Trigger Event",description:"EventBus event that also fires a pulse: EventBus.emit('infra:pulse'). Leave empty to disable."
}),InfraGrid.attributes.add("loop", {
  type:"boolean",default:!1,title:"Loop",description:'Keep re-firing pulses on a timer, for an ambient living-grid feel. With "Trigger On Scroll" the loop only runs while past the trigger.'
}),InfraGrid.attributes.add("loopInterval", {
  type:"number",default:1,min:0,max:30,title:"Loop Interval (s)",description:"Time between successive pulse births (NOT a gap after the last one finishes). Small values overlap a new pulse on top of the previous, still-fading one. Clamped to ~0.15s minimum."
}),InfraGrid.attributes.add("debug", {
  type:"boolean",default:!1,title:"Debug Centre",description:"Log the computed pulse-centre UV to the console each time a pulse fires, to help dial in the centre / flips."
}),InfraGrid.VS=["attribute vec3 aPosition;","attribute vec2 aUv0;","uniform mat4 matrix_model;","uniform mat4 matrix_viewProjection;","varying vec2 vUv;","void main(void) {","    gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0);","    vUv = aUv0;","}"].join("\n"),InfraGrid.FS=["precision highp float;","#define MAX_PULSES 6","uniform float uTime;","uniform float uPulseTimes[MAX_PULSES];","uniform vec2  uCenter;","uniform vec2  uMapPan;","uniform float uAspect;","uniform float uDensity;","uniform float uJitter;","uniform float uLineW;","uniform float uHaloScale;","uniform float uBreakFreq;","uniform float uBreakAmount;","uniform float uAvenueEvery;","uniform float uAvenueWidth;","uniform float uAvenueBright;","uniform float uNodeSize;","uniform float uNodeDensity;","uniform float uSecondary;","uniform float uCoverScale;","uniform float uCoverThresh;","uniform float uEdgeFeather;","uniform float uBoundRadius;","uniform float uBoundJitter;","uniform float uBoundLobes;","uniform float uBoundSoft;","uniform float uMaxR;","uniform float uDur;","uniform float uEaseK;","uniform float uFrontJitter;","uniform float uFrontScale;","uniform float uFrontSoft;","uniform float uAttack;","uniform float uTrail;","uniform float uCrestW;","uniform float uEdgeBoost;","uniform float uImpact;","uniform float uImpactR;","uniform float uImpactT;","uniform vec3  uCore;","uniform vec3  uGlowA;","uniform vec3  uGlowB;","uniform vec3  uNodeColor;","uniform float uColorSpeed;","uniform float uBrightness;","uniform float uNodeBright;","uniform float uMaster;","uniform float uFxOn;","uniform float uFxAmt;","uniform float uFxTime;","uniform float uFxAspect;","uniform float uFxLensOn;","uniform vec2  uFxMouse;","uniform float uFxRadius;","uniform float uFxFalloff;","uniform float uFxOrganic;","uniform float uFxNoiseScale;","uniform float uFxDisplace;","uniform float uFxNormScale;","uniform float uFxNormSpeed;","uniform sampler2D uFxNormal;","uniform float uFxUseNormal;","uniform float uFxNormalAspect;","varying vec2 vUv;","float hash(vec2 p) {","    p = fract(p * vec2(123.34, 456.21));","    p += dot(p, p + 45.32);","    return fract(p.x * p.y);","}","float vnoise(vec2 p) {","    vec2 i = floor(p); vec2 f = fract(p);","    float a = hash(i);","    float b = hash(i + vec2(1.0, 0.0));","    float c = hash(i + vec2(0.0, 1.0));","    float d = hash(i + vec2(1.0, 1.0));","    vec2 u = f * f * (3.0 - 2.0 * f);","    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);","}","float fbm(vec2 p) {","    float v = 0.0; float amp = 0.5;","    for (int i = 0; i < 4; i++) { v += amp * vnoise(p); p *= 2.0; amp *= 0.5; }","    return v;","}","float segOn(float lineId, float along) {","    float t   = along * uBreakFreq + hash(vec2(lineId, 3.0)) * 10.0;","    float seg = floor(t);","    float f   = t - seg;","    float id  = lineId * 1.7 + 5.0;","    float onC = step(uBreakAmount, hash(vec2(id, seg)));","    float onP = step(uBreakAmount, hash(vec2(id, seg - 1.0)));","    float onN = step(uBreakAmount, hash(vec2(id, seg + 1.0)));","    float a = mix(onP, onC, smoothstep(0.0, 0.2, f));","    return  mix(a,   onN, smoothstep(0.8, 1.0, f));","}","vec2 feedWarp(vec2 uv) {","    if (uFxOn < 0.5 || uFxLensOn < 0.5) return uv;","    vec2 lm = uv - uFxMouse; lm.x *= uFxAspect;","    float ld = length(lm);","    float ln = fbm(vec2(uv.x * uFxAspect, uv.y) * uFxNoiseScale + uFxTime * uFxNormSpeed * 0.15);","    float wd = ld + (ln - 0.5) * 2.0 * uFxOrganic * uFxRadius;","    float infl = 1.0 - smoothstep(uFxRadius * (1.0 - uFxFalloff), uFxRadius, wd);","    infl = infl * infl * (3.0 - 2.0 * infl);","    if (infl <= 0.0) return uv;","    float nt = uFxTime * uFxNormSpeed;","    vec2 wrp;","    if (uFxUseNormal > 0.5) {","        vec2 nmuv = vec2(uv.x * uFxNormalAspect, uv.y) * uFxNormScale + vec2(nt * 0.10, -nt * 0.13);","        wrp = texture2D(uFxNormal, nmuv).xy * 2.0 - 1.0;","    } else {","        vec2 np = uv * uFxNormScale + vec2(nt * 0.10, -nt * 0.13);","        float e = 0.004;","        wrp = vec2(fbm(np + vec2(e, 0.0)) - fbm(np - vec2(e, 0.0)),","                   fbm(np + vec2(0.0, e)) - fbm(np - vec2(0.0, e)));","    }","    vec2 dsp = wrp * uFxDisplace;","    dsp.x /= uFxAspect;","    return uv + dsp * infl * uFxAmt;","}","void main(void) {","    vec2 nuv = vUv;","    vec2 wuv = feedWarp(nuv);","    vec2 guv = wuv + uMapPan;","    vec2 p = vec2(guv.x * uAspect, guv.y) * uDensity;","    float col   = floor(p.x + 0.5);","    float vMaj  = step(mod(col, uAvenueEvery), 0.5);","    float jx    = (hash(vec2(col, 7.0)) - 0.5) * uJitter * mix(1.0, 0.2, vMaj);","    float lineX = col + jx;","    float vW    = uLineW * mix(1.0, uAvenueWidth, vMaj);","    float dvc   = clamp(abs(p.x - lineX) / vW, 0.0, 1.0);","    float dvh   = clamp(abs(p.x - lineX) / (vW * uHaloScale), 0.0, 1.0);","    float vCore = pow(1.0 - dvc, 4.0);","    float vSeg  = mix(segOn(col + 0.3, p.y), 1.0, vMaj);","    float vGlow = (vCore + (1.0 - dvh) * 0.35) * vSeg;","    float vB    = mix(1.0, uAvenueBright, vMaj);","    float row   = floor(p.y + 0.5);","    float hMaj  = step(mod(row, uAvenueEvery), 0.5);","    float jy    = (hash(vec2(row, 17.0)) - 0.5) * uJitter * mix(1.0, 0.2, hMaj);","    float lineY = row + jy;","    float hW    = uLineW * mix(1.0, uAvenueWidth, hMaj);","    float dhc   = clamp(abs(p.y - lineY) / hW, 0.0, 1.0);","    float dhh   = clamp(abs(p.y - lineY) / (hW * uHaloScale), 0.0, 1.0);","    float hCore = pow(1.0 - dhc, 4.0);","    float hSeg  = mix(segOn(row + 0.9, p.x), 1.0, hMaj);","    float hGlow = (hCore + (1.0 - dhh) * 0.35) * hSeg;","    float hB    = mix(1.0, uAvenueBright, hMaj);","    float vS = vGlow * vB;","    float hS = hGlow * hB;","    float streetGlow = vS + hS;","    float core = max(vCore * vSeg, hCore * hSeg);","    vec2  node   = vec2(lineX, lineY);","    float ndN    = clamp(length(p - node) / uNodeSize, 0.0, 1.0);","    float nodeGlow = pow(1.0 - ndN, 3.0);","    float hasNode  = step(1.0 - uNodeDensity, hash(vec2(col, row) + 0.5));","    float twinkle  = 0.75 + 0.25 * sin(uTime * 5.0 + (col + row) * 1.7);","    nodeGlow *= hasNode * vSeg * hSeg * twinkle;","    float diag = abs(fract((p.x + p.y) * 0.5) - 0.5);","    float sec  = 1.0 - smoothstep(uLineW * 1.2, uLineW * 1.2 + 0.05, diag);","    sec *= step(0.62, hash(floor(p) + vec2(31.0, 17.0)));","    float along = (vS >= hS) ? p.y : p.x;","    float g     = 0.5 + 0.5 * sin(along * 1.5 - uTime * uColorSpeed);","    vec3  warm  = mix(uGlowA, uGlowB, g);","    vec3  lineCol = mix(warm, uCore, core);","    float heart = 0.7 + 0.3 * sin(along * 4.0 - uTime * uColorSpeed * 2.0);","    float cov      = fbm(p * uCoverScale + vec2(31.7, 12.4));","    float coverage = smoothstep(uCoverThresh, uCoverThresh + 0.34, cov);","    coverage *= smoothstep(0.0, uEdgeFeather, nuv.x) * smoothstep(1.0, 1.0 - uEdgeFeather, nuv.x);","    coverage *= smoothstep(0.0, uEdgeFeather, nuv.y) * smoothstep(1.0, 1.0 - uEdgeFeather, nuv.y);","    vec2  dv = wuv - feedWarp(uCenter); dv.x *= uAspect;","    float dist = length(dv);","    vec2  ndir  = (dist > 1e-4) ? dv / dist : vec2(0.0);","    float bn    = fbm(ndir * uBoundLobes + vec2(3.3, 7.7));","    float bound = uBoundRadius * (1.0 + uBoundJitter * (bn * 2.0 - 1.0));","    float shape = 1.0 - smoothstep(bound - uBoundSoft, bound, dist);","    coverage *= shape;","    float fn   = fbm(guv * uFrontScale * 3.0 + vec2(5.2, 9.1));","    float dEff = dist + (fn - 0.5) * 2.0 * uFrontJitter;","    float xr    = clamp(1.0 - dEff / uMaxR, 0.0, 1.0);","    float tPass = uDur * (1.0 - pow(xr, 1.0 / uEaseK));","    float env = 0.0; float envN = 0.0; float ring = 0.0; float flash = 0.0;","    for (int i = 0; i < MAX_PULSES; i++) {","        float pt = uPulseTimes[i];","        if (pt < 0.0) continue;","        float s   = clamp(pt / uDur, 0.0, 1.0);","        float R   = uMaxR * (1.0 - pow(1.0 - s, uEaseK));","        float spd = pow(1.0 - s, max(uEaseK - 1.0, 1e-3));","        float db     = R - dEff;","        float ignite = smoothstep(0.0, uFrontSoft, db);","        float te     = max(pt - tPass, 0.0);","        float e      = ignite * exp(-te / uTrail);","        env  = max(env,  e);","        envN = max(envN, ignite * smoothstep(0.0, uAttack * 1.6, te) * exp(-te / uTrail));","        ring = max(ring, exp(-(db * db) / (uCrestW * uCrestW)) * spd);","        flash = max(flash, exp(-(dist * dist) / (uImpactR * uImpactR)) * exp(-pt / uImpactT));","    }","    vec3 c = vec3(0.0);","    c += lineCol * streetGlow * heart * uBrightness * env;","    c += lineCol * streetGlow * ring * uEdgeBoost;","    c += uNodeColor * nodeGlow * uNodeBright * envN;","    c += uNodeColor * sec * uSecondary * ring;","    c *= coverage * uMaster;","    c += (uCore * 0.30 + lineCol * streetGlow) * flash * uImpact * shape * uMaster;","    float m = max(max(c.r, c.g), c.b);","    if (m < 0.002) discard;","    gl_FragColor = vec4(c, 1.0);","}"].join("\n"),InfraGrid.prototype.initialize=function() {
  if(this.entity.render&&0!==this.entity.render.meshInstances.length) {
    this._time=0,this._lifetime=1,this._pulseTimes=new Float32Array(6);
    for(var e=0;e<this._pulseTimes.length;e++)this._pulseTimes[e]=-1;
    this._next=0,this._looping=!1,this._spawnTimer=0,this._armed=!0,this._centerUV=[this.centerU,this.centerV],this._mapPan=[0,0],this._feed=null,this._cam=null,this._invW=new pc.Mat4,this._local=new pc.Vec3,this._camLocal=new pc.Vec3,this._wscale=new pc.Vec3,this.material=new pc.ShaderMaterial( {
      uniqueName:"InfraGridShader",attributes: {
        aPosition:pc.SEMANTIC_POSITION,aUv0:pc.SEMANTIC_TEXCOORD0
      },vertexGLSL:InfraGrid.VS,fragmentGLSL:InfraGrid.FS
    }),this.material.blendType=pc.BLEND_ADDITIVE,this.material.depthWrite=!1,this.material.depthTest=!0,this.material.cull=pc.CULLFACE_NONE,this.material.update(),this._pushParams(),this.material.setParameter("uAspect",this._aspect()),this.material.setParameter("uTime",0),this.material.setParameter("uPulseTimes[0]",this._pulseTimes),this.material.setParameter("uCenter",this._readCenter()),this.material.setParameter("uMapPan",this._mapPan),this._neutralNormal=new pc.Texture(this.app.graphicsDevice, {
      width:1,height:1,format:pc.PIXELFORMAT_R8_G8_B8_A8,mipmaps:!1
    });
    var t=this._neutralNormal.lock();
    t[0]=128,t[1]=128,t[2]=255,t[3]=255,this._neutralNormal.unlock(),this.material.setParameter("uFxOn",0),this.material.setParameter("uFxAmt",1),this.material.setParameter("uFxTime",0),this.material.setParameter("uFxAspect",1),this.material.setParameter("uFxLensOn",0),this.material.setParameter("uFxMouse",[.5,.5]),this.material.setParameter("uFxRadius",.18),this.material.setParameter("uFxFalloff",.6),this.material.setParameter("uFxOrganic",.5),this.material.setParameter("uFxNoiseScale",4),this.material.setParameter("uFxDisplace",.025),this.material.setParameter("uFxNormScale",7),this.material.setParameter("uFxNormSpeed",.5),this.material.setParameter("uFxNormal",this._neutralNormal),this.material.setParameter("uFxUseNormal",0),this.material.setParameter("uFxNormalAspect",1);
    var a=this.entity.render.meshInstances;
    this._original=[];
    for(var i=0;i<a.length;i++)this._original.push(a[i].material),a[i].material=this.material;
    this.triggerEvent&&window.EventBus&&(this._onTrigger=this.trigger.bind(this),EventBus.on(this.triggerEvent,this._onTrigger)),window.EventBus&&(this._onScroll=function(e) {
      if(!window.__sceneWarmup) {
        var t=this.triggerProgress-.001;this._armed&&e>=t?(this._armed=!1,this.trigger()):!this._armed&&e<t-.005&&(this._armed=!0,this._looping=!1)
      }
    }
    .bind(this),EventBus.on("scroll:progress",this._onScroll)),this.on("attr",this._pushParams,this),this.on("destroy",this._restore,this)
  }
  else console.warn("[infraGrid] No render component / mesh instances on entity.")
},InfraGrid.prototype.update=function(e) {
  if(this.material) {
    this._time+=e,this.material.setParameter("uTime",this._time),this.material.setParameter("uAspect",this._aspect()),this.material.setParameter("uCenter",this._readCenter()),this._updateMapPan(),this._syncFeedFx();
    for(var t=0;t<this._pulseTimes.length;t++)this._pulseTimes[t]<0||(this._pulseTimes[t]+=e,this._pulseTimes[t]>this._lifetime&&(this._pulseTimes[t]=-1));
    this._looping&&(this._spawnTimer-=e,this._spawnTimer<=0&&(this._spawn(),this._spawnTimer=Math.max(this.loopInterval,.15))),this.material.setParameter("uPulseTimes[0]",this._pulseTimes)
  }
},InfraGrid.prototype._spawn=function() {
  this._recomputeLifetime(),this._pulseTimes[this._next]=0,this._next=(this._next+1)%this._pulseTimes.length
},InfraGrid.prototype.trigger=function() {
  this._spawn(),this.loop&&(this._looping=!0,this._spawnTimer=Math.max(this.loopInterval,.15)),this.debug&&(this._readCenter(),console.log("[infraGrid] pulse centre UV =",this._centerUV[0].toFixed(3),this._centerUV[1].toFixed(3),"(raw",this._rawU.toFixed(3),this._rawV.toFixed(3)+")","| aspect",this._aspect().toFixed(3),"| surface axes",this._axU+"/"+this._axV,"| local",this._local.x.toFixed(2),this._local.y.toFixed(2),this._local.z.toFixed(2)))
},InfraGrid.prototype.stop=function() {
  this._looping=!1;
  for(var e=0;e<this._pulseTimes.length;e++)this._pulseTimes[e]=-1;
  this.material&&this.material.setParameter("uPulseTimes[0]",this._pulseTimes)
},InfraGrid.prototype._maxReach=function() {
  return this.boundRadius*(1+this.boundJitter)+this.frontJitter
},InfraGrid.prototype._travelTime=function() {
  return Math.max(this.easeOut,1)*this._maxReach()/Math.max(this.pulseSpeed,.001)
},InfraGrid.prototype._recomputeLifetime=function() {
  this._lifetime=this._travelTime()+this.attack+6*this.trail
},InfraGrid.prototype._surfAxes=function() {
  if(!this._axU) {
    var e=this.entity.render.meshInstances[0].mesh.aabb.halfExtents;
    e.y<=e.x&&e.y<=e.z?(this._axU="x",this._axV="z",this._axN="y"):e.z<=e.x&&e.z<=e.y?(this._axU="x",this._axV="y",this._axN="z"):(this._axU="z",this._axV="y",this._axN="x"),this._hU=Math.max(e[this._axU],1e-6),this._hV=Math.max(e[this._axV],1e-6)
  }
},InfraGrid.prototype._aspect=function() {
  if(this.mapAspect>0)return this.mapAspect;
  this._surfAxes(),this.entity.getWorldTransform().getScale(this._wscale);
  var e=Math.abs(this._wscale[this._axU])*this._hU,t=Math.abs(this._wscale[this._axV])*this._hV,a=e/Math.max(t,1e-6);
  return a>0?a:1
},InfraGrid.prototype._readCenter=function() {
  if(!this.centerEntity)return this._rawU=this.centerU,this._rawV=this.centerV,this._centerUV[0]=this.centerU,this._centerUV[1]=this.centerV,this._centerUV;
  this._surfAxes(),this._invW.copy(this.entity.getWorldTransform()).invert(),this._invW.transformPoint(this._centerWorldPos(),this._local);
  var e=this.cameraEntity||this._cam||(this._cam=this._findCamera());
  if(e) {
    this._invW.transformPoint(e.getPosition(),this._camLocal);
    var t=this._local[this._axN]-this._camLocal[this._axN];
    if(Math.abs(t)>1e-6) {
      var a=-this._camLocal[this._axN]/t;
      a>0&&this._local.sub(this._camLocal).mulScalar(a).add(this._camLocal)
    }
  }
  var i=this._local[this._axU]/(2*this._hU)+.5,r=this._local[this._axV]/(2*this._hV)+.5;
  return this._rawU=i,this._rawV=r,this._centerUV[0]=i<0?0:i>1?1:i,this._centerUV[1]=r<0?0:r>1?1:r,this._centerUV
},InfraGrid.prototype._findCamera=function() {
  if(this.cameraEntity&&this.cameraEntity.camera)return this.cameraEntity;
  for(var e=this.app.root.findComponents("camera"),t=0;t<e.length;t++)if(e[t].enabled&&!e[t].renderTarget)return e[t].entity;
  return e.length?e[0].entity:null
},InfraGrid.prototype._centerWorldPos=function() {
  return this.centerEntity.getPosition()
},InfraGrid.prototype._updateMapPan=function() {
  this._feed||(this._feed=this._findFeed());
  var e=this._feed;
  if(!e)return this._mapPan[0]=0,this._mapPan[1]=0,void this.material.setParameter("uMapPan",this._mapPan);
  var t=this.invertMapPanX?-1:1,a=this.invertMapPanY?-1:1;
  this._mapPan[0]=(e.panX||0)*this.mapPanStrength*t,this._mapPan[1]=(e.panY||0)*this.mapPanStrength*a,this.material.setParameter("uMapPan",this._mapPan)
},InfraGrid.prototype._syncFeedFx=function() {
  var e=this.material,t=this._feed,a=!!(this.matchLens&&t&&t.material);
  if(e.setParameter("uFxOn",a?1:0),a) {
    var i=this.app.graphicsDevice;
    e.setParameter("uFxAmt",this.matchLensAmount),e.setParameter("uFxTime",t._time||this._time),e.setParameter("uFxAspect",i.width/Math.max(i.height,1)),e.setParameter("uFxLensOn",t.lensEnabled?1:0),e.setParameter("uFxMouse",[null!=t.lensU?t.lensU:.5,1-(null!=t.lensV?t.lensV:.5)]),e.setParameter("uFxRadius",t.lensRadius),e.setParameter("uFxFalloff",t.lensFalloff),e.setParameter("uFxOrganic",t.lensOrganic),e.setParameter("uFxNoiseScale",t.lensNoiseScale),e.setParameter("uFxDisplace",t.lensDisplace),e.setParameter("uFxNormScale",t.lensNormalScale),e.setParameter("uFxNormSpeed",t.lensNormalSpeed);
    var r=t.lensNormalMap&&t.lensNormalMap.resource&&t.lensNormalEnabled?t.lensNormalMap.resource:null;
    e.setParameter("uFxNormal",r||this._neutralNormal),e.setParameter("uFxUseNormal",r?1:0);
    var s=t.getTextureSize&&t.getTextureSize(),o=s&&s.height?s.width/s.height:1,n=r&&r.height?r.width/r.height:o;
    e.setParameter("uFxNormalAspect",o/n)
  }
},InfraGrid.prototype._findFeed=function() {
  if(this.mapEntity&&this.mapEntity.script&&this.mapEntity.script.satelliteFeed)return this.mapEntity.script.satelliteFeed;
  if(this.mapEntity)return null;
  for(var e=this.app.root.findComponents("script"),t=0;t<e.length;t++)if(e[t].satelliteFeed)return e[t].satelliteFeed;
  return null
},InfraGrid.prototype._pushParams=function() {
  if(this.material) {
    var e=this.material;
    e.setParameter("uDensity",this.density),e.setParameter("uJitter",this.jitter),e.setParameter("uLineW",this.lineWidth),e.setParameter("uHaloScale",this.haloScale),e.setParameter("uBreakFreq",this.breakFreq),e.setParameter("uBreakAmount",this.breakAmount),e.setParameter("uAvenueEvery",Math.max(2,Math.round(this.avenueEvery))),e.setParameter("uAvenueWidth",this.avenueWidth),e.setParameter("uAvenueBright",this.avenueBright),e.setParameter("uNodeSize",this.nodeSize),e.setParameter("uNodeDensity",this.nodeDensity),e.setParameter("uSecondary",this.secondary),e.setParameter("uCoverScale",this.coverScale),e.setParameter("uCoverThresh",this.coverThreshold),e.setParameter("uEdgeFeather",this.edgeFeather),e.setParameter("uBoundRadius",this.boundRadius),e.setParameter("uBoundJitter",this.boundJitter),e.setParameter("uBoundLobes",this.boundLobes),e.setParameter("uBoundSoft",this.boundSoft),e.setParameter("uMaxR",this._maxReach()),e.setParameter("uDur",this._travelTime()),e.setParameter("uEaseK",Math.max(this.easeOut,1)),e.setParameter("uFrontJitter",this.frontJitter),e.setParameter("uFrontScale",this.frontScale),e.setParameter("uFrontSoft",this.frontSoftness),e.setParameter("uAttack",this.attack),e.setParameter("uTrail",this.trail),e.setParameter("uCrestW",this.crestWidth),e.setParameter("uEdgeBoost",this.edgeBoost),e.setParameter("uImpact",this.impactStrength),e.setParameter("uImpactR",this.impactRadius),e.setParameter("uImpactT",this.impactTime),e.setParameter("uCore",[this.coreColor.r,this.coreColor.g,this.coreColor.b]),e.setParameter("uGlowA",[this.glowColorA.r,this.glowColorA.g,this.glowColorA.b]),e.setParameter("uGlowB",[this.glowColorB.r,this.glowColorB.g,this.glowColorB.b]),e.setParameter("uNodeColor",[this.nodeColor.r,this.nodeColor.g,this.nodeColor.b]),e.setParameter("uColorSpeed",this.colorSpeed),e.setParameter("uBrightness",this.brightness),e.setParameter("uNodeBright",this.nodeBright),e.setParameter("uMaster",this.master)
  }
},InfraGrid.prototype._restore=function() {
  if(this._onTrigger&&this.triggerEvent&&window.EventBus&&EventBus.off(this.triggerEvent,this._onTrigger),this._onScroll&&window.EventBus&&EventBus.off("scroll:progress",this._onScroll),this._original&&this.entity.render)for(var e=this.entity.render.meshInstances,t=0;t<e.length&&t<this._original.length;t++)e[t].material=this._original[t];
  this._neutralNormal&&(this._neutralNormal.destroy(),this._neutralNormal=null),this.material&&this.material.destroy(),this.material=null
};
