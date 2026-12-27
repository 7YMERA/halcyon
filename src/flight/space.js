import * as THREE from "three";
import { G, NOISE, seeded, smooth, lerp } from "./glsl.js";

/* The satellite carries her. The pointer sees through its hull; Enter opens it. */
/* Orbit: the planet, its air, the real Pleiades (Alcyone is the brightest) and NASA's rain satellite. */
export const R = 3000;
const RAD = Math.PI / 180;
const geoDir = (lat, lon) => new THREE.Vector3(Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.sin(lat * RAD), -Math.cos(lat * RAD) * Math.sin(lon * RAD));

const band01 = (a, b, c, d, x) => smooth(a, b, x) * (1 - smooth(c, d, x));
export function createSpace(base, { small }) {
  const group = new THREE.Group(), planet = new THREE.Group(); group.add(planet);
  const sun = new THREE.Vector3(-0.62, 0.2, -0.76).normalize();
  const loader = new THREE.TextureLoader();
  const tex = (f, srgb) => loader.loadAsync(`${base}earth/${f}`).then((t) => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; return t; });
  const kl = geoDir(3.14, 101.69);
  const u = { ...G, uDay: { value: null }, uLights: { value: null }, uCloud: { value: null }, uNorm: { value: null }, uSpaceSun: { value: sun }, uKl: { value: new THREE.Vector3() }, uNear: { value: 0 }, uEast: { value: new THREE.Vector3() }, uNorth: { value: new THREE.Vector3() }, uScan: { value: 0 }, uFall: { value: 0 }, uLine: { value: 0 } };
  const earth = new THREE.Mesh(new THREE.SphereGeometry(R, small ? 96 : 160, small ? 64 : 110), new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: `varying vec2 vUv; varying vec3 vN,vP,vO; void main(){ vUv=uv; vO=normal; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `${NOISE}
      uniform sampler2D uDay,uLights,uCloud,uNorm; uniform vec3 uSpaceSun,uKl; uniform float uTime,uNear,uScan,uLine,uFall; uniform vec3 uEast,uNorth;
      varying vec2 vUv; varying vec3 vN,vP,vO;
      void main(){
        vec3 N=normalize(vN),V=normalize(cameraPosition-vP);
        vec3 T=normalize(cross(vec3(0.,1.,0.),N)),B=cross(N,T); vec2 nm=texture2D(uNorm,vUv).xy*2.-1.;
        vec3 Nb=normalize(N+(T*nm.x+B*nm.y)*.7);
        vec3 day=texture2D(uDay,vUv).rgb; float sea=smoothstep(.02,.14,day.b-day.r*.9);
        float dl=dot(N,uSpaceSun),term=smoothstep(-.10,.30,dl);
        float det=fbm3(vO*26.+vec3(uTime*.006,0.,0.)),fine=fbm3(vO*150.);
        float cl=texture2D(uCloud,vUv+vec2(uTime*.00025,0.)).r; cl=clamp(cl*1.25*(.45+det*.95)+(fine-.5)*.35*smoothstep(.1,.5,cl),0.,1.);
        float kd=distance(vO,uKl); float storm=smoothstep(.115,.012,kd+(det-.5)*.10); cl=max(cl,storm*(.72+fine*.5));
        vec3 H=normalize(uSpaceSun+V);
        vec3 c=day*vec3(.86,.98,1.12)*max(dot(Nb,uSpaceSun)+.06,0.)*1.7*term;
        c+=sea*pow(max(dot(N,H),0.),90.)*vec3(1.,.82,.6)*1.3*term;
        vec3 li=texture2D(uLights,vUv).rgb; float g=max(li.r,max(li.g,li.b)); c+=vec3(1.,.62,.28)*pow(g,1.5)*5.*(1.-term)*(1.-cl*.8);
        c+=day*vec3(.05,.085,.14)*(1.-term);
        vec3 cc=mix(vec3(.030,.048,.075),vec3(1.,.98,.95)*(max(dl,0.)*1.35+.05),term); cc=mix(cc,cc*vec3(1.25,.72,.42),exp(-sq((dl-.06)*9.))*.7);
        c=mix(c,cc,cl*.93);
        // lightning over the peninsula, seen from above
        float t=floor(uTime*7.),fl=step(.72,h11(t))*h11(t+3.); vec3 lp=normalize(uKl+(vec3(h11(t+1.),h11(t+5.),h11(t+9.))-.5)*.10);
        c+=storm*fl*exp(-distance(vO,lp)*70.)*vec3(.65,.85,1.)*5.;
        if(uScan>.01&&kd<.2){ // what the satellite's radar sees: rain, in coloured cells, freshest behind the beam
          vec2 g=vec2(dot(vO,uEast),dot(vO,uNorth)),id=floor(g/.0042),ce=abs(fract(g/.0042)-.5); float r=length(id*.0042),x=fbm(id*.17+3.)*1.25*smoothstep(.150,.03,r+(h21(id)-.5)*.02); vec3 rc=mix(vec3(.02,.30,.55),vec3(.05,.85,.45),smoothstep(.22,.42,x)); rc=mix(rc,vec3(1.,.80,.12),smoothstep(.46,.60,x)); rc=mix(rc,vec3(1.,.22,.05),smoothstep(.64,.78,x));
          float dl2=abs(g.y-uLine),fresh=exp(-dl2*16.); c+=uScan*rc*smoothstep(.16,.26,x)*step(max(ce.x,ce.y),.41)*(.28+1.2*fresh); c+=uScan*vec3(.5,.95,1.)*exp(-dl2*900.)*smoothstep(.135,.12,abs(g.x))*1.6; }
        float f=pow(1.-max(dot(N,V),0.),2.6); c+=vec3(.13,.42,1.)*f*(smoothstep(-.28,.5,dl)*1.5+.035);
        if(uFall>.001){ float a=fbm3(vO*420.+vec3(0.,uTime*.03,0.)),b=fbm3(vO*1400.+a*2.); float k=.35+1.5*smoothstep(.30,.72,a*.65+b*.35); c=mix(c,c*k*vec3(.20,.34,.48),uFall); c+=uFall*step(.62,h11(t+17.))*h11(t+23.)*smoothstep(.45,.75,a)*exp(-distance(vO,lp)*26.)*vec3(.45,.70,1.)*1.2; }
        c=mix(c,vec3(.05,.09,.13),uNear);
        gl_FragColor=vec4(c,1.);
      }` }));
  planet.add(earth);
  const air = new THREE.Mesh(new THREE.SphereGeometry(R * 1.045, 128, 96), new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 vP,vC; void main(){ vC=(modelMatrix*vec4(0.,0.,0.,1.)).xyz; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `uniform vec3 uSpaceSun; uniform float uNear; varying vec3 vP,vC;
      void main(){ vec3 d=normalize(vP-cameraPosition),oc=vC-cameraPosition; float b=dot(oc,d); vec3 q=cameraPosition+d*b; float h=(length(q-vC)-${R}.)/${R}.;
        float a=exp(-max(h,0.)*120.)*step(0.,b)+exp(-max(h,0.)*42.)*.22; vec3 n=normalize(q-vC); float s=smoothstep(-.35,.45,dot(n,uSpaceSun));
        vec3 c=mix(vec3(.10,.36,1.),vec3(.55,.82,1.),exp(-max(h,0.)*260.)); c=mix(vec3(1.,.42,.14),c,smoothstep(-.12,.22,dot(n,uSpaceSun)));
        gl_FragColor=vec4(c*a*(s*2.3+.03)*(1.-uNear),1.); }` }));
  planet.add(air);

  // KL's direction is turned to face up, north ahead; `ahead` tips it toward the horizon for the opening
  const north = new THREE.Vector3(0, 1, 0).addScaledVector(kl, -kl.y).normalize(), east = north.clone().cross(kl);
  const q0 = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)).multiply(new THREE.Matrix4().makeBasis(east, kl, north.clone().negate()).transpose()));
  const qx = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0); u.uKl.value.copy(kl); u.uEast.value.copy(east); u.uNorth.value.copy(north);

  // stars
  const rnd = seeded(41), N = small ? 1800 : 4200, sp = [], sa = [];
  const star = (d, size, warm, seed) => { sp.push(d.x * 9000, d.y * 9000, d.z * 9000); sa.push(size, warm, seed); };
  for (let i = 0; i < N; i++) { const z = rnd() * 2 - 1, a = rnd() * 6.283, r = Math.sqrt(1 - z * z); star(new THREE.Vector3(r * Math.cos(a), z, r * Math.sin(a)), 0.7 + Math.pow(rnd(), 9) * 3.6, rnd(), rnd()); }
  // the Pleiades at their true places in the sky (degrees), drawn much larger than life: RA, Dec, brightness
  const PL = [[56.871, 24.105, 1], [57.291, 24.053, 0.62], [57.297, 24.137, 0.34], [56.582, 23.948, 0.5], [56.219, 24.113, 0.58], [56.457, 24.368, 0.54], [56.302, 24.467, 0.42], [56.201, 24.29, 0.28], [56.477, 24.555, 0.26]];
  const c0 = new THREE.Vector3(0.36, 0.3, -1).normalize(), right = new THREE.Vector3(0, 1, 0).cross(c0).normalize().negate(), up = right.clone().cross(c0).normalize().negate(); if (up.y < 0) up.negate();
  const glow = [];
  for (const [ra, de, m] of PL) { const d = c0.clone().addScaledVector(right, -(ra - 56.871) * 0.91 * 0.2).addScaledVector(up, (de - 24.105) * 0.2).normalize(); star(d, 3 + m * 7, 0, rnd()); glow.push([d, m]); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute("a", new THREE.Float32BufferAttribute(sa, 3));
  const su = { ...G, uDpr: { value: 1 }, uFade: { value: 1 } };
  const stars = new THREE.Points(sg, new THREE.ShaderMaterial({ uniforms: su, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 a; uniform float uTime,uDpr; varying vec3 c; varying float s; void main(){ s=a.x; c=mix(vec3(.62,.8,1.),vec3(1.,.84,.64),a.y*step(.5,a.y))*(.75+.25*sin(uTime*(1.+a.z*3.)+a.z*60.)); gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); gl_PointSize=(1.2+a.x*1.5)*uDpr; }`,
    fragmentShader: `uniform float uFade; varying vec3 c; varying float s; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=length(q); gl_FragColor=vec4(c*uFade*(exp(-r*r*7.)*(.35+s*.4)),1.); }` }));
  stars.frustumCulled = false; group.add(stars);
  const halo = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: su, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 q; varying float m; void main(){ q=position.xy; vec4 i=instanceMatrix*vec4(0.,0.,0.,1.); m=instanceMatrix[0][0]; vec4 c=viewMatrix*vec4(i.xyz+cameraPosition,1.); c.xy+=position.xy*900.*(.35+m); gl_Position=projectionMatrix*c; }`,
    fragmentShader: `${NOISE} uniform float uFade,uTime; varying vec2 q; varying float m; void main(){ float r=length(q); float n=fbm(q*3.+m*9.); float g=exp(-r*r*5.5)*(.3+n*.9)*.17+exp(-r*42.)*2.; float x=(exp(-abs(q.y)*90.)*exp(-abs(q.x)*5.)+exp(-abs(q.x)*90.)*exp(-abs(q.y)*7.))*.8*m; gl_FragColor=vec4(vec3(.36,.64,1.)*(g+x)*m*uFade*smoothstep(1.,.6,r),1.); }` }), glow.length);
  glow.forEach(([d, m], i) => halo.setMatrixAt(i, new THREE.Matrix4().makeScale(m, m, m).setPosition(d.clone().multiplyScalar(8900)))); halo.frustumCulled = false; group.add(halo);

  // GPM, the satellite that measures the world's rain
  const sat = new THREE.Group(); group.add(sat); sat.visible = false;
  // seeing through the hull: a trail of soft discs behind the pointer (xy on screen, strength, radius), and one that opens from the middle. The hull is cut away there and drawn again as thin light
  const TR = 9, xu = { ...G, uTr: { value: Array.from({ length: TR }, () => new THREE.Vector4(0, 0, 0, 0.1)) }, uOpen: { value: 0 }, uMid: { value: new THREE.Vector2() } }, ghosts = [], cradle = new THREE.Vector3(), look = { x: 0, y: 0, k: 0, seen: 0, t: 0 };
  const XR = `uniform vec4 uTr[${TR}]; uniform float uOpen; uniform vec2 uMid; float xh(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5); } float xn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(xh(i),xh(i+vec2(1.,0.)),f.x),mix(xh(i+vec2(0.,1.)),xh(i+vec2(1.,1.)),f.x),f.y); }
    float xray(vec2 px,float H,float t){ if(uOpen>2.) return 1.; vec2 s=px/H; float w=(xn(s*8.+vec2(t*.5,-t*.3))*.65+xn(s*19.-t*.4)*.35-.5)*.6,m=0.; for(int i=0;i<${TR};i++) m=max(m,(1.-smoothstep(.45,1.,length(s-uTr[i].xy)/uTr[i].w+w))*uTr[i].z); if(uOpen>.001) m=max(m,1.-smoothstep(.7,1.,length(s-uMid)/(uOpen*1.7)+w*.5)); return m; }`;
  const ghost = new THREE.ShaderMaterial({ uniforms: xu, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 vN,vP; void main(){ vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${XR} uniform float uTime; uniform vec2 uRes; varying vec3 vN,vP; void main(){ float m=xray(gl_FragCoord.xy,uRes.y,uTime); if(m<.5) discard; vec3 V=normalize(cameraPosition-vP); float f=pow(1.-abs(dot(normalize(vN),V)),2.4); gl_FragColor=vec4(vec3(.24,.62,1.)*(f*.42+.012),1.); }` });
  /** where the pointer is looking (screen, height = 1), or a slow sweep by itself when there is no pointer yet */
  function xray(mx, my, aspect, mid, dt, on, near) {
    const moved = Math.hypot(mx - look.mx, my - look.my) > 0.002; look.mx = mx; look.my = my; if (moved && look.seen !== undefined) look.seen = 4; else look.seen = Math.max(0, look.seen - dt); look.t += dt;
    const hx = look.seen > 0 ? (mx * 0.5 + 0.5) * aspect : mid.x + Math.sin(look.t * 0.7) * 0.1, hy = look.seen > 0 ? my * 0.5 + 0.5 : mid.y + Math.sin(look.t * 1.1) * 0.06, f = 1 - Math.exp(-dt * (look.seen > 0 ? 11 : 2)); look.x += (hx - look.x) * f; look.y += (hy - look.y) * f; look.k += (on - look.k) * Math.min(1, dt * 2.5);
    const T = xu.uTr.value; T.forEach((v, i) => { const p = i ? T[i - 1] : look, g = i ? 1 - Math.exp(-dt * 13) : 1; v.x += (p.x - v.x) * g; v.y += (p.y - v.y) * g; v.z = look.k; v.w = 0.125 * (1 - (i / TR) * 0.6); }); T[TR - 1].set(mid.x, mid.y, look.k, 0.07 + 0.012 * Math.sin(look.t * 2.2) + 0.15 * near); xu.uMid.value.copy(mid); ghosts.forEach((g) => (g.visible = look.k > 0.01 || xu.uOpen.value > 0));
  }
  // its radar beam: a fan of light from the dish down to a line across the storm
  const fg = new THREE.BufferGeometry(); { const n = 40, a = [], b = [], ix = []; for (let i = 0; i <= n; i++) { a.push(0, 0, 0, 0, 0, 0); b.push(i / n, 0, i / n, 1); if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 3); } fg.setAttribute("position", new THREE.Float32BufferAttribute(a, 3)); fg.setAttribute("k", new THREE.Float32BufferAttribute(b, 2)); fg.setIndex(ix); }
  const fu = { ...G, uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() }, uC: { value: new THREE.Vector3() }, uScan: { value: 0 } }, fan = new THREE.Mesh(fg, new THREE.ShaderMaterial({ uniforms: fu, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec2 k; uniform vec3 uA,uB,uC; varying vec2 q; void main(){ q=k; gl_Position=projectionMatrix*viewMatrix*vec4(mix(uA,mix(uB,uC,k.x),k.y),1.); }`,
    fragmentShader: `${NOISE} uniform float uTime,uScan; varying vec2 q; void main(){ float e=smoothstep(0.,.08,q.x)*smoothstep(1.,.92,q.x); float pulse=.55+.45*sin(q.y*70.-uTime*16.); float ray=.6+.4*vn(vec2(q.x*46.,uTime*3.)); gl_FragColor=vec4(vec3(.30,.80,1.)*e*ray*(.055+.05*pulse)*uScan*smoothstep(.0,.03,q.y)*(1.-q.y*.55),1.); }` })); fan.frustumCulled = false; group.add(fan);
  const key = new THREE.DirectionalLight(0xfff0dd, 4.2); key.position.copy(sun); const fill = new THREE.HemisphereLight(0x5b8fd8, 0x1c3c70, 1.1); const front = new THREE.DirectionalLight(0xcfe4ff, 2.6); front.position.set(0.55, 0.35, 0.75); group.add(key, fill, front);
  async function loadSatellite() {
    const [{ GLTFLoader }, { DRACOLoader }] = await Promise.all([import("three/examples/jsm/loaders/GLTFLoader.js"), import("three/examples/jsm/loaders/DRACOLoader.js")]);
    const d = new DRACOLoader().setDecoderPath(`${base}draco/`), g = await new GLTFLoader().setDRACOLoader(d).loadAsync(`${base}models/gpm.glb`); d.dispose();
    const b = new THREE.Box3().setFromObject(g.scene), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), k = 17 / Math.max(s.x, s.y, s.z);
    g.scene.scale.multiplyScalar(k); g.scene.position.sub(c.multiplyScalar(k)); sat.add(g.scene); sat.visible = true; const M = new Set(), list = [], bus = new THREE.Box3(); sat.updateMatrixWorld(true); g.scene.traverse((o) => { if (o.isMesh && /^Mainbody/.test(o.material.name)) bus.expandByObject(o); }); bus.getCenter(cradle).applyMatrix4(sat.matrixWorld.clone().invert()); g.scene.traverse((o) => { if (o.isMesh) { M.add(o.material); list.push(o); } });
    M.forEach((m) => { m.side = THREE.DoubleSide; m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uTr: xu.uTr, uOpen: xu.uOpen, uMid: xu.uMid, uTime: G.uTime, uRes: G.uRes }); s.fragmentShader = s.fragmentShader.replace("void main() {", `${XR} uniform float uTime; uniform vec2 uRes; void main() { float xm=xray(gl_FragCoord.xy,uRes.y,uTime); if(xm>=.5) discard;`).replace("#include <opaque_fragment>", "outgoingLight+=vec3(.45,.85,1.)*exp(-pow((xm-.5)*9.,2.))*step(.02,xm)*2.2;\n#include <opaque_fragment>"); }; });
    list.forEach((o) => { const c = new THREE.Mesh(o.geometry, ghost); c.renderOrder = 3; o.add(c); ghosts.push(c); });
  }
  return {
    group, sun, su, sat, cradle, xray,
    /** points spread over the satellite, in its own frame */
    skin(n) { const r = seeded(17), out = [], ms = [], t = new THREE.Vector3(), inv = new THREE.Matrix4(); sat.updateMatrixWorld(true); inv.copy(sat.matrixWorld).invert(); sat.traverse((o) => { if (o.isMesh && !ghosts.includes(o)) ms.push(o); }); if (!ms.length) return [0, 0, 0]; const w = ms.map((o) => Math.sqrt(o.geometry.attributes.position.count)), all = w.reduce((a, b) => a + b, 0); for (let i = 0; i < n; i++) { let x = r() * all, j = 0; while (j < ms.length - 1 && x > w[j]) x -= w[j++]; const p = ms[j].geometry.attributes.position; t.fromBufferAttribute(p, Math.floor(r() * p.count)).applyMatrix4(ms[j].matrixWorld).applyMatrix4(inv); out.push(t.x, t.y, t.z); } return out; },
    load: () => Promise.all([tex(small ? "earth-day-2k-2.webp" : "earth-day-4k-2.webp", true).then((t) => (u.uDay.value = t)), tex("earth-lights-1.webp", true).then((t) => (u.uLights.value = t)), tex("earth-clouds-1.webp").then((t) => (u.uCloud.value = t)), tex(small ? "earth-normal-2k-1.webp" : "earth-normal-4k-1.webp").then((t) => (u.uNorm.value = t))]),
    loadSatellite,
    /** o: arrive (0 out of frame, 1 in place), open (the hull), birth (she leaves), left (seconds since the flight began), mx, my */
    update(q, time, gate = 0, tall = false, o = {}) {
      const { arrive = 1, open = 0, birth = 0, left = 99, mx = 0, my = 0 } = o;
      const p = q < 0.06 ? (q / 0.06) * 0.13 : 0.13 + ((q - 0.06) / 0.14) * 0.17; // orbit, then the fall
      const fall = smooth(0.13, 0.3, p), h = lerp(250, 26, Math.pow(fall, 0.72));
      planet.position.set(0, -(R + h), 0);
      planet.quaternion.copy(qx.setFromAxisAngle(X, lerp(lerp(-0.3, -0.235, gate * (1 - smooth(0.1, 1, birth))), 0, smooth(0, 0.24, p)))).multiply(q0);
      u.uFall.value = smooth(0.13, 0.215, p); u.uNear.value = smooth(0.25, 0.3, p); su.uFade.value = 1 - smooth(0.17, 0.27, p) * 0.85;
      sat.position.set((tall ? -5 : -17) + p * 50, (tall ? 11 : 6) + p * 170, -34 + p * 130); if (tall) sat.position.x -= 17 * (gate > 0 ? smooth(0.45, 1, birth) : 1); sat.rotation.set(0.5 + Math.sin(time * 0.11) * 0.16, -0.7 + time * 0.035 + p * 2, 0.3); xu.uOpen.value = birth ? (1 - smooth(0.5, 0.82, birth)) * 8 : open * 1.2; // all light while it makes her, then solid again
      if (gate > 0) { const a = 1 - arrive, e = a * a * a, c = 1 - smooth(0.4, 1, birth); sat.position.x += Math.sin(time * 0.31) * 0.7 * c + e * (tall ? 14 : 30); sat.position.y += Math.sin(time * 0.47) * 0.5 * c - e * 9; sat.position.z += e * 25; sat.rotation.x += my * -0.16 * c + e * 0.9; sat.rotation.y += mx * 0.3 * c - e * 1.7; sat.rotation.z += e * 0.8; }
      else { const e = (left * left) / (left + 2); sat.position.x -= e * 1.5; sat.position.y += e * 0.9; sat.position.z -= e * 2.2; sat.visible = sat.children.length > 0 && left < 26; } if (gate > 0) sat.visible = sat.children.length > 0; // its work is done: it sails on
      u.uScan.value = gate * band01(0.1, 0.3, 0.74, 1, birth); const n = lerp(-0.13, 0.13, birth); // one sweep of the storm, to show her the way u.uLine.value = n; planet.updateMatrixWorld(); fu.uScan.value = u.uScan.value * (1 - smooth(0.2, 0.42, birth)); fan.visible = sat.visible && fu.uScan.value > 0.01;
      const edge = (e, out) => out.copy(kl).addScaledVector(east, e).addScaledVector(north, n).normalize().multiplyScalar(R + 2).applyMatrix4(planet.matrixWorld); fu.uA.value.copy(sat.position).y -= 1.5; edge(-0.125, fu.uB.value); edge(0.125, fu.uC.value);
    },
  };
}
