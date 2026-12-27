var SceneSatellite=pc.createScript("sceneSatellite");

SceneSatellite.prototype.init=function() {
  
},SceneSatellite.prototype.initialize=function() {
  this.isActive=!1
},SceneSatellite.prototype.enter=function() {
  this.isActive=!0,EventBus.emit("cursor:set", {
    style:"orbit"
  }),EventBus.emit("audio:play", {
    track:"satellite",fadeIn:1.2
  })
},SceneSatellite.prototype.exit=function() {
  this.isActive=!1
},SceneSatellite.prototype.update=function(t) {
  this.isActive
};
