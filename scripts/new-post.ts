// Usage: npm run new:post -- "My title" --topic books [--publish]
// Creates src/content/posts/<slug>.md (a draft unless --publish) and prints its path and URL.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { buildPost } from "../src/lib/new-post.ts";
import { TOPIC_IDS, type TopicId } from "../src/lib/topics.ts";

const USAGE = 'Usage: npm run new:post -- "My title" --topic <topic> [--publish]';

function fail(message: string): never {
  console.error(`${message}\n\n${USAGE}\nTopics: ${TOPIC_IDS.join(", ")}`);
  process.exit(1);
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { topic: { type: "string" }, publish: { type: "boolean", default: false } },
});

const title = positionals.join(" ").trim();
if (!title) fail("Missing title.");
if (!values.topic) fail("Missing --topic.");
if (!(TOPIC_IDS as string[]).includes(values.topic)) fail(`Unknown topic "${values.topic}".`);

const { slug, content } = buildPost({ title, topic: values.topic as TopicId, date: new Date(), draft: !values.publish });
if (!slug) fail(`Cannot make a URL from the title "${title}".`);

const dir = "src/content/posts";
const file = `${dir}/${slug}.md`;
if (existsSync(file)) fail(`${file} already exists; nothing was written.`);

mkdirSync(dir, { recursive: true });
writeFileSync(file, content);
console.log(`Created ${file}${values.publish ? "" : " (draft: preview it with npm run dev)"}`);
console.log(`It will be at https://www.varunest.com/blog/${slug}`);
