var RingPulse=pc.createScript("ringPulse");

RingPulse.attributes.add("startProgress", {
  type:"number",default:.14,min:0,max:1,precision:4,title:"Fire At (scroll progress)",description:"Scroll progress at which the single ring impulse fires. Re-arms when you scroll back below it."
}),RingPulse.attributes.add("duration", {
  type:"number",default:1.1,min:.1,max:6,precision:3,title:"Impulse Time (s)",description:"How long one ring takes to expand from the centre and fully fade."
}),RingPulse.attributes.add("maxRadius", {
  type:"number",default:1.3,min:.2,max:2.5,title:"Reach",description:"How far the ring travels before it dies. 1 ≈ the plane's vertical edge; ~1.4 reaches the corners."
}),RingPulse.attributes.add("startRadius", {
  type:"number",default:0,min:0,max:1,title:"Start Radius",description:"Where the ring is born. 0 = the exact centre."
}),RingPulse.attributes.add("ringWidth", {
  type:"number",default:.06,min:.005,max:.4,title:"Ring Softness",description:"Thickness / softness of the ring band. Lower = a tighter, crisper ring."
}),RingPulse.attributes.add("widthGrow", {
  type:"number",default:.5,min:0,max:3,title:"Dissipate",description:"How much the ring softens as it expands, so it naturally dissolves at the end. 0 = constant width."
}),RingPulse.attributes.add("color", {
  type:"rgb",default:[.85,.9,1],title:"Ring Colour"
}),RingPulse.attributes.add("strength", {
  type:"number",default:.35,min:0,max:2,title:"Strength",description:"Peak intensity of the ring at birth. Keep it low for a subtle pulse."
}),RingPulse.attributes.add("decay", {
  type:"number",default:1.4,min:.3,max:4,title:"Fade Curve",description:"How quickly the ring dims as it expands. Higher = fades out earlier in its travel."
}),RingPulse.attributes.add("additive", {
  type:"boolean",default:!0,title:"Additive (glow)",description:"ON = the ring adds light (a clean energy pulse). OFF = normal alpha blend (the ring tints toward its colour instead)."
}),RingPulse.attributes.add("aspect", {
  type:"number",default:0,min:0,max:8,precision:3,title:"Aspect (0 = auto)",description:"Keeps the ring circular. 0 auto-measures the PLANE's on-screen width/height (so it stays a circle at any browser size). Override with a fixed number only if the auto-measure is off (e.g. a tilted plane)."
}),RingPulse.attributes.add("cameraEntity", {
  type:"entity",title:"Camera (optional)",description:"Camera used to measure the plane's on-screen shape for the auto aspect. Auto-detected (first enabled, non-render-target camera) if left empty."
}),RingPulse.attributes.add("normalMap", {
  type:"asset",assetType:"texture",title:"Normal Map (optional)",description:"Surface detail painted onto the ring only. Set the texture to repeat. Leave empty for a clean ring."
}),RingPulse.attributes.add("normalScale", {
  type:"number",default:3,min:.2,max:30,title:"Normal Tiling",description:"How many times the normal map repeats across the plane."
}),RingPulse.attributes.add("normalStrength", {
  type:"number",default:.04,min:0,max:.4,title:"Normal Relief",description:"How much the normal map ripples the ring band (in/out along the radius). 0 = flat."
}),RingPulse.attributes.add("normalSpeed", {
  type:"number",default:.5,min:0,max:4,title:"Normal Drift",description:"How fast the normal-map pattern scrolls while the ring lives. 0 = frozen."
}),RingPulse.attributes.add("normalShade", {
  type:"number",default:.5,min:0,max:1.5,title:"Normal Shading",description:"How strongly the normal map lights/darkens the ring as relief. 0 = no shading (only the radius ripple)."
}),RingPulse.VS=["attribute vec3 aPosition;","attribute vec2 aUv0;","uniform mat4 matrix_model;","uniform mat4 matrix_viewProjection;","varying vec2 vUv;","void main(void) {","    vUv = aUv0;","    gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0);","}"].join("\n"),RingPulse.FS=["precision highp float;","varying vec2 vUv;","uniform vec3  uColor;","uniform float uRadius;","uniform float uWidth;","uniform float uAmp;","uniform float uAspect;","uniform sampler2D uNormal;","uniform float uUseNormal;","uniform float uNormalScale;","uniform float uNormalStrength;","uniform float uNormalShade;","uniform float uNormalSpeed;","uniform float uTime;","void main(void) {","    vec2 c = (vUv - 0.5) * 2.0;","    c.x *= uAspect;","    float d = length(c);","    float shade = 1.0;","    if (uUseNormal > 0.5) {","        vec2 nuv = (vUv - 0.5) * uNormalScale + 0.5 + vec2(uTime * uNormalSpeed * 0.05, -uTime * uNormalSpeed * 0.04);","        vec3 nrm = texture2D(uNormal, nuv).xyz * 2.0 - 1.0;","        vec2 rdir = d > 1e-4 ? c / d : vec2(0.0);","        d += dot(nrm.xy, rdir) * uNormalStrength;","        shade = clamp(1.0 + (nrm.x * 0.6 + nrm.y * 0.4) * uNormalShade, 0.0, 2.0);","    }","    float dr = (d - uRadius) / max(uWidth, 1e-4);","    float ring = exp(-dr * dr);","    float a = ring * uAmp * shade;","    if (a <= 0.002) discard;","    gl_FragColor = vec4(uColor, a);","}"].join("\n"),RingPulse.prototype.initialize=function() {
  if(this.entity.render&&0!==this.entity.render.meshInstances.length) {
    this._armed=!0,this._playing=!1,this._t=0,this._lastProgress=0,this._cam=null,this._sv=new pc.Vec3,this._sp=new pc.Vec3,this.material=new pc.ShaderMaterial( {
      uniqueName:"RingPulseShader",attributes: {
        aPosition:pc.SEMANTIC_POSITION,aUv0:pc.SEMANTIC_TEXCOORD0
      },vertexGLSL:RingPulse.VS,fragmentGLSL:RingPulse.FS
    }),this.material.blendType=this.additive?pc.BLEND_ADDITIVEALPHA:pc.BLEND_NORMAL,this.material.depthWrite=!1,this.material.cull=pc.CULLFACE_NONE,this.material.update(),this._blank=new pc.Texture(this.app.graphicsDevice, {
      width:1,height:1,mipmaps:!1
    }),this._blank.lock().set([128,128,255,255]),this._blank.unlock(),this._pushStaticParams(),this._applyNormal(),this.material.setParameter("uRadius",0),this.material.setParameter("uWidth",this.ringWidth),this.material.setParameter("uTime",0),this.material.setParameter("uAmp",0);
    for(var t=this.entity.render.meshInstances,e=0;e<t.length;e++)t[e].material=this.material;
    this._handler=this._onProgress.bind(this),EventBus.on("scroll:progress",this._handler),this.on("enable",(function() {
      this._armed=this._lastProgress<this.startProgress,this._playing=!1,this._setAmp(0)
    }),this),this.on("disable",(function() {
      this._playing=!1,this._setAmp(0)
    }),this),this.on("attr",(function(t) {
      "additive"===t&&this.material&&(this.material.blendType=this.additive?pc.BLEND_ADDITIVEALPHA:pc.BLEND_NORMAL,this.material.update()),this._pushStaticParams(),"normalMap"===t&&this._applyNormal()
    }),this),this.on("destroy",(function() {
      this._handler&&EventBus.off("scroll:progress",this._handler),this._blank&&(this._blank.destroy(),this._blank=null)
    }),this)
  }
  else console.warn("[ringPulse] No render component / mesh instances on entity.")
},RingPulse.prototype._pushStaticParams=function() {
  this.material&&(this.material.setParameter("uColor",[this.color.r,this.color.g,this.color.b]),this.material.setParameter("uAspect",this._aspect()),this.material.setParameter("uNormalScale",this.normalScale),this.material.setParameter("uNormalStrength",this.normalStrength),this.material.setParameter("uNormalShade",this.normalShade),this.material.setParameter("uNormalSpeed",this.normalSpeed))
},RingPulse.prototype._applyNormal=function() {
  if(this.material) {
    var t=this.normalMap,e=t&&t.resource?t.resource:null;
    !t||e||this._normalPending||(this._normalPending=!0,t.ready((function() {
      this._normalPending=!1,this._applyNormal()
    }),this),this.app.assets.load(t)),e&&(e.addressU=pc.ADDRESS_REPEAT,e.addressV=pc.ADDRESS_REPEAT),this.material.setParameter("uNormal",e||this._blank),this.material.setParameter("uUseNormal",e?1:0)
  }
},RingPulse.prototype._aspect=function() {
  if(this.aspect>0)return this.aspect;
  var t=this._planeAspect();
  if(t&&t>0)return t;
  var e=this.app.graphicsDevice;
  return e.height>0?e.width/e.height:1
},RingPulse.prototype._planeAspect=function() {
  var t=this.cameraEntity||this._cam||(this._cam=this._findCamera());
  if(!(t&&t.camera&&this.entity.render&&this.entity.render.meshInstances.length))return null;
  for(var e=this.app.graphicsDevice,i=e.canvas&&e.canvas.clientWidth||e.width,a=e.canvas&&e.canvas.clientHeight||e.height,r=this.entity.render.meshInstances[0].aabb,s=r.center,n=r.halfExtents,l=1e9,o=1e9,h=-1e9,m=-1e9,u=0;u<8;u++) {
    var d=1&u?1:-1,p=2&u?1:-1,c=4&u?1:-1;
    this._sv.set(s.x+n.x*d,s.y+n.y*p,s.z+n.z*c),t.camera.worldToScreen(this._sv,this._sp);
    var g=this._sp.x/i,f=this._sp.y/a;
    g<l&&(l=g),g>h&&(h=g),f<o&&(o=f),f>m&&(m=f)
  }
  var y=(m-o)*a;
  return y>1e-4?(h-l)*i/y:null
},RingPulse.prototype._findCamera=function() {
  if(this.cameraEntity&&this.cameraEntity.camera)return this.cameraEntity;
  for(var t=this.app.root.findComponents("camera"),e=0;e<t.length;e++)if(t[e].enabled&&!t[e].renderTarget)return t[e].entity;
  return t.length?t[0].entity:null
},RingPulse.prototype._setAmp=function(t) {
  this.material&&this.material.setParameter("uAmp",t)
},RingPulse.prototype._onProgress=function(t) {
  this._lastProgress=t,this._armed&&t>=this.startProgress?(this._armed=!1,this._playing=!0,this._t=0,window.__sceneWarmup||EventBus.emit("audio:ringPulse")):!this._armed&&t<this.startProgress-.005&&(this._armed=!0)
},RingPulse.prototype.update=function(t) {
  if(this._playing&&this.material) {
    this._t+=t;
    var e=this._t/Math.max(this.duration,.001);
    if(e>=1)return this._playing=!1,void this._setAmp(0);
    var i=this.startRadius+e*(this.maxRadius-this.startRadius),a=this.ringWidth*(1+this.widthGrow*e),r=pc.math.clamp(e/.06,0,1),s=this.strength*r*Math.pow(1-e,this.decay);
    this.material.setParameter("uRadius",i),this.material.setParameter("uWidth",a),this.material.setParameter("uTime",this._t),this._setAmp(s),this.material.setParameter("uAspect",this._aspect())
  }
};
