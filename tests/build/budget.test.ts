import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join, posix } from "node:path";
import { lensRules } from "../../src/components/glass/supports";

const DIST = "dist";
/** Eager: inline, render-blocking or classic scripts that run before the page is usable. */
const EAGER_LIMIT = 20480;
/** Everything first-party the home page can load: eager and module scripts, island chunks, and chunks an inline script may import. */
const TOTAL_LIMIT = 184320;

const gz = (body: string | Buffer) => gzipSync(body).length;
const read = (url: string) => readFileSync(join(DIST, url.replace(/^\//, "")));

/** Every first-party module reachable from `entries` through static and dynamic imports. */
function moduleGraph(entries: string[]): Set<string> {
  const seen = new Set<string>();
  const queue = [...entries];
  while (queue.length) {
    const url = queue.pop()!;
    if (seen.has(url)) continue;
    seen.add(url);
    const code = read(url).toString("utf8");
    for (const m of code.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)["'](\.{1,2}\/[^"']+\.js)["']/g)) {
      queue.push(posix.normalize(posix.join(posix.dirname(url), m[1])));
    }
  }
  return seen;
}

function homeScripts() {
  const html = readFileSync(join(DIST, "index.html"), "utf8");
  const eager: string[] = [];
  const modules: string[] = [];
  let eagerBytes = 0;
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    const attrs = m[1];
    if (/type=["']?(application\/ld\+json|application\/json)/i.test(attrs)) continue;
    const src = attrs.match(/\bsrc=["']([^"']+)["']/)?.[1];
    if (src && /^https?:\/\//.test(src)) continue;
    if (src && /type=["']?module/i.test(attrs)) {
      modules.push(src);
    } else if (src) {
      const n = gz(read(src));
      eagerBytes += n;
      eager.push(`${src}: ${n}`);
    } else if (m[2].trim()) {
      // An inline script may load chunks later (the lens gate's `import(lensSrc)`): count them too.
      for (const u of m[2].matchAll(/["'](\/_astro\/[^"']+\.js)["']/g)) modules.push(u[1]);
      const n = gz(m[2]);
      eagerBytes += n;
      eager.push(`inline: ${n}`);
    }
  }
  // Islands load their component and renderer as modules when they hydrate.
  for (const m of html.matchAll(/<astro-island\b[^>]*>/g)) {
    for (const attr of ["component-url", "renderer-url"]) {
      const url = m[0].match(new RegExp(`\\b${attr}="([^"]+)"`))?.[1];
      if (url) modules.push(url);
    }
  }
  for (const m of html.matchAll(/<link\b[^>]*rel=["']?modulepreload[^>]*>/g)) {
    const href = m[0].match(/\bhref=["']([^"']+)["']/)?.[1];
    if (href && !/^https?:\/\//.test(href)) modules.push(href);
  }
  const graph = [...moduleGraph(modules)];
  const moduleBytes = graph.reduce((sum, url) => sum + gz(read(url)), 0);
  return { eager, eagerBytes, graph, moduleBytes };
}

describe("JS budget", () => {
  const { eager, eagerBytes, graph, moduleBytes } = homeScripts();

  it("home runs at most 20 KB of gzipped eager JavaScript", () => {
    console.log(`Home eager JS gzipped: ${eagerBytes} bytes (${eager.join(", ")})`);
    expect(eagerBytes).toBeGreaterThan(0);
    expect(eagerBytes).toBeLessThanOrEqual(EAGER_LIMIT);
  });

  it("home can load at most 180 KB of gzipped first-party JavaScript, the gated lens chunks included", () => {
    console.log(`Home modules: ${graph.join(", ")} = ${moduleBytes} bytes; total ${eagerBytes + moduleBytes}`);
    expect(graph.some((url) => /\/_astro\/lens\./.test(url))).toBe(true);
    expect(eagerBytes + moduleBytes).toBeLessThanOrEqual(TOTAL_LIMIT);
  });
});

describe("lens gate", () => {
  const html = readFileSync(join(DIST, "index.html"), "utf8");
  const gates = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).filter((code) => code.includes("/_astro/lens."));

  it("is one inline script of at most 1 KB gzip", () => {
    expect(gates).toHaveLength(1);
    console.log(`Lens gate: ${gates[0].length} bytes, ${gz(gates[0])} gzipped`);
    expect(gz(gates[0])).toBeLessThanOrEqual(1024);
  });

  it("checks the same rules as lensAllowed()", () => {
    // Every string and regular-expression literal in lensRules is in the built gate.
    const rules = lensRules.toString();
    const literals = [...rules.matchAll(/"[^"]*"|\/[^/\n]+\/[gimsuy]*(?=\.test)/g)].map((m) => m[0]);
    expect(literals.length).toBeGreaterThanOrEqual(6);
    for (const literal of literals) expect(gates[0]).toContain(literal);
    expect(gates[0]).toContain("saveData");
    expect(gates[0]).toContain("UNMASKED_RENDERER_WEBGL");
  });
});
