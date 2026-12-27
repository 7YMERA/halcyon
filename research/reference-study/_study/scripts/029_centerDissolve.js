var CenterDissolve=pc.createScript("centerDissolve");

CenterDissolve.attributes.add("color", {
  type:"rgb",default:[.4745,.4784,.5137],title:"Plane Colour",description:"Base colour shown while the plane is visible."
}),CenterDissolve.attributes.add("centerX", {
  type:"number",default:.5,min:0,max:1,precision:3,title:"Dissolve Centre X",description:"Origin of the dissolve across the plane (0 = left, 0.5 = centre, 1 = right)."
}),CenterDissolve.attributes.add("centerY", {
  type:"number",default:.5,min:0,max:1,precision:3,title:"Dissolve Centre Y",description:"Origin of the dissolve up the plane (0 = bottom, 0.5 = centre, 1 = top). Flip if it reads inverted for your plane orientation."
}),CenterDissolve.attributes.add("startProgress", {
  type:"number",default:.14,title:"Dissolve start (scroll progress)"
}),CenterDissolve.attributes.add("endProgress", {
  type:"number",default:.22,title:"Dissolve end (scroll progress)",description:"Plane is fully gone at this progress. Widen the range = more scrolling needed."
}),CenterDissolve.attributes.add("noiseScale", {
  type:"number",default:3,min:.5,max:12,title:"Noise Scale",description:"Higher = finer, busier dissolve speckle."
}),CenterDissolve.attributes.add("organic", {
  type:"number",default:.45,min:0,max:1,title:"Organic Amount",description:"0 = clean circular front. Higher = more warped / uneven erosion."
}),CenterDissolve.attributes.add("edgeSoftness", {
  type:"number",default:.1,min:.01,max:.5,title:"Edge Softness",description:"Width of the fading boundary between solid and gone."
}),CenterDissolve.VS=["attribute vec3 aPosition;","attribute vec2 aUv0;","uniform mat4 matrix_model;","uniform mat4 matrix_viewProjection;","varying vec2 vUv0;","void main(void) {","    vUv0 = aUv0;","    gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0);","}"].join("\n"),CenterDissolve.FS=["precision highp float;","varying vec2 vUv0;","uniform vec3  uColor;","uniform float uDissolve;","uniform vec2  uCenter;","uniform float uNoiseScale;","uniform float uOrganic;","uniform float uEdge;","float hash(vec2 p) {","    p = fract(p * vec2(123.34, 456.21));","    p += dot(p, p + 45.32);","    return fract(p.x * p.y);","}","float vnoise(vec2 p) {","    vec2 i = floor(p);","    vec2 f = fract(p);","    float a = hash(i);","    float b = hash(i + vec2(1.0, 0.0));","    float c = hash(i + vec2(0.0, 1.0));","    float d = hash(i + vec2(1.0, 1.0));","    vec2 u = f * f * (3.0 - 2.0 * f);","    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);","}","float fbm(vec2 p) {","    float v = 0.0;","    float amp = 0.5;","    for (int i = 0; i < 5; i++) {","        v += amp * vnoise(p);","        p *= 2.0;","        amp *= 0.5;","    }","    return v;","}","void main(void) {","    vec2  mx  = max(uCenter, 1.0 - uCenter);","    float maxD = length(mx);","    float d = distance(vUv0, uCenter) / max(maxD, 1e-4);","    float n = fbm(vUv0 * uNoiseScale);","    float field = d + (n - 0.5) * 2.0 * uOrganic;","    float lo = -uEdge - uOrganic;","    float hi =  1.0 + uEdge + uOrganic;","    float front = mix(lo, hi, uDissolve);","    float alpha = smoothstep(front - uEdge, front + uEdge, field);","    if (alpha <= 0.001) discard;","    gl_FragColor = vec4(uColor, alpha);","}"].join("\n"),CenterDissolve.prototype.initialize=function() {
  if(this.entity.render&&0!==this.entity.render.meshInstances.length) {
    this.material=new pc.ShaderMaterial( {
      uniqueName:"CenterDissolveShader",attributes: {
        aPosition:pc.SEMANTIC_POSITION,aUv0:pc.SEMANTIC_TEXCOORD0
      },vertexGLSL:CenterDissolve.VS,fragmentGLSL:CenterDissolve.FS
    }),this.material.blendType=pc.BLEND_NORMAL,this.material.depthWrite=!1,this.material.cull=pc.CULLFACE_NONE,this.material.update(),this._pushStaticParams(),this.material.setParameter("uDissolve",0);
    for(var e=this.entity.render.meshInstances,t=0;t<e.length;t++)e[t].material=this.material;
    this._handler=this._onProgress.bind(this),EventBus.on("scroll:progress",this._handler),this._onProgress(0),this.on("attr",(function(e) {
      "color"!==e&&"noiseScale"!==e&&"organic"!==e&&"edgeSoftness"!==e&&"centerX"!==e&&"centerY"!==e||this._pushStaticParams()
    }),this)
  }
  else console.warn("[centerDissolve] No render component / mesh instances on entity.")
},CenterDissolve.prototype._pushStaticParams=function() {
  this.material&&(this.material.setParameter("uColor",[this.color.r,this.color.g,this.color.b]),this.material.setParameter("uCenter",[this.centerX,this.centerY]),this.material.setParameter("uNoiseScale",this.noiseScale),this.material.setParameter("uOrganic",this.organic),this.material.setParameter("uEdge",this.edgeSoftness))
},CenterDissolve.prototype._onProgress=function(e) {
  if(this.material) {
    var t=this.endProgress-this.startProgress,i=t>0?(e-this.startProgress)/t:0;
    i=pc.math.clamp(i,0,1),this.material.setParameter("uDissolve",i)
  }
},CenterDissolve.prototype.destroy=function() {
  this._handler&&EventBus.off("scroll:progress",this._handler)
};
