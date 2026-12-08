import { describe, expect, it } from "vitest";
import {
  assignmentInputSchema,
  connectionInputSchema,
  DEFAULT_PREFERENCES,
  preferencesInputSchema,
} from "@/lib/agents/ai-settings-schema";

describe("@ai-settings input schemas", () => {
  it("accepts a new preset connection with a key", () => {
    const parsed = connectionInputSchema.safeParse({ label: " Work ", provider: "openai", apiKey: "sk-1" });
    expect(parsed.success).toBe(true);
    expect(parsed.data?.label).toBe("Work");
  });

  it("requires an API key for a new connection but not for an edit", () => {
    expect(connectionInputSchema.safeParse({ label: "A", provider: "openai" }).error?.issues[0].message).toBe(
      "Enter the API key"
    );
    expect(connectionInputSchema.safeParse({ id: "c1", label: "A", provider: "openai" }).success).toBe(true);
  });

  it("requires a base URL for custom endpoints", () => {
    const parsed = connectionInputSchema.safeParse({ label: "A", provider: "custom", apiKey: "k", baseURL: "  " });
    expect(parsed.error?.issues[0].message).toBe("A custom endpoint needs a base URL");
  });

  it("rejects unknown providers", () => {
    expect(connectionInputSchema.safeParse({ label: "A", provider: "nope", apiKey: "k" }).success).toBe(false);
  });

  it("bounds the generation parameters of an assignment", () => {
    const base = { role: "default", connectionId: "c1", model: "m" };
    expect(assignmentInputSchema.safeParse({ ...base, temperature: 2 }).success).toBe(true);
    expect(assignmentInputSchema.safeParse({ ...base, temperature: 2.1 }).success).toBe(false);
    expect(assignmentInputSchema.safeParse({ ...base, maxOutputTokens: 8 }).success).toBe(false);
    expect(assignmentInputSchema.safeParse({ ...base, role: "unknown" }).success).toBe(false);
  });

  it("normalizes blank optional preference text to null", () => {
    const parsed = preferencesInputSchema.parse({ ...DEFAULT_PREFERENCES, instructions: "   ", language: "" });
    expect(parsed.instructions).toBeNull();
    expect(parsed.language).toBeNull();
  });

  it("rejects unknown priorities and non-positive budgets", () => {
    expect(preferencesInputSchema.safeParse({ ...DEFAULT_PREFERENCES, priorities: ["nope"] }).success).toBe(false);
    expect(preferencesInputSchema.safeParse({ ...DEFAULT_PREFERENCES, budgetMax: 0 }).success).toBe(false);
  });
});
