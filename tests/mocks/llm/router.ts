import { AGENT_REPLIES, type MockReply, orchestratorReply } from "../fixtures/llm";
import { detectScenario } from "../scenarios";
import { identifyAgent } from "./agents";

/**
 * Picks the fixture reply for one model call: the agent comes from the
 * system prompt, and for the orchestrator the scenario keyword in the latest
 * user message decides between text, a tool call or an error.
 */
export function resolveReply({
  system,
  lastUserText,
}: {
  system: string;
  lastUserText: string;
}): MockReply {
  const agent = identifyAgent(system);
  if (agent === "orchestrator") return orchestratorReply(detectScenario(lastUserText));
  return AGENT_REPLIES[agent];
}

/** The reply as plain text: JSON for structured replies. */
export const replyText = (reply: Extract<MockReply, { kind: "text" | "json" }>) =>
  reply.kind === "text" ? reply.text : JSON.stringify(reply.value);
