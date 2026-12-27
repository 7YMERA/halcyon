var DatalightDiamond=pc.createScript("datalightDiamond");

DatalightDiamond.attributes.add("startProgress", {
  type:"number",default:.14,min:0,max:1,precision:4,title:"Reveal Start (progress)",description:"Global scroll progress at which the strings begin drawing on (nothing before this)."
}),DatalightDiamond.attributes.add("endProgress", {
  type:"number",default:.21,min:0,max:1,precision:4,title:"Reveal End (progress)",description:"Global scroll progress at which the strings are fully drawn (and then stay)."
}),DatalightDiamond.attributes.add("invert", {
  type:"boolean",default:!1,title:"Invert Reveal",description:"Reverse the draw-on direction along the thread (e.g. bottom → top instead of top → bottom)."
}),DatalightDiamond.attributes.add("revealSoftness", {
  type:"number",default:.08,min:.001,max:.5,precision:3,title:"Reveal Edge Softness",description:"How soft the moving reveal head is, as a fraction of the thread length. Lower = crisper leading edge."
}),DatalightDiamond.attributes.add("revealStagger", {
  type:"number",default:.5,min:0,max:1,precision:3,title:"Reveal Stagger",description:"How unevenly the strings draw on. 0 = all reach the end together (flat front). Higher = strings lag behind each other so the front looks ragged/extending, not a flat mask."
}),DatalightDiamond.attributes.add("fadeStartProgress", {
  type:"number",default:.26,min:0,max:1,precision:4,title:"Retract Start (progress)",description:"Global scroll progress at which the strings START retracting. A tail eats in from the START end so the strings are pulled toward the END (the diamond) — the end stays last. Fully drawn before this; set it after the reveal has finished."
}),DatalightDiamond.attributes.add("fadeEndProgress", {
  type:"number",default:.28,min:0,max:1,precision:4,title:"Retract End (progress)",description:"Global scroll progress at which the strings are fully retracted (gone). Set it ≤ the scene end (0.28) so it finishes before the scene swaps. Set both retract values to 1 to never retract."
}),DatalightDiamond.attributes.add("stringCount", {
  type:"number",default:5,min:1,max:40,precision:0,title:"String Count",description:"How many light threads in this bundle."
}),DatalightDiamond.attributes.add("length", {
  type:"number",default:10,min:.1,title:"Length",description:"Span of the threads along the entity's local X axis (world units)."
}),DatalightDiamond.attributes.add("bundleRadius", {
  type:"number",default:.4,min:0,max:10,title:"Bundle Spread",description:"How far the threads billow apart at the middle. 0 = single tight strand."
}),DatalightDiamond.attributes.add("startMerge", {
  type:"number",default:1,min:0,max:1,title:"Start Merge",description:"How much the threads converge at the START end (local -X). 1 = all meet at a single point, 0 = fully spread apart. The middle always billows to the full Bundle Spread."
}),DatalightDiamond.attributes.add("endMerge", {
  type:"number",default:1,min:0,max:1,title:"End Merge",description:"How much the threads converge at the END end (local +X). 1 = single point, 0 = fully spread apart."
}),DatalightDiamond.attributes.add("endFade", {
  type:"number",default:.12,min:.001,max:.5,title:"End Fade",description:"Fraction of the length over which the threads & particles fade in/out at each end, so they dissolve instead of looking cut."
}),DatalightDiamond.attributes.add("segments", {
  type:"number",default:120,min:8,max:512,precision:0,title:"Smoothness",description:"Mesh resolution along each thread. Higher = smoother curves, slightly heavier."
}),DatalightDiamond.attributes.add("waveIntensity", {
  type:"number",default:.5,min:0,max:10,title:"Ondulation Intensity",description:"Amplitude of the elegant wave (world units)."
}),DatalightDiamond.attributes.add("waveSpeed", {
  type:"number",default:1,min:0,max:10,title:"Ondulation Speed",description:"How fast the threads flow. 0 = frozen."
}),DatalightDiamond.attributes.add("waveComplexity", {
  type:"number",default:1,min:.2,max:5,title:"Ondulation Complexity",description:"Number of waves along the thread. Higher = more sinuous."
}),DatalightDiamond.attributes.add("lineWidth", {
  type:"number",default:.06,min:.001,max:2,title:"Thread Width",description:"Thickness of each glowing thread (world units)."
}),DatalightDiamond.attributes.add("coreColor", {
  type:"rgb",default:[1,.98,.92],title:"Core Colour (hot center)"
}),DatalightDiamond.attributes.add("glowColorA", {
  type:"rgb",default:[1,.72,.3],title:"Glow Colour A (amber)"
}),DatalightDiamond.attributes.add("glowColorB", {
  type:"rgb",default:[1,.85,.45],title:"Glow Colour B (gold)"
}),DatalightDiamond.attributes.add("colorSpeed", {
  type:"number",default:2,min:0,max:20,title:"Colour Flow Speed",description:"How fast the amber/gold/white variation travels along the thread."
}),DatalightDiamond.attributes.add("invertColorFlow", {
  type:"boolean",default:!1,title:"Invert Colour Flow",description:"Reverse the direction the amber/gold/white variation travels along the thread (flips the flow without changing its speed)."
}),DatalightDiamond.attributes.add("brightness", {
  type:"number",default:1.4,min:0,max:8,title:"Thread Brightness",description:"Overall emissive strength of the threads."
}),DatalightDiamond.attributes.add("particleCount", {
  type:"number",default:6,min:0,max:60,precision:0,title:"Particles / Thread",description:"Glints flowing along each thread. 0 = none."
}),DatalightDiamond.attributes.add("particleSpeed", {
  type:"number",default:.15,min:-3,max:3,title:"Particle Speed",description:"Travel speed along the thread. Negative reverses the flow direction."
}),DatalightDiamond.attributes.add("particleSize", {
  type:"number",default:.09,min:.001,max:2,title:"Particle Size",description:"Diameter of each glint (world units)."
}),DatalightDiamond.attributes.add("particleColor", {
  type:"rgb",default:[1,.95,.8],title:"Particle Colour"
}),DatalightDiamond.attributes.add("particleBrightness", {
  type:"number",default:2,min:0,max:10,title:"Particle Brightness",description:"Overall emissive strength of the glints."
}),DatalightDiamond.CURVE=["uniform float uTime;","uniform float uLength;","uniform float uBundleRadius;","uniform float uWaveIntensity;","uniform float uWaveSpeed;","uniform float uWaveComplexity;","uniform float uStartSpread;","uniform float uEndSpread;","const float TAU = 6.2831853;","const float PI  = 3.1415927;","float bundleScale(float u) {","    return (u < 0.5)","        ? mix(uStartSpread, 1.0, smoothstep(0.0, 0.5, u))","        : mix(uEndSpread,   1.0, smoothstep(1.0, 0.5, u));","}","vec3 curvePos(float u, float phase, float angle) {","    float x = (u - 0.5) * uLength;","    vec2 lat = uBundleRadius * bundleScale(u) * vec2(cos(angle), sin(angle));","    float waveEnv = sin(PI * u);","    float t = uTime * uWaveSpeed;","    float w = uWaveComplexity;","    float y = sin(u * w * TAU + t + phase)","            + 0.45 * sin(u * w * 2.3 * TAU - t * 0.7 + phase * 1.7);","    float z = sin(u * w * 1.3 * TAU + t * 0.8 + phase * 1.3 + 1.57)","            + 0.40 * sin(u * w * 3.1 * TAU + t * 1.3 + phase);","    vec3 wave = uWaveIntensity * waveEnv * vec3(0.0, y, z);","    return vec3(x, lat.x, lat.y) + wave;","}","float stringLag(float angle) {","    return fract(sin(angle * 12.9898 + 7.13) * 43758.5453);","}"].join("\n"),DatalightDiamond.THREAD_VS=[DatalightDiamond.CURVE,"attribute vec3 aData;","attribute vec2 aMeta;","uniform mat4 matrix_model;","uniform mat4 matrix_viewProjection;","uniform vec3 view_position;","uniform float uSegments;","uniform float uLineWidth;","varying float vU;","varying float vSide;","varying float vLag;","void main(void) {","    float u = aData.x; float side = aData.y; float phase = aData.z;","    float angle = aMeta.x;","    float du = 1.0 / uSegments;","    vec3 pA = curvePos(clamp(u - du, 0.0, 1.0), phase, angle);","    vec3 pB = curvePos(clamp(u + du, 0.0, 1.0), phase, angle);","    vec3 p  = curvePos(u, phase, angle);","    vec4 wp  = matrix_model * vec4(p,  1.0);","    vec3 wA  = (matrix_model * vec4(pA, 1.0)).xyz;","    vec3 wB  = (matrix_model * vec4(pB, 1.0)).xyz;","    vec3 tangent = normalize(wB - wA);","    vec3 viewDir = normalize(view_position - wp.xyz);","    vec3 sideDir = normalize(cross(tangent, viewDir));","    vec3 finalW  = wp.xyz + sideDir * (uLineWidth * 0.5) * side;","    gl_Position = matrix_viewProjection * vec4(finalW, 1.0);","    vU = u; vSide = side; vLag = stringLag(angle);","}"].join("\n"),DatalightDiamond.THREAD_FS=["precision highp float;","uniform vec3  uCore;","uniform vec3  uGlowA;","uniform vec3  uGlowB;","uniform float uTime;","uniform float uColorSpeed;","uniform float uBrightness;","uniform float uEndFade;","uniform float uReveal;","uniform float uRetract;","uniform float uRevealSoft;","uniform float uRevealInvert;","uniform float uStagger;","varying float vU;","varying float vSide;","varying float vLag;","void main(void) {","    float d    = abs(vSide);","    float core = pow(1.0 - d, 4.0);","    float halo = 1.0 - d;","    float glow = core + halo * 0.25;","    float g    = 0.5 + 0.5 * sin(vU * 12.0 - uTime * uColorSpeed);","    vec3  warm = mix(uGlowA, uGlowB, g);","    vec3  col  = mix(warm, uCore, core);","    float pulse = 0.6 + 0.4 * sin(vU * 30.0 - uTime * uColorSpeed * 2.0);","    float fade = smoothstep(0.0, uEndFade, vU) * smoothstep(1.0, 1.0 - uEndFade, vU);","    float rc   = mix(vU, 1.0 - vU, uRevealInvert) + vLag * uStagger;","    float maxR = 1.0 + uStagger + uRevealSoft;","    float head = uReveal  * maxR;","    float tail = uRetract * maxR;","    float reveal = (1.0 - smoothstep(head, head + uRevealSoft, rc))","                 * smoothstep(tail - uRevealSoft, tail, rc);","    gl_FragColor = vec4(col * glow * pulse * uBrightness, glow) * fade * reveal;","}"].join("\n"),DatalightDiamond.PARTICLE_VS=[DatalightDiamond.CURVE,"attribute vec3 aPart;","attribute vec2 aCorner;","uniform mat4 matrix_model;","uniform mat4 matrix_view;","uniform mat4 matrix_viewProjection;","uniform float uParticleSpeed;","uniform float uParticleSize;","uniform float uEndFade;","uniform float uReveal;","uniform float uRetract;","uniform float uRevealSoft;","uniform float uRevealInvert;","uniform float uStagger;","varying vec2  vCorner;","varying float vSeed;","varying float vFade;","void main(void) {","    float seed = aPart.x; float angle = aPart.y; float phase = aPart.z;","    float u = fract(seed + uTime * uParticleSpeed);","    vec3 p  = curvePos(u, phase, angle);","    vec4 wp = matrix_model * vec4(p, 1.0);","    vec3 right = vec3(matrix_view[0][0], matrix_view[1][0], matrix_view[2][0]);","    vec3 up    = vec3(matrix_view[0][1], matrix_view[1][1], matrix_view[2][1]);","    vec3 finalW = wp.xyz + (right * aCorner.x + up * aCorner.y) * uParticleSize;","    gl_Position = matrix_viewProjection * vec4(finalW, 1.0);","    vCorner = aCorner; vSeed = seed;","    float rc   = mix(u, 1.0 - u, uRevealInvert) + stringLag(angle) * uStagger;","    float maxR = 1.0 + uStagger + uRevealSoft;","    float head = uReveal  * maxR;","    float tail = uRetract * maxR;","    float reveal = (1.0 - smoothstep(head, head + uRevealSoft, rc))","                 * smoothstep(tail - uRevealSoft, tail, rc);","    vFade = smoothstep(0.0, uEndFade, u) * smoothstep(1.0, 1.0 - uEndFade, u) * reveal;","}"].join("\n"),DatalightDiamond.PARTICLE_FS=["precision highp float;","uniform vec3  uParticleColor;","uniform float uTime;","uniform float uParticleBrightness;","varying vec2  vCorner;","varying float vSeed;","varying float vFade;","void main(void) {","    float d = length(vCorner);","    if (d > 1.0) discard;","    float soft    = pow(1.0 - d, 2.0);","    float twinkle = 0.7 + 0.3 * sin(uTime * 6.0 + vSeed * 40.0);","    float a = soft * twinkle * vFade;","    gl_FragColor = vec4(uParticleColor * a * uParticleBrightness, a);","}"].join("\n"),DatalightDiamond.prototype.initialize=function() {
  this._time=0,this._active=!0,this._reveal=0,this._retract=0,this._lastProgress=0,this._build(),"undefined"!=typeof EventBus&&EventBus.on&&(this._onProgress=function(t) {
    this._lastProgress=t;var e=this.endProgress-this.startProgress,a=e>0?(t-this.startProgress)/e:t>=this.startProgress?1:0;this._reveal=pc.math.clamp(a,0,1);var i=this.fadeEndProgress-this.fadeStartProgress,r=i>0?(t-this.fadeStartProgress)/i:t>=this.fadeStartProgress?1:0;this._retract=pc.math.clamp(r,0,1),this._applyReveal()
  }
  .bind(this),EventBus.on("scroll:progress",this._onProgress),this.on("destroy",(function() {
    EventBus.off("scroll:progress",this._onProgress)
  }),this));
  var t= {
    stringCount:1,length:1,segments:1,particleCount:1
  },e= {
    startProgress:1,endProgress:1,invert:1,revealSoftness:1,revealStagger:1,fadeStartProgress:1,fadeEndProgress:1
  };
  this.on("attr",(function(a) {
    t[a]?this._build():this._pushParams(),e[a]&&this._onProgress&&this._onProgress(this._lastProgress)
  }),this),this.on("disable",(function() {
    this._setVisible(!1)
  }),this),this.on("enable",(function() {
    this._setVisible(!0)
  }),this),this.on("destroy",this._teardown,this)
},DatalightDiamond.prototype.update=function(t) {
  this._time+=t,this._threadMat&&this._threadMat.setParameter("uTime",this._time),this._particleMat&&this._particleMat.setParameter("uTime",this._time)
},DatalightDiamond.prototype._applyReveal=function() {
  var t=this.invert?1:0;
  this._threadMat&&(this._threadMat.setParameter("uReveal",this._reveal),this._threadMat.setParameter("uRetract",this._retract),this._threadMat.setParameter("uRevealSoft",this.revealSoftness),this._threadMat.setParameter("uRevealInvert",t),this._threadMat.setParameter("uStagger",this.revealStagger)),this._particleMat&&(this._particleMat.setParameter("uReveal",this._reveal),this._particleMat.setParameter("uRetract",this._retract),this._particleMat.setParameter("uRevealSoft",this.revealSoftness),this._particleMat.setParameter("uRevealInvert",t),this._particleMat.setParameter("uStagger",this.revealStagger))
},DatalightDiamond.LAYER_NAME="DiamondLights",DatalightDiamond.prototype._getLayer=function() {
  var t=this.app.scene.layers,e=t.getLayerByName(DatalightDiamond.LAYER_NAME);
  if(e)return e;
  e=new pc.Layer( {
    name:DatalightDiamond.LAYER_NAME
  });
  var a=t.getLayerByName("World"),i=a?t.getTransparentIndex(a):-1;
  i>=0?t.insertTransparent(e,i+1):t.pushTransparent(e);
  for(var r=this.app.root.findComponents("camera"),s=0;s<r.length;s++)-1===r[s].layers.indexOf(e.id)&&(r[s].layers=r[s].layers.concat([e.id]));
  return e
},DatalightDiamond.prototype._build=function() {
  this._teardown();
  var t=this.app.graphicsDevice,e=this._getLayer();
  if(e) {
    this._layer=e;
    var a=Math.max(1,Math.round(this.stringCount)),i=Math.max(8,Math.round(this.segments)),r=[];
    this._threadMat=new pc.ShaderMaterial( {
      uniqueName:"DatalightDiamondThread",attributes: {
        aData:pc.SEMANTIC_POSITION,aMeta:pc.SEMANTIC_TEXCOORD0
      },vertexGLSL:DatalightDiamond.THREAD_VS,fragmentGLSL:DatalightDiamond.THREAD_FS
    }),this._configMaterial(this._threadMat);
    for(var s=[],o=[],n=[],l=0;l<a;l++) {
      for(var h=1.3*l,d=l/a*Math.PI*2,u=2*(i+1)*l,m=0;m<=i;m++) {
        var g=m/i;
        s.push(g,-1,h,g,1,h),o.push(d,0,d,0)
      }
      for(var c=0;c<i;c++) {
        var p=u+2*c;
        n.push(p,p+1,p+2,p+2,p+1,p+3)
      }
    }
    this._threadMesh=this._makeMesh(t,s,o,n);
    var f=new pc.MeshInstance(this._threadMesh,this._threadMat,this.entity);
    f.cull=!1,r.push(f);
    var v=Math.max(0,Math.round(this.particleCount));
    if(v>0) {
      this._particleMat=new pc.ShaderMaterial( {
        uniqueName:"DatalightDiamondParticle",attributes: {
          aPart:pc.SEMANTIC_POSITION,aCorner:pc.SEMANTIC_TEXCOORD0
        },vertexGLSL:DatalightDiamond.PARTICLE_VS,fragmentGLSL:DatalightDiamond.PARTICLE_FS
      }),this._configMaterial(this._particleMat);
      for(var _=[],D=[],y=[],w=0,S=[[-1,-1],[1,-1],[1,1],[-1,1]],P=0;P<a;P++)for(var b=1.3*P,M=P/a*Math.PI*2,x=0;x<v;x++) {
        for(var C=this._hash(37.31*P+17.13*x+.137),R=0;R<4;R++)_.push(C,M,b),D.push(S[R][0],S[R][1]);
        y.push(w,w+1,w+2,w,w+2,w+3),w+=4
      }
      this._particleMesh=this._makeMesh(t,_,D,y);
      var E=new pc.MeshInstance(this._particleMesh,this._particleMat,this.entity);
      E.cull=!1,r.push(E)
    }
    this._meshInstances=r,e.addMeshInstances(r),this._setVisible(this._active),this._pushParams(),this._applyReveal()
  }
  else console.warn("[datalightDiamond] No layer to draw into.")
},DatalightDiamond.prototype._setVisible=function(t) {
  if(this._active=t,this._meshInstances)for(var e=0;e<this._meshInstances.length;e++)this._meshInstances[e].visible=t
},DatalightDiamond.prototype._configMaterial=function(t) {
  t.blendType=pc.BLEND_ADDITIVE,t.depthWrite=!1,t.depthTest=!0,t.cull=pc.CULLFACE_NONE,t.update()
},DatalightDiamond.prototype._makeMesh=function(t,e,a,i) {
  var r=new pc.Mesh(t);
  return r.setPositions(e,3),r.setUvs(0,a),r.setIndices(i),r.update(pc.PRIMITIVE_TRIANGLES),r
},DatalightDiamond.prototype._pushParams=function() {
  var t=Math.max(8,Math.round(this.segments)),e=1-this.startMerge,a=1-this.endMerge;
  if(this._threadMat) {
    var i=this._threadMat;
    i.setParameter("uLength",this.length),i.setParameter("uBundleRadius",this.bundleRadius),i.setParameter("uWaveIntensity",this.waveIntensity),i.setParameter("uWaveSpeed",this.waveSpeed),i.setParameter("uWaveComplexity",this.waveComplexity),i.setParameter("uStartSpread",e),i.setParameter("uEndSpread",a),i.setParameter("uEndFade",this.endFade),i.setParameter("uSegments",t),i.setParameter("uLineWidth",this.lineWidth),i.setParameter("uCore",[this.coreColor.r,this.coreColor.g,this.coreColor.b]),i.setParameter("uGlowA",[this.glowColorA.r,this.glowColorA.g,this.glowColorA.b]),i.setParameter("uGlowB",[this.glowColorB.r,this.glowColorB.g,this.glowColorB.b]),i.setParameter("uColorSpeed",this.colorSpeed*(this.invertColorFlow?-1:1)),i.setParameter("uBrightness",this.brightness)
  }
  if(this._particleMat) {
    var r=this._particleMat;
    r.setParameter("uLength",this.length),r.setParameter("uBundleRadius",this.bundleRadius),r.setParameter("uWaveIntensity",this.waveIntensity),r.setParameter("uWaveSpeed",this.waveSpeed),r.setParameter("uWaveComplexity",this.waveComplexity),r.setParameter("uStartSpread",e),r.setParameter("uEndSpread",a),r.setParameter("uEndFade",this.endFade),r.setParameter("uParticleSpeed",this.particleSpeed),r.setParameter("uParticleSize",this.particleSize),r.setParameter("uParticleColor",[this.particleColor.r,this.particleColor.g,this.particleColor.b]),r.setParameter("uParticleBrightness",this.particleBrightness)
  }
  this._applyReveal()
},DatalightDiamond.prototype._hash=function(t) {
  var e=43758.5453*Math.sin(t);
  return e-Math.floor(e)
},DatalightDiamond.prototype._teardown=function() {
  this._meshInstances&&this._layer&&this._layer.removeMeshInstances(this._meshInstances),this._meshInstances&&this._meshInstances.forEach((function(t) {
    t.destroy()
  })),this._threadMesh&&this._threadMesh.destroy(),this._particleMesh&&this._particleMesh.destroy(),this._threadMat&&this._threadMat.destroy(),this._particleMat&&this._particleMat.destroy(),this._meshInstances=null,this._threadMesh=this._particleMesh=null,this._threadMat=this._particleMat=null
};
