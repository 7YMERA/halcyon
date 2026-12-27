var ScrollManager=pc.createScript("scrollManager");

ScrollManager.attributes.add("totalScrollPx", {
  type:"number",default:24e3,title:"Total scroll (px) for full 0→1 range (non-stretched pace)"
}),ScrollManager.attributes.add("touchScrollPx", {
  type:"number",default:4e3,min:0,title:"Touch scroll (px) for full 0→1 range (mobile)",description:"Finger-travel px for the whole 0→1 timeline on touch devices. Much smaller than the wheel value since a swipe is only a few hundred px. 0 = reuse Total scroll (px)."
}),ScrollManager.attributes.add("lerpSpeed", {
  type:"number",default:.1,title:"Smoothing factor (0=none, 1=instant)"
}),ScrollManager.attributes.add("keyStep", {
  type:"number",default:.12,title:"Arrow key progress increment"
}),ScrollManager.attributes.add("introGate", {
  type:"boolean",default:!0,title:"Intro gate (hold until satellite in view)",description:"After STEP INTO TIME, hold the timeline at 0 (camera stays put) while scroll flies the satellite in. Real scrolling begins once the satellite reaches its in-view pose. Turn off to let scroll move everything immediately."
}),ScrollManager.attributes.add("introScrollPx", {
  type:"number",default:1200,min:1,title:"Intro scroll (px) for the fly-in",description:"How much scrolling flies the satellite fully in while the timeline is held. Lower = it arrives with less scrolling."
}),ScrollManager.attributes.add("stretchBands", {
  type:"json",array:!0,title:"Scroll-stretch bands",schema:[ {
    name:"name",type:"string",default:"",title:"Label (for your reference only)"
  }, {
    name:"start",type:"number",default:0,min:0,max:1,precision:4,title:"Band start (progress)"
  }, {
    name:"end",type:"number",default:0,min:0,max:1,precision:4,title:"Band end (progress)"
  }, {
    name:"factor",type:"number",default:2,min:1,max:10,title:"Stretch factor (1 = off)"
  }]
}),ScrollManager.attributes.add("snapEnabled", {
  type:"boolean",default:!0,title:"Snap to Hero Points"
}),ScrollManager.attributes.add("snapPoints", {
  type:"number",array:!0,default:[.46,.54],title:"Snap Points (hero progress values)"
}),ScrollManager.attributes.add("snapRange", {
  type:"number",default:.02,min:0,precision:4,title:"Snap Range (± progress; how near a point pulls in)"
}),ScrollManager.attributes.add("snapDelay", {
  type:"number",default:.15,min:0,precision:3,title:"Snap Idle Delay (sec after scrolling stops)"
}),ScrollManager.prototype.initialize=function() {
  this._recomputeStretch(),this._targetRaw=this._progressToRaw(0),this._currentRaw=this._targetRaw,this._touchY=0,this._idleTime=0,this._snapped=!1,this._gate="locked",this._introT=0,this._introTarget=0,this._introDone=!1,this._wheelFn=this._onWheel.bind(this),this._keyFn=this._onKey.bind(this),window.addEventListener("wheel",this._wheelFn, {
    passive:!1
  }),window.addEventListener("keydown",this._keyFn),this._initTouch(),this.on("attr",(function(t) {
    if("stretchBands"===t) {
      var e=this._rawToProgress(this._currentRaw);this._recomputeStretch(),this._currentRaw=this._targetRaw=this._progressToRaw(e)
    }
  }),this),EventBus.on("scroll:setProgress",function(t) {
    var e=pc.math.clamp(t,0,1);this._targetRaw=this._progressToRaw(e),this._currentRaw=this._targetRaw,EventBus.emit("scroll:progress",e)
  }
  .bind(this)),this._onExperienceStart=function() {
    this._introDone||(this.introGate?(this._gate="hold",this._introT=0,this._introTarget=0,this._targetRaw=this._currentRaw=this._progressToRaw(0),EventBus.emit("scroll:intro",0),EventBus.emit("scroll:progress",0)):this._gate="open")
  }
  .bind(this),window.addEventListener("experienceStart",this._onExperienceStart),EventBus.on("experience:entered",function() {
    this._introT=this._introTarget=1,EventBus.emit("scroll:intro",1),this._openGate()
  }
  .bind(this)),EventBus.on("experience:restart",function() {
    this._gate="locked",this._introDone=!1,this._introT=0,this._introTarget=0,this._idleTime=0,this._snapped=!1,this._targetRaw=this._currentRaw=this._progressToRaw(0),EventBus.emit("scroll:intro",0),EventBus.emit("scroll:progress",0)
  }
  .bind(this))
},ScrollManager.prototype._feedIntro=function(t) {
  if(!(t<=0)) {
    var e=Math.max(1,this.introScrollPx),r=(1-this._introTarget)*e;
    if(t<=r)this._introTarget+=t/e;
    else {
      this._introTarget=1;
      var i=t-r;
      this._openGate(),this._targetRaw=pc.math.clamp(this._targetRaw+i/(this.totalScrollPx*this._S),0,1)
    }
  }
},ScrollManager.prototype._openGate=function() {
  "hold"===this._gate&&(this._gate="open",this._introDone=!0,EventBus.emit("scroll:intro",1))
},ScrollManager.prototype._recomputeStretch=function() {
  for(var t=this.stretchBands||[],e=[],r=0;r<t.length;r++) {
    var i=t[r];
    if(i) {
      var n=pc.math.clamp(i.start,0,1),s=pc.math.clamp(i.end,0,1),a=Math.max(1,i.factor||1);
      s>n&&a>1&&e.push( {
        start:n,end:s,factor:a
      })
    }
  }
  e.sort((function(t,e) {
    return t.start-e.start
  }));
  for(var o=[],l=0,h=0;h<e.length;h++)e[h].start>=l&&(o.push(e[h]),l=e[h].end);
  var c=[],p=0,u=0;
  function push(t,e) {
    var r=t-p;
    c.push( {
      p0:p,p1:t,s0:u,s1:u+r*e,factor:e
    }),p=t,u+=r*e
  }
  for(var _=0;_<o.length;_++)o[_].start>p&&push(o[_].start,1),push(o[_].end,o[_].factor);
  p<1&&push(1,1),this._segs=c,this._S=u||1
},ScrollManager.prototype._rawToProgress=function(t) {
  for(var e=t*this._S,r=this._segs,i=0;i<r.length;i++) {
    var n=r[i];
    if(e<=n.s1||i===r.length-1)return n.p0+(e-n.s0)/n.factor
  }
  return 1
},ScrollManager.prototype._progressToRaw=function(t) {
  for(var e=this._segs,r=0;r<e.length;r++) {
    var i=e[r];
    if(t<=i.p1||r===e.length-1)return(i.s0+(t-i.p0)*i.factor)/this._S
  }
  return 1
},ScrollManager.prototype._onInput=function() {
  this._idleTime=0,this._snapped=!1
},ScrollManager.prototype._onWheel=function(t) {
  if(t.preventDefault(),"locked"!==this._gate) {
    var e=t.deltaY;
    if(1===t.deltaMode&&(e*=18),2===t.deltaMode&&(e*=window.innerHeight),"hold"===this._gate)return this._feedIntro(e),void this._onInput();
    this._targetRaw=pc.math.clamp(this._targetRaw+e/(this.totalScrollPx*this._S),0,1),this._onInput()
  }
},ScrollManager.prototype._onKey=function(t) {
  var e=0;
  if("ArrowDown"===t.key||"PageDown"===t.key)e=1;
  else {
    if("ArrowUp"!==t.key&&"PageUp"!==t.key)return;
    e=-1
  }
  if("locked"!==this._gate) {
    if("hold"===this._gate)return this._feedIntro(e*this.introScrollPx*.5),void this._onInput();
    var r=this.keyStep/this._S;
    this._targetRaw=pc.math.clamp(this._targetRaw+e*r,0,1),this._onInput()
  }
},ScrollManager.prototype._initTouch=function() {
  var t=this;
  window.addEventListener("touchstart",(function(e) {
    t._touchY=e.touches[0].clientY
  }), {
    passive:!0
  }),window.addEventListener("touchmove",(function(e) {
    var r=t._touchY-e.touches[0].clientY;if(t._touchY=e.touches[0].clientY,"locked"!==t._gate) {
      if("hold"===t._gate)return t._feedIntro(r),void t._onInput();var i=t.touchScrollPx>0?t.touchScrollPx:t.totalScrollPx;t._targetRaw=pc.math.clamp(t._targetRaw+r/(i*t._S),0,1),t._onInput()
    }
  }), {
    passive:!0
  })
},ScrollManager.prototype._nearestSnap=function(t) {
  if(!this.snapPoints)return null;
  for(var e=null,r=this.snapRange,i=0;i<this.snapPoints.length;i++) {
    var n=Math.abs(this.snapPoints[i]-t);
    n<=r&&(r=n,e=this.snapPoints[i])
  }
  return e
},ScrollManager.prototype.update=function(t) {
  if(!window.__sceneWarmup)if("locked"!==this._gate) {
    if("hold"===this._gate) {
      var e=1-Math.pow(1-this.lerpSpeed,60*t);
      return this._introT+=(this._introTarget-this._introT)*e,this._introTarget-this._introT<5e-4&&(this._introT=this._introTarget),EventBus.emit("scroll:intro",this._introT),void EventBus.emit("scroll:progress",0)
    }
    if(this._idleTime+=t,this.snapEnabled&&!this._snapped&&this._idleTime>=this.snapDelay) {
      var r=this._nearestSnap(this._rawToProgress(this._targetRaw));
      null!==r&&(this._targetRaw=this._progressToRaw(r)),this._snapped=!0
    }
    var i=1-Math.pow(1-this.lerpSpeed,60*t);
    this._currentRaw+=(this._targetRaw-this._currentRaw)*i,Math.abs(this._currentRaw-this._targetRaw)<1e-6&&(this._currentRaw=this._targetRaw),EventBus.emit("scroll:progress",this._rawToProgress(this._currentRaw))
  }
  else EventBus.emit("scroll:progress",0)
},ScrollManager.prototype.destroy=function() {
  window.removeEventListener("wheel",this._wheelFn),window.removeEventListener("keydown",this._keyFn),this._onExperienceStart&&window.removeEventListener("experienceStart",this._onExperienceStart)
};
