/**
 * Accounts created by `prisma/seed.ts`. Email verified, credential password,
 * usable by every sign-in method (username, email).
 */
export const TEST_USERS = {
  /** The account specs and integration tests act as */
  primary: {
    name: "Maven Tester",
    username: "maven_tester",
    email: "tester@maven.test",
    password: "Maven-test-pass-1",
  },
  /** Sends the chat specs' messages (chat replies are capped at 10 a day per user) */
  chat: {
    name: "Chat Tester",
    username: "chat_tester",
    email: "chat@maven.test",
    password: "Maven-test-pass-3",
  },
  /** Sends the tool specs' messages, under its own daily cap */
  tools: {
    name: "Tools Tester",
    username: "tools_tester",
    email: "tools@maven.test",
    password: "Maven-test-pass-4",
  },
  /** A second account, for ownership checks (forbidden chats, own data only) */
  other: {
    name: "Other Tester",
    username: "other_tester",
    email: "other@maven.test",
    password: "Maven-test-pass-2",
  },
} as const;

export type TestUser = (typeof TEST_USERS)[keyof typeof TEST_USERS];
