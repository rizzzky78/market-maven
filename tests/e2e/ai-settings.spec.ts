import { expect, test, type Page } from "./fixtures";
import { MOCK_LLM } from "../mocks/handlers/byo-llm";
import { INVALID_API_KEY } from "../mocks/handlers/gemini";
import { waitForRequest } from "../mocks/journal";

const LABEL = "E2E Anthropic";

/** Opens the add-connection dialog with a custom Anthropic-compatible endpoint filled in. */
async function fillAnthropicConnection(
  page: Page,
  { apiKey = "sk-ant-e2e", baseURL = MOCK_LLM.anthropicBaseURL as string } = {}
) {
  await page.goto("/chat/settings");
  await page.getByTestId("add-connection").click();
  await page.getByTestId("connection-provider").click();
  await page.getByTestId("provider-option-custom-anthropic").click();
  await page.getByTestId("connection-label").fill(LABEL);
  await page.getByTestId("connection-base-url").fill(baseURL);
  await page.getByTestId("connection-api-key").fill(apiKey);
}

test.describe("AI settings", { tag: "@ai-settings" }, () => {
  test("lists the seeded connection", async ({ page }) => {
    await page.goto("/chat/settings");
    await expect(page.getByTestId("connection-item").filter({ hasText: "Mock OpenAI" })).toBeVisible();
  });

  test("tests, adds and removes a custom Anthropic connection", async ({ page }) => {
    await fillAnthropicConnection(page);

    await page.getByTestId("connection-test").click();
    await expect(page.getByTestId("connection-tested")).toContainText(
      `${MOCK_LLM.anthropicModels.length} models available`
    );

    await page.getByTestId("connection-save").click();
    const item = page.getByTestId("connection-item").filter({ hasText: LABEL });
    await expect(item).toBeVisible();
    await expect(item).toContainText(MOCK_LLM.anthropicBaseURL);

    await item.getByTestId("connection-remove").click();
    await page.getByTestId("connection-remove-confirm").click();
    await expect(item).toHaveCount(0);
  });

  test("sends custom headers when testing a connection", async ({ page }) => {
    await fillAnthropicConnection(page);
    await page.getByTestId("connection-add-header").click();
    await page.getByTestId("connection-header-name").last().fill("X-Org-Id");
    await page.getByTestId("connection-header-value").last().fill("org-e2e-7");

    const since = new Date().toISOString();
    await page.getByTestId("connection-test").click();
    await expect(page.getByTestId("connection-tested")).toContainText(
      `${MOCK_LLM.anthropicModels.length} models available`
    );

    /** The header reached the provider (the LLM mock), with the key from the form. */
    const request = await waitForRequest(
      (entry) =>
        entry.url.startsWith(`${MOCK_LLM.anthropicBaseURL}/models`) &&
        entry.headers["x-org-id"] === "org-e2e-7",
      { since }
    );
    expect(request.headers["x-api-key"]).toBe("...-e2e");
  });

  test("reports a key the provider rejects", async ({ page }) => {
    await fillAnthropicConnection(page, { apiKey: INVALID_API_KEY });
    await page.getByTestId("connection-test").click();
    await expect(page.getByTestId("connection-error")).toContainText("rejected this API key");
  });

  test("refuses a private base URL", async ({ page }) => {
    await fillAnthropicConnection(page, { baseURL: "https://127.0.0.1/v1" });
    await page.getByTestId("connection-save").click();
    await expect(page.getByTestId("connection-error")).toContainText("public HTTPS address");
    await expect(page.getByTestId("connection-item").filter({ hasText: LABEL })).toHaveCount(0);
  });
});
