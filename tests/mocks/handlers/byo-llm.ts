import { http, HttpResponse } from "msw";
import type { MockReply } from "../fixtures/llm";
import { replyText, resolveReply } from "../llm/router";
import { chunkJson, chunkText, type SseFrame, sseResponse } from "../llm/stream";
import { INVALID_API_KEY } from "./gemini";

/**
 * Endpoints for bring-your-own connections. The host is public and HTTPS, so
 * it passes the SSRF guard (`isAllowedBaseURL`), yet never leaves the process.
 */
export const MOCK_LLM = {
  openaiBaseURL: "https://mock-llm.test/v1",
  anthropicBaseURL: "https://mock-llm.test/anthropic/v1",
  openaiModels: ["mock-gpt-4o", "mock-gpt-4o-mini"],
  anthropicModels: ["mock-claude-sonnet", "mock-claude-haiku"],
} as const;

type ContentBlock = { type?: string; text?: string };
type Content = string | ContentBlock[] | null | undefined;

const contentText = (content: Content) =>
  typeof content === "string"
    ? content
    : (content ?? []).map((block) => block.text ?? "").join("\n\n");

const tokens = (text: string) => Math.max(1, Math.ceil(text.length / 4));

const chunksOf = (reply: Extract<MockReply, { kind: "text" | "json" }>) =>
  reply.kind === "json" ? chunkJson(replyText(reply)) : chunkText(replyText(reply));

const paceOf = (reply: MockReply) => (reply.kind === "text" ? reply.pace : "normal");

type OpenAIRequest = {
  model: string;
  stream?: boolean;
  messages: { role: string; content: Content }[];
};

const openaiError = (status: number, message: string) =>
  HttpResponse.json(
    { error: { message, type: "invalid_request_error", code: status === 401 ? "invalid_api_key" : null } },
    { status }
  );

/** OpenAI-compatible `/chat/completions`, streamed and not, plus `/models`. */
const openaiHandlers = [
  http.get(`${MOCK_LLM.openaiBaseURL}/models`, ({ request }) => {
    if (request.headers.get("authorization") === `Bearer ${INVALID_API_KEY}`) {
      return openaiError(401, "Incorrect API key provided.");
    }
    return HttpResponse.json({
      object: "list",
      data: MOCK_LLM.openaiModels.map((id) => ({ id, object: "model", owned_by: "maven-test" })),
    });
  }),

  http.post(`${MOCK_LLM.openaiBaseURL}/chat/completions`, async ({ request }) => {
    if (request.headers.get("authorization") === `Bearer ${INVALID_API_KEY}`) {
      return openaiError(401, "Incorrect API key provided.");
    }

    const body = (await request.json()) as OpenAIRequest;
    const system = body.messages
      .filter((m) => m.role === "system" || m.role === "developer")
      .map((m) => contentText(m.content))
      .join("\n\n");
    const lastUser = [...body.messages].reverse().find((m) => m.role === "user");
    const reply = resolveReply({ system, lastUserText: contentText(lastUser?.content) });

    if (reply.kind === "error") return openaiError(reply.status, reply.message);

    const id = `chatcmpl-mock-${Date.now()}`;
    const created = Math.floor(Date.now() / 1000);
    const toolCall =
      reply.kind === "call"
        ? { id: `call_${Date.now()}`, type: "function", function: { name: reply.name, arguments: JSON.stringify(reply.args) } }
        : null;
    const output = toolCall ? toolCall.function.arguments : replyText(reply as Extract<MockReply, { kind: "text" | "json" }>);
    const usage = {
      prompt_tokens: tokens(JSON.stringify(body.messages)),
      completion_tokens: tokens(output),
      total_tokens: tokens(JSON.stringify(body.messages)) + tokens(output),
    };
    const finishReason = toolCall ? "tool_calls" : "stop";

    if (!body.stream) {
      return HttpResponse.json({
        id,
        object: "chat.completion",
        created,
        model: body.model,
        choices: [
          {
            index: 0,
            message: toolCall
              ? { role: "assistant", content: null, tool_calls: [toolCall] }
              : { role: "assistant", content: output },
            finish_reason: finishReason,
          },
        ],
        usage,
      });
    }

    const chunk = (delta: Record<string, unknown>, finish: string | null = null) => ({
      data: { id, object: "chat.completion.chunk", created, model: body.model, choices: [{ index: 0, delta, finish_reason: finish }] },
    });

    const frames: SseFrame[] = toolCall
      ? [chunk({ role: "assistant", tool_calls: [{ index: 0, ...toolCall }] })]
      : chunksOf(reply as Extract<MockReply, { kind: "text" | "json" }>).map((content, i) =>
          chunk(i === 0 ? { role: "assistant", content } : { content })
        );
    frames.push(chunk({}, finishReason));
    frames.push({ data: { id, object: "chat.completion.chunk", created, model: body.model, choices: [], usage } });
    frames.push({ data: "[DONE]" });

    return sseResponse(frames, paceOf(reply));
  }),
];

type AnthropicRequest = {
  model: string;
  stream?: boolean;
  system?: Content;
  messages: { role: string; content: Content }[];
  tools?: { name: string }[];
};

const anthropicError = (status: number, message: string) =>
  HttpResponse.json(
    { type: "error", error: { type: status === 401 ? "authentication_error" : "invalid_request_error", message } },
    { status }
  );

/**
 * Anthropic-compatible `/messages`, streamed and not, plus `/models`.
 * Structured output requested through the SDK's `json` tool is answered with
 * a `tool_use` block; `output_config.format` requests get JSON text.
 */
const anthropicHandlers = [
  http.get(`${MOCK_LLM.anthropicBaseURL}/models`, ({ request }) => {
    if (request.headers.get("x-api-key") === INVALID_API_KEY) {
      return anthropicError(401, "invalid x-api-key");
    }
    return HttpResponse.json({
      data: MOCK_LLM.anthropicModels.map((id) => ({ id, type: "model", display_name: id })),
      has_more: false,
    });
  }),

  http.post(`${MOCK_LLM.anthropicBaseURL}/messages`, async ({ request }) => {
    if (request.headers.get("x-api-key") === INVALID_API_KEY) {
      return anthropicError(401, "invalid x-api-key");
    }

    const body = (await request.json()) as AnthropicRequest;
    const lastUser = [...body.messages].reverse().find((m) => m.role === "user");
    const reply = resolveReply({
      system: contentText(body.system),
      lastUserText: contentText(lastUser?.content),
    });

    if (reply.kind === "error") return anthropicError(reply.status, reply.message);

    const jsonTool = reply.kind === "json" && body.tools?.some((t) => t.name === "json");
    const toolUse =
      reply.kind === "call"
        ? { name: reply.name, input: reply.args }
        : jsonTool
          ? { name: "json", input: (reply as Extract<MockReply, { kind: "json" }>).value }
          : null;
    const textReply = reply as Extract<MockReply, { kind: "text" | "json" }>;
    const output = toolUse ? JSON.stringify(toolUse.input) : replyText(textReply);
    const id = `msg_mock_${Date.now()}`;
    const usage = { input_tokens: tokens(JSON.stringify(body.messages)), output_tokens: tokens(output) };
    const stopReason = toolUse ? "tool_use" : "end_turn";
    const toolId = `toolu_mock_${Date.now()}`;

    if (!body.stream) {
      return HttpResponse.json({
        id,
        type: "message",
        role: "assistant",
        model: body.model,
        content: toolUse
          ? [{ type: "tool_use", id: toolId, ...toolUse }]
          : [{ type: "text", text: output }],
        stop_reason: stopReason,
        stop_sequence: null,
        usage,
      });
    }

    const event = (type: string, data: Record<string, unknown>): SseFrame => ({
      event: type,
      data: { type, ...data },
    });

    const frames: SseFrame[] = [
      event("message_start", {
        message: { id, type: "message", role: "assistant", model: body.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: usage.input_tokens, output_tokens: 1 } },
      }),
    ];

    if (toolUse) {
      frames.push(
        event("content_block_start", { index: 0, content_block: { type: "tool_use", id: toolId, name: toolUse.name, input: {} } }),
        ...chunkJson(output).map((partial_json) =>
          event("content_block_delta", { index: 0, delta: { type: "input_json_delta", partial_json } })
        )
      );
    } else {
      frames.push(
        event("content_block_start", { index: 0, content_block: { type: "text", text: "" } }),
        ...chunksOf(textReply).map((text) =>
          event("content_block_delta", { index: 0, delta: { type: "text_delta", text } })
        )
      );
    }

    frames.push(
      event("content_block_stop", { index: 0 }),
      event("message_delta", { delta: { stop_reason: stopReason, stop_sequence: null }, usage: { output_tokens: usage.output_tokens } }),
      event("message_stop", {})
    );

    return sseResponse(frames, paceOf(reply));
  }),
];

export const byoLlmHandlers = [...openaiHandlers, ...anthropicHandlers];
