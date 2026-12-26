import "./bill.css";

/* The pointer is a kingfisher's bill. The tip is the hot spot; it opens over anything you can press and snaps shut on the click.
   It moves with the real pointer, never behind it. Mouse only: touch screens and keyboards never see it. */
export function createCursor({ hot, reduced }) {
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return { update() {} };
  const el = document.createElement("div"); el.id = "bill"; el.setAttribute("aria-hidden", "true");
  el.innerHTML = `<svg viewBox="0 0 64 64" width="58" height="58"><g class="bill__turn">
    <path d="M30 24C40 21 52 26 57 37C60 45 57 53 50 57C46 50 40 44 33 40C29 37 25 32 24 27Z" fill="#6b2413"/><path d="M36 41C42 45 47 50 50 57C44 58 38 54 35 49C33 46 33 43 33 40Z" fill="#fbf6ea"/>
    <path d="M52 29C58 35 60 46 55 54C62 50 64 38 59 32C57 29 54 28 52 29Z" fill="#1c8fd0"/><circle cx="42" cy="33.5" r="3.3" fill="#120805"/><circle cx="41.1" cy="32.5" r="1" fill="#fff"/>
    <g class="bill__top"><path d="M1.5 1.5L37 25C35 29 32 31 29 32Z" fill="#ff4a24"/><path d="M1.5 1.5L37 25L34.5 28Z" fill="#ff8658"/></g><g class="bill__low"><path d="M1.5 1.5L29 31C29 35 30 38 32 40.5L24 32Z" fill="#c92a10"/></g></g></svg><i></i>`;
  document.body.append(el); let x = -99, y = -99, lx = x, ly = y, tilt = 0, shown = false; const root = document.documentElement;
  const place = () => { el.style.transform = `translate3d(${x}px, ${y}px, 0)`; };
  addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") { if (shown) { shown = false; root.classList.remove("has-bill"); } return; } x = e.clientX; y = e.clientY; if (!shown) { shown = true; lx = x; ly = y; root.classList.add("has-bill"); } place(); el.classList.toggle("is-slide", !!e.target.closest?.("input[type=range]")); el.classList.toggle("is-open", !!e.target.closest?.("a,button:not(:disabled),input,label")); }, { passive: true });
  document.addEventListener("pointerleave", () => { shown = false; root.classList.remove("has-bill"); });
  addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") return; el.classList.add("is-down"); el.classList.remove("is-peck"); void el.offsetWidth; el.classList.add("is-peck"); }); for (const k of ["pointerup", "pointercancel", "blur"]) addEventListener(k, () => el.classList.remove("is-down"));
  const turn = el.querySelector(".bill__turn");
  return { update(dt) { if (!shown) return; const v = (x - lx) / Math.max(dt, 0.008); lx = x; ly = y; const to = reduced ? 0 : Math.max(-16, Math.min(16, v * 0.011)); tilt += (to - tilt) * Math.min(1, dt * 9); turn.style.transform = `rotate(${tilt.toFixed(2)}deg)`; el.classList.toggle("is-hot", hot()); } };
}
