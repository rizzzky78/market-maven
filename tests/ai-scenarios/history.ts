/**
 * Earlier turns for multi-turn scenarios, written with the app's own
 * `mutateTool` so tool calls and results have exactly the persisted shape the
 * orchestrator reads back.
 */
import { createMutableState } from "@/app/server/orchestrator";
import { mutateTool } from "@/lib/agents/action/mutator/mutate-tool";
import { toUnifiedUserMessage } from "@/lib/agents/action/mutator/mutate-messages";
import type { MessageProperty, PayloadData } from "@/lib/types/ai";
import { DETAILS_OBJECTS, SEARCH_PRODUCTS, SEED_IDS } from "../mocks/fixtures/catalog";

type Turn =
  | { user: PayloadData }
  | { assistant: string }
  | { tool: string; args: unknown; result: unknown; reply?: string };

/** Builds a message history from turns, in order. */
export function conversation(...turns: Turn[]): MessageProperty[] {
  const state = createMutableState({ chatId: "ai-scenarios", username: "ai-scenarios", messages: [] });
  let n = 0;
  const id = () => `history-${++n}`;

  for (const turn of turns) {
    if ("user" in turn) {
      const content = JSON.stringify(toUnifiedUserMessage(turn.user));
      state.update((s) => ({ ...s, messages: [...s.messages, { id: id(), role: "user", content }] }));
    } else if ("assistant" in turn) {
      const content = turn.assistant;
      state.update((s) => ({ ...s, messages: [...s.messages, { id: id(), role: "assistant", content }] }));
    } else {
      mutateTool(state, {
        name: turn.tool,
        args: turn.args,
        result: turn.result,
        overrideAssistant: turn.reply ? { content: turn.reply } : undefined,
      });
    }
  }

  return state.get().messages;
}

/** A Tokopedia search for the Galaxy S25 Ultra with three listings, optionally with extra listings. */
export const searchTurns = (extra: object[] = []): Turn[] => [
  { user: { textInput: "Search for Samsung Galaxy S25 Ultra" } },
  {
    tool: "searchProduct",
    args: { query: "Samsung Galaxy S25 Ultra" },
    result: {
      source: "tokopedia",
      callId: SEED_IDS.searchCallId,
      object: { products: [...SEARCH_PRODUCTS, ...extra] },
    },
    reply:
      "I found 3 Samsung Galaxy S25 Ultra listings on Tokopedia, from Rp20.750.000 (Gadget Mall) to Rp23.999.000 (512GB, Samsung Official Store). Attach one to see full details.",
  },
];

/** Product details for both seeded products, so a comparison has valid callIds. */
export const detailsTurns = (): Turn[] =>
  (Object.entries(DETAILS_OBJECTS) as [string, { title: string; object: unknown }][]).flatMap(
    ([callId, details]) => [
      { user: { textInput: `Show details of ${details.title}` } },
      {
        tool: "getProductDetails",
        args: { query: details.title, callId, source: "global" },
        result: { callId, object: details.object },
        reply: `Here are the details of the ${details.title}.`,
      },
    ]
  );

/** An inquiry about a new smartphone, as `inquireUser` records it. */
export const inquiryTurns = (): Turn[] => [
  { user: { textInput: "I want to buy a smartphone" } },
  {
    tool: "inquireUser",
    args: {
      inquiry: {
        question: "What will you mostly use the new smartphone for, and what is your budget?",
        options: [
          { value: "camera", label: "Photography and video" },
          { value: "gaming", label: "Gaming" },
          { value: "battery", label: "Long battery life" },
          { value: "budget", label: "Best value under Rp5.000.000" },
        ],
        allowsInput: true,
        isMultiSelection: true,
      },
    },
    result: { data: "no-result" },
    reply: "Inquiry have been provided, please fill them in accordingly.",
  },
];

/** The two seeded detail call ids, for comparison payloads. */
export const COMPARE_PAIR = (Object.entries(DETAILS_OBJECTS) as [string, { title: string }][]).map(
  ([callId, { title }]) => ({ title, callId })
);
