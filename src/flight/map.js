import * as THREE from "three";
import { G, NOISE, SKY, SEA } from "./glsl.js";
import { HAZE } from "./haze.js";

/* The ground of Kuala Lumpur: the master plan made for 7ymera.github.io, relit for a storm and a dawn.
   map.webp holds three distance fields (r street, g water, b park), so every edge stays sharp from orbit height to street height. */
const HALF = 430 / (132 / 444.138), clip = `if(uClipSea>.5&&vP.y<${SEA.toFixed(1)}) discard;`;
/** The coast, as a radius for each direction: the plan's own wandering edge. */
const coast = (a) => 1395 - 67 * (1 + Math.sin(3 * a + 1)) - 37 * (1 + Math.sin(7 * a + 2)) - 20 * (1 + Math.sin(13 * a));

function island(tex) {
  const A = 180, R = [0, 0.25, 0.5, 0.75, 0.92, 1, 1.035], Y = [-0.4, -0.4, -0.4, -0.4, -0.4, -1.5, -20], P = [], I = [];
  R.forEach((r, j) => { for (let i = 0; i < A; i++) { const a = (i / A) * Math.PI * 2, c = coast(a) * r; P.push(Math.cos(a) * c, Y[j], Math.sin(a) * c); if (j) { const k = (i + 1) % A, o = (j - 1) * A, n = j * A; I.push(o + i, o + k, n + i, o + k, n + k, n + i); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...G, uPlan: { value: tex } }, side: THREE.DoubleSide,
    vertexShader: `varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
    fragmentShader: /* glsl */ `${NOISE}${SKY}${HAZE} uniform sampler2D uPlan; uniform float uClipSea; varying vec3 vP;
      void main(){ ${clip}
        vec3 d=(texture2D(uPlan,(vP.xz+${HALF.toFixed(1)})/${(HALF * 2).toFixed(1)}).rgb*255.-128.)/12.*3.3647; // metres to the edge, negative inside
        if(max(abs(vP.x),abs(vP.z))>${(HALF - 6).toFixed(1)}) d=vec3(40.);
        float px=length(fwidth(vP.xz))*.7+.2, night=1.-uDawn, far=smoothstep(3.,14.,px), n=fbm(vP.xz*.018), n2=vn(vP.xz*.21);
        #define IN(x) (1.-smoothstep(-px,px,x))
        float road=IN(d.r),park=IN(d.b),wat=IN(d.g),kerb=IN(abs(d.r-1.6)-1.4);
        vec3 V=normalize(cameraPosition-vP), wet=reflect(-V,vec3(0.,1.,0.)); float fr=pow(1.-max(V.y,0.),4.);
        vec3 land=mix(vec3(.030,.038,.044),vec3(.42,.38,.33),uDawn)*(.65+.7*n), grass=mix(vec3(.010,.030,.022),vec3(.13,.25,.10),uDawn)*(.6+.5*n+.35*n2), tar=mix(vec3(.018,.022,.027),vec3(.17,.17,.18),uDawn);
        vec3 c=mix(land,land*1.5,kerb); c=mix(c,grass,park); c=mix(c,mix(land,vec3(.6,.5,.38),.5*uDawn),park*IN(abs(d.b+12.)-1.6)*.8); c=mix(c,tar,road);
        c*=mix(1.,.55+.8*max(uSun.y*4.,0.),uDawn);
        // night: every street is lit by its lamps, and the wet tar throws the light back
        vec2 q=vP.xz/26., f=fract(q)-.5; float lamp=exp(-dot(f,f)*26.)*(1.-smoothstep(2.,7.,abs(d.r+1.))); lamp=mix(lamp,.16*exp(-max(d.r,0.)*.10),far);
        vec3 sod=vec3(1.,.50,.17); vec3 em=sod*(road*mix(.085+.12*vn(vP.xz*.03),.34,far)+lamp*.95+exp(-max(d.r,0.)*.09)*.10*(1.-park))*(1.-wat);
        em+=vec3(1.,.82,.55)*road*IN(abs(d.r+14.)-.9)*.5; // the boulevards' middle line
        c+=em*night*night; c+=skyBase(vec3(wet.x,abs(wet.y),wet.z))*road*(.12+.5*fr)*night;
        // the river and the lakes: sky, with the banks' lights drawn out across them
        float rp=vn(vec2(vP.x*.10+uTime*.25,vP.z*.16-uTime*.5)), st=vn(vec2(vP.x*.16+rp*1.8,vP.z*.16)), bank=exp(d.g*.07);
        vec3 w=mix(vec3(.006,.022,.030),vec3(.05,.16,.19),uDawn)+skyBase(normalize(vec3(wet.x+(rp-.5)*.25,abs(wet.y)+.05,wet.z)))*(.30+.6*fr)+sod*night*bank*bank*smoothstep(.45,.9,st)*.5;
        c=mix(c,w,wat); c+=sod*night*IN(abs(d.g-1.5)-1.2)*.35;
        c=mix(c,mix(vec3(.02,.026,.03),vec3(.46,.38,.28),uDawn)*(.6+n),smoothstep(-2.,-5.,vP.y)); // the shore
        c+=c*uFlash*3.+uFlash*.02; gl_FragColor=vec4(haze(c,vP),1.); }` }));
  m.frustumCulled = false; return m;
}

function trees(list) {
  const base = new THREE.IcosahedronGeometry(1, 0), g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", base.getAttribute("position")); g.setAttribute("aT", new THREE.InstancedBufferAttribute(new Float32Array(list.flat()), 3)); g.instanceCount = list.length;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...G }, vertexShader: `attribute vec3 aT; varying vec3 vP; varying float vH; void main(){ vH=fract(aT.x*.137+aT.y*.071); float a=vH*6.28; vec3 p=position*vec3(1.,.82+.4*vH,1.); p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz; vP=p*aT.z+vec3(aT.x,aT.z*.95,aT.y); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    fragmentShader: `${NOISE}${SKY}${HAZE} varying vec3 vP; varying float vH; void main(){ vec3 N=normalize(cross(dFdx(vP),dFdy(vP))); float up=N.y*.5+.5; vec3 a=mix(vec3(.05,.13,.07),vec3(.11,.17,.05),vH); vec3 c=a*(mix(vec3(.10,.14,.17),vec3(.5,.62,.62),uDawn)*up+vec3(1.,.56,.24)*2.*uDawn*max(dot(N,uSun),0.)+vec3(1.,.5,.17)*(1.-uDawn)*(1.-up)*.9+uFlash*up*2.); gl_FragColor=vec4(haze(c,vP),1.); }` }));
  m.frustumCulled = false; return m;
}

/* Everything that moves reads its line from one small texture: a row per road or railway. */
const FOLLOW = /* glsl */ `uniform sampler2D uLine; uniform float uRows; vec2 on(float row,float t){ float x=clamp(t,0.,1.)*255.; float i=min(floor(x),254.); float v=(row+.5)/uRows; return mix(texture2D(uLine,vec2((i+.5)/256.,v)).xy,texture2D(uLine,vec2((i+1.5)/256.,v)).xy,x-i); }`;
const KEEP_LEFT = `vec2 T=normalize(on(row,t+.002)-on(row,t-.002)); vec2 R=vec2(-T.y,T.x);`;

function traffic(map, lineU, small) {
  const a = []; map.roads.forEach((r, row) => { const n = Math.round(r.len / (small ? 34 : 17)); for (let i = 0; i < n * 2; i++) a.push(row, Math.random(), (i % 2 ? 1 : -1) * (11 + Math.random() * 7) / r.len, 3.2 + (i % 4 < 2 ? 0 : 3.4)); });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array((a.length / 4) * 3), 3)); g.setAttribute("aC", new THREE.Float32BufferAttribute(a, 4)); const u = { ...G, ...lineU, uDpr: { value: 1 } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `${FOLLOW} attribute vec4 aC; uniform float uTime,uDawn,uDpr; varying vec3 vC; void main(){ float row=aC.x,t=fract(aC.y+uTime*aC.z); ${KEEP_LEFT} float dir=sign(aC.z); vec2 q=on(row,t)-R*dir*aC.w; vec3 P=vec3(q.x,1.4,q.y);
      vec2 see=normalize(cameraPosition.xz-q); float front=smoothstep(-.25,.25,dot(see,T*dir)); vC=mix(vec3(1.,.05,.02)*2.4,vec3(1.,.93,.78)*3.4,front)*smoothstep(0.,.02,t)*smoothstep(1.,.98,t)*(1.-uDawn*.85);
      gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); gl_PointSize=clamp(3400./gl_Position.w,2.2,20.)*uDpr; }`,
    fragmentShader: `varying vec3 vC; void main(){ float r=length(gl_PointCoord*2.-1.); gl_FragColor=vec4(vC*(exp(-r*r*7.)*1.4)*smoothstep(1.,.6,r),1.); }` }));
  m.frustumCulled = false; return { m, u };
}

const DECK = 17;
function rail(map, lineU) {
  const group = new THREE.Group(), P = [], I = [], prof = [[-4.6, 0], [4.6, 0], [2.6, -2.6], [-2.6, -2.6]];
  for (const { p, len } of map.rails) { const n = p.length / 2, o = P.length / 3; let next = 0;
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); let tx = p[b * 2] - p[a * 2], tz = p[b * 2 + 1] - p[a * 2 + 1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; prof.forEach(([u, y]) => P.push(p[i * 2] - tz * u, DECK + y, p[i * 2 + 1] + tx * u)); if (i) for (let k = 0; k < 4; k++) { const e = o + (i - 1) * 4, f = o + i * 4, j = (k + 1) % 4; I.push(e + k, f + k, f + j, e + k, f + j, e + j); } }
    for (let i = 0; i < n; i++) if ((i / (n - 1)) * len >= next) { next += 42; const x = p[i * 2], z = p[i * 2 + 1], q = P.length / 3; for (const y of [-0.5, DECK - 2.4]) for (const [u, v] of [[-1.2, -1.2], [1.2, -1.2], [1.2, 1.2], [-1.2, 1.2]]) P.push(x + u, y, z + v); for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; I.push(q + k, q + k + 4, q + j + 4, q + k, q + j + 4, q + j); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const deck = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...G }, side: THREE.DoubleSide, vertexShader: `varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
    fragmentShader: `${NOISE}${SKY}${HAZE} varying vec3 vP; void main(){ vec3 N=normalize(cross(dFdx(vP),dFdy(vP))); if(dot(N,cameraPosition-vP)<0.) N=-N; vec3 c=vec3(.42,.43,.43)*(mix(vec3(.05,.07,.09),vec3(.35,.42,.45),uDawn)*(N.y*.5+.6)+vec3(1.,.56,.24)*2.*uDawn*max(dot(N,uSun),0.)+vec3(1.,.5,.17)*(1.-uDawn)*exp(-max(vP.y,0.)*.09)*.7+uFlash*.4); gl_FragColor=vec4(haze(c,vP),1.); }` })); deck.frustumCulled = false; group.add(deck);
  // three trains each way on every line, six cars each, bent round the curve car by car
  const box = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), h = new THREE.InstancedBufferGeometry(), a = []; h.setAttribute("position", box.getAttribute("position")); h.setAttribute("normal", box.getAttribute("normal"));
  map.rails.forEach((r, row) => { for (const dir of [1, -1]) for (let j = 0; j < 3; j++) for (let k = 0; k < 6; k++) a.push(row, 0.31 * row + j / 3 + (dir > 0 ? 0 : 0.17) - (k * 19 * dir) / r.len, (dir * 20) / r.len, k); }); h.setAttribute("aC", new THREE.InstancedBufferAttribute(new Float32Array(a), 4)); h.instanceCount = a.length / 4;
  const cars = new THREE.Mesh(h, new THREE.ShaderMaterial({ uniforms: { ...G, ...lineU }, vertexShader: `${FOLLOW} attribute vec4 aC; uniform float uTime; varying vec3 vP,vN,vL; varying float vK; void main(){ float row=aC.x,t=fract(aC.y+uTime*aC.z); ${KEEP_LEFT} float dir=sign(aC.z),k=step(.012,t)*step(t,.988); vec2 q=on(row,t)-R*dir*2.1; vL=position; vK=aC.w; vec3 s=position*vec3(2.9,3.6,18.2)*k; vec2 w=q+R*s.x+T*s.z; vP=vec3(w.x,${(DECK + 2.1).toFixed(1)}+s.y,w.y); vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    fragmentShader: `${NOISE}${SKY}${HAZE} varying vec3 vP,vN,vL; varying float vK; void main(){ float side=step(.5,abs(vN.x)),z=vL.z*9.; float win=side*smoothstep(-.02,.02,vL.y+.02)*smoothstep(.36,.32,vL.y)*step(.12,abs(fract(z)-.5)*2.*.9+.05); vec3 c=mix(vec3(.10,.13,.15),vec3(.75,.68,.58),uDawn)*(.7+.3*vN.y); c=mix(c,vec3(1.,.90,.66)*mix(1.5,.35,uDawn),win); c+=vec3(1.,.78,.1)*side*step(vL.y,-.24)*step(-.32,vL.y)*mix(.35,.6,uDawn); gl_FragColor=vec4(haze(c,vP),1.); }` })); cars.frustumCulled = false; group.add(cars);
  return group;
}

export async function loadMap(base, small) {
  const [map, tex] = await Promise.all([fetch(`${base}city/map.json`).then((r) => { if (!r.ok) throw new Error(`map ${r.status}`); return r.json(); }), new THREE.TextureLoader().loadAsync(`${base}city/map.webp`)]);
  tex.flipY = false; tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 8;
  const rows = [...map.roads, ...map.rails], d = new Float32Array(rows.length * map.n * 4); rows.forEach((r, j) => { for (let i = 0; i < map.n; i++) { d[(j * map.n + i) * 4] = r.p[i * 2]; d[(j * map.n + i) * 4 + 1] = r.p[i * 2 + 1]; } });
  const line = new THREE.DataTexture(d, map.n, rows.length, THREE.RGBAFormat, THREE.FloatType); line.needsUpdate = true; const rail0 = map.roads.length, roadU = { uLine: { value: line }, uRows: { value: rows.length } };
  const group = new THREE.Group(), cars = traffic(map, roadU, small), tr = rail(map, roadU); const at = tr.children[1].geometry.getAttribute("aC"); for (let i = 0; i < at.count; i++) at.setX(i, at.getX(i) + rail0);
  group.add(island(tex), trees(small ? map.trees.filter((_, i) => i % 2) : map.trees), cars.m, tr); return { group, u: cars.u };
}
