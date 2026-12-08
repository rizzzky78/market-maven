import { afterAll, afterEach, beforeAll, vi } from "vitest";
import { loadTestEnv } from "../../scripts/test/env";
import { mockServer, startMockServer } from "../mocks/server";
import { resetUpstash } from "../mocks/handlers/upstash";

/**
 * Integration tests write to the database, so they refuse to run unless it
 * is the one in `.env.test`.
 */
const { DATABASE_URL } = loadTestEnv();
if (!DATABASE_URL || process.env.DATABASE_URL !== DATABASE_URL) {
  throw new Error("Integration tests must run against DATABASE_URL from .env.test");
}

/** Mocked model streams answer at once; timing is covered end to end. */
process.env.MOCK_STREAM_DELAY_MS = "0,0";

/** Outside a Next.js request there is no cache to revalidate. */
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }));

/** The signed-in user is set per test with `actAs` (tests/integration/session.ts). */
vi.mock("@/lib/auth", () => ({ getSession: vi.fn(async () => null) }));

beforeAll(() => startMockServer());
afterEach(() => {
  mockServer.resetHandlers();
  resetUpstash();
});
afterAll(() => mockServer.close());
