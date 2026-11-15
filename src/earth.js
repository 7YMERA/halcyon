import * as THREE from "three";
import { feature } from "topojson-client";
import { fetchJSON } from "./city.js";
import { BG, GOLD, ICE } from "./theme.js";

/*
 * The planet. Country outlines come from Natural Earth (via the world-atlas package, public domain),
 * rasterised once into two masks: the whole world, and a sharper one over Malaysia, Sumatra and Borneo.
 * Red = land, green = Malaysia. Everything else (oceans, clouds, night lights) is procedural.
 */

export const EARTH_R = 3000; // world units; 1 unit is about 2.1 km
export const EARTH_BYTES = 756420; // raw size of countries-50m.json, for honest load progress
export const KL = { lat: 3.139, lon: 101.687 };
const DETAIL = { lon0: 94, lon1: 120, lat0: -6, lat1: 10 };

export function latLonToVec3(lat, lon, r = 1) {
  const la = THREE.MathUtils.degToRad(lat);
  const lo = THREE.MathUtils.degToRad(lon);
  return new THREE.Vector3(Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)).multiplyScalar(r);
}

export const loadEarth = (base, onBytes) => fetchJSON(`${base}countries-50m.json`, onBytes);

/* ------------------------------------------------------------------ */
/* Masks                                                               */
/* ------------------------------------------------------------------ */
function paint(ctx, feat, color, proj) {
  ctx.fillStyle = color;
  ctx.strokeStyle = color; // stroke in the same colour so neighbouring countries leave no sea-coloured seams
  ctx.beginPath();
  const polys = feat.geometry.type === "Polygon" ? [feat.geometry.coordinates] : feat.geometry.coordinates;
  for (const poly of polys) {
    for (const ring of poly) {
      ring.forEach(([lon, lat], i) => {
        const [x, y] = proj(lon, lat);
        if (i) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      });
      ctx.closePath();
    }
  }
  ctx.fill("evenodd");
  ctx.stroke();
}

function drawMask(feats, w, h, proj) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);
  ctx.lineJoin = "round";
  ctx.lineWidth = 1.2;
  for (const f of feats) if (f.properties.name !== "Malaysia") paint(ctx, f, "#f00", proj);
  for (const f of feats) if (f.properties.name === "Malaysia") paint(ctx, f, "#ff0", proj);
  return c;
}

function maskTexture(canvas, wrapS) {
  const t = new THREE.CanvasTexture(canvas);
  t.generateMipmaps = false; // no mips: avoids a seam where longitude wraps
  t.minFilter = THREE.LinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.wrapS = wrapS;
  t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

export function buildMasks(topo) {
  const feats = feature(topo, topo.objects.countries).features;
  const world = drawMask(feats, 4096, 2048, (lon, lat) => [((lon + 180) / 360) * 4096, ((90 - lat) / 180) * 2048]);
  const spanLon = DETAIL.lon1 - DETAIL.lon0;
  const spanLat = DETAIL.lat1 - DETAIL.lat0;
  const dw = 4096;
  const dh = Math.round((dw * spanLat) / spanLon);
  const detail = drawMask(feats, dw, dh, (lon, lat) => [((lon - DETAIL.lon0) / spanLon) * dw, ((DETAIL.lat1 - lat) / spanLat) * dh]);
  return { world: maskTexture(world, THREE.RepeatWrapping), detail: maskTexture(detail, THREE.ClampToEdgeWrapping) };
}

/* ------------------------------------------------------------------ */
/* Shared GLSL noise                                                   */
/* ------------------------------------------------------------------ */
export const noiseGLSL = /* glsl */ `
  float h12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
  float vn(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(h12(i), h12(i + vec2(1, 0)), f.x), mix(h12(i + vec2(0, 1)), h12(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm2(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
  float h13(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float vn3(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
    return mix(mix(mix(h13(i), h13(i + vec3(1, 0, 0)), f.x), mix(h13(i + vec3(0, 1, 0)), h13(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(h13(i + vec3(0, 0, 1)), h13(i + vec3(1, 0, 1)), f.x), mix(h13(i + vec3(0, 1, 1)), h13(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
  float fbm3(vec3 p) { float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * vn3(p); p = p * 2.03 + 7.7; a *= .5; } return s; }
`;

// [lat, lon, strength]: the cities whose lights you can see from orbit
const CITIES = [
  [3.139, 101.687, 2.8], // Kuala Lumpur
  [1.352, 103.82, 2.2], // Singapore
  [1.49, 103.74, 1.2], // Johor Bahru
  [5.416, 100.33, 1.4], // George Town
  [4.597, 101.09, 0.8], // Ipoh
  [2.19, 102.25, 0.7], // Melaka
  [3.81, 103.33, 0.6], // Kuantan
  [6.13, 102.24, 0.6], // Kota Bharu
  [1.553, 110.359, 1.0], // Kuching
  [5.98, 116.07, 1.0], // Kota Kinabalu
  [4.4, 114.0, 0.5], // Miri
  [13.75, 100.5, 2.2], // Bangkok
  [-6.2, 106.85, 2.4], // Jakarta
  [3.59, 98.67, 1.0], // Medan
];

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
  uniform vec3 uSun;
  uniform vec3 uCities[14];
  uniform vec3 uGold;
  uniform vec3 uIce;
  varying vec3 vN;
  varying vec3 vWorld;
  ${noiseGLSL}
  const float PI = 3.14159265;

  void main() {
    vec3 n = normalize(vN);
    float lat = asin(clamp(n.y, -1., 1.));
    float lon = atan(n.x, n.z);
    vec2 deg = vec2(lon, lat) * 57.29578;
    float dist = distance(cameraPosition, vWorld);

    // masks: the world one everywhere, the sharp one over Malaysia and its neighbours
    vec3 m = texture2D(uMask, vec2(lon / (2. * PI) + .5, lat / PI + .5)).rgb;
    vec2 duv = vec2((deg.x - ${DETAIL.lon0.toFixed(1)}) / ${(DETAIL.lon1 - DETAIL.lon0).toFixed(1)}, (deg.y - ${DETAIL.lat0.toFixed(1)}) / ${(DETAIL.lat1 - DETAIL.lat0).toFixed(1)});
    float inside = step(0., duv.x) * step(duv.x, 1.) * step(0., duv.y) * step(duv.y, 1.);
    float blend = inside * smoothstep(0., .02, min(min(duv.x, 1. - duv.x), min(duv.y, 1. - duv.y)));
    vec2 cuv = clamp(duv, 0., 1.);
    vec3 dm = texture2D(uDetail, cuv).rgb;
    m = mix(m, dm, blend);
    float land = smoothstep(.3, .7, m.r);
    float my = smoothstep(.3, .7, m.g);

    // Malaysia's outline: a thin rim on the coast and a soft halo outside it, kept about one and five pixels wide
    float px = dist * 1.1e-6;
    float t1 = max(.0008, px), t2 = max(.003, px * 5.);
    float g0 = dm.g;
    float a1 = (texture2D(uDetail, cuv + vec2(t1, 0.)).g + texture2D(uDetail, cuv - vec2(t1, 0.)).g + texture2D(uDetail, cuv + vec2(0., t1)).g + texture2D(uDetail, cuv - vec2(0., t1)).g) * .25;
    float a2 = (texture2D(uDetail, cuv + vec2(t2, 0.)).g + texture2D(uDetail, cuv - vec2(t2, 0.)).g + texture2D(uDetail, cuv + vec2(0., t2)).g + texture2D(uDetail, cuv - vec2(0., t2)).g) * .25;
    float outline = (abs(g0 - a1) * 1.6 + (1. - g0) * a2 * .6) * inside;

    vec3 L = normalize(uSun);
    float ndl = dot(n, L);
    float day = smoothstep(-.06, .20, ndl);
    float tw = exp(-pow((ndl + .02) / .11, 2.));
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
    float near = smoothstep(2200., 700., dist);
    float spark = step(1. - (.015 + .10 * pop), hh) * (.5 + hh) * near * land;
    float glow = pop * .12 * land * (1. - near * .6);
    float cityL = 0.;
    for (int i = 0; i < 14; i++) {
      vec2 d = deg - uCities[i].xy;
      cityL += uCities[i].z * exp(-dot(d, d) / .05);
    }
    float lit = (spark + glow + cityL * (.4 + .6 * land)) * (1. - smoothstep(-.04, .08, ndl)); // only on the night side
    vec3 lightC = mix(uGold, uIce * .9, step(.78, h12(cell + 4.2))) * lit * .75;

    vec3 col = mix(nightC, dayC, day) + lightC;

    // atmosphere on the limb, with a gold band where day turns to night
    float fres = pow(1. - clamp(dot(n, V), 0., 1.), 3.);
    col += fres * (vec3(.16, .36, 1.) * day * .9 + uGold * tw * .28 + vec3(.01, .015, .05));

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
    float tw = exp(-pow((ndl + .03) / .12, 2.));
    vec3 c = mix(vec3(.018, .024, .05), vec3(.80, .86, 1.) * (.22 + .50 * max(ndl, 0.)), day);
    c += vec3(.55, .30, .18) * tw * .22; // a warm edge to the cloud tops at dusk, not a floodlight
    float dist = distance(cameraPosition, vWorld);
    float a = dens * .72 * smoothstep(30., 300., dist);
    a *= mix(1., .10, step(uCamR, uR)); // seen from underneath, the layer thins out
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
    float tw = exp(-pow((ndl + .04) / .18, 2.));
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
        uSun: { value: sun },
        uGold: { value: GOLD },
        uIce: { value: ICE },
        uCities: { value: CITIES.map(([la, lo, s]) => new THREE.Vector3(lo, la, s)) },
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
  group.add(halo);

  return {
    group,
    update(time, camPos) {
      const r = camPos.length();
      clouds.material.uniforms.uTime.value = time;
      clouds.material.uniforms.uCamR.value = r;
      halo.material.uniforms.uCamR.value = r;
    },
  };
}
