"use server";

import { z } from "zod";
import { prisma } from "@/database/prisma";
import type { ActionResult } from "@/lib/agents/ai-settings-schema";
import { getSession } from "@/lib/auth";
import logger from "@/lib/utility/logger";

/** A thumbs up or down on an assistant reply. */
export type FeedbackValue = "like" | "dislike";

/** The signed-in user's feedback in one chat, keyed by message id. */
export type ChatFeedbackMap = Record<string, FeedbackValue>;

const setFeedbackSchema = z.object({
  chatId: z.string().min(1).max(128),
  messageId: z.string().min(1).max(128),
  /** `null` clears the feedback */
  value: z.enum(["like", "dislike"]).nullable(),
});

/**
 * Sets or clears (`value: null`) the signed-in user's feedback on an
 * assistant message of one of their own chats. Setting replaces a previous
 * value, so a user holds at most one like or dislike per message.
 */
export async function setMessageFeedback(
  input: z.input<typeof setFeedbackSchema>
): Promise<ActionResult> {
  const userId = (await getSession())?.user?.id;
  if (!userId) return { ok: false, error: "Sign in to rate replies" };

  const parsed = setFeedbackSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid feedback" };
  const { chatId, messageId, value } = parsed.data;

  try {
    if (value === null) {
      await prisma.chatFeedback.deleteMany({ where: { userId, chatId, messageId } });
      return { ok: true };
    }

    const message = await prisma.chatMessage.findFirst({
      where: { chatId, messageId, role: "assistant", chat: { userId } },
      select: { position: true },
    });
    if (!message) return { ok: false, error: "Message not found" };

    await prisma.chatFeedback.upsert({
      where: { userId_chatId_messageId: { userId, chatId, messageId } },
      create: { userId, chatId, messageId, value },
      update: { value },
    });
    return { ok: true };
  } catch (error) {
    logger.error("Saving chat feedback failed", { error });
    return { ok: false, error: "Could not save your feedback. Please try again." };
  }
}

/**
 * The signed-in user's feedback in a chat, keyed by message id. Empty when
 * signed out or nothing was rated.
 */
export async function getChatFeedback(chatId: string): Promise<ChatFeedbackMap> {
  const userId = (await getSession())?.user?.id;
  if (!userId || !chatId) return {};

  const rows = await prisma.chatFeedback.findMany({
    where: { userId, chatId },
    select: { messageId: true, value: true },
  });
  return Object.fromEntries(rows.map((row) => [row.messageId, row.value]));
}
