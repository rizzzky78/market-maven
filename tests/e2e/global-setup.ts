import { mkdir, rm } from "node:fs/promises";
import { request, type FullConfig } from "@playwright/test";
import { JOURNAL_DIR } from "../mocks/journal";
import { MAILBOX_DIR } from "../mocks/mailbox";
import { TEST_USERS } from "../mocks/fixtures/users";
import { CAPTCHA_TOKEN, SIGNED_IN_ACCOUNTS, storageStateOf } from "./fixtures";

/**
 * Runs once the test server is up: empties the mailbox and the LLM request
 * journal and signs the seeded accounts in through Better Auth's API, saving
 * each browser state for `useAccount`. Uses `/sign-in/email` so the UI
 * specs keep the full `/sign-in/username` rate limit (5 a minute).
 */
export default async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0].use.baseURL!;
  await rm(MAILBOX_DIR, { recursive: true, force: true });
  await rm(JOURNAL_DIR, { recursive: true, force: true });
  await mkdir("tests/e2e/.auth", { recursive: true });

  for (const account of SIGNED_IN_ACCOUNTS) {
    const { email, password } = TEST_USERS[account];
    const context = await request.newContext({ baseURL });
    const response = await context.post("/api/auth/sign-in/email", {
      headers: { origin: baseURL, "x-captcha-response": CAPTCHA_TOKEN },
      data: { email, password },
    });
    if (!response.ok()) {
      throw new Error(
        `Signing in ${email} failed (${response.status()}): ${await response.text()}. Was the test database seeded?`
      );
    }
    await context.storageState({ path: storageStateOf(account) });
    await context.dispose();
  }
}
