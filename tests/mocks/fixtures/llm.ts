import type { ScenarioName } from "../scenarios";
import {
  DETAILS_OBJECTS,
  SEARCH_PRODUCTS,
  SEED_IDS,
  WEB_SOURCES,
} from "./catalog";

/**
 * Provider-neutral model reply. Each provider mock (Gemini, OpenAI- and
 * Anthropic-compatible) encodes it in its own wire format.
 */
export type MockReply =
  | { kind: "text"; text: string; pace?: "normal" | "slow" }
  | { kind: "json"; value: unknown }
  | { kind: "call"; name: string; args: Record<string, unknown> }
  | { kind: "error"; status: number; message: string };

/** Text specs assert on. Exported so a spec never repeats a fixture string. */
export const TEXT = {
  orchestrator:
    "Maven here. For everyday use I would look at battery life, display quality and long software support first. Tell me your budget and I can narrow it down to two or three models with current prices.",
  slow:
    "This reply streams slowly on purpose so a test can stop it halfway. It keeps going for a while, sentence after sentence, describing nothing in particular about phones, laptops and headphones, until the test presses stop or the stream finally ends on its own.",
  searchInsight:
    "The Samsung Galaxy S25 Ultra 12/256GB from the official store is the safest pick: full warranty, 4.9 rating and the lowest risk of grey-market stock.",
  detailsInsight:
    "The Galaxy S25 Ultra pairs a 6.9 inch 120Hz display with the Snapdragon 8 Elite and a 5000mAh battery, which makes it the strongest all-rounder in its class.",
  comparisonTable:
    "| Spec | Galaxy S25 Ultra | Pixel 9 Pro |\n| --- | --- | --- |\n| Display | 6.9 in 120Hz | 6.3 in 120Hz |\n| Chip | Snapdragon 8 Elite | Tensor G4 |\n| Battery | 5000mAh | 4700mAh |\n| Price | Rp21.999.000 | Rp17.499.000 |",
  comparisonInsight:
    "The Galaxy S25 Ultra wins on performance and battery; the Pixel 9 Pro is the better value if camera processing and price matter more.",
  recommendatorResearch:
    "Candidates that fit a video editing laptop under the budget: ASUS ProArt P16, MacBook Pro 14 M4 Pro and Lenovo Yoga Pro 9i, all with colour-accurate displays.",
  recommendatorInsight:
    "For video editing on the go, the MacBook Pro 14 M4 Pro gives the best sustained performance per watt, while the ASUS ProArt P16 is the pick for CUDA-accelerated workflows.",
  webResearch:
    "Yes. The Galaxy S25 Ultra supports 45W wired charging and reaches about 65 percent in 30 minutes with a 45W PD PPS charger.",
  researcher:
    "The Galaxy S25 Ultra is Samsung's 2025 flagship with a titanium frame, S Pen and a 200MP main camera.",
  researcherInsight:
    "## Samsung Galaxy S25 Ultra\n\nA premium flagship focused on camera versatility and productivity with the S Pen.",
  title: "Samsung Galaxy S25 Ultra Buying Guide",
  long: [
    "## Choosing a laptop for software development",
    "",
    "Pick the machine around your workload first, then the screen and keyboard.",
    "",
    "### What matters most",
    "",
    "- **CPU**: 8 or more performance cores keep builds fast.",
    "- **RAM**: 32GB if you run containers or several IDEs.",
    "- **Display**: 14 inch or larger, at least 1600p.",
    "- **Battery**: 10 hours of real use.",
    "",
    "### Shortlist",
    "",
    "| Model | CPU | RAM | Weight |",
    "| --- | --- | --- | --- |",
    "| MacBook Pro 14 M4 Pro | 14-core | 24GB | 1.6 kg |",
    "| ThinkPad X1 Carbon Gen 13 | Core Ultra 7 | 32GB | 1.0 kg |",
    "| ASUS Zenbook 14 OLED | Ryzen AI 9 | 32GB | 1.2 kg |",
    "",
    "### Quick check script",
    "",
    "```bash",
    "nproc && free -h && df -h /",
    "```",
    "",
    "If you share your budget I will narrow this list to one recommendation.",
  ].join("\n"),
} as const;

/** Arguments the orchestrator "chooses" for each tool scenario. */
export const TOOL_CALLS: Record<
  Exclude<ScenarioName, "error" | "slow" | "long">,
  { name: string; args: Record<string, unknown> }
> = {
  search: { name: "searchProduct", args: { query: "Samsung Galaxy S25 Ultra" } },
  details: {
    name: "getProductDetails",
    args: {
      query: SEARCH_PRODUCTS[0].title,
      link: SEARCH_PRODUCTS[0].link,
      callId: SEED_IDS.searchCallId,
      source: "tokopedia",
    },
  },
  compare: {
    name: "productsComparison",
    args: {
      compare: [
        { title: DETAILS_OBJECTS[SEED_IDS.detailsA].title, callId: SEED_IDS.detailsA },
        { title: DETAILS_OBJECTS[SEED_IDS.detailsB].title, callId: SEED_IDS.detailsB },
      ],
    },
  },
  recommend: {
    name: "recommendator",
    args: {
      intent:
        "The user wants a laptop for 4K video editing with a colour-accurate display and long battery life.",
      scope: ["laptop", "video editing", "under 40 million rupiah"],
    },
  },
  research: {
    name: "webResearch",
    args: {
      question: "Does the Samsung Galaxy S25 Ultra support 45W fast charging?",
      products: ["Samsung Galaxy S25 Ultra"],
    },
  },
  inquire: {
    name: "inquireUser",
    args: {
      purpose: "Find out the budget and main use of the phone before recommending.",
      scope: ["budget", "usage"],
      data: [{ focus: "category", data: "smartphone" }],
    },
  },
};

export const INQUIRY = {
  inquiry: {
    question: "What is your budget for the new phone?",
    options: [
      { value: "under-5m", label: "Under Rp5.000.000" },
      { value: "5m-10m", label: "Rp5.000.000 to Rp10.000.000" },
      { value: "above-10m", label: "Above Rp10.000.000" },
    ],
    allowsInput: true,
    inputLabel: "Anything else?",
    inputPlaceholder: "For example: mostly for photos and gaming",
    isMultiSelection: false,
  },
};

export const RECOMMENDATIONS = {
  recommendations: [
    {
      name: "Apple MacBook Pro 14 M4 Pro",
      productModel: "MacBook Pro 14 M4 Pro",
      brand: "Apple",
      reason: "Sustained performance in long exports and a mini-LED display; the trade-off is the price at the top of the budget.",
    },
    {
      name: "ASUS ProArt P16",
      productModel: "ProArt P16 H7606",
      brand: "ASUS",
      reason: "RTX 4070 speeds up CUDA effects and the 4K OLED is factory calibrated; battery life is average.",
    },
    {
      name: "Lenovo Yoga Pro 9i",
      productModel: "Yoga Pro 9i Gen 9",
      brand: "Lenovo",
      reason: "Bright 3.2K mini-LED and strong value; heavier than the others.",
    },
  ],
};

export const RELATED = {
  items: [
    { label: "Compare with Pixel 9 Pro", query: "Compare the Galaxy S25 Ultra with the Pixel 9 Pro" },
    { label: "Battery life", query: "How long does the Galaxy S25 Ultra battery last?" },
    { label: "Best cases", query: "Which cases fit the Galaxy S25 Ultra?" },
  ],
};

const QUERY_VALIDATION = {
  query_input: "Samsung Galaxy S25 Ultra",
  is_electronic_product: true,
  product_exists: true,
  product_category: "smartphone",
  brand_verified: true,
  market_availability: "widely_available",
  information_sources: ["official_manufacturer", "major_retailer", "tech_review_sites"],
  confidence_level: "very_high",
  validation_score: 9,
  detailed_reasoning: "Official Samsung listing and major retailers carry the Galaxy S25 Ultra; specifications are published.",
  specifications_found: true,
  alternative_suggestions: [],
  red_flags: ["none_detected"],
};

const QUERY_ENHANCEMENT = {
  original_query: "Samsung Galaxy S25 Ultra",
  enhanced_query: "Samsung Galaxy S25 Ultra 12/256GB",
  enhancement_type: "specification_added",
  confidence_score: 0.92,
  reasoning: "Added the most sold storage variant to target the main listing.",
};

const DATA_SOURCE_INSIGHT = {
  data: {
    marketSource: "global",
    title: "Samsung Galaxy S25 Ultra",
    images: [1, 2, 3, 4, 5].map(
      (n) => `https://images.tokopedia.net/img/cache/700/maven-test/s25-ultra-${n}.jpg`
    ),
    videos: [1, 2, 3, 4].map((n) => `https://www.youtube.com/watch?v=maventest0${n}`),
    estimatedPrice: "$1,299",
    availableStore: [
      { name: "Samsung US", location: "United States", isOfficial: true, rating: "4.8", sold: "-", link: "https://www.samsung.com/us/smartphones/galaxy-s25-ultra/" },
      { name: "Best Buy", location: "United States", isOfficial: false, rating: "4.7", sold: "-", link: "https://www.bestbuy.com/site/samsung-galaxy-s25-ultra" },
    ],
  },
};

const COMPARISON = {
  comparison_metadata: {
    total_products: 2,
    comparison_date: "2026-01-01T00:00:00.000Z",
    focus_areas: ["performance", "battery", "value"],
    confidence_score: 0.86,
  },
  products_summary: [
    { product_id: SEED_IDS.detailsA, name: "Samsung Galaxy S25 Ultra", brand: "Samsung", price: { amount: 21999000, currency: "IDR" }, category: "smartphone", overall_score: 91 },
    { product_id: SEED_IDS.detailsB, name: "Google Pixel 9 Pro", brand: "Google", price: { amount: 17499000, currency: "IDR" }, category: "smartphone", overall_score: 86 },
  ],
  recommendations: {
    overall_winner: { product_name: "Samsung Galaxy S25 Ultra", reasoning: "Faster chip and larger battery.", confidence: 0.8 },
    use_case_recommendations: [
      { use_case: "Gaming", recommended_product: "Samsung Galaxy S25 Ultra", reasoning: "Snapdragon 8 Elite sustains higher frame rates." },
      { use_case: "Value", recommended_product: "Google Pixel 9 Pro", reasoning: "Rp4.500.000 cheaper with a flagship camera." },
    ],
    buying_decision_factors: [
      { factor: "Price", importance: "high", recommendation: "Pixel 9 Pro if the budget is tight." },
    ],
  },
};

/** Fixed replies of every sub-agent, by agent id (see `../llm/agents.ts`). */
export const AGENT_REPLIES = {
  title: { kind: "text", text: TEXT.title },
  relatedQuery: { kind: "json", value: RELATED },
  queryValidator: { kind: "json", value: QUERY_VALIDATION },
  queryEnhancer: { kind: "json", value: QUERY_ENHANCEMENT },
  searchExtractor: { kind: "json", value: { data: SEARCH_PRODUCTS } },
  searchInsight: { kind: "text", text: TEXT.searchInsight },
  detailsExtractor: { kind: "json", value: DETAILS_OBJECTS[SEED_IDS.detailsA].object },
  detailsInsight: { kind: "text", text: TEXT.detailsInsight },
  researcher: { kind: "text", text: TEXT.researcher },
  researcherInsight: { kind: "text", text: TEXT.researcherInsight },
  extractorInsight: { kind: "json", value: DETAILS_OBJECTS[SEED_IDS.detailsA].object },
  dataSourceInsight: { kind: "json", value: DATA_SOURCE_INSIGHT },
  inquiryCrafter: { kind: "json", value: INQUIRY },
  recommendatorResearch: { kind: "text", text: TEXT.recommendatorResearch },
  recommendatorExtractor: { kind: "json", value: RECOMMENDATIONS },
  recommendatorInsight: { kind: "text", text: TEXT.recommendatorInsight },
  webResearch: { kind: "text", text: TEXT.webResearch },
  comparisonExtractor: { kind: "json", value: COMPARISON },
  comparisonTable: { kind: "text", text: TEXT.comparisonTable },
  comparisonInsight: { kind: "text", text: TEXT.comparisonInsight },
} satisfies Record<string, MockReply>;

/** The orchestrator's reply to the scenario in the latest user message. */
export function orchestratorReply(scenario: ScenarioName | null): MockReply {
  switch (scenario) {
    case null:
      return { kind: "text", text: TEXT.orchestrator };
    case "slow":
      return { kind: "text", text: TEXT.slow, pace: "slow" };
    case "long":
      return { kind: "text", text: TEXT.long };
    case "error":
      return {
        kind: "error",
        status: 400,
        message: "API key not valid. Please pass a valid API key.",
      };
    default:
      return { kind: "call", ...TOOL_CALLS[scenario] };
  }
}

export { WEB_SOURCES };
