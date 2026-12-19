import { ChatProperties } from "@/lib/types/ai";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { MessageSquarePlus } from "lucide-react";
import Link from "next/link";
import { FC } from "react";
import {
  ChatHistoryItem,
  HISTORY_FEATURE_CLASS,
  HISTORY_TILE_CLASS,
} from "./chat-history-item";

/** Bento grid of the history page, shared with its skeleton. */
const GRID_CLASS = "grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4";

interface ChatHistoryProps {
  chats: ChatProperties[];
}

/**
 * Saved chats as a bento grid, most recent first. The latest chat is the
 * grid's single feature tile.
 */
export const ChatHistoryGrid: FC<ChatHistoryProps> = ({ chats }) => {
  const filtered = chats.filter((c) => c.title !== "" && c.chatId !== "");

  if (filtered.length === 0) {
    return (
      <div className={GRID_CLASS}>
        <div className={cn(HISTORY_TILE_CLASS, HISTORY_FEATURE_CLASS, "flex flex-col items-start gap-3 md:p-6")}>
          <MessageSquarePlus className="size-5 text-muted-foreground" aria-hidden />
          <div>
            <h2 className="text-lg font-semibold tracking-tight">No conversations yet</h2>
            <p className="mt-1 max-w-prose text-sm text-muted-foreground">
              Ask Maven to find, compare or explain a product. Every chat is
              saved here so you can pick it up later.
            </p>
          </div>
          <Button asChild size="sm" className="mt-2 rounded-full">
            <Link href="/chat">Start a chat</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <ul className={GRID_CLASS}>
      {filtered.map((chat, index) => (
        <ChatHistoryItem key={chat.chatId} chat={chat} feature={index === 0} />
      ))}
    </ul>
  );
};

/** Placeholder of the history grid: the feature tile and five chat tiles. */
export const ChatHistoryGridSkeleton: FC = () => (
  <div className={GRID_CLASS} aria-busy="true" aria-label="Loading chat history">
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <div
        key={i}
        className={cn(
          HISTORY_TILE_CLASS,
          "flex flex-col gap-2",
          i === 0 && cn(HISTORY_FEATURE_CLASS, "gap-3 md:p-6")
        )}
      >
        <div className="flex justify-between">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-3 w-12" />
        </div>
        <Skeleton className={cn("h-5 w-3/4", i === 0 && "h-7")} />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
        {i === 0 && <Skeleton className="mt-auto h-4 w-32" />}
      </div>
    ))}
  </div>
);
