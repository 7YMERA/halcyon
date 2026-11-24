import * as pc from 'playcanvas';
import { noiseGLSL, DETAIL } from '../geo.js';
import { GOLD, CYAN, ICE } from '../palette.js';

/*
 * Photorealistic 4K NASA Earth (Blue Marble day, 4K relief normal map, ocean specular mask,
 * NASA night city lights, drifting real cloud layer, 3-layer exponential Rayleigh/sunset limb halo)
 * fused with Halcyon's signature cyber overlay (gold Malaysia coastline trace + 15° cyan graticule).
 *
 * Gracefully falls back to procedural continents if WebP textures fail to load.
 */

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

const planetFrag = /* glsl */ `
  uniform sampler2D uMask;
  uniform sampler2D uDetail;
  uniform sampler2D uLights;
  uniform sampler2D uDayMap;
  uniform sampler2D uNormMap;
  uniform sampler2D uSpecMap;
  uniform sampler2D uNightMap;
  uniform float uHasNasa;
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

  vec3 lin(vec3 c) { return pow(max(c, vec3(0.0)), vec3(2.2)); }

  // Affine registration over South-East Asia so the NASA Blue Marble coast matches true lat/lon
  // (Malaysia outline, city pins, and Kuala Lumpur skyline) within ~0.15 degrees.
  vec2 regSEAsia(vec2 deg) {
    float dla = deg.y - 4.0;
    float dlo = (deg.x - 108.0) * 0.9;
    float d = length(vec2(dla, dlo));
    float t = clamp((d - 14.0) / 30.0, 0.0, 1.0);
    float w = 1.0 - t * t * (3.0 - 2.0 * t);
    float tl = 3.1692 - 0.0296 * deg.x + 1.1687 * deg.y;
    float to = -1.5134 + 1.0497 * deg.x - 0.0388 * deg.y;
    return mix(deg, vec2(to, tl), w);
  }

  void main() {
    vec3 n = normalize(vN);
    float lat = asin(clamp(n.y, -1.0, 1.0));
    float lon = atan(n.x, n.z);
    vec2 deg = vec2(lon, lat) * 57.29578;
    float dist = distance(uCamPos, vWorld);

    // Analytic UV gradients (avoids seam artifacts at ±180° antimeridian)
    vec3 dnx = dFdx(n);
    vec3 dny = dFdy(n);
    float r2 = max(n.x * n.x + n.z * n.z, 1e-4);
    float sy = 1.0 / sqrt(max(1.0 - n.y * n.y, 1e-4));
    vec2 gx = vec2((n.z * dnx.x - n.x * dnx.z) / r2 / (2.0 * PI), dnx.y * sy / PI);
    vec2 gy = vec2((n.z * dny.x - n.x * dny.z) / r2 / (2.0 * PI), dny.y * sy / PI);
    vec2 muv = vec2(lon / (2.0 * PI) + 0.5, lat / PI + 0.5);

    // Country & Malaysia detail mask
    vec3 m = textureGrad(uMask, muv, gx, gy).rgb;
    vec2 duv = vec2(
      (deg.x - ${DETAIL.lon0.toFixed(1)}) / ${(DETAIL.lon1 - DETAIL.lon0).toFixed(1)},
      (deg.y - ${DETAIL.lat0.toFixed(1)}) / ${(DETAIL.lat1 - DETAIL.lat0).toFixed(1)}
    );
    float inside = step(0.0, duv.x) * step(duv.x, 1.0) * step(0.0, duv.y) * step(duv.y, 1.0);
    float blend = inside * smoothstep(0.0, 0.02, min(min(duv.x, 1.0 - duv.x), min(duv.y, 1.0 - duv.y)));
    vec2 cuv = clamp(duv, 0.0, 1.0);
    vec2 dgx = dFdx(duv);
    vec2 dgy = dFdy(duv);
    vec3 dm = DET(cuv).rgb;
    m = mix(m, dm, blend);
    float land = smoothstep(0.3, 0.7, m.r);
    float my = smoothstep(0.3, 0.7, m.g);

    // Crisp gold Malaysia coastal outline (fades gently when down inside the KL skyline)
    float px = dist * 1.1e-6;
    float t1 = max(0.0008, px), t2 = max(0.003, px * 5.0);
    float g0 = dm.g;
    float a1 = 0.0;
    float a2 = 0.0;
    if (inside > 0.5) {
      a1 = (DET(cuv + vec2(t1, 0.0)).g + DET(cuv - vec2(t1, 0.0)).g + DET(cuv + vec2(0.0, t1)).g + DET(cuv - vec2(0.0, t1)).g) * 0.25;
      a2 = (DET(cuv + vec2(t2, 0.0)).g + DET(cuv - vec2(t2, 0.0)).g + DET(cuv + vec2(0.0, t2)).g + DET(cuv - vec2(0.0, t2)).g) * 0.25;
    }
    float outline = (abs(g0 - a1) * 1.55 + (1.0 - g0) * a2 * 0.55) * inside * smoothstep(140.0, 480.0, dist);

    // Registered NASA UVs
    vec2 rdeg = regSEAsia(deg);
    vec2 nuv = vec2(fract(rdeg.x / 360.0 + 0.5), clamp(rdeg.y / 180.0 + 0.5, 0.001, 0.999));

    // Tangent-space relief normal from 4K NASA normal map
    vec3 T = normalize(vec3(n.z, 0.0, -n.x) + vec3(1e-5, 0.0, 0.0));
    vec3 B = normalize(cross(n, T));
    float oc = mix(1.0 - land, textureGrad(uSpecMap, nuv, gx, gy).r, uHasNasa);
    vec3 nm = textureGrad(uNormMap, nuv, gx, gy).xyz * 2.0 - 1.0;
    vec3 N = normalize(n + (nm.x * T + nm.y * B) * 0.72 * uHasNasa * (1.0 - 0.85 * oc));

    vec3 L = normalize(uSun);
    vec3 V = normalize(uCamPos - vWorld);
    float ndl = dot(N, L);
    float ndl0 = dot(n, L);
    float day = smoothstep(-0.10, 0.22, ndl0);
    float twq = (ndl0 + 0.02) / 0.10;
    float tw = exp(-twq * twq);

    // Procedural fallback albedo + real 4K NASA Blue Marble albedo
    float terr = fbm2(deg * 0.9);
    vec3 procOcean = vec3(0.010, 0.042, 0.145) * (0.25 + 1.15 * max(ndl0, 0.0));
    vec3 procLand = mix(vec3(0.045, 0.095, 0.045), vec3(0.185, 0.148, 0.088), smoothstep(0.35, 0.75, terr)) * (0.30 + 1.0 * max(ndl0, 0.0));
    vec3 procDay = mix(procOcean, procLand, land);

    vec3 nasaAlb = lin(textureGrad(uDayMap, nuv, gx, gy).rgb);
    vec3 nasaDay = nasaAlb * (0.018 + 1.42 * max(ndl, 0.0));

    vec3 dayC = mix(procDay, nasaDay, uHasNasa);
    // Dual-lobe ocean specular sun glint
    vec3 R = reflect(-L, N);
    float rdv = max(dot(R, V), 0.0);
    float sp = pow(rdv, 54.0) * oc * 0.95 + pow(rdv, 10.0) * oc * 0.14;
    dayC += vec3(0.84, 0.93, 1.0) * sp * day;
    // Sunset warmth along the terminator
    dayC += vec3(1.0, 0.44, 0.16) * tw * 0.14 * (0.35 + nasaAlb.b);

    // Night side: real NASA city lights + procedural close-up sparks & major city beacons
    float fres0 = pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 2.0);
    vec3 nightBase = mix(vec3(0.008, 0.014, 0.042), vec3(0.014, 0.022, 0.052), land) * (0.6 + 0.4 * (1.0 - fres0));
    vec3 nasaLights = lin(textureGrad(uNightMap, nuv, gx, gy).rrr) * vec3(1.65, 1.08, 0.52) * uHasNasa;

    float pop = clamp(smoothstep(0.40, 0.80, fbm2(deg * 0.40 + 3.1)) + my * 0.45, 0.0, 1.0);
    vec2 cell = floor(deg * 9.0);
    float hh = h12(cell);
    float near = 1.0 - smoothstep(600.0, 2100.0, dist);
    vec2 cf = fract(deg * 9.0) - 0.5;
    float dotm = exp(-dot(cf, cf) * 26.0);
    float spark = step(1.0 - (0.015 + 0.10 * pop), hh) * (0.5 + hh) * near * land * dotm;
    float cityL = textureGrad(uLights, muv, gx, gy).r * 2.6;
    float nightMask = 1.0 - smoothstep(-0.06, 0.10, ndl0);
    vec3 procLights = mix(uGold, uIce * 0.9, step(0.78, h12(cell + 4.2))) * (spark + cityL * (0.4 + 0.6 * land)) * 0.65;

    vec3 col = mix(nightBase, dayC, day) + (nasaLights * 1.45 + procLights) * nightMask;

    // Fresnel Rayleigh atmospheric scattering on the limb
    float fres = pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 3.0);
    col += fres * (vec3(0.20, 0.50, 1.0) * (0.14 + 1.35 * smoothstep(-0.22, 0.52, ndl0)) * 0.92 + uGold * tw * 0.25);

    // Subtle 15° orbital cyber graticule (visible from orbit, fades cleanly on descent)
    vec2 gq = deg / 15.0;
    vec2 gw = max(min(fwidth(gq), vec2(0.25)), vec2(1e-4));
    vec2 gd = abs(fract(gq - 0.5) - 0.5) / gw;
    float grid = 1.0 - min(min(gd.x, gd.y), 1.0);
    col += uCyan * grid * (0.045 + 0.065 * (1.0 - day)) * smoothstep(420.0, 1600.0, dist);

    // Signature gold Malaysia outline
    col += uGold * clamp(outline, 0.0, 1.0) * (0.42 + 0.58 * (1.0 - day)) * 2.2;

    // Gentle filmic shoulder so sunlit highlights stay rich and never clip harshly
    col = col / (1.0 + col * 0.20);
    col = pow(max(col, vec3(0.0)), vec3(1.0 / 2.2));
    gl_FragColor = vec4(col, 1.0);
  }
`;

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

const cloudFrag = /* glsl */ `
  uniform sampler2D uCloudMap;
  uniform float uHasNasa;
  uniform vec3 uSun;
  uniform float uTime;
  uniform float uCamR;
  uniform float uR;
  uniform vec3 uCamPos;
  varying vec3 vN;
  varying vec3 vWorld;
  ${noiseGLSL}
  const float PI = 3.14159265;

  void main() {
    vec3 n = normalize(vN);
    float lat = asin(clamp(n.y, -1.0, 1.0));
    float lon = atan(n.x, n.z);

    // Analytic UV gradients so clouds have zero seam at ±180°
    vec3 dnx = dFdx(n);
    vec3 dny = dFdy(n);
    float r2 = max(n.x * n.x + n.z * n.z, 1e-4);
    float sy = 1.0 / sqrt(max(1.0 - n.y * n.y, 1e-4));
    vec2 gx = vec2((n.z * dnx.x - n.x * dnx.z) / r2 / (2.0 * PI), dnx.y * sy / PI);
    vec2 gy = vec2((n.z * dny.x - n.x * dny.z) / r2 / (2.0 * PI), dny.y * sy / PI);
    vec2 cuv = vec2(fract(lon / (2.0 * PI) + 0.5 + uTime * 0.00055), clamp(lat / PI + 0.5, 0.001, 0.999));

    float nasaCloud = smoothstep(0.08, 0.92, textureGrad(uCloudMap, cuv, gx, gy).r);
    float procCloud = smoothstep(0.48, 0.72, fbm3(n * 5.0 + vec3(uTime * 0.003, 0.0, uTime * 0.002)));
    float dens = mix(procCloud, nasaCloud * (0.82 + 0.25 * procCloud), uHasNasa);

    // Keep a gentle clearing right over Kuala Lumpur so the skyline isn't obscured during approach
    vec2 deg = vec2(lon, lat) * 57.29578;
    dens *= 0.22 + 0.78 * smoothstep(2.5, 8.5, distance(deg, vec2(101.687, 3.139)));

    vec3 L = normalize(uSun);
    vec3 V = normalize(uCamPos - vWorld);
    float ndl = dot(n, L);
    float day = smoothstep(-0.12, 0.28, ndl);
    float twq = (ndl + 0.02) / 0.09;
    float tw = exp(-twq * twq);
    float edge = 1.0 - max(dot(n, V), 0.0);

    vec3 c = mix(vec3(0.018, 0.028, 0.062), vec3(0.92, 0.96, 1.0) * (0.14 + 0.92 * max(ndl, 0.0)), day);
    c += vec3(1.0, 0.52, 0.28) * tw * 0.16;

    float dist = distance(uCamPos, vWorld);
    float a = clamp(dens * (0.74 + edge * 0.24), 0.0, 0.92);
    a *= smoothstep(28.0, 260.0, dist);
    a *= smoothstep(uR - 12.0, uR + 75.0, uCamR);
    gl_FragColor = vec4(c, a);
  }
`;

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

// 3-layer exponential Rayleigh + golden terminator atmospheric glow (Mirage / NASA limb look)
const haloFrag = /* glsl */ `
  uniform vec3 uSun;
  uniform float uR;
  uniform float uRh;
  uniform float uCamR;
  uniform vec3 uCamPos;
  varying vec3 vWorld;
  void main() {
    vec3 ro = uCamPos;
    vec3 rd = normalize(vWorld - ro);
    vec3 q = ro - rd * dot(ro, rd);
    float b = length(q) / uR;
    float h = max(b - 1.0, 0.0);
    float ndl = dot(normalize(q), normalize(uSun));
    float lit = smoothstep(-0.35, 0.55, ndl);
    float g = exp(-h / 0.014) * 0.95 + exp(-h / 0.048) * 0.52 + exp(-h / 0.15) * 0.18;
    vec3 c = mix(vec3(0.16, 0.44, 1.0), vec3(0.65, 0.88, 1.0), exp(-h / 0.02));
    c = mix(c, vec3(1.0, 0.62, 0.34), exp(-pow(ndl / 0.13, 2.0)) * 0.38 * exp(-h / 0.032));
    float fade = smoothstep(uRh - 60.0, uRh + 520.0, uCamR);
    float a = g * (0.10 + 0.90 * lit) * smoothstep(0.0, 0.003, b - 0.9985) * fade;
    gl_FragColor = vec4(c * a * 1.15, a);
  }
`;

function maskTexture(device, source, repeatU) {
  const t = new pc.Texture(device, {
    width: source.width || source.naturalWidth || 2,
    height: source.height || source.naturalHeight || 2,
    format: pc.PIXELFORMAT_RGBA8,
    mipmaps: true,
    minFilter: pc.FILTER_LINEAR_MIPMAP_LINEAR,
    magFilter: pc.FILTER_LINEAR,
    anisotropy: 8,
    addressU: repeatU ? pc.ADDRESS_REPEAT : pc.ADDRESS_CLAMP_TO_EDGE,
    addressV: pc.ADDRESS_CLAMP_TO_EDGE,
    flipY: true,
  });
  t.setSource(source);
  return t;
}

function solidTexture(device, r, g, b, a = 255) {
  const t = new pc.Texture(device, {
    width: 1, height: 1, format: pc.PIXELFORMAT_RGBA8, mipmaps: false,
    minFilter: pc.FILTER_NEAREST, magFilter: pc.FILTER_NEAREST,
  });
  const px = t.lock();
  px[0] = r; px[1] = g; px[2] = b; px[3] = a;
  t.unlock();
  return t;
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${url}`));
    img.src = url;
  });
}

export const NASA_EARTH_BYTES = 580000;

/** Load the 5 NASA Earth WebP textures (4K on desktop, 2K on mobile). */
export async function loadNasaEarthImages(earthBase, { small = false, onBytes } = {}) {
  const q = small ? '2k' : '4k';
  const names = {
    day:    `earth-day-${q}-2.webp`,
    norm:   `earth-normal-${q}-1.webp`,
    spec:   'earth-spec-1.webp',
    lights: 'earth-lights-1.webp',
    clouds: 'earth-clouds-1.webp',
  };
  let done = 0;
  const entries = await Promise.allSettled(
    Object.entries(names).map(async ([k, file]) => {
      const img = await loadImage(`${earthBase}${file}`);
      done++;
      onBytes?.(Math.round((done / 5) * NASA_EARTH_BYTES));
      return [k, img];
    })
  );
  const out = {};
  for (const r of entries) {
    if (r.status === 'fulfilled') out[r.value[0]] = r.value[1];
  }
  return Object.keys(out).length === 5 ? out : null;
}

export function createEarth(app, { R, sunDir, canvases, nasaImages = null }) {
  const device = app.graphicsDevice;

  function makeSphere(radius, mat, drawOrder = 0) {
    const mesh = pc.Mesh.fromGeometry(device, new pc.SphereGeometry({ radius: 0.5, latitudeBands: 96, longitudeBands: 96 }));
    const mi = new pc.MeshInstance(mesh, mat);
    mi.drawOrder = drawOrder;
    const e = new pc.Entity();
    e.addComponent('render', { meshInstances: [mi] });
    e.setLocalScale(radius * 2, radius * 2, radius * 2);
    mat.update();
    return e;
  }

  const sunArr = [sunDir.x, sunDir.y, sunDir.z];

  const textures = [
    maskTexture(device, canvases.world,  true),
    maskTexture(device, canvases.detail, false),
    maskTexture(device, canvases.lights, true),
  ];

  // Release heavy 2D mask canvases after GPU upload
  canvases.world.width = canvases.world.height = 1;
  canvases.detail.width = canvases.detail.height = 1;
  canvases.lights.width = canvases.lights.height = 1;

  const hasNasa = !!nasaImages;
  const dayTex    = hasNasa ? maskTexture(device, nasaImages.day,    true) : solidTexture(device, 20, 40, 80);
  const normTex   = hasNasa ? maskTexture(device, nasaImages.norm,   true) : solidTexture(device, 128, 128, 255);
  const specTex   = hasNasa ? maskTexture(device, nasaImages.spec,   true) : solidTexture(device, 0, 0, 0);
  const nightTex  = hasNasa ? maskTexture(device, nasaImages.lights, true) : solidTexture(device, 0, 0, 0);
  const cloudTex  = hasNasa ? maskTexture(device, nasaImages.clouds, true) : solidTexture(device, 0, 0, 0);
  textures.push(dayTex, normTex, specTex, nightTex, cloudTex);

  /* ---- Planet ------------------------------------------------------ */
  const planetMat = new pc.ShaderMaterial({
    uniqueName: 'halcyon-planet-v2',
    attributes: { aPosition: pc.SEMANTIC_POSITION },
    vertexGLSL: sharedVert,
    fragmentGLSL: planetFrag,
  });
  planetMat.cull = pc.CULLFACE_BACK;
  planetMat.depthWrite = true;
  planetMat.blendType = pc.BLEND_NONE;
  planetMat.setParameter('uMask',     textures[0]);
  planetMat.setParameter('uDetail',   textures[1]);
  planetMat.setParameter('uLights',   textures[2]);
  planetMat.setParameter('uDayMap',   dayTex);
  planetMat.setParameter('uNormMap',  normTex);
  planetMat.setParameter('uSpecMap',  specTex);
  planetMat.setParameter('uNightMap', nightTex);
  planetMat.setParameter('uHasNasa',  hasNasa ? 1.0 : 0.0);
  planetMat.setParameter('uSun',      sunArr);
  planetMat.setParameter('uGold',     GOLD);
  planetMat.setParameter('uCyan',     CYAN);
  planetMat.setParameter('uIce',      ICE);
  planetMat.setParameter('uCamPos',   [0, 0, R + 2000]);

  const planet = makeSphere(R, planetMat, 0);

  /* ---- Clouds ------------------------------------------------------ */
  const RC = R + 190;
  const cloudMat = new pc.ShaderMaterial({
    uniqueName: 'halcyon-clouds-v2',
    attributes: { aPosition: pc.SEMANTIC_POSITION },
    vertexGLSL: cloudVert,
    fragmentGLSL: cloudFrag,
  });
  cloudMat.cull = pc.CULLFACE_NONE;
  cloudMat.depthWrite = false;
  cloudMat.blendType = pc.BLEND_NORMAL;
  cloudMat.setParameter('uCloudMap', cloudTex);
  cloudMat.setParameter('uHasNasa',  hasNasa ? 1.0 : 0.0);
  cloudMat.setParameter('uSun',      sunArr);
  cloudMat.setParameter('uTime',     0.0);
  cloudMat.setParameter('uCamR',     1e5);
  cloudMat.setParameter('uR',        RC);
  cloudMat.setParameter('uCamPos',   [0, 0, R + 2000]);

  const clouds = makeSphere(RC, cloudMat, 1);

  /* ---- Atmosphere Halo --------------------------------------------- */
  const RH = R + 420;
  const haloMat = new pc.ShaderMaterial({
    uniqueName: 'halcyon-halo-v2',
    attributes: { aPosition: pc.SEMANTIC_POSITION },
    vertexGLSL: haloVert,
    fragmentGLSL: haloFrag,
  });
  haloMat.cull = pc.CULLFACE_FRONT;
  haloMat.depthWrite = false;
  haloMat.blendType = pc.BLEND_ADDITIVE;
  haloMat.setParameter('uSun',    sunArr);
  haloMat.setParameter('uR',      R);
  haloMat.setParameter('uRh',     RH);
  haloMat.setParameter('uCamR',   1e5);
  haloMat.setParameter('uCamPos', [0, 0, R + 2000]);

  const halo = makeSphere(RH, haloMat, 2);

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
      clouds.enabled = r > RC - 14;

      haloMat.setParameter('uCamR',   r);
      haloMat.setParameter('uCamPos', cp);
      haloMat.setParameter('uSun',    su);
      halo.enabled = r > RH - 80;
    },
  };
}
