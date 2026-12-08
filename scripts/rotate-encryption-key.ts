/**
 * Re-encrypts every stored AI connection secret (API key and custom headers)
 * with the current MAVEN_ENCRYPTION_KEY, run with Bun:
 *
 *   bun run keys:rotate [--dry-run]
 *
 * Old ciphertexts are read with the current key or any key listed in
 * MAVEN_ENCRYPTION_KEY_PREVIOUS. Values already on the current key are
 * skipped, so the script is safe to run again. Rows no configured key can
 * read are left untouched and counted; the run then exits with code 1.
 * Only counts and key ids are printed, never a secret.
 */
import { parseArgs } from "node:util";
import { loadEnvConfig } from "@next/env";

/** Load .env / .env.local the same way Next.js and prisma.config.ts do. */
loadEnvConfig(process.cwd());

/** Env-dependent modules load only after the environment is in place. */
const { prisma } = await import("@/database/prisma");
const {
  connectionContext,
  currentKeyId,
  decryptSecret,
  encryptSecret,
  headersContext,
  needsReencryption,
} = await import("@/lib/service/ai-settings/crypto");

const BATCH_SIZE = 100;

const { values } = parseArgs({
  options: { "dry-run": { type: "boolean", default: false } },
  strict: true,
});
const dryRun = values["dry-run"];

const counts = { rows: 0, rotated: 0, current: 0, failed: 0 };

/** The re-encrypted value, `null` when already current, or `undefined` on failure. */
const rotate = (value: string, context: string) => {
  if (!needsReencryption(value)) {
    counts.current++;
    return null;
  }
  try {
    const next = encryptSecret(decryptSecret(value, context), context);
    counts.rotated++;
    return next;
  } catch {
    counts.failed++;
    return undefined;
  }
};

console.log(`Current key id: ${currentKeyId()}${dryRun ? " (dry run, nothing is written)" : ""}`);

let cursor: string | undefined;
while (true) {
  const rows = await prisma.aiConnection.findMany({
    select: { id: true, userId: true, apiKeyCipher: true, headersCipher: true },
    orderBy: { id: "asc" },
    take: BATCH_SIZE,
    ...(cursor && { cursor: { id: cursor }, skip: 1 }),
  });
  if (rows.length === 0) break;
  cursor = rows[rows.length - 1].id;

  for (const row of rows) {
    counts.rows++;
    const apiKeyCipher = rotate(row.apiKeyCipher, connectionContext(row.userId, row.id));
    const headersCipher = row.headersCipher
      ? rotate(row.headersCipher, headersContext(row.userId, row.id))
      : null;

    const data = {
      ...(apiKeyCipher && { apiKeyCipher }),
      ...(headersCipher && { headersCipher }),
    };
    if (apiKeyCipher === undefined || headersCipher === undefined) {
      console.warn(`Connection ${row.id}: a secret could not be decrypted, left as is`);
    }
    if (!dryRun && Object.keys(data).length > 0) {
      await prisma.aiConnection.update({ where: { id: row.id }, data });
    }
  }
}

console.log(
  `Connections: ${counts.rows}. Secrets ${dryRun ? "to re-encrypt" : "re-encrypted"}: ${counts.rotated}, already current: ${counts.current}, unreadable: ${counts.failed}.`
);

await prisma.$disconnect();
if (counts.failed > 0) process.exit(1);
