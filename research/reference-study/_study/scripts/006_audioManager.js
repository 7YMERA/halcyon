var AudioManager=pc.createScript("audioManager");

AudioManager.attributes.add("masterVolume", {
  type:"number",default:1,min:0,max:1
}),AudioManager.attributes.add("crossFadeDur", {
  type:"number",default:1.5,title:"Cross-fade duration (s)"
}),AudioManager.attributes.add("musicToggleFade", {
  type:"number",default:.6,min:0,precision:2,title:"Music toggle fade (s)",description:"Fade used when the overlay AUDIO button pauses/resumes the music."
}),AudioManager.attributes.add("ctaSfx", {
  type:"asset",assetType:"audio",title:"CTA click SFX",description:"One-shot fired on the loading CTA click (experienceStart / REPLAY). Empty = none."
}),AudioManager.attributes.add("ctaSfxVolume", {
  type:"number",default:1,min:0,max:1,precision:2,title:"CTA click SFX volume"
}),AudioManager.attributes.add("ringPulseSfx", {
  type:"asset",assetType:"audio",title:"Ring pulse SFX",description:"One-shot fired each time a ringPulse impulse fires. Empty = none."
}),AudioManager.attributes.add("ringPulseSfxVolume", {
  type:"number",default:1,min:0,max:1,precision:2,title:"Ring pulse SFX volume"
}),AudioManager.attributes.add("diamondEndSfx", {
  type:"asset",assetType:"audio",title:"Diamond-arrived SFX",description:"One-shot fired when diamondMover reaches its end progress. Empty = none."
}),AudioManager.attributes.add("diamondEndSfxVolume", {
  type:"number",default:1,min:0,max:1,precision:2,title:"Diamond-arrived SFX volume"
}),AudioManager.attributes.add("rackAppearSfx", {
  type:"asset",assetType:"audio",title:"Rack-appear SFX",description:"One-shot fired when a ScrollAppear transition starts (its Appear SFX event). Empty = none."
}),AudioManager.attributes.add("rackAppearSfxVolume", {
  type:"number",default:1,min:0,max:1,precision:2,title:"Rack-appear SFX volume"
}),AudioManager.attributes.add("computeCoreSfx", {
  type:"asset",assetType:"audio",title:"Compute-core SFX",description:"One-shot fired when textDataCenter reveals at its trigger progress. Empty = none."
}),AudioManager.attributes.add("computeCoreSfxVolume", {
  type:"number",default:1,min:0,max:1,precision:2,title:"Compute-core SFX volume"
}),AudioManager.attributes.add("textRackSfx", {
  type:"asset",assetType:"audio",title:"HudText rack SFX",description:'One-shot fired when a HudText with Appear SFX event "audio:textRack" reveals. Empty = none.'
}),AudioManager.attributes.add("textRackSfxVolume", {
  type:"number",default:1,min:0,max:1,precision:2,title:"HudText rack SFX volume"
}),AudioManager.attributes.add("textChipSfx", {
  type:"asset",assetType:"audio",title:"HudText chip SFX",description:'One-shot fired when a HudText with Appear SFX event "audio:textChip" reveals. Empty = none.'
}),AudioManager.attributes.add("textChipSfxVolume", {
  type:"number",default:1,min:0,max:1,precision:2,title:"HudText chip SFX volume"
}),AudioManager.attributes.add("quantumSfx", {
  type:"asset",assetType:"audio",title:"Quantum (cubes wave) SFX",description:'One-shot fired when the cubesTransition instance with Appear SFX event "audio:quantum" sweeps in. Empty = none.'
}),AudioManager.attributes.add("quantumSfxVolume", {
  type:"number",default:1,min:0,max:1,precision:2,title:"Quantum SFX volume"
}),AudioManager.attributes.add("quantumSfxFadeOut", {
  type:"number",default:.8,min:.02,precision:2,title:"Quantum SFX fade-out (s)",description:"How long the quantum loop takes to fade out when the wave leaves (longer = softer tail)."
}),AudioManager.attributes.add("quantumScrollPitch", {
  type:"number",default:2,min:1,max:4,precision:2,title:"Quantum · Scroll pitch (×)",description:"Max playback-speed multiplier the quantum loop reaches while the user scrolls hard. 1 = disabled (constant speed), 2 = up to double speed."
}),AudioManager.attributes.add("quantumScrollSensitivity", {
  type:"number",default:.5,min:.01,precision:3,title:"Quantum · Scroll sensitivity",description:"Scroll speed (progress units/sec) at which the pitch hits its max. Lower = reaches full speed-up with gentler scrolling."
}),AudioManager.attributes.add("scrambleSfx", {
  type:"asset",assetType:"audio",title:"Scramble-text SFX",description:"One-shot fired when any scramble text (textSatellite / diamondLabel / sceneText) starts decoding. Empty = none."
}),AudioManager.attributes.add("scrambleSfxVolume", {
  type:"number",default:1,min:0,max:1,precision:2,title:"Scramble-text SFX volume"
}),AudioManager.attributes.add("intelligentLayerSfx", {
  type:"asset",assetType:"audio",title:"IntelligentLayer SFX",description:"One-shot fired when intelligenceLayer text fades in. Empty = none."
}),AudioManager.attributes.add("intelligentLayerSfxVolume", {
  type:"number",default:1,min:0,max:1,precision:2,title:"IntelligentLayer SFX volume"
}),AudioManager.attributes.add("matrixGridSfx", {
  type:"asset",assetType:"audio",title:"MatrixGrid SFX",description:"One-shot fired when the matrixGrid veil bursts in (fade-in). Empty = none."
}),AudioManager.attributes.add("matrixGridSfxVolume", {
  type:"number",default:1,min:0,max:1,precision:2,title:"MatrixGrid SFX volume"
}),AudioManager.attributes.add("satelliteAichipSfx", {
  type:"asset",assetType:"audio",title:"Satellite AI-chip SFX (loop)",description:"Looping sound that plays while the cursor hovers the satellite AI-chip label (satellite-aichip). Empty = none."
}),AudioManager.attributes.add("satelliteAichipSfxVolume", {
  type:"number",default:1,min:0,max:1,precision:2,title:"Satellite AI-chip SFX volume"
}),AudioManager.attributes.add("satelliteAichipFadeOut", {
  type:"number",default:.8,min:.02,precision:2,title:"Satellite AI-chip SFX fade-out (s)",description:"How long the loop takes to fade out when the cursor leaves the label (longer = softer tail)."
}),AudioManager.attributes.add("stemMelody", {
  type:"asset",assetType:"audio",title:"Stem: Melody"
}),AudioManager.attributes.add("stemBass", {
  type:"asset",assetType:"audio",title:"Stem: Bass"
}),AudioManager.attributes.add("stemInstruments", {
  type:"asset",assetType:"audio",title:"Stem: Instruments"
}),AudioManager.attributes.add("stemVolume", {
  type:"number",default:.8,min:0,max:1,title:"Stems master volume",description:"Overall level for the stem music. Each stem plays at stemVolume × its per-band level × master volume."
}),AudioManager.attributes.add("stemFadeIn", {
  type:"number",default:2,min:0,precision:2,title:"Stems fade-in (s)",description:"Fade-in when the stems first start on the CTA click (mirrors Music fade-in)."
}),AudioManager.attributes.add("stemFadeDur", {
  type:"number",default:1.2,min:.01,precision:2,title:"Stem cross-fade (s)",description:"How long an individual stem takes to fade in/out when the scroll crosses between mix bands. Wall-clock, so it stays smooth at any scroll speed."
}),AudioManager.attributes.add("mixBands", {
  type:"json",array:!0,title:"Stem mix bands",description:'Each row = a scroll range and the level (0-1) of each stem within it. Set "scene" to a scene name (sceneSatellite, sceneDiamondMap, sceneDatacenter, sceneChip, sceneUI, sceneCar, sceneEnding) to auto-fill its start/end — OR leave scene blank and set start/end (progress 0-1) yourself for sub-scene control. Bands should tile the timeline; a gap holds the previous band. Empty = every stem full everywhere.',schema:[ {
    name:"scene",type:"string",default:"",title:"Scene name (auto-fills start/end; also labels the row)"
  }, {
    name:"start",type:"number",default:0,min:0,max:1,precision:4,title:"Start (progress, used if no scene)"
  }, {
    name:"end",type:"number",default:0,min:0,max:1,precision:4,title:"End (progress, used if no scene)"
  }, {
    name:"melody",type:"number",default:1,min:0,max:1,precision:2,title:"Melody level"
  }, {
    name:"bass",type:"number",default:1,min:0,max:1,precision:2,title:"Bass level"
  }, {
    name:"instruments",type:"number",default:1,min:0,max:1,precision:2,title:"Instruments level"
  }]
}),AudioManager.prototype.initialize=function() {
  this._currentTrack=null,this._trackTargetVol=0;
  var t=this.stemMelody||this.stemBass||this.stemInstruments||this.ctaSfx||this.ringPulseSfx||this.diamondEndSfx||this.rackAppearSfx||this.computeCoreSfx||this.textRackSfx||this.textChipSfx||this.quantumSfx||this.scrambleSfx||this.intelligentLayerSfx||this.matrixGridSfx||this.satelliteAichipSfx;
  !this.entity.sound&&t&&this.entity.addComponent("sound"),this._sound=this.entity.sound,this._sound||console.warn("[AudioManager] No Sound component on Managers entity."),this._musicStarted=!1,this._musicOn=!1,this._stemEnv= {
    gain:0
  },this._stemProgress=0,this._stemsPlaying=!1,this._lastTargets=null,this._prevScrollP=0,this._quantumPitch=1,this._buildStems(),this._buildMix(),this._buildCtaSfx(),this._buildRingPulseSfx(),this._buildDiamondEndSfx(),this._buildRackAppearSfx(),this._buildComputeCoreSfx(),this._buildTextRackSfx(),this._buildTextChipSfx(),this._buildQuantumSfx(),this._buildScrambleSfx(),this._buildIntelligentLayerSfx(),this._buildMatrixGridSfx(),this._buildSatelliteAichipSfx(),this._preloadStems(),EventBus.on("audio:play",this._play.bind(this)),EventBus.on("audio:stop",this._stop.bind(this)),EventBus.on("audio:sfx",this._sfx.bind(this)),EventBus.on("audio:volume",this._setMaster.bind(this)),EventBus.on("audio:toggleMusic",this._toggleMusic.bind(this)),EventBus.on("audio:ctaSfx",this._playCtaSfx.bind(this)),EventBus.on("audio:ringPulse",this._playRingPulseSfx.bind(this)),EventBus.on("audio:diamondEnd",this._playDiamondEndSfx.bind(this)),EventBus.on("audio:rackAppear",this._playRackAppearSfx.bind(this)),EventBus.on("audio:computeCore",this._playComputeCoreSfx.bind(this)),EventBus.on("audio:textRack",this._playTextRackSfx.bind(this)),EventBus.on("audio:textChip",this._playTextChipSfx.bind(this)),EventBus.on("audio:computeCoreStop",this._stopComputeCoreSfx.bind(this)),EventBus.on("audio:textRackStop",this._stopTextRackSfx.bind(this)),EventBus.on("audio:textChipStop",this._stopTextChipSfx.bind(this)),EventBus.on("audio:quantum",this._playQuantumSfx.bind(this)),EventBus.on("audio:quantumStop",this._stopQuantumSfx.bind(this)),EventBus.on("audio:scramble",this._playScrambleSfx.bind(this)),EventBus.on("audio:scrambleStop",this._stopScrambleSfx.bind(this)),EventBus.on("audio:intelligentlayer",this._playIntelligentLayerSfx.bind(this)),EventBus.on("audio:intelligentlayerStop",this._stopIntelligentLayerSfx.bind(this)),EventBus.on("audio:matrixgrid",this._playMatrixGridSfx.bind(this)),EventBus.on("audio:matrixgridStop",this._stopMatrixGridSfx.bind(this)),EventBus.on("audio:satelliteAichip",this._playSatelliteAichipSfx.bind(this)),EventBus.on("audio:satelliteAichipStop",this._stopSatelliteAichipSfx.bind(this)),EventBus.on("scroll:progress",function(t) {
    this._stemProgress=t
  }
  .bind(this)),this.on("attr",(function(t) {
    "mixBands"===t&&this._buildMix()
  }),this),this._onExperienceStart=this._startMusic.bind(this),window.addEventListener("experienceStart",this._onExperienceStart),this._onRestart=function() {
    this._musicStarted=!1,this._musicOn=!1,this._stopStems(),EventBus.emit("audio:musicState", {
      playing:!1
    })
  }
  .bind(this),EventBus.on("experience:restart",this._onRestart),this.on("destroy",(function() {
    window.removeEventListener("experienceStart",this._onExperienceStart),this._onRestart&&EventBus.off("experience:restart",this._onRestart)
  }),this)
},AudioManager.prototype._startMusic=function() {
  this._musicStarted||this._sound&&(this._musicStarted=!0,this._musicOn=!0,this._startStems(),this._playCtaSfx(),EventBus.emit("audio:musicState", {
    playing:!0
  }))
},AudioManager.CTA_SFX_KEY="cta_click",AudioManager.prototype._buildCtaSfx=function() {
  if(this._ctaSfxKey=null,this._sound&&this.ctaSfx) {
    var t=AudioManager.CTA_SFX_KEY;
    this._sound.slot(t)||this._sound.addSlot(t, {
      asset:this.ctaSfx.id,loop:!1,volume:1,autoPlay:!1,overlap:!0
    }),this._ctaSfxKey=t,this.ctaSfx.resource||this.app.assets.load(this.ctaSfx)
  }
},AudioManager.prototype._playCtaSfx=function() {
  if(!this._muted()&&this._sound&&this._ctaSfxKey) {
    var t=this._sound.slot(this._ctaSfxKey);
    t&&(t.volume=this.ctaSfxVolume*this.masterVolume,this._sound.play(this._ctaSfxKey))
  }
},AudioManager.RING_SFX_KEY="ring_pulse",AudioManager.prototype._buildRingPulseSfx=function() {
  if(this._ringSfxKey=null,this._sound&&this.ringPulseSfx) {
    var t=AudioManager.RING_SFX_KEY;
    this._sound.slot(t)||this._sound.addSlot(t, {
      asset:this.ringPulseSfx.id,loop:!1,volume:1,autoPlay:!1,overlap:!0
    }),this._ringSfxKey=t,this.ringPulseSfx.resource||this.app.assets.load(this.ringPulseSfx)
  }
},AudioManager.prototype._playRingPulseSfx=function() {
  if(!window.__sceneWarmup&&!this._muted()&&this._sound&&this._ringSfxKey) {
    var t=this._sound.slot(this._ringSfxKey);
    t&&(t.volume=this.ringPulseSfxVolume*this.masterVolume,this._sound.play(this._ringSfxKey))
  }
},AudioManager.DIAMOND_SFX_KEY="diamond_end",AudioManager.prototype._buildDiamondEndSfx=function() {
  if(this._diamondSfxKey=null,this._sound&&this.diamondEndSfx) {
    var t=AudioManager.DIAMOND_SFX_KEY;
    this._sound.slot(t)||this._sound.addSlot(t, {
      asset:this.diamondEndSfx.id,loop:!1,volume:1,autoPlay:!1,overlap:!0
    }),this._diamondSfxKey=t,this.diamondEndSfx.resource||this.app.assets.load(this.diamondEndSfx)
  }
},AudioManager.prototype._playDiamondEndSfx=function() {
  if(!window.__sceneWarmup&&!this._muted()&&this._sound&&this._diamondSfxKey) {
    var t=this._sound.slot(this._diamondSfxKey);
    t&&(t.volume=this.diamondEndSfxVolume*this.masterVolume,this._sound.play(this._diamondSfxKey))
  }
},AudioManager.RACK_SFX_KEY="rack_appear",AudioManager.prototype._buildRackAppearSfx=function() {
  if(this._rackSfxKey=null,this._sound&&this.rackAppearSfx) {
    var t=AudioManager.RACK_SFX_KEY;
    this._sound.slot(t)||this._sound.addSlot(t, {
      asset:this.rackAppearSfx.id,loop:!1,volume:1,autoPlay:!1,overlap:!0
    }),this._rackSfxKey=t,this.rackAppearSfx.resource||this.app.assets.load(this.rackAppearSfx)
  }
},AudioManager.prototype._playRackAppearSfx=function() {
  if(!window.__sceneWarmup&&!this._muted()&&this._sound&&this._rackSfxKey) {
    var t=this._sound.slot(this._rackSfxKey);
    t&&(t.volume=this.rackAppearSfxVolume*this.masterVolume,this._sound.play(this._rackSfxKey))
  }
},AudioManager.COMPUTE_SFX_KEY="compute_core",AudioManager.prototype._buildComputeCoreSfx=function() {
  if(this._computeSfxKey=null,this._sound&&this.computeCoreSfx) {
    var t=AudioManager.COMPUTE_SFX_KEY;
    this._sound.slot(t)||this._sound.addSlot(t, {
      asset:this.computeCoreSfx.id,loop:!1,volume:1,autoPlay:!1,overlap:!0
    }),this._computeSfxKey=t,this.computeCoreSfx.resource||this.app.assets.load(this.computeCoreSfx)
  }
},AudioManager.prototype._playComputeCoreSfx=function() {
  if(!window.__sceneWarmup&&!this._muted()&&this._sound&&this._computeSfxKey) {
    var t=this._sound.slot(this._computeSfxKey);
    t&&(gsap.killTweensOf(t),t.volume=this.computeCoreSfxVolume*this.masterVolume,this._sound.play(this._computeSfxKey))
  }
},AudioManager.prototype._stopComputeCoreSfx=function() {
  this._fadeStopSlot(this._computeSfxKey)
},AudioManager.TEXTRACK_SFX_KEY="text_rack",AudioManager.prototype._buildTextRackSfx=function() {
  if(this._textRackSfxKey=null,this._sound&&this.textRackSfx) {
    var t=AudioManager.TEXTRACK_SFX_KEY;
    this._sound.slot(t)||this._sound.addSlot(t, {
      asset:this.textRackSfx.id,loop:!1,volume:1,autoPlay:!1,overlap:!0
    }),this._textRackSfxKey=t,this.textRackSfx.resource||this.app.assets.load(this.textRackSfx)
  }
},AudioManager.prototype._playTextRackSfx=function() {
  if(!window.__sceneWarmup&&!this._muted()&&this._sound&&this._textRackSfxKey) {
    var t=this._sound.slot(this._textRackSfxKey);
    t&&(gsap.killTweensOf(t),t.volume=this.textRackSfxVolume*this.masterVolume,this._sound.play(this._textRackSfxKey))
  }
},AudioManager.prototype._stopTextRackSfx=function() {
  this._fadeStopSlot(this._textRackSfxKey)
},AudioManager.TEXTCHIP_SFX_KEY="text_chip",AudioManager.prototype._buildTextChipSfx=function() {
  if(this._textChipSfxKey=null,this._sound&&this.textChipSfx) {
    var t=AudioManager.TEXTCHIP_SFX_KEY;
    this._sound.slot(t)||this._sound.addSlot(t, {
      asset:this.textChipSfx.id,loop:!1,volume:1,autoPlay:!1,overlap:!0
    }),this._textChipSfxKey=t,this.textChipSfx.resource||this.app.assets.load(this.textChipSfx)
  }
},AudioManager.prototype._playTextChipSfx=function() {
  if(!window.__sceneWarmup&&!this._muted()&&this._sound&&this._textChipSfxKey) {
    var t=this._sound.slot(this._textChipSfxKey);
    t&&(gsap.killTweensOf(t),t.volume=this.textChipSfxVolume*this.masterVolume,this._sound.play(this._textChipSfxKey))
  }
},AudioManager.prototype._stopTextChipSfx=function() {
  this._fadeStopSlot(this._textChipSfxKey)
},AudioManager.QUANTUM_SFX_KEY="quantum",AudioManager.prototype._buildQuantumSfx=function() {
  if(this._quantumSfxKey=null,this._sound&&this.quantumSfx) {
    var t=AudioManager.QUANTUM_SFX_KEY;
    this._sound.slot(t)||this._sound.addSlot(t, {
      asset:this.quantumSfx.id,loop:!0,volume:1,autoPlay:!1,overlap:!1
    }),this._quantumSfxKey=t,this.quantumSfx.resource||this.app.assets.load(this.quantumSfx)
  }
},AudioManager.prototype._playQuantumSfx=function() {
  if(!window.__sceneWarmup&&!this._muted()&&this._sound&&this._quantumSfxKey) {
    var t=this._sound.slot(this._quantumSfxKey);
    t&&(gsap.killTweensOf(t),t.volume=0,this._sound.play(this._quantumSfxKey),gsap.to(t, {
      volume:this.quantumSfxVolume*this.masterVolume,duration:.12,ease:"power1.in"
    }))
  }
},AudioManager.prototype._stopQuantumSfx=function() {
  this._fadeStopSlot(this._quantumSfxKey,this.quantumSfxFadeOut)
},AudioManager.SCRAMBLE_SFX_KEY="scramble",AudioManager.prototype._buildScrambleSfx=function() {
  if(this._scrambleSfxKey=null,this._sound&&this.scrambleSfx) {
    var t=AudioManager.SCRAMBLE_SFX_KEY;
    this._sound.slot(t)||this._sound.addSlot(t, {
      asset:this.scrambleSfx.id,loop:!1,volume:1,autoPlay:!1,overlap:!1
    }),this._scrambleSfxKey=t,this.scrambleSfx.resource||this.app.assets.load(this.scrambleSfx)
  }
},AudioManager.prototype._playScrambleSfx=function() {
  if(!window.__sceneWarmup&&!this._muted()&&this._sound&&this._scrambleSfxKey) {
    var t=this._sound.slot(this._scrambleSfxKey);
    t&&(gsap.killTweensOf(t),t.volume=this.scrambleSfxVolume*this.masterVolume,this._sound.play(this._scrambleSfxKey))
  }
},AudioManager.prototype._stopScrambleSfx=function() {
  this._fadeStopSlot(this._scrambleSfxKey)
},AudioManager.INTELLIGENT_LAYER_SFX_KEY="intelligentlayer",AudioManager.prototype._buildIntelligentLayerSfx=function() {
  if(this._intelLayerSfxKey=null,this._sound&&this.intelligentLayerSfx) {
    var t=AudioManager.INTELLIGENT_LAYER_SFX_KEY;
    this._sound.slot(t)||this._sound.addSlot(t, {
      asset:this.intelligentLayerSfx.id,loop:!1,volume:1,autoPlay:!1,overlap:!1
    }),this._intelLayerSfxKey=t,this.intelligentLayerSfx.resource||this.app.assets.load(this.intelligentLayerSfx)
  }
},AudioManager.prototype._playIntelligentLayerSfx=function() {
  if(!window.__sceneWarmup&&!this._muted()&&this._sound&&this._intelLayerSfxKey) {
    var t=this._sound.slot(this._intelLayerSfxKey);
    t&&(gsap.killTweensOf(t),t.volume=this.intelligentLayerSfxVolume*this.masterVolume,this._sound.play(this._intelLayerSfxKey))
  }
},AudioManager.prototype._stopIntelligentLayerSfx=function() {
  this._fadeStopSlot(this._intelLayerSfxKey)
},AudioManager.MATRIX_GRID_SFX_KEY="matrixgrid",AudioManager.prototype._buildMatrixGridSfx=function() {
  if(this._matrixGridSfxKey=null,this._sound&&this.matrixGridSfx) {
    var t=AudioManager.MATRIX_GRID_SFX_KEY;
    this._sound.slot(t)||this._sound.addSlot(t, {
      asset:this.matrixGridSfx.id,loop:!1,volume:1,autoPlay:!1,overlap:!1
    }),this._matrixGridSfxKey=t,this.matrixGridSfx.resource||this.app.assets.load(this.matrixGridSfx)
  }
},AudioManager.prototype._playMatrixGridSfx=function() {
  if(!window.__sceneWarmup&&!this._muted()&&this._sound&&this._matrixGridSfxKey) {
    var t=this._sound.slot(this._matrixGridSfxKey);
    t&&(gsap.killTweensOf(t),t.volume=this.matrixGridSfxVolume*this.masterVolume,this._sound.play(this._matrixGridSfxKey))
  }
},AudioManager.prototype._stopMatrixGridSfx=function() {
  this._fadeStopSlot(this._matrixGridSfxKey)
},AudioManager.SATELLITE_AICHIP_SFX_KEY="satellite_aichip",AudioManager.prototype._buildSatelliteAichipSfx=function() {
  if(this._satAichipSfxKey=null,this._sound&&this.satelliteAichipSfx) {
    var t=AudioManager.SATELLITE_AICHIP_SFX_KEY;
    this._sound.slot(t)||this._sound.addSlot(t, {
      asset:this.satelliteAichipSfx.id,loop:!0,volume:1,autoPlay:!1,overlap:!1
    }),this._satAichipSfxKey=t,this.satelliteAichipSfx.resource||this.app.assets.load(this.satelliteAichipSfx)
  }
},AudioManager.prototype._playSatelliteAichipSfx=function() {
  if(!window.__sceneWarmup&&!this._muted()&&this._sound&&this._satAichipSfxKey) {
    var t=this._sound.slot(this._satAichipSfxKey);
    t&&(gsap.killTweensOf(t),t.volume=0,this._sound.play(this._satAichipSfxKey),gsap.to(t, {
      volume:this.satelliteAichipSfxVolume*this.masterVolume,duration:.12,ease:"power1.in"
    }))
  }
},AudioManager.prototype._stopSatelliteAichipSfx=function() {
  this._fadeStopSlot(this._satAichipSfxKey,this.satelliteAichipFadeOut)
},AudioManager.prototype._fadeStopSlot=function(t,e) {
  if(this._sound&&t) {
    var i=this._sound.slot(t);
    i&&(gsap.killTweensOf(i),gsap.to(i, {
      volume:0,duration:e>0?e:.12,ease:"power1.out",onComplete:function() {
        i.stop()
      }
    }))
  }
},AudioManager.prototype._toggleMusic=function() {
  this._sound&&(this._musicStarted?(this._musicOn=!this._musicOn,this._toggleStems(this._musicOn),this._toggleAmbient(this._musicOn),this._musicOn||this._stopAllSfx(),EventBus.emit("audio:musicState", {
    playing:this._musicOn
  })):this._startMusic())
},AudioManager.prototype._stopAllSfx=function() {
  for(var t=[this._ctaSfxKey,this._ringSfxKey,this._diamondSfxKey,this._rackSfxKey,this._computeSfxKey,this._textRackSfxKey,this._textChipSfxKey,this._quantumSfxKey,this._scrambleSfxKey,this._intelLayerSfxKey,this._matrixGridSfxKey,this._satAichipSfxKey],e=0;e<t.length;e++)this._fadeStopSlot(t[e])
},AudioManager.prototype._toggleAmbient=function(t) {
  if(this._sound&&this._currentTrack) {
    var e=this._sound.slot(this._currentTrack);
    if(e) {
      gsap.killTweensOf(e);
      var i=t?this._trackTargetVol||this.masterVolume:0;
      gsap.to(e, {
        volume:i,duration:this.musicToggleFade,ease:t?"power1.in":"power1.out"
      })
    }
  }
},AudioManager.STEMS=["melody","bass","instruments"],AudioManager.prototype._buildStems=function() {
  if(this._stems=null,this._sound) {
    for(var t= {
      melody:this.stemMelody,bass:this.stemBass,instruments:this.stemInstruments
    },e=[],i=0;i<AudioManager.STEMS.length;i++) {
      var s=AudioManager.STEMS[i],a=t[s];
      if(a) {
        var o="stem_"+s;
        this._sound.slot(o)||this._sound.addSlot(o, {
          asset:a.id,loop:!0,volume:0,autoPlay:!1,overlap:!1
        }),e.push( {
          name:s,key:o,slot:this._sound.slot(o),level:0
        })
      }
    }
    this._stems=e.length?e:null
  }
},AudioManager.prototype._preloadStems=function() {
  for(var t=[this.stemMelody,this.stemBass,this.stemInstruments],e=0;e<t.length;e++)t[e]&&!t[e].resource&&this.app.assets.load(t[e])
},AudioManager.prototype._buildMix=function() {
  for(var t=this.mixBands||[],e="undefined"!=typeof SceneManager&&SceneManager.SEGMENTS||[],i=[],s=0;s<t.length;s++) {
    var a=t[s];
    if(a) {
      var o=a.start,n=a.end;
      if(a.scene)for(var u=0;u<e.length;u++)if(e[u].name===a.scene) {
        o=e[u].start,n=e[u].end;
        break
      }
      o=pc.math.clamp(o||0,0,1),(n=pc.math.clamp(n||0,0,1))<=o||i.push( {
        start:o,end:n,levels: {
          melody:pc.math.clamp(void 0!==a.melody?a.melody:1,0,1),bass:pc.math.clamp(void 0!==a.bass?a.bass:1,0,1),instruments:pc.math.clamp(void 0!==a.instruments?a.instruments:1,0,1)
        }
      })
    }
  }
  i.sort((function(t,e) {
    return t.start-e.start
  })),this._mix=i
},AudioManager.prototype._targetsAt=function(t) {
  for(var e=this._mix||[],i=null,s=0;s<e.length;s++) {
    var a=e[s];
    if(t>=a.start&&t<a.end) {
      i=a.levels;
      break
    }
    s===e.length-1&&t>=a.end&&t>=a.start&&(i=a.levels)
  }
  return i?(this._lastTargets=i,i):this._lastTargets?this._lastTargets: {
    melody:1,bass:1,instruments:1
  }
},AudioManager.prototype._startStems=function() {
  if(this._stems) {
    var t=this._targetsAt(this._stemProgress);
    this._stemEnv.gain=0;
    for(var e=0;e<this._stems.length;e++) {
      var i=this._stems[e];
      i.level=t[i.name]||0,i.slot&&(i.slot.volume=0,this._sound.play(i.key))
    }
    this._stemsPlaying=!0,gsap.killTweensOf(this._stemEnv),gsap.to(this._stemEnv, {
      gain:1,duration:this.stemFadeIn,ease:"power1.inOut"
    })
  }
},AudioManager.prototype._toggleStems=function(t) {
  if(this._stems&&this._stemsPlaying) {
    gsap.killTweensOf(this._stemEnv);
    var e=this;
    if(t) {
      for(var i=0;i<this._stems.length;i++)this._stems[i].slot&&this._stems[i].slot.resume();
      gsap.to(this._stemEnv, {
        gain:1,duration:this.musicToggleFade,ease:"power1.in"
      })
    }
    else gsap.to(this._stemEnv, {
      gain:0,duration:this.musicToggleFade,ease:"power1.out",onComplete:function() {
        for(var t=0;t<e._stems.length;t++)e._stems[t].slot&&e._stems[t].slot.pause()
      }
    })
  }
},AudioManager.prototype._stopStems=function() {
  if(this._stems&&this._stemsPlaying) {
    var t=this;
    this._stemsPlaying=!1,gsap.killTweensOf(this._stemEnv),gsap.to(this._stemEnv, {
      gain:0,duration:this.musicToggleFade,ease:"power1.out",onComplete:function() {
        for(var e=0;e<t._stems.length;e++)t._stems[e].slot&&t._stems[e].slot.stop()
      }
    })
  }
},AudioManager.prototype.update=function(t) {
  if(this._updateQuantumPitch(t),this._stems&&this._stemsPlaying)for(var e=this._targetsAt(this._stemProgress),i=Math.max(.001,this.stemFadeDur),s=1-Math.exp(-t/i),a=this.stemVolume*this.masterVolume*this._stemEnv.gain,o=0;o<this._stems.length;o++) {
    var n=this._stems[o];
    n.level+=((e[n.name]||0)-n.level)*s,n.slot&&(n.slot.volume=n.level*a)
  }
},AudioManager.prototype._updateQuantumPitch=function(t) {
  var e=this._stemProgress-this._prevScrollP;
  if(this._prevScrollP=this._stemProgress,this._sound&&this._quantumSfxKey) {
    var i=this._sound.slot(this._quantumSfxKey);
    if(i) {
      var s=this.quantumScrollPitch;
      if(s<=1)return i.isPlaying&&(i.pitch=1),void(this._quantumPitch=1);
      var a=window.__sceneWarmup?0:Math.abs(e)/Math.max(t,1e-4),o=Math.max(1e-4,this.quantumScrollSensitivity),n=1+pc.math.clamp(a/o,0,1)*(s-1),u=1-Math.exp(-t/.1);
      this._quantumPitch+=(n-this._quantumPitch)*u,i.isPlaying&&(i.pitch=this._quantumPitch)
    }
  }
},AudioManager.prototype._muted=function() {
  return this._musicStarted&&!this._musicOn
},AudioManager.prototype._play=function(t) {
  if(!window.__sceneWarmup&&this._sound&&this._currentTrack!==t.track) {
    var e=this._sound.slot(t.track),i=void 0!==t.fadeIn?t.fadeIn:this.crossFadeDur,s=(void 0!==t.volume?t.volume:1)*this.masterVolume;
    if(e) {
      this._currentTrack&&this._stop( {
        fadeOut:.5*i
      }),this._currentTrack=t.track,this._trackTargetVol=s,e.volume=0,this._sound.play(t.track);
      var a=this._muted()?0:s;
      gsap.to(e, {
        volume:a,duration:i,ease:"power1.inOut"
      })
    }
    else console.warn('[AudioManager] No slot named "'+t.track+'"')
  }
},AudioManager.prototype._stop=function(t) {
  if(this._sound&&this._currentTrack) {
    var e=this._sound.slot(this._currentTrack),i=t&&void 0!==t.fadeOut?t.fadeOut:this.crossFadeDur;
    this._currentTrack;
    this._currentTrack=null,e&&gsap.to(e, {
      volume:0,duration:i,ease:"power1.inOut",onComplete:function() {
        e.stop()
      }
    })
  }
},AudioManager.prototype._sfx=function(t) {
  if(!window.__sceneWarmup&&!this._muted()&&this._sound) {
    var e=this._sound.slot(t.name);
    e?(void 0!==t.volume&&(e.volume=t.volume*this.masterVolume),this._sound.play(t.name)):console.warn('[AudioManager] No SFX slot "'+t.name+'"')
  }
},AudioManager.prototype._setMaster=function(t) {
  this.masterVolume=Math.max(0,Math.min(1,t.value))
};
