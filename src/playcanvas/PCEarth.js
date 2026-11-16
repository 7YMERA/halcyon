import * as pc from 'playcanvas';
import { noiseGLSL, DETAIL } from '../geo.js';
import { GOLD, CYAN, ICE } from '../palette.js';

/*
 * Planet, cloud layer and atmosphere halo — adapted from the Three.js earth.js shaders.
 * Adaptations:
 *   • 'position' attribute → 'aPosition'
 *   • modelMatrix / projectionMatrix * viewMatrix → matrix_model / matrix_viewProjection
 *   • cameraPosition → uCamPos  (set each frame)
 *   • gl_FragColor / texture2D still work (PlayCanvas macros: #define gl_FragColor pcFragColor0 / #define texture2D texture)
 */


/* ---- Shared vertex shader ---------------------------------------- */
const sharedVert = /* glsl */ `
  attribute vec3 aPosition;
  uniform mat4 matrix_model;
  uniform mat4 matrix_viewProjection;
  varying vec3 vN;
  varying vec3 vWorld;
  void main() {
    vN = normalize(aPosition);
    vec4 w = matrix_model * vec4(aPosition, 1.0);
    vWorld = w.xyz;
    gl_Position = matrix_viewProjection * w;
  }
`;

/* ---- Planet fragment ---------------------------------------------- */
const planetFrag = /* glsl */ `
  uniform sampler2D uMask;
  uniform sampler2D uDetail;
  uniform sampler2D uLights;
  uniform vec3 uSun;
  uniform vec3 uGold;
  uniform vec3 uCyan;
  uniform vec3 uIce;
  uniform vec3 uCamPos;
  varying vec3 vN;
  varying vec3 vWorld;
  ${noiseGLSL}
  const float PI = 3.14159265;
  #define DET(uv) textureGrad(uDetail, uv, dgx, dgy)

  void main() {
    vec3 n = normalize(vN);
    float lat = asin(clamp(n.y, -1., 1.));
    float lon = atan(n.x, n.z);
    vec2 deg = vec2(lon, lat) * 57.29578;
    float dist = distance(uCamPos, vWorld);

    vec3 dnx = dFdx(n);
    vec3 dny = dFdy(n);
    float r2 = max(n.x * n.x + n.z * n.z, 1e-4);
    float sy = 1. / sqrt(max(1. - n.y * n.y, 1e-4));
    vec2 gx = vec2((n.z * dnx.x - n.x * dnx.z) / r2 / (2. * PI), dnx.y * sy / PI);
    vec2 gy = vec2((n.z * dny.x - n.x * dny.z) / r2 / (2. * PI), dny.y * sy / PI);
    vec2 muv = vec2(lon / (2. * PI) + .5, lat / PI + .5);

    vec3 m = textureGrad(uMask, muv, gx, gy).rgb;
    vec2 duv = vec2((deg.x - ${DETAIL.lon0.toFixed(1)}) / ${(DETAIL.lon1 - DETAIL.lon0).toFixed(1)}, (deg.y - ${DETAIL.lat0.toFixed(1)}) / ${(DETAIL.lat1 - DETAIL.lat0).toFixed(1)});
    float inside = step(0., duv.x) * step(duv.x, 1.) * step(0., duv.y) * step(duv.y, 1.);
    float blend = inside * smoothstep(0., .02, min(min(duv.x, 1. - duv.x), min(duv.y, 1. - duv.y)));
    vec2 cuv = clamp(duv, 0., 1.);
    vec2 dgx = dFdx(duv);
    vec2 dgy = dFdy(duv);
    vec3 dm = DET(cuv).rgb;
    m = mix(m, dm, blend);
    float land = smoothstep(.3, .7, m.r);
    float my = smoothstep(.3, .7, m.g);

    float px = dist * 1.1e-6;
    float t1 = max(.0008, px), t2 = max(.003, px * 5.);
    float g0 = dm.g;
    float a1 = 0.;
    float a2 = 0.;
    if (inside > .5) {
      a1 = (DET(cuv + vec2(t1, 0.)).g + DET(cuv - vec2(t1, 0.)).g + DET(cuv + vec2(0., t1)).g + DET(cuv - vec2(0., t1)).g) * .25;
      a2 = (DET(cuv + vec2(t2, 0.)).g + DET(cuv - vec2(t2, 0.)).g + DET(cuv + vec2(0., t2)).g + DET(cuv - vec2(0., t2)).g) * .25;
    }
    float outline = (abs(g0 - a1) * 1.6 + (1. - g0) * a2 * .6) * inside;

    vec3 L = normalize(uSun);
    float ndl = dot(n, L);
    float day = smoothstep(-.06, .20, ndl);
    float twq = (ndl + .02) / .11;
    float tw = exp(-twq * twq);
    vec3 V = normalize(uCamPos - vWorld);
    float fres0 = pow(1. - clamp(dot(n, V), 0., 1.), 2.);

    float terr = fbm2(deg * .9);
    vec3 ocean = vec3(.010, .040, .135) * (.25 + 1.1 * max(ndl, 0.));
    ocean += pow(max(dot(reflect(-L, n), V), 0.), 70.) * vec3(.55, .62, .80) * day;
    vec3 landC = mix(vec3(.050, .095, .040), vec3(.190, .150, .085), smoothstep(.35, .75, terr)) * (.30 + 1.0 * max(ndl, 0.));
    landC = mix(landC, landC * vec3(1.15, 1.05, .70), my * .6);
    vec3 dayC = mix(ocean, landC, land);

    vec3 nightC = mix(vec3(.012, .020, .060), vec3(.020, .030, .065), land) * (.7 + .5 * fbm2(deg * .5)) * (.55 + .45 * (1. - fres0));
    float pop = clamp(smoothstep(.40, .80, fbm2(deg * .40 + 3.1)) + my * .45, 0., 1.);
    vec2 cell = floor(deg * 9.);
    float hh = h12(cell);
    float near = 1. - smoothstep(700., 2200., dist);
    vec2 cf = fract(deg * 9.) - .5;
    float dotm = exp(-dot(cf, cf) * 26.); // round soft lights, not square cells
    float spark = step(1. - (.015 + .10 * pop), hh) * (.5 + hh) * near * land * dotm;
    float glow = pop * .12 * land * (1. - near * .6);
    float cityL = textureGrad(uLights, muv, gx, gy).r * 3.;
    float lit = (spark + glow + cityL * (.4 + .6 * land)) * (1. - smoothstep(-.04, .08, ndl));
    vec3 lightC = mix(uGold, uIce * .9, step(.78, h12(cell + 4.2))) * lit * .75;

    vec3 col = mix(nightC, dayC, day) + lightC;

    float fres = pow(1. - clamp(dot(n, V), 0., 1.), 3.);
    col += fres * (vec3(.16, .36, 1.) * day * .9 + uGold * tw * .28 + vec3(.01, .015, .05));

    vec2 gq = deg / 15.;
    vec2 gw = max(min(fwidth(gq), vec2(.25)), vec2(1e-4));
    vec2 gd = abs(fract(gq - .5) - .5) / gw;
    float grid = 1. - min(min(gd.x, gd.y), 1.);
    col += uCyan * grid * (.07 + .09 * (1. - day)) * smoothstep(350., 1500., dist);

    col += uGold * clamp(outline, 0., 1.) * (.5 + .5 * (1. - day)) * 2.6;
    gl_FragColor = vec4(col, 1.);
  }
`;

/* ---- Cloud vertex shader ----------------------------------------- */
const cloudVert = /* glsl */ `
  attribute vec3 aPosition;
  uniform mat4 matrix_model;
  uniform mat4 matrix_viewProjection;
  varying vec3 vN;
  varying vec3 vWorld;
  void main() {
    vN = normalize(aPosition);
    vec4 w = matrix_model * vec4(aPosition, 1.0);
    vWorld = w.xyz;
    gl_Position = matrix_viewProjection * w;
  }
`;

/* ---- Cloud fragment ---------------------------------------------- */
const cloudFrag = /* glsl */ `
  uniform vec3 uSun;
  uniform vec3 uGold;
  uniform float uTime;
  uniform float uCamR;
  uniform float uR;
  uniform vec3 uCamPos;
  varying vec3 vN;
  varying vec3 vWorld;
  ${noiseGLSL}
  void main() {
    vec3 n = normalize(vN);
    float d = fbm3(n * 5. + vec3(uTime * .003, 0., uTime * .002));
    float dens = smoothstep(.50, .72, d);
    vec2 deg = vec2(atan(n.x, n.z), asin(clamp(n.y, -1., 1.))) * 57.29578;
    dens *= .25 + .75 * smoothstep(3., 9., distance(deg, vec2(108., 4.5)));
    float ndl = dot(n, normalize(uSun));
    float day = smoothstep(-.1, .28, ndl);
    float twq = (ndl + .03) / .12;
    float tw = exp(-twq * twq);
    vec3 c = mix(vec3(.018, .024, .05), vec3(.80, .86, 1.) * (.22 + .50 * max(ndl, 0.)), day);
    c += vec3(.55, .30, .18) * tw * .22;
    float dist = distance(uCamPos, vWorld);
    float a = dens * .72 * smoothstep(30., 300., dist);
    a *= smoothstep(uR - 5., uR + 60., uCamR);
    gl_FragColor = vec4(c, a);
  }
`;

/* ---- Halo vertex shader ------------------------------------------ */
const haloVert = /* glsl */ `
  attribute vec3 aPosition;
  uniform mat4 matrix_model;
  uniform mat4 matrix_viewProjection;
  varying vec3 vWorld;
  void main() {
    vec4 w = matrix_model * vec4(aPosition, 1.0);
    vWorld = w.xyz;
    gl_Position = matrix_viewProjection * w;
  }
`;

/* ---- Halo fragment ----------------------------------------------- */
const haloFrag = /* glsl */ `
  uniform vec3 uSun;
  uniform vec3 uGold;
  uniform float uR;
  uniform float uRh;
  uniform float uCamR;
  uniform vec3 uCamPos;
  varying vec3 vWorld;
  void main() {
    vec3 ro = uCamPos;
    vec3 rd = normalize(vWorld - ro);
    vec3 q = ro - rd * dot(ro, rd);
    float d = length(q);
    float k = clamp((d - uR) / (uRh - uR), 0., 1.);
    float halo = pow(1. - k, 3.2) * step(uR, d);
    float ndl = dot(normalize(q), normalize(uSun));
    float day = smoothstep(-.25, .45, ndl);
    float twq = (ndl + .04) / .18;
    float tw = exp(-twq * twq);
    vec3 c = vec3(.10, .30, 1.) * day + uGold * tw * .38 + vec3(.05, .07, .30) * .15;
    float fade = smoothstep(uRh, uRh + 600., uCamR);
    gl_FragColor = vec4(c * halo * fade * .9, 1.);
  }
`;

/* ------------------------------------------------------------------ */

/** A mipmapped, anisotropic pc.Texture from a mask canvas (the planet shader supplies its own gradients). */
function maskTexture(device, canvas, repeatU) {
  const t = new pc.Texture(device, {
    width: canvas.width,
    height: canvas.height,
    format: pc.PIXELFORMAT_RGBA8,
    mipmaps: true,
    minFilter: pc.FILTER_LINEAR_MIPMAP_LINEAR,
    magFilter: pc.FILTER_LINEAR,
    anisotropy: 8,
    addressU: repeatU ? pc.ADDRESS_REPEAT : pc.ADDRESS_CLAMP_TO_EDGE,
    addressV: pc.ADDRESS_CLAMP_TO_EDGE,
    flipY: true, // the shader samples with v=1 at the north (Three's default); PlayCanvas defaults to false
  });
  t.setSource(canvas);
  return t;
}

export function createEarth(app, { R, sunDir, canvases }) {
  const device = app.graphicsDevice;

  /* ---- Helper: create sphere entity with custom ShaderMaterial ---- */
  function makeSphere(radius, mat, drawOrder = 0) {
    // The built-in sphere is coarse: at R = 3000 its faces sit tens of units under the true radius, which
    // faceted the limb and left anything placed "on the ground" floating. Tessellate finely instead.
    const mesh = pc.Mesh.fromGeometry(device, new pc.SphereGeometry({ radius: 0.5, latitudeBands: 96, longitudeBands: 96 }));
    const mi = new pc.MeshInstance(mesh, mat);
    mi.drawOrder = drawOrder;
    const e = new pc.Entity();
    e.addComponent('render', { meshInstances: [mi] });
    e.setLocalScale(radius * 2, radius * 2, radius * 2); // radius 0.5 -> scale 2R
    mat.update();
    return e;
  }

  /* ---- Convert Three.js Color to pc texture-compatible array ------- */
  const goldArr = GOLD, cyanArr = CYAN, iceArr = ICE;
  const sunArr  = [sunDir.x, sunDir.y, sunDir.z];

  /* ---- Planet ------------------------------------------------------ */
  const planetMat = new pc.ShaderMaterial({
    uniqueName: 'halcyon-planet',
    attributes: { aPosition: pc.SEMANTIC_POSITION },
    vertexGLSL: sharedVert,
    fragmentGLSL: planetFrag,
  });
  planetMat.cull = pc.CULLFACE_BACK;
  planetMat.depthWrite = true;
  planetMat.blendType = pc.BLEND_NONE;

  const textures = [
    maskTexture(device, canvases.world,  true),
    maskTexture(device, canvases.detail, false),
    maskTexture(device, canvases.lights, true),
  ];
  planetMat.setParameter('uMask',   textures[0]);
  planetMat.setParameter('uDetail', textures[1]);
  planetMat.setParameter('uLights', textures[2]);
  planetMat.setParameter('uSun',    sunArr);
  planetMat.setParameter('uGold',   goldArr);
  planetMat.setParameter('uCyan',   cyanArr);
  planetMat.setParameter('uIce',    iceArr);
  planetMat.setParameter('uCamPos', [0, 0, R + 2000]);

  const planet = makeSphere(R, planetMat, 0);

  /* ---- Clouds ------------------------------------------------------ */
  const RC = R + 260;
  const cloudMat = new pc.ShaderMaterial({
    uniqueName: 'halcyon-clouds',
    attributes: { aPosition: pc.SEMANTIC_POSITION },
    vertexGLSL: cloudVert,
    fragmentGLSL: cloudFrag,
  });
  cloudMat.cull = pc.CULLFACE_NONE;
  cloudMat.depthWrite = false;
  cloudMat.blendType = pc.BLEND_NORMAL;
  cloudMat.setParameter('uSun',   sunArr);
  cloudMat.setParameter('uGold',  goldArr);
  cloudMat.setParameter('uTime',  0.0);
  cloudMat.setParameter('uCamR',  1e5);
  cloudMat.setParameter('uR',     RC);
  cloudMat.setParameter('uCamPos',[0, 0, R + 2000]);

  const clouds = makeSphere(RC, cloudMat, 1);

  /* ---- Halo -------------------------------------------------------- */
  const RH = R + 380;
  const haloMat = new pc.ShaderMaterial({
    uniqueName: 'halcyon-halo',
    attributes: { aPosition: pc.SEMANTIC_POSITION },
    vertexGLSL: haloVert,
    fragmentGLSL: haloFrag,
  });
  haloMat.cull = pc.CULLFACE_FRONT; // render inside of sphere (equiv. THREE.BackSide)
  haloMat.depthWrite = false;
  haloMat.blendType = pc.BLEND_ADDITIVE;
  haloMat.setParameter('uSun',   sunArr);
  haloMat.setParameter('uGold',  goldArr);
  haloMat.setParameter('uR',     R);
  haloMat.setParameter('uRh',    RH);
  haloMat.setParameter('uCamR',  1e5);
  haloMat.setParameter('uCamPos',[0, 0, R + 2000]);

  const halo = makeSphere(RH, haloMat, 2);

  /* ---- Group ------------------------------------------------------- */
  const group = new pc.Entity('earth-group');
  group.addChild(planet);
  group.addChild(clouds);
  group.addChild(halo);

  const cp = new Float32Array(3), su = new Float32Array(3);

  return {
    group,
    destroy() {
      textures.forEach((t) => t.destroy());
    },
    update(time, camPos) {
      const r = camPos.length();
      cp[0] = camPos.x; cp[1] = camPos.y; cp[2] = camPos.z;
      su[0] = sunDir.x; su[1] = sunDir.y; su[2] = sunDir.z;

      planetMat.setParameter('uCamPos', cp);
      planetMat.setParameter('uSun',    su);

      cloudMat.setParameter('uTime',   time);
      cloudMat.setParameter('uCamR',   r);
      cloudMat.setParameter('uCamPos', cp);
      cloudMat.setParameter('uSun',    su);
      clouds.enabled = r > RC - 10;

      haloMat.setParameter('uCamR',   r);
      haloMat.setParameter('uCamPos', cp);
      haloMat.setParameter('uSun',    su);
    },
  };
}
