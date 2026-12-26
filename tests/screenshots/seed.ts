/**
 * Extra fixture data of the screenshot run, on top of `prisma/seed.ts`: one
 * account per spec file and viewport, a filled history, AI settings with a
 * month of usage, and conversations at their limits. Safe to run again.
 *
 *   bun tests/screenshots/seed.ts
 */
import { applyTestEnv } from "../../scripts/test/env";
import { MOCK_LLM } from "../mocks/handlers/byo-llm";
import { DETAILS_OBJECTS, SEARCH_PRODUCTS, SEED_IDS } from "../mocks/fixtures/catalog";
import { TEXT } from "../mocks/fixtures/llm";
import { TEST_USERS } from "../mocks/fixtures/users";
import type { MessageProperty } from "@/lib/types/ai";
import { accountOf, chatIdOf, ROLES, VIEWPORTS, type Role, type Viewport } from "./accounts";

applyTestEnv();

const { prisma } = await import("@/database/prisma");
const { auth } = await import("@/lib/auth");
const { saveChat } = await import("@/lib/agents/action/chat-service");
const { connectionContext, encryptSecret, secretHint } = await import(
  "@/lib/service/ai-settings/crypto"
);

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const IMAGES = [1, 2, 3, 4, 5].map(
  (n) => `https://images.tokopedia.net/img/cache/700/maven-test/s25-ultra-${n}.jpg`
);
/** Real YouTube ids have 11 characters; these are made up. */
const VIDEOS = ["01", "02", "03", "04"].map((n) => `https://www.youtube.com/watch?v=maventest${n}`);

const user = (id: string, text: string): MessageProperty => ({
  id,
  role: "user",
  content: JSON.stringify({
    text_input: text,
    attach_product: null,
    product_compare: null,
    inquiry_response: null,
  }),
});
const assistant = (id: string, text: string): MessageProperty => ({ id, role: "assistant", content: text });

async function ensureUser(role: Role, viewport: Viewport) {
  const account = accountOf(role, viewport);
  const existing = await prisma.user.findUnique({ where: { email: account.email } });
  if (existing) return existing.id;
  const { user: created } = await auth.api.createUser({
    body: {
      email: account.email,
      password: account.password,
      name: account.name,
      role: "user",
      data: { username: account.username, displayUsername: account.username, emailVerified: true },
    },
  });
  return created.id;
}

/** Saves a conversation and dates it `age` ms back (saving always stamps now). */
async function seedChat(userId: string, chatId: string, title: string, age: number, messages: MessageProperty[]) {
  const created = new Date(Date.now() - age);
  await prisma.chat.deleteMany({ where: { id: chatId } });
  await saveChat(userId, { chatId, userId, title, created, messages });
  await prisma.$executeRaw`UPDATE chats SET updated_at = ${created} WHERE id = ${chatId}`;
}

const HISTORY: [title: string, age: number, question: string, answer: string][] = [
  ["Laptops for software development", 2 * HOUR, "Which laptop should I get for software development?", TEXT.long],
  ["Choosing an everyday phone", 5 * HOUR, "Which phone should I buy for everyday use?", TEXT.orchestrator],
  ["Galaxy S25 Ultra fast charging", 1 * DAY, "Does the Galaxy S25 Ultra support 45W charging?", TEXT.webResearch],
  ["Video editing laptop under 40 million", 2 * DAY, "Recommend a laptop for 4K video editing under 40 million rupiah", TEXT.recommendatorInsight],
  ["Galaxy S25 Ultra or Pixel 9 Pro", 4 * DAY, "Compare the Galaxy S25 Ultra with the Pixel 9 Pro", TEXT.comparisonInsight],
  ["Galaxy S25 Ultra price check", 9 * DAY, "Find the Samsung Galaxy S25 Ultra", TEXT.searchInsight],
  ["Galaxy S25 Ultra camera and battery", 16 * DAY, "Tell me more about the Galaxy S25 Ultra", TEXT.detailsInsight],
  ["Titanium phones with a stylus", 41 * DAY, "Which flagship phones come with a stylus?", TEXT.researcher],
];

const historyId = (viewport: Viewport, index: number) =>
  `b0000000-0000-4000-8${viewport === "desktop" ? "1" : "2"}00-00000000000${index}`;

/** A saved product details result, in the shape `commitToolResult` stores. */
const detailsResult = (key: typeof SEED_IDS.detailsA | typeof SEED_IDS.detailsB, images: string[]) => {
  const { title, object } = DETAILS_OBJECTS[key];
  const args = { query: title, source: "global", callId: SEED_IDS.searchCallId };
  return [
    {
      id: `${key}-call`,
      role: "assistant",
      content: [{ type: "tool-call", toolCallId: `${key}-id`, toolName: "getProductDetails", args }],
    },
    {
      id: `${key}-result`,
      role: "tool",
      content: [
        {
          type: "tool-result",
          toolCallId: `${key}-id`,
          toolName: "getProductDetails",
          result: JSON.stringify({
            success: true,
            name: "getProductDetails",
            args,
            data: {
              source: "insight",
              callId: key,
              object: {
                previousData: { title, estimatedPrice: object.price, referenceCallId: SEED_IDS.searchCallId },
                snapshots: { images, videos: [] },
                markdown: "",
                productDetails: object,
              },
            },
          }),
        },
      ],
    },
  ] as MessageProperty[];
};

async function seedSettings(userId: string) {
  const connections = [
    { id: `${userId}-gateway`, label: "Team gateway", provider: "custom", baseURL: MOCK_LLM.openaiBaseURL },
    { id: `${userId}-claude`, label: "Claude proxy", provider: "custom-anthropic", baseURL: MOCK_LLM.anthropicBaseURL },
  ];
  const key = "sk-mock-maven-test-key";
  await prisma.aiConnection.deleteMany({ where: { userId } });
  for (const connection of connections) {
    await prisma.aiConnection.create({
      data: {
        ...connection,
        userId,
        apiKeyCipher: encryptSecret(key, connectionContext(userId, connection.id)),
        apiKeyHint: secretHint(key),
        structuredOutputs: connection.provider === "custom" ? true : null,
      },
    });
  }
  await prisma.aiModelAssignment.createMany({
    data: [
      { userId, role: "default", connectionId: connections[0].id, model: MOCK_LLM.openaiModels[0], temperature: 0.4, maxOutputTokens: 8000, reasoning: "medium" },
      { userId, role: "light", connectionId: connections[0].id, model: MOCK_LLM.openaiModels[1] },
    ],
  });
  const preferences = {
    instructions: "I live in Jakarta and prefer brands with local service centers. Always mention the warranty.",
    language: "English",
    priorities: ["price", "battery", "warranty"],
    currency: "IDR",
    budgetMax: 25_000_000,
  };
  await prisma.aiPreferences.upsert({ where: { userId }, create: { userId, ...preferences }, update: preferences });

  const roles = ["default", "light", "searchProduct", "getProductDetails", "productsComparison", "recommendator", "webResearch"];
  await prisma.aiUsage.deleteMany({ where: { userId } });
  await prisma.aiUsage.createMany({
    data: Array.from({ length: 90 }, (_, day) =>
      roles.slice(0, 2 + ((day * 5) % 6)).map((role, i) => {
        const own = role === "default" || role === "light";
        const scale = 1 + ((day * 7 + i * 3) % 9) / 3;
        return {
          id: `${userId}-usage-${day}-${i}`,
          userId,
          role,
          provider: own ? "custom" : "maven",
          model: own ? MOCK_LLM.openaiModels[role === "light" ? 1 : 0] : "gemini-2.5-flash",
          inputTokens: Math.round((role === "light" ? 320 : 2400) * scale),
          outputTokens: Math.round((role === "light" ? 60 : 780) * scale),
          reasoningTokens: role === "light" ? 0 : Math.round(210 * scale),
          cachedTokens: Math.round(400 * scale),
          createdAt: new Date(Date.now() - day * DAY - i * 60_000),
        };
      })
    ).flat(),
  });
}

/** Gives the stored search the details fixture refers to photos, videos and stores. */
async function enrichStoredSearch() {
  await prisma.objectStore.update({
    where: { key: SEED_IDS.searchCallId },
    data: {
      object: {
        source: "insight",
        callId: SEED_IDS.searchCallId,
        object: {
          marketSource: "global",
          title: "Samsung Galaxy S25 Ultra",
          images: IMAGES,
          videos: VIDEOS,
          estimatedPrice: "$1,299",
          availableStore: SEARCH_PRODUCTS.map(({ store, link, rating, sold }) => ({ ...store, link, rating, sold })),
        },
      },
    },
  });
}

try {
  const primary = await prisma.user.findUniqueOrThrow({ where: { email: TEST_USERS.primary.email } });
  await enrichStoredSearch();
  for (const viewport of VIEWPORTS) {
    const ids = Object.fromEntries(
      await Promise.all(ROLES.map(async (role) => [role, await ensureUser(role, viewport)] as const))
    ) as Record<Role, string>;

    for (const [index, [title, age, question, answer]] of HISTORY.entries()) {
      await seedChat(ids.settings, historyId(viewport, index), title, age, [
        user(`h${index}-u`, question),
        assistant(`h${index}-a`, answer),
      ]);
    }
    await seedSettings(ids.settings);

    await seedChat(
      ids.limit,
      chatIdOf("limit", viewport),
      "Long talk about laptops",
      HOUR,
      Array.from({ length: 14 }, (_, i) => [
        user(`l${i}-u`, `Question ${i + 1}: what else should I check before buying a laptop?`),
        assistant(`l${i}-a`, TEXT.orchestrator),
      ]).flat()
    );
    /** The comparison fixture reads details owned by the primary account. */
    await seedChat(primary.id, chatIdOf("compare", viewport), "Two flagship phones", HOUR, [
      user("c-1", "Show me the details of the Galaxy S25 Ultra"),
      ...detailsResult(SEED_IDS.detailsA, IMAGES.slice(0, 2)),
      assistant("c-1a", TEXT.detailsInsight),
      user("c-2", "And the Pixel 9 Pro"),
      ...detailsResult(SEED_IDS.detailsB, IMAGES.slice(3)),
      assistant("c-2a", "The Pixel 9 Pro is smaller and cheaper, with a flagship camera and 16GB of memory."),
    ]);
  }
  console.log(`Seeded ${ROLES.length * VIEWPORTS.length} screenshot accounts`);
} finally {
  await prisma.$disconnect();
}
