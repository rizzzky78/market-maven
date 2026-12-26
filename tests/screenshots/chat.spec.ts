import { TEXT } from "../mocks/fixtures/llm";
import { SEED_IDS } from "../mocks/fixtures/catalog";
import { accountOf, chatIdOf } from "./accounts";
import { ask, enableTool, expect, nextReply, openSidebar, settle, shootReply, test, signInAs } from "./helpers";

test.describe("new account", () => {
  signInAs("empty");

  test("empty states", async ({ page, shot, viewportName }) => {
    await page.goto("/chat");
    await shot("chat/empty");
    await page.getByTestId("model-picker").click();
    await expect(page.getByText("Connect your own model")).toBeVisible();
    await shot("chat/model-picker-no-connection");
    await page.goto("/history");
    await shot("history/empty");
    await page.goto("/chat/settings");
    await shot("settings/connections-empty");
    /** Another user's chat answers 404. */
    await page.goto(`/chat/c/${SEED_IDS.historyChatId}`);
    await shot("chat/not-found");
    if (viewportName === "mobile") {
      await page.goto("/chat");
      await openSidebar(page, viewportName);
      await shot("shell/sidebar-empty");
    }
  });
});

test.describe("conversation", () => {
  signInAs("chat");

  test("composer menus and usage", async ({ page, shot }) => {
    await page.goto("/chat");
    await page.getByTestId("composer-tools").click();
    await shot("chat/tools-menu");
    await page.keyboard.press("Escape");
    await page.getByTestId("source-select").click();
    await shot("chat/source-menu");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);
    await page.getByTestId("rate-limit").click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await shot("chat/usage-limits");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.getByTestId("chat-input").fill("I need a phone with a great camera and a battery that lasts all day. My budget is around 15 million rupiah.");
    await shot("chat/composer-typed");
  });

  test("text replies", async ({ page, shot, viewportName }) => {
    const { email } = accountOf("chat", viewportName);
    await page.goto("/chat");
    await nextReply(page, email, { scenario: "slow", title: "Phones, laptops and headphones", hold: 2000 });
    await ask(page, "Give me an overview of phones, laptops and headphones");
    await expect(page.getByTestId("user-message")).toBeVisible();
    await shot("chat/thinking", { wait: 300 });
    await expect(page.getByTestId("assistant-message")).toContainText("purpose", { timeout: 20_000 });
    await shot("chat/streaming");
    await page.getByTestId("stop-button").click();
    await settle(page);
    await shot("chat/stopped");

    await page.goto("/chat");
    await enableTool(page, "related-button");
    await nextReply(page, email, { scenario: "long", title: "Laptops for software development" });
    await ask(page, "Which laptop should I get for software development?");
    await settle(page);
    await expect(page.getByTestId("related-query").first()).toBeVisible();
    await shootReply(page, shot, "chat/reply-formatted", 3);
    await page.getByTestId("assistant-message").last().hover();
    await page.getByTestId("feedback-like").last().click();
    await expect(page.getByTestId("feedback-like").last()).toHaveAttribute("aria-pressed", "true");
    await shot("chat/feedback-like");
    await page.getByTestId("related-query").first().click();
    await settle(page);
    await expect(page.getByTestId("assistant-message").last()).toContainText(TEXT.orchestrator.slice(0, 30));
    await shot("chat/related-question-sent");
  });

  test("model error and server error", async ({ page, shot, viewportName }) => {
    const { email } = accountOf("chat", viewportName);
    await page.goto("/chat");
    await nextReply(page, email, { scenario: "error", title: "Everyday phone" });
    await ask(page, "Which phone should I buy for everyday use?");
    await expect(page.getByTestId("error-message")).toBeVisible();
    await settle(page);
    await shot("chat/model-error");

    await page.goto("/chat");
    await page.route("**/api/chat", (route) => route.fulfill({ status: 500, body: "The server could not be reached." }), { times: 1 });
    await ask(page, "Which phone should I buy for everyday use?");
    await expect(page.locator("[data-sonner-toast]").first()).toBeVisible();
    await shot("chat/request-failed-toast");
  });
});

test.describe("limits", () => {
  test.describe("conversation", () => {
    signInAs("limit");
    test("conversation limit", async ({ page, shot, viewportName }) => {
      await page.goto(`/chat/c/${chatIdOf("limit", viewportName)}`);
      await expect(page.getByTestId("rate-limit")).toBeVisible();
      await page.waitForTimeout(1500);
      await ask(page, "One more question about laptops");
      await expect(page.locator("[data-sonner-toast]").first()).toContainText("Conversation length limit");
      await shot("chat/conversation-limit-toast");
      await page.getByTestId("rate-limit").click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await shot("chat/conversation-limit-dialog");
    });
  });

  test.describe("daily", () => {
    signInAs("daily");
    test("daily limit", async ({ page, shot }) => {
      await page.goto("/chat");
      const toast = page.locator("[data-sonner-toast]").first();
      for (let i = 0; i < 16; i++) {
        if (i > 0 && i % 6 === 0) await page.goto("/chat");
        await expect(page.getByTestId("rate-limit")).toBeVisible();
        await ask(page, "Which phone should I buy for everyday use?");
        await page.waitForTimeout(500);
        if (await toast.isVisible()) break;
        await settle(page);
        await page.waitForTimeout(600);
      }
      await expect(toast).toContainText("Daily request limit");
      await shot("chat/daily-limit-toast");
      await page.getByTestId("rate-limit").click();
      await shot("chat/daily-limit-dialog");
    });
  });
});
