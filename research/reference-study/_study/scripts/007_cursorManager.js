var CursorManager=pc.createScript("cursorManager");

CursorManager.attributes.add("lerpSpeed", {
  type:"number",default:12,title:"Decoration follow lerp speed"
}),CursorManager.attributes.add("orbitSize", {
  type:"number",default:120,title:"Orbit ring size (px)"
}),CursorManager.attributes.add("orbitSpinSeconds", {
  type:"number",default:6,title:"Orbit ring spin time (s)"
}),CursorManager.attributes.add("orbitLabel", {
  type:"string",default:"DRAG TO ROTATE",title:"Orbit ring label"
}),CursorManager.attributes.add("orbitScrambleSpeed", {
  type:"number",default:1,min:.05,max:3,precision:2,title:"Orbit label scramble speed (lower = slower)",description:"Decode/scramble speed of the DRAG TO ROTATE label as it resolves in (same effect as the scroll hint)."
}),CursorManager.attributes.add("orbitGrowSeconds", {
  type:"number",default:.45,min:.05,precision:2,title:"Orbit ring grow/shrink time (s)"
}),CursorManager.attributes.add("orbitStart", {
  type:"number",default:.44,min:0,max:1,precision:4,title:"Orbit cursor: progress START (ring grows in)"
}),CursorManager.attributes.add("orbitEnd", {
  type:"number",default:.46,min:0,max:1,precision:4,title:"Orbit cursor: progress END (ring shrinks out)"
}),CursorManager.attributes.add("hintStart", {
  type:"number",default:.01,min:0,max:1,precision:4,title:"Scroll hint: progress START"
}),CursorManager.attributes.add("hintEnd", {
  type:"number",default:.1,min:0,max:1,precision:4,title:"Scroll hint: progress END"
}),CursorManager.attributes.add("hintText", {
  type:"string",default:"SCROLL TO BEGIN ↓",title:"Scroll hint: text"
}),CursorManager.attributes.add("hintStartDelayMs", {
  type:"number",default:600,min:0,precision:0,title:"Scroll hint: show delay (ms)",description:'Wait this long after the hint window is entered before it scrambles in — e.g. 600ms of empty space at the very start (progress 0) before "SCROLL TO BEGIN" appears. Hiding stays immediate; a quick exit during the delay cancels the reveal.'
}),CursorManager.attributes.add("hintOffsetX", {
  type:"number",default:24,title:"Scroll hint: text offset right of cursor (px)"
}),CursorManager.attributes.add("hintScrambleSpeed", {
  type:"number",default:1,min:.05,max:3,precision:2,title:"Scroll hint: scramble speed (lower = slower)"
}),CursorManager.attributes.add("hintLerpSpeed", {
  type:"number",default:5,min:.5,max:30,precision:1,title:"Scroll hint: follow lerp speed (lower = more lag)"
}),CursorManager.prototype.initialize=function() {
  this._mx=0,this._my=0,this._x=0,this._y=0,this._hx=0,this._hy=0,this._style="default",this._orbitOn=!1,this._hintOn=!1,this._hintShowTimer=null,this._buildOrbit(),this._buildHint(),this._started=!1,this._lastP=0,window.addEventListener("experienceStart",function() {
    this._started=!0,this._updateHint(this._lastP)
  }
  .bind(this)),EventBus.on("experience:restart",function() {
    this._started=!1,this._updateHint(this._lastP)
  }
  .bind(this)),window.addEventListener("mousemove",this._onMove.bind(this)),EventBus.on("cursor:set",function(t) {
    this._style=t&&t.style
  }
  .bind(this)),EventBus.on("cursor:show",function() {
    this._style="default"
  }
  .bind(this)),EventBus.on("cursor:hide",function() {
    this._style="default"
  }
  .bind(this)),EventBus.on("scroll:progress",this._onProgress.bind(this))
},CursorManager.prototype._buildOrbit=function() {
  if(!document.getElementById("cursor-orbit-style")) {
    var t=document.createElement("style");
    t.id="cursor-orbit-style",t.textContent="@keyframes cursorOrbitSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }",document.head.appendChild(t)
  }
  var e=this.orbitSize,i=e/2-2,r=2*Math.PI*i,s=.125*r,n=.375*r,o=document.createElement("div");
  o.id="cursor-orbit",Object.assign(o.style, {
    position:"fixed",left:"0",top:"0",width:e+"px",height:e+"px",pointerEvents:"none",zIndex:"99999",willChange:"left, top"
  });
  var a=document.createElement("div");
  Object.assign(a.style, {
    position:"absolute",left:"0",top:"0",width:"100%",height:"100%",transformOrigin:"center",transform:"scale(0)",willChange:"transform"
  }),a.innerHTML='<svg width="'+e+'" height="'+e+'" viewBox="0 0 '+e+" "+e+'" style="display:block;transform-origin:center;mix-blend-mode:difference;animation:cursorOrbitSpin '+this.orbitSpinSeconds+'s linear infinite;"><circle cx="'+e/2+'" cy="'+e/2+'" r="'+i.toFixed(2)+'" fill="none" stroke="rgba(255,255,255,0.85)" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="'+n.toFixed(2)+" "+s.toFixed(2)+'" /></svg>';
  var h=document.createElement("div");
  Object.assign(h.style, {
    position:"absolute",top:"100%",left:"50%",transform:"translateX(-50%)",marginTop:"10px",whiteSpace:"nowrap",fontFamily:"'JetBrains Mono', monospace",fontWeight:"400",fontSize:"12px",letterSpacing:"0.15em",color:"#ffffff",mixBlendMode:"difference",opacity:"0"
  }),h.textContent="",o.appendChild(a),o.appendChild(h),document.body.appendChild(o),this._orbit=o,this._orbitRing=a,this._orbitLabel=h,this._orbitScramble=new TextScramble(h,this.orbitScrambleSpeed)
},CursorManager.prototype._buildHint=function() {
  if(!document.getElementById("cursor-hint-font")) {
    var t=document.createElement("style");
    t.id="cursor-hint-font",t.textContent='@import url("/_ext/fonts.googleapis.com/css2__a2a59586.css");#cursor-hint .dud { opacity: 0.55; }',document.head.appendChild(t)
  }
  var e=document.createElement("div");
  e.id="cursor-hint",Object.assign(e.style, {
    position:"fixed",left:"0",top:"0",pointerEvents:"none",zIndex:"99999",whiteSpace:"nowrap",transform:"translateY(-50%)",willChange:"left, top",fontFamily:"'JetBrains Mono', monospace",color:"#ffffff",fontWeight:"800",fontSize:"12px",textTransform:"uppercase",letterSpacing:"0.12em",lineHeight:"1.4"
  }),e.textContent="",document.body.appendChild(e),this._hint=e,this._hintScramble=new TextScramble(e,this.hintScrambleSpeed)
},CursorManager.prototype._onMove=function(t) {
  this._mx=t.clientX,this._my=t.clientY
},CursorManager.prototype._noCursor=function() {
  return void 0===this._mqCoarse&&(this._mqCoarse=window.matchMedia?window.matchMedia("(pointer: coarse)"):null),this._mqCoarse&&this._mqCoarse.matches||window.innerWidth<=768
},CursorManager.prototype._onProgress=function(t) {
  window.__sceneWarmup||(this._lastP=t,this._updateOrbit(t),this._updateHint(t))
},CursorManager.prototype._updateOrbit=function(t) {
  var e=!this._noCursor()&&t>=this.orbitStart&&t<=this.orbitEnd;
  if(e!==this._orbitOn&&(this._orbitOn=e,this._orbitRing)) {
    var i=this.orbitGrowSeconds;
    gsap.killTweensOf([this._orbitRing,this._orbitLabel]),this._orbitScrambleCall&&(this._orbitScrambleCall.kill(),this._orbitScrambleCall=null),e?(gsap.to(this._orbitRing, {
      scale:1,duration:i,ease:"back.out(1.7)"
    }),gsap.fromTo(this._orbitLabel, {
      opacity:0
    }, {
      opacity:1,duration:.3,delay:i,ease:"power2.out"
    }),this._orbitScramble&&(this._orbitScrambleCall=gsap.delayedCall(i,function() {
      this._orbitScramble.setText(this.orbitLabel)
    }
    .bind(this)))):(this._orbitScramble&&this._orbitScramble.setText(""),gsap.to(this._orbitLabel, {
      opacity:0,duration:i,ease:"power2.in"
    }),gsap.to(this._orbitRing, {
      scale:0,duration:i,delay:.05,ease:"power2.in"
    }))
  }
},CursorManager.prototype._updateHint=function(t) {
  if(this._hint) {
    var e=this._started&&!this._noCursor()&&t>=this.hintStart&&t<=this.hintEnd;
    if(e!==this._hintOn)if(this._hintOn=e,this._hintShowTimer&&(clearTimeout(this._hintShowTimer),this._hintShowTimer=null),e) {
      var i=Math.max(0,this.hintStartDelayMs||0);
      i<=0?this._hintScramble.setText(this.hintText):this._hintShowTimer=setTimeout(function() {
        this._hintShowTimer=null,this._hintOn&&this._hintScramble.setText(this.hintText)
      }
      .bind(this),i)
    }
    else this._hintScramble.setText("")
  }
},CursorManager.prototype.update=function(t) {
  (this._orbitOn||this._hintOn)&&this._noCursor()&&(this._updateOrbit(this._lastP),this._updateHint(this._lastP));
  var e=Math.min(1,this.lerpSpeed*t);
  if(this._x+=(this._mx-this._x)*e,this._y+=(this._my-this._y)*e,this._orbit) {
    var i=.5*this.orbitSize;
    this._orbit.style.left=this._x-i+"px",this._orbit.style.top=this._y-i+"px"
  }
  if(this._hint) {
    var r=Math.min(1,this.hintLerpSpeed*t);
    this._hx+=(this._mx-this._hx)*r,this._hy+=(this._my-this._hy)*r,this._hint.style.left=this._hx+this.hintOffsetX+"px",this._hint.style.top=this._hy+"px"
  }
};
