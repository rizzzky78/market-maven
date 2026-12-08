import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/database/prisma";
import {
  clearAssignment,
  deleteConnection,
  fetchConnectionModels,
  saveAssignment,
  saveConnection,
  savePreferences,
  testConnection,
} from "@/lib/service/ai-settings/actions";
import { connectionContext, decryptSecret } from "@/lib/service/ai-settings/crypto";
import { DEFAULT_PREFERENCES } from "@/lib/agents/ai-settings-schema";
import { MOCK_LLM } from "../mocks/handlers/byo-llm";
import { INVALID_API_KEY } from "../mocks/handlers/gemini";
import { TEST_USERS } from "../mocks/fixtures/users";
import { mockServer } from "../mocks/server";
import { actAs } from "./session";

/** Labels of connections these tests create, removed after each test. */
const LABEL_PREFIX = "Integration ";

const anthropicInput = (apiKey = "sk-ant-integration") => ({
  label: `${LABEL_PREFIX}Anthropic`,
  provider: "custom-anthropic" as const,
  apiKey,
  baseURL: `${MOCK_LLM.anthropicBaseURL}/`,
});

let userId: string;

beforeEach(async () => {
  userId = (await actAs(TEST_USERS.primary))!;
});

afterEach(async () => {
  await prisma.aiConnection.deleteMany({ where: { label: { startsWith: LABEL_PREFIX } } });
  await prisma.aiModelAssignment.deleteMany({ where: { userId } });
  await prisma.aiPreferences.deleteMany({ where: { userId } });
});

describe("@ai-settings connection actions", () => {
  it("saves a custom Anthropic connection with an encrypted key", async () => {
    const result = await saveConnection(anthropicInput());
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    /** The view never carries the key; the stored base URL loses its trailing slash. */
    expect(result.data).not.toHaveProperty("apiKey");
    expect(result.data.baseURL).toBe(MOCK_LLM.anthropicBaseURL);
    expect(result.data.structuredOutputs).toBeNull();

    const row = await prisma.aiConnection.findUniqueOrThrow({ where: { id: result.data.id } });
    expect(row.apiKeyCipher).not.toContain("sk-ant-integration");
    expect(decryptSecret(row.apiKeyCipher, connectionContext(userId, row.id))).toBe(
      "sk-ant-integration"
    );
  });

  it.each([
    "http://mock-llm.test/v1",
    "https://127.0.0.1/v1",
    "https://169.254.169.254/latest",
  ])("rejects the base URL %s", async (baseURL) => {
    const result = await saveConnection({ ...anthropicInput(), baseURL });
    expect(result).toEqual({ ok: false, error: "The base URL must be a public HTTPS address" });
  });

  it("keeps the stored key when an edit leaves it empty", async () => {
    const created = await saveConnection(anthropicInput());
    if (!created.ok) throw new Error(created.error);

    const edited = await saveConnection({
      ...anthropicInput(""),
      id: created.data.id,
      label: `${LABEL_PREFIX}Renamed`,
    });
    expect(edited.ok && edited.data.label).toBe(`${LABEL_PREFIX}Renamed`);
    expect(edited.ok && edited.data.apiKeyHint).toBe(created.data.apiKeyHint);
  });

  it("lists models through the mock for a draft and a saved connection", async () => {
    const draft = await fetchConnectionModels({
      provider: "custom",
      apiKey: "sk-draft",
      baseURL: MOCK_LLM.openaiBaseURL,
    });
    expect(draft).toEqual({ ok: true, data: [...MOCK_LLM.openaiModels] });

    const created = await saveConnection(anthropicInput());
    if (!created.ok) throw new Error(created.error);
    const saved = await fetchConnectionModels({
      id: created.data.id,
      provider: "custom-anthropic",
      baseURL: MOCK_LLM.anthropicBaseURL,
    });
    expect(saved).toEqual({ ok: true, data: [...MOCK_LLM.anthropicModels] });
  });

  it("reports a rejected API key", async () => {
    const result = await fetchConnectionModels({
      provider: "custom",
      apiKey: INVALID_API_KEY,
      baseURL: MOCK_LLM.openaiBaseURL,
    });
    expect(result).toEqual({ ok: false, error: "The provider rejected this API key" });
  });

  it("deletes only the user's own connection", async () => {
    const created = await saveConnection(anthropicInput());
    if (!created.ok) throw new Error(created.error);

    await actAs(TEST_USERS.other);
    expect(await deleteConnection(created.data.id)).toEqual({
      ok: false,
      error: "Connection not found",
    });

    await actAs(TEST_USERS.primary);
    expect(await deleteConnection(created.data.id)).toEqual({ ok: true });
    expect(await prisma.aiConnection.count({ where: { id: created.data.id } })).toBe(0);
  });

  it("refuses every action without a session", async () => {
    await actAs(null);
    expect((await saveConnection(anthropicInput())).ok).toBe(false);
    expect((await deleteConnection("any")).ok).toBe(false);
    expect((await fetchConnectionModels({ provider: "custom", apiKey: "k" })).ok).toBe(false);
    expect((await savePreferences(DEFAULT_PREFERENCES)).ok).toBe(false);
  });
});

describe("@ai-settings assignment and preference actions", () => {
  it("assigns a role to an own connection and clears it", async () => {
    const created = await saveConnection(anthropicInput());
    if (!created.ok) throw new Error(created.error);

    const result = await saveAssignment({
      role: "default",
      connectionId: created.data.id,
      model: MOCK_LLM.anthropicModels[0],
      temperature: 0.4,
    });
    expect(result).toEqual({ ok: true });
    const row = await prisma.aiModelAssignment.findUniqueOrThrow({
      where: { userId_role: { userId, role: "default" } },
    });
    expect(row).toMatchObject({ model: MOCK_LLM.anthropicModels[0], temperature: 0.4 });

    expect(await clearAssignment("default")).toEqual({ ok: true });
    expect(await prisma.aiModelAssignment.count({ where: { userId } })).toBe(0);
  });

  it("refuses to assign another user's connection", async () => {
    const created = await saveConnection(anthropicInput());
    if (!created.ok) throw new Error(created.error);

    await actAs(TEST_USERS.other);
    expect(
      await saveAssignment({ role: "default", connectionId: created.data.id, model: "x" })
    ).toEqual({ ok: false, error: "Connection not found" });
  });

  it("saves preferences with an upper-cased currency", async () => {
    const result = await savePreferences({
      ...DEFAULT_PREFERENCES,
      instructions: "Answer in short bullet points.",
      currency: "idr",
      budgetMax: 20_000_000,
    });
    expect(result).toEqual({ ok: true });
    expect(await prisma.aiPreferences.findUniqueOrThrow({ where: { userId } })).toMatchObject({
      instructions: "Answer in short bullet points.",
      currency: "IDR",
      budgetMax: 20_000_000,
    });
  });
});

/** Headers of every request to the mock LLM host while `run` executes. */
async function captureLlmHeaders(run: () => Promise<unknown>) {
  const seen: Headers[] = [];
  const listener = ({ request }: { request: Request }) => {
    if (new URL(request.url).hostname === "mock-llm.test") seen.push(request.headers);
  };
  mockServer.events.on("request:start", listener);
  try {
    await run();
  } finally {
    mockServer.events.removeListener("request:start", listener);
  }
  return seen;
}

describe("@ai-settings custom headers and connection test", () => {
  const ORG_HEADER = { name: "X-Org-Id", value: "org-integration-42" };

  it("tests an unsaved connection and sends its custom headers", async () => {
    let result: Awaited<ReturnType<typeof testConnection>> | undefined;
    const seen = await captureLlmHeaders(async () => {
      result = await testConnection({
        provider: "custom-anthropic",
        apiKey: "sk-ant-draft",
        baseURL: MOCK_LLM.anthropicBaseURL,
        headers: [ORG_HEADER],
      });
    });

    expect(result).toMatchObject({ ok: true, data: { via: "models", models: [...MOCK_LLM.anthropicModels] } });
    expect(seen.map((h) => h.get("x-org-id"))).toContain(ORG_HEADER.value);
  });

  it("stores header values encrypted and shows only their hints", async () => {
    const created = await saveConnection({ ...anthropicInput(), headers: [ORG_HEADER] });
    if (!created.ok) throw new Error(created.error);

    expect(created.data.headers).toEqual([{ name: ORG_HEADER.name, hint: expect.any(String) }]);
    expect(JSON.stringify(created.data)).not.toContain(ORG_HEADER.value);
    const row = await prisma.aiConnection.findUniqueOrThrow({ where: { id: created.data.id } });
    expect(row.headersCipher).toBeTruthy();
    expect(row.headersCipher).not.toContain(ORG_HEADER.value);

    /** A saved connection tested without input uses its stored key and headers. */
    const seen = await captureLlmHeaders(() =>
      testConnection({ id: created.data.id, provider: "custom-anthropic", baseURL: MOCK_LLM.anthropicBaseURL })
    );
    expect(seen.map((h) => h.get("x-org-id"))).toContain(ORG_HEADER.value);
    expect(seen.map((h) => h.get("x-api-key"))).toContain("sk-ant-integration");
  });

  it.each(["Host", "Cookie", "Proxy-Authorization", "bad header"])(
    "refuses the header name %s",
    async (name) => {
      const result = await saveConnection({ ...anthropicInput(), headers: [{ name, value: "x" }] });
      expect(result.ok).toBe(false);
    }
  );

  it("reports a rejected key without echoing it", async () => {
    const result = await testConnection({
      provider: "custom",
      apiKey: INVALID_API_KEY,
      baseURL: MOCK_LLM.openaiBaseURL,
    });
    expect(result.ok).toBe(false);
    expect(JSON.stringify(result)).not.toContain(INVALID_API_KEY);
  });
});
