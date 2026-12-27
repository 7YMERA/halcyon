var SolidBackground=pc.createScript("solidBackground");

SolidBackground.attributes.add("colorTop", {
  type:"rgb",default:[1,1,1],title:"Colour · Top",description:"Colour at the top edge of the plane."
}),SolidBackground.attributes.add("colorHorizon", {
  type:"rgb",default:[1,1,1],title:"Colour · Horizon",description:"Colour of the horizon LINE and its glows/bloom only — it is not part of the background gradient."
}),SolidBackground.attributes.add("colorBottom", {
  type:"rgb",default:[1,1,1],title:"Colour · Bottom",description:"Colour at the bottom edge of the plane."
}),SolidBackground.attributes.add("horizonY", {
  type:"number",default:.5,min:0,max:1,precision:4,title:"Horizon Y",description:"Vertical position of the horizon line (0 = bottom, 1 = top)."
}),SolidBackground.attributes.add("horizonLineWidth", {
  type:"number",default:.0015,min:0,max:.05,precision:4,title:"Horizon Line Width",description:"Half-thickness of the CRISP horizon line (a solid line, not a band). Low = a thin, sharp line. 0 = no line."
}),SolidBackground.attributes.add("horizonGlow", {
  type:"number",default:.35,min:0,max:3,precision:2,title:"Horizon Line Glow",description:"Brightness of the tight glow hugging the line (additive)."
}),SolidBackground.attributes.add("horizonGlowSize", {
  type:"number",default:.03,min:0,max:.3,precision:4,title:"Horizon Glow Size",description:"Reach of the tight glow around the line."
}),SolidBackground.attributes.add("horizonWide", {
  type:"number",default:.1,min:0,max:.5,precision:4,title:"Horizon Wide Size",description:"Reach of the broad, soft halo spreading out from the horizon."
}),SolidBackground.attributes.add("strength", {
  type:"number",default:.15,min:0,max:2,precision:2,title:"Horizon Wide Strength",description:"Brightness of the broad halo (pairs with Horizon Wide Size)."
}),SolidBackground.attributes.add("bloomSize", {
  type:"number",default:.05,min:0,max:.5,precision:4,title:"Bloom Size",description:"Radius of the round bloom burst centred on the horizon (aspect-corrected → circular)."
}),SolidBackground.attributes.add("bloomStrength", {
  type:"number",default:.3,min:0,max:3,precision:2,title:"Bloom Strength",description:"Brightness of the central bloom burst. 0 = off."
}),SolidBackground.attributes.add("centerFadeRadius", {
  type:"number",default:.55,min:.01,max:2,precision:3,title:"Center Fade Radius",description:"How far the line + glow reach out from the screen centre before fading toward the sides (a sun-on-horizon falloff). Large = the line spans the whole width evenly."
}),SolidBackground.attributes.add("swapAxes", {
  type:"boolean",default:!1,title:"Swap Axes",description:"Rotate the whole gradient + horizon line 90°. Turn ON if the horizon runs UP the plane instead of ACROSS it (this plane's UVs are rotated vs. the aurora plane). Fixes Line Width thickening the wrong axis."
}),SolidBackground.attributes.add("flipVertical", {
  type:"boolean",default:!1,title:"Flip Vertical",description:"Flip the gradient/horizon upside-down (swap Top and Bottom)."
}),SolidBackground.attributes.add("opacity", {
  type:"number",default:1,min:0,max:1,precision:3,title:"Opacity",description:"Below 1 the fill is translucent (renders in the transparent pass over whatever is behind the plane). 1 = a solid opaque backdrop."
}),SolidBackground.attributes.add("fadeOnScroll", {
  type:"boolean",default:!1,title:"Fade On Scroll",description:"Fade the whole fill in/out across a global scroll-progress window. Off = always at full Opacity (rely on the scene being enabled only in its segment)."
}),SolidBackground.attributes.add("fadeInStart", {
  type:"number",default:.69,min:0,max:1,precision:4,title:"Fade · in start",description:"Progress where the fill begins fading in. Default 0.69 ≈ just before SceneCar."
}),SolidBackground.attributes.add("fadeInEnd", {
  type:"number",default:.73,min:0,max:1,precision:4,title:"Fade · in full",description:"Progress where the fill reaches full opacity."
}),SolidBackground.attributes.add("fadeOutStart", {
  type:"number",default:1,min:0,max:1,precision:4,title:"Fade · out start",description:"Progress where the fill begins fading out. Keep at 1 to hold it to the very end."
}),SolidBackground.attributes.add("fadeOutEnd", {
  type:"number",default:1,min:0,max:1,precision:4,title:"Fade · out full",description:"Progress where the fill is fully gone."
}),SolidBackground.VS=["attribute vec3 aPosition;","attribute vec2 aUv0;","uniform mat4 matrix_model;","uniform mat4 matrix_viewProjection;","varying vec2 vUv0;","void main(void) {","    vUv0 = aUv0;","    gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0);","}"].join("\n"),SolidBackground.FS=["precision highp float;","varying vec2 vUv0;","uniform vec3  uColorTop;","uniform vec3  uColorHorizon;","uniform vec3  uColorBottom;","uniform float uHorizonY;","uniform float uLineWidth;","uniform float uGlow;","uniform float uGlowSize;","uniform float uWideSize;","uniform float uWideStrength;","uniform float uBloomSize;","uniform float uBloomStrength;","uniform float uCenterRadius;","uniform float uAspect;","uniform float uSwap;","uniform float uFlip;","uniform float uOpacity;","void main(void) {","    vec2  puv = (uSwap > 0.5) ? vUv0.yx : vUv0.xy;","    float asp = (uSwap > 0.5) ? ((uAspect > 1e-4) ? 1.0 / uAspect : 1.0) : uAspect;","    float y = mix(puv.y, 1.0 - puv.y, uFlip);","    float t = (y < uHorizonY)","        ? 0.5 * y / max(uHorizonY, 1e-4)","        : 0.5 + 0.5 * (y - uHorizonY) / max(1.0 - uHorizonY, 1e-4);","    vec3 col = mix(uColorBottom, uColorTop, t);","    float distToH = abs(y - uHorizonY);","    float line = smoothstep(uLineWidth, 0.0, distToH) * step(1e-5, uLineWidth);","    float glow = smoothstep(uGlowSize, 0.0, distToH) * step(1e-5, uGlowSize);","    float wide = smoothstep(uWideSize, 0.0, distToH) * step(1e-5, uWideSize);","    float cx         = abs(puv.x - 0.5);","    float centerMask = 1.0 - smoothstep(uCenterRadius * 0.5, uCenterRadius, cx);","    float wideMask   = 1.0 - smoothstep(uCenterRadius, uCenterRadius * 2.0, cx);","    col = mix(col, uColorHorizon, line * centerMask);","    col += uColorHorizon * glow * centerMask * uGlow;","    col += uColorHorizon * wide * wideMask   * uWideStrength;","    vec2  bd    = vec2((puv.x - 0.5) * asp, y - uHorizonY);","    float bloom = smoothstep(uBloomSize, 0.0, length(bd)) * step(1e-5, uBloomSize);","    col += uColorHorizon * bloom * uBloomStrength;","    gl_FragColor = vec4(col, uOpacity);","}"].join("\n"),SolidBackground.prototype.initialize=function() {
  var t=this.entity.render||this.entity.model;
  if(t&&t.meshInstances&&0!==t.meshInstances.length) {
    var o=new pc.ShaderMaterial( {
      uniqueName:"SolidBackground",attributes: {
        aPosition:pc.SEMANTIC_POSITION,aUv0:pc.SEMANTIC_TEXCOORD0
      },vertexGLSL:SolidBackground.VS,fragmentGLSL:SolidBackground.FS
    });
    o.cull=pc.CULLFACE_NONE,this.material=o,this._apply(),o.update(),t.meshInstances.forEach((function(t) {
      t.material=o
    })),"boolean"==typeof t.castShadows&&(t.castShadows=!1),this.fadeOnScroll&&"undefined"!=typeof EventBus&&EventBus.on&&(this._p=0,this._onProgress=function(t) {
      this._p=t,this._apply()
    }
    .bind(this),EventBus.on("scroll:progress",this._onProgress)),this.on("attr",(function() {
      this._apply(),this.material.update()
    }),this),this.on("destroy",this._destroy,this)
  }
  else console.warn('[solidBackground] No Render/Model mesh on "'+this.entity.name+'" — nothing to fill.')
},SolidBackground.prototype._apply=function() {
  var t=this.material;
  if(t) {
    var o=this.opacity;
    this.fadeOnScroll&&(o*=this._scrollFade(this._p||0));
    var e=o<.999;
    t.blendType=e?pc.BLEND_NORMAL:pc.BLEND_NONE,t.depthWrite=!e,t.depthTest=!0,t.setParameter("uColorTop",[this.colorTop.r,this.colorTop.g,this.colorTop.b]),t.setParameter("uColorHorizon",[this.colorHorizon.r,this.colorHorizon.g,this.colorHorizon.b]),t.setParameter("uColorBottom",[this.colorBottom.r,this.colorBottom.g,this.colorBottom.b]),t.setParameter("uHorizonY",this.horizonY),t.setParameter("uLineWidth",this.horizonLineWidth),t.setParameter("uGlow",this.horizonGlow),t.setParameter("uGlowSize",this.horizonGlowSize),t.setParameter("uWideSize",this.horizonWide),t.setParameter("uWideStrength",this.strength),t.setParameter("uBloomSize",this.bloomSize),t.setParameter("uBloomStrength",this.bloomStrength),t.setParameter("uCenterRadius",this.centerFadeRadius),t.setParameter("uAspect",this._aspect()),t.setParameter("uSwap",this.swapAxes?1:0),t.setParameter("uFlip",this.flipVertical?1:0),t.setParameter("uOpacity",pc.math.clamp(o,0,1))
  }
},SolidBackground.prototype._aspect=function() {
  var t=this.entity.getLocalScale();
  return 0!==t.z?t.x/t.z:1
},SolidBackground.prototype._scrollFade=function(t) {
  var o=1;
  o=this.fadeInEnd>this.fadeInStart?this._smooth((t-this.fadeInStart)/(this.fadeInEnd-this.fadeInStart)):t>=this.fadeInEnd?1:0;
  var e=1;
  return e=this.fadeOutEnd>this.fadeOutStart?1-this._smooth((t-this.fadeOutStart)/(this.fadeOutEnd-this.fadeOutStart)):t>=this.fadeOutEnd?0:1,Math.min(o,e)
},SolidBackground.prototype._smooth=function(t) {
  return(t=pc.math.clamp(t,0,1))*t*(3-2*t)
},SolidBackground.prototype._destroy=function() {
  this._onProgress&&"undefined"!=typeof EventBus&&EventBus.off&&EventBus.off("scroll:progress",this._onProgress),this.material&&(this.material.destroy(),this.material=null)
};
