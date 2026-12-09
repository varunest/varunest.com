import { describe, expect, it } from "vitest";
import { carouselWindow, firstBodyImage, pad, sequence } from "../../src/lib/sequence";

const post = (id: string, date: string) => ({ id, data: { date: new Date(date) } });

describe("sequence", () => {
  it("numbers a topic's posts from the oldest, whatever order they arrive in", () => {
    const out = sequence([post("c", "2024-01-01"), post("a", "2020-05-01"), post("b", "2022-03-01")]);
    expect(out.map((o) => [o.number, o.post.id])).toEqual([[1, "a"], [2, "b"], [3, "c"]]);
  });
  it("does not reorder the array it was given", () => {
    const input = [post("new", "2024-01-01"), post("old", "2020-01-01")];
    sequence(input);
    expect(input.map((p) => p.id)).toEqual(["new", "old"]);
  });
  it("handles none and one", () => {
    expect(sequence([])).toEqual([]);
    expect(sequence([post("only", "2021-01-01")])[0].number).toBe(1);
  });
});

describe("pad", () => {
  it("pads to two digits and leaves longer numbers alone", () => {
    expect([1, 9, 10, 99, 100, 1234].map(pad)).toEqual(["01", "09", "10", "99", "100", "1234"]);
  });
});

describe("carouselWindow", () => {
  const items = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
  it("shows everything up to and at the cap", () => {
    expect(carouselWindow(items(0), 12)).toEqual({ shown: [], rest: 0 });
    expect(carouselWindow(items(12), 12)).toEqual({ shown: items(12), rest: 0 });
  });
  it("past the cap shows the first posts and counts the rest", () => {
    const { shown, rest } = carouselWindow(items(40), 12);
    expect(shown).toEqual(items(12));
    expect(rest).toBe(28);
  });
});

describe("firstBodyImage", () => {
  it("finds the first image from the post assets folder", () => {
    expect(firstBodyImage("Intro.\n\n![Chart](../../assets/posts/candle_stick.jpeg)\n\n![Two](../../assets/posts/two.png)")).toBe("candle_stick.jpeg");
    expect(firstBodyImage("![Cover](../../assets/posts/cover.jpg) Text straight after.")).toBe("cover.jpg");
  });
  it("ignores links, remote images and bodies without images", () => {
    expect(firstBodyImage("[a link](../../assets/posts/x.jpg)")).toBeNull();
    expect(firstBodyImage("![remote](https://example.com/a.png)")).toBeNull();
    expect(firstBodyImage("")).toBeNull();
  });
});
