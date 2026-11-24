import { useEffect, useRef } from "react";
import { bridge } from "./bridge";

/*
 * Orbital Reticle Cursor (ported & evolved from 7ymera.github.io/assets/cursor.js):
 *   • Idle:    crisp cyan dot + 4 rotating corner brackets that trail elastically
 *   • Button:  brackets magnetically snap and wrap around the hovered link/button box
 *   • Stage:   switches to a sleek crosshair with live telemetry; absorbs city hover probe
 *              and satellite DataScan X-ray readout directly into the reticle (no colliding #probe!)
 *   • Press:   brackets squeeze + expanding cyan ripple ring
 *   • Trail:   subtle tapering comet trail on a lightweight dirty-rect 2D canvas
 *   • Reactive to prefers-reduced-motion changes mid-session; disabled on touch devices.
 */

const HOT = "a[href], button, [role=button], [role=tab], input[type=range]";

export default function Cursor() {
  const rootRef = useRef(null);
  const dotRef = useRef(null);
  const c0Ref = useRef(null);
  const c1Ref = useRef(null);
  const c2Ref = useRef(null);
  const c3Ref = useRef(null);
  const xhRef = useRef(null);
  const labRef = useRef(null);
  const teleRef = useRef(null);
  const teleSubRef = useRef(null);
  const trailRef = useRef(null);

  useEffect(() => {
    const mqFine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const mqRed  = window.matchMedia("(prefers-reduced-motion: reduce)");

    const cu = rootRef.current;
    const dot = dotRef.current;
    const cs = [c0Ref.current, c1Ref.current, c2Ref.current, c3Ref.current];
    const xh = xhRef.current;
    const lab = labRef.current;
    const tele = teleRef.current;
    const teleSub = teleSubRef.current;
    const cv = trailRef.current;
    const cx = cv?.getContext("2d");
    if (!cu || !dot || !cv || !cx) return;

    let active = false, shown = false, raf = 0, lastT = 0, lastMove = 0;
    let tx = -200, ty = -200, rx = -200, ry = -200;
    let hw = 16, hh = 16, tgHW = 16, tgHH = 16, ang = 0, tgAng = 0, pr = 1, prT = 1;
    let mode = "idle", rect = null, probeTitle = "", probeSub = "", probeGold = false;
    let W = 0, H = 0, prevBox = null;
    const trail = [];
    const TN = 9;

    const resize = () => {
      W = window.innerWidth; H = window.innerHeight;
      cv.width = W; cv.height = H; prevBox = null;
    };

    const setMode = (m) => {
      if (m === mode) return;
      mode = m;
      cu.className = `cu m-${mode}${shown ? " on" : ""}${probeTitle ? " has-probe" : ""}${probeGold ? " is-gold" : ""}`;
      kick();
    };

    const syncProbeClass = () => {
      cu.classList.toggle("has-probe", !!probeTitle);
      cu.classList.toggle("is-gold", !!probeGold);
    };

    bridge.actions.setCursorProbe = (title, sub, gold = false) => {
      if (title === probeTitle && sub === probeSub && gold === probeGold) return;
      probeTitle = title || "";
      probeSub = sub || "";
      probeGold = !!gold;
      if (tele) tele.textContent = probeTitle;
      if (teleSub) teleSub.textContent = probeSub;
      syncProbeClass();
      kick();
    };

    const classify = (t) => {
      rect = null;
      if (!t || t === document.documentElement || t === document.body) { setMode("idle"); return; }
      const labeled = t.closest?.("[data-cursor]");
      const hot = t.closest?.(HOT);
      if (hot) {
        const r = hot.getBoundingClientRect();
        if (r.width < W * 0.6 && r.height < H * 0.45 && r.width > 4 && r.height > 4) {
          rect = { x: r.left, y: r.top, w: r.width, h: r.height, el: hot };
          if (lab) lab.textContent = labeled?.dataset.cursor || "";
          setMode("link");
          return;
        }
      }
      if (labeled) {
        if (lab) lab.textContent = labeled.dataset.cursor || "";
        setMode("lab");
        return;
      }
      if (t.id === "stage" || t.tagName === "CANVAS" || t.closest?.(".chapter")) {
        setMode("xh");
        return;
      }
      setMode("idle");
    };

    const drawTrail = () => {
      if (prevBox) { cx.clearRect(prevBox[0], prevBox[1], prevBox[2], prevBox[3]); prevBox = null; }
      trail.push(tx, ty);
      if (trail.length > TN * 2) trail.splice(0, 2);
      const n = trail.length / 2;
      let moved = false;
      for (let i = 1; i < n; i++) {
        if (Math.abs(trail[i * 2] - trail[i * 2 - 2]) + Math.abs(trail[i * 2 + 1] - trail[i * 2 - 1]) > 0.6) { moved = true; break; }
      }
      if (!moved) { if (n > 1) trail.length = 0; return; }
      let minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9;
      cx.lineCap = "round";
      cx.strokeStyle = probeGold ? "#ffc933" : "#59f0ff";
      for (let i = 1; i < n; i++) {
        const x0 = trail[i * 2 - 2], y0 = trail[i * 2 - 1];
        const x1 = trail[i * 2], y1 = trail[i * 2 + 1];
        const f = i / n;
        cx.globalAlpha = 0.42 * f * f;
        cx.lineWidth = 0.6 + 2.4 * f;
        cx.beginPath(); cx.moveTo(x0, y0); cx.lineTo(x1, y1); cx.stroke();
        if (x1 < minx) minx = x1; if (x1 > maxx) maxx = x1;
        if (y1 < miny) miny = y1; if (y1 > maxy) maxy = y1;
        if (x0 < minx) minx = x0; if (x0 > maxx) maxx = x0;
        if (y0 < miny) miny = y0; if (y0 > maxy) maxy = y0;
      }
      cx.globalAlpha = 1;
      prevBox = [Math.floor(minx - 6), Math.floor(miny - 6), Math.ceil(maxx - minx + 12), Math.ceil(maxy - miny + 12)];
    };

    const frame = (now) => {
      raf = 0;
      if (!active) return;
      const dt = Math.min(2.5, (now - (lastT || now - 16)) / 16.67);
      lastT = now;
      const k1 = 1 - Math.pow(1 - 0.24, dt);
      const k2 = 1 - Math.pow(1 - 0.18, dt);
      const moving = now - lastMove < 1200;

      let gx = tx, gy = ty;
      if (mode === "link" && rect) {
        const r = rect.el.getBoundingClientRect();
        const cx0 = r.left + r.width / 2, cy0 = r.top + r.height / 2;
        gx = cx0 + (tx - cx0) * 0.16;
        gy = cy0 + (ty - cy0) * 0.16;
        tgHW = r.width / 2 + 7;
        tgHH = r.height / 2 + 7;
        tgAng = Math.round(ang / 6.2832) * 6.2832;
      } else if (probeTitle) {
        tgHW = tgHH = 26;
        tgAng = Math.round((ang - 0.7854) / 1.5708) * 1.5708 + 0.7854;
      } else if (mode === "xh") {
        tgHW = tgHH = 20;
        tgAng = Math.round((ang - 0.7854) / 1.5708) * 1.5708 + 0.7854;
      } else if (mode === "lab") {
        tgHW = tgHH = 30;
        tgAng = Math.round(ang / 6.2832) * 6.2832;
      } else {
        tgHW = tgHH = 15 + (moving ? Math.sin(now / 260) * 1.1 : 0);
        if (moving) { ang += 0.014 * dt; tgAng = ang; }
      }

      rx += (gx - rx) * k2;
      ry += (gy - ry) * k2;
      hw += (tgHW - hw) * k1;
      hh += (tgHH - hh) * k1;
      pr += (prT - pr) * (1 - Math.pow(1 - 0.3, dt));
      if (mode !== "idle" || probeTitle) ang += (tgAng - ang) * k1;

      const ca = Math.cos(ang), sa = Math.sin(ang);
      const shw = hw * pr, shh = hh * pr;
      const deg = (ang * 57.2958).toFixed(2);
      const sx = [-1, 1, 1, -1], sy = [-1, -1, 1, 1];
      for (let i = 0; i < 4; i++) {
        const ox = sx[i] * shw, oy = sy[i] * shh;
        cs[i].style.transform = `translate3d(${(rx + ox * ca - oy * sa).toFixed(1)}px,${(ry + ox * sa + oy * ca).toFixed(1)}px,0) rotate(${deg}deg)`;
      }
      dot.style.transform = `translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0)`;
      if (xh) xh.style.transform = `translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0)`;
      if (lab) lab.style.transform = `translate3d(${rx.toFixed(1)}px,${(ry - shh - 14).toFixed(1)}px,0)`;
      if (tele?.parentElement) {
        const flipX = tx > W - 210 ? -185 : 28;
        tele.parentElement.style.transform = `translate3d(${(tx + flipX).toFixed(1)}px,${(ty + 18).toFixed(1)}px,0)`;
      }

      drawTrail();

      const busy = Math.abs(gx - rx) + Math.abs(gy - ry) + Math.abs(tgHW - hw) + Math.abs(tgHH - hh) + Math.abs(prT - pr) * 20 > 0.08 || moving || trail.length > 0;
      if (busy) raf = requestAnimationFrame(frame);
    };

    const kick = () => { if (!raf && active) raf = requestAnimationFrame(frame); };

    const onMove = (e) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      tx = e.clientX; ty = e.clientY; lastMove = performance.now();
      if (!shown) { shown = true; rx = tx; ry = ty; cu.classList.add("on"); }
      kick();
    };
    const onOver = (e) => { if (e.pointerType && e.pointerType !== "mouse") return; classify(e.target); };
    const onDown = (e) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      prT = 0.74;
      const rip = document.createElement("i");
      rip.className = `cu-rp${probeGold ? " is-gold" : ""}`;
      rip.style.left = `${e.clientX}px`;
      rip.style.top  = `${e.clientY}px`;
      document.body.appendChild(rip);
      rip.addEventListener("animationend", () => rip.remove());
      kick();
    };
    const onUp = () => { prT = 1; kick(); };
    const onLeave = () => { shown = false; cu.classList.remove("on"); };

    const enable = () => {
      if (active) return;
      active = true;
      document.body.classList.add("has-cursor");
      resize();
      window.addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("pointerover", onOver, { passive: true });
      window.addEventListener("pointerdown", onDown, { passive: true });
      window.addEventListener("pointerup", onUp, { passive: true });
      document.addEventListener("pointerleave", onLeave);
      window.addEventListener("resize", resize);
    };

    const disable = () => {
      if (!active) return;
      active = false; shown = false;
      document.body.classList.remove("has-cursor");
      cu.classList.remove("on");
      cancelAnimationFrame(raf); raf = 0;
      cx.clearRect(0, 0, W, H);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerover", onOver);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", resize);
    };

    const sync = () => {
      if (mqFine.matches && !mqRed.matches) enable();
      else disable();
    };
    sync();
    mqFine.addEventListener?.("change", sync);
    mqRed.addEventListener?.("change", sync);

    return () => {
      disable();
      bridge.actions.setCursorProbe = null;
      mqFine.removeEventListener?.("change", sync);
      mqRed.removeEventListener?.("change", sync);
    };
  }, []);

  return (
    <>
      <canvas ref={trailRef} className="cu-tr" aria-hidden="true" />
      <div ref={rootRef} className="cu m-idle" aria-hidden="true">
        <i ref={c0Ref} className="cu-c c0" />
        <i ref={c1Ref} className="cu-c c1" />
        <i ref={c2Ref} className="cu-c c2" />
        <i ref={c3Ref} className="cu-c c3" />
        <div ref={xhRef} className="cu-xh"><i className="h" /><i className="v" /></div>
        <span ref={labRef} className="cu-lab" />
        <div className="cu-tele">
          <strong ref={teleRef} />
          <small ref={teleSubRef} />
        </div>
        <i ref={dotRef} className="cu-dot" />
      </div>
    </>
  );
}
