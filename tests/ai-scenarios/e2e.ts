/**
 * End-to-end tier: the full `orchestrate()` with real tools (Serper,
 * Firecrawl, Tavily, Upstash cache) on the separate `market_maven_ai_test`
 * database. The runner points DATABASE_URL at that database before any app
 * module is imported, because the Prisma client reads it at import.
 */
import { createMutableState, orchestrate } from "@/app/server/orchestrator";
import type { MavenWriter } from "@/app/server/stream-ui";
import { prisma } from "@/database/prisma";
import type { ModelRegistry } from "@/lib/agents/models";
import type { ViewNode } from "@/lib/types/ai";
import { Client } from "pg";
import { v4 } from "uuid";
import { AI_TEST_DATABASE, type ConversationScenario, type Outcome } from "./checks";

const USER = { id: "ai-scenarios-user", name: "AI Scenarios", email: "ai-scenarios@maven.test" };

/** `url` with its database name replaced. */
export const withDatabase = (url: string, name: string) => {
  const parsed = new URL(url);
  parsed.pathname = `/${name}`;
  return parsed.toString();
};

/**
 * Creates the test database when missing, applies the migrations and makes
 * sure the scenario user exists. Never touches any other database.
 */
export async function prepareDatabase() {
  const url = process.env.DATABASE_URL ?? "";
  if (new URL(url).pathname !== `/${AI_TEST_DATABASE}`) {
    throw new Error(`Refusing to run the e2e tier on ${new URL(url).pathname}; expected /${AI_TEST_DATABASE}`);
  }

  const admin = new Client({ connectionString: withDatabase(url, "postgres") });
  await admin.connect();
  try {
    const { rowCount } = await admin.query("SELECT 1 FROM pg_database WHERE datname = $1", [AI_TEST_DATABASE]);
    if (!rowCount) await admin.query(`CREATE DATABASE "${AI_TEST_DATABASE}"`);
  } finally {
    await admin.end();
  }

  const migrate = Bun.spawnSync(["bunx", "prisma", "migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: url },
    stdout: "pipe",
    stderr: "pipe",
  });
  if (migrate.exitCode !== 0) {
    throw new Error(`prisma migrate deploy failed: ${migrate.stderr.toString().slice(-500)}`);
  }

  await prisma.user.upsert({ where: { id: USER.id }, update: {}, create: { ...USER, emailVerified: true } });
}

export const closeDatabase = () => prisma.$disconnect();

type Written = Parameters<MavenWriter["write"]>[0];

/** Resolves `{ $stream: id }` references in view props to the streamed values. */
const resolve = (value: unknown, streams: Map<string, unknown>): unknown => {
  if (Array.isArray(value)) return value.map((v) => resolve(v, streams));
  if (value && typeof value === "object") {
    const ref = (value as { $stream?: string }).$stream;
    if (typeof ref === "string") return streams.get(ref);
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, resolve(v, streams)]));
  }
  return value;
};

/** Runs one user turn through the real orchestrator and its tools. */
export async function runE2E(
  scenario: ConversationScenario,
  registry: ModelRegistry,
  signal: AbortSignal
): Promise<Outcome> {
  const parts: Written[] = [];
  const writer = { write: (p: Written) => parts.push(p), merge: () => {} } as unknown as MavenWriter;
  const state = createMutableState({ chatId: v4(), username: USER.id, messages: scenario.history?.() ?? [] });

  try {
    await orchestrate({
      writer,
      state,
      payload: scenario.payload,
      requestOption: scenario.requestOption ?? { onRequest: { reffSource: "insight", related: false } },
      abortSignal: signal,
      models: registry,
    });
  } finally {
    await prisma.chat.deleteMany({ where: { id: state.get().chatId } }).catch(() => {});
  }

  const streams = new Map<string, unknown>();
  const tools = new Map<string, { name: string; input: Record<string, unknown>; status: string }>();
  let finalView: ViewNode[] = [];

  for (const part of parts) {
    if (part.type === "data-stream") streams.set(part.id!, (part.data as { value: unknown }).value);
    if (part.type === "data-tool") {
      const data = part.data as { name: string; input: Record<string, unknown>; status: string };
      tools.set(part.id!, data);
    }
    if (part.type === "data-view") finalView = part.data as ViewNode[];
  }

  const view = resolve(finalView, streams) as ViewNode[];
  const errors = [
    ...[...tools.values()].filter((t) => t.status === "error").map((t) => `${t.name} ended with an error view`),
    ...view
      .filter((n) => n.component === "ErrorMessage")
      .map((n) => `ErrorMessage: ${String(n.props.errorName)} ${String(n.props.reason ?? "")}`.slice(0, 300)),
  ];

  return {
    calls: [...tools.values()].map(({ name, input }) => ({ name, input })),
    text: view
      .filter((n) => n.component === "AssistantMessage")
      .map((n) => String(n.props.content ?? ""))
      .join("\n\n"),
    errors,
    /** What the tool rendered next to the reply: the evidence the judge checks the reply against (web sources are in the reply itself) */
    data: view.filter((n) => n.component !== "AssistantMessage"),
    components: view.map((n) => n.component),
  };
}
