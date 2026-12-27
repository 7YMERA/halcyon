var SceneDiamondMap=pc.createScript("sceneDiamondMap");

SceneDiamondMap.prototype.init=function() {
  
},SceneDiamondMap.prototype.initialize=function() {
  this.isActive=!1
},SceneDiamondMap.prototype.enter=function() {
  this.isActive=!0,EventBus.emit("cursor:set", {
    style:"orbit"
  }),EventBus.emit("audio:play", {
    track:"diamond",fadeIn:1
  })
},SceneDiamondMap.prototype.exit=function() {
  this.isActive=!1
},SceneDiamondMap.prototype.setProgress=function(e) {
  
},SceneDiamondMap.prototype.update=function(e) {
  this.isActive
};
