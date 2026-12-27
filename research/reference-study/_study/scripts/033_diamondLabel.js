var DiamondLabel=pc.createScript("diamondLabel");

DiamondLabel.attributes.add("cameraEntity", {
  type:"entity",title:"Camera Entity (for projection)"
}),DiamondLabel.attributes.add("targetEntity", {
  type:"entity",title:"Target (defaults to this entity)",description:"Object the label anchors to. Leave empty to use the entity this script is on."
}),DiamondLabel.attributes.add("side", {
  type:"string",default:"right",enum:[ {
    "Right of object":"right"
  }, {
    "Left of object":"left"
  }],title:"Side"
}),DiamondLabel.attributes.add("gap", {
  type:"number",default:90,min:0,max:600,title:"Gap (px)",description:"Sideways distance from the object centre to the text (set it to clear the object)."
}),DiamondLabel.attributes.add("offsetX", {
  type:"number",default:0,title:"Offset X (px)"
}),DiamondLabel.attributes.add("offsetY", {
  type:"number",default:0,title:"Offset Y (px)"
}),DiamondLabel.attributes.add("color", {
  type:"rgb",default:[1,1,1],title:"Title Colour"
}),DiamondLabel.attributes.add("responsiveDistance", {
  type:"boolean",default:!0,title:"Responsive Distance",description:"Scale Gap / Offset X / Offset Y with viewport height so the label keeps the same distance relative to the (height-scaled) object on any aspect ratio."
}),DiamondLabel.attributes.add("referenceHeight", {
  type:"number",default:1080,min:200,max:4320,title:"Reference Height (px)",description:"The viewport height your Gap / Offset values were tuned at. At this height the values are used as-is; shorter viewports scale them down, taller scale them up. Set it to the height of the window where the spacing already looks right."
}),DiamondLabel.attributes.add("parallax", {
  type:"vec2",default:[40,40],title:"Cursor Parallax (px)",description:"How far the text drifts with the cursor (X, Y). Negative values invert. 0,0 = off."
}),DiamondLabel.attributes.add("parallaxSmoothing", {
  type:"number",default:.06,min:.001,max:1,title:"Parallax Smoothing",description:"Inertia of the drift (lower = floatier)."
}),DiamondLabel.attributes.add("titleText", {
  type:"string",default:"PRIMARY NODE 02",title:"Title text"
}),DiamondLabel.attributes.add("titleSize", {
  type:"number",default:64,min:8,title:"Title · Size (px)"
}),DiamondLabel.attributes.add("titleWeight", {
  type:"number",default:700,title:"Title · Weight",description:"General Sans ships 400 / 500 / 600 / 700. 700 = bold (the design)."
}),DiamondLabel.attributes.add("titleLineHeight", {
  type:"number",default:1.05,min:.5,precision:3,title:"Title · Line Height (×)",description:"Vertical spacing between title lines, as a multiple of Title Size (1.0 = tight, larger = more air)."
}),DiamondLabel.attributes.add("titleGap", {
  type:"number",default:30,min:0,title:"Title → Body gap (px)"
}),DiamondLabel.attributes.add("titleIndent", {
  type:"number",default:60,min:0,title:"Title · Line 2+ Indent (px)",description:"Left indent for the 2nd (and any later) title line. 0 = all lines flush-left. Use \\n in Title text to make the second line."
}),DiamondLabel.attributes.add("bodyText", {
  type:"string",default:"REGIONAL COMPUTE NEXUS\nSTATUS — ACTIVE\nLATENCY — 12ms\nUPLINK — STABLE",title:"Body text (use \\n for each line)"
}),DiamondLabel.attributes.add("bodyOffsetX", {
  type:"number",default:0,title:"Body · X Offset (px)",description:"Horizontal shift of the body block relative to the title (+ = right). The body is NOT aligned under the title by default — use this to place it."
}),DiamondLabel.attributes.add("bodyOffsetY", {
  type:"number",default:0,title:"Body · Y Offset (px)",description:"Extra vertical gap between the title and the body (+ = further down), on top of the base Title → Body gap."
}),DiamondLabel.attributes.add("bodyFontSize", {
  type:"number",default:14,min:1,title:"Body · Font Size (px)"
}),DiamondLabel.attributes.add("bodyWeight", {
  type:"number",default:400,title:"Body · Weight (400 / 700)"
}),DiamondLabel.attributes.add("bodyUppercase", {
  type:"boolean",default:!1,title:"Body · Uppercase"
}),DiamondLabel.attributes.add("bodyLineHeight", {
  type:"number",default:1.7,title:"Body · Line Height (×)"
}),DiamondLabel.attributes.add("bodyLetterSpacing", {
  type:"number",default:.02,precision:3,title:"Body · Letter Spacing (em)"
}),DiamondLabel.attributes.add("bodyColor", {
  type:"rgb",default:[.769,.78,.78],title:"Body · Colour (#C4C7C7)"
}),DiamondLabel.attributes.add("bodyMaxWidth", {
  type:"number",default:0,min:0,title:"Body · Width (px)",description:"Column WIDTH of the body paragraph (0 = auto, sizes to the text). Set a width and write the body as a flowing paragraph (no \\n) so it wraps to fit; raise it to make the block wider. Use the Mobile value below to narrow it on phones."
}),DiamondLabel.attributes.add("showIcon", {
  type:"boolean",default:!0,title:"Body · Show Icon"
}),DiamondLabel.attributes.add("iconSvg", {
  type:"string",default:"",title:"Body · Icon SVG (blank = built-in cross)",description:'Use stroke/fill="currentColor" so Icon Colour tints it.'
}),DiamondLabel.attributes.add("iconColor", {
  type:"rgb",default:[1,1,1],title:"Body · Icon Colour"
}),DiamondLabel.attributes.add("iconSize", {
  type:"number",default:14,title:"Body · Icon Size (px)"
}),DiamondLabel.attributes.add("iconGap", {
  type:"number",default:10,title:"Body · Icon → Text Gap (px)"
}),DiamondLabel.attributes.add("animate", {
  type:"boolean",default:!0,title:"Scramble Reveal",description:"Title and body decode/scramble in when progress enters the reveal band. Off = they appear instantly."
}),DiamondLabel.attributes.add("scrambleSpeed", {
  type:"number",default:.4,min:.05,max:1,precision:2,title:"Scramble Speed",description:"How fast the text resolves (lower = slower). TextScramble units per 1/60s, time-based."
}),DiamondLabel.attributes.add("scrambleTriggerProgress", {
  type:"number",default:.1,min:0,max:1,title:"Reveal Trigger (progress)",description:"Lower edge of the visible band. Set it a bit BEFORE the camera arrives at the object (its keyframe t) so the reveal finishes as it comes into view. Title scramble + body typewriter fire whenever progress ENTERS the band [this, Fade end] from either direction — so they replay when scrolling back up in reverse too. Outside the band the text is blank."
}),DiamondLabel.attributes.add("fadeStartProgress", {
  type:"number",default:.14,title:"Fade start (progress)",description:"Fully visible up to here — set to where the diamond begins shrinking."
}),DiamondLabel.attributes.add("fadeEndProgress", {
  type:"number",default:.2,title:"Fade end (progress)",description:"Fully faded by here."
}),DiamondLabel.attributes.add("mobileBreakpoint", {
  type:"number",default:768,min:0,title:"Mobile · Breakpoint (px)",description:"Viewport width at/below which every Mobile value below is used."
}),DiamondLabel.attributes.add("titleSizeMobile", {
  type:"number",default:30,min:8,title:"Mobile · Title Size (px)"
}),DiamondLabel.attributes.add("titleGapMobile", {
  type:"number",default:16,min:0,title:"Mobile · Title → Body gap (px)"
}),DiamondLabel.attributes.add("titleIndentMobile", {
  type:"number",default:0,min:0,title:"Mobile · Title Line 2+ Indent (px)",description:"Left indent for continuation title lines on mobile — 0 aligns both lines flush-left on narrow screens."
}),DiamondLabel.attributes.add("bodyFontSizeMobile", {
  type:"number",default:11,min:1,title:"Mobile · Body Font Size (px)"
}),DiamondLabel.attributes.add("bodyMaxWidthMobile", {
  type:"number",default:0,min:0,title:"Mobile · Body Width (px)",description:"Column width of the body paragraph on mobile (replaces Body Width at/below the breakpoint). 0 = auto."
}),DiamondLabel.attributes.add("iconSizeMobile", {
  type:"number",default:11,min:1,title:"Mobile · Body Icon Size (px)"
}),DiamondLabel.attributes.add("gapMobile", {
  type:"number",default:40,min:0,max:600,title:"Mobile · Gap (px)",description:"Sideways distance from the object centre to the text on mobile."
}),DiamondLabel.attributes.add("offsetXMobile", {
  type:"number",default:0,title:"Mobile · Offset X (px)"
}),DiamondLabel.attributes.add("offsetYMobile", {
  type:"number",default:0,title:"Mobile · Offset Y (px)"
}),DiamondLabel.attributes.add("bodyOffsetXMobile", {
  type:"number",default:0,title:"Mobile · Body X Offset (px)"
}),DiamondLabel.attributes.add("bodyOffsetYMobile", {
  type:"number",default:0,title:"Mobile · Body Y Offset (px)"
}),DiamondLabel.attributes.add("mobileLeftPin", {
  type:"boolean",default:!0,title:"Mobile · Left-Pin (like textDataCenter)",description:"On mobile only: pin the block to a fixed LEFT margin and left-align title + body instead of anchoring to the diamond, so its X is consistent across phone sizes. Vertical still follows the diamond (nudge with Mobile Offset Y). Desktop unaffected."
}),DiamondLabel.attributes.add("mobileLeftMargin", {
  type:"number",default:24,min:0,title:"Mobile · Left Margin (px)",description:"Distance from the LEFT screen edge when Mobile Left-Pin is on. Set it equal to textDataCenter's Mobile Margin X so the two line up exactly. (Mobile Offset X is ignored in this mode.)"
}),DiamondLabel.STYLE_ID="diamond-label-style",DiamondLabel.CSS=['@import url("/_ext/fonts.googleapis.com/css2__826bf396.css");','@import url("/_ext/api.fontshare.com/v2/css__d6764829.css");',".dlabel { position: fixed; left: 0; top: 0; pointer-events: none; user-select: none;","          white-space: nowrap; z-index: 100; will-change: left, top; }",".dlabel .dud { opacity: 0.55; }"].join("\n"),DiamondLabel.DEFAULT_ICON='<svg width="100%" height="100%" viewBox="0 0 21 21" fill="none" xmlns="http://www.w3.org/2000/svg"><line x1="10.5" y1="0" x2="10.5" y2="21" stroke="currentColor"/><line x1="0" y1="10.5" x2="21" y2="10.5" stroke="currentColor"/></svg>',DiamondLabel.REBUILD_ATTRS= {
  side:1,color:1,titleText:1,titleSize:1,titleWeight:1,titleGap:1,titleIndent:1,titleLineHeight:1,bodyText:1,bodyOffsetX:1,bodyOffsetY:1,bodyFontSize:1,bodyWeight:1,bodyUppercase:1,bodyLineHeight:1,bodyLetterSpacing:1,bodyColor:1,bodyMaxWidth:1,bodyMaxWidthMobile:1,showIcon:1,iconSvg:1,iconColor:1,iconSize:1,iconGap:1,animate:1,scrambleSpeed:1,mobileBreakpoint:1,titleSizeMobile:1,titleGapMobile:1,titleIndentMobile:1,bodyFontSizeMobile:1,iconSizeMobile:1,bodyOffsetXMobile:1,bodyOffsetYMobile:1,mobileLeftPin:1
},DiamondLabel.prototype.initialize=function() {
  this.target=this.targetEntity||this.entity,this._screen=new pc.Vec3,this._anchor=new pc.Vec3,this._opacity=1,this._armed=!0,this._scrSfxOn=!1,this._lastProgress=0,this._pmTarget=new pc.Vec2,this._pmSmooth=new pc.Vec2,this._onMove=function(e) {
    this._pmTarget.set(e.clientX/window.innerWidth*2-1,e.clientY/window.innerHeight*2-1)
  }
  .bind(this),window.addEventListener("mousemove",this._onMove),this._injectCss(),this._buildElement(),this._progressHandler=this._onProgress.bind(this),EventBus.on("scroll:progress",this._progressHandler),this._onProgress(0),this._wasMobile=this._mob(),this._onResize=function() {
    var e=this._mob();
    e!==this._wasMobile&&(this._wasMobile=e,this._rebuild())
  }
  .bind(this),window.addEventListener("resize",this._onResize),this.on("attr",this._onAttr,this),this.on("enable",(function() {
    this._el&&(this._el.style.display=""),this._armed=!0,this._clearText(),this._onProgress(this._lastProgress)
  }),this),this.on("disable",(function() {
    this._el&&(this._el.style.display="none"),this._armed=!0
  }),this)
},DiamondLabel.prototype._injectCss=function() {
  if(!document.getElementById(DiamondLabel.STYLE_ID)) {
    var e=document.createElement("style");
    e.id=DiamondLabel.STYLE_ID,e.appendChild(document.createTextNode(DiamondLabel.CSS)),document.head.appendChild(e)
  }
},DiamondLabel.prototype._rgb=function(e) {
  return"rgb("+Math.round(255*e.r)+","+Math.round(255*e.g)+","+Math.round(255*e.b)+")"
},DiamondLabel.prototype._coarse=function() {
  return void 0===this._mqCoarse&&(this._mqCoarse=window.matchMedia?window.matchMedia("(pointer: coarse)"):null),!(!this._mqCoarse||!this._mqCoarse.matches)
},DiamondLabel.prototype._mob=function() {
  return this._coarse()||window.innerWidth<=this.mobileBreakpoint
},DiamondLabel.prototype._noCursor=function() {
  return this._mob()
},DiamondLabel.prototype._buildElement=function() {
  var e=this._mob(),t=e?this.titleSizeMobile:this.titleSize,i=e?this.titleGapMobile:this.titleGap,a=e?this.titleIndentMobile:this.titleIndent,o=e?this.bodyFontSizeMobile:this.bodyFontSize,s=e?this.bodyOffsetXMobile:this.bodyOffsetX,n=e?this.bodyOffsetYMobile:this.bodyOffsetY,l=e?this.iconSizeMobile:this.iconSize,r=e?this.bodyMaxWidthMobile:this.bodyMaxWidth,d=document.createElement("div");
  d.className="dlabel",d.style.textAlign="left"===this.side?"right":"left",d.style.transform="left"===this.side?"translate(-100%, -50%)":"translateY(-50%)",e&&this.mobileLeftPin&&(d.style.textAlign="left",d.style.transform="translateY(-50%)");
  var h=document.createElement("div");
  h.style.fontFamily='"General Sans", sans-serif',h.style.fontWeight=String(this.titleWeight),h.style.fontSize=t+"px",h.style.lineHeight=String(this.titleLineHeight),h.style.textTransform="uppercase",h.style.color=this._rgb(this.color),h.style.marginBottom=i+"px",h.style.textAlign="left",this._titleText=String(this.titleText).split("\\n").join("\n"),this._titleLines=this._titleText.split("\n"),this._titleIndent=a,h.style.minHeight=this._titleLines.length*t*this.titleLineHeight+"px",d.appendChild(h),this._titleEl=h,this._titleScramblers=[];
  for(var b=t*this.titleLineHeight,m=0;m<this._titleLines.length;m++) {
    var p=document.createElement("div");
    p.style.minHeight=b+"px",m>0&&this._titleIndent&&(p.style.paddingLeft=this._titleIndent+"px"),h.appendChild(p),this._titleScramblers.push( {
      el:p,scramble:window.TextScramble?new TextScramble(p,this.scrambleSpeed):null,text:this._titleLines[m]
    })
  }
  var c=document.createElement("div");
  c.style.display="flex",c.style.alignItems="flex-start",c.style.fontFamily='"JetBrains Mono", monospace',c.style.transform="translate("+s+"px, "+n+"px)";
  var y=o*this.bodyLineHeight;
  if(this.showIcon) {
    var f=this.iconSvg&&this.iconSvg.trim()?this.iconSvg:DiamondLabel.DEFAULT_ICON,u=document.createElement("div");
    u.style.cssText="flex:0 0 auto;display:flex;align-items:center;justify-content:center;height:"+y+"px;width:"+l+"px;margin-right:"+this.iconGap+"px;color:"+this._rgb(this.iconColor),u.innerHTML='<span style="display:inline-flex;width:'+l+"px;height:"+l+'px">'+f+"</span>",c.appendChild(u)
  }
  var g=document.createElement("div");
  g.style.cssText="text-align:left;font-size:"+o+"px;font-weight:"+this.bodyWeight+";line-height:"+this.bodyLineHeight+";letter-spacing:"+this.bodyLetterSpacing+"em;text-transform:"+(this.bodyUppercase?"uppercase":"none")+";color:"+this._rgb(this.bodyColor)+";white-space:pre-line"+(r>0?";width:"+r+"px":""),c.appendChild(g),d.appendChild(c),this._bodyEl=g,this._bodyText=String(this.bodyText).split("\\n").join("\n");
  var _=this._bodyText.split("\n").length;
  g.style.minHeight=_*o*this.bodyLineHeight+"px",this._bodyScramble=window.TextScramble?new TextScramble(g,this.scrambleSpeed):null,document.body.appendChild(d),this._el=d
},DiamondLabel.prototype._rebuild=function() {
  this._destroyScramblers(),this._el&&this._el.parentNode&&this._el.parentNode.removeChild(this._el),this._el=null,this._titleEl=null,this._bodyEl=null,this._buildElement(),!this.entity.enabled&&this._el&&(this._el.style.display="none"),this._armed=!0,this._clearText(),this._onProgress(this._lastProgress)
},DiamondLabel.prototype._onAttr=function(e) {
  DiamondLabel.REBUILD_ATTRS[e]?this._rebuild():("targetEntity"===e&&(this.target=this.targetEntity||this.entity),this._onProgress(this._lastProgress))
},DiamondLabel.prototype._destroyScramblers=function() {
  if(this._titleScramblers) {
    for(var e=0;e<this._titleScramblers.length;e++)this._titleScramblers[e].scramble&&cancelAnimationFrame(this._titleScramblers[e].scramble.frameRequest);
    this._titleScramblers=null
  }
  this._bodyScramble&&(cancelAnimationFrame(this._bodyScramble.frameRequest),this._bodyScramble=null)
},DiamondLabel.prototype._scrambleIn=function() {
  var e=this.animate&&window.TextScramble;
  if(this._titleScramblers)for(var t=0;t<this._titleScramblers.length;t++) {
    var i=this._titleScramblers[t];
    e&&i.scramble?i.scramble.setText(i.text):i.el&&(i.el.textContent=i.text||" ")
  }
  e&&this._bodyScramble?this._bodyScramble.setText(this._bodyText):this._bodyEl&&(this._bodyEl.textContent=this._bodyText)
},DiamondLabel.prototype._clearText=function() {
  if(this._titleScramblers)for(var e=0;e<this._titleScramblers.length;e++) {
    var t=this._titleScramblers[e].scramble;
    t?(cancelAnimationFrame(t.frameRequest),t.el.innerHTML=""):this._titleScramblers[e].el&&(this._titleScramblers[e].el.textContent="")
  }
  this._bodyScramble?(cancelAnimationFrame(this._bodyScramble.frameRequest),this._bodyScramble.el.innerHTML=""):this._bodyEl&&(this._bodyEl.textContent="")
},DiamondLabel.prototype._onProgress=function(e) {
  this._lastProgress=e;
  var t=this.fadeEndProgress-this.fadeStartProgress,i=t>0?(e-this.fadeStartProgress)/t:e>=this.fadeStartProgress?1:0;
  i=pc.math.clamp(i,0,1),this._opacity=1-i,this._el&&(this._el.style.opacity=this._opacity);
  var a=e>=this.scrambleTriggerProgress&&e<=this.fadeEndProgress;
  a?this._armed&&(this._armed=!1,this._scrambleIn()):this._armed||(this._armed=!0,this._clearText()),a&&!this._scrSfxOn?(this._scrSfxOn=!0,window.__sceneWarmup||EventBus.emit("audio:scramble")):!a&&this._scrSfxOn&&(this._scrSfxOn=!1,window.__sceneWarmup||EventBus.emit("audio:scrambleStop"))
},DiamondLabel.prototype.postUpdate=function(e) {
  if(this._el&&this.cameraEntity&&this.cameraEntity.camera) {
    var t=1-Math.pow(1-this.parallaxSmoothing,60*e);
    if(this._pmSmooth.lerp(this._pmSmooth,this._pmTarget,t),this._opacity<=.001)this._el.style.display="none";
    else if(this._computeAnchor(this._anchor),this.cameraEntity.camera.worldToScreen(this._anchor,this._screen),this._screen.z<0)this._el.style.display="none";
    else {
      this._el.style.display="";
      var i,a,o=this.app.graphicsDevice.canvas.getBoundingClientRect(),s="left"===this.side?-1:1,n=this._mob(),l=n?this.gapMobile:this.gap,r=n?this.offsetXMobile:this.offsetX,d=n?this.offsetYMobile:this.offsetY,h=this.responsiveDistance&&this.referenceHeight>0?o.height/this.referenceHeight:1,b=this._noCursor()?0:1;
      n&&this.mobileLeftPin?(i=this.mobileLeftMargin,a=o.top+this._screen.y+d*h):(i=o.left+this._screen.x+s*l*h+r*h+b*this._pmSmooth.x*this.parallax.x,a=o.top+this._screen.y+d*h+b*this._pmSmooth.y*this.parallax.y),this._el.style.left=i+"px",this._el.style.top=a+"px"
    }
  }
},DiamondLabel.prototype._computeAnchor=function(e) {
  return e.copy(this.target.getPosition()),e
},DiamondLabel.prototype.destroy=function() {
  this._progressHandler&&EventBus.off("scroll:progress",this._progressHandler),this._onMove&&window.removeEventListener("mousemove",this._onMove),this._onResize&&window.removeEventListener("resize",this._onResize),this._destroyScramblers(),this._el&&this._el.parentNode&&this._el.parentNode.removeChild(this._el),this._el=null
};
