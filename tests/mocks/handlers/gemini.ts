import { http, HttpResponse } from "msw";
import { type MockReply, WEB_SOURCES } from "../fixtures/llm";
import { replyText, resolveReply } from "../llm/router";
import { chunkJson, chunkText, type SseFrame, sseResponse } from "../llm/stream";

const BASE = "https://generativelanguage.googleapis.com/v1beta";

/** Key the mock rejects, to exercise invalid-key handling. */
export const INVALID_API_KEY = "invalid-key";

type GeminiPart = { text?: string };

type GeminiRequest = {
  contents?: { role: string; parts?: GeminiPart[] }[];
  systemInstruction?: { parts?: GeminiPart[] };
  tools?: Record<string, unknown>[];
};

const partsText = (parts: GeminiPart[] = []) =>
  parts.map((part) => part.text ?? "").join("\n\n");

const tokens = (text: string) => Math.max(1, Math.ceil(text.length / 4));

/** Search grounding the real API attaches when Google Search ran. */
const groundingMetadata = {
  webSearchQueries: ["samsung galaxy s25 ultra"],
  groundingChunks: WEB_SOURCES.map(({ url, title }) => ({ web: { uri: url, title } })),
};

const googleError = (status: number, message: string) =>
  HttpResponse.json(
    {
      error: {
        code: status,
        message,
        status: status === 400 ? "INVALID_ARGUMENT" : "INTERNAL",
      },
    },
    { status }
  );

/**
 * Gemini `generateContent` and `streamGenerateContent?alt=sse`. Text replies
 * stream as word groups, structured replies as JSON slices, tool calls as one
 * `functionCall` part. Requests carrying the `googleSearch` tool get
 * grounding sources on the last chunk.
 */
const generate = http.post(
  /^https:\/\/generativelanguage\.googleapis\.com\/v1beta\/models\/[^/:]+:(streamGenerateContent|generateContent)/,
  async ({ request }) => {
    if (request.headers.get("x-goog-api-key") === INVALID_API_KEY) {
      return googleError(400, "API key not valid. Please pass a valid API key.");
    }

    const body = (await request.json()) as GeminiRequest;
    const lastUser = [...(body.contents ?? [])].reverse().find((c) => c.role === "user");
    const reply: MockReply = resolveReply({
      system: partsText(body.systemInstruction?.parts),
      lastUserText: partsText(lastUser?.parts),
    });

    if (reply.kind === "error") return googleError(reply.status, reply.message);

    const grounded = body.tools?.some((tool) => "googleSearch" in tool) ?? false;
    const promptTokenCount = tokens(JSON.stringify(body));
    const outputText = reply.kind === "call" ? JSON.stringify(reply.args) : replyText(reply);
    const usageMetadata = {
      promptTokenCount,
      candidatesTokenCount: tokens(outputText),
      totalTokenCount: promptTokenCount + tokens(outputText),
    };
    const finish = {
      finishReason: "STOP",
      index: 0,
      ...(grounded && { groundingMetadata }),
    };

    if (!new URL(request.url).pathname.endsWith(":streamGenerateContent")) {
      const parts =
        reply.kind === "call"
          ? [{ functionCall: { name: reply.name, args: reply.args } }]
          : [{ text: outputText }];
      return HttpResponse.json({
        candidates: [{ content: { role: "model", parts }, ...finish }],
        usageMetadata,
        modelVersion: "gemini-2.5-flash",
      });
    }

    const chunks =
      reply.kind === "call"
        ? []
        : reply.kind === "json"
          ? chunkJson(outputText)
          : chunkText(outputText);

    const frames: SseFrame[] = chunks.map((text) => ({
      data: { candidates: [{ content: { role: "model", parts: [{ text }] }, index: 0 }] },
    }));

    frames.push({
      data: {
        candidates: [
          {
            ...(reply.kind === "call" && {
              content: {
                role: "model",
                parts: [{ functionCall: { name: reply.name, args: reply.args } }],
              },
            }),
            ...finish,
          },
        ],
        usageMetadata,
        modelVersion: "gemini-2.5-flash",
      },
    });

    return sseResponse(frames, reply.kind === "text" ? reply.pace : "normal");
  }
);

/** Model list used by AI settings for a Google connection. */
const listModels = http.get(`${BASE}/models`, ({ request }) => {
  if (request.headers.get("x-goog-api-key") === INVALID_API_KEY) {
    return googleError(400, "API key not valid. Please pass a valid API key.");
  }
  return HttpResponse.json({
    models: ["gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.5-pro"].map((id) => ({
      name: `models/${id}`,
      supportedGenerationMethods: ["generateContent", "countTokens"],
    })),
  });
});

export const geminiHandlers = [generate, listModels];
