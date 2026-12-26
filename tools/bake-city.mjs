// Bakes the Kuala Lumpur skyline into one small file: public/city/kl.bin (gzip).
// Input: the portfolio's models in public/models. Output, all little-endian:
//   u32 vertexCount, u32 indexCount, i16[3n] positions (x SCALE metres), u8[n] part ids (padded to 4), u32[] indices
// Parts: 0 district, 1 Petronas body, 2 Petronas glass, 3 Menara KL, 4 Menara glass, 5 Merdeka body, 6 Merdeka glass, 7 Exchange body, 8 Exchange glass, 9 old-town landmarks
// Also lays out the portfolio's map (streets, river, parks, infill, trees, traffic, rail) into public/city/map.json; map.webp is assets/city/plan-3.png, unchanged but for the format
// Run: node tools/bake-city.mjs ../7ymera.github.io   (a checkout of the portfolio, for assets/city and the RAILS in assets/scene.js)
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
const src = readFileSync(new URL("../src/city.js", import.meta.url), "utf8");
const grab = (name) => { const i = src.indexOf(`function ${name}(`); let d = 0, j = src.indexOf("{", i); const s = j; do { if (src[j] === "{") d++; if (src[j] === "}") d--; j++; } while (d); return src.slice(i, j); };
const clearPlots = new Function(`${grab("clearPlots")}; return clearPlots;`)(); // same plot clearing as the lab, not a second copy
const SITE = process.argv[2]; if (!SITE) throw new Error("give the path to a checkout of 7ymera.github.io");
const site = (f) => readFileSync(`${SITE}/assets/${f}`, "utf8"), plan = JSON.parse(site("city/plan-3.json")), marks = JSON.parse(site("city/landmarks-2.json"));
const REF = 132 / 444.138, SCALE = 0.05;
const LAY = { klcc: [0, 0, 0], menara: [-134, 9, 0], merdeka: [-124, -83, -0.5], exchange: [38, -129, 0.4] };
const OLD = { sas: [-91, 210, Math.PI / 2, 0.12, 26], medan: [-32, 216, -Math.PI / 2, 0.12, 17], bnm: [-100, 163, Math.PI / 2, 0.12, 19] }; // x, z, turn, height, plot, as in the portfolio's scene.js (MARKS)
const riverX = (z) => -78 + 26 * Math.sin(z * 0.0085) + 11 * Math.cos(z * 0.021) + 52 * Math.exp(-(((z + 108) / 48) ** 2)), river = []; for (let z = -340; z <= 380; z += 4) river.push([riverX(z), z, 9]); // nothing stands in the river
const PLOTS = [["klcc", 12.5, 12.7, 45], ["menara", 0, 0, 14], ["merdeka", -2.3, 1.9, 59], ["exchange", -0.1, -1.7, 33]].map(([k, lx, lz, r]) => {
  const [x, z, a] = LAY[k]; return [(x + lx * Math.cos(a) + lz * Math.sin(a)) / REF, (z - lx * Math.sin(a) + lz * Math.cos(a)) / REF, r / REF]; })
  .concat([[-217.4, 303.3, 59], [157.4, 304.7, 37], [-221.3, 181.6, 12], [-20, -115, 9], [-126, 190, 20], ...Object.values(OLD).map((m) => [m[0], m[1], m[4]]), ...river].map((c) => c.map((v) => v / REF)));
const load = (f) => JSON.parse(readFileSync(new URL(`../public/models/${f}.json`, import.meta.url)));
const b64 = (s, T) => { const b = Buffer.from(s, "base64"); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const P = [], ID = [], IX = [];
function add(pos, ix, id, [x, z, a] = [0, 0, 0]) {
  const map = new Map(), c = Math.cos(a), s = Math.sin(a);
  for (const i of ix) {
    const X = pos[i * 3], Y = pos[i * 3 + 1], Z = pos[i * 3 + 2];
    const q = [X * c + Z * s + x / REF, Y, -X * s + Z * c + z / REF].map((v) => Math.round(v / SCALE));
    if (q.some((v) => Math.abs(v) > 32767)) throw new Error("out of range " + q);
    const k = q.join();
    if (!map.has(k)) { map.set(k, ID.length); P.push(...q); ID.push(id); }
    IX.push(map.get(k));
  }
}
const d = load("klcc_district"), dp = Float32Array.from(b64(d.positions, Int16Array), (v) => v * d.scale);
const kept = clearPlots(dp, b64(d.indices, Uint16Array), PLOTS), walls = []; // the district's own ground goes: the map draws it now
for (let t = 0; t < kept.length; t += 3) if (Math.max(dp[kept[t] * 3 + 1], dp[kept[t + 1] * 3 + 1], dp[kept[t + 2] * 3 + 1]) > 2.5) walls.push(kept[t], kept[t + 1], kept[t + 2]);
add(dp, walls, 0);
// the map's infill blocks: a box, or podium, shaft and crown when tall
const onPlot = (x, z, m) => [[-126, 190, 20], ...Object.values(OLD).map((o) => [o[0], o[1], o[4]])].some((q) => Math.hypot(x - q[0], z - q[1]) < q[2] + m), BP = [], BI = [];
const box = (x, z, w, dd, y0, y1, a) => { const c = Math.cos(a), s = Math.sin(a), n = BP.length / 3; for (const y of [y0, y1]) for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = (u * w) / 2, q = (v * dd) / 2; BP.push((x + p * c - q * s) / REF, y / REF, (z + p * s + q * c) / REF); }
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; BI.push(n + i, n + i + 4, n + j + 4, n + i, n + j + 4, n + j); } BI.push(n + 4, n + 7, n + 6, n + 4, n + 6, n + 5); };
const blocks = plan.blocks.filter((b) => !onPlot(b[0], b[1], 4) && Math.hypot(b[0], b[1]) < 372); blocks.forEach(([x, z, w, dd, h, a], i) => { const k = ((i * 37) % 10) / 10; if (h > 16) { const p = Math.min(5, h * 0.2), m = h * (0.62 + 0.2 * k); box(x, z, w, dd, -0.3, p, a); box(x, z, w * 0.8, dd * 0.8, p, m, a); box(x, z, w * 0.6, dd * 0.62, m, h, a); } else box(x, z, w, dd, -0.3, h, a); });
add(BP, BI, 0);
for (const [k, [x, z, a, y]] of Object.entries(OLD)) { const m = marks[k], q = Float32Array.from(b64(m.p, Int16Array), (v) => v / 40); for (let i = 1; i < q.length; i += 3) q[i] += y / REF; for (const [part, ix] of Object.entries(m.i)) if (!["plaza", "grass", "road"].includes(part)) add(q, b64(ix, Uint16Array), 9, [x, z, a]); }
[["klcc", "klcc", 1], ["menara_kl", "menara", 3], ["merdeka118", "merdeka", 5], ["exchange106", "exchange", 7]].forEach(([f, k, id]) => {
  const j = load(f), p = b64(j.positions, Float32Array);
  add(p, b64(j.body, Uint16Array), id, LAY[k]); add(p, b64(j.glass, Uint16Array), id + 1, LAY[k]);
});
// drop triangles that collapsed when quantised
const ix = []; for (let t = 0; t < IX.length; t += 3) if (IX[t] !== IX[t + 1] && IX[t + 1] !== IX[t + 2] && IX[t] !== IX[t + 2]) ix.push(IX[t], IX[t + 1], IX[t + 2]);
const n = ID.length, pp = n * 6 + ((4 - (n * 6) % 4) % 4), ip = n + ((4 - n % 4) % 4), out = Buffer.alloc(8 + pp + ip + ix.length * 4);
out.writeUInt32LE(n, 0); out.writeUInt32LE(ix.length, 4);
Buffer.from(Int16Array.from(P).buffer).copy(out, 8); Buffer.from(ID).copy(out, 8 + pp); Buffer.from(Uint32Array.from(ix).buffer).copy(out, 8 + pp + ip);
const gz = gzipSync(out, { level: 9 }); writeFileSync(new URL("../public/city/kl.bin", import.meta.url), gz);
console.log({ vertices: n, triangles: ix.length / 3, rawKB: out.length >> 10, gzipKB: gz.length >> 10 });
// the rest of the map, in metres: trees [x,z,size]; lines resampled to N points each, boulevards first, then rail
const N = 256, line = (q) => { q = q.map((v) => [v[0] / REF, v[1] / REF]).filter((v) => Math.hypot(...v) < 1290); const L = [0]; for (let i = 1; i < q.length; i++) L.push(L[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])); const len = L.at(-1), p = []; for (let i = 0, j = 0; i < N; i++) { const s = (i / (N - 1)) * len; while (j < L.length - 2 && L[j + 1] < s) j++; const f = (s - L[j]) / (L[j + 1] - L[j]); p.push(Math.round((q[j][0] + (q[j + 1][0] - q[j][0]) * f) * 10) / 10, Math.round((q[j][1] + (q[j + 1][1] - q[j][1]) * f) * 10) / 10); } return { len: Math.round(len), p }; };
const RA = JSON.parse(site("scene.js").match(/var RAILS=(\{[^}]*\})/)[1]), pairs = (a) => a.reduce((o, v, i) => (i % 2 ? o.at(-1).push(v) : o.push([v]), o), []), loop = pairs(RA.loop); loop.push(loop[0]);
const map = { n: N, half: 430 / REF, trees: plan.trees.filter((t) => !onPlot(t[0], t[1], -3) && Math.hypot(t[0], t[1]) < 385).map((t) => [Math.round(t[0] / REF), Math.round(t[1] / REF), Math.round((t[2] / REF) * 10) / 10]), roads: plan.roads.map(line), rails: [loop, pairs(RA.east), pairs(RA.west)].map(line) };
writeFileSync(new URL("../public/city/map.json", import.meta.url), JSON.stringify(map)); console.log({ blocks: blocks.length, trees: map.trees.length, roads: map.roads.map((r) => r.len), rails: map.rails.map((r) => r.len) });
for (let id = 0; id < 10; id++) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; ID.forEach((v, i) => { if (v === id) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], P[i * 3 + k] * SCALE); hi[k] = Math.max(hi[k], P[i * 3 + k] * SCALE); } }); console.log(id, lo.map(Math.round), hi.map(Math.round)); }
// what is there between the towers at bridge height? (for the flight path)
const near = []; ID.forEach((v, i) => { if (v === 1 || v === 2) { const x = P[i * 3] * SCALE, y = P[i * 3 + 1] * SCALE, z = P[i * 3 + 2] * SCALE; if (Math.hypot(x + 3, z + 9) < 10) near.push(Math.round(y)); } }); console.log("heights near the midpoint", [...new Set(near)].sort((a, b) => a - b).join(" "));
