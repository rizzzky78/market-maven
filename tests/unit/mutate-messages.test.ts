import { describe, expect, it } from "vitest";
import {
  compactToolResults,
  toModelMessages,
  toUnifiedUserMessage,
} from "@/lib/agents/action/mutator/mutate-messages";
import type { MessageProperty } from "@/lib/types/ai";

const toolMessage = (id: string, result: string): MessageProperty => ({
  id,
  role: "tool",
  content: [{ type: "tool-result", toolCallId: id, toolName: "searchProduct", result }],
});

describe("@chat message mapping", () => {
  it("fills every user content field, null when absent", () => {
    expect(toUnifiedUserMessage({ textInput: "hi" })).toEqual({
      text_input: "hi",
      attach_product: null,
      product_compare: null,
      inquiry_response: null,
    });
  });

  it("maps persisted tool parts to the AI SDK input/output shape and drops system messages", () => {
    const messages: MessageProperty[] = [
      { id: "s", role: "system", content: "ignored" },
      { id: "u", role: "user", content: "find a phone" },
      {
        id: "a",
        role: "assistant",
        content: [
          { type: "text", text: "Searching" },
          { type: "tool-call", toolCallId: "t1", toolName: "searchProduct", args: { query: "phone" } },
        ],
      },
      toolMessage("t1", "plain text result"),
      {
        id: "t2",
        role: "tool",
        content: [{ type: "tool-result", toolCallId: "t2", toolName: "x", result: { ok: true } }],
      },
    ];

    const mapped = toModelMessages(messages);
    expect(mapped.map((m) => m.role)).toEqual(["user", "assistant", "tool", "tool"]);
    expect(mapped[1].content).toEqual([
      { type: "text", text: "Searching" },
      { type: "tool-call", toolCallId: "t1", toolName: "searchProduct", input: { query: "phone" } },
    ]);
    expect(mapped[2].content).toEqual([
      expect.objectContaining({ output: { type: "text", value: "plain text result" } }),
    ]);
    expect(mapped[3].content).toEqual([
      expect.objectContaining({ output: { type: "json", value: { ok: true } } }),
    ]);
  });

  it("truncates all but the latest two long tool results", () => {
    const long = "x".repeat(2000);
    const compacted = compactToolResults([
      toolMessage("1", long),
      toolMessage("2", long),
      toolMessage("3", long),
    ]);
    const result = (m: MessageProperty) =>
      (m.content as { result: string }[])[0].result;

    expect(result(compacted[0])).toMatch(/^x{1500}… \[truncated older tool result/);
    expect(result(compacted[1])).toBe(long);
    expect(result(compacted[2])).toBe(long);
  });
});
