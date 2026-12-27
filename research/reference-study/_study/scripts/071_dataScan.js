var DataScan=pc.createScript("dataScan");

DataScan.attributes.add("targetEntity", {
  type:"entity",title:"Target (defaults to this entity)",description:"Root whose StandardMaterials get the scan. Leave empty to use the entity this script is on. Every render/model in its sub-tree is included."
}),DataScan.attributes.add("scanCamera", {
  type:"entity",title:"Scan Camera (defaults to the first camera)",description:"The camera the scan is measured against — the one that renders the satellite. The mask projects world position through THIS camera, so it is identical in the forward AND shadow passes. Leave empty to auto-pick the first on-screen camera."
}),DataScan.attributes.add("excludeTag", {
  type:"string",default:"no-scan",title:"Exclude Tag",description:"Mesh entities carrying this tag (or a Glow script) are left OUT of the scan — never captured, cloned or material-swapped. Use it for self-managed / decorative materials parented under the satellite (e.g. a Glow plane), which the scan would otherwise clobber. Leave empty to auto-exclude only Glow objects."
}),DataScan.attributes.add("radius", {
  type:"number",default:.18,min:.03,max:1,precision:3,title:"Base Radius",description:"Base scan size as a fraction of screen height, before the mouse-speed boost. Aspect-corrected so it reads round on any screen."
}),DataScan.attributes.add("softness", {
  type:"number",default:.5,min:.02,max:1,precision:3,title:"Edge Softness",description:"Width of the smoothstep falloff from revealed to solid. Never a hard edge."
}),DataScan.attributes.add("boundaryHaze", {
  type:"number",default:.35,min:0,max:1,precision:3,title:"Edge Noise Amount",description:"How far ONE low-frequency blurred value-noise (fbm) displaces the boundary — a soft irregular contour that slowly fluctuates. Keep low: subtle organic wobble, not smoke."
}),DataScan.attributes.add("boundaryScale", {
  type:"number",default:2,min:.5,max:8,precision:2,title:"Edge Noise Scale",description:"Frequency of the boundary noise. Low = broad, lazy undulation (recommended); high = busier contour."
}),DataScan.attributes.add("smoothing", {
  type:"number",default:.7,min:.02,max:1,precision:3,title:"Cursor Follow",description:"Easing of the stroke head following the cursor. 1 = locked to the mouse; lower adds a slight drag."
}),DataScan.attributes.add("speedRef", {
  type:"number",default:1.2,min:.1,max:6,precision:2,title:"Speed Sensitivity",description:"Cursor speed (screen-widths per second) that produces the full effect. Lower = a gentle flick opens the full reveal; higher = you must move faster."
}),DataScan.attributes.add("speedToSize", {
  type:"number",default:1.4,min:0,max:4,precision:2,title:"Speed → Radius",description:"How much the reveal grows with cursor speed. 0 = constant size."
}),DataScan.attributes.add("radiusSmoothing", {
  type:"number",default:.35,min:.05,max:2,precision:2,title:"Radius Grow Time (s)",description:"Time constant of the radius following the cursor speed. Higher = the reveal swells gradually instead of jumping to full size on a quick flick; it also shrinks back just as smoothly."
}),DataScan.attributes.add("closeTime", {
  type:"number",default:.9,min:.05,max:4,precision:2,title:"Close Time (s)",description:"How slowly the reveal closes once the mouse STOPS — the visible glide of the circle shrinking/fading back to nothing. Higher = you watch it contract; low = it snaps shut. (Opening speed is unaffected.)"
}),DataScan.attributes.add("trailFade", {
  type:"number",default:.7,min:.05,max:3,precision:2,title:"Trail Fade (s)",description:"How long the reveal lingers behind the moving cursor before the shell closes back over it (the comet-tail length while moving)."
}),DataScan.attributes.add("disableProgress", {
  type:"number",default:.07,min:0,max:1,precision:4,title:"Disable At (scroll progress)",description:"Scroll progress at which the scan is fully disabled. It does not vanish — the reveal radius shrinks to nothing over the fade band below, so a reveal in progress (mouse on the satellite) contracts away gracefully. Reversible: scrolling back up restores it."
}),DataScan.attributes.add("disableFade", {
  type:"number",default:.03,min:1e-4,max:.5,precision:4,title:"Disable Fade (progress)",description:'How much scroll BEFORE "Disable At" the reveal spends shrinking down. Larger = a longer, gentler contraction as you scroll.'
}),DataScan.attributes.add("frontAlpha", {
  type:"number",default:.08,min:0,max:1,precision:3,title:"Front Face Alpha",description:"Opacity of camera-facing surfaces inside the reveal. ~0.08: the shell almost disappears, so the interior reads clearly."
}),DataScan.attributes.add("backAlpha", {
  type:"number",default:.2,min:0,max:1,precision:3,title:"Back Face Alpha",description:"Opacity of away-facing surfaces (the inside of the far shell) inside the reveal. Higher than the front (~0.20) so the interior structure stays readable."
}),DataScan.attributes.add("globalAlpha", {
  type:"number",default:1,min:0,max:1,precision:3,title:"Scan Alpha",description:"One multiplier on the reveal's opacity INSIDE the scan only: scales Front & Back Face Alpha together (outside the scan the satellite stays untouched). Lower = the scan area goes more see-through as a whole."
}),DataScan.attributes.add("holeColor", {
  type:"rgb",default:[0,0,0],title:"Reveal Background Colour",description:"The colour painted BEHIND the satellite inside the reveal. The true background pixels never exist there (they were depth-rejected by the satellite's own silhouette), so this is what shows through the shell. Match it to your scene background (deep space navy, etc.)."
}),DataScan.attributes.add("revealBackground", {
  type:"entity",title:"Reveal Background (optional)",description:"Entity (e.g. the earth/space background plane) RE-RENDERED inside the reveal, so the scan shows the real scene behind the satellite instead of the flat colour above. Its meshes are drawn again after the depth erase — geometry, material and video feed all stay live."
}),DataScan.HEADER=["#ifndef DATA_SCAN_HEADER","#define DATA_SCAN_HEADER","uniform mat4  uScanVP;","uniform float uScanAspect;","uniform vec4  uScanTrail[24];","uniform float uScanSoft;","uniform float uScanEdgeNoise;","uniform float uScanEdgeScale;","uniform float uScanTime;","uniform float uScanFrontA;","uniform float uScanBackA;","uniform float uScanGlobalA;","uniform vec3  uScanHoleC;","uniform float uScanGate;","float ds_hash(vec2 p) {","    p = fract(p * vec2(123.34, 456.21));","    p += dot(p, p + 45.32);","    return fract(p.x * p.y);","}","float ds_vnoise(vec2 p) {","    vec2 i = floor(p); vec2 f = fract(p);","    float a = ds_hash(i);","    float b = ds_hash(i + vec2(1.0, 0.0));","    float c = ds_hash(i + vec2(0.0, 1.0));","    float d = ds_hash(i + vec2(1.0, 1.0));","    vec2 u = f * f * (3.0 - 2.0 * f);","    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);","}","float ds_fbm(vec2 p) {","    float v = 0.0; float amp = 0.5;","    for (int i = 0; i < 4; i++) { v += amp * ds_vnoise(p); p = p * 2.02 + 7.1; amp *= 0.5; }","    return v;","}","vec2 ds_screen() {","    vec4 clip = uScanVP * vec4(vPositionW, 1.0);","    return clip.xy / max(abs(clip.w), 1e-4) * 0.5 + 0.5;","}","float ds_mask() {","    vec2 scr = ds_screen();","    float soft = clamp(uScanSoft, 0.001, 1.0);","    float warp = (ds_fbm(scr * uScanEdgeScale + vec2(uScanTime * 0.10, uScanTime * 0.07)) - 0.5) * uScanEdgeNoise;","    float m = 0.0;","    for (int i = 0; i < 23; i++) {","        vec4 a = uScanTrail[i];","        vec4 b = uScanTrail[i + 1];","        if (a.z <= 0.0 || b.z <= 0.0) continue;","        vec2 pa = scr - a.xy;   pa.x *= uScanAspect;","        vec2 ba = b.xy - a.xy;  ba.x *= uScanAspect;","        float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);","        float dist = length(pa - ba * h);","        float strength = mix(a.z, b.z, h);","        float rad      = mix(a.w, b.w, h) * uScanGate;","        float r = dist / max(rad, 1e-4) + warp;","        float bm = (1.0 - smoothstep(1.0 - soft, 1.0, r)) * strength;","        m = max(m, bm);","    }","    return clamp(m, 0.0, 1.0);","}","#endif"].join("\n"),DataScan.ERASER_VS=["attribute vec3 aPosition;","uniform mat4 matrix_model;","uniform mat4 matrix_viewProjection;","varying vec3 vPositionW;","void main(void) {","    vec4 wp = matrix_model * vec4(aPosition, 1.0);","    vPositionW = wp.xyz;","    gl_Position = matrix_viewProjection * wp;","}"].join("\n"),DataScan.prototype._eraserFS=function() {
  return"precision highp float;\nvarying vec3 vPositionW;\n"+DataScan.HEADER+"\n"+["void main(void) {","    float m = ds_mask();","    if (m < 0.05) discard;","    gl_FragDepth = 0.999999;","    gl_FragColor = vec4(uScanHoleC, 1.0);","}"].join("\n")
},DataScan.TRAIL_N=24,DataScan.ERASER_LAYER="DataScanDepthErase",DataScan.prototype.initialize=function() {
  this._time=0,this._device=this.app.graphicsDevice,this._vp=new pc.Mat4,this._mx=0,this._my=0,this._hasMouse=!1,this._u=.5,this._v=.5,this._lastU=.5,this._lastV=.5,this._energy=0,this._sizeE=0,this._peak=0,this._lastCommit=0,this._gate=1,this._lastProgress=0,this._entered=!1,this._onStartArm=function() {
    this._entered=!0
  }
  .bind(this),window.addEventListener("experienceStart",this._onStartArm),this._onEntered=function() {
    this._entered=!0,!this._active&&this._slots&&this._slots.length&&this.enabled&&this.entity.enabled&&this._gateFor(this._lastProgress)>.001&&(this._gate=this._gateFor(this._lastProgress),this._setActive(!0))
  }
  .bind(this),EventBus.on("experience:entered",this._onEntered),this._onRestartHold=function() {
    this._entered=!1
  }
  .bind(this),EventBus.on("experience:restart",this._onRestartHold),this.on("destroy",(function() {
    window.removeEventListener("experienceStart",this._onStartArm),EventBus.off("experience:entered",this._onEntered),EventBus.off("experience:restart",this._onRestartHold)
  }),this),this._trail=[],this._trailData=new Float32Array(4*DataScan.TRAIL_N),this.app.mouse&&(this._onMove=function(t) {
    this._mx=t.x,this._my=t.y,this._hasMouse=!0,!this._active&&this._slots&&this._slots.length&&this.enabled&&this.entity.enabled&&(window.__sceneWarmup||this._entered)&&this._gateFor(this._lastProgress)>.001&&(this._gate=this._gateFor(this._lastProgress),this._setActive(!0))
  }
  .bind(this),this.app.mouse.on(pc.EVENT_MOUSEMOVE,this._onMove,this)),this._resolveCamera(),this._build(),this._clones&&this._clones.length&&(this._pushParams(),this._updateResolution(),this._pushVP(),this._pushTrail(),this._gate=this._gateFor(this._lastProgress),this._gate>.001&&this._setActive(!0),this._onResize=this._updateResolution.bind(this),this._device.on("resizecanvas",this._onResize),this.on("attr",this._onAttr,this),window.EventBus&&(this._onProgress=this._onScroll.bind(this),EventBus.on("scroll:progress",this._onProgress)),this.on("enable",(function() {
    (window.__sceneWarmup||this._entered)&&(this._gate=this._gateFor(this._lastProgress),this._gate>.001&&this._setActive(!0))
  }),this),this.on("disable",(function() {
    this._setActive(!1)
  }),this),this.on("destroy",this._restore,this))
},DataScan.prototype._gateFor=function(t) {
  var e=this.disableProgress,a=e-Math.max(this.disableFade,1e-4),s=(t-a)/Math.max(e-a,1e-4);
  return 1-(s=(s=s<0?0:s>1?1:s)*s*(3-2*s))
},DataScan.prototype._onScroll=function(t) {
  this._lastProgress=t
},DataScan.prototype._resolveCamera=function() {
  if(this.scanCamera&&this.scanCamera.camera)this._cam=this.scanCamera.camera;
  else {
    for(var t=this.app.root.findComponents("camera"),e=0;e<t.length;e++)if(t[e].enabled&&!t[e].renderTarget)return void(this._cam=t[e]);
    this._cam=t.length?t[0]:null,this._cam||console.warn("[dataScan] No camera found — the scan mask needs one to project against.")
  }
},DataScan.prototype._isExcluded=function(t) {
  for(var e=this.excludeTag,a=t;a;a=a.parent) {
    if(a.script&&a.script.glow)return!0;
    if(e&&a.tags&&a.tags.has&&a.tags.has(e))return!0
  }
  return!1
},DataScan.prototype._build=function() {
  var t=this.targetEntity||this.entity,e=t.findComponents("render"),a=t.findComponents("model");
  a&&a.length&&(e=e.concat(a)),this._slots=[],this._clones=[],this._proxyMIs=[],this._eraserMIs=[],this._bgMIs=[],this._active=!1;
  var s= {
    
  },i=new pc.StandardMaterial;
  i.name="DataScanDepthProxy",i.redWrite=i.greenWrite=i.blueWrite=i.alphaWrite=!1,i.depthWrite=!0,i.cull=pc.CULLFACE_NONE,i.update(),this._proxyMat=i;
  var r=new pc.ShaderMaterial( {
    uniqueName:"DataScanDepthEraser",attributes: {
      aPosition:pc.SEMANTIC_POSITION
    },vertexGLSL:DataScan.ERASER_VS,fragmentGLSL:this._eraserFS()
  }),n=new pc.DepthState;
  n.func=pc.FUNC_ALWAYS,n.write=!0,r.depthState=n,r.cull=pc.CULLFACE_NONE,r.update(),this._eraserMat=r,this._clones.push(r);
  var o=this,h= {
    
  };
  if(e.forEach((function(t) {
    t.meshInstances.forEach((function(e) {
      var a=e.material;if(a&&a instanceof pc.StandardMaterial&&!o._isExcluded(e.node)) {
        var n=s[a.id];if(!n)(n=a.clone()).name=a.name+"_dataScan",n.shaderChunkAPIVersion=1.65,n.blendType=pc.BLEND_NORMAL,n.depthWrite=!1,n.cull=pc.CULLFACE_NONE,n.twoSidedLighting=!0,n.getShaderChunks(pc.SHADERLANGUAGE_GLSL).set("opacityPS",o._opacityChunk()),n.update(),s[a.id]=n,o._clones.push(n);o._slots.push( {
          mi:e,original:a,clone:n
        });var c=t.layers&&t.layers.length?t.layers[0]:pc.LAYERID_WORLD;(h[c]=h[c]||[]).push(new pc.MeshInstance(e.mesh,i,e.node)),o._eraserMIs.push(new pc.MeshInstance(e.mesh,r,e.node))
      }
    }))
  })),this._slots.length) {
    var c=this.app.scene.layers;
    for(var l in h) {
      var d=c.getLayerById(parseInt(l,10));
      d&&this._proxyMIs.push( {
        layer:d,mis:h[l]
      })
    }
    var u=c.getLayerByName(DataScan.ERASER_LAYER);
    if(!u) {
      u=new pc.Layer( {
        name:DataScan.ERASER_LAYER
      });
      var _=c.getLayerById(pc.LAYERID_SKYBOX),p=c.getLayerById(pc.LAYERID_DEPTH);
      _?c.insertOpaque(u,c.getOpaqueIndex(_)):p?c.insertOpaque(u,c.getOpaqueIndex(p)+1):(console.warn("[dataScan] Neither Skybox nor Depth layer found — interior reveal disabled (transparency still works)."),u=null)
    }
    this._eraserLayer=u,this._camLayersAdded=!1,u&&this._cam&&-1===this._cam.layers.indexOf(u.id)&&(this._cam.layers=this._cam.layers.concat([u.id]),this._camLayersAdded=!0),console.log('[dataScan] ready on "'+(t?t.name:"?")+'": '+this._slots.length+" mesh instance(s), "+(this._clones.length-1)+" material(s), proxy+eraser built"+(u?"":" (NO eraser layer)")+".")
  }
  else console.warn('[dataScan] No StandardMaterial mesh instances found under "'+(t?t.name:"?")+'" — nothing to scan.')
},DataScan.prototype._setActive=function(t) {
  if(this._slots&&this._active!==t) {
    var e;
    for(this._active=t,e=0;e<this._slots.length;e++) {
      var a=this._slots[e];
      a.mi.material=t?a.clone:a.original
    }
    for(e=0;e<this._proxyMIs.length;e++) {
      var s=this._proxyMIs[e];
      t?s.layer.addMeshInstances(s.mis,!0):s.layer.removeMeshInstances(s.mis,!0)
    }
    if(this._eraserLayer&&(t?(this._eraserMIs.length&&this._eraserLayer.addMeshInstances(this._eraserMIs,!0),this._buildBgMIs(),this._bgMIs.length&&this._eraserLayer.addMeshInstances(this._bgMIs,!0)):(this._eraserMIs.length&&this._eraserLayer.removeMeshInstances(this._eraserMIs,!0),this._bgMIs&&this._bgMIs.length&&this._eraserLayer.removeMeshInstances(this._bgMIs,!0))),t&&this._clones) {
      for(var i=0;i<this._clones.length;i++)this._clones[i].setParameter("uScanTime",this._time||0);
      this._pushParams(),this._updateResolution(),this._pushVP(),this._pushTrail()
    }
  }
},DataScan.prototype._buildBgMIs=function() {
  if(this._bgMIs=[],this.revealBackground)for(var t=this._bgMIs,e=this.revealBackground.findComponents("render"),a=0;a<e.length;a++)for(var s=e[a].meshInstances,i=0;i<s.length;i++)t.push(new pc.MeshInstance(s[i].mesh,s[i].material,s[i].node))
},DataScan.prototype._stock=function(t) {
  try {
    var e=pc.ShaderChunks.get(this._device,pc.SHADERLANGUAGE_GLSL);
    return e?e.get(t):null
  }
  catch(t) {
    return null
  }
},DataScan.prototype._outVar=function(t,e) {
  if(!t)return e;
  if(-1!==t.indexOf(e))return e;
  var a=t.match(/\bd[A-Z][A-Za-z0-9_]*/);
  return a?a[0]:e
},DataScan.prototype._wrap=function(t,e,a,s,i) {
  var r=this._stock(t);
  if(r&&-1!==r.indexOf(e)) {
    var n=this._outVar(r,a),o=r.split(e).join(e+"_scanBase");
    return DataScan.HEADER+"\n"+o+"\nvoid "+e+"(void) {\n    "+e+"_scanBase();\n    "+s.split("VAR").join(n)+"\n}\n"
  }
  return i?DataScan.HEADER+"\n"+i:null
},DataScan.prototype._opacityChunk=function() {
  var t=["float dsm = ds_mask();","if (gl_FrontFacing) {","    VAR = mix(VAR, clamp(uScanFrontA * uScanGlobalA, 0.0, 1.0), dsm);","} else {","    VAR = dsm * clamp(uScanBackA * uScanGlobalA, 0.0, 1.0);","}"].join("\n    ");
  return this._wrap("opacityPS","getOpacity","dAlpha",t,"void getOpacity() {\n    dAlpha = 1.0;\n    float dsm = ds_mask();\n    if (gl_FrontFacing) dAlpha = mix(dAlpha, clamp(uScanFrontA * uScanGlobalA, 0.0, 1.0), dsm);\n    else dAlpha = dsm * clamp(uScanBackA * uScanGlobalA, 0.0, 1.0);\n}")
},DataScan.prototype.update=function(t) {
  if(this._clones&&this._clones.length&&this._active) {
    this._time+=t,t=Math.min(t,.05);
    var e=this._gateFor(this._lastProgress);
    this._gate+=(e-this._gate)*(1-Math.pow(1-.18,60*t));
    for(var a=0;a<this._clones.length;a++)this._clones[a].setParameter("uScanGate",this._gate);
    if(this._gate<.002&&e<.002)this._setActive(!1);
    else {
      if(this._hasMouse) {
        var s=this._device.canvas&&this._device.canvas.clientWidth||this._device.width,i=this._device.canvas&&this._device.canvas.clientHeight||this._device.height,r=this._mx/s,n=1-this._my/i,o=1-Math.pow(1-this.smoothing,60*t);
        this._u+=(r-this._u)*o,this._v+=(n-this._v)*o
      }
      if(this._updateTrail(t),!window.__sceneWarmup&&this._energy<.01&&this._sizeE<.01&&this._peak<.01)this._setActive(!1);
      else {
        for(var h=0;h<this._clones.length;h++)this._clones[h].setParameter("uScanTime",this._time);
        this._pushVP(),this._pushTrail()
      }
    }
  }
},DataScan.prototype._updateTrail=function(t) {
  var e=this._time,a=this._device.width/Math.max(this._device.height,1),s=(this._u-this._lastU)*a,i=this._v-this._lastV,r=Math.sqrt(s*s+i*i)/Math.max(t,1e-4);
  this._lastU=this._u,this._lastV=this._v;
  var n=Math.min(r/Math.max(this.speedRef,.001),1),o=1-Math.pow(1-.55,60*t),h=1-Math.exp(-t/Math.max(this.closeTime,.01));
  this._energy+=(n-this._energy)*(n>this._energy?o:h);
  var c=1-Math.exp(-t/Math.max(this.radiusSmoothing,.01));
  this._sizeE+=(this._energy-this._sizeE)*c;
  var l=this.radius*(1+this.speedToSize*this._sizeE);
  0===this._trail.length&&(this._trail.push( {
    u:this._u,v:this._v,born:e,e0:this._energy
  }),this._lastCommit=e);
  var d=this._trail[this._trail.length-1];
  d.u=this._u,d.v=this._v,d.born=e,d.e0=this._energy,d.rad=l;
  for(var u=.5*Math.max(this.trailFade,.05),_=this._trail.length-2;_>=0;_--) {
    var p=this._trail[_];
    if(e-p.born>u)break;
    p.e0<this._energy&&(p.e0=this._energy),(p.rad||0)<l&&(p.rad=l)
  }
  var m=Math.max(this.trailFade,.05),f=Math.max(.02,3*m/DataScan.TRAIL_N),g=!1;
  if(this._trail.length>=2) {
    var v=this._trail[this._trail.length-2],y=(this._u-v.u)*a,S=this._v-v.v;
    g=y*y+S*S>=.5*l*(.5*l)
  }
  (e-this._lastCommit>=f||g)&&(this._lastCommit=e,this._trail.push( {
    u:this._u,v:this._v,born:e,e0:this._energy,rad:l
  }),this._trail.length>DataScan.TRAIL_N&&this._trail.shift());
  for(var b=this._trailData,A=this._trail.length,w=0,E=0;E<DataScan.TRAIL_N;E++)if(E<A) {
    var D=this._trail[E],x=(e-D.born)/m,M=D.e0*Math.exp(-x*x);
    M*=Math.min(1,E/2),b[4*E+0]=D.u,b[4*E+1]=D.v,b[4*E+2]=M,b[4*E+3]=D.rad||l,M>w&&(w=M)
  }
  else b[4*E+0]=0,b[4*E+1]=0,b[4*E+2]=0,b[4*E+3]=0;
  this._peak=w
},DataScan.prototype._pushTrail=function() {
  for(var t=0;t<this._clones.length;t++)this._clones[t].setParameter("uScanTrail[0]",this._trailData)
},DataScan.prototype._pushVP=function() {
  if(this._cam) {
    this._vp.mul2(this._cam.projectionMatrix,this._cam.viewMatrix);
    for(var t=this._vp.data,e=0;e<this._clones.length;e++)this._clones[e].setParameter("uScanVP",t)
  }
},DataScan.prototype._updateResolution=function() {
  for(var t=this._device.width,e=this._device.height,a=0;a<this._clones.length;a++)this._clones[a].setParameter("uScanAspect",t/Math.max(e,1))
},DataScan.prototype._pushParams=function() {
  for(var t=0;t<this._clones.length;t++) {
    var e=this._clones[t];
    e.setParameter("uScanSoft",this.softness),e.setParameter("uScanEdgeNoise",this.boundaryHaze),e.setParameter("uScanEdgeScale",this.boundaryScale),e.setParameter("uScanFrontA",this.frontAlpha),e.setParameter("uScanBackA",this.backAlpha),e.setParameter("uScanGlobalA",this.globalAlpha),e.setParameter("uScanHoleC",[this.holeColor.r,this.holeColor.g,this.holeColor.b]),e.setParameter("uScanGate",this._gate)
  }
},DataScan.prototype._onAttr=function() {
  this._pushParams()
},DataScan.prototype._restore=function() {
  if(this._onResize&&this._device.off("resizecanvas",this._onResize),this._onMove&&this.app.mouse&&this.app.mouse.off(pc.EVENT_MOUSEMOVE,this._onMove,this),this._onProgress&&window.EventBus&&EventBus.off("scroll:progress",this._onProgress),this._setActive(!1),this._camLayersAdded&&this._cam&&this._eraserLayer&&(this._cam.layers=this._cam.layers.filter(function(t) {
    return t!==this._eraserLayer.id
  }
  .bind(this))),this._eraserLayer&&(this.app.scene.layers.removeOpaque(this._eraserLayer),this._eraserLayer=null),this._clones)for(var t=0;t<this._clones.length;t++)this._clones[t].destroy();
  this._proxyMat&&this._proxyMat.destroy(),this._clones=null,this._proxyMat=null,this._eraserMat=null,this._proxyMIs=[],this._eraserMIs=[]
};
