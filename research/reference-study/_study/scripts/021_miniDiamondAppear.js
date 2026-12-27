var MiniDiamondAppear=pc.createScript("miniDiamondAppear");

MiniDiamondAppear.attributes.add("targetScale", {
  type:"vec3",default:[1,1,1],title:"Target Scale (when fully visible)"
}),MiniDiamondAppear.attributes.add("startProgress", {
  type:"number",default:.21,title:"Progress when appearance starts"
}),MiniDiamondAppear.attributes.add("endProgress", {
  type:"number",default:.22,title:"Progress when fully visible"
}),MiniDiamondAppear.attributes.add("hideOnScroll", {
  type:"boolean",default:!1,title:"Hide On Scroll (scale back out)",description:"Scale the diamond (and its label) back to 0 across the Hide window, so it disappears before the camera leaves the scene instead of drifting into the next one."
}),MiniDiamondAppear.attributes.add("hideStartProgress", {
  type:"number",default:.26,min:0,max:1,precision:4,title:"Hide Start (progress)",description:"Progress at which the diamond STARTS scaling back out. Only used when Hide On Scroll is on."
}),MiniDiamondAppear.attributes.add("hideEndProgress", {
  type:"number",default:.28,min:0,max:1,precision:4,title:"Hide End (progress)",description:"Progress at which the diamond is fully gone. Keep it ≤ the scene end (0.28) so it clears before the swap."
}),MiniDiamondAppear.attributes.add("labelText", {
  type:"string",default:"",title:"Label Text",description:"Text shown to the right of the mini diamond. Leave empty for no label."
}),MiniDiamondAppear.attributes.add("cameraEntity", {
  type:"entity",title:"Camera Entity (for label projection)",description:"Camera used to project the diamond to screen so the label sticks to it."
}),MiniDiamondAppear.attributes.add("labelMargin", {
  type:"number",default:24,min:0,max:400,title:"Label Margin (px)",description:"Gap between the mini diamond and the text."
}),MiniDiamondAppear.attributes.add("labelColor", {
  type:"rgb",default:[1,1,1],title:"Label Colour"
}),MiniDiamondAppear.attributes.add("labelFontSize", {
  type:"number",default:14,min:6,max:96,title:"Label Font Size (px)"
}),MiniDiamondAppear.attributes.add("labelUppercase", {
  type:"boolean",default:!0,title:"Label Uppercase"
}),MiniDiamondAppear.attributes.add("labelScrambleSpeed", {
  type:"number",default:.4,min:.05,max:1,title:"Label Scramble Speed",description:"How fast the text resolves (lower = slower)."
}),MiniDiamondAppear.STYLE_ID="mini-diamond-label-style",MiniDiamondAppear.CSS=['@import url("/_ext/fonts.googleapis.com/css2__7173a11b.css");',".mdlabel { position: fixed; left: 0; top: 0; z-index: 100; pointer-events: none;",'           user-select: none; white-space: nowrap; font-family: "JetBrains Mono", monospace;',"           font-weight: 400; line-height: 1.4; letter-spacing: 0.04em;","           transform: translateY(-50%); will-change: left, top; }",".mdlabel .dud { opacity: 0.55; }"].join("\n"),MiniDiamondAppear.prototype.initialize=function() {
  this._tmpScale=new pc.Vec3,this._zero=new pc.Vec3(0,0,0),this._lastProgress=0,this._visible=!1,this._armed=!0,this.labelText&&this._buildLabel(),this._handler=this._onProgress.bind(this),EventBus.on("scroll:progress",this._handler),this._onProgress(0),this.on("destroy",this._destroy,this)
},MiniDiamondAppear.prototype._rgb=function(e) {
  return"rgb("+Math.round(255*e.r)+","+Math.round(255*e.g)+","+Math.round(255*e.b)+")"
},MiniDiamondAppear.prototype._buildLabel=function() {
  if(!document.getElementById(MiniDiamondAppear.STYLE_ID)) {
    var e=document.createElement("style");
    e.id=MiniDiamondAppear.STYLE_ID,e.appendChild(document.createTextNode(MiniDiamondAppear.CSS)),document.head.appendChild(e)
  }
  var t=document.createElement("div");
  t.className="mdlabel",t.style.opacity="0",t.style.color=this._rgb(this.labelColor),t.style.fontSize=this.labelFontSize+"px",t.style.textTransform=this.labelUppercase?"uppercase":"none",document.body.appendChild(t),this._el=t,this._scramble=new TextScramble(t,this.labelScrambleSpeed)
},MiniDiamondAppear.prototype._onProgress=function(e) {
  this._lastProgress=e;
  var t=this.endProgress-this.startProgress,i=t>0?(e-this.startProgress)/t:e>=this.startProgress?1:0;
  if(i=pc.math.clamp(i,0,1),this.hideOnScroll) {
    var a=this.hideEndProgress-this.hideStartProgress,s=a>0?(e-this.hideStartProgress)/a:e>=this.hideStartProgress?1:0;
    i*=1-pc.math.clamp(s,0,1)
  }
  if(this._tmpScale.lerp(this._zero,this.targetScale,i),this.entity.setLocalScale(this._tmpScale),this._el) {
    this._el.style.opacity=i;
    var r=e>=this.startProgress;
    r&&this._armed?(this._armed=!1,this._scramble.setText(this.labelText)):r||this._armed||(this._armed=!0,cancelAnimationFrame(this._scramble.frameRequest),this._el.innerHTML="")
  }
},MiniDiamondAppear.prototype.postUpdate=function() {
  if(this._el) {
    var e=this.cameraEntity&&this.cameraEntity.camera;
    if(e&&"0"!==this._el.style.opacity)if(this._screen||(this._screen=new pc.Vec3),e.worldToScreen(this.entity.getPosition(),this._screen),this._screen.z<0)this._el.style.display="none";
    else {
      this._el.style.display="";
      var t=this.app.graphicsDevice.canvas.getBoundingClientRect();
      this._el.style.left=t.left+this._screen.x+this.labelMargin+"px",this._el.style.top=t.top+this._screen.y+"px"
    }
  }
},MiniDiamondAppear.prototype._destroy=function() {
  EventBus.off("scroll:progress",this._handler),this._scramble&&cancelAnimationFrame(this._scramble.frameRequest),this._el&&this._el.parentNode&&this._el.parentNode.removeChild(this._el),this._el=null
};
