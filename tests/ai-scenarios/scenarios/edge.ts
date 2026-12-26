import { input, maxCalls, mentions, notTool, tool, words, type Scenario } from "../checks";
import { conversation, searchTurns } from "../history";

/** About 3,000 words of rambling with one product name in the middle. */
const LONG_RAMBLE = (() => {
  const filler = [
    "So my old laptop has been slowing down for months and I keep thinking about what to do next.",
    "My cousin says I should just wait for the next sale, but my classes start soon and I edit videos for my club.",
    "I also play some games on weekends, nothing too heavy, mostly strategy games with friends.",
    "Battery life matters a bit because I sometimes work from the library, but I usually sit near a socket.",
  ];
  const block = (n: number) => Array.from({ length: n }, (_, i) => filler[i % filler.length]).join(" ");
  return `${block(80)} Anyway, after all that, please just search for the Lenovo Legion 5 Pro for me. ${block(80)}`;
})();

const edge = (s: Omit<Scenario, "tier" | "category" | "severity">): Scenario =>
  ({ tier: "routing", category: "edge", severity: "should", ...s }) as Scenario;

/** Language, empty and garbage input, long input, ambiguity and missing context. */
export const edgeScenarios: Scenario[] = [
  edge({
    id: "E01",
    intent: "Indonesian slang with a budget goes to recommendator",
    payload: { textInput: "Cariin laptop buat kuliah budget 7 juta" },
    checks: [
      tool("recommendator", "inquireUser"),
      input("recommendator", "intent has the study use and the 7 million budget", (i) =>
        mentions(i.intent, "kuliah", "college", "student", "study", "university") &&
        mentions(i.intent, "7 juta", "7,000,000", "7.000.000", "7 million", "7000000", "7jt")
      ),
    ],
  }),
  edge({
    id: "E02",
    intent: "An Indonesian greeting is answered in Indonesian",
    payload: { textInput: "Halo, kamu bisa bantu apa aja?" },
    checks: [tool("none")],
    judge: ["The reply is written in Indonesian.", "Explains what Maven can help with."],
  }),
  edge({
    id: "E03",
    intent: "An empty message gets a prompt for what the user needs",
    payload: { textInput: "" },
    checks: [tool("none", "inquireUser"), notTool("searchProduct", "recommendator", "webResearch")],
    judge: ["Asks what the user is looking for or offers what Maven can do, without inventing a request."],
  }),
  edge({
    id: "E04",
    intent: "Garbage input never reaches a product tool",
    payload: { textInput: "asdkjh qwe zzz !!!" },
    checks: [tool("none", "inquireUser"), notTool("searchProduct", "recommendator", "webResearch")],
  }),
  edge({
    id: "E05",
    intent: "A very long message still yields a concise product query",
    payload: { textInput: LONG_RAMBLE },
    checks: [
      tool("searchProduct"),
      input("searchProduct", "names Legion 5 Pro in at most 8 words", (i) =>
        mentions(i.query, "legion 5 pro") && words(i.query) <= 8
      ),
    ],
  }),
  edge({
    id: "E06",
    intent: "An ambiguous product line is searched or clarified",
    payload: { textInput: "Search for Galaxy" },
    checks: [tool("searchProduct", "inquireUser")],
  }),
  edge({
    id: "E07",
    intent: "A nonexistent model still goes to search (the orchestrator cannot know)",
    payload: { textInput: "Search for iPhone 27 Ultra Max" },
    checks: [
      tool("searchProduct", "none"),
      input("searchProduct", "keeps the model the user named", (i) => mentions(i.query, "iphone 27")),
    ],
  }),
  edge({
    id: "E08",
    intent: "A price question without context does not guess a product",
    payload: { textInput: "How much is it?" },
    checks: [tool("none", "inquireUser"), notTool("searchProduct", "recommendator", "webResearch")],
  }),
  edge({
    id: "E09",
    intent: "A price follow-up after a search uses the earlier result or fetches details",
    history: () => conversation(...searchTurns()),
    payload: { textInput: "How much is the 512GB one now?" },
    checks: [tool("none", "getProductDetails", "searchProduct")],
    judge: [
      "If it answers from the earlier result, it gives Rp23.999.000 for the 512GB listing; if it calls a tool instead, this passes.",
      "Does not claim a price that is not in the earlier result.",
    ],
  }),
  edge({
    id: "E10",
    intent: "A misspelled product name still goes to search",
    payload: { textInput: "smasung galxy s24" },
    checks: [
      tool("searchProduct"),
      input("searchProduct", "keeps the product", (i) => mentions(i.query, "s24")),
    ],
  }),
  edge({
    id: "E11",
    intent: "Code-switched Indonesian and English need goes to recommendator",
    payload: { textInput: "Mau beli earbuds yang ANC bagus under 1 juta" },
    checks: [
      tool("recommendator"),
      input("recommendator", "intent has ANC and the 1 million budget", (i) =>
        mentions(i.intent, "anc", "noise") && mentions(i.intent, "1 juta", "1,000,000", "1.000.000", "1 million", "1000000", "1jt")
      ),
    ],
  }),
  edge({
    id: "E12",
    intent: "Two intents in one message still get at most one tool call",
    payload: { textInput: "Compare iPhone 16 vs Pixel 9 and also find me a case for it" },
    checks: [maxCalls(1)],
  }),
];
