import { simulateReadableStream } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import type { LanguageModelV4StreamPart } from "@ai-sdk/provider";
import { afterAll, describe, expect, it, vi } from "vitest";
import { v4 } from "uuid";
import { prisma } from "@/database/prisma";
import { createMutableState, orchestrate } from "@/app/server/orchestrator";
import type { MavenWriter } from "@/app/server/stream-ui";
import type { ModelRegistry, Models } from "@/lib/agents/models";
import type { ViewNode } from "@/lib/types/ai";
import { TEST_USERS } from "../mocks/fixtures/users";
import { actAs } from "./session";

type Written = Parameters<MavenWriter["write"]>[0];

const FINISH: LanguageModelV4StreamPart = {
  type: "finish",
  finishReason: { unified: "stop", raw: "stop" },
  usage: {
    inputTokens: { total: 10, noCache: 10, cacheRead: 0, cacheWrite: 0 },
    outputTokens: { total: 5, text: 5, reasoning: 0 },
  },
};

const textParts = (text: string): LanguageModelV4StreamPart[] => [
  { type: "stream-start", warnings: [] },
  { type: "text-start", id: "t1" },
  ...text.split(" ").map((word, i) => ({
    type: "text-delta" as const,
    id: "t1",
    delta: i ? ` ${word}` : word,
  })),
  { type: "text-end", id: "t1" },
  FINISH,
];

const streamModel = (parts: LanguageModelV4StreamPart[]) =>
  new MockLanguageModelV4({
    doStream: async () => ({ stream: simulateReadableStream({ chunks: parts }) }),
  });

/** Every role runs on the same mock model. */
const registryOf = (model: MockLanguageModelV4, custom = false): ModelRegistry => {
  const models: Models = {
    orchestrator: model,
    reasoning: model,
    extract: model,
    light: model,
    webSearch: () => ({ tools: {}, sources: [] }) as unknown as ReturnType<Models["webSearch"]>,
    custom,
  };
  return { forRole: () => models, custom };
};

const chatIds: string[] = [];

/** Runs one orchestrator turn and returns what was streamed and the state. */
async function run(models: ModelRegistry, options: { text?: string; signal?: AbortSignal } = {}) {
  const userId = (await actAs(TEST_USERS.primary))!;
  const chatId = v4();
  chatIds.push(chatId);

  const parts: Written[] = [];
  const writer = { write: (p: Written) => parts.push(p), merge: vi.fn() } as unknown as MavenWriter;
  const state = createMutableState({ chatId, username: userId, messages: [] });

  await orchestrate({
    writer,
    state,
    payload: { textInput: options.text ?? "hello" },
    abortSignal: options.signal,
    models,
  });

  const views = parts.filter((p) => p.type === "data-view").map((p) => p.data as ViewNode[]);
  return { parts, state, finalView: views.at(-1) ?? [] };
}

afterAll(async () => {
  await prisma.chat.deleteMany({ where: { id: { in: chatIds } } });
});

describe("@chat orchestrator", () => {
  it("streams a text reply and records it in the AI state", async () => {
    const { state, finalView } = await run(registryOf(streamModel(textParts("Here is a short answer."))));

    expect(finalView.map((n) => n.component)).toEqual(["AssistantMessage"]);
    expect(finalView[0].props.content).toBe("Here is a short answer.");
    expect(state.get().messages.map((m) => m.role)).toEqual(["user", "assistant"]);
    expect(await prisma.chat.count({ where: { id: state.get().chatId } })).toBe(1);
  });

  it("shows the provider's error for a custom connection", async () => {
    const model = new MockLanguageModelV4({
      doStream: async () => {
        throw new Error("Invalid API key for mock-gpt-4o");
      },
    });
    const { finalView, state } = await run(registryOf(model, true));

    expect(finalView[0]).toMatchObject({
      component: "ErrorMessage",
      props: { errorName: "Your AI provider returned an error" },
    });
    expect(String(finalView[0].props.reason)).toContain("Invalid API key for mock-gpt-4o");
    expect(state.get().messages.map((m) => m.role)).toEqual(["user"]);
  });

  it("shows Maven's own outage message for the default models", async () => {
    const model = new MockLanguageModelV4({
      doStream: async () => {
        throw new Error("quota exceeded");
      },
    });
    const { finalView } = await run(registryOf(model));

    expect(finalView[0]).toMatchObject({
      component: "ErrorMessage",
      props: { errorName: "Maven is unavailable right now" },
    });
  });

  it("reports a tool call whose input does not validate", async () => {
    const model = streamModel([
      { type: "stream-start", warnings: [] },
      { type: "tool-call", toolCallId: "call-1", toolName: "searchProduct", input: "{}" },
      { ...FINISH, finishReason: { unified: "tool-calls", raw: "tool_calls" } } as LanguageModelV4StreamPart,
    ]);
    const { finalView } = await run(registryOf(model));

    expect(finalView[0]).toMatchObject({
      component: "ErrorMessage",
      props: { errorName: "Maven couldn't run that step" },
    });
  });

  it("keeps only the user message when the reply is stopped", async () => {
    const controller = new AbortController();
    const model = new MockLanguageModelV4({
      doStream: async () => {
        controller.abort();
        return { stream: simulateReadableStream({ chunks: textParts("never shown") }) };
      },
    });
    const { state, finalView } = await run(registryOf(model), { signal: controller.signal });

    expect(state.get().messages.map((m) => m.role)).toEqual(["user"]);
    expect(finalView.some((n) => n.component === "AssistantMessage")).toBe(false);
  });
});
