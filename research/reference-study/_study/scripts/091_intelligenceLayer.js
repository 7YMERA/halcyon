var IntelligenceLayer=pc.createScript("intelligenceLayer");

IntelligenceLayer.attributes.add("text1", {
  type:"string",default:"INTELLIGENCE",title:"Text 1 (moves UP)"
}),IntelligenceLayer.attributes.add("text2", {
  type:"string",default:"LAYER",title:"Text 2 (moves DOWN)"
}),IntelligenceLayer.attributes.add("fontWeight", {
  type:"number",default:700,title:"Font Weight (400 / 600 / 700)"
}),IntelligenceLayer.attributes.add("color", {
  type:"rgb",default:[1,1,1],title:"Text Colour"
}),IntelligenceLayer.attributes.add("letterSpacing", {
  type:"number",default:0,title:"Letter Spacing (em)"
}),IntelligenceLayer.attributes.add("sizeMode", {
  type:"string",default:"screen",enum:[ {
    "Responsive (fraction of viewport height)":"screen"
  }, {
    "Fixed (world units)":"world"
  }],title:"Size Mode",description:"Responsive = the size below is a FRACTION of the RT viewport height (0.089 ≈ 96px on a 1080p RT; scales with the screen like the cards do). Fixed = world units."
}),IntelligenceLayer.attributes.add("textSize", {
  type:"number",default:.089,min:.005,precision:4,title:"Text Size",description:"Responsive: sized to track the CARD height, calibrated so this reads as a fraction of viewport height on a 16:9 desktop (0.089 ≈ 96px on a 1080p RT) and scales with the card on every other aspect. Fixed: world units."
}),IntelligenceLayer.attributes.add("mobileBreakpoint", {
  type:"number",default:768,min:0,title:"Mobile · Breakpoint (px)",description:"Viewport width at/below which Mobile · Text Size replaces Text Size."
}),IntelligenceLayer.attributes.add("textSizeMobile", {
  type:"number",default:.089,min:.005,precision:4,title:"Mobile · Text Size",description:"Text Size used at/below the breakpoint. Larger than Text Size makes the words bigger on mobile (the Max Width clamp still stops overflow)."
}),IntelligenceLayer.attributes.add("maxWidthFraction", {
  type:"number",default:.92,min:.1,max:1,precision:3,title:"Max Width (fraction of viewport)",description:'Responsive mode only: each word shrinks so it never exceeds this fraction of the viewport WIDTH ("INTELLIGENCE" is long — this stops it overflowing on narrow/mobile screens). 1 = no clamp.'
}),IntelligenceLayer.attributes.add("supersample", {
  type:"number",default:1,min:.5,max:3,precision:2,title:"Crispness (× screen resolution)"
}),IntelligenceLayer.attributes.add("cameraEntity", {
  type:"entity",title:"Camera Entity (the UICamera)",description:"The UICamera that captures the deck into the render target (the entity carrying screenRenderTarget.js). The text is parented to it and drawn into the same RT."
}),IntelligenceLayer.attributes.add("screenX", {
  type:"number",default:.5,min:0,max:1,precision:3,title:"Screen X (0.5 = centre)"
}),IntelligenceLayer.attributes.add("screenY", {
  type:"number",default:.5,min:0,max:1,precision:3,title:"Screen Y (0.5 = middle)"
}),IntelligenceLayer.attributes.add("offsetY1", {
  type:"number",default:.07,precision:3,title:"Offset Y 1 (+ = up)",description:"Vertical offset of Text 1 from the centre, BEFORE the animation travel. Responsive: fraction of the CARD height (calibrated to viewport height on a 16:9 desktop), so it stays locked to the card on every aspect. Fixed: world units."
}),IntelligenceLayer.attributes.add("offsetY2", {
  type:"number",default:-.07,precision:3,title:"Offset Y 2 (+ = up)",description:"Vertical offset of Text 2 from the centre, BEFORE the animation travel. Responsive: fraction of the CARD height (calibrated to viewport height on a 16:9 desktop), so it stays locked to the card on every aspect. Fixed: world units."
}),IntelligenceLayer.attributes.add("followCard", {
  type:"entity",title:"Follow Card (track its horizontal motion)",description:"Optional: the card #0 entity (the one carrying cardZeroFollow.js). When set, the text tracks card #0 horizontally so it stays locked behind the card as the deck slides — the split reveal then happens relative to the card, not a fixed screen centre. Screen X above is then a relative nudge on top. Leave empty to stay screen-anchored."
}),IntelligenceLayer.attributes.add("autoDepth", {
  type:"boolean",default:!0,title:"Auto Depth (sit just behind the deck)",description:"ON = read CardSystem for the deck's distance from the UICamera and place the text just behind it (by Depth Margin), so the transparent sort always draws the cards over the text. OFF = use the manual Distance below."
}),IntelligenceLayer.attributes.add("depthMargin", {
  type:"number",default:1,min:.01,precision:3,title:"Depth Margin (world units behind the deck)",description:"Auto Depth only: how far behind the deck plane the text sits. Just needs to be enough that the text reliably sorts behind the cards; it does NOT change the apparent size (responsive)."
}),IntelligenceLayer.attributes.add("distance", {
  type:"number",default:16,min:.1,title:"Distance from UICamera (manual — Auto Depth OFF)",description:"Used only when Auto Depth is off (or no CardSystem is found). Camera-space depth of the text; set it LARGER than the deck's distance so the cards sort in front. In Responsive mode this does NOT change the apparent size."
}),IntelligenceLayer.attributes.add("animStart", {
  type:"number",default:.593,min:0,max:1,precision:4,title:"Split Start (progress)"
}),IntelligenceLayer.attributes.add("animEnd", {
  type:"number",default:.64,min:0,max:1,precision:4,title:"Split End (progress)"
}),IntelligenceLayer.attributes.add("travelUp", {
  type:"number",default:.12,min:0,precision:3,title:"Travel Up — Text 1",description:"How far Text 1 rises across the split band. Responsive: fraction of the CARD height (calibrated to viewport height on a 16:9 desktop). Fixed: world units."
}),IntelligenceLayer.attributes.add("travelDown", {
  type:"number",default:.12,min:0,precision:3,title:"Travel Down — Text 2",description:"How far Text 2 sinks across the split band. Responsive: fraction of the CARD height (calibrated to viewport height on a 16:9 desktop). Fixed: world units."
}),IntelligenceLayer.attributes.add("animSmoothing", {
  type:"number",default:.18,min:.01,max:1,precision:2,title:"Animation Smoothing",description:"Per-frame easing of the split motion on top of the scroll. Lower = floatier / more lag, 1 = locked to the scroll."
}),IntelligenceLayer.attributes.add("startProgress", {
  type:"number",default:.585,min:0,max:1,precision:4,title:"Fade in by"
}),IntelligenceLayer.attributes.add("endProgress", {
  type:"number",default:.66,min:0,max:1,precision:4,title:"Fade out after"
}),IntelligenceLayer.attributes.add("fade", {
  type:"number",default:.015,min:1e-4,precision:4,title:"Fade length (progress units)"
}),IntelligenceLayer.attributes.add("fadeBlur", {
  type:"number",default:8,min:0,max:40,title:"Fade Blur (max)",description:"Blur at the transparent end of the fade — the text animates sharp+opaque ↔ blurred+transparent (focus-pull). 0 = plain opacity fade."
}),IntelligenceLayer.MAX_TEX=4096,IntelligenceLayer.FONT_STYLE_ID="general-sans-faces",IntelligenceLayer.FONT_FAMILY='"General Sans", sans-serif',IntelligenceLayer.LAYER_NAME="UILayer",IntelligenceLayer.VS=["attribute vec3 aPosition;","attribute vec2 aUv0;","uniform mat4 matrix_model;","uniform mat4 matrix_viewProjection;","varying vec2 vUv0;","void main(void) {","    vUv0 = vec2(aUv0.x, 1.0 - aUv0.y);","    gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0);","}"].join("\n"),IntelligenceLayer.FS=["precision highp float;","varying vec2 vUv0;","uniform sampler2D uText;","uniform vec3 uColor;","uniform float uOpacity;","uniform vec2 uBlurUV;","float sampleAlpha(vec2 uv) {","    if (uBlurUV.x <= 0.0 && uBlurUV.y <= 0.0) return texture2D(uText, uv).a;","    float s = texture2D(uText, uv).a;","    for (int i = 0; i < 8; i++) {","        float ang = (float(i) / 8.0) * 6.2831853;","        vec2 dir = vec2(cos(ang), sin(ang));","        s += texture2D(uText, uv + dir * uBlurUV).a;","        s += texture2D(uText, uv + dir * uBlurUV * 0.5).a;","    }","    return s / 17.0;","}","void main(void) {","    float a = sampleAlpha(vUv0) * uOpacity;","    if (a < 0.003) discard;","    gl_FragColor = vec4(uColor, a);","}"].join("\n"),IntelligenceLayer.prototype.initialize=function() {
  this._cam=this.cameraEntity||(this.entity.camera?this.entity:null),this._cam&&this._cam.camera?(this._device=this.app.graphicsDevice,this._tmpV=new pc.Vec3,this._ensureFontLink(),this._ensureLayer(),this._layer&&(this._findWallpaper(),this._items=[this._makeItem("1"),this._makeItem("2")],this._p=0,this._anim=0,this._d=this.distance,this._sfxOn=!1,this._sfxPrime=!0,this._handler=function(e) {
    this._p=e
  }
  .bind(this),EventBus.on("scroll:progress",this._handler),this.on("attr",this._onAttr,this),this.on("destroy",this._destroy,this),this.on("disable",(function() {
    this._setVisible(!1),this._sfxOn&&(this._sfxOn=!1,EventBus.emit("audio:intelligentlayerStop"))
  }),this),this.on("enable",(function() {
    this._sfxPrime=!0
  }),this),this._onResize=function() {
    this._renderTextures(),this._layout()
  }
  .bind(this),this._device.on("resizecanvas",this._onResize),this._onCardLayout=function() {
    this._renderTextures(),this._layout()
  }
  .bind(this),"undefined"!=typeof EventBus&&EventBus.on&&EventBus.on("card:layout",this._onCardLayout),this._renderWhenFontReady())):console.warn("[intelligenceLayer] No Camera Entity set — point it at the UICamera.")
},IntelligenceLayer.prototype._makeItem=function(e) {
  var t=new pc.ShaderMaterial( {
    uniqueName:"IntelligenceLayerText"+e,attributes: {
      aPosition:pc.SEMANTIC_POSITION,aUv0:pc.SEMANTIC_TEXCOORD0
    },vertexGLSL:IntelligenceLayer.VS,fragmentGLSL:IntelligenceLayer.FS
  });
  t.blendType=pc.BLEND_NORMAL,t.depthTest=!1,t.depthWrite=!1,t.cull=pc.CULLFACE_NONE,t.setParameter("uColor",[this.color.r,this.color.g,this.color.b]),t.setParameter("uBlurUV",[0,0]),t.update();
  var i=new pc.Entity("IntelligenceLayer:"+e);
  return i.addComponent("render", {
    type:"plane",layers:[this._layer.id]
  }),i.render.material=t,i.render.castShadows=!1,i.enabled=!1,i.setLocalEulerAngles(-90,0,0),this._cam.addChild(i), {
    key:e,plane:i,mat:t,tex:null,texW:4,texH:4,worldW:0,worldH:0,ready:!1
  }
},IntelligenceLayer.prototype._ensureFontLink=function() {
  if(!document.getElementById(IntelligenceLayer.FONT_STYLE_ID)) {
    var e='@import url("/_ext/api.fontshare.com/v2/css__ca4fb458.css");',t="";
    try {
      var i=this.app&&this.app.assets,n=i?i.filter((function(e) {
        var t=e.file&&e.file.filename||"";return e.file&&/general[\s_-]?sans/i.test(e.name+" "+t)&&/\.(woff2?|ttf|otf)$/i.test(t||e.name)
      })):[],a=[];
      n.forEach((function(e) {
        var t=((e.file&&e.file.filename||e.name)+"").toLowerCase(),i=e.getFileUrl&&e.getFileUrl();if(i) {
          var n=/variable/.test(t)?"100 900":/extralight|ultralight/.test(t)?"200":/light/.test(t)?"300":/medium/.test(t)?"500":/semi/.test(t)?"600":/bold/.test(t)?"700":"400";a.push('@font-face{font-family:"General Sans";src:url("'+i+'");font-weight:'+n+";font-style:"+(/italic/.test(t)?"italic":"normal")+";font-display:swap;}")
        }
      })),t=a.length?a.join("\n"):e
    }
    catch(i) {
      t=e
    }
    var r=document.createElement("style");
    r.id=IntelligenceLayer.FONT_STYLE_ID,r.textContent=t,document.head.appendChild(r)
  }
},IntelligenceLayer.prototype._ensureLayer=function() {
  var e=this.app.scene.layers.getLayerByName(IntelligenceLayer.LAYER_NAME);
  if(!e)return console.warn('[intelligenceLayer] Layer "'+IntelligenceLayer.LAYER_NAME+'" not found — is the UI deck set up?'),void(this._layer=null);
  this._layer=e
},IntelligenceLayer.prototype._findWallpaper=function() {
  this._wallpaper=null;
  var e=null,walk=function(t) {
    if(!e&&t)if(t.script&&t.script.UIwallpaper)e=t;
    else for(var i=t.children,n=0;n<i.length;n++)walk(i[n])
  };
  walk(this.app.root),this._wallpaper=e
},IntelligenceLayer.prototype._wallpaperDistance=function() {
  var e=this._wallpaper;
  if(!e||!e.enabled||!this._cam)return 1/0;
  this._tmpV.copy(e.getPosition()).sub(this._cam.getPosition());
  var t=Math.abs(this._tmpV.dot(this._cam.forward));
  return t>.001?t:1/0
},IntelligenceLayer.prototype._renderWhenFontReady=function() {
  var e=this,t=this.fontWeight+" 200px "+IntelligenceLayer.FONT_FAMILY,draw=function() {
    e._renderTextures(),e._layout()
  };
  document.fonts&&document.fonts.load?document.fonts.load(t).then(draw).catch(draw):draw()
},IntelligenceLayer.prototype._effectiveDistance=function() {
  var e=null;
  if(this.autoDepth&&"undefined"!=typeof CardSystem&&CardSystem.instance&&CardSystem.instance.entity&&this._cam) {
    var t=CardSystem.instance.entity;
    this._tmpV.copy(t.getPosition()).sub(this._cam.getPosition());
    var i=Math.abs(this._tmpV.dot(this._cam.forward));
    i>.001&&(e=i)
  }
  var n=null!==e?e+this.depthMargin:this.distance,a=this._wallpaperDistance();
  return isFinite(a)&&a<=n&&(n=null!==e&&a>e?.5*(e+a):Math.max(.1,a-Math.max(.02,.01*a))),n
},IntelligenceLayer.prototype._visExtent=function() {
  var e=this._cam.camera,t=2*(this._d||this.distance)*Math.tan(e.fov*pc.math.DEG_TO_RAD*.5);
  return {
    vh:t,vw:t*(this._device.height>0?this._device.width/this._device.height:1)
  }
},IntelligenceLayer.prototype._vUnit=function(e) {
  if("world"===this.sizeMode)return 1;
  var t="undefined"!=typeof CardSystem?CardSystem.instance:null;
  if(!(t&&t.hFrac>1e-4))return e;
  var i=t.widthFracDesktop>1e-4&&t.cardAspect>1e-4?t.widthFracDesktop*(16/9)/t.cardAspect:t.hFrac;
  return i<1e-4?e:e*(t.hFrac/i)
},IntelligenceLayer.prototype._mob=function() {
  return window.innerWidth<=this.mobileBreakpoint
},IntelligenceLayer.prototype._sizeWorld=function() {
  var e=this._mob()?this.textSizeMobile:this.textSize;
  return"world"===this.sizeMode?e:e*this._vUnit(this._visExtent().vh)
},IntelligenceLayer.prototype._resolution=function() {
  var e=this._visExtent().vh>0?this._device.height/this._visExtent().vh:256;
  return Math.max(8,e*this.supersample)
},IntelligenceLayer.prototype._renderTextures=function() {
  this._items&&(this._d=this._effectiveDistance(),this._renderTexture(this._items[0],this.text1),this._renderTexture(this._items[1],this.text2))
},IntelligenceLayer.prototype._renderTexture=function(e,t) {
  var i=this._resolution(),n=Math.max(4,Math.round(this._sizeWorld()*i)),a=this.fontWeight+" "+n+"px "+IntelligenceLayer.FONT_FAMILY,r=this.letterSpacing*n,s=String(null==t?"":t).toUpperCase(),o=document.createElement("canvas").getContext("2d");
  o.font=a;
  var l=o.measureText(s).width+r*Math.max(0,s.length-1),h=Math.round(.25*n),d=Math.ceil(Math.max(1,l))+2*h,c=Math.round(1.3*n)+2*h;
  e.worldW=d/i,e.worldH=c/i;
  var p=Math.min(1,IntelligenceLayer.MAX_TEX/Math.max(d,c)),u=document.createElement("canvas");
  u.width=Math.max(2,Math.round(d*p)),u.height=Math.max(2,Math.round(c*p));
  var m=u.getContext("2d");
  m.scale(p,p),m.clearRect(0,0,d,c),m.textBaseline="middle",m.fillStyle="#ffffff",m.font=a,this._fillLine(m,s,.5*d,.5*c,r,"center"),e.tex&&e.tex.destroy();
  var f=new pc.Texture(this._device, {
    name:"intelligenceLayerTex"+e.key,width:u.width,height:u.height,format:pc.PIXELFORMAT_RGBA8,mipmaps:!1,addressU:pc.ADDRESS_CLAMP_TO_EDGE,addressV:pc.ADDRESS_CLAMP_TO_EDGE,minFilter:pc.FILTER_LINEAR,magFilter:pc.FILTER_LINEAR
  });
  f.setSource(u),f.anisotropy=this._device.maxAnisotropy,e.tex=f,e.texW=u.width,e.texH=u.height,e.mat.setParameter("uText",f),e.ready=!0
},IntelligenceLayer.prototype._fillLine=function(e,t,i,n,a,r) {
  if(!a)return e.textAlign=r,void e.fillText(t,i,n);
  e.textAlign="left";
  for(var s=e.measureText(t).width+a*Math.max(0,t.length-1),o="right"===r?i-s:"center"===r?i-s/2:i,l=0;l<t.length;l++)e.fillText(t[l],o,n),o+=e.measureText(t[l]).width+a
},IntelligenceLayer.prototype._layout=function() {
  if(this._items)for(var e=0;e<this._items.length;e++) {
    var t=this._items[e];
    if(t.worldW) {
      var i=t.worldW,n=t.worldH;
      if("world"!==this.sizeMode&&this.maxWidthFraction>0) {
        var a=this.maxWidthFraction*this._visExtent().vw;
        if(i>a) {
          var r=a/i;
          i*=r,n*=r
        }
      }
      t.plane.setLocalScale(i,1,n)
    }
  }
},IntelligenceLayer.prototype._followX=function(e) {
  var t=this.followCard;
  if(!t)return 0;
  this._invCam||(this._invCam=new pc.Mat4),this._invCam.copy(this._cam.getWorldTransform()).invert();
  var i=this._invCam.transformPoint(t.getPosition(),this._tmpV),n=Math.max(.001,-i.z);
  return i.x*(e/n)
},IntelligenceLayer.prototype._ramp=function(e,t,i) {
  if(i===t)return e<t?0:1;
  var n=pc.math.clamp((e-t)/(i-t),0,1);
  return n*n*(3-2*n)
},IntelligenceLayer.prototype.postUpdate=function(e) {
  if(this._items&&this._cam&&this._cam.camera) {
    var t=this._cam.camera;
    this._d=this._effectiveDistance();
    var i=this._d,n=this._ramp(this._p,this.animStart,this.animEnd),a=1-Math.pow(1-this.animSmoothing,60*(e||.016));
    this._anim+=(n-this._anim)*a;
    var r=i*Math.tan(t.fov*pc.math.DEG_TO_RAD*.5),s=r*(this._device.height>0?this._device.width/this._device.height:1),o=2*(this.screenX-.5)*s+this._followX(i),l=2*(.5-this.screenY)*r,h=this._vUnit(2*r),d=l+(this.offsetY1+this.travelUp*this._anim)*h,c=l+(this.offsetY2-this.travelDown*this._anim)*h;
    this._items[0].plane.setLocalPosition(o,d,-i),this._items[1].plane.setLocalPosition(o,c,-i);
    var p,u=this.fade,m=this._p;
    p=m<this.startProgress-u||m>this.endProgress+u?0:m<this.startProgress?(m-(this.startProgress-u))/u:m<=this.endProgress?1:1-(m-this.endProgress)/u;
    for(var f=(1-(p=pc.math.clamp(p,0,1)))*this.fadeBlur,y=0;y<this._items.length;y++) {
      var _=this._items[y],g=p>.001&&_.ready;
      _.plane.enabled!==g&&(_.plane.enabled=g),g&&(_.mat.setParameter("uOpacity",p),_.mat.setParameter("uBlurUV",[f/(_.texW||1024),f/(_.texH||256)]))
    }
    this._sfxPrime?(this._sfxPrime=!1,this._sfxOn=p>=.5):!this._sfxOn&&p>=.5?(this._sfxOn=!0,window.__sceneWarmup||EventBus.emit("audio:intelligentlayer")):this._sfxOn&&p<=.001&&(this._sfxOn=!1,window.__sceneWarmup||EventBus.emit("audio:intelligentlayerStop"))
  }
},IntelligenceLayer.prototype._setVisible=function(e) {
  if(this._items)for(var t=0;t<this._items.length;t++)this._items[t].plane.enabled=e&&this._items[t].ready
},IntelligenceLayer.prototype._onAttr=function(e) {
  if("text1"!==e&&"text2"!==e&&"fontWeight"!==e&&"letterSpacing"!==e&&"textSize"!==e&&"textSizeMobile"!==e&&"mobileBreakpoint"!==e&&"sizeMode"!==e&&"distance"!==e&&"depthMargin"!==e&&"autoDepth"!==e&&"supersample"!==e||this._renderTextures(),this._items)for(var t=0;t<this._items.length;t++)this._items[t].mat.setParameter("uColor",[this.color.r,this.color.g,this.color.b]);
  this._layout()
},IntelligenceLayer.prototype._destroy=function() {
  if(this._handler&&EventBus.off("scroll:progress",this._handler),this._onCardLayout&&"undefined"!=typeof EventBus&&EventBus.off&&EventBus.off("card:layout",this._onCardLayout),this._onResize&&this._device&&this._device.off("resizecanvas",this._onResize),this._items)for(var e=0;e<this._items.length;e++)this._items[e].plane&&this._items[e].plane.destroy(),this._items[e].tex&&this._items[e].tex.destroy();
  this._items=null
};
