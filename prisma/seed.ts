/**
 * Seeds the database with test accounts and sample data. Run it after
 * `prisma migrate reset` (Prisma 7 no longer seeds on reset); `bun run test`
 * runs it on the test database. Safe to run again: every seeded record has a
 * fixed key and is replaced.
 *
 *   bun run db:seed
 *
 * Seeds:
 * - the accounts in tests/mocks/fixtures/users.ts, created through Better
 *   Auth's server API (admin `createUser`: hashed credential password, email
 *   verified, no verification email sent);
 * - a text chat with a public share link, and a chat holding a product search
 *   and two product details objects (what the comparison tool reads);
 * - one bring-your-own OpenAI-compatible connection on the mock LLM host.
 */
import { loadEnvConfig } from "@next/env";
import { MOCK_LLM } from "../tests/mocks/handlers/byo-llm";
import {
  DETAILS_OBJECTS,
  SCREENSHOT_URL,
  SEARCH_PRODUCTS,
  SEED_CONNECTION_API_KEY,
  SEED_IDS,
} from "../tests/mocks/fixtures/catalog";
import { TEXT } from "../tests/mocks/fixtures/llm";
import { TEST_USERS, type TestUser } from "../tests/mocks/fixtures/users";

/** Same env files as Next.js; values already set (the test runner's) win. */
loadEnvConfig(process.cwd());

/** Env-dependent modules load only after the environment is in place. */
const { prisma } = await import("@/database/prisma");
const { auth } = await import("@/lib/auth");
const { saveChat } = await import("@/lib/agents/action/chat-service");
const { createObjectEntry } = await import("@/lib/service/store");
const { connectionContext, encryptSecret, secretHint } = await import(
  "@/lib/service/ai-settings/crypto"
);

const SEED_CONNECTION_ID = SEED_IDS.connectionId;
const SEED_CONNECTION_KEY = SEED_CONNECTION_API_KEY;

/** Creates the account unless its email exists; returns the user id. */
async function ensureUser(user: TestUser): Promise<string> {
  const existing = await prisma.user.findUnique({ where: { email: user.email } });
  if (existing) return existing.id;

  const { user: created } = await auth.api.createUser({
    body: {
      email: user.email,
      password: user.password,
      name: user.name,
      role: "user",
      data: {
        username: user.username.toLowerCase(),
        displayUsername: user.username,
        emailVerified: true,
      },
    },
  });
  return created.id;
}

const userMessage = (text: string) =>
  JSON.stringify({
    text_input: text,
    attach_product: null,
    product_compare: null,
    inquiry_response: null,
  });

const SEEDED_CHAT_IDS = [SEED_IDS.historyChatId, SEED_IDS.toolChatId, SEED_IDS.longChatId];

async function seedChats(userId: string) {
  await prisma.chat.deleteMany({ where: { id: { in: SEEDED_CHAT_IDS } } });

  await saveChat(userId, {
    chatId: SEED_IDS.historyChatId,
    userId,
    title: "Choosing an everyday phone",
    created: new Date(Date.now() - 2 * 60 * 60 * 1000),
    messages: [
      { id: "seed-history-1", role: "user", content: userMessage("Which phone should I buy for everyday use?") },
      { id: "seed-history-2", role: "assistant", content: TEXT.orchestrator },
    ],
  });

  await saveChat(userId, {
    chatId: SEED_IDS.toolChatId,
    userId,
    title: "Galaxy S25 Ultra research",
    created: new Date(Date.now() - 26 * 60 * 60 * 1000),
    messages: [
      { id: "seed-tools-1", role: "user", content: userMessage("Find the Samsung Galaxy S25 Ultra") },
      { id: "seed-tools-2", role: "assistant", content: TEXT.searchInsight },
    ],
  });

  await saveChat(userId, {
    chatId: SEED_IDS.longChatId,
    userId,
    title: "Laptops for software development",
    created: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
    messages: [1, 2, 3].flatMap((turn) => [
      { id: `seed-long-${turn}-user`, role: "user" as const, content: userMessage(`Which laptop for development, take ${turn}?`) },
      { id: `seed-long-${turn}-assistant`, role: "assistant" as const, content: TEXT.long },
    ]),
  });

  const chatId = SEED_IDS.toolChatId;
  await createObjectEntry({
    key: SEED_IDS.searchCallId,
    chatId,
    owner: userId,
    type: "searchProduct",
    object: {
      source: "tokopedia",
      callId: SEED_IDS.searchCallId,
      object: { screenshot: SCREENSHOT_URL, products: SEARCH_PRODUCTS },
    },
  });
  for (const key of [SEED_IDS.detailsA, SEED_IDS.detailsB] as const) {
    await createObjectEntry({
      key,
      chatId,
      owner: userId,
      type: "getProductDetails",
      object: { source: "tokopedia", callId: key, object: DETAILS_OBJECTS[key].object },
    });
  }

  const saved = await prisma.chat.count({ where: { id: { in: SEEDED_CHAT_IDS } } });
  if (saved !== SEEDED_CHAT_IDS.length) throw new Error("Seeding the sample chats failed (see the log above)");
}

async function seedShare(userId: string) {
  await prisma.share.deleteMany({ where: { referenceId: SEED_IDS.shareReferenceId } });
  await prisma.share.create({
    data: {
      id: `share-${SEED_IDS.shareReferenceId}`,
      userId,
      referenceId: SEED_IDS.shareReferenceId,
      componentId: SEED_IDS.historyChatId,
      componentType: "public-chat",
    },
  });
}

/** Skipped without MAVEN_ENCRYPTION_KEY, as the app could not decrypt it. */
async function seedConnection(userId: string) {
  if (!process.env.MAVEN_ENCRYPTION_KEY) {
    console.warn("MAVEN_ENCRYPTION_KEY is not set: skipped the sample AI connection");
    return;
  }
  await prisma.aiConnection.deleteMany({ where: { id: SEED_CONNECTION_ID } });
  await prisma.aiConnection.create({
    data: {
      id: SEED_CONNECTION_ID,
      userId,
      label: "Mock OpenAI",
      provider: "custom",
      baseURL: MOCK_LLM.openaiBaseURL,
      apiKeyCipher: encryptSecret(
        SEED_CONNECTION_KEY,
        connectionContext(userId, SEED_CONNECTION_ID)
      ),
      apiKeyHint: secretHint(SEED_CONNECTION_KEY),
      structuredOutputs: true,
    },
  });
}

async function main() {
  const primaryId = await ensureUser(TEST_USERS.primary);
  for (const user of [TEST_USERS.chat, TEST_USERS.tools, TEST_USERS.other]) await ensureUser(user);
  await seedChats(primaryId);
  await seedShare(primaryId);
  await seedConnection(primaryId);
  console.log(
    `Seeded ${Object.keys(TEST_USERS).length} users, ${SEEDED_CHAT_IDS.length} chats, 1 share, 1 AI connection`
  );
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
