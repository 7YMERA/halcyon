var GradientPlane=pc.createScript("gradientPlane");

GradientPlane.attributes.add("colorA", {
  type:"rgb",default:[.05,.1,.25],title:"Colour A (start)"
}),GradientPlane.attributes.add("positionA", {
  type:"number",default:0,min:0,max:1,precision:3,title:"Position A",description:"Where Colour A sits along the gradient (0 = start edge, 1 = end edge)."
}),GradientPlane.attributes.add("colorB", {
  type:"rgb",default:[.55,.3,.35],title:"Colour B (middle)"
}),GradientPlane.attributes.add("positionB", {
  type:"number",default:.5,min:0,max:1,precision:3,title:"Position B",description:"Where Colour B sits along the gradient (0 = start edge, 1 = end edge). Keep between A and C."
}),GradientPlane.attributes.add("colorC", {
  type:"rgb",default:[.9,.55,.2],title:"Colour C (end)"
}),GradientPlane.attributes.add("positionC", {
  type:"number",default:1,min:0,max:1,precision:3,title:"Position C",description:"Where Colour C sits along the gradient (0 = start edge, 1 = end edge)."
}),GradientPlane.attributes.add("angle", {
  type:"number",default:90,min:-180,max:180,precision:1,title:"Angle (deg)",description:"Gradient direction. 0 = bottom→top, 90 = left→right, 180 = top→bottom."
}),GradientPlane.attributes.add("smooth", {
  type:"boolean",default:!0,title:"Smooth Blend",description:"ON: eased (smoothstep) transition between the two stops. OFF: straight linear ramp."
}),GradientPlane.attributes.add("opacity", {
  type:"number",default:1,min:0,max:1,precision:3,title:"Opacity",description:"Overall opacity of the gradient over whatever is behind the plane."
}),GradientPlane.attributes.add("bottomFade", {
  type:"number",default:0,min:0,max:1,title:"Bottom Fade to Transparent",description:"Fade the gradient to transparent over this fraction of its height at the bottom edge, so it dissolves into whatever is behind the plane. 0 = off."
}),GradientPlane.attributes.add("bottomFadeFlip", {
  type:"boolean",default:!0,title:"Bottom Fade — Flip Edge",description:"Which edge counts as the bottom. Toggle if the fade lands on the top instead."
}),GradientPlane.attributes.add("bottomFadeTilt", {
  type:"number",default:0,min:-1,max:1,title:"Bottom Fade Tilt",description:"Tilt the fade line diagonally instead of horizontal. 0 = horizontal; ± slopes it the two ways. Tune by eye."
}),GradientPlane.attributes.add("bottomFadeMin", {
  type:"number",default:.05,min:0,max:.5,title:"Bottom Fade Min (edge)",description:"Guarantees at least this much fade right at the bottom edge (fraction of height), so a heavy Tilt never leaves a hard plane edge on the steep side. 0 = off. Keep it smaller than Bottom Fade to Transparent."
}),GradientPlane.attributes.add("topFade", {
  type:"number",default:0,min:0,max:1,title:"Top Fade to Transparent",description:"Fade the gradient to transparent over this fraction of its height at the TOP edge (the opposite edge to the bottom fade). 0 = off. Combine with Bottom Fade to fade both ends."
}),GradientPlane.attributes.add("topFadeTilt", {
  type:"number",default:0,min:-1,max:1,title:"Top Fade Tilt",description:"Tilt the top fade line diagonally instead of horizontal. 0 = horizontal; ± slopes it the two ways. Tune by eye."
}),GradientPlane.attributes.add("topFadeMin", {
  type:"number",default:.05,min:0,max:.5,title:"Top Fade Min (edge)",description:"Guarantees at least this much fade right at the top edge (fraction of height), so a heavy Tilt never leaves a hard plane edge on the steep side. 0 = off. Keep it smaller than Top Fade to Transparent."
}),GradientPlane.VS=["attribute vec3 aPosition;","attribute vec2 aUv0;","uniform mat4 matrix_model;","uniform mat4 matrix_viewProjection;","varying vec2 vUv0;","void main(void) {","    vUv0 = aUv0;","    gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0);","}"].join("\n"),GradientPlane.FS=["precision highp float;","varying vec2 vUv0;","uniform vec3  uColorA;","uniform vec3  uColorB;","uniform vec3  uColorC;","uniform float uPosA;","uniform float uPosB;","uniform float uPosC;","uniform vec2  uDir;","uniform float uSmooth;","uniform float uOpacity;","uniform float uFadeHeight;","uniform float uFadeFlip;","uniform float uFadeTilt;","uniform float uFadeMin;","uniform float uTopFadeHeight;","uniform float uTopFadeTilt;","uniform float uTopFadeMin;","float ramp(float g, float a, float b) {","    float d = (b - a >= 0.0) ? max(b - a, 1e-4) : min(b - a, -1e-4);","    float t = clamp((g - a) / d, 0.0, 1.0);","    return (uSmooth > 0.5) ? t * t * (3.0 - 2.0 * t) : t;","}","void main(void) {","    float g = dot(vUv0 - 0.5, uDir) + 0.5;","    vec3 col = (g < uPosB)","        ? mix(uColorA, uColorB, ramp(g, uPosA, uPosB))","        : mix(uColorB, uColorC, ramp(g, uPosB, uPosC));","    float alpha = uOpacity;","    if (uFadeHeight > 0.0) {","        float db = (uFadeFlip > 0.5) ? (1.0 - vUv0.y) : vUv0.y;","        float dbTilt = db + (vUv0.x - 0.5) * uFadeTilt;","        float aMain = smoothstep(0.0, max(uFadeHeight, 0.0001), dbTilt);","        float aEdge = smoothstep(0.0, max(uFadeMin, 0.0001), db);","        alpha *= min(aMain, aEdge);","    }","    if (uTopFadeHeight > 0.0) {","        float dbT = (uFadeFlip > 0.5) ? (1.0 - vUv0.y) : vUv0.y;","        float dt  = 1.0 - dbT;","        float dtTilt = dt + (vUv0.x - 0.5) * uTopFadeTilt;","        float aMainT = smoothstep(0.0, max(uTopFadeHeight, 0.0001), dtTilt);","        float aEdgeT = smoothstep(0.0, max(uTopFadeMin, 0.0001), dt);","        alpha *= min(aMainT, aEdgeT);","    }","    gl_FragColor = vec4(col, alpha);","}"].join("\n"),GradientPlane.prototype.initialize=function() {
  if(this.entity.render&&0!==this.entity.render.meshInstances.length) {
    this.material=new pc.ShaderMaterial( {
      uniqueName:"GradientPlaneShader",attributes: {
        aPosition:pc.SEMANTIC_POSITION,aUv0:pc.SEMANTIC_TEXCOORD0
      },vertexGLSL:GradientPlane.VS,fragmentGLSL:GradientPlane.FS
    }),this.material.blendType=pc.BLEND_NORMAL,this.material.depthWrite=!1,this.material.cull=pc.CULLFACE_NONE,this.material.update(),this._pushParams(),this._touched=[];
    var t=this.material,e=this;
    this.entity.render.meshInstances.forEach((function(a) {
      e._touched.push( {
        mi:a,original:a.material
      }),a.material=t
    })),this.on("attr",(function() {
      this._pushParams()
    }),this),this.on("destroy",this._restore,this)
  }
  else console.warn("[gradientPlane] No render component / mesh instances on entity.")
},GradientPlane.prototype._pushParams=function() {
  if(this.material) {
    var t=this.material;
    t.setParameter("uColorA",[this.colorA.r,this.colorA.g,this.colorA.b]),t.setParameter("uColorB",[this.colorB.r,this.colorB.g,this.colorB.b]),t.setParameter("uColorC",[this.colorC.r,this.colorC.g,this.colorC.b]),t.setParameter("uPosA",this.positionA),t.setParameter("uPosB",this.positionB),t.setParameter("uPosC",this.positionC),t.setParameter("uSmooth",this.smooth?1:0),t.setParameter("uOpacity",this.opacity),t.setParameter("uFadeHeight",this.bottomFade),t.setParameter("uFadeFlip",this.bottomFadeFlip?1:0),t.setParameter("uFadeTilt",this.bottomFadeTilt),t.setParameter("uFadeMin",this.bottomFadeMin),t.setParameter("uTopFadeHeight",this.topFade),t.setParameter("uTopFadeTilt",this.topFadeTilt),t.setParameter("uTopFadeMin",this.topFadeMin);
    var e=this.angle*Math.PI/180;
    t.setParameter("uDir",[Math.sin(e),Math.cos(e)]),t.update()
  }
},GradientPlane.prototype._restore=function() {
  this._touched&&(this._touched.forEach((function(t) {
    t.mi.material=t.original
  })),this._touched=null)
};
