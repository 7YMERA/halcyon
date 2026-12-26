import * as THREE from "three";
import { G, NOISE, clamp01, smooth } from "./glsl.js";

/* The joins. For a stretch of scroll both worlds are alive at once: `a` is the one being left, `b` the one ahead,
   and one thing from the story carries the eye across. At the end of each window b has caught up with the scroll, so nothing jumps. */
export const DROP = 1, TRAIN = 2, WING = 3, RIPPLE = 4;
const WINDOWS = [
  { mode: DROP, from: 0.15, to: 0.3, a: [0.15, 0.183], b: [0.287, 0.3] }, // a raindrop with Kuala Lumpur upside down in it
  { mode: TRAIN, from: 0.405, to: 0.46, a: [0.405, 0.411], b: [0.449, 0.46] }, // the train goes past, with the railway in its windows
  { mode: WING, from: 0.815, to: 0.86, a: [0.815, 0.823], b: [0.845, 0.86] }, // her wing brushes the lens
  { mode: RIPPLE, from: 0.893, to: 0.918, a: [0.893, 0.897], b: [0.913, 0.918] }, // a gong is struck
];
export function transit(p) { for (const w of WINDOWS) if (p > w.from && p < w.to) { const t = (p - w.from) / (w.to - w.from), l = (r, k) => r[0] + (r[1] - r[0]) * k; return { mode: w.mode, t, a: l(w.a, t), b: l(w.b, t) }; } return null; }

export const mixU = { ...G, tA: { value: null }, tB: { value: null }, tO: { value: null }, uMode: { value: 0 }, uT: { value: 0 }, uAsp: { value: 1 }, uEdge: { value: 0 }, uO: { value: new THREE.Vector2(0.5, 0.5) } };
export const mixF = /* glsl */ `${NOISE}
  uniform sampler2D tA,tB,tO; uniform float uMode,uT,uAsp,uEdge,uTime; uniform vec2 uO,uRes; varying vec2 v;
  vec3 ok(vec3 c){ return c.r+c.g+c.b<1e4?max(c,vec3(0.)):vec3(0.); }
  vec3 A(vec2 q){ return ok(texture2D(tA,clamp(q,.001,.999)).rgb); }
  vec3 B(vec2 q){ q=abs(q); q=1.-abs(1.-q); return ok(texture2D(tB,clamp(q,.001,.999)).rgb); }
  vec2 rot(vec2 p,float a){ float c=cos(a),s=sin(a); return vec2(c*p.x-s*p.y,s*p.x+c*p.y); }

  // ---- water: a lens that holds the world upside down
  vec3 bead(vec2 n,float r,vec3 behind){ float q=min(length(n),1.); vec2 o=-n*.5*(1.+.35*q*q*q); vec3 c=B(.5+o); c*=1.-.72*smoothstep(.72,1.,q); c+=vec3(.75,.92,1.)*exp(-dot(n-vec2(-.38,.46),n-vec2(-.38,.46))*70.)*1.2+vec3(.35,.5,.6)*smoothstep(.62,.95,q)*max(-n.y,0.)*.5; return mix(behind,c,smoothstep(1.,1.-r,q)); }
  vec3 drop(){
    float t=uT,far=length(vec2(uAsp,1.))*.5; vec2 P=(v-.5)*vec2(uAsp,1.); vec3 c=A(v+(v-.5)*-.10*t*t);
    for(int i=0;i<5;i++){ float z=fract(float(i)*.2+t*1.7),k=mix(11.,1.1,z); vec2 g=P*k+float(i)*7.3,id=floor(g),f=fract(g)-.5; float h=h21(id+float(i)*31.); if(h>.72&&length(id-float(i)*7.3)>.8){ vec2 j=(h22(id)-.5)*.5; float r=.07+.10*fract(h*37.); vec2 n=(f-j)/r; float show=smoothstep(0.,.3,z)*smoothstep(1.,.86,z)*smoothstep(0.,.12,t); if(length(n)<1.) c=mix(c,bead(n,.12+z*.1,c),show); } }
    float R=.012*pow(far*1.16/.012,pow(t,.82)); vec2 C=vec2(sin(t*5.)*.05,.16)*(1.-smoothstep(.2,.85,t)); vec2 d=P-C; float an=atan(d.y,d.x); R*=1.+(.035*sin(an*2.+uTime*3.1)+.018*sin(an*3.-uTime*4.3))*(1.-t);
    vec2 n=d/R; float q=length(n),s=smoothstep(.62,1.,t),px=2.5/uRes.y/R; if(q>1.+px) return c;
    vec2 o=mix(n*.5*vec2(1.,1.)*(1.+.42*pow(q,5.)),P,s); o=rot(o,3.14159*(1.-smoothstep(.42,.92,t))); vec2 u=o/mix(vec2(1.),vec2(uAsp,1.),s); float ds=.035*q*q*(1.-s);
    vec3 w=vec3(B(.5+u*(1.-ds)).r,B(.5+u).g,B(.5+u*(1.+ds)).b); float e=1.-s;
    w*=1.-.8*e*smoothstep(.74,1.,q); w+=e*(vec3(.8,.95,1.)*(exp(-dot(n-vec2(-.42,.5),n-vec2(-.42,.5))*150.)*2.2+exp(-dot(n-vec2(-.42,.5),n-vec2(-.42,.5))*22.)*.16+exp(-dot(n-vec2(.55,-.56),n-vec2(.55,-.56))*260.)*.8)+vec3(.35,.55,.7)*pow(q,9.)*.55*(.5-.5*n.y));
    return mix(c,w,smoothstep(1.+px,1.-px,q)); }

  // ---- the train: whatever is behind its nose is already the next scene
  vec3 train(){ float e=smoothstep(.0,.25,uT)*smoothstep(1.,.75,uT)*.006; vec4 o=vec4(0.); for(int i=0;i<6;i++) o+=texture2D(tO,v+vec2((float(i)-2.5)*e,0.)); o/=6.; o.rgb=ok(o.rgb); vec3 c=v.x<uEdge?B(v):A(v); return c*(1.-clamp(o.a,0.,1.))+o.rgb; }

  // ---- her wing: eleven primaries on one shoulder, below the frame
  vec3 wing(){
    vec2 P=vec2((v.x-.5)*uAsp,v.y+.78); float r=length(P),th=atan(P.x,P.y); th+=.10*sq(r-.8); float hw=.66,span=atan(uAsp*.5/.78)+hw+.42,phi=mix(-span,span,uT); vec3 c=th<phi?B(v):A(v); float fl=.02*sin(uTime*7.);
    float sh=0.; for(int i=0;i<13;i++){ float k=float(i)/12.,a=phi+hw*(1.-2.*k)+fl*(1.-k),L=2.02+.36*sin(k*2.6+.2)-.22*k; float x=(th-a)*r,l=r/L; float W=(.115+.03*k)*pow(max(1.-pow(clamp(l,0.,1.),9.),0.),.6); float u=x/max(W,1e-3); if(l>1.) continue;
      if(abs(u)<1.){ float n1=vn(vec2(l*26.,k*40.)),barb=.5+.5*sin((l*190.-abs(u)*26.)+n1*3.);
        vec3 blue=mix(vec3(.004,.36,.60),vec3(.002,.11,.34),.35+.65*smoothstep(.2,1.,abs(u))),white=vec3(.86,.80,.70),dark=vec3(.010,.011,.016); float m=l+(n1-.5)*.05; vec3 f=mix(blue,white,smoothstep(.56,.60,m)*(u>.35?.35:1.)); f=mix(f,dark,smoothstep(.75,.80,m+.02*u));
        float curve=sqrt(max(1.-u*u*.8,0.)),lit=.42+.75*curve*(.6+.4*sin(u*1.4+.7)); f*=lit*(.76+.24*barb)*(.82+.30*vn(vec2(l*9.+k*30.,u*2.))); f+=vec3(1.,.62,.30)*pow(max(1.-abs(u+.55)*2.2,0.),3.)*.16; f=mix(f,f*.35+vec3(.10,.07,.05),smoothstep(.045,.02,abs(u))); f*=mix(1.,.42,smoothstep(.55,1.,u)); // shaft, and the shadow of the feather on top
        f*=1.25-.35*smoothstep(1.4,.7,r); c=f*1.35; break; }
      sh=max(sh,smoothstep(1.9,1.,abs(u))); }
    return c; }

  // ---- a struck gong: rings of bent light run out from it
  vec3 ripple(){ vec2 d=(v-uO)*vec2(uAsp,1.); float r=length(d),R=uT*uT*.4+uT*(length(vec2(uAsp,1.))*1.02-.2)-.02; vec2 n=d/max(r,1e-3)/vec2(uAsp,1.); float x=r-R,fade=smoothstep(0.,.08,uT)*smoothstep(1.,.8,uT); float w=sin(x*46.)*exp(-abs(x)*(x>0.?16.:5.))*fade; vec2 u=v-n*w*.05; vec3 c=x<0.?B(u):A(u); float crest=pow(max(sin(x*46.+.9),0.),7.)*exp(-abs(x)*(x>0.?20.:7.))*fade; return c+vec3(1.,.66,.26)*crest*.75+vec3(1.,.8,.5)*exp(-abs(x)*110.)*fade*.9; }

  void main(){ vec3 c=uMode<1.5?drop():uMode<2.5?train():uMode<3.5?wing():ripple(); gl_FragColor=vec4(c,1.); }`;

/** The train of the railway stop again, side on and close to the lens, with nothing behind its windows. */
export function createPass(env) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(16, 1, 1, 60), rake = new THREE.Group(), cut = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.2), trim = new THREE.Plane(new THREE.Vector3(0, 0, 1), -1.27), key = new THREE.DirectionalLight(0xbfdcf0, 2.6), warm = new THREE.DirectionalLight(0xffc890, 1.1); key.position.set(-4, 7, 9); warm.position.set(6, -1, 6);
  scene.add(rake, key, warm); scene.environment = env; scene.environmentIntensity = 1.7; let ready = false; const H = 3.05, NOSE = 18.3, LEN = 64.6, z = 1.45;
  return { scene, cam, get ready() { return ready; },
    build(lead, mid) { const mats = new Map(), skin = (o) => { const h = o.clone(); const drop = []; h.traverse((m) => { if (!m.isMesh) return; if (/glass|lining|cabin|seat|floor|dark|cloth|skin/.test(m.material.name)) { drop.push(m); return; } if (!mats.has(m.material)) { const c = m.material.clone(); c.clippingPlanes = [m.material.name === "black" ? trim : cut]; /* the passengers' hair shares the black of the window frames */ c.side = THREE.DoubleSide; mats.set(m.material, c); } m.material = mats.get(m.material); m.frustumCulled = false; }); drop.forEach((m) => m.removeFromParent()); return h; };
      const put = (o, x, flip) => { const g = new THREE.Group(); g.add(skin(o)); g.position.x = x; if (flip) g.rotation.y = Math.PI; rake.add(g); }; put(lead, 0); put(mid, -21.4); put(lead, -21.8, true); ready = true; },
    /** returns where the nose is across the screen, 0 to 1 */
    set(t, asp) { const d = H / 2 / Math.tan((8 * Math.PI) / 180), half = (H / 2) * asp; cam.aspect = asp; cam.position.set(0, 2.12, z + d); cam.lookAt(0, 2.12, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); const x = -half - 4 + t * (LEN + 2 * half + 6); rake.position.x = x - NOSE - 2.7; return 0.5 + (x - 4.1) / (2 * half); } };
}
