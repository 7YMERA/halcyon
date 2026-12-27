var InfraGridMap=pc.createScript("infraGridMap");

InfraGridMap.attributes.add("density", {
  type:"number",default:13,min:2,max:80,title:"Block Density",description:"How many city blocks fit across the map footprint height."
}),InfraGridMap.attributes.add("jitter", {
  type:"number",default:.06,min:0,max:.4,title:"Street Irregularity",description:"How far minor streets wander off the perfect grid. Avenues stay much straighter."
}),InfraGridMap.attributes.add("lineWidth", {
  type:"number",default:.05,min:.005,max:.3,title:"Line Width",description:"Thickness of the hot core of a minor street, in block units."
}),InfraGridMap.attributes.add("haloScale", {
  type:"number",default:2.6,min:1,max:6,title:"Glow Softness",description:"How far the soft halo spreads beyond the core (× line width)."
}),InfraGridMap.attributes.add("breakFreq", {
  type:"number",default:1.1,min:.2,max:8,title:"Break Frequency",description:"How often a minor street is chopped into segments. Avenues never break."
}),InfraGridMap.attributes.add("breakAmount", {
  type:"number",default:.18,min:0,max:.9,title:"Broken Segments",description:"Fraction of minor street segments that are missing. 0 = solid streets."
}),InfraGridMap.attributes.add("avenueEvery", {
  type:"number",default:5,min:2,max:20,precision:0,title:"Avenue Spacing",description:"Every Nth line is a major avenue: straighter, wider, brighter, unbroken."
}),InfraGridMap.attributes.add("avenueWidth", {
  type:"number",default:1.9,min:1,max:4,title:"Avenue Width",description:"How much wider major avenues are than minor streets."
}),InfraGridMap.attributes.add("avenueBright", {
  type:"number",default:1.7,min:1,max:4,title:"Avenue Brightness",description:"How much brighter major avenues are than minor streets."
}),InfraGridMap.attributes.add("nodeSize", {
  type:"number",default:.13,min:.01,max:.6,title:"Node Size",description:"Radius of the glowing intersection nodes (block units)."
}),InfraGridMap.attributes.add("nodeDensity", {
  type:"number",default:.55,min:0,max:1,title:"Node Density",description:"Fraction of intersections that grow a node."
}),InfraGridMap.attributes.add("secondary", {
  type:"number",default:.4,min:0,max:1,title:"Secondary Links",description:"Strength of the faint diagonals that flash at the wavefront. 0 = off."
}),InfraGridMap.attributes.add("coverScale", {
  type:"number",default:.55,min:.05,max:3,title:"District Scale",description:"Size of the developed districts. Lower = larger sprawling districts."
}),InfraGridMap.attributes.add("coverThreshold", {
  type:"number",default:.34,min:0,max:.9,title:"District Coverage",description:"How much of the map is built up. Higher = more empty land."
}),InfraGridMap.attributes.add("edgeFeather", {
  type:"number",default:.08,min:0,max:.45,title:"Edge Feather",description:"Safety fade toward the footprint border."
}),InfraGridMap.attributes.add("landLevel", {
  type:"number",default:.2,min:0,max:1,precision:3,title:"Land Level (0=lowest, 1=peak)",description:"Normalised terrain elevation below which the grid shows. The grid lights the flat land and disappears on anything higher — mountains stay clean."
}),InfraGridMap.attributes.add("landFade", {
  type:"number",default:.1,min:.001,max:1,precision:3,title:"Land Fade",description:"Elevation band over which the grid fades out above Land Level, so it dies off up the slopes instead of a hard cut."
}),InfraGridMap.attributes.add("boundRadius", {
  type:"number",default:.4,min:.1,max:1.5,title:"Pulse Reach",description:"How far the pulse reaches from the centre (in footprint heights)."
}),InfraGridMap.attributes.add("boundJitter", {
  type:"number",default:.35,min:0,max:.9,title:"Reach Irregularity",description:"How much the reach varies by direction (abstract blob, never a rectangle)."
}),InfraGridMap.attributes.add("boundLobes", {
  type:"number",default:2.2,min:.5,max:8,title:"Reach Lobes",description:"How many bulges the irregular boundary has."
}),InfraGridMap.attributes.add("boundSoft", {
  type:"number",default:.14,min:.01,max:.6,title:"Reach Softness",description:"How softly the glow dissolves at its outer boundary."
}),InfraGridMap.attributes.add("centerEntity", {
  type:"entity",title:"Pulse Centre (optional)",description:"Entity the pulse originates from — its world position is dropped straight down (map-local) onto the footprint. If it hovers far above the terrain prefer the Manual Centre U/V below."
}),InfraGridMap.attributes.add("centerU", {
  type:"number",default:.5,min:0,max:1,title:"Manual Centre U",description:"Pulse origin across the map footprint (0..1) when no Pulse Centre entity is assigned."
}),InfraGridMap.attributes.add("centerV", {
  type:"number",default:.5,min:0,max:1,title:"Manual Centre V",description:"Pulse origin up the map footprint (0..1) when no Pulse Centre entity is assigned."
}),InfraGridMap.attributes.add("pulseSpeed", {
  type:"number",default:.9,min:.02,max:4,title:"Launch Speed",description:"Initial expansion speed of the wavefront (footprint-heights/s), decelerating outward."
}),InfraGridMap.attributes.add("easeOut", {
  type:"number",default:2.6,min:1,max:6,precision:2,title:"Deceleration",description:"1 = constant speed; higher = hard launch that exhausts at the edge."
}),InfraGridMap.attributes.add("frontJitter", {
  type:"number",default:.22,min:0,max:1,title:"Wavefront Raggedness",description:"Uneven front — districts light up at different times. 0 = perfect ring."
}),InfraGridMap.attributes.add("frontScale", {
  type:"number",default:1.4,min:.2,max:5,title:"Raggedness Scale",description:"Lobe size of the ragged front. Lower = big sweeping lobes."
}),InfraGridMap.attributes.add("frontSoftness", {
  type:"number",default:.05,min:.005,max:.3,precision:3,title:"Front Softness",description:"Width of the switch-on band at the wavefront."
}),InfraGridMap.attributes.add("attack", {
  type:"number",default:.18,min:.01,max:2,title:"Node Delay",description:"Seconds after the front passes before a node reaches full flare."
}),InfraGridMap.attributes.add("trail", {
  type:"number",default:.8,min:.05,max:5,title:"Fade Trail",description:"How long the glow lingers behind the wavefront (seconds)."
}),InfraGridMap.attributes.add("crestWidth", {
  type:"number",default:.06,min:.005,max:.5,precision:3,title:"Crest Width",description:"Width of the bright leading edge."
}),InfraGridMap.attributes.add("edgeBoost", {
  type:"number",default:2.4,min:0,max:6,title:"Crest Brightness",description:"Extra brightness of the leading crest, scaled by the front's current speed."
}),InfraGridMap.attributes.add("impactStrength", {
  type:"number",default:2.5,min:0,max:8,precision:2,title:"Impact Flash",description:"Hot bloom at the origin the instant a pulse is born. 0 = off."
}),InfraGridMap.attributes.add("impactRadius", {
  type:"number",default:.14,min:.02,max:.6,precision:3,title:"Impact Radius",description:"Size of the impact bloom (footprint-heights)."
}),InfraGridMap.attributes.add("impactTime", {
  type:"number",default:.45,min:.05,max:2,precision:2,title:"Impact Decay (s)",description:"How fast the impact flash burns off."
}),InfraGridMap.attributes.add("coreColor", {
  type:"rgb",default:[1,.98,.92],title:"Core Colour (hot white)"
}),InfraGridMap.attributes.add("glowColorA", {
  type:"rgb",default:[1,.72,.3],title:"Glow Colour A (amber)"
}),InfraGridMap.attributes.add("glowColorB", {
  type:"rgb",default:[1,.85,.45],title:"Glow Colour B (gold)"
}),InfraGridMap.attributes.add("nodeColor", {
  type:"rgb",default:[1,.85,.45],title:"Node Colour (gold)"
}),InfraGridMap.attributes.add("colorSpeed", {
  type:"number",default:2,min:0,max:20,title:"Colour Flow Speed",description:"How fast the amber/gold variation travels along the streets."
}),InfraGridMap.attributes.add("brightness", {
  type:"number",default:1.3,min:0,max:6,title:"Line Brightness"
}),InfraGridMap.attributes.add("nodeBright", {
  type:"number",default:2.2,min:0,max:10,title:"Node Brightness"
}),InfraGridMap.attributes.add("master", {
  type:"number",default:1,min:0,max:4,title:"Master Intensity"
}),InfraGridMap.attributes.add("upAxis", {
  type:"string",default:"y",enum:[ {
    "Y up":"y"
  }, {
    "Z up":"z"
  }, {
    "X up":"x"
  }],title:"Up Axis (map local)",description:"The map's LOCAL up axis (should match mapblend's). The footprint is the other two axes; elevation is measured along this one."
}),InfraGridMap.attributes.add("triggerProgress", {
  type:"number",default:.21,min:0,max:1,precision:4,title:"Trigger at Scroll Progress",description:"Scroll progress at which the pulse fires. Scrolling back re-arms."
}),InfraGridMap.attributes.add("triggerEvent", {
  type:"string",default:"infra:pulse",title:"Trigger Event",description:"EventBus event that also fires a pulse. Empty = disabled."
}),InfraGridMap.attributes.add("loop", {
  type:"boolean",default:!1,title:"Loop",description:"Keep re-firing pulses on a timer while past the scroll trigger."
}),InfraGridMap.attributes.add("loopInterval", {
  type:"number",default:1,min:0,max:30,title:"Loop Interval (s)",description:"Time between successive pulse births (min ~0.15s)."
}),InfraGridMap.attributes.add("debug", {
  type:"boolean",default:!1,title:"Debug Centre",description:"Log the computed pulse-centre UV each time a pulse fires."
}),InfraGridMap.prototype._emissiveChunk=function() {
  return["uniform mat4  uGridInvModel;","uniform vec2  uGridFootMin;","uniform vec2  uGridFootSize;","uniform vec2  uGridElevMM;","uniform float uGridAspect;","uniform float uGridTime;","uniform float uGridPulse[6];","uniform vec2  uGridCenter;","uniform float uGridDensity;","uniform float uGridJitter;","uniform float uGridLineW;","uniform float uGridHalo;","uniform float uGridBreakFreq;","uniform float uGridBreakAmt;","uniform float uGridAveEvery;","uniform float uGridAveW;","uniform float uGridAveB;","uniform float uGridNodeSize;","uniform float uGridNodeDens;","uniform float uGridSecondary;","uniform float uGridCovScale;","uniform float uGridCovThresh;","uniform float uGridFeather;","uniform float uGridLandLevel;","uniform float uGridLandFade;","uniform float uGridBndR;","uniform float uGridBndJit;","uniform float uGridBndLobes;","uniform float uGridBndSoft;","uniform float uGridMaxR;","uniform float uGridDur;","uniform float uGridEaseK;","uniform float uGridFrontJit;","uniform float uGridFrontScale;","uniform float uGridFrontSoft;","uniform float uGridAttack;","uniform float uGridTrail;","uniform float uGridCrestW;","uniform float uGridEdgeBoost;","uniform float uGridImpact;","uniform float uGridImpactR;","uniform float uGridImpactT;","uniform vec3  uGridCore;","uniform vec3  uGridGlowA;","uniform vec3  uGridGlowB;","uniform vec3  uGridNodeCol;","uniform float uGridColSpeed;","uniform float uGridBright;","uniform float uGridNodeBright;","uniform float uGridMaster;","float gHash(vec2 p) {","    p = fract(p * vec2(123.34, 456.21));","    p += dot(p, p + 45.32);","    return fract(p.x * p.y);","}","float gNoise(vec2 p) {","    vec2 i = floor(p); vec2 f = fract(p);","    float a = gHash(i);","    float b = gHash(i + vec2(1.0, 0.0));","    float c = gHash(i + vec2(0.0, 1.0));","    float d = gHash(i + vec2(1.0, 1.0));","    vec2 u = f * f * (3.0 - 2.0 * f);","    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);","}","float gFbm(vec2 p) {","    float v = 0.0; float amp = 0.5;","    for (int i = 0; i < 4; i++) { v += amp * gNoise(p); p *= 2.0; amp *= 0.5; }","    return v;","}","float gSegOn(float lineId, float along) {","    float t   = along * uGridBreakFreq + gHash(vec2(lineId, 3.0)) * 10.0;","    float seg = floor(t);","    float f   = t - seg;","    float id  = lineId * 1.7 + 5.0;","    float onC = step(uGridBreakAmt, gHash(vec2(id, seg)));","    float onP = step(uGridBreakAmt, gHash(vec2(id, seg - 1.0)));","    float onN = step(uGridBreakAmt, gHash(vec2(id, seg + 1.0)));","    float a = mix(onP, onC, smoothstep(0.0, 0.2, f));","    return  mix(a,   onN, smoothstep(0.8, 1.0, f));","}","void getEmission() {","    dEmission = vec3(0.0);","    vec3 glp  = (uGridInvModel * vec4(vPositionW, 1.0)).xyz;","    vec2 nuv  = (glp."+("x"===this.upAxis?"yz":"z"===this.upAxis?"xy":"xz")+" - uGridFootMin) / uGridFootSize;","    float elev = (glp."+this.upAxis+" - uGridElevMM.x) / max(uGridElevMM.y - uGridElevMM.x, 1e-5);","    vec2 guv = nuv;","    vec2 p = vec2(guv.x * uGridAspect, guv.y) * uGridDensity;","    float col   = floor(p.x + 0.5);","    float vMaj  = step(mod(col, uGridAveEvery), 0.5);","    float jx    = (gHash(vec2(col, 7.0)) - 0.5) * uGridJitter * mix(1.0, 0.2, vMaj);","    float lineX = col + jx;","    float vW    = uGridLineW * mix(1.0, uGridAveW, vMaj);","    float dvc   = clamp(abs(p.x - lineX) / vW, 0.0, 1.0);","    float dvh   = clamp(abs(p.x - lineX) / (vW * uGridHalo), 0.0, 1.0);","    float vCore = pow(1.0 - dvc, 4.0);","    float vSeg  = mix(gSegOn(col + 0.3, p.y), 1.0, vMaj);","    float vGlow = (vCore + (1.0 - dvh) * 0.35) * vSeg;","    float vB    = mix(1.0, uGridAveB, vMaj);","    float row   = floor(p.y + 0.5);","    float hMaj  = step(mod(row, uGridAveEvery), 0.5);","    float jy    = (gHash(vec2(row, 17.0)) - 0.5) * uGridJitter * mix(1.0, 0.2, hMaj);","    float lineY = row + jy;","    float hW    = uGridLineW * mix(1.0, uGridAveW, hMaj);","    float dhc   = clamp(abs(p.y - lineY) / hW, 0.0, 1.0);","    float dhh   = clamp(abs(p.y - lineY) / (hW * uGridHalo), 0.0, 1.0);","    float hCore = pow(1.0 - dhc, 4.0);","    float hSeg  = mix(gSegOn(row + 0.9, p.x), 1.0, hMaj);","    float hGlow = (hCore + (1.0 - dhh) * 0.35) * hSeg;","    float hB    = mix(1.0, uGridAveB, hMaj);","    float vS = vGlow * vB;","    float hS = hGlow * hB;","    float streetGlow = vS + hS;","    float core = max(vCore * vSeg, hCore * hSeg);","    vec2  node   = vec2(lineX, lineY);","    float ndN    = clamp(length(p - node) / uGridNodeSize, 0.0, 1.0);","    float nodeGlow = pow(1.0 - ndN, 3.0);","    float hasNode  = step(1.0 - uGridNodeDens, gHash(vec2(col, row) + 0.5));","    float twinkle  = 0.75 + 0.25 * sin(uGridTime * 5.0 + (col + row) * 1.7);","    nodeGlow *= hasNode * vSeg * hSeg * twinkle;","    float diag = abs(fract((p.x + p.y) * 0.5) - 0.5);","    float sec  = 1.0 - smoothstep(uGridLineW * 1.2, uGridLineW * 1.2 + 0.05, diag);","    sec *= step(0.62, gHash(floor(p) + vec2(31.0, 17.0)));","    float along = (vS >= hS) ? p.y : p.x;","    float g     = 0.5 + 0.5 * sin(along * 1.5 - uGridTime * uGridColSpeed);","    vec3  warm  = mix(uGridGlowA, uGridGlowB, g);","    vec3  lineCol = mix(warm, uGridCore, core);","    float heart = 0.7 + 0.3 * sin(along * 4.0 - uGridTime * uGridColSpeed * 2.0);","    float cov      = gFbm(p * uGridCovScale + vec2(31.7, 12.4));","    float coverage = smoothstep(uGridCovThresh, uGridCovThresh + 0.34, cov);","    coverage *= smoothstep(0.0, uGridFeather, nuv.x) * smoothstep(1.0, 1.0 - uGridFeather, nuv.x);","    coverage *= smoothstep(0.0, uGridFeather, nuv.y) * smoothstep(1.0, 1.0 - uGridFeather, nuv.y);","    coverage *= 1.0 - smoothstep(uGridLandLevel, uGridLandLevel + max(uGridLandFade, 1e-4), elev);","    vec2  dvv = nuv - uGridCenter; dvv.x *= uGridAspect;","    float dist = length(dvv);","    vec2  ndir  = (dist > 1e-4) ? dvv / dist : vec2(0.0);","    float bn    = gFbm(ndir * uGridBndLobes + vec2(3.3, 7.7));","    float bound = uGridBndR * (1.0 + uGridBndJit * (bn * 2.0 - 1.0));","    float shape = 1.0 - smoothstep(bound - uGridBndSoft, bound, dist);","    coverage *= shape;","    float fn   = gFbm(guv * uGridFrontScale * 3.0 + vec2(5.2, 9.1));","    float dEff = dist + (fn - 0.5) * 2.0 * uGridFrontJit;","    float xr    = clamp(1.0 - dEff / uGridMaxR, 0.0, 1.0);","    float tPass = uGridDur * (1.0 - pow(xr, 1.0 / uGridEaseK));","    float env = 0.0; float envN = 0.0; float ring = 0.0; float flash = 0.0;","    for (int i = 0; i < 6; i++) {","        float pt = uGridPulse[i];","        if (pt < 0.0) continue;","        float s   = clamp(pt / uGridDur, 0.0, 1.0);","        float R   = uGridMaxR * (1.0 - pow(1.0 - s, uGridEaseK));","        float spd = pow(1.0 - s, max(uGridEaseK - 1.0, 1e-3));","        float db     = R - dEff;","        float ignite = smoothstep(0.0, uGridFrontSoft, db);","        float te     = max(pt - tPass, 0.0);","        float e      = ignite * exp(-te / uGridTrail);","        env  = max(env,  e);","        envN = max(envN, ignite * smoothstep(0.0, uGridAttack * 1.6, te) * exp(-te / uGridTrail));","        ring = max(ring, exp(-(db * db) / (uGridCrestW * uGridCrestW)) * spd);","        flash = max(flash, exp(-(dist * dist) / (uGridImpactR * uGridImpactR)) * exp(-pt / uGridImpactT));","    }","    vec3 c = vec3(0.0);","    c += lineCol * streetGlow * heart * uGridBright * env;","    c += lineCol * streetGlow * ring * uGridEdgeBoost;","    c += uGridNodeCol * nodeGlow * uGridNodeBright * envN;","    c += uGridNodeCol * sec * uGridSecondary * ring;","    c *= coverage * uGridMaster;","    c += (uGridCore * 0.30 + lineCol * streetGlow) * flash * uGridImpact * shape * uGridMaster;","    dEmission += c;","}"].join("\n")
},InfraGridMap.prototype.initialize=function() {
  this._time=0,this._lifetime=1,this._pulseTimes=new Float32Array(6);
  for(var t=0;t<this._pulseTimes.length;t++)this._pulseTimes[t]=-1;
  this._next=0,this._looping=!1,this._spawnTimer=0,this._armed=!0,this._centerUV=[this.centerU,this.centerV],this._invW=new pc.Mat4,this._local=new pc.Vec3,this._corner=new pc.Vec3,this._materials=[],this.triggerEvent&&window.EventBus&&(this._onTrigger=this.trigger.bind(this),EventBus.on(this.triggerEvent,this._onTrigger)),window.EventBus&&(this._onScroll=function(t) {
    if(!window.__sceneWarmup) {
      var e=this.triggerProgress-.001;this._armed&&t>=e?(this._armed=!1,this.trigger()):!this._armed&&t<e-.005&&(this._armed=!0,this._looping=!1)
    }
  }
  .bind(this),EventBus.on("scroll:progress",this._onScroll)),this.on("attr",(function(t) {
    "upAxis"===t&&(this._applyChunk(),this._computeBounds()),this._pushParams()
  }),this),this.on("destroy",this._teardown,this)
},InfraGridMap.prototype.postInitialize=function() {
  var t=this.entity.findComponents("render");
  !t.length&&this.entity.render&&(t=[this.entity.render]);
  for(var e=0;e<t.length;e++)for(var i=t[e].meshInstances||[],r=0;r<i.length;r++) {
    var a=i[r].material;
    a&&a instanceof pc.StandardMaterial&&(-1===this._materials.indexOf(a)&&this._materials.push(a))
  }
  this._materials.length?(this._applyChunk(),this._computeBounds(),this._pushParams(),this._pushFrameParams()):console.warn('[infraGridMap] No StandardMaterial mesh found under "'+this.entity.name+'".')
},InfraGridMap.prototype._applyChunk=function() {
  for(var t=this._emissiveChunk(),e=0;e<this._materials.length;e++) {
    var i=this._materials[e];
    i.shaderChunkAPIVersion=1.65,i.getShaderChunks(pc.SHADERLANGUAGE_GLSL).set("emissivePS",t),i.update()
  }
},InfraGridMap.prototype._computeBounds=function() {
  var t=this.entity.findComponents("render");
  !t.length&&this.entity.render&&(t=[this.entity.render]),this._invW.copy(this.entity.getWorldTransform()).invert();
  for(var e,i,r,a,o=1e9,s=1e9,n=1e9,d=-1e9,l=-1e9,u=-1e9,h=0;h<t.length;h++)for(var f=t[h].meshInstances||[],p=0;p<f.length;p++)for(var m=f[p].aabb,c=m.center,G=m.halfExtents,g=0;g<8;g++)this._corner.set(c.x+G.x*(1&g?1:-1),c.y+G.y*(2&g?1:-1),c.z+G.z*(4&g?1:-1)),this._invW.transformPoint(this._corner,this._local),this._local.x<o&&(o=this._local.x),this._local.x>d&&(d=this._local.x),this._local.y<s&&(s=this._local.y),this._local.y>l&&(l=this._local.y),this._local.z<n&&(n=this._local.z),this._local.z>u&&(u=this._local.z);
  "x"===this.upAxis?(e=[s,n],i=[l,u],r=o,a=d):"z"===this.upAxis?(e=[o,s],i=[d,l],r=n,a=u):(e=[o,n],i=[d,u],r=s,a=l),this._footMin=e,this._footSize=[Math.max(i[0]-e[0],1e-5),Math.max(i[1]-e[1],1e-5)],this._elevMM=[r,Math.max(a,r+1e-5)],this._aspectV=this._footSize[0]/this._footSize[1]
},InfraGridMap.prototype.update=function(t) {
  if(this._materials.length) {
    this._time+=t;
    for(var e=0;e<this._pulseTimes.length;e++)this._pulseTimes[e]<0||(this._pulseTimes[e]+=t,this._pulseTimes[e]>this._lifetime&&(this._pulseTimes[e]=-1));
    this._looping&&(this._spawnTimer-=t,this._spawnTimer<=0&&(this._spawn(),this._spawnTimer=Math.max(this.loopInterval,.15))),this._pushFrameParams()
  }
},InfraGridMap.prototype._pushFrameParams=function() {
  this._invW.copy(this.entity.getWorldTransform()).invert();
  for(var t=this._readCenter(),e=0;e<this._materials.length;e++) {
    var i=this._materials[e];
    i.setParameter("uGridTime",this._time),i.setParameter("uGridPulse[0]",this._pulseTimes),i.setParameter("uGridInvModel",this._invW.data),i.setParameter("uGridCenter",t)
  }
},InfraGridMap.prototype._readCenter=function() {
  if(!this.centerEntity||!this._footMin)return this._centerUV[0]=this.centerU,this._centerUV[1]=this.centerV,this._centerUV;
  var t,e;
  this._invW.transformPoint(this.centerEntity.getPosition(),this._local),"x"===this.upAxis?(t=this._local.y,e=this._local.z):"z"===this.upAxis?(t=this._local.x,e=this._local.y):(t=this._local.x,e=this._local.z);
  var i=(t-this._footMin[0])/this._footSize[0],r=(e-this._footMin[1])/this._footSize[1];
  return this._centerUV[0]=i<0?0:i>1?1:i,this._centerUV[1]=r<0?0:r>1?1:r,this._centerUV
},InfraGridMap.prototype._spawn=function() {
  this._recomputeLifetime(),this._pulseTimes[this._next]=0,this._next=(this._next+1)%this._pulseTimes.length
},InfraGridMap.prototype.trigger=function() {
  if(this._spawn(),this.loop&&(this._looping=!0,this._spawnTimer=Math.max(this.loopInterval,.15)),this.debug) {
    var t=this._readCenter();
    console.log("[infraGridMap] pulse centre UV =",t[0].toFixed(3),t[1].toFixed(3),"| aspect",(this._aspectV||1).toFixed(3),"| footprint",this._footSize?this._footSize[0].toFixed(2)+"×"+this._footSize[1].toFixed(2):"?")
  }
},InfraGridMap.prototype.stop=function() {
  this._looping=!1;
  for(var t=0;t<this._pulseTimes.length;t++)this._pulseTimes[t]=-1
},InfraGridMap.prototype._maxReach=function() {
  return this.boundRadius*(1+this.boundJitter)+this.frontJitter
},InfraGridMap.prototype._travelTime=function() {
  return Math.max(this.easeOut,1)*this._maxReach()/Math.max(this.pulseSpeed,.001)
},InfraGridMap.prototype._recomputeLifetime=function() {
  this._lifetime=this._travelTime()+this.attack+6*this.trail
},InfraGridMap.prototype._pushParams=function() {
  if(this._materials.length&&this._footMin)for(var t=0;t<this._materials.length;t++) {
    var e=this._materials[t];
    e.setParameter("uGridFootMin",this._footMin),e.setParameter("uGridFootSize",this._footSize),e.setParameter("uGridElevMM",this._elevMM),e.setParameter("uGridAspect",this._aspectV),e.setParameter("uGridDensity",this.density),e.setParameter("uGridJitter",this.jitter),e.setParameter("uGridLineW",this.lineWidth),e.setParameter("uGridHalo",this.haloScale),e.setParameter("uGridBreakFreq",this.breakFreq),e.setParameter("uGridBreakAmt",this.breakAmount),e.setParameter("uGridAveEvery",Math.max(2,Math.round(this.avenueEvery))),e.setParameter("uGridAveW",this.avenueWidth),e.setParameter("uGridAveB",this.avenueBright),e.setParameter("uGridNodeSize",this.nodeSize),e.setParameter("uGridNodeDens",this.nodeDensity),e.setParameter("uGridSecondary",this.secondary),e.setParameter("uGridCovScale",this.coverScale),e.setParameter("uGridCovThresh",this.coverThreshold),e.setParameter("uGridFeather",this.edgeFeather),e.setParameter("uGridLandLevel",this.landLevel),e.setParameter("uGridLandFade",this.landFade),e.setParameter("uGridBndR",this.boundRadius),e.setParameter("uGridBndJit",this.boundJitter),e.setParameter("uGridBndLobes",this.boundLobes),e.setParameter("uGridBndSoft",this.boundSoft),e.setParameter("uGridMaxR",this._maxReach()),e.setParameter("uGridDur",this._travelTime()),e.setParameter("uGridEaseK",Math.max(this.easeOut,1)),e.setParameter("uGridFrontJit",this.frontJitter),e.setParameter("uGridFrontScale",this.frontScale),e.setParameter("uGridFrontSoft",this.frontSoftness),e.setParameter("uGridAttack",this.attack),e.setParameter("uGridTrail",this.trail),e.setParameter("uGridCrestW",this.crestWidth),e.setParameter("uGridEdgeBoost",this.edgeBoost),e.setParameter("uGridImpact",this.impactStrength),e.setParameter("uGridImpactR",this.impactRadius),e.setParameter("uGridImpactT",this.impactTime),e.setParameter("uGridCore",[this.coreColor.r,this.coreColor.g,this.coreColor.b]),e.setParameter("uGridGlowA",[this.glowColorA.r,this.glowColorA.g,this.glowColorA.b]),e.setParameter("uGridGlowB",[this.glowColorB.r,this.glowColorB.g,this.glowColorB.b]),e.setParameter("uGridNodeCol",[this.nodeColor.r,this.nodeColor.g,this.nodeColor.b]),e.setParameter("uGridColSpeed",this.colorSpeed),e.setParameter("uGridBright",this.brightness),e.setParameter("uGridNodeBright",this.nodeBright),e.setParameter("uGridMaster",this.master)
  }
},InfraGridMap.prototype._teardown=function() {
  this._onTrigger&&this.triggerEvent&&window.EventBus&&EventBus.off(this.triggerEvent,this._onTrigger),this._onScroll&&window.EventBus&&EventBus.off("scroll:progress",this._onScroll),this._materials=[]
};
