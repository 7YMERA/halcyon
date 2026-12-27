var ShaderFade=pc.createScript("shaderFade");

ShaderFade.attributes.add("fadeInStart", {
  type:"number",default:0,min:0,max:1,precision:4,title:"Fade-In Start (invisible before this)"
}),ShaderFade.attributes.add("fadeInEnd", {
  type:"number",default:.05,min:0,max:1,precision:4,title:"Fade-In End (fully in after this)"
}),ShaderFade.attributes.add("fadeOutStart", {
  type:"number",default:.95,min:0,max:1,precision:4,title:"Fade-Out Start (starts leaving here)"
}),ShaderFade.attributes.add("fadeOutEnd", {
  type:"number",default:1,min:0,max:1,precision:4,title:"Fade-Out End (fully gone after this)"
}),ShaderFade.attributes.add("maxOpacity", {
  type:"number",default:1,min:0,max:1,precision:3,title:'Max Opacity (the "100%" the fade reaches)'
}),ShaderFade.attributes.add("ease", {
  type:"boolean",default:!0,title:"Ease the fade (smoothstep instead of linear)"
}),ShaderFade.attributes.add("uniformName", {
  type:"string",default:"uOpacity",title:"Uniform Name",description:"The float uniform the target shader multiplies its colour by. Leave as uOpacity for Glow and the project's custom shaders."
}),ShaderFade.prototype.initialize=function() {
  this._targets=this.entity.findComponents("render");
  var t=this.entity.findComponents("model");
  t&&t.length&&(this._targets=this._targets.concat(t)),this._matProviders=[],this.entity.script&&this.entity.script.scripts&&this.entity.script.scripts.forEach((function(t) {
    t!==this&&"function"==typeof t.getFadeMaterials&&this._matProviders.push(t)
  }),this),this._targets.length||this._matProviders.length?(this._last=-1,this._handler=this._onProgress.bind(this),EventBus.on("scroll:progress",this._handler),this._onProgress(0),this.on("destroy",(function() {
    this._handler&&EventBus.off("scroll:progress",this._handler),this._setOpacity(1)
  }),this)):console.warn('[shaderFade] No Render/Model or getFadeMaterials() script under "'+this.entity.name+'" — nothing to fade.')
},ShaderFade.prototype._ramp=function(t,e,a) {
  return a<=e?t>=a?1:0:pc.math.clamp((t-e)/(a-e),0,1)
},ShaderFade.prototype._onProgress=function(t) {
  var e=this._ramp(t,this.fadeInStart,this.fadeInEnd),a=1-this._ramp(t,this.fadeOutStart,this.fadeOutEnd),i=Math.min(e,a);
  this.ease&&(i=i*i*(3-2*i)),this._setOpacity(i*this.maxOpacity)
},ShaderFade.prototype._setOpacity=function(t) {
  if(t!==this._last&&this._targets) {
    this._last=t;
    for(var e=this.uniformName||"uOpacity",a=0;a<this._targets.length;a++) {
      var i=this._targets[a].meshInstances;
      if(i)for(var r=0;r<i.length;r++)i[r].material&&i[r].material.setParameter(e,t)
    }
    for(var s=0;s<(this._matProviders?this._matProviders.length:0);s++)for(var n=this._matProviders[s].getFadeMaterials(),d=0;d<n.length;d++)n[d]&&n[d].setParameter(e,t)
  }
};
