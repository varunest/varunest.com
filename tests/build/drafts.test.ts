import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// That a draft never reaches a build is tested with a real draft in tests/drafts (`npm run test:drafts`).
describe("drafts", () => {
  it("no published page carries a Draft chip", () => {
    for (const f of ["dist/index.html", "dist/blog.html", "dist/topics.html"]) {
      expect(readFileSync(f, "utf8"), f).not.toContain('class="chip draft');
    }
  });
});
