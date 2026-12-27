var Glow=pc.createScript("glow");

Glow.attributes.add("intensity", {
  type:"number",default:1.2,min:0,max:10,precision:3,title:"Intensity",description:"Overall brightness of the glow. Values > 1 blow the core out to white and feed the scene bloom (LDR pipeline)."
}),Glow.attributes.add("radius", {
  type:"number",default:.8,min:.02,max:2,precision:3,title:"Radius",description:"How far the glow reaches from the plane centre. 1 ≈ touches the plane edges; lower = a tighter core, higher = fills past the edges."
}),Glow.attributes.add("color", {
  type:"rgb",default:[.35,.6,1],title:"Color"
}),Glow.attributes.add("pulse", {
  type:"number",default:0,min:0,max:1,precision:3,title:"Pulse",description:"Breathing depth. 0 = steady glow; 1 = dims all the way to black between beats. Speed is set below."
}),Glow.attributes.add("pulseSpeed", {
  type:"number",default:1,min:0,max:10,precision:2,title:"Pulse Speed (Hz)",description:"Beats per second, used only when Pulse > 0."
}),Glow.attributes.add("softness", {
  type:"number",default:2,min:.25,max:6,precision:2,title:"Softness",description:"Falloff shape from centre to edge. 1 = linear; higher = a softer, more concentrated core."
}),Glow.attributes.add("center", {
  type:"vec2",default:[.5,.5],precision:3,title:"Center (U, V)",description:"UV point the glow is brightest at. 0.5,0.5 = the mesh UV centre. Nudge this to move the hot spot without re-doing the UVs in Blender."
}),Glow.attributes.add("verticalFade", {
  type:"number",default:0,min:0,max:1,precision:3,title:"Vertical Fade",description:"Linear fade toward the top and bottom UV edges (a straight vertical falloff, unlike the radial Softness). 0 = off; 1 = fully faded at the top/bottom edges. Left/right are untouched."
}),Glow.attributes.add("coreStrength", {
  type:"number",default:1,min:0,max:1,precision:3,title:"Core Strength",description:"Brightness of the hot centre only. 1 = unchanged (original look). Lower tones down the white blown-out core while leaving the rest of the glow exactly as-is."
}),Glow.attributes.add("coreSize", {
  type:"number",default:.5,min:.01,max:1,precision:3,title:"Core Size",description:'How much of the inner glow counts as "core" for Core Strength (as a fraction of the falloff). Only has an effect when Core Strength < 1.'
}),Glow.VS=["attribute vec3 aPosition;","attribute vec2 aUv0;","uniform mat4 matrix_model;","uniform mat4 matrix_viewProjection;","varying vec2 vUv0;","void main(void) {","    vUv0 = aUv0;","    gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0);","}"].join("\n"),Glow.FS=["precision highp float;","varying vec2 vUv0;","uniform vec3  uColor;","uniform float uIntensity;","uniform float uRadius;","uniform float uSoftness;","uniform float uPulse;","uniform vec2  uCenter;","uniform float uCoreStrength;","uniform float uCoreSize;","uniform float uFadeV;","uniform float uOpacity;","void main(void) {","    vec2 p = (vUv0 - uCenter) * 2.0;","    float d = length(p);","    float g = clamp(1.0 - d / max(uRadius, 1e-3), 0.0, 1.0);","    g = pow(g, uSoftness);","    float coreMask = smoothstep(1.0 - uCoreSize, 1.0, g);","    float coreMul  = mix(1.0, uCoreStrength, coreMask);","    float vd    = abs(vUv0.y - 0.5) * 2.0;","    float fadeV = clamp(1.0 - uFadeV * vd, 0.0, 1.0);","    vec3 col = uColor * (uIntensity * g * uPulse * coreMul * fadeV * uOpacity);","    col = pow(col, vec3(1.0 / 2.2));","    gl_FragColor = vec4(col, 1.0);","}"].join("\n"),Glow.prototype.initialize=function() {
  this._time=0;
  var e=new pc.ShaderMaterial( {
    uniqueName:"Glow",attributes: {
      aPosition:pc.SEMANTIC_POSITION,aUv0:pc.SEMANTIC_TEXCOORD0
    },vertexGLSL:Glow.VS,fragmentGLSL:Glow.FS
  });
  e.blendType=pc.BLEND_ADDITIVE,e.depthTest=!0,e.depthWrite=!1,e.cull=pc.CULLFACE_NONE,this.material=e,this._apply(),e.setParameter("uOpacity",1),e.update();
  var t=this.entity.render||this.entity.model;
  if(t&&t.meshInstances) {
    this._touched=[];
    var o=this;
    t.meshInstances.forEach((function(t) {
      o._touched.push( {
        mi:t,original:t.material
      }),t.material=e
    })),this.on("attr",(function() {
      this._apply(),this.material.update()
    }),this),this.on("destroy",this._restore,this)
  }
  else console.warn('[glow] No Render/Model component on "'+this.entity.name+'" — nothing to make glow.')
},Glow.prototype._apply=function() {
  var e=this.material;
  e&&(e.setParameter("uColor",[this.color.r,this.color.g,this.color.b]),e.setParameter("uIntensity",this.intensity),e.setParameter("uRadius",this.radius),e.setParameter("uSoftness",this.softness),e.setParameter("uPulse",this._pulseMul()),e.setParameter("uCenter",[this.center.x,this.center.y]),e.setParameter("uCoreStrength",this.coreStrength),e.setParameter("uCoreSize",this.coreSize),e.setParameter("uFadeV",this.verticalFade))
},Glow.prototype._pulseMul=function() {
  if(this.pulse<=0)return 1;
  var e=.5+.5*Math.sin(this._time*this.pulseSpeed*2*Math.PI);
  return 1-this.pulse*(1-e)
},Glow.prototype.update=function(e) {
  !this.material||this.pulse<=0||(this._time+=e,this.material.setParameter("uPulse",this._pulseMul()))
},Glow.prototype._restore=function() {
  this._touched&&(this._touched.forEach((function(e) {
    e.mi.material=e.original
  })),this._touched=null)
};
