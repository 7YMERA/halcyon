var MovingBackground=pc.createScript("movingBackground");

MovingBackground.attributes.add("color", {
  type:"rgb",default:[1,1,1],title:"Shape Colour"
}),MovingBackground.attributes.add("opacity", {
  type:"number",default:1,min:0,max:1,title:"Opacity",description:"Overall opacity of the shapes."
}),MovingBackground.attributes.add("scale", {
  type:"number",default:3,min:.3,max:12,title:"Shape Scale",description:"Higher = more, smaller shapes. Lower = fewer, larger blobs."
}),MovingBackground.attributes.add("coverage", {
  type:"number",default:.5,min:.05,max:.95,title:"Coverage",description:"How much of the plane the shapes fill. Lower = sparser."
}),MovingBackground.attributes.add("edge", {
  type:"number",default:.12,min:.01,max:.5,title:"Edge Softness",description:"Soft (high) vs crisp (low) shape borders."
}),MovingBackground.attributes.add("speed", {
  type:"number",default:1,min:0,max:5,title:"Drift Speed",description:"How fast the shapes move/morph. 0 = frozen."
}),MovingBackground.attributes.add("pulse", {
  type:"number",default:.06,min:0,max:.3,title:"Local Breathing",description:"Shapes expand/contract by region over time while TOTAL on-screen coverage stays ~constant. 0 = drift/morph only."
}),MovingBackground.attributes.add("edgeMargin", {
  type:"number",default:.12,min:0,max:.4,title:"Edge Safe Margin",description:"Clear space kept at the plane top/bottom edges so shapes are never clipped by the boundary."
}),MovingBackground.attributes.add("fadeOnScroll", {
  type:"boolean",default:!1,title:"Fade On Scroll",description:"Fade the whole background out (or in) across a global scroll-progress window."
}),MovingBackground.attributes.add("fadeStartProgress", {
  type:"number",default:.5,min:0,max:1,precision:4,title:"Fade Start Progress",description:"Scroll progress (0–1) at which the fade begins. Full opacity before this."
}),MovingBackground.attributes.add("fadeEndProgress", {
  type:"number",default:.6,min:0,max:1,precision:4,title:"Fade End Progress",description:"Scroll progress (0–1) at which the fade completes. Fully faded after this."
}),MovingBackground.attributes.add("fadeOut", {
  type:"boolean",default:!0,title:"Fade Out (vs In)",description:"On: visible → invisible across the window. Off: invisible → visible."
}),MovingBackground.VS=["attribute vec3 aPosition;","attribute vec2 aUv0;","uniform mat4 matrix_model;","uniform mat4 matrix_viewProjection;","varying vec2 vUv0;","void main(void) {","    vUv0 = aUv0;","    gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0);","}"].join("\n"),MovingBackground.FS=["precision highp float;","varying vec2 vUv0;","uniform vec3  uColor;","uniform float uTime;","uniform float uScale;","uniform float uSpeed;","uniform float uCoverage;","uniform float uEdge;","uniform float uPulse;","uniform float uOpacity;","uniform float uAspect;","uniform float uEdgeMargin;","float hash(vec2 p) {","    p = fract(p * vec2(123.34, 456.21));","    p += dot(p, p + 45.32);","    return fract(p.x * p.y);","}","float vnoise(vec2 p) {","    vec2 i = floor(p);","    vec2 f = fract(p);","    float a = hash(i);","    float b = hash(i + vec2(1.0, 0.0));","    float c = hash(i + vec2(0.0, 1.0));","    float d = hash(i + vec2(1.0, 1.0));","    vec2 u = f * f * (3.0 - 2.0 * f);","    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);","}","float fbm(vec2 p) {","    float v = 0.0;","    float amp = 0.5;","    for (int i = 0; i < 4; i++) {","        v += amp * vnoise(p);","        p *= 2.0;","        amp *= 0.5;","    }","    return v;","}","void main(void) {","    vec2 uv = vUv0;","    uv.x *= uAspect;","    uv *= uScale;","    float t = uTime * uSpeed;","    vec2 q = vec2(fbm(uv + vec2(0.0, t * 0.10)),","                  fbm(uv + vec2(5.2, 1.3 + t * 0.12)));","    vec2 r = vec2(fbm(uv + 1.5 * q + vec2(1.7, 9.2 - t * 0.09)),","                  fbm(uv + 1.5 * q + vec2(8.3, 2.8 + t * 0.11)));","    float f = fbm(uv + 2.0 * r);","    float breathe = sin(t * 0.4 + vUv0.x * 6.2832 - vUv0.y * 4.0);","    float thr = uCoverage + uPulse * breathe;","    float shape = smoothstep(thr + uEdge, thr - uEdge, f);","    float dEdge = abs(vUv0.y - 0.5) * 2.0;","    shape *= 1.0 - smoothstep(1.0 - uEdgeMargin, 1.0 - uEdgeMargin * 0.2, dEdge);","    if (shape <= 0.001) discard;","    gl_FragColor = vec4(uColor, shape * uOpacity);","}"].join("\n"),MovingBackground.prototype.initialize=function() {
  if(this.entity.render&&0!==this.entity.render.meshInstances.length) {
    this._time=0,this._fade=1,this.material=new pc.ShaderMaterial( {
      uniqueName:"MovingBackgroundShader",attributes: {
        aPosition:pc.SEMANTIC_POSITION,aUv0:pc.SEMANTIC_TEXCOORD0
      },vertexGLSL:MovingBackground.VS,fragmentGLSL:MovingBackground.FS
    }),this.material.blendType=pc.BLEND_NORMAL,this.material.depthWrite=!1,this.material.cull=pc.CULLFACE_NONE,this.material.update(),this._pushStaticParams(),this._updateAspect(),this.material.setParameter("uTime",0);
    for(var e=this.entity.render.meshInstances,t=0;t<e.length;t++)e[t].material=this.material;
    this.on("attr",(function(e) {
      "color"!==e&&"opacity"!==e&&"scale"!==e&&"coverage"!==e&&"edge"!==e&&"speed"!==e&&"pulse"!==e&&"edgeMargin"!==e||this._pushStaticParams(),"fadeOnScroll"!==e&&"fadeStartProgress"!==e&&"fadeEndProgress"!==e&&"fadeOut"!==e||this._onProgress(this._lastProgress||0)
    }),this),this._lastProgress=0,this._progressHandler=this._onProgress.bind(this),EventBus.on("scroll:progress",this._progressHandler)
  }
  else console.warn("[movingBackground] No render component / mesh instances on entity.")
},MovingBackground.prototype._onProgress=function(e) {
  if(this._lastProgress=e,this.material) {
    var t=1;
    if(this.fadeOnScroll) {
      var a=this.fadeEndProgress-this.fadeStartProgress,i=a>0?(e-this.fadeStartProgress)/a:e>=this.fadeStartProgress?1:0;
      i=(i=Math.max(0,Math.min(1,i)))*i*(3-2*i),t=this.fadeOut?1-i:i
    }
    t!==this._fade&&(this._fade=t,this._pushStaticParams())
  }
},MovingBackground.prototype.update=function(e) {
  this.material&&(this._time+=e,this.material.setParameter("uTime",this._time),this._updateAspect())
},MovingBackground.prototype._pushStaticParams=function() {
  this.material&&(this.material.setParameter("uColor",[this.color.r,this.color.g,this.color.b]),this.material.setParameter("uOpacity",this.opacity*this._fade),this.material.setParameter("uScale",this.scale),this.material.setParameter("uCoverage",this.coverage),this.material.setParameter("uEdge",this.edge),this.material.setParameter("uSpeed",this.speed),this.material.setParameter("uPulse",this.pulse),this.material.setParameter("uEdgeMargin",this.edgeMargin))
},MovingBackground.prototype._updateAspect=function() {
  if(this.material) {
    var e=this.entity.getLocalScale(),t=0!==e.z?e.x/e.z:1;
    this.material.setParameter("uAspect",t)
  }
},MovingBackground.prototype.destroy=function() {
  this._progressHandler&&EventBus.off("scroll:progress",this._progressHandler)
};
