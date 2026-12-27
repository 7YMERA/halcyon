var Nebula=pc.createScript("nebula");

Nebula.attributes.add("zoom", {
  type:"number",default:.2,min:.02,max:1,precision:3,title:"Zoom",description:"How far into the field you look. Source zooms to the middle fifth (0.2), where the effect is most interesting. Lower = closer/larger lights."
}),Nebula.attributes.add("colorPhase", {
  type:"vec3",default:[1,2,3],title:"Colour Phase",description:"Per-channel hue offsets fed into cos() — shifts the colours of the lights. These are phases, not 0–1 colours (source: 1, 2, 3)."
}),Nebula.attributes.add("brightness", {
  type:"number",default:1,min:0,max:3,title:"Brightness",description:"Overall brightness multiplier of the lights."
}),Nebula.attributes.add("opacity", {
  type:"number",default:1,min:0,max:1,title:"Opacity",description:"Overall opacity multiplier (on top of the scroll gate)."
}),Nebula.attributes.add("additive", {
  type:"boolean",default:!1,title:"Additive (glow over content)",description:"On: the lights ADD over whatever is behind (dark gaps contribute nothing) — best as a glow above a scene. Off: normal blend, an opaque background."
}),Nebula.attributes.add("flipY", {
  type:"boolean",default:!1,title:"Flip Vertical",description:"Flip the V axis (the field is roughly centred, so this mostly just reverses drift direction)."
}),Nebula.attributes.add("speed", {
  type:"number",default:1,min:0,max:4,title:"Speed",description:"Animation speed of the drifting/morphing lights. 0 = frozen."
}),Nebula.attributes.add("octaves", {
  type:"number",default:18,min:2,max:18,precision:0,title:"Octaves (desktop)",description:"Number of light layers accumulated. More = denser field of small lights, heavier. Source: 18."
}),Nebula.attributes.add("mobileOctaves", {
  type:"number",default:11,min:2,max:18,precision:0,title:"Octaves (mobile)",description:"Octave count used on phones (auto) or when Mobile Quality is forced on. Fewer = cheaper; drops some of the smallest lights."
}),Nebula.attributes.add("mobileQuality", {
  type:"boolean",default:!1,title:"Force Mobile Quality",description:"Force the reduced octave count on every device (for testing the mobile look on desktop). Phones use it automatically regardless. NOTE: the main mobile cost is fill-rate — keep the plane no larger than needed, or render at half-res."
}),Nebula.attributes.add("debug", {
  type:"boolean",default:!1,title:"Debug (console)",description:"Log lifecycle + visibility to the console to diagnose why it may not show: render component found, mesh count, shader built, mobile detection, EventBus subscription, and the scroll-gate alpha each time it changes. Turn on, open the console, reload."
}),Nebula.attributes.add("gateOnScroll", {
  type:"boolean",default:!0,title:"Gate On Scroll",description:"Off = always fully visible (ignores the progress window below)."
}),Nebula.attributes.add("progressStart", {
  type:"number",default:.54,min:0,max:1,precision:4,title:"Progress START",description:"Scroll progress at which the effect begins to appear."
}),Nebula.attributes.add("progressEnd", {
  type:"number",default:.58,min:0,max:1,precision:4,title:"Progress END",description:"Scroll progress at which the effect is fully gone again. Set to 1 to keep it for the rest of the scroll."
}),Nebula.attributes.add("progressFade", {
  type:"number",default:.01,min:0,max:.5,precision:4,title:"Edge fade (progress)",description:"How much of the window is spent fading in at START and out at END."
}),Nebula.attributes.add("organicFadeIn", {
  type:"boolean",default:!0,title:"Organic Fade-In",description:"Reveal the nebula through a noise-warped front (grows in) instead of a flat opacity ramp. Off = the original uniform fade-in."
}),Nebula.attributes.add("revealFromCenter", {
  type:"boolean",default:!0,title:"Reveal From Centre",description:"On: the reveal grows OUT from the centre (a core that blooms outward). Off: it closes IN from the edges toward the centre."
}),Nebula.attributes.add("revealNoiseScale", {
  type:"number",default:3,min:.5,max:12,title:"Reveal Noise Scale",description:"Higher = finer, busier speckle along the revealing front."
}),Nebula.attributes.add("revealOrganic", {
  type:"number",default:.45,min:0,max:1,title:"Reveal Organic Amount",description:"0 = clean circular front. Higher = more warped / uneven reveal."
}),Nebula.attributes.add("revealEdge", {
  type:"number",default:.12,min:.01,max:.5,title:"Reveal Edge Softness",description:"Width of the fading boundary between hidden and revealed."
}),Nebula.VS=["attribute vec3 aPosition;","attribute vec2 aUv0;","uniform mat4 matrix_model;","uniform mat4 matrix_viewProjection;","varying vec2 vUv0;","void main(void) {","    vUv0 = aUv0;","    gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0);","}"].join("\n"),Nebula.FS=["precision highp float;","varying vec2 vUv0;","uniform float uAspect;","uniform float uAlpha;","uniform float uOpacity;","uniform float uFlipY;","uniform float uAdditive;","uniform float uTime;","uniform float uSpeed;","uniform float uZoom;","uniform float uBrightness;","uniform float uMaxOctave;","uniform vec3  uColorPhase;","uniform float uReveal;","uniform float uRevealActive;","uniform float uRevealNoiseScale;","uniform float uRevealOrganic;","uniform float uRevealEdge;","uniform float uRevealFromCenter;","float tnh(float x){ x = clamp(x, -10.0, 10.0); float e = exp(2.0 * x); return (e - 1.0) / (e + 1.0); }","vec2 tnh(vec2 v){ return vec2(tnh(v.x), tnh(v.y)); }","float rhash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }","float rnoise(vec2 p){","    vec2 i = floor(p), f = fract(p);","    float a = rhash(i), b = rhash(i + vec2(1.0, 0.0));","    float c = rhash(i + vec2(0.0, 1.0)), d = rhash(i + vec2(1.0, 1.0));","    vec2 u = f * f * (3.0 - 2.0 * f);","    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);","}","float rfbm(vec2 p){ float v = 0.0, amp = 0.5; for (int i = 0; i < 5; i++){ v += amp * rnoise(p); p *= 2.0; amp *= 0.5; } return v; }","void main(void) {","    vec2 uv = vUv0;","    if (uFlipY > 0.5) uv.y = 1.0 - uv.y;","    uv = vec2((uv.x * 2.0 - 1.0) * uAspect, uv.y * 2.0 - 1.0);","    uv *= uZoom;","    vec4 baseLightColour = vec4(uColorPhase, 0.0);","    vec4 col = baseLightColour;","    float fractalScale = 0.5;","    float t = uTime * uSpeed;","    for (float i = 1.; ++i < 19.; ) {","        if (i > uMaxOctave) break;","        fractalScale += 0.03;","        t += 1.0;","        vec2 b = 7.0 * uv * pow(fractalScale, i);","        vec2 w = cos(t - b);","        w -= 5.0 * uv;","        uv *= mat2(cos(i + 0.02 * t - vec4(0.0, 11.0, 33.0, 0.0)));","        vec2 first = vec2(40.0 * dot(uv, uv));","        first *= cos(1e2 * uv.yx + t);","        first = tnh(first);","        float second = cos(4.0 / exp(dot(col, col) / 1e2) + t);","        vec2 third = fractalScale * uv;","        uv += first / 200.0 + second / 300.0 + 0.2 * third;","        vec4 light = (1.0 + cos(baseLightColour + t));","        vec2 falloff = 1.5 * uv / (0.5 - dot(uv, uv));","        falloff -= 9.0 * uv.yx;","        falloff += t;","        falloff = sin(falloff);","        falloff *= 1.0 + i * dot(w, w);","        light /= length(falloff);","        col += light;","    }","    col = 25.6 / (min(col, 13.0) + 164.0 / col) - dot(uv, uv) / 250.0;","    vec3 outc = max(col.rgb, 0.0) * uBrightness;","    float rmask = 1.0;","    if (uRevealActive > 0.5) {","        float rd    = distance(vUv0, vec2(0.5)) * 1.41421356;","        float rn    = rfbm(vUv0 * uRevealNoiseScale);","        float field = rd + (rn - 0.5) * 2.0 * uRevealOrganic;","        float lo = -uRevealEdge - uRevealOrganic;","        float hi =  1.0 + uRevealEdge + uRevealOrganic;","        if (uRevealFromCenter > 0.5) {","            float front = mix(lo, hi, uReveal);","            rmask = smoothstep(front + uRevealEdge, front - uRevealEdge, field);","        } else {","            float front = mix(hi, lo, uReveal);","            rmask = smoothstep(front - uRevealEdge, front + uRevealEdge, field);","        }","    }","    float g = uAlpha * uOpacity * rmask;","    if (uAdditive > 0.5) {","        gl_FragColor = vec4(outc * g, 1.0);","    } else {","        gl_FragColor = vec4(outc, g);","    }","}"].join("\n"),Nebula.prototype._log=function() {
  if(this.debug) {
    var e=Array.prototype.slice.call(arguments);
    e.unshift("[nebula:"+(this.entity?this.entity.name:"?")+"]"),console.log.apply(console,e)
  }
},Nebula.prototype.initialize=function() {
  var e=this.entity?this.entity.name:"?";
  if(this.entity.render)if(0!==this.entity.render.meshInstances.length) {
    this._log("initialize starting · render OK · meshInstances:",this.entity.render.meshInstances.length,"· entity.enabled:",this.entity.enabled,"· script.enabled:",this.enabled),this._time=0,this._alpha=0,this._reveal=-1,this._lastProgress=0,this._destroyed=!1,this._isMobile=this._detectMobile(),Nebula._uid=(Nebula._uid||0)+1,this.material=new pc.ShaderMaterial( {
      uniqueName:"NebulaShader_"+Nebula._uid,attributes: {
        aPosition:pc.SEMANTIC_POSITION,aUv0:pc.SEMANTIC_TEXCOORD0
      },vertexGLSL:Nebula.VS,fragmentGLSL:Nebula.FS
    }),this.material.depthWrite=!1,this.material.cull=pc.CULLFACE_NONE,this._applyBlend(),this._pushStaticParams(),this._updateAspect(),this.material.setParameter("uTime",0),this._onProgress(0),this._applied=!1,this._origMaterials=null,this._log("shader built · mobile:",this._isMobile,"· octaves:",this.mobileQuality||this._isMobile?this.mobileOctaves:this.octaves,"· material swap deferred to first frame"),this.on("attr",(function(e) {
      "gateOnScroll"===e||"progressStart"===e||"progressEnd"===e||"progressFade"===e?this._onProgress(this._lastProgress):"organicFadeIn"===e?(this._pushStaticParams(),this._onProgress(this._lastProgress)):"additive"===e?(this._applyBlend(),this._pushStaticParams()):this._pushStaticParams()
    }),this),this.on("destroy",this._cleanup,this),"undefined"!=typeof EventBus&&EventBus&&EventBus.on?(this._progressHandler=this._onProgress.bind(this),EventBus.on("scroll:progress",this._progressHandler),this._log("subscribed to scroll:progress")):console.warn("[nebula:"+e+'] EventBus unavailable at init — the scroll gate cannot update. With "Gate On Scroll" ON the effect stays INVISIBLE (alpha 0). Turn Gate On Scroll OFF (or widen the progress window) to verify the shader itself works.'),this.gateOnScroll&&0===this._weight(this._lastProgress)&&this._log("NOTE: starts INVISIBLE — gate window ["+this.progressStart+", "+this.progressEnd+"], current progress "+this._lastProgress+". It will appear only when scroll progress enters that window. To test now: turn Gate On Scroll OFF, or set START 0 / END 1.");
    var t=this.entity.getLocalScale();
    this._log("init done · alpha =",this._alpha,0===this._alpha?"→ INVISIBLE":"→ visible","· additive:",this.additive,"· plane scale:",t.x.toFixed(2),t.y.toFixed(2),t.z.toFixed(2))
  }
  else console.warn("[nebula:"+e+"] Render component has 0 mesh instances (asset not loaded yet, or an empty render?) — nothing to apply the shader to.");
  else console.warn("[nebula:"+e+"] No RENDER component on this entity — nothing to draw on. Add a Render component (a plane) and attach the script to THAT entity.")
},Nebula.prototype._detectMobile=function() {
  if(pc.platform&&"boolean"==typeof pc.platform.mobile)return pc.platform.mobile;
  var e="undefined"!=typeof navigator&&navigator.userAgent?navigator.userAgent:"";
  return/Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(e)
},Nebula.prototype._applyBlend=function() {
  this.material&&(this.material.blendType=this.additive?pc.BLEND_ADDITIVE:pc.BLEND_NORMAL,this.material.update())
},Nebula.prototype._weight=function(e) {
  if(!this.gateOnScroll)return 1;
  var t=this.progressStart,a=this.progressEnd;
  if(e<=t||e>=a)return 0;
  var i=Math.max(1e-4,this.progressFade),r=Math.max(0,Math.min(1,Math.min((e-t)/i,(a-e)/i)));
  return r*r*(3-2*r)
},Nebula.prototype._onProgress=function(e) {
  if(this._lastProgress=e,this.material) {
    var t,a;
    if(this.gateOnScroll) {
      var i=this.progressStart,r=this.progressEnd,o=Math.max(1e-4,this.progressFade);
      if(e<=i||e>=r)t=0,a=0;
      else if(this.organicFadeIn) {
        var s=Math.min(1,(r-e)/o);
        t=s*s*(3-2*s);
        var l=Math.min(1,(e-i)/o);
        a=l*l*(3-2*l)
      }
      else t=this._weight(e),a=1
    }
    else t=1,a=1;
    t!==this._alpha&&(this._alpha=t,this.material.setParameter("uAlpha",t),this._log("progress",e.toFixed(3),"→ alpha",t.toFixed(3),0===t?"(invisible)":"")),a!==this._reveal&&(this._reveal=a,this.material.setParameter("uReveal",a))
  }
},Nebula.prototype.update=function(e) {
  this.material&&(this._applied||this._applyMaterial(),this._time+=e,this.material.setParameter("uTime",this._time),this._updateAspect())
},Nebula.prototype._applyMaterial=function() {
  if(!this._applied&&this.material&&this.entity.render) {
    var e=this.entity.render.meshInstances;
    if(e&&0!==e.length) {
      this._origMaterials=[];
      for(var t=0;t<e.length;t++)this._origMaterials.push(e[t].material),e[t].material=this.material;
      this._applied=!0,this._log("material applied to",e.length,"mesh instance(s) on first frame")
    }
  }
},Nebula.prototype._pushStaticParams=function() {
  if(this.material) {
    var e=this.material;
    e.setParameter("uOpacity",this.opacity),e.setParameter("uFlipY",this.flipY?1:0),e.setParameter("uAdditive",this.additive?1:0),e.setParameter("uSpeed",this.speed),e.setParameter("uZoom",this.zoom),e.setParameter("uBrightness",this.brightness),e.setParameter("uColorPhase",[this.colorPhase.x,this.colorPhase.y,this.colorPhase.z]);
    var t=this.mobileQuality||this._isMobile;
    e.setParameter("uMaxOctave",t?this.mobileOctaves:this.octaves),e.setParameter("uRevealActive",this.organicFadeIn?1:0),e.setParameter("uRevealNoiseScale",this.revealNoiseScale),e.setParameter("uRevealOrganic",this.revealOrganic),e.setParameter("uRevealEdge",this.revealEdge),e.setParameter("uRevealFromCenter",this.revealFromCenter?1:0)
  }
},Nebula.prototype._updateAspect=function() {
  if(this.material) {
    var e=this.entity.getLocalScale(),t=0!==e.z?e.x/e.z:1;
    this.material.setParameter("uAspect",t)
  }
},Nebula.prototype._cleanup=function() {
  if(!this._destroyed) {
    if(this._destroyed=!0,this._progressHandler&&(EventBus.off("scroll:progress",this._progressHandler),this._progressHandler=null),this._origMaterials&&this.entity&&this.entity.render)for(var e=this.entity.render.meshInstances,t=0;t<e.length&&t<this._origMaterials.length;t++)e[t].material=this._origMaterials[t];
    this._origMaterials=null,this.material&&(this.material.destroy(),this.material=null)
  }
},Nebula.prototype.destroy=function() {
  this._cleanup()
};
