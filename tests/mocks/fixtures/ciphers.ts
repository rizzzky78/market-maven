import { createCipheriv, createHash, hkdfSync, randomBytes } from "node:crypto";

/**
 * Writes ciphertexts the way src/lib/service/ai-settings/crypto.ts does, but
 * with any secret and in either format, so tests can hold data written by a
 * retired key or by the legacy `v1` format that the app no longer writes.
 */
const derive = (secret: string) => {
  const key = Buffer.from(hkdfSync("sha256", secret, "maven-ai-connection", "api-key", 32));
  return { kid: createHash("sha256").update(key).digest("hex").slice(0, 8), key };
};

/** Key id the app derives from a secret. */
export const keyIdOf = (secret: string) => derive(secret).kid;

export function sealWith(
  secret: string,
  plain: string,
  context: string,
  version: "v1" | "v2" = "v2"
): string {
  const { kid, key } = derive(secret);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(context));
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const parts = [iv, cipher.getAuthTag(), data].map((b) => b.toString("base64url"));
  return [version, ...(version === "v2" ? [kid] : []), ...parts].join(".");
}
