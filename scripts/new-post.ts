// Usage: npm run new:post -- "My title" [--topic books] [--publish]
// Creates src/content/posts/<slug>.md (a draft unless --publish) and prints its path and URL.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { buildPost } from "../src/lib/new-post.ts";
import { TOPIC_IDS, type TopicId } from "../src/lib/topics.ts";

const USAGE = 'Usage: npm run new:post -- "My title" [--topic <topic>] [--publish]';

function fail(message: string): never {
  console.error(`${message}\n\n${USAGE}\nTopics: ${TOPIC_IDS.join(", ")}`);
  process.exit(1);
}

let parsed: ReturnType<typeof parseArgs<{ allowPositionals: true; options: { topic: { type: "string" }; publish: { type: "boolean" } } }>>;
// Words that start with a single dash ("-1 lessons") are title words, not flags: move them behind `--`.
const argv = process.argv.slice(2);
const flags: string[] = [];
const words: string[] = [];
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === "--") words.push(...argv.slice(i + 1));
  else if (a.startsWith("--")) {
    flags.push(a);
    if (a === "--topic" && i + 1 < argv.length) flags.push(argv[++i]);
  } else words.push(a);
  if (a === "--") break;
}
try {
  parsed = parseArgs({
    args: [...flags, "--", ...words],
    allowPositionals: true,
    options: { topic: { type: "string" }, publish: { type: "boolean", default: false } },
  });
} catch (e) {
  fail(e instanceof Error ? e.message.split("\n")[0] : String(e));
}
const { values, positionals } = parsed;

const title = positionals.join(" ").trim();
if (!title) fail("Missing title.");
if (values.topic !== undefined && !(TOPIC_IDS as string[]).includes(values.topic)) fail(`Unknown topic "${values.topic}".`);

const { slug, content } = buildPost({ title, topic: values.topic as TopicId | undefined, date: new Date(), draft: !values.publish });
if (!slug) fail(`Cannot make a URL from the title "${title}".`);

const dir = "src/content/posts";
for (const ext of ["md", "mdx"]) {
  if (existsSync(`${dir}/${slug}.${ext}`)) fail(`${dir}/${slug}.${ext} already exists; nothing was written.`);
}

const file = `${dir}/${slug}.md`;
mkdirSync(dir, { recursive: true });
writeFileSync(file, content);
console.log(`Created ${file}${values.publish ? "" : " (draft: preview it with npm run dev)"}`);
console.log(`It will be at https://www.varunest.com/blog/${slug}`);
