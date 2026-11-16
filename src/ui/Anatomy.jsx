import { useState, useEffect, useRef } from "react";
import { bridge } from "./bridge";

/*
 * Anatomy overlay: the section list and the building picker shown during the exploded view.
 * main.js calls bridge.actions.set* to update state; React re-renders cleanly.
 * The magnet spring effect is applied to each button via useEffect after picks update.
 */

function useMagnets(containerRef, picks) {
  useEffect(() => {
    const els = containerRef.current?.querySelectorAll("button") ?? [];
    if (!els.length) return;
    const cleanups = [];
    els.forEach((el) => {
      if (el.disabled) return;
      const pos = { x: 0, y: 0 }, vel = { x: 0, y: 0 }, tgt = { x: 0, y: 0 };
      const K = 170, D = 16;
      let raf = 0, last = 0;

      const frame = (now) => {
        raf = 0;
        const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
        last = now;
        vel.x += (K * (tgt.x - pos.x) - D * vel.x) * dt;
        vel.y += (K * (tgt.y - pos.y) - D * vel.y) * dt;
        pos.x += vel.x * dt;
        pos.y += vel.y * dt;
        el.style.transform = `translate3d(${pos.x.toFixed(2)}px,${pos.y.toFixed(2)}px,0)`;
        const settled = Math.abs(tgt.x - pos.x) < 0.05 && Math.abs(vel.x) < 0.05 &&
                        Math.abs(tgt.y - pos.y) < 0.05 && Math.abs(vel.y) < 0.05;
        if (!settled) raf = requestAnimationFrame(frame);
        else { last = 0; el.style.transform = ""; }
      };
      const wake = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };
      const onMove = (e) => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        const outside = Math.hypot(Math.max(0, Math.abs(dx) - r.width / 2), Math.max(0, Math.abs(dy) - r.height / 2));
        const pull = outside < 55 ? 1 - Math.min(1, Math.max(0, (outside - 27.5) / 27.5)) : 0;
        tgt.x = (dx / 3) * pull;
        tgt.y = (dy / 3) * pull;
        wake();
      };
      window.addEventListener("pointermove", onMove, { passive: true });
      cleanups.push(() => { cancelAnimationFrame(raf); window.removeEventListener("pointermove", onMove); });
    });
    return () => cleanups.forEach((fn) => fn());
  }, [picks]); // re-run when picks change
}

export default function Anatomy() {
  const [sections, setSections] = useState([]);
  const [activeBand, setActiveBand] = useState(-1);
  const [picks, setPicks] = useState([]);
  const [activeLandmark, setActiveLandmark] = useState(0);
  const [liveText, setLiveText] = useState("");
  const picksRef = useRef(null);

  useEffect(() => {
    bridge.actions.setAnatomySections = (names) => { setSections(names); setActiveBand(-1); };
    bridge.actions.setActiveBand = setActiveBand;
    bridge.actions.setPicks = setPicks;
    bridge.actions.setActiveLandmark = setActiveLandmark;
    bridge.actions.setAnatomyLive = setLiveText;
    return () => {
      bridge.actions.setAnatomySections = null;
      bridge.actions.setActiveBand = null;
      bridge.actions.setPicks = null;
      bridge.actions.setActiveLandmark = null;
      bridge.actions.setAnatomyLive = null;
    };
  }, []);

  useMagnets(picksRef, picks);

  return (
    <aside className="anat" id="anat" aria-label="Anatomy">
      <p className="sr-only" id="anat-live" role="status">{liveText}</p>
      <ol className="anat__list" id="anat-list">
        {sections.map((name, i) => (
          <li key={i} className={i === activeBand ? "on" : ""}>{name}</li>
        ))}
      </ol>
      <div className="anat__picks" id="anat-picks" role="group" aria-label="Choose a building" ref={picksRef}>
        {picks.map((p, i) => (
          <button
            key={p.key}
            type="button"
            aria-pressed={i === activeLandmark}
            disabled={!p.available}
            data-cursor="select"
            onClick={() => bridge.actions.pickLandmark?.(i)}
          >
            {p.title}
          </button>
        ))}
      </div>
    </aside>
  );
}
