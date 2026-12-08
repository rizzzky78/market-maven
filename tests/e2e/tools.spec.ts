import { expect, startChat, test, useAccount, type Page } from "./fixtures";
import { TOOL_CALLS } from "../mocks/fixtures/llm";
import { SCENARIO } from "../mocks/scenarios";

type ScenarioName = keyof typeof TOOL_CALLS;

/** Sends the scenario and checks its tool card ends done without an error card. */
async function runScenario(page: Page, name: ScenarioName) {
  await startChat(page, `Please help me with this ${SCENARIO[name]}`);

  const card = page.getByTestId("tool-call").last();
  await expect(card).toHaveAttribute("data-tool", TOOL_CALLS[name].name);
  await expect(card).toHaveAttribute("data-status", "done", { timeout: 30_000 });
  await expect(page.getByTestId("error-message")).toHaveCount(0);
}

test.describe("tool pipeline", { tag: "@tools" }, () => {
  /** Its own account: chat replies are capped at 10 a day per user. */
  useAccount("tools");

  for (const name of ["search", "recommend", "research", "inquire"] as const) {
    test(`runs ${TOOL_CALLS[name].name} for the ${name} scenario`, async ({ page }) => {
      await runScenario(page, name);
    });
  }
});

test.describe("tool pipeline on stored products", { tag: "@tools" }, () => {
  /**
   * Details and comparison read the search and details objects the seed
   * stored for the primary account; stored objects are only readable by
   * their owner.
   */
  useAccount("primary");

  for (const name of ["details", "compare"] as const) {
    test(`runs ${TOOL_CALLS[name].name} for the ${name} scenario`, async ({ page }) => {
      await runScenario(page, name);
    });
  }
});
