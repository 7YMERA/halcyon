var BokehFocusRange=pc.createScript("bokehFocusRange");

BokehFocusRange.attributes.add("cameraEntity", {
  type:"entity",title:"Camera Entity (with bokeh script)"
}),BokehFocusRange.attributes.add("startProgress", {
  type:"number",default:.42,title:"Blur starts (camera arrives)"
}),BokehFocusRange.attributes.add("fullProgress", {
  type:"number",default:.48,title:"Full blur (objects fully appeared)"
}),BokehFocusRange.attributes.add("holdEndProgress", {
  type:"number",default:.52,title:"Blur hold ends"
}),BokehFocusRange.attributes.add("endProgress", {
  type:"number",default:.54,title:"Blur cleared (SceneChip starts)"
}),BokehFocusRange.attributes.add("focusTarget", {
  type:"entity",title:"Focus Target (object kept sharp — auto-focus)"
}),BokehFocusRange.attributes.add("focusTargetB", {
  type:"entity",title:"Focus Target B (focus moves here, e.g. the Chip)"
}),BokehFocusRange.attributes.add("focusSwitchProgress", {
  type:"number",default:.48,min:0,max:1,precision:4,title:"Focus Switch (A→B) — set to subject B START / appearStart (not its mid)"
}),BokehFocusRange.attributes.add("focusSwitchBlend", {
  type:"number",default:0,min:0,max:1,precision:4,title:"Focus Switch ease band (0 = instant; >0 only if A/B differ in depth)"
}),BokehFocusRange.attributes.add("focus", {
  type:"number",default:14,title:"Focus Distance (manual, if no target)"
}),BokehFocusRange.attributes.add("invertFocusSign", {
  type:"boolean",default:!0,title:"Invert Focus Sign (leave on)"
}),BokehFocusRange.attributes.add("sharpFalloff", {
  type:"number",default:1.5,min:.01,title:"Sharp Falloff Distance (smaller = tighter focus)"
}),BokehFocusRange.attributes.add("maxBlur", {
  type:"number",default:.05,min:0,max:1,title:"Peak background blur"
}),BokehFocusRange.prototype.initialize=function() {
  this._cam=this.cameraEntity||this.entity,this._bokeh=this._cam&&this._cam.script?this._cam.script.bokeh:null,this._v=new pc.Vec3,this._bokeh?(this._p=0,this._handler=function(t) {
    this._p=t
  }
  .bind(this),EventBus.on("scroll:progress",this._handler)):console.error('[BokehFocusRange] No "bokeh" script found on the camera entity.')
},BokehFocusRange.prototype.postInitialize=function() {
  this._apply(0)
},BokehFocusRange.prototype.postUpdate=function() {
  this._apply(this._p)
},BokehFocusRange.prototype._apply=function(t) {
  if(this._bokeh) {
    var e;
    if(t<=this.startProgress||t>=this.endProgress)e=0;
    else if(t<this.fullProgress) {
      var s=this.fullProgress-this.startProgress;
      e=s>0?(t-this.startProgress)/s:1
    }
    else if(t<=this.holdEndProgress)e=1;
    else {
      var o=this.endProgress-this.holdEndProgress;
      e=o>0?1-(t-this.holdEndProgress)/o:0
    }
    var i=(e=pc.math.clamp(e,0,1))>1e-4;
    if(this._bokeh.enabled!==i&&(this._bokeh.enabled=i),i&&this._bokeh.effect) {
      var a=this._resolveFocus(t);
      this.invertFocusSign&&(a=-a);
      var r=this._cam.camera?this._cam.camera.farClip:1e3,h=this.maxBlur*r/this.sharpFalloff;
      this._bokeh.effect.focus=a,this._bokeh.effect.aperture=h,this._bokeh.effect.maxBlur=this.maxBlur*e
    }
  }
},BokehFocusRange.prototype._distTo=function(t) {
  return this._v.sub2(t.getPosition(),this._cam.getPosition()),this._v.dot(this._cam.forward)
},BokehFocusRange.prototype._resolveFocus=function(t) {
  var e,s=this.focusTarget?this._distTo(this.focusTarget):this.focus;
  return this.focusTargetB?s+(this._distTo(this.focusTargetB)-s)*(e=this.focusSwitchBlend>0?(e=pc.math.clamp((t-this.focusSwitchProgress)/this.focusSwitchBlend,0,1))*e*(3-2*e):t>=this.focusSwitchProgress?1:0):s
},BokehFocusRange.prototype.destroy=function() {
  this._handler&&EventBus.off("scroll:progress",this._handler)
};
