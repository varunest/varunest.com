// Whether the WebGL lens may run here. Without it every glass surface keeps its CSS frost.
//
// `lensRules` is the one copy of the rules. Header.astro serialises it into the inline gate with
// `lensRules.toString()`, so it must stay self-contained: no imports, no outer variables, only
// browser globals reached through `w`.

/**
 * The full rule list: motion is welcome, the reader is not saving data, and a hardware WebGL2
 * context exists (the performance-caveat probe, plus the renderer's name, because headless
 * Chromium hands out SwiftShader without the caveat). The probe's context is given back at once.
 */
export function lensRules(w: Window): boolean {
  try {
    const connection = (w.navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (w.matchMedia("(prefers-reduced-motion: reduce)").matches || (connection && connection.saveData === true)) return false;
    const gl = w.document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    if (!gl) return false;
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const soft = !!info && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)));
    const lose = gl.getExtension("WEBGL_lose_context");
    if (lose) lose.loseContext();
    return !soft;
  } catch {
    return false;
  }
}

export function lensAllowed(): boolean {
  return typeof window !== "undefined" && lensRules(window);
}

/**
 * The inline gate's source. On idle (in browsers without `requestIdleCallback`, 200 ms after
 * `load`) it runs the rules and only then imports the lens chunk at `src`.
 */
export function lensGateScript(src: string): string {
  return `(function(){var go=function(){if((${lensRules.toString().replace(/\s+/g, " ")})(window))import(${JSON.stringify(src)}).catch(function(){})};if(window.requestIdleCallback)requestIdleCallback(go);else addEventListener("load",function(){setTimeout(go,200)})})()`;
}
