import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { G, NOISE, SKY, SEA, seeded } from "./glsl.js";
import { HAZE } from "./haze.js";
import { frame, SEA_Y } from "./stops.js";
import { createScan, SCAN, plantInside } from "./xray.js";

/* A nuclear power station on its own headland, across the water from the railway, over the core she dives to: two cooling towers, two reactor buildings, the turbine
   hall, a switchyard and a line of pylons to Kuala Lumpur. All of it is maths, so it downloads nothing. Metres.
   Generic on purpose: it is no real plant. */
export const AWAY = new THREE.Vector3(250, 0, -340); // how far the station, and the core under it, stand from where the railway runs
export const PLANT = new THREE.Vector3(395 + AWAY.x, SEA_Y + 5, -150 + AWAY.z);
export const TOWERS = [[70, 45], [70, -65]], TOP = 125;
const THROAT = 27, YT = 95, CC = 58.5, radius = (y) => THROAT * Math.sqrt(1 + ((y - YT) / CC) ** 2);

// what a surface is made of, read by the shader
const CONCRETE = 0, SHELL = 1, HALL = 2, LAMP = 3, STEEL = 4, BLINK = 5, YARD = 6, LAND = 7;

/* The headland. d is metres inland; the ground climbs from the beach into wooded hills behind the station, and lies flat under it. */
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }, vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; }, fbm = (x, y) => vn(x, y) * 0.53 + vn(x * 2.1 + 7, y * 2.1) * 0.27 + vn(x * 4.3, y * 4.3 + 3) * 0.14 + vn(x * 9, y * 9) * 0.06, sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export function ground(x, z) {
  const n = (fbm(x * 0.009 + 5, z * 0.009) - 0.5) * 150 + (fbm(x * 0.045, z * 0.045 + 9) - 0.5) * 26, yard = -Math.hypot(Math.max(Math.abs(x) - 150, 0), Math.max(Math.abs(z + 10) - 113, 0));
  const main = Math.min(x * 0.8 - z * 0.6 - 95 + n, 205 - z + n * 0.7, 880 - x + n, z + 760 + n), d = Math.max(main, yard + 24 + n * 0.16);
  const shore = d < 0 ? -5 + d * 0.16 : -5 + 6 * sm(0, 26, d), hill = sm(30, 260, main) * (16 + 104 * fbm(x * 0.0062 + 2, z * 0.0062 + 4)) * sm(0, 170, -yard);
  return { y: Math.max(-16, yard > -9 ? Math.min(shore, -1.2) : shore + hill), d, main, yard }; }


export function createPlant({ small }) {
  const group = frame(), site = new THREE.Group(); site.position.copy(PLANT); group.add(site);
  const bits = [], paint = (g, col, kind, x = 0, y = 0, z = 0) => {
    if (g.index) g = g.toNonIndexed(); g.translate(x, y, z); g.deleteAttribute("uv"); const n = g.attributes.position.count, c = new Float32Array(n * 3), k = new Float32Array(n).fill(kind); for (let i = 0; i < n; i++) c.set(col, i * 3); g.setAttribute("aC", new THREE.BufferAttribute(c, 3)); g.setAttribute("aK", new THREE.BufferAttribute(k, 1)); bits.push(g); };
  const grey = [0.42, 0.41, 0.39], pale = [0.6, 0.59, 0.56], dark = [0.13, 0.14, 0.15], white = [0.72, 0.72, 0.69], red = [0.62, 0.05, 0.025], blue = [0.05, 0.2, 0.27], warm = [1, 0.72, 0.4], cold = [0.75, 0.92, 1], seg = small ? 56 : 112;
  const box = (x, y, z, w, h, d, c = grey, k = CONCRETE) => paint(new THREE.BoxGeometry(w, h, d), c, k, x, y + h / 2, z), cyl = (x, y, z, r0, r1, h, c = grey, k = CONCRETE, s = 20) => paint(new THREE.CylinderGeometry(r1, r0, h, s), c, k, x, y + h / 2, z);
  const A = new THREE.Vector3(), B = new THREE.Vector3(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
  const bar = (a, b, r, c = dark, k = STEEL, s = 5) => { A.set(...a); B.set(...b); const g = new THREE.CylinderGeometry(r, r, A.distanceTo(B), s, 1, true); g.applyQuaternion(Q.setFromUnitVectors(UP, B.clone().sub(A).normalize())); paint(g, c, k, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); };

  // the island it stands on, with a sea wall and two arms round the cooling-water intake
  box(0, -14, -10, 300, 14, 226, [0.2, 0.2, 0.19], YARD); box(0, -14, 103.5, 304, 15.2, 3, pale); box(-150.5, -14, -10, 3, 15.2, 226, pale);
  { const nx = small ? 90 : 150, nz = small ? 84 : 140, g = new THREE.PlaneGeometry(1, 1, nx, nz), P = g.attributes.position; // finer near the station than at the far end
    for (let i = 0; i < P.count; i++) { const u = P.getX(i) + 0.5, v = 0.5 - P.getY(i), x = -270 + 1240 * (u * 0.55 + 0.45 * u * u * u), z = 330 - 1180 * (v * 0.6 + 0.4 * v * v * v), h = ground(x, z), wood = sm(14, 34, h.d) * sm(10, 26, -h.yard); P.setXYZ(i, x, h.y + wood * (2.5 + 5 * hash(i, 3)), z); }
    g.computeVertexNormals(); paint(g, [0.1, 0.135, 0.075], LAND); }
  { const rd = seeded(77), col = [[0.07, 0.125, 0.055], [0.10, 0.155, 0.06], [0.055, 0.10, 0.06]], want = small ? 260 : 760; let put = 0; // trees along the edges you fly past
    for (let i = 0; i < want * 14 && put < want; i++) { const x = -230 + rd() * 640, z = 300 - rd() * 720, h = ground(x, z); if (h.d < 13 || h.yard > -13 || h.main > 190) continue; put++; const s = 4.2 + rd() * 5.2; paint(new THREE.IcosahedronGeometry(s, 1).scale(1, 0.82 + rd() * 0.4, 1).rotateY(rd() * 6), col[(rd() * 3) | 0], LAND + 0.5, x, h.y + s * 0.75, z); } }
  { const rd = seeded(41); let put = 0; for (let i = 0; i < 9000 && put < (small ? 130 : 380); i++) { const x = -230 + rd() * 560, z = 300 - rd() * 520, h = ground(x, z); if (h.d < -7 || h.d > 8) continue; put++; const s = 1.1 + rd() * rd() * 4.6; paint(new THREE.DodecahedronGeometry(s, 0).scale(1, 0.62, 0.85).rotateY(rd() * 6), [0.25, 0.24, 0.22], CONCRETE, x, h.y + s * 0.15, z); } } // rocks along the shore
  for (const s of [-1, 1]) box(-172, -14, 40 + s * 30, 44, 11.5, 5, grey);

  for (const [x, z] of TOWERS) { // cooling towers: a hyperbola turned round its axis, on a ring of crossed legs
    const P = [], n = small ? 26 : 44, y0 = 9; for (let i = 0; i <= n; i++) { const y = y0 + ((TOP - y0) * i) / n; P.push(new THREE.Vector2(radius(y), y)); }
    for (let i = n; i >= 0; i -= small ? 4 : 2) P.push(new THREE.Vector2(radius(P[i].y) - 1.3, P[i].y)); paint(new THREE.LatheGeometry(P, seg), [0.56, 0.55, 0.52], SHELL, x, 0, z);
    paint(new THREE.TorusGeometry(radius(TOP) + 0.5, 0.75, 6, seg).rotateX(Math.PI / 2), pale, CONCRETE, x, TOP, z); paint(new THREE.TorusGeometry(radius(9) + 0.2, 0.9, 6, seg).rotateX(Math.PI / 2), pale, CONCRETE, x, 9, z);
    const legs = small ? 24 : 40, R0 = radius(0) + 1.5, R1 = radius(9); for (let i = 0; i < legs; i++) for (const s of [-0.5, 0.5]) { const a = (i / legs) * 6.2832, b = a + (s / legs) * 6.2832 * 1.0; bar([x + Math.cos(a) * R0, 0, z + Math.sin(a) * R0], [x + Math.cos(b) * R1, 9.4, z + Math.sin(b) * R1], 0.55, pale, CONCRETE, 6); }
    paint(new THREE.CylinderGeometry(R0 + 2.5, R0 + 2.5, 1.6, seg, 1, true), grey, CONCRETE, x, 0.8, z); cyl(x, 0.2, z, R0 - 6, R0 - 6, 8, [0.5, 0.72, 0.8], LAMP + 0.4, 48); // the rain zone inside, lit
    for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.5; for (const y of [TOP + 1.2, 66]) paint(new THREE.SphereGeometry(0.9, 8, 6), [1, 0.05, 0.02], BLINK, x + Math.cos(a) * (radius(y) + 0.8), y, z + Math.sin(a) * (radius(y) + 0.8)); }
  }
  for (const z of [38, -38]) { // reactor buildings: a cylinder, a dome, buttresses, one stripe
    const x = -78, R = 21, H = 36; paint(new THREE.CylinderGeometry(R, R, H, seg, 1, true), white, CONCRETE, x, H / 2, z); paint(new THREE.SphereGeometry(R, seg, small ? 14 : 26, 0, 6.2832, 0, 1.5708).scale(1, 0.82, 1), white, CONCRETE, x, H, z);
    paint(new THREE.CylinderGeometry(R + 0.25, R + 0.25, 2.6, seg, 1, true), blue, CONCRETE, x, H - 5, z); paint(new THREE.TorusGeometry(R + 0.3, 0.7, 6, seg).rotateX(Math.PI / 2), pale, CONCRETE, x, H, z); cyl(x, H + R * 0.82 - 0.4, z, 2.2, 2.2, 1.8, pale); cyl(x, H + R * 0.82 + 1.2, z, 0.5, 0.5, 1.4, [1, 0.05, 0.02], BLINK, 8);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.2832 + 0.35; paint(new THREE.BoxGeometry(2.4, H, 4).rotateY(-a), pale, CONCRETE, x + Math.cos(a) * (R + 0.6), H / 2, z + Math.sin(a) * (R + 0.6)); }
    cyl(x - 6, 0, z + (z > 0 ? 31 : -31), 7, 7, 13, white, CONCRETE, 32); cyl(x + 11, 0, z + (z > 0 ? 31 : -31), 5, 5, 10, white, CONCRETE, 28); box(x + 30, 0, z, 18, 24, 34, grey, HALL); bar([x + 18, 27, z + 6], [-20, 27, z + 6], 1.1, white, STEEL, 10); bar([x + 18, 27, z - 6], [-20, 27, z - 6], 1.1, white, STEEL, 10);
  }
  box(-78, 0, 0, 34, 20, 34, grey, HALL); box(-10, 0, -8, 40, 31, 152, pale, HALL); box(-10, 31, -8, 34, 2.4, 146, dark); for (let i = 0; i < 9; i++) box(-10, 33.4, -72 + i * 16, 9, 3, 7, dark); // turbine hall
  for (let i = 0; i < 6; i++) cyl(-78, i * 11, 0, 3.4 - i * 0.12, 3.28 - i * 0.12, 11, i % 2 ? red : white, CONCRETE, 24); cyl(-78, 66, 0, 0.8, 0.8, 1.6, [1, 0.05, 0.02], BLINK, 8); // vent stack
  box(-120, 0, 84, 30, 9, 16, grey, HALL); box(-126, 0, 0, 18, 11, 40, grey, HALL); box(26, 0, 93, 36, 8, 12, grey, HALL);
  // switchyard: transformers, gantries, insulators
  for (let i = 0; i < 5; i++) { const x = -132 + i * 17; box(x, 0, -86, 8, 7, 6, [0.24, 0.3, 0.3], STEEL); for (let j = -1; j < 2; j++) cyl(x + j * 2.4, 7, -86, 0.45, 0.25, 3.6, pale, STEEL, 8); bar([x - 7, 0, -104], [x - 7, 19, -104], 0.4); bar([x - 7, 19, -104], [x + 10, 19, -104], 0.4); bar([x - 7, 0, -112], [x - 7, 19, -112], 0.4); bar([x - 7, 19, -112], [x - 7, 19, -104], 0.3); }
  // pylons in the sea, all the way to the city
  const wires = [], S = [-140, 0, -118], D = [-0.4061, -0.9138], count = small ? 6 : 9, arm = [[11, 34], [14, 43], [10, 52]], foot = (i) => [S[0] + D[0] * i * 205, S[2] + D[1] * i * 205], end = [];
  for (let i = 0; i < count; i++) { const [x, z] = foot(i), y0 = i ? -9 : 0; for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { bar([x + sx * 6, y0, z + sz * 6], [x + sx * 1.4, 34, z + sz * 1.4], 0.42); bar([x + sx * 1.4, 34, z + sz * 1.4], [x, 60, z], 0.32); } for (let k = 0; k < 4; k++) { const a = 6 - k * 1.15, b = 6 - (k + 1) * 1.15, h = y0 + ((34 - y0) * k) / 4, h2 = y0 + ((34 - y0) * (k + 1)) / 4; for (const s of [-1, 1]) { bar([x - a, h, z + s * a], [x + b, h2, z + s * b], 0.2, dark, STEEL, 4); bar([x + s * a, h, z - a], [x + s * b, h2, z + b], 0.2, dark, STEEL, 4); } }
    const tips = []; for (const [w, h] of arm) for (const s of [-1, 1]) { const tx = x + s * w * -D[1], tz = z + s * w * D[0]; bar([x, h, z], [tx, h - 0.6, tz], 0.34); tips.push([tx, h - 3, tz]); } end.push(tips); paint(new THREE.SphereGeometry(0.8, 6, 5), [1, 0.05, 0.02], BLINK, x, 60.6, z); }
  for (let i = 0; i + 1 < count; i++) for (let j = 0; j < 6; j++) { const a = end[i][j], b = end[i + 1][j], N = 14; for (let k = 0; k < N; k++) for (const t of [k / N, (k + 1) / N]) wires.push(a[0] + (b[0] - a[0]) * t, a[1] - 36 * t * (1 - t), a[2] + (b[2] - a[2]) * t); }
  // street lamps
  const lamps = [], lamp = (x, z) => { bar([x, 0, z], [x, 8, z], 0.16, dark, STEEL, 4); paint(new THREE.SphereGeometry(0.55, 6, 5), warm, LAMP + 0.9, x, 8.2, z); lamps.push([x, 8.2, z]); }; for (let i = 0; i < 12; i++) { lamp(-138 + i * 25, 98); lamp(-138 + i * 25, -118); } for (let i = 1; i < 8; i++) { lamp(-145, -112 + i * 26); lamp(17, -112 + i * 26); }

  const scan = createScan({ width: 1.4, power: 0.8, far: 0.0016 }), u = { ...G, uX: scan.u.uX, uOn: { value: 0.8 } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: "attribute vec3 aC; attribute float aK; varying vec3 vP,vL,vN,vC; varying float vK; void main(){ vC=aC; vK=aK; vL=position; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }",
    fragmentShader: /* glsl */ `${NOISE}${SKY}${HAZE} uniform float uClipSea,uOn; varying vec3 vP,vL,vN,vC; varying float vK; ${SCAN}
      vec2 tw(vec3 p){ return p.z>-10.?vec2(p.x-70.,p.z-45.):vec2(p.x-70.,p.z+65.); }
      void main(){ if(uClipSea>.5&&vP.y<${SEA.toFixed(1)}) discard; float x=xs(vP); if(vK<2.5&&x>0.) discard; vec3 V=cameraPosition-vP; float L=length(V); V/=L; vec3 N=normalize(vN); if(dot(N,V)<0.) N=-N; vec3 alb=vC,em=vec3(0.); float day=uDawn,night=1.-day; float k=vK; float wash=0.;
        if(k>${LAMP}.2&&k<${STEEL}.0&&fract(k)>.2){ em=vC*(fract(k)>.6?mix(5.,.7,day):(.55+.45*vn(vec2(atan(vL.z,vL.x)*160.,vL.y*.5+uTime*14.)))*mix(.75,.35,day)); alb*=.2; }
        else if(k>4.5&&k<5.5){ em=vC*(.25+4.*smoothstep(.55,.95,sin(uTime*2.1+floor(vL.y*.02)*1.6)))*mix(1.6,.8,day); }
        else if(k>.5&&k<1.5){ // the shell: cast in lifts, ribbed, streaked by rain, washed with light from its foot
          vec2 q=tw(vL); float r=length(q),a=atan(q.y,q.x); float rib=smoothstep(.0,.25,abs(fract(a*17.5)-.5)); float lift=smoothstep(0.,.05,abs(fract(vL.y/6.)-.5)); float st=fbm(vec2(a*26.,vL.y*.035)); alb*=(.80+.2*rib)*(.93+.07*lift)*(.72+.42*st); alb*=mix(1.,.72,smoothstep(100.,125.,vL.y)*fbm(vec2(a*40.,vL.y*.02+3.)));
          float inside=step(r,27.*sqrt(1.+sq((vL.y-95.)/58.5))-.5); float spot=pow(.5+.5*cos(a*9.),2.5); wash=(1.-inside)*(.25+.95*spot)*exp(-max(vL.y-6.,0.)/42.)*1.5; em+=alb*inside*mix(vec3(.05,.08,.09),vec3(.1),day); }
        else if(k>1.5&&k<2.5){ // halls: cladding and long bands of windows, some lit
          bool side=abs(vN.y)<.5; float along=abs(vN.x+vN.z)>.5?0.:0.; vec3 ln=normalize(cross(dFdx(vL),dFdy(vL))); along=abs(ln.x)>.5?vL.z:vL.x; if(side){ alb*=.82+.18*smoothstep(.0,.12,abs(fract(along*.5)-.5)); float bandY=smoothstep(.0,.3,vL.y-5.)*smoothstep(9.,8.7,vL.y)+smoothstep(0.,.3,vL.y-15.)*smoothstep(20.5,20.2,vL.y); float mull=smoothstep(.04,.08,abs(fract(along/3.2)-.5)); vec2 id=vec2(floor(along/3.2+.5),floor(vL.y/8.)); float on=step(.28,h21(id)); alb=mix(alb,vec3(.03,.045,.05),bandY*mull); em+=bandY*mull*on*vec3(1.,.70,.36)*(.55+.6*h21(id+7.))*mix(1.15,.12,day); } wash=exp(-vL.y/7.)*.5; }
        else if(k>6.4){ // the ground: sand, then scrub, then forest
          float g=fbm(vL.xz*.06),f=fbm(vL.xz*.31); if(k<7.2){ float up=smoothstep(-1.2,3.2,vL.y+g*3.); alb=mix(vec3(.40,.34,.24)*(.7+.5*f),alb*(.55+1.*f)*(.7+.6*g),up); alb=mix(alb,vec3(.17,.16,.14),smoothstep(.35,.7,1.-N.y)*(1.-up)); alb*=mix(.45,1.,smoothstep(-5.1,-3.6,vL.y)); } else alb*=.55+.9*f; alb=mix(alb,vec3(dot(alb,vec3(.33)))*vec3(.72,.92,1.),night*.5)*mix(1.,.62,night); wash=.10*exp(-max(length(max(abs(vL.xz-vec2(0.,-10.))-vec2(150.,113.),0.))-8.,0.)/26.); }
        else if(k>5.5){ float g=fbm(vL.xz*.08); alb*=.7+.5*g; float road=smoothstep(4.,3.6,abs(vL.x-17.))+smoothstep(4.,3.6,abs(vL.z-92.)); alb=mix(alb,vec3(.07),clamp(road,0.,1.)*step(.5,vN.y)); vec2 c=vec2(mod(vL.x+138.+12.5,25.)-12.5,min(abs(vL.z-98.),abs(vL.z+118.))); wash=(exp(-dot(c,c)*.012)*1.5+.12+.5*exp(-sq((length(tw(vL))-56.)*.09)))*step(.5,vN.y); }
        else wash=(.35+.65*pow(.5+.5*sin(atan(vL.z-sign(vL.z)*38.,vL.x+78.)*4.),2.))*exp(-max(vL.y,0.)/22.)*1.15;
        vec3 R=reflect(-V,N); vec3 amb=mix(vec3(.055,.085,.105),vec3(.40,.42,.40),day)*(.55+.45*N.y)+mix(vec3(.07,.045,.02),vec3(.22,.14,.07),day)*max(-N.y*.5+.5,0.)*.6;
        vec3 c=alb*amb*1.25; c+=alb*day*vec3(2.5,1.5,.75)*max(dot(N,uSun),0.); c+=alb*vec3(.32,.46,.55)*night*.35*max(dot(N,normalize(vec3(.35,.75,.45))),0.); c+=alb*wash*night*vec3(1.35,.93,.52)*uOn*1.25; c+=alb*uFlash*vec3(.8,1.,1.15)*(.35+.9*max(dot(N,uFlashDir),0.)); c+=skyBase(R)*pow(1.-max(dot(N,V),0.),4.)*.12*night; c+=em;
        c=haze(c,vP); c=mix(c,skyBase(normalize(vec3(-V.x,max(-V.y,.02),-V.z))),1.-exp(-L*uVeil*.8)); /* its near hills reach out of the fog bank: hide those too */ c=mix(c,skyBase(normalize(vec3(-V.x,max(-V.y,.03),-V.z))),day*.42); if(!(c.r+c.g+c.b<60.)) c=vec3(.03); if(vK<2.5) c+=vec3(.45,1.,1.3)*exp(-x*x*.5); gl_FragColor=vec4(c,1.); }` });
  const body = new THREE.Mesh(mergeGeometries(bits), mat); body.frustumCulled = false; site.add(body); scan.trace(body); const inside = plantInside(scan.u); site.add(inside); scan.ghosts.push(inside); bits.length = 0;
  const wg = new THREE.BufferGeometry(); wg.setAttribute("position", new THREE.Float32BufferAttribute(wires, 3)); const line = new THREE.LineSegments(wg, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: "varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }", fragmentShader: `${NOISE}${SKY}${HAZE} varying vec3 vP; void main(){ gl_FragColor=vec4(mix(vec3(.05,.07,.08),vec3(.09,.10,.10),uDawn),.75*exp(-distance(cameraPosition,vP)*.0011)*(1.-veil(vP))); }` })); line.frustumCulled = false; site.add(line);

  // lamplight in wet air
  const halo = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(lamps.flat(), 3)), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: "uniform vec2 uRes; varying float a; varying vec3 vP; void main(){ vP=(modelMatrix*vec4(position,1.)).xyz; vec4 v=modelViewMatrix*vec4(position,1.); a=smoothstep(4.,24.,-v.z); gl_Position=projectionMatrix*v; gl_PointSize=min(90.,uRes.y*9./max(-v.z,1.)); }", fragmentShader: `${NOISE}${SKY}${HAZE} varying float a; varying vec3 vP; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=dot(q,q); gl_FragColor=vec4(vec3(1.,.62,.28)*exp(-r*5.)*smoothstep(1.,.6,r)*.55*a*(1.-uDawn*.9)*(1.-veil(vP)),1.); }` })); halo.frustumCulled = false; site.add(halo);

  // steam: water vapour, nothing else. It leans with the wind and is lit from under by the station, or by the sun
  const n = small ? 34 : 66, r = seeded(12), pos = [], a = [], b = [], idx = []; let q = 0;
  for (let i = n - 1; i >= 0; i--) for (const [t, [x, z]] of TOWERS.entries()) { const s = [r() * 6.28, i / n, Math.sqrt(r()) * 0.72, r()], c = [x, z, t * 0.37]; for (const [cx, cy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(cx, cy, 0); a.push(...s); b.push(...c); } idx.push(q, q + 1, q + 2, q, q + 2, q + 3); q += 4; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); sg.setAttribute("a", new THREE.Float32BufferAttribute(a, 4)); sg.setAttribute("b", new THREE.Float32BufferAttribute(b, 3)); sg.setIndex(idx);
  const steam = new THREE.Mesh(sg, new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 a; attribute vec3 b; uniform float uTime,uOn; varying vec2 v; varying float al,sd,age; varying vec3 vP; void main(){ v=position.xy; sd=a.w*37.+a.x; float t=fract(a.y+b.z+uTime*.034); age=t; float H=mix(70.,210.,uOn); vec3 p=vec3(b.x+cos(a.x)*a.z*27.*(1.+t*.6),${(TOP - 9).toFixed(1)}+t*H,b.y+sin(a.x)*a.z*27.*(1.+t*.6)); p.x+=pow(t,1.45)*150.; p.z+=pow(t,1.45)*62.+sin(a.x*3.+t*5.)*8.*t; vec4 w=modelMatrix*vec4(p,1.); vP=w.xyz; vec4 e=viewMatrix*w; float s=(15.+t*62.)*(.75+.5*a.w)*mix(.6,1.,uOn); al=smoothstep(0.,.05,t)*pow(1.-t,1.25)*smoothstep(5.,42.,-e.z)*mix(.35,1.,uOn); e.xy+=position.xy*s; gl_Position=projectionMatrix*e; if(al<.004) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: `${NOISE}${SKY}${HAZE} varying vec2 v; varying float al,sd,age; varying vec3 vP; void main(){ float r=length(v); if(r>1.) discard; float n=fbm(v*2.1+vec2(sd,sd*.7-uTime*.10)),m=fbm(v*4.6+vec2(-sd,sd-uTime*.16)); float d=smoothstep(.28,.80,n*.8+m*.45+.30*(1.-r)-r*r*.42); float A=d*al*mix(.86,.6,uDawn)*smoothstep(1.,.65,r); if(A<.003) discard;
      float up=clamp(v.y*.5+.5+(n-.5)*.9,0.,1.); vec3 c=mix(mix(vec3(.42,.31,.19)*exp(-age*3.4)+vec3(.10,.125,.14),vec3(.17,.215,.245),up),mix(vec3(.50,.44,.40),vec3(1.15,.92,.70),up),uDawn); c+=uFlash*vec3(.55,.70,.8)*(.4+up); c=haze(c,vP); gl_FragColor=vec4(c,A); }` })); steam.frustumCulled = false; steam.renderOrder = 6; site.add(steam);
  return { group, steam, u, scan, update(power) { u.uOn.value = power; } };
}
