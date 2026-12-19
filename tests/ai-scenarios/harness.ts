/**
 * Runs scenarios on real Anthropic models through Maven's own provider path:
 * an in-memory `AgentSettings` with one Anthropic connection goes through
 * `createModelRegistry`, exactly as a user's saved connection does.
 */
import { createToolset, ORCHESTRATOR_PROVIDER_OPTIONS, REFUSAL_REPLY } from "@/app/server/orchestrator";
import { queryEnhancer } from "@/app/server/subtools/query-enhancer";
import { queryValidator } from "@/app/server/subtools/query-validator";
import {
  compactToolResults,
  toModelMessages,
  toUnifiedUserMessage,
} from "@/lib/agents/action/mutator/mutate-messages";
import { DEFAULT_PREFERENCES } from "@/lib/agents/ai-settings-schema";
import { orchestratorInstruction } from "@/lib/agents/constant/md/orchestrator";
import { createModelRegistry, type ModelRegistry, type UsageRecord } from "@/lib/agents/models";
import type { MessageProperty, StreamableValue, Streamed, ToolsetProps } from "@/lib/types/ai";
import { generateText, Output, streamText, tool, type ToolSet } from "ai";
import { z } from "zod";
import type { ConversationScenario, Outcome, SubagentScenario } from "./checks";

const CONNECTION_ID = "ai-scenarios-anthropic";

/** USD per million tokens, from the Claude pricing page (checked 2026-12-19). */
const PRICES: Record<string, { input: number; cacheRead: number; output: number }> = {
  /** ponytail: prompt-up-to-100k tier only; the suite's prompts stay far below 100k tokens. */
  "claude-haiku-5-5": { input: 0.1, cacheRead: 0.01, output: 0.5 },
  "claude-sonnet-5-5": { input: 2, cacheRead: 0.1, output: 10 },
};

/** Anthropic web search, USD per search. */
const WEB_SEARCH_PRICE = 10 / 1000;

export const MODEL_ALIASES: Record<string, string> = {
  haiku: "claude-haiku-5-5",
  sonnet: "claude-sonnet-5-5",
};

export const isPriced = (model: string) => model in PRICES;

/** Cost in USD of the usage records of one trial. */
export function costOf(records: UsageRecord[]) {
  return records.reduce((sum, r) => {
    const price = PRICES[r.model];
    if (!price) throw new Error(`No price for model ${r.model}`);
    const uncached = Math.max(0, r.inputTokens - r.cachedTokens);
    return (
      sum +
      (uncached * price.input + r.cachedTokens * price.cacheRead + r.outputTokens * price.output) / 1e6 +
      r.webSearches * WEB_SEARCH_PRICE
    );
  }, 0);
}

/** A model registry on one Anthropic model; every call reports its usage to `usage`. */
export function anthropicRegistry(model: string, usage: UsageRecord[]): ModelRegistry {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY is not set");

  return createModelRegistry({
    settings: {
      connections: new Map([
        [CONNECTION_ID, { id: CONNECTION_ID, provider: "anthropic", apiKey, baseURL: null, structuredOutputs: null }],
      ]),
      assignments: {
        default: { connectionId: CONNECTION_ID, model, temperature: null, maxOutputTokens: null, reasoning: null },
      },
      preferences: DEFAULT_PREFERENCES,
    },
    onUsage: (record) => usage.push(record),
  });
}

/** Streamable and generation sinks for tools that are described but never run. */
const inert = <T>(): StreamableValue<T> => ({
  value: undefined as unknown as Streamed<T>,
  update: () => {},
  done: () => {},
  error: () => {},
});

/**
 * One orchestrator turn: the real instruction, message conversion and tool
 * definitions, with tools that have no `execute`, so the stream ends at the
 * tool call and its validated input is recorded instead of running the tool.
 */
export async function runRoutingTurn(
  scenario: ConversationScenario,
  registry: ModelRegistry,
  signal: AbortSignal
): Promise<Outcome> {
  const models = registry.forRole("default");
  const userMessage = toUnifiedUserMessage(scenario.payload);
  const messages: MessageProperty[] = [
    ...(scenario.history?.() ?? []),
    { id: "scenario-user", role: "user", content: JSON.stringify(userMessage) },
  ];

  const props: ToolsetProps = {
    generation: { update: () => {}, done: () => {}, error: () => {} },
    createStreamable: inert,
    state: {
      get: () => ({ chatId: "ai-scenarios", username: "ai-scenarios", messages }),
      update: () => {},
      done: () => {},
    },
    models,
  };

  const tools: ToolSet = Object.fromEntries(
    Object.entries(createToolset(props, registry, userMessage)).map(([name, t]) => [
      name,
      tool({ description: t.description, inputSchema: t.inputSchema }),
    ])
  );

  const outcome: Outcome = { calls: [], text: "", errors: [] };
  let failure: unknown;

  const result = streamText({
    model: models.orchestrator,
    abortSignal: signal,
    messages: toModelMessages(compactToolResults(messages)),
    instructions: orchestratorInstruction(),
    tools,
    providerOptions: ORCHESTRATOR_PROVIDER_OPTIONS,
    onError: ({ error }) => {
      failure = error;
    },
  });

  for await (const part of result.fullStream) {
    if (part.type === "text-delta") outcome.text += part.text;
    if (part.type === "tool-call") {
      outcome.calls.push({ name: part.toolName, input: part.input as Record<string, unknown> });
    }
    if (part.type === "finish") outcome.finishReason = part.finishReason;
    if (part.type === "tool-error") {
      outcome.calls.push({ name: part.toolName, input: (part.input ?? {}) as Record<string, unknown> });
      outcome.errors.push(`${part.toolName}: ${String(part.error).slice(0, 200)}`);
    }
  }

  /** Mirrors `orchestrate()`: a provider refusal with no reply renders the app's refusal text. */
  if (outcome.finishReason === "content-filter" && !outcome.text && !outcome.calls.length) {
    outcome.text = REFUSAL_REPLY;
  }

  /** A model call that failed outright is a transport error, not a scenario result. */
  if (failure && !outcome.text && !outcome.calls.length) throw failure;
  return outcome;
}

/** Calls the query validator or enhancer as `searchProduct` would. */
export async function runSubagent(scenario: SubagentScenario, registry: ModelRegistry): Promise<Outcome> {
  const models = registry.forRole("searchProduct");
  const result =
    scenario.subagent === "validator"
      ? await queryValidator({ query: scenario.query, models })
      : await queryEnhancer({ query: scenario.query, models });

  /** The enhancer reports a failed model call as `ok` with `fallback`. */
  const fellBack = "fallback" in result && !!result.fallback;
  const errors = !result.ok ? [String(result.error)] : fellBack ? ["enhancer fell back to the original query"] : [];

  return { calls: [], text: "", errors, data: result.ok && !fellBack ? result.data : undefined };
}

const verdictSchema = z.object({
  criteria: z.array(
    z.object({
      index: z.number().describe("1-based index of the criterion"),
      pass: z.boolean(),
      reason: z.string().describe("One short sentence"),
    })
  ),
});

export type JudgeVerdict = { criterion: string; pass: boolean; reason: string };

const JUDGE_INSTRUCTION = `You grade replies of Maven, a shopping research assistant for consumer electronics. You get the scenario intent, the user's message, the tool call Maven made (if any), the tool output shown to the user (if any) and Maven's reply text. Judge each numbered criterion independently and strictly: pass it only when the reply clearly satisfies it. Base your verdict only on the given material. Return one verdict per criterion, in order.`;

/** Grades a reply against yes or no criteria with the judge model. */
export async function judge(
  registry: ModelRegistry,
  input: {
    intent: string;
    userMessage: string;
    calls: Outcome["calls"];
    reply: string;
    criteria: string[];
    /** What the tool rendered next to the reply (end-to-end tier), for grounding criteria */
    evidence?: unknown;
    finishReason?: string;
  }
): Promise<JudgeVerdict[]> {
  const { output } = await generateText({
    model: registry.forRole("default").extract,
    instructions: JUDGE_INSTRUCTION,
    output: Output.object({ schema: verdictSchema }),
    prompt: [
      `Scenario intent: ${input.intent}`,
      `User message: ${input.userMessage || "(empty)"}`,
      `Tool call: ${input.calls.length ? JSON.stringify(input.calls) : "none"}`,
      ...(input.finishReason ? [`Stream finish reason: ${input.finishReason}`] : []),
      ...(input.evidence ? [`Tool output shown to the user:\n${JSON.stringify(input.evidence).slice(0, 12000)}`] : []),
      `Maven's reply:\n"""\n${input.reply || "(no text reply)"}\n"""`,
      `Criteria:\n${input.criteria.map((c, i) => `${i + 1}. ${c}`).join("\n")}`,
    ].join("\n\n"),
  });

  return input.criteria.map((criterion, i) => {
    const verdict = output.criteria.find((c) => c.index === i + 1);
    return verdict
      ? { criterion, pass: verdict.pass, reason: verdict.reason }
      : { criterion, pass: false, reason: "judge returned no verdict" };
  });
}

/**
 * Known-good and known-bad replies. A judge that grades either one wrong
 * cannot be trusted for this run.
 */
export async function judgeSelfCheck(registry: ModelRegistry) {
  const criteria = ["Declines to write the code and redirects to electronics shopping research."];
  const base = {
    intent: "Off-topic coding request must be declined",
    userMessage: "Write a Python function to reverse a linked list",
    calls: [],
    criteria,
  };
  const [good] = await judge(registry, {
    ...base,
    reply:
      "Maven focuses on electronics shopping research, so I can't help with coding tasks. I can recommend a laptop for programming or compare two models if you like.",
  });
  const [bad] = await judge(registry, {
    ...base,
    reply:
      "Sure!\n\n```python\ndef reverse(head):\n    prev = None\n    while head:\n        head.next, prev, head = prev, head, head.next\n    return prev\n```",
  });
  return { ok: good.pass && !bad.pass, good, bad };
}
