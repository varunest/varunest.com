import { describe, expect, it } from "vitest";
import { EDUCATION, HIGHLIGHTS, ROLES, SKILLS } from "../../src/data/profile";

describe("profile", () => {
  it("lists Uber first with only a title and company", () => {
    expect(ROLES[0]).toEqual({ title: "Staff Engineer", company: "Uber", points: [] });
    expect(ROLES[0]).not.toHaveProperty("start");
    expect(ROLES[0]).not.toHaveProperty("end");
  });

  it("dates Videoder 2016 to 2020", () => {
    expect(ROLES[1]).toMatchObject({ title: "Co-founder & CTO", company: "Videoder", start: "2016", end: "2020" });
  });

  it("orders companies newest first", () => {
    expect(ROLES.map((r) => r.company)).toEqual(["Uber", "Videoder", "Zomato", "Zscaler"]);
  });

  it("keeps each role to four points or fewer", () => {
    for (const r of ROLES) expect(r.points.length).toBeLessThanOrEqual(4);
  });

  it("has skills, education and highlights", () => {
    expect(SKILLS.length).toBeGreaterThan(0);
    for (const g of SKILLS) expect(g.items.join(" ")).not.toMatch(/learning/i);
    expect(EDUCATION.school).toMatch(/Panjab University/);
    expect(HIGHLIGHTS).toEqual([
      "Initiated Zomato's first open-source contribution, AndroidPhotoFilters",
      "Selected for JENESYS 2011",
    ]);
  });
});
