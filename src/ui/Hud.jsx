import { useState, useEffect } from "react";
import { bridge } from "./bridge";

/*
 * Per-frame telemetry values (altitude, lat/lon, progress bar) are updated directly
 * via document.getElementById by main.js at 60 fps — React state would rerender the
 * whole component on every frame which is wasteful. React owns the structure and the
 * sound toggle state; main.js owns the numbers.
 */

const HudMark = () => (
  <svg className="mark" viewBox="0 0 24 24" aria-hidden="true">
    <ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(-28 12 12)" fill="none" stroke="currentColor" strokeWidth="1.4" />
    <circle cx="12" cy="12" r="3.2" />
    <circle cx="19.2" cy="7.9" r="1.4" />
  </svg>
);

export default function Hud() {
  const [soundOn, setSoundOn] = useState(false);

  useEffect(() => {
    bridge.actions.setSoundOn = setSoundOn;
    return () => { bridge.actions.setSoundOn = null; };
  }, []);

  return (
    <>
      <header className="hud hud--top">
        <a
          className="hud__mark"
          href="#top"
          onClick={(e) => { e.preventDefault(); bridge.actions.scrollToTop?.(); }}
        >
          <HudMark />
          <span>Halcyon</span>
        </a>
        <button
          className="hud__sound"
          id="sound"
          type="button"
          aria-pressed={soundOn}
          onClick={() => bridge.actions.toggleSound?.()}
        >
          Sound <span id="sound-state">{soundOn ? "on" : "off"}</span>
        </button>
      </header>

      <aside className="hud hud--bottom" aria-hidden="true">
        <p className="hud__chapter">
          [<span id="hud-index">00</span>]{" "}
          <span id="hud-name">Halcyon</span>
        </p>
        <div className="hud__right">
          <dl className="hud__tele">
            <div><dt>Alt</dt><dd><b id="hud-alt">408</b> km</dd></div>
            <div><dt>Lat</dt><dd id="hud-lat">00.000° N</dd></div>
            <div><dt>Lon</dt><dd id="hud-lon">000.000° E</dd></div>
          </dl>
          <div className="hud__meter"><i id="hud-bar" /></div>
        </div>
      </aside>
    </>
  );
}
