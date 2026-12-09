import { describe, expect, it } from "vitest";
import { buildPost, slugify } from "../../src/lib/new-post";

describe("slugify", () => {
  it("lowercases and hyphenates words", () => {
    expect(slugify("My First Post")).toBe("my-first-post");
  });
  it("drops apostrophes instead of splitting on them", () => {
    expect(slugify("A professor's reminisce")).toBe("a-professors-reminisce");
    expect(slugify("It’s a “quoted” thing")).toBe("its-a-quoted-thing");
  });
  it("folds accents to ASCII", () => {
    expect(slugify("Café déjà vu: naïve Zoë")).toBe("cafe-deja-vu-naive-zoe");
  });
  it("turns symbols and runs of separators into single hyphens, with none at the ends", () => {
    expect(slugify("  --Rust & Go: 10 tips (2026)!!  ")).toBe("rust-go-10-tips-2026");
    expect(slugify("a___b...c")).toBe("a-b-c");
  });
  it("keeps at most 60 characters, cutting at a hyphen boundary", () => {
    const slug = slugify("An extremely long title about budgeting and systematic investment planning for everyone");
    expect(slug.length).toBeLessThanOrEqual(60);
    expect(slug).toBe("an-extremely-long-title-about-budgeting-and-systematic");
    expect(slug.endsWith("-")).toBe(false);
  });
  it("cuts a single over-long word at 60", () => {
    expect(slugify("x".repeat(80))).toBe("x".repeat(60));
  });
  it("returns an empty string when nothing usable is left", () => {
    expect(slugify("¡¿?!")).toBe("");
  });
});

describe("buildPost", () => {
  it("writes the frontmatter and a placeholder body", () => {
    const { slug, content } = buildPost({ title: "My Test Post", topic: "books", date: new Date("2026-12-09T10:00:00Z"), draft: true });
    expect(slug).toBe("my-test-post");
    expect(content).toBe(
      [
        "---",
        "title: My Test Post",
        "date: 2026-12-09",
        'summary: ""',
        "# one sentence, 50–160 characters; it becomes the search description",
        "topic: books",
        "tags: []",
        "draft: true",
        "---",
        "",
        "Write the post here.",
        "",
      ].join("\n"),
    );
  });
  it("quotes titles that YAML would misread", () => {
    const { content } = buildPost({ title: 'Why: "quotes" # matter', topic: "money", date: new Date("2026-01-02T00:00:00Z"), draft: false });
    expect(content).toContain('title: "Why: \\"quotes\\" # matter"');
    expect(content).toContain("draft: false");
  });
});
