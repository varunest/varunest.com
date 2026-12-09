import data from "../data/projects.json";
import { getStars } from "./github";

export interface Project {
  id: string;
  name: string;
  kind: string;
  years: string;
  description: string;
  /** Images: a file in src/assets/projects/. Videos: a path under public/, e.g. /projects/spark-button.webm. */
  media: { file: string; alt: string; type: "image" | "video"; fit?: "cover" | "contain" };
  href: string;
  linkLabel: string;
  repo?: string;
  starsFallback?: number;
  featured?: boolean;
}

/** Projects in file order; those with a GitHub repo get a star count (fallback if GitHub is unreachable). */
export async function getProjects(): Promise<(Project & { stars?: number })[]> {
  const projects = data as Project[];
  return Promise.all(
    projects.map(async (p) => (p.repo ? { ...p, stars: await getStars(p.repo, p.starsFallback ?? 0) } : { ...p })),
  );
}

export function formatStars(n: number): string {
  if (n < 1000) return String(n);
  return `${Number((n / 1000).toFixed(1))}k`;
}
