import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Requests the mocked LLM endpoints received, written by the Next.js server
 * (tests/mocks/server.ts) as JSON files so Playwright specs, which run in
 * another process, can check what the app actually sent: the model, the
 * connection's key and its custom headers.
 */
export const JOURNAL_DIR = path.resolve(process.cwd(), "test-results", ".mock-journal");

/** Hosts whose requests are journaled. */
const JOURNALED_HOSTS = new Set(["mock-llm.test"]);

/** Credential headers keep only their last 4 characters. */
const SECRET_HEADERS = new Set(["authorization", "x-api-key"]);

export type JournalEntry = {
  id: string;
  at: string;
  method: string;
  url: string;
  /** Lower-cased header names */
  headers: Record<string, string>;
  /** `model` of a JSON request body, when it has one */
  model: string | null;
};

const hint = (value: string) => `...${value.slice(-4)}`;

/** Stores one request to a journaled host; other requests are ignored. */
export async function journalRequest(request: Request): Promise<void> {
  const url = new URL(request.url);
  if (!JOURNALED_HOSTS.has(url.hostname)) return;

  let model: string | null = null;
  if (request.method === "POST") {
    try {
      const body = (await request.clone().json()) as { model?: unknown };
      model = typeof body.model === "string" ? body.model : null;
    } catch {
      model = null;
    }
  }

  const headers: Record<string, string> = {};
  request.headers.forEach((value, name) => {
    headers[name] = SECRET_HEADERS.has(name) ? hint(value) : value;
  });

  const at = new Date().toISOString();
  const id = `req_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const entry: JournalEntry = { id, at, method: request.method, url: request.url, headers, model };
  await mkdir(JOURNAL_DIR, { recursive: true });
  await writeFile(path.join(JOURNAL_DIR, `${id}.json`), JSON.stringify(entry, null, 2));
}

/** Every journaled request, oldest first. */
export async function readJournal(): Promise<JournalEntry[]> {
  const files = await readdir(JOURNAL_DIR).catch(() => [] as string[]);
  const entries = await Promise.all(
    files
      .filter((f) => f.endsWith(".json"))
      .map(async (f) => JSON.parse(await readFile(path.join(JOURNAL_DIR, f), "utf8")) as JournalEntry)
  );
  return entries.sort((a, b) => a.at.localeCompare(b.at));
}

/**
 * Waits for a journaled request made after `since` (an ISO time) that
 * matches; polls since the server writes entries asynchronously.
 */
export async function waitForRequest(
  match: (entry: JournalEntry) => boolean,
  { since = "", timeoutMs = 15_000 }: { since?: string; timeoutMs?: number } = {}
): Promise<JournalEntry> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const entry = (await readJournal()).find((e) => e.at >= since && match(e));
    if (entry) return entry;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`No matching request reached the LLM mock within ${timeoutMs} ms`);
}
