import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  testMatch: ["redirects.spec.ts", "worker.spec.ts"],
  webServer: {
    // Placeholder values so the editor's endpoints run locally; the real ones are Cloudflare secrets (docs/editing.md).
    command: "npm run build && npx wrangler dev --port 8787 --var GITHUB_CLIENT_ID:local-test --var GITHUB_CLIENT_SECRET:local-test --var SESSION_SECRET:local-test-only",
    url: "http://localhost:8787",
    reuseExistingServer: true,
    timeout: 180_000,
    env: { WRANGLER_SEND_METRICS: "false" },
  },
  use: { baseURL: "http://localhost:8787" },
});
