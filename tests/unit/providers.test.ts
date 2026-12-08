import { describe, expect, it } from "vitest";
import { isAllowedBaseURL, needsBaseURL, resolveBaseURL } from "@/lib/agents/providers";

describe("@ai-settings providers base URL guard", () => {
  it.each([
    "https://api.example.com/v1",
    "https://mock-llm.test/v1",
    "https://8.8.8.8/v1",
  ])("allows public HTTPS %s", (url) => {
    expect(isAllowedBaseURL(url, false)).toBe(true);
  });

  it.each([
    "http://api.example.com/v1",
    "https://localhost:11434/v1",
    "https://127.0.0.1/v1",
    "https://10.0.0.5/v1",
    "https://172.16.4.1/v1",
    "https://192.168.1.10/v1",
    "https://169.254.169.254/latest",
    "https://100.64.0.1/v1",
    "https://[::1]/v1",
    "https://[fd00::1]/v1",
    "https://ollama.local/v1",
    "https://service.internal/v1",
    "ftp://example.com",
    "not a url",
  ])("blocks %s", (url) => {
    expect(isAllowedBaseURL(url, false)).toBe(false);
  });

  it("allows private http(s) endpoints only when opted in", () => {
    expect(isAllowedBaseURL("http://localhost:11434/v1", true)).toBe(true);
    expect(isAllowedBaseURL("ftp://localhost", true)).toBe(false);
  });

  it("only custom presets take the user's base URL", () => {
    expect(needsBaseURL("custom")).toBe(true);
    expect(needsBaseURL("custom-anthropic")).toBe(true);
    expect(needsBaseURL("google")).toBe(false);
    expect(resolveBaseURL("custom", "https://mock-llm.test/v1")).toBe("https://mock-llm.test/v1");
    expect(resolveBaseURL("google", "https://ignored.example")).toBeUndefined();
  });
});
