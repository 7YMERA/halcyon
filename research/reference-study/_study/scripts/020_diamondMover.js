var DiamondMover=pc.createScript("diamondMover");

DiamondMover.attributes.add("startPos", {
  type:"vec3",default:[0,0,0],title:"Start Position (local)"
}),DiamondMover.attributes.add("endPos", {
  type:"vec3",default:[0,-10,0],title:"End Position (local)"
}),DiamondMover.attributes.add("startScale", {
  type:"vec3",default:[1,1,1],title:"Start Scale"
}),DiamondMover.attributes.add("endScale", {
  type:"vec3",default:[.5,.5,.5],title:"End Scale"
}),DiamondMover.attributes.add("startProgress", {
  type:"number",default:.14,title:"Progress at start (Scene 2 start)"
}),DiamondMover.attributes.add("endProgress", {
  type:"number",default:.21,title:"Progress at end (camera resumes after)"
}),DiamondMover.attributes.add("mobileBreakpoint", {
  type:"number",default:768,min:0,title:"Mobile · Breakpoint (px)",description:"Viewport width at/below which Mobile · Start Scale replaces Start Scale."
}),DiamondMover.attributes.add("startScaleMobile", {
  type:"vec3",default:[.2,.2,.2],title:"Mobile · Start Scale"
}),DiamondMover.prototype.initialize=function() {
  this._tmpPos=new pc.Vec3,this._tmpScale=new pc.Vec3,this._lastProgress=0,this._arrived=!1,this._handler=this._onProgress.bind(this),EventBus.on("scroll:progress",this._handler),this._onProgress(0),this._wasMobile=this._mob(),this._onResize=function() {
    var t=this._mob();
    t!==this._wasMobile&&(this._wasMobile=t,this._onProgress(this._lastProgress))
  }
  .bind(this),window.addEventListener("resize",this._onResize)
},DiamondMover.prototype._mob=function() {
  return window.innerWidth<=this.mobileBreakpoint
},DiamondMover.prototype._onProgress=function(t) {
  this._lastProgress=t;
  var e=this.endProgress-this.startProgress,i=e>0?(t-this.startProgress)/e:0;
  i=pc.math.clamp(i,0,1);
  var s=this._mob()?this.startScaleMobile:this.startScale;
  this._tmpPos.lerp(this.startPos,this.endPos,i),this._tmpScale.lerp(s,this.endScale,i),this.entity.setLocalPosition(this._tmpPos),this.entity.setLocalScale(this._tmpScale),!this._arrived&&i>=1?(this._arrived=!0,window.__sceneWarmup||EventBus.emit("audio:diamondEnd")):this._arrived&&t<this.endProgress-.005&&(this._arrived=!1)
},DiamondMover.prototype.destroy=function() {
  EventBus.off("scroll:progress",this._handler),this._onResize&&window.removeEventListener("resize",this._onResize)
};
