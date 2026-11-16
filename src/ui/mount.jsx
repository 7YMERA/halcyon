import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import App from "./App.jsx";

/*
 * Mount the React UI overlay synchronously so main.js can query the
 * React-rendered DOM nodes immediately after this import runs.
 */
export function mountUI() {
  const el = document.getElementById("ui");
  if (!el) return;
  flushSync(() => createRoot(el).render(<App />));
}
