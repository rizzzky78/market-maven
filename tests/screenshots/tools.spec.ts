import { accountOf } from "./accounts";
import { ask, enableTool, expect, nextReply, pickSource, settle, shootReply, test, signInAs, type Page } from "./helpers";

signInAs("tools");

const running = (page: Page) => page.locator('[data-testid="tool-call"][data-status="running"]');

test("product search on the web", async ({ page, shot, viewportName }) => {
  await page.goto("/chat");
  await nextReply(page, accountOf("tools", viewportName).email, { scenario: "search", title: "Galaxy S25 Ultra worldwide" });
  await ask(page, "Find the Samsung Galaxy S25 Ultra");
  await expect(running(page)).toBeVisible();
  await shot("tools/search-running", { wait: 0 });
  await settle(page);
  await shootReply(page, shot, "tools/search-insight", 3);
  await page.getByTestId("tool-steps").getByRole("button").first().click();
  await page.getByTestId("user-message").last().scrollIntoViewIfNeeded();
  await shot("tools/search-steps-open");
  for (const name of ["Show query validation", "Show query enhancement"]) {
    await page.getByRole("button", { name }).click();
  }
  await shot("tools/search-steps-detail");
});

test("recommendations", async ({ page, shot, viewportName }) => {
  await page.goto("/chat");
  await nextReply(page, accountOf("tools", viewportName).email, { scenario: "recommend", title: "Laptop for 4K video editing" });
  await ask(page, "Recommend a laptop for 4K video editing under 40 million rupiah");
  await expect(running(page)).toBeVisible();
  await shot("tools/recommend-running", { wait: 0 });
  await settle(page);
  await shootReply(page, shot, "tools/recommend", 3);
});

test("web research", async ({ page, shot, viewportName }) => {
  await page.goto("/chat");
  await enableTool(page, "related-button");
  await nextReply(page, accountOf("tools", viewportName).email, { scenario: "research", title: "Galaxy S25 Ultra fast charging" });
  await ask(page, "Does the Galaxy S25 Ultra support 45W fast charging?");
  await settle(page);
  await shootReply(page, shot, "tools/web-research", 2);
});

test("clarifying question", async ({ page, shot, viewportName }) => {
  await page.goto("/chat");
  await nextReply(page, accountOf("tools", viewportName).email, { scenario: "inquire", title: "A new phone" });
  await ask(page, "I want a new phone");
  await settle(page);
  await shot("tools/inquiry");
  await page.getByText("Rp5.000.000 to Rp10.000.000").click();
  await page.getByLabel("Anything else?").fill("Mostly for photos and gaming");
  await shot("tools/inquiry-filled");
  await page.getByRole("button", { name: "Submit" }).click();
  await settle(page);
  await shot("tools/inquiry-answered");
  await page.reload();
  await expect(page.getByText("Answered below")).toBeVisible();
  await shot("tools/inquiry-restored");
});

test("tool failure", async ({ page, shot, viewportName }) => {
  await page.goto("/chat");
  /** This account owns none of the stored products the comparison reads. */
  await nextReply(page, accountOf("tools", viewportName).email, { scenario: "compare", title: "Two phones" });
  await ask(page, "Compare the two phones we looked at");
  await expect(page.getByTestId("error-message")).toBeVisible({ timeout: 30_000 });
  await settle(page);
  await shot("tools/tool-error");
});

test("product search on Tokopedia", async ({ page, shot, viewportName }) => {
  await page.goto("/chat");
  await pickSource(page, "Tokopedia");
  await nextReply(page, accountOf("tools", viewportName).email, { scenario: "search", title: "Galaxy S25 Ultra on Tokopedia" });
  await ask(page, "Find the Samsung Galaxy S25 Ultra on Tokopedia");
  await settle(page);
  await shootReply(page, shot, "tools/search-tokopedia", 4);
});
