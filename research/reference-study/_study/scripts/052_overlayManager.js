var OverlayManager=pc.createScript("overlayManager");

OverlayManager.attributes.add("logoWidth", {
  type:"number",default:156,title:"Logo width (px)",description:"Desktop logo width. The logo is top-CENTRED; loading.js docks its splash logo to these exact metrics for a blink-free handoff."
}),OverlayManager.attributes.add("logoMarginTop", {
  type:"number",default:40,title:"Logo margin — top (px)"
}),OverlayManager.attributes.add("logoMarginLeft", {
  type:"number",default:40,title:"Side margin (px)",description:"Right margin of the audio control (the logo itself is centred)."
}),OverlayManager.attributes.add("fadeSeconds", {
  type:"number",default:1.2,min:0,precision:2,title:"Reveal fade time (s)"
}),OverlayManager.attributes.add("logoDarkProgress", {
  type:"number",default:.72,min:0,max:1,precision:4,title:"Logo → dark at (progress)",description:"Scroll progress where the logo crosses from white to the dark colour (so it stays visible on the white-background scenes). It holds the dark colour through to the end."
}),OverlayManager.attributes.add("logoDarkFade", {
  type:"number",default:.02,min:1e-4,max:.5,precision:4,title:"Logo colour fade (progress)",description:"Half-width of the white↔dark crossing, so the colour eases across the threshold instead of snapping. Reversible — scrolling back up fades it to white again."
}),OverlayManager.attributes.add("logoDarkColor", {
  type:"rgb",default:[.1216,.1216,.1216],title:"Logo dark colour",description:"Colour the logo fades to past the threshold (default #1F1F1F)."
}),OverlayManager.attributes.add("mobileBreakpoint", {
  type:"number",default:768,min:0,title:"Mobile breakpoint (px)",description:"Viewport width at/below which the mobile logo size & margins below apply. Live via a CSS media query, so it responds as the browser is resized."
}),OverlayManager.attributes.add("logoWidthMobile", {
  type:"number",default:108,title:"Logo width — mobile (px)"
}),OverlayManager.attributes.add("logoMarginTopMobile", {
  type:"number",default:20,title:"Logo margin top — mobile (px)"
}),OverlayManager.attributes.add("logoMarginLeftMobile", {
  type:"number",default:20,title:"Side margin — mobile (px)"
}),OverlayManager.attributes.add("animateO", {
  type:"boolean",default:!0,title:"Animate the O",description:"Loop: the O line hides from the top around the circle, then redraws from the top the same way, then holds fully visible for the pause, and repeats."
}),OverlayManager.attributes.add("oHideSeconds", {
  type:"number",default:1.4,min:.1,precision:2,title:"O — hide time (s)",description:"How long the line takes to disappear around the circle."
}),OverlayManager.attributes.add("oRevealSeconds", {
  type:"number",default:1.4,min:.1,precision:2,title:"O — redraw time (s)",description:"How long the line takes to reappear around the circle."
}),OverlayManager.attributes.add("oPauseSeconds", {
  type:"number",default:2.5,min:0,precision:2,title:"O — pause (s)",description:"Seconds the logo stays fully visible between loops."
}),OverlayManager.attributes.add("oClockwise", {
  type:"boolean",default:!0,title:"O — clockwise",description:"Direction the hide/redraw travels around the circle from the top."
}),OverlayManager.attributes.add("oStartAngle", {
  type:"number",default:-90,min:-360,max:360,title:"O — start angle (deg)",description:"Where the loop begins/ends on the circle. −90 = top (the natural cut at the top of the O)."
}),OverlayManager.attributes.add("oCenterX", {
  type:"number",default:66.6,precision:2,title:"O — centre X"
}),OverlayManager.attributes.add("oCenterY", {
  type:"number",default:14,precision:2,title:"O — centre Y"
}),OverlayManager.attributes.add("oRadius", {
  type:"number",default:11.5,precision:2,title:"O — ring radius",description:"Radius of the mid-line of the O ring."
}),OverlayManager.attributes.add("oStroke", {
  type:"number",default:6,precision:2,title:"O — mask thickness",description:"Thickness of the sweeping mask. Must be ≥ the ring thickness so the line is fully covered; overshoot is harmless (the mask only affects the O)."
}),OverlayManager.LOGO_SVG=['<svg version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px" y="0px" viewBox="0 0 155 28" xml:space="preserve">','<g fill="#FFFFFF">','<polygon points="4.4,15.2 10.5,15.2 10.5,11.6 4.4,11.6 4.4,4.3 12,4.3 12,0.8 0.4,0.8 0.4,27.2 13.2,27.2 13.2,23.7 4.4,23.7 "/>','<path d="M42.3,6.7c-0.6-1.1-1.4-2.1-2.5-3c-1.1-0.9-2.5-1.6-4.1-2.1c-1.7-0.5-3.7-0.8-6-0.8h-6.4v26.5h6.6c2.7,0,5-0.4,6.8-1.2c1.8-0.8,3.3-1.8,4.4-3.2c1.1-1.3,1.8-2.8,2.3-4.4c0.5-1.6,0.7-3.3,0.7-4.9c0-1.1-0.1-2.2-0.4-3.4C43.4,8.9,42.9,7.8,42.3,6.7z M39.2,17.4c-0.3,1.2-0.8,2.2-1.6,3.2c-0.7,0.9-1.7,1.7-2.9,2.2c-1.2,0.6-2.7,0.8-4.5,0.8h-3V4.3h3c2.4,0,4.2,0.4,5.6,1.3c1.4,0.9,2.4,2,3,3.5c0.6,1.4,0.9,3,0.9,4.7C39.7,15,39.5,16.2,39.2,17.4z"/>','<path d="M153.9,17.2c-0.5-0.9-1-1.6-1.7-2.2c-0.8-0.7-1.7-1.4-2.7-1.9c-1-0.6-2-1.1-3-1.6c-1-0.6-1.8-1.2-2.4-1.8c-0.6-0.7-0.9-1.5-0.9-2.4c0-1.1,0.3-1.8,1-2.4c0.7-0.6,1.6-0.8,2.8-0.8c1,0,1.9,0.2,2.7,0.6c0.8,0.4,1.4,0.8,1.8,1.2l1.9-3.3c-0.3-0.3-0.7-0.6-1.3-0.9S151,1,150.2,0.8c-0.8-0.2-1.8-0.4-3-0.4c-1.4,0-2.8,0.3-4,0.8c-1.2,0.5-2.2,1.3-2.9,2.3c-0.7,1-1.1,2.4-1.1,4c0,1.6,0.3,3,1,4c0.7,1,1.5,1.9,2.4,2.5c0.8,0.5,1.7,1,2.6,1.4c0.9,0.4,1.8,0.8,2.5,1.3c0.8,0.5,1.4,1,1.9,1.6c0.5,0.6,0.7,1.4,0.7,2.3c0,1.1-0.4,1.9-1.3,2.5c-0.8,0.6-1.8,0.9-3.1,0.9c-0.7,0-1.5-0.1-2.2-0.4c-0.7-0.3-1.4-0.6-2-0.9c-0.6-0.4-1-0.6-1.2-0.9l-1.9,3.4c0.4,0.4,1,0.8,1.7,1.2c0.8,0.4,1.6,0.7,2.6,0.9c1,0.2,2,0.4,3,0.4c1.6,0,3-0.3,4.3-0.8c1.3-0.6,2.3-1.4,3-2.6c0.8-1.1,1.2-2.5,1.2-4.1C154.6,19,154.4,18,153.9,17.2z"/>','<path d="M124.7,16c0,2.9-0.4,4.9-1.3,6.1c-0.8,1.2-2.2,1.8-4.1,1.8c-1.9,0-3.3-0.6-4.1-1.8c-0.8-1.2-1.3-3.2-1.3-6V0.8h-4v15.2c0,2.4,0.3,4.5,0.9,6.2c0.6,1.8,1.6,3.1,3,4c1.4,0.9,3.2,1.4,5.5,1.4c3.2,0,5.6-1,7.1-3.1s2.3-4.9,2.3-8.6V0.8h-4.1V16z"/>','<path id="pc-o-letter" d="M76,4c-1.2-1.2-2.6-2.1-4.2-2.7c-0.8-0.3-1.6-0.5-2.4-0.7v3.8c0.7,0.2,1.3,0.4,1.9,0.8c1.4,0.7,2.5,1.9,3.3,3.3c0.8,1.5,1.2,3.3,1.2,5.5c0,2.2-0.4,4-1.2,5.5c-0.8,1.5-1.9,2.6-3.3,3.3c-1.4,0.8-2.9,1.2-4.5,1.2c-1.6,0-3.1-0.4-4.4-1.2c-1.4-0.8-2.5-1.9-3.3-3.3c-0.8-1.5-1.3-3.3-1.3-5.5c0-2.2,0.4-4,1.2-5.5c0.8-1.5,1.9-2.6,3.2-3.3c0.6-0.3,1.3-0.6,1.9-0.8V0.6c-0.8,0.2-1.7,0.4-2.5,0.7c-1.6,0.6-3,1.5-4.2,2.7c-1.2,1.2-2.2,2.6-2.9,4.3c-0.7,1.7-1,3.6-1,5.7c0,2.1,0.3,4,1,5.7c0.7,1.7,1.7,3.1,2.9,4.3c1.2,1.2,2.6,2.1,4.2,2.7c1.6,0.6,3.3,0.9,5.1,0.9c1.8,0,3.5-0.3,5.1-0.9c1.6-0.6,3-1.5,4.2-2.7c1.2-1.2,2.2-2.6,2.9-4.3C79.6,18,80,16.1,80,14c0-2.1-0.4-4-1.1-5.7C78.2,6.6,77.2,5.1,76,4z"/>','<polygon points="94.4,0.8 90.3,0.8 90.3,27.2 102,27.2 102,23.6 94.4,23.6 "/>',"</g>","</svg>"].join(""),OverlayManager.SOUND_SVG=['<svg viewBox="0 0 26 26" xmlns="http://www.w3.org/2000/svg">','<g fill="currentColor">','<rect x="4.6" y="7.8" width="1.3" height="10.4"/>','<rect x="9.8" y="7.8" width="1.3" height="10.4"/>','<rect x="14.9" y="7.8" width="1.3" height="10.4"/>','<rect x="20.1" y="7.8" width="1.3" height="10.4"/>',"</g>","</svg>"].join(""),OverlayManager.prototype.initialize=function() {
  this._lastProgress=0,this._musicPlaying=null,this._buildRoot(),this._buildStyles(),this._buildLogo(),this._buildAudio(),this._onStart=this._reveal.bind(this),window.addEventListener("experienceStart",this._onStart),this._onRestart=function() {
    this._revealed=!1,this._root&&(this._root.style.opacity="0")
  }
  .bind(this),window.EventBus&&EventBus.on("experience:restart",this._onRestart),window.EventBus&&(this._onProgressFn=this._onProgress.bind(this),EventBus.on("scroll:progress",this._onProgressFn),this._onMusicStateFn=this._onMusicState.bind(this),EventBus.on("audio:musicState",this._onMusicStateFn)),this.on("attr",this._rebuild,this),this._onResizeFn=this._applyAudioLabel.bind(this),window.addEventListener("resize",this._onResizeFn),this.on("destroy",(function() {
    window.removeEventListener("experienceStart",this._onStart),this._onResizeFn&&window.removeEventListener("resize",this._onResizeFn),this._onRestart&&window.EventBus&&EventBus.off("experience:restart",this._onRestart),this._onProgressFn&&window.EventBus&&EventBus.off("scroll:progress",this._onProgressFn),this._onMusicStateFn&&window.EventBus&&EventBus.off("audio:musicState",this._onMusicStateFn),this._root&&this._root.parentNode&&this._root.parentNode.removeChild(this._root),this._style&&this._style.parentNode&&this._style.parentNode.removeChild(this._style)
  }))
},OverlayManager.prototype._onProgress=function(t) {
  this._lastProgress=t,this._applyLogoColor()
},OverlayManager.prototype._applyLogoColor=function() {
  if(this._logoGroup) {
    var t=this.logoDarkProgress,e=Math.max(this.logoDarkFade,1e-4),i=(this._lastProgress-(t-e))/(2*e);
    i=(i=i<0?0:i>1?1:i)*i*(3-2*i);
    var o=this.logoDarkColor,a="rgb("+Math.round(255*(1-i)+255*o.r*i)+","+Math.round(255*(1-i)+255*o.g*i)+","+Math.round(255*(1-i)+255*o.b*i)+")";
    this._logoGroup.setAttribute("fill",a),this._audio&&(this._audio.style.color=a)
  }
},OverlayManager.prototype._buildRoot=function() {
  var t=document.createElement("div");
  t.id="pc-overlay-root",Object.assign(t.style, {
    position:"fixed",top:"0",left:"0",width:"100%",height:"100%",pointerEvents:"none",zIndex:"500",opacity:"0",transition:"opacity "+this.fadeSeconds+"s cubic-bezier(0.4, 0, 0.2, 1)"
  }),document.body.appendChild(t),this._root=t
},OverlayManager.prototype._buildStyles=function() {
  var t=this._style||document.createElement("style");
  t.id="pc-overlay-styles";
  var e=this.logoWidth,i=this.logoMarginTop,o=this.logoMarginLeft,a=this.logoWidthMobile,r=this.logoMarginTopMobile,s=this.logoMarginLeftMobile,n=this.mobileBreakpoint,l=28*e/155,d=28*a/155;
  window.__overlayLogoMetrics= {
    width:e,top:i,widthMobile:a,topMobile:r,breakpoint:n,fadeSeconds:this.fadeSeconds
  };
  var c=["#pc-overlay-logo{position:absolute;top:"+i+"px;left:50%;transform:translateX(-50%);width:"+e+"px;line-height:0;}","#pc-overlay-logo svg{display:block;width:100%;height:auto;overflow:visible;}","#pc-overlay-audio{position:absolute;top:"+i+"px;right:"+o+"px;height:"+l.toFixed(2)+"px;display:flex;align-items:center;gap:10px;pointer-events:auto;cursor:pointer;color:#fff;transition:opacity 0.3s ease;}","#pc-overlay-audio svg{display:block;width:26px;height:26px;}",'#pc-overlay-audio span{font-family:"General Sans",sans-serif;font-weight:500;font-size:12px;letter-spacing:0.14em;text-transform:uppercase;line-height:1;user-select:none;-webkit-user-select:none;}',"#pc-overlay-audio.muted{opacity:0.45;}","#pc-overlay-audio svg rect{transform-box:fill-box;transform-origin:50% 50%;transition:transform 0.35s ease;}","#pc-overlay-audio.muted svg rect{transform:scaleY(0.3);}","#pc-overlay-audio.playing svg rect{animation:pc-eq-dance 1s ease-in-out infinite;}","#pc-overlay-audio.playing svg rect:nth-child(1){animation-duration:0.86s;animation-delay:-0.10s;}","#pc-overlay-audio.playing svg rect:nth-child(2){animation-duration:1.14s;animation-delay:-0.45s;}","#pc-overlay-audio.playing svg rect:nth-child(3){animation-duration:0.72s;animation-delay:-0.28s;}","#pc-overlay-audio.playing svg rect:nth-child(4){animation-duration:1.02s;animation-delay:-0.62s;}","@keyframes pc-eq-dance{0%,100%{transform:scaleY(0.3);}50%{transform:scaleY(1);}}","@media (max-width:"+n+"px){#pc-overlay-logo{top:"+r+"px;width:"+a+"px;}#pc-overlay-audio{top:"+r+"px;right:"+s+"px;height:"+d.toFixed(2)+"px;}}","@media (max-width:"+n+"px),(pointer:coarse){#pc-overlay-audio span{display:none;}}"];
  if(this.animateO) {
    var h=Math.max(this.oHideSeconds,.01),p=Math.max(this.oRevealSeconds,.01),u=Math.max(this.oPauseSeconds,0),g=h+p+u,y=(h/g*100).toFixed(3),v=((h+p)/g*100).toFixed(3);
    c.push("@keyframes pc-o-loop{0%{stroke-dashoffset:0;animation-timing-function:ease-in-out;}"+y+"%{stroke-dashoffset:100;animation-timing-function:ease-in-out;}"+v+"%{stroke-dashoffset:200;animation-timing-function:linear;}100%{stroke-dashoffset:200;}}",".pc-o-arc{stroke-dashoffset:200;animation:pc-o-loop "+g.toFixed(3)+"s linear infinite;animation-delay:"+u.toFixed(3)+"s;}")
  }
  t.textContent=c.join("\n"),t.parentNode||document.head.appendChild(t),this._style=t
},OverlayManager.prototype._buildLogo=function() {
  var t=document.createElement("div");
  t.id="pc-overlay-logo",t.innerHTML=OverlayManager.LOGO_SVG;
  var e=t.querySelector("svg");
  e&&this.animateO&&this._attachOMask(e),this._root.appendChild(t),this._logo=t,this._logoGroup=t.querySelector("g"),this._applyLogoColor()
},OverlayManager.prototype._applyAudioLabel=function() {
  if(this._audioLabel) {
    void 0===this._mqCoarse&&(this._mqCoarse=window.matchMedia?window.matchMedia("(pointer: coarse)"):null);
    var t=this._mqCoarse&&this._mqCoarse.matches||window.innerWidth<=this.mobileBreakpoint;
    this._audioLabel.style.display=t?"none":""
  }
},OverlayManager.prototype._buildAudio=function() {
  var t=document.createElement("div");
  t.id="pc-overlay-audio",t.innerHTML=OverlayManager.SOUND_SVG+"<span>AUDIO</span>",this._audioLabel=t.querySelector("span"),this._applyAudioLabel(),t.addEventListener("click",(function() {
    window.EventBus&&EventBus.emit("audio:toggleMusic")
  })),this._root.appendChild(t),this._audio=t,this._applyMusicState(),this._applyLogoColor()
},OverlayManager.prototype._onMusicState=function(t) {
  this._musicPlaying=!(!t||!t.playing),this._applyMusicState()
},OverlayManager.prototype._applyMusicState=function() {
  this._audio&&(this._audio.classList.toggle("playing",!!this._musicPlaying),this._audio.classList.toggle("muted",!1===this._musicPlaying))
},OverlayManager.prototype._attachOMask=function(t) {
  var e="http://www.w3.org/2000/svg",i=this.oCenterX,o=this.oCenterY,a=this.oRadius,r=this.oStartAngle*Math.PI/180,s=i+a*Math.cos(r),n=o+a*Math.sin(r),l=2*i-s,d=2*o-n,c=this.oClockwise?1:0,h="M"+s+" "+n+" A"+a+" "+a+" 0 1 "+c+" "+l+" "+d+" A"+a+" "+a+" 0 1 "+c+" "+s+" "+n,p=document.createElementNS(e,"path");
  p.setAttribute("d",h),p.setAttribute("fill","none"),p.setAttribute("stroke","#fff"),p.setAttribute("stroke-width",this.oStroke),p.setAttribute("stroke-linecap","round"),p.setAttribute("pathLength","100"),p.setAttribute("stroke-dasharray","100"),p.setAttribute("class","pc-o-arc");
  var u=document.createElementNS(e,"mask");
  u.setAttribute("id","pc-o-mask"),u.setAttribute("maskUnits","userSpaceOnUse"),u.setAttribute("x",i-a-this.oStroke),u.setAttribute("y",o-a-this.oStroke),u.setAttribute("width",2*(a+this.oStroke)),u.setAttribute("height",2*(a+this.oStroke)),u.appendChild(p);
  var g=document.createElementNS(e,"defs");
  g.appendChild(u),t.insertBefore(g,t.firstChild);
  var y=t.querySelector("#pc-o-letter");
  y&&y.setAttribute("mask","url(#pc-o-mask)")
},OverlayManager.prototype._rebuild=function() {
  this._logo&&this._logo.parentNode&&this._logo.parentNode.removeChild(this._logo),this._audio&&this._audio.parentNode&&this._audio.parentNode.removeChild(this._audio),this._root&&(this._root.style.transition="opacity "+this.fadeSeconds+"s cubic-bezier(0.4, 0, 0.2, 1)"),this._buildStyles(),this._buildLogo(),this._buildAudio(),this._revealed&&(this._root.style.opacity="1")
},OverlayManager.prototype._reveal=function() {
  this._revealed=!0,this._root&&(this._root.style.opacity="1");
  var t=this._root?this._root.querySelector(".pc-o-arc"):null;
  t&&(t.style.animation="none",t.getBoundingClientRect(),t.style.animation="")
};
