var TrueGlass=pc.createScript("trueGlass");

TrueGlass.attributes.add("useRefraction", {
  type:"boolean",default:!0,title:"Dynamic Refraction",description:"ON = the scene visibly bends/blurs through the glass — costs a full-screen scene copy + mip chain EVERY frame (the dominant GPU cost of this effect). OFF = plain alpha transparency: the scene shows through undistorted via normal blending, no grab pass at all. Untick when you only need see-through glass."
}),TrueGlass.attributes.add("roughness", {
  type:"number",default:.35,min:0,max:1,title:"Frost (Roughness)",description:"Surface roughness. 0 = clear glass, higher = frostier. This is the blur, and it is mip-prefiltered so it never produces the old refraction noise."
}),TrueGlass.attributes.add("refraction", {
  type:"number",default:1,min:0,max:1,title:"Refraction Amount",description:"How strongly the glass transmits/refracts the scene behind it."
}),TrueGlass.attributes.add("ior", {
  type:"number",default:1.5,min:1,max:2.5,precision:2,title:"Index of Refraction",description:'Glass ≈ 1.5, water ≈ 1.33, diamond ≈ 2.42. Drives the distortion (replaces "Background Shift").'
}),TrueGlass.attributes.add("thickness", {
  type:"number",default:1,min:0,max:50,title:"Thickness",description:"Medium thickness (scales the refraction offset). 0 = thin pane."
}),TrueGlass.attributes.add("dispersion", {
  type:"number",default:0,min:0,max:5,precision:2,title:"Dispersion (chromatic)",description:"Splits colours through the volume (rainbow edges). 0 = off."
}),TrueGlass.attributes.add("attenuation", {
  type:"rgb",default:[1,1,1],title:"Tint (Absorption Colour)",description:"Colour the glass absorbs over distance. White = clear. Only applies when Tint Distance > 0."
}),TrueGlass.attributes.add("attenuationDistance", {
  type:"number",default:0,min:0,title:"Tint Distance",description:"Distance over which the tint absorbs (needs Thickness). 0 = no tint."
}),TrueGlass.attributes.add("diffuse", {
  type:"rgb",default:[0,0,0],title:"Base Colour",description:"Underlying diffuse colour. Keep dark for clear glass."
}),TrueGlass.attributes.add("surfaceOpacity", {
  type:"number",default:.6,min:0,max:1,title:"Surface Opacity",description:'Below 1 the front faces become see-through so you also see the model\'s OWN back faces / internal facets through them (the "true glass" layered look). 1 = front faces hide the back faces.'
}),TrueGlass.attributes.add("metalness", {
  type:"number",default:0,min:0,max:1,title:"Metalness"
}),TrueGlass.attributes.add("envReflections", {
  type:"boolean",default:!0,title:"Environment Reflections",description:"Reflect the skybox on the surface (the metallic/glossy sheen)."
}),TrueGlass.attributes.add("normalMap", {
  type:"asset",assetType:"texture",title:"Normal Map"
}),TrueGlass.attributes.add("tiling", {
  type:"vec2",default:[1,1],title:"Normal Tiling"
}),TrueGlass.attributes.add("bumpiness", {
  type:"number",default:.5,min:0,max:2,title:"Normal Strength"
}),TrueGlass.prototype.initialize=function() {
  this._cams=this.app.root.findComponents("camera"),this._grabOn=!1,this._setGrab(this.useRefraction);
  var t=new pc.StandardMaterial;
  t.name="TrueGlassMaterial",t.useMetalness=!0,t.blendType=pc.BLEND_NORMAL,t.cull=pc.CULLFACE_NONE,t.twoSidedLighting=!0,t.depthWrite=!1,this.normalMap&&this.normalMap.resource&&(t.normalMap=this.normalMap.resource,t.normalMapTiling.set(this.tiling.x,this.tiling.y)),this.material=t,this._apply(),t.update();
  var e=this.entity.render||this.entity.model;
  e?e.meshInstances.forEach((function(e) {
    e.material=t
  })):console.warn('[trueGlass] No render/model component on "'+this.entity.name+'" — nothing to apply the glass to.'),this.on("attr",(function() {
    this._apply(),this.material.update()
  }),this)
},TrueGlass.prototype._setGrab=function(t) {
  t!==this._grabOn&&(this._grabOn=t,this._cams.forEach((function(e) {
    e.requestSceneColorMap(t)
  })))
},TrueGlass.prototype._apply=function() {
  var t=this.material;
  t&&(this._setGrab(this.useRefraction),this.useRefraction?(t.useDynamicRefraction=!0,t.refraction=this.refraction,t.refractionIndex=this.ior>0?1/this.ior:.66,t.thickness=this.thickness,t.dispersion=this.dispersion):(t.useDynamicRefraction=!1,t.refraction=0),t.gloss=pc.math.clamp(1-this.roughness,0,1),t.metalness=this.metalness,t.opacity=this.surfaceOpacity,t.useSkybox=this.envReflections,t.diffuse.set(this.diffuse.r,this.diffuse.g,this.diffuse.b),t.attenuation.set(this.attenuation.r,this.attenuation.g,this.attenuation.b),this.attenuationDistance>0&&(t.attenuationDistance=this.attenuationDistance),t.bumpiness=this.bumpiness)
};
