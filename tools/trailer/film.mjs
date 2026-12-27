/* Films the site one frame at a time, so the speed of the computer does not matter.
   node tools/trailer/film.mjs <outdir> <url> <shot ids, comma separated> [every nth frame]   Needs playwright and a running preview. */
import { createRequire } from "node:module"; import fs from "node:fs"; import { SHOTS, FPS, W, H } from "./shots.mjs";
const { chromium } = createRequire(import.meta.url)("playwright"); const [, , out, url, ids, nth = "1"] = process.argv, only = ids.split(",");
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), pg = await b.newPage({ viewport: { width: W, height: H } }); pg.on("pageerror", (e) => console.log("PAGEERR", e.message));
await pg.addInitScript(() => { const real = performance.now.bind(performance); window.__clock = null; performance.now = () => window.__clock ?? real(); });
await pg.goto(`${url}/?shot&q=1`); await pg.waitForFunction(() => window.__shot, null, { timeout: 60000 }); await pg.waitForFunction(() => __stage.flock.ready, null, { timeout: 60000 });
await pg.evaluate(async ([W, H]) => { await Promise.all(["400 40px", "600 40px", "800 40px"].map((f) => document.fonts.load(`${f} "Anybody Variable"`))); let s = 9; Math.random = () => ((s = (s * 16807) % 2147483647) / 2147483647); const c = document.createElement("canvas"); c.width = W; c.height = H; window.__film = { c, x: c.getContext("2d") }; document.querySelector("#stage").style.visibility = "hidden"; window.__clock = 1e5; __stage.input.fly = 1; }, [W, H]);
let start = 0, at = 0;
for (const shot of SHOTS) {
  const n = Math.round((at + shot.s) * FPS) - start, base = start; at += shot.s; start += n; if (!only.includes(shot.id) || shot.card) continue; const t0 = Date.now(), log = [];
  for (let i = 0; i < n; i += +nth) {
    const k = i / (n - 1), hold = !!shot.hold && k > shot.hold[0] && k < shot.hold[1], pause = Math.round((shot.pause || 0) * FPS);
    const r = await pg.evaluate(([p, first, dt, set, o]) => {
      const S = __stage, I = S.input, { c, x } = __film, W = c.width, H = c.height; Object.assign(I, { blur: 0, warp: 0, gate: 0, black: 0, rods: null, year: null, hover: null, idle: 0, mx: 0, my: 0, near: 0, zoom: 0, birth: 0, xray: false, xsnap: false }, set);
      if (first) for (let j = 0; j < 26; j++) { window.__clock += 33; S.frame(p, 0.033); if (j < 25) continue; } if (o.call) S.call();
      window.__clock += dt * 1000; const st = S.frame(p, dt), copy = { ...st }; x.globalAlpha = 1; x.fillStyle = "#000"; x.fillRect(0, 0, W, H); x.drawImage(document.querySelector("#stage"), 0, 0, W, H);
      x.fillStyle = "#000"; if (o.black > 0) { x.globalAlpha = Math.min(1, o.black); x.fillRect(0, 0, W, H); x.globalAlpha = 1; } if (o.slit < 1) { const h = (H * (1 - o.slit)) / 2; x.fillRect(0, 0, W, h + 1); x.fillRect(0, H - h - 1, W, h + 1); } if (o.side < 1) { const w = (W * (1 - o.side)) / 2; x.fillRect(0, 0, w + 1, H); x.fillRect(W - w - 1, 0, w + 1, H); }
      return { jpg: c.toDataURL("image/jpeg", 0.93), st: JSON.parse(JSON.stringify(copy, (q, v) => (v && typeof v === "object" && q ? undefined : v))) };
    }, [shot.p(Math.max(0, (i - pause) / (n - 1 - pause))), i === 0, (shot.slow ? 0.75 : 1) / FPS * +nth, { ...shot.set, ...shot.vary?.(k), hold, rods: shot.rods ? shot.rods(k) : null }, {
      call: shot.call && Math.abs(i - Math.round(shot.call * FPS)) < +nth / 2 + 0.01,
      black: Math.max(shot.open === "fade" ? 1 - i / 30 : shot.open === "curtain" ? 0 : shot.open === "dark" ? 1 - (i - 8) / 34 : 1 - (i + 0.5) / 2.5, shot.end === "fade" ? 1 - (n - 1 - i) / 24 : shot.id === "satellite" ? 1 - (n - 1 - i) / 8 : 1 - (n - 1 - i + 0.5) / 2.5), slit: shot.slit ?? 1, side: shot.open === "curtain" ? (i < pause ? 0 : ((q) => (q < 0.5 ? 2 * q * q : 1 - (2 - 2 * q) ** 2 / 2))(Math.min(1, (i - pause) / 42))) : 1 }]);
    fs.writeFileSync(`${out}/${String(base + i).padStart(5, "0")}.jpg`, Buffer.from(r.jpg.slice(23), "base64")); log.push({ f: base + i, id: shot.id, ...r.st, hold, lens: !shot.peek && !!shot.vary?.(k).xray, birth: shot.vary?.(k).birth || 0 });
  }
  fs.writeFileSync(`${out}/${shot.id}.json`, JSON.stringify(log)); console.log(shot.id, n, "frames", ((Date.now() - t0) / 1000).toFixed(1), "s");
}
await b.close();
