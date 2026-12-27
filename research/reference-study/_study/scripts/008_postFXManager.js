var PostFXManager=pc.createScript("postFXManager");

PostFXManager.attributes.add("cameraEntity", {
  type:"entity",title:"Camera Entity"
}),PostFXManager.PRESETS= {
  SceneSatellite: {
    bloomThreshold:.4,bloomIntensity:.8,vignetteInner:.5,vignetteOuter:1
  },SceneDiamond: {
    bloomThreshold:.2,bloomIntensity:1.4,vignetteInner:.4,vignetteOuter:.9
  },SceneMap: {
    bloomThreshold:.6,bloomIntensity:.4,vignetteInner:.3,vignetteOuter:.8
  },SceneDatacenter: {
    bloomThreshold:.3,bloomIntensity:1,vignetteInner:.6,vignetteOuter:1
  },SceneChip: {
    bloomThreshold:.25,bloomIntensity:1.2,vignetteInner:.5,vignetteOuter:1
  },SceneUI: {
    bloomThreshold:.5,bloomIntensity:.5,vignetteInner:.2,vignetteOuter:.7
  },SceneCar: {
    bloomThreshold:.35,bloomIntensity:.9,vignetteInner:.4,vignetteOuter:.9
  },SceneEnding: {
    bloomThreshold:.2,bloomIntensity:1.6,vignetteInner:.5,vignetteOuter:1
  }
},PostFXManager.prototype.initialize=function() {
  this._cam=this.cameraEntity||this.entity,this._proxy= {
    
  },this._effects= {
    
  },this._resolveEffects(),EventBus.on("postfx:set",this._set.bind(this)),EventBus.on("postfx:tween",this._tween.bind(this)),EventBus.on("scene:changed",function(t) {
    var e=PostFXManager.PRESETS[t.name];e&&this._tween( {
      preset:e,duration:.9
    })
  }
  .bind(this))
},PostFXManager.prototype._resolveEffects=function() {
  if(this._cam.script) {
    ["bloom","vignette","ssao","colorAdjust","chromaticAberration"].forEach((function(t) {
      this._cam.script[t]&&(this._effects[t]=this._cam.script[t])
    }),this)
  }
},PostFXManager.prototype._applyProxy=function() {
  var t=this._proxy;
  this._effects.bloom&&(void 0!==t.bloomThreshold&&(this._effects.bloom.bloomThreshold=t.bloomThreshold),void 0!==t.bloomIntensity&&(this._effects.bloom.bloomIntensity=t.bloomIntensity)),this._effects.vignette&&(void 0!==t.vignetteInner&&(this._effects.vignette.darkness=t.vignetteInner),void 0!==t.vignetteOuter&&(this._effects.vignette.offset=t.vignetteOuter))
},PostFXManager.prototype._set=function(t) {
  Object.assign(this._proxy,t),this._applyProxy()
},PostFXManager.prototype._tween=function(t) {
  var e=this,n=Object.assign( {
    
  },t.preset);
  gsap.to(this._proxy,Object.assign(n, {
    duration:t.duration||.8,ease:t.ease||"power2.inOut",onUpdate:function() {
      e._applyProxy()
    }
  }))
};
