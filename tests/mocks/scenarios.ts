/**
 * Keywords a spec puts in the user message to pick the orchestrator's
 * behavior. Anything without a keyword gets the plain text reply.
 */
export const SCENARIO = {
  /** Orchestrator calls `searchProduct` */
  search: "e2e-search",
  /** Orchestrator calls `getProductDetails` for a seeded search result */
  details: "e2e-details",
  /** Orchestrator calls `productsComparison` with the two seeded details */
  compare: "e2e-compare",
  /** Orchestrator calls `recommendator` */
  recommend: "e2e-recommend",
  /** Orchestrator calls `webResearch` */
  research: "e2e-research",
  /** Orchestrator calls `inquireUser` */
  inquire: "e2e-inquire",
  /** The model API rejects the orchestrator call */
  error: "e2e-error",
  /** Plain text reply streamed slowly enough to stop mid-stream */
  slow: "e2e-slow",
  /** Long markdown reply (headings, list, table, code block) */
  long: "e2e-long",
} as const;

export type ScenarioName = keyof typeof SCENARIO;

/** The first scenario whose keyword appears in `text`, or `null`. */
export function detectScenario(text: string): ScenarioName | null {
  for (const [name, keyword] of Object.entries(SCENARIO)) {
    if (text.includes(keyword)) return name as ScenarioName;
  }
  return null;
}
