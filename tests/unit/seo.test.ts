import { describe, expect, it } from "vitest";
import { blogPostingLd, breadcrumbLd, personLd, postDescription, postTitle, profilePageLd, websiteLd } from "../../src/lib/seo";
import { SITE } from "../../src/lib/site";
import type { Post } from "../../src/lib/posts";

const post = (summary: string, title = "A title", topic = "books") =>
  ({ id: "a-post", data: { title, summary, topic, date: new Date("2022-09-25") } }) as unknown as Post;

describe("structured data builders", () => {
  it.each([
    ["person", personLd(), "Person"],
    ["website", websiteLd(), "WebSite"],
    ["profile page", profilePageLd(), "ProfilePage"],
    ["blog posting", blogPostingLd(post("s"), "https://www.varunest.com/blog/a-post", "https://www.varunest.com/og/blog/a-post.png"), "BlogPosting"],
    ["breadcrumb", breadcrumbLd([{ name: "Home", url: SITE.url }]), "BreadcrumbList"],
  ])("%s has the schema.org context and type", (_n, ld, type) => {
    expect(ld).toMatchObject({ "@context": "https://schema.org", "@type": type });
  });

  it("describes Varun as a Staff Engineer at Uber and nothing more about Uber", () => {
    expect(personLd()).toEqual({
      "@context": "https://schema.org",
      "@type": "Person",
      name: "Varun Verma",
      url: SITE.url,
      jobTitle: "Staff Engineer",
      worksFor: { "@type": "Organization", name: "Uber" },
      sameAs: Object.values(SITE.social),
    });
  });

  it("adds the portrait when given one", () => {
    expect(personLd("https://www.varunest.com/p.webp")).toMatchObject({ image: "https://www.varunest.com/p.webp" });
  });

  it("makes the person the profile page's main entity", () => {
    const { "@context": _c, ...person } = personLd() as Record<string, unknown>;
    expect(profilePageLd()).toMatchObject({ mainEntity: person });
  });

  it("builds a BlogPosting with an ISO date, author and absolute image", () => {
    const ld = blogPostingLd(post("s", "T"), "https://www.varunest.com/blog/a-post", "https://www.varunest.com/og/blog/a-post.png") as Record<string, any>;
    expect(ld.headline).toBe("T");
    expect(ld.datePublished).toBe("2022-09-25T00:00:00.000Z");
    expect(ld.author.name).toBe("Varun Verma");
    expect(ld.image).toMatch(/^https:\/\//);
  });

  it("numbers breadcrumb items from 1", () => {
    const ld = breadcrumbLd([{ name: "Home", url: "https://x/" }, { name: "Topics", url: "https://x/topics" }]) as Record<string, any>;
    expect(ld.itemListElement.map((i: any) => [i.position, i.name, i.item])).toEqual([
      [1, "Home", "https://x/"],
      [2, "Topics", "https://x/topics"],
    ]);
  });
});

describe("postDescription", () => {
  it("uses the summary when it is long enough", () => {
    const s = 'Book review of "The last lecture" by Randy Pausch';
    expect(postDescription(post(s + "!"))).toBe(s + "!");
  });
  it("adds a byline to a short summary", () => {
    expect(postDescription(post("How do I manage my budget and plan investments.", "t", "money"))).toBe(
      "How do I manage my budget and plan investments. A post by Varun Verma on money.",
    );
  });
  it("ends an unpunctuated summary with a full stop before the byline", () => {
    expect(postDescription(post("A short note on how I plan my budget", "t", "money"))).toBe(
      "A short note on how I plan my budget. A post by Varun Verma on money.",
    );
  });
  it("leaves the topic out of the byline for a post without one", () => {
    expect(postDescription({ data: { summary: "A short note." } } as unknown as Post)).toBe("A short note. A post by Varun Verma.");
  });
  it("trims to 160 at a word boundary", () => {
    const out = postDescription(post("word ".repeat(9).trim()));
    expect(out.length).toBeGreaterThanOrEqual(50);
    const long = postDescription({ data: { summary: "x".repeat(49), topic: "home-lab" } } as unknown as Post);
    expect(long.length).toBeLessThanOrEqual(160);
  });
});

describe("postTitle", () => {
  it("adds the site suffix when the result fits in 60 characters", () => {
    expect(postTitle("Short")).toBe("Short | Varun Verma");
  });
  it("drops the suffix rather than exceed 60", () => {
    const t = "t".repeat(50);
    expect(postTitle(t)).toBe(t);
  });
});
