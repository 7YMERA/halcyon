import * as THREE from "three";
import { G, NOISE } from "./glsl.js";

/* The air coming off her wings when she holds them still: two bright vortices from the tips, finer threads between them.
   Drawn in her own space, so it banks when she does. */
export function createAir() {
  const pos = [], a = [], idx = [], N = 30; let q = 0;
  const thread = (x, y, z, len, wide, bright, curl) => { for (let i = 0; i <= N; i++) for (const s of [-1, 1]) { pos.push(x, y, z); a.push(i / N, s * wide, len, bright + (curl ? 10 : 0)); if (i < N && s < 0) idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); q++; } };
  for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) thread(s * (5.7 - k * 0.12), 0.92 - k * 0.05, 0.7 + k * 0.1, 30 - k * 6, 0.075, 1 - k * 0.25, true); for (let i = 0; i < 7; i++) thread(s * (1.3 + i * 0.6), 0.25 + i * 0.09, 1.5, 9 + ((i * 7) % 5) * 1.7, 0.032, 0.42, false); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("a", new THREE.Float32BufferAttribute(a, 4)); g.setIndex(idx);
  const u = { ...G, uAir: { value: 0 }, uRun: { value: 0 } };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 a; uniform float uAir,uRun; varying float s,e,b,k; vec3 at(float t){ float c=step(5.,a.w),L=a.z*mix(.5,1.,uAir); vec3 p=position; p.z+=t*L; float w=position.x*5.+uRun*7.-t*L*.75; float r=t*mix(.06,.36,c); p.x+=cos(w)*r*.7-sign(position.x)*t*c*1.1; p.y+=sin(w)*r; return p; }
      void main(){ s=a.x; e=sign(a.y); b=a.w-10.*step(5.,a.w); k=position.x*3.7+position.y*11.; vec4 v=modelViewMatrix*vec4(at(s),1.),n=modelViewMatrix*vec4(at(s+.02),1.); vec2 d=normalize(n.xy/-n.z-v.xy/-v.z+1e-6); v.xy+=vec2(-d.y,d.x)*a.y*(.8+s*.7); gl_Position=projectionMatrix*v; }`,
    fragmentShader: `${NOISE} uniform float uAir,uRun,uDawn,uFlash; varying float s,e,b,k; void main(){ float n=vn(vec2(s*9.-uRun*3.2,k)); float f=smoothstep(0.,.04,s)*pow(1.-s,1.6)*(1.-e*e)*(.35+1.1*n); gl_FragColor=vec4(mix(vec3(.62,.84,1.),vec3(1.,.93,.80),uDawn)*f*b*uAir*(1.25+uFlash),1.); }` }));
  mesh.frustumCulled = false; mesh.renderOrder = 7; mesh.visible = false;
  return { mesh, u };
}
