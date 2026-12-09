// A content file as the in-page editor sees it: the title and summary from its frontmatter, and the
// Markdown body. Editing changes only those three; every other line of the file is kept as it was.

const FENCE = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;

export interface EditableFile {
  /** Null when the file has no such single-line field (the About bio has no frontmatter at all). */
  title: string | null;
  summary: string | null;
  body: string;
}

const line = (field: string) => new RegExp(`^${field}:[ \\t]*(.*)$`, "m");

/** A single-line YAML scalar as text, or null for anything else (a block scalar, an empty value). */
function scalar(raw: string): string | null {
  const v = raw.trim();
  if (v === "" || /^[|>&*![{]/.test(v)) return null;
  if (v.startsWith('"')) {
    try {
      const parsed: unknown = JSON.parse(v);
      return typeof parsed === "string" ? parsed : null;
    } catch {
      return null;
    }
  }
  if (v.startsWith("'")) return v.endsWith("'") && v.length > 1 ? v.slice(1, -1).replace(/''/g, "'") : null;
  return v.replace(/\s+#.*$/, "");
}

function field(front: string, name: string): string | null {
  const m = line(name).exec(front);
  return m ? scalar(m[1]) : null;
}

export function parseFile(text: string): EditableFile {
  const m = FENCE.exec(text);
  if (!m) return { title: null, summary: null, body: text };
  return { title: field(m[1], "title"), summary: field(m[1], "summary"), body: text.slice(m[0].length) };
}

/**
 * The file with the edit applied. A field is rewritten (always double-quoted) only when its text
 * changed and it was editable to begin with; the body is replaced whole and ends with one newline.
 */
export function applyEdit(text: string, edit: { title?: string | null; summary?: string | null; body: string }): string {
  const body = edit.body.replace(/\r\n/g, "\n").replace(/\s*$/, "\n");
  const m = FENCE.exec(text);
  if (!m) return body;
  let front = m[1];
  for (const name of ["title", "summary"] as const) {
    const next = edit[name];
    if (next == null || field(front, name) === null || next === field(front, name)) continue;
    // A function, so `$` in the text is not read as a replacement pattern.
    front = front.replace(line(name), () => `${name}: ${JSON.stringify(next.replace(/\s+/g, " ").trim())}`);
  }
  const eol = m[0].includes("\r\n") ? "\r\n" : "\n";
  return `---${eol}${front}${eol}---${eol}${body}`;
}
