import { defineConfig, devices } from "@playwright/test";
import { loadTestEnv } from "./scripts/test/env";

/**
 * Renders every page and feature state of the app as PNG files for the
 * overview report:
 *
 *   docker compose --profile test up -d --wait postgres-test
 *   bun run screenshots
 *
 * Runs a production build with every external API mocked (as the end-to-end
 * suite does) and writes to `screenshot/<last commit>/<viewport>/<area>/`, so
 * each UI version keeps its own set. Two viewports: a 2K desktop monitor and
 * an iPhone 15.
 */
const testEnv: Record<string, string> = {
  ...loadTestEnv(),
  /** Placeholder credentials: they only make the optional sign-in and reset methods render. */
  AUTH_GOOGLE_ID: "fixture-google-id",
  AUTH_GOOGLE_SECRET: "fixture-google-secret",
  AUTH_GITHUB_ID: "fixture-github-id",
  AUTH_GITHUB_SECRET: "fixture-github-secret",
  KAPSO_API_KEY: "fixture-kapso-key",
  KAPSO_PHONE_NUMBER_ID: "100000000000001",
  KAPSO_OTP_TEMPLATE_NAME: "fixture_otp",
  /** Slow enough to catch replies and tools while they run. */
  MOCK_STREAM_DELAY_MS: "30,80",
};
const baseURL = testEnv.NEXT_PUBLIC_APP_URL;
const port = new URL(baseURL).port || "3100";

export default defineConfig({
  testDir: "tests/screenshots",
  testMatch: "**/*.spec.ts",
  outputDir: "test-results/screenshots",
  globalSetup: "./tests/screenshots/global-setup.ts",
  /** Every spec file has its own accounts per viewport, so files run side by side. */
  fullyParallel: false,
  workers: 4,
  retries: 1,
  timeout: 120_000,
  expect: { timeout: 15_000 },
  reporter: [["list"]],
  use: { baseURL, testIdAttribute: "data-testid", colorScheme: "light", actionTimeout: 15_000 },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 2560, height: 1440 } },
    },
    {
      name: "mobile",
      use: {
        ...devices["iPhone 15"],
        /** The full 393 by 852 screen; Chromium renders it, like the end-to-end suite. */
        viewport: { width: 393, height: 852 },
        browserName: "chromium",
        defaultBrowserType: "chromium",
      },
    },
  ],
  webServer: {
    command: `bunx next build && bunx next start -p ${port}`,
    url: baseURL,
    env: { ...(process.env as Record<string, string>), ...testEnv, PORT: port },
    reuseExistingServer: true,
    timeout: 10 * 60_000,
  },
});
