import { G, NOISE, SKY } from "./glsl.js";

/* Distance, as weather: everything far away turns into the sky behind it. Needs NOISE and SKY first.
   veil: a bank of sea fog standing off the coast of the city. The railway and the power station are in it from the start and come out of it as it thins (uVeil), so nothing is ever switched on in view.
   It counts only the part of the line of sight that runs through the bank: near things in it stay clear, and the city never fogs. */
export const HAZE = /* glsl */ `
uniform float uVeil;
float veil(vec3 p){ if(uVeil<=0.) return 0.; float q=dot(p.xz-vec2(1650.,1500.),vec2(.7071))+1130.+(vn(p.xz*.0055+uTime*.02)+.5*vn(p.xz*.017-uTime*.03)-.75)*190.,e=dot(cameraPosition.xz-vec2(1650.,1500.),vec2(.7071))+1130.;
  float k=q<=0.?0.:e>=0.?1.:q/(q-e); return 1.-exp(-distance(p,cameraPosition)*k*uVeil); }
vec3 haze(vec3 c,vec3 p){ vec3 d=p-cameraPosition; float L=length(d); d/=L; float k=mix(.00040,.00016,uDawn)*(1.+.6*uStorm*(1.-uDawn)); float f=1.-exp(-L*k*exp(-max(p.y,0.)*.0011)); f=1.-(1.-f)*(1.-veil(p)); return mix(c,skyBase(normalize(vec3(d.x,max(d.y,.02),d.z))),clamp(f,0.,1.)); }`;

/** The same air for three's own materials: night haze and the fog bank. By day they stay as they were. */
export function airy(m) {
  if (m.userData.airy) return m; m.userData.airy = true;
  m.onBeforeCompile = (s) => {
    for (const k of ["uTime", "uStill", "uStorm", "uDawn", "uFlash", "uFlashDir", "uSun", "uVeil"]) s.uniforms[k] = G[k];
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vAir;").replace("#include <project_vertex>", "#include <project_vertex>\n{ vec4 w=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nw=instanceMatrix*w;\n#endif\nvAir=(modelMatrix*w).xyz; }");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vAir;\n${NOISE}${SKY}${HAZE}`).replace("#include <dithering_fragment>", "#include <dithering_fragment>\ngl_FragColor.rgb=mix(haze(gl_FragColor.rgb,vAir),gl_FragColor.rgb,uDawn);");
  };
  m.customProgramCacheKey = () => "airy"; return m;
}
