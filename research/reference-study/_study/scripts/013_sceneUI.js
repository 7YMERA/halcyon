var SceneUI=pc.createScript("sceneUI");

SceneUI.prototype.init=function() {
  
},SceneUI.prototype.initialize=function() {
  this.isActive=!1
},SceneUI.prototype.enter=function() {
  this.isActive=!0,EventBus.emit("cursor:set", {
    style:"hover"
  }),EventBus.emit("audio:play", {
    track:"ui",fadeIn:.8
  })
},SceneUI.prototype.exit=function() {
  this.isActive=!1
},SceneUI.prototype.update=function(e) {
  this.isActive
};
