import { defineConfig, devices } from "@playwright/test";

// PW_PORT lets several checkouts (git worktrees) run the suite at once without sharing a preview server.
const port = Number(process.env.PW_PORT ?? 4322);

export default defineConfig({
  testDir: "tests/e2e",
  testIgnore: ["redirects.spec.ts", "worker.spec.ts", "comments.spec.ts"],
  webServer: {
    command: `npm run build && npx astro preview --ignore-lock --port ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: true,
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  use: { baseURL: `http://localhost:${port}` },
});
