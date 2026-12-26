import * as THREE from "three";
import { G, NOISE } from "./glsl.js";

/* What keeps her safe beside the core. You never see a bubble: only the few cells where a spark has just struck it.
   Sparks and flares are the same sum, worked out from the clock on both sides, so every spark lands exactly on its flare. */
const N = 26, HIT = /* glsl */ `
  uniform float uOn,uPow; uniform vec3 uCore; const vec3 R=vec3(5.6,3.9,5.6);
  float rate(float i){ return .55+.5*h11(i*7.7+.3); }
  float turn(float i){ return uTime*rate(i)+h11(i*3.1+1.7); }
  vec3 dirOf(float i){ float n=floor(turn(i)); vec3 r=vec3(h11(i*1.37+n*5.1),h11(i*2.71+n*3.3),h11(i*4.13+n*1.9))*2.-1.; return normalize(uCore+r*.95); }`;
export function createShield() {
  const group = new THREE.Group(), u = { ...G, uOn: { value: 0 }, uPow: { value: 0 }, uCore: { value: new THREE.Vector3(0, -1, 0) }, uFar: { value: 20 } };
  const opt = { uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
  const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 5), new THREE.ShaderMaterial({ ...opt, side: THREE.DoubleSide,
    vertexShader: `varying vec3 d,w; const vec3 R=vec3(5.6,3.9,5.6); void main(){ d=position; vec4 p=modelMatrix*vec4(position*R,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: `${NOISE} uniform float uTime; ${HIT} varying vec3 d,w;
      vec2 hex(vec2 p){ const vec2 s=vec2(1.,1.7320508); vec2 a=mod(p,s)-s*.5,b=mod(p-s*.5,s)-s*.5; vec2 g=dot(a,a)<dot(b,b)?a:b; vec2 q=abs(g); return vec2(.5-max(q.x,dot(q,s*.5)),h21(floor((p-g)*7.+.5))); }
      void main(){ vec3 n=normalize(d),V=normalize(cameraPosition-w); float glow=0.,cell=0.; vec3 a=abs(n); vec2 uv=(a.y>a.x&&a.y>a.z?n.xz:a.x>a.z?n.zy:n.xy)*7.5; vec2 h=hex(uv); float line=smoothstep(.075,.015,h.x);
        for(int i=0;i<${N};i++){ float k=float(i),t=fract(turn(k))-.5; if(t<0.) continue; float r=distance(n,dirOf(k)),e=t*2.; glow+=exp(-r*r*30.)*exp(-e*5.5)*1.7; cell+=exp(-sq((r-e*.9)*9.))*exp(-e*6.)*.9; }
        float rim=pow(1.-abs(dot(n,V)),3.); float f=glow*(.35+line*1.7+h.y*.5)+cell*(line*1.5+.08)+rim*.006;
        gl_FragColor=vec4(mix(vec3(1.,.66,.26),vec3(1.,.95,.82),clamp(glow,0.,1.))*f*uOn*uPow,1.); }` }));
  const pos = [], id = [], ix = []; for (let i = 0; i < N; i++) { for (const [x, y] of [[0, -1], [0, 1], [1, -1], [1, 1]]) { pos.push(x, y, 0); id.push(i); } const q = i * 4; ix.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("id", new THREE.Float32BufferAttribute(id, 1)); g.setIndex(ix);
  const sparks = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...opt,
    vertexShader: `${NOISE} uniform float uTime,uFar; attribute float id; ${HIT} varying vec2 q; varying float k;
      vec3 at(float t,vec3 d){ vec3 hit=d*R,from=normalize(uCore)*uFar+d.zxy*3.; if(t<.5) return mix(from,hit,t*2.); vec3 inn=normalize(hit-from),nn=normalize(d/R); return hit+normalize(reflect(inn,nn))*(t-.5)*26.; }
      void main(){ float t=fract(turn(id)); vec3 d=dirOf(id); float t0=t<.5?max(0.,t-.055):max(.5,t-.055); vec4 a=viewMatrix*(modelMatrix*vec4(at(t0,d),1.)),b=viewMatrix*(modelMatrix*vec4(at(t,d),1.)); vec4 v=mix(a,b,position.x); vec2 s=normalize(b.xy/-b.z-a.xy/-a.z+1e-5); v.xy+=vec2(-s.y,s.x)*position.y*.085; q=position.xy; k=t<.5?smoothstep(0.,.2,t):1.-smoothstep(.5,.82,t); gl_Position=projectionMatrix*v; }`,
    fragmentShader: `uniform float uOn,uPow; varying vec2 q; varying float k; void main(){ float f=(1.-q.y*q.y)*q.x*q.x*k; gl_FragColor=vec4(vec3(.75,.92,1.)*f*2.6*uOn*uPow,1.); }` }));
  shell.frustumCulled = sparks.frustumCulled = false; shell.renderOrder = 8; sparks.renderOrder = 9; group.add(shell, sparks); group.visible = false;
  return { group, u, update(on, power, at, core) { group.visible = on > 0.01; if (!group.visible) return; group.position.copy(at); u.uOn.value = on; u.uPow.value = power; u.uCore.value.copy(core).sub(at); u.uFar.value = Math.min(26, u.uCore.value.length()); u.uCore.value.normalize(); } };
}
