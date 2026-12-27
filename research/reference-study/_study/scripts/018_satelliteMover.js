var SatelliteMover=pc.createScript("satelliteMover");

SatelliteMover.attributes.add("cameraEntity", {
  type:"entity",title:"Camera entity (the satellite follows it)"
}),SatelliteMover.attributes.add("p1Pos", {
  type:"vec3",default:[0,12,-8],title:"1 · Off-screen  Position (cam-relative)"
}),SatelliteMover.attributes.add("p1Rot", {
  type:"vec3",default:[0,0,0],title:"1 · Off-screen  Rotation (euler °)"
}),SatelliteMover.attributes.add("p2Pos", {
  type:"vec3",default:[0,0,-8],title:"2 · In view  Position (cam-relative)"
}),SatelliteMover.attributes.add("p2Rot", {
  type:"vec3",default:[0,0,0],title:"2 · In view  Rotation (euler °)"
}),SatelliteMover.attributes.add("p3Pos", {
  type:"vec3",default:[1.5,0,-6],title:"3 · Focus chip  Position (cam-relative)"
}),SatelliteMover.attributes.add("p3Rot", {
  type:"vec3",default:[0,25,0],title:"3 · Focus chip  Rotation (euler °)"
}),SatelliteMover.attributes.add("p4Pos", {
  type:"vec3",default:[-1.5,0,-6],title:"4 · Focus solar  Position (cam-relative)"
}),SatelliteMover.attributes.add("p4Rot", {
  type:"vec3",default:[0,-25,0],title:"4 · Focus solar  Rotation (euler °)"
}),SatelliteMover.attributes.add("p5Pos", {
  type:"vec3",default:[0,0,-8],title:"5 · Final  Position (cam-relative)"
}),SatelliteMover.attributes.add("p5Rot", {
  type:"vec3",default:[0,0,0],title:"5 · Final  Rotation (euler °)"
}),SatelliteMover.attributes.add("p2Progress", {
  type:"number",default:0,title:"Progress at pose 2 (scroll start)"
}),SatelliteMover.attributes.add("p3Progress", {
  type:"number",default:.07,title:"Progress at pose 3 (chip)"
}),SatelliteMover.attributes.add("p4Progress", {
  type:"number",default:.12,title:"Progress at pose 4 (solar)"
}),SatelliteMover.attributes.add("p5Progress", {
  type:"number",default:.14,title:"Progress at pose 5 (final) — locks after"
}),SatelliteMover.attributes.add("mobileBreakpoint", {
  type:"number",default:768,min:0,title:"Mobile · Breakpoint (px)",description:"Viewport width at/below which the Mobile pose positions below replace the desktop ones."
}),SatelliteMover.attributes.add("p3PosMobile", {
  type:"vec3",default:[1.5,0,-6],title:"Mobile · 3 · Focus chip  Position (cam-relative)"
}),SatelliteMover.attributes.add("p4PosMobile", {
  type:"vec3",default:[-1.5,0,-6],title:"Mobile · 4 · Focus solar  Position (cam-relative)"
}),SatelliteMover.attributes.add("p5PosMobile", {
  type:"vec3",default:[0,0,-8],title:"Mobile · 5 · Final  Position (cam-relative)"
}),SatelliteMover.attributes.add("lockToWorld", {
  type:"boolean",default:!0,title:"Park in world at last pose",description:'After progress reaches "Progress at pose 4", stop following the camera and leave the satellite parked in WORLD space, so the camera slides on past it (it leaves the frame naturally) instead of staying glued in front and overlapping the next scene. It still eases all the way to pose 4 first, so every pose reads before it parks.'
}),SatelliteMover.attributes.add("parkRelease", {
  type:"number",default:.02,min:0,max:.5,precision:4,title:"Park ease range (progress)",description:"Scroll-progress distance after pose 4 over which the satellite eases from following the camera to fully parked, so it slows to a stop instead of snapping. Larger = a longer, gentler slow-down. Keep it within the gap before the next scene (e.g. 0.12 → 0.14 = 0.02)."
}),SatelliteMover.attributes.add("lerpSpeed", {
  type:"number",default:.08,min:.001,max:1,title:"Scroll inertia / smoothing (0 = frozen, 1 = instant)"
}),SatelliteMover.attributes.add("entryDuration", {
  type:"number",default:5,min:0,title:"Entry duration (seconds) — pose 1 → pose 2"
}),SatelliteMover.attributes.add("entryEase", {
  type:"string",default:"power2.inOut",title:"Entry GSAP ease (e.g. power2.inOut, power1.out)"
}),SatelliteMover.attributes.add("entryScrollControl", {
  type:"boolean",default:!0,title:"Scroll can drive the fly-in",description:"Let scrolling pull the satellite from off-screen to in-view so the user never has to wait out the full Entry duration. The fly-in follows whichever is further along — the timer or the scroll — so it still auto-plays if the user does nothing."
}),SatelliteMover.attributes.add("entryScrollRange", {
  type:"number",default:.03,min:.001,max:.5,precision:4,title:"Fly-in scroll range (progress)",description:'How much scroll progress flies the satellite fully in (off-screen → in view). Smaller = it arrives with less scrolling. Only used when "Scroll can drive the fly-in" is on.'
}),SatelliteMover.attributes.add("animEntity", {
  type:"entity",title:"Anim entity (holds the ANIM component) — defaults to this entity"
}),SatelliteMover.attributes.add("animState", {
  type:"string",default:"Deploy",title:"Anim state to transition to on entry"
}),SatelliteMover.attributes.add("deployEndProgress", {
  type:"number",default:.12,min:0,max:1,precision:4,title:"Deploy: force-complete past (progress)",description:"Scroll progress after which the deploy clip is guaranteed fully open (it normally finishes on its own well before this). Set it to the end of scene 1."
}),SatelliteMover.prototype.initialize=function() {
  this._cam=this.cameraEntity,this._cam||console.error("[SatelliteMover] cameraEntity not set — satellite cannot follow the camera."),this._state="idle",this._entry= {
    t:0
  },this._progress=0,this._animRefreeze=0,this._rebuildKeyframes(),this.on("attr",(function() {
    this._rebuildKeyframes()
  }),this),this._wasMobile=this._mob(),this._onResize=function() {
    var t=this._mob();
    t!==this._wasMobile&&(this._wasMobile=t,this._rebuildKeyframes())
  }
  .bind(this),window.addEventListener("resize",this._onResize),this._curOffset=this.p1Pos.clone(),this._tgtOffset=this.p1Pos.clone(),this._curRot=this._q1.clone(),this._tgtRot=this._q1.clone(),this._worldPos=new pc.Vec3,this._worldRot=new pc.Quat,this._parking=!1,this._parkBlend=0,this._lockCamMat=new pc.Mat4,this._lockCamRot=new pc.Quat,this._posLive=new pc.Vec3,this._posPark=new pc.Vec3,this._rotLive=new pc.Quat,this._rotPark=new pc.Quat,this._parallax=this.entity.script&&this.entity.script.mouseParallax||null,this._parallax&&(this._parallax.applySelf=!1),this._pxPos=new pc.Vec3,this._pxRot=new pc.Quat,this._applyWorld();
  var t=this.animEntity||this.entity;
  t&&t.anim&&(t.anim.playing=!1),this._progressHandler=function(t) {
    this._progress=t
  }
  .bind(this),EventBus.on("scroll:progress",this._progressHandler),this._intro=0,this._enteredEmitted=!1,this._introHandler=function(t) {
    this._intro=t
  }
  .bind(this),EventBus.on("scroll:intro",this._introHandler);
  var e=this;
  this._startHandler=function() {
    "idle"===e._state&&(e._state="entering",e._entry.t=0,gsap.to(e._entry, {
      t:1,duration:e.entryDuration,ease:e.entryEase,onComplete:function() {
        e._markEntered(),e._state="scrolling"
      }
    }),e._playDeploy())
  },window.addEventListener("experienceStart",this._startHandler),this._restartHandler=function() {
    window.gsap&&gsap.killTweensOf(this._entry),this._state="idle",this._entry.t=0,this._intro=0,this._enteredEmitted=!1,this._parking=!1,this._parkBlend=0;
    var t=this.animEntity||this.entity;
    t&&t.anim&&t.anim.baseLayer?(t.anim.playing=!0,t.anim.baseLayer.play(this.animState),this._animRefreeze=2):t&&t.anim&&(t.anim.playing=!1)
  }
  .bind(this),EventBus.on("experience:restart",this._restartHandler)
},SatelliteMover.prototype._playDeploy=function() {
  var t=this.animEntity||this.entity;
  t&&t.anim&&t.anim.baseLayer?(t.anim.playing=!0,t.anim.baseLayer.play(this.animState)):console.warn('[SatelliteMover] No ANIM component found to play "'+this.animState+'".')
},SatelliteMover.prototype._markEntered=function() {
  this._enteredEmitted||(this._enteredEmitted=!0,EventBus.emit("experience:entered"))
},SatelliteMover.prototype._ensureDeployComplete=function() {
  if(!(this._progress<this.deployEndProgress)) {
    var t=this.animEntity||this.entity,e=t&&t.anim&&t.anim.baseLayer;
    if(e) {
      var i=e.activeStateDuration;
      i>0&&e.activeStateCurrentTime<.999*i&&(t.anim.playing=!0,e.activeStateCurrentTime=.999*i)
    }
  }
},SatelliteMover.prototype.getArrival=function() {
  if("idle"===this._state)return 0;
  if("entering"!==this._state)return 1;
  var t=this.entryScrollControl?pc.math.clamp(this._progress/Math.max(1e-4,this.entryScrollRange),0,1):0;
  return pc.math.clamp(Math.max(this._entry.t,this._intro,t),0,1)
},SatelliteMover.prototype._mob=function() {
  return window.innerWidth<=this.mobileBreakpoint
},SatelliteMover.prototype._quat=function(t) {
  return(new pc.Quat).setFromEulerAngles(t.x,t.y,t.z)
},SatelliteMover.prototype._rebuildKeyframes=function() {
  var t=this._mob(),e=t?this.p3PosMobile:this.p3Pos,i=t?this.p4PosMobile:this.p4Pos,s=t?this.p5PosMobile:this.p5Pos;
  this._kfs=[ {
    p:this.p2Progress,pos:this.p2Pos,rot:this._quat(this.p2Rot)
  }, {
    p:this.p3Progress,pos:e,rot:this._quat(this.p3Rot)
  }, {
    p:this.p4Progress,pos:i,rot:this._quat(this.p4Rot)
  }, {
    p:this.p5Progress,pos:s,rot:this._quat(this.p5Rot)
  }],this._q1=this._quat(this.p1Rot),this._endP=this._kfs[this._kfs.length-1].p
},SatelliteMover.prototype.postUpdate=function(t) {
  if(this._cam) {
    if("idle"===this._state) {
      if(this._animRefreeze>0&&0==--this._animRefreeze) {
        var e=this.animEntity||this.entity;
        e&&e.anim&&(e.anim.playing=!1)
      }
      return this._curOffset.copy(this.p1Pos),this._curRot.copy(this._q1),void this._applyWorld()
    }
    if(this._ensureDeployComplete(),"entering"===this._state) {
      var i=this.entryScrollControl?pc.math.clamp(this._progress/Math.max(1e-4,this.entryScrollRange),0,1):0,s=Math.max(this._entry.t,this._intro,i);
      if(s<1)return this._computeTarget(),this._curOffset.lerp(this.p1Pos,this._tgtOffset,s),this._curRot.slerp(this._q1,this._tgtRot,s),void this._applyWorld();
      this._markEntered(),gsap.killTweensOf(this._entry),this._state="scrolling"
    }
    this._computeTarget();
    var r=this.lockToWorld&&this._progress>=this._endP;
    r&&!this._parking?(this._lockCamMat.copy(this._cam.getWorldTransform()),this._lockCamRot.copy(this._cam.getRotation()),this._parking=!0):r||(this._parking=!1);
    var o=Math.max(1e-4,this.parkRelease),a=r?pc.math.clamp((this._progress-this._endP)/o,0,1):0;
    this._parkBlend=a*a*(3-2*a);
    var l=1-Math.pow(1-this.lerpSpeed,60*t);
    this._curOffset.lerp(this._curOffset,this._tgtOffset,l),this._curRot.slerp(this._curRot,this._tgtRot,l),this._applyWorld()
  }
},SatelliteMover.prototype._applyWorld=function() {
  var t=this._curOffset,e=this._curRot,i=this._parallax;
  i&&i.offsetPosition&&(t=this._pxPos.add2(this._curOffset,i.offsetPosition),e=this._pxRot.mul2(this._curRot,i.offsetRotation)),this._cam.getWorldTransform().transformPoint(t,this._posLive),this._rotLive.mul2(this._cam.getRotation(),e),this._parkBlend>0?(this._lockCamMat.transformPoint(t,this._posPark),this._rotPark.mul2(this._lockCamRot,e),this._worldPos.lerp(this._posLive,this._posPark,this._parkBlend),this._worldRot.slerp(this._rotLive,this._rotPark,this._parkBlend)):(this._worldPos.copy(this._posLive),this._worldRot.copy(this._rotLive)),this.entity.setPosition(this._worldPos),this.entity.setRotation(this._worldRot)
},SatelliteMover.prototype._computeTarget=function() {
  var t=this._kfs,e=this._progress;
  if(e<=t[0].p)return this._tgtOffset.copy(t[0].pos),void this._tgtRot.copy(t[0].rot);
  var i=t[t.length-1];
  if(e>=i.p)return this._tgtOffset.copy(i.pos),void this._tgtRot.copy(i.rot);
  for(var s=0;s<t.length-1;s++) {
    var r=t[s],o=t[s+1];
    if(e>=r.p&&e<=o.p) {
      var a=o.p-r.p,l=a>0?(e-r.p)/a:0;
      return this._tgtOffset.lerp(r.pos,o.pos,l),void this._tgtRot.slerp(r.rot,o.rot,l)
    }
  }
},SatelliteMover.prototype.destroy=function() {
  EventBus.off("scroll:progress",this._progressHandler),this._introHandler&&EventBus.off("scroll:intro",this._introHandler),this._restartHandler&&EventBus.off("experience:restart",this._restartHandler),window.removeEventListener("experienceStart",this._startHandler),this._onResize&&window.removeEventListener("resize",this._onResize)
};
