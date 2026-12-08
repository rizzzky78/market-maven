import {
  createCipheriv,
  createDecipheriv,
  createHash,
  hkdfSync,
  randomBytes,
} from "node:crypto";

const ALGORITHM = "aes-256-gcm";

type EncryptionKey = { kid: string; key: Buffer };

let cachedKeys: { current: EncryptionKey; previous: EncryptionKey[] } | null = null;

/**
 * 256-bit key derived from a secret with HKDF, so any long random string
 * works. `kid` is the first 8 hex characters of the SHA-256 of the derived
 * key: it names the key in a ciphertext without revealing it.
 */
const deriveKey = (secret: string): EncryptionKey => {
  const key = Buffer.from(hkdfSync("sha256", secret, "maven-ai-connection", "api-key", 32));
  return { kid: createHash("sha256").update(key).digest("hex").slice(0, 8), key };
};

/**
 * The current key from MAVEN_ENCRYPTION_KEY and the retired ones from the
 * optional, comma-separated MAVEN_ENCRYPTION_KEY_PREVIOUS. Throws when the
 * current key is not configured: saving a secret unencrypted is never an
 * option.
 */
const getKeys = () => {
  if (cachedKeys) return cachedKeys;

  const secret = process.env.MAVEN_ENCRYPTION_KEY;
  if (!secret || secret.length < 16) {
    throw new Error("MAVEN_ENCRYPTION_KEY is not set (at least 16 characters)");
  }

  const current = deriveKey(secret);
  const previous = (process.env.MAVEN_ENCRYPTION_KEY_PREVIOUS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length >= 16)
    .map(deriveKey)
    .filter((k) => k.kid !== current.kid);

  cachedKeys = { current, previous };
  return cachedKeys;
};

/** Id of the key new ciphertexts are written with. */
export const currentKeyId = () => getKeys().current.kid;

/**
 * Encrypts a secret with the current key. `context` (user and connection id)
 * is bound as additional data, so a ciphertext copied to another row fails
 * to decrypt. Format: `v2.<kid>.<iv>.<tag>.<ciphertext>`, binary parts in
 * base64url.
 */
export function encryptSecret(plain: string, context: string): string {
  const { kid, key } = getKeys().current;
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  cipher.setAAD(Buffer.from(context));
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);

  return ["v2", kid, ...[iv, cipher.getAuthTag(), data].map((b) => b.toString("base64url"))].join(
    "."
  );
}

const decryptWith = (key: Buffer, context: string, iv: string, tag: string, data: string) => {
  const decipher = createDecipheriv(ALGORITHM, key, Buffer.from(iv, "base64url"));
  decipher.setAAD(Buffer.from(context));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));

  return Buffer.concat([
    decipher.update(Buffer.from(data, "base64url")),
    decipher.final(),
  ]).toString("utf8");
};

/**
 * Decrypts a value from `encryptSecret`; throws when it was tampered with or
 * no configured key can read it. `v2` picks the key by its `kid`. Legacy `v1`
 * (`v1.<iv>.<tag>.<ciphertext>`) carries no key id, so the current key is
 * tried first, then the previous ones; GCM authentication rejects a wrong
 * key.
 */
export function decryptSecret(value: string, context: string): string {
  const parts = value.split(".");
  const { current, previous } = getKeys();

  if (parts[0] === "v2" && parts.length === 5) {
    const [, kid, iv, tag, data] = parts;
    const match = [current, ...previous].find((k) => k.kid === kid);
    if (!match) throw new Error("Secret was encrypted with an unknown key");
    return decryptWith(match.key, context, iv, tag, data);
  }

  if (parts[0] === "v1" && parts.length === 4) {
    const [, iv, tag, data] = parts;
    let lastError: unknown;
    for (const { key } of [current, ...previous]) {
      try {
        return decryptWith(key, context, iv, tag, data);
      } catch (error) {
        lastError = error;
      }
    }
    throw lastError;
  }

  throw new Error("Unsupported secret format");
}

/** True when a ciphertext is not yet written with the current key. */
export const needsReencryption = (value: string) =>
  !value.startsWith(`v2.${currentKeyId()}.`);

/** Last characters of a key for display, such as `...a1b2`. */
export const secretHint = (plain: string) =>
  plain.length > 8 ? `...${plain.slice(-4)}` : "...";

/** Additional data binding a connection's key to its owner and row. */
export const connectionContext = (userId: string, connectionId: string) =>
  `${userId}:${connectionId}`;

/**
 * Additional data for a connection's custom headers, distinct from the key's
 * so the two ciphertexts cannot be swapped.
 */
export const headersContext = (userId: string, connectionId: string) =>
  `${userId}:${connectionId}:headers`;

/** Encrypted JSON of a connection's custom headers, or `null` when there are none. */
export const encryptHeaders = (headers: Record<string, string>, context: string) =>
  Object.keys(headers).length > 0 ? encryptSecret(JSON.stringify(headers), context) : null;

/**
 * Custom headers from `encryptHeaders`; an absent cipher means none. Throws
 * when the value cannot be decrypted or is not a string map.
 */
export function decryptHeaders(cipher: string | null, context: string): Record<string, string> {
  if (!cipher) return {};
  const parsed: unknown = JSON.parse(decryptSecret(cipher, context));
  if (
    !parsed ||
    typeof parsed !== "object" ||
    Array.isArray(parsed) ||
    !Object.values(parsed).every((v) => typeof v === "string")
  ) {
    throw new Error("Stored headers are malformed");
  }
  return parsed as Record<string, string>;
}
