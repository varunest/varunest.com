// A topic's posts as a reading sequence: the oldest post is number 1. Pure helpers, used by the
// topics carousel, the topic page and the topic box on a post.

/** Oldest first, each with its 1-based number in the topic. */
export function sequence<P extends { data: { date: Date } }>(posts: P[]): { post: P; number: number }[] {
  return [...posts].sort((a, b) => a.data.date.valueOf() - b.data.date.valueOf()).map((post, i) => ({ post, number: i + 1 }));
}

/** "01", "12", "104": two digits at least, so a column of numbers lines up. */
export function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/**
 * What a carousel shows when a topic outgrows it: the first `cap` posts of the sequence, and how
 * many are left for the topic page. A topic at or under the cap shows everything.
 */
export function carouselWindow<T>(items: T[], cap: number): { shown: T[]; rest: number } {
  if (items.length <= cap) return { shown: items, rest: 0 };
  return { shown: items.slice(0, cap), rest: items.length - cap };
}

/** The file name of the first image a Markdown body embeds from the post assets folder, or null. */
export function firstBodyImage(body: string): string | null {
  const m = /!\[[^\]]*\]\(\s*(?:\.\.\/)+assets\/posts\/([^)\s]+)/.exec(body);
  return m ? m[1] : null;
}
