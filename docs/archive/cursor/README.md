# The old custom cursor

The flat dot pointer that halcyon used until December 2026. It was taken off because it felt laggy, and the site now uses the normal system cursor.

To bring it back, move `cursor.js` and `bill.css` to `src/flight/`, call `createCursor({ hot, reduced })` in `src/flight/main.js` and `src/story/main.js`, and run its `update(dt)` every frame.
