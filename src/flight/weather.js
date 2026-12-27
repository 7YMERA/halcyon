import * as THREE from "three";
import { G, NOISE, SKY, WATER, SEA, seeded } from "./glsl.js";
import { HAZE } from "./haze.js";

const DISC = `float disc(vec2 q){ return 1.-smoothstep(.8,1.,length(q)); }`;
const quads = (n, attrs) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (const [k, a, s] of attrs) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(a), s)); g.instanceCount = n; return g; };

export function createSky() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ uniforms: { ...G }, side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: `varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*viewMatrix*vec4(cameraPosition+position*1000.,1.); gl_Position=p.xyww; }`,
    fragmentShader: /* glsl */ `${NOISE}${SKY} varying vec3 d;
      void main(){ vec3 D=normalize(d); vec3 c=skyBase(D); float h=max(D.y,.0);
        vec2 q=D.xz/(h+.13); float T=uTime*.012*(1.-uStill);
        float a=fbm(q*.9+T),b=fbm(q*2.1+a*1.7-T*1.6); float up=smoothstep(.0,.16,D.y);
        vec3 st=mix(vec3(.55),vec3(1.9),b)*mix(1.,a*1.8,.6); float cell=pow(max(dot(D,uFlashDir),0.),10.);
        vec3 s=c*mix(vec3(1.),st,up)+uFlash*vec3(.55,.75,.9)*(cell*1.7+.10)*smoothstep(.35,.75,b)*up;
        float ci=fbm(vec2(q.x*.55+q.y*.2,q.y*1.9)*.8+4.); float wisp=smoothstep(.46,.82,ci)*smoothstep(.02,.22,D.y); float sd=max(dot(D,uSun),0.);
        vec3 dn=c+wisp*mix(vec3(.55,.42,.30),vec3(1.05,.55,.22),sq(sd))*.55; dn+=vec3(1.,.72,.38)*(smoothstep(.99935,.99965,dot(D,uSun))*9.);
        float over=smoothstep(1480.,1700.,cameraPosition.y); if(over>0.){ vec3 g=D*150.,id=floor(g),f=fract(g)-.5; float st=step(.988,h31(id))*smoothstep(.34,.0,length(f))*h31(id+7.); s=mix(s,mix(vec3(.045,.085,.120),vec3(.004,.010,.022),smoothstep(-.02,.42,D.y))+st*vec3(.8,.92,1.)*1.6*smoothstep(.02,.2,D.y),over); }
        gl_FragColor=vec4(mix(s,dn,uDawn),1.); }` }));
  m.frustumCulled = false; m.renderOrder = -10; return m;
}

/* Rain that can be stopped. While it falls, each drop is a streak; held still, it becomes a lens with the city upside down in it. */
export function createRain(n) {
  const r = seeded(5), a = []; for (let i = 0; i < n; i++) a.push(r(), r(), r(), r());
  const u = { ...G, uFall: { value: 0 }, uAmount: { value: 0 }, uDir: { value: new THREE.Vector3(0.12, -1, 0.06).normalize() }, uHot: { value: 0 }, uLen: { value: 3 } };
  const m = new THREE.Mesh(quads(n, [["a", a, 4]]), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: /* glsl */ `attribute vec4 a; uniform float uFall,uStill,uAmount,uLen; uniform vec3 uDir; varying vec2 q; varying float k,fade; varying vec4 clip;
      void main(){ const float B=72.; vec3 p=a.xyz*B+uDir*uFall*(.8+a.w*.45); p=mod(p-cameraPosition+B*.5,B)-B*.5+cameraPosition;
        vec3 V=cameraPosition-p; float L=length(V); V/=L; vec3 upv=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); vec3 ax=normalize(mix(uDir,upv,smoothstep(.55,1.,uStill))),sd=normalize(cross(ax,V));
        float rr=mix(.011,.045+.085*a.w*a.w,uStill)*(1.+L*.008),len=uLen*(1.-uStill)*(.6+.6*a.w); q=position.xy; k=a.w; fade=step(a.w*.97,uAmount)*smoothstep(1.2,3.,L)*(1.-smoothstep(24.,36.,L))*step(${SEA.toFixed(1)},p.y);
        gl_Position=projectionMatrix*viewMatrix*vec4(p+sd*position.x*rr+ax*position.y*(rr+len*.5),1.); clip=gl_Position; if(fade<.004) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: /* glsl */ `${SKY} uniform sampler2D uMirror; uniform float uHot; varying vec2 q; varying float k,fade; varying vec4 clip;
      void main(){ float st=smoothstep(.75,1.,uStill); vec2 uv=clip.xy/clip.w*.5+.5;
        float line=(1.-q.x*q.x)*(1.-q.y*q.y)*.26; vec3 lc=mix(vec3(.55,.74,.82)+uFlash*2.,vec3(1.,.42,.10)*7.,uHot)*line;
        float r=length(q),in1=1.-smoothstep(.90,1.,r); float z=sqrt(max(1.-r*r,0.)); vec2 s=vec2(1.-uv.x,uv.y)+q*(1.05-z)*.55; vec3 dc=texture2D(uMirror,clamp(s,.01,.99)).rgb*1.5;
        dc+=vec3(.05,.10,.12)*(1.-z)+vec3(1.)*pow(max(1.-length(q-vec2(-.34,.42))*2.6,0.),3.)*1.6+vec3(.35,.7,.8)*smoothstep(.72,.98,r)*.20+uFlash*.4;
        gl_FragColor=vec4(mix(lc,dc*in1,st),mix(line*.12,in1*.92,st))*fade; }` }));
  m.frustumCulled = false; m.renderOrder = 6; return { mesh: m, u };
}

/* The cloud over the city: a real volume, marched through at half size, then laid behind the bird. */
export const TOP = 1620, BASE = 930;
export function createDeck({ small }) {
  const N = 48, r = seeded(11), lat = (n) => { const a = new Float32Array(n * n * n); for (let i = 0; i < a.length; i++) a[i] = r(); return a; }, sm = (t) => t * t * (3 - 2 * t), O = [[4, 0.5], [8, 0.27], [16, 0.15], [24, 0.08]].map(([n, w]) => [n, w, lat(n)]), d = new Uint8Array(N ** 3);
  for (let z = 0, k = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, k++) { let v = 0; for (const [n, w, a] of O) { const c = n / N, X = x * c, Y = y * c, Z = z * c, i = X | 0, j = Y | 0, l = Z | 0, u = sm(X - i), g = sm(Y - j), h = sm(Z - l), at = (p, q, s) => a[((l + s) % n) * n * n + ((j + q) % n) * n + ((i + p) % n)], m = (p, q, t) => p + (q - p) * t; v += w * m(m(m(at(0, 0, 0), at(1, 0, 0), u), m(at(0, 1, 0), at(1, 1, 0), u), g), m(m(at(0, 0, 1), at(1, 0, 1), u), m(at(0, 1, 1), at(1, 1, 1), u), g), h); } d[k] = v * 255; }
  const t3 = new THREE.Data3DTexture(d, N, N, N); t3.format = THREE.RedFormat; t3.minFilter = t3.magFilter = THREE.LinearFilter; t3.wrapS = t3.wrapT = t3.wrapR = THREE.RepeatWrapping; t3.unpackAlignment = 1; t3.needsUpdate = true;
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }), u = { ...G, t3: { value: t3 }, uIn: { value: 1 }, uHole: { value: new THREE.Vector4() }, uBr: { value: new THREE.Vector4(0, 0, -1, 0) }, uAx: { value: new THREE.Vector3(0, -1, 0) }, uInv: { value: new THREE.Matrix4() }, uEye: { value: new THREE.Vector3() }, uKey: { value: new THREE.Vector3(-0.45, 0.62, -0.64).normalize() } };
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false,
    vertexShader: `uniform mat4 uInv; varying vec3 d; void main(){ vec4 w=uInv*vec4(position.xy,1.,1.); d=w.xyz/w.w; gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader: /* glsl */ `precision highp sampler3D; ${NOISE}${SKY} uniform sampler3D t3; uniform float uIn; uniform vec3 uEye,uKey; varying vec3 d;
      uniform vec4 uHole,uBr; uniform vec3 uAx; float den(vec3 p){ float h=(p.y-${BASE}.)/${TOP - BASE}.; if(h<0.||h>1.) return 0.; vec3 w=vec3(uTime*.0012,0.,uTime*.0008); float a=texture(t3,p*.00062+w).r,b=texture(t3,p*.0031-w*2.).r,c=texture(t3,p*.0135).r; float n=a*.62+b*.27+c*.11; float hole=1.,lip=0.; if(uHole.w>.5){ vec3 q=p-uHole.xyz; q-=uAx*dot(q,uAx); float r=length(q)/uHole.w+(b-.5)*.6; hole=smoothstep(.70,1.05,r); lip=exp(-sq((r-1.3)*2.4)); }
        if(uBr.w>.01){ vec3 q=p-uEye; float al=dot(q,uBr.xyz),r=length(q-uBr.xyz*al)/(max(al,0.)*.17+16.)+(b-.5)*.7; hole*=1.-uBr.w*smoothstep(1.1,.25,r)*step(0.,al); lip+=uBr.w*.8*exp(-sq((r-1.2)*2.6)); } // the pointer parts the cloud
        float base=smoothstep(0.,.10,h+(b-.5)*.10); float low=smoothstep(0.,.055,.31+(a-.5)*1.15+(b-.5)*.34+(c-.5)*.11+lip*.05-h)*base*hole; if(h<.52) return low;
        float tops=smoothstep(1.,.45,h-(a-.5)*.9); return smoothstep(.40,.56,n+.14*tops)*tops*smoothstep(.62,.76,h); }
      void main(){ vec3 D=normalize(d-uEye); float a=(${BASE}.-uEye.y)/D.y,b=(${TOP}.-uEye.y)/D.y; float t0=max(min(a,b),14.),t1=min(max(a,b),6500.); if(t1<=t0||uIn<.001){ gl_FragColor=vec4(0.); return; }
        float T=1.,j=fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*floor(mod(uTime*60.,64.)),vec2(.06711056,.00583715)))); vec3 C=vec3(0.); float prev=t0; float span=t1-t0; const int S=${small ? 22 : 36};
        vec3 far=mix(vec3(.020,.040,.062),vec3(.045,.085,.120),smoothstep(-.3,.05,D.y));
        for(int i=0;i<S;i++){ float k=(float(i)+j)/float(S); float t=t0+min(span,3200.)*k*k*(.35+.65*k)*(1.+step(3200.,span)*(span/3200.-1.)*k*k); float ds=max(t-prev,1.); prev=t; vec3 p=uEye+D*t; float e=den(p); if(e<.01) continue;
          float h=(p.y-${BASE}.)/${TOP - BASE}.; float sh=exp(-(den(p+uKey*46.)*1.1+den(p+uKey*130.)*1.2)); float ph=.7+.9*pow(max(dot(D,uKey),0.),6.);
          vec3 c=mix(vec3(.016,.026,.036),vec3(.50,.64,.76)*ph,sh*(h<.52?.30+.70*smoothstep(.02,.40,h):smoothstep(.05,.95,h))); c+=vec3(.30,.19,.10)*exp(-h*9.)*.20; float fc=pow(max(dot(normalize(p-uEye),uFlashDir),0.),4.); c+=uFlash*vec3(.55,.75,1.)*(.18+fc*1.5)*(.35+.65*(1.-sh));
          c=mix(far,c,exp(-t*.00042)); float al=1.-exp(-e*ds*.020); C+=c*al*T; T*=1.-al; if(T<.015) break; }
        gl_FragColor=vec4(C,1.-T)*uIn; }` })); q.frustumCulled = false; sc.add(q);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { ...G, t: { value: rt.texture } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `void main(){ vec4 z=projectionMatrix*vec4(0.,0.,-30.,1.); gl_Position=vec4(position.xy,z.z/z.w,1.); }`, // the march starts each ray at a different depth, in a pattern that evens out over any 3 by 3 pixels: average exactly those nine
    fragmentShader: `uniform sampler2D t; uniform vec2 uRes; void main(){ vec2 q=gl_FragCoord.xy/uRes,e=1./vec2(textureSize(t,0)); vec4 c=vec4(0.); for(int i=-1;i<2;i++) for(int j=-1;j<2;j++) c+=texture2D(t,q+e*vec2(float(i),float(j))); gl_FragColor=c/9.; }` })); m.frustumCulled = false; m.renderOrder = 5;
  return { mesh: m, u, size(w, h) { const k = small ? 0.4 : 0.5; rt.setSize(Math.max(2, Math.round(w * k)), Math.max(2, Math.round(h * k))); },
    march(renderer, c) { if (!m.visible) return; u.uEye.value.copy(c.position); u.uInv.value.copy(c.matrixWorld).multiply(c.projectionMatrixInverse); renderer.setRenderTarget(rt); renderer.render(sc, cam); } };
}

/* The sea: black swell in the storm, a mirror at dawn. Six ripples can live on it at once. */
export function createSea({ small }) {
  const u = { ...G, uRip: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -99, 0)) }, uTip: { value: Array.from({ length: 14 }, () => new THREE.Vector4(0, 0, -99, 0)) }, uTips: { value: 0 }, uPul: { value: new THREE.Vector4(0, 0, -99, 0) }, uPulC: { value: new THREE.Color() } };
  const g = new THREE.BufferGeometry(), pos = [], ix = [], NA = small ? 90 : 150, NR = small ? 70 : 120;
  for (let i = 0; i <= NR; i++) for (let j = 0; j <= NA; j++) { const r = 2 * Math.pow(6500, i / NR) - 2, a = (j / NA) * 6.28318; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); }
  for (let i = 0; i < NR; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + NA + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `uniform float uTime,uStorm; varying vec3 vP; varying float vH;
      float sw(vec2 p,float t){ return sin(p.x*.031+t*.9)*1.5+sin(p.x*.022-p.y*.041+t*1.15)*1.2+sin(p.y*.083+p.x*.05+t*1.7)*.5+sin(p.x*.13-p.y*.11+t*2.2)*.22; }
      void main(){ vec3 p=position; p.xz+=cameraPosition.xz; vH=sw(p.xz,uTime)*uStorm; p.y=${SEA.toFixed(1)}+vH*exp(-length(position.xz)*.0009); vP=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: /* glsl */ `${NOISE}${SKY}${WATER}${HAZE} uniform sampler2D uMirror; uniform vec2 uRes; uniform vec4 uRip[6],uTip[14]; uniform float uTips; uniform vec4 uPul; uniform vec3 uPulC; uniform float uUnder,uHigh,uSlide; varying vec3 vP; varying float vH;
      vec3 mirAt(vec2 u){ vec3 c=texture2D(uMirror,clamp(u,.002,.998)).rgb; return c.r+c.g+c.b<40.?max(c,vec3(0.)):vec3(.04); }
      float hgt(vec2 p,float t){ return fbm(p*.16+vec2(t*.35,t*.1))*1.0+fbm(p*.55-vec2(t*.5,-t*.3))*.34; }
      void main(){ vec3 V=normalize(cameraPosition-vP); float L=distance(cameraPosition,vP); vec2 p=vP.xz+vec2(.7071,-.7071)*uSlide; float t=uTime;
        float e=.12+L*.004; vec2 gr=vec2(hgt(p+vec2(e,0.),t)-hgt(p-vec2(e,0.),t),hgt(p+vec2(0.,e),t)-hgt(p-vec2(0.,e),t))/(2.*e); gr*=(uStorm*1.05+.010);
        gr+=uStorm*vec2(cos(p.x*.031+t*.9)*.05,cos(p.y*.083+p.x*.05+t*1.7)*.05);
        for(int i=0;i<2;i++){ vec2 c=floor(p*(.55+float(i)*.35)),f=fract(p*(.55+float(i)*.35))-.5; float o=h21(c+float(i)*9.); float a=fract(t*.9+o); vec2 q=f-(h22(c)-.5)*.5; float d=length(q); gr+=normalize(q+1e-4)*sin((d-a*.45)*60.)*exp(-sq((d-a*.45)*14.))*(1.-a)*.55*uStorm*exp(-L*.03); }
        float glow=0.; for(int i=0;i<6;i++){ vec4 r=uRip[i]; float age=t-r.z; vec2 q=vP.xz-r.xy; float d=length(q); float w=exp(-sq((d-age*7.)/(1.5+age*.9)))*exp(-age*.42)*r.w*step(0.,age); gr+=normalize(q+1e-4)*sin((d-age*7.)*1.9)*w*.30; glow+=w; }
        if(uTips>.5) for(int i=0;i<14;i++){ vec4 r=uTip[i]; float age=t-r.z; vec2 q=vP.xz-r.xy; float d=length(q),x=d-age*1.9; float w=exp(-sq(x/(.32+age*.42)))*exp(-age*.75)*r.w*step(0.,age); gr+=normalize(q+1e-4)*sin(x*4.6)*w*.55; glow+=w*.9; }
        vec3 N=normalize(vec3(-gr.x,1.,-gr.y));
        if(cameraPosition.y<${SEA.toFixed(1)}-.02&&uUnder>.5){ // the surface from below: a bright window straight up, dark mirror around it
          float up=clamp(dot(-V,vec3(0.,1.,0.))+gr.x*.5,0.,1.); float wn=smoothstep(.55,.80,up); vec3 c=mix(vec3(.004,.05,.07),mix(vec3(.10,.30,.34),vec3(1.25,.90,.52),uDawn),wn)*(1.+gr.y*1.4); c=mix(c,water(-V),1.-exp(-L*.022)); gl_FragColor=vec4(c,1.); return; }
        vec2 uv=gl_FragCoord.xy/uRes; uv.x=1.-uv.x; float ds=1./(1.+L*.012); vec2 off=(viewMatrix*vec4(N.x,0.,N.z,0.)).xy; off=vec2(-off.x,N.z*.6+N.x*.3); vec3 mir=vec3(0.); float blur=uStorm*.05*ds+.0006; for(int i=0;i<4;i++){ float o=(float(i)-1.5); mir+=mirAt(uv+off*(.16*ds+.03)+vec2(0.,o*blur))*.25; }
        mir=mix(mir,skyBase(normalize(reflect(-V,N)*vec3(1.,1.,1.)+vec3(0.,.02,0.)))*.8,uHigh); float F=.03+.97*pow(1.-max(dot(N,V),0.),5.); F=mix(F,min(F*1.25+.30,1.),uDawn); vec3 deep=mix(vec3(.004,.014,.019),vec3(.012,.085,.10),uDawn);
        vec3 c=mix(deep,mir,clamp(F*mix(1.5,1.,uDawn),0.,1.)); vec3 H=normalize(uSun+V); c+=vec3(1.,.6,.25)*pow(max(dot(N,H),0.),500.)*3.*uDawn;
        float foam=smoothstep(1.7,3.1,vH+fbm(p*.4+t*.2)*1.6)*uStorm; c+=foam*fbm(p*1.7)*vec3(.12,.17,.19); c+=uFlash*vec3(.10,.15,.18)*(F+.25); c+=glow*vec3(.30,.42,.38)*uDawn*.22;
        { float age=t-uPul.z; if(age>0.&&age<5.){ float d=length(vP.xz-uPul.xy)+(fbm(p*.3)-.5)*3.,a=uPul.w*exp(-age*.95); float e=1.2+age*3.; c+=uPulC*a*(exp(-sq((d-age*36.)/e))+.45*exp(-sq((d-age*25.)/e))+.10*smoothstep(age*36.,0.,d)*exp(-age*1.5)); } } // a ring of light running out over the water
        gl_FragColor=vec4(haze(c,vP),1.); }` }));
  m.frustumCulled = false; let k = 0, j = 0;
  return { mesh: m, u, pulse(x, z, amp, r, g, b) { u.uPul.value.set(x, z, G.uTime.value, amp); u.uPulC.value.setRGB(r, g, b); }, ripple(x, z, amp = 1) { u.uRip.value[k++ % 6].set(x, z, G.uTime.value, amp); }, tip(x, z, amp = 1) { u.uTip.value[j++ % 14].set(x, z, G.uTime.value, amp); u.uTips.value = 1; } };
}

/* The moment she hits the water. Every droplet's place is a function of scroll, so it can be scrubbed and stopped mid-air. */
export function createSplash(n) {
  const r = seeded(77), a = [], b = [];
  for (let i = 0; i < n; i++) { const ang = r() * 6.283, crown = r() < 0.72, el = crown ? 0.9 + r() * 0.38 : 1.35 + r() * 0.2, v = crown ? 9 + r() * 16 : 14 + r() * 22; a.push(Math.cos(ang) * Math.cos(el) * v, Math.sin(el) * v, Math.sin(ang) * Math.cos(el) * v, r()); b.push(Math.cos(ang) * (1 + r()), Math.sin(ang) * (1 + r()), 0.03 + Math.pow(r(), 5) * 0.26); }
  const u = { ...G, uT: { value: -1 }, uAt: { value: new THREE.Vector3() }, uBub: { value: 0 }, uBird: { value: new THREE.Vector3() } };
  const frag = `${DISC} uniform sampler2D uMirror; uniform float uDawn,uFlash; varying vec2 q; varying vec4 clip; varying float al; void main(){ float r=length(q); if(r>1.) discard; float z=sqrt(1.-r*r); vec3 c=texture2D(uMirror,clamp(clip.xy/clip.w*vec2(-.5,.5)+.5+q*(1.-z)*.5,.01,.99)).rgb*1.3+vec3(.12,.24,.29)*(.12+(1.-z))+uFlash*.3+pow(max(1.-length(q-vec2(-.3,.4))*2.4,0.),3.)*1.4; gl_FragColor=vec4(c,al*disc(q)); }`;
  const m = new THREE.Mesh(quads(n, [["a", a, 4], ["b", b, 3]]), new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 a; attribute vec3 b; uniform float uT; uniform vec3 uAt; varying vec2 q; varying vec4 clip; varying float al; void main(){ q=position.xy; float t=uT-a.w*.18; vec3 p=uAt+vec3(b.x,0.,b.y)+a.xyz*t+vec3(0.,-9.*t*t,0.); al=step(0.,t)*step(${SEA.toFixed(1)}-.4,p.y)*.92; vec4 v=viewMatrix*vec4(p,1.); vec2 vel=(viewMatrix*vec4(a.xyz+vec3(0.,-18.*t,0.),0.)).xy; vec2 d=normalize(vel+1e-4); vec2 s=vec2(position.x,position.y*(1.+length(vel)*.07)); v.xy+=(s.y*d+s.x*vec2(-d.y,d.x))*b.z; gl_Position=projectionMatrix*v; clip=gl_Position; if(al<.01) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: frag }));
  m.frustumCulled = false; m.renderOrder = 7;
  // silver bubbles that trail her under water
  const c = []; for (let i = 0; i < n; i++) c.push(r() - 0.5, r(), r() - 0.5, r());
  const bub = new THREE.Mesh(quads(n, [["a", c, 4]]), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 a; uniform float uTime,uBub; uniform vec3 uAt,uBird; varying vec2 q; varying float al; void main(){ q=position.xy; float h=fract(a.y+uTime*.035*(1.+a.w)); vec3 top=vec3(uAt.x,${SEA.toFixed(1)},uAt.z); vec3 p=mix(uBird,top,h)+vec3(a.x,0.,a.z)*(2.+h*20.)*(.4+a.w)+vec3(sin(uTime*2.+a.w*40.)*.3,0.,cos(uTime*1.7+a.w*31.)*.3); al=uBub*(1.-h*.6)*step(a.w,uBub+.05); vec4 v=viewMatrix*vec4(p,1.); al*=smoothstep(1.,5.,-v.z)*exp(v.z*.022)*step(p.y,${SEA.toFixed(1)}-.45); v.xy+=position.xy*(.03+pow(a.w,4.)*.30); gl_Position=projectionMatrix*v; if(al<.01) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: `${NOISE} uniform float uDawn; varying vec2 q; varying float al; void main(){ float r=length(q); if(r>1.) discard; float rim=smoothstep(.45,.95,r)*(1.-smoothstep(.95,1.,r)); gl_FragColor=vec4(mix(vec3(.35,.75,.8),vec3(1.,.85,.6),uDawn*.6)*(rim*.8+sq(max(1.-length(q-vec2(-.35,.4))*2.6,0.))*1.5)*al,1.); }` }));
  bub.frustumCulled = false; bub.renderOrder = 7;
  return { mesh: m, bubbles: bub, u };
}

/* Water thrown up by a wingtip drawn along the surface. She flies a circle there, so each drop knows where it left the tip. */
export function createSpray(n) {
  const r = seeded(31), a = [], b = []; for (let i = 0; i < n; i++) { a.push(r(), r(), r(), r()); b.push(0.03 + Math.pow(r(), 3) * 0.15); }
  const u = { ...G, uAt: { value: new THREE.Vector3() }, uVel: { value: new THREE.Vector3(1, 0, 0) }, uOn: { value: 0 } };
  const m = new THREE.Mesh(quads(n, [["a", a, 4], ["b", b, 1]]), new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 a; attribute float b; uniform float uTime,uOn; uniform vec3 uAt,uVel; varying vec2 q; varying float al; void main(){ q=position.xy; float life=.5+.7*a.w,t=fract(uTime/life+a.x)*life; vec2 f=normalize(uVel.xz),e=vec2(-f.y,f.x); vec3 p=vec3(uAt.x-uVel.x*t,${SEA.toFixed(1)},uAt.z-uVel.z*t); vec3 w=vec3(f.x,0.,f.y)*(1.+a.y*5.)+vec3(e.x,0.,e.y)*(a.z-.35)*4.; w.y=1.6+a.y*a.w*6.5; p+=w*t; p.y-=4.9*t*t; al=uOn*step(${SEA.toFixed(1)}-.05,p.y)*(1.-t/life*.6); vec4 v=viewMatrix*vec4(p,1.); vec2 d=(viewMatrix*vec4(w-vec3(0.,9.8*t,0.),0.)).xy; float L=length(d); d/=L+1e-4; vec2 s=vec2(position.x,position.y*(1.+L*.16)); v.xy+=(s.y*d+s.x*vec2(-d.y,d.x))*b; gl_Position=projectionMatrix*v; if(al<.01) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: `${DISC} varying vec2 q; varying float al; void main(){ float h=max(1.-length(q-vec2(-.25,.35))*1.7,0.); gl_FragColor=vec4(mix(vec3(.62,.60,.52),vec3(1.7,1.35,.95),h),al*disc(q)*.85); }` }));
  m.frustumCulled = false; m.renderOrder = 7; return { mesh: m, u };
}

/* The water itself, from inside: fills the background and sends down shafts of light. */
export function createDeep() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.ShaderMaterial({ uniforms: { ...G }, side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: `varying vec3 d; void main(){ d=position; gl_Position=(projectionMatrix*viewMatrix*vec4(cameraPosition+position*1000.,1.)).xyww; }`,
    fragmentShader: `${NOISE} uniform float uTime,uDawn; ${WATER} varying vec3 d; void main(){ gl_FragColor=vec4(water(normalize(d)),1.); }` }));
  m.frustumCulled = false; m.renderOrder = -10; return m;
}

/* A burst of cloud where she goes through it: soft puffs thrown out in a ring. way 1 rises off the top; way 0 is the torn cloud that streams back off her while she is inside. */
export function createPuffs(n, way) {
  const r = seeded(way > 0 ? 5 : 9), a = []; for (let i = 0; i < n; i++) a.push(r() * 6.283, r(), r(), r());
  const u = { ...G, uT: { value: -1 }, uAt: { value: new THREE.Vector3() }, uDir: { value: new THREE.Vector3(0, -1, 0) } };
  const m = new THREE.Mesh(quads(n, [["a", a, 4]]), new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    vertexShader: way ? `attribute vec4 a; uniform float uT; uniform vec3 uAt; varying vec2 q; varying float al,sd; void main(){ q=position.xy; sd=a.z*37.; float t=max(uT-a.w*.12,0.),e=1.-exp(-t*1.7); float R=2.+a.y*5.+(18.+a.z*60.)*e; vec3 p=uAt+vec3(cos(a.x)*R,${way.toFixed(1)}*(a.w*15.*e+1.),sin(a.x)*R); al=smoothstep(0.,.45,t)*exp(-t*1.05)*.95; vec4 v=viewMatrix*vec4(p,1.); al*=smoothstep(3.,16.,-v.z); float w=a.x+t*(a.y-.5)*.8; v.xy+=mat2(cos(w),sin(w),-sin(w),cos(w))*position.xy*(5.+a.w*13.)*(.5+1.7*e); gl_Position=projectionMatrix*v; if(al<.006) gl_Position=vec4(2.,2.,2.,1.); }`
      : `attribute vec4 a; uniform float uT,uTime; uniform vec3 uAt,uDir; varying vec2 q; varying float al,sd; void main(){ q=position.xy; sd=a.z*37.; float t=fract(uTime*(1.1+a.z*.7)+a.w); vec3 X=normalize(cross(uDir,vec3(0.,1.,.01))),Y=cross(X,uDir); float R=1.2+(3.+a.y*15.)*pow(t,.7); vec3 p=uAt+uDir*(5.-t*44.)+(X*cos(a.x)+Y*sin(a.x))*R; al=uT*smoothstep(0.,.12,t)*(1.-smoothstep(.6,1.,t))*.85; vec4 v=viewMatrix*vec4(p,1.); al*=smoothstep(1.5,9.,-v.z); vec2 d=(viewMatrix*vec4(uDir,0.)).xy; float L=length(d); d/=L+1e-4; vec2 s=position.xy*(.9+t*(3.+a.w*5.)); s.y*=1.+L*1.6; v.xy+=s.y*d+s.x*vec2(-d.y,d.x); gl_Position=projectionMatrix*v; if(al<.006) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: `${NOISE} uniform float uFlash; varying vec2 q; varying float al,sd; void main(){ float n=fbm(q*1.7+sd),r=length(q)+(n-.5)*1.1; float k=smoothstep(.95,.15,r)*al; if(k<.004) discard; gl_FragColor=vec4(mix(vec3(.10,.15,.21),vec3(.92,1.04,1.14),smoothstep(.30,.72,n))+uFlash*.4,k); }` }));
  m.frustumCulled = false; m.renderOrder = 6; return { mesh: m, u };
}
