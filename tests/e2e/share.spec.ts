import { expect, test } from "./fixtures";
import { SEED_IDS } from "../mocks/fixtures/catalog";
import { TEXT } from "../mocks/fixtures/llm";

const seededShareURL = `/share?type=public-chat&component-id=${SEED_IDS.historyChatId}&reff-id=${SEED_IDS.shareReferenceId}`;
const firstSentence = TEXT.orchestrator.split(". ")[0];

test.describe("sharing", { tag: "@share" }, () => {
  test("creates a public link for a chat", async ({ page }) => {
    await page.goto(`/chat/c/${SEED_IDS.historyChatId}`);
    await page.getByTestId("share-button").click();
    await page.getByTestId("share-create").click();

    const link = page.getByTestId("share-link");
    await expect(link).toHaveValue(/\/share\?type=public-chat&component-id=/);
    await expect(link).toHaveValue(new RegExp(SEED_IDS.historyChatId));
  });

  test("shows a shared chat to a signed-out visitor", async ({ browser }) => {
    const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await context.newPage();
    await page.goto(seededShareURL);

    await expect(page.getByTestId("share-banner")).toBeVisible();
    await expect(page.getByTestId("assistant-message")).toContainText(firstSentence);
    await context.close();
  });

  test("shows not found for an unknown share", async ({ page }) => {
    await page.goto(seededShareURL.replace(SEED_IDS.shareReferenceId, "unknownshare0001"));
    await expect(page.getByTestId("share-not-found")).toBeVisible();
  });
});
