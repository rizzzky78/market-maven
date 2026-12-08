import { expect, sendMessage, test, useAccount, type Page } from "./fixtures";
import { SEED_IDS } from "../mocks/fixtures/catalog";
import { SCENARIO } from "../mocks/scenarios";

/** Same breakpoint as the app's sidebar: below it the sidebar is a sheet. */
const MOBILE_MAX_WIDTH = 768;
const HISTORY_TITLE = "Choosing an everyday phone";

const isMobile = (page: Page) => (page.viewportSize()?.width ?? 1280) < MOBILE_MAX_WIDTH;

/** Asserts the element is visible and inside the viewport horizontally. */
async function expectInViewport(page: Page, testId: string) {
  const locator = page.getByTestId(testId);
  await expect(locator).toBeVisible();
  const box = (await locator.boundingBox())!;
  const width = page.viewportSize()!.width;
  expect(box.x, `${testId} left edge`).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width, `${testId} right edge`).toBeLessThanOrEqual(width);
}

test.describe("layout per viewport", { tag: "@responsive" }, () => {
  test("keeps the composer inside the viewport", async ({ page }) => {
    await page.goto("/chat");
    await expectInViewport(page, "chat-input");
    await expectInViewport(page, "send-button");
    await expectInViewport(page, "composer-tools");
    await expectInViewport(page, "model-picker");

    /** No horizontal scrolling at any width. */
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("shows the chat list in the sidebar, as a sheet on mobile", async ({ page }) => {
    await page.goto("/chat");
    const item = page.getByTestId("sidebar-chat-item").filter({ hasText: HISTORY_TITLE });

    if (isMobile(page)) {
      await expect(item).toBeHidden();
      await page.getByTestId("toggle-sidebar").click();
    }
    await expect(item).toBeVisible();

    await item.click();
    await expect(page).toHaveURL(new RegExp(`/chat/c/${SEED_IDS.historyChatId}$`));
    if (isMobile(page)) await expect(item).toBeHidden();
    await expectInViewport(page, "chat-input");
  });

  test("offers scroll to latest only away from the bottom", async ({ page }) => {
    await page.goto(`/chat/c/${SEED_IDS.longChatId}`);
    await expect(page.getByTestId("assistant-message")).toHaveCount(3);
    const button = page.getByTestId("scroll-to-latest");
    await expect(button).toHaveAttribute("aria-hidden", "true");

    await page.getByTestId("chat-messages").hover();
    await page.mouse.wheel(0, -20_000);
    await expect(button).toHaveAttribute("aria-hidden", "false");
    await expect(button).toBeVisible();

    await button.click();
    await expect(button).toHaveAttribute("aria-hidden", "true");
    await expect(page.getByTestId("assistant-message").last()).toBeInViewport();
  });
});

test.describe("reply motion", { tag: "@responsive" }, () => {
  /** Sends replies: its own account keeps the primary one under the daily limit. */
  useAccount("chat");

  /**
   * GSAP enter tweens write inline transforms on the streamed blocks. A
   * MutationObserver installed before the app loads counts every inline
   * transform written inside the message list while a long reply streams.
   */
  test("animates a streamed reply unless reduced motion is set", async ({ page }, testInfo) => {
    const reduced = testInfo.project.name === "reduced-motion";
    test.skip(
      !reduced && testInfo.project.name !== "chromium",
      "motion is checked on desktop with and without reduced motion"
    );

    await page.addInitScript(() => {
      const w = window as unknown as { __transforms: string[] };
      w.__transforms = [];
      new MutationObserver((records) => {
        for (const record of records) {
          const el = record.target as HTMLElement;
          const transform = el.style?.transform;
          if (transform && transform !== "none" && el.closest('[data-testid="chat-messages"]')) {
            w.__transforms.push(transform);
          }
        }
      }).observe(document, { attributes: true, attributeFilter: ["style"], subtree: true });
    });

    await page.goto("/chat");
    await sendMessage(page, `Help me pick a laptop ${SCENARIO.long}`);
    const transforms = await page.evaluate(
      () => (window as unknown as { __transforms: string[] }).__transforms
    );

    if (reduced) expect(transforms, "inline transforms with reduced motion").toEqual([]);
    else expect(transforms.length, "inline transforms while streaming").toBeGreaterThan(0);
  });
});
