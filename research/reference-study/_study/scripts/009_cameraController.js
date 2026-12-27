var CameraController=pc.createScript("cameraController");

CameraController.attributes.add("cameraEntity", {
  type:"entity",title:"Camera Entity"
}),CameraController.attributes.add("defaultDuration", {
  type:"number",default:1.2
}),CameraController.attributes.add("defaultEase", {
  type:"string",default:"power2.inOut"
}),CameraController.attributes.add("mouseLookEnabled", {
  type:"boolean",default:!0,title:"Look A · enabled"
}),CameraController.attributes.add("mouseLookStart", {
  type:"number",default:.28,min:0,max:1,precision:4,title:"Look A · progress START",description:"Group A is active only while scroll progress is within [START, END]. This window is what ties the look to a scene (default 0.28–0.40 ≈ Datacenter)."
}),CameraController.attributes.add("mouseLookEnd", {
  type:"number",default:.4,min:0,max:1,precision:4,title:"Look A · progress END"
}),CameraController.attributes.add("mouseLookFade", {
  type:"number",default:.01,min:0,max:.5,precision:4,title:"Look A · edge fade (progress)",description:"Eases the effect in/out at the window edges so it never pops on/off."
}),CameraController.attributes.add("mouseLookPitch", {
  type:"number",default:3,min:0,max:30,title:"Look A · max pitch (deg)",description:"Up/down tilt at the screen edge."
}),CameraController.attributes.add("mouseLookYaw", {
  type:"number",default:4,min:0,max:30,title:"Look A · max yaw (deg)",description:"Left/right turn at the screen edge."
}),CameraController.attributes.add("mouseLookRoll", {
  type:"number",default:0,min:0,max:30,title:"Look A · max roll (deg)",description:"Banking/tilt of the horizon, driven by horizontal cursor. 0 = off."
}),CameraController.attributes.add("mouseLookSmoothing", {
  type:"number",default:.06,min:.005,max:1,precision:3,title:"Look A · smoothing (lower = more delay/float)"
}),CameraController.attributes.add("mouseLookInvertX", {
  type:"boolean",default:!1,title:"Look A · invert horizontal"
}),CameraController.attributes.add("mouseLookInvertY", {
  type:"boolean",default:!1,title:"Look A · invert vertical"
}),CameraController.attributes.add("mouseLook2Enabled", {
  type:"boolean",default:!0,title:"Look B · enabled"
}),CameraController.attributes.add("mouseLook2Start", {
  type:"number",default:.71,min:0,max:1,precision:4,title:"Look B · progress START",description:"Group B is active only while scroll progress is within [START, END]. Default 0.71–0.85 = the SceneCar segment."
}),CameraController.attributes.add("mouseLook2End", {
  type:"number",default:.85,min:0,max:1,precision:4,title:"Look B · progress END"
}),CameraController.attributes.add("mouseLook2Fade", {
  type:"number",default:.01,min:0,max:.5,precision:4,title:"Look B · edge fade (progress)",description:"Eases the effect in/out at the window edges so it never pops on/off."
}),CameraController.attributes.add("mouseLook2Pitch", {
  type:"number",default:3,min:0,max:30,title:"Look B · max pitch (deg)",description:"Up/down tilt at the screen edge."
}),CameraController.attributes.add("mouseLook2Yaw", {
  type:"number",default:4,min:0,max:30,title:"Look B · max yaw (deg)",description:"Left/right turn at the screen edge."
}),CameraController.attributes.add("mouseLook2Roll", {
  type:"number",default:0,min:0,max:30,title:"Look B · max roll (deg)",description:"Banking/tilt of the horizon, driven by horizontal cursor. 0 = off."
}),CameraController.attributes.add("mouseLook2Smoothing", {
  type:"number",default:.06,min:.005,max:1,precision:3,title:"Look B · smoothing (lower = more delay/float)"
}),CameraController.attributes.add("mouseLook2InvertX", {
  type:"boolean",default:!1,title:"Look B · invert horizontal"
}),CameraController.attributes.add("mouseLook2InvertY", {
  type:"boolean",default:!1,title:"Look B · invert vertical"
}),CameraController.KEYFRAMES=[ {
  t:0,x:0,y:16,z:8
}, {
  t:.14,x:0,y:-15,z:8
}, {
  t:.24,x:0,y:-15,z:8
}, {
  t:.26,x:0,y:-20,z:7
}, {
  t:.28,x:0,y:-23,z:4
}, {
  t:.42,x:0,y:-23,z:-7
}, {
  t:.54,x:0,y:-23,z:-7
}, {
  t:.58,x:0,y:-23,z:-7
}, {
  t:.66,x:0,y:-23,z:-7
}, {
  t:.71,x:0,y:-23,z:-7
}, {
  t:.75,x:0,y:-18,z:15,rx:-20
}, {
  t:.8,x:0,y:-10,z:110,rx:0
}, {
  t:.85,x:0,y:-10,z:110,rx:0
}, {
  t:1,x:0,y:-10,z:110,rx:0
}],CameraController.prototype.initialize=function() {
  this._cam=this.cameraEntity||this.entity,this.cameraEntity||console.warn("[CameraController] cameraEntity not set — falling back to own entity."),this._tween=null,this._animateRot=!1,this._animateFov=!1;
  var t=this._cam.getLocalEulerAngles();
  this._baseRot= {
    x:t.x,y:t.y,z:t.z
  },this._hasKfRot=CameraController.KEYFRAMES.some((function(t) {
    return void 0!==t.rx||void 0!==t.ry||void 0!==t.rz
  })),this._hasKfRot&&(this._animateRot=!0);
  var o=CameraController.KEYFRAMES[0],e=this._cam.camera?this._cam.camera.fov:45;
  this._p= {
    x:o.x,y:o.y,z:o.z,fov:e,rx:this._baseRot.x,ry:this._baseRot.y,rz:this._baseRot.z
  },this._lastProgress=0,this._mouseTarget=new pc.Vec2(0,0),this._bands=[ {
    enabled:"mouseLookEnabled",start:"mouseLookStart",end:"mouseLookEnd",fade:"mouseLookFade",pitch:"mouseLookPitch",yaw:"mouseLookYaw",roll:"mouseLookRoll",smoothing:"mouseLookSmoothing",invertX:"mouseLookInvertX",invertY:"mouseLookInvertY",smooth:new pc.Vec2(0,0)
  }, {
    enabled:"mouseLook2Enabled",start:"mouseLook2Start",end:"mouseLook2End",fade:"mouseLook2Fade",pitch:"mouseLook2Pitch",yaw:"mouseLook2Yaw",roll:"mouseLook2Roll",smoothing:"mouseLook2Smoothing",invertX:"mouseLook2InvertX",invertY:"mouseLook2InvertY",smooth:new pc.Vec2(0,0)
  }],this._onMouseMove=function(t) {
    this._mouseTarget.set(t.clientX/window.innerWidth*2-1,t.clientY/window.innerHeight*2-1)
  }
  .bind(this),window.addEventListener("mousemove",this._onMouseMove),this._precomputeTangents(),this._apply(),EventBus.on("camera:moveTo",this._moveTo.bind(this)),EventBus.on("camera:snapTo",this._snapTo.bind(this)),EventBus.on("scroll:progress",this._onProgress.bind(this)),console.log("[CameraController] Ready. Timeline keyframes:",CameraController.KEYFRAMES.length)
},CameraController.prototype._precomputeTangents=function() {
  var t=CameraController.KEYFRAMES,same=function(t,o) {
    return t.x===o.x&&t.y===o.y&&t.z===o.z
  };
  this._tangents=[];
  for(var o=0;o<t.length;o++) {
    var e=t[Math.max(0,o-1)],i=t[o],r=t[Math.min(t.length-1,o+1)],a=r.t-e.t;
    0===a||same(e,i)||same(i,r)?this._tangents.push( {
      x:0,y:0,z:0
    }):this._tangents.push( {
      x:(r.x-e.x)/a,y:(r.y-e.y)/a,z:(r.z-e.z)/a
    })
  }
},CameraController.prototype._onProgress=function(t) {
  this._lastProgress=t,this._tween&&(this._tween.kill(),this._tween=null),this._seekTo(t)
},CameraController.prototype.update=function(t) {
  for(var o=0;o<this._bands.length;o++) {
    var e=this._bands[o],i=1-Math.pow(1-this[e.smoothing],60*t);
    e.smooth.x+=(this._mouseTarget.x-e.smooth.x)*i,e.smooth.y+=(this._mouseTarget.y-e.smooth.y)*i
  }
  this._apply()
},CameraController.prototype._noCursor=function() {
  return void 0===this._mqCoarse&&(this._mqCoarse=window.matchMedia?window.matchMedia("(pointer: coarse)"):null),this._mqCoarse&&this._mqCoarse.matches||window.innerWidth<=768
},CameraController.prototype._bandWeight=function(t,o) {
  var e=this[t.start],i=this[t.end];
  if(o<=e||o>=i)return 0;
  var r=Math.max(1e-4,this[t.fade]),a=Math.max(0,Math.min(1,Math.min((o-e)/r,(i-o)/r)));
  return a*a*(3-2*a)
},CameraController.prototype._seekTo=function(t) {
  var o=CameraController.KEYFRAMES;
  if(o.length)if(t<=o[0].t)this._setPosFromKf(o[0]);
  else {
    var e=o[o.length-1];
    if(t>=e.t)this._setPosFromKf(e);
    else for(var i=0;i<o.length-1;i++)if(t>=o[i].t&&t<=o[i+1].t) {
      var r=o[i+1].t-o[i].t,a=r>0?(t-o[i].t)/r:0;
      return void this._evalHermite(i,a)
    }
  }
},CameraController.prototype._kfRot=function(t,o) {
  var e="r"+o;
  return void 0!==t[e]?t[e]:this._baseRot[o]
},CameraController.prototype._setPosFromKf=function(t) {
  this._p.x=t.x,this._p.y=t.y,this._p.z=t.z,this._hasKfRot&&(this._p.rx=this._kfRot(t,"x"),this._p.ry=this._kfRot(t,"y"),this._p.rz=this._kfRot(t,"z")),void 0!==t.fov&&(this._p.fov=t.fov,this._animateFov=!0),this._apply()
},CameraController.prototype._evalHermite=function(t,o) {
  var e=CameraController.KEYFRAMES,i=e[t],r=e[t+1],a=this._tangents[t],s=this._tangents[t+1],n=r.t-i.t,l=o*o,m=l*o,h=2*m-3*l+1,d=m-2*l+o,u=-2*m+3*l,p=m-l;
  if(this._p.x=h*i.x+d*a.x*n+u*r.x+p*s.x*n,this._p.y=h*i.y+d*a.y*n+u*r.y+p*s.y*n,this._p.z=h*i.z+d*a.z*n+u*r.z+p*s.z*n,this._hasKfRot) {
    var _=o*o*(3-2*o);
    this._p.rx=this._kfRot(i,"x")+(this._kfRot(r,"x")-this._kfRot(i,"x"))*_,this._p.ry=this._kfRot(i,"y")+(this._kfRot(r,"y")-this._kfRot(i,"y"))*_,this._p.rz=this._kfRot(i,"z")+(this._kfRot(r,"z")-this._kfRot(i,"z"))*_
  }
  void 0!==i.fov&&void 0!==r.fov&&(this._p.fov=i.fov+(r.fov-i.fov)*o,this._animateFov=!0),this._apply()
},CameraController.prototype._moveTo=function(t) {
  this._tween&&this._tween.kill();
  var o=void 0!==t.duration?t.duration:this.defaultDuration,e=this._buildTarget(t),i=this;
  if(o<=0)return Object.assign(this._p,e),this._apply(),void(t.onComplete&&t.onComplete());
  e.duration=o,e.ease=t.ease||this.defaultEase,e.onUpdate=function() {
    i._apply()
  },e.onComplete=function() {
    t.onComplete&&t.onComplete()
  },this._tween=gsap.to(this._p,e)
},CameraController.prototype._snapTo=function(t) {
  this._tween&&this._tween.kill(),Object.assign(this._p,this._buildTarget(t)),this._apply()
},CameraController.prototype._buildTarget=function(t) {
  var o= {
    
  };
  return t.position&&(void 0!==t.position.x&&(o.x=t.position.x),void 0!==t.position.y&&(o.y=t.position.y),void 0!==t.position.z&&(o.z=t.position.z)),t.rotation&&(void 0!==t.rotation.x&&(o.rx=t.rotation.x,this._animateRot=!0),void 0!==t.rotation.y&&(o.ry=t.rotation.y,this._animateRot=!0),void 0!==t.rotation.z&&(o.rz=t.rotation.z,this._animateRot=!0)),void 0!==t.fov&&(o.fov=t.fov,this._animateFov=!0),o
},CameraController.prototype._apply=function() {
  this._cam.setPosition(this._p.x,this._p.y,this._p.z);
  var t=this._p.rx,o=this._p.ry,e=this._p.rz,i=!1;
  if(this._bands&&!this._noCursor())for(var r=0;r<this._bands.length;r++) {
    var a=this._bands[r];
    if(this[a.enabled]) {
      var s=this._bandWeight(a,this._lastProgress);
      if(!(s<=0)) {
        var n=a.smooth.x*(this[a.invertX]?-1:1);
        t+=-(a.smooth.y*(this[a.invertY]?-1:1))*this[a.pitch]*s,o+=-n*this[a.yaw]*s,e+=-n*this[a.roll]*s,i=!0
      }
    }
  }
  (this._animateRot||i)&&this._cam.setLocalEulerAngles(t,o,e),this._animateFov&&this._cam.camera&&(this._cam.camera.fov=this._p.fov)
},CameraController.prototype.destroy=function() {
  this._onMouseMove&&window.removeEventListener("mousemove",this._onMouseMove)
};
