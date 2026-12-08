import { beforeAll, describe, expect, it, vi } from "vitest";
import { keyIdOf, sealWith } from "../mocks/fixtures/ciphers";

type Crypto = typeof import("@/lib/service/ai-settings/crypto");
let crypto: Crypto;

const CURRENT = "unit-test-encryption-key-0123456789";
const PREVIOUS = "unit-test-previous-key-9876543210";
const UNKNOWN = "unit-test-unknown-key-5555555555";

beforeAll(async () => {
  vi.stubEnv("MAVEN_ENCRYPTION_KEY", CURRENT);
  vi.stubEnv("MAVEN_ENCRYPTION_KEY_PREVIOUS", PREVIOUS);
  crypto = await import("@/lib/service/ai-settings/crypto");
});

describe("@ai-settings crypto", () => {
  const context = "user-1:connection-1";

  it("round-trips a secret in the v2 format tagged with the current key id", () => {
    const cipher = crypto.encryptSecret("sk-live-secret", context);
    expect(cipher.split(".")).toHaveLength(5);
    expect(cipher.startsWith(`v2.${keyIdOf(CURRENT)}.`)).toBe(true);
    expect(crypto.currentKeyId()).toBe(keyIdOf(CURRENT));
    expect(cipher).not.toContain("sk-live-secret");
    expect(crypto.decryptSecret(cipher, context)).toBe("sk-live-secret");
    expect(crypto.needsReencryption(cipher)).toBe(false);
  });

  it("reads v2 and legacy v1 values written with a previous key", () => {
    for (const version of ["v1", "v2"] as const) {
      const old = sealWith(PREVIOUS, "sk-old", context, version);
      expect(crypto.decryptSecret(old, context)).toBe("sk-old");
      expect(crypto.needsReencryption(old)).toBe(true);
    }
    expect(crypto.decryptSecret(sealWith(CURRENT, "sk-v1", context, "v1"), context)).toBe("sk-v1");
  });

  it("refuses a value from a key that is not configured", () => {
    expect(() => crypto.decryptSecret(sealWith(UNKNOWN, "x", context), context)).toThrow(
      "unknown key"
    );
    expect(() => crypto.decryptSecret(sealWith(UNKNOWN, "x", context, "v1"), context)).toThrow();
  });

  it("uses a fresh IV for every encryption", () => {
    expect(crypto.encryptSecret("same", context)).not.toBe(crypto.encryptSecret("same", context));
  });

  it("rejects a ciphertext moved to another user or connection", () => {
    const cipher = crypto.encryptSecret("sk-live-secret", context);
    expect(() => crypto.decryptSecret(cipher, "user-2:connection-1")).toThrow();
  });

  it("rejects a tampered ciphertext", () => {
    const [version, kid, iv, tag, data] = crypto.encryptSecret("sk-live-secret", context).split(".");
    const flipped = Buffer.from(data, "base64url");
    flipped[0] ^= 0xff;
    expect(() =>
      crypto.decryptSecret([version, kid, iv, tag, flipped.toString("base64url")].join("."), context)
    ).toThrow();
  });

  it("rejects an unknown format", () => {
    expect(() => crypto.decryptSecret("v3.a.b.c", context)).toThrow("Unsupported secret format");
  });

  it("hints only the last characters of long keys", () => {
    expect(crypto.secretHint("sk-1234567890abcd")).toBe("...abcd");
    expect(crypto.secretHint("short")).toBe("...");
    expect(crypto.connectionContext("u", "c")).toBe("u:c");
  });
});
