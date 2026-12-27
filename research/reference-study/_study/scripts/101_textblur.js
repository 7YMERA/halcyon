var TextBlur=pc.createScript("textblur");

TextBlur.attributes.add("text", {
  type:"string",default:"TEXTBLUR",title:"Text (use \\n for line breaks)"
}),TextBlur.attributes.add("fontWeight", {
  type:"number",default:400,title:"Font Weight",description:"General Sans weight: 200 / 300 / 400 / 500 / 600 / 700."
}),TextBlur.attributes.add("size", {
  type:"number",default:1,min:.01,precision:3,title:"Size (world units)",description:"Height of the text block in world units; the plane is rescaled to match (width follows the text aspect)."
}),TextBlur.attributes.add("letterSpacing", {
  type:"number",default:0,precision:3,title:"Letter Spacing (em)"
}),TextBlur.attributes.add("lineHeight", {
  type:"number",default:1.2,min:.1,precision:2,title:"Line Height (× font size)"
}),TextBlur.attributes.add("blurStrength", {
  type:"number",default:3,min:.5,max:8,precision:2,title:"Blur Strength",description:"Max blur (mip levels) of the reveal, and the dissolve threshold: wherever hover blur exceeds this, the text fades out."
}),TextBlur.attributes.add("hoverBlur", {
  type:"number",default:4,min:0,max:8,precision:2,title:"Hover Blur",description:"Extra blur added at the cursor. 0 disables the hover effect."
}),TextBlur.attributes.add("hoverRadius", {
  type:"number",default:.5,min:.05,max:2,precision:2,title:"Hover Radius",description:"Reach of the cursor influence, in screen-height units (0.5 = the reference)."
}),TextBlur.attributes.add("hoverEase", {
  type:"number",default:8,min:0,max:30,precision:1,title:"Hover Ease (per second)",description:"How fast the blur spot chases the cursor. 0 = locked to it."
}),TextBlur.attributes.add("revealProgress", {
  type:"number",default:1,min:0,max:1,precision:3,title:"Reveal Progress",description:"0 = fully blurred/dissolved, 1 = sharp. Animate for the initial appearance."
}),TextBlur.attributes.add("minOpacity", {
  type:"number",default:0,min:0,max:1,precision:3,title:"Min Opacity",description:"Floor of the dissolve: where the effect would fully erase the text (under the cursor / at Reveal 0), it stops here instead. 0 = disappears completely (original), 1 = never dissolves (blur only)."
}),TextBlur.attributes.add("bakePx", {
  type:"number",default:256,min:32,max:1024,precision:0,title:"Bake Font Size (px)",description:"Canvas pixels per em when baking the texture. Higher = crisper up close."
}),TextBlur.attributes.add("supersample", {
  type:"number",default:1,min:.5,max:3,precision:2,title:"Crispness (× screen resolution)"
}),TextBlur.attributes.add("padding", {
  type:"number",default:.75,min:0,max:2,precision:2,title:"Padding (em)",description:"Transparent margin baked around the text so the blur has room and never clips at the plane edge."
}),TextBlur.attributes.add("flipX", {
  type:"boolean",default:!1,title:"Flip Horizontally"
}),TextBlur.attributes.add("flipY", {
  type:"boolean",default:!1,title:"Flip Vertically",description:"Tick if the text shows upside-down for your plane orientation."
}),TextBlur.FONT_STYLE_ID="general-sans-faces",TextBlur.MAX_TEX=4096,TextBlur.VS=["attribute vec3 aPosition;","attribute vec2 aUv0;","uniform mat4 matrix_model;","uniform mat4 matrix_viewProjection;","uniform float uFlipH;","uniform float uFlipV;","varying vec2 vUv0;","void main(void) {","    vec2 uv = aUv0;","    uv.x = mix(uv.x, 1.0 - uv.x, uFlipH);","    uv.y = mix(uv.y, 1.0 - uv.y, uFlipV);","    vUv0 = uv;","    gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0);","}"].join("\n"),TextBlur.FS=["varying vec2 vUv0;","uniform sampler2D uText;","uniform vec2 uTexSize;","uniform float uBlurStrength;","uniform float uHoverBlur;","uniform float uHoverRadius;","uniform float uRevealProgress;","uniform float uMinOpacity;","uniform vec2 uMousePos;","uniform vec2 uResolution;","uniform float uOpacity;","","vec4 cubic(float v) {","    vec4 n = vec4(1.0, 2.0, 3.0, 4.0) - v;","    vec4 s = n * n * n;","    float x = s.x;","    float y = s.y - 4.0 * s.x;","    float z = s.z - 4.0 * s.y + 6.0 * s.x;","    float w = 6.0 - x - y - z;","    return vec4(x, y, z, w);","}","","vec4 texBicubicLod(sampler2D t, vec2 uv, float lod) {","    vec2 texSize = max(vec2(1.0), floor(uTexSize / exp2(lod)));","    vec2 invTexSize = 1.0 / texSize;","    vec2 tc = uv * texSize - 0.5;","    vec2 fxy = fract(tc);","    tc -= fxy;","    vec4 xcubic = cubic(fxy.x);","    vec4 ycubic = cubic(fxy.y);","    vec4 c = tc.xxyy + vec2(-0.5, 1.5).xyxy;","    vec4 s = vec4(xcubic.xz + xcubic.yw, ycubic.xz + ycubic.yw);","    vec4 offset = c + vec4(xcubic.yw, ycubic.yw) / s;","    offset *= invTexSize.xxyy;","    vec4 sample0 = texture2DLod(t, offset.xz, lod);","    vec4 sample1 = texture2DLod(t, offset.yz, lod);","    vec4 sample2 = texture2DLod(t, offset.xw, lod);","    vec4 sample3 = texture2DLod(t, offset.yw, lod);","    float sx = s.x / (s.x + s.y);","    float sy = s.z / (s.z + s.w);","    return mix(mix(sample3, sample2, sx), mix(sample1, sample0, sx), sy);","}","","vec4 sampleBlur(sampler2D t, vec2 uv, float level) {","    float lo = floor(level);","    return mix(texBicubicLod(t, uv, lo), texBicubicLod(t, uv, lo + 1.0), level - lo);","}","","void main(void) {","    float blur = uBlurStrength * (1.0 - uRevealProgress);","","    vec2 aspect = vec2(uResolution.x / uResolution.y, 1.0);","    float dist = distance((gl_FragCoord.xy / uResolution) * aspect, uMousePos * aspect);","    blur += (1.0 - smoothstep(0.0, uHoverRadius, dist)) * uHoverBlur;","","    vec2 tc = vUv0 * uTexSize;","    float rho = max(dot(dFdx(tc), dFdx(tc)), dot(dFdy(tc), dFdy(tc)));","    float natLod = max(0.5 * log2(max(rho, 1e-8)), 0.0);","","    float cov = sampleBlur(uText, vUv0, max(natLod + blur, 0.0)).a;","","    float fade = 1.0 - smoothstep(uBlurStrength - 1.0, uBlurStrength, blur);","    fade = mix(uMinOpacity, 1.0, fade);","","    float a = cov * fade * uOpacity;","    if (a < 0.001) discard;","    gl_FragColor = vec4(vec3(a), a);","}"].join("\n"),TextBlur.prototype.initialize=function() {
  this.entity.render&&0!==this.entity.render.meshInstances.length?(this._device=this.app.graphicsDevice,this.entity.render.castShadows=!1,this.entity.render.receiveShadows=!1,this._mouseTarget=new pc.Vec2(.5,.5),this._mouseSmooth=new pc.Vec2(.5,.5),this._onPointer=function(e) {
    var t=this._device.canvas.getBoundingClientRect();t.width<=0||t.height<=0||this._mouseTarget.set((e.clientX-t.left)/t.width,1-(e.clientY-t.top)/t.height)
  }
  .bind(this),window.addEventListener("pointermove",this._onPointer, {
    passive:!0
  }),this._buildMaterial(),this._ensureFont(),this._texReady=!1,this._applied=!1,this._origMaterial=null,this.on("attr",this._onAttr,this),this.on("destroy",this._destroy,this),this._onResize=function() {
    this._bakeWhenFontReady()
  }
  .bind(this),this._device.on("resizecanvas",this._onResize),this._bakeWhenFontReady()):console.warn('[textblur] No render component / mesh on "'+this.entity.name+'" — drop this on a plane.')
},TextBlur.prototype._ensureFont=function() {
  if(!document.getElementById(TextBlur.FONT_STYLE_ID)) {
    var e='@import url("/_ext/api.fontshare.com/v2/css__ca4fb458.css");',t="";
    try {
      var i=this.app&&this.app.assets,a=i?i.filter((function(e) {
        var t=e.file&&e.file.filename||"";return e.file&&/general[\s_-]?sans/i.test(e.name+" "+t)&&/\.(woff2?|ttf|otf)$/i.test(t||e.name)
      })):[],r=[];
      a.forEach((function(e) {
        var t=((e.file&&e.file.filename||e.name)+"").toLowerCase(),i=e.getFileUrl&&e.getFileUrl();if(i) {
          var a=/variable/.test(t)?"100 900":/extralight|ultralight/.test(t)?"200":/light/.test(t)?"300":/medium/.test(t)?"500":/semi/.test(t)?"600":/bold/.test(t)?"700":"400";r.push('@font-face{font-family:"General Sans";src:url("'+i+'");font-weight:'+a+";font-style:"+(/italic/.test(t)?"italic":"normal")+";font-display:swap;}")
        }
      })),t=r.length?r.join("\n"):e
    }
    catch(i) {
      t=e
    }
    var s=document.createElement("style");
    s.id=TextBlur.FONT_STYLE_ID,s.textContent=t,document.head.appendChild(s)
  }
},TextBlur.prototype._buildMaterial=function() {
  TextBlur._uid=(TextBlur._uid||0)+1;
  var e=new pc.ShaderMaterial( {
    uniqueName:"TextBlur_"+TextBlur._uid,attributes: {
      aPosition:pc.SEMANTIC_POSITION,aUv0:pc.SEMANTIC_TEXCOORD0
    },vertexGLSL:TextBlur.VS,fragmentGLSL:TextBlur.FS
  });
  e.blendType=pc.BLEND_PREMULTIPLIED,e.depthWrite=!1,e.cull=pc.CULLFACE_NONE,this._mat=e,this._pushUniforms(),e.setParameter("uOpacity",1),e.setParameter("uMousePos",[.5,.5]),e.setParameter("uResolution",[this._device.width,this._device.height]),e.update()
},TextBlur.prototype._pushUniforms=function() {
  if(this._mat) {
    var e=this._mat;
    e.setParameter("uBlurStrength",this.blurStrength),e.setParameter("uHoverBlur",this.hoverBlur),e.setParameter("uHoverRadius",this.hoverRadius),e.setParameter("uRevealProgress",this.revealProgress),e.setParameter("uMinOpacity",this.minOpacity),e.setParameter("uFlipH",this.flipX?1:0),e.setParameter("uFlipV",this.flipY?1:0)
  }
},TextBlur.prototype._bakeWhenFontReady=function() {
  var e=this,draw=function() {
    e._bakeText(),e._layout()
  },t=this.fontWeight+' 100px "General Sans"';
  document.fonts&&document.fonts.load?document.fonts.load(t).then(draw).catch(draw):draw()
},TextBlur.prototype._bakeText=function() {
  var e=Math.min(3,Math.max(1,this._device.maxPixelRatio||window.devicePixelRatio||1)),t=Math.max(32,Math.round(this.bakePx*this.supersample*e)),i=this.fontWeight+" "+t+'px "General Sans", sans-serif',a=this.letterSpacing*t,r=Math.round(t*this.lineHeight),s=Math.round(t*this.padding),o=String(this.text).split("\\n").join("\n").split("\n"),n=document.createElement("canvas").getContext("2d");
  n.font=i;
  var l,u=1;
  for(l=0;l<o.length;l++) {
    var h=n.measureText(o[l]).width+a*Math.max(0,o[l].length-1);
    h>u&&(u=h)
  }
  var c=Math.ceil(u)+2*s,d=r*o.length+2*s;
  this._aspect=c/d;
  var p=Math.min(1,TextBlur.MAX_TEX/Math.max(c,d)),m=document.createElement("canvas");
  m.width=Math.max(2,Math.round(c*p)),m.height=Math.max(2,Math.round(d*p));
  var x=m.getContext("2d");
  for(x.scale(p,p),x.clearRect(0,0,c,d),x.font=i,x.textBaseline="middle",x.fillStyle="#ffffff",l=0;l<o.length;l++)this._fillLine(x,o[l],c/2,s+r*(l+.5),a);
  try {
    var f=x.getImageData(0,0,m.width,m.height),v=f.data;
    for(l=0;l<v.length;l+=4) {
      var y=v[l+3]/255;
      v[l]*=y,v[l+1]*=y,v[l+2]*=y
    }
    x.putImageData(f,0,0)
  }
  catch(e) {
    
  }
  this._tex&&this._tex.destroy();
  var _=new pc.Texture(this._device, {
    name:"textBlurTex",width:m.width,height:m.height,format:pc.PIXELFORMAT_RGBA8,mipmaps:!0,addressU:pc.ADDRESS_CLAMP_TO_EDGE,addressV:pc.ADDRESS_CLAMP_TO_EDGE,minFilter:pc.FILTER_LINEAR_MIPMAP_LINEAR,magFilter:pc.FILTER_LINEAR
  });
  _.setSource(m),_.anisotropy=this._device.maxAnisotropy,this._tex=_,this._mat.setParameter("uText",_),this._mat.setParameter("uTexSize",[m.width,m.height]),this._texReady=!0
},TextBlur.prototype._fillLine=function(e,t,i,a,r) {
  if(!r)return e.textAlign="center",void e.fillText(t,i,a);
  e.textAlign="left";
  for(var s=i-(e.measureText(t).width+r*Math.max(0,t.length-1))/2,o=0;o<t.length;o++)e.fillText(t[o],s,a),s+=e.measureText(t[o]).width+r
},TextBlur.prototype._layout=function() {
  if(this._aspect) {
    var e=this.entity.getLocalScale();
    this.entity.setLocalScale(this.size*this._aspect,e.y,this.size)
  }
},TextBlur.prototype.update=function(e) {
  if(this._mat&&this._texReady) {
    if(!this._applied) {
      var t=this.entity.render&&this.entity.render.meshInstances[0];
      if(!t)return;
      this._origMaterial=t.material,t.material=this._mat,this._applied=!0
    }
    var i=this.hoverEase>0?Math.min(1,e*this.hoverEase):1;
    this._mouseSmooth.lerp(this._mouseSmooth,this._mouseTarget,i),this._mat.setParameter("uMousePos",[this._mouseSmooth.x,this._mouseSmooth.y]),this._mat.setParameter("uResolution",[this._device.width,this._device.height])
  }
},TextBlur.prototype._onAttr=function(e) {
  "text"!==e&&"fontWeight"!==e&&"letterSpacing"!==e&&"lineHeight"!==e&&"bakePx"!==e&&"padding"!==e&&"supersample"!==e?(this._pushUniforms(),"size"===e&&this._layout()):this._bakeWhenFontReady()
},TextBlur.prototype._destroy=function() {
  window.removeEventListener("pointermove",this._onPointer),this._onResize&&this._device&&this._device.off("resizecanvas",this._onResize),this._applied&&this._origMaterial&&this.entity.render&&this.entity.render.meshInstances[0]&&(this.entity.render.meshInstances[0].material=this._origMaterial),this._tex&&this._tex.destroy(),this._tex=null,this._mat=null
};
