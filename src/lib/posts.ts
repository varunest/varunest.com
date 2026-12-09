import type { CollectionEntry } from "astro:content";
import { TOPICS, topicById, type Topic } from "./topics";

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

/** A post's topic, or undefined: a post need not have one. */
export function postTopic(post: { data: { topic?: Topic["id"] } }): Topic | undefined {
  return post.data.topic ? topicById(post.data.topic) : undefined;
}

export interface Neighbours {
  /** The posts either side of this one by date, across the whole site. */
  newer?: Post;
  older?: Post;
  /** The posts either side of it within its topic. Absent when it has no topic or is alone in it. */
  topicNewer?: Post;
  topicOlder?: Post;
  /** Every post in its topic, newest first; empty when it has no topic. */
  topicPosts: Post[];
}

/** Where a post sits among all posts and among its topic's posts. `posts` is every published post. */
export function neighbours(posts: Post[], post: Post): Neighbours {
  const all = [...posts].sort(newestFirst);
  const i = all.findIndex((p) => p.id === post.id);
  const topicPosts = post.data.topic ? all.filter((p) => p.data.topic === post.data.topic) : [];
  const t = topicPosts.findIndex((p) => p.id === post.id);
  return { newer: all[i - 1], older: all[i + 1], topicNewer: topicPosts[t - 1], topicOlder: topicPosts[t + 1], topicPosts };
}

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
