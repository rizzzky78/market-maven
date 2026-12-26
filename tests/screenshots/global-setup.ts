import { execSync } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { request, type FullConfig } from "@playwright/test";
import { loadTestEnv } from "../../scripts/test/env";
import { CAPTCHA_TOKEN } from "../e2e/fixtures";
import { TEST_USERS } from "../mocks/fixtures/users";
import { accountOf, ROLES, stateOf, VIEWPORTS } from "./accounts";
import { PRIMARY_STATE } from "./helpers";

/** Seeds the test database and signs every screenshot account in through the API. */
export default async function globalSetup(config: FullConfig) {
  const env = { ...process.env, ...loadTestEnv() };
  for (const command of ["bunx prisma migrate deploy", "bun prisma/seed.ts", "bun tests/screenshots/seed.ts"]) {
    execSync(command, { env, stdio: "inherit" });
  }

  const baseURL = config.projects[0].use.baseURL!;
  await mkdir("tests/e2e/.auth", { recursive: true });
  const logins = [
    { ...TEST_USERS.primary, path: PRIMARY_STATE },
    ...VIEWPORTS.flatMap((viewport) =>
      ROLES.map((role) => ({ ...accountOf(role, viewport), path: stateOf(role, viewport) }))
    ),
  ];
  for (const [index, { email, password, path }] of logins.entries()) {
    const context = await request.newContext({ baseURL });
    const response = await context.post("/api/auth/sign-in/email", {
      /** One address per login: password sign-in is limited to 5 a minute per IP. */
      headers: { origin: baseURL, "x-captcha-response": CAPTCHA_TOKEN, "x-forwarded-for": `10.0.0.${index + 1}` },
      data: { email, password },
    });
    if (!response.ok()) throw new Error(`Signing in ${email} failed: ${await response.text()}`);
    await context.storageState({ path });
    await context.dispose();
  }
}
