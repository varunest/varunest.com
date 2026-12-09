// Whether the WebGL lens may run here. Without it every glass surface keeps its CSS frost.

let webgl2: boolean | undefined;

function hasWebGL2(): boolean {
  if (webgl2 !== undefined) return webgl2;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    webgl2 = !!gl;
    // Give the probe's context back at once: the page may only hold a few.
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    webgl2 = false;
  }
  return webgl2;
}

export function lensAllowed(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  return hasWebGL2();
}

/** `html[data-lens="on"]` scopes all lens CSS; it is set only once a lens has drawn. */
export function setLens(on: boolean): void {
  if (on) document.documentElement.dataset.lens = "on";
  else delete document.documentElement.dataset.lens;
}
