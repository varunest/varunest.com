import { describe, expect, it } from "vitest";
import { commentsTerm, legacyId, neighbours, postTopic, postUrl, postsByTopic, postsByYear, readingMinutes, topicList, type Post } from "../../src/lib/posts";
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

describe("neighbours", () => {
  const all = [
    post("p3", "2026-12-03", "projects"),
    post("b2", "2022-09-25", "books"),
    post("b1", "2022-08-29", "books"),
    post("loose", "2021-06-01", undefined as never),
    post("m1", "2021-03-04", "money"),
    post("p2", "2020-01-01", "projects"),
    post("p1", "2016-06-10", "projects"),
  ];
  const ids = (n: ReturnType<typeof neighbours>) => ({
    newer: n.newer?.id, older: n.older?.id, topicNewer: n.topicNewer?.id, topicOlder: n.topicOlder?.id, topic: n.topicPosts.map((p) => p.id),
  });
  const of = (id: string) => ids(neighbours([...all].reverse(), all.find((p) => p.id === id)!));

  it("finds the posts either side by date, across topics, and within the topic", () => {
    expect(of("p2")).toEqual({ newer: "m1", older: "p1", topicNewer: "p3", topicOlder: "p1", topic: ["p3", "p2", "p1"] });
    expect(of("b2")).toEqual({ newer: "p3", older: "b1", topicNewer: undefined, topicOlder: "b1", topic: ["b2", "b1"] });
  });
  it("has no newer post at the newest and no older post at the oldest", () => {
    expect(of("p3")).toMatchObject({ newer: undefined, older: "b2", topicNewer: undefined, topicOlder: "p2" });
    expect(of("p1")).toMatchObject({ newer: "p2", older: undefined, topicNewer: "p2", topicOlder: undefined });
  });
  it("gives a post alone in its topic no topic neighbours", () => {
    expect(of("m1")).toEqual({ newer: "loose", older: "p2", topicNewer: undefined, topicOlder: undefined, topic: ["m1"] });
  });
  it("gives a post without a topic date neighbours only", () => {
    expect(of("loose")).toEqual({ newer: "b1", older: "m1", topicNewer: undefined, topicOlder: undefined, topic: [] });
  });
  it("copes with the only post on the site", () => {
    expect(ids(neighbours([all[0]], all[0]))).toEqual({ newer: undefined, older: undefined, topicNewer: undefined, topicOlder: undefined, topic: ["p3"] });
  });
});

describe("postTopic", () => {
  it("is the topic, or undefined for a post without one", () => {
    expect(postTopic(post("a", "2022-01-01", "books"))?.name).toBe("Books");
    expect(postTopic(post("a", "2022-01-01", undefined as never))).toBeUndefined();
  });
});
