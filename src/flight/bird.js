import * as THREE from "three";
import { G, NOISE, clamp01, lerp, seeded } from "./glsl.js";

/*
 * Halcyon smyrnensis, the white-throated kingfisher, built feather by feather in code.
 * Forward is -Z, wings along X, wingspan about 12 units. One mesh, one draw call: the vertex shader
 * is the skeleton (shoulder, wrist, a fan angle per feather), so she can flap, glide, fold and dive.
 */
const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const BLUE = lin("#0fa3c9"), DEEP = lin("#0a5f9e"), CHEST = lin("#7d3519"), WHITE = lin("#f2ece0"), DARK = lin("#14161c"), BILL = lin("#d9301c"), EYE = lin("#050404");
const mix3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// body rings: z, half width, half height, centre height
const RINGS = [[-2.46, 0.13, 0.13, 0.16], [-2.3, 0.36, 0.34, 0.2], [-2.0, 0.6, 0.57, 0.26], [-1.6, 0.7, 0.68, 0.27], [-1.2, 0.68, 0.67, 0.2], [-0.8, 0.75, 0.74, 0.08], [-0.25, 0.86, 0.84, -0.02], [0.4, 0.84, 0.79, -0.04], [1.0, 0.68, 0.6, 0.0], [1.6, 0.42, 0.36, 0.06], [2.2, 0.2, 0.13, 0.1]];
function ring(z) {
  let i = 0; while (i < RINGS.length - 2 && z > RINGS[i + 1][0]) i++;
  const a = RINGS[i], b = RINGS[i + 1], t = clamp01((z - a[0]) / (b[0] - a[0])), s = t * t * (3 - 2 * t);
  return [1, 2, 3].map((k) => lerp(a[k], b[k], s));
}
const surf = (z, th) => { const [w, h, y] = ring(z); return [Math.sin(th) * w, y + Math.cos(th) * h, z]; }; // th 0 = back, PI = belly

export function createBird() {
  const R = seeded(7), pos = [], nor = [], col = [], uv = [], aW = [], piv = [], side = [], ix = [];
  const put = (p, n, c, u, v, w, pv, s) => { pos.push(...p); nor.push(...n); col.push(...c); uv.push(u, v); aW.push(...w); piv.push(...pv); side.push(s); return side.length - 1; };

  function plumage(z, th, r) {
    const up = Math.cos(th); // 1 back, -1 belly
    const bib = z < -0.05 && z > -2.35 && up < lerp(-0.05, -0.5, clamp01((z + 2.3) / 2.2)) + r * 0.12;
    if (bib) return WHITE;
    if (z > -0.75 && up > 0.25 + r * 0.1) return mix3(BLUE, DEEP, r * 0.6);
    return mix3(mix3(CHEST, lin("#a34f25"), clamp01(-up) * 0.5), lin("#4d1d0e"), r * 0.8);
  }
  // under-body, so nothing shows through between feathers
  const NZ = 26, NT = 22, base = side.length;
  for (let i = 0; i <= NZ; i++) for (let j = 0; j <= NT; j++) {
    const z = lerp(-2.46, 2.2, i / NZ), th = (j / NT) * Math.PI * 2, [w, h, y] = ring(z), n = new THREE.Vector3(Math.sin(th) / w, Math.cos(th) / h, 0).normalize();
    put([Math.sin(th) * w * 0.96, y + Math.cos(th) * h * 0.96, z], n.toArray(), plumage(z, th, 0.5).map((v) => v * 0.6), 0, 0.5, [0, 0, 0, 0], [0, 0, 0], 1);
  }
  for (let i = 0; i < NZ; i++) for (let j = 0; j < NT; j++) { const a = base + i * (NT + 1) + j, b = a + NT + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }

  // contour feathers, laid like roof tiles from tail to head
  const V = (a) => new THREE.Vector3(...a);
  for (let z = 1.95; z > -2.3; z -= 0.15) {
    const n = Math.round(10 + ring(z)[0] * 26), off = R();
    for (let k = 0; k < n; k++) {
      const th = ((k + off + (R() - 0.5) * 0.4) / n) * Math.PI * 2, zz = z + (R() - 0.5) * 0.17;
      const p = V(surf(zz, th)), back = V(surf(zz + 0.08, th)).sub(p).normalize(), across = V(surf(zz, th + 0.05)).sub(p).normalize(), n3 = across.clone().cross(back).normalize();
      if (n3.dot(V([Math.sin(th), Math.cos(th), 0])) < 0) n3.negate();
      const L = (zz < -1.1 ? 0.27 : 0.46) * (0.75 + R() * 0.5), W = L * 0.42, c = plumage(zz, th, R()), s0 = side.length;
      for (let i = 0; i <= 3; i++) for (const u of [-1, 0, 1]) {
        const t = i / 3, w = W * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(t * 1.5 - 0.5), 2.6)));
        const q = p.clone().addScaledVector(back, t * L).addScaledVector(across, u * w).addScaledVector(n3, 0.02 + 0.055 * t - Math.abs(u) * 0.03);
        put(q.toArray(), n3.clone().addScaledVector(across, u * 0.35).addScaledVector(back, t * 0.25).normalize().toArray(), c, u, t, [0, 0, 0, 0], [0, 0, 0], 1);
      }
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const a = s0 + i * 3 + j; ix.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); }
    }
  }

  // flight feathers: a vane that points along +Z from its root; the shader fans it out
  function feather(part, root, fan, hand, L, W, paint, s, lift = 0, tip = 0.5) {
    const s0 = side.length, NV = 9;
    for (let i = 0; i <= NV; i++) for (const u of [-1, -0.5, 0, 0.5, 1]) {
      const t = i / NV, w = W * Math.min(1, 0.35 + t * 3.2) * Math.pow(Math.max(0, 1 - Math.pow(t, 5)), tip) * (u > 0 ? 0.72 : 1);
      put([u * w, lift * t - 0.05 * u * u * W * 3 + 0.03 * Math.abs(u), t * L], [-u * 0.32, 1, -0.08], paint(t, u), u, t, [part, fan, hand, t], root, s);
    }
    for (let i = 0; i < NV; i++) for (let j = 0; j < 4; j++) { const a = s0 + i * 5 + j; ix.push(a, a + 5, a + 1, a + 1, a + 5, a + 6); }
  }
  for (const s of [1, -1]) {
    for (let i = 0; i < 10; i++) { // primaries: blue base, the white flash she shows in flight, black tips
      const k = i / 9, L = lerp(2.35, 3.15, Math.sin(k * 2.2) * 0.85 + 0.1);
      feather(1, [2.25 + k * 0.95, -0.012 * i, -0.34 - k * 0.12], lerp(0.2, 1.36, Math.pow(k, 0.92)), 1, L, 0.27, (t, u) => (t > 0.62 ? DARK : t > 0.3 ? mix3(WHITE, BLUE, u > 0.4 ? 0.55 : 0.05) : BLUE), s, -0.05, 0.42);
    }
    for (let i = 0; i < 13; i++) { const k = i / 12; feather(1, [0.1 + k * 2.15, -0.02, -0.2 - k * 0.12], lerp(-0.1, 0.18, k), k > 0.93 ? 1 : 0, lerp(1.9, 2.28, Math.sin(k * 2.6)), 0.25, (t, u) => mix3(mix3(BLUE, DEEP, t * 0.8), DARK, t > 0.9 ? 0.6 : 0.12 * Math.abs(u)), s, 0, 0.45); }
    const rows = [[17, 1.12, 0.19, 0.05, (t) => mix3(BLUE, DEEP, 0.15 + t * 0.3)], [19, 0.8, 0.16, 0.1, (t) => mix3(DARK, DEEP, 0.12 + t * 0.25)], [21, 0.52, 0.13, 0.145, (t) => mix3(CHEST, lin("#a04a22"), t)]]; // coverts
    rows.forEach(([n, L, W, y, paint]) => { for (let i = 0; i < n; i++) { const k = i / (n - 1), x = 0.05 + k * 3.0; feather(1, [x, y, -0.36 - k * 0.14 + (0.145 - y) * 0.9], lerp(-0.12, 0.95, Math.pow(k, 2.4)), x > 2.3 ? 1 : 0, L * lerp(1, 0.86, k), W, paint, s, 0.02); } });
    for (let i = 0; i < 18; i++) { const k = i / 17, x = 0.05 + k * 2.9; feather(1, [x, -0.09, -0.4 - k * 0.1], lerp(-0.1, 0.8, k * k), x > 2.3 ? 1 : 0, 0.95, 0.19, (t) => mix3(lin("#a5552c"), WHITE, t * 0.35), s, -0.03); } // under-wing
  }
  for (let i = 0; i < 12; i++) { const k = i / 11 - 0.5; feather(2, [k * 0.3, 0.1 - Math.abs(k) * 0.05, 1.75], k * 0.62, 0, 2.05 - Math.abs(k) * 0.4, 0.2, (t) => mix3(BLUE, DEEP, t * 0.5 + Math.abs(k) * 0.3), k < 0 ? 1.0001 : 1, 0.0, 0.35); }

  // the bill, and the eyes
  function cone(z0, z1, y0, y1, w, h, c, flat, low = 0) {
    const s0 = side.length, n = 10, m = 8;
    for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) {
      const t = i / m, th = (j / n) * Math.PI * 2, r = Math.pow(1 - t, 0.72);
      put([Math.sin(th) * w * r, lerp(y0, y1, t) + Math.cos(th) * h * r * (Math.cos(th) * flat > 0 ? 0.35 : 1), lerp(z0, z1, t)], [Math.sin(th), Math.cos(th), -0.15], mix3(c, lin("#7e1409"), t * 0.35), 0, 0.5, [3, low, 0, 0], [0, 0, 0], 1);
    }
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = s0 + i * (n + 1) + j, b = a + n + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  cone(-2.25, -4.25, 0.24, 0.13, 0.25, 0.23, BILL, -1);
  cone(-2.25, -4.1, 0.15, 0.1, 0.22, 0.19, BILL, 1, 1);
  for (const s of [1, -1]) { const g = new THREE.SphereGeometry(0.17, 20, 14), s0 = side.length, p = g.attributes.position; for (let i = 0; i < p.count; i++) put([p.getX(i) + s * 0.56, p.getY(i) + 0.4, p.getZ(i) - 2.04], [p.getX(i) / 0.17, p.getY(i) / 0.17, p.getZ(i) / 0.17], EYE, 0, 0.5, [4, 0, 0, 0], [0, 0, 0], 1); for (const i of g.index.array) ix.push(s0 + i); }

  const g = new THREE.BufferGeometry(), F = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
  F("position", pos, 3); F("normal", nor, 3); F("color", col, 3); F("uv", uv, 2); F("aW", aW, 4); F("aPivot", piv, 3); F("aSide", side, 1);
  g.setIndex(ix);

  const u = {
    ...G, uFlap: { value: 0 }, uHand: { value: 0 }, uFold: { value: 0 }, uFlex: { value: 0 }, uSpread: { value: 0.6 }, uTwist: { value: 0 }, uHead: { value: new THREE.Vector3() }, uBeak: { value: 0 }, uBlink: { value: 0 },
    uReal: { value: 0 }, uForm: { value: 1 }, uCool: { value: 0 }, uHeat: { value: 0 }, uKeyDir: { value: new THREE.Vector3(0.3, 0.8, 0.5) }, uKey: { value: new THREE.Color(1, 1, 1) }, uFill: { value: new THREE.Color(0.1, 0.12, 0.15) }, uGround: { value: new THREE.Color(0.05, 0.04, 0.03) },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec3 color,aPivot; attribute vec4 aW; attribute float aSide;
      uniform float uFlap,uHand,uFold,uFlex,uSpread,uTwist,uBeak; uniform vec3 uHead;
      varying vec3 vC,vN,vP,vO; varying vec2 vUv; varying float vPart;
      vec3 rx(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}
      vec3 ry(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}
      vec3 rz(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z);}
      void main(){
        vec3 p=position,n=normal;
        if(aW.x>.5&&aW.x<1.5){
          const vec3 W=vec3(2.3,0.,-.36);
          float fan=aW.y*mix(1.,.10,uFold);
          p.y+=aW.w*aW.w*uFlex*(.25+aW.z*.75);
          n=normalize(n+vec3(0.,0.,-uFlex*aW.w*.5));
          p=ry(p,fan); n=ry(n,fan); p+=aPivot*vec3(1.,mix(1.,1.6,uFold),1.);
          float hy=-uFold*.42; vec3 q=rz(ry(p-W,hy*aW.z),uHand*aW.z)+W;
          p=mix(p,q,aW.z); n=mix(n,rz(ry(n,hy),uHand),aW.z);
          float sw=-uFold*1.22;
          p=rz(ry(rx(p,uTwist),sw),uFlap); n=rz(ry(rx(n,uTwist),sw),uFlap);
          p+=vec3(.55,.34,-.72); p.x*=aSide; n.x*=aSide;
        } else if(aW.x>1.5&&aW.x<2.5){
          float a=aW.y*uSpread; p.y+=aW.w*aW.w*uFlex*-.3; p=ry(p,a)+aPivot; n=ry(n,a);
        }
        vO=p;
        if(aW.x<.5||aW.x>2.5){ // the head turns on the neck, and the lower bill drops when she calls
          if(aW.x>2.5&&aW.x<3.5&&aW.y>.5){ vec3 h=vec3(0.,.12,-2.2); p=rx(p-h,-uBeak*.34)+h; }
          float k=smoothstep(-.85,-1.75,vO.z); vec3 q=vec3(0.,.12,-1.25); p=rz(ry(rx(p-q,uHead.y*k),uHead.x*k),uHead.z*k)+q; n=rz(ry(rx(n,uHead.y*k),uHead.x*k),uHead.z*k); }
        vC=color; vUv=uv; vPart=aW.x;
        vec4 w=modelMatrix*vec4(p,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*n);
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader: /* glsl */ `
      ${NOISE}
      uniform float uForm,uCool,uReal,uHeat,uFlash,uTime,uUnder,uClipSea,uBlink; uniform vec3 uKeyDir,uKey,uFill,uGround;
      varying vec3 vC,vN,vP,vO; varying vec2 vUv; varying float vPart;
      void main(){
        if(uClipSea>.5&&vP.y<-16.) discard;
        float made=1.; if(uForm<.999){ made=uForm*1.7-.35-(vO.z*.12+.5+(vn3(vO*2.6)-.5)*.34); if(made<0.) discard; } // coming together, from the bill back
        vec3 V=normalize(cameraPosition-vP), N=normalize(vN); if(dot(N,V)<0.) N=-N;
        float feather=step(vPart,2.5);
        float barb=sin((vUv.y*46.-abs(vUv.x)*9.)*3.14), aa=1.-smoothstep(.35,1.2,fwidth(vUv.y*46.));
        float shaft=1.-smoothstep(.02,.02+max(fwidth(vUv.x)*1.4,.05),abs(vUv.x));
        float edge=smoothstep(.62,1.,abs(vUv.x))+smoothstep(.86,1.,vUv.y);
        N=normalize(N+feather*barb*aa*.05*vec3(1.,0.,1.));
        vec3 c=mix(vC,vec3(.20,.075,.035),step(3.5,vPart)*uBlink); float f=pow(1.-max(dot(N,V),0.),3.);
        float isBlue=smoothstep(.05,.25,c.b-c.r)*feather;
        c=mix(c,vec3(.02,.12,.62)*1.1,isBlue*smoothstep(.15,.95,1.-dot(N,V))*.55); // structural blue: it shifts with the angle, there is no pigment
        c*=1.-feather*(edge*.34+(.5+.5*barb)*aa*.14); c+=feather*shaft*c*.35;
        float d=dot(N,uKeyDir), wrap=max((d+.25)/1.25,0.), through=max(-d,0.)*feather*step(.5,vPart);
        vec3 H=normalize(uKeyDir+V);
        float gloss=vPart>3.5?220.:vPart>2.5?50.:18.;
        float sp=pow(max(dot(N,H),0.),gloss)*(vPart>3.5?3.*(1.-uBlink):vPart>2.5?.7:.16+isBlue*.4);
        vec3 lit=c*(uKey*(wrap+through*.55)+mix(uGround,uFill,N.y*.5+.5)+uFlash*vec3(.55,.7,.8));
        float rim=f*mix(1.,.35,feather); if(vPart>3.5) lit+=(1.-uBlink)*(vec3(1.,.95,.85)*smoothstep(.955,.975,dot(N,normalize(V+vec3(0.,.75,0.)+cross(V,vec3(0.,1.,0.))*.35)))*1.6+vec3(.10,.045,.02)*(1.-smoothstep(.3,.75,dot(N,V)))); lit+=uKey*sp+rim*(uFill*.9+uKey*.07+uFlash*.3);
        // starlight form: only the drawing of a bird
        float tw=h21(floor(vUv*vec2(3.,9.)+vO.xz*7.));
        vec3 ghost=vec3(.004,.010,.018)+vec3(.42,.80,1.)*(f*.55+feather*(edge*.34+shaft*.5)*(.3+.7*wrap)+pow(tw,24.)*2.2*(.6+.4*sin(uTime*2.+tw*90.)))+c*.10*wrap;
        ghost+=(vPart>2.5?vec3(1.,.22,.08)*.6*(f+.35):vec3(0.));
        ghost=mix(ghost,ghost*1.5+vec3(.05,.13,.19)+vec3(1.,.72,.36)*(f*.9+feather*(edge*.55+shaft*.5)),uCool);
        float w=vO.z*.12+.5+(vn3(vO*2.6)-.5)*.34, line=uReal*1.7-.35;
        float real=smoothstep(line+.02,line-.02,w), ember=exp(-sq((w-line)*16.))*step(.001,uReal)*step(uReal,.999);
        vec3 o=mix(ghost,lit,real)+ember*mix(vec3(5.,1.5,.25),vec3(1.2,3.2,4.2),uCool);
        // re-entry heat gathers on whatever faces forward
        float nose=pow(clamp(-vN.z*.0+1.-smoothstep(-4.3,.8,vO.z),0.,1.),1.5);
        o+=uHeat*(nose*vec3(2.6,.62,.10)+f*vec3(1.6,.5,.12));
        o=mix(o,o*vec3(.45,.85,.95)+vec3(0.,.03,.04),uUnder);
        o+=vec3(1.1,2.6,3.6)*exp(-made*22.)*step(uForm,.999);
        gl_FragColor=vec4(o,1.);
      }`,
  });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false;
  const group = new THREE.Group(); group.add(mesh);

  let phase = 0;
  /** pose: { beat (wingbeats a second), amp, fold, glide (raised wings), spread } */
  function update(dt, pose) {
    phase += dt * pose.beat * Math.PI * 2;
    const s = Math.sin(phase), lag = Math.sin(phase - 0.95), open = 1 - pose.fold;
    u.uFlap.value = (s * 0.62 * pose.amp + pose.glide * 0.2) * lerp(1, 0.08, pose.fold) - pose.fold * (pose.perch ? 0.55 : 0.18);
    u.uHand.value = (lag * 0.5 * pose.amp - 0.1 * pose.glide) * open;
    u.uFlex.value = (-Math.cos(phase) * 0.55 * pose.amp + 0.34) * open;
    u.uTwist.value = Math.cos(phase) * 0.2 * pose.amp * open;
    u.uFold.value = pose.fold; u.uSpread.value = pose.spread;
    mesh.position.y = -s * 0.32 * pose.amp * open;
    return phase;
  }
  /* She is made of the satellite's own signal: every point starts on its hull and flies to one of her feathers, wherever that feather is by then.
     The same vertex shader as hers, so the cloud of light already beats its wings. */
  const mu = { ...u, uK: { value: 0 }, uSat: { value: new THREE.Matrix4() }, uPx: { value: 1 } }; let motes = null;
  function signal(points, small) {
    const n = side.length, from = new Float32Array(n * 3), gg = new THREE.BufferGeometry(), pick = [], step = Math.max(1, Math.floor(n / (small ? 5000 : 11000))), rr = seeded(23);
    for (let i = 0; i < n; i += step) { pick.push(i); const j = Math.floor(rr() * (points.length / 3)) * 3; from.set([points[j], points[j + 1], points[j + 2]], i * 3); }
    for (const k in g.attributes) gg.setAttribute(k, g.attributes[k]); gg.setAttribute("aFrom", new THREE.BufferAttribute(from, 3)); gg.setIndex(pick);
    motes = new THREE.Points(gg, new THREE.ShaderMaterial({ uniforms: mu, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: mat.vertexShader.replace("void main(){", `attribute vec3 aFrom; uniform float uK,uPx; uniform mat4 uSat; varying float vA,vR; float hh(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }\n void main(){`).replace("gl_Position=projectionMatrix*viewMatrix*w;", `
        float r=hh(float(gl_VertexID)*.37+1.),r2=hh(float(gl_VertexID)*.71+9.),t=clamp((uK-r*.45)/.55,0.,1.),e=t*t*(3.-2.*t); vec3 a=(uSat*vec4(aFrom,1.)).xyz,b=w.xyz,ax=normalize(b-a),X=normalize(cross(ax,vec3(0.,1.,0.))),Y=cross(X,ax);
        float s=sin(3.14159*e),g=r2*6.283+e*5.; vec3 q=mix(a,b,e)+(X*cos(g)+Y*sin(g))*s*(1.2+r2*r2*7.)+vec3(0.,s*4.5,0.); vec4 v=viewMatrix*vec4(q,1.);
        vR=r2; vA=smoothstep(0.,.06,t)*(1.-smoothstep(.93,1.,t)*.75)*(1.-smoothstep(1.02,1.3,uK)); gl_PointSize=clamp(uPx*(.05+.10*r2*r2)/max(-v.z,.5),1.,14.*uPx/900.); gl_Position=projectionMatrix*v; if(vA<.01||-v.z<.6) gl_Position=vec4(2.,2.,2.,1.);`),
      fragmentShader: "varying float vA,vR; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; gl_FragColor=vec4(mix(vec3(.35,.85,1.25),vec3(1.5,1.,.55),step(.86,vR))*(1.-d*d)*vA*1.3,1.); }" }));
    motes.frustumCulled = false; motes.renderOrder = 9; motes.visible = false; return motes;
  }
  return { group, u, mu, signal, update, triangles: ix.length / 3 };
}
