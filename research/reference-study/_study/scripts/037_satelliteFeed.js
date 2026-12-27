var SatelliteFeed=pc.createScript("satelliteFeed");

SatelliteFeed.attributes.add("lensDistortion", {
  type:"number",default:.15,min:-.5,max:.8,title:"Fisheye Amount",description:"Barrel/fisheye bulge. + = corners bow out (fisheye), − = pinch in. 0 = none."
}),SatelliteFeed.attributes.add("chromaticAberration", {
  type:"number",default:.4,min:0,max:3,title:"Chromatic Aberration",description:"RGB colour-fringing, strongest toward the corners."
}),SatelliteFeed.attributes.add("vignette", {
  type:"number",default:.35,min:0,max:1.5,title:"Vignette",description:"Darkened corners."
}),SatelliteFeed.attributes.add("scanlines", {
  type:"number",default:.1,min:0,max:1,title:"Scanlines",description:"Horizontal line darkening, like a scanned readout."
}),SatelliteFeed.attributes.add("referenceAspect", {
  type:"number",default:1,min:.2,max:4,precision:3,title:"Lens Reference Aspect",description:"Screen aspect (width/height) the radial effects are calibrated to, so they read consistently on any screen shape. 1 = square; 1.78 = 16:9."
}),SatelliteFeed.attributes.add("alwaysOn", {
  type:"boolean",default:!1,title:"Always On",description:"ON = apply the effect across the ENTIRE scroll timeline. OFF = only across the map scene window below (removed from the queue elsewhere, so it costs nothing there)."
}),SatelliteFeed.attributes.add("startProgress", {
  type:"number",default:.21,min:0,max:1,precision:4,title:"Start (progress)",description:"Scroll progress where the effect fades in (match mapHud's Reveal At). Ignored when Always On."
}),SatelliteFeed.attributes.add("endProgress", {
  type:"number",default:.27,min:0,max:1,precision:4,title:"End (progress)",description:"Scroll progress where the effect fades out (match mapHud's Fade Out After). Ignored when Always On."
}),SatelliteFeed.attributes.add("fade", {
  type:"number",default:.015,min:1e-4,max:.5,precision:4,title:"Fade Length (progress units)",description:"Width of the fade in/out at each end of the window, so the scanlines/vignette never pop."
}),SatelliteFeed.prototype.initialize=function() {
  var e=this.entity.camera;
  e?(this._camera=e,this.effect=new SatelliteFeedEffect(this.app.graphicsDevice),this._inQueue=!1,this._pushParams(),this._onProgress=this._applyProgress.bind(this),EventBus.on("scroll:progress",this._onProgress),this.on("attr",(function() {
    this._pushParams(),this._applyProgress(this._lastP||0)
  }),this),this.on("state",(function(e) {
    e||this._remove()
  }),this),this.on("destroy",(function() {
    this._remove(),EventBus.off("scroll:progress",this._onProgress)
  }),this)):console.error("[satelliteFeed] Must be attached to an entity with a Camera component (the main camera).")
},SatelliteFeed.prototype._intensity=function(e) {
  if(this.alwaysOn)return 1;
  var t,s=this.fade,i=this.startProgress,r=this.endProgress;
  return t=e<i-s||e>r+s?0:e<i?(e-(i-s))/s:e<=r?1:1-(e-r)/s,pc.math.clamp(t,0,1)
},SatelliteFeed.prototype._applyProgress=function(e) {
  this._lastP=e;
  var t=this._intensity(e);
  t>0?(this.effect.intensity=t,!this._inQueue&&this._camera&&(this._camera.postEffects.addEffect(this.effect),this._inQueue=!0)):this._inQueue&&this._remove()
},SatelliteFeed.prototype._remove=function() {
  this._inQueue&&this._camera&&(this._camera.postEffects.removeEffect(this.effect),this._inQueue=!1)
},SatelliteFeed.prototype._pushParams=function() {
  var e=this.effect;
  e&&(e.lens=this.lensDistortion,e.chroma=.02*this.chromaticAberration,e.vignette=this.vignette,e.scanlines=this.scanlines,e.refAspect2=this.referenceAspect*this.referenceAspect)
};
