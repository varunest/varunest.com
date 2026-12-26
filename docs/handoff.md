# Handoffs, order of work and reports

How work moves through the team. The agents and what each owns are in `CLAUDE.md`; the steps for each kind of job are in `docs/workflow.md`.

## Intake

Work arrives from another Claude session, a pull request, or a folder on Varun's Mac. Before any agent starts, the main session:

1. Writes a short brief at the top of the pull request, or in the thread if there is no PR yet:
   - **Source:** where it came from (session, PR, folder path).
   - **Asked:** what Varun wants done, in one or two lines.
   - **Files and assets:** what came with it and where it will go. Images that came with it go to `art-director` and ship only if they pass the checklist in `docs/brand-assets.md`.
   - **Facts it relies on:** every claim the work makes about Varun, his projects or the outside world, as supplied.
   - **Open questions:** anything that needs Varun before work starts.
2. Makes a branch from `master`.
3. Classifies the work: **article** (a post or About text), **design** (look, motion, type), **structure** (pages, routing, tooling), or **mixed**.
4. Routes it. Articles go through `/review-post`. Everything else goes to the agents that own the files, per the table in `CLAUDE.md`, through `/handoff`.

## Order and parallel work

- Read-only reviewers (`editor-in-chief`, `ux-designer`, `seo-auditor`, `security-reviewer`, and `calligraphy-expert` when it reviews without editing) run in parallel. Under `/review-post` the second `editor-in-chief` read waits for `seo-auditor` and `ux-designer`, because it scores the SEO, Layout and "Media and brand" rows from their reports. `art-director` edits (`design/` and the rendered files in `src/assets/`), so it finishes the post's images before that review starts; `content-editor` places them after it.
- Editing agents run in parallel only when their files do not overlap, each in its own worktree. Otherwise they run one after another.
- Two agents never edit the same file at once.
- `qa-reviewer` is always last.

## The report every agent ends with

```
## Report: <agent> · <branch>
Verdict: done | needs-fixes | blocked (needs Varun: <question>)
Asked: <one line>
Changed: <file — why>
Tests written or updated: <paths>
Commands run: <command → result counts>
Not verified: <what and why>
Handoffs: <agent — exact request — files>
Follow-ups: <item — owner — severity>
```

Reviewers that edit nothing write "none" under Changed and put their findings above the report block. Every follow-up also goes in `docs/follow-ups.md`: agents that edit files add the row themselves; for read-only reviewers the main session adds it.

## Definition of done

A job is done when:

- the job's checklist in `docs/workflow.md` is complete;
- the commands the owning agent must run pass;
- no test is red unless it is on the known-failures list below;
- every follow-up is recorded in `docs/follow-ups.md` with an owner;
- the PR body has **Fixed**, **Needs Varun** and **Follow-ups** sections.

## Known failures

These fail for reasons of the environment, not the code. Any red test not on this list blocks the job.

| Test | Where it fails | Why |
|---|---|---|
| Anything that reaches `giscus.app` for real | Cloud containers | The proxy blocks giscus.app. `playwright.giscus.config.ts` stubs it and should still pass. |
| `npm run test:gpu` (the nav lens) | Any machine without a GPU | The lens needs WebGL2 on real hardware. Run it on Varun's Mac. |

When a test on this list fails, say so in the report and name the row. When an environment issue is fixed, remove its row.
