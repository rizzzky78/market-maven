import { ChatHistoryGridSkeleton } from "@/components/maven/chat-history-grid";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

/** Mirrors the history page: back link, title with count, and the grid. */
export default function ChatHistoryLoading() {
  return (
    <main className="min-h-dvh w-full px-4 py-6 font-(family-name:--font-satoshi) md:px-8 md:py-10 xl:px-12">
      <Link
        href="/chat"
        className="-ml-1 inline-flex min-h-11 items-center gap-1.5 rounded-md px-1 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Back to chat
      </Link>
      <header className="mt-4 mb-6 flex flex-wrap items-end justify-between gap-4 md:mb-8">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight md:text-[32px]">History</h1>
          <Skeleton className="mt-2 h-4 w-28" />
        </div>
        <Skeleton className="h-8 w-28 rounded-full" />
      </header>
      <ChatHistoryGridSkeleton />
    </main>
  );
}
