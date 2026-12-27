var DotGrid=pc.createScript("dotGrid");

DotGrid.attributes.add("color", {
  type:"rgb",default:[1,1,1],title:"Dot Colour"
}),DotGrid.attributes.add("spacing", {
  type:"number",default:190,min:4,max:1e3,title:"Spacing (px)",description:"Distance between dots, in screen pixels."
}),DotGrid.attributes.add("dotSize", {
  type:"number",default:4,min:1,max:64,title:"Marker Size (px)",description:"Marker size in screen pixels — dot diameter, or the cross's overall span."
}),DotGrid.attributes.add("shape", {
  type:"string",default:"dot",enum:[ {
    Dot:"dot"
  }, {
    "Cross (+)":"cross"
  }],title:"Shape",description:"Marker at each grid point. Dot = round (default). Cross = a thin plus, matching the cross used elsewhere (hudText / plexus)."
}),DotGrid.attributes.add("crossThickness", {
  type:"number",default:.1,min:.01,max:.5,precision:3,title:"Cross Thickness",description:"Cross only: arm thickness as a FRACTION of the marker size (like plexus's Cross Thickness), so it stays proportionally thin at ANY size, small included. Lower = thinner (0.08 ≈ the hairline hudText cross). No effect on Dot."
}),DotGrid.attributes.add("minOpacity", {
  type:"number",default:.35,min:0,max:1,title:"Min Opacity",description:"Lowest opacity a dot dims to. Higher = subtler."
}),DotGrid.attributes.add("waveSpeed", {
  type:"number",default:1,min:0,max:5,title:"Wave Speed",description:"How fast the opacity waves drift. 0 = static grid."
}),DotGrid.attributes.add("waveScale", {
  type:"number",default:1,min:.1,max:5,title:"Wave Scale",description:"Size of the dot groups. Lower = larger, slower groups."
}),DotGrid.attributes.add("offThreshold", {
  type:"number",default:.5,min:0,max:.95,title:"Off Threshold",description:"How much of the wave keeps dots fully invisible. Higher = dots stay at 0% opacity longer."
}),DotGrid.VS=["attribute vec3 aPosition;","uniform mat4 matrix_model;","uniform mat4 matrix_viewProjection;","void main(void) {","    gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0);","}"].join("\n"),DotGrid.FS=["precision highp float;","uniform vec3  uColor;","uniform float uSpacing;","uniform float uDotSize;","uniform float uShape;","uniform float uCrossThickness;","uniform float uPixelRatio;","uniform float uTime;","uniform float uMinOpacity;","uniform float uWaveSpeed;","uniform float uWaveScale;","uniform float uOffThreshold;","uniform float uOpacity;","float hash(vec2 p) {","    p = fract(p * vec2(123.34, 456.21));","    p += dot(p, p + 45.32);","    return fract(p.x * p.y);","}","float vnoise(vec2 p) {","    vec2 i = floor(p);","    vec2 f = fract(p);","    float a = hash(i);","    float b = hash(i + vec2(1.0, 0.0));","    float c = hash(i + vec2(0.0, 1.0));","    float d = hash(i + vec2(1.0, 1.0));","    vec2 u = f * f * (3.0 - 2.0 * f);","    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);","}","float fbm(vec2 p) {","    float v = 0.0;","    float amp = 0.5;","    for (int i = 0; i < 4; i++) {","        v += amp * vnoise(p);","        p *= 2.0;","        amp *= 0.5;","    }","    return v;","}","void main(void) {","    float spacing = max(uSpacing * uPixelRatio, 1.0);","    vec2  px = gl_FragCoord.xy;","    vec2 id     = floor(px / spacing);","    vec2 cell   = mod(px, spacing);","    vec2 center = vec2(spacing * 0.5);","    float halfDot = uDotSize * uPixelRatio * 0.5;","    float mask;","    if (uShape < 0.5) {","        float dist = distance(cell, center);","        mask = 1.0 - smoothstep(halfDot - 1.0, halfDot + 1.0, dist);","    } else {","        vec2  c  = abs(cell - center) / max(halfDot, 1.0);","        float t  = uCrossThickness;","        float aa = 1.0 / max(halfDot, 1.0);","        float vbar = (1.0 - smoothstep(t, t * 2.0, c.x)) * (1.0 - smoothstep(1.0 - aa, 1.0, c.y));","        float hbar = (1.0 - smoothstep(t, t * 2.0, c.y)) * (1.0 - smoothstep(1.0 - aa, 1.0, c.x));","        mask = max(vbar, hbar);","    }","    if (mask <= 0.001) discard;","    float t = uTime * uWaveSpeed;","    vec2  q = id * 0.12 * uWaveScale;","    float field = fbm(q + vec2(t * 0.12, -t * 0.09));","    float breathe = 0.85 + 0.15 * sin(t * 0.5);","    field = clamp(field * breathe, 0.0, 1.0);","    field = smoothstep(uOffThreshold, 1.0, field);","    float opacity = mix(uMinOpacity, 1.0, field);","    gl_FragColor = vec4(uColor, mask * opacity * uOpacity);","}"].join("\n"),DotGrid.prototype.initialize=function() {
  if(this.entity.render&&0!==this.entity.render.meshInstances.length) {
    this._time=0,this.material=new pc.ShaderMaterial( {
      uniqueName:"DotGridShader",attributes: {
        aPosition:pc.SEMANTIC_POSITION
      },vertexGLSL:DotGrid.VS,fragmentGLSL:DotGrid.FS
    }),this.material.blendType=pc.BLEND_NORMAL,this.material.depthWrite=!1,this.material.cull=pc.CULLFACE_NONE,this.material.update(),this._pushStaticParams(),this._updatePixelRatio(),this.material.setParameter("uTime",0),this.material.setParameter("uOpacity",1);
    for(var t=this.entity.render.meshInstances,e=0;e<t.length;e++)t[e].material=this.material;
    this._onResize=this._updatePixelRatio.bind(this),this.app.graphicsDevice.on("resizecanvas",this._onResize),this.on("attr",(function(t) {
      "color"!==t&&"spacing"!==t&&"dotSize"!==t&&"shape"!==t&&"crossThickness"!==t&&"minOpacity"!==t&&"waveSpeed"!==t&&"waveScale"!==t&&"offThreshold"!==t||this._pushStaticParams()
    }),this)
  }
  else console.warn("[dotGrid] No render component / mesh instances on entity.")
},DotGrid.prototype.update=function(t) {
  this.material&&(this._time+=t,this.material.setParameter("uTime",this._time))
},DotGrid.prototype._pushStaticParams=function() {
  this.material&&(this.material.setParameter("uColor",[this.color.r,this.color.g,this.color.b]),this.material.setParameter("uSpacing",this.spacing),this.material.setParameter("uDotSize",this.dotSize),this.material.setParameter("uShape","cross"===this.shape?1:0),this.material.setParameter("uCrossThickness",this.crossThickness),this.material.setParameter("uMinOpacity",this.minOpacity),this.material.setParameter("uWaveSpeed",this.waveSpeed),this.material.setParameter("uWaveScale",this.waveScale),this.material.setParameter("uOffThreshold",this.offThreshold))
},DotGrid.prototype._updatePixelRatio=function() {
  if(this.material) {
    var t=this.app.graphicsDevice.canvas,e=t&&t.clientWidth>0?t.width/t.clientWidth:window.devicePixelRatio||1;
    this.material.setParameter("uPixelRatio",e)
  }
},DotGrid.prototype.destroy=function() {
  this._onResize&&this.app&&this.app.graphicsDevice&&this.app.graphicsDevice.off("resizecanvas",this._onResize)
};
