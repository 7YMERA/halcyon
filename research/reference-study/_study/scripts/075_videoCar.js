var VideoCar=pc.createScript("videoCar");

VideoCar.attributes.add("videoAsset", {
  type:"asset",title:"Video Asset",description:"Drop the uploaded video file here."
}),VideoCar.attributes.add("edgeFadeEnabled", {
  type:"boolean",default:!0,title:"Edge Fade Effect",description:"ON = dissolve the video edges to transparent (the organic fade below). OFF = show the raw video fully opaque, no transparency."
}),VideoCar.attributes.add("shapeMix", {
  type:"number",default:0,min:0,max:1,precision:2,title:"Shape: Box ↔ Radial",description:"0 = box fade (uses the four Side widths). 1 = radial/elliptical fade (uses Radius). Mix between."
}),VideoCar.attributes.add("fadeLeft", {
  type:"number",default:.28,min:0,max:.95,precision:2,title:"Side: Left"
}),VideoCar.attributes.add("fadeRight", {
  type:"number",default:.28,min:0,max:.95,precision:2,title:"Side: Right"
}),VideoCar.attributes.add("fadeTop", {
  type:"number",default:.28,min:0,max:.95,precision:2,title:"Side: Top"
}),VideoCar.attributes.add("fadeBottom", {
  type:"number",default:.28,min:0,max:.95,precision:2,title:"Side: Bottom"
}),VideoCar.attributes.add("radiusX", {
  type:"number",default:.62,min:.05,max:1.5,precision:2,title:"Radius X",description:"Horizontal half-extent of the clear (video) region, in UV units. Radial mode only."
}),VideoCar.attributes.add("radiusY", {
  type:"number",default:.62,min:.05,max:1.5,precision:2,title:"Radius Y",description:"Vertical half-extent of the clear region. Set ≠ Radius X for an ellipse."
}),VideoCar.attributes.add("radialInner", {
  type:"number",default:.35,min:0,max:.99,precision:2,title:"Radial Core",description:"Fraction of the radius that stays fully video before the fade begins."
}),VideoCar.attributes.add("noiseScale", {
  type:"number",default:3,min:.5,max:12,precision:2,title:"Noise Scale",description:"Higher = finer, busier wobble along the fade contour."
}),VideoCar.attributes.add("organic", {
  type:"number",default:.35,min:0,max:1,precision:2,title:"Organic Amount",description:"0 = clean geometric fade. Higher = more warped / irregular contour."
}),VideoCar.attributes.add("edgeSoftness", {
  type:"number",default:.85,min:.02,max:1,precision:2,title:"Edge Softness",description:"Width of the fade gradient. 1 = very soft/wide blend, low = sharper edge."
}),VideoCar.MASK_GLSL=["uniform float uShapeMix;","uniform vec4  uSides;","uniform vec2  uRadius;","uniform float uRadInner;","uniform float uNoiseScale;","uniform float uOrganic;","uniform float uEdge;","float vcHash(vec2 p) {","    p = fract(p * vec2(123.34, 456.21));","    p += dot(p, p + 45.32);","    return fract(p.x * p.y);","}","float vcNoise(vec2 p) {","    vec2 i = floor(p);","    vec2 f = fract(p);","    float a = vcHash(i);","    float b = vcHash(i + vec2(1.0, 0.0));","    float c = vcHash(i + vec2(0.0, 1.0));","    float d = vcHash(i + vec2(1.0, 1.0));","    vec2 u = f * f * (3.0 - 2.0 * f);","    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);","}","float vcFbm(vec2 p) {","    float v = 0.0; float amp = 0.5;","    for (int i = 0; i < 5; i++) { v += amp * vcNoise(p); p *= 2.0; amp *= 0.5; }","    return v;","}","float videoCarMask(vec2 uv) {","    float ml = uSides.x > 0.0 ? clamp(uv.x / uSides.x, 0.0, 1.0) : 1.0;","    float mr = uSides.y > 0.0 ? clamp((1.0 - uv.x) / uSides.y, 0.0, 1.0) : 1.0;","    float mt = uSides.z > 0.0 ? clamp((1.0 - uv.y) / uSides.z, 0.0, 1.0) : 1.0;","    float mb = uSides.w > 0.0 ? clamp(uv.y / uSides.w, 0.0, 1.0) : 1.0;","    float boxMask = min(min(ml, mr), min(mt, mb));","    float r = length((uv - vec2(0.5)) / max(uRadius, vec2(1e-4)));","    float radialMask = clamp((1.0 - r) / max(1.0 - uRadInner, 1e-4), 0.0, 1.0);","    float m = mix(boxMask, radialMask, uShapeMix);","    m += (vcFbm(uv * uNoiseScale) - 0.5) * uOrganic;","    float e = clamp(uEdge, 0.001, 1.0);","    return smoothstep(0.5 - 0.5 * e, 0.5 + 0.5 * e, m);","}"].join("\n"),VideoCar.OPACITY_CHUNK=[VideoCar.MASK_GLSL,"void getOpacity() {","    dAlpha = videoCarMask(vUv0);","}"].join("\n"),VideoCar.prototype.initialize=function() {
  var e=this.app,t=document.createElement("video");
  t.crossOrigin="anonymous",t.loop=!0,t.muted=!0,t.playsInline=!0,t.autoplay=!0,t.style.cssText="width:1px;height:1px;position:absolute;opacity:0;z-index:-1000;pointer-events:none;",document.body.appendChild(t),this.videoAsset?t.src=this.videoAsset.getFileUrl():console.warn("[videoCar] No video assigned.");
  var i=new pc.Texture(e.graphicsDevice, {
    format:pc.PIXELFORMAT_R8_G8_B8,minFilter:pc.FILTER_LINEAR,magFilter:pc.FILTER_LINEAR,addressU:pc.ADDRESS_CLAMP_TO_EDGE,addressV:pc.ADDRESS_CLAMP_TO_EDGE,mipmaps:!1,colorSpace:pc.COLORSPACE_SRGB
  });
  if(this._sourceSet=!1,t.addEventListener("loadeddata",(function() {
    !o._sourceSet&&o.texture&&(o.texture.setSource(t),o._sourceSet=!0)
  })),this.entity.render&&this.entity.render.meshInstances.length>0) {
    var a=this.entity.render.meshInstances[0],r=a.material.clone();
    r.diffuse=new pc.Color(0,0,0),r.emissiveMap=i,r.emissive=new pc.Color(1,1,1),r.useLighting=!1,this.entity.render.castShadows=!1,a.castShadow=!1,a.material=r,this._material=r,this._applyEffect(),this._pushMask()
  }
  this.video=t,this.texture=i,t.play();
  var o=this;
  this._useRVFC="function"==typeof t.requestVideoFrameCallback,this._frameReady=!this._useRVFC,this._useRVFC&&(this._onVideoFrame=function() {
    o._frameReady=!0,o.video&&(o._rvfcId=o.video.requestVideoFrameCallback(o._onVideoFrame))
  },this._rvfcId=t.requestVideoFrameCallback(this._onVideoFrame)),this._onVisibility=function() {
    if(!document.hidden&&o.video&&o.video.paused) {
      var e=o.video.play();
      e&&e.catch&&e.catch((function() {
        
      }))
    }
  },document.addEventListener("visibilitychange",this._onVisibility),this._lastRecover=0,this._lastPlayWarn=0,this._lastTime=-1,this._stuckFor=0,this._onError=function() {
    var e=o.video&&o.video.error;
    console.warn("[videoCar] media error",e?"code "+e.code+(e.message?" — "+e.message:""):"(unknown)")
  },t.addEventListener("error",this._onError),this._onStallEvt=function(e) {
    console.warn('[videoCar] media event "'+e.type+'" · readyState',o.video?o.video.readyState:"?")
  },t.addEventListener("stalled",this._onStallEvt),t.addEventListener("emptied",this._onStallEvt),t.addEventListener("abort",this._onStallEvt),this.on("attr",(function(e) {
    "edgeFadeEnabled"===e?(this._applyEffect(),this._pushMask()):"videoAsset"!==e&&this._pushMask()
  }),this)
},VideoCar.prototype._applyEffect=function() {
  var e=this._material;
  if(e) {
    var t=e.getShaderChunks(pc.SHADERLANGUAGE_GLSL);
    this.edgeFadeEnabled?(e.shaderChunkAPIVersion=1.65,t.set("opacityPS",VideoCar.OPACITY_CHUNK),e.blendType=pc.BLEND_NORMAL,e.depthWrite=!1):(t.delete("opacityPS"),e.blendType=pc.BLEND_NONE,e.depthWrite=!0),e.opacity=1,e.update()
  }
},VideoCar.prototype._pushMask=function() {
  var e=this._material;
  e&&(e.setParameter("uShapeMix",this.shapeMix),e.setParameter("uSides",[this.fadeLeft,this.fadeRight,this.fadeTop,this.fadeBottom]),e.setParameter("uRadius",[this.radiusX,this.radiusY]),e.setParameter("uRadInner",this.radialInner),e.setParameter("uNoiseScale",this.noiseScale),e.setParameter("uOrganic",this.organic),e.setParameter("uEdge",this.edgeSoftness))
},VideoCar.prototype.update=function(e) {
  var t=this.video;
  if(t&&this.texture) {
    var i=this;
    if(t.error)this._recover("media error (code "+t.error.code+")");
    else if(t.paused&&!t.ended) {
      var a=t.play();
      a&&a.catch&&a.catch((function(e) {
        var t=performance.now();t-i._lastPlayWarn>5e3&&(i._lastPlayWarn=t,console.warn("[videoCar] play() rejected:",e&&e.name,e&&e.message))
      }))
    }
    !document.hidden&&!t.paused&&!t.ended&&t.readyState>=1?(t.currentTime===this._lastTime?(this._stuckFor+=e,this._stuckFor>3&&this._recover("playback frozen for 3s (decoder stall — no media error)")):this._stuckFor=0,this._lastTime=t.currentTime):this._stuckFor=0,this._useRVFC?this._frameReady&&(this.texture.upload(),this._frameReady=!1):t.readyState>=3&&this.texture.upload()
  }
},VideoCar.prototype._recover=function(e) {
  var t=this.video;
  if(t) {
    var i=performance.now();
    if(!(i-this._lastRecover<2e3)) {
      this._lastRecover=i,this._stuckFor=0,console.warn("[videoCar] "+e+" — resetting video element ·","readyState",t.readyState,"· networkState",t.networkState,"· t",t.currentTime.toFixed(2),"· paused",t.paused),null!=this._rvfcId&&t.cancelVideoFrameCallback&&t.cancelVideoFrameCallback(this._rvfcId),t.load();
      var a=t.play();
      a&&a.catch&&a.catch((function(e) {
        console.warn("[videoCar] play() after reset rejected:",e&&e.name,e&&e.message)
      })),this._useRVFC&&(this._rvfcId=t.requestVideoFrameCallback(this._onVideoFrame))
    }
  }
},VideoCar.prototype.destroy=function() {
  this._onVisibility&&(document.removeEventListener("visibilitychange",this._onVisibility),this._onVisibility=null),this.video&&(this._onError&&(this.video.removeEventListener("error",this._onError),this._onError=null),this._onStallEvt&&(this.video.removeEventListener("stalled",this._onStallEvt),this.video.removeEventListener("emptied",this._onStallEvt),this.video.removeEventListener("abort",this._onStallEvt),this._onStallEvt=null),null!=this._rvfcId&&this.video.cancelVideoFrameCallback&&this.video.cancelVideoFrameCallback(this._rvfcId),this.video.pause(),this.video.parentNode&&this.video.parentNode.removeChild(this.video),this.video=null)
};

const SAMPLE_COUNT=15;
