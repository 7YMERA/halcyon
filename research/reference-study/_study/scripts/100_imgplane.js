var ImgPlane=pc.createScript("imgplane");

ImgPlane.attributes.add("imageAsset", {
  type:"asset",assetType:"texture",title:"Image",description:"The texture to display on the plane. Its alpha is ignored (fully opaque)."
}),ImgPlane.attributes.add("tint", {
  type:"rgb",default:[1,1,1],title:"Tint",description:"Colour multiplier on the image. Leave white to keep the original colours."
}),ImgPlane.attributes.add("brightness", {
  type:"number",default:1,min:0,max:8,title:"Brightness",description:"Multiplier on the image. In the unlit (emissive) mode this clamps at 1.0 in the LDR pipeline; above 1 mainly blooms the brightest pixels."
}),ImgPlane.attributes.add("lit", {
  type:"boolean",default:!1,title:"Lit",description:"Off (default): unlit — the image shows its true colours, ignoring lighting. On: the plane is a normal diffuse surface that reacts to scene lights."
}),ImgPlane.attributes.add("doubleSided", {
  type:"boolean",default:!1,title:"Double Sided",description:"Show the image on both faces of the plane (no back-face culling)."
}),ImgPlane.attributes.add("flipX", {
  type:"boolean",default:!1,title:"Flip Horizontally",description:"Mirror the image left-to-right."
}),ImgPlane.prototype.initialize=function() {
  if(this.entity.render&&0!==this.entity.render.meshInstances.length)if(this.imageAsset&&this.imageAsset.resource) {
    var e=this.entity.render.meshInstances[0],t=e.material.clone();
    e.material=t;
    var i=this.imageAsset.resource;
    i.addressU=pc.ADDRESS_CLAMP_TO_EDGE,i.addressV=pc.ADDRESS_CLAMP_TO_EDGE,t.blendType=pc.BLEND_NONE,t.opacity=1,t.opacityMap=null,t.alphaTest=0,t.depthWrite=!0,t.depthTest=!0,this._texture=i,this._material=t,this._applyLook(),this.on("attr",this._applyLook,this)
  }
  else console.warn("imgplane: no image texture assigned or it is not preloaded.");
  else console.warn("imgplane: no render component / mesh on this entity.")
},ImgPlane.prototype._applyLook=function() {
  var e=this._material;
  if(e) {
    var t=this._texture,i=new pc.Color(this.tint.r*this.brightness,this.tint.g*this.brightness,this.tint.b*this.brightness);
    this.lit?(e.useLighting=!0,e.emissiveMap=null,e.emissive=new pc.Color(0,0,0),e.diffuseMap=t,e.diffuse=new pc.Color(this.tint.r,this.tint.g,this.tint.b)):(e.useLighting=!1,e.diffuseMap=null,e.diffuse=new pc.Color(0,0,0),e.emissiveMap=t,e.emissive=i),e.cull=this.doubleSided?pc.CULLFACE_NONE:pc.CULLFACE_BACK;
    var s=this.flipX?-1:1,a=this.flipX?1:0;
    e.diffuseMapTiling.set(s,1),e.diffuseMapOffset.set(a,0),e.emissiveMapTiling.set(s,1),e.emissiveMapOffset.set(a,0),e.update()
  }
};
