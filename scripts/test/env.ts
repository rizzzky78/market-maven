import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

/** Env file every test entry point reads (runner, Vitest, Playwright). */
export const TEST_ENV_FILE = path.resolve(process.cwd(), ".env.test");

/**
 * Parses `KEY=value` lines (optionally quoted, `#` comments). Only the
 * subset of dotenv syntax `.env.test.example` uses: no multi-line values and
 * no variable expansion.
 */
export function parseEnv(source: string): Record<string, string> {
  const env: Record<string, string> = {};
  for (const raw of source.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    const quote = value[0];
    if ((quote === '"' || quote === "'") && value.endsWith(quote)) {
      value = value.slice(1, -1);
    } else {
      value = value.replace(/\s+#.*$/, "");
    }
    env[key] = value;
  }
  return env;
}

/**
 * Values of `.env.test`. Throws with the setup command when the file is
 * missing, so no test ever runs against the development database by accident.
 */
export function loadTestEnv(): Record<string, string> {
  if (!existsSync(TEST_ENV_FILE)) {
    throw new Error(
      "Missing .env.test. Create it with: cp .env.test.example .env.test"
    );
  }
  return parseEnv(readFileSync(TEST_ENV_FILE, "utf8"));
}

/**
 * Copies `.env.test` into `process.env`, overriding values Bun or Next.js
 * may have loaded from `.env`, and returns them.
 */
export function applyTestEnv(): Record<string, string> {
  const env = loadTestEnv();
  Object.assign(process.env, env);
  return env;
}
