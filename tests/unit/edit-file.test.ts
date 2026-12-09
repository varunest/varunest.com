import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { applyEdit, parseFile } from "../../src/lib/edit-file";

const POST = `---
slug: the-last-lecture-review
topic: books
date: 2022-09-25
title: A professor's reminisce and crux of his teachings
summary: Book review of "The last lecture" by Randy Pausch
rating: 5/5
tags:
- book-review
---

![Cover](../../assets/posts/last_lecture.jpeg)
First paragraph.
`;

describe("parseFile", () => {
  it("reads the title, summary and body of a post", () => {
    expect(parseFile(POST)).toEqual({
      title: "A professor's reminisce and crux of his teachings",
      summary: 'Book review of "The last lecture" by Randy Pausch',
      body: "\n![Cover](../../assets/posts/last_lecture.jpeg)\nFirst paragraph.\n",
    });
  });
  it("reads quoted values", () => {
    expect(parseFile('---\ntitle: "Paperplane: a \\"calm\\" game"\nsummary: \'It\'\'s calm\'\n---\nBody').title).toBe('Paperplane: a "calm" game');
    expect(parseFile("---\ntitle: x\nsummary: 'It''s calm'\n---\nBody").summary).toBe("It's calm");
  });
  it("treats a file without frontmatter as all body", () => {
    expect(parseFile("I'm Varun.\n")).toEqual({ title: null, summary: null, body: "I'm Varun.\n" });
  });
  it("does not offer a field it cannot edit safely", () => {
    const f = parseFile('---\ntitle: |\n  Two\n  lines\nsummary: ""\n---\nBody');
    expect(f.title).toBeNull();
    expect(f.summary).toBe("");
  });
  it("is not fooled by a rule (---) inside the body", () => {
    expect(parseFile("---\ntitle: A\n---\nOne\n\n---\n\nTwo\n").body).toBe("One\n\n---\n\nTwo\n");
  });
});

describe("applyEdit", () => {
  it("changes nothing when nothing changed", () => {
    expect(applyEdit(POST, parseFile(POST))).toBe(POST);
  });
  it("rewrites only the lines that changed and keeps every other field", () => {
    const out = applyEdit(POST, { title: 'What a "last lecture" taught me: time', summary: parseFile(POST).summary, body: "\nNew body.\n" });
    expect(out).toBe(`---
slug: the-last-lecture-review
topic: books
date: 2022-09-25
title: "What a \\"last lecture\\" taught me: time"
summary: Book review of "The last lecture" by Randy Pausch
rating: 5/5
tags:
- book-review
---

New body.
`);
    expect(parseFile(out).title).toBe('What a "last lecture" taught me: time');
  });
  it("keeps text with $ and backslashes exactly", () => {
    const out = applyEdit(POST, { title: "Costs $1 & $& more \\ less", summary: null, body: "x" });
    expect(parseFile(out).title).toBe("Costs $1 & $& more \\ less");
  });
  it("flattens a pasted line break in a field, and ends the body with one newline", () => {
    const out = applyEdit(POST, { title: "Two\nlines  here", summary: null, body: "\r\nBody\r\n\r\n\r\n" });
    expect(parseFile(out).title).toBe("Two lines here");
    expect(out.endsWith("---\n\nBody\n")).toBe(true);
  });
  it("leaves a field it could not read alone", () => {
    const text = "---\ntitle: |\n  Two\nsummary: old\n---\nBody\n";
    expect(applyEdit(text, { title: "ignored", summary: "new", body: "Body\n" })).toBe('---\ntitle: |\n  Two\nsummary: "new"\n---\nBody\n');
  });
  it("replaces a file without frontmatter whole", () => {
    expect(applyEdit("Old bio.\n", { body: "New bio." })).toBe("New bio.\n");
  });
  it("round-trips every real post and the About bio unchanged", () => {
    const dir = "src/content/posts";
    const files = [...readdirSync(dir).map((f) => `${dir}/${f}`), "src/content/about.md"];
    expect(files.length).toBeGreaterThan(5);
    for (const f of files) {
      const text = readFileSync(f, "utf8");
      const parsed = parseFile(text);
      if (f !== "src/content/about.md") {
        expect(parsed.title, f).toBeTruthy();
        expect(parsed.summary, f).toBeTruthy();
      }
      // Only trailing whitespace at the end of the file may be normalised.
      expect(applyEdit(text, parsed), f).toBe(text.replace(/\s*$/, "\n"));
    }
  });
});
