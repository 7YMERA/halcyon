var SceneCar=pc.createScript("sceneCar");

SceneCar.attributes.add("bloomCamera", {
  type:"entity",title:"Bloom Camera (optional)",description:'Camera carrying the official "bloom" post-effect script. Leave empty to auto-find the first camera in the scene that has a bloom script.'
}),SceneCar.attributes.add("bloomFadeIn", {
  type:"number",default:.8,min:0,precision:2,title:"Bloom Fade In (s)",description:"Seconds for bloom to ramp from 0 to its configured intensity when entering SceneCar."
}),SceneCar.attributes.add("bloomFadeOut", {
  type:"number",default:.8,min:0,precision:2,title:"Bloom Fade Out (s)",description:"Seconds for bloom to ramp back to 0 when leaving SceneCar (the effect is removed from the queue once dark)."
}),SceneCar.prototype.init=function() {
  this._bi=0,this._setBloom(!1)
},SceneCar.prototype.initialize=function() {
  this.isActive=!1
},SceneCar.prototype.enter=function() {
  this.isActive=!0,this._fadeBloom(!0),EventBus.emit("cursor:set", {
    style:"grab"
  }),EventBus.emit("audio:play", {
    track:"car",fadeIn:1.2
  })
},SceneCar.prototype.exit=function() {
  this.isActive=!1,this._fadeBloom(!1)
},SceneCar.prototype._getBloom=function() {
  if(this._bloom)return this._bloom;
  if(this.bloomCamera&&this.bloomCamera.script&&this.bloomCamera.script.bloom)return this._bloom=this.bloomCamera.script.bloom,this._bloom;
  for(var e=this.app.root.findComponents("script"),t=0;t<e.length;t++)if(e[t].bloom) {
    this._bloom=e[t].bloom;
    break
  }
  return this._bloom||null
},SceneCar.prototype._bloomTarget=function(e) {
  return e&&"number"==typeof e.bloomIntensity?e.bloomIntensity:1
},SceneCar.prototype._setBloom=function(e) {
  var t=this._getBloom();
  t&&t.enabled!==e&&(t.enabled=e)
},SceneCar.prototype._fadeBloom=function(e) {
  var t=this._getBloom();
  if(t) {
    this._bloomTween&&(this._bloomTween.kill(),this._bloomTween=null);
    var o=this._bloomTarget(t),i=function() {
      t.effect&&(t.effect.bloomIntensity=this._bi)
    }
    .bind(this);
    if(e) {
      var n=t.enabled;
      t.enabled=!0,this._bi=n&&t.effect?t.effect.bloomIntensity:0,i(),this._bloomTween=gsap.to(this, {
        _bi:o,duration:Math.max(this.bloomFadeIn,0),ease:"power2.out",onUpdate:i
      })
    }
    else {
      if(!t.enabled)return;
      this._bi=t.effect?t.effect.bloomIntensity:o,this._bloomTween=gsap.to(this, {
        _bi:0,duration:Math.max(this.bloomFadeOut,0),ease:"power2.in",onUpdate:i,onComplete:function() {
          t.enabled=!1
        }
      })
    }
  }
},SceneCar.prototype.update=function(e) {
  this.isActive
};
