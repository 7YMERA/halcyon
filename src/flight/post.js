import * as THREE from "three";
import { G, NOISE } from "./glsl.js";
import { mixU, mixF } from "./lens.js";

/* The lens: bloom, zoom blur with split colour (for warps), clouds of white, water, grain, and one tone curve for everything. */
export function createPost(renderer, { small }) {
  const type = THREE.HalfFloatType, main = new THREE.WebGLRenderTarget(4, 4, { type, samples: small ? 0 : 4 }), mirror = new THREE.WebGLRenderTarget(4, 4, { type, samples: small ? 0 : 4 });
  const next = new THREE.WebGLRenderTarget(4, 4, { type, samples: small ? 0 : 4 }), mixed = new THREE.WebGLRenderTarget(4, 4, { type, depthBuffer: false }); mixU.tA.value = main.texture; mixU.tB.value = next.texture;
  main.depthTexture = new THREE.DepthTexture(4, 4); const soft = new THREE.WebGLRenderTarget(4, 4, { type, depthBuffer: false });
  const LV = small ? 4 : 5, down = [], up = []; for (let i = 0; i < LV; i++) { down.push(new THREE.WebGLRenderTarget(4, 4, { type, depthBuffer: false })); up.push(new THREE.WebGLRenderTarget(4, 4, { type, depthBuffer: false })); }
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; sc.add(quad);
  const V = "varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }", mk = (f, u) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false });
  const dn = mk("uniform sampler2D t; uniform vec2 px; uniform float first,soft; varying vec2 v; vec3 s(vec2 o){ vec3 c=texture2D(t,v+o*px).rgb; return c.r+c.g+c.b<1e4?min(c,vec3(24.)):vec3(0.); } void main(){ vec3 c=s(vec2(0.))*4.+s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)); c/=8.; if(first>.5){ float l=max(c.r,max(c.g,c.b)); c*=max(smoothstep(.55,1.5,l),soft); } gl_FragColor=vec4(c,1.); }", { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 }, soft: { value: 0 } });
  const us = mk("uniform sampler2D t,b; uniform vec2 px; varying vec2 v; void main(){ vec3 c=texture2D(t,v+px*vec2(-1.,0.)).rgb+texture2D(t,v+px*vec2(1.,0.)).rgb+texture2D(t,v+px*vec2(0.,-1.)).rgb+texture2D(t,v+px*vec2(0.,1.)).rgb; gl_FragColor=vec4(c*.25*.86+texture2D(b,v).rgb,1.); }", { t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() } });
  const u = { ...G, t: { value: main.texture }, b: { value: up[0].texture }, uWarp: { value: 0 }, uC: { value: new THREE.Vector2(0.5, 0.5) }, uWhite: { value: 0 }, uWhiteC: { value: new THREE.Color(0.1, 0.15, 0.19) }, uExp: { value: 1 }, uSoft: { value: 0 }, uBlack: { value: 0 }, uAsp: { value: 1 }, uDrop: { value: new THREE.Vector4(0, 0, 0.02, 0.02) }, uDropA: { value: new THREE.Vector2() }, tz: { value: main.depthTexture }, uFlare: { value: new THREE.Vector3() } };
  const out = mk(`${NOISE} uniform sampler2D t,b; uniform float uWarp,uWhite,uExp,uSoft,uBlack,uTime,uUnder,uAsp,uStill; uniform vec2 uC,uRes,uDropA; uniform vec4 uDrop; uniform sampler2D tz; uniform vec3 uFlare;
    float disc(vec2 p,vec2 c,float r,float s){ return smoothstep(r,r-s,length((p-c)*vec2(uAsp,1.))); } uniform vec3 uWhiteC; varying vec2 v;
    vec3 aces(vec3 x){ x*=.62; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
    void main(){ vec2 uv=v; uv+=uUnder*vec2(sin(v.y*14.+uTime*1.1),cos(v.x*11.+uTime*.9))*.0022; 
      float wet=0.,edge=0.; if(uDropA.y>.01){ // the pointer is a drop of water: it holds the whole view, small and upside down, as a real one does
        vec2 q=(v-uDrop.xy)*vec2(uAsp,1.); float ca=cos(uDropA.x),sa=sin(uDropA.x); q=vec2(ca*q.x+sa*q.y,-sa*q.x+ca*q.y)/uDrop.zw; float l=length(q); if(l<1.){ wet=smoothstep(1.,.93,l)*uDropA.y; edge=l; vec2 n=q*uDrop.zw; n=vec2(ca*n.x-sa*n.y,sa*n.x+ca*n.y)/vec2(uAsp,1.); uv=mix(uv,clamp(uDrop.xy-n*(3.2+9.*l*l*l),.002,.998),wet); } }
      vec2 d=uv-uC; float r=length(d*vec2(uAsp,1.)); vec3 c;
      float w=uWarp*smoothstep(.04,.75,r)+.0011*smoothstep(.35,1.,r);
      if(w>.0004){ c=vec3(0.); vec3 k=vec3(0.); float j=h21(gl_FragCoord.xy+fract(uTime)*91.); for(int i=0;i<12;i++){ float f=(float(i)+j)/12.; vec3 q=clamp(vec3(1.-abs(f-.0)*1.6,1.-abs(f-.5)*2.4,1.-abs(f-1.)*1.6),0.,1.)+.08; c+=texture2D(t,uv-d*w*(f*2.-.7)).rgb*q; k+=q; } c/=k; } else c=texture2D(t,uv).rgb;
      if(!(c.r+c.g+c.b<1e4)) c=vec3(0.);
      vec3 bl=texture2D(b,uv).rgb; c=mix(c,bl*.34,uSoft); c+=bl*.085*(1.-uSoft); 
      if(uFlare.z>.01){ // the sun in the lens: a streak and a few ghosts, only while nothing stands in front of it
        float o=0.; for(int i=0;i<5;i++){ vec2 q=uFlare.xy+vec2(float(i-2)*.004,float(i-2)*.003); o+=step(.99995,texture2D(tz,clamp(q,.001,.999)).r)*.2; } o*=uFlare.z; if(o>.0){ vec2 s=(v-uFlare.xy)*vec2(uAsp,1.),ax=vec2(.5)-uFlare.xy; float n=length(s);
          c+=o*(vec3(1.,.62,.30)*(.30*exp(-n*6.)+.34*exp(-abs(s.y)*120.)*exp(-abs(s.x)*2.6))+vec3(1.,.55,.22)*disc(v,uFlare.xy+ax*.55,.026,.02)*.10+vec3(.35,.80,.78)*disc(v,uFlare.xy+ax*1.25,.055,.012)*.045+vec3(1.,.70,.35)*disc(v,uFlare.xy+ax*1.7,.10,.02)*.04+vec3(.45,.85,.80)*disc(v,uFlare.xy+ax*2.15,.034,.01)*.06); } }
      c=mix(c,uWhiteC,uWhite); c*=uExp; c*=1.-smoothstep(.35,1.25,r)*.42;
      c*=mix(1.,1.28-.62*smoothstep(.62,1.,edge),wet); c=aces(c);

      c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c)); c+=(h21(gl_FragCoord.xy+fract(uTime*7.)*117.)-.5)*.026; gl_FragColor=vec4(c*(1.-uBlack),1.); }`, u);
  // focus: a disc of samples, wide where a thing is far from the plane she (or a model) is in. Nothing sharp smears over what is behind it
  const fu = { t: { value: null }, z: { value: main.depthTexture }, uF: { value: new THREE.Vector4(10, 0, 0.35, 14000) }, uAsp: u.uAsp }, foc = mk(`uniform sampler2D t,z; uniform vec4 uF; uniform float uAsp; varying vec2 v;
    float dist(vec2 p){ float d=texture2D(z,p).r; return uF.z*uF.w/(uF.w-d*(uF.w-uF.z)); } float coc(float d){ return uF.y*clamp(abs(uF.x/d-1.)*1.25-.3,0.,1.); }
    void main(){ float d0=dist(v),c0=coc(d0); vec3 c=texture2D(t,v).rgb; if(!(c.r+c.g+c.b<1e4)) c=vec3(0.); float n=1.; vec3 a=min(c,vec3(12.)); const float R=.0105; for(int i=1;i<${small ? 14 : 30};i++){ float f=sqrt(float(i)/${small ? 14 : 30}.),g=float(i)*2.39996; vec2 p=v+vec2(cos(g)/uAsp,sin(g))*f*R; float d=dist(p),k=coc(d); if(d>d0) k=min(k,c0*2.); float w=smoothstep(f-.18,f+.02,k)*step(.001,k); vec3 s=min(texture2D(t,p).rgb,vec3(12.)); if(!(s.r+s.g+s.b<1e4)) s=vec3(0.); a+=mix(a/n,s,w); n+=1.; } gl_FragColor=vec4(a/n,1.); }`, fu);
  const mix = mk(mixF, mixU), pass = (m, rt) => { quad.material = m; renderer.setRenderTarget(rt); renderer.render(sc, cam); };
  return { main, mirror, next, u, focus: fu.uF.value,
    size(w, h) { main.setSize(w, h); mirror.setSize(w >> 1, h >> 1); [next, mixed, soft].forEach((r) => r.setSize(w, h)); mixU.uAsp.value = w / h; let a = w >> 1, b = h >> 1; for (let i = 0; i < LV; i++) { down[i].setSize(Math.max(2, a), Math.max(2, b)); up[i].setSize(Math.max(2, a), Math.max(2, b)); a >>= 1; b >>= 1; } G.uRes.value.set(w, h); u.uAsp.value = w / h; },
    render(two) { if (two) pass(mix, mixed); let s = two ? mixed : main; if (fu.uF.value.y > 0.01) { fu.t.value = s.texture; pass(foc, soft); s = soft; } u.t.value = s.texture; dn.uniforms.soft.value = u.uSoft.value; for (let i = 0; i < LV; i++) { dn.uniforms.t.value = s.texture; dn.uniforms.px.value.set(1 / s.width, 1 / s.height); dn.uniforms.first.value = i ? 0 : 1; pass(dn, down[i]); s = down[i]; }
      let b = down[LV - 1]; for (let i = LV - 2; i >= 0; i--) { us.uniforms.t.value = b.texture; us.uniforms.b.value = down[i].texture; us.uniforms.px.value.set(1 / b.width, 1 / b.height); pass(us, up[i]); b = up[i]; } pass(out, null); } };
}
