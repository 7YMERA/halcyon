/* The trailer's sound effects: the site's own sound engine, played over the filmed frames with its music switched off.
   node tools/trailer/effects.mjs <film dir> <vite dev url> <out.raw>   Writes 16-bit stereo, 44100. */
import { createRequire } from "node:module"; import fs from "node:fs"; import { SHOTS, FPS } from "./shots.mjs";
const { chromium } = createRequire(import.meta.url)("playwright"); const [, , dir, url, out] = process.argv;
const log = SHOTS.flatMap((s) => (fs.existsSync(`${dir}/${s.id}.json`) ? JSON.parse(fs.readFileSync(`${dir}/${s.id}.json`)) : [])).sort((a, b) => a.f - b.f);
const b = await chromium.launch(), pg = await b.newPage(); pg.on("pageerror", (e) => console.log("ERR", e.message)); await pg.goto(`${url}/src/brand.js`);
const r = await pg.evaluate(async ([log, FPS]) => {
  const { createSound } = await import("/src/flight/sound.js"), D = Math.ceil(log.at(-1).f / FPS + 0.1), C = new OfflineAudioContext(2, D * 44100, 44100), snd = createSound("/"); await snd.start(C); for (const l of ["pad", "bass", "keys", "lead", "drums"]) snd.layer(l, false);
  let id = "", held = false, lens = false, made = false, peek = 0; const step = (s) => { const t = s.f / FPS; if (s.id !== id) { if (s.id.startsWith("peek")) snd.shutter(peek++); else if (s.id === "birth") { snd.shutter(8); snd.enter(); } else if (id && s.id !== "title") snd.shutter(peek++ % 4); id = s.id; } if (s.f === 36) snd.release(); if (s.birth > 0.66 && !made) { made = true; snd.form(); } if (s.lens !== lens) { lens = s.lens; if (lens) snd.xray(true); } const n0 = log.find((x) => x.id === "nest"); if (n0 && s.f === n0.f + 37) snd.call(); if (!!s.hold !== held) { held = !!s.hold; snd.hold(held); } if (s.id !== "title") snd.follow(s, t); };
  for (const s of log) if (s.f) C.suspend(s.f / FPS).then(() => { step(s); C.resume(); }); step(log[0]); const a = await C.startRendering(), L = a.getChannelData(0), R = a.getChannelData(1), o = new Int16Array(L.length * 2); let pk = 0; for (let i = 0; i < L.length; i++) { pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])); o[i * 2] = Math.max(-1, Math.min(1, L[i])) * 32767; o[i * 2 + 1] = Math.max(-1, Math.min(1, R[i])) * 32767; }
  let s = ""; const u = new Uint8Array(o.buffer); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return { pk, d: btoa(s) };
}, [log, FPS]);
console.log("frames", log.length, "peak", r.pk.toFixed(2)); fs.writeFileSync(out, Buffer.from(r.d, "base64")); await b.close();
