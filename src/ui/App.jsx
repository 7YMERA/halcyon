import Globe   from "../cesium/Globe.jsx";
import Curtain from "./Curtain.jsx";
import Hud     from "./Hud.jsx";
import Probe   from "./Probe.jsx";
import Cursor  from "./Cursor.jsx";

/*
 * React root — stacking order:
 *   0  Globe      fixed, full screen, z-index 0  (Cesium WebGL)
 *   1  frame       corner brackets               z-index 9
 *   2  grid-rules  faint verticals               z-index 1
 *   3  Curtain     loading screen                z-index 50
 *   4  Probe       city hover label              z-index 20
 *   5  Hud         nav + telemetry               z-index 10
 *   6  Cursor      dot + ring                    z-index 199/200
 *
 * Anatomy removed — no KL skyline in this version.
 * The main <main> scroll chapters live in index.html, not in React.
 */
export default function App() {
  return (
    <>
      <Globe />
      <div className="frame" aria-hidden="true"><i /><i /><i /><i /></div>
      <div className="grid-rules" aria-hidden="true"><i /><i /><i /></div>
      <Curtain />
      <Probe />
      <Hud />
      <Cursor />
    </>
  );
}
