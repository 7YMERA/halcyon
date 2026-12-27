var ImgCarFlare=pc.createScript("imgcarflare");

ImgCarFlare.attributes.add("flareAsset", {
  type:"asset",assetType:"texture",title:"Flare Image",description:"The uploaded flare texture (transparent WebP/PNG)."
}),ImgCarFlare.attributes.add("tint", {
  type:"rgb",default:[1,1,1],title:"Tint",description:"Colour multiplier on the flare. Leave white to keep the image colours; push red/orange for tail lights."
}),ImgCarFlare.attributes.add("intensity", {
  type:"number",default:1,min:0,max:8,title:"Intensity",description:"Brightness of the glow. Emissive clamps at 1.0 in the LDR pipeline, so values above 1 mainly bloom out the brightest core."
}),ImgCarFlare.attributes.add("opacity", {
  type:"number",default:1,min:0,max:1,title:"Opacity",description:"Full/target opacity of the flare. The fade-in/out animates a 0→1 multiplier ON TOP of this, so this stays the brightness the flare fades UP to."
}),ImgCarFlare.attributes.add("autoFadeIn", {
  type:"boolean",default:!0,title:"Auto Fade In",description:"Fade the flare in from 0 automatically when it first appears (on start)."
}),ImgCarFlare.attributes.add("fadeInDuration", {
  type:"number",default:1,min:0,title:"Fade In (s)",description:"Seconds for a fade-in (0 = instant)."
}),ImgCarFlare.attributes.add("fadeOutDuration", {
  type:"number",default:1,min:0,title:"Fade Out (s)",description:"Seconds for a fade-out (0 = instant)."
}),ImgCarFlare.attributes.add("scrollDriven", {
  type:"boolean",default:!1,title:"Fade With Scroll",description:"Drive the fade from scroll progress instead of the one-shot Auto Fade In."
}),ImgCarFlare.attributes.add("fadeInStart", {
  type:"number",default:0,min:0,max:1,precision:4,title:"Scroll · Fade-In Start",description:"Invisible before this scroll progress (0–1)."
}),ImgCarFlare.attributes.add("fadeInEnd", {
  type:"number",default:.1,min:0,max:1,precision:4,title:"Scroll · Fade-In End",description:"Fully faded in after this scroll progress."
}),ImgCarFlare.attributes.add("fadeOutStart", {
  type:"number",default:1,min:0,max:1,precision:4,title:"Scroll · Fade-Out Start",description:"Starts fading out here. Keep Start & End at 1 to never fade out."
}),ImgCarFlare.attributes.add("fadeOutEnd", {
  type:"number",default:1,min:0,max:1,precision:4,title:"Scroll · Fade-Out End",description:"Fully gone after this scroll progress."
}),ImgCarFlare.attributes.add("blendMode", {
  type:"number",default:pc.BLEND_SCREEN,title:"Blend Mode",enum:[ {
    "Screen (brighten — white shows)":pc.BLEND_SCREEN
  }, {
    "Additive (glow, can blow out)":pc.BLEND_ADDITIVEALPHA
  }, {
    "Normal alpha":pc.BLEND_NORMAL
  }],description:'Screen: brightens what is behind and white always shows (best when a white flare "disappeared" in additive). Additive: hotter glow that adds light and can clip to white. Normal: plain alpha blend.'
}),ImgCarFlare.attributes.add("flipX", {
  type:"boolean",default:!1,title:"Flip Horizontally",description:"Mirror the image left-to-right, so the same flare texture can drive both the left and right rear light."
}),ImgCarFlare.prototype.initialize=function() {
  if(this.entity.render&&0!==this.entity.render.meshInstances.length)if(this.flareAsset&&this.flareAsset.resource) {
    var t=this.entity.render.meshInstances[0],e=t.material.clone();
    t.material=e,this.entity.render.castShadows=!1,t.castShadow=!1;
    var a=this.flareAsset.resource;
    a.addressU=pc.ADDRESS_CLAMP_TO_EDGE,a.addressV=pc.ADDRESS_CLAMP_TO_EDGE,e.useLighting=!1,e.diffuse=new pc.Color(0,0,0),e.emissiveMap=a,e.opacityMap=a,e.opacityMapChannel="a",e.depthWrite=!1,this._material=e,this._fade=this.scrollDriven||this.autoFadeIn?0:1,this._fadeFrom=this._fade,this._fadeTo=this._fade,this._fadeDur=0,this._fadeT=0,this._fading=!1,this._applyLook(),this.entity.on("flare:fadein",(function(t) {
      this.fadeIn(t)
    }),this),this.entity.on("flare:fadeout",(function(t) {
      this.fadeOut(t)
    }),this),this.scrollDriven&&"undefined"!=typeof EventBus?(this._scrollHandler=this._onScrollProgress.bind(this),EventBus.on("scroll:progress",this._scrollHandler),this._onScrollProgress(0)):this.autoFadeIn&&this.fadeIn(),this.on("destroy",(function() {
      this._scrollHandler&&"undefined"!=typeof EventBus&&EventBus.off("scroll:progress",this._scrollHandler)
    }),this),this.on("attr",this._applyLook,this)
  }
  else console.warn("imgcarflare: no flare texture assigned or it is not preloaded.");
  else console.warn("imgcarflare: no render component / mesh on this entity.")
},ImgCarFlare.prototype._applyLook=function() {
  var t=this._material;
  if(t) {
    t.emissive=new pc.Color(this.tint.r*this.intensity,this.tint.g*this.intensity,this.tint.b*this.intensity),t.opacity=this.opacity*(null==this._fade?1:this._fade),t.blendType=this.blendMode;
    var e=this.flipX?-1:1,a=this.flipX?1:0;
    t.emissiveMapTiling.set(e,1),t.emissiveMapOffset.set(a,0),t.opacityMapTiling.set(e,1),t.opacityMapOffset.set(a,0),t.update()
  }
},ImgCarFlare.prototype.update=function(t) {
  if(this._fading) {
    this._fadeT+=t;
    var e=this._fadeDur>0?Math.min(this._fadeT/this._fadeDur,1):1,a=e*e*(3-2*e);
    this._fade=this._fadeFrom+(this._fadeTo-this._fadeFrom)*a,e>=1&&(this._fade=this._fadeTo,this._fading=!1),this._material&&(this._material.opacity=this.opacity*this._fade,this._material.update())
  }
},ImgCarFlare.prototype.fadeTo=function(t,e) {
  null==this._fade&&(this._fade=1),t=Math.max(0,Math.min(1,t)),null==e&&(e=t>=this._fade?this.fadeInDuration:this.fadeOutDuration),this._fadeFrom=this._fade,this._fadeTo=t,this._fadeDur=Math.max(0,e||0),this._fadeT=0,this._fading=!0,0===this._fadeDur&&(this._fade=t,this._fading=!1,this._material&&(this._material.opacity=this.opacity*this._fade,this._material.update()))
},ImgCarFlare.prototype.fadeIn=function(t) {
  this.fadeTo(1,null!=t?t:this.fadeInDuration)
},ImgCarFlare.prototype.fadeOut=function(t) {
  this.fadeTo(0,null!=t?t:this.fadeOutDuration)
},ImgCarFlare.prototype._ramp=function(t,e,a) {
  return a<=e?t>=a?1:0:pc.math.clamp((t-e)/(a-e),0,1)
},ImgCarFlare.prototype._onScrollProgress=function(t) {
  var e=this._ramp(t,this.fadeInStart,this.fadeInEnd),a=1-this._ramp(t,this.fadeOutStart,this.fadeOutEnd),i=Math.min(e,a);
  i=i*i*(3-2*i),this._fading=!1,this._fade=i,this._material&&(this._material.opacity=this.opacity*i,this._material.update())
};
