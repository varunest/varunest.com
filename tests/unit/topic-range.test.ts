import { describe, expect, it } from "vitest";
import { yearRange } from "../../src/lib/topic-range";

describe("yearRange", () => {
  it("is one year when all dates share it", () => {
    expect(yearRange([new Date("2022-08-29"), new Date("2022-09-25")])).toBe("2022");
  });
  it("spans oldest to newest year", () => {
    expect(yearRange([new Date("2022-09-25"), new Date("2018-12-11"), new Date("2021-03-04")])).toBe("2018 to 2022");
  });
  it("is empty with no dates", () => {
    expect(yearRange([])).toBe("");
  });
});
