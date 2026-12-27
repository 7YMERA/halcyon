var SceneText=pc.createScript("sceneText");

SceneText.attributes.add("titleText", {
  type:"string",default:"Regional Orchestration",title:"Title"
}),SceneText.attributes.add("bodyText", {
  type:"string",default:"Distributed infrastructure nodes dynamically coordinating inference, synchronization, and autonomous computational routing across connected operational territories.",title:"Body"
}),SceneText.attributes.add("titleNudgeX", {
  type:"number",default:0,min:-300,max:300,title:"Title Nudge X (px)",description:"Move the title left (−) / right (+) from its SVG spot."
}),SceneText.attributes.add("titleNudgeY", {
  type:"number",default:0,min:-300,max:300,title:"Title Nudge Y (px)",description:"Move the title up (−) / down (+) from its SVG spot."
}),SceneText.attributes.add("bodyNudgeX", {
  type:"number",default:0,min:-300,max:300,title:"Body Nudge X (px)",description:"Move the body left (−) / right (+) from its SVG spot."
}),SceneText.attributes.add("bodyNudgeY", {
  type:"number",default:0,min:-300,max:300,title:"Body Nudge Y (px)",description:"Move the body up (−) / down (+) from its SVG spot."
}),SceneText.attributes.add("titleColor", {
  type:"rgb",default:[1,1,1],title:"Title Colour"
}),SceneText.attributes.add("titleFontSize", {
  type:"number",default:42,title:"Title Font Size (px)"
}),SceneText.attributes.add("titleFontWeight", {
  type:"number",default:700,title:"Title Font Weight (400 / 700)"
}),SceneText.attributes.add("titleUppercase", {
  type:"boolean",default:!1,title:"Title Uppercase"
}),SceneText.attributes.add("titleLineHeight", {
  type:"number",default:1.4,title:"Title Line Height (×)"
}),SceneText.attributes.add("titleLetterSpacing", {
  type:"number",default:.04,title:"Title Letter Spacing (em)"
}),SceneText.attributes.add("bodyColor", {
  type:"rgb",default:[1,1,1],title:"Body Colour"
}),SceneText.attributes.add("bodyFontSize", {
  type:"number",default:14,title:"Body Font Size (px)"
}),SceneText.attributes.add("bodyFontWeight", {
  type:"number",default:700,title:"Body Font Weight (400 / 700)"
}),SceneText.attributes.add("bodyUppercase", {
  type:"boolean",default:!1,title:"Body Uppercase"
}),SceneText.attributes.add("bodyLineHeight", {
  type:"number",default:1.6,title:"Body Line Height (×)"
}),SceneText.attributes.add("bodyLetterSpacing", {
  type:"number",default:.02,title:"Body Letter Spacing (em)"
}),SceneText.attributes.add("bodyWidth", {
  type:"number",default:796,min:120,title:"Body Max Width (px)",description:"Wrapping width of the body paragraph (was fixed at 796)."
}),SceneText.attributes.add("mobileBreakpoint", {
  type:"number",default:768,min:0,title:"Mobile · Breakpoint (px)"
}),SceneText.attributes.add("titleFontSizeMobile", {
  type:"number",default:24,min:1,title:"Mobile · Title Font Size (px)"
}),SceneText.attributes.add("bodyFontSizeMobile", {
  type:"number",default:12,min:1,title:"Mobile · Body Font Size (px)"
}),SceneText.attributes.add("bodyWidthMobile", {
  type:"number",default:300,min:80,title:"Mobile · Body Max Width (px)"
}),SceneText.attributes.add("titleNudgeXMobile", {
  type:"number",default:0,min:-300,max:300,title:"Mobile · Title Nudge X (px)",description:"Replaces Title Nudge X at/below the breakpoint (− = left / + = right)."
}),SceneText.attributes.add("titleNudgeYMobile", {
  type:"number",default:0,min:-300,max:300,title:"Mobile · Title Nudge Y (px)",description:"Replaces Title Nudge Y at/below the breakpoint (− = up / + = down)."
}),SceneText.attributes.add("bodyNudgeXMobile", {
  type:"number",default:0,min:-300,max:300,title:"Mobile · Body Nudge X (px)",description:"Replaces Body Nudge X at/below the breakpoint (− = left / + = right)."
}),SceneText.attributes.add("bodyNudgeYMobile", {
  type:"number",default:0,min:-300,max:300,title:"Mobile · Body Nudge Y (px)",description:"Replaces Body Nudge Y at/below the breakpoint (− = up / + = down)."
}),SceneText.attributes.add("triggerProgress", {
  type:"number",default:.21,min:0,max:1,precision:4,title:"Reveal At (progress)",description:"Scroll progress at which the text scrambles in."
}),SceneText.attributes.add("endProgress", {
  type:"number",default:.27,min:0,max:1,precision:4,title:"Fade Out After (progress)"
}),SceneText.attributes.add("fade", {
  type:"number",default:.015,min:1e-4,precision:4,title:"Fade Length (progress units)"
}),SceneText.attributes.add("scrambleSpeed", {
  type:"number",default:.4,min:.05,max:1,title:"Scramble Speed",description:"How fast the text resolves (lower = slower)."
}),SceneText.attributes.add("cameraEntity", {
  type:"entity",title:"Camera Entity",description:"Camera used to track the map. Without it, the text stays fixed to the viewport."
}),SceneText.attributes.add("trackTarget", {
  type:"entity",title:"Track Target (the map)",description:"Entity the text sticks to (the map). It follows the map's on-screen movement, so it scrolls away WITH the scene. Defaults to this entity."
}),SceneText.FRAME= {
  titleDX:53,titleDY:-55,bodyW:796,bodyInsetR:55,bodyDY:15
},SceneText.STYLE_ID="scene-text-style",SceneText.CSS=['@import url("/_ext/fonts.googleapis.com/css2__826bf396.css");','@import url("/_ext/api.fontshare.com/v2/css__d6764829.css");',".sctext { position: fixed; z-index: 100; pointer-events: none; user-select: none;",'          font-family: "JetBrains Mono", monospace; }','.sctext .sc-title { margin: 0; font-family: "General Sans", sans-serif; }',".sctext .sc-body  { margin: 0; }",".sctext .dud { opacity: 0.55; }"].join("\n"),SceneText.prototype.initialize=function() {
  this._armed=!0,this._scrSfxOn=!1,this._lastProgress=0,this._opacity=0,this._screen=new pc.Vec3,this._refX=0,this._refY=0,this._refSet=!1,this._els=[],this._rect=null,this._injectCss(),this._buildFrame(),this._progressHandler=this._onProgress.bind(this),EventBus.on("scroll:progress",this._progressHandler),this._onHudLayout=function(e) {
    this._rect=e,this._layoutFrame()
  }
  .bind(this),EventBus.on("maphud:layout",this._onHudLayout),this._onResize=function() {
    this._layoutFrame()
  }
  .bind(this),window.addEventListener("resize",this._onResize),this._onHudTrack=function(e) {
    this._setTransform(e)
  }
  .bind(this),EventBus.on("maphud:track",this._onHudTrack),this._placedThisFrame=!1,this._onPostRender=this._place.bind(this),this.app.scene.on("postrender",this._onPostRender),this._layoutFrame(),this._onProgress(0),this.on("attr",(function(e) {
    -1!==e.indexOf("Nudge")?this._layoutFrame():"triggerProgress"===e||"endProgress"===e||"fade"===e?this._onProgress(this._lastProgress):"cameraEntity"===e||"trackTarget"===e||this._rebuild()
  }),this),this.on("enable",(function() {
    this._armed=!0,this._clearText(),this._layoutFrame(),this._onProgress(this._lastProgress)
  }),this),this.on("disable",(function() {
    this._opacity=0;for(var e=0;e<this._els.length;e++)this._els[e].style.opacity="0";this._armed=!0,this._clearText()
  }),this),this.on("destroy",this._destroy,this)
},SceneText.prototype._injectCss=function() {
  if(!document.getElementById(SceneText.STYLE_ID)) {
    var e=document.createElement("style");
    e.id=SceneText.STYLE_ID,e.appendChild(document.createTextNode(SceneText.CSS)),document.head.appendChild(e)
  }
},SceneText.prototype._rgb=function(e) {
  return"rgb("+Math.round(255*e.r)+","+Math.round(255*e.g)+","+Math.round(255*e.b)+")"
},SceneText.prototype._decodeNewlines=function(e) {
  return(e||"").replace(/\\n/g,"\n")
},SceneText.prototype._mob=function() {
  return window.innerWidth<=this.mobileBreakpoint
},SceneText.prototype._effBodyWidth=function() {
  return this._mob()?this.bodyWidthMobile:this.bodyWidth
},SceneText.prototype._applyResponsive=function() {
  if(this._titleEl) {
    var e=this._mob();
    this._titleEl.style.fontSize=(e?this.titleFontSizeMobile:this.titleFontSize)+"px",this._bodyEl.style.fontSize=(e?this.bodyFontSizeMobile:this.bodyFontSize)+"px",this._bodyEl.style.width=this._effBodyWidth()+"px"
  }
},SceneText.prototype._applyType=function(e,t,i,s,n,r,o) {
  var a=e.style;
  a.fontSize=t+"px",a.fontWeight=i,a.lineHeight=n,a.letterSpacing=r+"em",a.textTransform=s?"uppercase":"none",a.color=this._rgb(o)
},SceneText.prototype._makeContainer=function() {
  var e=document.createElement("div");
  return e.className="sctext",e.style.opacity="0",e.style.transition="opacity 0.18s linear",e
},SceneText.prototype._buildFrame=function() {
  var e=this._makeContainer(),t=document.createElement("div");
  t.className="sc-title",t.style.whiteSpace="nowrap",this._applyType(t,this.titleFontSize,this.titleFontWeight,this.titleUppercase,this.titleLineHeight,this.titleLetterSpacing,this.titleColor),e.appendChild(t);
  var i=this._makeContainer(),s=document.createElement("div");
  s.className="sc-body",this._applyType(s,this.bodyFontSize,this.bodyFontWeight,this.bodyUppercase,this.bodyLineHeight,this.bodyLetterSpacing,this.bodyColor),s.style.textAlign="right",s.style.whiteSpace="pre-line",i.appendChild(s),document.body.appendChild(e),document.body.appendChild(i),this._titleC=e,this._bodyC=i,this._titleEl=t,this._bodyEl=s,this._applyResponsive(),this._scramblers=[ {
    scramble:new TextScramble(t,this.scrambleSpeed),text:this.titleText
  }, {
    scramble:new TextScramble(s,this.scrambleSpeed),text:this._decodeNewlines(this.bodyText)
  }],this._els=[e,i]
},SceneText.prototype._currentRect=function() {
  if("undefined"!=typeof MapHud&&MapHud.rect)return MapHud.rect;
  if(this._rect)return this._rect;
  var e=window.innerWidth,t=window.innerHeight,i=pc.math.clamp(e-390,700,1480),s=pc.math.clamp(t-674,360,700),n=(e-i)/2,r=(t-s)/2;
  return {
    L:n,R:n+i,T:r,B:r+s,W:i,H:s,vw:e,vh:t
  }
},SceneText.prototype._layoutFrame=function() {
  if(this._titleC) {
    this._lvw=window.innerWidth,this._lvh=window.innerHeight,this._applyResponsive();
    var e=this._rect=this._currentRect(),t=SceneText.FRAME,i=this._effBodyWidth(),s=this._mob(),n=s?this.titleNudgeXMobile:this.titleNudgeX,r=s?this.titleNudgeYMobile:this.titleNudgeY,o=s?this.bodyNudgeXMobile:this.bodyNudgeX,a=s?this.bodyNudgeYMobile:this.bodyNudgeY;
    this._titleC.style.left=e.L+t.titleDX+n+"px",this._titleC.style.top=e.T+t.titleDY+r+"px",this._bodyC.style.left=e.R-i-t.bodyInsetR+o+"px",this._bodyC.style.top=e.B+t.bodyDY+a+"px"
  }
},SceneText.prototype._rebuild=function() {
  for(var e=0;e<this._els.length;e++)this._els[e]&&this._els[e].parentNode&&this._els[e].parentNode.removeChild(this._els[e]);
  this._els=[],this._armed=!0,this._refSet=!1,this._buildFrame(),this._layoutFrame(),this._onProgress(this._lastProgress)
},SceneText.prototype._scrambleIn=function() {
  this._scramblers.forEach((function(e) {
    e.scramble.setText(e.text)
  }))
},SceneText.prototype._clearText=function() {
  this._scramblers&&this._scramblers.forEach((function(e) {
    cancelAnimationFrame(e.scramble.frameRequest),e.scramble.el.innerHTML=""
  }))
},SceneText.prototype._onProgress=function(e) {
  this._lastProgress=e,this._els.length&&(this._applyOpacity(e),this._armCheck(e))
},SceneText.prototype._applyOpacity=function(e) {
  var t,i=this.fade;
  t=e<this.triggerProgress-i||e>this.endProgress+i?0:e<this.triggerProgress?(e-(this.triggerProgress-i))/i:e<=this.endProgress?1:1-(e-this.endProgress)/i,t=pc.math.clamp(t,0,1),this._opacity=t;
  for(var s=0;s<this._els.length;s++)this._els[s].style.opacity=t
},SceneText.prototype._armCheck=function(e) {
  var t=this.fade,i=e>=this.triggerProgress-t&&e<=this.endProgress+t;
  i&&this._armed?(this._armed=!1,this._scrambleIn()):i||this._armed||(this._armed=!0,this._clearText()),i&&!this._scrSfxOn?(this._scrSfxOn=!0,window.__sceneWarmup||EventBus.emit("audio:scramble")):!i&&this._scrSfxOn&&(this._scrSfxOn=!1,window.__sceneWarmup||EventBus.emit("audio:scrambleStop"))
},SceneText.prototype.postUpdate=function() {
  this._els.length&&(window.innerWidth===this._lvw&&window.innerHeight===this._lvh||this._layoutFrame(),this._placedThisFrame=!1)
},SceneText.prototype._place=function() {
  if(this._els.length&&!this._placedThisFrame&&(this._placedThisFrame=!0,"undefined"==typeof MapHud||!MapHud.rect))if(this._opacity) {
    var e=this.cameraEntity&&this.cameraEntity.camera,t=this.trackTarget||this.entity;
    if(e&&t) {
      if(e.worldToScreen(t.getPosition(),this._screen),!this._refSet) {
        if(!(this._lastProgress>=this.triggerProgress&&this._lastProgress<=this.endProgress))return void this._setTransform("translate(0px,0px)");
        this._refX=this._screen.x,this._refY=this._screen.y,this._refSet=!0
      }
      var i=this._screen.x-this._refX,s=this._screen.y-this._refY;
      this._setTransform("translate("+i+"px,"+s+"px)")
    }
  }
  else this._refSet=!1
},SceneText.prototype._setTransform=function(e) {
  for(var t=0;t<this._els.length;t++)this._els[t].style.transform=e
},SceneText.prototype._destroy=function() {
  this._progressHandler&&EventBus.off("scroll:progress",this._progressHandler),this._onHudLayout&&EventBus.off("maphud:layout",this._onHudLayout),this._onHudTrack&&EventBus.off("maphud:track",this._onHudTrack),this._onResize&&window.removeEventListener("resize",this._onResize),this._onPostRender&&this.app&&this.app.scene&&this.app.scene.off("postrender",this._onPostRender);
  for(var e=0;e<this._els.length;e++)this._els[e]&&this._els[e].parentNode&&this._els[e].parentNode.removeChild(this._els[e]);
  this._els=[],this._titleC=this._bodyC=null
};
