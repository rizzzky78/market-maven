import { expect, test, useAccount } from "./fixtures";
import { SEED_IDS } from "../mocks/fixtures/catalog";
import { TEXT } from "../mocks/fixtures/llm";

const HISTORY_TITLE = "Choosing an everyday phone";
const TOOLS_TITLE = "Galaxy S25 Ultra research";

test.describe("chat history", { tag: "@history" }, () => {
  test("lists the seeded chats in the sidebar and opens one", async ({ page }) => {
    await page.goto("/chat");
    const item = page.getByTestId("sidebar-chat-item").filter({ hasText: HISTORY_TITLE });
    await expect(item).toBeVisible();
    await expect(page.getByTestId("sidebar-chat-item").filter({ hasText: TOOLS_TITLE })).toBeVisible();

    await item.click();
    await expect(page).toHaveURL(new RegExp(`/chat/c/${SEED_IDS.historyChatId}$`));
    await expect(page.getByTestId("user-message")).toContainText("Which phone should I buy");
    await expect(page.getByTestId("assistant-message")).toContainText(TEXT.orchestrator.split(". ")[0]);
  });

  test("filters the sidebar chats by title", async ({ page }) => {
    await page.goto("/chat");
    const items = page.getByTestId("sidebar-chat-item");
    await expect(items.filter({ hasText: TOOLS_TITLE })).toBeVisible();

    await page.getByTestId("sidebar-search").fill("everyday");
    await expect(items.filter({ hasText: HISTORY_TITLE })).toBeVisible();
    await expect(items.filter({ hasText: TOOLS_TITLE })).toHaveCount(0);

    await page.getByTestId("sidebar-search").press("Escape");
    await expect(items.filter({ hasText: TOOLS_TITLE })).toBeVisible();
  });

  test("lists the seeded chats on the history page", async ({ page }) => {
    await page.goto("/history");
    await expect(page.getByTestId("history-chat-item").filter({ hasText: HISTORY_TITLE })).toBeVisible();
    await page.getByTestId("history-chat-item").filter({ hasText: TOOLS_TITLE }).click();
    await expect(page).toHaveURL(new RegExp(`/chat/c/${SEED_IDS.toolChatId}$`));
  });
});

test.describe("chat history of another user", { tag: "@history" }, () => {
  useAccount("chat");

  test("does not show someone else's chats", async ({ page }) => {
    await page.goto("/history");
    await expect(page.getByTestId("history-chat-item").filter({ hasText: HISTORY_TITLE })).toHaveCount(0);
  });
});
