import type { APIRoute, GetStaticPaths } from "astro";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import { getPublishedPosts } from "../../lib/posts";

const require = createRequire(import.meta.url);
const schibsted = (weight: 400 | 600) => readFileSync(require.resolve(`@fontsource/schibsted-grotesk/files/schibsted-grotesk-latin-${weight}-normal.woff2`));
// The same file the pages use. Builds run from the repo root.
const vermaSoft = () => readFileSync("src/assets/fonts/VermaSoft.woff2");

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
  // No synthesis: Satori would thicken Verma Soft (drawn at 580) to reach 600.
  const tree = h("div", { width: 1200, height: 630, flexDirection: "column", justifyContent: "space-between", background: BG, padding: "72px 80px", fontSynthesis: "none" }, [
    h("div", { flexDirection: "column", width: 1040, maxWidth: 1040 }, [
      h("div", { width: 96, height: 10, background: TEAL, marginBottom: 36 }),
      h("div", { fontFamily: "Schibsted Grotesk", fontWeight: 600, fontSize: 30, color: TEAL, marginBottom: 28 }, kicker),
      h("div", { fontFamily: "Verma Soft", fontWeight: 600, letterSpacing: "-0.03em", width: 1040, maxWidth: 1040, fontSize: titleSize(title), lineHeight: 1.1, textWrap: "balance", color: INK }, title),
    ]),
    h("div", { position: "absolute", left: 80, bottom: 64, fontFamily: "Schibsted Grotesk", fontWeight: 400, fontSize: 30, color: INK }, "varunest.com"),
  ]);
  const svg = await satori(tree as never, {
    width: 1200,
    height: 630,
    fonts: [
      { name: "Verma Soft", data: vermaSoft(), weight: 600, style: "normal" },
      { name: "Schibsted Grotesk", data: schibsted(400), weight: 400, style: "normal" },
      { name: "Schibsted Grotesk", data: schibsted(600), weight: 600, style: "normal" },
    ],
  });
  const png = new Resvg(svg, { fitTo: { mode: "width", value: 1200 } }).render().asPng();
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png" } });
};
