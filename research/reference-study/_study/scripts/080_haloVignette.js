var HaloVignette=pc.createScript("haloVignette");

HaloVignette.attributes.add("intensity", {
  type:"number",default:.8,min:0,max:4,precision:3,title:"Intensity",description:"Overall strength of the whole vignette. Keep modest — additive corner light stacks up fast."
}),HaloVignette.attributes.add("layerName", {
  type:"string",default:"World",title:"Render Layer",description:"Layer the fullscreen pass draws on. Forced to sort LAST within that layer, so it sits on top of that layer's transparents."
}),HaloVignette.attributes.add("cornerTL", {
  type:"number",default:1,min:0,max:1,precision:3,title:"Corner · Top Left",description:"Strength of the top-left halo. 0 disables that corner entirely (and skips its shader cost)."
}),HaloVignette.attributes.add("cornerTR", {
  type:"number",default:1,min:0,max:1,precision:3,title:"Corner · Top Right"
}),HaloVignette.attributes.add("cornerBL", {
  type:"number",default:1,min:0,max:1,precision:3,title:"Corner · Bottom Left"
}),HaloVignette.attributes.add("cornerBR", {
  type:"number",default:1,min:0,max:1,precision:3,title:"Corner · Bottom Right"
}),HaloVignette.attributes.add("tintA", {
  type:"rgb",default:[1,.86,.71],title:"Tint A (TL + BR)",description:"Colour of the top-left / bottom-right diagonal pair. Two tints on opposite diagonals give the classic anamorphic cross-wash."
}),HaloVignette.attributes.add("tintB", {
  type:"rgb",default:[.71,.84,1],title:"Tint B (TR + BL)",description:"Colour of the top-right / bottom-left diagonal pair. Set equal to Tint A for a uniform vignette."
}),HaloVignette.attributes.add("colorWash", {
  type:"number",default:.1,min:0,max:.5,precision:3,title:"Colour Wash",description:"How much the bright parts wash toward white. Lower = richer colour; higher = whiter/cleaner."
}),HaloVignette.attributes.add("chroma", {
  type:"number",default:1,min:0,max:4,precision:3,title:"Chromatic Spread",description:"Separation of the R/G/B ghosts. 0 = mono (no fringing); higher = more rainbow split."
}),HaloVignette.attributes.add("flareSize", {
  type:"number",default:1,min:.2,max:3,precision:3,title:"Halo Size",description:"Overall scale of each corner halo. Lower = tighter halos hugging the corners; higher = ghosts reaching further across the frame."
}),HaloVignette.attributes.add("contrast", {
  type:"number",default:1,min:.3,max:3,precision:3,title:"Shape Contrast",description:">1 = crisper, more defined ghost shapes; <1 = softer, hazier glow."
}),HaloVignette.attributes.add("inset", {
  type:"number",default:0,min:-.6,max:.8,precision:3,title:"Corner Inset",description:"Slides the four origins along their diagonals. 0 = exactly the corners; positive = pulled toward screen centre; negative = pushed OUTSIDE the frame (only the halo tails reach in — the subtlest look)."
}),HaloVignette.attributes.add("centerMask", {
  type:"number",default:.6,min:0,max:1,precision:3,title:"Centre Protect",description:"How much the middle of the screen is shielded from the halos so the subject stays clean. 0 = ghosts roam the whole frame; 1 = light strictly at the edges/corners."
}),HaloVignette.attributes.add("maskRadius", {
  type:"number",default:.35,min:.05,max:1,precision:3,title:"Protect Radius",description:"Radius of the protected centre zone (0.5 ≈ half the screen height)."
}),HaloVignette.attributes.add("maskSoftness", {
  type:"number",default:.25,min:.01,max:1,precision:3,title:"Protect Softness",description:"Width of the falloff between the protected centre and the glowing edges."
}),HaloVignette.attributes.add("breatheAmount", {
  type:"number",default:.08,min:0,max:.5,precision:3,title:"Breathe Amount",description:"Slow per-corner intensity pulse so the vignette feels alive. 0 = static. Each corner breathes out of phase."
}),HaloVignette.attributes.add("breatheSpeed", {
  type:"number",default:.5,min:0,max:4,precision:3,title:"Breathe Speed (Hz-ish)",description:"How fast the breathing cycles."
}),HaloVignette.attributes.add("parallax", {
  type:"number",default:18,min:0,max:200,title:"Cursor Drift (px)",description:"How far the halo origins ease with the cursor — ties the vignette into the scene's mouse parallax. 0 = fixed."
}),HaloVignette.attributes.add("smoothing", {
  type:"number",default:.07,min:.01,max:1,precision:3,title:"Drift Smoothing",description:"Easing of the cursor drift. Lower = more lag/float."
}),HaloVignette.attributes.add("revealStart", {
  type:"number",default:0,min:0,max:1,precision:4,title:"Reveal At (progress)",description:"Scroll progress at which the vignette is fully in (fades in over the smoothness band before it)."
}),HaloVignette.attributes.add("revealEnd", {
  type:"number",default:1,min:0,max:1,precision:4,title:"Fade Out At (progress)",description:"Scroll progress at which it starts fading out. Default 1 = never fades out (always on)."
}),HaloVignette.attributes.add("revealFade", {
  type:"number",default:.02,min:1e-4,max:.5,precision:4,title:"Fade Smoothness (progress)"
}),HaloVignette.VS=["attribute vec3 aPosition;","varying vec2 vUv;","void main(void) {","    vUv = aPosition.xy * 0.5 + 0.5;","    gl_Position = vec4(aPosition.xy, 0.0, 1.0);","}"].join("\n"),HaloVignette.FS=["precision highp float;","varying vec2 vUv;","uniform float uAspect;","uniform float uTime;","uniform float uFade;","uniform float uIntensity;","uniform float uScale;","uniform float uContrast;","uniform float uWash;","uniform float uChroma;","uniform vec3  uTintA;","uniform vec3  uTintB;","uniform vec4  uWeights;","uniform float uInset;","uniform float uCenterMask;","uniform float uMaskRadius;","uniform float uMaskSoft;","uniform float uBreatheAmt;","uniform float uBreatheSpeed;","uniform vec2  uDrift;","vec3 cc(vec3 color, float factor, float factor2) {","    float w = color.x + color.y + color.z;","    return mix(color, vec3(w) * factor, w * factor2);","}","vec3 lensflare(vec2 uv, vec2 pos) {","    vec2 uvd = uv * length(uv);","    float s = uChroma;","    float f2  = max(1.0/(1.0+32.0*pow(length(uvd+0.80*pos),2.0)),0.0)*0.25;","    float f22 = max(1.0/(1.0+32.0*pow(length(uvd+(0.80+0.05*s)*pos),2.0)),0.0)*0.23;","    float f23 = max(1.0/(1.0+32.0*pow(length(uvd+(0.80+0.10*s)*pos),2.0)),0.0)*0.21;","    vec2 uvx = mix(uv, uvd, -0.5);","    float f4  = max(0.01-pow(length(uvx+0.40*pos),2.4),0.0)*6.0;","    float f42 = max(0.01-pow(length(uvx+(0.40+0.05*s)*pos),2.4),0.0)*5.0;","    float f43 = max(0.01-pow(length(uvx+(0.40+0.10*s)*pos),2.4),0.0)*3.0;","    uvx = mix(uv, uvd, -0.4);","    float f5  = max(0.01-pow(length(uvx+0.20*pos),5.5),0.0)*2.0;","    float f52 = max(0.01-pow(length(uvx+(0.20+0.20*s)*pos),5.5),0.0)*2.0;","    float f53 = max(0.01-pow(length(uvx+(0.20+0.40*s)*pos),5.5),0.0)*2.0;","    uvx = mix(uv, uvd, -0.5);","    float f6  = max(0.01-pow(length(uvx-0.300*pos),1.6),0.0)*6.0;","    float f62 = max(0.01-pow(length(uvx-(0.300+0.025*s)*pos),1.6),0.0)*3.0;","    float f63 = max(0.01-pow(length(uvx-(0.300+0.050*s)*pos),1.6),0.0)*5.0;","    vec3 c = vec3(0.0);","    c.r += f2 + f4 + f5 + f6;","    c.g += f22 + f42 + f52 + f62;","    c.b += f23 + f43 + f53 + f63;","    c = c * 1.3 - vec3(length(uvd) * 0.05);","    return c;","}","vec3 corner(vec2 uv, vec2 pos, float weight, vec3 tint, float phase) {","    if (weight < 0.001) return vec3(0.0);","    float breathe = 1.0 + uBreatheAmt * sin(uTime * uBreatheSpeed * 6.2831853 + phase);","    float inv = 1.0 / max(uScale, 0.05);","    return tint * lensflare(uv * inv, (pos + uDrift) * inv) * (weight * breathe);","}","void main(void) {","    vec2 uv = vUv - 0.5;","    uv.x *= uAspect;","    float hx = 0.5 * uAspect;","    float k = 1.0 - uInset;","    vec3 col = vec3(0.0);","    col += corner(uv, vec2(-hx,  0.5) * k, uWeights.x, uTintA, 0.0);","    col += corner(uv, vec2( hx,  0.5) * k, uWeights.y, uTintB, 1.7);","    col += corner(uv, vec2(-hx, -0.5) * k, uWeights.z, uTintB, 3.4);","    col += corner(uv, vec2( hx, -0.5) * k, uWeights.w, uTintA, 5.1);","    float m = smoothstep(uMaskRadius - uMaskSoft * 0.5, uMaskRadius + uMaskSoft * 0.5, length(uv));","    col *= mix(1.0, m, uCenterMask);","    col = cc(col, 0.5, uWash);","    col = pow(max(col, 0.0), vec3(uContrast)) * uIntensity * uFade;","    gl_FragColor = vec4(col, 1.0);","}"].join("\n"),HaloVignette.prototype.initialize=function() {
  this._mx=0,this._my=0,this._dx=0,this._dy=0,this._time=0,this._progress=0,this._buildQuad(),this._onMove=function(t) {
    this._mx=t.clientX/window.innerWidth*2-1,this._my=t.clientY/window.innerHeight*2-1
  }
  .bind(this),window.addEventListener("mousemove",this._onMove),"undefined"!=typeof EventBus&&EventBus.on&&(this._onProgress=function(t) {
    this._progress=t
  }
  .bind(this),EventBus.on("scroll:progress",this._onProgress)),this.on("attr",this._pushStatic,this),this.on("disable",(function() {
    this._material&&this._material.setParameter("uFade",0)
  }),this),this.on("destroy",this._destroy,this)
},HaloVignette.prototype._buildQuad=function() {
  var t=this.app.graphicsDevice,e=new pc.Mesh(t);
  e.setPositions([-1,-1,0,1,-1,0,-1,1,0,1,1,0]),e.setIndices([0,1,2,2,1,3]),e.update(pc.PRIMITIVE_TRIANGLES);
  var i=new pc.ShaderMaterial( {
    uniqueName:"HaloVignette",attributes: {
      aPosition:pc.SEMANTIC_POSITION
    },vertexGLSL:HaloVignette.VS,fragmentGLSL:HaloVignette.FS
  });
  i.blendType=pc.BLEND_ADDITIVE,i.depthTest=!1,i.depthWrite=!1,i.cull=pc.CULLFACE_NONE,i.update(),this._node=new pc.GraphNode,this._mi=new pc.MeshInstance(e,i,this._node),this._mi.cull=!1,this._mi.calculateSortDistance=function() {
    return-1e9
  },this._material=i,this._mesh=e,this._pushStatic(),i.setParameter("uAspect",1),i.setParameter("uTime",0),i.setParameter("uDrift",[0,0]),i.setParameter("uFade",0),this._layer=this.app.scene.layers.getLayerByName(this.layerName)||this.app.scene.layers.getLayerByName("World")||this.app.scene.layers.layerList[0],this._layer&&this._layer.addMeshInstances([this._mi])
},HaloVignette.prototype._pushStatic=function() {
  var t=this._material;
  t&&(t.setParameter("uIntensity",this.intensity),t.setParameter("uScale",this.flareSize),t.setParameter("uContrast",this.contrast),t.setParameter("uWash",this.colorWash),t.setParameter("uChroma",this.chroma),t.setParameter("uTintA",[this.tintA.r,this.tintA.g,this.tintA.b]),t.setParameter("uTintB",[this.tintB.r,this.tintB.g,this.tintB.b]),t.setParameter("uWeights",[this.cornerTL,this.cornerTR,this.cornerBL,this.cornerBR]),t.setParameter("uInset",this.inset),t.setParameter("uCenterMask",this.centerMask),t.setParameter("uMaskRadius",this.maskRadius),t.setParameter("uMaskSoft",Math.max(.01,this.maskSoftness)),t.setParameter("uBreatheAmt",this.breatheAmount),t.setParameter("uBreatheSpeed",this.breatheSpeed))
},HaloVignette.prototype.update=function(t) {
  if(this._material) {
    this._time+=t;
    var e=1-Math.pow(1-this.smoothing,60*t);
    this._dx+=(this._mx-this._dx)*e,this._dy+=(this._my-this._dy)*e;
    var i=window.innerWidth,a=window.innerHeight,r=a>0?i/a:1;
    this._material.setParameter("uAspect",r),this._material.setParameter("uTime",this._time),this._material.setParameter("uDrift",[this._dx*this.parallax/Math.max(a,1),-this._dy*this.parallax/Math.max(a,1)]),this._material.setParameter("uFade",this._revealOpacity())
  }
},HaloVignette.prototype._revealOpacity=function() {
  var t=this._progress,e=Math.max(1e-4,this.revealFade);
  return t<this.revealStart-e||t>this.revealEnd+e?0:t<this.revealStart?(t-(this.revealStart-e))/e:t<=this.revealEnd?1:pc.math.clamp(1-(t-this.revealEnd)/e,0,1)
},HaloVignette.prototype._destroy=function() {
  this._onMove&&window.removeEventListener("mousemove",this._onMove),this._onProgress&&"undefined"!=typeof EventBus&&EventBus.off&&EventBus.off("scroll:progress",this._onProgress),this._layer&&this._mi&&this._layer.removeMeshInstances([this._mi]),this._material&&this._material.destroy(),this._mesh&&this._mesh.destroy(),this._material=this._mesh=this._mi=this._layer=null
};
