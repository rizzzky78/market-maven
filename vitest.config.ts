import { defineConfig } from "vitest/config";
import { existsSync } from "node:fs";
import { loadTestEnv, TEST_ENV_FILE } from "./scripts/test/env";

/**
 * Two Vitest projects, both on Node:
 *
 * - `unit`: pure modules, no database and no network.
 * - `integration`: server modules against the test database with MSW faking
 *   every external API (tests/mocks). Files run one at a time because they
 *   share the database.
 *
 * Test titles carry a module tag (`@chat`, `@ai-settings`, ...) so
 * `bun run test -- --module <name>` can filter them with `-t`.
 */
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    /** Unit tests run without `.env.test`; the integration setup requires it. */
    env: existsSync(TEST_ENV_FILE) ? loadTestEnv() : {},
    reporters: ["default"],
    /** Lets the JSON report (and `bun run test`'s summary) point at each test's line. */
    includeTaskLocation: true,
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          environment: "node",
          include: ["tests/unit/**/*.test.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "integration",
          environment: "node",
          include: ["tests/integration/**/*.test.ts"],
          setupFiles: ["tests/integration/setup.ts"],
          fileParallelism: false,
          testTimeout: 30_000,
          hookTimeout: 30_000,
        },
      },
    ],
  },
});
