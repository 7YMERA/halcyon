var TextCenterFade=pc.createScript("textCenterFade");

TextCenterFade.attributes.add("msg1Text", {
  type:"string",default:"From computational infrastructure\nto real-world execution.",title:"Message 1 (use \\n for line break)"
}),TextCenterFade.attributes.add("msg1Start", {
  type:"number",default:.76,min:0,max:1,precision:4,title:"Message 1 — Start (progress)"
}),TextCenterFade.attributes.add("msg1End", {
  type:"number",default:.8,min:0,max:1,precision:4,title:"Message 1 — End (progress)"
}),TextCenterFade.attributes.add("msg2Text", {
  type:"string",default:"AI systems translating perception, reasoning, and coordination\ninto autonomous action.",title:"Message 2 (use \\n for line break)"
}),TextCenterFade.attributes.add("msg2Start", {
  type:"number",default:.8,min:0,max:1,precision:4,title:"Message 2 — Start (progress)"
}),TextCenterFade.attributes.add("msg2End", {
  type:"number",default:.84,min:0,max:1,precision:4,title:"Message 2 — End (progress)"
}),TextCenterFade.attributes.add("fade", {
  type:"number",default:.008,min:1e-4,precision:4,title:"Fade Length (progress units)",description:"How long the in/out opacity fade takes at each end of a message window, in scroll-progress units."
}),TextCenterFade.attributes.add("marginTop", {
  type:"number",default:150,min:0,max:600,title:"Margin From Top (px)"
}),TextCenterFade.attributes.add("mobileMarginTop", {
  type:"number",default:90,min:0,max:600,title:"Mobile · Margin From Top (px)",description:"Top margin below the mobile breakpoint (replaces Margin From Top)."
}),TextCenterFade.attributes.add("width", {
  type:"number",default:600,min:120,max:1200,title:"Width (px)",description:"Block width on desktop. On narrow screens it shrinks to fit the viewport automatically."
}),TextCenterFade.attributes.add("color", {
  type:"rgb",default:[0,0,0],title:"Text Colour"
}),TextCenterFade.attributes.add("fontSize", {
  type:"number",default:24,min:8,title:"Font Size (px)"
}),TextCenterFade.attributes.add("mobileFontSize", {
  type:"number",default:18,min:8,title:"Mobile Font Size (px)",description:"Font size below the mobile breakpoint."
}),TextCenterFade.attributes.add("mobileBreak", {
  type:"number",default:600,min:320,max:1024,title:"Mobile Breakpoint (px)"
}),TextCenterFade.attributes.add("fontWeight", {
  type:"number",default:700,title:"Font Weight (400 / 700)"
}),TextCenterFade.attributes.add("uppercase", {
  type:"boolean",default:!1,title:"Uppercase"
}),TextCenterFade.attributes.add("lineHeight", {
  type:"number",default:1.4,precision:2,title:"Line Height (×)"
}),TextCenterFade.attributes.add("letterSpacing", {
  type:"number",default:0,precision:3,title:"Letter Spacing (em)"
}),TextCenterFade.FONT_STYLE_ID="general-sans-faces",TextCenterFade.prototype.initialize=function() {
  this._lastProgress=0,this._ensureFontLink(),this._buildElements(),this._progressHandler=this._onProgress.bind(this),EventBus.on("scroll:progress",this._progressHandler),this._onProgress(0),this.on("enable",(function() {
    this._onProgress(this._lastProgress)
  }),this),this.on("disable",(function() {
    this._el1&&(this._el1.style.opacity="0"),this._el2&&(this._el2.style.opacity="0")
  }),this),this.on("attr",(function() {
    this._applyStyle(),this._onProgress(this._lastProgress)
  }),this),this._onResize=this._applyStyle.bind(this),window.addEventListener("resize",this._onResize),this.on("destroy",this._destroy,this)
},TextCenterFade.prototype._ensureFontLink=function() {
  if(!document.getElementById(TextCenterFade.FONT_STYLE_ID)) {
    var e='@import url("/_ext/api.fontshare.com/v2/css__ca4fb458.css");',t="";
    try {
      var i=this.app&&this.app.assets,s=i?i.filter((function(e) {
        var t=e.file&&e.file.filename||"";return e.file&&/general[\s_-]?sans/i.test(e.name+" "+t)&&/\.(woff2?|ttf|otf)$/i.test(t||e.name)
      })):[],n=[];
      s.forEach((function(e) {
        var t=((e.file&&e.file.filename||e.name)+"").toLowerCase(),i=e.getFileUrl&&e.getFileUrl();if(i) {
          var s=/variable/.test(t)?"100 900":/extralight|ultralight/.test(t)?"200":/light/.test(t)?"300":/medium/.test(t)?"500":/semi/.test(t)?"600":/bold/.test(t)?"700":"400";n.push('@font-face{font-family:"General Sans";src:url("'+i+'");font-weight:'+s+";font-style:"+(/italic/.test(t)?"italic":"normal")+";font-display:swap;}")
        }
      })),t=n.length?n.join("\n"):e
    }
    catch(i) {
      t=e
    }
    var r=document.createElement("style");
    r.id=TextCenterFade.FONT_STYLE_ID,r.textContent=t,document.head.appendChild(r)
  }
},TextCenterFade.prototype._rgb=function(e) {
  return"rgb("+Math.round(255*e.r)+","+Math.round(255*e.g)+","+Math.round(255*e.b)+")"
},TextCenterFade.prototype._nl=function(e) {
  return String(e).split("\\n").join("\n")
},TextCenterFade.prototype._buildElements=function() {
  TextCenterFade._uid=(TextCenterFade._uid||0)+1,this._cls="tcf-"+TextCenterFade._uid,this._style=document.createElement("style"),document.head.appendChild(this._style),this._el1=this._makeBlock(this._nl(this.msg1Text)),this._el2=this._makeBlock(this._nl(this.msg2Text)),this._applyStyle()
},TextCenterFade.prototype._makeBlock=function(e) {
  var t=document.createElement("div");
  return t.className=this._cls,t.textContent=e,t.style.position="fixed",t.style.zIndex="100",t.style.pointerEvents="none",t.style.userSelect="none",t.style.textAlign="center",t.style.whiteSpace="pre-line",t.style.margin="0",t.style.opacity="0",t.style.transition="opacity 0.18s linear",t.style.left="50%",t.style.transform="translateX(-50%)",document.body.appendChild(t),t
},TextCenterFade.prototype._applyStyle=function() {
  this._el1&&(this._el1.textContent=this._nl(this.msg1Text)),this._el2&&(this._el2.textContent=this._nl(this.msg2Text));
  for(var e=window.innerWidth<=this.mobileBreak,t=[this._el1,this._el2],i=0;i<t.length;i++) {
    var s=t[i].style;
    s.top=(e?this.mobileMarginTop:this.marginTop)+"px",s.width="min("+this.width+"px, calc(100vw - 32px))",s.fontFamily='"General Sans", sans-serif',s.fontWeight=this.fontWeight,s.fontSize=(e?this.mobileFontSize:this.fontSize)+"px",s.lineHeight=this.lineHeight,s.letterSpacing=this.letterSpacing+"em",s.textTransform=this.uppercase?"uppercase":"none",s.color=this._rgb(this.color)
  }
  this._style&&(this._style.textContent="")
},TextCenterFade.prototype._onProgress=function(e) {
  this._lastProgress=e,this._el1&&(this._el1.style.opacity=this._windowOpacity(e,this.msg1Start,this.msg1End)),this._el2&&(this._el2.style.opacity=this._windowOpacity(e,this.msg2Start,this.msg2End))
},TextCenterFade.prototype._windowOpacity=function(e,t,i) {
  var s,n=Math.min(this.fade,.5*(i-t));
  return s=e<=t||e>=i?0:e<t+n?(e-t)/n:e>i-n?(i-e)/n:1,pc.math.clamp(s,0,1)
},TextCenterFade.prototype._destroy=function() {
  this._progressHandler&&EventBus.off("scroll:progress",this._progressHandler),this._onResize&&window.removeEventListener("resize",this._onResize),this._el1&&this._el1.parentNode&&this._el1.parentNode.removeChild(this._el1),this._el2&&this._el2.parentNode&&this._el2.parentNode.removeChild(this._el2),this._style&&this._style.parentNode&&this._style.parentNode.removeChild(this._style),this._el1=this._el2=this._style=null
};
