var SceneManager=pc.createScript("sceneManager");

SceneManager.attributes.add("sceneRoots", {
  type:"entity",array:!0,title:"Scene Root Entities"
}),SceneManager.SEGMENTS=[ {
  name:"sceneSatellite",start:0,end:.14
}, {
  name:"sceneDiamondMap",start:.14,end:.28
}, {
  name:"sceneDatacenter",start:.28,end:.54,preloadNextAt:1
}, {
  name:"sceneChip",start:.54,end:.57,dropPrevAt:1
}, {
  name:"sceneUI",start:.57,end:.71,dropPrevAt:1,preloadNextAt:0
}, {
  name:"sceneCar",start:.71,end:.85
}, {
  name:"sceneEnding",start:.85,end:1,dropPrevAt:1
}],SceneManager.prototype.initialize=function() {
  this._scenes=[],this._activeIdx=-1,this._registerScenes(),EventBus.on("scene:goto",this._onGoto.bind(this)),EventBus.on("scroll:progress",this._onProgress.bind(this))
},SceneManager.prototype.postInitialize=function() {
  this._onProgress(0),this._beginWarmup()
},SceneManager.WARMUP_FRAMES_PER_STEP=3,SceneManager.WARMUP_DELAY_FRAMES=5,SceneManager.WARMUP_WALK_SHARE=.7,SceneManager.WARMUP_SETTLE_MS=2500,SceneManager.prototype._beginWarmup=function() {
  var e=[];
  SceneManager.SEGMENTS.forEach((function(t) {
    var n=t.end-t.start;e.push(t.start+.25*n,t.start+.75*n)
  })),this._warmPts=e,this._warmIdx=0,this._warmFrame=0,this._warmDelay=SceneManager.WARMUP_DELAY_FRAMES,this._warmCams=null,this._warmT0=performance.now(),window.__sceneWarmup=!0
},SceneManager.prototype.postUpdate=function() {
  if(this._warmSettleUntil) {
    var e=this._warmSettleUntil-performance.now(),t=SceneManager.WARMUP_WALK_SHARE;
    return this._emitWarmProgress(t+(1-t)*(1-Math.max(0,e)/SceneManager.WARMUP_SETTLE_MS)),void(e<=0&&(this._warmSettleUntil=0,this._fireWarmupDone()))
  }
  this._warmPts&&(this._warmDelay>0?this._warmDelay--:(this._warmCams||(this._warmCams=this.app.root.findComponents("camera").map((function(e) {
    var t=e.frustumCulling;return e.frustumCulling=!1, {
      cam:e,prev:t
    }
  }))),this._warmIdx>=this._warmPts.length?this._endWarmup():(this._warmEmitting=!0,EventBus.emit("scroll:progress",this._warmPts[this._warmIdx]),this._warmEmitting=!1,++this._warmFrame>=SceneManager.WARMUP_FRAMES_PER_STEP&&(this._warmFrame=0,this._warmIdx++),this._emitWarmProgress(SceneManager.WARMUP_WALK_SHARE*(this._warmIdx+this._warmFrame/SceneManager.WARMUP_FRAMES_PER_STEP)/this._warmPts.length))))
},SceneManager.prototype._emitWarmProgress=function(e) {
  window.dispatchEvent(new CustomEvent("warmup:progress", {
    detail:Math.max(0,Math.min(1,e))
  }))
},SceneManager.prototype._endWarmup=function() {
  this._warmPts=null;
  for(var e=0;e<this._warmCams.length;e++)this._warmCams[e].cam.frustumCulling=this._warmCams[e].prev;
  this._warmCams=null,window.__sceneWarmup=!1,EventBus.emit("scroll:progress",0),this._warmSettleUntil=performance.now()+SceneManager.WARMUP_SETTLE_MS
},SceneManager.prototype._fireWarmupDone=function() {
  window.__warmupDone=!0,this._emitWarmProgress(1),EventBus.emit("warmup:done"),window.dispatchEvent(new CustomEvent("warmup:done")),console.log("[SceneManager] warm-up done in "+Math.round(performance.now()-this._warmT0)+" ms (incl. "+SceneManager.WARMUP_SETTLE_MS+" ms settle)")
},SceneManager.prototype._registerScenes=function() {
  this.sceneRoots.forEach((function(e) {
    var t=e.name,n=t.charAt(0).toLowerCase()+t.slice(1),r=e.script&&e.script[n];r||console.error('[SceneManager] No script "'+n+'" on entity "'+t+'"'),e.enabled=!1,r&&r.init&&r.init(),this._scenes.push( {
      name:t,entity:e,script:r
    })
  }),this)
},SceneManager.prototype._onProgress=function(e) {
  if(!window.__sceneWarmup||this._warmEmitting) {
    for(var t=this._segmentIndexAt(e),n=SceneManager.SEGMENTS[t],r=n.end-n.start,a=r>0?(e-n.start)/r:0,s=a<(void 0!==n.dropPrevAt?n.dropPrevAt:.5)&&t>0?t-1:-1,i=a>=(void 0!==n.preloadNextAt?n.preloadNextAt:.5)&&t<this._scenes.length-1?t+1:-1,o=0;o<this._scenes.length;o++) {
      var c=o===t||o===s||o===i;
      this._scenes[o].entity.enabled!==c&&(this._scenes[o].entity.enabled=c)
    }
    if(t!==this._activeIdx) {
      var m=this._activeIdx>=0?this._scenes[this._activeIdx]:null,_=this._scenes[t];
      m&&m.script&&m.script.exit&&m.script.exit(),_&&_.script&&_.script.enter&&_.script.enter(),this._activeIdx=t,_&&EventBus.emit("scene:changed", {
        name:_.name,index:t
      })
    }
    for(var h=0;h<this._scenes.length;h++) {
      var p=this._scenes[h];
      p.entity.enabled&&p.script&&p.script.setProgress&&p.script.setProgress(e)
    }
  }
},SceneManager.prototype._onGoto=function(e) {
  var t=SceneManager.SEGMENTS,n="number"==typeof e?e:t.findIndex((function(t) {
    return t.name===(e.name||e)
  }));
  n<0||n>=t.length||EventBus.emit("scroll:setProgress",t[n].start)
},SceneManager.prototype._segmentIndexAt=function(e) {
  for(var t=SceneManager.SEGMENTS,n=0;n<t.length-1;n++)if(e>=t[n].start&&e<t[n].end)return n;
  return t.length-1
};
