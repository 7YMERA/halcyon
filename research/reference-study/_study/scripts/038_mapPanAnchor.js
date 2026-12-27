class SatelliteFeedEffect extends pc.PostEffect {
  constructor(e) {
    super(e),this.intensity=1,this.lens=.15,this.chroma=.008,this.vignette=.35,this.scanlines=.1,this.refAspect2=1;
    var t=["precision highp float;","uniform sampler2D uColorBuffer;","uniform vec2  uResolution;","uniform float uPixelRatio;","uniform float uIntensity;","uniform float uAspect;","uniform float uRefAspect2;","uniform float uLens;","uniform float uChroma;","uniform float uVignette;","uniform float uScanlines;","varying vec2 vUv0;","void main(void) {","    vec2 uv = vUv0;","    vec2 c  = uv - 0.5;","    vec2 ca = vec2(c.x * uAspect, c.y);","    float r2 = dot(ca, ca);","    float r2u = r2 * (uRefAspect2 + 1.0) / (uAspect * uAspect + 1.0);","    vec2 uvD = uv + c * (uLens * uIntensity * r2u);","    vec2 dir = c * (uChroma * uIntensity * r2u);","    float R = texture2D(uColorBuffer, uvD + dir).r;","    vec3  G = texture2D(uColorBuffer, uvD).rgb;","    float B = texture2D(uColorBuffer, uvD - dir).b;","    vec3 col = vec3(R, G.g, B);","    float sl = 0.5 + 0.5 * sin(uv.y * (uResolution.y / uPixelRatio) * 1.5);","    col *= 1.0 - (uScanlines * uIntensity) * (1.0 - sl);","    float vigMask = smoothstep(0.15, 0.9, r2u * 2.0);","    col *= 1.0 - (uVignette * uIntensity) * vigMask;","    gl_FragColor = vec4(col, 1.0);","}"].join("\n");
    this.shader=pc.createShaderFromCode(e,pc.PostEffect.quadVertexShader,t,"SatelliteFeedShader")
  }
  render(e,t,s) {
    var i=this.device,r=i.scope,a=i.canvas&&i.canvas.clientWidth||e.width;
    r.resolve("uColorBuffer").setValue(e.colorBuffer),r.resolve("uResolution").setValue([e.width,e.height]),r.resolve("uPixelRatio").setValue(e.width/a),r.resolve("uIntensity").setValue(this.intensity),r.resolve("uAspect").setValue(e.width/e.height),r.resolve("uRefAspect2").setValue(this.refAspect2),r.resolve("uLens").setValue(this.lens),r.resolve("uChroma").setValue(this.chroma),r.resolve("uVignette").setValue(this.vignette),r.resolve("uScanlines").setValue(this.scanlines),pc.drawFullscreenQuad(i,t,this.vertexBuffer,this.shader,s)
  }
}
var MapPanAnchor=pc.createScript("mapPanAnchor");

MapPanAnchor.attributes.add("mapEntity", {
  type:"entity",title:"Map Entity",description:"The entity carrying the satelliteFeed script."
}),MapPanAnchor.attributes.add("camera", {
  type:"entity",title:"Camera (optional)",description:"Camera viewing the scene. Auto-detected if empty."
}),MapPanAnchor.attributes.add("strength", {
  type:"number",default:1,min:0,max:2,title:"Anchor Strength",description:"1 = move exactly with the map. <1 lets the objects lag behind for a parallax feel."
}),MapPanAnchor.attributes.add("engageStart", {
  type:"number",default:0,min:0,max:1,precision:4,title:"Engage Start (progress)",description:"Scroll progress at which the objects START following the map pan (e.g. 0.16 = when the diamond begins moving on the map). 0 = always linked."
}),MapPanAnchor.attributes.add("engageFade", {
  type:"number",default:.02,min:1e-4,max:.5,precision:4,title:"Engage Fade (progress)",description:"Scroll width AFTER Engage Start over which the link eases in from 0 to full (smoothstep), so the objects never jump to the panned position."
}),MapPanAnchor.attributes.add("panSmoothing", {
  type:"number",default:.08,min:.001,max:1,precision:3,title:"Engage Smoothing",description:"Time-based inertia on the ENGAGE transition only (like MouseParallax's smoothing). The hand-off into/out of map tracking glides instead of kinking; once fully engaged the objects are rigidly locked to the pan again (no trailing). Lower = floatier hand-off, 1 = instant."
}),MapPanAnchor.prototype.initialize=function() {
  this._feed=null,this._cam=null,this._base=new pc.Vec3,this._s0=new pc.Vec3,this._p1=new pc.Vec3,this._w=0,this._lastProgress=0,"undefined"!=typeof EventBus&&EventBus.on&&(this._onProgress=function(t) {
    this._lastProgress=t
  }
  .bind(this),EventBus.on("scroll:progress",this._onProgress))
},MapPanAnchor.prototype._engageWeight=function(t) {
  if(this.engageStart<=0)return 1;
  var e=Math.max(1e-4,this.engageFade),i=pc.math.clamp((t-this.engageStart)/e,0,1);
  return i*i*(3-2*i)
},MapPanAnchor.prototype.postInitialize=function() {
  this.mapEntity&&this.mapEntity.script&&this.mapEntity.script.satelliteFeed?this._feed=this.mapEntity.script.satelliteFeed:console.warn("[mapPanAnchor] Map Entity has no satelliteFeed script."),this._cam=this.camera&&this.camera.camera?this.camera:this._findCamera(),this._base.copy(this.entity.getPosition())
},MapPanAnchor.prototype.postUpdate=function(t) {
  if(this._feed&&this._cam&&this._cam.camera) {
    var e=this._engageWeight(this._lastProgress),i=1-Math.pow(1-this.panSmoothing,60*(t||.016));
    if(this._w+=(e-this._w)*i,Math.abs(e-this._w)<.001&&(this._w=e),(e=this._w)<=0)this.entity.setPosition(this._base);
    else {
      var a=this.app.graphicsDevice,n=a.canvas.clientWidth||a.width,s=a.canvas.clientHeight||a.height,r=1,o=1,h=this._feed.getTextureSize();
      if(h) {
        var p=n/s,c=h.width/h.height;
        p>c?o=p/c:r=c/p
      }
      var l=this._feed.panX*r*this.strength*e,d=this._feed.panY*o*this.strength*e;
      this._cam.camera.worldToScreen(this._base,this._s0),this._cam.camera.screenToWorld(this._s0.x-l*n,this._s0.y-d*s,this._s0.z,this._p1),this.entity.setPosition(this._p1)
    }
  }
},MapPanAnchor.prototype._findCamera=function() {
  for(var t=this.app.root.findComponents("camera"),e=0;e<t.length;e++)if(t[e].enabled&&!t[e].renderTarget)return t[e].entity;
  return t.length?t[0].entity:null
},MapPanAnchor.prototype.destroy=function() {
  this._onProgress&&"undefined"!=typeof EventBus&&EventBus.off&&EventBus.off("scroll:progress",this._onProgress)
};
