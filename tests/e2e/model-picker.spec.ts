import { expect, sendMessage, test } from "./fixtures";
import { SEED_CONNECTION_API_KEY, SEED_IDS } from "../mocks/fixtures/catalog";
import { TEXT } from "../mocks/fixtures/llm";
import { MOCK_LLM } from "../mocks/handlers/byo-llm";
import { waitForRequest } from "../mocks/journal";

const MODEL = MOCK_LLM.openaiModels[1];

test.describe("composer model picker", { tag: "@model-picker" }, () => {
  test("sends the next message to the picked connection and model", async ({ page }) => {
    await page.goto("/chat");
    const picker = page.getByTestId("model-picker");
    await expect(picker).toContainText("Maven default");

    await picker.click();
    await page.getByTestId(`model-picker-connection-${SEED_IDS.connectionId}`).click();
    await page.getByTestId(`model-option-${MODEL}`).click();
    await expect(picker).toContainText(MODEL);

    const since = new Date().toISOString();
    await sendMessage(page, "Which phone should I buy for everyday use?");
    await expect(page.getByTestId("assistant-message").last()).toContainText(
      TEXT.orchestrator.split(". ")[0]
    );

    /** The reply came from the seeded OpenAI-compatible connection, with its key. */
    const request = await waitForRequest(
      (entry) => entry.url.endsWith("/chat/completions") && entry.model === MODEL,
      { since }
    );
    expect(request.url.startsWith(MOCK_LLM.openaiBaseURL)).toBe(true);
    expect(request.headers.authorization).toBe(`...${SEED_CONNECTION_API_KEY.slice(-4)}`);
  });

  test("keeps the pick across a reload and returns to Maven default", async ({ page }) => {
    await page.goto("/chat");
    const picker = page.getByTestId("model-picker");
    await picker.click();
    await page.getByTestId(`model-picker-connection-${SEED_IDS.connectionId}`).click();
    await page.getByTestId(`model-option-${MODEL}`).click();
    await expect(picker).toContainText(MODEL);

    await page.reload();
    await expect(picker).toContainText(MODEL);

    await picker.click();
    await page.getByTestId("model-picker-default").click();
    await expect(picker).toContainText("Maven default");
  });
});
