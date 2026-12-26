import { execSync } from "node:child_process";
import path from "node:path";
import { Client } from "pg";
import { loadTestEnv } from "../../scripts/test/env";
import { expect, test as base, type Page } from "../e2e/fixtures";
import { SCENARIO, type ScenarioName } from "../mocks/scenarios";
import { stateOf, type Role, type Viewport } from "./accounts";
import { illustrationFor } from "./illustrations";

export { expect };
export type { Page };

export const PRIMARY_STATE = "tests/e2e/.auth/shots-primary.json";

/** `screenshot/<last commit>`: each version of the UI keeps its own set. */
const OUTPUT = path.join("screenshot", execSync("git rev-parse --short HEAD").toString().trim());

type Fixtures = { viewportName: Viewport; pictures: void; shot: Shot };
/** `wait` lets animations end first; 0 catches a state that is about to change. */
type Shot = (name: string, options?: { wait?: number }) => Promise<void>;

/**
 * The end-to-end fixtures (stubbed captcha, no external requests) with drawn
 * product pictures and `shot("area/name")`, which saves the viewport.
 */
export const test = base.extend<Fixtures>({
  viewportName: async ({}, provide, info) => provide(info.project.name as Viewport),
  /** One address per test, so the per-IP sign-in limits never mix. */
  extraHTTPHeaders: async ({}, provide) => {
    const octet = () => 1 + Math.floor(Math.random() * 250);
    await provide({ "x-forwarded-for": `10.${octet()}.${octet()}.${octet()}` });
  },
  pictures: [
    async ({ context }, provide) => {
      await context.route(/_next\/image|tokopedia\.net|firecrawl\.dev|youtube\.com/, (route) => {
        const url = route.request().url();
        const svg = illustrationFor(url);
        if (!svg) return route.fallback();
        return url.includes("/embed/")
          ? route.fulfill({ contentType: "text/html", body: `<body style="margin:0;background:#20242c;display:grid;place-items:center;height:100vh">${svg}</body>` })
          : route.fulfill({ contentType: "image/svg+xml", body: svg });
      });
      await provide();
    },
    { auto: true },
  ],
  shot: async ({ page, viewportName }, provide) => {
    await provide(async (name, { wait = 700 } = {}) => {
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(wait);
      await hideScenarioComments(page);
      await page.screenshot({
        path: path.join(OUTPUT, viewportName, `${name}.png`),
        /** CSS pixels on the 2K desktop, device pixels on the phone. */
        scale: "device",
        caret: "hide",
      });
    });
  },
});

/** The comparison view quotes the raw question, scenario comment included. */
const hideScenarioComments = (page: Page) =>
  page.evaluate(() => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.nodeValue?.includes("<!-- e2e-")) node.nodeValue = node.nodeValue.replace(/\s*<!-- e2e-[a-z]+ -->/g, "");
    }
  });

/** Signs the tests of a spec file in as its own account for the viewport. */
export const signInAs = (role: Role) =>
  test.use({
    storageState: async ({ viewportName }, provide) => provide(stateOf(role, viewportName)),
  } as Parameters<typeof test.use>[0]);

async function sql(text: string, values: unknown[]) {
  const client = new Client({ connectionString: loadTestEnv().DATABASE_URL });
  await client.connect();
  try {
    await client.query(text, values);
  } finally {
    await client.end();
  }
}

/**
 * Prepares the next message: the scenario keyword the mock model looks for
 * travels in an HTML comment added on the way to the server, so the composer
 * and the conversation only ever show the plain question. The chat row is
 * created with its title first, which the app then keeps. `hold` delays the
 * request by that many ms, to show the state before the first word.
 */
export async function nextReply(page: Page, email: string, { scenario, title, hold = 0 }: { scenario?: ScenarioName; title?: string; hold?: number }) {
  await page.route(
    "**/api/chat",
    async (route) => {
      const body = route.request().postDataJSON();
      if (title) {
        await sql(
          `INSERT INTO chats (id, user_id, title, updated_at)
           SELECT $1, id, $2, now() FROM users WHERE email = $3 ON CONFLICT (id) DO NOTHING`,
          [body.chatId, title, email]
        );
      }
      if (scenario) body.payload.textInput = `${body.payload.textInput ?? ""} <!-- ${SCENARIO[scenario]} -->`;
      await page.waitForTimeout(hold);
      await route.continue({ postData: JSON.stringify(body) });
    },
    { times: 1 }
  );
}

export async function ask(page: Page, text: string) {
  await page.getByTestId("chat-input").fill(text);
  await page.getByTestId("send-button").click();
}

/** Waits until the running reply has ended. */
export async function settle(page: Page) {
  await expect(page.getByTestId("user-message").last()).toBeVisible();
  await page.waitForTimeout(400);
  await expect(page.getByTestId("stop-button")).toHaveCount(0, { timeout: 60_000 });
  await page.waitForTimeout(1200);
}

/** Picks where product answers come from. */
export async function pickSource(page: Page, name: "Insight" | "Tokopedia" | "Shopee") {
  await page.getByTestId("source-select").click();
  await page.getByRole("menuitemradio", { name: new RegExp(name) }).click();
}

export async function enableTool(page: Page, testId: "search-button" | "related-button") {
  await page.getByTestId("composer-tools").click();
  await page.getByTestId(testId).click();
  await expect(page.getByRole("menu")).toHaveCount(0);
}

/**
 * Saves the conversation from the last question to its end, one viewport at
 * a time: `name-1`, `name-2` and so on, at most `max`.
 */
export async function shootReply(page: Page, shot: Shot, name: string, max = 4) {
  await page.getByTestId("user-message").last().evaluate((el) => el.scrollIntoView({ block: "start" }));
  await shootScroll(page, shot, name, max, '[data-testid="chat-messages"]');
}

/** Saves a scrolling page (or the scroll container around `inside`) in viewport steps. */
export async function shootScroll(page: Page, shot: Shot, name: string, max = 4, inside?: string) {
  for (let step = 1; step <= max; step++) {
    await shot(`${name}-${step}`);
    const moved = await page.evaluate((selector) => {
      const box = selector
        ? document.querySelector(selector)!.parentElement!
        : (document.scrollingElement as HTMLElement);
      const before = box.scrollTop;
      box.scrollTo({ top: before + box.clientHeight * 0.85, behavior: "instant" });
      return box.scrollTop - before;
    }, inside);
    if (moved < 80) return;
  }
}

/** Opens the sidebar sheet on the phone; the desktop sidebar is always open. */
export async function openSidebar(page: Page, viewport: Viewport) {
  if (viewport === "mobile") await page.getByTestId("toggle-sidebar").first().click();
  await expect(page.getByTestId("user-profile")).toBeVisible();
}
