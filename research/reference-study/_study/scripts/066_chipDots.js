var ChipDots=pc.createScript("chipDots");

ChipDots.attributes.add("size", {
  type:"number",default:.3,min:.001,precision:4,title:"Effect Size (world units)",description:"Half-size of the effect in world units — the dots' vertical reach and horizontal spread scale off this. Set to roughly the chip half-size. Ignored if Chip Entity is set (auto-measured)."
}),ChipDots.attributes.add("chipEntity", {
  type:"entity",title:"Chip Entity (optional)",description:"If set, the effect auto-measures this entity's size ONCE and centres on it (following it while it exists). Leave empty to centre on THIS entity and use Effect Size."
}),ChipDots.attributes.add("lineCount", {
  type:"number",default:26,min:4,max:128,precision:0,title:"Dot Columns",description:"How many vertical columns of dots span the width. Each column emits an UP stream and a DOWN stream from the centre line. They ignite one by one as the effect expands."
}),ChipDots.attributes.add("dotsPerLine", {
  type:"number",default:16,min:2,max:60,precision:0,title:"Dots / Line",description:"How many dots are strung along each line (per direction). Higher = a denser, clearer dotted line — matrix.js uses ~22."
}),ChipDots.attributes.add("dotSize", {
  type:"number",default:.045,min:.005,max:.5,precision:4,title:"Dot Size (× size)",description:"Dot radius as a fraction of Effect Size. Matches matrix.js glints visually at ~0.04–0.06."
}),ChipDots.attributes.add("dotColor", {
  type:"rgb",default:[1,.95,.8],title:"Dot Colour",description:"Same default as matrix.js Glint Colour so the handoff matches."
}),ChipDots.attributes.add("dotBrightness", {
  type:"number",default:2,min:0,max:10,title:"Dot Brightness"
}),ChipDots.attributes.add("flow", {
  type:"number",default:.35,min:0,max:3,title:"Stream Speed",description:"How fast the dots travel outward along their lines (continuous stream — new dots keep being born at the centre)."
}),ChipDots.attributes.add("edgeScale", {
  type:"number",default:1.05,min:.2,max:4,precision:3,title:"Reach (× size)",description:"How far the dots travel VERTICALLY from the centre line, as a multiple of Effect Size. 1 = the top/bottom edge."
}),ChipDots.attributes.add("spread", {
  type:"number",default:1,min:.1,max:4,precision:3,title:"Width Spread (× size)",description:"How wide the vertical columns of dots fan out horizontally. 1 ≈ Effect Size."
}),ChipDots.attributes.add("coreStrength", {
  type:"number",default:1,min:0,max:6,title:"Core Glow Strength",description:"Soft bloom at the centre — rises while the dots emerge, dies as they contract. 0 = none."
}),ChipDots.attributes.add("coreSize", {
  type:"number",default:.5,min:.05,max:2,precision:3,title:"Core Glow Size (× size)"
}),ChipDots.attributes.add("coreColor", {
  type:"rgb",default:[1,.95,.85],title:"Core Glow Colour"
}),ChipDots.attributes.add("dissolveStart", {
  type:"number",default:.55,min:0,max:1,precision:4,title:"Dissolve Start",description:"Dots begin emerging from the centre; the OUTER front expands toward the edges."
}),ChipDots.attributes.add("dissolveEnd", {
  type:"number",default:.563,min:0,max:1,precision:4,title:"Dissolve End",description:"Dots have reached the edge (match the chip's Dissolve End). The contraction begins here."
}),ChipDots.attributes.add("dotsFadeEnd", {
  type:"number",default:.59,min:0,max:1,precision:4,title:"Dots Contract End",description:"From Dissolve End to here the dots CONTRACT: the centre empties first and the streams shrink to the far edge and vanish. On a sceneChip entity this can run well past 0.57 (up to ~0.71)."
}),ChipDots.attributes.add("debug", {
  type:"boolean",default:!1,title:"Debug (console)",description:"Log build + visibility to the console."
}),ChipDots.VS=["attribute vec3 aData;","attribute vec2 aCorner;","uniform mat4 matrix_view;","uniform mat4 matrix_viewProjection;","uniform vec3  uCenterW;","uniform float uRadius;","uniform float uSpread;","uniform float uDotSize;","uniform float uCoreSize;","uniform float uTime;","uniform float uFlow;","uniform float uReach;","uniform float uInner;","uniform float uDotsAlpha;","uniform float uCoreEnv;","varying vec2  vCorner;","varying float vSeed;","varying float vFade;","varying float vType;","float hsh(float n){ return fract(sin(n) * 43758.5453); }","void main(void) {","    vCorner = aCorner;","    vType   = aData.z;","    vec3 right = vec3(matrix_view[0][0], matrix_view[1][0], matrix_view[2][0]);","    vec3 up    = vec3(matrix_view[0][1], matrix_view[1][1], matrix_view[2][1]);","    vec3 finalW;","    if (aData.z < 0.0) {","        vSeed  = 0.0;","        vFade  = uCoreEnv;","        finalW = uCenterW + (right * aCorner.x + up * aCorner.y) * uCoreSize;","    } else {","        float xo  = aData.x;","        float dir = (aData.z < 1.5) ? 1.0 : -1.0;","        float u = fract(aData.y + uTime * uFlow);","        float lh     = hsh(xo * 91.7 + dir * 13.3);","        float lineOn = smoothstep(lh * 0.7, lh * 0.7 + 0.25, uReach);","        float travel = u * uReach * uRadius;","        float px = xo * uSpread;","        float py = dir * travel;","        float lifeFade = smoothstep(0.0, 0.18, u) * (1.0 - smoothstep(0.75, 1.0, u));","        float rFrac  = u * uReach;","        float innerF = mix(-0.10, 1.0, uInner);","        float contract = smoothstep(innerF - 0.08, innerF + 0.08, rFrac);","        vSeed  = aData.y * 40.0 + xo * 7.0 + dir;","        vFade  = lifeFade * lineOn * uDotsAlpha * contract;","        finalW = uCenterW + (right * px + up * py)","                          + (right * aCorner.x + up * aCorner.y) * uDotSize;","    }","    gl_Position = matrix_viewProjection * vec4(finalW, 1.0);","}"].join("\n"),ChipDots.FS=["precision highp float;","uniform vec3  uDotColor;","uniform vec3  uCoreColor;","uniform float uDotBrightness;","uniform float uTime;","varying vec2  vCorner;","varying float vSeed;","varying float vFade;","varying float vType;","void main(void) {","    if (vFade <= 0.002) discard;","    float d = length(vCorner);","    if (d > 1.0) discard;","    if (vType > 0.0) {","        float soft    = pow(1.0 - d, 2.0);","        float twinkle = 0.7 + 0.3 * sin(uTime * 6.0 + vSeed);","        float a = soft * twinkle * vFade;","        gl_FragColor = vec4(uDotColor * a * uDotBrightness, a);","    } else {","        float soft = pow(max(0.0, 1.0 - d), 2.5);","        float a = soft * vFade;","        gl_FragColor = vec4(uCoreColor * a, a);","    }","}"].join("\n"),ChipDots.prototype._log=function() {
  if(this.debug) {
    var t=Array.prototype.slice.call(arguments);
    t.unshift("[chipDots:"+(this.entity?this.entity.name:"?")+"]"),console.log.apply(console,t)
  }
},ChipDots.prototype.initialize=function() {
  this._time=0,this._active=!0,this._p=0,this._built=!1,this._size=0,this._centerW=new pc.Vec3,this._camera=null,this._buildMaterial(),"undefined"!=typeof EventBus&&EventBus.on&&(this._onProgress=function(t) {
    this._p=t
  }
  .bind(this),EventBus.on("scroll:progress",this._onProgress)),this.on("attr",(function(t) {
    "lineCount"!==t&&"dotsPerLine"!==t||(this._built=!1)
  }),this),this.on("disable",(function() {
    this._setVisible(!1)
  }),this),this.on("enable",(function() {
    this._setVisible(!0)
  }),this),this.on("destroy",(function() {
    this._onProgress&&"undefined"!=typeof EventBus&&EventBus.off&&EventBus.off("scroll:progress",this._onProgress),this._teardownMesh(),this._mat&&(this._mat.destroy(),this._mat=null)
  }),this)
},ChipDots.prototype._buildMaterial=function() {
  this._mat=new pc.ShaderMaterial( {
    uniqueName:"ChipDotsMat",attributes: {
      aData:pc.SEMANTIC_POSITION,aCorner:pc.SEMANTIC_TEXCOORD0
    },vertexGLSL:ChipDots.VS,fragmentGLSL:ChipDots.FS
  }),this._mat.blendType=pc.BLEND_ADDITIVE,this._mat.depthWrite=!1,this._mat.depthTest=!1,this._mat.cull=pc.CULLFACE_NONE,this._mat.update()
},ChipDots.prototype._measureEntitySize=function(t) {
  for(var e=null,i=new pc.BoundingBox,s=[t];s.length;) {
    var o=s.pop(),a=o.render||o.model;
    if(a&&a.meshInstances)for(var r=0;r<a.meshInstances.length;r++) {
      var n=a.meshInstances[r];
      n.aabb&&(e?(i.copy(n.aabb),e.add(i)):(e=new pc.BoundingBox).copy(n.aabb))
    }
    if(o.children)for(var h=0;h<o.children.length;h++)s.push(o.children[h])
  }
  if(!e)return 0;
  var l=e.halfExtents;
  return Math.max(l.x,l.y,l.z)
},ChipDots.prototype._build=function() {
  if(this.chipEntity) {
    var t=this._measureEntitySize(this.chipEntity);
    t>1e-4&&(this._size=t)
  }
  else this._size=this.size;
  if(!(this._size<1e-4)) {
    this._teardownMesh();
    var e=this._resolveLayer();
    if(e) {
      this._layer=e;
      for(var i=[[-1,-1],[1,-1],[1,1],[-1,1]],s=[],o=[],a=[],r=0,n=Math.max(4,Math.round(this.lineCount)),h=Math.max(2,Math.round(this.dotsPerLine)),pushQuad=function(t,e,n) {
        for(var h=0;h<4;h++)s.push(t,e,n),o.push(i[h][0],i[h][1]);a.push(r,r+1,r+2,r,r+2,r+3),r+=4
      },l=0;l<n;l++)for(var d=n>1?(l+.5)/n*2-1:0,u=this._hash(13.17*l+2.1),p=this._hash(5.31*l+9.7),c=0;c<h;c++) {
        var m=(c+.5)/h;
        pushQuad(d,m+u,1),pushQuad(d,m+p,2)
      }
      pushQuad(0,0,-1),this._mesh=new pc.Mesh(this.app.graphicsDevice),this._mesh.setPositions(s,3),this._mesh.setUvs(0,o),this._mesh.setIndices(a),this._mesh.update(pc.PRIMITIVE_TRIANGLES);
      var f=new pc.MeshInstance(this._mesh,this._mat,this.entity);
      f.cull=!1,f.visible=!1,this._mi=f,e.addMeshInstances([f]),this._built=!0,this._log("built —",n,"columns ×",h,"dots × 2, size",this._size.toFixed(3),"· layer",e.name)
    }
    else console.warn("[chipDots] No layer to draw into.")
  }
},ChipDots.prototype._resolveLayer=function() {
  var t=this.app.scene.layers,e=t.getLayerByName("ChipDotsOverlay");
  if(!e) {
    e=new pc.Layer( {
      name:"ChipDotsOverlay"
    }),t.pushTransparent(e);
    for(var i=this.app.root.findComponents("camera"),s=0;s<i.length;s++)-1===i[s].layers.indexOf(e.id)&&(i[s].layers=i[s].layers.concat([e.id]))
  }
  return e
},ChipDots.prototype.update=function(t) {
  if(this._mat&&(this._built||(this._build(),this._built))) {
    this._time+=t;
    var e=this._p,i=this._ramp(e,this.dissolveStart,this.dissolveEnd),s=this._ramp(e,this.dissolveEnd,this.dotsFadeEnd),o=this._ramp(e,this.dissolveStart,Math.min(this.dissolveStart+.004,this.dissolveEnd)),a=this._ramp(e,this.dissolveStart,this.dissolveStart+.5*(this.dissolveEnd-this.dissolveStart))*(1-s)*this.coreStrength,r=o>.001&&s<.999,n=this._active&&(r||a>.001);
    if(this._mi&&(this._mi.visible=n),n) {
      var h=this.chipEntity||this.entity;
      this._centerW.copy(h.getPosition());
      var l=this._mat;
      l.setParameter("uTime",this._time),l.setParameter("uCenterW",[this._centerW.x,this._centerW.y,this._centerW.z]),l.setParameter("uRadius",this._size*this.edgeScale),l.setParameter("uSpread",this._size*this.spread),l.setParameter("uDotSize",this._size*this.dotSize),l.setParameter("uCoreSize",this._size*this.coreSize),l.setParameter("uFlow",this.flow),l.setParameter("uReach",i),l.setParameter("uInner",s),l.setParameter("uDotsAlpha",o),l.setParameter("uCoreEnv",a),l.setParameter("uDotColor",[this.dotColor.r,this.dotColor.g,this.dotColor.b]),l.setParameter("uCoreColor",[this.coreColor.r,this.coreColor.g,this.coreColor.b]),l.setParameter("uDotBrightness",this.dotBrightness)
    }
  }
},ChipDots.prototype._ramp=function(t,e,i) {
  if(i===e)return t<e?0:1;
  var s=pc.math.clamp((t-e)/(i-e),0,1);
  return s*s*(3-2*s)
},ChipDots.prototype._hash=function(t) {
  var e=43758.5453*Math.sin(t);
  return e-Math.floor(e)
},ChipDots.prototype._setVisible=function(t) {
  this._active=t,this._mi&&(this._mi.visible=t)
},ChipDots.prototype._teardownMesh=function() {
  this._mi&&this._layer&&this._layer.removeMeshInstances([this._mi]),this._mi&&this._mi.destroy(),this._mesh&&this._mesh.destroy(),this._mi=null,this._mesh=null,this._built=!1
};
