var SceneEnding=pc.createScript("sceneEnding");

SceneEnding.FADE_IN= {
  a:.845,b:.855
},SceneEnding.prototype.init=function() {
  this._meshes=this._collectMeshInstances()
},SceneEnding.prototype.initialize=function() {
  this.isActive=!1
},SceneEnding.prototype.enter=function() {
  this.isActive=!0,EventBus.emit("cursor:set", {
    style:"default"
  }),EventBus.emit("audio:play", {
    track:"ending",fadeIn:2
  })
},SceneEnding.prototype.exit=function() {
  this.isActive=!1
},SceneEnding.prototype.setProgress=function(e) {
  0===this._meshes.length&&(this._meshes=this._collectMeshInstances()),this._setOpacity(this._ramp(e,SceneEnding.FADE_IN.a,SceneEnding.FADE_IN.b))
},SceneEnding.prototype._ramp=function(e,t,n) {
  if(n===t)return e<t?0:1;
  var i=pc.math.clamp((e-t)/(n-t),0,1);
  return i*i*(3-2*i)
},SceneEnding.prototype._collectMeshInstances=function() {
  for(var e=[],t=[this.entity];t.length;) {
    var n=t.pop();
    if(!n.tags||!n.tags.has("no-scene-opacity")) {
      var i=n.render||n.model;
      if(i&&i.meshInstances&&i.meshInstances.forEach((function(t) {
        t.material&&!t._sceneOwnsMaterial&&(t.material=t.material.clone(),t._sceneOwnsMaterial=!0,t._baseOpacity=t.material.opacity,t._baseBlend=t.material.blendType),e.push(t)
      })),n.children)for(var a=0;a<n.children.length;a++)t.push(n.children[a])
    }
  }
  return e
},SceneEnding.prototype._setOpacity=function(e) {
  var t=e>.001,n=e>=.999;
  this._meshes.forEach((function(i) {
    if(i.material&&(i.visible=t,t)) {
      var a=void 0!==i._baseOpacity?i._baseOpacity:1,c=void 0!==i._baseBlend?i._baseBlend:pc.BLEND_NONE;n?i.material.blendType===c&&i.material.opacity===a||(i.material.blendType=c,i.material.opacity=a,i.material.update()):(i.material.blendType=c!==pc.BLEND_NONE?c:pc.BLEND_NORMAL,i.material.opacity=a*e,i.material.update())
    }
  }))
},SceneEnding.prototype.update=function(e) {
  this.isActive
};
