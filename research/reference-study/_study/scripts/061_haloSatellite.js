var HaloSatellite=pc.createScript("haloSatellite");

HaloSatellite.attributes.add("trackTarget", {
  type:"entity",title:"Track Target (the satellite)",description:"Entity the flare originates from. Defaults to this entity. If none resolves, the flare follows the cursor."
}),HaloSatellite.attributes.add("anchorOffset", {
  type:"vec3",default:[0,0,0],title:"Glint Offset (local)",description:"Local-space offset on the target where the flare originates (e.g. a panel corner). 0 = the target origin."
}),HaloSatellite.attributes.add("cameraEntity", {
  type:"entity",title:"Camera (optional)",description:"Camera used to project the target to screen. Auto-detected (first enabled, non-render-target camera) if empty."
}),HaloSatellite.attributes.add("layerName", {
  type:"string",default:"World",title:"Render Layer",description:"Layer the fullscreen flare draws on. It is forced to sort LAST (on top) within that layer; if it still appears behind something, set this to the layer that something is on (or a top overlay layer)."
}),HaloSatellite.attributes.add("intensity", {
  type:"number",default:1,min:0,max:4,title:"Intensity",description:"Overall strength of the flare. Keep modest for subtlety."
}),HaloSatellite.attributes.add("tint", {
  type:"rgb",default:[1,.86,.71],title:"Flare Tint (warm)",description:"Base colour the whole flare is multiplied by."
}),HaloSatellite.attributes.add("flareSize", {
  type:"number",default:1,min:.2,max:3,precision:3,title:"Flare Size",description:"Overall scale of the whole flare around screen centre. Lower = smaller/tighter, higher = bigger."
}),HaloSatellite.attributes.add("contrast", {
  type:"number",default:1,min:.3,max:3,precision:3,title:"Shape Contrast",description:"Punches the ghosts out of the haze. >1 = crisper, more defined shapes; <1 = softer, more glow."
}),HaloSatellite.attributes.add("colorWash", {
  type:"number",default:.1,min:0,max:.5,precision:3,title:"Colour Wash",description:"How much the bright parts wash toward white. Lower = richer, more colourful; higher = whiter/cleaner."
}),HaloSatellite.attributes.add("chroma", {
  type:"number",default:1,min:0,max:4,precision:3,title:"Chromatic Spread",description:"Separation of the R/G/B ghosts. 0 = no colour fringing (mono); 1 = original; higher = more rainbow split."
}),HaloSatellite.attributes.add("parallaxShift", {
  type:"number",default:22,min:0,max:200,title:"Flare Drift (px)",description:"How far the flare origin eases with the cursor, on top of the satellite's own parallax."
}),HaloSatellite.attributes.add("mouseIntensity", {
  type:"number",default:.35,min:0,max:1,title:"Mouse Brightness",description:"How much the cursor near the glint brightens the flare. 0 = constant."
}),HaloSatellite.attributes.add("smoothing", {
  type:"number",default:.08,min:.01,max:1,title:"Drift Smoothing",description:"Easing of the cursor-driven drift. Lower = more lag/float."
}),HaloSatellite.attributes.add("revealStart", {
  type:"number",default:0,min:0,max:1,precision:4,title:"Reveal At (progress)",description:"Scroll progress at which the flare is fully in. It fades IN over the smoothness band just before this."
}),HaloSatellite.attributes.add("revealEnd", {
  type:"number",default:.06,min:0,max:1,precision:4,title:"Fade Out At (progress)",description:"Scroll progress at which the flare starts fading OUT (over the smoothness band after it). Set to 1 to never fade out."
}),HaloSatellite.attributes.add("revealFade", {
  type:"number",default:.02,min:1e-4,max:.5,precision:4,title:"Fade Smoothness (progress)",description:"How much scroll the fade in/out takes — the higher, the softer/longer the fade."
}),HaloSatellite.VS=["attribute vec3 aPosition;","varying vec2 vUv;","void main(void) {","    vUv = aPosition.xy * 0.5 + 0.5;","    gl_Position = vec4(aPosition.xy, 0.0, 1.0);","}"].join("\n"),HaloSatellite.FS=["precision highp float;","varying vec2 vUv;","uniform float uAspect;","uniform vec2  uFlarePos;","uniform vec3  uTint;","uniform float uIntensity;","uniform float uFade;","uniform float uScale;","uniform float uContrast;","uniform float uWash;","uniform float uChroma;","vec3 cc(vec3 color, float factor, float factor2) {","    float w = color.x + color.y + color.z;","    return mix(color, vec3(w) * factor, w * factor2);","}","vec3 lensflare(vec2 uv, vec2 pos) {","    vec2 uvd = uv * length(uv);","    float s = uChroma;","    float f2  = max(1.0/(1.0+32.0*pow(length(uvd+0.80*pos),2.0)),0.0)*0.25;","    float f22 = max(1.0/(1.0+32.0*pow(length(uvd+(0.80+0.05*s)*pos),2.0)),0.0)*0.23;","    float f23 = max(1.0/(1.0+32.0*pow(length(uvd+(0.80+0.10*s)*pos),2.0)),0.0)*0.21;","    vec2 uvx = mix(uv, uvd, -0.5);","    float f4  = max(0.01-pow(length(uvx+0.40*pos),2.4),0.0)*6.0;","    float f42 = max(0.01-pow(length(uvx+(0.40+0.05*s)*pos),2.4),0.0)*5.0;","    float f43 = max(0.01-pow(length(uvx+(0.40+0.10*s)*pos),2.4),0.0)*3.0;","    uvx = mix(uv, uvd, -0.4);","    float f5  = max(0.01-pow(length(uvx+0.20*pos),5.5),0.0)*2.0;","    float f52 = max(0.01-pow(length(uvx+(0.20+0.20*s)*pos),5.5),0.0)*2.0;","    float f53 = max(0.01-pow(length(uvx+(0.20+0.40*s)*pos),5.5),0.0)*2.0;","    uvx = mix(uv, uvd, -0.5);","    float f6  = max(0.01-pow(length(uvx-0.300*pos),1.6),0.0)*6.0;","    float f62 = max(0.01-pow(length(uvx-(0.300+0.025*s)*pos),1.6),0.0)*3.0;","    float f63 = max(0.01-pow(length(uvx-(0.300+0.050*s)*pos),1.6),0.0)*5.0;","    vec3 c = vec3(0.0);","    c.r += f2 + f4 + f5 + f6;","    c.g += f22 + f42 + f52 + f62;","    c.b += f23 + f43 + f53 + f63;","    c = c * 1.3 - vec3(length(uvd) * 0.05);","    return c;","}","void main(void) {","    vec2 uv = vUv - 0.5;","    uv.x *= uAspect;","    float inv = 1.0 / max(uScale, 0.05);","    vec3 col = uTint * lensflare(uv * inv, uFlarePos * inv);","    col = cc(col, 0.5, uWash);","    col = pow(max(col, 0.0), vec3(uContrast)) * uIntensity * uFade;","    gl_FragColor = vec4(col, 1.0);","}"].join("\n"),HaloSatellite.prototype.initialize=function() {
  this._cam=null,this._world=new pc.Vec3,this._screen=new pc.Vec3,this._mx=0,this._my=0,this._dx=0,this._dy=0,this._progress=0,this._buildQuad(),this._onMove=function(t) {
    this._mx=t.clientX/window.innerWidth*2-1,this._my=t.clientY/window.innerHeight*2-1
  }
  .bind(this),window.addEventListener("mousemove",this._onMove),"undefined"!=typeof EventBus&&EventBus.on&&(this._onProgress=function(t) {
    this._progress=t
  }
  .bind(this),EventBus.on("scroll:progress",this._onProgress)),this._sceneOn=this.entity.enabled,this._placedThisFrame=!1,this._onPostRender=this._place.bind(this),this.app.scene.on("postrender",this._onPostRender),this.on("enable",(function() {
    this._sceneOn=!0
  }),this),this.on("disable",(function() {
    this._sceneOn=!1,this._material&&this._material.setParameter("uFade",0)
  }),this),this.on("attr",this._pushStatic,this),this.on("destroy",this._destroy,this)
},HaloSatellite.prototype._buildQuad=function() {
  var t=this.app.graphicsDevice,e=new pc.Mesh(t);
  e.setPositions([-1,-1,0,1,-1,0,-1,1,0,1,1,0]),e.setIndices([0,1,2,2,1,3]),e.update(pc.PRIMITIVE_TRIANGLES);
  var a=new pc.ShaderMaterial( {
    uniqueName:"HaloSatelliteFlare",attributes: {
      aPosition:pc.SEMANTIC_POSITION
    },vertexGLSL:HaloSatellite.VS,fragmentGLSL:HaloSatellite.FS
  });
  a.blendType=pc.BLEND_ADDITIVE,a.depthTest=!1,a.depthWrite=!1,a.cull=pc.CULLFACE_NONE,a.update(),this._node=new pc.GraphNode,this._mi=new pc.MeshInstance(e,a,this._node),this._mi.cull=!1,this._mi.calculateSortDistance=function() {
    return-1e9
  },this._material=a,this._mesh=e,this._pushStatic(),a.setParameter("uAspect",1),a.setParameter("uFlarePos",[0,0]),a.setParameter("uFade",0),this._layer=this.app.scene.layers.getLayerByName(this.layerName)||this.app.scene.layers.getLayerByName("World")||this.app.scene.layers.layerList[0],this._layer&&this._layer.addMeshInstances([this._mi])
},HaloSatellite.prototype._pushStatic=function() {
  this._material&&(this._material.setParameter("uTint",[this.tint.r,this.tint.g,this.tint.b]),this._material.setParameter("uIntensity",this.intensity),this._material.setParameter("uScale",this.flareSize),this._material.setParameter("uContrast",this.contrast),this._material.setParameter("uWash",this.colorWash),this._material.setParameter("uChroma",this.chroma))
},HaloSatellite.prototype._findCamera=function() {
  if(this.cameraEntity&&this.cameraEntity.camera)return this.cameraEntity;
  for(var t=this.app.root.findComponents("camera"),e=0;e<t.length;e++)if(t[e].enabled&&!t[e].renderTarget)return t[e].entity;
  return t.length?t[0].entity:null
},HaloSatellite.prototype.postUpdate=function(t) {
  this._placedThisFrame=!1;
  var e=1-Math.pow(1-this.smoothing,60*t);
  this._dx+=(this._mx-this._dx)*e,this._dy+=(this._my-this._dy)*e
},HaloSatellite.prototype._place=function() {
  if(this._material&&this._sceneOn&&!this._placedThisFrame) {
    this._placedThisFrame=!0;
    var t,e,a=window.innerWidth,i=window.innerHeight,s=i>0?a/i:1,r=this.trackTarget||this.entity,o=this.cameraEntity||this._cam||(this._cam=this._findCamera()),l=!1;
    if(o&&o.camera&&r) {
      r.getWorldTransform().transformPoint(this._world.set(this.anchorOffset.x,this.anchorOffset.y,this.anchorOffset.z),this._world);
      var n=o.getPosition(),h=o.forward;
      l=(this._world.x-n.x)*h.x+(this._world.y-n.y)*h.y+(this._world.z-n.z)*h.z<=0,o.camera.worldToScreen(this._world,this._screen),t=this._screen.x,e=this._screen.y
    }
    else t=(.5*this._mx+.5)*a,e=(.5*this._my+.5)*i;
    t+=this._dx*this.parallaxShift,e+=this._dy*this.parallaxShift,this._material.setParameter("uAspect",s),this._material.setParameter("uFlarePos",[(t/a-.5)*s,.5-e/i]);
    var c=Math.min(1,Math.hypot(this._mx-(t/a*2-1),this._my-(e/i*2-1))/1.5),m=1-this.mouseIntensity*c,d=l?0:this._revealOpacity()*this._edgeFade(t,e,a,i)*m;
    this._material.setParameter("uFade",pc.math.clamp(d,0,1))
  }
},HaloSatellite.prototype._revealOpacity=function() {
  var t=this._progress,e=Math.max(1e-4,this.revealFade);
  return t<this.revealStart-e||t>this.revealEnd+e?0:t<this.revealStart?(t-(this.revealStart-e))/e:t<=this.revealEnd?1:1-(t-this.revealEnd)/e
},HaloSatellite.prototype._edgeFade=function(t,e,a,i) {
  var s=.12*a,r=.12*i,o=Math.min(1,Math.min(t+s,a+s-t)/Math.max(s,1)),l=Math.min(1,Math.min(e+r,i+r-e)/Math.max(r,1));
  return pc.math.clamp(Math.min(o,l),0,1)
},HaloSatellite.prototype._destroy=function() {
  this._onMove&&window.removeEventListener("mousemove",this._onMove),this._onProgress&&"undefined"!=typeof EventBus&&EventBus.off&&EventBus.off("scroll:progress",this._onProgress),this._onPostRender&&this.app&&this.app.scene&&this.app.scene.off("postrender",this._onPostRender),this._layer&&this._mi&&this._layer.removeMeshInstances([this._mi]),this._material&&this._material.destroy(),this._mesh&&this._mesh.destroy(),this._material=this._mesh=this._mi=this._layer=null
};
