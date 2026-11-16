import Curtain from "./Curtain";
import Hud from "./Hud";
import Probe from "./Probe";
import Anatomy from "./Anatomy";
import Cursor from "./Cursor";

/*
 * Root of the React UI layer. Renders all fixed overlays on top of the WebGL canvas.
 * The canvas (#stage) and the scrollable page content (<main>) remain in index.html —
 * React only owns these overlay controls.
 */
export default function App() {
  return (
    <>
      <Cursor />
      {/* corner brackets */}
      <div className="frame" aria-hidden="true"><i /><i /><i /><i /></div>
      {/* subtle vertical grid rules */}
      <div className="grid-rules" aria-hidden="true"><i /><i /><i /></div>
      <Curtain />
      <Probe />
      <Hud />
      <Anatomy />
    </>
  );
}
