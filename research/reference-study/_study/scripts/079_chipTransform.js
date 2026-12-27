var ChipTransform=pc.createScript("chipTransform");

ChipTransform.attributes.add("startProgress", {
  type:"number",default:.556,min:0,max:1,precision:4,title:"Collapse Start",description:"The chip is solid before this; the blocks begin collapsing here."
}),ChipTransform.attributes.add("endProgress", {
  type:"number",default:.563,min:0,max:1,precision:4,title:"Collapse End",description:"The chip is fully gone by here. Keep <= 0.57 (the SceneChip cut)."
}),ChipTransform.attributes.add("blockSize", {
  type:"number",default:.5,min:.01,precision:3,title:"Block Size (local units)",description:"Edge length of each collapsing block, in the chip's LOCAL space. Smaller = finer shatter (more, smaller blocks). Tune to the chip's local dimensions."
}),ChipTransform.attributes.add("implosion", {
  type:"number",default:.4,min:0,max:1,precision:3,title:"Implosion",description:"How much the blocks converge toward the entity pivot as they collapse. 0 = each block just shrinks where it sits (crumble in place); 1 = everything sucks into the pivot. Assumes the pivot is near the chip centre."
}),ChipTransform.attributes.add("scatter", {
  type:"number",default:0,min:0,precision:3,title:"Scatter (local units)",description:"Chaotic outward drift added as the blocks collapse. 0 = none. Small values add a little explosive chaos on top of the shrink."
}),ChipTransform.attributes.add("spin", {
  type:"number",default:.75,min:0,max:5,precision:3,title:"Spin (turns)",description:"How many full turns each block tumbles through while it collapses."
}),ChipTransform.attributes.add("stagger", {
  type:"number",default:.5,min:0,max:1,precision:3,title:"Stagger",description:"Per-block timing spread. 0 = all blocks collapse together; higher = a more organic ripple as some blocks go before others."
}),ChipTransform.attributes.add("debug", {
  type:"boolean",default:!1,title:"Debug (console)"
}),ChipTransform.NOISE_CHUNK=["float hash(vec3 p) {","    p = fract(p * 0.3183099 + 0.1);","    p *= 17.0;","    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));","}","mat4 rotationMatrix(vec3 axis, float angle) {","    axis = normalize(axis);","    float s = sin(angle);","    float c = cos(angle);","    float oc = 1.0 - c;","    return mat4(oc*axis.x*axis.x + c,        oc*axis.x*axis.y - axis.z*s,  oc*axis.z*axis.x + axis.y*s,  0.0,","                oc*axis.x*axis.y + axis.z*s, oc*axis.y*axis.y + c,         oc*axis.y*axis.z - axis.x*s,  0.0,","                oc*axis.z*axis.x - axis.y*s, oc*axis.y*axis.z + axis.x*s,  oc*axis.z*axis.z + c,         0.0,","                0.0,                         0.0,                          0.0,                          1.0);","}"].join("\n"),ChipTransform.TRANSFORM_CHUNK=["uniform float uProgress;","uniform float uBlockSize;","uniform float uImplosion;","uniform float uScatter;","uniform float uSpin;","uniform float uStagger;","vec4 getPosition() {","    vec3 pos = vertex_position.xyz;","    vec3 blockID = floor(pos / uBlockSize);","    float rnd = hash(blockID);","    vec3 randomDir = normalize(vec3(hash(blockID + 13.1), hash(blockID + 47.7), hash(blockID + 101.3)) - 0.5 + 1e-4);","    float lp = smoothstep(0.0, 1.0, uProgress * (1.0 + uStagger) - rnd * uStagger);","    vec3 blockCenter = (blockID + 0.5) * uBlockSize;","    vec3 localPos = pos - blockCenter;","    localPos *= (1.0 - lp);","    float ang = lp * uSpin * 6.28318530718;","    localPos = (rotationMatrix(randomDir, ang) * vec4(localPos, 1.0)).xyz;","    vec3 center = mix(blockCenter, vec3(0.0), lp * uImplosion) + randomDir * uScatter * lp;","    pos = center + localPos;","    dModelMatrix = getModelMatrix();","    vec4 posW = dModelMatrix * vec4(pos, 1.0);","    dPositionW = posW.xyz;","    return matrix_viewProjection * posW;","}","vec3 getWorldPosition() { return dPositionW; }"].join("\n"),ChipTransform.prototype._log=function() {
  if(this.debug) {
    var s=Array.prototype.slice.call(arguments);
    s.unshift("[chipTransform:"+(this.entity?this.entity.name:"?")+"]"),console.log.apply(console,s)
  }
},ChipTransform.prototype.initialize=function() {
  this._p=0,this._built=!1,this._slots=null,this._clones=null,this._shadows=null,this._shown="original","undefined"!=typeof EventBus&&EventBus.on&&(this._onProgress=function(s) {
    this._p=s
  }
  .bind(this),EventBus.on("scroll:progress",this._onProgress)),this.on("attr",this._pushUniforms,this),this.on("enable",(function() {
    this._applyState()
  }),this),this.on("disable",(function() {
    this._restore()
  }),this),this.on("destroy",(function() {
    this._onProgress&&"undefined"!=typeof EventBus&&EventBus.off&&EventBus.off("scroll:progress",this._onProgress),this._restore()
  }),this)
},ChipTransform.prototype._build=function() {
  var s=this.entity.findComponents("render"),t=this.entity.findComponents("model");
  t&&t.length&&(s=s.concat(t)),this._slots=[],this._clones=[],this._shadows=[];
  var o= {
    
  };
  s.forEach((function(s) {
    "boolean"==typeof s.castShadows&&this._shadows.push( {
      comp:s,castShadows:s.castShadows
    }),s.meshInstances.forEach((function(s) {
      var t=s.material;if(t&&"function"==typeof t.getShaderChunks) {
        var i=o[t.id];if(!i)(i=t.clone()).name=t.name+"_chipCollapse",i.shaderChunkAPIVersion=1.65,i.getShaderChunks(pc.SHADERLANGUAGE_GLSL).set("transformVS",ChipTransform.NOISE_CHUNK+"\n"+ChipTransform.TRANSFORM_CHUNK),i.update(),o[t.id]=i,this._clones.push(i);this._slots.push( {
          mi:s,original:t,clone:i
        })
      }
    }),this)
  }),this),this._slots.length||console.warn('[chipTransform] No standard-material meshes found to collapse under "'+this.entity.name+'".'),this._pushUniforms(),this._log("built —",this._slots.length,"mesh instances,",this._clones.length,"materials")
},ChipTransform.prototype._pushUniforms=function() {
  if(this._clones)for(var s=0;s<this._clones.length;s++) {
    var t=this._clones[s];
    t.setParameter("uBlockSize",this.blockSize),t.setParameter("uImplosion",this.implosion),t.setParameter("uScatter",this.scatter),t.setParameter("uSpin",this.spin),t.setParameter("uStagger",this.stagger)
  }
},ChipTransform.prototype._assign=function(s) {
  if(this._slots&&this._shown!==s) {
    for(var t="clone"===s,o=0;o<this._slots.length;o++) {
      var i=this._slots[o];
      i.mi.material=t?i.clone:i.original
    }
    for(var e=0;e<this._shadows.length;e++)this._shadows[e].comp.castShadows=!t&&this._shadows[e].castShadows;
    this._shown=s
  }
},ChipTransform.prototype._restore=function() {
  this._assign("original")
},ChipTransform.prototype.update=function() {
  this._applyState()
},ChipTransform.prototype._applyState=function() {
  this._built||(this._build(),this._built=!0);
  var s=this._ramp(this._p,this.startProgress,this.endProgress);
  if(s<=1e-4)this._assign("original");
  else {
    this._assign("clone");
    for(var t=0;t<this._clones.length;t++)this._clones[t].setParameter("uProgress",s)
  }
},ChipTransform.prototype._ramp=function(s,t,o) {
  if(o===t)return s<t?0:1;
  var i=pc.math.clamp((s-t)/(o-t),0,1);
  return i*i*(3-2*i)
};
