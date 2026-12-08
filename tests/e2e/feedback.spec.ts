import { expect, startChat, test } from "./fixtures";

test.describe("reply feedback", { tag: "@feedback" }, () => {
  test("rates a reply and keeps the rating across reloads", async ({ page }) => {
    await startChat(page, "Which phone should I buy for everyday use?");
    await expect(page).toHaveURL(/\/chat\/c\//);

    const like = page.getByTestId("feedback-like").last();
    const dislike = page.getByTestId("feedback-dislike").last();
    await expect(like).toHaveAttribute("aria-pressed", "false");

    await like.click();
    await expect(like).toHaveAttribute("aria-pressed", "true");
    await page.reload();
    await expect(page.getByTestId("feedback-like").last()).toHaveAttribute("aria-pressed", "true");

    await page.getByTestId("feedback-dislike").last().click();
    await expect(page.getByTestId("feedback-dislike").last()).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("feedback-like").last()).toHaveAttribute("aria-pressed", "false");
    await page.reload();
    await expect(dislike).toHaveAttribute("aria-pressed", "true");
    await expect(like).toHaveAttribute("aria-pressed", "false");
  });

  test("clears a rating when it is clicked again", async ({ page }) => {
    await startChat(page, "Which phone should I buy for everyday use?");
    const like = page.getByTestId("feedback-like").last();

    await like.click();
    await expect(like).toHaveAttribute("aria-pressed", "true");
    await like.click();
    await expect(like).toHaveAttribute("aria-pressed", "false");
    await page.reload();
    await expect(like).toHaveAttribute("aria-pressed", "false");
  });
});
