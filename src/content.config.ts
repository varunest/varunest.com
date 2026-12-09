import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";
import { TOPIC_IDS } from "./lib/topics";

const posts = defineCollection({
  loader: glob({ base: "./src/content/posts", pattern: "*.{md,mdx}" }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      date: z.coerce.date(),
      summary: z.string(),
      topic: z.enum(TOPIC_IDS),
      tags: z.array(z.string()).default([]),
      rating: z.string().optional(),
      /** Artwork posts: the piece, shown as a thumbnail in post lists. */
      image: image().optional(),
      /** Artwork posts: e.g. "Digital painting, Procreate". */
      medium: z.string().optional(),
      legacySlug: z.string().optional(),
      /** Giscus discussion term; defaults to `blog/<slug>`. Never change it once published. */
      commentsTerm: z.string().optional(),
      draft: z.boolean().default(false),
    }),
});

export const collections = { posts };
