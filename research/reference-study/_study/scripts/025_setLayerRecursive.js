var SetLayerRecursive=pc.createScript("setLayerRecursive");

SetLayerRecursive.attributes.add("layerName", {
  type:"string",default:"UILayer",title:"Layer name to apply to every Render/Model below this entity"
}),SetLayerRecursive.prototype.initialize=function() {
  var e=this.app.scene.layers.getLayerByName(this.layerName);
  if(e) {
    var r=e.id,t=0,a=0;
    this.entity.forEach((function(e) {
      e.render&&(e.render.layers=[r],t++),e.model&&(e.model.layers=[r],a++)
    })),console.log('[setLayerRecursive] "'+this.entity.name+'" → layer "'+this.layerName+'" applied to '+t+" render + "+a+" model components")
  }
  else console.error('[setLayerRecursive] Layer not found: "'+this.layerName+'"')
};
