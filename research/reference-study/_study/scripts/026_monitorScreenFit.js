var MonitorScreenFit=pc.createScript("monitorScreenFit");

MonitorScreenFit.attributes.add("mainCamera", {
  type:"entity",title:"Main Camera (for FOV reference)"
}),MonitorScreenFit.attributes.add("viewerZ", {
  type:"number",default:-7,title:"Camera Z at which the plane should fill the view (match CameraController hold)"
}),MonitorScreenFit.attributes.add("bezel", {
  type:"entity",title:"Bezel plane (optional) — sized to full view; screen insets inside it"
}),MonitorScreenFit.attributes.add("bezelFrac", {
  type:"number",default:.03,min:0,max:.3,title:"Bezel thickness as a fraction of view height (even all around)"
}),MonitorScreenFit.prototype.initialize=function() {
  this._update(),this._resizeHandler=this._update.bind(this),this.app.graphicsDevice.on("resizecanvas",this._resizeHandler)
},MonitorScreenFit.prototype._update=function() {
  if(this.mainCamera&&this.mainCamera.camera) {
    var e=this.app.graphicsDevice.canvas,t=e.width/e.height,i=this.mainCamera.camera.fov*Math.PI/180,a=this.entity.getPosition().z,r=2*Math.abs(a-this.viewerZ)*Math.tan(.5*i),n=r*t;
    if(this.entity.setLocalScale(n,1,r),this.bezel) {
      var s=this.bezelFrac*r;
      this.bezel.setLocalScale(n+2*s,1,r+2*s)
    }
  }
  else console.warn("[monitorScreenFit] mainCamera not set — plane scale unchanged")
},MonitorScreenFit.prototype.destroy=function() {
  this._resizeHandler&&this.app.graphicsDevice.off("resizecanvas",this._resizeHandler)
};
