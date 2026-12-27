var SceneDatacenter=pc.createScript("sceneDatacenter");

SceneDatacenter.prototype.init=function() {
  
},SceneDatacenter.prototype.initialize=function() {
  this.isActive=!1
},SceneDatacenter.prototype.enter=function() {
  this.isActive=!0,EventBus.emit("cursor:set", {
    style:"default"
  }),EventBus.emit("audio:play", {
    track:"datacenter",fadeIn:1
  })
},SceneDatacenter.prototype.exit=function() {
  this.isActive=!1
},SceneDatacenter.prototype.update=function(e) {
  this.isActive
};
