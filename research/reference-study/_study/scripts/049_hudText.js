var HudText=pc.createScript("hudText");

HudText.attributes.add("text", {
  type:"string",default:"Inference routing\nSynchronization\nAutonomous scaling\nEdge coordination",title:"Text (use \\n for each list line)"
}),HudText.attributes.add("showIcon", {
  type:"boolean",default:!0,title:"Show Icon (first line)"
}),HudText.attributes.add("iconSvg", {
  type:"string",default:"",title:"Icon SVG (paste single-line SVG; blank = built-in cross)",description:'Use fill/stroke="currentColor" in the SVG so Icon Colour tints it.'
}),HudText.attributes.add("iconColor", {
  type:"rgb",default:[1,1,1],title:"Icon Colour"
}),HudText.attributes.add("iconSize", {
  type:"number",default:14,title:"Icon Size (px)"
}),HudText.attributes.add("iconGap", {
  type:"number",default:10,title:"Icon → Text Gap (px)"
}),HudText.attributes.add("screenX", {
  type:"number",default:.5,min:0,max:1,precision:3,title:"Screen X (0 = left, 1 = right)"
}),HudText.attributes.add("screenY", {
  type:"number",default:.6,min:0,max:1,precision:3,title:"Screen Y (0 = top, 1 = bottom)"
}),HudText.attributes.add("offsetX", {
  type:"number",default:0,title:"Offset X (px; + = right)"
}),HudText.attributes.add("offsetY", {
  type:"number",default:0,title:"Offset Y (px; + = down)"
}),HudText.attributes.add("align", {
  type:"string",default:"left",enum:[ {
    Left:"left"
  }, {
    Center:"center"
  }, {
    Right:"right"
  }],title:"Text Align (also which edge the anchor pins)"
}),HudText.attributes.add("maxWidth", {
  type:"number",default:460,min:80,max:1200,title:"Max Width (px)"
}),HudText.attributes.add("contentWidth", {
  type:"number",default:1400,min:0,max:5e3,title:"Content Container Width (px)",description:"Centred content column that Screen X is measured within. On wide / ultra-wide monitors Screen X maps across this column (centred in the viewport) instead of the whole screen, so the block keeps its designed position and doesn't drift outward. 0 = map across the full viewport (old behaviour). Horizontal only; Screen Y is untouched."
}),HudText.attributes.add("mobileBreakpoint", {
  type:"number",default:768,min:0,title:"Mobile · Breakpoint (px)",description:"Viewport width at/below which the mobile Screen Y below is used."
}),HudText.attributes.add("screenXMobile", {
  type:"number",default:.5,min:0,max:1,precision:3,title:"Mobile · Screen X",description:"0.5 = centred horizontally on the screen."
}),HudText.attributes.add("screenYMobile", {
  type:"number",default:.5,min:0,max:1,precision:3,title:"Mobile · Screen Y",description:"0.5 = centred vertically on the screen."
}),HudText.attributes.add("tableMode", {
  type:"boolean",default:!1,title:"Table Mode (align the separator into a column)",description:"Splits each line on the separator and pads the labels (monospace) so the separators line up. Forces left align + no-wrap."
}),HudText.attributes.add("tableSeparator", {
  type:"string",default:":",title:"Table Separator (the char to align on)"
}),HudText.attributes.add("fontSize", {
  type:"number",default:14,title:"Font Size (px)"
}),HudText.attributes.add("fontSizeMobile", {
  type:"number",default:12,min:1,title:"Mobile · Font Size (px)",description:"Font size at/below the mobile breakpoint (replaces Font Size)."
}),HudText.attributes.add("fontWeight", {
  type:"number",default:400,title:"Font Weight (400 / 700)"
}),HudText.attributes.add("uppercase", {
  type:"boolean",default:!1,title:"Uppercase"
}),HudText.attributes.add("lineHeight", {
  type:"number",default:1.7,title:"Line Height (×)"
}),HudText.attributes.add("letterSpacing", {
  type:"number",default:.02,title:"Letter Spacing (em)"
}),HudText.attributes.add("color", {
  type:"rgb",default:[.769,.78,.78],title:"Colour (#C4C7C7)"
}),HudText.attributes.add("startProgress", {
  type:"number",default:.44,min:0,max:1,precision:4,title:"Fade in by"
}),HudText.attributes.add("endProgress", {
  type:"number",default:.5,min:0,max:1,precision:4,title:"Fade out after"
}),HudText.attributes.add("fade", {
  type:"number",default:.015,min:1e-4,precision:4,title:"Fade length (progress units)"
}),HudText.attributes.add("appearSfxEvent", {
  type:"string",default:"",title:"Appear SFX event",description:'EventBus event emitted once when this block reveals (e.g. audio:textRack / audio:textChip). AudioManager maps it to its own one-shot slot and also fades that slot out fast on the companion "<event>Stop" emitted when the block fades out. Blank = none.'
}),HudText.attributes.add("animate", {
  type:"boolean",default:!0,title:"Typewriter Reveal"
}),HudText.attributes.add("typeSpeed", {
  type:"number",default:26,min:1,title:"Typing Speed (chars/sec)"
}),HudText.attributes.add("cursorChar", {
  type:"string",default:"_",title:"Cursor Character"
}),HudText.attributes.add("blinkHz", {
  type:"number",default:2,min:0,precision:2,title:"Cursor Blinks/sec"
}),HudText.attributes.add("linePause", {
  type:"number",default:.3,min:0,precision:3,title:"Pause at Line Break (sec)"
}),HudText.FONT_LINK_ID="jetbrains-mono-font",HudText.DEFAULT_ICON='<svg width="100%" height="100%" viewBox="0 0 21 21" fill="none" xmlns="http://www.w3.org/2000/svg"><line x1="10.5" y1="0" x2="10.5" y2="21" stroke="currentColor"/><line x1="0" y1="10.5" x2="21" y2="10.5" stroke="currentColor"/></svg>',HudText.prototype.initialize=function() {
  this._ensureFontLink(),this._build(),this._p=0,this._armed=!0,this._sfxArmed=!0,this._sfxOn=!1,this._handler=function(t) {
    this._p=t,this._apply(t),this._armCheck(t),this._sfxCheck(t)
  }
  .bind(this),EventBus.on("scroll:progress",this._handler),this.on("attr",this._build,this),this.on("enable",(function() {
    this._apply(this._p)
  }),this),this.on("disable",(function() {
    this._el&&(this._el.style.opacity="0")
  }),this),this.on("destroy",this._destroy,this),this._onResize=function() {
    if(this._el) {
      var t=window.innerWidth<=this.mobileBreakpoint;
      t===this._wasMobile?(this._el.style.left=this._leftCss(t?this.screenXMobile:this.screenX),this._el.style.top=100*(t?this.screenYMobile:this.screenY)+"%"):this._build()
    }
  }
  .bind(this),window.addEventListener("resize",this._onResize),this._apply(0)
},HudText.prototype._ensureFontLink=function() {
  if(!document.getElementById(HudText.FONT_LINK_ID)) {
    var t=document.createElement("link");
    t.id=HudText.FONT_LINK_ID,t.rel="stylesheet",t.href="/_ext/fonts.googleapis.com/css2__7173a11b.css",document.head.appendChild(t)
  }
},HudText.prototype._rgb=function(t) {
  return"rgb("+Math.round(255*t.r)+","+Math.round(255*t.g)+","+Math.round(255*t.b)+")"
},HudText.prototype._leftCss=function(t) {
  return this.contentWidth>0&&window.innerWidth>this.contentWidth?(window.innerWidth-this.contentWidth)/2+t*this.contentWidth+"px":100*t+"%"
},HudText.prototype._build=function() {
  this._el||(this._el=document.createElement("div"),document.body.appendChild(this._el));
  var t=this._el,e=t.style;
  e.position="fixed",e.zIndex="100",e.pointerEvents="none",e.userSelect="none",e.fontFamily='"JetBrains Mono", monospace',e.margin="0",e.transition="opacity 0.18s linear";
  var i=window.innerWidth<=this.mobileBreakpoint,s=i?this.screenXMobile:this.screenX,n=i?this.screenYMobile:this.screenY,r=i?this.fontSizeMobile:this.fontSize;
  this._wasMobile=i,e.left=this._leftCss(s),e.top=100*n+"%";
  var a="center"===this.align?"-50%":"right"===this.align?"-100%":"0px";
  e.transform="translate(calc("+a+" + "+this.offsetX+"px), "+this.offsetY+"px)",e.display="flex",e.alignItems="flex-start";
  var o=r*this.lineHeight,d="";
  if(this.showIcon) {
    var l=this.iconSvg&&this.iconSvg.trim()?this.iconSvg:HudText.DEFAULT_ICON;
    d+='<div style="flex:0 0 auto;display:flex;align-items:center;justify-content:center;height:'+o+"px;width:"+this.iconSize+"px;margin-right:"+this.iconGap+"px;color:"+this._rgb(this.iconColor)+'"><span style="display:inline-flex;width:'+this.iconSize+"px;height:"+this.iconSize+'px">'+l+"</span></div>"
  }
  var h=this.tableMode?"left":this.align,u=this.tableMode?"pre":"pre-line";
  d+='<div style="'+("text-align:"+h+";max-width:"+this.maxWidth+"px;font-size:"+r+"px;font-weight:"+this.fontWeight+";line-height:"+this.lineHeight+";letter-spacing:"+this.letterSpacing+"em;text-transform:"+(this.uppercase?"uppercase":"none")+";color:"+this._rgb(this.color)+";white-space:"+u)+'"></div>',t.innerHTML=d,this._body=t.lastChild;
  var p=String(this.text).split("\\n").join("\n");
  this._fullText=this.tableMode?this._tableFormat(p):p,this._tw&&(this._tw.destroy(),this._tw=null),this.animate?(this._tw=new TypeWriter(this._body, {
    charsPerSecond:this.typeSpeed,cursor:this.cursorChar,blinkHz:this.blinkHz,linePause:this.linePause
  }),this._armed=!0):this._body.textContent=this._fullText,this._apply(this._p),this._armCheck(this._p)
},HudText.prototype._armCheck=function(t) {
  if(this.animate&&this._tw) {
    var e=t>=this.startProgress-this.fade;
    e&&this._armed?(this._tw.play(this._fullText),this._armed=!1):e||this._armed||(this._tw.reset(),this._armed=!0)
  }
},HudText.prototype._sfxCheck=function(t) {
  if(this.appearSfxEvent) {
    var e=t>=this.startProgress-this.fade;
    this._sfxArmed&&e?(this._sfxArmed=!1,this._sfxOn=!0,window.__sceneWarmup||EventBus.emit(this.appearSfxEvent)):!this._sfxArmed&&t<this.startProgress-this.fade-.005&&(this._sfxArmed=!0),this._sfxOn&&(t>this.endProgress||t<this.startProgress-this.fade)&&(this._sfxOn=!1,window.__sceneWarmup||EventBus.emit(this.appearSfxEvent+"Stop"))
  }
},HudText.prototype._tableFormat=function(t) {
  var e,i=(this.tableSeparator||":").charAt(0),s=t.split("\n"),n=[],r=0;
  for(e=0;e<s.length;e++) {
    var a=s[e].indexOf(i);
    if(-1!==a) {
      var o=s[e].slice(0,a).trim(),d=s[e].slice(a+1).trim();
      n.push( {
        label:o,value:d
      }),o.length>r&&(r=o.length)
    }
    else n.push(null)
  }
  var l=[];
  for(e=0;e<s.length;e++) {
    var h=n[e];
    if(h) {
      for(var u=h.label;u.length<r;)u+=" ";
      l.push(u+" "+i+" "+h.value)
    }
    else l.push(s[e])
  }
  return l.join("\n")
},HudText.prototype._apply=function(t) {
  if(this._el) {
    var e,i=this.fade;
    e=t<this.startProgress-i||t>this.endProgress+i?0:t<this.startProgress?(t-(this.startProgress-i))/i:t<=this.endProgress?1:1-(t-this.endProgress)/i,this._el.style.opacity=pc.math.clamp(e,0,1)
  }
},HudText.prototype._destroy=function() {
  this._handler&&EventBus.off("scroll:progress",this._handler),this._onResize&&window.removeEventListener("resize",this._onResize),this._tw&&(this._tw.destroy(),this._tw=null),this._el&&this._el.parentNode&&this._el.parentNode.removeChild(this._el),this._el=null
};
