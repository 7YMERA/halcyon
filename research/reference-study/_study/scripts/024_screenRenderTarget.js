var ScreenRenderTarget=pc.createScript("screenRenderTarget");

ScreenRenderTarget.attributes.add("screenEntity", {
  type:"entity",title:"Screen Entity (mesh that shows the captured image)"
}),ScreenRenderTarget.attributes.add("captureLayerName", {
  type:"string",default:"UILayer",title:"Capture Layer (overrides Camera Layers field)"
}),ScreenRenderTarget.attributes.add("flipY", {
  type:"boolean",default:!0,title:"Flip Y (fixes upside-down RT content)"
}),ScreenRenderTarget.attributes.add("fadeEndProgress", {
  type:"number",default:.78,min:0,max:1,precision:4,title:"Screen Fade End (progress)",description:"Scroll progress at which the whole monitor is fully faded out (e.g. once the camera is far enough behind the car). Past this the screen plane AND the UICamera are switched off, so the render-target stops re-rendering every frame. Fully reversible on scroll-back."
}),ScreenRenderTarget.attributes.add("fadeWidth", {
  type:"number",default:.07,min:1e-4,max:.5,precision:4,title:"Screen Fade Width (progress)",description:"How much scroll progress the fade-out spans. The fade begins at Fade End − this width."
}),ScreenRenderTarget.prototype.initialize=function() {
  if(this.entity.camera) {
    if(this.entity.camera.priority=-1,this.entity.camera.aspectRatioMode=pc.ASPECT_AUTO,this.entity.camera.clearColor=new pc.Color(0,0,0,1),this.captureLayerName) {
      var e=this.app.scene.layers.getLayerByName(this.captureLayerName);
      e?this.entity.camera.layers=[e.id]:console.error('[screenRenderTarget] captureLayerName "'+this.captureLayerName+'" not found')
    }
    this._materials=[],this._createRenderTarget(),this.screenEntity?this._applyToScreen(this._texture):console.warn("[screenRenderTarget] screenEntity is not set"),this._resizeHandler=this._onResize.bind(this),this._progressHandler=this._onProgress.bind(this),this.app.graphicsDevice.on("resizecanvas",this._resizeHandler),EventBus.on("scroll:progress",this._progressHandler),this._onProgress(0)
  }
  else console.error("[screenRenderTarget] must be attached to an entity with a Camera component")
},ScreenRenderTarget.prototype._createRenderTarget=function() {
  var e=this.app.graphicsDevice,t=e.canvas,r=new pc.Texture(e, {
    name:"monitor-color",width:t.width,height:t.height,format:pc.PIXELFORMAT_R8_G8_B8_A8,mipmaps:!1,minFilter:pc.FILTER_LINEAR,magFilter:pc.FILTER_LINEAR,addressU:pc.ADDRESS_CLAMP_TO_EDGE,addressV:pc.ADDRESS_CLAMP_TO_EDGE
  }),a=new pc.RenderTarget( {
    name:"monitor-rt",colorBuffer:r,depth:!0
  });
  this.entity.camera.renderTarget=a,this._renderTarget=a,this._texture=r
},ScreenRenderTarget.prototype._onResize=function() {
  var e=this._texture,t=this._renderTarget;
  this._createRenderTarget();
  var r=this._texture;
  this._materials.forEach((function(e) {
    e.emissiveMap=r,e.update()
  })),t&&t.destroy(),e&&e.destroy()
},ScreenRenderTarget.prototype._applyToScreen=function(e) {
  var t=this.screenEntity.render||this.screenEntity.model;
  if(t&&t.meshInstances&&0!==t.meshInstances.length) {
    var r=this,a=new pc.Color(1,1,1),s=new pc.Color(0,0,0);
    t.meshInstances.forEach((function(t) {
      var i=t.material?t.material.clone():new pc.StandardMaterial;i.emissive=a,i.emissiveMap=e,i.emissiveIntensity=1,i.diffuse=s,i.diffuseMap=null,i.useLighting=!1,i.blendType=pc.BLEND_NONE,i.opacity=1,r.flipY&&(i.emissiveMapTiling=new pc.Vec2(1,-1),i.emissiveMapOffset=new pc.Vec2(0,1)),i.update(),t.material=i,r._materials.push(i)
    }))
  }
  else console.warn("[screenRenderTarget] screenEntity has no Render/Model component or no meshes")
},ScreenRenderTarget.prototype._onProgress=function(e) {
  var t=this.fadeEndProgress,r=Math.max(1e-4,this.fadeWidth),a=pc.math.clamp((e-(t-r))/r,0,1),s=1-a*a*(3-2*a),i=e<t;
  if(this.screenEntity&&this.screenEntity.enabled!==i&&(this.screenEntity.enabled=i),this.entity.camera&&this.entity.camera.enabled!==i&&(this.entity.camera.enabled=i),i&&0!==this._materials.length)for(var n=0;n<this._materials.length;n++) {
    var c=this._materials[n];
    c.emissiveIntensity!==s&&(c.emissiveIntensity=s,c.update())
  }
},ScreenRenderTarget.prototype.destroy=function() {
  this._resizeHandler&&this.app.graphicsDevice.off("resizecanvas",this._resizeHandler),this._progressHandler&&EventBus.off("scroll:progress",this._progressHandler),this.entity.camera&&(this.entity.camera.renderTarget=null),this._renderTarget&&this._renderTarget.destroy(),this._texture&&this._texture.destroy()
};
