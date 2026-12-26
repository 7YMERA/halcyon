import "@fontsource-variable/anybody/standard.css";
import "./style.css";
import { createCursor } from "../flight/cursor.js";

// the name starts thin and stretches as the versions go by, like the loader on the main page
const name = document.querySelector("#name"), reduced = matchMedia("(prefers-reduced-motion: reduce)").matches, now = document.querySelector("#now");
const bill = createCursor({ reduced, hot: () => false }); let last = performance.now(), was = -1;
(function frame(t) { requestAnimationFrame(frame); const dt = Math.min(0.1, (t - last) / 1000 || 0.016); last = t; bill.update(dt); const k = Math.min(1, Math.max(0, scrollY / Math.max(1, now.offsetTop - innerHeight * 0.8))); if (Math.abs(k - was) > 0.0005) { was = k; name.style.fontVariationSettings = `"wdth" ${(50 + k * 100).toFixed(1)}, "wght" ${(160 + k * 560).toFixed(0)}`; } })(last);
