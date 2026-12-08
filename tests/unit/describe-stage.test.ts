import { describe, expect, it } from "vitest";
import { describeStage } from "@/components/maven/tool-call-card";

describe("@chat describeStage", () => {
  it.each([
    ["stream:generating", "Generating · writing"],
    ["tool:initial", "Running tool · starting"],
    ["api:requesting-data", "Fetching live data · requesting"],
    ["database:save-state", "Working with saved data · saving"],
    ["tool:custom-step", "Running tool · custom-step"],
  ])("labels %s", (process, label) => {
    expect(describeStage(process)).toBe(label);
  });

  it("returns unknown processes unchanged", () => {
    expect(describeStage("other:thing")).toBe("other:thing");
  });
});
