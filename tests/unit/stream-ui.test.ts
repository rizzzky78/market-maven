import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import {
  createGeneration,
  createStreamable,
  type MavenWriter,
  renderTools,
  toNodes,
  ui,
} from "@/app/server/stream-ui";
import type { RenderTool, View } from "@/lib/types/ai";

type Written = Parameters<MavenWriter["write"]>[0];

/** A writer that records every part instead of streaming it. */
function recordingWriter() {
  const parts: Written[] = [];
  const writer = { write: (part: Written) => parts.push(part), merge: vi.fn(), onError: undefined } as unknown as MavenWriter;
  return { writer, parts };
}

const ofType = <T extends Written["type"]>(parts: Written[], type: T) =>
  parts.filter((p) => p.type === type) as Extract<Written, { type: T }>[];

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("@chat stream-ui createStreamable", () => {
  it("throttles updates and always writes the whole latest value", () => {
    const { writer, parts } = recordingWriter();
    const streamable = createStreamable<string>(writer, "");

    streamable.update("He");
    streamable.update("Hello");
    expect(parts).toHaveLength(0);

    vi.advanceTimersByTime(50);
    expect(parts).toEqual([
      { type: "data-stream", id: (streamable.value as unknown as { $stream: string }).$stream, data: { value: "Hello", status: "streaming" } },
    ]);
  });

  it("closes once, with the final value, and ignores later updates", () => {
    const { writer, parts } = recordingWriter();
    const streamable = createStreamable<string>(writer);

    streamable.update("partial");
    streamable.done("final");
    streamable.done("again");
    streamable.update("late");
    vi.advanceTimersByTime(100);

    expect(parts.map((p) => (p as { data: unknown }).data)).toEqual([{ value: "final", status: "done" }]);
  });

  it("reports an error status", () => {
    const { writer, parts } = recordingWriter();
    createStreamable<string>(writer, "x").error(new Error("boom"));
    expect(parts[0]).toMatchObject({ data: { status: "error" } });
  });
});

describe("@chat stream-ui helpers", () => {
  it("flattens nested views and drops empty nodes", () => {
    const a = ui("LoadingText", { text: "a" });
    const b = ui("LoadingText", { text: "b" });
    expect(toNodes([a, [null, false, [b]], undefined])).toEqual([a, b]);
  });

  it("ignores generation updates after done", () => {
    const { writer, parts } = recordingWriter();
    const generation = createGeneration(writer);
    generation.update({ process: "tool:initial", loading: true });
    generation.done({ process: "tool:done", loading: false });
    generation.update({ process: "stream:generating", loading: true });
    expect(ofType(parts, "data-generation").map((p) => p.data.process)).toEqual(["tool:initial", "tool:done"]);
    expect(ofType(parts, "data-generation").every((p) => p.transient)).toBe(true);
  });
});

describe("@tools stream-ui renderTools", () => {
  const schema = z.object({ query: z.string() });

  function setup(toolset: Record<string, RenderTool>) {
    const { writer, parts } = recordingWriter();
    const shown: View[] = [];
    const tools = renderTools(toolset, {
      writer,
      show: (view) => shown.push(view),
      generation: createGeneration(writer),
    });
    const run = (name: string, signal?: AbortSignal) =>
      (tools[name].execute as (input: unknown, options: unknown) => Promise<unknown>)(
        { query: "phone" },
        { toolCallId: `call-${name}`, abortSignal: signal, messages: [] }
      );
    return { parts, shown, run };
  }

  it("shows every yielded view and reports running then done", async () => {
    const { parts, shown, run } = setup({
      search: {
        inputSchema: schema,
        generate: async function* () {
          yield ui("LoadingText", { text: "step 1" });
          return ui("LoadingText", { text: "final" });
        },
      },
    });

    await expect(run("search")).resolves.toBe("rendered");
    expect(shown.map((v) => (v as unknown as { props: { text: string } }[])[0].props.text)).toEqual(["step 1", "final"]);

    const reports = ofType(parts, "data-tool");
    expect(reports.map((r) => r.data.status)).toEqual(["running", "done"]);
    expect(reports[0].data.durationMs).toBeUndefined();
    expect(typeof reports[1].data.durationMs).toBe("number");
  });

  it("marks a tool that rendered an ErrorMessage as error", async () => {
    const { parts, run } = setup({
      search: {
        inputSchema: schema,
        generate: async () => ui("ErrorMessage", { errorName: "x", reason: "y" }),
      },
    });
    await run("search");
    expect(ofType(parts, "data-tool").at(-1)?.data.status).toBe("error");
  });

  it("turns a thrown error into an error card instead of failing the reply", async () => {
    const { parts, shown, run } = setup({
      search: {
        inputSchema: schema,
        generate: async () => {
          throw new Error("scrape exploded");
        },
      },
    });
    await expect(run("search")).resolves.toBe("rendered");
    expect((shown.at(-1) as unknown as { component: string }[])[0].component).toBe("ErrorMessage");
    expect(ofType(parts, "data-generation").at(-1)?.data).toMatchObject({ process: "tool:fatal-error", error: "scrape exploded" });
  });

  it("runs only the first tool call of a turn", async () => {
    const tool: RenderTool = { inputSchema: schema, generate: async () => ui("LoadingText", { text: "ok" }) };
    const { run } = setup({ a: tool, b: tool });
    await run("a");
    await expect(run("b")).resolves.toBe("skipped: only one tool runs per turn");
  });

  it("stops a generator at its next yield when the request is aborted", async () => {
    const controller = new AbortController();
    let reachedEnd = false;
    const { parts, run } = setup({
      search: {
        inputSchema: schema,
        generate: async function* () {
          yield ui("LoadingText", { text: "first" });
          controller.abort();
          yield ui("LoadingText", { text: "second" });
          reachedEnd = true;
          return ui("LoadingText", { text: "never" });
        },
      },
    });
    await run("search", controller.signal);
    expect(reachedEnd).toBe(false);
    expect(ofType(parts, "data-tool").at(-1)?.data.status).toBe("stopped");
  });
});
