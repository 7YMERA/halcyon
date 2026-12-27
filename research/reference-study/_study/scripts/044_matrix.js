var Matrix=pc.createScript("matrix");

Matrix.TRAIL_LEN=16,Matrix.attributes.add("followCamera", {
  type:"boolean",default:!0,title:"Follow Camera",description:"Snap the corridor to the camera every frame so it always wraps the view and you fly down its centre. Turn off to place the corridor manually in the world (local -Z = forward)."
}),Matrix.attributes.add("cameraEntity", {
  type:"entity",title:"Camera (optional)",description:"Camera to follow / face. Auto-detected if left empty."
}),Matrix.attributes.add("alwaysOnTop", {
  type:"boolean",default:!0,title:"Always On Top",description:"Composite the corridor ABOVE every other scene element, regardless of 3D depth — so a scene background (sceneDatacenter, sceneUI…) can never hide it. It does this by drawing into a dedicated overlay layer rendered last, with depth-testing off. Turn OFF to let scene geometry occlude the corridor normally (draws in the World layer)."
}),Matrix.attributes.add("corridorWidth", {
  type:"number",default:7,min:.1,title:"Corridor Width",description:"Left↔right gap of the tube (world units). The left & right walls sit at ±half of this."
}),Matrix.attributes.add("corridorHeight", {
  type:"number",default:4,min:.1,title:"Corridor Height",description:"Top↔bottom gap of the tube (world units). The top & bottom walls sit at ±half of this."
}),Matrix.attributes.add("sideLines", {
  type:"number",default:14,min:0,max:200,precision:0,title:"Side Lines (L / R walls)",description:'Number of glint-lines across each LEFT & RIGHT wall. Higher = tighter spacing. This is the "dense" pair.'
}),Matrix.attributes.add("topLines", {
  type:"number",default:6,min:0,max:200,precision:0,title:"Top/Bottom Lines",description:"Number of glint-lines across each TOP & BOTTOM wall. Keep it lower than Side Lines for wider spacing."
}),Matrix.attributes.add("wallLeft", {
  type:"boolean",default:!0,title:"Wall: Left"
}),Matrix.attributes.add("wallRight", {
  type:"boolean",default:!0,title:"Wall: Right"
}),Matrix.attributes.add("wallTop", {
  type:"boolean",default:!0,title:"Wall: Top"
}),Matrix.attributes.add("wallBottom", {
  type:"boolean",default:!0,title:"Wall: Bottom"
}),Matrix.attributes.add("particlesPerLine", {
  type:"number",default:22,min:1,max:300,precision:0,title:"Glints / Line",description:"How many glints are strung along each line (its depth resolution). The biggest performance lever after the line counts."
}),Matrix.attributes.add("startDistance", {
  type:"number",default:2.5,min:0,title:"Start Distance",description:"How far AHEAD of the camera the corridor begins (world units). Nothing exists closer than this, so the centre stays clear and glints never hit your face."
}),Matrix.attributes.add("depth", {
  type:"number",default:16,min:.1,title:"Corridor Depth",description:'Length of the corridor beyond Start Distance (world units). Keep it short for the "we just stepped in" feel.'
}),Matrix.attributes.add("speed", {
  type:"number",default:.12,min:-3,max:3,title:"Flow Speed",description:"How fast the glints stream toward the camera. Negative flows away from you."
}),Matrix.attributes.add("fadeFar", {
  type:"number",default:.35,min:0,max:.5,title:"Far Fade-In",description:"Fraction of the depth over which glints fade IN at the far end (appear progressively)."
}),Matrix.attributes.add("fadeNear", {
  type:"number",default:.18,min:0,max:.5,title:"Near Fade-Out",description:"Fraction of the depth over which glints fade OUT just before reaching the camera."
}),Matrix.attributes.add("jitter", {
  type:"number",default:0,min:0,max:1,title:"Line Jitter",description:"Random sideways scatter of each line off its perfect grid slot. 0 = crisp walls, higher = a looser, more organic field."
}),Matrix.attributes.add("gapAmount", {
  type:"number",default:.3,min:0,max:1,title:"Gap Amount",description:"How much of each line is broken up. 0 = solid lines, 1 = mostly gaps."
}),Matrix.attributes.add("gapStrength", {
  type:"number",default:.85,min:0,max:1,title:"Gap Strength",description:"How strongly the gaps cut the glints. 0 = no effect, 1 = glints fully disappear inside a gap."
}),Matrix.attributes.add("shrinkStart", {
  type:"number",default:.555,min:0,max:1,precision:4,title:"Shrink Start (progress)",description:"Global scroll progress at which the corridor begins reducing. Match sceneChip's Shrink Start."
}),Matrix.attributes.add("shrinkEnd", {
  type:"number",default:.58,min:0,max:1,precision:4,title:"Shrink End (progress)",description:"Global scroll progress at which the corridor is fully reduced. Match sceneChip's Shrink End."
}),Matrix.attributes.add("minScale", {
  type:"vec3",default:[.5,.5,.5],title:"Min Scale (X / Y / Z) — match sceneChip",description:"Apparent size the corridor reduces to, per axis. Set these to the SAME values as sceneChip's Min Scale so the corridor and the card shrink identically. X scales the corridor width & glints horizontally, Y the height & glints vertically, Z the corridor depth (tunnel length)."
}),Matrix.attributes.add("shrinkFade", {
  type:"boolean",default:!0,title:"Fade Out",description:"Fade the glints out as the card finishes shrinking, so the corridor dissolves instead of lingering small. Timed by its own band below (independent of the shrink), so you can make it happen LATE — once the card has already become small."
}),Matrix.attributes.add("fadeOutStart", {
  type:"number",default:.575,min:0,max:1,precision:4,title:"Fade Out Start (progress)",description:"Global scroll progress at which the corridor STARTS fading out. Set this near/after Shrink End so the fade happens once the card is already small."
}),Matrix.attributes.add("fadeOutEnd", {
  type:"number",default:.59,min:0,max:1,precision:4,title:"Fade Out End (progress)",description:"Global scroll progress at which the corridor is fully invisible."
}),Matrix.attributes.add("fadeIn", {
  type:"boolean",default:!0,title:"Fade In",description:"Fade the glints IN as the user scrolls into the scene (brightness 0 → full across the band below)."
}),Matrix.attributes.add("fadeInStart", {
  type:"number",default:.54,min:0,max:1,precision:4,title:"Fade In Start (progress)",description:"Global scroll progress at which the corridor STARTS fading in (invisible before this)."
}),Matrix.attributes.add("fadeInEnd", {
  type:"number",default:.56,min:0,max:1,precision:4,title:"Fade In End (progress)",description:"Global scroll progress at which the corridor is fully visible."
}),Matrix.attributes.add("waveEnable", {
  type:"boolean",default:!0,title:"Waves: Enable",description:"Turn the scroll-driven wave on/off."
}),Matrix.attributes.add("waveStart", {
  type:"number",default:.54,min:0,max:1,precision:4,title:"Wave Start (progress)",description:"Global scroll progress at which the lines are still FLAT (wave intensity 0). This is where the user arrives in the scene."
}),Matrix.attributes.add("waveEnd", {
  type:"number",default:.57,min:0,max:1,precision:4,title:"Wave End (progress)",description:"Global scroll progress at which the wave reaches FULL intensity (Amplitude). Between Start and End the waves grow as the user scrolls."
}),Matrix.attributes.add("waveAmplitude", {
  type:"number",default:.6,min:0,max:10,title:"Wave Amplitude (height)",description:"Peak wave height at full intensity (world units) — how far the tallest crests rise above the troughs. This is the FINAL height reached at Wave End."
}),Matrix.attributes.add("waveCount", {
  type:"number",default:3,min:0,max:40,title:"Wave Count (sea density)",description:"How many waves fill the surface (spatial frequency, across BOTH axes). Higher = a busier sea of smaller waves; lower = fewer, broader swells. Need not be a whole number."
}),Matrix.attributes.add("waveSpeed", {
  type:"number",default:.6,min:-10,max:10,title:"Wave Travel Speed",description:"How fast the sea churns (animation). The layers travel in different directions, so this sets the overall pace. 0 = frozen sea, negative = reverses the drift."
}),Matrix.attributes.add("waveMode", {
  type:"number",default:0,enum:[ {
    "Radial — sea surface on each wall":0
  }, {
    "Vertical (whole field bobs up/down)":1
  }, {
    "Horizontal (whole field sways left/right)":2
  }, {
    "Swirl (diagonal)":3
  }],title:"Wave Style",description:"Which way the wave height displaces the dots. Radial = height pops out of each wall surface (true lake/sea on every wall). Vertical/Horizontal = the height pushes the whole field along one axis. Swirl = both axes (diagonal chop)."
}),Matrix.attributes.add("particleSize", {
  type:"number",default:.09,min:.001,max:2,title:"Glint Size",description:"Diameter of each glint (world units). Lower this first to cut overdraw on mobile."
}),Matrix.attributes.add("particleColor", {
  type:"rgb",default:[1,.95,.8],title:"Glint Colour"
}),Matrix.attributes.add("particleBrightness", {
  type:"number",default:2,min:0,max:10,title:"Glint Brightness",description:"Overall emissive strength of the glints."
}),Matrix.attributes.add("mouseInteraction", {
  type:"boolean",default:!0,title:"Mouse Push",description:"Let the cursor shove glints aside as it passes near them."
}),Matrix.attributes.add("mousePush", {
  type:"number",default:.6,min:0,max:10,title:"Push Strength",description:"How far the cursor displaces the glints (world units)."
}),Matrix.attributes.add("mouseRadius", {
  type:"number",default:1.5,min:.1,max:200,title:"Push Radius",description:"How close the cursor must pass (world units) to affect a glint."
}),Matrix.attributes.add("trailTime", {
  type:"number",default:.9,min:.05,max:4,precision:2,title:"Wake Duration (s)",description:"How long the cursor's wake lingers after it has moved on. Longer = the glints keep drifting after the cursor leaves. Short (0.2) = snappy, long (2.0) = smoky."
}),Matrix.attributes.add("trailSpacing", {
  type:"number",default:.08,min:0,max:1,precision:3,title:"Wake Sample Spacing",description:"Minimum cursor travel (world units, at the corridor's push depth) before a new wake sample is recorded. Larger = a coarser, longer wake. 0 = record every frame."
}),Matrix.attributes.add("trailFadeIn", {
  type:"number",default:.15,min:0,max:1,precision:2,title:"Wake Fade-In (s)",description:'Each wake sample ramps up to full strength over this many seconds instead of appearing at once. Cures the visible position "pop" when the cursor moves slowly (samples land sparsely); too high makes the wake feel laggy behind the cursor.'
}),Matrix.attributes.add("pushAlong", {
  type:"number",default:1,min:0,max:2,precision:2,title:"Push: Along stroke",description:'Shoves glints in the DIRECTION THE CURSOR IS TRAVELLING. This is the ingredient that kills the "circular blast" look — keep it dominant.'
}),Matrix.attributes.add("pushSwirl", {
  type:"number",default:.4,min:0,max:2,precision:2,title:"Push: Swirl",description:"Adds a sideways curl perpendicular to the stroke, so the wake rolls instead of shoving flatly. Small amounts read as turbulence."
}),Matrix.attributes.add("pushOut", {
  type:"number",default:.25,min:0,max:2,precision:2,title:"Push: Outward",description:"The OLD radial away-from-cursor push, kept only as a garnish so glints don't pile up on the cursor line. Turning this up re-creates the symmetric bubble — keep it low."
}),Matrix.attributes.add("mouseSmoothing", {
  type:"number",default:.35,min:.01,max:1,title:"Cursor Smoothing",description:"Easing of the raw cursor before it is sampled into the wake. Lower = more lag / springiness."
}),Matrix.attributes.add("mousePushRange", {
  type:"number",default:4,min:.1,max:100,title:"Push Depth Range",description:"How deep into the corridor (from the near end, world units) the cursor push reaches. Glints deeper than this are left alone, so the back of the corridor stays still."
}),Matrix.PARTICLE_VS=["#define TRAIL_LEN "+Matrix.TRAIL_LEN,"attribute vec3 aData;","attribute vec2 aCorner;","uniform mat4 matrix_model;","uniform mat4 matrix_view;","uniform mat4 matrix_viewProjection;","uniform float uTime;","uniform float uSpeed;","uniform float uNear;","uniform float uDepth;","uniform float uParticleSize;","uniform float uFadeNear;","uniform float uFadeFar;","uniform vec3  uScale;","uniform float uWave;","uniform float uWaveAmp;","uniform float uWaveCount;","uniform float uWaveSpeed;","uniform float uWaveMode;","uniform vec3  uTrailOrigin[TRAIL_LEN];","uniform vec3  uTrailDir[TRAIL_LEN];","uniform vec3  uTrailVel[TRAIL_LEN];","uniform float uTrailAge[TRAIL_LEN];","uniform float uMousePush;","uniform float uMouseRadius;","uniform float uTrailRamp;","uniform float uPushAlong;","uniform float uPushSwirl;","uniform float uPushOut;","uniform float uPushRange;","uniform float uGapAmount;","uniform float uGapStrength;","varying vec2  vCorner;","varying float vSeed;","varying float vFade;","float gapHash(float n) { return fract(sin(n) * 43758.5453); }","float gapNoise(float x) {","    float i = floor(x); float f = fract(x);","    float w = f * f * (3.0 - 2.0 * f);","    return mix(gapHash(i), gapHash(i + 1.0), w);","}","vec3 trailForce(vec3 p) {","    vec3 force = vec3(0.0);","    for (int i = 0; i < TRAIL_LEN; i++) {","        float age = uTrailAge[i];","        if (age >= 1.0) continue;","        vec3  o    = uTrailOrigin[i];","        vec3  d    = uTrailDir[i];","        vec3  toP  = p - o;","        vec3  clos = o + d * dot(toP, d);","        vec3  away = p - clos;","        float dist = length(away);","        float infl = exp(-(dist * dist) / (uMouseRadius * uMouseRadius));","        if (infl < 0.001) continue;","        float w = 1.0 - age;","        w = w * w;","        w *= smoothstep(0.0, uTrailRamp, age);","        vec3 along = uTrailVel[i];","        vec3 swirl = cross(along, d);","        float sl = length(swirl);","        swirl = sl > 1e-4 ? swirl / sl : vec3(0.0);","        vec3 outward = dist > 1e-4 ? away / dist : vec3(0.0, 1.0, 0.0);","        vec3 dir = along * uPushAlong + swirl * uPushSwirl + outward * uPushOut;","        float dl = length(dir);","        if (dl < 1e-4) continue;","        force += (dir / dl) * (infl * w);","    }","    return force * uMousePush;","}","void main(void) {","    float seed = aData.z;","    float u = fract(seed - uTime * uSpeed);","    float dist = uNear + u * uDepth * uScale.z;","    vec3 p = vec3(aData.x * uScale.x, aData.y * uScale.y, -dist);","    if (uWave > 0.0 && uWaveAmp > 0.0) {","        float t   = uTime * uWaveSpeed;","        float k   = uWaveCount;","        float lat = aData.x + aData.y;","        float crinkle = sin(lat * k * 1.30) * 0.5 + sin(lat * k * 0.70 + 2.1) * 0.5;","        float ph = u * k * 6.28318 + crinkle;","        float h  = sin(ph + t * 2.20);","        h += sin(ph * 1.43 + crinkle * 0.5 + t * 1.40 + 1.7) * 0.50;","        h += sin(ph * 2.07 + crinkle * 0.4 + t * 3.10 + 4.2) * 0.38;","        h += sin(ph * 3.31 + crinkle * 0.3 + t * 0.90 + 2.6) * 0.26;","        float disp = h * 0.46 * uWaveAmp * uWave;","        if (uWaveMode < 0.5) {","            vec2 r = length(p.xy) > 1e-4 ? normalize(p.xy) : vec2(0.0, 1.0);","            p.x += r.x * disp * uScale.x;","            p.y += r.y * disp * uScale.y;","        } else if (uWaveMode < 1.5) {","            p.y += disp * uScale.y;","        } else if (uWaveMode < 2.5) {","            p.x += disp * uScale.x;","        } else {","            p.x += disp * uScale.x;","            p.y += disp * uScale.y;","        }","    }","    if (uMousePush > 0.0) {","        float depthInto = dist - uNear;","        float depthFac  = 1.0 - smoothstep(uPushRange * 0.5, uPushRange, depthInto);","        if (depthFac > 0.001) {","            p += trailForce(p) * depthFac;","        }","    }","    vec4 wp = matrix_model * vec4(p, 1.0);","    vec3 right = vec3(matrix_view[0][0], matrix_view[1][0], matrix_view[2][0]);","    vec3 up    = vec3(matrix_view[0][1], matrix_view[1][1], matrix_view[2][1]);","    vec3 finalW = wp.xyz + (right * aCorner.x * uScale.x + up * aCorner.y * uScale.y) * uParticleSize;","    gl_Position = matrix_viewProjection * vec4(finalW, 1.0);","    vCorner = aCorner; vSeed = seed;","    vFade = smoothstep(0.0, uFadeNear, u) * smoothstep(1.0, 1.0 - uFadeFar, u);","    if (uGapStrength > 0.0 && uGapAmount > 0.0) {","        float lineRand = gapHash(aData.x * 12.9898 + aData.y * 78.233);","        float gn       = gapNoise(seed * 6.0 + lineRand * 53.0);","        float inGap    = 1.0 - smoothstep(uGapAmount - 0.08, uGapAmount + 0.08, gn);","        vFade *= 1.0 - inGap * uGapStrength;","    }","}"].join("\n"),Matrix.PARTICLE_FS=["precision highp float;","uniform vec3  uParticleColor;","uniform float uTime;","uniform float uParticleBrightness;","varying vec2  vCorner;","varying float vSeed;","varying float vFade;","void main(void) {","    float d = length(vCorner);","    if (d > 1.0) discard;","    float soft    = pow(1.0 - d, 2.0);","    float twinkle = 0.7 + 0.3 * sin(uTime * 6.0 + vSeed * 40.0);","    float a = soft * twinkle * vFade;","    gl_FragColor = vec4(uParticleColor * a * uParticleBrightness, a);","}"].join("\n"),Matrix.prototype.initialize=function() {
  this._time=0,this._active=!0,this._camera=null,this._shrink=0,this._fade=0,this._fadeIn=0,this._wave=0,this._hasMouse=!1,this._mouseReady=!1,this._pushScale=1,this._mx=0,this._my=0,this._smOrigin=new pc.Vec3,this._smDir=new pc.Vec3(0,0,1),this._nearW=new pc.Vec3,this._farW=new pc.Vec3,this._oLocal=new pc.Vec3,this._fLocal=new pc.Vec3,this._invMat=new pc.Mat4;
  var t=Matrix.TRAIL_LEN;
  this._trailOrigin=new Float32Array(3*t),this._trailDir=new Float32Array(3*t),this._trailVel=new Float32Array(3*t),this._trailAge=new Float32Array(t),this._trailBorn=new Float32Array(t);
  for(var e=0;e<t;e++)this._trailAge[e]=1,this._trailBorn[e]=-1e9;
  this._trailHead=0,this._ref=new pc.Vec3,this._prevRef=new pc.Vec3,this._hasPrevRef=!1,this._vel=new pc.Vec3,this.app.mouse&&(this._onMouseMove=function(t) {
    this._mx=t.x,this._my=t.y,this._hasMouse=!0
  }
  .bind(this),this.app.mouse.on(pc.EVENT_MOUSEMOVE,this._onMouseMove,this),this.on("destroy",(function() {
    this.app.mouse.off(pc.EVENT_MOUSEMOVE,this._onMouseMove,this)
  }),this)),this._build(),"undefined"!=typeof EventBus&&EventBus.on&&(this._onProgress=function(t) {
    this._shrink=this._ramp(t,this.shrinkStart,this.shrinkEnd),this._fade=this._ramp(t,this.fadeOutStart,this.fadeOutEnd),this._fadeIn=this._ramp(t,this.fadeInStart,this.fadeInEnd),this._wave=this._ramp(t,this.waveStart,this.waveEnd)
  }
  .bind(this),EventBus.on("scroll:progress",this._onProgress),this.on("destroy",(function() {
    EventBus.off("scroll:progress",this._onProgress)
  }),this));
  var i= {
    corridorWidth:1,corridorHeight:1,sideLines:1,topLines:1,particlesPerLine:1,jitter:1,wallLeft:1,wallRight:1,wallTop:1,wallBottom:1,alwaysOnTop:1
  };
  this.on("attr",(function(t) {
    i[t]?this._build():this._pushParams()
  }),this),this.on("disable",(function() {
    this._setVisible(!1)
  }),this),this.on("enable",(function() {
    this._setVisible(!0)
  }),this),this.on("destroy",this._teardown,this)
},Matrix.prototype.update=function(t) {
  this._time+=t,this._mat&&this._mat.setParameter("uTime",this._time),this.followCamera&&(this._camera&&this._camera.camera||(this._camera=this._findCamera()),this._camera&&(this.entity.setPosition(this._camera.getPosition()),this.entity.setRotation(this._camera.getRotation()))),this._updateMouse(t),this._mat&&(this._mat.setParameter("uScale",[pc.math.lerp(1,this.minScale.x,this._shrink),pc.math.lerp(1,this.minScale.y,this._shrink),pc.math.lerp(1,this.minScale.z,this._shrink)]),(this.shrinkFade||this.fadeIn)&&this._mat.setParameter("uParticleBrightness",this._currentBrightness()),this._mat.setParameter("uWave",this.waveEnable?this._wave:0))
},Matrix.prototype._currentBrightness=function() {
  var t=this.particleBrightness;
  return this.fadeIn&&(t*=this._fadeIn),this.shrinkFade&&(t*=1-this._fade),t
},Matrix.prototype._ramp=function(t,e,i) {
  if(i===e)return t<e?0:1;
  var a=pc.math.clamp((t-e)/(i-e),0,1);
  return a*a*(3-2*a)
},Matrix.prototype.setShrink=function(t) {
  this._shrink=pc.math.clamp(t,0,1)
},Matrix.prototype._findCamera=function() {
  if(this.cameraEntity&&this.cameraEntity.camera)return this.cameraEntity;
  var t=this.app.root.findComponents("camera");
  return t.length?t[0].entity:null
},Matrix.prototype._noCursor=function() {
  return void 0===this._mqCoarse&&(this._mqCoarse=window.matchMedia?window.matchMedia("(pointer: coarse)"):null),this._mqCoarse&&this._mqCoarse.matches||window.innerWidth<=768
},Matrix.prototype._updateMouse=function(t) {
  var e=this._fade>.999?0:1;
  this._pushScale+=(e-this._pushScale)*(1-Math.pow(.9,60*t));
  var i=0;
  if(this.mouseInteraction&&this._hasMouse&&!this._noCursor()) {
    this._camera&&this._camera.camera||(this._camera=this._findCamera());
    var a=this._camera&&this._camera.camera;
    if(a) {
      if(a.screenToWorld(this._mx,this._my,a.nearClip,this._nearW),a.screenToWorld(this._mx,this._my,a.farClip,this._farW),this._invMat.copy(this.entity.getWorldTransform()).invert(),this._invMat.transformPoint(this._nearW,this._oLocal),this._invMat.transformPoint(this._farW,this._fLocal),this._fLocal.sub(this._oLocal).normalize(),this._mouseReady) {
        var r=1-Math.pow(1-this.mouseSmoothing,60*t);
        this._smOrigin.lerp(this._smOrigin,this._oLocal,r),this._smDir.lerp(this._smDir,this._fLocal,r).normalize()
      }
      else this._smOrigin.copy(this._oLocal),this._smDir.copy(this._fLocal),this._mouseReady=!0;
      this._recordTrailSample(),i=this.mousePush
    }
  }
  this._ageTrail(),this._applyMouseUniform(i*this._pushScale*(1-this._fade))
},Matrix.prototype._recordTrailSample=function() {
  var t=this.startDistance+.5*this.mousePushRange;
  if(this._ref.copy(this._smDir).mulScalar(t).add(this._smOrigin),!this._hasPrevRef)return this._prevRef.copy(this._ref),void(this._hasPrevRef=!0);
  this._vel.sub2(this._ref,this._prevRef);
  var e=this._vel.length();
  if(!(e<Math.max(this.trailSpacing,1e-5))) {
    this._vel.mulScalar(1/e);
    var i=this._trailHead;
    this._trailOrigin[3*i]=this._smOrigin.x,this._trailOrigin[3*i+1]=this._smOrigin.y,this._trailOrigin[3*i+2]=this._smOrigin.z,this._trailDir[3*i]=this._smDir.x,this._trailDir[3*i+1]=this._smDir.y,this._trailDir[3*i+2]=this._smDir.z,this._trailVel[3*i]=this._vel.x,this._trailVel[3*i+1]=this._vel.y,this._trailVel[3*i+2]=this._vel.z,this._trailBorn[i]=this._time,this._trailHead=(this._trailHead+1)%Matrix.TRAIL_LEN,this._prevRef.copy(this._ref)
  }
},Matrix.prototype._ageTrail=function() {
  for(var t=Math.max(this.trailTime,.001),e=0;e<Matrix.TRAIL_LEN;e++) {
    var i=(this._time-this._trailBorn[e])/t;
    this._trailAge[e]=i<1?i:1
  }
},Matrix.prototype._applyMouseUniform=function(t) {
  if(this._mat) {
    var e=this._mat;
    e.setParameter("uMousePush",t),e.setParameter("uMouseRadius",this.mouseRadius);
    var i=Math.min(Math.max(this.trailFadeIn/Math.max(this.trailTime,.001),1e-4),1);
    e.setParameter("uTrailRamp",i),e.setParameter("uPushAlong",this.pushAlong),e.setParameter("uPushSwirl",this.pushSwirl),e.setParameter("uPushOut",this.pushOut),e.setParameter("uTrailOrigin[0]",this._trailOrigin),e.setParameter("uTrailDir[0]",this._trailDir),e.setParameter("uTrailVel[0]",this._trailVel),e.setParameter("uTrailAge[0]",this._trailAge)
  }
},Matrix.prototype._getOverlayLayer=function() {
  var t=this.app.scene.layers,e=t.getLayerByName("MatrixOverlay");
  if(!e) {
    e=new pc.Layer( {
      name:"MatrixOverlay"
    }),t.pushTransparent(e);
    for(var i=this.app.root.findComponents("camera"),a=0;a<i.length;a++)-1===i[a].layers.indexOf(e.id)&&(i[a].layers=i[a].layers.concat([e.id]))
  }
  return e
},Matrix.prototype._build=function() {
  this._teardown();
  var t=this.app.graphicsDevice,e=this.alwaysOnTop?this._getOverlayLayer():this.app.scene.layers.getLayerByName("World")||this.app.scene.layers.layerList[0];
  if(e) {
    this._layer=e,this._mat=new pc.ShaderMaterial( {
      uniqueName:"MatrixCorridorParticle",attributes: {
        aData:pc.SEMANTIC_POSITION,aCorner:pc.SEMANTIC_TEXCOORD0
      },vertexGLSL:Matrix.PARTICLE_VS,fragmentGLSL:Matrix.PARTICLE_FS
    }),this._mat.blendType=pc.BLEND_ADDITIVE,this._mat.depthWrite=!1,this._mat.depthTest=!this.alwaysOnTop,this._mat.cull=pc.CULLFACE_NONE,this._mat.update();
    var i=.5*this.corridorWidth,a=.5*this.corridorHeight,r=Math.max(1,Math.round(this.particlesPerLine)),s=Math.max(0,Math.round(this.sideLines)),o=Math.max(0,Math.round(this.topLines)),n=[];
    if(this.wallLeft&&this._addWall(n,s,-i,0,0,a),this.wallRight&&this._addWall(n,s,i,0,0,a),this.wallTop&&this._addWall(n,o,0,a,i,0),this.wallBottom&&this._addWall(n,o,0,-a,i,0),0!==n.length) {
      for(var l=[],h=[],u=[],d=0,c=[[-1,-1],[1,-1],[1,1],[-1,1]],p=0;p<n.length;p++)for(var m=n[p].x,f=n[p].y,_=this._hash(13.17*p+.37),g=0;g<r;g++) {
        for(var v=((g+.5)/r+_)%1,y=0;y<4;y++)l.push(m,f,v),h.push(c[y][0],c[y][1]);
        u.push(d,d+1,d+2,d,d+2,d+3),d+=4
      }
      this._mesh=new pc.Mesh(t),this._mesh.setPositions(l,3),this._mesh.setUvs(0,h),this._mesh.setIndices(u),this._mesh.update(pc.PRIMITIVE_TRIANGLES);
      var w=new pc.MeshInstance(this._mesh,this._mat,this.entity);
      w.cull=!1,this._meshInstances=[w],e.addMeshInstances(this._meshInstances),this._setVisible(this._active),this._pushParams()
    }
    else this._pushParams()
  }
  else console.warn("[matrix] No layer to draw into.")
},Matrix.prototype._addWall=function(t,e,i,a,r,s) {
  for(var o=0;o<e;o++) {
    var n=e>1?(o+.5)/e*2-1:0,l=this.jitter*(this._hash(7.91*o+3.1*i+5.7*a)-.5)*2,h=e>1?l*(1/e):0;
    t.push( {
      x:i+r*(n+h),y:a+s*(n+h)
    })
  }
},Matrix.prototype._setVisible=function(t) {
  if(this._active=t,this._meshInstances)for(var e=0;e<this._meshInstances.length;e++)this._meshInstances[e].visible=t
},Matrix.prototype._pushParams=function() {
  if(this._mat) {
    var t=this._mat;
    t.setParameter("uSpeed",this.speed),t.setParameter("uNear",this.startDistance),t.setParameter("uDepth",this.depth),t.setParameter("uParticleSize",this.particleSize),t.setParameter("uFadeNear",this.fadeNear),t.setParameter("uFadeFar",this.fadeFar),t.setParameter("uParticleColor",[this.particleColor.r,this.particleColor.g,this.particleColor.b]),t.setParameter("uParticleBrightness",this._currentBrightness()),t.setParameter("uGapAmount",this.gapAmount),t.setParameter("uGapStrength",this.gapStrength),t.setParameter("uPushRange",this.mousePushRange),t.setParameter("uWaveAmp",this.waveEnable?this.waveAmplitude:0),t.setParameter("uWaveCount",this.waveCount),t.setParameter("uWaveSpeed",this.waveSpeed),t.setParameter("uWaveMode",this.waveMode),t.setParameter("uWave",this.waveEnable?this._wave:0),t.setParameter("uScale",[1,1,1]),this._applyMouseUniform(0)
  }
},Matrix.prototype._hash=function(t) {
  var e=43758.5453*Math.sin(t);
  return e-Math.floor(e)
},Matrix.prototype._teardown=function() {
  this._meshInstances&&this._layer&&this._layer.removeMeshInstances(this._meshInstances),this._meshInstances&&this._meshInstances.forEach((function(t) {
    t.destroy()
  })),this._mesh&&this._mesh.destroy(),this._mat&&this._mat.destroy(),this._meshInstances=null,this._mesh=null,this._mat=null
};
