var LightShot=pc.createScript("lightShot");

LightShot.attributes.add("emitRate", {
  type:"number",default:14,min:0,max:120,title:"Emit Rate (bolts/sec)",description:"How many bolts the cursor fires per second while the mouse is over the canvas."
}),LightShot.attributes.add("maxBolts", {
  type:"number",default:24,min:1,max:200,precision:0,title:"Max Bolts",description:"Pool size / hard cap on simultaneously live bolts (each is ~one draw call)."
}),LightShot.attributes.add("travelTime", {
  type:"number",default:.3,min:.01,max:5,title:"Travel Time (s)",description:"How long a bolt takes to reach the centre."
}),LightShot.attributes.add("fadeTime", {
  type:"number",default:.4,min:.01,max:5,title:"Fade Time (s)",description:"How long a bolt fades out after it arrives."
}),LightShot.attributes.add("tailLength", {
  type:"number",default:.35,min:.02,max:1,title:"Tail Length",description:"Length of the lit bolt as a fraction of the path. The bolt is a comet that travels to the centre; its trailing end fades out, so the start does NOT stay anchored at the cursor. Smaller = shorter, snappier laser."
}),LightShot.attributes.add("fadeOutStart", {
  type:"number",default:.555,min:0,max:1,precision:4,title:"Fade Out Start (progress)",description:"Global scroll progress at which the effect STARTS fading out (and stops shooting)."
}),LightShot.attributes.add("fadeOutEnd", {
  type:"number",default:.58,min:0,max:1,precision:4,title:"Fade Out End (progress)",description:"Global scroll progress at which the effect is fully gone."
}),LightShot.attributes.add("originDistance", {
  type:"number",default:1.5,min:.05,title:"Origin Distance",description:"How far in front of the camera the bolt is born (world units), under the cursor."
}),LightShot.attributes.add("targetDistance", {
  type:"number",default:12,min:.1,title:"Target Distance",description:"How deep down the corridor (along camera-forward) the centre point sits. Bolts converge here."
}),LightShot.attributes.add("targetSpread", {
  type:"number",default:.6,min:0,max:10,title:"Target Spread",description:"Random scatter of the target around the centre (world units), so bolts fan out a little instead of all hitting one dot."
}),LightShot.attributes.add("segments", {
  type:"number",default:60,min:4,max:256,precision:0,title:"Smoothness",description:"Mesh resolution along each bolt. Higher = smoother wobble."
}),LightShot.attributes.add("cameraEntity", {
  type:"entity",title:"Camera (optional)",description:"Camera used to place/aim bolts. Auto-detected if empty."
}),LightShot.attributes.add("waveIntensity", {
  type:"number",default:.3,min:0,max:5,title:"Ondulation Intensity",description:"Amplitude of the wobble (world units)."
}),LightShot.attributes.add("waveSpeed", {
  type:"number",default:6,min:0,max:30,title:"Ondulation Speed",description:"How fast the wobble animates."
}),LightShot.attributes.add("waveComplexity", {
  type:"number",default:1.6,min:.2,max:8,title:"Ondulation Complexity",description:"Number of waves along the bolt."
}),LightShot.attributes.add("lineWidth", {
  type:"number",default:.06,min:.001,max:2,title:"Thread Width",description:"Thickness of each glowing bolt (world units)."
}),LightShot.attributes.add("coreColor", {
  type:"rgb",default:[1,.98,.92],title:"Core Colour (hot center)"
}),LightShot.attributes.add("glowColorA", {
  type:"rgb",default:[1,.72,.3],title:"Glow Colour A (amber)"
}),LightShot.attributes.add("glowColorB", {
  type:"rgb",default:[1,.85,.45],title:"Glow Colour B (gold)"
}),LightShot.attributes.add("colorSpeed", {
  type:"number",default:2,min:0,max:20,title:"Colour Flow Speed",description:"How fast the amber/gold/white variation travels along the bolt."
}),LightShot.attributes.add("brightness", {
  type:"number",default:1.6,min:0,max:8,title:"Thread Brightness",description:"Overall emissive strength of the bolts."
}),LightShot.BEAM_VS=["attribute vec3 aData;","uniform mat4 matrix_view;","uniform mat4 matrix_viewProjection;","uniform vec3  uStart;","uniform vec3  uTarget;","uniform float uTime;","uniform float uWaveAmp;","uniform float uWaveSpeed;","uniform float uWaveComplexity;","uniform float uLineWidth;","uniform float uPhase;","uniform float uWaveVary;","uniform float uSpin;","varying float vT;","varying float vSide;","const float TAU = 6.2831853;","const float PI  = 3.1415927;","void main(void) {","    float t = aData.x; float side = aData.y;","    vec3 base = mix(uStart, uTarget, t);","    vec3 right = vec3(matrix_view[0][0], matrix_view[1][0], matrix_view[2][0]);","    vec3 up    = vec3(matrix_view[0][1], matrix_view[1][1], matrix_view[2][1]);","    float env = sin(PI * t);","    float w   = uWaveComplexity * uWaveVary;","    float a1  = sin(t * w * TAU + uTime * uWaveSpeed       + uPhase);","    float a2  = cos(t * w * TAU + uTime * uWaveSpeed * 1.1 + uPhase * 1.3) * uSpin;","    vec3 wave = (right * a1 + up * a2) * (uWaveAmp * env);","    vec3 pos  = base + wave + right * (uLineWidth * 0.5) * side;","    gl_Position = matrix_viewProjection * vec4(pos, 1.0);","    vT = t; vSide = side;","}"].join("\n"),LightShot.BEAM_FS=["precision highp float;","uniform vec3  uCore;","uniform vec3  uGlowA;","uniform vec3  uGlowB;","uniform float uTime;","uniform float uColorSpeed;","uniform float uBrightness;","uniform float uHead;","uniform float uTail;","uniform float uFade;","varying float vT;","varying float vSide;","void main(void) {","    float d    = abs(vSide);","    float core = pow(1.0 - d, 4.0);","    float halo = 1.0 - d;","    float glow = core + halo * 0.25;","    float g    = 0.5 + 0.5 * sin(vT * 12.0 - uTime * uColorSpeed);","    vec3  warm = mix(uGlowA, uGlowB, g);","    vec3  col  = mix(warm, uCore, core);","    float pulse = 0.6 + 0.4 * sin(vT * 30.0 - uTime * uColorSpeed * 2.0);","    float tail     = uHead - uTail;","    float bodyFade = smoothstep(tail, uHead, vT);","    float frontCut = 1.0 - smoothstep(uHead, uHead + 0.02, vT);","    float startFade = smoothstep(0.0, 0.05, vT);","    float reveal   = bodyFade * frontCut * startFade;","    gl_FragColor = vec4(col * glow * pulse * uBrightness, glow) * (reveal * uFade);","}"].join("\n"),LightShot.prototype.initialize=function() {
  this._time=0,this._active=!0,this._camera=null,this._emitAcc=0,this._globalFade=0,this._hasMouse=!1,this._mx=0,this._my=0,this._startW=new pc.Vec3,this._camPos=new pc.Vec3,this._camFwd=new pc.Vec3,this._camRight=new pc.Vec3,this._camUp=new pc.Vec3,this._tgt=new pc.Vec3,this.app.mouse&&(this._onMouseMove=function(t) {
    this._mx=t.x,this._my=t.y,this._hasMouse=!0
  }
  .bind(this),this.app.mouse.on(pc.EVENT_MOUSEMOVE,this._onMouseMove,this),this.on("destroy",(function() {
    this.app.mouse.off(pc.EVENT_MOUSEMOVE,this._onMouseMove,this)
  }),this)),this._build(),"undefined"!=typeof EventBus&&EventBus.on&&(this._onProgress=function(t) {
    this._globalFade=this._ramp(t,this.fadeOutStart,this.fadeOutEnd)
  }
  .bind(this),EventBus.on("scroll:progress",this._onProgress),this.on("destroy",(function() {
    EventBus.off("scroll:progress",this._onProgress)
  }),this)),this.on("attr",(function(t) {
    "segments"===t||"maxBolts"===t?this._build():this._pushLook()
  }),this),this.on("disable",(function() {
    this._setVisible(!1)
  }),this),this.on("enable",(function() {
    this._setVisible(!0)
  }),this),this.on("destroy",this._teardown,this)
},LightShot.prototype._build=function() {
  this._teardown();
  var t=this.app.graphicsDevice,e=this.app.scene.layers,i=e.getLayerByName("MatrixOverlay");
  if(!i) {
    i=new pc.Layer( {
      name:"MatrixOverlay"
    }),e.pushTransparent(i);
    for(var a=this.app.root.findComponents("camera"),s=0;s<a.length;s++)-1===a[s].layers.indexOf(i.id)&&(a[s].layers=a[s].layers.concat([i.id]))
  }
  this._layer=i;
  for(var o=Math.max(4,Math.round(this.segments)),r=[],h=[],n=0;n<=o;n++) {
    var l=n/o;
    r.push(l,-1,0,l,1,0)
  }
  for(var m=0;m<o;m++) {
    var u=2*m;
    h.push(u,u+1,u+2,u+2,u+1,u+3)
  }
  this._mesh=new pc.Mesh(t),this._mesh.setPositions(r,3),this._mesh.setIndices(h),this._mesh.update(pc.PRIMITIVE_TRIANGLES),this._mat=new pc.ShaderMaterial( {
    uniqueName:"LightShotBeam",attributes: {
      aData:pc.SEMANTIC_POSITION
    },vertexGLSL:LightShot.BEAM_VS,fragmentGLSL:LightShot.BEAM_FS
  }),this._mat.blendType=pc.BLEND_ADDITIVE,this._mat.depthWrite=!1,this._mat.depthTest=!1,this._mat.cull=pc.CULLFACE_NONE,this._mat.update();
  var d=Math.max(1,Math.round(this.maxBolts));
  this._bolts=[],this._meshInstances=[];
  for(var c=0;c<d;c++) {
    var p=new pc.MeshInstance(this._mesh,this._mat,this.entity);
    p.cull=!1,p.visible=!1,this._meshInstances.push(p),this._bolts.push( {
      mi:p,active:!1,spawn:0,start:new pc.Vec3,off:new pc.Vec3
    })
  }
  i.addMeshInstances(this._meshInstances),this._pushLook(),this._setVisible(this._active)
},LightShot.prototype._pushLook=function() {
  if(this._mat) {
    var t=this._mat;
    t.setParameter("uWaveAmp",this.waveIntensity),t.setParameter("uWaveSpeed",this.waveSpeed),t.setParameter("uWaveComplexity",this.waveComplexity),t.setParameter("uLineWidth",this.lineWidth),t.setParameter("uCore",[this.coreColor.r,this.coreColor.g,this.coreColor.b]),t.setParameter("uGlowA",[this.glowColorA.r,this.glowColorA.g,this.glowColorA.b]),t.setParameter("uGlowB",[this.glowColorB.r,this.glowColorB.g,this.glowColorB.b]),t.setParameter("uColorSpeed",this.colorSpeed),t.setParameter("uBrightness",this.brightness),t.setParameter("uTail",this.tailLength),t.setParameter("uPhase",0),t.setParameter("uWaveVary",1),t.setParameter("uSpin",1)
  }
},LightShot.prototype._noCursor=function() {
  return void 0===this._mqCoarse&&(this._mqCoarse=window.matchMedia?window.matchMedia("(pointer: coarse)"):null),this._mqCoarse&&this._mqCoarse.matches||window.innerWidth<=768
},LightShot.prototype.update=function(t) {
  if(this._time+=t,this._mat&&(this._mat.setParameter("uTime",this._time),this._mat.setParameter("uBrightness",this.brightness*(1-this._globalFade))),window.__sceneWarmup) {
    if(!this._warmMI&&this._bolts&&this._bolts.length) {
      var e=this._bolts[0].mi;
      e.setParameter("uStart",[0,0,0]),e.setParameter("uTarget",[0,.001,0]),e.setParameter("uHead",0),e.setParameter("uFade",0),e.visible=!0,this._warmMI=e
    }
  }
  else this._warmMI&&(this._bolts&&this._bolts.length&&!this._bolts[0].active&&(this._warmMI.visible=!1),this._warmMI=null);
  this._camera&&this._camera.camera||(this._camera=this._findCamera());
  var i=this._camera&&this._camera.camera;
  if(i) {
    this._camPos.copy(this._camera.getPosition()),this._camFwd.copy(this._camera.forward),this._camRight.copy(this._camera.right),this._camUp.copy(this._camera.up);
    var a=this.emitRate*(1-this._globalFade);
    if(this._hasMouse&&!this._noCursor()&&a>1e-4) {
      this._emitAcc+=t;
      for(var s=1/a,o=0;this._emitAcc>=s&&o++<8;)this._emitAcc-=s,this._spawn(i)
    }
    for(var r=this.travelTime+this.fadeTime,h=0;h<this._bolts.length;h++) {
      var n=this._bolts[h];
      if(n.active) {
        var l=this._time-n.spawn;
        if(l>=r)n.active=!1,n.mi.visible=!1;
        else {
          var m=this.travelTime>0?pc.math.clamp(l/this.travelTime,0,1):1,u=l>this.travelTime?1-(l-this.travelTime)/this.fadeTime:1;
          this._tgt.copy(this._camPos).add(this._tmpScale(this._camFwd,this.targetDistance)).add(n.off);
          var d=n.mi;
          d.setParameter("uStart",[n.start.x,n.start.y,n.start.z]),d.setParameter("uTarget",[this._tgt.x,this._tgt.y,this._tgt.z]),d.setParameter("uHead",m),d.setParameter("uFade",u)
        }
      }
    }
  }
},LightShot.prototype._spawn=function(t) {
  var e=this._freeBolt();
  if(e) {
    t.screenToWorld(this._mx,this._my,this.originDistance,e.start);
    var i=(2*Math.random()-1)*this.targetSpread,a=(2*Math.random()-1)*this.targetSpread;
    e.off.set(0,0,0).add(this._tmpScale(this._camRight,i)).add(this._tmpScale(this._camUp,a)),e.mi.setParameter("uPhase",Math.random()*Math.PI*2),e.mi.setParameter("uWaveVary",.7+.7*Math.random()),e.mi.setParameter("uSpin",Math.random()<.5?-1:1),e.spawn=this._time,e.active=!0,e.mi.visible=this._active
  }
},LightShot.prototype._freeBolt=function() {
  for(var t=null,e=-1,i=0;i<this._bolts.length;i++) {
    var a=this._bolts[i];
    if(!a.active)return a;
    var s=this._time-a.spawn;
    s>e&&(e=s,t=a)
  }
  return t
},LightShot.prototype._tmpScale=function(t,e) {
  return this._scratch||(this._scratch=new pc.Vec3),this._scratch.set(t.x*e,t.y*e,t.z*e)
},LightShot.prototype._findCamera=function() {
  if(this.cameraEntity&&this.cameraEntity.camera)return this.cameraEntity;
  var t=this.app.root.findComponents("camera");
  return t.length?t[0].entity:null
},LightShot.prototype._ramp=function(t,e,i) {
  if(i===e)return t<e?0:1;
  var a=pc.math.clamp((t-e)/(i-e),0,1);
  return a*a*(3-2*a)
},LightShot.prototype._setVisible=function(t) {
  if(this._active=t,this._bolts)for(var e=0;e<this._bolts.length;e++)this._bolts[e].mi.visible=t&&this._bolts[e].active,t||(this._bolts[e].active=!1)
},LightShot.prototype._teardown=function() {
  this._meshInstances&&this._layer&&this._layer.removeMeshInstances(this._meshInstances),this._meshInstances&&this._meshInstances.forEach((function(t) {
    t.destroy()
  })),this._mesh&&this._mesh.destroy(),this._mat&&this._mat.destroy(),this._meshInstances=null,this._bolts=null,this._mesh=null,this._mat=null
};
