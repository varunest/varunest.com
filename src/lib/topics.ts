export type TopicId = "engineering" | "books" | "money" | "art" | "home-lab" | "life";

export interface Topic {
  id: TopicId;
  name: string;
  description: string;
}

/** Every topic a post can have, in display order. A topic with no posts gets no page. */
export const TOPICS: Topic[] = [
  { id: "engineering", name: "Engineering", description: "Building software: apps, tools and how they're made." },
  { id: "books", name: "Books", description: "Reviews of books I've read." },
  { id: "money", name: "Money", description: "Notes on budgeting and investing." },
  { id: "art", name: "Art", description: "Things I've drawn and painted." },
  { id: "home-lab", name: "Home lab", description: "Servers, tools and experiments at home." },
  { id: "life", name: "Life", description: "Everyday writing." },
];

export const TOPIC_IDS = TOPICS.map((t) => t.id) as [TopicId, ...TopicId[]];

export function topicById(id: TopicId): Topic {
  const topic = TOPICS.find((t) => t.id === id);
  if (!topic) throw new Error(`Unknown topic: ${id}`);
  return topic;
}

export function topicUrl(id: TopicId): string {
  return `/topics/${id}`;
}

/** The old house's rooms (URLs `/<room>`) and the topic each became. */
export const ROOM_TO_TOPIC: Record<string, TopicId> = {
  library: "books",
  workshop: "engineering",
  studio: "art",
  vault: "money",
  "server-closet": "home-lab",
  "living-room": "life",
};
