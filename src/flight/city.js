import * as THREE from "three";
import { G, NOISE, SKY, SEA } from "./glsl.js";

/* Kuala Lumpur as an island in the sea: towers at true height (metres), arranged as in the portfolio's skyline, windows drawn in the shader. */
export const HAZE = /* glsl */ `
vec3 haze(vec3 c,vec3 p){ vec3 d=p-cameraPosition; float L=length(d); d/=L; float k=mix(.00040,.00016,uDawn)*(1.+.6*uStorm*(1.-uDawn)); float f=1.-exp(-L*k*exp(-max(p.y,0.)*.0011)); return mix(c,skyBase(normalize(vec3(d.x,max(d.y,.02),d.z))),clamp(f,0.,1.)); }`;

export async function loadCity(base) {
  const res = await fetch(`${base}city/kl.bin`); if (!res.ok) throw new Error(`city ${res.status}`);
  const buf = await new Response(res.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(), dv = new DataView(buf);
  const n = dv.getUint32(0, true), m = dv.getUint32(4, true), pp = n * 6 + ((4 - ((n * 6) % 4)) % 4), ip = n + ((4 - (n % 4)) % 4);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Int16Array(buf, 8, n * 3), 3));
  g.setAttribute("aId", new THREE.BufferAttribute(new Uint8Array(buf, 8 + pp, n), 1));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(buf, 8 + pp + ip, m), 1));
  return g;
}

export function createCity() {
  const group = new THREE.Group();
  const mat = new THREE.ShaderMaterial({ uniforms: { ...G }, side: THREE.DoubleSide,
    vertexShader: `attribute float aId; varying vec3 vP; varying float vId; void main(){ vec3 p=position*.05; vP=p; vId=aId; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: /* glsl */ `${NOISE}${SKY}${HAZE}
      uniform float uClipSea; varying vec3 vP; varying float vId;
      float win(vec2 q,float seed,float dens,out float r){ vec2 c=floor(q),f=fract(q),w=fwidth(q); r=h21(c+seed); float on=step(1.-dens,h21(c*vec2(1.,1.)+seed*3.1))*(.35+.65*r); on*=mix(1.,step(.35,h21(vec2(floor(c.x/5.),c.y)+seed)),.7);
        vec2 e=smoothstep(vec2(.14,.24)-w*.5,vec2(.14,.24)+w*.5,f)*(1.-smoothstep(vec2(.86,.80)-w*.5,vec2(.86,.80)+w*.5,f)); float m=e.x*e.y, far=smoothstep(.45,1.1,max(w.x,w.y)); return mix(on*m,dens*.26,far); }
      void main(){
        if(uClipSea>.5&&vP.y<${SEA.toFixed(1)}) discard;
        vec3 V=normalize(cameraPosition-vP),N=normalize(cross(dFdx(vP),dFdy(vP))); if(dot(N,V)<0.) N=-N;
        float id=floor(vId+.5),night=1.-uDawn,wall=1.-smoothstep(.45,.7,abs(N.y)); vec2 t=normalize(vec2(-N.z,N.x)+1e-4);
        float u=dot(vP.xz,t),y=vP.y,seed=h21(floor(vP.xz/47.)+id),r; vec3 alb=mix(vec3(.13,.15,.17),vec3(.24,.22,.20),seed),em=vec3(0.); float refl=.10;
        vec3 warm=vec3(1.,.60,.26),cool=vec3(.62,.86,1.);
        if(id<.5){
          float w=win(vec2(u/3.4,y/3.8),seed*40.,.16+seed*.42,r); em=mix(warm,cool,step(.8,seed)*.8)*w*wall*1.9;
          if(y<7.){ float pool=pow(fbm(vP.xz*.018),2.2); float road=smoothstep(.46,.5,vn(vP.xz*.011))*smoothstep(.56,.5,vn(vP.xz*.011)); em+=vec3(1.,.50,.17)*(pool*.42+road*.9)*(1.-wall); refl=.35; alb=vec3(.07,.10,.09); }
          em+=vec3(1.,.48,.16)*exp(-max(y,0.)*.055)*.34*wall;
        } else if(id<2.5){ // Petronas: steel ribs, floodlit from every setback
          float rib=.5+.5*sin(y*6.283/4.05),fw=1.-smoothstep(.4,1.4,fwidth(y/4.05)*3.); alb=vec3(.46,.50,.53);
          float flood=.30+.75*exp(-fract(y/62.)*2.6)+smoothstep(330.,445.,y)*1.1; float w=win(vec2(u/2.4,y/4.05),7.,.62,r);
          em=vec3(.86,.96,1.)*flood*(.36+.5*mix(.5,rib,fw))+warm*w*.75*wall; refl=.30;
        } else if(id<4.5){ alb=vec3(.42); float pod=smoothstep(250.,262.,y)*(1.-smoothstep(330.,338.,y)); // Menara KL
          em=mix(vec3(.10,.78,.86),vec3(1.,.74,.36),pod)*(pod*(.5+.9*step(.4,fract(y/6.)))+(.5+.3*exp(-y*.012))*(1.-pod)); }
        else if(id<6.5){ alb=vec3(.20,.25,.29); refl=.45; float w=win(vec2(u/3.,y/4.3),11.,.5,r); float tip=smoothstep(480.,520.,y); // Merdeka 118: folded glass
          em=cool*w*.95*wall+vec3(.7,.92,1.)*tip*(.9+.4*sin(y*.3))+vec3(.5,.8,1.)*.13*pow(abs(N.x),3.); }
        else { alb=vec3(.18,.24,.28); refl=.42; float w=win(vec2(u/3.1,y/4.4),23.,.46,r); float cr=smoothstep(385.,400.,y); // The Exchange 106: a lantern crown
          em=warm*w*1.1*wall+vec3(1.,.82,.52)*cr*1.5; }
        em*=night*night;
        vec3 sunC=vec3(1.,.56,.24)*2.1*uDawn; float d=max(dot(N,uSun),0.),up=N.y*.5+.5;
        vec3 amb=mix(vec3(.020,.032,.042)+vec3(.05,.028,.01)*(1.-up),mix(vec3(.17,.12,.08),vec3(.15,.27,.33),up),uDawn);
        vec3 c=alb*(sunC*d+amb*1.3)+em; float f=pow(1.-max(dot(N,V),0.),4.); vec3 R=reflect(-V,N); R.y=abs(R.y);
        c+=skyBase(normalize(R))*(refl*(.18+f))*mix(1.,.8,uDawn); c+=alb*uFlash*vec3(.8,1.,1.15)*(.35+.9*max(dot(N,uFlashDir),0.));
        c=haze(c,vP); if(!(c.r+c.g+c.b<60.)) c=vec3(.03); gl_FragColor=vec4(c,1.);
      }` });
  // the quay the city stands on
  const sh = new THREE.Shape(), rx = 1010, rz = 1100; for (let i = 0; i <= 120; i++) { const a = (i / 120) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = Math.pow(Math.pow(Math.abs(c), 7) + Math.pow(Math.abs(s), 7), -1 / 7); i ? sh.lineTo(192 + rx * c * k, -(80 + rz * s * k)) : sh.moveTo(192 + rx * c * k, -(80 + rz * s * k)); }
  const quay = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 40, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -54.5, 0), new THREE.ShaderMaterial({ uniforms: { ...G },
    vertexShader: `varying vec3 vP,vN; void main(){ vP=position; vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
    fragmentShader: `${NOISE}${SKY}${HAZE} uniform float uClipSea; varying vec3 vP,vN; void main(){ if(uClipSea>.5&&vP.y<${SEA.toFixed(1)}) discard; float n=fbm(vP.xz*.02); vec3 c=mix(vec3(.010,.014,.015)+vec3(1.,.5,.17)*pow(n,3.)*.35,vec3(.07,.095,.075)*(.6+n),uDawn); gl_FragColor=vec4(haze(c+uFlash*.05,vP),1.); }` }));
  group.add(quay);
  // red beacons on the highest points
  const tips = [[29, 446, -39], [-35, 446, 21], [-451, 428, 30], [-411, 646, -308], [134, 452, -437]], bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.Float32BufferAttribute(tips.flat(), 3));
  const bu = { ...G, uDpr: { value: 1 } };
  const beacons = new THREE.Points(bg, new THREE.ShaderMaterial({ uniforms: bu, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uTime,uDpr; varying float b; void main(){ b=pow(.5+.5*sin(uTime*2.2+position.x),4.); gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); gl_PointSize=clamp(5000./gl_Position.w,6.,46.)*uDpr; }`,
    fragmentShader: `uniform float uDawn; varying float b; void main(){ float r=length(gl_PointCoord*2.-1.); gl_FragColor=vec4(vec3(1.,.13,.06)*exp(-r*r*8.)*(.25+b*2.2)*(1.-uDawn*.8)*smoothstep(1.,.7,r),1.); }` }));
  group.add(beacons);
  return { group, bu, async load(base) { const m = new THREE.Mesh(await loadCity(base), mat); m.frustumCulled = false; group.add(m); } };
}
