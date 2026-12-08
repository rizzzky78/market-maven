import { describe, expect, it } from "vitest";
import * as md from "@/lib/agents/constant/md/orchestrator";
import SYSTEM_INSTRUCTION from "@/lib/agents/constant/md";
import { AGENT_REPLIES, TEXT, TOOL_CALLS } from "../mocks/fixtures/llm";
import { AGENT_SIGNATURES, identifyAgent } from "../mocks/llm/agents";
import { resolveReply } from "../mocks/llm/router";
import { chunkJson, chunkText } from "../mocks/llm/stream";
import { detectScenario, SCENARIO } from "../mocks/scenarios";

describe("@chat mock LLM router", () => {
  it("has a unique signature per agent and a fixture for every sub-agent", () => {
    const signatures = AGENT_SIGNATURES.map(([, sig]) => sig);
    expect(new Set(signatures).size).toBe(signatures.length);
    for (const [agent] of AGENT_SIGNATURES) {
      if (agent !== "orchestrator") expect(AGENT_REPLIES[agent]).toBeDefined();
    }
  });

  it("identifies prompts with appended grounding and preferences", () => {
    expect(identifyAgent(md.orchestratorInstruction() + "\n\n## User preferences\n- x")).toBe("orchestrator");
    expect(identifyAgent(SYSTEM_INSTRUCTION.RELATED_QUERY_CRAFTER)).toBe("relatedQuery");
    expect(identifyAgent(SYSTEM_INSTRUCTION.TITLE_CRAFTER)).toBe("title");
  });

  it("fails loudly on an unknown system prompt", () => {
    expect(() => identifyAgent("You are a brand new agent")).toThrow(/no fixture for system prompt/);
  });

  it("routes the orchestrator by the scenario keyword", () => {
    const system = md.orchestratorInstruction();
    expect(resolveReply({ system, lastUserText: "hello" })).toEqual({ kind: "text", text: TEXT.orchestrator });
    expect(resolveReply({ system, lastUserText: `find ${SCENARIO.search}` })).toEqual({ kind: "call", ...TOOL_CALLS.search });
    expect(resolveReply({ system, lastUserText: SCENARIO.error })).toMatchObject({ kind: "error", status: 400 });
    expect(detectScenario("nothing here")).toBeNull();
  });

  it("chunks text and JSON without losing characters", () => {
    expect(chunkText(TEXT.long).join("")).toBe(TEXT.long);
    const json = JSON.stringify(AGENT_REPLIES.searchExtractor);
    expect(chunkJson(json).join("")).toBe(json);
  });
});
