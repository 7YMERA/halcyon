var LightManager=pc.createScript("lightManager");

LightManager.attributes.add("shots", {
  type:"json",array:!0,title:"Light Shots",description:"One row per hero-shot light. Pick the light and set the scroll band it is lit through.",schema:[ {
    name:"light",type:"entity",title:"Light Entity"
  }, {
    name:"start",type:"number",default:0,min:0,max:1,precision:4,title:"Start (progress)"
  }, {
    name:"end",type:"number",default:1,min:0,max:1,precision:4,title:"End (progress)"
  }, {
    name:"fade",type:"number",default:.02,min:0,max:.5,precision:4,title:"Fade (progress)"
  }, {
    name:"mul",type:"number",default:1,min:0,precision:3,title:"Intensity x"
  }]
}),LightManager.attributes.add("overrideDuration", {
  type:"number",default:.6,min:0,title:"Override Fade (s)",description:"Seconds for a light:set on/off tween when a shot is driven programmatically."
}),LightManager.prototype.initialize=function() {
  this._managed=[],this._lastProgress=0,this._register(),EventBus.on("scroll:progress",this._onProgress.bind(this)),EventBus.on("light:set",this._onSet.bind(this)),EventBus.on("light:reset",this._onReset.bind(this)),this.on("attr",(function() {
    this._rebuild()
  }),this),console.log("[LightManager] Ready. Managed lights:",this._managed.length)
},LightManager.prototype._rebuild=function() {
  var t= {
    
  };
  this._managed.forEach((function(e) {
    t[e.entity.getGuid()]=e
  })),this._managed=[],(this.shots||[]).forEach((function(e) {
    var n=e.light;if(n&&n.light) {
      var i=t[n.getGuid()];this._managed.push( {
        entity:n,light:n.light,baseIntensity:i?i.baseIntensity:n.light.intensity,shot:e,override:i?i.override:null
      })
    }
  }),this),this._onProgress(this._lastProgress)
},LightManager.prototype.postInitialize=function() {
  this._onProgress(0)
},LightManager.prototype._register=function() {
  (this.shots||[]).forEach((function(t) {
    var e=t.light;if(e) {
      var n=e.light;n?this._managed.push( {
        entity:e,light:n,baseIntensity:n.intensity,shot:t,override:null
      }):console.warn('[LightManager] Entity "'+e.name+'" has no light component — skipped.')
    }
  }),this)
},LightManager.prototype._onProgress=function(t) {
  this._lastProgress=t;
  for(var e=0;e<this._managed.length;e++) {
    var n=this._managed[e];
    if(!n.override) {
      var i=this._bandFactor(t,n.shot);
      this._applyFactor(n,i)
    }
  }
},LightManager.prototype._bandFactor=function(t,e) {
  if(t<=e.start||t>=e.end)return 0;
  var n=e.fade>0?e.fade:0;
  if(n<=0)return 1;
  var i=this._smooth((t-e.start)/n),r=this._smooth((e.end-t)/n);
  return Math.min(i,r)
},LightManager.prototype._applyFactor=function(t,e) {
  var n=void 0!==t.shot.mul&&null!==t.shot.mul?t.shot.mul:1;
  e<=1e-4?t.entity.enabled&&(t.entity.enabled=!1):(t.entity.enabled||(t.entity.enabled=!0),t.light.intensity=t.baseIntensity*n*e)
},LightManager.prototype._onSet=function(t) {
  if(t&&t.name) {
    var e=this._find(t.name);
    if(e) {
      var n=t.on?1:0,i=void 0!==t.duration?t.duration:this.overrideDuration,r=void 0!==t.intensity?t.intensity:e.baseIntensity;
      e.override&&e.override.tween&&e.override.tween.kill();
      var a= {
        factor:this._currentFactor(e)
      },apply=function() {
        a.factor<=1e-4?e.entity.enabled&&(e.entity.enabled=!1):(e.entity.enabled||(e.entity.enabled=!0),e.light.intensity=r*a.factor)
      };
      if(e.override= {
        tween:null,factor:a.factor
      },i<=0)return a.factor=n,apply(),void(e.override.factor=n);
      e.override.tween=gsap.to(a, {
        factor:n,duration:i,ease:"power2.inOut",onUpdate:function() {
          e.override.factor=a.factor,apply()
        }
      })
    }
    else console.warn('[LightManager] light:set unknown light "'+t.name+'"')
  }
},LightManager.prototype._onReset=function() {
  for(var t=0;t<this._managed.length;t++) {
    var e=this._managed[t];
    e.override&&e.override.tween&&e.override.tween.kill(),e.override=null
  }
},LightManager.prototype._smooth=function(t) {
  return(t=pc.math.clamp(t,0,1))*t*(3-2*t)
},LightManager.prototype._find=function(t) {
  for(var e=0;e<this._managed.length;e++)if(this._managed[e].entity.name===t)return this._managed[e];
  return null
},LightManager.prototype._currentFactor=function(t) {
  return t.override?t.override.factor:t.baseIntensity<=0?0:t.entity.enabled?t.light.intensity/t.baseIntensity:0
};
