import Curtain from "./Curtain.jsx";
import Hud     from "./Hud.jsx";
import Cursor  from "./Cursor.jsx";

/*
 * React root — fixed UI overlays on top of the PlayCanvas canvas (#stage).
 * The city hover probe is now merged cleanly inside Cursor (no colliding floating box).
 */
export default function App() {
  return (
    <>
      <Cursor />
      <div className="frame"      aria-hidden="true"><i /><i /><i /><i /></div>
      <div className="grid-rules" aria-hidden="true"><i /><i /><i /></div>
      <Curtain />
      <Hud />
    </>
  );
}
