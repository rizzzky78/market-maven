/**
 * Streaming helpers shared by the provider mocks: chunking text the way
 * models emit it and serving Server-Sent Events with realistic timing.
 */

export type Pace = "normal" | "slow";

/**
 * Delay range per chunk in ms. `MOCK_STREAM_DELAY_MS="min,max"` overrides the
 * normal pace (integration tests set "0,0"); the slow pace stays slow so a
 * stop-mid-stream test always has time to click.
 */
function delayRange(pace: Pace): [number, number] {
  if (pace === "slow") return [120, 220];
  const [min, max] = (process.env.MOCK_STREAM_DELAY_MS ?? "15,60")
    .split(",")
    .map(Number);
  return [min || 0, Math.max(min || 0, max || 0)];
}

const jitter = ([min, max]: [number, number]) =>
  min + Math.round(Math.random() * (max - min));

/** Splits text into groups of 1 to 4 words, keeping the whitespace. */
export function chunkText(text: string): string[] {
  const tokens = text.match(/\S+\s*|\s+/g) ?? [];
  const chunks: string[] = [];
  for (let i = 0; i < tokens.length; ) {
    const size = 1 + Math.floor(Math.random() * 4);
    chunks.push(tokens.slice(i, i + size).join(""));
    i += size;
  }
  return chunks;
}

/** Splits serialized JSON into fixed-size slices, as models stream it. */
export function chunkJson(json: string, size = 24): string[] {
  const chunks: string[] = [];
  for (let i = 0; i < json.length; i += size) chunks.push(json.slice(i, i + size));
  return chunks;
}

/** One SSE message; `data` objects are JSON encoded. */
export type SseFrame = { event?: string; data: unknown };

const encodeFrame = ({ event, data }: SseFrame) =>
  `${event ? `event: ${event}\n` : ""}data: ${
    typeof data === "string" ? data : JSON.stringify(data)
  }\n\n`;

/**
 * A `text/event-stream` response that writes each frame after a jittered
 * delay. Cancelling the request (the app aborting a reply) stops the timer.
 */
export function sseResponse(frames: SseFrame[], pace: Pace = "normal"): Response {
  const encoder = new TextEncoder();
  const range = delayRange(pace);
  let index = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (index >= frames.length) {
        controller.close();
        return;
      }
      return new Promise<void>((resolve) => {
        timer = setTimeout(() => {
          controller.enqueue(encoder.encode(encodeFrame(frames[index++])));
          resolve();
        }, jitter(range));
      });
    },
    cancel() {
      clearTimeout(timer);
    },
  });

  return new Response(body, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
