class FilmGrain extends pc.PostEffect {
  constructor(t) {
    super(t),this.intensity=.04,this.time=0;
    var e=["precision highp float;","uniform sampler2D uColorBuffer;","uniform float uTime;","uniform float uIntensity;","uniform vec2 uResolution;","varying vec2 vUv0;","float hash(vec2 p) {","    p = fract(p * vec2(123.34, 456.21));","    p += dot(p, p + 45.32);","    return fract(p.x * p.y);","}","void main() {","    vec4 texColor = texture2D(uColorBuffer, vUv0);","    vec2 pixel = vUv0 * uResolution;","    float t = fract(uTime);","    float grain1 = hash(floor(pixel) + t * 100.0);","    float grain2 = hash(floor(pixel * 0.5) + t * 200.0);","    float noise = (grain1 * 0.7 + grain2 * 0.3) * 2.0 - 1.0;","    float noiseR = noise;","    float noiseG = noise * 0.9;","    float noiseB = noise * 1.1;","    float luminance = dot(texColor.rgb, vec3(0.299, 0.587, 0.114));","    float weight = 1.0 - abs(luminance - 0.5) * 2.0;","    texColor.r += noiseR * uIntensity * weight;","    texColor.g += noiseG * uIntensity * weight;","    texColor.b += noiseB * uIntensity * weight;","    gl_FragColor = texColor;","}"].join("\n");
    this.shader=pc.createShaderFromCode(t,pc.PostEffect.quadVertexShader,e,"FilmGrainShader")
  }
  render(t,e,i) {
    var o=this.device,n=o.scope;
    n.resolve("uColorBuffer").setValue(t.colorBuffer),n.resolve("uTime").setValue(this.time),n.resolve("uIntensity").setValue(this.intensity),n.resolve("uResolution").setValue([t.width,t.height]),pc.drawFullscreenQuad(o,e,this.vertexBuffer,this.shader,i)
  }
}
var MouseParallax=pc.createScript("mouseParallax");

MouseParallax.attributes.add("positionParallax", {
  type:"boolean",default:!0,title:"Enable position offset",description:"ON = the cursor drifts the entity's position (Max position offset). Turn OFF for tilt-only parallax (e.g. the diamond, so it rotates but never slides). Default ON so other entities are unaffected."
}),MouseParallax.attributes.add("maxOffset", {
  type:"vec3",default:[.4,.4,0],title:"Max position offset (x, y, z)"
}),MouseParallax.attributes.add("maxTilt", {
  type:"vec3",default:[6,8,0],title:"Max tilt degrees (pitch X, yaw Y, roll Z)"
}),MouseParallax.attributes.add("smoothing", {
  type:"number",default:.06,min:.001,max:1,title:"Smoothing / inertia (0 = frozen, 1 = instant)"
}),MouseParallax.attributes.add("invertX", {
  type:"boolean",default:!1,title:"Invert horizontal"
}),MouseParallax.attributes.add("invertY", {
  type:"boolean",default:!1,title:"Invert vertical"
}),MouseParallax.attributes.add("applySelf", {
  type:"boolean",default:!0,title:"Apply to this entity (turn OFF if another script consumes the offset)"
}),MouseParallax.attributes.add("freezeAtProgress", {
  type:"boolean",default:!1,title:"Freeze at scroll progress",description:"Turn ON only for the object that should stop reacting to the mouse at a given scroll point (e.g. the diamond). Leave OFF everywhere else."
}),MouseParallax.attributes.add("freezeProgress", {
  type:"number",default:.21,min:0,max:1,precision:4,title:"Freeze Progress",description:'Global scroll progress by which the parallax is fully at rest. Only used when "Freeze at scroll progress" is on.'
}),MouseParallax.attributes.add("freezeFade", {
  type:"number",default:.04,min:1e-4,max:.5,precision:4,title:"Freeze Fade (progress)",description:"How much scroll BEFORE Freeze Progress the parallax takes to ease out to rest (smoothstep). Larger = a longer, gentler release; the object is fully frozen exactly at Freeze Progress. Reversible."
}),MouseParallax.prototype.initialize=function() {
  this._target=new pc.Vec2(0,0),this._smooth=new pc.Vec2(0,0),this._lastProgress=0,this.offsetPosition=new pc.Vec3,this.offsetRotation=new pc.Quat,this._basePos=this.entity.getLocalPosition().clone(),this._baseRot=this.entity.getLocalRotation().clone(),this._tmpPos=new pc.Vec3,this._tmpRot=new pc.Quat,this._onMove=function(t) {
    this._target.set(t.clientX/window.innerWidth*2-1,t.clientY/window.innerHeight*2-1)
  }
  .bind(this),window.addEventListener("mousemove",this._onMove),"undefined"!=typeof EventBus&&EventBus.on&&(this._onProgress=function(t) {
    this._lastProgress=t
  }
  .bind(this),EventBus.on("scroll:progress",this._onProgress))
},MouseParallax.prototype._noCursor=function() {
  return void 0===this._mqCoarse&&(this._mqCoarse=window.matchMedia?window.matchMedia("(pointer: coarse)"):null),this._mqCoarse&&this._mqCoarse.matches||window.innerWidth<=768
},MouseParallax.prototype._freezeWeight=function(t) {
  if(!this.freezeAtProgress)return 1;
  var e=Math.max(1e-4,this.freezeFade),s=pc.math.clamp((this.freezeProgress-t)/e,0,1);
  return s*s*(3-2*s)
},MouseParallax.prototype.update=function(t) {
  var e=1-Math.pow(1-this.smoothing,60*t);
  this._smooth.lerp(this._smooth,this._target,e);
  var s=this._freezeWeight(this._lastProgress);
  this._noCursor()&&(s=0);
  var o=this._smooth.x*(this.invertX?-1:1)*s,i=this._smooth.y*(this.invertY?-1:1)*s;
  this.positionParallax?this.offsetPosition.set(o*this.maxOffset.x,-i*this.maxOffset.y,0*this.maxOffset.z):this.offsetPosition.set(0,0,0),this.offsetRotation.setFromEulerAngles(i*this.maxTilt.x,o*this.maxTilt.y,0),this.applySelf&&(this._tmpPos.add2(this._basePos,this.offsetPosition),this._tmpRot.mul2(this.offsetRotation,this._baseRot),this.entity.setLocalPosition(this._tmpPos),this.entity.setLocalRotation(this._tmpRot))
},MouseParallax.prototype.destroy=function() {
  window.removeEventListener("mousemove",this._onMove),this._onProgress&&"undefined"!=typeof EventBus&&EventBus.off&&EventBus.off("scroll:progress",this._onProgress)
};
