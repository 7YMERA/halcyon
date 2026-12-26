import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { G, NOISE, SKY, SEA, seeded, smooth, lerp, clamp01 } from "./glsl.js";
import { HAZE } from "./city.js";

/* Where the stops are: one frame beside the island. +x runs along the railway, +z out to sea, away from the city. */
export const T0 = new THREE.Vector3(1650, 12, 1500);
const C45 = Math.SQRT1_2;
export const at = (x, y, z) => new THREE.Vector3(T0.x + (x + z) * C45, T0.y + y, T0.z + (-x + z) * C45);
export const SEA_Y = SEA - T0.y; // sea level in that frame
export const frame = () => { const g = new THREE.Group(); g.position.copy(T0); g.rotation.y = Math.PI / 4; return g; };

/** A small photo studio, for reflections in paint and glass. */
export function studio(renderer, dawn) {
  const s = new THREE.Scene(), add = (w, h, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(...c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(60, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: "varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: dawn ? "varying vec3 d; void main(){ vec3 n=normalize(d); vec3 c=mix(vec3(1.0,.60,.28),vec3(.20,.46,.56),smoothstep(-.02,.45,n.y)); c=mix(c,vec3(.10,.17,.18),smoothstep(.0,-.12,n.y)); gl_FragColor=vec4(c*.9,1.); }" : "varying vec3 d; void main(){ vec3 n=normalize(d); vec3 c=mix(vec3(.035,.045,.048),vec3(.014,.030,.042),smoothstep(-.02,.35,n.y)); c=mix(c,vec3(.008,.014,.018),smoothstep(.0,-.1,n.y)); gl_FragColor=vec4(c,1.); }" })));
  if (dawn) add(10, 10, -26, 9, -34, [1, 0.66, 0.34], 16);
  else { add(46, 2.2, 0, 24, 10, [0.75, 0.92, 1], 6); add(46, 1.2, 0, 13, 27, [0.7, 0.9, 1], 4); add(8, 3, 34, 9, 14, [1, 0.72, 0.42], 5); add(10, 5, -34, 8, -14, [1, 0.62, 0.3], 3); }
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, 0.02).texture; p.dispose(); return t;
}

/* ---------- The railway ---------- */
export function createRail({ small }) {
  const group = frame(), u = { slide: 0, other: 160 }, trains = [new THREE.Group(), new THREE.Group()], spans = []; group.add(...trains);
  const conc = new THREE.MeshStandardMaterial({ color: 0x5d5a55, roughness: 0.9 });
  const far = new THREE.Mesh(new THREE.BoxGeometry(5200, 1.6, 7.4), conc); far.position.set(0, -1.62, 0); group.add(far);
  const piers = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.2, 1.4, 34, small ? 8 : 14), conc, 200); for (let i = 0; i < 200; i++) piers.setMatrixAt(i, new THREE.Matrix4().makeTranslation((i - 100) * 24, -19, 0)); piers.frustumCulled = false; group.add(piers);
  // light thrown forward by the headlamps, and the glow around them
  const beamMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { ...G }, vertexShader: "varying vec2 v; varying float e; void main(){ v=uv; vec4 p=modelViewMatrix*vec4(position,1.); e=abs(dot(normalize(normalMatrix*normal),normalize(p.xyz))); gl_Position=projectionMatrix*p; }", fragmentShader: "uniform float uDawn; varying vec2 v; varying float e; void main(){ float a=e*e*pow(v.y,3.)*.12*smoothstep(1.,.88,v.y); gl_FragColor=vec4(vec3(1.,.86,.62)*a*(1.-uDawn*.85),1.); }" });
  const beam = () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 9, 70, 24, 1, true).translate(0, -35, 0).rotateZ(Math.PI / 2), beamMat); m.position.set(20.6, 1.25, 0); m.rotation.z = -0.035; return m; };
  let ready = false;
  async function load(base) {
    const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${base}lab/train.glb`), get = (n) => g.scene.getObjectByName(n);
    g.scene.traverse((o) => { if (o.isMesh) { const m = o.material; if (m.name === "glass") { m.transparent = true; m.depthWrite = false; m.opacity = 0.34; o.renderOrder = 2; } if (/paint|pearl|visor|glass/.test(m.name)) m.envMapIntensity = 1.7; } });
    const lead = get("lead"), mid = get("mid"), span = get("span"); lead.position.set(0, 0, 0); mid.position.set(0, 0, 0); span.position.set(0, 0, 0);
    const put = (g, o, x, flip) => { const h = new THREE.Group(); h.add(o.clone()); h.position.x = x; if (flip) h.rotation.y = Math.PI; g.add(h); };
    trains.forEach((t, k) => { put(t, lead, 0); put(t, mid, -21.4); if (!small || k === 0) put(t, mid, -42.8); put(t, lead, -42.8 - (small && k ? -21.4 : 0) - 0.4, true); t.add(beam()); });
    trains[0].position.z = 2.15; trains[1].rotation.y = Math.PI; trains[1].position.z = -2.15;
    for (let i = 0; i < (small ? 7 : 11); i++) { const h = new THREE.Group(); h.add(span.clone()); group.add(h); spans.push(h); } ready = true;
  }
  return { group, load, trains, state: u,
    /** near: where on the line the camera is. run: distance the world has slid past. dawn: trains cross on their own. */
    update(run, near, cruise, time) {
      if (!ready) return; const m = ((run % 24) + 24) % 24; piers.position.x = -m; spans.forEach((s, i) => { s.position.x = (Math.floor(near / 24) - Math.floor(spans.length / 2) + i) * 24 - m; });
      trains[0].position.x = cruise > 0 ? ((time * 34 + 300) % 1700) - 850 : 0;
      u.other = cruise > 0 ? 620 - ((time * 30) % 1500) : 420 - ((run * 1.9) % 900); trains[1].position.x = u.other;
    } };
}

/* ---------- The reactor: the glow is Cherenkov light, blue because the water makes it so ---------- */
export function createReactor() {
  const group = frame(), pos = new THREE.Vector3(176, SEA_Y - 92, 96), core = new THREE.Group(); core.position.copy(pos); group.add(core);
  const u = { ...G, uPow: { value: 0 }, uSteady: { value: 1 } }, S = 1.62, hex = []; for (let q = -7; q <= 7; q++) for (let r = -7; r <= 7; r++) if (Math.abs(q + r) <= 7) hex.push([S * (q + r / 2), S * r * 0.866, Math.abs(q) + Math.abs(r) + Math.abs(q + r)]);
  const shader = (frag, o = {}) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: `varying vec3 vP,vN,vL; varying float vI; void main(){ mat4 m=mat4(1.); vI=0.;
    #ifdef USE_INSTANCING
      m=instanceMatrix; vI=length(m[3].xz);
    #endif
      vec4 l=m*vec4(position,1.); vL=l.xyz; vN=normalize(mat3(modelMatrix)*mat3(m)*normal); vec4 w=modelMatrix*l; vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`, fragmentShader: frag, ...o });
  const lit = `${NOISE} uniform float uPow,uTime,uFlash; varying vec3 vP,vN,vL; varying float vI; vec3 murk(vec3 c){ float L=distance(cameraPosition,vP); return mix(c,vec3(.001,.020,.032)+vec3(.0,.022,.05)*uPow,1.-exp(-L*.0085)); }`;
  const rods = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.84, 0.84, 15, 6), shader(`${lit} void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vP); float pin=.5+.5*sin(atan(vN.z,vN.x)*42.); float band=smoothstep(.0,.12,abs(fract(vL.y/2.5+.5)-.5)); float g=exp(-sq(vL.y/6.5)*1.1)*exp(-vI*.055); vec3 c=vec3(.02,.028,.032)*(1.+max(N.y,0.)*3.); c+=uPow*g*vec3(.02,.36,1.35)*(1.-abs(N.y))*(.9+pin*.7)*band; c+=uPow*max(N.y,0.)*vec3(.05,.55,1.5)*exp(-vI*.17)*(.7+1.1*vn(vL.xz*2.)); c+=vec3(.05,.20,.30)*pow(1.-max(dot(N,V),0.),3.)*(.3+uPow); gl_FragColor=vec4(murk(c),1.); }`), hex.length);
  hex.forEach(([x, z], i) => rods.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0, z))); core.add(rods);
  const ctl = hex.filter(([, , r], i) => r % 4 === 0 && i % 2 === 0), blades = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.2, 22, 10), shader(`${lit} void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vP); vec3 c=vec3(.10,.12,.13)*(.4+.6*max(N.y,0.))+uPow*vec3(.02,.40,1.0)*exp(-max(vL.y,0.)*.10)*(.4+.6*sq(1.-max(dot(N,V),0.))); c+=step(20.5,vL.y-floor(vL.y*0.))*0.; gl_FragColor=vec4(murk(c),1.); }`), ctl.length); core.add(blades);
  const solid = shader(`${lit} void main(){ vec3 N=normalize(vN); float d=length(vL.xz); vec3 toC=normalize(vec3(-vL.x,-vL.y*.5,-vL.z)); float f=max(dot(N,toC),0.); vec3 c=vec3(.045,.06,.066)*(.35+max(N.y,0.)*.8)+uPow*vec3(.008,.13,.42)*(f*f*1.3+.035)*22./(12.+d); float tile=smoothstep(.0,.03,abs(fract(vL.y*.4)-.5))*smoothstep(.0,.02,abs(fract(atan(vL.z,vL.x)*9.)-.5)); gl_FragColor=vec4(murk(c*(.7+.3*tile)),1.); }`, { side: THREE.DoubleSide });
  const mesh = (g, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(g, solid); m.geometry.translate(x, y, z); core.add(m); return m; };
  mesh(new THREE.CylinderGeometry(14.6, 14.6, 17, 72, 1, true)); mesh(new THREE.TorusGeometry(14.6, 0.5, 12, 96).rotateX(Math.PI / 2), 0, 8.6); mesh(new THREE.TorusGeometry(14.6, 0.35, 12, 96).rotateX(Math.PI / 2), 0, 0); mesh(new THREE.CylinderGeometry(20, 23, 4, 72), 0, -11); mesh(new THREE.CylinderGeometry(70, 70, 1, 72), 0, -13.5);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; mesh(new THREE.CylinderGeometry(0.55, 0.55, 40, 12), Math.cos(a) * 19, 8, Math.sin(a) * 19); mesh(new THREE.BoxGeometry(5, 0.8, 0.8).rotateY(-a), Math.cos(a) * 16.8, 8, Math.sin(a) * 16.8); }
  mesh(new THREE.TorusGeometry(19, 0.8, 12, 96).rotateX(Math.PI / 2), 0, 27);
  // the glow itself, as soft layers of light standing over the core
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, vertexShader: "varying vec2 q; void main(){ q=position.xy; vec4 c=modelViewMatrix*vec4(0.,2.,0.,1.); c.xy+=position.xy*vec2(62.,52.); gl_Position=projectionMatrix*c; }", fragmentShader: `${NOISE} uniform float uPow,uTime; varying vec2 q; void main(){ float r=length(q*vec2(1.25,1.1)); float n=fbm(vec2(atan(q.y,q.x)*2.5,r*2.-uTime*.12)); float g=exp(-r*r*6.)*.85+exp(-r*2.6)*.35*(.5+n); gl_FragColor=vec4(vec3(.02,.28,1.)*g*uPow*.40*smoothstep(1.,.55,length(q)),1.); }` })); glow.renderOrder = 8; core.add(glow);
  const m4 = new THREE.Matrix4();
  return { group, u, centre: at(pos.x, pos.y, pos.z), local: pos, update(k, time) { u.uPow.value = Math.pow(smooth(0.18, 0.62, k), 1.4) * (1 + 0.05 * Math.sin(time * 1.7)) * 1.05; const lift = smooth(0.12, 0.6, k); ctl.forEach(([x, z, r], i) => blades.setMatrixAt(i, m4.makeTranslation(x, 5 + 15 * clamp01(lift * 1.5 - (r / 21) * 0.5), z))); blades.instanceMatrix.needsUpdate = true; } };
}

/* ---------- KakiLima: one block of street that rebuilds itself as you scroll ---------- */
export const STREET = new THREE.Vector3(330, SEA_Y + 9, 262);
export function createStreet() {
  const group = frame(), block = new THREE.Group(); block.position.copy(STREET); block.rotation.y = -0.42; group.add(block);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.02 }), uK = { value: 0 };
  async function load(base) {
    const r = await fetch(`${base}lab/street.bin`); if (!r.ok) throw new Error(`street ${r.status}`); const buf = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    const hl = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))); let o = 4 + hl; const al = (n) => n + ((4 - (n % 4)) % 4), n = h.n, take = (A, k, bytes) => { const a = new A(buf, o, k); o += al(bytes); return a; };
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(take(Int16Array, n * 3, n * 6), (v) => v / 500), 3)); g.setAttribute("normal", new THREE.BufferAttribute(take(Int8Array, n * 3, n * 3), 3, true)); const c = take(Uint8Array, n * 4, n * 4), id = take(Uint8Array, n, n);
    const col = new Float32Array(n * 3), item = new Float32Array(n * 4), from = new Float32Array(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) col[i * 3 + k] = (c[i * 4 + k] / 255) ** 2; const it = h.items[id[i]]; item.set([...it.p, it.t], i * 4); from.set([...it.from, c[i * 4 + 3] / 255], i * 4); }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setAttribute("aItem", new THREE.BufferAttribute(item, 4)); g.setAttribute("aFrom", new THREE.BufferAttribute(from, 4)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(buf, o, h.m), 1));
    mat.onBeforeCompile = (s) => { s.uniforms.uK = uK; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aItem,aFrom; uniform float uK; varying float vGlow; float el(float t){ t=clamp(t,0.,1.); return 1.-exp(-7.*t)*cos(t*13.); }")
      .replace("#include <begin_vertex>", `vec3 transformed=position; vGlow=aFrom.w; if(aItem.w!=0.){ float t=(uK-abs(aItem.w))/.13; float k=aItem.w>0.?el(t):1.-smoothstep(0.,.5,t); bool far=dot(aFrom.xyz,aFrom.xyz)>0.; if(far){ float e=1.-pow(1.-clamp((uK-aItem.w)/.26,0.,1.),3.); transformed+=aFrom.xyz*(1.-e); k=step(.002,e)*min(1.,e*8.); } transformed=aItem.xyz+vec3(aFrom.xyz)*0.+(transformed-aItem.xyz)*max(k,.0); if(k<.002) transformed=vec3(0.,-500.,0.); }`);
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vGlow;").replace("#include <emissivemap_fragment>", "totalEmissiveRadiance+=diffuseColor.rgb*vGlow*1.4;"); };
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; block.add(m);
  }
  return { group, block, uK, load, update(k, time) { uK.value = k; block.position.y = STREET.y + Math.sin(time * 0.6) * 0.5; } };
}

/* ---------- Work: real project screens, standing on the sea ---------- */
export const WORK = [
  { id: "mindthetrain", name: "Mind the Train", url: "https://mindthetrain-my.vercel.app" }, { id: "kakilima", name: "KakiLima", url: "https://kakilima-my.vercel.app" }, { id: "7ymera", name: "7ymera.github.io", url: "https://7ymera.github.io" },
  { id: "smk", name: "School data dashboard", url: "https://7ymera.github.io/notes/smk-dashboard.html" }, { id: "taskmatch", name: "TaskMatch", url: "https://taskmatch-umber.vercel.app" }, { id: "mylokalevent", name: "MyLokalEvent", url: "https://mylokalevent.vercel.app" },
].map((w, i) => ({ ...w, x: 150 - i * 44, z: 330 + (i % 2 ? 15 : -15), ry: i % 2 ? 0.5 : 0.2 }));
export function createWork() {
  const group = frame(), panes = [], loader = new THREE.TextureLoader(), W = 24, H = 15;
  for (const w of WORK) {
    const u = { ...G, uMap: { value: null }, uHas: { value: 0 }, uRise: { value: 0 }, uHover: { value: 0 } };
    const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H, 24, 1), new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: "varying vec2 v; varying vec3 vP,vN; void main(){ v=uv; vec3 p=position; p.z+=p.x*p.x*.012; vN=normalize(mat3(modelMatrix)*vec3(-p.x*.024,0.,1.)); vec4 w=modelMatrix*vec4(p,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }",
      fragmentShader: `${NOISE}${SKY}${HAZE} uniform sampler2D uMap; uniform float uHas,uRise,uHover,uClipSea; varying vec2 v; varying vec3 vP,vN; void main(){ if(uClipSea>.5&&vP.y<${SEA.toFixed(1)}) discard; vec3 V=normalize(cameraPosition-vP),N=normalize(vN); bool back=dot(N,V)<0.; if(back) N=-N; vec2 e=min(v,1.-v)*vec2(${W}.,${H}.); float ed=min(e.x,e.y); vec2 uv=back?vec2(1.-v.x,v.y):v; vec3 im=texture2D(uMap,uv).rgb*uHas; float scan=smoothstep(uRise*1.25-.12,uRise*1.25-.2,v.y); vec3 c=mix(vec3(.02,.09,.10),im*(.80+uHover*.18),scan*(back?.35:1.)); vec3 r=skyBase(normalize(reflect(-V,N)*vec3(1.,1.,1.)+vec3(0.,.02,0.))); float F=.03+.5*pow(1.-max(dot(N,V),0.),4.); c=c*(1.-F)+r*F; c=mix(vec3(.012,.018,.02),c,smoothstep(.22,.27,ed)); c+=vec3(1.,.72,.36)*smoothstep(.10,.0,ed)*(.25+uHover*1.6); c+=vec3(1.,.62,.25)*exp(-sq((v.y-uRise*1.25+.15)*26.))*(1.-step(.99,uRise))*.9; gl_FragColor=vec4(haze(c,vP),1.); }` }));
    m.position.set(w.x, SEA_Y - 20, w.z); m.rotation.y = w.ry; m.userData = w; group.add(m); panes.push(m); w.mesh = m;
    w.load = (base) => loader.loadAsync(`${base}lab/work/${w.id}.webp`).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; u.uMap.value = t; u.uHas.value = 1; });
  }
  return { group, panes, load: (base) => Promise.allSettled(WORK.map((w) => w.load(base))), update(k, hover, time) { panes.forEach((m, i) => { const r = smooth(-0.25 + i * 0.1, 0.12 + i * 0.1, k), u = m.material.uniforms; m.position.y = SEA_Y + lerp(-9, 8.6, r) + Math.sin(time * 0.7 + i) * 0.12; u.uRise.value = r; u.uHover.value += ((hover === m ? 1 : 0) - u.uHover.value) * 0.12; }); } };
}

/* ---------- The nest, where the storm ends ---------- */
export const NEST = new THREE.Vector3(-178, SEA_Y, 352);
export function createNest() {
  const group = frame(), r = seeded(3), N = 300, m = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.07, 3.1, 5), new THREE.MeshStandardMaterial({ color: 0x6b4a30, roughness: 0.95 }), N), o = new THREE.Object3D();
  for (let i = 0; i < N; i++) { const a = r() * 6.283, h = r(), R = 2.5 + h * 0.9 + (r() - 0.5) * 0.55; o.position.set(Math.cos(a) * R, -0.25 + h * 1.15, Math.sin(a) * R); o.rotation.set(Math.PI / 2 + (r() - 0.5) * 0.7, 0, 0); o.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), -a + (r() - 0.5) * 0.9); o.scale.setScalar(0.7 + r() * 0.6); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }
  m.position.copy(NEST); group.add(m); return { group, mesh: m };
}
