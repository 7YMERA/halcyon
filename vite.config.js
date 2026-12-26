import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { NAME } from "./src/brand.js";

// what a link to the site looks like when somebody shares it
const SITE = "https://halcyon-xmr.vercel.app", SHARE = `<link rel="icon" href="./media/icon.svg" type="image/svg+xml" />
  <link rel="icon" href="./media/icon-64.png" type="image/png" sizes="64x64" />
  <link rel="apple-touch-icon" href="./media/icon-180.png" />
  <meta property="og:type" content="website" /><meta property="og:site_name" content="${NAME}" /><meta property="og:title" content="${NAME}, by 7YMERA" />
  <meta property="og:description" content="Follow a kingfisher from orbit to the sea." />
  <meta property="og:image" content="${SITE}/media/thumb.jpg" /><meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" /><meta property="og:image:alt" content="A kingfisher in front of the word ${NAME}" />
  <meta name="twitter:card" content="summary_large_image" />`;
const page = (f) => fileURLToPath(new URL(f, import.meta.url));
export default defineConfig({
  base: "./",
  plugins: [react(), { name: "site-name", transformIndexHtml: (html) => html.replaceAll("%SHARE%", SHARE).replaceAll("%NAME%", NAME) }],
  build: { rollupOptions: { input: { main: page("./index.html"), story: page("./story.html"), classic: page("./classic.html"), lab: page("./lab.html") } } },
});
