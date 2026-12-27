var SceneChip=pc.createScript("sceneChip");

SceneChip.OPACITY_IN= {
  a:.54,b:.565
},SceneChip.SHRINK= {
  a:.555,b:.58
},SceneChip.MIN_SCALE=.5,SceneChip.attributes.add("shrinkStart", {
  type:"number",default:.555,min:0,max:1,precision:4,title:"Shrink Start (progress)"
}),SceneChip.attributes.add("shrinkEnd", {
  type:"number",default:.58,min:0,max:1,precision:4,title:"Shrink End (progress)"
}),SceneChip.attributes.add("minScale", {
  type:"vec3",default:[.5,.5,.5],title:"Min Scale (X / Y / Z) — final card-shape size",description:"FALLBACK only. Used when Use Card System is off, or CardSystem / the camera / card plane refs below are missing."
}),SceneChip.attributes.add("useCardSystem", {
  type:"boolean",default:!0,title:"Use Card System (responsive)",description:"Shrink to CardSystem card #0 (wFrac/hFrac) instead of Min Scale. Falls back to Min Scale if refs are missing."
}),SceneChip.attributes.add("mainCamera", {
  type:"entity",title:"Main Camera",description:"The camera that renders the chip (screen camera, NOT the UICamera). Its FOV + distance to the card plane set the responsive target size."
}),SceneChip.attributes.add("cardPlane", {
  type:"entity",title:"Card Plane",description:"The nebula2 plane inside sceneChip that becomes card #0. Its authored world size is measured once to compute the shrink factor."
}),SceneChip.prototype.init=function() {
  this._meshes=this._collectMeshInstances(),this._nodes=null,this._baseScales=null,this._cardBase=null,this._captureNodes(),this._captureCardBase()
},SceneChip.prototype.initialize=function() {
  this.isActive=!1
},SceneChip.prototype.enter=function() {
  this.isActive=!0,EventBus.emit("cursor:set", {
    style:"orbit"
  }),EventBus.emit("audio:play", {
    track:"chip",fadeIn:1
  })
},SceneChip.prototype.exit=function() {
  this.isActive=!1
},SceneChip.prototype.setProgress=function(e) {
  0===this._meshes.length&&(this._meshes=this._collectMeshInstances()),this._nodes||this._captureNodes(),this._setOpacity(this._ramp(e,SceneChip.OPACITY_IN.a,SceneChip.OPACITY_IN.b));
  var t=this._cardTargetFactors(),a=this._ramp(e,this.shrinkStart,this.shrinkEnd),s=1-(1-t.x)*a,i=1-(1-t.y)*a,n=1-(1-t.z)*a;
  this._applyScaleFactor(s,i,n)
},SceneChip.prototype._cardTargetFactors=function() {
  if(!this.useCardSystem)return this.minScale;
  var e="undefined"!=typeof CardSystem&&CardSystem.instance,t=this.mainCamera&&this.mainCamera.camera;
  if(!e||!t||!this.cardPlane)return this.minScale;
  if(this._cardBase||this._captureCardBase(),!this._cardBase)return this.minScale;
  this._tmpV=this._tmpV||new pc.Vec3,this._tmpV.copy(this.cardPlane.getPosition()).sub(this.mainCamera.getPosition());
  var a,s,i=Math.max(.001,Math.abs(this._tmpV.dot(this.mainCamera.forward))),n=this.app.graphicsDevice.canvas,r=n.width/n.height,c=t.fov*pc.math.DEG_TO_RAD;
  t.horizontalFov?a=(s=2*i*Math.tan(.5*c))/r:s=(a=2*i*Math.tan(.5*c))*r;
  var h=e.wFrac*s/this._cardBase.w;
  return {
    x:h,y:h,z:e.hFrac*a/this._cardBase.h
  }
},SceneChip.prototype._captureCardBase=function() {
  var e=this.cardPlane,t=e&&(e.render||e.model);
  if(t&&t.meshInstances&&0!==t.meshInstances.length) {
    var a=this._cardWS||(this._cardWS=new pc.Vec3);
    e.getWorldTransform().getScale(a);
    var s=t.meshInstances[0].mesh&&t.meshInstances[0].mesh.aabb?t.meshInstances[0].mesh.aabb.halfExtents:null,i=s?s.x:.5,n=s?s.z:.5,r=Math.abs(2*i*a.x),c=Math.abs(2*n*a.z);
    r>1e-5&&c>1e-5&&(this._cardBase= {
      w:r,h:c
    })
  }
},SceneChip.prototype._ramp=function(e,t,a) {
  if(a===t)return e<t?0:1;
  var s=pc.math.clamp((e-t)/(a-t),0,1);
  return s*s*(3-2*s)
},SceneChip.prototype._collectMeshInstances=function() {
  for(var e=[],t=[this.entity];t.length;) {
    var a=t.pop();
    if(!a.tags||!a.tags.has("no-scene-opacity")) {
      var s=a.render||a.model;
      if(s&&s.meshInstances&&s.meshInstances.forEach((function(t) {
        !t.material||t._sceneOwnsMaterial||t._sceneSkipMaterial||(t.material instanceof pc.ShaderMaterial?t._sceneSkipMaterial=!0:(t.material=t.material.clone(),t._sceneOwnsMaterial=!0,t._baseOpacity=t.material.opacity,t._baseBlend=t.material.blendType)),e.push(t)
      })),a.children)for(var i=0;i<a.children.length;i++)t.push(a.children[i])
    }
  }
  return e
},SceneChip.prototype._captureNodes=function() {
  0===this._meshes.length&&(this._meshes=this._collectMeshInstances()),this._nodes=[],this._baseScales=[];
  for(var e=[],t=0;t<this._meshes.length;t++) {
    var a=this._meshes[t].node;
    if(a&&-1===e.indexOf(a)) {
      e.push(a);
      var s=a.getLocalScale();
      this._nodes.push(a),this._baseScales.push(new pc.Vec3(s.x,s.y,s.z))
    }
  }
},SceneChip.prototype._applyScaleFactor=function(e,t,a) {
  if(this._nodes)for(var s=0;s<this._nodes.length;s++) {
    var i=this._baseScales[s];
    this._nodes[s].setLocalScale(i.x*e,i.y*t,i.z*a)
  }
},SceneChip.prototype._setOpacity=function(e) {
  var t=e>.001;
  this._meshes.forEach((function(a) {
    if(a.material)if(a._sceneSkipMaterial||a.material instanceof pc.ShaderMaterial)a.visible=!0;else if(a.visible=t,t) {
      var s=void 0!==a._baseOpacity?a._baseOpacity:1;a.material.blendType=a._baseBlend&&a._baseBlend!==pc.BLEND_NONE?a._baseBlend:pc.BLEND_NORMAL,a.material.opacity=s*e,a.material.update()
    }
  }))
},SceneChip.prototype.update=function(e) {
  this.isActive
};
