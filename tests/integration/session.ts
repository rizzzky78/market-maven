import { vi } from "vitest";
import { prisma } from "@/database/prisma";
import { getSession } from "@/lib/auth";
import type { TestUser } from "../mocks/fixtures/users";

/**
 * Makes `getSession()` return the seeded account (or no session with
 * `null`) and returns the user's id.
 */
export async function actAs(user: TestUser | null): Promise<string | null> {
  if (!user) {
    vi.mocked(getSession).mockResolvedValue(null);
    return null;
  }

  const row = await prisma.user.findUniqueOrThrow({ where: { email: user.email } });
  vi.mocked(getSession).mockResolvedValue({
    user: row,
    session: {
      id: `session-${row.id}`,
      userId: row.id,
      token: "integration-test",
      expiresAt: new Date(Date.now() + 60_000),
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  } as unknown as Awaited<ReturnType<typeof getSession>>);
  return row.id;
}
