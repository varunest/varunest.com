import { describe, expect, it } from "vitest";
import { ROOM_TO_TOPIC, TOPICS, TOPIC_IDS, topicById, topicUrl, type TopicId } from "../../src/lib/topics";

describe("topics", () => {
  it("lists the six topics in order with their names", () => {
    expect(TOPICS.map((t) => t.name)).toEqual(["Engineering", "Books", "Money", "Art", "Home lab", "Life"]);
    expect(TOPIC_IDS).toEqual(["engineering", "books", "money", "art", "home-lab", "life"]);
    for (const t of TOPICS) expect(t.description.length).toBeGreaterThan(0);
  });
  it("keeps ids unique and lowercase-hyphenated, each with a name and a description", () => {
    expect(new Set(TOPIC_IDS).size).toBe(TOPICS.length);
    for (const t of TOPICS) {
      expect(t.id, t.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(t.name.trim().length, `${t.id} name`).toBeGreaterThan(0);
      expect(t.description.trim().length, `${t.id} description`).toBeGreaterThan(0);
    }
  });
  it("builds topic urls", () => {
    expect(topicUrl("books")).toBe("/topics/books");
  });
  it("finds topics by id and throws on unknown ids", () => {
    expect(topicById("home-lab").name).toBe("Home lab");
    expect(() => topicById("nope" as TopicId)).toThrow();
  });
  it("maps every old room to a topic", () => {
    expect(ROOM_TO_TOPIC).toEqual({
      library: "books",
      workshop: "engineering",
      studio: "art",
      vault: "money",
      "server-closet": "home-lab",
      "living-room": "life",
    });
    expect(ROOM_TO_TOPIC["server-closet"]).toBe("home-lab");
  });
});
