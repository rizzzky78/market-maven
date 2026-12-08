import { createAnthropic } from "@ai-sdk/anthropic";
import { google } from "@ai-sdk/google";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { generateText, Output, streamText, tool } from "ai";
import { describe, expect, it } from "vitest";
import { orchestratorInstruction } from "@/lib/agents/constant/md/orchestrator";
import SYSTEM_INSTRUCTION from "@/lib/agents/constant/md";
import { relatedQuerySchema } from "@/lib/agents/schema/related";
import { searchProductSchema } from "@/lib/agents/schema/tool-parameters";
import { RELATED, TEXT, TOOL_CALLS, WEB_SOURCES } from "../mocks/fixtures/llm";
import { MOCK_LLM } from "../mocks/handlers/byo-llm";
import { INVALID_API_KEY } from "../mocks/handlers/gemini";
import { SCENARIO } from "../mocks/scenarios";

/**
 * Contract tests of the mock layer: the real provider SDKs must read the
 * mocked wire formats exactly as they read the real APIs.
 */
const providers = {
  gemini: () => google("gemini-2.5-flash"),
  "openai-compatible": () =>
    createOpenAICompatible({
      name: "custom",
      baseURL: MOCK_LLM.openaiBaseURL,
      apiKey: "sk-test",
      supportsStructuredOutputs: true,
    })(MOCK_LLM.openaiModels[0]),
  "anthropic-compatible": () =>
    createAnthropic({ baseURL: MOCK_LLM.anthropicBaseURL, apiKey: "sk-ant-test", name: "custom-anthropic" })(
      MOCK_LLM.anthropicModels[0]
    ),
};

describe.each(Object.entries(providers))("@chat mock %s provider", (_, model) => {
  it("streams the orchestrator text reply in several chunks", async () => {
    const result = streamText({ model: model(), instructions: orchestratorInstruction(), prompt: "hello" });
    const chunks: string[] = [];
    for await (const delta of result.textStream) chunks.push(delta);
    expect(chunks.join("")).toBe(TEXT.orchestrator);
    expect(chunks.length).toBeGreaterThan(1);
  });

  it("answers a tool scenario with a tool call", async () => {
    const result = await generateText({
      model: model(),
      instructions: orchestratorInstruction(),
      prompt: `find it ${SCENARIO.search}`,
      tools: { searchProduct: tool({ inputSchema: searchProductSchema }) },
    });
    expect(result.toolCalls).toEqual([
      expect.objectContaining({ toolName: "searchProduct", input: TOOL_CALLS.search.args }),
    ]);
  });

  it("returns structured output that matches the schema", async () => {
    const result = streamText({
      model: model(),
      instructions: SYSTEM_INSTRUCTION.RELATED_QUERY_CRAFTER,
      prompt: "[]",
      output: Output.object({ schema: relatedQuerySchema }),
    });
    for await (const _ of result.partialOutputStream) void _;
    expect(await result.output).toEqual(RELATED);
  });
});

describe("@chat mock gemini provider extras", () => {
  it("attaches grounding sources when Google Search is requested", async () => {
    const result = await generateText({
      model: google("gemini-2.5-flash"),
      instructions: SYSTEM_INSTRUCTION.PRODUCT_RESEARCHER,
      prompt: "S25 Ultra",
      tools: { google_search: google.tools.googleSearch({}) },
    });
    expect(result.sources.map((s) => (s.sourceType === "url" ? s.url : null))).toEqual(
      WEB_SOURCES.map((s) => s.url)
    );
  });

  it("rejects an invalid key like the real API", async () => {
    const { createGoogleGenerativeAI } = await import("@ai-sdk/google");
    await expect(
      generateText({
        model: createGoogleGenerativeAI({ apiKey: INVALID_API_KEY })("gemini-2.5-flash"),
        instructions: orchestratorInstruction(),
        prompt: "hello",
        maxRetries: 0,
      })
    ).rejects.toThrow(/API key not valid/);
  });

  it("fails the orchestrator call for the error scenario", async () => {
    await expect(
      generateText({ model: google("gemini-2.5-flash"), instructions: orchestratorInstruction(), prompt: SCENARIO.error, maxRetries: 0 })
    ).rejects.toThrow();
  });
});
