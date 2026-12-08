import { COMPARISON_EXTRACTOR_SYSTEM_INSTRUCTION } from "@/lib/agents/constant/md/comparison-extractor";
import { COMPARISON_INSIGHT_SYSTEM_INSTRUCTION } from "@/lib/agents/constant/md/comparison-insight";
import { COMPARISON_TABLE_CRAFTER_SYSTEM_INSTRUCTION } from "@/lib/agents/constant/md/comparison-table";
import { INQUIRY_CRAFTER_SYSTEM_INSTRUCTION } from "@/lib/agents/constant/md/inquiry-crafter";
import { ORCHESTRATOR_SYSTEM_INSTRUCTION } from "@/lib/agents/constant/md/orchestrator";
import { PRODUCT_DETAILS_EXTRACTOR_SYSTEM_INSTRUCTION } from "@/lib/agents/constant/md/product-details-extractor";
import { PRODUCT_DETAILS_INSIGHT_SYSTEM_INSTRUCTION } from "@/lib/agents/constant/md/product-details-insight";
import { PRODUCT_EXTRACTOR_INSIGHT_SYSTEM_PROMPT } from "@/lib/agents/constant/md/product-extractor-insight";
import { PRODUCT_RESEARCHER_INSIGHT_SYSTEM_PROMPT } from "@/lib/agents/constant/md/product-researcher-insight";
import { PRODUCT_RESEARCHER_SYSTEM_INSTRUCTION } from "@/lib/agents/constant/md/product-researcher";
import { PRODUCT_SEARCH_EXTRACTOR_SYSTEM_INSTRUCTION } from "@/lib/agents/constant/md/product-search-extractor";
import { PRODUCT_SEARCH_INSIGHT_SYSTEM_INSTRUCTION } from "@/lib/agents/constant/md/product-search-insight";
import {
  RECOMMENDATOR_EXTRACTOR_SYSTEM_INSTRUCTION,
  RECOMMENDATOR_RESEARCH_SYSTEM_INSTRUCTION,
} from "@/lib/agents/constant/md/recommendator-extractor";
import { RECOMMENDATOR_INSIGHT_SYSTEM_INSTRUCTION } from "@/lib/agents/constant/md/recommendator-insight";
import { RELATED_QUERY_CRAFTER_SYSTEM_INSTRUCTION } from "@/lib/agents/constant/md/related-query-crafter";
import { TITLE_CRAFTER_SYSTEM_INSTRUCTION } from "@/lib/agents/constant/md/title-crafter";
import { WEB_RESEARCH_SYSTEM_INSTRUCTION } from "@/lib/agents/constant/md/web-research";
import type { AGENT_REPLIES } from "../fixtures/llm";

export type AgentId = keyof typeof AGENT_REPLIES | "orchestrator";

/** Collapses whitespace so prompts compare regardless of indentation. */
export const normalize = (text: string) => text.replace(/\s+/g, " ").trim();

/** Characters of a prompt's opening that identify it. */
const SIGNATURE_LENGTH = 160;

const signature = (prompt: string) => normalize(prompt).slice(0, SIGNATURE_LENGTH);

/**
 * Agents by the opening of their system prompt. Most prompts are the
 * constants in `src/lib/agents/constant/md`; the query enhancer, query
 * validator and data source insight keep theirs inline in
 * `src/app/server/subtools`, so they are matched by their first sentence.
 */
export const AGENT_SIGNATURES: ReadonlyArray<readonly [AgentId, string]> = [
  ["orchestrator", signature(ORCHESTRATOR_SYSTEM_INSTRUCTION)],
  ["title", signature(TITLE_CRAFTER_SYSTEM_INSTRUCTION)],
  ["relatedQuery", signature(RELATED_QUERY_CRAFTER_SYSTEM_INSTRUCTION)],
  ["searchExtractor", signature(PRODUCT_SEARCH_EXTRACTOR_SYSTEM_INSTRUCTION)],
  ["searchInsight", signature(PRODUCT_SEARCH_INSIGHT_SYSTEM_INSTRUCTION)],
  ["detailsExtractor", signature(PRODUCT_DETAILS_EXTRACTOR_SYSTEM_INSTRUCTION)],
  ["detailsInsight", signature(PRODUCT_DETAILS_INSIGHT_SYSTEM_INSTRUCTION)],
  ["researcher", signature(PRODUCT_RESEARCHER_SYSTEM_INSTRUCTION)],
  ["researcherInsight", signature(PRODUCT_RESEARCHER_INSIGHT_SYSTEM_PROMPT)],
  ["extractorInsight", signature(PRODUCT_EXTRACTOR_INSIGHT_SYSTEM_PROMPT)],
  ["inquiryCrafter", signature(INQUIRY_CRAFTER_SYSTEM_INSTRUCTION)],
  ["recommendatorResearch", signature(RECOMMENDATOR_RESEARCH_SYSTEM_INSTRUCTION)],
  ["recommendatorExtractor", signature(RECOMMENDATOR_EXTRACTOR_SYSTEM_INSTRUCTION)],
  ["recommendatorInsight", signature(RECOMMENDATOR_INSIGHT_SYSTEM_INSTRUCTION)],
  ["webResearch", signature(WEB_RESEARCH_SYSTEM_INSTRUCTION)],
  ["comparisonExtractor", signature(COMPARISON_EXTRACTOR_SYSTEM_INSTRUCTION)],
  ["comparisonTable", signature(COMPARISON_TABLE_CRAFTER_SYSTEM_INSTRUCTION)],
  ["comparisonInsight", signature(COMPARISON_INSIGHT_SYSTEM_INSTRUCTION)],
  ["queryEnhancer", "You are a Query Enhancement Specialist"],
  ["queryValidator", "You are an advanced electronic product query analyzer and validator"],
  ["dataSourceInsight", "You are an expert product data extraction specialist"],
];

/**
 * The agent a system prompt belongs to. Throws on an unknown prompt, so a
 * changed or new prompt fails loudly instead of getting a wrong fixture.
 */
export function identifyAgent(systemPrompt: string): AgentId {
  const system = normalize(systemPrompt);
  const match = AGENT_SIGNATURES.find(([, sig]) => system.startsWith(sig));
  if (match) return match[0];

  throw new Error(
    `LLM mock: no fixture for system prompt starting with "${system.slice(0, 120)}". ` +
      "Add it to tests/mocks/llm/agents.ts and tests/mocks/fixtures/llm.ts."
  );
}
