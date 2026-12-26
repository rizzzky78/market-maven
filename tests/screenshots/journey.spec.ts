import { TEST_USERS } from "../mocks/fixtures/users";
import { chatIdOf } from "./accounts";
import { ask, enableTool, expect, nextReply, pickSource, PRIMARY_STATE, settle, shootReply, shootScroll, test, type Page } from "./helpers";

/**
 * From a search result to details, a comparison and public links. The tool
 * fixtures read products stored for the primary account.
 */
test.use({ storageState: PRIMARY_STATE });
const { email } = TEST_USERS.primary;

/** Opens the share dialog of the latest view with that button. */
async function openShare(page: Page, buttonName: string) {
  await page.getByRole("button", { name: buttonName }).last().click();
  await expect(page.getByTestId("share-create")).toBeVisible();
}

/** Closes the share dialog, then the tooltip its button shows when it gets the focus back. */
async function closeShare(page: Page) {
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.keyboard.press("Escape");
}

/** Creates the public link of the latest view with that button. */
async function createLink(page: Page, buttonName: string) {
  await openShare(page, buttonName);
  await page.getByTestId("share-create").click();
  const link = await page.getByTestId("share-link").inputValue();
  await closeShare(page);
  return link;
}

test("search, ask about a product, details, share", async ({ page, shot }) => {
  test.slow();
  await page.goto("/chat");
  await pickSource(page, "Tokopedia");
  await nextReply(page, email, { scenario: "search", title: "Galaxy S25 Ultra research" });
  await ask(page, "Find the Samsung Galaxy S25 Ultra on Tokopedia");
  await settle(page);

  await openShare(page, "Share product search");
  await shot("share/dialog");
  await page.getByTestId("share-create").click();
  await expect(page.getByTestId("share-link")).toBeVisible();
  await shot("share/dialog-link-ready");
  const searchLink = await page.getByTestId("share-link").inputValue();
  await closeShare(page);

  await page.getByRole("button", { name: /^Ask Maven about/ }).first().click();
  await expect(page.getByRole("button", { name: "Get details" })).toBeVisible();
  await page.getByTestId("chat-input").fill("Is this one worth it for photos and long battery life?");
  await shot("journey/product-attached");
  await nextReply(page, email, { scenario: "details" });
  await page.getByTestId("send-button").click();
  await settle(page);
  await shootReply(page, shot, "journey/details-tokopedia", 4);
  const detailsLink = await createLink(page, "Share product details");

  await page.getByRole("button", { name: "Add to comparison" }).last().click();
  await expect(page.getByTestId("send-button")).toBeDisabled();
  await shot("journey/compare-one-product");

  for (const [link, name] of [[searchLink, "product-search"], [detailsLink, "product-details"]]) {
    await page.goto(link);
    await expect(page.getByTestId("shared-content")).toBeVisible();
    await shootScroll(page, shot, `share/public-${name}`, 3);
  }
});

test("details from the web with deep search", async ({ page, shot }) => {
  await page.goto("/chat");
  await enableTool(page, "search-button");
  await nextReply(page, email, { scenario: "details", title: "Galaxy S25 Ultra in depth" });
  await ask(page, "Give me the full details of the Galaxy S25 Ultra");
  await settle(page);
  await shootReply(page, shot, "journey/details-insight", 5);
  await page.getByRole("tab", { name: "Notes" }).click();
  await shot("journey/details-insight-notes");
});

test("comparison and shared chat", async ({ page, shot, viewportName }) => {
  await page.goto(`/chat/c/${chatIdOf("compare", viewportName)}`);
  const add = page.getByRole("button", { name: "Add to comparison" });
  await add.nth(0).click();
  await add.nth(1).click();
  await page.getByTestId("chat-input").fill("Which one is better for photos and battery life?");
  await shot("journey/compare-two-products");
  await nextReply(page, email, { scenario: "compare" });
  await page.getByTestId("send-button").click();
  await settle(page);
  await shootReply(page, shot, "journey/comparison", 3);
  await page.getByRole("tab", { name: "Table" }).last().click();
  await shot("journey/comparison-table");
  const comparison = await createLink(page, "Share product comparison");
  const chat = await createLink(page, "Share chat");

  for (const [link, name] of [[comparison, "comparison"], [chat, "chat"]]) {
    await page.goto(link);
    await expect(page.getByTestId("shared-content")).toBeVisible();
    await shootScroll(page, shot, `share/public-${name}`, 3);
  }
  await page.goto("/share?type=public-chat&component-id=unknown&reff-id=unknown");
  await expect(page.getByTestId("share-not-found")).toBeVisible();
  await shot("share/unavailable");
});
