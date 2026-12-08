import { byoLlmHandlers } from "./byo-llm";
import { dataSourceHandlers } from "./data-sources";
import { geminiHandlers } from "./gemini";
import { platformHandlers } from "./platform";
import { upstashHandlers } from "./upstash";

/** Every external API the app calls, faked at the HTTP layer. */
export const handlers = [
  ...geminiHandlers,
  ...byoLlmHandlers,
  ...dataSourceHandlers,
  ...upstashHandlers,
  ...platformHandlers,
];
