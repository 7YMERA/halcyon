import * as THREE from "three";

/* One set of uniforms shared by reference across every material, so the whole world changes together. */
export const G = {
  uTime: { value: 0 },
  uStill: { value: 0 }, // 1 = the storm is being held still
  uStorm: { value: 1 }, // sea and rain strength
  uDawn: { value: 0 }, // 0 night storm, 1 halcyon dawn
  uFlash: { value: 0 }, // lightning
  uFlashDir: { value: new THREE.Vector3(0.3, 0.4, -0.8).normalize() },
  uSun: { value: new THREE.Vector3(-0.52, 0.085, -0.85).normalize() },
  uUnder: { value: 0 }, // 1 = the camera is under water
  uRes: { value: new THREE.Vector2(1, 1) },
  uMirror: { value: null }, // the world upside down: the sea and every raindrop look into it
  uClipSea: { value: 0 },
  uHigh: { value: 0 }, // 1 = too high up for the planar mirror
  uVeil: { value: 0 }, // the fog bank off the coast: density per metre
  uSlide: { value: 0 }, // metres the world has slid past the train
};

export const SEA = -16;

export const NOISE = /* glsl */ `
float sq(float x){ return x*x; }
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y); }
float vn3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+1.),f.x),f.y),f.z); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s; }
float fbm3(vec3 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn3(p); p=p*2.03+7.1; a*=.5; } return s; }
`;

/* The sky, as a function of direction. The dome draws it, the sea and the haze borrow from it. */
export const SKY = /* glsl */ `
uniform float uTime,uStill,uStorm,uDawn,uFlash; uniform vec3 uFlashDir,uSun;
vec3 stormBase(vec3 d){
  float h=max(d.y,0.);
  vec3 c=mix(vec3(.030,.062,.078),vec3(.008,.017,.026),smoothstep(0.,.55,h));
  return c+vec3(.075,.040,.015)*exp(-h*8.); // the city's own glow under the cloud
}
vec3 dawnBase(vec3 d){
  float h=clamp(d.y,0.,1.);
  vec3 c=mix(vec3(1.02,.56,.24),vec3(.86,.70,.46),smoothstep(0.,.10,h));
  c=mix(c,vec3(.30,.58,.62),smoothstep(.06,.30,h));
  c=mix(c,vec3(.055,.22,.34),smoothstep(.22,.85,h));
  float s=max(dot(d,uSun),0.);
  return c*.72+vec3(1.,.55,.18)*(pow(s,7.)*.30+pow(s,60.)*.55);
}
vec3 skyBase(vec3 d){ return mix(stormBase(d)+uFlash*vec3(.16,.22,.26)*(.25+.75*pow(max(dot(d,uFlashDir),0.),3.)),dawnBase(d),uDawn); }
`;


/* The water from inside, as a function of direction. */
export const WATER = /* glsl */ `
vec3 water(vec3 D){ float h=D.y*.5+.5; vec3 c=mix(vec3(.001,.012,.02),mix(vec3(.01,.10,.13),vec3(.03,.24,.25),uDawn),pow(h,2.4)); float a=atan(D.z,D.x); float s=vn(vec2(a*9.,uTime*.12))*vn(vec2(a*23.+4.,-uTime*.17)); return c+mix(vec3(.10,.30,.34),vec3(.95,.72,.42),uDawn)*s*smoothstep(-.35,.95,D.y)*mix(.5,.26,uDawn)*(1.-smoothstep(.75,.99,D.y)); }`;

export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Rises from a to b, holds, falls from c to d. */
export const band = (a, b, c, d, x) => smooth(a, b, x) * (1 - smooth(c, d, x));
/** Small repeatable random generator, so every visit builds the same bird and the same sky. */
export const seeded = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
