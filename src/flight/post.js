import * as THREE from "three";
import { G, NOISE } from "./glsl.js";
import { mixU, mixF } from "./lens.js";

/* The lens: bloom, zoom blur with split colour (for warps), clouds of white, water, grain, and one tone curve for everything. */
export function createPost(renderer, { small }) {
  const type = THREE.HalfFloatType, main = new THREE.WebGLRenderTarget(4, 4, { type, samples: small ? 0 : 4 }), mirror = new THREE.WebGLRenderTarget(4, 4, { type, samples: small ? 0 : 4 }), xray = new THREE.WebGLRenderTarget(4, 4, { type, samples: 4 });
  const next = new THREE.WebGLRenderTarget(4, 4, { type, samples: small ? 0 : 4 }), mixed = new THREE.WebGLRenderTarget(4, 4, { type, depthBuffer: false }); mixU.tA.value = main.texture; mixU.tB.value = next.texture;
  const LV = small ? 4 : 5, down = [], up = []; for (let i = 0; i < LV; i++) { down.push(new THREE.WebGLRenderTarget(4, 4, { type, depthBuffer: false })); up.push(new THREE.WebGLRenderTarget(4, 4, { type, depthBuffer: false })); }
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; sc.add(quad);
  const V = "varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }", mk = (f, u) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false });
  const dn = mk("uniform sampler2D t; uniform vec2 px; uniform float first,soft; varying vec2 v; vec3 s(vec2 o){ vec3 c=texture2D(t,v+o*px).rgb; return c.r+c.g+c.b<1e4?min(c,vec3(24.)):vec3(0.); } void main(){ vec3 c=s(vec2(0.))*4.+s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)); c/=8.; if(first>.5){ float l=max(c.r,max(c.g,c.b)); c*=max(smoothstep(.55,1.5,l),soft); } gl_FragColor=vec4(c,1.); }", { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 }, soft: { value: 0 } });
  const us = mk("uniform sampler2D t,b; uniform vec2 px; varying vec2 v; void main(){ vec3 c=texture2D(t,v+px*vec2(-1.,0.)).rgb+texture2D(t,v+px*vec2(1.,0.)).rgb+texture2D(t,v+px*vec2(0.,-1.)).rgb+texture2D(t,v+px*vec2(0.,1.)).rgb; gl_FragColor=vec4(c*.25*.86+texture2D(b,v).rgb,1.); }", { t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() } });
  const u = { ...G, t: { value: main.texture }, b: { value: up[0].texture }, uWarp: { value: 0 }, uC: { value: new THREE.Vector2(0.5, 0.5) }, uWhite: { value: 0 }, uWhiteC: { value: new THREE.Color(0.1, 0.15, 0.19) }, uExp: { value: 1 }, uSoft: { value: 0 }, uBlack: { value: 0 }, uIris: { value: 1 }, uAsp: { value: 1 }, tX: { value: xray.texture }, uLens: { value: new THREE.Vector3(0.5, 0.5, 0) } };
  const out = mk(`${NOISE} uniform sampler2D t,b,tX; uniform vec3 uLens; uniform float uWarp,uWhite,uExp,uSoft,uBlack,uIris,uTime,uUnder,uAsp,uStill; uniform vec2 uC,uRes; uniform vec3 uWhiteC; varying vec2 v;
    vec3 aces(vec3 x){ x*=.62; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
    void main(){ vec2 uv=v; uv+=uUnder*vec2(sin(v.y*14.+uTime*1.1),cos(v.x*11.+uTime*.9))*.0022; vec2 d=uv-uC; float r=length(d*vec2(uAsp,1.)); vec3 c;
      float w=uWarp*smoothstep(.04,.75,r)+.0011*smoothstep(.35,1.,r);
      if(w>.0004){ c=vec3(0.); vec3 k=vec3(0.); float j=h21(gl_FragCoord.xy+fract(uTime)*91.); for(int i=0;i<12;i++){ float f=(float(i)+j)/12.; vec3 q=clamp(vec3(1.-abs(f-.0)*1.6,1.-abs(f-.5)*2.4,1.-abs(f-1.)*1.6),0.,1.)+.08; c+=texture2D(t,uv-d*w*(f*2.-.7)).rgb*q; k+=q; } c/=k; } else c=texture2D(t,uv).rgb;
      if(!(c.r+c.g+c.b<1e4)) c=vec3(0.);
      vec3 bl=texture2D(b,uv).rgb; c=mix(c,bl*.34,uSoft); c+=bl*.085*(1.-uSoft); c=mix(c,uWhiteC,uWhite); c*=uExp; c*=1.-smoothstep(.35,1.25,r)*.42;
      c=aces(c);
      if(uLens.z>.002){ float q=length((v-uLens.xy)*vec2(uAsp,1.)),e=2./uRes.y; float in_=smoothstep(uLens.z+e,uLens.z-e,q); vec2 gv=(v-uLens.xy)*(1.-.05*sq(q/uLens.z))+uLens.xy; vec4 w=texture2D(tX,gv); float a=clamp(w.a,0.,1.); vec3 h=max(w.rgb,vec3(0.)); h/=max(max(h.r,max(h.g,h.b)),.002); if(!(h.r+h.g+h.b<9.)) h=vec3(1.);
        float rim=smoothstep(uLens.z*.9,uLens.z,q); vec3 xr=vec3(.002,.018,.026)+c*.05+mix(vec3(.30,.80,.95),h*h,.62)*a*.85; xr+=vec3(.05,.22,.26)*rim*rim*.5; c=mix(c,xr,in_); c+=vec3(1.,.95,.85)*smoothstep(e*1.6,0.,abs(q-uLens.z)); }
      if(uIris<.999){ // a real camera shutter: six steel blades
        vec2 p=(v-.5)*vec2(uAsp,1.); float R=uIris*length(vec2(uAsp,1.))*.6,m=-9.,tg=0.,id=0.; for(int i=0;i<6;i++){ float a=.35+(1.-uIris)*1.1+float(i)*1.04720; vec2 n=vec2(cos(a),sin(a)); float d=dot(p,n)-R; if(d>m){ m=d; tg=dot(p,vec2(-n.y,n.x)); id=float(i); } }
        float e=1.5/uRes.y; vec3 bl=vec3(.010,.012,.014)*(1.+.8*sin(id*2.4+1.))+vec3(.020,.024,.028)*smoothstep(-.6,.6,tg)*(.8+.2*sin(m*420.)); bl+=vec3(.20,.22,.24)*exp(-abs(m)*260.)+vec3(.05)*exp(-abs(tg+m*.577+R*.577)*160.); c=mix(c,bl,smoothstep(-e,e,m)); }
      c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c)); c+=(h21(gl_FragCoord.xy+fract(uTime*7.)*117.)-.5)*.026; gl_FragColor=vec4(c*(1.-uBlack),1.); }`, u);
  const mix = mk(mixF, mixU), pass = (m, rt) => { quad.material = m; renderer.setRenderTarget(rt); renderer.render(sc, cam); };
  return { main, mirror, xray, next, u,
    size(w, h) { main.setSize(w, h); mirror.setSize(w >> 1, h >> 1); xray.setSize(w, h); [next, mixed].forEach((r) => r.setSize(w, h)); mixU.uAsp.value = w / h; let a = w >> 1, b = h >> 1; for (let i = 0; i < LV; i++) { down[i].setSize(Math.max(2, a), Math.max(2, b)); up[i].setSize(Math.max(2, a), Math.max(2, b)); a >>= 1; b >>= 1; } G.uRes.value.set(w, h); u.uAsp.value = w / h; },
    render(two) { if (two) pass(mix, mixed); let s = two ? mixed : main; u.t.value = s.texture; dn.uniforms.soft.value = u.uSoft.value; for (let i = 0; i < LV; i++) { dn.uniforms.t.value = s.texture; dn.uniforms.px.value.set(1 / s.width, 1 / s.height); dn.uniforms.first.value = i ? 0 : 1; pass(dn, down[i]); s = down[i]; }
      let b = down[LV - 1]; for (let i = LV - 2; i >= 0; i--) { us.uniforms.t.value = b.texture; us.uniforms.b.value = down[i].texture; us.uniforms.px.value.set(1 / b.width, 1 / b.height); pass(us, up[i]); b = up[i]; } pass(out, null); } };
}
