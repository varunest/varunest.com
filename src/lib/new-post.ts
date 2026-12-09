import type { TopicId } from "./topics";

const MAX_SLUG = 60;

/** Lowercase ASCII words joined by single hyphens, at most 60 characters, cut at a hyphen. */
export function slugify(title: string): string {
  const slug = title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "") // accents
    .toLowerCase()
    .replace(/['’‘`"“”]/g, "") // apostrophes and quotes vanish rather than split a word
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (slug.length <= MAX_SLUG) return slug;
  const cut = slug.slice(0, MAX_SLUG + 1);
  // Cut at the last hyphen at or before the limit; a single enormous word is cut hard.
  const at = cut.lastIndexOf("-");
  return (at > 0 ? cut.slice(0, at) : slug.slice(0, MAX_SLUG)).replace(/-+$/, "");
}

/** Always quoted, so titles like 2024, true or 1.5 stay strings. */
const yamlString = (s: string) => JSON.stringify(s);

/** YYYY-MM-DD for the calendar day the Date falls on in the local time zone. */
export function localDay(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export interface NewPost {
  title: string;
  /** Optional: a post need not have a topic. */
  topic?: TopicId;
  date: Date;
  draft: boolean;
}

/** The slug and the full text of a new post file. */
export function buildPost({ title, topic, date, draft }: NewPost): { slug: string; content: string } {
  const content = [
    "---",
    `title: ${yamlString(title)}`,
    `date: ${localDay(date)}`,
    'summary: ""',
    "# one sentence, 50–160 characters; it becomes the search description",
    ...(topic ? [`topic: ${topic}`] : []),
    "tags: []",
    `draft: ${draft}`,
    "---",
    "",
    "Write the post here.",
    "",
  ].join("\n");
  return { slug: slugify(title), content };
}
