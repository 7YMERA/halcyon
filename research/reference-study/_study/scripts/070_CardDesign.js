var CardDesign=pc.createScript("CardDesign");

CardDesign.attributes.add("subtitle", {
  type:"string",default:"SUBTITLE",title:"Subtitle"
}),CardDesign.attributes.add("title", {
  type:"string",default:"TITLE",title:"Title"
}),CardDesign.attributes.add("bullet1", {
  type:"string",default:"First point",title:"Bullet 1"
}),CardDesign.attributes.add("bullet2", {
  type:"string",default:"Second point",title:"Bullet 2"
}),CardDesign.attributes.add("bullet3", {
  type:"string",default:"Third point",title:"Bullet 3"
}),CardDesign.attributes.add("image", {
  type:"asset",assetType:"texture",title:"Background Image (transparent PNG)"
}),CardDesign.attributes.add("fillColor", {
  type:"rgb",default:[1,1,1],title:"Glass Fill Colour"
}),CardDesign.attributes.add("fillOpacity", {
  type:"number",default:.1,min:0,max:1,precision:3,title:"Glass Opacity",description:"How opaque the card fill is. Low = the wallpaper shows through strongly (frosted look without the cost of a real blur)."
}),CardDesign.attributes.add("glowColor", {
  type:"rgb",default:[1,1,1],title:"Inner Glow Colour"
}),CardDesign.attributes.add("glowWidth", {
  type:"number",default:.14,min:.001,max:1,precision:3,title:"Inner Glow Width",description:"How far the glow reaches inward from the edges (fraction of the card half-height)."
}),CardDesign.attributes.add("glowStrength", {
  type:"number",default:.5,min:0,max:4,precision:3,title:"Inner Glow Strength",description:"Brightness of the rim glow just inside the border. 0 = flat fill."
}),CardDesign.attributes.add("cornerRadius", {
  type:"number",default:.06,min:0,max:.5,precision:3,title:"Corner Radius",description:"Rounded-corner radius as a fraction of the shorter side. Same SDF as nebula2."
}),CardDesign.attributes.add("borderColor", {
  type:"rgb",default:[1,1,1],title:"Border Colour"
}),CardDesign.attributes.add("borderWidthPx", {
  type:"number",default:1,min:0,precision:2,title:"Border Width (css px)",description:"Thickness of the border, in screen pixels relative to the card height. 0 = no border. Follows the rounded corners."
}),CardDesign.attributes.add("borderOpacity", {
  type:"number",default:1,min:0,max:1,precision:3,title:"Border Opacity"
}),CardDesign.attributes.add("hoverEnabled", {
  type:"boolean",default:!0,title:"Hover Enabled"
}),CardDesign.attributes.add("hoverFillOpacity", {
  type:"number",default:.22,min:0,max:1,precision:3,title:"Hover Glass Opacity",description:"Glass fill opacity while hovered (eased from the normal Glass Opacity). Set above Glass Opacity so the card brightens on hover."
}),CardDesign.attributes.add("hoverLift", {
  type:"number",default:.02,min:-.5,max:.5,precision:4,title:"Hover Lift",description:"How far the card moves toward the camera while hovered, in local Z units (the card's depth axis). Flip the sign if it sinks away instead of popping toward you."
}),CardDesign.attributes.add("hoverSpeed", {
  type:"number",default:.18,min:.01,max:1,precision:3,title:"Hover Easing",description:"How fast the hover in/out animates. Lower = slower, more floaty."
}),CardDesign.attributes.add("hoverGlowStrength", {
  type:"number",default:.8,min:0,max:4,precision:3,title:"Hover Glow Strength",description:"Brightness of the radial glow at full hover. 0 = no glow."
}),CardDesign.attributes.add("hoverGlowColor", {
  type:"rgb",default:[1,.82,.45],title:"Hover Glow Colour"
}),CardDesign.attributes.add("hoverGlowRadius", {
  type:"number",default:1.3,min:.05,max:3,precision:3,title:"Hover Glow Radius",description:"How far the glow reaches from the card centre, in card half-height units (1 ≈ the top/bottom edge; larger fills the corners)."
}),CardDesign.attributes.add("hoverGlowGradient", {
  type:"number",default:1.6,min:.2,max:6,precision:3,title:"Hover Glow Gradient",description:"Falloff shape from centre to the radius. 1 = linear; higher = a tighter core with a softer, more gradual fade."
}),CardDesign.attributes.add("hoverGlowSmoothing", {
  type:"number",default:.35,min:0,max:.98,precision:3,title:"Hover Glow Smoothing",description:"How much the glow lags the cursor. 0 = locked to the mouse (can feel stuck); higher = the glow eases toward the mouse with a soft trailing motion."
}),CardDesign.attributes.add("fontFamily", {
  type:"string",default:"General Sans",title:"Font Family"
}),CardDesign.attributes.add("subtitleColor", {
  type:"rgb",default:[1,1,1],title:"Subtitle Colour"
}),CardDesign.attributes.add("titleColor", {
  type:"rgb",default:[1,1,1],title:"Title Colour"
}),CardDesign.attributes.add("bulletColor", {
  type:"rgb",default:[.769,.78,.78],title:"Bullet Colour (default #C4C7C7)"
}),CardDesign.attributes.add("refCardWidthPx", {
  type:"number",default:760,min:100,title:"Reference Card Width (css px)",description:"The desktop card width your px sizes below are designed for (matches cardSystem's Desktop cap). Everything scales relative to this."
}),CardDesign.attributes.add("marginPx", {
  type:"number",default:40,title:"Corner Margin (px @ ref)"
}),CardDesign.attributes.add("subtitlePx", {
  type:"number",default:14,title:"Subtitle Size (px @ ref)"
}),CardDesign.attributes.add("titlePx", {
  type:"number",default:40,title:"Title Size (px @ ref)"
}),CardDesign.attributes.add("subtitleGapPx", {
  type:"number",default:10,title:"Subtitle→Title gap (px @ ref)"
}),CardDesign.attributes.add("bulletsGapPx", {
  type:"number",default:140,title:"Title→Bullets gap (px @ ref)"
}),CardDesign.attributes.add("bulletPx", {
  type:"number",default:16,title:"Bullet Size (px @ ref)"
}),CardDesign.attributes.add("bulletLineHeight", {
  type:"number",default:1.6,min:1,precision:2,title:"Bullet Line Height (× size)"
}),CardDesign.attributes.add("letterSpacing", {
  type:"number",default:.04,min:0,precision:3,title:"Letter Spacing (em)"
}),CardDesign.attributes.add("imageWidthFrac", {
  type:"number",default:.42,min:.05,max:1,precision:3,title:"Image Width (fraction of card)",description:"Image width as a fraction of the card width. Height follows the PNG's own aspect."
}),CardDesign.attributes.add("imageScale", {
  type:"number",default:1,min:.05,max:4,precision:3,title:"Image Size (×)",description:"Overall size multiplier on top of Image Width — a quick knob to make the image bigger or smaller. Keeps the PNG's aspect."
}),CardDesign.attributes.add("imageMarginPx", {
  type:"number",default:0,min:0,title:"Image Margin (px @ ref)",description:"Inset of the image from the bottom-right corner. 0 = flush to the edges."
}),CardDesign.attributes.add("layerName", {
  type:"string",default:"UILayer",title:"Layer (must match the deck / UICamera capture layer)"
}),CardDesign.attributes.add("supersample", {
  type:"number",default:1,min:.5,max:3,precision:2,title:"Text Crispness (× device px)",description:"Text canvas resolution as a multiple of the card's size in DEVICE pixels (already dpr-aware). 1 = ~1:1 with the screen (sharpest, no double-downsample). Raise only if it still looks soft."
}),CardDesign.attributes.add("flipH", {
  type:"boolean",default:!1,title:"Flip Horizontal (if text is mirrored L/R)"
}),CardDesign.attributes.add("flipV", {
  type:"boolean",default:!1,title:"Flip Vertical (if text is upside down)"
}),CardDesign.attributes.add("frontOffset", {
  type:"number",default:.01,min:0,precision:4,title:"Overlay Offset",description:"How far in front of the glass the text/image sit (local units along the card normal), so they draw over it."
}),CardDesign.FONT_STYLE_ID="general-sans-faces",CardDesign.GLASS_VS=["attribute vec3 aPosition;","attribute vec2 aUv0;","uniform mat4 matrix_model;","uniform mat4 matrix_viewProjection;","varying vec2 vUv0;","varying vec3 vWorld;","void main(void){","    vUv0 = aUv0;","    vec4 wp = matrix_model * vec4(aPosition, 1.0);","    vWorld = wp.xyz;","    gl_Position = matrix_viewProjection * wp;","}"].join("\n"),CardDesign.GLASS_FS=["precision highp float;","varying vec2 vUv0;","varying vec3 vWorld;","uniform vec3  uFill;","uniform float uFillOpacity;","uniform vec3  uGlow;","uniform float uGlowWidth;","uniform float uGlowStrength;","uniform float uAspect;","uniform float uRadius;","uniform vec3  uBorderColor;","uniform float uBorderWidth;","uniform float uBorderOpacity;","uniform float uHasImage;","uniform sampler2D uImg;","uniform vec4  uImgRect;","uniform vec2  uImgFlip;","uniform vec3  uHoverGlow;","uniform float uHoverGlowAmt;","uniform float uHoverGlowRadius;","uniform float uHoverGlowGrad;","uniform vec3  uMouseWorld;","uniform float uCardHalfH;","void main(void){","    vec2 hp   = vec2((vUv0.x*2.0-1.0)*uAspect, vUv0.y*2.0-1.0);","    vec2 hext = vec2(uAspect, 1.0);","    float r   = uRadius * min(hext.x, hext.y);","    vec2 d    = abs(hp) - hext + r;","    float sdf = length(max(d,0.0)) + min(max(d.x,d.y),0.0) - r;","    float aa   = fwidth(sdf) + 1e-5;","    float mask = 1.0 - smoothstep(-aa, aa, sdf);","    float glow = smoothstep(-uGlowWidth, 0.0, sdf) * mask;","    vec3  col   = uFill + uGlow * (glow * uGlowStrength);","    float alpha = (uFillOpacity + glow * uGlowStrength * 0.5) * mask;","    vec2 t   = (vUv0 - uImgRect.xy) / max(uImgRect.zw - uImgRect.xy, vec2(1e-5));","    vec2 iuv = clamp(t, 0.0, 1.0);","    if (uImgFlip.x > 0.5) iuv.x = 1.0 - iuv.x;","    if (uImgFlip.y > 0.5) iuv.y = 1.0 - iuv.y;","    vec4 tex = texture2D(uImg, iuv);","    float inRect = uHasImage * step(0.0, t.x) * step(t.x, 1.0)","                             * step(0.0, t.y) * step(t.y, 1.0);","    float sa  = tex.a  * mask * inRect;","    vec3  spm = tex.rgb * mask * inRect;","    vec3  dpm = col * alpha;","    float oa  = sa + alpha * (1.0 - sa);","    vec3  opm = spm + dpm * (1.0 - sa);","    alpha = oa;","    col   = (oa > 1e-4) ? (opm / oa) : col;","    float border = smoothstep(-uBorderWidth - aa, -uBorderWidth + aa, sdf) * mask;","    float ba = border * uBorderOpacity;","    col   = mix(col, uBorderColor, ba);","    alpha = mix(alpha, uBorderOpacity, ba);","    float md = distance(vWorld, uMouseWorld) / max(uCardHalfH, 1e-4);","    float hg = pow(clamp(1.0 - md / max(uHoverGlowRadius, 1e-4), 0.0, 1.0), uHoverGlowGrad);","    hg *= uHoverGlowAmt * mask;","    col   += uHoverGlow * hg;","    alpha  = clamp(alpha + hg, 0.0, 1.0);","    gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));","}"].join("\n"),CardDesign.TEXT_VS=["attribute vec3 aPosition;","attribute vec2 aUv0;","uniform mat4 matrix_model;","uniform mat4 matrix_viewProjection;","varying vec2 vUv0;","void main(void){ vUv0 = aUv0; gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition,1.0); }"].join("\n"),CardDesign.TEXT_FS=["precision highp float;","varying vec2 vUv0;","uniform sampler2D uTex;","uniform float uOpacity;","uniform float uFlipH;","uniform float uFlipV;","void main(void){","    vec2 uv = vUv0;","    if (uFlipH > 0.5) uv.x = 1.0 - uv.x;","    if (uFlipV > 0.5) uv.y = 1.0 - uv.y;","    gl_FragColor = texture2D(uTex, uv) * uOpacity;","}"].join("\n"),CardDesign.prototype.initialize=function() {
  this.entity.render&&0!==this.entity.render.meshInstances.length?(this._device=this.app.graphicsDevice,this._hovered=!1,this._opCur=this.fillOpacity,this._liftCur=0,this._glowCur=0,this._baseZ=this.entity.getLocalPosition().z,this._mouseTarget=new pc.Vec3,this._mouseSmooth=new pc.Vec3,this._snapMouse=!0,this._ensureFont(),this._buildGlass(),this._buildOverlays(),this._layoutHandler=function() {
    this._bakeAndLayout()
  }
  .bind(this),"undefined"!=typeof EventBus&&EventBus.on&&EventBus.on("card:layout",this._layoutHandler),this._onResize=function() {
    this._bakeAndLayout()
  }
  .bind(this),this._device.on("resizecanvas",this._onResize),this.on("attr",this._onAttr,this),this.on("destroy",this._destroy,this),this._bakeWhenFontReady()):console.warn("[CardDesign] Attach to the card PLANE (needs a Render component).")
},CardDesign.prototype._ensureFont=function() {
  if("General Sans"===this.fontFamily&&!document.getElementById(CardDesign.FONT_STYLE_ID)) {
    var t='@import url("/_ext/api.fontshare.com/v2/css__ca4fb458.css");',e="";
    try {
      var i=this.app&&this.app.assets,a=i?i.filter((function(t) {
        var e=t.file&&t.file.filename||"";return t.file&&/general[\s_-]?sans/i.test(t.name+" "+e)&&/\.(woff2?|ttf|otf)$/i.test(e||t.name)
      })):[],r=[];
      a.forEach((function(t) {
        var e=((t.file&&t.file.filename||t.name)+"").toLowerCase(),i=t.getFileUrl&&t.getFileUrl();if(i) {
          var a=/variable/.test(e)?"100 900":/extralight|ultralight/.test(e)?"200":/light/.test(e)?"300":/medium/.test(e)?"500":/semi/.test(e)?"600":/bold/.test(e)?"700":"400";r.push('@font-face{font-family:"General Sans";src:url("'+i+'");font-weight:'+a+";font-style:"+(/italic/.test(e)?"italic":"normal")+";font-display:swap;}")
        }
      })),e=r.length?r.join("\n"):t
    }
    catch(i) {
      e=t
    }
    var s=document.createElement("style");
    s.id=CardDesign.FONT_STYLE_ID,s.textContent=e,document.head.appendChild(s)
  }
},CardDesign.prototype._buildGlass=function() {
  CardDesign._uid=(CardDesign._uid||0)+1,this._glassMat=new pc.ShaderMaterial( {
    uniqueName:"CardGlass_"+CardDesign._uid,attributes: {
      aPosition:pc.SEMANTIC_POSITION,aUv0:pc.SEMANTIC_TEXCOORD0
    },vertexGLSL:CardDesign.GLASS_VS,fragmentGLSL:CardDesign.GLASS_FS
  }),this._glassMat.blendType=pc.BLEND_NORMAL,this._glassMat.depthWrite=!1,this._glassMat.cull=pc.CULLFACE_NONE,this._pushGlass(),this._glassMat.update(),this._glassApplied=!1,this._origMaterials=null
},CardDesign.prototype._applyGlass=function() {
  if(!this._glassApplied&&this.entity.render) {
    var t=this.entity.render.meshInstances;
    if(t&&0!==t.length) {
      this._origMaterials=[];
      for(var e=0;e<t.length;e++)this._origMaterials.push(t[e].material),t[e].material=this._glassMat;
      this._glassApplied=!0
    }
  }
},CardDesign.prototype._pushGlass=function() {
  if(this._glassMat) {
    var t=this._glassMat,e=this._cardAspect();
    t.setParameter("uFill",[this.fillColor.r,this.fillColor.g,this.fillColor.b]),t.setParameter("uFillOpacity",this.fillOpacity),t.setParameter("uGlow",[this.glowColor.r,this.glowColor.g,this.glowColor.b]),t.setParameter("uGlowWidth",this.glowWidth),t.setParameter("uGlowStrength",this.glowStrength),t.setParameter("uRadius",this.cornerRadius),t.setParameter("uAspect",e),t.setParameter("uHoverGlow",[this.hoverGlowColor.r,this.hoverGlowColor.g,this.hoverGlowColor.b]),t.setParameter("uHoverGlowRadius",this.hoverGlowRadius),t.setParameter("uHoverGlowGrad",this.hoverGlowGradient),t.setParameter("uHoverGlowAmt",(this._glowCur||0)*this.hoverGlowStrength);
    var i=this.entity.getWorldTransform().getScale();
    if(t.setParameter("uCardHalfH",Math.max(1e-4,.5*Math.abs(i.z))),!this._hoverPointSet) {
      var a=this.entity.getPosition();
      t.setParameter("uMouseWorld",[a.x,a.y,a.z])
    }
    var r=this._cardCssWidth()/(e||1),s=r>0?2*this.borderWidthPx/r:0;
    if(t.setParameter("uBorderColor",[this.borderColor.r,this.borderColor.g,this.borderColor.b]),t.setParameter("uBorderWidth",s),t.setParameter("uBorderOpacity",this.borderWidthPx>0?this.borderOpacity:0),t.setParameter("uImg",this._imgTex||CardDesign._blankTex(this._device)),this._imgTex) {
      var o=this.imageWidthFrac*this.imageScale,l=o*e/(this._pngAspect||1),n=this.imageMarginPx/this.refCardWidthPx,d=n*e,h=this.flipH?0:1,u=this.flipV?0:1,p=this.flipH?1:-1,m=this.flipV?1:-1,g=h+p*n,c=g+p*o,f=u+m*d,_=f+m*l;
      t.setParameter("uImgRect",[Math.min(g,c),Math.min(f,_),Math.max(g,c),Math.max(f,_)]),t.setParameter("uImgFlip",[this.flipH?1:0,this.flipV?1:0]),t.setParameter("uHasImage",1)
    }
    else t.setParameter("uImgRect",[0,0,1,1]),t.setParameter("uImgFlip",[0,0]),t.setParameter("uHasImage",0)
  }
},CardDesign._blankTex=function(t) {
  if(CardDesign.__blank)return CardDesign.__blank;
  var e=new pc.Texture(t, {
    width:1,height:1,format:pc.PIXELFORMAT_RGBA8,mipmaps:!1
  });
  return e.lock().set([255,255,255,255]),e.unlock(),CardDesign.__blank=e,e
},CardDesign._clearTex=function(t) {
  if(CardDesign.__clear)return CardDesign.__clear;
  var e=new pc.Texture(t, {
    width:1,height:1,format:pc.PIXELFORMAT_RGBA8,mipmaps:!1
  });
  return e.lock().set([0,0,0,0]),e.unlock(),CardDesign.__clear=e,e
},CardDesign.prototype.update=function(t) {
  this._glassApplied||this._applyGlass(),this._updateHover(t),this._updateGlowFollow(t)
},CardDesign.prototype.setHovered=function(t) {
  (t=!!t)&&!this._hovered&&(this._snapMouse=!0),this._hovered=t
},CardDesign.prototype.setHoverPoint=function(t) {
  this._hoverPointSet=!0,this._mouseTarget.copy(t)
},CardDesign.prototype._updateGlowFollow=function(t) {
  if(this._glassMat&&this._hoverPointSet&&(this._hovered||!(this._glowCur<.001))) {
    if(this._snapMouse)this._mouseSmooth.copy(this._mouseTarget),this._snapMouse=!1;
    else {
      var e=Math.min(.999,Math.max(0,this.hoverGlowSmoothing)),i=1-Math.pow(e,60*(t||.016));
      this._mouseSmooth.lerp(this._mouseSmooth,this._mouseTarget,i)
    }
    this._glassMat.setParameter("uMouseWorld",[this._mouseSmooth.x,this._mouseSmooth.y,this._mouseSmooth.z])
  }
},CardDesign.prototype._updateHover=function(t) {
  if(this.hoverEnabled&&this._glassMat) {
    var e=this._hovered?this.hoverFillOpacity:this.fillOpacity,i=this._hovered?this.hoverLift:0,a=this._hovered?1:0;
    if(Math.abs(this._opCur-e)<1e-4&&Math.abs(this._liftCur-i)<1e-5&&Math.abs(this._glowCur-a)<1e-4)this._opCur===e&&this._liftCur===i&&this._glowCur===a||(this._opCur=e,this._liftCur=i,this._glowCur=a,this._glassMat.setParameter("uFillOpacity",this._opCur),this._glassMat.setParameter("uHoverGlowAmt",this._glowCur*this.hoverGlowStrength),this._applyLift());
    else {
      var r=1-Math.pow(1-Math.min(.999,this.hoverSpeed),60*(t||.016));
      this._opCur+=(e-this._opCur)*r,this._liftCur+=(i-this._liftCur)*r,this._glowCur+=(a-this._glowCur)*r,this._glassMat.setParameter("uFillOpacity",this._opCur),this._glassMat.setParameter("uHoverGlowAmt",this._glowCur*this.hoverGlowStrength),this._applyLift()
    }
  }
},CardDesign.prototype._applyLift=function() {
  var t=this.entity.getLocalPosition();
  this.entity.setLocalPosition(t.x,t.y,this._baseZ+this._liftCur)
},CardDesign.prototype._layerId=function() {
  var t=this.app.scene.layers.getLayerByName(this.layerName);
  return t?t.id:this.entity.render?this.entity.render.layers[0]:null
},CardDesign.prototype._buildOverlays=function() {
  var t=this._layerId();
  this._textMat=this._buildTextMat(),this._textPlane=new pc.Entity("CardText"),this._textPlane.addComponent("render", {
    type:"plane",layers:t?[t]:void 0
  }),this._textPlane.render.material=this._textMat,this._textPlane.render.castShadows=!1,this.entity.addChild(this._textPlane),this._loadImage()
},CardDesign.prototype._buildTextMat=function() {
  CardDesign._tuid=(CardDesign._tuid||0)+1;
  var t=new pc.ShaderMaterial( {
    uniqueName:"CardText_"+CardDesign._tuid,attributes: {
      aPosition:pc.SEMANTIC_POSITION,aUv0:pc.SEMANTIC_TEXCOORD0
    },vertexGLSL:CardDesign.TEXT_VS,fragmentGLSL:CardDesign.TEXT_FS
  });
  return t.blendType=pc.BLEND_PREMULTIPLIED,t.depthWrite=!1,t.cull=pc.CULLFACE_NONE,t.setParameter("uOpacity",1),t.setParameter("uTex",CardDesign._clearTex(this._device)),this._setTextFlip(t),t.update(),t
},CardDesign.prototype._setTextFlip=function(t) {
  t&&(t.setParameter("uFlipH",this.flipH?1:0),t.setParameter("uFlipV",this.flipV?1:0))
},CardDesign.prototype._loadImage=function() {
  if(this._imgTex&&this._ownImgTex&&this._imgTex.destroy(),this._imgTex=null,this._ownImgTex=!1,this._pngAspect=1,this.image) {
    var t=this,onReady=function(e) {
      t._buildImageTexture(e.resource),t._pushGlass()
    };
    this.image.resource?onReady(this.image):(this.image.ready(onReady),this.app.assets.load(this.image))
  }
  else this._pushGlass()
},CardDesign.prototype._buildImageTexture=function(t) {
  if(t) {
    var e=t.getSource?t.getSource():null,i=e&&e.width||t.width,a=e&&e.height||t.height;
    if(this._pngAspect=a>0?i/a:1,!e||!i||!a)return this._imgTex=t,void(this._ownImgTex=!1);
    try {
      var r=document.createElement("canvas");
      r.width=i,r.height=a;
      var s=r.getContext("2d");
      s.clearRect(0,0,i,a),s.drawImage(e,0,0);
      for(var o=s.getImageData(0,0,i,a),l=o.data,n=0;n<l.length;n+=4) {
        var d=l[n+3]/255;
        l[n]*=d,l[n+1]*=d,l[n+2]*=d
      }
      s.putImageData(o,0,0);
      var h=new pc.Texture(this._device, {
        name:"CardImagePM",width:i,height:a,format:pc.PIXELFORMAT_RGBA8,mipmaps:!0,addressU:pc.ADDRESS_CLAMP_TO_EDGE,addressV:pc.ADDRESS_CLAMP_TO_EDGE,minFilter:pc.FILTER_LINEAR_MIPMAP_LINEAR,magFilter:pc.FILTER_LINEAR
      });
      h.setSource(r),this._imgTex=h,this._ownImgTex=!0
    }
    catch(e) {
      console.warn("[CardDesign] Could not premultiply image (tainted canvas?); using it as-is.",e),this._imgTex=t,this._ownImgTex=!1
    }
  }
},CardDesign.prototype._bakeWhenFontReady=function() {
  var t=this,draw=function() {
    t._bakeAndLayout()
  },e='700 40px "'+this.fontFamily+'"';
  document.fonts&&document.fonts.load?document.fonts.load(e).then(draw).catch(draw):draw()
},CardDesign.prototype._bakeAndLayout=function() {
  this._pushGlass(),this._bakeText(),this._layout()
},CardDesign.prototype._cardAspect=function() {
  var t="undefined"!=typeof CardSystem&&CardSystem.instance;
  if(t&&t.W&&t.H)return t.W/t.H;
  var e=this.entity.getWorldTransform().getScale();
  return 0!==e.z?Math.abs(e.x/e.z):1.7778
},CardDesign.prototype._cardCssWidth=function() {
  var t="undefined"!=typeof CardSystem&&CardSystem.instance;
  if(t&&t.worldPerPx>0) {
    var e=this.entity.getWorldTransform().getScale();
    return Math.abs(e.x)/t.worldPerPx
  }
  return this.refCardWidthPx
},CardDesign.prototype._bakeText=function() {
  if(this._textMat) {
    var t=this._cardAspect(),e="undefined"!=typeof window&&window.devicePixelRatio||1,i=Math.max(64,Math.min(2048,Math.round(this._cardCssWidth()*e*this.supersample))),a=Math.max(64,Math.round(i/t)),r=i/this.refCardWidthPx,s=document.createElement("canvas");
    s.width=i,s.height=a;
    var o=s.getContext("2d");
    o.clearRect(0,0,i,a),o.textAlign="left",o.textBaseline="top";
    var l='"'+this.fontFamily+'", sans-serif',n=this.marginPx*r,d=this.marginPx*r;
    this._textLine(o,String(this.subtitle).toUpperCase(),n,d,"400 "+this.subtitlePx*r+"px "+l,this.subtitleColor,this.letterSpacing*this.subtitlePx*r),d+=this.subtitlePx*r+this.subtitleGapPx*r,this._textLine(o,String(this.title).toUpperCase(),n,d,"700 "+this.titlePx*r+"px "+l,this.titleColor,this.letterSpacing*this.titlePx*r),d+=this.titlePx*r+this.bulletsGapPx*r;
    for(var h=[this.bullet1,this.bullet2,this.bullet3],u=this.bulletPx*r*this.bulletLineHeight,p=this.letterSpacing*this.bulletPx*r,m=0;m<h.length;m++)h[m]&&(this._textLine(o,"•   "+String(h[m]).toUpperCase(),n,d,"400 "+this.bulletPx*r+"px "+l,this.bulletColor,p),d+=u);
    for(var g=o.getImageData(0,0,i,a),c=g.data,f=0;f<c.length;f+=4) {
      var _=c[f+3]/255;
      c[f]*=_,c[f+1]*=_,c[f+2]*=_
    }
    o.putImageData(g,0,0),this._tex&&this._tex.destroy();
    var v=new pc.Texture(this._device, {
      name:"CardText",width:i,height:a,format:pc.PIXELFORMAT_RGBA8,mipmaps:!1,addressU:pc.ADDRESS_CLAMP_TO_EDGE,addressV:pc.ADDRESS_CLAMP_TO_EDGE,minFilter:pc.FILTER_LINEAR,magFilter:pc.FILTER_LINEAR
    });
    v.setSource(s),this._tex=v,this._textMat.setParameter("uTex",v)
  }
},CardDesign.prototype._textLine=function(t,e,i,a,r,s,o) {
  if(t.font=r,t.fillStyle="rgb("+Math.round(255*s.r)+","+Math.round(255*s.g)+","+Math.round(255*s.b)+")",o)for(var l=i,n=0;n<e.length;n++)t.fillText(e[n],l,a),l+=t.measureText(e[n]).width+o;
  else t.fillText(e,i,a)
},CardDesign.prototype._layout=function() {
  this._textPlane&&(this._textPlane.setLocalScale(1,1,1),this._textPlane.setLocalPosition(0,this.frontOffset,0))
},CardDesign.prototype._onAttr=function(t) {
  "flipH"!==t&&"flipV"!==t||this._setTextFlip(this._textMat),"image"===t&&this._loadImage(),this._bakeAndLayout()
},CardDesign.prototype._destroy=function() {
  if(this._layoutHandler&&"undefined"!=typeof EventBus&&EventBus.off("card:layout",this._layoutHandler),this._onResize&&this._device.off("resizecanvas",this._onResize),this._origMaterials&&this.entity&&this.entity.render)for(var t=this.entity.render.meshInstances,e=0;e<t.length&&e<this._origMaterials.length;e++)t[e].material=this._origMaterials[e];
  this._textPlane&&this._textPlane.destroy(),this._tex&&this._tex.destroy(),this._imgTex&&this._ownImgTex&&this._imgTex.destroy(),this._textMat&&this._textMat.destroy(),this._glassMat&&this._glassMat.destroy()
};
