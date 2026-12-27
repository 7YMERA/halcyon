var RevealLightTrail=pc.createScript("revealLightTrail");

RevealLightTrail.attributes.add("lightColor", {
  type:"rgb",default:[1,.62,.26],title:"Light Colour A",description:"Colour of a dormant/quiet patch of the network. Amber/gold ≈ (1.0, 0.62, 0.26)."
}),RevealLightTrail.attributes.add("lightColor2", {
  type:"rgb",default:[1,.78,.42],title:"Light Colour B",description:"Colour an AWAKE patch skews toward — a lighter gold, so activity reads with a little colour shift, not just brightness."
}),RevealLightTrail.attributes.add("intensity", {
  type:"number",default:2.2,min:0,max:10,precision:2,title:"Intensity",description:"Light energy before the light/(light+1) knee."
}),RevealLightTrail.attributes.add("whiteBoost", {
  type:"number",default:.45,min:0,max:1,precision:2,title:"White Boost",description:"How much the brightest filaments are pushed toward pure white. LDR pipeline can't overbright, so this fakes it in-shader."
}),RevealLightTrail.attributes.add("noiseScale", {
  type:"number",default:4,min:.2,max:20,precision:2,title:"Curve Scale",description:'World-space frequency of the filament curves. Higher = smaller, finer curves ("very small lights"). Same value everywhere on the floor — a property of the surface, not the cursor.'
}),RevealLightTrail.attributes.add("noiseSpeed", {
  type:"number",default:.04,min:0,max:5,precision:2,title:"Curve Drift Speed",description:"A SMALL residual linear drift on top of the morph below, for a little extra flow character. Keep this low (or 0) — it's a straight scroll, and the Morph settings are what should carry most of the motion so the curves visibly bend and reshape instead of just sliding."
}),RevealLightTrail.attributes.add("ridgeSharpness", {
  type:"number",default:12,min:1,max:30,precision:1,title:"Curve Sharpness",description:"How thin the light curves are. Cartier's original is a hairline 20. Lower = softer, broader curves."
}),RevealLightTrail.attributes.add("patternBase", {
  type:"number",default:.35,min:0,max:1.5,precision:2,title:"Base Glow",description:"Faint ambient brightness between the curves, so awake patches aren't pitch black off-filament."
}),RevealLightTrail.attributes.add("morphAmount", {
  type:"number",default:.45,min:0,max:3,precision:2,title:"Morph Amount (world units)",description:"How far the curve pattern's own sampling coordinate is warped by a slow-evolving noise field. THIS is what makes curves bend, split and merge over time instead of sliding sideways — the main fix for \"it's just scrolling.\" 0 = pure scroll (Curve Drift Speed only)."
}),RevealLightTrail.attributes.add("morphScale", {
  type:"number",default:.18,min:.01,max:2,precision:3,title:"Morph Scale",description:"World-space frequency of the warp field. Lower = broad, slow-rolling bends; higher = busier, more local warping."
}),RevealLightTrail.attributes.add("morphSpeed", {
  type:"number",default:.5,min:0,max:4,precision:2,title:"Morph Speed",description:"How fast the warp field itself evolves — the pace at which curves visibly reshape."
}),RevealLightTrail.attributes.add("activityScale", {
  type:"number",default:.09,min:.01,max:2,precision:3,title:"Patch Scale",description:"World-space frequency of the awake/dormant PATCHES (much lower than Curve Scale — these are broad regions, not individual curves). Lower = bigger, easier-to-perceive whole-shape merges."
}),RevealLightTrail.attributes.add("activitySpeed", {
  type:"number",default:.25,min:0,max:4,precision:2,title:"Patch Drift Speed",description:'How fast the awake/dormant boundary drifts — this is the actual engine of "merge / expand / contract / fade": two noise layers moving at slightly different rates so the boundary between them never sits still. This is usually the MAIN thing you feel as "the lights moving" — lower it first if everything feels too fast; raise it if the merging/fading is too subtle to notice.'
}),RevealLightTrail.attributes.add("activityContrast", {
  type:"number",default:.55,min:.05,max:1,precision:2,title:"Patch Softness",description:'Width of the fade between awake and dormant. Lower = sharper patch edges; higher = very soft, slow fades in/out — the "fade away" part should be clearly visible as a process, not a flip.'
}),RevealLightTrail.attributes.add("brushRadius", {
  type:"number",default:1.5,min:.1,max:20,precision:2,title:"Brush Radius (world units)",description:"Size (Gaussian sigma) of the soft reveal window the cursor drags — no hard edge. Purely a window onto the network below; it has no effect on the network itself."
}),RevealLightTrail.attributes.add("trailPersistence", {
  type:"number",default:.94,min:.8,max:.995,precision:3,title:"Trail Persistence",description:"Per-frame keep of the previous reveal. Higher = the window lingers longer behind the cursor."
}),RevealLightTrail.attributes.add("spotIgnite", {
  type:"number",default:.6,min:0,max:1,precision:2,title:"Reveal Ignite",description:"Floor for the LIVE brush so it reveals instantly instead of waiting for the feedback to build."
}),RevealLightTrail.attributes.add("trailDistortion", {
  type:"number",default:.004,min:0,max:.05,precision:4,title:"Trail Distortion",description:"How far the feedback re-samples through noise each frame — the smoky CRAWL of the reveal trail."
}),RevealLightTrail.attributes.add("trailBlur", {
  type:"number",default:10,min:0,max:24,precision:1,title:"Trail Blur (texels)",description:"Per-frame diffusion reach of the reveal mask (matches pointerRipple's proven-soft ~10 texel spread). The main softness knob for the window's edge."
}),RevealLightTrail.attributes.add("maxStretch", {
  type:"number",default:3,min:.5,max:20,precision:1,title:"Max Stretch (× Brush Radius)",description:"Hard cap on how far a single frame's trail stamp can stretch behind the cursor, as a multiple of Brush Radius. Lower this if the reveal ever looks like an elongated streak/band instead of a compact radius (e.g. from fast cursor moves, or a big floor where small screen moves cover a lot of world space)."
}),RevealLightTrail.attributes.add("followLag", {
  type:"number",default:.35,min:0,max:1,precision:2,title:"Mouse Lag",description:"Spring softness of the reveal window chasing the cursor. 0 = pinned under the mouse."
}),RevealLightTrail.attributes.add("inertia", {
  type:"number",default:.4,min:0,max:1,precision:2,title:"Inertia",description:"Momentum — higher and the window keeps gliding (still revealing) after the mouse stops."
}),RevealLightTrail.attributes.add("cameraEntity", {
  type:"entity",title:"Camera Entity",description:"Camera used to raycast the cursor onto the floor. Falls back to the active camera."
}),RevealLightTrail.attributes.add("simRes", {
  type:"number",default:512,min:128,max:1024,precision:0,title:"Sim Resolution",description:"Reveal-mask field resolution. Read at scene load, not live."
}),RevealLightTrail.attributes.add("lift", {
  type:"number",default:.02,min:0,precision:4,title:"Overlay Lift",description:"Offset of the light overlay above the floor to avoid z-fighting (same as infinityFloor). Fine steps (0.0001) — lower it if the plane still sits too high."
}),RevealLightTrail.attributes.add("activeStart", {
  type:"number",default:0,min:0,max:1,precision:3,title:"Active From",description:"Scroll progress where the effect wakes (sim resumes). Set a little before any shaderFade fade-in."
}),RevealLightTrail.attributes.add("activeEnd", {
  type:"number",default:1,min:0,max:1,precision:3,title:"Active To",description:"Scroll progress where the effect shuts off (sim stops, overlay hidden)."
}),RevealLightTrail.NOISE=["vec3 sinNoise2(vec3 seed) {","    vec3 noise = vec3(0.0);","    float amp = 1.0; float freq = 1.0;","    vec3 s = seed;","    const float _c = -0.7373689; const float _s = 0.6754903;","    mat3 m = mat3(_c, _s*_s, _s*_c, 0.0, _c, -_s, -_s, _c*_s, _c*_c);","    for (int i = 0; i < 2; i++) {","        s = m * s;","        noise += sin(s.zxy * freq) * amp;","        amp *= 0.713; freq /= 0.713;","        s += noise;","    }","    return noise;","}","vec3 sinNoise4(vec3 seed) {","    vec3 noise = vec3(0.0);","    float amp = 1.0; float freq = 1.0;","    vec3 s = seed;","    const float _c = -0.7373689; const float _s = 0.6754903;","    mat3 m = mat3(_c, _s*_s, _s*_c, 0.0, _c, -_s, -_s, _c*_s, _c*_c);","    for (int i = 0; i < 4; i++) {","        s = m * s;","        noise += sin(s.zxy * freq) * amp;","        amp *= 0.713; freq /= 0.713;","        s += noise;","    }","    return noise;","}"].join("\n"),RevealLightTrail.SIM_VS=["attribute vec2 aPosition;","varying vec2 vUv0;","void main(void) {","    vUv0 = aPosition * 0.5 + 0.5;","    gl_Position = vec4(aPosition, 0.0, 1.0);","}"].join("\n"),RevealLightTrail.SIM_FS=["precision highp float;","varying vec2 vUv0;","uniform sampler2D uSource;","uniform vec2  uTexel;","uniform vec2  uAspect;","uniform float uRender;","uniform vec4  uPointer;","uniform float uBrush;","uniform float uDecay;","uniform float uIgnite;","uniform float uDistort;","uniform float uSpread;","uniform float uMaxStretch;","uniform float uTime;","uniform float uReset;","float hash1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }","float vnoise(vec2 p){","    vec2 i = floor(p), f = fract(p);","    float a = hash1(i), b = hash1(i + vec2(1.0, 0.0));","    float c = hash1(i + vec2(0.0, 1.0)), d = hash1(i + vec2(1.0, 1.0));","    vec2 u = f * f * (3.0 - 2.0 * f);","    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);","}","void main(void) {","    vec2 uv = vUv0;","    vec2 crawlP = uv * uAspect * 6.0;","    float nx = vnoise(crawlP + vec2(uTime * 0.11, 0.0)) - 0.5;","    float ny = vnoise(crawlP + vec2(0.0, -uTime * 0.09) + 17.0) - 0.5;","    vec2 suv = uv + vec2(nx, ny) * uDistort * 2.0;","    vec3 e = vec3(uSpread * uTexel, 0.0);","    float prev = (texture2D(uSource, suv).x","                + texture2D(uSource, suv + e.xz).x","                + texture2D(uSource, suv - e.xz).x","                + texture2D(uSource, suv + e.zy).x","                + texture2D(uSource, suv - e.zy).x) * 0.2;","    float stamp = 0.0;","    if (uRender > 0.5) {","        vec2 pA  = uPointer.xy * uAspect;","        vec2 oPA = uPointer.zw * uAspect;","        vec2 fragA = uv * uAspect;","        vec2 po = pA - oPA;","        float lpo = length(po);","        float lpoCap = uBrush * uMaxStretch;","        float lpoClamped = min(lpo, lpoCap);","        float d;","        if (lpo < 1e-4) {","            d = distance(fragA, pA);","        } else {","            vec2 npo = po / lpo;","            vec2 oldClamped = pA - npo * lpoClamped;","            float pd = clamp(dot(fragA - oldClamped, npo), 0.0, lpoClamped);","            d = distance(fragA, oldClamped + npo * pd);","        }","        float sd = d / max(uBrush, 1e-4);","        stamp = exp(-sd * sd * 2.2);","    }","    float field = mix(stamp, prev, uDecay);","    field = max(field, stamp * uIgnite);","    field = clamp(field, 0.0, 1.0);","    gl_FragColor = mix(vec4(field, prev, 0.0, 1.0), vec4(0.0), uReset);","}"].join("\n"),RevealLightTrail.VS=["attribute vec3 aPosition;","attribute vec2 aUv0;","uniform mat4 matrix_model;","uniform mat4 matrix_viewProjection;","varying vec2 vUv0;","varying vec3 vWorld;","void main(void) {","    vec4 wp = matrix_model * vec4(aPosition, 1.0);","    vWorld = wp.xyz;","    vUv0 = aUv0;","    gl_Position = matrix_viewProjection * wp;","}"].join("\n"),RevealLightTrail.FS=["precision highp float;","varying vec2 vUv0;","varying vec3 vWorld;","uniform sampler2D uField;","uniform float uTime;","uniform vec3  uColor;","uniform vec3  uColor2;","uniform float uNoiseScale;","uniform float uNoiseSpeed;","uniform float uRidgeSharpness;","uniform float uPatternBase;","uniform float uMorphAmount;","uniform float uMorphScale;","uniform float uMorphSpeed;","uniform float uActivityScale;","uniform float uActivitySpeed;","uniform float uActivityContrast;","uniform float uIntensity;","uniform float uWhiteBoost;","uniform float uOpacity;",RevealLightTrail.NOISE,"float hash1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }","float vnoise(vec2 p){","    vec2 i = floor(p), f = fract(p);","    float a = hash1(i), b = hash1(i + vec2(1.0, 0.0));","    float c = hash1(i + vec2(0.0, 1.0)), d = hash1(i + vec2(1.0, 1.0));","    vec2 u = f * f * (3.0 - 2.0 * f);","    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);","}","float fbm(vec2 p){ float v = 0.0, amp = 0.5; for (int i = 0; i < 3; i++){ v += amp * vnoise(p); p = p * 2.02 + 7.1; amp *= 0.5; } return v; }","void main(void) {","    vec3 worldPos = vWorld;","    float mask = texture2D(uField, vUv0).x;","    vec2 morphOffset = (vec2(","            fbm(worldPos.xz * uMorphScale + uTime * uMorphSpeed * vec2(0.5, 0.3)),","            fbm(worldPos.xz * uMorphScale - uTime * uMorphSpeed * vec2(0.35, 0.55) + 31.0)","        ) - 0.5) * uMorphAmount;","    vec3 noise = sinNoise4(vec3((worldPos.x + morphOffset.x) * uNoiseScale,","                                worldPos.y * uNoiseScale - uTime * uNoiseSpeed,","                                (worldPos.z + morphOffset.y) * uNoiseScale));","    float noise1d = clamp(dot(noise, vec3(0.3333)), -1.5, 1.5);","    float noise1d01 = noise1d * 0.5 + 0.5;","    float ridges = exp(-abs(noise1d) * uRidgeSharpness);","    vec2 aP = worldPos.xz * uActivityScale;","    float act1 = fbm(aP + uTime * uActivitySpeed * vec2(0.06, -0.04));","    float act2 = fbm(aP * 0.6 + vec2(11.0, 3.0) - uTime * uActivitySpeed * vec2(0.05, 0.07));","    float edge = max(uActivityContrast, 0.02);","    float activity = smoothstep(0.5 - edge, 0.5 + edge, mix(act1, act2, 0.5));","    float pattern = noise1d01 * uPatternBase + ridges * activity * activity;","    float spot = pattern * activity;","    float light = spot * uIntensity;","    light = light / (light + 1.0);","    vec3 base = mix(uColor, uColor2, activity);","    vec3 col = mix(base, vec3(1.0), clamp(light * light * uWhiteBoost, 0.0, 1.0));","    vec3 rgb = col * light * mask * uOpacity;","    float a = clamp(light * mask * uOpacity, 0.0, 1.0);","    if (a <= 0.003) discard;","    gl_FragColor = vec4(rgb, a);","}"].join("\n"),RevealLightTrail.prototype.initialize=function() {
  if(this.entity.render&&0!==this.entity.render.meshInstances.length) {
    this.material=new pc.ShaderMaterial( {
      uniqueName:"RevealLightTrailShader",attributes: {
        aPosition:pc.SEMANTIC_POSITION,aUv0:pc.SEMANTIC_TEXCOORD0
      },vertexGLSL:RevealLightTrail.VS,fragmentGLSL:RevealLightTrail.FS
    }),this.material.blendType=pc.BLEND_ADDITIVE,this.material.depthWrite=!1,this.material.cull=pc.CULLFACE_NONE,this.material.update();
    var e=this.entity.render.meshInstances[0].mesh,t=e&&e.aabb;
    if(t) {
      var i=t.getMin(),a=t.getMax();
      this._footMinX=i.x,this._footMinZ=i.z,this._footW=Math.max(a.x-i.x,1e-6),this._footD=Math.max(a.z-i.z,1e-6)
    }
    else this._footMinX=-.5,this._footMinZ=-.5,this._footW=1,this._footD=1;
    var r=this._footMinX+.5*this._footW,s=this._footMinZ+.5*this._footD,o=new pc.Entity("RevealLightTrailOverlay");
    o.addComponent("render", {
      type:"plane"
    }),o.render.material=this.material,o.render.castShadows=!1,o.render.receiveShadows=!1,this.entity.render.layers&&(o.render.layers=this.entity.render.layers.slice()),this.entity.addChild(o),o.setLocalEulerAngles(0,0,0),o.setLocalScale(this._footW,1,this._footD);
    var l=this._camEntity(),n=1;
    if(l) {
      var h=l.getPosition().clone().sub(this.entity.getPosition());
      this.entity.up.dot(h)<0&&(n=-1)
    }
    o.setLocalPosition(r,this.lift*n,s),this._overlay=o,this._mx=-1,this._my=-1,this._ptr=[.5,.5],this._optr=[.5,.5],this._hx=.5,this._hy=.5,this._hvx=0,this._hvy=0,this._seeded=!1,this._time=0,this._ray= {
      origin:new pc.Vec3,dir:new pc.Vec3
    },this._farPt=new pc.Vec3,this._invW=new pc.Mat4,this._local=new pc.Vec3,this._ptrArr=new Float32Array(4),this._aspectArr=new Float32Array(2),this._minDim=1,this._pushStaticParams(),this.material.setParameter("uOpacity",1),this._initSim(),this._active=!1,this._lastP=0;
    for(var c=this._overlay.render.meshInstances,u=0;u<c.length;u++)c[u].visible=!1;
    this._onScrollP=function(e) {
      this._lastP=e
    }
    .bind(this),window.EventBus&&EventBus.on("scroll:progress",this._onScrollP),this.app.mouse&&(this._onMouseMove=function(e) {
      this._mx=e.x,this._my=e.y
    },this.app.mouse.on(pc.EVENT_MOUSEMOVE,this._onMouseMove,this)),this.on("attr",this._pushStaticParams,this),this.on("destroy",this._cleanup,this)
  }
  else console.warn("[revealLightTrail] No render component / mesh instances — attach to the floor plane.")
},RevealLightTrail.prototype.getFadeMaterials=function() {
  return this.material?[this.material]:[]
},RevealLightTrail.prototype._camEntity=function() {
  if(this.cameraEntity&&this.cameraEntity.camera)return this.cameraEntity;
  var e=this.app.systems.camera.cameras;
  return e.length?e[e.length-1].entity:null
},RevealLightTrail.prototype._setActive=function(e) {
  if(e!==this._active) {
    this._active=e;
    var t=this._overlay&&this._overlay.render&&this._overlay.render.meshInstances;
    if(t)for(var i=0;i<t.length;i++)t[i].visible=e;
    e&&this._simShader&&(this._stepSim(!0),this._seeded=!1,this._hvx=0,this._hvy=0)
  }
},RevealLightTrail.prototype._initSim=function() {
  var e=this.app.graphicsDevice;
  if(pc.drawQuadWithShader) {
    var t=Math.max(128,Math.floor(this.simRes||512)),i=pc.PIXELFORMAT_RGBA8;
    e.textureHalfFloatRenderable&&void 0!==pc.PIXELFORMAT_RGBA16F&&(i=pc.PIXELFORMAT_RGBA16F),this._simTex=[],this._simRT=[];
    for(var a=0;a<2;a++) {
      var r=new pc.Texture(e, {
        name:"revealLightTrailField"+a,width:t,height:t,format:i,mipmaps:!1,minFilter:pc.FILTER_LINEAR,magFilter:pc.FILTER_LINEAR,addressU:pc.ADDRESS_CLAMP_TO_EDGE,addressV:pc.ADDRESS_CLAMP_TO_EDGE
      });
      this._simTex.push(r),this._simRT.push(new pc.RenderTarget( {
        colorBuffer:r,depth:!1,name:"revealLightTrailRT"+a
      }))
    }
    this._simSrc=0;
    var s= {
      aPosition:pc.SEMANTIC_POSITION
    };
    this._simShader=pc.createShaderFromCode(e,RevealLightTrail.SIM_VS,RevealLightTrail.SIM_FS,"revealLightTrailSim",s),this._texelArr=new Float32Array([1/t,1/t]),this._stepSim(!0),this._stepSim(!0)
  }
  else console.warn("[revealLightTrail] pc.drawQuadWithShader unavailable — effect disabled.")
},RevealLightTrail.prototype._stepSim=function(e,t) {
  var i=this.app.graphicsDevice,a=i.scope,r=this._simSrc,s=1-r,o=Math.pow(this.trailPersistence,60*(t||1/60));
  a.resolve("uSource").setValue(this._simTex[r]),a.resolve("uTexel").setValue(this._texelArr),a.resolve("uAspect").setValue(this._aspectArr),a.resolve("uRender").setValue(e?0:this._seeded?1:0),a.resolve("uPointer").setValue(this._ptrArr),a.resolve("uBrush").setValue(this.brushRadius/this._minDim),a.resolve("uDecay").setValue(o),a.resolve("uIgnite").setValue(this.spotIgnite),a.resolve("uDistort").setValue(this.trailDistortion),a.resolve("uSpread").setValue(this.trailBlur),a.resolve("uMaxStretch").setValue(this.maxStretch),a.resolve("uTime").setValue(this._time),a.resolve("uReset").setValue(e?1:0),i.setBlendState&&pc.BlendState&&i.setBlendState(pc.BlendState.NOBLEND),i.setDepthState&&pc.DepthState&&i.setDepthState(pc.DepthState.NODEPTH),i.setCullMode&&i.setCullMode(pc.CULLFACE_NONE),pc.drawQuadWithShader(i,this._simRT[s],this._simShader),this._simSrc=s,this.material.setParameter("uField",this._simTex[s])
},RevealLightTrail.prototype._pushStaticParams=function() {
  if(this.material) {
    var e=this.material;
    e.setParameter("uColor",[this.lightColor.r,this.lightColor.g,this.lightColor.b]),e.setParameter("uColor2",[this.lightColor2.r,this.lightColor2.g,this.lightColor2.b]),e.setParameter("uIntensity",this.intensity),e.setParameter("uWhiteBoost",this.whiteBoost),e.setParameter("uNoiseScale",this.noiseScale),e.setParameter("uNoiseSpeed",this.noiseSpeed),e.setParameter("uRidgeSharpness",this.ridgeSharpness),e.setParameter("uPatternBase",this.patternBase),e.setParameter("uMorphAmount",this.morphAmount),e.setParameter("uMorphScale",this.morphScale),e.setParameter("uMorphSpeed",this.morphSpeed),e.setParameter("uActivityScale",this.activityScale),e.setParameter("uActivitySpeed",this.activitySpeed),e.setParameter("uActivityContrast",this.activityContrast);
    var t=this.entity.getWorldTransform().getScale(),i=Math.max((this._footW||1)*t.x,1e-6),a=Math.max((this._footD||1)*t.z,1e-6);
    this._minDim=Math.min(i,a),this._aspectArr[0]=i/this._minDim,this._aspectArr[1]=a/this._minDim
  }
},RevealLightTrail.prototype._cursorHit=function() {
  if(this._mx<0)return null;
  var e=this._camEntity();
  if(!e)return null;
  e.camera.screenToWorld(this._mx,this._my,e.camera.farClip,this._farPt),this._ray.origin.copy(e.getPosition()),this._ray.dir.copy(this._farPt).sub(this._ray.origin).normalize();
  var t=this.entity.up,i=t.dot(this._ray.dir);
  if(Math.abs(i)<1e-6)return null;
  this._local.copy(this.entity.getPosition()).sub(this._ray.origin);
  var a=t.dot(this._local)/i;
  return a<0?null:(this._local.copy(this._ray.dir).mulScalar(a).add(this._ray.origin),this._invW.copy(this.entity.getWorldTransform()).invert(),this._invW.transformPoint(this._local,this._local), {
    u:(this._local.x-this._footMinX)/this._footW,v:(this._local.z-this._footMinZ)/this._footD
  })
},RevealLightTrail.prototype._noCursor=function() {
  return void 0===this._mqCoarse&&(this._mqCoarse=window.matchMedia?window.matchMedia("(pointer: coarse)"):null),this._mqCoarse&&this._mqCoarse.matches||window.innerWidth<=768
},RevealLightTrail.prototype.update=function(e) {
  if(this._simShader&&this.material) {
    var t=!this._noCursor()&&(!!window.__sceneWarmup||this._lastP>=this.activeStart&&this._lastP<=this.activeEnd);
    if(this._setActive(t),t) {
      var i=Math.min(e,.05);
      this._time+=e;
      var a=this._cursorHit();
      if(a&&!this._seeded&&(this._hx=a.u,this._hy=a.v,this._seeded=!0),a) {
        var r=pc.math.lerp(200,16,this.followLag);
        this._hvx+=(a.u-this._hx)*r*i,this._hvy+=(a.v-this._hy)*r*i
      }
      var s=Math.pow(pc.math.lerp(.78,.94,this.inertia),60*i);
      this._hvx*=s,this._hvy*=s,this._hx+=this._hvx*i,this._hy+=this._hvy*i,this._optr[0]=this._ptr[0],this._optr[1]=this._ptr[1],this._ptr[0]=this._hx,this._ptr[1]=this._hy,this._ptrArr[0]=this._ptr[0],this._ptrArr[1]=this._ptr[1],this._ptrArr[2]=this._optr[0],this._ptrArr[3]=this._optr[1],this.material.setParameter("uTime",this._time),this._stepSim(!1,e)
    }
  }
},RevealLightTrail.prototype._cleanup=function() {
  if(this._onScrollP&&window.EventBus&&(EventBus.off("scroll:progress",this._onScrollP),this._onScrollP=null),this._onMouseMove&&this.app.mouse&&(this.app.mouse.off(pc.EVENT_MOUSEMOVE,this._onMouseMove,this),this._onMouseMove=null),this._simRT) {
    for(var e=0;e<2;e++)this._simRT[e]&&this._simRT[e].destroy(),this._simTex[e]&&this._simTex[e].destroy();
    this._simRT=this._simTex=null
  }
  this._overlay&&(this._overlay.destroy(),this._overlay=null),this.material&&(this.material.destroy(),this.material=null)
};
