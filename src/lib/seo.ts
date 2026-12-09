import type { Post } from "./posts";
import { SITE } from "./site";
import { topicById } from "./topics";

const CONTEXT = "https://schema.org";

export function personLd(image?: string): object {
  return {
    "@context": CONTEXT,
    "@type": "Person",
    name: "Varun Verma",
    url: SITE.url,
    jobTitle: "Staff Engineer",
    worksFor: { "@type": "Organization", name: "Uber" },
    sameAs: Object.values(SITE.social),
    ...(image ? { image } : {}),
  };
}

export function websiteLd(): object {
  return { "@context": CONTEXT, "@type": "WebSite", name: SITE.title, url: SITE.url };
}

export function profilePageLd(image?: string): object {
  const { "@context": _context, ...person } = personLd(image) as Record<string, unknown>;
  return { "@context": CONTEXT, "@type": "ProfilePage", url: `${SITE.url}/about`, mainEntity: person };
}

export function blogPostingLd(post: Post, url: string, image: string): object {
  return {
    "@context": CONTEXT,
    "@type": "BlogPosting",
    headline: post.data.title,
    description: post.data.summary,
    datePublished: post.data.date.toISOString(),
    author: { "@type": "Person", name: "Varun Verma", url: SITE.url },
    mainEntityOfPage: url,
    url,
    image,
  };
}

export function breadcrumbLd(items: { name: string; url: string }[]): object {
  return {
    "@context": CONTEXT,
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.name, item: item.url })),
  };
}

const MAX_DESCRIPTION = 160;
const MIN_DESCRIPTION = 50;

/** A post's summary, or when it is too short to be a useful search snippet, the summary plus a plain byline. */
export function postDescription(post: Pick<Post, "data">): string {
  const summary = post.data.summary.trim();
  if (summary.length >= MIN_DESCRIPTION) return summary;
  const on = post.data.topic ? ` on ${topicById(post.data.topic).name.toLowerCase()}` : "";
  const stop = /[.!?]$/.test(summary) ? "" : ".";
  const full = `${summary}${stop} A post by Varun Verma${on}.`;
  if (full.length <= MAX_DESCRIPTION) return full;
  const cut = full.slice(0, MAX_DESCRIPTION + 1);
  return cut.slice(0, cut.lastIndexOf(" ")).trimEnd();
}

const SUFFIX = " | Varun Verma";
const MAX_TITLE = 60;

/** `<title>` for a post: with the site suffix when it fits in 60 characters, else the bare title. */
export function postTitle(title: string): string {
  return title.length + SUFFIX.length <= MAX_TITLE ? title + SUFFIX : title;
}

export const ogImagePath = {
  home: "/og/home.png",
  about: "/og/about.png",
  blog: "/og/blog.png",
  topics: "/og/topics.png",
  post: (id: string) => `/og/blog/${id}.png`,
};
