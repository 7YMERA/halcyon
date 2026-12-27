var DataLights=pc.createScript("dataLights");

DataLights.attributes.add("stringCount", {
  type:"number",default:5,min:1,max:40,precision:0,title:"String Count",description:"How many light threads in this bundle."
}),DataLights.attributes.add("length", {
  type:"number",default:10,min:.1,title:"Length",description:"Span of the threads along the entity's local X axis (world units)."
}),DataLights.attributes.add("bundleRadius", {
  type:"number",default:.4,min:0,max:10,title:"Bundle Spread",description:"How far the threads billow apart at the middle. 0 = single tight strand."
}),DataLights.attributes.add("startMerge", {
  type:"number",default:1,min:0,max:1,title:"Start Merge",description:"How much the threads converge at the START end (local -X). 1 = all meet at a single point, 0 = fully spread apart. The middle always billows to the full Bundle Spread."
}),DataLights.attributes.add("endMerge", {
  type:"number",default:1,min:0,max:1,title:"End Merge",description:"How much the threads converge at the END end (local +X). 1 = single point, 0 = fully spread apart."
}),DataLights.attributes.add("endFade", {
  type:"number",default:.12,min:.001,max:.5,title:"End Fade",description:"Fraction of the length over which the threads & particles fade in/out at each end, so they dissolve instead of looking cut."
}),DataLights.attributes.add("segments", {
  type:"number",default:120,min:8,max:512,precision:0,title:"Smoothness",description:"Mesh resolution along each thread. Higher = smoother curves, slightly heavier."
}),DataLights.attributes.add("waveIntensity", {
  type:"number",default:.5,min:0,max:10,title:"Ondulation Intensity",description:"Amplitude of the elegant wave (world units)."
}),DataLights.attributes.add("waveSpeed", {
  type:"number",default:1,min:0,max:10,title:"Ondulation Speed",description:"How fast the threads flow. 0 = frozen."
}),DataLights.attributes.add("waveComplexity", {
  type:"number",default:1,min:.2,max:5,title:"Ondulation Complexity",description:"Number of waves along the thread. Higher = more sinuous."
}),DataLights.attributes.add("lineWidth", {
  type:"number",default:.06,min:.001,max:2,title:"Thread Width",description:"Thickness of each glowing thread (world units)."
}),DataLights.attributes.add("coreColor", {
  type:"rgb",default:[1,.98,.92],title:"Core Colour (hot center)"
}),DataLights.attributes.add("glowColorA", {
  type:"rgb",default:[1,.72,.3],title:"Glow Colour A (amber)"
}),DataLights.attributes.add("glowColorB", {
  type:"rgb",default:[1,.85,.45],title:"Glow Colour B (gold)"
}),DataLights.attributes.add("colorSpeed", {
  type:"number",default:2,min:0,max:20,title:"Colour Flow Speed",description:"How fast the amber/gold/white variation travels along the thread."
}),DataLights.attributes.add("invertColorFlow", {
  type:"boolean",default:!1,title:"Invert Colour Flow",description:"Reverse the direction the amber/gold/white variation travels along the thread (flips the flow without changing its speed)."
}),DataLights.attributes.add("brightness", {
  type:"number",default:1.4,min:0,max:8,title:"Thread Brightness",description:"Overall emissive strength of the threads."
}),DataLights.attributes.add("particleCount", {
  type:"number",default:6,min:0,max:60,precision:0,title:"Particles / Thread",description:"Glints flowing along each thread. 0 = none."
}),DataLights.attributes.add("particleSpeed", {
  type:"number",default:.15,min:-3,max:3,title:"Particle Speed",description:"Travel speed along the thread. Negative reverses the flow direction."
}),DataLights.attributes.add("particleSize", {
  type:"number",default:.09,min:.001,max:2,title:"Particle Size",description:"Diameter of each glint (world units)."
}),DataLights.attributes.add("particleColor", {
  type:"rgb",default:[1,.95,.8],title:"Particle Colour"
}),DataLights.attributes.add("particleBrightness", {
  type:"number",default:2,min:0,max:10,title:"Particle Brightness",description:"Overall emissive strength of the glints."
}),DataLights.attributes.add("mouseInteraction", {
  type:"boolean",default:!0,title:"Mouse Push",description:"Let the cursor shove the threads (and their glints) aside as it passes near them."
}),DataLights.attributes.add("mousePush", {
  type:"number",default:.6,min:0,max:5,title:"Push Strength",description:"How far the cursor displaces the threads (world units)."
}),DataLights.attributes.add("mouseRadius", {
  type:"number",default:1.5,min:.1,max:200,title:"Push Radius",description:"How close the cursor must be (world units) to affect a thread."
}),DataLights.attributes.add("mouseSmoothing", {
  type:"number",default:.15,min:.01,max:1,title:"Push Smoothing",description:"Easing of the cursor follow. Lower = more lag/springiness."
}),DataLights.attributes.add("cameraEntity", {
  type:"entity",title:"Camera (optional)",description:"Camera used to project the cursor. Auto-detected if left empty."
}),DataLights.CURVE=["uniform float uTime;","uniform float uLength;","uniform float uBundleRadius;","uniform float uWaveIntensity;","uniform float uWaveSpeed;","uniform float uWaveComplexity;","uniform float uStartSpread;","uniform float uEndSpread;","uniform vec3  uMouseOrigin;","uniform vec3  uMouseDir;","uniform float uMousePush;","uniform float uMouseRadius;","const float TAU = 6.2831853;","const float PI  = 3.1415927;","float bundleScale(float u) {","    return (u < 0.5)","        ? mix(uStartSpread, 1.0, smoothstep(0.0, 0.5, u))","        : mix(uEndSpread,   1.0, smoothstep(1.0, 0.5, u));","}","vec3 curvePos(float u, float phase, float angle) {","    float x = (u - 0.5) * uLength;","    vec2 lat = uBundleRadius * bundleScale(u) * vec2(cos(angle), sin(angle));","    float waveEnv = sin(PI * u);","    float t = uTime * uWaveSpeed;","    float w = uWaveComplexity;","    float y = sin(u * w * TAU + t + phase)","            + 0.45 * sin(u * w * 2.3 * TAU - t * 0.7 + phase * 1.7);","    float z = sin(u * w * 1.3 * TAU + t * 0.8 + phase * 1.3 + 1.57)","            + 0.40 * sin(u * w * 3.1 * TAU + t * 1.3 + phase);","    vec3 wave = uWaveIntensity * waveEnv * vec3(0.0, y, z);","    vec3 p = vec3(x, lat.x, lat.y) + wave;","    if (uMousePush > 0.0) {","        vec3  toP    = p - uMouseOrigin;","        vec3  closest = uMouseOrigin + uMouseDir * dot(toP, uMouseDir);","        vec3  away   = p - closest;","        float dist   = length(away);","        float infl   = exp(-(dist * dist) / (uMouseRadius * uMouseRadius));","        vec3  dir    = dist > 1e-4 ? away / dist : vec3(0.0, 1.0, 0.0);","        p += dir * (uMousePush * infl * waveEnv);","    }","    return p;","}"].join("\n"),DataLights.THREAD_VS=[DataLights.CURVE,"attribute vec3 aData;","attribute vec2 aMeta;","uniform mat4 matrix_model;","uniform mat4 matrix_viewProjection;","uniform vec3 view_position;","uniform float uSegments;","uniform float uLineWidth;","varying float vU;","varying float vSide;","void main(void) {","    float u = aData.x; float side = aData.y; float phase = aData.z;","    float angle = aMeta.x;","    float du = 1.0 / uSegments;","    vec3 pA = curvePos(clamp(u - du, 0.0, 1.0), phase, angle);","    vec3 pB = curvePos(clamp(u + du, 0.0, 1.0), phase, angle);","    vec3 p  = curvePos(u, phase, angle);","    vec4 wp  = matrix_model * vec4(p,  1.0);","    vec3 wA  = (matrix_model * vec4(pA, 1.0)).xyz;","    vec3 wB  = (matrix_model * vec4(pB, 1.0)).xyz;","    vec3 tangent = normalize(wB - wA);","    vec3 viewDir = normalize(view_position - wp.xyz);","    vec3 sideDir = normalize(cross(tangent, viewDir));","    vec3 finalW  = wp.xyz + sideDir * (uLineWidth * 0.5) * side;","    gl_Position = matrix_viewProjection * vec4(finalW, 1.0);","    vU = u; vSide = side;","}"].join("\n"),DataLights.THREAD_FS=["precision highp float;","uniform vec3  uCore;","uniform vec3  uGlowA;","uniform vec3  uGlowB;","uniform float uTime;","uniform float uColorSpeed;","uniform float uBrightness;","uniform float uEndFade;","uniform float uOpacity;","varying float vU;","varying float vSide;","void main(void) {","    float d    = abs(vSide);","    float core = pow(1.0 - d, 4.0);","    float halo = 1.0 - d;","    float glow = core + halo * 0.25;","    float g    = 0.5 + 0.5 * sin(vU * 12.0 - uTime * uColorSpeed);","    vec3  warm = mix(uGlowA, uGlowB, g);","    vec3  col  = mix(warm, uCore, core);","    float pulse = 0.6 + 0.4 * sin(vU * 30.0 - uTime * uColorSpeed * 2.0);","    float fade = smoothstep(0.0, uEndFade, vU) * smoothstep(1.0, 1.0 - uEndFade, vU);","    gl_FragColor = vec4(col * glow * pulse * uBrightness, glow) * fade * uOpacity;","}"].join("\n"),DataLights.PARTICLE_VS=[DataLights.CURVE,"attribute vec3 aPart;","attribute vec2 aCorner;","uniform mat4 matrix_model;","uniform mat4 matrix_view;","uniform mat4 matrix_viewProjection;","uniform float uParticleSpeed;","uniform float uParticleSize;","uniform float uEndFade;","varying vec2  vCorner;","varying float vSeed;","varying float vFade;","void main(void) {","    float seed = aPart.x; float angle = aPart.y; float phase = aPart.z;","    float u = fract(seed + uTime * uParticleSpeed);","    vec3 p  = curvePos(u, phase, angle);","    vec4 wp = matrix_model * vec4(p, 1.0);","    vec3 right = vec3(matrix_view[0][0], matrix_view[1][0], matrix_view[2][0]);","    vec3 up    = vec3(matrix_view[0][1], matrix_view[1][1], matrix_view[2][1]);","    vec3 finalW = wp.xyz + (right * aCorner.x + up * aCorner.y) * uParticleSize;","    gl_Position = matrix_viewProjection * vec4(finalW, 1.0);","    vCorner = aCorner; vSeed = seed;","    vFade = smoothstep(0.0, uEndFade, u) * smoothstep(1.0, 1.0 - uEndFade, u);","}"].join("\n"),DataLights.PARTICLE_FS=["precision highp float;","uniform vec3  uParticleColor;","uniform float uTime;","uniform float uParticleBrightness;","uniform float uOpacity;","varying vec2  vCorner;","varying float vSeed;","varying float vFade;","void main(void) {","    float d = length(vCorner);","    if (d > 1.0) discard;","    float soft    = pow(1.0 - d, 2.0);","    float twinkle = 0.7 + 0.3 * sin(uTime * 6.0 + vSeed * 40.0);","    float a = soft * twinkle * vFade * uOpacity;","    gl_FragColor = vec4(uParticleColor * a * uParticleBrightness, a);","}"].join("\n"),DataLights.prototype.initialize=function() {
  this._time=0,this._active=!0,this._camera=null,this._hasMouse=!1,this._mouseReady=!1,this._mx=0,this._my=0,this._smOrigin=new pc.Vec3,this._smDir=new pc.Vec3(0,0,1),this._nearW=new pc.Vec3,this._farW=new pc.Vec3,this._oLocal=new pc.Vec3,this._fLocal=new pc.Vec3,this._invMat=new pc.Mat4,this.app.mouse&&(this._onMouseMove=function(t) {
    this._mx=t.x,this._my=t.y,this._hasMouse=!0
  }
  .bind(this),this.app.mouse.on(pc.EVENT_MOUSEMOVE,this._onMouseMove,this),this.on("destroy",(function() {
    this.app.mouse.off(pc.EVENT_MOUSEMOVE,this._onMouseMove,this)
  }),this)),this._build();
  var t= {
    stringCount:1,length:1,segments:1,particleCount:1
  };
  this.on("attr",(function(e) {
    t[e]?this._build():this._pushParams()
  }),this),this.on("disable",(function() {
    this._setVisible(!1)
  }),this),this.on("enable",(function() {
    this._setVisible(!0)
  }),this),this.on("destroy",this._teardown,this)
},DataLights.prototype.update=function(t) {
  this._time+=t,this._threadMat&&this._threadMat.setParameter("uTime",this._time),this._particleMat&&this._particleMat.setParameter("uTime",this._time),this._updateMouse(t)
},DataLights.prototype._updateMouse=function(t) {
  var e=0;
  if(this.mouseInteraction&&this._hasMouse) {
    this._camera&&this._camera.camera||(this._camera=this._findCamera());
    var a=this._camera&&this._camera.camera;
    if(a) {
      if(a.screenToWorld(this._mx,this._my,a.nearClip,this._nearW),a.screenToWorld(this._mx,this._my,a.farClip,this._farW),this._invMat.copy(this.entity.getWorldTransform()).invert(),this._invMat.transformPoint(this._nearW,this._oLocal),this._invMat.transformPoint(this._farW,this._fLocal),this._fLocal.sub(this._oLocal).normalize(),this._mouseReady) {
        var i=1-Math.pow(1-this.mouseSmoothing,60*t);
        this._smOrigin.lerp(this._smOrigin,this._oLocal,i),this._smDir.lerp(this._smDir,this._fLocal,i).normalize()
      }
      else this._smOrigin.copy(this._oLocal),this._smDir.copy(this._fLocal),this._mouseReady=!0;
      e=this.mousePush
    }
  }
  this._applyMouseUniform(this._threadMat,e),this._applyMouseUniform(this._particleMat,e)
},DataLights.prototype._applyMouseUniform=function(t,e) {
  t&&(t.setParameter("uMousePush",e),t.setParameter("uMouseRadius",this.mouseRadius),t.setParameter("uMouseOrigin",[this._smOrigin.x,this._smOrigin.y,this._smOrigin.z]),t.setParameter("uMouseDir",[this._smDir.x,this._smDir.y,this._smDir.z]))
},DataLights.prototype._findCamera=function() {
  if(this.cameraEntity&&this.cameraEntity.camera)return this.cameraEntity;
  var t=this.app.root.findComponents("camera");
  return t.length?t[0].entity:null
},DataLights.prototype._build=function() {
  this._teardown();
  var t=this.app.graphicsDevice,e=this.app.scene.layers.getLayerByName("World")||this.app.scene.layers.layerList[0];
  if(e) {
    this._layer=e;
    var a=Math.max(1,Math.round(this.stringCount)),i=Math.max(8,Math.round(this.segments)),s=[];
    this._threadMat=new pc.ShaderMaterial( {
      uniqueName:"DataLightsThread",attributes: {
        aData:pc.SEMANTIC_POSITION,aMeta:pc.SEMANTIC_TEXCOORD0
      },vertexGLSL:DataLights.THREAD_VS,fragmentGLSL:DataLights.THREAD_FS
    }),this._configMaterial(this._threadMat);
    for(var r=[],o=[],n=[],h=0;h<a;h++) {
      for(var l=1.3*h,u=h/a*Math.PI*2,d=2*(i+1)*h,m=0;m<=i;m++) {
        var c=m/i;
        r.push(c,-1,l,c,1,l),o.push(u,0,u,0)
      }
      for(var p=0;p<i;p++) {
        var f=d+2*p;
        n.push(f,f+1,f+2,f+2,f+1,f+3)
      }
    }
    this._threadMesh=this._makeMesh(t,r,o,n);
    var g=new pc.MeshInstance(this._threadMesh,this._threadMat,this.entity);
    g.cull=!1,s.push(g);
    var v=Math.max(0,Math.round(this.particleCount));
    if(v>0) {
      this._particleMat=new pc.ShaderMaterial( {
        uniqueName:"DataLightsParticle",attributes: {
          aPart:pc.SEMANTIC_POSITION,aCorner:pc.SEMANTIC_TEXCOORD0
        },vertexGLSL:DataLights.PARTICLE_VS,fragmentGLSL:DataLights.PARTICLE_FS
      }),this._configMaterial(this._particleMat);
      for(var _=[],y=[],w=[],M=0,P=[[-1,-1],[1,-1],[1,1],[-1,1]],L=0;L<a;L++)for(var b=1.3*L,S=L/a*Math.PI*2,D=0;D<v;D++) {
        for(var C=this._hash(37.31*L+17.13*D+.137),x=0;x<4;x++)_.push(C,S,b),y.push(P[x][0],P[x][1]);
        w.push(M,M+1,M+2,M,M+2,M+3),M+=4
      }
      this._particleMesh=this._makeMesh(t,_,y,w);
      var E=new pc.MeshInstance(this._particleMesh,this._particleMat,this.entity);
      E.cull=!1,s.push(E)
    }
    this._meshInstances=s,e.addMeshInstances(s),this._setVisible(this._active),this._pushParams()
  }
  else console.warn("[dataLights] No layer to draw into.")
},DataLights.prototype._setVisible=function(t) {
  if(this._active=t,this._meshInstances)for(var e=0;e<this._meshInstances.length;e++)this._meshInstances[e].visible=t
},DataLights.prototype._configMaterial=function(t) {
  t.blendType=pc.BLEND_ADDITIVE,t.depthWrite=!1,t.depthTest=!0,t.cull=pc.CULLFACE_NONE,t.setParameter("uOpacity",1),t.update()
},DataLights.prototype.getFadeMaterials=function() {
  var t=[];
  return this._threadMat&&t.push(this._threadMat),this._particleMat&&t.push(this._particleMat),t
},DataLights.prototype._makeMesh=function(t,e,a,i) {
  var s=new pc.Mesh(t);
  return s.setPositions(e,3),s.setUvs(0,a),s.setIndices(i),s.update(pc.PRIMITIVE_TRIANGLES),s
},DataLights.prototype._pushParams=function() {
  var t=Math.max(8,Math.round(this.segments)),e=1-this.startMerge,a=1-this.endMerge;
  if(this._threadMat) {
    var i=this._threadMat;
    i.setParameter("uLength",this.length),i.setParameter("uBundleRadius",this.bundleRadius),i.setParameter("uWaveIntensity",this.waveIntensity),i.setParameter("uWaveSpeed",this.waveSpeed),i.setParameter("uWaveComplexity",this.waveComplexity),i.setParameter("uStartSpread",e),i.setParameter("uEndSpread",a),i.setParameter("uEndFade",this.endFade),i.setParameter("uSegments",t),i.setParameter("uLineWidth",this.lineWidth),i.setParameter("uCore",[this.coreColor.r,this.coreColor.g,this.coreColor.b]),i.setParameter("uGlowA",[this.glowColorA.r,this.glowColorA.g,this.glowColorA.b]),i.setParameter("uGlowB",[this.glowColorB.r,this.glowColorB.g,this.glowColorB.b]),i.setParameter("uColorSpeed",this.colorSpeed*(this.invertColorFlow?-1:1)),i.setParameter("uBrightness",this.brightness)
  }
  if(this._particleMat) {
    var s=this._particleMat;
    s.setParameter("uLength",this.length),s.setParameter("uBundleRadius",this.bundleRadius),s.setParameter("uWaveIntensity",this.waveIntensity),s.setParameter("uWaveSpeed",this.waveSpeed),s.setParameter("uWaveComplexity",this.waveComplexity),s.setParameter("uStartSpread",e),s.setParameter("uEndSpread",a),s.setParameter("uEndFade",this.endFade),s.setParameter("uParticleSpeed",this.particleSpeed),s.setParameter("uParticleSize",this.particleSize),s.setParameter("uParticleColor",[this.particleColor.r,this.particleColor.g,this.particleColor.b]),s.setParameter("uParticleBrightness",this.particleBrightness)
  }
  this._applyMouseUniform(this._threadMat,0),this._applyMouseUniform(this._particleMat,0)
},DataLights.prototype._hash=function(t) {
  var e=43758.5453*Math.sin(t);
  return e-Math.floor(e)
},DataLights.prototype._teardown=function() {
  this._meshInstances&&this._layer&&this._layer.removeMeshInstances(this._meshInstances),this._meshInstances&&this._meshInstances.forEach((function(t) {
    t.destroy()
  })),this._threadMesh&&this._threadMesh.destroy(),this._particleMesh&&this._particleMesh.destroy(),this._threadMat&&this._threadMat.destroy(),this._particleMat&&this._particleMat.destroy(),this._meshInstances=null,this._threadMesh=this._particleMesh=null,this._threadMat=this._particleMat=null
};
