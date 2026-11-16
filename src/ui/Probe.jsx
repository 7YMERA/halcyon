/*
 * City hover probe. main.js drives:
 *   - probe.style.transform (follows pointer)
 *   - probe.classList.toggle("on", ...) (show/hide)
 *   - #probe-name and #probe-xy textContent (via scramble)
 * React just provides the DOM structure with the right IDs.
 */
export default function Probe() {
  return (
    <div className="probe" id="probe" aria-hidden="true">
      <span id="probe-name" />
      <small id="probe-xy" />
    </div>
  );
}
