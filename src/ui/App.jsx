import Curtain  from "./Curtain.jsx";
import Hud      from "./Hud.jsx";
import Probe    from "./Probe.jsx";
import Anatomy  from "./Anatomy.jsx";
import Cursor   from "./Cursor.jsx";

/*
 * React root — fixed UI overlays on top of the Three.js canvas (#stage).
 * The canvas is in index.html; React does not own it.
 * Stacking: canvas (z:0) → grid/frame (z:1/9) → curtain (z:50) → probe (z:20) → hud (z:10) → anatomy (z:11) → cursor (z:199)
 */
export default function App() {
  return (
    <>
      <Cursor />
      <div className="frame"      aria-hidden="true"><i /><i /><i /><i /></div>
      <div className="grid-rules" aria-hidden="true"><i /><i /><i /></div>
      <Curtain />
      <Probe />
      <Hud />
      <Anatomy />
    </>
  );
}
