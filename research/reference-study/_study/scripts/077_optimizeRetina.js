var OptimizeRetina=pc.createScript("optimizeRetina");

OptimizeRetina.attributes.add("maxDpr", {
  type:"number",default:2,min:1,max:3,precision:2,title:"Max Pixel Ratio",description:"Quality ceiling. 2 is the sweet spot: DPR 3 phones cannot show the difference but pay 2.25× the pixels."
}),OptimizeRetina.attributes.add("minDpr", {
  type:"number",default:1,min:.5,max:2,precision:2,title:"Min Pixel Ratio",description:"Adaptive floor. Below 1.0 the image goes soft on standard screens — only lower this if weak devices still cannot hold 1.0."
}),OptimizeRetina.attributes.add("adaptive", {
  type:"boolean",default:!0,title:"Adaptive Scaling",description:"Step resolution down/up at runtime based on measured frame times."
}),OptimizeRetina.attributes.add("debug", {
  type:"boolean",default:!1,title:"Debug Logs"
}),OptimizeRetina.DOWN_MS=21,OptimizeRetina.UP_MS=17,OptimizeRetina.WINDOW=90,OptimizeRetina.MIN_SAMPLES=OptimizeRetina.WINDOW,OptimizeRetina.DOWN_COOLDOWN=1200,OptimizeRetina.UP_COOLDOWN=6e3,OptimizeRetina.UP_FAIL_MS=8e3,OptimizeRetina.UP_IDLE_MS=1500,OptimizeRetina.SETTLE_MIN_SAMPLES=45,OptimizeRetina.SETTLE_DOWN_COOLDOWN=300,OptimizeRetina.STORE_MAX_AGE_MS=864e5,OptimizeRetina.prototype.initialize=function() {
  this._gd=this.app.graphicsDevice,this._times=new Float64Array(OptimizeRetina.WINDOW),this._head=0,this._count=0,this._sinceEval=0,this._prevNow=0,this._lastChange=0,this._lastUp=-1e9;
  var i=window.devicePixelRatio||1;
  this._ceiling=Math.min(i,this.maxDpr);
  var t=pc.platform.mobile?3e6:46e5,e=window.innerWidth,n=window.innerHeight,s=this._ceiling;
  e*n*s*s>t&&(s=Math.sqrt(t/(e*n))),this._storeKey="optimizeRetina:"+(window.screen?screen.width+"x"+screen.height:"?")+"@"+(window.devicePixelRatio||1);
  try {
    var a=JSON.parse(localStorage.getItem(this._storeKey)||"null");
    a&&"number"==typeof a.dpr&&Date.now()-(a.t||0)<OptimizeRetina.STORE_MAX_AGE_MS&&(s=Math.min(s,a.dpr),this._ceiling=Math.min(this._ceiling,Math.max(a.dpr,this.minDpr)))
  }
  catch(i) {
    
  }
  s=Math.max(this.minDpr,Math.min(this._ceiling,s)),this._apply(s,"init"),this._onVisibility=function() {
    this._resetSamples()
  }
  .bind(this),document.addEventListener("visibilitychange",this._onVisibility),this._lastScrollP=-1,this._lastScrollMove=0,this._onScrollP=function(i) {
    Math.abs(i-this._lastScrollP)>5e-4&&(this._lastScrollP=i,this._lastScrollMove=performance.now())
  }
  .bind(this),window.EventBus&&EventBus.on("scroll:progress",this._onScrollP),this.on("destroy",(function() {
    document.removeEventListener("visibilitychange",this._onVisibility),window.EventBus&&this._onScrollP&&EventBus.off("scroll:progress",this._onScrollP)
  }),this)
},OptimizeRetina.prototype._apply=function(i,t) {
  if(i=Math.round(4*i)/4,this._gd.maxPixelRatio!==i) {
    if(this._gd.maxPixelRatio=i,this.app.resizeCanvas(),this._current=i,this._lastChange=performance.now(),this._resetSamples(),"init"!==t&&this._storeKey)try {
      localStorage.setItem(this._storeKey,JSON.stringify( {
        dpr:i,ceil:this._ceiling,t:Date.now()
      }))
    }
    catch(i) {
      
    }
    (this.debug||"init"===t)&&console.log("[optimizeRetina]",t,"| DPR",i.toFixed(2),"/",(window.devicePixelRatio||1).toFixed(2),"|",this._gd.width+"x"+this._gd.height,"("+(this._gd.width*this._gd.height/1e6).toFixed(1)+" MP)")
  }
},OptimizeRetina.prototype._resetSamples=function() {
  this._count=0,this._head=0,this._prevNow=0
},OptimizeRetina.prototype._median=function() {
  var i=this._count,t=Array.prototype.slice.call(this._times,0,i);
  return t.sort((function(i,t) {
    return i-t
  })),t[i>>1]
},OptimizeRetina.prototype.update=function() {
  if(this.adaptive)if(window.__sceneWarmup)this._resetSamples();
  else {
    var i=performance.now(),t=this._prevNow;
    if(this._prevNow=i,t) {
      var e=i-t;
      if(e<=0||e>250)this._resetSamples();
      else if(this._times[this._head]=e,this._head=(this._head+1)%OptimizeRetina.WINDOW,this._count<OptimizeRetina.WINDOW&&this._count++,!(++this._sinceEval<15)) {
        this._sinceEval=0;
        var n=!window.__warmupDone;
        if(n||this._lifted||(this._lifted=!0,this._lastChange=Math.max(this._lastChange,i)),!(this._count<(n?OptimizeRetina.SETTLE_MIN_SAMPLES:OptimizeRetina.MIN_SAMPLES))) {
          var s=this._median(),a=i-this._lastChange;
          if(s>OptimizeRetina.DOWN_MS&&a>(n?OptimizeRetina.SETTLE_DOWN_COOLDOWN:OptimizeRetina.DOWN_COOLDOWN)&&this._current>this.minDpr) {
            var o=Math.max(this.minDpr,this._current-.25);
            i-this._lastUp<OptimizeRetina.UP_FAIL_MS&&(this._ceiling=Math.min(this._ceiling,o)),this._apply(o,"down (median "+s.toFixed(1)+" ms)")
          }
          else if(s<=OptimizeRetina.UP_MS&&this._count>=OptimizeRetina.WINDOW&&a>OptimizeRetina.UP_COOLDOWN&&i-this._lastScrollMove>OptimizeRetina.UP_IDLE_MS) {
            var h=Math.min(this._ceiling,Math.min(window.devicePixelRatio||1,this.maxDpr)),r=this._current+.25;
            r<=h+.001&&(this._lastUp=i,this._apply(r,"up (median "+s.toFixed(1)+" ms)"))
          }
        }
      }
    }
  }
};
