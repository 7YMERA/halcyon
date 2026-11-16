import * as THREE from "three";
import { GOLD, CYAN, ICE } from "./theme.js";
import { EARTH_R, EARTH_BYTES, KL, DETAIL, CITIES, MALAYSIAN_CITIES, noiseGLSL, loadEarth, buildMaskCanvases, buildWorldMask } from "./geo.js";

/*
 * The planet for the lab page (Three.js). Geography, masks and noise live in geo.js (engine-neutral);
 * they are re-exported here so older imports keep working.
 */
export { EARTH_R, EARTH_BYTES, KL, CITIES, MALAYSIAN_CITIES, noiseGLSL, loadEarth, buildWorldMask };

export function latLonToVec3(lat, lon, r = 1) {
  const la = THREE.MathUtils.degToRad(lat);
  const lo = THREE.MathUtils.degToRad(lon);
  return new THREE.Vector3(Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)).multiplyScalar(r);
}

function maskTexture(canvas, wrapS) {
  const t = new THREE.CanvasTexture(canvas);
  // Mipmapped, so the continents and city lights are filtered as they shrink from orbit instead of twinkling.
  // The shader gives the sampler its own gradients, so the longitude seam needs no special care.
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.anisotropy = 8;
  t.wrapS = wrapS;
  t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}


export function buildMasks(topo) {
  const m = buildMaskCanvases(topo);
  return {
    world: maskTexture(m.world, THREE.RepeatWrapping),
    detail: maskTexture(m.detail, THREE.ClampToEdgeWrapping),
    lights: maskTexture(m.lights, THREE.RepeatWrapping),
  };
}

/* ------------------------------------------------------------------ */
/* Planet, clouds, atmosphere                                          */
/* ------------------------------------------------------------------ */
const planetVert = /* glsl */ `
  varying vec3 vN;
  varying vec3 vWorld;
  void main() {
    vN = normalize(position);
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const planetFrag = /* glsl */ `
  uniform sampler2D uMask;
  uniform sampler2D uDetail;
  uniform sampler2D uLights;
  uniform vec3 uSun;
  uniform vec3 uGold;
  uniform vec3 uCyan;
  uniform vec3 uIce;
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
    float dist = distance(cameraPosition, vWorld);

    // texture-space gradients worked out from the 3D direction, so they stay continuous across the longitude seam
    vec3 dnx = dFdx(n);
    vec3 dny = dFdy(n);
    float r2 = max(n.x * n.x + n.z * n.z, 1e-4);
    float sy = 1. / sqrt(max(1. - n.y * n.y, 1e-4));
    vec2 gx = vec2((n.z * dnx.x - n.x * dnx.z) / r2 / (2. * PI), dnx.y * sy / PI);
    vec2 gy = vec2((n.z * dny.x - n.x * dny.z) / r2 / (2. * PI), dny.y * sy / PI);
    vec2 muv = vec2(lon / (2. * PI) + .5, lat / PI + .5);

    // masks: the world one everywhere, the sharp one over Malaysia and its neighbours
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

    // Malaysia's outline: a thin rim on the coast and a soft halo outside it, kept about one and five pixels wide
    float px = dist * 1.1e-6;
    float t1 = max(.0008, px), t2 = max(.003, px * 5.);
    float g0 = dm.g;
    float a1 = 0.;
    float a2 = 0.;
    if (inside > .5) { // only over Malaysia and its neighbours do these eight reads matter
    a1 = (DET(cuv + vec2(t1, 0.)).g + DET(cuv - vec2(t1, 0.)).g + DET(cuv + vec2(0., t1)).g + DET(cuv - vec2(0., t1)).g) * .25;
    a2 = (DET(cuv + vec2(t2, 0.)).g + DET(cuv - vec2(t2, 0.)).g + DET(cuv + vec2(0., t2)).g + DET(cuv - vec2(0., t2)).g) * .25;
    }
    float outline = (abs(g0 - a1) * 1.6 + (1. - g0) * a2 * .6) * inside;

    vec3 L = normalize(uSun);
    float ndl = dot(n, L);
    float day = smoothstep(-.06, .20, ndl);
    float twq = (ndl + .02) / .11;
    float tw = exp(-twq * twq);
    vec3 V = normalize(cameraPosition - vWorld);
    float fres0 = pow(1. - clamp(dot(n, V), 0., 1.), 2.);

    // daylight
    float terr = fbm2(deg * .9);
    vec3 ocean = vec3(.010, .040, .135) * (.25 + 1.1 * max(ndl, 0.));
    ocean += pow(max(dot(reflect(-L, n), V), 0.), 70.) * vec3(.55, .62, .80) * day;
    vec3 landC = mix(vec3(.050, .095, .040), vec3(.190, .150, .085), smoothstep(.35, .75, terr)) * (.30 + 1.0 * max(ndl, 0.));
    landC = mix(landC, landC * vec3(1.15, 1.05, .70), my * .6);
    vec3 dayC = mix(ocean, landC, land);

    // night: a faint glow where people live, individual lights up close, and the real cities
    // a little starlight and airglow, so the night side still reads as a sphere
    vec3 nightC = mix(vec3(.012, .020, .060), vec3(.020, .030, .065), land) * (.7 + .5 * fbm2(deg * .5)) * (.55 + .45 * (1. - fres0));
    float pop = clamp(smoothstep(.40, .80, fbm2(deg * .40 + 3.1)) + my * .45, 0., 1.);
    vec2 cell = floor(deg * 9.);
    float hh = h12(cell);
    float near = 1. - smoothstep(700., 2200., dist);
    float spark = step(1. - (.015 + .10 * pop), hh) * (.5 + hh) * near * land;
    float glow = pop * .12 * land * (1. - near * .6);
    float cityL = textureGrad(uLights, muv, gx, gy).r * 3.;
    float lit = (spark + glow + cityL * (.4 + .6 * land)) * (1. - smoothstep(-.04, .08, ndl)); // only on the night side
    vec3 lightC = mix(uGold, uIce * .9, step(.78, h12(cell + 4.2))) * lit * .75;

    vec3 col = mix(nightC, dayC, day) + lightC;

    // atmosphere on the limb, with a gold band where day turns to night
    float fres = pow(1. - clamp(dot(n, V), 0., 1.), 3.);
    col += fres * (vec3(.16, .36, 1.) * day * .9 + uGold * tw * .28 + vec3(.01, .015, .05));

    // a graticule: a line every 15 degrees, one pixel wide, fading as we fall toward it
    vec2 gq = deg / 15.;
    vec2 gw = max(min(fwidth(gq), vec2(.25)), vec2(1e-4));
    vec2 gd = abs(fract(gq - .5) - .5) / gw;
    float grid = 1. - min(min(gd.x, gd.y), 1.);
    col += uCyan * grid * (.07 + .09 * (1. - day)) * smoothstep(350., 1500., dist);

    col += uGold * clamp(outline, 0., 1.) * (.5 + .5 * (1. - day)) * 2.6;
    gl_FragColor = vec4(col, 1.);
  }
`;

const cloudFrag = /* glsl */ `
  uniform vec3 uSun;
  uniform vec3 uGold;
  uniform float uTime;
  uniform float uCamR;
  uniform float uR;
  varying vec3 vN;
  varying vec3 vWorld;
  ${noiseGLSL}
  void main() {
    vec3 n = normalize(vN);
    float d = fbm3(n * 5. + vec3(uTime * .003, 0., uTime * .002));
    float dens = smoothstep(.50, .72, d);
    vec2 deg = vec2(atan(n.x, n.z), asin(clamp(n.y, -1., 1.))) * 57.29578;
    dens *= .25 + .75 * smoothstep(3., 9., distance(deg, vec2(108., 4.5))); // clear skies over Malaysia
    float ndl = dot(n, normalize(uSun));
    float day = smoothstep(-.1, .28, ndl);
    float twq = (ndl + .03) / .12;
    float tw = exp(-twq * twq);
    vec3 c = mix(vec3(.018, .024, .05), vec3(.80, .86, 1.) * (.22 + .50 * max(ndl, 0.)), day);
    c += vec3(.55, .30, .18) * tw * .22; // a warm edge to the cloud tops at dusk, not a floodlight
    float dist = distance(cameraPosition, vWorld);
    float a = dens * .72 * smoothstep(30., 300., dist);
    a *= smoothstep(uR - 5., uR + 60., uCamR); // fades out smoothly as the camera passes down through the layer
    gl_FragColor = vec4(c, a);
  }
`;

const haloVert = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const haloFrag = /* glsl */ `
  uniform vec3 uSun;
  uniform vec3 uGold;
  uniform float uR;
  uniform float uRh;
  uniform float uCamR;
  varying vec3 vWorld;
  void main() {
    vec3 ro = cameraPosition;
    vec3 rd = normalize(vWorld - ro);
    vec3 q = ro - rd * dot(ro, rd); // the point on this ray nearest the planet's centre
    float d = length(q);
    float k = clamp((d - uR) / (uRh - uR), 0., 1.);
    float halo = pow(1. - k, 3.2) * step(uR, d);
    float ndl = dot(normalize(q), normalize(uSun));
    float day = smoothstep(-.25, .45, ndl);
    float twq = (ndl + .04) / .18;
    float tw = exp(-twq * twq);
    vec3 c = vec3(.10, .30, 1.) * day + uGold * tw * .38 + vec3(.05, .07, .30) * .15;
    float fade = smoothstep(uRh, uRh + 600., uCamR); // gone once you are inside it
    gl_FragColor = vec4(c * halo * fade * .9, 1.);
  }
`;

export function createEarth({ masks, sunDir }) {
  const R = EARTH_R;
  const group = new THREE.Group();
  const sun = sunDir; // the caller's live vector: it moves as the sun sets, and every shader normalizes it

  const planet = new THREE.Mesh(
    new THREE.SphereGeometry(R, 256, 128),
    new THREE.ShaderMaterial({
      vertexShader: planetVert,
      fragmentShader: planetFrag,
      uniforms: {
        uMask: { value: masks.world },
        uDetail: { value: masks.detail },
        uLights: { value: masks.lights },
        uSun: { value: sun },
        uGold: { value: GOLD },
        uCyan: { value: CYAN },
        uIce: { value: ICE },
      },
    })
  );
  group.add(planet);

  const RC = R + 260;
  const clouds = new THREE.Mesh(
    new THREE.SphereGeometry(RC, 128, 64),
    new THREE.ShaderMaterial({
      vertexShader: planetVert,
      fragmentShader: cloudFrag,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { uSun: { value: sun }, uGold: { value: GOLD }, uTime: { value: 0 }, uCamR: { value: 1e5 }, uR: { value: RC } },
    })
  );
  clouds.renderOrder = 1; // explicit draw order for the transparent layers that share the planet's centre
  group.add(clouds);

  const RH = R + 380;
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(RH, 96, 48),
    new THREE.ShaderMaterial({
      vertexShader: haloVert,
      fragmentShader: haloFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      uniforms: { uSun: { value: sun }, uGold: { value: GOLD }, uR: { value: R }, uRh: { value: RH }, uCamR: { value: 1e5 } },
    })
  );
  halo.renderOrder = 2;
  group.add(halo);

  return {
    group,
    update(time, camPos) {
      const r = camPos.length();
      clouds.material.uniforms.uTime.value = time;
      clouds.material.uniforms.uCamR.value = r;
      clouds.visible = r > RC - 10; // by then its alpha is already zero; the grade pass draws the cloud we fly through
      halo.material.uniforms.uCamR.value = r;
    },
  };
}
