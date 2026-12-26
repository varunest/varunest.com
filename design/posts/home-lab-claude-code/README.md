# Home lab artwork

Sources for the pictures in `src/content/posts/home-lab-claude-code.md`. They are one transit map system: green is a change on its way in, blue is private access, coral is public access, and dark is what both machines share. A large ringed stop with a coral centre is where work waits for Varun.

- `maps.mjs` draws the hero, the three diagrams and the link-preview card.
- `base.css` holds the fonts and colours, so a font change is made there.
- To export all five, run `node design/posts/home-lab-claude-code/export.mjs` from the repo root. Set `CHROMIUM` to a browser's path if Playwright's own is not installed.
- `homepage-dashboard-2400x1142.png` is a trimmed rebuild of Varun's dashboard, supplied by the home lab project. Its source is not kept here.
