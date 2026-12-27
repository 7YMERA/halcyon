import * as THREE from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { G, NOISE, SKY, SEA } from "./glsl.js";
import { HAZE } from "./haze.js";
import { frame, SEA_Y } from "./stops.js";

/* ---------- The flock: every model from the three sites, in one draw call ----------
   Each vertex knows which model it belongs to. The vertex shader works out where that model is on its arch.
   The arches turn, so models climb out of the sea on one side and dive back in on the other; the water draws the other half. */
const PER = 14, STEP = 6.4, X0 = 100, Z0 = 352, SIZE = 3.2;
export function createFlock({ small }) {
  const group = frame(), u = { ...G, uUp: { value: 0 }, uPick: { value: -1 }, uT: { value: 0 }, uWide: { value: 1 } }, items = [], info = { n: 0, was: 0, now: 0 }; let ready = false, mesh, half = 0;
  const mat = new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: /* glsl */ `attribute vec4 aPos; attribute vec4 aCol; uniform float uUp,uPick,uT,uWide; varying vec3 vP,vC; varying float vG,vH;
      void main(){ float id=floor(aPos.w*.5+.1),stn=aPos.w-id*2.,ring=floor(id/${PER}.),s=id-ring*${PER}.,dir=mod(ring,2.)<.5?1.:-1.; float up=smoothstep(id*.004,id*.004+.2,uUp); float f=fract(s/${PER}.+ring*.37+dir*uT*.011)*up,a=f*3.14159; float R=25.+2.*sin(ring*2.1);
        float k=smoothstep(0.,.07,f)*smoothstep(1.,.93,f)*up; vH=abs(id-uPick)<.5?1.:0.;
        float y=uT*.35*dir+id*2.4,c=cos(y),n=sin(y); vec3 p=aPos.xyz/32767.*mix(${SIZE.toFixed(1)},4.1,stn)*(1.+vH*.35)*k; p=vec3(c*p.x+n*p.z,p.y,c*p.z-n*p.x); float tl=-(mix(.12,.42,stn)+sin(a)*mix(.25,.62,stn)),tc=cos(tl),ts=sin(tl); p=vec3(tc*p.x-ts*p.y,ts*p.x+tc*p.y,p.z);
        p+=vec3(${X0.toFixed(1)}-ring*${STEP.toFixed(1)}+sin(id*4.7)*2.2,${SEA_Y.toFixed(1)}-1.+sin(a)*R,${Z0}.+cos(a)*R*uWide); if(k<.002) p=vec3(0.,-900.,0.);
        vC=aCol.rgb*aCol.rgb; vG=aCol.a; vec4 w=modelMatrix*vec4(p,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `${NOISE}${SKY}${HAZE} uniform float uClipSea; varying vec3 vP,vC; varying float vG,vH; void main(){ if(uClipSea>.5&&vP.y<${SEA.toFixed(1)}) discard;
      vec3 V=normalize(cameraPosition-vP),N=normalize(cross(dFdx(vP),dFdy(vP))); if(dot(N,V)<0.) N=-N; float s=max(dot(N,normalize(uSun)),0.); vec3 c=vC*(vec3(.34,.42,.46)*(.55+.45*N.y)+vec3(2.5,1.6,.85)*s+vec3(.30,.20,.10)*max(-N.y,0.)); c+=vC*vG*1.6;
      float F=pow(1.-max(dot(N,V),0.),4.); c+=skyBase(normalize(reflect(-V,N)+vec3(0.,.02,0.)))*F*.35; c+=vH*vec3(1.,.72,.36)*(.18+F*1.2); gl_FragColor=vec4(haze(c,vP),1.); }` });
  async function load(base) {
    const r = await fetch(`${base}lab/flock.bin`); if (!r.ok) throw new Error(`flock ${r.status}`); const buf = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
    const hl = new DataView(buf.buffer).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(buf.subarray(4, 4 + hl))); let o = 4 + hl; await MeshoptDecoder.ready;
    const take = (i, n, stride, mode) => { const out = new Uint8Array(n * stride); MeshoptDecoder.decodeGltfBuffer(out, n, stride, buf.slice(o, (o += h.len[i])), mode); return out.buffer; };
    const g = new THREE.BufferGeometry(), P = new Int16Array(take(0, h.nv, 8, "ATTRIBUTES")); for (let i = 3; i < P.length; i += 4) P[i] = P[i] * 2 + (h.items[P[i]].s === 0 ? 1 : 0); g.setAttribute("aPos", new THREE.BufferAttribute(P, 4)); g.setAttribute("position", g.attributes.aPos); g.setAttribute("aCol", new THREE.BufferAttribute(new Uint8Array(take(1, h.nv, 4, "ATTRIBUTES")), 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(take(2, h.ni, 4, "TRIANGLES")), 1));
    items.push(...h.items); info.n = items.length; info.was = h.was; info.now = h.ni / 3; half = items[Math.floor(items.length * 0.45)].e;
    const m = (mesh = new THREE.Mesh(g, mat)); m.frustumCulled = false; group.add(m); ready = true;
  }
  /** where model i is now, in world space (the same sum as the shader) */
  function where(i, out) { const ring = Math.floor(i / PER), s = i % PER, dir = ring % 2 ? -1 : 1, x = s / PER + ring * 0.37 + dir * u.uT.value * 0.011, f = x - Math.floor(x), a = f * Math.PI, R = 25 + 2 * Math.sin(ring * 2.1); return out.set(X0 - ring * STEP + Math.sin(i * 4.7) * 2.2, SEA_Y - 1 + Math.sin(a) * R, Z0 + Math.cos(a) * R * u.uWide.value).applyMatrix4(group.matrixWorld); }
  return { group, items, info, load, where, u, get ready() { return ready; }, /** phones reflect fewer of them */ mirror(v) { if (small && mesh) mesh.geometry.setDrawRange(0, v ? half : Infinity); }, update(k, pick, time) { u.uUp.value = k; u.uPick.value = pick; u.uT.value = time; } };
}

/* ---------- The parade: twelve models in full detail. Each builds itself out of blocks of its own colours as she passes ---------- */
export const PARADE = { from: 0.829, step: 0.0036, rise: 0.0062, x: 184, gap: 7.6, z: 11.6, size: 7 };
export function createParade({ small }) {
  const group = frame(), items = [], P = PARADE, u = { ...G }, CELL = 11, N = small ? 90 : 220, WHEN = `uniform float uK,uH; float cell(vec3 c){ return fract(sin(dot(c,vec3(12.99,78.23,37.72)))*43758.54); } float when(vec3 l){ vec3 c=floor(l*${CELL}.); return clamp((c.y+.5)/${CELL}./uH*.5+.5,0.,1.)*.72+cell(c)*.28; }`; let ready = false; group.visible = false;
  const mat = (k, h) => new THREE.ShaderMaterial({ uniforms: { ...u, uK: k, uH: h }, side: THREE.DoubleSide, vertexShader: `attribute vec4 aCol; varying vec3 vP,vC,vL; varying float vG; void main(){ vL=position; vC=aCol.rgb*aCol.rgb; vG=aCol.a; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${NOISE}${SKY}${HAZE}${WHEN} uniform float uClipSea; varying vec3 vP,vC,vL; varying float vG; void main(){ float ed=1.; if(uK<1.1){ ed=uK*1.06-when(vL); if(ed<0.) discard; } if(uClipSea>.5&&vP.y<${SEA.toFixed(1)}) discard;
      vec3 V=normalize(cameraPosition-vP),N=normalize(cross(dFdx(vP),dFdy(vP))); if(dot(N,V)<0.) N=-N; float s=max(dot(N,normalize(uSun)),0.),b=max(dot(N,normalize(vec3(.55,.6,.5))),0.); vec3 c=vC*(vec3(.44,.52,.56)*(.6+.4*N.y)+vec3(2.6,1.65,.9)*s+vec3(.80,.74,.66)*b+vec3(.34,.24,.13)*max(-N.y,0.)); c+=vC*vG*1.8; if(uK<1.1) c+=vec3(1.,.50,.16)*2.4*exp(-ed*26.);
      float F=pow(1.-max(dot(N,V),0.),4.); c+=skyBase(normalize(reflect(-V,N)+vec3(0.,.02,0.)))*F*.3; c*=.62+.38*smoothstep(${SEA.toFixed(1)},${(SEA + 5).toFixed(1)},vP.y); gl_FragColor=vec4(haze(c,vP),1.); }` });
  // the blocks: they fly in from all round, each landing where the model has just reached
  const bmat = (k, h) => new THREE.ShaderMaterial({ uniforms: { ...u, uK: k, uH: h }, vertexShader: `${WHEN} attribute vec3 iTo,iCol; attribute float iS; varying vec3 vP,vC,vN; varying float vA; void main(){ float t=clamp((uK*1.06-when(iTo)+.34)/.34,0.,1.); float e=1.-t; e=e*e; float a=iS*6.283+e*3.2; vec3 p=iTo+vec3(cos(a),0.,sin(a))*e*(1.1+iS*1.5)+vec3(0.,(fract(iS*7.3)-.25)*e*2.1,0.); float s=smoothstep(0.,.18,t)*(1.-step(1.,t))*${(0.92 / CELL).toFixed(4)}; float r=e*5.+iS*6.; vec3 q=position*s; q.xz=mat2(cos(r),-sin(r),sin(r),cos(r))*q.xz; vec3 n=normal; n.xz=mat2(cos(r),-sin(r),sin(r),cos(r))*n.xz; vN=normalize(mat3(modelMatrix)*n); vC=iCol*iCol; vA=1.-t; vec4 w=modelMatrix*vec4(p+q,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${NOISE}${SKY}${HAZE} uniform float uClipSea; varying vec3 vP,vC,vN; varying float vA; void main(){ if(uClipSea>.5&&vP.y<${SEA.toFixed(1)}) discard; vec3 N=normalize(vN); vec3 c=vC*(vec3(.5,.58,.62)*(.65+.35*N.y)+vec3(2.6,1.65,.9)*max(dot(N,normalize(uSun)),0.)+vec3(.7,.64,.56)*max(dot(N,normalize(vec3(.55,.6,.5))),0.)); c+=vec3(1.,.5,.16)*.9*exp(-vA*9.); gl_FragColor=vec4(haze(c,vP),1.); }` });
  function blocks(F, col, idx, from, to, k, h) { const b = new THREE.BoxGeometry(1, 1, 1), g = new THREE.InstancedBufferGeometry(); g.index = b.index; g.setAttribute("position", b.attributes.position); g.setAttribute("normal", b.attributes.normal); const T = new Float32Array(N * 3), Q = new Float32Array(N * 3), S = new Float32Array(N); for (let i = 0; i < N; i++) { const v = idx.array[from + ((((i + 0.5) / N) * (to - from)) | 0)]; for (let c = 0; c < 3; c++) { T[i * 3 + c] = (Math.floor(F[v * 3 + c] * CELL) + 0.5) / CELL; Q[i * 3 + c] = col.array[v * 4 + c] / 255; } S[i] = (i * 0.618034) % 1; } g.setAttribute("iTo", new THREE.InstancedBufferAttribute(T, 3)); g.setAttribute("iCol", new THREE.InstancedBufferAttribute(Q, 3)); g.setAttribute("iS", new THREE.InstancedBufferAttribute(S, 1)); g.instanceCount = N; const m = new THREE.Mesh(g, bmat(k, h)); m.frustumCulled = false; return m; }
  async function load(base) {
    const r = await fetch(`${base}lab/heroes.bin`); if (!r.ok) throw new Error(`heroes ${r.status}`); const buf = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
    const hl = new DataView(buf.buffer).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(buf.subarray(4, 4 + hl))); let o = 4 + hl; await MeshoptDecoder.ready;
    const take = (i, n, stride, mode) => { const out = new Uint8Array(n * stride); MeshoptDecoder.decodeGltfBuffer(out, n, stride, buf.slice(o, (o += h.len[i])), mode); return out.buffer; };
    const A = new Int16Array(take(0, h.nv, 8, "ATTRIBUTES")), F = new Float32Array(h.nv * 3); for (let i = 0; i < h.nv; i++) for (let k = 0; k < 3; k++) F[i * 3 + k] = A[i * 4 + k] / 32767; const pos = new THREE.BufferAttribute(F, 3), col = new THREE.BufferAttribute(new Uint8Array(take(1, h.nv, 4, "ATTRIBUTES")), 4, true), idx = new THREE.BufferAttribute(new Uint32Array(take(2, h.ni, 4, "TRIANGLES")), 1);
    h.items.forEach((it, i) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", pos); g.setAttribute("aCol", col); g.setIndex(idx); const s = i ? h.items[i - 1].e : 0; g.setDrawRange(s, it.e - s); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.05); const uK = { value: 2 }, uH = { value: it.h }, m = new THREE.Mesh(g, mat(uK, uH)), bl = blocks(F, col, idx, s, it.e, uK, uH); m.visible = false; m.add(bl); group.add(m); items.push({ ...it, m, bl, uK, x: P.x - i * P.gap, z: Z0 + (i % 2 ? P.z : -P.z), k: 0, b: 0 }); }); ready = true;
  }
  /** back: a rise that goes a little too far and settles */
  const back = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
  let wasP = -1;
  return { group, items, load, get ready() { return ready; },
    /** Scroll says when each one starts; the clock sets how fast it may go, so a hard flick still shows them coming up out of the water. A jump from elsewhere finds them standing. */
    update(p, time, tall, dt) { const cut = !dt || Math.abs(p - wasP) > 0.03, near = (a, b, r) => (cut ? b : a + Math.max(-r, Math.min(r, b - a))); wasP = p;
      items.forEach((o, i) => { const s = p - P.from - i * P.step, t = near(o.k, Math.min(1, Math.max(0, s / P.rise)), dt / 1.1), b = near(o.b, Math.min(1, Math.max(0, s / (P.rise * 1.7))), dt / 1.8); o.was = o.k; o.k = t; o.b = b; o.uK.value = b >= 1 ? 2 : b; o.bl.visible = b < 1; o.m.visible = t > 0; if (!t) return; const e = back(t), S = P.size * (tall ? 0.8 : 1); o.m.scale.setScalar(S * (0.55 + 0.45 * e)); o.m.position.set(o.x, SEA_Y + 0.9 + o.h * S - (1 - e) * (o.h * 0.5 * S + 1.5) + Math.sin(time * 0.7 + i) * 0.16, Z0 + (o.z - Z0) * (tall ? 0.62 : 1)); o.m.rotation.y = i * 1.9 + (1 - e) * 2.6 + time * 0.22 * (i % 2 ? 1 : -1); }); },
    /** the one that has just come up */
    now(p) { let r = null; if (p > P.from && p < P.from + P.step * items.length + 0.006) for (const o of items) if (o.k > 0.5) r = o; return r; } };
}

/* ---------- The gongs: eight caklempong pots on a raft, tuned to the score. They really play. ---------- */
export const GONGS = [64, 66, 68, 71, 73, 76, 78, 80]; // E F# G# B C# E F# G#
export function createGongs() {
  const group = frame(), raft = new THREE.Group(), pots = [], amp = GONGS.map(() => 0), age = GONGS.map(() => 9); raft.position.set(-34, SEA_Y, 352); raft.rotation.y = 1.22; group.add(raft);
  const prof = [[0, 1.5], [0.34, 1.48], [0.5, 1.36], [0.56, 1.18], [0.66, 1.12], [1.5, 0.98], [1.78, 0.86], [1.86, 0.66], [1.8, -0.35], [1.7, -0.5], [1.62, -0.42], [1.68, 0.6], [1.5, 0.82], [0, 0.95]].map(([x, y]) => new THREE.Vector2(x, y)), geo = new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(70), 64); geo.computeVertexNormals();
  const wood = new THREE.MeshStandardMaterial({ color: 0x5a2f1c, roughness: 0.55 }), red = new THREE.MeshStandardMaterial({ color: 0x8f1f1a, roughness: 0.6 }), W = 5.1;
  const bar = (w, h, d, x, y, z, m = wood) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); raft.add(b); };
  for (const [z, y] of [[2.6, 0.9], [-2.8, 2.5]]) { for (const e of [-1.35, 1.35]) { bar(W * 4 + 1.4, 0.34, 0.34, 0, y, z + e); bar(W * 4 + 0.2, 0.12, 0.2, 0, y + 0.22, z + e, red); } for (let i = 0; i <= 4; i++) bar(0.3, 0.3, 3.2, (i - 2) * W, y - 0.1, z); }
  for (const x of [-10.4, 10.4]) { bar(0.5, 3.6, 0.5, x, 0.9, -4.1); bar(0.5, 2, 0.5, x, 0.1, 3.9); bar(0.42, 0.42, 9, x, 0.35, 0); } bar(23, 0.8, 1.6, 0, -0.2, -3.2); bar(23, 0.8, 1.6, 0, -0.2, 3.2);
  GONGS.forEach((_, i) => { const back = i > 3, m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xe0a13c, metalness: 1, roughness: 0.27, emissive: 0xffa040, emissiveIntensity: 0, envMapIntensity: 2.2 })); m.position.set((i % 4 - 1.5) * W, back ? 3.05 : 1.45, back ? -2.8 : 2.6); m.scale.setScalar(1.16 - i * 0.035); m.userData = { gong: i, y: m.position.y }; raft.add(m); pots.push(m); });
  return { group, pots, strike(i, v = 1) { amp[i] = v; age[i] = 0; },
    update(hover, time, dt) { raft.position.y = SEA_Y + Math.sin(time * 0.8) * 0.14; raft.rotation.z = Math.sin(time * 0.6) * 0.012; pots.forEach((m, i) => { age[i] += dt; const a = amp[i] * Math.exp(-age[i] * 2.6); m.position.y = m.userData.y - a * 0.34 * Math.cos(age[i] * 24); m.rotation.x = a * 0.1 * Math.sin(age[i] * 19); m.material.emissiveIntensity = a * 1.5 + (hover === i ? 0.16 : 0); }); } };
}
