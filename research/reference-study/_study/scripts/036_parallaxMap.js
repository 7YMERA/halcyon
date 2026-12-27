var ParallaxMap=pc.createScript("parallaxMap");

ParallaxMap.attributes.add("textureAsset", {
  type:"asset",assetType:"texture",title:"Image Texture (optional)",description:"Leave empty to reuse the texture already on the plane (set by textureMap)."
}),ParallaxMap.attributes.add("useAlpha", {
  type:"boolean",default:!0,title:"Use Image Transparency",description:"Blend using the image's alpha channel (same as textureMap)."
}),ParallaxMap.attributes.add("depthScale", {
  type:"number",default:.06,min:0,max:.5,title:"Depth Strength",description:"How much apparent relief. 0 = flat, higher = deeper (too high smears at grazing angles)."
}),ParallaxMap.attributes.add("heightContrast", {
  type:"number",default:1,min:.25,max:4,title:"Height Contrast",description:"Curve on brightness→height. >1 exaggerates highs/lows, <1 flattens."
}),ParallaxMap.attributes.add("invertDepth", {
  type:"boolean",default:!1,title:"Invert Depth",description:'Flip which tones are "raised". On = dark areas pop out instead of bright ones.'
}),ParallaxMap.attributes.add("quality", {
  type:"number",default:24,min:8,max:64,precision:0,title:"Quality (steps)",description:"Ray-march samples. Higher = crisper relief, slightly heavier."
}),ParallaxMap.attributes.add("reliefShading", {
  type:"number",default:.3,min:0,max:1.5,title:"Relief Shading",description:"Fake light raking across the height for highlights/shadows. 0 = keep the original flat colours."
}),ParallaxMap.attributes.add("lightAngle", {
  type:"number",default:135,min:0,max:360,title:"Light Angle (deg)",description:"Direction the relief light comes from, in screen degrees."
}),ParallaxMap.VS=["attribute vec3 aPosition;","attribute vec3 aNormal;","attribute vec2 aUv0;","uniform mat4 matrix_model;","uniform mat4 matrix_viewProjection;","uniform mat3 matrix_normal;","varying vec2 vUv;","varying vec3 vWorldPos;","varying vec3 vT;","varying vec3 vB;","varying vec3 vN;","void main(void) {","    vec4 wp = matrix_model * vec4(aPosition, 1.0);","    vWorldPos = wp.xyz;","    vUv = aUv0;","    vec3 n = normalize(matrix_normal * aNormal);","    vec3 t = normalize((matrix_model * vec4(1.0, 0.0, 0.0, 0.0)).xyz);","    t = normalize(t - n * dot(n, t));","    vN = n;","    vT = t;","    vB = normalize(cross(n, t));","    gl_Position = matrix_viewProjection * wp;","}"].join("\n"),ParallaxMap.FS=["precision highp float;","uniform sampler2D uTex;","uniform vec2  uTexel;","uniform vec3  view_position;","uniform float uDepthScale;","uniform float uContrast;","uniform float uInvert;","uniform float uQuality;","uniform float uReliefShading;","uniform vec2  uLightDir;","uniform float uUseAlpha;","varying vec2 vUv;","varying vec3 vWorldPos;","varying vec3 vT;","varying vec3 vB;","varying vec3 vN;","float heightAt(vec2 uv) {","    vec3 c = texture2D(uTex, uv).rgb;","    float l = dot(c, vec3(0.299, 0.587, 0.114));","    l = pow(clamp(l, 0.0, 1.0), uContrast);","    return mix(l, 1.0 - l, uInvert);","}","float depthAt(vec2 uv) { return 1.0 - heightAt(uv); }","void main(void) {","    vec3 V = normalize(view_position - vWorldPos);","    vec3 vt = vec3(dot(V, vT), dot(V, vB), dot(V, vN));","    float nz = max(abs(vt.z), 0.1);","    float numLayers = mix(uQuality * 0.5, uQuality, 1.0 - abs(vt.z));","    float layerDepth = 1.0 / numLayers;","    vec2  P = (vt.xy / nz) * uDepthScale;","    vec2  deltaUv = P / numLayers;","    float curDepth = 0.0;","    vec2  curUv = vUv;","    float mapDepth = depthAt(curUv);","    for (int i = 0; i < 64; i++) {","        if (float(i) >= numLayers || curDepth >= mapDepth) break;","        curUv -= deltaUv;","        mapDepth = depthAt(curUv);","        curDepth += layerDepth;","    }","    vec2  prevUv = curUv + deltaUv;","    float after  = mapDepth - curDepth;","    float before = depthAt(prevUv) - (curDepth - layerDepth);","    float w = after / (after - before);","    vec2  uv = mix(curUv, prevUv, clamp(w, 0.0, 1.0));","    vec4 tex = texture2D(uTex, uv);","    vec3 col = tex.rgb;","    if (uReliefShading > 0.0) {","        float e = 2.0;","        float hL = heightAt(uv - vec2(uTexel.x * e, 0.0));","        float hR = heightAt(uv + vec2(uTexel.x * e, 0.0));","        float hD = heightAt(uv - vec2(0.0, uTexel.y * e));","        float hU = heightAt(uv + vec2(0.0, uTexel.y * e));","        vec2  grad = vec2(hL - hR, hD - hU);","        float shade = dot(grad, uLightDir) * uReliefShading;","        col *= clamp(1.0 + shade, 0.0, 2.0);","    }","    float a = mix(1.0, tex.a, uUseAlpha);","    gl_FragColor = vec4(col, a);","}"].join("\n"),ParallaxMap.prototype.initialize=function() {
  this._texture=this._resolveTexture(),this._texture?(this._texture.addressU=pc.ADDRESS_CLAMP_TO_EDGE,this._texture.addressV=pc.ADDRESS_CLAMP_TO_EDGE,this.material=new pc.ShaderMaterial( {
    uniqueName:"ParallaxMapShader",attributes: {
      aPosition:pc.SEMANTIC_POSITION,aNormal:pc.SEMANTIC_NORMAL,aUv0:pc.SEMANTIC_TEXCOORD0
    },vertexGLSL:ParallaxMap.VS,fragmentGLSL:ParallaxMap.FS
  }),this.material.cull=pc.CULLFACE_NONE,this.useAlpha?(this.material.blendType=pc.BLEND_NORMAL,this.material.depthWrite=!1):(this.material.blendType=pc.BLEND_NONE,this.material.depthWrite=!0),this.material.setParameter("uTex",this._texture),this.material.update(),this._pushParams(),this.on("attr",(function() {
    this._pushParams()
  }),this),this.on("destroy",this._restore,this)):console.warn("[parallaxMap] No texture found (assign one or keep textureMap on this entity).")
},ParallaxMap.prototype.postInitialize=function() {
  if(this.material&&this.entity.render) {
    var e=this.entity.render.meshInstances;
    this._original=[];
    for(var t=0;t<e.length;t++)this._original.push(e[t].material),e[t].material=this.material
  }
},ParallaxMap.prototype._pushParams=function() {
  if(this.material) {
    var e=this._texture,t=this.lightAngle*pc.math.DEG_TO_RAD;
    this.material.setParameter("uTexel",[1/e.width,1/e.height]),this.material.setParameter("uDepthScale",this.depthScale),this.material.setParameter("uContrast",this.heightContrast),this.material.setParameter("uInvert",this.invertDepth?1:0),this.material.setParameter("uQuality",Math.max(8,Math.round(this.quality))),this.material.setParameter("uReliefShading",this.reliefShading),this.material.setParameter("uLightDir",[Math.cos(t),Math.sin(t)]),this.material.setParameter("uUseAlpha",this.useAlpha?1:0)
  }
},ParallaxMap.prototype._resolveTexture=function() {
  if(this.textureAsset&&this.textureAsset.resource)return this.textureAsset.resource;
  if(this.entity.render&&this.entity.render.meshInstances.length>0) {
    var e=this.entity.render.meshInstances[0].material;
    if(e&&e.emissiveMap)return e.emissiveMap;
    if(e&&e.diffuseMap)return e.diffuseMap
  }
  return null
},ParallaxMap.prototype._restore=function() {
  if(this._original&&this.entity.render)for(var e=this.entity.render.meshInstances,t=0;t<e.length&&t<this._original.length;t++)e[t].material=this._original[t];
  this.material&&this.material.destroy(),this.material=null
};
