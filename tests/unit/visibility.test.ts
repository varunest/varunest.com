import { describe, expect, it } from "vitest";
import { isVisible } from "../../src/lib/posts";

const post = (draft: boolean) => ({ data: { draft } });

describe("isVisible", () => {
  it("shows published posts everywhere", () => {
    expect(isVisible(post(false), true)).toBe(true);
    expect(isVisible(post(false), false)).toBe(true);
  });
  it("shows drafts only in dev", () => {
    expect(isVisible(post(true), true)).toBe(true);
    expect(isVisible(post(true), false)).toBe(false);
  });
});
