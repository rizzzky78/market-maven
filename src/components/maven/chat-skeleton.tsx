import { FC } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import { conversationGridClass } from "./wide-view";

/** One assistant turn: the round avatar (gutter from `sm`), then paragraph-wide lines. */
const ReplySkeleton: FC<{ lines: string[] }> = ({ lines }) => (
  <div className="grid grid-cols-1 gap-y-2 sm:grid-cols-[2rem_minmax(0,1fr)] sm:gap-x-3 sm:gap-y-0">
    <Skeleton className="size-8 rounded-full" />
    <div className="flex min-w-0 flex-col gap-2.5 sm:pt-1.5">
      {lines.map((width, index) => (
        <Skeleton key={index} className={cn("h-4", width)} />
      ))}
    </div>
  </div>
);

/** Right-aligned user bubble. */
const BubbleSkeleton: FC<{ width: string }> = ({ width }) => (
  <div className="flex justify-end">
    <Skeleton className={cn("h-11 rounded-[20px]", width)} />
  </div>
);

/**
 * Loading state of a saved chat, mirroring `Chat`: borderless header with
 * title and share action, the centered conversation column with three
 * messages, and the pinned composer card with its toolbar (tools, source and
 * model dropdowns, usage, send) and footnote.
 */
export const ChatSkeleton: FC = () => (
  <div
    className="flex h-dvh min-h-0 flex-col"
    aria-busy="true"
    aria-label="Loading chat"
  >
    <header className="flex h-12 shrink-0 items-center gap-2 px-3 md:h-14 md:px-4">
      <SidebarTrigger
        className="-ml-1 size-11 md:size-8"
        aria-label="Toggle sidebar"
      />
      <div className="min-w-0 flex-1">
        <Skeleton className="h-4 w-40 max-w-full" />
      </div>
      <Skeleton className="mr-2 size-9 rounded-full" />
    </header>
    <div className="min-h-0 flex-1 overflow-hidden">
      <div className={cn(conversationGridClass, "px-4 pt-6 md:px-6 md:pt-10")}>
        <BubbleSkeleton width="w-2/3 max-w-xs" />
        <ReplySkeleton lines={["w-full", "w-11/12", "w-4/5", "w-2/5"]} />
        <BubbleSkeleton width="w-1/2 max-w-60" />
      </div>
    </div>
    <div className="px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-6">
      <div className="mx-auto w-full max-w-3xl">
        <div className="flex flex-col rounded-3xl border border-input bg-composer shadow-sm">
          <div className="flex min-h-14 items-center px-4 pt-4 pb-2">
            <Skeleton className="h-5 w-48" />
          </div>
          <div className="flex items-center gap-2 px-2 pb-2">
            <Skeleton className="h-8 w-10 rounded-full sm:w-20" />
            <Skeleton className="h-8 w-10 rounded-full sm:w-24" />
            <Skeleton className="h-8 w-28 rounded-full" />
            <Skeleton className="ml-auto size-8 rounded-full" />
            <Skeleton className="size-9 rounded-full pointer-coarse:size-11" />
          </div>
        </div>
        <Skeleton className="mx-auto mt-2 h-3 w-64 max-w-full" />
      </div>
    </div>
  </div>
);
