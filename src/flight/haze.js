/* Distance, as weather: everything far away turns into the sky behind it. Needs SKY first. */
export const HAZE = /* glsl */ `
vec3 haze(vec3 c,vec3 p){ vec3 d=p-cameraPosition; float L=length(d); d/=L; float k=mix(.00040,.00016,uDawn)*(1.+.6*uStorm*(1.-uDawn)); float f=1.-exp(-L*k*exp(-max(p.y,0.)*.0011)); return mix(c,skyBase(normalize(vec3(d.x,max(d.y,.02),d.z))),clamp(f,0.,1.)); }`;
