import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { NAME } from "./src/brand.js";

const page = (f) => fileURLToPath(new URL(f, import.meta.url));
export default defineConfig({
  base: "./",
  plugins: [react(), { name: "site-name", transformIndexHtml: (html) => html.replaceAll("%NAME%", NAME) }],
  build: { rollupOptions: { input: { main: page("./index.html"), classic: page("./classic.html"), lab: page("./lab.html") } } },
});
