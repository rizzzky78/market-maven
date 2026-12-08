import { expect, startChat, test, useAccount } from "./fixtures";
import { TOOL_CALLS } from "../mocks/fixtures/llm";
import { SCENARIO } from "../mocks/scenarios";

/** Its own account: chat replies are capped at 10 a day per user. */
useAccount("tools");

/** Scenario keyword to the tool the mocked orchestrator calls for it. */
const SCENARIOS = (
  ["search", "details", "compare", "recommend", "research", "inquire"] as const
).map((name) => ({ name, keyword: SCENARIO[name], tool: TOOL_CALLS[name].name }));

test.describe("tool pipeline", { tag: "@tools" }, () => {
  for (const { name, keyword, tool } of SCENARIOS) {
    test(`runs ${tool} for the ${name} scenario`, async ({ page }) => {
      await startChat(page, `Please help me with this ${keyword}`);

      const card = page.getByTestId("tool-call").last();
      await expect(card).toHaveAttribute("data-tool", tool);
      await expect(card).toHaveAttribute("data-status", "done", { timeout: 30_000 });
      await expect(page.getByTestId("error-message")).toHaveCount(0);
    });
  }
});
