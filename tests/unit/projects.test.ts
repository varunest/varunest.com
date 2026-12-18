import { describe, expect, it, vi } from "vitest";
import { formatStars, getProjects } from "../../src/lib/projects";

describe("formatStars", () => {
  it("shows small counts as is and thousands with one decimal", () => {
    expect(formatStars(389)).toBe("389");
    expect(formatStars(999)).toBe("999");
    expect(formatStars(1000)).toBe("1k");
    expect(formatStars(1257)).toBe("1.3k");
    expect(formatStars(2100)).toBe("2.1k");
  });
});

describe("getProjects", () => {
  it("returns the six projects in file order, with stars only where there is a repo", async () => {
    vi.stubGlobal("fetch", async () => new Response("down", { status: 503 }));
    try {
      const projects = await getProjects();
      expect(projects.map((p) => p.name)).toEqual(["pokerfriends", "Paperplane", "Videoder", "PhotoFilters", "Spark Button", "Glowing Loader"]);
      expect(projects[0]).toMatchObject({ href: "https://poker.varunest.com", linkLabel: "Play it", kind: "Game · Cloudflare", years: "2026", featured: true, media: { file: "pokerfriends.png", type: "image" } });
      expect(projects[1]).toMatchObject({ href: "https://paperplane.varunest.com", linkLabel: "Play it", kind: "Game · three.js", years: "2026", featured: true });
      expect(projects[0].stars).toBeUndefined();
      expect(projects[1].stars).toBeUndefined();
      expect(projects[2]).toMatchObject({ kind: "Co-founder & CTO", linkLabel: "Archived site", featured: true, media: { file: "videoder.jpg", type: "image" } });
      expect(projects.slice(3).map((p) => p.starsFallback)).toEqual([2516, 1257, 389]);
      expect(projects[2].description).toBe("A video downloader for Android that grew to 50M+ downloads, 3M daily users and 44 languages.");
      expect(projects[4].media).toMatchObject({ type: "video", fit: "contain" });
      for (const p of projects) {
        expect(p.media.alt.length).toBeGreaterThan(0);
        if (p.repo) expect(p.stars).toBe(p.starsFallback);
      }
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
