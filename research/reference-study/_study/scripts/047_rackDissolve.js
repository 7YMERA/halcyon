var RackDissolve=pc.createScript("rackDissolve");

RackDissolve.attributes.add("startProgress", {
  type:"number",default:.48,min:0,max:1,precision:4,title:"Start (rack begins to dissolve)"
}),RackDissolve.attributes.add("endProgress", {
  type:"number",default:.56,min:0,max:1,precision:4,title:"End (rack fully gone — Chip has taken over)"
}),RackDissolve.attributes.add("lockRotation", {
  type:"boolean",default:!0,title:"Lock rotation during dissolve (freeze RotateObject)"
}),RackDissolve.attributes.add("rotateEntity", {
  type:"entity",title:"Rotation Entity (with RotateObject) — defaults to this entity"
}),RackDissolve.attributes.add("lockStartProgress", {
  type:"number",default:.48,min:0,max:1,precision:4,title:"Rotation lock: lock AT (progress)",description:"Scroll progress at which the rack's rotation locks (freezes at the last orientation). Independent of the dissolve Start — set it later than Start to keep dragging available for the first part of the dissolve."
}),RackDissolve.attributes.add("unlockProgress", {
  type:"number",default:1,min:0,max:1,precision:4,title:"Rotation lock: unlock AT (progress)",description:"Scroll progress at which the lock releases and dragging returns. Keep it ≥ Lock At; 1 = locked through the whole window."
}),RackDissolve.attributes.add("noiseScale", {
  type:"number",default:3,min:.05,precision:3,title:"Dissolve Grain (higher = smaller, busier flecks)"
}),RackDissolve.attributes.add("burnColor", {
  type:"rgb",default:[1,.45,.12],title:"Burn Edge Colour"
}),RackDissolve.attributes.add("burnGlow", {
  type:"number",default:4,min:0,max:12,precision:2,title:"Burn Edge Glow (emissive intensity)"
}),RackDissolve.attributes.add("burnWidth", {
  type:"number",default:.12,min:.001,max:.6,precision:3,title:"Burn Edge Width (thickness of the glowing front)"
}),RackDissolve.NOISE_GLSL=["#ifndef RACK_DISSOLVE_NOISE","#define RACK_DISSOLVE_NOISE","uniform float uFaceAlpha;","uniform float uNoiseScale;","float rdHash(vec3 p) {","    p = fract(p * 0.3183099 + 0.1);","    p *= 17.0;","    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));","}","float rdValueNoise(vec3 x) {","    vec3 i = floor(x);","    vec3 f = fract(x);","    f = f * f * (3.0 - 2.0 * f);","    return mix(mix(mix(rdHash(i + vec3(0.0,0.0,0.0)), rdHash(i + vec3(1.0,0.0,0.0)), f.x),","                   mix(rdHash(i + vec3(0.0,1.0,0.0)), rdHash(i + vec3(1.0,1.0,0.0)), f.x), f.y),","               mix(mix(rdHash(i + vec3(0.0,0.0,1.0)), rdHash(i + vec3(1.0,0.0,1.0)), f.x),","                   mix(rdHash(i + vec3(0.0,1.0,1.0)), rdHash(i + vec3(1.0,1.0,1.0)), f.x), f.y), f.z);","}","float rdDissolveNoise() {","    vec3 p = vPositionW * uNoiseScale;","    return rdValueNoise(p) * 0.65 + rdValueNoise(p * 2.7) * 0.35;","}","float rdThreshold() { return (1.0 - uFaceAlpha) * 1.05 - 0.025; }","#endif"].join("\n"),RackDissolve.OPACITY_GLSL=RackDissolve.NOISE_GLSL+"\n"+["void getOpacity() {","    dAlpha = step(rdThreshold(), rdDissolveNoise());","}"].join("\n"),RackDissolve.EMISSIVE_GLSL=RackDissolve.NOISE_GLSL+"\n"+["uniform vec3 uBurnColor;","uniform float uBurnGlow;","uniform float uBurnWidth;","void getEmission() {","    float th = rdThreshold();","    float n  = rdDissolveNoise();","    float band = 1.0 - smoothstep(th, th + uBurnWidth, n);","    band *= smoothstep(0.0, 0.04, th);","    dEmission = uBurnColor * (band * uBurnGlow);","}"].join("\n"),RackDissolve.prototype.initialize=function() {
  var t=this.entity.findComponents("render"),s=this.entity.findComponents("model");
  s&&s.length&&(t=t.concat(s)),this._slots=[],this._clones=[],this._showing="original",this._shadowComps=[];
  var e= {
    
  };
  if(t.forEach((function(t) {
    "boolean"==typeof t.castShadows&&this._shadowComps.push( {
      comp:t,castShadows:t.castShadows
    }),t.meshInstances.forEach((function(t) {
      var s=t.material;if(s) {
        var o=e[s.id];if(!o) {
          (o=s.clone()).name=s.name+"_rackDissolve",o.shaderChunkAPIVersion=1.65,o.blendType=pc.BLEND_NONE,o.alphaTest=.5,o.depthWrite=!0;var i=o.getShaderChunks(pc.SHADERLANGUAGE_GLSL);i.set("opacityPS",RackDissolve.OPACITY_GLSL),i.set("emissivePS",RackDissolve.EMISSIVE_GLSL),o.update(),e[s.id]=o,this._clones.push(o)
        }
        this._slots.push( {
          mi:t,original:s,clone:o
        })
      }
    }),this)
  }),this),this._slots.length) {
    console.log('[rackDissolve] ready on "'+this.entity.name+'": '+this._slots.length+" mesh instance(s), "+this._clones.length+" material(s).");
    var o=this.rotateEntity||this.entity;
    this._rotator=o&&o.script&&o.script.rotateObject||null,this._locked=!1,this._pushParams(),this._handler=this._onProgress.bind(this),EventBus.on("scroll:progress",this._handler),this.on("attr",this._pushParams,this),this._onProgress(0)
  }
  else console.warn('[rackDissolve] Found NO mesh instances under "'+this.entity.name+'" — nothing to dissolve. Is the script on the rack root that contains the meshes?')
},RackDissolve.prototype._pushParams=function() {
  for(var t=0;t<this._clones.length;t++) {
    var s=this._clones[t];
    s.setParameter("uNoiseScale",this.noiseScale),s.setParameter("uBurnColor",[this.burnColor.r,this.burnColor.g,this.burnColor.b]),s.setParameter("uBurnGlow",this.burnGlow),s.setParameter("uBurnWidth",this.burnWidth)
  }
},RackDissolve.prototype._onProgress=function(t) {
  if(this._setLock(t>this.lockStartProgress&&t<=this.unlockProgress),t<=this.startProgress)return this._setFace(1),void this._assign("original");
  if(t>=this.endProgress)return this._setFace(0),void this._assign("clone");
  var s=this.endProgress-this.startProgress,e=s>0?(t-this.startProgress)/s:1;
  this._assign("clone"),this._setFace(1-e)
},RackDissolve.prototype._setFace=function(t) {
  for(var s=0;s<this._clones.length;s++)this._clones[s].setParameter("uFaceAlpha",t)
},RackDissolve.prototype._setLock=function(t) {
  this.lockRotation&&this._rotator&&this._locked!==t&&(this._rotator.inputLocked=t,this._locked=t)
},RackDissolve.prototype._assign=function(t) {
  if(this._showing!==t) {
    for(var s="clone"===t,e=0;e<this._slots.length;e++) {
      var o=this._slots[e];
      o.mi.material=s?o.clone:o.original
    }
    for(var i=0;i<this._shadowComps.length;i++)this._shadowComps[i].comp.castShadows=!s&&this._shadowComps[i].castShadows;
    this._showing=t
  }
},RackDissolve.prototype.destroy=function() {
  this._handler&&EventBus.off("scroll:progress",this._handler),this._slots&&this._assign("original"),this._rotator&&this._locked&&(this._rotator.inputLocked=!1)
};
