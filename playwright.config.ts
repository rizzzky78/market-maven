import { defineConfig, devices } from "@playwright/test";
import { loadTestEnv } from "./scripts/test/env";

/**
 * End-to-end specs run against a production build (`next build` then
 * `next start`) on its own port and dist folder, with every external API
 * mocked in the server (`MAVEN_E2E=1`, see src/instrumentation.ts) and in
 * the browser (tests/e2e/fixtures.ts). `bun run test --dev` sets
 * `E2E_DEV_SERVER=1` to run `next dev` instead, which starts faster but
 * compiles each page on first visit.
 *
 * Specs are tagged per module (`@auth`, `@chat`, ...) so `--grep @chat`
 * runs one module.
 */
const testEnv = loadTestEnv();
const baseURL = testEnv.NEXT_PUBLIC_APP_URL;
const port = new URL(baseURL).port || "3100";
const devServer = process.env.E2E_DEV_SERVER === "1";

export default defineConfig({
  testDir: "tests/e2e",
  testMatch: "**/*.spec.ts",
  outputDir: "test-results/playwright/artifacts",
  globalSetup: "./tests/e2e/global-setup.ts",
  /** One server and one database: specs run in order, each with its own account where it chats. */
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: Boolean(process.env.CI),
  timeout: devServer ? 90_000 : 45_000,
  expect: { timeout: devServer ? 20_000 : 10_000 },
  reporter: [
    ["list"],
    ["json", { outputFile: "test-results/playwright/results.json" }],
    ["html", { outputFolder: "playwright-report", open: "never" }],
  ],
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    testIdAttribute: "data-testid",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], storageState: "tests/e2e/.auth/primary.json" },
    },
  ],
  webServer: {
    command: devServer
      ? `bunx next dev -p ${port}`
      : `bunx next build && bunx next start -p ${port}`,
    url: baseURL,
    env: { ...(process.env as Record<string, string>), ...testEnv, PORT: port },
    reuseExistingServer: false,
    timeout: 10 * 60_000,
    stdout: "pipe",
    stderr: "pipe",
  },
});
