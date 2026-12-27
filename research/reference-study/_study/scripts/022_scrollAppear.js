var ScrollAppear=pc.createScript("scrollAppear");

ScrollAppear.attributes.add("targetScale", {
  type:"vec3",default:[1,1,1],title:"Scale (held constant)"
}),ScrollAppear.attributes.add("startPosition", {
  type:"vec3",default:[0,0,0],title:"Start Position (local)"
}),ScrollAppear.attributes.add("startRotation", {
  type:"vec3",default:[0,0,0],title:"Start Rotation (euler °, local)"
}),ScrollAppear.attributes.add("endPosition", {
  type:"vec3",default:[0,0,0],title:"End Position (local)"
}),ScrollAppear.attributes.add("endRotation", {
  type:"vec3",default:[0,0,0],title:"End Rotation (euler °, local)"
}),ScrollAppear.attributes.add("startProgress", {
  type:"number",default:.4,title:"Progress when transition starts"
}),ScrollAppear.attributes.add("endProgress", {
  type:"number",default:.48,title:"Progress when transition ends"
}),ScrollAppear.attributes.add("moveTurnSplit", {
  type:"number",default:.35,min:.05,max:1,title:"Move/Turn split (fraction where moving ends & turning begins)"
}),ScrollAppear.attributes.add("appearSfxEvent", {
  type:"string",default:"",title:"Appear SFX event (optional)",description:'EventBus event emitted once when the transition starts (crosses Start Progress); re-armed on scroll-back. e.g. "audio:rackAppear". Empty = silent.'
}),ScrollAppear.prototype.initialize=function() {
  this._tmpPos=new pc.Vec3,this._tmpRot=new pc.Quat,this._startQuat=(new pc.Quat).setFromEulerAngles(this.startRotation.x,this.startRotation.y,this.startRotation.z),this._endQuat=(new pc.Quat).setFromEulerAngles(this.endRotation.x,this.endRotation.y,this.endRotation.z),this.entity.setLocalScale(this.targetScale),this._defaultRot=this.entity.getLocalRotation().clone(),this._sfxArmed=!0,this._handler=this._onProgress.bind(this),EventBus.on("scroll:progress",this._handler),this._onProgress(0)
},ScrollAppear.prototype._onProgress=function(t) {
  var e=this.endProgress-this.startProgress,s=e>0?(t-this.startProgress)/e:0;
  s=pc.math.clamp(s,0,1);
  var i=pc.math.clamp(this.moveTurnSplit,.001,1),r=pc.math.clamp(s/i,0,1),a=i<1?pc.math.clamp((s-i)/(1-i),0,1):s;
  r=r*r*(3-2*r),a=a*a*(3-2*a),this._tmpPos.lerp(this.startPosition,this.endPosition,r),this._tmpRot.slerp(this._startQuat,this._endQuat,a),this.entity.setLocalScale(this.targetScale);
  var o=this.entity.script?this.entity.script.rotateObject:null;
  o?(o.setRestPose(this._tmpPos,this._tmpRot),o.rotationInfluence=s,o.parallaxActive=s>=1,o.isActivated||(this.entity.setLocalPosition(this._tmpPos),this.entity.setLocalRotation(this._tmpRot))):(this.entity.setLocalPosition(this._tmpPos),this.entity.setLocalRotation(this._tmpRot)),t<=this.startProgress&&(o&&o.resetRotation?o.resetRotation():this.entity.setLocalRotation(this._defaultRot)),this.appearSfxEvent&&(this._sfxArmed&&t>=this.startProgress?(this._sfxArmed=!1,window.__sceneWarmup||EventBus.emit(this.appearSfxEvent)):!this._sfxArmed&&t<this.startProgress-.005&&(this._sfxArmed=!0))
},ScrollAppear.prototype.destroy=function() {
  EventBus.off("scroll:progress",this._handler)
};
