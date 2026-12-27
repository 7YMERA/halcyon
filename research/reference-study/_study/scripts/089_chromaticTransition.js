var ChromaticTransition=pc.createScript("chromaticTransition");

ChromaticTransition.attributes.add("playDuration", {
  type:"number",default:.8,min:.05,max:10,precision:2,title:"Play Duration (s)",description:"Length of a manual (chromatic:play) run, in SECONDS. The event can override it per-trigger with { duration }."
}),ChromaticTransition.attributes.add("shape", {
  type:"number",default:0,enum:[ {
    Diamond:0
  }, {
    Square:1
  }, {
    Circle:2
  }],title:"Wipe Shape",description:"Shape of the growing falloff mask — falloffDiamond / falloffSquare / falloffCircle from the original."
}),ChromaticTransition.attributes.add("dispAmount", {
  type:"number",default:.1,min:-.5,max:.5,precision:3,title:"Displacement Amount",description:"Vertical UV displacement at full mask (fraction of screen). Negative pulls the frame the other way."
}),ChromaticTransition.attributes.add("dispRepeat", {
  type:"number",default:2,min:.1,max:20,precision:2,title:"Displacement Scale",description:"Spatial frequency of the displacement field (uDispRepeat in the original)."
}),ChromaticTransition.attributes.add("shiftSpeed", {
  type:"number",default:4,min:0,max:20,precision:2,title:"Field Shift Speed",description:"How fast the displacement field cycles (uShiftSpeed — the sin(r·2π + t·speed) evolution)."
}),ChromaticTransition.attributes.add("pulseAmount", {
  type:"number",default:.15,min:0,max:1,precision:2,title:"Field Pulse",description:"Breathing of the field scale over time (uPulseAmount)."
}),ChromaticTransition.attributes.add("maxDistort", {
  type:"number",default:1.6,min:0,max:5,precision:2,title:"Max Chroma Distort",description:"Barrel-distortion strength of the spectral smear (uMaxDistort)."
}),ChromaticTransition.attributes.add("distortRange", {
  type:"vec2",default:[.2,1.5],title:"Chroma Edge Range",description:"smoothstep(x, y, |screen pos|) edge weighting — the smear is strongest at the frame edges, calm at the centre (uDistortRange)."
}),ChromaticTransition.attributes.add("noiseRepeat", {
  type:"number",default:3,min:.1,max:20,precision:2,title:"Chroma Noise Scale",description:"Spatial frequency of the noise that breaks up the chroma mask (uNoiseRepeat)."
}),ChromaticTransition.attributes.add("mosaicStrength", {
  type:"number",default:1,min:0,max:1,precision:2,title:"Mosaic · Strength",description:"0 = no tiles (pure warp, the previous look). 1 = full animated tile mosaic inside the sweep."
}),ChromaticTransition.attributes.add("mosaicCells", {
  type:"number",default:22,min:2,max:100,precision:0,title:"Mosaic · Tiles Across",description:"How many square tiles fit across the screen width. Tiles are always square (aspect-corrected)."
}),ChromaticTransition.attributes.add("mosaicJitter", {
  type:"number",default:.5,min:0,max:2,precision:2,title:"Mosaic · Tile Jitter",description:'How far a popped tile displaces the image it samples, in tile widths — the "tiles breaking loose" offset.'
}),ChromaticTransition.attributes.add("mosaicFlicker", {
  type:"number",default:6,min:0,max:30,precision:1,title:"Mosaic · Flicker Speed",description:"How fast individual tiles cycle in/out while the sweep passes over them."
}),ChromaticTransition.attributes.add("mosaicLine", {
  type:"number",default:.12,min:0,max:.5,precision:3,title:"Mosaic · Edge Thickness",description:"Thickness of the glowing tile borders (fraction of a tile). 0 = no borders."
}),ChromaticTransition.attributes.add("mosaicLineColor", {
  type:"rgb",default:[1,1,1],title:"Mosaic · Edge Colour",description:"Colour of the tile borders (uEdgeColor in the cube material). White reads as bloom in the LDR pipeline."
}),ChromaticTransition.attributes.add("mosaicRound", {
  type:"number",default:.45,min:0,max:1,precision:2,title:"Mosaic · Corner Rounding",description:"0 = sharp square tiles, 1 = fully round (circular) tiles. The rounded outline is per-tile with a gutter, so it never reads as a continuous grid."
}),ChromaticTransition.attributes.add("mosaicBend", {
  type:"number",default:.6,min:0,max:2,precision:2,title:"Mosaic · Lattice Bend",description:"Low-frequency warp of the tile lattice (in tile widths). Curves the rows/columns so the tiling never looks like a straight pixel grid. 0 = rigid grid."
}),ChromaticTransition.attributes.add("mosaicDrift", {
  type:"number",default:.05,min:0,max:.3,precision:3,title:"Mosaic · Tile Drift",description:"How far each tile slowly floats around inside its cell (fraction of a tile). Gives the tiles an alive, non-locked feel."
}),ChromaticTransition.attributes.add("dipStrength", {
  type:"number",default:.35,min:0,max:1,precision:2,title:"Dip Strength",description:"How much the sweep region dips toward the dip colour at the peak. 0 = pure warp, no darkening."
}),ChromaticTransition.attributes.add("dipColor", {
  type:"rgb",default:[0,0,0],title:"Dip Colour"
}),ChromaticTransition.prototype.initialize=function() {
  var e=this.entity.camera;
  e?(this._camera=e,this.effect=new ChromaticTransitionEffect(this.app.graphicsDevice),this._pushParams(),this._time=0,this._inQueue=!1,this._playT=-1,this._playDur=this.playDuration,this._onProgress=this._applyProgress.bind(this),EventBus.on("scroll:progress",this._onProgress),this._onPlay=function(e) {
    this._playDur=e&&e.duration>0?e.duration:this.playDuration,this._playT=0,this.effect.progress=0,this._inQueue||(this._camera.postEffects.addEffect(this.effect),this._inQueue=!0)
  }
  .bind(this),EventBus.on("chromatic:play",this._onPlay),this._onPlayDom=function(e) {
    this._onPlay(e?e.detail:null)
  }
  .bind(this),window.addEventListener("chromatic:play",this._onPlayDom),this.on("attr",this._pushParams,this),this.on("state",(function(e) {
    e||(this._playT=-1,this._remove())
  }),this),this.on("destroy",(function() {
    this._remove(),EventBus.off("scroll:progress",this._onProgress),EventBus.off("chromatic:play",this._onPlay),window.removeEventListener("chromatic:play",this._onPlayDom)
  }),this)):console.error("[chromaticTransition] Must be attached to an entity with a Camera component.")
},ChromaticTransition.prototype.update=function(e) {
  if(this._inQueue&&(this._time+=e,this.effect.time=this._time),this._playT>=0) {
    this._playT+=e;
    var t=Math.min(this._playT/Math.max(this._playDur,.001),1);
    this.effect.progress=t,t>=1&&(this._playT=-1,this._remove(),EventBus.emit("chromatic:done"))
  }
},ChromaticTransition.WARMUP_A=.8,ChromaticTransition.WARMUP_B=.9,ChromaticTransition.prototype._applyProgress=function(e) {
  if(!(this._playT>=0)&&window.__sceneWarmup) {
    var t=ChromaticTransition.WARMUP_A,i=ChromaticTransition.WARMUP_B;
    e>t&&e<i?(this.effect.progress=.5,this._inQueue||(this._camera.postEffects.addEffect(this.effect),this._inQueue=!0)):this._inQueue&&this._remove()
  }
},ChromaticTransition.prototype._remove=function() {
  this._inQueue&&this._camera&&(this._camera.postEffects.removeEffect(this.effect),this._inQueue=!1)
},ChromaticTransition.prototype._pushParams=function() {
  var e=this.effect;
  e&&(e.dispAmount=this.dispAmount,e.dispRepeat=this.dispRepeat,e.shiftSpeed=this.shiftSpeed,e.pulseAmount=this.pulseAmount,e.maxDistort=this.maxDistort,e.distortRange=[this.distortRange.x,this.distortRange.y],e.noiseRepeat=this.noiseRepeat,e.dipStrength=this.dipStrength,e.dipColor=[this.dipColor.r,this.dipColor.g,this.dipColor.b],e.shape=this.shape,e.mosaicStrength=this.mosaicStrength,e.mosaicCells=Math.max(2,Math.round(this.mosaicCells)),e.mosaicJitter=this.mosaicJitter,e.mosaicFlicker=this.mosaicFlicker,e.mosaicLine=this.mosaicLine,e.mosaicLineColor=[this.mosaicLineColor.r,this.mosaicLineColor.g,this.mosaicLineColor.b],e.mosaicRound=this.mosaicRound,e.mosaicBend=this.mosaicBend,e.mosaicDrift=this.mosaicDrift)
};
