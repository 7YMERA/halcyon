var WorldText=pc.createScript("worldText");

WorldText.attributes.add("text", {
  type:"string",default:"COMPUTE",title:"Text (use \\n for line breaks)"
}),WorldText.attributes.add("fontWeight", {
  type:"number",default:700,title:"Font Weight (400 / 700)"
}),WorldText.attributes.add("color", {
  type:"rgb",default:[1,1,1],title:"Text Colour"
}),WorldText.attributes.add("letterSpacing", {
  type:"number",default:0,title:"Letter Spacing (em)"
}),WorldText.attributes.add("lineHeight", {
  type:"number",default:1.2,title:"Line Height (× font size)"
}),WorldText.attributes.add("titleSize", {
  type:"number",default:1,min:.01,precision:3,title:"Title Size (world units)"
}),WorldText.attributes.add("supersample", {
  type:"number",default:1,min:.5,max:3,precision:2,title:"Crispness (× screen resolution)"
}),WorldText.attributes.add("subtitle", {
  type:"string",default:"",title:"Subtitle (above the title; blank = none)"
}),WorldText.attributes.add("subtitleSize", {
  type:"number",default:.4,min:.01,precision:3,title:"Subtitle Size (world units)"
}),WorldText.attributes.add("subtitleWeight", {
  type:"number",default:400,title:"Subtitle Weight (400 / 700)"
}),WorldText.attributes.add("subtitleGap", {
  type:"number",default:.25,min:0,precision:3,title:"Subtitle Gap (× title size)"
}),WorldText.attributes.add("cameraEntity", {
  type:"entity",title:"Camera Entity (with the bokeh)"
}),WorldText.attributes.add("screenX", {
  type:"number",default:.5,min:0,max:1,precision:3,title:"Screen X (0 = left, 1 = right)"
}),WorldText.attributes.add("screenY", {
  type:"number",default:.45,min:0,max:1,precision:3,title:"Screen Y (0 = top, 1 = bottom)"
}),WorldText.attributes.add("offsetX", {
  type:"number",default:0,precision:3,title:"Offset X (world units; + = right)"
}),WorldText.attributes.add("offsetY", {
  type:"number",default:0,precision:3,title:"Offset Y (world units; + = up)"
}),WorldText.attributes.add("distance", {
  type:"number",default:12,min:.1,title:"Distance from camera (set BEYOND the rack so the rack occludes it)"
}),WorldText.attributes.add("mobileBreakpoint", {
  type:"number",default:768,min:0,title:"Mobile · Breakpoint (px)",description:"Viewport width at/below which the mobile Screen Y below is used."
}),WorldText.attributes.add("screenXMobile", {
  type:"number",default:.5,min:0,max:1,precision:3,title:"Mobile · Screen X",description:"0.5 = horizontally centred on the screen."
}),WorldText.attributes.add("screenYMobile", {
  type:"number",default:.5,min:0,max:1,precision:3,title:"Mobile · Screen Y",description:"0.5 = vertically centred on the screen."
}),WorldText.attributes.add("occlusionBias", {
  type:"number",default:.1,min:0,precision:3,title:"Occlusion Bias (world units; raise if the rack edge flickers)"
}),WorldText.attributes.add("occlusionInvert", {
  type:"boolean",default:!1,title:"Invert Occlusion (tick if it hides in the open / shows through the rack)"
}),WorldText.attributes.add("startProgress", {
  type:"number",default:.44,min:0,max:1,precision:4,title:"Fade in by"
}),WorldText.attributes.add("endProgress", {
  type:"number",default:.5,min:0,max:1,precision:4,title:"Fade out after"
}),WorldText.attributes.add("fade", {
  type:"number",default:.015,min:1e-4,precision:4,title:"Fade length (progress units)"
}),WorldText.MAX_TEX=4096,WorldText.FONT_LINK_ID="jetbrains-mono-font",WorldText.LAYER_NAME="WorldTextNoBlur",WorldText.VS=["attribute vec3 aPosition;","attribute vec2 aUv0;","uniform mat4 matrix_model;","uniform mat4 matrix_view;","uniform mat4 matrix_viewProjection;","varying vec2 vUv0;","varying float vViewDepth;","void main(void) {","    vUv0 = vec2(aUv0.x, 1.0 - aUv0.y);","    vec4 wp = matrix_model * vec4(aPosition, 1.0);","    vViewDepth = -(matrix_view * wp).z;","    gl_Position = matrix_viewProjection * wp;","}"].join("\n"),WorldText.prototype.initialize=function() {
  this._cam=this.cameraEntity||(this.entity.camera?this.entity:null),this._cam&&this._cam.camera?(this._device=this.app.graphicsDevice,this._cam.camera.requestSceneDepthMap(!0),this._ensureFontLink(),this._ensureLayer(),this._buildPlane(),this._p=0,this._handler=function(t) {
    this._p=t
  }
  .bind(this),EventBus.on("scroll:progress",this._handler),this.on("attr",this._onAttr,this),this.on("destroy",this._destroy,this),this._onResize=function() {
    this._renderTexture(),this._layout()
  }
  .bind(this),this._device.on("resizecanvas",this._onResize),this._renderWhenFontReady()):console.warn("[worldText] No Camera Entity set — cannot place the text.")
},WorldText.prototype._ensureFontLink=function() {
  if(!document.getElementById(WorldText.FONT_LINK_ID)) {
    var t=document.createElement("link");
    t.id=WorldText.FONT_LINK_ID,t.rel="stylesheet",t.href="/_ext/fonts.googleapis.com/css2__7173a11b.css",document.head.appendChild(t)
  }
},WorldText.prototype._ensureLayer=function() {
  var t=this.app.scene.layers,e=t.getLayerByName(WorldText.LAYER_NAME);
  e||(e=new pc.Layer( {
    name:WorldText.LAYER_NAME
  }),t.pushTransparent(e)),this._layer=e;
  var i=this._cam.camera;
  -1===i.layers.indexOf(e.id)&&(i.layers=i.layers.concat([e.id]))
},WorldText.prototype._fragSrc=function() {
  var t=pc.ShaderChunks.get(this._device,pc.SHADERLANGUAGE_GLSL).get("screenDepthPS");
  return/uniform\s+(?:\w+\s+)?vec4\s+uScreenSize\b/.test(t)||(t+="\nuniform vec4 uScreenSize;"),t+"\n"+["varying vec2 vUv0;","varying float vViewDepth;","uniform sampler2D uText;","uniform vec3 uColor;","uniform float uOpacity;","uniform float uBias;","uniform float uSign;","void main(void) {","    float a = texture2D(uText, vUv0).a * uOpacity;","    if (a < 0.003) discard;","    vec2 suv = gl_FragCoord.xy * uScreenSize.zw;","    float sceneD = getLinearScreenDepth(suv);","    float diff = (sceneD - vViewDepth) * uSign;","    if (diff < -uBias) discard;","    gl_FragColor = vec4(uColor, a);","}"].join("\n")
},WorldText.prototype._buildPlane=function() {
  var t=new pc.ShaderMaterial( {
    uniqueName:"WorldTextShader",attributes: {
      aPosition:pc.SEMANTIC_POSITION,aUv0:pc.SEMANTIC_TEXCOORD0
    },vertexGLSL:WorldText.VS,fragmentGLSL:this._fragSrc()
  });
  t.blendType=pc.BLEND_NORMAL,t.depthTest=!1,t.depthWrite=!1,t.cull=pc.CULLFACE_NONE,this._mat=t,this._pushUniforms(),t.update();
  var e=new pc.Entity("WorldText:"+this.entity.name);
  e.addComponent("render", {
    type:"plane",layers:[this._layer.id]
  }),e.render.material=t,e.render.castShadows=!1,e.enabled=!1,e.setLocalEulerAngles(-90,0,0),this._cam.addChild(e),this._plane=e
},WorldText.prototype._pushUniforms=function() {
  this._mat&&(this._mat.setParameter("uColor",[this.color.r,this.color.g,this.color.b]),this._mat.setParameter("uBias",this.occlusionBias),this._mat.setParameter("uSign",this.occlusionInvert?-1:1))
},WorldText.prototype._renderWhenFontReady=function() {
  var t=this,e=this.fontWeight+' 200px "JetBrains Mono"',draw=function() {
    t._renderTexture(),t._layout(),t._apply(t._p)
  };
  document.fonts&&document.fonts.load?document.fonts.load(e).then(draw).catch(draw):draw()
},WorldText.prototype._resolution=function() {
  var t=this._cam.camera,e=2*this.distance*Math.tan(t.fov*pc.math.DEG_TO_RAD*.5),i=e>0?this._device.height/e:256;
  return Math.max(8,i*this.supersample)
},WorldText.prototype._renderTexture=function() {
  var t,e=this._resolution(),i=Math.max(4,Math.round(this.titleSize*e)),r=Math.max(4,Math.round(this.subtitleSize*e)),a=this.fontWeight+" "+i+'px "JetBrains Mono", monospace',n=this.subtitleWeight+" "+r+'px "JetBrains Mono", monospace',s=this.letterSpacing*i,o=this.letterSpacing*r,l=String(this.text).split("\\n").join("\n").split("\n"),d=this.subtitle?String(this.subtitle).split("\\n").join("\n").split("\n"):[],h=document.createElement("canvas").getContext("2d"),widthOf=function(t,e,i) {
    return h.font=t,h.measureText(e).width+i*Math.max(0,e.length-1)
  },c=Math.round(.25*i),u=Math.round(i*this.lineHeight),p=Math.round(r*this.lineHeight),m=d.length?Math.round(i*this.subtitleGap):0,_=1;
  for(t=0;t<l.length;t++)_=Math.max(_,widthOf(a,l[t],s));
  for(t=0;t<d.length;t++)_=Math.max(_,widthOf(n,d[t],o));
  var f=Math.ceil(_)+2*c,x=2*c+p*d.length+m+u*l.length;
  this._worldW=f/e,this._worldH=x/e;
  var y=Math.min(1,WorldText.MAX_TEX/Math.max(f,x)),b=document.createElement("canvas");
  b.width=Math.max(2,Math.round(f*y)),b.height=Math.max(2,Math.round(x*y));
  var T=b.getContext("2d");
  T.scale(y,y),T.clearRect(0,0,f,x),T.textBaseline="middle",T.fillStyle="#ffffff";
  var g=c;
  for(T.font=n,t=0;t<d.length;t++)this._fillLine(T,d[t],f-c,g+.5*p,o,"right"),g+=p;
  for(g+=m,T.font=a,t=0;t<l.length;t++)this._fillLine(T,l[t],f-c,g+.5*u,s,"right"),g+=u;
  this._tex&&this._tex.destroy();
  var v=new pc.Texture(this._device, {
    name:"worldTextTex",width:b.width,height:b.height,format:pc.PIXELFORMAT_RGBA8,mipmaps:!1,addressU:pc.ADDRESS_CLAMP_TO_EDGE,addressV:pc.ADDRESS_CLAMP_TO_EDGE,minFilter:pc.FILTER_LINEAR,magFilter:pc.FILTER_LINEAR
  });
  v.setSource(b),v.anisotropy=this._device.maxAnisotropy,this._tex=v,this._mat.setParameter("uText",v),this._texReady=!0
},WorldText.prototype._fillLine=function(t,e,i,r,a,n) {
  if(!a)return t.textAlign=n,void t.fillText(e,i,r);
  t.textAlign="left";
  for(var s=t.measureText(e).width+a*Math.max(0,e.length-1),o="right"===n?i-s:"center"===n?i-s/2:i,l=0;l<e.length;l++)t.fillText(e[l],o,r),o+=t.measureText(e[l]).width+a
},WorldText.prototype._layout=function() {
  this._plane&&this._worldW&&this._plane.setLocalScale(this._worldW,1,this._worldH)
},WorldText.prototype._place=function() {
  if(this._plane&&this._cam.camera) {
    var t=this._cam.camera,e=this.distance,i=e*Math.tan(t.fov*pc.math.DEG_TO_RAD*.5),r=this._device,a=i*(r.height>0?r.width/r.height:1),n=window.innerWidth<=this.mobileBreakpoint,s=n?this.screenXMobile:this.screenX,o=n?this.screenYMobile:this.screenY;
    this._plane.setLocalPosition(2*(s-.5)*a+this.offsetX,2*(.5-o)*i+this.offsetY,-e)
  }
},WorldText.prototype.update=function() {
  this._place(),this._apply(this._p)
},WorldText.prototype._apply=function(t) {
  if(this._mat&&this._plane) {
    var e,i=this.fade;
    e=t<this.startProgress-i||t>this.endProgress+i?0:t<this.startProgress?(t-(this.startProgress-i))/i:t<=this.endProgress?1:1-(t-this.endProgress)/i;
    var r=(e=pc.math.clamp(e,0,1))>.001&&this._texReady;
    this._plane.enabled!==r&&(this._plane.enabled=r),r&&this._mat.setParameter("uOpacity",e)
  }
},WorldText.prototype._onAttr=function(t) {
  "text"!==t&&"fontWeight"!==t&&"letterSpacing"!==t&&"lineHeight"!==t&&"titleSize"!==t&&"subtitle"!==t&&"subtitleSize"!==t&&"subtitleWeight"!==t&&"subtitleGap"!==t&&"distance"!==t&&"supersample"!==t||this._renderTexture(),this._pushUniforms(),this._layout(),this._place()
},WorldText.prototype._destroy=function() {
  this._handler&&EventBus.off("scroll:progress",this._handler),this._onResize&&this._device&&this._device.off("resizecanvas",this._onResize),this._cam&&this._cam.camera&&this._cam.camera.requestSceneDepthMap&&this._cam.camera.requestSceneDepthMap(!1),this._plane&&this._plane.destroy(),this._tex&&this._tex.destroy(),this._plane=null,this._tex=null
};
