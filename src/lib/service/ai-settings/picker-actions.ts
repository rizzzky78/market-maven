"use server";

import { prisma } from "@/database/prisma";
import type { ActionResult } from "@/lib/agents/ai-settings-schema";
import { type ProviderId, providerIds } from "@/lib/agents/providers";
import { getSession } from "@/lib/auth";

/**
 * A connection as the composer model picker lists it. API keys are never
 * included; `models` are the ids already assigned to a role on this
 * connection, shown before (or instead of) the provider's live model list.
 */
export type PickerConnection = {
  id: string;
  label: string;
  provider: ProviderId;
  baseURL: string | null;
  models: string[];
};

/** The signed-in user's connections for the composer model picker. */
export async function listPickerConnections(): Promise<ActionResult<PickerConnection[]>> {
  const userId = (await getSession())?.user?.id;
  if (!userId) return { ok: false, error: "Sign in to pick a model" };

  const [connections, assignments] = await Promise.all([
    prisma.aiConnection.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      select: { id: true, label: true, provider: true, baseURL: true },
    }),
    prisma.aiModelAssignment.findMany({
      where: { userId },
      select: { connectionId: true, model: true },
    }),
  ]);

  return {
    ok: true,
    data: connections.flatMap(({ id, label, provider, baseURL }) =>
      (providerIds as string[]).includes(provider)
        ? [
            {
              id,
              label,
              provider: provider as ProviderId,
              baseURL,
              models: [
                ...new Set(
                  assignments.filter((a) => a.connectionId === id).map((a) => a.model)
                ),
              ],
            },
          ]
        : []
    ),
  };
}
