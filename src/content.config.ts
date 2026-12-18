import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";
import { TOPIC_IDS } from "./lib/topics";

const posts = defineCollection({
  loader: glob({ base: "./src/content/posts", pattern: "*.{md,mdx}" }),
  schema: ({ image }) =>
    z
      .object({
        title: z.string(),
        date: z.coerce.date(),
        /** Becomes the meta description, post lists and feeds. May stay empty while a post is a draft. */
        summary: z.string(),
        /** Optional: a post without one appears on home, All posts and the feeds, but under no topic. */
        topic: z.enum(TOPIC_IDS).optional(),
        tags: z.array(z.string()).default([]),
        rating: z.string().optional(),
        /** Artwork posts: the piece, shown as a thumbnail in post lists. */
        image: image().optional(),
        /** Optional: a ready-made 1200×630 link-preview card, in place of the generated one at /og/blog/<slug>.png. */
        ogImage: image().optional(),
        /** Artwork posts: e.g. "Digital painting, Procreate". */
        medium: z.string().optional(),
        legacySlug: z.string().optional(),
        /** Giscus discussion term; defaults to `blog/<slug>`. Never change it once published. */
        commentsTerm: z.string().optional(),
        draft: z.boolean().default(false),
      })
      .refine((post) => post.draft || post.summary.trim().length > 0, {
        path: ["summary"],
        message: "A published post needs a summary: one sentence, 50–160 characters, used as its search description. Write it, or set draft: true.",
      }),
});

export const collections = { posts };
