var PodFade=pc.createScript("podFade");

PodFade.attributes.add("gradientPosition", {
  type:"number",default:.35,min:0,max:1,precision:3,title:"Gradient Position (0 = bottom, 1 = top)",description:"Where the middle of the fade sits along the pods' height. Measured against the object's auto-detected world-space vertical bounds."
}),PodFade.attributes.add("smoothness", {
  type:"number",default:.3,min:0,max:1,precision:3,title:"Smoothness (softness of the transition)",description:"Height of the soft band, as a fraction of the object's total height. 0 = a hard cut line; 1 = spread across the whole object."
}),PodFade.attributes.add("fadeTop", {
  type:"boolean",default:!1,title:"Invert (fade the TOP instead of the bottom)"
}),PodFade.attributes.add("minOpacity", {
  type:"number",default:0,min:0,max:1,precision:3,title:"Min Opacity (how faded the faded end gets)",description:"0 = the faded end vanishes completely; raise it to leave the bottom as a faint ghost instead of fully gone."
}),PodFade.attributes.add("autoBounds", {
  type:"boolean",default:!0,title:"Auto bounds (measure the pods' height automatically)"
}),PodFade.attributes.add("worldMinY", {
  type:"number",default:0,precision:3,title:"Manual Bottom Y (world)  — used when Auto bounds is off"
}),PodFade.attributes.add("worldMaxY", {
  type:"number",default:1,precision:3,title:"Manual Top Y (world)  — used when Auto bounds is off"
}),PodFade.attributes.add("targetMaterial", {
  type:"asset",assetType:"material",title:"Target Material",description:"Only the mesh instances using this material are faded. Leave empty to fade every material on the entity."
}),PodFade.attributes.add("doubleSided", {
  type:"boolean",default:!0,title:"Double Sided (fade & light both face directions)",description:"On = every face fades and is lit correctly (fixes black interior faces once the pod turns transparent). Off = only outward faces render."
}),PodFade.attributes.add("keepShadows", {
  type:"boolean",default:!1,title:"Keep casting shadows (may not compile if pods cast shadows)"
}),PodFade.OPACITY_GLSL=["uniform float uLoY;","uniform float uHiY;","uniform float uMinOpacity;","uniform float uInvert;","uniform float uOpacity;","void getOpacity() {","    float t = clamp((vPositionW.y - uLoY) / max(uHiY - uLoY, 1e-5), 0.0, 1.0);","    t = t * t * (3.0 - 2.0 * t);","    float keep = mix(t, 1.0 - t, uInvert);","    dAlpha = mix(uMinOpacity, 1.0, keep) * uOpacity;","}"].join("\n"),PodFade.prototype.initialize=function() {
  var t=this.entity.findComponents("render"),e=this.entity.findComponents("model");
  e&&e.length&&(t=t.concat(e)),this._slots=[],this._clones=[],this._comps=[],this._shadowState=[];
  var a= {
    
  },i=this.targetMaterial&&this.targetMaterial.resource;
  if(t.forEach((function(t) {
    var e=!1;t.meshInstances.forEach((function(t) {
      var o=t.material;if(o&&(!i||o===i||i.name&&o.name===i.name)) {
        e=!0;var s=a[o.id];s||((s=o.clone()).name=o.name+"_podFade",s.shaderChunkAPIVersion=1.65,s.blendType=pc.BLEND_NORMAL,s.depthWrite=!1,s.cull=this.doubleSided?pc.CULLFACE_NONE:pc.CULLFACE_BACK,s.twoSidedLighting=this.doubleSided,s.getShaderChunks(pc.SHADERLANGUAGE_GLSL).set("opacityPS",PodFade.OPACITY_GLSL),s.update(),a[o.id]=s,this._clones.push(s)),this._slots.push( {
          mi:t,original:o,clone:s
        })
      }
    }),this),e&&(this._comps.push(t),"boolean"==typeof t.castShadows&&this._shadowState.push( {
      comp:t,castShadows:t.castShadows
    }))
  }),this),this._slots.length) {
    if(!this.keepShadows)for(var o=0;o<this._shadowState.length;o++)this._shadowState[o].comp.castShadows=!1;
    this._apply();
    for(var s=0;s<this._slots.length;s++)this._slots[s].mi.material=this._slots[s].clone;
    console.log('[podFade] ready on "'+this.entity.name+'": '+this._slots.length+" mesh instance(s), "+this._clones.length+" material(s)."),this.on("attr",this._apply,this),this.on("destroy",this._restore,this)
  }
  else console.warn('[podFade] No mesh instances matched under "'+this.entity.name+(i?'" for Target Material "'+(i.name||this.targetMaterial.name)+'"':'"')+" — nothing to fade. Is the script on the pod root, and is the right material dropped in?")
},PodFade.prototype._measureBounds=function() {
  for(var t=null,e=0;e<this._slots.length;e++) {
    var a=this._slots[e].mi.aabb;
    a&&(t?t.add(a):t=a.clone())
  }
  return t? {
    min:t.getMin().y,max:t.getMax().y
  }
  : {
    min:0,max:1
  }
},PodFade.prototype._apply=function() {
  var t,e;
  if(this.autoBounds) {
    var a=this._measureBounds();
    t=a.min,e=a.max
  }
  else t=Math.min(this.worldMinY,this.worldMaxY),e=Math.max(this.worldMinY,this.worldMaxY);
  var i=Math.max(e-t,1e-5),o=t+this.gradientPosition*i,s=.5*Math.max(this.smoothness,1e-4)*i,d=this._lastDoubleSided!==this.doubleSided;
  this._lastDoubleSided=this.doubleSided;
  for(var n=0;n<this._clones.length;n++) {
    var r=this._clones[n];
    r.setParameter("uLoY",o-s),r.setParameter("uHiY",o+s),r.setParameter("uMinOpacity",this.minOpacity),r.setParameter("uInvert",this.fadeTop?1:0),r.setParameter("uOpacity",1),d&&(r.cull=this.doubleSided?pc.CULLFACE_NONE:pc.CULLFACE_BACK,r.twoSidedLighting=this.doubleSided,r.update())
  }
},PodFade.prototype._restore=function() {
  if(this._slots)for(var t=0;t<this._slots.length;t++)this._slots[t].mi.material=this._slots[t].original;
  for(var e=0;e<this._shadowState.length;e++)this._shadowState[e].comp.castShadows=this._shadowState[e].castShadows;
  this._slots=null
};
