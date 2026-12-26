/** Playwright project names of the screenshot run. */
export const VIEWPORTS = ["desktop", "mobile"] as const;

/**
 * One account per spec file and viewport: chat replies are capped at 10 a day
 * per user, and files running side by side must not share chats or settings.
 */
export const ROLES = ["chat", "tools", "settings", "limit", "daily", "empty"] as const;

export type Viewport = (typeof VIEWPORTS)[number];
export type Role = (typeof ROLES)[number];

export const PASSWORD = "Maven-shots-pass-1";

export const accountOf = (role: Role, viewport: Viewport) => ({
  name: "Maven Tester",
  username: `maven_${role}_${viewport}`,
  email: `${role}.${viewport}@maven.test`,
  password: PASSWORD,
});

export const stateOf = (role: Role, viewport: Viewport) =>
  `tests/e2e/.auth/shots-${role}-${viewport}.json`;

/** Fixed chat ids of the seeded conversations, per viewport (UUID v4 shape). */
export const chatIdOf = (kind: "compare" | "limit", viewport: Viewport) =>
  `a0000000-0000-4000-8${viewport === "desktop" ? "1" : "2"}00-00000000000${{ compare: 1, limit: 2 }[kind]}`;

