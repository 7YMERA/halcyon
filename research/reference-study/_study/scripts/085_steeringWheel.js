var SteeringWheel=pc.createScript("steeringWheel");

SteeringWheel.attributes.add("isActivated", {
  type:"boolean",default:!0,title:"Is Activated (master on/off)",description:"While OFF the wheel eases back to its authored rest pose and stops correcting."
}),SteeringWheel.attributes.add("maxAngle", {
  type:"number",default:8,min:0,max:90,precision:1,title:"Max Angle (deg)",description:"Largest correction the wheel can swing, in degrees, ± around the authored rest angle."
}),SteeringWheel.attributes.add("strength", {
  type:"number",default:1.5,min:.05,max:10,precision:2,title:"Strength (responsiveness)",description:"How briskly the wheel eases toward each new target. Higher = snappier corrections, lower = lazier drift."
}),SteeringWheel.attributes.add("intervalMin", {
  type:"number",default:.6,min:.05,precision:2,title:"Interval Min (s)",description:"Shortest time before a new random correction target is chosen."
}),SteeringWheel.attributes.add("intervalMax", {
  type:"number",default:1.8,min:.05,precision:2,title:"Interval Max (s)",description:"Longest time before a new random correction target is chosen."
}),SteeringWheel.attributes.add("centerBias", {
  type:"number",default:.35,min:0,max:1,precision:2,title:"Center Bias",description:"0 = targets are fully random within ±Max Angle; 1 = strongly pulled back toward straight (0°). Keeps the wheel re-centering like a real trajectory hold."
}),SteeringWheel.prototype.initialize=function() {
  this._restRot=this.entity.getLocalRotation().clone(),this._angle=0,this._target=0,this._timer=0,this._rollQuat=new pc.Quat,this._outQuat=new pc.Quat,this._pickTarget()
},SteeringWheel.prototype._pickTarget=function() {
  var t=(2*Math.random()-1)*this.maxAngle;
  this._target=t*(1-this.centerBias);
  var e=Math.min(this.intervalMin,this.intervalMax),i=Math.max(this.intervalMin,this.intervalMax);
  this._timer=e+Math.random()*(i-e)
},SteeringWheel.prototype.update=function(t) {
  this.isActivated?(this._timer-=t,this._timer<=0&&this._pickTarget()):this._target=0;
  var e=1-Math.exp(-this.strength*t);
  this._angle+=(this._target-this._angle)*e,this._rollQuat.setFromEulerAngles(0,0,this._angle),this._outQuat.mul2(this._restRot,this._rollQuat),this.entity.setLocalRotation(this._outQuat)
};
