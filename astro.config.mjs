import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";

const LENS_ENTRY = "src/components/glass/mount.tsx";
const EDITOR_ENTRY = "src/components/edit/editor.ts";
/** Chunks an inline gate script imports on demand: entry file → the `globalThis` name its URL is handed over in. */
const ON_DEMAND = { [LENS_ENTRY]: ["lens", "__varunestLensEntry"], [EDITOR_ENTRY]: ["editor", "__varunestEditorEntry"] };

/**
 * Builds each on-demand entry as its own client chunk: the liquid-glass island, which only the
 * inline lens gate in Header.astro imports (and only where the lens can run), and the owner's
 * editor, which only the inline gate in Base.astro imports (and only when signed in). Pages are
 * generated after the client build, so each chunk's URL is handed over through `globalThis`.
 */
function lensEntry() {
  return {
    name: "varunest:lens-entry",
    apply: "build",
    buildStart() {
      if (this.environment?.name !== "client") return;
      for (const [id, [name]] of Object.entries(ON_DEMAND)) this.emitFile({ type: "chunk", id, name });
    },
    generateBundle(_options, bundle) {
      if (this.environment?.name !== "client") return;
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== "chunk") continue;
        for (const [id, [, global]] of Object.entries(ON_DEMAND)) if (chunk.facadeModuleId?.endsWith(id)) globalThis[global] = "/" + chunk.fileName;
      }
    },
  };
}

export default defineConfig({
  outDir: process.env.ASTRO_OUT_DIR ?? "dist",
  site: "https://www.varunest.com",
  build: { format: "preserve" },
  trailingSlash: "ignore",
  // Both palettes go out as variables, with no default: src/layouts/Post.astro picks one by the site's theme.
  markdown: { shikiConfig: { themes: { light: "github-light-default", dark: "github-dark-default" }, defaultColor: false } },
  integrations: [mdx(), sitemap()],
  vite: { plugins: [lensEntry()] },
});
