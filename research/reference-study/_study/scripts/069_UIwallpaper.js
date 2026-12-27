var UIWallpaper=pc.createScript("UIwallpaper");

UIWallpaper.attributes.add("backgroundColor", {
  type:"rgb",default:[0,0,0],title:"Background Colour"
}),UIWallpaper.attributes.add("lightColor", {
  type:"rgb",default:[1,.62,.26],title:"Light Colour A",description:"Colour of the first (lower) ribbon and the wash. Amber/gold ≈ (1.0, 0.62, 0.26)."
}),UIWallpaper.attributes.add("lightColor2", {
  type:"rgb",default:[1,.78,.42],title:"Light Colour B",description:"Colour of the second ribbon. A lighter gold reads nicely against A."
}),UIWallpaper.attributes.add("brightness", {
  type:"number",default:1,min:0,max:3,title:"Brightness",description:"Overall brightness multiplier (before exposure)."
}),UIWallpaper.attributes.add("exposure", {
  type:"number",default:1.4,min:.2,max:4,precision:2,title:"Exposure",description:"Filmic exposure. Higher = the cores/crossing saturate toward white sooner."
}),UIWallpaper.attributes.add("ribbonCount", {
  type:"number",default:4,min:2,max:6,precision:0,title:"Ribbon Count",description:"How many light sheets are layered. 4–5 reads as rich fabric; 2 = the old minimal look."
}),UIWallpaper.attributes.add("baseY", {
  type:"number",default:-.35,min:-1,max:1,precision:3,title:"Vertical Position",description:"Where the ribbons sit. −1 = bottom, 0 = centre, 1 = top. The reference sits low (≈ −0.35)."
}),UIWallpaper.attributes.add("separation", {
  type:"number",default:.14,min:0,max:1,precision:3,title:"Ribbon Spread",description:"Vertical spread of the ribbon stack. Each ribbon drifts inside this band, so they periodically merge and separate."
}),UIWallpaper.attributes.add("arcAmplitude", {
  type:"number",default:.18,min:0,max:1,precision:3,title:"Arc Amplitude",description:"How far the ribbons rise and fall as they sweep across."
}),UIWallpaper.attributes.add("arcFrequency", {
  type:"number",default:1.6,min:.2,max:6,precision:2,title:"Arc Frequency",description:"How many bends across the width. ~1.5 gives a single elegant sweep; higher = wavier."
}),UIWallpaper.attributes.add("arcCurve", {
  type:"number",default:.25,min:0,max:1.5,precision:3,title:"Arc Bend",description:"Pulls the ends down (a parabola) so the lines read as arcs peaking toward the centre. 0 = straight sine."
}),UIWallpaper.attributes.add("coreWidth", {
  type:"number",default:.006,min:.001,max:.05,precision:4,title:"Line Width",description:"Half-width of the bright core line. Small = a fine filament."
}),UIWallpaper.attributes.add("sharpness", {
  type:"number",default:1.3,min:.5,max:4,precision:2,title:"Line Sharpness",description:"Higher = crisper, more concentrated core."
}),UIWallpaper.attributes.add("glowWidth", {
  type:"number",default:.15,min:.02,max:.6,precision:3,title:"Glow Width",description:"Radius of the soft glow around each ribbon."
}),UIWallpaper.attributes.add("horizontalFalloff", {
  type:"number",default:1.2,min:0,max:4,precision:2,title:"Horizontal Falloff",description:"How quickly the ribbons dim toward the left/right edges. 0 = full width, higher = tighter to centre."
}),UIWallpaper.attributes.add("washStrength", {
  type:"number",default:.35,min:0,max:1.5,precision:3,title:"Surface Wash",description:'Dim amber light bleeding onto the "surface" below the arcs. 0 = none.'
}),UIWallpaper.attributes.add("bloom", {
  type:"number",default:2.2,min:0,max:10,precision:2,title:"Convergence Bloom",description:"Warm-white glow wherever several light sheets overlap (all pairs, not just two)."
}),UIWallpaper.attributes.add("warpAmount", {
  type:"number",default:.1,min:0,max:.5,precision:3,title:"Organic Warp",description:"How far drifting noise bends each ribbon away from a clean sine. 0 = geometric curves; higher = silk-like undulation."
}),UIWallpaper.attributes.add("warpScale", {
  type:"number",default:1.6,min:.3,max:6,precision:2,title:"Warp Scale",description:"Frequency of the organic undulation. Lower = broad slow waves; higher = busier ripples."
}),UIWallpaper.attributes.add("energyFlow", {
  type:"number",default:.65,min:0,max:1,precision:2,title:"Energy Variation",description:"How much the brightness varies ALONG each ribbon (travelling hotspots). 0 = uniform line; 1 = strong pooling of light."
}),UIWallpaper.attributes.add("warmth", {
  type:"number",default:.55,min:0,max:1,precision:2,title:"Warmth",description:"Pulls the exposure white point toward candle-light so the hottest cores saturate to warm gold instead of electric white."
}),UIWallpaper.attributes.add("speed", {
  type:"number",default:1,min:0,max:4,precision:2,title:"Speed",description:"Pace of the drift/breathe. 0 = frozen. Keep low for a calm wallpaper."
}),UIWallpaper.attributes.add("opacity", {
  type:"number",default:1,min:0,max:1,title:"Opacity"
}),UIWallpaper.attributes.add("additive", {
  type:"boolean",default:!1,title:"Additive",description:"On: ADD over whatever is behind (glow over content). Off: an opaque background (the usual choice for a wallpaper)."
}),UIWallpaper.attributes.add("flipY", {
  type:"boolean",default:!1,title:"Flip Vertical"
}),UIWallpaper.attributes.add("gateOnScroll", {
  type:"boolean",default:!1,title:"Gate On Scroll",description:"Off = always visible. On = fade in/out across the progress window below (e.g. only during SceneUI)."
}),UIWallpaper.attributes.add("progressStart", {
  type:"number",default:.57,min:0,max:1,precision:4,title:"Progress START"
}),UIWallpaper.attributes.add("progressEnd", {
  type:"number",default:.72,min:0,max:1,precision:4,title:"Progress END"
}),UIWallpaper.attributes.add("fadeWidth", {
  type:"number",default:.03,min:1e-4,max:.5,precision:4,title:"Fade width (progress)",description:"How much of the window is spent fading in at START and out at END."
}),UIWallpaper.attributes.add("debug", {
  type:"boolean",default:!1,title:"Debug (console)"
}),UIWallpaper.VS=["attribute vec3 aPosition;","attribute vec2 aUv0;","uniform mat4 matrix_model;","uniform mat4 matrix_viewProjection;","varying vec2 vUv0;","void main(void) {","    vUv0 = aUv0;","    gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0);","}"].join("\n"),UIWallpaper.FS=["precision highp float;","varying vec2 vUv0;","uniform float uTime;","uniform float uSpeed;","uniform float uAlpha;","uniform float uOpacity;","uniform float uFlipY;","uniform float uAdditive;","uniform vec3  uBg;","uniform vec3  uLightColor;","uniform vec3  uLightColor2;","uniform float uBrightness;","uniform float uExposure;","uniform float uCount;","uniform float uBaseY;","uniform float uSeparation;","uniform float uArcAmp;","uniform float uArcFreq;","uniform float uArcCurve;","uniform float uCoreWidth;","uniform float uSharpness;","uniform float uGlowWidth;","uniform float uFalloff;","uniform float uWashStrength;","uniform float uBloom;","uniform float uWarp;","uniform float uWarpScale;","uniform float uEnergy;","uniform float uWarmth;","float hash1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }","float vnoise(vec2 p){","    vec2 i = floor(p), f = fract(p);","    float a = hash1(i), b = hash1(i + vec2(1.0, 0.0));","    float c = hash1(i + vec2(0.0, 1.0)), d = hash1(i + vec2(1.0, 1.0));","    vec2 u = f * f * (3.0 - 2.0 * f);","    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);","}","float fbm(vec2 p){ float v = 0.0, amp = 0.5; for (int i = 0; i < 4; i++){ v += amp * vnoise(p); p = p * 2.02 + 7.1; amp *= 0.5; } return v; }","void main(void) {","    vec2 uv = vUv0;","    if (uFlipY > 0.5) uv.y = 1.0 - uv.y;","    vec2 c = uv * 2.0 - 1.0;","    c.x += c.y * 0.002;","    float t = uTime * uSpeed;","    float xShift = 0.18 * sin(t * 0.13) + 0.08 * sin(t * 0.071 + 1.7);","    float dx = c.x - xShift;","    float envX = exp(-dx * dx * uFalloff);","    float arc = uArcCurve * c.x * c.x;","    vec3  col  = uBg;","    float iSum = 0.0;","    float iSq  = 0.0;","    for (int i = 0; i < 6; i++) {","        if (float(i) >= uCount) break;","        float fi = float(i);","        float h1 = fract((fi + 1.0) * 0.618034);","        float h2 = fract((fi + 1.0) * 0.381966);","        float h3 = fract((fi + 1.0) * 0.276393);","        float dir = (h2 > 0.5) ? 1.0 : -1.0;","        float drift = (h1 - 0.5) * 2.0 * uSeparation","                    * (0.55 + 0.45 * sin(t * (0.09 + 0.06 * h2) + h3 * 6.2832));","        float amp = uArcAmp * (0.7 + 0.6 * h2) * (1.0 + 0.10 * sin(t * 0.21 + fi));","        float ph  = h3 * 6.2832 + dir * t * (0.12 + 0.10 * h1);","        float yc  = uBaseY + drift","                  + amp * sin(c.x * uArcFreq * (0.8 + 0.5 * h1) + ph)","                  - arc * (0.6 + 0.5 * h2);","        yc += (fbm(vec2(c.x * uWarpScale + fi * 7.3, t * 0.06 + fi * 3.1)) - 0.5) * uWarp;","        float d  = c.y - yc;","        float ad = abs(d);","        float en = vnoise(vec2(c.x * (1.6 + h1) - dir * t * (0.22 + 0.18 * h2), fi * 11.7));","        float energy = mix(1.0, en * en * 1.6 + 0.15, uEnergy);","        float w = uCoreWidth * (0.55 + 0.9 * vnoise(vec2(c.x * 2.8 + fi * 5.0, t * 0.10)));","        float core  = pow(w / (ad + w), uSharpness) * energy;","        float halo  = exp(-ad / max(uGlowWidth * 0.30, 1e-3)) * 0.35;","        float sheet = exp(-ad / max(uGlowWidth, 1e-3)) * (0.30 + 0.25 * energy);","        float I = (core + halo + sheet) * envX;","        vec3 lc = mix(uLightColor, uLightColor2, h2);","        col += lc * I;","        iSum += I; iSq += I * I;","    }","    float xI = max(iSum * iSum - iSq, 0.0) * 0.5;","    col += mix(uLightColor, uLightColor2, 0.5) * xI * uBloom;","    col += vec3(1.0, 0.92, 0.78) * xI * xI * uBloom * 0.35;","    float wash = smoothstep(uBaseY + 0.2, -1.2, c.y) * envX;","    col += uLightColor * wash * uWashStrength * (0.85 + 0.15 * sin(t * 0.17));","    col *= uBrightness * (0.93 + 0.07 * sin(t * 0.19));","    vec3 wp = mix(vec3(1.0), vec3(1.0, 0.87, 0.70), uWarmth);","    col = wp * (vec3(1.0) - exp(-col * uExposure));","    float gate = uAlpha * uOpacity;","    if (uAdditive > 0.5) {","        gl_FragColor = vec4(col * gate, 1.0);","    } else {","        gl_FragColor = vec4(col, gate);","    }","}"].join("\n"),UIWallpaper.prototype._log=function() {
  if(this.debug) {
    var e=Array.prototype.slice.call(arguments);
    e.unshift("[UIwallpaper:"+(this.entity?this.entity.name:"?")+"]"),console.log.apply(console,e)
  }
},UIWallpaper.prototype.initialize=function() {
  var e=this.entity?this.entity.name:"?";
  this.entity.render&&0!==this.entity.render.meshInstances.length?(this._time=0,this._alpha=this.gateOnScroll?0:1,this._lastProgress=0,this._destroyed=!1,UIWallpaper._uid=(UIWallpaper._uid||0)+1,this.material=new pc.ShaderMaterial( {
    uniqueName:"UIWallpaperShader_"+UIWallpaper._uid,attributes: {
      aPosition:pc.SEMANTIC_POSITION,aUv0:pc.SEMANTIC_TEXCOORD0
    },vertexGLSL:UIWallpaper.VS,fragmentGLSL:UIWallpaper.FS
  }),this.material.depthWrite=!1,this.material.cull=pc.CULLFACE_NONE,this._applyBlend(),this._pushParams(),this.material.setParameter("uTime",0),this.material.setParameter("uAlpha",this._alpha),this._applied=!1,this._origMaterials=null,this.on("attr",(function(e) {
    "additive"===e?this._applyBlend():"gateOnScroll"===e||"progressStart"===e||"progressEnd"===e||"fadeWidth"===e?this._onProgress(this._lastProgress):this._pushParams()
  }),this),this.on("destroy",this._cleanup,this),"undefined"!=typeof EventBus&&EventBus&&EventBus.on&&(this._progressHandler=this._onProgress.bind(this),EventBus.on("scroll:progress",this._progressHandler)),this._log("built · gateOnScroll:",this.gateOnScroll,"· material swap deferred to first frame")):console.warn("[UIwallpaper:"+e+"] No Render component with meshes — attach to a PLANE entity.")
},UIWallpaper.prototype._applyBlend=function() {
  this.material&&(this.material.blendType=this.additive?pc.BLEND_ADDITIVE:pc.BLEND_NORMAL,this.material.update())
},UIWallpaper.prototype.update=function(e) {
  this.material&&(this._applied||this._applyMaterial(),this._time+=e,this.material.setParameter("uTime",this._time))
},UIWallpaper.prototype._applyMaterial=function() {
  if(!this._applied&&this.entity.render) {
    var e=this.entity.render.meshInstances;
    if(e&&0!==e.length) {
      if(pc.PlaneGeometry&&pc.Mesh&&pc.Mesh.fromGeometry)try {
        for(var t=pc.Mesh.fromGeometry(this.app.graphicsDevice,new pc.PlaneGeometry( {
          widthSegments:1,lengthSegments:1
        })),a=0;a<e.length;a++)e[a].mesh=t;
        this._log("mesh rebuilt as single quad (centre-seam fix)")
      }
      catch(e) {
        this._log("quad rebuild skipped:",e)
      }
      this._origMaterials=[];
      for(var i=0;i<e.length;i++)this._origMaterials.push(e[i].material),e[i].material=this.material;
      this._applied=!0,this._log("material applied to",e.length,"mesh instance(s)")
    }
  }
},UIWallpaper.prototype._onProgress=function(e) {
  if(this._lastProgress=e,this.material) {
    var t;
    if(this.gateOnScroll) {
      var a=this.progressStart,i=this.progressEnd,r=Math.max(1e-4,this.fadeWidth);
      t=e<=a||e>=i?0:(t=Math.max(0,Math.min(1,Math.min((e-a)/r,(i-e)/r))))*t*(3-2*t)
    }
    else t=1;
    t!==this._alpha&&(this._alpha=t,this.material.setParameter("uAlpha",t))
  }
},UIWallpaper.prototype._pushParams=function() {
  if(this.material) {
    var e=this.material;
    e.setParameter("uOpacity",this.opacity),e.setParameter("uFlipY",this.flipY?1:0),e.setParameter("uAdditive",this.additive?1:0),e.setParameter("uSpeed",this.speed),e.setParameter("uBg",[this.backgroundColor.r,this.backgroundColor.g,this.backgroundColor.b]),e.setParameter("uLightColor",[this.lightColor.r,this.lightColor.g,this.lightColor.b]),e.setParameter("uLightColor2",[this.lightColor2.r,this.lightColor2.g,this.lightColor2.b]),e.setParameter("uBrightness",this.brightness),e.setParameter("uExposure",this.exposure),e.setParameter("uCount",Math.max(2,Math.round(this.ribbonCount))),e.setParameter("uBaseY",this.baseY),e.setParameter("uSeparation",this.separation),e.setParameter("uArcAmp",this.arcAmplitude),e.setParameter("uArcFreq",this.arcFrequency),e.setParameter("uArcCurve",this.arcCurve),e.setParameter("uCoreWidth",this.coreWidth),e.setParameter("uSharpness",this.sharpness),e.setParameter("uGlowWidth",this.glowWidth),e.setParameter("uFalloff",this.horizontalFalloff),e.setParameter("uWashStrength",this.washStrength),e.setParameter("uBloom",this.bloom),e.setParameter("uWarp",this.warpAmount),e.setParameter("uWarpScale",this.warpScale),e.setParameter("uEnergy",this.energyFlow),e.setParameter("uWarmth",this.warmth)
  }
},UIWallpaper.prototype._cleanup=function() {
  if(!this._destroyed) {
    if(this._destroyed=!0,this._progressHandler&&(EventBus.off("scroll:progress",this._progressHandler),this._progressHandler=null),this._origMaterials&&this.entity&&this.entity.render)for(var e=this.entity.render.meshInstances,t=0;t<e.length&&t<this._origMaterials.length;t++)e[t].material=this._origMaterials[t];
    this._origMaterials=null,this.material&&(this.material.destroy(),this.material=null)
  }
},UIWallpaper.prototype.destroy=function() {
  this._cleanup()
};
