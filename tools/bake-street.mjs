// Bakes the KakiLima street (2026 turning into 2036) into one file and one draw call: public/lab/street.bin (gzip).
// Models: 7YMERA/kakilima-my, assets/models/cute. Run: node tools/bake-street.mjs <path to that folder>
// Each item has a time: positive = grows in at t, negative = shrinks away at -t, 0 = always there.
import { readFileSync, writeFileSync } from "node:fs"; import { gzipSync } from "node:zlib"; import * as THREE from "three"; import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
globalThis.self = globalThis; const dir = process.argv[2], cache = {};
const load = (n) => (cache[n] ??= new Promise((ok, no) => { const b = readFileSync(`${dir}/cute_${n}.glb`); new GLTFLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), "", (g) => { g.scene.updateMatrixWorld(true); ok(g.scene); }, no); }));
const P = [], N = [], C = [], I = [], X = [], items = [];
const col = (h) => new THREE.Color(h);
function push(geo, m, color, glow, id) { const g = geo.clone().applyMatrix4(m), p = g.attributes.position, n = g.attributes.normal, b = I.length; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(color.r, color.g, color.b, glow); I.push(id); } const ix = g.index ? g.index.array : [...Array(p.count).keys()]; for (const i of ix) X.push(b + i); }
const item = (x, y, z, t, from = [0, 0, 0]) => items.push({ p: [x, y, z], t, from }) - 1;
async function put(n, x, z, ry = 0, t = 0, { y = 0, s = 1, pick, from } = {}) {
  const sc = await load(n), id = item(x, y, z, t, from); let roots = pick === undefined ? [sc] : [sc.children[pick % sc.children.length]];
  if (pick !== undefined && sc.children.length === 1) roots = [sc.children[0].children[pick % sc.children[0].children.length]];
  const box = new THREE.Box3(); roots.forEach((r) => box.expandByObject(r)); const c = box.getCenter(new THREE.Vector3());
  const M = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, s, s)).multiply(new THREE.Matrix4().makeTranslation(pick === undefined ? 0 : -c.x, -box.min.y, pick === undefined ? 0 : -c.z));
  roots.forEach((r) => r.traverse((o) => { if (o.isMesh) { const e = o.material.emissive, glow = e && o.material.emissiveIntensity * Math.max(e.r, e.g, e.b) > 0.3 ? 1 : /Lamp/.test(o.material.name) ? 1 : 0; push(o.geometry, M.clone().multiply(o.matrixWorld), o.material.color, glow, id); } }));
}
const box = (x, y, z, w, h, d, c, t = 0, glow = 0, from) => push(new THREE.BoxGeometry(w, h, d), new THREE.Matrix4().makeTranslation(x, y, z), col(c), glow, item(x, y, z, t, from));
// the block: 60 x 34 m, road along X
const W = 60, D = 34;
box(0, -0.35, 0, W, 0.7, D, "#b9b2a2"); box(0, -1.3, 0, W, 1.2, D, "#8a5a3c"); box(0, -2.7, 0, W - 1.2, 1.6, D - 1.2, "#5d3b2a"); box(0, -4.2, 0, W - 5, 1.4, D - 5, "#43291f"); box(0, -5.4, 0, W - 14, 1.0, D - 12, "#2f1d17");
box(0, 0.03, 2.5, W, 0.06, 13, "#3a3f45");
for (let i = -7; i <= 7; i++) for (const z of [-0.7, 5.7]) box(i * 4, 0.07, z, 1.7, 0.02, 0.14, "#e8e2d2");
box(0, 0.085, -2.4, W, 0.03, 3.1, "#1167b1", 0.22); box(0, 0.11, -0.75, W, 0.03, 0.22, "#ffc83d", 0.22); // the bus gets its own lane
box(0, 0.12, 11.2, W, 0.1, 3.0, "#2f8f63", 0.5); box(0, 0.25, 8.65, W, 0.4, 0.5, "#3c7a45", 0.55); // and bikes theirs
for (const [x, t] of [[-19.4, 0], [-6.6, 0], [6.6, 0], [19.4, 0]]) await put("shophouse_row", x, -12.2, 0, t);
await put("kopitiam", 27, 14, Math.PI, 0.7, { s: 0.8 });
const cars = [[-26, 3.6, 1, 0], [-20.6, 3.6, 2, -0.3], [-15.4, 3.6, 0, 0], [-9.8, 3.6, 2, -0.34], [2.8, 3.6, 0, -0.38], [8.4, 3.6, 1, -0.28], [14, 3.6, 2, 0], [20, 3.6, 0, -0.36], [26, 3.6, 1, 0], [-25, -2.4, 0, -0.14], [-19, -2.4, 1, -0.16], [-13, -2.4, 2, -0.12], [-4.5, -2.4, 0, -0.18], [5.5, -2.4, 2, -0.15], [16, -2.4, 1, -0.13], [23, -2.4, 0, -0.17], [-23, 7.2, 1, -0.4], [-11, 7.2, 0, -0.42], [9, 7.2, 1, -0.44], [23, 7.2, 2, 0]];
for (const [x, z, k, t] of cars) await put("cars", x, z, z > -1 ? Math.PI / 2 : -Math.PI / 2, t, { pick: k, y: 0.06 });
await put("bus", -8, -2.4, -Math.PI / 2, 0.42, { y: 0.1, from: [46, 0, 0] }); await put("bus", 17, -2.4, -Math.PI / 2, 0.62, { y: 0.1, from: [46, 0, 0] });
await put("bus_stop", -14, -5.6, 0, 0.3); await put("raised_zebra", 1.6, 2.5, Math.PI / 2, 0.36, { y: 0.05 });
for (const [i, x] of [-27, -20, -13, 8, 15, 22, 28].entries()) await put("rain_tree", x, 14.6 - (i % 2) * 0.8, i * 1.3, 0.48 + i * 0.035, { s: 0.85 + (i % 3) * 0.12 });
for (const x of [-24, -8, 10, 25]) await put("lamp_post", x, -5.0, 0, 0); for (const x of [-16, 3, 18]) await put("lamp_post", x, 9.3, Math.PI, 0.55);
await put("satay_cart", -22, -6.3, 0.2, 0.66); await put("mamak_stall", 9, 14.2, Math.PI, 0.72).catch(() => {}); await put("bench_bin", -4, 13.8, Math.PI, 0.6);
const folk = [[-14.6, -5.4, 0.45], [-13, -5.2, 0.47], [-12.2, -5.9, 0.46], [1.2, 0.2, 0.5], [2.1, 3.4, 0.52], [1.4, 5.6, 0.54], [-21, -5.4, 0.7], [-19.6, -5.8, 0.72], [6, -6, 0], [14, -6.2, 0], [22, -5.8, 0], [-3, 13, 0.66], [12, 12.9, 0.76], [16, 13.6, 0.78], [27, 11.6, 0.8]];
for (const [i, [x, z, t]] of folk.entries()) await put("people", x, z, i * 2.1, t, { pick: i, y: 0.02 });
for (const [x, t] of [[-17, 0.58], [-5, 0.62], [19, 0.6]]) await put("cyclist", x, 11.2, Math.PI / 2, t, { y: 0.16, from: [-30, 0, 0] });
const head = Buffer.from(JSON.stringify({ n: I.length, m: X.length, items: items.map((i) => ({ p: i.p.map((v) => +v.toFixed(2)), t: i.t, from: i.from })) })), len = Buffer.alloc(4); len.writeUInt32LE(head.length); const pad = Buffer.alloc((4 - ((4 + head.length) % 4)) % 4, 32); len.writeUInt32LE(head.length + pad.length);
const i16 = Int16Array.from(P, (v) => Math.round(v * 500)), al = (b) => Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4)]);
const out = Buffer.concat([len, head, pad, al(Buffer.from(i16.buffer)), al(Buffer.from(Int8Array.from(N, (v) => Math.round(v * 127)).buffer)), al(Buffer.from(Uint8Array.from(C, (v, i) => Math.round((i % 4 === 3 ? v : Math.sqrt(Math.max(0, v))) * 255)))), al(Buffer.from(Uint8Array.from(I))), Buffer.from(Uint32Array.from(X).buffer)]);
const gz = gzipSync(out, { level: 9 }); writeFileSync(new URL("../public/lab/street.bin", import.meta.url), gz); console.log({ items: items.length, vertices: I.length, triangles: X.length / 3, KB: gz.length >> 10 });
