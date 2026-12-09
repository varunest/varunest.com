import { describe, expect, it } from "vitest";
import { commentsTerm, legacyId, postUrl, postsByTopic, postsByYear, readingMinutes, topicList, type Post } from "../../src/lib/posts";
import { topicById } from "../../src/lib/topics";

const post = (id: string, date: string, topic: string) => ({ id, data: { date: new Date(date), topic } }) as unknown as Post;

describe("posts helpers", () => {
  it("uses legacySlug for legacy ids when present", () => {
    expect(
      legacyId({
        id: "jrd-tata-biography-beyond-the-last-blue-mountain",
        data: { legacySlug: "a-biography-that-beautifully-captures-different-facets-of-jrd-tata's-life" },
      } as never),
    ).toBe("https://varunest.com/blog/a-biography-that-beautifully-captures-different-facets-of-jrd-tata's-life");
  });
  it("falls back to the id", () => {
    expect(legacyId({ id: "the-last-lecture-review", data: {} } as never)).toBe(
      "https://varunest.com/blog/the-last-lecture-review",
    );
  });
  it("puts posts under /blog", () => {
    expect(postUrl({ id: "the-last-lecture-review" })).toBe("/blog/the-last-lecture-review");
  });
  it("estimates reading time at 220 words a minute, at least one", () => {
    expect(readingMinutes("")).toBe(1);
    expect(readingMinutes("one two three")).toBe(1);
    expect(readingMinutes("w ".repeat(220))).toBe(1);
    expect(readingMinutes("w ".repeat(441))).toBe(3);
  });
  it("keys comments on commentsTerm, else blog/<id>", () => {
    expect(commentsTerm({ id: "a", data: {} })).toBe("blog/a");
    expect(commentsTerm({ id: "a", data: { commentsTerm: "library/a" } })).toBe("library/a");
  });
  it("groups posts by year, newest year first", () => {
    const groups = postsByYear([post("a", "2022-01-01", "books"), post("c", "2021-05-01", "art"), post("b", "2022-06-01", "art")]);
    expect(groups.map((g) => g.year)).toEqual([2022, 2021]);
    expect(groups[0].posts.map((p) => p.id)).toEqual(["b", "a"]);
    expect(groups[1].posts.map((p) => p.id)).toEqual(["c"]);
  });
  it("groups posts by topic, omitting empty topics, newest post's topic first", () => {
    const groups = postsByTopic([
      post("old-eng", "2018-01-01", "engineering"),
      post("book1", "2022-08-29", "books"),
      post("art1", "2021-03-19", "art"),
      post("book2", "2022-09-25", "books"),
    ]);
    expect(groups.map((g) => g.topic.id)).toEqual(["books", "art", "engineering"]);
    expect(groups[0].posts.map((p) => p.id)).toEqual(["book2", "book1"]);
  });
  it("lists topic names in lowercase, joined with commas and 'and'", () => {
    expect(topicList([])).toBe("");
    expect(topicList([topicById("books")])).toBe("books");
    expect(topicList([topicById("books"), topicById("money")])).toBe("books and money");
    expect(topicList([topicById("books"), topicById("money"), topicById("home-lab")])).toBe("books, money and home lab");
  });
});
