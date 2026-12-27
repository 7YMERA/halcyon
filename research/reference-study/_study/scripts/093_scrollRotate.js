var ScrollRotate=pc.createScript("scrollRotate");

ScrollRotate.attributes.add("startAngle", {
  type:"vec3",default:[0,0,0],title:"Start Angle (local °)",description:"Local euler rotation applied at (and below) Start Progress."
}),ScrollRotate.attributes.add("endAngle", {
  type:"vec3",default:[-60,0,0],title:"End Angle (local °)",description:"Local euler rotation reached at (and above) End Progress."
}),ScrollRotate.attributes.add("startProgress", {
  type:"number",default:.21,min:0,max:1,precision:4,title:"Progress at start"
}),ScrollRotate.attributes.add("endProgress", {
  type:"number",default:.28,min:0,max:1,precision:4,title:"Progress at end"
}),ScrollRotate.attributes.add("smooth", {
  type:"boolean",default:!1,title:"Ease ends (smoothstep)",description:"OFF = linear tracking (1:1 with scroll). ON = eased in/out at the range ends so the tilt starts and settles softly."
}),ScrollRotate.prototype.initialize=function() {
  this._rest=this.entity.getLocalRotation().clone(),this._delta=new pc.Quat,this._out=new pc.Quat,this._eul=new pc.Vec3,this._handler=this._onProgress.bind(this),EventBus.on("scroll:progress",this._handler),this._onProgress(0)
},ScrollRotate.prototype._onProgress=function(t) {
  var e=this.endProgress-this.startProgress,s=e>0?(t-this.startProgress)/e:t>=this.endProgress?1:0;
  s=pc.math.clamp(s,0,1),this.smooth&&(s=s*s*(3-2*s)),this._eul.lerp(this.startAngle,this.endAngle,s),this._delta.setFromEulerAngles(this._eul.x,this._eul.y,this._eul.z),this._out.mul2(this._rest,this._delta),this.entity.setLocalRotation(this._out)
},ScrollRotate.prototype.destroy=function() {
  EventBus.off("scroll:progress",this._handler)
};
