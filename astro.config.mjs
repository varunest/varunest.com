import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";

const LENS_ENTRY = "src/components/glass/mount.tsx";

/**
 * Builds the liquid-glass island entry as its own client chunk, which only the inline lens gate in
 * Header.astro imports (dynamically, and only where the lens can run). Pages are generated after
 * the client build, so the chunk's URL is handed to Header.astro through `globalThis`.
 */
function lensEntry() {
  return {
    name: "varunest:lens-entry",
    apply: "build",
    buildStart() {
      if (this.environment?.name === "client") this.emitFile({ type: "chunk", id: LENS_ENTRY, name: "lens" });
    },
    generateBundle(_options, bundle) {
      if (this.environment?.name !== "client") return;
      for (const chunk of Object.values(bundle)) {
        if (chunk.type === "chunk" && chunk.facadeModuleId?.endsWith(LENS_ENTRY)) globalThis.__varunestLensEntry = "/" + chunk.fileName;
      }
    },
  };
}

export default defineConfig({
  outDir: process.env.ASTRO_OUT_DIR ?? "dist",
  site: "https://www.varunest.com",
  build: { format: "preserve" },
  trailingSlash: "ignore",
  integrations: [mdx(), sitemap()],
  vite: { plugins: [lensEntry()] },
});
