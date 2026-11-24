import { useState, useEffect, useRef } from "react";
import { bridge } from "./bridge";
import { LANDMARK_INFO, LANDMARK_KEYS } from "../playcanvas/PCCity.js";
import { TRANSIT_MODES } from "../playcanvas/PCTransit.js";

/*
 * Halcyon Mirage-grade 6-Act HUD:
 *   • Top-left:   Halcyon orbital mark
 *   • Top-right:  Live 4-bar FFT Audio visualizer ("|||| AUDIO") + hover volume slider
 *   • Right:      Clickable 6-stop Descent Rail (00 Orbit -> 05 Showcase)
 *   • Act 01:     Mirage-inspired KLCC Tactical Viewfinder bracket overlay
 *   • Act 04:     National Mobility Focus Dock (All, National EV, KTM ETS, Monorail, LRT, MRT)
 *   • Act 05:     Great National Showcase Dock (National Panorama <-> Exploded Anatomy + landmarks/strata/slider)
 *   • Bottom:     Act index/name + live MYT clock | Dynamic per-act telemetry + progress meter
 */

const CHAPTERS = [
  { id: "00", name: "Orbit" },
  { id: "01", name: "KLCC" },
  { id: "02", name: "Compute" },
  { id: "03", name: "Offshore" },
  { id: "04", name: "Mobility" },
  { id: "05", name: "Showcase" },
];

const STUDIO_TELE = {
  2: [
    ["Cluster", "KLCC-AI01"],
    ["Temp", "19.4° C"],
    ["Load", "94.2 %"],
  ],
  3: [
    ["Field", "SK-320"],
    ["Depth", "1,420 M"],
    ["Flare", "NOMINAL"],
  ],
  4: [
    ["Corridor", "KLANG"],
    ["Rail", "4 LINES"],
    ["Grid", "SYNCED"],
  ],
};

const HudMark = () => (
  <svg className="mark" viewBox="0 0 24 24" aria-hidden="true">
    <ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(-28 12 12)" fill="none" stroke="currentColor" strokeWidth="1.4" />
    <circle cx="12" cy="12" r="3.2" />
    <circle cx="19.2" cy="7.9" r="1.4" />
  </svg>
);

export default function Hud() {
  const [soundOn, setSoundOn] = useState(false);
  const [vol, setVol] = useState(78);
  const [popOpen, setPopOpen] = useState(false);
  const [activeAct, setActiveAct] = useState(0);

  // Act 04: National Mobility vehicle selector
  const [transitMode, setTransitMode] = useState("all");

  // Act 05: Great National Showcase <-> Watch-Exploded Anatomy
  const [showcaseAnatomy, setShowcaseAnatomy] = useState(false);
  const [landmark, setLandmark] = useState("klcc");
  const [activeBand, setActiveBand] = useState(3);
  const [explodePct, setExplodePct] = useState(72);

  const [clock, setClock] = useState("");
  const hideTimer = useRef(0);

  useEffect(() => {
    bridge.actions.setSoundOn       = setSoundOn;
    bridge.actions.setActiveAct     = setActiveAct;
    bridge.actions.setAnatBand      = setActiveBand;
    bridge.actions.setAnatExplode   = (v) => setExplodePct(Math.round(v * 100));
    bridge.actions.syncTransitMode  = setTransitMode;
    bridge.actions.syncAnatomyMode  = setShowcaseAnatomy;

    const updateClock = () => {
      try {
        setClock(new Intl.DateTimeFormat("en-GB", {
          hour: "2-digit", minute: "2-digit", second: "2-digit",
          hour12: false, timeZone: "Asia/Kuala_Lumpur",
        }).format(new Date()));
      } catch { /* ignore */ }
    };
    updateClock();
    const id = setInterval(updateClock, 1000);

    return () => {
      clearInterval(id);
      clearTimeout(hideTimer.current);
      bridge.actions.setSoundOn = null;
      bridge.actions.setActiveAct = null;
      bridge.actions.setAnatBand = null;
      bridge.actions.setAnatExplode = null;
      bridge.actions.syncTransitMode = null;
      bridge.actions.syncAnatomyMode = null;
    };
  }, []);

  const lm = LANDMARK_INFO[landmark] || LANDMARK_INFO.klcc;
  const isStudio = activeAct === 2 || activeAct === 3 || activeAct === 4;
  const studioRows = STUDIO_TELE[activeAct] || null;

  const pickTransit = (id) => {
    setTransitMode(id);
    bridge.actions.selectTransitMode?.(id);
  };

  const toggleAnatomy = (on) => {
    setShowcaseAnatomy(on);
    bridge.actions.setShowcaseAnatomy?.(on);
  };

  const pickLandmark = (k) => {
    setLandmark(k);
    setActiveBand(3);
    bridge.actions.selectLandmark?.(k);
  };

  const pickBand = (b) => {
    setActiveBand(b);
    bridge.actions.selectBand?.(b);
  };

  const onExplodeChange = (e) => {
    const pct = Number(e.target.value);
    setExplodePct(pct);
    bridge.actions.setExplodeManual?.(pct / 100);
  };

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

        <div
          className="hud__audio-wrap"
          onMouseEnter={() => { clearTimeout(hideTimer.current); setPopOpen(true); }}
          onMouseLeave={() => { hideTimer.current = setTimeout(() => setPopOpen(false), 360); }}
        >
          <button
            className={`hud__sound${soundOn ? " is-on" : ""}`}
            id="sound"
            type="button"
            aria-pressed={soundOn}
            onClick={() => bridge.actions.toggleSound?.()}
          >
            <span className="hud__eq" aria-hidden="true">
              <i id="eq-0" /><i id="eq-1" /><i id="eq-2" /><i id="eq-3" />
            </span>
            <span>Audio</span>
            <span className="sr-only" id="sound-state">{soundOn ? "on" : "off"}</span>
          </button>

          <div className={`hud__vol${popOpen ? " is-open" : ""}`} role="group" aria-label="Audio volume">
            <div className="hud__vol-head">
              <strong>Night Drive · MY</strong>
              <span>{vol}%</span>
            </div>
            <input
              type="range" min="0" max="100" value={vol}
              aria-label="Volume"
              onChange={(e) => {
                const v = Number(e.target.value);
                setVol(v);
                bridge.actions.setVolume?.(v / 100);
              }}
            />
          </div>
        </div>
      </header>

      {/* Act 01: Mirage-style KLCC Tactical Viewfinder Bracket Overlay */}
      <div className={`klcc-hud${activeAct === 1 ? " is-on" : ""}`} aria-hidden="true">
        <i className="klcc-hud__c c0" />
        <i className="klcc-hud__c c1" />
        <i className="klcc-hud__c c2" />
        <i className="klcc-hud__c c3" />
        <span className="klcc-hud__tag">TARGET LOCK // KLCC CORE · 452 M</span>
      </div>

      {/* Right-edge clickable 6-Act Descent Rail */}
      <nav className="rail" aria-label="Jump to act">
        <i className="rail__track" aria-hidden="true" />
        <i className="rail__dot" id="rail-dot" aria-hidden="true" />
        <ol>
          {CHAPTERS.map((c, i) => (
            <li key={c.id} className={activeAct === i ? "is-on" : ""}>
              <button
                type="button"
                aria-label={`Jump to ${c.name}`}
                onClick={() => bridge.actions.scrollToChapter?.(i)}
              >
                <i />
                <span>{c.id} {c.name}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>

      {/* Act 04: National Mobility Vehicle Focus Dock */}
      <aside className={`mobility-dock${activeAct === 4 ? " is-on" : ""}`} aria-label="National Mobility Focus">
        {TRANSIT_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            className={`mob-pill${transitMode === m.id ? " is-on" : ""}`}
            style={{ "--pill-accent": m.color }}
            onClick={() => pickTransit(m.id)}
          >
            <i />
            <span>{m.label}</span>
          </button>
        ))}
      </aside>

      {/* Act 05: Great National Showcase Dock (Panorama <-> Watch-Exploded Anatomy) */}
      <aside className={`anat-dock${activeAct === 5 ? " is-on" : ""}`} aria-label="National Showcase Controls">
        <div className="showcase-switch" role="tablist" aria-label="Showcase mode">
          <button
            type="button"
            role="tab"
            aria-selected={!showcaseAnatomy}
            className={!showcaseAnatomy ? "is-on" : ""}
            onClick={() => toggleAnatomy(false)}
          >
            National Panorama
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={showcaseAnatomy}
            className={showcaseAnatomy ? "is-on" : ""}
            onClick={() => toggleAnatomy(true)}
          >
            Exploded Anatomy
          </button>
        </div>

        {showcaseAnatomy && (
          <>
            <div className="anat-dock__tabs" role="tablist">
              {LANDMARK_KEYS.map((k) => {
                const info = LANDMARK_INFO[k];
                return (
                  <button
                    key={k}
                    type="button"
                    role="tab"
                    aria-selected={landmark === k}
                    className={`anat-tab${landmark === k ? " is-on" : ""}`}
                    onClick={() => pickLandmark(k)}
                  >
                    {info.title.replace("The ", "").replace(" Twin Towers", "")}
                    <small>{info.height}</small>
                  </button>
                );
              })}
            </div>

            <div className="anat-dock__row">
              <div className="anat-dock__read">
                <span className="anat-dock__idx">0{activeBand + 1}</span>
                <strong id="anat-stratum">{lm.names[activeBand] || lm.title}</strong>
              </div>

              <div className="anat-dock__strata" aria-label="Architectural strata">
                {lm.names.map((nm, i) => (
                  <button
                    key={nm}
                    type="button"
                    className={activeBand === i ? "is-on" : ""}
                    title={`0${i + 1} ${nm}`}
                    aria-label={`Inspect ${nm}`}
                    onClick={() => pickBand(i)}
                  />
                ))}
              </div>

              <label className="anat-dock__slider">
                <span>Explode</span>
                <input type="range" min="0" max="100" value={explodePct} onChange={onExplodeChange} />
                <b>{explodePct}%</b>
              </label>
            </div>
          </>
        )}
      </aside>

      <aside className="hud hud--bottom" aria-hidden="true">
        <div className="hud__left">
          <p className="hud__chapter">
            [<span id="hud-index">00</span>]{" "}
            <span id="hud-name">Orbit</span>
          </p>
          {clock && <p className="hud__clock">{clock} MYT</p>}
        </div>
        <div className="hud__right">
          <dl className="hud__tele" style={{ display: isStudio ? "none" : undefined }}>
            <div><dt>Alt</dt><dd><b id="hud-alt">408</b> km</dd></div>
            <div><dt>Lat</dt><dd id="hud-lat">03.139° N</dd></div>
            <div><dt>Lon</dt><dd id="hud-lon">101.687° E</dd></div>
          </dl>
          {studioRows && (
            <dl className="hud__tele">
              {studioRows.map(([k, v]) => (
                <div key={k}><dt>{k}</dt><dd><b>{v}</b></dd></div>
              ))}
            </dl>
          )}
          <div className="hud__meter"><i id="hud-bar" /></div>
        </div>
      </aside>
    </>
  );
}
