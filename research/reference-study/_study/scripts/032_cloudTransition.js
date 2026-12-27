var CloudTransition=pc.createScript("cloudTransition");

CloudTransition.attributes.add("color", {
  type:"rgb",default:[.5255,.5569,.6314],title:"Cloud Colour"
}),CloudTransition.attributes.add("opacity", {
  type:"number",default:1,min:0,max:1,title:"Opacity",description:"Overall opacity of the cloud curtain."
}),CloudTransition.attributes.add("cloudScale", {
  type:"number",default:2.5,min:.3,max:10,title:"Cloud Scale",description:"Higher = smaller, busier puffs. Lower = big soft clouds."
}),CloudTransition.attributes.add("edge", {
  type:"number",default:.18,min:.02,max:.5,title:"Wispiness",description:"Soft (high) vs crisp (low) cloud edges."
}),CloudTransition.attributes.add("coreHeight", {
  type:"number",default:.18,min:0,max:1,title:"Solid Band Height",description:"Half-height of the always-solid central band (0..1 of the half plane). Hides the cut."
}),CloudTransition.attributes.add("fadeHeight", {
  type:"number",default:.55,min:.05,max:1,title:"Cloud Fade Height",description:"How far the clouds extend (and thin out) beyond the solid band, toward top/bottom."
}),CloudTransition.attributes.add("tilt", {
  type:"number",default:0,min:-45,max:45,title:"Band Tilt (deg)",description:"Tilt the solid band / cloud line diagonally. 0 = horizontal."
}),CloudTransition.attributes.add("edgeMargin", {
  type:"number",default:.12,min:0,max:.4,title:"Edge Safe Margin",description:"Clear space kept at the plane top/bottom edges so clouds are never clipped by the boundary."
}),CloudTransition.attributes.add("speed", {
  type:"number",default:1,min:0,max:5,title:"Drift Speed",description:"How fast the clouds drift/evolve. 0 = frozen."
}),CloudTransition.VS=["attribute vec3 aPosition;","attribute vec2 aUv0;","uniform mat4 matrix_model;","uniform mat4 matrix_viewProjection;","varying vec2 vUv0;","void main(void) {","    vUv0 = aUv0;","    gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0);","}"].join("\n"),CloudTransition.FS=["precision highp float;","varying vec2 vUv0;","uniform vec3  uColor;","uniform float uTime;","uniform float uSpeed;","uniform float uScale;","uniform float uCoreHeight;","uniform float uFadeHeight;","uniform float uEdge;","uniform float uOpacity;","uniform float uAspect;","uniform float uTilt;","uniform float uEdgeMargin;","float hash(vec2 p) {","    p = fract(p * vec2(123.34, 456.21));","    p += dot(p, p + 45.32);","    return fract(p.x * p.y);","}","float vnoise(vec2 p) {","    vec2 i = floor(p);","    vec2 f = fract(p);","    float a = hash(i);","    float b = hash(i + vec2(1.0, 0.0));","    float c = hash(i + vec2(0.0, 1.0));","    float d = hash(i + vec2(1.0, 1.0));","    vec2 u = f * f * (3.0 - 2.0 * f);","    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);","}","float fbm(vec2 p) {","    float v = 0.0;","    float amp = 0.5;","    for (int i = 0; i < 5; i++) {","        v += amp * vnoise(p);","        p *= 2.0;","        amp *= 0.5;","    }","    return v;","}","void main(void) {","    vec2 uv = vec2(vUv0.x * uAspect, vUv0.y) * uScale;","    float t = uTime * uSpeed;","    vec2 drift = vec2(t * 0.04, t * 0.015);","    vec2 q = vec2(fbm(uv + drift), fbm(uv + drift + vec2(3.1, 1.7)));","    float clouds = fbm(uv + 1.2 * q + drift);","    clouds = clamp((clouds - 0.15) * 1.45, 0.0, 1.0);","    vec2  c = vUv0 - 0.5;","    float bandCoord = c.x * uAspect * sin(uTilt) + c.y * cos(uTilt);","    float d = abs(bandCoord) * 2.0;","    float profile = smoothstep(uCoreHeight, uCoreHeight + uFadeHeight, d);","    float coreBias = 1.0 - smoothstep(uCoreHeight, uCoreHeight + uFadeHeight * 0.5, d);","    float density  = clamp(clouds + coreBias, 0.0, 1.0);","    float dEdge = abs(vUv0.y - 0.5) * 2.0;","    density *= 1.0 - smoothstep(1.0 - uEdgeMargin, 1.0 - uEdgeMargin * 0.2, dEdge);","    float alpha = smoothstep(profile - uEdge, profile + uEdge, density) * uOpacity;","    if (alpha <= 0.001) discard;","    gl_FragColor = vec4(uColor, alpha);","}"].join("\n"),CloudTransition.prototype.initialize=function() {
  if(this.entity.render&&0!==this.entity.render.meshInstances.length) {
    this._time=0,this.material=new pc.ShaderMaterial( {
      uniqueName:"CloudTransitionShader",attributes: {
        aPosition:pc.SEMANTIC_POSITION,aUv0:pc.SEMANTIC_TEXCOORD0
      },vertexGLSL:CloudTransition.VS,fragmentGLSL:CloudTransition.FS
    }),this.material.blendType=pc.BLEND_NORMAL,this.material.depthWrite=!1,this.material.cull=pc.CULLFACE_NONE,this.material.update(),this._pushStaticParams(),this._updateAspect(),this.material.setParameter("uTime",0);
    for(var t=this.entity.render.meshInstances,e=0;e<t.length;e++)t[e].material=this.material;
    this.on("attr",(function(t) {
      "color"!==t&&"opacity"!==t&&"cloudScale"!==t&&"edge"!==t&&"coreHeight"!==t&&"fadeHeight"!==t&&"speed"!==t&&"tilt"!==t&&"edgeMargin"!==t||this._pushStaticParams()
    }),this)
  }
  else console.warn("[cloudTransition] No render component / mesh instances on entity.")
},CloudTransition.prototype.update=function(t) {
  this.material&&(this._time+=t,this.material.setParameter("uTime",this._time),this._updateAspect())
},CloudTransition.prototype._pushStaticParams=function() {
  this.material&&(this.material.setParameter("uColor",[this.color.r,this.color.g,this.color.b]),this.material.setParameter("uOpacity",this.opacity),this.material.setParameter("uScale",this.cloudScale),this.material.setParameter("uEdge",this.edge),this.material.setParameter("uCoreHeight",this.coreHeight),this.material.setParameter("uFadeHeight",this.fadeHeight),this.material.setParameter("uSpeed",this.speed),this.material.setParameter("uTilt",this.tilt*Math.PI/180),this.material.setParameter("uEdgeMargin",this.edgeMargin))
},CloudTransition.prototype._updateAspect=function() {
  if(this.material) {
    var t=this.entity.getLocalScale(),e=0!==t.z?t.x/t.z:1;
    this.material.setParameter("uAspect",e)
  }
},CloudTransition.prototype.destroy=function() {
  
};
