var DustLight=pc.createScript("dustLight");

DustLight.TRAIL_LEN=16,DustLight.attributes.add("particleCount", {
  type:"number",default:300,min:1,max:4e3,precision:0,title:"Particle Count",description:"How many dust motes."
}),DustLight.attributes.add("height", {
  type:"number",default:6,min:.1,title:"Rise Height",description:"How far the motes travel up (local Y) before they have fully faded."
}),DustLight.attributes.add("bottomSize", {
  type:"vec2",default:[2,2],title:"Bottom Area (X, Z)",description:"Footprint where the motes are born (world units, before entity scale)."
}),DustLight.attributes.add("topSize", {
  type:"vec2",default:[5,5],title:"Top Area (X, Z)",description:"Footprint the motes fan out to at the top. Larger than bottom = spreads upward; smaller = converges."
}),DustLight.attributes.add("bottomBias", {
  type:"number",default:2,min:1,max:6,title:"Bottom Density",description:"Higher = motes cluster (and linger) lower, so it looks denser near the ground. 1 = even top-to-bottom."
}),DustLight.attributes.add("speed", {
  type:"number",default:.15,min:0,max:2,title:"Rise Speed",description:"How fast the motes travel up (life cycles per second). 0 = frozen."
}),DustLight.attributes.add("wander", {
  type:"number",default:.3,min:0,max:5,title:"Path Wander",description:"Amplitude of the random sideways drift as a mote rises (world units)."
}),DustLight.attributes.add("wanderFreq", {
  type:"number",default:1,min:.1,max:6,title:"Wander Frequency",description:"How many sideways swings a mote makes over its rise. Higher = twitchier path."
}),DustLight.attributes.add("fadeIn", {
  type:"number",default:.1,min:.001,max:.5,title:"Fade In",description:"Fraction of the rise over which a mote fades in at the bottom."
}),DustLight.attributes.add("fadeStart", {
  type:"number",default:.55,min:0,max:1,title:"Fade Out Start",description:"Fraction of the rise where motes start fading out (fully gone at the top)."
}),DustLight.attributes.add("particleSize", {
  type:"number",default:.06,min:.001,max:1,title:"Particle Size",description:"Diameter of each mote (world units)."
}),DustLight.attributes.add("sizeTopScale", {
  type:"number",default:.6,min:.05,max:3,title:"Size At Top (×)",description:"Mote size multiplier by the time it reaches the top (shrink/grow as it rises)."
}),DustLight.attributes.add("particleColor", {
  type:"rgb",default:[1,.95,.8],title:"Particle Colour"
}),DustLight.attributes.add("brightness", {
  type:"number",default:1.5,min:0,max:10,title:"Brightness",description:"Overall emissive strength of the motes."
}),DustLight.attributes.add("twinkle", {
  type:"number",default:.3,min:0,max:1,title:"Twinkle",description:"How much each mote flickers in brightness over time."
}),DustLight.attributes.add("chromatic", {
  type:"number",default:0,min:0,max:.5,precision:3,title:"Chromatic Aberration",description:"Radially splits each mote's red/blue edges for a lens-fringe / prism look. 0 = off (crisp). Fraction of the mote radius the channels separate by — keep small (0.05–0.2)."
}),DustLight.attributes.add("mouseInteraction", {
  type:"boolean",default:!1,title:"Mouse Push",description:"Let the cursor shove the dust motes as it passes near them. Off = the dust ignores the mouse entirely."
}),DustLight.attributes.add("mousePush", {
  type:"number",default:.6,min:0,max:5,title:"Push Strength",description:"How far the cursor displaces the motes (world units, before entity scale)."
}),DustLight.attributes.add("mouseRadius", {
  type:"number",default:1.5,min:.1,max:200,title:"Push Radius",description:"How close the cursor must pass (world units) to affect a mote."
}),DustLight.attributes.add("trailTime", {
  type:"number",default:.9,min:.05,max:4,precision:2,title:"Wake Duration (s)",description:'How long the cursor\'s wake lingers after it has moved on. THIS is the "settling" feel — longer = the dust keeps drifting after the cursor leaves. Short (0.2) = snappy, long (2.0) = smoky.'
}),DustLight.attributes.add("trailSpacing", {
  type:"number",default:.08,min:0,max:1,precision:3,title:"Wake Sample Spacing",description:"Minimum cursor travel (world units) before a new sample is recorded. Larger = a coarser, longer wake for the same number of samples. 0 = record every frame."
}),DustLight.attributes.add("trailFadeIn", {
  type:"number",default:.15,min:0,max:1,precision:2,title:"Wake Fade-In (s)",description:'Each wake sample ramps up to full strength over this many seconds instead of appearing at once. Cures the visible position "pop" when the cursor moves slowly (samples land sparsely); too high makes the wake feel laggy behind the cursor.'
}),DustLight.attributes.add("pushAlong", {
  type:"number",default:1,min:0,max:2,precision:2,title:"Push: Along stroke",description:'Shoves motes in the DIRECTION THE CURSOR IS TRAVELLING. This is the ingredient that kills the "circular blast" look — keep it dominant.'
}),DustLight.attributes.add("pushSwirl", {
  type:"number",default:.4,min:0,max:2,precision:2,title:"Push: Swirl",description:"Adds a sideways curl perpendicular to the stroke, so the wake rolls instead of shoving flatly. Small amounts read as turbulence."
}),DustLight.attributes.add("pushOut", {
  type:"number",default:.25,min:0,max:2,precision:2,title:"Push: Outward",description:"The OLD radial away-from-cursor push, kept only as a garnish so motes don't pile up on the cursor line. Turning this up re-creates the ugly symmetric bubble — keep it low."
}),DustLight.attributes.add("mouseSmoothing", {
  type:"number",default:.35,min:.01,max:1,title:"Cursor Smoothing",description:"Easing of the raw cursor before it is sampled into the wake. Lower = more lag/springiness."
}),DustLight.attributes.add("cameraEntity", {
  type:"entity",title:"Camera (optional)",description:"Camera used to project the cursor. Auto-detected if left empty."
}),DustLight.attributes.add("startProgress", {
  type:"number",default:0,min:0,max:1,precision:4,title:"Visible: progress START"
}),DustLight.attributes.add("endProgress", {
  type:"number",default:1,min:0,max:1,precision:4,title:"Visible: progress END"
}),DustLight.attributes.add("progressFade", {
  type:"number",default:0,min:0,max:.5,precision:4,title:"Visible: edge fade (progress)",description:"Eases the whole effect in/out at the START and END edges so it never pops. 0 = hard cut."
}),DustLight.VS=["#define TRAIL_LEN "+DustLight.TRAIL_LEN,"attribute vec3 aPart;","attribute vec2 aCorner;","uniform mat4 matrix_model;","uniform mat4 matrix_view;","uniform mat4 matrix_viewProjection;","uniform float uTime;","uniform float uSpeed;","uniform float uHeight;","uniform vec2  uBottomSize;","uniform vec2  uTopSize;","uniform float uBottomBias;","uniform float uWander;","uniform float uWanderFreq;","uniform float uFadeIn;","uniform float uFadeStart;","uniform float uSize;","uniform float uSizeTopScale;","uniform vec3  uTrailOrigin[TRAIL_LEN];","uniform vec3  uTrailDir[TRAIL_LEN];","uniform vec3  uTrailVel[TRAIL_LEN];","uniform float uTrailAge[TRAIL_LEN];","uniform float uMousePush;","uniform float uMouseRadius;","uniform float uTrailRamp;","uniform float uPushAlong;","uniform float uPushSwirl;","uniform float uPushOut;","varying vec2  vCorner;","varying float vSeed;","varying float vFade;","const float TAU = 6.2831853;","float hash(float n) { return fract(sin(n) * 43758.5453); }","vec3 trailForce(vec3 p) {","    vec3 force = vec3(0.0);","    for (int i = 0; i < TRAIL_LEN; i++) {","        float age = uTrailAge[i];","        if (age >= 1.0) continue;","        vec3  o    = uTrailOrigin[i];","        vec3  d    = uTrailDir[i];","        vec3  toP  = p - o;","        vec3  clos = o + d * dot(toP, d);","        vec3  away = p - clos;","        float dist = length(away);","        float infl = exp(-(dist * dist) / (uMouseRadius * uMouseRadius));","        if (infl < 0.001) continue;","        float w = 1.0 - age;","        w = w * w;","        w *= smoothstep(0.0, uTrailRamp, age);","        vec3 along = uTrailVel[i];","        vec3 swirl = cross(along, d);","        float sl = length(swirl);","        swirl = sl > 1e-4 ? swirl / sl : vec3(0.0);","        vec3 outward = dist > 1e-4 ? away / dist : vec3(0.0, 1.0, 0.0);","        vec3 dir = along * uPushAlong + swirl * uPushSwirl + outward * uPushOut;","        float dl = length(dir);","        if (dl < 1e-4) continue;","        force += (dir / dl) * (infl * w);","    }","    return force * uMousePush;","}","void main(void) {","    float seed = aPart.x;","    float u = fract(seed + uTime * uSpeed);","    float h = pow(u, uBottomBias);","    float y = h * uHeight;","    vec2 fp = mix(uBottomSize, uTopSize, h);","    float wpx = hash(seed * 13.13) * TAU;","    float wpz = hash(seed * 7.77) * TAU;","    float amp = uWander * (0.25 + h);","    float wx = (sin(u * uWanderFreq * TAU + wpx) + 0.5 * sin(u * uWanderFreq * 2.3 * TAU + wpx * 1.7)) * amp;","    float wz = (cos(u * uWanderFreq * TAU + wpz) + 0.5 * cos(u * uWanderFreq * 1.9 * TAU + wpz * 1.3)) * amp;","    vec3 pos = vec3(aPart.y * fp.x + wx, y, aPart.z * fp.y + wz);","    if (uMousePush > 0.0) {","        pos += trailForce(pos);","    }","    vec4 wp = matrix_model * vec4(pos, 1.0);","    vec3 right = vec3(matrix_view[0][0], matrix_view[1][0], matrix_view[2][0]);","    vec3 up    = vec3(matrix_view[0][1], matrix_view[1][1], matrix_view[2][1]);","    float sz = uSize * mix(1.0, uSizeTopScale, h) * (0.6 + 0.8 * hash(seed * 3.3));","    vec3 fw = wp.xyz + (right * aCorner.x + up * aCorner.y) * sz;","    gl_Position = matrix_viewProjection * vec4(fw, 1.0);","    vCorner = aCorner; vSeed = seed;","    vFade = smoothstep(0.0, max(uFadeIn, 0.0001), u) * (1.0 - smoothstep(uFadeStart, 1.0, u));","}"].join("\n"),DustLight.FS=["precision highp float;","uniform vec3  uColor;","uniform float uTime;","uniform float uBrightness;","uniform float uTwinkle;","uniform float uOpacity;","uniform float uChroma;","varying vec2  vCorner;","varying float vSeed;","varying float vFade;","float ef_soft(float r) { return (r < 1.0) ? pow(1.0 - r, 2.0) : 0.0; }","void main(void) {","    float d = length(vCorner);","    float twinkle = 1.0 - uTwinkle * (0.5 + 0.5 * sin(uTime * 3.0 + vSeed * 40.0));","    float base = twinkle * vFade * uOpacity;","    vec2 off = vec2(uChroma, 0.0);","    float sR = ef_soft(length(vCorner - off));","    float sG = ef_soft(d);","    float sB = ef_soft(length(vCorner + off));","    if (sR + sG + sB <= 0.0) discard;","    vec3 rgb = uColor * sG;","    rgb.r += max(sR - sG, 0.0);","    rgb.b += max(sB - sG, 0.0);","    rgb *= base * uBrightness;","    float a = max(sG, max(sR, sB)) * base;","    gl_FragColor = vec4(rgb, a);","}"].join("\n"),DustLight.prototype.initialize=function() {
  this._time=0,this._active=!0,this._opacity=1,this._camera=null,this._hasMouse=!1,this._mouseReady=!1,this._mx=0,this._my=0,this._smOrigin=new pc.Vec3,this._smDir=new pc.Vec3(0,0,1),this._nearW=new pc.Vec3,this._farW=new pc.Vec3,this._oLocal=new pc.Vec3,this._fLocal=new pc.Vec3,this._invMat=new pc.Mat4;
  var t=DustLight.TRAIL_LEN;
  this._trailOrigin=new Float32Array(3*t),this._trailDir=new Float32Array(3*t),this._trailVel=new Float32Array(3*t),this._trailAge=new Float32Array(t),this._trailBorn=new Float32Array(t);
  for(var e=0;e<t;e++)this._trailAge[e]=1,this._trailBorn[e]=-1e9;
  this._trailHead=0,this._ref=new pc.Vec3,this._prevRef=new pc.Vec3,this._hasPrevRef=!1,this._vel=new pc.Vec3,this.app.mouse&&(this._onMouseMove=function(t) {
    this._mx=t.x,this._my=t.y,this._hasMouse=!0
  }
  .bind(this),this.app.mouse.on(pc.EVENT_MOUSEMOVE,this._onMouseMove,this),this.on("destroy",(function() {
    this.app.mouse.off(pc.EVENT_MOUSEMOVE,this._onMouseMove,this)
  }),this)),this._build(),this._progressHandler=this._onProgress.bind(this),EventBus.on("scroll:progress",this._progressHandler),this._onProgress(0);
  var i= {
    particleCount:1
  };
  this.on("attr",(function(t) {
    i[t]?this._build():this._pushParams()
  }),this),this.on("destroy",(function() {
    this._progressHandler&&EventBus.off("scroll:progress",this._progressHandler)
  }),this),this.on("disable",(function() {
    this._setVisible(!1)
  }),this),this.on("enable",(function() {
    this._setVisible(!0)
  }),this),this.on("destroy",this._teardown,this)
},DustLight.prototype.update=function(t) {
  this._time+=t,this._mat&&this._mat.setParameter("uTime",this._time),this._updateMouse(t)
},DustLight.prototype._updateMouse=function(t) {
  var e=0;
  if(this.mouseInteraction&&this._hasMouse) {
    this._camera&&this._camera.camera||(this._camera=this._findCamera());
    var i=this._camera&&this._camera.camera;
    if(i) {
      if(i.screenToWorld(this._mx,this._my,i.nearClip,this._nearW),i.screenToWorld(this._mx,this._my,i.farClip,this._farW),this._invMat.copy(this.entity.getWorldTransform()).invert(),this._invMat.transformPoint(this._nearW,this._oLocal),this._invMat.transformPoint(this._farW,this._fLocal),this._fLocal.sub(this._oLocal).normalize(),this._mouseReady) {
        var s=1-Math.pow(1-this.mouseSmoothing,60*t);
        this._smOrigin.lerp(this._smOrigin,this._oLocal,s),this._smDir.lerp(this._smDir,this._fLocal,s).normalize()
      }
      else this._smOrigin.copy(this._oLocal),this._smDir.copy(this._fLocal),this._mouseReady=!0;
      this._recordTrailSample(),e=this.mousePush
    }
  }
  this._ageTrail(),this._applyMouseUniforms(e)
},DustLight.prototype._recordTrailSample=function() {
  var t=-this._smOrigin.dot(this._smDir);
  if(this._ref.copy(this._smDir).mulScalar(t).add(this._smOrigin),!this._hasPrevRef)return this._prevRef.copy(this._ref),void(this._hasPrevRef=!0);
  this._vel.sub2(this._ref,this._prevRef);
  var e=this._vel.length();
  if(!(e<Math.max(this.trailSpacing,1e-5))) {
    this._vel.mulScalar(1/e);
    var i=this._trailHead;
    this._trailOrigin[3*i]=this._smOrigin.x,this._trailOrigin[3*i+1]=this._smOrigin.y,this._trailOrigin[3*i+2]=this._smOrigin.z,this._trailDir[3*i]=this._smDir.x,this._trailDir[3*i+1]=this._smDir.y,this._trailDir[3*i+2]=this._smDir.z,this._trailVel[3*i]=this._vel.x,this._trailVel[3*i+1]=this._vel.y,this._trailVel[3*i+2]=this._vel.z,this._trailBorn[i]=this._time,this._trailHead=(this._trailHead+1)%DustLight.TRAIL_LEN,this._prevRef.copy(this._ref)
  }
},DustLight.prototype._ageTrail=function() {
  for(var t=Math.max(this.trailTime,.001),e=0;e<DustLight.TRAIL_LEN;e++) {
    var i=(this._time-this._trailBorn[e])/t;
    this._trailAge[e]=i<1?i:1
  }
},DustLight.prototype._applyMouseUniforms=function(t) {
  if(this._mat) {
    var e=this._mat;
    e.setParameter("uMousePush",t),e.setParameter("uMouseRadius",this.mouseRadius);
    var i=Math.min(Math.max(this.trailFadeIn/Math.max(this.trailTime,.001),1e-4),1);
    e.setParameter("uTrailRamp",i),e.setParameter("uPushAlong",this.pushAlong),e.setParameter("uPushSwirl",this.pushSwirl),e.setParameter("uPushOut",this.pushOut),e.setParameter("uTrailOrigin[0]",this._trailOrigin),e.setParameter("uTrailDir[0]",this._trailDir),e.setParameter("uTrailVel[0]",this._trailVel),e.setParameter("uTrailAge[0]",this._trailAge)
  }
},DustLight.prototype._findCamera=function() {
  if(this.cameraEntity&&this.cameraEntity.camera)return this.cameraEntity;
  var t=this.app.root.findComponents("camera");
  return t.length?t[0].entity:null
},DustLight.prototype._onProgress=function(t) {
  var e,i=this.startProgress,s=this.endProgress,a=this.progressFade;
  e=t<i||t>s?0:a<=0?1:(e=Math.max(0,Math.min(1,Math.min((t-i)/a,(s-t)/a))))*e*(3-2*e),this._opacity=e,this._mat&&this._mat.setParameter("uOpacity",e)
},DustLight.prototype._build=function() {
  this._teardown();
  var t=this.app.graphicsDevice,e=this.app.scene.layers.getLayerByName("World")||this.app.scene.layers.layerList[0];
  if(e) {
    this._layer=e,this._mat=new pc.ShaderMaterial( {
      uniqueName:"DustLightParticle",attributes: {
        aPart:pc.SEMANTIC_POSITION,aCorner:pc.SEMANTIC_TEXCOORD0
      },vertexGLSL:DustLight.VS,fragmentGLSL:DustLight.FS
    }),this._configMaterial(this._mat);
    for(var i=Math.max(1,Math.round(this.particleCount)),s=[],a=[],r=[],o=0,n=[[-1,-1],[1,-1],[1,1],[-1,1]],h=0;h<i;h++) {
      for(var u=this._hash(12.9898*h+1.7),l=this._hash(78.233*h+3.1)-.5,m=this._hash(37.719*h+9.4)-.5,d=0;d<4;d++)s.push(u,l,m),a.push(n[d][0],n[d][1]);
      r.push(o,o+1,o+2,o,o+2,o+3),o+=4
    }
    this._mesh=this._makeMesh(t,s,a,r);
    var p=new pc.MeshInstance(this._mesh,this._mat,this.entity);
    p.cull=!1,this._meshInstances=[p],e.addMeshInstances(this._meshInstances),this._setVisible(this._active),this._pushParams()
  }
  else console.warn("[dustLight] No layer to draw into.")
},DustLight.prototype._setVisible=function(t) {
  if(this._active=t,this._meshInstances)for(var e=0;e<this._meshInstances.length;e++)this._meshInstances[e].visible=t
},DustLight.prototype._configMaterial=function(t) {
  t.blendType=pc.BLEND_ADDITIVE,t.depthWrite=!1,t.depthTest=!0,t.cull=pc.CULLFACE_NONE,t.update()
},DustLight.prototype._makeMesh=function(t,e,i,s) {
  var a=new pc.Mesh(t);
  return a.setPositions(e,3),a.setUvs(0,i),a.setIndices(s),a.update(pc.PRIMITIVE_TRIANGLES),a
},DustLight.prototype._pushParams=function() {
  if(this._mat) {
    var t=this._mat;
    t.setParameter("uSpeed",this.speed),t.setParameter("uHeight",this.height),t.setParameter("uBottomSize",[this.bottomSize.x,this.bottomSize.y]),t.setParameter("uTopSize",[this.topSize.x,this.topSize.y]),t.setParameter("uBottomBias",this.bottomBias),t.setParameter("uWander",this.wander),t.setParameter("uWanderFreq",this.wanderFreq),t.setParameter("uFadeIn",this.fadeIn),t.setParameter("uFadeStart",this.fadeStart),t.setParameter("uSize",this.particleSize),t.setParameter("uSizeTopScale",this.sizeTopScale),t.setParameter("uColor",[this.particleColor.r,this.particleColor.g,this.particleColor.b]),t.setParameter("uBrightness",this.brightness),t.setParameter("uTwinkle",this.twinkle),t.setParameter("uChroma",this.chromatic),t.setParameter("uOpacity",this._opacity),this._applyMouseUniforms(0)
  }
},DustLight.prototype._hash=function(t) {
  var e=43758.5453*Math.sin(t);
  return e-Math.floor(e)
},DustLight.prototype._teardown=function() {
  this._meshInstances&&this._layer&&this._layer.removeMeshInstances(this._meshInstances),this._meshInstances&&this._meshInstances.forEach((function(t) {
    t.destroy()
  })),this._mesh&&this._mesh.destroy(),this._mat&&this._mat.destroy(),this._meshInstances=null,this._mesh=null,this._mat=null
};
