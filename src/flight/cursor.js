import "./bill.css";

/* Halcyon Flight-Vane Cursor — unique to halcyon:
   - Zero-lag pinpoint dot + twin dynamic SVG wing-vanes
   - Glide (idle): calm horizontal wings (— · —); fast sweeps bank into the flight vector
     and tuck backward like a diving kingfisher, shedding faint twin wingtip vortices
   - Buttons/links: vanes morph smoothly into [  ] side calipers flanking the element (echoing [ Enter ])
   - Sliders: opposing coral ‹ · › scrub chevrons
   - 3D hot targets (gongs, models, kingfisher): coral dive-arcs + quiet water ring
   - Story text: vanes merge into a crisp line-height I-beam
   - Click: crisp dive-tuck + twin concentric water-surface ripples
   - Sleeps completely when idle; mouse-only & respects prefers-reduced-motion. */

const HOT = "a[href], button:not(:disabled), [role=button], [role=tab], input[type=range], label.dial";
const TEXT = "p, li, figcaption, blockquote, time";
const LIGHT_BTN = ".bracket, .go, .is-holding #hold";
const DARK_BTN = ".fly, #replay, .is-light .band button[aria-pressed='true']";

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function createCursor({ hot, reduced }) {
  const mqFine = matchMedia("(hover: hover) and (pointer: fine)");
  const mqRed = matchMedia("(prefers-reduced-motion: reduce)");
  if (!mqFine.matches || reduced || mqRed.matches) return { update() {} };

  const root = document.documentElement;
  const body = document.body;

  const cv = document.createElement("canvas");
  cv.className = "hv-wake";
  cv.setAttribute("aria-hidden", "true");
  const cx = cv.getContext("2d");

  const cu = document.createElement("div");
  cu.id = "bill";
  cu.className = "hv m-idle";
  cu.setAttribute("aria-hidden", "true");
  cu.innerHTML =
    `<svg class="hv-svg" width="1" height="1" viewBox="0 0 1 1" overflow="visible">` +
    `<g class="hv-rig"><path class="hv-v hv-l"/><path class="hv-v hv-r"/></g></svg>` +
    `<span class="hv-halo"></span><i class="hv-dot"></i>`;
  body.append(cv, cu);

  const svg = cu.querySelector(".hv-svg");
  const rig = cu.querySelector(".hv-rig");
  const pL = cu.querySelector(".hv-l");
  const pR = cu.querySelector(".hv-r");
  const halo = cu.querySelector(".hv-halo");
  const dot = cu.querySelector(".hv-dot");

  let W = 0, H = 0, prevBox = null;
  let tx = -200, ty = -200, rx = -200, ry = -200, ltx = -200, lty = -200;
  let vx = 0, vy = 0, spd = 0, ang = 0, tuck = 0;
  let spread = 9, wingLen = 8, wingH = 0, chev = 0, arc = 0, pr = 1, prT = 1;
  let shown = false, raf = 0, lastT = 0, lastMove = 0;
  let mode = "idle", isHot = false, isLight = false, dotInv = false;
  let rect = null, rectAt = 0, dirty = false, beamH = 22;

  // Twin wingtip vortex trails (left & right wingtip world coords + intensity)
  const wakeL = [], wakeR = [];
  const WN = 8;

  const resize = () => {
    W = innerWidth; H = innerHeight;
    cv.width = W; cv.height = H;
    prevBox = null;
  };
  resize();

  const syncClass = () => {
    cu.className = `hv m-${mode}${shown ? " on" : ""}${isHot ? " is-hot" : ""}${prT < 1 ? " pr" : ""}${isLight ? " is-on-light" : ""}${dotInv ? " dot-inv" : ""}`;
  };

  const setMode = (m) => {
    if (m === mode) {
      syncClass();
      if (m === "link" || m === "slide" || m === "text") kick();
      return;
    }
    mode = m;
    syncClass();
    kick();
  };

  const classify = (t) => {
    rect = null;
    if (!t || t === root || t === body) {
      isLight = false; dotInv = false;
      setMode("idle");
      return;
    }

    isLight = !!t.closest?.(".now");
    const lightSurface = (body.classList.contains("is-light") && !body.classList.contains("is-menu")) || isLight;
    dotInv = (!lightSurface && !!t.closest?.(LIGHT_BTN)) || (lightSurface && !!t.closest?.(DARK_BTN));

    const slider = t.closest?.("input[type=range]");
    if (slider) {
      const r = slider.getBoundingClientRect();
      rect = { x: r.left, y: r.top, w: r.width, h: r.height, el: slider };
      rectAt = performance.now();
      setMode("slide");
      return;
    }

    const hit = t.closest?.(HOT);
    if (hit) {
      const r = hit.getBoundingClientRect();
      if (r.width < W * 0.65 && r.height < H * 0.45 && r.width > 4 && r.height > 4) {
        rect = { x: r.left, y: r.top, w: r.width, h: r.height, el: hit };
        rectAt = performance.now();
        setMode("link");
        return;
      }
    }

    const txt = t.closest?.(TEXT);
    if (txt && !txt.closest?.("#end, .cap, #intro")) {
      const s = getComputedStyle(txt);
      const fs = parseFloat(s.fontSize) || 18;
      if (fs <= 40 && s.userSelect !== "none") {
        const lh = parseFloat(s.lineHeight);
        beamH = clamp(Number.isNaN(lh) ? fs * 1.35 : lh, 16, 40);
        setMode("text");
        return;
      }
    }

    setMode("idle");
  };

  const drawWake = (lx, ly, rrx, rry, strength) => {
    if (!cx) return;
    if (prevBox) { cx.clearRect(prevBox[0], prevBox[1], prevBox[2], prevBox[3]); prevBox = null; }

    if (strength > 0.06 && mode === "idle" && !isHot) {
      wakeL.push(lx, ly, strength);
      wakeR.push(rrx, rry, strength);
      if (wakeL.length > WN * 3) { wakeL.splice(0, 3); wakeR.splice(0, 3); }
    } else if (wakeL.length) {
      wakeL.splice(0, 3);
      wakeR.splice(0, 3);
    }

    const n = wakeL.length / 3;
    if (n < 2) return;

    const light = (body.classList.contains("is-light") && !body.classList.contains("is-menu")) || isLight;
    cx.lineCap = "round";
    cx.strokeStyle = light ? "#04222b" : "#9fe3ff";
    let minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9;

    for (const arr of [wakeL, wakeR]) {
      for (let i = 1; i < n; i++) {
        const x0 = arr[(i - 1) * 3], y0 = arr[(i - 1) * 3 + 1];
        const x1 = arr[i * 3], y1 = arr[i * 3 + 1], st = arr[i * 3 + 2];
        const f = i / n;
        cx.globalAlpha = (light ? 0.2 : 0.28) * f * f * st;
        cx.lineWidth = 0.45 + 0.75 * f;
        cx.beginPath();
        cx.moveTo(x0, y0);
        cx.lineTo(x1, y1);
        cx.stroke();
        if (x0 < minx) minx = x0; if (x0 > maxx) maxx = x0;
        if (y0 < miny) miny = y0; if (y0 > maxy) maxy = y0;
        if (x1 < minx) minx = x1; if (x1 > maxx) maxx = x1;
        if (y1 < miny) miny = y1; if (y1 > maxy) maxy = y1;
      }
    }
    cx.globalAlpha = 1;
    if (minx < maxx || miny < maxy) {
      prevBox = [Math.floor(minx - 4), Math.floor(miny - 4), Math.ceil(maxx - minx + 8), Math.ceil(maxy - miny + 8)];
    }
  };

  const frame = (now) => {
    raf = 0;
    const dt = Math.min(2.5, (now - (lastT || now - 16)) / 16.67);
    lastT = now;
    const kPos = 1 - Math.pow(1 - 0.24, dt);
    const kShape = 1 - Math.pow(1 - 0.26, dt);
    const kVel = 1 - Math.pow(1 - 0.28, dt);

    const instVx = (tx - ltx) / Math.max(dt, 0.35);
    const instVy = (ty - lty) / Math.max(dt, 0.35);
    ltx = tx; lty = ty;
    vx = lerp(vx, instVx, kVel);
    vy = lerp(vy, instVy, kVel);
    spd = Math.hypot(vx, vy);

    const moving = now - lastMove < 900;

    // Target geometry by mode
    let gx = tx, gy = ty;
    let tgSpread = 9, tgLen = 8, tgH = 0, tgChev = 0, tgArc = 0, tgTuck = 0, tgAng = 0;

    if (mode === "link" && rect) {
      if (dirty && now - rectAt > 80) {
        const r = rect.el.getBoundingClientRect();
        rect.x = r.left; rect.y = r.top; rect.w = r.width; rect.h = r.height;
        rectAt = now; dirty = false;
      }
      const cx0 = rect.x + rect.w / 2, cy0 = rect.y + rect.h / 2;
      gx = cx0 + (tx - cx0) * 0.14;
      gy = cy0 + (ty - cy0) * 0.14;
      // Side [ ] calipers hugging the left & right edges of the hovered element
      tgSpread = rect.w / 2 + 7;
      tgLen = 5.5;
      tgH = clamp(rect.h * 0.52, 9, 24);
      tgAng = 0;
    } else if (mode === "slide") {
      tgSpread = prT < 1 ? 15 : 12;
      tgLen = 5;
      tgH = 5.5;
      tgChev = 1;
      tgAng = 0;
    } else if (isHot) {
      tgSpread = 12;
      tgLen = 4.5;
      tgH = 8.5;
      tgArc = 1;
      tgAng = 0;
    } else if (mode === "text") {
      tgSpread = 0;
      tgLen = 0;
      tgH = beamH * 0.5;
      tgAng = 0;
    } else {
      // Free flight: aerodynamic wings tuck backward on fast dives, glide calmly level when slow
      const fast = clamp((spd - 3) / 26, 0, 1);
      tgTuck = fast;
      tgSpread = 8.5 - fast * 2.5;
      tgLen = 8.5 + fast * 3.5;
      tgH = 1.4 + fast * 4.5;
      if (spd > 3.2) {
        // Point nose into travel direction (heading perpendicular to horizontal wings = heading + pi/2)
        tgAng = Math.atan2(vy, vx) + Math.PI / 2;
      } else {
        tgAng = 0;
      }
    }

    rx += (gx - rx) * kPos;
    ry += (gy - ry) * kPos;
    spread += (tgSpread - spread) * kShape;
    wingLen += (tgLen - wingLen) * kShape;
    wingH += (tgH - wingH) * kShape;
    chev += (tgChev - chev) * kShape;
    arc += (tgArc - arc) * kShape;
    tuck += (tgTuck - tuck) * (1 - Math.pow(1 - 0.18, dt));
    pr += (prT - pr) * (1 - Math.pow(1 - 0.32, dt));

    const dAng = wrapAngle(tgAng - ang);
    const rotRate = mode === "idle" && !isHot ? (spd > 3.2 ? 0.22 : 0.08) : 0.28;
    ang = wrapAngle(ang + dAng * (1 - Math.pow(1 - rotRate, dt)));

    const sp = spread * pr;
    const wl = wingLen * pr;
    const wh = wingH * pr;

    // Build crisp SVG paths for left & right vanes
    let dL = "", dR = "";
    if (mode === "text" && sp < 1.5) {
      dL = `M0 ${(-wh).toFixed(2)} L0 ${wh.toFixed(2)}`;
      dR = "";
    } else if (chev > 0.5) {
      // Opposing scrub chevrons ‹  ·  ›
      const xIn = sp, xOut = sp + wl;
      dL = `M${(-xIn).toFixed(2)} ${(-wh).toFixed(2)} L${(-xOut).toFixed(2)} 0 L${(-xIn).toFixed(2)} ${wh.toFixed(2)}`;
      dR = `M${xIn.toFixed(2)} ${(-wh).toFixed(2)} L${xOut.toFixed(2)} 0 L${xIn.toFixed(2)} ${wh.toFixed(2)}`;
    } else if (arc > 0.5) {
      // Coral dive-arcs ( · ) for 3D gongs / models / kingfisher
      const xIn = sp * 0.72, xCtrl = sp + wl * 0.9;
      dL = `M${(-xIn).toFixed(2)} ${(-wh).toFixed(2)} Q${(-xCtrl).toFixed(2)} 0 ${(-xIn).toFixed(2)} ${wh.toFixed(2)}`;
      dR = `M${xIn.toFixed(2)} ${(-wh).toFixed(2)} Q${xCtrl.toFixed(2)} 0 ${xIn.toFixed(2)} ${wh.toFixed(2)}`;
    } else if (mode === "link" || wh > 6.5) {
      // Signature Halcyon [   ] side calipers hugging hovered button/link
      const xEdge = sp, xTick = sp - wl;
      dL = `M${(-xTick).toFixed(2)} ${(-wh).toFixed(2)} L${(-xEdge).toFixed(2)} ${(-wh).toFixed(2)} L${(-xEdge).toFixed(2)} ${wh.toFixed(2)} L${(-xTick).toFixed(2)} ${wh.toFixed(2)}`;
      dR = `M${xTick.toFixed(2)} ${(-wh).toFixed(2)} L${xEdge.toFixed(2)} ${(-wh).toFixed(2)} L${xEdge.toFixed(2)} ${wh.toFixed(2)} L${xTick.toFixed(2)} ${wh.toFixed(2)}`;
    } else {
      // Free flight swept kingfisher wing-vanes: level glide at rest -> sharp swept dart at speed
      const x0 = sp, x1 = sp + wl;
      const y0 = -tuck * 2.8;
      const y1 = wh + tuck * 3.8;
      const mx = (x0 + x1) * 0.52, my = y0 - 0.7 * (1 - tuck);
      dL = `M${(-x0).toFixed(2)} ${y0.toFixed(2)} Q${(-mx).toFixed(2)} ${my.toFixed(2)} ${(-x1).toFixed(2)} ${y1.toFixed(2)}`;
      dR = `M${x0.toFixed(2)} ${y0.toFixed(2)} Q${mx.toFixed(2)} ${my.toFixed(2)} ${x1.toFixed(2)} ${y1.toFixed(2)}`;
    }

    pL.setAttribute("d", dL);
    pR.setAttribute("d", dR);
    svg.style.transform = `translate3d(${rx.toFixed(2)}px,${ry.toFixed(2)}px,0)`;
    rig.setAttribute("transform", `rotate(${(ang * 57.2958).toFixed(2)})`);
    dot.style.transform = `translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0)`;
    if (isHot) halo.style.transform = `translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0)`;

    // Compute world coordinates of the two outer wingtips for the fast-sweep vortex wake
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const tipX = sp + wl, tipY = wh + tuck * 3.8;
    const wLx = rx + (-tipX * ca - tipY * sa), wLy = ry + (-tipX * sa + tipY * ca);
    const wRx = rx + (tipX * ca - tipY * sa), wRy = ry + (tipX * sa + tipY * ca);
    drawWake(wLx, wLy, wRx, wRy, clamp((spd - 5.5) / 18, 0, 1));

    const busy =
      Math.abs(gx - rx) + Math.abs(gy - ry) +
      Math.abs(tgSpread - spread) + Math.abs(tgLen - wingLen) +
      Math.abs(tgH - wingH) + Math.abs(tgTuck - tuck) * 10 +
      Math.abs(prT - pr) * 20 + Math.abs(dAng) * 20 + spd > 0.08 ||
      moving || wakeL.length > 0;
    if (busy) raf = requestAnimationFrame(frame);
  };

  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };

  const spawnRipple = (x, y, cls) => {
    const rp = document.createElement("i");
    rp.className = cls;
    rp.style.left = `${x}px`;
    rp.style.top = `${y}px`;
    body.append(rp);
    rp.addEventListener("animationend", () => rp.remove());
  };

  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") {
      if (shown) { shown = false; root.classList.remove("has-bill"); cu.classList.remove("on"); }
      return;
    }
    tx = e.clientX; ty = e.clientY; lastMove = performance.now();
    if (!shown) {
      shown = true; rx = ltx = tx; ry = lty = ty;
      root.classList.add("has-bill");
      cu.classList.add("on");
    }
    kick();
  }, { passive: true });

  document.addEventListener("pointerover", (e) => {
    if (e.pointerType && e.pointerType !== "mouse") return;
    classify(e.target);
  }, { passive: true });

  document.addEventListener("pointerleave", () => {
    shown = false;
    root.classList.remove("has-bill");
    cu.classList.remove("on");
  });

  addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse") return;
    prT = 0.78;
    syncClass();
    if (document.querySelectorAll(".hv-rp").length < 4) {
      const base = `hv-rp${isHot ? " is-hot" : ""}${isLight ? " is-on-light" : ""}`;
      spawnRipple(e.clientX, e.clientY, base);
      spawnRipple(e.clientX, e.clientY, `${base} hv-rp--2`);
    }
    kick();
  }, { passive: true });

  for (const k of ["pointerup", "pointercancel", "blur"]) {
    addEventListener(k, () => {
      prT = 1;
      if (k === "blur") { shown = false; root.classList.remove("has-bill"); }
      syncClass();
      kick();
    });
  }

  addEventListener("scroll", () => { if (mode === "link" || mode === "slide") { dirty = true; kick(); } }, { passive: true });
  let rzT = 0;
  addEventListener("resize", () => { clearTimeout(rzT); rzT = setTimeout(resize, 120); });

  return {
    update() {
      if (!shown) return;
      const nextHot = !!hot();
      if (nextHot !== isHot) {
        isHot = nextHot;
        syncClass();
        kick();
      }
    },
  };
}



