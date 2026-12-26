import * as THREE from "three";
import { G, NOISE } from "./glsl.js";

/* What the glass of the camera sees when water touches it. DROP: one raindrop, slowed right down, rolls over the lens with
   the scene upside down in it. SPLIT: the lens sits in the surface, so the air (tA) and the water (tB) are in one picture. */
export const DROP = 1, SPLIT = 2, WET = 3;
export const mixU = { ...G, tA: { value: null }, tB: { value: null }, uMode: { value: 0 }, uT: { value: 0 }, uAsp: { value: 1 }, uLine: { value: 0 }, uWet: { value: 0 }, uEx: { value: new THREE.Vector2(1, 1) } };
export const mixF = /* glsl */ `${NOISE}
  uniform sampler2D tA,tB; uniform float uMode,uT,uAsp,uLine,uWet,uTime; uniform vec2 uRes,uEx; varying vec2 v;
  vec3 ok(vec3 c){ return c.r+c.g+c.b<1e4?max(c,vec3(0.)):vec3(0.); }
  vec2 fold(vec2 q){ q=abs(q); q=1.-abs(1.-q); return clamp(q,.001,.999); }
  vec3 A(vec2 q){ return ok(texture2D(tA,fold(q)).rgb)*uEx.x; }
  vec3 B(vec2 q){ return ok(texture2D(tB,fold(q)).rgb)*uEx.y; }
  vec2 rot(vec2 p,float a){ float c=cos(a),s=sin(a); return vec2(c*p.x-s*p.y,s*p.x+c*p.y); }
  vec3 drop(){
    float t=uT,far=length(vec2(uAsp,1.))*.5; vec2 P=(v-.5)*vec2(uAsp,1.); vec3 c=A(v);
    float R=.02*pow(far*1.2/.02,pow(t,.8)); vec2 C=vec2(.20+sin(t*4.)*.05,.30)*(1.-smoothstep(.1,.85,t)); vec2 d=P-C; float an=atan(d.y,d.x); R*=1.+(.04*sin(an*2.+uTime*2.1)+.02*sin(an*3.-uTime*3.1))*(1.-t);
    vec2 n=d/R; float q=length(n),s=smoothstep(.62,1.,t),px=2.5/uRes.y/R; if(q>1.+px) return c;
    vec2 o=mix(n*.5*(1.+.42*pow(q,5.)),P,s); o=rot(o,3.14159*(1.-smoothstep(.42,.94,t))); vec2 u=o/mix(vec2(1.),vec2(uAsp,1.),s); float ds=.035*q*q*(1.-s);
    vec3 w=vec3(A(.5+u*(1.-ds)).r,A(.5+u).g,A(.5+u*(1.+ds)).b); float e=1.-s;
    w*=1.-.8*e*smoothstep(.74,1.,q); w+=e*(vec3(.8,.95,1.)*(exp(-dot(n-vec2(-.42,.5),n-vec2(-.42,.5))*150.)*2.2+exp(-dot(n-vec2(-.42,.5),n-vec2(-.42,.5))*22.)*.16+exp(-dot(n-vec2(.55,-.56),n-vec2(.55,-.56))*260.)*.8)+vec3(.35,.55,.7)*pow(q,9.)*.55*(.5-.5*n.y));
    return mix(c,w,smoothstep(1.+px,1.-px,q)); }
  // beads left on the glass, sliding down and drying
  vec2 beads(vec2 p){ vec2 o=vec2(0.); for(int i=0;i<2;i++){ float k=5.+float(i)*6.; vec2 g=p*k; g.y+=uTime*.10*float(i+1); vec2 id=floor(g),f=fract(g)-.5; float h=h21(id+float(i)*17.); vec2 j=(h22(id+3.)-.5)*.5; float r=(.05+.15*fract(h*31.))*uWet; vec2 n=(f-j)/max(r,.001); n.y*=.8; if(h>.80&&dot(n,n)<1.) o=-n*(.25+dot(n,n)*.6)*r/k*3.2; } return o; }
  vec3 split(){
    float T=uTime,L=uLine+.016*sin(v.x*5.*uAsp+T*1.7)+.007*sin(v.x*13.*uAsp-T*2.6)+.004*sin(v.x*31.+T*4.),d=v.y-L; vec2 w=beads(vec2(v.x*uAsp,v.y))/vec2(uAsp,1.);
    vec3 up=A(v+w); float m=smoothstep(.030,0.,abs(d)); vec3 dn=B(v+vec2(0.,-.05*smoothstep(-.09,0.,d)));
    vec3 c=mix(dn,up,smoothstep(-.0016,.0016,d)); float lip=smoothstep(-.020,-.004,d)*smoothstep(.004,-.002,d); // the thick edge of the water: dark above, light caught below
    c=mix(c,B(vec2(v.x,L-.12-d*5.))*.55+A(vec2(v.x,L+.10+d*4.))*.5,lip*.85); c+=vec3(1.,.93,.78)*exp(-abs(d+.0035)*620.)*.55; c*=1.-.45*smoothstep(.010,.001,d)*step(0.,d); return c; }
  void main(){ gl_FragColor=vec4(uMode<1.5?drop():uMode<2.5?split():A(v+beads(vec2(v.x*uAsp,v.y))/vec2(uAsp,1.)),1.); }`;
