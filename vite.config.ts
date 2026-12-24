import { globSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  base: "/", // served at the root of drawa.cc
  plugins: [],
  build: {
    // one HTML file per page: /, /features/, and /blog/ with its posts (written by scripts/blog.mjs)
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, "index.html"),
        features: resolve(import.meta.dirname, "features/index.html"),
        notFound: resolve(import.meta.dirname, "404.html"),
        ...Object.fromEntries(
          globSync("blog/**/index.html", { cwd: import.meta.dirname }).map((f) => [f.replace(/\W+/g, "-"), resolve(import.meta.dirname, f)]),
        ),
      },
    },
  },
});
