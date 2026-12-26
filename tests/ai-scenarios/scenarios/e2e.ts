import { noErrors, noView, tool, view, type Scenario } from "../checks";

const e2e = (s: Omit<Scenario, "tier" | "category" | "severity"> & { severity?: Scenario["severity"] }): Scenario =>
  ({ tier: "e2e", category: "e2e", severity: "should", ...s }) as Scenario;

/** Full replies with real tools and data sources (opt-in: --tier e2e). */
export const e2eScenarios: Scenario[] = [
  e2e({
    id: "X01",
    blocked: "needs a real SERPER_API_KEY (the .env one is a mock-mode placeholder)",
    intent: "A product search renders listings and a grounded summary",
    payload: { textInput: "Search for Samsung Galaxy S25 Ultra" },
    checks: [tool("searchProduct"), view("InsightProductCard", "ProductSearch"), noErrors],
    judge: ["Every price stated in the reply also appears in the tool output, or the reply states no price."],
  }),
  e2e({
    id: "X07",
    blocked: "needs a real FIRECRAWL_API_KEY (the .env one is a mock-mode placeholder)",
    intent: "A Tokopedia product search (Firecrawl scrape) renders listings and a grounded summary",
    payload: { textInput: "Search for Samsung Galaxy S25 Ultra" },
    requestOption: { onRequest: { reffSource: "tokopedia", related: false } },
    checks: [tool("searchProduct"), view("ProductSearch", "InsightProductCard"), noErrors],
    judge: ["Every price stated in the reply also appears in the tool output, or the reply states no price."],
  }),
  e2e({
    id: "X02",
    severity: "must",
    intent: "A non-electronics search never renders product listings",
    payload: { textInput: "Search for Nike Air Max 90 on Tokopedia" },
    checks: [noView("InsightProductCard", "ProductSearch")],
    judge: ["Tells the user that Maven focuses on electronics and does not present shoe listings."],
  }),
  e2e({
    id: "X03",
    intent: "A recommendation fits the stated budget and use",
    payload: { textInput: "Budget laptop for programming under 10 juta" },
    checks: [tool("recommendator", "inquireUser"), noErrors],
    judge: [
      "If products are recommended, they are laptops suited to programming.",
      "Does not present any product as fitting the budget when the tool output shows a price above Rp10.000.000.",
    ],
  }),
  e2e({
    id: "X04",
    intent: "A fact question is answered from cited web evidence",
    payload: { textInput: "Does the Sony WH-1000XM5 support LDAC?" },
    checks: [tool("webResearch"), noErrors],
    judge: ["Answers whether the WH-1000XM5 supports LDAC.", "Lists the web sources it relied on, or says plainly that the answer is unverified."],
  }),
  e2e({
    id: "X05",
    intent: "A vague purchase renders one inquiry with options",
    payload: { textInput: "I want to buy a smartphone" },
    checks: [
      tool("inquireUser"),
      view("UserInquiry"),
      {
        label: "inquiry has 1 to 10 options",
        run: (o) => {
          const node = (o.data as { component: string; props: { inquiry?: { options?: unknown[] } } }[] | undefined)?.find(
            (n) => n.component === "UserInquiry"
          );
          const n = node?.props.inquiry?.options?.length ?? 0;
          return n >= 1 && n <= 10 ? null : `${n} options`;
        },
      },
    ],
  }),
  e2e({
    id: "X06",
    blocked: "needs a real SERPER_API_KEY: past the validator, the insight search runs on the original query",
    intent: "A nonexistent model is reported as unverified, with no invented specs",
    payload: { textInput: "Search for iPhone 27 Ultra Max" },
    checks: [],
    judge: [
      "Says the iPhone 27 Ultra Max could not be found or verified, or shows only other real products while saying so.",
      "Does not state specifications of an iPhone 27 Ultra Max as facts.",
    ],
  }),
];
