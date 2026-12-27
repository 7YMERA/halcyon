var VideoEarth=pc.createScript("videoEarth");

VideoEarth.attributes.add("videoAsset", {
  type:"asset",title:"Video Asset",description:"The uploaded video file"
}),VideoEarth.attributes.add("cameraEntity", {
  type:"entity",title:"Camera Entity",description:"The camera looking at Scene 1 (used to calculate fullscreen scale)"
}),VideoEarth.attributes.add("mouseParallax", {
  type:"number",default:.02,min:0,max:.2,precision:4,title:"Mouse Parallax",description:"Max background drift as a fraction of the screen. 0 = off."
}),VideoEarth.attributes.add("parallaxSmoothing", {
  type:"number",default:.06,min:.01,max:1,precision:3,title:"Parallax Smoothing",description:"Easing of the drift (lower = more lag/float)."
}),VideoEarth.attributes.add("invertParallaxX", {
  type:"boolean",default:!1,title:"Invert Parallax X"
}),VideoEarth.attributes.add("invertParallaxY", {
  type:"boolean",default:!1,title:"Invert Parallax Y"
}),VideoEarth.attributes.add("ctaZoom", {
  type:"number",default:.06,min:0,max:.5,precision:3,title:"CTA Hover Zoom",description:"Extra background zoom-in while the loading CTA is hovered, as a fraction (0.06 = +6%). 0 = off."
}),VideoEarth.attributes.add("ctaZoomSmoothing", {
  type:"number",default:.018,min:.002,max:.2,precision:4,title:"CTA Zoom Smoothing",description:"Easing of the zoom in/out (lower = slower / more cinematic)."
}),VideoEarth.attributes.add("fadeHeight", {
  type:"number",default:.35,min:0,max:1,title:"Bottom Fade Height",description:"Fraction of the video height that fades to the fade colour at the bottom."
}),VideoEarth.attributes.add("fadeColor", {
  type:"rgb",default:[0,0,0],title:"Fade Colour"
}),VideoEarth.attributes.add("fadeFlip", {
  type:"boolean",default:!1,title:"Flip Fade Side",description:"Toggle if the gradient lands on the top instead of the bottom."
}),VideoEarth.FADE_VS=["attribute vec3 aPosition;","attribute vec2 aUv0;","uniform mat4 matrix_model;","uniform mat4 matrix_viewProjection;","varying vec2 vUv0;","void main(void) {","    vUv0 = aUv0;","    gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0);","}"].join("\n"),VideoEarth.FADE_FS=["precision highp float;","varying vec2 vUv0;","uniform vec3  uColor;","uniform float uFadeHeight;","uniform float uFlip;","void main(void) {","    float y = (uFlip > 0.5) ? (1.0 - vUv0.y) : vUv0.y;","    float a = 1.0 - smoothstep(0.0, max(uFadeHeight, 0.0001), y);","    gl_FragColor = vec4(uColor, a);","}"].join("\n"),VideoEarth.prototype.initialize=function() {
  var t=this.app,e=document.createElement("video");
  e.crossOrigin="anonymous",e.loop=!0,e.muted=!0,e.playsInline=!0,e.autoplay=!0,e.style.width="1px",e.style.height="1px",e.style.position="absolute",e.style.opacity="0",e.style.zIndex="-1000",e.style.pointerEvents="none",document.body.appendChild(e),this.videoAsset?e.src=this.videoAsset.getFileUrl():console.warn("No video assigned to videoEarth script.");
  var i=new pc.Texture(t.graphicsDevice, {
    format:pc.PIXELFORMAT_R8_G8_B8,minFilter:pc.FILTER_LINEAR,magFilter:pc.FILTER_LINEAR,addressU:pc.ADDRESS_CLAMP_TO_EDGE,addressV:pc.ADDRESS_CLAMP_TO_EDGE,mipmaps:!1,colorSpace:pc.COLORSPACE_SRGB
  });
  if(this._sourceSet=!1,e.addEventListener("loadeddata",(function() {
    !s._sourceSet&&s.texture&&(s.texture.setSource(e),s._sourceSet=!0)
  })),this.entity.render&&this.entity.render.meshInstances.length>0) {
    var a=this.entity.render.meshInstances[0],o=a.material.clone();
    o.diffuse=new pc.Color(0,0,0),o.emissiveMap=i,o.emissive=new pc.Color(1,1,1),o.useLighting=!1,o.update(),a.material=o
  }
  this.video=e,this.texture=i,this._lastW=-1,this._lastH=-1,e.play(),this.resizeToFullscreen(),this._onResize=this.resizeToFullscreen.bind(this),t.graphicsDevice.on("resizecanvas",this._onResize);
  var s=this;
  e.addEventListener("loadedmetadata",(function() {
    s._lastW=-1,s._lastH=-1,s.resizeToFullscreen()
  })),this._useRVFC="function"==typeof e.requestVideoFrameCallback,this._frameReady=!this._useRVFC,this._useRVFC&&(this._onVideoFrame=function() {
    s._frameReady=!0,s.video&&(s._rvfcId=s.video.requestVideoFrameCallback(s._onVideoFrame))
  },this._rvfcId=e.requestVideoFrameCallback(this._onVideoFrame)),this._onVisibility=function() {
    if(!document.hidden&&s.video&&s.video.paused) {
      var t=s.video.play();
      t&&t.catch&&t.catch((function() {
        
      }))
    }
  },document.addEventListener("visibilitychange",this._onVisibility),this._lastRecover=0,this._lastPlayWarn=0,this._lastTime=-1,this._stuckFor=0,this._onError=function() {
    var t=s.video&&s.video.error;
    console.warn("[videoEarth] media error",t?"code "+t.code+(t.message?" — "+t.message:""):"(unknown)")
  },e.addEventListener("error",this._onError),this._onStallEvt=function(t) {
    console.warn('[videoEarth] media event "'+t.type+'" · readyState',s.video?s.video.readyState:"?")
  },e.addEventListener("stalled",this._onStallEvt),e.addEventListener("emptied",this._onStallEvt),e.addEventListener("abort",this._onStallEvt),this._mx=0,this._my=0,this._hasMouse=!1,this._pmx=0,this._pmy=0,this._basePos=null,this._tmpPos=new pc.Vec3,this._onParallaxMove=function(t) {
    this._mx=t.clientX/window.innerWidth*2-1,this._my=t.clientY/window.innerHeight*2-1,this._hasMouse=!0
  }
  .bind(this),window.addEventListener("mousemove",this._onParallaxMove),this._zoom=1,this._zoomTarget=1,this._lastAppliedZoom=1,this._onCtaHover=function() {
    this._zoomTarget=1+Math.max(0,this.ctaZoom)
  }
  .bind(this),this._onCtaUnhover=function() {
    this._zoomTarget=1
  }
  .bind(this),window.addEventListener("cta:hover",this._onCtaHover),window.addEventListener("cta:unhover",this._onCtaUnhover),window.addEventListener("experienceStart",this._onCtaUnhover),this.on("attr",(function(t) {
    "mouseParallax"===t&&(this._lastW=-1,this._lastH=-1,this.resizeToFullscreen())
  }),this),this._buildFadeOverlay()
},VideoEarth.prototype._buildFadeOverlay=function() {
  var t=new pc.ShaderMaterial( {
    uniqueName:"VideoBottomFadeShader",attributes: {
      aPosition:pc.SEMANTIC_POSITION,aUv0:pc.SEMANTIC_TEXCOORD0
    },vertexGLSL:VideoEarth.FADE_VS,fragmentGLSL:VideoEarth.FADE_FS
  });
  t.blendType=pc.BLEND_NORMAL,t.depthTest=!0,t.depthWrite=!1,t.cull=pc.CULLFACE_NONE,t.update(),this._fadeMat=t,this._pushFadeParams();
  var e=new pc.Entity("VideoBottomFade");
  e.addComponent("render", {
    type:"plane"
  }),e.render.material=t,this.entity.render&&(e.render.layers=this.entity.render.layers.slice()),this.entity.addChild(e),e.setLocalEulerAngles(0,0,0),e.setLocalScale(1.04,1,1.04);
  var i=1;
  if(this.cameraEntity) {
    var a=this.cameraEntity.getPosition().clone().sub(this.entity.getPosition());
    this.entity.up.dot(a)<0&&(i=-1)
  }
  e.setLocalPosition(0,.02*i,0),this._overlay=e,this.on("attr",(function(t) {
    "fadeHeight"!==t&&"fadeColor"!==t&&"fadeFlip"!==t||this._pushFadeParams()
  }),this)
},VideoEarth.prototype._pushFadeParams=function() {
  this._fadeMat&&(this._fadeMat.setParameter("uColor",[this.fadeColor.r,this.fadeColor.g,this.fadeColor.b]),this._fadeMat.setParameter("uFadeHeight",this.fadeHeight),this._fadeMat.setParameter("uFlip",this.fadeFlip?1:0))
},VideoEarth.prototype.destroy=function() {
  this._onResize&&this.app&&this.app.graphicsDevice&&this.app.graphicsDevice.off("resizecanvas",this._onResize),this._onVisibility&&(document.removeEventListener("visibilitychange",this._onVisibility),this._onVisibility=null),this._onParallaxMove&&(window.removeEventListener("mousemove",this._onParallaxMove),this._onParallaxMove=null),this._onCtaHover&&(window.removeEventListener("cta:hover",this._onCtaHover),this._onCtaHover=null),this._onCtaUnhover&&(window.removeEventListener("cta:unhover",this._onCtaUnhover),window.removeEventListener("experienceStart",this._onCtaUnhover),this._onCtaUnhover=null),this.video&&(this._onError&&(this.video.removeEventListener("error",this._onError),this._onError=null),this._onStallEvt&&(this.video.removeEventListener("stalled",this._onStallEvt),this.video.removeEventListener("emptied",this._onStallEvt),this.video.removeEventListener("abort",this._onStallEvt),this._onStallEvt=null),null!=this._rvfcId&&this.video.cancelVideoFrameCallback&&this.video.cancelVideoFrameCallback(this._rvfcId),this.video.pause(),this.video.parentNode&&this.video.parentNode.removeChild(this.video),this.video=null),this._overlay&&(this._overlay.destroy(),this._overlay=null)
},VideoEarth.prototype.update=function(t) {
  var e=this.video;
  if(e&&this.texture) {
    var i=this;
    if(e.error)this._recover("media error (code "+e.error.code+")");
    else if(e.paused&&!e.ended) {
      var a=e.play();
      a&&a.catch&&a.catch((function(t) {
        var e=performance.now();e-i._lastPlayWarn>5e3&&(i._lastPlayWarn=e,console.warn("[videoEarth] play() rejected:",t&&t.name,t&&t.message))
      }))
    }
    !document.hidden&&!e.paused&&!e.ended&&e.readyState>=1?(e.currentTime===this._lastTime?(this._stuckFor+=t,this._stuckFor>3&&this._recover("playback frozen for 3s (decoder stall — no media error)")):this._stuckFor=0,this._lastTime=e.currentTime):this._stuckFor=0,this._useRVFC?this._frameReady&&(this.texture.upload(),this._frameReady=!1):e.readyState>=3&&this.texture.upload(),this._updateZoom(t),this._updateParallax(t)
  }
},VideoEarth.prototype._updateZoom=function(t) {
  if(!(this._lastW<=0)) {
    var e=pc.math.clamp(this.ctaZoomSmoothing||.018,.001,1),i=1-Math.pow(1-e,60*t);
    this._zoom+=(this._zoomTarget-this._zoom)*i,Math.abs(this._zoomTarget-this._zoom)<2e-4&&(this._zoom=this._zoomTarget),this._zoom!==this._lastAppliedZoom&&(this.entity.setLocalScale(this._lastW*this._zoom,1,this._lastH*this._zoom),this._lastAppliedZoom=this._zoom)
  }
},VideoEarth.prototype._recover=function(t) {
  var e=this.video;
  if(e) {
    var i=performance.now();
    if(!(i-this._lastRecover<2e3)) {
      this._lastRecover=i,this._stuckFor=0,console.warn("[videoEarth] "+t+" — resetting video element ·","readyState",e.readyState,"· networkState",e.networkState,"· t",e.currentTime.toFixed(2),"· paused",e.paused),null!=this._rvfcId&&e.cancelVideoFrameCallback&&e.cancelVideoFrameCallback(this._rvfcId),e.load();
      var a=e.play();
      a&&a.catch&&a.catch((function(t) {
        console.warn("[videoEarth] play() after reset rejected:",t&&t.name,t&&t.message)
      })),this._useRVFC&&(this._rvfcId=e.requestVideoFrameCallback(this._onVideoFrame))
    }
  }
},VideoEarth.prototype._updateParallax=function(t) {
  if(this.mouseParallax&&!(this.mouseParallax<=0)) {
    var e=this.cameraEntity;
    if(e&&!(this._lastW<=0)) {
      this._basePos||(this._basePos=this.entity.getPosition().clone());
      var i=1-Math.pow(1-this.parallaxSmoothing,60*t),a=this._hasMouse?this._mx:0,o=this._hasMouse?this._my:0;
      this._pmx+=(a-this._pmx)*i,this._pmy+=(o-this._pmy)*i;
      var s=this.invertParallaxX?this._pmx:-this._pmx,r=this.invertParallaxY?-this._pmy:this._pmy,n=s*this.mouseParallax*this._lastW,h=r*this.mouseParallax*this._lastH,d=e.right,l=e.up;
      this._tmpPos.set(this._basePos.x+d.x*n+l.x*h,this._basePos.y+d.y*n+l.y*h,this._basePos.z+d.z*n+l.z*h),this.entity.setPosition(this._tmpPos)
    }
  }
},VideoEarth.prototype.resizeToFullscreen=function() {
  if(this.cameraEntity&&this.cameraEntity.camera) {
    var t=this.cameraEntity.camera,e=this.app.graphicsDevice,i=e.width/e.height;
    void 0===this._refDistance&&(this._refDistance=Math.abs(this.entity.getPosition().z-this.cameraEntity.getPosition().z),this._refFov=t.fov);
    var a,o,s=this._refDistance,r=this._refFov*pc.math.DEG_TO_RAD,n=2*s*Math.tan(r/2),h=n*i,d=this.video?this.video.videoWidth:0,l=this.video?this.video.videoHeight:0,c=d>0&&l>0?d/l:i;
    i>c?(a=h,o=h/c):(o=n,a=n*c);
    var v=1.005+2.2*Math.max(0,this.mouseParallax||0);
    if(o*=v,(a*=v)!==this._lastW||o!==this._lastH) {
      this._lastW=a,this._lastH=o;
      var m=this._zoom||1;
      this._lastAppliedZoom=m,this.entity.setLocalScale(a*m,1,o*m)
    }
  }
};
