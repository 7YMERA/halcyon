var Spacecloud=pc.createScript("spacecloud");

Spacecloud.VEL_RANGE=2,Spacecloud.attributes.add("colorA", {
  type:"rgb",default:[.93,.95,.97],title:"Cloud Colour (light)",description:"Bright body of the clouds."
}),Spacecloud.attributes.add("colorB", {
  type:"rgb",default:[.45,.52,.6],title:"Cloud Colour (dark)",description:"Slate/shadow tone patched into the deck for contrast."
}),Spacecloud.attributes.add("shadeAmount", {
  type:"number",default:.65,min:0,max:1,title:"Dark Patch Amount",description:"How strongly the dark tone mixes in. 0 = single-colour clouds."
}),Spacecloud.attributes.add("shadeScale", {
  type:"number",default:.7,min:.1,max:3,title:"Dark Patch Scale",description:"Size of the dark patches relative to the cloud noise. Lower = broader slabs."
}),Spacecloud.attributes.add("noiseScale", {
  type:"number",default:3,min:.5,max:12,title:"Noise Scale",description:"Cloud feature size. Higher = smaller, busier puffs. Use a larger value on the NEAR parallax plane."
}),Spacecloud.attributes.add("stretch", {
  type:"number",default:2.6,min:1,max:8,title:"Horizontal Stretch",description:"Flattens every cloud into a wide horizontal bank (real decks are never round blobs). 1 = isotropic puffs; higher = flatter, longer strata."
}),Spacecloud.attributes.add("wind", {
  type:"vec2",default:[.03,.008],title:"Wind (UV/s)",description:"Drift direction/speed of the deck. Give the near plane a faster wind for parallax."
}),Spacecloud.attributes.add("timeScale", {
  type:"number",default:1,min:0,max:4,title:"Time Scale",description:"Master speed of the drift/billowing. 0 = frozen."
}),Spacecloud.attributes.add("patchIsolation", {
  type:"number",default:.8,min:0,max:1,title:"Patch Isolation",description:"Breaks the deck into distinct cloud masses with clear sky between them. 0 = one continuous field; 1 = fully separated patches."
}),Spacecloud.attributes.add("patchScale", {
  type:"number",default:.4,min:.1,max:1.5,title:"Patch Scale (× noise scale)",description:"Size of the separate masses. Lower = few huge banks; higher = many smaller clouds."
}),Spacecloud.attributes.add("patchGap", {
  type:"number",default:.5,min:0,max:1,title:"Patch Gap",description:"How much clear sky separates the patches. Higher = wider gaps, fewer clouds survive."
}),Spacecloud.attributes.add("coverBottom", {
  type:"number",default:.85,min:0,max:1,title:"Coverage Bottom",description:"Cloud amount at the BOTTOM of the plane (near Earth). 1 = solid deck."
}),Spacecloud.attributes.add("coverTop", {
  type:"number",default:.22,min:0,max:1,title:"Coverage Top",description:"Cloud amount at the TOP of the plane (space). 0 = clear."
}),Spacecloud.attributes.add("softness", {
  type:"number",default:.18,min:.01,max:.6,title:"Cloud Softness",description:"Width of the density→alpha ramp. Low = hard-edged puffs; high = misty."
}),Spacecloud.attributes.add("flipGradient", {
  type:"boolean",default:!1,title:"Flip Gradient",description:"Toggle if the dense side lands on the wrong end of your plane."
}),Spacecloud.attributes.add("edgeTop", {
  type:"number",default:.18,min:0,max:.5,title:"Edge Margin Top",description:"Alpha fades to 0 across this UV band below the top edge, so no cloud is ever clipped against space."
}),Spacecloud.attributes.add("edgeSides", {
  type:"number",default:.12,min:0,max:.5,title:"Edge Margin Sides"
}),Spacecloud.attributes.add("edgeBottom", {
  type:"number",default:0,min:0,max:.5,title:"Edge Margin Bottom",description:"0 = the dense bottom runs to the edge (plane continues below the viewport / behind Earth)."
}),Spacecloud.attributes.add("interactEnabled", {
  type:"boolean",default:!0,title:"Cursor Disturbance",description:"Master toggle for the hover interaction."
}),Spacecloud.attributes.add("cameraEntity", {
  type:"entity",title:"Camera Entity",description:"Camera used to raycast the cursor onto this plane. Falls back to the first active camera."
}),Spacecloud.attributes.add("trailRes", {
  type:"number",default:256,min:64,max:1024,title:"Trail Texture Size",description:"Resolution of the ping-pong disturbance field. 256 is plenty for smoke; read at scene load (not live)."
}),Spacecloud.attributes.add("trailDiffuse", {
  type:"number",default:.25,min:0,max:1,title:"Trail Spread",description:"Per-frame diffusion of the carved field: the disturbance blurs outward over time like settling smoke. 0 = the stroke keeps its exact shape."
}),Spacecloud.attributes.add("holeRadius", {
  type:"number",default:.16,min:.005,max:.6,title:"Erode Radius",description:"Base size of the disturbance brush (fraction of plane height). Fast strokes carve wider."
}),Spacecloud.attributes.add("holeSoft", {
  type:"number",default:.55,min:.05,max:1,title:"Erode Softness",description:"How soft the brush falloff is. 0 = hard rim; 1 = fades from the very centre."
}),Spacecloud.attributes.add("holeOrganic", {
  type:"number",default:.45,min:0,max:1,title:"Erode Churn",description:"Animated unevenness of the disturbance boundary — the smoke-like billowing of the eroded edge. 0 = clinical, smooth hole."
}),Spacecloud.attributes.add("holeNoiseScale", {
  type:"number",default:5,min:.5,max:16,title:"Erode Churn Scale",description:"Frequency of the boundary churn. Lower = big slow lobes; higher = busy tendrils."
}),Spacecloud.attributes.add("erodeWarp", {
  type:"number",default:.1,min:0,max:.35,title:"Trail Lookup Warp",description:"The disturbance field is SAMPLED through a drifting fbm-warped coordinate (the Montfort tMouse trick): the trail's silhouette goes wavy and smoky for free, and keeps re-forming over time. 0 = exact brush shape."
}),Spacecloud.attributes.add("erodeWarpScale", {
  type:"number",default:3.5,min:.5,max:12,title:"Trail Lookup Warp Scale",description:"Frequency of the lookup warp. Lower = one big smooth deformation; higher = crinkled multi-lobed edges."
}),Spacecloud.attributes.add("densityResist", {
  type:"number",default:.55,min:0,max:1,title:"Cloud Resistance",description:'The clouds resist erosion by their OWN density: wisps vanish first, thick cores hold on — so the hole follows the cloud structure instead of stamping a shape over it. The single biggest "it reacts" control.'
}),Spacecloud.attributes.add("idleFade", {
  type:"number",default:.8,min:.05,max:3,title:"Idle Fade (s)",description:"The disturbance is born from MOTION. When the cursor rests, the brush dies over this time and the clouds slowly reveal back (the field behind heals per Hold/Reform)."
}),Spacecloud.attributes.add("followLag", {
  type:"number",default:.35,min:0,max:1,title:"Follow Lag",description:"How far the disturbance TRAILS BEHIND the cursor. 0 = pinned right under the mouse (stiff chase); higher = the smoke reacts late and drags behind the stroke like heavy vapour."
}),Spacecloud.attributes.add("trailInertia", {
  type:"number",default:.55,min:0,max:1,title:"Erode Inertia",description:"Momentum of the brush head. Higher = it overshoots and keeps gliding (still carving) after the mouse stops."
}),Spacecloud.attributes.add("trailHold", {
  type:"number",default:.35,min:0,max:2,title:"Erode Hold (s)",description:"How long each carved spot stays fully open before the clouds start to reform."
}),Spacecloud.attributes.add("trailDecay", {
  type:"number",default:1.4,min:.1,max:5,title:"Erode Reform (s)",description:"How long the clouds take to heal back over a carved spot (after the Hold)."
}),Spacecloud.attributes.add("pushStrength", {
  type:"number",default:.035,min:0,max:.12,title:"Cloud Push",description:"How far the cloud matter is physically displaced away from the stroke (UV units). This is what makes it feel like a hand in smoke, not a mask."
}),Spacecloud.attributes.add("swirl", {
  type:"number",default:.6,min:0,max:2,title:"Swirl",description:"Velocity-driven curl: cloud matter rolls sideways around the stroke direction, like turbulence in the wake."
}),Spacecloud.attributes.add("rimGlow", {
  type:"number",default:.35,min:0,max:1,title:"Disturbance Rim Light",description:"Brightens the churned boundary of the disturbance so the reacting edge catches light. 0 = off."
}),Spacecloud.attributes.add("thinning", {
  type:"number",default:.5,min:0,max:1,title:"Erode Thinning",description:"How much the clouds go wispy AROUND the erased core (density loss before full erosion). Sells the smoke falloff."
}),Spacecloud.VS=["attribute vec3 aPosition;","attribute vec2 aUv0;","uniform mat4 matrix_model;","uniform mat4 matrix_viewProjection;","varying vec2 vUv0;","void main(void) {","    vUv0 = aUv0;","    gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0);","}"].join("\n"),Spacecloud.FS=["precision highp float;","varying vec2 vUv0;","uniform float uTime;","uniform float uOpacity;","uniform vec2  uWind;","uniform float uScale;","uniform float uStretch;","uniform float uPatchIso;","uniform float uPatchScale;","uniform float uPatchGap;","uniform float uAspect;","uniform vec3  uColorA;","uniform vec3  uColorB;","uniform float uShadeAmount;","uniform float uShadeScale;","uniform float uCoverBottom;","uniform float uCoverTop;","uniform float uSoftness;","uniform float uFlipGrad;","uniform float uEdgeTop;","uniform float uEdgeSides;","uniform float uEdgeBottom;","uniform sampler2D uTrailTex;","uniform vec2  uTrailTexel;","uniform float uVelRange;","uniform float uWarpAmp;","uniform float uWarpScale;","uniform float uHoleRadius;","uniform float uHoleOrganic;","uniform float uHoleNoiseScale;","uniform float uResist;","uniform float uPush;","uniform float uSwirl;","uniform float uRim;","uniform float uThin;","uniform sampler2D uNoiseTex;","float vnoise(vec2 p) {","    return texture2D(uNoiseTex, (p + 0.5) * 0.00390625).r;","}","float fbm(vec2 p) {","    float v = 0.0;","    float amp = 0.5;","    for (int i = 0; i < 5; i++) {","        v += amp * vnoise(p);","        p *= 2.0;","        amp *= 0.5;","    }","    return v;","}","void main(void) {","    vec2 uv = vUv0;","    float g = mix(uv.y, 1.0 - uv.y, uFlipGrad);","    vec2 drift = uWind * uTime;","    vec2 wOff = (vec2(fbm(uv * uWarpScale + vec2(1.7, 9.2) + uTime * 0.06),","                      fbm(uv * uWarpScale + vec2(8.3, 2.9) - uTime * 0.05)) - 0.48) * uWarpAmp * 2.0;","    float fCore = texture2D(uTrailTex, uv).r;","    wOff *= (1.0 - fCore) * (1.0 - fCore);","    float maxOff = uHoleRadius * 0.6;","    wOff *= min(1.0, maxOff / max(length(wOff), 1e-5));","    vec2 tuv = uv + wOff;","    vec4 tr = texture2D(uTrailTex, tuv);","    float fSoft = tr.r;","    vec2 vel = (tr.gb - 0.5) * uVelRange;","    vel *= smoothstep(0.03, 0.08, length(vel));","    vec2 gx = vec2(uTrailTexel.x * 2.0, 0.0);","    vec2 gy = vec2(0.0, uTrailTexel.y * 2.0);","    vec2 grad = vec2(texture2D(uTrailTex, tuv + gx).r - texture2D(uTrailTex, tuv - gx).r,","                     texture2D(uTrailTex, tuv + gy).r - texture2D(uTrailTex, tuv - gy).r);","    float gm = length(grad);","    vec2 dir = -grad / max(gm, 1e-4);","    vec2 curl = vec2(-vel.y, vel.x);","    vec2 push = (dir * 0.6 * smoothstep(0.0, 0.15, gm) + vel * 1.2 + curl * uSwirl) * fSoft;","    float churn = fbm(uv * uHoleNoiseScale + drift * 0.4 + vec2(3.1, 7.7) + uTime * 0.06);","    float fSat = clamp(fSoft * (1.0 - uHoleOrganic * 0.9 + uHoleOrganic * 1.8 * churn), 0.0, 1.2);","    vec2 p = vec2(uv.x * uAspect, uv.y * uStretch) * uScale;","    p -= vec2(push.x * uAspect, push.y * uStretch) * uScale * uPush;","    float q = fbm(p + drift * 0.35);","    float d = fbm(p + drift + (q - 0.5) * vec2(1.4, 0.5));","    float macro = fbm(p * uPatchScale + drift * 0.5 + vec2(11.3, 5.9));","    float cut   = mix(0.30, 0.62, uPatchGap);","    float mass  = smoothstep(cut, cut + 0.28, macro);","    d *= mix(1.0, mass, uPatchIso);","    float dRaw = d;","    d -= fSoft * uThin * 0.6;","    float cov = mix(uCoverBottom, uCoverTop, g);","    float th  = 1.0 - cov;","    float rampW = max(uSoftness, 1e-4) * (1.0 + fSoft * 2.5);","    float alpha = smoothstep(th, th + rampW, d);","    float s = fbm(p * uShadeScale + drift * 0.6 + vec2(31.7, 17.3));","    vec3 col = mix(uColorA, uColorB, smoothstep(0.35, 0.75, s) * uShadeAmount);","    float rim = smoothstep(0.06, 0.35, fSat) * (1.0 - smoothstep(0.35, 0.95, fSat));","    col = mix(col, min(uColorA * 1.12, vec3(1.0)), rim * uRim * churn);","    float ef = smoothstep(0.0, max(uEdgeSides, 1e-5), uv.x)","             * smoothstep(0.0, max(uEdgeSides, 1e-5), 1.0 - uv.x);","    ef *= smoothstep(0.0, max(uEdgeTop,    1e-5), 1.0 - g);","    ef *= smoothstep(0.0, max(uEdgeBottom, 1e-5), g + step(uEdgeBottom, 0.0));","    float er = smoothstep(0.10, 0.80, fSat - dRaw * uResist * 0.8);","    alpha *= 1.0 - er;","    alpha *= ef * uOpacity;","    if (alpha <= 0.003) discard;","    gl_FragColor = vec4(col, alpha);","}"].join("\n"),Spacecloud.SIM_VS=["attribute vec2 aPosition;","varying vec2 vUv0;","void main(void) {","    vUv0 = aPosition * 0.5 + 0.5;","    gl_Position = vec4(aPosition, 0.0, 1.0);","}"].join("\n"),Spacecloud.SIM_FS=["precision highp float;","varying vec2 vUv0;","uniform sampler2D uSource;","uniform vec2  uTexel;","uniform float uDt;","uniform float uHold;","uniform float uDecay;","uniform float uDiffuse;","uniform float uAspect;","uniform float uReset;","uniform vec4  uBrush;","uniform vec3  uBrushP;","uniform vec2  uBrushV;","float sdSeg(vec2 p, vec2 a, vec2 b) {","    vec2 pa = p - a;","    vec2 ba = b - a;","    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);","    return length(pa - ba * h);","}","void main(void) {","    vec4 prev = texture2D(uSource, vUv0);","    float nsum = texture2D(uSource, vUv0 + vec2(uTexel.x, 0.0)).r","               + texture2D(uSource, vUv0 - vec2(uTexel.x, 0.0)).r","               + texture2D(uSource, vUv0 + vec2(0.0, uTexel.y)).r","               + texture2D(uSource, vUv0 - vec2(0.0, uTexel.y)).r;","    float trail = mix(prev.r, nsum * 0.25, clamp(uDiffuse * uDt * 15.0, 0.0, 1.0));","    float fresh   = max(0.0, prev.a - uDt / max(uHold, 1e-3));","    float decayed = max(0.0, trail - uDt / max(uDecay, 0.05));","    trail = mix(decayed, trail, step(0.001, fresh));","    vec2 vel = mix(vec2(0.5), prev.gb, exp(-uDt / 0.5));","    float dist = sdSeg(vec2(vUv0.x * uAspect, vUv0.y),","                       vec2(uBrush.x * uAspect, uBrush.y),","                       vec2(uBrush.z * uAspect, uBrush.w));","    float x = clamp(1.0 - dist / max(uBrushP.x, 1e-4), 0.0, 1.0);","    float h = x * x * (3.0 - 2.0 * x);","    float br = uBrushP.y * pow(h, mix(2.2, 1.0, uBrushP.z));","    trail = max(trail, br);","    float bw = clamp(br * 3.0, 0.0, 1.0);","    vel   = mix(vel, uBrushV, bw);","    fresh = max(fresh, bw);","    vec4 outc = vec4(trail, vel, fresh);","    gl_FragColor = mix(outc, vec4(0.0, 0.5, 0.5, 0.0), uReset);","}"].join("\n"),Spacecloud.NOISE_RES=256,Spacecloud._noiseTex=null,Spacecloud._buildNoiseTex=function(e) {
  if(Spacecloud._noiseTex)return Spacecloud._noiseTex;
  for(var t=Spacecloud.NOISE_RES,a=Math.fround,i=new Uint8Array(t*t*4),r=0;r<t;r++)for(var s=0;s<t;s++) {
    var o=a(a(123.34*s)%1),l=a(a(456.21*r)%1),u=a(a(o*a(o+45.32))+a(l*a(l+45.32))),h=a(a(a(o+u)*a(l+u))%1),c=Math.round(255*h);
    c<0?c=0:c>255&&(c=255);
    var d=4*(r*t+s);
    i[d]=i[d+1]=i[d+2]=c,i[d+3]=255
  }
  var n=new pc.Texture(e, {
    name:"spacecloudNoise",width:t,height:t,format:pc.PIXELFORMAT_RGBA8,mipmaps:!1,minFilter:pc.FILTER_LINEAR,magFilter:pc.FILTER_LINEAR,addressU:pc.ADDRESS_REPEAT,addressV:pc.ADDRESS_REPEAT
  });
  return n.lock().set(i),n.unlock(),Spacecloud._noiseTex=n,n
},Spacecloud.prototype.initialize=function() {
  if(this.entity.render&&0!==this.entity.render.meshInstances.length) {
    this.material=new pc.ShaderMaterial( {
      uniqueName:"SpacecloudShader",attributes: {
        aPosition:pc.SEMANTIC_POSITION,aUv0:pc.SEMANTIC_TEXCOORD0
      },vertexGLSL:Spacecloud.VS,fragmentGLSL:Spacecloud.FS
    }),this.material.blendType=pc.BLEND_NORMAL,this.material.depthWrite=!1,this.material.cull=pc.CULLFACE_NONE,this.material.update(),this._time=0,this.material.setParameter("uNoiseTex",Spacecloud._buildNoiseTex(this.app.graphicsDevice)),this._pushStaticParams(),this.material.setParameter("uTime",0),this.material.setParameter("uOpacity",1),this.material.setParameter("uVelRange",Spacecloud.VEL_RANGE),this.entity.render.castShadows=!1,this.entity.render.receiveShadows=!1;
    for(var e=this.entity.render.meshInstances,t=0;t<e.length;t++)e[t].material=this.material;
    this._mx=-1,this._my=-1,this._hx=.5,this._hy=.5,this._hvx=0,this._hvy=0,this._gate=0,this._seeded=!1,this._brushSeg=new Float32Array(4),this._brushPar=new Float32Array(3),this._brushVel=new Float32Array([.5,.5]),this._ray= {
      origin:new pc.Vec3,dir:new pc.Vec3
    },this._farPt=new pc.Vec3,this._invW=new pc.Mat4,this._local=new pc.Vec3,this._moved=!1,this._stirT=1e9,this._initTrailSim(),this.app.mouse&&(this._onMouseMove=function(e) {
      this._noCursor()||(this._mx=e.x,this._my=e.y,this._moved=!0)
    },this.app.mouse.on(pc.EVENT_MOUSEMOVE,this._onMouseMove,this)),this.on("attr",this._pushStaticParams,this)
  }
  else console.warn("[spacecloud] No render component / mesh instances on entity.")
},Spacecloud.prototype._noCursor=function() {
  return void 0===this._mqCoarse&&(this._mqCoarse=window.matchMedia?window.matchMedia("(pointer: coarse)"):null),this._mqCoarse&&this._mqCoarse.matches||window.innerWidth<=768
},Spacecloud.prototype._initTrailSim=function() {
  var e=this.app.graphicsDevice;
  if(pc.drawQuadWithShader) {
    var t=Math.max(64,Math.floor(this.trailRes||256)),a=pc.PIXELFORMAT_RGBA8;
    e.textureHalfFloatRenderable&&void 0!==pc.PIXELFORMAT_RGBA16F&&(a=pc.PIXELFORMAT_RGBA16F),this._simTex=[],this._simRT=[];
    for(var i=0;i<2;i++) {
      var r=new pc.Texture(e, {
        name:"spacecloudTrail"+i,width:t,height:t,format:a,mipmaps:!1,minFilter:pc.FILTER_LINEAR,magFilter:pc.FILTER_LINEAR,addressU:pc.ADDRESS_CLAMP_TO_EDGE,addressV:pc.ADDRESS_CLAMP_TO_EDGE
      });
      this._simTex.push(r),this._simRT.push(new pc.RenderTarget( {
        colorBuffer:r,depth:!1,name:"spacecloudTrailRT"+i
      }))
    }
    this._simSrc=0;
    var s= {
      aPosition:pc.SEMANTIC_POSITION
    };
    this._simShader=pc.createShaderFromCode?pc.createShaderFromCode(e,Spacecloud.SIM_VS,Spacecloud.SIM_FS,"spacecloudTrailSim",s):new pc.Shader(e, {
      attributes:s,vshader:Spacecloud.SIM_VS,fshader:Spacecloud.SIM_FS
    }),this._texelArr=new Float32Array([1/t,1/t]),this.material.setParameter("uTrailTexel",this._texelArr),this._stepSim(0,!0),this._stepSim(0,!0)
  }
  else console.warn("[spacecloud] pc.drawQuadWithShader unavailable — cursor disturbance disabled.")
},Spacecloud.prototype._stepSim=function(e,t) {
  var a=this.app.graphicsDevice,i=a.scope,r=this._simSrc,s=1-r;
  i.resolve("uSource").setValue(this._simTex[r]),i.resolve("uTexel").setValue(this._texelArr),i.resolve("uDt").setValue(e),i.resolve("uHold").setValue(Math.max(this.trailHold,.001)),i.resolve("uDecay").setValue(Math.max(this.trailDecay,.05)),i.resolve("uDiffuse").setValue(this.trailDiffuse),i.resolve("uAspect").setValue(this._aspect||1),i.resolve("uReset").setValue(t?1:0),i.resolve("uBrush").setValue(this._brushSeg),i.resolve("uBrushP").setValue(this._brushPar),i.resolve("uBrushV").setValue(this._brushVel),a.setBlendState&&pc.BlendState&&a.setBlendState(pc.BlendState.NOBLEND),a.setDepthState&&pc.DepthState&&a.setDepthState(pc.DepthState.NODEPTH),a.setCullMode&&a.setCullMode(pc.CULLFACE_NONE),pc.drawQuadWithShader(a,this._simRT[s],this._simShader),this._simSrc=s,this.material.setParameter("uTrailTex",this._simTex[s])
},Spacecloud.prototype._pushStaticParams=function() {
  if(this.material) {
    var e=this.material;
    e.setParameter("uColorA",[this.colorA.r,this.colorA.g,this.colorA.b]),e.setParameter("uColorB",[this.colorB.r,this.colorB.g,this.colorB.b]),e.setParameter("uShadeAmount",this.shadeAmount),e.setParameter("uShadeScale",this.shadeScale),e.setParameter("uScale",this.noiseScale),e.setParameter("uStretch",this.stretch),e.setParameter("uPatchIso",this.patchIsolation),e.setParameter("uPatchScale",this.patchScale),e.setParameter("uPatchGap",this.patchGap),e.setParameter("uWind",[this.wind.x,this.wind.y]),e.setParameter("uCoverBottom",this.coverBottom),e.setParameter("uCoverTop",this.coverTop),e.setParameter("uSoftness",this.softness),e.setParameter("uFlipGrad",this.flipGradient?1:0),e.setParameter("uEdgeTop",this.edgeTop),e.setParameter("uEdgeSides",this.edgeSides),e.setParameter("uEdgeBottom",this.edgeBottom),e.setParameter("uHoleOrganic",this.holeOrganic),e.setParameter("uHoleNoiseScale",this.holeNoiseScale),e.setParameter("uWarpAmp",this.erodeWarp),e.setParameter("uWarpScale",this.erodeWarpScale),e.setParameter("uHoleRadius",this.holeRadius),e.setParameter("uResist",this.densityResist),e.setParameter("uPush",this.pushStrength),e.setParameter("uSwirl",this.swirl),e.setParameter("uRim",this.rimGlow),e.setParameter("uThin",this.thinning);
    var t=this.entity.getWorldTransform().getScale();
    this._aspect=t.z>1e-6?t.x/t.z:1,e.setParameter("uAspect",this._aspect)
  }
},Spacecloud.prototype._cursorToUv=function() {
  if(this._mx<0)return null;
  var e=this.cameraEntity&&this.cameraEntity.camera?this.cameraEntity:null;
  if(!e) {
    var t=this.app.systems.camera.cameras;
    if(!t.length)return null;
    e=t[t.length-1].entity
  }
  e.camera.screenToWorld(this._mx,this._my,e.camera.farClip,this._farPt),this._ray.origin.copy(e.getPosition()),this._ray.dir.copy(this._farPt).sub(this._ray.origin).normalize();
  var a=this.entity.up,i=a.dot(this._ray.dir);
  if(Math.abs(i)<1e-6)return null;
  this._local.copy(this.entity.getPosition()).sub(this._ray.origin);
  var r=a.dot(this._local)/i;
  return r<0?null:(this._local.copy(this._ray.dir).mulScalar(r).add(this._ray.origin),this._invW.copy(this.entity.getWorldTransform()).invert(),this._invW.transformPoint(this._local,this._local), {
    u:this._local.x+.5,v:this._local.z+.5
  })
},Spacecloud.prototype.update=function(e) {
  if(this.material&&(this._time+=e*this.timeScale,this.material.setParameter("uTime",this._time),this.interactEnabled&&this._simShader)) {
    e=Math.min(e,.05);
    var t=this._cursorToUv(),a=!!t&&t.u>-.15&&t.u<1.15&&t.v>-.15&&t.v<1.15;
    t&&!this._seeded&&(this._hx=t.u,this._hy=t.v,this._seeded=!0),this._moved?(this._stirT=0,this._moved=!1):this._stirT+=e;
    var i=this._stirT<.07;
    if(t&&i) {
      !this._wasStirring&&void 0!==this._headS&&this._headS<.02&&(this._hx=t.u,this._hy=t.v,this._hvx=0,this._hvy=0);
      var r=pc.math.lerp(260,22,this.followLag);
      this._hvx+=(t.u-this._hx)*r*e,this._hvy+=(t.v-this._hy)*r*e
    }
    this._wasStirring=i,this._brushSeg[0]=this._hx,this._brushSeg[1]=this._hy;
    var s=Math.pow(pc.math.lerp(.8,.945,this.trailInertia),60*e);
    this._hvx*=s,this._hvy*=s,this._hx+=this._hvx*e,this._hy+=this._hvy*e;
    var o=Math.sqrt(this._hvx*this._hvx+this._hvy*this._hvy),l=(a||o>.05)&&this._seeded?1:0,u=1-Math.pow(.88,60*e);
    this._gate+=(l-this._gate)*u,void 0===this._headS&&(this._headS=0);
    var h=pc.math.clamp(2.2*o*(1+1.6*this.followLag),0,1);
    h>this._headS?this._headS+=(h-this._headS)*(1-Math.pow(.7,60*e)):this._headS+=(h-this._headS)*(1-Math.exp(-e/Math.max(this.idleFade,.05))),this._brushSeg[2]=this._hx,this._brushSeg[3]=this._hy;
    var c=0;
    this._gate>.02&&this._headS>.02&&(c=this._gate*this._headS*pc.math.clamp(.35+.55*o,.35,.85)),this._brushPar[0]=this.holeRadius*pc.math.clamp(.9+.3*o,.9,1.35),this._brushPar[1]=c,this._brushPar[2]=this.holeSoft;
    var d=Math.min(1,2/Math.max(o,1e-4));
    this._brushVel[0]=pc.math.clamp(this._hvx*d/Spacecloud.VEL_RANGE*.5+.5,0,1),this._brushVel[1]=pc.math.clamp(this._hvy*d/Spacecloud.VEL_RANGE*.5+.5,0,1),this._stepSim(e,!1)
  }
},Spacecloud.prototype.destroy=function() {
  if(this._onMouseMove&&this.app.mouse&&(this.app.mouse.off(pc.EVENT_MOUSEMOVE,this._onMouseMove,this),this._onMouseMove=null),this._simRT) {
    for(var e=0;e<2;e++)this._simRT[e]&&this._simRT[e].destroy(),this._simTex[e]&&this._simTex[e].destroy();
    this._simRT=this._simTex=null
  }
};
