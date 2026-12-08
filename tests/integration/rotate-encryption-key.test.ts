import { spawnSync } from "node:child_process";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/database/prisma";
import {
  connectionContext,
  decryptHeaders,
  decryptSecret,
  headersContext,
} from "@/lib/service/ai-settings/crypto";
import { MOCK_LLM } from "../mocks/handlers/byo-llm";
import { keyIdOf, sealWith } from "../mocks/fixtures/ciphers";
import { TEST_USERS } from "../mocks/fixtures/users";

/** The key the script rotates away from, listed in MAVEN_ENCRYPTION_KEY_PREVIOUS. */
const RETIRED_KEY = "integration-retired-key-0123456789";
/** A key no environment knows: its rows can never be read. */
const LOST_KEY = "integration-lost-key-9876543210ab";

const HEADERS = { "X-Org-Id": "org-rotation" };

type Row = { id: string; version: "v1" | "v2"; key: string; apiKey: string; headers: boolean };

const ROWS: Row[] = [
  { id: "rotation-v1", version: "v1", key: RETIRED_KEY, apiKey: "sk-rotation-v1", headers: false },
  { id: "rotation-v2", version: "v2", key: RETIRED_KEY, apiKey: "sk-rotation-v2", headers: true },
];
const LOST_ROW: Row = { id: "rotation-lost", version: "v2", key: LOST_KEY, apiKey: "sk-lost", headers: false };

let userId: string;

/** Runs `bun scripts/rotate-encryption-key.ts` with the retired key configured. */
function rotate(...args: string[]) {
  const result = spawnSync("bun", ["scripts/rotate-encryption-key.ts", ...args], {
    cwd: process.cwd(),
    env: { ...process.env, MAVEN_ENCRYPTION_KEY_PREVIOUS: RETIRED_KEY },
    encoding: "utf8",
    timeout: 60_000,
  });
  return { status: result.status, out: `${result.stdout}${result.stderr}` };
}

async function insert(row: Row) {
  await prisma.aiConnection.create({
    data: {
      id: row.id,
      userId,
      label: `Rotation ${row.id}`,
      provider: "custom",
      baseURL: MOCK_LLM.openaiBaseURL,
      apiKeyCipher: sealWith(row.key, row.apiKey, connectionContext(userId, row.id), row.version),
      apiKeyHint: "...tion",
      headersCipher: row.headers
        ? sealWith(row.key, JSON.stringify(HEADERS), headersContext(userId, row.id), row.version)
        : null,
    },
  });
}

const ciphers = () =>
  prisma.aiConnection.findMany({
    where: { id: { in: [...ROWS, LOST_ROW].map((r) => r.id) } },
    select: { id: true, apiKeyCipher: true, headersCipher: true },
    orderBy: { id: "asc" },
  });

beforeAll(async () => {
  userId = (await prisma.user.findUniqueOrThrow({ where: { email: TEST_USERS.primary.email } })).id;
  await prisma.aiConnection.deleteMany({ where: { id: { in: [...ROWS, LOST_ROW].map((r) => r.id) } } });
  for (const row of ROWS) await insert(row);
});

afterAll(async () => {
  await prisma.aiConnection.deleteMany({ where: { id: { in: [...ROWS, LOST_ROW].map((r) => r.id) } } });
});

describe("@ai-settings encryption key rotation script", () => {
  it("changes nothing with --dry-run", async () => {
    const before = await ciphers();
    const { status, out } = rotate("--dry-run");

    expect(status, out).toBe(0);
    expect(out).toContain("dry run, nothing is written");
    expect(out).toContain(`Current key id: ${keyIdOf(process.env.MAVEN_ENCRYPTION_KEY!)}`);
    expect(out).toMatch(/to re-encrypt: [3-9]/);
    expect(await ciphers()).toEqual(before);
  });

  it("re-encrypts v1 and v2 values of a previous key with the current key", async () => {
    const { status, out } = rotate();
    expect(status, out).toBe(0);
    expect(out).toContain("unreadable: 0");

    const kid = keyIdOf(process.env.MAVEN_ENCRYPTION_KEY!);
    for (const row of ROWS) {
      const stored = await prisma.aiConnection.findUniqueOrThrow({ where: { id: row.id } });
      expect(stored.apiKeyCipher.startsWith(`v2.${kid}.`), `${row.id} key cipher`).toBe(true);
      expect(decryptSecret(stored.apiKeyCipher, connectionContext(userId, row.id))).toBe(row.apiKey);
      if (row.headers) {
        expect(stored.headersCipher!.startsWith(`v2.${kid}.`)).toBe(true);
        expect(decryptHeaders(stored.headersCipher, headersContext(userId, row.id))).toEqual(HEADERS);
      }
    }
  });

  it("skips values already on the current key when run again", async () => {
    const before = await ciphers();
    const { status, out } = rotate();
    expect(status, out).toBe(0);
    expect(out).toContain("re-encrypted: 0");
    expect(await ciphers()).toEqual(before);
  });

  it("leaves a value no key can read untouched and exits with 1", async () => {
    await insert(LOST_ROW);
    const { status, out } = rotate();

    expect(status, out).toBe(1);
    expect(out).toContain(`Connection ${LOST_ROW.id}: a secret could not be decrypted`);
    expect(out).not.toContain(LOST_ROW.apiKey);
    const stored = await prisma.aiConnection.findUniqueOrThrow({ where: { id: LOST_ROW.id } });
    expect(stored.apiKeyCipher.startsWith(`v2.${keyIdOf(LOST_KEY)}.`)).toBe(true);
  });
});
