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
  /** A second account, for ownership checks (forbidden chats, own data only) */
  other: {
    name: "Other Tester",
    username: "other_tester",
    email: "other@maven.test",
    password: "Maven-test-pass-2",
  },
} as const;

export type TestUser = (typeof TEST_USERS)[keyof typeof TEST_USERS];
