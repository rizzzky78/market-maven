import { expect, sendMessage, startChat, test, useAccount } from "./fixtures";
import { RELATED, TEXT } from "../mocks/fixtures/llm";
import { SCENARIO } from "../mocks/scenarios";

/** Its own account: chat replies are capped at 10 a day per user. */
useAccount("chat");

const firstSentence = (text: string) => text.split(". ")[0];

test.describe("chat", { tag: "@chat" }, () => {
  test("streams a reply and moves the new chat to its own URL", async ({ page }) => {
    await startChat(page, "Which phone should I buy for everyday use?");

    await expect(page.getByTestId("assistant-message").last()).toContainText(
      firstSentence(TEXT.orchestrator)
    );
    await expect(page).toHaveURL(/\/chat\/c\/[0-9a-f-]{36}$/);
  });

  test("keeps the conversation after a reload", async ({ page }) => {
    await startChat(page, "Which phone should I buy for everyday use?");
    await expect(page).toHaveURL(/\/chat\/c\//);

    await page.reload();
    await expect(page.getByTestId("user-message")).toHaveCount(1);
    await expect(page.getByTestId("assistant-message")).toContainText(
      firstSentence(TEXT.orchestrator)
    );
  });

  test("suggests related questions and sends one on click", async ({ page }) => {
    await page.goto("/chat");
    /** Search, Related and Source live in the composer "+" menu; picking an item closes it. */
    await page.getByTestId("composer-tools").click();
    const related = page.getByTestId("related-button");
    if ((await related.getAttribute("aria-checked")) !== "true") {
      await related.click();
      await page.getByTestId("composer-tools").click();
    }
    await expect(related).toHaveAttribute("aria-checked", "true");
    await page.keyboard.press("Escape");

    await sendMessage(page, "Which phone should I buy for everyday use?");
    await expect(page.getByTestId("related-query")).toHaveCount(RELATED.items.length);

    await page.getByTestId("related-query").first().click();
    await expect(page.getByTestId("user-message")).toHaveCount(2);
    await expect(page.getByTestId("user-message").last()).toContainText(RELATED.items[0].query);
  });

  test("shows an error card when the model fails", async ({ page }) => {
    await startChat(page, `Hello there ${SCENARIO.error}`);
    await expect(page.getByTestId("error-message")).toContainText("Maven is unavailable right now");
  });

  test("stops a reply that is still streaming", async ({ page }) => {
    await page.goto("/chat");
    await page.getByTestId("chat-input").fill(`Tell me a long story ${SCENARIO.slow}`);
    await page.getByTestId("send-button").click();

    await expect(page.getByTestId("assistant-message")).toBeVisible({ timeout: 20_000 });
    await page.getByTestId("stop-button").click();
    await expect(page.getByTestId("send-button")).toBeVisible();
    await expect(page.getByTestId("assistant-message")).not.toContainText("finally ends on its own");
  });
});
