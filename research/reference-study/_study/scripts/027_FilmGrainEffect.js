var FilmGrainEffect=pc.createScript("FilmGrainEffect");

FilmGrainEffect.attributes.add("intensity", {
  type:"number",default:.04,min:0,max:1,title:"Intensity",description:"How strong the grain is. Keep below 0.1 for subtlety."
}),FilmGrainEffect.attributes.add("fps", {
  type:"number",default:24,min:1,max:120,title:"Framerate",description:"Animation speed of the grain. 24 fps mimics real film."
}),FilmGrainEffect.prototype.initialize=function() {
  var t=this.entity.camera;
  t?(this.effect=new FilmGrain(this.app.graphicsDevice),this.effect.intensity=this.intensity,this.internalTime=0,t.postEffects.addEffect(this.effect),this.on("state",(function(e) {
    e?t.postEffects.addEffect(this.effect):t.postEffects.removeEffect(this.effect)
  })),this.on("destroy",(function() {
    t.postEffects.removeEffect(this.effect)
  })),this.on("attr",(function(t,e) {
    "intensity"===t&&(this.effect.intensity=e)
  }),this)):console.error("FilmGrainEffect must be attached to an entity with a Camera component.")
},FilmGrainEffect.prototype.update=function(t) {
  this.effect&&(this.internalTime+=t,this.effect.time=Math.floor(this.internalTime*this.fps)/this.fps)
};
