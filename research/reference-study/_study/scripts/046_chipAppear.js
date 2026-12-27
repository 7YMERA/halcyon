var ChipAppear=pc.createScript("chipAppear");

ChipAppear.attributes.add("rackEntity", {
  type:"entity",title:"Rack Entity (emerge from + follow its rotation)"
}),ChipAppear.attributes.add("targetScale", {
  type:"vec3",default:[1,1,1],title:"Target Scale (fully visible)"
}),ChipAppear.attributes.add("appearStart", {
  type:"number",default:.48,min:0,max:1,precision:4,title:"Appear Start (invisible before this)"
}),ChipAppear.attributes.add("midProgress", {
  type:"number",default:.5,min:0,max:1,precision:4,title:"Reach Mid Pose / fully visible (hero hold begins)"
}),ChipAppear.attributes.add("holdProgress", {
  type:"number",default:.54,min:0,max:1,precision:4,title:"Hero Hold Ends (chip starts moving to Final)"
}),ChipAppear.attributes.add("finalProgress", {
  type:"number",default:.56,min:0,max:1,precision:4,title:"Reach Final Pose — handoff to SceneChip"
}),ChipAppear.attributes.add("fadeOutStart", {
  type:"number",default:.56,min:0,max:1,precision:4,title:"Fade Out Start (fully opaque before this)"
}),ChipAppear.attributes.add("fadeOutEnd", {
  type:"number",default:.57,min:0,max:1,precision:4,title:"Fade Out End (fully invisible at/after this)"
}),ChipAppear.attributes.add("startOffset", {
  type:"vec3",default:[0,0,0],title:"Start Offset (local to rack)"
}),ChipAppear.attributes.add("startRotation", {
  type:"vec3",default:[0,0,0],title:"Start Rotation (euler °, relative to rack)"
}),ChipAppear.attributes.add("midPosition", {
  type:"vec3",default:[0,0,0],title:"Mid Position (local)"
}),ChipAppear.attributes.add("midRotation", {
  type:"vec3",default:[0,0,0],title:"Mid Rotation (euler °, local)"
}),ChipAppear.attributes.add("finalPosition", {
  type:"vec3",default:[0,0,0],title:"Final Position (local)"
}),ChipAppear.attributes.add("finalRotation", {
  type:"vec3",default:[0,0,0],title:"Final Rotation (euler °, local)"
}),ChipAppear.prototype.initialize=function() {
  this._p=0,this._latched=!1,this._hidden=!1,this._fadeMeshes=null,this._scale=new pc.Vec3,this._zero=new pc.Vec3(0,0,0),this._pos=new pc.Vec3,this._rot=new pc.Quat,this._startWPos=new pc.Vec3,this._startWRot=new pc.Quat,this._startLPos=new pc.Vec3,this._startLRot=new pc.Quat,this._rackRot=new pc.Quat,this._startQuat=new pc.Quat,this._midQuat=new pc.Quat,this._finalQuat=new pc.Quat,this._parentInv=new pc.Mat4,this._parentInvRot=new pc.Quat,this._handler=function(t) {
    this._p=t
  }
  .bind(this),EventBus.on("scroll:progress",this._handler),this.update()
},ChipAppear.prototype.update=function() {
  var t=this._p;
  this._applyFade(t),t>=this.finalProgress?this._latched||(this._finalQuat.setFromEulerAngles(this.finalRotation.x,this.finalRotation.y,this.finalRotation.z),this.entity.setLocalScale(this.targetScale),this.entity.setLocalPosition(this.finalPosition),this.entity.setLocalRotation(this._finalQuat),this._latched=!0,this._hidden=!1):t<this.appearStart?this._hidden||(this.entity.setLocalScale(this._zero),this._hidden=!0,this._latched=!1):(this._latched=!1,this._hidden=!1,this._apply(t))
},ChipAppear.prototype._apply=function(t) {
  this._midQuat.setFromEulerAngles(this.midRotation.x,this.midRotation.y,this.midRotation.z),this._finalQuat.setFromEulerAngles(this.finalRotation.x,this.finalRotation.y,this.finalRotation.z);
  var i=this.midProgress-this.appearStart,e=i>0?(t-this.appearStart)/i:t>=this.appearStart?1:0;
  if(e=pc.math.clamp(e,0,1),this._scale.lerp(this._zero,this.targetScale,e),this.entity.setLocalScale(this._scale),t<=this.midProgress) {
    if(this._startQuat.setFromEulerAngles(this.startRotation.x,this.startRotation.y,this.startRotation.z),this.rackEntity) {
      this.rackEntity.getWorldTransform().transformPoint(this.startOffset,this._startWPos),this._rackRot.copy(this.rackEntity.getRotation()),this._startWRot.mul2(this._rackRot,this._startQuat);
      var a=this.entity.parent;
      a&&a.getWorldTransform?(this._parentInv.copy(a.getWorldTransform()).invert(),this._parentInv.transformPoint(this._startWPos,this._startLPos),this._parentInvRot.copy(a.getRotation()).invert(),this._startLRot.mul2(this._parentInvRot,this._startWRot)):(this._startLPos.copy(this._startWPos),this._startLRot.copy(this._startWRot))
    }
    else this._startLPos.copy(this.startOffset),this._startLRot.copy(this._startQuat);
    this._pos.lerp(this._startLPos,this.midPosition,e),this._rot.slerp(this._startLRot,this._midQuat,e)
  }
  else if(t<this.holdProgress)this._pos.copy(this.midPosition),this._rot.copy(this._midQuat);
  else {
    var s=this.finalProgress-this.holdProgress,r=s>0?(t-this.holdProgress)/s:1;
    r=pc.math.clamp(r,0,1),this._pos.lerp(this.midPosition,this.finalPosition,r),this._rot.slerp(this._midQuat,this._finalQuat,r)
  }
  this.entity.setLocalPosition(this._pos),this.entity.setLocalRotation(this._rot)
},ChipAppear.prototype._applyFade=function(t) {
  this._fadeMeshes&&0!==this._fadeMeshes.length||(this._fadeMeshes=this._collectFadeMeshes());
  for(var i=this.fadeOutEnd-this.fadeOutStart,e=i>0?pc.math.clamp((t-this.fadeOutStart)/i,0,1):t>=this.fadeOutStart?1:0,a=e*e*(3-2*e),s=1-a,r=s>.001,o=a>1e-4,h=0;h<this._fadeMeshes.length;h++) {
    var p=this._fadeMeshes[h];
    if(p.material&&(p.visible=r,r)) {
      var n=void 0!==p._chipBaseOpacity?p._chipBaseOpacity:1;
      o?(p.material.blendType=p._chipBaseBlend&&p._chipBaseBlend!==pc.BLEND_NONE?p._chipBaseBlend:pc.BLEND_NORMAL,p.material.opacity=n*s):(p.material.blendType=p._chipBaseBlend,p.material.opacity=n),p.material.update()
    }
  }
},ChipAppear.prototype._collectFadeMeshes=function() {
  for(var t=[],i=[this.entity];i.length;) {
    var e=i.pop(),a=e.render||e.model;
    if(a&&a.meshInstances&&a.meshInstances.forEach((function(i) {
      i.material&&!i._chipOwnsMaterial&&(i.material=i.material.clone(),i._chipOwnsMaterial=!0,i._chipBaseOpacity=i.material.opacity,i._chipBaseBlend=i.material.blendType),t.push(i)
    })),e.children)for(var s=0;s<e.children.length;s++)i.push(e.children[s])
  }
  return t
},ChipAppear.prototype.destroy=function() {
  EventBus.off("scroll:progress",this._handler)
};
