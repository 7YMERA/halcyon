import { useEffect, useRef } from "react";

/*
 * Custom cursor: a cyan dot that teleports to the pointer + a larger ring that lerps behind it.
 * mix-blend-mode: difference on the ring keeps it legible over any background.
 * Fully self-contained — no bridge needed; reads [data-cursor] labels off the DOM.
 * Only active on fine-pointer (mouse) devices.
 * Technique from aimirah.me study; re-implemented without React state for performance.
 */
export default function Cursor() {
  const dotRef = useRef(null);
  const ringRef = useRef(null);
  const labelRef = useRef(null);

  useEffect(() => {
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    document.body.classList.add("has-cursor");
    const cp = { x: -200, y: -200 };
    const cr = { x: -200, y: -200 };
    let cScale = 1, cTarget = 1, visible = false;
    let raf = 0;

    const onMove = (e) => {
      cp.x = e.clientX;
      cp.y = e.clientY;
      if (!visible) { cr.x = cp.x; cr.y = cp.y; visible = true; }
      const labeled = e.target?.closest?.("[data-cursor]");
      const interactive = e.target?.closest?.("a, button");
      cTarget = labeled ? 2.4 : interactive ? 1.8 : 1;
      if (labelRef.current) labelRef.current.textContent = labeled?.dataset.cursor ?? "";
      if (!raf) raf = requestAnimationFrame(loop);
    };

    const onLeave = () => {
      visible = false;
      cp.x = -200;
      cp.y = -200;
    };

    const loop = () => {
      raf = 0;
      cr.x += (cp.x - cr.x) * 0.16;
      cr.y += (cp.y - cr.y) * 0.16;
      cScale += (cTarget - cScale) * 0.18;
      dot.style.transform = `translate3d(${cp.x}px,${cp.y}px,0) translate(-50%,-50%)`;
      ring.style.transform = `translate3d(${cr.x}px,${cr.y}px,0) translate(-50%,-50%) scale(${cScale.toFixed(3)})`;
      const moving = Math.abs(cp.x - cr.x) > 0.3 || Math.abs(cp.y - cr.y) > 0.3 || Math.abs(cTarget - cScale) > 0.005;
      if (moving) raf = requestAnimationFrame(loop);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      document.body.classList.remove("has-cursor");
    };
  }, []);

  return (
    <>
      <div ref={dotRef} className="cursor-dot" aria-hidden="true" />
      <div ref={ringRef} className="cursor-ring" aria-hidden="true">
        <span ref={labelRef} className="cursor-ring__label" />
      </div>
    </>
  );
}
