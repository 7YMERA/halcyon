import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

// Two pages: the descent (index.html) and the particle lab (lab.html). Relative base, so it deploys under any path.
export default defineConfig({
  base: "./",
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL("./index.html", import.meta.url)),
        lab: fileURLToPath(new URL("./lab.html", import.meta.url)),
      },
    },
  },
});
