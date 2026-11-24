import { feature } from "topojson-client";

/*
 * Engine-neutral geography: constants, city list, noise GLSL and the rasterised country masks.
 * No Three.js and no PlayCanvas in here, so the main page (PlayCanvas) and the lab (Three.js) both import it
 * without dragging the other engine into their bundle.
 * Mask channels: red = land, green = Malaysia. Oceans, clouds and night lights are procedural.
 */

export const EARTH_R = 3000; // world units; 1 unit is about 2.1 km
export const EARTH_BYTES = 756420; // raw size of countries-50m.json, for honest load progress
export const KL = { lat: 3.139, lon: 101.687 };
export const DETAIL = { lon0: 94, lon1: 120, lat0: -6, lat1: 10 }; // the sharper mask covers Malaysia, Sumatra and Borneo

export async function fetchJSON(url, onBytes) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  if (!res.body) {
    const j = await res.json();
    onBytes(Infinity);
    return j;
  }
  const reader = res.body.getReader();
  const chunks = [];
  let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    n += value.length;
    onBytes(n);
  }
  const all = new Uint8Array(n);
  let o = 0;
  for (const c of chunks) {
    all.set(c, o);
    o += c.length;
  }
  return JSON.parse(new TextDecoder().decode(all));
}

/** Unit-sphere point (scaled by r) for a latitude/longitude in degrees. Y is up, +Z is lon 0. */
export function latLonToXYZ(lat, lon, r = 1) {
  const la = (lat * Math.PI) / 180, lo = (lon * Math.PI) / 180;
  return { x: Math.cos(la) * Math.sin(lo) * r, y: Math.sin(la) * r, z: Math.cos(la) * Math.cos(lo) * r };
}

export const loadEarth = (base, onBytes) => fetchJSON(`${base}countries-50m.json`, onBytes);

// [name, lat, lon, strength]: the cities whose lights you can see from orbit, and the nodes of the network.
// Malaysia's are listed first and drawn in gold; the rest of the world is cyan.
export const CITIES = [
  ["Kuala Lumpur", 3.139, 101.687, 2.8],
  ["George Town", 5.416, 100.33, 1.4],
  ["Johor Bahru", 1.49, 103.74, 1.2],
  ["Ipoh", 4.597, 101.09, 0.8],
  ["Melaka", 2.19, 102.25, 0.7],
  ["Kuantan", 3.81, 103.33, 0.6],
  ["Kota Bharu", 6.13, 102.24, 0.6],
  ["Kuching", 1.553, 110.359, 1.0],
  ["Kota Kinabalu", 5.98, 116.07, 1.0],
  ["Miri", 4.4, 114.0, 0.5],
  ["Singapore", 1.352, 103.82, 2.2],
  ["Bangkok", 13.75, 100.5, 2.2],
  ["Jakarta", -6.2, 106.85, 2.4],
  ["Medan", 3.59, 98.67, 1.0],
  ["Manila", 14.6, 121.0, 2.0],
  ["Ho Chi Minh City", 10.8, 106.7, 1.8],
  ["Hong Kong", 22.3, 114.2, 2.2],
  ["Shanghai", 31.2, 121.5, 2.6],
  ["Beijing", 39.9, 116.4, 2.6],
  ["Seoul", 37.6, 127.0, 2.4],
  ["Tokyo", 35.7, 139.7, 3.0],
  ["Delhi", 28.6, 77.2, 2.6],
  ["Mumbai", 19.1, 72.9, 2.4],
  ["Dubai", 25.2, 55.3, 1.8],
  ["Moscow", 55.75, 37.6, 2.2],
  ["Istanbul", 41.0, 29.0, 2.0],
  ["Cairo", 30.0, 31.2, 2.0],
  ["Lagos", 6.5, 3.4, 1.8],
  ["Nairobi", -1.3, 36.8, 1.2],
  ["Johannesburg", -26.2, 28.0, 1.8],
  ["London", 51.5, -0.13, 2.6],
  ["Paris", 48.9, 2.35, 2.2],
  ["New York", 40.7, -74.0, 3.0],
  ["Toronto", 43.7, -79.4, 1.8],
  ["San Francisco", 37.8, -122.4, 2.2],
  ["Mexico City", 19.4, -99.1, 2.2],
  ["São Paulo", -23.5, -46.6, 2.6],
  ["Sydney", -33.9, 151.2, 2.0],
];
export const MALAYSIAN_CITIES = 10; // the first ten entries

/* Approximate visitor location purely from their local IANA time zone (zero network requests). */
const TZ_TABLE = {
  "Asia/Kuala_Lumpur": [3.139, 101.687, "Kuala Lumpur"],
  "Asia/Singapore": [1.352, 103.82, "Singapore"],
  "Asia/Jakarta": [-6.2, 106.85, "Jakarta"],
  "Asia/Bangkok": [13.75, 100.5, "Bangkok"],
  "Asia/Ho_Chi_Minh": [10.8, 106.7, "Ho Chi Minh City"],
  "Asia/Manila": [14.6, 121.0, "Manila"],
  "Asia/Hong_Kong": [22.3, 114.2, "Hong Kong"],
  "Asia/Shanghai": [31.2, 121.5, "Shanghai"],
  "Asia/Taipei": [25.0, 121.5, "Taipei"],
  "Asia/Seoul": [37.6, 127.0, "Seoul"],
  "Asia/Tokyo": [35.7, 139.7, "Tokyo"],
  "Asia/Kolkata": [28.6, 77.2, "Delhi"],
  "Asia/Calcutta": [28.6, 77.2, "Delhi"],
  "Asia/Dhaka": [23.8, 90.4, "Dhaka"],
  "Asia/Karachi": [24.9, 67.0, "Karachi"],
  "Asia/Dubai": [25.2, 55.3, "Dubai"],
  "Asia/Riyadh": [24.7, 46.7, "Riyadh"],
  "Europe/Istanbul": [41.0, 29.0, "Istanbul"],
  "Europe/Moscow": [55.75, 37.6, "Moscow"],
  "Europe/London": [51.5, -0.13, "London"],
  "Europe/Dublin": [53.3, -6.3, "Dublin"],
  "Europe/Paris": [48.9, 2.35, "Paris"],
  "Europe/Berlin": [52.5, 13.4, "Berlin"],
  "Europe/Madrid": [40.4, -3.7, "Madrid"],
  "Europe/Rome": [41.9, 12.5, "Rome"],
  "Europe/Amsterdam": [52.4, 4.9, "Amsterdam"],
  "Europe/Stockholm": [59.3, 18.1, "Stockholm"],
  "Africa/Cairo": [30.0, 31.2, "Cairo"],
  "Africa/Lagos": [6.5, 3.4, "Lagos"],
  "Africa/Nairobi": [-1.3, 36.8, "Nairobi"],
  "Africa/Johannesburg": [-26.2, 28.0, "Johannesburg"],
  "America/New_York": [40.7, -74.0, "New York"],
  "America/Toronto": [43.7, -79.4, "Toronto"],
  "America/Chicago": [41.9, -87.6, "Chicago"],
  "America/Denver": [39.7, -105.0, "Denver"],
  "America/Los_Angeles": [34.05, -118.2, "Los Angeles"],
  "America/Vancouver": [49.3, -123.1, "Vancouver"],
  "America/Mexico_City": [19.4, -99.1, "Mexico City"],
  "America/Sao_Paulo": [-23.5, -46.6, "São Paulo"],
  "Australia/Sydney": [-33.9, 151.2, "Sydney"],
  "Australia/Melbourne": [-37.8, 145.0, "Melbourne"],
  "Australia/Perth": [-31.95, 115.9, "Perth"],
  "Pacific/Auckland": [-36.85, 174.8, "Auckland"],
};

export function greatCircleKm(lat1, lon1, lat2, lon2) {
  const a = latLonToXYZ(lat1, lon1, 1);
  const b = latLonToXYZ(lat2, lon2, 1);
  const dot = Math.max(-1, Math.min(1, a.x * b.x + a.y * b.y + a.z * b.z));
  return Math.round(Math.acos(dot) * 6371);
}

export function whereAmI() {
  let tz = "";
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch { /* ignore */ }
  if (TZ_TABLE[tz]) {
    const [lat, lon, name] = TZ_TABLE[tz];
    return { lat, lon, name, km: greatCircleKm(lat, lon, KL.lat, KL.lon), local: name === "Kuala Lumpur" };
  }
  const off = -new Date().getTimezoneOffset() / 60;
  const lat = 24;
  const lon = Math.max(-170, Math.min(170, off * 15));
  const name = `UTC${off >= 0 ? "+" : ""}${off}`;
  return { lat, lon, name, km: greatCircleKm(lat, lon, KL.lat, KL.lon), local: false };
}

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

// City lights, painted once as soft dots (one channel, strength / 3), so any number of cities costs nothing per pixel.
function drawLights() {
  const W = 2048;
  const H = 1024;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = "lighter";
  for (const [, lat, lon, s] of CITIES) {
    const x = ((lon + 180) / 360) * W;
    const y = ((90 - lat) / 180) * H;
    const r = (0.22 * W) / 360 * 2.6; // about 0.22 degrees of sigma
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const a = Math.min(1, s / 3);
    g.addColorStop(0, `rgba(255,255,255,${a})`);
    g.addColorStop(0.35, `rgba(255,255,255,${a * 0.35})`);
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return c;
}

/** The three mask canvases (world, Malaysia detail, city lights), before any engine turns them into textures. */
export function buildMaskCanvases(topo) {
  const feats = feature(topo, topo.objects.countries).features;
  const world = drawMask(feats, 2048, 1024, (lon, lat) => [((lon + 180) / 360) * 2048, ((90 - lat) / 180) * 1024]);
  const spanLon = DETAIL.lon1 - DETAIL.lon0;
  const spanLat = DETAIL.lat1 - DETAIL.lat0;
  const dw = 4096;
  const dh = Math.round((dw * spanLat) / spanLon);
  const detail = drawMask(feats, dw, dh, (lon, lat) => [((lon - DETAIL.lon0) / spanLon) * dw, ((DETAIL.lat1 - lat) / spanLat) * dh]);
  return { world, detail, lights: drawLights() };
}

/** Just the continents, for pages that do not need the Malaysia detail or the lights. */
export function buildWorldMask(topo) {
  const feats = feature(topo, topo.objects.countries).features;
  return drawMask(feats, 2048, 1024, (lon, lat) => [((lon + 180) / 360) * 2048, ((90 - lat) / 180) * 1024]);
}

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
