class CubesTransitionEffect extends pc.PostEffect {
  constructor(e) {
    super(e),this.progress=0,this.direction=0,this.slope=.2,this.parallax=.4,this.displace=.025,this.ca=12,this.noiseScale=1,this.scrollTex=null,this.blueTex=null,this._blueOff=new Float32Array(2);
    var t=["precision highp float;","","uniform sampler2D uColorBuffer;","uniform sampler2D uScroll;","uniform sampler2D uBlue;","uniform vec2  uResolution;","uniform vec2  uBlueInvSize;","uniform vec2  uBlueOffset;","uniform float uProgress;","uniform float uNoiseScale;","uniform float uDir;","uniform float uSlope;","uniform float uParallax;","uniform float uDisplace;","uniform float uCA;","","varying vec2 vUv0;","","float efit(float x, float a1, float a2, float b1, float b2) { return b1 + ((x - a1) * (b2 - b1)) / (a2 - a1); }","float fit(float x, float a1, float a2, float b1, float b2) { return clamp(efit(x, a1, a2, b1, b2), min(b1, b2), max(b1, b2)); }","float _linstep(float begin, float end, float t) { return clamp((t - begin) / (end - begin), 0.0, 1.0); }","float falloff(float _input, float start, float end, float margin, float progress) {","    float m = margin * sign(end - start);","    float p = mix(start - m, end, progress);","    return _linstep(p + m, p, _input);","}","float cubicIn(float t) { return t * t * t; }","","float ca_linterp(float t) { return clamp(1.0 - abs(2.0 * t - 1.0), 0.0, 1.0); }","float ca_remap(float t, float a, float b) { return clamp((t - a) / (b - a), 0.0, 1.0); }","vec2 ca_barrelDistortion(vec2 coord, float amt) {","    vec2 cc = coord - 0.5;","    return coord + cc * dot(cc, cc) * amt;","}","vec4 ca_spectrum_offset(float t) {","    float lo = step(t, 0.5);","    float hi = 1.0 - lo;","    float w = ca_linterp(ca_remap(t, 1.0 / 6.0, 5.0 / 6.0));","    vec4 ret = vec4(lo, 1.0, hi, 1.0) * vec4(1.0 - w, w, 1.0 - w, 1.0);","    return pow(ret, vec4(1.0 / 2.2));","}","const int CA_ITERATIONS = 5;","vec4 chromatic_aberration(sampler2D tex, vec2 uv, float maxdistort, float bendAmount) {","    vec4 sumcol = vec4(0.0);","    vec4 sumw = vec4(0.0);","    for (int i = 0; i < CA_ITERATIONS; ++i) {","        float t = float(i) / float(CA_ITERATIONS);","        vec4 w = ca_spectrum_offset(t);","        sumw += w;","        sumcol += w * texture2D(tex, ca_barrelDistortion(uv, bendAmount * maxdistort * t));","    }","    return sumcol / sumw;","}","","void main(void) {","    float aspect = uResolution.x / uResolution.y;","    vec2 uvTex = (vUv0 - 0.5) * uNoiseScale;","    uvTex.x *= aspect;","    uvTex += 0.5;","    vec3 scrollTex = texture2D(uScroll, uvTex).rgb;","","    float slopeDisp = (scrollTex.b * 2.0 - 1.0) * 0.4;","    float slope = -uSlope * aspect;","    float coord;","    vec2  pdir;","    float inclination;","    if (uDir < 1.5) {","        coord = uDir < 0.5 ? vUv0.y : 1.0 - vUv0.y;","        pdir  = vec2(0.0, uDir < 0.5 ? 1.0 : -1.0);","        inclination = mix(1.0 - vUv0.x + slopeDisp, vUv0.x + slopeDisp, step(slope, 0.0));","    } else if (uDir < 3.5) {","        coord = uDir < 2.5 ? vUv0.x : 1.0 - vUv0.x;","        pdir  = vec2(uDir < 2.5 ? 1.0 : -1.0, 0.0);","        inclination = mix(1.0 - vUv0.y + slopeDisp, vUv0.y + slopeDisp, step(slope, 0.0));","    } else {","        vec2 rp = (vUv0 - 0.5) * vec2(aspect, 1.0);","        float rn = length(rp) / (0.5 * length(vec2(aspect, 1.0)));","        coord = uDir < 4.5 ? rn : 1.0 - rn;","        pdir  = (vUv0 - 0.5) * 2.0 * (uDir < 4.5 ? 1.0 : -1.0);","        inclination = 0.5 + slopeDisp;","    }","    float incProgress = fit(uProgress, 0.0, 1.0, 0.0, 1.0 + abs(slope));","    float front = coord + inclination * abs(slope);","","    float cutDiagonalBlur = falloff(front, 0.0, 1.0, 2.0, incProgress);","    float cutDiagonalDisplacement = falloff(front, 0.0, 1.0, 0.9, incProgress);","    float cutDisp = falloff(scrollTex.g, 0.0, 1.0, 1.0, cutDiagonalDisplacement);","    float cutDiagonal = falloff(front, 0.0, 1.0, 0.2, incProgress);","    float cut = falloff(scrollTex.r, 0.0, 1.0, 2.0, cutDiagonal);","","    vec4 noise = texture2D(uBlue, gl_FragCoord.xy * uBlueInvSize + uBlueOffset);","    float modulator = uCA * smoothstep(1.0, 0.7, abs(vUv0.x * 2.0 - 1.0)) * smoothstep(1.0, 0.7, abs(vUv0.y * 2.0 - 1.0));","","    vec3 scene1 = vec3(0.0);","    vec3 scene2 = vec3(0.0);","    if (cut < 1.0) {","        vec2 uv1 = vUv0 - pdir * (uParallax * cubicIn(uProgress) + uDisplace * cutDisp);","        scene1 = chromatic_aberration(uColorBuffer, uv1, modulator, cutDiagonalBlur * noise.r).rgb;","    }","    if (cut > 0.0) {","        vec2 uv2 = vUv0 + pdir * (uParallax * cubicIn(1.0 - uProgress) + uDisplace * (1.0 - cutDisp));","        scene2 = chromatic_aberration(uColorBuffer, uv2, modulator, (1.0 - cutDiagonalBlur) * noise.g).rgb;","    }","    vec3 color = clamp(mix(scene1, scene2, cut), vec3(0.0), vec3(1.0));","    gl_FragColor = vec4(color, 1.0);","}"].join("\n");
    this.shader=pc.createShaderFromCode(e,pc.PostEffect.quadVertexShader,t,"CubesTransitionShader")
  }
  render(e,t,s) {
    var i=this.device,o=i.scope;
    this._blueOff[0]=Math.random(),this._blueOff[1]=Math.random(),o.resolve("uColorBuffer").setValue(e.colorBuffer),o.resolve("uScroll").setValue(this.scrollTex),o.resolve("uBlue").setValue(this.blueTex),o.resolve("uResolution").setValue([e.width,e.height]),o.resolve("uBlueInvSize").setValue([1/this.blueTex.width,1/this.blueTex.height]),o.resolve("uBlueOffset").setValue(this._blueOff),o.resolve("uProgress").setValue(this.progress),o.resolve("uNoiseScale").setValue(this.noiseScale),o.resolve("uDir").setValue(this.direction),o.resolve("uSlope").setValue(this.slope),o.resolve("uParallax").setValue(this.parallax),o.resolve("uDisplace").setValue(this.displace),o.resolve("uCA").setValue(this.ca),pc.drawFullscreenQuad(i,t,this.vertexBuffer,this.shader,s)
  }
}
var Plexus=pc.createScript("plexus");

Plexus.attributes.add("pointCount", {
  type:"number",default:80,min:4,max:400,precision:0,title:"Point Count",description:"Number of drifting points in the cloud."
}),Plexus.attributes.add("radiusSmall", {
  type:"number",default:1.2,min:.05,title:"Radius · Small",description:"Cloud radius while the satellite is at its in-view pose, before the scroll expansion (world units)."
}),Plexus.attributes.add("radiusBig", {
  type:"number",default:2.5,min:.1,title:"Radius · Big",description:"Cloud radius after the scroll expansion (world units). The scatter & line pairing are built at this size."
}),Plexus.attributes.add("fitTarget", {
  type:"entity",title:"Fit To (satellite)",description:"Drop the satellite here: the cloud centers on its mesh bounds — tracked LIVE every frame, so the web follows it — and its satelliteMover drives the Arrival Fade. Radii stay the manual values above."
}),Plexus.attributes.add("shellThickness", {
  type:"number",default:1,min:0,max:1,title:"Shell Thickness",description:"0 = points sit ON the sphere surface (a web around an object), 1 = solid ball."
}),Plexus.attributes.add("connectionDistance", {
  type:"number",default:.9,min:.05,title:"Connection Distance",description:"Rest-space distance under which two points get a candidate line."
}),Plexus.attributes.add("maxLinks", {
  type:"number",default:3,min:1,max:8,precision:0,title:"Max Links / Point",description:"Cap on lines per point, nearest first. Keeps the web airy."
}),Plexus.attributes.add("showNodes", {
  type:"boolean",default:!0,title:"Show Nodes",description:'Draw a small cross (the hudText "+") at each point.'
}),Plexus.attributes.add("seed", {
  type:"number",default:1,min:1,max:9999,precision:0,title:"Layout Seed",description:"Deterministic scatter — change to reshuffle the cloud."
}),Plexus.attributes.add("driftAmount", {
  type:"number",default:.25,min:0,max:5,title:"Drift Amount",description:"How far each point wanders from its rest position (world units)."
}),Plexus.attributes.add("driftSpeed", {
  type:"number",default:.6,min:0,max:5,title:"Drift Speed",description:"How fast the points wander. 0 = frozen web."
}),Plexus.attributes.add("linkFadeRange", {
  type:"number",default:.35,min:.05,max:1,title:"Link Fade Range",description:"Softness of the connect/disconnect: lines are fully on below Connection Distance × (1 − range) and gone above × (1 + range)."
}),Plexus.attributes.add("color", {
  type:"rgb",default:[1,1,1],title:"Colour"
}),Plexus.attributes.add("lineWidth", {
  type:"number",default:.012,min:1e-4,max:.5,precision:4,title:"Line Width",description:"Thickness of each line (world units)."
}),Plexus.attributes.add("lineBrightness", {
  type:"number",default:1,min:0,max:8,title:"Line Brightness"
}),Plexus.attributes.add("nodeSize", {
  type:"number",default:.035,min:.001,max:1,precision:4,title:"Node Size",description:"Full span of the cross icon at each point (world units)."
}),Plexus.attributes.add("nodeThickness", {
  type:"number",default:.08,min:.01,max:.5,precision:3,title:"Cross Thickness",description:"Arm thickness as a fraction of the cross size. 0.08 ≈ the hairline hudText cross."
}),Plexus.attributes.add("nodeBrightness", {
  type:"number",default:1.6,min:0,max:8,title:"Node Brightness"
}),Plexus.attributes.add("revealProgress", {
  type:"number",default:1,min:0,max:1,precision:3,title:"Reveal Progress",description:"0 = hidden, 1 = fully shown. Sweeps the web in along Reveal Direction — tween this from GSAP for the hover/appear animation."
}),Plexus.attributes.add("revealDirection", {
  type:"vec3",default:[0,1,0],title:"Reveal Direction",description:"Local-space direction the reveal sweeps along (bottom→top by default)."
}),Plexus.attributes.add("revealMargin", {
  type:"number",default:.3,min:.01,max:1,title:"Reveal Margin",description:"Softness of the reveal edge (same margin semantics as the source falloffsmooth)."
}),Plexus.attributes.add("arrivalFade", {
  type:"boolean",default:!0,title:"Fade In With Satellite",description:"Fade the web in as the satellite flies from its off-screen pose to its in-view pose. Read live from the satelliteMover on (or above) the Fit To entity — NOT from scroll progress, so it works while the intro gate still pins progress at 0, and resets on REPLAY."
}),Plexus.attributes.add("expandStart", {
  type:"number",default:.02,min:0,max:1,precision:4,title:"Expand Start (small before this)",description:"Global scroll progress where the small → big growth begins (same 0..1 space as shaderFade)."
}),Plexus.attributes.add("expandEnd", {
  type:"number",default:.07,min:0,max:1,precision:4,title:"Expand End (big after this)"
}),Plexus.attributes.add("mouseInteraction", {
  type:"boolean",default:!0,title:"Mouse Push",description:"Let the cursor shove nearby points, re-knitting the web as it passes."
}),Plexus.attributes.add("mousePush", {
  type:"number",default:.35,min:0,max:5,title:"Push Strength",description:"How far the cursor displaces the points (world units)."
}),Plexus.attributes.add("mouseRadius", {
  type:"number",default:1.2,min:.1,max:200,title:"Push Radius",description:"How close the cursor ray must pass (world units) to affect a point."
}),Plexus.attributes.add("trailTime", {
  type:"number",default:.9,min:.05,max:4,precision:2,title:"Wake Duration (s)",description:"How long the cursor's wake lingers after it has moved on. Longer = the web keeps drifting after the cursor leaves; short = snappy."
}),Plexus.attributes.add("trailSpacing", {
  type:"number",default:.08,min:0,max:1,precision:3,title:"Wake Sample Spacing",description:"Minimum cursor travel (world units) before a new sample is recorded. Larger = a coarser, longer wake. 0 = record every frame."
}),Plexus.attributes.add("trailFadeIn", {
  type:"number",default:.15,min:0,max:1,precision:2,title:"Wake Fade-In (s)",description:'Each wake sample ramps up to full strength over this many seconds — cures the visible "pop" when the cursor moves slowly. Too high feels laggy.'
}),Plexus.attributes.add("pushAlong", {
  type:"number",default:1,min:0,max:2,precision:2,title:"Push: Along stroke",description:'Shoves points in the DIRECTION THE CURSOR IS TRAVELLING — the ingredient that kills the "circular blast" look. Keep it dominant.'
}),Plexus.attributes.add("pushSwirl", {
  type:"number",default:.4,min:0,max:2,precision:2,title:"Push: Swirl",description:"Sideways curl perpendicular to the stroke, so the wake rolls instead of shoving flatly."
}),Plexus.attributes.add("pushOut", {
  type:"number",default:.25,min:0,max:2,precision:2,title:"Push: Outward",description:"The old radial away-from-cursor push, kept as a garnish so points don't pile up on the cursor line. Keep it low."
}),Plexus.attributes.add("mouseSmoothing", {
  type:"number",default:.35,min:.01,max:1,title:"Cursor Smoothing",description:"Easing of the raw cursor before it is sampled into the wake. Lower = more lag/springiness."
}),Plexus.attributes.add("cameraEntity", {
  type:"entity",title:"Camera (optional)",description:"Camera used to project the cursor. Auto-detected if left empty."
}),Plexus.TRAIL_LEN=16,Plexus.COMMON=["#define TRAIL_LEN "+Plexus.TRAIL_LEN,"uniform float uTime;","uniform float uDriftSpeed;","uniform float uDriftAmount;","uniform float uRadius;","uniform vec3  uRevealDir;","uniform float uRevealMargin;","uniform float uRevealProgress;","uniform float uExpand;","uniform float uIntroFade;","uniform vec3  uCenter;","uniform vec3  uTrailOrigin[TRAIL_LEN];","uniform vec3  uTrailDir[TRAIL_LEN];","uniform vec3  uTrailVel[TRAIL_LEN];","uniform float uTrailAge[TRAIL_LEN];","uniform float uMousePush;","uniform float uMouseRadius;","uniform float uTrailRamp;","uniform float uPushAlong;","uniform float uPushSwirl;","uniform float uPushOut;","vec3 trailForce(vec3 p) {","    vec3 force = vec3(0.0);","    for (int i = 0; i < TRAIL_LEN; i++) {","        float age = uTrailAge[i];","        if (age >= 1.0) continue;","        vec3  o    = uTrailOrigin[i];","        vec3  d    = uTrailDir[i];","        vec3  toP  = p - o;","        vec3  clos = o + d * dot(toP, d);","        vec3  away = p - clos;","        float dist = length(away);","        float infl = exp(-(dist * dist) / (uMouseRadius * uMouseRadius));","        if (infl < 0.001) continue;","        float w = 1.0 - age;","        w = w * w;","        w *= smoothstep(0.0, uTrailRamp, age);","        vec3 along = uTrailVel[i];","        vec3 swirl = cross(along, d);","        float sl = length(swirl);","        swirl = sl > 1e-4 ? swirl / sl : vec3(0.0);","        vec3 outward = dist > 1e-4 ? away / dist : vec3(0.0, 1.0, 0.0);","        vec3 dir = along * uPushAlong + swirl * uPushSwirl + outward * uPushOut;","        float dl = length(dir);","        if (dl < 1e-4) continue;","        force += (dir / dl) * (infl * w);","    }","    return force * uMousePush;","}","vec3 plexusPos(vec3 rest, float pointSeed) {","    float t = uTime * uDriftSpeed + pointSeed * 39.77;","    vec3 p = uCenter + (rest + uDriftAmount * vec3(","        sin(t * 0.90 + rest.y * 2.1) + 0.5 * sin(t * 1.70 + rest.z * 3.7),","        sin(t * 1.10 + rest.z * 1.9) + 0.5 * sin(t * 1.30 + rest.x * 3.1),","        sin(t * 0.80 + rest.x * 2.3) + 0.5 * sin(t * 1.90 + rest.y * 2.9)) / 1.5) * uExpand;","    if (uMousePush > 0.0) p += trailForce(p);","    return p;","}","float falloffsmooth(float _input, float start, float end, float margin, float progress) {","    float m = margin * sign(end - start);","    float p = mix(start - m, end, progress);","    return smoothstep(p + m, p, _input);","}","float revealAlpha(vec3 rest) {","    float h = clamp(dot(rest, uRevealDir) / max(uRadius, 1e-4) * 0.5 + 0.5, 0.0, 1.0);","    return falloffsmooth(h, 0.0, 1.0, uRevealMargin, clamp(uRevealProgress, 0.0, 1.0));","}"].join("\n"),Plexus.LINE_VS=[Plexus.COMMON,"attribute vec3 aRestA;","attribute vec3 aRestB;","attribute vec2 aCorner;","attribute vec2 aSeeds;","uniform mat4 matrix_model;","uniform mat4 matrix_viewProjection;","uniform vec3 view_position;","uniform float uLineWidth;","uniform float uConnDist;","uniform float uLinkFadeRange;","varying float vSide;","varying float vAlpha;","void main(void) {","    vec3 A = plexusPos(aRestA, aSeeds.x);","    vec3 B = plexusPos(aRestB, aSeeds.y);","    float d = distance(A, B) / max(uExpand, 0.001);","    float connect = 1.0 - smoothstep(uConnDist * (1.0 - uLinkFadeRange),","                                     uConnDist * (1.0 + uLinkFadeRange), d);","    vec3 p  = mix(A, B, aCorner.x);","    vec4 wp = matrix_model * vec4(p, 1.0);","    vec3 wA = (matrix_model * vec4(A, 1.0)).xyz;","    vec3 wB = (matrix_model * vec4(B, 1.0)).xyz;","    vec3 tangent = normalize(wB - wA);","    vec3 viewDir = normalize(view_position - wp.xyz);","    vec3 sideDir = normalize(cross(tangent, viewDir));","    vec3 finalW  = wp.xyz + sideDir * (uLineWidth * 0.5) * aCorner.y;","    gl_Position = matrix_viewProjection * vec4(finalW, 1.0);","    vSide  = aCorner.y;","    vAlpha = connect * min(revealAlpha(aRestA), revealAlpha(aRestB)) * uIntroFade;","}"].join("\n"),Plexus.LINE_FS=["precision highp float;","uniform vec3  uColor;","uniform float uLineBrightness;","uniform float uOpacity;","varying float vSide;","varying float vAlpha;","void main(void) {","    float d = abs(vSide);","    float stroke = pow(1.0 - d, 2.0);","    float a = stroke * vAlpha * uOpacity;","    gl_FragColor = vec4(uColor * a * uLineBrightness, a);","}"].join("\n"),Plexus.NODE_VS=[Plexus.COMMON,"attribute vec3 aRest;","attribute vec2 aCorner;","attribute vec2 aSeed;","uniform mat4 matrix_model;","uniform mat4 matrix_view;","uniform mat4 matrix_viewProjection;","uniform float uNodeSize;","varying vec2  vCorner;","varying float vSeed;","varying float vAlpha;","void main(void) {","    vec3 p  = plexusPos(aRest, aSeed.x);","    vec4 wp = matrix_model * vec4(p, 1.0);","    vec3 right = vec3(matrix_view[0][0], matrix_view[1][0], matrix_view[2][0]);","    vec3 up    = vec3(matrix_view[0][1], matrix_view[1][1], matrix_view[2][1]);","    vec3 finalW = wp.xyz + (right * aCorner.x + up * aCorner.y) * (uNodeSize * 0.5);","    gl_Position = matrix_viewProjection * vec4(finalW, 1.0);","    vCorner = aCorner; vSeed = aSeed.x;","    vAlpha  = revealAlpha(aRest) * uIntroFade;","}"].join("\n"),Plexus.NODE_FS=["precision highp float;","uniform vec3  uColor;","uniform float uTime;","uniform float uNodeBrightness;","uniform float uNodeThickness;","uniform float uOpacity;","varying vec2  vCorner;","varying float vSeed;","varying float vAlpha;","void main(void) {","    vec2  c  = abs(vCorner);","    float t  = uNodeThickness;","    float barV = 1.0 - smoothstep(t, t * 2.0, c.x);","    float barH = 1.0 - smoothstep(t, t * 2.0, c.y);","    float plus = max(barV, barH);","    if (plus <= 0.003) discard;","    float twinkle = 0.8 + 0.2 * sin(uTime * 3.0 + vSeed * 40.0);","    float a = plus * twinkle * vAlpha * uOpacity;","    gl_FragColor = vec4(uColor * a * uNodeBrightness, a);","}"].join("\n"),Plexus.prototype.initialize=function() {
  this._time=0,this._active=!0,this._camera=null,this._hasMouse=!1,this._mouseReady=!1,this._mx=0,this._my=0,this._prevScreenX=0,this._prevScreenY=0,this._screenReady=!1,this._smOrigin=new pc.Vec3,this._smDir=new pc.Vec3(0,0,1),this._nearW=new pc.Vec3,this._farW=new pc.Vec3,this._oLocal=new pc.Vec3,this._fLocal=new pc.Vec3,this._invMat=new pc.Mat4;
  var e=Plexus.TRAIL_LEN;
  this._trailOrigin=new Float32Array(3*e),this._trailDir=new Float32Array(3*e),this._trailVel=new Float32Array(3*e),this._trailAge=new Float32Array(e),this._trailBorn=new Float32Array(e);
  for(var t=0;t<e;t++)this._trailAge[t]=1,this._trailBorn[t]=-1e9;
  this._trailHead=0,this._ref=new pc.Vec3,this._prevRef=new pc.Vec3,this._hasPrevRef=!1,this._vel=new pc.Vec3,this._fitMeshes=null,this._fitAabb=new pc.BoundingBox,this._fitInv=new pc.Mat4,this._centerL=new pc.Vec3,this._mover=null,this._moverWarned=!1,this._lastFade=-1,this.app.mouse&&(this._onMouseMove=function(e) {
    this._mx=e.x,this._my=e.y,this._hasMouse=!0
  }
  .bind(this),this.app.mouse.on(pc.EVENT_MOUSEMOVE,this._onMouseMove,this),this.on("destroy",(function() {
    this.app.mouse.off(pc.EVENT_MOUSEMOVE,this._onMouseMove,this)
  }),this)),this._lastScrollP=0,this._onScroll=this._applyGrow.bind(this),EventBus.on("scroll:progress",this._onScroll),this.on("destroy",(function() {
    EventBus.off("scroll:progress",this._onScroll)
  }),this),this._build();
  var i= {
    pointCount:1,radiusBig:1,shellThickness:1,connectionDistance:1,maxLinks:1,showNodes:1,seed:1,fitTarget:1,driftAmount:1,linkFadeRange:1
  };
  this.on("attr",(function(e) {
    i[e]?this._build():this._pushParams()
  }),this),this.on("disable",(function() {
    this._setVisible(!1)
  }),this),this.on("enable",(function() {
    this._setVisible(!0)
  }),this),this.on("destroy",this._teardown,this)
},Plexus.prototype._collectFitMeshes=function() {
  if(!this.fitTarget)return null;
  for(var e=this.fitTarget.findComponents("render").concat(this.fitTarget.findComponents("model")),t=[],i=0;i<e.length;i++) {
    var s=e[i].meshInstances;
    if(s)for(var a=0;a<s.length;a++)t.push(s[a])
  }
  return t.length?t:null
},Plexus.prototype._computeFitAabb=function() {
  if(!this._fitMeshes||!this._fitMeshes.length)return!1;
  this._fitAabb.copy(this._fitMeshes[0].aabb);
  for(var e=1;e<this._fitMeshes.length;e++)this._fitAabb.add(this._fitMeshes[e].aabb);
  return!0
},Plexus.prototype._updateFitCenter=function() {
  if(this._fitMeshes||(this._fitMeshes=this._collectFitMeshes()),this._computeFitAabb()) {
    this._fitInv.copy(this.entity.getWorldTransform()).invert(),this._fitInv.transformPoint(this._fitAabb.center,this._centerL);
    for(var e=[this._lineMat,this._nodeMat],t=0;t<e.length;t++)e[t]&&e[t].setParameter("uCenter",[this._centerL.x,this._centerL.y,this._centerL.z])
  }
},Plexus.prototype._findMover=function() {
  if(this._mover)return this._mover;
  for(var e=this.fitTarget;e;) {
    if(e.script&&e.script.satelliteMover) {
      this._mover=e.script.satelliteMover;
      break
    }
    e=e.parent
  }
  return this._mover||this._moverWarned||(console.warn("[plexus] Arrival Fade is on but no satelliteMover was found on/above the Fit To entity — showing the web at full opacity."),this._moverWarned=!0),this._mover
},Plexus.prototype._arrivalOf=function(e) {
  if("function"==typeof e.getArrival)return e.getArrival();
  if("idle"===e._state)return 0;
  if("entering"!==e._state)return 1;
  var t=e.entryScrollControl?pc.math.clamp((e._progress||0)/Math.max(1e-4,e.entryScrollRange),0,1):0,i=e._entry?e._entry.t:0;
  return pc.math.clamp(Math.max(i,e._intro||0,t),0,1)
},Plexus.prototype.update=function(e) {
  this._time+=e,this.fitTarget&&this._updateFitCenter();
  var t=1;
  if(this.arrivalFade) {
    var i=this._findMover();
    i&&(t=this._arrivalOf(i))
  }
  t!==this._lastFade&&(this._lastFade=t,this._lineMat&&this._lineMat.setParameter("uIntroFade",t),this._nodeMat&&this._nodeMat.setParameter("uIntroFade",t));
  var s=pc.math.clamp(this.revealProgress,0,1);
  this._lineMat&&(this._lineMat.setParameter("uTime",this._time),this._lineMat.setParameter("uRevealProgress",s)),this._nodeMat&&(this._nodeMat.setParameter("uTime",this._time),this._nodeMat.setParameter("uRevealProgress",s)),this._updateMouse(e)
},Plexus.prototype._updateMouse=function(e) {
  var t=0;
  if(this.mouseInteraction&&this._hasMouse) {
    this._camera&&this._camera.camera||(this._camera=this._findCamera());
    var i=this._camera&&this._camera.camera;
    if(i) {
      if(i.screenToWorld(this._mx,this._my,i.nearClip,this._nearW),i.screenToWorld(this._mx,this._my,i.farClip,this._farW),this._invMat.copy(this.entity.getWorldTransform()).invert(),this._invMat.transformPoint(this._nearW,this._oLocal),this._invMat.transformPoint(this._farW,this._fLocal),this._fLocal.sub(this._oLocal).normalize(),this._mouseReady) {
        var s=1-Math.pow(1-this.mouseSmoothing,60*e);
        this._smOrigin.lerp(this._smOrigin,this._oLocal,s),this._smDir.lerp(this._smDir,this._fLocal,s).normalize()
      }
      else this._smOrigin.copy(this._oLocal),this._smDir.copy(this._fLocal),this._mouseReady=!0;
      var a=this._mx-this._prevScreenX,r=this._my-this._prevScreenY,n=this._screenReady&&a*a+r*r<.25;
      this._prevScreenX=this._mx,this._prevScreenY=this._my,this._screenReady=!0,this._recordTrailSample(n),t=this.mousePush
    }
  }
  this._ageTrail(),this._applyMouseUniforms(t)
},Plexus.prototype._recordTrailSample=function(e) {
  var t=-this._smOrigin.dot(this._smDir);
  if(this._ref.copy(this._smDir).mulScalar(t).add(this._smOrigin),!this._hasPrevRef)return this._prevRef.copy(this._ref),void(this._hasPrevRef=!0);
  if(e)this._prevRef.copy(this._ref);
  else {
    this._vel.sub2(this._ref,this._prevRef);
    var i=this._vel.length();
    if(!(i<Math.max(this.trailSpacing,1e-5))) {
      this._vel.mulScalar(1/i);
      var s=this._trailHead;
      this._trailOrigin[3*s]=this._smOrigin.x,this._trailOrigin[3*s+1]=this._smOrigin.y,this._trailOrigin[3*s+2]=this._smOrigin.z,this._trailDir[3*s]=this._smDir.x,this._trailDir[3*s+1]=this._smDir.y,this._trailDir[3*s+2]=this._smDir.z,this._trailVel[3*s]=this._vel.x,this._trailVel[3*s+1]=this._vel.y,this._trailVel[3*s+2]=this._vel.z,this._trailBorn[s]=this._time,this._trailHead=(this._trailHead+1)%Plexus.TRAIL_LEN,this._prevRef.copy(this._ref)
    }
  }
},Plexus.prototype._ageTrail=function() {
  for(var e=Math.max(this.trailTime,.001),t=0;t<Plexus.TRAIL_LEN;t++) {
    var i=(this._time-this._trailBorn[t])/e;
    this._trailAge[t]=i<1?i:1
  }
},Plexus.prototype._applyGrow=function(e) {
  this._lastScrollP=e;
  var t=pc.math.clamp(this.radiusSmall/Math.max(this.radiusBig,1e-4),0,1),i=this.expandStart,s=this.expandEnd,a=s<=i?e>=s?1:0:pc.math.clamp((e-i)/(s-i),0,1);
  a=a*a*(3-2*a);
  var r=Math.max(pc.math.lerp(t,1,a),.001);
  this._lineMat&&this._lineMat.setParameter("uExpand",r),this._nodeMat&&this._nodeMat.setParameter("uExpand",r)
},Plexus.prototype._applyMouseUniforms=function(e) {
  for(var t=Math.min(Math.max(this.trailFadeIn/Math.max(this.trailTime,.001),1e-4),1),i=[this._lineMat,this._nodeMat],s=0;s<i.length;s++) {
    var a=i[s];
    a&&(a.setParameter("uMousePush",e),a.setParameter("uMouseRadius",this.mouseRadius),a.setParameter("uTrailRamp",t),a.setParameter("uPushAlong",this.pushAlong),a.setParameter("uPushSwirl",this.pushSwirl),a.setParameter("uPushOut",this.pushOut),a.setParameter("uTrailOrigin[0]",this._trailOrigin),a.setParameter("uTrailDir[0]",this._trailDir),a.setParameter("uTrailVel[0]",this._trailVel),a.setParameter("uTrailAge[0]",this._trailAge))
  }
},Plexus.prototype._findCamera=function() {
  if(this.cameraEntity&&this.cameraEntity.camera)return this.cameraEntity;
  var e=this.app.root.findComponents("camera");
  return e.length?e[0].entity:null
},Plexus.prototype._build=function() {
  this._teardown();
  var e=this.app.graphicsDevice,t=this.app.scene.layers.getLayerByName("World")||this.app.scene.layers.layerList[0];
  if(t) {
    this._layer=t;
    var i=Math.max(4,Math.round(this.pointCount));
    this._fitMeshes=null,this._mover=null;
    for(var s=this._makeRng(Math.round(this.seed)),a=[],r=[],n=1-pc.math.clamp(this.shellThickness,0,1),o=0;o<i;o++) {
      var l=2*s()-1,h=s()*Math.PI*2,u=Math.sqrt(Math.max(0,1-l*l)),d=this.radiusBig*pc.math.lerp(n,1,Math.cbrt(s()));
      a.push(Math.cos(h)*u*d,Math.sin(h)*u*d,l*d),r.push(s())
    }
    for(var c=Math.max(.05,this.connectionDistance)*(1+this.linkFadeRange)+2*this.driftAmount,p=Math.max(1,Math.round(this.maxLinks)),m=new Array(i),f=0;f<i;f++)m[f]=0;
    for(var _=[],v=0;v<i;v++)for(var g=v+1;g<i;g++) {
      var x=a[3*v]-a[3*g],M=a[3*v+1]-a[3*g+1],y=a[3*v+2]-a[3*g+2],P=x*x+M*M+y*y;
      P<c*c&&_.push([P,v,g])
    }
    _.sort((function(e,t) {
      return e[0]-t[0]
    }));
    for(var b=[],w=0;w<_.length;w++) {
      var S=_[w][1],T=_[w][2];
      m[S]>=p||m[T]>=p||(m[S]++,m[T]++,b.push(S,T))
    }
    var R=[];
    if(b.length) {
      this._lineMat=new pc.ShaderMaterial( {
        uniqueName:"PlexusLine",attributes: {
          aRestA:pc.SEMANTIC_POSITION,aRestB:pc.SEMANTIC_NORMAL,aCorner:pc.SEMANTIC_TEXCOORD0,aSeeds:pc.SEMANTIC_TEXCOORD1
        },vertexGLSL:Plexus.LINE_VS,fragmentGLSL:Plexus.LINE_FS
      }),this._configMaterial(this._lineMat);
      for(var A=[],L=[],C=[],E=[],I=[],N=0,O=[[0,-1],[0,1],[1,1],[1,-1]],D=0;D<b.length;D+=2) {
        for(var F=b[D],k=b[D+1],V=0;V<4;V++)A.push(a[3*F],a[3*F+1],a[3*F+2]),L.push(a[3*k],a[3*k+1],a[3*k+2]),C.push(O[V][0],O[V][1]),E.push(r[F],r[k]);
        I.push(N,N+1,N+2,N,N+2,N+3),N+=4
      }
      this._lineMesh=new pc.Mesh(e),this._lineMesh.setPositions(A,3),this._lineMesh.setVertexStream(pc.SEMANTIC_NORMAL,L,3),this._lineMesh.setVertexStream(pc.SEMANTIC_TEXCOORD0,C,2),this._lineMesh.setVertexStream(pc.SEMANTIC_TEXCOORD1,E,2),this._lineMesh.setIndices(I),this._lineMesh.update(pc.PRIMITIVE_TRIANGLES);
      var B=new pc.MeshInstance(this._lineMesh,this._lineMat,this.entity);
      B.cull=!1,R.push(B)
    }
    else console.warn("[plexus] No links — raise Connection Distance or Point Count.");
    if(this.showNodes) {
      this._nodeMat=new pc.ShaderMaterial( {
        uniqueName:"PlexusNode",attributes: {
          aRest:pc.SEMANTIC_POSITION,aCorner:pc.SEMANTIC_TEXCOORD0,aSeed:pc.SEMANTIC_TEXCOORD1
        },vertexGLSL:Plexus.NODE_VS,fragmentGLSL:Plexus.NODE_FS
      }),this._configMaterial(this._nodeMat);
      for(var z=[],W=[],G=[],H=[],j=0,X=[[-1,-1],[1,-1],[1,1],[-1,1]],U=0;U<i;U++) {
        for(var q=0;q<4;q++)z.push(a[3*U],a[3*U+1],a[3*U+2]),W.push(X[q][0],X[q][1]),G.push(r[U],0);
        H.push(j,j+1,j+2,j,j+2,j+3),j+=4
      }
      this._nodeMesh=new pc.Mesh(e),this._nodeMesh.setPositions(z,3),this._nodeMesh.setVertexStream(pc.SEMANTIC_TEXCOORD0,W,2),this._nodeMesh.setVertexStream(pc.SEMANTIC_TEXCOORD1,G,2),this._nodeMesh.setIndices(H),this._nodeMesh.update(pc.PRIMITIVE_TRIANGLES);
      var Y=new pc.MeshInstance(this._nodeMesh,this._nodeMat,this.entity);
      Y.cull=!1,R.push(Y)
    }
    this._meshInstances=R,t.addMeshInstances(R),this._setVisible(this._active),this._pushParams()
  }
  else console.warn("[plexus] No layer to draw into.")
},Plexus.prototype._setVisible=function(e) {
  if(this._active=e,this._meshInstances)for(var t=0;t<this._meshInstances.length;t++)this._meshInstances[t].visible=e
},Plexus.prototype._configMaterial=function(e) {
  e.blendType=pc.BLEND_ADDITIVE,e.depthWrite=!1,e.depthTest=!0,e.cull=pc.CULLFACE_NONE,e.setParameter("uOpacity",1),e.update()
},Plexus.prototype.getFadeMaterials=function() {
  var e=[];
  return this._lineMat&&e.push(this._lineMat),this._nodeMat&&e.push(this._nodeMat),e
},Plexus.prototype._pushParams=function() {
  var e=new pc.Vec3(this.revealDirection.x,this.revealDirection.y,this.revealDirection.z);
  e.lengthSq()<1e-6&&e.set(0,1,0),e.normalize();
  for(var t=[this._lineMat,this._nodeMat],i=0;i<t.length;i++) {
    var s=t[i];
    s&&(s.setParameter("uDriftSpeed",this.driftSpeed),s.setParameter("uDriftAmount",this.driftAmount),s.setParameter("uRadius",this.radiusBig),s.setParameter("uCenter",[0,0,0]),s.setParameter("uColor",[this.color.r,this.color.g,this.color.b]),s.setParameter("uRevealDir",[e.x,e.y,e.z]),s.setParameter("uRevealMargin",this.revealMargin),s.setParameter("uRevealProgress",pc.math.clamp(this.revealProgress,0,1)))
  }
  this._lineMat&&(this._lineMat.setParameter("uLineWidth",this.lineWidth),this._lineMat.setParameter("uConnDist",Math.max(.05,this.connectionDistance)),this._lineMat.setParameter("uLinkFadeRange",this.linkFadeRange),this._lineMat.setParameter("uLineBrightness",this.lineBrightness)),this._nodeMat&&(this._nodeMat.setParameter("uNodeSize",this.nodeSize),this._nodeMat.setParameter("uNodeThickness",this.nodeThickness),this._nodeMat.setParameter("uNodeBrightness",this.nodeBrightness)),this._applyMouseUniforms(0),this._applyGrow(this._lastScrollP||0);
  var a=this._lastFade>=0?this._lastFade:this.arrivalFade?0:1;
  this._lineMat&&this._lineMat.setParameter("uIntroFade",a),this._nodeMat&&this._nodeMat.setParameter("uIntroFade",a),this.fitTarget&&this._updateFitCenter()
},Plexus.prototype._makeRng=function(e) {
  var t=e>>>0||1;
  return function() {
    t=(t|=0)+1831565813|0;
    var e=Math.imul(t^t>>>15,1|t);
    return(((e=e+Math.imul(e^e>>>7,61|e)^e)^e>>>14)>>>0)/4294967296
  }
},Plexus.prototype._teardown=function() {
  this._meshInstances&&this._layer&&this._layer.removeMeshInstances(this._meshInstances),this._meshInstances&&this._meshInstances.forEach((function(e) {
    e.destroy()
  })),this._lineMesh&&this._lineMesh.destroy(),this._nodeMesh&&this._nodeMesh.destroy(),this._lineMat&&this._lineMat.destroy(),this._nodeMat&&this._nodeMat.destroy(),this._meshInstances=null,this._lineMesh=this._nodeMesh=null,this._lineMat=this._nodeMat=null
};
