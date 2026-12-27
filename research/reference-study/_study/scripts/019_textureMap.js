var TextureMap=pc.createScript("textureMap");

TextureMap.attributes.add("textureAsset", {
  type:"asset",assetType:"texture",title:"Image Texture",description:"The uploaded image file (e.g., JPG, PNG)"
}),TextureMap.attributes.add("cameraEntity", {
  type:"entity",title:"Camera Entity",description:"The camera looking at the scene"
}),TextureMap.attributes.add("useAlpha", {
  type:"boolean",default:!0,title:"Use Image Transparency",description:"Blend using the image's alpha channel (e.g. a PNG/WebP opacity gradient). Turn off for fully opaque images."
}),TextureMap.attributes.add("bottomFade", {
  type:"number",default:0,min:0,max:1,title:"Bottom Fade to Transparent",description:"Fade the image to transparent over this fraction of its height at the bottom edge, so it dissolves into whatever is behind the plane. 0 = off. Turns on alpha blending automatically."
}),TextureMap.attributes.add("bottomFadeFlip", {
  type:"boolean",default:!0,title:"Bottom Fade — Flip Edge",description:"Which edge counts as the bottom. Toggle if the fade lands on the top instead."
}),TextureMap.attributes.add("bottomFadeTilt", {
  type:"number",default:0,min:-1,max:1,title:"Bottom Fade Tilt",description:"Tilt the fade line diagonally instead of horizontal. 0 = horizontal; ± slopes it the two ways. Tune by eye."
}),TextureMap.attributes.add("bottomFadeMin", {
  type:"number",default:.05,min:0,max:.5,title:"Bottom Fade Min (edge)",description:"Guarantees at least this much fade right at the bottom edge (fraction of height), so a heavy Tilt never leaves a hard plane edge on the steep side. 0 = off. Keep it smaller than Bottom Fade to Transparent."
}),TextureMap.prototype.initialize=function() {
  if(this.entity.render&&this.entity.render.meshInstances.length>0) {
    var t=this.entity.render.meshInstances[0],e=t.material;
    if(this.bottomFade>0&&(e=e.clone(),t.material=e,this.entity.render.castShadows=!1,t.castShadow=!1),this.textureAsset&&this.textureAsset.resource) {
      var a=this.textureAsset.resource;
      a.addressU=pc.ADDRESS_CLAMP_TO_EDGE,a.addressV=pc.ADDRESS_CLAMP_TO_EDGE,e.diffuse=new pc.Color(0,0,0),e.emissiveMap=a,e.emissive=new pc.Color(1,1,1),e.useLighting=!1,this.useAlpha||this.bottomFade>0?(this.useAlpha&&this.bottomFade<=0&&(e.opacityMap=a,e.opacityMapChannel="a"),e.opacity=1,e.blendType=pc.BLEND_NORMAL,e.depthWrite=!1):(e.blendType=pc.BLEND_NONE,e.depthWrite=!0),this.bottomFade>0&&(this._fadeMaterial=e,this._fadeTexture=a,this._applyBottomFade(e,a)),e.update()
    }
    else console.warn("No texture assigned or texture is not preloaded.")
  }
  this._lastX=-1,this._lastZ=-1,this.resizeToCover(),this._onResize=this.resizeToCover.bind(this),this.app.graphicsDevice.on("resizecanvas",this._onResize),this.on("attr",(function(t) {
    !this._fadeMaterial||"bottomFade"!==t&&"bottomFadeFlip"!==t&&"bottomFadeTilt"!==t&&"bottomFadeMin"!==t||this._pushBottomFadeParams(this._fadeMaterial,this._fadeTexture)
  }),this)
},TextureMap.prototype._applyBottomFade=function(t,e) {
  t.shaderChunkAPIVersion=1.65;
  var a=["uniform sampler2D uFadeTex;","uniform float uUseImgAlpha;","uniform float uFadeHeight;","uniform float uFadeFlip;","uniform float uFadeTilt;","uniform float uFadeMin;","void getOpacity() {","    dAlpha = 1.0;","    if (uUseImgAlpha > 0.5) {","        dAlpha *= texture2D(uFadeTex, vUv0).a;","    }","    float db = (uFadeFlip > 0.5) ? (1.0 - vUv0.y) : vUv0.y;","    float dbTilt = db + (vUv0.x - 0.5) * uFadeTilt;","    float aMain = smoothstep(0.0, max(uFadeHeight, 0.0001), dbTilt);","    float aEdge = smoothstep(0.0, max(uFadeMin, 0.0001), db);","    dAlpha *= min(aMain, aEdge);","}"].join("\n");
  t.getShaderChunks(pc.SHADERLANGUAGE_GLSL).set("opacityPS",a),this._pushBottomFadeParams(t,e)
},TextureMap.prototype._pushBottomFadeParams=function(t,e) {
  t.setParameter("uFadeTex",e),t.setParameter("uUseImgAlpha",this.useAlpha?1:0),t.setParameter("uFadeHeight",this.bottomFade),t.setParameter("uFadeFlip",this.bottomFadeFlip?1:0),t.setParameter("uFadeTilt",this.bottomFadeTilt),t.setParameter("uFadeMin",this.bottomFadeMin)
},TextureMap.prototype.update=function() {
  this.resizeToCover()
},TextureMap.prototype.destroy=function() {
  this._onResize&&this.app&&this.app.graphicsDevice&&this.app.graphicsDevice.off("resizecanvas",this._onResize)
},TextureMap.prototype.resizeToCover=function() {
  if(this.cameraEntity&&this.cameraEntity.camera&&this.textureAsset&&this.textureAsset.resource) {
    var t,e,a=this.cameraEntity.camera,i=this.app.graphicsDevice,s=i.width/i.height,o=Math.abs(this.entity.getPosition().z-this.cameraEntity.getPosition().z),r=a.fov*pc.math.DEG_TO_RAD,n=2*o*Math.tan(r/2),h=n*s,d=this.textureAsset.resource.width/this.textureAsset.resource.height;
    s>d?(t=h,e=h/d):(e=n,t=n*d);
    e*=1.005,(t*=1.005)===this._lastX&&e===this._lastZ||(this._lastX=t,this._lastZ=e,this.entity.setLocalScale(t,1,e))
  }
};
