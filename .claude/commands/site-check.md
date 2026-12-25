---
description: Run the health check on the site (tests, SEO, links, budgets)
---
Follow the "Monthly health check" checklist in `docs/workflow.md`. Use the `qa-reviewer` agent for the test suites and the `seo-auditor` agent for the SEO audit, in parallel. Give Varun one combined report: what passed, what failed with the fix and its owner, and what could not be checked. Read the recent runs of the weekly check (`gh run list --workflow weekly.yml --limit 4`), any open "Weekly site check failed" issue, open Dependabot pull requests, and the open rows in `docs/follow-ups.md`, and include them. Fix nothing without asking. New findings go in `docs/follow-ups.md` with an owner. $ARGUMENTS
