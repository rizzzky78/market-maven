import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { v4 } from "uuid";
import { prisma } from "@/database/prisma";
import { POST } from "@/app/api/chat/route";
import type { ChatRequestBody, ViewNode } from "@/lib/types/ai";
import { TEXT, TOOL_CALLS } from "../mocks/fixtures/llm";
import { SEED_IDS } from "../mocks/fixtures/catalog";
import { SCENARIO } from "../mocks/scenarios";
import { TEST_USERS } from "../mocks/fixtures/users";
import { actAs } from "./session";

type StreamPart = { type: string; id?: string; data?: unknown };

const chatIds: string[] = [];

const newChatId = () => {
  const id = v4();
  chatIds.push(id);
  return id;
};

const post = (body: unknown) =>
  POST(
    new Request("http://localhost/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    })
  );

/** Reads a UI message stream response into its parts. */
async function readStream(response: Response): Promise<StreamPart[]> {
  const body = await response.text();
  return body
    .split("\n")
    .filter((line) => line.startsWith("data: ") && line !== "data: [DONE]")
    .map((line) => JSON.parse(line.slice(6)) as StreamPart);
}

/** Sends one message and returns the final view, tool reports and the saved chat. */
async function send(text: string, options: { chatId?: string; related?: boolean } = {}) {
  const chatId = options.chatId ?? newChatId();
  const body: ChatRequestBody = {
    chatId,
    payload: { textInput: text },
    requestOption: { onRequest: { related: options.related ?? false } },
  };
  const response = await post(body);
  expect(response.status).toBe(200);

  const parts = await readStream(response);
  const views = parts.filter((p) => p.type === "data-view").map((p) => p.data as ViewNode[]);
  const tools = parts
    .filter((p) => p.type === "data-tool")
    .map((p) => p.data as { name: string; status: string });
  const chat = await prisma.chat.findUnique({ where: { id: chatId } });
  return { parts, finalView: views.at(-1) ?? [], tools, chat };
}

const components = (view: ViewNode[]) => view.map((n) => n.component);

beforeEach(async () => {
  await actAs(TEST_USERS.primary);
});

afterAll(async () => {
  await prisma.chat.deleteMany({ where: { id: { in: chatIds } } });
});

describe("@chat POST /api/chat request checks", () => {
  it("rejects a body without chat id or payload", async () => {
    expect((await post({ payload: { textInput: "hi" } })).status).toBe(400);
    expect((await post({ chatId: newChatId() })).status).toBe(400);
  });

  it("rejects a request without a session", async () => {
    await actAs(null);
    expect((await post({ chatId: newChatId(), payload: { textInput: "hi" } })).status).toBe(401);
  });

  it("refuses another user's chat", async () => {
    await actAs(TEST_USERS.other);
    const response = await post({ chatId: SEED_IDS.historyChatId, payload: { textInput: "hi" } });
    expect(response.status).toBe(403);
  });
});

describe("@chat POST /api/chat text reply", () => {
  it("streams the reply and saves the chat with a title", async () => {
    const { finalView, chat } = await send("Which phone has the best battery?");

    expect(components(finalView)).toEqual(["AssistantMessage"]);
    expect(finalView[0].props.content).toBe(TEXT.orchestrator);
    expect(chat?.title).toBe(TEXT.title);
  });

  it("adds related queries when asked", async () => {
    const { finalView } = await send("Which phone has the best battery?", { related: true });

    expect(components(finalView)).toContain("AssistantMessage");
    const related = finalView.find((n) => n.component === "StreamRelatedMessage");
    expect(related).toBeDefined();
  });

  it("continues a chat from its saved history", async () => {
    const chatId = newChatId();
    await send("Which phone has the best battery?", { chatId });
    await send("And which one charges faster?", { chatId });

    const roles = await prisma.chatMessage.findMany({
      where: { chatId },
      orderBy: { position: "asc" },
      select: { role: true },
    });
    expect(roles.map((m) => m.role)).toEqual(["user", "assistant", "user", "assistant"]);
  });

  it("shows the outage message when the model call fails", async () => {
    const { finalView } = await send(`hello ${SCENARIO.error}`);
    expect(finalView[0]).toMatchObject({
      component: "ErrorMessage",
      props: { errorName: "Maven is unavailable right now" },
    });
  });
});

/** Scenario keyword to the tool the mocked orchestrator calls for it. */
const TOOL_SCENARIOS = (
  ["search", "details", "compare", "recommend", "research", "inquire"] as const
).map((name) => ({ name, keyword: SCENARIO[name], tool: TOOL_CALLS[name].name }));

describe("@tools POST /api/chat tool pipeline", () => {
  it.each(TOOL_SCENARIOS)("runs $tool for the $name scenario", async ({ keyword, tool }) => {
    const { tools, finalView, chat } = await send(`please help ${keyword}`);

    expect(tools.map((t) => t.name)).toContain(tool);
    expect(tools.filter((t) => t.name === tool).at(-1)?.status).toBe("done");
    expect(components(finalView)).not.toContain("ErrorMessage");
    expect(components(finalView)).not.toContain("LoadingText");
    expect(chat).not.toBeNull();
  });
});
