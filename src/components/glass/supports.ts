// Whether the WebGL lens may run here. Without it every glass surface keeps its CSS frost.
// The inline gate in Header.astro repeats these checks (plus Save-Data) before it loads anything.

let webgl2: boolean | undefined;
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render/i;

/** A hardware WebGL2 context: software renderers (SwiftShader, llvmpipe) refuse it and get frost. */
function hasFastWebGL2(): boolean {
  if (webgl2 !== undefined) return webgl2;
  try {
    const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    // Headless Chromium hands out SwiftShader without the caveat: name the software renderers too.
    const info = gl?.getExtension("WEBGL_debug_renderer_info");
    const renderer = gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    webgl2 = !!gl && !SOFTWARE.test(renderer);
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
  return hasFastWebGL2();
}
