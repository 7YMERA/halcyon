var TextDataCenter=pc.createScript("textdatacenter");

TextDataCenter.attributes.add("titleText", {
  type:"string",default:"Regional Orchestration",title:"Title (use \\n for line breaks)"
}),TextDataCenter.attributes.add("bodyText", {
  type:"string",default:"Distributed infrastructure nodes dynamically coordinating inference, synchronization, and autonomous computational routing across connected operational territories.",title:"Body (use \\n for line breaks)"
}),TextDataCenter.attributes.add("corner", {
  type:"string",default:"bottom-left",enum:[ {
    "Bottom Left":"bottom-left"
  }, {
    "Bottom Right":"bottom-right"
  }, {
    "Top Left":"top-left"
  }, {
    "Top Right":"top-right"
  }],title:"Corner"
}),TextDataCenter.attributes.add("marginX", {
  type:"number",default:85,min:0,max:400,title:"Margin X — left/right (px)",description:"Horizontal distance from the content-container edge (or the screen edge when Content Width is 0)."
}),TextDataCenter.attributes.add("marginY", {
  type:"number",default:85,min:0,max:400,title:"Margin Y — top/bottom (px)",description:"Vertical distance from the top/bottom screen edge."
}),TextDataCenter.attributes.add("contentWidth", {
  type:"number",default:1400,min:0,max:5e3,title:"Content Container Width (px)",description:"Centred content column the corner pin aligns to. On wide / ultra-wide monitors the horizontal Margin is measured from this container's edge instead of the raw screen edge, so the text isn't flung to the far corner. 0 = pin straight to the viewport edge (old behaviour). Only affects horizontal placement."
}),TextDataCenter.attributes.add("maxWidth", {
  type:"number",default:420,min:120,max:900,title:"Body Max Width (px)",description:"Wrapping width of the body paragraph."
}),TextDataCenter.attributes.add("titleGap", {
  type:"number",default:14,min:0,max:80,title:"Title → Body Gap (px)",description:"Vertical space between the title and the body."
}),TextDataCenter.attributes.add("mobileBreakpoint", {
  type:"number",default:768,min:0,title:"Mobile · Breakpoint (px)"
}),TextDataCenter.attributes.add("marginXMobile", {
  type:"number",default:24,min:0,max:400,title:"Mobile · Margin X — left/right (px)"
}),TextDataCenter.attributes.add("marginYMobile", {
  type:"number",default:24,min:0,max:400,title:"Mobile · Margin Y — top/bottom (px)"
}),TextDataCenter.attributes.add("maxWidthMobile", {
  type:"number",default:280,min:80,title:"Mobile · Body Max Width (px)"
}),TextDataCenter.attributes.add("titleFontSizeMobile", {
  type:"number",default:13,min:1,title:"Mobile · Title Font Size (px)"
}),TextDataCenter.attributes.add("bodyFontSizeMobile", {
  type:"number",default:12,min:1,title:"Mobile · Body Font Size (px)"
}),TextDataCenter.attributes.add("titleColor", {
  type:"rgb",default:[1,1,1],title:"Title Colour"
}),TextDataCenter.attributes.add("titleFontSize", {
  type:"number",default:16,title:"Title Font Size (px)"
}),TextDataCenter.attributes.add("titleFontWeight", {
  type:"number",default:700,title:"Title Font Weight (400 / 700)"
}),TextDataCenter.attributes.add("titleUppercase", {
  type:"boolean",default:!0,title:"Title Uppercase"
}),TextDataCenter.attributes.add("titleLineHeight", {
  type:"number",default:1.4,title:"Title Line Height (×)"
}),TextDataCenter.attributes.add("titleLetterSpacing", {
  type:"number",default:.04,title:"Title Letter Spacing (em)"
}),TextDataCenter.attributes.add("bodyColor", {
  type:"rgb",default:[.769,.78,.78],title:"Body Colour (#C4C7C7)"
}),TextDataCenter.attributes.add("bodyFontSize", {
  type:"number",default:14,title:"Body Font Size (px)"
}),TextDataCenter.attributes.add("bodyFontWeight", {
  type:"number",default:400,title:"Body Font Weight (400 / 700)"
}),TextDataCenter.attributes.add("bodyUppercase", {
  type:"boolean",default:!1,title:"Body Uppercase"
}),TextDataCenter.attributes.add("bodyLineHeight", {
  type:"number",default:1.6,title:"Body Line Height (×)"
}),TextDataCenter.attributes.add("bodyLetterSpacing", {
  type:"number",default:.02,title:"Body Letter Spacing (em)"
}),TextDataCenter.attributes.add("showIcon", {
  type:"boolean",default:!0,title:"Body · Cross Icon",description:"Draw a thin plus/cross to the left of the body, its left edge aligned with the title."
}),TextDataCenter.attributes.add("iconSvg", {
  type:"string",default:"",title:"Body · Icon SVG (blank = built-in cross)",description:'Use stroke/fill="currentColor" so Icon Colour tints it.'
}),TextDataCenter.attributes.add("iconColor", {
  type:"rgb",default:[1,1,1],title:"Body · Icon Colour"
}),TextDataCenter.attributes.add("iconSize", {
  type:"number",default:12,min:1,title:"Body · Icon Size (px)"
}),TextDataCenter.attributes.add("iconGap", {
  type:"number",default:10,min:0,title:"Body · Icon → Text Gap (px)"
}),TextDataCenter.attributes.add("triggerProgress", {
  type:"number",default:.21,min:0,max:1,precision:4,title:"Reveal At (progress)",description:"Scroll progress at which the text types in. Below it the block blanks and re-arms so it replays on the way down again."
}),TextDataCenter.attributes.add("endProgress", {
  type:"number",default:.5,min:0,max:1,precision:4,title:"Fade Out After (progress)",description:"Scroll progress past which the block fades out. Stays fully visible between Reveal At and here."
}),TextDataCenter.attributes.add("fadeIn", {
  type:"number",default:0,min:0,precision:4,title:"Fade In Length (progress units)",description:"How long the opacity fade-IN takes, in scroll-progress units. 0 = no fade; the block snaps on at Reveal At and the typewriter does the reveal."
}),TextDataCenter.attributes.add("fadeOut", {
  type:"number",default:.015,min:0,precision:4,title:"Fade Out Length (progress units)",description:"How long the opacity fade-OUT takes past Fade Out After, in scroll-progress units. 0 = snap off."
}),TextDataCenter.attributes.add("sequential", {
  type:"boolean",default:!0,title:"Type Title then Body",description:"ON: the body starts typing once the title finishes. OFF: both type at once."
}),TextDataCenter.attributes.add("typeSpeed", {
  type:"number",default:26,min:1,title:"Typing Speed (chars/sec)"
}),TextDataCenter.attributes.add("cursorChar", {
  type:"string",default:"_",title:"Cursor Character"
}),TextDataCenter.attributes.add("blinkHz", {
  type:"number",default:2,min:0,precision:2,title:"Cursor Blinks/sec"
}),TextDataCenter.attributes.add("linePause", {
  type:"number",default:.3,min:0,precision:3,title:"Pause at Line Break (sec)"
}),TextDataCenter.FONT_LINK_ID="jetbrains-mono-font",TextDataCenter.GS_FONT_LINK_ID="general-sans-fontshare",TextDataCenter.TITLE_FONT='"General Sans", sans-serif',TextDataCenter.DEFAULT_ICON='<svg width="100%" height="100%" viewBox="0 0 21 21" fill="none" xmlns="http://www.w3.org/2000/svg"><line x1="10.5" y1="0" x2="10.5" y2="21" stroke="currentColor"/><line x1="0" y1="10.5" x2="21" y2="10.5" stroke="currentColor"/></svg>',TextDataCenter.prototype.initialize=function() {
  this._armed=!0,this._lastProgress=0,this._timer=null,this._sfxArmed=!0,this._sfxOn=!1,this._ensureFontLink(),this._buildElement(),this._progressHandler=this._onProgress.bind(this),EventBus.on("scroll:progress",this._progressHandler),this._onProgress(0),this._onResize=this._applyResponsive.bind(this),window.addEventListener("resize",this._onResize),this.on("enable",(function() {
    this._armed=!0,this._clearText(),this._onProgress(this._lastProgress)
  }),this),this.on("disable",(function() {
    this._el&&(this._el.style.opacity="0"),this._armed=!0,this._clearText()
  }),this),this.on("attr",this._onAttr,this),this.on("destroy",this._destroy,this)
},TextDataCenter.prototype._onAttr=function(t) {
  ! {
    marginX:1,marginY:1,marginXMobile:1,marginYMobile:1,maxWidth:1,maxWidthMobile:1,titleFontSizeMobile:1,bodyFontSizeMobile:1,mobileBreakpoint:1,contentWidth:1
  }
  [t]?! {
    triggerProgress:1,endProgress:1,fadeIn:1,fadeOut:1
  }
  [t]?this._rebuildElement():this._onProgress(this._lastProgress):this._applyResponsive()
},TextDataCenter.prototype._rebuildElement=function() {
  this._timer&&(clearTimeout(this._timer),this._timer=null),this._titleTw&&(this._titleTw.destroy(),this._titleTw=null),this._bodyTw&&(this._bodyTw.destroy(),this._bodyTw=null),this._el&&this._el.parentNode&&this._el.parentNode.removeChild(this._el),this._el=null,this._titleEl=null,this._bodyEl=null,this._iconWrap=null,this._armed=!0,this._buildElement(),this._onProgress(this._lastProgress)
},TextDataCenter.prototype._ensureFontLink=function() {
  if(!document.getElementById(TextDataCenter.FONT_LINK_ID)) {
    var t=document.createElement("link");
    t.id=TextDataCenter.FONT_LINK_ID,t.rel="stylesheet",t.href="/_ext/fonts.googleapis.com/css2__7173a11b.css",document.head.appendChild(t)
  }
  if(!document.getElementById(TextDataCenter.GS_FONT_LINK_ID)) {
    var e=document.createElement("link");
    e.id=TextDataCenter.GS_FONT_LINK_ID,e.rel="stylesheet",e.href="/_ext/api.fontshare.com/v2/css__d6764829.css",document.head.appendChild(e)
  }
},TextDataCenter.prototype._rgb=function(t) {
  return"rgb("+Math.round(255*t.r)+","+Math.round(255*t.g)+","+Math.round(255*t.b)+")"
},TextDataCenter.prototype._nl=function(t) {
  return String(t).split("\\n").join("\n")
},TextDataCenter.prototype._applyType=function(t,e,i,r,n,s,a) {
  var o=t.style;
  o.fontSize=e+"px",o.fontWeight=i,o.lineHeight=n,o.letterSpacing=s+"em",o.textTransform=r?"uppercase":"none",o.color=this._rgb(a),o.margin="0",o.whiteSpace="pre-line"
},TextDataCenter.prototype._applyResponsive=function() {
  if(this._el) {
    var t=window.innerWidth<=this.mobileBreakpoint,e=t?this.marginXMobile:this.marginX,i=(t?this.marginYMobile:this.marginY)+"px",r=e+(this.contentWidth>0?Math.max(0,(window.innerWidth-this.contentWidth)/2):0)+"px",n=this._el.style;
    if(n.left=n.right=n.top=n.bottom="",n.textAlign="left","bottom-left"===this.corner&&(n.left=r,n.bottom=i),"bottom-right"===this.corner&&(n.right=r,n.bottom=i,n.textAlign="right"),"top-left"===this.corner&&(n.left=r,n.top=i),"top-right"===this.corner&&(n.right=r,n.top=i,n.textAlign="right"),this._titleEl&&(this._titleEl.style.fontSize=(t?this.titleFontSizeMobile:this.titleFontSize)+"px"),this._bodyEl&&(this._bodyEl.style.fontSize=(t?this.bodyFontSizeMobile:this.bodyFontSize)+"px",this._bodyEl.style.maxWidth=(t?this.maxWidthMobile:this.maxWidth)+"px"),this._iconWrap) {
      var s=t?this.bodyFontSizeMobile:this.bodyFontSize;
      this._iconWrap.style.height=s*this.bodyLineHeight+"px"
    }
  }
},TextDataCenter.prototype._buildElement=function() {
  var t=document.createElement("div");
  t.style.position="fixed",t.style.zIndex="100",t.style.pointerEvents="none",t.style.userSelect="none",t.style.fontFamily='"JetBrains Mono", monospace',t.style.opacity="0",t.style.transition="opacity 0.18s linear";
  var e=document.createElement("div");
  this._applyType(e,this.titleFontSize,this.titleFontWeight,this.titleUppercase,this.titleLineHeight,this.titleLetterSpacing,this.titleColor),e.style.fontFamily=TextDataCenter.TITLE_FONT,e.style.marginBottom=this.titleGap+"px";
  var i=document.createElement("div");
  this._applyType(i,this.bodyFontSize,this.bodyFontWeight,this.bodyUppercase,this.bodyLineHeight,this.bodyLetterSpacing,this.bodyColor);
  var r=i;
  if(this._iconWrap=null,this.showIcon) {
    var n="bottom-right"===this.corner||"top-right"===this.corner,s=document.createElement("div");
    s.style.display="flex",s.style.alignItems="flex-start",s.style.justifyContent=n?"flex-end":"flex-start";
    var a=this.iconSvg&&this.iconSvg.trim()?this.iconSvg:TextDataCenter.DEFAULT_ICON,o=document.createElement("div");
    o.style.cssText="flex:0 0 auto;display:flex;align-items:center;justify-content:center;width:"+this.iconSize+"px;margin-right:"+this.iconGap+"px;color:"+this._rgb(this.iconColor)+";",o.innerHTML='<span style="display:inline-flex;width:'+this.iconSize+"px;height:"+this.iconSize+'px">'+a+"</span>",s.appendChild(o),s.appendChild(i),this._iconWrap=o,r=s
  }
  t.appendChild(e),t.appendChild(r),document.body.appendChild(t),this._el=t,this._titleEl=e,this._bodyEl=i,this._applyResponsive(),this._titleStr=this._nl(this.titleText),this._bodyStr=this._nl(this.bodyText);
  var l=this.cursorChar||"";
  e.textContent=this._titleStr+l,i.textContent=this._bodyStr+l,t.style.minHeight=t.offsetHeight+"px";
  var d= {
    charsPerSecond:this.typeSpeed,cursor:this.cursorChar,blinkHz:this.blinkHz,linePause:this.linePause
  };
  this._titleTw=new TypeWriter(e,d),this._bodyTw=new TypeWriter(i,d),this._el=t
},TextDataCenter.prototype._typeDurationMs=function(t) {
  var e=(t.match(/\n/g)||[]).length;
  return 1e3*(t.length/this.typeSpeed+e*this.linePause)
},TextDataCenter.prototype._typeIn=function() {
  this._timer&&(clearTimeout(this._timer),this._timer=null),this._titleTw.play(this._titleStr);
  var t=this;
  this.sequential?(this._bodyTw.reset(),this._timer=setTimeout((function() {
    t._timer=null,t._titleTw.stop(),t._titleTw._cursorEl&&(t._titleTw._cursorEl.style.opacity="0"),t._bodyTw.play(t._bodyStr)
  }),this._typeDurationMs(this._titleStr)+250)):(this._bodyTw.play(this._bodyStr),this._timer=setTimeout((function() {
    t._timer=null,t._titleTw.stop(),t._titleTw._cursorEl&&(t._titleTw._cursorEl.style.opacity="0")
  }),this._typeDurationMs(this._titleStr)+250))
},TextDataCenter.prototype._clearText=function() {
  this._timer&&(clearTimeout(this._timer),this._timer=null),this._titleTw&&this._titleTw.reset(),this._bodyTw&&this._bodyTw.reset()
},TextDataCenter.prototype._onProgress=function(t) {
  this._lastProgress=t,this._el&&(this._applyOpacity(t),this._armCheck(t),this._sfxCheck(t))
},TextDataCenter.prototype._sfxCheck=function(t) {
  var e=t>=this.triggerProgress-this.fadeIn;
  this._sfxArmed&&e?(this._sfxArmed=!1,this._sfxOn=!0,window.__sceneWarmup||EventBus.emit("audio:computeCore")):!this._sfxArmed&&t<this.triggerProgress-this.fadeIn-.005&&(this._sfxArmed=!0),this._sfxOn&&(t>this.endProgress||t<this.triggerProgress-this.fadeIn)&&(this._sfxOn=!1,window.__sceneWarmup||EventBus.emit("audio:computeCoreStop"))
},TextDataCenter.prototype._applyOpacity=function(t) {
  var e,i=this.fadeIn,r=this.fadeOut;
  e=t<this.triggerProgress-i||t>this.endProgress+r?0:t<this.triggerProgress?i>0?(t-(this.triggerProgress-i))/i:1:t<=this.endProgress?1:r>0?1-(t-this.endProgress)/r:0,this._el.style.opacity=pc.math.clamp(e,0,1)
},TextDataCenter.prototype._armCheck=function(t) {
  var e=t>=this.triggerProgress-this.fadeIn;
  e&&this._armed?(this._armed=!1,this._typeIn()):e||this._armed||(this._armed=!0,this._clearText())
},TextDataCenter.prototype._destroy=function() {
  this._timer&&(clearTimeout(this._timer),this._timer=null),this._progressHandler&&EventBus.off("scroll:progress",this._progressHandler),this._onResize&&window.removeEventListener("resize",this._onResize),this._titleTw&&(this._titleTw.destroy(),this._titleTw=null),this._bodyTw&&(this._bodyTw.destroy(),this._bodyTw=null),this._el&&this._el.parentNode&&this._el.parentNode.removeChild(this._el),this._el=null
};
