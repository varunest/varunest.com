// The owner's in-page editor. Loaded on demand by the gate in Base.astro, only in a browser that
// has signed in (docs/editing.md), and only on a page with an editable file. A visitor never
// downloads this file. Saving is a commit made by worker/index.ts; the site then rebuilds.
import { applyEdit, parseFile } from "../../lib/edit-file";

const API = "/api/edit";

const CSS = `
.edit-bar { position: fixed; left: 50%; bottom: 20px; translate: -50% 0; z-index: 30; display: flex; align-items: center; gap: 10px; max-width: calc(100vw - 24px); padding: 8px 8px 8px 18px; border-radius: 999px; background: var(--nav); font: 500 14px/1.3 var(--body); color: var(--ink); }
.edit-bar[data-state=idle] { padding: 6px; }
.edit-bar .btn { padding: 9px 18px; font-size: 14px; white-space: nowrap; flex: none; }
.edit-bar .btn[disabled] { opacity: 0.55; cursor: default; transform: none; }
.edit-status { min-width: 0; color: var(--soft); overflow-wrap: anywhere; }
.edit-status[data-kind=error] { color: var(--ink); font-weight: 600; }
.edit-status a { color: var(--primary); }
.edit-out { flex: none; white-space: nowrap; border: 0; background: none; padding: 6px 10px; font: inherit; color: var(--soft); cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }
.edit-field { display: block; margin: 0 0 22px; }
.edit-label { display: block; margin: 0 0 6px; font: 600 12.5px/1.3 var(--body); letter-spacing: 0.08em; text-transform: uppercase; color: var(--soft); }
.edit-input { display: block; width: 100%; margin: 0; padding: 10px 14px; border: 1px solid var(--hair); border-radius: 14px; background: var(--glass-strong); color: var(--ink); resize: none; overflow: hidden; }
.edit-input:focus-visible { outline: 3px solid var(--primary); outline-offset: 2px; }
.edit-input[data-edit-for=body] { font: 400 16px/1.65 var(--body); min-height: 40vh; tab-size: 2; }
.edit-pad { height: 96px; }
@media (max-width: 600px) { .edit-bar { left: 12px; right: 12px; translate: none; border-radius: 22px; flex-wrap: wrap; justify-content: flex-end; } .edit-status { flex: 1 1 100%; } }
`;

type Part = "title" | "summary" | "body";
const LABEL: Record<Part, string> = { title: "Title", summary: "Summary", body: "Text (Markdown)" };

interface Opened {
  sha: string;
  text: string;
  /** Blank lines between the frontmatter and the text: kept as they were. */
  lead: string;
  inputs: Partial<Record<Part, HTMLTextAreaElement>>;
  fields: HTMLElement[];
  hidden: { el: HTMLElement; display: string }[];
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...children: (Node | string)[]): HTMLElementTagNameMap[K] {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

async function api(path: string, init: RequestInit = {}): Promise<{ ok: boolean; status: number; data: Record<string, string> }> {
  try {
    const res = await fetch(API + path, { credentials: "same-origin", ...init });
    const data = (await res.json().catch(() => ({}))) as Record<string, string>;
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: { error: "Could not reach the site. Check your connection and try again." } };
  }
}

export function mount(): void {
  const root = document.querySelector<HTMLElement>("[data-edit-path]");
  if (!root || document.querySelector(".edit-bar")) return;
  const path = root.dataset.editPath!;
  const target = (part: Part) => root.querySelector<HTMLElement>(`[data-edit="${part}"]`);

  document.head.append(el("style", { textContent: CSS }));
  const status = el("span", { className: "edit-status" });
  status.setAttribute("role", "status");
  const edit = el("button", { type: "button", className: "btn glass", textContent: "✎ Edit this page" });
  const cancel = el("button", { type: "button", className: "btn glass", textContent: "Cancel" });
  const save = el("button", { type: "button", className: "btn primary", textContent: "Save" });
  const out = el("button", { type: "button", className: "edit-out", textContent: "Sign out" });
  const bar = el("div", { className: "edit-bar glass" });
  bar.setAttribute("role", "region");
  bar.setAttribute("aria-label", "Edit this page");
  document.body.append(bar);

  let open: Opened | null = null;
  const dirty = () => !!open && build(open) !== open.text;

  function say(text: string, kind: "info" | "error" = "info", link?: { href: string; text: string }) {
    status.dataset.kind = kind;
    status.replaceChildren(text, ...(link ? [" ", el("a", { href: link.href, textContent: link.text, target: "_blank", rel: "noopener" })] : []));
  }

  function show(state: "idle" | "busy" | "editing") {
    bar.dataset.state = state;
    if (state === "editing") bar.replaceChildren(status, cancel, save);
    else if (state === "busy") bar.replaceChildren(status);
    else bar.replaceChildren(...(status.textContent ? [status] : []), edit, out);
    if (state === "idle" && status.textContent) bar.dataset.state = "note";
  }

  /** Anything but success: say what happened; an expired sign-in gets a link that keeps this page open. */
  function problem(res: { status: number; data: Record<string, string> }) {
    if (res.status === 401) say("Your sign-in has expired.", "error", { href: `${API}/login?to=${encodeURIComponent(location.pathname)}`, text: "Sign in again (opens a new tab), then save." });
    else say(res.data.error ?? `Something went wrong (${res.status}).`, "error");
  }

  function build(o: Opened): string {
    return applyEdit(o.text, { title: o.inputs.title?.value, summary: o.inputs.summary?.value, body: o.lead + (o.inputs.body?.value ?? "") });
  }

  function grow(input: HTMLTextAreaElement) {
    input.style.height = "auto";
    input.style.height = `${input.scrollHeight + 2}px`;
  }

  function field(part: Part, value: string, like: HTMLElement | null, after: HTMLElement, o: Opened): HTMLElement {
    const id = `edit-${part}`;
    const input = el("textarea", { id, className: "edit-input", value, rows: 1, spellcheck: true });
    input.dataset.editFor = part;
    // The title and summary are typed in the type they are read in.
    if (like && part !== "body") {
      const cs = getComputedStyle(like);
      Object.assign(input.style, { font: cs.font, letterSpacing: cs.letterSpacing });
    }
    input.addEventListener("input", () => grow(input));
    if (part !== "body") input.addEventListener("keydown", (e) => { if (e.key === "Enter") e.preventDefault(); });
    const wrap = el("div", { className: "edit-field" }, el("label", { className: "edit-label", htmlFor: id, textContent: LABEL[part] }), input);
    after.after(wrap);
    o.inputs[part] = input;
    o.fields.push(wrap);
    requestAnimationFrame(() => grow(input));
    return wrap;
  }

  function close() {
    if (!open) return;
    for (const f of open.fields) f.remove();
    for (const h of open.hidden) h.el.style.display = h.display;
    open = null;
  }

  async function start() {
    say("Loading the latest text…");
    show("busy");
    const res = await api(`/file?path=${encodeURIComponent(path)}`);
    if (!res.ok) {
      problem(res);
      return show("idle");
    }
    const parsed = parseFile(res.data.text);
    const o: Opened = { sha: res.data.sha, text: res.data.text, lead: /^\n*/.exec(parsed.body)![0], inputs: {}, fields: [], hidden: [] };
    const hide = (node: HTMLElement | null) => {
      if (!node) return;
      o.hidden.push({ el: node, display: node.style.display });
      node.style.display = "none";
    };
    const [title, summary, body] = [target("title"), target("summary"), target("body")];
    if (!body) {
      say("This page has nothing to edit.", "error");
      return show("idle");
    }
    let anchor: HTMLElement | null = title;
    if (parsed.title !== null && title) anchor = field("title", parsed.title, title, title, o);
    if (parsed.summary !== null && (summary || anchor)) field("summary", parsed.summary, summary ?? title, summary ?? anchor!, o);
    field("body", parsed.body.slice(o.lead.length).replace(/\n+$/, ""), null, body, o).after(el("div", { className: "edit-pad" }));
    o.fields.push(o.fields.at(-1)!.nextElementSibling as HTMLElement);
    if (o.inputs.title) hide(title);
    if (o.inputs.summary) hide(summary);
    hide(body);
    open = o;
    say(`Editing ${path.split("/").pop()}. Saving publishes it.`);
    show("editing");
    (o.inputs.title ?? o.inputs.body)?.focus({ preventScroll: true });
  }

  async function commit() {
    if (!open) return;
    const text = build(open);
    if (text === open.text) return say("Nothing has changed yet.");
    if (open.inputs.title && !open.inputs.title.value.trim()) return say("A post needs a title.", "error");
    save.disabled = cancel.disabled = true;
    say("Saving…");
    const res = await api("/file", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ path, sha: open.sha, text }) });
    save.disabled = cancel.disabled = false;
    if (!res.ok) return problem(res);
    // The page shows the new title and summary at once; the text follows when the site has rebuilt.
    const [title, summary] = [target("title"), target("summary")];
    if (open.inputs.title && title) title.textContent = open.inputs.title.value.trim();
    if (open.inputs.summary && summary) summary.textContent = open.inputs.summary.value.trim();
    close();
    say("Saved. The site is rebuilding: refresh in a minute or two to see it.", "info", { href: res.data.commit, text: "View the commit" });
    show("idle");
  }

  edit.addEventListener("click", start);
  save.addEventListener("click", commit);
  cancel.addEventListener("click", () => {
    if (dirty() && !confirm("Discard your changes?")) return;
    close();
    say("");
    show("idle");
  });
  out.addEventListener("click", async () => {
    await api("/logout", { method: "POST" });
    bar.remove();
  });
  addEventListener("keydown", (e) => {
    if (open && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
      e.preventDefault();
      void commit();
    }
  });
  addEventListener("beforeunload", (e) => {
    if (dirty()) e.preventDefault();
  });

  say("");
  show("idle");
}
