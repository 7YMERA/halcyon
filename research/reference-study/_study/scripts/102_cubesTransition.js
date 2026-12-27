var CubesTransition=pc.createScript("cubesTransition");

CubesTransition.attributes.add("cameraEntity", {
  type:"entity",title:"Camera Entity"
}),CubesTransition.attributes.add("progress", {
  type:"number",default:0,min:0,max:1,precision:4,title:"Progress",description:"Position of the wave: 0 = below the screen (off), 1 = past the top (off). Ignored while Drive by Scroll is on."
}),CubesTransition.attributes.add("direction", {
  type:"number",default:0,enum:[ {
    "Bottom → Top":0
  }, {
    "Top → Bottom":1
  }, {
    "Left → Right":2
  }, {
    "Right → Left":3
  }, {
    "Radial · Centre → Edges":4
  }, {
    "Radial · Edges → Centre":5
  }],title:"Direction",description:"Travel of the wave front. Linear modes slide the parallax along the sweep axis; radial modes turn it into a zoom from/toward the centre and the Cut Slope into ring raggedness."
}),CubesTransition.attributes.add("slope", {
  type:"number",default:.2,min:0,max:.6,precision:3,title:"Cut Slope",description:"Linear: diagonal tilt of the sweep line (0 = straight). Radial: raggedness of the ring. The reference used 0.2."
}),CubesTransition.attributes.add("parallax", {
  type:"number",default:.4,min:0,max:1,precision:3,title:"Parallax",description:"How far the not-yet-swept side slides (screen fractions) while the wave passes. 0 = site rock-steady, only the band distorts."
}),CubesTransition.attributes.add("displacement", {
  type:"number",default:.025,min:0,max:.2,precision:4,title:"Slab Displacement",description:'Vertical shear of the noise "tech slabs" near the cut edge.'
}),CubesTransition.attributes.add("aberration", {
  type:"number",default:12,min:0,max:30,precision:1,title:"Chromatic Aberration",description:"Strength of the rainbow barrel-smear near the cut (fades toward the screen edges, like the reference's modulator)."
}),CubesTransition.attributes.add("cutNoise", {
  type:"asset",assetType:"texture",title:"Cut Noise (optional override)",description:"Replaces the generated noise. R = ragged cut mask, G = tech slabs, B = slope warp — the igloo tScroll layout."
}),CubesTransition.attributes.add("noiseScale", {
  type:"number",default:1,min:.05,max:10,precision:2,title:"Cut Noise Scale",description:"Tiling of the noise pattern on screen. Above 1 = the texture repeats more (smaller features); below 1 = zoomed in (bigger features). Applies to the built-in noise too."
}),CubesTransition.attributes.add("scrollDriven", {
  type:"boolean",default:!0,title:"Scroll · Drive by Scroll",description:"The wave front tracks the global scroll progress linearly across the window below (overrides Progress; Demo Sweep overrides both)."
}),CubesTransition.attributes.add("scrollStart", {
  type:"number",default:.26,min:0,max:1,precision:4,title:"Scroll · Window Start"
}),CubesTransition.attributes.add("scrollEnd", {
  type:"number",default:.28,min:0,max:1,precision:4,title:"Scroll · Window End"
}),CubesTransition.attributes.add("demo", {
  type:"boolean",default:!1,title:"Demo Sweep",description:"Ping-pongs the wave automatically so you can preview it without scrolling."
}),CubesTransition.attributes.add("demoPeriod", {
  type:"number",default:5,min:1,max:20,precision:1,title:"Demo Period (s)"
}),CubesTransition.attributes.add("appearSfxEvent", {
  type:"string",default:"",title:"Appear SFX event",description:'EventBus event emitted once when this wave sweeps in (e.g. audio:quantum); companion "<event>Stop" fires when it leaves. Blank = no sound. Set on ONE instance only.'
}),CubesTransition.attributes.add("sfxEndProgress", {
  type:"number",default:0,min:0,max:1,precision:4,title:"Appear SFX · Keep until (global progress)",description:"Keep the Appear SFX playing until this GLOBAL scroll progress, PAST the wave's Window End (0 = stop with the wave). e.g. Window End 0.57 but sound until 0.61. It also delays the start on the way back so it turns on at this progress in reverse. Only used if > Window End."
}),CubesTransition.prototype.initialize=function() {
  this._cam=this.cameraEntity||(this.entity.camera?this.entity:null),this._cam&&this._cam.camera?(this._device=this.app.graphicsDevice,this._makeNoiseTextures(),this.effect=new CubesTransitionEffect(this._device),this.effect.scrollTex=this._scrollTex,this.effect.blueTex=this._blueTex,this._pushParams(),this._inQueue=!1,this._demoT=0,this._sfxOn=!1,this._sfxPrime=!0,this._prewarm=2,this._scrollP=0,this._onScroll=function(e) {
    this._scrollP=e
  }
  .bind(this),EventBus.on("scroll:progress",this._onScroll),this.on("attr",this._pushParams,this),this.on("state",(function(e) {
    e?this._sfxPrime=!0:(this._setActive(!1),this._sfxOn&&(this._sfxOn=!1,this.appearSfxEvent&&EventBus.emit(this.appearSfxEvent+"Stop")))
  }),this),this.on("destroy",this._destroy,this)):console.warn("[cubesTransition] No Camera Entity set — cannot render the wave.")
},CubesTransition.prototype._pushParams=function() {
  var e=this.effect;
  e&&(e.direction=this.direction,e.slope=this.slope,e.parallax=this.parallax,e.displace=this.displacement,e.ca=this.aberration,e.noiseScale=this.noiseScale,e.scrollTex=this.cutNoise&&this.cutNoise.resource?this.cutNoise.resource:this._scrollTex,this.cutNoise&&!this.cutNoise.resource&&(this.cutNoise.ready(this._pushParams.bind(this)),this.app.assets.load(this.cutNoise)))
},CubesTransition.prototype._setActive=function(e) {
  if(e!==this._inQueue&&this.effect) {
    var t=this._cam.camera.postEffects;
    e?t.addEffect(this.effect):t.removeEffect(this.effect),this._inQueue=e
  }
},CubesTransition.prototype.update=function(e) {
  if(this.effect) {
    var t=this.progress;
    if(this.scrollDriven) {
      var s=this.scrollStart,i=Math.max(this.scrollEnd,s+1e-4);
      t=pc.math.clamp((this._scrollP-s)/(i-s),0,1)
    }
    if(this.demo) {
      this._demoT+=e;
      var o=this._demoT%this.demoPeriod/this.demoPeriod;
      t=pc.math.clamp(1.15*(.5*Math.sin(o*Math.PI*2-Math.PI/2)+.5)-.075,0,1)
    }
    this.effect.progress=t;
    var r=t>5e-4&&t<.9995||this._prewarm>0;
    this._setActive(r),this._prewarm>0&&this._prewarm--,this._sfxCheck(t)
  }
},CubesTransition.prototype._sfxCheck=function(e) {
  if(this.appearSfxEvent) {
    var t=this.scrollDriven&&this.sfxEndProgress>this.scrollEnd?this._scrollP<this.sfxEndProgress:e<.9995,s=e>5e-4&&t;
    if(this._sfxPrime)return this._sfxPrime=!1,void(this._sfxOn=s);
    s&&!this._sfxOn?(this._sfxOn=!0,window.__sceneWarmup||EventBus.emit(this.appearSfxEvent)):!s&&this._sfxOn&&(this._sfxOn=!1,window.__sceneWarmup||EventBus.emit(this.appearSfxEvent+"Stop"))
  }
},CubesTransition.prototype._destroy=function() {
  this._onScroll&&EventBus.off("scroll:progress",this._onScroll),this._setActive(!1),this.effect=null,this._scrollTex=null,this._blueTex=null
},CubesTransition.prototype._makeNoiseTextures=function() {
  var e=CubesTransition._sharedNoise;
  if(e)return this._scrollTex=e.scroll,void(this._blueTex=e.blue);
  var t,s,i,o,r=512,a=(o=20260716,function() {
    return(o=1664525*o+1013904223>>>0)/4294967296
  }),lattice=function(e) {
    for(var t=new Float32Array(e*e),s=0;s<e*e;s++)t[s]=a();
    return t
  },smootherstep=function(e) {
    return e*e*(3-2*e)
  },sample=function(e,t,s,i,o) {
    var r=s*t,a=i*t,l=Math.floor(r),n=Math.floor(a),c=smootherstep(r-l),u=o?0:smootherstep(a-n),f=(l+1)%t,p=(n+1)%t,h=e[(n%=t)*t+(l%=t)],d=e[n*t+f],m=e[p*t+l];
    return(h+(d-h)*c)*(1-u)+(m+(e[p*t+f]-m)*c)*u
  },l=[lattice(6),lattice(12),lattice(24),lattice(48)],n=lattice(96),c=lattice(3),u=new Uint8Array(1048576);
  for(i=0;i<r;i++)for(s=0;s<r;s++) {
    var f=s/r,p=i/r,h=0,d=1,m=0;
    for(t=0;t<4;t++)h+=sample(l[t],6<<t,f,p,!1)*d,m+=d,d*=.55;
    h/=m;
    var v=sample(n,96,f*(6/96),p,!0),b=sample(c,3,f,p,!1),x=4*(i*r+s);
    u[x]=Math.round(255*h),u[x+1]=Math.round(255*v),u[x+2]=Math.round(255*b),u[x+3]=255
  }
  this._scrollTex=new pc.Texture(this._device, {
    name:"cubesTransitionScroll",width:r,height:r,format:pc.PIXELFORMAT_RGBA8,mipmaps:!1,addressU:pc.ADDRESS_REPEAT,addressV:pc.ADDRESS_REPEAT,minFilter:pc.FILTER_LINEAR,magFilter:pc.FILTER_LINEAR
  }),this._scrollTex.lock().set(u),this._scrollTex.unlock();
  var _=128,T=new Uint8Array(65536);
  for(t=0;t<T.length;t++)T[t]=Math.floor(256*a());
  this._blueTex=new pc.Texture(this._device, {
    name:"cubesTransitionBlue",width:_,height:_,format:pc.PIXELFORMAT_RGBA8,mipmaps:!1,addressU:pc.ADDRESS_REPEAT,addressV:pc.ADDRESS_REPEAT,minFilter:pc.FILTER_NEAREST,magFilter:pc.FILTER_NEAREST
  }),this._blueTex.lock().set(T),this._blueTex.unlock(),CubesTransition._sharedNoise= {
    scroll:this._scrollTex,blue:this._blueTex
  }
};
