var EndingCredits=pc.createScript("endingCredits");

EndingCredits.attributes.add("startProgress", {
  type:"number",default:.83,min:0,max:1,precision:4,title:"Start Progress",description:"Global scroll progress where the bands begin sliding in (local t = 0)."
}),EndingCredits.attributes.add("endProgress", {
  type:"number",default:1,min:0,max:1,precision:4,title:"End Progress",description:"Global scroll progress where the outro is fully resolved (local t = 1)."
}),EndingCredits.attributes.add("bandsCloseAt", {
  type:"number",default:.87,min:.05,max:1,precision:3,title:"Bands Closed at (t)",description:"Local t where the bands reach a FULL black screen. They grow linearly from t=0 to here (always moving with the scroll). Keep it just below Finale at so the logo lands on solid black."
}),EndingCredits.attributes.add("dimAmount", {
  type:"number",default:.5,min:0,max:1,precision:2,title:"Background Dim",description:"Peak opacity of the black layer over SceneCar behind the letterbox gap (0.5 = the scene reads at half brightness)."
}),EndingCredits.attributes.add("text1At", {
  type:"number",default:.35,min:0,max:1,precision:3,title:"Line 1 Fade-In at (t)",description:'"Every design has an ancestor." fades IN here.'
}),EndingCredits.attributes.add("line1OutAt", {
  type:"number",default:.58,min:0,max:1,precision:3,title:"Line 1 Fade-Out at (t)",description:'"Every design has an ancestor." starts fading OUT here (done a Fade Width later).'
}),EndingCredits.attributes.add("text2At", {
  type:"number",default:.65,min:0,max:1,precision:3,title:"Line 2 Fade-In at (t)",description:'"The experiment continues." fades IN here.'
}),EndingCredits.attributes.add("line2OutAt", {
  type:"number",default:.84,min:0,max:1,precision:3,title:"Line 2 Fade-Out at (t)",description:'"The experiment continues." starts fading OUT here (done a Fade Width later).'
}),EndingCredits.attributes.add("finalAt", {
  type:"number",default:.9,min:0,max:1,precision:3,title:"Finale Fade-In at (t)",description:"The logo + tagline + e-mail fade in here."
}),EndingCredits.attributes.add("fadeWidth", {
  type:"number",default:.06,min:.01,max:.3,precision:3,title:"Fade Width (t)",description:"How much local progress each fade in / fade out ramp spans."
}),EndingCredits.attributes.add("logoGap", {
  type:"number",default:40,min:0,max:300,precision:0,title:"Logo → Tagline Gap (px)",description:"Desktop vertical space between the logo and the tagline. Scales down on mobile (clamp) to ~35% on phones (≈65% smaller) so the layout tightens."
}),EndingCredits.attributes.add("emailGap", {
  type:"number",default:40,min:0,max:300,precision:0,title:"Tagline → E-mail Gap (px)",description:"Desktop vertical space between the tagline and the e-mail. Scales down on mobile (clamp) to ~35% on phones (≈65% smaller) so the layout tightens."
}),EndingCredits.attributes.add("emailSize", {
  type:"number",default:17,min:8,max:60,precision:0,title:"E-mail Font Size (px)",description:"Desktop font size of the [ KDMIRAH LAB ] line. It is the MAX of a responsive clamp — below ~500px viewport it scales down (floored ~65%) so it isn't oversized on phones."
}),EndingCredits.attributes.add("blurIntensity", {
  type:"number",default:12,min:0,max:60,precision:1,title:"Blur Intensity (px)",description:"Peak backdrop blur applied to the scene behind the bands. Reached at Blur Max Progress."
}),EndingCredits.attributes.add("blurMaxProgress", {
  type:"number",default:.92,min:0,max:1,precision:4,title:"Blur Max at (progress)",description:"Global scroll progress where the blur hits full Blur Intensity. It ramps up (eased) from Start Progress (0px) to here."
}),EndingCredits.attributes.add("replayBottomGap", {
  type:"number",default:40,min:0,max:300,precision:0,title:"Replay Button Bottom Margin (px)",description:"Distance from the bottom of the screen to the REPLAY EXPERIENCE button (text + underline). It fades in with the finale."
}),EndingCredits.attributes.add("replayFadeMs", {
  type:"number",default:600,min:0,max:3e3,precision:0,title:"Replay: Fade-to-Black (ms)",description:"How long the screen fades to full black when REPLAY EXPERIENCE is clicked, before the logo draws in."
}),EndingCredits.attributes.add("replayHoldMs", {
  type:"number",default:400,min:0,max:3e3,precision:0,title:"Replay: Hold before bands open (ms)",description:"Pause on the finished centred logo (~300–500 ms) before the black bands start opening."
}),EndingCredits.LOGO_SVG=['<svg version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px" y="0px" viewBox="0 0 153.7 133.5" xml:space="preserve">',"<g><g>",'<path class="st1" d="M6.8,131l-5.9-15.9h3.6l4.1,11.7h0.1l4.1-11.7h3.6L10.7,131H6.8z"/>','<path class="st1" d="M22.9,131v-15.9h11.8v3.2h-8.4v3.1h6.6v3.1h-6.6v3.4H35v3.2H22.9z"/>','<path class="st1" d="M42,131v-15.9h7c1.7,0,3,0.5,4,1.5c1,1,1.5,2.3,1.5,3.9c0,1.6-0.5,2.8-1.4,3.7c-0.4,0.4-0.8,0.7-1.4,1l3.3,5.9h-3.7l-2.8-5.2h-3.2v5.2H42z M45.4,122.6h3.5c0.6,0,1.2-0.2,1.6-0.6s0.6-0.9,0.6-1.6s-0.2-1.2-0.6-1.6c-0.4-0.4-0.9-0.6-1.6-0.6h-3.5V122.6z"/>','<path class="st1" d="M64.5,131v-12.7h-4.5v-3.2h12.5v3.2h-4.5V131H64.5z"/>','<path class="st1" d="M78.9,131v-15.9h11.8v3.2h-8.4v3.1h6.6v3.1h-6.6v3.4h8.6v3.2H78.9z"/>','<path class="st1" d="M95.9,131l5.4-8.3l-5-7.6h4l3.2,5.2h0.1l3.2-5.2h4l-5,7.6l5.4,8.3h-4l-3.7-5.9h-0.1l-3.7,5.9H95.9z"/>',"</g><g>",'<path class="st1" d="M119.3,128.8l2.5-2.6c0.2,0.2,0.5,0.5,0.9,0.7c0.7,0.5,1.5,0.7,2.3,0.7c0.7,0,1.2-0.1,1.5-0.4c0.4-0.3,0.5-0.6,0.5-1.1c0-0.4-0.2-0.8-0.5-1.1c-0.4-0.3-0.9-0.4-1.5-0.4h-1.6v-3.5h1.6c0.6,0,1-0.1,1.3-0.4c0.3-0.2,0.4-0.6,0.4-1s-0.1-0.7-0.4-1c-0.3-0.2-0.7-0.4-1.3-0.4c-0.7,0-1.3,0.2-1.9,0.6c-0.3,0.2-0.5,0.4-0.7,0.6l-2.5-2.6c0.4-0.5,0.9-0.8,1.5-1.2c1.3-0.8,2.7-1.2,4.2-1.2c1.7,0,3.1,0.4,4.1,1.3c1,0.9,1.6,2,1.6,3.2c0,1.1-0.5,2-1.4,2.7c-0.4,0.3-0.9,0.5-1.4,0.7c0.6,0.2,1.1,0.5,1.6,0.8c1.1,0.8,1.6,1.9,1.6,3.1c0,1.4-0.6,2.5-1.7,3.5c-1.1,0.9-2.6,1.4-4.5,1.4c-1.6,0-3.1-0.4-4.5-1.3C120.4,129.8,119.8,129.4,119.3,128.8z"/>','<path class="st1" d="M138.3,131v-15.9h5.9c2.5,0,4.6,0.8,6.2,2.3c1.6,1.5,2.4,3.4,2.4,5.6c0,2.2-0.8,4.1-2.4,5.6c-1.6,1.5-3.7,2.3-6.2,2.3H138.3z M142.6,127.1h1.6c1.2,0,2.2-0.4,3-1.2c0.8-0.8,1.2-1.7,1.2-2.9c0-1.2-0.4-2.2-1.2-2.9c-0.8-0.8-1.8-1.2-3-1.2h-1.6V127.1z"/>',"</g><g><g>",'<path class="st2" d="M20.6,2.2c12.8,22.2,25.1,43.5,37.6,65.4c1.3-2.2,2.2-3.7,3.2-5.3c-10.3-18.1-20.6-36-31.3-54.6c6.6,0,12.2,0,17.9,0C60.9,30,73.7,52.2,86.4,74.4c-3,5.2-5.7,10-9,15.6c-3.4-6-6.1-10.8-8.8-15.6c1.8-3.3,3.3-6.1,5-9.2c-1.1-1.5-2.1-2.9-3.5-4.7c-2.9,5-5.4,9.4-8,13.9c5,8.7,9.9,17.2,15.3,26.4c5.4-9.4,10.3-17.9,15.2-26.5C78.7,50.1,64.9,26.2,51,2.1C41.2,2.2,31.5,2.2,20.6,2.2z M96.6,67.7c12.8-22.2,25-43.5,37.6-65.5c-10.9,0-20.6,0-30.5,0c-7.6,13.1-15,26.1-22.6,39.2c1.1,1.7,2,3.1,3.3,5.1c7.8-13.4,15.3-26.3,22.5-38.8c6.2,0,11.5,0,17.8,0c-10.7,18.7-21,36.7-31.4,54.7C94.4,64.2,95.3,65.6,96.6,67.7z"/>','<path class="st2" d="M20.6,2.2c10.9,0,20.6,0,30.5,0c13.9,24,27.6,48,41.6,72.2c-4.9,8.5-9.8,17.1-15.2,26.5c-5.4-9.3-10.3-17.8-15.3-26.4c2.5-4.4,5.1-8.8,8-13.9c1.3,1.8,2.3,3.2,3.5,4.7c-1.7,3.1-3.2,5.9-5,9.2c2.7,4.8,5.4,9.6,8.8,15.6c3.3-5.7,6-10.4,9-15.6C73.7,52.3,61,30.1,48.1,7.8c-5.7,0-11.2,0-17.9,0c10.7,18.6,20.9,36.6,31.3,54.6c-1,1.7-1.9,3.1-3.2,5.3C45.6,45.7,33.4,24.4,20.6,2.2z"/>','<path class="st2" d="M96.6,67.7c-1.2-2.1-2.1-3.5-3.2-5.3c10.3-18,20.7-36,31.4-54.7c-6.3,0-11.6,0-17.8,0c-7.2,12.5-14.7,25.4-22.5,38.8c-1.3-2-2.2-3.4-3.3-5.1c7.5-13.1,15-26.1,22.6-39.2c9.9,0,19.6,0,30.5,0C121.6,24.1,109.3,45.5,96.6,67.7z"/>',"</g></g></g>","</svg>"].join(""),EndingCredits.INTRO_LOGO_SVG=['<svg version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px" y="0px" viewBox="0 0 155 28" xml:space="preserve">','<style type="text/css">.st0{fill:#FFFFFF;}</style>',"<g>",'<polygon class="st0" points="4.4,15.2 10.5,15.2 10.5,11.6 4.4,11.6 4.4,4.3 12,4.3 12,0.8 0.4,0.8 0.4,27.2 13.2,27.2 13.2,23.7 4.4,23.7 "/>','<path class="st0" d="M42.3,6.7c-0.6-1.1-1.4-2.1-2.5-3c-1.1-0.9-2.5-1.6-4.1-2.1c-1.7-0.5-3.7-0.8-6-0.8h-6.4v26.5h6.6c2.7,0,5-0.4,6.8-1.2c1.8-0.8,3.3-1.8,4.4-3.2c1.1-1.3,1.8-2.8,2.3-4.4c0.5-1.6,0.7-3.3,0.7-4.9c0-1.1-0.1-2.2-0.4-3.4C43.4,8.9,42.9,7.8,42.3,6.7z M39.2,17.4c-0.3,1.2-0.8,2.2-1.6,3.2c-0.7,0.9-1.7,1.7-2.9,2.2c-1.2,0.6-2.7,0.8-4.5,0.8h-3V4.3h3c2.4,0,4.2,0.4,5.6,1.3c1.4,0.9,2.4,2,3,3.5c0.6,1.4,0.9,3,0.9,4.7C39.7,15,39.5,16.2,39.2,17.4z"/>','<path class="st0" d="M153.9,17.2c-0.5-0.9-1-1.6-1.7-2.2c-0.8-0.7-1.7-1.4-2.7-1.9c-1-0.6-2-1.1-3-1.6c-1-0.6-1.8-1.2-2.4-1.8c-0.6-0.7-0.9-1.5-0.9-2.4c0-1.1,0.3-1.8,1-2.4c0.7-0.6,1.6-0.8,2.8-0.8c1,0,1.9,0.2,2.7,0.6c0.8,0.4,1.4,0.8,1.8,1.2l1.9-3.3c-0.3-0.3-0.7-0.6-1.3-0.9S151,1,150.2,0.8c-0.8-0.2-1.8-0.4-3-0.4c-1.4,0-2.8,0.3-4,0.8c-1.2,0.5-2.2,1.3-2.9,2.3c-0.7,1-1.1,2.4-1.1,4c0,1.6,0.3,3,1,4c0.7,1,1.5,1.9,2.4,2.5c0.8,0.5,1.7,1,2.6,1.4c0.9,0.4,1.8,0.8,2.5,1.3c0.8,0.5,1.4,1,1.9,1.6c0.5,0.6,0.7,1.4,0.7,2.3c0,1.1-0.4,1.9-1.3,2.5c-0.8,0.6-1.8,0.9-3.1,0.9c-0.7,0-1.5-0.1-2.2-0.4c-0.7-0.3-1.4-0.6-2-0.9c-0.6-0.4-1-0.6-1.2-0.9l-1.9,3.4c0.4,0.4,1,0.8,1.7,1.2c0.8,0.4,1.6,0.7,2.6,0.9c1,0.2,2,0.4,3,0.4c1.6,0,3-0.3,4.3-0.8c1.3-0.6,2.3-1.4,3-2.6c0.8-1.1,1.2-2.5,1.2-4.1C154.6,19,154.4,18,153.9,17.2z"/>','<path class="st0" d="M124.7,16c0,2.9-0.4,4.9-1.3,6.1c-0.8,1.2-2.2,1.8-4.1,1.8c-1.9,0-3.3-0.6-4.1-1.8c-0.8-1.2-1.3-3.2-1.3-6V0.8h-4v15.2c0,2.4,0.3,4.5,0.9,6.2c0.6,1.8,1.6,3.1,3,4c1.4,0.9,3.2,1.4,5.5,1.4c3.2,0,5.6-1,7.1-3.1s2.3-4.9,2.3-8.6V0.8h-4.1V16z"/>','<path class="st0" d="M76,4c-1.2-1.2-2.6-2.1-4.2-2.7c-0.8-0.3-1.6-0.5-2.4-0.7v3.8c0.7,0.2,1.3,0.4,1.9,0.8c1.4,0.7,2.5,1.9,3.3,3.3c0.8,1.5,1.2,3.3,1.2,5.5c0,2.2-0.4,4-1.2,5.5c-0.8,1.5-1.9,2.6-3.3,3.3c-1.4,0.8-2.9,1.2-4.5,1.2c-1.6,0-3.1-0.4-4.4-1.2c-1.4-0.8-2.5-1.9-3.3-3.3c-0.8-1.5-1.3-3.3-1.3-5.5c0-2.2,0.4-4,1.2-5.5c0.8-1.5,1.9-2.6,3.2-3.3c0.6-0.3,1.3-0.6,1.9-0.8V0.6c-0.8,0.2-1.7,0.4-2.5,0.7c-1.6,0.6-3,1.5-4.2,2.7c-1.2,1.2-2.2,2.6-2.9,4.3c-0.7,1.7-1,3.6-1,5.7c0,2.1,0.3,4,1,5.7c0.7,1.7,1.7,3.1,2.9,4.3c1.2,1.2,2.6,2.1,4.2,2.7c1.6,0.6,3.3,0.9,5.1,0.9c1.8,0,3.5-0.3,5.1-0.9c1.6-0.6,3-1.5,4.2-2.7c1.2-1.2,2.2-2.6,2.9-4.3C79.6,18,80,16.1,80,14c0-2.1-0.4-4-1.1-5.7C78.2,6.6,77.2,5.1,76,4z"/>','<polygon class="st0" points="94.4,0.8 90.3,0.8 90.3,27.2 102,27.2 102,23.6 94.4,23.6 "/>',"</g>","</svg>"].join(""),EndingCredits.RI_BAND_OPEN_MS=1600,EndingCredits.RI_DOCK_MS=1e3,EndingCredits.RI_DRAW_MS=1100,EndingCredits.RI_STAGGER_MS=220,EndingCredits.RI_FEATHER=14,EndingCredits.OVERLAY_DEFAULTS= {
  width:156,top:40,widthMobile:108,topMobile:20,breakpoint:768,fadeSeconds:1.2
},EndingCredits.prototype.initialize=function() {
  this._injectCss(),this._build(),this._apply(this._lastP||0),window.EventBus&&(this._onProgress=function(e) {
    this._lastP=e,this._apply(e)
  }
  .bind(this),EventBus.on("scroll:progress",this._onProgress)),this.on("destroy",this._teardown,this),this.on("attr",(function() {
    this._layoutFinal(),this._apply(this._lastP||0)
  }),this)
},EndingCredits.prototype._injectCss=function() {
  if(!document.getElementById("ending-credits-css")) {
    var e=['@import url("https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400&display=swap");',"#ending-credits{position:fixed;top:0;left:0;width:100vw;height:100svh;","  z-index:900;pointer-events:none;overflow:hidden;display:none;}","#ending-credits *{box-sizing:border-box;margin:0;padding:0;","  -webkit-user-select:none;user-select:none;}","#ec-dim{position:absolute;inset:0;background:#000;opacity:0;z-index:1;}","#ec-blur{position:absolute;inset:0;z-index:2;","  -webkit-backdrop-filter:blur(0px);backdrop-filter:blur(0px);will-change:backdrop-filter;}","#ec-band-top,#ec-band-bottom{position:absolute;left:0;width:100%;height:0;","  background:#000;z-index:3;will-change:height;backface-visibility:hidden;}","#ec-band-top{top:0;}","#ec-band-bottom{bottom:0;}",".ec-line{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);","  width:100%;padding:0 clamp(24px,6vw,64px);text-align:center;",'  color:#fff;font-family:"General Sans",sans-serif;',"  font-size:clamp(22px,5.2vw,42px);line-height:1.15;letter-spacing:0.005em;","  opacity:0;z-index:4;}",".ec-line .reg{font-weight:400;}",".ec-line .bold{font-weight:700;}","#ec-final .ec-logo{position:absolute;left:50%;transform:translateX(-50%);","  width:clamp(120px,15vw,168px);height:auto;","  display:block;pointer-events:auto;cursor:pointer;text-decoration:none;}","#ec-final .ec-logo svg{display:block;width:100%;height:auto;}","#ec-final .ec-logo .st1{fill:#FFFFFF;}","#ec-final .ec-logo .st2{fill:#DE4959;}","#ec-final .ec-email{position:absolute;left:50%;transform:translateX(-50%);",'  white-space:nowrap;font-family:"General Sans",sans-serif;font-weight:400;',"  color:#fff;letter-spacing:0.14em;pointer-events:auto;text-decoration:none;}","#ec-final .ec-email:hover{opacity:0.7;}","#ec-replay{position:absolute;left:50%;bottom:40px;transform:translateX(-50%);","  z-index:5;display:flex;flex-direction:column;align-items:center;","  opacity:0;pointer-events:none;cursor:pointer;}",'#ec-replay .ec-replay-text{font-family:"JetBrains Mono",monospace;font-weight:400;',"  font-size:12px;line-height:1;color:#fff;letter-spacing:0.14em;white-space:nowrap;}","#ec-replay .ec-replay-text .dud{opacity:0.55;}","#ec-replay .ec-replay-line{width:65px;height:4px;margin-top:25px;background:#fff;","  transition:width 0.45s cubic-bezier(0.22,1,0.36,1);}","#ec-replay:hover .ec-replay-line{width:150px;}"].join("\n"),t=document.createElement("style");
    t.id="ending-credits-css",t.textContent=e,document.head.appendChild(t)
  }
},EndingCredits.prototype._build=function() {
  var e=/playcanvas|localhost/.test(window.location.href)?document.body:document.getElementById("playcanvas-wrapper")||document.body,t=document.createElement("div");
  t.id="ending-credits";
  var i=document.createElement("div");
  i.id="ec-dim";
  var n=document.createElement("div");
  n.id="ec-blur";
  var s=document.createElement("div");
  s.id="ec-band-top";
  var a=document.createElement("div");
  a.id="ec-band-bottom";
  var r=document.createElement("div");
  r.className="ec-line",r.innerHTML='<span class="reg">Every design</span> <span class="bold">has an ancestor.</span>';
  var o=document.createElement("div");
  o.className="ec-line",o.innerHTML='<span class="reg">The experiment</span> <span class="bold">continues.</span>';
  var l=document.createElement("div");
  l.className="ec-line",l.id="ec-final",l.innerHTML='<a class="ec-logo" href="https://aimirah.me/" target="_blank" rel="noopener">'+EndingCredits.LOGO_SVG+'</a><div class="ec-tagline"><span class="reg">Now</span> <span class="bold">imagine your own.</span></div><a class="ec-email" href="https://aimirah.me/">[ KDMIRAH LAB ]</a>';
  var c=document.createElement("div");
  c.id="ec-replay";
  var d=document.createElement("div");
  d.className="ec-replay-text";
  var p=document.createElement("div");
  p.className="ec-replay-line",c.appendChild(d),c.appendChild(p),c.addEventListener("click",function() {
    this._replay()
  }
  .bind(this)),t.appendChild(i),t.appendChild(n),t.appendChild(s),t.appendChild(a),t.appendChild(r),t.appendChild(o),t.appendChild(l),t.appendChild(c),e.appendChild(t),this._el= {
    wrap:t,dim:i,blur:n,bandTop:s,bandBottom:a,line1:r,line2:o,final:l,logo:l.querySelector(".ec-logo"),email:l.querySelector(".ec-email"),replay:c,replayText:d
  },this._replayLabel="REPLAY EXPERIENCE",window.TextScramble&&(this._scr=new TextScramble(d,.7)),this._replayShown=!1,this._layoutFinal()
},EndingCredits.prototype._replay=function() {
  if(!this._replaying) {
    this._replaying=!0,window.EventBus&&EventBus.emit("audio:ctaSfx");
    var e=this,t=this._buildReplaySplash();
    t.style.transition="opacity "+this.replayFadeMs+"ms ease",t.offsetWidth,t.style.opacity="1",setTimeout((function() {
      window.EventBus&&EventBus.emit("experience:restart"),e._riWipe(e._ri.logo,(function() {
        setTimeout((function() {
          e._riOpenBands()
        }),e.replayHoldMs)
      }))
    }),this.replayFadeMs+50)
  }
},EndingCredits.prototype._buildReplaySplash=function() {
  var e=/playcanvas|localhost/.test(window.location.href)?document.body:document.getElementById("playcanvas-wrapper")||document.body,t=document.createElement("div");
  t.id="custom-splash-wrapper",t.style.opacity="0";
  var i=document.createElement("div");
  i.id="custom-splash-logo",i.innerHTML=EndingCredits.INTRO_LOGO_SVG,t.appendChild(i);
  for(var n=i.querySelectorAll("svg path, svg polygon, svg polyline"),s=0;s<n.length;s++)n[s].style.fillOpacity="0";
  var a=document.createElement("div");
  a.id="custom-band-top",t.appendChild(a);
  var r=document.createElement("div");
  r.id="custom-band-bottom",t.appendChild(r);
  var o=document.createElement("div");
  o.id="custom-title-group";
  var l=document.createElement("div");
  l.id="custom-title",l.textContent="INTELLIGENCE\nAT PLANETARY SCALE";
  var c=document.createElement("div");
  c.id="custom-subtitle",c.textContent="Orchestrating the foundation of artificial intelligence\nfrom the edge of the atmosphere.",o.appendChild(l),o.appendChild(c),t.appendChild(o);
  var d=document.createElement("div");
  d.id="custom-headphones",d.innerHTML='<svg viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M39.5,18.1c0.4-0.6,0.5-1.5,0.2-2.5l0-0.2c-0.9-3.8-3.6-15.2-19.6-15.3v0c0,0,0,0,0,0s0,0,0,0v0C4,0.2,1.3,11.7,0.4,15.4l0,0.2c-0.3,1.1-0.2,1.9,0.2,2.5c0.1,0.1,0.1,0.1,0.2,0.2c-0.7,5.9,0.7,11.7,0.8,12l0.1,0c1.3,5,2.8,7.9,4.7,9c0.7,0.4,1.4,0.5,2,0.5c0.3,0,0.6,0,0.9-0.1c0.4,0.1,0.9,0.1,1.4,0.1c1.3,0,2.9-0.3,4.4-1.2c2.1-1.5,3-4.7,2.3-8.6c-0.7-3.8-3.1-8.3-6.8-9.1c-2.8-0.6-4.9,0.6-6,1.5l-0.3-3.4c0,0,0.1,0,0.1-0.1c0.1-0.1,0.2-0.3,0.3-0.5C5.2,12.5,8.4,5.2,20,5.2c11.6,0,14.8,7.3,15.5,13.3c0,0.2,0.1,0.3,0.3,0.5c0,0,0.1,0,0.1,0.1l-0.3,3.4c-1.1-0.9-3.2-2.1-6-1.5c-3.6,0.8-6.1,5.3-6.8,9.1c-0.7,3.9,0.1,7.1,2.3,8.6c1.4,1,3.1,1.2,4.4,1.2c0.5,0,1,0,1.4-0.1c0.3,0,0.6,0.1,0.9,0.1c0.7,0,1.3-0.1,2-0.5c1.9-1.1,3.4-4,4.7-9l0.1,0c0.1-0.2,1.5-6.1,0.8-12C39.4,18.3,39.4,18.2,39.5,18.1z M1.7,19c0.1,0,0.1,0,0.2,0l0.2,0c0.4,0.1,0.7,0.1,1,0.1c0,0,0,0,0,0c0,0,0.1,0,0.1,0l0.3,3.3c0,0.2-0.1,0.9,0.3,1.3c0.2,0.2,0.5,0.3,0.8,0.3c2.2-0.2,5.1,0.5,6.6,3.4c1.4,2.5,2.2,6.4,1.1,9c-0.3,0.7-0.7,1.2-1.3,1.6c1-1.6,1.2-4.3,0.3-7c-0.8-2.5-2.3-4.5-4-5.4c-0.9-0.4-1.7-0.5-2.5-0.3c-1.4,0.5-2.3,2-2.5,3.9C2,27.6,1.2,23.3,1.7,19z M9,38.5c-0.2,0.1-0.4,0.1-0.5,0.1c0,0,0,0,0,0l0,0c-0.4,0-0.8-0.1-1.2-0.3c-1.4-0.7-2.7-2.5-3.5-4.8c-1.1-3.3-0.5-6.6,1.3-7.2c0.2-0.1,0.4-0.1,0.6-0.1c0.4,0,0.7,0.1,1.1,0.3c1.4,0.7,2.7,2.5,3.5,4.8C11.4,34.6,10.8,37.9,9,38.5z M10.2,21.9c3.2,0.7,5.4,4.8,6,8.3c0.6,3.5-0.1,6.4-1.8,7.6c-0.9,0.6-1.8,0.9-2.7,1c0.7-0.5,1.2-1.1,1.5-2c1.2-2.9,0.3-7.1-1.2-9.8c-1.6-3-4.5-3.9-6.9-3.9C6.1,22.4,7.9,21.4,10.2,21.9z M20.1,4.2L20.1,4.2C20,4.2,20,4.2,20.1,4.2C20,4.2,20,4.2,20.1,4.2L20.1,4.2c-12.8,0-15.8,8.7-16.5,14c-0.1,0-0.2,0-0.4,0c-0.1,0-0.3,0-0.4-0.1c-0.2,0-0.7-0.2-1.1-0.2c-0.1-0.1-0.2-0.1-0.3-0.3c-0.3-0.4-0.3-1-0.1-1.8l0-0.2C2.2,12.1,4.8,1.2,20,1.2c15.3,0,17.8,10.9,18.7,14.5l0,0.2c0.2,0.8,0.1,1.4-0.1,1.8c-0.1,0.1-0.2,0.2-0.3,0.3c-0.4,0.1-0.9,0.2-1.1,0.2c-0.1,0-0.3,0.1-0.4,0.1c-0.1,0-0.3,0-0.4,0C35.9,12.9,32.8,4.2,20.1,4.2z M23.8,30.2c0.7-3.5,2.8-7.6,6-8.3c2.3-0.5,4.1,0.5,5.1,1.2c-2.4,0-5.3,1-6.9,3.9c-1.5,2.7-2.4,7-1.2,9.8c0.3,0.8,0.9,1.5,1.5,2c-0.9-0.1-1.8-0.4-2.7-1C23.9,36.6,23.2,33.7,23.8,30.2z M36.3,33.6c-0.7,2.2-2,4.1-3.5,4.8c-0.4,0.2-0.8,0.3-1.2,0.3l0,0c0,0,0,0,0,0c-0.2,0-0.4,0-0.5-0.1c-1.8-0.6-2.4-3.9-1.3-7.2c0.7-2.2,2-4.1,3.5-4.8c0.6-0.3,1.2-0.4,1.7-0.2C36.7,26.9,37.3,30.3,36.3,33.6z M37.7,29.3c-0.2-2-1.1-3.5-2.5-3.9c-0.8-0.3-1.6-0.2-2.5,0.3c-1.7,0.8-3.2,2.8-4,5.4c-0.9,2.8-0.7,5.4,0.3,7c-0.5-0.4-1-0.9-1.3-1.6c-1.1-2.6-0.2-6.4,1.1-9c1.4-2.5,3.8-3.4,5.9-3.4c0.3,0,0.5,0,0.8,0c0.3,0,0.6-0.1,0.8-0.3c0.4-0.4,0.3-1.1,0.3-1.3l0.3-3.3c0,0,0.1,0,0.1,0c0,0,0,0,0,0c0.3,0,0.6-0.1,1-0.1l0.2,0c0,0,0.1,0,0.2,0C38.8,23.3,38.1,27.6,37.7,29.3z"/></svg><div class="hp-text">Experience with headphones</div>',t.appendChild(d);
  var p=document.createElement("div");
  p.id="custom-cta",p.innerHTML='<span id="cta-label">INITIATE SYSTEM</span>',p.style.opacity="0",p.style.pointerEvents="none";
  var h=document.createElement("div");
  return h.id="custom-cta-slot",h.appendChild(p),o.appendChild(h),p.addEventListener("mouseenter",(function() {
    window.dispatchEvent(new CustomEvent("cta:hover"))
  })),p.addEventListener("mouseleave",(function() {
    window.dispatchEvent(new CustomEvent("cta:unhover"))
  })),p.addEventListener("click",this._riCtaClick.bind(this)),e.appendChild(t),this._riResize=function() {
    this._riDocked&&this._riDock(!1)
  }
  .bind(this),window.addEventListener("resize",this._riResize),this._ri= {
    wrap:t,logo:i,title:l,cta:p,ctaSlot:h
  },this._riDocked=!1,this._riClicked=!1,this._riCtaBuilt=!1,t
},EndingCredits.prototype._riOpenBands=function() {
  if(this._ri) {
    var e=this;
    this._ri.wrap.classList.add("bands-open"),setTimeout((function() {
      e._ri&&(e._ri.wrap.classList.add("loaded"),e._riDock(!0),setTimeout((function() {
        e._riAnimateTitle()
      }),200),setTimeout((function() {
        e._riAnimateCta()
      }),900))
    }),EndingCredits.RI_BAND_OPEN_MS+100)
  }
},EndingCredits.prototype._riDock=function(e) {
  if(this._ri) {
    var t=EndingCredits.OVERLAY_DEFAULTS,i=window.__overlayLogoMetrics||t,n=window.innerWidth<=(i.breakpoint||t.breakpoint),s=n?i.widthMobile||t.widthMobile:i.width||t.width,a=n?null!=i.topMobile?i.topMobile:t.topMobile:null!=i.top?i.top:t.top,r=EndingCredits.RI_DOCK_MS,o=this._ri.logo;
    if(!e)return o.style.transition="none",o.style.top=a+"px",o.style.width=s+"px",o.style.transform="translate(-50%, 0) translateZ(0)",void(this._riDocked=!0);
    var l=o.getBoundingClientRect();
    o.style.transition="none",o.style.top=a+"px",o.style.width=s+"px",o.style.transformOrigin="center center",o.style.transform="translate(-50%, 0) translateZ(0)";
    var c=o.getBoundingClientRect(),d=c.width>0?l.width/c.width:1,p=l.left+l.width/2-(c.left+c.width/2),h=l.top+l.height/2-(c.top+c.height/2);
    o.style.transform="translate(-50%, 0) translate("+p+"px, "+h+"px) scale("+d+") translateZ(0)",o.offsetWidth,o.style.transition="transform "+r+"ms cubic-bezier(0.25,0.1,0.25,1)",o.style.transform="translate(-50%, 0) translateZ(0)",this._riDocked=!0
  }
},EndingCredits.prototype._riAnimateTitle=function() {
  var e=this._ri&&this._ri.title;
  if(e&&window.gsap) {
    var t=e.textContent;
    e.textContent="";
    for(var i=[],n=0;n<t.length;n++)if("\n"!==t[n]) {
      var s=document.createElement("span");
      s.textContent=t[n],s.style.opacity="0",e.appendChild(s),i.push(s)
    }
    else e.appendChild(document.createElement("br"));
    i.slice().sort((function() {
      return Math.random()-.5
    })).forEach((function(e,t) {
      gsap.fromTo(e, {
        opacity:0,filter:"blur(12px)"
      }, {
        opacity:1,filter:"blur(0px)",duration:1.2,delay:.5+.06*t,ease:"expo.out"
      })
    }))
  }
},EndingCredits.prototype._riAnimateCta=function() {
  if(this._ri&&!this._riCtaBuilt) {
    var e=this._ri.cta,t=this._ri.ctaSlot,i=e&&e.querySelector("#cta-label");
    if(e&&t&&window.gsap) {
      this._riCtaBuilt=!0;
      var n=e.offsetHeight,s=e.offsetWidth;
      t.style.height=n+"px",e.style.transition="padding 0.3s ease",e.style.boxSizing="border-box",e.style.width=s+"px",e.style.overflow="visible",e.style.opacity="1";
      var a=window.TextScramble&&i?new TextScramble(i,1.5):null;
      i&&(i.textContent=""),gsap.set(e, {
        height:1
      });
      var r=!1;
      gsap.to(e, {
        height:n,duration:.18,ease:"power3.out",onUpdate:function() {
          !r&&parseFloat(e.style.height)>=.5*n&&(r=!0,a?a.setText("INITIATE SYSTEM"):i&&(i.textContent="INITIATE SYSTEM"))
        },onComplete:function() {
          gsap.set(e, {
            clearProps:"height"
          }),e.style.width="",t.style.height="",e.style.pointerEvents="auto"
        }
      })
    }
  }
},EndingCredits.prototype._riCtaClick=function() {
  if(this._ri&&!this._riClicked) {
    this._riClicked=!0;
    var e=this;
    this._ri.cta.classList.add("blink"),this._ri.wrap.classList.add("clicked"),window.dispatchEvent(new CustomEvent("chromatic:play")),window.dispatchEvent(new CustomEvent("experienceStart"));
    var t=EndingCredits.OVERLAY_DEFAULTS,i=1e3*((window.__overlayLogoMetrics||t).fadeSeconds||t.fadeSeconds);
    setTimeout((function() {
      e._riEnd()
    }),Math.max(i,1500)+200)
  }
},EndingCredits.prototype._riEnd=function() {
  this._riResize&&(window.removeEventListener("resize",this._riResize),this._riResize=null),this._ri&&this._ri.wrap&&this._ri.wrap.parentNode&&this._ri.wrap.parentNode.removeChild(this._ri.wrap),this._ri=null,this._replaying=!1
},EndingCredits.prototype._riWipe=function(e,t) {
  var i=e&&e.querySelector("svg"),n=i?Array.prototype.slice.call(i.querySelectorAll("path, polygon, polyline")):[],done=function() {
    if(t) {
      var e=t;
      t=null,e()
    }
  };
  if(i&&n.length) {
    n.sort((function(e,t) {
      return e.getBBox().x-t.getBBox().x
    }));
    var s=n.map((function(e) {
      return new Path2D(function(e) {
        var t=e.tagName.toLowerCase();if("polygon"===t||"polyline"===t) {
          for(var i=(e.getAttribute("points")||"").trim().split(/[\s,]+/),n="",s=0;s+1<i.length;s+=2)n+=(0===s?"M":"L")+i[s]+" "+i[s+1]+" ";return"polygon"===t&&(n+="Z"),n
        }
        return e.getAttribute("d")||""
      }
      (e))
    })),a=n.map((function(e) {
      var t=e.getBBox();return {
        x:t.x,y:t.y,w:t.width,h:t.height
      }
    })),r=n.map((function(e,t) {
      return t*EndingCredits.RI_STAGGER_MS
    })),o=(i.getAttribute("viewBox")||"0 0 155 28").split(/[\s,]+/),l=parseFloat(o[2])||155,c=parseFloat(o[3])||28,d=i.getBoundingClientRect(),p=window.devicePixelRatio||1,h=document.createElement("canvas");
    h.style.cssText="position:absolute;top:0;left:0;width:100%;height:100%;",h.width=Math.max(1,Math.round(d.width*p)),h.height=Math.max(1,Math.round(d.height*p)),e.appendChild(h);
    var u=h.getContext("2d"),reveal=function() {
      n.forEach((function(e) {
        e.style.fillOpacity="1"
      }))
    };
    if(!u)return h.parentNode.removeChild(h),n.forEach((function(e) {
      e.style.transition="fill-opacity 0.9s ease"
    })),reveal(),void setTimeout(done,1e3);
    var m=h.width/l,g=h.height/c,f=EndingCredits.RI_FEATHER,y=EndingCredits.RI_DRAW_MS,ease=function(e) {
      return(e=e<0?0:e>1?1:e)<.5?4*e*e*e:1-Math.pow(-2*e+2,3)/2
    },v=null,b=!1,finish=function() {
      b||(b=!0,reveal(),requestAnimationFrame((function() {
        h.parentNode&&h.parentNode.removeChild(h)
      })),done())
    },frame=function(e) {
      if(!b) {
        null===v&&(v=e);
        var t=e-v,i=!0;
        u.setTransform(1,0,0,1,0,0),u.clearRect(0,0,h.width,h.height),u.setTransform(m,0,0,g,0,0);
        for(var n=0;n<s.length;n++) {
          var o=(t-r[n])/y;
          if(o<1&&(i=!1),!(o<=0)) {
            var l=a[n];
            if(u.save(),u.clip(s[n]),o>=1)u.fillStyle="#ffffff",u.fill(s[n]);
            else {
              var c=l.x+ease(o)*(l.w+f),d=c-f;
              u.fillStyle="#ffffff",d>l.x&&u.fillRect(l.x-.5,l.y-.5,d-l.x+.5,l.h+1);
              var p=u.createLinearGradient(d,0,c,0);
              p.addColorStop(0,"rgba(255,255,255,1)"),p.addColorStop(1,"rgba(255,255,255,0)"),u.fillStyle=p,u.fillRect(d,l.y-.5,f,l.h+1)
            }
            u.restore()
          }
        }
        i?finish():requestAnimationFrame(frame)
      }
    };
    requestAnimationFrame(frame),setTimeout(finish,(n.length-1)*EndingCredits.RI_STAGGER_MS+y+600)
  }
  else done()
},EndingCredits.prototype._respGap=function(e) {
  return"clamp("+Math.round(.5*e)+"px, "+(e/11).toFixed(2)+"vw, "+e+"px)"
},EndingCredits.prototype._layoutFinal=function() {
  if(this._el) {
    if(this._el.logo&&(this._el.logo.style.bottom="calc(100% + "+this._respGap(this.logoGap)+")"),this._el.email) {
      this._el.email.style.top="calc(100% + "+this._respGap(this.emailGap)+")";
      var e=this.emailSize,t=Math.max(9,Math.round(.65*e)),i=(e/5).toFixed(2);
      this._el.email.style.fontSize="clamp("+t+"px, "+i+"vw, "+e+"px)"
    }
    this._el.replay&&(this._el.replay.style.bottom=this.replayBottomGap+"px")
  }
},EndingCredits.prototype._s=function(e) {
  return(e=e<0?0:e>1?1:e)*e*(3-2*e)
},EndingCredits.prototype._setLine=function(e,t) {
  e.style.opacity=t.toFixed(3)
},EndingCredits.prototype._apply=function(e) {
  if(this._el) {
    var t=Math.max(this.endProgress-this.startProgress,1e-4),i=(e-this.startProgress)/t;
    if(i<=0)return this._el.wrap.style.display="none",void(this._replayShown&&(this._replayShown=!1,this._scr&&cancelAnimationFrame(this._scr.frameRequest),this._el.replayText.textContent=""));
    this._el.wrap.style.display="block",i>1&&(i=1);
    var n=i/Math.max(this.bandsCloseAt,1e-4);
    n>1&&(n=1);
    var s=50*n;
    this._el.bandTop.style.height=s.toFixed(3)+"svh",this._el.bandBottom.style.height=s.toFixed(3)+"svh",this._el.dim.style.opacity=(this._s(i/(.4*this.bandsCloseAt))*this.dimAmount).toFixed(3);
    var a=Math.max(this.blurMaxProgress-this.startProgress,1e-4),r=this.blurIntensity*this._s((e-this.startProgress)/a);
    this._el.blur.style.backdropFilter=this._el.blur.style.webkitBackdropFilter="blur("+r.toFixed(2)+"px)";
    var o=this.fadeWidth,l=this._s((i-this.text1At)/o)-this._s((i-this.line1OutAt)/o),c=this._s((i-this.text2At)/o)-this._s((i-this.line2OutAt)/o),d=this._s((i-this.finalAt)/o);
    this._setLine(this._el.line1,l<0?0:l),this._setLine(this._el.line2,c<0?0:c);
    var p=d<0?0:d;
    this._setLine(this._el.final,p);
    var h=p>=.999?"auto":"none";
    this._el.logo&&(this._el.logo.style.pointerEvents=h),this._el.email&&(this._el.email.style.pointerEvents=h);
    var u=d<0?0:d;
    this._el.replay.style.opacity=u.toFixed(3),this._el.replay.style.pointerEvents=u>.02?"auto":"none",u>.5&&!this._replayShown?(this._replayShown=!0,this._scr?this._scr.setText(this._replayLabel):this._el.replayText.textContent=this._replayLabel):u<.05&&this._replayShown&&(this._replayShown=!1,this._scr&&cancelAnimationFrame(this._scr.frameRequest),this._el.replayText.textContent="")
  }
},EndingCredits.prototype._teardown=function() {
  this._onProgress&&window.EventBus&&EventBus.off("scroll:progress",this._onProgress),this._el&&this._el.wrap&&this._el.wrap.parentNode&&this._el.wrap.parentNode.removeChild(this._el.wrap),this._el=null,this._riEnd()
};
