import type { APIRoute, GetStaticPaths } from "astro";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import { getPublishedPosts } from "../../lib/posts";

const require = createRequire(import.meta.url);
const font = (pkg: string, file: string) => readFileSync(require.resolve(`${pkg}/files/${file}`));

const BG = "#f1f7f5";
const INK = "#0f2a2e";
const TEAL = "#0b7a75";

interface Card {
  title: string;
  kicker: string;
}

const STATIC: Record<string, Card> = {
  home: { title: "Varun Verma", kicker: "Staff Engineer at Uber" },
  about: { title: "About Varun Verma", kicker: "Profile and experience" },
  blog: { title: "All posts", kicker: "Writing by Varun Verma" },
  topics: { title: "Topics", kicker: "Writing by Varun Verma" },
};

export const getStaticPaths = (async () => {
  const posts = await getPublishedPosts();
  return [
    ...Object.entries(STATIC).map(([slug, card]) => ({ params: { slug }, props: { card } })),
    ...posts.map((p) => ({
      params: { slug: `blog/${p.id}` },
      props: { card: { title: p.data.title, kicker: "Varun Verma" } satisfies Card },
    })),
  ];
}) satisfies GetStaticPaths;

type Node = { type: string; props: Record<string, unknown> };
const h = (type: string, style: Record<string, unknown>, children?: unknown): Node => ({
  type,
  props: { style: { display: "flex", ...style }, ...(children === undefined ? {} : { children }) },
});

function titleSize(title: string): number {
  if (title.length <= 24) return 104;
  if (title.length <= 48) return 80;
  if (title.length <= 60) return 64;
  return 56;
}

export const GET: APIRoute = async ({ props }) => {
  const { title, kicker } = (props as { card: Card }).card;
  const tree = h("div", { width: 1200, height: 630, flexDirection: "column", justifyContent: "space-between", background: BG, padding: "72px 80px" }, [
    h("div", { flexDirection: "column", width: 1040, maxWidth: 1040 }, [
      h("div", { width: 96, height: 10, background: TEAL, marginBottom: 36 }),
      h("div", { fontFamily: "Geist", fontWeight: 600, fontSize: 30, color: TEAL, marginBottom: 28 }, kicker),
      h("div", { fontFamily: "Newsreader", fontWeight: 600, width: 1040, maxWidth: 1040, fontSize: titleSize(title), lineHeight: 1.1, color: INK }, title),
    ]),
    h("div", { position: "absolute", left: 80, bottom: 64, fontFamily: "Geist", fontWeight: 400, fontSize: 30, color: INK }, "varunest.com"),
  ]);
  const svg = await satori(tree as never, {
    width: 1200,
    height: 630,
    fonts: [
      { name: "Newsreader", data: font("@fontsource/newsreader", "newsreader-latin-600-normal.woff"), weight: 600, style: "normal" },
      { name: "Geist", data: font("@fontsource/geist", "geist-latin-400-normal.woff"), weight: 400, style: "normal" },
      { name: "Geist", data: font("@fontsource/geist", "geist-latin-600-normal.woff"), weight: 600, style: "normal" },
    ],
  });
  const png = new Resvg(svg, { fitTo: { mode: "width", value: 1200 } }).render().asPng();
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png" } });
};
