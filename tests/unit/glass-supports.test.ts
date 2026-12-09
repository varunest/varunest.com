import { describe, expect, it } from "vitest";
import { lensGateScript, lensRules } from "../../src/components/glass/supports";

type Fake = { reduce?: boolean; saveData?: boolean; webgl2?: boolean; renderer?: string; options?: unknown[]; lost?: boolean[] };

/** A window with just what the rules read. */
function fakeWindow({ reduce = false, saveData, webgl2 = true, renderer = "ANGLE (Apple, ANGLE Metal Renderer: Apple M2 Pro)", options = [], lost = [] }: Fake): Window {
  const gl = {
    getExtension: (name: string) =>
      name === "WEBGL_debug_renderer_info" ? { UNMASKED_RENDERER_WEBGL: 0x9246 } : name === "WEBGL_lose_context" ? { loseContext: () => lost.push(true) } : null,
    getParameter: (p: number) => (p === 0x9246 ? renderer : null),
  };
  return {
    navigator: saveData === undefined ? {} : { connection: { saveData } },
    matchMedia: (q: string) => ({ matches: reduce && q === "(prefers-reduced-motion: reduce)" }),
    document: {
      createElement: () => ({
        getContext: (type: string, opts: unknown) => {
          options.push(opts);
          return type === "webgl2" && webgl2 ? gl : null;
        },
      }),
    },
  } as unknown as Window;
}

describe("lensRules", () => {
  it("allows a hardware WebGL2 context with motion on and no Save-Data, and gives the probe back", () => {
    const options: unknown[] = [];
    const lost: boolean[] = [];
    expect(lensRules(fakeWindow({ options, lost }))).toBe(true);
    expect(options).toEqual([{ failIfMajorPerformanceCaveat: true }]);
    expect(lost).toEqual([true]);
  });
  it("refuses reduced motion", () => expect(lensRules(fakeWindow({ reduce: true }))).toBe(false));
  it("refuses Save-Data", () => expect(lensRules(fakeWindow({ saveData: true }))).toBe(false));
  it("allows Save-Data off", () => expect(lensRules(fakeWindow({ saveData: false }))).toBe(true));
  it("refuses no WebGL2 (or a major performance caveat)", () => expect(lensRules(fakeWindow({ webgl2: false }))).toBe(false));
  for (const renderer of ["ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (LLVM 10.0.0)))", "llvmpipe (LLVM 15.0.7, 256 bits)", "Microsoft Basic Render Driver"]) {
    it(`refuses the software renderer ${renderer}`, () => expect(lensRules(fakeWindow({ renderer }))).toBe(false));
  }
  it("refuses when probing throws", () => expect(lensRules({} as Window)).toBe(false));
});

describe("lensGateScript", () => {
  it("embeds lensRules itself, so the gate and lensAllowed() check the same list", () => {
    const gate = lensGateScript("/_astro/lens.abc.js");
    expect(gate).toContain(lensRules.toString().replace(/\s+/g, " "));
    expect(gate).toContain('import("/_astro/lens.abc.js").catch(');
    expect(() => new Function(gate)).not.toThrow();
  });
});
