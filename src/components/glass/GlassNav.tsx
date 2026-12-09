// The liquid-glass island. Loaded by the inline gate in Header.astro and mounted by ./mount.tsx, it
// enhances the nav the server already rendered and never renders links itself: the nav's highlight
// becomes a refracting lens that travels to the hovered or focused link. If the shader takes too
// long to compile, or the runtime guard finds the lens too slow, it turns off and the CSS frost and
// sliding highlight stay.
// `.btn` and `.chip` stay frost: they failed the spike. Measurements and limits: docs/glass-lens.md.

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { getGlassEngine, type GlassEngine } from "@/components/liquid-glass/engine";
import { GlassLens } from "@/components/liquid-glass/glass-lens";

/** Runtime guard: more than this many frames over SLOW_MS in the lens's first WATCH_MS of motion turns it off. */
const SLOW_FRAMES = 10;
const SLOW_MS = 32;
const WATCH_MS = 2000;
/** Starting the engine (shader compile and link) in one task longer than this also turns the lens off. */
const WARM_MS = 200;

/** `html[data-lens="on"]` scopes all lens CSS; it is set only once a lens has mounted. */
function setLens(on: boolean): void {
  if (on) document.documentElement.dataset.lens = "on";
  else delete document.documentElement.dataset.lens;
}

const idle = (fn: () => void) => ("requestIdleCallback" in window ? requestIdleCallback(fn) : setTimeout(fn, 1));

const CSS = `
html[data-lens=on] [data-lens-nav]{isolation:isolate}
html[data-lens=on] [data-lens-nav] a{transition:none}
html[data-lens=on] [data-lens-nav] .slider{visibility:hidden}
html[data-lens=on] [data-lens-nav] [data-glass-highlight]{position:absolute;inset:0;z-index:-1;border-radius:999px;border:1px solid var(--hair);background:var(--pill);box-shadow:inset 0 1px 0 var(--edge),inset 0 -8px 14px -10px rgba(11,122,117,.35),0 4px 14px -6px rgba(15,42,46,.25)}
html[data-lens=on] [data-lens-nav][data-glass-moving] [data-glass-highlight]{opacity:0}
html[data-lens=on] [data-lens-nav][data-glass-traveling] a{color:var(--soft)}
`;

/**
 * Counts slow frames while the lens moves (the container carries `data-glass-moving`), over its
 * first WATCH_MS of motion; calls `fail` once more than SLOW_FRAMES were slow.
 */
function watchFrames(root: HTMLElement, fail: () => void): () => void {
  let watched = 0;
  let slow = 0;
  let raf = 0;
  let last = 0;
  const tick = (now: number) => {
    if (!("glassMoving" in root.dataset)) {
      raf = 0;
      return;
    }
    if (last) {
      const dt = now - last;
      watched += dt;
      if (dt > SLOW_MS) slow++;
    }
    last = now;
    if (slow > SLOW_FRAMES) return fail();
    if (watched >= WATCH_MS) return mo.disconnect();
    raf = requestAnimationFrame(tick);
  };
  const mo = new MutationObserver(() => {
    if (!raf && "glassMoving" in root.dataset) {
      last = 0;
      raf = requestAnimationFrame(tick);
    }
  });
  mo.observe(root, { attributes: true, attributeFilter: ["data-glass-moving"] });
  return () => {
    mo.disconnect();
    cancelAnimationFrame(raf);
  };
}

function NavLens({ links, onFail }: { links: HTMLElement; onFail: () => void }) {
  const anchors = [...links.querySelectorAll<HTMLAnchorElement>("a")];
  const current = anchors.findIndex((a) => a.hasAttribute("aria-current"));
  const [value, setValue] = useState(current);
  // Where the lens rests: the current section, or the link just clicked while its page loads.
  const home = useRef(current);

  useEffect(() => {
    // The lens rests on the hovered or focused link, and on the current section otherwise.
    const offs = anchors.flatMap((a, i) => {
      const go = () => setValue(i);
      a.addEventListener("mouseenter", go);
      a.addEventListener("focus", go);
      return [() => a.removeEventListener("mouseenter", go), () => a.removeEventListener("focus", go)];
    });
    const settle = () => setValue(home.current);
    const click = (e: MouseEvent) => {
      const i = anchors.findIndex((a) => a.contains(e.target as Node));
      if (i < 0 || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      home.current = i;
      setValue(i);
    };
    const back = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      home.current = current;
      settle();
    };
    links.addEventListener("click", click);
    addEventListener("pageshow", back);
    links.addEventListener("mouseleave", settle);
    links.addEventListener("focusout", settle);
    const unwatch = watchFrames(links, onFail);
    links.setAttribute("data-lens-nav", "");
    return () => {
      links.removeAttribute("data-lens-nav");
      offs.forEach((off) => off());
      links.removeEventListener("click", click);
      removeEventListener("pageshow", back);
      links.removeEventListener("mouseleave", settle);
      links.removeEventListener("focusout", settle);
      unwatch();
    };
  }, [links]);

  const host = anchors[value];
  return (
    <>
      {createPortal(<GlassLens value={value} options="a" press={false} light={false} />, links)}
      {host && createPortal(<span aria-hidden="true" data-glass-highlight="" />, host)}
    </>
  );
}

/** Hands the engine back once the lens is gone: lose its context, drop its listeners, stop its frames. */
function disposeSoon(engine: GlassEngine | null) {
  // After React has unmounted the lens (its cleanup still talks to the engine).
  if (engine) setTimeout(() => engine.dispose(), 0);
}

export default function GlassIsland() {
  const [links, setLinks] = useState<HTMLElement | null>(null);
  const engineRef = useRef<GlassEngine | null>(null);

  // The gate in Header.astro has already checked lensAllowed()'s rules: it is the only way in.
  useEffect(() => {
    // Compile and link the shader in an idle task before any hover can ask for the lens. If that
    // one task is too long, this device would stutter: the lens stays off and the frost stays.
    let live = true;
    idle(() => {
      const t0 = performance.now();
      const engine = getGlassEngine();
      if (!engine) return;
      const el = document.querySelector<HTMLElement>("[data-glass-nav] .links");
      if (!live || !el || performance.now() - t0 > WARM_MS) return engine.dispose();
      engineRef.current = engine;
      setLinks(el);
    });
    return () => {
      live = false;
      disposeSoon(engineRef.current);
      engineRef.current = null;
    };
  }, []);

  const fail = () => {
    setLinks(null);
    disposeSoon(engineRef.current);
    engineRef.current = null;
  };

  // The lens's own effects have run by now: it is mounted on a live engine.
  useEffect(() => {
    if (!links) return;
    setLens(true);
    return () => setLens(false);
  }, [links]);

  if (!links) return null;
  return (
    <>
      <style href="varunest-lens" precedence="default">
        {CSS}
      </style>
      <NavLens links={links} onFail={fail} />
    </>
  );
}
