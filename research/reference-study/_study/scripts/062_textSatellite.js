var TextSatellite=pc.createScript("textSatellite");

TextSatellite.attributes.add("text", {
  type:"string",default:"SATELLITE",title:"Text (use \\n for line breaks)"
}),TextSatellite.attributes.add("fontWeight", {
  type:"number",default:700,title:"Font Weight (400 / 600 / 700 / 800)"
}),TextSatellite.attributes.add("color", {
  type:"rgb",default:[1,1,1],title:"Text Colour"
}),TextSatellite.attributes.add("letterSpacing", {
  type:"number",default:0,title:"Title Letter Spacing (em)"
}),TextSatellite.attributes.add("lineHeight", {
  type:"number",default:1.2,title:"Title Line Height (× font size)"
}),TextSatellite.attributes.add("sizeMode", {
  type:"string",default:"screen",enum:[ {
    "Responsive (fraction of viewport height)":"screen"
  }, {
    "Fixed (world units)":"world"
  }],title:"Size Mode",description:"Responsive = title/subtitle sizes are a FRACTION of the viewport height (scales with the screen, mobile-friendly). Fixed = world units (like worldText)."
}),TextSatellite.attributes.add("titleSize", {
  type:"number",default:.06,min:.005,precision:4,title:"Title Size",description:"Responsive: fraction of viewport height (0.06 = 6%). Fixed: world units."
}),TextSatellite.attributes.add("subtitleSize", {
  type:"number",default:.032,min:.005,precision:4,title:"Subtitle Size",description:"Responsive: fraction of viewport height. Fixed: world units."
}),TextSatellite.attributes.add("maxWidthFraction", {
  type:"number",default:.86,min:.1,max:1,precision:3,title:"Max Width (fraction of viewport)",description:"Responsive mode only: the block shrinks to never exceed this fraction of the viewport WIDTH, so it never overflows on narrow/mobile screens. 1 = no clamp."
}),TextSatellite.attributes.add("supersample", {
  type:"number",default:1,min:.5,max:3,precision:2,title:"Crispness (× screen resolution)"
}),TextSatellite.attributes.add("supersampleMobile", {
  type:"number",default:1,min:.2,max:3,precision:2,title:"Mobile · Crispness (× CSS resolution)"
}),TextSatellite.attributes.add("subtitle", {
  type:"string",default:"",title:"Body (below the title; blank = none)"
}),TextSatellite.attributes.add("subtitleWeight", {
  type:"number",default:400,title:"Body Weight (400 / 600 / 700)"
}),TextSatellite.attributes.add("subtitleUppercase", {
  type:"boolean",default:!1,title:"Body · Uppercase",description:"Render the body text in UPPERCASE (the title is untouched)."
}),TextSatellite.attributes.add("subtitleLetterSpacing", {
  type:"number",default:0,title:"Body Letter Spacing (em)"
}),TextSatellite.attributes.add("subtitleLineHeight", {
  type:"number",default:1.5,title:"Body Line Height (× font size)"
}),TextSatellite.attributes.add("subtitleGap", {
  type:"number",default:.25,min:0,precision:3,title:"Body Gap (× title size)"
}),TextSatellite.attributes.add("bodyIcon", {
  type:"boolean",default:!1,title:"Body · Cross Icon",description:"Draw a thin plus/cross to the left of the body, its left edge aligned with the title. Inherits the Text Colour."
}),TextSatellite.attributes.add("bodyIconSize", {
  type:"number",default:.7,min:.1,max:3,precision:2,title:"Body · Icon Size (× body size)"
}),TextSatellite.attributes.add("bodyIconGap", {
  type:"number",default:.6,min:0,max:4,precision:2,title:"Body · Icon → Text Gap (× body size)"
}),TextSatellite.attributes.add("bodyWrapChars", {
  type:"number",default:0,min:0,max:200,precision:0,title:"Body Wrap (characters per line)",description:"Word-WRAPS the body to at most this many characters per line. 0 = off (only \\n breaks). Applies to the body only; the title never wraps. Try ~34–40 for a phone paragraph."
}),TextSatellite.attributes.add("cameraEntity", {
  type:"entity",title:"Camera Entity (with the bokeh)"
}),TextSatellite.attributes.add("trackTarget", {
  type:"entity",title:"Stick To (world entity, e.g. the video)",description:"If set, the text STICKS to this world entity (like sceneText sticks to the map): it scrolls away as the camera moves down, and the satellite's parallax never drags it. The text stays at the constant camera Distance (so the satellite still occludes it) and a constant on-screen size — it just follows the target's screen position. Leave empty to pin to a fixed Screen X/Y instead."
}),TextSatellite.attributes.add("screenX", {
  type:"number",default:.5,min:0,max:1,precision:3,title:"Screen X (0 = left, 0.5 = centre, 1 = right)",description:"No Stick-To target: absolute horizontal screen position. With a target: a horizontal OFFSET from it (0.5 = on the target, lower = left, higher = right)."
}),TextSatellite.attributes.add("screenY", {
  type:"number",default:.5,min:0,max:1,precision:3,title:"Screen Y (0 = top, 0.5 = middle, 1 = bottom)",description:"No Stick-To target: absolute vertical screen position. With a target: a vertical OFFSET from it (0.5 = on the target)."
}),TextSatellite.attributes.add("offsetX", {
  type:"number",default:0,precision:3,title:"Offset X (world units; + = right)"
}),TextSatellite.attributes.add("offsetY", {
  type:"number",default:0,precision:3,title:"Offset Y (world units; + = up)"
}),TextSatellite.attributes.add("mobileBreakpoint", {
  type:"number",default:768,min:0,title:"Mobile · Breakpoint (px)",description:"Viewport width at/below which every Mobile value below is used."
}),TextSatellite.attributes.add("titleSizeMobile", {
  type:"number",default:.06,min:.005,precision:4,title:"Mobile · Title Size",description:"Replaces Title Size (same units as the current Size Mode)."
}),TextSatellite.attributes.add("subtitleSizeMobile", {
  type:"number",default:.032,min:.005,precision:4,title:"Mobile · Body Size",description:"Replaces Subtitle Size (same units as the current Size Mode)."
}),TextSatellite.attributes.add("lineHeightMobile", {
  type:"number",default:1.2,title:"Mobile · Title Line Height (× font size)"
}),TextSatellite.attributes.add("subtitleLineHeightMobile", {
  type:"number",default:1.5,title:"Mobile · Body Line Height (× font size)"
}),TextSatellite.attributes.add("maxWidthFractionMobile", {
  type:"number",default:.86,min:.1,max:1,precision:3,title:"Mobile · Max Width (fraction of viewport)",description:"Responsive mode only: shrinks the whole block so it never exceeds this fraction of the viewport WIDTH (mobile version of Max Width). Scales the text down — it does NOT reflow it. 1 = no clamp."
}),TextSatellite.attributes.add("bodyWrapCharsMobile", {
  type:"number",default:0,min:0,max:200,precision:0,title:"Mobile · Body Wrap (characters per line)",description:"Replaces Body Wrap at/below the breakpoint. Word-wraps the body to this many characters per line. 0 = off. Try ~34 for a phone paragraph."
}),TextSatellite.attributes.add("screenXMobile", {
  type:"number",default:.5,min:0,max:1,precision:3,title:"Mobile · Screen X"
}),TextSatellite.attributes.add("screenYMobile", {
  type:"number",default:.5,min:0,max:1,precision:3,title:"Mobile · Screen Y"
}),TextSatellite.attributes.add("offsetXMobile", {
  type:"number",default:0,precision:3,title:"Mobile · Offset X (world units; + = right)"
}),TextSatellite.attributes.add("offsetYMobile", {
  type:"number",default:0,precision:3,title:"Mobile · Offset Y (world units; + = up)"
}),TextSatellite.attributes.add("distance", {
  type:"number",default:12,min:.1,title:"Distance from camera (set BEYOND the satellite so it occludes the text)"
}),TextSatellite.attributes.add("occlusionBias", {
  type:"number",default:.1,min:0,precision:3,title:"Occlusion Bias (world units; raise if the satellite edge flickers)"
}),TextSatellite.attributes.add("occlusionInvert", {
  type:"boolean",default:!1,title:"Invert Occlusion (tick if it hides in the open / shows through the satellite)"
}),TextSatellite.attributes.add("startProgress", {
  type:"number",default:0,min:0,max:1,precision:4,title:"Fade in by"
}),TextSatellite.attributes.add("endProgress", {
  type:"number",default:.1,min:0,max:1,precision:4,title:"Fade out after"
}),TextSatellite.attributes.add("fade", {
  type:"number",default:.015,min:1e-4,precision:4,title:'Fade length (progress units) — the "fade time", sharp↔blur happens across this'
}),TextSatellite.attributes.add("fadeBlur", {
  type:"number",default:8,min:0,max:40,title:"Fade Blur (max)",description:"Blur at the transparent end of the fade. The text animates sharp+opaque ↔ blurred+transparent across the Fade length above. 0 = plain opacity fade (no blur)."
}),TextSatellite.attributes.add("fadeInTime", {
  type:"number",default:1.2,min:0,max:6,precision:2,title:"Intro Fade-In Time (s)",description:"TIME-based fade-in (with the same blur) that plays once the CTA starts the experience — needed because scroll progress is pinned at 0 during the satellite fly-in, so the progress window can't ramp it. 0 = appear instantly. The fade-OUT is still driven by the scroll window above."
}),TextSatellite.attributes.add("hoverEnabled", {
  type:"boolean",default:!1,title:"Cursor Blur · Enable",description:"Blur + dissolve the text around the mouse (the textblur effect). Off = unchanged."
}),TextSatellite.attributes.add("hoverBlur", {
  type:"number",default:4,min:0,max:8,precision:2,title:"Cursor Blur · Strength",description:"Extra blur (mip levels) added at the cursor. 0 disables the hover blur."
}),TextSatellite.attributes.add("hoverRadius", {
  type:"number",default:.5,min:.05,max:2,precision:2,title:"Cursor Blur · Radius",description:"Reach of the cursor influence, in screen-height units (0.5 = the textblur default)."
}),TextSatellite.attributes.add("hoverEase", {
  type:"number",default:8,min:0,max:30,precision:1,title:"Cursor Blur · Ease (per second)",description:"How fast the blur spot chases the cursor. 0 = locked to it."
}),TextSatellite.attributes.add("hoverBlurStrength", {
  type:"number",default:3,min:.5,max:8,precision:2,title:"Cursor Blur · Dissolve Threshold",description:"Blur level past which the text dissolves under the cursor (textblur's Blur Strength)."
}),TextSatellite.attributes.add("hoverMinOpacity", {
  type:"number",default:0,min:0,max:1,precision:3,title:"Cursor Blur · Min Opacity",description:"Floor of the dissolve under the cursor. 0 = disappears completely, 1 = never dissolves (blur only)."
}),TextSatellite.attributes.add("hoverPadding", {
  type:"number",default:1,min:.25,max:3,precision:2,title:"Cursor Blur · Edge Padding (× title size)",description:"Transparent margin baked around the text so the hover blur fades out before the texture edge — too little and the smeared white text clips there, showing a frame around the quad. Raise if you still see an edge at high blur. Only used while Cursor Blur is enabled."
}),TextSatellite.attributes.add("hoverTrailTime", {
  type:"number",default:0,min:0,max:3,precision:2,title:"Cursor Blur · Trail Fade (s)",description:"A second, slower-chasing blur echo that lags behind the cursor and keeps fading where it used to be, instead of the blur snapping off the instant the cursor leaves. Value = roughly how many seconds the echo takes to catch up (bigger = longer lingering trail). 0 = off — reverts byte-for-byte to the original single-point blur."
}),TextSatellite.attributes.add("scrambleEnabled", {
  type:"boolean",default:!1,title:"Intro Scramble · Enable",description:"Decode/scramble each glyph in when the text appears (title + body). Off = plain fade-in."
}),TextSatellite.attributes.add("scrambleDuration", {
  type:"number",default:1.1,min:.1,max:6,precision:2,title:"Intro Scramble · Duration (s)",description:"How long the full decode takes. Glyphs resolve staggered left-to-right within this time."
}),TextSatellite.attributes.add("scrambleChars", {
  type:"string",default:"ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&/()=+*<>?",title:"Intro Scramble · Character set",description:"Pool of random glyphs shown before each character resolves."
}),TextSatellite.attributes.add("scrambleFadeSync", {
  type:"boolean",default:!0,title:"Intro Scramble · Fade in with decode",description:"Run the intro opacity fade-in over the Scramble Duration (instead of Intro Fade-In Time) so the title + body fade in exactly as they decode — starting and finishing together. Off = the fade uses Intro Fade-In Time independently."
}),TextSatellite.SCRAMBLE_CHARS="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&/()=+*<>?",TextSatellite.SCRAMBLE_REBAKE=.04,TextSatellite.MAX_TEX=4096,TextSatellite.FONT_STYLE_ID="general-sans-faces",TextSatellite.FONT_FAMILY='"General Sans", sans-serif',TextSatellite.BODY_FONT_STYLE_ID="jetbrains-mono-face",TextSatellite.BODY_FONT_FAMILY='"JetBrains Mono", monospace',TextSatellite.LAYER_NAME="WorldTextNoBlur",TextSatellite.VS=["attribute vec3 aPosition;","attribute vec2 aUv0;","uniform mat4 matrix_model;","uniform mat4 matrix_view;","uniform mat4 matrix_viewProjection;","varying vec2 vUv0;","varying float vViewDepth;","void main(void) {","    vUv0 = vec2(aUv0.x, 1.0 - aUv0.y);","    vec4 wp = matrix_model * vec4(aPosition, 1.0);","    vViewDepth = -(matrix_view * wp).z;","    gl_Position = matrix_viewProjection * wp;","}"].join("\n"),TextSatellite.prototype.initialize=function() {
  this._cam=this.cameraEntity||(this.entity.camera?this.entity:null),this._cam&&this._cam.camera?(this._device=this.app.graphicsDevice,this._cam.camera.requestSceneDepthMap(!0),this._ensureFontLink(),this._ensureBodyFontLink(),this._ensureLayer(),this._buildPlane(),this._camInv=new pc.Mat4,this._tmpV=new pc.Vec3,this._anchorInFront=!0,this._mouseTarget=new pc.Vec2(.5,.5),this._mouseSmooth=new pc.Vec2(.5,.5),this._mouseTrail=new pc.Vec2(.5,.5),this._onPointer=function(t) {
    var e=this._device.canvas.getBoundingClientRect();e.width<=0||e.height<=0||this._mouseTarget.set((t.clientX-e.left)/e.width,1-(t.clientY-e.top)/e.height)
  }
  .bind(this),window.addEventListener("pointermove",this._onPointer, {
    passive:!0
  }),this._started=!1,this._timeIn=0,this._scrambleActive=!1,this._scr=null,this._onStart=function() {
    this._started||(this._started=!0,this._startScramble())
  }
  .bind(this),window.addEventListener("experienceStart",this._onStart),this._onRestart=function() {
    this._started=!1,this._timeIn=0,this._cancelScramble()
  }
  .bind(this),EventBus.on("experience:restart",this._onRestart),this._p=0,this._handler=function(t) {
    this._p=t
  }
  .bind(this),EventBus.on("scroll:progress",this._handler),this.on("attr",this._onAttr,this),this.on("destroy",this._destroy,this),this._onResize=function() {
    this._cancelScramble(),this._renderTexture(),this._layout(),this._pushUniforms()
  }
  .bind(this),this._device.on("resizecanvas",this._onResize),this._renderWhenFontReady()):console.warn("[textSatellite] No Camera Entity set — cannot place the text.")
},TextSatellite.prototype._ensureFontLink=function() {
  if(!document.getElementById(TextSatellite.FONT_STYLE_ID)) {
    var t='@import url("/_ext/api.fontshare.com/v2/css__ca4fb458.css");',e="";
    try {
      var i=this.app&&this.app.assets,a=i?i.filter((function(t) {
        var e=t.file&&t.file.filename||"";return t.file&&/general[\s_-]?sans/i.test(t.name+" "+e)&&/\.(woff2?|ttf|otf)$/i.test(e||t.name)
      })):[],s=[];
      a.forEach((function(t) {
        var e=((t.file&&t.file.filename||t.name)+"").toLowerCase(),i=t.getFileUrl&&t.getFileUrl();if(i) {
          var a=/variable/.test(e)?"100 900":/extralight|ultralight/.test(e)?"200":/light/.test(e)?"300":/medium/.test(e)?"500":/semi/.test(e)?"600":/bold/.test(e)?"700":"400";s.push('@font-face{font-family:"General Sans";src:url("'+i+'");font-weight:'+a+";font-style:"+(/italic/.test(e)?"italic":"normal")+";font-display:swap;}")
        }
      })),e=s.length?s.join("\n"):t
    }
    catch(i) {
      e=t
    }
    var r=document.createElement("style");
    r.id=TextSatellite.FONT_STYLE_ID,r.textContent=e,document.head.appendChild(r)
  }
},TextSatellite.prototype._ensureBodyFontLink=function() {
  if(!document.getElementById(TextSatellite.BODY_FONT_STYLE_ID)) {
    var t=document.createElement("style");
    t.id=TextSatellite.BODY_FONT_STYLE_ID,t.textContent='@import url("/_ext/fonts.googleapis.com/css2__826bf396.css");',document.head.appendChild(t)
  }
},TextSatellite.prototype._ensureLayer=function() {
  var t=this.app.scene.layers,e=t.getLayerByName(TextSatellite.LAYER_NAME);
  e||(e=new pc.Layer( {
    name:TextSatellite.LAYER_NAME
  }),t.pushTransparent(e)),this._layer=e;
  var i=this._cam.camera;
  -1===i.layers.indexOf(e.id)&&(i.layers=i.layers.concat([e.id]))
},TextSatellite.prototype._fragSrc=function() {
  var t=pc.ShaderChunks.get(this._device,pc.SHADERLANGUAGE_GLSL).get("screenDepthPS");
  return/uniform\s+(?:\w+\s+)?vec4\s+uScreenSize\b/.test(t)||(t+="\nuniform vec4 uScreenSize;"),t+"\n"+["varying vec2 vUv0;","varying float vViewDepth;","uniform sampler2D uText;","uniform vec3 uColor;","uniform float uOpacity;","uniform float uBias;","uniform float uSign;","uniform vec2 uBlurUV;","uniform float uHoverEnabled;","uniform float uHoverBlur;","uniform float uHoverRadius;","uniform float uHoverBlurStrength;","uniform float uHoverMinOpacity;","uniform vec2 uMousePos;","uniform vec2 uMousePosTrail;","uniform vec2 uTexSize;","uniform float uMipLod;","","float texLod(vec2 uv) {","    vec2 t = uv * uTexSize;","    float rho = max(dot(dFdx(t), dFdx(t)), dot(dFdy(t), dFdy(t)));","    return max(0.5 * log2(max(rho, 1e-8)), 0.0);","}","float sampleAlpha(vec2 uv) {","    float lod = (uMipLod > 0.5) ? texLod(uv) : 0.0;","    if (uBlurUV.x <= 0.0 && uBlurUV.y <= 0.0) return texture2DLod(uText, uv, lod).a;","    float s = texture2DLod(uText, uv, lod).a;","    for (int i = 0; i < 8; i++) {","        float ang = (float(i) / 8.0) * 6.2831853;","        vec2 dir = vec2(cos(ang), sin(ang));","        s += texture2DLod(uText, uv + dir * uBlurUV, lod).a;","        s += texture2DLod(uText, uv + dir * uBlurUV * 0.5, lod).a;","    }","    return s / 17.0;","}","","vec4 cubic(float v) {","    vec4 n = vec4(1.0, 2.0, 3.0, 4.0) - v;","    vec4 s = n * n * n;","    float x = s.x;","    float y = s.y - 4.0 * s.x;","    float z = s.z - 4.0 * s.y + 6.0 * s.x;","    float w = 6.0 - x - y - z;","    return vec4(x, y, z, w);","}","float texBicubicLodA(vec2 uv, float lod) {","    vec2 texSize = max(vec2(1.0), floor(uTexSize / exp2(lod)));","    vec2 invTexSize = 1.0 / texSize;","    vec2 tc = uv * texSize - 0.5;","    vec2 fxy = fract(tc);","    tc -= fxy;","    vec4 xcubic = cubic(fxy.x);","    vec4 ycubic = cubic(fxy.y);","    vec4 c = tc.xxyy + vec2(-0.5, 1.5).xyxy;","    vec4 s = vec4(xcubic.xz + xcubic.yw, ycubic.xz + ycubic.yw);","    vec4 offset = c + vec4(xcubic.yw, ycubic.yw) / s;","    offset *= invTexSize.xxyy;","    float s0 = texture2DLod(uText, offset.xz, lod).a;","    float s1 = texture2DLod(uText, offset.yz, lod).a;","    float s2 = texture2DLod(uText, offset.xw, lod).a;","    float s3 = texture2DLod(uText, offset.yw, lod).a;","    float sx = s.x / (s.x + s.y);","    float sy = s.z / (s.z + s.w);","    return mix(mix(s3, s2, sx), mix(s1, s0, sx), sy);","}","float sampleAlphaLod(vec2 uv, float level) {","    float lo = floor(level);","    float base = mix(texBicubicLodA(uv, lo), texBicubicLodA(uv, lo + 1.0), level - lo);","    if (uBlurUV.x <= 0.0 && uBlurUV.y <= 0.0) return base;","    float s = base;","    for (int i = 0; i < 8; i++) {","        float ang = (float(i) / 8.0) * 6.2831853;","        vec2 dir = vec2(cos(ang), sin(ang));","        s += texture2DLod(uText, uv + dir * uBlurUV, level).a;","        s += texture2DLod(uText, uv + dir * uBlurUV * 0.5, level).a;","    }","    return s / 17.0;","}","","void main(void) {","    float a;","    if (uHoverEnabled > 0.5) {","        vec2 res = uScreenSize.xy;","        vec2 aspect = vec2(res.x / res.y, 1.0);","        vec2 frag = (gl_FragCoord.xy / res) * aspect;","        float dist = distance(frag, uMousePos * aspect);","        float hblur = (1.0 - smoothstep(0.0, uHoverRadius, dist)) * uHoverBlur;","        float distTrail = distance(frag, uMousePosTrail * aspect);","        float hblurTrail = (1.0 - smoothstep(0.0, uHoverRadius, distTrail)) * uHoverBlur;","        hblur = max(hblur, hblurTrail);","        if (hblur <= 0.001) {","            a = sampleAlpha(vUv0) * uOpacity;","        } else {","            vec2 t = vUv0 * uTexSize;","            float rho = max(dot(dFdx(t), dFdx(t)), dot(dFdy(t), dFdy(t)));","            float natLod = (uMipLod > 0.5) ? max(0.5 * log2(max(rho, 1e-8)), 0.0) : 0.0;","            a = sampleAlphaLod(vUv0, max(natLod + hblur, 0.0)) * uOpacity;","        }","        float fade = 1.0 - smoothstep(max(0.0, uHoverBlurStrength - 1.0), uHoverBlurStrength, hblur);","        a *= mix(uHoverMinOpacity, 1.0, fade);","    } else {","        a = sampleAlpha(vUv0) * uOpacity;","    }","    if (a < 0.003) discard;","    vec2 suv = gl_FragCoord.xy * uScreenSize.zw;","    float sceneD = getLinearScreenDepth(suv);","    float diff = (sceneD - vViewDepth) * uSign;","    if (diff < -uBias) discard;","    gl_FragColor = vec4(uColor, a);","}"].join("\n")
},TextSatellite.prototype._buildPlane=function() {
  var t=new pc.ShaderMaterial( {
    uniqueName:"TextSatelliteShader",attributes: {
      aPosition:pc.SEMANTIC_POSITION,aUv0:pc.SEMANTIC_TEXCOORD0
    },vertexGLSL:TextSatellite.VS,fragmentGLSL:this._fragSrc()
  });
  t.blendType=pc.BLEND_NORMAL,t.depthTest=!1,t.depthWrite=!1,t.cull=pc.CULLFACE_NONE,this._mat=t,this._pushUniforms(),t.update();
  var e=new pc.Entity("TextSatellite:"+this.entity.name);
  e.addComponent("render", {
    type:"plane",layers:[this._layer.id]
  }),e.render.material=t,e.render.castShadows=!1,e.enabled=!1,e.setLocalEulerAngles(-90,0,0),this._cam.addChild(e),this._plane=e
},TextSatellite.prototype._pushUniforms=function() {
  this._mat&&(this._mat.setParameter("uColor",[this.color.r,this.color.g,this.color.b]),this._mat.setParameter("uBias",this.occlusionBias),this._mat.setParameter("uSign",this.occlusionInvert?-1:1),this._mat.setParameter("uBlurUV",[0,0]),this._mat.setParameter("uHoverEnabled",this.hoverEnabled&&!this._noCursor()?1:0),this._mat.setParameter("uHoverBlur",this.hoverBlur),this._mat.setParameter("uHoverRadius",this.hoverRadius),this._mat.setParameter("uHoverBlurStrength",this.hoverBlurStrength),this._mat.setParameter("uHoverMinOpacity",this.hoverMinOpacity),this._mat.setParameter("uMipLod",this._isMobile()?1:0),this._mouseSmooth||this._mat.setParameter("uMousePos",[.5,.5]),this._mouseTrail||this._mat.setParameter("uMousePosTrail",[.5,.5]))
},TextSatellite.prototype._renderWhenFontReady=function() {
  var t=this,e=[this.fontWeight+" 200px "+TextSatellite.FONT_FAMILY,this.subtitleWeight+" 200px "+TextSatellite.BODY_FONT_FAMILY],draw=function() {
    t._renderTexture(),t._layout(),t._apply(t._p)
  };
  document.fonts&&document.fonts.load?Promise.all(e.map((function(t) {
    return document.fonts.load(t)
  }))).then(draw).catch(draw):draw()
},TextSatellite.prototype._visExtent=function() {
  var t=this._cam.camera,e=2*this.distance*Math.tan(t.fov*pc.math.DEG_TO_RAD*.5);
  return {
    vh:e,vw:e*(this._device.height>0?this._device.width/this._device.height:1)
  }
},TextSatellite.prototype._coarse=function() {
  return void 0===this._mqCoarse&&(this._mqCoarse=window.matchMedia?window.matchMedia("(pointer: coarse)"):null),!(!this._mqCoarse||!this._mqCoarse.matches)
},TextSatellite.prototype._isMobile=function() {
  return this._coarse()||window.innerWidth<=this.mobileBreakpoint
},TextSatellite.prototype._noCursor=function() {
  return this._isMobile()
},TextSatellite.prototype._titleWorld=function() {
  var t=this._isMobile()?this.titleSizeMobile:this.titleSize;
  return"world"===this.sizeMode?t:t*this._visExtent().vh
},TextSatellite.prototype._subWorld=function() {
  var t=this._isMobile()?this.subtitleSizeMobile:this.subtitleSize;
  return"world"===this.sizeMode?t:t*this._visExtent().vh
},TextSatellite.prototype._resolution=function() {
  var t=this._visExtent().vh>0?this._device.height/this._visExtent().vh:256,e=this._isMobile()?this.supersampleMobile:this.supersample;
  return Math.max(8,t*e)
},TextSatellite.prototype._wrapLines=function(t,e,i,a,s) {
  if(!(s>0))return e;
  t.font=i;
  for(var r,l=[],o=0;o<e.length;o++) {
    for(var n=e[o].split(" "),h="",u=0;u<n.length;u++) {
      var d=h?h+" "+n[u]:n[u];
      h&&(r=d,t.measureText(r).width+a*Math.max(0,r.length-1)>s)?(l.push(h),h=n[u]):h=d
    }
    l.push(h)
  }
  return l
},TextSatellite.prototype._renderTexture=function(t) {
  var e=this._resolution(),i=Math.max(4,Math.round(this._titleWorld()*e)),a=Math.max(4,Math.round(this._subWorld()*e)),s=this.fontWeight+" "+i+"px "+TextSatellite.FONT_FAMILY,r=this.subtitleWeight+" "+a+"px "+TextSatellite.BODY_FONT_FAMILY,l=this.letterSpacing*i,o=this.subtitleLetterSpacing*a,n=this._isMobile(),h=String(this.text).split("\\n").join("\n").split("\n"),u=this.subtitle?String(this.subtitle).split("\\n").join("\n").split("\n"):[];
  this.subtitleUppercase&&(u=u.map((function(t) {
    return t.toUpperCase()
  })));
  var d=document.createElement("canvas").getContext("2d"),widthOf=function(t,e,i) {
    return d.font=t,d.measureText(e).width+i*Math.max(0,e.length-1)
  },c=n?this.bodyWrapCharsMobile:this.bodyWrapChars;
  if(u.length&&c>0) {
    d.font=r;
    var p=c*d.measureText("0").width+Math.max(0,c-1)*o;
    u=this._wrapLines(d,u,r,o,p)
  }
  var m=t&&t.title?t.title:h,f=t&&t.sub?t.sub:u;
  t||(this._titleLinesFinal=h.slice(),this._subLinesFinal=u.slice());
  var b,x=Math.round(i*(this.hoverEnabled?Math.max(.25,this.hoverPadding):.25)),v=Math.round(i*(n?this.lineHeightMobile:this.lineHeight)),_=Math.round(a*(n?this.subtitleLineHeightMobile:this.subtitleLineHeight)),y=u.length?Math.round(i*this.subtitleGap):0,S=this.bodyIcon&&u.length>0,T=S?Math.max(2,Math.round(a*this.bodyIconSize)):0,g=S?Math.round(a*this.bodyIconGap):0,w=S?T+g:0,M=1;
  for(b=0;b<h.length;b++)M=Math.max(M,widthOf(s,h[b],l));
  for(b=0;b<u.length;b++)M=Math.max(M,w+widthOf(r,u[b],o));
  var L=Math.ceil(M)+2*x,E=2*x+_*u.length+y+v*h.length;
  this._worldW=L/e,this._worldH=E/e;
  var B=Math.min(1,TextSatellite.MAX_TEX/Math.max(L,E)),F=document.createElement("canvas");
  F.width=Math.max(2,Math.round(L*B)),F.height=Math.max(2,Math.round(E*B));
  var I=F.getContext("2d");
  I.scale(B,B),I.clearRect(0,0,L,E),I.textBaseline="middle",I.fillStyle="#ffffff";
  var z=x;
  for(I.font=s,b=0;b<h.length;b++)this._fillLine(I,null!=m[b]?m[b]:h[b],x,z+.5*v,l,"left"),z+=v;
  if(z+=y,S) {
    var A=.5*T,C=x+A,P=z+.5*_;
    I.save(),I.strokeStyle="#ffffff",I.lineWidth=Math.max(1,.06*T),I.beginPath(),I.moveTo(C,P-A),I.lineTo(C,P+A),I.moveTo(C-A,P),I.lineTo(C+A,P),I.stroke(),I.restore()
  }
  for(I.font=r,b=0;b<u.length;b++)this._fillLine(I,null!=f[b]?f[b]:u[b],x+w,z+.5*_,o,"left"),z+=_;
  this._tex&&this._tex.destroy();
  var R=!!this.hoverEnabled||this._isMobile(),D=new pc.Texture(this._device, {
    name:"textSatelliteTex",width:F.width,height:F.height,format:pc.PIXELFORMAT_RGBA8,mipmaps:R,addressU:pc.ADDRESS_CLAMP_TO_EDGE,addressV:pc.ADDRESS_CLAMP_TO_EDGE,minFilter:R?pc.FILTER_LINEAR_MIPMAP_LINEAR:pc.FILTER_LINEAR,magFilter:pc.FILTER_LINEAR
  });
  D.setSource(F),D.anisotropy=this._device.maxAnisotropy,this._tex=D,this._texW=F.width,this._texH=F.height,this._mat.setParameter("uText",D),this._mat.setParameter("uTexSize",[F.width,F.height]),this._texReady=!0
},TextSatellite.prototype._fillLine=function(t,e,i,a,s,r) {
  if(!s)return t.textAlign=r,void t.fillText(e,i,a);
  t.textAlign="left";
  for(var l=t.measureText(e).width+s*Math.max(0,e.length-1),o="right"===r?i-l:"center"===r?i-l/2:i,n=0;n<e.length;n++)t.fillText(e[n],o,a),o+=t.measureText(e[n]).width+s
},TextSatellite.prototype._startScramble=function() {
  if(this.scrambleEnabled&&this.scrambleDuration>0) {
    var t=this._titleLinesFinal,e=this._subLinesFinal;
    if(t) {
      var mkSched=function(t,e) {
        for(var i=[],a=0;a<t.length;a++) {
          for(var s=t[a],r=new Array(s.length),l=0;l<s.length;l++) {
            var o=s.length>1?l/s.length:0;
            r[l]=pc.math.clamp(e*(.55*o+.45*Math.random()),0,.999)
          }
          i.push(r)
        }
        return i
      };
      this._scr= {
        elapsed:0,sinceBake:1e9,title:mkSched(t,.85),sub:mkSched(e,1)
      },this._scrambleActive=!0,window.__sceneWarmup||EventBus.emit("audio:scramble"),this._scrambleStep(0)
    }
  }
},TextSatellite.prototype._cancelScramble=function() {
  this._scrambleActive&&(this._scrambleActive=!1,window.__sceneWarmup||EventBus.emit("audio:scrambleStop"),this._scr=null,this._texReady&&this._renderTexture())
},TextSatellite.prototype._scrambleStep=function(t) {
  var e=this._scr;
  if(e) {
    e.elapsed+=t||0;
    var i=e.elapsed/Math.max(this.scrambleDuration,.001);
    if(i>=1)this._cancelScramble();
    else if(e.sinceBake+=t||0,!(e.sinceBake<TextSatellite.SCRAMBLE_REBAKE)) {
      e.sinceBake=0;
      var a=this.scrambleChars||TextSatellite.SCRAMBLE_CHARS,scr=function(t,e) {
        for(var s=[],r=0;r<t.length;r++) {
          for(var l=t[r],o=e[r]||[],n="",h=0;h<l.length;h++) {
            var u=l[h];
            " "===u||i>=o[h]?n+=u:n+=a.charAt(Math.random()*a.length|0)
          }
          s.push(n)
        }
        return s
      };
      this._renderTexture( {
        title:scr(this._titleLinesFinal,e.title),sub:scr(this._subLinesFinal,e.sub)
      })
    }
  }
  else this._scrambleActive=!1
},TextSatellite.prototype._layout=function() {
  if(this._plane&&this._worldW) {
    var t=this._worldW,e=this._worldH,i=this._isMobile()?this.maxWidthFractionMobile:this.maxWidthFraction;
    if("world"!==this.sizeMode&&i>0) {
      var a=i*this._visExtent().vw;
      if(t>a) {
        var s=a/t;
        t*=s,e*=s
      }
    }
    this._plane.setLocalScale(t,1,e)
  }
},TextSatellite.prototype._place=function() {
  if(this._plane&&this._cam.camera) {
    var t=this._cam.camera,e=this.distance,i=e*Math.tan(t.fov*pc.math.DEG_TO_RAD*.5),a=i*(this._device.height>0?this._device.width/this._device.height:1),s=window.innerWidth<=this.mobileBreakpoint,r=s?this.screenXMobile:this.screenX,l=s?this.screenYMobile:this.screenY,o=2*(r-.5)*a+(s?this.offsetXMobile:this.offsetX),n=2*(.5-l)*i+(s?this.offsetYMobile:this.offsetY);
    if(this._anchorInFront=!0,this.trackTarget) {
      this._camInv.copy(this._cam.getWorldTransform()).invert();
      var h=this._camInv.transformPoint(this.trackTarget.getPosition(),this._tmpV);
      if(h.z>=-.001)return void(this._anchorInFront=!1);
      var u=e/-h.z;
      this._plane.setLocalPosition(h.x*u+o,h.y*u+n,-e)
    }
    else this._plane.setLocalPosition(o,n,-e)
  }
},TextSatellite.prototype.postUpdate=function(t) {
  this._place(),this._scrambleActive&&this._scrambleStep(t),this._apply(this._p,t)
},TextSatellite.prototype._apply=function(t,e) {
  if(this._mat&&this._plane) {
    var i=this.scrambleEnabled&&this.scrambleFadeSync&&this.scrambleDuration>0?this.scrambleDuration:this.fadeInTime;
    this._started&&this._timeIn<1&&(this._timeIn=Math.min(1,this._timeIn+(e||0)/Math.max(i,.001)));
    var a,s=this._timeIn*this._timeIn*(3-2*this._timeIn),r=this.fade;
    a=t<this.startProgress-r||t>this.endProgress+r?0:t<this.startProgress?(t-(this.startProgress-r))/r:t<=this.endProgress?1:1-(t-this.endProgress)/r;
    var l=(a=pc.math.clamp(a,0,1))*s,o=l>.001&&this._texReady&&this._started&&this._anchorInFront,n=!!window.__sceneWarmup&&this._texReady;
    if(n&&(o=!0),this._plane.enabled!==o&&(this._plane.enabled=o),o) {
      n&&(l=0),this._mat.setParameter("uOpacity",l);
      var h=(1-l)*this.fadeBlur;
      if(this._mat.setParameter("uBlurUV",[h/(this._texW||1024),h/(this._texH||256)]),this.hoverEnabled&&this._mouseSmooth) {
        var u=this.hoverEase>0?Math.min(1,(e||0)*this.hoverEase):1;
        if(this._mouseSmooth.lerp(this._mouseSmooth,this._mouseTarget,u),this._mat.setParameter("uMousePos",[this._mouseSmooth.x,this._mouseSmooth.y]),this.hoverTrailTime>0) {
          var d=Math.min(1,(e||0)/this.hoverTrailTime);
          this._mouseTrail.lerp(this._mouseTrail,this._mouseTarget,d)
        }
        else this._mouseTrail.copy(this._mouseSmooth);
        this._mat.setParameter("uMousePosTrail",[this._mouseTrail.x,this._mouseTrail.y])
      }
    }
  }
},TextSatellite.prototype._onAttr=function(t) {
  "text"!==t&&"fontWeight"!==t&&"letterSpacing"!==t&&"lineHeight"!==t&&"lineHeightMobile"!==t&&"titleSize"!==t&&"titleSizeMobile"!==t&&"subtitle"!==t&&"subtitleSize"!==t&&"subtitleSizeMobile"!==t&&"subtitleWeight"!==t&&"subtitleGap"!==t&&"subtitleLetterSpacing"!==t&&"subtitleLineHeight"!==t&&"subtitleLineHeightMobile"!==t&&"subtitleUppercase"!==t&&"bodyIcon"!==t&&"bodyIconSize"!==t&&"bodyIconGap"!==t&&"hoverPadding"!==t&&"bodyWrapChars"!==t&&"bodyWrapCharsMobile"!==t&&"distance"!==t&&"supersample"!==t&&"supersampleMobile"!==t&&"sizeMode"!==t&&"hoverEnabled"!==t||this._renderTexture(),this._pushUniforms(),this._layout(),this._place()
},TextSatellite.prototype._destroy=function() {
  this._handler&&EventBus.off("scroll:progress",this._handler),this._onPointer&&window.removeEventListener("pointermove",this._onPointer),this._onStart&&window.removeEventListener("experienceStart",this._onStart),this._onRestart&&EventBus.off("experience:restart",this._onRestart),this._onResize&&this._device&&this._device.off("resizecanvas",this._onResize),this._cam&&this._cam.camera&&this._cam.camera.requestSceneDepthMap&&this._cam.camera.requestSceneDepthMap(!1),this._plane&&this._plane.destroy(),this._tex&&this._tex.destroy(),this._plane=null,this._tex=null
};
