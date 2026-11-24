import { useState, useEffect } from "react";
import { bridge } from "./bridge";
import Aurora from "./Aurora.jsx";

const Mark = ({ lg }) => (
  <svg className={`mark${lg ? " mark--lg" : ""}`} viewBox="0 0 24 24" aria-hidden="true">
    <ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(-28 12 12)"
      fill="none" stroke="currentColor" strokeWidth={lg ? "1.2" : "1.4"} />
    <circle cx="12" cy="12" r="3.2" />
    <circle cx="19.2" cy="7.9" r="1.4" />
  </svg>
);

const Headphones = () => (
  <svg className="curtain__phones" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 14a9 9 0 0 1 18 0" />
    <rect x="2" y="14" width="4" height="6" rx="1.5" />
    <rect x="18" y="14" width="4" height="6" rx="1.5" />
  </svg>
);

const HalfContent = () => (
  <div className="half__in">
    <Mark lg />
    <p className="curtain__word">Halcyon</p>
    <p className="curtain__tag">A descent through light</p>
    <ul className="boot">
      <li data-at="0.06">&gt; acquiring orbit</li>
      <li data-at="0.48">&gt; mapping earth limb</li>
      <li data-at="0.82">&gt; locking on kuala lumpur</li>
    </ul>
  </div>
);

export default function Curtain() {
  const [ready, setReady] = useState(false);
  const [gone, setGone] = useState(false);
  const [enterDisabled, setEnterDisabled] = useState(true);
  const [statusText, setStatusText] = useState("Preparing the descent");

  useEffect(() => {
    bridge.actions.setCurtainReady  = () => { setReady(true); setEnterDisabled(false); setStatusText("Ready."); };
    bridge.actions.setCurtainGone   = () => setGone(true);
    bridge.actions.setEnterDisabled = setEnterDisabled;
    bridge.actions.setStatus        = setStatusText;
    return () => {
      bridge.actions.setCurtainReady  = null;
      bridge.actions.setCurtainGone   = null;
      bridge.actions.setEnterDisabled = null;
      bridge.actions.setStatus        = null;
    };
  }, []);

  if (gone) return null;

  return (
    <div className={`curtain${ready ? " is-ready" : ""}`} id="curtain">
      {/* Translucent split halves let the live 4K NASA Earth limb glow behind the curtain (Mirage landing vibe) */}
      <div className="half half--t" aria-hidden="true"><HalfContent /></div>
      <div className="half half--b" aria-hidden="true"><HalfContent /></div>
      {/* Fixed sRGB Aurora gently shimmers across the curtain seam */}
      <Aurora
        colorStops={["#050716", "#0b1748", "#0c3c6e", "#59f0ff", "#ffc933"]}
        amplitude={1.0} blend={0.65} speed={0.45} height={0.48} glow={0.8}
        brightness={0.6} layers={2}
        style={{ position: "absolute", inset: 0, zIndex: 2, opacity: 0.28, pointerEvents: "none", mixBlendMode: "screen" }}
      />
      <div className="seam" id="seam" aria-hidden="true" />
      <div className="curtain__ui">
        <button
          className="enter" id="enter" type="button" disabled={enterDisabled}
          onClick={() => bridge.actions.onEnterClick?.()}
        >
          <i className="c tl" /><i className="c tr" /><i className="c bl" /><i className="c br" />
          <span>Begin descent</span>
        </button>
        <p className="curtain__hint">
          <Headphones />
          <span>Experience with headphones</span>
        </p>
      </div>
      <p className="sr-only" id="loader-status" role="status">{statusText}</p>
    </div>
  );
}
