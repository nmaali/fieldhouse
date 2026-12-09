import { resolve } from "node:path";
import { defineConfig } from "vite";

// The playground's pages. bench.html and voiceover.html are dev-only checks.
export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, "index.html"),
        gallery: resolve(import.meta.dirname, "gallery.html"),
      },
    },
  },
});
