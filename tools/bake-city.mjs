// Bakes the Kuala Lumpur skyline into one small file: public/city/kl.bin (gzip).
// Input: the portfolio's models in public/models. Output, all little-endian:
//   u32 vertexCount, u32 indexCount, i16[3n] positions (x SCALE metres), u8[n] part ids (padded to 4), u32[] indices
// Parts: 0 district, 1 Petronas body, 2 Petronas glass, 3 Menara KL, 4 Menara glass, 5 Merdeka body, 6 Merdeka glass, 7 Exchange body, 8 Exchange glass
// Run: node tools/bake-city.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
const src = readFileSync(new URL("../src/city.js", import.meta.url), "utf8");
const grab = (name) => { const i = src.indexOf(`function ${name}(`); let d = 0, j = src.indexOf("{", i); const s = j; do { if (src[j] === "{") d++; if (src[j] === "}") d--; j++; } while (d); return src.slice(i, j); };
const clearPlots = new Function(`${grab("clearPlots")}; return clearPlots;`)(); // same plot clearing as the lab, not a second copy
const REF = 132 / 444.138, SCALE = 0.05;
const LAY = { klcc: [0, 0, 0], menara: [-134, 9, 0], merdeka: [-124, -83, -0.5], exchange: [38, -129, 0.4] };
const PLOTS = [["klcc", 12.5, 12.7, 45], ["menara", 0, 0, 14], ["merdeka", -2.3, 1.9, 59], ["exchange", -0.1, -1.7, 33]].map(([k, lx, lz, r]) => {
  const [x, z, a] = LAY[k]; return [(x + lx * Math.cos(a) + lz * Math.sin(a)) / REF, (z - lx * Math.sin(a) + lz * Math.cos(a)) / REF, r / REF]; })
  .concat([[-217.4, 303.3, 59], [157.4, 304.7, 37], [-221.3, 181.6, 12]].map((c) => c.map((v) => v / REF)));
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
add(dp, clearPlots(dp, b64(d.indices, Uint16Array), PLOTS), 0);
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
for (let id = 0; id < 9; id++) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; ID.forEach((v, i) => { if (v === id) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], P[i * 3 + k] * SCALE); hi[k] = Math.max(hi[k], P[i * 3 + k] * SCALE); } }); console.log(id, lo.map(Math.round), hi.map(Math.round)); }
// what is there between the towers at bridge height? (for the flight path)
const near = []; ID.forEach((v, i) => { if (v === 1 || v === 2) { const x = P[i * 3] * SCALE, y = P[i * 3 + 1] * SCALE, z = P[i * 3 + 2] * SCALE; if (Math.hypot(x + 3, z + 9) < 10) near.push(Math.round(y)); } }); console.log("heights near the midpoint", [...new Set(near)].sort((a, b) => a - b).join(" "));
