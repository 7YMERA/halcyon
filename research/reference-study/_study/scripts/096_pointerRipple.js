var PointerRipple=pc.createScript("pointerRipple");

PointerRipple.attributes.add("brushSize", {
  type:"number",default:.12,min:.01,max:.5,precision:4,title:"Trail Size",description:"Width of the patch dropped under the cursor (fraction of the view). Bigger = a fatter blob of fluid."
}),PointerRipple.attributes.add("trailDecay", {
  type:"number",default:.985,min:.9,max:.999,precision:3,title:"Trail Persistence",description:"How long the patch lingers before fading. Lower = fades away quickly behind the cursor; toward 1 = a long-lived smear. (Noomo trailDecay ≈ 0.995.)"
}),PointerRipple.attributes.add("spread", {
  type:"number",default:10.5,min:1,max:24,precision:2,title:"Softening",description:"How much the patch diffuses/blurs outward each frame — keeps it one cohesive shape instead of a hard stamp. (Noomo 10.5 texels.)"
}),PointerRipple.attributes.add("followLag", {
  type:"number",default:.4,min:0,max:1,precision:2,title:"Mouse Lag",description:"How far the patch TRAILS BEHIND the cursor. 0 = pinned right under the mouse; higher = it reacts late and drags behind the stroke like something heavy."
}),PointerRipple.attributes.add("inertia", {
  type:"number",default:.5,min:0,max:1,precision:2,title:"Inertia",description:"Momentum of the patch. Higher = it overshoots and keeps gliding (still drawing) after the mouse stops, then coasts to rest."
}),PointerRipple.attributes.add("speedThreshold", {
  type:"number",default:.01,min:5e-4,max:.05,precision:4,title:"Speed Threshold",description:"How fast the cursor must move before the ripple shows. LOWER = even slow movements trigger the distortion; higher = only quick flicks do. This is the per-frame stamp travel (view fractions) at which the stroke reaches full strength — it also sets how quickly the trail fades once you stop."
}),PointerRipple.attributes.add("distortion", {
  type:"number",default:.06,min:0,max:.3,precision:4,title:"Distortion",description:"How far the ripples push the background sample, in screen fractions. The main strength knob."
}),PointerRipple.attributes.add("normalStrength", {
  type:"number",default:6,min:.2,max:30,precision:2,title:"Ripple Steepness",description:"Amplifies the wave slope before it offsets the background — the fine ripple detail."
}),PointerRipple.attributes.add("maskGain", {
  type:"number",default:8,min:.5,max:40,precision:2,title:"Reveal Gain",description:"How readily a ripple becomes visible. Still water is transparent; this sets how little wave energy it takes to show the distortion."
}),PointerRipple.attributes.add("chromatic", {
  type:"number",default:.35,min:0,max:1,precision:2,title:"Chromatic",description:"Splits R/G/B across the offset for a subtle glassy rainbow fringe on the ripple edges. 0 = clean."
}),PointerRipple.attributes.add("tint", {
  type:"rgb",default:[1,1,1],title:"Tint",description:"Multiplies the refracted background. White = no colour (pure clear distortion)."
}),PointerRipple.attributes.add("opacity", {
  type:"number",default:1,min:0,max:1,precision:2,title:"Opacity",description:"Overall strength of the effect (fades the whole distortion)."
}),PointerRipple.attributes.add("interactEnabled", {
  type:"boolean",default:!0,title:"Cursor Ripple",description:"Master toggle for the mouse interaction (the sim still runs, ripples just stop being fed)."
}),PointerRipple.attributes.add("cameraEntity", {
  type:"entity",title:"Camera Entity",description:"Camera used to raycast the cursor onto this plane. Falls back to the first active camera."
}),PointerRipple.attributes.add("simRes", {
  type:"number",default:512,min:128,max:1024,precision:0,title:"Sim Resolution",description:"Resolution of the ripple field. Higher = finer, longer-reaching ripples (costlier). Read at scene load, not live."
}),PointerRipple.attributes.add("activeStart", {
  type:"number",default:0,min:0,max:1,precision:3,title:"Active From",description:"Scroll progress where the effect wakes (grab + sim resume). Set a little BEFORE any shaderFade fade-in so the grab is already warm when it becomes visible. 0 with Active To 1 = always on (old behaviour)."
}),PointerRipple.attributes.add("activeEnd", {
  type:"number",default:1,min:0,max:1,precision:3,title:"Active To",description:"Scroll progress where the effect shuts off again and the scene-colour grab is released."
}),PointerRipple.SIM_VS=["attribute vec2 aPosition;","varying vec2 vUv0;","void main(void) {","    vUv0 = aPosition * 0.5 + 0.5;","    gl_Position = vec4(aPosition, 0.0, 1.0);","}"].join("\n"),PointerRipple.SIM_FS=["precision highp float;","varying vec2 vUv0;","uniform sampler2D uSource;","uniform vec2  uTexel;","uniform vec2  uAspect;","uniform float uRender;","uniform vec4  uPointer;","uniform float uBrush;","uniform float uDecay;","uniform float uSpread;","uniform float uMoveGate;","uniform float uReset;","void main(void) {","    vec2 uv = vUv0;","    float prev = texture2D(uSource, uv).x;","    vec3 e = vec3(uSpread * uTexel, 0.0);","    float intensity = (prev","        + texture2D(uSource, uv + e.xz).x","        + texture2D(uSource, uv - e.xz).x","        + texture2D(uSource, uv + e.zy).x","        + texture2D(uSource, uv - e.zy).x) * 0.2 * uDecay;","    if (uRender > 0.5) {","        vec2 pA  = uPointer.xy * uAspect;","        vec2 oPA = uPointer.zw * uAspect;","        vec2 fragA = uv * uAspect;","        vec2 po = pA - oPA;","        float lpo = length(po);","        float d;","        if (lpo < 1e-4) {","            d = distance(fragA, pA);","        } else {","            vec2 npo = po / lpo;","            vec2 to  = fragA - oPA;","            float pd = clamp(dot(to, npo), 0.0, lpo);","            d = distance(fragA, oPA + npo * pd);","        }","        float stroke = smoothstep(uBrush, uBrush * 0.5, d)","                     * smoothstep(0.0, max(uMoveGate, 1e-5), lpo);","        intensity = max(intensity, stroke);","    }","    intensity = clamp(intensity, 0.0, 1.0);","    gl_FragColor = mix(vec4(intensity, prev, 0.0, 1.0), vec4(0.0), uReset);","}"].join("\n"),PointerRipple.VS=["attribute vec3 aPosition;","attribute vec2 aUv0;","uniform mat4 matrix_model;","uniform mat4 matrix_viewProjection;","varying vec2 vUv0;","void main(void) {","    vUv0 = aUv0;","    gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0);","}"].join("\n"),PointerRipple.FS=["precision highp float;","varying vec2 vUv0;","uniform sampler2D uSceneColorMap;","uniform vec4  uScreenSize;","uniform sampler2D uField;","uniform vec2  uFieldTexel;","uniform float uDistort;","uniform float uNormalStrength;","uniform float uMaskGain;","uniform float uChromatic;","uniform vec3  uTint;","uniform float uOpacity;","uniform float uPeak;","void main(void) {","    vec2 uv = vUv0;","    vec2 e  = uFieldTexel;","    float hl = texture2D(uField, uv - vec2(e.x, 0.0)).x;","    float hr = texture2D(uField, uv + vec2(e.x, 0.0)).x;","    float ht = texture2D(uField, uv - vec2(0.0, e.y)).x;","    float hb = texture2D(uField, uv + vec2(0.0, e.y)).x;","    vec2 grad = vec2(hr - hl, hb - ht) * uNormalStrength;","    float h = texture2D(uField, uv).x;","    vec2 screenUv = gl_FragCoord.xy * uScreenSize.zw;","    vec2 off = grad * uDistort;","    vec2 cd = off * uChromatic;","    vec3 bg;","    bg.r = texture2D(uSceneColorMap, screenUv + off + cd).r;","    bg.g = texture2D(uSceneColorMap, screenUv + off).g;","    bg.b = texture2D(uSceneColorMap, screenUv + off - cd).b;","    float mask = clamp(h * uMaskGain, 0.0, 1.0);","    float a = mask * uPeak * uOpacity;","    if (a <= 0.003) discard;","    gl_FragColor = vec4(bg * uTint, a);","}"].join("\n"),PointerRipple.prototype.initialize=function() {
  if(this.entity.render&&0!==this.entity.render.meshInstances.length) {
    this._cams=this.app.root.findComponents("camera"),this._grabOn=!1,this.material=new pc.ShaderMaterial( {
      uniqueName:"PointerRippleShader",attributes: {
        aPosition:pc.SEMANTIC_POSITION,aUv0:pc.SEMANTIC_TEXCOORD0
      },vertexGLSL:PointerRipple.VS,fragmentGLSL:PointerRipple.FS
    }),this.material.blendType=pc.BLEND_NORMAL,this.material.depthWrite=!1,this.material.cull=pc.CULLFACE_NONE,this.material.update(),this._mx=-1,this._my=-1,this._ptr=[.5,.5],this._optr=[.5,.5],this._render=0,this._hx=.5,this._hy=.5,this._hvx=0,this._hvy=0,this._seeded=!1,this._ray= {
      origin:new pc.Vec3,dir:new pc.Vec3
    },this._farPt=new pc.Vec3,this._invW=new pc.Mat4,this._local=new pc.Vec3,this._ptrArr=new Float32Array(4),this._aspectArr=new Float32Array(2),this._pushStaticParams(),this.material.setParameter("uOpacity",1),this.entity.render.castShadows=!1,this.entity.render.receiveShadows=!1;
    for(var e=this.entity.render.meshInstances,t=0;t<e.length;t++)e[t].material=this.material;
    this._initSim(),this._active=!1,this._lastP=0;
    for(var i=0;i<e.length;i++)e[i].visible=!1;
    this._onScrollP=function(e) {
      this._lastP=e
    }
    .bind(this),window.EventBus&&EventBus.on("scroll:progress",this._onScrollP),this.app.mouse&&(this._onMouseMove=function(e) {
      this._mx=e.x,this._my=e.y
    },this.app.mouse.on(pc.EVENT_MOUSEMOVE,this._onMouseMove,this)),this.on("attr",this._pushStaticParams,this)
  }
  else console.warn("[pointerRipple] No render component / mesh instances on entity.")
},PointerRipple.prototype._setGrab=function(e) {
  e!==this._grabOn&&(this._grabOn=e,this._cams.forEach((function(t) {
    t.requestSceneColorMap(e)
  })))
},PointerRipple.prototype._setActive=function(e) {
  if(e!==this._active) {
    this._active=e,this._setGrab(e);
    var t=this.entity.render&&this.entity.render.meshInstances;
    if(t)for(var i=0;i<t.length;i++)t[i].visible=e;
    e&&this._simShader&&(this._stepSim(0,!0),this._seeded=!1,this._hvx=0,this._hvy=0,this._render=0)
  }
},PointerRipple.prototype._initSim=function() {
  var e=this.app.graphicsDevice;
  if(pc.drawQuadWithShader) {
    var t=Math.max(128,Math.floor(this.simRes||512)),i=pc.PIXELFORMAT_RGBA8;
    e.textureHalfFloatRenderable&&void 0!==pc.PIXELFORMAT_RGBA16F&&(i=pc.PIXELFORMAT_RGBA16F),this._simTex=[],this._simRT=[];
    for(var r=0;r<2;r++) {
      var s=new pc.Texture(e, {
        name:"pointerRippleField"+r,width:t,height:t,format:i,mipmaps:!1,minFilter:pc.FILTER_LINEAR,magFilter:pc.FILTER_LINEAR,addressU:pc.ADDRESS_CLAMP_TO_EDGE,addressV:pc.ADDRESS_CLAMP_TO_EDGE
      });
      this._simTex.push(s),this._simRT.push(new pc.RenderTarget( {
        colorBuffer:s,depth:!1,name:"pointerRippleRT"+r
      }))
    }
    this._simSrc=0;
    var a= {
      aPosition:pc.SEMANTIC_POSITION
    };
    this._simShader=pc.createShaderFromCode(e,PointerRipple.SIM_VS,PointerRipple.SIM_FS,"pointerRippleSim",a),this._texelArr=new Float32Array([1/t,1/t]),this.material.setParameter("uFieldTexel",this._texelArr),this._stepSim(0,!0),this._stepSim(0,!0)
  }
  else console.warn("[pointerRipple] pc.drawQuadWithShader unavailable — ripple disabled.")
},PointerRipple.prototype._stepSim=function(e,t) {
  var i=this.app.graphicsDevice,r=i.scope,s=this._simSrc,a=1-s;
  r.resolve("uSource").setValue(this._simTex[s]),r.resolve("uTexel").setValue(this._texelArr),r.resolve("uAspect").setValue(this._aspectArr),r.resolve("uRender").setValue(t?0:this._render),r.resolve("uPointer").setValue(this._ptrArr),r.resolve("uBrush").setValue(this.brushSize),r.resolve("uDecay").setValue(this.trailDecay),r.resolve("uSpread").setValue(this.spread),r.resolve("uMoveGate").setValue(this.speedThreshold),r.resolve("uReset").setValue(t?1:0),i.setBlendState&&pc.BlendState&&i.setBlendState(pc.BlendState.NOBLEND),i.setDepthState&&pc.DepthState&&i.setDepthState(pc.DepthState.NODEPTH),i.setCullMode&&i.setCullMode(pc.CULLFACE_NONE),pc.drawQuadWithShader(i,this._simRT[a],this._simShader),this._simSrc=a,this.material.setParameter("uField",this._simTex[a])
},PointerRipple.prototype._pushStaticParams=function() {
  if(this.material) {
    var e=this.material;
    e.setParameter("uDistort",this.distortion),e.setParameter("uNormalStrength",this.normalStrength),e.setParameter("uMaskGain",this.maskGain),e.setParameter("uChromatic",this.chromatic),e.setParameter("uTint",[this.tint.r,this.tint.g,this.tint.b]),e.setParameter("uPeak",this.opacity);
    var t=this.entity.getWorldTransform().getScale(),i=t.z>1e-6?t.x/t.z:1;
    this._aspectArr=this._aspectArr||new Float32Array(2),i>=1?(this._aspectArr[0]=i,this._aspectArr[1]=1):(this._aspectArr[0]=1,this._aspectArr[1]=1/i)
  }
},PointerRipple.prototype._cursorToUv=function() {
  if(this._mx<0)return null;
  var e=this.cameraEntity&&this.cameraEntity.camera?this.cameraEntity:null;
  if(!e) {
    var t=this.app.systems.camera.cameras;
    if(!t.length)return null;
    e=t[t.length-1].entity
  }
  e.camera.screenToWorld(this._mx,this._my,e.camera.farClip,this._farPt),this._ray.origin.copy(e.getPosition()),this._ray.dir.copy(this._farPt).sub(this._ray.origin).normalize();
  var i=this.entity.up,r=i.dot(this._ray.dir);
  if(Math.abs(r)<1e-6)return null;
  this._local.copy(this.entity.getPosition()).sub(this._ray.origin);
  var s=i.dot(this._local)/r;
  return s<0?null:(this._local.copy(this._ray.dir).mulScalar(s).add(this._ray.origin),this._invW.copy(this.entity.getWorldTransform()).invert(),this._invW.transformPoint(this._local,this._local), {
    u:this._local.x+.5,v:this._local.z+.5
  })
},PointerRipple.prototype._noCursor=function() {
  return void 0===this._mqCoarse&&(this._mqCoarse=window.matchMedia?window.matchMedia("(pointer: coarse)"):null),this._mqCoarse&&this._mqCoarse.matches||window.innerWidth<=768
},PointerRipple.prototype.update=function(e) {
  if(this._simShader) {
    var t=!this._noCursor()&&(!!window.__sceneWarmup||this._lastP>=this.activeStart&&this._lastP<=this.activeEnd);
    if(this._setActive(t),t) {
      var i=Math.min(e,.05),r=this.interactEnabled?this._cursorToUv():null;
      if(r&&!this._seeded&&(this._hx=r.u,this._hy=r.v,this._seeded=!0),r) {
        var s=pc.math.lerp(200,16,this.followLag);
        this._hvx+=(r.u-this._hx)*s*i,this._hvy+=(r.v-this._hy)*s*i
      }
      var a=Math.pow(pc.math.lerp(.78,.94,this.inertia),60*i);
      this._hvx*=a,this._hvy*=a,this._hx+=this._hvx*i,this._hy+=this._hvy*i,this._optr[0]=this._ptr[0],this._optr[1]=this._ptr[1],this._ptr[0]=this._hx,this._ptr[1]=this._hy,this._render=this._seeded?1:0,this._ptrArr[0]=this._ptr[0],this._ptrArr[1]=this._ptr[1],this._ptrArr[2]=this._optr[0],this._ptrArr[3]=this._optr[1],this._stepSim(e,!1)
    }
  }
},PointerRipple.prototype.destroy=function() {
  if(this._setGrab(!1),this._onScrollP&&window.EventBus&&(EventBus.off("scroll:progress",this._onScrollP),this._onScrollP=null),this._onMouseMove&&this.app.mouse&&(this.app.mouse.off(pc.EVENT_MOUSEMOVE,this._onMouseMove,this),this._onMouseMove=null),this._simRT) {
    for(var e=0;e<2;e++)this._simRT[e]&&this._simRT[e].destroy(),this._simTex[e]&&this._simTex[e].destroy();
    this._simRT=this._simTex=null
  }
};
