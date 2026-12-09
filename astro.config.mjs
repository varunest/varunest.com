import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  outDir: process.env.ASTRO_OUT_DIR ?? "dist",
  site: "https://www.varunest.com",
  build: { format: "preserve" },
  trailingSlash: "ignore",
  // React renders only the liquid-glass islands; every page stays static HTML.
  integrations: [mdx(), react({ include: ["**/components/glass/**", "**/components/liquid-glass/**"] }), sitemap()],
});
