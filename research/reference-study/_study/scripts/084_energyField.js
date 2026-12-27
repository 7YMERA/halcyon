var EnergyField=pc.createScript("energyField");

EnergyField.attributes.add("color", {
  type:"rgb",default:[1,.78,.42],title:"Shape Colour (amber/gold)"
}),EnergyField.attributes.add("opacity", {
  type:"number",default:1,min:0,max:1,title:"Opacity",description:"Overall strength of the ripples over the background."
}),EnergyField.attributes.add("scale", {
  type:"number",default:3,min:.3,max:12,title:"Shape Scale",description:"Higher = more, smaller ripple loops. Lower = fewer, larger."
}),EnergyField.attributes.add("density", {
  type:"number",default:4,min:1,max:20,precision:1,title:"Ripple Count",description:"How many ripple bands the field is contoured into. Keep low — a few elegant rings, not a moiré."
}),EnergyField.attributes.add("coverage", {
  type:"number",default:.5,min:.05,max:.95,title:"Coverage",description:"Band thickness — how much of the plane the ripple crests fill. Lower = thinner lines."
}),EnergyField.attributes.add("edge", {
  type:"number",default:.12,min:.01,max:.5,title:"Edge Softness",description:"Soft (high) vs crisp (low) ripple borders."
}),EnergyField.attributes.add("speed", {
  type:"number",default:1,min:0,max:5,title:"Drift Speed",description:"How fast the ripples move/morph. 0 = frozen."
}),EnergyField.attributes.add("pulse", {
  type:"number",default:.06,min:0,max:.3,title:"Local Breathing",description:"Bands thicken/thin by region over time while TOTAL on-screen coverage stays ~constant. 0 = drift/morph only."
}),EnergyField.attributes.add("edgeMargin", {
  type:"number",default:.12,min:0,max:.4,title:"Edge Safe Margin",description:"Clear space kept at the plane top/bottom edges so ripples are never clipped by the boundary."
}),EnergyField.attributes.add("stage2Start", {
  type:"number",default:.05,min:0,max:1,precision:4,title:"Stage 2 · Starts (progress)",description:"Scroll progress where the round drop ripples BEGIN organising into parallels."
}),EnergyField.attributes.add("stage2End", {
  type:"number",default:.08,min:0,max:1,precision:4,title:"Stage 2 · Complete (progress)",description:"Scroll progress where the field is fully parallel. Reversible."
}),EnergyField.attributes.add("waveAngle", {
  type:"number",default:15,min:-90,max:90,precision:1,title:"Stage 2 · Wave Angle (deg)",description:"Direction of the organised parallel wavefronts. 0 = horizontal bands."
}),EnergyField.attributes.add("fadeOnScroll", {
  type:"boolean",default:!1,title:"Fade On Scroll",description:"Fade the ripples down to the plain background across a global scroll-progress window."
}),EnergyField.attributes.add("fadeStartProgress", {
  type:"number",default:.5,min:0,max:1,precision:4,title:"Fade Start Progress"
}),EnergyField.attributes.add("fadeEndProgress", {
  type:"number",default:.6,min:0,max:1,precision:4,title:"Fade End Progress"
}),EnergyField.attributes.add("fadeOut", {
  type:"boolean",default:!0,title:"Fade Out (vs In)",description:"On: visible → invisible across the window. Off: invisible → visible."
}),EnergyField.VS=["attribute vec3 aPosition;","attribute vec2 aUv0;","uniform mat4 matrix_model;","uniform mat4 matrix_viewProjection;","varying vec2 vUv0;","void main(void) {","    vUv0 = aUv0;","    gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0);","}"].join("\n"),EnergyField.FS=["precision highp float;","varying vec2 vUv0;","uniform vec3  uColor;","uniform float uTime;","uniform float uScale;","uniform float uSpeed;","uniform float uDensity;","uniform float uCoverage;","uniform float uEdge;","uniform float uPulse;","uniform float uOpacity;","uniform float uAspect;","uniform float uEdgeMargin;","uniform float uStage;","uniform vec2  uWaveDir;","float hash(vec2 p) {","    p = fract(p * vec2(123.34, 456.21));","    p += dot(p, p + 45.32);","    return fract(p.x * p.y);","}","float vnoise(vec2 p) {","    vec2 i = floor(p);","    vec2 f = fract(p);","    float a = hash(i);","    float b = hash(i + vec2(1.0, 0.0));","    float c = hash(i + vec2(0.0, 1.0));","    float d = hash(i + vec2(1.0, 1.0));","    vec2 u = f * f * (3.0 - 2.0 * f);","    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);","}","float fbm(vec2 p) {","    float v = 0.0;","    float amp = 0.5;","    for (int i = 0; i < 4; i++) {","        v += amp * vnoise(p);","        p *= 2.0;","        amp *= 0.5;","    }","    return v;","}","void main(void) {","    vec2 uv = vUv0;","    uv.x *= uAspect;","    uv *= uScale;","    float t = uTime * uSpeed;","    vec2 q = vec2(fbm(uv + vec2(0.0, t * 0.10)),","                  fbm(uv + vec2(5.2, 1.3 + t * 0.12)));","    vec2 r = vec2(fbm(uv + 1.5 * q + vec2(1.7, 9.2 - t * 0.09)),","                  fbm(uv + 1.5 * q + vec2(8.3, 2.8 + t * 0.11)));","    float f = fbm(uv + 2.0 * r);","    float s = smoothstep(0.0, 1.0, clamp(uStage, 0.0, 1.0));","    vec2 uvN = vec2(vUv0.x * uAspect, vUv0.y);","    float axis = dot(uvN, uWaveDir) + (f - 0.5) * 0.22;","    float g = mix(f, axis, s);","    float band = 0.5 + 0.5 * sin(g * uDensity * 6.2831853 - t * 0.9);","    float breathe = sin(t * 0.4 + vUv0.x * 6.2832 - vUv0.y * 4.0);","    float thr = 1.0 - uCoverage + uPulse * breathe;","    float shape = smoothstep(thr - uEdge, thr + uEdge, band);","    float dEdge = abs(vUv0.y - 0.5) * 2.0;","    shape *= 1.0 - smoothstep(1.0 - uEdgeMargin, 1.0 - uEdgeMargin * 0.2, dEdge);","    float a = shape * uOpacity;","    if (a <= 0.001) discard;","    gl_FragColor = vec4(uColor, a);","}"].join("\n"),EnergyField.prototype.initialize=function() {
  if(this.entity.render&&0!==this.entity.render.meshInstances.length) {
    this._time=0,this._fade=1,this._stage=-1,this.material=new pc.ShaderMaterial( {
      uniqueName:"EnergyFieldShader",attributes: {
        aPosition:pc.SEMANTIC_POSITION,aUv0:pc.SEMANTIC_TEXCOORD0
      },vertexGLSL:EnergyField.VS,fragmentGLSL:EnergyField.FS
    }),this.material.blendType=pc.BLEND_NORMAL,this.material.depthWrite=!1,this.material.cull=pc.CULLFACE_NONE,this.material.update(),this._pushStaticParams(),this._updateAspect(),this.material.setParameter("uTime",0);
    for(var e=this.entity.render.meshInstances,t=0;t<e.length;t++)e[t].material=this.material;
    this.on("attr",(function(e) {
      this._pushStaticParams(),"fadeOnScroll"!==e&&"fadeStartProgress"!==e&&"fadeEndProgress"!==e&&"fadeOut"!==e&&"stage2Start"!==e&&"stage2End"!==e||(this._stage=-1,this._onProgress(this._lastProgress||0))
    }),this),this._lastProgress=0,this._progressHandler=this._onProgress.bind(this),EventBus.on("scroll:progress",this._progressHandler),this._onProgress(0)
  }
  else console.warn("[energyField] No render component / mesh instances on entity.")
},EnergyField.prototype._onProgress=function(e) {
  if(this._lastProgress=e,this.material) {
    var t=this.stage2End-this.stage2Start,a=t>0?(e-this.stage2Start)/t:e>=this.stage2Start?1:0;
    (a=(a=Math.max(0,Math.min(1,a)))*a*(3-2*a))!==this._stage&&(this._stage=a,this.material.setParameter("uStage",a));
    var i=1;
    if(this.fadeOnScroll) {
      var r=this.fadeEndProgress-this.fadeStartProgress,s=r>0?(e-this.fadeStartProgress)/r:e>=this.fadeStartProgress?1:0;
      s=(s=Math.max(0,Math.min(1,s)))*s*(3-2*s),i=this.fadeOut?1-s:s
    }
    i!==this._fade&&(this._fade=i,this._pushStaticParams())
  }
},EnergyField.prototype.update=function(e) {
  this.material&&(this._time+=e,this.material.setParameter("uTime",this._time),this._updateAspect())
},EnergyField.prototype._pushStaticParams=function() {
  if(this.material) {
    var e=this.material;
    e.setParameter("uColor",[this.color.r,this.color.g,this.color.b]),e.setParameter("uOpacity",this.opacity*this._fade),e.setParameter("uScale",this.scale),e.setParameter("uDensity",this.density),e.setParameter("uCoverage",this.coverage),e.setParameter("uEdge",this.edge),e.setParameter("uSpeed",this.speed),e.setParameter("uPulse",this.pulse),e.setParameter("uEdgeMargin",this.edgeMargin);
    var t=this.waveAngle*Math.PI/180;
    e.setParameter("uWaveDir",[Math.sin(t),Math.cos(t)])
  }
},EnergyField.prototype._updateAspect=function() {
  if(this.material) {
    var e=this.entity.getLocalScale(),t=0!==e.z?e.x/e.z:1;
    this.material.setParameter("uAspect",t)
  }
},EnergyField.prototype.destroy=function() {
  this._progressHandler&&EventBus.off("scroll:progress",this._progressHandler)
};
