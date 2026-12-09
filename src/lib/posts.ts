import type { CollectionEntry } from "astro:content";
import { TOPICS, type Topic } from "./topics";

export type Post = CollectionEntry<"posts">;

/** Drafts are visible only while developing, so `npm run dev` previews them and a build never ships one. */
export function isVisible(post: { data: { draft: boolean } }, dev: boolean): boolean {
  return dev || !post.data.draft;
}

export async function getPublishedPosts(): Promise<Post[]> {
  // Dynamic import keeps the pure helpers testable outside the Astro runtime.
  const { getCollection } = await import("astro:content");
  const posts = await getCollection("posts", (p) => isVisible(p, import.meta.env.DEV));
  return posts.sort(newestFirst);
}

const newestFirst = (a: Post, b: Post) => b.data.date.valueOf() - a.data.date.valueOf();

export function postUrl(post: { id: string }): string {
  return `/blog/${post.id}`;
}

export function legacyId(entry: Pick<Post, "id" | "data">): string {
  return `https://varunest.com/blog/${entry.data.legacySlug ?? entry.id}`;
}

const WORDS_PER_MINUTE = 220;
export function readingMinutes(body: string): number {
  const words = body.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}

/** The Giscus discussion term. Posts that moved keep their old path so their threads stay attached. */
export function commentsTerm(post: { id: string; data: { commentsTerm?: string } }): string {
  return post.data.commentsTerm ?? `blog/${post.id}`;
}

export function postsByYear(posts: Post[]): { year: number; posts: Post[] }[] {
  const groups = new Map<number, Post[]>();
  for (const p of [...posts].sort(newestFirst)) {
    const year = p.data.date.getUTCFullYear();
    groups.set(year, [...(groups.get(year) ?? []), p]);
  }
  return [...groups].map(([year, posts]) => ({ year, posts }));
}

/** "books", "books and money", "books, money and art": topic names for page descriptions. */
export function topicList(topics: Pick<Topic, "name">[]): string {
  const names = topics.map((t) => t.name.toLowerCase());
  return names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

export function postsByTopic(posts: Post[]): { topic: Topic; posts: Post[] }[] {
  const sorted = [...posts].sort(newestFirst);
  return TOPICS.map((topic) => ({ topic, posts: sorted.filter((p) => p.data.topic === topic.id) }))
    .filter((g) => g.posts.length > 0)
    .sort((a, b) => newestFirst(a.posts[0], b.posts[0]));
}

const fmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
export function formatDate(d: Date): string {
  return fmt.format(d);
}
