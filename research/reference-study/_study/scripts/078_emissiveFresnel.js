var EmissiveFresnel=pc.createScript("emissiveFresnel");

EmissiveFresnel.attributes.add("coreColor", {
  type:"rgb",default:[1,.93,.82],title:"Core Colour (hot centre)",description:"The white/warm-white the brightest part reaches. Slightly warm reads as a hotter filament than pure white."
}),EmissiveFresnel.attributes.add("midColor", {
  type:"rgb",default:[1,.45,.08],title:"Mid Colour (amber)",description:"The transition between the white core and the red rim."
}),EmissiveFresnel.attributes.add("edgeColor", {
  type:"rgb",default:[.9,.02,0],title:"Edge Colour (deep red)",description:"The lens colour where the light is coolest (grazing angles)."
}),EmissiveFresnel.attributes.add("intensity", {
  type:"number",default:1.6,min:0,max:12,precision:2,title:"Intensity",description:"Overall emissive brightness. Above ~1 the core clears the bloom threshold and blooms to white — this is the slider that now actually whitens instead of clamping to red."
}),EmissiveFresnel.attributes.add("coreBoost", {
  type:"number",default:4,min:1,max:20,precision:2,title:"Core Boost",description:"Extra multiplier applied only to the hottest region, to drive it well past white so bloom bleeds it into a glow. Raise for a fatter, brighter core."
}),EmissiveFresnel.attributes.add("corePower", {
  type:"number",default:2.5,min:.25,max:12,precision:2,title:"Core Tightness",description:"How tightly the white core hugs the part facing the camera. Higher = smaller, sharper hot spot; lower = the whole lens whitens."
}),EmissiveFresnel.attributes.add("coreBias", {
  type:"number",default:0,min:-.5,max:1,precision:3,title:"Heat Bias",description:"Lifts the whole surface up the ramp. 0 = only the facing spot goes white; raise it to push more of the lens toward amber/white; negative keeps more of it red."
}),EmissiveFresnel.attributes.add("rimHot", {
  type:"boolean",default:!1,title:"Invert (rim-hot)",description:"Off = centre (facing camera) is hottest — the tail-light look. On = edges glow instead (rim-light look)."
}),EmissiveFresnel.attributes.add("targetMaterial", {
  type:"asset",assetType:"material",title:"Target Material",description:"Drag the ONE material this light should replace. Only the mesh instances currently using it are swapped — the entity's other materials are left alone. Leave empty to take over every material on the entity."
}),EmissiveFresnel.attributes.add("opacity", {
  type:"number",default:1,min:0,max:1,precision:3,title:"Opacity",description:"Below 1 the lens becomes translucent (renders in the transparent pass). Also the handle to fade the light with the scene if you need it."
}),EmissiveFresnel.attributes.add("doubleSided", {
  type:"boolean",default:!1,title:"Double Sided"
}),EmissiveFresnel.VS=["attribute vec3 aPosition;","attribute vec3 aNormal;","uniform mat4 matrix_model;","uniform mat4 matrix_viewProjection;","uniform mat3 matrix_normal;","uniform vec3 view_position;","varying vec3 vNormalW;","varying vec3 vViewW;","void main(void) {","    vec4 wp = matrix_model * vec4(aPosition, 1.0);","    vNormalW = matrix_normal * aNormal;","    vViewW   = view_position - wp.xyz;","    gl_Position = matrix_viewProjection * wp;","}"].join("\n"),EmissiveFresnel.FS=["precision highp float;","varying vec3 vNormalW;","varying vec3 vViewW;","uniform vec3  uCore;","uniform vec3  uMid;","uniform vec3  uEdge;","uniform float uIntensity;","uniform float uCoreBoost;","uniform float uCorePower;","uniform float uCoreBias;","uniform float uSign;","uniform float uOpacity;","vec3 ramp(float h) {","    h = clamp(h, 0.0, 1.0);","    return h < 0.5 ? mix(uEdge, uMid, h * 2.0)","                   : mix(uMid, uCore, (h - 0.5) * 2.0);","}","void main(void) {","    vec3 N = normalize(vNormalW);","    vec3 V = normalize(vViewW);","    float facing = clamp(dot(N, V), 0.0, 1.0);","    float t = uSign > 0.0 ? facing : (1.0 - facing);","    float h = clamp(pow(t, uCorePower) + uCoreBias, 0.0, 1.0);","    vec3 col = ramp(h);","    float boost = mix(1.0, uCoreBoost, smoothstep(0.6, 1.0, h));","    col *= uIntensity * boost;","    col = pow(col, vec3(1.0 / 2.2));","    gl_FragColor = vec4(col, uOpacity);","}"].join("\n"),EmissiveFresnel.prototype.initialize=function() {
  var e=new pc.ShaderMaterial( {
    uniqueName:"EmissiveFresnel",attributes: {
      aPosition:pc.SEMANTIC_POSITION,aNormal:pc.SEMANTIC_NORMAL
    },vertexGLSL:EmissiveFresnel.VS,fragmentGLSL:EmissiveFresnel.FS
  });
  this.material=e,this._apply(),e.update();
  var t=this.entity.render||this.entity.model;
  if(t&&t.meshInstances) {
    this._touched=[];
    var i=this.targetMaterial&&this.targetMaterial.resource,r=this;
    t.meshInstances.forEach((function(t) {
      (!i||t.material===i||t.material&&i.name&&t.material.name===i.name)&&(r._touched.push( {
        mi:t,original:t.material
      }),t.material=e)
    })),i&&0===this._touched.length&&console.warn('[emissiveFresnel] Target Material "'+(i.name||this.targetMaterial.name)+'" is not used by any mesh instance on "'+this.entity.name+'" — nothing was replaced.'),this.on("attr",(function() {
      this._apply(),this.material.update()
    }),this),this.on("destroy",this._restore,this)
  }
  else console.warn('[emissiveFresnel] No Render/Model component on "'+this.entity.name+'" — nothing to apply the light to.')
},EmissiveFresnel.prototype._apply=function() {
  var e=this.material;
  if(e) {
    var t=this.opacity<.999;
    e.blendType=t?pc.BLEND_NORMAL:pc.BLEND_NONE,e.depthWrite=!t,e.depthTest=!0,e.cull=this.doubleSided?pc.CULLFACE_NONE:pc.CULLFACE_BACK,e.setParameter("uCore",[this.coreColor.r,this.coreColor.g,this.coreColor.b]),e.setParameter("uMid",[this.midColor.r,this.midColor.g,this.midColor.b]),e.setParameter("uEdge",[this.edgeColor.r,this.edgeColor.g,this.edgeColor.b]),e.setParameter("uIntensity",this.intensity),e.setParameter("uCoreBoost",this.coreBoost),e.setParameter("uCorePower",this.corePower),e.setParameter("uCoreBias",this.coreBias),e.setParameter("uSign",this.rimHot?-1:1),e.setParameter("uOpacity",this.opacity)
  }
},EmissiveFresnel.prototype._restore=function() {
  this._touched&&(this._touched.forEach((function(e) {
    e.mi.material=e.original
  })),this._touched=null)
};
