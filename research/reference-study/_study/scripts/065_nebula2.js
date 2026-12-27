var Nebula2=pc.createScript("nebula2");

Nebula2.attributes.add("zoom", {
  type:"number",default:.2,min:.02,max:1,precision:3,title:"Zoom",description:"How far into the field you look. Lower = closer/larger lights. Matches nebula.js semantics (default 0.2)."
}),Nebula2.attributes.add("colorPhase", {
  type:"vec3",default:[1,2,3],title:"Colour Phase",description:"Per-channel hue offsets fed into cos() — shifts the colours of the lights AND tints the base haze (the accumulation is seeded with this). These are phases, not 0–1 colours."
}),Nebula2.attributes.add("brightness", {
  type:"number",default:1,min:0,max:3,title:"Brightness",description:"Overall brightness multiplier of the whole effect (field + sun)."
}),Nebula2.attributes.add("tint", {
  type:"rgb",default:[1,1,1],title:"Tint (global cast)",description:"Multiplies the whole field — the reliable way to give the nebula an overall colour (e.g. amber/gold). Colour Phase only sets the palette of individual glints; because ~17 octaves average out, it can NOT bias the overall tone, so use this for the global cast. White (1,1,1) = no tint. Amber/gold ≈ (1.0, 0.72, 0.38)."
}),Nebula2.attributes.add("tintStrength", {
  type:"number",default:1,min:0,max:1,precision:3,title:"Tint Strength",description:"How strongly the Tint is applied. 0 = ignore Tint (neutral); 1 = full tint. Lets bright cores keep some of their own colour at lower values."
}),Nebula2.attributes.add("haze", {
  type:"number",default:.15,min:0,max:1,precision:3,title:"Base Haze",description:"Flat base fog level (the accumulator seed). 0 = pitch-black background between lights; 1 = the milky uniform haze of the original. Keep low for a dark nebula where the only background colour comes from the ember patches."
}),Nebula2.attributes.add("ember", {
  type:"number",default:1,min:0,max:3,precision:3,title:"Ember Patches",description:"Strength of the wide, dim fog patches around each light — the faded residue of lights tinting the darkness in warm/cool gradients (the non-uniform background colours). 0 = none."
}),Nebula2.attributes.add("swirl", {
  type:"number",default:1,min:0,max:3,precision:3,title:"Smoke Patches",description:"Localized background smoke: a slow drifting mask picks random regions of the screen, and only inside them a domain-warped haze curls smoothly like moving smoke. Independent of the lights, tinted by the Colour Phase palette. 0 = none."
}),Nebula2.attributes.add("lightAmount", {
  type:"number",default:.5,min:0,max:3,precision:3,title:"Light Amount",description:"How much of the field can ignite lights (the resonance amplitude against the gate ramp — it directly shrinks or grows the area where lights are allowed to appear). 0 = no lights at all, only haze; higher = lights over more of the screen."
}),Nebula2.attributes.add("opacity", {
  type:"number",default:1,min:0,max:1,title:"Opacity",description:"Overall opacity multiplier (on top of the scroll gate)."
}),Nebula2.attributes.add("additive", {
  type:"boolean",default:!1,title:"Additive (glow over content)",description:"On: the effect ADDS over whatever is behind (dark gaps contribute nothing) — best as a glow above a scene. Off: normal blend, an opaque background."
}),Nebula2.attributes.add("flipY", {
  type:"boolean",default:!1,title:"Flip Vertical",description:"Flip the V axis (mostly just reverses drift direction)."
}),Nebula2.attributes.add("roundedCorners", {
  type:"boolean",default:!1,title:"Rounded Corners",description:"Clip the plane into a rounded-rectangle card. Uses an SDF in the shader — perfect at any resolution, scales with the card."
}),Nebula2.attributes.add("cornerRadius", {
  type:"number",default:.12,min:0,max:.5,precision:3,title:"Corner Radius",description:"Corner radius as a fraction of the card's SHORTER side (0 = square, 0.5 = pill/stadium). Proportional, so one value works on mobile and desktop."
}),Nebula2.attributes.add("speed", {
  type:"number",default:1,min:0,max:4,title:"Speed",description:"Animation speed of the drifting/morphing lights. 0 = frozen field (the sun still morphs on its own speeds)."
}),Nebula2.attributes.add("sunIntensity", {
  type:"number",default:1.5,min:0,max:5,title:"Sun Intensity",description:"Brightness of the sun on top of the global Brightness. 0 = no sun at all (pure nebula field)."
}),Nebula2.attributes.add("sunSize", {
  type:"number",default:.12,min:.01,max:1,precision:3,title:"Sun Size",description:"Radius of the sun body in screen units (independent of Zoom)."
}),Nebula2.attributes.add("sunColor", {
  type:"rgb",default:[1,.62,.26],title:"Sun Colour",description:"Base colour of the sun body, core and halo."
}),Nebula2.attributes.add("sunCoreSize", {
  type:"number",default:.045,min:.005,max:.5,precision:3,title:"Sun Core Size",description:"Radius of the ultra-bright inner core (the white-hot centre). Smaller = tighter, hotter point."
}),Nebula2.attributes.add("sunEdge", {
  type:"number",default:.08,min:.005,max:.4,precision:3,title:"Sun Edge Softness",description:"Width of the fuzzy boundary of the sun body. Larger = softer, more flame-like rim."
}),Nebula2.attributes.add("sunMorphAmount", {
  type:"number",default:.5,min:0,max:2,precision:3,title:"Sun Organic Amount",description:"How far the noise field deforms the sun. 0 = a plain disc. Higher = a shapeless organic glow with no readable circle — the whole sun (core, body, halo) follows the warped field, same idea as the Organic Fade-In front."
}),Nebula2.attributes.add("sunNoiseScale", {
  type:"number",default:3,min:.5,max:12,precision:2,title:"Sun Noise Scale",description:"Scale of the noise field that deforms the sun (same idea as Reveal Noise Scale). Lower = broad sweeping deformation; higher = finer, busier boundary."
}),Nebula2.attributes.add("sunMorphSpeed", {
  type:"number",default:.5,min:0,max:4,precision:2,title:"Sun Morph Speed",description:"How fast the outer shape re-forms. 0 = frozen (but the shape is still irregular). Size and brightness never change — only the outline."
}),Nebula2.attributes.add("octaves", {
  type:"number",default:18,min:2,max:18,precision:0,title:"Octaves (desktop)",description:"Number of light layers accumulated. More = denser field of small lights, heavier."
}),Nebula2.attributes.add("mobileOctaves", {
  type:"number",default:11,min:2,max:18,precision:0,title:"Octaves (mobile)",description:"Octave count used on phones (auto) or when Mobile Quality is forced on. Fewer = cheaper; drops some of the smallest lights."
}),Nebula2.attributes.add("mobileQuality", {
  type:"boolean",default:!1,title:"Force Mobile Quality",description:"Force the reduced octave count on every device (for testing the mobile look on desktop). Phones use it automatically regardless."
}),Nebula2.attributes.add("debug", {
  type:"boolean",default:!1,title:"Debug (console)",description:"Log lifecycle + visibility to the console (render component, mesh count, shader built, mobile detection, EventBus, scroll-gate alpha)."
}),Nebula2.attributes.add("gateOnScroll", {
  type:"boolean",default:!0,title:"Gate On Scroll",description:"Off = always fully visible (ignores the progress window below)."
}),Nebula2.attributes.add("progressStart", {
  type:"number",default:.54,min:0,max:1,precision:4,title:"Progress START",description:"Scroll progress at which the effect begins to appear."
}),Nebula2.attributes.add("progressEnd", {
  type:"number",default:.58,min:0,max:1,precision:4,title:"Progress END",description:"Scroll progress at which the effect is fully gone again. Set to 1 to keep it for the rest of the scroll."
}),Nebula2.attributes.add("fadeInWidth", {
  type:"number",default:.02,min:1e-4,max:.5,precision:4,title:"Fade-IN width (progress)",description:"How much of the window is spent fading/dissolving IN at START (the organic reveal). Independent of the fade-out."
}),Nebula2.attributes.add("fadeOutWidth", {
  type:"number",default:.01,min:1e-4,max:.5,precision:4,title:"Fade-OUT width (progress)",description:"How much of the window is spent fading OUT at END. Independent of the fade-in."
}),Nebula2.attributes.add("organicFadeIn", {
  type:"boolean",default:!0,title:"Organic Fade-In",description:"Reveal through a noise-warped front (grows in) instead of a flat opacity ramp. Off = uniform fade-in."
}),Nebula2.attributes.add("revealFromCenter", {
  type:"boolean",default:!0,title:"Reveal From Centre",description:"On: the reveal blooms OUT from the centre. Off: it closes IN from the edges."
}),Nebula2.attributes.add("revealNoiseScale", {
  type:"number",default:3,min:.5,max:12,title:"Reveal Noise Scale",description:"Higher = finer, busier speckle along the revealing front."
}),Nebula2.attributes.add("revealOrganic", {
  type:"number",default:.45,min:0,max:1,title:"Reveal Organic Amount",description:"0 = clean circular front. Higher = more warped / uneven reveal."
}),Nebula2.attributes.add("revealEdge", {
  type:"number",default:.12,min:.01,max:.5,title:"Reveal Edge Softness",description:"Width of the fading boundary between hidden and revealed."
}),Nebula2.VS=["attribute vec3 aPosition;","attribute vec2 aUv0;","uniform mat4 matrix_model;","uniform mat4 matrix_viewProjection;","varying vec2 vUv0;","void main(void) {","    vUv0 = aUv0;","    gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0);","}"].join("\n"),Nebula2.FS=["precision highp float;","varying vec2 vUv0;","uniform float uAspect;","uniform float uAlpha;","uniform float uOpacity;","uniform float uFlipY;","uniform float uAdditive;","uniform float uTime;","uniform float uSpeed;","uniform float uZoom;","uniform float uBrightness;","uniform vec3  uTint;","uniform float uTintStrength;","uniform float uMaxOctave;","uniform vec3  uColorPhase;","uniform float uHaze;","uniform float uEmber;","uniform float uSwirl;","uniform float uLights;","uniform float uSunSize;","uniform vec3  uSunColor;","uniform float uSunIntensity;","uniform float uSunCoreSize;","uniform float uSunEdge;","uniform float uSunMorphAmount;","uniform float uSunNoiseScale;","uniform float uSunMorphSpeed;","uniform float uReveal;","uniform float uRevealActive;","uniform float uRevealNoiseScale;","uniform float uRevealOrganic;","uniform float uRevealEdge;","uniform float uRevealFromCenter;","uniform float uRoundActive;","uniform float uCornerRadius;","float hash1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }","float vnoise(vec2 p){","    vec2 i = floor(p), f = fract(p);","    float a = hash1(i), b = hash1(i + vec2(1.0, 0.0));","    float c = hash1(i + vec2(0.0, 1.0)), d = hash1(i + vec2(1.0, 1.0));","    vec2 u = f * f * (3.0 - 2.0 * f);","    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);","}","float fbm(vec2 p){ float v = 0.0, amp = 0.5; for (int i = 0; i < 4; i++){ v += amp * vnoise(p); p = p * 2.02 + 7.1; amp *= 0.5; } return v; }","void main(void) {","    vec2 uv = vUv0;","    if (uFlipY > 0.5) uv.y = 1.0 - uv.y;","    vec2 scr = vec2((uv.x * 2.0 - 1.0) * uAspect, uv.y * 2.0 - 1.0);","    float t = uTime * uSpeed;","    vec3 col = uColorPhase * uHaze;","    vec2 q = scr * uZoom;","    float ext = uZoom;","    for (float i = 1.0; i < 19.0; i += 1.0) {","        if (i > uMaxOctave) break;","        float ti = t + 1.7 * i;","        float h1 = fract(i * 0.618034);","        float h2 = fract(i * 0.381966);","        float h3 = fract(i * 0.276393);","        float an = 2.39996 + 0.013 * t;","        float ca = cos(an), sa = sin(an);","        q = mat2(ca, -sa, sa, ca) * (q * 1.15);","        ext *= 1.15;","        q += 0.005 * min(dot(q, q), 2.0) * sin(37.0 * q.yx + 23.0 * q - ti);","        float lum = 0.01 * dot(col, col);","        q += 0.004 * vec2(cos(lum + ti), sin(lum - ti));","        vec2 qo = q + (vec2(h1, h2) - 0.5) * 2.4 * ext;","        float r2 = dot(qo, qo);","        float sh = (h3 - 0.5) * 2.6;","        vec2 v = qo + sh * vec2(-qo.y, qo.x) * r2;","        float fj = 0.7 + 0.7 * h1;","        float sp = 0.45 + 0.55 * h2;","        vec2 wave = cos(fj * vec2(dot(v, vec2( 8.0,  2.0)), dot(v, vec2(-3.0,  9.0))) + ti)","                  + cos(fj * vec2(dot(v, vec2( 2.0, -7.0)), dot(v, vec2( 6.0,  4.0))) - sp * ti);","        vec2 rampA = vec2(1.2 + 2.4 * h1, 1.4 * (h2 - 0.5));","        vec2 rampB = vec2(1.4 * (h3 - 0.5), 1.2 + 2.4 * h2);","        vec2 g = uLights * sin(0.6 * ti + 5.0 * v) - vec2(dot(v, rampA), dot(v, rampB));","        float gg = dot(g, g);","        float damp = 1.0 + 1.2 * i * gg;","        vec3 lc = 1.0 + cos(uColorPhase + 1.9 * i);","        col += lc / (length(wave) * damp + 0.015);","        col += lc * (0.55 * uEmber) / (1.0 + 0.35 * gg);","    }","    if (uSwirl > 0.001) {","        float st = t * 0.12;","        vec2 sp = scr * 1.3;","        vec2 sw = vec2(fbm(sp * 0.8 + vec2(st * 0.40, st * 0.17)),","                       fbm(sp * 0.8 + vec2(4.6, 7.9) - vec2(st * 0.23, st * 0.36)));","        float smoke = fbm(sp * 1.7 + (sw - 0.5) * 2.6 + vec2(st * 0.2, -st * 0.15));","        float pmask = 0.3 + 0.7 * smoothstep(0.38, 0.75, fbm(sp * 0.5 + vec2(-st * 0.3, st * 0.22) + 13.7));","        vec3 smokeTint = 1.0 + cos(uColorPhase + smoke * 1.2);","        col += smokeTint * (smoke * smoke * pmask * uSwirl * 1.8);","    }","    if (uSunIntensity > 0.001) {","        float rad = length(scr);","        float sn1 = fbm(scr * uSunNoiseScale       + vec2(0.31, -0.23) * (uTime * uSunMorphSpeed));","        float sn2 = fbm(scr * uSunNoiseScale * 2.3 + vec2(-0.17, 0.27) * (uTime * uSunMorphSpeed) + 4.7);","        float dfm = (sn1 - 0.5) * 1.4 + (sn2 - 0.5) * 0.6;","        float shape = clamp(1.0 + dfm * 2.0 * uSunMorphAmount, 0.3, 3.0);","        float sfield = rad * shape;","        float core = exp(-(sfield * sfield) / (uSunCoreSize * uSunCoreSize + 1e-5));","        float body = smoothstep(uSunSize + uSunEdge, uSunSize - uSunEdge, sfield);","        float halo = exp(-sfield / (uSunSize * 1.8 + 1e-5)) * 0.5;","        col += uSunColor * ((core * 3.5 + body * 2.5 + halo * 2.0) * uSunIntensity);","    }","    vec3 outc = 2.0 * col / (col + 12.0);","    outc -= dot(scr, scr) * 0.02;","    outc = max(outc, 0.0);","    outc *= mix(vec3(1.0), uTint, uTintStrength);","    outc *= uBrightness;","    float rmask = 1.0;","    if (uRevealActive > 0.5) {","        float rd    = distance(vUv0, vec2(0.5)) * 1.41421356;","        float rn    = fbm(vUv0 * uRevealNoiseScale);","        float field = rd + (rn - 0.5) * 2.0 * uRevealOrganic;","        float lo = -uRevealEdge - uRevealOrganic;","        float hi =  1.0 + uRevealEdge + uRevealOrganic;","        if (uRevealFromCenter > 0.5) {","            float front = mix(lo, hi, uReveal);","            rmask = smoothstep(front + uRevealEdge, front - uRevealEdge, field);","        } else {","            float front = mix(hi, lo, uReveal);","            rmask = smoothstep(front - uRevealEdge, front + uRevealEdge, field);","        }","    }","    float cmask = 1.0;","    if (uRoundActive > 0.5) {","        vec2 hp   = vec2((vUv0.x * 2.0 - 1.0) * uAspect, vUv0.y * 2.0 - 1.0);","        vec2 hext = vec2(uAspect, 1.0);","        float r   = uCornerRadius * min(hext.x, hext.y);","        vec2 d    = abs(hp) - hext + r;","        float sdf = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;","        float aa  = fwidth(sdf) + 1e-5;","        cmask     = 1.0 - smoothstep(-aa, aa, sdf);","    }","    float gate = uAlpha * uOpacity * rmask * cmask;","    if (uAdditive > 0.5) {","        gl_FragColor = vec4(outc * gate, 1.0);","    } else {","        gl_FragColor = vec4(outc, gate);","    }","}"].join("\n"),Nebula2.prototype._log=function() {
  if(this.debug) {
    var e=Array.prototype.slice.call(arguments);
    e.unshift("[nebula2:"+(this.entity?this.entity.name:"?")+"]"),console.log.apply(console,e)
  }
},Nebula2.prototype.initialize=function() {
  var e=this.entity?this.entity.name:"?";
  this.entity.render?0!==this.entity.render.meshInstances.length?(this._log("initialize starting · render OK · meshInstances:",this.entity.render.meshInstances.length,"· entity.enabled:",this.entity.enabled,"· script.enabled:",this.enabled),this._time=0,this._alpha=0,this._reveal=-1,this._lastProgress=0,this._destroyed=!1,this._isMobile=this._detectMobile(),Nebula2._uid=(Nebula2._uid||0)+1,this.material=new pc.ShaderMaterial( {
    uniqueName:"Nebula2Shader_"+Nebula2._uid,attributes: {
      aPosition:pc.SEMANTIC_POSITION,aUv0:pc.SEMANTIC_TEXCOORD0
    },vertexGLSL:Nebula2.VS,fragmentGLSL:Nebula2.FS
  }),this.material.depthWrite=!1,this.material.cull=pc.CULLFACE_NONE,this._applyBlend(),this._pushStaticParams(),this._updateAspect(),this.material.setParameter("uTime",0),this._onProgress(0),this._applied=!1,this._origMaterials=null,this._log("shader built · mobile:",this._isMobile,"· octaves:",this.mobileQuality||this._isMobile?this.mobileOctaves:this.octaves,"· material swap deferred to first frame"),this.on("attr",(function(e) {
    "gateOnScroll"===e||"progressStart"===e||"progressEnd"===e||"fadeInWidth"===e||"fadeOutWidth"===e?this._onProgress(this._lastProgress):"organicFadeIn"===e?(this._pushStaticParams(),this._onProgress(this._lastProgress)):"additive"===e?(this._applyBlend(),this._pushStaticParams()):this._pushStaticParams()
  }),this),this.on("destroy",this._cleanup,this),"undefined"!=typeof EventBus&&EventBus&&EventBus.on?(this._progressHandler=this._onProgress.bind(this),EventBus.on("scroll:progress",this._progressHandler),this._log("subscribed to scroll:progress")):console.warn("[nebula2:"+e+'] EventBus unavailable at init — the scroll gate cannot update. With "Gate On Scroll" ON the effect stays INVISIBLE. Turn Gate On Scroll OFF (or widen the window) to verify the shader.'),this.gateOnScroll&&0===this._weight(this._lastProgress)&&this._log("NOTE: starts INVISIBLE — gate window ["+this.progressStart+", "+this.progressEnd+"], current progress "+this._lastProgress+". Turn Gate On Scroll OFF, or set START 0 / END 1 to test now.")):console.warn("[nebula2:"+e+"] Render component has 0 mesh instances — nothing to apply the shader to."):console.warn("[nebula2:"+e+"] No RENDER component on this entity — nothing to draw on. Add a Render component (a plane) and attach the script to THAT entity.")
},Nebula2.prototype._detectMobile=function() {
  if(pc.platform&&"boolean"==typeof pc.platform.mobile)return pc.platform.mobile;
  var e="undefined"!=typeof navigator&&navigator.userAgent?navigator.userAgent:"";
  return/Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(e)
},Nebula2.prototype._applyBlend=function() {
  this.material&&(this.material.blendType=this.additive?pc.BLEND_ADDITIVE:pc.BLEND_NORMAL,this.material.update())
},Nebula2.prototype._fadeInW=function() {
  return Math.max(1e-4,this.fadeInWidth)
},Nebula2.prototype._fadeOutW=function() {
  return Math.max(1e-4,this.fadeOutWidth)
},Nebula2.prototype._weight=function(e) {
  if(!this.gateOnScroll)return 1;
  var t=this.progressStart,a=this.progressEnd;
  if(e<=t||e>=a)return 0;
  var i=Math.max(0,Math.min(1,Math.min((e-t)/this._fadeInW(),(a-e)/this._fadeOutW())));
  return i*i*(3-2*i)
},Nebula2.prototype._onProgress=function(e) {
  if(this._lastProgress=e,this.material) {
    var t,a;
    if(this.gateOnScroll) {
      var i=this.progressStart,o=this.progressEnd;
      if(e<=i||e>=o)t=0,a=0;
      else if(this.organicFadeIn) {
        var r=Math.min(1,(o-e)/this._fadeOutW());
        t=r*r*(3-2*r);
        var s=Math.min(1,(e-i)/this._fadeInW());
        a=s*s*(3-2*s)
      }
      else t=this._weight(e),a=1
    }
    else t=1,a=1;
    t!==this._alpha&&(this._alpha=t,this.material.setParameter("uAlpha",t),this._log("progress",e.toFixed(3),"→ alpha",t.toFixed(3),0===t?"(invisible)":"")),a!==this._reveal&&(this._reveal=a,this.material.setParameter("uReveal",a))
  }
},Nebula2.prototype.update=function(e) {
  this.material&&(this._applied||this._applyMaterial(),this._time+=e,this.material.setParameter("uTime",this._time),this._updateAspect())
},Nebula2.prototype._applyMaterial=function() {
  if(!this._applied&&this.material&&this.entity.render) {
    var e=this.entity.render.meshInstances;
    if(e&&0!==e.length) {
      this._origMaterials=[];
      for(var t=0;t<e.length;t++)this._origMaterials.push(e[t].material),e[t].material=this.material;
      this._applied=!0,this._log("material applied to",e.length,"mesh instance(s) on first frame")
    }
  }
},Nebula2.prototype._pushStaticParams=function() {
  if(this.material) {
    var e=this.material;
    e.setParameter("uOpacity",this.opacity),e.setParameter("uFlipY",this.flipY?1:0),e.setParameter("uAdditive",this.additive?1:0),e.setParameter("uSpeed",this.speed),e.setParameter("uZoom",this.zoom),e.setParameter("uBrightness",this.brightness),e.setParameter("uTint",[this.tint.r,this.tint.g,this.tint.b]),e.setParameter("uTintStrength",this.tintStrength),e.setParameter("uColorPhase",[this.colorPhase.x,this.colorPhase.y,this.colorPhase.z]),e.setParameter("uHaze",this.haze),e.setParameter("uEmber",this.ember),e.setParameter("uSwirl",this.swirl),e.setParameter("uLights",this.lightAmount),e.setParameter("uSunSize",this.sunSize),e.setParameter("uSunColor",[this.sunColor.r,this.sunColor.g,this.sunColor.b]),e.setParameter("uSunIntensity",this.sunIntensity),e.setParameter("uSunCoreSize",this.sunCoreSize),e.setParameter("uSunEdge",this.sunEdge),e.setParameter("uSunMorphAmount",this.sunMorphAmount),e.setParameter("uSunNoiseScale",this.sunNoiseScale),e.setParameter("uSunMorphSpeed",this.sunMorphSpeed);
    var t=this.mobileQuality||this._isMobile;
    e.setParameter("uMaxOctave",t?this.mobileOctaves:this.octaves),e.setParameter("uRevealActive",this.organicFadeIn?1:0),e.setParameter("uRevealNoiseScale",this.revealNoiseScale),e.setParameter("uRevealOrganic",this.revealOrganic),e.setParameter("uRevealEdge",this.revealEdge),e.setParameter("uRevealFromCenter",this.revealFromCenter?1:0),e.setParameter("uRoundActive",this.roundedCorners?1:0),e.setParameter("uCornerRadius",this.cornerRadius)
  }
},Nebula2.prototype._updateAspect=function() {
  if(this.material) {
    var e=this.entity.getLocalScale(),t=0!==e.z?e.x/e.z:1;
    this.material.setParameter("uAspect",t)
  }
},Nebula2.prototype._cleanup=function() {
  if(!this._destroyed) {
    if(this._destroyed=!0,this._progressHandler&&(EventBus.off("scroll:progress",this._progressHandler),this._progressHandler=null),this._origMaterials&&this.entity&&this.entity.render)for(var e=this.entity.render.meshInstances,t=0;t<e.length&&t<this._origMaterials.length;t++)e[t].material=this._origMaterials[t];
    this._origMaterials=null,this.material&&(this.material.destroy(),this.material=null)
  }
},Nebula2.prototype.destroy=function() {
  this._cleanup()
};
