import { MOCK_LLM } from "../mocks/handlers/byo-llm";
import { INVALID_API_KEY } from "../mocks/handlers/gemini";
import { expect, openSidebar, shootScroll, test, signInAs, type Page } from "./helpers";

signInAs("settings");

const SECTIONS = ["connections", "models", "behavior", "analysis", "appearance", "usage", "account"];

/** Brings a settings section to the top of the page. */
const goTo = (page: Page, id: string) =>
  page.evaluate((target) => document.getElementById(target)!.scrollIntoView({ block: "start", behavior: "instant" }), id);

test("every section", async ({ page, shot }) => {
  await page.goto("/chat/settings");
  await expect(page.getByTestId("connection-item").first()).toBeVisible();
  for (const id of SECTIONS) {
    await goTo(page, id);
    await shot(`settings/${id}`);
  }
  await goTo(page, "usage");
  await page.getByRole("button", { name: "90 days" }).click();
  await expect(page.getByRole("button", { name: "90 days" })).toHaveAttribute("aria-pressed", "true");
  await shot("settings/usage-90-days");
  await page.getByRole("button", { name: "Clear history" }).click();
  await shot("settings/usage-clear-confirm");
  await page.getByRole("button", { name: "Cancel" }).click();
  await page.getByRole("button", { name: "Delete account" }).click();
  await page.getByLabel("Password").fill("not-the-password-1");
  await page.getByRole("button", { name: "Delete permanently" }).click();
  await expect(page.getByRole("alertdialog").getByRole("alert")).toBeVisible();
  await shot("settings/account-delete-confirm");
});

test("connections", async ({ page, shot }) => {
  await page.goto("/chat/settings");
  await page.getByTestId("add-connection").click();
  await shot("settings/connection-dialog");
  await page.getByTestId("connection-provider").click();
  await shot("settings/connection-providers");
  await page.getByTestId("provider-option-custom-anthropic").click();
  await page.getByTestId("connection-label").fill("Research models");
  await page.getByTestId("connection-base-url").fill(MOCK_LLM.anthropicBaseURL);
  await page.getByTestId("connection-api-key").fill(INVALID_API_KEY);
  await page.getByTestId("connection-test").click();
  await expect(page.getByTestId("connection-error")).toBeVisible();
  await shot("settings/connection-key-rejected");
  await page.getByTestId("connection-base-url").fill("https://127.0.0.1/v1");
  await page.getByTestId("connection-save").click();
  await expect(page.getByTestId("connection-error")).toContainText("public HTTPS");
  await shot("settings/connection-private-url");
  await page.getByTestId("connection-base-url").fill(MOCK_LLM.anthropicBaseURL);
  await page.getByTestId("connection-api-key").fill("sk-ant-fixture-key");
  await page.getByTestId("connection-add-header").click();
  await page.getByTestId("connection-header-name").last().fill("X-Org-Id");
  await page.getByTestId("connection-header-value").last().fill("org-fixture");
  await page.getByTestId("connection-test").click();
  await expect(page.getByTestId("connection-tested")).toBeVisible();
  await shot("settings/connection-tested");
  await page.getByTestId("connection-save").click();
  const added = page.getByTestId("connection-item").filter({ hasText: "Research models" });
  await expect(added).toBeVisible();
  await shot("settings/connection-added");
  await added.getByTestId("connection-remove").click();
  await shot("settings/connection-remove-confirm");
  await page.getByTestId("connection-remove-confirm").click();
  await expect(added).toHaveCount(0);
});

test("assign a model and save preferences", async ({ page, shot }) => {
  await page.goto("/chat/settings");
  const row = page.getByRole("form", { name: "Comparison" });
  await row.getByLabel("Connection").click();
  await page.getByRole("option", { name: "Team gateway" }).click();
  await row.getByLabel("Model", { exact: true }).fill(MOCK_LLM.openaiModels[0]);
  await row.getByRole("button", { name: "Generation parameters" }).click();
  await row.scrollIntoViewIfNeeded();
  await shot("settings/model-assignment-unsaved");
  await row.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Comparison model saved")).toBeVisible();
  await shot("settings/model-assignment-saved");
});

test("model picker, history, sidebar and account menu", async ({ page, shot, viewportName }) => {
  await page.goto("/chat");
  await page.getByTestId("model-picker").click();
  await shot("chat/model-picker");
  await page.getByRole("menuitem", { name: /Team gateway/ }).click();
  await expect(page.getByTestId(`model-option-${MOCK_LLM.openaiModels[0]}`)).toBeVisible();
  await shot("chat/model-picker-models");
  await page.getByTestId(`model-option-${MOCK_LLM.openaiModels[0]}`).click();
  await shot("chat/model-picked");

  await page.goto("/history");
  await shootScroll(page, shot, "history/list", 2);

  await page.goto("/chat");
  await openSidebar(page, viewportName);
  await shot("shell/sidebar");
  await page.getByTestId("sidebar-search").fill("galaxy");
  await shot("shell/sidebar-search");
  await page.getByTestId("sidebar-search").fill("television");
  await shot("shell/sidebar-search-empty");
  await page.getByTestId("sidebar-search").fill("");
  await page.getByTestId("user-profile").click();
  await shot("shell/account-menu");
  if (viewportName === "desktop") {
    await page.getByTestId("appearance-menu").click();
    await expect(page.getByTestId("theme-menu")).toBeVisible();
    await shot("shell/appearance-menu");
    await page.goto("/chat");
    await page.getByTestId("toggle-sidebar").first().click();
    await shot("shell/sidebar-collapsed");
  }
});

test("guided tour", async ({ page, shot, viewportName }) => {
  test.skip(viewportName === "mobile", "The tour is offered on desktop only");
  await page.goto("/chat");
  await page.getByTestId("start-tour-button").click();
  for (let step = 1; step <= 14; step++) {
    await expect(page.getByText(`Step ${step} of 14`)).toBeVisible();
    await shot(`tour/step-${String(step).padStart(2, "0")}`);
    await page.locator(".driver-popover-next-btn").click();
  }
});

test("theme sets", async ({ page, shot, viewportName }) => {
  const sets = {
    light: ["paper", "linen", "sage", "mist", "rosewood"],
    dark: ["graphite", "midnight", "forest", "espresso", "ink"],
  };
  for (const [scheme, ids] of Object.entries(sets)) {
    for (const id of ids) {
      await page.goto("/chat");
      await page.evaluate(
        ([mode, palette]) => {
          localStorage.setItem("theme", mode);
          localStorage.setItem(`maven:palette:${mode}`, palette);
        },
        [scheme, id]
      );
      await page.goto(`/chat/c/b0000000-0000-4000-8${viewportName === "desktop" ? "1" : "2"}00-000000000000`);
      await expect(page.getByTestId("assistant-message")).toBeVisible();
      await shot(`theme/${scheme}-${id}`);
    }
  }
});
