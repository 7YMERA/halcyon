var SatelliteLabel=pc.createScript("satelliteLabel");

SatelliteLabel.SIDE_ENUM=[ {
  "Right of object":"right"
}, {
  "Left of object":"left"
}, {
  "Above object":"above"
}, {
  "Below object":"below"
}],SatelliteLabel.attributes.add("cameraEntity", {
  type:"entity",title:"Camera Entity (for projection)"
}),SatelliteLabel.attributes.add("target1", {
  type:"entity",title:"1 · Target (AI Chip)",description:"Object label 1 anchors to (the chip)."
}),SatelliteLabel.attributes.add("title1", {
  type:"string",default:"AI CHIP",title:"1 · Title (extra bold 20)"
}),SatelliteLabel.attributes.add("subtitle1", {
  type:"string",default:"Autonomous Inference Core",title:"1 · Subtitle (regular 16)"
}),SatelliteLabel.attributes.add("win1Start", {
  type:"number",default:.03,min:0,max:1,title:"1 · Window start (progress)"
}),SatelliteLabel.attributes.add("win1End", {
  type:"number",default:.07,min:0,max:1,title:"1 · Window end (progress)"
}),SatelliteLabel.attributes.add("side1", {
  type:"string",default:"right",enum:SatelliteLabel.SIDE_ENUM,title:"1 · Side",description:"Where label 1 sits vs its object. Left/Right → ring beside the text; Above/Below → ring stacked over/under centred text."
}),SatelliteLabel.attributes.add("gap1", {
  type:"number",default:90,min:0,max:600,title:"1 · Gap (px)"
}),SatelliteLabel.attributes.add("offsetX1", {
  type:"number",default:0,title:"1 · Offset X (px)"
}),SatelliteLabel.attributes.add("offsetY1", {
  type:"number",default:0,title:"1 · Offset Y (px)"
}),SatelliteLabel.attributes.add("mobileBreakpoint", {
  type:"number",default:768,min:0,title:"Mobile · Breakpoint (px)",description:"Viewport width at/below which the Mobile values below are used."
}),SatelliteLabel.attributes.add("side1Mobile", {
  type:"string",default:"below",enum:SatelliteLabel.SIDE_ENUM,title:"1 · Mobile · Side",description:"Replaces Side at/below the breakpoint (e.g. Below object on phones)."
}),SatelliteLabel.attributes.add("offsetX1Mobile", {
  type:"number",default:0,title:"1 · Mobile · Offset X (px)",description:"Replaces Offset X at/below the breakpoint."
}),SatelliteLabel.attributes.add("offsetY1Mobile", {
  type:"number",default:0,title:"1 · Mobile · Offset Y (px)",description:"Replaces Offset Y at/below the breakpoint."
}),SatelliteLabel.attributes.add("fadeWidth", {
  type:"number",default:.015,min:0,max:.5,title:"Fade width (progress)",description:"Progress width of the fade-in and fade-out on each window edge. Keep windows + fades non-overlapping so only one label shows at a time."
}),SatelliteLabel.attributes.add("scrambleSpeed", {
  type:"number",default:.3,min:.05,max:1,title:"Scramble Speed",description:"How fast the text scrambles in when it appears. Lower = slower (1 = original speed)."
}),SatelliteLabel.attributes.add("titleUppercase", {
  type:"boolean",default:!1,title:"Title · Uppercase"
}),SatelliteLabel.attributes.add("titleWeight", {
  type:"number",default:800,title:"Title · Font Weight",description:"JetBrains Mono ships 400 / 700 / 800. Other values fall back to the nearest available weight."
}),SatelliteLabel.attributes.add("titleSize", {
  type:"number",default:20,min:1,title:"Title · Size (px)"
}),SatelliteLabel.attributes.add("titleColor", {
  type:"rgb",default:[1,1,1],title:"Title · Colour"
}),SatelliteLabel.attributes.add("titleLetterSpacing", {
  type:"number",default:.04,precision:3,title:"Title · Letter Spacing (em)"
}),SatelliteLabel.attributes.add("bodyUppercase", {
  type:"boolean",default:!1,title:"Body · Uppercase"
}),SatelliteLabel.attributes.add("bodyWeight", {
  type:"number",default:400,title:"Body · Font Weight",description:"JetBrains Mono ships 400 / 700 / 800."
}),SatelliteLabel.attributes.add("bodySize", {
  type:"number",default:16,min:1,title:"Body · Size (px)"
}),SatelliteLabel.attributes.add("bodyColor", {
  type:"rgb",default:[.769,.78,.78],title:"Body · Colour"
}),SatelliteLabel.attributes.add("bodyLetterSpacing", {
  type:"number",default:.04,precision:3,title:"Body · Letter Spacing (em)"
}),SatelliteLabel.attributes.add("showCircle", {
  type:"boolean",default:!0,title:"Circle · Show"
}),SatelliteLabel.attributes.add("circleSize", {
  type:"number",default:9,min:1,title:"Circle · Diameter (px)",description:"Resting diameter of the ring."
}),SatelliteLabel.attributes.add("circleHoverSize", {
  type:"number",default:16,min:1,title:"Circle · Hover Diameter (px)",description:"Diameter the ring expands to on hover."
}),SatelliteLabel.attributes.add("circleThickness", {
  type:"number",default:2,min:.5,precision:1,title:"Circle · Line Thickness (px)"
}),SatelliteLabel.attributes.add("circleGap", {
  type:"number",default:14,min:0,title:"Circle · Gap to Text (px)",description:"Base spacing between the ring and the text. Honoured even at full hover size (the ring expands within its own reserved footprint, never into this gap)."
}),SatelliteLabel.attributes.add("circleGapMobile", {
  type:"number",default:14,min:0,title:"Circle · Mobile · Gap to Text (px)",description:"Replaces Circle Gap to Text at/below the Mobile Breakpoint (useful when the label sits below the object on phones)."
}),SatelliteLabel.attributes.add("circleOffset", {
  type:"number",default:0,min:0,title:"Circle · Extra Offset (px)",description:"Extra margin pushed between the ring and the text, on top of Gap to Text. Raise this if a large ring still sits too close to the label."
}),SatelliteLabel.attributes.add("parallax", {
  type:"vec2",default:[40,40],title:"Cursor Parallax (px)",description:"How far the text drifts with the cursor (X, Y). Negative values invert. 0,0 = off."
}),SatelliteLabel.attributes.add("parallaxSmoothing", {
  type:"number",default:.06,min:.001,max:1,title:"Parallax Smoothing",description:"Inertia of the drift (lower = floatier)."
}),SatelliteLabel.STYLE_ID="satellite-label-style",SatelliteLabel.CSS=['@import url("/_ext/fonts.googleapis.com/css2__826bf396.css");',".slabel { position: fixed; left: 0; top: 0; display: flex; align-items: center;","          gap: calc(var(--r-gap, 14px) + var(--r-off, 0px)); width: max-content;","          pointer-events: auto; user-select: none; white-space: nowrap; z-index: 100;",'          font-family: "JetBrains Mono", monospace; will-change: left, top; }',".slabel.sl-left  { flex-direction: row-reverse; }",".slabel.sl-above { flex-direction: column; }",".slabel.sl-below { flex-direction: column-reverse; }",".slabel.sl-above .sl-textcol, .slabel.sl-below .sl-textcol { text-align: center; }",".slabel .sl-ring-wrap { position: relative; flex: none;","          width: max(var(--r-base, 9px), var(--r-hover, 16px));","          height: max(var(--r-base, 9px), var(--r-hover, 16px)); }",".slabel .sl-ring { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);","          width: var(--r-base, 9px); height: var(--r-base, 9px); border-radius: 50%;","          border: var(--r-th, 2px) solid rgba(255,255,255,0.5); box-sizing: border-box;","          transition: width 0.4s cubic-bezier(0.22,0.61,0.36,1),","                      height 0.4s cubic-bezier(0.22,0.61,0.36,1), border-color 0.4s ease; }",".slabel:hover .sl-ring { width: var(--r-hover, 16px); height: var(--r-hover, 16px);","          border-color: rgba(255,255,255,1); }",".slabel .sl-textcol { text-align: left; opacity: 0.5; transition: opacity 0.4s ease; }",".slabel.sl-left .sl-textcol { text-align: right; }",".slabel:hover .sl-textcol { opacity: 1; }",".slabel .sl-title { font-weight: 800; font-size: 20px; line-height: 1.4; letter-spacing: 0.04em; color: #FFFFFF; }",".slabel .sl-sub   { font-weight: 400; font-size: 16px; line-height: 1.4; letter-spacing: 0.04em; color: #C4C7C7; }",".slabel .dud { opacity: 0.55; }"].join("\n"),SatelliteLabel.prototype.initialize=function() {
  this._screen=new pc.Vec3,this._anchor=new pc.Vec3,this._lastProgress=0,this._pmTarget=new pc.Vec2,this._pmSmooth=new pc.Vec2,this._onMove=function(e) {
    this._pmTarget.set(e.clientX/window.innerWidth*2-1,e.clientY/window.innerHeight*2-1)
  }
  .bind(this),window.addEventListener("mousemove",this._onMove),this._wasMobile=this._isMobile(),this._onResize=function() {
    var e=this._isMobile();
    if(e!==this._wasMobile) {
      this._wasMobile=e;
      var t=this;
      (this._labels||[]).forEach((function(e) {
        t._applyEffectiveSide(e),t._applyCircleVars(e)
      }))
    }
  }
  .bind(this),window.addEventListener("resize",this._onResize),this._injectCss(),this._labels=[this._buildLabel( {
    target:this.target1,title:this.title1,sub:this.subtitle1,winStart:this.win1Start,winEnd:this.win1End,gap:this.gap1,offsetX:this.offsetX1,offsetY:this.offsetY1,side:this.side1,sideMobile:this.side1Mobile,offsetXMobile:this.offsetX1Mobile,offsetYMobile:this.offsetY1Mobile
  })],this._progressHandler=this._onProgress.bind(this),EventBus.on("scroll:progress",this._progressHandler),this._onProgress(0),this.on("attr",this._applyStyles,this),this._sceneOn=!0,this._placedThisFrame=!1,this._onPostRender=this._placeLabels.bind(this),this.app.scene.on("postrender",this._onPostRender),this.on("enable",(function() {
    this._sceneOn=!0,this._labels.forEach((function(e) {
      e.el&&(e.el.style.display=""),e.armed=!0
    }),this),this._clearAll(),this._onProgress(this._lastProgress)
  }),this),this.on("disable",(function() {
    this._sceneOn=!1,this._labels.forEach((function(e) {
      e.el&&(e.el.style.display="none"),e.armed=!0
    })),window.EventBus&&EventBus.emit("audio:satelliteAichipStop")
  }),this)
},SatelliteLabel.prototype._injectCss=function() {
  if(!document.getElementById(SatelliteLabel.STYLE_ID)) {
    var e=document.createElement("style");
    e.id=SatelliteLabel.STYLE_ID,e.appendChild(document.createTextNode(SatelliteLabel.CSS)),document.head.appendChild(e)
  }
},SatelliteLabel.prototype._rgb=function(e) {
  return"rgb("+Math.round(255*e.r)+","+Math.round(255*e.g)+","+Math.round(255*e.b)+")"
},SatelliteLabel.prototype._styleEl=function(e,t,i,l,a,s) {
  e&&(e.style.fontSize=Math.max(1,t)+"px",e.style.fontWeight=i,e.style.color=this._rgb(l),e.style.textTransform=a?"uppercase":"none",e.style.letterSpacing=s+"em")
},SatelliteLabel.prototype._applyStyles=function() {
  var e=this;
  (this._labels||[]).forEach((function(t) {
    e._styleEl(t.titleEl,e.titleSize,e.titleWeight,e.titleColor,e.titleUppercase,e.titleLetterSpacing),e._styleEl(t.subEl,e.bodySize,e.bodyWeight,e.bodyColor,e.bodyUppercase,e.bodyLetterSpacing),e._applyCircleVars(t),t.sideDesktop=e.side1,t.sideMobile=e.side1Mobile,t.gap=e.gap1,t.offsetX=e.offsetX1,t.offsetY=e.offsetY1,t.offsetXMobile=e.offsetX1Mobile,t.offsetYMobile=e.offsetY1Mobile,e._applyEffectiveSide(t)
  }))
},SatelliteLabel.prototype._buildLabel=function(e) {
  var t=document.createElement("div");
  t.className="slabel";
  var i= {
    el:t,target:e.target,scramblers:[],winStart:e.winStart,winEnd:e.winEnd,gap:e.gap,offsetX:e.offsetX,offsetY:e.offsetY,sideDesktop:e.side,sideMobile:e.sideMobile||e.side,offsetXMobile:e.offsetXMobile||0,offsetYMobile:e.offsetYMobile||0,side:e.side,armed:!0,opacity:0
  };
  this._applyEffectiveSide(i);
  var l=this;
  function reg(e,t) {
    e.textContent="",i.scramblers.push( {
      scramble:new TextScramble(e,l.scrambleSpeed),text:t
    })
  }
  var a=document.createElement("div");
  a.className="sl-ring-wrap";
  var s=document.createElement("div");
  s.className="sl-ring",a.appendChild(s),i.ringWrap=a;
  var o=document.createElement("div");
  o.className="sl-textcol";
  var r=document.createElement("div");
  r.className="sl-title",reg(r,e.title);
  var n=document.createElement("div");
  return n.className="sl-sub",reg(n,e.sub),i.titleEl=r,i.subEl=n,this._styleEl(r,this.titleSize,this.titleWeight,this.titleColor,this.titleUppercase,this.titleLetterSpacing),this._styleEl(n,this.bodySize,this.bodyWeight,this.bodyColor,this.bodyUppercase,this.bodyLetterSpacing),o.appendChild(r),o.appendChild(n),t.appendChild(a),t.appendChild(o),document.body.appendChild(t),t.addEventListener("mouseenter",(function() {
    window.EventBus&&EventBus.emit("audio:satelliteAichip")
  })),t.addEventListener("mouseleave",(function() {
    window.EventBus&&EventBus.emit("audio:satelliteAichipStop")
  })),this._applyCircleVars(i),i
},SatelliteLabel.SIDE_TRANSFORM= {
  right:"translate(0, -50%)",left:"translate(-100%, -50%)",above:"translate(-50%, -100%)",below:"translate(-50%, 0)"
},SatelliteLabel.prototype._applySide=function(e,t) {
  e&&e.el&&(e.side=t,e.el.className="slabel sl-"+t,e.el.style.transform=SatelliteLabel.SIDE_TRANSFORM[t]||SatelliteLabel.SIDE_TRANSFORM.right)
},SatelliteLabel.prototype._isMobile=function() {
  return window.innerWidth<=this.mobileBreakpoint
},SatelliteLabel.prototype._effSide=function(e) {
  return this._isMobile()&&e.sideMobile||e.sideDesktop
},SatelliteLabel.prototype._applyEffectiveSide=function(e) {
  this._applySide(e,this._effSide(e))
},SatelliteLabel.prototype._applyCircleVars=function(e) {
  if(e&&e.el) {
    var t=e.el.style;
    t.setProperty("--r-base",Math.max(1,this.circleSize)+"px"),t.setProperty("--r-hover",Math.max(1,this.circleHoverSize)+"px"),t.setProperty("--r-th",Math.max(.5,this.circleThickness)+"px"),t.setProperty("--r-gap",Math.max(0,this._isMobile()?this.circleGapMobile:this.circleGap)+"px"),t.setProperty("--r-off",Math.max(0,this.circleOffset)+"px"),e.ringWrap&&(e.ringWrap.style.display=this.showCircle?"":"none")
  }
},SatelliteLabel.prototype._scrambleIn=function(e) {
  e.scramblers.forEach((function(e) {
    e.scramble.setText(e.text)
  }))
},SatelliteLabel.prototype._clearText=function(e) {
  e.scramblers.forEach((function(e) {
    cancelAnimationFrame(e.scramble.frameRequest),e.scramble.el.innerHTML=""
  }))
},SatelliteLabel.prototype._clearAll=function() {
  var e=this;
  this._labels.forEach((function(t) {
    e._clearText(t)
  }))
},SatelliteLabel.prototype._windowOpacity=function(e,t,i,l) {
  return l<=0?e>=t&&e<=i?1:0:e<t-l||e>i+l?0:e<t?(e-(t-l))/l:e>i?(i+l-e)/l:1
},SatelliteLabel.prototype._onProgress=function(e) {
  this._lastProgress=e;
  var t=this.fadeWidth,i=this;
  this._labels.forEach((function(l) {
    l.opacity=i._windowOpacity(e,l.winStart,l.winEnd,t),l.el&&(l.el.style.opacity=l.opacity),e>=l.winStart-t&&e<=l.winEnd+t?l.armed&&(l.armed=!1,i._scrambleIn(l)):l.armed||(l.armed=!0,i._clearText(l))
  }))
},SatelliteLabel.prototype.postUpdate=function(e) {
  if(this._placedThisFrame=!1,this.cameraEntity&&this.cameraEntity.camera) {
    var t=1-Math.pow(1-this.parallaxSmoothing,60*e);
    this._pmSmooth.lerp(this._pmSmooth,this._pmTarget,t)
  }
},SatelliteLabel.prototype._placeLabels=function() {
  if(this._sceneOn&&!this._placedThisFrame&&this.cameraEntity&&this.cameraEntity.camera) {
    this._placedThisFrame=!0;
    for(var e=this.app.graphicsDevice.canvas.getBoundingClientRect(),t=this.cameraEntity.getPosition(),i=this.cameraEntity.forward,l=0;l<this._labels.length;l++) {
      var a=this._labels[l];
      if(a.el)if(a.opacity<=.001||!a.target)a.el.style.display="none";
      else if(this._anchor.copy(a.target.getPosition()),(this._anchor.x-t.x)*i.x+(this._anchor.y-t.y)*i.y+(this._anchor.z-t.z)*i.z<=0)a.el.style.display="none";
      else {
        this.cameraEntity.camera.worldToScreen(this._anchor,this._screen),a.el.style.display="";
        var s="left"===a.side?-1:"right"===a.side?1:0,o="above"===a.side?-1:"below"===a.side?1:0,r=this._isMobile(),n=r?a.offsetXMobile:a.offsetX,p=r?a.offsetYMobile:a.offsetY,d=e.left+this._screen.x+s*a.gap+n+this._pmSmooth.x*this.parallax.x,b=e.top+this._screen.y+o*a.gap+p+this._pmSmooth.y*this.parallax.y;
        a.el.style.left=d+"px",a.el.style.top=b+"px"
      }
    }
  }
},SatelliteLabel.prototype.destroy=function() {
  window.EventBus&&EventBus.emit("audio:satelliteAichipStop"),this._progressHandler&&EventBus.off("scroll:progress",this._progressHandler),this._onPostRender&&this.app&&this.app.scene&&this.app.scene.off("postrender",this._onPostRender),this._onMove&&window.removeEventListener("mousemove",this._onMove),this._onResize&&window.removeEventListener("resize",this._onResize),this._labels&&this._labels.forEach((function(e) {
    e.el&&e.el.parentNode&&e.el.parentNode.removeChild(e.el),e.el=null
  }))
};
