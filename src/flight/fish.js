import * as THREE from "three";
import { G, SEA, NOISE, clamp01, lerp, smooth, seeded } from "./glsl.js";

/* Dinner. A school of small silver fish out in the open water, and the one she takes home.
   Forward is -Z, about 2.4 units long. The body is one loft; the vertex shader makes it swim. */
const LEN = 2.4;
function body() {
  const pos = [], nor = [], col = [], ix = [], NZ = 18, NT = 12, half = (t) => 0.31 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.62)), 0.8) * (1 - 0.2 * t) + 0.035 * t;
  const put = (x, y, z, n, c) => { pos.push(x, y, z); nor.push(...n); col.push(...c); return pos.length / 3 - 1; };
  for (let i = 0; i <= NZ; i++) for (let j = 0; j <= NT; j++) { const t = i / NZ, h = half(t), a = (j / NT) * 6.28318, s = Math.sin(a), c = Math.cos(a), up = c; // up 1 = back, -1 = belly
    const back = [0.03, 0.12, 0.17], side = [0.5, 0.62, 0.66], belly = [0.85, 0.9, 0.88], k = clamp01(up * 1.6 - 0.25), b = clamp01(-up * 1.5), line = Math.abs(up - 0.26) < 0.2 ? 0.55 : 1; // a dark back, a stripe, a pale belly
    put(s * h * 0.46, c * h, -LEN / 2 + t * LEN * 0.84, [s, c * 0.6, -0.25 + t * 0.4], side.map((v, q) => lerp(lerp(v, back[q], k), belly[q], b) * line)); }
  for (let i = 0; i < NZ; i++) for (let j = 0; j < NT; j++) { const a = i * (NT + 1) + j, b = a + NT + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const fin = (pts, c, n = [1, 0, 0]) => { const s = pos.length / 3; pts.forEach(([y, z, x = 0]) => put(x, y, z, n, c)); for (let i = 1; i < pts.length - 1; i++) ix.push(s, s + i, s + i + 1); }, F = [0.34, 0.42, 0.4];
  fin([[0, 0.72], [0.44, 1.24], [0.1, 0.98]], F); fin([[0, 0.72], [-0.1, 0.98], [-0.44, 1.24]], F); // the fork of the tail
  fin([[0.24, -0.3], [0.5, 0.08], [0.2, 0.36]], F); fin([[-0.22, 0.05], [-0.42, 0.34], [-0.16, 0.42]], F);
  for (const s of [1, -1]) { fin([[-0.06, -0.52, s * 0.13], [-0.2, -0.16, s * 0.3], [-0.02, -0.26, s * 0.16]], F, [s, 0.3, 0]); const e = pos.length / 3, y = 0.06, z = -0.96; // the eye: a dark disc in a silver ring
    for (const [r, c, o] of [[0.085, [0.9, 0.92, 0.84], 0.0], [0.05, [0.01, 0.012, 0.015], 0.012]]) { const q = pos.length / 3; put(s * (0.115 + o), y, z, [s, 0, 0], c); for (let i = 0; i <= 10; i++) put(s * (0.1 + o), y + Math.sin(i * 0.62832) * r, z + Math.cos(i * 0.62832) * r, [s, 0, 0], c); for (let i = 1; i <= 10; i++) ix.push(q, q + i, q + i + 1); } void e; }
  return { pos, nor, col, ix };
}

export function createFish(birdU, { small }) {
  const B = body(), n = small ? 70 : 130, group = new THREE.Group();
  const fill = (g) => { g.setAttribute("position", new THREE.Float32BufferAttribute(B.pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(B.nor, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(B.col, 3)); g.setIndex(B.ix); return g; };
  const u = { ...G, uKeyDir: birdU.uKeyDir, uKey: birdU.uKey, uFill: birdU.uFill, uGround: birdU.uGround, uWig: { value: 0.2 }, uFlee: { value: 0 }, uShow: { value: 0 }, uC: { value: new THREE.Vector3() }, uD: { value: new THREE.Vector3(0, 0, -1) } };
  const shade = (school) => /* glsl */ `
    ${NOISE} uniform float uUnder,uClipSea,uShow,uFlash; uniform vec3 uKeyDir,uKey,uFill,uGround; varying vec3 vC,vN,vP; varying float vZ;
    void main(){ if(uClipSea>.5&&vP.y<${SEA.toFixed(1)}) discard;
      vec3 V=normalize(cameraPosition-vP),N=normalize(vN); if(dot(N,V)<0.) N=-N;
      float scale=.5+.5*sin(vZ*46.)*sin(vP.y*0.+vZ*13.); vec3 H=normalize(uKeyDir+V); float d=max(dot(N,uKeyDir)*.7+.3,0.),sp=pow(max(dot(N,H),0.),22.),f=pow(1.-max(dot(N,V),0.),3.);
      vec3 c=vC*(uKey*d+mix(uGround,uFill,N.y*.5+.5)*1.5)*(.86+.14*scale)+uKey*sp*vC*2.4+f*uFill*.8+uFlash*vC*.3;
      c=mix(c,c*vec3(.72,.96,1.)+vec3(0.,.02,.03),uUnder); ${school ? "gl_FragColor=vec4(c,uShow*exp(-distance(cameraPosition,vP)*.026));" : "gl_FragColor=vec4(c,1.);"} }`;
  const swim = "float s=smoothstep(-1.3,1.3,p.z); p.x+=sin(ph-p.z*2.1)*amp*s*s; n.z-=cos(ph-p.z*2.1)*amp*s*1.4;";

  // the school
  const g = fill(new THREE.InstancedBufferGeometry()), r = seeded(41), a = []; g.instanceCount = n;
  for (let i = 0; i < n; i++) { const th = r() * 6.283, y = r() * 2 - 1, R = 0.35 + 0.65 * Math.cbrt(r()), k = Math.sqrt(1 - y * y); a.push(Math.cos(th) * k * R, y * R, Math.sin(th) * k * R, r()); }
  g.setAttribute("a", new THREE.InstancedBufferAttribute(new Float32Array(a), 4));
  const school = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, transparent: true, vertexShader: /* glsl */ `
    attribute vec3 color; attribute vec4 a; uniform float uTime,uFlee; uniform vec3 uC,uD; varying vec3 vC,vN,vP; varying float vZ;
    void main(){ vec3 p=position,n=normal; float ph=uTime*(9.+a.w*4.+uFlee*8.)+a.w*40.,amp=.14+uFlee*.12; ${swim}
      vec3 X=normalize(cross(uD,vec3(0.,1.,0.))),Y=vec3(0.,1.,0.);
      // they turn together, in a slow wave through the school; when she comes they burst away from her line
      float tw=uTime*.5+a.x*1.3+a.z; vec3 off=X*(a.x*11.+sin(tw)*1.6)+Y*(a.y*6.+cos(tw*.8)*.8)+uD*(a.z*13.+sin(tw*.6)*2.);
      vec3 out_=normalize(X*(a.x+sign(a.x)*.35)+Y*(a.y*.8+.12)+uD*(.35+a.z*.3)); float e=uFlee*(.65+.35*a.w); vec3 at=uC+off+out_*e*(20.+a.w*22.);
      vec3 D=normalize(mix(uD+X*cos(tw)*.35+Y*sin(tw*.8)*.12,out_,smoothstep(0.,.25,uFlee))),R=normalize(cross(D,vec3(0.,1.,0.))),U=cross(R,D); float roll=sin(tw*1.3+a.w*2.)*.35; vec3 R2=R*cos(roll)+U*sin(roll),U2=U*cos(roll)-R*sin(roll);
      mat3 m=mat3(R2,U2,-D); float k=.8+a.w*.45; vec4 w=vec4(at+m*p*k,1.); vC=color; vZ=position.z; vP=w.xyz; vN=m*n; gl_Position=projectionMatrix*viewMatrix*w; }`, fragmentShader: shade(true) }));
  school.frustumCulled = false; school.renderOrder = 3;

  // the one
  const one = new THREE.Mesh(fill(new THREE.BufferGeometry()), new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: /* glsl */ `
    attribute vec3 color; uniform float uTime,uWig; varying vec3 vC,vN,vP; varying float vZ;
    void main(){ vec3 p=position,n=normal; float ph=uTime*17.,amp=uWig; ${swim} vC=color; vZ=position.z; vec4 w=modelMatrix*vec4(p,1.); vP=w.xyz; vN=mat3(modelMatrix)*n; gl_Position=projectionMatrix*viewMatrix*w; }`, fragmentShader: shade(false) }));
  one.frustumCulled = false; group.add(school, one);

  // sea water running off it once it is in the air
  const D = 26, dg = new THREE.InstancedBufferGeometry(), da = []; for (let i = 0; i < D; i++) da.push(r() - 0.5, r(), r() - 0.5, r());
  dg.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); dg.setIndex([0, 1, 2, 0, 2, 3]); dg.setAttribute("a", new THREE.InstancedBufferAttribute(new Float32Array(da), 4)); dg.instanceCount = D;
  const du = { ...G, uAt: { value: new THREE.Vector3() }, uX: { value: new THREE.Vector3(1, 0, 0) }, uV: { value: new THREE.Vector3() }, uOn: { value: 0 } };
  const drip = new THREE.Mesh(dg, new THREE.ShaderMaterial({ uniforms: du, transparent: true, depthWrite: false, vertexShader: `attribute vec4 a; uniform float uTime,uOn; uniform vec3 uAt,uX,uV; varying vec2 q; varying float al; void main(){ q=position.xy; float t=fract(uTime*(.9+a.y*.6)+a.w); vec3 p=uAt+uX*a.x*2.1+vec3(0.,-.25-7.*t*t,0.)-uV*t; al=uOn*smoothstep(0.,.08,t)*(1.-t)*step(${SEA.toFixed(1)},p.y); vec4 v=viewMatrix*vec4(p,1.); v.xy+=position.xy*vec2(1.,1.+t*3.)*(.025+a.y*.05); gl_Position=projectionMatrix*v; if(al<.01) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: `varying vec2 q; varying float al; void main(){ float r=length(q); if(r>1.) discard; gl_FragColor=vec4(vec3(1.,.9,.74)*(.55+.9*smoothstep(.6,0.,length(q-vec2(-.3,.35)))),al*(.45+.55*r)); }` }));
  drip.frustumCulled = false; drip.renderOrder = 7; group.add(drip);

  const M = new THREE.Vector3(), Q0 = new THREE.Quaternion(), hold = new THREE.Vector3(), neck = new THREE.Vector3(0, 0.12, -1.25), qh = new THREE.Quaternion(), qa = new THREE.Quaternion(), AX = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)], ACROSS = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, Math.PI / 2 + 0.12, 0.1, "YXZ")), m = new THREE.Matrix4();
  const REST = new THREE.Vector3(), QR = new THREE.Quaternion(); let lay = 0, grip = 0, flee = 0, since = 99, was = -1;
  return {
    group, u, get grip() { return grip * (1 - smooth(0.42, 0.5, lay)); },
    /** 0 in her bill, 1 on the nest; halfway she is bent down to it */
    get lay() { return lay; },
    /** where it ends up: on its side, across the twigs at the edge of the nest */
    home(at, turn) { REST.copy(at); QR.setFromEuler(new THREE.Euler(0.1, turn, 1.25, "YXZ")); },
    /** where they meet, and which way everything is swimming */
    meet(at, dir) { M.copy(at); u.uC.value.copy(at).addScaledVector(dir, 3); u.uD.value.copy(dir); Q0.setFromRotationMatrix(m.lookAt(new THREE.Vector3(), dir, AX[1])); },
    /** The scroll says when; the clock says how fast, so a hard flick still shows the snap and the school breaking up. */
    update(p, dt, { from, at, bird, under, vel }) {
      const got = p >= at ? 1 : 0, run = smooth(at - 0.0018, at + 0.0006, p), jump = !(dt > 0) || Math.abs(p - was) > 0.03; if (dt > 0 || was < 0) { since = got ? (was < at && !jump ? 0 : since + dt) : 99; was = p; }
      grip = jump && dt > 0 ? got : clamp01(grip + Math.sign(got - grip) * dt * 6); { const to = smooth(0.9735, 0.9835, p); lay = jump && dt > 0 ? to : lay + Math.max(-dt * 0.9, Math.min(dt * 0.9, to - lay)); }
      flee = jump && dt > 0 ? run : flee + Math.max(-dt * 1.6, Math.min(dt * 1.6, run - flee));
      const near = under && p > from && p < at + 0.012; school.visible = near; u.uFlee.value = flee; u.uShow.value = smooth(from, from + 0.0025, p) * (1 - smooth(at + 0.006, at + 0.012, p)); one.visible = (near || got > 0) && p > from; du.uOn.value = got && !under ? 1 - smooth(at + 0.036, at + 0.05, p) : 0; drip.visible = du.uOn.value > 0.01; if (!one.visible) return;
      const h = birdU.uHead.value; qh.setFromAxisAngle(AX[2], h.z).multiply(qa.setFromAxisAngle(AX[1], h.x)).multiply(qa.setFromAxisAngle(AX[0], h.y)); // the same turn of the neck as in her own shader
      hold.set(0, 0.06, -3.42).sub(neck).applyQuaternion(qh).add(neck); hold.y += bird.children[0].position.y; hold.multiply(bird.scale).applyQuaternion(bird.quaternion).add(bird.position); qa.copy(bird.quaternion).multiply(qh).multiply(ACROSS);
      const k = grip * grip * (3 - 2 * grip), T = u.uTime.value; one.position.copy(M).lerp(hold, k); one.quaternion.copy(Q0).slerp(qa, k); one.scale.setScalar(lerp(1, bird.scale.x, k) * 1.02); { const d = smooth(0.42, 0.58, lay); if (d > 0) { one.position.lerp(REST, d); one.quaternion.slerp(QR, d); } } u.uWig.value = lay > 0.5 ? 0.02 : got ? 0.02 + 0.3 * Math.exp(-since * 0.9) + 0.13 * smooth(0.93, 1, Math.sin(T * 0.8)) * (p < 0.95 ? 1 : 0.35) : 0.15 + 0.2 * flee;
      du.uAt.value.copy(hold); du.uX.value.copy(AX[0]).applyQuaternion(bird.quaternion); du.uV.value.copy(vel);
    },
  };
}
