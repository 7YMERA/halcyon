var MatrixGrid=pc.createScript("matrixGrid");

MatrixGrid.attributes.add("brightness", {
  type:"number",default:1,min:0,max:3,precision:2,title:"Brightness",description:"Overall intensity of the veil."
}),MatrixGrid.attributes.add("saturation", {
  type:"number",default:.8,min:0,max:2,precision:2,title:"Rainbow Saturation",description:"How coloured the RGB fringes are. 0 = grayscale lattice; ~0.8 = the pastel rainbow of the reference; >1 = punchy."
}),MatrixGrid.attributes.add("contrast", {
  type:"number",default:.55,min:0,max:1,precision:2,title:"Lattice Contrast",description:"How visible the dots are against the bright base. Low = a soft milky veil with faint structure; high = crisp visible pixels."
}),MatrixGrid.attributes.add("baseTint", {
  type:"rgb",default:[.96,.97,1],title:"Base Tint",description:"Colour of the bright veil the lattice sits in (the near-white of the reference)."
}),MatrixGrid.attributes.add("additive", {
  type:"boolean",default:!1,title:"Additive",description:"Off (default): a translucent whitish veil OVER the scene, like the reference. On: pure glow added on top."
}),MatrixGrid.attributes.add("veilOpacity", {
  type:"number",default:.85,min:0,max:1,precision:2,title:"Veil Opacity",description:"Non-additive only: how much the veil covers the scene at full strength (the scene ghosts through at <1, like screenshot 2)."
}),MatrixGrid.attributes.add("pixelDensityA", {
  type:"number",default:110,min:20,max:600,precision:0,title:"Pixel Density A",description:"Dots across the plane for the first lattice. High = fine screen-pixel structure."
}),MatrixGrid.attributes.add("pixelDensityB", {
  type:"number",default:118,min:20,max:600,precision:0,title:"Pixel Density B",description:"Density of the SECOND lattice. Keep CLOSE to A (+5…15) — the small difference sets the moiré band size (closer = bigger bands)."
}),MatrixGrid.attributes.add("moireAngle", {
  type:"number",default:2.5,min:0,max:15,precision:2,title:"Moiré Angle (deg)",description:"Rotation of the second lattice against the first. A few degrees creates the classic curved interference swirls; 0 = only straight beat bands."
}),MatrixGrid.attributes.add("bendAmount", {
  type:"number",default:.012,min:0,max:.08,precision:4,title:"Bend Amount",description:"How far the lattice is pushed by the curved field. SMALL values already curve the moiré a lot — this displaces by whole pixels quickly."
}),MatrixGrid.attributes.add("bendFreq", {
  type:"number",default:3,min:.5,max:10,precision:2,title:"Bend Count",description:'How many bend periods span the screen (~how many "wraps" you see). ~3 matches the reference.'
}),MatrixGrid.attributes.add("bendCurl", {
  type:"number",default:.9,min:0,max:2,precision:2,title:"Bend Curl",description:"Strength of the NESTED modulation. 0 = straight wavy lines; higher = the contours swirl into curls like the screenshots."
}),MatrixGrid.attributes.add("driftSpeed", {
  type:"number",default:.4,min:0,max:4,precision:2,title:"Drift Speed",description:'How fast the bend field breathes/drifts while active (the "reacting to the camera" motion). 0 = frozen.'
}),MatrixGrid.attributes.add("chroma", {
  type:"number",default:1,min:0,max:4,precision:2,title:"Chromatic Aberration",description:"RGB split of the lattice along the local bend direction — the rainbow fringing lives exactly where the field curves."
}),MatrixGrid.attributes.add("previewHold", {
  type:"boolean",default:!0,title:"PREVIEW: hold on",description:"Keeps the veil permanently visible so you can tweak parameters live. Turn OFF to restore the real trigger→play→fade behaviour."
}),MatrixGrid.attributes.add("triggerProgress", {
  type:"number",default:.705,min:0,max:1,precision:4,title:"Trigger Progress",description:"Scroll progress that FIRES the burst. Crossing it in EITHER direction (scrolling forward or back) launches — and always restarts — the effect."
}),MatrixGrid.attributes.add("duration", {
  type:"number",default:1.6,min:.1,max:10,precision:2,title:"Duration (s)",description:"Total burst length once fired — independent of scroll speed."
}),MatrixGrid.attributes.add("fadeIn", {
  type:"number",default:.15,min:0,max:.5,precision:3,title:"Fade In (fraction)",description:"Portion of the duration fading up at the start."
}),MatrixGrid.attributes.add("fadeOut", {
  type:"number",default:.35,min:0,max:.8,precision:3,title:"Fade Out (fraction)",description:"Portion of the duration fading out at the end."
}),MatrixGrid.attributes.add("flipY", {
  type:"boolean",default:!1,title:"Flip Vertical"
}),MatrixGrid.attributes.add("debug", {
  type:"boolean",default:!1,title:"Debug (console)"
}),MatrixGrid.VS=["attribute vec3 aPosition;","attribute vec2 aUv0;","uniform mat4 matrix_model;","uniform mat4 matrix_viewProjection;","varying vec2 vUv0;","void main(void) {","    vUv0 = aUv0;","    gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0);","}"].join("\n"),MatrixGrid.FS=["precision highp float;","varying vec2 vUv0;","uniform float uTime;","uniform float uAlpha;","uniform float uFlipY;","uniform float uAdditive;","uniform float uVeilOpacity;","uniform vec3  uBaseTint;","uniform float uBrightness;","uniform float uSaturation;","uniform float uContrast;","uniform float uFreqA;","uniform float uFreqB;","uniform float uMoireAngle;","uniform float uBendAmount;","uniform float uBendFreq;","uniform float uBendCurl;","uniform float uChroma;","const float TAU = 6.2831853;","vec2 rot(vec2 p, float a) {","    float c = cos(a), s = sin(a);","    return vec2(c * p.x - s * p.y, s * p.x + c * p.y);","}","float lattice(vec2 p, float d) {","    vec2 s = sin(p * d * TAU);","    return 0.5 + 0.5 * s.x * s.y;","}","vec2 bendField(vec2 uv, float t) {","    float x = uv.x * uBendFreq * TAU;","    float y = uv.y * uBendFreq * TAU;","    float u = sin(y + uBendCurl * sin(x * 0.71 + t * 0.31) + t * 0.13);","    float v = sin(x + uBendCurl * sin(y * 0.83 - t * 0.27) - t * 0.11);","    return vec2(u, v);","}","float combo(vec2 uv, vec2 w) {","    vec2 p  = uv + uBendAmount * w;","    vec2 p2 = rot(uv - 0.5, uMoireAngle) + 0.5 + uBendAmount * w * 1.15;","    return 0.5 * (lattice(p, uFreqA) + lattice(p2, uFreqB));","}","void main(void) {","    vec2 uv = vUv0;","    if (uFlipY > 0.5) uv.y = 1.0 - uv.y;","    vec2 w = bendField(uv, uTime);","    vec2 dC = w * (uChroma * 0.004);","    float gR = combo(uv + dC, w);","    float gG = combo(uv,      w);","    float gB = combo(uv - dC, w);","    vec3 gRGB = vec3(gR, gG, gB);","    float lum = (gR + gG + gB) / 3.0;","    gRGB = mix(vec3(lum), gRGB, uSaturation);","    vec3 col = uBaseTint * (1.0 - uContrast * (1.0 - gRGB));","    col *= uBrightness;","    float gate = uAlpha;","    if (uAdditive > 0.5) {","        gl_FragColor = vec4(col * gate, 1.0);","    } else {","        gl_FragColor = vec4(col, uVeilOpacity * gate);","    }","}"].join("\n"),MatrixGrid.prototype._log=function() {
  if(this.debug) {
    var t=Array.prototype.slice.call(arguments);
    t.unshift("[matrixGrid:"+(this.entity?this.entity.name:"?")+"]"),console.log.apply(console,t)
  }
},MatrixGrid.prototype.initialize=function() {
  var t=this.entity?this.entity.name:"?";
  this.entity.render&&0!==this.entity.render.meshInstances.length?(this._playing=!1,this._playT=0,this._clock=0,this._alpha=0,this._lastProgress=0,this._destroyed=!1,this._sfxOn=!1,MatrixGrid._uid=(MatrixGrid._uid||0)+1,this.material=new pc.ShaderMaterial( {
    uniqueName:"MatrixGridShader_"+MatrixGrid._uid,attributes: {
      aPosition:pc.SEMANTIC_POSITION,aUv0:pc.SEMANTIC_TEXCOORD0
    },vertexGLSL:MatrixGrid.VS,fragmentGLSL:MatrixGrid.FS
  }),this.material.depthWrite=!1,this.material.cull=pc.CULLFACE_NONE,this._applyBlend(),this._pushParams(),this.material.setParameter("uTime",0),this.material.setParameter("uAlpha",0),this._applied=!1,this._origMaterials=null,this.on("attr",(function(t) {
    "additive"===t?this._applyBlend():this._pushParams()
  }),this),this.on("destroy",this._cleanup,this),this.on("disable",(function() {
    this._sfxOn&&(this._sfxOn=!1,EventBus.emit("audio:matrixgridStop"))
  }),this),"undefined"!=typeof EventBus&&EventBus&&EventBus.on&&(this._progressHandler=this._onProgress.bind(this),EventBus.on("scroll:progress",this._progressHandler)),this._started=!1,this._onStart=function() {
    this._started=!0
  }
  .bind(this),window.addEventListener("experienceStart",this._onStart),this._onRestart=function() {
    this._started=!1,this._sfxOn&&(this._sfxOn=!1,EventBus.emit("audio:matrixgridStop"))
  }
  .bind(this),"undefined"!=typeof EventBus&&EventBus.on&&EventBus.on("experience:restart",this._onRestart),this._log("built · previewHold:",this.previewHold,"· trigger",this.triggerProgress,"· duration",this.duration,"s")):console.warn("[matrixGrid:"+t+"] No Render component with meshes — attach to a PLANE entity.")
},MatrixGrid.prototype._applyBlend=function() {
  this.material&&(this.material.blendType=this.additive?pc.BLEND_ADDITIVE:pc.BLEND_NORMAL,this.material.update())
},MatrixGrid.prototype._onProgress=function(t) {
  var e=this._lastProgress;
  this._lastProgress=t;
  var i=this.triggerProgress;
  (e<i&&t>=i||e>i&&t<=i)&&(this._playing=!0,this._playT=0,!this._started||this.previewHold||window.__sceneWarmup||(this._sfxOn=!0,EventBus.emit("audio:matrixgrid")),this._log("FIRE at progress",t.toFixed(3),e<t?"(forward)":"(back)"))
},MatrixGrid.prototype.update=function(t) {
  if(this.material) {
    if(this._applied||this._applyMaterial(),this.previewHold)return this._clock+=t*this.driftSpeed,this.material.setParameter("uTime",this._clock),void(1!==this._alpha&&(this._alpha=1,this.material.setParameter("uAlpha",1)));
    if(this._playing) {
      this._playT+=t;
      var e=Math.max(.001,this.duration),i=this._playT/e;
      if(i>=1)return this._playing=!1,this._alpha=0,this.material.setParameter("uAlpha",0),void(this._sfxOn&&(this._sfxOn=!1,window.__sceneWarmup||EventBus.emit("audio:matrixgridStop")));
      this._clock+=t*this.driftSpeed,this.material.setParameter("uTime",this._clock);
      var r,a=Math.max(1e-4,this.fadeIn),s=Math.max(1e-4,this.fadeOut);
      r=(r=i<a?i/a:i>1-s?(1-i)/s:1)*r*(3-2*r),this._alpha=r,this.material.setParameter("uAlpha",r)
    }
    else 0!==this._alpha&&(this._alpha=0,this.material.setParameter("uAlpha",0))
  }
},MatrixGrid.prototype._applyMaterial=function() {
  if(!this._applied&&this.entity.render) {
    var t=this.entity.render.meshInstances;
    if(t&&0!==t.length) {
      this._origMaterials=[];
      for(var e=0;e<t.length;e++)this._origMaterials.push(t[e].material),t[e].material=this.material;
      this._applied=!0,this._log("material applied to",t.length,"mesh instance(s)")
    }
  }
},MatrixGrid.prototype._pushParams=function() {
  if(this.material) {
    var t=this.material;
    t.setParameter("uAdditive",this.additive?1:0),t.setParameter("uVeilOpacity",this.veilOpacity),t.setParameter("uBaseTint",[this.baseTint.r,this.baseTint.g,this.baseTint.b]),t.setParameter("uBrightness",this.brightness),t.setParameter("uSaturation",this.saturation),t.setParameter("uContrast",this.contrast),t.setParameter("uFreqA",this.pixelDensityA),t.setParameter("uFreqB",this.pixelDensityB),t.setParameter("uMoireAngle",this.moireAngle*Math.PI/180),t.setParameter("uBendAmount",this.bendAmount),t.setParameter("uBendFreq",this.bendFreq),t.setParameter("uBendCurl",this.bendCurl),t.setParameter("uChroma",this.chroma),t.setParameter("uFlipY",this.flipY?1:0)
  }
},MatrixGrid.prototype._cleanup=function() {
  if(!this._destroyed) {
    if(this._destroyed=!0,this._progressHandler&&"undefined"!=typeof EventBus&&EventBus.off&&(EventBus.off("scroll:progress",this._progressHandler),this._progressHandler=null),this._onStart&&(window.removeEventListener("experienceStart",this._onStart),this._onStart=null),this._onRestart&&"undefined"!=typeof EventBus&&EventBus.off&&(EventBus.off("experience:restart",this._onRestart),this._onRestart=null),this._origMaterials&&this.entity&&this.entity.render)for(var t=this.entity.render.meshInstances,e=0;e<t.length&&e<this._origMaterials.length;e++)t[e].material=this._origMaterials[e];
    this._origMaterials=null,this.material&&(this.material.destroy(),this.material=null)
  }
},MatrixGrid.prototype.destroy=function() {
  this._cleanup()
};
