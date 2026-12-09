// Island entry, loaded only by the gate in Header.astro once `lensWanted()` says yes. It mounts
// itself next to the server-rendered nav; the island renders portals into it, never links.

import { createRoot } from "react-dom/client";
import GlassIsland from "./GlassNav";

const nav = document.querySelector("nav[data-glass-nav]");
if (nav) {
  const root = document.createElement("div");
  root.style.display = "contents";
  root.setAttribute("data-glass-island", "");
  nav.after(root);
  createRoot(root).render(<GlassIsland />);
}
