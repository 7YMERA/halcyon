var ChipDissolve=pc.createScript("chipDissolve");

ChipDissolve.attributes.add("chipFadeStart", {
  type:"number",default:.556,min:0,max:1,precision:4,title:"Chip Fade Start",description:"The chip body starts disappearing from the centre outward. Solid before this."
}),ChipDissolve.attributes.add("dissolveEnd", {
  type:"number",default:.563,min:0,max:1,precision:4,title:"Dissolve End",description:"The chip is fully cleared by here. Keep <= 0.57 (the SceneChip cut)."
}),ChipDissolve.attributes.add("chipFadeSoftness", {
  type:"number",default:.35,min:.02,max:1.5,precision:3,title:"Chip Fade Softness",description:"Width of the soft fading band that sweeps from the centre outward (fraction of the chip half-size). Higher = a broader, gentler fade."
}),ChipDissolve.attributes.add("chipFadeReach", {
  type:"number",default:1.25,min:.5,max:2.5,precision:3,title:"Chip Fade Reach",description:"How far past the centre the fade front travels by Dissolve End, as a multiple of the chip half-size. 1 ≈ the chip edge; slightly above guarantees the chip clears completely."
}),ChipDissolve.attributes.add("debug", {
  type:"boolean",default:!1,title:"Debug (console)",description:"Log build + fade state to the console."
}),ChipDissolve.FADE_GLSL=["uniform vec3  uCenterW;","uniform vec3  uUpW;","uniform float uFadeFront;","uniform float uFadeEdge;","void getOpacity() {","    float ad = abs(dot(vPositionW - uCenterW, uUpW));","    dAlpha = smoothstep(uFadeFront - uFadeEdge, uFadeFront + uFadeEdge, ad);","}"].join("\n"),ChipDissolve.prototype._log=function() {
  if(this.debug) {
    var e=Array.prototype.slice.call(arguments);
    e.unshift("[chipDissolve:"+(this.entity?this.entity.name:"?")+"]"),console.log.apply(console,e)
  }
},ChipDissolve.prototype.initialize=function() {
  this._p=0,this._measured=!1,this._size=1,this._center=new pc.Vec3,this._centerW=new pc.Vec3,this._wscale=new pc.Vec3,this._camera=null,this._slots=null,this._clones=null,this._shadowComps=null,this._chipShown="original","undefined"!=typeof EventBus&&EventBus.on&&(this._onProgress=function(e) {
    this._p=e
  }
  .bind(this),EventBus.on("scroll:progress",this._onProgress)),this.on("disable",(function() {
    this._restoreChip()
  }),this),this.on("destroy",(function() {
    this._onProgress&&"undefined"!=typeof EventBus&&EventBus.off&&EventBus.off("scroll:progress",this._onProgress),this._restoreChip()
  }),this)
},ChipDissolve.prototype._measureChip=function() {
  if(this.entity.getWorldTransform().getScale(this._wscale),Math.max(this._wscale.x,this._wscale.y,this._wscale.z)<1e-4)return!1;
  for(var e=(new pc.Mat4).copy(this.entity.getWorldTransform()).invert(),t=new pc.Mat4,s=new pc.BoundingBox,i=null,o=[this.entity];o.length;) {
    var a=o.pop(),n=a.render||a.model;
    if(n&&n.meshInstances)for(var h=0;h<n.meshInstances.length;h++) {
      var r=n.meshInstances[h];
      r.mesh&&r.mesh.aabb&&(t.mul2(e,r.node.getWorldTransform()),s.setFromTransformedAabb(r.mesh.aabb,t),i?i.add(s):(i=new pc.BoundingBox).copy(s))
    }
    if(a.children)for(var p=0;p<a.children.length;p++)o.push(a.children[p])
  }
  if(!i)return!1;
  this._center.copy(i.center);
  var l=i.halfExtents;
  return this._size=Math.max(.001,Math.max(l.x,l.y,l.z)),this._log("measured — half-size",this._size.toFixed(3)),!0
},ChipDissolve.prototype._buildChipDissolve=function() {
  var e=this.entity.findComponents("render"),t=this.entity.findComponents("model");
  t&&t.length&&(e=e.concat(t)),this._slots=[],this._clones=[],this._shadowComps=[];
  var s= {
    
  };
  e.forEach((function(e) {
    "boolean"==typeof e.castShadows&&this._shadowComps.push( {
      comp:e,castShadows:e.castShadows
    }),e.meshInstances.forEach((function(e) {
      var t=e.material;if(t&&"function"==typeof t.getShaderChunks) {
        var i=s[t.id];i||((i=t.clone()).name=t.name+"_chipFade",i.shaderChunkAPIVersion=1.65,i.blendType=pc.BLEND_NORMAL,i.depthWrite=!0,i.alphaTest=.02,i.opacity=1,i.getShaderChunks(pc.SHADERLANGUAGE_GLSL).set("opacityPS",ChipDissolve.FADE_GLSL),i.update(),s[t.id]=i,this._clones.push(i)),this._slots.push( {
          mi:e,original:t,clone:i
        })
      }
    }),this)
  }),this),this._slots.length||console.warn('[chipDissolve] No standard-material meshes found to fade under "'+this.entity.name+'".')
},ChipDissolve.prototype._setChipFace=function(e) {
  if(this._clones&&this._clones.length) {
    var t=this.entity.getWorldTransform();
    t.transformPoint(this._center,this._centerW),t.getScale(this._wscale);
    for(var s=this._camUp(),i=Math.max(this._wscale.x,this._wscale.y,this._wscale.z)*this._size,o=Math.max(.001,this.chipFadeSoftness*i),a=-o+e*(i*this.chipFadeReach+2*o),n=this._centerW,h=0;h<this._clones.length;h++) {
      var r=this._clones[h];
      r.setParameter("uCenterW",[n.x,n.y,n.z]),r.setParameter("uUpW",[s.x,s.y,s.z]),r.setParameter("uFadeFront",a),r.setParameter("uFadeEdge",o)
    }
  }
},ChipDissolve.prototype._camUp=function() {
  if(!this._camera||!this._camera.camera) {
    var e=this.app.root.findComponents("camera");
    this._camera=e.length?e[0].entity:null
  }
  return this._camera?this._camera.up:pc.Vec3.UP
},ChipDissolve.prototype._assignChip=function(e) {
  if(this._slots&&this._chipShown!==e) {
    for(var t="clone"===e,s=0;s<this._slots.length;s++) {
      var i=this._slots[s];
      i.mi.material=t?i.clone:i.original
    }
    for(var o=0;o<this._shadowComps.length;o++)this._shadowComps[o].comp.castShadows=!t&&this._shadowComps[o].castShadows;
    this._chipShown=e
  }
},ChipDissolve.prototype._restoreChip=function() {
  this._assignChip("original")
},ChipDissolve.prototype.update=function() {
  if(!this._measured) {
    if(!this._measureChip())return;
    this._measured=!0,this._buildChipDissolve()
  }
  var e=this._p,t=this._ramp(e,this.chipFadeStart,this.dissolveEnd);
  t<=1e-4?this._assignChip("original"):(this._assignChip("clone"),this._setChipFace(t))
},ChipDissolve.prototype._ramp=function(e,t,s) {
  if(s===t)return e<t?0:1;
  var i=pc.math.clamp((e-t)/(s-t),0,1);
  return i*i*(3-2*i)
};
