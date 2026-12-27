/* The share picture: the name stands behind the bird. Two renders, with her and without, and the difference is her outline.
   node tools/trailer/thumb.mjs <url> <out.png> <p> <width> <height> <text size, fraction of width> <text baseline, fraction of height> [text colour] [x fraction] */
import { createRequire } from "node:module"; import fs from "node:fs"; const { chromium } = createRequire(import.meta.url)("playwright");
const [, , url, out, p, w, h, size, base, ink = "#fff8ea", cx = "0.5"] = process.argv, W = +w, H = +h;
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), pg = await b.newPage({ viewport: { width: W, height: H } }); pg.on("pageerror", (e) => console.log("ERR", e.message));
await pg.addInitScript(() => { window.__clock = null; const r = performance.now.bind(performance); performance.now = () => window.__clock ?? r(); let s = 9; Math.random = () => ((s = (s * 16807) % 2147483647) / 2147483647); });
await pg.goto(`${url}/?shot&q=1`); await pg.waitForFunction(() => window.__shot && __stage.flock.ready, null, { timeout: 180000 });
const d = await pg.evaluate(async ([p, W, H, size, base, ink, cx]) => {
  await document.fonts.load('700 80px "Anybody Variable"'); const S = __stage, el = document.querySelector("#stage"); window.__clock = 1e5; S.input.fly = 1; S.flock.group?.removeFromParent(); for (let i = 0; i < 24; i++) { window.__clock += 33; S.frame(p, 0.033); }
  const grab = (dt) => { S.frame(p, dt); const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d"); x.drawImage(el, 0, 0, W, H); return [c, x]; };
  const [A] = grab(0), B = S.parts.bird.group; B.traverse((o) => { if (o.isMesh) { o.layers.disable(0); } }); const [N] = grab(0);
  const read = (c) => c.getContext("2d").getImageData(0, 0, W, H), a = read(A), n = read(N), m = new ImageData(W, H); for (let i = 0; i < a.data.length; i += 4) { const q = Math.abs(a.data[i] - n.data[i]) + Math.abs(a.data[i + 1] - n.data[i + 1]) + Math.abs(a.data[i + 2] - n.data[i + 2]); m.data[i] = a.data[i]; m.data[i + 1] = a.data[i + 1]; m.data[i + 2] = a.data[i + 2]; m.data[i + 3] = Math.min(255, Math.max(0, (q - 10) * 9)); }
  const o = document.createElement("canvas"); o.width = W; o.height = H; const x = o.getContext("2d"); x.drawImage(N, 0, 0); x.font = `700 ${size * W}px "Anybody Variable"`; x.fontStretch = "extra-expanded"; x.letterSpacing = "-0.02em"; x.textAlign = "center"; x.fillStyle = ink; x.fillText("halcyon", W * cx, H * base);
  const mc = document.createElement("canvas"); mc.width = W; mc.height = H; mc.getContext("2d").putImageData(m, 0, 0); x.drawImage(mc, 0, 0); return o.toDataURL("image/png");
}, [+p, W, H, +size, +base, ink, +cx]);
fs.writeFileSync(out, Buffer.from(d.slice(22), "base64")); await b.close();
