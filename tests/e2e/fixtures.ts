import { test as base, expect, type Page } from "@playwright/test";
import { PIXEL_PNG } from "../mocks/fixtures/catalog";
import { TEST_USERS } from "../mocks/fixtures/users";

export type Account = keyof typeof TEST_USERS;

/** Signed-in browser state of each seeded account, written by global-setup.ts. */
export const storageStateOf = (account: Account) => `tests/e2e/.auth/${account}.json`;

/** Accounts global-setup.ts signs in; `other` only signs in through the UI. */
export const SIGNED_IN_ACCOUNTS: Account[] = ["primary", "chat", "tools"];

/** Accepted by the Turnstile mock in the server (any token passes with the `1x` test secret). */
export const CAPTCHA_TOKEN = "XXXX.DUMMY.TOKEN.XXXX";

/**
 * Stands in for Cloudflare's widget script: renders nothing and hands the
 * form a token, as the real widget does with the always-pass test site key.
 */
const TURNSTILE_STUB = `
window.__turnstileWidgets = {};
window.turnstile = {
  render(container, options) {
    const id = "ts-" + Math.random().toString(36).slice(2);
    window.__turnstileWidgets[id] = options;
    setTimeout(() => options.callback && options.callback(${JSON.stringify(CAPTCHA_TOKEN)}), 50);
    return id;
  },
  reset(id) {
    const options = window.__turnstileWidgets[id];
    if (options) setTimeout(() => options.callback && options.callback(${JSON.stringify(CAPTCHA_TOKEN)}), 50);
  },
  remove(id) {
    delete window.__turnstileWidgets[id];
  },
};`;

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);
const IMAGE_HOSTS = new Set([
  "images.tokopedia.net",
  "images.unsplash.com",
  "service.firecrawl.dev",
  "res.cloudinary.com",
]);

/**
 * Every spec's browser talks only to the test server: the Turnstile script
 * is stubbed, remote images get a 1x1 PNG and any other external request is
 * aborted, so a spec never depends on (or calls) a real service.
 */
export const test = base.extend<{ externalRequests: void }>({
  externalRequests: [
    async ({ context }, use) => {
      await context.route(
        (url) => !LOCAL_HOSTS.has(url.hostname),
        (route) => {
          const url = new URL(route.request().url());
          if (url.hostname === "challenges.cloudflare.com") {
            return route.fulfill({ contentType: "text/javascript", body: TURNSTILE_STUB });
          }
          if (IMAGE_HOSTS.has(url.hostname)) {
            return route.fulfill({ contentType: "image/png", body: Buffer.from(PIXEL_PNG) });
          }
          return route.abort("blockedbyclient");
        }
      );
      await use();
    },
    { auto: true },
  ],
});

export { expect };
export type { Page };

/** Runs the specs of the current file as the given seeded account. */
export const useAccount = (account: Account) =>
  test.use({ storageState: storageStateOf(account) });

/** Runs the specs of the current file signed out. */
export const useSignedOut = () => test.use({ storageState: { cookies: [], origins: [] } });

/** Opens a new chat, sends one message and waits until the reply settles. */
export async function startChat(page: Page, text: string) {
  await page.goto("/chat");
  await sendMessage(page, text);
}

/** Sends a message in the open chat and waits until the reply settles. */
export async function sendMessage(page: Page, text: string) {
  await page.getByTestId("chat-input").fill(text);
  const turns = await page.getByTestId("user-message").count();
  await page.getByTestId("send-button").click();
  await expect(page.getByTestId("user-message")).toHaveCount(turns + 1);
  await expect(page.getByTestId(/^(assistant-message|error-message|tool-call)$/).last()).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.getByTestId("stop-button")).toHaveCount(0, { timeout: 30_000 });
  await expect(page.getByTestId("send-button")).toBeVisible();
}
