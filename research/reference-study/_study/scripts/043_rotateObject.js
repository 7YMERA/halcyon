var RotateObject=pc.createScript("rotateObject");

RotateObject.attributes.add("isActivated", {
  type:"boolean",default:!1,title:"Is Activated (master on/off)"
}),RotateObject.attributes.add("enableRotate", {
  type:"boolean",default:!0,title:"Enable Drag Rotate"
}),RotateObject.attributes.add("sensitivity", {
  type:"number",default:.3,title:"Drag Sensitivity"
}),RotateObject.attributes.add("friction", {
  type:"number",default:.95,title:"Spin Friction (inertia decay)"
}),RotateObject.attributes.add("weight", {
  type:"number",default:6,title:"Rotation Weight (follow speed)"
}),RotateObject.attributes.add("driveCursor", {
  type:"boolean",default:!1,title:"Drive Rotate Cursor (orbit hint)"
}),RotateObject.attributes.add("enableParallax", {
  type:"boolean",default:!0,title:"Enable Mouse Parallax"
}),RotateObject.attributes.add("maxOffset", {
  type:"vec3",default:[.4,.4,0],title:"Parallax Max Position Offset (x, y, z)"
}),RotateObject.attributes.add("maxTilt", {
  type:"vec3",default:[6,8,0],title:"Parallax Max Tilt Degrees (pitch X, yaw Y, roll Z)"
}),RotateObject.attributes.add("smoothing", {
  type:"number",default:.06,min:.001,max:1,title:"Parallax Smoothing (0 = frozen, 1 = instant)"
}),RotateObject.attributes.add("invertX", {
  type:"boolean",default:!1,title:"Parallax Invert Horizontal"
}),RotateObject.attributes.add("invertY", {
  type:"boolean",default:!1,title:"Parallax Invert Vertical"
}),RotateObject.prototype.initialize=function() {
  this.isDragging=!1,this.lastPoint=new pc.Vec2,this.velocity=new pc.Vec2,this.currentPitch=0,this.currentYaw=0,this.targetPitch=0,this.targetYaw=0,this._paraTarget=new pc.Vec2,this._paraSmooth=new pc.Vec2,this._restPos=this.entity.getLocalPosition().clone(),this._restRot=this.entity.getLocalRotation().clone(),this.rotationInfluence=1,this.parallaxActive=!0,this.inputLocked=!1,this._cursorRotatable=!1,this._dragQuat=new pc.Quat,this._fullDrag=new pc.Quat,this._idQuat=new pc.Quat,this._tiltQuat=new pc.Quat,this._rotA=new pc.Quat,this._rotB=new pc.Quat,this._tmpPos=new pc.Vec3,this.nativeMouseDown=this.onMouseDown.bind(this),this.nativeMouseMove=this.onMouseMove.bind(this),this.nativeMouseUp=this.onMouseUp.bind(this),this.nativeTouchStart=this.onTouchStart.bind(this),this.nativeTouchMove=this.onTouchMove.bind(this),this.nativeTouchEnd=this.onTouchEnd.bind(this),window.addEventListener("mousedown",this.nativeMouseDown),window.addEventListener("mousemove",this.nativeMouseMove),window.addEventListener("mouseup",this.nativeMouseUp),window.addEventListener("touchstart",this.nativeTouchStart, {
    passive:!1
  }),window.addEventListener("touchmove",this.nativeTouchMove, {
    passive:!1
  }),window.addEventListener("touchend",this.nativeTouchEnd),window.addEventListener("touchcancel",this.nativeTouchEnd),this.on("disable",this._releaseCursor,this),this.on("destroy",(function() {
    this._releaseCursor(),window.removeEventListener("mousedown",this.nativeMouseDown),window.removeEventListener("mousemove",this.nativeMouseMove),window.removeEventListener("mouseup",this.nativeMouseUp),window.removeEventListener("touchstart",this.nativeTouchStart),window.removeEventListener("touchmove",this.nativeTouchMove),window.removeEventListener("touchend",this.nativeTouchEnd),window.removeEventListener("touchcancel",this.nativeTouchEnd)
  }))
},RotateObject.prototype.setRestPose=function(t,e) {
  this._restPos&&(t&&this._restPos.copy(t),e&&this._restRot.copy(e))
},RotateObject.prototype.resetRotation=function() {
  this.velocity&&(this.currentPitch=0,this.currentYaw=0,this.targetPitch=0,this.targetYaw=0,this.velocity.set(0,0),this.isDragging=!1,this.entity.setLocalRotation(this._restRot))
},RotateObject.prototype._updateCursor=function() {
  var t=this.isActivated&&this.enableRotate&&!this.inputLocked&&!!this.parallaxActive;
  t!==this._cursorRotatable&&(this._cursorRotatable=t,"undefined"!=typeof EventBus&&EventBus.emit("cursor:set", {
    style:t?"orbit":"default"
  }))
},RotateObject.prototype._releaseCursor=function() {
  this._cursorRotatable&&(this._cursorRotatable=!1,"undefined"!=typeof EventBus&&EventBus.emit("cursor:set", {
    style:"default"
  }))
},RotateObject.prototype.update=function(t) {
  if(this.driveCursor&&this._updateCursor(),this.isActivated) {
    this.inputLocked?(this.targetYaw=this.currentYaw,this.targetPitch=this.currentPitch,this.velocity.set(0,0),this.isDragging=!1):this.enableRotate&&(this.isDragging?(this.velocity.x=pc.math.lerp(this.velocity.x,0,15*t),this.velocity.y=pc.math.lerp(this.velocity.y,0,15*t)):(this.targetYaw+=this.velocity.x,this.targetPitch+=this.velocity.y,this.velocity.scale(this.friction)),this.currentYaw=pc.math.lerp(this.currentYaw,this.targetYaw,t*this.weight),this.currentPitch=pc.math.lerp(this.currentPitch,this.targetPitch,t*this.weight));
    var e=pc.math.clamp(this.rotationInfluence,0,1);
    this._fullDrag.setFromEulerAngles(this.currentPitch,this.currentYaw,0),this._dragQuat.slerp(this._idQuat,this._fullDrag,e);
    var i=1-Math.pow(1-this.smoothing,60*t),s=this.enableParallax&&this.parallaxActive&&!this.isDragging&&!this.inputLocked&&!this._noCursor(),o=s?this._paraTarget.x:0,a=s?this._paraTarget.y:0;
    this._paraSmooth.x=pc.math.lerp(this._paraSmooth.x,o,i),this._paraSmooth.y=pc.math.lerp(this._paraSmooth.y,a,i);
    var n=this._paraSmooth.x*(this.invertX?-1:1),h=this._paraSmooth.y*(this.invertY?-1:1);
    this._tmpPos.set(n*this.maxOffset.x,-h*this.maxOffset.y,0),this._tiltQuat.setFromEulerAngles(h*this.maxTilt.x,n*this.maxTilt.y,0),this._rotA.mul2(this._dragQuat,this._restRot),this._rotB.mul2(this._tiltQuat,this._rotA),this.entity.setLocalRotation(this._rotB),this._tmpPos.add(this._restPos),this.entity.setLocalPosition(this._tmpPos)
  }
},RotateObject.prototype._canStartDrag=function() {
  return this.enableRotate&&this.isActivated&&!this.inputLocked&&!!this.parallaxActive
},RotateObject.prototype._noCursor=function() {
  return void 0===this._mqCoarse&&(this._mqCoarse=window.matchMedia?window.matchMedia("(pointer: coarse)"):null),this._mqCoarse&&this._mqCoarse.matches||window.innerWidth<=768
},RotateObject.prototype.onMouseDown=function(t) {
  this._canStartDrag()&&0===t.button&&(this.isDragging=!0,this.lastPoint.set(t.clientX,t.clientY),this.velocity.set(0,0))
},RotateObject.prototype.onMouseMove=function(t) {
  if(this._paraTarget.set(t.clientX/window.innerWidth*2-1,t.clientY/window.innerHeight*2-1),this.isDragging) {
    var e=t.clientX-this.lastPoint.x,i=t.clientY-this.lastPoint.y,s=e*this.sensitivity,o=this.targetYaw*pc.math.DEG_TO_RAD,a=this._noCursor()?0:i*this.sensitivity*Math.cos(o);
    this.targetYaw+=s,this.targetPitch+=a,this.velocity.set(s,a),this.lastPoint.set(t.clientX,t.clientY)
  }
},RotateObject.prototype.onMouseUp=function(t) {
  this.isDragging=!1
},RotateObject.prototype.onTouchStart=function(t) {
  this._canStartDrag()&&1===t.touches.length&&(this.isDragging=!0,this.lastPoint.set(t.touches[0].clientX,t.touches[0].clientY),this.velocity.set(0,0))
},RotateObject.prototype.onTouchMove=function(t) {
  if(this.isDragging&&1===t.touches.length) {
    var e=t.touches[0].clientX-this.lastPoint.x,i=t.touches[0].clientY-this.lastPoint.y,s=e*this.sensitivity,o=this.targetYaw*pc.math.DEG_TO_RAD,a=this._noCursor()?0:i*this.sensitivity*Math.cos(o);
    this.targetYaw+=s,this.targetPitch+=a,this.velocity.set(s,a),this.lastPoint.set(t.touches[0].clientX,t.touches[0].clientY),t.cancelable&&t.preventDefault()
  }
},RotateObject.prototype.onTouchEnd=function(t) {
  this.isDragging=!1
};
