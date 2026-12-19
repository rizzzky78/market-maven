import type { ChatProperties, UserContentMessage } from "@/lib/types/ai";
import { cn, formatDateWithTime } from "@/lib/utils";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { FC } from "react";

/** Page tile surface shared by the history tiles and their skeletons. */
export const HISTORY_TILE_CLASS = "rounded-xl border bg-card p-4 md:p-5";

/** The one feature tile of the grid: 2 columns from `sm`, 2 rows on `lg`. */
export const HISTORY_FEATURE_CLASS = "sm:col-span-2 lg:row-span-2";

interface ChatProps {
  chat: ChatProperties;
  /** Shows the chat as the grid's feature tile, the most recent one. */
  feature?: boolean;
}

/** First thing the user typed in the chat, if it can be read. */
const firstPrompt = (chat: ChatProperties) => {
  const content = chat.messages.find((m) => m.role === "user")?.content;
  try {
    return (JSON.parse(content as string) as UserContentMessage).text_input;
  } catch {
    return undefined;
  }
};

/** One saved chat as a link tile: date, turns, title and the opening prompt. */
export const ChatHistoryItem: FC<ChatProps> = ({ chat, feature = false }) => {
  const prompt = firstPrompt(chat);
  const lastActive = chat.updated ?? chat.created;
  const turns = chat.messages.filter((m) => m.role === "user").length;

  return (
    <li className={cn("flex", feature && HISTORY_FEATURE_CLASS)}>
      <Link
        href={`/chat/c/${chat.chatId}`}
        data-testid="history-chat-item"
        className={cn(
          HISTORY_TILE_CLASS,
          "group flex min-h-11 w-full flex-col gap-2 transition-colors duration-100 hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none",
          feature && "gap-3 md:p-6"
        )}
      >
        <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
          <time dateTime={new Date(lastActive).toISOString()} className="tabular-nums">
            {formatDateWithTime(lastActive)}
          </time>
          {turns > 0 && (
            <span className="shrink-0 tabular-nums">
              {turns === 1 ? "1 turn" : `${turns} turns`}
            </span>
          )}
        </div>
        <h2
          className={cn(
            "line-clamp-2 text-[15px] font-medium text-balance",
            feature && "text-lg tracking-tight md:text-2xl"
          )}
        >
          {chat.title}
        </h2>
        {prompt && (
          <p
            className={cn(
              "text-sm text-muted-foreground",
              feature ? "line-clamp-4 md:text-[15px]" : "line-clamp-2"
            )}
          >
            {prompt}
          </p>
        )}
        {feature && (
          <span className="mt-auto inline-flex items-center gap-1.5 pt-2 text-sm font-medium">
            Continue this chat
            <ArrowRight
              className="size-4 transition-transform duration-100 group-hover:translate-x-0.5 motion-reduce:transition-none"
              aria-hidden
            />
          </span>
        )}
      </Link>
    </li>
  );
};
