"use server";

import { revalidatePath } from "next/cache";
import { APICallError, generateText } from "ai";
import { z } from "zod";
import { prisma } from "@/database/prisma";
import {
  type ActionResult,
  type AssignmentInput,
  assignmentInputSchema,
  type ConnectionInput,
  connectionInputSchema,
  type ConnectionTestResult,
  type ConnectionView,
  customHeadersSchema,
  MODEL_ROLES,
  type ModelRole,
  type PreferencesInput,
  preferencesInputSchema,
  type UsageSummary,
} from "@/lib/agents/ai-settings-schema";
import { connectProvider, type RuntimeConnection } from "@/lib/agents/models";
import { listProviderModels } from "@/lib/agents/provider-models";
import { getPreset, isAllowedBaseURL, needsBaseURL } from "@/lib/agents/providers";
import { getSession } from "@/lib/auth";
import { consumeRateLimit, formatRetryAfter } from "@/lib/auth/rate-limit";
import logger from "@/lib/utility/logger";
import { v4 } from "uuid";
import {
  connectionContext,
  decryptHeaders,
  decryptSecret,
  encryptHeaders,
  encryptSecret,
  headersContext,
  secretHint,
} from "./crypto";
import { getUsageSummary, headerHints } from "./repository";

const SETTINGS_PATH = "/chat/settings";
const MAX_CONNECTIONS = 20;

/** Signed-in user's id, or `null`. */
const currentUserId = async () => (await getSession())?.user?.id ?? null;

const fail = (error: string) => ({ ok: false as const, error });

const firstIssue = (error: z.ZodError) => error.issues[0]?.message ?? "Check the form fields";

/** Base URL to store: only custom endpoints keep one, and it must be allowed. */
const storedBaseURL = (provider: ConnectionInput["provider"], baseURL?: string | null) => {
  if (!needsBaseURL(provider)) return { ok: true as const, value: null };
  if (!baseURL || !isAllowedBaseURL(baseURL)) {
    return fail("The base URL must be a public HTTPS address");
  }
  return { ok: true as const, value: baseURL.replace(/\/+$/, "") };
};

/** JSON schema output override, only meaningful for OpenAI-compatible APIs. */
const storedStructuredOutputs = (
  provider: ConnectionInput["provider"],
  value?: boolean | null
) => (getPreset(provider).kind === "openai-compatible" ? (value ?? null) : null);

type HeaderRows = z.output<typeof customHeadersSchema>;

/**
 * Submitted headers as a name to value map. An empty value keeps the stored
 * value of the header with the same name (case-insensitive); a new header
 * without a value is an error.
 */
const resolveHeaders = (rows: HeaderRows, stored: Record<string, string>) => {
  const storedByName = new Map(
    Object.entries(stored).map(([name, value]) => [name.toLowerCase(), value])
  );
  const headers: Record<string, string> = {};
  for (const { name, value } of rows) {
    const resolved = value || storedByName.get(name.toLowerCase());
    if (!resolved) return fail(`Enter a value for the ${name} header`);
    headers[name] = resolved;
  }
  return { ok: true as const, value: headers };
};

/** Stored headers of a row, or `{}` when they can no longer be decrypted. */
const storedHeaders = (userId: string, row: { id: string; headersCipher: string | null }) => {
  try {
    return decryptHeaders(row.headersCipher, headersContext(userId, row.id));
  } catch {
    return {};
  }
};

/** Provider checks (model lists and test requests) a user may run per minute. */
const PROVIDER_CHECK_LIMIT = { window: 60, max: 10 };

/** Counts one provider check; returns a failure when over the limit. */
const limitProviderChecks = async (userId: string) => {
  const { allowed, retryAfter } = await consumeRateLimit(
    `ai-provider-check:${userId}`,
    PROVIDER_CHECK_LIMIT
  );
  return allowed
    ? null
    : fail(`Too many connection tests. Try again in ${formatRetryAfter(retryAfter)}.`);
};

/**
 * Adds a connection, or updates one when `id` is set. An empty API key on
 * update keeps the stored key, unless the provider changed.
 */
export async function saveConnection(
  input: ConnectionInput
): Promise<ActionResult<ConnectionView>> {
  const userId = await currentUserId();
  if (!userId) return fail("Sign in to manage AI connections");

  const parsed = connectionInputSchema.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));

  const { id, label, provider, apiKey, structuredOutputs } = parsed.data;
  const baseURL = storedBaseURL(provider, parsed.data.baseURL);
  if (!baseURL.ok) return baseURL;

  try {
    if (id) {
      const existing = await prisma.aiConnection.findFirst({ where: { id, userId } });
      if (!existing) return fail("Connection not found");
      if (!apiKey && existing.provider !== provider) {
        return fail("Enter the API key for the new provider");
      }

      const headers = parsed.data.headers
        ? resolveHeaders(parsed.data.headers, storedHeaders(userId, existing))
        : null;
      if (headers && !headers.ok) return headers;

      const row = await prisma.aiConnection.update({
        where: { id },
        data: {
          label,
          provider,
          baseURL: baseURL.value,
          structuredOutputs: storedStructuredOutputs(provider, structuredOutputs),
          ...(apiKey && {
            apiKeyCipher: encryptSecret(apiKey, connectionContext(userId, id)),
            apiKeyHint: secretHint(apiKey),
          }),
          ...(headers && {
            headersCipher: encryptHeaders(headers.value, headersContext(userId, id)),
          }),
        },
      });

      revalidatePath(SETTINGS_PATH);
      return { ok: true, data: toView(userId, row) };
    }

    const headers = resolveHeaders(parsed.data.headers ?? [], {});
    if (!headers.ok) return headers;

    const count = await prisma.aiConnection.count({ where: { userId } });
    if (count >= MAX_CONNECTIONS) {
      return fail(`You can save up to ${MAX_CONNECTIONS} connections`);
    }

    const newId = v4();
    const row = await prisma.aiConnection.create({
      data: {
        id: newId,
        userId,
        label,
        provider,
        baseURL: baseURL.value,
        structuredOutputs: storedStructuredOutputs(provider, structuredOutputs),
        apiKeyCipher: encryptSecret(apiKey!, connectionContext(userId, newId)),
        apiKeyHint: secretHint(apiKey!),
        headersCipher: encryptHeaders(headers.value, headersContext(userId, newId)),
      },
    });

    revalidatePath(SETTINGS_PATH);
    return { ok: true, data: toView(userId, row) };
  } catch (error) {
    logger.error("Saving AI connection failed", { error });
    return fail("Could not save the connection. Please try again.");
  }
}

const toView = (
  userId: string,
  row: {
    id: string;
    label: string;
    provider: string;
    baseURL: string | null;
    apiKeyHint: string;
    structuredOutputs: boolean | null;
    headersCipher: string | null;
  }
): ConnectionView => ({
  id: row.id,
  label: row.label,
  provider: row.provider as ConnectionView["provider"],
  baseURL: row.baseURL,
  apiKeyHint: row.apiKeyHint,
  structuredOutputs: row.structuredOutputs,
  headers: headerHints(userId, row),
});

/** Deletes a connection; roles assigned to it go back to their fallback. */
export async function deleteConnection(id: string): Promise<ActionResult> {
  const userId = await currentUserId();
  if (!userId) return fail("Sign in to manage AI connections");

  const { count } = await prisma.aiConnection.deleteMany({ where: { id, userId } });
  if (count === 0) return fail("Connection not found");

  revalidatePath(SETTINGS_PATH);
  return { ok: true };
}

const draftConnectionSchema = z.object({
  id: z.string().min(1).max(64).optional(),
  provider: connectionInputSchema.shape.provider,
  apiKey: z.string().trim().max(500).optional(),
  baseURL: z.string().trim().max(500).nullable().optional(),
  /** Omitted uses the stored headers of a saved connection */
  headers: customHeadersSchema.optional(),
});

type DraftConnectionInput = z.input<typeof draftConnectionSchema>;

/**
 * The connection a check runs against: the form's values, falling back to
 * the stored key and header values of a saved connection (`id`) where the
 * form leaves them empty.
 */
async function resolveDraftConnection(
  userId: string,
  data: z.output<typeof draftConnectionSchema>
): Promise<{ ok: true; connection: RuntimeConnection } | { ok: false; error: string }> {
  let apiKey = data.apiKey;
  let stored: Record<string, string> = {};

  if (data.id) {
    const row = await prisma.aiConnection.findFirst({ where: { id: data.id, userId } });
    if (!row) return fail("Connection not found");
    if (!apiKey) {
      try {
        apiKey = decryptSecret(row.apiKeyCipher, connectionContext(userId, row.id));
      } catch {
        return fail("The stored key could not be read. Enter it again.");
      }
    }
    stored = storedHeaders(userId, row);
  }
  if (!apiKey) return fail("Enter the API key");

  const headers = data.headers
    ? resolveHeaders(data.headers, stored)
    : { ok: true as const, value: stored };
  if (!headers.ok) return headers;

  return {
    ok: true,
    connection: {
      id: data.id ?? "draft",
      provider: data.provider,
      apiKey,
      baseURL: data.baseURL ?? null,
      structuredOutputs: null,
      headers: headers.value,
    },
  };
}

/**
 * Lists a connection's models, which also tests the key. Works for an
 * unsaved form (key from the input) and a saved connection (stored key when
 * the key field is left empty). Rate limited per user.
 */
export async function fetchConnectionModels(
  input: DraftConnectionInput
): Promise<ActionResult<string[]>> {
  const userId = await currentUserId();
  if (!userId) return fail("Sign in to manage AI connections");

  const parsed = draftConnectionSchema.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));

  const draft = await resolveDraftConnection(userId, parsed.data);
  if (!draft.ok) return draft;

  const limited = await limitProviderChecks(userId);
  if (limited) return limited;

  const result = await listProviderModels(draft.connection);
  return result.ok ? { ok: true, data: result.models } : fail(result.error);
}

const TEST_TIMEOUT_MS = 20_000;
const MAX_ERROR_LENGTH = 300;

/**
 * A readable provider error with the key and header values removed, in case
 * the provider echoes them back.
 */
const providerError = (error: unknown, connection: RuntimeConnection) => {
  if (APICallError.isInstance(error) && (error.statusCode === 401 || error.statusCode === 403)) {
    return "The provider rejected this API key";
  }
  if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) {
    return "The provider did not answer in time";
  }

  let message = APICallError.isInstance(error)
    ? `The provider answered with status ${error.statusCode ?? "unknown"}: ${error.message}`
    : error instanceof Error
      ? error.message
      : "The test request failed";

  for (const secret of [connection.apiKey, ...Object.values(connection.headers ?? {})]) {
    if (secret.length >= 4) message = message.split(secret).join("[redacted]");
  }
  return message.length > MAX_ERROR_LENGTH ? `${message.slice(0, MAX_ERROR_LENGTH)}...` : message;
};

const testConnectionSchema = draftConnectionSchema.extend({
  /** Model for the one-token request when the endpoint lists no models */
  model: z.string().trim().max(200).optional(),
});

/**
 * Tests a saved connection or unsaved form input. Lists the provider's
 * models first; when the endpoint has no model list (any HTTP error other
 * than a rejected key), sends a one-token request to `model` instead, or asks
 * for one with `needsModel`. Returns the latency and the listed models; the
 * key is never echoed. Rate limited per user.
 */
export async function testConnection(
  input: z.input<typeof testConnectionSchema>
): Promise<ActionResult<ConnectionTestResult> | { ok: false; error: string; needsModel: true }> {
  const userId = await currentUserId();
  if (!userId) return fail("Sign in to manage AI connections");

  const parsed = testConnectionSchema.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));

  const draft = await resolveDraftConnection(userId, parsed.data);
  if (!draft.ok) return draft;
  const { connection } = draft;

  const limited = await limitProviderChecks(userId);
  if (limited) return limited;

  const listStarted = performance.now();
  const listed = await listProviderModels(connection);
  if (listed.ok) {
    return {
      ok: true,
      data: {
        latencyMs: Math.round(performance.now() - listStarted),
        via: "models",
        models: listed.models,
      },
    };
  }

  const noModelList = listed.status !== undefined && listed.status !== 401 && listed.status !== 403;
  if (!noModelList) return fail(listed.error);

  const { model } = parsed.data;
  if (!model) {
    return {
      ok: false,
      error: "This endpoint does not list its models. Enter a model id to test it with a short request.",
      needsModel: true,
    };
  }

  const started = performance.now();
  try {
    await generateText({
      model: connectProvider(connection).model(model),
      prompt: "Reply with OK.",
      maxOutputTokens: 1,
      maxRetries: 0,
      abortSignal: AbortSignal.timeout(TEST_TIMEOUT_MS),
    });
    return {
      ok: true,
      data: { latencyMs: Math.round(performance.now() - started), via: "generate", models: [] },
    };
  } catch (error) {
    return fail(providerError(error, connection));
  }
}

/** Sets the connection, model and parameters of one pipeline role. */
export async function saveAssignment(input: AssignmentInput): Promise<ActionResult> {
  const userId = await currentUserId();
  if (!userId) return fail("Sign in to manage AI settings");

  const parsed = assignmentInputSchema.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));

  const { role, connectionId, model, temperature, maxOutputTokens, reasoning } = parsed.data;

  const owned = await prisma.aiConnection.count({ where: { id: connectionId, userId } });
  if (!owned) return fail("Connection not found");

  const data = {
    connectionId,
    model,
    temperature: temperature ?? null,
    maxOutputTokens: maxOutputTokens ?? null,
    reasoning: reasoning ?? null,
  };

  await prisma.aiModelAssignment.upsert({
    where: { userId_role: { userId, role } },
    create: { userId, role, ...data },
    update: data,
  });

  revalidatePath(SETTINGS_PATH);
  return { ok: true };
}

/** Removes a role's assignment so it uses its fallback again. */
export async function clearAssignment(role: ModelRole): Promise<ActionResult> {
  const userId = await currentUserId();
  if (!userId) return fail("Sign in to manage AI settings");
  if (!MODEL_ROLES.includes(role)) return fail("Unknown role");

  await prisma.aiModelAssignment.deleteMany({ where: { userId, role } });

  revalidatePath(SETTINGS_PATH);
  return { ok: true };
}

/** Saves custom instructions, chat style and analysis preferences. */
export async function savePreferences(input: PreferencesInput): Promise<ActionResult> {
  const userId = await currentUserId();
  if (!userId) return fail("Sign in to manage AI settings");

  const parsed = preferencesInputSchema.safeParse(input);
  if (!parsed.success) return fail(firstIssue(parsed.error));

  const data = {
    ...parsed.data,
    instructions: parsed.data.instructions ?? null,
    language: parsed.data.language ?? null,
    currency: parsed.data.currency?.toUpperCase() ?? null,
    budgetMax: parsed.data.budgetMax ?? null,
  };

  await prisma.aiPreferences.upsert({
    where: { userId },
    create: { userId, ...data },
    update: data,
  });

  revalidatePath(SETTINGS_PATH);
  return { ok: true };
}

/** Usage summary for another time range. */
export async function loadUsageSummary(days: number): Promise<ActionResult<UsageSummary>> {
  const userId = await currentUserId();
  if (!userId) return fail("Sign in to see usage");

  const range = z.union([z.literal(7), z.literal(30), z.literal(90)]).safeParse(days);
  if (!range.success) return fail("Unsupported range");

  return { ok: true, data: await getUsageSummary(userId, range.data) };
}

/** Deletes all recorded token usage of the user. */
export async function clearUsage(): Promise<ActionResult> {
  const userId = await currentUserId();
  if (!userId) return fail("Sign in to manage usage");

  await prisma.aiUsage.deleteMany({ where: { userId } });

  revalidatePath(SETTINGS_PATH);
  return { ok: true };
}
