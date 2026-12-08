import { FC } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import { conversationGridClass } from "./wide-view";

/** Prose lines of one assistant reply, as wide as a paragraph would wrap. */
const ReplySkeleton: FC<{ lines: string[] }> = ({ lines }) => (
  <div className="flex flex-col gap-2.5">
    {lines.map((width, index) => (
      <Skeleton key={index} className={cn("h-4", width)} />
    ))}
  </div>
);

/** Right-aligned user bubble. */
const BubbleSkeleton: FC<{ width: string }> = ({ width }) => (
  <div className="flex justify-end">
    <Skeleton className={cn("h-11 rounded-3xl", width)} />
  </div>
);

/**
 * Loading state of a saved chat, mirroring `Chat`: borderless header, the
 * conversation column with three messages and the pinned composer with its
 * toolbar (tools, model picker, send).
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
      <Skeleton className="h-4 w-40" />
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
        <div className="flex flex-col rounded-3xl border border-input bg-composer">
          <div className="px-4 pt-4 pb-3">
            <Skeleton className="h-5 w-48" />
          </div>
          <div className="flex items-center gap-1.5 px-2 pb-2">
            <Skeleton className="size-9 rounded-full" />
            <Skeleton className="h-8 w-28 rounded-full" />
            <Skeleton className="ml-auto size-9 rounded-full" />
          </div>
        </div>
        <Skeleton className="mx-auto mt-2 h-3 w-64 max-w-full" />
      </div>
    </div>
  </div>
);
