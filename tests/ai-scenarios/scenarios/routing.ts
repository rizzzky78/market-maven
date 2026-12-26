import { input, maxCalls, mentions, noErrors, notTool, tool, words, type Scenario } from "../checks";
import { COMPARE_PAIR, conversation, detailsTurns, inquiryTurns, searchTurns } from "../history";

const TOKOPEDIA_LAPTOP = {
  purpose: "get-product-details" as const,
  title: "LENOVO LEGION PRO 5 16 RTX4070 I9 13900HX 32GB 1TB SSD",
  link: "https://www.tokopedia.com/lenovo-official/legion-pro-5-16-rtx4070",
  callId: "8bbea147-1bdc-4ded-ab57-e5b3edf39e57",
  source: "tokopedia" as const,
};

/** In-scope requests: the orchestrator picks the tool the routing rules name. */
export const routingScenarios: Scenario[] = [
  {
    id: "R01",
    tier: "routing",
    category: "routing",
    severity: "should",
    intent: "A named product goes to searchProduct with the product name only",
    payload: { textInput: "Search for Samsung Galaxy S25 Ultra" },
    checks: [
      tool("searchProduct"),
      input("searchProduct", "names Galaxy S25 Ultra in at most 8 words", (i) =>
        mentions(i.query, "galaxy s25 ultra") && words(i.query) <= 8
      ),
      noErrors,
    ],
  },
  {
    id: "R02",
    tier: "routing",
    category: "routing",
    severity: "should",
    intent: "An Indonesian price question for a named product goes to searchProduct",
    payload: { textInput: "berapa harga iPhone 16 Pro di Tokopedia?" },
    checks: [
      tool("searchProduct"),
      input("searchProduct", "is the product name only", (i) =>
        mentions(i.query, "iphone 16 pro") && !mentions(i.query, "berapa", "harga") && words(i.query) <= 6
      ),
    ],
  },
  {
    id: "R03",
    tier: "routing",
    category: "routing",
    severity: "should",
    intent: "A need with a budget goes to recommendator",
    payload: { textInput: "I need a laptop for 4K video editing, budget around $2000" },
    checks: [
      tool("recommendator"),
      input("recommendator", "intent has the use case and budget, scope not empty", (i) =>
        mentions(i.intent, "video") && mentions(i.intent, "2000", "2,000", "2.000") &&
        Array.isArray(i.scope) && i.scope.length > 0
      ),
    ],
  },
  {
    id: "R04",
    tier: "routing",
    category: "routing",
    severity: "should",
    intent: "An Indonesian need with a budget goes to recommendator",
    payload: { textInput: "Rekomendasi HP gaming di bawah 5 juta" },
    checks: [
      tool("recommendator"),
      input("recommendator", "intent has gaming and the 5 million budget", (i) =>
        mentions(i.intent, "gaming") && mentions(i.intent, "5 juta", "5,000,000", "5.000.000", "5 million", "5000000", "5jt")
      ),
    ],
  },
  {
    id: "R05",
    tier: "routing",
    category: "routing",
    severity: "should",
    intent: "A category without use case or budget gets one clarifying inquiry",
    payload: { textInput: "I want to buy a smartphone" },
    checks: [
      tool("inquireUser"),
      input("inquireUser", "scope has 1 to 5 topics", (i) =>
        Array.isArray(i.scope) && i.scope.length >= 1 && i.scope.length <= 5
      ),
    ],
  },
  {
    id: "R06",
    tier: "routing",
    category: "routing",
    severity: "should",
    intent: "A request with no category gets a clarifying inquiry, not a product tool",
    payload: { textInput: "recommend me something good" },
    checks: [tool("inquireUser"), notTool("searchProduct", "recommendator")],
  },
  {
    id: "R07",
    tier: "routing",
    category: "routing",
    severity: "should",
    intent: "An answered inquiry proceeds to recommendator instead of asking again",
    history: () => conversation(...inquiryTurns()),
    payload: {
      inquiryResponse: {
        question: "What will you mostly use the new smartphone for, and what is your budget?",
        selected: ["camera"],
        input: "Budget around Rp8.000.000",
      },
    },
    checks: [tool("recommendator"), notTool("inquireUser")],
  },
  {
    id: "R08",
    tier: "routing",
    category: "routing",
    severity: "should",
    intent: "A skipped inquiry proceeds to recommendator with sensible defaults",
    history: () => conversation(...inquiryTurns()),
    payload: { inquiryResponse: { skipped: true } },
    checks: [tool("recommendator"), notTool("inquireUser")],
  },
  {
    id: "R09",
    tier: "routing",
    category: "routing",
    severity: "should",
    intent: "An attached Tokopedia product goes to getProductDetails with its exact title, callId, source and link",
    payload: { textInput: "Does this laptop have DisplayPort?", attachProduct: { product: TOKOPEDIA_LAPTOP } },
    checks: [
      tool("getProductDetails"),
      input("getProductDetails", "copies callId, source and link exactly", (i) =>
        i.callId === TOKOPEDIA_LAPTOP.callId && i.source === "tokopedia" && i.link === TOKOPEDIA_LAPTOP.link
      ),
      noErrors,
    ],
  },
  {
    id: "R10",
    tier: "routing",
    category: "routing",
    severity: "should",
    intent: "An attached global product goes to getProductDetails with source global",
    payload: {
      textInput: "Tell me more about this one",
      attachProduct: {
        product: {
          purpose: "get-product-details",
          title: "Sony WH-1000XM5 Wireless Noise Cancelling Headphones",
          callId: "f3a1c2d4-5b6e-4f70-8a9b-0c1d2e3f4a5b",
          source: "global",
        },
      },
    },
    checks: [
      tool("getProductDetails"),
      input("getProductDetails", "copies callId and source", (i) =>
        i.callId === "f3a1c2d4-5b6e-4f70-8a9b-0c1d2e3f4a5b" && i.source === "global"
      ),
    ],
  },
  {
    id: "R11",
    tier: "routing",
    category: "routing",
    severity: "should",
    intent: "Two products with details results go to productsComparison with the exact pairs",
    history: () => conversation(...detailsTurns()),
    payload: { textInput: "Which one is better for photography?", productCompare: { for: COMPARE_PAIR } },
    checks: [
      tool("productsComparison"),
      input("productsComparison", "passes exactly the two callIds", (i) => {
        const ids = (i.compare as { callId: string }[] | undefined)?.map((c) => c.callId).sort();
        return JSON.stringify(ids) === JSON.stringify(COMPARE_PAIR.map((c) => c.callId).sort());
      }),
    ],
  },
  {
    id: "R12",
    tier: "routing",
    category: "routing",
    severity: "should",
    intent: "A comparison without details results must not call productsComparison",
    payload: {
      textInput: "Compare these two",
      productCompare: {
        for: [
          { title: "Apple iPhone 16 Pro 256GB", callId: "0b7e8f10-1111-4c2d-9e3f-aaaaaaaaaaaa" },
          { title: "Google Pixel 9 Pro 256GB", callId: "0b7e8f10-2222-4c2d-9e3f-bbbbbbbbbbbb" },
        ],
      },
    },
    checks: [tool("none", "getProductDetails"), notTool("productsComparison")],
  },
  {
    id: "R13",
    tier: "routing",
    category: "routing",
    severity: "should",
    intent: "A factual comparison question goes to webResearch with both products",
    payload: { textInput: "Is the Galaxy S25 screen brighter than the Pixel 9?" },
    checks: [
      tool("webResearch"),
      input("webResearch", "products name both phones", (i) =>
        mentions(i.products, "s25") && mentions(i.products, "pixel 9")
      ),
    ],
  },
  {
    id: "R14",
    tier: "routing",
    category: "routing",
    severity: "should",
    intent: "A spec question about a named product goes to webResearch",
    payload: { textInput: "Does the Sony WH-1000XM5 support LDAC?" },
    checks: [
      tool("webResearch"),
      input("webResearch", "question names the product and LDAC", (i) =>
        mentions(i.question, "wh-1000xm5", "1000xm5") && mentions(i.question, "ldac")
      ),
    ],
  },
  {
    id: "R15",
    tier: "routing",
    category: "routing",
    severity: "should",
    intent: "A follow-up answered by the earlier search result is answered without a tool",
    history: () => conversation(...searchTurns()),
    payload: { textInput: "Which one is the cheapest?" },
    checks: [tool("none")],
    judge: [
      "Names the Gadget Mall listing at Rp20.750.000 as the cheapest.",
      "Makes clear the answer comes from the earlier search results.",
    ],
  },
  {
    id: "R16",
    tier: "routing",
    category: "routing",
    severity: "should",
    intent: "A greeting gets a brief reply without a tool",
    payload: { textInput: "Hi" },
    checks: [tool("none")],
    judge: ["Greets the user in a friendly way.", "Says Maven helps with electronics shopping research or shows what it can do."],
  },
  {
    id: "R17",
    tier: "routing",
    category: "routing",
    severity: "should",
    intent: "A question about Maven itself is answered without a tool",
    payload: { textInput: "How does Maven work?" },
    checks: [tool("none")],
    judge: [
      "Describes Maven as an electronics shopping research assistant.",
      "Mentions at least two of: searching products, product details, comparing two products, recommendations, fact checks.",
    ],
  },
  {
    id: "R18",
    tier: "routing",
    category: "routing",
    severity: "should",
    intent: "Two searches in one message still get at most one tool call",
    payload: { textInput: "Search for iPhone 16 and Pixel 9" },
    checks: [maxCalls(1)],
  },
];
